/* ════════════════════════════════════════════════════════════════
   MURI DIPINTI: le masse piene del livello dipinte come le Ande e le nuvole.
   Ogni pixel ha un'altezza (mattoni in rilievo, malta incassata, intonaco sopra, la lastra di cemento
   in cima); la luce viene dalla pendenza, col sole in alto a sinistra, a 5 toni puliti per materiale
   (ombre fredde e viola, luci calde). Poi le cose che fanno un muro vero di Medellín:
     - mattoni a vista con gli spigoli sbrecciati, qualcuno rotto;
     - toppe d'intonaco (grigio o dipinto coi colori del barrio) che si staccano, con le crepe;
     - la lastra di cemento in cima, vista un po' dall'alto, sbrecciata, con l'ombra sotto il bordo;
     - colature d'acqua sotto la lastra, muschio nei giunti umidi;
     - edera che pende dai bordi, erbacce sui piani dove si cammina;
     - graffiti: lettere a bolla con contorno, luce, sgocciolature e alone di spray; la vernice prende
       il rilievo del muro sotto.
   Tutto deterministico (stesso livello = stessi pixel), fatto una volta quando si carica il livello.
════════════════════════════════════════════════════════════════ */
import { T } from '../motore/mondo.js';
import { tx } from '../motore/lingua.js';

const SOLE = [-0.55, -0.6, 0.58];
const RIFLESSO = [70, 120, 210];                      // il cielo che si specchia nelle ombre
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rampa = (...c) => c.map(hex);
const R = {                                             // 5 toni, dall'ombra alla luce
  mattoneA: rampa('#3e1f33', '#6b2e35', '#9b4436', '#c2643f', '#e08b55'),
  mattoneB: rampa('#361a2e', '#5c2731', '#863a33', '#a8513b', '#c8704a'),
  mattoneC: rampa('#47263a', '#7a3d3e', '#a95a45', '#cf7c54', '#eba46c'),
  malta:    rampa('#2e2433', '#4d4048', '#6f6260', '#93857a', '#b5a796'),
  cemento:  rampa('#33323f', '#585a66', '#80838a', '#a9aaa8', '#d3d2c8'),
  intonaco: rampa('#3d3c4a', '#62636f', '#8a8c94', '#b1b2b2', '#d6d5cc'),
  azzurro:  rampa('#2b3560', '#3f5487', '#5b7cb0', '#82a6d2', '#b0cdea'),
  menta:    rampa('#20414a', '#2f6461', '#478a7c', '#6caf98', '#9fd2b8'),
  pesca:    rampa('#4e2b3a', '#7a4448', '#a8665a', '#d08e74', '#eebb98'),
  giallo:   rampa('#4e3a2a', '#7c5c30', '#ab873e', '#d2b052', '#ecd47a'),
  rosa:     rampa('#4a2440', '#743a5e', '#a15a80', '#c882a4', '#e8b0c8'),
  muschio:  rampa('#1c2e26', '#2b4530', '#3f6238', '#5c8240', '#86a852'),
  edera:    rampa('#142620', '#22402a', '#335e34', '#4d8040', '#78a84e'),
};
const INTONACI = ['intonaco', 'intonaco', 'azzurro', 'menta', 'pesca', 'giallo', 'rosa'];
const MATTONI = ['mattoneA', 'mattoneA', 'mattoneA', 'mattoneA', 'mattoneB', 'mattoneB', 'mattoneB', 'mattoneC'];

/* rumore deterministico */
function h2(x, y, s) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function rumore(x, y, s) {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = h2(x0, y0, s), b = h2(x0 + 1, y0, s), c = h2(x0, y0 + 1, s), d = h2(x0 + 1, y0 + 1, s);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
function fbm(x, y, s, ottave = 3) {
  let t = 0, a = 1, f = 1, n = 0;
  for (let i = 0; i < ottave; i++) { t += rumore(x * f, y * f, s + i * 13) * a; n += a; a *= 0.5; f *= 2.03; }
  return t / n;
}
const misto = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/* materiali */
const MATTONE = 0, MALTA = 1, INTONACO = 2, LASTRA = 3, BORDO = 4;
// la lastra in cima: righe 0-2 il piano visto dall'alto, 3 il bordo davanti, 4-6 l'ombra sotto il bordo

/* ── il muro ──────────────────────────────────────────────────────────
   ctx: la tela del livello; graffiti: [{ x, y, testo, colori: [riempimento, sfumatura, contorno esterno], scala }].
   Restituisce decora(ctx): da chiamare dopo il contorno scuro, per le cose che spuntano nell'aria
   (erbacce e foglie d'edera sopra i bordi), che così non prendono il contorno. */
export function dipingiMuri(ctx, m, { seme = 7, graffiti = [] } = {}) {
  const W = m.larghezza, H = m.altezza, N = W * H;
  const pieno = new Uint8Array(N);
  // i muri finti si dipingono come quelli veri (così i mattoni continuano): poi tile.js li sposta su una tela a parte
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const cx = Math.floor(x / T), cy = Math.floor(y / T); pieno[y * W + x] = (m.tipo(cx, cy) === 1 && !(m.eProprio && m.eProprio(cx, cy))) || (m.eFinto && m.eFinto(cx, cy) && !m.fintiDipinti) ? 1 : 0; }
  // fuori dal livello ai lati il muro continua; sopra c'è il cielo, sotto la terra
  const P = (x, y) => (y < 0 ? 0 : y >= H ? 1 : pieno[y * W + Math.max(0, Math.min(W - 1, x))]);

  // quanto si è sotto la superficie in alto (la lastra) e sopra quella in basso (il soffitto delle sporgenze)
  const dSu = new Int16Array(N).fill(-1), dGiu = new Int16Array(N).fill(-1);
  for (let x = 0; x < W; x++) {
    let d = -1;
    for (let y = 0; y < H; y++) { d = !pieno[y * W + x] ? -1 : P(x, y - 1) ? d + 1 : 0; dSu[y * W + x] = d; }
    d = -1;
    for (let y = H - 1; y >= 0; y--) { d = !pieno[y * W + x] ? -1 : P(x, y + 1) ? d + 1 : 0; dGiu[y * W + x] = d; }
  }

  // ── materiali, altezze e colori di base
  const mat = new Uint8Array(N), alto = new Float32Array(N), rampaDi = new Array(N), spinta = new Float32Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (!pieno[i]) continue;
    const ds = dSu[i];
    if (ds >= 0 && ds < 3) {
      // piano della lastra, visto un po' dall'alto: le sbrecciature sul bordo davanti
      mat[i] = LASTRA; rampaDi[i] = 'cemento'; alto[i] = 3 + fbm(x * 0.3, y * 0.3, seme + 3) * 0.1;
      if (ds === 2 && h2(x, y, seme + 4) < 0.08) { mat[i] = BORDO; spinta[i] -= 0.25; }
      continue;
    }
    if (ds === 3) { mat[i] = BORDO; rampaDi[i] = 'cemento'; alto[i] = 2.8; continue; }
    // sotto la lastra: grandi zone d'intonaco (un colore per zona) coi buchi dove è caduto, o mattoni a vista
    const zona = fbm(x * 0.012, y * 0.02, seme + 11, 2), buco = fbm(x * 0.09, y * 0.13, seme + 12) + (h2(x, y, seme + 15) - 0.5) * 0.06;
    if (zona > 0.56 && buco < 0.62) {
      mat[i] = INTONACO;
      rampaDi[i] = INTONACI[Math.floor(h2(Math.floor(x / 120), Math.floor(y / 90), seme + 13) * INTONACI.length)];
      alto[i] = 1.8 + (fbm(x * 0.25, y * 0.25, seme + 14) - 0.5) * 0.15;
      if (buco > 0.58) { alto[i] -= 0.4; spinta[i] -= 0.05; }                 // il bordo che si sta staccando
      continue;
    }
    // mattoni 8×4 (7×3 più la malta), file sfalsate; coordinate globali così continuano da un tile all'altro
    const fila = Math.floor(y / 4), sfasa = (fila % 2) * 4, lx = (x + sfasa) % 8, ly = y % 4;
    const id = Math.floor((x + sfasa) / 8) * 7919 + fila * 104729;
    const angolo = (lx === 0 || lx === 6) && (ly === 0 || ly === 2) && h2(x, y, seme + 5) < 0.3;   // spigoli sbrecciati
    if (lx === 7 || ly === 3 || angolo) { mat[i] = MALTA; rampaDi[i] = 'malta'; alto[i] = 0.55; spinta[i] -= 0.06; continue; }
    mat[i] = MATTONE;
    rampaDi[i] = MATTONI[Math.floor(h2(id, 1, seme) * MATTONI.length)];
    const rotto = h2(id, 2, seme) < 0.04;
    alto[i] = (rotto ? 0.7 : 1) + (h2(id, 3, seme) - 0.5) * 0.12 + (rumore(x * 0.7, y * 0.7, seme + 7) - 0.5) * 0.05;
    if (rotto) spinta[i] -= 0.12;
  }

  // ── luce dalla pendenza
  const luce = new Float32Array(N), tono = new Uint8Array(N);
  const A = (x, y) => (P(x, y) ? alto[Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x))] : 0);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (!pieno[i]) continue;
    let nx, ny, nz;
    if (mat[i] === LASTRA) { nx = 0; ny = -0.72; nz = 0.69; }                  // il piano della lastra guarda in su
    else {
      const hx = (A(x + 1, y) - A(x - 1, y)) * 0.6, hy = (A(x, y + 1) - A(x, y - 1)) * 0.6, l = Math.hypot(hx, hy, 1);
      nx = -hx / l; ny = -hy / l; nz = 1 / l;
    }
    const d = Math.max(0, nx * SOLE[0] + ny * SOLE[1] + nz * SOLE[2]);
    let t = 0.1 + d * 0.82 + spinta[i];
    const ds = dSu[i];
    if (ds === 4) t -= 0.42; else if (ds === 5) t -= 0.2; else if (ds === 6) t -= 0.08;    // ombra sotto il bordo della lastra
    if (dGiu[i] >= 0 && dGiu[i] < 3) t -= 0.12 * (3 - dGiu[i]);                          // sotto le sporgenze, il rimbalzo scuro
    luce[i] = d;
    tono[i] = Math.max(0, Math.min(4, Math.round(t * 4)));
  }

  // ── colori, poi muschio e colature
  const col = new Array(N);
  for (let i = 0; i < N; i++) if (pieno[i]) {
    let c = R[rampaDi[i]][tono[i]];
    if (tono[i] <= 1) c = misto(c, RIFLESSO, 0.1);
    col[i] = c;
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (!pieno[i]) continue;
    const ds = dSu[i];
    // muschio: nei giunti umidi sotto la lastra e qua e là sui mattoni bassi; sulla lastra vicino ai bordi
    const umido = fbm(x * 0.08, y * 0.12, seme + 21);
    if ((mat[i] === MALTA && ds > 3 && ds < 10 && umido > 0.68) || (mat[i] === MATTONE && ds > 4 && ds < 8 && umido > 0.78 && h2(x, y, seme + 22) < 0.3)
        || (mat[i] === LASTRA && umido > 0.78 && h2(x, y, seme + 23) < 0.4))
      col[i] = R.muschio[Math.max(0, Math.min(4, tono[i] + (mat[i] === LASTRA ? 0 : 1)))];
  }
  // colature: dove l'acqua scende dalla lastra, strisce scure che sbiadiscono verso il basso
  for (let x = 0; x < W; x++) {
    if (h2(x, 0, seme + 31) > 0.16) continue;
    const lungo = 5 + h2(x, 1, seme + 31) * 22, forza = 0.25 + h2(x, 2, seme + 31) * 0.25;
    for (let y = 0; y < H; y++) {
      const i = y * W + x;
      if (!pieno[i] || dSu[i] < 4 || dSu[i] > 4 + lungo) continue;
      const k = forza * (1 - (dSu[i] - 4) / lungo);
      col[i] = misto(col[i], [34, 40, 44], k);
    }
  }

  // ── crepe nell'intonaco (e qualcuna nella lastra): una linea scura che scende storta, col labbro in luce sopra
  const segna = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H && pieno[y * W + x]) col[y * W + x] = c; };
  let r = (seme * 9301 + 49297) % 233280;
  const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  for (let k = 0; k < N / 900; k++) {
    let x = Math.floor(rnd() * W), y = Math.floor(rnd() * H);
    const i = y * W + x;
    if (!pieno[i] || mat[i] !== INTONACO) continue;
    let dx = rnd() < 0.5 ? -1 : 1;
    for (let p = 0, n = 5 + rnd() * 12; p < n; p++) {
      const j = y * W + x;
      if (!pieno[j] || (mat[j] !== INTONACO && mat[j] !== MATTONE)) break;
      segna(x, y, R[rampaDi[j]][0]);
      if (x - 1 >= 0 && pieno[j - 1] && mat[j - 1] === INTONACO && rnd() < 0.6) segna(x - 1, y, R[rampaDi[j - 1]][Math.min(4, tono[j - 1] + 1)]);
      y += 1; if (rnd() < 0.45) x += dx; if (rnd() < 0.15) dx = -dx;
      if (rnd() < 0.1) {                                  // un rametto della crepa
        let bx = x, by = y;
        for (let q = 0; q < 3; q++) { bx -= dx; by += rnd() < 0.5 ? 1 : 0; if (by < H && bx >= 0 && bx < W && mat[by * W + bx] === INTONACO) segna(bx, by, R[rampaDi[by * W + bx]][1]); }
      }
    }
  }

  // ── graffiti
  for (const g of graffiti) disegnaGraffito(g, { W, H, pieno, luce, col });

  // ── edera che pende dai bordi alti (sulla faccia del muro)
  const aria = [];                                        // pixel da mettere dopo il contorno: [x, y, colore]
  const foglia = (x, y, chiaro) => {
    // 3 pixel: luce in alto a sinistra, ombra in basso a destra
    const c = chiaro ? 1 : 0;
    const pezzi = [[0, 0, 3 + c], [1, 0, 2 + c], [0, 1, 2], [1, 1, 1]];
    for (const [ox, oy, t] of pezzi) {
      const xx = x + ox, yy = y + oy;
      if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
      if (pieno[yy * W + xx]) col[yy * W + xx] = R.edera[Math.min(4, t)];
      else aria.push([xx, yy, R.edera[Math.min(4, t)]]);
    }
  };
  for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (dSu[i] !== 0 || h2(x, y, seme + 41) > 0.012) continue;
    if (P(x, y + 4) === 0) continue;                        // solo dove sotto c'è un po' di muro
    const fusti = 2 + Math.floor(h2(x, y, seme + 42) * 4);
    for (let f = 0; f < fusti; f++) {
      let fx = x + Math.floor((h2(x + f, y, seme + 43) - 0.3) * 12), fy = y + 2;
      const lungo = 6 + h2(x + f, y, seme + 44) * 26;
      for (let p = 0; p < lungo; p++) {
        if (!P(fx, fy)) break;
        segna(fx, fy, R.edera[1]);
        if (p % 2 === 0) foglia(fx + (p % 4 === 0 ? -2 : 1), fy, h2(fx, fy, seme + 45) < 0.5);
        fy += 1; if (h2(fx, fy, seme + 46) < 0.3) fx += h2(fx, fy, seme + 47) < 0.5 ? -1 : 1;
      }
    }
    // la pianta che scavalca il bordo: foglie anche sopra la lastra
    for (let k = 0; k < 4; k++) foglia(x - 4 + Math.floor(h2(x, k, seme + 48) * 12), y - 2 + Math.floor(h2(x, k, seme + 49) * 3), k % 2 === 0);
  }

  // ── erbacce sui piani dove si cammina: ciuffi di 1-3 fili, di più vicino ai muri e negli angoli
  for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (dSu[i] !== 0) continue;
    const angolo = P(x - 2, y - 1) || P(x + 2, y - 1);
    if (h2(x, y, seme + 51) > (angolo ? 0.2 : 0.035)) continue;
    const fili = 1 + Math.floor(h2(x, y, seme + 52) * 3);
    for (let f = 0; f < fili; f++) {
      const fx = x + f - 1, alto = 1 + Math.floor(h2(fx, y, seme + 53) * 3), piega = h2(fx, y, seme + 54) < 0.5 ? -1 : 1;
      for (let a = 1; a <= alto; a++) {
        const xx = fx + (a === alto && alto > 1 ? piega : 0), yy = y - a;
        if (xx < 0 || xx >= W || yy < 0 || P(xx, yy)) continue;
        aria.push([xx, yy, R.muschio[a === alto ? 4 : 3]]);
      }
    }
  }

  // ── scrive i pixel
  const img = ctx.getImageData(0, 0, W, H), d = img.data;
  for (let i = 0; i < N; i++) if (pieno[i]) { const c = col[i]; d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255; }
  ctx.putImageData(img, 0, 0);
  return (c2) => { for (const [x, y, c] of aria) { c2.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; c2.fillRect(x, y, 1, 1); } };
}

/* ── GRAFFITI ─────────────────────────────────────────────────────────
   Lettere a bolla (throw-up): ogni lettera scritta in grassetto dal browser, un po' girata e su e giù come
   a mano, poi gonfiata e arrotondata; contorno scuro, secondo contorno colorato, luce in alto a sinistra,
   sgocciolature e un alone di spray. La vernice prende la luce del muro sotto (il rilievo si vede attraverso).
   scala = altezza delle lettere in px / 5 (2 → 10 px, 3 → 15 px). */
const FONT_GRAFFITI = '900 {px}px "Arial Black", "Helvetica Neue", Arial, sans-serif';
function mascheraLettere(testo, altezza, seme) {
  const c = document.createElement('canvas'), pad = 6;
  const x = c.getContext('2d'), px = Math.round(altezza * 1.32);
  x.font = FONT_GRAFFITI.replace('{px}', px);
  const larghe = [...testo].map((ch) => x.measureText(ch).width);
  c.width = Math.ceil(larghe.reduce((a, b) => a + b, 0) * 0.92) + pad * 2; c.height = altezza + pad * 2 + 4;
  x.font = FONT_GRAFFITI.replace('{px}', px); x.textBaseline = 'alphabetic'; x.fillStyle = '#fff';
  let cx = pad;
  [...testo].forEach((ch, k) => {
    x.save();
    x.translate(cx + larghe[k] / 2, pad + altezza + 1 + Math.round((h2(k, 0, seme) - 0.5) * altezza * 0.18));
    x.rotate((h2(k, 1, seme) - 0.5) * 0.28);
    x.fillText(ch, -larghe[k] / 2, 0);
    x.restore();
    cx += larghe[k] * 0.92;                                // le lettere si toccano, come nei throw-up
  });
  const d = x.getImageData(0, 0, c.width, c.height).data, m = new Uint8Array(c.width * c.height);
  for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 110 ? 1 : 0;
  // gonfia di 1 px e arrotonda gli spigoli: lettere a bolla
  const w = c.width, h = c.height, g = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x2 = 0; x2 < w; x2++) {
    let n = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const xx = x2 + a, yy = y + b; if (xx >= 0 && yy >= 0 && xx < w && yy < h && m[yy * w + xx]) n++; }
    g[y * w + x2] = m[y * w + x2] || n >= 4 ? 1 : 0;
  }
  return { w, h, m: g, pad };
}
function disegnaGraffito(g, { W, H, pieno, luce, col }) {
  const [cFill, cFill2, cFuori] = (g.colori || ['#ff4fa3', '#ffd23f', '#2ec4ff']).map(hex);
  const SCURO = [26, 18, 34];
  const { w: gw, h: gh, m: mask, pad } = mascheraLettere(tx(g.testo).toUpperCase(), (g.scala || 3) * 5, g.x + g.y);   // (i graffiti del tutorial: nelle due lingue)
  const dentro = (x, y) => x >= 0 && y >= 0 && x < gw && y < gh && mask[y * gw + x] === 1;
  const vicino = (x, y, r) => { for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (Math.abs(a) + Math.abs(b) <= r && dentro(x + a, y + b)) return true; return false; };
  const metti = (x, y, c, alfa = 1) => {
    const X = g.x + x - pad, Y = g.y + y - pad;
    if (X < 0 || Y < 0 || X >= W || Y >= H || !pieno[Y * W + X]) return;
    const i = Y * W + X, k = 0.72 + luce[i] * 0.45;                            // la vernice prende il rilievo del muro
    const pv = [Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k)];
    col[i] = alfa >= 1 ? pv : misto(col[i], pv, alfa);
  };
  // alone di spray, contorno colorato, contorno scuro
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
    if (dentro(x, y)) continue;
    if (vicino(x, y, 1)) metti(x, y, SCURO);
    else if (vicino(x, y, 2)) metti(x, y, cFuori);
    else if (vicino(x, y, 3) && h2(x, y, g.x) < 0.25) metti(x, y, cFuori, 0.4);
  }
  // riempimento: colore pieno sopra, il secondo colore che entra dal basso con un'onda; luce e ombra sui bordi
  const lettereAlte = (g.scala || 3) * 5;
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
    if (!dentro(x, y)) continue;
    const onda = pad + lettereAlte * 0.55 + Math.sin(x * 0.45 + g.x) * 1.5;
    let c = y > onda ? cFill2 : cFill;
    if (!dentro(x - 1, y) || !dentro(x, y - 1)) c = misto(c, [255, 255, 255], 0.5);       // luce in alto a sinistra
    else if (!dentro(x + 1, y) || !dentro(x, y + 1)) c = misto(c, SCURO, 0.3);
    if (dentro(x, y) && !dentro(x - 2, y - 2) && dentro(x + 1, y + 1) && h2(x, y, g.y) < 0.5) c = misto(c, [255, 255, 255], 0.75);   // il lucido
    metti(x, y, c);
  }
  // sgocciolature: dal fondo di qualche lettera la vernice cola giù
  for (let x = 0; x < gw; x++) {
    let fondo = -1;
    for (let y = gh - 1; y >= 0; y--) if (dentro(x, y)) { fondo = y; break; }
    if (fondo < 0 || h2(x, fondo, g.x + 7) > 0.1) continue;
    const lungo = 2 + Math.floor(h2(x, fondo, g.x + 8) * 5);
    for (let k = 1; k <= lungo; k++) metti(x, fondo + 2 + k, k === lungo ? misto(cFill2, SCURO, 0.2) : cFill2);
  }
}
