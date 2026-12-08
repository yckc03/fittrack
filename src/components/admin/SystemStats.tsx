// ============================================
// SYSTEM STATS COMPONENT
// Database and storage usage overview
// ============================================

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAdminStore } from '../../stores/adminStore';
import { supabase } from '../../lib/supabase';
import { StatCard } from '../StatCard';
import './SystemStats.css';

interface SystemStats {
  users: {
    total: number;
    active: number;
    inactive: number;
    blocked: number;
    byRole: Record<string, number>;
  };
  workouts: {
    total: number;
    thisWeek: number;
    thisMonth: number;
  };
  storage: {
    avatars: { count: number; size: number };
    progressPhotos: { count: number; size: number };
    total: number;
  };
  database: {
    tables: Record<string, { rows: number; size: number }>;
    totalSize: number;
  };
}

export const SystemStats: React.FC = () => {
  const { t } = useTranslation();
  const { isOwner, isAdmin } = useAdminStore();
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadStats = async () => {
      setLoading(true);
      setError(null);
      try {
        // Fetch user stats
        const [usersRes, workoutsRes] = await Promise.all([
          supabase.from('profiles').select('id, role, status', { count: 'exact' }),
          supabase.from('workouts').select('id, created_at, total_volume_kg', { count: 'exact' }),
        ]);

        // Calculate user stats
        const users = (usersRes.data as Array<{ id: string; role: string; status: string }>) || [];
        const now = new Date();
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

        const workouts = (workoutsRes.data as Array<{ id: string; created_at: string; total_volume_kg: number }>) || [];
        const workoutsThisWeek = workouts.filter((w) => new Date(w.created_at) >= weekAgo).length;
        const workoutsThisMonth = workouts.filter((w) => new Date(w.created_at) >= monthAgo).length;

        const byRole: Record<string, number> = {};
        users.forEach((u) => {
          byRole[u.role] = (byRole[u.role] || 0) + 1;
        });

        setStats({
          users: {
            total: usersRes.count || 0,
            active: users.filter((u) => u.status === 'active').length,
            inactive: users.filter((u) => u.status === 'inactive').length,
            blocked: users.filter((u) => u.status === 'blocked').length,
            byRole,
          },
          workouts: {
            total: workoutsRes.count || 0,
            thisWeek: workoutsThisWeek,
            thisMonth: workoutsThisMonth,
          },
          storage: {
            avatars: { count: 0, size: 0 },
            progressPhotos: { count: 0, size: 0 },
            total: 0,
          },
          database: {
            tables: {},
            totalSize: 0,
          },
        });
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    };

    loadStats();
  }, []);

  if (!isOwner() && !isAdmin()) {
    return (
      <div className="system-stats">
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

  if (loading) {
    return (
      <div className="system-stats">
        <div className="table-loading">
          <div className="spinner"></div>
          <span>{t('admin.loadingStats')}</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="system-stats">
        <div className="table-error">
          <p>{error}</p>
        </div>
      </div>
    );
  }

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  };

  return (
    <div className="system-stats">
      <div className="management-toolbar">
        <h2 className="management-title">{t('admin.systemStats')}</h2>
        <p className="management-description">{t('admin.systemStatsDescription')}</p>
      </div>

      <section className="stats-section">
        <h3>{t('admin.stats.users')}</h3>
        <div className="stats-grid">
          <StatCard
            label={t('admin.stats.totalUsers')}
            value={stats!.users.total}
            icon={<UsersIcon />}
          />
          <StatCard
            label={t('admin.stats.activeUsers')}
            value={stats!.users.active}
            icon={<ActiveIcon />}
            trend={stats!.users.total > 0 ? (stats!.users.active / stats!.users.total) * 100 : 0}
            trendLabel={t('admin.stats.ofTotal')}
          />
          <StatCard
            label={t('admin.stats.inactiveUsers')}
            value={stats!.users.inactive}
            icon={<InactiveIcon />}
          />
          <StatCard
            label={t('admin.stats.blockedUsers')}
            value={stats!.users.blocked}
            icon={<BlockedIcon />}
          />
        </div>

        <div className="role-breakdown">
          <h4>{t('admin.stats.byRole')}</h4>
          <div className="role-stats">
            {Object.entries(stats!.users.byRole).map(([role, count]) => (
              <div key={role} className="role-stat">
                <span className="role-label">{t(`admin.roles.${role}`)}</span>
                <span className="role-count">{count}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="stats-section">
        <h3>{t('admin.stats.workouts')}</h3>
        <div className="stats-grid">
          <StatCard
            label={t('admin.stats.totalWorkouts')}
            value={stats!.workouts.total}
            icon={<WorkoutIcon />}
          />
          <StatCard
            label={t('admin.stats.thisWeek')}
            value={stats!.workouts.thisWeek}
            icon={<CalendarIcon />}
          />
          <StatCard
            label={t('admin.stats.thisMonth')}
            value={stats!.workouts.thisMonth}
            icon={<CalendarMonthIcon />}
          />
        </div>
      </section>

      <section className="stats-section">
        <h3>{t('admin.stats.storage')}</h3>
        <div className="storage-cards">
          <div className="storage-card">
            <div className="storage-icon avatars">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="8" r="4"></circle>
                <path d="M12 14c-5 0-8 3-8 6v2h16v-2c0-3-3-6-8-6z"></path>
              </svg>
            </div>
            <div className="storage-info">
              <span className="storage-label">{t('admin.stats.avatars')}</span>
              <span className="storage-value">{formatBytes(stats!.storage.avatars.size)}</span>
              <span className="storage-count">{stats!.storage.avatars.count} {t('admin.files')}</span>
            </div>
          </div>
          <div className="storage-card">
            <div className="storage-icon photos">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                <circle cx="8.5" cy="8.5" r="1.5"></circle>
                <polyline points="21 15 16 10 5 21"></polyline>
              </svg>
            </div>
            <div className="storage-info">
              <span className="storage-label">{t('admin.stats.progressPhotos')}</span>
              <span className="storage-value">{formatBytes(stats!.storage.progressPhotos.size)}</span>
              <span className="storage-count">{stats!.storage.progressPhotos.count} {t('admin.files')}</span>
            </div>
          </div>
          <div className="storage-card total">
            <div className="storage-icon total">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="20" x2="18" y2="10"></line>
                <line x1="12" y1="20" x2="12" y2="4"></line>
                <line x1="6" y1="20" x2="6" y2="14"></line>
              </svg>
            </div>
            <div className="storage-info">
              <span className="storage-label">{t('admin.stats.totalStorage')}</span>
              <span className="storage-value">{formatBytes(stats!.storage.total)}</span>
            </div>
          </div>
        </div>

        <div className="storage-limits">
          <h4>{t('admin.stats.storageLimits')}</h4>
          <div className="limit-bar">
            <div className="limit-info">
              <span>{t('admin.stats.supabaseFreeTier')}</span>
              <span>500 MB</span>
            </div>
            <div className="limit-progress">
              <div className="limit-fill" style={{ width: `${Math.min(100, (stats!.storage.total / (500 * 1024 * 1024)) * 100)}%` }}></div>
            </div>
          </div>
        </div>
      </section>

      <section className="stats-section">
        <h3>{t('admin.stats.database')}</h3>
        <p className="coming-soon">{t('admin.comingSoon')}</p>
      </section>
    </div>
  );
};

// Icons
const UsersIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
    <circle cx="9" cy="7" r="4"></circle>
    <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
    <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
  </svg>
);

const ActiveIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
    <polyline points="22 4 12 14.01 9 11.01"></polyline>
  </svg>
);

const InactiveIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="10"></circle>
    <line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line>
  </svg>
);

const BlockedIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="10"></circle>
    <line x1="15" y1="9" x2="9" y2="15"></line>
    <line x1="9" y1="9" x2="15" y2="15"></line>
  </svg>
);

const WorkoutIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
    <polyline points="17 8 12 3 7 8"></polyline>
    <line x1="12" y1="3" x2="12" y2="15"></line>
  </svg>
);

const CalendarIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
    <line x1="16" y1="2" x2="16" y2="6"></line>
    <line x1="8" y1="2" x2="8" y2="6"></line>
    <line x1="3" y1="10" x2="21" y2="10"></line>
  </svg>
);

const CalendarMonthIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
    <line x1="16" y1="2" x2="16" y2="6"></line>
    <line x1="8" y1="2" x2="8" y2="6"></line>
    <line x1="3" y1="10" x2="21" y2="10"></line>
    <line x1="3" y1="18" x2="21" y2="18"></line>
  </svg>
);