// ============================================
// PROGRESS STORE (Zustand)
// Analytics, charts, personal records, muscle map
// ============================================

import { create } from 'zustand';
import { db } from '../lib/supabase';
import type {
  Calculated1RM,
  PersonalRecord,
  WeeklyStats,
  MuscleGroupVolume as BaseMuscleGroupVolume,
  ExerciseProgressPoint,
  VolumeDataPoint,
  MonthlyComparison,
  Goal,
  Streak,
  Badge,
  MuscleGroup,
} from '../types';

// Extended MuscleGroupVolume with week_start from database
type MuscleGroupVolume = BaseMuscleGroupVolume & {
  week_start: string;
};

interface ProgressState {
  // 1RM data
  calculated1RM: Calculated1RM[];
  exercise1RMHistory: Record<string, Calculated1RM[]>;

  // Personal records
  personalRecords: PersonalRecord[];
  exercisePRs: Record<string, PersonalRecord[]>;

  // Weekly stats
  weeklyStats: WeeklyStats[];
  muscleGroupVolume: MuscleGroupVolume[];

  // Goals
  goals: Goal[];

  // Muscle frequency (for muscle map)
  muscleFrequency: Record<string, number>;

  // Streaks
  streaks: Streak[];

  // Badges
  badges: Badge[];

  // Loading states
  loading: {
    progress: boolean;
    prs: boolean;
    weekly: boolean;
    muscleMap: boolean;
    goals: boolean;
  };

  error: string | null;

  // Actions
  fetchProgress: (exerciseId?: string) => Promise<void>;
  fetchPersonalRecords: () => Promise<void>;
  fetchWeeklyStats: (weeks?: number) => Promise<void>;
  fetchMuscleGroupVolume: (weeks?: number) => Promise<void>;
  fetchGoals: () => Promise<void>;
  fetchStreaks: () => Promise<void>;
  fetchBadges: () => Promise<void>;
  fetchMuscleFrequency: () => Promise<void>;
  createGoal: (goal: Partial<Goal>) => Promise<void>;
  updateGoal: (id: string, goal: Partial<Goal>) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;

  // Computed getters
  getExerciseProgress: (exerciseId: string) => ExerciseProgressPoint[];
  getVolumeData: (weeks?: number) => VolumeDataPoint[];
  getMonthlyComparison: (months?: number) => MonthlyComparison[];
  getMuscleGroupDistribution: (weeks?: number) => Array<{ muscle_group: MuscleGroup; sets: number; volume_kg: number; percentage: number }>;
  getPRsForExercise: (exerciseId: string) => PersonalRecord[];
  getLatest1RM: (exerciseId: string) => Calculated1RM | null;
  getStrengthProgress: (exerciseId: string, weeks?: number) => { date: string; epley_1rm: number; brzycki_1rm: number }[];
  getVolumeProgress: (exerciseId: string, weeks?: number) => { date: string; volume: number }[];
  getFrequencyProgress: (weeks?: number) => { week: string; count: number }[];
  checkAndUpdateGoals: () => Promise<void>;
}

export const useProgressStore = create<ProgressState>((set, get) => ({
  calculated1RM: [],
  exercise1RMHistory: {},
  personalRecords: [],
  exercisePRs: {},
  weeklyStats: [],
  muscleGroupVolume: [],
  goals: [],
  muscleFrequency: {},
  streaks: [],
  badges: [],
  loading: {
    progress: false,
    prs: false,
    weekly: false,
    muscleMap: false,
    goals: false,
  },
  error: null,

  fetchProgress: async (exerciseId) => {
    set({ loading: { ...get().loading, progress: true }, error: null });
    try {
      const { user } = useAuthStore.getState();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await db.calculated1RM.list(user.id, exerciseId);
      if (error) throw error;

      const records = data || [];
      set({ calculated1RM: records });

      // Group by exercise
      const grouped: Record<string, Calculated1RM[]> = {};
      for (const record of records) {
        if (!grouped[record.exercise_id]) grouped[record.exercise_id] = [];
        grouped[record.exercise_id].push(record);
      }
      set({ exercise1RMHistory: grouped });
    } catch (error) {
      set({ error: (error as Error).message });
    } finally {
      set({ loading: { ...get().loading, progress: false } });
    }
  },

  fetchPersonalRecords: async () => {
    set({ loading: { ...get().loading, prs: true }, error: null });
    try {
      const { user } = useAuthStore.getState();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await db.personalRecords.list(user.id);
      if (error) throw error;

      const records = data || [];
      set({ personalRecords: records });

      // Group by exercise
      const grouped: Record<string, PersonalRecord[]> = {};
      for (const record of records) {
        if (!grouped[record.exercise_id]) grouped[record.exercise_id] = [];
        grouped[record.exercise_id].push(record);
      }
      set({ exercisePRs: grouped });
    } catch (error) {
      set({ error: (error as Error).message });
    } finally {
      set({ loading: { ...get().loading, prs: false } });
    }
  },

  fetchWeeklyStats: async (weeks = 52) => {
    set({ loading: { ...get().loading, weekly: true }, error: null });
    try {
      const { user } = useAuthStore.getState();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await db.weeklyStats.list(user.id, weeks);
      if (error) throw error;
      set({ weeklyStats: data || [] });
    } catch (error) {
      set({ error: (error as Error).message });
    } finally {
      set({ loading: { ...get().loading, weekly: false } });
    }
  },

  fetchMuscleGroupVolume: async (weeks = 12) => {
    set({ loading: { ...get().loading, muscleMap: true }, error: null });
    try {
      const { user } = useAuthStore.getState();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await db.muscleGroupVolume.list(user.id, weeks);
      if (error) throw error;
      set({ muscleGroupVolume: data || [] });
    } catch (error) {
      set({ error: (error as Error).message });
    } finally {
      set({ loading: { ...get().loading, muscleMap: false } });
    }
  },

  fetchGoals: async () => {
    set({ loading: { ...get().loading, goals: true }, error: null });
    try {
      const { user } = useAuthStore.getState();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await db.goals.list(user.id);
      if (error) throw error;
      set({ goals: data || [] });
    } catch (error) {
      set({ error: (error as Error).message });
    } finally {
      set({ loading: { ...get().loading, goals: false } });
    }
  },

  fetchStreaks: async () => {
    try {
      const { user } = useAuthStore.getState();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await db.streaks.get(user.id);
      if (error) throw error;
      if (data) set({ streaks: [data] });
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  fetchBadges: async () => {
    try {
      const { user } = useAuthStore.getState();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await db.badges.list(user.id);
      if (error) throw error;
      set({ badges: data || [] });
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  fetchMuscleFrequency: async () => {
    try {
      const { user } = useAuthStore.getState();
      if (!user) throw new Error('Not authenticated');

      const { data } = await db.muscleGroupVolume.list(user.id, 12);
      if (data) {
        const frequency: Record<string, number> = {};
        for (const m of data) {
          frequency[m.muscle_group] = (frequency[m.muscle_group] || 0) + m.sets;
        }
        set({ muscleFrequency: frequency });
      }
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  createGoal: async (goal) => {
    try {
      const { user } = useAuthStore.getState();
      if (!user) throw new Error('Not authenticated');

      const { error } = await db.goals.create({ ...goal, user_id: user.id } as any);
      if (error) throw error;
      get().fetchGoals();
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  updateGoal: async (id, goal) => {
    try {
      const { error } = await db.goals.update(id, goal);
      if (error) throw error;
      get().fetchGoals();
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  deleteGoal: async (id) => {
    try {
      const { error } = await db.goals.delete(id);
      if (error) throw error;
      get().fetchGoals();
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  // Computed getters
  getExerciseProgress: (exerciseId) => {
    const { exercise1RMHistory } = get();
    const history = exercise1RMHistory[exerciseId] || [];
    return history
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .map((record) => ({
        date: record.date,
        weight_kg: record.weight_kg,
        reps: record.reps,
        volume_kg: record.weight_kg * record.reps,
        epley_1rm: record.epley_1rm,
        brzycki_1rm: record.brzycki_1rm,
        rpe: undefined, // Would need to fetch from sets
      }));
  },

  getVolumeData: (weeks = 12) => {
    const { weeklyStats } = get();
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - weeks * 7);

    return weeklyStats
      .filter((w) => new Date(w.week_start) >= cutoff)
      .sort((a, b) => new Date(a.week_start).getTime() - new Date(b.week_start).getTime())
      .map((w) => ({
        date: w.week_start,
        volume_kg: w.total_volume_kg || 0,
        workout_count: w.workouts || 0,
      }));
  },

  getMonthlyComparison: (months = 12) => {
    const { weeklyStats } = get();
    const monthlyMap: Record<string, { workouts: number; volume: number; rpeSum: number; rpeCount: number; prs: number }> = {};

    for (const week of weeklyStats) {
      const date = new Date(week.week_start);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      if (!monthlyMap[monthKey]) {
        monthlyMap[monthKey] = { workouts: 0, volume: 0, rpeSum: 0, rpeCount: 0, prs: 0 };
      }

      monthlyMap[monthKey].workouts += week.workouts || 0;
      monthlyMap[monthKey].volume += week.total_volume_kg || 0;
    }

    const monthsSorted = Object.entries(monthlyMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-months);

    return monthsSorted.map(([month, data], idx, arr) => {
      const prevMonth = arr[idx - 1];
      const vsPrevious = prevMonth
        ? ((data.volume - prevMonth[1].volume) / prevMonth[1].volume) * 100
        : 0;

      return {
        month,
        workouts: data.workouts,
        volume_kg: data.volume,
        avg_rpe: data.rpeCount > 0 ? data.rpeSum / data.rpeCount : 0,
        prs_count: data.prs,
        vs_previous_month_pct: Math.round(vsPrevious * 10) / 10,
      };
    });
  },

  getMuscleGroupDistribution: (weeks = 4) => {
    const { muscleGroupVolume } = get();
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - weeks * 7);

    const recent = muscleGroupVolume.filter((m) => new Date(m.week_start) >= cutoff);

    // Aggregate by muscle group
    const aggregated: Record<string, { sets: number; volume: number }> = {};
    for (const m of recent) {
      if (!aggregated[m.muscle_group]) aggregated[m.muscle_group] = { sets: 0, volume: 0 };
      aggregated[m.muscle_group].sets += m.sets;
      aggregated[m.muscle_group].volume += m.volume_kg;
    }

    const totalVolume = Object.values(aggregated).reduce((sum, m) => sum + m.volume, 0);

    return Object.entries(aggregated)
      .map(([muscle_group, data]) => ({
        muscle_group: muscle_group as any,
        sets: data.sets,
        volume_kg: data.volume,
        percentage: totalVolume > 0 ? (data.volume / totalVolume) * 100 : 0,
      }))
      .sort((a, b) => b.volume_kg - a.volume_kg);
  },

  getPRsForExercise: (exerciseId) => {
    return get().exercisePRs[exerciseId] || [];
  },

  getLatest1RM: (exerciseId) => {
    const { exercise1RMHistory } = get();
    const history = exercise1RMHistory[exerciseId] || [];
    if (history.length === 0) return null;
    return history.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
  },

  getStrengthProgress: (exerciseId, weeks = 12) => {
    const { exercise1RMHistory } = get();
    const history = exercise1RMHistory[exerciseId] || [];
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - weeks * 7);

    return history
      .filter((r) => new Date(r.date) >= cutoff)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .map((r) => ({
        date: r.date,
        epley_1rm: r.epley_1rm,
        brzycki_1rm: r.brzycki_1rm,
      }));
  },

  getVolumeProgress: (_exerciseId, _weeks = 12) => {
    // Would need to fetch from workout sets
    return [];
  },

  getFrequencyProgress: (weeks = 12) => {
    const { weeklyStats } = get();
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - weeks * 7);

    return weeklyStats
      .filter((w) => new Date(w.week_start) >= cutoff)
      .sort((a, b) => new Date(a.week_start).getTime() - new Date(b.week_start).getTime())
      .map((w) => ({
        week: w.week_start,
        count: w.workouts || 0,
      }));
  },

  checkAndUpdateGoals: async () => {
    const { goals } = get();
    if (goals.length === 0) return;

    // This would update goal progress based on current data
    // Implementation depends on goal types
    console.log('Checking goal progress...');
  },
}));

// Export getter functions for external use
export const getMuscleGroupDistribution = (weeks = 4) => {
  const { muscleGroupVolume } = useProgressStore.getState();
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - weeks * 7);

  const recent = muscleGroupVolume.filter((m) => new Date(m.week_start) >= cutoff);

  // Aggregate by muscle group
  const aggregated: Record<string, { sets: number; volume: number }> = {};
  for (const m of recent) {
    if (!aggregated[m.muscle_group]) aggregated[m.muscle_group] = { sets: 0, volume: 0 };
    aggregated[m.muscle_group].sets += m.sets;
    aggregated[m.muscle_group].volume += m.volume_kg;
  }

  const totalVolume = Object.values(aggregated).reduce((sum, m) => sum + m.volume, 0);

  return Object.entries(aggregated)
    .map(([muscle_group, data]) => ({
      muscle_group: muscle_group as any,
      sets: data.sets,
      volume_kg: data.volume,
      percentage: totalVolume > 0 ? (data.volume / totalVolume) * 100 : 0,
    }))
    .sort((a, b) => b.volume_kg - a.volume_kg);
};

import { useAuthStore } from './authStore';