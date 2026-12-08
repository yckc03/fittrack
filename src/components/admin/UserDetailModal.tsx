// ============================================
// USER DETAIL MODAL
// Detailed view of user profile, stats, and permissions
// ============================================

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAdminStore } from '../../stores/adminStore';
import { supabase } from '../../lib/supabase';
import type { UserProfile, UserConsent } from '../../types';
import './UserDetailModal.css';

interface UserDetailModalProps {
  userId: string;
  onClose: () => void;
}

export const UserDetailModal: React.FC<UserDetailModalProps> = ({ userId, onClose }) => {
  const { t } = useTranslation();
  const { fetchUserById, fetchUserConsent, updateUserConsent, getRoleColor, getStatusColor } = useAdminStore();

  const [user, setUser] = useState<UserProfile | null>(null);
  const [consent, setConsent] = useState<UserConsent | null>(null);
  const [stats, setStats] = useState({
    totalWorkouts: 0,
    totalVolume: 0,
    personalRecords: 0,
    currentWeight: null as number | null,
    photosCount: 0,
  });
  const [activeTab, setActiveTab] = useState<'overview' | 'workouts' | 'progress' | 'body' | 'consent'>('overview');
  const [savingConsent, setSavingConsent] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [userData, consentData] = await Promise.all([
          fetchUserById(userId),
          fetchUserConsent(userId),
        ]);
        setUser(userData);
        setConsent(consentData);

        // Fetch user stats
        if (userData) {
          const [workoutsRes, prsRes, weightRes, photosRes] = await Promise.all([
            supabase.from('workouts').select('id, total_volume_kg', { count: 'exact' }).eq('user_id', userId),
            supabase.from('personal_records').select('id', { count: 'exact' }).eq('user_id', userId),
            supabase.from('body_weight_logs').select('weight_kg').eq('user_id', userId).order('logged_at', { ascending: false }).limit(1),
            supabase.from('progress_photos').select('id', { count: 'exact' }).eq('user_id', userId),
          ]);

          setStats({
            totalWorkouts: workoutsRes.count || 0,
            totalVolume: (workoutsRes.data as Array<{ total_volume_kg: number }> | null)?.reduce((sum, w) => sum + (w.total_volume_kg || 0), 0) || 0,
            personalRecords: prsRes.count || 0,
            currentWeight: (weightRes.data as Array<{ weight_kg: number }> | null)?.[0]?.weight_kg || null,
            photosCount: photosRes.count || 0,
          });
        }
      } catch (error) {
        console.error('Failed to load user details:', error);
      }
    };

    loadData();
  }, [userId, fetchUserById, fetchUserConsent]);

  const handleConsentChange = async (key: keyof UserConsent, value: boolean) => {
    if (!user) return;
    setSavingConsent(true);
    try {
      await updateUserConsent(userId, { [key]: value });
      setConsent((prev) => prev ? { ...prev, [key]: value } : null);
    } catch (error) {
      console.error('Failed to update consent:', error);
    } finally {
      setSavingConsent(false);
    }
  };

  if (!user) {
    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <h2>{t('admin.userDetails')}</h2>
            <button className="modal-close" onClick={onClose}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>
          <div className="modal-body">
            <div className="modal-loading">Loading...</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <div className="modal-header-left">
            <div className="user-avatar-lg">
              {user.avatar_url ? (
                <img src={user.avatar_url} alt="" />
              ) : (
                <span>{user.full_name?.charAt(0)?.toUpperCase() || user.email.charAt(0).toUpperCase()}</span>
              )}
            </div>
            <div>
              <h2 className="modal-title">{user.full_name || t('admin.unnamedUser')}</h2>
              <p className="modal-email">{user.email}</p>
            </div>
          </div>
          <div className="modal-header-right">
            <span className="role-badge" style={{ backgroundColor: `${getRoleColor(user.role)}20`, color: getRoleColor(user.role) }}>
              {t(`admin.roles.${user.role}`)}
            </span>
            <span className="status-badge" style={{ backgroundColor: `${getStatusColor(user.status)}20`, color: getStatusColor(user.status) }}>
              {t(`admin.status.${user.status}`)}
            </span>
            <button className="modal-close" onClick={onClose}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="modal-tabs" role="tablist">
          <button role="tab" aria-selected={activeTab === 'overview'} className={activeTab === 'overview' ? 'active' : ''} onClick={() => setActiveTab('overview')}>
            {t('admin.tabs.overview')}
          </button>
          <button role="tab" aria-selected={activeTab === 'workouts'} className={activeTab === 'workouts' ? 'active' : ''} onClick={() => setActiveTab('workouts')}>
            {t('admin.tabs.workouts')} <span className="tab-count">{stats.totalWorkouts}</span>
          </button>
          <button role="tab" aria-selected={activeTab === 'progress'} className={activeTab === 'progress' ? 'active' : ''} onClick={() => setActiveTab('progress')}>
            {t('admin.tabs.progress')} <span className="tab-count">{stats.personalRecords}</span>
          </button>
          <button role="tab" aria-selected={activeTab === 'body'} className={activeTab === 'body' ? 'active' : ''} onClick={() => setActiveTab('body')}>
            {t('admin.tabs.body')} <span className="tab-count">{stats.photosCount}</span>
          </button>
          <button role="tab" aria-selected={activeTab === 'consent'} className={activeTab === 'consent' ? 'active' : ''} onClick={() => setActiveTab('consent')}>
            {t('admin.tabs.consent')}
          </button>
        </div>

        {/* Tab Panels */}
        <div className="modal-body">
          {activeTab === 'overview' && (
            <div className="tab-panel" role="tabpanel">
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon workouts">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                      <polyline points="17 8 12 3 7 8"></polyline>
                      <line x1="12" y1="3" x2="12" y2="15"></line>
                    </svg>
                  </div>
                  <div className="stat-info">
                    <span className="stat-value">{stats.totalWorkouts}</span>
                    <span className="stat-label">{t('admin.stats.totalWorkouts')}</span>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon volume">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="18" y1="20" x2="18" y2="10"></line>
                      <line x1="12" y1="20" x2="12" y2="4"></line>
                      <line x1="6" y1="20" x2="6" y2="14"></line>
                    </svg>
                  </div>
                  <div className="stat-info">
                    <span className="stat-value">{stats.totalVolume.toLocaleString()}</span>
                    <span className="stat-label">{t('admin.stats.totalVolume')} (kg)</span>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon prs">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                    </svg>
                  </div>
                  <div className="stat-info">
                    <span className="stat-value">{stats.personalRecords}</span>
                    <span className="stat-label">{t('admin.stats.personalRecords')}</span>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon weight">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                      <polyline points="17 8 12 3 7 8"></polyline>
                      <line x1="12" y1="3" x2="12" y2="15"></line>
                    </svg>
                  </div>
                  <div className="stat-info">
                    <span className="stat-value">{stats.currentWeight?.toFixed(1) || '—'}</span>
                    <span className="stat-label">{t('admin.stats.currentWeight')} (kg)</span>
                  </div>
                </div>
              </div>

              <div className="info-section">
                <h3>{t('admin.profileInfo')}</h3>
                <dl className="info-list">
                  <div><dt>{t('admin.fields.email')}</dt><dd>{user.email}</dd></div>
                  <div><dt>{t('admin.fields.name')}</dt><dd>{user.full_name || '—'}</dd></div>
                  <div><dt>{t('admin.fields.phone')}</dt><dd>{(user as { phone_number?: string }).phone_number ? (() => {
                    const raw = (user as { phone_number?: string }).phone_number as string;
                    const clean = raw.replace(/[^0-9]/g, '');
                    return (
                      <span className="admin-phone">
                        {raw}
                        <a className="admin-phone-link wa" href={`https://wa.me/${clean}`} target="_blank" rel="noopener noreferrer">{t('admin.messageWhatsapp')}</a>
                        <a className="admin-phone-link sms" href={`sms:${raw}`}>{t('admin.messageSms')}</a>
                      </span>
                    );
                  })() : t('admin.noPhone')}</dd></div>
                  <div><dt>{t('admin.fields.role')}</dt><dd>{t(`admin.roles.${user.role}`)}</dd></div>
                  <div><dt>{t('admin.fields.status')}</dt><dd>{t(`admin.status.${user.status}`)}</dd></div>
                  <div><dt>{t('admin.fields.registered')}</dt><dd>{new Date(user.created_at).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' })}</dd></div>
                  <div><dt>{t('admin.fields.lastActive')}</dt><dd>{user.last_active_at ? new Date(user.last_active_at).toLocaleString('nl-NL') : t('admin.never')}</dd></div>
                  {user.height_cm && <div><dt>{t('admin.fields.height')}</dt><dd>{user.height_cm} cm</dd></div>}
                  {user.date_of_birth && <div><dt>{t('admin.fields.birthDate')}</dt><dd>{new Date(user.date_of_birth).toLocaleDateString('nl-NL')}</dd></div>}
                  {user.gender && <div><dt>{t('admin.fields.gender')}</dt><dd>{t(`common.gender.${user.gender}`)}</dd></div>}
                  {user.experience_level && <div><dt>{t('admin.fields.experience')}</dt><dd>{t(`common.experience.${user.experience_level}`)}</dd></div>}
                  {user.goal && <div><dt>{t('admin.fields.goal')}</dt><dd>{t(`common.goal.${user.goal}`)}</dd></div>}
                </dl>
              </div>
            </div>
          )}

          {activeTab === 'workouts' && (
            <div className="tab-panel" role="tabpanel">
              <p className="coming-soon">{t('admin.comingSoon')}</p>
            </div>
          )}

          {activeTab === 'progress' && (
            <div className="tab-panel" role="tabpanel">
              <p className="coming-soon">{t('admin.comingSoon')}</p>
            </div>
          )}

          {activeTab === 'body' && (
            <div className="tab-panel" role="tabpanel">
              <p className="coming-soon">{t('admin.comingSoon')}</p>
            </div>
          )}

          {activeTab === 'consent' && (
            <div className="tab-panel" role="tabpanel">
              <h3>{t('admin.consent.title')}</h3>
              <p className="consent-description">{t('admin.consent.description')}</p>

              <div className="consent-section">
                <h4>{t('admin.consent.adminAccess')}</h4>
                <div className="consent-grid">
                  <label className="consent-item">
                    <input
                      type="checkbox"
                      checked={consent?.allow_admin_view_workouts || false}
                      onChange={(e) => handleConsentChange('allow_admin_view_workouts', e.target.checked)}
                      disabled={savingConsent}
                    />
                    <span>{t('admin.consent.viewWorkouts')}</span>
                  </label>
                  <label className="consent-item">
                    <input
                      type="checkbox"
                      checked={consent?.allow_admin_view_progress || false}
                      onChange={(e) => handleConsentChange('allow_admin_view_progress', e.target.checked)}
                      disabled={savingConsent}
                    />
                    <span>{t('admin.consent.viewProgress')}</span>
                  </label>
                  <label className="consent-item">
                    <input
                      type="checkbox"
                      checked={consent?.allow_admin_view_body_stats || false}
                      onChange={(e) => handleConsentChange('allow_admin_view_body_stats', e.target.checked)}
                      disabled={savingConsent}
                    />
                    <span>{t('admin.consent.viewBodyStats')}</span>
                  </label>
                  <label className="consent-item">
                    <input
                      type="checkbox"
                      checked={consent?.allow_admin_view_photos || false}
                      onChange={(e) => handleConsentChange('allow_admin_view_photos', e.target.checked)}
                      disabled={savingConsent}
                    />
                    <span>{t('admin.consent.viewPhotos')}</span>
                  </label>
                </div>
              </div>

              <div className="consent-section">
                <h4>{t('admin.consent.coachAccess')}</h4>
                <div className="consent-grid">
                  <label className="consent-item">
                    <input
                      type="checkbox"
                      checked={consent?.allow_coach_view_workouts || false}
                      onChange={(e) => handleConsentChange('allow_coach_view_workouts', e.target.checked)}
                      disabled={savingConsent}
                    />
                    <span>{t('admin.consent.viewWorkouts')}</span>
                  </label>
                  <label className="consent-item">
                    <input
                      type="checkbox"
                      checked={consent?.allow_coach_view_progress || false}
                      onChange={(e) => handleConsentChange('allow_coach_view_progress', e.target.checked)}
                      disabled={savingConsent}
                    />
                    <span>{t('admin.consent.viewProgress')}</span>
                  </label>
                  <label className="consent-item">
                    <input
                      type="checkbox"
                      checked={consent?.allow_coach_view_body_stats || false}
                      onChange={(e) => handleConsentChange('allow_coach_view_body_stats', e.target.checked)}
                      disabled={savingConsent}
                    />
                    <span>{t('admin.consent.viewBodyStats')}</span>
                  </label>
                  <label className="consent-item">
                    <input
                      type="checkbox"
                      checked={consent?.allow_coach_view_photos || false}
                      onChange={(e) => handleConsentChange('allow_coach_view_photos', e.target.checked)}
                      disabled={savingConsent}
                    />
                    <span>{t('admin.consent.viewPhotos')}</span>
                  </label>
                </div>
              </div>

              <div className="consent-section">
                <h4>{t('admin.consent.other')}</h4>
                <div className="consent-grid">
                  <label className="consent-item">
                    <input
                      type="checkbox"
                      checked={consent?.allow_program_assignment || false}
                      onChange={(e) => handleConsentChange('allow_program_assignment', e.target.checked)}
                      disabled={savingConsent}
                    />
                    <span>{t('admin.consent.allowProgramAssignment')}</span>
                  </label>
                  <label className="consent-item">
                    <input
                      type="checkbox"
                      checked={consent?.allow_admin_messages || false}
                      onChange={(e) => handleConsentChange('allow_admin_messages', e.target.checked)}
                      disabled={savingConsent}
                    />
                    <span>{t('admin.consent.allowAdminMessages')}</span>
                  </label>
                  <label className="consent-item">
                    <input
                      type="checkbox"
                      checked={consent?.allow_coach_messages || false}
                      onChange={(e) => handleConsentChange('allow_coach_messages', e.target.checked)}
                      disabled={savingConsent}
                    />
                    <span>{t('admin.consent.allowCoachMessages')}</span>
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};