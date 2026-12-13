import { useState, type FormEvent } from 'react';
import { BookOpen, Plus, Search } from 'lucide-react';
import {
  WORKOUT_CATEGORIES,
  type DifficultyLevel,
  type ExerciseLibraryItem,
  type WorkoutCategory,
} from '../types/gym.ts';
import { api } from '../utils/api.ts';

interface ExerciseLibraryModuleProps {
  exercises: ExerciseLibraryItem[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function ExerciseLibraryModule({
  exercises,
  onRefresh,
  onNotify,
}: ExerciseLibraryModuleProps) {
  const [search, setSearch] = useState('');
  const [muscleFilter, setMuscleFilter] = useState<string>('All');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('All');

  // Add custom exercise form
  const [name, setName] = useState('');
  const [muscleGroup, setMuscleGroup] = useState<WorkoutCategory>('Chest');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('Beginner');
  const [equipment, setEquipment] = useState('Dumbbells');
  const [instructions, setInstructions] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const filtered = exercises.filter((ex) => {
    const matchMuscle = muscleFilter === 'All' || ex.muscle_group === muscleFilter;
    const matchDiff = difficultyFilter === 'All' || ex.difficulty === difficultyFilter;
    const q = search.trim().toLowerCase();
    const matchQuery =
      !q ||
      ex.name.toLowerCase().includes(q) ||
      ex.equipment.toLowerCase().includes(q) ||
      ex.instructions.toLowerCase().includes(q);
    return matchMuscle && matchDiff && matchQuery;
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !instructions.trim()) {
      onNotify('Exercise name and step-by-step instructions are required.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await api.createExercise({
        name: name.trim(),
        muscle_group: muscleGroup,
        difficulty,
        equipment: equipment.trim() || 'Bodyweight',
        instructions: instructions.trim(),
      });
      setName('');
      setInstructions('');
      await onRefresh();
      onNotify('Custom exercise added to the library.', 'success');
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Failed to add exercise.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search & Filters */}
      <section className="rounded-xl border border-slate-800 bg-[#111722] p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">Exercise Library</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Browse movements by muscle group and experience level ({filtered.length} shown)
            </p>
          </div>

          <div className="relative">
            <Search className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search exercises"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search exercise or equipment..."
              className="w-full sm:w-72 rounded-lg border border-slate-700 bg-[#0B0F14] pl-9 pr-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-2 border-t border-slate-800">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0B0F14] border border-slate-800">
            {['All', ...WORKOUT_CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setMuscleFilter(cat)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  muscleFilter === cat
                    ? 'bg-emerald-500 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B0F14] border border-slate-800 self-start">
            {['All', 'Beginner', 'Intermediate', 'Advanced'].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setDifficultyFilter(lvl)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  difficultyFilter === lvl
                    ? 'bg-sky-400 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Exercise Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.length === 0 ? (
          <div className="md:col-span-2 rounded-xl border border-slate-800 bg-[#111722] p-8 text-center text-sm text-slate-400">
            No exercises match your filters. Try clearing your search or add a custom exercise below.
          </div>
        ) : (
          filtered.map((ex) => (
            <article
              key={ex.id}
              className="rounded-xl border border-slate-800 bg-[#111722] p-5 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-base font-semibold text-slate-100">{ex.name}</h3>
                  <BookOpen className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
                </div>
                <p className="mt-1 text-xs text-slate-400 flex flex-wrap items-center gap-2">
                  <span className="text-emerald-400 font-medium">{ex.muscle_group}</span>
                  <span aria-hidden="true">·</span>
                  <span>{ex.difficulty}</span>
                  <span aria-hidden="true">·</span>
                  <span>{ex.equipment}</span>
                  {ex.is_custom === 1 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-sky-400">Custom</span>
                    </>
                  )}
                </p>
                <p className="mt-3 text-sm text-slate-300 leading-relaxed">{ex.instructions}</p>
              </div>
            </article>
          ))
        )}
      </section>

      {/* Add Custom Exercise Form */}
      <section className="rounded-xl border border-slate-800 bg-[#111722] p-6">
        <div className="flex items-center gap-2 mb-4">
          <Plus className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-slate-100">Add Custom Exercise</h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <label htmlFor="ex-lib-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                Exercise Name
              </label>
              <input
                id="ex-lib-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Kettlebell Goblet Squat"
                className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500"
              />
            </div>

            <div>
              <label htmlFor="ex-lib-muscle" className="block text-xs font-medium text-slate-300 mb-1.5">
                Muscle Group
              </label>
              <select
                id="ex-lib-muscle"
                value={muscleGroup}
                onChange={(e) => setMuscleGroup(e.target.value as WorkoutCategory)}
                className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100"
              >
                {WORKOUT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ex-lib-diff" className="block text-xs font-medium text-slate-300 mb-1.5">
                Difficulty
              </label>
              <select
                id="ex-lib-diff"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label htmlFor="ex-lib-equip" className="block text-xs font-medium text-slate-300 mb-1.5">
                Equipment
              </label>
              <input
                id="ex-lib-equip"
                type="text"
                value={equipment}
                onChange={(e) => setEquipment(e.target.value)}
                placeholder="e.g. Kettlebell"
                className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100"
              />
            </div>

            <div className="md:col-span-3">
              <label htmlFor="ex-lib-inst" className="block text-xs font-medium text-slate-300 mb-1.5">
                Form Instructions
              </label>
              <input
                id="ex-lib-inst"
                type="text"
                required
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Describe stance, grip, execution path, and breathing cue"
                className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60 transition-colors"
            >
              {submitting ? 'Adding...' : 'Add Exercise'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
