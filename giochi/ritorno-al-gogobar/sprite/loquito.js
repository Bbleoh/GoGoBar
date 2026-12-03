/* ════════════════════════════════════════════════════════════════
   LOQUITO de la calle: lo stesso rig di Vito (sprite/vito.js), un altro personaggio.
   Capelli arruffati grigio-neri, barbone, la maglietta rossa sbiadita, pantaloni verde oliva
   rattoppati, ciabatte. Un po' curvo. Caricatura sì, ma con simpatia: è un personaggio della strada.
   Animazioni: fermo, cammina, allerta (braccia in alto: il segnale prima dello scatto), scatto,
   mangia (accovacciato con l'arepa), stordito (barcolla, dopo il flash o un tuffo in testa).
════════════════════════════════════════════════════════════════ */
import { POSA_BASE } from './vito.js';

const B = POSA_BASE;
const giro = (t) => t * Math.PI * 2;
const piatto = (p) => ({ ...p, piede: -(p.anca - p.ginocchio), piede2: -(p.anca2 - p.ginocchio2) });

function passo(t, forza, lean) {
  const ph = giro(t);
  const gamba = (f) => {
    const anca = 4 + 22 * forza * Math.sin(f), gin = 10 + 45 * forza * Math.pow(Math.max(0, Math.cos(f)), 1.4);
    return [anca, gin, -(anca - gin) * 0.8];
  };
  const [a1, g1, p1] = gamba(ph), [a2, g2, p2] = gamba(ph + Math.PI);
  return { ...B, lean: lean + Math.cos(2 * ph), y: -0.5 * Math.cos(2 * ph), anca: a1, ginocchio: g1, piede: p1, anca2: a2, ginocchio2: g2, piede2: p2,
    spalla: 6 - 24 * forza * Math.sin(ph), gomito: 30, spalla2: 6 + 24 * forza * Math.sin(ph), gomito2: 30, orlo: -6 * forza, chioma: 1 };
}

export const LOQUITO = {
  colori: {
    capelli: '#403c44', capelliLuce: '#6a6670', pelle: '#c98a68', pelleOmbra: '#a8664c', barba: '#544c50', occhio: '#2a1c14',
    maglia: '#b8503c', magliaOmbra: '#8a3430', pantalone: '#55623f', pantaloneLuce: '#76845a', pantaloneOmbra: '#3c4630',
    scarpa: '#5a3e28', suola: '#2a1c14',
  },
  rampe: {
    capelli:   ['#1c1a20', '#2c2a30', '#403c44', '#6a6670'],
    pelle:     ['#7a4638', '#a8664c', '#c98a68', '#e8b08a'],
    barba:     ['#262228', '#3a3438', '#544c50', '#7a7074'],
    maglia:    ['#5a2228', '#8a3430', '#b8503c', '#dc7a58'],
    pantalone: ['#2a3020', '#3c4630', '#55623f', '#76845a'],
    scarpa:    ['#2a1c14', '#3c2a1c', '#5a3e28', '#7a5838'],
  },
  // testa 7×8 di profilo verso destra: capelli che stanno su, barbone che scende sul petto
  testa: [
    'h.hH.h.',
    'hhhHHhh',
    'hhhhsss',
    'hhhsses',
    'hhbbsss',
    'hhbbbbb',
    '.hbbbbb',
    '..bbbb.',
  ],
  animazioni: {
    fermo:    { frames: 4, fps: 4, loop: true, posa: (t) => piatto({ ...B, lean: 8 + Math.sin(giro(t)), y: 1, anca: 4, ginocchio: 8, anca2: -3, ginocchio2: 8, spalla: 6, gomito: 20, spalla2: -4, gomito2: 25 }) },
    cammina:  { frames: 8, fps: 9, loop: true, posa: (t) => passo(t, 0.8, 8) },
    allerta:  { frames: 2, fps: 8, loop: true, posa: (t) => piatto({ ...B, lean: -6, y: 0, anca: 6, ginocchio: 8, anca2: -6, ginocchio2: 8,
                spalla: 160 + 8 * Math.sin(giro(t)), gomito: 10, spalla2: -160 - 8 * Math.sin(giro(t)), gomito2: -10, chioma: -1 }) },
    scatto:   { frames: 6, fps: 14, loop: true, posa: (t) => passo(t, 1.4, 16) },
    mangia:   { frames: 4, fps: 5, loop: true, posa: (t) => piatto({ ...B, lean: 12, y: 5, anca: 40, ginocchio: 85, anca2: 20, ginocchio2: 70,
                spalla: 70 + 6 * Math.sin(giro(t)), gomito: 120, spalla2: 10, gomito2: 40, arepa: 1 }) },
    stordito: { frames: 4, fps: 6, loop: true, posa: (t) => piatto({ ...B, lean: 8 * Math.sin(giro(t)), y: 1, anca: 4, ginocchio: 10, anca2: -4, ginocchio2: 10,
                spalla: -10 + 6 * Math.sin(giro(t)), gomito: 5, spalla2: 10, gomito2: 5, chioma: 1.5 }) },
  },
};
