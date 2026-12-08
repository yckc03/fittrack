// ============================================
// CHECK-IN REMINDER COMPONENT
// Monthly progress photo check-in reminder modal
// ============================================

import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useBodyStore } from '../stores/bodyStore';
import './CheckinReminder.css';

interface CheckinReminderProps {
  onStartCheckin: () => void;
  onDismiss: () => void;
  onOpenSettings: () => void;
}

export const CheckinReminder: React.FC<CheckinReminderProps> = ({
  onStartCheckin,
  onDismiss,
  onOpenSettings,
}) => {
  const { t } = useTranslation();
  const { showCheckinReminder, checkinSettings, fetchCheckinSettings } = useBodyStore();

  useEffect(() => {
    fetchCheckinSettings();
  }, [fetchCheckinSettings]);

  if (!showCheckinReminder) return null;

  const frequencyText = checkinSettings?.frequency_days
    ? t('bodyTracking.checkinFrequency', { days: checkinSettings.frequency_days })
    : t('bodyTracking.checkinFrequencyDefault');

  return (
    <div className="checkin-reminder-overlay" role="dialog" aria-modal="true" aria-labelledby="checkin-title">
      <div className="checkin-reminder">
        <div className="checkin-header">
          <div className="checkin-icon">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
              <circle cx="8.5" cy="8.5" r="1.5"></circle>
              <polyline points="21 15 16 10 5 21"></polyline>
            </svg>
          </div>
          <div className="checkin-title-content">
            <h2 id="checkin-title">{t('bodyTracking.monthlyCheckin')}</h2>
            <p>{t('bodyTracking.checkinSubtitle')}</p>
          </div>
          <button
            className="checkin-close"
            onClick={onDismiss}
            aria-label={t('common.dismiss')}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <div className="checkin-content">
          <div className="checkin-benefits">
            <h3>{t('bodyTracking.whyCheckin')}</h3>
            <ul>
              <li>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
                {t('bodyTracking.trackVisualProgress')}
              </li>
              <li>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
                {t('bodyTracking.compareMonthly')}
              </li>
              <li>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
                {t('bodyTracking.motivationBoost')}
              </li>
              <li>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
                {t('bodyTracking.privateAndSecure')}
              </li>
            </ul>
          </div>

          <div className="checkin-details">
            <div className="detail-item">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"></circle>
                <polyline points="12 6 12 12 16 14"></polyline>
              </svg>
              <span>{frequencyText}</span>
            </div>
            <div className="detail-item">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                <circle cx="8.5" cy="8.5" r="1.5"></circle>
                <polyline points="21 15 16 10 5 21"></polyline>
              </svg>
              <span>{t('bodyTracking.fourAngles')}</span>
            </div>
            <div className="detail-item">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                <polyline points="17 8 12 3 7 8"></polyline>
                <line x1="12" y1="3" x2="12" y2="15"></line>
              </svg>
              <span>{t('bodyTracking.autoLinkWeight')}</span>
            </div>
            <div className="detail-item">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="2" y="2" width="20" height="20" rx="2"></rect>
                <line x1="12" y1="8" x2="12" y2="16"></line>
                <line x1="8" y1="12" x2="16" y2="12"></line>
              </svg>
              <span>{t('bodyTracking.max200kb')}</span>
            </div>
          </div>
        </div>

        <div className="checkin-actions">
          <button className="btn btn-secondary checkin-settings-btn" onClick={onOpenSettings}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3"></circle>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
            </svg>
            {t('bodyTracking.checkinSettings')}
          </button>
          <button className="btn btn-primary checkin-start-btn" onClick={onStartCheckin}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
              <circle cx="8.5" cy="8.5" r="1.5"></circle>
              <polyline points="21 15 16 10 5 21"></polyline>
            </svg>
            {t('bodyTracking.startCheckinNow')}
          </button>
          <button className="btn btn-ghost checkin-later-btn" onClick={onDismiss}>
            {t('bodyTracking.remindMeLater')}
          </button>
        </div>

        <p className="checkin-note">
          {t('bodyTracking.optionalFeature')}
        </p>
      </div>
    </div>
  );
};