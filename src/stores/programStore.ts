// ============================================
// PROGRAM STORE (Zustand)
// ============================================

import { create } from 'zustand';
import { db } from '../lib/supabase';
import type { Program, Exercise, WorkoutTemplate } from '../types';

interface ProgramState {
  programs: Program[];
  templates: WorkoutTemplate[];
  activeProgramId: string | null;
  loading: boolean;
  error: string | null;

  // Program builder state (for creating/editing)
  builder: {
    name: string;
    description: string;
    scheduleType: 'fixed_days' | 'interval' | 'flexible';
    scheduleData: { days_per_week?: number; day_names?: string[] };
    days: {
      id: string;
      name: string;
      day_order: number;
      exercises: {
        id: string;
        exercise_id: string;
        exercise?: Exercise;
        order_index: number;
        target_sets: number;
        target_reps_min?: number;
        target_reps_max?: number;
        target_weight_kg?: number;
        target_rpe?: number;
        rest_seconds?: number;
        progression_type?: 'linear' | 'double' | 'wave' | 'rpe_based' | 'none';
        progression_data?: Record<string, unknown>;
      }[];
    }[];
    muscleGroupStats: Record<string, { sets: number; volume: number }>;
  };

  // Actions
  fetchPrograms: () => Promise<void>;
  fetchTemplates: (category?: string) => Promise<void>;
  getProgram: (id: string) => Promise<Program | null>;
  createProgram: (program: Omit<Program, 'id' | 'created_at' | 'updated_at'>) => Promise<Program | null>;
  updateProgram: (id: string, updates: Partial<Program>) => Promise<void>;
  deleteProgram: (id: string) => Promise<void>;
  duplicateProgram: (id: string) => Promise<Program | null>;
  setActiveProgram: (id: string | null) => void;
  getActiveProgram: () => Program | null;

  // Builder actions
  resetBuilder: () => void;
  setBuilderField: <K extends keyof ProgramState['builder']>(field: K, value: ProgramState['builder'][K]) => void;
  addBuilderDay: (name: string) => void;
  removeBuilderDay: (dayId: string) => void;
  reorderBuilderDays: (fromIndex: number, toIndex: number) => void;
  addExerciseToBuilderDay: (dayId: string, exerciseId: string) => void;
  removeExerciseFromBuilderDay: (dayId: string, exerciseIndex: number) => void;
  reorderBuilderExercises: (dayId: string, fromIndex: number, toIndex: number) => void;
  updateBuilderExercise: (dayId: string, exerciseIndex: number, updates: Partial<ProgramState['builder']['days'][0]['exercises'][0]>) => void;
  calculateMuscleGroupStats: () => void;
  saveBuilderAsProgram: () => Promise<Program | null>;
  loadProgramIntoBuilder: (program: Program) => void;

  // Template actions
  createProgramFromTemplate: (templateId: string) => Promise<Program | null>;
}

const initialBuilder = {
  name: '',
  description: '',
  scheduleType: 'fixed_days' as const,
  scheduleData: { days_per_week: 3 },
  days: [],
  muscleGroupStats: {},
};

export const useProgramStore = create<ProgramState>((set, get) => ({
  programs: [],
  templates: [],
  // Gekozen schema onthouden op dit toestel
  activeProgramId: (() => { try { return localStorage.getItem('active_program_id'); } catch { return null; } })(),
  loading: false,
  error: null,
  builder: initialBuilder,

  fetchPrograms: async () => {
    set({ loading: true, error: null });
    try {
      const { user } = useAuthStore.getState();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await db.programs.list(user.id);
      if (error) throw error;
      const list = data || [];
      // Onthoud het actieve programma over sessies heen: leid het af uit is_active in de DB
      // als er nog geen gekozen is. Zo kan de gebruiker na opnieuw inloggen meteen starten.
      const current = get().activeProgramId;
      const stillValid = current && list.some((p) => p.id === current);
      const activeFromDb = list.find((p) => p.is_active)?.id || list[0]?.id || null;
      set({
        programs: list,
        activeProgramId: stillValid ? current : activeFromDb,
        loading: false,
      });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
    }
  },

  fetchTemplates: async (category) => {
    try {
      const { data, error } = await db.programs.templates(category);
      if (error) throw error;
      set({ templates: data || [] });
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  getProgram: async (id) => {
    try {
      const { data, error } = await db.programs.get(id);
      if (error) throw error;
      return data;
    } catch (error) {
      set({ error: (error as Error).message });
      return null;
    }
  },

  createProgram: async (programData) => {
    const { user } = useAuthStore.getState();
    if (!user) throw new Error('Not authenticated');

    try {
      // 1) Het programma zelf
      const { days, ...programFields } = programData as typeof programData & { days?: any[] };
      const { data: program, error } = await db.programs.create({
        name: programFields.name,
        description: programFields.description ?? null,
        schedule_type: programFields.schedule_type ?? 'fixed_days',
        schedule_data: programFields.schedule_data ?? {},
        is_active: programFields.is_active ?? true,
        is_template: false, // leden maken geen officiële sjablonen
        user_id: user.id,
      });
      if (error || !program) throw error || new Error('Programma niet opgeslagen');

      // 2) Dagen + oefeningen
      await saveProgramDays(program.id, days || []);

      // 3) Volledig programma teruglezen (met dagen/oefeningen)
      const { data: full } = await db.programs.get(program.id);
      const saved = full || program;
      set((state) => ({ programs: [saved, ...state.programs] }));
      return saved;
    } catch (error) {
      set({ error: (error as Error).message });
      return null;
    }
  },

  updateProgram: async (id, updates) => {
    try {
      const { days, ...fields } = updates as typeof updates & { days?: any[] };
      const { error } = await db.programs.update(id, {
        name: fields.name,
        description: fields.description ?? null,
        schedule_data: fields.schedule_data ?? {},
      });
      if (error) throw error;

      // Dagen/oefeningen opnieuw opslaan als ze zijn meegegeven
      if (days) await saveProgramDays(id, days);

      const { data: full } = await db.programs.get(id);
      set((state) => ({
        programs: state.programs.map((p) => (p.id === id ? (full || { ...p, ...fields }) : p)),
      }));
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  deleteProgram: async (id) => {
    try {
      const { error } = await db.programs.delete(id);
      if (error) throw error;

      set((state) => ({
        programs: state.programs.filter((p) => p.id !== id),
        activeProgramId: state.activeProgramId === id ? null : state.activeProgramId,
      }));
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  duplicateProgram: async (id) => {
    const program = get().programs.find((p) => p.id === id);
    if (!program) return null;

    const { days, ...programData } = program;
    const newProgram = await get().createProgram({
      ...programData,
      name: `${program.name} (Copy)`,
      is_active: false,
    });

    if (newProgram && days) {
      for (const _day of days) {
        // Create day
        // Note: This would need a day creation function in db
      }
    }

    return newProgram;
  },

  setActiveProgram: (id) => {
    set({ activeProgramId: id });
    if (id) localStorage.setItem('active_program_id', id);
    else localStorage.removeItem('active_program_id');
  },

  getActiveProgram: () => {
    const { programs, activeProgramId } = get();
    return programs.find((p) => p.id === activeProgramId) || null;
  },

  // Builder actions
  resetBuilder: () => set({ builder: initialBuilder }),

  setBuilderField: (field, value) => {
    set((state) => ({ builder: { ...state.builder, [field]: value } }));
  },

  addBuilderDay: (name) => {
    set((state) => ({
      builder: {
        ...state.builder,
        days: [
          ...state.builder.days,
          {
            id: crypto.randomUUID(),
            name,
            day_order: state.builder.days.length,
            exercises: [],
          },
        ],
      },
    }));
  },

  removeBuilderDay: (dayId) => {
    set((state) => ({
      builder: {
        ...state.builder,
        days: state.builder.days.filter((d) => d.id !== dayId).map((d, idx) => ({ ...d, day_order: idx })),
      },
    }));
  },

  reorderBuilderDays: (fromIndex, toIndex) => {
    set((state) => {
      const newDays = [...state.builder.days];
      const [removed] = newDays.splice(fromIndex, 1);
      newDays.splice(toIndex, 0, removed);
      return {
        builder: {
          ...state.builder,
          days: newDays.map((d, idx) => ({ ...d, day_order: idx })),
        },
      };
    });
  },

  addExerciseToBuilderDay: (dayId, exerciseId) => {
    set((state) => ({
      builder: {
        ...state.builder,
        days: state.builder.days.map((day) => {
          if (day.id !== dayId) return day;
          return {
            ...day,
            exercises: [
              ...day.exercises,
              {
                id: crypto.randomUUID(),
                exercise_id: exerciseId,
                order_index: day.exercises.length,
                target_sets: 3,
                target_reps_min: 8,
                target_reps_max: 12,
                target_rpe: 8,
                rest_seconds: 90,
                progression_type: 'double',
              },
            ],
          };
        }),
      },
    }));
    get().calculateMuscleGroupStats();
  },

  removeExerciseFromBuilderDay: (dayId, exerciseIndex) => {
    set((state) => ({
      builder: {
        ...state.builder,
        days: state.builder.days.map((day) => {
          if (day.id !== dayId) return day;
          return {
            ...day,
            exercises: day.exercises.filter((_, idx) => idx !== exerciseIndex).map((ex, idx) => ({ ...ex, order_index: idx })),
          };
        }),
      },
    }));
    get().calculateMuscleGroupStats();
  },

  reorderBuilderExercises: (dayId, fromIndex, toIndex) => {
    set((state) => ({
      builder: {
        ...state.builder,
        days: state.builder.days.map((day) => {
          if (day.id !== dayId) return day;
          const newExercises = [...day.exercises];
          const [removed] = newExercises.splice(fromIndex, 1);
          newExercises.splice(toIndex, 0, removed);
          return {
            ...day,
            exercises: newExercises.map((ex, idx) => ({ ...ex, order_index: idx })),
          };
        }),
      },
    }));
  },

  updateBuilderExercise: (dayId, exerciseIndex, updates) => {
    set((state) => ({
      builder: {
        ...state.builder,
        days: state.builder.days.map((day) => {
          if (day.id !== dayId) return day;
          return {
            ...day,
            exercises: day.exercises.map((ex, idx) =>
              idx === exerciseIndex ? { ...ex, ...updates } : ex
            ),
          };
        }),
      },
    }));
    get().calculateMuscleGroupStats();
  },

  calculateMuscleGroupStats: () => {
    const { builder } = get();
    const stats: Record<string, { sets: number; volume: number }> = {};

    for (const day of builder.days) {
      for (const ex of day.exercises) {
        if (ex.exercise) {
          const muscle = ex.exercise.primary_muscle_group;
          const sets = ex.target_sets;
          const volume = (ex.target_weight_kg || 0) * (ex.target_reps_max || ex.target_reps_min || 10) * sets;

          if (!stats[muscle]) stats[muscle] = { sets: 0, volume: 0 };
          stats[muscle].sets += sets;
          stats[muscle].volume += volume;
        }
      }
    }

    set((state) => ({ builder: { ...state.builder, muscleGroupStats: stats } }));
  },

  saveBuilderAsProgram: async () => {
    const { builder } = get();
    const { user } = useAuthStore.getState();
    if (!builder.name.trim() || !user) return null;

    const programData = {
      user_id: user.id,
      name: builder.name,
      description: builder.description,
      schedule_type: builder.scheduleType,
      schedule_data: builder.scheduleData,
      is_active: false,
      is_template: false,
    };

    const program = await get().createProgram(programData);
    if (program) {
      // Create days and exercises
      for (const day of builder.days) {
        // This would need day creation API
        console.log('Create day:', day.name, 'with exercises:', day.exercises.length);
      }
      get().resetBuilder();
    }
    return program;
  },

  loadProgramIntoBuilder: (program) => {
    set({
      builder: {
        name: program.name,
        description: program.description || '',
        scheduleType: program.schedule_type,
        scheduleData: program.schedule_data as ProgramState['builder']['scheduleData'],
        days: (program.days || []).map((day) => ({
          id: day.id,
          name: day.name,
          day_order: day.day_order,
          exercises: (day.exercises || []).map((ex) => ({
            id: ex.id,
            exercise_id: ex.exercise_id,
            exercise: ex.exercise,
            order_index: ex.order_index,
            target_sets: ex.target_sets,
            target_reps_min: ex.target_reps_min,
            target_reps_max: ex.target_reps_max,
            target_weight_kg: ex.target_weight_kg,
            target_rpe: ex.target_rpe,
            rest_seconds: ex.rest_seconds,
            progression_type: ex.progression_type,
            progression_data: ex.progression_data as Record<string, unknown> | undefined,
          })),
        })),
        muscleGroupStats: {},
      },
    });
    get().calculateMuscleGroupStats();
  },

  createProgramFromTemplate: async (templateId) => {
    const template = get().templates.find((t) => t.id === templateId);
    if (!template) return null;

    const { user } = useAuthStore.getState();
    if (!user) throw new Error('Not authenticated');

    const programData = {
      name: template.name,
      description: template.description,
      schedule_type: 'fixed_days' as const,
      schedule_data: { days_per_week: template.days_per_week },
      is_active: true,
      is_template: false,
      user_id: user.id,
    };

    const program = await get().createProgram(programData);
    return program;
  },
}));

// Import auth store to avoid circular dependency
import { useAuthStore } from './authStore';


// Dagen + oefeningen van een programma opslaan (eerst oude weg, dan opnieuw).
async function saveProgramDays(programId: string, days: any[]): Promise<void> {
  await db.programDays.deleteByProgram(programId);
  for (const [dayIndex, day] of days.entries()) {
    const { data: savedDay, error: dayErr } = await db.programDays.create({
      program_id: programId,
      name: day.name || `Dag ${dayIndex + 1}`,
      day_name: day.name || null,
      day_order: dayIndex,
    });
    if (dayErr || !savedDay) throw dayErr || new Error('Dag niet opgeslagen');

    const exercises = (day.exercises || []).filter((e: any) => e.exercise_id);
    if (exercises.length === 0) continue;
    const rows = exercises.map((ex: any, i: number) => ({
      program_day_id: savedDay.id,
      exercise_id: ex.exercise_id,
      order_index: i,
      target_sets: Math.max(1, Number(ex.target_sets) || 3),
      target_reps_min: ex.target_reps != null ? Number(ex.target_reps) : null,
      target_reps_max: ex.target_reps != null ? Number(ex.target_reps) : null,
      target_weight_kg: ex.target_weight ? Number(ex.target_weight) : null,
      rest_seconds: ex.rest_seconds ? Number(ex.rest_seconds) : 90,
    }));
    const { error: exErr } = await db.programExercises.bulkCreate(rows);
    if (exErr) throw exErr;
  }
}
