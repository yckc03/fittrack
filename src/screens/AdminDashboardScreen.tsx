// ============================================
// ADMIN DASHBOARD SCREEN
// Main admin panel with tabs for different management areas
// ============================================

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAdminStore } from '../stores/adminStore';
import { useAuthStore } from '../stores/authStore';
import { UserManagement } from '../components/admin/UserManagement';
import { RoleManagement } from '../components/admin/RoleManagement';
import { CoachManagement } from '../components/admin/CoachManagement';
import { AuditLogs } from '../components/admin/AuditLogs';
import { SystemStats } from '../components/admin/SystemStats';
import { InvitationsManagement } from '../components/admin/InvitationsManagement';
import './AdminDashboardScreen.css';

type AdminTab = 'users' | 'roles' | 'coaches' | 'audit' | 'stats' | 'invitations';

// Icon components
const UsersIcon: React.FC = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
    <circle cx="9" cy="7" r="4"></circle>
    <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
    <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
  </svg>
);

const CoachIcon: React.FC = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
    <circle cx="9" cy="7" r="4"></circle>
    <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
    <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
    <line x1="12" y1="2" x2="12" y2="6"></line>
  </svg>
);

const InviteIcon: React.FC = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
    <polyline points="15 3 21 3 21 9"></polyline>
    <line x1="10" y1="14" x2="21" y2="3"></line>
  </svg>
);

const RolesIcon: React.FC = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="2" y="3" width="20" height="14" rx="2"></rect>
    <line x1="8" y1="21" x2="16" y2="21"></line>
    <line x1="12" y1="17" x2="12" y2="21"></line>
  </svg>
);

const AuditIcon: React.FC = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
    <polyline points="22 4 12 14.01 9 11.01"></polyline>
  </svg>
);

const StatsIcon: React.FC = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="18" y1="20" x2="18" y2="10"></line>
    <line x1="12" y1="20" x2="12" y2="4"></line>
    <line x1="6" y1="20" x2="6" y2="14"></line>
  </svg>
);

const TABS: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
  {
    id: 'users',
    label: 'admin.tabs.users',
    icon: <UsersIcon />,
  },
  {
    id: 'coaches',
    label: 'admin.tabs.coaches',
    icon: <CoachIcon />,
  },
  {
    id: 'invitations',
    label: 'admin.tabs.invitations',
    icon: <InviteIcon />,
  },
  {
    id: 'roles',
    label: 'admin.tabs.roles',
    icon: <RolesIcon />,
  },
  {
    id: 'audit',
    label: 'admin.tabs.auditLog',
    icon: <AuditIcon />,
  },
  {
    id: 'stats',
    label: 'admin.tabs.systemStats',
    icon: <StatsIcon />,
  },
];

export const AdminDashboardScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { isOwner, isAdmin, fetchUsers, fetchRolePermissions, fetchAuditLogs, fetchInvitations } = useAdminStore();
  const [activeTab, setActiveTab] = useState<AdminTab>('users');
  const [mobileTabOpen, setMobileTabOpen] = useState(false);

  // Check permissions
  useEffect(() => {
    if (!user || (!isOwner() && !isAdmin())) {
      navigate('/', { replace: true });
      return;
    }
  }, [user, isOwner, isAdmin, navigate]);

  // Load initial data
  useEffect(() => {
    fetchUsers();
    fetchRolePermissions();
    fetchAuditLogs();
    fetchInvitations();
  }, [fetchUsers, fetchRolePermissions, fetchAuditLogs, fetchInvitations]);

  // Filter tabs based on role
  const availableTabs = TABS.filter((tab) => {
    if (tab.id === 'roles' && !isOwner()) return false;
    return true;
  });

  if (!user || (!isOwner() && !isAdmin())) {
    return (
      <div className="admin-screen screen">
        <div className="access-denied">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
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
    <div className="admin-screen screen">
      {/* Header */}
      <header className="admin-header">
        <div className="header-left">
          <h1 className="admin-title">{t('admin.dashboardTitle')}</h1>
          <span className="admin-badge">{t(`admin.roles.${user.role}`)}</span>
        </div>
        <div className="header-right">
          <button className="icon-btn" onClick={() => navigate('/')} aria-label={t('common.backToApp')}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
          </button>
        </div>
      </header>

      {/* Tab Navigation */}
      <nav className="admin-tabs" role="tablist" aria-label={t('admin.tabsLabel')}>
        {/* Desktop tabs */}
        <div className="tabs-desktop" role="tablist">
          {availableTabs.map((tab) => (
            <button
              key={tab.id}
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => {
                setActiveTab(tab.id);
                setMobileTabOpen(false);
              }}
            >
              <span className="tab-icon">{tab.icon}</span>
              <span className="tab-label">{t(tab.label)}</span>
            </button>
          ))}
        </div>

        {/* Mobile dropdown */}
        <div className="tabs-mobile">
          <button
            className="mobile-tab-trigger"
            onClick={() => setMobileTabOpen(!mobileTabOpen)}
            aria-expanded={mobileTabOpen}
            aria-haspopup="listbox"
          >
            <span className="mobile-tab-icon">
              {availableTabs.find(t => t.id === activeTab)?.icon}
            </span>
            <span className="mobile-tab-label">{t(availableTabs.find(t => t.id === activeTab)?.label || '')}</span>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`chevron ${mobileTabOpen ? 'rotated' : ''}`}>
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </button>
          {mobileTabOpen && (
            <div className="mobile-tab-dropdown" role="listbox">
              {availableTabs.map((tab) => (
                <button
                  key={tab.id}
                  role="option"
                  aria-selected={activeTab === tab.id}
                  className={`mobile-tab-option ${activeTab === tab.id ? 'selected' : ''}`}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setMobileTabOpen(false);
                  }}
                >
                  <span className="tab-icon">{tab.icon}</span>
                  <span>{t(tab.label)}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </nav>

      {/* Tab Content */}
      <main className="admin-content" role="tabpanel" aria-labelledby={`tab-${activeTab}`}>
        {activeTab === 'users' && <UserManagement />}
        {activeTab === 'coaches' && <CoachManagement />}
        {activeTab === 'invitations' && <InvitationsManagement />}
        {activeTab === 'roles' && <RoleManagement />}
        {activeTab === 'audit' && <AuditLogs />}
        {activeTab === 'stats' && <SystemStats />}
      </main>
    </div>
  );
};

export default AdminDashboardScreen;