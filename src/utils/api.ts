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
} from '../types/gym.ts';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers ?? {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  // Workouts
  getWorkouts: () => request<{ workouts: WorkoutSession[] }>('/api/workouts'),
  createWorkout: (payload: Record<string, unknown>) =>
    request<{ workout: WorkoutSession }>('/api/workouts', { method: 'POST', body: JSON.stringify(payload) }),
  updateWorkout: (id: number, payload: Record<string, unknown>) =>
    request<{ workout: WorkoutSession }>(`/api/workouts/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteWorkout: (id: number) =>
    request<{ deleted: boolean }>(`/api/workouts/${id}`, { method: 'DELETE' }),

  // Plans & Daily Activity
  getPlans: () => request<{ plans: WorkoutPlan[] }>('/api/plans'),
  updatePlan: (dayOfWeek: number, payload: Record<string, unknown>) =>
    request<{ plan: WorkoutPlan }>(`/api/plans/${dayOfWeek}`, { method: 'PUT', body: JSON.stringify(payload) }),
  getActivities: () => request<{ activities: DailyActivity[] }>('/api/activity'),
  saveActivity: (payload: Record<string, unknown>) =>
    request<{ activity: DailyActivity }>('/api/activity', { method: 'POST', body: JSON.stringify(payload) }),
  deleteActivity: (id: number) =>
    request<{ deleted: boolean }>(`/api/activity/${id}`, { method: 'DELETE' }),

  // Foods
  getFoodItems: () => request<{ items: FoodItem[] }>('/api/foods/items'),
  createFoodItem: (payload: Record<string, unknown>) =>
    request<{ item: FoodItem }>('/api/foods/items', { method: 'POST', body: JSON.stringify(payload) }),
  getFoodLogs: () => request<{ logs: FoodLog[] }>('/api/foods/logs'),
  createFoodLog: (payload: Record<string, unknown>) =>
    request<{ log: FoodLog }>('/api/foods/logs', { method: 'POST', body: JSON.stringify(payload) }),
  deleteFoodLog: (id: number) =>
    request<{ deleted: boolean }>(`/api/foods/logs/${id}`, { method: 'DELETE' }),

  // Goals & Measurements
  getGoals: () => request<{ goals: FitnessGoal[] }>('/api/goals'),
  createGoal: (payload: Record<string, unknown>) =>
    request<{ goal: FitnessGoal }>('/api/goals', { method: 'POST', body: JSON.stringify(payload) }),
  updateGoal: (id: number, payload: Record<string, unknown>) =>
    request<{ goal: FitnessGoal }>(`/api/goals/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteGoal: (id: number) =>
    request<{ deleted: boolean }>(`/api/goals/${id}`, { method: 'DELETE' }),
  getMeasurements: () => request<{ measurements: BodyMeasurement[] }>('/api/measurements'),
  createMeasurement: (payload: Record<string, unknown>) =>
    request<{ measurement: BodyMeasurement }>('/api/measurements', { method: 'POST', body: JSON.stringify(payload) }),
  deleteMeasurement: (id: number) =>
    request<{ deleted: boolean }>(`/api/measurements/${id}`, { method: 'DELETE' }),

  // Profile
  getProfile: () => request<{ current: FitnessProfile | null; history: FitnessProfile[] }>('/api/profile'),
  saveProfile: (payload: Record<string, unknown>) =>
    request<{ current: FitnessProfile; history: FitnessProfile[] }>('/api/profile', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Exercise Library
  getExercises: () => request<{ exercises: ExerciseLibraryItem[] }>('/api/exercises'),
  createExercise: (payload: Record<string, unknown>) =>
    request<{ exercise: ExerciseLibraryItem }>('/api/exercises', { method: 'POST', body: JSON.stringify(payload) }),

  // Performance
  getPerformance: () => request<{ records: WorkoutPerformanceRecord[] }>('/api/performance'),
  createPerformance: (payload: Record<string, unknown>) =>
    request<{ record: WorkoutPerformanceRecord }>('/api/performance', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deletePerformance: (id: number) =>
    request<{ deleted: boolean }>(`/api/performance/${id}`, { method: 'DELETE' }),
};
