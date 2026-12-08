// ============================================
// PROGRAMS SCREEN
// ============================================

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useProgramStore } from '../stores/programStore';
import { useExerciseStore } from '../stores/exerciseStore';
import { PROGRAM_TEMPLATES, type ProgramTemplate } from '../lib/templates';
import { getExerciseName } from '../utils/exerciseName';
import { ProgramCard } from '../components/ProgramCard';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { Program } from '../types';
import './ProgramsScreen.css';

export const ProgramsScreen: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { programs, activeProgramId, fetchPrograms, fetchTemplates, setActiveProgram, deleteProgram, createProgram } = useProgramStore();
  const { exercises: library, fetchExercises } = useExerciseStore();
  const [usingTemplate, setUsingTemplate] = useState<string | null>(null);
  const [showTemplates, setShowTemplates] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    fetchPrograms();
    fetchTemplates();
    fetchExercises();
  }, [fetchPrograms, fetchTemplates, fetchExercises]);

  // Schema kiezen: starten gebeurt op de beginpagina
  const handleUseProgram = (program: Program) => {
    setActiveProgram(program.id);
    navigate('/');
  };

  const handleCreateProgram = () => {
    navigate('/programs/builder');
  };

  const confirmDelete = () => {
    if (deleteConfirm) {
      deleteProgram(deleteConfirm.id);
      setDeleteConfirm(null);
    }
  };

  const lang = (i18n.language || 'tr').slice(0, 2) as 'tr' | 'en' | 'nl';

  const useTemplate = async (tpl: ProgramTemplate) => {
    setUsingTemplate(tpl.id);
    try {
      const resolve = (nameEn: string) => {
        const ex = library.find((e) => e.name_en === nameEn)
          || library.find((e) => e.name === nameEn)
          || library.find((e) => (e.name_en || '').toLowerCase() === nameEn.toLowerCase());
        return ex?.id;
      };
      const days = tpl.days.map((d) => ({
        name: d.name[lang] || d.name.en,
        exercises: d.exercises
          .map((ex) => ({ exercise_id: resolve(ex.nameEn), target_sets: ex.sets, target_reps: ex.reps, target_weight: 0 }))
          .filter((ex) => ex.exercise_id),
      }));
      const saved = await createProgram({
        name: tpl.name[lang] || tpl.name.en,
        description: tpl.description[lang] || tpl.description.en,
        schedule_type: 'fixed_days',
        schedule_data: { days_per_week: tpl.daysPerWeek },
        is_active: true,
        days,
      } as never);
      // Nieuw schema meteen actief: op de beginpagina staat de eerste dag klaar
      if (saved) setActiveProgram((saved as Program).id);
      setShowTemplates(false);
      navigate('/');
    } finally {
      setUsingTemplate(null);
    }
  };

  return (
    <div className="programs-screen screen">
      {/* Header */}
      <header className="screen-header">
        <div>
          <h1 className="screen-title">{t('programs.title')}</h1>
          <p className="screen-subtitle">{t('programs.subtitle')}</p>
        </div>
        <div className="header-actions">
          <button className="icon-btn" onClick={() => setShowTemplates(!showTemplates)} aria-label={showTemplates ? t('programs.myPrograms') : t('programs.templates')}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4" y="3" width="16" height="18" rx="2"></rect>
              <line x1="8" y1="8" x2="16" y2="8"></line>
              <line x1="8" y1="12" x2="16" y2="12"></line>
              <line x1="8" y1="16" x2="13" y2="16"></line>
            </svg>
          </button>
          <button className="icon-btn btn-primary" onClick={handleCreateProgram} aria-label={t('common.create')}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
          </button>
        </div>
      </header>

      {/* Tab Switcher */}
      <div className="tab-switcher">
        <button
          className={`tab-btn ${!showTemplates ? 'active' : ''}`}
          onClick={() => setShowTemplates(false)}
        >
          {t('programs.myPrograms')}
          <span className="tab-count">{programs.length}</span>
        </button>
        <button
          className={`tab-btn ${showTemplates ? 'active' : ''}`}
          onClick={() => setShowTemplates(true)}
        >
          {t('programs.templates')}
          <span className="tab-count">{PROGRAM_TEMPLATES.length}</span>
        </button>
      </div>

      {/* Programs List */}
      <section className="section">
        {showTemplates ? (
          <div className="templates-grid">
            {PROGRAM_TEMPLATES.map((tpl) => (
              <article key={tpl.id} className="template-card">
                <div className="template-head">
                  <h3>{tpl.name[lang] || tpl.name.en}</h3>
                  <span className={`template-level lvl-${tpl.level}`}>{t(`program.difficulty.${tpl.level}`)}</span>
                </div>
                <p className="template-desc">{tpl.description[lang] || tpl.description.en}</p>
                <div className="template-days">
                  {tpl.days.map((d, i) => (
                    <div key={i} className="template-day">
                      <span className="template-day-name">{d.name[lang] || d.name.en}</span>
                      <span className="template-day-list">
                        {d.exercises.map((ex) => {
                          const found = library.find((e) => e.name_en === ex.nameEn);
                          return `${getExerciseName(found, ex.nameEn)} ${ex.sets}×${ex.reps}`;
                        }).join(' · ')}
                      </span>
                    </div>
                  ))}
                </div>
                <button className="btn btn-primary btn-full" disabled={usingTemplate === tpl.id} onClick={() => useTemplate(tpl)}>
                  {usingTemplate === tpl.id ? t('common.loading') : t('programs.useTemplate')}
                </button>
              </article>
            ))}
          </div>
        ) : programs.length > 0 ? (
          <div className="programs-grid">
            {programs.map(program => (
              <ProgramCard
                key={program.id}
                program={program}
                isActive={program.id === activeProgramId}
                onClick={() => navigate(`/programs/builder/${program.id}`)}
                onEdit={(e) => {
                  e.stopPropagation();
                  navigate(`/programs/builder/${program.id}`);
                }}
                startLabel={t('programs.useThisPlan')}
                onStartWorkout={program.id === activeProgramId ? undefined : (e) => {
                  e.stopPropagation();
                  handleUseProgram(program as Program);
                }}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="m6.5 6.5 11 11"/><path d="m21 21-1-1"/><path d="m3 3 1 1"/><path d="m18 22 4-4"/><path d="m2 6 4-4"/><path d="m3 10 7-7"/><path d="m14 21 7-7"/>
            </svg>
            <h3>{t('programs.noPrograms')}</h3>
            <p>{t('programs.noProgramsDesc')}</p>
            <button className="btn btn-primary" onClick={handleCreateProgram}>
              {t('programs.createFirstProgram')}
            </button>
          </div>
        )}
      </section>

      {/* Delete Confirm Dialog */}
      {deleteConfirm && (
        <ConfirmDialog
          onCancel={() => setDeleteConfirm(null)}
          onConfirm={confirmDelete}
          title={t('programs.deleteProgram')}
          message={t('programs.deleteConfirm', { name: deleteConfirm.name })}
          confirmText={t('common.delete')}
          variant="danger"
        />
      )}
    </div>
  );
};

export default ProgramsScreen;