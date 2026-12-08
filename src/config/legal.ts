// Links naar de officiële juridische documenten van FitTrack.
// Er bestaan (nog) geen officiële documenten. Zodra ze er zijn: zet hun adres in
// Vercel als VITE_TERMS_URL en VITE_PRIVACY_URL (of vul ze hier in) en de links
// verschijnen automatisch op het registratiescherm.
export const TERMS_URL: string = import.meta.env.VITE_TERMS_URL || '';
export const PRIVACY_URL: string = import.meta.env.VITE_PRIVACY_URL || '';
