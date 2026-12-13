import type {
  DailyActivity,
  FitnessGoalOption,
  FitnessProfile,
  WorkoutCategory,
  WorkoutExercise,
  WorkoutPlan,
  WorkoutSession,
} from '../types/gym.ts';
import { WORKOUT_CATEGORIES } from '../types/gym.ts';

export function calculateBmi(weightKg: number, heightCm: number): number {
  if (!Number.isFinite(weightKg) || !Number.isFinite(heightCm) || weightKg <= 0 || heightCm <= 0) {
    return 0;
  }
  const heightM = heightCm / 100;
  return Math.round((weightKg / (heightM * heightM)) * 10) / 10;
}

export function getBmiCategory(bmi: number): string {
  if (bmi <= 0) return 'Not calculated';
  if (bmi < 18.5) return 'Below standard range';
  if (bmi < 25) return 'Standard reference range';
  if (bmi < 30) return 'Above standard range';
  return 'Elevated range (general reference only)';
}

export function calculateOneRepMax(weightKg: number, reps: number): number {
  if (!Number.isFinite(weightKg) || !Number.isFinite(reps) || weightKg <= 0 || reps <= 0) {
    return 0;
  }
  if (reps === 1) return Math.round(weightKg * 10) / 10;
  const est = weightKg * (1 + reps / 30);
  return Math.round(est * 10) / 10;
}

export function calculateSessionVolume(exercises: Pick<WorkoutExercise, 'sets' | 'reps' | 'weight_kg'>[]): number {
  return Math.round(
    exercises.reduce((sum, ex) => {
      const sets = Math.max(0, Number(ex.sets) || 0);
      const reps = Math.max(0, Number(ex.reps) || 0);
      const weight = Math.max(0, Number(ex.weight_kg) || 0);
      return sum + sets * reps * weight;
    }, 0)
  );
}

export function formatSecondsClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

export function calculateActiveStreak(activities: Pick<DailyActivity, 'activity_date' | 'completed'>[], referenceDate: string): number {
  const completedDates = new Set(
    activities.filter((a) => a.completed === 1).map((a) => a.activity_date)
  );
  if (completedDates.size === 0) return 0;

  const parseDate = (d: string) => new Date(`${d}T12:00:00Z`);
  const formatDate = (dt: Date) => dt.toISOString().slice(0, 10);

  let cursor = parseDate(referenceDate);
  if (!completedDates.has(referenceDate)) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    if (!completedDates.has(formatDate(cursor))) {
      return 0;
    }
  }

  let streak = 0;
  while (completedDates.has(formatDate(cursor))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

export interface NextWorkoutSuggestion {
  recommendedCategory: WorkoutCategory | 'Rest';
  title: string;
  reason: string;
  recoveryNotice: string;
  isRecoveryRecommended: boolean;
  recentlyTrainedMuscles: { category: WorkoutCategory; daysAgo: number }[];
  suggestedExercises: string[];
}

const DEFAULT_EXERCISES_BY_CATEGORY: Record<WorkoutCategory, string[]> = {
  Chest: ['Barbell Bench Press', 'Incline Dumbbell Press', 'Cable Chest Fly'],
  Back: ['Lat Pulldown', 'Barbell Bent-Over Row', 'Seated Cable Row'],
  Shoulders: ['Overhead Dumbbell Press', 'Lateral Raises', 'Face Pulls'],
  Arms: ['Barbell Bicep Curl', 'Triceps Rope Pushdown', 'Hammer Curl'],
  Legs: ['Barbell Back Squat', 'Romanian Deadlift', 'Walking Lunges'],
  Core: ['Plank Hold', 'Hanging Knee Raises', 'Cable Woodchoppers'],
  Cardio: ['Incline Treadmill Walk', 'Stationary Cycling', 'Rowing Intervals'],
};

function diffDays(dateA: string, dateB: string): number {
  const a = new Date(`${dateA}T12:00:00Z`).getTime();
  const b = new Date(`${dateB}T12:00:00Z`).getTime();
  return Math.round((a - b) / (1000 * 60 * 60 * 24));
}

export function suggestNextWorkout(
  sessions: Pick<WorkoutSession, 'category' | 'workout_date' | 'duration_minutes' | 'status'>[],
  weeklyPlans: WorkoutPlan[],
  todayStr: string
): NextWorkoutSuggestion {
  const completed = sessions
    .filter((s) => s.status === 'completed' && s.workout_date <= todayStr)
    .sort((a, b) => (a.workout_date < b.workout_date ? 1 : -1));

  // Track most recent day each muscle group was trained
  const lastTrainedMap = new Map<WorkoutCategory, number>();
  for (const s of completed) {
    if (!lastTrainedMap.has(s.category)) {
      lastTrainedMap.set(s.category, diffDays(todayStr, s.workout_date));
    }
  }

  const recentlyTrainedMuscles = Array.from(lastTrainedMap.entries())
    .map(([category, daysAgo]) => ({ category, daysAgo }))
    .filter((item) => item.daysAgo <= 7)
    .sort((a, b) => a.daysAgo - b.daysAgo);

  // Check consecutive recent training days (0 = today, 1 = yesterday, 2 = 2 days ago, 3 = 3 days ago)
  const uniqueDates = new Set(completed.map((s) => s.workout_date));
  let consecutiveDays = 0;
  const cursor = new Date(`${todayStr}T12:00:00Z`);
  // Check yesterday backward (or today if already worked out today)
  if (!uniqueDates.has(todayStr)) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  while (uniqueDates.has(cursor.toISOString().slice(0, 10))) {
    consecutiveDays += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  const todayDow = new Date(`${todayStr}T12:00:00Z`).getUTCDay();
  const plannedToday = weeklyPlans.find((p) => p.day_of_week === todayDow);

  // Guard against overtraining: if 3+ consecutive training days or planned rest day
  if (consecutiveDays >= 3 || plannedToday?.is_rest_day === 1) {
    return {
      recommendedCategory: 'Rest',
      title: 'Active Recovery & Rest Day',
      reason:
        consecutiveDays >= 3
          ? `You completed ${consecutiveDays} consecutive training days. Scheduling recovery protects joint and muscle readiness.`
          : 'Your weekly schedule designates today as a dedicated rest day.',
      recoveryNotice:
        'High-intensity lifting is paused today to support muscle repair. Light walking, gentle stretching, and hydration are ideal.',
      isRecoveryRecommended: true,
      recentlyTrainedMuscles,
      suggestedExercises: ['Light Brisk Walk (20 min)', 'Hip & Thoracic Mobility', 'Foam Rolling'],
    };
  }

  // Prefer today's planned category ONLY if it wasn't trained intensely in the last 48h (< 2 days ago)
  if (plannedToday && plannedToday.category !== 'Rest') {
    const daysSincePlanned = lastTrainedMap.get(plannedToday.category);
    if (daysSincePlanned === undefined || daysSincePlanned >= 2) {
      return {
        recommendedCategory: plannedToday.category,
        title: plannedToday.workout_title || `${plannedToday.category} Training Session`,
        reason: `Aligned with your weekly schedule and ${plannedToday.category} has had adequate recovery.`,
        recoveryNotice:
          daysSincePlanned === undefined
            ? `${plannedToday.category} is fresh and ready for structured training.`
            : `${plannedToday.category} was last trained ${daysSincePlanned} days ago—well rested.`,
        isRecoveryRecommended: false,
        recentlyTrainedMuscles,
        suggestedExercises: DEFAULT_EXERCISES_BY_CATEGORY[plannedToday.category],
      };
    }
  }

  // Otherwise pick the muscle group with the longest recovery window (excluding muscles trained < 2 days ago)
  let bestCategory: WorkoutCategory = 'Cardio';
  let longestGap = -1;
  for (const cat of WORKOUT_CATEGORIES) {
    const gap = lastTrainedMap.get(cat);
    if (gap === undefined) {
      bestCategory = cat;
      longestGap = 999;
      break;
    }
    if (gap >= 2 && gap > longestGap) {
      longestGap = gap;
      bestCategory = cat;
    }
  }

  return {
    recommendedCategory: bestCategory,
    title: `${bestCategory} Focus Session`,
    reason:
      longestGap === 999
        ? `${bestCategory} has not been trained recently, making it ideal for balanced weekly volume.`
        : `${bestCategory} has rested ${longestGap} days while recently trained groups recover.`,
    recoveryNotice:
      recentlyTrainedMuscles.length > 0
        ? `Avoiding ${recentlyTrainedMuscles
            .filter((m) => m.daysAgo <= 1)
            .map((m) => m.category)
            .join(', ') || 'overworked muscles'} to ensure 48h+ recovery.`
        : 'All muscle groups are rested for a balanced session.',
    isRecoveryRecommended: false,
    recentlyTrainedMuscles,
    suggestedExercises: DEFAULT_EXERCISES_BY_CATEGORY[bestCategory],
  };
}

export interface SafeRecommendation {
  trainingFocus: string[];
  nutritionGuidance: string[];
  recoveryReminder: string;
  disclaimer: string;
}

export function getSafeRecommendations(profile: Pick<FitnessProfile, 'fitness_goal' | 'weight_kg' | 'daily_protein_target'>): SafeRecommendation {
  const proteinHint = Math.max(80, Math.round(profile.weight_kg * 1.6));

  const map: Record<FitnessGoalOption, Omit<SafeRecommendation, 'disclaimer'>> = {
    'General fitness': {
      trainingFocus: [
        'Aim for 3–4 balanced sessions per week mixing compound resistance movements and moderate cardio.',
        'Include 10 minutes of dynamic warm-up mobility before loading major joints.',
        'Focus on consistent form and steady progression rather than maximal weights.',
      ],
      nutritionGuidance: [
        `Target roughly ${profile.daily_protein_target || proteinHint}g of protein daily distributed across regular meals.`,
        'Include whole grains, fruits, vegetables, and steady hydration throughout the day.',
        'Avoid extreme caloric restriction; prioritize sustainable energy for workouts.',
      ],
      recoveryReminder: 'Schedule at least 1–2 full rest or light walking days each week and aim for 7–9 hours of sleep.',
    },
    'Strength development': {
      trainingFocus: [
        'Prioritize foundational multi-joint lifts (squats, presses, rows, hinges) in 3–5 sets of 4–6 controlled reps.',
        'Use 2–3 minute rest intervals between heavy working sets for full neuromuscular recovery.',
        'Increase load gradually (1–2.5 kg) only when all planned reps are completed with clean technique.',
      ],
      nutritionGuidance: [
        `Maintain steady protein intake around ${profile.daily_protein_target || proteinHint}g per day to support tissue repair.`,
        'Eat balanced complex carbohydrates 1–2 hours before strength sessions to fuel heavy sets.',
        'Stay hydrated with electrolytes when training sessions exceed 60 minutes.',
      ],
      recoveryReminder: 'Allow 48–72 hours before heavily loading the same primary muscle group again.',
    },
    Endurance: {
      trainingFocus: [
        'Combine 2–3 Zone 2 aerobic sessions (30–45 min conversational pace) with 1 interval session.',
        'Add 2 brief full-body strength sessions weekly to support joint stability and posture.',
        'Increase weekly cardio duration by no more than 10% per week to prevent overuse strain.',
      ],
      nutritionGuidance: [
        'Emphasize balanced carbohydrates around longer endurance sessions to replenish glycogen.',
        `Include steady protein (${profile.daily_protein_target || proteinHint}g target) to protect lean muscle during higher cardio volume.`,
        'Replenish fluids and sodium consistently before and after sweaty workouts.',
      ],
      recoveryReminder: 'Alternate demanding conditioning days with low-impact recovery or rest days.',
    },
    'Muscle development': {
      trainingFocus: [
        'Train each major muscle group roughly twice per week with 8–12 rep sets taken near controlled technical effort.',
        'Track total working sets and progressively add reps or small weight increments over time.',
        'Keep rest intervals between 60–90 seconds for hypertrophy accessories and 90–120 seconds for compounds.',
      ],
      nutritionGuidance: [
        `Aim for ${profile.daily_protein_target || proteinHint}g of protein spread across 3–4 meals from varied whole or fortified sources.`,
        'Support training volume with balanced meals and modest energy intake rather than crash dieting.',
        'Keep daily vegetables, fiber, and water intake consistent for overall digestive wellness.',
      ],
      recoveryReminder: 'Muscle adaptation happens during rest—never skip sleep or back-to-back recovery windows.',
    },
  };

  return {
    ...map[profile.fitness_goal],
    disclaimer:
      'General fitness and wellness guidance only—not medical advice or a diagnostic/prescriptive plan. Consult a qualified healthcare professional before starting strenuous exercise if you have health concerns.',
  };
}

export interface PatternAnalysisSummary {
  muscleCounts: { category: WorkoutCategory; count: number; totalSets: number }[];
  mostTrained: WorkoutCategory | null;
  leastTrained: WorkoutCategory | null;
  averageDuration: number;
  weeklyFrequency: number;
  trainingGaps: { from: string; to: string; days: number }[];
}

export function analyzeWorkoutPatterns(
  sessions: WorkoutSession[],
  todayStr: string
): PatternAnalysisSummary {
  const counts = new Map<WorkoutCategory, { count: number; totalSets: number }>();
  for (const cat of WORKOUT_CATEGORIES) {
    counts.set(cat, { count: 0, totalSets: 0 });
  }

  const completed = sessions.filter((s) => s.status === 'completed');
  let totalDuration = 0;

  for (const s of completed) {
    totalDuration += s.duration_minutes || 0;
    const entry = counts.get(s.category) ?? { count: 0, totalSets: 0 };
    entry.count += 1;
    entry.totalSets += s.exercises.reduce((acc, ex) => acc + (ex.sets || 0), 0);
    counts.set(s.category, entry);
  }

  const muscleCounts = WORKOUT_CATEGORIES.map((category) => ({
    category,
    count: counts.get(category)!.count,
    totalSets: counts.get(category)!.totalSets,
  }));

  const sortedByCount = [...muscleCounts].sort((a, b) => b.count - a.count);
  const mostTrained = completed.length > 0 ? sortedByCount[0].category : null;
  const leastTrained = completed.length > 0 ? sortedByCount[sortedByCount.length - 1].category : null;

  const averageDuration = completed.length > 0 ? Math.round(totalDuration / completed.length) : 0;

  // Weekly frequency over last 28 days
  const recent28 = completed.filter((s) => diffDays(todayStr, s.workout_date) <= 28 && diffDays(todayStr, s.workout_date) >= 0);
  const weeklyFrequency = Math.round((recent28.length / 4) * 10) / 10;

  // Detect training gaps > 3 days between consecutive sorted dates
  const datesAsc = Array.from(new Set(completed.map((s) => s.workout_date))).sort();
  const trainingGaps: { from: string; to: string; days: number }[] = [];
  for (let i = 1; i < datesAsc.length; i++) {
    const gap = diffDays(datesAsc[i], datesAsc[i - 1]);
    if (gap > 3) {
      trainingGaps.push({ from: datesAsc[i - 1], to: datesAsc[i], days: gap });
    }
  }

  return {
    muscleCounts,
    mostTrained,
    leastTrained,
    averageDuration,
    weeklyFrequency,
    trainingGaps,
  };
}
