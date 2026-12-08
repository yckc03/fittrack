// ============================================
// COACH MANAGEMENT COMPONENT
// Assign coaches to clients, manage permissions
// ============================================

import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAdminStore } from '../../stores/adminStore';
import { ConfirmDialog } from '../ConfirmDialog';
import './CoachManagement.css';

export const CoachManagement: React.FC = () => {
  const { t } = useTranslation();
  const {
    coachClients,
    coachClientsLoading,
    users,
    fetchCoachClients,
    assignCoach,
    unassignCoach,
    updateCoachClientPermissions,
    fetchUsers,
    isOwner,
    isAdmin,
  } = useAdminStore();

  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedCoachId, setSelectedCoachId] = useState('');
  const [selectedClientId, setSelectedClientId] = useState('');
  const [showConfirmDialog, setShowConfirmDialog] = useState<{
    open: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    variant?: 'danger' | 'warning' | 'info';
  } | null>(null);
  const [defaultPermissions, setDefaultPermissions] = useState({
    view_workouts: true,
    view_progress: true,
    view_body_stats: false,
    view_photos: false,
    assign_programs: true,
  });

  // Get coaches (users with coach role)
  const coaches = users.filter((u) => u.role === 'coach' && u.status === 'active');
  // Get potential clients (users with user role)
  const potentialClients = users.filter((u) => u.role === 'user' && u.status === 'active');

  // Get clients already assigned to a coach
  const assignedClientIds = new Set(coachClients.map((cc) => cc.client_id));
  const unassignedClients = potentialClients.filter((c) => !assignedClientIds.has(c.id));

  useEffect(() => {
    fetchCoachClients();
    fetchUsers();
  }, [fetchCoachClients, fetchUsers]);

  const handleAssign = async () => {
    if (!selectedCoachId || !selectedClientId) return;
    try {
      await assignCoach(selectedCoachId, selectedClientId, defaultPermissions);
      setShowAssignModal(false);
      setSelectedCoachId('');
      setSelectedClientId('');
    } catch (error) {
      console.error('Failed to assign coach:', error);
    }
  };

  const handleUnassign = (coachId: string, clientId: string) => {
    const coach = coaches.find((c) => c.id === coachId);
    const client = users.find((u) => u.id === clientId);
    if (!coach || !client) return;

    setShowConfirmDialog({
      open: true,
      title: t('admin.confirmUnassignCoach'),
      message: t('admin.confirmUnassignCoachMessage', { coach: coach.full_name || coach.email, client: client.full_name || client.email }),
      onConfirm: () => unassignCoach(coachId, clientId),
      variant: 'warning',
    });
  };

  const handlePermissionChange = async (coachId: string, clientId: string, key: string, value: boolean) => {
    try {
      await updateCoachClientPermissions(coachId, clientId, { [key]: value });
    } catch (error) {
      console.error('Failed to update permissions:', error);
    }
  };

  // Group coach-clients by coach
  const coachesWithClients = coaches.map((coach) => ({
    coach,
    clients: coachClients.filter((cc) => cc.coach_id === coach.id && cc.is_active),
  })).filter((c) => c.clients.length > 0);

  return (
    <div className="coach-management">
      <div className="management-toolbar">
        <div className="toolbar-left">
          <h2 className="management-title">{t('admin.coachManagement')}</h2>
          <p className="management-description">{t('admin.coachManagementDescription')}</p>
        </div>
        <div className="toolbar-right">
          {(isOwner() || isAdmin()) && (
            <button className="btn btn-primary" onClick={() => setShowAssignModal(true)}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              {t('admin.assignCoach')}
            </button>
          )}
        </div>
      </div>

      {coachClientsLoading && coachClients.length === 0 ? (
        <div className="table-loading">
          <div className="spinner"></div>
          <span>{t('admin.loadingCoaches')}</span>
        </div>
      ) : coachesWithClients.length === 0 ? (
        <div className="empty-state">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
            <circle cx="9" cy="7" r="4"></circle>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
          </svg>
          <h3>{t('admin.noCoachAssignments')}</h3>
          <p>{t('admin.noCoachAssignmentsMessage')}</p>
          {(isOwner() || isAdmin()) && (
            <button className="btn btn-primary" onClick={() => setShowAssignModal(true)}>
              {t('admin.assignFirstCoach')}
            </button>
          )}
        </div>
      ) : (
        <div className="coaches-list">
          {coachesWithClients.map(({ coach, clients }) => (
            <div key={coach.id} className="coach-section">
              <div className="coach-header">
                <div className="coach-info">
                  <div className="coach-avatar">
                    {coach.avatar_url ? (
                      <img src={coach.avatar_url} alt="" />
                    ) : (
                      <span>{coach.full_name?.charAt(0)?.toUpperCase() || coach.email.charAt(0).toUpperCase()}</span>
                    )}
                  </div>
                  <div>
                    <h3>{coach.full_name || t('admin.unnamedUser')}</h3>
                    <p>{coach.email}</p>
                  </div>
                </div>
                <span className="client-count">{clients.length} {t('admin.clients')}</span>
              </div>

              <div className="clients-table-container">
                <table className="clients-table">
                  <thead>
                    <tr>
                      <th>{t('admin.columns.client')}</th>
                      <th>{t('admin.columns.permissions')}</th>
                      <th>{t('admin.columns.assigned')}</th>
                      <th>{t('admin.columns.actions')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {clients.map((cc) => (
                      <tr key={cc.id}>
                        <td className="client-cell">
                          <div className="client-info">
                            <div className="client-avatar">
                              {cc.client?.avatar_url ? (
                                <img src={cc.client.avatar_url} alt="" />
                              ) : (
                                <span>{cc.client?.full_name?.charAt(0)?.toUpperCase() || cc.client?.email?.charAt(0).toUpperCase()}</span>
                              )}
                            </div>
                            <div>
                              <span className="client-name">{cc.client?.full_name || t('admin.unnamedUser')}</span>
                              <span className="client-email">{cc.client?.email}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="permissions-toggle">
                            <label className="perm-toggle">
                              <input
                                type="checkbox"
                                checked={cc.permissions.view_workouts}
                                onChange={(e) => handlePermissionChange(cc.coach_id, cc.client_id, 'view_workouts', e.target.checked)}
                              />
                              <span>{t('admin.permissionNames.viewWorkouts')}</span>
                            </label>
                            <label className="perm-toggle">
                              <input
                                type="checkbox"
                                checked={cc.permissions.view_progress}
                                onChange={(e) => handlePermissionChange(cc.coach_id, cc.client_id, 'view_progress', e.target.checked)}
                              />
                              <span>{t('admin.permissionNames.viewProgress')}</span>
                            </label>
                            <label className="perm-toggle">
                              <input
                                type="checkbox"
                                checked={cc.permissions.view_body_stats}
                                onChange={(e) => handlePermissionChange(cc.coach_id, cc.client_id, 'view_body_stats', e.target.checked)}
                              />
                              <span>{t('admin.permissionNames.viewBodyStats')}</span>
                            </label>
                            <label className="perm-toggle">
                              <input
                                type="checkbox"
                                checked={cc.permissions.view_photos}
                                onChange={(e) => handlePermissionChange(cc.coach_id, cc.client_id, 'view_photos', e.target.checked)}
                              />
                              <span>{t('admin.permissionNames.viewPhotos')}</span>
                            </label>
                            <label className="perm-toggle">
                              <input
                                type="checkbox"
                                checked={cc.permissions.assign_programs}
                                onChange={(e) => handlePermissionChange(cc.coach_id, cc.client_id, 'assign_programs', e.target.checked)}
                              />
                              <span>{t('admin.permissionNames.assignPrograms')}</span>
                            </label>
                          </div>
                        </td>
                        <td className="date-cell">
                          {new Date(cc.assigned_at).toLocaleDateString('nl-NL', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                          })}
                        </td>
                        <td>
                          {(isOwner() || isAdmin()) && (
                            <button
                              className="icon-btn action-btn danger"
                              onClick={() => handleUnassign(cc.coach_id, cc.client_id)}
                              aria-label={t('admin.unassignCoach')}
                            >
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <line x1="18" y1="6" x2="6" y2="18"></line>
                                <line x1="6" y1="6" x2="18" y2="18"></line>
                              </svg>
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Assign Coach Modal */}
      {showAssignModal && (
        <div className="modal-overlay" onClick={() => setShowAssignModal(false)} role="dialog" aria-modal="true" aria-labelledby="assign-coach-title">
          <div className="modal modal-md" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 id="assign-coach-title">{t('admin.assignCoach')}</h2>
              <button className="modal-close" onClick={() => setShowAssignModal(false)}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>{t('admin.selectCoach')}</label>
                <select
                  value={selectedCoachId}
                  onChange={(e) => setSelectedCoachId(e.target.value)}
                  className="form-select"
                >
                  <option value="">{t('admin.selectCoachPlaceholder')}</option>
                  {coaches.map((coach) => (
                    <option key={coach.id} value={coach.id}>
                      {coach.full_name || coach.email}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>{t('admin.selectClient')}</label>
                <select
                  value={selectedClientId}
                  onChange={(e) => setSelectedClientId(e.target.value)}
                  className="form-select"
                  disabled={!selectedCoachId}
                >
                  <option value="">{t('admin.selectClientPlaceholder')}</option>
                  {unassignedClients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.full_name || client.email}
                    </option>
                  ))}
                </select>
              </div>

              <fieldset className="form-group">
                <legend>{t('admin.defaultPermissions')}</legend>
                <div className="permissions-grid">
                  {Object.entries(defaultPermissions).map(([key, value]) => (
                    <label key={key} className="consent-item">
                      <input
                        type="checkbox"
                        checked={value}
                        onChange={(e) => setDefaultPermissions((prev) => ({ ...prev, [key]: e.target.checked }))}
                      />
                      <span>{t(`admin.permissionNames.${key}`)}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="modal-actions">
                <button className="btn btn-secondary" onClick={() => setShowAssignModal(false)}>
                  {t('common.cancel')}
                </button>
                <button className="btn btn-primary" onClick={handleAssign} disabled={!selectedCoachId || !selectedClientId}>
                  {t('admin.assign')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showConfirmDialog && (
        <ConfirmDialog
          title={showConfirmDialog.title}
          message={showConfirmDialog.message}
          onConfirm={showConfirmDialog.onConfirm}
          onCancel={() => setShowConfirmDialog(null)}
          confirmText={t('common.confirm')}
          cancelText={t('common.cancel')}
          variant={showConfirmDialog.variant}
        />
      )}
    </div>
  );
};