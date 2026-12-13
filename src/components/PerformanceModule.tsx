import { useMemo, useState, type FormEvent } from 'react';
import { Award, Trash2, TrendingUp } from 'lucide-react';
import {
  WORKOUT_CATEGORIES,
  type ExerciseLibraryItem,
  type WorkoutCategory,
  type WorkoutPerformanceRecord,
} from '../types/gym.ts';
import { api } from '../utils/api.ts';
import { ChartCanvas } from './ChartCanvas.tsx';

interface PerformanceModuleProps {
  records: WorkoutPerformanceRecord[];
  exerciseLibrary: ExerciseLibraryItem[];
  todayStr: string;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function PerformanceModule({
  records,
  exerciseLibrary,
  todayStr,
  onRefresh,
  onNotify,
}: PerformanceModuleProps) {
  const uniqueExercises = useMemo(() => {
    const names = Array.from(new Set(records.map((r) => r.exercise_name)));
    return names.length > 0 ? names : ['Flat Barbell Bench Press'];
  }, [records]);

  const [selectedExercise, setSelectedExercise] = useState<string>(uniqueExercises[0]);

  // Add new performance entry
  const [exName, setExName] = useState('Flat Barbell Bench Press');
  const [category, setCategory] = useState<WorkoutCategory>('Chest');
  const [weightKg, setWeightKg] = useState(72.5);
  const [sets, setSets] = useState(4);
  const [reps, setReps] = useState(8);
  const [perfDate, setPerfDate] = useState(todayStr);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selectedRecords = useMemo(
    () =>
      records
        .filter((r) => r.exercise_name === selectedExercise)
        .sort((a, b) => (a.performance_date > b.performance_date ? 1 : -1)),
    [records, selectedExercise]
  );

  // Personal records across all exercises
  const personalRecords = useMemo(() => {
    const map = new Map<string, WorkoutPerformanceRecord>();
    for (const r of records) {
      const prev = map.get(r.exercise_name);
      if (!prev || r.weight_kg > prev.weight_kg || (r.weight_kg === prev.weight_kg && r.estimated_1rm > prev.estimated_1rm)) {
        map.set(r.exercise_name, r);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.weight_kg - a.weight_kg);
  }, [records]);

  const latest = selectedRecords[selectedRecords.length - 1];
  const previous = selectedRecords.length >= 2 ? selectedRecords[selectedRecords.length - 2] : null;
  const weightDelta = latest && previous ? Math.round((latest.weight_kg - previous.weight_kg) * 10) / 10 : 0;

  const chartConfig = useMemo(
    () => ({
      type: 'line' as const,
      data: {
        labels: selectedRecords.map((r) => r.performance_date.slice(5)),
        datasets: [
          {
            label: 'Working Weight (kg)',
            data: selectedRecords.map((r) => r.weight_kg),
            borderColor: '#10b981',
            backgroundColor: 'rgba(16, 185, 129, 0.14)',
            fill: true,
            tension: 0.25,
          },
          {
            label: 'Estimated 1RM (kg)',
            data: selectedRecords.map((r) => r.estimated_1rm),
            borderColor: '#38bdf8',
            tension: 0.25,
          },
        ],
      },
      options: {
        plugins: {
          legend: { labels: { color: '#cbd5e1', font: { size: 12 } } },
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: '#94a3b8' } },
          y: { beginAtZero: false, grid: { color: 'rgba(148, 163, 184, 0.1)' }, ticks: { color: '#94a3b8' } },
        },
      },
    }),
    [selectedRecords]
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!exName.trim()) {
      onNotify('Exercise name is required.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await api.createPerformance({
        exercise_name: exName.trim(),
        category,
        weight_kg: Number(weightKg),
        sets: Number(sets),
        reps: Number(reps),
        performance_date: perfDate,
        notes,
      });
      setSelectedExercise(exName.trim());
      setNotes('');
      await onRefresh();
      onNotify('Performance record logged.', 'success');
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Failed to log performance.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (rec: WorkoutPerformanceRecord) => {
    try {
      await api.deletePerformance(rec.id);
      await onRefresh();
      onNotify(`Removed ${rec.exercise_name} entry.`, 'success');
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Failed to delete entry.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Record Performance Form & Selected Exercise Chart */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#111722] p-6">
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-slate-100">Log Exercise Performance</h2>
          </div>
          <p className="text-xs text-slate-400 mb-4">
            Track weights, sets, and reps over time to surface personal records
          </p>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <datalist id="perf-exercise-list">
              {exerciseLibrary.map((e) => (
                <option key={e.id} value={e.name} />
              ))}
            </datalist>

            <div>
              <label htmlFor="perf-ex-name" className="block text-xs font-medium text-slate-300 mb-1">
                Exercise Name
              </label>
              <input
                id="perf-ex-name"
                list="perf-exercise-list"
                type="text"
                required
                value={exName}
                onChange={(e) => setExName(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="perf-cat" className="block text-xs font-medium text-slate-300 mb-1">
                  Category
                </label>
                <select
                  id="perf-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as WorkoutCategory)}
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
                <label htmlFor="perf-date" className="block text-xs font-medium text-slate-300 mb-1">
                  Date
                </label>
                <input
                  id="perf-date"
                  type="date"
                  value={perfDate}
                  onChange={(e) => setPerfDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 font-mono-tabular"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="perf-weight" className="block text-xs font-medium text-slate-300 mb-1">
                  Weight (kg)
                </label>
                <input
                  id="perf-weight"
                  type="number"
                  step="0.5"
                  min={0}
                  required
                  value={weightKg}
                  onChange={(e) => setWeightKg(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 font-mono-tabular"
                />
              </div>
              <div>
                <label htmlFor="perf-sets" className="block text-xs font-medium text-slate-300 mb-1">
                  Sets
                </label>
                <input
                  id="perf-sets"
                  type="number"
                  min={1}
                  required
                  value={sets}
                  onChange={(e) => setSets(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 font-mono-tabular"
                />
              </div>
              <div>
                <label htmlFor="perf-reps" className="block text-xs font-medium text-slate-300 mb-1">
                  Reps
                </label>
                <input
                  id="perf-reps"
                  type="number"
                  min={1}
                  required
                  value={reps}
                  onChange={(e) => setReps(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 font-mono-tabular"
                />
              </div>
            </div>

            <div>
              <label htmlFor="perf-notes" className="block text-xs font-medium text-slate-300 mb-1">
                Notes
              </label>
              <input
                id="perf-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Bar speed, RPE, or technique cue"
                className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60 transition-colors"
            >
              {submitting ? 'Saving...' : 'Record Performance'}
            </button>
          </form>
        </div>

        {/* Selected Exercise Comparison & Chart */}
        <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#111722] p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-100">Performance Progression</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Compare previous vs current output for any logged exercise
              </p>
            </div>
            <select
              aria-label="Select exercise to view chart"
              value={selectedExercise}
              onChange={(e) => setSelectedExercise(e.target.value)}
              className="rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100"
            >
              {uniqueExercises.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          {latest && (
            <div className="grid grid-cols-3 gap-3 border-y border-slate-800 py-3">
              <div>
                <p className="text-xs text-slate-400">Latest Session</p>
                <p className="text-lg font-semibold text-slate-100 font-mono-tabular">
                  {latest.weight_kg} kg × {latest.sets}×{latest.reps}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Previous Comparison</p>
                <p
                  className={`text-lg font-semibold font-mono-tabular ${
                    weightDelta > 0
                      ? 'text-emerald-400'
                      : weightDelta < 0
                      ? 'text-amber-400'
                      : 'text-slate-300'
                  }`}
                >
                  {previous
                    ? `${weightDelta >= 0 ? '+' : ''}${weightDelta} kg vs prior`
                    : 'First entry'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Est. 1RM</p>
                <p className="text-lg font-semibold text-sky-400 font-mono-tabular">
                  {latest.estimated_1rm} kg
                </p>
              </div>
            </div>
          )}

          {selectedRecords.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-400">
              No performance records for {selectedExercise} yet.
            </p>
          ) : (
            <ChartCanvas
              config={chartConfig}
              height={230}
              ariaLabel={`${selectedExercise} performance progression chart`}
            />
          )}
        </div>
      </section>

      {/* Personal Records & Full History */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#111722] p-6">
          <div className="flex items-center gap-2 mb-4">
            <Award className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-slate-100">Personal Records (PRs)</h2>
          </div>
          {personalRecords.length === 0 ? (
            <p className="text-sm text-slate-400">Log weighted sets to populate PRs.</p>
          ) : (
            <div className="divide-y divide-slate-800">
              {personalRecords.map((pr) => (
                <div key={pr.id} className="py-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-slate-100">{pr.exercise_name}</p>
                    <p className="text-xs text-slate-400 font-mono-tabular">
                      {pr.performance_date} · Est. 1RM {pr.estimated_1rm} kg
                    </p>
                  </div>
                  <div className="text-right font-mono-tabular">
                    <p className="text-base font-semibold text-emerald-400">{pr.weight_kg} kg</p>
                    <p className="text-xs text-slate-400">
                      {pr.sets}×{pr.reps}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#111722] p-6">
          <h2 className="text-lg font-semibold text-slate-100 mb-4">Performance History</h2>
          {records.length === 0 ? (
            <p className="text-sm text-slate-400">No entries recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2 pr-3 font-medium">Date</th>
                    <th className="py-2 px-3 font-medium">Exercise</th>
                    <th className="py-2 px-3 font-medium text-right">Load</th>
                    <th className="py-2 px-3 font-medium text-right">Sets × Reps</th>
                    <th className="py-2 px-3 font-medium text-right">Volume</th>
                    <th className="py-2 pl-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {[...records].reverse().map((r) => (
                    <tr key={r.id}>
                      <td className="py-2.5 pr-3 font-mono-tabular text-slate-400">{r.performance_date}</td>
                      <td className="py-2.5 px-3 text-slate-100 font-medium">{r.exercise_name}</td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-emerald-400">{r.weight_kg} kg</td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-300">
                        {r.sets} × {r.reps}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-300">{r.volume_kg} kg</td>
                      <td className="py-2.5 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete(r)}
                          aria-label={`Delete performance record for ${r.exercise_name}`}
                          className="text-slate-400 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5 inline" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
