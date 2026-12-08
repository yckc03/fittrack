// ============================================
// CALORIEËN BEREKENEN (schatting)
// Mifflin-St Jeor (rustverbruik) × activiteit = dagelijks verbruik.
// Doel: afvallen (−500), behouden, aankomen (+300). Eiwit 1,8 g/kg,
// vet 25% van de kcal, rest koolhydraten. Gebruikt profielgegevens als die er zijn.
// ============================================

import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../stores/authStore';
import { useBodyStore } from '../stores/bodyStore';
import { parseDecimalInput } from '../lib/units';
import './KcalCalculator.css';

type Sex = 'male' | 'female';
type Goal = 'lose' | 'maintain' | 'gain';
const ACTIVITY = [
  { key: 'sedentary', factor: 1.2 },
  { key: 'light', factor: 1.375 },
  { key: 'moderate', factor: 1.55 },
  { key: 'active', factor: 1.725 },
  { key: 'veryActive', factor: 1.9 },
] as const;

const ageFrom = (dob?: string) => {
  if (!dob) return '';
  const d = new Date(dob);
  if (isNaN(d.getTime())) return '';
  const now = new Date();
  let a = now.getFullYear() - d.getFullYear();
  if (now < new Date(now.getFullYear(), d.getMonth(), d.getDate())) a--;
  return a > 0 && a < 120 ? String(a) : '';
};

export const KcalCalculator: React.FC = () => {
  const { t, i18n } = useTranslation();
  const fmt = (n: number) => n.toLocaleString(i18n.language || 'nl');
  const user = useAuthStore((s) => s.user);
  const currentWeight = useBodyStore((s) => s.currentWeight);

  const [sex, setSex] = useState<Sex>(user?.gender === 'female' ? 'female' : 'male');
  const [age, setAge] = useState(ageFrom(user?.date_of_birth));
  const [height, setHeight] = useState(user?.height_cm ? String(user.height_cm) : '');
  const [weight, setWeight] = useState(currentWeight ? String(currentWeight).replace('.', ',') : '');
  const [activity, setActivity] = useState<typeof ACTIVITY[number]['key']>('moderate');
  const [goal, setGoal] = useState<Goal>('maintain');

  const result = useMemo(() => {
    const a = parseDecimalInput(age), h = parseDecimalInput(height), w = parseDecimalInput(weight);
    if (a === null || h === null || w === null || a < 14 || a > 100 || h < 120 || h > 230 || w < 30 || w > 300) return null;
    const bmr = 10 * w + 6.25 * h - 5 * a + (sex === 'male' ? 5 : -161);
    const tdee = bmr * (ACTIVITY.find((x) => x.key === activity)?.factor ?? 1.55);
    const target = tdee + (goal === 'lose' ? -500 : goal === 'gain' ? 300 : 0);
    // Nooit onder een veilig minimum adviseren
    const safeTarget = Math.max(target, sex === 'male' ? 1500 : 1200);
    const protein = Math.round(w * 1.8);
    const fat = Math.round((safeTarget * 0.25) / 9);
    const carbs = Math.max(0, Math.round((safeTarget - protein * 4 - fat * 9) / 4));
    return { bmr: Math.round(bmr), tdee: Math.round(tdee), target: Math.round(safeTarget), clamped: safeTarget > target, protein, fat, carbs };
  }, [age, height, weight, sex, activity, goal]);

  return (
    <div className="kcal">
      <p className="kcal-intro">{t('kcal.intro')}</p>

      <div className="kcal-row two">
        <div className="kcal-seg">
          {(['male', 'female'] as Sex[]).map((s) => (
            <button key={s} className={sex === s ? 'active' : ''} onClick={() => setSex(s)}>{t(`kcal.${s}`)}</button>
          ))}
        </div>
      </div>

      <div className="kcal-row three">
        <label>{t('kcal.age')}<input className="form-input" inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value)} placeholder="25" /></label>
        <label>{t('kcal.height')}<input className="form-input" inputMode="decimal" value={height} onChange={(e) => setHeight(e.target.value)} placeholder="180" /></label>
        <label>{t('kcal.weight')}<input className="form-input" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="75" /></label>
      </div>

      <label className="kcal-label">{t('kcal.activity')}
        <select className="form-input" value={activity} onChange={(e) => setActivity(e.target.value as typeof activity)}>
          {ACTIVITY.map((x) => <option key={x.key} value={x.key}>{t(`kcal.act.${x.key}`)}</option>)}
        </select>
      </label>

      <div className="kcal-seg goal">
        {(['lose', 'maintain', 'gain'] as Goal[]).map((g) => (
          <button key={g} className={goal === g ? 'active' : ''} onClick={() => setGoal(g)}>{t(`kcal.goal.${g}`)}</button>
        ))}
      </div>

      {result ? (
        <div className="kcal-result">
          <div className="kcal-big">
            <span className="kcal-num">{fmt(result.target)}</span>
            <span className="kcal-unit">{t('kcal.perDay')}</span>
          </div>
          <div className="kcal-macros">
            <div><strong>{result.protein} g</strong><span>{t('kcal.protein')}</span></div>
            <div><strong>{result.carbs} g</strong><span>{t('kcal.carbs')}</span></div>
            <div><strong>{result.fat} g</strong><span>{t('kcal.fat')}</span></div>
          </div>
          <p className="kcal-small">
            {t('kcal.bmr')}: {fmt(result.bmr)} kcal · {t('kcal.tdee')}: {fmt(result.tdee)} kcal
          </p>
          {result.clamped && <p className="kcal-small warn">{t('kcal.minimumNote')}</p>}
        </div>
      ) : (
        <p className="kcal-empty">{t('kcal.fillIn')}</p>
      )}

      <p className="kcal-disclaimer">ℹ️ {t('kcal.disclaimer')}</p>
    </div>
  );
};
