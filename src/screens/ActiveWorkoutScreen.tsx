// ============================================
// ACTIVE WORKOUT SCREEN
// ============================================

import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useWorkoutStore } from '../stores/workoutStore';
import { useExerciseStore } from '../stores/exerciseStore';
import { useSettingsStore } from '../stores/settingsStore';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { getExerciseName } from '../utils/exerciseName';
import { lastPerformance } from '../lib/stats';
import './ActiveWorkoutScreen.css';

export const ActiveWorkoutScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { workout, exercises, history, fetchHistory, startWorkout, finishWorkout, discardWorkout, updateSet, completeSet, undoSet, removeExerciseFromActive, addSetToExercise, addExerciseToActive } = useWorkoutStore();
  const { exercises: library, fetchExercises } = useExerciseStore();
  const { settings } = useSettingsStore();

  const [showDiscardDialog, setShowDiscardDialog] = useState(false);
  const [showCompleteDialog, setShowCompleteDialog] = useState(false);
  const [restTimer, setRestTimer] = useState<number | null>(null);
  const [restExerciseIndex, setRestExerciseIndex] = useState<number | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const [starting, setStarting] = useState(false);
  const [cardioDone, setCardioDone] = useState<boolean | null>(null);
  const [cardioMin, setCardioMin] = useState('');
  const [finishing, setFinishing] = useState(false);

  const playSounds = settings?.rest_timer_sound ?? true;
  const hapticFeedback = settings?.haptic_feedback ?? true;
  const defaultRest = settings?.default_rest_seconds ?? 90;

  // Geschiedenis laden voor "vorige keer"
  useEffect(() => { fetchHistory(); }, [fetchHistory]);

  // Oefeningenbibliotheek laden zodra de kiezer opent
  useEffect(() => {
    if (showPicker) fetchExercises();
  }, [showPicker, fetchExercises]);

  // Rusttimer. Let op: ALLE hooks moeten vóór een eventuele "return" staan,
  // anders crasht React zodra de training start ("Rendered more hooks...").
  useEffect(() => {
    if (restTimer && restTimer > 0) {
      const interval = setInterval(() => {
        setRestTimer(prev => {
          if (prev === null || prev <= 1) {
            setRestExerciseIndex(null);
            if (playSounds) {
              const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZiTYIG2m98OScTgwOUarm7blmGgU7k9n1unEiBC13yO/eizEIHWq+8+OWT');
              audio.volume = 0.5;
              audio.play().catch(() => {});
            }
            if (hapticFeedback) {
              navigator.vibrate?.([100, 50, 100]);
            }
            return null;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [restTimer, playSounds, hapticFeedback]);

  const filteredLibrary = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return library;
    return library.filter((ex) =>
      [ex.name, ex.name_en, ex.name_nl].some((n) => n?.toLowerCase().includes(q))
    );
  }, [library, pickerSearch]);

  const handleStartEmpty = async () => {
    setStarting(true);
    try {
      await startWorkout();
    } catch (error) {
      console.error('Training starten mislukt:', error);
    } finally {
      setStarting(false);
    }
  };

  const handlePickExercise = async (exerciseId: string) => {
    await addExerciseToActive(exerciseId, 3, defaultRest);
    setShowPicker(false);
    setPickerSearch('');
  };

  // Geen actieve training: duidelijke keuze in plaats van eindeloos "Laden..."
  if (!workout) {
    return (
      <div className="active-workout-screen screen">
        <div className="empty-workout no-active-workout">
          <h2>{t('workout.noActiveWorkout')}</h2>
          <p>{t('workout.noActiveWorkoutDesc')}</p>
          <button className="btn btn-primary btn-full" onClick={handleStartEmpty} disabled={starting}>
            {t('workout.startEmptyWorkout')}
          </button>
          <button className="btn btn-secondary btn-full" onClick={() => navigate('/workout')}>
            {t('common.back')}
          </button>
        </div>
      </div>
    );
  }

  const handleCompleteSet = (exerciseIndex: number, setIndex: number) => {
    const exercise = exercises[exerciseIndex];
    const set = exercise?.sets[setIndex];
    if (!set || set.completed) return;

    // Use completeSet action for completing sets
    completeSet(exerciseIndex, setIndex);

    // Trigger haptic feedback
    if (hapticFeedback) {
      navigator.vibrate?.(50);
    }

    // Play sound
    if (playSounds) {
      const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZiTYIG2m98OScTgwOUarm7blmGgU7k9n1unEiBC13yO/eizEIHWq+8+OWT');
      audio.volume = 0.3;
      audio.play().catch(() => {});
    }

    // Auto-start rest timer if next set exists
    const nextSet = exercise?.sets[setIndex + 1];
    if (nextSet && exercise?.rest_seconds) {
      startRestTimer(exerciseIndex, exercise.rest_seconds);
    }
  };

  const handleUndoSet = (exerciseIndex: number, setIndex: number) => {
    undoSet(exerciseIndex, setIndex);
    clearRestTimer();
  };

  const startRestTimer = (exerciseIndex: number, seconds: number) => {
    setRestExerciseIndex(exerciseIndex);
    setRestTimer(seconds);
  };

  const clearRestTimer = () => {
    setRestTimer(null);
    setRestExerciseIndex(null);
  };


  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getDuration = () => {
    if (!workout.started_at) return '0:00';
    const start = new Date(workout.started_at).getTime();
    const now = Date.now();
    const diff = Math.floor((now - start) / 1000);
    const mins = Math.floor(diff / 60);
    const secs = diff % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const totalSets = exercises.reduce((sum, ex) => sum + ex.sets.length, 0);
  const completedSets = exercises.reduce((sum, ex) => sum + ex.sets.filter(s => s.completed).length, 0);
  const progressPercent = totalSets > 0 ? (completedSets / totalSets) * 100 : 0;

  return (
    <div className="active-workout-screen screen">
      {/* Header */}
      <header className="screen-header workout-header">
        <div className="workout-header-left">
          <button className="icon-btn" onClick={() => setShowDiscardDialog(true)} aria-label={t('common.close')}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
          <div>
            <h1 className="screen-title">{workout.name}</h1>
            <p className="workout-duration">{getDuration()}</p>
          </div>
        </div>
        <div className="workout-header-right">
          <div className="progress-ring" style={{ '--progress': `${progressPercent}%` } as React.CSSProperties}></div>
          <span className="progress-text">{completedSets}/{totalSets}</span>
        </div>
      </header>

      {/* Rest Timer Overlay */}
      {restTimer && restExerciseIndex !== null && (() => {
        const exercise = exercises[restExerciseIndex];
        const restTotal = exercise?.rest_seconds || 1;
        const restProgress = ((restTimer || 0) / restTotal) * 100;
        return (
          <div className="rest-timer-overlay" onClick={clearRestTimer}>
            <div className="rest-timer-card">
              <div className="rest-timer-circle" style={{ '--progress': `${restProgress}%` } as React.CSSProperties}>
                <span className="rest-time">{formatTime(restTimer)}</span>
              </div>
              <p>{t('workout.restTimer')}</p>
              <button className="btn btn-secondary" onClick={clearRestTimer}>{t('workout.skipRest')}</button>
            </div>
          </div>
        );
      })()}

      {/* Exercises */}
      <div className="workout-content">
        {exercises.map((exercise, exIndex) => (
          <div key={exercise.id} className="exercise-card">
            <div className="exercise-header">
              <div className="exercise-info">
                <span className="exercise-number">{exIndex + 1}</span>
                <div>
                  <h3 className="exercise-name">{getExerciseName(exercise.exercise, exercise.exercise_id)}</h3>
                  <p className="exercise-meta">
                    {exercise.sets.length} {t('common.sets')} · {exercise.rest_seconds ? `${exercise.rest_seconds}s ${t('common.rest')}` : ''}
                  </p>
                  {(() => {
                    const prev = lastPerformance(history, exercise.exercise_id);
                    if (!prev) return null;
                    return (
                      <p className="exercise-last">
                        {t('charts.lastTime')}: {prev.sets.map((s) => `${s.weight_kg}×${s.reps}`).join(', ')}
                      </p>
                    );
                  })()}
                </div>
              </div>
              <div className="exercise-actions">
                <button className="icon-btn" onClick={() => removeExerciseFromActive(exIndex)} aria-label={t('common.remove')}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </svg>
                </button>
              </div>
            </div>

            <div className="sets-list">
              {exercise.sets.map((set, setIndex) => (
                <div key={set.id} className={`set-row ${set.completed ? 'completed' : ''}`}>
                  <div className="set-number">
                    <span>{t('common.set')} {setIndex + 1}</span>
                  </div>
                  <div className="set-inputs">
                    <div className="input-group">
                      <label>{t('workout.weight')}</label>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        value={set.weight_kg || ''}
                        onChange={(e) => updateSet(exIndex, setIndex, 'weight', parseFloat(e.target.value) || 0)}
                        placeholder={t('workout.weightPlaceholder')}
                        inputMode="decimal"
                        disabled={set.completed}
                      />
                      <span className="unit">kg</span>
                    </div>
                    <div className="input-group">
                      <label>{t('workout.reps')}</label>
                      <input
                        type="number"
                        min="0"
                        value={set.reps || ''}
                        onChange={(e) => updateSet(exIndex, setIndex, 'reps', parseInt(e.target.value) || 0)}
                        placeholder={t('workout.repsPlaceholder')}
                        inputMode="numeric"
                        disabled={set.completed}
                      />
                      <span className="unit">{t('workout.reps')}</span>
                    </div>
                    {set.rpe !== undefined && (
                      <div className="input-group">
                        <label>{t('workout.rpe')}</label>
                        <input
                          type="number"
                          step="0.5"
                          min="1"
                          max="10"
                          value={set.rpe || ''}
                          onChange={(e) => updateSet(exIndex, setIndex, 'rpe', parseFloat(e.target.value))}
                          placeholder={t('workout.rpePlaceholder')}
                          inputMode="decimal"
                          disabled={set.completed}
                        />
                      </div>
                    )}
                  </div>
                  <button
                    className={`set-action-btn ${set.completed ? 'completed' : ''}`}
                    onClick={() => set.completed ? handleUndoSet(exIndex, setIndex) : handleCompleteSet(exIndex, setIndex)}
                    disabled={set.completed && restExerciseIndex === exIndex}
                  >
                    {set.completed ? (
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M19 13l-7 7-7-7"></path>
                        <path d="M5 13l7 7 7-7"></path>
                      </svg>
                    ) : (
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="20 6 9 17 4 12"></polyline>
                      </svg>
                    )}
                  </button>
                </div>
              ))}
              <button className="add-set-btn" onClick={() => addSetToExercise(exIndex)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="12" y1="5" x2="12" y2="19"></line>
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                </svg>
                {t('workout.addSet')}
              </button>
            </div>
          </div>
        ))}

        {exercises.length === 0 && (
          <div className="empty-workout">
            <p>{t('workout.noExercises')}</p>
          </div>
        )}

        <button className="btn btn-secondary btn-full add-exercise-btn" onClick={() => setShowPicker(true)}>
          + {t('workout.addExercise')}
        </button>
      </div>

      {/* Bottom Actions */}
      <div className="workout-bottom-actions">
        <button className="btn btn-secondary btn-full" onClick={() => setShowDiscardDialog(true)}>
          {t('workout.discardWorkout')}
        </button>
        <button className="btn btn-primary btn-full" onClick={() => setShowCompleteDialog(true)} disabled={completedSets === 0}>
          {t('workout.finishWorkout')}
        </button>
      </div>

      {/* Oefening kiezen */}
      {showPicker && (
        <div className="exercise-picker-overlay" onClick={() => setShowPicker(false)}>
          <div className="exercise-picker" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t('workout.chooseExercise')}>
            <div className="exercise-picker-header">
              <h3>{t('workout.chooseExercise')}</h3>
              <button className="icon-btn" onClick={() => setShowPicker(false)} aria-label={t('common.close')}>✕</button>
            </div>
            <input
              className="exercise-picker-search"
              type="search"
              autoFocus
              value={pickerSearch}
              onChange={(e) => setPickerSearch(e.target.value)}
              placeholder={t('common.searchExercises')}
            />
            <div className="exercise-picker-list">
              {filteredLibrary.length === 0 && <p className="exercise-picker-empty">{t('exercises.noExercises')}</p>}
              {filteredLibrary.map((ex) => (
                <button key={ex.id} className="exercise-picker-item" onClick={() => handlePickExercise(ex.id)}>
                  <span className="exercise-picker-name">{getExerciseName(ex)}</span>
                  <span className="exercise-picker-meta">{t(`muscles.${ex.primary_muscle_group}`)} · {t(`equipment.${ex.equipment}`)}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Dialogs */}
      {showDiscardDialog && (
        <ConfirmDialog
          title={t('workout.discardWorkout')}
          message={t('workout.discardConfirm')}
          onConfirm={() => {
            discardWorkout();
            setShowDiscardDialog(false);
            navigate('/workout');
          }}
          onCancel={() => setShowDiscardDialog(false)}
          confirmText={t('workout.discard')}
          variant="danger"
        />
      )}

      {showCompleteDialog && (
        <div className="exercise-picker-overlay" onClick={() => !finishing && setShowCompleteDialog(false)}>
          <div className="finish-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t('workout.finishWorkout')}>
            <h3>{t('workout.finishWorkout')}</h3>
            <p className="finish-sub">{t('workout.cardioQuestion')}</p>
            <div className="cardio-choice">
              <button className={`cardio-opt ${cardioDone === true ? 'active' : ''}`} onClick={() => setCardioDone(true)}>✅ {t('common.yes')}</button>
              <button className={`cardio-opt ${cardioDone === false ? 'active' : ''}`} onClick={() => { setCardioDone(false); setCardioMin(''); }}>❌ {t('common.no')}</button>
            </div>
            {cardioDone === true && (
              <div className="cardio-minutes">
                <label>{t('workout.cardioMinutes')}</label>
                <input
                  type="number" min="0" inputMode="numeric"
                  value={cardioMin}
                  onChange={(e) => setCardioMin(e.target.value)}
                  placeholder="20"
                />
                <span className="unit">min</span>
              </div>
            )}
            <div className="finish-actions">
              <button className="btn btn-secondary btn-full" disabled={finishing} onClick={() => setShowCompleteDialog(false)}>
                {t('common.back')}
              </button>
              <button
                className="btn btn-primary btn-full"
                disabled={finishing}
                onClick={async () => {
                  setFinishing(true);
                  await finishWorkout(cardioDone ? { did: true, minutes: parseInt(cardioMin) || undefined } : { did: false });
                  navigate('/progress');
                }}
              >
                {t('workout.finish')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ActiveWorkoutScreen;