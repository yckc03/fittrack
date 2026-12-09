// Cardio-sessies van de ingelogde gebruiker (alleen eigen rijen, zie RLS)
import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { useAuthStore } from './authStore';
import type { CardioActivity, CardioSettings } from '../lib/cardio';

export interface CardioSession {
  id: string;
  activity: CardioActivity;
  started_at: string;
  duration_sec: number;
  kcal: number;
  distance_km: number | null;
  weight_kg: number;
  settings: CardioSettings;
}

interface CardioState {
  sessions: CardioSession[];
  loaded: boolean;
  fetch: () => Promise<void>;
  add: (s: Omit<CardioSession, 'id'>) => Promise<{ error: string | null }>;
  remove: (id: string) => Promise<void>;
}

export const useCardioStore = create<CardioState>((set, get) => ({
  sessions: [],
  loaded: false,
  fetch: async () => {
    const { user } = useAuthStore.getState();
    if (!user) return;
    const { data, error } = await supabase
      .from('cardio_sessions')
      .select('id, activity, started_at, duration_sec, kcal, distance_km, weight_kg, settings')
      .eq('user_id', user.id)
      .order('started_at', { ascending: false })
      .limit(100);
    if (error) console.error('Cardio laden mislukt:', error);
    set({ sessions: (data as CardioSession[] | null)?.map((r) => ({ ...r, kcal: Number(r.kcal), distance_km: r.distance_km === null ? null : Number(r.distance_km), weight_kg: Number(r.weight_kg) })) ?? [], loaded: true });
  },
  add: async (s) => {
    const { user } = useAuthStore.getState();
    if (!user) return { error: 'Not authenticated' };
    const { data, error } = await supabase
      .from('cardio_sessions')
      .insert({ ...s, user_id: user.id, kcal: Math.round(s.kcal * 10) / 10, distance_km: s.distance_km === null ? null : Math.round(s.distance_km * 100) / 100 })
      .select('id')
      .single();
    if (error) return { error: error.message };
    set({ sessions: [{ ...s, id: data.id }, ...get().sessions] });
    return { error: null };
  },
  remove: async (id) => {
    const { error } = await supabase.from('cardio_sessions').delete().eq('id', id);
    if (!error) set({ sessions: get().sessions.filter((x) => x.id !== id) });
  },
}));
