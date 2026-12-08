// ============================================
// TRAININGSKALENDER — welke dagen heb je getraind?
// Maandweergave met bladeren naar vorige/volgende maand.
// ============================================

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Workout } from '../../types';
import { db } from '../../lib/supabase';
import { useAuthStore } from '../../stores/authStore';
import './WorkoutCalendar.css';

type DatedWorkout = Pick<Workout, 'id' | 'started_at' | 'completed_at' | 'created_at'>;
const workoutDate = (w: DatedWorkout) => w.completed_at || w.started_at || w.created_at;
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const WorkoutCalendar: React.FC<{ history: Workout[] }> = ({ history }) => {
  const { t, i18n } = useTranslation();
  const { user } = useAuthStore();
  const [offset, setOffset] = useState(0); // 0 = deze maand, -1 = vorige, +1 = volgende ... (onbeperkt)

  const base = new Date();
  const month = new Date(base.getFullYear(), base.getMonth() + offset, 1);
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const monthKey = `${year}-${monthIndex}`;

  // Trainingen van de getoonde maand rechtstreeks ophalen, zodat ook oude maanden kloppen
  // (de geschiedenis op het dashboard bevat maar de laatste 50 trainingen)
  const [monthWorkouts, setMonthWorkouts] = useState<Record<string, DatedWorkout[]>>({});
  useEffect(() => {
    if (!user || monthWorkouts[monthKey]) return;
    const from = new Date(year, monthIndex, 1);
    const to = new Date(year, monthIndex + 1, 1);
    if (from > new Date()) return; // toekomst: niets op te halen
    let cancelled = false;
    db.workouts.datesBetween(user.id, from.toISOString(), to.toISOString()).then(({ data }) => {
      if (!cancelled && data) setMonthWorkouts((m) => ({ ...m, [monthKey]: data as DatedWorkout[] }));
    });
    return () => { cancelled = true; };
  }, [user, monthKey, year, monthIndex, monthWorkouts]);

  // Welke dagen is er getraind (YYYY-MM-DD → aantal); dubbels (zelfde id) maar één keer tellen
  const trained = useMemo(() => {
    const seen = new Set<string>();
    const map = new Map<string, number>();
    for (const w of [...history, ...(monthWorkouts[monthKey] || [])]) {
      if (seen.has(w.id)) continue;
      seen.add(w.id);
      const k = dayKey(new Date(workoutDate(w)));
      map.set(k, (map.get(k) || 0) + 1);
    }
    return map;
  }, [history, monthWorkouts, monthKey]);

  // Vegen naar links/rechts om van maand te wisselen
  const touchX = useRef<number | null>(null);
  const onTouchStart = (e: React.TouchEvent) => { touchX.current = e.touches[0].clientX; };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) > 50) setOffset((o) => o + (dx < 0 ? 1 : -1));
  };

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
  const trainedThisMonth = cells.reduce((n, c) => n + (c ? trained.get(dayKey(c)) || 0 : 0), 0);
  const now = new Date();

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
    <div className="workout-calendar" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div className="calendar-head">
        <button className="cal-nav" onClick={() => setOffset((o) => o - 1)} aria-label={t('common.back')}>‹</button>
        <div className="cal-title">
          <span className="cal-month">{monthName}</span>
          <span className="cal-count">{trainedThisMonth} {t('common.workouts')}</span>
          {offset !== 0 && (
            <button className="cal-today-btn" onClick={() => setOffset(0)}>{t('charts.today')}</button>
          )}
        </div>
        <button className="cal-nav" onClick={() => setOffset((o) => o + 1)} aria-label={t('common.next')}>›</button>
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
          const isFuture = c > now && !isToday;
          return (
            <span
              key={i}
              className={`cal-cell ${count > 0 ? 'done' : ''} ${isToday ? 'today' : ''} ${isFuture ? 'future' : ''}`}
              title={count > 0 ? `${count} ${t('common.workouts')}` : ''}
            >
              <span className="cal-num">{c.getDate()}</span>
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
