// ============================================
// DASHBOARD SCREEN
// ============================================

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useAuthStore } from '../stores/authStore';
import { useCardioStore } from '../stores/cardioStore';
import { useWorkoutStore } from '../stores/workoutStore';
import { useProgramStore } from '../stores/programStore';
import { useProgressStore } from '../stores/progressStore';
import { useUnits } from '../lib/units';
import { useBodyStore } from '../stores/bodyStore';
import { StatCard } from '../components/StatCard';
import { WorkoutCard } from '../components/WorkoutCard';
import { WorkoutCalendar } from '../components/charts/WorkoutCalendar';
import './DashboardScreen.css';

export const DashboardScreen: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { user, greetingName, setGreetingName } = useAuthStore();
  const navigate = useNavigate();
  const { history, fetchHistory, deleteWorkout, startWorkout } = useWorkoutStore();
  const { sessions: cardioLog, fetch: fetchCardio } = useCardioStore();
  useEffect(() => { fetchCardio(); }, [fetchCardio]);
  const [workoutToDelete, setWorkoutToDelete] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const { activeProgramId, programs, fetchPrograms, setActiveProgram } = useProgramStore();
  const { weeklyStats, fetchWeeklyStats } = useProgressStore();
  const { currentWeight, weightGoal, weightLogs, fetchWeightLogs } = useBodyStore();
  const { weightUnit, showWeight } = useUnits();
  const { streaks, fetchStreaks } = useProgressStore();

  // Load data on mount
  useEffect(() => {
    fetchHistory();
    fetchPrograms();
    fetchWeeklyStats(4);
    fetchWeightLogs();
    fetchStreaks();
  }, [fetchHistory, fetchPrograms, fetchWeeklyStats, fetchWeightLogs, fetchStreaks]);

  // Voornaam voor de begroeting (valt terug op het begin van het e-mailadres)
  // Voornaam uit de naam die de gebruiker zelf opgaf bij registratie (geen e-mail-prefix)
  const firstName = user?.full_name?.trim().split(/\s+/)[0] || '';
  // Zelf gekozen aanspreeknaam gaat voor; '' = liever zonder naam
  const displayName = greetingName === undefined ? firstName : greetingName;
  const [nameDraft, setNameDraft] = useState('');

  // Get active program
  const activeProgram = programs.find((p) => p.id === activeProgramId);

  // Bepaal automatisch welke dag vandaag aan de beurt is: de dag ná de laatst
  // getrainde dag van dit programma (cyclisch). Zo hoeft de gebruiker enkel op Start te drukken.
  const sortedDays = [...(activeProgram?.days || [])].sort((a, b) => a.day_order - b.day_order);
  const suggestedDay = (() => {
    if (!sortedDays.length) return null;
    const lastMatch = history.find((w) => sortedDays.some((d) => d.name === w.name));
    if (!lastMatch) return sortedDays[0];
    const idx = sortedDays.findIndex((d) => d.name === lastMatch.name);
    return sortedDays[(idx + 1) % sortedDays.length];
  })();

  const startDay = async (program: typeof activeProgram, day: NonNullable<typeof suggestedDay>) => {
    if (!program) return;
    setStarting(true);
    setActiveProgram(program.id);
    try {
      await startWorkout(program, day);
      navigate('/workout/active');
    } finally {
      setStarting(false);
    }
  };

  // Current streak
  const currentStreak = streaks.find((s) => s.type === 'workout_days')?.current_count || 0;

  // This week stats
  const thisWeek = weeklyStats[0];
  const workoutsThisWeek = thisWeek?.workouts || 0;

  // Recent workouts (last 3)
  const recentWorkouts = history.slice(0, 3);

  // Upcoming workouts (from active program)

  return (
    <div className="dashboard-screen screen">
      {/* Header */}
      <header className="screen-header">
        <div className="dashboard-greeting">
          <h1 className="screen-title">{displayName ? t('dashboard.welcomeBack', { name: displayName }) : t('dashboard.welcomeBackNoName')}</h1>
          <p className="screen-subtitle">{new Date().toLocaleDateString(i18n.language || 'tr', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        </div>
        <button
          className="dashboard-avatar"
          onClick={() => navigate('/profile')}
          aria-label={t('common.profile')}
        >
          {user?.avatar_url
            ? <img src={user.avatar_url} alt="" />
            : <span>{(displayName || firstName || user?.email || '?').charAt(0).toUpperCase()}</span>}
        </button>
      </header>

      {/* Eerste keer: vragen hoe je aangesproken wil worden */}
      {user && greetingName === undefined && (
        <div className="greeting-ask">
          <p className="greeting-ask-title">👋 {t('dashboard.greetingAskTitle')}</p>
          <div className="greeting-ask-options">
            {firstName && (
              <button className="day-chip" onClick={() => setGreetingName(firstName)}>{firstName}</button>
            )}
            <button className="day-chip" onClick={() => setGreetingName('')}>{t('dashboard.greetingNoName')}</button>
          </div>
          <div className="greeting-ask-custom">
            <input
              className="form-input"
              value={nameDraft}
              maxLength={30}
              onChange={(e) => setNameDraft(e.target.value)}
              placeholder={t('dashboard.greetingCustomPlaceholder')}
            />
            <button className="btn btn-primary" disabled={!nameDraft.trim()} onClick={() => setGreetingName(nameDraft)}>
              {t('common.save')}
            </button>
          </div>
        </div>
      )}

      {/* Wekelijkse weeg-herinnering */}
      {(() => {
        const last = weightLogs[0]?.logged_at;
        const days = last ? Math.floor((Date.now() - new Date(last).getTime()) / 86400000) : 999;
        if (days < 7) return null;
        return (
          <button className="weigh-reminder" onClick={() => navigate('/body')}>
            <span className="weigh-reminder-emoji">⚖️</span>
            <span className="weigh-reminder-text">
              <strong>{t('dashboard.weighReminderTitle')}</strong>
              <span>{last ? t('dashboard.weighReminderDesc', { days }) : t('dashboard.weighReminderFirst')}</span>
            </span>
            <span className="weigh-reminder-cta">{t('bodyTracking.addWeight')}</span>
          </button>
        );
      })()}

      {/* Quick Stats */}
      <section className="section">
        <div className="stats-grid">
          <StatCard
            label={t('dashboard.thisWeek')}
            value={workoutsThisWeek}
            unit={t('common.workouts')}
            icon={<WorkoutIcon />}
          />
          <StatCard
            label={t('common.streak')}
            value={currentStreak}
            unit={t('common.days')}
            icon={<StreakIcon />}
          />
          <StatCard
            label={t('bodyTracking.currentWeight')}
            value={showWeight(currentWeight)}
            unit={weightUnit}
            icon={<WeightIcon />}
            onClick={() => navigate('/body')}
          />
        </div>
        {(() => {
          const weekAgo = Date.now() - 7 * 86400000;
          const inWeek = history.filter((w) => new Date(w.completed_at || w.started_at || w.created_at).getTime() >= weekAgo);
          const cardioSessions = inWeek.filter((w) => w.did_cardio);
          const cardioWeek = cardioLog.filter((c) => new Date(c.started_at).getTime() >= weekAgo);
          const cardioMin = cardioSessions.reduce((s, w) => s + (w.cardio_minutes || 0), 0)
            + Math.round(cardioWeek.reduce((s, c) => s + c.duration_sec, 0) / 60);
          const cardioKcal = Math.round(cardioWeek.reduce((s, c) => s + c.kcal, 0));
          const count = cardioSessions.length + cardioWeek.length;
          if (count === 0) return null;
          return (
            <div className="cardio-week" onClick={() => navigate('/cardio')} role="button">
              🏃 <strong>{t('dashboard.cardioThisWeek')}:</strong> {cardioMin} {t('common.min')} · {count}×{cardioKcal > 0 ? ` · ${cardioKcal} kcal` : ''}
            </div>
          );
        })()}
      </section>

      {/* Today's Workout / Quick Actions */}
      <section className="section">
        <div className="section-header">
          <h2 className="section-title">{t('dashboard.todaysWorkout')}</h2>
        </div>

        {activeProgram && suggestedDay ? (
          <div className="todays-workout-card">
            {/* Grote kaart: de dag die vandaag aan de beurt is — gewoon op Start drukken */}
            <button className="today-day-hero" disabled={starting} onClick={() => startDay(activeProgram, suggestedDay)}>
              <span className="today-day-left">
                <span className="today-day-label">{activeProgram.name}</span>
                <span className="today-day-name">{suggestedDay.name}</span>
                <span className="today-day-ex">{suggestedDay.exercises?.length || 0} {t('common.exercises')}</span>
              </span>
              <span className="today-day-play">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
                {t('workout.start')}
              </span>
            </button>

            {/* Andere dagen kiezen */}
            {sortedDays.length > 1 && (
              <div className="today-other-days">
                <span className="today-other-label">{t('dashboard.orOtherDay')}</span>
                <div className="today-day-chips">
                  {sortedDays.filter((d) => d.id !== suggestedDay.id).map((day) => (
                    <button key={day.id} className="day-chip" disabled={starting} onClick={() => startDay(activeProgram, day)}>
                      {day.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="quick-actions">
            {/* Nog geen programma: eerst een schema maken/kiezen (start géén timer) */}
            <button className="btn btn-primary btn-full" onClick={() => navigate('/programs')}>
              {t('dashboard.createProgram')}
            </button>
            <button
              className="btn btn-secondary btn-full"
              disabled={starting}
              onClick={async () => {
                setStarting(true);
                try {
                  await startWorkout();
                  navigate('/workout/active');
                } finally {
                  setStarting(false);
                }
              }}
            >
              {t('workout.startEmptyWorkout')}
            </button>
          </div>
        )}

        {/* Losse cardio (loopband, fiets, ...) met kcal */}
        <button className="cardio-start-card" onClick={() => navigate('/cardio')}>
          <span className="cardio-start-icon" aria-hidden="true">🏃</span>
          <span className="cardio-start-text">
            <strong>{t('cardio.start_card')}</strong>
            <small>{t('cardio.start_card_sub')}</small>
          </span>
          <span aria-hidden="true">›</span>
        </button>

        {/* Muziek voor je training */}
        <div className="music-links">
          <span className="music-links-label">🎵 {t('dashboard.musicLabel')}</span>
          <div className="music-links-btns">
            <a className="music-btn spotify" href="https://open.spotify.com/genre/workout" target="_blank" rel="noopener noreferrer">Spotify</a>
            <a className="music-btn youtube" href="https://music.youtube.com/search?q=workout" target="_blank" rel="noopener noreferrer">YouTube Music</a>
          </div>
        </div>
      </section>

      {/* Recent Workouts */}
      {recentWorkouts.length > 0 && (
        <section className="section">
          <div className="section-header">
            <h2 className="section-title">{t('dashboard.recentWorkouts')}</h2>
          </div>
          <div className="list">
            {recentWorkouts.map((workout) => (
              <WorkoutCard key={workout.id} workout={workout} compact onDelete={() => setWorkoutToDelete(workout.id)} />
            ))}
          </div>
        </section>
      )}

      {/* Trainingskalender: welke dagen heb je getraind */}
      <section className="section">
        <div className="section-header">
          <h2 className="section-title">{t('dashboard.trainingCalendar')}</h2>
        </div>
        <WorkoutCalendar history={history} />
      </section>

      {/* Weight Goal Progress */}
      {weightGoal && currentWeight && (
        <section className="section">
          <div className="section-header">
            <h2 className="section-title">{t('bodyTracking.weightGoal')}</h2>
          </div>
          <WeightGoalProgress current={currentWeight} target={weightGoal} t={t} />
        </section>
      )}

      {/* Fout of idee melden — helpt de app verbeteren */}
      <section className="section">
        <FeedbackCard
          t={t}
          userName={user?.full_name || user?.email || ''}
        />
      </section>

      {workoutToDelete && (
        <ConfirmDialog
          title={t('workout.deleteWorkout')}
          message={t('workout.deleteWorkoutConfirm')}
          confirmText={t('common.delete')}
          variant="danger"
          onConfirm={async () => {
            await deleteWorkout(workoutToDelete);
            setWorkoutToDelete(null);
          }}
          onCancel={() => setWorkoutToDelete(null)}
        />
      )}
    </div>
  );
};

// Icon components
const WorkoutIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M14.4 14.4 9.6 9.6"></path>
    <path d="M18.657 21.485a2 2 0 1 1-2.829-2.828l-1.767 1.768a2 2 0 1 1-2.829-2.829l6.364-6.364a2 2 0 1 1 2.829 2.829l-1.768 1.767a2 2 0 1 1 2.828 2.829z"></path>
    <path d="m21.5 21.5-1.4-1.4"></path>
    <path d="M3.9 3.9 2.5 2.5"></path>
    <path d="M6.404 12.768a2 2 0 1 1-2.829-2.829l1.768-1.767a2 2 0 1 1-2.828-2.829l2.828-2.828a2 2 0 1 1 2.829 2.828l1.767-1.768a2 2 0 1 1 2.829 2.829z"></path>
  </svg>
);

const StreakIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
  </svg>
);

const WeightIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="5" r="3"></circle>
    <path d="M6.5 8a2 2 0 0 0-1.905 1.46L2.1 18.5A2 2 0 0 0 4 21h16a2 2 0 0 0 1.925-2.54L19.4 9.5A2 2 0 0 0 17.48 8Z"></path>
  </svg>
);

// Program Day Card
// Weight Goal Progress
const WeightGoalProgress: React.FC<{ current: number; target: number; t: (key: string) => string }> = ({ current, target, t }) => {
  const remaining = target - current;
  const isWeightLoss = target < current;

  return (
    <div className="weight-goal-card">
      <div className="goal-progress-bar">
        <div className="progress-fill" style={{ width: `${Math.min(100, Math.abs(remaining) / Math.max(current, 1) * 100)}%` }}></div>
      </div>
      <div className="goal-stats">
        <div className="goal-stat">
          <span className="stat-value">{current.toFixed(1)} kg</span>
          <span className="stat-label">{t('bodyTracking.currentWeight')}</span>
        </div>
        <div className="goal-stat">
          <span className="stat-value">{target.toFixed(1)} kg</span>
          <span className="stat-label">{t('bodyTracking.targetWeight')}</span>
        </div>
        <div className="goal-stat">
          <span className="stat-value">{remaining > 0 ? '+' : ''}{remaining.toFixed(1)} kg</span>
          <span className="stat-label">{isWeightLoss ? t('bodyTracking.toLose') : t('bodyTracking.toGain')}</span>
        </div>
      </div>
    </div>
  );
};

// ===== Fout of idee melden =====
const FEEDBACK_EMAIL = 'yasar11203@hotmail.com';
const FeedbackCard: React.FC<{ t: (key: string) => string; userName: string }> = ({ t, userName }) => {
  const [text, setText] = useState('');
  const [sent, setSent] = useState(false);

  const send = () => {
    const body = encodeURIComponent(`${text}\n\n— ${userName}`);
    const subject = encodeURIComponent('FitTrack — melding');
    window.location.href = `mailto:${FEEDBACK_EMAIL}?subject=${subject}&body=${body}`;
    setSent(true);
    setText('');
    setTimeout(() => setSent(false), 4000);
  };

  return (
    <div className="feedback-card">
      <div className="feedback-head">
        <span className="feedback-emoji">🛠️</span>
        <div>
          <h3 className="feedback-title">{t('dashboard.reportTitle')}</h3>
          <p className="feedback-sub">{t('dashboard.reportDesc')}</p>
        </div>
      </div>
      {sent ? (
        <p className="feedback-thanks">✅ {t('dashboard.reportThanks')}</p>
      ) : (
        <>
          <textarea
            className="feedback-input"
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t('dashboard.reportPlaceholder')}
          />
          <button className="btn btn-primary btn-full" disabled={!text.trim()} onClick={send}>
            {t('dashboard.reportSend')}
          </button>
        </>
      )}
    </div>
  );
};

export default DashboardScreen;