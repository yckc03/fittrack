// ============================================
// EXERCISE LIBRARY SCREEN
// ============================================

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getExerciseName } from '../utils/exerciseName';
import { useExerciseStore } from '../stores/exerciseStore';
import './ExerciseLibraryScreen.css';

const MUSCLE_GROUPS = [
  'chest', 'back', 'shoulders', 'biceps', 'triceps', 'forearms', 'abs', 'obliques', 'lower_back', 'glutes', 'quadriceps', 'hamstrings', 'calves', 'adductors', 'abductors', 'traps', 'rear_delts', 'lats', 'cardio', 'full_body',
];

export const ExerciseLibraryScreen: React.FC = () => {
  const { t } = useTranslation();
  const { exercises, fetchExercises } = useExerciseStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMuscle, setFilterMuscle] = useState<string>('all');
  const [filterEquipment, setFilterEquipment] = useState<string>('all');

  useEffect(() => {
    fetchExercises();
  }, [fetchExercises]);

  const filteredExercises = exercises.filter(exercise => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch = !q ||
      [exercise.name, exercise.name_en, exercise.name_nl, exercise.primary_muscle_group]
        .some((v) => v?.toLowerCase().includes(q));
    const matchesMuscle = filterMuscle === 'all' || exercise.primary_muscle_group === filterMuscle;
    const matchesEquipment = filterEquipment === 'all' || exercise.equipment === filterEquipment;
    return matchesSearch && matchesMuscle && matchesEquipment;
  });

  const equipmentList = [...new Set(exercises.map(e => e.equipment).filter(Boolean))].sort();

  return (
    <div className="exercise-library-screen screen">
      {/* Header */}
      <header className="screen-header">
        <div>
          <h1 className="screen-title">{t('exercises.title')}</h1>
          <p className="screen-subtitle">{t('exercises.subtitle')}</p>
        </div>
      </header>

      {/* Search & Filters */}
      <section className="section filters-section">
        <div className="search-box">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input
            type="text"
            className="search-input"
            placeholder={t('exercises.searchPlaceholder')}
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">{t('exercises.muscleGroup')}</label>
            <select
              className="filter-select"
              value={filterMuscle}
              onChange={e => setFilterMuscle(e.target.value)}
            >
              <option value="all">{t('exercises.allMuscles')}</option>
              {MUSCLE_GROUPS.map(muscle => (
                <option key={muscle} value={muscle}>{t(`muscles.${muscle}`)}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">{t('exercises.equipment')}</label>
            <select
              className="filter-select"
              value={filterEquipment}
              onChange={e => setFilterEquipment(e.target.value)}
            >
              <option value="all">{t('exercises.allEquipment')}</option>
              {equipmentList.map(eq => (
                <option key={eq} value={eq}>{t(`equipment.${eq}`) || eq}</option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Exercises List */}
      <section className="section">
        <div className="section-header">
          <h2 className="section-title">{t('exercises.exercises')} ({filteredExercises.length})</h2>
        </div>
        {filteredExercises.length > 0 ? (
          <div className="exercises-list">
            {filteredExercises.map(exercise => (
              <div key={exercise.id} className="exercise-item">
                <div className="exercise-icon" style={{ backgroundColor: getMuscleColor(exercise.primary_muscle_group) }}>
                  {getMuscleIcon(exercise.primary_muscle_group)}
                </div>
                <div className="exercise-info">
                  <h3 className="exercise-name">{getExerciseName(exercise)}</h3>
                  <div className="exercise-meta">
                    <span className="muscle-tag">{t(`muscles.${exercise.primary_muscle_group}`) || exercise.primary_muscle_group}</span>
                    {exercise.equipment && (
                      <span className="equipment-tag">{t(`equipment.${exercise.equipment}`) || exercise.equipment}</span>
                    )}
                    {exercise.category && (
                      <span className="type-tag">{t(`exerciseCategories.${exercise.category}`) || exercise.category}</span>
                    )}
                  </div>
                </div>
                <button className="icon-btn" aria-label={t('common.details')}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="9 18 15 12 9 6"></polyline>
                  </svg>
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <h3>{t('exercises.noExercisesFound')}</h3>
            <p>{t('exercises.tryDifferentFilters')}</p>
          </div>
        )}
      </section>
    </div>
  );
};

const getMuscleColor = (muscleGroup?: string) => {
  const colors: Record<string, string> = {
    chest: '#ef4444',
    back: '#3b82f6',
    shoulders: '#f59e0b',
    arms: '#8b5cf6',
    legs: '#10b981',
    core: '#ec4899',
    cardio: '#06b6d4',
  };
  return colors[muscleGroup || ''] || '#64748b';
};

const getMuscleIcon = (muscleGroup?: string) => {
  const icons: Record<string, React.ReactNode> = {
    chest: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2z"></path><path d="M12 6v6l4 2"></path></svg>,
    back: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"></path><path d="M21 3v5h-5"></path></svg>,
    shoulders: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><rect x="2" y="7" width="20" height="10" rx="2"></rect><path d="M12 7v10"></path></svg>,
    arms: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2z"></path><path d="M12 6v6l4 2"></path></svg>,
    legs: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><path d="M17 18a5 5 0 0 0-10 0"></path><path d="M12 2v20"></path></svg>,
    core: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><path d="M12 6v6l4 2"></path></svg>,
    cardio: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"></path></svg>,
  };
  return icons[muscleGroup || ''] || <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle></svg>;
};

export default ExerciseLibraryScreen;