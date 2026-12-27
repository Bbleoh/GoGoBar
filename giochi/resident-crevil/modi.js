/* ════════════════════════════════════════════════════════════════
   LE DIFFICOLTÀ DI RESIDENT CREVIL (Leo, 27/12/2026)
   Tutto quello che cambia fra Normale, Difficile e Incubo sta in questa tabella; gioco.js la legge con regole().

   batteria    quanto in fretta si scarica il telefono (torcia e schermo)
   power       ci sono i power-up?
   durate      quanto durano rispetto a Normale
   perSempre   i power-up possono diventare permanenti?
   attesa5g    l'attesa fra due scansioni, rispetto a Normale
   segnale     true = il 5G va e viene, e ogni tanto finisce in rosso (creaSegnale)
   daCapo      chi muore ricomincia da zero
   quiete      i vuoti senza Papi (QUIETE)
   presenza    quanto ti gira intorno (PRESENZA) e quanto dura un inseguimento (INTERESSE)
   tensione    quanto in fretta si riempie la tensione che lo manda via; anche il peso di ogni volta che lo becchi
   rabbia      quanto ci mette ad arrabbiarsi se lo fissi
   furia       quanto resta arrabbiato
   sbollire    quanto ci mette a sbollire, e la tregua dopo che si è calmato
════════════════════════════════════════════════════════════════ */
const NORMALE = {
  nome: 'Normale', titolo: 'Chi è uscito dal bosco', batteria: 1, power: true, durate: 1, perSempre: true, attesa5g: 1, segnale: false, daCapo: false,
  quiete: 1, presenza: 1, tensione: 1, rabbia: 1, furia: 1, sbollire: 1,
};
const PERSEGUITA = { quiete: 0.35, presenza: 1.8, tensione: 0.5 };
export const MODI = {
  normale: NORMALE,
  difficile: { ...NORMALE, ...PERSEGUITA, nome: 'Difficile', titolo: 'Chi è uscito in Difficile', batteria: 2, durate: 0.5, perSempre: false, attesa5g: 2 },
  incubo: { ...NORMALE, ...PERSEGUITA, nome: 'Incubo', titolo: 'Chi è uscito dall’incubo', power: false, segnale: true, daCapo: true, rabbia: 0.35, furia: 1.5, sbollire: 0.3 },
};
export const modoValido = m => Object.hasOwn(MODI, m) ? m : 'normale';
export const modoDopo = m => { const l = Object.keys(MODI); return l[(l.indexOf(m) + 1) % l.length]; };

/* Il 5G di Incubo: 'pieno' → singhiozzi brevi senza tacche ('vuoto') → ogni tanto 'rosso', morto per un pezzo.
   Secondi minimi e massimi di ogni stato. */
const TEMPI = { pieno: [8, 22], vuoto: [1.5, 5], rosso: [14, 28] };
const PROB_ROSSO = 0.35;
export function creaSegnale() {
  const S = { stato: 'pieno', resta: 15 };
  const vai = stato => { const [a, b] = TEMPI[stato]; S.stato = stato; S.resta = a + Math.random() * (b - a); };
  // fermo: a metà di una scansione non cade
  S.aggiorna = (dt, fermo) => {
    if ((S.resta -= dt) > 0 || fermo) return;
    vai(S.stato !== 'pieno' ? 'pieno' : Math.random() < PROB_ROSSO ? 'rosso' : 'vuoto');
  };
  S.vai = vai;
  return S;
}
