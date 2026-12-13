import { useState, type FormEvent } from 'react';
import { CheckCircle2, Ruler, Target, Trash2 } from 'lucide-react';
import type { BodyMeasurement, FitnessGoal } from '../types/gym.ts';
import { api } from '../utils/api.ts';

interface GoalsModuleProps {
  goals: FitnessGoal[];
  measurements: BodyMeasurement[];
  todayStr: string;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function GoalsModule({
  goals,
  measurements,
  todayStr,
  onRefresh,
  onNotify,
}: GoalsModuleProps) {
  // Goal form
  const [title, setTitle] = useState('');
  const [goalType, setGoalType] = useState<FitnessGoal['goal_type']>('Performance');
  const [targetValue, setTargetValue] = useState(100);
  const [currentValue, setCurrentValue] = useState(50);
  const [unit, setUnit] = useState('kg');
  const [targetDate, setTargetDate] = useState(todayStr);
  const [goalNotes, setGoalNotes] = useState('');
  const [submittingGoal, setSubmittingGoal] = useState(false);

  // Body measurement form
  const [mDate, setMDate] = useState(todayStr);
  const [weightKg, setWeightKg] = useState(74.5);
  const [bodyFatPct, setBodyFatPct] = useState('');
  const [chestCm, setChestCm] = useState('');
  const [waistCm, setWaistCm] = useState('');
  const [armsCm, setArmsCm] = useState('');
  const [thighsCm, setThighsCm] = useState('');
  const [mNotes, setMNotes] = useState('');
  const [submittingMeasure, setSubmittingMeasure] = useState(false);

  const handleGoalSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      onNotify('Enter a goal title.', 'error');
      return;
    }
    setSubmittingGoal(true);
    try {
      await api.createGoal({
        title: title.trim(),
        goal_type: goalType,
        target_value: Number(targetValue),
        current_value: Number(currentValue),
        unit: unit.trim() || 'units',
        target_date: targetDate,
        notes: goalNotes,
      });
      setTitle('');
      setGoalNotes('');
      await onRefresh();
      onNotify('Fitness goal added.', 'success');
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Failed to save goal.', 'error');
    } finally {
      setSubmittingGoal(false);
    }
  };

  const handleUpdateGoalProgress = async (goal: FitnessGoal, nextVal: number) => {
    try {
      await api.updateGoal(goal.id, {
        current_value: nextVal,
        status: nextVal >= goal.target_value ? 'completed' : 'pending',
      });
      await onRefresh();
      onNotify(`Updated progress for "${goal.title}".`, 'success');
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Failed to update goal.', 'error');
    }
  };

  const handleDeleteGoal = async (goal: FitnessGoal) => {
    try {
      await api.deleteGoal(goal.id);
      await onRefresh();
      onNotify(`Deleted "${goal.title}".`, 'success');
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Failed to delete goal.', 'error');
    }
  };

  const handleMeasureSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmittingMeasure(true);
    try {
      await api.createMeasurement({
        measurement_date: mDate,
        weight_kg: Number(weightKg),
        body_fat_pct: bodyFatPct,
        chest_cm: chestCm,
        waist_cm: waistCm,
        arms_cm: armsCm,
        thighs_cm: thighsCm,
        notes: mNotes,
      });
      setMNotes('');
      await onRefresh();
      onNotify('Body measurement saved.', 'success');
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Failed to save measurement.', 'error');
    } finally {
      setSubmittingMeasure(false);
    }
  };

  const handleDeleteMeasurement = async (m: BodyMeasurement) => {
    try {
      await api.deleteMeasurement(m.id);
      await onRefresh();
      onNotify('Measurement removed.', 'success');
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Failed to remove measurement.', 'error');
    }
  };

  const pendingGoals = goals.filter((g) => g.status === 'pending');
  const completedGoals = goals.filter((g) => g.status === 'completed');

  return (
    <div className="space-y-6">
      {/* Create Fitness Goal & Active Goals List */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#111722] p-6">
          <div className="flex items-center gap-2 mb-1">
            <Target className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-slate-100">Set Personal Fitness Goal</h2>
          </div>
          <p className="text-xs text-slate-400 mb-4">
            Track consistency targets, lifting benchmarks, or body milestones
          </p>

          <form onSubmit={handleGoalSubmit} className="space-y-3.5">
            <div>
              <label htmlFor="goal-title" className="block text-xs font-medium text-slate-300 mb-1">
                Goal Title
              </label>
              <input
                id="goal-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Complete 16 Workouts This Month"
                className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="goal-type" className="block text-xs font-medium text-slate-300 mb-1">
                  Category
                </label>
                <select
                  id="goal-type"
                  value={goalType}
                  onChange={(e) => setGoalType(e.target.value as FitnessGoal['goal_type'])}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100"
                >
                  <option value="Performance">Performance</option>
                  <option value="Consistency">Consistency</option>
                  <option value="Nutrition">Nutrition</option>
                  <option value="Body">Body</option>
                </select>
              </div>
              <div>
                <label htmlFor="goal-date" className="block text-xs font-medium text-slate-300 mb-1">
                  Target Date
                </label>
                <input
                  id="goal-date"
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 font-mono-tabular"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="goal-current" className="block text-xs text-slate-300 mb-1">
                  Current
                </label>
                <input
                  id="goal-current"
                  type="number"
                  min={0}
                  step="0.5"
                  value={currentValue}
                  onChange={(e) => setCurrentValue(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 font-mono-tabular"
                />
              </div>
              <div>
                <label htmlFor="goal-target" className="block text-xs text-slate-300 mb-1">
                  Target
                </label>
                <input
                  id="goal-target"
                  type="number"
                  min={1}
                  step="0.5"
                  required
                  value={targetValue}
                  onChange={(e) => setTargetValue(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 font-mono-tabular"
                />
              </div>
              <div>
                <label htmlFor="goal-unit" className="block text-xs text-slate-300 mb-1">
                  Unit
                </label>
                <input
                  id="goal-unit"
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="kg, reps..."
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100"
                />
              </div>
            </div>

            <div>
              <label htmlFor="goal-notes" className="block text-xs text-slate-300 mb-1">
                Notes
              </label>
              <input
                id="goal-notes"
                type="text"
                value={goalNotes}
                onChange={(e) => setGoalNotes(e.target.value)}
                placeholder="Optional milestone plan"
                className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100"
              />
            </div>

            <button
              type="submit"
              disabled={submittingGoal}
              className="w-full rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60 transition-colors"
            >
              {submittingGoal ? 'Saving...' : 'Create Goal'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#111722] p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-100">
              Goals Tracker ({pendingGoals.length} Pending · {completedGoals.length} Completed)
            </h2>
          </div>

          {goals.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">
              No fitness goals set yet. Create your first goal to start tracking progress.
            </p>
          ) : (
            <div className="divide-y divide-slate-800">
              {goals.map((goal) => {
                const pct = Math.min(
                  100,
                  Math.round((goal.current_value / Math.max(1, goal.target_value)) * 100)
                );
                return (
                  <div key={goal.id} className="py-4 first:pt-1 last:pb-0 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-100">{goal.title}</h3>
                        <p className="text-xs text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
                          <span>{goal.goal_type}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">Due {goal.target_date}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              goal.status === 'completed' ? 'text-emerald-400' : 'text-sky-400'
                            }
                          >
                            {goal.status === 'completed' ? 'Completed' : 'In Progress'}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {goal.status !== 'completed' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleUpdateGoalProgress(goal, goal.current_value + 1)}
                              className="rounded-md border border-slate-700 px-2.5 py-1 text-xs text-slate-200 hover:border-emerald-500"
                            >
                              +1 {goal.unit}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateGoalProgress(goal, goal.target_value)}
                              className="inline-flex items-center gap-1 rounded-md border border-emerald-500/50 px-2.5 py-1 text-xs text-emerald-300 hover:bg-emerald-500/15"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Complete
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteGoal(goal)}
                          aria-label={`Delete goal ${goal.title}`}
                          className="rounded-md border border-slate-700 p-1.5 text-slate-400 hover:border-rose-500/70 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            goal.status === 'completed' ? 'bg-emerald-500' : 'bg-sky-400'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs font-mono-tabular text-slate-300 shrink-0">
                        {goal.current_value} / {goal.target_value} {goal.unit} ({pct}%)
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Body Measurements Log */}
      <section className="rounded-xl border border-slate-800 bg-[#111722] p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Ruler className="h-4 w-4 text-sky-400" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-slate-100">Optional Body Measurements Log</h2>
        </div>

        <form onSubmit={handleMeasureSubmit} className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 items-end">
          <div>
            <label htmlFor="m-date" className="block text-xs text-slate-400 mb-1">Date</label>
            <input
              id="m-date"
              type="date"
              value={mDate}
              onChange={(e) => setMDate(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-2.5 py-2 text-xs text-slate-100 font-mono-tabular"
            />
          </div>
          <div>
            <label htmlFor="m-weight" className="block text-xs text-slate-400 mb-1">Weight (kg)</label>
            <input
              id="m-weight"
              type="number"
              step="0.1"
              required
              value={weightKg}
              onChange={(e) => setWeightKg(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-2.5 py-2 text-xs text-slate-100 font-mono-tabular"
            />
          </div>
          <div>
            <label htmlFor="m-bf" className="block text-xs text-slate-400 mb-1">Body Fat %</label>
            <input
              id="m-bf"
              type="number"
              step="0.1"
              value={bodyFatPct}
              onChange={(e) => setBodyFatPct(e.target.value)}
              placeholder="Optional"
              className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-2.5 py-2 text-xs text-slate-100 font-mono-tabular"
            />
          </div>
          <div>
            <label htmlFor="m-chest" className="block text-xs text-slate-400 mb-1">Chest (cm)</label>
            <input
              id="m-chest"
              type="number"
              step="0.5"
              value={chestCm}
              onChange={(e) => setChestCm(e.target.value)}
              placeholder="Optional"
              className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-2.5 py-2 text-xs text-slate-100 font-mono-tabular"
            />
          </div>
          <div>
            <label htmlFor="m-waist" className="block text-xs text-slate-400 mb-1">Waist (cm)</label>
            <input
              id="m-waist"
              type="number"
              step="0.5"
              value={waistCm}
              onChange={(e) => setWaistCm(e.target.value)}
              placeholder="Optional"
              className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-2.5 py-2 text-xs text-slate-100 font-mono-tabular"
            />
          </div>
          <div>
            <label htmlFor="m-arms" className="block text-xs text-slate-400 mb-1">Arms (cm)</label>
            <input
              id="m-arms"
              type="number"
              step="0.5"
              value={armsCm}
              onChange={(e) => setArmsCm(e.target.value)}
              placeholder="Optional"
              className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-2.5 py-2 text-xs text-slate-100 font-mono-tabular"
            />
          </div>
          <div>
            <label htmlFor="m-thighs" className="block text-xs text-slate-400 mb-1">Thighs (cm)</label>
            <input
              id="m-thighs"
              type="number"
              step="0.5"
              value={thighsCm}
              onChange={(e) => setThighsCm(e.target.value)}
              placeholder="Optional"
              className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-2.5 py-2 text-xs text-slate-100 font-mono-tabular"
            />
          </div>
          <button
            type="submit"
            disabled={submittingMeasure}
            className="rounded-lg bg-sky-400 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-300 transition-colors"
          >
            {submittingMeasure ? 'Saving...' : 'Save Entry'}
          </button>
        </form>

        {measurements.length > 0 && (
          <div className="overflow-x-auto pt-2">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-3 font-medium">Date</th>
                  <th className="py-2 px-3 font-medium text-right">Weight</th>
                  <th className="py-2 px-3 font-medium text-right">Body Fat</th>
                  <th className="py-2 px-3 font-medium text-right">Chest</th>
                  <th className="py-2 px-3 font-medium text-right">Waist</th>
                  <th className="py-2 px-3 font-medium text-right">Arms</th>
                  <th className="py-2 px-3 font-medium text-right">Thighs</th>
                  <th className="py-2 pl-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {measurements.map((m) => (
                  <tr key={m.id}>
                    <td className="py-2.5 pr-3 font-mono-tabular text-slate-300">{m.measurement_date}</td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-100">{m.weight_kg} kg</td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-300">{m.body_fat_pct ?? '—'}%</td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-300">{m.chest_cm ?? '—'}</td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-300">{m.waist_cm ?? '—'}</td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-300">{m.arms_cm ?? '—'}</td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-300">{m.thighs_cm ?? '—'}</td>
                    <td className="py-2.5 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteMeasurement(m)}
                        aria-label={`Delete measurement from ${m.measurement_date}`}
                        className="text-slate-400 hover:text-rose-400"
                      >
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
