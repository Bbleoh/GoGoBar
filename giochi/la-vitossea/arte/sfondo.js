/* ════════════════════════════════════════════════════════════════
   SFONDO DI MEDELLÍN: tanti strati (parallasse), col tempo che cambia.
   Dal fondo:
     cielo (sereno blu intenso / cumuli / temporale) e nuvole
     le Ande VERE viste da Ayurá, dipinte pixel per pixel dai dati di quota
       (dati/ande-0..3.png, da strumenti/ande.py): 4 fasce di distanza, con la città in valle
     banchi di nuvole basse che si appoggiano tra le creste, e il Metrocable
     la città di mattone coi guayacanes fioriti
     la strada dietro al gioco: case dipinte o di mattone, rejas, balconi, panni stesi, graffiti, cavi
   e davanti a tutto (disegnaPrimoPiano): foglie di banano e pali, scuri e sfocati (profondità di campo).
   Gli strati di sfondo sono appena appena sfocati, di più quanto più sono lontani;
   più sono vicini più stanno in penombra, così il piano del gioco è quello col contrasto più forte.
   f = quanto uno strato segue la camera (0 fermo, 1 come il livello, >1 davanti).
════════════════════════════════════════════════════════════════ */
import { L, A } from '../motore/schermo.js';
import { casuale } from './tile.js';

const carica = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const ANDE = await Promise.all([0, 1, 2, 3].map((b) => carica(new URL(`../dati/ande-${b}.png`, import.meta.url).href)));
const ANDE_ORIZZONTE = 118;                  // riga dell'orizzonte nelle immagini (strumenti/ande.py)

export const MEDELLIN = {
  cielo: {
    sereno:   ['#062f9c', '#0a40b8', '#1456cf', '#246fde', '#3e8ae8', '#6aa9ee'],
    nuvoloso: ['#2453a6', '#3466b4', '#4a7ec2', '#6596cd', '#83aed6', '#a3c3de'],
    pioggia:  ['#1a202c', '#222a38', '#2b3546', '#364256', '#435068', '#525f78'],
  },
  nuvola: ['#f4f7fb', '#d9e4f2', '#aebfd9', '#7f93b8'],
  nuvolaScura: ['#606a7d', '#4c5568', '#3a4355', '#2a3242'],
  banco: ['#c9d6ea', '#a8bbd8', '#8299c2'],
  mattone: ['#8e3417', '#b04a22', '#d0632f', '#ee8550'],
  bianco: ['#bdb8ad', '#e6e1d5'],
  finestre: '#24110a', vetri: '#86c9ec',
  alberi: ['#0a4f22', '#147031', '#2b9a47'],
  guayacan: [['#d98e00', '#f5b800', '#ffe66a'], ['#b5306f', '#e8529d', '#ff9fcd']],
  cavo: '#14171d', cabina: ['#f1ece0', '#14171d', '#e0392b'],
  facciate: ['#e06a35', '#e8b632', '#2aa9a1', '#e05f8c', '#6a5ee0', '#5cb84c', '#3f9de0', '#e9dcc0'],
  graffiti: ['#ff2e88', '#ffe100', '#00e0ff', '#7dff3a', '#ff7b00', '#b45cff', '#ffffff'],
};

const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
function cerchio(x, cx, cy, r, col) {
  x.fillStyle = col; const R = Math.round(r);
  for (let yy = -R; yy <= R; yy++) for (let xx = -R; xx <= R; xx++) if (xx * xx + yy * yy <= R * R + R * 0.6) x.fillRect(Math.round(cx) + xx, Math.round(cy) + yy, 1, 1);
}
const scurisci = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16 & 255)},${f(n >> 8 & 255)},${f(n & 255)})`; };

/* ── sfocatura e penombra, fatte una volta sola quando si crea lo sfondo ── */
function sfoca(c, peso, passate = 1) {
  // filtro a 3 colpi [peso, 1, peso] in orizzontale e verticale, coi colori premoltiplicati per l'alfa
  const x = c.getContext('2d'), img = x.getImageData(0, 0, c.width, c.height), d = img.data, w = c.width, h = c.height;
  const buf = new Float32Array(d.length);
  for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; buf[i] = d[i] * a; buf[i + 1] = d[i + 1] * a; buf[i + 2] = d[i + 2] * a; buf[i + 3] = d[i + 3]; }
  const tmp = new Float32Array(d.length);
  for (let p = 0; p < passate; p++) {
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) {
        const i = (y * w + xx) * 4;
        const a = dx ? ((y * w + ((xx - 1 + w) % w)) * 4) : (Math.max(0, y - 1) * w + xx) * 4;
        const b = dx ? ((y * w + ((xx + 1) % w)) * 4) : (Math.min(h - 1, y + 1) * w + xx) * 4;
        for (let k = 0; k < 4; k++) tmp[i + k] = (buf[i + k] + (buf[a + k] + buf[b + k]) * peso) / (1 + 2 * peso);
      }
      buf.set(tmp);
    }
  }
  for (let i = 0; i < d.length; i += 4) {
    const a = buf[i + 3] / 255;
    d[i] = a ? buf[i] / a : 0; d[i + 1] = a ? buf[i + 1] / a : 0; d[i + 2] = a ? buf[i + 2] / a : 0; d[i + 3] = buf[i + 3];
  }
  x.putImageData(img, 0, 0);
  return c;
}
function penombra(c, k, col = [20, 28, 60], velo = 0) {
  // scurisce (k < 1) e spinge un filo verso un blu notte: i piani vicini dello sfondo stanno in ombra
  const x = c.getContext('2d'), img = x.getImageData(0, 0, c.width, c.height), d = img.data;
  for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) d[i + j] = d[i + j] * k * (1 - velo) + col[j] * velo;
  x.putImageData(img, 0, 0);
  return c;
}
function daImmagine(img) { const [c, x] = tela(img.width, img.height); x.drawImage(img, 0, 0); return c; }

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

/* ── banchi di nuvole basse: strisce lunghe e gonfie in cima, che si posano tra le creste ── */
function banchi(rnd, W, H) {
  const [c, x] = tela(W, H), pal = MEDELLIN.banco;
  for (let k = 0; k < 7; k++) {
    const x0 = rnd() * W, lung = 160 + rnd() * 260, base = H - 6 - rnd() * 14;
    for (let i = 0; i < lung; i++) {
      const u = i / lung, gonfio = Math.sin(u * Math.PI) * (8 + 6 * Math.sin(i * 0.11 + k)) + Math.sin(i * 0.37 + k * 3) * 2;
      const top = Math.round(base - Math.max(1, gonfio));
      for (let y = top; y <= base; y++) {
        const t = (y - top) / Math.max(1, base - top);
        x.fillStyle = pal[t < 0.25 ? 0 : t < 0.7 ? 1 : 2];
        x.fillRect(Math.round((x0 + i) % W), y, 1, 1);
      }
    }
  }
  return sfoca(c, 0.5, 2);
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
    const p = rnd() < 0.3 ? MEDELLIN.guayacan[rnd() < 0.6 ? 0 : 1] : MEDELLIN.alberi;
    cerchio(x, ax, ay, r, p[0]); cerchio(x, ax - 1, ay - 1, r * 0.72, p[1]); cerchio(x, ax - 1.5, ay - 1.8, r * 0.35, p[2]);
  }
  return sfoca(penombra(c, 0.86, [24, 34, 70], 0.08), 0.22);
}

/* ── la strada dietro al gioco: case di barrio una accanto all'altra ── */
function strada(rnd) {
  const W = 1600, [c, x] = tela(W, A), suolo = A - 6;
  let xx = 0;
  const pali = [];
  while (xx < W) {
    const lw = 56 + Math.floor(rnd() * 44), piani = 2 + Math.floor(rnd() * 2), hp = 32, top = suolo - piani * hp;
    const mattone = rnd() < 0.5;
    const muro = mattone ? MEDELLIN.mattone[1] : MEDELLIN.facciate[Math.floor(rnd() * MEDELLIN.facciate.length)];
    x.fillStyle = muro; x.fillRect(xx, top, lw, suolo - top);
    if (mattone) {
      for (let yy = top; yy < suolo; yy += 3) { x.fillStyle = scurisci(muro, 0.78); x.fillRect(xx, yy, lw, 1); }
      for (let yy = top; yy < suolo; yy += 3) for (let k = ((yy / 3) % 2) * 3; k < lw; k += 6) { x.fillStyle = scurisci(muro, 0.78); x.fillRect(xx + k, yy, 1, 3); }
    }
    x.fillStyle = scurisci(muro, 1.15); x.fillRect(xx, top, 2, suolo - top);
    x.fillStyle = scurisci(muro, 0.6); x.fillRect(xx + lw - 2, top, 2, suolo - top);
    x.fillStyle = scurisci(muro, 0.5); x.fillRect(xx - 1, top - 2, lw + 2, 2);
    for (let p = 0; p < piani; p++) {
      const py = top + p * hp;
      const nf = Math.max(1, Math.floor((lw - 10) / 20));
      for (let f = 0; f < nf; f++) {
        const fx = xx + 8 + f * 20, fy = py + 8;
        x.fillStyle = MEDELLIN.finestre; x.fillRect(fx, fy, 11, 13);
        x.fillStyle = rnd() < 0.3 ? '#f0c878' : '#34506c'; x.fillRect(fx + 1, fy + 1, 9, 11);
        x.fillStyle = '#1a1a1f'; for (let r = 0; r < 5; r++) x.fillRect(fx + 1 + r * 2, fy, 1, 13);
        if (p > 0 && rnd() < 0.45) {
          x.fillStyle = '#1a1a1f'; x.fillRect(fx - 3, fy + 13, 17, 1); x.fillRect(fx - 3, fy + 9, 1, 5); x.fillRect(fx + 13, fy + 9, 1, 5);
          for (let k = 0; k < 6; k++) { x.fillStyle = rnd() < 0.3 ? '#e8406a' : MEDELLIN.alberi[1 + Math.floor(rnd() * 2)]; x.fillRect(fx - 2 + Math.floor(rnd() * 14), fy + 10 + Math.floor(rnd() * 2), 2, 2); }
        }
      }
      if (p === piani - 1 && rnd() < 0.5) {
        const ly = top - 8; x.fillStyle = '#1a1a1f'; x.fillRect(xx + 4, ly, lw - 8, 1);
        for (let k = xx + 6; k < xx + lw - 8; k += 5) { x.fillStyle = MEDELLIN.facciate[Math.floor(rnd() * MEDELLIN.facciate.length)]; x.fillRect(k, ly + 1, 3, 4); }
      }
    }
    x.fillStyle = '#4f5563'; x.fillRect(xx + 5, suolo - 22, 20, 22);
    for (let k = suolo - 22; k < suolo; k += 2) { x.fillStyle = '#6c7383'; x.fillRect(xx + 5, k, 20, 1); }
    if (rnd() < 0.75) graffito(x, rnd, xx + 29, suolo - 18, Math.min(lw - 34, 42), 14);
    if (rnd() < 0.55) { x.fillStyle = '#16181f'; x.fillRect(xx + lw - 12, top - 7, 7, 6); x.fillStyle = '#2c303a'; x.fillRect(xx + lw - 12, top - 7, 7, 1); }
    else if (rnd() < 0.6) { x.fillStyle = '#5a4a3e'; for (let k = xx + 3; k < xx + lw - 3; k += 4) x.fillRect(k, top - 6, 1, 5); }
    pali.push(xx + lw + 1);
    xx += lw + 2;
  }
  for (let i = 0; i < pali.length; i += 2) {
    const a = pali[i], b = pali[i + 2] || pali[i] + 120;
    x.fillStyle = '#20232b'; x.fillRect(a, suolo - 110, 2, 110);
    for (const dy of [0, 4, 7]) for (let k = a; k <= b; k++) {
      const t = (k - a) / (b - a); x.fillStyle = MEDELLIN.cavo; x.fillRect(k, Math.round(suolo - 108 + dy + Math.sin(t * Math.PI) * (8 + dy)), 1, 1);
    }
  }
  return sfoca(penombra(c, 0.72, [22, 30, 66], 0.12), 0.15);
}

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

/* ── primo piano: sagome vicinissime alla camera, scure e sfocate ── */
function primoPiano(rnd) {
  const pezzi = [];
  const scuro = ['#0a1a12', '#0d2318', '#12301f'];
  // cespi di banano: 4-5 foglie larghe con la costola, i bordi strappati
  for (let k = 0; k < 3; k++) {
    const [c, x] = tela(200, 220);
    const piede = [100, 220];
    for (let f = 0; f < 5; f++) {
      const ang = -2.6 + f * 0.55 + (rnd() - 0.5) * 0.25, lung = 110 + rnd() * 60, larg = 22 + rnd() * 10;
      const curva = (rnd() - 0.5) * 0.6;
      for (let s = 0; s < lung; s++) {
        const u = s / lung, a = ang + curva * u;
        const cx = piede[0] + Math.cos(a) * s, cy = piede[1] - 60 + Math.sin(a) * s * 0.9 - (1 - u) * 30;
        const meta = Math.sin(Math.min(1, u * 1.3) * Math.PI) * larg * (0.8 + 0.2 * Math.sin(s * 0.9));   // bordo strappato
        for (let w = -meta; w <= meta; w++) {
          if (((s * 13 + Math.round(w) * 7) % 23 === 0) && Math.abs(w) > meta * 0.4) continue;    // strappi
          x.fillStyle = Math.abs(w) < 1 ? scuro[2] : w > 0 ? scuro[1] : scuro[0];
          x.fillRect(Math.round(cx - Math.sin(a) * w), Math.round(cy + Math.cos(a) * w), 1, 1);
        }
      }
    }
    x.fillStyle = scuro[0]; x.fillRect(94, 150, 12, 70);
    pezzi.push({ tela: sfoca(c, 1, 6), y: 40 });
  }
  // palo della luce con tre cavi che escono dall'inquadratura
  {
    const [c, x] = tela(240, A + 40);
    x.fillStyle = '#07090d'; x.fillRect(110, 0, 12, A + 40); x.fillRect(80, 30, 72, 6);
    for (const dy of [0, 10, 20]) for (let i = 0; i < 240; i++) x.fillRect(i, Math.round(32 + dy + Math.pow((i - 116) / 116, 2) * -14 + 14), 1, 2);
    pezzi.push({ tela: sfoca(c, 1, 4), y: -A * 0.45 });
  }
  return pezzi;
}

export function creaSfondo(seme = 11) {
  const rnd = casuale(seme);
  const s = { cieli: {}, ande: [], cabine: null };
  for (const k in MEDELLIN.cielo) s.cieli[k] = cielo(MEDELLIN.cielo[k]);
  s.nuvolePiccole = sfoca(nuvole(rnd, 1300, 130, 8, 30, MEDELLIN.nuvola), 0.35);
  s.nuvoleGrandi = sfoca(nuvole(rnd, 1600, 200, 6, 85, MEDELLIN.nuvola), 0.35);
  s.nuvoleScure = sfoca(nuvole(rnd, 1500, 170, 16, 70, MEDELLIN.nuvolaScura), 0.4);
  s.banchi = banchi(rnd, 1500, 50);
  // le Ande dipinte: dalla più lontana (3) alla più vicina (0); più lontana = un filo più sfocata
  const fattori = [0.2, 0.13, 0.08, 0.04], sfocatura = [0.15, 0.22, 0.3, 0.4];
  for (const b of [3, 2, 1, 0]) s.ande.push({ tela: sfoca(daImmagine(ANDE[b]), sfocatura[b]), f: fattori[b], fascia: b });
  // Metrocable sulla fascia 1: dal fondo valle su verso la cresta più alta
  const f1 = s.ande.find((a) => a.fascia === 1), W1 = f1.tela.width;
  const alfa = f1.tela.getContext('2d').getImageData(0, 0, W1, f1.tela.height).data;
  const cima = (i) => { for (let y = 0; y < f1.tela.height; y++) if (alfa[(y * W1 + ((i % W1) + W1) % W1) * 4 + 3] > 0) return y; return f1.tela.height; };
  let best = 200; for (let i = 200; i < W1 - 200; i += 2) if (cima(i) < cima(best)) best = i;
  s.cabine = { x0: best - 150, y0: ANDE_ORIZZONTE + 18, x1: best - 12, y1: cima(best - 12) + 5, W: W1 };
  {
    const x = f1.tela.getContext('2d'), cb = s.cabine;
    x.fillStyle = MEDELLIN.cavo;
    for (let i = cb.x0; i <= cb.x1; i++) { const t = (i - cb.x0) / (cb.x1 - cb.x0); x.fillRect(i, Math.round(cb.y0 + (cb.y1 - cb.y0) * t + Math.sin(t * Math.PI) * 5), 1, 1); }
    for (let t = 0.1; t < 1; t += 0.22) { const px = Math.round(cb.x0 + (cb.x1 - cb.x0) * t), py = Math.round(cb.y0 + (cb.y1 - cb.y0) * t + Math.sin(t * Math.PI) * 5); x.fillRect(px, py, 1, 9); x.fillRect(px - 2, py, 5, 1); }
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
// in verticale gli strati si spostano rispetto alla camera "a terra" (cam.rif), non rispetto all'alto del livello
const yStrato = (cam, f, base = 0) => Math.round(base - (cam.y - (cam.rif || 0)) * f * 0.35);
const ORIZZONTE = Math.round(A * 0.8);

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
    const y = yStrato(cam, a.f, ORIZZONTE - ANDE_ORIZZONTE);
    ripeti(ctx, a.tela, a.f, cam.x, y);
    if (a.fascia === 1 && s.cabine) {                       // cabine del Metrocable
      const c = s.cabine; let ox = -Math.round((cam.x * a.f) % c.W); if (ox > 0) ox -= c.W;
      for (let k = 0; k < 7; k++) {
        const u = (t * 0.02 + k / 7) % 1, cx = c.x0 + (c.x1 - c.x0) * u, cy = c.y0 + (c.y1 - c.y0) * u + Math.sin(u * Math.PI) * 5;
        for (let rx = ox; rx < L + c.W; rx += c.W) {
          const px = Math.round(rx + cx), py = Math.round(y + cy);
          ctx.fillStyle = MEDELLIN.cabina[1]; ctx.fillRect(px, py, 1, 2);
          ctx.fillStyle = MEDELLIN.cabina[0]; ctx.fillRect(px - 1, py + 2, 3, 2);
          ctx.fillStyle = MEDELLIN.cabina[2]; ctx.fillRect(px - 1, py + 3, 3, 1);
        }
      }
    }
    if (a.fascia === 2) {                                   // banchi di nuvole basse tra le creste lontane e quelle vicine
      ctx.globalAlpha = 0.45 + meteo.grandi * 0.3 + meteo.pioggia * 0.25;
      ripeti(ctx, s.banchi, a.f * 1.2, cam.x + vento * 3, y + ANDE_ORIZZONTE - 52);
      ctx.globalAlpha = 1;
    }
    foschia(ctx, meteo, y + ANDE_ORIZZONTE - 4 - a.fascia * 3, 0.45 + a.fascia * 0.12);
  }
  ctx.globalAlpha = meteo.scure; ripeti(ctx, s.nuvoleScure, 0.1, cam.x + vento * 14, yStrato(cam, 0.1, -20)); ctx.globalAlpha = 1;
  ripeti(ctx, s.citta, 0.36, cam.x, yStrato(cam, 0.36, 8));
  foschia(ctx, meteo, yStrato(cam, 0.36, A * 0.9), 0.3);
  ripeti(ctx, s.strada, 0.62, cam.x, yStrato(cam, 0.62, 10));
  if (meteo.buio > 0) { ctx.fillStyle = `rgba(14,20,38,${meteo.buio * 0.8})`; ctx.fillRect(0, 0, L, A); }
}

/* davanti a tutto: pochi pezzi scuri e sfocati che passano più veloci della camera */
export function disegnaPrimoPiano(ctx, s, cam) {
  const f = 1.45, passo = 620;
  const inizio = Math.floor((cam.x * f) / passo) - 1;
  for (let k = inizio; k < inizio + 3; k++) {
    const pezzo = s.primoPiano[((k % s.primoPiano.length) + s.primoPiano.length) % s.primoPiano.length];
    const x = Math.round(k * passo + ((k * 7919) % 220) - cam.x * f);
    const y = Math.round(A - pezzo.tela.height * 0.55 + pezzo.y - (cam.y - (cam.rif || 0)) * 0.12);   // spuntano solo dal bordo basso
    ctx.drawImage(pezzo.tela, x, y);
  }
}
