/* ════════════════════════════════════════════════════════════════
   LIVELLO 3 · GLI SPRITE IN MOTO (a pixel come il resto: contorno scuro, luce dall'alto a sinistra, toni a bande)
     la GN 125 rossa di Vito: il serbatoio a goccia rosso, il faro tondo cromato, la sella nera a gradino, il manubrio
       alto, lo scarico cromato, le ruote a raggi, la targa gialla delle moto colombiane; Vito in sella senza casco, con
       la giacca nera del sarto e i capelli al vento. Tre pose (dritto, indietro, avanti: in aria ←/→, la frenata), due
       frame (i raggi che girano e i capelli che sventolano), inclinata da -45° a +45° ogni 5° (le salite della loma), e d'ombra (il dash)
     la camioneta di Migración: doppia cabina bianca, la fascia verde con MIGRACION, la barra delle luci (le accende il
       gioco), i due funzionari caricaturali: il passeggero sporto dal finestrino col megafono, l'autista coi baffi
     il cuidador del parqueadero col gilet arancione, che sventola lo straccio rosso; le moto parcheggiate; il cono;
       la rampa di tavole; le macchine parcheggiate le dà arte/traffico.js
   Coordinate della moto: (0, 0) = per terra sotto il centro tra le due ruote; y verso il basso (la sella sta a -11).
════════════════════════════════════════════════════════════════ */
import { framePosa, scheletro, POSA_BASE } from './vito.js';

const CONTORNO = '#1b1426';
const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const inTela = (img) => { const [c, x] = tela(img.width, img.height); x.putImageData(img, 0, 0); return c; };
const R = (x, a, b, w, h, col) => { x.fillStyle = col; x.fillRect(Math.round(a), Math.round(b), w, h); };
const P = (x, a, b, col) => R(x, a, b, 1, 1, col);
function linea(x, a, b, col) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))));
  for (let i = 0; i <= n; i++) P(x, a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, typeof col === 'function' ? col(i / n) : col);
}
/* il contorno scuro di 1 px tutto intorno (solo dove è vuoto) */
export function contorno(c, col = CONTORNO) {
  const x = c.getContext('2d'), w = c.width, h = c.height, d = x.getImageData(0, 0, w, h).data;
  const pieno = (i, j) => i >= 0 && j >= 0 && i < w && j < h && d[(j * w + i) * 4 + 3] > 60;
  x.fillStyle = col;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!pieno(i, j) && (pieno(i - 1, j) || pieno(i + 1, j) || pieno(i, j - 1) || pieno(i, j + 1))) x.fillRect(i, j, 1, 1);
  return c;
}
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const tono = (h, k) => '#' + hex(h).map((v) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0')).join('');

/* ── la moto (senza contorno: lo si fa dopo, tutto insieme) ──
   (ox, oy) = per terra sotto il centro. opz: colore del serbatoio, giro (0/1: i raggi), cavalletto (parcheggiata) */
export const MOTO = { asse: 9, raggio: 4, sella: -11, pedana: [-1, -4], manopola: [4, -18], anca: [-4, -12] };
function ruota(x, cx, cy, giro, tamburo = false) {
  for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
    const d = Math.hypot(dx, dy);
    if (d > 4.45) continue;
    if (d > 3.05) P(x, cx + dx, cy + dy, dx + dy < -3 ? '#3a3a46' : '#16161c');                      // la gomma
    else if (d > 2.15) P(x, cx + dx, cy + dy, dx + dy < -1 ? '#f2f4f8' : dx + dy > 2 ? '#7a808c' : '#c4c8d0');   // il cerchio cromato
  }
  const a0 = giro ? Math.PI / 6 : 0;                                                                     // i raggi, che girano
  for (let k = 0; k < 3; k++) { const a = a0 + k * Math.PI / 3; for (const s of [-1, 1]) P(x, cx + Math.round(Math.cos(a) * 1.6 * s), cy + Math.round(Math.sin(a) * 1.6 * s), '#9aa0aa'); }
  R(x, cx - (tamburo ? 1 : 0), cy - (tamburo ? 1 : 0), tamburo ? 2 : 1, tamburo ? 2 : 1, '#e2e6ec');   // il mozzo (dietro col tamburo del freno)
}
export function disegnaMoto(x, ox, oy, opz = {}) {
  const col = opz.colore || '#d42a2a', luce = tono(col, 1.35), ombra = tono(col, 0.62), giro = opz.giro || 0;
  const X = (k) => ox + k, Y = (k) => oy + k;
  const CROMO = ['#6a707c', '#a8aeb8', '#d8dce4', '#ffffff'];
  // dietro: la ruota di dietro, il forcellone, l'ammortizzatore, il parafango cromato col fanalino e la targa gialla
  ruota(x, X(-9), Y(-4), giro, true);
  linea(x, [X(-9), Y(-4)], [X(-1), Y(-6)], '#2a2a30'); linea(x, [X(-9), Y(-5)], [X(-1), Y(-7)], '#3e3e48');
  linea(x, [X(-8), Y(-5)], [X(-6), Y(-10)], (u) => (Math.round(u * 6) % 2 ? '#3a3a42' : CROMO[2]));
  for (let k = -14; k <= -5; k++) P(x, X(k), Y(k < -12 ? -9 : -10), CROMO[k < -9 ? 2 : 1]);
  R(x, X(-14), Y(-9), 4, 1, CROMO[1]);
  R(x, X(-16), Y(-10), 2, 2, '#e8302a'); P(x, X(-16), Y(-10), '#ff8a6a');                               // il fanalino
  R(x, X(-16), Y(-8), 3, 2, '#f2c81e'); P(x, X(-15), Y(-7), '#1b1426');                                 // la targa gialla
  // lo scarico cromato: dal cilindro giù, lungo sotto, e la marmitta un po' all'insù verso dietro
  linea(x, [X(6), Y(-7)], [X(4), Y(-3)], CROMO[2]);
  R(x, X(-6), Y(-3), 11, 1, CROMO[2]); R(x, X(-6), Y(-2), 11, 1, CROMO[0]);
  for (let k = -15; k <= -6; k++) { const s = Math.round((-6 - k) * 0.22); R(x, X(k), Y(-4 - s), 1, 1, CROMO[3]); R(x, X(k), Y(-3 - s), 1, 1, CROMO[2]); R(x, X(k), Y(-2 - s), 1, 1, CROMO[0]); }
  P(x, X(-16), Y(-5), '#2a2a30'); P(x, X(-16), Y(-4), '#2a2a30');
  // il motore argento: il carter, il cilindro inclinato in avanti con le alette, il coperchio della frizione
  R(x, X(-2), Y(-8), 7, 4, '#8a909c'); R(x, X(-2), Y(-8), 7, 1, '#b8bec8');
  for (let k = 0; k < 4; k++) R(x, X(2 + (k > 1 ? 1 : 0)), Y(-10 + k), 4, 1, k % 2 ? '#5a606c' : '#c8ccd4');
  P(x, X(0), Y(-6), '#e2e6ec'); P(x, X(1), Y(-6), '#a8aeb8');
  // il fianchetto nero sotto la sella, il telaio
  R(x, X(-6), Y(-10), 5, 3, '#26262e'); P(x, X(-4), Y(-9), '#c8ccd4');
  linea(x, [X(0), Y(-10)], [X(6), Y(-13)], '#2a2a30');
  // la sella a gradino: il passeggero più alto dietro, il pilota più basso davanti
  R(x, X(-14), Y(-12), 8, 2, '#1e1e26'); R(x, X(-14), Y(-12), 8, 1, '#4a4a56');
  R(x, X(-7), Y(-11), 8, 2, '#1e1e26'); R(x, X(-7), Y(-11), 8, 1, '#4a4a56'); P(x, X(-7), Y(-12), '#1e1e26');
  // il serbatoio a goccia: pieno davanti, che si stringe verso la sella; la luce in alto, il fregio cromato
  const righe = [[-14, 2, 6], [-13, 0, 7], [-12, -1, 8], [-11, -1, 8], [-10, 0, 7], [-9, 2, 6]];
  for (const [y, a, b] of righe) for (let k = a; k <= b; k++) P(x, X(k), Y(y), y <= -13 ? luce : y >= -10 ? ombra : col);
  P(x, X(3), Y(-13), '#ffd0c4'); P(x, X(4), Y(-13), '#ffd0c4'); P(x, X(2), Y(-12), luce);
  R(x, X(3), Y(-11), 3, 1, CROMO[2]);
  // la forcella cromata (inclinata), il parafango davanti, il faro tondo, il manubrio alto, lo specchietto
  ruota(x, X(9), Y(-4), giro);
  linea(x, [X(9), Y(-4)], [X(6), Y(-13)], CROMO[2]); linea(x, [X(10), Y(-5)], [X(7), Y(-13)], CROMO[1]);
  for (let k = 6; k <= 12; k++) P(x, X(k), Y(k < 8 || k > 11 ? -8 : -9), CROMO[2]);
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (dx * dx + dy * dy <= 5) P(x, X(9) + dx, Y(-13) + dy, dx > 0 ? (dx === 2 ? '#fff6c8' : '#ffe9a0') : CROMO[dx + dy < 0 ? 3 : 1]);
  linea(x, [X(7), Y(-14)], [X(6), Y(-17)], '#2a2a30'); linea(x, [X(6), Y(-17)], [X(4), Y(-18)], CROMO[1]);
  R(x, X(3), Y(-19), 2, 2, '#16161c');                                                                  // la manopola
  linea(x, [X(7), Y(-15)], [X(8), Y(-20)], CROMO[0]); R(x, X(7), Y(-22), 2, 2, CROMO[2]);               // lo specchietto
  P(x, X(-1), Y(-4), '#16161c'); P(x, X(0), Y(-4), '#3a3a42');                                          // la pedana
  if (opz.cavalletto) linea(x, [X(-3), Y(-4)], [X(-5), Y(0)], '#2a2a30');
}

/* ── IK a due ossa negli angoli del rig (dalla verticale in giù, positivo = in avanti) ── */
const GRADI = 180 / Math.PI;
function ik(a, t, l1, l2, avanti) {
  const dx = t[0] - a[0], dy = t[1] - a[1], d = Math.max(Math.abs(l1 - l2) + 0.05, Math.min(l1 + l2 - 0.05, Math.hypot(dx, dy)));
  const base = Math.atan2(dx, dy), A = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d));
  const a1 = base + (avanti ? A : -A), k = [a[0] + Math.sin(a1) * l1, a[1] + Math.cos(a1) * l1];
  return [a1 * GRADI, Math.atan2(t[0] - k[0], t[1] - k[1]) * GRADI];
}
/* la posa in sella: il bacino sulla sella, i piedi sulle pedane, le mani sulle manopole */
const RIG = { coscia: 3.9, stinco: 3.7, busto: 5.6, braccio: 3.5, avambraccio: 3.2 };
const POSE_SELLA = { dritto: { lean: 20, dx: 0, dy: 0 }, indietro: { lean: 2, dx: -1, dy: 0 }, avanti: { lean: 40, dx: 1, dy: -1 } };
function posaSella(nome, pedana, manopola) {
  const q = POSE_SELLA[nome], lean = q.lean, Pf = [15 + q.dx, 21.4 + q.dy];          // il bacino del rig (frame 32×32), spostato dalla posa
  const su = [Math.sin(lean / GRADI), -Math.cos(lean / GRADI)];
  const gamba = (dx, t) => { const [a1, a2] = ik([Pf[0] + dx, Pf[1]], t, RIG.coscia, RIG.stinco, true); return { anca: a1, ginocchio: a1 - a2 }; };
  const g1 = gamba(0.3, [pedana[0] - 1, pedana[1] - 1]), g2 = gamba(-0.7, [pedana[0] - 1.5, pedana[1] - 1.2]);
  const S0 = (dx) => [Pf[0] + su[0] * (RIG.busto - 1) + dx, Pf[1] + su[1] * (RIG.busto - 1)];
  const braccio = (dx, t) => { const [a1, a2] = ik(S0(dx), t, RIG.braccio, RIG.avambraccio, false); return [a1 - lean, a2 - a1]; };
  const [sp, go] = braccio(0.3, manopola), [sp2, go2] = braccio(-0.8, [manopola[0] - 1, manopola[1] + 0.5]);
  // il piede piatto sulla pedana (la punta appena in giù)
  return { lean, x: q.dx / 0.32, y: q.dy / 0.32, anca: g1.anca, ginocchio: g1.ginocchio, piede: g1.ginocchio - g1.anca + 12, anca2: g2.anca, ginocchio2: g2.ginocchio, piede2: g2.ginocchio - g2.anca + 12,
           spalla: sp, gomito: go, spalla2: sp2, gomito2: go2 };
}

/* ── Vito in sella: la moto, Vito sopra (luce dipinta, la giacca), i capelli al vento ── */
const W = 56, H = 56, CX = 28, CY = 44;              // la tela: (CX, CY) = per terra sotto il centro della moto (larga: inclinata fino a 45°)
export const SELLA = { w: W, h: H, cx: CX, cy: CY, perno: 4 };   // (si inclina attorno al centro, all'altezza dei mozzi)
const CAPELLI = ['#22151f', '#35211d', '#4a2c1c', '#7f4f2e'];
function vitoInSella(nome, giro, pg, vento = false) {
  const [c, x] = tela(W, H);
  disegnaMoto(x, CX, CY, { giro });
  contorno(c);
  const anca = [CX + MOTO.anca[0], CY + MOTO.anca[1]], pedana = [CX + MOTO.pedana[0], CY + MOTO.pedana[1]], manopola = [CX + MOTO.manopola[0], CY + MOTO.manopola[1]];
  // il frame 32×32 di Vito ha il bacino in (15, 21.4): lo si mette sul bacino della sella
  const ox = Math.round(anca[0] - 15), oy = Math.round(anca[1] - 21.4);
  const loc = (p) => [p[0] - ox, p[1] - oy];
  const posa = posaSella(nome, loc(pedana), loc(manopola));
  x.drawImage(inTela(framePosa(posa, { personaggio: pg, luce: 'sole' })), ox, oy);
  // i capelli al vento: tre ciocche dalla nuca verso dietro, che sventolano
  const k = scheletro({ ...POSA_BASE, ...posa }), hx = Math.round(k.H[0] - 3) + ox, hy = Math.round(k.H[1] - 3.5) + oy;
  const ciocche = vento ? (giro ? [[1, 8, 0], [2, 10, 1], [3, 7, 0]] : [[1, 9, -1], [2, 9, 0], [3, 6, 1]])          // col vento forte: lunghe e dritte
    : giro ? [[1, 4, 0], [2, 5, 1], [3, 3, 1]] : [[1, 5, -1], [2, 4, 0], [3, 3, 0]];
  const nuovi = [];
  for (const [r, lungo, piega] of ciocche) for (let i = 1; i <= lungo; i++) {
    const px = hx - i, py = hy + r + (i > lungo - 2 ? piega : 0);
    nuovi.push([px, py, r === 1 ? (i < 3 ? CAPELLI[3] : CAPELLI[2]) : r === 2 ? CAPELLI[2] : CAPELLI[1]]);
  }
  for (const [px, py, col] of nuovi) P(x, px, py, col);
  const d = x.getImageData(0, 0, W, H).data, pieno = (i, j) => i >= 0 && j >= 0 && i < W && j < H && d[(j * W + i) * 4 + 3] > 60;
  x.fillStyle = CONTORNO;
  for (const [px, py] of nuovi) for (const [a, b] of [[0, -1], [0, 1], [-1, 0]]) if (!pieno(px + a, py + b)) x.fillRect(px + a, py + b, 1, 1);
  return c;
}
/* ruota una tela attorno a (cx, cy) di a gradi (positivo = il muso in su), al pixel più vicino */
function ruotaTela(src, a, cx, cy) {
  if (!a) return src;
  const w = src.width, h = src.height, [c, x] = tela(w, h), s = src.getContext('2d').getImageData(0, 0, w, h).data, out = x.createImageData(w, h), o = out.data;
  const r = a / GRADI, co = Math.cos(r), si = Math.sin(r);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const dx = i + 0.5 - cx, dy = j + 0.5 - cy, sx = Math.floor(cx + dx * co - dy * si), sy = Math.floor(cy + dx * si + dy * co);
    if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue;
    const k = (sy * w + sx) * 4, q = (j * w + i) * 4;
    o[q] = s[k]; o[q + 1] = s[k + 1]; o[q + 2] = s[k + 2]; o[q + 3] = s[k + 3];
  }
  x.putImageData(out, 0, 0); return c;
}
function ombra(src) {                                  // d'ombra (il dash): la sagoma viola, gli occhi azzurri no
  const [c, x] = tela(src.width, src.height); x.drawImage(src, 0, 0);
  x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(52,38,104,0.88)'; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = 'rgba(138,107,255,0.25)'; x.fillRect(0, 0, c.width, Math.round(c.height * 0.55));
  return c;
}
export const ANGOLI = []; for (let a = -45; a <= 45; a += 5) ANGOLI.push(a);   // (fino a 45°: le salite e le discese della loma)
/* tutte le versioni: SPRITE_SELLA[posa][giro][angolo] = { vero, ombra } (vento: i capelli lunghi della velocità, senza ombra) */
export function cuociSella(pg, vento = false) {
  const out = {};
  for (const nome of Object.keys(POSE_SELLA)) {
    out[nome] = [0, 1].map((giro) => {
      const base = vitoInSella(nome, giro, pg, vento), per = {};
      for (const a of ANGOLI) { const r = ruotaTela(base, a, CX, CY - SELLA.perno); per[a] = { vero: r, ombra: vento ? null : ombra(r) }; }
      return per;
    });
  }
  return out;
}
/* Vito che vola via dalla moto (la caduta): a braccia e gambe larghe; il gioco lo fa girare */
export function vitoInVolo(pg) {
  return inTela(framePosa({ lean: 30, anca: 60, ginocchio: 30, anca2: -30, ginocchio2: 50, piede: 10, spalla: 150, gomito: 20, spalla2: 110, gomito2: 30 }, { personaggio: pg, luce: 'sole' }));
}
/* la moto da sola: parcheggiata (col cavalletto), o la GN caduta che striscia (la si gira disegnandola) */
export function motoSola(colore = '#d42a2a', cavalletto = true) {
  const [c, x] = tela(36, 26); disegnaMoto(x, 18, 24, { colore, cavalletto }); return contorno(c);
}

/* ── la camioneta di Migración: 64 × 32, guarda a destra, le ruote per terra alla riga 31 ──
   megafono: 0 abbassato, 1 alzato (parla). La barra delle luci la accende il gioco (barra: dove sta).
   vuota: senza i due funzionari (sono scesi: la scena del decollo) */
export const CAMIONETA = { w: 64, h: 32, terra: 31, barra: { x: 26, y: 4, w: 14 }, bocca: [53, 6], ruote: [12, 48] };
export function camioneta(megafono = 0, vuota = false) {
  const [c, x] = tela(64, 32);
  const B = ['#a8a6a0', '#cfcdc6', '#f2f0ea', '#ffffff'];
  // il cassone (dietro) e la cabina doppia, il montante del parabrezza inclinato, il cofano
  R(x, 1, 15, 19, 10, B[2]); R(x, 1, 15, 19, 1, B[3]); R(x, 2, 16, 17, 1, B[1]);
  R(x, 19, 7, 27, 18, B[2]); R(x, 20, 6, 25, 1, B[3]); R(x, 19, 7, 1, 18, B[1]);
  for (let k = 0; k < 9; k++) R(x, 45 + Math.floor(k * 0.6), 7 + k, 3, 1, B[2]);
  R(x, 46, 15, 15, 10, B[2]); R(x, 46, 15, 15, 1, B[3]);
  R(x, 58, 16, 3, 6, '#3a3e48'); for (let k = 17; k < 22; k += 2) R(x, 58, k, 3, 1, '#8a909c');   // la griglia
  R(x, 59, 16, 2, 2, '#fff6c8');                                                          // il faro
  R(x, 0, 23, 4, 3, '#4a4e58'); R(x, 55, 23, 7, 3, '#4a4e58'); R(x, 55, 23, 7, 1, '#8a909c');   // i paraurti
  // i finestrini (dietro, davanti), il parabrezza; le porte, lo specchietto
  R(x, 22, 8, 10, 7, '#2a3448'); R(x, 22, 8, 10, 2, '#6a8cb0'); R(x, 23, 10, 2, 1, '#9fc0dc');
  R(x, 33, 8, 11, 7, '#2a3448'); R(x, 33, 8, 11, 2, '#6a8cb0');
  for (let k = 0; k < 7; k++) R(x, 47 + Math.floor(k * 0.6), 8 + k, 2, 1, k < 2 ? '#9fd2e0' : '#2a3448');
  for (const px of [32, 44]) R(x, px, 15, 1, 9, B[0]);
  R(x, 45, 12, 2, 2, '#1b1426');
  // la fascia verde con MIGRACION (bianco), sopra i passaruota
  R(x, 1, 15, 59, 6, '#1e8a4a'); R(x, 1, 15, 59, 1, '#3cb06a'); R(x, 1, 20, 59, 1, '#136a36');
  scriviPiccolo(x, 'MIGRACION', 14, 16, '#ffffff');
  R(x, 1, 21, 59, 3, B[2]); R(x, 1, 23, 59, 1, B[1]); R(x, 4, 24, 52, 1, '#2a2a30');
  // i passaruota e le ruote
  for (const cx of CAMIONETA.ruote) {
    for (let dy = -5; dy <= 0; dy++) for (let dx = -6; dx <= 6; dx++) if (dx * dx + dy * dy <= 34) P(x, cx + dx, 26 + dy, '#1b1426');
    for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) {
      const d = Math.hypot(dx, dy); if (d > 5.4) continue;
      P(x, cx + dx, 26 + dy, d > 3.4 ? (dx + dy < -4 ? '#3a3a46' : '#16161c') : d > 2 ? (dx + dy < 0 ? '#e2e6ec' : '#9aa0aa') : '#5a606c');
    }
  }
  // la barra delle luci (spenta: la accende il gioco)
  R(x, 25, 5, 16, 1, '#2a2a30'); R(x, 26, 4, 7, 1, '#7a2a2a'); R(x, 33, 4, 7, 1, '#2a3a7a');
  // l'autista, dietro il parabrezza: il cappello, gli occhiali scuri, i baffi
  if (!vuota) { R(x, 46, 9, 3, 1, '#2a4a2a'); R(x, 46, 10, 2, 3, '#c88a68'); P(x, 47, 10, '#14141a'); P(x, 46, 11, '#1a1210'); }
  contorno(c);
  if (vuota) return c;
  // il passeggero sporto dal finestrino col megafono (su una tela sua, col suo contorno): la camicia verde oliva,
  // la gorra con la visiera, gli occhiali scuri, i baffoni; il megafono bianco col bordo rosso, puntato avanti
  const [u, y] = tela(64, 32), my = megafono ? -1 : 0;
  R(y, 34, 10, 7, 5, '#4a6a3a'); R(y, 34, 10, 7, 1, '#6a8a52'); R(y, 34, 14, 7, 1, '#3a5a2a');
  R(y, 35, 3, 6, 7, '#c88a68'); R(y, 35, 3, 2, 7, '#a86a4a');
  R(y, 34, 1, 7, 3, '#2a4a2a'); R(y, 35, 1, 5, 1, '#4a6a3a'); R(y, 40, 3, 3, 1, '#2a4a2a');
  R(y, 38, 5, 3, 1, '#14141a'); P(y, 37, 5, '#14141a');
  R(y, 37, 8, 5, 1, '#1a1210'); P(y, 41, 9, '#1a1210'); P(y, 37, 9, '#1a1210');
  linea(y, [40, 11], [45, 9 + my], '#4a6a3a'); P(y, 45, 9 + my, '#c88a68');
  for (let k = 0; k < 7; k++) { const h = 2 + Math.floor(k / 2) * 2; R(y, 46 + k, 9 + my - Math.floor(h / 2) + 1, 1, h, k >= 5 ? '#d8302a' : k === 0 ? '#5a5a62' : '#ecece4'); }
  P(y, 48, 8 + my, '#ffffff');
  contorno(u); x.drawImage(u, 0, 0);
  return c;
}

/* il micro font 3×5, solo le lettere che servono qui */
const LETTERE = { M: '101111111101101', I: '111010010010111', G: '011100101101011', R: '110101110101101', A: '010101111101101', C: '011100100100011', O: '010101101101010', N: '110101101101101' };
function scriviPiccolo(x, t, a, b, col) { [...t].forEach((ch, k) => { const g = LETTERE[ch]; if (g) for (let i = 0; i < 15; i++) if (g[i] === '1') P(x, a + k * 4 + (i % 3), b + Math.floor(i / 3), col); }); }

/* ── il cuidador del parqueadero: gilet arancione catarifrangente, la gorra, lo straccio rosso che sventola ──
   pose: 0 e 1 sventola (il braccio su, lo straccio da una parte e dall'altra), 2 fermo; guarda a destra, piedi a 30 */
const CUIDADOR = {
  colori: { capelli: '#2a4a8a', capelliLuce: '#4a6aaa', pelle: '#b87a58', pelleOmbra: '#965e44', barba: '#2a1a14', maglia: '#f07a1a', magliaOmbra: '#c45a10',
            pantalone: '#3a4a6a', pantaloneLuce: '#4a5a7a', pantaloneOmbra: '#2a3a5a' },
  rampe: { capelli: ['#16264a', '#1e3466', '#2a4a8a', '#4a6aaa'], pelle: ['#704030', '#965e44', '#b87a58', '#d89a78'], barba: ['#140c0a', '#1e1410', '#2a1a14', '#3a2a20'],
           maglia: ['#8a3a08', '#c45a10', '#f07a1a', '#ffa850'], pantalone: ['#1a2a4a', '#2a3a5a', '#3a4a6a', '#4a5a7a'] },
  testa: ['.hhhh..', 'hhhhhhH', '.bbssss', '.bbsses', '.bbssss', '..sssss', '..sss..'],
};
const POSE_CUIDADOR = [
  { lean: -2, y: 1, anca: 4, ginocchio: 6, anca2: -4, ginocchio2: 6, piede: 2, piede2: 2, spalla: 150, gomito: 20, spalla2: -6, gomito2: 18 },
  { lean: -2, y: 1, anca: 4, ginocchio: 6, anca2: -4, ginocchio2: 6, piede: 2, piede2: 2, spalla: 125, gomito: -10, spalla2: -6, gomito2: 18 },
  { lean: 1, y: 1, anca: 4, ginocchio: 6, anca2: -3, ginocchio2: 8, piede: 2, piede2: 4, spalla: 10, gomito: 30, spalla2: -6, gomito2: 18 },
];
export const SPRITE_CUIDADOR = POSE_CUIDADOR.map((posa, k) => {
  const c = inTela(framePosa(posa, { personaggio: CUIDADOR, luce: 'sole' })), x = c.getContext('2d');
  const sk = scheletro({ ...POSA_BASE, ...posa });
  // le strisce catarifrangenti sul gilet (due righe grigio chiaro sul busto)
  for (const u of [0.35, 0.7]) { const p = [sk.P[0] + sk.su[0] * 5.6 * u, sk.P[1] + sk.su[1] * 5.6 * u]; R(x, Math.round(p[0]) - 1, Math.round(p[1]), 3, 1, '#e8eef0'); }
  if (k < 2) {                                                                  // lo straccio rosso nella mano alzata
    const w = sk.b1.W, d = k ? 1 : -1;
    R(x, Math.round(w[0]) + (d > 0 ? 0 : -3), Math.round(w[1]) - 2, 3, 3, '#e02a2a'); P(x, Math.round(w[0]) + (d > 0 ? 3 : -4), Math.round(w[1]) - 1, '#b81a1a');
    P(x, Math.round(w[0]) + (d > 0 ? 1 : -2), Math.round(w[1]) - 2, '#ff6a5a');
  }
  return contorno(c);
});

/* ── le cose del parqueadero e della strada ── */
export function cono() {                                // il cono arancione con la fascia bianca: 7 × 8, base per terra (riga 9)
  const [c, x] = tela(9, 11);
  [1, 1, 3, 3, 3, 5, 5].forEach((w, k) => R(x, 4 - Math.floor(w / 2), 2 + k, w, 1, k === 3 || k === 4 ? '#f4f0ea' : k < 1 ? '#ff9a4a' : '#f06a14'));
  R(x, 1, 9, 7, 1, '#2a2a30');
  P(x, 3, 5, '#ffc89a'); return contorno(c);
}
export function rampa() {                               // la rampa di tavole sui mattoni: 24 × 9, sale verso destra
  const [c, x] = tela(26, 11);
  for (let i = 0; i < 22; i++) { const h = Math.round(i * 7 / 21); R(x, 1 + i, 9 - h, 1, 1, '#d8a058'); R(x, 1 + i, 10 - h, 1, 1, '#a8743a'); if (i % 7 === 3) P(x, 1 + i, 10 - h, '#7a5228'); }
  R(x, 19, 4, 4, 6, '#b5481f'); R(x, 19, 6, 4, 1, '#d8b098'); R(x, 19, 4, 4, 1, '#d95f2c');   // i mattoni sotto
  R(x, 1, 10, 22, 1, '#7a5228');
  return contorno(c);
}

/* ── la tractomula (verso la Mayorista): il rimorchio lungo col container, il trattore dal muso lungo all'americana
   (il cofano, la griglia cromata, lo scarico verticale cromato, la cuccetta), le strisce colorate dipinte sulla cabina
   come si usa in Colombia, tante ruote. 122 × 36, guarda a destra, le ruote per terra all'ultima riga ── */
export function tractomula(colore = '#c8282e', cassa = '#e8e6de') {
  const [c, x] = tela(122, 36), y0 = 35;
  const sc = tono(colore, 0.7), ch = tono(colore, 1.25), cs = tono(cassa, 0.82), cl = tono(cassa, 1.06);
  // il container: le nervature, la fascia, le porte dietro coi chiavistelli
  R(x, 1, 3, 82, 24, cassa); R(x, 1, 3, 82, 1, cl); R(x, 1, 25, 82, 2, cs);
  for (let k = 5; k < 82; k += 6) R(x, k, 4, 1, 21, cs);
  R(x, 1, 11, 82, 5, colore); R(x, 1, 11, 82, 1, ch); R(x, 1, 15, 82, 1, sc);
  R(x, 2, 5, 1, 19, '#8a8a86'); R(x, 6, 5, 1, 19, '#8a8a86'); R(x, 3, 13, 3, 1, '#5a5a62');
  // il telaio, le ruote del rimorchio (due assi), il cavalletto
  R(x, 1, 27, 84, 2, '#2a2a30'); R(x, 60, 29, 2, 4, '#3a3a40');
  // il trattore: la cuccetta e la cabina, il cofano lungo, la griglia, il paraurti, lo scarico
  R(x, 84, 6, 14, 22, colore); R(x, 84, 6, 14, 1, ch); R(x, 84, 6, 1, 22, sc);
  R(x, 98, 9, 9, 19, colore); R(x, 98, 9, 9, 1, ch);
  R(x, 99, 11, 7, 6, '#2a3448'); R(x, 100, 11, 5, 2, '#9fd2e0'); R(x, 100, 13, 1, 1, '#d8f0f8');   // il finestrino
  R(x, 107, 16, 12, 12, colore); R(x, 107, 16, 12, 1, ch); R(x, 107, 22, 12, 1, sc);              // il cofano
  R(x, 118, 15, 3, 13, '#c8ccd4'); for (let k = 16; k < 27; k += 2) R(x, 118, k, 3, 1, '#8a909c');  // la griglia cromata
  R(x, 119, 18, 2, 2, '#fff6c8');                                                                 // il faro
  R(x, 104, 28, 18, 2, '#d8dce4'); R(x, 104, 28, 18, 1, '#ffffff');                              // il paraurti cromato
  R(x, 96, 0, 2, 16, '#c8ccd4'); R(x, 96, 0, 1, 16, '#ffffff'); R(x, 95, 0, 4, 1, '#8a909c');       // lo scarico verticale
  R(x, 106, 9, 1, 7, '#1b1426'); R(x, 107, 10, 2, 3, '#c8ccd4');                                  // lo specchietto
  // le strisce dipinte sulla cuccetta e sulla porta (gialla, verde, rossa)
  for (const [yy, cc] of [[19, '#f2c200'], [21, '#3aa85a'], [23, '#2f7bd6']]) { R(x, 85, yy, 22, 1, cc); }
  R(x, 87, 9, 8, 7, '#2a3448'); R(x, 88, 10, 6, 2, '#6a8cb0');                                    // il finestrino della cuccetta
  // le ruote: due assi dietro al rimorchio, due sotto la ralla, una davanti
  const ruota = (cx) => {
    for (let dy = -5; dy <= 0; dy++) for (let dx = -6; dx <= 6; dx++) if (dx * dx + dy * dy <= 34) P(x, cx + dx, y0 - 5 + dy, '#1b1426');
    for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) {
      const d = Math.hypot(dx, dy); if (d > 5.4) continue;
      P(x, cx + dx, y0 - 5 + dy, d > 3.4 ? (dx + dy < -4 ? '#3a3a46' : '#16161c') : d > 2 ? (dx + dy < 0 ? '#e2e6ec' : '#9aa0aa') : '#5a606c');
    }
  };
  for (const cx of [12, 24, 86, 97, 113]) ruota(cx);
  return contorno(c);
}
export const ALTO_TRACTOMULA = 34;

/* ── le macchine viste di fronte (il traffico che attraversa l'incrocio col rosso, dall'alto verso di noi): il tetto,
   il parabrezza col riflesso, i fari, la griglia, il paraurti, le gomme sotto. 22 × 17; la moto 9 × 18 ── */
export function frontale(colore = '#f0c020', specie = 'carro') {
  if (specie === 'moto') {
    const [c, x] = tela(11, 20);
    R(x, 3, 1, 5, 5, colore); R(x, 4, 3, 3, 2, '#9fd2e0');                  // il casco
    R(x, 2, 6, 7, 6, '#2e3a5a'); R(x, 1, 8, 2, 2, '#c98a68'); R(x, 8, 8, 2, 2, '#c98a68');   // il giubbotto, le mani sul manubrio
    R(x, 1, 8, 9, 1, '#3e4452'); R(x, 4, 10, 3, 2, '#fff6c8');               // il manubrio, il faro
    R(x, 4, 12, 3, 7, '#15161c'); R(x, 4, 12, 3, 1, '#3a3a46');              // la ruota davanti
    return contorno(c);
  }
  const [c, x] = tela(24, 18), sc = tono(colore, 0.72), ch = tono(colore, 1.2);
  R(x, 5, 1, 14, 3, colore); R(x, 5, 1, 14, 1, ch);                            // il tetto
  R(x, 4, 4, 16, 5, '#2a3448'); R(x, 5, 4, 14, 2, '#6a8cb0'); R(x, 6, 4, 4, 1, '#d8f0f8');   // il parabrezza
  if (specie === 'taxi') { R(x, 9, 0, 6, 1, '#2a2e38'); }
  R(x, 2, 9, 20, 5, colore); R(x, 2, 9, 20, 1, ch); R(x, 2, 13, 20, 1, sc);   // il cofano, la mascherina
  R(x, 3, 10, 4, 2, '#fff6c8'); R(x, 17, 10, 4, 2, '#fff6c8');                // i fari
  R(x, 8, 10, 8, 3, '#2a2e38'); for (let k = 9; k < 16; k += 2) R(x, k, 11, 1, 1, '#8a909c');   // la griglia
  R(x, 1, 14, 22, 2, '#3a3e48'); R(x, 1, 14, 22, 1, '#6a6e78');               // il paraurti
  R(x, 2, 15, 4, 3, '#15161c'); R(x, 18, 15, 4, 3, '#15161c');                // le gomme
  R(x, 1, 6, 2, 2, sc); R(x, 21, 6, 2, 2, sc);                                // gli specchietti
  return contorno(c);
}

/* ── i lavori del Metroplús: la rampa di terra (un cumulo battuto con le tavole sopra, sale verso destra: 44 × 15, base
   all'ultima riga) e la barriera di plastica a strisce bianche e arancioni (25 × 13) ── */
export function rampaTerra() {
  const [c, x] = tela(46, 16);
  for (let i = 0; i < 42; i++) {
    const h = Math.round(Math.min(1, i / 38) * 12), y0 = 14 - h;
    R(x, 2 + i, y0, 1, h + 1, i % 5 === 0 ? '#8a4e22' : '#a8642e'); R(x, 2 + i, y0, 1, 1, '#c88a4a');
    if (i > 2 && i % 7 === 3) P(x, 2 + i, y0 + 3, '#6a3a18');
  }
  for (let i = 8; i < 40; i++) { const h = Math.round(Math.min(1, i / 38) * 12); P(x, 2 + i, 14 - h - 1, '#d8a058'); }   // le tavole sopra
  R(x, 40, 2, 4, 13, '#8a4e22'); R(x, 40, 2, 4, 1, '#c88a4a');                                                          // il fronte ripido
  R(x, 0, 14, 46, 2, '#6a3a18');
  return contorno(c);
}
export function barrera() {
  const [c, x] = tela(25, 13);
  R(x, 1, 1, 23, 10, '#f4f0ea'); for (let k = 0; k < 23; k += 6) R(x, 1 + k, 1, 3, 10, '#f06a14');
  R(x, 1, 1, 23, 1, '#ffffff'); R(x, 1, 9, 23, 2, '#b8b0a0');
  R(x, 3, 11, 3, 2, '#3a3a40'); R(x, 19, 11, 3, 2, '#3a3a40');                                                          // i piedi
  return contorno(c);
}
