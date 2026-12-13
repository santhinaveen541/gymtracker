import { useMemo, useState, type FormEvent } from 'react';
import { CalendarCheck, CheckCircle2, Flame, Trash2 } from 'lucide-react';
import type { DailyActivity, WorkoutPlan } from '../types/gym.ts';
import { api } from '../utils/api.ts';
import { calculateActiveStreak } from '../utils/fitnessMath.ts';

interface DailyActivityModuleProps {
  activities: DailyActivity[];
  plans: WorkoutPlan[];
  todayStr: string;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function DailyActivityModule({
  activities,
  plans,
  todayStr,
  onRefresh,
  onNotify,
}: DailyActivityModuleProps) {
  const [activityDate, setActivityDate] = useState(todayStr);
  const [workoutSummary, setWorkoutSummary] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [caloriesBurned, setCaloriesBurned] = useState(290);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [calendarMonth, setCalendarMonth] = useState(todayStr.slice(0, 7)); // YYYY-MM

  const streak = useMemo(() => calculateActiveStreak(activities, todayStr), [activities, todayStr]);
  const completedCount = useMemo(
    () => activities.filter((a) => a.completed === 1).length,
    [activities]
  );

  const todayDow = new Date(`${todayStr}T12:00:00Z`).getUTCDay();
  const todaysPlan = plans.find((p) => p.day_of_week === todayDow);
  const isTodayLogged = activities.some((a) => a.activity_date === todayStr && a.completed === 1);

  const activityByDate = useMemo(() => {
    const map = new Map<string, DailyActivity>();
    for (const a of activities) {
      map.set(a.activity_date, a);
    }
    return map;
  }, [activities]);

  // Build calendar cells for selected YYYY-MM
  const calendarDays = useMemo(() => {
    const [yr, mo] = calendarMonth.split('-').map(Number);
    const first = new Date(Date.UTC(yr, mo - 1, 1));
    const daysInMonth = new Date(Date.UTC(yr, mo, 0)).getUTCDate();
    const startPad = first.getUTCDay();
    const cells: { day: number | null; iso: string | null }[] = [];
    for (let i = 0; i < startPad; i++) cells.push({ day: null, iso: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${calendarMonth}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, iso });
    }
    return cells;
  }, [calendarMonth]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!workoutSummary.trim()) {
      onNotify('Enter a brief summary of your daily workout or activity.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await api.saveActivity({
        activity_date: activityDate,
        completed: 1,
        workout_summary: workoutSummary.trim(),
        duration_minutes: Number(durationMinutes) || 30,
        calories_burned: Number(caloriesBurned) || 200,
        notes,
      });
      setWorkoutSummary('');
      setNotes('');
      await onRefresh();
      onNotify('Daily activity recorded.', 'success');
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Failed to save activity.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkPlannedComplete = async () => {
    try {
      await api.saveActivity({
        activity_date: todayStr,
        completed: 1,
        plan_id: todaysPlan?.id ?? null,
        workout_summary: todaysPlan?.workout_title || 'Planned Workout Completed',
        duration_minutes: todaysPlan?.target_duration || 45,
        calories_burned: Math.round((todaysPlan?.target_duration || 45) * 6.5),
        notes: 'Completed scheduled daily workout',
      });
      await onRefresh();
      onNotify('Today’s planned workout marked as completed.', 'success');
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Failed to mark workout complete.', 'error');
    }
  };

  const handleDelete = async (item: DailyActivity) => {
    try {
      await api.deleteActivity(item.id);
      await onRefresh();
      onNotify(`Removed activity log for ${item.activity_date}.`, 'success');
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Failed to delete entry.', 'error');
    }
  };

  const monthActiveCount = calendarDays.filter(
    (c) => c.iso && activityByDate.get(c.iso)?.completed === 1
  ).length;

  return (
    <div className="space-y-6">
      {/* Consistency Metrics & Today's Plan Action */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-800 bg-[#111722] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Current Streak</span>
            <Flame className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-semibold text-slate-100 font-mono-tabular">
            {streak} days
          </p>
          <p className="mt-1 text-xs text-slate-400">Consecutive completed days</p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#111722] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Active Days Logged</span>
            <CalendarCheck className="h-4 w-4 text-sky-400" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-semibold text-slate-100 font-mono-tabular">
            {completedCount} <span className="text-sm font-normal text-slate-400">({monthActiveCount} this month)</span>
          </p>
          <p className="mt-1 text-xs text-slate-400">Total active training days</p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#111722] p-5 flex flex-col justify-between">
          <div>
            <p className="text-xs text-slate-400">Today’s Planned Session</p>
            <p className="mt-1.5 text-base font-medium text-slate-100">
              {todaysPlan ? todaysPlan.workout_title : 'Flexible Activity'}
            </p>
          </div>
          <div className="mt-3">
            <button
              type="button"
              onClick={handleMarkPlannedComplete}
              disabled={isTodayLogged}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 transition-colors"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {isTodayLogged ? 'Today Completed' : 'Mark Planned Workout Complete'}
            </button>
          </div>
        </div>
      </section>

      {/* Record Activity Form + Interactive Workout Calendar */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#111722] p-6">
          <h2 className="text-lg font-semibold text-slate-100">Record Daily Activity</h2>
          <p className="text-xs text-slate-400 mt-0.5 mb-4">
            Log a completed session or active recovery day
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="act-date" className="block text-xs font-medium text-slate-300 mb-1.5">
                Date
              </label>
              <input
                id="act-date"
                type="date"
                value={activityDate}
                onChange={(e) => setActivityDate(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 font-mono-tabular"
              />
            </div>

            <div>
              <label htmlFor="act-summary" className="block text-xs font-medium text-slate-300 mb-1.5">
                Activity Summary
              </label>
              <input
                id="act-summary"
                type="text"
                required
                value={workoutSummary}
                onChange={(e) => setWorkoutSummary(e.target.value)}
                placeholder="e.g. Upper Body Strength + 15 min walk"
                className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="act-dur" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Duration (min)
                </label>
                <input
                  id="act-dur"
                  type="number"
                  min={5}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 font-mono-tabular"
                />
              </div>
              <div>
                <label htmlFor="act-cal" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Est. Burn (kcal)
                </label>
                <input
                  id="act-cal"
                  type="number"
                  min={0}
                  value={caloriesBurned}
                  onChange={(e) => setCaloriesBurned(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 font-mono-tabular"
                />
              </div>
            </div>

            <div>
              <label htmlFor="act-notes" className="block text-xs font-medium text-slate-300 mb-1.5">
                Notes
              </label>
              <input
                id="act-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional reflection or recovery notes"
                className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60 transition-colors"
            >
              {submitting ? 'Saving...' : 'Save Daily Activity'}
            </button>
          </form>
        </div>

        {/* Workout Calendar */}
        <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#111722] p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-100">Workout Calendar</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Click any day to select its date; highlighted cells indicate active days
              </p>
            </div>
            <input
              type="month"
              aria-label="Select calendar month"
              value={calendarMonth}
              onChange={(e) => setCalendarMonth(e.target.value)}
              className="rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-1.5 text-xs text-slate-100 font-mono-tabular"
            />
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-xs text-slate-500 mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1 font-medium">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {calendarDays.map((cell, idx) => {
              if (!cell.day || !cell.iso) {
                return <div key={idx} className="h-12 rounded-lg bg-transparent" />;
              }
              const entry = activityByDate.get(cell.iso);
              const isActive = entry?.completed === 1;
              const isToday = cell.iso === todayStr;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => setActivityDate(cell.iso!)}
                  title={entry ? `${entry.workout_summary} (${entry.duration_minutes} min)` : cell.iso}
                  className={`h-12 rounded-lg border flex flex-col items-center justify-center text-xs font-mono-tabular transition-colors ${
                    isActive
                      ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-200 font-semibold'
                      : isToday
                      ? 'border-sky-400/70 bg-[#0B0F14] text-sky-300'
                      : 'border-slate-800 bg-[#0B0F14] text-slate-400 hover:border-slate-600'
                  }`}
                >
                  <span>{cell.day}</span>
                  {isActive && <span className="text-[10px] text-emerald-300">Done</span>}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Daily Activity History */}
      <section className="rounded-xl border border-slate-800 bg-[#111722] p-6">
        <h2 className="text-lg font-semibold text-slate-100 mb-4">Daily Activity History</h2>
        {activities.length === 0 ? (
          <p className="text-sm text-slate-400">No daily activity logged yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400">
                  <th className="py-2.5 pr-4 font-medium">Date</th>
                  <th className="py-2.5 px-4 font-medium">Summary</th>
                  <th className="py-2.5 px-4 font-medium text-right">Duration</th>
                  <th className="py-2.5 px-4 font-medium text-right">Est. Burn</th>
                  <th className="py-2.5 pl-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {activities.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-800/30">
                    <td className="py-3 pr-4 font-mono-tabular text-slate-300">{a.activity_date}</td>
                    <td className="py-3 px-4 text-slate-100">
                      <div>{a.workout_summary}</div>
                      {a.notes && <div className="text-xs text-slate-400">{a.notes}</div>}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-slate-300">
                      {a.duration_minutes} min
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-slate-300">
                      {a.calories_burned} kcal
                    </td>
                    <td className="py-3 pl-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(a)}
                        aria-label={`Delete activity for ${a.activity_date}`}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:border-rose-500/70 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
