/* ════════════════════════════════════════════════════════════════
   RITORNO AL GOGOBAR · VITO, in stile Celeste
   Piccolo (~21 px), leggibile dalla sagoma: capelli castani tirati indietro che scendono dietro
   fino al collo, barba, maglietta grigia, pantaloni neri larghi, scarpe scure. Faccia minima.
   Niente armi: le mani sono libere per gli oggetti (arepa, telefono).
   Come i capelli di Madeline in Celeste, i capelli di Vito dicono se il dash c'è:
   castani = dash pronto, viola come l'ombra = dash usato (si cuociono le due versioni).

   Le pose (angoli) sono quelle di sempre; un mini-rig le disegna in pixel: testa stampata a mano,
   arti come linee di pixel da 1-2 px, busto a blocchetto, contorno scuro tutto intorno.
   Frame 32×32: i piedi stanno a y = 30, l'anca a x = 15.

   Luce dipinta, come le Ande, le nuvole e le piante: ogni pixel ha una normale stimata dalla sagoma
   (da che parte c'è aria intorno, e i pezzi davanti hanno il bordo anche contro quelli dietro); il sole viene
   dall'alto a sinistra del mondo, quindi si cuoce una versione per verso. Ogni materiale ha 4 toni a bande
   pulite (ombre fredde, luci calde), i pezzi davanti fanno ombra su quelli dietro, il bordo verso il sole
   prende un filo di luce calda e il contorno dal lato del sole si scalda del colore che tocca.
   Col cielo coperto la luce scende dall'alto, morbida e fredda (si sfuma tra le due col meteo).
════════════════════════════════════════════════════════════════ */
import { campiona, giu, RAD, LUCI } from './rig.js';

export const FRAME = { w: 32, h: 32, ox: 15, piedi: 30 };

const COLORI = {
  contorno: '#1b1426',
  capelli: '#4a2c1c', capelliLuce: '#7f4f2e',
  pelle: '#f2c6a6', pelleOmbra: '#cf8f74',
  barba: '#3a2318', occhio: '#9a6a2c',          // occhi nocciola chiaro (come nel ritratto di Corri Marf)
  maglia: '#9099aa', magliaOmbra: '#646d7f',
  pantalone: '#262b3b', pantaloneLuce: '#3d4560', pantaloneOmbra: '#1b1f2e',
  scarpa: '#15171f', suola: '#e6e0d4',
  arepa: '#e3b25c', arepaScura: '#a8742e', telefono: '#10121a', schermo: '#3a5878', luceSchermo: '#e8fcff',
};
const CAPELLI_SENZA_DASH = { capelli: '#5a3aa8', capelliLuce: '#9a7aff' };      // viola come l'ombra

/* ── luce dipinta ── materiale → 4 toni dal buio alla luce (il terzo è il colore di sempre) */
const RAMPE = {
  capelli:   ['#22151f', '#35211d', '#4a2c1c', '#7f4f2e'],
  pelle:     ['#a0666c', '#cf8f74', '#f2c6a6', '#ffe4cc'],
  barba:     ['#1d1218', '#2b1a17', '#3a2318', '#5a3826'],
  maglia:    ['#565c7a', '#6c7590', '#9099aa', '#c3c9d6'],
  pantalone: ['#11131e', '#1b1f2e', '#262b3b', '#3d4560'],
  scarpa:    ['#0a0b12', '#121420', '#15171f', '#2c3040'],
};
const RAMPE_SENZA_DASH = { capelli: ['#26185a', '#3d2986', '#5a3aa8', '#9a7aff'] };
/* nome del colore disegnato → [materiale, spinta di tono] (i pezzi lontani stanno già un tono in ombra) */
const MATERIALE = {
  capelli: ['capelli', 0], capelliLuce: ['capelli', 1], pelle: ['pelle', 0], pelleOmbra: ['pelle', -1], barba: ['barba', 0],
  maglia: ['maglia', 0], magliaOmbra: ['maglia', -1], pantalone: ['pantalone', 0], pantaloneLuce: ['pantalone', 1],
  pantaloneOmbra: ['pantalone', -1], scarpa: ['scarpa', 0],
};
/* le due luci: il sole (dall'alto a sinistra, come per le montagne) e il cielo coperto (dall'alto, morbido) */
const LUCE = {
  sole:    { dir: [-0.55, -0.6, 0.58], forte: 0.85, base: 0.25, orlo: [255, 226, 176], orloK: 0.14, freddo: 0 },
  coperto: { dir: [-0.1, -0.85, 0.52], forte: 0.5, base: 0.4, orlo: [196, 212, 236], orloK: 0.1, freddo: 0.14 },
};
const hexRGB = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const misto = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const GRIGIO_BLU = [92, 104, 134];

/* t: la tela coi nomi dei colori e gli strati (contorno già messo). col: nomi → hex (per i pezzi senza luce).
   specchio = Vito guarda a sinistra (l'immagine si specchierà): il sole va messo dall'altra parte. */
function illumina(t, col, rampe, luce, specchio) {
  const W = FRAME.w, H = FRAME.h, out = new Uint8ClampedArray(W * H * 4), rgb = new Array(W * H);
  const L = LUCE[luce], sx = specchio ? -L.dir[0] : L.dir[0];
  const ln = Math.hypot(sx, L.dir[1], L.dir[2]), S = [sx / ln, L.dir[1] / ln, L.dir[2] / ln];
  const verso = Math.sign(sx) || 0;                                   // da che parte (in x) arriva il sole
  const pieno = (x, y) => x >= 0 && y >= 0 && x < W && y < H && t.c[y * W + x] && t.c[y * W + x] !== 'contorno';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const j = y * W + x, nome = t.c[j];
    if (!nome || nome === 'contorno') continue;
    const mat = MATERIALE[nome];
    if (!mat) { rgb[j] = hexRGB(col[nome]); continue; }               // occhio, suola, oggetti: colori fissi
    // normale: verso dove c'è aria intorno (fino a 2 px); un pezzo davanti ha il bordo anche contro quelli dietro
    let ax = 0, ay = 0;
    const st = t.l[j];
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      if (!dx && !dy) continue;
      const xx = x + dx, yy = y + dy;
      const aria = !pieno(xx, yy) ? 1 : t.l[yy * W + xx] < st ? 0.6 : 0;
      if (!aria) continue;
      const w = aria / (dx * dx + dy * dy);
      ax += dx * w; ay += dy * w;
    }
    const nl = Math.hypot(ax * 0.9, ay * 0.9, 1), n = [ax * 0.9 / nl, ay * 0.9 / nl, 1 / nl];
    const d = Math.max(0, n[0] * S[0] + n[1] * S[1] + n[2] * S[2]);
    let tono = Math.round((L.base + L.forte * d) * 3) + mat[1];
    // ombra portata: il pezzo davanti, dal lato del sole, copre questo pixel
    const xs = x + verso, ys = y - 1;
    if (pieno(xs, ys) && t.l[ys * W + xs] > st) tono -= 1;
    if (mat[0] === 'pelle') tono = Math.max(1, tono);                 // la faccia non va mai nel buio
    // orlo di luce: il bordo della sagoma rivolto al sole sale di un tono nella sua rampa e si scalda appena
    // (così i pantaloni neri restano neri, solo un filo più chiari)
    const orlo = (verso !== 0 && !pieno(x + verso, y)) || !pieno(x, y - 1);
    if (orlo) tono += 1;
    let c = hexRGB(rampe[mat[0]][Math.max(0, Math.min(3, tono))]);
    if (orlo) c = misto(c, L.orlo, L.orloK);
    if (L.freddo) c = misto(c, GRIGIO_BLU, L.freddo);
    rgb[j] = c;
  }
  // contorno: dal lato del sole si scalda del colore che tocca, dall'altro resta scuro
  const scuro = hexRGB(col.contorno), sl = Math.hypot(verso, 1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const j = y * W + x;
    if (t.c[j] === 'contorno') {
      let vx = 0, vy = 0, somma = [0, 0, 0], n = 0;
      for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (pieno(x + ox, y + oy)) {
        const c = rgb[(y + oy) * W + x + ox]; somma = [somma[0] + c[0], somma[1] + c[1], somma[2] + c[2]]; n++; vx -= ox; vy -= oy;
      }
      let c = scuro;
      const media = n ? [somma[0] / n, somma[1] / n, somma[2] / n] : null;
      if (media && media[0] + media[1] + media[2] > 240 && (vx * verso - vy) / sl > 0.2) c = misto(scuro, [media[0] * 0.4, media[1] * 0.4, media[2] * 0.4], 0.4);
      rgb[j] = c;
    }
    if (rgb[j]) out.set([Math.round(rgb[j][0]), Math.round(rgb[j][1]), Math.round(rgb[j][2]), 255], j * 4);
  }
  return new ImageData(out, W, H);
}
const OMBRA = { contorno: '#05040a', scuro: '#1a1430', medio: '#2c2250', chiaro: '#4a3a86', occhio: '#b6f3ff' };

/* testa 7×7 (profilo verso destra): h capelli, H riflesso, s pelle, e occhio, b barba */
const TESTA = [
  '.hhHHh.',
  'hhHHHHh',
  'hhhhsss',
  'hhhsses',
  'hhhssss',
  'hhbbbbs',
  '.hbbbb.',
];
const COL_TESTA = { h: 'capelli', H: 'capelliLuce', s: 'pelle', e: 'occhio', b: 'barba' };

export const POSA_BASE = {
  x: 0, y: 0, lean: 1,
  anca: 4, ginocchio: 6, piede: 0,       // gamba vicina
  anca2: -4, ginocchio2: 6, piede2: 0,   // gamba lontana
  spalla: 10, gomito: 30,                // braccio col machete
  spalla2: -8, gomito2: 20,              // braccio lontano
  arepa: 0,                              // 1 = ha un'arepa in mano
  telefono: 0,                           // 1 = ha il telefono in mano; 2 = col flash acceso
  orlo: 0,                               // l'orlo della maglietta che svolazza (gradi, negativo = indietro)
  chioma: 0,                             // le punte dei capelli che seguono il movimento (px)
};

const piu = (p, q) => [p[0] + q[0], p[1] + q[1]];
const per = (v, k) => [v[0] * k, v[1] * k];
const K = 0.32;                                       // le pose sono scritte per il Vito grande: le traslazioni si scalano
const M = { coscia: 3.9, stinco: 3.7, caviglia: 1, busto: 5.6, collo: 0.6, braccio: 3.5, avambraccio: 3.2 };

export function scheletro(posa) {
  const P = [FRAME.ox + posa.x * K, FRAME.piedi - (M.coscia + M.stinco + M.caviglia) + posa.y * K];
  const su = [Math.sin(posa.lean * RAD), -Math.cos(posa.lean * RAD)];
  const S = piu(P, per(su, M.busto));
  const H = piu(P, per(su, M.busto + M.collo + 3.5));
  const gamba = (anca, ginocchio, piede, dx) => {
    const A0 = piu(P, [dx, 0]);
    const Kn = piu(A0, per(giu(anca), M.coscia));
    const stinco = anca - ginocchio;
    const C = piu(Kn, per(giu(stinco), M.stinco));
    const dirPiede = giu(stinco + 90 + piede);
    return { A0, K: Kn, C, tallone: piu(C, per(dirPiede, -0.8)), punta: piu(C, per(dirPiede, 2.2)) };
  };
  const braccio = (spalla, gomito, dx) => {
    const S0 = piu(piu(S, per(su, -1)), [dx, 0]);
    const sup = spalla + posa.lean;
    const E = piu(S0, per(giu(sup), M.braccio));
    const avamb = sup + gomito;
    const W = piu(E, per(giu(avamb), M.avambraccio));
    return { S0, E, W, sup, avamb };
  };
  return { P, su, S, H, g1: gamba(posa.anca, posa.ginocchio, posa.piede, 0.3), g2: gamba(posa.anca2, posa.ginocchio2, posa.piede2, -0.7),
           b1: braccio(posa.spalla, posa.gomito, 0.3), b2: braccio(posa.spalla2, posa.gomito2, -0.8) };
}

/* tela di pixel con i nomi dei colori; poi il contorno e i colori veri */
function nuovaTela() { return { c: new Array(FRAME.w * FRAME.h).fill(null), l: new Int8Array(FRAME.w * FRAME.h).fill(-1), strato: 0 }; }
function punto(t, x, y, col) {
  x = Math.round(x); y = Math.round(y);
  if (x >= 0 && y >= 0 && x < FRAME.w && y < FRAME.h) { t.c[y * FRAME.w + x] = col; t.l[y * FRAME.w + x] = t.strato; }
}
function linea(t, a, b, col, spessore = 1, colFn = null) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) * 2));
  for (let i = 0; i <= n; i++) {
    const u = i / n, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u;
    const c = colFn ? colFn(u) : col;
    punto(t, x, y, c);
    if (spessore > 1) punto(t, x + 0.6, y, c);
    if (spessore > 2) punto(t, x - 0.6, y, c);
  }
}

export function disegnaVito(t, posa, testa = TESTA) {
  const k = scheletro(posa);
  const { P, su, S, H } = k;
  const gamba = (g, lontano) => {
    const col = lontano ? 'pantaloneOmbra' : 'pantalone';
    linea(t, g.A0, g.K, col, 2);
    linea(t, g.K, g.C, col, 2, (u) => (!lontano && u < 0.5 ? 'pantaloneLuce' : col));
    linea(t, g.tallone, g.punta, 'scarpa', 2);
    punto(t, g.punta[0], g.punta[1] + 0.6, 'suola');
  };
  const braccio = (b, lontano) => {
    const pelle = lontano ? 'pelleOmbra' : 'pelle', maglia = lontano ? 'magliaOmbra' : 'maglia';
    linea(t, b.S0, b.E, null, lontano ? 1 : 2, (u) => (u < 0.45 ? maglia : pelle));
    linea(t, b.E, b.W, pelle, 1);
  };
  // strati, da dietro a davanti: servono alla luce (bordi tra i pezzi, ombre portate)
  t.strato = 0; braccio(k.b2, true);
  t.strato = 1; gamba(k.g2, true);
  t.strato = 2;
  // busto: blocchetto di maglietta, ombra sul lato di dietro, orlo sopra i pantaloni
  for (let i = 0; i <= 10; i++) {
    const u = i / 10, c = piu(P, per(su, -0.5 + u * (M.busto + 0.3)));
    for (let dx = -2; dx <= 2; dx++) punto(t, c[0] + dx, c[1], dx <= -2 ? 'magliaOmbra' : 'maglia');
  }
  for (let dx = -2; dx <= 1; dx++) punto(t, P[0] + dx, P[1] + 1, 'pantalone');           // vita dei pantaloni
  t.strato = 3; gamba(k.g1, false);
  t.strato = 4;
  // collo e testa stampata
  punto(t, S[0] + su[0] * 1, S[1] + su[1] * 1, 'pelleOmbra');
  const x0 = Math.round(H[0] - 3), y0 = Math.round(H[1] - 3.5);
  testa.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (COL_TESTA[r[i]]) punto(t, x0 + i, y0 + j, COL_TESTA[r[i]]); });
  t.strato = 5; braccio(k.b1, false);
  t.strato = 6;
  // oggetti in mano
  if (posa.arepa) { linea(t, piu(k.b1.W, [-1, 0]), piu(k.b1.W, [1, 0]), 'arepa', 2); punto(t, k.b1.W[0], k.b1.W[1] + 1, 'arepaScura'); }
  if (posa.telefono) { punto(t, k.b1.W[0], k.b1.W[1] - 1, 'telefono'); punto(t, k.b1.W[0], k.b1.W[1] - 2, posa.telefono > 1 ? 'luceSchermo' : 'schermo'); }
  return k;
}

/* ── ANIMAZIONI ─────────────────────────────────────────────────────
   frames: quanti frame si cuociono; fps: velocità; posa(t): t da 0 a 1.
   rilascio: il momento (0..1) in cui l'oggetto parte (l'arepa lascia la mano, il flash scatta). */
const B = POSA_BASE;
const k = (t, posa, curva) => ({ t, posa: { ...B, ...posa }, curva });

/* in piedi: piedi vicini sotto il corpo e piatti a terra, il peso che passa piano da una gamba all'altra,
   il respiro nel petto e nelle spalle, il machete che pende basso e si muove appena col respiro.
   piede = -(anca - ginocchio) tiene la suola parallela al suolo. */
const piatto = (p) => ({ ...p, piede: -(p.anca - p.ginocchio), piede2: -(p.anca2 - p.ginocchio2) });
const GUARDIA = piatto({ lean: 1, y: 1, anca: 6, ginocchio: 4, anca2: -3, ginocchio2: 10, spalla: 4, gomito: 14, spalla2: -6, gomito2: 16, orlo: 0, chioma: 0 });
const IDLE = [
  k(0, GUARDIA),
  k(0.25, piatto({ ...GUARDIA, y: 0, lean: 2, spalla: 6, gomito: 17, spalla2: -5, gomito2: 19 })),
  k(0.5, piatto({ ...GUARDIA, y: 1.3, lean: 3, anca: 3, ginocchio: 11, anca2: -1, ginocchio2: 4, spalla: 7, gomito: 13, spalla2: -2, gomito2: 14, orlo: -3 })),
  k(0.75, piatto({ ...GUARDIA, y: 0.4, lean: 2, anca: 4, ginocchio: 8, anca2: -2, ginocchio2: 6, spalla: 5, spalla2: -4, gomito2: 17, orlo: -1 })),
  k(1, GUARDIA),
];

function corsa(t) {
  const ph = t * Math.PI * 2;
  const gamba = (f) => {
    const anca = 6 + 44 * Math.sin(f);
    const gin = 18 + 100 * Math.pow(Math.max(0, Math.cos(f)), 1.4);
    const stinco = anca - gin;
    return [anca, gin, -stinco * 0.8 + (Math.cos(f) > 0 ? 18 : 0)];
  };
  const [a1, g1, p1] = gamba(ph), [a2, g2, p2] = gamba(ph + Math.PI);
  return { ...B, lean: 9 + 2 * Math.cos(2 * ph), y: -2 - 2 * Math.cos(2 * ph),
    anca: a1, ginocchio: g1, piede: p1, anca2: a2, ginocchio2: g2, piede2: p2,
    spalla: -15 - 55 * Math.sin(ph), gomito: 85, spalla2: -15 + 55 * Math.sin(ph), gomito2: 85,
    orlo: -28 - 10 * Math.sin(2 * ph), chioma: 1.5 + Math.sin(2 * ph) };
}

const SALITA = { lean: 3, y: -1, anca: 35, ginocchio: 70, anca2: -15, ginocchio2: 40, spalla: -30, gomito: 60, spalla2: 30, gomito2: 40, orlo: 20, chioma: -1 };
const APICE = { lean: 5, anca: 50, ginocchio: 95, anca2: 22, ginocchio2: 85, piede: 10, piede2: 10, spalla: 25, gomito: 70, spalla2: -25, gomito2: 60, orlo: -10, chioma: 0.5 };
const ACCOVACCIATO = piatto({ lean: 50, y: 13, anca: 110, ginocchio: 155, anca2: 90, ginocchio2: 150, spalla: 70, gomito: 40, spalla2: 55, gomito2: 45, orlo: 30, chioma: 1 });
const CADUTA = { lean: 2, anca: 15, ginocchio: 25, anca2: -20, ginocchio2: 35, piede: -10, spalla: 65, gomito: 20, spalla2: -55, gomito2: 10, orlo: -40, chioma: 2 };
const DASH = { lean: 48, y: 3, anca: -40, ginocchio: 30, anca2: -72, ginocchio2: 15, piede: 30, piede2: 30, spalla: -100, gomito: 10, spalla2: -115, gomito2: 5, orlo: -50, chioma: 2.5 };
/* atterraggio pesante: piedi piatti a terra, uno avanti e uno dietro, il bacino scende sulle ginocchia,
   il braccio libero va indietro per l'equilibrio e il machete scende in guardia bassa; poi si rialza.
   piede = -(anca - ginocchio) tiene la suola parallela al suolo. */
const IMPATTO = { lean: 10, y: 9, anca: 55, ginocchio: 100, piede: 45, anca2: -10, ginocchio2: 60, piede2: 55,
                  spalla: 50, gomito: 35, spalla2: -65, gomito2: 35, orlo: 22 };
const ATTERRA = [
  k(0, IMPATTO),
  k(0.35, { ...IMPATTO, y: 8, lean: 8, ginocchio: 95, piede: 40, spalla2: -55, orlo: 8 }, 'scatto'),
  k(1, GUARDIA, 'morbida'),
];

/* Lancio dell'arepa: carica col braccio indietro, lancia, accompagna. A metà l'arepa parte (via di mano). */
const LANCIA = [
  k(0,    { lean: -4, anca: 14, ginocchio: 18, anca2: -12, ginocchio2: 16, spalla: -110, gomito: 50, spalla2: 30, gomito2: 30, arepa: 1, orlo: 8 }),
  k(0.35, { lean: -8, anca: 16, ginocchio: 22, anca2: -14, ginocchio2: 18, spalla: -130, gomito: 60, spalla2: 40, gomito2: 30, arepa: 1, orlo: 10 }, 'carica'),
  k(0.5,  { lean: 14, anca: 30, ginocchio: 26, anca2: -20, ginocchio2: 12, spalla: 80, gomito: 5, spalla2: -40, gomito2: 30, arepa: 0, orlo: -22, chioma: 1 }, 'scatto'),
  k(0.7,  { lean: 12, anca: 28, ginocchio: 26, anca2: -20, ginocchio2: 12, spalla: 100, gomito: 25, spalla2: -30, gomito2: 30, orlo: -12 }),
  k(1,    { spalla: 4, gomito: 14 }),
];
/* Flash: alza il telefono davanti alla faccia, scatta (lo schermo si accende), lo abbassa. */
const FLASH = [
  k(0,    { lean: 2, spalla: 30, gomito: 40, telefono: 1 }),
  k(0.4,  { lean: -2, spalla: 70, gomito: 95, telefono: 1, spalla2: 15, gomito2: 50 }),           // il telefono davanti alla faccia
  k(0.5,  { lean: -3, y: -1, spalla: 72, gomito: 97, telefono: 2, spalla2: 18, gomito2: 50 }, 'scatto'),
  k(0.7,  { lean: -2, spalla: 70, gomito: 95, telefono: 1, spalla2: 15, gomito2: 50 }),
  k(1,    { spalla: 4, gomito: 14, telefono: 0 }),
];
/* Tuffo a piedi in giù: gambe tese e unite, braccia alzate per l'equilibrio (il pogo senza armi). */
const TUFFO = { lean: 0, anca: 8, ginocchio: 18, anca2: -2, ginocchio2: 12, piede: 30, piede2: 35, spalla: 135, gomito: 15, spalla2: -140, gomito2: -15, orlo: 40, chioma: -2 };

export const ANIMAZIONI = {
  fermo:   { frames: 12, fps: 8, loop: true, posa: (t) => campiona(IDLE, t) },
  corsa:   { frames: 8, fps: 16, loop: true, posa: corsa },
  salita:  { frames: 1, fps: 1,  posa: () => ({ ...B, ...SALITA }) },
  apice:   { frames: 1, fps: 1,  posa: () => ({ ...B, ...APICE }) },
  caduta:  { frames: 1, fps: 1,  posa: () => ({ ...B, ...CADUTA }) },
  atterra: { frames: 6, fps: 22, posa: (t) => campiona(ATTERRA, t) },
  dash:    { frames: 4, fps: 20, loop: true, ombra: true, posa: (t) => ({ ...B, ...DASH, lean: DASH.lean + 4 * Math.sin(t * Math.PI * 2), chioma: 2.5 + Math.sin(t * Math.PI * 4) }) },
  lancia:  { frames: 7, fps: 24, posa: (t) => campiona(LANCIA, t), rilascio: 0.5 },
  flash:   { frames: 6, fps: 18, posa: (t) => campiona(FLASH, t), rilascio: 0.5 },
  tuffo:   { frames: 2, fps: 12, loop: true, posa: (t) => ({ ...B, ...TUFFO, orlo: 40 + 6 * Math.sin(t * Math.PI * 2) }) },
  // accovacciato (giù, sui tetti dei veicoli: sotto i cavi e i semafori): il bacino basso sui talloni, il busto avanti,
  // le mani sulle ginocchia; respira piano
  accovacciato: { frames: 2, fps: 3, loop: true, posa: (t) => ({ ...B, ...ACCOVACCIATO, y: ACCOVACCIATO.y + (t < 0.5 ? 0 : 1), spalla: ACCOVACCIATO.spalla + (t < 0.5 ? 0 : 4) }) },
  // la capriola: raccolto a palla (ginocchia al petto, braccia intorno); il gioco la disegna girandola
  rotola:  { frames: 1, fps: 1, posa: () => ({ ...B, lean: 40, y: 10, anca: 110, ginocchio: 150, piede: 20, anca2: 100, ginocchio2: 150, piede2: 20,
                                               spalla: 60, gomito: 110, spalla2: 40, gomito2: 110, chioma: 1 }) },
};

/* Un frame pronto (ImageData 32×32). opz.senzaDash = capelli viola (il dash è stato usato);
   opz.luce = 'sole' | 'coperto' (luce dipinta; senza, i colori piatti); opz.specchio = Vito guarda a sinistra.
   opz.personaggio = { colori, rampe, testa, animazioni }: un altro personaggio sullo stesso rig (i loquitos). */
export function frame(nome, i, _luce, opz = {}) {
  const pg = opz.personaggio || {};
  const anim = (pg.animazioni && pg.animazioni[nome]) || ANIMAZIONI[nome];
  const tt = anim.frames === 1 ? 0 : anim.loop ? i / anim.frames : i / (anim.frames - 1);
  return framePosa(anim.posa(tt), { ...opz, ombra: anim.ombra });
}
/* un frame da una posa qualsiasi (opz come frame(); opz.ombra = la sagoma viola del dash) */
export function framePosa(posa, opz = {}) {
  const pg = opz.personaggio || {};
  const anim = { ombra: opz.ombra };
  const t = nuovaTela();
  disegnaVito(t, { ...POSA_BASE, ...posa }, pg.testa);
  // contorno scuro tutto intorno alla sagoma (come i personaggi di Celeste)
  const pieno = (x, y) => x >= 0 && y >= 0 && x < FRAME.w && y < FRAME.h && t.c[y * FRAME.w + x] && t.c[y * FRAME.w + x] !== 'contorno';
  const bordi = [];
  for (let y = 0; y < FRAME.h; y++) for (let x = 0; x < FRAME.w; x++)
    if (!t.c[y * FRAME.w + x] && (pieno(x - 1, y) || pieno(x + 1, y) || pieno(x, y - 1) || pieno(x, y + 1))) bordi.push(y * FRAME.w + x);
  for (const j of bordi) t.c[j] = 'contorno';
  const col = anim.ombra ? null : { ...COLORI, ...(pg.colori || {}), ...(opz.senzaDash ? CAPELLI_SENZA_DASH : {}) };
  if (col && opz.luce) return illumina(t, col, { ...RAMPE, ...(pg.rampe || {}), ...(opz.senzaDash ? RAMPE_SENZA_DASH : {}) }, opz.luce, !!opz.specchio);
  const out = new Uint8ClampedArray(FRAME.w * FRAME.h * 4);
  t.c.forEach((nomeCol, j) => {
    if (!nomeCol) return;
    let hex;
    if (col) hex = col[nomeCol];
    else hex = nomeCol === 'contorno' ? OMBRA.contorno : nomeCol === 'occhio' ? OMBRA.occhio
      : /Luce|pelle$|maglia$|suola|schermo/.test(nomeCol) ? OMBRA.chiaro : /Ombra|capelli$|barba|pantalone$/.test(nomeCol) ? OMBRA.medio : OMBRA.scuro;
    const n = parseInt(hex.slice(1), 16);
    out.set([n >> 16 & 255, n >> 8 & 255, n & 255, 255], j * 4);
  });
  return new ImageData(out, FRAME.w, FRAME.h);
}
export { LUCI };
