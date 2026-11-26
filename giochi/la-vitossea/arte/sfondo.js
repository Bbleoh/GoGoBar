/* ════════════════════════════════════════════════════════════════
   SFONDO DI MEDELLÍN: tanti strati (parallasse), col tempo che cambia.
   Dal fondo:
     cielo (sereno blu intenso / cumuli / temporale) e nuvole
     le Ande VERE viste da Ayurá (dati/ande.js, da strumenti/panorama.py), in 4 fasce di distanza
     i barrios colorati sulle colline vicine e il Metrocable con le cabine che salgono
     la città di mattone coi guayacanes fioriti
     la strada dietro al gioco: case dipinte o di mattone, rejas, balconi, panni stesi, graffiti, cavi
   e davanti a tutto (disegnaPrimoPiano): foglie di banano, lampioni, cavi che passano veloci.
   f = quanto uno strato segue la camera (0 fermo, 1 come il livello, >1 davanti).
════════════════════════════════════════════════════════════════ */
import { L, A } from '../motore/schermo.js';
import { casuale } from './tile.js';
import ANDE from '../dati/ande.js';

export const MEDELLIN = {
  cielo: {
    sereno:   ['#0638b8', '#0b4ccf', '#1764e3', '#2f80f0', '#5aa6fb', '#8cc8ff'],
    nuvoloso: ['#2a5fc0', '#3b75cf', '#5490dc', '#73abe6', '#97c4ee', '#bcdcf4'],
    pioggia:  ['#1e2533', '#273041', '#313c50', '#3d4960', '#4b5870', '#5b6881'],
  },
  nuvola: ['#ffffff', '#eaf1fb', '#c2d3ea', '#93a9c9'],
  nuvolaScura: ['#6c7688', '#566072', '#424b5c', '#30384a'],
  // fasce delle Ande dalla più vicina alla più lontana: [luce, base, ombra]
  ande: [['#5fd85e', '#1f9a3c', '#136f2a'], ['#7be070', '#2ab152', '#1a8640'], ['#6fe0d0', '#2fa7b0', '#22808f'], ['#a7b8ff', '#6f88ea', '#5770d2']],
  casette: ['#ff5a2a', '#ff6f91', '#ffd23f', '#22d3c5', '#8c5cff', '#fff3df', '#ff9f1c', '#3ab0ff', '#ff3d6e', '#b8f04a'],
  mattone: ['#a8401f', '#c9552a', '#e8743c', '#ff9a5c'],
  bianco: ['#d9d4c7', '#fffaf0'],
  finestre: '#2b130b', vetri: '#9be4ff',
  alberi: ['#0b6b2a', '#18923d', '#3cc45a'],
  guayacan: [['#ffae00', '#ffd400', '#fff27a'], ['#e0338a', '#ff5fb0', '#ffb3dc']],
  cavo: '#14171d', cabina: ['#fffaf0', '#14171d', '#ff3d2e'],
  facciate: ['#ff7a3d', '#ffcf3f', '#33c9c0', '#ff6fa0', '#7a6cff', '#6fd65a', '#4fb8ff', '#fff1d6'],
  graffiti: ['#ff2e88', '#ffe100', '#00e0ff', '#7dff3a', '#ff7b00', '#b45cff', '#ffffff'],
};

const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
function cerchio(x, cx, cy, r, col) {
  x.fillStyle = col; const R = Math.round(r);
  for (let yy = -R; yy <= R; yy++) for (let xx = -R; xx <= R; xx++) if (xx * xx + yy * yy <= R * R + R * 0.6) x.fillRect(Math.round(cx) + xx, Math.round(cy) + yy, 1, 1);
}
const scurisci = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16 & 255)},${f(n >> 8 & 255)},${f(n & 255)})`; };

/* ── cielo a fasce con un retino sottile tra una fascia e l'altra ── */
function cielo(fasce) {
  const [c, x] = tela(L, A), n = fasce.length;
  for (let y = 0; y < A; y++) {
    const f = Math.min(n - 1.001, (y / (A * 0.8)) * (n - 1)), i = Math.floor(f), r = f - i;
    for (let xx = 0; xx < L; xx++) {
      const su = r > 0.88 || (r > 0.72 && (xx + y) % 2 === 0);
      x.fillStyle = fasce[Math.min(n - 1, i + (su ? 1 : 0))]; x.fillRect(xx, y, 1, 1);
    }
  }
  return c;
}

/* ── cumuli con la base piatta e le torri gonfie, luce da sinistra ── */
function nuvole(rnd, W, H, n, grandezza, pal) {
  const [c, x] = tela(W, H);
  for (let k = 0; k < n; k++) {
    const cx = rnd() * W, base = H * (0.55 + rnd() * 0.35), larg = grandezza * (0.7 + rnd() * 0.9), alto = grandezza * (0.4 + rnd() * 0.9);
    const bolle = 12 + Math.floor(rnd() * 10);
    for (let b = 0; b < bolle; b++) {
      const u = rnd(), bx = cx + (rnd() - 0.5) * larg * (1 - u * 0.5), r = grandezza * (0.16 + rnd() * 0.2) * (1 - u * 0.35);
      const by = base - r * 0.5 - u * alto, R = Math.round(r);
      for (let yy = -R; yy <= R; yy++) for (let xx = -R; xx <= R; xx++) {
        if (xx * xx + yy * yy > R * R) continue;
        const py = Math.round(by + yy); if (py > base) continue;
        const o = (yy / R) * 0.55 + (xx / R) * 0.35 + ((py - (base - alto)) / (alto + 1)) * 0.5;
        x.fillStyle = pal[o < 0.05 ? 0 : o < 0.42 ? 1 : o < 0.78 ? 2 : 3];
        x.fillRect(Math.round(((bx + xx) % W + W) % W), py, 1, 1);
      }
    }
  }
  return c;
}

/* ── le Ande vere: una fascia di distanza del panorama, 1 colonna = 0,25° ── */
const ORIZZONTE = Math.round(A * 0.8), PX_GRADO = 8;
function fasciaAnde(angoli, col, rnd, conBarrios) {
  const W = angoli.length, [c, x] = tela(W, A);
  const y = (i) => ORIZZONTE - angoli[((i % W) + W) % W] * PX_GRADO;
  const cime = new Float32Array(W);
  for (let i = 0; i < W; i++) {
    const top = Math.round(y(i)); cime[i] = top;
    const pend = y(i + 3) - y(i - 3);                 // >0: il pendio scende verso destra → guarda a sinistra, verso la luce
    const tono = pend > 1.5 ? 0 : pend < -1.5 ? 2 : 1;
    x.fillStyle = col[tono]; x.fillRect(i, top, 1, A - top);
    x.fillStyle = col[0]; x.fillRect(i, top, 1, 1);                         // cresta illuminata
    if (tono !== 2) { x.fillStyle = col[tono === 0 ? 1 : 0]; if ((i * 7) % 3 === 0) x.fillRect(i, top + 1, 1, 1); }
    // bosco: righe di puntini più scuri, sfalsati
    x.fillStyle = col[2];
    for (let yy = top + 3 + (i % 2); yy < A; yy += 4) if (((i * 2654435761) ^ (yy * 40503)) % 7 < 2) x.fillRect(i, yy, 1, 1);
  }
  if (conBarrios) {
    // barrios: file di casette lungo il pendio, fitte in basso e rade verso la cresta.
    // Per lo più mattone arancio (come nelle foto), una su quattro dipinta di un colore acceso.
    for (let fila = 0; fila < 34; fila++) {
      const quota = fila / 34;                                  // 0 fondo valle, 1 vicino alla cresta
      const densita = 0.92 - quota * 0.85;
      for (let i = 0; i < W; i += 4 + Math.floor(rnd() * 2)) {
        if (rnd() > densita) continue;
        const cima = cime[i];
        const yy = Math.round(A - 2 - quota * (A - cima - 12) + Math.sin(i * 0.05 + fila) * 1.5);
        if (yy < cima + 6) continue;
        const w = 3 + Math.floor(rnd() * 2), h = 2 + (rnd() < 0.3 ? 1 : 0);
        const muro = rnd() < 0.72 ? MEDELLIN.mattone[1 + Math.floor(rnd() * 2)] : MEDELLIN.casette[Math.floor(rnd() * MEDELLIN.casette.length)];
        x.fillStyle = muro; x.fillRect(i, yy, w, h);
        x.fillStyle = scurisci(muro, 0.6); x.fillRect(i + w - 1, yy, 1, h);     // lato in ombra
        x.fillStyle = rnd() < 0.5 ? '#4a4f5a' : '#7a2e18'; x.fillRect(i, yy - 1, w, 1);   // tetto di lamiera o tegole
        if (rnd() < 0.35) { x.fillStyle = MEDELLIN.finestre; x.fillRect(i + 1, yy + 1, 1, 1); }
      }
    }
  }
  return { tela: c, cime };
}

/* ── la città: torri di mattone arancio, qualche torre bianca, guayacanes ── */
function citta(rnd) {
  const W = 1400, [c, x] = tela(W, A), suolo = Math.round(A * 0.9);
  let xx = 0;
  while (xx < W) {
    const lw = 12 + Math.floor(rnd() * 20), alto = 26 + Math.floor(rnd() * 64), top = suolo - alto;
    const bianca = rnd() < 0.18, col = bianca ? MEDELLIN.bianco : MEDELLIN.mattone;
    x.fillStyle = col[bianca ? 0 : 1]; x.fillRect(xx, top, lw, A - top);
    x.fillStyle = col[bianca ? 1 : 3]; x.fillRect(xx, top, 1, A - top);
    x.fillStyle = col[bianca ? 1 : 2]; x.fillRect(xx + 1, top, 1, A - top);
    x.fillStyle = scurisci(col[bianca ? 0 : 1], 0.7); x.fillRect(xx + lw - 2, top, 2, A - top);
    for (let fy = top + 3; fy < suolo - 2; fy += 4) for (let fx = xx + 3; fx < xx + lw - 3; fx += 3) {
      if (rnd() < 0.85) { x.fillStyle = rnd() < 0.15 ? MEDELLIN.vetri : MEDELLIN.finestre; x.fillRect(fx, fy, 1, 2); }
    }
    if (!bianca && rnd() < 0.55) { x.fillStyle = '#1b1e26'; x.fillRect(xx + 2 + Math.floor(rnd() * (lw - 6)), top - 3, 3, 3); }   // tanque nero
    xx += lw + Math.floor(rnd() * 3);
  }
  for (let k = 0; k < 170; k++) {
    const ax = rnd() * W, ay = suolo - 1 + rnd() * 10, r = 2.5 + rnd() * 4.5;
    const fiore = rnd() < 0.3 ? MEDELLIN.guayacan[rnd() < 0.6 ? 0 : 1] : null;
    const p = fiore || MEDELLIN.alberi;
    cerchio(x, ax, ay, r, fiore ? p[0] : p[0]);
    cerchio(x, ax - 1, ay - 1, r * 0.72, fiore ? p[1] : p[1]);
    cerchio(x, ax - 1.5, ay - 1.8, r * 0.35, fiore ? p[2] : p[2]);
  }
  return c;
}

/* ── la strada dietro al gioco: case di barrio una accanto all'altra ── */
function strada(rnd) {
  const W = 1600, [c, x] = tela(W, A), suolo = A - 6;
  // cielo-terra: niente; solo case
  let xx = 0;
  const pali = [];
  while (xx < W) {
    const lw = 56 + Math.floor(rnd() * 44), piani = 2 + Math.floor(rnd() * 2), hp = 32, top = suolo - piani * hp;
    const mattone = rnd() < 0.5;
    const muro = mattone ? MEDELLIN.mattone[1] : MEDELLIN.facciate[Math.floor(rnd() * MEDELLIN.facciate.length)];
    x.fillStyle = muro; x.fillRect(xx, top, lw, suolo - top);
    if (mattone) {                                                                // corsi di mattoni
      for (let yy = top; yy < suolo; yy += 3) { x.fillStyle = scurisci(muro, 0.78); x.fillRect(xx, yy, lw, 1); }
      for (let yy = top; yy < suolo; yy += 3) for (let k = ((yy / 3) % 2) * 3; k < lw; k += 6) { x.fillStyle = scurisci(muro, 0.78); x.fillRect(xx + k, yy, 1, 3); }
    }
    x.fillStyle = scurisci(muro, 1.18); x.fillRect(xx, top, 2, suolo - top);       // spigolo in luce
    x.fillStyle = scurisci(muro, 0.6); x.fillRect(xx + lw - 2, top, 2, suolo - top); // spigolo in ombra
    x.fillStyle = scurisci(muro, 0.5); x.fillRect(xx - 1, top - 2, lw + 2, 2);     // cornicione
    for (let p = 0; p < piani; p++) {
      const py = top + p * hp;
      const nf = Math.max(1, Math.floor((lw - 10) / 20));
      for (let f = 0; f < nf; f++) {
        const fx = xx + 8 + f * 20, fy = py + 8;
        x.fillStyle = MEDELLIN.finestre; x.fillRect(fx, fy, 11, 13);
        x.fillStyle = rnd() < 0.3 ? '#ffd88a' : '#3c5a7a'; x.fillRect(fx + 1, fy + 1, 9, 11);   // luce accesa o vetro
        x.fillStyle = '#1a1a1f'; for (let r = 0; r < 5; r++) x.fillRect(fx + 1 + r * 2, fy, 1, 13);   // reja
        if (p > 0 && rnd() < 0.45) {                                               // balconcino con piante
          x.fillStyle = '#1a1a1f'; x.fillRect(fx - 3, fy + 13, 17, 1); x.fillRect(fx - 3, fy + 9, 1, 5); x.fillRect(fx + 13, fy + 9, 1, 5);
          for (let k = 0; k < 6; k++) { x.fillStyle = rnd() < 0.3 ? '#ff3d6e' : MEDELLIN.alberi[1 + Math.floor(rnd() * 2)]; x.fillRect(fx - 2 + Math.floor(rnd() * 14), fy + 10 + Math.floor(rnd() * 2), 2, 2); }
        }
      }
      if (p === piani - 1 && rnd() < 0.5) {                                        // panni stesi sul tetto
        const ly = top - 8; x.fillStyle = '#1a1a1f'; x.fillRect(xx + 4, ly, lw - 8, 1);
        for (let k = xx + 6; k < xx + lw - 8; k += 5) { x.fillStyle = MEDELLIN.casette[Math.floor(rnd() * MEDELLIN.casette.length)]; x.fillRect(k, ly + 1, 3, 4); }
      }
    }
    // piano terra: saracinesca o porta, e graffiti sul muro
    x.fillStyle = '#5b6170'; x.fillRect(xx + 5, suolo - 22, 20, 22);
    for (let k = suolo - 22; k < suolo; k += 2) { x.fillStyle = '#7c8394'; x.fillRect(xx + 5, k, 20, 1); }   // saracinesca
    if (rnd() < 0.75) graffito(x, rnd, xx + 29, suolo - 18, Math.min(lw - 34, 42), 14);
    // tetto: tanque nero o ferri d'armatura (casa in obra negra)
    if (rnd() < 0.55) { x.fillStyle = '#16181f'; x.fillRect(xx + lw - 12, top - 7, 7, 6); x.fillStyle = '#2c303a'; x.fillRect(xx + lw - 12, top - 7, 7, 1); }
    else if (rnd() < 0.6) { x.fillStyle = '#5a4a3e'; for (let k = xx + 3; k < xx + lw - 3; k += 4) x.fillRect(k, top - 6, 1, 5); }
    pali.push(xx + lw + 1);
    xx += lw + 2;
  }
  // cavi tra i pali della luce: catenarie nere
  for (let i = 0; i < pali.length; i += 2) {
    const a = pali[i], b = pali[i + 2] || pali[i] + 120;
    x.fillStyle = '#20232b'; x.fillRect(a, suolo - 110, 2, 110);
    for (const dy of [0, 4, 7]) for (let k = a; k <= b; k++) {
      const t = (k - a) / (b - a); x.fillStyle = MEDELLIN.cavo; x.fillRect(k, Math.round(suolo - 108 + dy + Math.sin(t * Math.PI) * (8 + dy)), 1, 1);
    }
  }
  return c;
}

/* graffito: lettere tonde a due colori col contorno, alla buona come un tag sul muro */
function graffito(x, rnd, gx, gy, w, h) {
  if (w < 8) return;
  const c1 = MEDELLIN.graffiti[Math.floor(rnd() * MEDELLIN.graffiti.length)], c2 = MEDELLIN.graffiti[Math.floor(rnd() * MEDELLIN.graffiti.length)];
  const lettere = Math.max(2, Math.floor(w / 6));
  for (let l = 0; l < lettere; l++) {
    const lx = gx + l * 6, ly = gy + Math.floor(rnd() * 2);
    x.fillStyle = '#111'; x.fillRect(lx - 1, ly - 1, 7, h + 1);
    x.fillStyle = c1; x.fillRect(lx, ly, 5, h - 1);
    x.fillStyle = c2; x.fillRect(lx + 1, ly + Math.floor(h / 2), 3, Math.floor(h / 2) - 1);
    x.fillStyle = '#111'; x.fillRect(lx + 2, ly + 2 + Math.floor(rnd() * 3), 1, 2 + Math.floor(rnd() * 3));
  }
}

/* ── primo piano: sagome scure davanti al gioco, con un filo di luce sul bordo ── */
function primoPiano(rnd) {
  const pezzi = [];
  // foglie di banano
  for (let k = 0; k < 3; k++) {
    const [c, x] = tela(90, 120);
    for (let f = 0; f < 5; f++) {
      const a = -1.2 + f * 0.5 + (rnd() - 0.5) * 0.3, lung = 50 + rnd() * 30;
      for (let s = 0; s < lung; s++) {
        const px = 45 + Math.cos(a) * s, py = 118 - Math.sin(-a + 1.6) * s * 0.9 - s * 0.4;
        const larg = Math.sin((s / lung) * Math.PI) * 7;
        for (let w = -larg; w <= larg; w++) {
          x.fillStyle = Math.abs(w) > larg - 1 ? '#2fae4c' : (w > 0 ? '#0c3a1b' : '#0a2e16');
          x.fillRect(Math.round(px + w * Math.sin(a) * 0.6), Math.round(py + w * Math.cos(a) * 0.4), 1, 1);
        }
      }
    }
    x.fillStyle = '#0a2e16'; x.fillRect(43, 80, 4, 40);
    pezzi.push({ tela: c, sotto: true });
  }
  // lampione curvo a due bracci (come sull'Autopista a Ayurá)
  {
    const [c, x] = tela(70, 200);
    x.fillStyle = '#0d1016'; x.fillRect(33, 20, 4, 180);
    for (let i = 0; i < 26; i++) { const t = i / 26; x.fillRect(Math.round(35 + t * 26), Math.round(22 - Math.sin(t * Math.PI * 0.8) * 12), 3, 3); x.fillRect(Math.round(35 - t * 26), Math.round(22 - Math.sin(t * Math.PI * 0.8) * 12), 3, 3); }
    x.fillStyle = '#ffe9a8'; x.fillRect(58, 22, 8, 3); x.fillRect(4, 22, 8, 3);
    x.fillStyle = '#3cc45a'; x.fillRect(32, 20, 1, 180);
    pezzi.push({ tela: c, sotto: true });
  }
  return pezzi;
}

export function creaSfondo(seme = 11) {
  const rnd = casuale(seme);
  const s = { cieli: {}, ande: [], cabine: null };
  for (const k in MEDELLIN.cielo) s.cieli[k] = cielo(MEDELLIN.cielo[k]);
  s.nuvolePiccole = nuvole(rnd, 1300, 130, 8, 30, MEDELLIN.nuvola);
  s.nuvoleGrandi = nuvole(rnd, 1600, 200, 6, 85, MEDELLIN.nuvola);
  s.nuvoleScure = nuvole(rnd, 1500, 170, 16, 70, MEDELLIN.nuvolaScura);
  // fasce: la 3 è la più lontana; la 0 (colline vicine) ha i barrios
  const fattori = [0.2, 0.13, 0.08, 0.04];
  for (let b = 3; b >= 0; b--) s.ande.push({ ...fasciaAnde(ANDE.angoli[b], MEDELLIN.ande[b], rnd, b <= 1), f: fattori[b], fascia: b });
  // Metrocable sulla fascia 1: dal fondo valle fino alla cresta, dove la cresta è alta
  const f1 = s.ande.find((a) => a.fascia === 1);
  let best = 0; for (let i = 0; i < f1.cime.length; i++) if (f1.cime[i] < f1.cime[best]) best = i;
  s.cabine = { x0: best - 170, y0: A - 30, x1: best - 20, y1: f1.cime[best - 20] + 6, W: f1.cime.length, fascia: f1 };
  {
    const x = f1.tela.getContext('2d'), cb = s.cabine;
    x.fillStyle = MEDELLIN.cavo;
    for (let i = cb.x0; i <= cb.x1; i++) { const t = (i - cb.x0) / (cb.x1 - cb.x0); x.fillRect(i, Math.round(cb.y0 + (cb.y1 - cb.y0) * t + Math.sin(t * Math.PI) * 5), 1, 1); }
    for (let t = 0.1; t < 1; t += 0.22) { const px = Math.round(cb.x0 + (cb.x1 - cb.x0) * t), py = Math.round(cb.y0 + (cb.y1 - cb.y0) * t + Math.sin(t * Math.PI) * 5); x.fillRect(px, py, 1, 10); x.fillRect(px - 2, py, 5, 1); }
  }
  s.citta = citta(rnd);
  s.strada = strada(rnd);
  s.primoPiano = primoPiano(rnd);
  return s;
}

function ripeti(ctx, c, f, camx, y) {
  const w = c.width; let x = -Math.round((camx * f) % w); if (x > 0) x -= w;
  for (; x < L; x += w) ctx.drawImage(c, x, y);
}
const yStrato = (cam, f, base = 0) => Math.round(base - cam.y * f * 0.35);

/* foschia: bande orizzontali col colore basso del cielo del momento, più forte quando piove */
function foschia(ctx, meteo, y, forza) {
  const pal = MEDELLIN.cielo[meteo.f > 0.5 ? meteo.a : meteo.da];
  ctx.fillStyle = pal[pal.length - 1];
  const k = forza * (0.6 + meteo.pioggia * 0.9);
  for (let i = 0; i < 4; i++) { ctx.globalAlpha = Math.min(1, k * (0.35 - i * 0.08)); ctx.fillRect(0, y - 2 + i * 4, L, 4); }
  ctx.globalAlpha = 1;
}

export function disegnaSfondo(ctx, s, cam, meteo, t) {
  ctx.drawImage(s.cieli[meteo.da], 0, 0);
  if (meteo.f > 0) { ctx.globalAlpha = meteo.f; ctx.drawImage(s.cieli[meteo.a], 0, 0); ctx.globalAlpha = 1; }
  const vento = t * 6;
  ctx.globalAlpha = Math.max(0, 1 - meteo.grandi * 1.2); ripeti(ctx, s.nuvolePiccole, 0.03, cam.x + vento * 10, yStrato(cam, 0.03, 18));
  ctx.globalAlpha = Math.min(1, meteo.grandi); ripeti(ctx, s.nuvoleGrandi, 0.05, cam.x + vento * 6, yStrato(cam, 0.05, 30));
  ctx.globalAlpha = 1;
  for (const a of s.ande) {
    const y = yStrato(cam, a.f);
    ripeti(ctx, a.tela, a.f, cam.x, y);
    if (a.fascia === 1 && s.cabine) {                       // cabine del Metrocable
      const c = s.cabine; let ox = -Math.round((cam.x * a.f) % c.W); if (ox > 0) ox -= c.W;
      for (let k = 0; k < 7; k++) {
        const u = (t * 0.02 + k / 7) % 1, cx = c.x0 + (c.x1 - c.x0) * u, cy = c.y0 + (c.y1 - c.y0) * u + Math.sin(u * Math.PI) * 5;
        for (let rx = ox; rx < L + c.W; rx += c.W) {
          const px = Math.round(rx + cx), py = Math.round(y + cy);
          ctx.fillStyle = MEDELLIN.cabina[1]; ctx.fillRect(px, py, 1, 2);
          ctx.fillStyle = MEDELLIN.cabina[0]; ctx.fillRect(px - 1, py + 2, 4, 3);
          ctx.fillStyle = MEDELLIN.cabina[2]; ctx.fillRect(px - 1, py + 4, 4, 1);
        }
      }
    }
    foschia(ctx, meteo, y + ORIZZONTE - 4 - a.fascia * 3, 0.5 + a.fascia * 0.15);
  }
  // nuvole di pioggia basse che coprono le creste
  ctx.globalAlpha = meteo.scure; ripeti(ctx, s.nuvoleScure, 0.1, cam.x + vento * 14, yStrato(cam, 0.1, -20)); ctx.globalAlpha = 1;
  ripeti(ctx, s.citta, 0.36, cam.x, yStrato(cam, 0.36, 8));
  foschia(ctx, meteo, yStrato(cam, 0.36, A * 0.9), 0.35);
  ripeti(ctx, s.strada, 0.62, cam.x, yStrato(cam, 0.62, 10));
  // il temporale scurisce tutto lo sfondo
  if (meteo.buio > 0) { ctx.fillStyle = `rgba(14,20,38,${meteo.buio * 0.8})`; ctx.fillRect(0, 0, L, A); }
}

/* davanti a tutto: pochi pezzi scuri che scorrono più veloci della camera */
export function disegnaPrimoPiano(ctx, s, cam) {
  const f = 1.35, passo = 520;
  const inizio = Math.floor((cam.x * f) / passo) - 1;
  for (let k = inizio; k < inizio + 3; k++) {
    const pezzo = s.primoPiano[((k % s.primoPiano.length) + s.primoPiano.length) % s.primoPiano.length];
    const x = Math.round(k * passo + ((k * 7919) % 180) - cam.x * f);
    const y = Math.round(A - pezzo.tela.height + 30 - (cam.y * 0.15));
    ctx.drawImage(pezzo.tela, x, y);
  }
}
