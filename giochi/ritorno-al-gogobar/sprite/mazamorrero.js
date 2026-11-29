/* ════════════════════════════════════════════════════════════════
   IL MAZAMORRERO del Centro de la Moda, alla fine del livello 1: il venditore paisa di mazamorra
   (sombrero aguadeño, baffi, camicia bianca, il carriel a tracolla) col suo carretto: l'ombrellone a spicchi,
   la cantina d'alluminio della mazamorra, le panelitas, i bicchieri, la scritta MAZAMORRA sul fianco.
   Lo stesso rig di Vito e dei passeggeri (sprite/vito.js), col cappello disegnato sopra.
   Guarda a sinistra (da dove arriva Vito). SPRITE_MAZAMORRERO = { mescola: [2 frame], offre }, CARRETTO (canvas).
════════════════════════════════════════════════════════════════ */
import { framePosa, scheletro, POSA_BASE } from './vito.js';
import { scrivi } from '../arte/scena.js';

const CONTORNO = '#1b1426';
const PAISA = {
  colori: { capelli: '#2a1c16', capelliLuce: '#4a3226', pelle: '#c48a66', pelleOmbra: '#9e6a4e', barba: '#1e1410', maglia: '#f2eee2', magliaOmbra: '#c8c2b0',
            pantalone: '#3e3a44', pantaloneLuce: '#4e4a56', pantaloneOmbra: '#2c2a32' },
  rampe: { capelli: ['#140c0a', '#1e1410', '#2a1c16', '#4a3226'], barba: ['#0c0806', '#140c0a', '#1e1410', '#3a2a20'],
           maglia: ['#a8a290', '#c8c2b0', '#f2eee2', '#ffffff'], pantalone: ['#1e1c24', '#2c2a32', '#3e3a44', '#4e4a56'] },
  testa: ['.hhhh..', 'hhhhhh.', 'hhhssss', 'hhhsses', 'hhhssss', 'hhsbbbs', '.hsssss'],
};
// le pose: rimesta la mazamorra (due frame) e porge il bicchiere col braccio teso
const POSE = {
  mescola: [{ lean: 3, spalla: 48, gomito: 46, spalla2: -6, gomito2: 24 }, { lean: 3, spalla: 34, gomito: 66, spalla2: -6, gomito2: 24 }],
  offre: { lean: 2, spalla: 84, gomito: 4, spalla2: -6, gomito2: 24 },
};

function inTela(img) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').putImageData(img, 0, 0); return c; }
function specchia(c) {
  const s = document.createElement('canvas'); s.width = c.width; s.height = c.height;
  const x = s.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); return s;
}
/* il contorno scuro attorno ai pixel nuovi (pixel = Set di "x,y"), solo dove la tela è vuota */
function contorna(x, w, h, pixel) {
  const d = x.getImageData(0, 0, w, h).data, vuoto = (i, j) => i < 0 || j < 0 || i >= w || j >= h || d[(j * w + i) * 4 + 3] < 40;
  x.fillStyle = CONTORNO;
  for (const k of pixel) { const [i, j] = k.split(',').map(Number); for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (vuoto(i + di, j + dj) && !pixel.has(`${i + di},${j + dj}`)) x.fillRect(i + di, j + dj, 1, 1); }
}
function venditore(posa) {
  const c = inTela(framePosa(posa, { personaggio: PAISA, luce: 'sole' })), x = c.getContext('2d');
  const k = scheletro({ ...POSA_BASE, ...posa }), x0 = Math.round(k.H[0] - 3), y0 = Math.round(k.H[1] - 3.5);
  const nuovi = new Set(), p = (i, j, col) => { x.fillStyle = col; x.fillRect(i, j, 1, 1); nuovi.add(`${i},${j}`); };
  // il carriel: la borsa di cuoio sul fianco di dietro, con la tracolla che scende dalla spalla
  for (let s = 0; s <= 8; s++) p(Math.round(k.S[0] + 1 - s * 0.45), Math.round(k.S[1] + 1 + s), '#5a3418');
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) p(Math.round(k.P[0]) - 5 + i, Math.round(k.P[1]) - 2 + j, j === 0 ? '#a8703a' : i === 0 ? '#5a3418' : '#7e4c24');
  // il sombrero aguadeño: la cupola color paglia chiara col nastro nero, la tesa larga
  for (let i = 2; i <= 4; i++) p(x0 + i, y0 - 3, '#efe6cc');
  for (let j = -2; j <= -1; j++) for (let i = 1; i <= 5; i++) p(x0 + i, y0 + j, i === 1 ? '#cfc4a4' : '#efe6cc');
  for (let i = 1; i <= 5; i++) p(x0 + i, y0, '#1e1a18');
  for (let i = -2; i <= 8; i++) p(x0 + i, y0 + 1, i < 1 ? '#cfc4a4' : '#f8f2de');
  contorna(x, c.width, c.height, nuovi);
  return specchia(c);
}
export const SPRITE_MAZAMORRERO = { mescola: POSE.mescola.map(venditore), offre: venditore(POSE.offre) };
// dove ha la mano che porge (rispetto ai piedi, guardando a sinistra): per far partire il bicchiere da lì
export const MANO_OFFRE = (() => { const k = scheletro({ ...POSA_BASE, ...POSE.offre }); return { dx: -(k.b1.W[0] - 15), dy: k.b1.W[1] - 30 }; })();

/* il carretto: largo 46, alto 48 (l'ombrellone compreso); i piedi (le ruote) sulla riga in basso */
export const CARRETTO = (() => {
  const W = 46, H = 48, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), nuovi = new Set();
  const R = (i, j, w, h, col) => { x.fillStyle = col; x.fillRect(i, j, w, h); for (let a = i; a < i + w; a++) for (let b = j; b < j + h; b++) nuovi.add(`${a},${b}`); };
  // l'ombrellone a spicchi (giallo, blu, rosso, come i parasoles della calle) sul palo
  R(22, 6, 1, 24, '#6a6a70');
  const spicchi = ['#f2c21a', '#2a62c8', '#d8342a', '#f2c21a', '#2a62c8', '#d8342a'];
  for (let j = 0; j < 8; j++) {
    const mezza = Math.round(6 + j * 2.4);
    for (let i = -mezza; i <= mezza; i++) {
      const s = Math.min(5, Math.floor((i + mezza) / (2 * mezza + 1) * 6));
      R(22 + i, 1 + j, 1, 1, j === 7 ? '#00000000' : spicchi[s]);
    }
  }
  for (let i = -23; i <= 23; i += 4) R(22 + i, 8, 2, 1, '#f4efe0');                 // la frangia bianca
  R(21, 0, 3, 1, '#6a6a70');
  // la cassa di legno coi listelli, il bordo chiaro, la scritta su un pannello bianco
  R(2, 28, 42, 12, '#a8743c'); R(2, 28, 42, 1, '#d09a5a');
  for (let j = 31; j < 40; j += 3) R(2, j, 42, 1, '#8a5a2a');
  R(4, 30, 38, 8, '#f4efe0'); scrivi(x, 'MAZAMORRA', 5, 31, '#c0302a');
  R(0, 30, 3, 1, '#6a4a2a'); R(0, 30, 1, 4, '#6a4a2a');                              // la maniglia per spingerlo
  // la cantina d'alluminio della mazamorra, col coperchio e la luce di lato
  R(8, 14, 13, 14, '#b8bec6'); R(9, 14, 3, 14, '#eef0f2'); R(18, 14, 3, 14, '#8a9098');
  R(10, 11, 9, 3, '#c8ccd2'); R(12, 9, 5, 2, '#8a9098'); R(13, 8, 3, 1, '#5a5e66'); R(7, 18, 1, 3, '#5a5e66'); R(21, 18, 1, 3, '#5a5e66');
  // le panelitas in una cesta, i bicchieri impilati
  R(25, 22, 10, 6, '#c8a060'); R(25, 22, 10, 1, '#e0c080');
  for (let i = 0; i < 4; i++) R(26 + i * 2, 20 + (i % 2), 2, 2, i % 2 ? '#b0702a' : '#d89a48');
  R(37, 20, 4, 8, '#f6f1e4'); R(37, 20, 4, 1, '#ffffff'); R(40, 21, 1, 7, '#cfc8b8');
  // il telaio e le ruote di bicicletta, coi raggi
  R(4, 40, 38, 2, '#3a3a40');
  for (const cx of [10, 36]) {
    for (let a = 0; a < 24; a++) { const an = a / 24 * Math.PI * 2; R(Math.round(cx + Math.cos(an) * 4), Math.round(43 + Math.sin(an) * 4), 1, 1, '#2a2a30'); }
    R(cx - 3, 43, 7, 1, '#9a9aa4'); R(cx, 40, 1, 7, '#9a9aa4'); R(cx, 43, 1, 1, '#d8d8e0');
  }
  contorna(x, W, H, nuovi);
  return c;
})();
