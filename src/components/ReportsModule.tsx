import { useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import type {
  DailyActivity,
  FitnessGoal,
  FitnessProfile,
  FoodLog,
  WorkoutSession,
} from '../types/gym.ts';
import { ChartCanvas } from './ChartCanvas.tsx';

interface ReportsModuleProps {
  workouts: WorkoutSession[];
  activities: DailyActivity[];
  foodLogs: FoodLog[];
  goals: FitnessGoal[];
  profile: FitnessProfile | null;
  todayStr: string;
}

export function ReportsModule({
  workouts,
  activities,
  foodLogs,
  goals,
  profile,
  todayStr,
}: ReportsModuleProps) {
  const [selectedMonth, setSelectedMonth] = useState(todayStr.slice(0, 7));

  const completedWorkouts = useMemo(
    () => workouts.filter((w) => w.status === 'completed'),
    [workouts]
  );

  const monthlyWorkouts = useMemo(
    () => completedWorkouts.filter((w) => w.workout_date.startsWith(selectedMonth)),
    [completedWorkouts, selectedMonth]
  );

  const monthlyDuration = monthlyWorkouts.reduce((sum, w) => sum + w.duration_minutes, 0);
  const monthlyActivities = activities.filter(
    (a) => a.completed === 1 && a.activity_date.startsWith(selectedMonth)
  );
  const monthlyFoodLogs = foodLogs.filter((f) => f.log_date.startsWith(selectedMonth));

  const uniqueFoodDays = new Set(monthlyFoodLogs.map((f) => f.log_date)).size || 1;
  const avgDailyCalories = Math.round(
    monthlyFoodLogs.reduce((sum, f) => sum + f.calories, 0) / uniqueFoodDays
  );
  const avgDailyProtein = Math.round(
    monthlyFoodLogs.reduce((sum, f) => sum + f.protein_g, 0) / uniqueFoodDays
  );

  // Weekly breakdown inside selected month (Weeks 1..5)
  const weeklyChartConfig = useMemo(() => {
    const weeks = [0, 0, 0, 0, 0];
    for (const w of monthlyWorkouts) {
      const day = Number(w.workout_date.slice(8, 10));
      const idx = Math.min(4, Math.floor((day - 1) / 7));
      weeks[idx] += 1;
    }
    return {
      type: 'bar' as const,
      data: {
        labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5'],
        datasets: [
          {
            label: 'Workouts Completed',
            data: weeks,
            backgroundColor: '#10b981',
            borderRadius: 6,
          },
        ],
      },
      options: {
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#94a3b8' } },
          y: {
            beginAtZero: true,
            ticks: { stepSize: 1, color: '#94a3b8' },
            grid: { color: 'rgba(148, 163, 184, 0.1)' },
          },
        },
      },
    };
  }, [monthlyWorkouts]);

  // Nutrition chart over last 7 logged dates
  const nutritionChartConfig = useMemo(() => {
    const dayMap = new Map<string, { cal: number; prot: number }>();
    for (const log of foodLogs) {
      const cur = dayMap.get(log.log_date) ?? { cal: 0, prot: 0 };
      cur.cal += log.calories;
      cur.prot += log.protein_g;
      dayMap.set(log.log_date, cur);
    }
    const dates = Array.from(dayMap.keys()).sort().slice(-7);
    return {
      type: 'line' as const,
      data: {
        labels: dates.map((d) => d.slice(5)),
        datasets: [
          {
            label: 'Protein (g)',
            data: dates.map((d) => Math.round(dayMap.get(d)!.prot)),
            borderColor: '#10b981',
            backgroundColor: 'rgba(16, 185, 129, 0.12)',
            yAxisID: 'y',
            tension: 0.3,
          },
          {
            label: 'Calories (kcal)',
            data: dates.map((d) => Math.round(dayMap.get(d)!.cal)),
            borderColor: '#38bdf8',
            backgroundColor: 'rgba(56, 189, 248, 0.1)',
            yAxisID: 'y1',
            tension: 0.3,
          },
        ],
      },
      options: {
        plugins: { legend: { labels: { color: '#cbd5e1', font: { size: 12 } } } },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#94a3b8' } },
          y: {
            type: 'linear' as const,
            position: 'left' as const,
            beginAtZero: true,
            grid: { color: 'rgba(148, 163, 184, 0.1)' },
            ticks: { color: '#10b981' },
          },
          y1: {
            type: 'linear' as const,
            position: 'right' as const,
            beginAtZero: true,
            grid: { drawOnChartArea: false },
            ticks: { color: '#38bdf8' },
          },
        },
      },
    };
  }, [foodLogs]);

  return (
    <div className="space-y-6">
      {/* Header & Print Trigger */}
      <section className="rounded-xl border border-slate-800 bg-[#111722] p-6 print-surface flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">
            Monthly Fitness Report & Analytics
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {profile?.full_name || 'Personal Athlete'} · Goal: {profile?.fitness_goal || 'General fitness'} · Reporting period: {selectedMonth}
          </p>
        </div>

        <div className="flex items-center gap-3 no-print">
          <input
            type="month"
            aria-label="Report month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-xs text-slate-100 font-mono-tabular"
          />
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            Print Monthly Report
          </button>
        </div>
      </section>

      {/* Summary KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-800 bg-[#111722] p-5 print-surface">
          <p className="text-xs text-slate-400">Monthly Workouts Completed</p>
          <p className="mt-2 text-3xl font-semibold text-slate-100 font-mono-tabular">
            {monthlyWorkouts.length}
          </p>
          <p className="mt-1 text-xs text-slate-400 font-mono-tabular">
            {completedWorkouts.length} lifetime total
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#111722] p-5 print-surface">
          <p className="text-xs text-slate-400">Total Workout Duration</p>
          <p className="mt-2 text-3xl font-semibold text-slate-100 font-mono-tabular">
            {monthlyDuration} <span className="text-sm font-normal text-slate-400">min</span>
          </p>
          <p className="mt-1 text-xs text-slate-400 font-mono-tabular">
            {monthlyActivities.length} active days logged
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#111722] p-5 print-surface">
          <p className="text-xs text-slate-400">Avg Daily Protein / Calories</p>
          <p className="mt-2 text-2xl font-semibold text-emerald-400 font-mono-tabular">
            {avgDailyProtein}g <span className="text-slate-400 text-sm">/ {avgDailyCalories} kcal</span>
          </p>
          <p className="mt-1 text-xs text-slate-400">Across {monthlyFoodLogs.length} logged items</p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#111722] p-5 print-surface">
          <p className="text-xs text-slate-400">Goals Completed</p>
          <p className="mt-2 text-3xl font-semibold text-sky-400 font-mono-tabular">
            {goals.filter((g) => g.status === 'completed').length}
            <span className="text-sm font-normal text-slate-400"> / {goals.length}</span>
          </p>
          <p className="mt-1 text-xs text-slate-400">Personal milestones</p>
        </div>
      </section>

      {/* Progress Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-800 bg-[#111722] p-6 print-surface">
          <h3 className="text-base font-semibold text-slate-100">Weekly Activity in {selectedMonth}</h3>
          <p className="text-xs text-slate-400 mt-0.5 mb-4">Workouts completed per week</p>
          <ChartCanvas
            config={weeklyChartConfig}
            height={230}
            ariaLabel="Monthly weekly workouts completed bar chart"
          />
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#111722] p-6 print-surface">
          <h3 className="text-base font-semibold text-slate-100">Recent Nutrition Summary</h3>
          <p className="text-xs text-slate-400 mt-0.5 mb-4">Daily protein (g) and calories (kcal)</p>
          <ChartCanvas
            config={nutritionChartConfig}
            height={230}
            ariaLabel="Recent daily protein and calories line chart"
          />
        </div>
      </section>

      {/* Printable Monthly Session Breakdown */}
      <section className="rounded-xl border border-slate-800 bg-[#111722] p-6 print-surface">
        <h3 className="text-base font-semibold text-slate-100 mb-4">
          Recorded Workouts for {selectedMonth}
        </h3>
        {monthlyWorkouts.length === 0 ? (
          <p className="text-sm text-slate-400">No completed workouts found for {selectedMonth}.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-4 font-medium">Date</th>
                  <th className="py-2 px-4 font-medium">Session Title</th>
                  <th className="py-2 px-4 font-medium">Category</th>
                  <th className="py-2 px-4 font-medium text-right">Exercises</th>
                  <th className="py-2 pl-4 font-medium text-right">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {monthlyWorkouts.map((w) => (
                  <tr key={w.id}>
                    <td className="py-2.5 pr-4 font-mono-tabular text-slate-300">{w.workout_date}</td>
                    <td className="py-2.5 px-4 text-slate-100 font-medium">{w.title}</td>
                    <td className="py-2.5 px-4 text-slate-300">{w.category}</td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-300">
                      {w.exercises.length}
                    </td>
                    <td className="py-2.5 pl-4 text-right font-mono-tabular text-slate-200">
                      {w.duration_minutes} min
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
