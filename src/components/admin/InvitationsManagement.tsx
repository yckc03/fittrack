// ============================================
// INVITATIONS MANAGEMENT COMPONENT
// Manage user invitations
// ============================================

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAdminStore } from '../../stores/adminStore';
import { ConfirmDialog } from '../ConfirmDialog';
import type { UserInvitation, UserRole } from '../../types';
import './InvitationsManagement.css';

export const InvitationsManagement: React.FC = () => {
  const { t } = useTranslation();
  const {
    invitations,
    invitationsLoading,
    fetchInvitations,
    inviteUser,
    resendInvitation,
    cancelInvitation,
    isOwner,
    isAdmin,
  } = useAdminStore();

  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<UserRole>('user');
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [showConfirmDialog, setShowConfirmDialog] = useState<{
    open: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    variant?: 'danger' | 'warning' | 'info';
  } | null>(null);

  useEffect(() => {
    fetchInvitations();
  }, [fetchInvitations]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteError(null);

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(inviteEmail)) {
      setInviteError(t('admin.invalidEmail'));
      return;
    }

    try {
      await inviteUser(inviteEmail, inviteRole);
      setShowInviteModal(false);
      setInviteEmail('');
      setInviteRole('user');
    } catch (error) {
      setInviteError((error as Error).message);
    }
  };

  const handleResend = (invitation: UserInvitation) => {
    resendInvitation(invitation.id);
  };

  const handleCancel = (invitation: UserInvitation) => {
    setShowConfirmDialog({
      open: true,
      title: t('admin.cancelInvitation'),
      message: t('admin.cancelInvitationMessage', { email: invitation.email }),
      onConfirm: () => cancelInvitation(invitation.id),
      variant: 'warning',
    });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('nl-NL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const isExpired = (expiresAt: string) => {
    return new Date(expiresAt) < new Date();
  };

  const getStatus = (invitation: UserInvitation) => {
    if (invitation.accepted_at) return 'accepted';
    if (isExpired(invitation.expires_at)) return 'expired';
    return 'pending';
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'accepted': return t('admin.invitationStatus.accepted');
      case 'expired': return t('admin.invitationStatus.expired');
      default: return t('admin.invitationStatus.pending');
    }
  };

  if (!isOwner() && !isAdmin()) {
    return (
      <div className="invitations-management">
        <div className="access-denied">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line>
          </svg>
          <h2>{t('admin.accessDenied')}</h2>
          <p>{t('admin.adminOnly')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="invitations-management">
      <div className="management-toolbar">
        <div className="toolbar-left">
          <h2 className="management-title">{t('admin.invitations')}</h2>
          <p className="management-description">{t('admin.invitationsDescription')}</p>
        </div>
        <div className="toolbar-right">
          <button className="btn btn-primary" onClick={() => setShowInviteModal(true)}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
              <polyline points="15 3 21 3 21 9"></polyline>
              <line x1="10" y1="14" x2="21" y2="3"></line>
            </svg>
            {t('admin.inviteUser')}
          </button>
        </div>
      </div>

      {invitationsLoading && invitations.length === 0 ? (
        <div className="table-loading">
          <div className="spinner"></div>
          <span>{t('admin.loadingInvitations')}</span>
        </div>
      ) : invitations.length === 0 ? (
        <div className="empty-state">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
            <polyline points="15 3 21 3 21 9"></polyline>
            <line x1="10" y1="14" x2="21" y2="3"></line>
          </svg>
          <h3>{t('admin.noInvitations')}</h3>
          <p>{t('admin.noInvitationsMessage')}</p>
          <button className="btn btn-primary" onClick={() => setShowInviteModal(true)}>
            {t('admin.inviteFirstUser')}
          </button>
        </div>
      ) : (
        <div className="table-container">
          <table className="invitations-table" role="grid">
            <thead>
              <tr>
                <th scope="col">{t('admin.columns.email')}</th>
                <th scope="col">{t('admin.columns.role')}</th>
                <th scope="col">{t('admin.columns.invitedBy')}</th>
                <th scope="col">{t('admin.columns.invitedAt')}</th>
                <th scope="col">{t('admin.columns.expiresAt')}</th>
                <th scope="col">{t('admin.columns.status')}</th>
                <th scope="col">{t('admin.columns.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {invitations.map((invitation) => {
                const status = getStatus(invitation);
                return (
                  <tr key={invitation.id} className={status === 'expired' ? 'expired' : ''}>
                    <td className="email-cell">{invitation.email}</td>
                    <td>
                      <span className="role-badge" style={{ backgroundColor: `color-mix(in srgb, var(--color-${invitation.role === 'owner' ? 'warning' : invitation.role === 'admin' ? 'danger' : invitation.role === 'coach' ? 'primary' : 'text-tertiary'}) 12%, transparent)`, color: `var(--color-${invitation.role === 'owner' ? 'warning' : invitation.role === 'admin' ? 'danger' : invitation.role === 'coach' ? 'primary' : 'text-tertiary'})` }}>
                        {t(`admin.roles.${invitation.role}`)}
                      </span>
                    </td>
                    <td>
                      <div className="inviter-cell">
                        {invitation.inviter && (
                          <div>
                            <span className="inviter-name">{invitation.inviter.full_name || invitation.inviter.email}</span>
                            <span className="inviter-email">{invitation.inviter.email}</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="date-cell">{formatDate(invitation.created_at)}</td>
                    <td className="date-cell">{formatDate(invitation.expires_at)}</td>
                    <td>
                      <span className={`status-badge ${status}`}>
                        {getStatusLabel(status)}
                      </span>
                    </td>
                    <td>
                      <div className="action-buttons">
                        {status === 'pending' && (
                          <>
                            <button
                              className="icon-btn action-btn"
                              onClick={() => handleResend(invitation)}
                              aria-label={t('admin.resendInvitation')}
                              title={t('admin.resendInvitation')}
                            >
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <polyline points="1 4 1 10 7 10"></polyline>
                                <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"></path>
                              </svg>
                            </button>
                            <button
                              className="icon-btn action-btn danger"
                              onClick={() => handleCancel(invitation)}
                              aria-label={t('admin.cancelInvitation')}
                              title={t('admin.cancelInvitation')}
                            >
                              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <line x1="18" y1="6" x2="6" y2="18"></line>
                                <line x1="6" y1="6" x2="18" y2="18"></line>
                              </svg>
                            </button>
                          </>
                        )}
                        {status === 'accepted' && (
                          <span className="text-muted">{t('admin.invitationAccepted')}</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Invite Modal */}
      {showInviteModal && (
        <div className="modal-overlay" onClick={() => setShowInviteModal(false)} role="dialog" aria-modal="true" aria-labelledby="invite-user-title">
          <div className="modal modal-md" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 id="invite-user-title">{t('admin.inviteUser')}</h2>
              <button className="modal-close" onClick={() => setShowInviteModal(false)}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            <form onSubmit={handleInvite}>
              <div className="modal-body">
                <div className="form-group">
                  <label htmlFor="invite-email">{t('admin.email')}</label>
                  <input
                    id="invite-email"
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    className="form-input"
                    placeholder={t('admin.emailPlaceholder')}
                    autoFocus
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="invite-role">{t('admin.role')}</label>
                  <select
                    id="invite-role"
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as UserRole)}
                    className="form-select"
                  >
                    <option value="user">{t('admin.roles.user')}</option>
                    <option value="coach">{t('admin.roles.coach')}</option>
                    {isOwner() && <option value="admin">{t('admin.roles.admin')}</option>}
                  </select>
                </div>

                {inviteError && <div className="form-error">{inviteError}</div>}

                <div className="modal-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowInviteModal(false)}>
                    {t('common.cancel')}
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {t('admin.sendInvitation')}
                  </button>
                </div>
              </div>
            </form>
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