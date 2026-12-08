// ============================================
// BODY TRACKING SCREEN
// ============================================

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useBodyStore } from '../stores/bodyStore';
import { StatCard } from '../components/StatCard';
import { parseWeightToKg, useUnits } from '../lib/units';
import { ProgressPhotos } from '../components/ProgressPhotos';
import { KcalCalculator } from '../components/KcalCalculator';
import { PhotoCompare } from '../components/PhotoCompare';
import { CheckinReminder } from '../components/CheckinReminder';
import { BodyWeightChart } from '../components/charts/StrengthWidgets';
import './BodyTrackingScreen.css';

export const BodyTrackingScreen: React.FC = () => {
  const { t } = useTranslation();
  const {
    weightLogs,
    currentWeight,
    weightGoal,
    measurements,
    fetchWeightLogs,
    fetchMeasurements,
    fetchMonthlyComparisons,
    addWeightLog,
    addMeasurement,
    deleteWeightLog,
    deleteMeasurement,
    updateWeightGoal,
    startCheckin,
    dismissReminder,
    checkinLogs,
    checkinSettings,
    fetchCheckinLogs,
    fetchCheckinSettings,
    updateCheckinSettings,
    weightLoaded,
  } = useBodyStore();
  const { unit, weightUnit, showWeight } = useUnits();
  const toUnit = (kg: number) => Math.round((unit === 'imperial' ? kg / 0.45359237 : kg) * 10) / 10;

  const [activeTab, setActiveTab] = useState<'weight' | 'measurements' | 'photos' | 'checkin' | 'kcal'>('weight');
  const [showWeightModal, setShowWeightModal] = useState(false);
  const [showMeasurementModal, setShowMeasurementModal] = useState(false);
  const [weightInput, setWeightInput] = useState('');
  const [weightError, setWeightError] = useState<string | null>(null);
  const [savingWeight, setSavingWeight] = useState(false);
  const [measurementInputs, setMeasurementInputs] = useState({
    chest_cm: '',
    waist_cm: '',
    hips_cm: '',
    left_arm_cm: '',
    right_arm_cm: '',
    left_thigh_cm: '',
    right_thigh_cm: '',
    left_calf_cm: '',
    right_calf_cm: '',
    neck_cm: '',
  });
  const [goalInput, setGoalInput] = useState('');

  // Get latest measurement of each type
  const currentMeasurements = measurements.reduce((acc, m) => {
    const keys = Object.keys(m) as Array<keyof typeof m>;
    keys.forEach(key => {
      if (key.endsWith('_cm') && m[key] !== undefined && m[key] !== null) {
        if (!acc[key] || new Date(m.logged_at) > new Date(acc[key].logged_at)) {
          acc[key] = m;
        }
      }
    });
    return acc;
  }, {} as Record<string, typeof measurements[0]>);

  useEffect(() => {
    fetchWeightLogs();
    fetchCheckinLogs();
    fetchCheckinSettings();
    fetchMeasurements();
    fetchMonthlyComparisons(12);
  }, [fetchWeightLogs, fetchMeasurements, fetchMonthlyComparisons]);

  const handleWeightSubmit = async () => {
    // Strikt: "72", "72,4" en "72.4" mogen; "72abc" niet (vroeger werd dat stil 72,0)
    const weightKg = parseWeightToKg(weightInput, unit);
    if (weightKg === null) {
      setWeightError(t('bodyTracking.weightInvalid'));
      return;
    }
    setSavingWeight(true);
    setWeightError(null);
    const { error } = await addWeightLog({ weight_kg: weightKg, logged_at: new Date().toISOString() });
    setSavingWeight(false);
    if (error) {
      setWeightError(t('bodyTracking.weightSaveFailed'));
      return;
    }
    setWeightInput('');
    setShowWeightModal(false);
  };

  const handleMeasurementSubmit = async () => {
    const validMeasurements: Record<string, number> = {};
    Object.entries(measurementInputs).forEach(([key, value]) => {
      const num = parseFloat(value);
      if (!isNaN(num) && num > 0) {
        validMeasurements[key] = num;
      }
    });
    if (Object.keys(validMeasurements).length > 0) {
      await addMeasurement(validMeasurements as any);
      setMeasurementInputs({
        chest_cm: '',
        waist_cm: '',
        hips_cm: '',
        left_arm_cm: '',
        right_arm_cm: '',
        left_thigh_cm: '',
        right_thigh_cm: '',
        left_calf_cm: '',
        right_calf_cm: '',
        neck_cm: '',
      });
      setShowMeasurementModal(false);
    }
  };

  const handleGoalSubmit = () => {
    const goal = parseWeightToKg(goalInput, unit);
    if (goal !== null) {
      updateWeightGoal(goal);
      setGoalInput('');
    }
  };

  const handleStartCheckin = () => {
    if (!canCheckin) return; // te vroeg; voorkomt te veel foto's
    startCheckin().then(checkinId => {
      if (checkinId) {
        setActiveTab('photos');
      }
    });
  };

  // Measurement type configurations
  const MEASUREMENT_TYPES = [
    { key: 'chest_cm', label: t('bodyTracking.chest'), unit: 'cm', icon: <ChestIcon /> },
    { key: 'waist_cm', label: t('bodyTracking.waist'), unit: 'cm', icon: <WaistIcon /> },
    { key: 'hips_cm', label: t('bodyTracking.hips'), unit: 'cm', icon: <HipsIcon /> },
    { key: 'left_arm_cm', label: t('bodyTracking.bicepLeft'), unit: 'cm', icon: <ArmIcon /> },
    { key: 'right_arm_cm', label: t('bodyTracking.bicepRight'), unit: 'cm', icon: <ArmIcon /> },
    { key: 'left_thigh_cm', label: t('bodyTracking.thighLeft'), unit: 'cm', icon: <LegIcon /> },
    { key: 'right_thigh_cm', label: t('bodyTracking.thighRight'), unit: 'cm', icon: <LegIcon /> },
    { key: 'left_calf_cm', label: t('bodyTracking.calfLeft'), unit: 'cm', icon: <LegIcon /> },
    { key: 'right_calf_cm', label: t('bodyTracking.calfRight'), unit: 'cm', icon: <LegIcon /> },
    { key: 'neck_cm', label: t('bodyTracking.neck'), unit: 'cm', icon: <NeckIcon /> },
  ] as const;

  // Hoe vaak mag er een check-in met foto's? Standaard elke 30 dagen.
  const frequencyDays = checkinSettings?.frequency_days ?? 30;
  const lastCheckinDate = checkinLogs && checkinLogs.length
    ? checkinLogs.map((c) => c.checkin_date).sort().reverse()[0]
    : null;
  const daysSinceLast = lastCheckinDate
    ? Math.floor((Date.now() - new Date(lastCheckinDate).getTime()) / (1000 * 60 * 60 * 24))
    : null;
  const daysUntilNext = daysSinceLast === null ? 0 : Math.max(0, frequencyDays - daysSinceLast);
  const canCheckin = daysUntilNext <= 0;

  return (
    <div className="body-tracking-screen screen">
      {/* Check-in Reminder */}
      <CheckinReminder
        onStartCheckin={handleStartCheckin}
        onDismiss={dismissReminder}
        onOpenSettings={() => setActiveTab('checkin')}
      />

      {/* Header */}
      <header className="screen-header">
        <div>
          <h1 className="screen-title">{t('bodyTracking.title')}</h1>
          <p className="screen-subtitle">{t('bodyTracking.subtitle')}</p>
        </div>
        <div className="header-actions">
          {activeTab === 'weight' && (
            <button className="btn btn-primary" onClick={() => setShowWeightModal(true)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              {t('bodyTracking.addWeight')}
            </button>
          )}
          {activeTab === 'measurements' && (
            <button className="btn btn-primary" onClick={() => setShowMeasurementModal(true)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
              {t('bodyTracking.addMeasurement')}
            </button>
          )}
        </div>
      </header>

      {/* Tab Navigation */}
      {/* Alle onderdelen in één oogopslag (vroeger een rij die je opzij moest vegen) */}
      <div className="body-tabs" role="tablist">
        <button className={`body-tab ${activeTab === 'weight' ? 'active' : ''}`} onClick={() => setActiveTab('weight')}>
          <span className="body-tab-icon" aria-hidden="true">⚖️</span>
          <span className="body-tab-label">{t('bodyTracking.tabs.weight')}</span>
        </button>
        <button className={`body-tab ${activeTab === 'measurements' ? 'active' : ''}`} onClick={() => setActiveTab('measurements')}>
          <span className="body-tab-icon" aria-hidden="true">📏</span>
          <span className="body-tab-label">{t('bodyTracking.tabs.measurements')}</span>
        </button>
        <button className={`body-tab ${activeTab === 'photos' ? 'active' : ''}`} onClick={() => setActiveTab('photos')}>
          <span className="body-tab-icon" aria-hidden="true">📸</span>
          <span className="body-tab-label">{t('bodyTracking.tabs.photos')}</span>
        </button>
        <button className={`body-tab ${activeTab === 'kcal' ? 'active' : ''}`} onClick={() => setActiveTab('kcal')}>
          <span className="body-tab-icon" aria-hidden="true">🔥</span>
          <span className="body-tab-label">{t('bodyTracking.tabs.kcal')}</span>
        </button>
        <button className={`body-tab ${activeTab === 'checkin' ? 'active' : ''}`} onClick={() => setActiveTab('checkin')}>
          <span className="body-tab-icon" aria-hidden="true">📅</span>
          <span className="body-tab-label">{t('bodyTracking.tabs.checkin')}</span>
        </button>
      </div>

      {/* Weight Tab */}
      {activeTab === 'weight' && (
        <section className="section">
          {/* Stats */}
          <div className="stats-grid">
            <StatCard
              label={t('bodyTracking.currentWeight')}
              value={showWeight(currentWeight)}
              unit={weightUnit}
              icon={<WeightIcon />}
              trend={weightLogs.length > 1 && currentWeight && weightLogs[1]?.weight_kg ? toUnit(currentWeight - weightLogs[1].weight_kg) : 0}
              trendLabel={t('bodyTracking.vsLastWeek')}
            />
            {weightGoal && (
              <StatCard
                label={t('bodyTracking.targetWeight')}
                value={showWeight(weightGoal)}
                unit={weightUnit}
                icon={<TargetIcon />}
                trend={currentWeight && weightGoal ? toUnit(currentWeight - weightGoal) : 0}
                trendLabel={t('bodyTracking.toGoal')}
              />
            )}
            <StatCard
              label={t('bodyTracking.weeklyAverage')}
              value={weightLogs.length > 0 ? showWeight(weightLogs.slice(0, 7).reduce((sum, w) => sum + Number(w.weight_kg), 0) / Math.min(7, weightLogs.length)) : '--'}
              unit={weightUnit}
              icon={<TrendIcon />}
            />
          </div>

          {/* Weight Goal */}
          {!weightGoal && (
            <div className="goal-prompt">
              <p>{t('bodyTracking.setGoalPrompt')}</p>
              <div className="goal-input-group">
                <input
                  type="text"
                  inputMode="decimal"
                  className="form-input"
                  value={goalInput}
                  onChange={e => setGoalInput(e.target.value)}
                  placeholder={`${t('bodyTracking.targetWeight')} (${weightUnit})`}
                />
                <button className="btn btn-primary" onClick={handleGoalSubmit}>
                  {t('bodyTracking.setGoal')}
                </button>
              </div>
            </div>
          )}

          {/* Weight Chart */}
          <div className="chart-container">
            <h3 className="chart-title">{t('bodyTracking.weightHistory')}</h3>
            <BodyWeightChart logs={weightLogs} goal={weightGoal} loading={!weightLoaded} />
          </div>

          {/* Weight Log */}
          <div className="log-list">
            <h3 className="log-title">{t('bodyTracking.recentEntries')}</h3>
            {!weightLoaded ? (
              <p className="empty-text" role="status" aria-live="polite">{t('bodyTracking.loadingWeights')}</p>
            ) : weightLogs.length > 0 ? (
              <ul>
                {weightLogs.slice(0, 10).map(log => (
                  <li key={log.id} className="log-item">
                    <div className="log-info">
                      <span className="log-date">{new Date(log.logged_at).toLocaleDateString()}</span>
                      <span className="log-weight">{showWeight(log.weight_kg)} {weightUnit}</span>
                    </div>
                    <button className="icon-btn danger" onClick={() => deleteWeightLog(log.id)} aria-label={t('common.delete')}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                      </svg>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="empty-text">{t('bodyTracking.noWeightLogs')}</p>
            )}
          </div>
        </section>
      )}

      {/* Measurements Tab */}
      {activeTab === 'measurements' && (
        <section className="section">
          {/* Measurements Grid */}
          <div className="measurements-grid">
            {MEASUREMENT_TYPES.map(({ key, label, unit, icon }) => {
              const measurement = currentMeasurements[key];
              const value = measurement?.[key as keyof typeof measurement];
              const numValue = value !== undefined && value !== null ? parseFloat(String(value)) : null;
              return (
                <div key={key} className={`measurement-card ${numValue !== null ? 'has-value' : ''}`}>
                  <div className="measurement-icon">{icon}</div>
                  <div className="measurement-value">{numValue !== null ? numValue.toFixed(1) : '--'}</div>
                  <div className="measurement-unit">{unit}</div>
                  <div className="measurement-label">{label}</div>
                  {measurement && (
                    <div className="measurement-date">{new Date(measurement.logged_at).toLocaleDateString()}</div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Measurement Log */}
          <div className="log-list">
            <h3 className="log-title">{t('bodyTracking.recentMeasurements')}</h3>
            {measurements.length > 0 ? (
              <ul>
                {measurements.slice(0, 10).map(m => {
                  const measuredKeys = Object.keys(m).filter(k => k.endsWith('_cm') && m[k as keyof typeof m] !== undefined && m[k as keyof typeof m] !== null);
                  return (
                    <li key={m.id} className="log-item">
                      <div className="log-info">
                        <span className="log-date">{new Date(m.logged_at).toLocaleDateString()}</span>
                        <span className="log-measurement">
                          {measuredKeys.map(key => {
                            const label = MEASUREMENT_TYPES.find(t => t.key === key)?.label || key;
                            const value = m[key as keyof typeof m];
                            const numValue = value !== undefined && value !== null ? parseFloat(String(value)) : null;
                            return `${label}: ${numValue !== null ? numValue.toFixed(1) : '--'} cm`;
                          }).join(', ')}
                        </span>
                      </div>
                      <button className="icon-btn danger" onClick={() => deleteMeasurement(m.id)} aria-label={t('common.delete')}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="3 6 5 6 21 6"></polyline>
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="empty-text">{t('bodyTracking.noMeasurements')}</p>
            )}
          </div>
        </section>
      )}

      {/* Photos Tab */}
      {activeTab === 'photos' && (
        <section className="section">
          <ProgressPhotos />
          <div style={{ marginTop: 'var(--space-4)' }}><PhotoCompare /></div>
        </section>
      )}

      {/* Check-in Tab */}
      {activeTab === 'kcal' && (
        <section className="section">
          <KcalCalculator />
        </section>
      )}

      {activeTab === 'checkin' && (
        <section className="section">
          <h3 className="subsection-title">{t('bodyTracking.monthlyCheckin')}</h3>

          {/* Hoe vaak foto's maken */}
          <div className="checkin-frequency">
            <span className="checkin-frequency-label">{t('bodyTracking.checkinEvery')}</span>
            <div className="chart-tabs">
              <button
                className={`chart-tab ${frequencyDays <= 14 ? 'active' : ''}`}
                onClick={() => updateCheckinSettings({ frequency_days: 14 })}
              >
                {t('bodyTracking.freq14')}
              </button>
              <button
                className={`chart-tab ${frequencyDays > 14 ? 'active' : ''}`}
                onClick={() => updateCheckinSettings({ frequency_days: 30 })}
              >
                {t('bodyTracking.freq30')}
              </button>
            </div>
          </div>

          {/* Knop / wachttekst */}
          {canCheckin ? (
            <button className="btn btn-primary btn-full" onClick={handleStartCheckin}>
              {t('bodyTracking.startCheckinNow')}
            </button>
          ) : (
            <div className="checkin-wait">
              <p>{t('bodyTracking.nextCheckinIn', { days: daysUntilNext })}</p>
              <span>{t('bodyTracking.checkinNotYet')}</span>
            </div>
          )}

          <div className="checkin-content">
            <PhotoCompare />
          </div>
        </section>
      )}

      {/* Add Weight Modal */}
      {showWeightModal && (
        <div className="modal-overlay" onClick={() => setShowWeightModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{t('bodyTracking.addWeight')}</h2>
              <button className="modal-close" onClick={() => setShowWeightModal(false)}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">{t('bodyTracking.weight')}</label>
                <div className="input-with-unit">
                  <input
                    type="text"
                    inputMode="decimal"
                    className="form-input"
                    value={weightInput}
                    onChange={e => { setWeightInput(e.target.value); setWeightError(null); }}
                    placeholder={t('bodyTracking.weightPlaceholder')}
                    autoFocus
                  />
                  <span className="unit">{weightUnit}</span>
                </div>
                {weightError && <p className="weight-error" role="alert">{weightError}</p>}
              </div>
              <div className="modal-actions">
                <button className="btn btn-secondary" onClick={() => { setWeightInput(''); setWeightError(null); setShowWeightModal(false); }}>
                  {t('common.cancel')}
                </button>
                <button className="btn btn-primary" onClick={handleWeightSubmit} disabled={savingWeight}>
                  {savingWeight ? t('common.loading') : t('common.save')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Measurement Modal */}
      {showMeasurementModal && (
        <div className="modal-overlay" onClick={() => setShowMeasurementModal(false)}>
          <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{t('bodyTracking.addMeasurement')}</h2>
              <button className="modal-close" onClick={() => setShowMeasurementModal(false)}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="measurement-form-grid">
                {MEASUREMENT_TYPES.map(({ key, label, unit }) => (
                  <div key={key} className="form-group">
                    <label className="form-label">{label}</label>
                    <div className="input-with-unit">
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        className="form-input"
                        value={measurementInputs[key as keyof typeof measurementInputs]}
                        onChange={e => setMeasurementInputs(prev => ({ ...prev, [key]: e.target.value }))}
                        placeholder={unit}
                      />
                      <span className="unit">{unit}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="modal-actions">
                <button className="btn btn-secondary" onClick={() => { setMeasurementInputs({ chest_cm: '', waist_cm: '', hips_cm: '', left_arm_cm: '', right_arm_cm: '', left_thigh_cm: '', right_thigh_cm: '', left_calf_cm: '', right_calf_cm: '', neck_cm: '' }); setShowMeasurementModal(false); }}>
                  {t('common.cancel')}
                </button>
                <button className="btn btn-primary" onClick={handleMeasurementSubmit}>
                  {t('common.save')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Chart component for weight history

// Icon components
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

const TrendIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
    <polyline points="17 6 23 6 23 12"></polyline>
  </svg>
);

const ChestIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M12 3v18"></path>
    <path d="M5 12h14"></path>
    <path d="M5 6h14"></path>
    <path d="M5 18h14"></path>
  </svg>
);

const WaistIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M4 12c0-4.4 3.6-8 8-8s8 3.6 8 8"></path>
    <path d="M4 12c0 4.4 3.6 8 8 8s8-3.6 8-8"></path>
  </svg>
);

const HipsIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <ellipse cx="12" cy="14" rx="8" ry="6"></ellipse>
  </svg>
);

const ArmIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M12 5v14"></path>
    <path d="M8 9h8"></path>
    <path d="M8 15h8"></path>
  </svg>
);

const LegIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M12 5v14"></path>
    <path d="M8 18h8"></path>
  </svg>
);

const NeckIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M10 20v-8c0-2.2 1.8-4 4-4s4 1.8 4 4v8"></path>
  </svg>
);

export default BodyTrackingScreen;