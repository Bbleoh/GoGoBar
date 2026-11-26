/* ════════════════════════════════════════════════════════════════
   I PERSONAGGI NASCOSTI del livello 1 (si trovano esplorando): lo stesso rig di Vito, coi loro attrezzi.
     tintero  il venditore di tinto: gorra, camicia a righe, il termo rosso e i bicchierini
     abuela   la nonna sul balconcino: crocchia grigia, vestito a fiori, l'annaffiatoio verde
     perro    il cane criollo color caramello, disegnato a mano: dorme, si siede scodinzolando, trotta, abbaia
   SPRITE_PERSONAGGI[tipo] = { fermo: [canvas, canvas], fa: canvas }  (guardano a sinistra; piedi alla riga 30, centro a 16)
   SPRITE_PERRO = { dorme, seduto: [2], trotto: [2], abbaia }  (12-14 px; piedi in basso, centro a metà)
════════════════════════════════════════════════════════════════ */
import { framePosa, scheletro, POSA_BASE } from './vito.js';
import { IN_PIEDI } from './passeggeri.js';

const CONTORNO = '#1b1426';
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const tono = (h, k) => '#' + hex(h).map((v) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0')).join('');
const rampa = (h) => [tono(h, 0.55), tono(h, 0.75), h, tono(h, 1.22)];
function aspetto(pelle, capelli, maglia, pantalone, testa, baffi = null) {
  return {
    colori: { capelli, capelliLuce: tono(capelli, 1.3), pelle, pelleOmbra: tono(pelle, 0.8), barba: baffi || pelle, maglia, magliaOmbra: tono(maglia, 0.75),
              pantalone, pantaloneLuce: tono(pantalone, 1.2), pantaloneOmbra: tono(pantalone, 0.78) },
    rampe: { capelli: rampa(capelli), barba: rampa(baffi || pelle), maglia: rampa(maglia), pantalone: rampa(pantalone), pelle: rampa(pelle) },
    testa,
  };
}
function inTela(img) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').putImageData(img, 0, 0); return c; }
function specchia(c) { const s = document.createElement('canvas'); s.width = c.width; s.height = c.height; const x = s.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); return s; }
function personaggio(pg, posa, sopra) {
  const c = inTela(framePosa(posa, { personaggio: pg, luce: 'sole' })), x = c.getContext('2d');
  const k = scheletro({ ...POSA_BASE, ...posa }), x0 = Math.round(k.H[0] - 3), y0 = Math.round(k.H[1] - 3.5);
  const nuovi = new Set(), p = (i, j, col) => { i = Math.round(i); j = Math.round(j); x.fillStyle = col; x.fillRect(i, j, 1, 1); nuovi.add(`${i},${j}`); };
  const R = (i, j, w, h, col) => { for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) p(i + a, j + b, col); };
  sopra({ p, R, k, x0, y0, W: k.b1.W.map(Math.round), W2: k.b2.W.map(Math.round), S: k.S.map(Math.round), P: k.P.map(Math.round) });
  const d = x.getImageData(0, 0, 32, 32).data, vuoto = (i, j) => i < 0 || j < 0 || i >= 32 || j >= 32 || d[(j * 32 + i) * 4 + 3] < 40;
  x.fillStyle = CONTORNO;
  for (const s of nuovi) { const [i, j] = s.split(',').map(Number); for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (vuoto(i + di, j + dj) && !nuovi.has(`${i + di},${j + dj}`)) x.fillRect(i + di, j + dj, 1, 1); }
  return specchia(c);                                                   // guardano a sinistra (Vito arriva da lì)
}

/* ── il tintero ── */
const TINTERO = aspetto('#b07a58', '#1e1410', '#e8e4dc', '#3a3a48', ['.hhhh..', 'hhhhhh.', 'hhhssss', 'hhhsses', 'hhhssss', 'hhsbbbs', '.hsssss'], '#1e1410');
const gorra = ({ p, x0, y0 }) => {                                     // la gorra rossa con la visiera avanti
  for (let i = 0; i <= 5; i++) { p(x0 + i, y0 - 1, '#c03030'); p(x0 + i, y0, i < 1 ? '#8a2020' : '#d84040'); }
  for (let i = 1; i <= 4; i++) p(x0 + i, y0 - 2, '#c03030');
  for (let i = 5; i <= 8; i++) p(x0 + i, y0 + 1, '#a02828');
};
const righe = ({ p, S, P }) => { for (let j = S[1] + 2; j < P[1]; j += 2) for (let i = -2; i <= 2; i++) p(S[0] + i, j, '#4a7ac8'); };   // la camicia a righe
const termo = (versa) => ({ R, p, W, W2 }) => {
  R(W[0] - 1, W[1] - (versa ? 4 : 1), 3, 6, '#c82a2e'); R(W[0] - 1, W[1] - (versa ? 4 : 1), 1, 6, '#e85a50'); R(W[0] - 1, W[1] - (versa ? 5 : 2), 3, 1, '#f4f0ea');   // il termo
  R(W2[0] - 1, W2[1] - 3, 3, 4, '#f4f0ea'); p(W2[0] - 1, W2[1] - 3, '#ffffff');                                                // i bicchierini
  if (versa) { p(W[0] + 2, W[1] - 4, '#5a3014'); p(W[0] + 3, W[1] - 3, '#5a3014'); }                                         // il tinto che scende
};
const tinteroPosa = (s, g, s2, g2) => ({ ...IN_PIEDI, spalla: s, gomito: g, spalla2: s2, gomito2: g2 });
/* ── l'abuela ── */
const ABUELA = aspetto('#d8a080', '#b8b8c0', '#c84a7a', '#c84a7a', ['..hhh..', '.hhhhh.', 'hhhssss', 'hhhsses', 'hhhssss', 'hhhssss', '..sss..']);
const crocchia = ({ R, x0, y0 }) => { R(x0 - 1, y0 - 1, 3, 3, '#a8a8b0'); R(x0, y0 - 1, 1, 1, '#d0d0d8'); };
const fiori = ({ p, S, P }) => { for (let j = S[1] + 1; j < P[1] + 6; j += 3) for (let i = -2; i <= 2; i += 2) p(S[0] + i + (j % 2), j, j % 6 ? '#ffe070' : '#ffffff'); };
const annaffiatoio = (versa) => ({ R, p, W }) => {
  R(W[0], W[1] - 2, 4, 4, '#3a9a5a'); R(W[0], W[1] - 2, 4, 1, '#5aba7a');
  for (let i = 1; i <= 3; i++) p(W[0] + 3 + i, W[1] - 1 - i + (versa ? 2 : 0), '#2a7a4a');                                 // il beccuccio
  if (versa) for (let i = 0; i < 3; i++) p(W[0] + 8, W[1] + 2 + i * 2, '#8ac8ff');                                       // l'acqua sui gerani
};
const con = (...f) => (a) => f.forEach((g) => g(a));
export const SPRITE_PERSONAGGI = {
  tintero: {
    fermo: [personaggio(TINTERO, tinteroPosa(20, 30, 40, 50), con(righe, gorra, termo(false))), personaggio(TINTERO, { ...tinteroPosa(20, 30, 40, 50), y: 2 }, con(righe, gorra, termo(false)))],
    fa: personaggio(TINTERO, tinteroPosa(70, 30, 55, 40), con(righe, gorra, termo(true))),
  },
  abuela: {
    fermo: [personaggio(ABUELA, tinteroPosa(45, 40, -6, 20), con(fiori, crocchia, annaffiatoio(false))), personaggio(ABUELA, tinteroPosa(55, 35, -6, 20), con(fiori, crocchia, annaffiatoio(true)))],
    fa: personaggio(ABUELA, tinteroPosa(80, 5, -6, 20), con(fiori, crocchia, annaffiatoio(false))),
  },
};

/* ── il perro criollo: c caramello, C chiaro, w bianco, k scuro (naso, zampe), e occhio, t lingua ── */
const COLORI_PERRO = { c: '#c8843c', C: '#e8b070', w: '#f4ecdc', k: '#2a1a14', e: '#1a1010', t: '#e86070', d: '#9a5e28' };
function cuoci(righe) {
  const h = righe.length + 2, w = Math.max(...righe.map((r) => r.length)) + 2;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  const pieno = (i, j) => j >= 0 && j < righe.length && i >= 0 && !!COLORI_PERRO[righe[j][i]];
  for (let j = -1; j <= righe.length; j++) for (let i = -1; i <= w - 2; i++) {
    const col = pieno(i, j) ? COLORI_PERRO[righe[j][i]] : (pieno(i - 1, j) || pieno(i + 1, j) || pieno(i, j - 1) || pieno(i, j + 1)) ? CONTORNO : null;
    if (col) { x.fillStyle = col; x.fillRect(i + 1, j + 1, 1, 1); }
  }
  return c;
}
const PERRO = {
  dorme: ['.............', '.............', '.............', '....dcccc....', '..dcCCCCccce.', '.ccccccccccck', '..dcccccccc..'],
  seduto: [
    ['.......dc....', '......cCcc...', '......cCeCck.', 'c.....cCCwt..', '.c...ccCw....', '..c.ccCCw....', '..cccCCcw....', '...ccc.cc....', '...kk..kk....'],
    ['.......dc....', '......cCcc...', '......cCeCck.', '......cCCwt..', 'c....ccCw....', '.ccccccCCw...', '...ccCCcw....', '...ccc.cc....', '...kk..kk....'],
  ],
  trotto: [
    ['..........dc..', '.........cCcc.', 'c........cCeCk', '.c......ccCCw.', '..cccccccccw..', '..cCCCCCCcc...', '..ccwwwwccc...', '..c.c...c.c...', '..k.k...k.k...'],
    ['..........dc..', '.........cCcc.', '.c.......cCeCk', 'c.......ccCCw.', '.ccccccccccw..', '..cCCCCCCcc...', '..ccwwwwccc...', '...cc...cc....', '...kk...kk....'],
  ],
  abbaia: ['..........dc..', '.........cCcc.', 'c........cCeCk', '.c......ccCCwt', '..cccccccccwt.', '..cCCCCCCcc...', '..ccwwwwccc...', '..c.c...c.c...', '..k.k...k.k...'],
};
const due = (r) => { const c = cuoci(r); return { 1: c, '-1': specchia(c) }; };
export const SPRITE_PERRO = {
  dorme: due(PERRO.dorme), seduto: PERRO.seduto.map(due), trotto: PERRO.trotto.map(due), abbaia: due(PERRO.abbaia),
};
