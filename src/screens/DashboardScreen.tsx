// ============================================
// DASHBOARD SCREEN
// ============================================

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useAuthStore } from '../stores/authStore';
import { useWorkoutStore } from '../stores/workoutStore';
import { useProgramStore } from '../stores/programStore';
import { useProgressStore } from '../stores/progressStore';
import { useBodyStore } from '../stores/bodyStore';
import { StatCard } from '../components/StatCard';
import { WorkoutCard } from '../components/WorkoutCard';
import { WorkoutCalendar } from '../components/charts/WorkoutCalendar';
import './DashboardScreen.css';

export const DashboardScreen: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const { history, fetchHistory, deleteWorkout, startWorkout } = useWorkoutStore();
  const [workoutToDelete, setWorkoutToDelete] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const { activeProgramId, programs, fetchPrograms, setActiveProgram } = useProgramStore();
  const { weeklyStats, fetchWeeklyStats } = useProgressStore();
  const { currentWeight, weightGoal, weightLogs, fetchWeightLogs } = useBodyStore();
  const { streaks, fetchStreaks } = useProgressStore();

  // Load data on mount
  useEffect(() => {
    fetchHistory();
    fetchPrograms();
    fetchWeeklyStats(4);
    fetchWeightLogs();
    fetchStreaks();
  }, [fetchHistory, fetchPrograms, fetchWeeklyStats, fetchWeightLogs, fetchStreaks]);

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
        <div>
          <h1 className="screen-title">{t('dashboard.welcomeBack', { name: user?.full_name || user?.email?.split('@')[0] || t('common.user') })}</h1>
          <p className="screen-subtitle">{new Date().toLocaleDateString(i18n.language || 'tr', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        </div>
        <div className="header-actions">
          <button className="icon-btn" aria-label={t('common.profile')} onClick={() => navigate('/profile')}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3"></circle>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
            </svg>
          </button>
        </div>
      </header>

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
            value={currentWeight?.toFixed(1) || '--'}
            unit={t('common.kg')}
            icon={<WeightIcon />}
          />
        </div>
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
            <button className="btn btn-primary btn-full" onClick={() => navigate('/workout')}>
              {t('dashboard.startWorkout')}
            </button>
            <button className="btn btn-secondary btn-full" onClick={() => navigate('/programs')}>
              {t('dashboard.createProgram')}
            </button>
          </div>
        )}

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
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
    <polyline points="17 8 12 3 7 8"></polyline>
    <line x1="12" y1="3" x2="12" y2="15"></line>
  </svg>
);

const StreakIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
  </svg>
);

const WeightIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
    <polyline points="17 8 12 3 7 8"></polyline>
    <line x1="12" y1="3" x2="12" y2="15"></line>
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