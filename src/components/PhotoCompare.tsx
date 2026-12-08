// ============================================
// VOOR / NA — eerste en nieuwste foto van hetzelfde type naast elkaar
// (vervangt de oude vergelijking die zonder foto's leeg bleef)
// ============================================

import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useBodyStore } from '../stores/bodyStore';
import { useUnits } from '../lib/units';
import type { ProgressPhoto } from '../types';
import './PhotoCompare.css';

type T = ProgressPhoto['type'];
const TYPES: { key: T; label: string }[] = [
  { key: 'front', label: 'photosPanel.front' },
  { key: 'side_left', label: 'photosPanel.side' },
  { key: 'back', label: 'photosPanel.back' },
];

export const PhotoCompare: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { photos, fetchPhotos } = useBodyStore();
  const { showWeight, weightUnit } = useUnits();
  const [type, setType] = useState<T>('front');

  useEffect(() => { if (!photos.length) fetchPhotos(200); }, [photos.length, fetchPhotos]);

  const pair = useMemo(() => {
    const list = photos
      .filter((p) => (type === 'side_left' ? p.type === 'side_left' || p.type === 'side_right' : p.type === type))
      .sort((a, b) => (a.taken_at + a.created_at < b.taken_at + b.created_at ? -1 : 1));
    if (list.length < 2) return null;
    return { before: list[0], after: list[list.length - 1] };
  }, [photos, type]);

  const date = (p: ProgressPhoto) => new Date(p.taken_at).toLocaleDateString(i18n.language || 'nl', { day: 'numeric', month: 'short', year: 'numeric' });
  const days = pair ? Math.round((new Date(pair.after.taken_at).getTime() - new Date(pair.before.taken_at).getTime()) / 86400000) : 0;
  const diff = pair?.before.weight_kg && pair?.after.weight_kg ? Number(pair.after.weight_kg) - Number(pair.before.weight_kg) : null;

  return (
    <div className="photo-compare">
      <h3 className="pc-title">🔄 {t('photoCompare.title')}</h3>
      <div className="pc-types">
        {TYPES.map((x) => (
          <button key={x.key} className={type === x.key ? 'active' : ''} onClick={() => setType(x.key)}>{t(x.label)}</button>
        ))}
      </div>

      {pair ? (
        <>
          <div className="pc-grid">
            {[pair.before, pair.after].map((p, i) => (
              <figure key={p.id} className="pc-card">
                <span className="pc-badge">{i === 0 ? t('photoCompare.before') : t('photoCompare.after')}</span>
                {p.display_url ? <img src={p.display_url} alt="" /> : <div className="pc-missing">?</div>}
                <figcaption>
                  <strong>{date(p)}</strong>
                  {p.weight_kg ? <span>{showWeight(Number(p.weight_kg))} {weightUnit}</span> : null}
                </figcaption>
              </figure>
            ))}
          </div>
          <p className="pc-summary">
            {t('photoCompare.daysBetween', { days })}
            {diff !== null && ` · ${diff > 0 ? '+' : diff < 0 ? '−' : ''}${showWeight(Math.abs(diff))} ${weightUnit}`}
          </p>
        </>
      ) : (
        <p className="pc-empty">{t('photoCompare.needTwo')}</p>
      )}
    </div>
  );
};
