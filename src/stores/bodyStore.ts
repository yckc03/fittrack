// ============================================
// BODY TRACKING STORE (Zustand)
// Weight, measurements, photos, health metrics, monthly check-ins
// ============================================

import { create } from 'zustand';
import { db } from '../lib/supabase';
import { supabase } from '../lib/supabase';
import type {
  BodyWeightLog,
  BodyMeasurement,
  ProgressPhoto,
  ProgressCheckinSettings,
  ProgressCheckinLog,
  MonthlyPhotoComparison,
} from '../types';
import { compressPhoto, validateImageFile } from '../lib/photoCompression';

interface BodyState {
  weightLogs: BodyWeightLog[];
  measurements: BodyMeasurement[];
  photos: ProgressPhoto[];
  checkinSettings: ProgressCheckinSettings | null;
  checkinLogs: ProgressCheckinLog[];
  monthlyComparisons: MonthlyPhotoComparison[];
  loading: boolean;
  /** true zodra de gewichtsgeschiedenis minstens één keer is opgehaald */
  weightLoaded: boolean;
  error: string | null;

  // Computed
  currentWeight: number | null;
  weightGoal: number | null;
  weeklyAverage: number | null;
  weightChange: number | null;
  bmi: number | null;
  bmr: number | null;
  tdee: number | null;
  bodyFatPercentage: number | null;
  leanMass: number | null;
  fatMass: number | null;
  ffmi: number | null;

  // Check-in state
  pendingCheckinId: string | null;
  showCheckinReminder: boolean;

  // Actions - Weight
  fetchWeightLogs: (limit?: number) => Promise<void>;
  addWeightLog: (log: Omit<BodyWeightLog, 'id' | 'user_id' | 'created_at'>) => Promise<{ error: string | null }>;
  deleteWeightLog: (id: string) => Promise<void>;

  // Actions - Measurements
  fetchMeasurements: (limit?: number) => Promise<void>;
  addMeasurement: (measurement: Omit<BodyMeasurement, 'id' | 'user_id' | 'created_at'>) => Promise<void>;
  deleteMeasurement: (id: string) => Promise<void>;

  // Actions - Photos
  fetchPhotos: (limit?: number) => Promise<void>;
  uploadPhoto: (file: File, type: ProgressPhoto['type'], note?: string) => Promise<void>;
  deletePhoto: (id: string) => Promise<void>;

  // Actions - Check-ins
  fetchCheckinSettings: () => Promise<void>;
  updateCheckinSettings: (settings: Partial<ProgressCheckinSettings>) => Promise<boolean>;
  fetchCheckinLogs: (limit?: number) => Promise<void>;
  fetchMonthlyComparisons: (monthsBack?: number) => Promise<void>;
  checkShouldShowReminder: () => Promise<void>;
  startCheckin: () => Promise<string | null>;
  completeCheckin: (checkinId: string, weightKg?: number) => Promise<void>;
  dismissReminder: () => void;

  // Actions - Goals/Metrics
  updateWeightGoal: (goal: number) => void;
  computeHealthMetrics: () => void;
  getWeightHistory: (weeks?: number) => { date: string; weight: number; bodyFat?: number }[];
  getMeasurementHistory: (type: keyof BodyMeasurement, weeks?: number) => { date: string; value: number }[];
  getPhotosByType: (type: ProgressPhoto['type']) => ProgressPhoto[];
  getLatestPhoto: (type: ProgressPhoto['type']) => ProgressPhoto | null;
  getPhotosByCheckin: (checkinId: string) => ProgressPhoto[];
  getCurrentCheckin: () => ProgressCheckinLog | null;
  getPreviousCheckin: () => MonthlyPhotoComparison | null;
}


// Pad in de opslag uit een opgeslagen waarde halen (oude foto's bewaarden een volledige URL)
const photoPath = (value: string) =>
  value.includes('/progress-photos/') ? value.split('/progress-photos/')[1].split('?')[0] : value;

// Privé foto's tonen via tijdelijke links (1 uur geldig)
async function withSignedUrls(list: ProgressPhoto[]): Promise<ProgressPhoto[]> {
  if (!list.length) return list;
  const paths = list.map((p) => photoPath(p.photo_url));
  const { data } = await supabase.storage.from('progress-photos').createSignedUrls(paths, 60 * 60);
  const byPath = new Map((data || []).map((d) => [d.path, d.signedUrl]));
  return list.map((p) => ({ ...p, display_url: byPath.get(photoPath(p.photo_url)) || undefined }));
}

export const useBodyStore = create<BodyState>((set, get) => ({
  weightLogs: [],
  measurements: [],
  photos: [],
  checkinSettings: null,
  checkinLogs: [],
  monthlyComparisons: [],
  loading: false,
  weightLoaded: false,
  error: null,

  currentWeight: null,
  weightGoal: null,
  weeklyAverage: null,
  weightChange: null,
  bmi: null,
  bmr: null,
  tdee: null,
  bodyFatPercentage: null,
  leanMass: null,
  fatMass: null,
  ffmi: null,

  pendingCheckinId: null,
  showCheckinReminder: false,

  // ============ WEIGHT ============
  fetchWeightLogs: async (limit = 100) => {
    set({ loading: true, error: null });
    try {
      const { user } = useAuthStore.getState();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await db.bodyWeight.list(user.id, limit);
      if (error) throw error;

      const logs = data || [];
      set({ weightLogs: logs });
      get().computeHealthMetrics();
    } catch (error) {
      set({ error: (error as Error).message });
    } finally {
      set({ loading: false, weightLoaded: true });
    }
  },

  addWeightLog: async (log) => {
    const { user } = useAuthStore.getState();
    if (!user) throw new Error('Not authenticated');

    // Altijd op dag-niveau (YYYY-MM-DD) zodat upsert de weging van vandaag overschrijft
    const loggedAt = (log.logged_at || new Date().toISOString()).split('T')[0];

    try {
      const { data, error } = await db.bodyWeight.add({
        ...log,
        user_id: user.id,
        logged_at: loggedAt,
      });

      if (error) throw error;
      if (data) {
        set((state) => ({
          // Vervang de bestaande weging van dezelfde dag, of voeg vooraan toe
          weightLogs: [data, ...state.weightLogs.filter((w) => w.logged_at !== loggedAt)]
            .sort((a, b) => (a.logged_at < b.logged_at ? 1 : -1)),
        }));
        get().computeHealthMetrics();
      }
      return { error: null };
    } catch (error) {
      const message = (error as Error).message || 'Opslaan mislukt';
      console.error('Gewicht opslaan mislukt:', message);
      set({ error: message });
      return { error: message };
    }
  },

  deleteWeightLog: async (id) => {
    try {
      const { error } = await db.bodyWeight.delete(id);
      if (error) throw error;
      set((state) => ({ weightLogs: state.weightLogs.filter((l) => l.id !== id) }));
      get().computeHealthMetrics();
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  // ============ MEASUREMENTS ============
  fetchMeasurements: async (limit = 100) => {
    try {
      const { user } = useAuthStore.getState();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await db.measurements.list(user.id, limit);
      if (error) throw error;
      set({ measurements: data || [] });
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  addMeasurement: async (measurement) => {
    const { user } = useAuthStore.getState();
    if (!user) throw new Error('Not authenticated');

    try {
      const { data, error } = await db.measurements.add({
        ...measurement,
        user_id: user.id,
        logged_at: measurement.logged_at || new Date().toISOString().split('T')[0],
      });

      if (error) throw error;
      if (data) {
        set((state) => ({ measurements: [data, ...state.measurements] }));
      }
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  deleteMeasurement: async (id) => {
    try {
      const { error } = await supabase.from('body_measurements').delete().eq('id', id);
      if (error) throw error;
      set((state) => ({ measurements: state.measurements.filter((m) => m.id !== id) }));
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  // ============ PHOTOS ============
  fetchPhotos: async (limit = 50) => {
    try {
      const { user } = useAuthStore.getState();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await db.photos.list(user.id, limit);
      if (error) throw error;
      set({ photos: await withSignedUrls((data || []) as ProgressPhoto[]) });
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  uploadPhoto: async (file, type, note) => {
    const { user } = useAuthStore.getState();
    if (!user) throw new Error('Not authenticated');

    // Validate file
    const validation = validateImageFile(file);
    if (!validation.valid) {
      set({ error: validation.error });
      throw new Error(validation.error);
    }

    set({ loading: true, error: null });
    try {
      // Compress photo to max 200KB
      const compressed = await compressPhoto(file, 200, 1024);

      // Upload to Supabase Storage
      const fileName = `${user.id}/${Date.now()}-${type}.jpg`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('progress-photos')
        .upload(fileName, compressed.file, { upsert: false, contentType: 'image/jpeg' });

      if (uploadError) throw uploadError;

      // Privé map: we bewaren het pad, niet een publieke link
      const photoUrl = uploadData.path;

      // Save to database with metadata
      const { data, error } = await supabase
        .from('progress_photos')
        .insert({
          user_id: user.id,
          photo_url: photoUrl,
          type,
          weight_kg: get().currentWeight,
          note,
          is_private: true,
          taken_at: new Date().toISOString().split('T')[0],
          file_size_bytes: compressed.compressedSize,
          original_width: compressed.width,
          original_height: compressed.height,
          compressed: true,
          checkin_id: get().pendingCheckinId,
        })
        .select()
        .single();

      if (error) throw error;

      if (data) {
        const [signed] = await withSignedUrls([data as ProgressPhoto]);
        set((state) => ({ photos: [signed, ...state.photos] }));

        // Update checkin log photos_taken count
        if (get().pendingCheckinId) {
          const checkinId = get().pendingCheckinId!;
          await supabase
            .from('progress_checkin_log')
            .update({ photos_taken: get().photos.filter(p => p.checkin_id === checkinId).length + 1 })
            .eq('id', checkinId);
        }
      }
    } catch (error) {
      set({ error: (error as Error).message });
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  deletePhoto: async (id) => {
    try {
      const photo = get().photos.find(p => p.id === id);
      if (photo) {
        // Delete from storage
        const path = photoPath(photo.photo_url);
        if (path) {
          await supabase.storage.from('progress-photos').remove([path]);
        }
      }

      const { error } = await db.photos.delete(id);
      if (error) throw error;
      set((state) => ({ photos: state.photos.filter((p) => p.id !== id) }));
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  // ============ CHECK-IN SETTINGS ============
  fetchCheckinSettings: async () => {
    try {
      const { user } = useAuthStore.getState();
      if (!user) return;

      const { data, error } = await supabase
        .from('progress_checkin_settings')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') throw error; // PGRST116 = no rows
      set({ checkinSettings: data });
    } catch (error) {
      console.error('Failed to fetch checkin settings:', error);
    }
  },

  updateCheckinSettings: async (settings) => {
    const { user } = useAuthStore.getState();
    if (!user) throw new Error('Not authenticated');

    try {
      const { data, error } = await supabase
        .from('progress_checkin_settings')
        .upsert({ user_id: user.id, ...settings, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
        .select()
        .single();

      if (error) throw error;
      if (data) set({ checkinSettings: data });
      return true;
    } catch (error) {
      set({ error: (error as Error).message });
      return false;
    }
  },

  // ============ CHECK-IN LOGS ============
  fetchCheckinLogs: async (limit = 50) => {
    try {
      const { user } = useAuthStore.getState();
      if (!user) return;

      const { data, error } = await supabase
        .from('progress_checkin_log')
        .select('*')
        .eq('user_id', user.id)
        .order('checkin_date', { ascending: false })
        .limit(limit);

      if (error) throw error;
      set({ checkinLogs: data || [] });
    } catch (error) {
      console.error('Failed to fetch checkin logs:', error);
    }
  },

  fetchMonthlyComparisons: async (monthsBack = 12) => {
    try {
      const { user } = useAuthStore.getState();
      if (!user) return;

      const { data, error } = await supabase.rpc('get_monthly_photo_comparison', {
        p_user_id: user.id,
        p_months_back: monthsBack,
      });

      if (error) throw error;
      set({ monthlyComparisons: data || [] });
    } catch (error) {
      console.error('Failed to fetch monthly comparisons:', error);
    }
  },

  checkShouldShowReminder: async () => {
    try {
      const { user } = useAuthStore.getState();
      if (!user) return;

      const { data, error } = await supabase.rpc('should_send_checkin_reminder', {
        p_user_id: user.id,
      });

      if (error) throw error;
      set({ showCheckinReminder: data === true });
    } catch (error) {
      console.error('Failed to check reminder:', error);
    }
  },

  startCheckin: async () => {
    const { user } = useAuthStore.getState();
    if (!user) throw new Error('Not authenticated');

    try {
      const { data, error } = await supabase.rpc('create_checkin_period', {
        p_user_id: user.id,
      });

      if (error) throw error;
      if (data) {
        set({ pendingCheckinId: data });
        // Create a checkin log entry for today
        await get().fetchCheckinLogs();
      }
      return data;
    } catch (error) {
      set({ error: (error as Error).message });
      return null;
    }
  },

  completeCheckin: async (checkinId, weightKg) => {
    try {
      const updates: any = { completed: true, completed_at: new Date().toISOString() };
      if (weightKg !== undefined) updates.weight_kg = weightKg;

      const { error } = await supabase
        .from('progress_checkin_log')
        .update(updates)
        .eq('id', checkinId);

      if (error) throw error;

      set({ pendingCheckinId: null, showCheckinReminder: false });
      await get().fetchCheckinLogs();
      await get().fetchMonthlyComparisons();
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  dismissReminder: () => {
    set({ showCheckinReminder: false });
  },

  // ============ GOALS/METRICS ============
  updateWeightGoal: (goal) => {
    set({ weightGoal: goal });
  },

  computeHealthMetrics: () => {
    const { weightLogs } = get();
    const profile = useAuthStore.getState().user;

    if (weightLogs.length === 0 || !profile) {
      set({
        currentWeight: null,
        weeklyAverage: null,
        weightChange: null,
        bmi: null,
        bmr: null,
        tdee: null,
        bodyFatPercentage: null,
        leanMass: null,
        fatMass: null,
        ffmi: null,
      });
      return;
    }

    const latest = weightLogs[0];
    const currentWeight = latest.weight_kg;
    const height = profile.height_cm;

    // Current weight
    set({ currentWeight });

    // Weekly average (last 7 days)
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const recentLogs = weightLogs.filter((l) => new Date(l.logged_at) >= weekAgo);
    const weeklyAvg = recentLogs.length > 0
      ? recentLogs.reduce((sum, l) => sum + l.weight_kg, 0) / recentLogs.length
      : currentWeight;
    set({ weeklyAverage: Math.round(weeklyAvg * 10) / 10 });

    // Weight change from first log
    const firstLog = weightLogs[weightLogs.length - 1];
    if (firstLog) {
      set({ weightChange: Math.round((currentWeight - firstLog.weight_kg) * 10) / 10 });
    }

    // BMI
    if (height && height > 0) {
      const heightM = height / 100;
      const bmi = currentWeight / (heightM * heightM);
      set({ bmi: Math.round(bmi * 10) / 10 });
    }

    // BMR (Mifflin-St Jeor)
    const age = profile.date_of_birth
      ? Math.floor((Date.now() - new Date(profile.date_of_birth).getTime()) / (365.25 * 24 * 60 * 60 * 1000))
      : 25;
    const gender = profile.gender || 'male';

    let bmr = 0;
    if (gender === 'male') {
      bmr = 10 * currentWeight + 6.25 * (height || 175) - 5 * age + 5;
    } else {
      bmr = 10 * currentWeight + 6.25 * (height || 165) - 5 * age - 161;
    }
    set({ bmr: Math.round(bmr) });

    // TDEE (assuming moderate activity)
    const tdee = bmr * 1.55;
    set({ tdee: Math.round(tdee) });

    // Body fat percentage (if available)
    if (latest.body_fat_pct) {
      const bodyFatPct = latest.body_fat_pct;
      set({ bodyFatPercentage: bodyFatPct });

      // Lean mass and fat mass
      const fatMass = currentWeight * (bodyFatPct / 100);
      const leanMass = currentWeight - fatMass;
      set({ fatMass: Math.round(fatMass * 10) / 10, leanMass: Math.round(leanMass * 10) / 10 });

      // FFMI (Fat-Free Mass Index)
      if (height && height > 0) {
        const heightM = height / 100;
        const ffmi = leanMass / (heightM * heightM);
        set({ ffmi: Math.round(ffmi * 10) / 10 });
      }
    }
  },

  getWeightHistory: (weeks = 52) => {
    const { weightLogs } = get();
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - weeks * 7);

    return weightLogs
      .filter((l) => new Date(l.logged_at) >= cutoff)
      .sort((a, b) => new Date(a.logged_at).getTime() - new Date(b.logged_at).getTime())
      .map((l) => ({
        date: l.logged_at,
        weight: l.weight_kg,
        bodyFat: l.body_fat_pct,
      }));
  },

  getMeasurementHistory: (type, weeks = 52) => {
    const { measurements } = get();
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - weeks * 7);

    return measurements
      .filter((m) => new Date(m.logged_at) >= cutoff && m[type] !== undefined && m[type] !== null)
      .sort((a, b) => new Date(a.logged_at).getTime() - new Date(b.logged_at).getTime())
      .map((m) => ({
        date: m.logged_at,
        value: m[type] as number,
      }));
  },

  getPhotosByType: (type) => {
    return get().photos.filter((p) => p.type === type);
  },

  getLatestPhoto: (type) => {
    const photos = get().photos.filter((p) => p.type === type);
    return photos.length > 0 ? photos[0] : null;
  },

  getPhotosByCheckin: (checkinId) => {
    return get().photos.filter((p) => p.checkin_id === checkinId);
  },

  getCurrentCheckin: () => {
    const { checkinLogs } = get();
    return checkinLogs.find(c => !c.completed) || null;
  },

  getPreviousCheckin: () => {
    const { monthlyComparisons } = get();
    return monthlyComparisons.length > 0 ? monthlyComparisons[0] : null;
  },
}));

import { useAuthStore } from './authStore';