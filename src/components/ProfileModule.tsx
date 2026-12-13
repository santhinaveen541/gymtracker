import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ShieldAlert, Sparkles, UserCheck } from 'lucide-react';
import {
  FITNESS_GOAL_OPTIONS,
  type FitnessGoalOption,
  type FitnessProfile,
} from '../types/gym.ts';
import { api } from '../utils/api.ts';
import {
  calculateBmi,
  getBmiCategory,
  getSafeRecommendations,
} from '../utils/fitnessMath.ts';

interface ProfileModuleProps {
  profile: FitnessProfile | null;
  history: FitnessProfile[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function ProfileModule({
  profile,
  history,
  onRefresh,
  onNotify,
}: ProfileModuleProps) {
  const [fullName, setFullName] = useState(profile?.full_name || 'Alex Morgan');
  const [weightKg, setWeightKg] = useState(profile?.weight_kg || 74.5);
  const [heightCm, setHeightCm] = useState(profile?.height_cm || 176);
  const [age, setAge] = useState(profile?.age || 24);
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoalOption>(
    profile?.fitness_goal || 'Muscle development'
  );
  const [calorieTarget, setCalorieTarget] = useState(profile?.daily_calorie_target || 2450);
  const [proteinTarget, setProteinTarget] = useState(profile?.daily_protein_target || 145);
  const [weeklyTarget, setWeeklyTarget] = useState(profile?.weekly_workout_target || 5);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name);
    setWeightKg(profile.weight_kg);
    setHeightCm(profile.height_cm);
    setAge(profile.age);
    setFitnessGoal(profile.fitness_goal);
    setCalorieTarget(profile.daily_calorie_target);
    setProteinTarget(profile.daily_protein_target);
    setWeeklyTarget(profile.weekly_workout_target);
  }, [profile]);

  const liveBmi = useMemo(() => calculateBmi(weightKg, heightCm), [weightKg, heightCm]);
  const bmiLabel = useMemo(() => getBmiCategory(liveBmi), [liveBmi]);
  const recommendations = useMemo(
    () =>
      getSafeRecommendations({
        fitness_goal: fitnessGoal,
        weight_kg: weightKg,
        daily_protein_target: proteinTarget,
      }),
    [fitnessGoal, weightKg, proteinTarget]
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.saveProfile({
        full_name: fullName.trim() || 'Alex Morgan',
        weight_kg: Number(weightKg),
        height_cm: Number(heightCm),
        age: Number(age),
        fitness_goal: fitnessGoal,
        daily_calorie_target: Number(calorieTarget),
        daily_protein_target: Number(proteinTarget),
        weekly_workout_target: Number(weeklyTarget),
      });
      await onRefresh();
      onNotify('Fitness profile updated and saved to history.', 'success');
    } catch (error) {
      onNotify(error instanceof Error ? error.message : 'Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Profile Form + Live BMI Reference */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#111722] p-6">
          <div className="flex items-center gap-4 pb-5 mb-5 border-b border-slate-800">
            <img
              src="/src/assets/images/athlete_avatar_1797175536437.jpg"
              alt="Athlete profile portrait"
              referrerPolicy="no-referrer"
              className="h-14 w-14 rounded-xl object-cover border border-slate-700 shrink-0"
            />
            <div>
              <h2 className="text-lg font-semibold text-slate-100">Fitness Profile & Targets</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Update body stats and primary focus—each update records a timestamped snapshot
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="prof-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Display Name
                </label>
                <input
                  id="prof-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100"
                />
              </div>

              <div>
                <label htmlFor="prof-goal" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Primary Fitness Goal
                </label>
                <select
                  id="prof-goal"
                  value={fitnessGoal}
                  onChange={(e) => setFitnessGoal(e.target.value as FitnessGoalOption)}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100"
                >
                  {FITNESS_GOAL_OPTIONS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="prof-weight" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Weight (kg)
                </label>
                <input
                  id="prof-weight"
                  type="number"
                  step="0.1"
                  min={25}
                  max={300}
                  required
                  value={weightKg}
                  onChange={(e) => setWeightKg(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 font-mono-tabular"
                />
              </div>
              <div>
                <label htmlFor="prof-height" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Height (cm)
                </label>
                <input
                  id="prof-height"
                  type="number"
                  min={100}
                  max={250}
                  required
                  value={heightCm}
                  onChange={(e) => setHeightCm(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 font-mono-tabular"
                />
              </div>
              <div>
                <label htmlFor="prof-age" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Age
                </label>
                <input
                  id="prof-age"
                  type="number"
                  min={14}
                  max={99}
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 font-mono-tabular"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="prof-cal" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Daily Calorie Reference
                </label>
                <input
                  id="prof-cal"
                  type="number"
                  min={1200}
                  max={6000}
                  value={calorieTarget}
                  onChange={(e) => setCalorieTarget(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 font-mono-tabular"
                />
              </div>
              <div>
                <label htmlFor="prof-prot" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Daily Protein Target (g)
                </label>
                <input
                  id="prof-prot"
                  type="number"
                  min={40}
                  max={400}
                  value={proteinTarget}
                  onChange={(e) => setProteinTarget(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 font-mono-tabular"
                />
              </div>
              <div>
                <label htmlFor="prof-weekly" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Weekly Workouts Goal
                </label>
                <input
                  id="prof-weekly"
                  type="number"
                  min={1}
                  max={7}
                  value={weeklyTarget}
                  onChange={(e) => setWeeklyTarget(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-700 bg-[#0B0F14] px-3 py-2 text-sm text-slate-100 font-mono-tabular"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60 transition-colors"
            >
              {saving ? 'Saving Profile...' : 'Save Profile Update'}
            </button>
          </form>
        </div>

        {/* BMI Optional Reference & Safe Recommendations */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-xl border border-slate-800 bg-[#111722] p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-100">Optional BMI Reference</h3>
              <UserCheck className="h-4 w-4 text-sky-400" aria-hidden="true" />
            </div>
            <p className="mt-3 text-4xl font-semibold text-slate-100 font-mono-tabular" data-testid="profile-bmi">
              {liveBmi > 0 ? liveBmi : '—'}
            </p>
            <p className="mt-1 text-xs text-sky-400">{bmiLabel}</p>
            <p className="mt-3 text-xs text-slate-400 leading-relaxed">
              BMI is a simple height-to-weight index and does not measure muscle mass or body composition directly. Use it purely as one general reference alongside strength and energy levels.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#111722] p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              <h3 className="text-base font-semibold text-slate-100">
                Guidance for {fitnessGoal}
              </h3>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Training Focus
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
                {recommendations.trainingFocus.map((tip) => (
                  <li key={tip}>· {tip}</li>
                ))}
              </ul>
            </div>

            <div className="pt-3 border-t border-slate-800">
              <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Balanced Nutrition
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
                {recommendations.nutritionGuidance.map((tip) => (
                  <li key={tip}>· {tip}</li>
                ))}
              </ul>
            </div>

            <div className="pt-3 border-t border-slate-800">
              <p className="text-xs text-emerald-300">{recommendations.recoveryReminder}</p>
            </div>

            <div className="pt-3 border-t border-slate-800 flex items-start gap-2 text-[11px] text-slate-400">
              <ShieldAlert className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
              <p>{recommendations.disclaimer}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Fitness Profile History */}
      <section className="rounded-xl border border-slate-800 bg-[#111722] p-6">
        <h2 className="text-lg font-semibold text-slate-100 mb-4">Fitness Profile History</h2>
        {history.length === 0 ? (
          <p className="text-sm text-slate-400">No profile entries recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400">
                  <th className="py-2.5 pr-4 font-medium">Recorded</th>
                  <th className="py-2.5 px-4 font-medium">Goal</th>
                  <th className="py-2.5 px-4 font-medium text-right">Weight</th>
                  <th className="py-2.5 px-4 font-medium text-right">Height</th>
                  <th className="py-2.5 px-4 font-medium text-right">BMI Ref</th>
                  <th className="py-2.5 pl-4 font-medium text-right">Targets (kcal / protein)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {history.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 pr-4 font-mono-tabular text-xs text-slate-400">
                      {item.recorded_at.slice(0, 16)}
                    </td>
                    <td className="py-2.5 px-4 text-slate-200">{item.fitness_goal}</td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-100">
                      {item.weight_kg} kg
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-300">
                      {item.height_cm} cm
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular text-sky-400">
                      {item.bmi}
                    </td>
                    <td className="py-2.5 pl-4 text-right font-mono-tabular text-slate-300">
                      {item.daily_calorie_target} kcal / {item.daily_protein_target}g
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
