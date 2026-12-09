// ============================================
// GRAFIEKEN: krachtverloop per oefening + volume per week
// ============================================

import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type { Workout } from '../../types';
import { exerciseHistory, exerciseSessions, trainedExercises, weeklyVolume } from '../../lib/stats';
import { getExerciseName } from '../../utils/exerciseName';
import './ProgressCharts.css';

const PRIMARY = 'var(--color-primary)';
const SECONDARY = '#10b981';

const tooltipStyle = {
  background: 'var(--color-bg-card)',
  border: '1px solid var(--color-border-primary)',
  borderRadius: 12,
  fontSize: 13,
};

// ---------- Krachtverloop per oefening ----------
export const ExerciseProgressChart: React.FC<{ history: Workout[] }> = ({ history }) => {
  const { t, i18n } = useTranslation();
  const exercises = useMemo(() => trainedExercises(history), [history]);
  const [selected, setSelected] = useState<string>('');
  const [metric, setMetric] = useState<'e1rm' | 'maxWeight' | 'volume'>('e1rm');

  useEffect(() => {
    if (!selected && exercises.length) setSelected(exercises[0].id);
  }, [exercises, selected]);

  const points = useMemo(
    () => (selected ? exerciseHistory(history, selected, i18n.language) : []),
    [history, selected, i18n.language]
  );
  const sessions = useMemo(() => (selected ? exerciseSessions(history, selected) : []), [history, selected]);

  if (!exercises.length) {
    return (
      <div className="chart-card chart-empty">
        <p>{t('charts.noDataYet')}</p>
      </div>
    );
  }

  const first = points[0]?.[metric] || 0;
  const last = points[points.length - 1]?.[metric] || 0;
  const best = Math.max(0, ...points.map((p) => p[metric]));
  const diff = Math.round((last - first) * 10) / 10;
  const unit = 'kg';

  return (
    <div className="chart-card">
      <div className="chart-controls">
        <select className="chart-select" value={selected} onChange={(e) => setSelected(e.target.value)} aria-label={t('charts.exercise')}>
          {exercises.map((ex) => (
            <option key={ex.id} value={ex.id}>
              {getExerciseName(ex.exercise, ex.id)} ({ex.sessions}×)
            </option>
          ))}
        </select>
        <div className="chart-tabs" role="tablist">
          {(['e1rm', 'maxWeight', 'volume'] as const).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={metric === m}
              className={`chart-tab ${metric === m ? 'active' : ''}`}
              onClick={() => setMetric(m)}
            >
              {t(`charts.metric.${m}`)}
            </button>
          ))}
        </div>
      </div>

      <div className="chart-summary">
        <div>
          <span className="chart-summary-label">{t('charts.current')}</span>
          <strong>{last} {unit}</strong>
        </div>
        <div>
          <span className="chart-summary-label">{t('charts.best')}</span>
          <strong>{best} {unit}</strong>
        </div>
        <div>
          <span className="chart-summary-label">{t('charts.change')}</span>
          <strong className={diff > 0 ? 'positive' : diff < 0 ? 'negative' : ''}>
            {diff > 0 ? '+' : ''}{diff} {unit}
          </strong>
        </div>
      </div>

      {points.length < 2 ? (
        <p className="chart-hint">{t('charts.needTwoSessions')}</p>
      ) : (
        <div className="chart-area">
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={points} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-primary)" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--color-text-tertiary)' }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--color-text-tertiary)' }} tickLine={false} axisLine={false} domain={['auto', 'auto']} />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(v) => [`${v} ${unit}`, t(`charts.metric.${metric}`)]}
                labelFormatter={(_, payload) => {
                  const p = payload?.[0]?.payload as { label: string; bestSet: string } | undefined;
                  return p ? `${p.label} · ${t('charts.bestSet')}: ${p.bestSet} kg` : '';
                }}
              />
              <Line type="monotone" dataKey={metric} stroke={PRIMARY} strokeWidth={3} dot={{ r: 4, fill: PRIMARY }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      {metric === 'e1rm' && <p className="chart-footnote">{t('charts.e1rmExplain')}</p>}

      {sessions.length > 0 && (
        <div className="session-list">
          <h4 className="session-list-title">{t('charts.recentSessions')}</h4>
          {sessions.map((sess, i) => {
            const older = sessions[i + 1];
            const delta = older ? Math.round((sess.topWeight - older.topWeight) * 10) / 10 : null;
            return (
              <div key={sess.date + i} className="session-row">
                <div className="session-main">
                  <span className="session-date">
                    {new Date(sess.date).toLocaleDateString(i18n.language, { day: 'numeric', month: 'short' })}
                  </span>
                  <span className="session-sets">{sess.sets.map((st) => `${st.weight_kg}×${st.reps}`).join(' · ')}</span>
                </div>
                {delta !== null && (
                  <span className={`session-delta ${delta > 0 ? 'positive' : delta < 0 ? 'negative' : ''}`}>
                    {delta > 0 ? `+${delta} kg` : delta < 0 ? `${delta} kg` : t('charts.sameWeight')}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ---------- Volume per week ----------
export const WeeklyVolumeChart: React.FC<{ history: Workout[]; weeks?: number }> = ({ history, weeks = 8 }) => {
  const { t, i18n } = useTranslation();
  const data = useMemo(() => weeklyVolume(history, weeks, i18n.language), [history, weeks, i18n.language]);
  const total = data.reduce((s, d) => s + d.volume, 0);

  return (
    <div className="chart-card">
      {total === 0 ? (
        <p className="chart-hint">{t('charts.noDataYet')}</p>
      ) : (
        <div className="chart-area">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={data} margin={{ top: 10, right: 12, left: -6, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-primary)" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--color-text-tertiary)' }} tickLine={false} axisLine={false} />
              <YAxis
                tick={{ fontSize: 11, fill: 'var(--color-text-tertiary)' }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(v, name) =>
                  name === 'volume' ? [`${Number(v).toLocaleString()} kg`, t('charts.volume')] : [v, t('charts.sets')]
                }
                labelFormatter={(l) => `${t('charts.weekOf')} ${l}`}
              />
              <Bar dataKey="volume" fill={SECONDARY} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
