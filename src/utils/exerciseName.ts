// ============================================
// Naam van een oefening in de taal van de app
// (name = Turks, name_en = Engels, name_nl = Nederlands)
// ============================================

import { i18n } from '../lib/i18n';

type NamedExercise = { name?: string | null; name_en?: string | null; name_nl?: string | null } | null | undefined;

export const getExerciseName = (exercise: NamedExercise, fallback = ''): string => {
  if (!exercise) return fallback;
  const lang = (i18n.language || 'tr').slice(0, 2);
  if (lang === 'en' && exercise.name_en) return exercise.name_en;
  if (lang === 'nl' && exercise.name_nl) return exercise.name_nl;
  return exercise.name || exercise.name_en || exercise.name_nl || fallback;
};
