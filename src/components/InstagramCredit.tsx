// ============================================
// INSTAGRAM CREDIT (@yckc03)
// Kleine "gemaakt door"-kaart met profielfoto en link naar Instagram.
// Profielfoto: zet je foto als public/yckc03.jpg (vierkant, bv. 300x300).
// Zolang die foto er niet is, toont de kaart een Instagram-icoon.
// ============================================

import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import './InstagramCredit.css';

const INSTAGRAM_HANDLE = 'yckc03';
const INSTAGRAM_URL = `https://www.instagram.com/${INSTAGRAM_HANDLE}/`;
const PROFILE_PHOTO = import.meta.env.BASE_URL + 'yckc03.jpg';

export const InstagramCredit: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { t } = useTranslation();
  const [photoFailed, setPhotoFailed] = useState(false);

  return (
    <a
      className={`instagram-credit${compact ? ' compact' : ''}`}
      href={INSTAGRAM_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${t('common.madeBy')} @${INSTAGRAM_HANDLE} (Instagram)`}
    >
      <span className="instagram-credit-avatar">
        {!photoFailed ? (
          <img src={PROFILE_PHOTO} alt="" onError={() => setPhotoFailed(true)} />
        ) : (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="5"></rect>
            <circle cx="12" cy="12" r="4"></circle>
            <circle cx="17.5" cy="6.5" r="1" fill="white"></circle>
          </svg>
        )}
      </span>
      <span className="instagram-credit-text">
        <span className="instagram-credit-label">{t('common.madeBy')}</span>
        <span className="instagram-credit-handle">@{INSTAGRAM_HANDLE}</span>
      </span>
      <span className="instagram-credit-follow">{t('common.followOnInstagram')}</span>
    </a>
  );
};

export default InstagramCredit;
