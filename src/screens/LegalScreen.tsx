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

    <h2>1. Wie zijn wij</h2>
    <p>FitTrack is een gratis app om je trainingen, gewicht en vooruitgang bij te houden. De app wordt beheerd door Yasar Cekiç (Gent, België), als persoonlijk project. Contact: <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p>

    <h2>2. Je account</h2>
    <ul>
      <li>Je moet minstens 16 jaar zijn om een account te maken.</li>
      <li>Je geeft juiste gegevens op en houdt je wachtwoord geheim. Je bent verantwoordelijk voor wat er met je account gebeurt.</li>
      <li>Eén account per persoon. Je mag je account niet aan anderen doorgeven.</li>
    </ul>

    <h2>3. Gezondheid — geen medisch advies</h2>
    <p>FitTrack geeft algemene informatie en schema's, <strong>geen medisch of professioneel advies</strong>. Overleg met een arts voor je met een nieuw trainingsprogramma begint, zeker als je klachten, een blessure of een aandoening hebt. Stop meteen bij pijn, duizeligheid of ongemak. Je traint op eigen verantwoordelijkheid.</p>

    <h2>4. Wat niet mag</h2>
    <ul>
      <li>De app misbruiken, proberen in te breken of andermans gegevens bekijken.</li>
      <li>Foto's of inhoud uploaden die niet van jou zijn, aanstootgevend of illegaal zijn, of waarop anderen staan zonder hun toestemming.</li>
      <li>De app gebruiken voor commerciële doeleinden zonder toestemming.</li>
    </ul>
    <p>Bij misbruik mogen we je account blokkeren of verwijderen.</p>

    <h2>5. Beschikbaarheid</h2>
    <p>FitTrack is gratis en wordt aangeboden "zoals het is". We doen ons best om de app goed te laten werken, maar kunnen niet beloven dat hij altijd beschikbaar of foutloos is, of dat er nooit gegevens verloren gaan. De app kan veranderen of stoppen.</p>

    <h2>6. Aansprakelijkheid</h2>
    <p>Voor zover de wet dat toelaat, zijn we niet aansprakelijk voor schade door het gebruik van de app, zoals blessures of verlies van gegevens.</p>

    <h2>7. Stoppen</h2>
    <p>Je kan op elk moment stoppen. Wil je dat je account en gegevens verwijderd worden, mail dan naar <a href={`mailto:${CONTACT}`}>{CONTACT}</a>. We doen dat binnen 30 dagen.</p>

    <h2>8. Wijzigingen</h2>
    <p>We kunnen deze voorwaarden aanpassen. Bij belangrijke wijzigingen laten we het je weten in de app.</p>

    <h2>9. Recht</h2>
    <p>Op deze voorwaarden is het Belgisch recht van toepassing.</p>
  </>
);

export const Privacy: React.FC = () => (
  <>
    <h1>Privacybeleid</h1>
    <p className="legal-meta">Laatst bijgewerkt: {UPDATED}</p>

    <h2>1. Wie is verantwoordelijk</h2>
    <p>Yasar Cekiç (Gent, België) is verantwoordelijk voor je gegevens in FitTrack. Vragen of verzoeken: <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p>

    <h2>2. Welke gegevens we bewaren</h2>
    <ul>
      <li><strong>Account:</strong> naam, e-mailadres, wachtwoord (versleuteld) en, als je dat invult, je telefoonnummer.</li>
      <li><strong>Profiel:</strong> lengte, geboortedatum, geslacht, ervaring en doel, als je die invult.</li>
      <li><strong>Training:</strong> je schema's, trainingen, sets, herhalingen en gewichten.</li>
      <li><strong>Lichaam:</strong> je gewicht, lichaamsmaten en voortgangsfoto's. Dit zijn <strong>gezondheidsgegevens</strong>.</li>
      <li><strong>Instellingen:</strong> taal, thema, eenheden en meldingen.</li>
    </ul>

    <h2>3. Waarom</h2>
    <p>Alleen om de app te laten werken: je gegevens bewaren, je vooruitgang tonen en je account beveiligen. Gezondheidsgegevens (gewicht, maten, foto's) verwerken we enkel omdat jij ze zelf invoert en daar uitdrukkelijk toestemming voor geeft. Je kan die toestemming altijd intrekken door die gegevens te verwijderen.</p>
    <p>We verkopen je gegevens <strong>nooit</strong>, tonen geen advertenties en delen niets met andere gebruikers.</p>

    <h2>4. Wie je gegevens kan zien</h2>
    <ul>
      <li><strong>Jij</strong>, na inloggen. Andere gebruikers kunnen je gegevens en foto's niet zien.</li>
      <li><strong>Voortgangsfoto's</strong> staan in een afgeschermde opslag en worden enkel via tijdelijke links aan jou getoond.</li>
      <li><strong>De beheerder</strong> (Yasar Cekiç) heeft technisch toegang tot de database, maar kijkt enkel als dat nodig is voor ondersteuning, veiligheid of een verzoek van jou.</li>
    </ul>

    <h2>5. Waar</h2>
    <p>Je gegevens worden opgeslagen bij Supabase, op servers in de Europese Unie (Ierland). De website wordt aangeboden via Vercel. Deze diensten verwerken gegevens enkel in onze opdracht.</p>

    <h2>6. Hoe lang</h2>
    <p>Zolang je account bestaat. Verwijder je zelf iets (bv. een foto, een weging of je trainingsgeschiedenis), dan is het meteen weg. Vraag je om je account te verwijderen, dan wissen we al je gegevens binnen 30 dagen.</p>

    <h2>7. Je rechten</h2>
    <p>Je mag je gegevens inkijken, laten verbeteren, laten verwijderen of een kopie vragen. Je kan ook bezwaar maken. Mail daarvoor naar <a href={`mailto:${CONTACT}`}>{CONTACT}</a>. Ben je niet tevreden, dan kan je een klacht indienen bij de Gegevensbeschermingsautoriteit (<a href="https://www.gegevensbeschermingsautoriteit.be" target="_blank" rel="noopener noreferrer">gegevensbeschermingsautoriteit.be</a>).</p>

    <h2>8. Cookies en opslag op je toestel</h2>
    <p>FitTrack gebruikt geen advertentie- of trackingcookies. De app bewaart enkel wat nodig is op je toestel, zoals je login, taal en een lopende training.</p>

    <h2>9. Wijzigingen</h2>
    <p>Als we dit beleid aanpassen, zie je hier de nieuwe datum. Bij belangrijke wijzigingen laten we het je weten in de app.</p>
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
