// ============================================
// VOORTGANGSFOTO'S — uploaden en bekijken
// Foto's staan in een PRIVÉ opslagmap: alleen jij kan ze zien
// (we tonen ze via tijdelijke, ondertekende links).
// ============================================

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useBodyStore } from '../stores/bodyStore';
import type { ProgressPhoto } from '../types';
import './ProgressPhotos.css';

type PhotoType = ProgressPhoto['type'];
const TYPES: { key: PhotoType; label: string }[] = [
  { key: 'front', label: 'photosPanel.front' },
  { key: 'side_left', label: 'photosPanel.side' },
  { key: 'back', label: 'photosPanel.back' },
];

export const ProgressPhotos: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { photos, fetchPhotos, uploadPhoto, deletePhoto } = useBodyStore();
  const [type, setType] = useState<PhotoType>('front');
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [viewing, setViewing] = useState<ProgressPhoto | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { fetchPhotos(200); }, [fetchPhotos]);

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setMessage(null);
    try {
      await uploadPhoto(file, type);
      setMessage({ ok: true, text: t('photosPanel.uploaded') });
    } catch (err) {
      console.error('Foto uploaden mislukt:', err);
      setMessage({ ok: false, text: t('photosPanel.uploadFailed') });
    } finally {
      setUploading(false);
    }
  };

  // Groeperen per maand (nieuwste eerst)
  const groups = useMemo(() => {
    const map = new Map<string, ProgressPhoto[]>();
    for (const p of photos) {
      const key = (p.taken_at || p.created_at || '').slice(0, 7);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(p);
    }
    return [...map.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [photos]);

  const monthLabel = (key: string) => {
    const [y, m] = key.split('-').map(Number);
    if (!y || !m) return key;
    return new Date(y, m - 1, 1).toLocaleDateString(i18n.language || 'nl', { month: 'long', year: 'numeric' });
  };

  const typeLabel = (k: PhotoType) => t(TYPES.find((x) => x.key === k)?.label || 'photosPanel.side');

  return (
    <div className="progress-photos">
      <div className="pp-add">
        <p className="pp-add-title">📸 {t('photosPanel.addTitle')}</p>
        <div className="pp-types">
          {TYPES.map((x) => (
            <button key={x.key} className={`pp-type ${type === x.key ? 'active' : ''}`} onClick={() => setType(x.key)}>
              {t(x.label)}
            </button>
          ))}
        </div>
        <button className="btn btn-primary btn-full" disabled={uploading} onClick={() => fileRef.current?.click()}>
          {uploading ? t('common.loading') : t('photosPanel.choose')}
        </button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
        <p className="pp-private">🔒 {t('photosPanel.private')}</p>
        {message && <p className={`pp-msg ${message.ok ? 'ok' : 'error'}`}>{message.text}</p>}
      </div>

      {photos.length === 0 ? (
        <p className="pp-empty">{t('photosPanel.empty')}</p>
      ) : (
        groups.map(([key, list]) => (
          <div key={key} className="pp-month">
            <h3 className="pp-month-title">{monthLabel(key)}</h3>
            <div className="pp-grid">
              {list.map((p) => (
                <button key={p.id} className="pp-thumb" onClick={() => setViewing(p)}>
                  {p.display_url ? <img src={p.display_url} alt={typeLabel(p.type)} loading="lazy" /> : <span className="pp-missing">?</span>}
                  <span className="pp-thumb-label">{typeLabel(p.type)}{p.weight_kg ? ` · ${Number(p.weight_kg).toFixed(1)} kg` : ''}</span>
                </button>
              ))}
            </div>
          </div>
        ))
      )}

      {viewing && (
        <div className="pp-viewer" onClick={() => setViewing(null)}>
          <div className="pp-viewer-card" onClick={(e) => e.stopPropagation()}>
            {viewing.display_url && <img src={viewing.display_url} alt={typeLabel(viewing.type)} />}
            <p className="pp-viewer-meta">
              {typeLabel(viewing.type)} · {new Date(viewing.taken_at).toLocaleDateString(i18n.language || 'nl')}
              {viewing.weight_kg ? ` · ${Number(viewing.weight_kg).toFixed(1)} kg` : ''}
            </p>
            <div className="pp-viewer-actions">
              <button
                className="btn btn-secondary"
                onClick={async () => {
                  if (window.confirm(t('photosPanel.deleteConfirm'))) {
                    await deletePhoto(viewing.id);
                    setViewing(null);
                  }
                }}
              >
                {t('common.delete')}
              </button>
              <button className="btn btn-primary" onClick={() => setViewing(null)}>{t('common.close')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
