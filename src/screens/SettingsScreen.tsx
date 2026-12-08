// ============================================
// SETTINGS SCREEN
// ============================================

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useSettingsStore } from '../stores/settingsStore';
import { useAuthStore } from '../stores/authStore';
import { InstagramCredit } from '../components/InstagramCredit';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useWorkoutStore } from '../stores/workoutStore';
import { useProgressStore } from '../stores/progressStore';
import './SettingsScreen.css';

export const SettingsScreen: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { user, signOut, updateProfile } = useAuthStore();
  const isStaff = user?.role === 'owner' || user?.role === 'admin';
  const {
    settings,
    theme,
    language,
    fetchSettings,
    setTheme,
    setLanguage,
    toggleNotifications,
    toggleHapticFeedback,
    toggleRestTimerSound,
    toggleAutoRestTimer,
    updateDefaultRest,
  } = useSettingsStore();

  const [showExportDialog, setShowExportDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetMsg, setResetMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const { clearHistory } = useWorkoutStore();
  const { fetchWeeklyStats, fetchStreaks } = useProgressStore();
  const [exportFormat, setExportFormat] = useState<'json' | 'csv'>('json');
  // Eenheden worden bewaard in het profiel (preferred_unit) — vroeger deed deze keuze niets
  const units: 'metric' | 'imperial' = user?.preferred_unit === 'imperial' ? 'imperial' : 'metric';

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const handleThemeChange = (newTheme: 'light' | 'dark' | 'system') => {
    setTheme(newTheme);
  };

  const handleLanguageChange = (newLang: 'tr' | 'en' | 'nl') => {
    setLanguage(newLang);
    i18n.changeLanguage(newLang);
  };

  const handleUnitsChange = async (newUnits: 'metric' | 'imperial') => {
    const { error } = await updateProfile({ preferred_unit: newUnits });
    if (error) console.error('Eenheden opslaan mislukt:', error);
  };

  const handleExport = async () => {
    // This would trigger the export
    setShowExportDialog(false);
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  const handleResetHistory = async () => {
    setResetting(true);
    const { error } = await clearHistory();
    setResetting(false);
    setShowResetDialog(false);
    if (error) {
      console.error('Geschiedenis wissen mislukt:', error);
      setResetMsg({ ok: false, text: t('settings.resetHistoryFailed') });
    } else {
      fetchWeeklyStats(4);
      fetchStreaks();
      setResetMsg({ ok: true, text: t('settings.resetHistoryDone') });
    }
  };

  const handleDeleteAccount = async () => {
    // This would trigger account deletion
    setShowDeleteDialog(false);
  };

  // Derived values from settings - using only existing fields
  const playSounds = settings?.rest_timer_sound ?? true;
  const hapticFeedback = settings?.haptic_feedback ?? true;
  const autoRestTimer = settings?.auto_rest_timer ?? true;
  const restTimerDefault = settings?.default_rest_seconds || 90;
  const notificationsPush = settings?.notifications_push ?? true;
  const notificationsEmail = settings?.notifications_email ?? false;

  return (
    <div className="settings-screen screen">
      {/* Header */}
      <header className="screen-header">
        <div>
          <h1 className="screen-title">{t('settings.title')}</h1>
          <p className="screen-subtitle">{t('settings.subtitle')}</p>
        </div>
      </header>

      {/* Appearance */}
      <section className="section">
        <h2 className="section-title">{t('settings.appearance')}</h2>

        <div className="setting-group">
          <div className="setting-item">
            <div className="setting-info">
              <div className="setting-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="5"></circle>
                  <line x1="12" y1="1" x2="12" y2="3"></line>
                  <line x1="12" y1="21" x2="12" y2="23"></line>
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
                  <line x1="1" y1="12" x2="3" y2="12"></line>
                  <line x1="21" y1="12" x2="23" y2="12"></line>
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
                  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
                </svg>
              </div>
              <div>
                <h3>{t('settings.theme')}</h3>
                <p>{t('settings.themeDesc')}</p>
              </div>
            </div>
            <div className="theme-selector">
              {(['light', 'dark', 'system'] as const).map(themeOption => (
                <button
                  key={themeOption}
                  className={`theme-option ${theme === themeOption ? 'active' : ''}`}
                  onClick={() => handleThemeChange(themeOption)}
                >
                  <span className="theme-option-icon">
                    {themeOption === 'light' && <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>}
                    {themeOption === 'dark' && <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>}
                    {themeOption === 'system' && <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>}
                  </span>
                  <span className="theme-option-label">{t(`settings.themes.${themeOption}`)}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="setting-item">
            <div className="setting-info">
              <div className="setting-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                  <circle cx="12" cy="10" r="3"></circle>
                </svg>
              </div>
              <div>
                <h3>{t('settings.language')}</h3>
                <p>{t('settings.languageDesc')}</p>
              </div>
            </div>
            <select
              className="setting-select"
              value={language}
              onChange={e => handleLanguageChange(e.target.value as 'tr' | 'en' | 'nl')}
            >
              <option value="tr">🇹🇷 {t('settings.languages.tr')}</option>
              <option value="en">🇺🇸 {t('settings.languages.en')}</option>
              <option value="nl">🇳🇱 {t('settings.languages.nl')}</option>
            </select>
          </div>

          <div className="setting-item">
            <div className="setting-info">
              <div className="setting-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="2" y1="12" x2="22" y2="12"></line>
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
                </svg>
              </div>
              <div>
                <h3>{t('settings.units')}</h3>
                <p>{t('settings.unitsDesc')}</p>
              </div>
            </div>
            <select
              className="setting-select"
              value={units}
              onChange={e => handleUnitsChange(e.target.value as 'metric' | 'imperial')}
            >
              <option value="metric">{t('settings.unitOptions.metric')}</option>
              <option value="imperial">{t('settings.unitOptions.imperial')}</option>
            </select>
          </div>
        </div>
      </section>

      {/* Workout Settings */}
      <section className="section">
        <h2 className="section-title">{t('settings.workout')}</h2>

        <div className="setting-group">
          <div className="setting-item">
            <div className="setting-info">
              <div className="setting-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                  <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                </svg>
              </div>
              <div>
                <h3>{t('settings.sounds')}</h3>
                <p>{t('settings.soundsDesc')}</p>
              </div>
            </div>
            <label className="toggle">
              <input
                type="checkbox"
                checked={playSounds}
                onChange={() => toggleRestTimerSound()}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>

          <div className="setting-item">
            <div className="setting-info">
              <div className="setting-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2z"></path>
                  <path d="M12 6v6l4 2"></path>
                </svg>
              </div>
              <div>
                <h3>{t('settings.hapticFeedback')}</h3>
                <p>{t('settings.hapticFeedbackDesc')}</p>
              </div>
            </div>
            <label className="toggle">
              <input
                type="checkbox"
                checked={hapticFeedback}
                onChange={() => toggleHapticFeedback()}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>

          <div className="setting-item">
            <div className="setting-info">
              <div className="setting-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"></circle>
                  <polyline points="12 6 12 12 16 14"></polyline>
                </svg>
              </div>
              <div>
                <h3>{t('settings.autoRestTimer')}</h3>
                <p>{t('settings.autoRestTimerDesc')}</p>
              </div>
            </div>
            <label className="toggle">
              <input
                type="checkbox"
                checked={autoRestTimer}
                onChange={() => toggleAutoRestTimer()}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>

          <div className="setting-item">
            <div className="setting-info">
              <div className="setting-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"></circle>
                  <polyline points="12 6 12 12 16 14"></polyline>
                </svg>
              </div>
              <div>
                <h3>{t('settings.defaultRestTime')}</h3>
                <p>{t('settings.defaultRestTimeDesc')}</p>
              </div>
            </div>
            <select
              className="setting-select"
              value={restTimerDefault}
              onChange={e => updateDefaultRest(parseInt(e.target.value))}
            >
              {[30, 60, 90, 120, 180, 240, 300].map(s => (
                <option key={s} value={s}>{Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}</option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Notifications */}
      <section className="section">
        <h2 className="section-title">{t('settings.notifications')}</h2>

        <div className="setting-group">
          <div className="setting-item">
            <div className="setting-info">
              <div className="setting-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                  <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                </svg>
              </div>
              <div>
                <h3>{t('settings.pushNotifications')}</h3>
                <p>{t('settings.pushNotificationsDesc')}</p>
              </div>
            </div>
            <label className="toggle">
              <input
                type="checkbox"
                checked={notificationsPush}
                onChange={() => toggleNotifications('push')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>

          <div className="setting-item">
            <div className="setting-info">
              <div className="setting-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                  <polyline points="22,6 12,13 2,6"></polyline>
                </svg>
              </div>
              <div>
                <h3>{t('settings.emailNotifications')}</h3>
                <p>{t('settings.emailNotificationsDesc')}</p>
              </div>
            </div>
            <label className="toggle">
              <input
                type="checkbox"
                checked={notificationsEmail}
                onChange={() => toggleNotifications('email')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
        </div>
      </section>

      {/* Data & Privacy */}
      <section className="section">
        <h2 className="section-title">{t('settings.dataPrivacy')}</h2>

        <div className="setting-group">

          <div className="setting-item">
            <div className="setting-info">
              <div className="setting-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="17 8 12 3 7 8"></polyline>
                  <line x1="12" y1="3" x2="12" y2="15"></line>
                </svg>
              </div>
              <div>
                <h3>{t('settings.exportData')}</h3>
                <p>{t('settings.exportDataDesc')}</p>
              </div>
            </div>
            <button className="btn btn-secondary" onClick={() => setShowExportDialog(true)}>
              {t('settings.exportData')}
            </button>
          </div>

          <div className="setting-item">
            <div className="setting-info">
              <div className="setting-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                  <polyline points="16 17 21 12 16 7"></polyline>
                  <line x1="21" y1="12" x2="9" y2="12"></line>
                </svg>
              </div>
              <div>
                <h3>{t('profile.signOut')}</h3>
              </div>
            </div>
            <button className="btn btn-secondary" onClick={handleLogout}>
              {t('profile.signOut')}
            </button>
          </div>

          <div className="setting-item danger">
            <div className="setting-info">
              <div className="setting-icon danger">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 12a9 9 0 1 0 3-6.7L3 8"></path>
                  <path d="M3 3v5h5"></path>
                </svg>
              </div>
              <div>
                <h3>{t('settings.resetHistory')}</h3>
                <p>{t('settings.resetHistoryDesc')}</p>
                {resetMsg && (
                  <p className={resetMsg.ok ? 'reset-msg ok' : 'reset-msg error'}>{resetMsg.text}</p>
                )}
              </div>
            </div>
            <button className="btn btn-danger" onClick={() => { setResetMsg(null); setShowResetDialog(true); }}>
              {t('settings.resetHistoryButton')}
            </button>
          </div>

          <div className="setting-item danger">
            <div className="setting-info">
              <div className="setting-icon danger">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="3 6 5 6 21 6"></polyline>
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                </svg>
              </div>
              <div>
                <h3>{t('settings.deleteAccount')}</h3>
                <p>{t('settings.deleteAccountDesc')}</p>
              </div>
            </div>
            <button className="btn btn-danger" onClick={() => setShowDeleteDialog(true)}>
              {t('settings.deleteAccount')}
            </button>
          </div>
        </div>
      </section>

      {/* App Info */}
      {/* Alleen voor beheerder/eigenaar: Admin Dashboard */}
      {isStaff && (
        <section className="section">
          <h2 className="section-title">{t('admin.dashboardTitle')}</h2>
          <button className="btn btn-primary btn-full" onClick={() => navigate('/admin')}>
            {t('admin.openDashboard')}
          </button>
        </section>
      )}

      <section className="section">
        <h2 className="section-title">{t('settings.about')}</h2>
        <div className="app-info">
          <div className="app-info-item">
            <span>{t('settings.version')}</span>
            <span>1.0.0</span>
          </div>
          <div className="app-info-item">
            <span>{t('settings.build')}</span>
            <span>2024.12.07</span>
          </div>
        </div>
      </section>

      {/* Export Dialog */}
      {showExportDialog && (
        <div className="modal-overlay" onClick={() => setShowExportDialog(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{t('settings.exportData')}</h2>
              <button className="modal-close" onClick={() => setShowExportDialog(false)}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <p>{t('settings.exportFormatDesc')}</p>
              <div className="export-options">
                <label className="export-option">
                  <input type="radio" name="format" value="json" checked={exportFormat === 'json'} onChange={() => setExportFormat('json')} />
                  <span>JSON</span>
                </label>
                <label className="export-option">
                  <input type="radio" name="format" value="csv" checked={exportFormat === 'csv'} onChange={() => setExportFormat('csv')} />
                  <span>CSV</span>
                </label>
              </div>
              <div className="modal-actions">
                <button className="btn btn-secondary" onClick={() => setShowExportDialog(false)}>
                  {t('common.cancel')}
                </button>
                <button className="btn btn-primary" onClick={handleExport}>
                  {t('settings.exportData')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showResetDialog && (
        <ConfirmDialog
          title={t('settings.resetHistory')}
          message={t('settings.resetHistoryConfirm')}
          confirmText={t('settings.resetHistoryButton')}
          variant="danger"
          loading={resetting}
          onCancel={() => setShowResetDialog(false)}
          onConfirm={handleResetHistory}
        />
      )}

      {/* Delete Account Dialog */}
      {showDeleteDialog && (
        <div className="modal-overlay" onClick={() => setShowDeleteDialog(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{t('settings.deleteAccount')}</h2>
              <button className="modal-close" onClick={() => setShowDeleteDialog(false)}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <p style={{ color: 'var(--color-danger)', fontWeight: 'var(--font-semibold)' }}>{t('settings.deleteAccountWarning')}</p>
              <p>{t('settings.deleteAccountConfirm')}</p>
              <div className="modal-actions">
                <button className="btn btn-secondary" onClick={() => setShowDeleteDialog(false)}>
                  {t('common.cancel')}
                </button>
                <button className="btn btn-danger" onClick={handleDeleteAccount}>
                  {t('settings.deleteAccount')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Promotie: Instagram van de maker */}
      <div className="section">
        <InstagramCredit />
      </div>
    </div>
  );
};

export default SettingsScreen;