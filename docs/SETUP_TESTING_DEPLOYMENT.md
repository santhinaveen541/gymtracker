# Setup, Testing, Deployment, User Manual & Viva Guide

## 1. Installation & Configuration Guide

### Prerequisites
- Node.js v22+ (includes built-in `node:sqlite`)
- npm

### Installation Steps
```bash
npm install
cp .env.example .env
npm run dev
```

The server listens on `http://localhost:3000` and automatically initializes `gymtracker.db` with the 11 normalized tables and sample exercise, food, workout, goal, and profile records on first startup.

### Production Build & Start
```bash
npm run build
NODE_ENV=production npm start
```

## 2. Testing Documentation

### Unit Tests (`node:test`)
Pure mathematical calculations, streak tracking, pattern analysis, safe recommendations, and recovery-aware planning are covered in `src/utils/fitnessMath.test.ts`:
```bash
npx --yes tsx --test src/utils/fitnessMath.test.ts
```

### Type Checking & Build Verification
```bash
npm run lint
npm run build
```

### End-to-End Test Cases Verified
1. **Direct Access**: Opening `/` loads the dashboard immediately without any login or registration prompt.
2. **Workout CRUD Persistence**: Adding, editing, and deleting workouts updates the database and persists across page refreshes.
3. **Timer Controls**: Rest presets, custom countdowns, stopwatch, pause/resume/reset, and end-of-timer visual notification all function accurately.
4. **Daily Activity & Calendar**: Marking today's planned workout complete updates the calendar grid, active streak, and history table.
5. **Nutrition Totals**: Adding a food log or custom food item immediately recalculates daily protein and calorie totals.
6. **Profile & BMI**: Saving weight/height updates the optional BMI reference, appends a profile history entry, and updates goal-specific guidance.

## 3. Deployment Guide

- **Render / Node Web Service**:
  - Build command: `npm install && npm run build`
  - Start command: `npm start`
  - Port: `3000` (reads `process.env.PORT` automatically)
- **MySQL Reference Schema**: If deploying to an external MySQL database server, run `docs/mysql_schema.sql` to create the equivalent 11 normalized MySQL tables.

## 4. User Manual

1. **Dashboard**: View your total workouts, active streak, daily protein, active goals, today's planned workout, quick rest timer, weekly chart, and recent history on one screen.
2. **Workouts**: Select a category, add one or more exercises with sets/reps/rest/weight, and save. Use Edit or Delete on any past session.
3. **Timer**: Choose Rest Timer, Custom Countdown, or Stopwatch. Toggle sound alerts on or off as needed.
4. **Daily Activity**: Click **Mark Planned Workout Complete** or enter any date's summary to maintain your workout calendar.
5. **Food & Protein**: Pick an item from the Saved Food Database (or add a new custom food) and log servings for Breakfast, Lunch, Dinner, or Snack.
6. **Next Planner**: Review your recovery-aware recommendation and click **Edit Day** to customize your 7-day training split.
7. **Reports**: Choose any month and click **Print Monthly Report** to print or save a PDF summary.

## 5. Viva Questions and Answers

1. **Q: Why does gymtracker omit login and registration?**
   **A:** It is built as a frictionless personal single-user fitness workspace so users can start logging workouts and nutrition immediately without authentication overhead.
2. **Q: How is data persisted across browser refreshes?**
   **A:** Every action sends a REST API request (`POST`, `PUT`, `DELETE`) to the Express backend, which commits records to the relational SQLite database (`gymtracker.db`) on disk.
3. **Q: How are the 11 database tables normalized?**
   **A:** Repeating child items—such as exercises inside a session (`workout_exercises`), food entries referencing catalog items (`food_logs` → `food_items`), and daily activity linked to weekly plans (`daily_activity` → `workout_plans`)—are separated into foreign-key-linked tables to eliminate duplication.
4. **Q: How does the Next Workout Planner avoid overtraining?**
   **A:** It inspects recent workout dates and muscle groups: after 3 or more consecutive training days it recommends an Active Recovery/Rest Day, and otherwise avoids muscle groups trained within the past 48 hours.
5. **Q: How is Estimated 1-Rep Max (1RM) calculated?**
   **A:** Using the Epley formula: `weight * (1 + reps / 30)` for multiple repetitions, returning `weight` directly when `reps === 1`.
6. **Q: Are the fitness and nutrition recommendations medical advice?**
   **A:** No. All recommendations are safe, general, non-medical wellness principles accompanied by an explicit disclaimer.
7. **Q: How do charts update when new data is logged?**
   **A:** React re-fetches updated records from the REST API after mutations and passes reactive dataset arrays into the `ChartCanvas` (`Chart.js`) component.
8. **Q: How does the printable monthly report work?**
   **A:** A dedicated `@media print` stylesheet hides navigation chrome (`no-print`) and reformats summary cards and tables for clean paper or PDF output when `window.print()` is triggered.
