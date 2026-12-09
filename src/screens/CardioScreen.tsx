// ============================================
// CARDIO — kies toestel, stel snelheid/helling/... in, druk Start.
// De teller loopt door als je naar Spotify gaat of het scherm uitzet
// (gebaseerd op tijdstempels in localStorage). Verbranding wordt live geschat.
// ============================================

import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useBodyStore } from '../stores/bodyStore';
import { useCardioStore } from '../stores/cardioStore';
import { useUnits, parseWeightToKg, parseDecimalInput } from '../lib/units';
import { ACTIVITIES, DEFAULTS, LIMITS, kcalPerMin, kmPerMin, mets, type CardioActivity, type CardioSettings } from '../lib/cardio';
import './CardioScreen.css';

const LIVE_KEY = 'fittrack_cardio_live_v1';

interface Live {
  activity: CardioActivity;
  settings: CardioSettings;
  kg: number;
  startedAt: string;
  runningSince: number | null; // ms; null = gepauzeerd
  sec: number; kcal: number; km: number; // opgeteld t/m runningSince
}

const loadLive = (): Live | null => {
  try { const r = localStorage.getItem(LIVE_KEY); return r ? (JSON.parse(r) as Live) : null; } catch { return null; }
};
const saveLive = (l: Live | null) => {
  try { if (l) localStorage.setItem(LIVE_KEY, JSON.stringify(l)); else localStorage.removeItem(LIVE_KEY); } catch { /* geen opslag */ }
};
/** Lopend stuk afsluiten en optellen (bij pauze of andere instellingen) */
const settle = (l: Live, now = Date.now()): Live => {
  if (l.runningSince === null) return l;
  const dt = Math.max(0, (now - l.runningSince) / 1000);
  return {
    ...l,
    sec: l.sec + dt,
    kcal: l.kcal + (kcalPerMin(l.activity, l.settings, l.kg) * dt) / 60,
    km: l.km + (kmPerMin(l.activity, l.settings) * dt) / 60,
    runningSince: now,
  };
};

const clock = (s: number) => {
  const t = Math.floor(s), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), sec = t % 60;
  return (h ? `${h}:${String(m).padStart(2, '0')}` : String(m)) + ':' + String(sec).padStart(2, '0');
};

// ---------- instellingen per toestel ----------
const Stepper: React.FC<{ label: string; value: number; unit: string; step: number; range: readonly [number, number]; decimals?: number; onChange: (v: number) => void }> =
  ({ label, value, unit, step, range, decimals = 0, onChange }) => {
    const { i18n } = useTranslation();
    const set = (v: number) => onChange(Math.round(Math.min(range[1], Math.max(range[0], v)) * 10) / 10);
    return (
      <div className="cs-stepper">
        <span className="cs-stepper-label">{label}</span>
        <div className="cs-stepper-row">
          <button type="button" onClick={() => set(value - step)} disabled={value <= range[0]} aria-label="−">−</button>
          <strong>{value.toLocaleString(i18n.language || 'nl', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}<small> {unit}</small></strong>
          <button type="button" onClick={() => set(value + step)} disabled={value >= range[1]} aria-label="+">+</button>
        </div>
      </div>
    );
  };

const Choice = <T extends string>({ options, value, onChange }: { options: { v: T; label: string }[]; value: T; onChange: (v: T) => void }) => (
  <div className="cs-choice">
    {options.map((o) => (
      <button type="button" key={o.v} className={o.v === value ? 'active' : ''} onClick={() => onChange(o.v)}>{o.label}</button>
    ))}
  </div>
);

const SettingsPanel: React.FC<{ activity: CardioActivity; s: CardioSettings; onChange: (s: CardioSettings) => void }> = ({ activity, s, onChange }) => {
  const { t } = useTranslation();
  const up = (p: Partial<CardioSettings>) => onChange({ ...s, ...p });
  // Snelheid: vanaf 8 km/u standaard 'hardlopen', maar zelf te kiezen
  const setSpeed = (v: number) => up({ speed: v, mode: v >= 8 ? 'run' : v < 6.5 ? 'walk' : s.mode });
  switch (activity) {
    case 'treadmill':
    case 'outdoor':
      return (
        <div className="cs-settings">
          <Stepper label={t('cardio.speed')} value={s.speed ?? 5} unit={t('cardio.kmh')} step={0.5} range={LIMITS.speed} decimals={1} onChange={setSpeed} />
          {activity === 'treadmill' && (
            <Stepper label={t('cardio.incline')} value={s.incline ?? 0} unit="%" step={0.5} range={LIMITS.incline} decimals={1} onChange={(v) => up({ incline: v })} />
          )}
          <Choice options={[{ v: 'walk', label: t('cardio.walk') }, { v: 'run', label: t('cardio.run') }]} value={s.mode ?? 'walk'} onChange={(v) => up({ mode: v })} />
        </div>
      );
    case 'bike':
      return (
        <div className="cs-settings">
          <Stepper label={t('cardio.watts')} value={s.watts ?? 100} unit="W" step={10} range={LIMITS.watts} onChange={(v) => up({ watts: v })} />
          <p className="cs-hint">{t('cardio.wattsHint')}</p>
        </div>
      );
    case 'elliptical':
      return (
        <div className="cs-settings">
          <span className="cs-stepper-label">{t('cardio.effort')}</span>
          <Choice options={[{ v: 'moderate', label: t('cardio.moderate') }, { v: 'vigorous', label: t('cardio.vigorous') }]} value={s.effort ?? 'moderate'} onChange={(v) => up({ effort: v })} />
          <p className="cs-hint">{t('cardio.effortHint')}</p>
        </div>
      );
    case 'rower':
      return (
        <div className="cs-settings">
          <span className="cs-stepper-label">{t('cardio.watts')}</span>
          <Choice options={[{ v: 'lt100', label: '< 100' }, { v: '100', label: '100–149' }, { v: '150', label: '150–199' }, { v: '200', label: '200+' }]} value={s.rowBand ?? 'lt100'} onChange={(v) => up({ rowBand: v })} />
          <p className="cs-hint">{t('cardio.rowHint')}</p>
        </div>
      );
    case 'stairs':
      return (
        <div className="cs-settings">
          <Stepper label={t('cardio.steps')} value={s.steps ?? 60} unit={t('cardio.perMin')} step={5} range={LIMITS.steps} onChange={(v) => up({ steps: v })} />
          <p className="cs-hint">{t('cardio.stepsHint')}</p>
        </div>
      );
  }
};

// ---------- scherm ----------
export const CardioScreen: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const lang = i18n.language || 'nl';
  const n1 = (v: number, d = 0) => v.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d });
  const { unit, weightUnit, showWeight } = useUnits();
  const { currentWeight, fetchWeightLogs, weightLoaded } = useBodyStore();
  const { sessions, loaded, fetch, add, remove } = useCardioStore();

  const [live, setLive] = useState<Live | null>(loadLive);
  const [, tick] = useState(0);
  const [activity, setActivity] = useState<CardioActivity>(live?.activity ?? 'treadmill');
  const [settings, setSettings] = useState<CardioSettings>(live?.settings ?? DEFAULTS.treadmill);
  const [weightInput, setWeightInput] = useState('');
  const [manual, setManual] = useState(false);
  const [manualMin, setManualMin] = useState('');
  const [done, setDone] = useState<Live | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => { if (!weightLoaded) fetchWeightLogs(); if (!loaded) fetch(); }, [weightLoaded, loaded, fetchWeightLogs, fetch]);
  useEffect(() => {
    if (!live || live.runningSince === null) return;
    const id = window.setInterval(() => tick((x) => x + 1), 1000);
    return () => window.clearInterval(id);
  }, [live]);

  const kg = currentWeight ?? parseWeightToKg(weightInput, unit);

  const pick = (a: CardioActivity) => { setActivity(a); setSettings(DEFAULTS[a]); setMsg(null); };

  const start = () => {
    if (!kg) return;
    const l: Live = { activity, settings, kg, startedAt: new Date().toISOString(), runningSince: Date.now(), sec: 0, kcal: 0, km: 0 };
    saveLive(l); setLive(l); setMsg(null);
  };
  const update = (l: Live) => { saveLive(l); setLive(l); };
  const changeLiveSettings = (s: CardioSettings) => live && update({ ...settle(live), settings: s });
  const pause = () => live && update({ ...settle(live), runningSince: null });
  const resume = () => live && update({ ...live, runningSince: Date.now() });
  const stop = () => { if (!live) return; const l = { ...settle(live), runningSince: null }; saveLive(null); setLive(null); setDone(l); };

  const shown = live ? settle(live) : null;

  const save = async (l: Live) => {
    setSaving(true);
    const { error } = await add({
      activity: l.activity, started_at: l.startedAt, duration_sec: Math.max(1, Math.round(l.sec)),
      kcal: l.kcal, distance_km: l.km > 0 ? l.km : null, weight_kg: Math.round(l.kg * 10) / 10, settings: l.settings,
    });
    setSaving(false);
    if (error) { setMsg({ ok: false, text: t('cardio.saveFailed') }); return; }
    setDone(null); setManual(false); setManualMin('');
    setMsg({ ok: true, text: t('cardio.saved', { kcal: n1(l.kcal) }) });
  };

  const manualMinutes = parseDecimalInput(manualMin);
  const manualValid = !!kg && manualMinutes !== null && manualMinutes >= 1 && manualMinutes <= 360;
  const saveManual = () => {
    if (!manualValid || !kg) return;
    const sec = manualMinutes! * 60;
    save({ activity, settings, kg, startedAt: new Date(Date.now() - sec * 1000).toISOString(), runningSince: null,
      sec, kcal: kcalPerMin(activity, settings, kg) * manualMinutes!, km: kmPerMin(activity, settings) * manualMinutes! });
  };

  const weekAgo = Date.now() - 7 * 86400000;
  const week = useMemo(() => sessions.filter((s) => new Date(s.started_at).getTime() >= weekAgo), [sessions, weekAgo]);

  const name = (a: CardioActivity) => t(`cardio.act.${a}`);
  const icon = (a: CardioActivity) => ACTIVITIES.find((x) => x.key === a)?.icon;

  // ----- lopende sessie -----
  if (live && shown) {
    const rate = kcalPerMin(live.activity, live.settings, live.kg);
    return (
      <div className="cardio-screen screen">
        <div className="cs-live">
          <div className="cs-live-top">{icon(live.activity)} {name(live.activity)}{live.runningSince === null && <span className="cs-paused">{t('cardio.paused')}</span>}</div>
          <div className="cs-live-time">{clock(shown.sec)}</div>
          <div className="cs-live-stats">
            <div><strong>{n1(shown.kcal)}</strong><span>kcal</span></div>
            {kmPerMin(live.activity, live.settings) > 0 && <div><strong>{n1(shown.km, 2)}</strong><span>km</span></div>}
            <div><strong>{n1(rate * 60)}</strong><span>{t('cardio.kcalPerHour')}</span></div>
          </div>
          <div className="cs-live-btns">
            {live.runningSince === null
              ? <button className="btn btn-primary" onClick={resume}>▶ {t('cardio.resume')}</button>
              : <button className="btn btn-secondary" onClick={pause}>⏸ {t('cardio.pause')}</button>}
            <button className="btn cs-stop" onClick={stop}>■ {t('cardio.stop')}</button>
          </div>
        </div>
        <p className="cs-hint cs-center">{t('cardio.changeLive')}</p>
        <SettingsPanel activity={live.activity} s={live.settings} onChange={changeLiveSettings} />
        <p className="cs-hint cs-center">{t('cardio.keepsCounting')}</p>
      </div>
    );
  }

  // ----- klaar: samenvatting -----
  if (done) {
    return (
      <div className="cardio-screen screen">
        <div className="cs-done">
          <div className="cs-done-icon">🎉</div>
          <h2>{t('cardio.wellDone')}</h2>
          <div className="cs-live-stats">
            <div><strong>{clock(done.sec)}</strong><span>{t('cardio.time')}</span></div>
            <div><strong>{n1(done.kcal)}</strong><span>kcal</span></div>
            {done.km > 0 && <div><strong>{n1(done.km, 2)}</strong><span>km</span></div>}
          </div>
          <p className="cs-hint">{t('cardio.basedOn', { weight: showWeight(done.kg), unit: weightUnit })}</p>
          {msg && !msg.ok && <p className="cs-msg err">{msg.text}</p>}
          <div className="cs-live-btns">
            <button className="btn btn-primary" disabled={saving || done.sec < 1} onClick={() => save(done)}>{t('cardio.save')}</button>
            <button className="btn btn-secondary" disabled={saving} onClick={() => { setDone(null); }}>{t('cardio.discard')}</button>
          </div>
        </div>
      </div>
    );
  }

  // ----- kiezen + instellen -----
  const preview = kg ? kcalPerMin(activity, settings, kg) : null;
  return (
    <div className="cardio-screen screen">
      <header className="screen-header">
        <div>
          <h1 className="screen-title">🏃 {t('cardio.title')}</h1>
          <p className="screen-subtitle">{t('cardio.subtitle')}</p>
        </div>
      </header>

      {msg && <p className={`cs-msg ${msg.ok ? 'ok' : 'err'}`}>{msg.text}</p>}

      <div className="cs-acts">
        {ACTIVITIES.map((a) => (
          <button key={a.key} className={`cs-act ${activity === a.key ? 'active' : ''}`} onClick={() => pick(a.key)}>
            <span className="cs-act-icon" aria-hidden="true">{a.icon}</span>
            <span className="cs-act-label">{name(a.key)}</span>
          </button>
        ))}
      </div>

      <SettingsPanel activity={activity} s={settings} onChange={setSettings} />

      {!currentWeight && (
        <div className="cs-weight">
          <label htmlFor="cs-w">{t('cardio.yourWeight')} ({weightUnit})</label>
          <input id="cs-w" className="form-input" inputMode="decimal" value={weightInput} onChange={(e) => setWeightInput(e.target.value)} placeholder={unit === 'imperial' ? '165' : '75'} />
          {weightInput && !kg && <span className="cs-msg err">{t('cardio.weightInvalid')}</span>}
        </div>
      )}

      {preview !== null && kg && (
        <div className="cs-preview">
          <span>≈ <strong>{n1(preview * 60)}</strong> {t('cardio.kcalPerHour')} · <strong>{n1(preview * 30)}</strong> kcal / 30 min</span>
          <small>{t('cardio.basedOn', { weight: showWeight(kg), unit: weightUnit })} · {n1(mets(activity, settings, kg), 1)} MET</small>
        </div>
      )}

      {!manual ? (
        <>
          <button className="btn btn-primary btn-full cs-start" disabled={!kg} onClick={start}>▶ {t('cardio.start')}</button>
          <button className="btn btn-secondary btn-full" onClick={() => setManual(true)}>{t('cardio.addManual')}</button>
        </>
      ) : (
        <div className="cs-manual">
          <label htmlFor="cs-m">{t('cardio.howLong')}</label>
          <div className="cs-manual-row">
            <input id="cs-m" className="form-input" inputMode="decimal" value={manualMin} onChange={(e) => setManualMin(e.target.value)} placeholder="30" />
            <span>{t('common.min')}</span>
          </div>
          {manualValid && kg && <p className="cs-hint">≈ {n1(kcalPerMin(activity, settings, kg) * manualMinutes!)} kcal</p>}
          <div className="cs-live-btns">
            <button className="btn btn-primary" disabled={!manualValid || saving} onClick={saveManual}>{t('cardio.save')}</button>
            <button className="btn btn-secondary" onClick={() => setManual(false)}>{t('common.cancel')}</button>
          </div>
        </div>
      )}

      {week.length > 0 && (
        <div className="cs-week">
          {t('cardio.thisWeek')}: <strong>{Math.round(week.reduce((s, x) => s + x.duration_sec, 0) / 60)} {t('common.min')}</strong> · <strong>{n1(week.reduce((s, x) => s + x.kcal, 0))} kcal</strong>
        </div>
      )}

      {sessions.length > 0 && (
        <section className="cs-history">
          <h3>{t('cardio.history')}</h3>
          {sessions.slice(0, 20).map((s) => (
            <div key={s.id} className="cs-row">
              <span className="cs-row-icon">{icon(s.activity)}</span>
              <span className="cs-row-main">
                <strong>{name(s.activity)}</strong>
                <small>{new Date(s.started_at).toLocaleDateString(lang, { day: 'numeric', month: 'short' })} · {Math.round(s.duration_sec / 60)} {t('common.min')}{s.distance_km ? ` · ${n1(s.distance_km, 2)} km` : ''}</small>
              </span>
              <span className="cs-row-kcal">{n1(s.kcal)} kcal</span>
              <button className="cs-row-del" aria-label={t('common.delete')} onClick={() => { if (window.confirm(t('cardio.deleteConfirm'))) remove(s.id); }}>✕</button>
            </div>
          ))}
        </section>
      )}

      <details className="cs-sources">
        <summary>{t('cardio.howCalculated')}</summary>
        <p>{t('cardio.sourcesText')}</p>
        <ul>
          <li>ACSM — Guidelines for Exercise Testing and Prescription: metabolic equations ({t('cardio.act.treadmill')}, {t('cardio.act.bike')}, {t('cardio.act.stairs')}).</li>
          <li>Herrmann SD e.a. (2024). 2024 Adult Compendium of Physical Activities. J Sport Health Sci. ({t('cardio.act.elliptical')}, {t('cardio.act.rower')}).</li>
        </ul>
        <p>{t('cardio.estimateNote')}</p>
      </details>

      <button className="btn btn-secondary btn-full cs-back" onClick={() => navigate('/')}>{t('cardio.backHome')}</button>
    </div>
  );
};

export default CardioScreen;
