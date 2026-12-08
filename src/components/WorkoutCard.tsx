// ============================================
// WORKOUT CARD COMPONENT
// ============================================

import React from 'react';
import { useTranslation } from 'react-i18next';
import { getExerciseName } from '../utils/exerciseName';
import './WorkoutCard.css';

interface WorkoutCardProps {
  workout: any;
  compact?: boolean;
  onClick?: () => void;
  onDelete?: () => void;
}

export const WorkoutCard: React.FC<WorkoutCardProps> = ({ workout, compact = false, onClick, onDelete }) => {
  const { t, i18n } = useTranslation();

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString(i18n.language || 'tr', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const totalSets = workout.exercises?.reduce((sum: number, ex: any) => sum + (ex.sets?.length || 0), 0) || 0;
  const completedSets = workout.exercises?.reduce((sum: number, ex: any) =>
    sum + ex.sets?.filter((s: any) => s.completed).length, 0) || 0;

  if (compact) {
    return (
      <article className="workout-card compact" onClick={onClick}>
        <div className="workout-main">
          <div className="workout-info">
            <h4 className="workout-name">{workout.name}</h4>
            <div className="workout-meta">
              <span>{formatDate(workout.completed_at || workout.created_at)}</span>
              <span>·</span>
              <span>{workout.duration_seconds ? formatTime(workout.duration_seconds) : ''}</span>
              <span>·</span>
              <span>{completedSets}/{totalSets} {t('common.sets')}</span>
            </div>
          </div>
          <div className="workout-stats">
            {workout.total_volume_kg > 0 && (
              <span className="stat">{Math.round(workout.total_volume_kg).toLocaleString()} {t('common.kg')}</span>
            )}
            {onDelete && (
              <button
                className="icon-btn workout-delete-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete();
                }}
                aria-label={t('common.delete')}
                title={t('common.delete')}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="3 6 5 6 21 6"></polyline>
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
                  <path d="M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path>
                </svg>
              </button>
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="workout-card" onClick={onClick}>
      <div className="workout-header">
        <div className="workout-info">
          <h3 className="workout-name">{workout.name}</h3>
          <div className="workout-meta">
            <span className="workout-date">{formatDate(workout.completed_at || workout.created_at)}</span>
            {workout.program_name && (
              <>
                <span>·</span>
                <span className="workout-program">{workout.program_name}</span>
              </>
            )}
          </div>
        </div>
        <div className="workout-status">
          <span className={`status-badge ${workout.status}`}>{t(`workout.status.${workout.status}`)}</span>
        </div>
      </div>

      <div className="workout-details">
        <div className="detail-row">
          <div className="detail-item">
            <span className="detail-label">{t('common.duration')}</span>
            <span className="detail-value">{workout.duration_seconds ? formatTime(workout.duration_seconds) : '—'}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">{t('common.sets')}</span>
            <span className="detail-value">{completedSets} / {totalSets}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">{t('common.volume')}</span>
            <span className="detail-value">{workout.total_volume_kg ? Math.round(workout.total_volume_kg).toLocaleString() + ' kg' : '—'}</span>
          </div>
        </div>

        {workout.exercises && workout.exercises.length > 0 && (
          <div className="workout-exercises">
            <h5 className="exercises-title">{t('common.exercises')}</h5>
            <ul className="exercises-list">
              {workout.exercises.slice(0, 4).map((ex: any, idx: number) => (
                <li key={ex.id || idx} className="exercise-item">
                  <span className="exercise-name">{getExerciseName(ex.exercise, ex.exercise_id)}</span>
                  <span className="exercise-sets">{ex.sets?.length || 0} set</span>
                </li>
              ))}
              {workout.exercises.length > 4 && (
                <li className="exercise-more">+{workout.exercises.length - 4} {t('common.more')}</li>
              )}
            </ul>
          </div>
        )}
      </div>
    </article>
  );
};