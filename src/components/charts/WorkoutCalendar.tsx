// ============================================
// TRAININGSKALENDER — welke dagen heb je getraind?
// Maandweergave met bladeren naar vorige/volgende maand.
// ============================================

import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Workout } from '../../types';
import './WorkoutCalendar.css';

const workoutDate = (w: Workout) => w.completed_at || w.started_at || w.created_at;
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const WorkoutCalendar: React.FC<{ history: Workout[] }> = ({ history }) => {
  const { t, i18n } = useTranslation();
  const [offset, setOffset] = useState(0); // 0 = deze maand, -1 = vorige, ...

  const base = new Date();
  const month = new Date(base.getFullYear(), base.getMonth() + offset, 1);
  const year = month.getFullYear();
  const monthIndex = month.getMonth();

  // Welke dagen is er getraind (set van YYYY-MM-DD) + aantal per dag
  const trained = useMemo(() => {
    const map = new Map<string, number>();
    for (const w of history) {
      const d = new Date(workoutDate(w));
      const k = dayKey(d);
      map.set(k, (map.get(k) || 0) + 1);
    }
    return map;
  }, [history]);

  // Rooster opbouwen (maandag eerst)
  const firstDay = new Date(year, monthIndex, 1);
  const startWeekday = (firstDay.getDay() + 6) % 7; // ma=0
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: (Date | null)[] = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, monthIndex, d));
  while (cells.length % 7 !== 0) cells.push(null);

  const monthName = month.toLocaleDateString(i18n.language || 'tr', { month: 'long', year: 'numeric' });
  const todayKey = dayKey(new Date());
  const trainedThisMonth = cells.filter((c) => c && trained.has(dayKey(c))).length;

  // Dag-afkortingen (ma t/m zo) in de app-taal
  const weekdays = useMemo(() => {
    const ref = new Date(2024, 0, 1); // maandag
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(ref);
      d.setDate(ref.getDate() + i);
      return d.toLocaleDateString(i18n.language || 'tr', { weekday: 'short' }).slice(0, 2);
    });
  }, [i18n.language]);

  return (
    <div className="workout-calendar">
      <div className="calendar-head">
        <button className="cal-nav" onClick={() => setOffset((o) => o - 1)} aria-label={t('common.back')}>‹</button>
        <div className="cal-title">
          <span className="cal-month">{monthName}</span>
          <span className="cal-count">{trainedThisMonth} {t('common.workouts')}</span>
        </div>
        <button className="cal-nav" onClick={() => setOffset((o) => Math.min(0, o + 1))} disabled={offset >= 0} aria-label={t('common.next')}>›</button>
      </div>

      <div className="cal-grid cal-weekdays">
        {weekdays.map((w, i) => (
          <span key={i} className="cal-weekday">{w}</span>
        ))}
      </div>

      <div className="cal-grid">
        {cells.map((c, i) => {
          if (!c) return <span key={i} className="cal-cell empty" />;
          const k = dayKey(c);
          const count = trained.get(k) || 0;
          const isToday = k === todayKey;
          return (
            <span
              key={i}
              className={`cal-cell ${count > 0 ? 'done' : ''} ${isToday ? 'today' : ''}`}
              title={count > 0 ? `${count} ${t('common.workouts')}` : ''}
            >
              {c.getDate()}
              {count > 1 && <span className="cal-badge">{count}</span>}
            </span>
          );
        })}
      </div>

      <div className="cal-legend">
        <span className="cal-legend-item"><span className="cal-dot done" /> {t('charts.trained')}</span>
        <span className="cal-legend-item"><span className="cal-dot today" /> {t('charts.today')}</span>
      </div>
    </div>
  );
};
