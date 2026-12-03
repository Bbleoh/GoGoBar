/* ════════════════════════════════════════════════════════════════
   SCENA: le cose vere di Medellín su cui si cammina, disegnate con profondità.
   Il gioco è piatto (2D), ma ogni massa mostra la faccia di sopra che va indietro e il fianco
   destro in ombra (proiezione obliqua): luce dall'alto a sinistra.

   Linguaggio visivo (sempre lo stesso, così si legge al volo):
     pieno         marciapiede e asfalto, case e torri di mattone o dipinte, buseta, carretto, tanque
     attraversabile (ci si sale da sotto)  toldo dei negozi, balcone, tettoia del paradero,
                   bordo del cartellone, chioma del guayacán, ombrellone del carretto
     fa male       ferri d'armatura sulle case in obra negra, vetri rotti in cima ai muri
   Ogni oggetto: stampa(griglia, o) mette le sue collisioni; disegna(ctx, o, rnd) lo disegna.
   Coordinate degli oggetti in tile: x = colonna di sinistra, y = riga più bassa (la base).
════════════════════════════════════════════════════════════════ */
import { T } from '../motore/mondo.js';
import { casuale } from './tile.js';

export const PROF = { dx: 4, dy: 6 };          // la faccia di dietro sta 4 px a destra e 6 px più su

const P = {
  marciapiede: ['#9a958c', '#b9b3a8', '#d8d2c6', '#efe9dd'], cordolo: ['#6f6a62', '#8e887e', '#c7c1b5'],
  asfalto: ['#2b2a30', '#38373e', '#47464e'], striscia: '#ffd23f',
  mattone: ['#8e3417', '#b5481f', '#d95f2c', '#f2834a'], malta: '#c9a58a',
  rejas: '#17181d', vetro: ['#2f5574', '#4f86b0', '#9fd8ff'], luce: '#ffd88a',
  facciate: [['#ffcf3f', '#f0b01c'], ['#33c9c0', '#22a39c'], ['#ff7a3d', '#e05e22'], ['#ff6fa0', '#e04f82'],
             ['#7a6cff', '#5d4fe0'], ['#6fd65a', '#4fb53d'], ['#4fb8ff', '#2f96e0'], ['#fff1d6', '#e8d6b4']],
  toldi: [['#e8322a', '#fff6e6'], ['#16a34a', '#fff6e6'], ['#2563eb', '#ffd23f'], ['#ff7a00', '#fff6e6'], ['#9333ea', '#ffe14d']],
  ferro: ['#2a2622', '#5a4a3e', '#8c7360'], vetriRotti: ['#2f8f5a', '#7fd6a8', '#8a5a2a', '#e6f7ef'],
  verde: ['#0b6b2a', '#18923d', '#3cc45a'], guayacan: { giallo: ['#e09b00', '#ffc400', '#fff07a'], rosa: ['#c2337a', '#ff5fb0', '#ffb3dc'] },
  tronco: ['#3b2619', '#5a3b26'], nero: '#14151a',
};

/* ── utilità di disegno ── */
const px = (c, x, y, col, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
function scurisci(hex, k) { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16 & 255)},${f(n >> 8 & 255)},${f(n & 255)})`; }
/* parallelogramma della faccia di sopra: dal bordo davanti (y) indietro di PROF */
function facciaSopra(c, x0, x1, y, col, colBordo) {
  for (let k = 0; k <= PROF.dy; k++) {
    const sx = Math.round((k / PROF.dy) * PROF.dx);
    px(c, x0 + sx, y - k, k === PROF.dy ? colBordo : col, x1 - x0, 1);
  }
}
/* fianco destro in ombra */
function fianco(c, x, y0, y1, col) {
  for (let k = 1; k <= PROF.dx; k++) { const sy = Math.round((k / PROF.dx) * PROF.dy); px(c, x + k - 1, y0 - sy, col, 1, y1 - y0); }
}

/* ── micro font 3×5 per le insegne ── */
export const FONT = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100',
  G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
  M: '101111111101101', N: '110101101101101', 'Ñ': '111000110101101', O: '010101101101010', P: '110101110100100', Q: '010101101111011',
  R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101',
  X: '101101010101101', Y: '101101010010010', Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111',
  3: '110001010001110', 4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111',
  9: '111101111001110', $: '011110010011110', '.': '000000000000010', '-': '000000111000000', ' ': '000000000000000', '!': '010010010000010',
  '/': '001001010100100', ':': '000010000010000', ',': '000000000010100', '+': '000010111010000', '?': '110001010000010', "'": '010010000000000', '<': '001010100010001', '>': '100010001010100',
};
export function scrivi(c, testo, x, y, col) {
  let cx = x;
  for (const ch of testo.toUpperCase()) {
    const g = FONT[ch] || FONT[' '];
    for (let i = 0; i < 15; i++) if (g[i] === '1') px(c, cx + (i % 3), y + Math.floor(i / 3), col);
    cx += 4;
  }
  return cx - x;
}
export const larghezzaTesto = (t) => t.length * 4 - 1;

/* graffito: un tag a lettere tonde, due colori e contorno nero */
export function graffito(c, rnd, gx, gy, w, h) {
  const colori = ['#ff2e88', '#ffe100', '#00e0ff', '#7dff3a', '#ff7b00', '#b45cff', '#ffffff', '#ff3d3d'];
  const c1 = colori[Math.floor(rnd() * colori.length)], c2 = colori[Math.floor(rnd() * colori.length)];
  const n = Math.max(2, Math.floor(w / 7));
  for (let l = 0; l < n; l++) {
    const lx = gx + l * 7, ly = gy + Math.floor(rnd() * 3) - 1, lh = h - Math.floor(rnd() * 3);
    px(c, lx - 1, ly - 1, '#111', 8, lh + 2);
    px(c, lx, ly, c1, 6, lh);
    px(c, lx + 1, ly + Math.floor(lh / 2), c2, 4, Math.ceil(lh / 2) - 1);
    px(c, lx + 2 + Math.floor(rnd() * 2), ly + 2, '#111', 1, Math.max(1, lh - 5));
    px(c, lx + 1, ly + 1, '#ffffff', 1, 1);
  }
  if (rnd() < 0.5) for (let k = 0; k < 3; k++) px(c, gx + rnd() * w, gy + h + 1 + rnd() * 3, c1);   // colature
}

/* ── OGGETTI ───────────────────────────────────────────────────────── */
const stampaRett = (g, x0, y0, x1, y1, ch) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (g[y] && x >= 0 && x < g[y].length) g[y][x] = ch; };

export const OGGETTI = {
  /* casa o torre: piena, si cammina sul tetto, si salta sui fianchi.
     o: { x, y, w, h, colore?: indice facciata o 'mattone', insegna?: testo del negozio al piano terra, graffiti? } */
  edificio: {
    stampa: (g, o) => stampaRett(g, o.x, o.y - o.h + 1, o.x + o.w - 1, o.y, '#'),
    disegna(c, o, rnd) {
      const x0 = o.x * T, x1 = (o.x + o.w) * T, top = (o.y - o.h + 1) * T, base = (o.y + 1) * T;
      const mattone = o.colore === 'mattone' || o.colore === undefined;
      const [chiaro, scuro] = mattone ? [P.mattone[2], P.mattone[1]] : P.facciate[o.colore % P.facciate.length];
      fianco(c, x1, top + 2, base, scurisci(mattone ? P.mattone[1] : scuro, 0.62));
      px(c, x0, top, chiaro, x1 - x0, base - top);
      if (mattone) {
        for (let y = top; y < base; y++) for (let x = x0; x < x1; x++) {
          const fila = Math.floor(y / 4), giunto = y % 4 === 3 || (x + (fila % 2) * 4) % 8 === 7;
          if (giunto) px(c, x, y, P.malta);
          else if (((x >> 3) * 31 + fila * 17) % 5 === 0) px(c, x, y, P.mattone[3]);
          else if (((x >> 3) * 13 + fila * 7) % 6 === 0) px(c, x, y, P.mattone[1]);
        }
      } else for (let y = top; y < base; y += 6) if ((y >> 1) % 7 === 0) px(c, x0, y, scuro, x1 - x0, 1);   // intonaco un po' sporco
      px(c, x0, top, scurisci(chiaro, 1.15), 2, base - top);                     // spigolo in luce
      // finestre con le rejas, un piano ogni 3 tile
      const piani = Math.floor(o.h / 3);
      for (let p = 0; p < piani; p++) {
        const py = top + p * 3 * T + 10;
        if (o.insegna && p === piani - 1) continue;
        for (let fx = x0 + 10; fx + 14 < x1 - 4; fx += 26) {
          const acceso = rnd() < 0.3;
          px(c, fx - 1, py - 1, P.rejas, 16, 21);
          px(c, fx, py, acceso ? P.luce : P.vetro[1], 14, 19);
          px(c, fx, py, acceso ? '#ffe9b8' : P.vetro[2], 14, 2);
          for (let r = 0; r < 14; r += 3) px(c, fx + r, py - 1, P.rejas, 1, 21);
          px(c, fx - 1, py + 9, P.rejas, 16, 1);
          px(c, fx - 2, py + 20, scurisci(chiaro, 0.7), 18, 2);                  // davanzale
        }
      }
      // piano terra: negozio con l'insegna e la saracinesca, o un muro con un graffito
      if (o.insegna) {
        const iy = base - 3 * T + 4, iw = larghezzaTesto(o.insegna) + 8;
        px(c, x0 + 6, iy, P.nero, iw, 11); px(c, x0 + 7, iy + 1, o.coloreInsegna || '#ffd23f', iw - 2, 9);
        scrivi(c, o.insegna, x0 + 10, iy + 3, P.nero);
        px(c, x0 + 6, iy + 14, '#4b5160', Math.min(x1 - x0 - 12, 60), base - iy - 14);
        for (let y = iy + 14; y < base; y += 2) px(c, x0 + 6, y, '#6f7686', Math.min(x1 - x0 - 12, 60), 1);
      } else if (o.graffiti !== false && o.w >= 4) graffito(c, rnd, x0 + 8, base - 26, Math.min(x1 - x0 - 16, 56), 16);
      // tetto: soletta di cemento con la faccia di sopra e il cornicione
      facciaSopra(c, x0, x1, top + 3, P.marciapiede[2], P.marciapiede[1]);
      px(c, x0, top + 3, P.marciapiede[3], x1 - x0, 1);
      px(c, x0, top + 4, P.marciapiede[0], x1 - x0, 2);
    },
  },

  /* marciapiede e strada: si stampano come '#', ma si disegnano col cordolo e l'asfalto */
  suolo: {
    stampa: (g, o) => stampaRett(g, o.x, o.y - o.h + 1, o.x + o.w - 1, o.y, '#'),
    disegna(c, o) {
      const x0 = o.x * T, x1 = (o.x + o.w) * T, top = (o.y - o.h + 1) * T, base = (o.y + 1) * T;
      fianco(c, x1, top + 2, base, P.cordolo[0]);
      px(c, x0, top, P.asfalto[1], x1 - x0, base - top);
      for (let y = top + 10; y < base; y += 3) for (let x = x0 + ((y * 7) % 5); x < x1; x += 9) px(c, x, y, P.asfalto[2]);
      facciaSopra(c, x0, x1, top + 2, P.marciapiede[2], P.marciapiede[1]);
      for (let x = x0 + 12; x < x1; x += 24) for (let k = 0; k <= PROF.dy; k++) px(c, x + Math.round(k / PROF.dy * PROF.dx), top + 2 - k, P.marciapiede[0]);   // giunti delle lastre
      px(c, x0, top + 2, P.marciapiede[3], x1 - x0, 1);
      px(c, x0, top + 3, P.cordolo[2], x1 - x0, 2); px(c, x0, top + 5, P.cordolo[1], x1 - x0, 3); px(c, x0, top + 8, P.cordolo[0], x1 - x0, 1);
      // striscia tattile gialla vicino ai bordi del marciapiede, solo se o.tattile
      if (o.tattile) for (let x = x0; x < x1; x += 2) px(c, x + 1, top, P.striscia);
    },
  },

  /* toldo del negozio: si attraversa da sotto. o: { x, y, w, colore } */
  toldo: {
    stampa: (g, o) => stampaRett(g, o.x, o.y, o.x + o.w - 1, o.y, '='),
    disegna(c, o) {
      const x0 = o.x * T - 2, x1 = (o.x + o.w) * T + 2, y = o.y * T + 3;
      const [a, b] = P.toldi[(o.colore || 0) % P.toldi.length];
      // telo inclinato: va indietro e in su verso il muro (la faccia di sopra), a strisce
      for (let k = 0; k <= PROF.dy + 2; k++) {
        const sx = Math.round((k / (PROF.dy + 2)) * PROF.dx);
        for (let x = x0; x < x1; x++) px(c, x + sx, y - k, ((x - x0) >> 3) % 2 ? b : a);
      }
      // bordo davanti con la frangia a smerlo
      for (let x = x0; x < x1; x++) {
        const col = ((x - x0) >> 3) % 2 ? b : a;
        px(c, x, y + 1, scurisci(col, 0.8), 1, 4);
        if ((x - x0) % 8 < 6) px(c, x, y + 5, scurisci(col, 0.7));
      }
      px(c, x0, y + 1, P.nero, x1 - x0, 1);
      // ombra sotto il toldo e i due paletti
      px(c, x0 + 1, y + 6, 'rgba(0,0,0,0.25)', x1 - x0 - 2, 3);
      if (o.pali) for (const pxx of [x0 + 2, x1 - 4]) px(c, pxx, y + 5, '#2a2c33', 2, (o.pali) * T - 5);
    },
  },

  /* balcone: soletta con la ringhiera, piante e panni. o: { x, y, w, lato: 1 se sporge a destra } */
  balcone: {
    stampa: (g, o) => stampaRett(g, o.x, o.y, o.x + o.w - 1, o.y, '='),
    disegna(c, o, rnd) {
      const x0 = o.x * T, x1 = (o.x + o.w) * T, y = o.y * T + 3;
      // ringhiera sul bordo di dietro (si vede dietro a Vito)
      for (let x = x0 + PROF.dx; x <= x1 + PROF.dx - 1; x += 3) px(c, x, y - PROF.dy - 12, P.rejas, 1, 12);
      px(c, x0 + PROF.dx, y - PROF.dy - 13, P.rejas, x1 - x0, 2);
      for (let k = 0; k < o.w * 2; k++) px(c, x0 + 4 + rnd() * (x1 - x0 - 8), y - PROF.dy - 5 - rnd() * 4, rnd() < 0.3 ? '#ff3d6e' : P.verde[1 + Math.floor(rnd() * 2)], 3, 3);
      fianco(c, x1, y + 1, y + 5, '#6f6a62');
      facciaSopra(c, x0, x1, y, P.marciapiede[2], P.marciapiede[1]);
      px(c, x0, y, P.marciapiede[3], x1 - x0, 1); px(c, x0, y + 1, P.cordolo[1], x1 - x0, 4); px(c, x0, y + 5, 'rgba(0,0,0,0.3)', x1 - x0, 2);
      // mensole sotto
      for (const mx of [x0 + 2, x1 - 5]) for (let k = 0; k < 6; k++) px(c, mx + Math.floor(k / 2), y + 5 + k, P.cordolo[0], 3 - Math.floor(k / 2), 1);
    },
  },

  /* buseta: ci si corre sopra. o: { x, y, w (6-8), scritta } — alta 3 tile */
  buseta: {
    stampa: (g, o) => stampaRett(g, o.x, o.y - 2, o.x + o.w - 1, o.y, '#'),
    disegna(c, o) {
      const x0 = o.x * T, x1 = (o.x + o.w) * T, top = (o.y - 2) * T + 2, base = (o.y + 1) * T - 6;
      fianco(c, x1, top + 4, base, '#9aa3ad');
      px(c, x0, top, '#f4f6f8', x1 - x0, base - top);                          // carrozzeria bianca
      px(c, x0, top + 22, '#16a34a', x1 - x0, 4); px(c, x0, top + 26, '#2563eb', x1 - x0, 3);   // fasce verde e blu
      px(c, x0, base - 6, '#cfd5db', x1 - x0, 6);
      for (let wx = x0 + 6; wx < x1 - 16; wx += 15) { px(c, wx, top + 6, '#1d3a57', 12, 13); px(c, wx + 1, top + 7, '#3d6d96', 4, 11); }   // finestrini
      px(c, x1 - 13, top + 5, '#1d3a57', 10, 15); px(c, x1 - 12, top + 6, '#5fa3d6', 3, 13);   // parabrezza
      px(c, x0 + 4, top + 2, P.nero, larghezzaTesto(o.scritta || 'ITAGUI') + 4, 7); scrivi(c, o.scritta || 'ITAGUI', x0 + 6, top + 3, '#ff9f1c');
      px(c, x1 - 3, base - 12, '#ffe066', 3, 3);                               // faro
      for (const rx of [x0 + 10, x1 - 22]) { px(c, rx, base - 4, P.nero, 13, 10); px(c, rx + 3, base - 1, '#6b7280', 7, 4); }   // ruote
      px(c, x0, base + 4, 'rgba(0,0,0,0.3)', x1 - x0, 2);
      // tetto con la faccia di sopra e il portapacchi
      facciaSopra(c, x0, x1, top, '#dfe3e8', '#c3c9d0');
      px(c, x0, top, '#ffffff', x1 - x0, 1);
      for (let k = 0; k < 4; k++) px(c, x0 + 8 + k, top - 3, '#ff3d2e');      // luci rosse sul bordo del tetto
      px(c, x1 - 12, top - 3, '#ff3d2e', 3, 1);
    },
  },

  /* carretto della frutta con l'ombrellone (l'ombrellone si attraversa). o: { x, y } — 2×2 */
  carretto: {
    stampa: (g, o) => { stampaRett(g, o.x, o.y - 1, o.x + 1, o.y, '#'); stampaRett(g, o.x - 1, o.y - 4, o.x + 2, o.y - 4, '='); },
    disegna(c, o, rnd) {
      const x0 = o.x * T, top = (o.y - 1) * T + 6, base = (o.y + 1) * T - 4;
      // ombrellone a spicchi
      const uy = (o.y - 4) * T + 4, ux0 = (o.x - 1) * T, ux1 = (o.x + 3) * T;
      px(c, x0 + T - 1, uy, '#3a3d45', 2, top - uy);
      for (let k = 0; k <= 5; k++) for (let x = ux0 + k; x < ux1 - k; x++) px(c, x + 2, uy - k + 4, ((x - ux0) >> 3) % 2 ? '#ffd23f' : '#e8322a');
      px(c, ux0, uy + 5, '#b3261f', ux1 - ux0, 1);
      // carretto: cassone di legno dipinto, frutta sopra (mango, papaya, mandarini)
      fianco(c, x0 + 2 * T, top + 2, base, '#7a3d12');
      px(c, x0, top, '#2f9e5a', 2 * T, base - top); px(c, x0, top, '#3fc06e', 2 * T, 2);
      scrivi(c, 'FRUTA', x0 + 6, top + 6, '#fff6e6');
      facciaSopra(c, x0, x0 + 2 * T, top, '#7a4a22', '#5c3618');
      for (let k = 0; k < 16; k++) px(c, x0 + 2 + rnd() * (2 * T - 6), top - 1 - rnd() * 5, ['#ffb000', '#ff7a1a', '#ff3d2e', '#9be04a', '#ffd23f'][Math.floor(rnd() * 5)], 3, 3);
      for (const rx of [x0 + 2, x0 + 2 * T - 10]) { px(c, rx, base - 2, P.nero, 8, 8); px(c, rx + 2, base, '#8a8f99', 4, 4); }
    },
  },

  /* tanque nero dell'acqua sui tetti. o: { x, y } — 2×2 */
  tanque: {
    stampa: (g, o) => stampaRett(g, o.x, o.y - 1, o.x + 1, o.y, '#'),
    disegna(c, o) {
      const x0 = o.x * T + 2, x1 = (o.x + 2) * T - 2, top = (o.y - 1) * T + 4, base = (o.y + 1) * T;
      px(c, x0, top, '#1d1f26', x1 - x0, base - top);
      px(c, x0 + 2, top, '#3a3e4a', 3, base - top);                           // riflesso a sinistra
      for (let y = top + 6; y < base; y += 6) px(c, x0, y, '#0e0f13', x1 - x0, 1);   // costole
      for (let k = 0; k <= PROF.dy; k++) { const sx = Math.round(k / PROF.dy * PROF.dx); px(c, x0 + 1 + sx, top - k, '#2a2d36', x1 - x0 - 2, 1); }
      px(c, x0 + 8, top - 4, '#0e0f13', 8, 3);                                // tappo
    },
  },

  /* chioma di guayacán fiorito: si attraversa. o: { x, y (riga della chioma), w, colore: 'giallo'|'rosa', terra: riga del suolo } */
  guayacan: {
    stampa: (g, o) => stampaRett(g, o.x, o.y, o.x + o.w - 1, o.y, '='),
    disegna(c, o, rnd) {
      const cx = (o.x + o.w / 2) * T, y = o.y * T + 4, terra = (o.terra + 1) * T - 12;
      const pal = P.guayacan[o.colore || 'giallo'];
      for (let yy = y; yy < terra; yy++) px(c, cx - 3 + Math.round(Math.sin(yy * 0.08) * 1.5), yy, yy % 5 ? P.tronco[0] : P.tronco[1], 6, 1);
      for (const [dx, dy] of [[-18, 4], [16, 6], [-8, 10]]) for (let k = 0; k < 12; k++) px(c, cx + (dx * k) / 12, y + 8 + (dy * k) / 12 - k * 0.5, P.tronco[0], 3, 2);
      const blob = (bx, by, r, col) => { for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy * 1.6 <= r * r) px(c, bx + xx, by + yy, col); };
      const w = o.w * T;
      for (let k = 0; k < 9; k++) blob(cx - w / 2 + 6 + rnd() * (w - 12), y - 6 + rnd() * 6, 7 + rnd() * 5, pal[0]);
      for (let k = 0; k < 11; k++) blob(cx - w / 2 + 6 + rnd() * (w - 12), y - 8 + rnd() * 5, 4 + rnd() * 4, pal[1]);
      for (let k = 0; k < 40; k++) px(c, cx - w / 2 + 4 + rnd() * (w - 8), y - 14 + rnd() * 10, pal[2], 2, 2);
      for (let k = 0; k < 18; k++) px(c, cx - w / 2 + rnd() * w, terra + 8 + rnd() * 4, pal[1], 2, 1);   // fiori caduti per terra
    },
  },

  /* ferri d'armatura sul tetto di una casa in obra negra: fanno male. o: { x, y, w } */
  varillas: {
    stampa: (g, o) => stampaRett(g, o.x, o.y, o.x + o.w - 1, o.y, '^'),
    disegna(c, o, rnd) {
      const x0 = o.x * T, base = (o.y + 1) * T;
      for (let x = x0 + 2; x < x0 + o.w * T - 2; x += 5) {
        const alto = 9 + Math.floor(rnd() * 5), piega = rnd() < 0.5 ? -2 : 2;
        for (let k = 0; k < alto; k++) { const xx = x + (k > alto - 4 ? piega * (k - alto + 4) / 3 : 0); px(c, xx, base - k, k > alto - 3 ? P.ferro[2] : P.ferro[1], 2, 1); px(c, xx + 1, base - k, P.ferro[0]); }
      }
      px(c, x0, base - 2, '#8f8a80', o.w * T, 2);
    },
  },

  /* vetri di bottiglia cementati in cima a un muro (antifurto): fanno male. o: { x, y, w } */
  vetri: {
    stampa: (g, o) => stampaRett(g, o.x, o.y, o.x + o.w - 1, o.y, '^'),
    disegna(c, o, rnd) {
      const x0 = o.x * T, base = (o.y + 1) * T;
      px(c, x0, base - 4, '#a9a397', o.w * T, 4);
      for (let x = x0; x < x0 + o.w * T - 3; x += 3 + Math.floor(rnd() * 2)) {
        const col = P.vetriRotti[Math.floor(rnd() * 3)], h = 4 + Math.floor(rnd() * 6);
        for (let k = 0; k < h; k++) px(c, x + Math.floor(k / 3) * (rnd() < 0.5 ? 1 : 0), base - 4 - k, col, Math.max(1, 3 - Math.floor(k / 2)), 1);
        px(c, x, base - 4 - h + 1, P.vetriRotti[3]);
      }
    },
  },

  /* paradero del bus: la tettoia si attraversa. o: { x, y (riga della tettoia), w, terra } */
  paradero: {
    stampa: (g, o) => stampaRett(g, o.x, o.y, o.x + o.w - 1, o.y, '='),
    disegna(c, o) {
      const x0 = o.x * T, x1 = (o.x + o.w) * T, y = o.y * T + 4, terra = (o.terra + 1) * T;
      for (const pxx of [x0 + 3, x1 - 5]) px(c, pxx, y, '#2b6f4e', 2, terra - y);
      px(c, x0 + 6, y + 6, '#b8e1ff', x1 - x0 - 12, terra - y - 22);            // vetro della pensilina
      px(c, x0 + 8, y + 10, '#ff6fa0', 20, 18); scrivi(c, 'TINTO', x0 + 9, y + 15, '#fff6e6');   // pubblicità
      px(c, x0 + 6, terra - 14, '#6b4423', x1 - x0 - 12, 3);                   // panchina
      fianco(c, x1, y + 1, y + 4, '#1d5139');
      facciaSopra(c, x0, x1, y, '#3fbf7f', '#2b8f5d');
      px(c, x0, y, '#7fe0ae', x1 - x0, 1); px(c, x0, y + 1, '#2b6f4e', x1 - x0, 3);
    },
  },

  /* cartellone: il bordo di sopra si attraversa. o: { x, y (riga del bordo), w, h (tile di pannello), terra, testo } */
  cartellone: {
    stampa: (g, o) => stampaRett(g, o.x, o.y, o.x + o.w - 1, o.y, '='),
    disegna(c, o) {
      const x0 = o.x * T, x1 = (o.x + o.w) * T, y = o.y * T + 4, h = (o.h || 2) * T, terra = (o.terra + 1) * T;
      for (const pxx of [x0 + 8, x1 - 12]) { px(c, pxx, y + h, '#3a3d45', 4, terra - y - h); for (let k = y + h + 6; k < terra; k += 8) px(c, pxx - 1, k, '#55595f', 6, 1); }
      px(c, x0, y, P.nero, x1 - x0, h);
      px(c, x0 + 2, y + 2, o.fondo || '#ffd23f', x1 - x0 - 4, h - 4);
      px(c, x0 + 2, y + h - 10, o.fascia || '#e8322a', x1 - x0 - 4, 8);
      scrivi(c, o.testo || 'AREPAS', x0 + 6, y + 6, P.nero);
      if (o.sotto) scrivi(c, o.sotto, x0 + 6, y + h - 8, '#fff6e6');
      fianco(c, x1, y + 1, y + h, '#2a2c33');
      facciaSopra(c, x0, x1, y, '#4a4d55', '#33363d');
    },
  },

  /* lampione curvo (solo decorazione). o: { x, terra } */
  lampione: {
    stampa: () => {},
    disegna(c, o) {
      const x = o.x * T + 6, terra = (o.terra + 1) * T, alto = 120;
      px(c, x, terra - alto, '#3a3d45', 3, alto); px(c, x, terra - alto, '#6b7280', 1, alto);
      for (let i = 0; i < 18; i++) { const t = i / 18; px(c, x + 1 + t * 20, terra - alto - Math.sin(t * 2.4) * 8, '#3a3d45', 2, 2); }
      px(c, x + 18, terra - alto - 2, '#ffe9a8', 7, 3);
    },
  },
};

/* Stampa le collisioni di tutti gli oggetti su una griglia di caratteri (array di array) */
export function stampaOggetti(griglia, oggetti) { for (const o of oggetti) OGGETTI[o.tipo].stampa(griglia, o); }

/* Disegna gli oggetti nell'ordine dato (prima quelli dietro) su una tela grande quanto il livello */
export function disegnaScena(larghezza, altezza, oggetti, seme = 5) {
  const tela = document.createElement('canvas'); tela.width = larghezza; tela.height = altezza;
  const c = tela.getContext('2d'), rnd = casuale(seme);
  for (const o of oggetti) OGGETTI[o.tipo].disegna(c, o, rnd);
  return tela;
}
