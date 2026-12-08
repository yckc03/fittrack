// ============================================
// ONBOARDING SCREEN
// ============================================

import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { useBodyStore } from '../stores/bodyStore';
import { useSettingsStore } from '../stores/settingsStore';
import type { UserProfile } from '../types';
import './OnboardingScreen.css';

// Extended profile for onboarding with additional fields
type OnboardingProfile = UserProfile & {
  birth_date?: string;
  fitness_goal?: string;
  weight_kg?: number;
};

type OnboardingStep = 'profile' | 'goal' | 'experience' | 'program';

interface OnboardingData {
  gender: 'male' | 'female' | 'other' | '';
  age: string;
  height: string;
  weight: string;
  goal: 'lose_weight' | 'build_muscle' | 'strength' | 'endurance' | 'maintain' | '';
  experience: 'beginner' | 'intermediate' | 'advanced' | '';
  programId: string;
}

const GOAL_OPTIONS = [
  { value: 'lose_weight', labelKey: 'onboarding.goalLoseWeight', icon: '⚖️' },
  { value: 'build_muscle', labelKey: 'onboarding.goalBuildMuscle', icon: '💪' },
  { value: 'strength', labelKey: 'onboarding.goalStrength', icon: '🏋️' },
  { value: 'endurance', labelKey: 'onboarding.goalEndurance', icon: '🏃' },
  { value: 'maintain', labelKey: 'onboarding.goalMaintain', icon: '✨' },
];

const EXPERIENCE_OPTIONS = [
  { value: 'beginner', labelKey: 'onboarding.expBeginner', descKey: 'onboarding.expBeginnerDesc' },
  { value: 'intermediate', labelKey: 'onboarding.expIntermediate', descKey: 'onboarding.expIntermediateDesc' },
  { value: 'advanced', labelKey: 'onboarding.expAdvanced', descKey: 'onboarding.expAdvancedDesc' },
];

const DEFAULT_PROGRAMS = [
  { id: 'fullbody-3day', nameKey: 'programs.fullbody3day', days: 3, focusKey: 'programs.focusFullBody' },
  { id: 'upperlower-4day', nameKey: 'programs.upperlower4day', days: 4, focusKey: 'programs.focusUpperLower' },
  { id: 'pushpulllegs-6day', nameKey: 'programs.pushpulllegs6day', days: 6, focusKey: 'programs.focusPPL' },
];

export const OnboardingScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { addWeightLog } = useBodyStore();
  const { updateProfile } = useAuthStore();
  const { language } = useSettingsStore();

  void language;

  const [currentStep, setCurrentStep] = useState<OnboardingStep>('profile');
  const [data, setData] = useState<OnboardingData>({
    gender: '',
    age: '',
    height: '',
    weight: '',
    goal: '',
    experience: '',
    programId: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const steps: OnboardingStep[] = ['profile', 'goal', 'experience', 'program'];
  const currentStepIndex = steps.indexOf(currentStep);

  const validateStep = (step: OnboardingStep): boolean => {
    switch (step) {
      case 'profile':
        return !!(data.gender && data.age && data.height && data.weight);
      case 'goal':
        return !!data.goal;
      case 'experience':
        return !!data.experience;
      case 'program':
        return !!data.programId;
      default:
        return false;
    }
  };

  const handleNext = async () => {
    if (!validateStep(currentStep)) {
      setError(t('onboarding.fillRequired'));
      return;
    }

    setError(null);

    if (currentStep === 'program') {
      // Final step - save everything
      await completeOnboarding();
    } else {
      // Go to next step
      const nextIndex = currentStepIndex + 1;
      if (nextIndex < steps.length) {
        setCurrentStep(steps[nextIndex]);
      }
    }
  };

  const handleBack = () => {
    const prevIndex = currentStepIndex - 1;
    if (prevIndex >= 0) {
      setCurrentStep(steps[prevIndex]);
    }
  };

  const completeOnboarding = async () => {
    setLoading(true);
    try {
      const updates: Partial<OnboardingProfile> = {
        gender: data.gender || undefined,
        date_of_birth: new Date(new Date().getFullYear() - parseInt(data.age), 0, 1).toISOString().split('T')[0],
        birth_date: new Date(new Date().getFullYear() - parseInt(data.age), 0, 1).toISOString().split('T')[0],
        height_cm: parseInt(data.height),
        experience_level: data.experience || undefined,
        fitness_goal: data.goal || undefined,
        onboarding_completed: true,
        updated_at: new Date().toISOString(),
      };

      const { error } = await updateProfile(updates as Partial<UserProfile>);
      if (error) throw error;

      // Startgewicht meteen als eerste weegmoment opslaan
      if (data.weight) {
        await addWeightLog({ weight_kg: parseFloat(data.weight), logged_at: new Date().toISOString().split('T')[0] } as never);
      }

      // Set active program
      if (data.programId) {
        // This would be handled by the program store
      }

      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : t('onboarding.error'));
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = () => {
    if (currentStep === 'program') {
      completeOnboarding();
    } else {
      // Skip to program selection
      setCurrentStep('program');
    }
  };

  const progress = ((currentStepIndex + 1) / steps.length) * 100;

  return (
    <div className="onboarding-screen">
      {/* Progress Bar */}
      <div className="onboarding-progress" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${progress}%` }}></div>
        </div>
        <div className="progress-steps">
          {steps.map((step, index) => (
            <div
              key={step}
              className={`progress-step ${index < currentStepIndex ? 'completed' : index === currentStepIndex ? 'active' : ''}`}
            >
              <span className="step-number">{index + 1}</span>
              <span className="step-label">{t(`onboarding.step${index + 1}Title`)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="onboarding-content">
        {currentStep === 'profile' && <ProfileStep data={data} setData={setData} t={t} />}
        {currentStep === 'goal' && <GoalStep data={data} setData={setData} t={t} />}
        {currentStep === 'experience' && <ExperienceStep data={data} setData={setData} t={t} />}
        {currentStep === 'program' && <ProgramStep data={data} setData={setData} t={t} />}
      </div>

      {/* Navigation */}
      <div className="onboarding-nav">
        {currentStepIndex > 0 && (
          <button type="button" className="btn btn-secondary" onClick={handleBack} disabled={loading}>
            {t('onboarding.back')}
          </button>
        )}

        {currentStepIndex === 0 && <div className="nav-spacer"></div>}

        <div className="nav-center">
          {currentStep !== 'program' && (
            <button type="button" className="btn btn-ghost" onClick={handleSkip} disabled={loading}>
              {t('onboarding.skip')}
            </button>
          )}
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={handleNext}
          disabled={loading || !validateStep(currentStep)}
        >
          {loading ? (
            <>
              <span className="btn-spinner"></span>
              {t('common.loading')}
            </>
          ) : currentStep === 'program' ? (
            t('onboarding.finish')
          ) : (
            t('onboarding.next')
          )}
        </button>
      </div>

      {error && (
        <div className="onboarding-error" role="alert">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="15" y1="9" x2="9" y2="15"></line>
            <line x1="9" y1="9" x2="15" y2="15"></line>
          </svg>
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};

// Profile Step
const ProfileStep: React.FC<{ data: OnboardingData; setData: React.Dispatch<React.SetStateAction<OnboardingData>>; t: (key: string) => string }> = ({
  data,
  setData,
  t,
}) => (
  <div className="onboarding-step">
    <h2 className="step-title">{t('onboarding.step1Title')}</h2>
    <p className="step-subtitle">{t('onboarding.step1Subtitle')}</p>

    <div className="form-grid">
      <div className="form-group">
        <label className="form-label">{t('onboarding.gender')}</label>
        <div className="radio-group">
          {['male', 'female', 'other'].map((gender) => (
            <label key={gender} className={`radio-option ${data.gender === gender ? 'selected' : ''}`}>
              <input
                type="radio"
                name="gender"
                value={gender}
                checked={data.gender === gender}
                onChange={(e) => setData((prev) => ({ ...prev, gender: e.target.value as OnboardingData['gender'] }))}
              />
              <span className="radio-custom"></span>
              <span className="radio-label">{t(`onboarding.gender${gender.charAt(0).toUpperCase() + gender.slice(1)}`)}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="age" className="form-label">{t('onboarding.age')}</label>
        <input
          type="number"
          id="age"
          className="form-input"
          placeholder={t('onboarding.agePlaceholder')}
          value={data.age}
          onChange={(e) => setData((prev) => ({ ...prev, age: e.target.value }))}
          min="13"
          max="100"
          inputMode="numeric"
        />
      </div>

      <div className="form-group">
        <label htmlFor="height" className="form-label">{t('onboarding.height')}</label>
        <div className="input-with-unit">
          <input
            type="number"
            id="height"
            className="form-input"
            placeholder={t('onboarding.heightPlaceholder')}
            value={data.height}
            onChange={(e) => setData((prev) => ({ ...prev, height: e.target.value }))}
            min="100"
            max="250"
            inputMode="numeric"
          />
          <span className="input-unit">cm</span>
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="weight" className="form-label">{t('onboarding.weight')}</label>
        <div className="input-with-unit">
          <input
            type="number"
            id="weight"
            className="form-input"
            placeholder={t('onboarding.weightPlaceholder')}
            value={data.weight}
            onChange={(e) => setData((prev) => ({ ...prev, weight: e.target.value }))}
            min="30"
            max="300"
            step="0.1"
            inputMode="decimal"
          />
          <span className="input-unit">kg</span>
        </div>
      </div>
    </div>
  </div>
);

// Goal Step
const GoalStep: React.FC<{ data: OnboardingData; setData: React.Dispatch<React.SetStateAction<OnboardingData>>; t: (key: string) => string }> = ({
  data,
  setData,
  t,
}) => (
  <div className="onboarding-step">
    <h2 className="step-title">{t('onboarding.step2Title')}</h2>
    <p className="step-subtitle">{t('onboarding.step2Subtitle')}</p>

    <div className="option-grid">
      {GOAL_OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          className={`option-card ${data.goal === option.value ? 'selected' : ''}`}
          onClick={() => setData((prev): OnboardingData => ({ ...prev, goal: option.value as OnboardingData['goal'] }))}
        >
          <span className="option-icon">{option.icon}</span>
          <span className="option-label">{t(option.labelKey)}</span>
        </button>
      ))}
    </div>
  </div>
);

// Experience Step
const ExperienceStep: React.FC<{ data: OnboardingData; setData: React.Dispatch<React.SetStateAction<OnboardingData>>; t: (key: string) => string }> = ({
  data,
  setData,
  t,
}) => (
  <div className="onboarding-step">
    <h2 className="step-title">{t('onboarding.step3Title')}</h2>
    <p className="step-subtitle">{t('onboarding.step3Subtitle')}</p>

    <div className="experience-options">
      {EXPERIENCE_OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          className={`experience-card ${data.experience === option.value ? 'selected' : ''}`}
          onClick={() => setData((prev): OnboardingData => ({ ...prev, experience: option.value as OnboardingData['experience'] }))}
        >
          <div className="experience-header">
            <span className="experience-title">{t(option.labelKey)}</span>
          </div>
          <p className="experience-desc">{t(option.descKey)}</p>
        </button>
      ))}
    </div>
  </div>
);

// Program Step
const ProgramStep: React.FC<{ data: OnboardingData; setData: React.Dispatch<React.SetStateAction<OnboardingData>>; t: (key: string) => string }> = ({
  data,
  setData,
  t,
}) => (
  <div className="onboarding-step">
    <h2 className="step-title">{t('onboarding.step4Title')}</h2>
    <p className="step-subtitle">{t('onboarding.step4Subtitle')}</p>

    <div className="program-options">
      {DEFAULT_PROGRAMS.map((program) => (
        <button
          key={program.id}
          type="button"
          className={`program-card ${data.programId === program.id ? 'selected' : ''}`}
          onClick={() => setData((prev) => ({ ...prev, programId: program.id }))}
        >
          <div className="program-info">
            <h3 className="program-name">{t(program.nameKey)}</h3>
            <div className="program-meta">
              <span>{program.days} {t('common.daysPerWeek')}</span>
              <span>{t(program.focusKey)}</span>
            </div>
          </div>
          {data.programId === program.id && (
            <svg className="program-check" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          )}
        </button>
      ))}

      <button
        type="button"
        className="program-card custom-program"
        onClick={() => {
          // Navigate to program builder later
        }}
      >
        <div className="program-info">
          <svg className="custom-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
          <h3 className="program-name">{t('onboarding.customProgram')}</h3>
          <div className="program-meta">
            <span>{t('onboarding.createOwn')}</span>
          </div>
        </div>
      </button>
    </div>
  </div>
);

export default OnboardingScreen;