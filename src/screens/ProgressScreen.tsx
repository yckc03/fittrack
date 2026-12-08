// ============================================
// PROGRESS SCREEN
// ============================================

import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useProgressStore } from '../stores/progressStore';
import { useBodyStore } from '../stores/bodyStore';
import { useWorkoutStore } from '../stores/workoutStore';
import { StatCard } from '../components/StatCard';
import { ExerciseProgressChart, WeeklyVolumeChart } from '../components/charts/ProgressCharts';
import { PersonalBestsList, BodyWeightChart, MuscleDonut, MuscleBalance, MuscleVolumeWarning } from '../components/charts/StrengthWidgets';
import './ProgressScreen.css';

export const ProgressScreen: React.FC = () => {
  const { t } = useTranslation();
  const { weeklyStats, fetchWeeklyStats, personalRecords, fetchPersonalRecords, streaks, fetchStreaks, getMonthlyComparison } = useProgressStore();
  const { weightLogs, fetchWeightLogs, currentWeight, weightGoal } = useBodyStore();
  const { history, fetchHistory } = useWorkoutStore();

  useEffect(() => {
    fetchWeeklyStats(12);
    fetchPersonalRecords();
    fetchStreaks();
    fetchWeightLogs();
    fetchHistory();
  }, [fetchWeeklyStats, fetchPersonalRecords, fetchStreaks, fetchWeightLogs, fetchHistory]);

  // Current week stats
  const thisWeek = weeklyStats[0];
  const lastWeek = weeklyStats[1];

  const workoutsThisWeek = thisWeek?.workouts || 0;
  const volumeThisWeek = thisWeek?.total_volume_kg || 0;
  const volumeChange = lastWeek && lastWeek.total_volume_kg
    ? ((volumeThisWeek - lastWeek.total_volume_kg) / lastWeek.total_volume_kg) * 100
    : 0;

  const totalWorkouts = history.length;
  const totalVolume = history.reduce((sum, w) => sum + (w.total_volume_kg || 0), 0);

  // Weight progress
  const firstWeight = weightLogs[weightLogs.length - 1]?.weight_kg;
  const weightChange = firstWeight && currentWeight ? currentWeight - firstWeight : 0;

  // Streaks
  const workoutStreak = streaks.find(s => s.type === 'workout_days')?.current_count || 0;
  const weeklyStreak = streaks.find(s => s.type === 'workout_weeks')?.current_count || 0;

  return (
    <div className="progress-screen screen">
      {/* Header */}
      <header className="screen-header">
        <div>
          <h1 className="screen-title">{t('progress.title')}</h1>
          <p className="screen-subtitle">{t('progress.subtitle')}</p>
        </div>
      </header>

      {/* Overview Stats */}
      <section className="section">
        <div className="stats-grid">
          <StatCard
            label={t('progress.totalWorkouts')}
            value={totalWorkouts}
            icon={<WorkoutIcon />}
          />
          <StatCard
            label={t('progress.totalVolume')}
            value={Math.round(totalVolume).toLocaleString()}
            unit={t('common.kg')}
            icon={<VolumeIcon />}
          />
          <StatCard
            label={t('progress.workoutStreak')}
            value={workoutStreak}
            unit={t('common.days')}
            icon={<StreakIcon />}
          />
          <StatCard
            label={t('progress.weeklyStreak')}
            value={weeklyStreak}
            unit={t('common.weeks')}
            icon={<WeeklyStreakIcon />}
          />
          <StatCard
            label={t('bodyTracking.currentWeight')}
            value={currentWeight?.toFixed(1) || '--'}
            unit={t('common.kg')}
            icon={<WeightIcon />}
            trend={weightChange}
            trendLabel={t('progress.sinceStart')}
          />
          <StatCard
            label={t('progress.personalRecords')}
            value={personalRecords.length}
            icon={<PRIcon />}
          />
        </div>
      </section>

      {/* This Week */}
      <section className="section">
        <div className="section-header">
          <h2 className="section-title">{t('progress.thisWeek')}</h2>
        </div>
        <div className="week-stats-grid">
          <StatCard
            label={t('progress.workouts')}
            value={workoutsThisWeek}
            icon={<WorkoutIcon />}
            trend={volumeChange}
            trendLabel={t('progress.volumeChange')}
          />
          <StatCard
            label={t('common.volume')}
            value={Math.round(volumeThisWeek).toLocaleString()}
            unit={t('common.kg')}
            icon={<VolumeIcon />}
            trend={volumeChange}
            trendLabel={t('progress.vsLastWeek')}
          />
          <StatCard
            label={t('progress.avgDuration')}
            value={thisWeek ? Math.round((thisWeek.total_duration_min || 0) / Math.max(1, thisWeek.workouts)) : 0}
            unit={t('common.min')}
            icon={<DurationIcon />}
          />
          <StatCard
            label={t('progress.avgExercises')}
            value={thisWeek && thisWeek.workouts > 0 ? (thisWeek.total_sets / thisWeek.workouts).toFixed(1) : 0}
            icon={<ExercisesIcon />}
          />
        </div>
      </section>

      {/* Krachtverloop per oefening */}
      <section className="section">
        <div className="section-header">
          <h2 className="section-title">{t('charts.strengthProgress')}</h2>
        </div>
        <ExerciseProgressChart history={history} />
      </section>

      {/* Volume per week */}
      <section className="section">
        <div className="section-header">
          <h2 className="section-title">{t('charts.weeklyVolume')}</h2>
        </div>
        <WeeklyVolumeChart history={history} weeks={8} />
      </section>

      {/* Welke spieren getraind (%) */}
      <section className="section">
        <div className="section-header">
          <h2 className="section-title">{t('charts.muscleShareTitle')}</h2>
        </div>
        <MuscleDonut history={history} />
      </section>

      {/* Spierbalans: sets per spiergroep vs minimum */}
      <section className="section">
        <div className="section-header">
          <h2 className="section-title">{t('charts.muscleBalanceTitle')}</h2>
        </div>
        <MuscleVolumeWarning history={history} />
        <MuscleBalance history={history} />
      </section>

      {/* Persoonlijke records (geschatte 1RM) */}
      <section className="section">
        <div className="section-header">
          <h2 className="section-title">{t('progress.personalRecords')}</h2>
        </div>
        <PersonalBestsList history={history} bodyweight={currentWeight} limit={10} />
      </section>

      {/* Gewichtsverloop */}
      {weightLogs.length > 0 && (
        <section className="section">
          <div className="section-header">
            <h2 className="section-title">{t('progress.weightProgress')}</h2>
          </div>
          <BodyWeightChart logs={weightLogs} goal={weightGoal} />
        </section>
      )}

      {/* Monthly Comparison */}
      <section className="section">
        <div className="section-header">
          <h2 className="section-title">{t('progress.monthlyComparison')}</h2>
        </div>
        <div className="monthly-comparison">
          {getMonthlyComparison(6).map((month, idx) => (
            <div key={month.month} className="month-comparison-item">
              <div className="month-header">
                <span className="month-name">{new Date(month.month + '-01').toLocaleDateString('en', { month: 'long', year: 'numeric' })}</span>
                <span className={`month-change ${month.vs_previous_month_pct >= 0 ? 'positive' : 'negative'}`}>
                  {idx > 0 ? (month.vs_previous_month_pct >= 0 ? '+' : '') + month.vs_previous_month_pct.toFixed(1) + '%' : '—'}
                </span>
              </div>
              <div className="month-stats">
                <span>{month.workouts} {t('common.workouts')}</span>
                <span>{Math.round(month.volume_kg).toLocaleString()} kg</span>
                <span>{month.prs_count} PRs</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

const WorkoutIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
    <polyline points="17 8 12 3 7 8"></polyline>
    <line x1="12" y1="3" x2="12" y2="15"></line>
  </svg>
);

const VolumeIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="18" y1="20" x2="18" y2="10"></line>
    <line x1="12" y1="20" x2="12" y2="4"></line>
    <line x1="6" y1="20" x2="6" y2="14"></line>
  </svg>
);

const StreakIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
  </svg>
);

const WeeklyStreakIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="2" y="7" width="20" height="10" rx="2"></rect>
    <line x1="2" y1="12" x2="22" y2="12"></line>
    <line x1="7" y1="7" x2="7" y2="17"></line>
    <line x1="12" y1="7" x2="12" y2="17"></line>
    <line x1="17" y1="7" x2="17" y2="17"></line>
  </svg>
);

const WeightIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
    <polyline points="17 8 12 3 7 8"></polyline>
    <line x1="12" y1="3" x2="12" y2="15"></line>
  </svg>
);

const PRIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
  </svg>
);

const DurationIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="10"></circle>
    <polyline points="12 6 12 12 16 14"></polyline>
  </svg>
);

const ExercisesIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
    <polyline points="17 8 12 3 7 8"></polyline>
    <line x1="12" y1="3" x2="12" y2="15"></line>
  </svg>
);

export default ProgressScreen;