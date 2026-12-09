// ============================================
// TRAININGSSTATISTIEKEN
// Alles wordt berekend uit de opgeslagen trainingen (history),
// zodat grafieken meteen werken zonder extra databasetabellen.
// ============================================

import type { Workout, Exercise } from '../types';

export type SetLike = { weight_kg?: number | null; reps?: number | null; completed?: boolean };

/** Geschatte 1RM volgens Epley: gewicht × (1 + herhalingen / 30). Bij 1 herhaling = het gewicht zelf. */
export const estimate1RM = (weight: number, reps: number): number => {
  if (!weight || !reps || reps <= 0) return 0;
  if (reps === 1) return weight;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
};

const workoutDate = (w: Workout) => w.completed_at || w.started_at || w.created_at;

/** Maandag van de week (lokale tijd) als YYYY-MM-DD */
export const weekStart = (date: Date): string => {
  const d = new Date(date);
  const day = (d.getDay() + 6) % 7; // maandag = 0
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - day);
  return d.toISOString().slice(0, 10);
};

const completedSets = (sets: SetLike[] | undefined) =>
  (sets || []).filter((s) => s.completed !== false && (s.reps || 0) > 0);

export type ExercisePoint = {
  date: string; // ISO
  label: string; // korte datum voor de as
  e1rm: number;
  maxWeight: number;
  volume: number;
  bestSet: string; // "60 × 8"
};

/** Verloop van één oefening over de tijd (één punt per training). */
export const exerciseHistory = (history: Workout[], exerciseId: string, locale: string): ExercisePoint[] => {
  const points: ExercisePoint[] = [];
  for (const w of history) {
    for (const ex of w.exercises || []) {
      if (ex.exercise_id !== exerciseId) continue;
      const sets = completedSets(ex.sets);
      if (sets.length === 0) continue;
      let best = sets[0];
      let bestE1rm = 0;
      let maxWeight = 0;
      let volume = 0;
      for (const s of sets) {
        const e = estimate1RM(Number(s.weight_kg) || 0, Number(s.reps) || 0);
        if (e > bestE1rm) {
          bestE1rm = e;
          best = s;
        }
        maxWeight = Math.max(maxWeight, Number(s.weight_kg) || 0);
        volume += (Number(s.weight_kg) || 0) * (Number(s.reps) || 0);
      }
      const date = workoutDate(w);
      points.push({
        date,
        label: new Date(date).toLocaleDateString(locale, { day: 'numeric', month: 'short' }),
        e1rm: bestE1rm,
        maxWeight,
        volume: Math.round(volume),
        bestSet: `${Number(best.weight_kg) || 0} × ${best.reps}`,
      });
    }
  }
  return points.sort((a, b) => a.date.localeCompare(b.date));
};

/** Oefeningen die minstens één keer gedaan zijn, meest gedaan eerst. */
export const trainedExercises = (history: Workout[]): { id: string; exercise?: Exercise; sessions: number }[] => {
  const map = new Map<string, { id: string; exercise?: Exercise; sessions: number }>();
  for (const w of history) {
    for (const ex of w.exercises || []) {
      if (completedSets(ex.sets).length === 0) continue;
      const cur = map.get(ex.exercise_id) || { id: ex.exercise_id, exercise: ex.exercise, sessions: 0 };
      cur.sessions += 1;
      if (!cur.exercise && ex.exercise) cur.exercise = ex.exercise;
      map.set(ex.exercise_id, cur);
    }
  }
  return [...map.values()].sort((a, b) => b.sessions - a.sessions);
};

export type WeekPoint = { week: string; label: string; volume: number; sets: number; workouts: number };

/** Volume, sets en trainingen per week, de laatste `weeks` weken (ook lege weken). */
export const weeklyVolume = (history: Workout[], weeks: number, locale: string): WeekPoint[] => {
  const byWeek = new Map<string, WeekPoint>();
  const now = new Date();
  for (let i = weeks - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i * 7);
    const key = weekStart(d);
    byWeek.set(key, {
      week: key,
      label: new Date(key).toLocaleDateString(locale, { day: 'numeric', month: 'short' }),
      volume: 0,
      sets: 0,
      workouts: 0,
    });
  }
  for (const w of history) {
    const key = weekStart(new Date(workoutDate(w)));
    const point = byWeek.get(key);
    if (!point) continue;
    point.workouts += 1;
    for (const ex of w.exercises || []) {
      for (const s of completedSets(ex.sets)) {
        point.sets += 1;
        point.volume += (Number(s.weight_kg) || 0) * (Number(s.reps) || 0);
      }
    }
  }
  return [...byWeek.values()].map((p) => ({ ...p, volume: Math.round(p.volume) }));
};

/** Aantal sets per spiergroep in de laatste `days` dagen. Hoofdspier telt 1, secundaire spieren 0,5. */
export const muscleSets = (history: Workout[], days = 7): Record<string, number> => {
  const since = Date.now() - days * 24 * 60 * 60 * 1000;
  const result: Record<string, number> = {};
  for (const w of history) {
    if (new Date(workoutDate(w)).getTime() < since) continue;
    for (const ex of w.exercises || []) {
      const n = completedSets(ex.sets).length;
      if (!n || !ex.exercise) continue;
      const primary = ex.exercise.primary_muscle_group;
      if (primary) result[primary] = (result[primary] || 0) + n;
      for (const m of ex.exercise.secondary_muscle_groups || []) {
        result[m] = (result[m] || 0) + n * 0.5;
      }
    }
  }
  return result;
};

export type PersonalBest = { exerciseId: string; exercise?: Exercise; e1rm: number; bestSet: string; date: string };

/** Beste geschatte 1RM per oefening (beste eerst). */
export const personalBests = (history: Workout[], locale: string): PersonalBest[] =>
  trainedExercises(history)
    .map(({ id, exercise }) => {
      const pts = exerciseHistory(history, id, locale);
      const best = pts.reduce((a, b) => (b.e1rm > a.e1rm ? b : a), pts[0]);
      return { exerciseId: id, exercise, e1rm: best?.e1rm || 0, bestSet: best?.bestSet || '', date: best?.date || '' };
    })
    .filter((p) => p.e1rm > 0)
    .sort((a, b) => b.e1rm - a.e1rm);

/** Sets van de vorige keer dat deze oefening gedaan werd (voor "vorige keer"). */
export const lastPerformance = (
  history: Workout[],
  exerciseId: string
): { date: string; sets: { weight_kg: number; reps: number }[] } | null => {
  const sorted = [...history].sort((a, b) => workoutDate(b).localeCompare(workoutDate(a)));
  for (const w of sorted) {
    for (const ex of w.exercises || []) {
      if (ex.exercise_id !== exerciseId) continue;
      const sets = completedSets(ex.sets)
        .sort((a, b) => ((a as { set_number?: number }).set_number || 0) - ((b as { set_number?: number }).set_number || 0))
        .map((s) => ({ weight_kg: Number(s.weight_kg) || 0, reps: Number(s.reps) || 0 }));
      if (sets.length) return { date: workoutDate(w), sets };
    }
  }
  return null;
};

// Laatste sessies van één oefening (nieuwste eerst), met alle afgewerkte sets
// en de zwaarste set, zodat je per keer ziet wat je deed en of het vooruitging.
export const exerciseSessions = (
  history: Workout[],
  exerciseId: string,
  limit = 6
): { date: string; sets: { weight_kg: number; reps: number }[]; topWeight: number }[] => {
  const out: { date: string; sets: { weight_kg: number; reps: number }[]; topWeight: number }[] = [];
  const sorted = [...history].sort((a, b) => workoutDate(b).localeCompare(workoutDate(a)));
  for (const w of sorted) {
    const sets = (w.exercises || [])
      .filter((ex) => ex.exercise_id === exerciseId)
      .flatMap((ex) => completedSets(ex.sets))
      .sort((a, b) => ((a as { set_number?: number }).set_number || 0) - ((b as { set_number?: number }).set_number || 0))
      .map((st) => ({ weight_kg: Number(st.weight_kg) || 0, reps: Number(st.reps) || 0 }));
    if (!sets.length) continue;
    out.push({ date: workoutDate(w), sets, topWeight: Math.max(...sets.map((x) => x.weight_kg)) });
    if (out.length >= limit) break;
  }
  return out;
};
