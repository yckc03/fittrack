// ============================================
// PROFILE SCREEN
// ============================================

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { useSettingsStore } from '../stores/settingsStore';
import { useBodyStore } from '../stores/bodyStore';
import { StatCard } from '../components/StatCard';
import type { UserProfile } from '../types';
import './ProfileScreen.css';

type ProfileTab = 'profile' | 'preferences' | 'privacy';

interface EditProfileData {
  full_name: string;
  email: string;
  height_cm: string;
  date_of_birth: string;
  gender: string;
  experience_level: string;
  fitness_goal: string;
}

export const ProfileScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, updateProfile, signOut } = useAuthStore();
  const { settings, fetchSettings, updateSettings: updateUserSettings } = useSettingsStore();
  const { currentWeight, weightGoal } = useBodyStore();

  const [activeTab, setActiveTab] = useState<ProfileTab>('profile');
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [editData, setEditData] = useState<EditProfileData>({
    full_name: user?.full_name || '',
    email: user?.email || '',
    height_cm: user?.height_cm?.toString() || '',
    date_of_birth: user?.date_of_birth || user?.birth_date || '',
    gender: (user?.gender as string) || '',
    experience_level: (user?.experience_level as string) || '',
    fitness_goal: ((user?.fitness_goal as string) || (user?.goal as string) || ''),
  });
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const handleSaveProfile = async () => {
    // Map UI fitness_goal values to the legacy goal field
    const goalMap: Record<string, UserProfile['goal']> = {
      build_muscle: 'hypertrophy',
      lose_weight: 'weight_loss',
      maintain: 'general',
      strength: 'strength',
      endurance: 'endurance',
      general: 'general',
    };

    const updates: Partial<UserProfile> = {
      full_name: editData.full_name,
      height_cm: editData.height_cm ? parseInt(editData.height_cm) : undefined,
      date_of_birth: editData.date_of_birth || undefined,
      birth_date: editData.date_of_birth || undefined,
      gender: editData.gender as UserProfile['gender'] || undefined,
      experience_level: editData.experience_level as UserProfile['experience_level'] || undefined,
      fitness_goal: editData.fitness_goal as UserProfile['fitness_goal'] || undefined,
      goal: goalMap[editData.fitness_goal] || undefined,
    };
    await updateProfile(updates);
    setShowEditProfile(false);
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setAvatarPreview(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const calculateAge = (birthDate?: string) => {
    if (!birthDate) return null;
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  const calculateBMI = () => {
    if (!currentWeight || !user?.height_cm) return null;
    const heightM = user.height_cm / 100;
    return (currentWeight / (heightM * heightM)).toFixed(1);
  };

  return (
    <div className="profile-screen screen">
      {/* Header */}
      <header className="screen-header">
        <div>
          <h1 className="screen-title">{t('profile.title')}</h1>
          <p className="screen-subtitle">{t('profile.subtitle')}</p>
        </div>
      </header>

      {/* Profile Header */}
      <section className="section profile-header-section">
        <div className="profile-header">
          <div className="avatar-wrapper">
            {avatarPreview || user?.avatar_url ? (
              <img
                src={avatarPreview || user?.avatar_url}
                alt={user?.full_name || t('common.user')}
                className="profile-avatar"
              />
            ) : (
              <div className="profile-avatar placeholder">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                  <circle cx="12" cy="7" r="4"></circle>
                </svg>
              </div>
            )}
            {showEditProfile && (
              <label className="avatar-upload-btn">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="17 8 12 3 7 8"></polyline>
                  <line x1="12" y1="3" x2="12" y2="15"></line>
                </svg>
                <input type="file" accept="image/*" onChange={handleAvatarChange} hidden />
              </label>
            )}
          </div>
          <div className="profile-info">
            <h2 className="profile-name">{user?.full_name || t('common.user')}</h2>
            <p className="profile-email">{user?.email}</p>
            <div className="profile-meta">
              {user?.role && (
                <span className={`role-badge ${user.role}`}>{t(`auth.role${user.role.charAt(0).toUpperCase() + user.role.slice(1)}`)}</span>
              )}
              {user?.created_at && (
                <span className="member-since">{t('profile.memberSince')} {new Date(user.created_at).toLocaleDateString()}</span>
              )}
            </div>
            {showEditProfile ? (
              <div className="profile-actions">
                <button className="btn btn-secondary" onClick={() => setShowEditProfile(false)}>
                  {t('common.cancel')}
                </button>
                <button className="btn btn-primary" onClick={handleSaveProfile}>
                  {t('common.save')}
                </button>
              </div>
            ) : (
              <button className="btn btn-secondary" onClick={() => {
                setEditData({
                  ...editData,
                  full_name: user?.full_name || '',
                  email: user?.email || '',
                  height_cm: user?.height_cm?.toString() || '',
                  date_of_birth: user?.date_of_birth || user?.birth_date || '',
                  gender: (user?.gender as string) || '',
                  experience_level: (user?.experience_level as string) || '',
                  fitness_goal: ((user?.fitness_goal as string) || (user?.goal as string) || ''),
                });
                setShowEditProfile(true);
              }}>
                {t('profile.editProfile')}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="section">
        <div className="stats-grid">
          <StatCard
            label={t('bodyTracking.currentWeight')}
            value={currentWeight?.toFixed(1) || '--'}
            unit={t('common.kg')}
            icon={<WeightIcon />}
          />
          {weightGoal && (
            <StatCard
              label={t('bodyTracking.targetWeight')}
              value={weightGoal.toFixed(1)}
              unit={t('common.kg')}
              icon={<TargetIcon />}
            />
          )}
          <StatCard
            label={t('profile.height')}
            value={user?.height_cm || '--'}
            unit={t('common.cm')}
            icon={<HeightIcon />}
          />
          <StatCard
            label={t('profile.bmi')}
            value={calculateBMI() || '--'}
            icon={<BMIIcon />}
          />
        </div>
      </section>

      {/* Tab Navigation */}
      <div className="tab-nav">
        <button className={`tab-btn ${activeTab === 'profile' ? 'active' : ''}`} onClick={() => setActiveTab('profile')}>
          {t('profile.profile')}
        </button>
        <button className={`tab-btn ${activeTab === 'preferences' ? 'active' : ''}`} onClick={() => setActiveTab('preferences')}>
          {t('profile.preferences')}
        </button>
        <button className={`tab-btn ${activeTab === 'privacy' ? 'active' : ''}`} onClick={() => setActiveTab('privacy')}>
          {t('profile.privacy')}
        </button>
      </div>

      {/* Profile Tab */}
      {activeTab === 'profile' && (
        <section className="section">
          {showEditProfile ? (
            <form className="edit-form" onSubmit={e => { e.preventDefault(); handleSaveProfile(); }}>
              <div className="form-grid">
                <div className="form-group full-width">
                  <label className="form-label">{t('common.name')}</label>
                  <input
                    type="text"
                    className="form-input"
                    value={editData.full_name}
                    onChange={e => setEditData(prev => ({ ...prev, full_name: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">{t('profile.height')}</label>
                  <input
                    type="number"
                    className="form-input"
                    placeholder={t('profile.heightPlaceholder')}
                    value={editData.height_cm}
                    onChange={e => setEditData(prev => ({ ...prev, height_cm: e.target.value }))}
                    min="100"
                    max="250"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">{t('profile.birthDate')}</label>
                  <input
                    type="date"
                    className="form-input"
                    value={editData.date_of_birth}
                    onChange={e => setEditData(prev => ({ ...prev, date_of_birth: e.target.value }))}
                    max={new Date().toISOString().split('T')[0]}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">{t('profile.gender')}</label>
                  <select
                    className="form-input"
                    value={editData.gender}
                    onChange={e => setEditData(prev => ({ ...prev, gender: e.target.value }))}
                  >
                    <option value="">{t('common.select')}</option>
                    <option value="male">{t('profile.genderMale')}</option>
                    <option value="female">{t('profile.genderFemale')}</option>
                    <option value="other">{t('profile.genderOther')}</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">{t('profile.experience')}</label>
                  <select
                    className="form-input"
                    value={editData.experience_level}
                    onChange={e => setEditData(prev => ({ ...prev, experience_level: e.target.value }))}
                  >
                    <option value="">{t('common.select')}</option>
                    <option value="beginner">{t('onboarding.expBeginner')}</option>
                    <option value="intermediate">{t('onboarding.expIntermediate')}</option>
                    <option value="advanced">{t('onboarding.expAdvanced')}</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">{t('profile.fitnessGoal')}</label>
                  <select
                    className="form-input"
                    value={editData.fitness_goal}
                    onChange={e => setEditData(prev => ({ ...prev, fitness_goal: e.target.value }))}
                  >
                    <option value="">{t('common.select')}</option>
                    <option value="lose_weight">{t('onboarding.goalLoseWeight')}</option>
                    <option value="build_muscle">{t('onboarding.goalBuildMuscle')}</option>
                    <option value="strength">{t('onboarding.goalStrength')}</option>
                    <option value="endurance">{t('onboarding.goalEndurance')}</option>
                    <option value="maintain">{t('onboarding.goalMaintain')}</option>
                  </select>
                </div>
              </div>
            </form>
          ) : (
            <div className="profile-details">
              <div className="detail-grid">
                <div className="detail-item">
                  <span className="detail-label">{t('common.email')}</span>
                  <span className="detail-value">{user?.email}</span>
                </div>
                {user?.height_cm && (
                  <div className="detail-item">
                    <span className="detail-label">{t('profile.height')}</span>
                    <span className="detail-value">{user.height_cm} cm</span>
                  </div>
                )}
                {user?.date_of_birth && (
                  <div className="detail-item">
                    <span className="detail-label">{t('profile.birthDate')}</span>
                    <span className="detail-value">{new Date(user.date_of_birth).toLocaleDateString()} ({calculateAge(user.date_of_birth)} {t('common.yearsOld')})</span>
                  </div>
                )}
                {user?.gender && (
                  <div className="detail-item">
                    <span className="detail-label">{t('profile.gender')}</span>
                    <span className="detail-value">{t(`profile.gender${user.gender.charAt(0).toUpperCase() + user.gender.slice(1)}`)}</span>
                  </div>
                )}
                {user?.experience_level && (
                  <div className="detail-item">
                    <span className="detail-label">{t('profile.experience')}</span>
                    <span className="detail-value">{t(`onboarding.exp${user.experience_level.charAt(0).toUpperCase() + user.experience_level.slice(1)}`)}</span>
                  </div>
                )}
                {user?.fitness_goal && (
                  <div className="detail-item">
                    <span className="detail-label">{t('profile.fitnessGoal')}</span>
                    <span className="detail-value">{t(`onboarding.goal${user.fitness_goal.charAt(0).toUpperCase() + user.fitness_goal.slice(1).replace('_', '')}`)}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Preferences Tab */}
      {activeTab === 'preferences' && (
        <section className="section">
          <h3 className="subsection-title">{t('profile.workoutPreferences')}</h3>
          <div className="preference-list">
            <div className="preference-item">
              <div className="preference-info">
                <h4>{t('profile.defaultRestTime')}</h4>
                <p>{t('profile.defaultRestTimeDesc')}</p>
              </div>
              <span className="preference-value">
                {settings?.default_rest_seconds
                  ? `${Math.floor(settings.default_rest_seconds / 60)}:${String(settings.default_rest_seconds % 60).padStart(2, '0')}`
                  : '--'}
              </span>
            </div>
            <div className="preference-item">
              <div className="preference-info">
                <h4>{t('settings.autoRestTimer')}</h4>
                <p>{t('settings.autoRestTimerDesc')}</p>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={settings?.auto_rest_timer}
                  onChange={(e) => updateUserSettings({ auto_rest_timer: e.target.checked })}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>
            <div className="preference-item">
              <div className="preference-info">
                <h4>{t('settings.sounds')}</h4>
                <p>{t('settings.soundsDesc')}</p>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={settings?.rest_timer_sound}
                  onChange={(e) => updateUserSettings({ rest_timer_sound: e.target.checked })}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>
            <div className="preference-item">
              <div className="preference-info">
                <h4>{t('settings.hapticFeedback')}</h4>
                <p>{t('settings.hapticFeedbackDesc')}</p>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={settings?.haptic_feedback}
                  onChange={(e) => updateUserSettings({ haptic_feedback: e.target.checked })}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>
          </div>
        </section>
      )}

      {/* Privacy Tab */}
      {activeTab === 'privacy' && (
        <section className="section">
          <h3 className="subsection-title">{t('profile.dataPrivacy')}</h3>
          <div className="preference-list">
            <div className="preference-item">
              <div className="preference-info">
                <h4>{t('settings.dataSync')}</h4>
                <p>{t('settings.dataSyncDesc')}</p>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={false}
                  onChange={() => {}}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>
            <div className="preference-item">
              <div className="preference-info">
                <h4>{t('settings.pushNotifications')}</h4>
                <p>{t('settings.pushNotificationsDesc')}</p>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={settings?.notifications_push}
                  onChange={(e) => updateUserSettings({ notifications_push: e.target.checked })}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>
            <div className="preference-item">
              <div className="preference-info">
                <h4>{t('settings.emailNotifications')}</h4>
                <p>{t('settings.emailNotificationsDesc')}</p>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={settings?.notifications_email}
                  onChange={(e) => updateUserSettings({ notifications_email: e.target.checked })}
                />
                <span className="toggle-slider"></span>
              </label>
            </div>
          </div>

          <div className="danger-zone" style={{ marginTop: 'var(--space-6)' }}>
            <h3 className="subsection-title">{t('profile.dangerZone')}</h3>
            <button className="btn btn-danger btn-full" onClick={() => setShowDeleteDialog(true)}>
              {t('settings.deleteAccount')}
            </button>
          </div>
        </section>
      )}

      {/* Sign Out */}
      <section className="section">
        <button className="btn btn-secondary btn-full" onClick={async () => { await signOut(); navigate('/login', { replace: true }); }}>
          {t('profile.signOut')}
        </button>
      </section>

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
                <button className="btn btn-danger" onClick={async () => { /* delete account logic */ setShowDeleteDialog(false); }}>
                  {t('settings.deleteAccount')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const WeightIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
    <polyline points="17 8 12 3 7 8"></polyline>
    <line x1="12" y1="3" x2="12" y2="15"></line>
  </svg>
);

const TargetIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="12" r="10"></circle>
    <circle cx="12" cy="12" r="6"></circle>
    <circle cx="12" cy="12" r="2"></circle>
  </svg>
);

const HeightIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="12" y1="20" x2="12" y2="4"></line>
    <line x1="4" y1="14" x2="20" y2="14"></line>
    <line x1="4" y1="10" x2="20" y2="10"></line>
  </svg>
);

const BMIIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2z"></path>
    <path d="M12 6v6l4 2"></path>
  </svg>
);

export default ProfileScreen;