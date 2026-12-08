// ============================================
// CALORIEËN BEREKENEN (schatting)
// Wetenschappelijke basis (bronnen ook in de app onder "Waarop is dit gebaseerd?"):
// - Rustverbruik: Mifflin-St Jeor; meest betrouwbare formule volgens Frankenfield e.a. 2005.
// - × activiteitsfactor (1,2–1,9) = totaal dagverbruik.
// - Afvallen: −500 kcal/dag (≈0,5 kg/week; binnen 0,5–1% lichaamsgewicht/week, Helms e.a. 2014).
// - Aankomen: +10% (ondergrens van 10–20% surplus; Iraki e.a. 2019).
// - Eiwit: 1,6 g/kg (Morton e.a. 2018), bij afvallen 2,0 g/kg.
// - Vet: 25% van de energie (EFSA: 20–35%). Rest: koolhydraten.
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
    const target = goal === 'lose' ? tdee - 500 : goal === 'gain' ? tdee * 1.1 : tdee;
    // Nooit onder een veilig minimum adviseren
    const safeTarget = Math.max(target, sex === 'male' ? 1500 : 1200);
    const protein = Math.round(w * (goal === 'lose' ? 2.0 : 1.6));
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

      <details className="kcal-sources">
        <summary>📚 {t('kcal.basisTitle')}</summary>
        <ul>
          <li>{t('kcal.basis.bmr')} <a href="https://pubmed.ncbi.nlm.nih.gov/15883556/" target="_blank" rel="noopener noreferrer">Frankenfield e.a., J Am Diet Assoc 2005</a></li>
          <li>{t('kcal.basis.activity')}</li>
          <li>{t('kcal.basis.lose')} <a href="https://pubmed.ncbi.nlm.nih.gov/24864135/" target="_blank" rel="noopener noreferrer">Helms e.a., JISSN 2014</a></li>
          <li>{t('kcal.basis.gain')} <a href="https://pubmed.ncbi.nlm.nih.gov/31247944/" target="_blank" rel="noopener noreferrer">Iraki e.a., Sports 2019</a></li>
          <li>{t('kcal.basis.protein')} <a href="https://pubmed.ncbi.nlm.nih.gov/28698222/" target="_blank" rel="noopener noreferrer">Morton e.a., Br J Sports Med 2018</a></li>
          <li>{t('kcal.basis.fat')} <a href="https://www.efsa.europa.eu/en/press/news/nda100326" target="_blank" rel="noopener noreferrer">EFSA 2010</a></li>
        </ul>
      </details>

      <p className="kcal-disclaimer">ℹ️ {t('kcal.disclaimer')}</p>
    </div>
  );
};
