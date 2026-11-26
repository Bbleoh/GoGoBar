/* ════════════════════════════════════════════════════════════════
   LA VITOSSEA · VITO
   Capelli lunghi tirati indietro e legati, barba piena, maglietta grigia,
   pantaloncini beige, scarpe scure coi calzini bianchi. In mano un machete.
   Lo scheletro è in pixel del frame (96×72): i piedi stanno a y = 66, l'anca a x = 36.
════════════════════════════════════════════════════════════════ */
import { Tela, LUCE_BASE, campiona, giu, RAD } from './rig.js';

export const FRAME = { w: 96, h: 72, ox: 36, piedi: 66 };

/* 4 toni per materiale, dal più scuro al più chiaro (o un colore fisso) */
export const PALETTE = {
  pelle:   ['#4a2418', '#8c4a30', '#c27a52', '#e8a878'],
  capelli: ['#140c08', '#2a1a10', '#45291a', '#5f3c26'],
  barba:   ['#1a100a', '#33200f', '#4f3320', '#6a4a30'],
  maglia:  ['#22242a', '#3c3f47', '#5d616b', '#878c96'],
  calzon:  ['#5a4a36', '#8f7a5c', '#c4ad86', '#e6d6b2'],
  calza:   ['#8f8c86', '#bdb9b0', '#e2ded4', '#f6f3ea'],
  scarpa:  ['#141418', '#26272d', '#3b3d45', '#575a63'],
  suola:   ['#9c988e', '#c9c5ba', '#e8e4d9', '#f6f3ea'],
  filo: '#eef5fc', lama: '#9aa6b6', dorso: '#4d5767',   // machete: filo, piatto e dorso della lama
  manico:  ['#2e1a0e', '#4e2f18', '#734626', '#94603a'],
  elastico:['#3b0f12', '#6e1c22', '#a0302f', '#c94a42'],
  bianco:  '#f3eee4', pupilla: '#120c0a', bocca: '#3a1510',
};
/* Nel dash Vito diventa un'ombra: tutto viola notte, solo gli occhi accesi */
const OMBRA = ['#07060c', '#140f22', '#221a38', '#33285a'];
export const PALETTE_OMBRA = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, typeof v === 'string' ? OMBRA[1] : OMBRA]));
PALETTE_OMBRA.bianco = '#b6f3ff'; PALETTE_OMBRA.pupilla = '#b6f3ff'; PALETTE_OMBRA.filo = '#6b56c8';
export const LUCE_OMBRA = { ...LUCE_BASE, rim: '#8a6bff', contorno: '#05040a' };

/* Testa di profilo (verso destra), 12×13. h capelli, k sopracciglio, s pelle, n naso,
   b barba, w bianco dell'occhio, o pupilla, m bocca, t elastico dei capelli */
const TESTA = [
  '...hhhhhh...',
  '..hhhhhhhhh.',
  '.hhhhhhhhhhh',
  'hhhhhhhhssss',
  'hhhhhhsskkss',
  'thhhhsssswos',
  'hhhhssssssssn',
  'hhhhbssssssn',
  '.hhhbbsbbbbs',
  '..hhbbbbmmb.',
  '...bbbbbbbb.',
  '....bbbbbb..',
  '.....bbbb...',
];
const LEG_TESTA = { h: 'capelli', k: 'capelli', s: 'pelle', n: 'pelle', b: 'barba', w: 'bianco', o: 'pupilla', m: 'bocca', t: 'elastico' };

export const POSA_BASE = {
  x: 0, y: 0, lean: 3,
  anca: 4, ginocchio: 6, piede: 0,       // gamba vicina
  anca2: -4, ginocchio2: 6, piede2: 0,   // gamba lontana
  spalla: 10, gomito: 30,                // braccio col machete
  spalla2: -8, gomito2: 20,              // braccio lontano
  lamaAss: 68,                           // direzione della lama (assoluta)
  coda: -30,                             // coda di cavallo
};

function piu(p, q) { return [p[0] + q[0], p[1] + q[1]]; }
function per(v, k) { return [v[0] * k, v[1] * k]; }

/* Cinematica: dalle angolazioni ai punti dello scheletro */
export function scheletro(posa) {
  const P = [FRAME.ox + posa.x, FRAME.piedi - 22 + posa.y];
  const su = [Math.sin(posa.lean * RAD), -Math.cos(posa.lean * RAD)];
  const S = piu(P, per(su, 13));
  const H = piu(P, per(su, 20.5));
  const gamba = (anca, ginocchio, piede, dx) => {
    const A0 = piu(P, [dx, 0]);
    const K = piu(A0, per(giu(anca), 10));
    const stinco = anca - ginocchio;
    const C = piu(K, per(giu(stinco), 10));
    const dirPiede = giu(stinco + 90 + piede);
    return { A0, K, C, tallone: piu(C, per(dirPiede, -1)), punta: piu(C, per(dirPiede, 5)) };
  };
  const braccio = (spalla, gomito, dx) => {
    const S0 = piu(S, [dx, 0]);
    const sup = spalla + posa.lean;
    const E = piu(S0, per(giu(sup), 8));
    const avamb = sup + gomito;
    const W = piu(E, per(giu(avamb), 7.5));
    return { S0, E, W, avamb };
  };
  const g1 = gamba(posa.anca, posa.ginocchio, posa.piede, 0.5);
  const g2 = gamba(posa.anca2, posa.ginocchio2, posa.piede2, -1);
  const b1 = braccio(posa.spalla, posa.gomito, 0.5);
  const b2 = braccio(posa.spalla2, posa.gomito2, -1.5);
  const dl = giu(posa.lamaAss);
  const lama = { da: piu(b1.W, per(dl, -2)), elsa: piu(b1.W, per(dl, 1.5)), punta: piu(b1.W, per(dl, 16)) };
  return { P, su, S, H, g1, g2, b1, b2, lama };
}

export function disegnaVito(tela, posa) {
  const k = scheletro(posa);
  const { P, su, S, H } = k;
  const gamba = (g, lontano) => {
    tela.capsula(...g.A0, ...g.K, 3.2, 2.4, (t) => t < 0.7 ? 'calzon' : 'pelle', lontano);
    tela.capsula(...g.K, ...g.C, 2.3, 1.7, (t) => t > 0.82 ? 'calza' : 'pelle', lontano);
    tela.capsula(...g.tallone, ...g.punta, 1.9, 1.5, (t, s) => s > 0.55 ? 'suola' : 'scarpa', lontano);
  };
  const braccio = (b, lontano) => {
    tela.capsula(...b.S0, ...b.E, 2.3, 1.8, (t) => t < 0.45 ? 'maglia' : 'pelle', lontano);
    tela.capsula(...b.E, ...b.W, 1.7, 1.5, 'pelle', lontano);
    tela.capsula(...b.W, ...b.W, 1.9, 1.9, 'pelle', lontano);
  };
  braccio(k.b2, true);
  gamba(k.g2, true);
  // coda di cavallo dietro la testa
  const base = [H[0] - 5.5, H[1] + 0.5];
  const c1 = piu(base, per(giu(posa.coda), 4));
  const c2 = piu(c1, per(giu(posa.coda * 0.75 + (posa.coda < 0 ? -10 : 10)), 3.5));
  tela.capsula(...base, ...c1, 1.7, 1.3, 'capelli');
  tela.capsula(...c1, ...c2, 1.3, 0.8, 'capelli');
  gamba(k.g1, false);
  tela.capsula(P[0] - 2.5, P[1] + 0.5, P[0] + 2.5, P[1] + 0.5, 4, 4, 'calzon');
  tela.capsula(...piu(P, per(su, 1)), ...piu(S, per(su, -0.5)), 4.8, 5.6, (t) => t < 0.1 ? 'calzon' : 'maglia');
  tela.capsula(...S, ...piu(S, per(su, 2.5)), 2, 2, 'pelle');
  tela.pixel(TESTA, LEG_TESTA, Math.round(H[0] - 6), Math.round(H[1] - 6.5), H[0], H[1], 7);
  // machete: manico di legno, lama che si allarga verso la punta
  tela.capsula(...k.lama.da, ...k.lama.elsa, 1, 1, 'manico');
  tela.capsula(...k.lama.elsa, ...k.lama.punta, 1.2, 2.1, (t, s) => s > 0.3 ? 'filo' : s < -0.45 ? 'dorso' : 'lama');
  braccio(k.b1, false);
  return k;
}

/* ── ANIMAZIONI ─────────────────────────────────────────────────────
   frames: quanti frame si cuociono; fps: velocità; posa(t): t da 0 a 1.
   colpo: [t0, t1] l'intervallo in cui la lama colpisce e lascia la scia. */
const B = POSA_BASE;
const k = (t, posa, curva) => ({ t, posa: { ...B, ...posa }, curva });

const GUARDIA = { lean: 7, y: 1, anca: 16, ginocchio: 22, piede: -6, anca2: -14, ginocchio2: 14, piede2: 4, spalla: 22, gomito: 55, spalla2: 5, gomito2: 70, lamaAss: 115, coda: -35 };
const IDLE = [
  k(0, GUARDIA), k(0.5, { ...GUARDIA, y: 1.6, lean: 8.5, spalla: 25, gomito: 58, lamaAss: 110, coda: -30 }), k(1, GUARDIA),
];

function corsa(t) {
  const ph = t * Math.PI * 2;
  const gamba = (f) => {
    const anca = 6 + 42 * Math.sin(f);
    const gin = 18 + 95 * Math.pow(Math.max(0, Math.cos(f)), 1.4);
    const stinco = anca - gin;
    return [anca, gin, -stinco * 0.8 + (Math.cos(f) > 0 ? 18 : 0)];
  };
  const [a1, g1, p1] = gamba(ph), [a2, g2, p2] = gamba(ph + Math.PI);
  return { ...B, lean: 17, y: -1.5 - 1.5 * Math.cos(2 * ph),
    anca: a1, ginocchio: g1, piede: p1, anca2: a2, ginocchio2: g2, piede2: p2,
    spalla: -15 - 50 * Math.sin(ph), gomito: 85, spalla2: -15 + 50 * Math.sin(ph), gomito2: 85,
    lamaAss: -55 - 12 * Math.sin(ph), coda: -75 - 12 * Math.sin(2 * ph) };
}

const SALITA = { lean: 6, y: -1, anca: 35, ginocchio: 70, anca2: -15, ginocchio2: 40, spalla: -30, gomito: 60, spalla2: 30, gomito2: 40, lamaAss: -25, coda: -15 };
const APICE = { lean: 10, anca: 50, ginocchio: 95, anca2: 22, ginocchio2: 85, piede: 10, piede2: 10, spalla: 25, gomito: 70, spalla2: -25, gomito2: 60, lamaAss: 115, coda: -80 };
const CADUTA = { lean: 4, anca: 15, ginocchio: 25, anca2: -20, ginocchio2: 35, piede: -10, spalla: 65, gomito: 20, spalla2: -55, gomito2: 10, lamaAss: 150, coda: -150 };
const DASH = { lean: 48, y: 3, anca: -40, ginocchio: 30, anca2: -72, ginocchio2: 15, piede: 30, piede2: 30, spalla: -100, gomito: 10, spalla2: -115, gomito2: 5, lamaAss: -100, coda: -100 };

/* Combo di machete in 3 colpi, come le spade di Dead Cells: veloce, veloce, pesante.
   Gli angoli oltre ±180 servono a far girare la lama dalla parte giusta (sopra la testa). */
const COLPO1 = [
  k(0,    { lean: -4, anca: 18, ginocchio: 20, anca2: -14, ginocchio2: 18, spalla: -120, gomito: 40, lamaAss: -150, coda: -20 }),
  k(0.3,  { lean: -6, anca: 18, ginocchio: 24, anca2: -14, ginocchio2: 20, spalla: -128, gomito: 45, lamaAss: -160, coda: -15 }),
  k(0.5,  { lean: 18, anca: 38, ginocchio: 30, anca2: -25, ginocchio2: 10, spalla: -275, gomito: 5, lamaAss: -265, coda: -60 }, 'scatto'),
  k(0.68, { lean: 16, anca: 38, ginocchio: 32, anca2: -25, ginocchio2: 10, spalla: -292, gomito: 25, lamaAss: -312, coda: -55 }, 'scatto'),
  k(1,    { spalla: -350, lamaAss: -292 }),
];
const COLPO2 = [
  k(0,    { lean: 10, y: 2, anca: 30, ginocchio: 50, anca2: -18, ginocchio2: 30, spalla: 60, gomito: 10, lamaAss: 40, coda: -45 }),
  k(0.25, { lean: 12, y: 2.5, anca: 32, ginocchio: 55, anca2: -18, ginocchio2: 32, spalla: 55, gomito: 12, lamaAss: 30, coda: -45 }),
  k(0.5,  { lean: -6, y: -2, anca: 10, ginocchio: 10, anca2: -20, ginocchio2: 12, spalla: 165, gomito: 10, lamaAss: 178, coda: -10 }, 'scatto'),
  k(0.68, { lean: -8, y: -2, anca: 10, ginocchio: 10, anca2: -20, ginocchio2: 12, spalla: 178, gomito: 15, lamaAss: 205, coda: -5 }, 'scatto'),
  k(1,    { spalla: 10, lamaAss: 68 }),
];
const COLPO3 = [
  k(0,    { lean: -8, y: -1, anca: 10, ginocchio: 12, anca2: -12, ginocchio2: 14, spalla: -170, gomito: 30, lamaAss: -150, coda: -10 }),
  k(0.4,  { lean: -12, y: -2, anca: 8, ginocchio: 14, anca2: -14, ginocchio2: 16, spalla: -178, gomito: 38, lamaAss: -140, coda: -5 }, 'carica'),
  k(0.58, { lean: 26, y: 4, anca: 52, ginocchio: 78, anca2: -36, ginocchio2: 30, spalla: -300, gomito: 5, lamaAss: -322, coda: -95 }, 'scatto'),
  k(0.8,  { lean: 25, y: 4, anca: 52, ginocchio: 78, anca2: -36, ginocchio2: 30, spalla: -302, gomito: 6, lamaAss: -324, coda: -70 }),
  k(1,    { spalla: -350, lamaAss: -292 }),
];
const POGO = [
  k(0,    { lean: 0, anca: 55, ginocchio: 110, anca2: 40, ginocchio2: 100, piede: 20, piede2: 20, spalla: -35, gomito: 10, spalla2: -60, gomito2: 60, lamaAss: -60, coda: -170 }),
  k(0.4,  { lean: 2, anca: 58, ginocchio: 115, anca2: 42, ginocchio2: 105, piede: 20, piede2: 20, spalla: 15, gomito: 0, spalla2: -70, gomito2: 60, lamaAss: 35, coda: -165 }, 'scatto'),
  k(1,    { lean: 2, anca: 58, ginocchio: 115, anca2: 42, ginocchio2: 105, piede: 20, piede2: 20, spalla: 18, gomito: 0, spalla2: -70, gomito2: 60, lamaAss: 40, coda: -160 }),
];

export const ANIMAZIONI = {
  fermo:   { frames: 8, fps: 8,  loop: true, posa: (t) => campiona(IDLE, t) },
  corsa:   { frames: 8, fps: 16, loop: true, posa: corsa },
  salita:  { frames: 1, fps: 1,  posa: () => ({ ...B, ...SALITA }) },
  apice:   { frames: 1, fps: 1,  posa: () => ({ ...B, ...APICE }) },
  caduta:  { frames: 1, fps: 1,  posa: () => ({ ...B, ...CADUTA }) },
  dash:    { frames: 4, fps: 20, loop: true, ombra: true, posa: (t) => ({ ...B, ...DASH, lean: DASH.lean + 4 * Math.sin(t * Math.PI * 2), coda: -100 + 8 * Math.sin(t * Math.PI * 4) }) },
  colpo1:  { frames: 7, fps: 24, posa: (t) => campiona(COLPO1, t), colpo: [0.3, 0.68] },
  colpo2:  { frames: 7, fps: 24, posa: (t) => campiona(COLPO2, t), colpo: [0.25, 0.68] },
  colpo3:  { frames: 9, fps: 20, posa: (t) => campiona(COLPO3, t), colpo: [0.4, 0.58] },
  pogo:    { frames: 5, fps: 20, posa: (t) => campiona(POGO, t), colpo: [0, 0.8] },   // il pogo resta attivo quasi tutto il colpo: perdona
};

/* ── SCIA DEL COLPO ──
   Come in Dead Cells: l'area spazzata dalla lama tra il frame prima e questo, chiara verso la punta. */
function scia(img, anim, t0, t1) {
  const w = img.width, h = img.height, data = img.data, N = 10;
  const pts = [];
  for (let i = 0; i <= N; i++) pts.push(scheletro(anim.posa(t0 + (t1 - t0) * i / N)).lama);
  const dentro = (x, y, q) => {           // punto nel quadrilatero (convesso o quasi)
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
    const vecchia = 1 - i / N;            // i pezzi più vecchi della scia sono più tenui
    for (let f = 0; f < 3; f++) {          // tre fasce dalla base alla punta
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
          if (data[j + 3] === 255 && al < 0.9) continue;   // la scia passa dietro a Vito, tranne il bordo più chiaro
          const fondo = data[j + 3] / 255;                  // sul vuoto la scia ha il suo colore, su Vito si mescola
          for (let c = 0; c < 3; c++) data[j + c] = Math.round(data[j + c] * fondo * (1 - al) + col[c] * (1 - fondo * (1 - al)));
          data[j + 3] = Math.max(data[j + 3], Math.round(255 * (f === 0 ? 0.75 : 1)));
        }
    }
  }
}

/* Un frame pronto: ImageData 96×72 */
export function frame(nome, i, luce = LUCE_BASE) {
  const anim = ANIMAZIONI[nome];
  const t = anim.frames === 1 ? 0 : anim.loop ? i / anim.frames : i / (anim.frames - 1);
  const tela = new Tela(FRAME.w, FRAME.h);
  disegnaVito(tela, anim.posa(t));
  const img = tela.colora(anim.ombra ? PALETTE_OMBRA : PALETTE, anim.ombra ? LUCE_OMBRA : luce);
  if (anim.colpo && i > 0) {
    const tp = (i - 1) / (anim.frames - 1);
    const a = Math.max(tp, anim.colpo[0]), b = Math.min(t, anim.colpo[1]);
    if (b > a) scia(img, anim, a, b);
  }
  return img;
}
