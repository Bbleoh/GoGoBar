/* Il livello intero si disegna una volta sola su una tela grande: le masse piene dipinte (arte/muri.js:
   mattoni, intonaco, lastra di cemento, edera, graffiti...), le grate d'acciaio, i ferri d'armatura,
   e un contorno scuro di 1 px attorno a tutto (come i personaggi). */
import { T } from '../motore/mondo.js';
import { dipingiMuri } from './muri.js';

export function casuale(seme) {                     // PRNG deterministico: stesso livello = stessi pixel
  let s = seme >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
}

const C = {
  mattone: ['#7a3424', '#9c4a30', '#b0583a', '#c2694a'], malta: '#8d7f72', malta2: '#a89a8c',
  cemento: ['#7f7f78', '#9e9e96', '#bdbdb5', '#d6d6cf'], tattile: '#f2c200', tattile2: '#b88f00',
  acciaio: ['#16323b', '#2e5e6e', '#4a8394', '#7fb2c0'], ferro: ['#3b3530', '#6b5f55', '#9a8b7c'],
  ombra: 'rgba(10,8,14,0.35)', contorno: '#1a1216',
};

function px(ctx, x, y, col, w = 1, h = 1) { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); }

/* Piattaforma: grata d'acciaio blu-petrolio come la reticolare del tetto delle stazioni */
function piattaforma(ctx, ox, oy, cx) {
  for (let x = 0; x < T; x++) {
    px(ctx, ox + x, oy, C.acciaio[3]);
    px(ctx, ox + x, oy + 1, C.acciaio[2]);
    px(ctx, ox + x, oy + 2, C.acciaio[1]);
    px(ctx, ox + x, oy + 5, C.acciaio[0]);
    // diagonali della reticolare
    const d = (x + cx * T) % 8;
    px(ctx, ox + x, oy + 3 + (d < 4 ? 0 : 1), d === 0 || d === 4 ? C.acciaio[2] : 'rgba(0,0,0,0)');
    if (d === 0) { px(ctx, ox + x, oy + 3, C.acciaio[1]); px(ctx, ox + x, oy + 4, C.acciaio[1]); }
  }
}

/* Spine: ferri d'armatura arrugginiti che spuntano dal cemento rotto */
function spine(ctx, ox, oy, cx, rnd) {
  for (let x = 0; x < T; x++) { px(ctx, ox + x, oy + T - 3, C.cemento[1]); px(ctx, ox + x, oy + T - 2, C.cemento[0]); px(ctx, ox + x, oy + T - 1, C.cemento[0]); }
  for (let i = 0; i < 4; i++) {
    const x = 1 + i * 4 + Math.floor(rnd() * 2), alto = 7 + Math.floor(rnd() * 5), piega = rnd() < 0.5 ? -1 : 1;
    for (let y = 0; y < alto; y++) {
      const xx = x + (y > alto - 3 ? piega : 0);
      px(ctx, ox + xx, oy + T - 3 - y, y > alto - 2 ? C.ferro[2] : C.ferro[1]);
      px(ctx, ox + xx + 1, oy + T - 3 - y, C.ferro[0]);
    }
  }
}

export function disegnaLivello(m, { seme = 7, graffiti = [] } = {}) {
  const tela = document.createElement('canvas');
  tela.width = m.larghezza; tela.height = m.altezza;
  const ctx = tela.getContext('2d');
  const rnd = casuale(seme);
  const decora = dipingiMuri(ctx, m, { seme, graffiti });
  for (let cy = 0; cy < m.a; cy++) for (let cx = 0; cx < m.l; cx++) {
    const t = m.tipo(cx, cy), ox = cx * T, oy = cy * T;
    if (t === 2) piattaforma(ctx, ox, oy, cx);
    else if (t === 3) spine(ctx, ox, oy, cx, rnd);
  }
  // contorno scuro di 1 px attorno alle masse piene (come i personaggi)
  const img = ctx.getImageData(0, 0, tela.width, tela.height), d = img.data, w = tela.width;
  const pieno_ = (x, y) => d[(y * w + x) * 4 + 3] > 200;
  const bordo = [];
  for (let y = 1; y < tela.height - 1; y++) for (let x = 1; x < w - 1; x++)
    if (!pieno_(x, y) && (pieno_(x + 1, y) || pieno_(x - 1, y) || pieno_(x, y + 1) || pieno_(x, y - 1))) bordo.push(x, y);
  ctx.fillStyle = C.contorno;
  for (let i = 0; i < bordo.length; i += 2) ctx.fillRect(bordo[i], bordo[i + 1], 1, 1);
  decora(ctx);                                          // erbacce e foglie che spuntano nell'aria, senza contorno
  return tela;
}
