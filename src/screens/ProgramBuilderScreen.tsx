// ============================================
// PROGRAM BUILDER SCREEN
// ============================================

import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams, useNavigate } from 'react-router-dom';
import { useProgramStore } from '../stores/programStore';
import { getExerciseName } from '../utils/exerciseName';
import { useExerciseStore } from '../stores/exerciseStore';
import { useAuthStore } from '../stores/authStore';
import { ConfirmDialog } from '../components/ConfirmDialog';
import './ProgramBuilderScreen.css';

export const ProgramBuilderScreen: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { programId } = useParams<{ programId?: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const isStaff = user?.role === 'owner' || user?.role === 'admin';
  const { programs, fetchPrograms, createProgram, updateProgram, deleteProgram } = useProgramStore();
  const { exercises, fetchExercises } = useExerciseStore();
  const [showAddExercise, setShowAddExercise] = useState(false);
  const [activeDayId, setActiveDayId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(false);

  // Program form state
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    schedule_data: { days_per_week: 3 } as { days_per_week: number },
    is_template: false,
    days: [] as any[],
  });

  const program = programId ? programs.find(p => p.id === programId) : null;

  // Gegevens één keer ophalen (niet bij elke wijziging: dat gaf een eindeloze lus
  // die je bewerkingen steeds wiste)
  useEffect(() => {
    fetchPrograms();
    fetchExercises();
  }, [fetchPrograms, fetchExercises]);

  // Formulier één keer vullen: met het bestaande programma, of leeg voor een nieuw
  const loadedFor = useRef<string | null>(null);
  useEffect(() => {
    if (programId) {
      if (!program || loadedFor.current === programId) return;
      loadedFor.current = programId;
      setFormData({
        name: program.name,
        description: program.description || '',
        schedule_data: { days_per_week: program.schedule_data?.days_per_week ?? 3 },
        is_template: program.is_template || false,
        days: program.days?.map((day: any) => ({
          id: day.id,
          name: day.name || day.day_name,
          day_order: day.day_order,
          exercises: day.exercises?.map((ex: any) => ({
            id: ex.id,
            exercise_id: ex.exercise_id,
            exercise: ex.exercise,
            target_sets: ex.target_sets ?? 3,
            target_reps: ex.target_reps_min ?? ex.target_reps ?? 10,
            target_weight: ex.target_weight_kg ?? 0,
          })) || [],
        })) || [],
      });
    } else {
      if (loadedFor.current === 'new') return;
      loadedFor.current = 'new';
      // Default empty program
      setFormData({
        name: '',
        description: '',
        schedule_data: { days_per_week: 3 },
        is_template: false,
        days: [{ id: 'day-1', day_order: 0, name: t('common.day') + ' 1', exercises: [] }],
      });
    }
  }, [programId, program]);

  const handleSave = async () => {
    if (!formData.name.trim()) return;

    const programData = {
      user_id: user?.id,
      name: formData.name,
      description: formData.description,
      schedule_type: 'fixed_days' as const,
      schedule_data: formData.schedule_data,
      is_active: !formData.is_template,
      is_template: formData.is_template,
      days: formData.days.map((day, index) => ({
        ...day,
        day_order: index,
        exercises: day.exercises.map((ex: any, exIndex: number) => ({
          ...ex,
          order_index: exIndex,
        })),
      })),
    };

    if (programId) {
      await updateProgram(programId, programData);
    } else {
      await createProgram(programData as any);
    }
    navigate('/programs');
  };

  const handleDelete = async () => {
    if (programId) {
      await deleteProgram(programId);
      navigate('/programs');
    }
    setDeleteConfirm(false);
  };

  const triggerDelete = () => {
    setDeleteConfirm(true);
  };

  const addDay = () => {
    const newDay = {
      id: `day-${Date.now()}`,
      day_order: formData.days.length,
      name: `${t('common.day')} ${formData.days.length + 1}`,
      exercises: [],
    };
    setFormData(prev => ({ ...prev, days: [...prev.days, newDay] }));
  };

  // Dag kopiëren: als nieuwe dag achteraan, of over een bestaande dag heen
  // (bv. PPL 2x per week: dag 1 → dag 4), zodat je niets opnieuw moet invoeren.
  const [copyFrom, setCopyFrom] = useState<string | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cloneExercises = (list: any[]) =>
    list.map((ex: any, i: number) => ({ ...ex, id: `ex-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}` }));
  const copyDay = (sourceId: string, targetId: string | 'new') => {
    setFormData(prev => {
      const source = prev.days.find(d => d.id === sourceId);
      if (!source) return prev;
      if (targetId === 'new') {
        const copy = { ...source, id: `day-${Date.now()}`, day_order: prev.days.length, exercises: cloneExercises(source.exercises) };
        return { ...prev, days: [...prev.days, copy] };
      }
      return {
        ...prev,
        days: prev.days.map(d => (d.id === targetId ? { ...d, name: source.name, exercises: cloneExercises(source.exercises) } : d)),
      };
    });
    setCopyFrom(null);
  };

  const removeDay = (dayId: string) => {
    if (formData.days.length <= 1) return;
    setFormData(prev => ({
      ...prev,
      days: prev.days.filter(d => d.id !== dayId).map((d, index) => ({ ...d, day_order: index })),
    }));
  };

  const addExerciseToDay = (dayId: string, exerciseId: string) => {
    const exercise = exercises.find(e => e.id === exerciseId);
    if (!exercise) return;

    setFormData(prev => ({
      ...prev,
      days: prev.days.map(day =>
        day.id === dayId
          ? {
              ...day,
              exercises: [
                ...day.exercises,
                {
                  id: `ex-${Date.now()}`,
                  exercise_id: exercise.id,
                  exercise,
                  target_sets: 3,
                  target_reps: 10,
                  target_weight: 0,
                },
              ],
            }
          : day
      ),
    }));
    setShowAddExercise(false);
    setSearchQuery('');
  };

  const updateExerciseField = (dayId: string, exId: string, field: 'target_sets' | 'target_reps' | 'target_weight', value: number) => {
    setFormData(prev => ({
      ...prev,
      days: prev.days.map(day =>
        day.id === dayId
          ? { ...day, exercises: day.exercises.map((ex: any) => (ex.id === exId ? { ...ex, [field]: value } : ex)) }
          : day
      ),
    }));
  };

  const openAddExercise = (dayId: string) => {
    setActiveDayId(dayId);
    setSearchQuery('');
    setShowAddExercise(true);
  };

  const removeExerciseFromDay = (dayId: string, exerciseId: string) => {
    setFormData(prev => ({
      ...prev,
      days: prev.days.map(day =>
        day.id === dayId
          ? {
              ...day,
              exercises: day.exercises.filter((ex: any) => ex.id !== exerciseId).map((ex: any, index: number) => ({ ...ex, order_index: index })),
            }
          : day
      ),
    }));
  };

  // Zoeken in alle talen (+ spiergroep), tonen in de taal van de app, alfabetisch
  const q = searchQuery.trim().toLowerCase();
  const filteredExercises = exercises
    .filter(e =>
      !q ||
      [e.name, e.name_en, e.name_nl, e.primary_muscle_group, t(`muscles.${e.primary_muscle_group}`)]
        .some((v) => v?.toLowerCase().includes(q))
    )
    .sort((a, b) => getExerciseName(a).localeCompare(getExerciseName(b), i18n.language));

  return (
    <div className="program-builder-screen screen">
      {/* Header */}
      <header className="screen-header">
        <div>
          <h1 className="screen-title">{programId ? t('programs.editProgram') : t('programs.createProgram')}</h1>
          <p className="screen-subtitle">{t('programs.builderSubtitle')}</p>
        </div>
        {programId && (
          <button className="icon-btn btn-danger-ghost" onClick={triggerDelete} aria-label={t('common.delete')}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>
        )}
      </header>

      {/* Basic Info */}
      <section className="section">
        <div className="form-grid">
          <div className="form-group full-width">
            <label className="form-label">{t('programs.name')}</label>
            <input
              type="text"
              className="form-input"
              placeholder={t('programs.namePlaceholder')}
              value={formData.name}
              onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
            />
          </div>
          <div className="form-group full-width">
            <label className="form-label">{t('programs.description')}</label>
            <textarea
              className="form-input"
              placeholder={t('programs.descriptionPlaceholder')}
              value={formData.description}
              onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
              rows={3}
            />
          </div>
          <div className="form-group">
            <label className="form-label">{t('programs.daysPerWeek')}</label>
            <select
              className="form-input"
              value={formData.schedule_data.days_per_week}
              onChange={e => setFormData(prev => ({ ...prev, schedule_data: { ...prev.schedule_data, days_per_week: parseInt(e.target.value) } }))}
            >
              {[2, 3, 4, 5, 6, 7].map(d => (
                <option key={d} value={d}>{d} {t('common.days')}</option>
              ))}
            </select>
          </div>
          {isStaff && (
          <div className="form-group checkbox-group">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={formData.is_template}
                onChange={e => setFormData(prev => ({ ...prev, is_template: e.target.checked }))}
                className="checkbox-input"
              />
              <span className="checkbox-custom"></span>
              <span className="checkbox-text">{t('programs.saveAsTemplate')}</span>
            </label>
          </div>
          )}
        </div>
      </section>

      {/* Days */}
      <section className="section">
        <div className="section-header">
          <h2 className="section-title">{t('programs.workoutDays')}</h2>
          <button className="btn btn-secondary btn-sm" onClick={addDay}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            {t('programs.addDay')}
          </button>
        </div>

        <div className="days-list">
          {formData.days.map((day, dayIndex) => (
            <div key={day.id} className="day-card">
              <div className="day-header">
                <div className="day-title-row">
                  <span className="day-number">{dayIndex + 1}</span>
                  <input
                    type="text"
                    className="day-name-input"
                    value={day.name}
                    onChange={e => setFormData(prev => ({
                      ...prev,
                      days: prev.days.map((d, i) => i === dayIndex ? { ...d, name: e.target.value } : d),
                    }))}
                    placeholder={t('programs.dayNamePlaceholder')}
                  />
                  <span className="day-exercise-count">{day.exercises.length} {t('common.exercises')}</span>
                </div>
                <button
                  className="icon-btn"
                  onClick={() => setCopyFrom(day.id)}
                  aria-label={t('programs.copyDay')}
                  title={t('programs.copyDay')}
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                  </svg>
                </button>
                {formData.days.length > 1 && (
                  <button
                    className="icon-btn danger"
                    onClick={() => removeDay(day.id)}
                    aria-label={t('programs.removeDay')}
                    title={t('programs.removeDay')}
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="3 6 5 6 21 6"></polyline>
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    </svg>
                  </button>
                )}
              </div>

              <div className="day-exercises">
                {day.exercises.length > 0 ? (
                  day.exercises.map((exercise: any, exIndex: number) => (
                    <div key={exercise.id} className="exercise-row builder">
                      <div className="exercise-row-top">
                        <span className="exercise-order">{exIndex + 1}</span>
                        <span className="exercise-name">{getExerciseName(exercise.exercise || exercises.find((e: any) => e.id === exercise.exercise_id), t('common.loading'))}</span>
                        <button className="icon-btn danger" onClick={() => removeExerciseFromDay(day.id, exercise.id)} aria-label={t('common.remove')}>
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                          </svg>
                        </button>
                      </div>
                      <div className="exercise-targets">
                        <label className="target-field">
                          <span>{t('common.sets')}</span>
                          <div className="stepper">
                            <button type="button" onClick={() => updateExerciseField(day.id, exercise.id, 'target_sets', Math.max(1, (exercise.target_sets || 3) - 1))} aria-label="-">−</button>
                            <input type="number" min="1" max="10" value={exercise.target_sets ?? 3} onChange={e => updateExerciseField(day.id, exercise.id, 'target_sets', Math.max(1, parseInt(e.target.value) || 1))} />
                            <button type="button" onClick={() => updateExerciseField(day.id, exercise.id, 'target_sets', Math.min(10, (exercise.target_sets || 3) + 1))} aria-label="+">+</button>
                          </div>
                        </label>
                        <label className="target-field">
                          <span>{t('workout.reps')}</span>
                          <input type="number" min="1" max="50" value={exercise.target_reps ?? 10} onChange={e => updateExerciseField(day.id, exercise.id, 'target_reps', Math.max(1, parseInt(e.target.value) || 1))} />
                        </label>
                        <label className="target-field">
                          <span>{t('workout.weight')} (kg)</span>
                          <input type="number" min="0" step="2.5" value={exercise.target_weight ?? 0} onChange={e => updateExerciseField(day.id, exercise.id, 'target_weight', Math.max(0, parseFloat(e.target.value) || 0))} placeholder="0" />
                        </label>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="day-empty">{t('programs.noExercisesYet')}</p>
                )}
                <button type="button" className="day-add-exercise" onClick={() => openAddExercise(day.id)}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <line x1="12" y1="5" x2="12" y2="19"></line>
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                  </svg>
                  {t('programs.addExercise')}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Dag kopiëren */}
      {copyFrom && (() => {
        const source = formData.days.find(d => d.id === copyFrom);
        if (!source) return null;
        return (
          <div className="modal-overlay copy-day-overlay" onClick={() => setCopyFrom(null)}>
            <div className="modal copy-day-sheet" onClick={e => e.stopPropagation()} role="dialog" aria-label={t('programs.copyDay')}>
              <h3>{t('programs.copyDayTitle', { name: source.name || `${t('common.day')} ${source.day_order + 1}` })}</h3>
              <p className="copy-day-sub">{t('programs.copyDaySub', { count: source.exercises.length })}</p>
              <button className="btn btn-primary btn-full" onClick={() => copyDay(source.id, 'new')}>
                + {t('programs.copyAsNewDay')}
              </button>
              {formData.days.filter(d => d.id !== source.id).length > 0 && (
                <>
                  <p className="copy-day-or">{t('programs.copyOverDay')}</p>
                  <div className="copy-day-targets">
                    {formData.days.filter(d => d.id !== source.id).map(d => (
                      <button key={d.id} className="copy-day-target" onClick={() => copyDay(source.id, d.id)}>
                        <span className="copy-day-num">{d.day_order + 1}</span>
                        <span className="copy-day-name">{d.name || `${t('common.day')} ${d.day_order + 1}`}</span>
                        <span className="copy-day-count">{d.exercises.length} {t('programs.exercisesShort')}</span>
                      </button>
                    ))}
                  </div>
                  <p className="copy-day-warn">{t('programs.copyOverWarn')}</p>
                </>
              )}
              <button className="btn btn-secondary btn-full" onClick={() => setCopyFrom(null)}>{t('common.cancel')}</button>
            </div>
          </div>
        );
      })()}

      {/* Add Exercise Modal */}
      {showAddExercise && (
        <div className="modal-overlay picker-overlay-top" onClick={() => setShowAddExercise(false)}>
          <div className="modal modal-lg picker-sheet" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{t('programs.addExercise')}</h2>
              <button className="modal-close" onClick={() => setShowAddExercise(false)}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <input
                  type="text"
                  className="form-input"
                  placeholder={t('common.searchExercises')}
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  autoFocus
                />
              </div>
              <div className="exercise-search-results">
                {filteredExercises.length > 0 ? (
                  filteredExercises.map(exercise => (
                    <button
                      key={exercise.id}
                      className="exercise-search-item"
                      onClick={() => addExerciseToDay(activeDayId || formData.days[0]?.id || '', exercise.id)}
                    >
                      <span className="exercise-search-name">{getExerciseName(exercise)}</span>
                      <span className="exercise-search-muscle">{t(`muscles.${exercise.primary_muscle_group}`, { defaultValue: exercise.primary_muscle_group })}</span>
                    </button>
                  ))
                ) : (
                  <p className="search-empty">{t('programs.noExercisesFound')}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Vaste actiebalk onderaan: duidelijk gescheiden knoppen */}
      <div className="builder-bottom-actions">
        <button className="btn btn-secondary" onClick={() => navigate('/programs')}>
          {t('common.cancel')}
        </button>
        <button className="btn btn-primary" onClick={handleSave}>
          {t('common.save')}
        </button>
      </div>

      {/* Delete Confirm Dialog */}
      {deleteConfirm && (
        <ConfirmDialog
          onCancel={() => setDeleteConfirm(false)}
          onConfirm={handleDelete}
          title={t('programs.deleteProgram')}
          message={t('programs.deleteConfirm', { name: formData.name })}
          confirmText={t('common.delete')}
          variant="danger"
        />
      )}
    </div>
  );
};

export default ProgramBuilderScreen;