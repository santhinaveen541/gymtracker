import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { db, initDatabase } from './src/server/db.ts';
import { calculateBmi, calculateOneRepMax } from './src/utils/fitnessMath.ts';
import { WORKOUT_CATEGORIES } from './src/types/gym.ts';

initDatabase();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));

// Helper to map workout sessions with nested exercises
function getSessionsWithExercises() {
  const sessions = db
    .prepare('SELECT * FROM workout_sessions ORDER BY workout_date DESC, id DESC')
    .all() as (Record<string, unknown> & { id: number })[];
  const exercises = db
    .prepare('SELECT * FROM workout_exercises ORDER BY id ASC')
    .all() as Record<string, unknown>[];

  const exMap = new Map<number, Record<string, unknown>[]>();
  for (const ex of exercises) {
    const sid = Number(ex.session_id);
    if (!exMap.has(sid)) exMap.set(sid, []);
    exMap.get(sid)!.push(ex);
  }

  return sessions.map((s) => ({
    ...s,
    exercises: exMap.get(Number(s.id)) ?? [],
  }));
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// ==================== MODULE 1: WORKOUTS ====================
app.get('/api/workouts', (_req, res) => {
  try {
    res.json({ workouts: getSessionsWithExercises() });
  } catch (error) {
    console.error('Error fetching workouts:', error);
    res.status(500).json({ error: 'Failed to load workouts.' });
  }
});

app.post('/api/workouts', (req, res) => {
  try {
    const { title, category, workout_date, duration_minutes, notes, status, exercises } = req.body;
    if (!category || !WORKOUT_CATEGORIES.includes(category)) {
      res.status(400).json({ error: 'Please select a valid workout category.' });
      return;
    }
    if (!workout_date || typeof workout_date !== 'string') {
      res.status(400).json({ error: 'Workout date is required.' });
      return;
    }
    if (!Array.isArray(exercises) || exercises.length === 0) {
      res.status(400).json({ error: 'Add at least one exercise to the workout.' });
      return;
    }

    for (const ex of exercises) {
      if (!ex.exercise_name || !String(ex.exercise_name).trim()) {
        res.status(400).json({ error: 'Each exercise must have a name.' });
        return;
      }
      if (Number(ex.sets) < 1 || Number(ex.reps) < 1) {
        res.status(400).json({ error: 'Sets and repetitions must be at least 1.' });
        return;
      }
    }

    const sessionTitle = String(title || `${category} Session`).trim();
    const duration = Math.max(5, Number(duration_minutes) || 45);
    const sessionStatus = status === 'planned' ? 'planned' : 'completed';

    const result = db
      .prepare(
        'INSERT INTO workout_sessions (title, category, workout_date, duration_minutes, notes, status) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .run(sessionTitle, category, workout_date, duration, String(notes || '').trim(), sessionStatus);

    const sessionId = Number(result.lastInsertRowid);
    const insertEx = db.prepare(
      'INSERT INTO workout_exercises (session_id, exercise_name, category, sets, reps, rest_seconds, weight_kg, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    const insertPerf = db.prepare(
      'INSERT INTO workout_performance (exercise_name, category, weight_kg, sets, reps, volume_kg, estimated_1rm, performance_date, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );

    for (const ex of exercises) {
      const exName = String(ex.exercise_name).trim();
      const exCat = WORKOUT_CATEGORIES.includes(ex.category) ? ex.category : category;
      const sets = Math.max(1, Math.round(Number(ex.sets)));
      const reps = Math.max(1, Math.round(Number(ex.reps)));
      const rest = Math.max(0, Math.round(Number(ex.rest_seconds) || 60));
      const weight = Math.max(0, Number(ex.weight_kg) || 0);
      insertEx.run(sessionId, exName, exCat, sets, reps, rest, weight, String(ex.notes || '').trim());

      if (sessionStatus === 'completed' && weight > 0) {
        const vol = Math.round(sets * reps * weight);
        const est1rm = calculateOneRepMax(weight, reps);
        insertPerf.run(exName, exCat, weight, sets, reps, vol, est1rm, workout_date, `Logged via ${sessionTitle}`);
      }
    }

    if (sessionStatus === 'completed') {
      db.prepare(
        `INSERT INTO daily_activity (activity_date, completed, workout_summary, duration_minutes, calories_burned, notes)
         VALUES (?, 1, ?, ?, ?, ?)
         ON CONFLICT(activity_date) DO UPDATE SET
           completed = 1,
           workout_summary = excluded.workout_summary,
           duration_minutes = daily_activity.duration_minutes + excluded.duration_minutes,
           calories_burned = daily_activity.calories_burned + excluded.calories_burned`
      ).run(workout_date, sessionTitle, duration, Math.round(duration * 6.5), String(notes || '').trim());
    }

    const created = getSessionsWithExercises().find((s) => Number(s.id) === sessionId);
    res.status(201).json({ workout: created });
  } catch (error) {
    console.error('Error creating workout:', error);
    res.status(500).json({ error: 'Failed to save workout.' });
  }
});

app.put('/api/workouts/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT id FROM workout_sessions WHERE id = ?').get(id);
    if (!existing) {
      res.status(404).json({ error: 'Workout not found.' });
      return;
    }

    const { title, category, workout_date, duration_minutes, notes, status, exercises } = req.body;
    if (!category || !WORKOUT_CATEGORIES.includes(category)) {
      res.status(400).json({ error: 'Invalid workout category.' });
      return;
    }
    if (!workout_date) {
      res.status(400).json({ error: 'Workout date is required.' });
      return;
    }
    if (!Array.isArray(exercises) || exercises.length === 0) {
      res.status(400).json({ error: 'At least one exercise is required.' });
      return;
    }

    const sessionTitle = String(title || `${category} Session`).trim();
    const duration = Math.max(5, Number(duration_minutes) || 45);
    const sessionStatus = status === 'planned' ? 'planned' : 'completed';

    db.prepare(
      'UPDATE workout_sessions SET title = ?, category = ?, workout_date = ?, duration_minutes = ?, notes = ?, status = ? WHERE id = ?'
    ).run(sessionTitle, category, workout_date, duration, String(notes || '').trim(), sessionStatus, id);

    db.prepare('DELETE FROM workout_exercises WHERE session_id = ?').run(id);
    const insertEx = db.prepare(
      'INSERT INTO workout_exercises (session_id, exercise_name, category, sets, reps, rest_seconds, weight_kg, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );

    for (const ex of exercises) {
      insertEx.run(
        id,
        String(ex.exercise_name).trim(),
        WORKOUT_CATEGORIES.includes(ex.category) ? ex.category : category,
        Math.max(1, Math.round(Number(ex.sets))),
        Math.max(1, Math.round(Number(ex.reps))),
        Math.max(0, Math.round(Number(ex.rest_seconds) || 60)),
        Math.max(0, Number(ex.weight_kg) || 0),
        String(ex.notes || '').trim()
      );
    }

    const updated = getSessionsWithExercises().find((s) => Number(s.id) === id);
    res.json({ workout: updated });
  } catch (error) {
    console.error('Error updating workout:', error);
    res.status(500).json({ error: 'Failed to update workout.' });
  }
});

app.delete('/api/workouts/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const info = db.prepare('DELETE FROM workout_sessions WHERE id = ?').run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Workout not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    console.error('Error deleting workout:', error);
    res.status(500).json({ error: 'Failed to delete workout.' });
  }
});

// ==================== MODULE 3 & 7: PLANS & DAILY ACTIVITY ====================
app.get('/api/plans', (_req, res) => {
  try {
    const plans = db.prepare('SELECT * FROM workout_plans ORDER BY day_of_week ASC').all();
    res.json({ plans });
  } catch (error) {
    console.error('Error fetching plans:', error);
    res.status(500).json({ error: 'Failed to fetch workout plans.' });
  }
});

app.put('/api/plans/:dayOfWeek', (req, res) => {
  try {
    const dow = Number(req.params.dayOfWeek);
    if (Number.isNaN(dow) || dow < 0 || dow > 6) {
      res.status(400).json({ error: 'Invalid day of week.' });
      return;
    }
    const { category, workout_title, target_duration, is_rest_day, notes } = req.body;
    const isRest = is_rest_day ? 1 : 0;
    const finalCat = isRest ? 'Rest' : category || 'Chest';
    const finalTitle = String(workout_title || (isRest ? 'Rest & Recovery' : `${finalCat} Workout`)).trim();

    db.prepare(
      `INSERT INTO workout_plans (day_of_week, category, workout_title, target_duration, is_rest_day, notes, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
       ON CONFLICT(day_of_week) DO UPDATE SET
         category = excluded.category,
         workout_title = excluded.workout_title,
         target_duration = excluded.target_duration,
         is_rest_day = excluded.is_rest_day,
         notes = excluded.notes,
         updated_at = datetime('now')`
    ).run(dow, finalCat, finalTitle, Math.max(10, Number(target_duration) || 45), isRest, String(notes || '').trim());

    const plan = db.prepare('SELECT * FROM workout_plans WHERE day_of_week = ?').get(dow);
    res.json({ plan });
  } catch (error) {
    console.error('Error updating plan:', error);
    res.status(500).json({ error: 'Failed to update weekly plan.' });
  }
});

app.get('/api/activity', (_req, res) => {
  try {
    const activities = db.prepare('SELECT * FROM daily_activity ORDER BY activity_date DESC').all();
    res.json({ activities });
  } catch (error) {
    console.error('Error fetching daily activity:', error);
    res.status(500).json({ error: 'Failed to fetch daily activity.' });
  }
});

app.post('/api/activity', (req, res) => {
  try {
    const { activity_date, completed, plan_id, workout_summary, duration_minutes, calories_burned, notes } = req.body;
    if (!activity_date) {
      res.status(400).json({ error: 'Activity date is required.' });
      return;
    }
    const comp = completed === 0 || completed === false ? 0 : 1;
    const dur = Math.max(0, Number(duration_minutes) || 0);
    const cal = Math.max(0, Number(calories_burned) || Math.round(dur * 6.5));

    db.prepare(
      `INSERT INTO daily_activity (activity_date, completed, plan_id, workout_summary, duration_minutes, calories_burned, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(activity_date) DO UPDATE SET
         completed = excluded.completed,
         plan_id = excluded.plan_id,
         workout_summary = excluded.workout_summary,
         duration_minutes = excluded.duration_minutes,
         calories_burned = excluded.calories_burned,
         notes = excluded.notes`
    ).run(activity_date, comp, plan_id ?? null, String(workout_summary || 'Daily Training').trim(), dur, cal, String(notes || '').trim());

    const row = db.prepare('SELECT * FROM daily_activity WHERE activity_date = ?').get(activity_date);
    res.status(201).json({ activity: row });
  } catch (error) {
    console.error('Error saving daily activity:', error);
    res.status(500).json({ error: 'Failed to save daily activity.' });
  }
});

app.delete('/api/activity/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const info = db.prepare('DELETE FROM daily_activity WHERE id = ?').run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Activity entry not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    console.error('Error deleting activity:', error);
    res.status(500).json({ error: 'Failed to delete activity entry.' });
  }
});

// ==================== MODULE 4: FOOD & PROTEIN ====================
app.get('/api/foods/items', (_req, res) => {
  try {
    const items = db.prepare('SELECT * FROM food_items ORDER BY is_custom DESC, name ASC').all();
    res.json({ items });
  } catch (error) {
    console.error('Error fetching food items:', error);
    res.status(500).json({ error: 'Failed to fetch food items.' });
  }
});

app.post('/api/foods/items', (req, res) => {
  try {
    const { name, serving_size, calories, protein_g, carbs_g, fats_g } = req.body;
    if (!name || !String(name).trim()) {
      res.status(400).json({ error: 'Food name is required.' });
      return;
    }
    const cal = Number(calories);
    const prot = Number(protein_g);
    if (Number.isNaN(cal) || cal < 0 || Number.isNaN(prot) || prot < 0) {
      res.status(400).json({ error: 'Calories and protein must be non-negative numbers.' });
      return;
    }

    const result = db
      .prepare(
        'INSERT INTO food_items (name, serving_size, calories, protein_g, carbs_g, fats_g, is_custom) VALUES (?, ?, ?, ?, ?, ?, 1)'
      )
      .run(
        String(name).trim(),
        String(serving_size || '1 serving').trim(),
        cal,
        prot,
        Math.max(0, Number(carbs_g) || 0),
        Math.max(0, Number(fats_g) || 0)
      );

    const item = db.prepare('SELECT * FROM food_items WHERE id = ?').get(Number(result.lastInsertRowid));
    res.status(201).json({ item });
  } catch (error: unknown) {
    console.error('Error creating food item:', error);
    if (error instanceof Error && error.message.includes('UNIQUE')) {
      res.status(400).json({ error: 'A food item with that name already exists.' });
      return;
    }
    res.status(500).json({ error: 'Failed to add custom food item.' });
  }
});

app.get('/api/foods/logs', (_req, res) => {
  try {
    const logs = db.prepare('SELECT * FROM food_logs ORDER BY log_date DESC, id DESC').all();
    res.json({ logs });
  } catch (error) {
    console.error('Error fetching food logs:', error);
    res.status(500).json({ error: 'Failed to fetch food logs.' });
  }
});

app.post('/api/foods/logs', (req, res) => {
  try {
    const { food_item_id, food_name, quantity, unit, calories, protein_g, log_date, meal_type } = req.body;
    if (!food_name || !String(food_name).trim()) {
      res.status(400).json({ error: 'Food name is required.' });
      return;
    }
    if (!log_date) {
      res.status(400).json({ error: 'Date is required.' });
      return;
    }
    const qty = Math.max(0.1, Number(quantity) || 1);
    const cal = Math.max(0, Number(calories) || 0);
    const prot = Math.max(0, Number(protein_g) || 0);

    const result = db
      .prepare(
        'INSERT INTO food_logs (food_item_id, food_name, quantity, unit, calories, protein_g, log_date, meal_type) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .run(
        food_item_id ?? null,
        String(food_name).trim(),
        qty,
        String(unit || 'serving').trim(),
        cal,
        prot,
        log_date,
        meal_type || 'Lunch'
      );

    const log = db.prepare('SELECT * FROM food_logs WHERE id = ?').get(Number(result.lastInsertRowid));
    res.status(201).json({ log });
  } catch (error) {
    console.error('Error logging food:', error);
    res.status(500).json({ error: 'Failed to save food log.' });
  }
});

app.delete('/api/foods/logs/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const info = db.prepare('DELETE FROM food_logs WHERE id = ?').run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Food log not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    console.error('Error deleting food log:', error);
    res.status(500).json({ error: 'Failed to delete food log.' });
  }
});

// ==================== MODULE 6: GOALS & BODY MEASUREMENTS ====================
app.get('/api/goals', (_req, res) => {
  try {
    const goals = db.prepare('SELECT * FROM fitness_goals ORDER BY status DESC, id DESC').all();
    res.json({ goals });
  } catch (error) {
    console.error('Error fetching goals:', error);
    res.status(500).json({ error: 'Failed to fetch fitness goals.' });
  }
});

app.post('/api/goals', (req, res) => {
  try {
    const { title, goal_type, target_value, current_value, unit, target_date, notes } = req.body;
    if (!title || !String(title).trim()) {
      res.status(400).json({ error: 'Goal title is required.' });
      return;
    }
    const targetVal = Number(target_value);
    const currentVal = Math.max(0, Number(current_value) || 0);
    if (Number.isNaN(targetVal) || targetVal <= 0) {
      res.status(400).json({ error: 'Target value must be greater than 0.' });
      return;
    }
    const status = currentVal >= targetVal ? 'completed' : 'pending';

    const result = db
      .prepare(
        'INSERT INTO fitness_goals (title, goal_type, target_value, current_value, unit, target_date, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .run(
        String(title).trim(),
        goal_type || 'Performance',
        targetVal,
        currentVal,
        String(unit || 'units').trim(),
        target_date || new Date().toISOString().slice(0, 10),
        status,
        String(notes || '').trim()
      );

    const goal = db.prepare('SELECT * FROM fitness_goals WHERE id = ?').get(Number(result.lastInsertRowid));
    res.status(201).json({ goal });
  } catch (error) {
    console.error('Error creating goal:', error);
    res.status(500).json({ error: 'Failed to save goal.' });
  }
});

app.put('/api/goals/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = db.prepare('SELECT * FROM fitness_goals WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Goal not found.' });
      return;
    }

    const currentVal = req.body.current_value !== undefined ? Number(req.body.current_value) : Number(existing.current_value);
    const targetVal = req.body.target_value !== undefined ? Number(req.body.target_value) : Number(existing.target_value);
    const status = req.body.status || (currentVal >= targetVal ? 'completed' : 'pending');

    db.prepare(
      'UPDATE fitness_goals SET title = ?, goal_type = ?, target_value = ?, current_value = ?, unit = ?, target_date = ?, status = ?, notes = ? WHERE id = ?'
    ).run(
      String(req.body.title ?? existing.title).trim(),
      String(req.body.goal_type ?? existing.goal_type),
      targetVal,
      currentVal,
      String(req.body.unit ?? existing.unit),
      String(req.body.target_date ?? existing.target_date),
      status,
      String(req.body.notes ?? existing.notes),
      id
    );

    const goal = db.prepare('SELECT * FROM fitness_goals WHERE id = ?').get(id);
    res.json({ goal });
  } catch (error) {
    console.error('Error updating goal:', error);
    res.status(500).json({ error: 'Failed to update goal.' });
  }
});

app.delete('/api/goals/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const info = db.prepare('DELETE FROM fitness_goals WHERE id = ?').run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Goal not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    console.error('Error deleting goal:', error);
    res.status(500).json({ error: 'Failed to delete goal.' });
  }
});

app.get('/api/measurements', (_req, res) => {
  try {
    const measurements = db.prepare('SELECT * FROM body_measurements ORDER BY measurement_date DESC, id DESC').all();
    res.json({ measurements });
  } catch (error) {
    console.error('Error fetching body measurements:', error);
    res.status(500).json({ error: 'Failed to fetch measurements.' });
  }
});

app.post('/api/measurements', (req, res) => {
  try {
    const { measurement_date, weight_kg, body_fat_pct, chest_cm, waist_cm, arms_cm, thighs_cm, notes } = req.body;
    const weight = Number(weight_kg);
    if (!measurement_date || Number.isNaN(weight) || weight <= 0) {
      res.status(400).json({ error: 'Valid measurement date and weight (kg) are required.' });
      return;
    }

    const result = db
      .prepare(
        'INSERT INTO body_measurements (measurement_date, weight_kg, body_fat_pct, chest_cm, waist_cm, arms_cm, thighs_cm, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .run(
        measurement_date,
        weight,
        body_fat_pct !== '' && body_fat_pct != null ? Number(body_fat_pct) : null,
        chest_cm !== '' && chest_cm != null ? Number(chest_cm) : null,
        waist_cm !== '' && waist_cm != null ? Number(waist_cm) : null,
        arms_cm !== '' && arms_cm != null ? Number(arms_cm) : null,
        thighs_cm !== '' && thighs_cm != null ? Number(thighs_cm) : null,
        String(notes || '').trim()
      );

    const measurement = db.prepare('SELECT * FROM body_measurements WHERE id = ?').get(Number(result.lastInsertRowid));
    res.status(201).json({ measurement });
  } catch (error) {
    console.error('Error saving measurement:', error);
    res.status(500).json({ error: 'Failed to save measurement.' });
  }
});

app.delete('/api/measurements/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const info = db.prepare('DELETE FROM body_measurements WHERE id = ?').run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Measurement entry not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    console.error('Error deleting measurement:', error);
    res.status(500).json({ error: 'Failed to delete measurement.' });
  }
});

// ==================== MODULE 8: FITNESS PROFILE ====================
app.get('/api/profile', (_req, res) => {
  try {
    const history = db.prepare('SELECT * FROM fitness_profiles ORDER BY id DESC').all();
    res.json({ current: history[0] ?? null, history });
  } catch (error) {
    console.error('Error fetching fitness profile:', error);
    res.status(500).json({ error: 'Failed to fetch fitness profile.' });
  }
});

app.post('/api/profile', (req, res) => {
  try {
    const {
      full_name,
      weight_kg,
      height_cm,
      age,
      fitness_goal,
      daily_calorie_target,
      daily_protein_target,
      weekly_workout_target,
    } = req.body;

    const weight = Number(weight_kg);
    const height = Number(height_cm);
    if (Number.isNaN(weight) || weight <= 20 || weight > 350 || Number.isNaN(height) || height <= 80 || height > 260) {
      res.status(400).json({ error: 'Please enter realistic weight (kg) and height (cm) values.' });
      return;
    }

    const bmi = calculateBmi(weight, height);
    const result = db
      .prepare(
        `INSERT INTO fitness_profiles
         (full_name, weight_kg, height_cm, age, fitness_goal, daily_calorie_target, daily_protein_target, weekly_workout_target, bmi)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        String(full_name || 'Alex Morgan').trim(),
        weight,
        height,
        Math.max(13, Math.min(100, Number(age) || 24)),
        fitness_goal || 'General fitness',
        Math.max(1200, Number(daily_calorie_target) || 2300),
        Math.max(40, Number(daily_protein_target) || 140),
        Math.max(1, Math.min(7, Number(weekly_workout_target) || 4)),
        bmi
      );

    const created = db.prepare('SELECT * FROM fitness_profiles WHERE id = ?').get(Number(result.lastInsertRowid));
    const history = db.prepare('SELECT * FROM fitness_profiles ORDER BY id DESC').all();
    res.status(201).json({ current: created, history });
  } catch (error) {
    console.error('Error saving profile:', error);
    res.status(500).json({ error: 'Failed to save fitness profile.' });
  }
});

// ==================== MODULE 9: EXERCISE LIBRARY ====================
app.get('/api/exercises', (_req, res) => {
  try {
    const exercises = db.prepare('SELECT * FROM exercises ORDER BY is_custom DESC, muscle_group ASC, name ASC').all();
    res.json({ exercises });
  } catch (error) {
    console.error('Error fetching exercises:', error);
    res.status(500).json({ error: 'Failed to fetch exercise library.' });
  }
});

app.post('/api/exercises', (req, res) => {
  try {
    const { name, muscle_group, difficulty, equipment, instructions } = req.body;
    if (!name || !String(name).trim() || !instructions || !String(instructions).trim()) {
      res.status(400).json({ error: 'Exercise name and instructions are required.' });
      return;
    }
    if (!WORKOUT_CATEGORIES.includes(muscle_group)) {
      res.status(400).json({ error: 'Invalid muscle group.' });
      return;
    }

    const result = db
      .prepare(
        'INSERT INTO exercises (name, muscle_group, difficulty, equipment, instructions, is_custom) VALUES (?, ?, ?, ?, ?, 1)'
      )
      .run(
        String(name).trim(),
        muscle_group,
        difficulty || 'Beginner',
        String(equipment || 'Bodyweight').trim(),
        String(instructions).trim()
      );

    const exercise = db.prepare('SELECT * FROM exercises WHERE id = ?').get(Number(result.lastInsertRowid));
    res.status(201).json({ exercise });
  } catch (error: unknown) {
    console.error('Error creating exercise:', error);
    if (error instanceof Error && error.message.includes('UNIQUE')) {
      res.status(400).json({ error: 'An exercise with this name already exists.' });
      return;
    }
    res.status(500).json({ error: 'Failed to add custom exercise.' });
  }
});

// ==================== MODULE 10: WORKOUT PERFORMANCE ====================
app.get('/api/performance', (_req, res) => {
  try {
    const records = db
      .prepare('SELECT * FROM workout_performance ORDER BY performance_date ASC, id ASC')
      .all();
    res.json({ records });
  } catch (error) {
    console.error('Error fetching performance records:', error);
    res.status(500).json({ error: 'Failed to fetch performance records.' });
  }
});

app.post('/api/performance', (req, res) => {
  try {
    const { exercise_name, category, weight_kg, sets, reps, performance_date, notes } = req.body;
    if (!exercise_name || !String(exercise_name).trim()) {
      res.status(400).json({ error: 'Exercise name is required.' });
      return;
    }
    const weight = Number(weight_kg);
    const s = Math.max(1, Number(sets) || 1);
    const r = Math.max(1, Number(reps) || 1);
    if (Number.isNaN(weight) || weight < 0) {
      res.status(400).json({ error: 'Weight must be a valid non-negative number.' });
      return;
    }

    const volume = Math.round(weight * s * r);
    const est1rm = calculateOneRepMax(weight, r);
    const result = db
      .prepare(
        'INSERT INTO workout_performance (exercise_name, category, weight_kg, sets, reps, volume_kg, estimated_1rm, performance_date, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .run(
        String(exercise_name).trim(),
        category || 'Chest',
        weight,
        s,
        r,
        volume,
        est1rm,
        performance_date || new Date().toISOString().slice(0, 10),
        String(notes || '').trim()
      );

    const record = db.prepare('SELECT * FROM workout_performance WHERE id = ?').get(Number(result.lastInsertRowid));
    res.status(201).json({ record });
  } catch (error) {
    console.error('Error saving performance record:', error);
    res.status(500).json({ error: 'Failed to save performance record.' });
  }
});

app.delete('/api/performance/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const info = db.prepare('DELETE FROM workout_performance WHERE id = ?').run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Performance record not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    console.error('Error deleting performance record:', error);
    res.status(500).json({ error: 'Failed to delete performance record.' });
  }
});

// ==================== BOOTSTRAP / SERVER SETUP ====================
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*path}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`gymtracker server running at http://localhost:${PORT}`);
  });
}

startServer();
