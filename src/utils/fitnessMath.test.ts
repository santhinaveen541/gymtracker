import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeWorkoutPatterns,
  calculateActiveStreak,
  calculateBmi,
  calculateOneRepMax,
  calculateSessionVolume,
  formatSecondsClock,
  getBmiCategory,
  getSafeRecommendations,
  suggestNextWorkout,
} from './fitnessMath.ts';
import type { WorkoutPlan, WorkoutSession } from '../types/gym.ts';

test('BMI calculation and non-medical category labels', () => {
  assert.equal(calculateBmi(75, 175), 24.5);
  assert.equal(calculateBmi(0, 175), 0);
  assert.equal(getBmiCategory(24.5), 'Standard reference range');
  assert.equal(getBmiCategory(17.5), 'Below standard range');
});

test('Estimated 1RM and session volume math', () => {
  assert.equal(calculateOneRepMax(100, 1), 100);
  assert.equal(calculateOneRepMax(80, 10), 106.7);
  assert.equal(
    calculateSessionVolume([
      { sets: 4, reps: 10, weight_kg: 60 },
      { sets: 3, reps: 12, weight_kg: 20 },
    ]),
    3120
  );
});

test('Clock formatting handles minutes and hours', () => {
  assert.equal(formatSecondsClock(90), '01:30');
  assert.equal(formatSecondsClock(3665), '01:01:05');
  assert.equal(formatSecondsClock(-5), '00:00');
});

test('Active streak counts consecutive completed days up to today or yesterday', () => {
  const activities = [
    { activity_date: '2026-12-10', completed: 1 },
    { activity_date: '2026-12-11', completed: 1 },
    { activity_date: '2026-12-12', completed: 1 },
    { activity_date: '2026-12-08', completed: 1 },
  ];
  assert.equal(calculateActiveStreak(activities, '2026-12-13'), 3);
  assert.equal(calculateActiveStreak(activities, '2026-12-12'), 3);
  assert.equal(calculateActiveStreak([{ activity_date: '2026-12-01', completed: 1 }], '2026-12-13'), 0);
});

test('Next workout planner suggests recovery after 3+ consecutive training days', () => {
  const sessions: Pick<WorkoutSession, 'category' | 'workout_date' | 'duration_minutes' | 'status'>[] = [
    { category: 'Chest', workout_date: '2026-12-12', duration_minutes: 50, status: 'completed' },
    { category: 'Back', workout_date: '2026-12-11', duration_minutes: 55, status: 'completed' },
    { category: 'Legs', workout_date: '2026-12-10', duration_minutes: 60, status: 'completed' },
  ];
  const plans: WorkoutPlan[] = [];
  const suggestion = suggestNextWorkout(sessions, plans, '2026-12-13');
  assert.equal(suggestion.recommendedCategory, 'Rest');
  assert.equal(suggestion.isRecoveryRecommended, true);
});

test('Next workout planner avoids muscle trained yesterday even if planned today', () => {
  const today = '2026-12-13'; // Sunday = 0
  const sessions: Pick<WorkoutSession, 'category' | 'workout_date' | 'duration_minutes' | 'status'>[] = [
    { category: 'Chest', workout_date: '2026-12-12', duration_minutes: 45, status: 'completed' },
  ];
  const plans: WorkoutPlan[] = [
    {
      id: 1,
      day_of_week: 0,
      category: 'Chest',
      workout_title: 'Heavy Chest',
      target_duration: 60,
      is_rest_day: 0,
      notes: '',
      updated_at: '',
    },
  ];
  const suggestion = suggestNextWorkout(sessions, plans, today);
  assert.notEqual(suggestion.recommendedCategory, 'Chest');
  assert.equal(suggestion.isRecoveryRecommended, false);
});

test('Pattern analysis computes muscle counts, average duration, and training gaps', () => {
  const sessions: WorkoutSession[] = [
    {
      id: 1,
      title: 'Chest A',
      category: 'Chest',
      workout_date: '2026-12-01',
      duration_minutes: 50,
      notes: '',
      status: 'completed',
      created_at: '',
      exercises: [{ exercise_name: 'Bench Press', category: 'Chest', sets: 4, reps: 8, rest_seconds: 90, weight_kg: 70 }],
    },
    {
      id: 2,
      title: 'Back A',
      category: 'Back',
      workout_date: '2026-12-08',
      duration_minutes: 60,
      notes: '',
      status: 'completed',
      created_at: '',
      exercises: [{ exercise_name: 'Row', category: 'Back', sets: 4, reps: 10, rest_seconds: 90, weight_kg: 60 }],
    },
  ];
  const analysis = analyzeWorkoutPatterns(sessions, '2026-12-13');
  assert.equal(analysis.averageDuration, 55);
  assert.equal(analysis.trainingGaps.length, 1);
  assert.equal(analysis.trainingGaps[0].days, 7);
});

test('Safe recommendations always include non-medical disclaimer', () => {
  const rec = getSafeRecommendations({
    fitness_goal: 'Strength development',
    weight_kg: 78,
    daily_protein_target: 140,
  });
  assert.ok(rec.trainingFocus.length >= 2);
  assert.ok(rec.disclaimer.toLowerCase().includes('not medical advice'));
});
