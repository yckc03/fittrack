// ============================================
// LAYOUT COMPONENT
// ============================================

import React, { useState, useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useWorkoutStore } from '../stores/workoutStore';
import { useTranslation } from 'react-i18next';
import { BottomNav } from './BottomNav';
import './Layout.css';

export const Layout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isTracking, workout, elapsedSeconds } = useWorkoutStore();
  const [showBottomNav, setShowBottomNav] = useState(true);
  const { t } = useTranslation();

  // Hide bottom nav on certain screens
  useEffect(() => {
    const hiddenPaths = ['/workout/active', '/onboarding'];
    setShowBottomNav(!hiddenPaths.some((path) => location.pathname.startsWith(path)));
  }, [location.pathname]);

  // Handle active workout banner click
  const handleBannerClick = () => {
    if (isTracking && workout) {
      navigate('/workout/active');
    }
  };

  return (
    <div className="app-layout">
      {/* Main content */}
      <main className="app-main" style={{ paddingBottom: showBottomNav ? 'calc(var(--bottom-nav-height) + env(safe-area-inset-bottom))' : 'env(safe-area-inset-bottom)' }}>
        <Outlet />
      </main>

      {/* Active workout banner */}
      {isTracking && workout && showBottomNav && (
        <ActiveWorkoutBanner
          workout={workout}
          elapsedSeconds={elapsedSeconds}
          onClick={handleBannerClick}
          t={t}
        />
      )}

      {/* Bottom navigation */}
      {showBottomNav && <BottomNav />}
    </div>
  );
};

// Active workout banner component
const ActiveWorkoutBanner: React.FC<{ workout: any; elapsedSeconds: number; onClick: () => void; t: any }> = ({ workout, elapsedSeconds, onClick, t }) => {
  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="active-workout-banner" onClick={onClick} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onClick()}>
      <div className="banner-content">
        <div className="banner-icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="17 8 12 3 7 8"></polyline>
            <line x1="12" y1="3" x2="12" y2="15"></line>
          </svg>
        </div>
        <div className="banner-info">
          <span className="banner-label">{t('workout.workoutInProgress')}</span>
          <span className="banner-name">{workout.name}</span>
        </div>
        <span className="banner-timer">{formatTime(elapsedSeconds)}</span>
        <svg className="banner-arrow" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="9 18 15 12 9 6"></polyline>
        </svg>
      </div>
    </div>
  );
};