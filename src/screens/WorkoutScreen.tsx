// ============================================
// WORKOUT SCREEN — kies de dag en start meteen
// ============================================

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useProgramStore } from '../stores/programStore';
import { useWorkoutStore } from '../stores/workoutStore';
import { useExerciseStore } from '../stores/exerciseStore';
import { getExerciseName } from '../utils/exerciseName';
import type { Program, ProgramDay } from '../types';
import './WorkoutScreen.css';

export const WorkoutScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { programs, activeProgramId, fetchPrograms, setActiveProgram } = useProgramStore();
  const { startWorkout } = useWorkoutStore();
  const { exercises: library, fetchExercises } = useExerciseStore();
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    fetchPrograms();
    fetchExercises();
  }, [fetchPrograms, fetchExercises]);

  const activeProgram = programs.find(p => p.id === activeProgramId) || programs[0];

  const exName = (id: string) => {
    const ex = library.find(e => e.id === id);
    return ex ? getExerciseName(ex) : '';
  };

  const handleStartDay = async (program: Program, day: ProgramDay) => {
    setStarting(true);
    setActiveProgram(program.id);
    try {
      await startWorkout(program, day);
      navigate('/workout/active');
    } finally {
      setStarting(false);
    }
  };

  const handleStartEmpty = async () => {
    setStarting(true);
    try {
      await startWorkout();
      navigate('/workout/active');
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="workout-screen screen">
      <header className="screen-header">
        <div>
          <h1 className="screen-title">{t('workout.title')}</h1>
          <p className="screen-subtitle">{t('workout.chooseDaySubtitle')}</p>
        </div>
      </header>

      {activeProgram && (activeProgram.days?.length ?? 0) > 0 ? (
        <section className="section">
          <div className="section-header">
            <h2 className="section-title">{activeProgram.name}</h2>
            {programs.length > 1 && (
              <button className="link-btn" onClick={() => navigate('/programs')}>{t('workout.switchProgram')}</button>
            )}
          </div>

          <div className="day-start-list">
            {[...(activeProgram.days || [])]
              .sort((a, b) => a.day_order - b.day_order)
              .map((day) => (
                <button
                  key={day.id}
                  className="day-start-card"
                  disabled={starting}
                  onClick={() => handleStartDay(activeProgram, day)}
                >
                  <div className="day-start-info">
                    <h3 className="day-start-name">{day.name}</h3>
                    <p className="day-start-ex">
                      {(day.exercises || [])
                        .map(pe => `${exName(pe.exercise_id)} ${pe.target_sets}×${pe.target_reps_min || pe.target_reps_max || ''}`)
                        .filter(Boolean)
                        .join(' · ') || t('workout.noExercises')}
                    </p>
                    <span className="day-start-count">
                      {(day.exercises || []).length} {t('common.exercises')}
                    </span>
                  </div>
                  <span className="day-start-cta">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
                    {t('workout.start')}
                  </span>
                </button>
              ))}
          </div>
        </section>
      ) : (
        <section className="section">
          <div className="empty-state">
            <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="m6.5 6.5 11 11"/><path d="m21 21-1-1"/><path d="m3 3 1 1"/><path d="m18 22 4-4"/><path d="m2 6 4-4"/><path d="m3 10 7-7"/><path d="m14 21 7-7"/>
            </svg>
            <h3>{t('workout.noProgramChosen')}</h3>
            <p>{t('workout.noProgramChosenDesc')}</p>
            <button className="btn btn-primary" onClick={() => navigate('/programs')}>
              {t('workout.chooseProgram')}
            </button>
          </div>
        </section>
      )}

      {/* Vrije training */}
      <section className="section">
        <button className="btn btn-secondary btn-full" onClick={handleStartEmpty} disabled={starting}>
          {t('workout.startEmptyWorkout')}
        </button>
      </section>
    </div>
  );
};

export default WorkoutScreen;
