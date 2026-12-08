// ============================================
// WORKOUT SCREEN
// ============================================

import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useProgramStore } from '../stores/programStore';
import { useWorkoutStore } from '../stores/workoutStore';
import { ProgramCard } from '../components/ProgramCard';
import { StatCard } from '../components/StatCard';
import type { Program } from '../types';
import './WorkoutScreen.css';

export const WorkoutScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { programs, activeProgramId, fetchPrograms, setActiveProgram } = useProgramStore();
  const { startWorkout } = useWorkoutStore();

  useEffect(() => {
    fetchPrograms();
  }, [fetchPrograms]);

  const handleStartWorkout = (program: Program) => {
    setActiveProgram(program.id);
    startWorkout(program).then(() => {
      navigate('/workout/active');
    });
  };

  const handleCreateProgram = () => {
    navigate('/programs/builder');
  };

  // Vrije training zonder programma: oefeningen kies je tijdens de training
  const handleStartEmptyWorkout = async () => {
    const { workout, isTracking } = useWorkoutStore.getState();
    if (!(workout && isTracking)) {
      await startWorkout();
    }
    navigate('/workout/active');
  };

  const activeProgram = programs.find(p => p.id === activeProgramId);

  return (
    <div className="workout-screen screen">
      {/* Header */}
      <header className="screen-header">
        <div>
          <h1 className="screen-title">{t('workout.title')}</h1>
          <p className="screen-subtitle">{t('workout.subtitle')}</p>
        </div>
        <button className="icon-btn btn-primary" onClick={handleCreateProgram} aria-label={t('common.create')}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
        </button>
      </header>

      {/* Snel starten */}
      <section className="section">
        <button className="btn btn-primary btn-full" onClick={handleStartEmptyWorkout}>
          {t('workout.startEmptyWorkout')}
        </button>
      </section>

      {/* Active Program */}
      {activeProgram && (
        <section className="section">
          <div className="section-header">
            <h2 className="section-title">{t('workout.activeProgram')}</h2>
          </div>
          <div className="active-program-card">
            <div className="program-info">
              <h3>{activeProgram.name}</h3>
              <p>{activeProgram.days?.length || 0} {t('common.days')} · {activeProgram.schedule_data?.days_per_week || 3} {t('common.daysPerWeek')}/{t('common.week')}</p>
            </div>
            <button className="btn btn-primary" onClick={() => handleStartWorkout(activeProgram)}>
              {t('workout.continueWorkout')}
            </button>
          </div>
        </section>
      )}

      {/* Programs List */}
      <section className="section">
        <div className="section-header">
          <h2 className="section-title">{t('workout.yourPrograms')}</h2>
        </div>
        {programs.length > 0 ? (
          <div className="programs-grid">
            {programs.map(program => (
              <ProgramCard
                key={program.id}
                program={program}
                isActive={program.id === activeProgramId}
                onStartWorkout={(e) => {
                  e.stopPropagation();
                  handleStartWorkout(program);
                }}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="m6.5 6.5 11 11"/><path d="m21 21-1-1"/><path d="m3 3 1 1"/><path d="m18 22 4-4"/><path d="m2 6 4-4"/><path d="m3 10 7-7"/><path d="m14 21 7-7"/>
            </svg>
            <h3>{t('workout.noPrograms')}</h3>
            <p>{t('workout.noProgramsDesc')}</p>
            <button className="btn btn-primary" onClick={handleCreateProgram}>
              {t('workout.createFirstProgram')}
            </button>
          </div>
        )}
      </section>

      {/* Quick Stats */}
      <section className="section">
        <div className="stats-grid">
          <StatCard
            label={t('workout.totalPrograms')}
            value={programs.length}
            icon={<ProgramIcon />}
          />
          <StatCard
            label={t('workout.activeProgramLabel')}
            value={activeProgram ? 1 : 0}
            icon={<ActiveIcon />}
          />
        </div>
      </section>
    </div>
  );
};

const ProgramIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
    <polyline points="17 8 12 3 7 8"></polyline>
    <line x1="12" y1="3" x2="12" y2="15"></line>
  </svg>
);

const ActiveIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="10"></circle>
    <polyline points="12 6 12 12 16 14"></polyline>
  </svg>
);

export default WorkoutScreen;