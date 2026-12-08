// ============================================
// Naam van een oefening in de taal van de app
// (name = Turks, name_en = Engels, name_nl = Nederlands)
// ============================================

import { i18n } from '../lib/i18n';

type NamedExercise = { name?: string | null; name_en?: string | null; name_nl?: string | null } | null | undefined;

export const getExerciseName = (exercise: NamedExercise, fallback = ''): string => {
  if (!exercise) return fallback;
  const lang = (i18n.language || 'nl').slice(0, 2);
  if (lang === 'tr') return exercise.name || exercise.name_en || exercise.name_nl || fallback;
  if (lang === 'nl') return exercise.name_nl || exercise.name_en || exercise.name || fallback;
  // Engels (en elke andere taal): nooit terugvallen op Turks als er Engels is
  return exercise.name_en || exercise.name_nl || exercise.name || fallback;
};
