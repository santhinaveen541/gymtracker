import { useEffect, useRef, useState } from 'react';
import { Bell, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { formatSecondsClock } from '../utils/fitnessMath.ts';

type TimerMode = 'rest' | 'countdown' | 'stopwatch';

function playCompletionBeep() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [0, 0.22, 0.44].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = offset === 0.44 ? 880 : 660;
      gain.gain.setValueAtTime(0.14, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.19);
    });
  } catch {
    // Ignore audio context restriction if browser blocks sound
  }
}

export function TimerModule() {
  const [mode, setMode] = useState<TimerMode>('rest');

  // Rest timer state
  const [restDuration, setRestDuration] = useState(60);
  const [restRemaining, setRestRemaining] = useState(60);
  const [restRunning, setRestRunning] = useState(false);

  // Custom countdown state
  const [customMinutes, setCustomMinutes] = useState(2);
  const [customSeconds, setCustomSeconds] = useState(0);
  const [customRemaining, setCustomRemaining] = useState(120);
  const [customRunning, setCustomRunning] = useState(false);

  // Stopwatch state
  const [stopwatchElapsed, setStopwatchElapsed] = useState(0);
  const [stopwatchRunning, setStopwatchRunning] = useState(false);

  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const soundEnabledRef = useRef(true);
  const [soundEnabled, setSoundEnabled] = useState(true);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    if (!restRunning) return;
    const id = window.setInterval(() => {
      setRestRemaining((prev) => {
        if (prev <= 1) {
          setRestRunning(false);
          setAlertMessage('Rest timer finished — ready for your next set.');
          if (soundEnabledRef.current) playCompletionBeep();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [restRunning]);

  useEffect(() => {
    if (!customRunning) return;
    const id = window.setInterval(() => {
      setCustomRemaining((prev) => {
        if (prev <= 1) {
          setCustomRunning(false);
          setAlertMessage('Custom countdown timer finished.');
          if (soundEnabledRef.current) playCompletionBeep();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [customRunning]);

  useEffect(() => {
    if (!stopwatchRunning) return;
    const id = window.setInterval(() => {
      setStopwatchElapsed((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [stopwatchRunning]);

  const applyRestPreset = (sec: number) => {
    setRestDuration(sec);
    setRestRemaining(sec);
    setRestRunning(false);
    setAlertMessage(null);
  };

  const applyCustomTime = () => {
    const total = Math.max(1, Math.min(36000, (Number(customMinutes) || 0) * 60 + (Number(customSeconds) || 0)));
    setCustomRemaining(total);
    setCustomRunning(false);
    setAlertMessage(null);
  };

  const activeSeconds =
    mode === 'rest'
      ? restRemaining
      : mode === 'countdown'
      ? customRemaining
      : stopwatchElapsed;

  const isRunning =
    mode === 'rest' ? restRunning : mode === 'countdown' ? customRunning : stopwatchRunning;

  const handleStartPause = () => {
    setAlertMessage(null);
    if (mode === 'rest') {
      if (restRemaining === 0) setRestRemaining(restDuration);
      setRestRunning((r) => !r);
    } else if (mode === 'countdown') {
      if (customRemaining === 0) {
        const total = Math.max(1, (Number(customMinutes) || 0) * 60 + (Number(customSeconds) || 0));
        setCustomRemaining(total);
      }
      setCustomRunning((r) => !r);
    } else {
      setStopwatchRunning((r) => !r);
    }
  };

  const handleReset = () => {
    setAlertMessage(null);
    if (mode === 'rest') {
      setRestRunning(false);
      setRestRemaining(restDuration);
    } else if (mode === 'countdown') {
      setCustomRunning(false);
      setCustomRemaining(Math.max(1, (Number(customMinutes) || 0) * 60 + (Number(customSeconds) || 0)));
    } else {
      setStopwatchRunning(false);
      setStopwatchElapsed(0);
    }
  };

  return (
    <div className="space-y-6">
      {alertMessage && (
        <div
          role="status"
          className="rounded-xl border border-emerald-500/50 bg-emerald-500/10 px-5 py-3.5 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-2.5 text-sm font-medium text-emerald-300">
            <Bell className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{alertMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setAlertMessage(null)}
            className="text-xs font-medium text-emerald-300 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      <section className="rounded-xl border border-slate-800 bg-[#111722] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">Workout Timer & Stopwatch</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Time rest intervals between sets, custom blocks, or continuous conditioning
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B0F14] border border-slate-800">
              {(
                [
                  ['rest', 'Rest Timer'],
                  ['countdown', 'Custom Countdown'],
                  ['stopwatch', 'Stopwatch'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setMode(key);
                    setAlertMessage(null);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    mode === key
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              aria-pressed={soundEnabled}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                soundEnabled
                  ? 'border-sky-500/50 text-sky-300 bg-sky-500/10'
                  : 'border-slate-700 text-slate-400'
              }`}
            >
              {soundEnabled ? 'Sound On' : 'Sound Muted'}
            </button>
          </div>
        </div>

        <div className="py-10 flex flex-col items-center justify-center text-center">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 mb-3">
            <Timer className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            <span>
              {mode === 'rest'
                ? 'Between-Sets Rest Timer'
                : mode === 'countdown'
                ? 'Custom Countdown Timer'
                : 'Workout Stopwatch'}
            </span>
          </div>

          <div
            data-testid="timer-display"
            className="text-6xl sm:text-7xl font-semibold tracking-tight text-slate-100 font-mono-tabular"
          >
            {formatSecondsClock(activeSeconds)}
          </div>

          <div className="mt-8 flex items-center gap-3">
            <button
              type="button"
              onClick={handleStartPause}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition-colors"
            >
              {isRunning ? (
                <>
                  <Pause className="h-4 w-4" aria-hidden="true" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" aria-hidden="true" />
                  {activeSeconds === 0 && mode !== 'stopwatch' ? 'Start' : activeSeconds !== restDuration && mode === 'rest' ? 'Resume' : 'Start'}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-5 py-2.5 text-sm font-medium text-slate-200 hover:border-slate-500 hover:text-white transition-colors"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset
            </button>
          </div>
        </div>

        {/* Mode-Specific Controls */}
        {mode === 'rest' && (
          <div className="pt-5 border-t border-slate-800">
            <p className="text-xs font-medium text-slate-400 mb-3">Quick Rest Presets</p>
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
              {[30, 45, 60, 90, 120, 180].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => applyRestPreset(sec)}
                  className={`rounded-lg border py-2 text-sm font-medium font-mono-tabular transition-colors ${
                    restDuration === sec
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                      : 'border-slate-700 bg-[#0B0F14] text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {sec >= 60 ? `${sec / 60} min` : `${sec}s`}
                </button>
              ))}
            </div>
          </div>
        )}

        {mode === 'countdown' && (
          <div className="pt-5 border-t border-slate-800 flex flex-wrap items-end justify-center gap-4">
            <div>
              <label htmlFor="custom-min" className="block text-xs text-slate-400 mb-1">
                Minutes
              </label>
              <input
                id="custom-min"
                type="number"
                min={0}
                max={180}
                value={customMinutes}
                onChange={(e) => setCustomMinutes(Number(e.target.value))}
                className="w-24 rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 font-mono-tabular"
              />
            </div>
            <div>
              <label htmlFor="custom-sec" className="block text-xs text-slate-400 mb-1">
                Seconds
              </label>
              <input
                id="custom-sec"
                type="number"
                min={0}
                max={59}
                value={customSeconds}
                onChange={(e) => setCustomSeconds(Number(e.target.value))}
                className="w-24 rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 font-mono-tabular"
              />
            </div>
            <button
              type="button"
              onClick={applyCustomTime}
              className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-100 hover:bg-slate-700 transition-colors"
            >
              Set Countdown
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
