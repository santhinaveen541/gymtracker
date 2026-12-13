# Module Documentation & REST API Reference

## 1. Module Documentation

1. **Module 1 — Workout Management (`WorkoutsModule.tsx`)**: Multi-exercise session builder supporting all 7 categories (`Chest`, `Back`, `Shoulders`, `Arms`, `Legs`, `Core`, `Cardio`), auto-suggested exercise names from the library, edit/delete actions, and live search/category filtering. Logging a completed workout automatically updates `daily_activity` and records weighted lifts into `workout_performance`.
2. **Module 2 — Workout Timer (`TimerModule.tsx`)**: Three-mode timer (`Rest Timer`, `Custom Countdown`, `Stopwatch`) with preset rest buttons (`30s`–`3 min`), pause/resume/reset controls, visual alert banner, and Web Audio API completion chime.
3. **Module 3 — Daily Activity Tracker (`DailyActivityModule.tsx`)**: Interactive monthly calendar highlighting active training days, consecutive streak calculator, one-click completion of today's planned workout, and daily activity history table.
4. **Module 4 — Food & Protein Tracker (`FoodTrackerModule.tsx`)**: Date-filtered daily food logs, automatic macro scaling from serving quantity, reusable food database dropdown, custom food item creation, and daily calorie/protein progress bars.
5. **Module 5 — Workout Pattern Analysis (`PatternAnalysisModule.tsx`)**: Computes weekly frequency, average duration, most/least trained muscle groups, training gaps longer than 3 days, and renders Chart.js bar/line visualizations.
6. **Module 6 — Goals & Progress Tracker (`GoalsModule.tsx`)**: Tracks consistency, performance, nutrition, and body goals with quick progress increments (`+1`), completion toggles, and optional body measurements history.
7. **Module 7 — Next Workout Planner (`PlannerModule.tsx`)**: Recovery-aware planner (`suggestNextWorkout`) that recommends a rest day after 3+ consecutive training days, avoids muscle groups trained within 48 hours, and provides an editable 7-day weekly split.
8. **Module 8 — Fitness Profile & Recommendations (`ProfileModule.tsx`)**: Calculates optional BMI reference (`calculateBmi`), saves timestamped profile snapshots, and displays safe, non-medical exercise and nutrition guidance tailored to the chosen fitness goal.
9. **Module 9 — Exercise Library (`ExerciseLibraryModule.tsx`)**: Searchable library of exercises categorized by muscle group and difficulty (`Beginner`, `Intermediate`, `Advanced`) with form instructions and custom exercise creation.
10. **Module 10 — Workout Performance Tracker (`PerformanceModule.tsx`)**: Logs exercise sets/reps/weights, computes training volume and estimated 1RM, compares current vs. previous performance, lists Personal Records (PRs), and plots progression curves.
11. **Module 11 — Reports & Dashboard Analytics (`ReportsModule.tsx`)**: Summarizes monthly workouts, duration, average daily protein/calories, goal completion, Chart.js analytics, and provides a print-ready monthly fitness report (`window.print()`).

## 2. API Documentation

Base URL: `/api`

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Health check (`{ ok: true }`) |
| `GET` | `/api/workouts` | List all workout sessions with nested `exercises` |
| `POST` | `/api/workouts` | Create a workout session + exercises (updates daily activity & performance) |
| `PUT` | `/api/workouts/:id` | Update an existing workout session and its exercises |
| `DELETE` | `/api/workouts/:id` | Delete a workout session (cascades exercises) |
| `GET` | `/api/plans` | Fetch the 7-day weekly workout schedule |
| `PUT` | `/api/plans/:dayOfWeek` | Update schedule for day `0` (Sun) through `6` (Sat) |
| `GET` | `/api/activity` | Fetch all daily activity logs |
| `POST` | `/api/activity` | Create or update daily activity for a date |
| `DELETE` | `/api/activity/:id` | Delete a daily activity log |
| `GET` | `/api/foods/items` | List reusable food database items |
| `POST` | `/api/foods/items` | Add a custom food item to the reusable catalog |
| `GET` | `/api/foods/logs` | List all food logs |
| `POST` | `/api/foods/logs` | Log a food entry for a specific date and meal type |
| `DELETE` | `/api/foods/logs/:id` | Delete a food log entry |
| `GET` | `/api/goals` | List all fitness goals |
| `POST` | `/api/goals` | Create a fitness goal |
| `PUT` | `/api/goals/:id` | Update goal progress or status |
| `DELETE` | `/api/goals/:id` | Delete a fitness goal |
| `GET` | `/api/measurements` | List body measurement records |
| `POST` | `/api/measurements` | Add a body measurement check-in |
| `DELETE` | `/api/measurements/:id` | Delete a body measurement entry |
| `GET` | `/api/profile` | Get latest fitness profile and full history |
| `POST` | `/api/profile` | Save a new fitness profile snapshot and compute BMI |
| `GET` | `/api/exercises` | List all exercises in library |
| `POST` | `/api/exercises` | Add a custom exercise |
| `GET` | `/api/performance` | List performance records ordered chronologically |
| `POST` | `/api/performance` | Log performance record (computes volume & estimated 1RM) |
| `DELETE` | `/api/performance/:id` | Delete a performance record |
