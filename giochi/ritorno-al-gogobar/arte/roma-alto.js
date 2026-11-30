/* ════════════════════════════════════════════════════════════════
   ROMA DALL'ALTO, ALL'ALBA (l'ultima inquadratura della scena del decollo): dal finestrino, guardando a nord mentre
   l'aereo scende verso Fiumicino. Da sinistra a destra: il Mediterraneo che riflette il cielo rosa, la costa con la
   spiaggia e la schiuma, la pineta di Castel Fusano e i campi, poi Roma: i tetti di coppi, il Tevere che si snoda
   d'oro fino al mare, le cupole (San Pietro col colonnato, e le altre del centro), il Colosseo, i pini a ombrello,
   i colli lontani all'orizzonte. Il sole sorge a destra (a est): la luce viene da lì, le ombre a sinistra.
   Una tela sola in finta prospettiva (le cose più lontane più piccole e più velate di rosa), che la camera scorre.
     cuociRoma() → { tela (W × H: la riga 0 è l'orizzonte), W, H, sanPietro: x, colosseo: x }
   I colori dalle note di riferimento: il travertino #e8e2d4, i pini #2f4a2a, i coppi rosso mattone.
════════════════════════════════════════════════════════════════ */
import { tela, hex, mix, h2, BAYER, stringi } from './alba.js';

export function cuociRoma() {
  const W = 820, H = 124, [c, x] = tela(W, H), img = x.createImageData(W, H), d = img.data;
  const zDi = (y) => 1 - Math.pow(y / H, 1 / 1.35);                 // la profondità di una riga (1 l'orizzonte, 0 sotto di noi)
  const yDi = (z) => H * Math.pow(1 - z, 1.35);                      // e la riga di una profondità
  const scala = (z) => 0.28 + 0.72 * (1 - z);                         // quanto è grande una cosa a quella profondità
  const costa = (z) => 200 + 46 * z + 7 * Math.sin(z * 11);
  const fiume = (px) => 0.4 + 0.15 * Math.sin(px * 0.017 + 1.2) + 0.06 * Math.sin(px * 0.049) - Math.max(0, 300 - px) * 0.0006;   // il Tevere: la sua profondità a ogni colonna
  const VELO = hex('#e8b0b0'), MARE = [hex('#28346a'), hex('#5a5a90'), hex('#c88aa0'), hex('#f2b8a0')];
  const CAMPI = ['#5e6e42', '#7e8248', '#9a8450', '#566640', '#6e7a46', '#8a7a4c'].map(hex), PINETA = hex('#2a4026');
  const COPPI = ['#b85a38', '#cc6c42', '#a85034', '#d8805a', '#c4704c'].map(hex), STRADA = hex('#7a5a54'), TRAV = hex('#e2d6c2');
  const PARCHI = [[528, 0.42, 26, 0.07], [662, 0.66, 34, 0.06], [600, 0.3, 14, 0.04], [790, 0.5, 22, 0.05]];   // Villa Pamphili, Villa Borghese, il Gianicolo, il Celio
  const nelParco = (px, z) => PARCHI.some(([qx, qz, rx, rz]) => ((px - qx) / rx) ** 2 + ((z - qz) / rz) ** 2 < 0.85 + 0.3 * Math.sin(px * 0.3 + z * 40) * Math.sin(px * 0.11 - z * 23));
  const metti = (i, j, col) => { if (i < 0 || j < 0 || i >= W || j >= H) return; const k = (j * W + i) * 4; d[k] = col[0]; d[k + 1] = col[1]; d[k + 2] = col[2]; d[k + 3] = 255; };
  // 1 · il suolo, riga per riga: mare, spiaggia, campi e pineta, città
  for (let j = 0; j < H; j++) {
    const z = zDi(j + 0.5), s = scala(z), velo = Math.pow(z, 1.6) * 0.72, cst = costa(z);
    for (let i = 0; i < W; i++) {
      let col;
      if (i < cst) {                                                   // il mare: riflette il cielo, più rosa verso l'orizzonte
        const u = stringi(1 - j / H * 1.15, 0, 1), q = u * 3, a = Math.floor(q), f = q - a;
        col = mix(MARE[Math.min(3, a)], MARE[Math.min(3, a + 1)], Math.round(f * 3 + BAYER[j & 3][i & 3] / 16 - 0.5) / 3);
        if (h2(Math.floor(i / (3 + s * 6)), j) < 0.05 + 0.03 * (1 - z)) col = mix(col, hex('#fff0e0'), 0.5);      // le creste delle onde
        if (cst - i < 2 + s * 5 && h2(i, j) < 0.6) col = hex('#f4ece4');                                         // la schiuma sulla riva
      } else if (i < cst + 2 + s * 4) col = hex(h2(i, j) < 0.5 ? '#e8cfa8' : '#d8bc94');                          // la spiaggia
      else if (i < 420 + 30 * Math.sin(z * 7)) {                      // la pianura: i campi a toppe, la pineta lungo la costa
        const cw = 10 + s * 22, ch = 0.045, k = h2(Math.floor((i + z * 37) / cw), Math.floor(z / ch));
        col = CAMPI[Math.floor(k * CAMPI.length)];
        if (i < cst + 50 + 30 * Math.sin(z * 5)) col = mix(PINETA, CAMPI[0], h2(i >> 1, j) < 0.3 ? 0.4 : 0);
        if (Math.abs(((i + z * 37) % cw)) < 1) col = mix(col, hex('#3e4a30'), 0.5);                              // le siepi tra i campi
      } else {                                                         // la città: isolati di coppi, le strade, i cortili
        const bh = 0.034, bj = Math.floor(z / bh), fz = (z / bh) % 1, sh = h2(bj, 3) * 40, bw = 6 + s * 12;
        const bi = Math.floor((i + sh) / bw), fx = ((i + sh) % bw) / bw, k = h2(bi, bj);
        col = COPPI[Math.floor(k * COPPI.length)];
        if (fx < 0.14 || fz > 0.84 || h2(bi, bj + 77) < 0.06) col = STRADA;                                       // la strada tra gli isolati
        else if (fx > 0.8) col = mix(col, hex('#ffd0a0'), 0.35);                                                  // il bordo preso dal sole (da destra)
        else if (fx < 0.3) col = mix(col, hex('#4a2626'), 0.4);                                                   // e quello in ombra
        else if (k > 0.55 && fx > 0.45 && fx < 0.68 && fz > 0.3 && fz < 0.62) col = h2(bi, bj + 5) < 0.5 ? hex('#4a3a34') : hex('#2f4a2a');   // il cortile (a volte un albero)
        if (h2(bi * 3 + 1, bj) < 0.07 && col !== STRADA) col = mix(TRAV, col, 0.25);                              // un palazzo di travertino
        if (nelParco(i, z)) col = h2(i >> 1, j) < 0.5 ? hex('#3e5a34') : hex('#4a6a3a');                           // un parco
      }
      metti(i, j, mix(col, VELO, velo));
    }
  }
  // 2 · il Tevere: un nastro d'oro (riflette l'alba), gli argini scuri coi platani, dalla città al mare
  for (let i = Math.floor(costa(0.35)) - 2; i < W; i++) {
    const z = fiume(i), y = yDi(z), s = scala(z), w = Math.max(2, Math.round(1.5 + s * 4));
    for (let k = -2; k <= w + 1; k++) {
      const col = k < -1 || k > w ? hex('#4a5a38') : k < 0 || k === w ? hex('#2e4228') : (k === 0 || (k === 1 && h2(i, 6) < 0.3) ? hex('#fff2cc') : k >= w - 1 ? hex('#e8b070') : hex('#ffd49a'));
      metti(i, Math.round(y) + k, mix(col, VELO, Math.pow(z, 1.6) * 0.5));
    }
  }
  // 3 · le cose in piedi, dalle più lontane: i pini a ombrello, le cupole, il Colosseo
  const cose = [];
  for (let n = 0; n < 2400; n++) {                                     // i pini: tanti nella pineta e sparsi per la città (le ville)
    const px = h2(n, 91) * W, z = 0.05 + h2(n, 92) * 0.85, villa = nelParco(px, z);
    if (px < costa(z) + 3) continue;
    if (px < 430 ? n > 360 : !villa ? h2(n, 93) < 0.985 : h2(n, 94) < 0.45) continue;
    cose.push({ z, tipo: 'pino', x: px });
  }
  const sanPietro = 548, colosseo = 735;
  cose.push({ z: fiume(sanPietro) + 0.07, tipo: 'sanPietro', x: sanPietro });
  for (const [px, dz, r] of [[608, 0.05, 2.2], [632, 0.09, 1.6], [655, 0.03, 2], [690, 0.1, 1.5], [705, 0.02, 1.8], [770, 0.07, 1.4], [588, 0.11, 1.3]]) cose.push({ z: fiume(px) + dz, tipo: 'cupola', x: px, r });
  cose.push({ z: fiume(colosseo) - 0.06, tipo: 'colosseo', x: colosseo });
  cose.sort((a, b) => b.z - a.z);
  const P = (i, j, col, z) => metti(Math.round(i), Math.round(j), mix(hex(col), VELO, Math.pow(z, 1.6) * 0.6));
  for (const o of cose) {
    const y = yDi(o.z), s = scala(o.z);
    if (o.tipo === 'pino') {                                           // la chioma piatta e larga, il tronco sottile
      const w = Math.max(2, Math.round(2 + s * 6.5)), h = Math.max(1, Math.round(s * 3));
      if (s > 0.5) P(o.x, y, '#3a2a20', o.z);
      for (let j = 0; j < h; j++) for (let i = -w / 2; i <= w / 2; i++) if (Math.abs(i) <= w / 2 - (j === 0 ? 1 : 0)) P(o.x + i, y - 1 - h + j, j === 0 ? (i > 0 ? '#6a8a4a' : '#4a6a3a') : (i > w / 4 ? '#3a5a32' : '#24381f'), o.z);
    } else if (o.tipo === 'cupola' || o.tipo === 'sanPietro') {
      const grande = o.tipo === 'sanPietro', r = Math.max(2, (grande ? 11 : o.r * 3.2) * s), base = y;
      if (grande) {                                                   // la piazza col colonnato (le due braccia a ellisse), l'obelisco, la facciata
        for (let a = 0; a < 70; a++) { const an = Math.PI * (0.62 + a / 70 * 1.76), px = o.x + 4 * s + Math.cos(an) * 22 * s, py = base + 9 * s + Math.sin(an) * 6 * s; P(px, py, '#efe6d4', o.z); P(px, py + 1, '#8a7a6a', o.z); }
        for (let j = 0; j < 4; j++) P(o.x + 4 * s, base + 9 * s - j, '#efe6d4', o.z);
        for (let i = -9; i <= 9; i++) for (let j = 0; j < 4 * s + 2; j++) P(o.x + i * s * 1.1, base + 2 - j, i > 5 ? '#c8b8a0' : j === 0 ? '#a89880' : '#ece2ce', o.z);
      }
      // il tamburo e la cupola: piombo grigio-azzurro, accesa a destra dal sole basso, il filo d'oro, la lanterna
      const tb = Math.max(1, Math.round(r * 0.45));
      for (let j = 0; j < tb; j++) for (let i = -r * 0.8; i <= r * 0.8; i++) P(o.x + i, base - (grande ? 3 * s + 2 : 0) - j, i > r * 0.4 ? '#f2e8d4' : '#cfc2ac', o.z);
      const cy = base - (grande ? 3 * s + 2 : 0) - tb;
      for (let j = 0; j <= r; j++) {
        const w = Math.sqrt(Math.max(0, r * r - j * j)) * 0.85;
        for (let i = -w; i <= w; i++) {
          const lato = i / Math.max(1, w), col = lato > 0.55 ? '#ffd8a8' : lato > 0.1 ? '#a8b4c4' : lato > -0.5 ? '#7a8698' : '#5a6476';
          P(o.x + i, cy - j, grande && Math.round(i) % 3 === 0 && j < r - 1 ? '#6a7484' : col, o.z);
        }
      }
      P(o.x, cy - r - 1, '#e8dcc8', o.z); if (grande) { P(o.x, cy - r - 2, '#e8dcc8', o.z); P(o.x, cy - r - 3, '#ffd8a0', o.z); }
    } else if (o.tipo === 'colosseo') {                                // l'anello di travertino con gli archi, dentro in ombra
      const rx = 18 * s, ry = 7 * s, alto = 5 * s;
      for (let a = 0; a < 200; a++) {
        const an = a / 200 * Math.PI * 2, px = o.x + Math.cos(an) * rx, py = y + Math.sin(an) * ry;
        const davanti = Math.sin(an) > 0;
        for (let j = 0; j < alto; j++) P(px, py - j, davanti ? (Math.floor(a / 3) % 2 && j % 2 ? '#7a5a40' : Math.cos(an) > 0.3 ? '#fff0d8' : '#e0c8a0') : '#c8ac88', o.z);
      }
      for (let j = -ry + 1; j < ry - 1; j++) for (let i = -rx * 0.7; i < rx * 0.7; i++) if ((i / (rx * 0.7)) ** 2 + (j / (ry - 1)) ** 2 < 1) P(o.x + i, y + j - alto + 1, '#8a6a52', o.z);
    }
  }
  x.putImageData(img, 0, 0);
  // 4 · i colli lontani sull'orizzonte (velati di rosa), sopra la riga 0 non si disegna: li mette la scena sul cielo
  return { tela: c, W, H, sanPietro, colosseo };
}

/* i colli all'orizzonte, una striscia da mettere appena sopra la tela del suolo */
export function colliRoma(W = 820) {
  const [c, x] = tela(W, 10);
  for (let i = 0; i < W; i++) {
    const h = Math.max(0, Math.round(3 + 3 * Math.sin(i * 0.013 + 2) + 2 * Math.sin(i * 0.041) + (i > 600 ? 3 * Math.sin((i - 600) * 0.02) : 0)));
    x.fillStyle = '#b48aa6'; x.fillRect(i, 10 - h, 1, h); x.fillStyle = '#d8a8b0'; x.fillRect(i, 10 - h, 1, 1);
  }
  return c;
}
