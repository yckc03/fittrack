// ============================================
// EENHEDEN (kg / lb) en strikte invoer van gewicht
// In de database staat gewicht ALTIJD in kg; alleen het tonen en invoeren
// gebeurt in de eenheid die de gebruiker koos (Instellingen → Eenheden).
// ============================================

import i18n from 'i18next';
import { useAuthStore } from '../stores/authStore';

export type UnitSystem = 'metric' | 'imperial';
export const KG_PER_LB = 0.45359237;

export const kgToLb = (kg: number) => kg / KG_PER_LB;
export const lbToKg = (lb: number) => lb * KG_PER_LB;

/**
 * Strikte getal-invoer: "72", "72,4" en "72.4" zijn geldig;
 * "72abc", "7,2,4", "" of "abc" niet. Geeft null bij ongeldige invoer.
 */
export function parseDecimalInput(raw: string): number | null {
  const s = raw.trim();
  if (!/^\d{1,4}([.,]\d{1,2})?$/.test(s)) return null;
  const n = Number(s.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

/** Gewicht-invoer in de gekozen eenheid → kg (of null als ongeldig / buiten bereik). */
export function parseWeightToKg(raw: string, unit: UnitSystem): number | null {
  const n = parseDecimalInput(raw);
  if (n === null) return null;
  const kg = unit === 'imperial' ? lbToKg(n) : n;
  if (kg < 20 || kg > 400) return null;
  return Math.round(kg * 10) / 10;
}

export function useUnits() {
  const unit: UnitSystem = useAuthStore((s) => (s.user?.preferred_unit === 'imperial' ? 'imperial' : 'metric'));
  const weightUnit = unit === 'imperial' ? 'lb' : 'kg';
  /** kg-waarde tonen in de gekozen eenheid, met 1 decimaal */
  const showWeight = (kg: number | null | undefined) =>
    kg === null || kg === undefined || Number.isNaN(Number(kg))
      ? '--'
      : new Intl.NumberFormat(i18n.language || 'nl', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
          .format(unit === 'imperial' ? kgToLb(Number(kg)) : Number(kg));
  return { unit, weightUnit, showWeight };
}
