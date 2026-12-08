// ============================================
// PROVIDERS
// ============================================

import { bootText } from '../lib/bootText';
import React, { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { initI18n, changeLanguage, getCurrentLanguage } from '../lib/i18n';
import { useSettingsStore } from '../stores/settingsStore';
import { useAuthStore } from '../stores/authStore';
import { useWorkoutStore } from '../stores/workoutStore';
import { useProgramStore } from '../stores/programStore';
import { useProgressStore } from '../stores/progressStore';
import { useBodyStore } from '../stores/bodyStore';
import { useSocialStore } from '../stores/socialStore';
import { useAdminStore } from '../stores/adminStore';
import './Providers.css';

// Create QueryClient
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

// Theme Context
interface ThemeContextType {
  theme: 'light' | 'dark' | 'system';
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
}

const ThemeContext = createContext<ThemeContextType | null>(null);

export const ThemeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { theme, setTheme } = useSettingsStore();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
};

// Language Context
interface LanguageContextType {
  language: 'tr' | 'en' | 'nl';
  setLanguage: (language: 'tr' | 'en' | 'nl') => Promise<void>;
}

const LanguageContext = createContext<LanguageContextType | null>(null);

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isReady, setIsReady] = useState(false);
  const language = getCurrentLanguage();

  useEffect(() => {
    const init = async () => {
      await initI18n();
      // Taalkeuze in de instellingen gelijkzetten met de echte taal van de app
      useSettingsStore.setState({ language: getCurrentLanguage() });
      setIsReady(true);
    };
    init();
  }, []);

  const setLanguage = async (lang: 'tr' | 'en' | 'nl') => {
    await changeLanguage(lang);
  };

  if (!isReady) {
    return (
      <div className="app-loading">
        <div className="loading-spinner"></div>
        <p>{bootText('starting')}</p>
      </div>
    );
  }

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used within LanguageProvider');
  return context;
};

// Main App Providers
export const AppProviders: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [initialized, setInitialized] = useState(false);
  const { initialize, initializing } = useAuthStore();

  useEffect(() => {
    // Initialize auth store on app start
    let cancelled = false;
    const init = async () => {
      try {
        await initialize();
      } finally {
        if (!cancelled) setInitialized(true);
      }
    };
    init();
    return () => {
      cancelled = true;
    };
  }, [initialize]);

  // Na inloggen: offline bewaarde trainingen alsnog opslaan.
  // Na uitloggen: gegevens van de vorige gebruiker uit het geheugen wissen
  // (belangrijk als meerdere mensen hetzelfde toestel gebruiken).
  useEffect(() => {
    const syncOffline = () => {
      if (useAuthStore.getState().user) {
        useWorkoutStore.getState().syncOfflineWorkouts().catch(() => {});
      }
    };
    syncOffline();
    window.addEventListener('online', syncOffline);

    const unsubscribe = useAuthStore.subscribe((state, prev) => {
      if (state.user && !prev.user) syncOffline();
      if (!state.user && prev.user) {
        useWorkoutStore.getState().discardWorkout();
        useProgramStore.setState(useProgramStore.getInitialState(), true);
        useProgressStore.setState(useProgressStore.getInitialState(), true);
        useBodyStore.setState(useBodyStore.getInitialState(), true);
        useSocialStore.setState(useSocialStore.getInitialState(), true);
        useAdminStore.setState(useAdminStore.getInitialState(), true);
      }
    });

    return () => {
      window.removeEventListener('online', syncOffline);
      unsubscribe();
    };
  }, []);

  // Wait for auth initialization to complete
  if (!initialized || initializing) {
    return (
      <div className="app-loading">
        <div className="loading-spinner"></div>
        <p>{bootText('starting')}</p>
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <LanguageProvider>
          {children}
          <Toaster
            position="bottom-center"
            toastOptions={{
              duration: 3000,
              style: {
                background: 'var(--color-bg-card)',
                color: 'var(--color-text-primary)',
                border: '1px solid var(--color-border-primary)',
                borderRadius: 'var(--radius-lg)',
                padding: '12px 16px',
              },
              success: {
                iconTheme: {
                  primary: 'var(--color-success)',
                  secondary: 'white',
                },
              },
              error: {
                iconTheme: {
                  primary: 'var(--color-danger)',
                  secondary: 'white',
                },
              },
            }}
          />
        </LanguageProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};