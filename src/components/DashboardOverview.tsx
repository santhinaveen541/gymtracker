import { useMemo } from 'react';
import {
  Activity,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Dumbbell,
  Flame,
  Target,
  Timer,
  Utensils,
} from 'lucide-react';
import type {
  DailyActivity,
  FitnessGoal,
  FitnessProfile,
  FoodLog,
  WorkoutPlan,
  WorkoutSession,
} from '../types/gym.ts';
import {
  calculateActiveStreak,
  formatSecondsClock,
  suggestNextWorkout,
} from '../utils/fitnessMath.ts';
import { ChartCanvas } from './ChartCanvas.tsx';

export type NavSection =
  | 'overview'
  | 'workouts'
  | 'timer'
  | 'activity'
  | 'foods'
  | 'patterns'
  | 'goals'
  | 'planner'
  | 'profile'
  | 'library'
  | 'performance'
  | 'reports';

interface DashboardOverviewProps {
  workouts: WorkoutSession[];
  plans: WorkoutPlan[];
  activities: DailyActivity[];
  foodLogs: FoodLog[];
  goals: FitnessGoal[];
  profile: FitnessProfile | null;
  todayStr: string;
  timerSeconds: number;
  timerRunning: boolean;
  onStartQuickRest: (seconds: number) => void;
  onToggleTimer: () => void;
  onResetTimer: () => void;
  onMarkTodayComplete: (plan: WorkoutPlan | undefined) => Promise<void>;
  onNavigate: (section: NavSection) => void;
}

export function DashboardOverview({
  workouts,
  plans,
  activities,
  foodLogs,
  goals,
  profile,
  todayStr,
  timerSeconds,
  timerRunning,
  onStartQuickRest,
  onToggleTimer,
  onResetTimer,
  onMarkTodayComplete,
  onNavigate,
}: DashboardOverviewProps) {
  const completedWorkouts = useMemo(
    () => workouts.filter((w) => w.status === 'completed'),
    [workouts]
  );

  const todayDow = new Date(`${todayStr}T12:00:00Z`).getUTCDay();
  const todaysPlan = plans.find((p) => p.day_of_week === todayDow);
  const todayActivity = activities.find((a) => a.activity_date === todayStr && a.completed === 1);
  const activeStreak = useMemo(
    () => calculateActiveStreak(activities, todayStr),
    [activities, todayStr]
  );

  const todaysNutrition = useMemo(() => {
    const todaysLogs = foodLogs.filter((l) => l.log_date === todayStr);
    return {
      calories: Math.round(todaysLogs.reduce((sum, l) => sum + l.calories, 0)),
      protein: Math.round(todaysLogs.reduce((sum, l) => sum + l.protein_g, 0)),
      entries: todaysLogs.length,
    };
  }, [foodLogs, todayStr]);

  const suggestion = useMemo(
    () => suggestNextWorkout(workouts, plans, todayStr),
    [workouts, plans, todayStr]
  );

  // Weekly chart: last 7 days workout duration & sets
  const weeklyChartConfig = useMemo(() => {
    const labels: string[] = [];
    const durations: number[] = [];
    for (let i = 6; i >= 0; i--) {
      const dt = new Date(`${todayStr}T12:00:00Z`);
      dt.setUTCDate(dt.getUTCDate() - i);
      const iso = dt.toISOString().slice(0, 10);
      labels.push(dt.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }));
      const dayMins = completedWorkouts
        .filter((w) => w.workout_date === iso)
        .reduce((sum, w) => sum + w.duration_minutes, 0);
      durations.push(dayMins);
    }

    return {
      type: 'bar' as const,
      data: {
        labels,
        datasets: [
          {
            label: 'Minutes Trained',
            data: durations,
            backgroundColor: '#10b981',
            borderRadius: 6,
            maxBarThickness: 32,
          },
        ],
      },
      options: {
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0f172a',
            borderColor: '#334155',
            borderWidth: 1,
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: '#94a3b8', font: { size: 12 } },
          },
          y: {
            beginAtZero: true,
            grid: { color: 'rgba(148, 163, 184, 0.1)' },
            ticks: { color: '#94a3b8', font: { size: 12 } },
          },
        },
      },
    };
  }, [completedWorkouts, todayStr]);

  const proteinTarget = profile?.daily_protein_target || 145;
  const calorieTarget = profile?.daily_calorie_target || 2400;
  const proteinPct = Math.min(100, Math.round((todaysNutrition.protein / proteinTarget) * 100));
  const activeGoals = goals.filter((g) => g.status === 'pending').slice(0, 3);
  const recentWorkouts = completedWorkouts.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Hero Summary Banner */}
      <section className="relative overflow-hidden rounded-xl border border-slate-800 bg-[#111722]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="p-6 lg:p-7 lg:col-span-7 flex flex-col justify-between gap-5">
            <div>
              <p className="text-xs font-medium tracking-wide text-emerald-400">
                Personal Training Overview
              </p>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-100 text-balance">
                Ready for {todaysPlan?.is_rest_day ? 'Active Recovery' : todaysPlan?.workout_title || 'Today’s Training'}
              </h2>
              <p className="mt-2 text-sm text-slate-400 max-w-xl leading-relaxed">
                {suggestion.reason}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('workouts')}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0"
              >
                <Dumbbell className="h-4 w-4" aria-hidden="true" />
                Log Workout
              </button>
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/70 px-4 py-2.5 text-sm font-medium text-slate-200 hover:border-slate-500 hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                View Weekly Plan
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="relative min-h-[180px] lg:col-span-5 bg-slate-900">
            <img
              src="/src/assets/images/gym_hero_banner_1797175536516.jpg"
              alt="Strength training rack and barbell plates"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-[#111722] via-[#111722]/45 to-transparent" />
          </div>
        </div>
      </section>

      {/* Top KPI Strip (4 Columns) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-800 bg-[#111722] p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Total Workouts</span>
            <Dumbbell className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          </div>
          <p className="mt-2.5 text-3xl font-semibold text-slate-100 font-mono-tabular" data-testid="kpi-total-workouts">
            {completedWorkouts.length}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Completed sessions logged
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#111722] p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Daily Activity Streak</span>
            <Flame className="h-4 w-4 text-sky-400" aria-hidden="true" />
          </div>
          <p className="mt-2.5 text-3xl font-semibold text-slate-100 font-mono-tabular">
            {activeStreak} <span className="text-base font-normal text-slate-400">days</span>
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {activities.filter((a) => a.completed === 1).length} total active days
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#111722] p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Protein Today</span>
            <Utensils className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          </div>
          <p className="mt-2.5 text-3xl font-semibold text-slate-100 font-mono-tabular">
            {todaysNutrition.protein}g
            <span className="text-sm font-normal text-slate-400"> / {proteinTarget}g</span>
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {todaysNutrition.calories} / {calorieTarget} kcal today
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#111722] p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Active Goals</span>
            <Target className="h-4 w-4 text-sky-400" aria-hidden="true" />
          </div>
          <p className="mt-2.5 text-3xl font-semibold text-slate-100 font-mono-tabular">
            {goals.filter((g) => g.status === 'completed').length}
            <span className="text-sm font-normal text-slate-400"> / {goals.length} done</span>
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {goals.filter((g) => g.status === 'pending').length} in progress
          </p>
        </div>
      </section>

      {/* Main 3-Column Operational Row: Today's Planned Workout, Quick Workout Timer, Next Workout Suggestion */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Today's Planned Workout & Daily Activity */}
        <div className="rounded-xl border border-slate-800 bg-[#111722] p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-100">Today’s Planned Workout</h3>
              <CalendarCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            </div>
            <p className="mt-3 text-lg font-medium text-slate-100">
              {todaysPlan ? todaysPlan.workout_title : 'Open Training Day'}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {todaysPlan
                ? `${todaysPlan.category} · ${todaysPlan.target_duration} min target`
                : 'No schedule set for today'}
            </p>
            {todaysPlan?.notes && (
              <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">{todaysPlan.notes}</p>
            )}
          </div>

          <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-3">
            {todayActivity ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Completed today ({todayActivity.duration_minutes} min)
              </span>
            ) : (
              <span className="text-xs text-slate-400">Not marked completed yet</span>
            )}
            <button
              type="button"
              onClick={() => onMarkTodayComplete(todaysPlan)}
              disabled={Boolean(todayActivity)}
              className="rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 px-3 py-1.5 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              {todayActivity ? 'Logged' : 'Mark Complete'}
            </button>
          </div>
        </div>

        {/* Quick Workout Timer */}
        <div className="rounded-xl border border-slate-800 bg-[#111722] p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-100">Quick Rest Timer</h3>
              <Timer className="h-4 w-4 text-sky-400" aria-hidden="true" />
            </div>
            <p className="mt-3 text-4xl font-semibold tracking-tight text-slate-100 font-mono-tabular">
              {formatSecondsClock(timerSeconds)}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {timerRunning ? 'Timer running' : 'Select a quick rest preset or open full timer'}
            </p>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-slate-800">
            <div className="flex items-center gap-2">
              {[30, 60, 90, 120].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => onStartQuickRest(sec)}
                  className="flex-1 rounded-md border border-slate-700 bg-slate-900/60 py-1.5 text-xs font-medium text-slate-300 hover:border-emerald-500/60 hover:text-white transition-colors font-mono-tabular"
                >
                  {sec}s
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleTimer}
                  className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition-colors"
                >
                  {timerRunning ? 'Pause' : 'Start'}
                </button>
                <button
                  type="button"
                  onClick={onResetTimer}
                  className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white transition-colors"
                >
                  Reset
                </button>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('timer')}
                className="text-xs font-medium text-sky-400 hover:text-sky-300 whitespace-nowrap"
              >
                Full Timer
              </button>
            </div>
          </div>
        </div>

        {/* Next Workout Suggestion */}
        <div className="rounded-xl border border-slate-800 bg-[#111722] p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-100">Next Workout Suggestion</h3>
              <Activity className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            </div>
            <p className="mt-3 text-lg font-medium text-slate-100">{suggestion.title}</p>
            <p className="mt-1 text-xs text-slate-400">
              Focus: {suggestion.recommendedCategory} · {suggestion.isRecoveryRecommended ? 'Recovery priority' : 'Ready to train'}
            </p>
            <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">
              {suggestion.recoveryNotice}
            </p>
          </div>

          <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
            <span className="text-xs text-slate-400 truncate">
              {suggestion.suggestedExercises.slice(0, 2).join(' · ')}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="text-xs font-medium text-emerald-400 hover:text-emerald-300 whitespace-nowrap shrink-0 ml-2"
            >
              Open Planner
            </button>
          </div>
        </div>
      </section>

      {/* Weekly Workout Chart & Nutrition + Goals Summary */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#111722] p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-100">Weekly Workout Volume</h3>
              <p className="text-xs text-slate-400 mt-0.5">Training minutes logged over the last 7 days</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('patterns')}
              className="text-xs font-medium text-sky-400 hover:text-sky-300 whitespace-nowrap"
            >
              Pattern Analysis
            </button>
          </div>
          <ChartCanvas config={weeklyChartConfig} height={220} ariaLabel="Weekly workout minutes bar chart" />
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#111722] p-5 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-100">Nutrition & Goals Snapshot</h3>
              <button
                type="button"
                onClick={() => onNavigate('foods')}
                className="text-xs font-medium text-emerald-400 hover:text-emerald-300"
              >
                Log Meal
              </button>
            </div>

            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300">Daily Protein Target</span>
                <span className="text-slate-200 font-mono-tabular">
                  {todaysNutrition.protein}g / {proteinTarget}g ({proteinPct}%)
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${proteinPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                Priority Goals
              </h4>
              <button
                type="button"
                onClick={() => onNavigate('goals')}
                className="text-xs font-medium text-sky-400 hover:text-sky-300"
              >
                Manage Goals
              </button>
            </div>

            {activeGoals.length === 0 ? (
              <p className="text-xs text-slate-400">No pending goals. Add one to track progress.</p>
            ) : (
              <div className="space-y-3">
                {activeGoals.map((goal) => {
                  const pct = Math.min(100, Math.round((goal.current_value / goal.target_value) * 100));
                  return (
                    <div key={goal.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-200 truncate pr-2">{goal.title}</span>
                        <span className="text-slate-400 font-mono-tabular shrink-0">
                          {goal.current_value}/{goal.target_value} {goal.unit}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                        <div className="h-full rounded-full bg-sky-400" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Recent Workout History */}
      <section className="rounded-xl border border-slate-800 bg-[#111722] p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-semibold text-slate-100">Recent Workout History</h3>
            <p className="text-xs text-slate-400 mt-0.5">Latest recorded sessions from your database</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('workouts')}
            className="text-xs font-medium text-emerald-400 hover:text-emerald-300 whitespace-nowrap"
          >
            View All Workouts
          </button>
        </div>

        {recentWorkouts.length === 0 ? (
          <p className="text-sm text-slate-400 py-4">No workouts recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400">
                  <th className="py-2.5 pr-4 font-medium">Workout</th>
                  <th className="py-2.5 px-4 font-medium">Category</th>
                  <th className="py-2.5 px-4 font-medium">Date</th>
                  <th className="py-2.5 px-4 font-medium text-right">Exercises</th>
                  <th className="py-2.5 pl-4 font-medium text-right">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {recentWorkouts.map((w) => (
                  <tr key={w.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 pr-4 font-medium text-slate-100">{w.title}</td>
                    <td className="py-3 px-4 text-slate-300">{w.category}</td>
                    <td className="py-3 px-4 text-slate-400 font-mono-tabular">{w.workout_date}</td>
                    <td className="py-3 px-4 text-right text-slate-300 font-mono-tabular">
                      {w.exercises.length}
                    </td>
                    <td className="py-3 pl-4 text-right text-slate-200 font-mono-tabular">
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
