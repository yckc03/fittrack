// ============================================
// ACTIVITY FEED COMPONENT
// ============================================

import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ActivityFeed as ActivityFeedType, UserProfile } from '../types';

interface ActivityWithUser extends ActivityFeedType {
  user?: UserProfile;
}

interface ActivityFeedProps {
  limit?: number;
  activities?: ActivityWithUser[];
  onLoadMore?: () => void;
  hasMore?: boolean;
  loading?: boolean;
}

export const ActivityFeedComponent: React.FC<ActivityFeedProps> = ({
  limit = 20,
  activities = [],
  onLoadMore,
  hasMore = false,
  loading = false,
}) => {
  const { t } = useTranslation();

  const getActivityIcon = (type: ActivityFeedType['type']) => {
    switch (type) {
      case 'workout_completed':
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="17 8 12 3 7 8"></polyline>
            <line x1="12" y1="3" x2="12" y2="15"></line>
          </svg>
        );
      case 'pr_achieved':
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
          </svg>
        );
      case 'badge_earned':
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v3"></path>
            <path d="M21 8l-3 3h-12l-3-3"></path>
            <path d="M17 8v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V8"></path>
            <path d="M12 18v4"></path>
            <path d="M8 18v4"></path>
            <path d="M16 18v4"></path>
          </svg>
        );
      case 'goal_achieved':
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"></circle>
            <circle cx="12" cy="12" r="6"></circle>
            <circle cx="12" cy="12" r="2"></circle>
          </svg>
        );
      case 'program_started':
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
            <polyline points="14 2 14 8 20 8"></polyline>
            <line x1="16" y1="13" x2="8" y2="13"></line>
            <line x1="16" y1="17" x2="8" y2="17"></line>
            <polyline points="10 9 9 9 8 9"></polyline>
          </svg>
        );
      case 'weight_logged':
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="17 8 12 3 7 8"></polyline>
            <line x1="12" y1="3" x2="12" y2="15"></line>
          </svg>
        );
      default:
        return (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
        );
    }
  };

  const getActivityColor = (type: ActivityFeedType['type']) => {
    switch (type) {
      case 'workout_completed': return 'var(--color-primary)';
      case 'pr_achieved': return 'var(--color-warning)';
      case 'badge_earned': return 'var(--color-purple)';
      case 'goal_achieved': return 'var(--color-success)';
      case 'program_started': return 'var(--color-info)';
      case 'weight_logged': return 'var(--color-pink)';
      default: return 'var(--color-text-muted)';
    }
  };

  const formatRelativeTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return t('common.justNow');
    if (diffMins < 60) return t('common.minutesAgo', { count: diffMins });
    if (diffHours < 24) return t('common.hoursAgo', { count: diffHours });
    if (diffDays < 7) return t('common.daysAgo', { count: diffDays });
    return date.toLocaleDateString();
  };

  if (activities.length === 0 && !loading) {
    return (
      <div className="activity-feed empty">
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
          <polyline points="22 4 12 14.01 9 11.01"></polyline>
        </svg>
        <h3>{t('social.noActivity')}</h3>
        <p>{t('social.noActivityDesc')}</p>
      </div>
    );
  }

  return (
    <div className="activity-feed">
      <div className="activity-list">
        {activities.slice(0, limit).map((activity) => (
          <div key={activity.id} className="activity-item">
            <div className="activity-icon" style={{ backgroundColor: `${getActivityColor(activity.type)}20`, color: getActivityColor(activity.type) }}>
              {getActivityIcon(activity.type)}
            </div>
            <div className="activity-content">
              <div className="activity-header">
                <h4 className="activity-title">{activity.title}</h4>
                <span className="activity-time">{formatRelativeTime(activity.created_at)}</span>
              </div>
              {activity.description && (
                <p className="activity-description">{activity.description}</p>
              )}
              {activity.user && (
                <div className="activity-user">
                  <span className="user-avatar-small">
                    {activity.user.avatar_url ? (
                      <img src={activity.user.avatar_url} alt={activity.user.full_name || activity.user.email} />
                    ) : (
                      <span>{(activity.user.full_name || activity.user.email).charAt(0).toUpperCase()}</span>
                    )}
                  </span>
                  <span className="user-name">{activity.user.full_name || activity.user.email}</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {hasMore && !loading && onLoadMore && (
        <button className="btn btn-secondary btn-full load-more" onClick={onLoadMore}>
          {t('common.loadMore')}
        </button>
      )}

      {loading && activities.length === 0 && (
        <div className="activity-loading">
          <div className="loading-spinner"></div>
          <p>{t('common.loading')}</p>
        </div>
      )}
    </div>
  );
};

export default ActivityFeedComponent;