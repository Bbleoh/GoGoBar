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
import { T } from '../motore/mondo.js';
import { casuale } from './tile.js';
import { creaNuvole, disegnaNuvole, creaCieli } from './nuvole.js';
import { dipingiCielo, CIELO_OVEST, CIELO_ORO, CIELO_ALBA, MONTI, ricolora, hex, mix, rampaHex, h2 } from './alba.js';

const carica = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const ANDE = await Promise.all([0, 1, 2, 3].map((b) => carica(new URL(`../dati/ande-${b}.png`, import.meta.url).href)));
const ANDE_ORIZZONTE = 78;                   // riga dell'orizzonte nelle immagini (strumenti/ande.py)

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
  const finestre = [];                                     // (dove sono le finestre: la sera, livello 4, alcune si accendono)
  while (xx < W) {
    const lw = 7 + Math.floor(rnd() * 12), alto = 16 + Math.floor(rnd() * 40), top = suolo - alto;
    const bianca = rnd() < 0.18, col = bianca ? MEDELLIN.bianco : MEDELLIN.mattone;
    x.fillStyle = col[bianca ? 0 : 1]; x.fillRect(xx, top, lw, A - top);
    x.fillStyle = col[bianca ? 1 : 3]; x.fillRect(xx, top, 1, A - top);
    x.fillStyle = col[bianca ? 1 : 2]; x.fillRect(xx + 1, top, 1, A - top);
    x.fillStyle = scurisci(col[bianca ? 0 : 1], 0.7); x.fillRect(xx + lw - 2, top, 2, A - top);
    for (let fy = top + 3; fy < suolo - 2; fy += 4) for (let fx = xx + 3; fx < xx + lw - 3; fx += 3) {
      if (rnd() < 0.85) { x.fillStyle = rnd() < 0.15 ? MEDELLIN.vetri : MEDELLIN.finestre; x.fillRect(fx, fy, 1, 2); finestre.push(fx, fy); }
    }
    if (!bianca && rnd() < 0.55) { x.fillStyle = '#1b1e26'; x.fillRect(xx + 2 + Math.floor(rnd() * (lw - 6)), top - 3, 3, 3); }   // tanque nero
    xx += lw + Math.floor(rnd() * 3);
  }
  for (let k = 0; k < 170; k++) {
    const ax = rnd() * W, ay = suolo - 1 + rnd() * 6, r = 1.5 + rnd() * 3;
    const p = rnd() < 0.3 ? MEDELLIN.guayacan[rnd() < 0.6 ? 0 : 1] : MEDELLIN.alberi;
    cerchio(x, ax, ay, r, p[0]); cerchio(x, ax - 1, ay - 1, r * 0.72, p[1]); cerchio(x, ax - 1.5, ay - 1.8, r * 0.35, p[2]);
  }
  const out = sfoca(penombra(c, 0.86, [24, 34, 70], 0.08), 0.22); out.finestre = finestre;
  return out;
}

/* ── la strada dietro al gioco: case di barrio una accanto all'altra ── */
function strada(rnd) {
  const W = 1600, [c, x] = tela(W, A), suolo = A - 6;
  let xx = 0;
  const pali = [], finestre = [];
  while (xx < W) {
    const lw = 26 + Math.floor(rnd() * 20), piani = 2 + Math.floor(rnd() * 2), hp = 14, top = suolo - piani * hp;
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
      const nf = Math.max(1, Math.floor((lw - 6) / 9));
      for (let f = 0; f < nf; f++) {
        const fx = xx + 4 + f * 9, fy = py + 4;
        x.fillStyle = MEDELLIN.finestre; x.fillRect(fx, fy, 5, 6);
        x.fillStyle = rnd() < 0.3 ? '#f0c878' : '#34506c'; x.fillRect(fx + 1, fy + 1, 3, 4); finestre.push(fx + 1, fy + 1);
        x.fillStyle = '#1a1a1f'; for (let r = 0; r < 2; r++) x.fillRect(fx + 1 + r * 2, fy, 1, 6);
        if (p > 0 && rnd() < 0.45) {
          x.fillStyle = '#1a1a1f'; x.fillRect(fx - 1, fy + 6, 7, 1);
          for (let k = 0; k < 3; k++) { x.fillStyle = rnd() < 0.3 ? '#e8406a' : MEDELLIN.alberi[1 + Math.floor(rnd() * 2)]; x.fillRect(fx + Math.floor(rnd() * 5), fy + 5, 1, 1); }
        }
      }
      if (p === piani - 1 && rnd() < 0.5) {
        const ly = top - 4; x.fillStyle = '#1a1a1f'; x.fillRect(xx + 2, ly, lw - 4, 1);
        for (let k = xx + 3; k < xx + lw - 4; k += 3) { x.fillStyle = MEDELLIN.facciate[Math.floor(rnd() * MEDELLIN.facciate.length)]; x.fillRect(k, ly + 1, 2, 2); }
      }
    }
    x.fillStyle = '#4f5563'; x.fillRect(xx + 3, suolo - 10, 9, 10);
    for (let k = suolo - 10; k < suolo; k += 2) { x.fillStyle = '#6c7383'; x.fillRect(xx + 3, k, 9, 1); }
    if (rnd() < 0.75) graffito(x, rnd, xx + 14, suolo - 8, Math.min(lw - 16, 18), 6);
    if (rnd() < 0.55) { x.fillStyle = '#16181f'; x.fillRect(xx + lw - 6, top - 3, 3, 3); }
    else if (rnd() < 0.6) { x.fillStyle = '#5a4a3e'; for (let k = xx + 2; k < xx + lw - 2; k += 3) x.fillRect(k, top - 3, 1, 2); }
    pali.push(xx + lw + 1);
    xx += lw + 2;
  }
  for (let i = 0; i < pali.length; i += 2) {
    const a = pali[i], b = pali[i + 2] || pali[i] + 120;
    x.fillStyle = '#20232b'; x.fillRect(a, suolo - 48, 1, 48);
    for (const dy of [0, 4, 7]) for (let k = a; k <= b; k++) {
      const t = (k - a) / (b - a); x.fillStyle = MEDELLIN.cavo; x.fillRect(k, Math.round(suolo - 46 + dy * 0.6 + Math.sin(t * Math.PI) * (4 + dy * 0.5)), 1, 1);
    }
  }
  const out = sfoca(penombra(c, 0.72, [22, 30, 66], 0.12), 0.15); out.finestre = finestre;
  return out;
}

function graffito(x, rnd, gx, gy, w, h) {
  if (w < 8) return;
  const c1 = MEDELLIN.graffiti[Math.floor(rnd() * MEDELLIN.graffiti.length)], c2 = MEDELLIN.graffiti[Math.floor(rnd() * MEDELLIN.graffiti.length)];
  const lettere = Math.max(2, Math.floor(w / 4));
  for (let l = 0; l < lettere; l++) {
    const lx = gx + l * 4, ly = gy + Math.floor(rnd() * 2);
    x.fillStyle = '#111'; x.fillRect(lx - 1, ly - 1, 5, h + 1);
    x.fillStyle = c1; x.fillRect(lx, ly, 3, h - 1);
    x.fillStyle = c2; x.fillRect(lx + 1, ly + Math.floor(h / 2), 1, Math.floor(h / 2) - 1);
  }
}

/* ── primo piano: le piante dipinte (strumenti/foglie.py) vicinissime alla camera, quindi scure e sfocate,
   e la cornice di piante agli angoli. Le piante si muovono col vento (di più quando piove). ── */
const NOMI_FOGLIE = ['banano', 'palma', 'guayacan', 'buganvilla', 'banano2', 'heliconia', 'guadua', 'felce', 'lampione'];
const FOGLIA = Object.fromEntries(await Promise.all(NOMI_FOGLIE.map(async (n) => [n, await carica(new URL(`../dati/foglie-${n}.png`, import.meta.url).href)])));
const SCURO = (c) => sfoca(penombra(c, 0.32, [10, 26, 30], 0.3), 1, 4);     // vicinissimo alla camera: scuro e sfocato

/* una pianta girata, specchiata e/o rimpicciolita, e la scatola di quello che c'è davvero dentro (pixel non trasparenti) */
function prepara(img, specchia = false, scala = 1, gradi = 0) {
  // 8 px di margine tutto intorno: la sfocatura non deve finire tagliata dritta sul bordo della tela
  const r = gradi * Math.PI / 180, w = img.width * scala, h = img.height * scala, m = 8;
  const W = Math.ceil(Math.abs(w * Math.cos(r)) + Math.abs(h * Math.sin(r))) + m * 2, H = Math.ceil(Math.abs(w * Math.sin(r)) + Math.abs(h * Math.cos(r))) + m * 2;
  const [c, x] = tela(W, H);
  x.imageSmoothingQuality = 'high';
  x.translate(W / 2, H / 2); x.rotate(r); if (specchia) x.scale(-1, 1);
  x.drawImage(img, -w / 2, -h / 2, w, h);
  return c;
}
function scatola(c) {
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 40) {
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return { x0, y0, x1, y1 };
}

/* le piante davanti: messe nel livello da chi lo disegna (livelli/*.js), come oggetti veri vicinissimi alla camera.
   Si muovono più veloci del gioco in tutte e due le direzioni (parallasse VICINO): salendo, quelle in basso
   scendono via e quelle appese in alto entrano. pezzi: [{ pianta, x, y, ancora: 'basso'|'alto', scala, gradi, specchia }]
   x, y = punto d'attacco nel mondo: la base per 'basso', il punto da cui pende per 'alto'.
   Le immagini delle piante sono tagliate dritte dove attaccano (il gambo, il fusto, il ramo): quel lato non deve
   vedersi mai. Per ogni pianta si calcola quanto può salire e scendere la camera mentre la pianta è sullo schermo
   (dal piano più alto lì vicino, più un salto) e si sposta il punto d'attacco quanto serve a tenerlo fuori.
   Le piante tagliate anche di lato (guayacán, guadua) non vanno messe nel mondo: il lato tagliato passerebbe davanti.
   La camera sta dentro la stanza: quanto sale e scende si calcola sulle stanze da cui la pianta si vede (stanze),
   non sul livello intero (sennò in un livello alto le piante finirebbero sempre fuori dallo schermo). */
const VICINO = 1.3;
export function piantePrimoPiano(pezzi, m, stanze = null) {
  const tutte = stanze && stanze.length ? stanze : [{ x0: 0, y0: 0, x1: m.larghezza, y1: m.altezza }];
  // le stanze da cui la pianta (larga w, attaccata a x) entra nello schermo: il centro della camera sta in [x0 + L/2, x1 - L/2]
  const daDove = (x, w) => {
    const r = (L / 2 + w) / VICINO;
    const qui = tutte.filter((q) => Math.max(q.x0 + L / 2, Math.min(q.x1 - L / 2, x)) > x - r && Math.min(q.x1 - L / 2, Math.max(q.x0 + L / 2, x)) < x + r);
    return qui.length ? qui : tutte;
  };
  // tra quelle, se ce n'è una che contiene il punto d'attacco, solo quella (una stanza sopra o sotto non sposta la pianta)
  const dove = (p, w) => { const qui = daDove(p.x, w), dentro = qui.filter((q) => q.y0 <= p.y && p.y < q.y1); return dentro.length ? dentro : qui; };
  // il piano più alto (dove Vito può stare in piedi) tra le colonne x0..x1 del livello
  const pianoPiuAlto = (x0, x1) => {
    let alto = m.altezza;
    for (let cx = Math.max(0, Math.floor(x0 / T)); cx <= Math.min(m.l - 1, Math.floor(x1 / T)); cx++)
      for (let cy = 1; cy < m.a; cy++) { const t = m.tipo(cx, cy); if ((t === 1 || t === 2) && m.tipo(cx, cy - 1) !== 1) { alto = Math.min(alto, cy * T); break; } }
    return alto;
  };
  return pezzi.map((p, k) => {
    const c = SCURO(prepara(FOGLIA[p.pianta], !!p.specchia, p.scala || 1, p.gradi || 0)), b = scatola(c);
    const ax = (b.x0 + b.x1) / 2, ay = p.ancora === 'alto' ? b.y0 : b.y1;
    const ancora = p.ancora || 'basso';
    // quanto sale e scende la camera mentre la pianta si vede: dentro le stanze da cui si vede, e non più su
    // di quanto serve per Vito sul piano più alto lì vicino (la camera lo segue con un po' d'anticipo)
    const qui = dove(p, c.width), raggio = (L / 2 + c.width) / VICINO + 30;
    const camYmax = Math.max(...qui.map((q) => Math.max(q.y0, q.y1 - A)));
    const camYsu = Math.min(...qui.map((q) => q.y0));
    const camYmin = Math.max(camYsu, Math.min(camYmax, pianoPiuAlto(p.x - raggio, p.x + raggio) - 50 - 16 - A * 0.55));
    // l'attacco sullo schermo è (y - (camY + A/2)) * VICINO + A/2: lo si tiene sopra lo 0 (alto) o sotto A (basso)
    const y = ancora === 'alto' ? Math.min(p.y, camYmin + A / 2 - (A / 2 + 8) / VICINO)      // 8 px di margine: anche con la scossa
                                : Math.max(p.y, camYmax + A / 2 + (A / 2 + 8) / VICINO);
    return { tela: c, x: p.x, y, ax, ay, ancora, rigido: p.pianta === 'lampione', fase: k * 1.7, scatola: b, alfa: 1 };
  });
}

/* i lampioni di strada dietro al gioco: alti ~5 volte Vito, appena sfocati e in ombra */
const SCALA_LAMPIONE = 0.5;
function lampioni() {
  return sfoca(penombra(prepara(FOGLIA.lampione, false, SCALA_LAMPIONE), 0.8, [30, 40, 70], 0.1), 0.3);
}

/* il vento (m.vento del meteo, px/s, verso sinistra): le punte si piegano più dell'attaccatura.
   ancora = 'basso' (pianta che sale) o 'alto' (ramo che pende). Si disegna a strisce orizzontali di 3 px,
   ognuna spostata di quanto è lontana dall'attaccatura: piega = dove il vento la spinge (segue le raffiche),
   forza = quanto ondeggia, frullo = il tremito veloce delle foglie sotto la pioggia. */
function ondeggia(ctx, img, x, y, ancora, v, t, fase) {
  const h = img.height;
  for (let sy = 0; sy < h; sy += 3) {
    const lontano = Math.pow(ancora === 'basso' ? 1 - sy / h : sy / h, 1.6);
    const dx = Math.round(lontano * (v.piega + v.forza * (Math.sin(t * 1.3 + fase + sy * 0.015) + 0.35 * Math.sin(t * 3.1 + fase * 2))
                                    + v.frullo * Math.sin(t * 7.3 + fase * 3 + sy * 0.09)));
    const sh = Math.min(3, h - sy);
    ctx.drawImage(img, 0, sy, img.width, sh, Math.round(x) + dx, Math.round(y) + sy, img.width, sh);
  }
}
function vento(meteo) {
  const w = meteo ? meteo.vento : -10, pioggia = meteo ? meteo.pioggia : 0, raffica = meteo ? meteo.raffica : 1;
  return { piega: w * 0.05, forza: 1.2 + Math.abs(w) * 0.025, frullo: 0.4 + pioggia * 1.6 * raffica };
}

/* opz.alba: prepara anche i colori dell'alba (il prologo: si passa dall'alba rosa al giorno, vedi disegnaSfondo) */
export function creaSfondo(seme = 11, opz = {}) {
  const rnd = casuale(seme);
  const s = { cieli: {}, ande: [], cabine: null };
  s.cieli = creaCieli();                                   // cieli e nuvole in stile Celeste (arte/nuvole.js)
  s.nuvole = creaNuvole();
  s.banchi = banchi(rnd, 1000, 32);
  // le Ande dipinte: dalla più lontana (3) alla più vicina (0); più lontana = un filo più sfocata
  const fattori = [0.2, 0.13, 0.08, 0.04], sfocatura = [0.15, 0.22, 0.3, 0.4];
  for (const b of [3, 2, 1, 0]) s.ande.push({ tela: daImmagine(ANDE[b]), f: fattori[b], fascia: b, sfocatura: sfocatura[b] });
  // Metrocable sulla fascia 1: dal fondo valle su verso la cresta più alta (si disegna prima di sfocare la fascia)
  const f1 = s.ande.find((a) => a.fascia === 1), W1 = f1.tela.width;
  const alfa = f1.tela.getContext('2d').getImageData(0, 0, W1, f1.tela.height).data;
  const cima = (i) => { for (let y = 0; y < f1.tela.height; y++) if (alfa[(y * W1 + ((i % W1) + W1) % W1) * 4 + 3] > 0) return y; return f1.tela.height; };
  let best = 140; for (let i = 140; i < W1 - 140; i += 2) if (cima(i) < cima(best)) best = i;
  s.cabine = { x0: best - 100, y0: ANDE_ORIZZONTE + 12, x1: best - 8, y1: cima(best - 8) + 4, W: W1 };
  const cavo = (tela, col) => {
    const x = tela.getContext('2d'), cb = s.cabine;
    x.fillStyle = col;                                      // il cavo è lontano: grigio-blu nella foschia, non nero
    for (let i = cb.x0; i <= cb.x1; i++) { const t = (i - cb.x0) / (cb.x1 - cb.x0); x.fillRect(i, Math.round(cb.y0 + (cb.y1 - cb.y0) * t + Math.sin(t * Math.PI) * 5), 1, 1); }
    for (let t = 0.1; t < 1; t += 0.22) { const px = Math.round(cb.x0 + (cb.x1 - cb.x0) * t), py = Math.round(cb.y0 + (cb.y1 - cb.y0) * t + Math.sin(t * Math.PI) * 5); x.fillRect(px, py, 1, 6); x.fillRect(px - 1, py, 3, 1); }
  };
  cavo(f1.tela, '#2c3a44');
  // l'alba: il cielo rosa (la fascia di Venere sull'ombra della terra) e quello d'oro del primo mattino, e le stesse
  // Ande all'enrosadira (stesse sagome: si sfumano una sull'altra), col loro cavo del Metrocable
  if (opz.alba) {
    s.alba = { rosa: dipingiCielo(CIELO_OVEST, 125, null, 18), oro: dipingiCielo(CIELO_ORO, 150, null, 18), ande: new Map(), tela: null };
    for (const a of s.ande) {
      const q = 3 - a.fascia, t = ricolora(ANDE[a.fascia], MONTI.enrosadira[q], q, null, 0);
      if (a.fascia === 1) cavo(t, '#4a3a60');
      s.alba.ande.set(a, sfoca(t, a.sfocatura));
    }
    const [c] = tela(L, A); s.alba.tela = c;                 // per scaldare le nuvole
  }
  for (const a of s.ande) sfoca(a.tela, a.sfocatura);       // ora le fasce si sfocano, cavo compreso
  // cabina del Metrocable: sprite piccolo già sfocato, nei colori della distanza
  {
    const [c, x] = tela(5, 6);
    x.fillStyle = '#2c3a44'; x.fillRect(2, 0, 1, 2);
    x.fillStyle = '#c9cfd6'; x.fillRect(1, 2, 3, 2);
    x.fillStyle = '#b0574e'; x.fillRect(1, 4, 3, 1);
    s.cabina = sfoca(c, 0.45);
  }
  s.citta = citta(rnd);
  s.strada = strada(rnd);
  {                                                        // il colore della strada di quello strato, in ombra: per continuarlo sotto (livello 3, vedi disegnaSfondo)
    const d = s.strada.getContext('2d').getImageData(0, A - 7, s.strada.width, 1).data; let r = 0, g = 0, b = 0, n = 0;   // (la riga del piede delle case: sotto lo strato è vuoto)
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
    s.stradaBase = n ? `rgb(${Math.round(r / n * 0.3 + 22)},${Math.round(g / n * 0.3 + 24)},${Math.round(b / n * 0.3 + 34)})` : '#2e2c34';
  }
  s.primoPiano = [];                                       // le piante davanti le mette il livello (piantePrimoPiano)
  s.lampione = lampioni();
  if (opz.sera) s.sera = preparaSera(s);
  return s;
}

/* ════════════════════════════════════════════════════════════════
   LA SERA (livello 4, Las Palmas: motore/sera.js). Lo sfondo approvato resta quello: le Ande e la città non si
   ridipingono, si illuminano. Sopra il cielo del giorno passano il cielo d'oro del pomeriggio, il tramonto in controluce
   (il sole dietro la cordigliera di fronte), l'imbrunire e la notte con le stelle; ogni fascia delle Ande prende una
   velatura del colore dell'ora (fino alla sagoma scura del tramonto) e il filo di luce sulla cresta (la luce di contorno,
   da sopra: l'immagine sotto resta com'è); i cumuli diventano rosa. Le luci della città sono a parte (disegnaLuciSera):
   puntini caldi sulle finestre della città e dei barrios e sulle comunas dipinte sui pendii (i pixel di mattone delle
   Ande vicine), che si accendono col buio, sopra la velatura e la tinta della notte. Come le luci vere viste da lontano
   attraverso l'aria della valle, non stanno ferme: tremolano (ogni luce in uno di GRUPPI gruppi sparsi, ognuno col suo
   respiro), di più quelle più lontane; e sono un filo più basse di una lampadina vista da vicino.
════════════════════════════════════════════════════════════════ */
const CIELO_IMBRUNIRE = rampaHex([[0, '#0c1236'], [0.35, '#1a2052'], [0.58, '#33306a'], [0.75, '#5c4078'], [0.88, '#a05c78'], [1, '#d88066'], [1.3, '#f0a070']]);
const CIELO_NOTTE = rampaHex([[0, '#03050e'], [0.45, '#080d24'], [0.8, '#111a3c'], [1, '#1c2448']]);
const SOLE_SERA = { x: Math.round(L * 0.64), y: 100 };
// le tinte, ora per ora: [k, [r, g, b, alfa]]. Le fasce delle Ande: vicina (fascia 0) e lontana (fascia 3)
const TINTE = {
  nuvole: [[0, [255, 220, 170, 0.12]], [0.2, [255, 190, 130, 0.32]], [0.38, [255, 128, 150, 0.52]], [0.55, [120, 74, 124, 0.62]], [0.75, [34, 32, 64, 0.8]], [1, [14, 18, 40, 0.88]]],
  vicina: [[0, [255, 210, 160, 0.08]], [0.2, [235, 150, 110, 0.24]], [0.38, [44, 24, 52, 0.74]], [0.6, [26, 22, 54, 0.8]], [1, [8, 12, 28, 0.84]]],
  lontana: [[0, [255, 214, 170, 0.1]], [0.2, [250, 176, 130, 0.3]], [0.38, [170, 96, 128, 0.62]], [0.6, [64, 52, 96, 0.74]], [1, [20, 26, 52, 0.8]]],
  citta: [[0, [255, 210, 160, 0.06]], [0.38, [120, 70, 84, 0.36]], [0.6, [40, 36, 72, 0.6]], [1, [10, 14, 34, 0.76]]],
  strada: [[0, [255, 210, 160, 0.06]], [0.38, [96, 56, 72, 0.4]], [0.6, [30, 28, 60, 0.66]], [1, [8, 10, 28, 0.8]]],
  foschia: [[0, [255, 226, 190, 0.3]], [0.2, [255, 196, 150, 0.6]], [0.38, [244, 140, 120, 0.8]], [0.6, [90, 70, 118, 0.8]], [1, [24, 30, 60, 0.7]]],
};
export function tinta(nome, k) {
  const t = TINTE[nome];
  if (k <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) if (k <= t[i][0]) { const [k0, a] = t[i - 1], [k1, b] = t[i], u = (k - k0) / (k1 - k0); return a.map((v, j) => v + (b[j] - v) * u); }
  return t[t.length - 1][1];
}
const rgba = (c, molt = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${Math.max(0, Math.min(1, c[3] * molt)).toFixed(3)})`;
const liscio = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
const GRUPPI = 6;                                          // le luci lontane tremolano a gruppi sparsi: ogni luce sta in uno
const gruppi = (w, h) => Array.from({ length: GRUPPI }, () => tela(w, h));
function preparaSera(s) {
  const se = {
    oro: dipingiCielo(CIELO_ORO, 150, null, 18),
    tramonto: dipingiCielo(CIELO_ALBA, 132, SOLE_SERA, 22),
    tramontoBasso: dipingiCielo(CIELO_ALBA, 150, { x: SOLE_SERA.x, y: SOLE_SERA.y + 34 }, 22),   // il sole già sotto la cresta: resta l'alone
    imbrunire: dipingiCielo(CIELO_IMBRUNIRE, 140, null, 20),
    notte: dipingiCielo(CIELO_NOTTE, 150, null, 16),
    strato: tela(L, A)[0], luci: tela(L, A)[0], bordi: new Map(), luciStrato: new Map(),
  };
  {                                                          // le stelle: tante piccole, qualcuna più grande, più rade in basso
    const x = se.notte.getContext('2d'), r = casuale(41);
    for (let i = 0; i < 260; i++) {
      const sx = Math.floor(r() * L), sy = Math.floor(Math.pow(r(), 1.6) * A * 0.75), b = r();
      x.fillStyle = b < 0.7 ? 'rgba(200,210,255,0.55)' : b < 0.93 ? 'rgba(235,240,255,0.85)' : '#fff6dc';
      x.fillRect(sx, sy, 1, 1);
      if (b > 0.985) { x.fillStyle = 'rgba(220,230,255,0.35)'; x.fillRect(sx - 1, sy, 3, 1); x.fillRect(sx, sy - 1, 1, 3); }
    }
  }
  // la cresta di ogni fascia delle Ande: i pixel col cielo sopra (dall'immagine vera, prima della sfocatura)
  for (const a of s.ande) {
    const img = ANDE[a.fascia], W = img.width, H = img.height, [c0, x0] = tela(W, H); x0.drawImage(img, 0, 0);
    const d = x0.getImageData(0, 0, W, H).data, pieno = (i, j) => j >= 0 && j < H && d[(j * W + ((i % W) + W) % W) * 4 + 3] > 100;
    const [cb, xb] = tela(W, H), gl = gruppi(W, H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      if (!pieno(i, j)) continue;
      if (!pieno(i, j - 1)) { xb.fillStyle = '#ffd890'; xb.fillRect(i, j, 1, 1); }
      else if (!pieno(i, j - 2)) { xb.fillStyle = 'rgba(255,168,96,0.55)'; xb.fillRect(i, j, 1, 1); }
      // le comunas: i pixel di mattone sui pendii vicini (le case dipinte), alcuni con la luce accesa
      const k = (j * W + i) * 4, rosso = d[k] > d[k + 1] + 25 && d[k] > d[k + 2] + 25;
      const quota = a.fascia === 0 ? 0.16 : a.fascia === 1 ? 0.12 : 0.08;
      if (rosso && a.fascia <= 2 && h2(i * 3 + a.fascia, j * 7) < quota) {
        const q = h2(i, j + 99), xl = gl[Math.floor(h2(i + 13, j * 5 + a.fascia) * GRUPPI)][1];
        xl.fillStyle = q < 0.55 ? '#ffc864' : q < 0.85 ? '#fff0c0' : '#ff9a48';
        xl.fillRect(i, j, 1, 1);
      }
    }
    se.bordi.set(a, sfoca(cb, 0.2)); se.luciStrato.set(a, gl.map(([c]) => c));
  }
  // le finestre della città e delle case del barrio (dove le ha messe citta() e strada()): quasi una su due accesa
  const finestreAccese = (src, w, h, quota) => {
    const g = gruppi(src.width, src.height), f = src.finestre || [];
    for (let i = 0; i < f.length; i += 2) {
      if (h2(f[i], f[i + 1] * 3 + 5) > quota) continue;
      const q = h2(f[i] + 7, f[i + 1]), x = g[Math.floor(h2(f[i] * 3 + 1, f[i + 1] + 17) * GRUPPI)][1];
      x.fillStyle = q < 0.6 ? '#ffd27a' : q < 0.85 ? '#fff4d0' : '#ffb060'; x.fillRect(f[i], f[i + 1], w, h);
    }
    return g.map(([c]) => c);
  };
  se.luciCitta = finestreAccese(s.citta, 1, 2, 0.42);
  se.luciStrada = finestreAccese(s.strada, 3, 4, 0.45);
  return se;
}
/* disegna uno strato (immagine ripetuta) passando dalla tela di servizio, con la velatura dell'ora sopra */
function stratoVelato(ctx, se, img, f, camx, y, col) {
  const x = se.strato.getContext('2d');
  x.clearRect(0, 0, L, A); ripeti(x, img, f, camx, y);
  if (col[3] > 0.003) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = rgba(col); x.fillRect(0, 0, L, A); x.globalCompositeOperation = 'source-over'; }
  ctx.drawImage(se.strato, 0, 0);
}
/* il cielo della sera sopra quello del giorno: oro, tramonto (il sole che scende dietro la cresta), imbrunire, notte */
function cieloSera(ctx, se, k) {
  const passi = [[se.oro, liscio(k / 0.14)], [se.tramonto, liscio((k - 0.1) / 0.18)], [se.tramontoBasso, liscio((k - 0.36) / 0.12)],
                 [se.imbrunire, liscio((k - 0.46) / 0.14)], [se.notte, liscio((k - 0.62) / 0.26)]];
  for (const [c, a] of passi) if (a > 0.003) { ctx.globalAlpha = a; ctx.drawImage(c, 0, 0); }
  ctx.globalAlpha = 1;
}
/* il tremolio di un gruppo di luci lontane (0 = piena, 1 = la più bassa): tre respiri a frequenze che non si ripetono
   (l'aria calda che sale dalla valle), con ogni tanto un calo veloce; ogni gruppo coi suoi tempi */
const FASI = Array.from({ length: GRUPPI }, (_, g) => [0, 1, 2, 3].map((i) => h2(g * 7 + i, 31) * 6.283));
const VELOCITA = Array.from({ length: GRUPPI }, (_, g) => 1 + h2(g, 47) * 0.6);
function tremolio(g, t) {
  const [a, b, c, d] = FASI[g], v = VELOCITA[g] * t;
  const s = 0.42 * Math.sin(v * 2.1 + a) + 0.3 * Math.sin(v * 5.3 + b) + 0.18 * Math.sin(v * 12.7 + c);
  const calo = Math.max(0, Math.sin(v * 0.63 + d) * 1.6 - 0.6) * (0.5 + 0.5 * Math.sin(v * 14.7 + b));   // il calo veloce, ogni tanto
  return Math.max(0, Math.min(1, 0.35 + 0.5 * s + 0.6 * calo));
}
/* le luci della sera (le finestre della città, dei barrios, delle comunas sui pendii): sopra tutto lo sfondo e sopra la
   tinta della notte (si chiama dopo, da gioco.js), tolte dove le copre il livello (maschera: disegna lì quel che c'è davanti).
   t: il tempo, per il tremolio (più forte per le luci più lontane: le Ande lontane e la città; meno per i barrios vicini) */
export function disegnaLuciSera(ctx, s, cam, k, maschera = null, t = 0) {
  const se = s.sera; if (!se) return;
  const forza = liscio((k - 0.5) / 0.3);
  if (forza <= 0.003) return;
  const x = se.luci.getContext('2d');
  x.clearRect(0, 0, L, A);
  for (let g = 0; g < GRUPPI; g++) {
    const tr = tremolio(g, t);
    for (const a of s.ande) if (a.fascia <= 2) {
      x.globalAlpha = 1 - tr * (a.fascia === 0 ? 0.45 : 0.6);
      ripeti(x, se.luciStrato.get(a)[g], a.f, cam.x, yStrato(cam, a.f, ORIZZONTE - ANDE_ORIZZONTE));
    }
    x.globalAlpha = 1 - tr * 0.5; ripeti(x, se.luciCitta[g], 0.36, cam.x, yStrato(cam, 0.36, -18));
    x.globalAlpha = 1 - tr * 0.35; ripeti(x, se.luciStrada[g], 0.62, cam.x, yStrato(cam, 0.62, 2));
  }
  x.globalAlpha = 1;
  if (maschera) { x.globalCompositeOperation = 'destination-out'; maschera(x); x.globalCompositeOperation = 'source-over'; }
  ctx.save(); ctx.globalAlpha = forza * 0.92; ctx.drawImage(se.luci, 0, 0);
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = forza * 0.25; ctx.drawImage(se.luci, 0, 0); ctx.restore();   // (un filo d'alone)
}

function ripeti(ctx, c, f, camx, y) {
  const w = c.width; let x = -Math.round((camx * f) % w); if (x > 0) x -= w;
  for (; x < L; x += w) ctx.drawImage(c, x, y);
}
// in verticale gli strati si spostano rispetto alla camera "a terra" (cam.rif), non rispetto all'alto del livello
const yStrato = (cam, f, base = 0) => Math.round(base - (cam.y - (cam.rif || 0)) * f * 0.35) - (cam.alza || 0);   // (cam.alza: tutto più su, il livello 3 in moto)
const ORIZZONTE = Math.round(A * 0.8) - 18;          // le Ande alzate: le basi non spariscono dietro al pavimento del gioco

/* foschia: bande orizzontali col colore basso del cielo del momento, più forte quando piove (all'alba, rosa-lilla) */
const FOSCHIA_ALBA = hex('#c8a0bc');
function foschia(ctx, meteo, y, forza, alba = 0, sera = 0) {
  const pal = MEDELLIN.cielo[meteo.f > 0.5 ? meteo.a : meteo.da];
  ctx.fillStyle = pal[pal.length - 1];
  if (alba > 0) { const c = mix(hex(pal[pal.length - 1]), FOSCHIA_ALBA, alba); ctx.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; }
  if (sera > 0) { const t = tinta('foschia', sera), c = mix(hex(pal[pal.length - 1]), t, t[3]); ctx.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; }
  const k = forza * (0.6 + meteo.pioggia * 0.9);
  for (let i = 0; i < 4; i++) { ctx.globalAlpha = Math.min(1, k * (0.35 - i * 0.08)); ctx.fillRect(0, y - 2 + i * 4, L, 4); }
  ctx.globalAlpha = 1;
}

/* alba: 1 = l'alba rosa (com'è alla fine della scena iniziale), 0.5 = il primo mattino d'oro, 0 = il giorno */
/* sera: l'ora del livello 4 (motore/sera.js: SERA.k), 0 = il giorno di sempre */
export function disegnaSfondo(ctx, s, cam, meteo, t, alba = 0, sera = 0) {
  ctx.drawImage(s.cieli[meteo.da], 0, 0);
  if (meteo.f > 0) { ctx.globalAlpha = meteo.f; ctx.drawImage(s.cieli[meteo.a], 0, 0); ctx.globalAlpha = 1; }
  const se = sera > 0 ? s.sera : null;
  if (se) cieloSera(ctx, se, sera);
  if (!s.alba) alba = 0;
  if (alba > 0) {                                            // dall'alba rosa all'oro (1 → 0.5), dall'oro al giorno (0.5 → 0)
    if (alba > 0.5) { ctx.drawImage(s.alba.oro, 0, 0); ctx.globalAlpha = (alba - 0.5) * 2; ctx.drawImage(s.alba.rosa, 0, 0); }
    else { ctx.globalAlpha = alba * 2; ctx.drawImage(s.alba.oro, 0, 0); }
    ctx.globalAlpha = 1;
  }
  const vento = t * 6;
  if (alba > 0) {                                            // le nuvole dell'alba: la stessa forma, scaldate di rosa e d'oro
    const n = s.alba.tela, x = n.getContext('2d');
    x.clearRect(0, 0, L, A); disegnaNuvole(x, s.nuvole, cam, meteo, t, cam.rif || 0);
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = alba > 0.5 ? `rgba(240,150,170,${(alba - 0.5) * 0.9 + 0.2})` : `rgba(255,190,130,${alba * 0.4})`;
    x.fillRect(0, 0, L, A); x.globalCompositeOperation = 'source-over';
    ctx.drawImage(n, 0, 0);
  } else if (se) {                                           // le nuvole della sera: la stessa forma, col colore dell'ora (i cumuli rosa)
    const x = se.strato.getContext('2d');
    x.clearRect(0, 0, L, A); disegnaNuvole(x, s.nuvole, cam, meteo, t, cam.rif || 0);
    x.globalCompositeOperation = 'source-atop'; x.fillStyle = rgba(tinta('nuvole', sera)); x.fillRect(0, 0, L, A); x.globalCompositeOperation = 'source-over';
    ctx.drawImage(se.strato, 0, 0);
  } else disegnaNuvole(ctx, s.nuvole, cam, meteo, t, cam.rif || 0);
  if (meteo.fulmine) fulmine(ctx, meteo);                    // dietro alle montagne: le creste restano scure contro il lampo
  for (const a of s.ande) {
    const y = yStrato(cam, a.f, ORIZZONTE - ANDE_ORIZZONTE);
    if (se) {                                                // la sera: la velatura dell'ora e il filo di luce sulla cresta (più forte lontano, verso il sole)
      const u = a.fascia / 3, v = tinta('vicina', sera), l = tinta('lontana', sera);
      stratoVelato(ctx, se, a.tela, a.f, cam.x, y, v.map((c, j) => c + (l[j] - c) * u));
      const bordo = (0.15 + 0.85 * liscio(1 - Math.abs(sera - 0.36) / 0.3)) * (0.35 + 0.65 * u) * (1 - liscio((sera - 0.55) / 0.2));
      if (bordo > 0.01) { ctx.globalAlpha = bordo; ripeti(ctx, se.bordi.get(a), a.f, cam.x, y); ctx.globalAlpha = 1; }
    } else ripeti(ctx, a.tela, a.f, cam.x, y);
    if (alba > 0) { ctx.globalAlpha = alba * alba * (3 - 2 * alba); ripeti(ctx, s.alba.ande.get(a), a.f, cam.x, y); ctx.globalAlpha = 1; }
    if (a.fascia === 1 && s.cabine) {                       // cabine del Metrocable
      const c = s.cabine; let ox = -Math.round((cam.x * a.f) % c.W); if (ox > 0) ox -= c.W;
      for (let k = 0; k < 7; k++) {
        const u = (t * 0.02 + k / 7) % 1, cx = c.x0 + (c.x1 - c.x0) * u, cy = c.y0 + (c.y1 - c.y0) * u + Math.sin(u * Math.PI) * 5;
        for (let rx = ox; rx < L + c.W; rx += c.W) ctx.drawImage(s.cabina, Math.round(rx + cx) - 2, Math.round(y + cy));
      }
    }
    if (a.fascia === 2) {                                   // banchi di nuvole basse tra le creste lontane e quelle vicine
      ctx.globalAlpha = 0.45 + meteo.grandi * 0.3 + meteo.pioggia * 0.25;
      ripeti(ctx, s.banchi, a.f * 1.2, cam.x + vento * 3, y + ANDE_ORIZZONTE - 34);
      ctx.globalAlpha = 1;
    }
    foschia(ctx, meteo, y + ANDE_ORIZZONTE - 4 - a.fascia * 3, 0.45 + a.fascia * 0.12, alba, sera);
  }
  if (se) stratoVelato(ctx, se, s.citta, 0.36, cam.x, yStrato(cam, 0.36, -18), tinta('citta', sera));
  else ripeti(ctx, s.citta, 0.36, cam.x, yStrato(cam, 0.36, -18));           // la città alzata: si vede sopra i mattoni
  foschia(ctx, meteo, yStrato(cam, 0.36, A * 0.9 - 26), 0.3, alba, sera);
  if (se) stratoVelato(ctx, se, s.strada, 0.62, cam.x, yStrato(cam, 0.62, 2), tinta('strada', sera));
  else ripeti(ctx, s.strada, 0.62, cam.x, yStrato(cam, 0.62, 2));
  if (cam.alza) { const y = yStrato(cam, 0.62, 2) + A - 6; if (y < A) { ctx.fillStyle = s.stradaBase; ctx.fillRect(0, y, L, A - y); } }   // (alzato, livello 3: sotto non resta il cielo, continua la sua strada in ombra)
  // lampioni di strada appena dietro al gioco, coi cavi della luce che pendono da un palo all'altro
  {
    const img = s.lampione, f = 0.85, passo = 260;
    const palo = Math.round(55 * SCALA_LAMPIONE), cima = Math.round(30 * SCALA_LAMPIONE);   // dove si attaccano i cavi
    const base = yStrato(cam, f, A + 6) - img.height;
    const inizio = Math.floor((cam.x * f) / passo) - 1;
    ctx.fillStyle = 'rgba(22,26,38,0.7)';
    const fine = Math.floor((cam.x * f + L) / passo);                       // fino all'ultimo palo che entra dal bordo destro
    for (let k = inizio; k <= fine; k++) {
      const x = Math.round(k * passo - cam.x * f);
      for (const [dy, cala] of [[cima, 7], [cima + 4, 9]]) {                // due cavi fino al palo dopo, che pendono
        for (let i = 0; i < passo; i++) {
          const u = i / passo;
          ctx.fillRect(x + palo + i, Math.round(base + dy + Math.sin(u * Math.PI) * cala), 1, 1);
        }
      }
      ctx.drawImage(img, x, base);
    }
  }
  if (meteo.buio > 0) { ctx.fillStyle = `rgba(14,20,38,${meteo.buio * 0.8 * (1 - meteo.lampo * 0.75)})`; ctx.fillRect(0, 0, L, A); }
}

/* ── il fulmine: una saetta frastagliata con qualche ramo, che scende dalle nuvole e cade dietro le montagne.
   Il cielo e le nuvole si accendono (le montagne, disegnate dopo, restano sagome scure). Si vede solo negli scatti. */
function saetta(seme, x0) {
  let r = seme;
  const rnd = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const rami = [], tronco = [[x0, 30 + rnd() * 14]];
  let [x, y] = tronco[0], deriva = (rnd() - 0.5) * 2;
  while (y < 150) {
    y += 3 + rnd() * 5; x += deriva + (rnd() - 0.5) * 8;
    tronco.push([x, y]);
    if (y < 100 && rnd() < 0.22) {                                   // un ramo che parte di lato e si spegne presto
      const ramo = [[x, y]], verso = rnd() < 0.5 ? -1 : 1;
      let bx = x, by = y;
      for (let k = 0, n = 3 + Math.floor(rnd() * 5); k < n; k++) { by += 2 + rnd() * 4; bx += verso * (2 + rnd() * 4); ramo.push([bx, by]); }
      rami.push(ramo);
    }
  }
  return { tronco, rami };
}
function linea(ctx, a, b) {
  const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) | 0;
  for (let i = 0; i <= n; i++) { const u = n ? i / n : 0; ctx.fillRect(Math.round(a[0] + (b[0] - a[0]) * u), Math.round(a[1] + (b[1] - a[1]) * u), 1, 1); }
}
function fulmine(ctx, meteo) {
  const f = meteo.fulmine, luce = meteo.lampo;
  // il cielo si accende, più forte intorno al fulmine (la nuvola illuminata da dentro)
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = `rgba(100,110,155,${luce * 0.3})`; ctx.fillRect(0, 0, L, A);
  const g = ctx.createRadialGradient(f.x, 40, 4, f.x, 40, 110);
  g.addColorStop(0, `rgba(200,212,255,${luce * 0.35})`); g.addColorStop(1, 'rgba(200,212,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, L, A);
  ctx.globalCompositeOperation = 'source-over';
  if (f.t > 0.16 || (f.t > 0.05 && f.t < 0.09)) return;              // la saetta si vede solo nei due scatti
  if (!f.forma) f.forma = saetta(f.seme, f.x);
  const vivo = 1 - f.lontano * 0.4;                                  // i fulmini lontani sono più tenui
  const traccia = (p, forza, grosso) => {
    const anima = grosso ? [0, 1] : [0];                               // i fulmini vicini hanno l'anima di 2 px
    ctx.fillStyle = `rgba(150,170,255,${0.5 * forza * vivo})`;        // alone azzurro, un pixel per parte
    for (let i = 1; i < p.length; i++) for (const d of [-1, anima.length]) linea(ctx, [p[i - 1][0] + d, p[i - 1][1]], [p[i][0] + d, p[i][1]]);
    ctx.fillStyle = `rgba(255,255,255,${forza * vivo})`;               // anima bianca
    for (let i = 1; i < p.length; i++) for (const d of anima) linea(ctx, [p[i - 1][0] + d, p[i - 1][1]], [p[i][0] + d, p[i][1]]);
  };
  for (const r of f.forma.rami) traccia(r, 0.6, false);
  traccia(f.forma.tronco, 1, f.lontano < 0.35);
}

/* davanti a tutto: le piante del livello, vicinissime alla camera, nel vento */
/* importanti = rettangoli sullo schermo di quel che non si deve coprire (Vito, gli uccelli, i loro segnali):
   se uno sta dietro a una pianta, la pianta si fa quasi trasparente (e torna piano piano quando è passato) */
export function disegnaPrimoPiano(ctx, s, cam, t = 0, meteo = null, importanti = []) {
  const v = vento(meteo);
  const cx = cam.x + L / 2, cy = cam.y + A / 2;
  const dt = Math.min(0.1, Math.max(0, t - (s.tPiante ?? t))); s.tPiante = t;
  for (const p of s.primoPiano) {
    const x = Math.round((p.x - cx) * VICINO + L / 2 - p.ax), y = Math.round((p.y - cy) * VICINO + A / 2 - p.ay);
    if (x > L + 12 || y > A + 12 || x + p.tela.width < -12 || y + p.tela.height < -12) { p.alfa = 1; continue; }
    const b = p.scatola, m = 4;
    const copre = importanti.some((q) => q.x1 > x + b.x0 - m && q.x0 < x + b.x1 + m && q.y1 > y + b.y0 - m && q.y0 < y + b.y1 + m);
    p.alfa += ((copre ? 0.22 : 1) - p.alfa) * Math.min(1, dt * (copre ? 14 : 3));
    ctx.globalAlpha = p.alfa;
    if (p.rigido) ctx.drawImage(p.tela, x, y);
    else ondeggia(ctx, p.tela, x, y, p.ancora, v, t, p.fase);
  }
  ctx.globalAlpha = 1;
}
