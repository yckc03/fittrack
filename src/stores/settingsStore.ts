// ============================================
// SETTINGS STORE (Zustand)
// App preferences, theme, units, notifications
// ============================================

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { changeLanguage, getCurrentLanguage } from '../lib/i18n';
import { db } from '../lib/supabase';
import type { UserSettings } from '../types';

interface SettingsState {
  settings: UserSettings | null;
  theme: 'light' | 'dark' | 'system';
  language: 'tr' | 'en' | 'nl';
  loading: boolean;
  error: string | null;

  // Actions
  fetchSettings: () => Promise<void>;
  updateSettings: (updates: Partial<UserSettings>) => Promise<void>;
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  setLanguage: (language: 'tr' | 'en' | 'nl') => void;
  setUnits: (units: 'metric' | 'imperial') => void;
  toggleNotifications: (type: 'push' | 'email') => void;
  toggleHapticFeedback: () => void;
  toggleRestTimerSound: () => void;
  toggleAutoRestTimer: () => void;
  updateDefaultRest: (seconds: number) => void;
  updatePlateCalculator: (enabled: boolean, barWeight?: number, plates?: number[]) => void;
  updateDateFormat: (format: UserSettings['date_format']) => void;
  updateTimeFormat: (format: UserSettings['time_format']) => void;
  toggleShareWorkouts: () => void;
  toggleShareBodyStats: () => void;
  resetToDefaults: () => Promise<void>;
}

const defaultSettings: UserSettings = {
  id: '',
  user_id: '',
  notifications_push: true,
  notifications_email: false,
  rest_timer_sound: true,
  haptic_feedback: true,
  auto_rest_timer: true,
  default_rest_seconds: 90,
  plate_calculator_enabled: true,
  bar_weight_kg: 20,
  available_plates_kg: [1.25, 2.5, 5, 10, 15, 20, 25],
  language: 'tr',
  theme: 'system',
  date_format: 'DD.MM.YYYY',
  time_format: '24h',
  share_workouts_by_default: false,
  share_body_stats_by_default: false,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      settings: null,
      theme: 'system',
      language: 'tr',
      loading: false,
      error: null,

      fetchSettings: async () => {
        set({ loading: true, error: null });
        try {
          const { user } = useAuthStore.getState();
          if (!user) throw new Error('Not authenticated');

          const { data, error } = await db.settings.get(user.id);
          if (error && error.code !== 'PGRST116') throw error; // PGRST116 = no rows

          if (data) {
            const settings = data as UserSettings;
            // De taal die de gebruiker koos (op het inlogscherm / in de instellingen)
            // wint ALTIJD van de opgeslagen standaardtaal. Vroeger sprong de app
            // na het inloggen terug naar Turks.
            const activeLang = getCurrentLanguage();
            set({ settings: { ...settings, language: activeLang }, theme: settings.theme, language: activeLang });
            document.documentElement.setAttribute('data-theme', settings.theme || 'system');
            // Afwijkende keuze onthouden in de database
            if (settings.language !== activeLang) {
              Promise.resolve(db.settings.upsert({ ...settings, language: activeLang })).catch(() => {});
            }
          } else {
            // Create default settings
            const newSettings = { ...defaultSettings, user_id: user.id };
            const { data: created } = await db.settings.upsert(newSettings);
            if (created) {
              const createdSettings = created as UserSettings;
              set({ settings: createdSettings, theme: createdSettings.theme, language: createdSettings.language });
            }
          }
        } catch (error) {
          set({ error: (error as Error).message });
        } finally {
          set({ loading: false });
        }
      },

      updateSettings: async (updates) => {
        const { settings } = get();
        if (!settings) return;

        try {
          const newSettings = { ...settings, ...updates, updated_at: new Date().toISOString() };
          const { error } = await db.settings.upsert(newSettings);
          if (error) throw error;

          set({ settings: newSettings });
        } catch (error) {
          set({ error: (error as Error).message });
        }
      },

      setTheme: (theme) => {
        set({ theme });
        get().updateSettings({ theme });
        // Apply to document
        document.documentElement.setAttribute('data-theme', theme);
      },

      setLanguage: (language) => {
        set({ language });
        // De taal van de app echt wisselen (dit gebeurde vroeger niet)
        changeLanguage(language).catch((err) => console.error('Taal wisselen mislukt:', err));
        get().updateSettings({ language });
      },

      setUnits: (_units) => {
        // preferred_unit is in UserProfile, not UserSettings
        // This would need to update the user profile instead
        console.log('Unit preference change requested:', _units);
      },

      toggleNotifications: (type) => {
        const { settings } = get();
        if (!settings) return;
        get().updateSettings({ [`notifications_${type}`]: !settings[`notifications_${type}`] });
      },

      toggleHapticFeedback: () => {
        const { settings } = get();
        if (!settings) return;
        get().updateSettings({ haptic_feedback: !settings.haptic_feedback });
      },

      toggleRestTimerSound: () => {
        const { settings } = get();
        if (!settings) return;
        get().updateSettings({ rest_timer_sound: !settings.rest_timer_sound });
      },

      toggleAutoRestTimer: () => {
        const { settings } = get();
        if (!settings) return;
        get().updateSettings({ auto_rest_timer: !settings.auto_rest_timer });
      },

      updateDefaultRest: (seconds) => {
        get().updateSettings({ default_rest_seconds: seconds });
      },

      updatePlateCalculator: (enabled, barWeight, plates) => {
        const updates: Partial<UserSettings> = { plate_calculator_enabled: enabled };
        if (barWeight !== undefined) updates.bar_weight_kg = barWeight;
        if (plates !== undefined) updates.available_plates_kg = plates;
        get().updateSettings(updates);
      },

      updateDateFormat: (format) => {
        get().updateSettings({ date_format: format });
      },

      updateTimeFormat: (format) => {
        get().updateSettings({ time_format: format });
      },

      toggleShareWorkouts: () => {
        const { settings } = get();
        if (!settings) return;
        get().updateSettings({ share_workouts_by_default: !settings.share_workouts_by_default });
      },

      toggleShareBodyStats: () => {
        const { settings } = get();
        if (!settings) return;
        get().updateSettings({ share_body_stats_by_default: !settings.share_body_stats_by_default });
      },

      resetToDefaults: async () => {
        const { user } = useAuthStore.getState();
        if (!user) return;

        try {
          const newSettings = { ...defaultSettings, user_id: user.id };
          const { error } = await db.settings.upsert(newSettings);
          if (error) throw error;

          set({ settings: newSettings, theme: 'system', language: 'tr' });
          document.documentElement.setAttribute('data-theme', 'system');
        } catch (error) {
          set({ error: (error as Error).message });
        }
      },
    }),
    {
      name: 'settings-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        theme: state.theme,
        language: state.language,
      }),
    }
  )
);

import { useAuthStore } from './authStore';