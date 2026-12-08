// ============================================
// BADGES SCREEN
// ============================================

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useProgressStore } from '../stores/progressStore';
import { StatCard } from '../components/StatCard';
import './BadgesScreen.css';

const BADGE_CATEGORIES = [
  { id: 'all', label: 'badges.all' },
  { id: 'strength', label: 'badges.category.strength' },
  { id: 'consistency', label: 'badges.category.consistency' },
  { id: 'volume', label: 'badges.category.volume' },
  { id: 'milestone', label: 'badges.category.milestone' },
  { id: 'special', label: 'badges.category.special' },
];

const RARITY_COLORS = {
  common: '#94a3b8',
  uncommon: '#10b981',
  rare: '#3b82f6',
  epic: '#8b5cf6',
  legendary: '#f59e0b',
};

const TrophyIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v3"></path>
    <path d="M21 8l-3 3h-12l-3-3"></path>
    <path d="M17 8v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V8"></path>
    <path d="M12 18v4"></path>
    <path d="M8 18v4"></path>
    <path d="M16 18v4"></path>
  </svg>
);

const FilterIcon: React.FC = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>
  </svg>
);

export const BadgesScreen: React.FC = () => {
  const { t } = useTranslation();
  const { badges, fetchBadges } = useProgressStore();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedBadge, setSelectedBadge] = useState<any>(null);

  useEffect(() => {
    fetchBadges();
  }, [fetchBadges]);

  const filteredBadges = badges.filter(badge =>
    selectedCategory === 'all' || badge.category === selectedCategory
  );

  return (
    <div className="badges-screen screen">
      {/* Header */}
      <header className="screen-header">
        <div>
          <h1 className="screen-title">{t('badges.title')}</h1>
          <p className="screen-subtitle">{t('badges.subtitle')}</p>
        </div>
      </header>

      {/* Stats */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="stats-grid">
          <StatCard
            label={t('badges.total')}
            value={badges.length}
            icon={<TrophyIcon />}
          />
          <StatCard
            label={t('badges.filtered')}
            value={filteredBadges.length}
            icon={<FilterIcon />}
          />
        </div>
      </section>

      {/* Category Filter */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="category-filter">
          {BADGE_CATEGORIES.map(cat => (
            <button
              key={cat.id}
              className={`category-btn ${selectedCategory === cat.id ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat.id)}
            >
              {t(cat.label)}
            </button>
          ))}
        </div>
      </section>

      {/* Badges Grid */}
      <section className="section">
        <div className="badges-grid">
          {filteredBadges.map(badge => (
            <div key={badge.id} className={`badge-card ${badge.rarity}`} onClick={() => setSelectedBadge(badge)}>
              <div className="badge-icon" style={{ background: RARITY_COLORS[badge.rarity as keyof typeof RARITY_COLORS] }}>
                {badge.icon}
              </div>
              <div className="badge-info">
                <h3 className="badge-name">{t(`badges.${badge.id}`)}</h3>
                <span className="badge-rarity">{t(`badges.rarity.${badge.rarity}`)}</span>
              </div>
              <div className="badge-category">
                {t(`badges.category.${badge.category}`)}
              </div>
            </div>
          ))}
        </div>

        {filteredBadges.length === 0 && (
          <div className="empty-state">
            <p>{t('badges.noBadgesInCategory')}</p>
          </div>
        )}
      </section>

      {/* Badge Detail Modal */}
      {selectedBadge && (
        <div className="modal-overlay" onClick={() => setSelectedBadge(null)}>
          <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{t(`badges.${selectedBadge.id}`)}</h2>
              <button className="modal-close" onClick={() => setSelectedBadge(null)}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <div className="badge-detail">
                <div className="badge-icon-large" style={{ background: RARITY_COLORS[selectedBadge.rarity as keyof typeof RARITY_COLORS] }}>
                  {selectedBadge.icon}
                </div>
                <div className="badge-meta">
                  <span className="badge-rarity">{t(`badges.rarity.${selectedBadge.rarity}`)}</span>
                  <span className="badge-category">{t(`badges.category.${selectedBadge.category}`)}</span>
                </div>
                <p className="badge-description">{t(`badges.desc.${selectedBadge.id}`)}</p>
                {selectedBadge.requirement && (
                  <div className="badge-requirement">
                    <strong>{t('badges.requirement')}:</strong>
                    <span>{t(`badges.req.${selectedBadge.requirement}`)}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BadgesScreen;