/* ════════════════════════════════════════════════════════════════
   NUVOLE in stile Celeste: forme pulite fatte di lobi tondi, la base piatta, colori a bande
   (filo di luce in cima, corpo, ombra in basso, una piega più scura sotto ogni lobo), niente retino.
   Tre strati per profondità: lontane piccole e velate dal cielo, vicine grandi e contrastate.
   Un set per ogni tempo: sereno (cumuli sparsi), nuvoloso (torri del pomeriggio), pioggia (lobi scuri,
   cielo basso e cortine d'acqua).
════════════════════════════════════════════════════════════════ */
import { L, A } from '../motore/schermo.js';
import { casuale } from './tile.js';

/* toni: [luce, corpo, ombra, piega/base] */
const TONI = {
  sereno:   ['#ffffff', '#eaf2ff', '#bccdeb', '#8ea5d0'],
  nuvoloso: ['#fff6e6', '#f2eef2', '#c7c6db', '#8f8fae'],
  pioggia:  ['#8c95a6', '#6e7789', '#545d70', '#3b4254'],
};
/* il colore del cielo verso cui sbiadiscono le nuvole lontane */
const VELO = { sereno: '#8cc4f2', nuvoloso: '#b9d3ec', pioggia: '#4e596d' };

const hex = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const x = hex(a), y = hex(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`; };

/* un cumulo: lobi tondi su una cupola, base piatta. Ogni lobo è un cerchio disegnato in ordine (quello
   davanti copre quello dietro) con la luce sul bordo di sopra e l'ombra sotto; dove un lobo copre la parte
   bassa di quello dietro resta una piega scura: è il "cavolfiore" delle nuvole di Celeste. */
function cumulo(rnd, larg, alto, toni, velo) {
  const W = Math.ceil(larg + 10), H = Math.ceil(alto + 10), base = H - 3;
  const lobi = [];
  const n = 4 + Math.floor(larg / 12);
  for (let i = 0; i < n; i++) {                                     // il corpo: lobi grandi lungo la base, più alti al centro
    const u = n === 1 ? 0 : i / (n - 1) - 0.5;
    const r = Math.max(3, alto * (0.34 + rnd() * 0.12) * (1 - Math.abs(u) * 0.85));
    const cy = base - r * 0.7 - (1 - Math.abs(u) * 2) * (alto - r * 1.7) * (0.75 + rnd() * 0.25);
    lobi.push({ x: W / 2 + u * (larg - r), y: Math.max(r + 1, cy), r });
  }
  const m = Math.floor(n * 0.8);
  for (let i = 0; i < m; i++) {                                     // lobetti in cima, davanti
    const l = lobi[1 + Math.floor(rnd() * Math.max(1, n - 2))], a = -Math.PI * (0.25 + rnd() * 0.5);
    const r = Math.max(2, l.r * (0.38 + rnd() * 0.2));
    lobi.push({ x: l.x + Math.cos(a) * l.r * 0.75, y: Math.max(r + 1, l.y + Math.sin(a) * l.r * 0.75), r });
  }
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const chi = new Int16Array(W * H).fill(-1);
  lobi.forEach((l, i) => {
    for (let y = Math.floor(l.y - l.r); y <= Math.ceil(l.y + l.r); y++) for (let xx = Math.floor(l.x - l.r); xx <= Math.ceil(l.x + l.r); xx++) {
      if (y < 0 || y > base || xx < 0 || xx >= W) continue;
      if (Math.hypot(xx + 0.5 - l.x, y + 0.5 - l.y) <= l.r) chi[y * W + xx] = i;
    }
  });
  const pal = toni.map((t) => (velo ? mix(t, velo[0], velo[1]) : t));
  for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) {
    const i = chi[y * W + xx];
    if (i < 0) continue;
    const l = lobi[i], dx = xx + 0.5 - l.x, dy = y + 0.5 - l.y, d = Math.hypot(dx, dy), rel = dy / l.r;
    const sotto = y + 1 < H ? chi[(y + 1) * W + xx] : -1;
    let t;
    if (y >= base - 1) t = 3;                                       // base piatta
    else if (sotto >= 0 && sotto !== i && sotto < i && rel > 0.55) t = 3;   // piega sotto un lobo che sta davanti
    else if (l.r - d < 1.6 && dy < l.r * 0.15 && dx < l.r * 0.5) t = 0;     // filo di luce sul bordo alto (luce da sinistra)
    else if (rel > 0.4 || y > base - alto * 0.2) t = 2;             // parte bassa in ombra
    else t = 1;
    x.fillStyle = pal[t]; x.fillRect(xx, y, 1, 1);
  }
  return c;
}

/* uno strato: cumuli sparsi su una tela larga che si ripete; la base di ogni nuvola sta sopra "fondo" */
function strato(rnd, W, H, quanti, grandezza, alto, toni, velo) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  for (let k = 0; k < quanti; k++) {
    const larg = grandezza * (0.6 + rnd() * 0.8);
    const al = Math.min(H - 12, larg * alto * (0.6 + rnd() * 0.5));
    const nuv = cumulo(rnd, larg, al, toni, velo);
    const px = Math.round(((k + rnd() * 0.6) / quanti) * W);       // sparse con un po' d'ordine, senza ammucchiarsi
    const py = Math.round(H - nuv.height - rnd() * Math.max(0, H - nuv.height) * 0.5);
    x.drawImage(nuv, px, py); if (px + nuv.width > W) x.drawImage(nuv, px - W, py);   // si ripete senza cuciture
  }
  return c;
}

/* il cielo basso del temporale: una coperta di lobi scuri col fondo sfrangiato, e le cortine di pioggia */
function coperta(rnd, W, H) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), t = TONI.pioggia;
  const fondo = (xx) => H * 0.55 + Math.sin(xx * 0.05) * 6 + Math.sin(xx * 0.13 + 2) * 3;
  for (let xx = 0; xx < W; xx++) {
    const f = Math.round(fondo(xx));
    x.fillStyle = t[1]; x.fillRect(xx, 0, 1, f);
    x.fillStyle = t[2]; x.fillRect(xx, f - 5, 1, 4);
    x.fillStyle = t[3]; x.fillRect(xx, f - 1, 1, 2);
  }
  for (let k = 0; k < W / 14; k++) {                                // lobi in rilievo dentro la coperta
    const lx = rnd() * W, ly = 6 + rnd() * H * 0.35, r = 5 + rnd() * 8;
    for (let y = -r; y <= r; y++) for (let xx = -r; xx <= r; xx++) {
      if (xx * xx + y * y > r * r) continue;
      x.fillStyle = y < -r * 0.6 ? t[0] : y > r * 0.4 ? t[2] : t[1];
      x.fillRect(Math.round((lx + xx + W) % W), Math.round(ly + y), 1, 1);
    }
  }
  for (let k = 0; k < 7; k++) {                                     // cortine di pioggia
    const x0 = rnd() * W, larg = 14 + rnd() * 30;
    for (let xx = 0; xx < larg; xx++) {
      const px = Math.round((x0 + xx) % W), f = Math.round(fondo(px)), lun = 10 + Math.sin(Math.PI * xx / larg) * 30;
      for (let y = f + 1; y < f + lun; y++) if ((px + y) % 3 === 0) { x.globalAlpha = 0.5 * (1 - (y - f) / lun); x.fillStyle = t[2]; x.fillRect(px, y, 1, 1); }
      x.globalAlpha = 1;
    }
  }
  return c;
}

export function creaNuvole(seme = 21) {
  const rnd = casuale(seme), s = {};
  for (const tempo of ['sereno', 'nuvoloso', 'pioggia']) {
    const toni = TONI[tempo], v = VELO[tempo];
    // le nuvole stanno nel cielo che si vede sopra le creste (y da ~0 a ~80); le torri possono uscire in alto
    s[tempo] = tempo === 'sereno' ? [
      { tela: strato(rnd, 900, 60, 10, 18, 0.55, toni, [v, 0.55]), f: 0.02, y: 22, vento: 2 },
      { tela: strato(rnd, 1000, 70, 7, 30, 0.6, toni, [v, 0.25]), f: 0.04, y: 8, vento: 3 },
      { tela: strato(rnd, 1100, 70, 5, 44, 0.55, toni, null), f: 0.07, y: -6, vento: 5 },
    ] : tempo === 'nuvoloso' ? [
      { tela: strato(rnd, 1000, 70, 8, 34, 0.8, toni, [v, 0.5]), f: 0.02, y: 18, vento: 2 },
      { tela: strato(rnd, 1100, 140, 4, 70, 1.5, toni, [v, 0.18]), f: 0.04, y: -50, vento: 3 },
      { tela: strato(rnd, 1200, 90, 4, 60, 0.7, toni, null), f: 0.07, y: 0, vento: 4 },
    ] : [
      { tela: coperta(rnd, 1000, 90), f: 0.02, y: -6, vento: 6 },
      { tela: strato(rnd, 1100, 70, 7, 44, 0.5, toni, null), f: 0.05, y: 16, vento: 9 },
    ];
  }
  return s;
}

function ripeti(ctx, c, x, y) {
  const w = c.width; let ox = -Math.round(((x % w) + w) % w);
  for (; ox < L; ox += w) ctx.drawImage(c, ox, y);
}

/* disegna le nuvole del tempo del momento, sfumando tra un tempo e l'altro */
export function disegnaNuvole(ctx, s, cam, meteo, t, rif = 0) {
  const disegnaSet = (tempo, alfa) => {
    if (alfa <= 0.01) return;
    ctx.globalAlpha = alfa;
    for (const st of s[tempo]) ripeti(ctx, st.tela, cam.x * st.f + t * st.vento, Math.round(st.y - (cam.y - rif) * st.f * 0.3));
    ctx.globalAlpha = 1;
  };
  disegnaSet(meteo.da, 1 - meteo.f);
  if (meteo.a !== meteo.da) disegnaSet(meteo.a, meteo.f);
}

/* cielo in stile Celeste: sfumatura liscia, e col sereno il bagliore del sole */
const CIELI = {
  sereno:   [['#1747a8', 0], ['#2f74d6', 0.45], ['#8cc4f2', 0.85], ['#bfe0f8', 1]],
  nuvoloso: [['#335fa8', 0], ['#6f9bd2', 0.5], ['#b9d3ec', 0.85], ['#d9e7f2', 1]],
  pioggia:  [['#1f2531', 0], ['#323b4c', 0.5], ['#4e596d', 0.85], ['#5d687c', 1]],
};
export function creaCieli() {
  const out = {};
  for (const [tempo, stop] of Object.entries(CIELI)) {
    const c = document.createElement('canvas'); c.width = L; c.height = A;
    const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, A);
    for (const [col, p] of stop) g.addColorStop(p, col);
    x.fillStyle = g; x.fillRect(0, 0, L, A);
    if (tempo === 'sereno') {                                       // bagliore del sole in alto a sinistra
      const r = x.createRadialGradient(54, 20, 2, 54, 20, 140);
      r.addColorStop(0, 'rgba(255,246,220,0.55)'); r.addColorStop(0.25, 'rgba(255,236,200,0.18)'); r.addColorStop(1, 'rgba(255,236,200,0)');
      x.fillStyle = r; x.fillRect(0, 0, L, A);
    }
    out[tempo] = c;
  }
  return out;
}
