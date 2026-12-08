// ============================================
// MUSCLE MAP SCREEN
// ============================================

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useProgressStore, getMuscleGroupDistribution } from '../stores/progressStore';
import { useWorkoutStore } from '../stores/workoutStore';
import { MuscleHeatmap, MuscleDonut, MuscleVolumeWarning } from '../components/charts/StrengthWidgets';
import './MuscleMapScreen.css';

const MUSCLE_GROUPS = [
  { id: 'chest', label: 'muscles.chest', x: 50, y: 22, width: 40, height: 18 },
  { id: 'back', label: 'muscles.back', x: 50, y: 22, width: 40, height: 18 },
  { id: 'shoulders', label: 'muscles.shoulders', x: 12, y: 20, width: 76, height: 12 },
  { id: 'biceps', label: 'muscles.biceps', x: 5, y: 32, width: 20, height: 16 },
  { id: 'triceps', label: 'muscles.triceps', x: 75, y: 32, width: 20, height: 16 },
  { id: 'forearms', label: 'muscles.forearms', x: 5, y: 48, width: 20, height: 14 },
  { id: 'abs', label: 'muscles.abs', x: 38, y: 40, width: 24, height: 18 },
  { id: 'quadriceps', label: 'muscles.quadriceps', x: 30, y: 58, width: 20, height: 22 },
  { id: 'hamstrings', label: 'muscles.hamstrings', x: 50, y: 58, width: 20, height: 22 },
  { id: 'calves', label: 'muscles.calves', x: 35, y: 80, width: 15, height: 16 },
  { id: 'glutes', label: 'muscles.glutes', x: 35, y: 52, width: 30, height: 12 },
];

export const MuscleMapScreen: React.FC = () => {
  const { t } = useTranslation();
  const { muscleFrequency, fetchMuscleFrequency, fetchWeeklyStats } = useProgressStore();
  const { history, fetchHistory } = useWorkoutStore();
  const [selectedMuscle, setSelectedMuscle] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'frequency' | 'volume'>('frequency');

  useEffect(() => {
    fetchMuscleFrequency();
    fetchWeeklyStats(4);
    fetchHistory();
  }, [fetchMuscleFrequency, fetchWeeklyStats, fetchHistory]);

  // Use the store's computed getter for muscle group distribution
  const distribution = getMuscleGroupDistribution(4);
  const maxFrequency = Math.max(...Object.values(muscleFrequency), 1);
  const maxVolume = Math.max(...distribution.map((d: { volume_kg: number }) => d.volume_kg), 1);

  const getIntensity = (muscleId: string) => {
    if (viewMode === 'frequency') {
      const freq = muscleFrequency[muscleId] || 0;
      return Math.min(100, (freq / maxFrequency) * 100);
    } else {
      const volume = distribution.find((d: { muscle_group: string; volume_kg: number }) => d.muscle_group === muscleId)?.volume_kg || 0;
      return Math.min(100, (volume / maxVolume) * 100);
    }
  };

  const getColor = (intensity: number) => {
    if (intensity < 20) return 'var(--color-primary-light)';
    if (intensity < 40) return 'var(--color-primary)';
    if (intensity < 60) return '#f59e0b';
    if (intensity < 80) return '#ef4444';
    return '#dc2626';
  };

  return (
    <div className="muscle-map-screen screen">
      {/* Header */}
      <header className="screen-header">
        <div>
          <h1 className="screen-title">{t('muscleMap.title')}</h1>
          <p className="screen-subtitle">{t('muscleMap.subtitle')}</p>
        </div>
      </header>

      <MuscleVolumeWarning history={history} />

      {/* Deze week per spiergroep (uit je trainingen) */}
      <section className="section">
        <h2 className="section-title">{t('charts.muscleShare')}</h2>
        <MuscleDonut history={history} days={7} />
      </section>

      <section className="section">
        <h2 className="section-title">{t('muscleMap.workoutsThisWeek')}</h2>
        <MuscleHeatmap history={history} days={7} />
      </section>

      {/* View Mode Toggle */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="view-toggle">
          <button
            className={`view-btn ${viewMode === 'frequency' ? 'active' : ''}`}
            onClick={() => setViewMode('frequency')}
          >
            {t('muscleMap.frequency')}
          </button>
          <button
            className={`view-btn ${viewMode === 'volume' ? 'active' : ''}`}
            onClick={() => setViewMode('volume')}
          >
            {t('muscleMap.volume')}
          </button>
        </div>
      </section>

      {/* Muscle Map */}
      <section className="section">
        <div className="muscle-map-container">
          <svg className="muscle-map-svg" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">
            {/* Front/Back toggle would go here */}
            {MUSCLE_GROUPS.map(muscle => (
              <g key={muscle.id}>
                <rect
                  x={muscle.x}
                  y={muscle.y}
                  width={muscle.width}
                  height={muscle.height}
                  rx={4}
                  ry={4}
                  className={`muscle-area ${selectedMuscle === muscle.id ? 'selected' : ''}`}
                  style={{
                    fill: getColor(getIntensity(muscle.id)),
                    opacity: 0.7,
                  }}
                  onClick={() => setSelectedMuscle(selectedMuscle === muscle.id ? null : muscle.id)}
                  onMouseEnter={() => setSelectedMuscle(muscle.id)}
                  onMouseLeave={() => setSelectedMuscle(null)}
                />
                <text
                  x={muscle.x + muscle.width / 2}
                  y={muscle.y + muscle.height / 2}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize="3"
                  fontWeight="bold"
                  fill="var(--color-text-primary)"
                  pointerEvents="none"
                >
                  {t(muscle.label).substring(0, 3).toUpperCase()}
                </text>
              </g>
            ))}
          </svg>

          {/* Legend */}
          <div className="intensity-legend">
            <span>{t('muscleMap.low')}</span>
            <div className="legend-gradient">
              <div className="legend-stop" style={{ background: 'var(--color-primary-light)' }}></div>
              <div className="legend-stop" style={{ background: 'var(--color-primary)' }}></div>
              <div className="legend-stop" style={{ background: '#f59e0b' }}></div>
              <div className="legend-stop" style={{ background: '#ef4444' }}></div>
              <div className="legend-stop" style={{ background: '#dc2626' }}></div>
            </div>
            <span>{t('muscleMap.high')}</span>
          </div>
        </div>
      </section>

      {/* Selected Muscle Details */}
      {selectedMuscle && (
        <section className="section">
          <h2 className="section-title">{t(`muscles.${selectedMuscle}`)}</h2>
          <div className="muscle-details">
            <div className="detail-stat">
              <span className="detail-value">{muscleFrequency[selectedMuscle] || 0}</span>
              <span className="detail-label">{t('muscleMap.workoutsThisWeek')}</span>
            </div>
            <div className="detail-stat">
              <span className="detail-value">
                {distribution.find((d: { muscle_group: string; volume_kg: number }) => d.muscle_group === selectedMuscle)?.volume_kg?.toFixed(0) || 0}
              </span>
              <span className="detail-label">{t('common.volume')} (kg)</span>
            </div>
            <div className="detail-stat">
              <span className="detail-value">
                {distribution.find((d: { muscle_group: string; sets: number }) => d.muscle_group === selectedMuscle)?.sets || 0}
              </span>
              <span className="detail-label">{t('common.sets')}</span>
            </div>
          </div>
        </section>
      )}

      {/* All Muscles List */}
      <section className="section">
        <h2 className="section-title">{t('muscleMap.allMuscles')}</h2>
        <div className="muscle-list">
          {MUSCLE_GROUPS.map(muscle => {
            const dist = distribution.find((d: { muscle_group: string }) => d.muscle_group === muscle.id);
            return (
              <div key={muscle.id} className={`muscle-list-item ${selectedMuscle === muscle.id ? 'selected' : ''}`} onClick={() => setSelectedMuscle(selectedMuscle === muscle.id ? null : muscle.id)}>
                <div className="muscle-color" style={{ background: getColor(getIntensity(muscle.id)) }}></div>
                <div className="muscle-info">
                  <span className="muscle-name">{t(muscle.label)}</span>
                  <div className="muscle-stats">
                    <span>{muscleFrequency[muscle.id] || 0} {t('muscleMap.workouts')}</span>
                    <span>{dist?.volume_kg?.toFixed(0) || 0} kg</span>
                  </div>
                </div>
                <div className="muscle-intensity-bar">
                  <div className="intensity-fill" style={{ width: `${getIntensity(muscle.id)}%`, background: getColor(getIntensity(muscle.id)) }}></div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

export default MuscleMapScreen;