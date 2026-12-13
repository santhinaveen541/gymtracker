import { useMemo } from 'react';
import { BarChart3, Clock, TrendingUp } from 'lucide-react';
import type { WorkoutSession } from '../types/gym.ts';
import { analyzeWorkoutPatterns } from '../utils/fitnessMath.ts';
import { ChartCanvas } from './ChartCanvas.tsx';

interface PatternAnalysisModuleProps {
  workouts: WorkoutSession[];
  todayStr: string;
}

export function PatternAnalysisModule({ workouts, todayStr }: PatternAnalysisModuleProps) {
  const analysis = useMemo(() => analyzeWorkoutPatterns(workouts, todayStr), [workouts, todayStr]);

  const completedAsc = useMemo(
    () =>
      workouts
        .filter((w) => w.status === 'completed')
        .sort((a, b) => (a.workout_date > b.workout_date ? 1 : -1))
        .slice(-10),
    [workouts]
  );

  const muscleChartConfig = useMemo(
    () => ({
      type: 'bar' as const,
      data: {
        labels: analysis.muscleCounts.map((m) => m.category),
        datasets: [
          {
            label: 'Total Sets',
            data: analysis.muscleCounts.map((m) => m.totalSets),
            backgroundColor: '#38bdf8',
            borderRadius: 6,
          },
          {
            label: 'Sessions',
            data: analysis.muscleCounts.map((m) => m.count),
            backgroundColor: '#10b981',
            borderRadius: 6,
          },
        ],
      },
      options: {
        plugins: {
          legend: { labels: { color: '#cbd5e1', font: { size: 12 } } },
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#94a3b8' } },
          y: { beginAtZero: true, grid: { color: 'rgba(148, 163, 184, 0.1)' }, ticks: { color: '#94a3b8' } },
        },
      },
    }),
    [analysis]
  );

  const trendChartConfig = useMemo(
    () => ({
      type: 'line' as const,
      data: {
        labels: completedAsc.map((w) => w.workout_date.slice(5)),
        datasets: [
          {
            label: 'Duration (min)',
            data: completedAsc.map((w) => w.duration_minutes),
            borderColor: '#10b981',
            backgroundColor: 'rgba(16, 185, 129, 0.12)',
            fill: true,
            tension: 0.3,
          },
          {
            label: 'Total Reps',
            data: completedAsc.map((w) =>
              w.exercises.reduce((acc, ex) => acc + ex.sets * ex.reps, 0)
            ),
            borderColor: '#38bdf8',
            tension: 0.3,
          },
        ],
      },
      options: {
        plugins: {
          legend: { labels: { color: '#cbd5e1', font: { size: 12 } } },
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#94a3b8' } },
          y: { beginAtZero: true, grid: { color: 'rgba(148, 163, 184, 0.1)' }, ticks: { color: '#94a3b8' } },
        },
      },
    }),
    [completedAsc]
  );

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-800 bg-[#111722] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Weekly Frequency</span>
            <TrendingUp className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-semibold text-slate-100 font-mono-tabular">
            {analysis.weeklyFrequency} <span className="text-sm font-normal text-slate-400">/ wk</span>
          </p>
          <p className="mt-1 text-xs text-slate-400">28-day rolling average</p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#111722] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Avg Session Duration</span>
            <Clock className="h-4 w-4 text-sky-400" aria-hidden="true" />
          </div>
          <p className="mt-2 text-3xl font-semibold text-slate-100 font-mono-tabular">
            {analysis.averageDuration} <span className="text-sm font-normal text-slate-400">min</span>
          </p>
          <p className="mt-1 text-xs text-slate-400">Across completed sessions</p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#111722] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Most Trained Group</span>
            <BarChart3 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-slate-100">
            {analysis.mostTrained || 'None yet'}
          </p>
          <p className="mt-1 text-xs text-slate-400">Highest session frequency</p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#111722] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Least Trained Group</span>
            <BarChart3 className="h-4 w-4 text-sky-400" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-slate-100">
            {analysis.leastTrained || 'None yet'}
          </p>
          <p className="mt-1 text-xs text-slate-400">Opportunity for balance</p>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-800 bg-[#111722] p-6">
          <h2 className="text-base font-semibold text-slate-100">Muscle Group Volume & Frequency</h2>
          <p className="text-xs text-slate-400 mt-0.5 mb-4">
            Total working sets and sessions logged per muscle group
          </p>
          <ChartCanvas
            config={muscleChartConfig}
            height={260}
            ariaLabel="Muscle group sets and sessions comparison chart"
          />
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#111722] p-6">
          <h2 className="text-base font-semibold text-slate-100">Duration & Rep Output Over Time</h2>
          <p className="text-xs text-slate-400 mt-0.5 mb-4">
            Recent 10 sessions comparing training duration and total repetitions
          </p>
          <ChartCanvas
            config={trendChartConfig}
            height={260}
            ariaLabel="Workout duration and repetitions trend chart"
          />
        </div>
      </section>

      <section className="rounded-xl border border-slate-800 bg-[#111722] p-6">
        <h2 className="text-lg font-semibold text-slate-100 mb-3">
          Consistency & Training Gap Insights
        </h2>
        {analysis.trainingGaps.length === 0 ? (
          <p className="text-sm text-emerald-400">
            Consistent cadence detected—no extended training gaps longer than 3 days between recorded workouts.
          </p>
        ) : (
          <div className="space-y-2.5">
            <p className="text-xs text-slate-400">
              Intervals longer than 3 days between recorded training sessions:
            </p>
            <ul className="divide-y divide-slate-800 text-sm">
              {analysis.trainingGaps.map((gap, idx) => (
                <li key={idx} className="py-2.5 flex items-center justify-between">
                  <span className="text-slate-200 font-mono-tabular">
                    {gap.from} → {gap.to}
                  </span>
                  <span className="text-sky-400 font-mono-tabular">{gap.days} days between sessions</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
