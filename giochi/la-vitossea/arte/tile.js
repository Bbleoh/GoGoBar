/* Il livello intero si disegna una volta sola su una tela grande: le masse piene dipinte (arte/muri.js:
   mattoni, intonaco, lastra di cemento, edera, graffiti...), le grate d'acciaio, i ferri d'armatura,
   e un contorno scuro di 1 px attorno a tutto (come i personaggi). */
import { T } from '../motore/mondo.js';
import { dipingiMuri } from './muri.js';
import { scrivi } from './scena.js';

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

/* Telone di una bancarella: strisce di due colori viste un po' dall'alto, la frangia a smerli davanti,
   l'ombra sotto e un palo a ogni capo che scende fino a terra. I colori cambiano da un telone all'altro. */
const TELONI = [['#e8473c', '#f4efe2'], ['#2f7bd6', '#f4efe2'], ['#3aa85a', '#f4e27a'], ['#f08a24', '#f4efe2'], ['#8a4fd6', '#f4c0e0']];
function telone(ctx, ox, oy, cx, cy, m) {
  const eT = (x) => m.righe[cy] && m.righe[cy][x] === 't';
  let inizio = cx; while (eT(inizio - 1)) inizio--;
  const [c1, c2] = TELONI[(inizio * 7 + cy * 3) % TELONI.length];
  const scuro = (h, k) => { const n = parseInt(h.slice(1), 16), f = (v) => Math.round(v * k); return `rgb(${f(n >> 16 & 255)},${f(n >> 8 & 255)},${f(n & 255)})`; };
  for (let x = 0; x < T; x++) {
    const gx = cx * T + x, c = Math.floor(gx / 3) % 2 ? c1 : c2;
    px(ctx, ox + x, oy, scuro(c, 1));                                // il piano del telone, alla luce
    px(ctx, ox + x, oy + 1, scuro(c, 0.92));
    px(ctx, ox + x, oy + 2, scuro(c, 0.78));                         // la piega del bordo
    px(ctx, ox + x, oy + 3, scuro(c, 0.86));                         // la frangia davanti
    if (gx % 4 !== 3) px(ctx, ox + x, oy + 4, scuro(c, 0.7));          // gli smerli
    if (gx % 4 === 1) px(ctx, ox + x, oy + 5, scuro(c, 0.6));
  }
  // i pali ai capi del telone, fino al primo pieno sotto
  for (const [capo, x] of [[!eT(cx - 1), ox + 1], [!eT(cx + 1), ox + T - 2]]) {
    if (!capo) continue;
    for (let y = oy + 4; y < m.altezza && m.tipo(Math.floor(x / T), Math.floor(y / T)) !== 1; y++) px(ctx, x, y, y % 5 === 0 ? '#5a5f6c' : '#3e424e');
  }
}

/* Cartello del Metro: pannello blu con le scritte bianche, appeso a due fili. Le frecce e i tasti
   ([Z], [Q]...) sono disegnati apposta; il resto col micro font. c = { x, y, righe: ['[←][→] CAMINAR', ...], tinta }
   tinta 'moda': lo striscione magenta del Centro de la Moda (l'arrivo del livello 1). */
const TINTE = {
  metro: { pannello: '#1f5fa8', luce: '#3d7fd0', ombra: '#174a86', bordo: '#10213a', tasto: '#1f5fa8', fondoTasto: '#b8c8e0' },
  moda:  { pannello: '#a8327a', luce: '#d0559c', ombra: '#7e2058', bordo: '#2a0c20', tasto: '#a8327a', fondoTasto: '#e8b8d4' },
};
const FRECCE = {
  '←': ['00100', '01000', '11111', '01000', '00100'], '→': ['00100', '00010', '11111', '00010', '00100'],
  '↑': ['00100', '01110', '10101', '00100', '00100'], '↓': ['00100', '00100', '10101', '01110', '00100'],
};
function pezziRiga(riga) {                         // [{ tasto: 'Z' } | { testo: 'SALTAR' }]
  const out = []; let i = 0;
  while (i < riga.length) {
    if (riga[i] === '[') { const j = riga.indexOf(']', i); out.push({ tasto: riga.slice(i + 1, j) }); i = j + 1; }
    else { let j = i; while (j < riga.length && riga[j] !== '[') j++; out.push({ testo: riga.slice(i, j) }); i = j; }
  }
  return out;
}
/* disegna un carattere (le frecce 5×5, il resto col micro font 3×5) e restituisce di quanto andare avanti */
function glifo(ctx, ch, x, y, col) {
  if (FRECCE[ch]) { FRECCE[ch].forEach((r, j) => { for (let i = 0; i < 5; i++) if (r[i] === '1') px(ctx, x + i, y + j, col); }); return 6; }
  scrivi(ctx, ch, x, y, col);
  return 4;
}
const larghezzaGlifo = (ch) => (FRECCE[ch] ? 6 : 4);
function larghezzaPezzo(p) {
  if (p.tasto) return [...p.tasto].reduce((s, ch) => s + larghezzaGlifo(ch), 0) + 3 + 2;
  return [...p.testo].reduce((s, ch) => s + larghezzaGlifo(ch), 0);
}
function cartello(ctx, c) {
  const righe = c.righe.map(pezziRiga);
  const w = Math.max(...righe.map((r) => r.reduce((s, p) => s + larghezzaPezzo(p), 0))) + 7, h = righe.length * 10 + 4;
  const x0 = Math.round(c.x - w / 2), y0 = c.y, tt = TINTE[c.tinta || 'metro'];
  // fili che lo appendono
  px(ctx, x0 + 3, y0 - 8, '#2a2e38', 1, 8); px(ctx, x0 + w - 4, y0 - 8, '#2a2e38', 1, 8);
  px(ctx, x0 - 1, y0 - 1, tt.bordo, w + 2, h + 2);                   // contorno scuro
  px(ctx, x0, y0, tt.pannello, w, h);
  px(ctx, x0, y0, tt.luce, w, 1); px(ctx, x0, y0, tt.luce, 1, h);     // luce in alto a sinistra
  px(ctx, x0, y0 + h - 1, tt.ombra, w, 1); px(ctx, x0 + w - 1, y0, tt.ombra, 1, h);
  righe.forEach((r, j) => {
    let x = x0 + 4; const y = y0 + 4 + j * 10;
    for (const p of r) {
      if (p.tasto) {                                                 // il tasto: un tastino bianco con la lettera blu
        const tw = larghezzaPezzo(p) - 2;
        px(ctx, x, y - 2, '#ffffff', tw, 9); px(ctx, x, y + 6, tt.fondoTasto, tw, 1);
        let gx = x + 2; for (const ch of p.tasto) gx += glifo(ctx, ch, gx, y, tt.tasto);
        x += tw + 2;
      } else { for (const ch of p.testo) x += glifo(ctx, ch, x, y, '#ffffff'); }
    }
  });
}

/* i muri finti: tolti dalla tela del livello e messi su una tela a parte, che il gioco disegna davanti a Vito
   e fa sparire quando Vito ci entra. zone = rettangoli (px) dei gruppi di muri finti attaccati tra loro */
function estraiFinti(ctx, m) {
  const zone = [], visto = new Uint8Array(m.l * m.a);
  for (let cy = 0; cy < m.a; cy++) for (let cx = 0; cx < m.l; cx++) {
    if (!m.eFinto(cx, cy) || visto[cy * m.l + cx]) continue;
    let x0 = cx, y0 = cy, x1 = cx, y1 = cy; const coda = [[cx, cy]]; visto[cy * m.l + cx] = 1;
    while (coda.length) {
      const [x, y] = coda.pop();
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (m.eFinto(nx, ny) && !visto[ny * m.l + nx]) { visto[ny * m.l + nx] = 1; coda.push([nx, ny]); }
      }
    }
    zone.push({ x0: x0 * T, y0: y0 * T, x1: (x1 + 1) * T, y1: (y1 + 1) * T, alfa: 1 });
  }
  if (!zone.length) return { tela: null, zone };
  const tela = document.createElement('canvas'); tela.width = m.larghezza; tela.height = m.altezza;
  const x = tela.getContext('2d');
  for (let cy = 0; cy < m.a; cy++) for (let cx = 0; cx < m.l; cx++) if (m.eFinto(cx, cy)) {
    x.drawImage(ctx.canvas, cx * T, cy * T, T, T, cx * T, cy * T, T, T);
    ctx.clearRect(cx * T, cy * T, T, T);
  }
  return { tela, zone };
}

export function disegnaLivello(m, { seme = 7, graffiti = [], cartelli = [] } = {}) {
  const tela = document.createElement('canvas');
  tela.width = m.larghezza; tela.height = m.altezza;
  const ctx = tela.getContext('2d');
  const rnd = casuale(seme);
  const decora = dipingiMuri(ctx, m, { seme, graffiti });
  for (let cy = 0; cy < m.a; cy++) for (let cx = 0; cx < m.l; cx++) {
    const t = m.tipo(cx, cy), ox = cx * T, oy = cy * T;
    if (t === 2) (m.righe[cy][cx] === 't' ? telone : piattaforma)(ctx, ox, oy, cx, cy, m);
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
  for (const c of cartelli) cartello(ctx, c);
  const finti = estraiFinti(ctx, m);
  return { tela, finti };
}
