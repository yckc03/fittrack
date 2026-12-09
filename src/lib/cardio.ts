// ============================================
// CARDIO — verbranding schatten met erkende formules
//
// Loopband / buiten / trapmachine / hometrainer met watt:
//   ACSM metabolic equations (ACSM's Guidelines for Exercise Testing and Prescription)
//   wandelen:  VO2 = 0,1·S + 1,8·S·G + 3,5        (S = m/min, G = helling als breuk)
//   hardlopen: VO2 = 0,2·S + 0,9·S·G + 3,5
//   fiets:     VO2 = 1,8·(W·6,12)/kg + 7          (W = watt)
//   traplopen: VO2 = 0,2·f + 1,33·1,8·H·f + 3,5   (f = treden/min, H = trede-hoogte in m)
// Crosstrainer / roeimachine: MET-waarden uit het 2024 Adult Compendium of Physical
//   Activities (Herrmann e.a.). 1 MET = 3,5 ml O2/kg/min.
// kcal per minuut = VO2 (ml/kg/min) · kg / 200   (≈ 5 kcal per liter zuurstof)
// Het zijn schattingen (bruto, rustverbruik inbegrepen), geen metingen.
// ============================================

export type CardioActivity = 'treadmill' | 'outdoor' | 'bike' | 'elliptical' | 'rower' | 'stairs';

export interface CardioSettings {
  speed?: number;        // km/u (loopband, buiten)
  incline?: number;      // % (loopband)
  mode?: 'walk' | 'run'; // loopband, buiten
  watts?: number;        // hometrainer
  effort?: 'moderate' | 'vigorous'; // crosstrainer
  rowBand?: 'lt100' | '100' | '150' | '200'; // roeimachine (watt)
  steps?: number;        // treden per minuut (trapmachine)
}

export const ACTIVITIES: { key: CardioActivity; icon: string }[] = [
  { key: 'treadmill', icon: '🏃' },
  { key: 'outdoor', icon: '🌳' },
  { key: 'bike', icon: '🚴' },
  { key: 'elliptical', icon: '⛷️' },
  { key: 'rower', icon: '🚣' },
  { key: 'stairs', icon: '🪜' },
];

export const DEFAULTS: Record<CardioActivity, CardioSettings> = {
  treadmill: { speed: 6, incline: 0, mode: 'walk' },
  outdoor: { speed: 5, mode: 'walk' },
  bike: { watts: 100 },
  elliptical: { effort: 'moderate' },
  rower: { rowBand: 'lt100' },
  stairs: { steps: 60 },
};

export const LIMITS = {
  speed: [1, 25], incline: [0, 30], watts: [25, 500], steps: [20, 180],
} as const;

const ROW_MET = { lt100: 5.0, '100': 7.5, '150': 11.0, '200': 14.0 } as const;
const ELLIPTICAL_MET = { moderate: 5.0, vigorous: 9.0 } as const;
const STEP_HEIGHT_M = 0.2;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** Zuurstofverbruik in ml/kg/min voor deze activiteit en instellingen */
export function vo2(activity: CardioActivity, s: CardioSettings, kg: number): number {
  switch (activity) {
    case 'treadmill':
    case 'outdoor': {
      const S = (clamp(s.speed ?? 5, LIMITS.speed) * 1000) / 60;
      const G = activity === 'treadmill' ? clamp(s.incline ?? 0, LIMITS.incline) / 100 : 0;
      return s.mode === 'run' ? 0.2 * S + 0.9 * S * G + 3.5 : 0.1 * S + 1.8 * S * G + 3.5;
    }
    case 'bike':
      return (1.8 * (clamp(s.watts ?? 100, LIMITS.watts) * 6.12)) / kg + 7;
    case 'stairs': {
      const f = clamp(s.steps ?? 60, LIMITS.steps);
      return 0.2 * f + 1.33 * 1.8 * STEP_HEIGHT_M * f + 3.5;
    }
    case 'elliptical':
      return ELLIPTICAL_MET[s.effort ?? 'moderate'] * 3.5;
    case 'rower':
      return ROW_MET[s.rowBand ?? 'lt100'] * 3.5;
  }
}

export const kcalPerMin = (a: CardioActivity, s: CardioSettings, kg: number) => (vo2(a, s, kg) * kg) / 200;
export const mets = (a: CardioActivity, s: CardioSettings, kg: number) => vo2(a, s, kg) / 3.5;
/** km per minuut (alleen bij lopen/wandelen) */
export const kmPerMin = (a: CardioActivity, s: CardioSettings) =>
  a === 'treadmill' || a === 'outdoor' ? clamp(s.speed ?? 0, LIMITS.speed) / 60 : 0;
