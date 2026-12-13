# Requirements, System Architecture & Database Design

## 1. Functional Requirements

1. **Workout Management (Module 1)**: Create, view, edit, search, filter, and delete workouts across 7 categories (`Chest`, `Back`, `Shoulders`, `Arms`, `Legs`, `Core`, `Cardio`) with multiple exercises, sets, reps, rest seconds, weight, date, and notes.
2. **Workout Timer (Module 2)**: Operate rest presets (30s–180s), custom countdowns, and a stopwatch with start, pause, resume, reset, and audio/visual completion alerts.
3. **Daily Activity Tracker (Module 3)**: Record daily activity, mark planned workouts complete, view an interactive monthly workout calendar, and track active streaks.
4. **Food & Protein Tracker (Module 4)**: Log meals against a reusable food database, add custom food items, and compute daily calorie and protein totals.
5. **Workout Pattern Analysis (Module 5)**: Analyze muscle-group distribution, weekly frequency, sets/reps/duration trends, and training gaps longer than 3 days.
6. **Goals & Progress Tracker (Module 6)**: Create, update, complete, and delete personal fitness goals; log optional body measurements (weight, body fat %, chest, waist, arms, thighs).
7. **Next Workout Planner (Module 7)**: Suggest the next workout or active recovery day based on consecutive training days and 48-hour muscle recovery windows; edit the 7-day weekly schedule.
8. **Fitness Profile & Recommendations (Module 8)**: Store weight, height, age, targets, optional BMI reference, profile history, and safe non-medical recommendations for 4 fitness goals.
9. **Exercise Library (Module 9)**: Search and filter exercises by muscle group and difficulty (`Beginner`, `Intermediate`, `Advanced`), read form instructions, and add custom exercises.
10. **Workout Performance Tracker (Module 10)**: Record lift performance, compute volume and estimated 1RM, compare previous vs. current lifts, highlight personal records (PRs), and plot progression charts.
11. **Reports & Dashboard Analytics (Module 11)**: View monthly workout totals, duration, nutrition averages, weekly activity charts, and print a monthly fitness report.

## 2. Non-Functional Requirements

- **Usability & Accessibility**: Semantic HTML controls, keyboard navigation, high-contrast dark theme, and responsive layout across desktop (`1440px`), tablet, and mobile (`390px`).
- **Reliability & Persistence**: Relational integrity via foreign keys (`PRAGMA foreign_keys = ON`) and persistent storage on disk so data survives page reloads and server restarts.
- **Performance**: Fast initial load with parallel API fetching and sub-50ms SQLite queries.
- **Maintainability**: Strict separation between pure calculation functions (`src/utils/fitnessMath.ts`), REST API routes (`server.ts`), database schema (`src/server/db.ts`), and modular UI components.

## 3. System Architecture

```text
+-------------------------------------------------------------------+
|                        Browser Client (React 19)                  |
|  App.tsx -> 11 Modular Components + ChartCanvas (Chart.js)        |
|  Pure Calculations: src/utils/fitnessMath.ts                      |
+---------------------------------+---------------------------------+
                                  | HTTP / JSON (/api/*)
                                  v
+-------------------------------------------------------------------+
|                      Express Server (server.ts)                   |
|  - REST API Endpoints (Validation, Error Handling, CRUD)          |
|  - Vite Middleware (Dev) / Static Assets (Production)             |
+---------------------------------+---------------------------------+
                                  | SQL Queries (DatabaseSync)
                                  v
+-------------------------------------------------------------------+
|               Relational SQL Database (gymtracker.db)             |
|  11 Normalized Tables (Zero Auth/User Tables)                     |
+-------------------------------------------------------------------+
```

## 4. Database Design & ER Diagram

All 11 normalized tables (no login or user authentication tables):

```text
[workout_sessions] 1 ----< * [workout_exercises]
       (id PK)                   (session_id FK -> workout_sessions.id CASCADE)

[workout_plans] 1 ----< * [daily_activity]
    (id PK)                   (plan_id FK -> workout_plans.id SET NULL)

[food_items] 1 ----< * [food_logs]
   (id PK)                 (food_item_id FK -> food_items.id SET NULL)

Standalone Normalized Tables:
- [exercises] (id PK, name UNIQUE, muscle_group, difficulty, equipment, instructions, is_custom)
- [fitness_goals] (id PK, title, goal_type, target_value, current_value, unit, target_date, status)
- [fitness_profiles] (id PK, full_name, weight_kg, height_cm, age, fitness_goal, targets, bmi)
- [body_measurements] (id PK, measurement_date, weight_kg, body_fat_pct, circumferences)
- [workout_performance] (id PK, exercise_name, category, weight_kg, sets, reps, volume_kg, estimated_1rm)
```

## 5. Data Flow Diagram (DFD Level 0 & 1)

```text
User ---> [1.0 Workout & Activity Input] ---> (workout_sessions, workout_exercises, daily_activity)
User ---> [2.0 Nutrition Logging]         ---> (food_items, food_logs)
User ---> [3.0 Goals & Profile Updates]   ---> (fitness_goals, fitness_profiles, body_measurements)
User ---> [4.0 Performance Tracking]      ---> (workout_performance)
(All Tables) ---> [5.0 Analytics, Planner & Report Engine] ---> Dashboard Charts, Suggestions, Print Report
```

## 6. Use Case Diagram

```text
              +----------------------------------------+
              |              gymtracker                |
              |                                        |
  Athlete --->|  ( Log / Edit / Delete Workouts )      |
     |        |  ( Run Rest Timer / Stopwatch )        |
     |        |  ( Track Daily Activity & Streak )     |
     |        |  ( Log Food & Daily Protein )          |
     |        |  ( View Pattern Analysis & PRs )       |
     |        |  ( Manage Goals & Body Measurements )  |
     |        |  ( Plan Weekly Schedule & Recovery )   |
     |        |  ( Update Profile & BMI Reference )    |
     |        |  ( Browse / Add Exercises )            |
     +------->|  ( Print Monthly Fitness Report )      |
              +----------------------------------------+
```
