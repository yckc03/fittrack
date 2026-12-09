// ============================================
// WORKOUT STORE (Zustand)
// ============================================

import { create } from 'zustand';
import i18n from 'i18next';
import { db, supabase } from '../lib/supabase';
import type { Workout, WorkoutExercise, WorkoutSet, Exercise, Program, ProgramDay } from '../types';
import { lastPerformance } from '../lib/stats';

interface ActiveWorkoutState {
  workout: Workout | null;
  exercises: (WorkoutExercise & { exercise?: Exercise })[];
  startTime: number | null;
  timerInterval: ReturnType<typeof setInterval> | null;
  elapsedSeconds: number;
  isTracking: boolean;
}

interface WorkoutState extends ActiveWorkoutState {
  workouts: Workout[];
  history: Workout[];
  loading: boolean;
  error: string | null;

  // Active workout actions
  startWorkout: (program?: Program, day?: ProgramDay) => Promise<void>;
  startCustomWorkout: (name: string, exercises: { exerciseId: string; targetSets: number }[]) => Promise<void>;
  pauseWorkout: () => void;
  resumeWorkout: () => void;
  finishWorkout: (cardio?: { did: boolean; minutes?: number }) => Promise<Workout | null>;
  discardWorkout: () => void;

  // Exercise actions
  addExerciseToActive: (exerciseId: string, targetSets: number, restSeconds?: number) => Promise<void>;
  removeExerciseFromActive: (exerciseIndex: number) => void;
  reorderExercises: (fromIndex: number, toIndex: number) => void;

  // Set actions
  updateSet: (exerciseIndex: number, setIndex: number, field: 'weight' | 'reps' | 'rpe' | 'rir', value: number) => void;
  completeSet: (exerciseIndex: number, setIndex: number) => void;
  undoSet: (exerciseIndex: number, setIndex: number) => void;
  skipSet: (exerciseIndex: number, setIndex: number, skipped: boolean) => void;
  skipRemainingSets: (exerciseIndex: number) => void;
  addSetToExercise: (exerciseIndex: number) => void;
  removeSetFromExercise: (exerciseIndex: number, setIndex: number) => void;

  // Superset actions
  startSuperset: (exerciseIndices: number[]) => void;
  endSuperset: () => void;

  // Data fetching
  fetchWorkouts: (options?: { status?: string; limit?: number }) => Promise<void>;
  fetchHistory: (limit?: number) => Promise<void>;
  clearHistory: () => Promise<{ error: string | null }>;
  fetchWorkout: (id: string) => Promise<Workout | null>;
  deleteWorkout: (id: string) => Promise<void>;

  // Offline queue
  queueOfflineWorkout: (workout: Workout) => void;
  syncOfflineWorkouts: () => Promise<void>;
}

const initialActiveState: ActiveWorkoutState = {
  workout: null,
  exercises: [],
  startTime: null,
  timerInterval: null,
  elapsedSeconds: 0,
  isTracking: false,
};

export const useWorkoutStore = create<WorkoutState>((set, get) => ({
  ...initialActiveState,
  workouts: [],
  history: [],
  loading: false,
  error: null,

  startWorkout: async (program, day) => {
    const { user } = useAuthStore.getState();
    if (!user) throw new Error('Not authenticated');

    let exercises: (WorkoutExercise & { exercise?: Exercise })[] = [];

    if (program) {
      // Eén dag starten (de spiergroep-dag die je koos), niet het hele programma.
      // Geen dag meegegeven? Val terug op de eerste dag.
      const daysToUse = day ? [day] : (program.days && program.days.length ? [program.days[0]] : []);
      const lastSets = await fetchLastSets(
        user.id,
        daysToUse.flatMap((d) => (d.exercises || []).map((pe) => pe.exercise_id)),
        get().history
      );
      for (const d of daysToUse) {
        for (const pe of d.exercises || []) {
          const { data: exercise } = await db.exercises.get(pe.exercise_id);
          const now = new Date().toISOString();
          exercises.push({
            id: crypto.randomUUID(),
            workout_id: '',
            exercise_id: pe.exercise_id,
            exercise,
            order_index: exercises.length,
            superset_id: pe.superset_id,
            superset_order: pe.superset_order,
            target_sets: pe.target_sets,
            target_reps: pe.target_reps_min,
            target_weight_kg: pe.target_weight_kg,
            target_reps_max: pe.target_reps_max,
            target_rpe: pe.target_rpe,
            rest_seconds: pe.rest_seconds,
            previous_sets: lastSets.get(pe.exercise_id),
            created_at: now,
            updated_at: now,
            sets: buildSets(pe.target_sets, lastSets.get(pe.exercise_id), {
              weight_kg: pe.target_weight_kg,
              reps: pe.target_reps_min,
            }),
          });
        }
      }
    }

    const startTime = Date.now();
    const workoutId = crypto.randomUUID();

    const workout: Workout = {
      id: workoutId,
      user_id: user.id,
      program_id: program?.id,
      name: day?.name || program?.name || defaultWorkoutName(),
      status: 'in_progress',
      started_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      exercises: exercises.map((ex) => ({
        ...ex,
        id: ex.id,
        workout_id: workoutId,
        created_at: ex.created_at,
        updated_at: ex.updated_at,
        sets: ex.sets.map((s, si) => ({
          ...s,
          id: s.id,
          workout_exercise_id: ex.id,
          set_number: si + 1,
        })),
      })),
    };

    set({
      workout,
      exercises,
      startTime,
      elapsedSeconds: 0,
      isTracking: true,
    });

    // Start timer
    const timerInterval = setInterval(() => {
      set((state) => ({ elapsedSeconds: Math.floor((Date.now() - (state.startTime || Date.now())) / 1000) }));
    }, 1000);

    set({ timerInterval });
  },

  startCustomWorkout: async (name, exerciseConfigs) => {
    const { user } = useAuthStore.getState();
    if (!user) throw new Error('Not authenticated');

    const exercises: (WorkoutExercise & { exercise?: Exercise })[] = [];
    const lastSets = await fetchLastSets(user.id, exerciseConfigs.map((c) => c.exerciseId), get().history);

    for (const config of exerciseConfigs) {
      const { data: exercise } = await db.exercises.get(config.exerciseId);
      const now = new Date().toISOString();
      exercises.push({
        id: crypto.randomUUID(),
        workout_id: '',
        exercise_id: config.exerciseId,
        exercise,
        order_index: exercises.length,
        target_sets: config.targetSets,
        previous_sets: lastSets.get(config.exerciseId),
        created_at: now,
        updated_at: now,
        sets: buildSets(config.targetSets, lastSets.get(config.exerciseId)),
      });
    }

    const startTime = Date.now();
    const workoutId = crypto.randomUUID();

    const workout: Workout = {
      id: workoutId,
      user_id: user.id,
      name,
      status: 'in_progress',
      started_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      exercises: exercises.map((ex) => ({
        ...ex,
        id: ex.id,
        workout_id: workoutId,
        created_at: ex.created_at,
        updated_at: ex.updated_at,
        sets: ex.sets.map((s, si) => ({
          ...s,
          id: s.id,
          workout_exercise_id: ex.id,
          set_number: si + 1,
        })),
      })),
    };

    set({
      workout,
      exercises,
      startTime,
      elapsedSeconds: 0,
      isTracking: true,
    });

    const timerInterval = setInterval(() => {
      set((state) => ({ elapsedSeconds: Math.floor((Date.now() - (state.startTime || Date.now())) / 1000) }));
    }, 1000);

    set({ timerInterval });
  },

  pauseWorkout: () => {
    const { timerInterval } = get();
    if (timerInterval) {
      clearInterval(timerInterval);
      set({ timerInterval: null, isTracking: false });
    }
  },

  resumeWorkout: () => {
    const { startTime, timerInterval } = get();
    if (!timerInterval && startTime) {
      const newInterval = setInterval(() => {
        set((state) => ({ elapsedSeconds: Math.floor((Date.now() - (state.startTime || Date.now())) / 1000) }));
      }, 1000);
      set({ timerInterval: newInterval, isTracking: true });
    }
  },

  finishWorkout: async (cardio) => {
    const { workout, exercises, startTime, timerInterval, elapsedSeconds } = get();
    if (!workout || !startTime) return null;

    if (timerInterval) clearInterval(timerInterval);

    const completedSets = exercises.flatMap((ex) => ex.sets.filter((s) => s.completed));
    const totalVolume = completedSets.reduce((sum, s) => sum + (s.weight_kg || 0) * (s.reps || 0), 0);
    const totalSets = completedSets.length;
    const totalReps = completedSets.reduce((sum, s) => sum + (s.reps || 0), 0);

    const completedWorkout: Workout = {
      ...workout,
      status: 'completed',
      completed_at: new Date().toISOString(),
      duration_seconds: elapsedSeconds,
      total_volume_kg: totalVolume,
      total_sets: totalSets,
      total_reps: totalReps,
      did_cardio: cardio?.did ?? false,
      cardio_minutes: cardio?.did ? (cardio.minutes ?? null) : null,
      exercises: exercises.map((ex) => ({
        ...ex,
        sets: ex.sets.map((s) => ({ ...s, workout_exercise_id: ex.id })),
      })),
    };


    // Opslaan in de database (zie saveCompletedWorkout onderaan)
    try {
      await saveCompletedWorkout(completedWorkout);
    } catch (error) {
      console.error('Failed to save workout:', error);
      // Bewaren om later opnieuw te proberen (offline)
      get().queueOfflineWorkout(completedWorkout);
    }

    // Reset active state
    set({ ...initialActiveState, isTracking: false });

    // Refresh history
    get().fetchHistory();

    return completedWorkout;
  },

  discardWorkout: () => {
    const { timerInterval } = get();
    if (timerInterval) clearInterval(timerInterval);
    set({ ...initialActiveState, isTracking: false });
  },

  addExerciseToActive: async (exerciseId, targetSets, restSeconds = 90) => {
    const { exercises, workout } = get();
    if (!workout) return;

    const { data: exercise } = await db.exercises.get(exerciseId);
    const userId = useAuthStore.getState().user?.id;
    const lastSets = userId ? await fetchLastSets(userId, [exerciseId], get().history) : new Map();
    const now = new Date().toISOString();
    const newExercise: WorkoutExercise & { exercise?: Exercise } = {
      id: crypto.randomUUID(),
      workout_id: workout.id,
      exercise_id: exerciseId,
      exercise,
      order_index: exercises.length,
      target_sets: targetSets,
      rest_seconds: restSeconds,
      previous_sets: lastSets.get(exerciseId),
      created_at: now,
      updated_at: now,
      sets: buildSets(targetSets, lastSets.get(exerciseId)),
    };

    set({ exercises: [...exercises, newExercise] });
  },

  removeExerciseFromActive: (exerciseIndex) => {
    const { exercises } = get();
    const newExercises = exercises.filter((_, i) => i !== exerciseIndex);
    set({ exercises: newExercises });
  },

  reorderExercises: (fromIndex, toIndex) => {
    const { exercises } = get();
    const newExercises = [...exercises];
    const [removed] = newExercises.splice(fromIndex, 1);
    newExercises.splice(toIndex, 0, removed);
    // Update order_index
    newExercises.forEach((ex, idx) => { ex.order_index = idx; });
    set({ exercises: newExercises });
  },

  updateSet: (exerciseIndex, setIndex, field, value) => {
    // Het formulier zegt 'weight', maar het veld van een set heet 'weight_kg'.
    // Vroeger werd 'weight' opgeslagen, waardoor het gewicht verdween en
    // een set nooit afgevinkt kon worden.
    const key = field === 'weight' ? 'weight_kg' : field;
    set((state) => ({
      exercises: state.exercises.map((ex, ei) =>
        ei !== exerciseIndex
          ? ex
          : { ...ex, sets: ex.sets.map((s, si) => (si !== setIndex ? s : { ...s, [key]: value })) }
      ),
    }));
  },

  completeSet: (exerciseIndex, setIndex) => {
    // Een set is af zodra er herhalingen zijn ingevuld
    // (gewicht mag 0 zijn, bv. bij optrekken of opdrukken).
    set((state) => ({
      exercises: state.exercises.map((ex, ei) =>
        ei !== exerciseIndex
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((s, si) =>
                si !== setIndex || !s.reps || s.reps <= 0
                  ? s
                  : { ...s, completed: true, completed_at: new Date().toISOString() }
              ),
            }
      ),
    }));
  },

  undoSet: (exerciseIndex, setIndex) => {
    const { exercises } = get();
    const newExercises = [...exercises];
    if (newExercises[exerciseIndex]?.sets[setIndex]) {
      newExercises[exerciseIndex].sets[setIndex] = {
        ...newExercises[exerciseIndex].sets[setIndex],
        completed: false,
        completed_at: undefined,
      };
    }
    set({ exercises: newExercises });
  },

  // Set overslaan (bv. als je je niet goed voelt): telt niet mee, wordt niet opgeslagen
  skipSet: (exerciseIndex, setIndex, skipped) => {
    const { exercises } = get();
    set({
      exercises: exercises.map((ex, i) => i !== exerciseIndex ? ex : {
        ...ex,
        sets: ex.sets.map((st, j) => j !== setIndex ? st : { ...st, skipped, completed: false, completed_at: undefined }),
      }),
    });
  },

  // Alle resterende (nog niet gedane) sets van een oefening overslaan
  skipRemainingSets: (exerciseIndex) => {
    const { exercises } = get();
    set({
      exercises: exercises.map((ex, i) => i !== exerciseIndex ? ex : {
        ...ex,
        sets: ex.sets.map((st) => st.completed ? st : { ...st, skipped: true }),
      }),
    });
  },

  addSetToExercise: (exerciseIndex) => {
    const { exercises } = get();
    const newExercises = [...exercises];
    if (newExercises[exerciseIndex]) {
      const newSetNumber = newExercises[exerciseIndex].sets.length + 1;
      // Nieuwe set neemt kg en herhalingen over van de laatste set van deze oefening
      const prevSet = newExercises[exerciseIndex].sets[newExercises[exerciseIndex].sets.length - 1];
      newExercises[exerciseIndex].sets.push({
        id: crypto.randomUUID(),
        workout_exercise_id: newExercises[exerciseIndex].id,
        set_number: newSetNumber,
        type: 'normal',
        weight_kg: prevSet?.weight_kg || 0,
        reps: prevSet?.reps || 0,
        completed: false,
        is_personal_record: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    }
    set({ exercises: newExercises });
  },

  removeSetFromExercise: (exerciseIndex, setIndex) => {
    const { exercises } = get();
    const newExercises = [...exercises];
    if (newExercises[exerciseIndex] && newExercises[exerciseIndex].sets.length > 1) {
      newExercises[exerciseIndex].sets.splice(setIndex, 1);
      // Renumber sets
      newExercises[exerciseIndex].sets.forEach((s, index) => { s.set_number = index + 1; });
    }
    set({ exercises: newExercises });
  },

  startSuperset: (exerciseIndices) => {
    const { exercises } = get();
    const supersetId = crypto.randomUUID();
    const newExercises = [...exercises];
    exerciseIndices.forEach((idx, order) => {
      if (newExercises[idx]) {
        newExercises[idx].superset_id = supersetId;
        newExercises[idx].superset_order = order;
      }
    });
    set({ exercises: newExercises });
  },

  endSuperset: () => {
    // Superset is just a grouping, no action needed to end
  },

  fetchWorkouts: async (options) => {
    set({ loading: true, error: null });
    try {
      const { user } = useAuthStore.getState();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await db.workouts.list(user.id, options);
      if (error) throw error;
      set({ workouts: data || [], loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
    }
  },

  clearHistory: async () => {
    const { user } = useAuthStore.getState();
    if (!user) return { error: 'Not authenticated' };
    // Eerst records (kunnen naar sets verwijzen), dan de trainingen zelf
    await supabase.from('personal_records').delete().eq('user_id', user.id);
    const { error } = await db.workouts.deleteAllForUser(user.id);
    if (error) return { error: error.message };
    // Reeks (streak) terug op 0; een fout hier is niet blokkerend
    await db.streaks.resetForUser(user.id);
    await supabase.from('cardio_sessions').delete().eq('user_id', user.id);
    try { localStorage.removeItem('fittrack_rest_timer'); } catch { /* geen opslag */ }
    set({ history: [] });
    return { error: null };
  },

  fetchHistory: async (limit = 50) => {
    set({ loading: true, error: null });
    try {
      const { user } = useAuthStore.getState();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await db.workouts.list(user.id, { status: 'completed', limit });
      if (error) throw error;
      set({ history: data || [], loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
    }
  },

  fetchWorkout: async (id) => {
    try {
      const { data, error } = await db.workouts.get(id);
      if (error) throw error;
      return data;
    } catch (error) {
      set({ error: (error as Error).message });
      return null;
    }
  },

  deleteWorkout: async (id) => {
    try {
      const { error } = await db.workouts.delete(id);
      if (error) throw error;
      // Remove from local state
      set((state) => ({
        workouts: state.workouts.filter((w) => w.id !== id),
        history: state.history.filter((w) => w.id !== id),
      }));
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  queueOfflineWorkout: (workout) => {
    // Store in IndexedDB for later sync
    const queue = JSON.parse(localStorage.getItem('offline_workout_queue') || '[]');
    queue.push({ ...workout, queued_at: Date.now() });
    localStorage.setItem('offline_workout_queue', JSON.stringify(queue));
  },

  syncOfflineWorkouts: async () => {
    const queue: Workout[] = JSON.parse(localStorage.getItem('offline_workout_queue') || '[]');
    if (queue.length === 0) return;

    const currentUserId = useAuthStore.getState().user?.id;
    const remaining: Workout[] = [];
    for (const workout of queue) {
      // Alleen trainingen van de ingelogde gebruiker opslaan; de rest blijft bewaard
      if (workout.user_id !== currentUserId) {
        remaining.push(workout);
        continue;
      }
      try {
        await saveCompletedWorkout(workout);
      } catch (error) {
        console.error('Failed to sync workout:', error);
        remaining.push(workout); // later opnieuw proberen
      }
    }

    if (remaining.length > 0) {
      localStorage.setItem('offline_workout_queue', JSON.stringify(remaining));
    } else {
      localStorage.removeItem('offline_workout_queue');
    }
    if (remaining.length < queue.length) get().fetchHistory();
  },
}));

// Import auth store here to avoid circular dependency
import { useAuthStore } from './authStore';

// ============================================
// Afgewerkte training opslaan
// Volgorde is belangrijk: eerst als 'in_progress', dan oefeningen + sets,
// en pas daarna 'completed'. Alleen die laatste stap start in de database
// de automatische PR/1RM-berekening, streaks en badges.
// Supabase gooit geen fout maar geeft { error } terug: die controleren we telkens.
// ============================================
async function saveCompletedWorkout(completed: Workout): Promise<void> {
  let createdWorkoutId: string | null = null;
  try {
    const { data, error: workoutError } = await db.workouts.create({
      user_id: completed.user_id,
      program_id: completed.program_id ?? null,
      name: completed.name,
      status: 'in_progress',
      started_at: completed.started_at,
    });
    if (workoutError || !data) throw workoutError || new Error('Training niet opgeslagen');
    createdWorkoutId = data.id;

    // Alleen oefeningen met minstens één afgewerkte set bewaren
    const exercisesToSave = (completed.exercises || []).filter((ex) => ex.sets?.some((s) => s.completed));

    for (const [index, ex] of exercisesToSave.entries()) {
      const { data: exData, error: exError } = await db.workoutExercises.create({
        workout_id: data.id,
        exercise_id: ex.exercise_id,
        order_index: index,
        superset_id: ex.superset_id ?? null,
        superset_order: ex.superset_order ?? null,
        target_sets: ex.target_sets ?? null,
        target_reps: ex.target_reps ?? null,
        target_weight_kg: ex.target_weight_kg ?? null,
        target_rpe: ex.target_rpe ?? null,
        rest_seconds: ex.rest_seconds ?? null,
      });
      if (exError || !exData) throw exError || new Error('Oefening niet opgeslagen');

      const setsToInsert = (ex.sets || [])
        .filter((s) => s.completed)
        .map((s, i) => ({
          workout_exercise_id: exData.id,
          set_number: i + 1,
          type: s.type,
          weight_kg: s.weight_kg ?? null,
          reps: s.reps ?? null,
          duration_seconds: s.duration_seconds ?? null,
          rpe: s.rpe ?? null,
          rir: s.rir ?? null,
          completed: true,
          completed_at: s.completed_at ?? new Date().toISOString(),
          rest_seconds: s.rest_seconds ?? null,
        }));
      if (setsToInsert.length > 0) {
        const { error: setsError } = await db.workoutSets.bulkCreate(setsToInsert);
        if (setsError) throw setsError;
      }
    }

    const { error: completeError } = await db.workouts.complete(data.id, {
      duration_seconds: completed.duration_seconds ?? 0,
      total_volume_kg: completed.total_volume_kg ?? 0,
      total_sets: completed.total_sets ?? 0,
      total_reps: completed.total_reps ?? 0,
    });
    if (completeError) throw completeError;

    // Cardio apart en best-effort opslaan: als de kolommen nog niet bestaan
    // (migratie 012 nog niet gedraaid) mag dit de training niet laten mislukken.
    if (completed.did_cardio) {
      try {
        await db.workouts.setCardio(data.id, true, completed.cardio_minutes ?? null);
      } catch { /* kolommen bestaan nog niet — negeren */ }
    }
  } catch (error) {
    // Half opgeslagen training opruimen, zodat er later geen dubbele komt
    if (createdWorkoutId) await db.workouts.delete(createdWorkoutId);
    throw error;
  }
}

// ============================================
// Lopende training bewaren op het toestel
// Als Safari de pagina herlaadt of je de app sluit tijdens het sporten,
// ben je je training niet kwijt.
// ============================================
const ACTIVE_WORKOUT_KEY = 'active_workout_v1';

try {
  const saved = JSON.parse(localStorage.getItem(ACTIVE_WORKOUT_KEY) || 'null');
  if (saved?.workout && saved?.startTime) {
    useWorkoutStore.setState({
      workout: saved.workout,
      exercises: saved.exercises || [],
      startTime: saved.startTime,
      elapsedSeconds: Math.floor((Date.now() - saved.startTime) / 1000),
      isTracking: false,
      timerInterval: null,
    });
    useWorkoutStore.getState().resumeWorkout();
  }
} catch {
  localStorage.removeItem(ACTIVE_WORKOUT_KEY);
}

useWorkoutStore.subscribe((state, prev) => {
  if (state.workout === prev.workout && state.exercises === prev.exercises && state.startTime === prev.startTime) return;
  try {
    if (state.workout) {
      localStorage.setItem(
        ACTIVE_WORKOUT_KEY,
        JSON.stringify({ workout: state.workout, exercises: state.exercises, startTime: state.startTime })
      );
    } else {
      localStorage.removeItem(ACTIVE_WORKOUT_KEY);
    }
  } catch {
    // opslag vol of niet beschikbaar: training loopt gewoon verder in het geheugen
  }
});

// Naam voor een vrije training, in de taal van de app + datum
function defaultWorkoutName(): string {
  // Taal van de app zelf (i18n), niet alleen wat in localStorage staat
  const lang = (i18n.language || localStorage.getItem('app_language') || 'nl').slice(0, 2);
  const label = lang === 'nl' ? 'Training' : lang === 'en' ? 'Workout' : 'Antrenman';
  const date = new Date().toLocaleDateString(lang, { day: 'numeric', month: 'short' });
  return `${label} ${date}`;
}

// ============================================
// Vorige prestatie per oefening ophalen (uit de database, dus niet beperkt
// tot de laatste 50 trainingen). Lukt dat niet (bv. offline), dan vallen we
// terug op de geschiedenis die al in de app geladen is.
// ============================================
type PrevSet = { weight_kg: number; reps: number };

async function fetchLastSets(userId: string, exerciseIds: string[], fallbackHistory: Workout[]): Promise<Map<string, PrevSet[]>> {
  const result = new Map<string, PrevSet[]>();
  const ids = [...new Set(exerciseIds.filter(Boolean))];

  await Promise.all(ids.map(async (id) => {
    try {
      const { data, error } = await supabase
        .from('workout_exercises')
        .select('created_at, workouts!inner(user_id, status), workout_sets(set_number, weight_kg, reps, completed)')
        .eq('exercise_id', id)
        .eq('workouts.user_id', userId)
        .eq('workouts.status', 'completed')
        .order('created_at', { ascending: false })
        .limit(1);
      if (error) throw error;
      const row = (data || [])[0] as { workout_sets?: { set_number: number; weight_kg: number | null; reps: number | null; completed: boolean | null }[] } | undefined;
      const sets = (row?.workout_sets || [])
        .filter((s) => s.completed !== false)
        .sort((a, b) => a.set_number - b.set_number)
        .map((s) => ({ weight_kg: Number(s.weight_kg) || 0, reps: Number(s.reps) || 0 }));
      if (sets.length) result.set(id, sets);
    } catch {
      /* offline of fout: hieronder terugvallen op de geladen geschiedenis */
    }
    if (!result.has(id)) {
      const prev = lastPerformance(fallbackHistory, id);
      if (prev?.sets.length) result.set(id, prev.sets);
    }
  }));

  return result;
}

// Sets aanmaken, vooraf ingevuld met de vorige keer (set 1 ← vorige set 1, enz.).
// Geen vorige keer? Dan de doelwaarden uit het programma, anders leeg.
function buildSets(count: number, previous?: PrevSet[], target?: { weight_kg?: number; reps?: number }): WorkoutSet[] {
  const now = new Date().toISOString();
  return Array.from({ length: count }, (_, i) => {
    const src = previous && previous.length ? previous[Math.min(i, previous.length - 1)] : undefined;
    return {
      id: crypto.randomUUID(),
      workout_exercise_id: '',
      set_number: i + 1,
      type: 'normal' as const,
      weight_kg: src?.weight_kg ?? target?.weight_kg ?? 0,
      reps: src?.reps ?? target?.reps ?? 0,
      completed: false,
      is_personal_record: false,
      created_at: now,
      updated_at: now,
    };
  });
}
