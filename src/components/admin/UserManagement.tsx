// ============================================
// USER MANAGEMENT COMPONENT
// Admin user list with search, filter, role/status management
// ============================================

import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAdminStore } from '../../stores/adminStore';
import { useAuthStore } from '../../stores/authStore';
import { ConfirmDialog } from '../ConfirmDialog';
import { UserDetailModal } from '../admin/UserDetailModal';
import './UserManagement.css';

export const UserManagement: React.FC = () => {
  const { t } = useTranslation();
  const {
    users,
    usersLoading,
    usersError,
    usersTotalCount,
    usersCurrentPage,
    usersPageSize,
    filters,
    setFilters,
    resetFilters,
    updateUserRole,
    updateUserStatus,
    fetchUsers,
    isOwner,
    getRoleColor,
    getStatusColor,
    canManageUsers,
  } = useAdminStore();
  const { user: currentUser } = useAuthStore();

  const [showDetailModal, setShowDetailModal] = useState<string | null>(null);
  const [showConfirmDialog, setShowConfirmDialog] = useState<{
    open: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    variant?: 'danger' | 'warning' | 'info';
  } | null>(null);

  // Handle role change
  const handleRoleChange = (userId: string, newRole: UserRole) => {
    const targetUser = users.find(u => u.id === userId);
    if (!targetUser) return;

    // Prevent self-demotion for owner
    if (targetUser.id === currentUser?.id && currentUser?.role === 'owner' && newRole !== 'owner') {
      setShowConfirmDialog({
        open: true,
        title: t('admin.cannotDemoteSelf'),
        message: t('admin.cannotDemoteSelfMessage'),
        onConfirm: () => {},
        variant: 'warning',
      });
      return;
    }

    // Confirm role change
    setShowConfirmDialog({
      open: true,
      title: t('admin.confirmRoleChange', { role: t(`admin.roles.${newRole}`) }),
      message: t('admin.confirmRoleChangeMessage', {
        user: targetUser.full_name || targetUser.email,
        newRole: t(`admin.roles.${newRole}`),
      }),
      onConfirm: () => updateUserRole(userId, newRole, `Changed by ${currentUser?.full_name || currentUser?.email}`),
      variant: newRole === 'owner' || newRole === 'admin' ? 'warning' : 'info',
    });
  };

  // Handle status change
  const handleStatusChange = (userId: string, newStatus: UserStatus) => {
    const targetUser = users.find(u => u.id === userId);
    if (!targetUser) return;

    // Prevent self-deactivation/blocking
    if (targetUser.id === currentUser?.id && (newStatus === 'inactive' || newStatus === 'blocked')) {
      setShowConfirmDialog({
        open: true,
        title: t('admin.cannotBlockSelf'),
        message: t('admin.cannotBlockSelfMessage'),
        onConfirm: () => {},
        variant: 'warning',
      });
      return;
    }

    setShowConfirmDialog({
      open: true,
      title: t('admin.confirmStatusChange', { status: t(`admin.status.${newStatus}`) }),
      message: t('admin.confirmStatusChangeMessage', {
        user: targetUser.full_name || targetUser.email,
        newStatus: t(`admin.status.${newStatus}`),
      }),
      onConfirm: () => updateUserStatus(userId, newStatus, `Changed by ${currentUser?.full_name || currentUser?.email}`),
      variant: newStatus === 'blocked' ? 'danger' : 'warning',
    });
  };

  // Handle view details
  const handleViewDetails = (userId: string) => {
    setShowDetailModal(userId);
  };

  // Handle delete user
  const handleDeleteUser = (userId: string) => {
    const targetUser = users.find(u => u.id === userId);
    if (!targetUser || targetUser.role === 'owner') return;

    setShowConfirmDialog({
      open: true,
      title: t('admin.confirmDeleteUser'),
      message: t('admin.confirmDeleteUserMessage', { user: targetUser.full_name || targetUser.email }),
      onConfirm: async () => {
        try {
          await useAdminStore.getState().deleteUser(userId);
        } catch (error) {
          console.error('Failed to delete user:', error);
        }
      },
      variant: 'danger',
    });
  };

  // Pagination
  const totalPages = Math.ceil(usersTotalCount / usersPageSize);
  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setFilters({ page });
    }
  };

  return (
    <div className="user-management">
      {/* Toolbar */}
      <div className="management-toolbar">
        <div className="toolbar-left">
          <h2 className="management-title">{t('admin.userManagement')}</h2>
          <span className="management-count">{usersTotalCount} {t('admin.usersFound')}</span>
        </div>
        <div className="toolbar-right">
          <div className="search-box">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input
              type="text"
              placeholder={t('admin.searchUsers')}
              value={filters.search || ''}
              onChange={(e) => setFilters({ search: e.target.value })}
              className="search-input"
            />
          </div>
          <select
            value={filters.role}
            onChange={(e) => setFilters({ role: e.target.value as any })}
            className="filter-select"
            aria-label={t('admin.filterByRole')}
          >
            <option value="all">{t('admin.allRoles')}</option>
            <option value="owner">{t('admin.roles.owner')}</option>
            <option value="admin">{t('admin.roles.admin')}</option>
            <option value="coach">{t('admin.roles.coach')}</option>
            <option value="user">{t('admin.roles.user')}</option>
          </select>
          <select
            value={filters.status}
            onChange={(e) => setFilters({ status: e.target.value as any })}
            className="filter-select"
            aria-label={t('admin.filterByStatus')}
          >
            <option value="all">{t('admin.allStatuses')}</option>
            <option value="active">{t('admin.status.active')}</option>
            <option value="inactive">{t('admin.status.inactive')}</option>
            <option value="blocked">{t('admin.status.blocked')}</option>
            <option value="pending">{t('admin.status.pending')}</option>
          </select>
          {(filters.search || filters.role !== 'all' || filters.status !== 'all') && (
            <button className="btn btn-ghost btn-sm" onClick={resetFilters}>
              {t('admin.clearFilters')}
            </button>
          )}
        </div>
      </div>

      {/* Users Table */}
      <div className="table-container">
        {usersLoading && users.length === 0 ? (
          <div className="table-loading">
            <div className="spinner"></div>
            <span>{t('admin.loadingUsers')}</span>
          </div>
        ) : usersError ? (
          <div className="table-error">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="15" y1="9" x2="9" y2="15"></line>
              <line x1="9" y1="9" x2="15" y2="15"></line>
            </svg>
            <p>{usersError}</p>
            <button className="btn btn-primary" onClick={() => fetchUsers()}>
              {t('admin.retry')}
            </button>
          </div>
        ) : users.length === 0 ? (
          <div className="table-empty">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
            </svg>
            <h3>{t('admin.noUsersFound')}</h3>
            <p>{t('admin.noUsersFoundMessage')}</p>
          </div>
        ) : (
          <table className="users-table" role="grid">
            <thead>
              <tr>
                <th scope="col">{t('admin.columns.user')}</th>
                <th scope="col">{t('admin.columns.role')}</th>
                <th scope="col">{t('admin.columns.status')}</th>
                <th scope="col">{t('admin.columns.registered')}</th>
                <th scope="col">{t('admin.columns.lastActive')}</th>
                <th scope="col">{t('admin.columns.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className={user.status === 'blocked' ? 'blocked' : ''}>
                  <td className="user-cell">
                    <div className="user-info" onClick={() => handleViewDetails(user.id)} style={{ cursor: 'pointer' }}>
                      <div className="user-avatar">
                        {user.avatar_url ? (
                          <img src={user.avatar_url} alt="" />
                        ) : (
                          <span>{user.full_name?.charAt(0)?.toUpperCase() || user.email.charAt(0).toUpperCase()}</span>
                        )}
                      </div>
                      <div className="user-details">
                        <span className="user-name">{user.full_name || t('admin.unnamedUser')}</span>
                        <span className="user-email">{user.email}</span>
                        {user.id === currentUser?.id && (
                          <span className="you-badge">{t('admin.you')}</span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td>
                    <select
                      value={user.role}
                      onChange={(e) => handleRoleChange(user.id, e.target.value as UserRole)}
                      disabled={!canManageUsers() || user.role === 'owner' || user.id === currentUser?.id}
                      className="role-select"
                      style={{ borderColor: getRoleColor(user.role) }}
                    >
                      <option value="user">{t('admin.roles.user')}</option>
                      <option value="coach">{t('admin.roles.coach')}</option>
                      <option value="admin">{t('admin.roles.admin')}</option>
                      {isOwner() && <option value="owner">{t('admin.roles.owner')}</option>}
                    </select>
                  </td>
                  <td>
                    <select
                      value={user.status}
                      onChange={(e) => handleStatusChange(user.id, e.target.value as UserStatus)}
                      disabled={!canManageUsers() || user.role === 'owner' || user.id === currentUser?.id}
                      className="status-select"
                      style={{ borderColor: getStatusColor(user.status), color: getStatusColor(user.status) }}
                    >
                      <option value="active">{t('admin.status.active')}</option>
                      <option value="inactive">{t('admin.status.inactive')}</option>
                      <option value="blocked">{t('admin.status.blocked')}</option>
                      <option value="pending">{t('admin.status.pending')}</option>
                    </select>
                  </td>
                  <td className="date-cell">
                    {new Date(user.created_at).toLocaleDateString('nl-NL', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                    })}
                  </td>
                  <td className="date-cell">
                    {user.last_active_at ? (
                      new Date(user.last_active_at).toLocaleDateString('nl-NL', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    ) : (
                      <span className="never-active">{t('admin.neverActive')}</span>
                    )}
                  </td>
                  <td>
                    <div className="action-buttons">
                      <button
                        className="icon-btn action-btn"
                        onClick={() => handleViewDetails(user.id)}
                        aria-label={t('admin.viewDetails')}
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                          <circle cx="12" cy="12" r="3"></circle>
                        </svg>
                      </button>
                      {canManageUsers() && user.role !== 'owner' && user.id !== currentUser?.id && (
                        <button
                          className="icon-btn action-btn danger"
                          onClick={() => handleDeleteUser(user.id)}
                          aria-label={t('admin.deleteUser')}
                        >
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                          </svg>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <nav className="pagination" aria-label={t('admin.pagination')}>
          <button
            className="pagination-btn"
            onClick={() => goToPage(usersCurrentPage - 1)}
            disabled={usersCurrentPage === 1}
            aria-label={t('admin.previousPage')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
          </button>
          <div className="pagination-pages">
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((page) => page === 1 || page === totalPages || (page >= usersCurrentPage - 1 && page <= usersCurrentPage + 1))
              .map((page, idx, arr) => (
                <React.Fragment key={page}>
                  {idx > 0 && arr[idx - 1] !== page - 1 && <span className="pagination-ellipsis">…</span>}
                  <button
                    className={`pagination-btn ${page === usersCurrentPage ? 'active' : ''}`}
                    onClick={() => goToPage(page)}
                    aria-label={`${t('admin.page')} ${page}`}
                    aria-current={page === usersCurrentPage ? 'page' : undefined}
                  >
                    {page}
                  </button>
                </React.Fragment>
              ))}
          </div>
          <button
            className="pagination-btn"
            onClick={() => goToPage(usersCurrentPage + 1)}
            disabled={usersCurrentPage === totalPages}
            aria-label={t('admin.nextPage')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </button>
        </nav>
      )}

      {/* Detail Modal */}
      {showDetailModal && (
        <UserDetailModal
          userId={showDetailModal}
          onClose={() => setShowDetailModal(null)}
        />
      )}

      {/* Confirm Dialog */}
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

import type { UserRole, UserStatus } from '../../types';