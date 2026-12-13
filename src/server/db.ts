import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { calculateBmi, calculateOneRepMax } from '../utils/fitnessMath.ts';

const dbPath = path.resolve(process.cwd(), 'gymtracker.db');
export const db = new DatabaseSync(dbPath);

db.exec('PRAGMA foreign_keys = ON;');

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS exercises (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      muscle_group TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      equipment TEXT NOT NULL DEFAULT 'Bodyweight',
      instructions TEXT NOT NULL,
      is_custom INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS workout_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      workout_date TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL DEFAULT 45,
      notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'completed',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS workout_exercises (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER NOT NULL,
      exercise_name TEXT NOT NULL,
      category TEXT NOT NULL,
      sets INTEGER NOT NULL DEFAULT 3,
      reps INTEGER NOT NULL DEFAULT 10,
      rest_seconds INTEGER NOT NULL DEFAULT 60,
      weight_kg REAL NOT NULL DEFAULT 0,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (session_id) REFERENCES workout_sessions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS workout_plans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      day_of_week INTEGER NOT NULL UNIQUE,
      category TEXT NOT NULL,
      workout_title TEXT NOT NULL,
      target_duration INTEGER NOT NULL DEFAULT 45,
      is_rest_day INTEGER NOT NULL DEFAULT 0,
      notes TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS daily_activity (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      activity_date TEXT NOT NULL UNIQUE,
      completed INTEGER NOT NULL DEFAULT 1,
      plan_id INTEGER,
      workout_summary TEXT NOT NULL DEFAULT '',
      duration_minutes INTEGER NOT NULL DEFAULT 0,
      calories_burned INTEGER NOT NULL DEFAULT 0,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (plan_id) REFERENCES workout_plans(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS food_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      serving_size TEXT NOT NULL,
      calories REAL NOT NULL,
      protein_g REAL NOT NULL,
      carbs_g REAL NOT NULL DEFAULT 0,
      fats_g REAL NOT NULL DEFAULT 0,
      is_custom INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS food_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      food_item_id INTEGER,
      food_name TEXT NOT NULL,
      quantity REAL NOT NULL DEFAULT 1,
      unit TEXT NOT NULL DEFAULT 'serving',
      calories REAL NOT NULL,
      protein_g REAL NOT NULL,
      log_date TEXT NOT NULL,
      meal_type TEXT NOT NULL DEFAULT 'Lunch',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (food_item_id) REFERENCES food_items(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS fitness_goals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      goal_type TEXT NOT NULL,
      target_value REAL NOT NULL,
      current_value REAL NOT NULL DEFAULT 0,
      unit TEXT NOT NULL,
      target_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS fitness_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL DEFAULT 'Alex Morgan',
      weight_kg REAL NOT NULL,
      height_cm REAL NOT NULL,
      age INTEGER NOT NULL DEFAULT 24,
      fitness_goal TEXT NOT NULL DEFAULT 'Muscle development',
      daily_calorie_target INTEGER NOT NULL DEFAULT 2400,
      daily_protein_target INTEGER NOT NULL DEFAULT 145,
      weekly_workout_target INTEGER NOT NULL DEFAULT 5,
      bmi REAL NOT NULL,
      recorded_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS body_measurements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      measurement_date TEXT NOT NULL,
      weight_kg REAL NOT NULL,
      body_fat_pct REAL,
      chest_cm REAL,
      waist_cm REAL,
      arms_cm REAL,
      thighs_cm REAL,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS workout_performance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      exercise_name TEXT NOT NULL,
      category TEXT NOT NULL,
      weight_kg REAL NOT NULL,
      sets INTEGER NOT NULL,
      reps INTEGER NOT NULL,
      volume_kg REAL NOT NULL,
      estimated_1rm REAL NOT NULL,
      performance_date TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  seedInitialData();
}

function daysAgoDate(daysAgo: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() - daysAgo);
  return dt.toISOString().slice(0, 10);
}

function seedInitialData(): void {
  const exerciseCount = db.prepare('SELECT COUNT(*) as cnt FROM exercises').get() as { cnt: number };
  if (exerciseCount.cnt > 0) return;

  const insertExercise = db.prepare(
    'INSERT INTO exercises (name, muscle_group, difficulty, equipment, instructions, is_custom) VALUES (?, ?, ?, ?, ?, 0)'
  );

  const exercisesSeed: [string, string, string, string, string][] = [
    ['Flat Barbell Bench Press', 'Chest', 'Intermediate', 'Barbell', 'Lie flat on bench with feet planted. Grip bar slightly wider than shoulders, lower under control to mid-chest, and press upward without locking elbows forcefully.'],
    ['Push-Ups', 'Chest', 'Beginner', 'Bodyweight', 'Place hands shoulder-width apart in a plank line. Lower chest near the floor with elbows angled 45 degrees, then press back up cleanly.'],
    ['Incline Dumbbell Press', 'Chest', 'Intermediate', 'Dumbbells', 'Set bench to 30 degrees. Press dumbbells up from shoulder level until arms extend, then lower smoothly over 2 seconds.'],
    ['Cable Chest Fly', 'Chest', 'Advanced', 'Cable Machine', 'Stand centered between pulleys with slight forward lean. Bring handles together in a wide hugging arc, squeezing upper chest at peak contraction.'],
    ['Lat Pulldown', 'Back', 'Beginner', 'Cable Machine', 'Grip bar wider than shoulders, lean back slightly, and pull bar to upper chest while driving elbows downward.'],
    ['Barbell Bent-Over Row', 'Back', 'Intermediate', 'Barbell', 'Hinge at hips with flat neutral spine. Pull barbell toward lower ribcage, squeeze shoulder blades, and lower slowly.'],
    ['Pull-Ups', 'Back', 'Advanced', 'Pull-Up Bar', 'Hang from bar with overhand grip. Pull chest toward bar by engaging lats and mid-back, avoiding excessive body swing.'],
    ['Seated Cable Row', 'Back', 'Beginner', 'Cable Machine', 'Sit upright with knees softly bent. Pull handle toward navel while keeping shoulders relaxed away from ears.'],
    ['Dumbbell Shoulder Press', 'Shoulders', 'Beginner', 'Dumbbells', 'Sit or stand tall with core braced. Press dumbbells overhead without arching lower back, then lower to ear level.'],
    ['Lateral Raises', 'Shoulders', 'Beginner', 'Dumbbells', 'Hold dumbbells at sides with soft elbow bend. Raise arms out to shoulder height in a smooth arc and lower slowly.'],
    ['Face Pulls', 'Shoulders', 'Intermediate', 'Cable Rope', 'Set rope at upper chest height. Pull handles toward forehead while externally rotating shoulders so knuckles point behind you.'],
    ['Barbell Overhead Press', 'Shoulders', 'Advanced', 'Barbell', 'Unrack bar at collarbone height, brace core and glutes, press vertically overhead until biceps align near ears.'],
    ['Dumbbell Bicep Curl', 'Arms', 'Beginner', 'Dumbbells', 'Keep elbows pinned near torso and curl dumbbells smoothly with palms facing up; avoid swinging upper body.'],
    ['Triceps Rope Pushdown', 'Arms', 'Beginner', 'Cable Rope', 'Tuck elbows at sides and extend forearms straight down, spreading rope ends slightly at bottom.'],
    ['Close-Grip Bench Press', 'Arms', 'Intermediate', 'Barbell', 'Grip barbell roughly shoulder-width apart. Lower elbows close to torso and press strongly through triceps.'],
    ['Bodyweight Squats', 'Legs', 'Beginner', 'Bodyweight', 'Stand with feet shoulder-width apart. Sit hips back and down until thighs are parallel to floor, keeping knees tracking over toes.'],
    ['Barbell Back Squat', 'Legs', 'Intermediate', 'Barbell', 'Rest barbell across upper traps, brace core, squat to parallel depth, and drive evenly through mid-foot to stand.'],
    ['Romanian Deadlift', 'Legs', 'Intermediate', 'Barbell', 'Keep knees softly bent and push hips straight back while sliding barbell along thighs until hamstring stretch, then drive hips forward.'],
    ['Bulgarian Split Squat', 'Legs', 'Advanced', 'Dumbbells', 'Place rear foot on bench behind you. Lower front knee cleanly to 90 degrees while keeping torso upright, then drive through front heel.'],
    ['Forearm Plank', 'Core', 'Beginner', 'Bodyweight', 'Align elbows beneath shoulders, brace abs and glutes so body forms a straight line without sagging hips.'],
    ['Hanging Leg Raises', 'Core', 'Advanced', 'Pull-Up Bar', 'Hang steady from bar and curl pelvis upward to lift legs smoothly without swinging momentum.'],
    ['Incline Brisk Walk', 'Cardio', 'Beginner', 'Treadmill', 'Set treadmill to 6–8% incline at steady conversational pace for 20–30 minutes without gripping handrails.'],
    ['Rowing Ergometer Intervals', 'Cardio', 'Intermediate', 'Rowing Machine', 'Drive with legs first, lean slightly back, and pull handle to lower ribs; alternate 1 min brisk pace with 1 min easy recovery.'],
  ];

  for (const row of exercisesSeed) {
    insertExercise.run(...row);
  }

  // Weekly 7-day plan (0 = Sun, 1 = Mon ... 6 = Sat)
  const insertPlan = db.prepare(
    'INSERT INTO workout_plans (day_of_week, category, workout_title, target_duration, is_rest_day, notes) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const plansSeed: [number, string, string, number, number, string][] = [
    [0, 'Rest', 'Active Recovery & Mobility', 20, 1, 'Light walk, stretching, and hydration'],
    [1, 'Chest', 'Push Day — Chest Focus', 55, 0, 'Compound presses and accessory flyes'],
    [2, 'Back', 'Pull Day — Back Width & Thickness', 55, 0, 'Pulldowns, rows, and rear delts'],
    [3, 'Legs', 'Lower Body Strength', 60, 0, 'Squats, Romanian deadlifts, split squats'],
    [4, 'Cardio', 'Zone 2 Conditioning & Core', 40, 0, 'Steady incline walk or rowing plus planks'],
    [5, 'Shoulders', 'Shoulders & Upper Arms', 50, 0, 'Overhead press, lateral raises, arms'],
    [6, 'Arms', 'Arms & Core Finisher', 45, 0, 'Biceps, triceps, and trunk stability'],
  ];
  for (const p of plansSeed) {
    insertPlan.run(...p);
  }

  // Seed past 12 days of realistic workouts
  const insertSession = db.prepare(
    'INSERT INTO workout_sessions (title, category, workout_date, duration_minutes, notes, status) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const insertWorkoutEx = db.prepare(
    'INSERT INTO workout_exercises (session_id, exercise_name, category, sets, reps, rest_seconds, weight_kg, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const insertActivity = db.prepare(
    'INSERT INTO daily_activity (activity_date, completed, plan_id, workout_summary, duration_minutes, calories_burned, notes) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );

  const sessionSeeds: {
    daysAgo: number;
    title: string;
    category: string;
    duration: number;
    notes: string;
    exercises: [string, string, number, number, number, number][];
  }[] = [
    {
      daysAgo: 12,
      title: 'Chest Strength Foundation',
      category: 'Chest',
      duration: 52,
      notes: 'Clean bar path on bench press.',
      exercises: [
        ['Flat Barbell Bench Press', 'Chest', 4, 8, 120, 67.5],
        ['Incline Dumbbell Press', 'Chest', 3, 10, 90, 24],
        ['Cable Chest Fly', 'Chest', 3, 12, 60, 15],
      ],
    },
    {
      daysAgo: 10,
      title: 'Lower Body Squat Session',
      category: 'Legs',
      duration: 60,
      notes: 'Steady depth and knee tracking.',
      exercises: [
        ['Barbell Back Squat', 'Legs', 4, 8, 120, 85],
        ['Romanian Deadlift', 'Legs', 3, 10, 90, 75],
      ],
    },
    {
      daysAgo: 8,
      title: 'Back & Lats Hypertrophy',
      category: 'Back',
      duration: 50,
      notes: 'Controlled eccentric on pulldowns.',
      exercises: [
        ['Lat Pulldown', 'Back', 4, 10, 90, 55],
        ['Barbell Bent-Over Row', 'Back', 4, 8, 90, 62.5],
        ['Seated Cable Row', 'Back', 3, 12, 60, 50],
      ],
    },
    {
      daysAgo: 6,
      title: 'Shoulders & Core Stability',
      category: 'Shoulders',
      duration: 45,
      notes: 'Strong shoulder endurance.',
      exercises: [
        ['Dumbbell Shoulder Press', 'Shoulders', 4, 10, 90, 20],
        ['Lateral Raises', 'Shoulders', 4, 15, 45, 9],
        ['Forearm Plank', 'Core', 3, 60, 45, 0],
      ],
    },
    {
      daysAgo: 4,
      title: 'Chest & Push Progression',
      category: 'Chest',
      duration: 55,
      notes: 'Increased bench press by 2.5 kg.',
      exercises: [
        ['Flat Barbell Bench Press', 'Chest', 4, 8, 120, 70],
        ['Incline Dumbbell Press', 'Chest', 3, 10, 90, 26],
      ],
    },
    {
      daysAgo: 2,
      title: 'Back & Arms Volume',
      category: 'Back',
      duration: 54,
      notes: 'Great upper-back pump and crisp form.',
      exercises: [
        ['Barbell Bent-Over Row', 'Back', 4, 8, 90, 65],
        ['Lat Pulldown', 'Back', 3, 12, 75, 57.5],
        ['Dumbbell Bicep Curl', 'Arms', 3, 12, 60, 14],
      ],
    },
    {
      daysAgo: 1,
      title: 'Legs & Conditioning',
      category: 'Legs',
      duration: 58,
      notes: 'Hit new 8-rep squat milestone.',
      exercises: [
        ['Barbell Back Squat', 'Legs', 4, 8, 120, 90],
        ['Romanian Deadlift', 'Legs', 3, 10, 90, 80],
        ['Incline Brisk Walk', 'Cardio', 1, 20, 0, 0],
      ],
    },
  ];

  for (const s of sessionSeeds) {
    const dateStr = daysAgoDate(s.daysAgo);
    const res = insertSession.run(s.title, s.category, dateStr, s.duration, s.notes, 'completed');
    const sessionId = Number(res.lastInsertRowid);
    for (const ex of s.exercises) {
      insertWorkoutEx.run(sessionId, ex[0], ex[1], ex[2], ex[3], ex[4], ex[5], '');
    }
    insertActivity.run(dateStr, 1, null, s.title, s.duration, Math.round(s.duration * 6.8), s.notes);
  }

  // Seed workout_performance history for progression tracking
  const insertPerf = db.prepare(
    'INSERT INTO workout_performance (exercise_name, category, weight_kg, sets, reps, volume_kg, estimated_1rm, performance_date, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const perfSeeds: [string, string, number, number, number, number, string][] = [
    ['Flat Barbell Bench Press', 'Chest', 62.5, 4, 8, 20, 'Smooth baseline reps'],
    ['Flat Barbell Bench Press', 'Chest', 65, 4, 8, 15, 'Controlled pause at chest'],
    ['Flat Barbell Bench Press', 'Chest', 67.5, 4, 8, 12, 'Felt strong on last set'],
    ['Flat Barbell Bench Press', 'Chest', 70, 4, 8, 4, 'New 8-rep personal record'],
    ['Barbell Back Squat', 'Legs', 80, 4, 8, 18, 'Solid depth'],
    ['Barbell Back Squat', 'Legs', 85, 4, 8, 10, 'Consistent bar speed'],
    ['Barbell Back Squat', 'Legs', 90, 4, 8, 1, 'Strong brace throughout'],
    ['Barbell Bent-Over Row', 'Back', 60, 4, 8, 14, 'Clean torso angle'],
    ['Barbell Bent-Over Row', 'Back', 62.5, 4, 8, 8, 'Full scapular squeeze'],
    ['Barbell Bent-Over Row', 'Back', 65, 4, 8, 2, 'Best row session yet'],
  ];
  for (const p of perfSeeds) {
    const vol = Math.round(p[2] * p[3] * p[4]);
    const est1rm = calculateOneRepMax(p[2], p[4]);
    insertPerf.run(p[0], p[1], p[2], p[3], p[4], vol, est1rm, daysAgoDate(p[5]), p[6]);
  }

  // Seed reusable food items
  const insertFood = db.prepare(
    'INSERT INTO food_items (name, serving_size, calories, protein_g, carbs_g, fats_g, is_custom) VALUES (?, ?, ?, ?, ?, ?, 0)'
  );
  const foodSeeds: [string, string, number, number, number, number][] = [
    ['Grilled Chicken Breast', '150g cooked', 248, 46, 0, 5.4],
    ['Greek Yogurt (Plain Low-Fat)', '200g cup', 130, 20, 8, 1.5],
    ['Rolled Oats', '60g dry', 228, 8, 40, 4],
    ['Whole Eggs', '2 large', 144, 12.6, 0.8, 9.6],
    ['Whey Protein Scoop', '30g scoop', 120, 24, 3, 1.5],
    ['Atlantic Salmon Fillet', '150g cooked', 310, 34, 0, 18],
    ['Cooked Brown Rice', '180g cup', 216, 5, 45, 1.8],
    ['Banana', '1 medium (118g)', 105, 1.3, 27, 0.4],
    ['Roasted Almonds', '28g handful', 164, 6, 6, 14],
    ['Firm Tofu', '150g', 145, 16, 3.5, 8],
    ['Low-Fat Cottage Cheese', '150g', 125, 18, 5, 3],
    ['Lean Ground Beef (93%)', '150g cooked', 270, 38, 0, 12],
    ['Steamed Broccoli', '150g', 52, 4.2, 10, 0.5],
    ['Natural Peanut Butter', '32g (2 tbsp)', 190, 7, 7, 16],
  ];
  for (const f of foodSeeds) {
    insertFood.run(...f);
  }

  // Seed today's & yesterday's food logs
  const insertFoodLog = db.prepare(
    'INSERT INTO food_logs (food_item_id, food_name, quantity, unit, calories, protein_g, log_date, meal_type) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const today = daysAgoDate(0);
  const yesterday = daysAgoDate(1);
  insertFoodLog.run(3, 'Rolled Oats', 1, '60g dry', 228, 8, today, 'Breakfast');
  insertFoodLog.run(2, 'Greek Yogurt (Plain Low-Fat)', 1, '200g cup', 130, 20, today, 'Breakfast');
  insertFoodLog.run(8, 'Banana', 1, '1 medium', 105, 1.3, today, 'Breakfast');
  insertFoodLog.run(1, 'Grilled Chicken Breast', 1, '150g cooked', 248, 46, today, 'Lunch');
  insertFoodLog.run(7, 'Cooked Brown Rice', 1, '180g cup', 216, 5, today, 'Lunch');
  insertFoodLog.run(5, 'Whey Protein Scoop', 1, '30g scoop', 120, 24, today, 'Snack');

  insertFoodLog.run(4, 'Whole Eggs', 2, '2 large', 288, 25.2, yesterday, 'Breakfast');
  insertFoodLog.run(6, 'Atlantic Salmon Fillet', 1, '150g cooked', 310, 34, yesterday, 'Dinner');

  // Seed fitness goals
  const insertGoal = db.prepare(
    'INSERT INTO fitness_goals (title, goal_type, target_value, current_value, unit, target_date, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );
  insertGoal.run('Complete 20 Workouts This Month', 'Consistency', 20, 14, 'workouts', daysAgoDate(-18), 'pending', 'Stay on 5-day weekly cadence');
  insertGoal.run('Barbell Bench Press 80 kg', 'Performance', 80, 70, 'kg', daysAgoDate(-30), 'pending', 'Gradual 2.5 kg progression');
  insertGoal.run('Barbell Back Squat 100 kg', 'Performance', 100, 90, 'kg', daysAgoDate(-25), 'pending', 'Focus on bracing and depth');
  insertGoal.run('Reach 7-Day Consistency Streak', 'Consistency', 7, 7, 'days', daysAgoDate(2), 'completed', 'Achieved last month');

  // Seed fitness profile & body measurements
  const weight = 74.5;
  const height = 176;
  const bmi = calculateBmi(weight, height);
  db.prepare(
    'INSERT INTO fitness_profiles (full_name, weight_kg, height_cm, age, fitness_goal, daily_calorie_target, daily_protein_target, weekly_workout_target, bmi) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  ).run('Alex Morgan', weight, height, 24, 'Muscle development', 2450, 145, 5, bmi);

  const insertMeasure = db.prepare(
    'INSERT INTO body_measurements (measurement_date, weight_kg, body_fat_pct, chest_cm, waist_cm, arms_cm, thighs_cm, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );
  insertMeasure.run(daysAgoDate(21), 75.4, 16.5, 99, 81.5, 34.5, 56, 'Starting baseline check-in');
  insertMeasure.run(daysAgoDate(7), 74.8, 16.0, 99.5, 80.5, 35.0, 56.5, 'Waist trending down cleanly');
  insertMeasure.run(today, 74.5, 15.8, 100, 80.0, 35.2, 56.8, 'Steady lean progression');
}
