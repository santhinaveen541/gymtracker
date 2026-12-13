import { useState, type FormEvent } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  WORKOUT_CATEGORIES,
  type ExerciseLibraryItem,
  type WorkoutCategory,
  type WorkoutExercise,
  type WorkoutSession,
} from '../types/gym.ts';
import { api } from '../utils/api.ts';

interface WorkoutsModuleProps {
  workouts: WorkoutSession[];
  exerciseLibrary: ExerciseLibraryItem[];
  todayStr: string;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

const emptyExercise = (category: WorkoutCategory): WorkoutExercise => ({
  exercise_name: '',
  category,
  sets: 3,
  reps: 10,
  rest_seconds: 60,
  weight_kg: 0,
  notes: '',
});

export function WorkoutsModule({
  workouts,
  exerciseLibrary,
  todayStr,
  onRefresh,
  onNotify,
}: WorkoutsModuleProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<WorkoutCategory>('Chest');
  const [workoutDate, setWorkoutDate] = useState(todayStr);
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<'completed' | 'planned'>('completed');
  const [exercises, setExercises] = useState<WorkoutExercise[]>([emptyExercise('Chest')]);
  const [submitting, setSubmitting] = useState(false);

  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('Chest');
    setWorkoutDate(todayStr);
    setDurationMinutes(45);
    setNotes('');
    setStatus('completed');
    setExercises([emptyExercise('Chest')]);
  };

  const handleEdit = (session: WorkoutSession) => {
    setEditingId(session.id);
    setTitle(session.title);
    setCategory(session.category);
    setWorkoutDate(session.workout_date);
    setDurationMinutes(session.duration_minutes);
    setNotes(session.notes);
    setStatus(session.status);
    setExercises(
      session.exercises.length > 0
        ? session.exercises.map((ex) => ({ ...ex }))
        : [emptyExercise(session.category)]
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (session: WorkoutSession) => {
    try {
      await api.deleteWorkout(session.id);
      if (editingId === session.id) resetForm();
      await onRefresh();
      onNotify(`Deleted "${session.title}".`, 'success');
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Failed to delete workout.', 'error');
    }
  };

  const handleExerciseChange = (index: number, field: keyof WorkoutExercise, value: string | number) => {
    setExercises((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (exercises.some((ex) => !ex.exercise_name.trim())) {
      onNotify('Please enter a name for every exercise.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim() || `${category} Workout`,
        category,
        workout_date: workoutDate,
        duration_minutes: Number(durationMinutes) || 45,
        notes,
        status,
        exercises,
      };
      if (editingId !== null) {
        await api.updateWorkout(editingId, payload);
        onNotify('Workout updated successfully.', 'success');
      } else {
        await api.createWorkout(payload);
        onNotify('Workout saved to your log.', 'success');
      }
      resetForm();
      await onRefresh();
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Failed to save workout.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredWorkouts = workouts.filter((w) => {
    const matchesCat = filterCategory === 'All' || w.category === filterCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      w.title.toLowerCase().includes(q) ||
      w.notes.toLowerCase().includes(q) ||
      w.exercises.some((ex) => ex.exercise_name.toLowerCase().includes(q));
    return matchesCat && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Add / Edit Workout Form */}
      <section className="rounded-xl border border-slate-800 bg-[#111722] p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">
              {editingId !== null ? 'Edit Workout Session' : 'Log New Workout'}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Select a category, add exercises with sets, reps, rest, and weights
            </p>
          </div>
          {editingId !== null && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="lg:col-span-2">
              <label htmlFor="workout-title" className="block text-xs font-medium text-slate-300 mb-1.5">
                Workout Title
              </label>
              <input
                id="workout-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Push Day — Chest & Triceps"
                className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="workout-category" className="block text-xs font-medium text-slate-300 mb-1.5">
                Category
              </label>
              <select
                id="workout-category"
                value={category}
                onChange={(e) => {
                  const nextCat = e.target.value as WorkoutCategory;
                  setCategory(nextCat);
                  setExercises((prev) => prev.map((ex) => ({ ...ex, category: nextCat })));
                }}
                className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
              >
                {WORKOUT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="workout-date" className="block text-xs font-medium text-slate-300 mb-1.5">
                Workout Date
              </label>
              <input
                id="workout-date"
                type="date"
                value={workoutDate}
                onChange={(e) => setWorkoutDate(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none font-mono-tabular"
              />
            </div>

            <div>
              <label htmlFor="workout-duration" className="block text-xs font-medium text-slate-300 mb-1.5">
                Duration (min)
              </label>
              <input
                id="workout-duration"
                type="number"
                min={5}
                max={300}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none font-mono-tabular"
              />
            </div>
          </div>

          {/* Exercise Rows */}
          <div className="space-y-3 pt-2 border-t border-slate-800">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-slate-200">Exercises</h3>
              <button
                type="button"
                onClick={() => setExercises((prev) => [...prev, emptyExercise(category)])}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-emerald-500 hover:text-white transition-colors"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Exercise Row
              </button>
            </div>

            <datalist id="exercise-suggestions">
              {exerciseLibrary.map((ex) => (
                <option key={ex.id} value={ex.name} />
              ))}
            </datalist>

            <div className="space-y-3">
              {exercises.map((ex, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end pt-2 border-t border-slate-800/60 first:border-t-0 first:pt-0"
                >
                  <div className="sm:col-span-4">
                    <label
                      htmlFor={`ex-name-${idx}`}
                      className="block text-xs text-slate-400 mb-1"
                    >
                      Exercise Name
                    </label>
                    <input
                      id={`ex-name-${idx}`}
                      list="exercise-suggestions"
                      type="text"
                      required
                      value={ex.exercise_name}
                      onChange={(e) => handleExerciseChange(idx, 'exercise_name', e.target.value)}
                      placeholder="e.g. Incline Dumbbell Press"
                      className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor={`ex-sets-${idx}`} className="block text-xs text-slate-400 mb-1">
                      Sets
                    </label>
                    <input
                      id={`ex-sets-${idx}`}
                      type="number"
                      min={1}
                      max={30}
                      required
                      value={ex.sets}
                      onChange={(e) => handleExerciseChange(idx, 'sets', Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none font-mono-tabular"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor={`ex-reps-${idx}`} className="block text-xs text-slate-400 mb-1">
                      Reps
                    </label>
                    <input
                      id={`ex-reps-${idx}`}
                      type="number"
                      min={1}
                      max={200}
                      required
                      value={ex.reps}
                      onChange={(e) => handleExerciseChange(idx, 'reps', Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none font-mono-tabular"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor={`ex-rest-${idx}`} className="block text-xs text-slate-400 mb-1">
                      Rest (sec)
                    </label>
                    <input
                      id={`ex-rest-${idx}`}
                      type="number"
                      min={0}
                      max={600}
                      value={ex.rest_seconds}
                      onChange={(e) =>
                        handleExerciseChange(idx, 'rest_seconds', Number(e.target.value))
                      }
                      className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none font-mono-tabular"
                    />
                  </div>

                  <div className="sm:col-span-2 flex items-end gap-2">
                    <div className="flex-1">
                      <label htmlFor={`ex-weight-${idx}`} className="block text-xs text-slate-400 mb-1">
                        Weight (kg)
                      </label>
                      <input
                        id={`ex-weight-${idx}`}
                        type="number"
                        min={0}
                        step="0.5"
                        value={ex.weight_kg}
                        onChange={(e) =>
                          handleExerciseChange(idx, 'weight_kg', Number(e.target.value))
                        }
                        className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none font-mono-tabular"
                      />
                    </div>
                    {exercises.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Remove exercise row ${idx + 1}`}
                        onClick={() =>
                          setExercises((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="rounded-lg border border-slate-700 p-2 text-slate-400 hover:border-rose-500/60 hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end pt-2 border-t border-slate-800">
            <div className="md:col-span-7">
              <label htmlFor="workout-notes" className="block text-xs font-medium text-slate-300 mb-1.5">
                Workout Notes
              </label>
              <input
                id="workout-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Energy level, tempo cues, or progression notes"
                className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="workout-status" className="block text-xs font-medium text-slate-300 mb-1.5">
                Status
              </label>
              <select
                id="workout-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as 'completed' | 'planned')}
                className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 focus:border-emerald-500 focus:outline-none"
              >
                <option value="completed">Completed</option>
                <option value="planned">Planned</option>
              </select>
            </div>

            <div className="md:col-span-3 flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60 transition-colors"
              >
                {submitting
                  ? 'Saving...'
                  : editingId !== null
                  ? 'Update Workout'
                  : 'Save Workout'}
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* Filter Bar & Workout History */}
      <section className="rounded-xl border border-slate-800 bg-[#111722] p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">Workout History</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {filteredWorkouts.length} sessions displayed
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                aria-label="Search workout history"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search workouts or exercises..."
                className="w-full sm:w-64 rounded-lg border border-slate-700 bg-[#0B0F14] pl-9 pr-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0B0F14] border border-slate-800">
              {['All', ...WORKOUT_CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilterCategory(cat)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    filterCategory === cat
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredWorkouts.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">
            No matching workouts found. Adjust your filters or log a new workout above.
          </p>
        ) : (
          <div className="divide-y divide-slate-800">
            {filteredWorkouts.map((session) => (
              <article key={session.id} className="py-4 first:pt-2 last:pb-0">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-medium text-slate-100">{session.title}</h3>
                    <p className="text-xs text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
                      <span>{session.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{session.workout_date}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{session.duration_minutes} min</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          session.status === 'completed' ? 'text-emerald-400' : 'text-sky-400'
                        }
                      >
                        {session.status === 'completed' ? 'Completed' : 'Planned'}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleEdit(session)}
                      aria-label={`Edit ${session.title}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-sky-400 hover:text-white transition-colors"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(session)}
                      aria-label={`Delete ${session.title}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-rose-500/70 hover:text-rose-400 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </div>

                {session.exercises.length > 0 && (
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead>
                        <tr className="text-slate-500 border-b border-slate-800/70">
                          <th className="py-1.5 pr-4 font-medium">Exercise</th>
                          <th className="py-1.5 px-3 font-medium text-right">Sets</th>
                          <th className="py-1.5 px-3 font-medium text-right">Reps</th>
                          <th className="py-1.5 px-3 font-medium text-right">Rest</th>
                          <th className="py-1.5 pl-3 font-medium text-right">Load</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/40">
                        {session.exercises.map((ex, i) => (
                          <tr key={ex.id ?? i}>
                            <td className="py-1.5 pr-4 text-slate-200">{ex.exercise_name}</td>
                            <td className="py-1.5 px-3 text-right text-slate-300 font-mono-tabular">
                              {ex.sets}
                            </td>
                            <td className="py-1.5 px-3 text-right text-slate-300 font-mono-tabular">
                              {ex.reps}
                            </td>
                            <td className="py-1.5 px-3 text-right text-slate-400 font-mono-tabular">
                              {ex.rest_seconds}s
                            </td>
                            <td className="py-1.5 pl-3 text-right text-slate-200 font-mono-tabular">
                              {ex.weight_kg > 0 ? `${ex.weight_kg} kg` : 'Bodyweight'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {session.notes && (
                  <p className="mt-2 text-xs text-slate-400">{session.notes}</p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
