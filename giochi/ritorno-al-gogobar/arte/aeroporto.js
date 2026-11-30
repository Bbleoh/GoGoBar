/* ════════════════════════════════════════════════════════════════
   L'AEROPORTO JOSÉ MARÍA CÓRDOVA DI NOTTE (Rionegro), per la scena del decollo (scena/decollo.js).
   Dalle foto (riferimenti, non nel repo): il terminal basso di cemento grezzo, davanti la fila delle volte a botte
   nervate di metallo e vetro con l'"occhio" vetrato in testa (il segno dell'aeroporto); la torre di controllo di
   cemento a portale (due gambe e il blocco con le lettere nere JOSE MARIA CORDOVA, sopra la cabina vetrata); i
   lampioni alti a due bracci, le araucarie, le ringhiere gialle sul bordo del marciapiede.
     cuociTerminal()   le tele della prima inquadratura: cielo, torre, edificio (porte a parte), lampione, araucaria
     porte(ctx, ...)   le porte a vetri scorrevoli dell'ingresso, aperte quanto si vuole
     cuociGate()       la seconda: fuori (il piazzale bagnato coi fari) e dentro (la vetrata, il tabellone, le sedie)
     cuociPista()      la terza: l'altopiano di notte dietro la pista, il terminal lontano
   Tutto a 320×180, coi pixel del gioco; di notte: blu e viola, le luci al sodio arancioni, i vetri caldi.
════════════════════════════════════════════════════════════════ */
import { L, A } from '../motore/schermo.js';
import { scrivi } from './scena.js';
import { tela, hex, mix, BAYER, h2, rampaHex, dipingiCielo } from './alba.js';

const R = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const rgb = (c) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;

// il cielo di notte sull'altopiano: blu notte in alto, il bagliore viola e arancio delle luci in basso
export const CIELO_NOTTE = rampaHex([[0, '#070a1e'], [0.4, '#0f1638'], [0.7, '#1c2352'], [0.88, '#2e2d5e'], [1, '#4c3c64']]);
export const SODIO = '#ffb860';                       // le luci al sodio dei lampioni e del piazzale

/* le stelle: pochi pixel, che tremolano (k = 0..1 quanto se ne vedono) */
export function stelle(ctx, t, n, yMax, seme = 1, k = 1) {
  for (let i = 0; i < n; i++) {
    const x = Math.floor(h2(i, seme) * L), y = 16 + Math.floor(h2(i, seme + 1) * (yMax - 16)), f = h2(i, seme + 2);
    const a = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * (1 + f * 2) + i))) * k * (1 - y / (yMax * 1.4));
    if (a <= 0.05) continue;
    ctx.fillStyle = `rgba(230,236,255,${a.toFixed(2)})`; ctx.fillRect(x, y, 1, 1);
    if (f > 0.93) { ctx.fillStyle = `rgba(230,236,255,${(a * 0.35).toFixed(2)})`; ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); }
  }
}
/* la luna: un disco chiaro con le macchie, l'alone a gradini */
export function luna(ctx, x, y, r, alone = 1) {
  for (const [k, a] of [[3.2, 0.04], [2.2, 0.06], [1.5, 0.1]]) cerchio(ctx, x, y, r * k, `rgba(190,205,255,${a * alone})`);
  cerchio(ctx, x, y, r, '#f2eedc');
  cerchio(ctx, x + r * 0.3, y + r * 0.25, r * 0.32, '#d8d2b8'); cerchio(ctx, x - r * 0.35, y - r * 0.2, r * 0.22, '#dcd6bc'); cerchio(ctx, x + r * 0.1, y - r * 0.5, r * 0.15, '#e0dac2');
}
export function cerchio(ctx, cx, cy, r, col) {
  ctx.fillStyle = col; const Rr = Math.round(r);
  for (let y = -Rr; y <= Rr; y++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - y * y))); ctx.fillRect(Math.round(cx) - w, Math.round(cy) + y, w * 2 + 1, 1); }
}

/* ════════════════ la prima inquadratura: il terminal di notte ════════════════
   misure (in pixel dello schermo, la camera ferma a 0): il marciapiede a y 146, le porte tra 216 e 240 */
export const TERMINAL = { suolo: 146, porta: { x: 216, w: 24, y: 124 }, vetri: { y0: 121, y1: 146 }, volta: { y0: 72, y1: 96 }, W: 360 };

export function cuociTerminal() {
  const T = TERMINAL, W = T.W;
  const cielo = dipingiCielo(CIELO_NOTTE, 128, null, 20);
  /* ── la torre di controllo: due gambe di cemento a portale, il blocco con le lettere, la cabina vetrata accesa ── */
  const torre = (() => {
    const [c, x] = tela(52, 70), cem = ['#3a3848', '#55525f', '#7c766f', '#a29a8c'];     // il cemento illuminato dal basso dai fari
    // le gambe (da y 40 in giù, dietro la volta), coi solai tra l'una e l'altra
    for (const gx of [4, 30]) {
      R(x, gx, 40, 15, 30, cem[1]); R(x, gx, 40, 2, 30, cem[2]); R(x, gx + 13, 40, 2, 30, cem[0]);
      for (let y = 46; y < 70; y += 6) R(x, gx + 6, y, 3, 2, '#2a2836');                 // le finestrelle delle scale
    }
    for (let y = 48; y < 70; y += 9) R(x, 19, y, 11, 1, cem[0]);
    // il blocco con le lettere nere
    R(x, 1, 22, 50, 18, cem[2]); R(x, 1, 22, 50, 1, cem[3]); R(x, 1, 38, 50, 2, cem[1]); R(x, 49, 22, 2, 18, cem[1]);
    scrivi(x, 'JOSE MARIA', 6, 25, '#141018'); scrivi(x, 'CORDOVA', 12, 31, '#141018');
    // il ballatoio con la ringhiera, la cabina poligonale vetrata (accesa, verdina), il tetto
    R(x, 0, 21, 52, 1, '#2a2836'); for (let i = 0; i < 52; i += 3) R(x, i, 19, 1, 2, '#4a4858'); R(x, 0, 18, 52, 1, '#4a4858');
    for (let i = 6; i < 46; i++) { const f = Math.floor((i - 6) / 8); R(x, i, 8, 1, 10, ['#6a8a8c', '#a8ccc4', '#d4f0e4', '#a8ccc4', '#6a8a8c'][f]); }
    R(x, 6, 8, 40, 1, '#e8fff4'); R(x, 6, 15, 40, 3, 'rgba(30,40,50,0.35)');
    for (let i = 6; i <= 46; i += 8) R(x, i, 8, 1, 10, '#24303a');
    R(x, 20, 12, 2, 3, '#2a3a40'); R(x, 31, 13, 2, 2, '#2a3a40');                                   // i controllori dentro
    R(x, 4, 5, 44, 3, '#2a2836'); R(x, 5, 5, 42, 1, '#4c4a5c'); R(x, 10, 3, 32, 2, '#2a2836');
    // le antenne
    R(x, 14, 0, 1, 3, '#2a2836'); R(x, 34, 0, 1, 3, '#2a2836'); R(x, 24, 0, 3, 3, '#3a3848');
    return c;
  })();
  /* ── l'edificio: la volta nervata lunga con l'occhio in testa, il piano di cemento, la pensilina, le vetrate accese ── */
  const edificio = (() => {
    const [c, x] = tela(W, A), V = T.volta;
    // la volta: costole di metallo, tra l'una e l'altra il vetro (una striscia su quattro accesa da dentro), la cima
    // presa dalla luna; comincia dopo l'occhio
    for (let px = 44; px < W; px++) {
      for (let y = V.y0; y < V.y1; y++) {
        const u = (y - V.y0) / (V.y1 - V.y0), costola = px % 3 === 0, acceso = Math.floor(px / 3) % 4 === 1;
        let col = costola ? (u < 0.18 ? '#6a7090' : u < 0.5 ? '#3e4458' : '#2c3042') : u < 0.12 ? '#5a6080' : u < 0.45 ? '#2a2e40' : '#20232f';
        if (!costola && acceso && u > 0.3) col = u > 0.75 ? '#e8a868' : '#b8784c';
        if (!costola && !acceso && u > 0.55 && h2(Math.floor(px / 3), 7) < 0.35) col = '#4a5070';     // il riflesso del cielo
        R(x, px, y, 1, 1, col);
      }
    }
    R(x, 44, V.y0, W - 44, 1, '#8a90b0');
    // l'occhio: la testa della volta, una mezza ellisse vetrata con i raggi, accesa
    const ex = 44, rx = 15, ry = V.y1 - V.y0;
    for (let y = V.y0; y <= V.y1; y++) for (let px = ex - rx; px <= ex + rx; px++) {
      const dx = (px - ex) / rx, dy = (V.y1 - y) / ry, d = Math.hypot(dx, dy);
      if (d > 1) continue;
      const ang = Math.atan2(dy, dx), raggio = Math.abs(((ang / Math.PI) * 9) % 1 - 0.5) > 0.42;
      let col = d > 0.86 ? (d > 0.94 ? '#3a4058' : '#1e2230') : raggio || Math.abs(d - 0.55) < 0.05 ? '#2a2a3a' : (dy > 0.55 ? '#ffd690' : '#f0b070');
      if (d <= 0.86 && !raggio && Math.abs(d - 0.55) >= 0.05 && h2(px, y) < 0.06) col = '#fff0c8';
      R(x, px, y, 1, 1, col);
    }
    // il piano di sopra: il cemento grezzo con le colature, la fila di finestre strette
    R(x, 0, 96, W, 2, '#6e6c84'); R(x, 0, 98, W, 16, '#4a4858');
    for (let px = 0; px < W; px++) if (h2(px, 3) < 0.25) R(x, px, 98, 1, 4 + Math.floor(h2(px, 4) * 10), '#3e3c4c');
    for (let px = 8; px < W - 8; px += 12) { R(x, px, 103, 8, 5, '#1e1c28'); if (h2(px, 9) < 0.4) R(x, px + 1, 104, 6, 3, '#d89a60'); }
    R(x, 0, 112, W, 2, '#3a3848');
    // la pensilina con la fascia scura e le luci sotto
    R(x, 0, 114, W, 7, '#2e2c3c'); R(x, 0, 114, W, 1, '#55536a'); R(x, 0, 120, W, 1, '#ffe2a8');
    for (let px = 6; px < W; px += 14) R(x, px, 120, 3, 1, '#fff6d8');
    // le vetrate del pianterreno, accese da dentro: i montanti, i banchi del check-in, qualcuno dentro
    const g = x.createLinearGradient(0, 121, 0, 146); g.addColorStop(0, '#ffd89a'); g.addColorStop(0.5, '#f8b874'); g.addColorStop(1, '#e08c58');
    x.fillStyle = g; x.fillRect(0, 121, W, 25);
    for (let px = 4; px < W; px += 40) R(x, px, 128, 22, 2, '#c0703c');                          // i cartelli appesi dentro
    for (let px = 10; px < W; px += 26) { R(x, px, 138, 14, 8, '#9a5a3a'); R(x, px, 138, 14, 1, '#d8905a'); }   // i banchi
    for (let i = 0; i < 18; i++) {                                                               // la gente dentro, controluce
      const px = Math.floor(h2(i, 21) * W), hh = 9 + Math.floor(h2(i, 22) * 4);
      R(x, px, 146 - hh, 3, hh, '#6a3e3a'); R(x, px, 146 - hh - 2, 3, 2, '#5a3432');
    }
    for (let px = 0; px < W; px += 18) R(x, px, 121, 1, 25, '#4a2e2c');
    for (let px = 9; px < W; px += 18) R(x, px, 121, 1, 25, 'rgba(90,50,40,0.45)');
    R(x, 0, 126, W, 1, '#6a3e34');
    // l'insegna sopra l'ingresso: SALIDAS e l'aereo
    const sx = T.porta.x - 9;
    R(x, sx, 114, 42, 7, '#16204a'); R(x, sx, 114, 42, 1, '#2e3c74'); scrivi(x, 'SALIDAS', sx + 2, 115, '#f4f0e8');
    for (const [a, b] of [[0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [2, 0], [3, 1], [2, 4], [3, 3], [0, 1], [0, 3]]) R(x, sx + 32 + a, 115 + b, 1, 1, '#f4f0e8');   // l'aereo che decolla
    return c;
  })();
  /* il lampione alto a due bracci (il palo e i bracci, le luci le accende chi disegna) */
  const lampione = (() => {
    const [c, x] = tela(21, 66);
    R(x, 9, 4, 3, 62, '#262634'); R(x, 9, 4, 1, 62, '#4a4c64');
    for (let i = 0; i < 8; i++) { const y = 4 - Math.round(Math.sin(i / 7 * Math.PI) * 3); R(x, 9 - i, y, 1, 2, '#262634'); R(x, 11 + i, y, 1, 2, '#262634'); }
    R(x, 0, 4, 5, 2, '#3a3a4c'); R(x, 16, 4, 5, 2, '#3a3a4c');
    return c;
  })();
  /* l'araucaria: il tronco dritto, i palchi di rami orizzontali coi ciuffi all'insù, la chioma piatta */
  const araucaria = (() => {
    const [c, x] = tela(44, 78);
    R(x, 21, 4, 3, 74, '#141824'); R(x, 21, 4, 1, 74, '#2a3248');
    // i palchi: rami che escono quasi orizzontali, pendono un filo e alla punta salgono a ciuffo (a candelabro);
    // fitti in cima (la chioma piatta), radi più giù
    const palchi = [[4, 9], [8, 13], [12, 16], [17, 19], [23, 20], [30, 18], [38, 14]];
    for (const [y, w] of palchi) for (const lato of [-1, 1]) {
      for (let i = 0; i <= w; i++) {
        const px = 22 + lato * i, py = y + Math.round(Math.sin(i / w * Math.PI) * 1.5 - (i > w - 4 ? (i - (w - 4)) * 1.2 : 0));
        R(x, px, py - 1, 1, 3, '#10141e');
        if (i > 2 && i % 2 === 0) R(x, px, py + 2, 1, 1, '#10141e');                     // gli aghi che pendono sotto
        R(x, px, py - 1, 1, 1, i > w - 5 ? '#4a5a7c' : '#2a3450');                      // la luna sopra
      }
    }
    return c;
  })();
  return { cielo, torre, edificio, lampione, araucaria };
}

/* le porte a vetri scorrevoli: due ante che si aprono verso i lati (dietro le vetrate fisse); aperta 0..1 */
export function porte(ctx, x, apertura) {
  const P = TERMINAL.porta, h = TERMINAL.suolo - P.y, a = Math.round(apertura * (P.w / 2 - 1));
  R(ctx, x - 1, P.y - 1, P.w + 2, h + 1, '#1e1824');
  R(ctx, x, P.y, P.w, h, '#fff0c8');                                       // il varco: dentro la luce piena
  for (const [x0, dir] of [[x, -1], [x + P.w / 2, 1]]) {
    const ax = x0 + dir * a;
    ctx.fillStyle = 'rgba(200,230,255,0.28)'; ctx.fillRect(Math.round(ax), P.y, P.w / 2, h);
    R(ctx, ax, P.y, P.w / 2, 1, '#2a2232'); R(ctx, ax, P.y + h - 2, P.w / 2, 2, '#2a2232');
    R(ctx, dir < 0 ? ax + P.w / 2 - 1 : ax, P.y, 1, h, '#2a2232');
    R(ctx, ax + 2, P.y + 3, 1, 6, 'rgba(255,255,255,0.5)');
  }
  R(ctx, x - 1, P.y - 2, P.w + 2, 2, '#2a2232');
}

/* ════════════════ la seconda inquadratura: il gate, dalla vetrata ════════════════ */
export const GATE = { davanzale: 143, montanti: [0, 106, 212, 316], traverso: 30, orizzonte: 92 };
export function cuociGate() {
  const G = GATE;
  // fuori: il cielo basso di nuvole accese d'arancio dal piazzale, le colline, le luci della pista lontane, il piazzale bagnato
  const fuori = (() => {
    const [c, x] = tela(L, A);
    const g = x.createLinearGradient(0, 16, 0, G.orizzonte); g.addColorStop(0, '#12142a'); g.addColorStop(0.6, '#2a2440'); g.addColorStop(1, '#4a3448');
    x.fillStyle = g; x.fillRect(0, 0, L, G.orizzonte);
    for (let i = 0; i < 9; i++) {                                                // le nuvole basse, accese da sotto
      const cx = h2(i, 41) * L, cy = 24 + h2(i, 42) * 40, w = 50 + h2(i, 43) * 80;
      for (let j = 0; j < 6; j++) { x.fillStyle = `rgba(${90 + j * 12},${60 + j * 6},${80},${0.08 + j * 0.02})`; x.fillRect(Math.round(cx - w / 2 + j * 3), Math.round(cy + j), Math.round(w - j * 6), 2); }
    }
    for (let px = 0; px < L; px++) { const hh = 4 + Math.round(3 * Math.sin(px * 0.017) + 2 * Math.sin(px * 0.051 + 1)); R(x, px, G.orizzonte - hh, 1, hh, '#1a1a2c'); }
    // il piazzale: cemento bagnato, a bande, coi giunti
    const p = x.createLinearGradient(0, G.orizzonte, 0, G.davanzale); p.addColorStop(0, '#2a2838'); p.addColorStop(1, '#1a1a26');
    x.fillStyle = p; x.fillRect(0, G.orizzonte, L, G.davanzale - G.orizzonte);
    for (let y = G.orizzonte + 3; y < G.davanzale; y += Math.max(2, Math.round((y - G.orizzonte) * 0.35))) R(x, 0, y, L, 1, '#22202e');
    // le linee gialle del piazzale e la riga di luci della pista in fondo
    R(x, 0, 120, L, 1, '#8a7430'); R(x, 0, 133, L, 1, '#6a5a2c');
    for (let px = 3; px < L; px += 7) R(x, px, G.orizzonte, 1, 1, px % 21 === 3 ? '#8ab4ff' : '#e8e4d8');
    return c;
  })();
  // dentro: i montanti della vetrata, il traverso, il davanzale, il pavimento, le sedie del gate
  const dentro = (() => {
    const [c, x] = tela(L, A);
    for (const m of G.montanti) { R(x, m, 0, 5, G.davanzale, '#121018'); R(x, m + 4, 0, 1, G.davanzale, '#2a2636'); }
    R(x, 0, G.traverso, L, 3, '#121018'); R(x, 0, G.traverso + 2, L, 1, '#2a2636');
    R(x, 0, G.davanzale, L, 4, '#262230'); R(x, 0, G.davanzale, L, 1, '#4a4458');
    const g = x.createLinearGradient(0, G.davanzale + 4, 0, A); g.addColorStop(0, '#1e1a2a'); g.addColorStop(1, '#141220');
    x.fillStyle = g; x.fillRect(0, G.davanzale + 4, L, A - G.davanzale - 4);
    for (let px = 0; px < L; px += 3) if (h2(px, 5) < 0.4) R(x, px, G.davanzale + 6 + Math.floor(h2(px, 6) * 12), 2, 1, '#241f32');   // la moquette
    // la fila di sedie (di spalle, a destra)
    for (let px = 196; px < 300; px += 13) { R(x, px, 146, 11, 7, '#2a2a40'); R(x, px, 146, 11, 1, '#4a4a68'); R(x, px + 1, 153, 1, 5, '#1a1a28'); R(x, px + 9, 153, 1, 5, '#1a1a28'); }
    return c;
  })();
  return { fuori, dentro };
}
/* il tabellone appeso: VUELO AC 207, ROMA FCO, EMBARQUE (lampeggia), PUERTA 7 — i cartelli restano in spagnolo */
export function tabellone(ctx, x, y, t) {
  R(ctx, x + 18, 16, 1, y - 16, '#2a2636'); R(ctx, x + 60, 16, 1, y - 16, '#2a2636');
  R(ctx, x - 2, y - 2, 82, 30, '#2a2a34'); R(ctx, x - 1, y - 1, 80, 28, '#08080e'); R(ctx, x - 2, y - 2, 82, 1, '#4a4a58');
  scrivi(ctx, 'AC 207', x + 2, y + 2, '#ffb43a'); scrivi(ctx, 'ROMA FCO', x + 44, y + 2, '#ffb43a');
  R(ctx, x + 1, y + 9, 76, 1, '#1e1e26');
  if (Math.floor(t * 1.6) % 2 === 0) scrivi(ctx, 'EMBARQUE', x + 2, y + 12, '#6aff8a');
  scrivi(ctx, 'PUERTA 7', x + 44, y + 12, '#ffb43a');
  if (Math.floor(t * 1.6 + 1) % 2 === 0) scrivi(ctx, 'ULTIMA LLAMADA', x + 10, y + 19, '#ff6a4a');
}
/* il finger visto in prospettiva: dalla porta dell'aereo (lontano, piccolo) giù verso di noi (in basso a destra, fuori
   dallo schermo). Se ne vede il fianco di sinistra: il tetto chiaro, la fascia di vetro accesa da dentro, la pancia
   scura; il soffietto attaccato alla porta, la gamba col carrello. Torna { dove(q), vetro(ctx) }: dove sta (e quanto
   è alto) chi è dentro a una profondità q (0 la porta, 1 il bordo dello schermo); vetro() ritaglia la fascia di vetro */
export function finger(ctx, porta, t) {
  const [px, py] = porta;
  const F = { x: px + 1, y0: py - 8, y1: py + 8 }, N = { x: 326, y0: 104, y1: 156 };      // il bordo lontano e quello vicino del fianco
  const lerp = (a, b, q) => a + (b - a) * q;
  const quad = (a, b, c2, d, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...c2); ctx.lineTo(...d); ctx.closePath(); ctx.fill(); };
  const yAt = (q, f) => lerp(lerp(F.y0, F.y1, f), lerp(N.y0, N.y1, f), q), xAt = (q) => lerp(F.x, N.x, q);
  const P = (q, f) => [xAt(q), yAt(q, f)];
  quad(P(0, 0), [xAt(0) + 4, F.y0 - 3], [N.x + 20, N.y0 - 12], P(1, 0), '#6a687a');          // il tetto
  quad(P(0, 0), P(1, 0), P(1, 0.16), P(0, 0.16), '#4a4858');                                  // la fascia sopra i vetri
  quad(P(0, 0.16), P(1, 0.16), P(1, 0.78), P(0, 0.78), '#e8b47a');                            // i vetri accesi
  quad(P(0, 0.78), P(1, 0.78), P(1, 1), P(0, 1), '#34323f');                                  // la pancia
  for (let q = 0.12; q < 1; q += 0.1 + q * 0.12) { const a = P(q, 0.16), b = P(q, 0.78); ctx.fillStyle = '#5a4a48'; ctx.fillRect(Math.round(a[0]), Math.round(a[1]), q > 0.5 ? 2 : 1, Math.round(b[1] - a[1])); }   // i montanti
  ctx.fillStyle = '#8a889c'; for (let q = 0; q < 1; q += 0.01) { const a = P(q, 0); ctx.fillRect(Math.round(a[0]), Math.round(a[1]), 1, 1); }
  R(ctx, F.x - 4, F.y0 - 2, 5, F.y1 - F.y0 + 4, '#22202c'); R(ctx, F.x - 4, F.y0 - 2, 5, 1, '#4a4858');   // il soffietto sulla porta
  const g = P(0.5, 1); R(ctx, g[0] - 1, g[1], 3, 132 - g[1], '#2a2836'); R(ctx, g[0] - 6, 130, 13, 3, '#1e1c28');   // la gamba e il carrello
  return {
    dove: (q) => { const a = P(q, 0.78), b = P(q, 0.16); return { x: a[0], piede: a[1] - 1, alto: (a[1] - b[1]) * 0.86 }; },
    vetro: (c) => { c.beginPath(); c.moveTo(...P(0, 0.16)); c.lineTo(...P(1, 0.16)); c.lineTo(...P(1, 0.78)); c.lineTo(...P(0, 0.78)); c.closePath(); c.clip(); },
  };
}

/* ════════════════ la terza: la pista di notte ════════════════ */
export function cuociPista() {
  // l'altopiano dietro la pista: le colline basse, qualche finca accesa; il terminal lontano con le volte e la torre
  const colline = (() => {
    const W = 640, [c, x] = tela(W, 40);
    for (let px = 0; px < W; px++) {
      const hh = 14 + Math.round(6 * Math.sin(px * 0.011) + 4 * Math.sin(px * 0.037 + 2) + 2 * Math.sin(px * 0.09));
      R(x, px, 40 - hh, 1, hh, '#161a30'); R(x, px, 40 - hh, 1, 1, '#2c3458');
      if (h2(px, 31) < 0.03) R(x, px, 40 - hh + 3 + Math.floor(h2(px, 32) * 6), 1, 1, '#ffcf80');
    }
    return c;
  })();
  const terminal = (() => {
    const [c, x] = tela(120, 30);
    R(x, 0, 20, 120, 8, '#2a2838'); for (let px = 2; px < 118; px += 4) R(x, px, 22, 2, 3, '#e8a868');
    for (const [a, b] of [[4, 56], [62, 116]]) { R(x, a, 15, b - a, 5, '#3a4058'); R(x, a, 15, b - a, 1, '#6a7090'); for (let px = a; px < b; px += 3) R(x, px, 17, 1, 2, '#c08050'); }
    R(x, 86, 2, 8, 13, '#55525f'); R(x, 84, 0, 12, 3, '#9adcc4'); R(x, 85, 5, 10, 3, '#7c766f');
    return c;
  })();
  return { colline, terminal };
}
