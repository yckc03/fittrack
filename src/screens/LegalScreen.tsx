// ============================================
// GEBRUIKSVOORWAARDEN & PRIVACYBELEID (openbaar, geen login nodig)
// Eenvoudige, eerlijke teksten voor een kleine, gratis app.
// Geen juridisch advies: laat ze nakijken als de app groter wordt.
// ============================================

import React from 'react';
import { Link } from 'react-router-dom';
import './LegalScreen.css';

const CONTACT = 'yasar11203@hotmail.com';
const UPDATED = '8 december 2026';

export const Terms: React.FC = () => (
  <>
    <h1>Gebruiksvoorwaarden</h1>
    <p className="legal-meta">Laatst bijgewerkt: {UPDATED}</p>
    <ul>
      <li><strong>Gratis.</strong> FitTrack is gratis en is een persoonlijk project, niet bedoeld voor commerciële doeleinden.</li>
      <li><strong>Geen medisch advies.</strong> De schema's en informatie in de app zijn geen medisch advies. Twijfel je over je gezondheid, vraag het dan aan een arts. Je traint op eigen verantwoordelijkheid.</li>
      <li><strong>Gebruik je eigen naam.</strong> Maak je account aan met je eigen gegevens en gebruik het alleen zelf.</li>
      <li><strong>Gebruik de app normaal.</strong> Bij misbruik of valse gegevens kan je account geblokkeerd worden.</li>
      <li><strong>Geen garantie.</strong> We doen ons best, maar de app kan soms niet werken of later veranderen.</li>
      <li><strong>Vragen of problemen?</strong> Mail naar <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.</li>
    </ul>
  </>
);

export const Privacy: React.FC = () => (
  <>
    <h1>Privacybeleid</h1>
    <p className="legal-meta">Laatst bijgewerkt: {UPDATED}</p>
    <ul>
      <li><strong>Wat we bewaren:</strong> je naam, e-mailadres en wat je zelf invult in de app, zoals trainingen, gewicht en maten. Voortgangsfoto's zijn privé: alleen jij kan ze zien.</li>
      <li><strong>Waarom:</strong> alleen om de app te laten werken. We verkopen niets en tonen geen advertenties.</li>
      <li><strong>Waar:</strong> veilig opgeslagen bij Supabase, in de Europese Unie.</li>
      <li><strong>Verwijderen:</strong> wat je zelf verwijdert, is weg. Wil je je hele account laten verwijderen, mail dan naar <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.</li>
      <li><strong>Vragen of problemen?</strong> Mail naar <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.</li>
    </ul>
  </>
);

export const LegalScreen: React.FC<{ doc: 'terms' | 'privacy' }> = ({ doc }) => (
  <div className="legal-screen">
    <article className="legal-card">
      <Link to="/register" className="legal-back" onClick={(e) => { if (window.history.length > 1) { e.preventDefault(); window.history.back(); } }}>← Terug</Link>
      {doc === 'terms' ? <Terms /> : <Privacy />}
      <p className="legal-switch">
        {doc === 'terms' ? <Link to="/privacy">Lees ook het privacybeleid →</Link> : <Link to="/terms">Lees ook de gebruiksvoorwaarden →</Link>}
      </p>
    </article>
  </div>
);

/** Document als venster boven het registratieformulier (ingevulde velden blijven staan) */
export const LegalModal: React.FC<{ doc: 'terms' | 'privacy'; onClose: () => void; closeLabel: string }> = ({ doc, onClose, closeLabel }) => (
  <div className="legal-modal" role="dialog" aria-modal="true" onClick={onClose}>
    <article className="legal-card" onClick={(e) => e.stopPropagation()}>
      {doc === 'terms' ? <Terms /> : <Privacy />}
      <button type="button" className="btn btn-primary btn-full legal-close" onClick={onClose}>{closeLabel}</button>
    </article>
  </div>
);
