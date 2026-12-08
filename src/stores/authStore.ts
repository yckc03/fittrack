// ============================================
// AUTH STORE (Zustand)
// ============================================

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { supabase, auth } from '../lib/supabase';
import type { Session } from '@supabase/supabase-js';
import type { UserProfile, UserSettings } from '../types';

const AUTH_TIMEOUT_MS = 8000;

// Eén gedeelde luisteraar voor de hele app
let authSubscription: { unsubscribe: () => void } | null = null;

// Belooft binnen `ms` te antwoorden, anders een duidelijke fout
const withTimeout = <T,>(promise: PromiseLike<T>, ms: number, message: string): Promise<T> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), ms);
  });
  return Promise.race([Promise.resolve(promise), timeout]).finally(() => clearTimeout(timer));
};


// Na uitloggen: lokale gegevens van dit account wissen en de app volledig herladen,
// zodat een volgend account op hetzelfde toestel nooit (even) andermans gegevens ziet.
function resetAfterSignOut() {
  try {
    ['active_workout_v1', 'active_program_id', 'fittrack_rest_timer'].forEach((k) => localStorage.removeItem(k));
  } catch { /* geen opslag */ }
  if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
    window.location.replace('/login');
  }
}

type SetAuth = (partial: Partial<Pick<AuthState, 'user' | 'session' | 'settings' | 'greetingName'>>) => void;

// Profiel + instellingen ophalen voor een ingelogde gebruiker.
// Supabase gooit geen fout maar geeft { error } terug: die controleren we expliciet.
const loadProfile = async (session: Session, set: SetAuth) => {
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', session.user.id)
    .maybeSingle();

  if (error) {
    console.error('Profiel laden mislukt:', error.message, '(code ' + error.code + ')');
    set({ user: null, session });
    return;
  }
  if (!profile) {
    console.error('Geen profiel gevonden voor deze gebruiker. Bestaat de profiles-rij / trigger?');
    set({ user: null, session });
    return;
  }

  // Hoe wil de gebruiker aangesproken worden? (opgeslagen in de account-metadata)
  // undefined = nog nooit gevraagd, '' = liever zonder naam
  const meta = (session.user.user_metadata || {}) as { greeting_name?: string };
  set({ user: profile as UserProfile, session, greetingName: meta.greeting_name });

  const { data: settings, error: settingsError } = await supabase
    .from('user_settings')
    .select('*')
    .eq('user_id', profile.id)
    .maybeSingle();
  if (settingsError) console.warn('Instellingen laden mislukt:', settingsError.message);
  if (settings) set({ settings: settings as UserSettings });
};

interface AuthState {
  user: UserProfile | null;
  session: unknown | null;
  settings: UserSettings | null;
  loading: boolean;
  initializing: boolean;

  // Actions
  initialize: () => Promise<void>;
  signUp: (email: string, password: string, metadata?: Record<string, string>) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: Error | null }>;
  updatePassword: (password: string) => Promise<{ error: Error | null }>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<{ error: Error | null }>;
  updateSettings: (updates: Partial<UserSettings>) => Promise<{ error: Error | null }>;
  fetchSettings: () => Promise<void>;
  refreshSession: () => Promise<void>;
  greetingName?: string;
  setGreetingName: (name: string) => Promise<{ error: Error | null }>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      session: null,
      settings: null,
      loading: false,
      initializing: true,
      greetingName: undefined,

      setGreetingName: async (name) => {
        const clean = name.trim().slice(0, 30);
        set({ greetingName: clean });
        const { error } = await supabase.auth.updateUser({ data: { greeting_name: clean } });
        return { error: error ? new Error(error.message) : null };
      },

      initialize: async () => {
        set({ initializing: true });

        try {
          // getSession leest de opgeslagen sessie; time-out als vangnet
          const { data: { session } } = await withTimeout(
            supabase.auth.getSession(),
            AUTH_TIMEOUT_MS,
            'Sessie controleren duurt te lang'
          );

          if (session?.user) {
            await withTimeout(loadProfile(session, set), AUTH_TIMEOUT_MS, 'Profiel laden duurt te lang');
          } else {
            set({ user: null, session: null, settings: null, greetingName: undefined });
          }
        } catch (error) {
          console.error('Auth initialization error:', error);
          set({ user: null, session: null, settings: null, greetingName: undefined });
        } finally {
          // Het laadscherm verdwijnt ALTIJD, ook bij een fout
          set({ initializing: false });
        }

        // Luisteraar maar één keer registreren (StrictMode roept effects dubbel aan)
        if (!authSubscription) {
          const { data } = supabase.auth.onAuthStateChange((event, session) => {
            // Geen await op Supabase-calls BINNEN deze callback: dat kan vastlopen.
            // Daarom het profiel laden via setTimeout (na de callback).
            if ((event === 'SIGNED_IN' || event === 'USER_UPDATED') && session?.user) {
              setTimeout(() => {
                loadProfile(session, set).catch((err) =>
                  console.error('Profiel laden na inloggen mislukt:', err)
                );
              }, 0);
            } else if (event === 'SIGNED_OUT') {
              set({ user: null, session: null, settings: null, greetingName: undefined });
              resetAfterSignOut();
            } else if (event === 'TOKEN_REFRESHED' && session) {
              set({ session });
            }
          });
          authSubscription = data.subscription;
        }
      },

      signUp: async (email, password, metadata) => {
        set({ loading: true });
        try {
          const { error } = await auth.signUp(email, password, metadata);
          if (error) return { error: new Error(error.message) };
          return { error: null };
        } catch (error) {
          return { error: error as Error };
        } finally {
          set({ loading: false });
        }
      },

      signIn: async (email, password) => {
        set({ loading: true });
        try {
          const { error } = await auth.signIn(email, password);
          if (error) return { error: new Error(error.message) };
          return { error: null };
        } catch (error) {
          return { error: error as Error };
        } finally {
          set({ loading: false });
        }
      },

      signOut: async () => {
        set({ loading: true });
        try {
          await auth.signOut();
          set({ user: null, session: null, settings: null, greetingName: undefined });
          resetAfterSignOut();
        } catch (error) {
          console.error('Sign out error:', error);
        } finally {
          set({ loading: false });
        }
      },

      resetPassword: async (email) => {
        try {
          const { error } = await auth.resetPassword(email);
          if (error) return { error: new Error(error.message) };
          return { error: null };
        } catch (error) {
          return { error: error as Error };
        }
      },

      updatePassword: async (password) => {
        try {
          const { error } = await auth.updatePassword(password);
          if (error) return { error: new Error(error.message) };
          return { error: null };
        } catch (error) {
          return { error: error as Error };
        }
      },

      updateProfile: async (updates) => {
        const { user } = get();
        if (!user) return { error: new Error('Not authenticated') };

        try {
          const { error } = await supabase
            .from('profiles')
            .update({ ...updates, updated_at: new Date().toISOString() })
            .eq('id', user.id);

          if (error) return { error: new Error(error.message) };

          set({ user: { ...user, ...updates } });
          return { error: null };
        } catch (error) {
          return { error: error as Error };
        }
      },

      updateSettings: async (updates) => {
        const { user, settings } = get();
        if (!user) return { error: new Error('Not authenticated') };

        try {
          const newSettings = { ...settings, ...updates, user_id: user.id, updated_at: new Date().toISOString() } as UserSettings;
          const { error } = await supabase.from('user_settings').upsert(newSettings, { onConflict: 'user_id' });

          if (error) return { error: new Error(error.message) };

          set({ settings: newSettings });
          return { error: null };
        } catch (error) {
          return { error: error as Error };
        }
      },

      fetchSettings: async () => {
        const { user } = get();
        if (!user) return;

        try {
          const { data } = await supabase
            .from('user_settings')
            .select('*')
            .eq('user_id', user.id)
            .single();

          if (data) set({ settings: data });
        } catch (error) {
          console.error('Fetch settings error:', error);
        }
      },

      refreshSession: async () => {
        const { data: { session } } = await supabase.auth.refreshSession();
        if (session) set({ session });
      },
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: () => ({
        // Don't persist session/user - they're restored from Supabase
      }),
    }
  )
);