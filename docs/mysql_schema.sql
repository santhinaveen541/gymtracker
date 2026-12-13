-- Normalized MySQL Schema for gymtracker (No Authentication / User Tables)

CREATE DATABASE IF NOT EXISTS gymtracker;
USE gymtracker;

CREATE TABLE exercises (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL UNIQUE,
  muscle_group ENUM('Chest','Back','Shoulders','Arms','Legs','Core','Cardio') NOT NULL,
  difficulty ENUM('Beginner','Intermediate','Advanced') NOT NULL DEFAULT 'Beginner',
  equipment VARCHAR(100) NOT NULL DEFAULT 'Bodyweight',
  instructions TEXT NOT NULL,
  is_custom TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE workout_sessions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  category ENUM('Chest','Back','Shoulders','Arms','Legs','Core','Cardio') NOT NULL,
  workout_date DATE NOT NULL,
  duration_minutes INT NOT NULL DEFAULT 45,
  notes TEXT,
  status ENUM('planned','completed') NOT NULL DEFAULT 'completed',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE workout_exercises (
  id INT AUTO_INCREMENT PRIMARY KEY,
  session_id INT NOT NULL,
  exercise_name VARCHAR(150) NOT NULL,
  category ENUM('Chest','Back','Shoulders','Arms','Legs','Core','Cardio') NOT NULL,
  sets INT NOT NULL DEFAULT 3,
  reps INT NOT NULL DEFAULT 10,
  rest_seconds INT NOT NULL DEFAULT 60,
  weight_kg DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  notes TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_workout_exercises_session
    FOREIGN KEY (session_id) REFERENCES workout_sessions(id) ON DELETE CASCADE
);

CREATE TABLE workout_plans (
  id INT AUTO_INCREMENT PRIMARY KEY,
  day_of_week TINYINT NOT NULL UNIQUE,
  category VARCHAR(40) NOT NULL,
  workout_title VARCHAR(180) NOT NULL,
  target_duration INT NOT NULL DEFAULT 45,
  is_rest_day TINYINT(1) NOT NULL DEFAULT 0,
  notes TEXT,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE daily_activity (
  id INT AUTO_INCREMENT PRIMARY KEY,
  activity_date DATE NOT NULL UNIQUE,
  completed TINYINT(1) NOT NULL DEFAULT 1,
  plan_id INT NULL,
  workout_summary VARCHAR(200) NOT NULL,
  duration_minutes INT NOT NULL DEFAULT 0,
  calories_burned INT NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_daily_activity_plan
    FOREIGN KEY (plan_id) REFERENCES workout_plans(id) ON DELETE SET NULL
);

CREATE TABLE food_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL UNIQUE,
  serving_size VARCHAR(80) NOT NULL,
  calories DECIMAL(7,2) NOT NULL,
  protein_g DECIMAL(6,2) NOT NULL,
  carbs_g DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  fats_g DECIMAL(6,2) NOT NULL DEFAULT 0.00,
  is_custom TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE food_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  food_item_id INT NULL,
  food_name VARCHAR(150) NOT NULL,
  quantity DECIMAL(6,2) NOT NULL DEFAULT 1.00,
  unit VARCHAR(80) NOT NULL DEFAULT 'serving',
  calories DECIMAL(7,2) NOT NULL,
  protein_g DECIMAL(6,2) NOT NULL,
  log_date DATE NOT NULL,
  meal_type ENUM('Breakfast','Lunch','Dinner','Snack') NOT NULL DEFAULT 'Lunch',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_food_logs_item
    FOREIGN KEY (food_item_id) REFERENCES food_items(id) ON DELETE SET NULL
);

CREATE TABLE fitness_goals (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  goal_type ENUM('Consistency','Performance','Body','Nutrition') NOT NULL,
  target_value DECIMAL(8,2) NOT NULL,
  current_value DECIMAL(8,2) NOT NULL DEFAULT 0.00,
  unit VARCHAR(40) NOT NULL,
  target_date DATE NOT NULL,
  status ENUM('pending','completed') NOT NULL DEFAULT 'pending',
  notes TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE fitness_profiles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL DEFAULT 'Alex Morgan',
  weight_kg DECIMAL(5,2) NOT NULL,
  height_cm DECIMAL(5,2) NOT NULL,
  age INT NOT NULL DEFAULT 24,
  fitness_goal ENUM('General fitness','Strength development','Endurance','Muscle development') NOT NULL,
  daily_calorie_target INT NOT NULL DEFAULT 2400,
  daily_protein_target INT NOT NULL DEFAULT 145,
  weekly_workout_target INT NOT NULL DEFAULT 5,
  bmi DECIMAL(4,1) NOT NULL,
  recorded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE body_measurements (
  id INT AUTO_INCREMENT PRIMARY KEY,
  measurement_date DATE NOT NULL,
  weight_kg DECIMAL(5,2) NOT NULL,
  body_fat_pct DECIMAL(4,1) NULL,
  chest_cm DECIMAL(5,1) NULL,
  waist_cm DECIMAL(5,1) NULL,
  arms_cm DECIMAL(5,1) NULL,
  thighs_cm DECIMAL(5,1) NULL,
  notes TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE workout_performance (
  id INT AUTO_INCREMENT PRIMARY KEY,
  exercise_name VARCHAR(150) NOT NULL,
  category ENUM('Chest','Back','Shoulders','Arms','Legs','Core','Cardio') NOT NULL,
  weight_kg DECIMAL(6,2) NOT NULL,
  sets INT NOT NULL,
  reps INT NOT NULL,
  volume_kg DECIMAL(10,2) NOT NULL,
  estimated_1rm DECIMAL(6,2) NOT NULL,
  performance_date DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
