/* ════════════════════════════════════════════════════════════════
   LA VITOSSEA · VITO
   Bianco di carnagione chiara, capelli castani tirati indietro che dietro l'orecchio scendono
   mossi fino al collo, barba piena e curata. Maglietta grigia, pantaloni neri larghi,
   scarpe da ginnastica scure, un braccialetto d'argento. In mano un machete.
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
  manico:  ['#1e120c', '#2f1d12', '#47301d', '#61432a', '#7c5838', '#94704a'],
  filo: '#eef5fc', lama: '#b4c0ce', lama2: '#8692a4', dorso: '#4d5767',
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
  lamaAss: 68,                           // direzione della lama (assoluta)
  orlo: 0,                               // l'orlo della maglietta che svolazza (gradi, negativo = indietro)
  chioma: 0,                             // le punte dei capelli che seguono il movimento (px)
};

const piu = (p, q) => [p[0] + q[0], p[1] + q[1]];
const per = (v, k) => [v[0] * k, v[1] * k];
const tra = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const bozzo = (t, centro, largo) => Math.max(0, 1 - Math.abs(t - centro) / largo);   // rigonfiamento morbido (polpaccio, bicipite)

/* misure (px) */
const M = { coscia: 13, stinco: 12.5, caviglia: 2.5, busto: 18, collo: 2.5, braccio: 10.5, avambraccio: 10, lama: 20 };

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
  const dl = giu(posa.lamaAss);
  const lama = { da: piu(b1.mano, per(dl, -3)), elsa: piu(b1.mano, per(dl, 2)), punta: piu(b1.mano, per(dl, M.lama)) };
  return { P, su, S, H, g1, g2, b1, b2, lama };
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
  // machete: manico di legno e lama larga verso la punta (filo chiaro, piatto, dorso scuro)
  tela.capsula(...k.lama.da, ...k.lama.elsa, 1.2, 1.2, 'manico');
  tela.capsula(...k.lama.elsa, ...k.lama.punta, (t) => 1.3 + 1.3 * Math.pow(t, 1.5), 0, (t, s) => s > 0.45 ? 'filo' : s > 0.05 ? 'lama' : s > -0.45 ? 'lama2' : 'dorso');
  braccio(k.b1, false, true);
  return k;
}

/* ── ANIMAZIONI ─────────────────────────────────────────────────────
   frames: quanti frame si cuociono; fps: velocità; posa(t): t da 0 a 1.
   colpo: [t0, t1] l'intervallo in cui la lama colpisce e lascia la scia. */
const B = POSA_BASE;
const k = (t, posa, curva) => ({ t, posa: { ...B, ...posa }, curva });

/* in piedi: piedi vicini sotto il corpo e piatti a terra, il peso che passa piano da una gamba all'altra,
   il respiro nel petto e nelle spalle, il machete che pende basso e si muove appena col respiro.
   piede = -(anca - ginocchio) tiene la suola parallela al suolo. */
const piatto = (p) => ({ ...p, piede: -(p.anca - p.ginocchio), piede2: -(p.anca2 - p.ginocchio2) });
const GUARDIA = piatto({ lean: 1, y: 1, anca: 6, ginocchio: 4, anca2: -3, ginocchio2: 10, spalla: 8, gomito: 28, spalla2: -6, gomito2: 18, lamaAss: 45, orlo: 0, chioma: 0 });
const IDLE = [
  k(0, GUARDIA),
  k(0.25, piatto({ ...GUARDIA, y: 0, lean: 2, spalla: 10, gomito: 30, lamaAss: 48, spalla2: -5, gomito2: 21 })),
  k(0.5, piatto({ ...GUARDIA, y: 1.3, lean: 3, anca: 3, ginocchio: 11, anca2: -1, ginocchio2: 4, spalla: 12, gomito: 27, lamaAss: 53, spalla2: -2, gomito2: 16, orlo: -3 })),
  k(0.75, piatto({ ...GUARDIA, y: 0.4, lean: 2, anca: 4, ginocchio: 8, anca2: -2, ginocchio2: 6, spalla: 10, lamaAss: 49, spalla2: -4, gomito2: 19, orlo: -1 })),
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
    lamaAss: -55 - 14 * Math.sin(ph), orlo: -28 - 10 * Math.sin(2 * ph), chioma: 1.5 + Math.sin(2 * ph) };
}

const SALITA = { lean: 3, y: -1, anca: 35, ginocchio: 70, anca2: -15, ginocchio2: 40, spalla: -30, gomito: 60, spalla2: 30, gomito2: 40, lamaAss: -25, orlo: 20, chioma: -1 };
const APICE = { lean: 5, anca: 50, ginocchio: 95, anca2: 22, ginocchio2: 85, piede: 10, piede2: 10, spalla: 25, gomito: 70, spalla2: -25, gomito2: 60, lamaAss: 115, orlo: -10, chioma: 0.5 };
const CADUTA = { lean: 2, anca: 15, ginocchio: 25, anca2: -20, ginocchio2: 35, piede: -10, spalla: 65, gomito: 20, spalla2: -55, gomito2: 10, lamaAss: 150, orlo: -40, chioma: 2 };
const DASH = { lean: 48, y: 3, anca: -40, ginocchio: 30, anca2: -72, ginocchio2: 15, piede: 30, piede2: 30, spalla: -100, gomito: 10, spalla2: -115, gomito2: 5, lamaAss: -100, orlo: -50, chioma: 2.5 };
/* atterraggio pesante: piedi piatti a terra, uno avanti e uno dietro, il bacino scende sulle ginocchia,
   il braccio libero va indietro per l'equilibrio e il machete scende in guardia bassa; poi si rialza.
   piede = -(anca - ginocchio) tiene la suola parallela al suolo. */
const IMPATTO = { lean: 10, y: 9, anca: 55, ginocchio: 100, piede: 45, anca2: -10, ginocchio2: 60, piede2: 55,
                  spalla: 40, gomito: 45, spalla2: -65, gomito2: 35, lamaAss: 62, orlo: 22 };
const ATTERRA = [
  k(0, IMPATTO),
  k(0.35, { ...IMPATTO, y: 8, lean: 8, ginocchio: 95, piede: 40, spalla2: -55, lamaAss: 70, orlo: 8 }, 'scatto'),
  k(1, GUARDIA, 'morbida'),
];

/* Combo di machete in 3 colpi, come le spade di Dead Cells: veloce, veloce, pesante.
   Gli angoli oltre ±180 servono a far girare la lama dalla parte giusta (sopra la testa). */
const COLPO1 = [
  k(0,    { lean: -4, anca: 18, ginocchio: 20, anca2: -14, ginocchio2: 18, spalla: -120, gomito: 40, lamaAss: -150, orlo: 8 }),
  k(0.3,  { lean: -6, anca: 18, ginocchio: 24, anca2: -14, ginocchio2: 20, spalla: -128, gomito: 45, lamaAss: -160, orlo: 10 }),
  k(0.5,  { lean: 18, anca: 38, ginocchio: 30, anca2: -25, ginocchio2: 10, spalla: -275, gomito: 5, lamaAss: -265, orlo: -30, chioma: 1.5 }, 'scatto'),
  k(0.68, { lean: 16, anca: 38, ginocchio: 32, anca2: -25, ginocchio2: 10, spalla: -292, gomito: 25, lamaAss: -312, orlo: -18, chioma: 1 }, 'scatto'),
  k(1,    { spalla: -350, lamaAss: -292 }),
];
const COLPO2 = [
  k(0,    { lean: 10, y: 2, anca: 30, ginocchio: 50, anca2: -18, ginocchio2: 30, spalla: 60, gomito: 10, lamaAss: 40, orlo: -10 }),
  k(0.25, { lean: 12, y: 2.5, anca: 32, ginocchio: 55, anca2: -18, ginocchio2: 32, spalla: 55, gomito: 12, lamaAss: 30, orlo: -12 }),
  k(0.5,  { lean: -6, y: -2, anca: 10, ginocchio: 10, anca2: -20, ginocchio2: 12, spalla: 165, gomito: 10, lamaAss: 178, orlo: 18, chioma: -1 }, 'scatto'),
  k(0.68, { lean: -8, y: -2, anca: 10, ginocchio: 10, anca2: -20, ginocchio2: 12, spalla: 178, gomito: 15, lamaAss: 205, orlo: 12 }, 'scatto'),
  k(1,    { spalla: 10, lamaAss: 68 }),
];
const COLPO3 = [
  k(0,    { lean: -8, y: -1, anca: 10, ginocchio: 12, anca2: -12, ginocchio2: 14, spalla: -170, gomito: 30, lamaAss: -150, orlo: 6 }),
  k(0.4,  { lean: -12, y: -2, anca: 8, ginocchio: 14, anca2: -14, ginocchio2: 16, spalla: -178, gomito: 38, lamaAss: -140, orlo: 10, chioma: -0.5 }, 'carica'),
  k(0.58, { lean: 26, y: 5, anca: 52, ginocchio: 78, anca2: -36, ginocchio2: 30, spalla: -300, gomito: 5, lamaAss: -322, orlo: -40, chioma: 2.5 }, 'scatto'),
  k(0.8,  { lean: 25, y: 5, anca: 52, ginocchio: 78, anca2: -36, ginocchio2: 30, spalla: -302, gomito: 6, lamaAss: -324, orlo: -20, chioma: 1 }),
  k(1,    { spalla: -350, lamaAss: -292 }),
];
const POGO = [
  k(0,    { lean: 0, anca: 55, ginocchio: 110, anca2: 40, ginocchio2: 100, piede: 20, piede2: 20, spalla: -35, gomito: 10, spalla2: -60, gomito2: 60, lamaAss: -60, orlo: 30, chioma: -2 }),
  k(0.4,  { lean: 2, anca: 58, ginocchio: 115, anca2: 42, ginocchio2: 105, piede: 20, piede2: 20, spalla: 15, gomito: 0, spalla2: -70, gomito2: 60, lamaAss: 35, orlo: 35, chioma: -2 }, 'scatto'),
  k(1,    { lean: 2, anca: 58, ginocchio: 115, anca2: 42, ginocchio2: 105, piede: 20, piede2: 20, spalla: 18, gomito: 0, spalla2: -70, gomito2: 60, lamaAss: 40, orlo: 30, chioma: -2 }),
];

export const ANIMAZIONI = {
  fermo:   { frames: 12, fps: 8, loop: true, posa: (t) => campiona(IDLE, t) },
  corsa:   { frames: 8, fps: 16, loop: true, posa: corsa },
  salita:  { frames: 1, fps: 1,  posa: () => ({ ...B, ...SALITA }) },
  apice:   { frames: 1, fps: 1,  posa: () => ({ ...B, ...APICE }) },
  caduta:  { frames: 1, fps: 1,  posa: () => ({ ...B, ...CADUTA }) },
  atterra: { frames: 6, fps: 22, posa: (t) => campiona(ATTERRA, t) },
  dash:    { frames: 4, fps: 20, loop: true, ombra: true, posa: (t) => ({ ...B, ...DASH, lean: DASH.lean + 4 * Math.sin(t * Math.PI * 2), chioma: 2.5 + Math.sin(t * Math.PI * 4) }) },
  colpo1:  { frames: 7, fps: 24, posa: (t) => campiona(COLPO1, t), colpo: [0.3, 0.68] },
  colpo2:  { frames: 7, fps: 24, posa: (t) => campiona(COLPO2, t), colpo: [0.25, 0.68] },
  colpo3:  { frames: 9, fps: 20, posa: (t) => campiona(COLPO3, t), colpo: [0.4, 0.58] },
  pogo:    { frames: 5, fps: 20, posa: (t) => campiona(POGO, t), colpo: [0, 0.8] },   // il pogo resta attivo quasi tutto il colpo: perdona
};

/* ── SCIA DEL COLPO: l'area spazzata dalla lama, chiara verso la punta ── */
function scia(img, anim, t0, t1) {
  const w = img.width, h = img.height, data = img.data, N = 10;
  const pts = [];
  for (let i = 0; i <= N; i++) pts.push(scheletro(anim.posa(t0 + (t1 - t0) * i / N)).lama);
  const dentro = (x, y, q) => {
    let s = 0;
    for (let i = 0; i < 4; i++) {
      const a = q[i], b = q[(i + 1) % 4];
      const c = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
      if (c !== 0) { if (s === 0) s = Math.sign(c); else if (Math.sign(c) !== s) return false; }
    }
    return true;
  };
  for (let i = 0; i < N; i++) {
    const a = pts[i], b = pts[i + 1];
    const vecchia = 1 - i / N;
    for (let f = 0; f < 3; f++) {
      const m = (p, u) => [p.elsa[0] + (p.punta[0] - p.elsa[0]) * u, p.elsa[1] + (p.punta[1] - p.elsa[1]) * u];
      const u0 = 0.35 + f * 0.25, u1 = Math.min(1.15, u0 + 0.3);
      const q = [m(a, u0), m(a, u1), m(b, u1), m(b, u0)];
      const xs = q.map((p) => p[0]), ys = q.map((p) => p[1]);
      for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++)
        for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) {
          if (x < 0 || y < 0 || x >= w || y >= h || !dentro(x + 0.5, y + 0.5, q)) continue;
          const j = (y * w + x) * 4;
          const col = f === 2 ? [255, 247, 224] : f === 1 ? [255, 214, 120] : [255, 150, 70];
          const al = (f === 2 ? 1 : f === 1 ? 0.9 : 0.7) * (1 - vecchia * 0.35);
          if (data[j + 3] === 255 && al < 0.9) continue;
          const fondo = data[j + 3] / 255;
          for (let c = 0; c < 3; c++) data[j + c] = Math.round(data[j + c] * fondo * (1 - al) + col[c] * (1 - fondo * (1 - al)));
          data[j + 3] = Math.max(data[j + 3], Math.round(255 * (f === 0 ? 0.75 : 1)));
        }
    }
  }
}

/* Un frame pronto (ImageData 120×96) con la luce del momento */
export function frame(nome, i, luce = LUCE_BASE) {
  const anim = ANIMAZIONI[nome];
  const t = anim.frames === 1 ? 0 : anim.loop ? i / anim.frames : i / (anim.frames - 1);
  const tela = new Tela(FRAME.w, FRAME.h);
  disegnaVito(tela, anim.posa(t), !!anim.ombra);
  const img = tela.colora(anim.ombra ? PALETTE_OMBRA : PALETTE, anim.ombra ? LUCE_OMBRA : luce);
  if (anim.colpo && i > 0) {
    const tp = (i - 1) / (anim.frames - 1);
    const a = Math.max(tp, anim.colpo[0]), b = Math.min(t, anim.colpo[1]);
    if (b > a) scia(img, anim, a, b);
  }
  return img;
}
export { LUCI };
