// ============================================
// EXERCISE STORE (Zustand)
// ============================================

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { db } from '../lib/supabase';
import type { Exercise, MuscleGroup, EquipmentType } from '../types';

interface ExerciseState {
  exercises: Exercise[];
  filteredExercises: Exercise[];
  favorites: string[]; // exercise IDs
  recentExercises: string[]; // exercise IDs, max 10
  loading: boolean;
  error: string | null;
  filters: {
    search: string;
    category: string | null;
    muscleGroup: string | null;
    equipment: string | null;
    type: string | null;
    difficulty: string | null;
  };

  // Actions
  fetchExercises: (forceRefresh?: boolean) => Promise<void>;
  searchExercises: (query: string) => void;
  setFilter: (filter: keyof ExerciseState['filters'], value: string | null) => void;
  clearFilters: () => void;
  applyFilters: () => void;
  getExercise: (id: string) => Exercise | undefined;
  getExercisesByMuscleGroup: (muscleGroup: MuscleGroup) => Exercise[];
  getExercisesByEquipment: (equipment: EquipmentType) => Exercise[];
  addToFavorites: (exerciseId: string) => void;
  removeFromFavorites: (exerciseId: string) => void;
  toggleFavorite: (exerciseId: string) => void;
  isFavorite: (exerciseId: string) => boolean;
  addToRecent: (exerciseId: string) => void;
  getFavorites: () => Exercise[];
  getRecent: () => Exercise[];
  createCustomExercise: (exercise: Omit<Exercise, 'id' | 'created_at' | 'updated_at' | 'is_custom'>) => Promise<Exercise | null>;
  updateCustomExercise: (id: string, updates: Partial<Exercise>) => Promise<void>;
  deleteCustomExercise: (id: string) => Promise<void>;
  getExerciseSuggestions: (query: string, limit?: number) => Exercise[];
}

const defaultFilters = {
  search: '',
  category: null,
  muscleGroup: null,
  equipment: null,
  type: null,
  difficulty: null,
};

export const useExerciseStore = create<ExerciseState>()(
  persist(
    (set, get) => ({
      exercises: [],
      filteredExercises: [],
      favorites: [],
      recentExercises: [],
      loading: false,
      error: null,
      filters: defaultFilters,

      fetchExercises: async (forceRefresh = false) => {
        // Check cache first. Versie 2: oude caches (van vóór de Nederlandse/Engelse
        // namen) toonden oefeningen in het Turks, ook als de app in het Nederlands stond.
        try { localStorage.removeItem('exercises_cache'); localStorage.removeItem('exercises_cache_time'); } catch { /* geen opslag */ }
        const cached = localStorage.getItem('exercises_cache_v2');
        const cacheTime = localStorage.getItem('exercises_cache_v2_time');
        const now = Date.now();

        if (!forceRefresh && cached && cacheTime && now - parseInt(cacheTime) < 24 * 60 * 60 * 1000) {
          try {
            const exercises = JSON.parse(cached);
            if (!Array.isArray(exercises) || !exercises.length || exercises.some((e) => !e.name_nl || !e.name_en)) {
              throw new Error('onvolledige cache');
            }
            set({ exercises, filteredExercises: exercises });
            get().applyFilters();
            return;
          } catch {
            // Invalid cache, fetch fresh
          }
        }

        set({ loading: true, error: null });
        try {
          const { data, error } = await db.exercises.list();
          if (error) throw error;

          const exercises = data || [];
          set({ exercises, filteredExercises: exercises });

          // Cache for 24 hours
          localStorage.setItem('exercises_cache_v2', JSON.stringify(exercises));
          localStorage.setItem('exercises_cache_v2_time', now.toString());

          get().applyFilters();
        } catch (error) {
          set({ error: (error as Error).message });
        } finally {
          set({ loading: false });
        }
      },

      searchExercises: (query: string) => {
        set({ filters: { ...get().filters, search: query } });
        get().applyFilters();
      },

      setFilter: (filter, value) => {
        set({ filters: { ...get().filters, [filter]: value } });
        get().applyFilters();
      },

      clearFilters: () => {
        set({ filters: defaultFilters });
        get().applyFilters();
      },

      applyFilters: () => {
        const { exercises, filters } = get();
        let filtered = [...exercises];

        if (filters.search) {
          const query = filters.search.toLowerCase();
          filtered = filtered.filter((ex) =>
            ex.name.toLowerCase().includes(query) ||
            ex.name_en?.toLowerCase().includes(query) ||
            ex.name_nl?.toLowerCase().includes(query)
          );
        }

        if (filters.category) {
          filtered = filtered.filter((ex) => ex.category === filters.category);
        }

        if (filters.muscleGroup) {
          filtered = filtered.filter((ex) => ex.primary_muscle_group === filters.muscleGroup);
        }

        if (filters.equipment) {
          filtered = filtered.filter((ex) => ex.equipment === filters.equipment);
        }

        if (filters.type) {
          filtered = filtered.filter((ex) => ex.category === filters.type);
        }

        if (filters.difficulty) {
          filtered = filtered.filter((ex) => ex.difficulty === filters.difficulty);
        }

        set({ filteredExercises: filtered });
      },

      getExercise: (id) => {
        return get().exercises.find((ex) => ex.id === id);
      },

      getExercisesByMuscleGroup: (muscleGroup) => {
        return get().exercises.filter((ex) => ex.primary_muscle_group === muscleGroup);
      },

      getExercisesByEquipment: (equipment) => {
        return get().exercises.filter((ex) => ex.equipment === equipment);
      },

      addToFavorites: (exerciseId) => {
        const { favorites } = get();
        if (!favorites.includes(exerciseId)) {
          set({ favorites: [...favorites, exerciseId] });
        }
      },

      removeFromFavorites: (exerciseId) => {
        const { favorites } = get();
        set({ favorites: favorites.filter((id) => id !== exerciseId) });
      },

      toggleFavorite: (exerciseId) => {
        const { favorites } = get();
        if (favorites.includes(exerciseId)) {
          set({ favorites: favorites.filter((id) => id !== exerciseId) });
        } else {
          set({ favorites: [...favorites, exerciseId] });
        }
      },

      isFavorite: (exerciseId) => {
        return get().favorites.includes(exerciseId);
      },

      addToRecent: (exerciseId) => {
        const { recentExercises } = get();
        const filtered = recentExercises.filter((id) => id !== exerciseId);
        set({ recentExercises: [exerciseId, ...filtered].slice(0, 10) });
      },

      getFavorites: () => {
        const { exercises, favorites } = get();
        return favorites.map((id) => exercises.find((ex) => ex.id === id)).filter(Boolean) as Exercise[];
      },

      getRecent: () => {
        const { exercises, recentExercises } = get();
        return recentExercises.map((id) => exercises.find((ex) => ex.id === id)).filter(Boolean) as Exercise[];
      },

      createCustomExercise: async (exerciseData) => {
        try {
          const { data, error } = await db.exercises.create({
            ...exerciseData,
            is_custom: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          });

          if (error) throw error;
          if (data) {
            set((state) => ({
              exercises: [...state.exercises, data],
              filteredExercises: [...state.filteredExercises, data],
            }));
            return data;
          }
          return null;
        } catch (error) {
          set({ error: (error as Error).message });
          return null;
        }
      },

      updateCustomExercise: async (id, updates) => {
        try {
          const { error } = await db.exercises.update(id, { ...updates, updated_at: new Date().toISOString() });
          if (error) throw error;

          set((state) => ({
            exercises: state.exercises.map((ex) => (ex.id === id ? { ...ex, ...updates } : ex)),
            filteredExercises: state.filteredExercises.map((ex) => (ex.id === id ? { ...ex, ...updates } : ex)),
          }));
        } catch (error) {
          set({ error: (error as Error).message });
        }
      },

      deleteCustomExercise: async (id) => {
        try {
          const { error } = await db.exercises.delete(id);
          if (error) throw error;

          set((state) => ({
            exercises: state.exercises.filter((ex) => ex.id !== id),
            filteredExercises: state.filteredExercises.filter((ex) => ex.id !== id),
            favorites: state.favorites.filter((fid) => fid !== id),
            recentExercises: state.recentExercises.filter((rid) => rid !== id),
          }));
        } catch (error) {
          set({ error: (error as Error).message });
        }
      },

      getExerciseSuggestions: (query, limit = 8) => {
        const { exercises } = get();
        const q = query.toLowerCase();
        return exercises
          .filter((ex) =>
            ex.name.toLowerCase().includes(q) ||
            ex.name_en?.toLowerCase().includes(q) ||
            ex.name_nl?.toLowerCase().includes(q)
          )
          .slice(0, limit);
      },
    }),
    {
      name: 'exercise-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        favorites: state.favorites,
        recentExercises: state.recentExercises,
      }),
    }
  )
);