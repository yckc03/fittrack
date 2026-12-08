// ============================================
// FORGOT PASSWORD SCREEN
// ============================================

import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { useSettingsStore } from '../stores/settingsStore';
import './ForgotPasswordScreen.css';

export const ForgotPasswordScreen: React.FC = () => {
  const { t } = useTranslation();
  const { resetPassword, loading } = useAuthStore();
  const { language, setLanguage } = useSettingsStore();

  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [sentEmail, setSentEmail] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim()) {
      setError(t('common.required'));
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError(t('auth.invalidEmail'));
      return;
    }

    const { error: resetError } = await resetPassword(email);
    if (resetError) {
      setError(resetError.message || t('auth.resetFailed'));
    } else {
      setSuccess(true);
      setSentEmail(email);
    }
  };

  const handleResend = async () => {
    setError(null);
    const { error: resetError } = await resetPassword(sentEmail);
    if (resetError) {
      setError(resetError.message || t('auth.resetFailed'));
    }
  };

  return (
    <div className="auth-screen forgot-password-screen">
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

        {!success ? (
          /* Request Reset Form */
          <form className="auth-form" onSubmit={handleSubmit}>
            <h2 className="auth-title">{t('auth.forgotPassword')}</h2>
            <p className="auth-subtitle">{t('auth.forgotPasswordSubtitle')}</p>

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

            {/* Email Field */}
            <div className="form-group">
              <label htmlFor="email" className="form-label">
                {t('common.email')}
              </label>
              <div className="input-wrapper">
                <svg className="input-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                  <polyline points="22,6 12,13 2,6"></polyline>
                </svg>
                <input
                  type="email"
                  id="email"
                  name="email"
                  className={`form-input ${error ? 'has-error' : ''}`}
                  placeholder={t('auth.emailPlaceholder')}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  autoFocus
                  disabled={loading}
                />
              </div>
            </div>

            {/* Submit Button */}
            <button type="submit" className="btn btn-primary btn-full auth-submit" disabled={loading}>
              {loading ? (
                <>
                  <span className="btn-spinner"></span>
                  {t('common.sending')}
                </>
              ) : (
                t('auth.sendResetLink')
              )}
            </button>
          </form>
        ) : (
          /* Success State */
          <div className="auth-success">
            <div className="success-icon">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
              </svg>
            </div>
            <h3 className="success-title">{t('auth.resetLinkSentTitle')}</h3>
            <p className="success-message">
              {t('auth.resetLinkSent', { email: sentEmail })}
            </p>
            <p className="success-hint">{t('auth.checkSpamFolder')}</p>

            <div className="success-actions">
              <button
                type="button"
                className="btn btn-secondary btn-full"
                onClick={handleResend}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="btn-spinner"></span>
                    {t('common.sending')}
                  </>
                ) : (
                  t('auth.resendLink')
                )}
              </button>
              <Link to="/login" className="btn btn-primary btn-full">
                {t('auth.backToLogin')}
              </Link>
            </div>
          </div>
        )}

        {/* Back to Login Link */}
        {!success && (
          <p className="auth-footer">
            {t('auth.backToLoginLink')}{' '}
            <Link to="/login" className="auth-link">
              {t('auth.signIn')}
            </Link>
          </p>
        )}
      </div>
    </div>
  );
};

export default ForgotPasswordScreen;