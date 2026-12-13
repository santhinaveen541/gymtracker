import { useMemo, useState } from 'react';
import { Calendar, HeartPulse, ShieldCheck } from 'lucide-react';
import {
  WORKOUT_CATEGORIES,
  type WorkoutCategory,
  type WorkoutPlan,
  type WorkoutSession,
} from '../types/gym.ts';
import { api } from '../utils/api.ts';
import { suggestNextWorkout } from '../utils/fitnessMath.ts';

interface PlannerModuleProps {
  workouts: WorkoutSession[];
  plans: WorkoutPlan[];
  todayStr: string;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function PlannerModule({
  workouts,
  plans,
  todayStr,
  onRefresh,
  onNotify,
}: PlannerModuleProps) {
  const suggestion = useMemo(
    () => suggestNextWorkout(workouts, plans, todayStr),
    [workouts, plans, todayStr]
  );

  const [editingDay, setEditingDay] = useState<number | null>(null);
  const [editCategory, setEditCategory] = useState<WorkoutCategory | 'Rest'>('Chest');
  const [editTitle, setEditTitle] = useState('');
  const [editDuration, setEditDuration] = useState(45);
  const [editRest, setEditRest] = useState(false);
  const [editNotes, setEditNotes] = useState('');

  const startEdit = (plan: WorkoutPlan) => {
    setEditingDay(plan.day_of_week);
    setEditCategory(plan.category);
    setEditTitle(plan.workout_title);
    setEditDuration(plan.target_duration);
    setEditRest(plan.is_rest_day === 1);
    setEditNotes(plan.notes);
  };

  const handleSavePlan = async (dayOfWeek: number) => {
    try {
      await api.updatePlan(dayOfWeek, {
        category: editRest ? 'Rest' : editCategory,
        workout_title: editTitle.trim() || (editRest ? 'Rest & Recovery' : `${editCategory} Workout`),
        target_duration: Number(editDuration) || 45,
        is_rest_day: editRest,
        notes: editNotes,
      });
      setEditingDay(null);
      await onRefresh();
      onNotify(`Updated ${DAY_NAMES[dayOfWeek]} workout schedule.`, 'success');
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Failed to update schedule.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Recovery-Aware Smart Recommendation */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#111722] p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-emerald-400">
                Smart Next Workout Recommendation
              </span>
              {suggestion.isRecoveryRecommended ? (
                <HeartPulse className="h-5 w-5 text-sky-400" aria-hidden="true" />
              ) : (
                <ShieldCheck className="h-5 w-5 text-emerald-400" aria-hidden="true" />
              )}
            </div>
            <h2 className="mt-2 text-2xl font-semibold text-slate-100">{suggestion.title}</h2>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">{suggestion.reason}</p>
            <p className="mt-2 text-xs text-sky-300">{suggestion.recoveryNotice}</p>
          </div>

          <div className="pt-4 border-t border-slate-800">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Suggested Exercises
            </h3>
            <ul className="space-y-1.5 text-sm text-slate-200">
              {suggestion.suggestedExercises.map((ex) => (
                <li key={ex}>· {ex}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Recently Trained Muscle Groups */}
        <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#111722] p-6">
          <h2 className="text-lg font-semibold text-slate-100">Recently Trained Muscle Groups</h2>
          <p className="text-xs text-slate-400 mt-0.5 mb-4">
            Recovery window guide based on your last 7 days of training
          </p>

          {suggestion.recentlyTrainedMuscles.length === 0 ? (
            <p className="text-sm text-slate-400">
              No workouts logged in the last 7 days. All muscle groups are rested.
            </p>
          ) : (
            <div className="divide-y divide-slate-800">
              {suggestion.recentlyTrainedMuscles.map((m) => {
                const needsRest = m.daysAgo < 2;
                return (
                  <div key={m.category} className="py-3 flex items-center justify-between text-sm">
                    <div>
                      <p className="font-medium text-slate-100">{m.category}</p>
                      <p className="text-xs text-slate-400 font-mono-tabular">
                        {m.daysAgo === 0
                          ? 'Trained today'
                          : m.daysAgo === 1
                          ? 'Trained yesterday'
                          : `Trained ${m.daysAgo} days ago`}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-medium ${
                        needsRest ? 'text-amber-400' : 'text-emerald-400'
                      }`}
                    >
                      {needsRest ? 'Recovering (48h window)' : 'Ready'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Weekly Workout Schedule */}
      <section className="rounded-xl border border-slate-800 bg-[#111722] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">Weekly Workout Schedule</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Customize your 7-day split and dedicated rest days
            </p>
          </div>
          <Calendar className="h-5 w-5 text-slate-400" aria-hidden="true" />
        </div>

        <div className="divide-y divide-slate-800">
          {plans.map((plan) => {
            const isEditing = editingDay === plan.day_of_week;
            return (
              <div key={plan.day_of_week} className="py-4 first:pt-2 last:pb-0">
                {isEditing ? (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                    <div className="md:col-span-2">
                      <span className="block text-xs font-semibold text-emerald-400 mb-1">
                        {DAY_NAMES[plan.day_of_week]}
                      </span>
                      <label className="inline-flex items-center gap-2 text-xs text-slate-300">
                        <input
                          type="checkbox"
                          checked={editRest}
                          onChange={(e) => setEditRest(e.target.checked)}
                          className="rounded border-slate-600"
                        />
                        Rest Day
                      </label>
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-xs text-slate-400 mb-1">Category</label>
                      <select
                        disabled={editRest}
                        value={editRest ? 'Rest' : editCategory}
                        onChange={(e) => setEditCategory(e.target.value as WorkoutCategory)}
                        className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-2.5 py-2 text-xs text-slate-100 disabled:opacity-50"
                      >
                        {WORKOUT_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="md:col-span-3">
                      <label className="block text-xs text-slate-400 mb-1">Workout Title</label>
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-2.5 py-2 text-xs text-slate-100"
                      />
                    </div>

                    <div className="md:col-span-1">
                      <label className="block text-xs text-slate-400 mb-1">Min</label>
                      <input
                        type="number"
                        min={10}
                        value={editDuration}
                        onChange={(e) => setEditDuration(Number(e.target.value))}
                        className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-2 py-2 text-xs text-slate-100 font-mono-tabular"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-xs text-slate-400 mb-1">Notes</label>
                      <input
                        type="text"
                        value={editNotes}
                        onChange={(e) => setEditNotes(e.target.value)}
                        className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-2.5 py-2 text-xs text-slate-100"
                      />
                    </div>

                    <div className="md:col-span-2 flex items-center gap-2 justify-end">
                      <button
                        type="button"
                        onClick={() => handleSavePlan(plan.day_of_week)}
                        className="rounded-lg bg-emerald-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingDay(null)}
                        className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-3">
                        <span className="w-24 text-sm font-semibold text-slate-200">
                          {DAY_NAMES[plan.day_of_week]}
                        </span>
                        <span className="text-sm font-medium text-slate-100">
                          {plan.workout_title}
                        </span>
                      </div>
                      <p className="mt-0.5 sm:ml-27 text-xs text-slate-400 flex items-center gap-2">
                        <span className={plan.is_rest_day ? 'text-sky-400' : 'text-emerald-400'}>
                          {plan.is_rest_day ? 'Rest Day' : plan.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">{plan.target_duration} min</span>
                        {plan.notes && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{plan.notes}</span>
                          </>
                        )}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => startEdit(plan)}
                      className="self-start sm:self-center rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500"
                    >
                      Edit Day
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
