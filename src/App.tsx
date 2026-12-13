import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  Dumbbell,
  FileText,
  LayoutDashboard,
  Menu,
  Target,
  Timer,
  User,
  Utensils,
  X,
} from 'lucide-react';
import type {
  BodyMeasurement,
  DailyActivity,
  ExerciseLibraryItem,
  FitnessGoal,
  FitnessProfile,
  FoodItem,
  FoodLog,
  WorkoutPerformanceRecord,
  WorkoutPlan,
  WorkoutSession,
} from './types/gym.ts';
import { api } from './utils/api.ts';
import { DashboardOverview, type NavSection } from './components/DashboardOverview.tsx';
import { WorkoutsModule } from './components/WorkoutsModule.tsx';
import { TimerModule } from './components/TimerModule.tsx';
import { DailyActivityModule } from './components/DailyActivityModule.tsx';
import { FoodTrackerModule } from './components/FoodTrackerModule.tsx';
import { PatternAnalysisModule } from './components/PatternAnalysisModule.tsx';
import { GoalsModule } from './components/GoalsModule.tsx';
import { PlannerModule } from './components/PlannerModule.tsx';
import { ProfileModule } from './components/ProfileModule.tsx';
import { ExerciseLibraryModule } from './components/ExerciseLibraryModule.tsx';
import { PerformanceModule } from './components/PerformanceModule.tsx';
import { ReportsModule } from './components/ReportsModule.tsx';

interface NavGroup {
  label: string;
  items: { id: NavSection; label: string; icon: typeof LayoutDashboard }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [{ id: 'overview', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'Training',
    items: [
      { id: 'workouts', label: 'Workouts', icon: Dumbbell },
      { id: 'timer', label: 'Workout Timer', icon: Timer },
      { id: 'activity', label: 'Daily Activity', icon: Activity },
      { id: 'library', label: 'Exercise Library', icon: BookOpen },
    ],
  },
  {
    label: 'Planning & Analytics',
    items: [
      { id: 'planner', label: 'Next Planner', icon: Calendar },
      { id: 'performance', label: 'Performance & PRs', icon: Award },
      { id: 'patterns', label: 'Pattern Analysis', icon: BarChart3 },
    ],
  },
  {
    label: 'Nutrition & Profile',
    items: [
      { id: 'foods', label: 'Food & Protein', icon: Utensils },
      { id: 'goals', label: 'Goals & Progress', icon: Target },
      { id: 'profile', label: 'Fitness Profile', icon: User },
      { id: 'reports', label: 'Reports', icon: FileText },
    ],
  },
];

const SECTION_TITLES: Record<NavSection, string> = {
  overview: 'Dashboard Overview',
  workouts: 'Workout Management',
  timer: 'Workout Timer',
  activity: 'Daily Activity Tracker',
  foods: 'Food & Protein Tracker',
  patterns: 'Workout Pattern Analysis',
  goals: 'Goals & Body Progress',
  planner: 'Next Workout Planner',
  profile: 'Fitness Profile & Recommendations',
  library: 'Exercise Library',
  performance: 'Workout Performance & PRs',
  reports: 'Reports & Monthly Summary',
};

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const [workouts, setWorkouts] = useState<WorkoutSession[]>([]);
  const [plans, setPlans] = useState<WorkoutPlan[]>([]);
  const [activities, setActivities] = useState<DailyActivity[]>([]);
  const [foodItems, setFoodItems] = useState<FoodItem[]>([]);
  const [foodLogs, setFoodLogs] = useState<FoodLog[]>([]);
  const [goals, setGoals] = useState<FitnessGoal[]>([]);
  const [measurements, setMeasurements] = useState<BodyMeasurement[]>([]);
  const [profile, setProfile] = useState<FitnessProfile | null>(null);
  const [profileHistory, setProfileHistory] = useState<FitnessProfile[]>([]);
  const [exercises, setExercises] = useState<ExerciseLibraryItem[]>([]);
  const [performance, setPerformance] = useState<WorkoutPerformanceRecord[]>([]);

  // Shared quick-rest timer for Overview widget
  const [quickTimerSec, setQuickTimerSec] = useState(60);
  const [quickTimerRunning, setQuickTimerRunning] = useState(false);

  const todayStr = new Date().toISOString().slice(0, 10);

  const notify = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    if (!quickTimerRunning) return;
    const id = window.setInterval(() => {
      setQuickTimerSec((prev) => {
        if (prev <= 1) {
          setQuickTimerRunning(false);
          notify('Quick rest timer finished — ready for next set.', 'success');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [quickTimerRunning, notify]);

  const loadAllData = useCallback(async () => {
    try {
      setLoadError(null);
      const [
        workoutsRes,
        plansRes,
        activityRes,
        foodItemsRes,
        foodLogsRes,
        goalsRes,
        measureRes,
        profileRes,
        exercisesRes,
        perfRes,
      ] = await Promise.all([
        api.getWorkouts(),
        api.getPlans(),
        api.getActivities(),
        api.getFoodItems(),
        api.getFoodLogs(),
        api.getGoals(),
        api.getMeasurements(),
        api.getProfile(),
        api.getExercises(),
        api.getPerformance(),
      ]);

      setWorkouts(workoutsRes.workouts);
      setPlans(plansRes.plans);
      setActivities(activityRes.activities);
      setFoodItems(foodItemsRes.items);
      setFoodLogs(foodLogsRes.logs);
      setGoals(goalsRes.goals);
      setMeasurements(measureRes.measurements);
      setProfile(profileRes.current);
      setProfileHistory(profileRes.history);
      setExercises(exercisesRes.exercises);
      setPerformance(perfRes.records);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Failed to load data from database.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  const handleMarkTodayComplete = async (plan: WorkoutPlan | undefined) => {
    try {
      await api.saveActivity({
        activity_date: todayStr,
        completed: 1,
        plan_id: plan?.id ?? null,
        workout_summary: plan?.workout_title || 'Daily Training Completed',
        duration_minutes: plan?.target_duration || 45,
        calories_burned: Math.round((plan?.target_duration || 45) * 6.5),
        notes: 'Completed from dashboard',
      });
      await loadAllData();
      notify('Marked today’s planned workout complete.', 'success');
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Failed to update daily activity.', 'error');
    }
  };

  const navigateTo = (section: NavSection) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#0B0F14] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-800 bg-[#0E131B] no-print">
        <div className="h-16 px-6 flex items-center border-b border-slate-800">
          <a
            href="#overview"
            onClick={(e) => {
              e.preventDefault();
              navigateTo('overview');
            }}
            className="text-xl font-bold tracking-tight text-slate-100 whitespace-nowrap"
          >
            gym<span className="text-emerald-400">tracker</span>
          </a>
        </div>

        <nav aria-label="Primary modules" className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {group.label}
              </p>
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => navigateTo(item.id)}
                        aria-current={active ? 'page' : undefined}
                        className={`w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-100'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{item.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#0E131B] border-r border-slate-800 flex flex-col h-full z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
              <span className="text-lg font-bold text-slate-100">
                gym<span className="text-emerald-400">tracker</span>
              </span>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <nav aria-label="Mobile modules" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
              {NAV_GROUPS.map((group) => (
                <div key={group.label}>
                  <p className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    {group.label}
                  </p>
                  <ul className="space-y-1">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = activeSection === item.id;
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => navigateTo(item.id)}
                            className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                              active
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : 'text-slate-300 hover:bg-slate-800/60'
                            }`}
                          >
                            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>{item.label}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar (Clean 3-Zone Contract: Title/Menu — Current Section — 1 Primary Action) */}
        <header className="sticky top-0 z-30 h-16 border-b border-slate-800 bg-[#0B0F14]/95 backdrop-blur px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-lg border border-slate-800 p-2 text-slate-300 hover:text-white shrink-0"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <h1 className="text-base sm:text-lg font-semibold text-slate-100 truncate">
              {SECTION_TITLES[activeSection]}
            </h1>
          </div>

          <div className="hidden md:flex items-center gap-6 text-xs text-slate-400">
            <button
              type="button"
              onClick={() => navigateTo('overview')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                activeSection === 'overview' ? 'text-slate-100 font-medium' : ''
              }`}
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => navigateTo('workouts')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                activeSection === 'workouts' ? 'text-slate-100 font-medium' : ''
              }`}
            >
              Workouts
            </button>
            <button
              type="button"
              onClick={() => navigateTo('foods')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                activeSection === 'foods' ? 'text-slate-100 font-medium' : ''
              }`}
            >
              Nutrition
            </button>
            <button
              type="button"
              onClick={() => navigateTo('reports')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 ${
                activeSection === 'reports' ? 'text-slate-100 font-medium' : ''
              }`}
            >
              Reports
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigateTo('workouts')}
            className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0"
          >
            New Workout
          </button>
        </header>

        {/* Feedback Toast */}
        {toast && (
          <div className="px-4 sm:px-6 lg:px-8 pt-4 no-print">
            <div
              role="status"
              className={`rounded-lg border px-4 py-3 text-sm flex items-center justify-between gap-3 ${
                toast.type === 'error'
                  ? 'border-rose-500/50 bg-rose-500/10 text-rose-200'
                  : 'border-emerald-500/50 bg-emerald-500/10 text-emerald-200'
              }`}
            >
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                {toast.message}
              </span>
              <button
                type="button"
                onClick={() => setToast(null)}
                className="text-xs underline hover:text-white"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Viewport Content */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1280px] w-full mx-auto">
          {loading ? (
            <div className="space-y-4">
              <div className="h-40 rounded-xl border border-slate-800 bg-[#111722] animate-pulse" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-28 rounded-xl border border-slate-800 bg-[#111722] animate-pulse"
                  />
                ))}
              </div>
            </div>
          ) : loadError ? (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-6 space-y-3">
              <p className="text-sm font-medium text-rose-200">{loadError}</p>
              <button
                type="button"
                onClick={loadAllData}
                className="rounded-lg bg-rose-500 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-400"
              >
                Retry Loading Data
              </button>
            </div>
          ) : (
            <>
              {activeSection === 'overview' && (
                <DashboardOverview
                  workouts={workouts}
                  plans={plans}
                  activities={activities}
                  foodLogs={foodLogs}
                  goals={goals}
                  profile={profile}
                  todayStr={todayStr}
                  timerSeconds={quickTimerSec}
                  timerRunning={quickTimerRunning}
                  onStartQuickRest={(sec) => {
                    setQuickTimerSec(sec);
                    setQuickTimerRunning(true);
                  }}
                  onToggleTimer={() => setQuickTimerRunning((r) => !r)}
                  onResetTimer={() => {
                    setQuickTimerRunning(false);
                    setQuickTimerSec(60);
                  }}
                  onMarkTodayComplete={handleMarkTodayComplete}
                  onNavigate={navigateTo}
                />
              )}

              {activeSection === 'workouts' && (
                <WorkoutsModule
                  workouts={workouts}
                  exerciseLibrary={exercises}
                  todayStr={todayStr}
                  onRefresh={loadAllData}
                  onNotify={notify}
                />
              )}

              {activeSection === 'timer' && <TimerModule />}

              {activeSection === 'activity' && (
                <DailyActivityModule
                  activities={activities}
                  plans={plans}
                  todayStr={todayStr}
                  onRefresh={loadAllData}
                  onNotify={notify}
                />
              )}

              {activeSection === 'foods' && (
                <FoodTrackerModule
                  foodItems={foodItems}
                  foodLogs={foodLogs}
                  profile={profile}
                  todayStr={todayStr}
                  onRefresh={loadAllData}
                  onNotify={notify}
                />
              )}

              {activeSection === 'patterns' && (
                <PatternAnalysisModule workouts={workouts} todayStr={todayStr} />
              )}

              {activeSection === 'goals' && (
                <GoalsModule
                  goals={goals}
                  measurements={measurements}
                  todayStr={todayStr}
                  onRefresh={loadAllData}
                  onNotify={notify}
                />
              )}

              {activeSection === 'planner' && (
                <PlannerModule
                  workouts={workouts}
                  plans={plans}
                  todayStr={todayStr}
                  onRefresh={loadAllData}
                  onNotify={notify}
                />
              )}

              {activeSection === 'profile' && (
                <ProfileModule
                  profile={profile}
                  history={profileHistory}
                  onRefresh={loadAllData}
                  onNotify={notify}
                />
              )}

              {activeSection === 'library' && (
                <ExerciseLibraryModule
                  exercises={exercises}
                  onRefresh={loadAllData}
                  onNotify={notify}
                />
              )}

              {activeSection === 'performance' && (
                <PerformanceModule
                  records={performance}
                  exerciseLibrary={exercises}
                  todayStr={todayStr}
                  onRefresh={loadAllData}
                  onNotify={notify}
                />
              )}

              {activeSection === 'reports' && (
                <ReportsModule
                  workouts={workouts}
                  activities={activities}
                  foodLogs={foodLogs}
                  goals={goals}
                  profile={profile}
                  todayStr={todayStr}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
