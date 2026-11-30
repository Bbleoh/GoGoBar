/* ════════════════════════════════════════════════════════════════
   L'AEREO DELLA SCENA DEL DECOLLO: un A320 bianco con la livrea di una compagnia inventata, AEROCÓNDOR (niente
   compagnie vere): la deriva a strisce oblique gialla, blu e rossa (che scendono a punta sulla coda), il condor bianco
   stilizzato sulla deriva, il nome minuscolo "aerocóndor" in blu sulla fusoliera davanti, le gondole dei motori blu,
   le alette gialle, la pancia grigia. A pixel come il resto: contorno scuro, toni a bande, luce dall'alto.
     aereo(k, opz)        di fianco, il muso a destra. k = pixel per unità (l'aereo è lungo 100 unità, la fusoliera
                          alta 11). opz.carrello: le ruote giù; opz.ala: 'su' (visto da sotto: l'ala vicina sale
                          dietro, com'è nelle foto) o 'giu' (visto un po' dall'alto: dal gate)
                          → { tela, punto(u, v) → [x, y] nella tela }
     ruotato(a, gradi)    lo stesso girato (positivo = il muso in su), al pixel più vicino, coi punti girati
     LUCI_AEREO           dove stanno le luci (in unità): navigazione, anticollisione, strobo, atterraggio
     daDietro(ctx, ...)   piccolo, visto da dietro mentre vira: fusoliera, ali inclinate, motori, deriva, le luci
     omino(ctx, ...)      una figurina di pochi pixel che cammina (i passeggeri nel finger, e Vito)
════════════════════════════════════════════════════════════════ */
const CONTORNO = '#1b1426';
const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

/* ── la sagoma, in unità (x dal muso alla coda, y verso il basso dal centro della fusoliera) ── */
const R = 5.5, PUNTA = 1.3;                                   // il raggio della fusoliera; la punta del muso un po' sotto il centro
const sopra = (u) => (u < 11 ? PUNTA - (PUNTA + R) * Math.sqrt(1 - (1 - u / 11) ** 2) : u > 86 ? -R + (u - 86) / 14 * (R - 1.6) : -R);
const sotto = (u) => (u < 8 ? PUNTA + (R - PUNTA) * Math.sqrt(1 - (1 - u / 8) ** 2) : u > 68 ? R - (u - 68) / 32 * (R + 0.6) : R);
const DERIVA = [[76, -R + 0.6], [87.5, -R - 16], [93, -R - 16], [99.2, -1.9]];
const STAB = [[85, -0.6], [92.5, -3.3], [97.8, -3.4], [96.8, -1.1]];
const ALA = { su: { ala: [[36.5, 3.4], [53, 4.4], [64.6, -6.6], [61.6, -6.9]], aletta: [[61.9, -6.8], [63.3, -10.8], [64.5, -10.8], [64.7, -6.7]] },
              giu: { ala: [[36, 3.3], [52, 4.8], [63, 9.8], [59.5, 9.6]], aletta: [[59.8, 9.7], [61.2, 6.4], [62.4, 6.4], [63.1, 9.8]] } };
export const LUCI_AEREO = { nav: { su: [64, -10.6], giu: [61.8, 6.5] }, strobo: [100, -1.1], dorso: [50, -R - 0.4], ventre: [45, R + 0.4],
                            atterraggio: [[12.6, 5.6], [38, 3.2]], muso: [0, PUNTA], porta: [10.8, 0] };
function dentro(p, x, y) {                                    // punto nel poligono (pari/dispari)
  let s = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i], [xj, yj] = p[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) s = !s;
  }
  return s;
}
const lungoLato = (x, y, a, b) => {                           // distanza dal segmento a-b (in unità)
  const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t);
};

/* i colori del giorno (le luci della notte le mette chi lo disegna, ricolorandolo) */
const C = {
  fus: ['#ffffff', '#f2f4f8', '#e2e6ee', '#cbd1dc', '#a9b0be', '#8c94a5'],
  ala: ['#f0f2f6', '#d6dae2', '#b8bec9', '#9aa0ac'], vetri: '#26304a', cabina: ['#141c2c', '#4c6a98'],
  blu: ['#14306e', '#1f4fb8', '#3a6ad0', '#6a92e4'], giallo: ['#c08a0c', '#f2c21a', '#ffe060'], rosso: ['#961c1c', '#d8302a', '#f05a48'],
  labbro: '#e4e8f0', bocca: '#0e1218', scarico: '#7a808c', carrello: '#4a4e58', gomma: '#15171e', mozzo: '#a0a6b0', nome: '#1c3c94',
};
/* le lettere minuscole del nome, 3 colonne × 6 righe (le prime due: le aste e l'accento) */
const MINUSCOLE = {
  a: ['...', '...', '.XX', 'X.X', 'X.X', '.XX'], e: ['...', '...', '.X.', 'XXX', 'X..', '.XX'], r: ['...', '...', 'X.X', 'XX.', 'X..', 'X..'],
  o: ['...', '...', '.X.', 'X.X', 'X.X', '.X.'], c: ['...', '...', '.XX', 'X..', 'X..', '.XX'], n: ['...', '...', 'XX.', 'X.X', 'X.X', 'X.X'],
  d: ['..X', '..X', '.XX', 'X.X', 'X.X', '.XX'], 'ó': ['..X', '.X.', '.X.', 'X.X', 'X.X', '.X.'],
};
const NOME = 'aerocóndor';
/* il condor delle Ande, nero col collare bianco: le ali aperte con le remiganti a dita (X nero, o il collare) */
const CONDOR = ['X...........X', 'XX....o....XX', '.XXX.XoX.XXX.', '..XXXXXXXXX..', '....XXXXX....', '.....X.X.....'];
const CONDOR_PICCOLO = ['X..o..X', '.XXXXX.', '...X...'];

export function aereo(k, opz = {}) {
  const ala = ALA[opz.ala || 'su'], carrello = !!opz.carrello;
  const y0 = -R - 16.6, y1 = carrello ? 12.7 : 11.2, W = Math.ceil(101 * k) + 6, H = Math.ceil((y1 - y0) * k) + 6;
  const ox = 3, oy = 3 - y0 * k;
  const [c, x] = tela(W, H), img = x.createImageData(W, H), d = img.data;
  // si disegna col muso a sinistra e si scrive specchiato (il muso a destra); il nome e il condor dopo, dritti
  const diretto = (i, j, col) => { if (i < 0 || j < 0 || i >= W || j >= H) return; const q = (j * W + i) * 4, v = hex(col); d[q] = v[0]; d[q + 1] = v[1]; d[q + 2] = v[2]; d[q + 3] = 255; };
  const metti = (i, j, col) => diretto(W - 1 - i, j, col);
  const X = (u) => Math.round(W - 1 - (ox + u * k));                // dove va a finire l'unità u, specchiata
  const pieno = (i, j) => i >= 0 && j >= 0 && i < W && j < H && d[(j * W + i) * 4 + 3] > 0;
  const passo = 1 / k;                                         // un pixel, in unità
  // la striscia della livrea: dove sta il punto tra il bordo d'attacco e quello d'uscita della deriva (prolungati sulla coda)
  const bandaDeriva = (u, v) => {
    const f = (-R - v) / 16, le = 76 + 11.5 * f, te = 99.2 - 6.2 * f;
    return (u - le) / (te - le);
  };
  const colStriscia = (s, chiaro) => (s < 0.5 ? C.giallo : s < 0.76 ? C.blu : C.rosso)[chiaro ? 2 : 1];   // il giallo doppio, come la bandiera
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const u = (i + 0.5 - ox) / k, v = (j + 0.5 - oy) / k;
    let col = null;
    // la fusoliera, a bande come un cilindro alla luce dall'alto; la pancia grigia
    if (u >= 0 && u <= 100 && v >= sopra(u) && v <= sotto(u)) {
      const a = sopra(u), b = sotto(u), q = (v - a) / Math.max(0.01, b - a);
      col = C.fus[q < 0.1 ? 0 : q < 0.42 ? 1 : q < 0.6 ? 2 : q < 0.76 ? 3 : q < 0.92 ? 4 : 5];
      if (v > 2.6 && u > 14 && u < 72) col = C.fus[q < 0.92 ? 4 : 5];                       // la pancia grigia
      // la livrea sulla coda: le tre strisce scendono dalla deriva sul dorso della coda, a cuneo
      if (u > 74) {
        const s = bandaDeriva(u, v);
        if (s >= 0 && s <= 1 && v < sopra(u) + (u - 74) * 0.3) col = colStriscia(s, q < 0.12);
      }
      // i finestrini, le porte, la cabina di pilotaggio
      if (v > -1.9 && v < -0.8 && u > 14 && u < 77.5 && !(u > 40.5 && u < 47.5 && false)) {
        const f = ((u - 14) / 1.75) % 1;
        if (k >= 1.4 ? f < 0.5 : f < 0.5 && k >= 0.9) col = C.vetri;
        else if (k < 0.9 && k >= 0.6) col = C.fus[3];
      }
      if (k >= 1.4 && ((Math.abs(u - 9.6) < passo * 0.6 || Math.abs(u - 11.9) < passo * 0.6) && v > -3.7 && v < 3.4 || (u > 9.6 && u < 11.9 && Math.abs(v + 3.7) < passo * 0.6))) col = C.fus[4];
      if (k >= 1.4 && ((Math.abs(u - 79.4) < passo * 0.6 || Math.abs(u - 81.5) < passo * 0.6) && v > -3.5 && v < 3.2 || (u > 79.4 && u < 81.5 && Math.abs(v + 3.5) < passo * 0.6))) col = C.fus[4];
      if (u > 3 && u < 9.7 && v > sopra(u) + 0.65 && v < -1.55 + (9.7 - u) * 0.05) col = (v < sopra(u) + 0.65 + Math.max(passo, 0.7) && k >= 1) ? C.cabina[1] : C.cabina[0];
    }
    // la deriva: le strisce oblique, il bordo d'attacco più chiaro
    if (!col || u > 74) if (dentro(DERIVA, u, v)) {
      const s = bandaDeriva(u, v);
      col = colStriscia(s, lungoLato(u, v, DERIVA[0], DERIVA[1]) < Math.max(passo * 1.2, 0.5));
    }
    // lo stabilizzatore di qua
    if (dentro(STAB, u, v)) col = lungoLato(u, v, STAB[0], STAB[1]) < Math.max(passo, 0.4) ? C.ala[0] : C.ala[2];
    // l'ala di qua, la sua aletta gialla
    if (dentro(ala.ala, u, v)) {
      const bordo = lungoLato(u, v, ala.ala[0], ala.ala[3]);
      col = bordo < Math.max(passo, 0.45) ? C.ala[0] : lungoLato(u, v, ala.ala[1], ala.ala[2]) < Math.max(passo, 0.5) ? C.ala[3] : C.ala[opz.ala === 'giu' ? 1 : 2];
    }
    if (dentro(ala.aletta, u, v)) col = C.giallo[lungoLato(u, v, ala.aletta[0], ala.aletta[1]) < passo ? 2 : 1];
    // il pilone e il motore (la gondola blu, il labbro d'argento, la bocca scura, lo scarico)
    if (u > 33 && u < 40.5 && v > 3 && v < 4.4) col = C.ala[2];
    {
      const cxm = 34, cym = 6.6, hm = 2.9, lm = 5.8, du = (u - cxm) / lm, dv = (v - cym) / (hm * (u > cxm ? 1 - Math.max(0, du) * 0.18 : 1));
      if (du * du * (du < 0 ? 1 : 0.15) + dv * dv <= 1 && u >= cxm - lm && u <= cxm + lm * 0.98) {
        const q = (v - (cym - hm)) / (2 * hm);
        col = u < cxm - lm + Math.max(passo * 1.2, 0.8) ? (Math.abs(dv) < 0.62 && k >= 1.2 ? C.bocca : C.labbro) : C.blu[q < 0.18 ? 3 : q < 0.55 ? 2 : q < 0.82 ? 1 : 0];
      }
      if (u > cxm + lm * 0.95 && u < cxm + lm + 2.2 && Math.abs(v - cym - 0.3) < 1.5 - (u - cxm - lm) * 0.5) col = C.scarico;
    }
    // il carrello: la gamba davanti sotto la cabina e quelle grandi sotto l'ala
    if (carrello) {
      if (Math.abs(u - 12.4) < Math.max(passo * 0.6, 0.35) && v > R - 0.4 && v < 11) col = C.carrello;
      if (Math.abs(u - 48) < Math.max(passo * 0.7, 0.45) && v > 4 && v < 10.7) col = C.carrello;
      for (const [cu, r] of [[12.4, 1.3], [46.9, 1.55], [49.3, 1.55]]) {
        const dd = Math.hypot(u - cu, v - (12.6 - r));
        if (dd <= r) col = dd < r * 0.42 ? C.mozzo : C.gomma;
      }
    }
    if (col) metti(i, j, col);
  }
  // il nome, minuscolo, sopra i finestrini tra la porta e l'ala; il condor sulla deriva
  if (k >= 1.9) {
    let cx = X(17) - NOME.length * 4 + 1, cy = Math.round(oy - 4.6 * k);
    for (const ch of NOME) { const g = MINUSCOLE[ch]; g.forEach((r, jj) => { for (let ii = 0; ii < 3; ii++) if (r[ii] === 'X') diretto(cx + ii, cy + jj, C.nome); }); cx += 4; }
  } else if (k >= 1) {                                         // piccolo: si legge solo che c'è un nome
    const cx = X(17) - Math.round(18 * k), cy = Math.round(oy - 3.6 * k);
    for (let ii = 0; ii < Math.round(18 * k); ii++) if (ii % 3 !== 2) diretto(cx + ii, cy, C.nome);
  }
  const condor = k >= 1.9 ? CONDOR : k >= 1 ? CONDOR_PICCOLO : null;
  if (condor) {                                                // sul giallo, in alto sulla deriva
    const w = condor[0].length, v = -R - (k >= 1.9 ? 12.5 : 11.5), f = (-R - v) / 16, le = 76 + 11.5 * f, te = 99.2 - 6.2 * f;
    const cx = X(le + (te - le) * 0.26) - Math.floor(w / 2), cy = Math.round(oy + v * k);
    condor.forEach((r, jj) => { for (let ii = 0; ii < w; ii++) if (r[ii] !== '.') diretto(cx + ii, cy + jj, r[ii] === 'o' ? '#ffffff' : '#141a2c'); });
  }
  // il contorno scuro tutto intorno (solo dove è vuoto)
  const bordo = [];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (!pieno(i, j) && (pieno(i - 1, j) || pieno(i + 1, j) || pieno(i, j - 1) || pieno(i, j + 1))) bordo.push([i, j]);
  for (const [i, j] of bordo) diretto(i, j, CONTORNO);
  x.putImageData(img, 0, 0);
  return { tela: c, k, ala: opz.ala || 'su', punto: (u, v) => [W - 1 - (ox + u * k), oy + v * k] };
}

/* lo stesso aereo girato di `gradi` (positivo = il muso in su) attorno al centro dell'ala, al pixel più vicino */
export function ruotato(a, gradi) {
  if (!gradi) return a;
  const src = a.tela, w = src.width, h = src.height, m = Math.ceil(Math.abs(Math.sin(gradi * Math.PI / 180)) * w / 2) + 2;
  const W = w, H = h + m * 2, [c, x] = tela(W, H);
  const s = src.getContext('2d').getImageData(0, 0, w, h).data, out = x.createImageData(W, H), o = out.data;
  const [cx0, cy0] = a.punto(48, 0), cx = cx0, cy = cy0 + m;
  const r = -gradi * Math.PI / 180, co = Math.cos(r), si = Math.sin(r);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const dx = i + 0.5 - cx, dy = j + 0.5 - cy;
    const sx = Math.floor(cx0 + dx * co + dy * si), sy = Math.floor(cy0 - dx * si + dy * co);
    if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue;
    const k = (sy * w + sx) * 4, q = (j * W + i) * 4;
    o[q] = s[k]; o[q + 1] = s[k + 1]; o[q + 2] = s[k + 2]; o[q + 3] = s[k + 3];
  }
  x.putImageData(out, 0, 0);
  return { ...a, tela: c, gradi, punto: (u, v) => { const [px, py] = a.punto(u, v), dx = px - cx0, dy = py - cy0; return [cx + dx * co - dy * si, cy + dx * si + dy * co]; } };
}

/* le luci che lampeggiano, sopra lo sprite già disegnato in (x, y) (l'angolo della tela): t in secondi.
   la rossa di navigazione sull'aletta vicina (è l'ala sinistra: il muso guarda a destra), lo strobo bianco in coda
   e sull'aletta, l'anticollisione rossa sul dorso e sotto la pancia, e i fari d'atterraggio se accesi */
export function luciAereo(ctx, a, x, y, t, opz = {}) {
  const p = (q) => { const [px, py] = a.punto(q[0], q[1]); return [Math.round(x + px), Math.round(y + py)]; };
  const punto = (q, col, r = 0) => { const [px, py] = p(q); ctx.fillStyle = col; ctx.fillRect(px - r, py - r, 1 + r * 2, 1 + r * 2); };
  const alone = (q, col, r) => { const [px, py] = p(q); ctx.fillStyle = col; ctx.fillRect(px - r, py, r * 2 + 1, 1); ctx.fillRect(px, py - r, 1, r * 2 + 1); };
  const grande = a.k >= 1.5;
  punto(LUCI_AEREO.nav[a.ala], '#ff4a3a'); if (grande) alone(LUCI_AEREO.nav[a.ala], 'rgba(255,80,60,0.45)', 2);
  const strobo = (t % 1.1) < 0.06 || ((t - 0.16) % 1.1 + 1.1) % 1.1 < 0.05;
  if (strobo) { punto(LUCI_AEREO.strobo, '#ffffff'); alone(LUCI_AEREO.strobo, 'rgba(255,255,255,0.6)', grande ? 3 : 2); punto(LUCI_AEREO.nav[a.ala], '#ffffff'); alone(LUCI_AEREO.nav[a.ala], 'rgba(255,255,255,0.5)', grande ? 3 : 2); }
  if ((t % 1.3) < 0.18) { punto(LUCI_AEREO.dorso, '#ff3020'); punto(LUCI_AEREO.ventre, '#ff3020'); if (grande) { alone(LUCI_AEREO.dorso, 'rgba(255,60,40,0.4)', 2); alone(LUCI_AEREO.ventre, 'rgba(255,60,40,0.4)', 2); } }
  else if (grande) { punto(LUCI_AEREO.dorso, '#7a1a14'); punto(LUCI_AEREO.ventre, '#7a1a14'); }
  if (opz.atterraggio) for (const q of LUCI_AEREO.atterraggio) { punto(q, '#ffffff'); alone(q, 'rgba(255,250,220,0.7)', grande ? 3 : 2); }
}

/* ── piccolo, visto da dietro (la coda verso di noi) mentre vira: s = mezza apertura alare in px, inclina in
   radianti (positivo = l'ala destra giù). Disegnato direttamente, pixel per pixel: è piccolo ── */
export function daDietro(ctx, x, y, s, inclina, t, col = { scuro: '#1e2238', chiaro: '#7e8ab8', deriva: '#c8cfe6' }) {
  const co = Math.cos(inclina), si = Math.sin(inclina);
  const P = (a, b) => [x + a * co - b * si, y + a * si + b * co];        // dal sistema dell'aereo (a lungo l'ala, b in giù) allo schermo
  const linea = (p, q, c) => {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1]))));
    ctx.fillStyle = c; for (let i = 0; i <= n; i++) ctx.fillRect(Math.round(p[0] + (q[0] - p[0]) * i / n), Math.round(p[1] + (q[1] - p[1]) * i / n), 1, 1);
  };
  const r = Math.max(1, s * 0.15), diedro = s * 0.07;
  // le ali (spesse alla radice, un filo in su verso le punte), i motori sotto, lo stabilizzatore e la deriva
  for (const lato of [-1, 1]) {
    linea(P(lato * r * 0.6, r * 0.2), P(lato * s, -diedro), col.scuro);
    if (s > 8) linea(P(lato * r * 0.6, r * 0.2 + 1), P(lato * s * 0.55, -diedro * 0.55 + 1), col.scuro);
    if (s > 9) linea(P(lato * r * 0.6, -r * 0.2 + 0.5), P(lato * s * 0.95, -diedro - 0.6), col.chiaro);
    const m = P(lato * s * 0.36, r * 0.85), mr = Math.max(1, Math.round(r * 0.55));
    ctx.fillStyle = col.scuro; for (let a = -mr; a <= mr; a++) for (let b = -mr; b <= mr; b++) if (a * a + b * b <= mr * mr + 0.5) ctx.fillRect(Math.round(m[0] + a), Math.round(m[1] + b), 1, 1);
    linea(P(0, -r * 0.3), P(lato * s * 0.32, -r * 0.7), col.scuro);
  }
  linea(P(0, -r * 0.5), P(0, -s * 0.4), col.deriva); if (s > 10) linea(P(1, -r * 0.5), P(1, -s * 0.36), col.chiaro);
  ctx.fillStyle = col.scuro;
  for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (a * a + b * b <= r * r + 0.5) { const q = P(a, b); ctx.fillRect(Math.round(q[0]), Math.round(q[1]), 1, 1); }
  if (s > 8) { const q = P(-r * 0.3, -r * 0.6); ctx.fillStyle = col.chiaro; ctx.fillRect(Math.round(q[0]), Math.round(q[1]), 1, 1); }
  // le luci: rossa a sinistra, verde a destra, gli strobi, l'anticollisione sotto
  const sx = P(-s, -diedro), dx = P(s, -diedro), strobo = (t % 1.1) < 0.07;
  ctx.fillStyle = strobo ? '#ffffff' : '#ff4a3a'; ctx.fillRect(Math.round(sx[0]), Math.round(sx[1]), 1, 1);
  ctx.fillStyle = strobo ? '#ffffff' : '#5aff8a'; ctx.fillRect(Math.round(dx[0]), Math.round(dx[1]), 1, 1);
  if (strobo && s > 6) for (const q of [sx, dx]) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(Math.round(q[0]) - 1, Math.round(q[1]), 3, 1); ctx.fillRect(Math.round(q[0]), Math.round(q[1]) - 1, 1, 3); }
  if ((t % 1.3) < 0.2) { const q = P(0, r + 0.5); ctx.fillStyle = '#ff3020'; ctx.fillRect(Math.round(q[0]), Math.round(q[1]), 1, 1); }
}

/* ── una figurina che cammina (di spalle o di tre quarti), alta h pixel (7..14), coi suoi colori
   { capelli, pelle, maglia, sotto, gambe }; fase = il passo (0..1); dir = verso dove va (-1 sinistra, 1 destra) ── */
export function omino(ctx, x, y, h, col, fase = 0, dir = -1) {
  const R2 = (a, b, w, hh, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(a), Math.round(b), Math.max(1, Math.round(w)), Math.max(1, Math.round(hh))); };
  const testa = Math.max(2, Math.round(h * 0.24)), busto = Math.max(2, Math.round(h * 0.36)), gambe = h - testa - busto, larg = Math.max(2, Math.round(h * 0.3));
  const top = Math.round(y - h), cx = Math.round(x);
  const passo = Math.sin(fase * Math.PI * 2);
  // le gambe che si alternano
  const g = Math.round(passo * Math.max(1, h * 0.08));
  R2(cx - Math.floor(larg / 2) + Math.max(0, g), top + testa + busto, Math.max(1, Math.floor(larg / 2)), gambe, col.gambe || col.sotto);
  R2(cx + Math.ceil(larg / 2) - Math.max(1, Math.floor(larg / 2)) + Math.min(0, g), top + testa + busto, Math.max(1, Math.floor(larg / 2)), gambe, col.gambe || col.sotto);
  if (col.sotto && col.gambe) R2(cx - Math.floor(larg / 2), top + testa + busto, larg, Math.max(1, Math.round(gambe * 0.45)), col.sotto);
  // il busto, le braccia che oscillano un po'
  R2(cx - Math.floor(larg / 2), top + testa, larg, busto, col.maglia);
  R2(cx - Math.floor(larg / 2) - 1, top + testa + 1 + Math.max(0, Math.round(passo)), 1, Math.max(1, busto - 1), col.maglia);
  R2(cx + Math.ceil(larg / 2), top + testa + 1 + Math.max(0, -Math.round(passo)), 1, Math.max(1, busto - 1), col.maglia);
  // la testa: i capelli (di spalle se ne vedono tanti), un filo di pelle di lato verso dove va
  const tw = Math.max(2, testa);
  R2(cx - Math.floor(tw / 2), top, tw, testa, col.capelli);
  if (h >= 9) R2(dir < 0 ? cx - Math.floor(tw / 2) : cx + Math.ceil(tw / 2) - 1, top + Math.floor(testa / 2), 1, Math.ceil(testa / 2), col.pelle);
  if (col.lunghi) R2(cx - Math.floor(tw / 2), top + testa, tw, 1, col.capelli);           // i capelli fino alla nuca (Vito)
}
