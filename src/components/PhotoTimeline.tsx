// ============================================
// PHOTO TIMELINE COMPONENT
// Monthly progress photo comparison timeline
// ============================================

import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useBodyStore } from '../stores/bodyStore';
import './PhotoTimeline.css';

interface PhotoTimelineProps {
  monthsBack?: number;
  onPhotoSelect?: (photo: MonthlyPhotoComparison, type: string) => void;
}

interface MonthlyPhotoComparison {
  checkin_date: string;
  front_photo?: string;
  back_photo?: string;
  side_left_photo?: string;
  side_right_photo?: string;
  weight_kg?: number;
  body_fat_pct?: number;
  chest_cm?: number;
  waist_cm?: number;
  hips_cm?: number;
}

const PHOTO_TYPES = [
  { key: 'front_photo', label: 'bodyTracking.photoTypes.front', icon: '👤' },
  { key: 'side_left_photo', label: 'bodyTracking.photoTypes.sideLeft', icon: '👤' },
  { key: 'back_photo', label: 'bodyTracking.photoTypes.back', icon: '👤' },
  { key: 'side_right_photo', label: 'bodyTracking.photoTypes.sideRight', icon: '👤' },
] as const;

export const PhotoTimeline: React.FC<PhotoTimelineProps> = ({
  monthsBack = 12,
  onPhotoSelect,
}) => {
  const { t, i18n } = useTranslation();
  const { monthlyComparisons, fetchMonthlyComparisons } = useBodyStore();
  const [expandedMonth, setExpandedMonth] = useState<string | null>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<{ url: string; type: string; date: string } | null>(null);

  React.useEffect(() => {
    fetchMonthlyComparisons(monthsBack);
  }, [fetchMonthlyComparisons, monthsBack]);

  if (monthlyComparisons.length === 0) {
    return (
      <div className="photo-timeline empty">
        <div className="empty-state">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
            <circle cx="8.5" cy="8.5" r="1.5"></circle>
            <polyline points="21 15 16 10 5 21"></polyline>
          </svg>
          <h3>{t('bodyTracking.noProgressPhotos')}</h3>
          <p>{t('bodyTracking.startCheckinToSeePhotos')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="photo-timeline">
      <div className="timeline-header">
        <h2 className="timeline-title">{t('bodyTracking.progressTimeline')}</h2>
        <span className="timeline-count">{monthlyComparisons.length} {t('bodyTracking.monthlyCheckins')}</span>
      </div>

      <div className="timeline" role="list">
        {monthlyComparisons.map((comparison, index) => {
          const hasPhotos = PHOTO_TYPES.some(type => comparison[type.key]);
          const checkinDate = new Date(comparison.checkin_date);
          const monthKey = comparison.checkin_date;
          const monthName = checkinDate.toLocaleDateString(i18n.language || 'nl', { month: 'long', year: 'numeric' });
          const jan1 = new Date(checkinDate.getFullYear(), 0, 1);
          const weekNo = Math.ceil(((checkinDate.getTime() - jan1.getTime()) / 86400000 + jan1.getDay() + 1) / 7);

          return (
            <article
              key={monthKey}
              className={`timeline-month ${expandedMonth === monthKey ? 'expanded' : ''} ${!hasPhotos ? 'no-photos' : ''}`}
              role="listitem"
            >
              <button
                className="month-header"
                onClick={() => setExpandedMonth(expandedMonth === monthKey ? null : monthKey)}
                aria-expanded={expandedMonth === monthKey}
              >
                <div className="month-info">
                  <span className="month-number">{index + 1}</span>
                  <div className="month-details">
                    <span className="month-name">
                      {monthName}
                    </span>
                    <span className="month-week">{t('bodyTracking.weekLabel', { week: weekNo })}</span>
                    <div className="month-stats">
                      {comparison.weight_kg && (
                        <span className="stat">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                            <polyline points="17 8 12 3 7 8"></polyline>
                            <line x1="12" y1="3" x2="12" y2="15"></line>
                          </svg>
                          {comparison.weight_kg.toFixed(1)} kg
                        </span>
                      )}
                      {comparison.body_fat_pct && (
                        <span className="stat">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <circle cx="12" cy="12" r="10"></circle>
                            <path d="M12 6v6l4 2"></path>
                          </svg>
                          {comparison.body_fat_pct.toFixed(1)}%
                        </span>
                      )}
                      {comparison.waist_cm && (
                        <span className="stat">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M5 12h14"></path>
                            <path d="M12 5v14"></path>
                          </svg>
                          {comparison.waist_cm.toFixed(1)} cm
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="month-actions">
                  {hasPhotos && (
                    <span className="photo-count">
                      {PHOTO_TYPES.filter(t => comparison[t.key]).length} {t('bodyTracking.photos')}
                    </span>
                  )}
                  <svg
                    className={`chevron ${expandedMonth === monthKey ? 'rotated' : ''}`}
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </div>
              </button>

              {expandedMonth === monthKey && hasPhotos && (
                <div className="month-photos">
                  <div className="photos-grid">
                    {PHOTO_TYPES.map((photoType) => {
                      const photoUrl = comparison[photoType.key];
                      if (!photoUrl) return null;

                      return (
                        <div
                          key={photoType.key}
                          className="photo-tile"
                          onClick={() => {
                            setSelectedPhoto({ url: photoUrl, type: photoType.key, date: comparison.checkin_date });
                            onPhotoSelect?.(comparison, photoType.key);
                          }}
                        >
                          <img
                            src={photoUrl}
                            alt={t(photoType.label)}
                            loading="lazy"
                            className="photo-image"
                          />
                          <div className="photo-overlay">
                            <span className="photo-type">{t(photoType.label)}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {(comparison.chest_cm || comparison.waist_cm || comparison.hips_cm) && (
                    <div className="measurements-row">
                      <h4>{t('bodyTracking.measurements')}</h4>
                      <div className="measurements-grid">
                        {comparison.chest_cm && (
                          <div className="measurement-item">
                            <span className="label">{t('bodyTracking.chest')}</span>
                            <span className="value">{comparison.chest_cm.toFixed(1)} cm</span>
                          </div>
                        )}
                        {comparison.waist_cm && (
                          <div className="measurement-item">
                            <span className="label">{t('bodyTracking.waist')}</span>
                            <span className="value">{comparison.waist_cm.toFixed(1)} cm</span>
                          </div>
                        )}
                        {comparison.hips_cm && (
                          <div className="measurement-item">
                            <span className="label">{t('bodyTracking.hips')}</span>
                            <span className="value">{comparison.hips_cm.toFixed(1)} cm</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Fullscreen photo viewer */}
      {selectedPhoto && (
        <div className="photo-viewer-overlay" onClick={() => setSelectedPhoto(null)} role="dialog" aria-modal="true">
          <div className="photo-viewer" onClick={e => e.stopPropagation()}>
            <button className="close-btn" onClick={() => setSelectedPhoto(null)} aria-label={t('common.close')}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
            <img src={selectedPhoto.url} alt={t(selectedPhoto.type.replace('_photo', ''))} className="viewer-image" />
            <div className="viewer-info">
              <span className="viewer-type">{t(selectedPhoto.type.replace('_photo', ''))}</span>
              <span className="viewer-date">
                {new Date(selectedPhoto.date).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' })}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};