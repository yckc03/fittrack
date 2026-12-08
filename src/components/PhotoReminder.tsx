// ============================================
// FOTO-HERINNERING — legt uit waarvoor het dient en laat kiezen hoe vaak
// (vervangt de onduidelijke 'Check-in'-tab)
// ============================================

import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useBodyStore } from '../stores/bodyStore';
import './PhotoReminder.css';

export const PhotoReminder: React.FC = () => {
  const { t } = useTranslation();
  const { photos, checkinSettings, fetchCheckinSettings, updateCheckinSettings } = useBodyStore();
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => { fetchCheckinSettings(); }, [fetchCheckinSettings]);

  const enabled = checkinSettings?.enabled ?? true;
  const days = checkinSettings?.frequency_days ?? 30;
  const choice: 'off' | 14 | 30 = !enabled ? 'off' : days <= 14 ? 14 : 30;

  const choose = async (c: 'off' | 14 | 30) => {
    if (c === choice || saving) return;
    setSaving(true); setFailed(false);
    const ok = await updateCheckinSettings(c === 'off' ? { enabled: false } : { enabled: true, frequency_days: c });
    setFailed(!ok);
    setSaving(false);
  };

  const last = photos.map((p) => p.taken_at).sort().reverse()[0];
  const since = last ? Math.floor((Date.now() - new Date(last).getTime()) / 86400000) : null;
  const left = since === null ? 0 : Math.max(0, days - since);

  return (
    <div className="photo-reminder">
      <h3>{t('photoReminder.title')}</h3>
      <p className="pr-why">{t('photoReminder.why')}</p>
      <span className="pr-label">{t('photoReminder.every')}</span>
      <div className="pr-options" aria-busy={saving}>
        {([14, 30, 'off'] as const).map((c) => (
          <button key={String(c)} className={choice === c ? 'active' : ''} onClick={() => choose(c)} disabled={saving}>
            {c === 14 ? t('photoReminder.w2') : c === 30 ? t('photoReminder.m1') : t('photoReminder.off')}
          </button>
        ))}
      </div>
      {failed && <p className="pr-error">{t('photoReminder.saveFail')}</p>}
      {enabled && (
        <p className={`pr-status ${since !== null && left === 0 ? 'due' : ''}`}>
          {since === null ? t('photoReminder.none') : left === 0 ? t('photoReminder.due') : t('photoReminder.next', { days: left })}
        </p>
      )}
    </div>
  );
};
