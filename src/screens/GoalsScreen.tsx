// ============================================
// GOALS SCREEN
// ============================================

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useProgressStore } from '../stores/progressStore';
import { useAuthStore } from '../stores/authStore';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { MuscleGroup } from '../types';
import './GoalsScreen.css';

const GOAL_TYPES = [
  { id: 'strength', label: 'goals.strength', icon: '💪', color: '#ef4444' },
  { id: 'hypertrophy', label: 'goals.hypertrophy', icon: '🏋️', color: '#f59e0b' },
  { id: 'endurance', label: 'goals.endurance', icon: '🏃', color: '#10b981' },
  { id: 'weight_loss', label: 'goals.weightLoss', icon: '⚖️', color: '#3b82f6' },
  { id: 'flexibility', label: 'goals.flexibility', icon: '🧘', color: '#8b5cf6' },
  { id: 'consistency', label: 'goals.consistency', icon: '📅', color: '#ec4899' },
];

export const GoalsScreen: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const { goals, fetchGoals, createGoal, updateGoal, deleteGoal } = useProgressStore();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState<any>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    type: 'strength',
    target_value: '',
    unit: 'kg',
    exercise_id: '',
    muscle_group: '' as MuscleGroup | '',
    deadline: '',
    is_active: true,
  });

  useEffect(() => {
    fetchGoals();
  }, [fetchGoals]);

  const handleSubmit = async () => {
    if (!formData.target_value) return;

    const goalData = {
      user_id: user?.id,
      type: formData.type as any,
      target_value: parseFloat(formData.target_value),
      current_value: 0,
      unit: formData.unit,
      exercise_id: formData.exercise_id || undefined,
      muscle_group: formData.muscle_group || undefined,
      deadline: formData.deadline || undefined,
      is_active: formData.is_active,
    };

    if (editingGoal) {
      await updateGoal(editingGoal.id, goalData);
    } else {
      await createGoal(goalData);
    }
    resetForm();
    setShowCreateModal(false);
  };

  const resetForm = () => {
    setFormData({
      type: 'strength',
      target_value: '',
      unit: 'kg',
      exercise_id: '',
      muscle_group: '',
      deadline: '',
      is_active: true,
    });
    setEditingGoal(null);
  };

  const handleEdit = (goal: any) => {
    setEditingGoal(goal);
    setFormData({
      type: goal.type,
      target_value: goal.target_value.toString(),
      unit: goal.unit,
      exercise_id: goal.exercise_id || '',
      muscle_group: goal.muscle_group || '',
      deadline: goal.deadline ? goal.deadline.split('T')[0] : '',
      is_active: goal.is_active,
    });
    setShowCreateModal(true);
  };

  const handleDelete = async () => {
    if (deleteConfirm) {
      await deleteGoal(deleteConfirm);
      setDeleteConfirm(null);
    }
  };

  const getProgress = (goal: any) => {
    // This would be calculated based on actual data
    return Math.min(100, (goal.current_value / goal.target_value) * 100);
  };

  const activeGoals = goals.filter(g => g.is_active && !g.achieved_at);
  const completedGoals = goals.filter(g => g.achieved_at);

  return (
    <div className="goals-screen screen">
      {/* Header */}
      <header className="screen-header">
        <div>
          <h1 className="screen-title">{t('goals.title')}</h1>
          <p className="screen-subtitle">{t('goals.subtitle')}</p>
        </div>
        <button className="btn btn-primary" onClick={() => { resetForm(); setShowCreateModal(true); }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
          {t('goals.createGoal')}
        </button>
      </header>

      {/* Active Goals */}
      <section className="section">
        <div className="section-header">
          <h2 className="section-title">{t('goals.activeGoals')}</h2>
          <span className="goal-count">{activeGoals.length}</span>
        </div>

        {activeGoals.length > 0 ? (
          <div className="goals-list">
            {activeGoals.map(goal => {
              const progress = getProgress(goal);
              const typeConfig = GOAL_TYPES.find(t => t.id === goal.type);
              return (
                <div key={goal.id} className="goal-card">
                  <div className="goal-header">
                    <div className="goal-icon" style={{ background: typeConfig?.color }}>
                      {typeConfig?.icon}
                    </div>
                    <div className="goal-info">
                      <h3 className="goal-title">{t(`goals.types.${goal.type}`) || goal.type}</h3>
                      <p className="goal-description">{goal.exercise_id ? `Exercise: ${goal.exercise_id}` : goal.muscle_group ? `Muscle: ${goal.muscle_group}` : t('goals.noDescription')}</p>
                    </div>
                    <div className="goal-actions">
                      <button className="icon-btn" onClick={() => handleEdit(goal)}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                        </svg>
                      </button>
                      <button className="icon-btn danger" onClick={() => setDeleteConfirm(goal.id)}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="3 6 5 6 21 6"></polyline>
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                      </button>
                    </div>
                  </div>
                  <div className="goal-progress">
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: `${progress}%`, background: typeConfig?.color }}></div>
                    </div>
                    <div className="progress-info">
                      <span>{progress.toFixed(0)}%</span>
                      <span>{goal.current_value} / {goal.target_value} {goal.unit}</span>
                      {goal.deadline && (
                        <span className="deadline">{t('goals.deadline')}: {new Date(goal.deadline).toLocaleDateString()}</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="empty-state">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
            </svg>
            <h3>{t('goals.noActiveGoals')}</h3>
            <p>{t('goals.createFirstGoal')}</p>
            <button className="btn btn-primary" onClick={() => { resetForm(); setShowCreateModal(true); }}>
              {t('goals.createGoal')}
            </button>
          </div>
        )}
      </section>

      {/* Completed Goals */}
      {completedGoals.length > 0 && (
        <section className="section">
          <div className="section-header">
            <h2 className="section-title">{t('goals.completedGoals')}</h2>
            <span className="goal-count">{completedGoals.length}</span>
          </div>
          <div className="goals-list">
            {completedGoals.map(goal => {
              const typeConfig = GOAL_TYPES.find(t => t.id === goal.type);
              return (
                <div key={goal.id} className="goal-card completed">
                  <div className="goal-header">
                    <div className="goal-icon" style={{ background: typeConfig?.color }}>
                      {typeConfig?.icon}
                    </div>
                    <div className="goal-info">
                      <h3 className="goal-title">{t(`goals.types.${goal.type}`) || goal.type}</h3>
                      <p className="goal-completed">{t('goals.completedOn')} {new Date(goal.achieved_at!).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="goal-progress">
                    <div className="progress-bar completed">
                      <div className="progress-fill" style={{ width: '100%', background: 'var(--color-success)' }}></div>
                    </div>
                    <div className="progress-info">
                      <span className="completed-badge">{t('goals.completed')}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Create/Edit Goal Modal */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => { setShowCreateModal(false); resetForm(); }}>
          <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingGoal ? t('goals.editGoal') : t('goals.createGoal')}</h2>
              <button className="modal-close" onClick={() => { setShowCreateModal(false); resetForm(); }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">{t('goals.type')}</label>
                <div className="goal-type-selector">
                  {GOAL_TYPES.map(type => (
                    <button
                      key={type.id}
                      className={`goal-type-btn ${formData.type === type.id ? 'selected' : ''}`}
                      onClick={() => setFormData(prev => ({ ...prev, type: type.id }))}
                    >
                      <span className="type-icon">{type.icon}</span>
                      <span className="type-label">{t(type.label)}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">{t('goals.targetValue')}</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    className="form-input"
                    placeholder={t('goals.targetValuePlaceholder')}
                    value={formData.target_value}
                    onChange={e => setFormData(prev => ({ ...prev, target_value: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">{t('goals.unit')}</label>
                  <select
                    className="form-input"
                    value={formData.unit}
                    onChange={e => setFormData(prev => ({ ...prev, unit: e.target.value }))}
                  >
                    <option value="kg">{t('common.kg')}</option>
                    <option value="lb">{t('common.lb')}</option>
                    <option value="reps">{t('workout.reps')}</option>
                    <option value="sets">{t('common.sets')}</option>
                    <option value="minutes">{t('common.min')}</option>
                    <option value="days">{t('common.days')}</option>
                    <option value="workouts">{t('common.workouts')}</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">{t('goals.deadline')}</label>
                  <input
                    type="date"
                    className="form-input"
                    value={formData.deadline}
                    onChange={e => setFormData(prev => ({ ...prev, deadline: e.target.value }))}
                    min={new Date().toISOString().split('T')[0]}
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button className="btn btn-secondary" onClick={() => { setShowCreateModal(false); resetForm(); }}>
                  {t('common.cancel')}
                </button>
                <button className="btn btn-primary" onClick={handleSubmit}>
                  {t('common.save')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm Dialog */}
      {deleteConfirm && (
        <ConfirmDialog
          onCancel={() => setDeleteConfirm(null)}
          onConfirm={handleDelete}
          title={t('goals.deleteGoal')}
          message={t('goals.deleteConfirm')}
          confirmText={t('common.delete')}
          variant="danger"
        />
      )}
    </div>
  );
};

export default GoalsScreen;