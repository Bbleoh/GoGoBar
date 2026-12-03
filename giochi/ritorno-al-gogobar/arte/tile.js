/* Il livello intero si disegna una volta sola su una tela grande: le masse piene dipinte (arte/muri.js:
   mattoni, intonaco, lastra di cemento, edera, graffiti...), le grate d'acciaio, i ferri d'armatura,
   e un contorno scuro di 1 px attorno a tutto (come i personaggi). */
import { T } from '../motore/mondo.js';
import { dipingiMuri } from './muri.js';
import { scrivi } from './scena.js';
import { tx } from '../motore/lingua.js';

export function casuale(seme) {                     // PRNG deterministico: stesso livello = stessi pixel
  let s = seme >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
}

const C = {
  mattone: ['#7a3424', '#9c4a30', '#b0583a', '#c2694a'], malta: '#8d7f72', malta2: '#a89a8c',
  cemento: ['#7f7f78', '#9e9e96', '#bdbdb5', '#d6d6cf'], tattile: '#f2c200', tattile2: '#b88f00',
  acciaio: ['#16323b', '#2e5e6e', '#4a8394', '#7fb2c0'], ferro: ['#3b3530', '#6b5f55', '#9a8b7c'],
  ombra: 'rgba(10,8,14,0.35)', contorno: '#1a1216',
};

function px(ctx, x, y, col, w = 1, h = 1) { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); }

/* Piattaforma: grata d'acciaio blu-petrolio come la reticolare del tetto delle stazioni */
function piattaforma(ctx, ox, oy, cx) {
  for (let x = 0; x < T; x++) {
    px(ctx, ox + x, oy, C.acciaio[3]);
    px(ctx, ox + x, oy + 1, C.acciaio[2]);
    px(ctx, ox + x, oy + 2, C.acciaio[1]);
    px(ctx, ox + x, oy + 5, C.acciaio[0]);
    // diagonali della reticolare
    const d = (x + cx * T) % 8;
    px(ctx, ox + x, oy + 3 + (d < 4 ? 0 : 1), d === 0 || d === 4 ? C.acciaio[2] : 'rgba(0,0,0,0)');
    if (d === 0) { px(ctx, ox + x, oy + 3, C.acciaio[1]); px(ctx, ox + x, oy + 4, C.acciaio[1]); }
  }
}

/* ── livello 2 ──
   la sábana tesa tra due pali (col tuffo ci si rimbalza): la tela col bordo, i disegni chiari. Ogni sábana ha il suo
   colore, scelto dal tile dove comincia (sabana(cx0)); la falda che pende sotto la dipinge il fondale con lo stesso */
export const SABANE = [
  { su: '#c84a92', tela: '#9a2a6e', giu: '#5a1038', luce: '#ec86ba', falda: '#80205a', piega: '#661444' },   // rosa coi fiori
  { su: '#5ab8e8', tela: '#2f86c4', giu: '#164a78', luce: '#a8dcf8', falda: '#2a70a8', piega: '#1e5888' },   // celeste
  { su: '#f6d24a', tela: '#d8a81e', giu: '#7a5a0a', luce: '#fff0a0', falda: '#c8961a', piega: '#a87a10' },   // gialla
  { su: '#6ad0a0', tela: '#2fa070', giu: '#145a3a', luce: '#b0f0d0', falda: '#28885e', piega: '#1e6c4a' },   // verde menta
];
export const sabana = (cx0) => SABANE[((cx0 % SABANE.length) + SABANE.length) % SABANE.length];
function banner(ctx, ox, oy, cx, cy, m) {
  const prima = m.codice(cx - 1, cy) !== 'n', ultima = m.codice(cx + 1, cy) !== 'n';
  let cx0 = cx; while (m.codice(cx0 - 1, cy) === 'n') cx0--;
  const c = sabana(cx0);
  px(ctx, ox, oy, c.su, T, 1); px(ctx, ox, oy + 1, c.tela, T, 4); px(ctx, ox, oy + 5, c.giu, T, 1);
  if (cx % 3 === 1) px(ctx, ox + 1, oy + 2, c.luce, 5, 1); if (cx % 3 === 2) px(ctx, ox + 2, oy + 3, '#ffffff', 4, 1);
  if (prima) { px(ctx, ox, oy - 2, '#5a606c', 1, T * 3); px(ctx, ox + 1, oy - 2, '#8a909c', 1, T * 3); }   // i pali
  if (ultima) { px(ctx, ox + T - 2, oy - 2, '#5a606c', 1, T * 3); px(ctx, ox + T - 1, oy - 2, '#3a3e48', 1, T * 3); }
}
/* il piano del tavolo da taglio: legno chiaro con la carta del modello sopra (le gambe le dipinge il fondale) */
function tavolo(ctx, ox, oy, cx, cy, m) {
  px(ctx, ox, oy, '#e8d4ac', T, 1); px(ctx, ox, oy + 1, '#c8b088', T, 3); px(ctx, ox, oy + 4, '#8a6a4a', T, 1);
  if (cx % 3 === 1) px(ctx, ox + 1, oy, '#f4f0e6', 6, 1);
  if (m.codice(cx - 1, cy) !== 'l') px(ctx, ox, oy, '#a88a62', 1, 5); if (m.codice(cx + 1, cy) !== 'l') px(ctx, ox + T - 1, oy, '#6a4a2a', 1, 5);
}
/* la botola nascosta nella banchina: dipinta come il marciapiede tutt'intorno (le lastre di cemento), così non si vede */
function botola(ctx, ox, oy, cx) {
  px(ctx, ox, oy, '#e6e2d8', T, 3); px(ctx, ox, oy + 3, '#cfcac0', T, 1); px(ctx, ox, oy + 4, '#b6b2a8', T, 4);
  if ((cx * T) % 16 === 0) px(ctx, ox, oy, '#b6b2a8', 1, 3);
}
/* il mini trampolino della palestra: il telo nero teso, l'anello blu imbottito, le gambe corte fino a terra */
function trampolino(ctx, ox, oy, cx, cy, m) {
  const prima = m.codice(cx - 1, cy) !== 'm', ultima = m.codice(cx + 1, cy) !== 'm';
  px(ctx, ox, oy, '#2f7bd6', T, 2); px(ctx, ox, oy, '#6aa8f0', T, 1); px(ctx, ox, oy + 2, '#1b1b22', T, 2);
  if (prima) { px(ctx, ox, oy, '#2a5aa8', 2, 4); px(ctx, ox + 1, oy + 4, 2, T * 2 - 4, '#8a909c'); }
  if (ultima) { px(ctx, ox + T - 2, oy, '#2a5aa8', 2, 4); px(ctx, ox + T - 3, oy + 4, 2, T * 2 - 4, '#8a909c'); }
}
/* la grata di un negozio: sbarre verticali d'acciaio con due traverse; l'ombra ci passa (il dash) */
function grata(ctx, ox, oy, cx, cy, m) {
  // la reja a rombi dei negozi (come le saracinesche di sicurezza): dietro, il buio
  px(ctx, ox, oy, 'rgba(14,12,22,0.6)', T, T);
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const gx = ox + x, gy = oy + y;
    if ((gx + gy) % 6 === 0) px(ctx, gx, gy, '#c8ced8'); else if ((gx - gy + 6000) % 6 === 0) px(ctx, gx, gy, '#7a808c');
  }
  if (m.codice(cx - 1, cy) !== 'x') px(ctx, ox, oy, '#8a909c', 1, T);                 // i montanti ai lati
  if (m.codice(cx + 1, cy) !== 'x') px(ctx, ox + T - 1, oy, '#3a3e48', 1, T);
  if (m.codice(cx, cy - 1) !== 'x') { px(ctx, ox, oy, '#b8bec8', T, 2); px(ctx, ox, oy + 2, '#5a606c', T, 1); }   // la cassa in cima
}
/* il tapis roulant: il nastro nero di gomma sul telaio verde slime (le righe che scorrono le disegna il gioco) */
function tapis(ctx, ox, oy) {
  px(ctx, ox, oy, '#2a2a2e', T, 3); px(ctx, ox, oy, '#4a4a52', T, 1);
  px(ctx, ox, oy + 3, '#7cff3a', T, 1); px(ctx, ox, oy + 4, '#3a8a1a', T, 4); px(ctx, ox, oy + 7, '#16181c', T, 1);
}
/* la lama della taglierina a nastro (al posto delle spine nel laboratorio): il nastro d'acciaio coi denti */
function lama(ctx, ox, oy, cx) {
  px(ctx, ox, oy + T - 2, '#3a3e48', T, 2); px(ctx, ox, oy + T - 2, '#5a606c', T, 1);
  px(ctx, ox + 3, oy, '#c8ccd4', 2, T - 2); px(ctx, ox + 3, oy, '#eef0f4', 1, T - 2);
  for (let y = 0; y < T - 2; y += 2) px(ctx, ox + 5, oy + y, '#8a909c', 1, 1);
}

/* Spine: i ferri d'armatura che spuntano dal cemento rotto. Devono leggersi subito, tra tutto il resto (come le spine di
   Celeste): ferri chiari d'acciaio spessi due px col contorno scuro, la punta rossa col lampo bianco, la base di
   cemento chiara con le crepe */
function spine(ctx, ox, oy, cx, rnd) {
  const B = oy + T - 3;
  for (let x = 0; x < T; x++) { px(ctx, ox + x, B, '#c8c4bc'); px(ctx, ox + x, B + 1, '#9a968e'); px(ctx, ox + x, B + 2, '#5e5a54'); }
  if ((cx & 1) === 0) px(ctx, ox + 2 + Math.floor(rnd() * 4), B + 1, '#3a3632', 2, 1);                 // una crepa
  for (let i = 0; i < 3; i++) {
    const x = ox + 1 + i * 3, alto = 6 + Math.floor(rnd() * 3), piega = i === 1 ? 0 : (rnd() < 0.5 ? -1 : 1);
    for (let y = 0; y < alto; y++) {
      const top = y >= alto - 2, xx = x + (y >= alto - 2 ? piega : 0), yy = B - 1 - y;
      px(ctx, xx - 1, yy, '#1b1426'); px(ctx, xx + 2, yy, '#1b1426');                                // il contorno
      px(ctx, xx, yy, top ? '#ff4a3a' : '#e8eef6'); px(ctx, xx + 1, yy, top ? '#b8221a' : '#7a8496');   // il ferro, la punta rossa
    }
    const xt = x + piega, yt = B - 1 - alto;
    px(ctx, xt, yt, '#1b1426', 2, 1);                                                               // il contorno sopra la punta
    px(ctx, xt, yt + 1, '#ffffff');                                                                 // il lampo sulla punta
  }
}

/* Le spine del livello 4: i rovi della mora de Castilla. Un groviglio spinoso che riempie il tile (si legge da tutti i
   lati: sta sul terreno, sui tronchi, sotto i rami): i rami verde acido col contorno scuro, le spine bianche e rosse, le
   more rosse e nere. Diverso da tutto il resto della montagna (l'erba è più scura e calma, i fiori non hanno spine) */
function rovi(ctx, ox, oy, cx, cy, m) {
  const r = casuale(cx * 7919 + cy * 104729), vuoto = (dx, dy) => m.tipo(cx + dx, cy + dy) !== 3;
  // i rami: tre o quattro archi che si incrociano, spessi due px, col contorno
  const archi = [];
  for (let k = 0; k < 4; k++) {
    const x0 = Math.floor(r() * 8), y0 = 7, x1 = Math.floor(r() * 8), su = 2 + Math.floor(r() * 3);
    archi.push([x0, y0, x1, su]);
  }
  const punti = [];
  for (const [x0, y0, x1, su] of archi) for (let i = 0; i <= 10; i++) {
    const u = i / 10, x = Math.round(x0 + (x1 - x0) * u), y = Math.round(y0 - Math.sin(u * Math.PI) * (y0 - su));
    punti.push([x, y]);
  }
  for (const [x, y] of punti) for (const [dx, dy] of [[-1, 0], [2, 0], [0, -1], [1, -1], [0, 1], [1, 1]]) {
    const xx = x + dx, yy = y + dy; if (xx < 0 || xx > 7 || yy < 0 || yy > 7) continue;
    px(ctx, ox + xx, oy + yy, '#14200e');                                                  // il contorno
  }
  for (const [x, y] of punti) { if (x < 0 || x > 6 || y < 0 || y > 7) continue; px(ctx, ox + x, oy + y, '#2e7a22'); px(ctx, ox + x + 1, oy + y, '#5ab832'); }
  // le spine: punte bianche e rosse che escono dai rami (verso l'aria intorno)
  for (let k = 0; k < 9; k++) {
    const [x, y] = punti[Math.floor(r() * punti.length)];
    const dx = r() < 0.5 ? -1 : 1, dy = -1;
    if (x + dx < 0 || x + dx > 7 || y + dy < 0) continue;
    px(ctx, ox + x + dx, oy + y + dy, k % 2 ? '#ffffff' : '#ff4a4a');
  }
  // le more: rosse (acerbe) e nere-viola (mature), col puntino di luce
  for (let k = 0; k < 2; k++) {
    const [x, y] = punti[Math.floor(r() * punti.length)], xx = Math.max(0, Math.min(6, x)), yy = Math.max(0, Math.min(6, y));
    const mat = r() < 0.7;
    px(ctx, ox + xx, oy + yy, mat ? '#4a1030' : '#d8202a', 2, 2); px(ctx, ox + xx, oy + yy, mat ? '#a04a7a' : '#ff8a7a');
  }
  if (vuoto(0, -1)) for (let k = 0; k < 3; k++) {                                          // le spine in cima, dritte contro il cielo
    const sx = ox + 1 + k * 3 + Math.floor(r() * 2);
    px(ctx, sx, oy - 1, '#14200e'); px(ctx, sx, oy - 2, '#ffffff'); px(ctx, sx, oy, '#d8d8c8');
  }
}

/* I vetri rotti in cima ai muri del barrio (Medellín: i cocci di bottiglia annegati nel cemento, contro i ladri). Il tile 'v'
   sta sopra un muro: in basso il cordolo di cemento, sopra i cocci dritti e storti, verde bottiglia, marrone e trasparenti,
   col contorno scuro e il lampo bianco in punta (si leggono come taglienti contro le case colorate) */
const VETRI = [['#2e8a4a', '#8ae0a0'], ['#7a4a1e', '#e0a868'], ['#a8d8dc', '#ffffff']];
function vetri(ctx, ox, oy, cx, cy) {
  const r = casuale(cx * 7919 + cy * 104729), B = oy + T - 3;
  for (let x = 0; x < T; x++) { px(ctx, ox + x, B, '#d4d0c8'); px(ctx, ox + x, B + 1, '#a8a49c'); px(ctx, ox + x, B + 2, '#6a665e'); }   // il cordolo di cemento
  for (let i = 0; i < 4; i++) {
    const x = ox + i * 2 + Math.floor(r() * 2), alto = 3 + Math.floor(r() * 4), storto = r() < 0.5 ? 0 : (r() < 0.5 ? -1 : 1), [col, luce] = VETRI[Math.floor(r() * 3)];
    for (let y = 0; y < alto; y++) {
      const xx = Math.max(ox, Math.min(ox + T - 1, x + (y >= alto - 2 ? storto : 0))), yy = B - 1 - y, largo = y < alto - 2;
      px(ctx, xx - 1, yy, '#1b1426'); if (largo) px(ctx, xx + 1, yy, col); px(ctx, xx + (largo ? 2 : 1), yy, '#1b1426');   // il contorno ai lati
      px(ctx, xx, yy, y === alto - 1 ? '#ffffff' : col);                                                                // il coccio, il lampo in punta
      if (y === 1) px(ctx, xx, yy, luce);
    }
    px(ctx, Math.max(ox, Math.min(ox + T - 1, x + storto)), B - 1 - alto, '#1b1426');                                     // il contorno sopra la punta
  }
}

/* Telone di una bancarella: strisce di due colori viste un po' dall'alto, la frangia a smerli davanti,
   l'ombra sotto e un palo a ogni capo che scende fino a terra. I colori cambiano da un telone all'altro. */
const TELONI = [['#e8473c', '#f4efe2'], ['#2f7bd6', '#f4efe2'], ['#3aa85a', '#f4e27a'], ['#f08a24', '#f4efe2'], ['#8a4fd6', '#f4c0e0']];
function telone(ctx, ox, oy, cx, cy, m) {
  const eT = (x) => m.righe[cy] && m.righe[cy][x] === 't';
  let inizio = cx; while (eT(inizio - 1)) inizio--;
  const [c1, c2] = TELONI[(inizio * 7 + cy * 3) % TELONI.length];
  const scuro = (h, k) => { const n = parseInt(h.slice(1), 16), f = (v) => Math.round(v * k); return `rgb(${f(n >> 16 & 255)},${f(n >> 8 & 255)},${f(n & 255)})`; };
  for (let x = 0; x < T; x++) {
    const gx = cx * T + x, c = Math.floor(gx / 3) % 2 ? c1 : c2;
    px(ctx, ox + x, oy, scuro(c, 1));                                // il piano del telone, alla luce
    px(ctx, ox + x, oy + 1, scuro(c, 0.92));
    px(ctx, ox + x, oy + 2, scuro(c, 0.78));                         // la piega del bordo
    px(ctx, ox + x, oy + 3, scuro(c, 0.86));                         // la frangia davanti
    if (gx % 4 !== 3) px(ctx, ox + x, oy + 4, scuro(c, 0.7));          // gli smerli
    if (gx % 4 === 1) px(ctx, ox + x, oy + 5, scuro(c, 0.6));
  }
  // i pali ai capi del telone, fino al primo pieno sotto
  for (const [capo, x] of [[!eT(cx - 1), ox + 1], [!eT(cx + 1), ox + T - 2]]) {
    if (!capo) continue;
    for (let y = oy + 4; y < m.altezza && m.tipo(Math.floor(x / T), Math.floor(y / T)) !== 1; y++) px(ctx, x, y, y % 5 === 0 ? '#5a5f6c' : '#3e424e');
  }
}

/* trova l'inizio e la fine della fila di tile uguali (c) che contiene cx sulla riga cy */
function fila(m, cx, cy, c) {
  let a = cx, b = cx;
  while (m.righe[cy] && m.righe[cy][a - 1] === c) a--;
  while (m.righe[cy] && m.righe[cy][b + 1] === c) b++;
  return [a, b];
}
const pieno = (m, x, y) => m.tipo(Math.floor(x / T), Math.floor(y / T)) === 1;

/* Chioma di guayacán: foglie a ciuffi illuminate dall'alto a sinistra, i fiori gialli, e il tronco che
   scende dal centro della chioma fino a terra (o fino a un'altra chioma). Si disegna una volta per fila. */
const FOGLIE = ['#1f3d2c', '#2e5a36', '#467a3c', '#6a9a46', '#94bc58'], FIORI = ['#e8b020', '#ffd84a', '#fff0a0'];
function chioma(ctx, ox, oy, cx, cy, m) {
  const [a, b] = fila(m, cx, cy, 'k');
  if (cx !== a) return;
  const x0 = a * T, x1 = (b + 1) * T, rnd = casuale(a * 131 + cy * 17);
  // il tronco (e un ramo) dal centro della chioma in giù
  const xt = Math.round((x0 + x1) / 2) - 1;
  let piede = oy + 4;
  for (let y = oy + 4; y < m.altezza; y++) {
    const ty = Math.floor(y / T), tx = Math.floor(xt / T);
    if (ty > cy && (pieno(m, xt, y) || (m.righe[ty] || '')[tx] === 'k')) break;   // fino a terra o a un'altra chioma
    const largo = y > piede + 2 ? 4 : 3;                           // il fusto si allarga un filo verso il basso
    px(ctx, xt - 1, y, '#3e281c'); px(ctx, xt, y, '#7a5236'); px(ctx, xt + 1, y, '#5a3a26'); if (largo > 3) px(ctx, xt + 2, y, '#3e281c');
    piede = y;
  }
  // due rami dal fusto verso i lati della chioma
  for (const [verso, alto] of [[-1, 0.35], [1, 0.55]]) {
    const ya = Math.round(oy + 6 + (piede - oy - 6) * alto * 0.4);
    for (let k = 0; k < (x1 - x0) / 3; k++) px(ctx, xt + verso * k, ya - Math.floor(k * 0.7), k % 3 ? '#5a3a26' : '#7a5236');
  }
  // la chioma: ciuffi sovrapposti, tondi, più chiari in alto a sinistra (più alta di una frittella: sotto e sopra la riga)
  const ciuffi = [];
  for (let x = x0 - 3; x < x1 + 3; x += 4) ciuffi.push([x + rnd() * 3, oy + 3 + rnd() * 4, 4 + rnd() * 2]);
  for (let k = 0; k < (x1 - x0) / 5; k++) ciuffi.push([x0 + 2 + rnd() * (x1 - x0 - 4), oy - 1 + rnd() * 2, 3 + rnd() * 1.5]);
  for (const [qx, qy, r] of ciuffi) for (let y = Math.floor(qy - r); y <= qy + r; y++) for (let x = Math.floor(qx - r); x <= qx + r; x++) {
    const dx = x - qx, dy = y - qy, d = Math.hypot(dx, dy) / r;
    if (d > 1) continue;
    const luce = 0.55 - (dx + dy) / (2.4 * r) - (y - oy) * 0.03;
    px(ctx, x, y, FOGLIE[Math.max(0, Math.min(4, Math.round(luce * 4)))]);
  }
  for (let k = 0; k < (x1 - x0) / 2.5; k++) {                       // i fiori gialli del guayacán
    const fx = Math.round(x0 - 1 + rnd() * (x1 - x0 + 2)), fy = Math.round(oy - 1 + rnd() * 6);
    px(ctx, fx, fy, FIORI[Math.floor(rnd() * 3)]);
  }
}

/* Balcone con la reja: la lastra di cemento (vista un po' dall'alto), le mensole sotto, e la grata di ferro
   dietro (Vito ci cammina davanti: la ringhiera sta contro il muro). */
function balcone(ctx, ox, oy, cx, cy, m) {
  const [a, b] = fila(m, cx, cy, 'r');
  for (let x = 0; x < T; x++) {
    const gx = cx * T + x;
    if (gx % 2 === 0) for (let y = oy - 7; y < oy; y++) px(ctx, ox + x, y, '#2a2e38');      // le sbarre
    if (gx % 6 === 3) { px(ctx, ox + x - 1, oy - 4, '#2a2e38'); px(ctx, ox + x + 1, oy - 4, '#2a2e38'); }   // i riccioli
    px(ctx, ox + x, oy - 8, '#3e4452'); px(ctx, ox + x, oy - 7, '#2a2e38');                 // il corrimano
    px(ctx, ox + x, oy, '#d3d2c8'); px(ctx, ox + x, oy + 1, '#a9aaa8'); px(ctx, ox + x, oy + 2, '#80838a');
    px(ctx, ox + x, oy + 3, '#585a66'); px(ctx, ox + x, oy + 4, 'rgba(10,8,14,0.3)');
  }
  for (const capo of [a, b]) if (capo === cx) {                      // le mensole ai capi
    const xm = capo === a ? ox + 2 : ox + T - 3;
    for (let y = 0; y < 4; y++) px(ctx, xm + (capo === a ? -Math.floor(y / 2) : Math.floor(y / 2)), oy + 3 + y, '#585a66');
  }
}

/* Taquilla del Metro: il tetto verde in lamiera grecata e, sotto, la cabina col vetro e il bancone fino a terra */
function taquilla(ctx, ox, oy, cx, cy, m) {
  const [a, b] = fila(m, cx, cy, 'h');
  if (cx !== a) return;
  const x0 = a * T, x1 = (b + 1) * T;
  let fondo = oy + T; while (fondo < m.altezza && !pieno(m, x0 + 2, fondo)) fondo++;
  // la cabina
  px(ctx, x0 + 1, oy + 4, '#8a8c94', x1 - x0 - 2, fondo - oy - 4);                       // i muri
  px(ctx, x0 + 3, oy + 6, '#9fd2e0', x1 - x0 - 6, Math.max(2, fondo - oy - 14));          // il vetro
  px(ctx, x0 + 3, oy + 6, '#c8ecf4', 2, Math.max(2, fondo - oy - 14));                      // riflesso
  px(ctx, x0 + 1, fondo - 8, '#585a66', x1 - x0 - 2, 2);                                    // il bancone
  scrivi(ctx, 'TAQUILLA', Math.round((x0 + x1) / 2 - 16), oy + 4 + Math.max(2, fondo - oy - 14) + 3, '#1f5fa8');
  // il tetto verde
  for (let x = x0 - 1; x <= x1; x++) {
    const g = (x % 3 === 0) ? '#2f7050' : '#3e8e6a';
    px(ctx, x, oy, '#5aac84'); px(ctx, x, oy + 1, g); px(ctx, x, oy + 2, g); px(ctx, x, oy + 3, '#245a40');
  }
}

/* Cartello del Metro: pannello blu con le scritte bianche, appeso a due fili. Le frecce e i tasti
   ([Z], [Q]...) sono disegnati apposta; il resto col micro font. c = { x, y, righe: ['[←][→] CAMINAR', ...], tinta }
   tinta 'moda': lo striscione magenta del Centro de la Moda (l'arrivo del livello 1). */
const TINTE = {
  metro: { pannello: '#1f5fa8', luce: '#3d7fd0', ombra: '#174a86', bordo: '#10213a', tasto: '#1f5fa8', fondoTasto: '#b8c8e0' },
  via:   { pannello: '#24784a', luce: '#3e9a62', ombra: '#1a5a36', bordo: '#0c2416', tasto: '#24784a', fondoTasto: '#b8dcc4' },
  moda:  { pannello: '#a8327a', luce: '#d0559c', ombra: '#7e2058', bordo: '#2a0c20', tasto: '#a8327a', fondoTasto: '#e8b8d4' },
  palestra: { pannello: '#101214', luce: '#7cff3a', ombra: '#3a8a1a', bordo: '#060708', tasto: '#101214', fondoTasto: '#7cff3a', testo: '#7cff3a' },
};
const FRECCE = {
  '←': ['00100', '01000', '11111', '01000', '00100'], '→': ['00100', '00010', '11111', '00010', '00100'],
  '↑': ['00100', '01110', '10101', '00100', '00100'], '↓': ['00100', '00100', '10101', '01110', '00100'],
};
function pezziRiga(riga) {                         // [{ tasto: 'Z' } | { testo: 'SALTAR' }]
  const out = []; let i = 0;
  while (i < riga.length) {
    if (riga[i] === '[') { const j = riga.indexOf(']', i); out.push({ tasto: riga.slice(i + 1, j) }); i = j + 1; }
    else { let j = i; while (j < riga.length && riga[j] !== '[') j++; out.push({ testo: riga.slice(i, j) }); i = j; }
  }
  return out;
}
/* disegna un carattere (le frecce 5×5, il resto col micro font 3×5) e restituisce di quanto andare avanti */
function glifo(ctx, ch, x, y, col) {
  if (FRECCE[ch]) { FRECCE[ch].forEach((r, j) => { for (let i = 0; i < 5; i++) if (r[i] === '1') px(ctx, x + i, y + j, col); }); return 6; }
  scrivi(ctx, ch, x, y, col);
  return 4;
}
const larghezzaGlifo = (ch) => (FRECCE[ch] ? 6 : 4);
function larghezzaPezzo(p) {
  if (p.tasto) return [...p.tasto].reduce((s, ch) => s + larghezzaGlifo(ch), 0) + 3 + 2;
  return [...p.testo].reduce((s, ch) => s + larghezzaGlifo(ch), 0);
}
/* un cartello: le righe possono essere coppie italiano/spagnolo (D, motore/lingua.js: quelli del Metro del prologo sono
   il tutorial, anche coi tasti del pad e del touch); il pannello è largo quanto la più lunga delle varianti, così cambiando
   lingua (o comandi) si ridipinge uguale al suo posto */
function cartello(ctx, c, m = null, soloPannello = false) {
  const righe = c.righe.map((r) => pezziRiga(tx(r)));
  const larga = (rr) => Math.max(...rr.map((r) => r.reduce((s, p) => s + larghezzaPezzo(p), 0)));
  const varianti = ['it', 'es'].flatMap((l) => [false, true].map((pad) => larga(c.righe.map((r) => pezziRiga(tx(r, l, pad))))));   // (le lingue, i tasti di tastiera e pad)
  const w = Math.max(larga(righe), ...varianti) + 7, h = righe.length * 10 + 4;
  const x0 = Math.round(c.x - w / 2), y0 = c.y, tt = TINTE[c.tinta || 'metro'];
  // appeso a qualcosa: se sopra (entro 6 tile) c'è un soffitto, i fili salgono fin lì; se no sta su un palo fino a terra
  let su = y0 - 1; while (su > y0 - 48 && su > 0 && !(m && pieno(m, x0 + 3, su))) su--;
  if (soloPannello) {}                                                 // (ridipinto: i fili e il palo ci sono già)
  else if (m && pieno(m, x0 + 3, su)) { px(ctx, x0 + 3, su + 1, '#2a2e38', 1, y0 - su - 1); px(ctx, x0 + w - 4, su + 1, '#2a2e38', 1, y0 - su - 1); }
  else if (m) {
    const xp = Math.round(c.x) - 1; let giu = y0 + h; while (giu < m.altezza && !pieno(m, xp, giu) && m.tipo(Math.floor(xp / T), Math.floor(giu / T)) !== 2) giu++;
    if (c.terra) giu = c.terra;                                          // piantato su qualcosa di dipinto (la sponda del fiume)
    px(ctx, xp, y0 + h, '#3e4452', 2, giu - y0 - h); px(ctx, xp, y0 + h, '#5a6070', 1, giu - y0 - h);   // il palo
    px(ctx, xp - 2, giu - 1, '#2a2e38', 6, 1);                                                          // la base
  }
  px(ctx, x0 - 1, y0 - 1, tt.bordo, w + 2, h + 2);                   // contorno scuro
  px(ctx, x0, y0, tt.pannello, w, h);
  px(ctx, x0, y0, tt.luce, w, 1); px(ctx, x0, y0, tt.luce, 1, h);     // luce in alto a sinistra
  px(ctx, x0, y0 + h - 1, tt.ombra, w, 1); px(ctx, x0 + w - 1, y0, tt.ombra, 1, h);
  righe.forEach((r, j) => {
    let x = x0 + 4; const y = y0 + 4 + j * 10;
    for (const p of r) {
      if (p.tasto) {                                                 // il tasto: un tastino bianco con la lettera blu
        const tw = larghezzaPezzo(p) - 2;
        px(ctx, x, y - 2, '#ffffff', tw, 9); px(ctx, x, y + 6, tt.fondoTasto, tw, 1);
        let gx = x + 2; for (const ch of p.tasto) gx += glifo(ctx, ch, gx, y, tt.tasto);
        x += tw + 2;
      } else { for (const ch of p.testo) x += glifo(ctx, ch, x, y, tt.testo || '#ffffff'); }
    }
  });
}

/* i muri finti: tolti dalla tela del livello e messi su una tela a parte, che il gioco disegna davanti a Vito
   e fa sparire quando Vito ci entra. zone = rettangoli (px) dei gruppi di muri finti attaccati tra loro */
function estraiFinti(ctx, m) {
  const zone = [], visto = new Uint8Array(m.l * m.a);
  for (let cy = 0; cy < m.a; cy++) for (let cx = 0; cx < m.l; cx++) {
    if (!m.eFinto(cx, cy) || visto[cy * m.l + cx]) continue;
    let x0 = cx, y0 = cy, x1 = cx, y1 = cy; const coda = [[cx, cy]]; visto[cy * m.l + cx] = 1;
    while (coda.length) {
      const [x, y] = coda.pop();
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (m.eFinto(nx, ny) && !visto[ny * m.l + nx]) { visto[ny * m.l + nx] = 1; coda.push([nx, ny]); }
      }
    }
    zone.push({ x0: x0 * T, y0: y0 * T, x1: (x1 + 1) * T, y1: (y1 + 1) * T, alfa: 1 });
  }
  if (!zone.length) return { tela: null, zone };
  const tela = document.createElement('canvas'); tela.width = m.larghezza; tela.height = m.altezza;
  const x = tela.getContext('2d');
  for (let cy = 0; cy < m.a; cy++) for (let cx = 0; cx < m.l; cx++) if (m.eFinto(cx, cy)) {
    x.drawImage(ctx.canvas, cx * T, cy * T, T, T, cx * T, cy * T, T, T);
    ctx.clearRect(cx * T, cy * T, T, T);
  }
  return { tela, zone };
}

/* fondali: [{ x0, y0, x1, y1, disegna(ctx, rettangolo, m), sopra? }] in px: le stanze dipinte a mano (il vagone, la banchina),
   disegnate prima di tutto; i loro pieni '&' li dipingono loro (i muri di mattoni no). sopra() disegna dopo il contorno
   e solo dove è ancora vuoto: i fili sottili, che col contorno diventerebbero grossi */
export function disegnaLivello(m, { seme = 7, graffiti = [], cartelli = [], fondali = [], spine: pelle = 'ferri' } = {}) {
  const tela = document.createElement('canvas');
  tela.width = m.larghezza; tela.height = m.altezza;
  const ctx = tela.getContext('2d');
  const rnd = casuale(seme);
  for (const f of fondali) { ctx.save(); ctx.beginPath(); ctx.rect(f.x0, f.y0, f.x1 - f.x0, f.y1 - f.y0); ctx.clip(); f.disegna(ctx, f, m); ctx.restore(); }
  const decora = dipingiMuri(ctx, m, { seme, graffiti });
  for (let cy = 0; cy < m.a; cy++) for (let cx = 0; cx < m.l; cx++) {
    const t = m.tipo(cx, cy), ox = cx * T, oy = cy * T;
    const cod = m.righe[cy][cx];
    if (t === 2 && 'jei'.includes(cod)) {}                                    // (il legno, il ferro, la plastica delle serre: li dipinge il livello 4)
    else if (t === 2) ({ t: telone, k: chioma, r: balcone, h: taquilla, n: banner, l: tavolo, m: trampolino, q: botola }[cod] || piattaforma)(ctx, ox, oy, cx, cy, m);
    else if (t === 3 && cod === 'v') vetri(ctx, ox, oy, cx, cy);
    else if (t === 3) (pelle === 'lama' ? lama(ctx, ox, oy, cx) : pelle === 'rovi' ? rovi(ctx, ox, oy, cx, cy, m) : spine(ctx, ox, oy, cx, rnd));
    else if (cod === 'x') grata(ctx, ox, oy, cx, cy, m);
    else if (cod === 'w' || cod === 'W') tapis(ctx, ox, oy);
  }
  // contorno scuro di 1 px attorno alle masse piene (come i personaggi)
  const img = ctx.getImageData(0, 0, tela.width, tela.height), d = img.data, w = tela.width;
  const pieno_ = (x, y) => d[(y * w + x) * 4 + 3] > 200;
  const bordo = [];
  for (let y = 1; y < tela.height - 1; y++) for (let x = 1; x < w - 1; x++)
    if (!pieno_(x, y) && (pieno_(x + 1, y) || pieno_(x - 1, y) || pieno_(x, y + 1) || pieno_(x, y - 1))) bordo.push(x, y);
  ctx.fillStyle = C.contorno;
  for (let i = 0; i < bordo.length; i += 2) ctx.fillRect(bordo[i], bordo[i + 1], 1, 1);
  decora(ctx);                                          // erbacce e foglie che spuntano nell'aria, senza contorno
  // i fili sottili dei fondali (la catenaria, il pantografo): senza contorno e dietro a quel che c'è già (i pilastri)
  for (const f of fondali) if (f.sopra) {
    const w = f.x1 - f.x0, h = f.y1 - f.y0, t = document.createElement('canvas'); t.width = w; t.height = h;
    const tx = t.getContext('2d'); tx.translate(-f.x0, -f.y0); f.sopra(tx, f, m);        // nell'ordine giusto, su una tela a parte
    ctx.save(); ctx.globalCompositeOperation = 'destination-over'; ctx.drawImage(t, f.x0, f.y0); ctx.restore();
  }
  for (const c of cartelli) cartello(ctx, c, m);
  const finti = estraiFinti(ctx, m);
  // cambiando lingua si ridipingono i cartelli che ne hanno due (solo il pannello)
  const bilingui = cartelli.filter((c) => c.righe.some((r) => r && typeof r === 'object'));
  const ridipingiCartelli = () => { for (const c of bilingui) cartello(ctx, c, m, true); };
  // dietro i muri finti (tolti dalla tela): quel che ci dipinge il fondale della stanza, se no resta il vuoto
  for (const f of fondali) if (f.dietro) {
    ctx.save(); ctx.beginPath(); let c = 0;
    for (let cy = f.y0 / T; cy < f.y1 / T; cy++) for (let cx = f.x0 / T; cx < f.x1 / T; cx++) if (m.eFinto(cx, cy)) { ctx.rect(cx * T, cy * T, T, T); c++; }
    if (c) { ctx.clip(); f.dietro(ctx, f, m); }
    ctx.restore();
  }
  return { tela, finti, ridipingiCartelli };
}
