/* ════════════════════════════════════════════════════════════════
   LA VITOSSEA · VITO
   Bianco di carnagione chiara, capelli castani tirati indietro che dietro l'orecchio scendono
   mossi fino al collo, barba piena e curata. Maglietta grigia, pantaloni neri larghi,
   scarpe da ginnastica scure, un braccialetto d'argento. Niente armi: le mani sono libere per gli
   oggetti che trova per strada (arepas da lanciare, il telefono col flash).
   Alto ~62 px nel frame 120×96: i piedi stanno a y = 90, l'anca a x = 46.
   La testa è dipinta a mano (colori fissi); il resto è un rig illuminato dalla scena.
════════════════════════════════════════════════════════════════ */
import { Tela, LUCI, LUCE_BASE, campiona, giu, RAD } from './rig.js';

export const FRAME = { w: 120, h: 96, ox: 46, piedi: 90 };

/* rampe di 6 toni, dal più scuro al più chiaro, con le ombre spinte verso il freddo */
export const PALETTE = {
  pelle:   ['#4a2a2c', '#7a4640', '#a96a5a', '#cf8f78', '#e8b49a', '#f8d4be'],
  maglia:  ['#141826', '#222838', '#343c4f', '#4b5468', '#66707f', '#8c95a0'],
  pantalone: ['#060609', '#0d0e15', '#161923', '#212533', '#303646', '#434b5e'],   // pantaloni neri larghi
  piega:   ['#030305', '#08090e', '#0f1118', '#171a24', '#222736', '#2f3546'],      // pieghe e cuciture dei pantaloni
  bordo:   ['#0c0f18', '#161b28', '#232a3a', '#343c4f', '#4a5366', '#646e80'],     // girocollo e orli della maglietta
  scarpa:  ['#0c0c14', '#171a24', '#242835', '#343a4a', '#4a5164', '#656d82'],
  suola:   ['#6a6a70', '#9a9a9e', '#c4c2bc', '#dedad0', '#eeeae0', '#fbf8f0'],
  lacci:   '#d8d4ca',
  bracciale: ['#3a3c44', '#5d6069', '#8a8e98', '#b9bdc6', '#e2e6ec', '#ffffff'],
  arepa:   ['#6a4418', '#94682a', '#c49442', '#e2bb66', '#f4d88e', '#fff0c0'],   // arepa di mais dorata
  griglia: '#5a3412', telefono: '#0e1016', schermo: '#2a3446', luceSchermo: '#e6fbff',
  capelli: ['#140c0a', '#24150f', '#3a2417', '#55361f', '#77502f', '#9a6c42'],
};

/* nel dash Vito diventa un'ombra viola, con gli occhi accesi */
const OMBRA = ['#05040a', '#0d0a18', '#171128', '#221938', '#2f234c', '#3e2f63'];
export const PALETTE_OMBRA = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, typeof v === 'string' ? OMBRA[3] : OMBRA]));
export const LUCE_OMBRA = { dir: [-0.4, -0.7, 0.6], rim: '#9a7bff', rimDa: [-1, -0.2], riempi: '#3a2a7a', bordo: '#040308' };

/* ── TESTA dipinta a mano (14×16, profilo verso destra), dal ritratto di Vito in Corri Marf ──
   Capelli tirati indietro dalla fronte alta, lucidi in cima, che dietro l'orecchio scendono a ciocche
   mosse fino al collo (niente coda). Sopracciglia folte, dritte e alte; occhi grandi e tondi con
   l'iride nocciola: lo sguardo curioso, non arrabbiato. Barba piena ma curata lungo la mascella.
   capelli b c d e f · pelle s t u v w k · barba x y z q · occhio W bianco, I iride, P pupilla · m bocca · E orecchio */
const TESTA = [
  '....ccdddc....',
  '..ccddeeedc...',
  '.cdddeeffeedc.',
  'bcdddeeeedddc.',
  'bcddddddddcvw.',
  'bcdddcbbcvvww.',
  'bcddcbbtuvdcw.',
  'bcddcbtuucuvw.',
  'bccdcbtEuvvvw.',
  'bcdccbtEuWIPv.',
  'bcdccbtEuWIPwk',
  'ccdcbbyyzuvvwk',
  'cdcb.yyzzzqqv.',
  'cdc..xyzzqmq..',
  'cc...xyzzzzy..',
  '.....xxyyyx...',
];
const COLORI_TESTA = {
  b: '#1c110c', c: '#3a2417', d: '#56371f', e: '#7c5434', f: '#ad7d50',
  s: '#6e3f35', t: '#9a5c4c', u: '#c58470', v: '#e0a78c', w: '#f2c6aa', k: '#fbdcc6',
  x: '#1a100c', y: '#2c1b12', z: '#44291a', q: '#5e3b24',
  W: '#efe6da', I: '#7a5530', P: '#1e1410', m: '#a0584e', E: '#b27462',
};
const luminanza = (h) => { const n = parseInt(h.slice(1), 16); return ((n >> 16 & 255) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11) / 255; };
const LEG_TESTA = COLORI_TESTA;
const LEG_TESTA_OMBRA = Object.fromEntries(Object.entries(COLORI_TESTA).map(([k, c]) => [k, (k === 'W' || k === 'I' || k === 'P') ? '#b6f3ff' : OMBRA[Math.min(5, Math.floor(luminanza(c) * 6))]]));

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
const tra = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const bozzo = (t, centro, largo) => Math.max(0, 1 - Math.abs(t - centro) / largo);   // rigonfiamento morbido (polpaccio, bicipite)

/* misure (px) */
const M = { coscia: 13, stinco: 12.5, caviglia: 2.5, busto: 18, collo: 2.5, braccio: 10.5, avambraccio: 10 };

export function scheletro(posa) {
  const P = [FRAME.ox + posa.x, FRAME.piedi - (M.coscia + M.stinco + M.caviglia) + posa.y];
  const su = [Math.sin(posa.lean * RAD), -Math.cos(posa.lean * RAD)];
  const S = piu(P, per(su, M.busto));
  const H = piu(P, per(su, M.busto + M.collo + 7.5));          // la testa sta sopra il collo, il mento sopra le spalle
  const gamba = (anca, ginocchio, piede, dx) => {
    const A0 = piu(P, [dx, 0]);
    const K = piu(A0, per(giu(anca), M.coscia));
    const stinco = anca - ginocchio;
    const C = piu(K, per(giu(stinco), M.stinco));
    const dirPiede = giu(stinco + 90 + piede);
    return { A0, K, C, tallone: piu(C, per(dirPiede, -2)), punta: piu(C, per(dirPiede, 6.5)) };
  };
  const braccio = (spalla, gomito, dx) => {
    const S0 = piu(piu(S, per(su, -3.5)), [dx, 0]);               // l'attaccatura del braccio è sotto il mento, non accanto
    const sup = spalla + posa.lean;
    const E = piu(S0, per(giu(sup), M.braccio));
    const avamb = sup + gomito;
    const W = piu(E, per(giu(avamb), M.avambraccio));
    return { S0, E, W, sup, avamb, mano: piu(W, per(giu(avamb), 2)) };
  };
  const g1 = gamba(posa.anca, posa.ginocchio, posa.piede, 0.5);
  const g2 = gamba(posa.anca2, posa.ginocchio2, posa.piede2, -1.5);
  const b1 = braccio(posa.spalla, posa.gomito, 0.5);
  const b2 = braccio(posa.spalla2, posa.gomito2, -2);
  return { P, su, S, H, g1, g2, b1, b2 };
}

export function disegnaVito(tela, posa, ombra = false) {
  const k = scheletro(posa);
  const { P, su, S, H } = k;
  const gamba = (g, lontano) => {
    // pantaloni neri larghi: la coscia e lo stinco sono tubi di stoffa più larghi della gamba,
    // con la piega laterale e le grinze che si accumulano sopra la scarpa
    tela.capsula(...g.A0, ...g.K, (t) => 3.6 + 0.1 * t, 0, (t, s) => Math.abs(s - 0.15) < 0.1 ? 'piega' : 'pantalone', lontano);
    tela.capsula(...g.K, ...g.C, (t) => 3.6 - 0.1 * t + 0.5 * bozzo(t, 0.88, 0.12), 0,
      (t, s) => (t > 0.72 && Math.round(t * 22) % 3 === 0) || Math.abs(s - 0.15) < 0.1 ? 'piega' : 'pantalone', lontano);
    // scarpa: suola chiara sotto, lacci sopra
    tela.capsula(...g.tallone, ...g.punta, (t) => 2.5 - 0.4 * t, 0,
      (t, s) => s > 0.5 ? 'suola' : (s < -0.45 && t > 0.35 && t < 0.75 && Math.round(t * 12) % 2 === 0) ? 'lacci' : 'scarpa', lontano);
  };
  const braccio = (b, lontano, conBracciale) => {
    tela.capsula(...b.S0, ...b.E, (t) => 2.5 - 0.5 * t + 0.4 * bozzo(t, 0.4, 0.35), 0, 'pelle', lontano);
    tela.capsula(...b.E, ...b.W, (t) => 2.2 - 0.6 * t + 0.3 * bozzo(t, 0.2, 0.3), 0, (t) => conBracciale && t > 0.82 && t < 0.95 ? 'bracciale' : 'pelle', lontano);
    tela.capsula(...b.W, ...b.mano, 1.9, 1.7, 'pelle', lontano);
    // manica corta della maglietta, appena più larga del braccio, con l'orlo
    tela.capsula(...piu(b.S0, [0, -0.5]), ...piu(b.S0, per(giu(b.sup), M.braccio * 0.48)), 3.0, 2.9, (t) => t > 0.82 ? 'bordo' : 'maglia', lontano);
  };
  braccio(k.b2, true, false);
  gamba(k.g2, true);
  gamba(k.g1, false);
  // bacino nei pantaloni
  tela.capsula(P[0] - 1, P[1] + 0.5, P[0] + 1, P[1] + 0.5, 3.9, 3.9, 'pantalone');
  // maglietta dritta, fuori dai pantaloni: scende un paio di pixel sotto la vita, con l'orlo scuro;
  // quando Vito si muove il fondo va un filo indietro (posa.orlo)
  const fondo = piu(piu(P, per(su, -1.5)), [Math.min(0, posa.orlo) / 18, 0]);
  tela.capsula(...fondo, ...piu(S, per(su, -2)), (t) => 5.0 + 0.4 * bozzo(t, 0.8, 0.3) - 0.3 * bozzo(t, 0.35, 0.25), 0,
    (t, s) => t < 0.07 ? 'bordo' : (Math.abs(s + 0.35 - 0.25 * Math.sin(t * 9)) < 0.07 && t < 0.6) ? 'bordo' : 'maglia');
  // collo
  tela.capsula(...piu(S, per(su, -2)), ...piu(S, per(su, M.collo + 2)), 2.2, 2.2, 'pelle');
  tela.capsula(...piu(piu(S, per(su, -1.5)), [-2.5, 0]), ...piu(piu(S, per(su, -1.5)), [2.5, 0]), 1.1, 1.1, 'bordo');   // girocollo
  // testa dipinta a mano
  tela.pixel(TESTA, ombra ? LEG_TESTA_OMBRA : LEG_TESTA, Math.round(H[0] - 7), Math.round(H[1] - 8), H[0] - 1, H[1] - 1, 7.5);
  braccio(k.b1, false, true);
  // oggetti in mano
  const m = k.b1.mano;
  if (posa.arepa) {                                    // arepa: un disco dorato coi segni della piastra
    tela.capsula(m[0] - 2.2, m[1] - 0.5, m[0] + 2.2, m[1] - 0.5, 2.3, 2.3, (t, s) => (Math.round(t * 5) % 2 === 0 && Math.abs(s) < 0.6) ? 'griglia' : 'arepa');
  }
  if (posa.telefono) {                                 // telefono: rettangolino scuro, lo schermo verso Vito, il flash verso il mondo
    const d = giu(k.b1.avamb);
    tela.capsula(...piu(m, per(d, -1)), ...piu(m, per(d, 3)), 1.3, 1.3, (t, s) => s < -0.2 ? (posa.telefono > 1 ? 'luceSchermo' : 'schermo') : 'telefono');
  }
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

/* Un frame pronto (ImageData 120×96) con la luce del momento */
export function frame(nome, i, luce = LUCE_BASE) {
  const anim = ANIMAZIONI[nome];
  const t = anim.frames === 1 ? 0 : anim.loop ? i / anim.frames : i / (anim.frames - 1);
  const tela = new Tela(FRAME.w, FRAME.h);
  disegnaVito(tela, anim.posa(t), !!anim.ombra);
  return tela.colora(anim.ombra ? PALETTE_OMBRA : PALETTE, anim.ombra ? LUCE_OMBRA : luce);
}
export { LUCI };
