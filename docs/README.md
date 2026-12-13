# gymtracker — Personal Gym & Fitness Tracker

## 1. Project Overview

**gymtracker** is a responsive, full-stack Personal Gym and Fitness Tracker web application designed to help individuals organize their daily workouts, time rest intervals, track exercise performance and personal records, log daily nutrition and protein intake, analyze training patterns, manage personal fitness goals, and generate printable monthly fitness reports.

The application provides immediate, login-free access so a single user can launch the workspace and start logging data right away, with every change persisted in a relational SQL database on the backend.

## 2. Abstract

Consistent physical training and balanced nutrition require structured tracking, yet many fitness applications bury core workflows behind mandatory account registration, paywalls, or fragmented spreadsheets. **gymtracker** consolidates 11 integrated fitness management modules—spanning workout logging, timers, daily activity calendars, nutrition tracking, pattern analysis, goal management, recovery-aware next-workout planning, fitness profile recommendations, an exercise library, performance/PR tracking, and printable reporting—inside one cohesive dark-themed web application. By persisting all records in a normalized relational database (`exercises`, `workout_sessions`, `workout_exercises`, `workout_plans`, `daily_activity`, `food_items`, `food_logs`, `fitness_goals`, `fitness_profiles`, `body_measurements`, and `workout_performance`), the system delivers real-time analytics and reliable history across browser refreshes and sessions.

## 3. Problem Statement

Individuals beginning or maintaining a strength and conditioning routine often struggle with:

- Disconnected tools (separate apps for timers, workout notes, food calories, and progression logs).
- Mandatory sign-up walls or subscriptions before trying basic logging features.
- Lack of recovery awareness when planning consecutive training days, increasing fatigue or muscle-group imbalance.
- Difficulty spotting long-term progress trends, personal records, or training gaps without manual spreadsheet formulas.

**gymtracker** solves these problems with a zero-login, database-backed personal training workspace that surfaces actionable metrics and safe, non-medical guidance from actual logged records.

## 4. Objectives and Scope

### Objectives
1. Provide instant access to a complete 11-module gym and fitness dashboard with no authentication barriers.
2. Persist all workouts, exercises, nutrition logs, goals, body measurements, and performance records in a normalized relational database.
3. Compute real statistics, Chart.js visualizations, active streaks, estimated 1-rep maxes (1RM), and recovery-aware workout suggestions from live database records.
4. Deliver a responsive layout usable across desktop, tablet, and mobile screens.
5. Maintain clean, modular, beginner-friendly TypeScript/React/Express code with automated unit tests.

### Scope
- Single-user personal fitness workspace with no login/registration system.
- Safe, realistic, general fitness and nutrition guidance (explicitly non-medical and non-diagnostic).
- Full CRUD workflows for workouts, daily activities, food items/logs, goals, body measurements, weekly plans, exercise library, and performance logs.
- Printable monthly fitness summary report via browser print styling.

## 5. Folder Structure

```text
gymtracker/
├── docs/
│   ├── README.md
│   ├── REQUIREMENTS_AND_ARCHITECTURE.md
│   ├── MODULES_AND_API.md
│   ├── SETUP_TESTING_DEPLOYMENT.md
│   └── mysql_schema.sql
├── src/
│   ├── assets/images/           # Generated UI banner & athlete avatar
│   ├── components/
│   │   ├── ChartCanvas.tsx      # Reusable Chart.js canvas wrapper
│   │   ├── DashboardOverview.tsx
│   │   ├── WorkoutsModule.tsx   # Module 1
│   │   ├── TimerModule.tsx      # Module 2
│   │   ├── DailyActivityModule.tsx # Module 3
│   │   ├── FoodTrackerModule.tsx   # Module 4
│   │   ├── PatternAnalysisModule.tsx # Module 5
│   │   ├── GoalsModule.tsx      # Module 6
│   │   ├── PlannerModule.tsx    # Module 7
│   │   ├── ProfileModule.tsx    # Module 8
│   │   ├── ExerciseLibraryModule.tsx # Module 9
│   │   ├── PerformanceModule.tsx # Module 10
│   │   └── ReportsModule.tsx    # Module 11
│   ├── server/
│   │   └── db.ts                # Normalized 11-table SQLite DB & seed data
│   ├── types/
│   │   └── gym.ts               # Shared TypeScript interfaces
│   ├── utils/
│   │   ├── api.ts               # Typed REST API client
│   │   ├── fitnessMath.ts       # Pure math, streak, planner & analysis logic
│   │   └── fitnessMath.test.ts  # Node test suite
│   ├── App.tsx                  # Workspace shell & navigation
│   ├── index.css                # Tailwind v4 & print CSS
│   └── main.tsx                 # React entry point
├── server.ts                    # Express API + Vite dev/static server
├── index.html
├── metadata.json
├── package.json
└── tsconfig.json
```

## 6. Project Limitations

- **Single-Profile Local Workspace**: Because login and user authentication are intentionally omitted, all data belongs to the active personal workspace.
- **General Wellness Guidance Only**: Recommendations and BMI reference numbers are informational and do not replace medical advice or personalized clinical nutrition plans.
- **Browser Sound Notification**: Timer completion audio uses the browser Web Audio API, which requires prior user interaction (clicking Start) under standard browser autoplay policies.

## 7. Future Enhancements

- Export and import full workout/nutrition backups as CSV or JSON files.
- Dark/light theme toggle while preserving print-report readability.
- Superset grouping and RPE (Rate of Perceived Exertion) tracking per set.
- Optional wearable step-count or heart-rate import.
