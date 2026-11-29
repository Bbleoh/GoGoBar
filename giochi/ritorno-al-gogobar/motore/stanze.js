/* ════════════════════════════════════════════════════════════════
   STANZE, come in Celeste: un livello è fatto di stanze rettangolari messe nel mondo.
   La camera resta dentro la stanza dove sta Vito; quando Vito passa in un'altra, la camera ci scivola
   (e il gioco si ferma un attimo). Fuori da ogni stanza, sotto, c'è il vuoto: ci si cade.

   Una stanza si costruisce a rettangoli, in tile, con le coordinate della stanza:
     stanza('andén', x, y, w, h, (r, p) => { r(x0, y0, x1, y1, '#'); p(x, y, 'V'); })
════════════════════════════════════════════════════════════════ */
import { T } from './mondo.js';

export function stanza(nome, x, y, w, h, costruisci) {
  const g = Array.from({ length: h }, () => Array(w).fill('.'));
  const dentro = (xx, yy) => xx >= 0 && yy >= 0 && xx < w && yy < h;
  const r = (x0, y0, x1, y1, c) => { for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) if (dentro(xx, yy)) g[yy][xx] = c; };
  const p = (xx, yy, c) => { if (dentro(xx, yy)) g[yy][xx] = c; };
  costruisci(r, p);
  return { nome, x, y, w, h, righe: g.map((riga) => riga.join('')) };
}

/* mette le stanze nel mondo: le righe del livello intero e i rettangoli delle stanze in px */
export function componi(stanze) {
  const l = Math.max(...stanze.map((s) => s.x + s.w)), a = Math.max(...stanze.map((s) => s.y + s.h));
  const g = Array.from({ length: a }, () => Array(l).fill('.'));
  for (const s of stanze) s.righe.forEach((riga, y) => { for (let x = 0; x < s.w; x++) g[s.y + y][s.x + x] = riga[x] || '.'; });
  return {
    righe: g.map((riga) => riga.join('')),
    rettangoli: stanze.map((s) => ({ nome: s.nome, x0: s.x * T, y0: s.y * T, x1: (s.x + s.w) * T, y1: (s.y + s.h) * T })),
  };
}

/* in che stanza sta il punto (x, y)? -1 se fuori da tutte */
export const stanzaDi = (rett, x, y) => rett.findIndex((r) => x >= r.x0 && x < r.x1 && y >= r.y0 && y < r.y1);
