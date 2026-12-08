// ============================================
// STAT CARD COMPONENT
// ============================================

import React from 'react';
import './StatCard.css';

interface StatCardProps {
  label: string;
  value: string | number;
  unit?: string;
  icon: React.ReactNode;
  trend?: number;
  trendLabel?: string;
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  unit,
  icon,
  trend,
  trendLabel,
  onClick,
}) => {
  const isPositive = trend !== undefined && trend > 0;
  const isNegative = trend !== undefined && trend < 0;

  return (
    <article className="stat-card" onClick={onClick} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined} onKeyDown={onClick ? (e) => e.key === 'Enter' && onClick() : undefined}>
      <div className="stat-icon">{icon}</div>
      <div className="stat-content">
        <div className="stat-value-wrapper">
          <span className="stat-value">{value}</span>
          {unit && <span className="stat-unit">{unit}</span>}
        </div>
        <span className="stat-label">{label}</span>
        {trend !== undefined && trendLabel && (
          <div className={`stat-trend ${isPositive ? 'positive' : isNegative ? 'negative' : 'neutral'}`}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {isPositive ? (
                <polyline points="18 15 12 9 6 15"></polyline>
              ) : isNegative ? (
                <polyline points="6 9 12 15 18 9"></polyline>
              ) : (
                <line x1="5" y1="12" x2="19" y2="12"></line>
              )}
            </svg>
            <span>{isPositive ? '+' : ''}{trend.toFixed(1)}%</span>
            <span className="trend-label">{trendLabel}</span>
          </div>
        )}
      </div>
    </article>
  );
};