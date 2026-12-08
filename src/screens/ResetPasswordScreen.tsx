// ============================================
// RESET PASSWORD SCREEN
// ============================================

import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { useSettingsStore } from '../stores/settingsStore';
import './ResetPasswordScreen.css';

export const ResetPasswordScreen: React.FC = () => {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const { updatePassword, loading } = useAuthStore();
  const { language, setLanguage } = useSettingsStore();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [tokenValid, setTokenValid] = useState(true);

  // Get token from URL
  const token = searchParams.get('token');
  const type = searchParams.get('type');

  // Validate token on mount
  useEffect(() => {
    if (!token || type !== 'recovery') {
      setTokenValid(false);
      setError(t('auth.invalidResetLink'));
    }
  }, [token, type]);

  const validatePassword = (pwd: string): string | null => {
    if (!pwd) return t('common.required');
    if (pwd.length < 6) return t('auth.weakPassword');
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!tokenValid) return;

    const passwordError = validatePassword(password);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    if (password !== confirmPassword) {
      setError(t('auth.passwordsDontMatch'));
      return;
    }

    const { error: updateError } = await updatePassword(password);
    if (updateError) {
      setError(updateError.message || t('auth.passwordUpdateFailed'));
    } else {
      setSuccess(true);
    }
  };

  return (
    <div className="auth-screen reset-password-screen">
      {/* Language Selector */}
      <div className="auth-language-selector">
        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value as 'tr' | 'en' | 'nl')}
          className="language-select"
          aria-label={t('common.language')}
        >
          <option value="tr">🇹🇷 Türkçe</option>
          <option value="en">🇺🇸 English</option>
          <option value="nl">🇳🇱 Nederlands</option>
        </select>
      </div>

      <div className="auth-container">
        {/* Logo/Brand */}
        <div className="auth-brand">
          <div className="brand-icon">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="17 8 12 3 7 8"></polyline>
              <line x1="12" y1="3" x2="12" y2="15"></line>
            </svg>
          </div>
          <h1 className="brand-name">FitTrack</h1>
          <p className="brand-tagline">{t('common.trackProgress')}</p>
        </div>

        {!success && tokenValid ? (
          /* Reset Form */
          <form className="auth-form" onSubmit={handleSubmit}>
            <h2 className="auth-title">{t('auth.resetPassword')}</h2>
            <p className="auth-subtitle">{t('auth.resetPasswordSubtitle')}</p>

            {/* Error Message */}
            {error && (
              <div className="auth-error" role="alert">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="15" y1="9" x2="9" y2="15"></line>
                  <line x1="9" y1="9" x2="15" y2="15"></line>
                </svg>
                <span>{error}</span>
              </div>
            )}

            {/* Password Field */}
            <div className="form-group">
              <label htmlFor="password" className="form-label">
                {t('common.newPassword')}
              </label>
              <div className="input-wrapper">
                <svg className="input-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                </svg>
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  className={`form-input ${error ? 'has-error' : ''}`}
                  placeholder={t('auth.newPasswordPlaceholder')}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  autoFocus
                  disabled={loading}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? t('common.hidePassword') : t('common.showPassword')}
                >
                  {showPassword ? (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                      <line x1="1" y1="1" x2="23" y2="23"></line>
                    </svg>
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                      <circle cx="12" cy="12" r="3"></circle>
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Confirm Password Field */}
            <div className="form-group">
              <label htmlFor="confirmPassword" className="form-label">
                {t('auth.confirmNewPassword')}
              </label>
              <div className="input-wrapper">
                <svg className="input-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                </svg>
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  id="confirmPassword"
                  name="confirmPassword"
                  className={`form-input ${error ? 'has-error' : ''}`}
                  placeholder={t('auth.confirmPasswordPlaceholder')}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  disabled={loading}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? t('common.hidePassword') : t('common.showPassword')}
                >
                  {showConfirmPassword ? (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                      <line x1="1" y1="1" x2="23" y2="23"></line>
                    </svg>
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                      <circle cx="12" cy="12" r="3"></circle>
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Password Requirements */}
            <div className="password-requirements">
              <span className="requirement">{t('auth.min6Chars')}</span>
            </div>

            {/* Submit Button */}
            <button type="submit" className="btn btn-primary btn-full auth-submit" disabled={loading}>
              {loading ? (
                <>
                  <span className="btn-spinner"></span>
                  {t('common.updating')}
                </>
              ) : (
                t('auth.updatePassword')
              )}
            </button>
          </form>
        ) : (
          /* Success or Invalid Token State */
          <div className="auth-success">
            {tokenValid ? (
              <>
                <div className="success-icon">
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                    <polyline points="22 4 12 14.01 9 11.01"></polyline>
                  </svg>
                </div>
                <h3 className="success-title">{t('auth.passwordUpdatedTitle')}</h3>
                <p className="success-message">{t('auth.passwordUpdated')}</p>
                <Link to="/login" className="btn btn-primary btn-full" style={{ marginTop: 'var(--space-2)' }}>
                  {t('auth.backToLogin')}
                </Link>
              </>
            ) : (
              <>
                <div className="error-icon">
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="15" y1="9" x2="9" y2="15"></line>
                    <line x1="9" y1="9" x2="15" y2="15"></line>
                  </svg>
                </div>
                <h3 className="error-title">{t('auth.invalidResetLinkTitle')}</h3>
                <p className="error-message">{error || t('auth.invalidResetLink')}</p>
                <Link to="/forgot-password" className="btn btn-primary btn-full" style={{ marginTop: 'var(--space-2)' }}>
                  {t('auth.requestNewLink')}
                </Link>
              </>
            )}
          </div>
        )}

        {!success && tokenValid && (
          <p className="auth-footer">
            {t('auth.rememberPassword')}{' '}
            <Link to="/login" className="auth-link">
              {t('auth.signIn')}
            </Link>
          </p>
        )}
      </div>
    </div>
  );
};

export default ResetPasswordScreen;