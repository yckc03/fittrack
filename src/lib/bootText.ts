// Teksten voor het laadscherm. Die verschijnen vóór i18n klaar is, dus we lezen
// de gekozen taal zelf (zelfde volgorde als i18n: opgeslagen keuze, anders toestel).
type Lang = 'nl' | 'en' | 'tr';

const TEXTS: Record<Lang, { starting: string; loading: string }> = {
  nl: { starting: 'FitTrack wordt gestart…', loading: 'Laden…' },
  en: { starting: 'Starting FitTrack…', loading: 'Loading…' },
  tr: { starting: 'FitTrack başlatılıyor…', loading: 'Yükleniyor…' },
};

export function bootLanguage(): Lang {
  try {
    const saved = localStorage.getItem('app_language');
    if (saved === 'nl' || saved === 'en' || saved === 'tr') return saved;
  } catch { /* geen opslag */ }
  const langs = (typeof navigator !== 'undefined' && (navigator.languages || [navigator.language])) || [];
  for (const l of langs) {
    const base = (l || '').toLowerCase().split('-')[0];
    if (base === 'nl' || base === 'en' || base === 'tr') return base;
  }
  return 'en';
}

export const bootText = (key: 'starting' | 'loading') => TEXTS[bootLanguage()][key];
