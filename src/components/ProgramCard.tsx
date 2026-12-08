// ============================================
// PROGRAM CARD COMPONENT
// ============================================

import React from 'react';
import { useTranslation } from 'react-i18next';
import './ProgramCard.css';

interface ProgramCardProps {
  program: any;
  isActive?: boolean;
  onClick?: () => void;
  onStartWorkout?: (e: React.MouseEvent) => void;
  onEdit?: (e: React.MouseEvent) => void;
  startLabel?: string;
  compact?: boolean;
}

export const ProgramCard: React.FC<ProgramCardProps> = ({
  program,
  isActive = false,
  onClick,
  onStartWorkout,
  onEdit,
  startLabel,
  compact = false,
}) => {
  const { t } = useTranslation();

  const totalExercises = program.days?.reduce((sum: number, day: any) => sum + (day.exercises?.length || 0), 0) || 0;
  const totalSets = program.days?.reduce((sum: number, day: any) =>
    sum + day.exercises?.reduce((s: number, ex: any) => s + (ex.sets || 3), 0), 0) || 0;

  if (compact) {
    return (
      <article className={`program-card compact ${isActive ? 'active' : ''}`} onClick={onClick}>
        <div className="program-main">
          <div className="program-info">
            <h4 className="program-name">{program.name}</h4>
            <div className="program-meta">
              <span>{program.days?.length || 0} {t('common.days')}</span>
              <span>·</span>
              <span>{totalExercises} {t('common.exercises')}</span>
              <span>·</span>
              <span>{program.schedule_data?.days_per_week || 3} {t('common.daysPerWeek')}/{t('common.week')}</span>
            </div>
          </div>
          {isActive && <span className="active-badge">{t('program.active')}</span>}
        </div>
      </article>
    );
  }

  return (
    <article className={`program-card ${isActive ? 'active' : ''}`} onClick={onClick}>
      <div className="program-header">
        <div className="program-icon" style={{ backgroundColor: program.color || 'var(--color-primary)' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m6.5 6.5 11 11"/><path d="m21 21-1-1"/><path d="m3 3 1 1"/><path d="m18 22 4-4"/><path d="m2 6 4-4"/><path d="m3 10 7-7"/><path d="m14 21 7-7"/>
          </svg>
        </div>
        <div className="program-header-info">
          <h3 className="program-name">{program.name}</h3>
          {program.description && <p className="program-description">{program.description}</p>}
        </div>
        {isActive && <span className="active-badge">{t('program.active')}</span>}
      </div>

      <div className="program-stats">
        <div className="stat">
          <span className="stat-value">{program.days?.length || 0}</span>
          <span className="stat-label">{t('common.days')}</span>
        </div>
        <div className="stat">
          <span className="stat-value">{totalExercises}</span>
          <span className="stat-label">{t('common.exercises')}</span>
        </div>
        <div className="stat">
          <span className="stat-value">{totalSets}</span>
          <span className="stat-label">{t('common.sets')}</span>
        </div>
        <div className="stat">
          <span className="stat-value">{program.schedule_data?.days_per_week || 3}</span>
          <span className="stat-label">{t('common.daysPerWeek')}/{t('common.week')}</span>
        </div>
      </div>

      {program.days && program.days.length > 0 && (
        <div className="program-days-preview">
          <h5 className="preview-title">{t('program.schedule')}</h5>
          <ul className="days-list">
            {program.days.slice(0, 3).map((day: any, idx: number) => (
              <li key={day.id || idx} className="day-item">
                <span className="day-order">{t('common.day')} {day.day_order + 1}</span>
                <span className="day-name">{day.name || day.day_name || t('common.workout')}</span>
                <span className="day-exercise-count">{day.exercises?.length || 0} {t('common.exercises')}</span>
              </li>
            ))}
            {program.days.length > 3 && (
              <li className="day-more">+{program.days.length - 3} {t('common.more')}</li>
            )}
          </ul>
        </div>
      )}

      <div className="program-footer">
        <div className="program-meta-footer">
          {program.difficulty && (
            <span className="meta-item">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
              </svg>
              {t(`program.difficulty.${program.difficulty}`)}
            </span>
          )}
          {program.goal && (
            <span className="meta-item">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
              </svg>
              {t(`program.goal.${program.goal}`)}
            </span>
          )}
        </div>
        {(onEdit || onStartWorkout) && (
          <div className="program-card-actions">
            {onEdit && (
              <button className="btn btn-secondary btn-edit" onClick={onEdit}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 20h9"></path>
                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                </svg>
                {t('common.edit')}
              </button>
            )}
            {onStartWorkout && (
              <button className="btn btn-primary btn-start" onClick={onStartWorkout}>
                {startLabel || t('program.startWorkout')}
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
};