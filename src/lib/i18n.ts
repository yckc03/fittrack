// ============================================
// I18N CONFIGURATION
// ============================================

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

// Import translation files
import tr from '../locales/tr.json';
import en from '../locales/en.json';
import nl from '../locales/nl.json';

const resources = {
  tr: { translation: tr },
  en: { translation: en },
  nl: { translation: nl },
};

const supportedLanguages = ['tr', 'en', 'nl'] as const;
type SupportedLanguage = typeof supportedLanguages[number];

// Get device language using browser-compatible navigator.language
const getDeviceLanguage = (): SupportedLanguage => {
  // Check navigator.languages (array of preferred languages)
  const languages = navigator.languages || [navigator.language];

  for (const lang of languages) {
    const langCode = lang.toLowerCase();

    // Direct match
    if (supportedLanguages.includes(langCode as SupportedLanguage)) {
      return langCode as SupportedLanguage;
    }

    // Check for partial matches (e.g., 'tr-TR' -> 'tr', 'nl-NL' -> 'nl')
    const baseLang = langCode.split('-')[0];
    if (baseLang && supportedLanguages.includes(baseLang as SupportedLanguage)) {
      return baseLang as SupportedLanguage;
    }
  }

  return 'en'; // Default fallback
};

// Initialize i18n
export const initI18n = async (): Promise<void> => {
  const deviceLanguage = getDeviceLanguage();
  const savedLanguage = localStorage.getItem('app_language') as SupportedLanguage | null;
  const initialLanguage = savedLanguage || deviceLanguage;

  await i18n
    .use(initReactI18next)
    .init({
      resources,
      lng: initialLanguage,
      fallbackLng: 'en',
      supportedLngs: supportedLanguages,

      interpolation: {
        escapeValue: false,
      },

      react: {
        useSuspense: false,
      },

      detection: {
        order: ['localStorage', 'navigator'],
        caches: ['localStorage'],
      },
    });

  // Save to localStorage when language changes
  i18n.on('languageChanged', (lng) => {
    localStorage.setItem('app_language', lng);
  });
};

// Helper to change language
export const changeLanguage = async (lng: SupportedLanguage): Promise<void> => {
  await i18n.changeLanguage(lng);
  localStorage.setItem('app_language', lng);
};

// Get current language
export const getCurrentLanguage = (): SupportedLanguage => {
  return i18n.language as SupportedLanguage;
};

// Get available languages
export const getAvailableLanguages = (): { code: SupportedLanguage; name: string; nativeName: string }[] => [
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe' },
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands' },
];

// Translation function for use outside React components
export const t = i18n.t.bind(i18n);

export { i18n };
export type { SupportedLanguage };