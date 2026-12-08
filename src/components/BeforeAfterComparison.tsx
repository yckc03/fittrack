// ============================================
// BEFORE/AFTER COMPARISON COMPONENT
// Interactive slider for comparing progress photos
// ============================================

import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import './BeforeAfterComparison.css';

interface BeforeAfterComparisonProps {
  beforeImage: string;
  afterImage: string;
  beforeLabel?: string;
  afterLabel?: string;
  beforeDate?: string;
  afterDate?: string;
  beforeWeight?: number;
  afterWeight?: number;
  orientation?: 'horizontal' | 'vertical';
}

export const BeforeAfterComparison: React.FC<BeforeAfterComparisonProps> = ({
  beforeImage,
  afterImage,
  beforeLabel = 'Voor',
  afterLabel = 'Na',
  beforeDate,
  afterDate,
  beforeWeight,
  afterWeight,
  orientation = 'horizontal',
}) => {
  const { t } = useTranslation();
  const [sliderPosition, setSliderPosition] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    setIsDragging(true);
    e.preventDefault();
  };

  const handleMouseMove = (e: MouseEvent | TouchEvent) => {
    if (!isDragging || !containerRef.current) return;

    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const rect = containerRef.current.getBoundingClientRect();
    const position = ((clientX - rect.left) / rect.width) * 100;
    setSliderPosition(Math.max(0, Math.min(100, position)));
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      window.addEventListener('touchmove', handleMouseMove, { passive: false });
      window.addEventListener('touchend', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleMouseMove);
      window.removeEventListener('touchend', handleMouseUp);
    };
  }, [isDragging]);

  const weightChange = beforeWeight && afterWeight
    ? afterWeight - beforeWeight
    : null;

  return (
    <div className="before-after-comparison" ref={containerRef}>
      <div className="comparison-header">
        <div className="comparison-labels">
          <div className="label-before">
            <span className="label-text">{beforeLabel}</span>
            {beforeDate && <span className="label-date">{beforeDate}</span>}
            {beforeWeight && <span className="label-weight">{beforeWeight.toFixed(1)} kg</span>}
          </div>
          <div className="label-after">
            <span className="label-text">{afterLabel}</span>
            {afterDate && <span className="label-date">{afterDate}</span>}
            {afterWeight && <span className="label-weight">{afterWeight.toFixed(1)} kg</span>}
          </div>
        </div>
        {weightChange !== null && (
          <div className="weight-change" data-positive={weightChange > 0}>
            {weightChange > 0 ? '+' : ''}{weightChange.toFixed(1)} kg
          </div>
        )}
      </div>

      <div className="comparison-container">
        {/* Before image (full) */}
        <div className="image-layer before-layer">
          <img src={beforeImage} alt={beforeLabel} className="comparison-image" />
        </div>

        {/* After image (clipped) */}
        <div
          className="image-layer after-layer"
          style={{
            clipPath: orientation === 'horizontal'
              ? `inset(0 ${100 - sliderPosition}% 0 0)`
              : `inset(0 0 ${100 - sliderPosition}% 0)`,
          }}
        >
          <img src={afterImage} alt={afterLabel} className="comparison-image" />
        </div>

        {/* Slider handle */}
        <div
          className={`slider-handle ${orientation}`}
          style={{
            left: orientation === 'horizontal' ? `${sliderPosition}%` : '50%',
            top: orientation === 'vertical' ? `${sliderPosition}%` : '50%',
          }}
          onMouseDown={handleMouseDown}
          onTouchStart={handleMouseDown}
          role="slider"
          aria-label={t('bodyTracking.comparePhotos')}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(sliderPosition)}
          tabIndex={0}
          onKeyDown={(e) => {
            const step = 5;
            if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
              setSliderPosition(p => Math.max(0, p - step));
            } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
              setSliderPosition(p => Math.min(100, p + step));
            } else if (e.key === 'Home') {
              setSliderPosition(0);
            } else if (e.key === 'End') {
              setSliderPosition(100);
            }
          }}
        >
          <div className="slider-circle">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {orientation === 'horizontal' ? (
                <>
                  <line x1="9" y1="18" x2="9" y2="6"></line>
                  <line x1="15" y1="18" x2="15" y2="6"></line>
                </>
              ) : (
                <>
                  <line x1="6" y1="9" x2="18" y2="9"></line>
                  <line x1="6" y1="15" x2="18" y2="15"></line>
                </>
              )}
            </svg>
          </div>
        </div>

        {/* Divider line */}
        <div
          className={`divider-line ${orientation}`}
          style={{
            left: orientation === 'horizontal' ? `${sliderPosition}%` : '50%',
            top: orientation === 'vertical' ? `${sliderPosition}%` : '50%',
          }}
        />
      </div>

      <div className="comparison-controls">
        <button
          className="control-btn"
          onClick={() => setSliderPosition(0)}
          aria-label={t('bodyTracking.showBefore')}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
          <span>{t('bodyTracking.showBefore')}</span>
        </button>

        <div className="slider-track" role="slider" aria-label={t('bodyTracking.comparisonSlider')}>
          <div
            className="slider-fill"
            style={{ width: `${sliderPosition}%` }}
          />
          <div
            className="slider-thumb"
            style={{ left: `${sliderPosition}%` }}
          />
        </div>

        <button
          className="control-btn"
          onClick={() => setSliderPosition(100)}
          aria-label={t('bodyTracking.showAfter')}
        >
          <span>{t('bodyTracking.showAfter')}</span>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="9 18 15 12 9 6"></polyline>
          </svg>
        </button>
      </div>

      <div className="comparison-legend">
        <div className="legend-item before">
          <span className="legend-color"></span>
          <span>{t('bodyTracking.before')} ({beforeLabel})</span>
        </div>
        <div className="legend-item after">
          <span className="legend-color"></span>
          <span>{t('bodyTracking.after')} ({afterLabel})</span>
        </div>
      </div>
    </div>
  );
};