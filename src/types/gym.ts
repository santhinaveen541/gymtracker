export type WorkoutCategory =
  | 'Chest'
  | 'Back'
  | 'Shoulders'
  | 'Arms'
  | 'Legs'
  | 'Core'
  | 'Cardio';

export const WORKOUT_CATEGORIES: WorkoutCategory[] = [
  'Chest',
  'Back',
  'Shoulders',
  'Arms',
  'Legs',
  'Core',
  'Cardio',
];

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type FitnessGoalOption =
  | 'General fitness'
  | 'Strength development'
  | 'Endurance'
  | 'Muscle development';

export const FITNESS_GOAL_OPTIONS: FitnessGoalOption[] = [
  'General fitness',
  'Strength development',
  'Endurance',
  'Muscle development',
];

export interface ExerciseLibraryItem {
  id: number;
  name: string;
  muscle_group: WorkoutCategory;
  difficulty: DifficultyLevel;
  equipment: string;
  instructions: string;
  is_custom: number;
  created_at: string;
}

export interface WorkoutExercise {
  id?: number;
  session_id?: number;
  exercise_name: string;
  category: WorkoutCategory;
  sets: number;
  reps: number;
  rest_seconds: number;
  weight_kg: number;
  notes?: string;
}

export interface WorkoutSession {
  id: number;
  title: string;
  category: WorkoutCategory;
  workout_date: string;
  duration_minutes: number;
  notes: string;
  status: 'planned' | 'completed';
  created_at: string;
  exercises: WorkoutExercise[];
}

export interface WorkoutPlan {
  id: number;
  day_of_week: number; // 0 = Sunday ... 6 = Saturday
  category: WorkoutCategory | 'Rest';
  workout_title: string;
  target_duration: number;
  is_rest_day: number;
  notes: string;
  updated_at: string;
}

export interface DailyActivity {
  id: number;
  activity_date: string; // YYYY-MM-DD
  completed: number;
  plan_id: number | null;
  workout_summary: string;
  duration_minutes: number;
  calories_burned: number;
  notes: string;
  created_at: string;
}

export interface FoodItem {
  id: number;
  name: string;
  serving_size: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fats_g: number;
  is_custom: number;
  created_at: string;
}

export interface FoodLog {
  id: number;
  food_item_id: number | null;
  food_name: string;
  quantity: number;
  unit: string;
  calories: number;
  protein_g: number;
  log_date: string;
  meal_type: 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack';
  created_at: string;
}

export interface FitnessGoal {
  id: number;
  title: string;
  goal_type: 'Consistency' | 'Performance' | 'Body' | 'Nutrition';
  target_value: number;
  current_value: number;
  unit: string;
  target_date: string;
  status: 'pending' | 'completed';
  notes: string;
  created_at: string;
}

export interface FitnessProfile {
  id: number;
  full_name: string;
  weight_kg: number;
  height_cm: number;
  age: number;
  fitness_goal: FitnessGoalOption;
  daily_calorie_target: number;
  daily_protein_target: number;
  weekly_workout_target: number;
  bmi: number;
  recorded_at: string;
}

export interface BodyMeasurement {
  id: number;
  measurement_date: string;
  weight_kg: number;
  body_fat_pct: number | null;
  chest_cm: number | null;
  waist_cm: number | null;
  arms_cm: number | null;
  thighs_cm: number | null;
  notes: string;
  created_at: string;
}

export interface WorkoutPerformanceRecord {
  id: number;
  exercise_name: string;
  category: WorkoutCategory;
  weight_kg: number;
  sets: number;
  reps: number;
  volume_kg: number;
  estimated_1rm: number;
  performance_date: string;
  notes: string;
  created_at: string;
}
