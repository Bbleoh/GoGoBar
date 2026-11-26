/* ════════════════════════════════════════════════════════════════
   LA VITOSSEA · VITO, in stile Celeste
   Piccolo (~21 px), leggibile dalla sagoma: capelli castani tirati indietro che scendono dietro
   fino al collo, barba, maglietta grigia, pantaloni neri larghi, scarpe scure. Faccia minima.
   Niente armi: le mani sono libere per gli oggetti (arepa, telefono).
   Come i capelli di Madeline in Celeste, i capelli di Vito dicono se il dash c'è:
   castani = dash pronto, viola come l'ombra = dash usato (si cuociono le due versioni).

   Le pose (angoli) sono quelle di sempre; un mini-rig le disegna in pixel: testa stampata a mano,
   arti come linee di pixel da 1-2 px, busto a blocchetto, contorno scuro tutto intorno.
   Frame 32×32: i piedi stanno a y = 30, l'anca a x = 15.
════════════════════════════════════════════════════════════════ */
import { campiona, giu, RAD, LUCI } from './rig.js';

export const FRAME = { w: 32, h: 32, ox: 15, piedi: 30 };

const COLORI = {
  contorno: '#1b1426',
  capelli: '#4a2c1c', capelliLuce: '#7f4f2e',
  pelle: '#f2c6a6', pelleOmbra: '#cf8f74',
  barba: '#3a2318', occhio: '#9a6a2c',          // occhi nocciola chiaro (come nel ritratto di Corri Marf)
  maglia: '#9099aa', magliaOmbra: '#646d7f',
  pantalone: '#262b3b', pantaloneLuce: '#3d4560',
  scarpa: '#15171f', suola: '#e6e0d4',
  arepa: '#e3b25c', arepaScura: '#a8742e', telefono: '#10121a', schermo: '#3a5878', luceSchermo: '#e8fcff',
};
const CAPELLI_SENZA_DASH = { capelli: '#5a3aa8', capelliLuce: '#9a7aff' };      // viola come l'ombra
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
function nuovaTela() { return { c: new Array(FRAME.w * FRAME.h).fill(null) }; }
function punto(t, x, y, col) {
  x = Math.round(x); y = Math.round(y);
  if (x >= 0 && y >= 0 && x < FRAME.w && y < FRAME.h) t.c[y * FRAME.w + x] = col;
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

export function disegnaVito(t, posa) {
  const k = scheletro(posa);
  const { P, su, S, H } = k;
  const gamba = (g, lontano) => {
    const col = lontano ? 'pantalone' : 'pantalone';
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
  braccio(k.b2, true);
  gamba(k.g2, true);
  // busto: blocchetto di maglietta, ombra sul lato di dietro, orlo sopra i pantaloni
  for (let i = 0; i <= 10; i++) {
    const u = i / 10, c = piu(P, per(su, -0.5 + u * (M.busto + 0.3)));
    for (let dx = -2; dx <= 2; dx++) punto(t, c[0] + dx, c[1], dx <= -2 ? 'magliaOmbra' : 'maglia');
  }
  for (let dx = -2; dx <= 1; dx++) punto(t, P[0] + dx, P[1] + 1, 'pantalone');           // vita dei pantaloni
  gamba(k.g1, false);
  // collo e testa stampata
  punto(t, S[0] + su[0] * 1, S[1] + su[1] * 1, 'pelleOmbra');
  const x0 = Math.round(H[0] - 3), y0 = Math.round(H[1] - 3.5);
  TESTA.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (COL_TESTA[r[i]]) punto(t, x0 + i, y0 + j, COL_TESTA[r[i]]); });
  braccio(k.b1, false);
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
};

/* Un frame pronto (ImageData 32×32). opz.senzaDash = capelli viola (il dash è stato usato). */
export function frame(nome, i, _luce, opz = {}) {
  const anim = ANIMAZIONI[nome];
  const tt = anim.frames === 1 ? 0 : anim.loop ? i / anim.frames : i / (anim.frames - 1);
  const t = nuovaTela();
  disegnaVito(t, anim.posa(tt));
  // contorno scuro tutto intorno alla sagoma (come i personaggi di Celeste)
  const pieno = (x, y) => x >= 0 && y >= 0 && x < FRAME.w && y < FRAME.h && t.c[y * FRAME.w + x] && t.c[y * FRAME.w + x] !== 'contorno';
  const bordi = [];
  for (let y = 0; y < FRAME.h; y++) for (let x = 0; x < FRAME.w; x++)
    if (!t.c[y * FRAME.w + x] && (pieno(x - 1, y) || pieno(x + 1, y) || pieno(x, y - 1) || pieno(x, y + 1))) bordi.push(y * FRAME.w + x);
  for (const j of bordi) t.c[j] = 'contorno';
  const col = anim.ombra ? null : { ...COLORI, ...(opz.senzaDash ? CAPELLI_SENZA_DASH : {}) };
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
