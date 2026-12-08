// ============================================
// ROLE MANAGEMENT COMPONENT
// Configure permissions for each role (Owner only)
// ============================================

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAdminStore } from '../../stores/adminStore';
import type { UserRole } from '../../types';
import './RoleManagement.css';

const PERMISSION_GROUPS = {
  userManagement: {
    label: 'admin.permissionGroups.userManagement',
    permissions: [
      { key: 'manage_users', label: 'admin.permissionNames.manageUsers' },
      { key: 'manage_roles', label: 'admin.permissionNames.manageRoles' },
      { key: 'invite_users', label: 'admin.permissionNames.inviteUsers' },
      { key: 'activate_users', label: 'admin.permissionNames.activateUsers' },
      { key: 'deactivate_users', label: 'admin.permissionNames.deactivateUsers' },
      { key: 'block_users', label: 'admin.permissionNames.blockUsers' },
      { key: 'delete_users', label: 'admin.permissionNames.deleteUsers' },
    ],
  },
  dataAccess: {
    label: 'admin.permissionGroups.dataAccess',
    permissions: [
      { key: 'view_all_workouts', label: 'admin.permissionNames.viewAllWorkouts' },
      { key: 'view_all_progress', label: 'admin.permissionNames.viewAllProgress' },
      { key: 'view_all_body_stats', label: 'admin.permissionNames.viewAllBodyStats' },
      { key: 'view_all_photos', label: 'admin.permissionNames.viewAllPhotos' },
      { key: 'view_assigned_workouts', label: 'admin.permissionNames.viewAssignedWorkouts' },
      { key: 'view_assigned_progress', label: 'admin.permissionNames.viewAssignedProgress' },
      { key: 'view_assigned_body_stats', label: 'admin.permissionNames.viewAssignedBodyStats' },
      { key: 'view_assigned_photos', label: 'admin.permissionNames.viewAssignedPhotos' },
      { key: 'view_own_workouts', label: 'admin.permissionNames.viewOwnWorkouts' },
      { key: 'view_own_progress', label: 'admin.permissionNames.viewOwnProgress' },
      { key: 'view_own_body_stats', label: 'admin.permissionNames.viewOwnBodyStats' },
      { key: 'view_own_photos', label: 'admin.permissionNames.viewOwnPhotos' },
    ],
  },
  programManagement: {
    label: 'admin.permissionGroups.programManagement',
    permissions: [
      { key: 'assign_programs_to_anyone', label: 'admin.permissionNames.assignProgramsToAnyone' },
      { key: 'assign_programs_to_assigned', label: 'admin.permissionNames.assignProgramsToAssigned' },
      { key: 'manage_own_profile', label: 'admin.permissionNames.manageOwnProfile' },
    ],
  },
  systemSettings: {
    label: 'admin.permissionGroups.systemSettings',
    permissions: [
      { key: 'manage_global_settings', label: 'admin.permissionNames.manageGlobalSettings' },
      { key: 'view_audit_logs', label: 'admin.permissionNames.viewAuditLogs' },
      { key: 'manage_coaches', label: 'admin.permissionNames.manageCoaches' },
      { key: 'view_database_stats', label: 'admin.permissionNames.viewDatabaseStats' },
      { key: 'view_storage_usage', label: 'admin.permissionNames.viewStorageUsage' },
    ],
  },
} as const;

const ROLES: UserRole[] = ['owner', 'admin', 'coach', 'user'];

export const RoleManagement: React.FC = () => {
  const { t } = useTranslation();
  const { rolePermissions, fetchRolePermissions, updateRolePermissions, isOwner } = useAdminStore();
  const [savingRole, setSavingRole] = useState<string | null>(null);
  const [localPermissions, setLocalPermissions] = useState<Record<UserRole, Record<string, boolean>>>({
    owner: {},
    admin: {},
    coach: {},
    user: {},
  });

  useEffect(() => {
    fetchRolePermissions();
  }, [fetchRolePermissions]);

  useEffect(() => {
    // Initialize local permissions from server data
    const perms: Record<UserRole, Record<string, boolean>> = {
      owner: {},
      admin: {},
      coach: {},
      user: {},
    };
    rolePermissions.forEach((rp) => {
      perms[rp.role] = rp.permissions || {};
    });
    setLocalPermissions(perms);
  }, [rolePermissions]);

  const handlePermissionChange = (role: UserRole, key: string, value: boolean) => {
    setLocalPermissions((prev) => ({
      ...prev,
      [role]: { ...prev[role], [key]: value },
    }));
  };

  const handleSave = async (role: UserRole) => {
    setSavingRole(role);
    try {
      await updateRolePermissions(role, localPermissions[role]);
    } catch (error) {
      console.error('Failed to save permissions:', error);
      // Reload from server on error
      fetchRolePermissions();
    } finally {
      setSavingRole(null);
    }
  };

  const hasChanged = (role: UserRole) => {
    const server = rolePermissions.find((rp) => rp.role === role)?.permissions || {};
    const local = localPermissions[role];
    return Object.keys(local).some((k) => local[k] !== server[k]);
  };

  if (!isOwner()) {
    return (
      <div className="role-management">
        <div className="access-denied">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line>
          </svg>
          <h2>{t('admin.ownerOnly')}</h2>
          <p>{t('admin.ownerOnlyMessage')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="role-management">
      <div className="management-toolbar">
        <h2 className="management-title">{t('admin.roleManagement')}</h2>
        <p className="management-description">{t('admin.roleManagementDescription')}</p>
      </div>

      <div className="roles-grid">
        {ROLES.map((role) => (
          <div key={role} className="role-card">
            <div className="role-header">
              <div className="role-icon" style={{ backgroundColor: `var(--color-${role === 'owner' ? 'warning' : role === 'admin' ? 'danger' : role === 'coach' ? 'primary' : 'text-tertiary'})` }}>
                {role === 'owner' && <CrownIcon />}
                {role === 'admin' && <ShieldIcon />}
                {role === 'coach' && <WhistleIcon />}
                {role === 'user' && <UserIcon />}
              </div>
              <div className="role-info">
                <h3>{t(`admin.roles.${role}`)}</h3>
                <p>{t(`admin.roleDescription.${role}`)}</p>
              </div>
            </div>

            <div className="role-permissions">
              {Object.entries(PERMISSION_GROUPS).map(([groupKey, group]) => (
                <div key={groupKey} className="permission-group">
                  <h4 className="group-title">{t(group.label)}</h4>
                  <div className="permissions-list">
                    {group.permissions.map((perm) => (
                      <label key={perm.key} className="permission-item">
                        <input
                          type="checkbox"
                          checked={localPermissions[role][perm.key] || false}
                          onChange={(e) => handlePermissionChange(role, perm.key, e.target.checked)}
                          disabled={role === 'owner' && perm.key === 'manage_roles'}
                        />
                        <span className="perm-label">{t(perm.label)}</span>
                        {role === 'owner' && perm.key === 'manage_roles' && (
                          <span className="perm-lock" title={t('admin.ownerPermissionLocked')}>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                              <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                            </svg>
                          </span>
                        )}
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {hasChanged(role) && (
              <div className="role-actions">
                <button
                  className="btn btn-primary"
                  onClick={() => handleSave(role)}
                  disabled={savingRole === role}
                >
                  {savingRole === role ? (
                    <>
                      <span className="spinner-sm"></span>
                      {t('admin.saving')}
                    </>
                  ) : (
                    t('admin.saveChanges')
                  )}
                </button>
                <button className="btn btn-ghost btn-sm" onClick={() => fetchRolePermissions()}>
                  {t('admin.reset')}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

// Icons
const CrownIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"></path>
  </svg>
);

const ShieldIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
  </svg>
);

const WhistleIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M3 9.12V5a2 2 0 0 1 2-2h2.34"></path>
    <path d="M18.66 5H21a2 2 0 0 1 2 2v4.12"></path>
    <path d="M3 9.11a20.16 20.16 0 0 0 4.93 2.4"></path>
    <path d="M16.07 11.51a20.16 20.16 0 0 1 4.93-2.4"></path>
    <path d="M6.28 11.54a17 17 0 0 0 11.44 0"></path>
    <path d="M9.86 5.12a14 14 0 0 1 4.28 0"></path>
    <path d="M12 17v5"></path>
    <path d="M11 22h2"></path>
  </svg>
);

const UserIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
    <circle cx="12" cy="7" r="4"></circle>
  </svg>
);