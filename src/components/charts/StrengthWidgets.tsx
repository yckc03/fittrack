// ============================================
// SPIER-HEATMAP, PERSOONLIJKE RECORDS (met krachtniveau) en GEWICHTSGRAFIEK
// ============================================

import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { kgToLb, useUnits } from '../../lib/units';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceLine, PieChart, Pie, Cell, Legend } from 'recharts';
import type { Workout, BodyWeightLog } from '../../types';
import { muscleSets, personalBests } from '../../lib/stats';
import { getExerciseName } from '../../utils/exerciseName';
import './ProgressCharts.css';

// ---------- Spier-heatmap ----------
// Richtlijn: ±10–20 sets per spiergroep per week is voor de meeste mensen een goede hoeveelheid.
const MUSCLES = [
  'chest', 'back', 'lats', 'shoulders', 'rear_delts', 'traps', 'biceps', 'triceps', 'forearms',
  'abs', 'obliques', 'lower_back', 'quadriceps', 'hamstrings', 'glutes', 'calves', 'adductors', 'abductors',
];

const heatColor = (sets: number) => {
  if (sets <= 0) return 'var(--color-border-primary)';
  if (sets < 6) return '#60a5fa'; // weinig
  if (sets < 10) return '#34d399'; // onderhoud
  if (sets <= 20) return '#f59e0b'; // groei
  return '#ef4444'; // erg veel
};

export const MuscleHeatmap: React.FC<{ history: Workout[]; days?: number }> = ({ history, days = 7 }) => {
  const { t } = useTranslation();
  const data = useMemo(() => muscleSets(history, days), [history, days]);
  const rows = MUSCLES.map((m) => ({ muscle: m, sets: Math.round((data[m] || 0) * 10) / 10 })).sort(
    (a, b) => b.sets - a.sets
  );
  const max = Math.max(20, ...rows.map((r) => r.sets));

  return (
    <div className="chart-card">
      <div className="muscle-heatmap">
        {rows.map((r) => (
          <div key={r.muscle} className="muscle-row">
            <span>{t(`muscles.${r.muscle}`)}</span>
            <div className="muscle-bar">
              <div
                className="muscle-bar-fill"
                style={{ width: `${Math.min(100, (r.sets / max) * 100)}%`, background: heatColor(r.sets) }}
              />
            </div>
            <span className="muscle-count">{r.sets}</span>
          </div>
        ))}
      </div>
      <div className="muscle-legend">
        <span style={{ ['--dot' as string]: '#60a5fa' }}>{t('charts.heat.low')}</span>
        <span style={{ ['--dot' as string]: '#34d399' }}>{t('charts.heat.maintain')}</span>
        <span style={{ ['--dot' as string]: '#f59e0b' }}>{t('charts.heat.grow')}</span>
        <span style={{ ['--dot' as string]: '#ef4444' }}>{t('charts.heat.high')}</span>
      </div>
      <p className="chart-footnote">{t('charts.heat.explain')}</p>
    </div>
  );
};

// ---------- Krachtniveau ----------
// Grove richtlijnen: geschatte 1RM gedeeld door lichaamsgewicht.
const STANDARDS: { match: RegExp; levels: number[] }[] = [
  { match: /bench press|bankdruk/i, levels: [0.5, 0.75, 1.0, 1.5, 2.0] },
  { match: /squat/i, levels: [0.75, 1.25, 1.5, 2.25, 2.75] },
  { match: /deadlift/i, levels: [1.0, 1.5, 2.0, 2.5, 3.0] },
  { match: /overhead press|shoulder press|schouderdruk/i, levels: [0.4, 0.55, 0.75, 1.0, 1.35] },
];
const LEVEL_KEYS = ['beginner', 'novice', 'intermediate', 'advanced', 'elite'];
const LEVEL_COLORS = ['#94a3b8', '#60a5fa', '#10b981', '#f59e0b', '#ef4444'];

const strengthLevel = (nameEn: string | undefined, e1rm: number, bodyweight: number | null) => {
  if (!nameEn || !bodyweight) return null;
  const std = STANDARDS.find((s) => s.match.test(nameEn));
  if (!std) return null;
  const ratio = e1rm / bodyweight;
  let idx = -1;
  std.levels.forEach((lvl, i) => {
    if (ratio >= lvl) idx = i;
  });
  return idx >= 0 ? idx : null;
};

export const PersonalBestsList: React.FC<{ history: Workout[]; bodyweight: number | null; limit?: number }> = ({
  history,
  bodyweight,
  limit = 8,
}) => {
  const { t, i18n } = useTranslation();
  const bests = useMemo(() => personalBests(history, i18n.language).slice(0, limit), [history, i18n.language, limit]);

  if (!bests.length) {
    return (
      <div className="chart-card">
        <p className="chart-hint">{t('charts.noDataYet')}</p>
      </div>
    );
  }

  return (
    <div className="pr-list">
      {bests.map((b, i) => {
        const level = strengthLevel(b.exercise?.name_en, b.e1rm, bodyweight);
        return (
          <div key={b.exerciseId} className="pr-item">
            <span className="pr-rank">{i + 1}</span>
            <div className="pr-info">
              <span className="pr-name">
                {getExerciseName(b.exercise, b.exerciseId)}
                {level !== null && (
                  <span className="strength-level" style={{ background: LEVEL_COLORS[level] }}>
                    {t(`charts.level.${LEVEL_KEYS[level]}`)}
                  </span>
                )}
              </span>
              <span className="pr-meta">
                {t('charts.bestSet')}: {b.bestSet} kg · {new Date(b.date).toLocaleDateString(i18n.language)}
              </span>
            </div>
            <span className="pr-value">{b.e1rm} kg</span>
          </div>
        );
      })}
      {!bodyweight && <p className="chart-footnote">{t('charts.level.needWeight')}</p>}
    </div>
  );
};

// ---------- Gewichtsgrafiek ----------
export const BodyWeightChart: React.FC<{ logs: BodyWeightLog[]; goal?: number | null; loading?: boolean }> = ({ logs, goal, loading }) => {
  const { t, i18n } = useTranslation();
  // Tonen in de gekozen eenheid (kg of lb); opgeslagen blijft alles in kg
  const { unit, weightUnit } = useUnits();
  const conv = (kg: number) => Math.round((unit === 'imperial' ? kgToLb(kg) : kg) * 10) / 10;
  const data = useMemo(
    () =>
      [...logs]
        .sort((a, b) => a.logged_at.localeCompare(b.logged_at))
        .map((l) => ({
          label: new Date(l.logged_at).toLocaleDateString(i18n.language, { day: 'numeric', month: 'short' }),
          weight: conv(Number(l.weight_kg)),
        })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [logs, i18n.language, unit]
  );
  const goalShown = goal ? conv(goal) : null;

  if (loading) {
    return (
      <div className="chart-card">
        <p className="chart-hint" role="status">{t('bodyTracking.loadingWeights')}</p>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="chart-card">
        <p className="chart-hint">{t('bodyTracking.noDataForChart')}</p>
      </div>
    );
  }

  const current = data[data.length - 1].weight;
  const change = Math.round((current - data[0].weight) * 10) / 10;

  return (
    <div className="chart-card">
      <div className="weight-chart-header">
        <strong>{current} {weightUnit}</strong>
        <span className={change < 0 ? 'positive' : ''}>
          {change > 0 ? '+' : ''}{change} {weightUnit} {t('progress.sinceStart')}
        </span>
      </div>
      {data.length > 1 && (
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="weightFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-primary)" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--color-text-tertiary)' }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fontSize: 11, fill: 'var(--color-text-tertiary)' }} tickLine={false} axisLine={false} domain={['dataMin - 2', 'dataMax + 2']} />
            <Tooltip formatter={(v) => [`${v} ${weightUnit}`, t('bodyTracking.weight')]} />
            {goalShown ? <ReferenceLine y={goalShown} stroke="#10b981" strokeDasharray="6 4" label={{ value: t('bodyTracking.targetWeight'), fontSize: 11, fill: '#10b981', position: 'insideTopRight' }} /> : null}
            <Area type="monotone" dataKey="weight" stroke="#3b82f6" strokeWidth={3} fill="url(#weightFill)" dot={{ r: 3 }} />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
};

// ---------- Welke spieren getraind (donut, in %) ----------
const DONUT_COLORS = ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6','#ec4899','#14b8a6','#f97316','#6366f1','#84cc16'];

export const MuscleDonut: React.FC<{ history: Workout[]; days?: number }> = ({ history, days = 7 }) => {
  const { t } = useTranslation();
  const data = useMemo(() => {
    const sets = muscleSets(history, days);
    const total = Object.values(sets).reduce((s, n) => s + n, 0);
    if (total === 0) return [];
    // groepeer kleine spieren onder "overig"
    const rows = Object.entries(sets)
      .map(([m, n]) => ({ muscle: m, value: n, pct: Math.round((n / total) * 100) }))
      .sort((a, b) => b.value - a.value);
    const top = rows.slice(0, 8);
    const restPct = rows.slice(8).reduce((s, r) => s + r.pct, 0);
    if (restPct > 0) top.push({ muscle: 'other', value: 0, pct: restPct });
    return top;
  }, [history, days]);

  if (data.length === 0) {
    return (
      <div className="chart-card">
        <p className="chart-hint">{t('charts.noDataYet')}</p>
      </div>
    );
  }

  return (
    <div className="chart-card">
      <ResponsiveContainer width="100%" height={260}>
        <PieChart>
          <Pie
            data={data}
            dataKey="pct"
            nameKey="muscle"
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={90}
            paddingAngle={2}
          >
            {data.map((d, i) => (
              <Cell key={d.muscle} fill={DONUT_COLORS[i % DONUT_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            formatter={((v: number, _n: unknown, p: { payload?: { muscle?: string } }) => [
              `${v}%`,
              p?.payload?.muscle === 'other' ? t('common.more') : t(`muscles.${p?.payload?.muscle}`),
            ]) as never}
          />
          <Legend formatter={(value: string) => (value === 'other' ? t('common.more') : t(`muscles.${value}`))} wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

// ---------- Volumewaarschuwing ----------
// Onderzoek (o.a. meta-analyses van Schoenfeld e.a.) wijst uit dat ongeveer
// 10-20 werksets per spiergroep per week voor de meeste mensen genoeg is;
// daarboven nemen de extra voordelen af en stijgt het blessurerisico.
const WEEKLY_UPPER = 20;
const WEEKLY_HARD = 26;

export const MuscleVolumeWarning: React.FC<{ history: Workout[] }> = ({ history }) => {
  const { t } = useTranslation();
  const over = useMemo(() => {
    const sets = muscleSets(history, 7);
    return Object.entries(sets)
      .filter(([, n]) => n > WEEKLY_UPPER)
      .map(([m, n]) => ({ muscle: m, sets: Math.round(n) }))
      .sort((a, b) => b.sets - a.sets);
  }, [history]);

  if (over.length === 0) return null;
  const severe = over.some((o) => o.sets >= WEEKLY_HARD);

  return (
    <div className={`volume-warning ${severe ? 'severe' : ''}`} role="alert">
      <span className="volume-warning-icon">{severe ? '⛔' : '⚠️'}</span>
      <div>
        <strong>{t('charts.volumeWarning.title')}</strong>
        <p>
          {over.map((o) => `${t(`muscles.${o.muscle}`)} (${o.sets})`).join(', ')}
        </p>
        <span>{t('charts.volumeWarning.text', { max: WEEKLY_UPPER })}</span>
      </div>
    </div>
  );
};

// ---------- Spierbalans: sets per spiergroep deze week t.o.v. minimum ----------
// Onderzoek (o.a. Schoenfeld-meta-analyses): ~10 werksets/week per spiergroep is
// een goed minimum voor spiergroei, 10–20 is ideaal, boven ~20 nemen voordelen af.
const WEEKLY_MIN = 10;
const WEEKLY_IDEAL_MAX = 20;

export const MuscleBalance: React.FC<{ history: Workout[] }> = ({ history }) => {
  const { t } = useTranslation();
  const rows = useMemo(() => {
    const sets = muscleSets(history, 7);
    const total = Object.values(sets).reduce((s, n) => s + n, 0);
    return Object.entries(sets)
      .map(([muscle, n]) => ({
        muscle,
        sets: Math.round(n),
        pct: total ? Math.round((n / total) * 100) : 0,
        status: n < WEEKLY_MIN ? 'low' : n > WEEKLY_IDEAL_MAX ? 'high' : 'ok',
      }))
      .sort((a, b) => b.sets - a.sets);
  }, [history]);

  if (rows.length === 0) {
    return <div className="chart-card"><p className="chart-hint">{t('charts.noDataYet')}</p></div>;
  }

  return (
    <div className="muscle-balance">
      <div className="muscle-balance-legend">
        <span><i className="dot low" /> {t('charts.balance.low')}</span>
        <span><i className="dot ok" /> {t('charts.balance.ok')}</span>
        <span><i className="dot high" /> {t('charts.balance.high')}</span>
      </div>
      {rows.map((r) => (
        <div key={r.muscle} className="muscle-row">
          <span className="muscle-row-name">{t(`muscles.${r.muscle}`)}</span>
          <div className="muscle-row-bar">
            {/* minimum-markering op ~10 sets (schaal tot 24) */}
            <span className="muscle-min-line" style={{ left: `${(WEEKLY_MIN / 24) * 100}%` }} />
            <span className={`muscle-row-fill ${r.status}`} style={{ width: `${Math.min((r.sets / 24) * 100, 100)}%` }} />
          </div>
          <span className="muscle-row-val">{r.sets} <small>· {r.pct}%</small></span>
        </div>
      ))}
      <p className="muscle-balance-hint">{t('charts.balance.hint', { min: WEEKLY_MIN, max: WEEKLY_IDEAL_MAX })}</p>
    </div>
  );
};
