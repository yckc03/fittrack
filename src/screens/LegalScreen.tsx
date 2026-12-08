// ============================================
// GEBRUIKSVOORWAARDEN & PRIVACYBELEID (openbaar, geen login nodig)
// Kort en overzichtelijk: één kaartje per afspraak.
// ============================================

import React from 'react';
import { Link } from 'react-router-dom';
import './LegalScreen.css';

const CONTACT = 'yasar11203@hotmail.com';
const UPDATED = '8 december 2026';

type Item = { icon: string; title: string; text: React.ReactNode };
const Mail = () => <a href={`mailto:${CONTACT}`}>{CONTACT}</a>;

const TERMS: Item[] = [
  { icon: '🎁', title: 'Gratis', text: 'FitTrack is gratis en is een persoonlijk project, niet bedoeld voor commerciële doeleinden.' },
  { icon: '🩺', title: 'Geen medisch advies', text: "De schema's en informatie in de app zijn geen medisch advies. Twijfel je over je gezondheid, vraag het dan aan een arts. Je traint op eigen verantwoordelijkheid." },
  { icon: '🙋', title: 'Gebruik je eigen naam', text: 'Maak je account aan met je eigen gegevens en gebruik het alleen zelf.' },
  { icon: '🚫', title: 'Gebruik de app normaal', text: 'Bij misbruik of valse gegevens kan je account geblokkeerd worden.' },
  { icon: '🔧', title: 'Geen garantie', text: 'We doen ons best, maar de app kan soms niet werken of later veranderen.' },
];

const PRIVACY: Item[] = [
  { icon: '📋', title: 'Wat we bewaren', text: 'Je naam, e-mailadres en wat je zelf invult in de app, zoals trainingen, gewicht en maten.' },
  { icon: '🔒', title: "Je foto's zijn privé", text: 'Voortgangsfoto\'s kan alleen jij zien.' },
  { icon: '🎯', title: 'Waarom', text: 'Alleen om de app te laten werken. We verkopen niets en tonen geen advertenties.' },
  { icon: '🇪🇺', title: 'Waar', text: 'Veilig opgeslagen bij Supabase, in de Europese Unie.' },
  { icon: '🗑️', title: 'Verwijderen', text: <>Wat je zelf verwijdert, is weg. Wil je je hele account laten verwijderen, mail dan naar <Mail />.</> },
];

const LegalDoc: React.FC<{ doc: 'terms' | 'privacy' }> = ({ doc }) => {
  const items = doc === 'terms' ? TERMS : PRIVACY;
  return (
    <>
      <header className="legal-head">
        <div className="legal-logo" aria-hidden="true">{doc === 'terms' ? '📜' : '🛡️'}</div>
        <h1>{doc === 'terms' ? 'Gebruiksvoorwaarden' : 'Privacybeleid'}</h1>
        <p className="legal-meta">FitTrack · bijgewerkt op {UPDATED}</p>
      </header>
      <ul className="legal-list">
        {items.map((it) => (
          <li key={it.title} className="legal-item">
            <span className="legal-icon" aria-hidden="true">{it.icon}</span>
            <div>
              <h2>{it.title}</h2>
              <p>{it.text}</p>
            </div>
          </li>
        ))}
      </ul>
      <div className="legal-contact">
        <span aria-hidden="true">✉️</span>
        <p><strong>Vragen of problemen?</strong><br />Mail naar <Mail /></p>
      </div>
    </>
  );
};

export const LegalScreen: React.FC<{ doc: 'terms' | 'privacy' }> = ({ doc }) => (
  <div className="legal-screen">
    <article className="legal-card">
      <div className="legal-top">
        <Link to="/register" className="legal-back" onClick={(e) => { if (window.history.length > 1) { e.preventDefault(); window.history.back(); } }}>← Terug</Link>
        <nav className="legal-tabs">
          <Link to="/terms" className={doc === 'terms' ? 'active' : ''}>Voorwaarden</Link>
          <Link to="/privacy" className={doc === 'privacy' ? 'active' : ''}>Privacy</Link>
        </nav>
      </div>
      <LegalDoc doc={doc} />
    </article>
  </div>
);

/** Document als venster boven het registratieformulier (ingevulde velden blijven staan) */
export const LegalModal: React.FC<{ doc: 'terms' | 'privacy'; onClose: () => void; closeLabel: string }> = ({ doc, onClose, closeLabel }) => (
  <div className="legal-modal" role="dialog" aria-modal="true" onClick={onClose}>
    <article className="legal-card" onClick={(e) => e.stopPropagation()}>
      <LegalDoc doc={doc} />
      <button type="button" className="btn btn-primary btn-full legal-close" onClick={onClose}>{closeLabel}</button>
    </article>
  </div>
);
