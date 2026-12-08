// ============================================
// REGISTER SCREEN
// ============================================

import React, { useState } from 'react';
import { TERMS_URL, PRIVACY_URL } from '../config/legal';
import { LegalModal } from './LegalScreen';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { useSettingsStore } from '../stores/settingsStore';
import { InstagramCredit } from '../components/InstagramCredit';
import './RegisterScreen.css';

export const RegisterScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { signUp, loading } = useAuthStore();
  const { language, setLanguage } = useSettingsStore();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [legalDoc, setLegalDoc] = useState<'terms' | 'privacy' | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const validateField = (name: string, value: string): string | null => {
    if (name === 'phone') return null; // telefoon is optioneel
    switch (name) {
      case 'name':
        if (!value.trim()) return t('common.required');
        if (value.trim().length < 2) return t('auth.nameTooShort');
        return null;
      case 'email':
        if (!value.trim()) return t('common.required');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return t('auth.invalidEmail');
        return null;
      case 'password':
        if (!value) return t('common.required');
        if (value.length < 6) return t('auth.weakPassword');
        return null;
      case 'confirmPassword':
        if (!value) return t('common.required');
        if (value !== formData.password) return t('auth.passwordsDontMatch');
        return null;
      default:
        return null;
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Clear error on change
    const error = validateField(name, value);
    setErrors((prev) => ({ ...prev, [name]: error || '' }));
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const error = validateField(name, value);
    setErrors((prev) => ({ ...prev, [name]: error || '' }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    // Validate all fields
    const newErrors: Record<string, string> = {};
    let hasErrors = false;

    Object.keys(formData).forEach((key) => {
      const error = validateField(key, formData[key as keyof typeof formData]);
      if (error) {
        newErrors[key] = error;
        hasErrors = true;
      }
    });

    if (!termsAccepted) {
      newErrors.terms = t('auth.termsRequired');
      hasErrors = true;
    }

    setErrors(newErrors);
    if (hasErrors) return;

    const { error } = await signUp(formData.email, formData.password, {
      full_name: formData.name,
      phone_number: formData.phone,
    });

    if (error) {
      setSubmitError(error.message || t('auth.registrationFailed'));
    } else {
      // Navigate to onboarding after successful registration
      navigate('/onboarding', { replace: true });
    }
  };

  return (
    <div className="auth-screen register-screen">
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
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m6.5 6.5 11 11"/>
              <path d="m21 21-1-1"/>
              <path d="m3 3 1 1"/>
              <path d="m18 22 4-4"/>
              <path d="m2 6 4-4"/>
              <path d="m3 10 7-7"/>
              <path d="m14 21 7-7"/>
            </svg>
          </div>
          <h1 className="brand-name">FitTrack</h1>
          <p className="brand-tagline">{t('common.trackProgress')}</p>
        </div>

        {/* Register Form */}
        <form className="auth-form" onSubmit={handleSubmit}>
          <h2 className="auth-title">{t('auth.signUpTitle')}</h2>

          {/* Error Message */}
          {submitError && (
            <div className="auth-error" role="alert">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="15" y1="9" x2="9" y2="15"></line>
                <line x1="9" y1="9" x2="15" y2="15"></line>
              </svg>
              <span>{submitError}</span>
            </div>
          )}

          {/* Name Field */}
          <div className="form-group">
            <label htmlFor="name" className="form-label">
              {t('common.name')}
            </label>
            <div className="input-wrapper">
              <svg className="input-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
              <input
                type="text"
                id="name"
                name="name"
                className={`form-input ${errors.name ? 'has-error' : ''}`}
                placeholder={t('auth.namePlaceholder')}
                value={formData.name}
                onChange={handleChange}
                onBlur={handleBlur}
                autoComplete="name"
                autoFocus
                disabled={loading}
              />
            </div>
            {errors.name && <span className="field-error">{errors.name}</span>}
          </div>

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
                className={`form-input ${errors.email ? 'has-error' : ''}`}
                placeholder={t('auth.emailPlaceholder')}
                value={formData.email}
                onChange={handleChange}
                onBlur={handleBlur}
                autoComplete="email"
                disabled={loading}
              />
            </div>
            {errors.email && <span className="field-error">{errors.email}</span>}
          </div>

          {/* Phone Field (optioneel, voor aankondigingen) */}
          <div className="form-group">
            <label htmlFor="phone" className="form-label">
              {t('auth.phone')}
            </label>
            <div className="input-wrapper">
              <svg className="input-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"></path>
              </svg>
              <input
                type="tel"
                id="phone"
                name="phone"
                className="form-input"
                placeholder={t('auth.phonePlaceholder')}
                value={formData.phone}
                onChange={handleChange}
                autoComplete="tel"
                disabled={loading}
              />
            </div>
            <span className="field-hint">{t('auth.phoneHint')}</span>
          </div>

          {/* Password Field */}
          <div className="form-group">
            <label htmlFor="password" className="form-label">
              {t('common.password')}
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
                className={`form-input ${errors.password ? 'has-error' : ''}`}
                placeholder={t('auth.passwordPlaceholder')}
                value={formData.password}
                onChange={handleChange}
                onBlur={handleBlur}
                autoComplete="new-password"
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
            {errors.password && <span className="field-error">{errors.password}</span>}
          </div>

          {/* Confirm Password Field */}
          <div className="form-group">
            <label htmlFor="confirmPassword" className="form-label">
              {t('auth.confirmPassword')}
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
                className={`form-input ${errors.confirmPassword ? 'has-error' : ''}`}
                placeholder={t('auth.confirmPasswordPlaceholder')}
                value={formData.confirmPassword}
                onChange={handleChange}
                onBlur={handleBlur}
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
            {errors.confirmPassword && <span className="field-error">{errors.confirmPassword}</span>}
          </div>

          {/* Terms & Conditions */}
          <div className="form-group checkbox-group">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                className="checkbox-input"
              />
              <span className="checkbox-custom"></span>
              <span className="checkbox-text terms-text">
                {t('auth.termsAccept', {
                  terms: t('auth.terms'),
                  privacy: t('auth.privacy'),
                })}
              </span>
            </label>
            {/* Buiten het label: openen vinkt het vakje niet aan. Interne documenten openen
                als venster, zodat wat je al invulde blijft staan. */}
            <p className="terms-links">
              {TERMS_URL.startsWith('/')
                ? <button type="button" className="link-btn" onClick={() => setLegalDoc('terms')}>{t('auth.terms')}</button>
                : <a href={TERMS_URL} target="_blank" rel="noopener noreferrer">{t('auth.terms')}</a>}
              {' · '}
              {PRIVACY_URL.startsWith('/')
                ? <button type="button" className="link-btn" onClick={() => setLegalDoc('privacy')}>{t('auth.privacy')}</button>
                : <a href={PRIVACY_URL} target="_blank" rel="noopener noreferrer">{t('auth.privacy')}</a>}
            </p>
            {legalDoc && <LegalModal doc={legalDoc} onClose={() => setLegalDoc(null)} closeLabel={t('common.close')} />}
            {errors.terms && <span className="field-error">{errors.terms}</span>}
          </div>

          {/* Submit Button */}
          <button type="submit" className="btn btn-primary btn-full auth-submit" disabled={loading}>
            {loading ? (
              <>
                <span className="btn-spinner"></span>
                {t('common.creatingAccount')}
              </>
            ) : (
              t('auth.signUpButton')
            )}
          </button>
        </form>

        {/* Inloggen met Google/Apple verwijderd: dat was niet ingesteld en werkte niet */}

        {/* Login Link */}
        <p className="auth-footer">
          {t('auth.hasAccount')}{' '}
          <Link to="/login" className="auth-link">
            {t('auth.signIn')}
          </Link>
        </p>

        {/* Promotie: Instagram van de maker */}
        <InstagramCredit compact />
      </div>
    </div>
  );
};

export default RegisterScreen;