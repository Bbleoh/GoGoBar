/* ════════════════════════════════════════════════════════════════
   LA SCENA DEL DECOLLO: l'aeroporto José María Córdova di notte, l'aereo, Roma dall'alto all'alba.
   Tra il livello 4 (Las Palmas, che finisce alla recinzione dell'aeroporto) e Roma. Solo una scena (niente da
   giocare), come quella iniziale (scena/intro.js): 320×180, i pixel del gioco, le bande nere del cinema, i testi in
   italiano o spagnolo (motore/lingua.js); Vito non parla. Quattro inquadrature (la terza e la quarta in due tempi):
     1 · il terminal   le volte nervate col vetro acceso, la torre a portale con JOSE MARIA CORDOVA, i lampioni a due
                       bracci, le araucarie. Vito attraversa di corsa il piazzale ed entra; arriva la camioneta di
                       Migración con la sirena (l'ultima volta), i due funzionari corrono col megafono ("PARE, MIJO!")
                       e le porte gli si chiudono in faccia; Vito di là dal vetro li saluta, uno getta il cappello per terra
     2 · il gate       dalla vetrata: l'aereo AEROCÓNDOR al finger sotto la pioggerella, il tabellone ROMA FCO /
                       EMBARQUE, l'annuncio dell'ultima chiamata; Vito di spalle col naso sul vetro, poi via di corsa:
                       è lui l'ultimo della fila che sale
     3 · il decollo    la pista di notte: l'aereo rulla tra le luci blu, prende velocità (le luci che sfrecciano), si
                       stacca; poi l'altopiano di Rionegro sotto la luna (i tetti bianchi delle serre, le fincas, i robles),
                       la cresta, e per un attimo la valle di Aburrá accesa: la città, le luci della Guayabal, le Ande
                       (quelle del gioco, ricolorate per la notte come la scena iniziale le ricolora per l'alba)
     4 · sopra le      la luna, il mare di nuvole (quelle approvate, ricolorate di notte), l'aereo piccolo che passa;
         nuvole        poi l'alba: il mare, la costa, Roma dall'alto (il Tevere, le cupole, i pini) e la scritta ROMA
   La musica: la papayera di dicembre rallentata dal decollo, poi lo stornello quando appare Roma (scena/suono-decollo.js).
   Il salto premuto due volte (o Esc) la salta.  creaDecollo(opz) → { aggiorna(dt), disegna(ctx), finita, vai(scena, t) }
   opz.attendi: si ferma sulla prima immagine finché non si preme un tasto (da sola, ?scena=decollo: per avere l'audio)
════════════════════════════════════════════════════════════════ */
import { L, A } from '../motore/schermo.js';
import { scrivi } from '../arte/scena.js';
import { tr } from '../motore/lingua.js';
import { creaSuoniDecollo } from './suono-decollo.js';
import { frame as frameVito, framePosa, scheletro, POSA_BASE, ANIMAZIONI } from '../sprite/vito.js';
import { camioneta, CAMIONETA } from '../sprite/moto.js';
import { aereo, ruotato, luciAereo, daDietro, omino } from '../sprite/aereo.js';
import { cuociTerminal, porte, TERMINAL, cuociGate, tabellone, finger, GATE, cuociPista, stelle, luna, cerchio } from '../arte/aeroporto.js';
import { cuociRoma, colliRoma } from '../arte/roma-alto.js';
import { tela, hex, mix, h2, stringi, rampaHex, dipingiCielo, ORIZ, MONTI, ricolora } from '../arte/alba.js';
import { creaSfondo } from '../arte/sfondo.js';
import { creaNuvole } from '../arte/nuvole.js';

/* ── attrezzi ── */
const carica = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const R = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const ease = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
const fra = (t, a, b) => stringi((t - a) / (b - a), 0, 1);
const inTela = (img) => { const [c, x] = tela(img.width, img.height); x.putImageData(img, 0, 0); return c; };
const specchia = (c) => { const [s, x] = tela(c.width, c.height); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); return s; };
/* ricolora una tela pixel per pixel: f(r, g, b, x, y) → [r, g, b] (la trasparenza resta) */
function tinta(src, f) {
  const [c, x] = tela(src.width, src.height); x.drawImage(src, 0, 0);
  const id = x.getImageData(0, 0, c.width, c.height), d = id.data;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { const p = i >> 2, v = f(d[i], d[i + 1], d[i + 2], p % c.width, (p / c.width) | 0); d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2]; }
  x.putImageData(id, 0, 0); return c;
}
const NOTTE = (r, g, b) => [r * 0.5 + 14, g * 0.53 + 17, b * 0.64 + 38];          // al buio, sotto la luna
const LAMPIONI = (r, g, b) => [r * 0.74 + 24, g * 0.64 + 18, b * 0.6 + 30];       // sul piazzale, sotto i lampioni al sodio (Vito si deve vedere)
const SODIO = (r, g, b) => [r * 0.8 + 16, g * 0.72 + 14, b * 0.64 + 22];          // l'aereo sotto i fari del piazzale
const LUNARE = (r, g, b) => [r * 0.52 + 16, g * 0.56 + 20, b * 0.7 + 42];         // l'aereo in volo di notte
const ALBEGGIA = (r, g, b) => [r * 0.94 + 14, g * 0.8 + 10, b * 0.7 + 14];        // l'aereo all'alba

/* il testo grande del titolo (come nella scena iniziale): le lettere del gioco ingrandite, due colori, il contorno */
function testoGrande(t, k, alto, basso, contorno = '#160c26') {
  const w0 = t.length * 4 - 1, [c1, x1] = tela(w0, 5); scrivi(x1, t, 0, 0, '#ffffff');
  const W = w0 * k + 4, H = 5 * k + 5, [c, x] = tela(W, H);
  x.imageSmoothingEnabled = false; x.drawImage(c1, 2, 2, w0 * k, 5 * k);
  const id = x.getImageData(0, 0, W, H), d = id.data, pieno = (i, j) => i >= 0 && j >= 0 && i < W && j < H && d[(j * W + i) * 4 + 3] > 0;
  const out = new Uint8ClampedArray(d.length), a = hex(alto), b = hex(basso), o = hex(contorno);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const kk = (j * W + i) * 4; let col = null;
    if (pieno(i, j)) { const u = (j - 2) / (5 * k); col = mix(a, b, Math.round(u * 4) / 4); if (!pieno(i, j - 1)) col = mix(col, [255, 255, 255], 0.5); }
    else if (pieno(i - 1, j) || pieno(i + 1, j) || pieno(i, j - 1) || pieno(i, j + 1) || pieno(i - 1, j - 1) || pieno(i, j - 2) || pieno(i - 1, j - 2)) col = o;
    if (col) { out[kk] = col[0]; out[kk + 1] = col[1]; out[kk + 2] = col[2]; out[kk + 3] = 255; }
  }
  id.data.set(out); x.clearRect(0, 0, W, H); x.putImageData(id, 0, 0);
  return c;
}

/* ── i due funzionari di Migración, sullo stesso rig di Vito: la camicia verde oliva, la gorra con la visiera,
   gli occhiali scuri, i baffoni (come quelli della camioneta del livello 3); megafono = bianco col bordo rosso ── */
const tono = (h, k) => '#' + hex(h).map((v) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0')).join('');
const rampa = (h) => [tono(h, 0.55), tono(h, 0.75), h, tono(h, 1.22)];
const FUNZIONARIO = {
  colori: { capelli: '#1e1410', capelliLuce: '#3a2a20', pelle: '#c88a68', pelleOmbra: '#a86a4a', barba: '#1a1210', maglia: '#4a6a3a', magliaOmbra: '#3a5a2a',
            pantalone: '#2e3626', pantaloneLuce: '#3e4834', pantaloneOmbra: '#20281a' },
  rampe: { capelli: rampa('#1e1410'), barba: rampa('#1a1210'), maglia: rampa('#4a6a3a'), pantalone: rampa('#2e3626'), pelle: rampa('#c88a68') },
  testa: ['.hhhh..', 'hhhhhh.', 'hhhssss', 'hhhsses', 'hhhssss', 'hhsbbbs', '.hsssss'],
};
const FERMO = { lean: 2, y: 1, anca: 4, ginocchio: 6, anca2: -3, ginocchio2: 8, piede: -2, piede2: -5, spalla: 8, gomito: 20, spalla2: -6, gomito2: 18 };
const AL_MEGAFONO = { spalla: 64, gomito: 104 };
function funzionario(posa, { megafono = false, cappello = true, cappelloInMano = false } = {}) {
  const c = inTela(framePosa(posa, { personaggio: FUNZIONARIO, luce: 'coperto' })), x = c.getContext('2d');
  const k = scheletro({ ...POSA_BASE, ...posa }), x0 = Math.round(k.H[0] - 3), y0 = Math.round(k.H[1] - 3.5), W = k.b1.W.map(Math.round);
  const nuovi = new Set(), p = (i, j, col) => { i = Math.round(i); j = Math.round(j); x.fillStyle = col; x.fillRect(i, j, 1, 1); nuovi.add(`${i},${j}`); };
  const gorra = (gx, gy) => { for (let i = 0; i <= 5; i++) { p(gx + i, gy - 1, '#2a4a2a'); p(gx + i, gy, i < 1 ? '#1e361e' : '#3a5a32'); } for (let i = 1; i <= 4; i++) p(gx + i, gy - 2, '#2a4a2a'); for (let i = 5; i <= 7; i++) p(gx + i, gy + 1, '#1e361e'); };
  if (cappello) gorra(x0, y0);
  if (cappelloInMano) gorra(W[0] - 3, W[1] - 1);
  p(x0 + 5, y0 + 3, '#14141a'); p(x0 + 6, y0 + 3, '#14141a');                                   // gli occhiali scuri
  if (megafono) for (let i = 0; i < 6; i++) { const h = 1 + Math.floor(i / 2) * 2; for (let j = 0; j < h; j++) p(W[0] + i, W[1] - 1 - Math.floor(h / 2) + j, i >= 4 ? '#d8302a' : i === 0 ? '#5a5a62' : '#ecece4'); }
  const d = x.getImageData(0, 0, 32, 32).data, vuoto = (i, j) => i < 0 || j < 0 || i >= 32 || j >= 32 || d[(j * 32 + i) * 4 + 3] < 40;
  x.fillStyle = '#1b1426';
  for (const s of nuovi) { const [i, j] = s.split(',').map(Number); for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (vuoto(i + di, j + dj) && !nuovi.has(`${i + di},${j + dj}`)) x.fillRect(i + di, j + dj, 1, 1); }
  return c;
}
/* il cappello per terra (o che vola): la gorra verde, 8 × 3 */
function gorraSola() {
  const [c, x] = tela(10, 5);
  R(x, 2, 1, 4, 1, '#2a4a2a'); R(x, 1, 2, 6, 1, '#3a5a32'); R(x, 6, 3, 3, 1, '#1e361e'); R(x, 1, 3, 5, 1, '#2a4a2a');
  R(x, 2, 0, 4, 1, '#1b1426'); R(x, 0, 2, 1, 2, '#1b1426'); R(x, 9, 3, 1, 1, '#1b1426'); R(x, 1, 4, 8, 1, '#1b1426');
  return c;
}
/* Vito di spalle, grande (vicino alla vetrata): i capelli sciolti fino alla nuca, le orecchie, la maglietta grigia.
   Controluce: davanti a lui c'è la vetrata coi fari, quindi è scuro, col filo di luce calda sui bordi */
function vitoDiSpalle() {
  const W = 28, H = 46, [c, x] = tela(W, H), m = new Array(W * H).fill(null), cx = 14;
  const metti = (i, j, v) => { if (i >= 0 && j >= 0 && i < W && j < H) m[j * W + i] = v; };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const dx = (i + 0.5 - cx) / 6.2, dy = (j + 0.5 - 8) / 7.2;
    if (dx * dx + dy * dy <= 1 && j < 15) metti(i, j, 'h');                                 // la testa: tutta capelli
    if (j >= 13 && j <= 15 && Math.abs(i + 0.5 - cx) < 6.5 && h2(i, 3) < 0.7) metti(i, j, 'h');   // le punte sciolte sulla nuca
    if (j >= 15 && j <= 18 && Math.abs(i + 0.5 - cx) < 2.6) metti(i, j, 's');               // il collo
    const sp = j < 18 ? 0 : Math.min(13.5, 6 + (j - 18) * 2.2);                              // le spalle che si allargano
    if (j >= 18 && Math.abs(i + 0.5 - cx) < sp) metti(i, j, 'm');
  }
  for (const i of [cx - 7, cx + 6]) for (let j = 7; j <= 10; j++) metti(i, j, 's');          // le orecchie
  for (let i = cx - 3; i < cx + 3; i++) metti(i, 18, 'c');                                   // il girocollo
  for (let i = cx - 4; i <= cx - 2; i++) metti(i, 15, 'h'); metti(cx + 3, 16, 'h');          // due ciocche che scendono
  const COL = { h: ['#1e1218', '#a8704a'], s: ['#5a3a3e', '#e0a07a'], m: ['#30344a', '#9aa2bc'], c: ['#262a3a', '#262a3a'] };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const v = m[j * W + i]; if (!v) continue;
    const bordo = [[1, 0], [-1, 0], [0, -1]].some(([a, b]) => { const ii = i + a, jj = j + b; return ii < 0 || jj < 0 || ii >= W || !m[jj * W + ii]; });
    x.fillStyle = bordo ? COL[v][1] : (v === 'h' && h2(i, j) < 0.12 ? '#3a2420' : COL[v][0]); x.fillRect(i, j, 1, 1);
  }
  return c;
}

/* ── le nuvole approvate (strumenti/nuvole.py), ricolorate: la luce di ogni pixel su una rampa nuova ── */
function ricoloraNuvola(img, stops) {
  const st = rampaHex(stops), [c, x] = tela(img.width, img.height); x.drawImage(img, 0, 0);
  const id = x.getImageData(0, 0, c.width, c.height), d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const l = (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) / 255;
    let col = st[st.length - 1][1];
    for (let k = 1; k < st.length; k++) if (l <= st[k][0]) { const [p0, c0] = st[k - 1], [p1, c1] = st[k]; col = mix(c0, c1, (l - p0) / (p1 - p0)); break; }
    d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2];
  }
  x.putImageData(id, 0, 0); return c;
}
/* la città di arte/sfondo.js (lo strato approvato), ricolorata per la notte: i palazzi blu scuro, le finestre accese */
function cittaDiNotte(src) {
  const W = src.width, H = src.height, [c, x] = tela(W, H); x.drawImage(src, 0, 0);
  const id = x.getImageData(0, 0, W, H), d = id.data, out = new Uint8ClampedArray(d.length);
  const lum = (k) => (0.3 * d[k] + 0.59 * d[k + 1] + 0.11 * d[k + 2]) / 255;
  const scuro = hex('#0e1230'), chiaro = hex('#2c2c54'), luci = ['#ffd27a', '#ffe8b0', '#ffc060', '#c8dcff'].map(hex);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = (j * W + i) * 4; if (d[k + 3] < 20) continue;
    const l = lum(k), vicini = (lum(((j * W) + Math.max(0, i - 2)) * 4) + lum(((j * W) + Math.min(W - 1, i + 2)) * 4)) / 2;
    let col = mix(scuro, chiaro, Math.min(1, l * 0.9));
    if (l < vicini - 0.04 && h2(i, j) < 0.42) col = luci[Math.floor(h2(i + 3, j) * 4)];             // una finestra (più scura di lato): accesa
    else if (d[k + 2] > d[k] + 30 && h2(i, j + 5) < 0.5) col = luci[3];                             // i vetri azzurri: la luce fredda della tele
    out[k] = col[0]; out[k + 1] = col[1]; out[k + 2] = col[2]; out[k + 3] = d[k + 3];
  }
  id.data.set(out); x.putImageData(id, 0, 0); return c;
}
/* l'altopiano di Rionegro di notte, una striscia alla volta (s = quanto è vicina): i pascoli scuri, le serre dei fiori
   coi tetti a capanna in fila, bianchi di luna, i frangivento di robles de tierra fría (la quercia delle Ande) con
   qualche sietecueros fiorito in mezzo, le fincas imbiancate con una finestra accesa, le strade. W = 640 si ripete
   senza cuciture */
/* una fila di alberi tondi (niente coni): chiome bitorzolute che si toccano, su tronchi corti e scuri; la luna sul
   bordo di sopra e di sinistra delle chiome. I sietecueros (uno ogni tre o quattro) hanno i grappoli di fiori viola,
   qualcuno preso dalla luna. r0 = il raggio di una chioma (px), base = la riga dei piedi */
function filaDiAlberi(x, x0, w, base, r0, seme) {
  const M = 12, W = w + M * 2, H = base + 1, mappa = new Uint8Array(W * H), at = (i, j) => (i < 0 || j < 0 || i >= W || j >= H ? 0 : mappa[j * W + i]);
  const tondo = (cx, cy, r, v) => { const R0 = Math.ceil(r); for (let j = -R0; j <= R0; j++) for (let i = -R0; i <= R0; i++) if (i * i + j * j <= r * r + r * 0.4) { const a = Math.round(cx + i), b = Math.round(cy + j); if (a >= 0 && b >= 0 && a < W && b < H && mappa[b * W + a] !== 3) mappa[b * W + a] = v; } };
  for (let k = 0; k <= w; ) {
    const q = h2(x0 + k, seme), r = Math.max(1.2, r0 * (0.8 + q * 0.45)), tipo = h2(x0 + k, seme + 7) < 0.27 ? 2 : 1;
    const cx = M + k, cy = base - Math.max(1, Math.round(r * 0.55)) - r;
    for (let j = Math.round(cy + r * 0.5); j <= base; j++) mappa[j * W + cx] = 3;                   // il tronco corto
    tondo(cx, cy, r, tipo);                                                                            // la chioma, e le gobbe sopra
    if (r > 1.6) { tondo(cx - r * 0.55, cy - r * 0.3, r * 0.62, tipo); tondo(cx + r * 0.5, cy - r * 0.4, r * 0.6, tipo); }
    if (r > 2.5 && q < 0.6) tondo(cx + r * 0.05, cy - r * 0.75, r * 0.5, tipo);
    k += Math.max(2, Math.round(r * (0.85 + h2(x0 + k, seme + 9) * 0.35)));                       // le chiome si toccano
  }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const v = at(i, j); if (!v) continue;
    let col;
    if (v === 3) col = '#080c12';
    else {
      const luna = !at(i, j - 1) || !at(i - 1, j - 1), ombra = !at(i, j + 1) || !at(i + 1, j);
      col = luna ? '#2e3e58' : ombra ? '#080e14' : h2(i + x0, j + seme) < 0.3 ? '#14202a' : '#0e161e';
      if (v === 2) {                                                                                   // il sietecueros: i grappoli viola
        const f = h2(Math.floor((i + x0) / 2), Math.floor(j / 2) * 3 + seme), g = h2(i + x0, j + seme);
        if (luna && f < 0.4) col = '#a878d0'; else if (f < 0.26) col = g < 0.5 ? '#5e3680' : '#7a4aa0'; else if (!luna) col = g < 0.3 ? '#16222c' : '#101820';
      }
    }
    R(x, x0 - M + i, j, 1, 1, col);
  }
}

function campagnaDiNotte(s, h, seme) {
  const W = 640, [c, x] = tela(W, h);
  for (let i = 0; i < W; i++) { const v = h2(Math.floor(i / (22 * s)), seme); R(x, i, 0, 1, h, v < 0.33 ? '#121c24' : v < 0.66 ? '#162028' : '#1a262e'); }
  for (let j = 0; j < h; j += 2) for (let i = (j / 2) % 2; i < W; i += 2) if (h2(i, j + seme) < 0.12) R(x, i, j, 1, 1, '#1e2c36');
  const base = Math.round(h * 0.82);
  let px = 0;
  while (px < W - 40 * s) {
    const tipo = h2(px, seme + 1), w = Math.round((14 + h2(px, seme + 2) * 30) * s);
    if (tipo < 0.42) {                                                     // una serra: tanti tetti a capanna, la luna sul lato di sinistra
      const p = Math.max(3, Math.round(5 * s)), alto = Math.max(3, Math.round(h * 0.42)), colmo = Math.max(1, Math.round(p / 2));
      for (let i = 0; i < w; i++) {
        const f = (i % p) / p, su = Math.round((f < 0.5 ? f : 1 - f) * 2 * colmo), top = base - alto - su;
        R(x, px + i, top, 1, base - top, f < 0.5 ? '#9aa8cc' : '#6a789e');
        R(x, px + i, top, 1, 1, f < 0.5 ? '#dce6f8' : '#8a98c0');
        R(x, px + i, base - Math.max(1, Math.round(alto * 0.4)), 1, Math.max(1, Math.round(alto * 0.4)), (i % p) === 0 ? '#3a4664' : '#56648a');   // il fianco
      }
      R(x, px, base, w, 1, '#0e161e');
    } else if (tipo < 0.66) {                                               // un frangivento di robles, con qualche sietecueros
      filaDiAlberi(x, px, w, base, Math.max(1.3, h * 0.27), seme);
    } else if (tipo < 0.76) {                                               // una finca: i muri bianchi alla luna, il tetto di tegole, la finestra
      const fw = Math.max(4, Math.round(9 * s)), fh = Math.max(2, Math.round(h * 0.3)), tet = Math.max(1, Math.round(s * 2.5));
      R(x, px, base - fh, fw, fh, '#8a8ea8'); R(x, px + fw - Math.max(1, Math.round(s)), base - fh, Math.max(1, Math.round(s)), fh, '#5e6278');
      for (let j = 0; j < tet; j++) R(x, px - 1 + j, base - fh - tet + j, fw + 2 - j * 2, 1, j === 0 ? '#7a3a34' : '#5a2a2a');
      R(x, px + Math.round(fw * 0.3), base - Math.round(fh * 0.7), Math.max(1, Math.round(s)), Math.max(1, Math.round(s)), '#ffcf80');
    } else if (tipo < 0.82) R(x, px, base - 1, w, Math.max(1, Math.round(s)), '#2e3444');                 // una strada
    px += w + Math.round((3 + h2(px, seme + 4) * 12) * s);
  }
  return c;
}
/* il pavimento di nuvole sotto la luna: file di gobbe che si sovrappongono (le cime prese dalla luna), più piccole e
   più chiare verso l'orizzonte; ci si appoggiano sopra le nuvole approvate. W = 640 si ripete senza cuciture */
function pavimentoDiNuvole() {
  const W = 640, H = 70, [c, x] = tela(W, H);
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#36447c'); g.addColorStop(0.4, '#2a3468'); g.addColorStop(1, '#1c2454'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const corpo = [hex('#3a477e'), hex('#232c5e')], cima = [hex('#8894c8'), hex('#4c5a94')], meta = [hex('#56639e'), hex('#303a72')];
  const onda = (i, r, n) => Math.abs(Math.sin(i * Math.PI * n / W + r * 1.7));
  for (let r = 0; r < 8; r++) {
    const y = 3 + Math.pow(r, 1.7) * 2.6, amp = 2 + r * 1.9, u = r / 7, n = Math.max(4, Math.round(30 / (1 + r * 0.6)));
    const cb = mix(corpo[0], corpo[1], u), cc = mix(cima[0], cima[1], u), cm = mix(meta[0], meta[1], u);
    for (let i = 0; i < W; i++) {
      const gobba = amp * (0.55 * onda(i, r, n) + 0.3 * onda(i, r + 3, n * 2 + 1) + 0.15 * onda(i, r + 5, n * 5 + 2)) + amp * 0.2;
      const top = Math.round(y - gobba), fondo = Math.round(y + amp);
      x.fillStyle = `rgb(${cb[0] | 0},${cb[1] | 0},${cb[2] | 0})`; x.fillRect(i, top, 1, fondo - top);
      x.fillStyle = `rgb(${cm[0] | 0},${cm[1] | 0},${cm[2] | 0})`; x.fillRect(i, top, 1, Math.max(1, Math.round(gobba * 0.45)));
      if (gobba > amp * 0.55) { x.fillStyle = `rgb(${cc[0] | 0},${cc[1] | 0},${cc[2] | 0})`; x.fillRect(i, top, 1, 1); }   // solo le gobbe più alte prendono la luna
    }
  }
  return c;
}

/* ════════════════════════════════════════════════════════════════ */
export async function creaDecollo(opz = {}) {
  const ande = await Promise.all([0, 1, 2, 3].map((b) => carica(new URL(`../dati/ande-${b}.png`, import.meta.url).href)));
  const suoni = creaSuoniDecollo();
  const sfondo = creaSfondo(11), nuvole = creaNuvole();                          // (la città e le nuvole approvate)

  /* ── le tele cotte una volta sola ── */
  // 1 · il terminal, Vito, la camioneta, i funzionari
  const TE = cuociTerminal();
  const vitoCorsa = Array.from({ length: 8 }, (_, i) => tinta(inTela(frameVito('corsa', i, null, { luce: 'coperto' })), LAMPIONI));
  const controluce = (r, g, b) => [r * 0.86 + 26, g * 0.76 + 16, b * 0.64 + 10];          // dentro il terminal: la luce calda delle vetrate
  const vitoDentro = {
    corsa: Array.from({ length: 8 }, (_, i) => tinta(inTela(frameVito('corsa', i, null, { luce: 'coperto' })), controluce)),
    fermo: tinta(inTela(framePosa({ ...FERMO }, { luce: 'coperto' })), controluce),
    saluta: [{ ...FERMO, spalla: 132, gomito: 14 }, { ...FERMO, spalla: 116, gomito: 50 }].map((p) => specchia(tinta(inTela(framePosa(p, { luce: 'coperto' })), controluce))),
  };
  const CAMIO = { arriva: tinta(camioneta(1), LAMPIONI), vuota: tinta(camioneta(0, true), LAMPIONI) };
  const corsaPosa = (i) => ANIMAZIONI.corsa.posa(i / 8);
  const FUNZ = {
    a: { corsa: Array.from({ length: 8 }, (_, i) => tinta(funzionario({ ...corsaPosa(i), ...AL_MEGAFONO }, { megafono: true }), LAMPIONI)),
         fermo: tinta(funzionario({ ...FERMO, ...AL_MEGAFONO }, { megafono: true }), LAMPIONI), basso: tinta(funzionario({ ...FERMO }), LAMPIONI) },
    b: { corsa: Array.from({ length: 8 }, (_, i) => tinta(funzionario(corsaPosa(i)), LAMPIONI)), fermo: tinta(funzionario(FERMO), LAMPIONI),
         su: tinta(funzionario({ ...FERMO, spalla: 162, gomito: 8 }, { cappello: false, cappelloInMano: true }), LAMPIONI),
         giu: tinta(funzionario({ ...FERMO, lean: 12, y: 2, spalla: 30, gomito: 8 }, { cappello: false }), LAMPIONI),
         senza: tinta(funzionario(FERMO, { cappello: false }), LAMPIONI) },
  };
  const gorra = tinta(gorraSola(), (r, g, b) => [r * 0.9 + 30, g * 0.9 + 26, b * 0.8 + 20]);
  // 2 · il gate: l'aereo sotto i fari (la deriva accesa dai fari del logo), il suo riflesso sul bagnato, Vito di spalle
  const GA = cuociGate();
  const aGate = aereo(2.3, { carrello: true, ala: 'giu' });
  const aereoGate = (() => {
    const c = tinta(aGate.tela, SODIO), x = c.getContext('2d'), [fx, fy] = aGate.punto(88, -14);
    x.globalCompositeOperation = 'source-atop';
    const g = x.createRadialGradient(fx, fy + 18, 4, fx, fy, 40); g.addColorStop(0, 'rgba(255,240,210,0.35)'); g.addColorStop(1, 'rgba(255,240,210,0)');
    x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
    return c;
  })();
  const riflessoGate = (() => { const [c, x] = tela(aereoGate.width, aereoGate.height); x.translate(0, c.height); x.scale(1, -1); x.drawImage(aereoGate, 0, 0); return tinta(c, (r, g, b) => [r * 0.35 + 12, g * 0.35 + 12, b * 0.4 + 22]); })();
  const vitoSchiena = vitoDiSpalle();
  // 3 · la pista e il volo: l'aereo di notte, girato col muso in su (0..10°), con e senza carrello
  const PI = cuociPista();
  const medio = { ruote: [], senza: [] };
  { const base = aereo(1.1, { carrello: true }), base2 = aereo(1.1, {}); for (let g = 0; g <= 10; g++) { for (const [k, b] of [['ruote', base], ['senza', base2]]) { const r = ruotato(b, g); medio[k].push({ ...r, tela: tinta(r.tela, LUNARE) }); } } }
  const piccolo = (() => { const a = ruotato(aereo(0.6, {}), 5); return { ...a, tela: tinta(a.tela, LUNARE) }; })();
  const minuscolo = (() => { const a = aereo(0.5, {}); return { ...a, tela: tinta(a.tela, LUNARE) }; })();
  const romano = (() => { const a = ruotato(aereo(0.48, { carrello: true }), -2); return { ...a, tela: tinta(a.tela, ALBEGGIA) }; })();
  // l'altopiano: sei strisce, dalla più lontana; le colline in fondo con le luci dei paesi
  const STRISCE = [[0.28, 6], [0.4, 8], [0.55, 10], [0.75, 13], [1, 17], [1.3, 22], [1.7, 30]].map(([s, h], k) => ({ s, h, tela: campagnaDiNotte(s, h, 10 + k * 7) }));
  const orizzonteCampagna = (() => {
    const W = 640, [c, x] = tela(W, 14);
    for (let i = 0; i < W; i++) { const hh = 4 + Math.round(3 * Math.sin(i * 0.02) + 2 * Math.sin(i * 0.063 + 1)); R(x, i, 14 - hh, 1, hh, '#141a30'); R(x, i, 14 - hh, 1, 1, '#2a3458'); }
    for (const p0 of [70, 260, 410, 560]) for (let k = 0; k < 26; k++) R(x, p0 + Math.floor(h2(k, p0) * 40), 9 + Math.floor(h2(k, p0 + 1) * 5), 1, 1, h2(k, p0 + 2) < 0.7 ? '#ffc070' : '#fff0c8');
    return c;
  })();
  // la valle di Aburrá di notte: il cielo col bagliore arancio, le Ande ricolorate, la città accesa
  const cieloValle = dipingiCielo(rampaHex([[0, '#070a1e'], [0.45, '#111838'], [0.75, '#2a2650'], [0.92, '#5a3a58'], [1, '#8a5050']]), 132, null, 20);
  const X0 = 372;
  const montiNotte = [3, 2, 1, 0].map((b, q) => ricolora(ande[b], MONTI.notte[q], q, null, 0, { finestre: q === 3 ? 0.07 : q === 2 ? 0.045 : 0.02, casa: '#2a2234', finestra: '#ffd080' }));
  const cittaNotte = cittaDiNotte(sfondo.citta);
  // sopra le nuvole: il cielo di luna e le nuvole ricolorate (in luce di luna le cime chiare, le pance blu notte)
  const cieloLuna = dipingiCielo(rampaHex([[0, '#05081a'], [0.5, '#0e1636'], [0.82, '#223062'], [1, '#3e4e88']]), 104, null, 20);
  const RAMPA_LUNA = [[0, '#1a2250'], [0.45, '#2e3a72'], [0.65, '#4c5c98'], [0.82, '#8090c8'], [0.95, '#c4d0f0'], [1, '#e8eeff']];
  const pavimento = pavimentoDiNuvole();
  const MARE_NUVOLE = [
    { img: ricoloraNuvola(nuvole.sereno[0].tela, RAMPA_LUNA), y: 72, v: 3 },
    { img: ricoloraNuvola(nuvole.nuvoloso[0].tela, RAMPA_LUNA), y: 72, v: 5 },
    { img: ricoloraNuvola(nuvole.sereno[1].tela, RAMPA_LUNA), y: 76, v: 8 },
    { img: ricoloraNuvola(nuvole.sereno[2].tela, RAMPA_LUNA), y: 80, v: 13 },
    { img: ricoloraNuvola(nuvole.nuvoloso[2].tela, RAMPA_LUNA), y: 94, v: 20 },
  ];
  // Roma all'alba
  const RO = cuociRoma(), colli = colliRoma(RO.W);
  const cieloRoma = dipingiCielo(rampaHex([[0, '#2a3a7a'], [0.35, '#5a5a9a'], [0.62, '#b884a8'], [0.82, '#f0a890'], [1, '#ffd8a0'], [1.3, '#fff0d0'], [1.6, '#fffaf0']]), 60, { x: 306, y: 60 }, 22);
  const nuvoleAlba = ricoloraNuvola(nuvole.sereno[0].tela, [[0, '#9a6a98'], [0.5, '#d88aa0'], [0.8, '#ffb8a0'], [1, '#fff0d8']]);
  const titolo = testoGrande('ROMA', 5, '#fff2c0', '#f08a3a');
  const sottotitolo = testoGrande('ITALIA', 1, '#ffe8c8', '#ffc890');
  const corniceScura = (() => {
    const [c, x] = tela(L, A), g = x.createRadialGradient(L / 2, A / 2, 60, L / 2, A / 2, 200);
    g.addColorStop(0, 'rgba(10,6,24,0)'); g.addColorStop(1, 'rgba(10,6,24,0.45)'); x.fillStyle = g; x.fillRect(0, 0, L, A); return c;
  })();

  /* ── lo stato ── */
  const SCENE = [
    { nome: 'terminal', durata: 14 },
    { nome: 'gate', durata: 10 },
    { nome: 'pista', durata: 8 },
    { nome: 'valle', durata: 9 },
    { nome: 'nuvole', durata: 7 },
    { nome: 'roma', durata: 10 },
  ];
  const it = { scena: opz.attendi ? -1 : 0, t: 0, tempo: 0, finita: false, salta: 0, eventi: {}, fineOra: 0, uscita: 0 };
  if (!opz.attendi) suoni.avvia();                                    // nel gioco i tasti ci sono già stati: l'audio può partire
  // un tasto qualsiasi (o un tocco, o il pad): la prima volta compare la scritta, la seconda la salta; Esc la salta subito.
  // Ad aspettare (opz.attendi) il primo tasto la fa partire
  const avvia = (subito = false) => {
    suoni.avvia();
    if (it.scena < 0 && !subito) { it.scena = 0; it.t = 0; return; }
    if (subito || it.salta > 0) { it.uscita = it.uscita || 0.01; return; }
    it.salta = 3;
  };
  const tasto = (e) => {
    if (e.repeat || it.finita) return;
    if (e.code && /^(F\d+|Tab|Alt|Control|Meta|Shift|Caps)/.test(e.code)) return;
    if (e.target && e.target.closest && e.target.closest('.lingue')) return;     // il selettore della pagina
    avvia(e.code === 'Escape');
  };
  addEventListener('keydown', tasto); addEventListener('pointerdown', tasto); addEventListener('touchend', tasto);
  let padPrima = true;                                                 // (il pad già premuto quando la scena parte non conta)
  const leggiPad = () => {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let ora = false;
    for (const p of pads) if (p && p.connected) ora = ora || !!(p.buttons[0] && p.buttons[0].pressed) || !!(p.buttons[9] && p.buttons[9].pressed);
    if (ora && !padPrima && !it.finita) avvia(false);
    padPrima = ora;
  };
  // un suono a un momento preciso dell'inquadratura, una volta sola (e non se ci si salta dentro dopo)
  const evento = (nome, t, quando) => { const k = it.scena + nome; if (t < quando || t > quando + 0.5 || it.eventi[k]) return false; it.eventi[k] = true; return true; };
  const ripeti = (ctx, c, x, y) => { const w = c.width; let ox = -Math.round(((x % w) + w) % w); for (; ox < L; ox += w) ctx.drawImage(c, ox, Math.round(y)); };
  const parla = (ctx, testo, cx, piede) => {                          // la nuvoletta di fumetto (come nel gioco), la punta su chi parla
    const w = testo.length * 4 + 5, y = Math.round(piede - 10), x = Math.max(2, Math.min(L - w - 2, Math.round(cx - w / 2)));
    R(ctx, x - 1, y, w + 2, 9, '#1b1426'); R(ctx, x, y - 1, w, 11, '#1b1426'); R(ctx, x, y, w, 9, '#fbf6e8');
    R(ctx, cx - 1, y + 10, 3, 1, '#1b1426'); R(ctx, cx, y + 11, 1, 1, '#1b1426'); R(ctx, cx - 1, y + 9, 3, 1, '#fbf6e8'); R(ctx, cx, y + 10, 1, 1, '#fbf6e8');
    scrivi(ctx, testo, x + 3, y + 2, '#1b1426');
  };

  /* ════════ 1 · il terminal ════════ */
  const P = TERMINAL.porta, SUOLO = TERMINAL.suolo;
  // dove sono, al tempo t (in pixel del mondo, la camera a parte)
  const vitoFuori = (t) => -14 + (t - 2) * 92;                       // corre sul piazzale: alla porta (228) a 4,63 s
  const apertura = (t) => (t < 4.15 ? 0 : t < 4.5 ? ease((t - 4.15) / 0.35) : t < 5.3 ? 1 : 1 - ease((t - 5.3) / 0.9));
  const camioX = (t) => 120 - 190 * Math.pow(1 - fra(t, 3.2, 5.6), 2);
  function terminal(ctx, t) {
    const cam = Math.round(18 * ease(t / 9));
    ctx.drawImage(TE.cielo, 0, 0);
    stelle(ctx, it.tempo, 70, 104, 3);
    luna(ctx, 178 - cam * 0.1, 32, 5);
    ripeti(ctx, PI.colline, 40 + cam * 0.2, 58);
    // la torre (un po' più lontana: si sposta meno), la luce rossa in cima
    ctx.drawImage(TE.torre, Math.round(246 - cam * 0.7), 15);
    if (Math.floor(it.tempo * 1.2) % 2 === 0) { R(ctx, 246 - cam * 0.7 + 25, 14, 2, 2, '#ff3a2a'); ctx.fillStyle = 'rgba(255,60,40,0.3)'; ctx.fillRect(Math.round(246 - cam * 0.7 + 23), 13, 6, 4); }
    ctx.drawImage(TE.edificio, -cam, 0);
    porte(ctx, P.x - cam, apertura(t));
    // Vito dentro, di là dal vetro (controluce): rallenta, si ferma, si gira a salutare, poi via
    if (t >= 4.63) {
      ctx.save(); ctx.beginPath(); ctx.rect(0, TERMINAL.vetri.y0, L, TERMINAL.vetri.y1 - TERMINAL.vetri.y0); ctx.clip();
      let vx, img;
      if (t < 5.2) { vx = 228 + 28 * ease((t - 4.63) / 0.57); img = vitoDentro.corsa[Math.floor(t * 16) % 8]; }
      else if (t < 6.65) { vx = 256; img = vitoDentro.fermo; }
      else if (t < 7.9) { vx = 256; img = vitoDentro.saluta[Math.floor(t * 5) % 2]; }
      else { vx = 256 + (t - 7.9) * 80; img = vitoDentro.corsa[Math.floor(t * 16) % 8]; }
      ctx.drawImage(img, Math.round(vx - 15 - cam), SUOLO - 30);
      ctx.fillStyle = 'rgba(255,236,200,0.16)';                                                   // il vetro davanti: i riflessi obliqui
      for (const rx of [190, 236, 300]) { ctx.beginPath(); ctx.moveTo(rx - cam, TERMINAL.vetri.y0); ctx.lineTo(rx + 6 - cam, TERMINAL.vetri.y0); ctx.lineTo(rx - 8 - cam, SUOLO); ctx.lineTo(rx - 14 - cam, SUOLO); ctx.fill(); }
      ctx.restore();
    }
    // le araucarie e i lampioni a due bracci
    for (const ax of [6, 334]) ctx.drawImage(TE.araucaria, Math.round(ax - 22 - cam), SUOLO - 76);
    const LAMPIONI = [92, 196, 300];
    for (const lx of LAMPIONI) ctx.drawImage(TE.lampione, Math.round(lx - 10 - cam), 82);
    // il piazzale (le lastre), il cordolo, la strada, le strisce pedonali
    R(ctx, 0, SUOLO, L, 4, '#34323f'); for (let x = -cam % 12; x < L; x += 12) R(ctx, x, SUOLO, 1, 4, '#2a2834');
    R(ctx, 0, SUOLO + 4, L, 1, '#6a6878'); R(ctx, 0, SUOLO + 5, L, A - SUOLO - 5, '#1c1c26');
    for (let x = 150; x < 196; x += 6) R(ctx, x - cam, SUOLO + 6, 3, 12, '#6a6a78');
    // Vito fuori, di corsa
    if (t >= 2 && t < 4.63) ctx.drawImage(vitoCorsa[Math.floor(t * 16) % 8], Math.round(vitoFuori(t) - 15 - cam), SUOLO - 30);
    // la ringhiera gialla sul bordo del marciapiede (aperta davanti alle strisce)
    for (let x = 0; x < TERMINAL.W; x++) { if (x > 146 && x < 200) continue; const sx = x - cam; if (sx < 0 || sx >= L) continue; R(ctx, sx, SUOLO - 2, 1, 1, '#a88a2c'); if (x % 7 === 0) R(ctx, sx, SUOLO - 2, 1, 6, '#7a6424'); }
    // la camioneta: arriva da sinistra con la sirena, inchioda davanti alle strisce
    const cx = camioX(t), lampeggio = Math.floor(it.tempo * 7) % 2;
    if (t > 3.2) {
      const camio = t < 5.8 ? CAMIO.arriva : CAMIO.vuota, x0 = Math.round(cx - cam), y0 = SUOLO + 16 - CAMIONETA.terra;
      ctx.drawImage(camio, x0, y0);
      const b = CAMIONETA.barra;
      R(ctx, x0 + b.x, y0 + b.y - 1, 7, 2, lampeggio ? '#ff5a3a' : '#5a1a18'); R(ctx, x0 + b.x + 7, y0 + b.y - 1, 7, 2, lampeggio ? '#2a3a5a' : '#6a9aff');
      // la luce della sirena sul cemento e sui vetri, rossa e blu
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const lx = x0 + b.x + (lampeggio ? 3 : 10), g = ctx.createRadialGradient(lx, y0 + 4, 2, lx, y0 + 14, 120);
      g.addColorStop(0, lampeggio ? 'rgba(255,50,30,0.5)' : 'rgba(50,90,255,0.5)'); g.addColorStop(0.25, lampeggio ? 'rgba(255,50,30,0.16)' : 'rgba(50,90,255,0.16)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, L, A);
      cerchio(ctx, lx, y0 + b.y, 4, lampeggio ? 'rgba(255,90,60,0.5)' : 'rgba(90,130,255,0.5)');
      ctx.restore();
    }
    // i funzionari: scendono, corrono alla porta (quello col megafono ci sbatte contro), l'altro getta il cappello
    if (t >= 5.8) {
      const ua = fra(t, 5.85, 6.55), ax = 168 + 46 * ua, ay = SUOLO + 13 - 13 * ua;
      let imgA = t < 6.55 ? FUNZ.a.corsa[Math.floor(t * 16) % 8] : FUNZ.a.fermo, sx = 1, dxA = 0;
      if (t >= 6.55 && t < 6.85) { sx = 0.7; dxA = 2; }                                        // spiaccicato sul vetro
      if (t >= 6.85 && t < 7.1) dxA = -3 * Math.sin(fra(t, 6.85, 7.1) * Math.PI);              // rimbalza indietro
      if (t >= 9.6) imgA = FUNZ.a.basso;                                                       // abbassa il megafono
      ctx.save(); ctx.translate(Math.round(ax + dxA - cam), Math.round(ay)); ctx.scale(sx, 1); ctx.drawImage(imgA, -15, -30); ctx.restore();
      if (t >= 6.55 && t < 7.0) for (let k = 0; k < 3; k++) { const an = it.tempo * 8 + k * 2.1; R(ctx, ax - cam + Math.cos(an) * 5, ay - 24 + Math.sin(an) * 2, 1, 1, '#fff6c0'); }   // le stelline del botto
      if (t >= 5.9 && t < 7.6) parla(ctx, tr('FERMO, FIGLIOLO!', 'PARE, MIJO!'), Math.round(ax - cam + 4), Math.round(ay - 24));
      if (t >= 6) {
        const ub = fra(t, 6.05, 6.9), bx = 174 + 26 * ub, by = SUOLO + 14 - 14 * ub;
        let imgB = t < 6.9 ? FUNZ.b.corsa[Math.floor(t * 16 + 3) % 8] : FUNZ.b.fermo, saltello = 0;
        if (t >= 7.6 && t < 8.0) imgB = FUNZ.b.su;
        else if (t >= 8.0 && t < 8.3) imgB = FUNZ.b.giu;
        else if (t >= 8.3) { imgB = FUNZ.b.senza; if (t < 8.9) saltello = -Math.abs(Math.sin((t - 8.3) * Math.PI * 3.3)) * 3; }   // pesta i piedi
        ctx.drawImage(imgB, Math.round(bx - 15 - cam), Math.round(by - 30 + saltello));
        // il cappello: sbattuto per terra con forza, rimbalza, resta lì (un po' di polvere)
        if (t >= 8.0) {
          const u = fra(t, 8.0, 8.16), r = fra(t, 8.16, 8.42);
          const gx = bx + 4 + 6 * u + 4 * r, gy = t < 8.16 ? by - 28 + 28 * u * u : by - 4 * Math.sin(r * Math.PI);
          ctx.drawImage(gorra, Math.round(gx - 4 - cam), Math.round(gy - 4));
          if (t > 8.16 && t < 8.7) for (let k = 0; k < 6; k++) { const q = fra(t, 8.16, 8.7), dx = (k - 2.5) * (2 + q * 5); R(ctx, gx - cam + dx, by - 1 - q * 4 * (1 - Math.abs(k - 2.5) / 3), 1, 1, `rgba(200,190,170,${(0.7 * (1 - q)).toFixed(2)})`); }
        }
        if (t >= 8.6 && t < 10.4) parla(ctx, tr('CI E SCAPPATO!', 'SE NOS VOLO!'), Math.round(bx - cam - 2), Math.round(by - 26));
      }
    }
    // le luci dei lampioni: le teste al sodio, il cono, la pozza sul piazzale
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const lx of LAMPIONI) for (const dx of [-8, 8]) {
      const hx = lx + dx - cam, hy = 87;
      ctx.fillStyle = 'rgba(255,184,96,0.06)'; ctx.beginPath(); ctx.moveTo(hx - 2, hy); ctx.lineTo(hx + 2, hy); ctx.lineTo(hx + 16, SUOLO + 6); ctx.lineTo(hx - 16, SUOLO + 6); ctx.fill();
      cerchio(ctx, hx, hy, 5, 'rgba(255,184,96,0.12)'); cerchio(ctx, hx, hy, 2.5, 'rgba(255,214,150,0.4)');
      ctx.fillStyle = 'rgba(255,170,90,0.1)'; ctx.fillRect(hx - 14, SUOLO, 28, 5);
    }
    ctx.restore();
    for (const lx of LAMPIONI) for (const dx of [-8, 8]) R(ctx, lx + dx - cam - 1, 86, 3, 2, '#fff2d0');
    // i suoni a tempo
    if (evento('porteApre', t, 4.15)) suoni.porte();
    if (evento('frenata', t, 4.7)) suoni.frenata();
    if (evento('porteChiude', t, 5.3)) suoni.porte();
    if (evento('megafono', t, 5.9)) suoni.voce(7, 'megafono', 140);
    if (evento('botto', t, 6.55)) suoni.botto();
    if (evento('cappello', t, 8.25)) suoni.cappello();
    if (evento('lamento', t, 8.6)) suoni.voce(6, 'grido', 115);
    for (const q of [2.2, 2.55, 2.9, 3.25, 3.6, 3.95, 4.3]) if (evento('passo' + q, t, q)) suoni.passo(0.05);
  }

  /* ════════ 2 · il gate ════════ */
  const portaAereo = (() => { const [px, py] = aGate.punto(10.8, 0); return [57 + px, 48 + py]; })();
  const PASSEGGERI = [
    { col: { capelli: '#2a1a14', pelle: '#c99070', maglia: '#c8327a', sotto: '#3a3e5a' }, t0: -1.8 },
    { col: { capelli: '#c8c8c8', pelle: '#d8a080', maglia: '#e8e0c8', sotto: '#6a5a4a' }, t0: -0.3 },
    { col: { capelli: '#141418', pelle: '#e8b896', maglia: '#3a8a5a', sotto: '#4a5a8a' }, t0: 1.2 },
  ];
  const VITO_MINI = { capelli: '#4a2c1c', pelle: '#f2c6a6', maglia: '#9099aa', sotto: '#262b3b', gambe: '#e0b494', lunghi: true };
  const GOCCE = Array.from({ length: 46 }, (_, i) => ({ x: Math.floor(h2(i, 61) * L), y: 34 + Math.floor(h2(i, 62) * 104), v: h2(i, 63) < 0.3 ? 6 + h2(i, 64) * 10 : 0, f: h2(i, 65) }));
  function gate(ctx, t) {
    ctx.drawImage(GA.fuori, 0, 0);
    // i pali dei fari del piazzale, col bagliore nella pioggerella e il riflesso sul bagnato
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const fx of [26, 232]) {
      ctx.fillStyle = 'rgba(255,200,130,0.05)'; ctx.beginPath(); ctx.moveTo(fx - 3, 42); ctx.lineTo(fx + 3, 42); ctx.lineTo(fx + 40, GATE.davanzale); ctx.lineTo(fx - 40, GATE.davanzale); ctx.fill();
      cerchio(ctx, fx, 41, 12, 'rgba(255,190,120,0.06)'); cerchio(ctx, fx, 41, 6, 'rgba(255,214,160,0.18)');
      for (let y = 112; y < GATE.davanzale; y += 2) { ctx.fillStyle = 'rgba(255,190,120,0.07)'; ctx.fillRect(fx - 2 + Math.round(Math.sin(y * 0.7 + it.tempo * 3)), y, 4, 1); }
    }
    ctx.restore();
    for (const fx of [26, 232]) { R(ctx, fx, 42, 1, GATE.orizzonte - 42, '#1e1e2c'); R(ctx, fx - 3, 39, 7, 3, '#fff0c8'); }
    // la pioggerella di là (dietro l'aereo)
    for (let i = 0; i < 60; i++) { const x = (h2(i, 71) * 400 + it.tempo * -40) % 400, y = ((h2(i, 72) * 160 + it.tempo * 150) % 130) + 14; if (x >= 0) { R(ctx, x, y, 1, 3, 'rgba(160,180,220,0.18)'); } }
    // l'aereo al finger, col riflesso sul cemento bagnato (a strisce che tremano)
    for (let y = 0; y < riflessoGate.height; y += 2) ctx.drawImage(riflessoGate, 0, y, riflessoGate.width, 2, 57 + Math.round(Math.sin(y * 0.4 + it.tempo * 2)), 131 + y - 1, riflessoGate.width, 2);
    ctx.drawImage(aereoGate, 57, 48);
    luciAereo(ctx, aGate, 57, 48, it.tempo);
    // il finger, e dentro (di là dai vetri) la fila che sale: per ultimo Vito di corsa
    const fg = finger(ctx, portaAereo, it.tempo);
    const fila = PASSEGGERI.map((p) => ({ col: p.col, q: 1 - (t - p.t0) / 3.6 }));
    if (t > 6.2) fila.push({ col: VITO_MINI, q: 1.05 - (t - 6.2) / 2, corre: true });
    ctx.save(); fg.vetro(ctx);
    for (const p of fila.sort((a, b) => b.q - a.q)) {
      if (p.q < 0.02 || p.q > 1.1) continue;
      const d = fg.dove(p.q), h = Math.max(6, Math.round(d.alto));
      omino(ctx, d.x, d.piede, h, p.col, it.tempo * (p.corre ? 3 : 1.6), -1);
    }
    ctx.restore();
    // la pioggia davanti
    for (let i = 0; i < 50; i++) { const x = (h2(i, 81) * 400 + it.tempo * -55) % 400, y = ((h2(i, 82) * 160 + it.tempo * 190) % 130) + 14; if (x >= 0) R(ctx, x, y, 1, 4, 'rgba(180,200,235,0.28)'); }
    // dentro: i montanti, il davanzale, le sedie; le gocce sul vetro (qualcuna scivola)
    ctx.drawImage(GA.dentro, 0, 0);
    for (const g of GOCCE) {
      const y = g.v ? (g.y + it.tempo * g.v) % 110 + 34 : g.y;
      if (GATE.montanti.some((m) => g.x >= m && g.x < m + 5) || Math.abs(y - GATE.traverso - 1) < 3) continue;
      R(ctx, g.x, y, 1, 1, 'rgba(200,215,240,0.55)'); if (g.f > 0.6) R(ctx, g.x, y - 1, 1, 1, 'rgba(255,255,255,0.4)');
      if (g.v) R(ctx, g.x, y - 6, 1, 5, 'rgba(180,200,235,0.14)');
    }
    tabellone(ctx, 120, 40, it.tempo);
    // Vito di spalle col naso sul vetro (il fiato appanna), poi via di corsa
    const vx = t < 5.2 ? 92 : 92 + Math.pow(t - 5.2, 2) * 900;
    if (vx < L + 20) {
      const fiato = 0.1 + 0.07 * Math.sin(it.tempo * 2.2);
      if (t < 5.2) { ctx.fillStyle = `rgba(210,220,240,${fiato.toFixed(3)})`; for (let j = -5; j <= 5; j++) { const w = Math.round(Math.sqrt(25 - j * j) * 1.8); ctx.fillRect(vx - w, 124 + j, w * 2 + 1, 1); } }
      ctx.drawImage(vitoSchiena, Math.round(vx - 14), 124 + (t >= 5.2 ? Math.round(Math.sin(t * 30)) : 0));
    }
    if (evento('dindon', t, 0.8)) suoni.dindondan();
    if (evento('annuncio', t, 2.0)) suoni.voce(16, 'altoparlante', 190);
    if (evento('via', t, 5.25)) suoni.passo(0.12);
  }

  /* ════════ 3 · il decollo: la pista ════════ */
  const xAereo = (t) => (t < 2.4 ? 40 + t * 30 : t < 3.4 ? 112 : t < 6.2 ? 112 + 48 * ease((t - 3.4) / 2.8) : 160 + (t - 6.2) * 6);
  const corsaPista = (t) => (t < 3.4 ? 0 : t < 6.2 ? 387.7 * Math.pow((t - 3.4) / 2.8, 2.6) : 387.7 + 360 * (t - 6.2));
  const velPista = (t) => (t < 3.4 ? 0 : t < 6.2 ? 360 * Math.pow((t - 3.4) / 2.8, 1.6) : 360);
  const beccheggio = (t) => 9 * ease(fra(t, 6.2, 6.8));
  const quota = (t) => (t < 6.6 ? 0 : 30 * (t - 6.6) ** 2 + 12 * (t - 6.6));
  function pista(ctx, t) {
    const s = corsaPista(t), v = velPista(t), h = quota(t), giu = h * 0.45;
    ctx.drawImage(TE.cielo, 0, 0);
    stelle(ctx, it.tempo, 60, 96, 7);
    luna(ctx, 60, 34, 5);
    ripeti(ctx, PI.colline, s * 0.03, 58 + giu * 0.15);
    ctx.drawImage(PI.terminal, Math.round(150 - s * 0.08), Math.round(68 + giu * 0.2));
    const oriz = 98 + giu * 0.3;
    for (let x = -((s * 0.15) % 9); x < L; x += 9) R(ctx, x, oriz, 1, 1, Math.floor((x + s * 0.15) / 9) % 3 ? '#e8e4d8' : '#8ab4ff');
    R(ctx, 0, oriz + 1, L, A, '#121826');
    for (let x = 0; x < L; x += 2) if (h2(Math.floor((x + s * 0.4) / 2), 3) < 0.3) R(ctx, x, oriz + 4 + Math.floor(h2(x, 4) * 20) + giu * 0.2, 2, 1, '#18202e');
    // la pista: l'asfalto, le luci del bordo di là, la mezzeria, le luci del bordo di qua (con la scia, veloci)
    const yp = 124 + giu;
    R(ctx, 0, yp, L, 12, '#262632'); R(ctx, 0, yp, L, 1, '#34343f'); R(ctx, 0, yp + 12, L, 1, '#1a1a24');
    const scia = Math.min(30, v * 0.05);
    const luci = (passo, f, y, w, col, alone) => {
      for (let x = -(((s * f) % passo) + passo) % passo; x < L + passo; x += passo) {
        if (scia > 1) for (let k = 1; k <= 4; k++) { ctx.globalAlpha = 0.18; R(ctx, x + k * scia / 4, y, w, w, col); }
        ctx.globalAlpha = 1; R(ctx, x, y, w, w, col);
        if (alone) { ctx.fillStyle = alone; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, w + 2, w + 2); }
      }
      ctx.globalAlpha = 1;
    };
    luci(20, 0.85, yp - 1, 1, '#f4f0e0');
    for (let x = -((s * 0.92) % 16); x < L; x += 16) R(ctx, x, yp + 6, 7 + Math.min(10, scia * 0.3), 1, '#c8c8d0');
    luci(30, 1.0, yp + 12, 2, '#fff8e8', 'rgba(255,240,200,0.18)');                        // e quelle del bordo di qua, più grandi
    // l'aereo: rulla, frena coi motori su di giri, corre, alza il muso, si stacca (e tira su il carrello)
    const g = Math.round(beccheggio(t)), spr = (t < 7.3 ? medio.ruote : medio.senza)[g];
    const [ax, ay] = spr.punto(48, 12.6), x0 = Math.round(xAereo(t) - ax), y0 = Math.round(yp + 6 - h * 0.55 - ay);
    if (t > 3) {                                                       // il fascio dei fari d'atterraggio sulla pista
      const [lx, ly] = spr.punto(12.6, 5.6);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,250,220,0.08)';
      ctx.beginPath(); ctx.moveTo(x0 + lx, y0 + ly); ctx.lineTo(L + 40, yp - 4 + giu * 0.2); ctx.lineTo(L + 40, yp + 16); ctx.fill(); ctx.restore();
    }
    ctx.drawImage(spr.tela, x0, y0);
    luciAereo(ctx, spr, x0, y0, it.tempo, { atterraggio: t > 3 && t < 7.6 });
    // le luci blu della via di rullaggio, vicine, davanti
    R(ctx, 0, yp + 13, L, A, '#0e1420');
    luci(46, 1.25, 150 + giu, 2, '#4a7aff', 'rgba(70,120,255,0.25)');
    if (evento('carrello', t, 7.3)) suoni.carrello();
  }

  /* ════════ 3 · il decollo: l'altopiano, la cresta, la valle ════════ */
  const chioma = (xx) => {                                             // quanto sale il bosco sulla cresta: chiome tonde che si toccano
    let h = 0;
    for (let k = Math.floor(xx / 8) - 1; k <= Math.floor(xx / 8) + 1; k++) {
      if (h2(k, 11) < 0.12) continue;                                     // una radura
      const cx = k * 8 + h2(k, 9) * 4, r = 3.2 + h2(k, 10) * 2.6, d = xx - cx;
      if (Math.abs(d) < r) h = Math.max(h, Math.round(Math.sqrt(r * r - d * d) * 1.05 + r * 0.5 + (Math.abs(d + r * 0.4) < r * 0.4 ? 1 : 0)));
    }
    return h;
  };
  const cresta = (t) => (t < 3.0 ? A + 4 : t < 3.45 ? A + 4 - (A - 26) * ease((t - 3.0) / 0.45) : t < 3.6 ? 30 : 30 + 128 * ease((t - 3.6) / 0.75));
  function valle(ctx, t) {
    if (t < 3.55) {                                                    // l'altopiano di Rionegro sotto la luna
      ctx.drawImage(cieloValle, 0, 0);
      stelle(ctx, it.tempo, 70, 60, 13);
      luna(ctx, 250, 30, 5);
      ripeti(ctx, orizzonteCampagna, t * 3, 54);
      let y = 66;
      STRISCE.forEach((st, k) => {
        ripeti(ctx, st.tela, t * 40 * st.s + 100, y);
        const velo = 0.42 * (1 - k / STRISCE.length);                     // la foschia di luna verso l'orizzonte
        if (velo > 0.02) { ctx.fillStyle = `rgba(52,62,104,${velo.toFixed(2)})`; ctx.fillRect(0, y, L, st.h); }
        y += st.h - 1;
      });
      const x0 = Math.round(110 + t * 12), y0 = Math.round(66 - t * 5);
      ctx.drawImage(piccolo.tela, x0, y0); luciAereo(ctx, piccolo, x0, y0, it.tempo);
    } else {                                                           // la valle di Aburrá, accesa
      const u = t - 3.55, pan = u * 5;
      ctx.drawImage(cieloValle, 0, 0);
      stelle(ctx, it.tempo, 70, 60, 13);
      luna(ctx, 250, 30, 5);
      const fattori = [0.15, 0.3, 0.55, 0.8];
      montiNotte.forEach((m, q) => ripeti(ctx, m, X0 + pan * fattori[q], 112 - ORIZ));
      ctx.save(); ctx.globalCompositeOperation = 'lighter';                // il bagliore della città sul fondovalle
      const g = ctx.createLinearGradient(0, 84, 0, 156); g.addColorStop(0, 'rgba(255,140,60,0)'); g.addColorStop(1, 'rgba(255,140,60,0.24)');
      ctx.fillStyle = g; ctx.fillRect(0, 84, L, 72); ctx.restore();
      ripeti(ctx, cittaNotte, 300 + pan * 1.1, 156 - 162);
      // il Metro sul viadotto della linea A (come all'alba nella scena iniziale): piccolo, coi finestrini accesi
      const vy = 146, vo = pan * 1.25;
      R(ctx, 0, vy, L, 1, '#141630'); for (let x = -((vo % 22) + 22) % 22; x < L; x += 22) R(ctx, x, vy + 1, 1, 6, '#141630');
      const tx = ((150 + u * 26 - vo) % 520 + 520) % 520 - 100;
      for (let i = 0; i < 3; i++) { R(ctx, tx + i * 13, vy - 3, 12, 3, '#5a5a82'); R(ctx, tx + i * 13, vy - 3, 12, 1, '#8a8ab0'); for (let k = 1; k < 11; k += 2) R(ctx, tx + i * 13 + k, vy - 2, 1, 1, '#fff0b8'); }
      R(ctx, tx + 38, vy - 2, 1, 1, '#fff6d8');
      // la Guayabal: la fila dei lampioni al sodio e le macchine (fari bianchi, luci rosse) che vanno e vengono
      const gy = 152, off = pan * 1.3;
      for (let x = -((off % 5) + 5) % 5; x < L; x += 5) R(ctx, x, gy, 1, 1, '#ffb050');
      for (let k = 0; k < 14; k++) { const dir = k % 2 ? 1 : -1, x = ((h2(k, 5) * 400 + dir * it.tempo * (20 + h2(k, 6) * 14) - off) % 400 + 400) % 400 - 40; R(ctx, x, gy + 1, 2, 1, dir > 0 ? '#fff4d8' : '#ff4030'); }
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,150,70,0.07)'; ctx.fillRect(0, 140, L, 18); ctx.restore();
      // l'aereo visto da dietro che vira sopra la valle (davanti alla luna) e si allontana
      const k = fra(t, 3.7, 9), sx = 262 - 112 * k, sy = 40 + 58 * k, ap = 5 + 30 * Math.pow(1 - k, 1.5);
      daDietro(ctx, sx, sy, ap, 0.42 * Math.sin(k * 2.6 + 0.4), it.tempo);
    }
    // la cresta: sale da sotto, copre tutto (si passa sopra), scende e resta davanti; sopra il bosco controluce, le
    // chiome tonde dei robles (e dei sietecueros, con qualche fiore preso dalla luna)
    const yc = cresta(t);
    if (yc < A + 2) {
      const off = t < 3.55 ? 0 : (t - 3.55) * 8;
      for (let x = 0; x < L; x++) {
        const xx = Math.round(x + off), prof = yc + Math.round(5 * Math.sin(xx * 0.03) + 3 * Math.sin(xx * 0.091 + 1));
        const top = prof - chioma(xx), fiore = h2(Math.floor((xx + 2) / 8), 12) < 0.25 && h2(xx, 13) < 0.35;
        R(ctx, x, top, 1, A - top, '#06080f');
        R(ctx, x, top, 1, 1, fiore ? '#8a5ab0' : '#2a3456');
      }
    }
  }

  /* ════════ 4 · sopra le nuvole, poi Roma ════════ */
  function sopraNuvole(ctx, t) {
    ctx.drawImage(cieloLuna, 0, 0);
    stelle(ctx, it.tempo, 110, 90, 17);
    luna(ctx, 252, 42, 9, 1.4);
    ripeti(ctx, pavimento, t * 6, 114);
    for (const n of MARE_NUVOLE) ripeti(ctx, n.img, t * n.v + n.y * 3, n.y);
    // il riflesso della luna sulle cime (una scia chiara)
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(190,205,255,0.06)'; ctx.beginPath(); ctx.moveTo(240, 84); ctx.lineTo(264, 84); ctx.lineTo(300, A); ctx.lineTo(200, A); ctx.fill(); ctx.restore();
    // l'aereo piccolo che attraversa lo schermo, con le scie bianche
    const x0 = Math.round(-60 + t * 62), y0 = Math.round(60 + Math.sin(t * 0.8) * 1.5);
    const [ex, ey] = minuscolo.punto(100, -1);
    for (let k = 0; k < 70; k++) { ctx.fillStyle = `rgba(220,228,255,${(0.32 * (1 - k / 70)).toFixed(3)})`; ctx.fillRect(x0 + Math.round(ex) - k, y0 + Math.round(ey) + 3, 1, 1); ctx.fillRect(x0 + Math.round(ex) - k - 2, y0 + Math.round(ey) + 5, 1, 1); }
    ctx.drawImage(minuscolo.tela, x0, y0); luciAereo(ctx, minuscolo, x0, y0, it.tempo);
  }
  const panRoma = (t) => 470 * ease(t / 8);
  function roma(ctx, t, finale = false) {
    const pan = panRoma(t);
    ctx.drawImage(cieloRoma, 0, 0);
    ripeti(ctx, nuvoleAlba, pan * 0.05 + t * 2, 14);
    cerchio(ctx, 306 - pan * 0.02, 61, 9, 'rgba(255,240,200,0.25)'); cerchio(ctx, 306 - pan * 0.02, 61, 6, '#fff6dc');
    ctx.drawImage(colli, -Math.round(pan * 0.92), 50);
    ctx.drawImage(RO.tela, -Math.round(pan), 59);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';                    // il sole basso da destra: il velo d'oro
    const g = ctx.createLinearGradient(L, 0, 120, 0); g.addColorStop(0, 'rgba(255,190,120,0.18)'); g.addColorStop(1, 'rgba(255,190,120,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 40, L, A - 40); ctx.restore();
    // l'aereo che scende verso Fiumicino
    if (!finale && t < 9.5) { const x0 = Math.round(-50 + t * 42), y0 = Math.round(92 + t * 1.6); ctx.drawImage(romano.tela, x0, y0); }
    // la scritta grande ROMA
    const a = finale ? 1 : fra(t, 5.2, 6.4);
    if (a > 0) {
      ctx.globalAlpha = a; ctx.drawImage(titolo, Math.round(L / 2 - titolo.width / 2), 17);
      if (!finale) ctx.drawImage(sottotitolo, Math.round(L / 2 - sottotitolo.width / 2), 51);
      ctx.globalAlpha = 1;
    }
  }

  /* ── le bande nere, le scritte ── */
  function bande(ctx) { R(ctx, 0, 0, L, 16, '#05030a'); R(ctx, 0, A - 16, L, 16, '#05030a'); }
  function scritta(ctx, testo, x, y, n, col = '#f4e8d8') {
    const parte = testo.slice(0, Math.max(0, Math.floor(n)));
    scrivi(ctx, parte, x + 1, y + 1, '#05030a'); scrivi(ctx, parte, x, y, col);
  }

  function aggiorna(dt) {
    if (it.finita) return;
    leggiPad();
    it.tempo += dt;
    if (it.salta > 0) it.salta -= dt;
    if (it.uscita) { it.uscita += dt; if (it.uscita > 0.7) chiudi(true); return; }
    if (it.scena < 0) return;
    it.t += dt;
    const sc = SCENE[it.scena], t = it.t;
    // i suoni di ogni inquadratura (e la musica: la papayera dal decollo, lo stornello su Roma)
    if (sc.nome === 'terminal') {
      const vicino = t < 3.2 ? 0.15 + t * 0.05 : t < 9 ? 1 : Math.max(0, 1 - (t - 9) / 1.5);
      Object.assign(suoni, { grilli: 1, vento: 0.3, sirena: t < 1.5 ? 0 : vicino, vicina: t < 3.2 ? 0.2 : 0.9, jet: 0.12, spinta: 0.1, rombo: 0.04, brusio: 0, pioggia: 0 });
      suoni.musica(null);
    } else if (sc.nome === 'gate') {
      Object.assign(suoni, { grilli: 0, sirena: 0, vento: 0.1, jet: 0.25, spinta: 0.15, rombo: 0.08, brusio: 1, pioggia: 1 });
      suoni.musica(null);
    } else if (sc.nome === 'pista') {
      const spinta = t < 2.4 ? 0.22 : t < 3.4 ? 0.22 + 0.78 * fra(t, 2.4, 3.4) : 1;
      Object.assign(suoni, { brusio: 0, pioggia: 0, sirena: 0, jet: 1, spinta, rombo: t < 2.4 ? 0.3 : t < 6.6 ? 0.3 + 0.7 * fra(t, 2.4, 3.6) : 1 - 0.3 * fra(t, 6.6, 8), vento: 0.15 + 0.3 * fra(t, 3.4, 6.2) });
      suoni.musica(t > 6.5 ? 'papayera' : null);
    } else if (sc.nome === 'valle') { Object.assign(suoni, { jet: 0.5, spinta: 0.8, rombo: 0.3, vento: 0.35, brusio: 0, pioggia: 0, sirena: 0, grilli: 0 }); suoni.musica('papayera'); }
    else if (sc.nome === 'nuvole') { Object.assign(suoni, { jet: 0.3, spinta: 0.7, rombo: 0.2, vento: 0.3, brusio: 0, pioggia: 0, sirena: 0, grilli: 0 }); suoni.musica('papayera'); }
    else { Object.assign(suoni, { jet: 0.18, spinta: 0.5, rombo: 0.12, vento: 0.2, brusio: 0, pioggia: 0, sirena: 0, grilli: 0 }); suoni.musica('stornello'); }
    suoni.aggiorna();
    if (it.t >= sc.durata) {
      it.scena++; it.t = 0;
      if (it.scena >= SCENE.length) { it.scena = SCENE.length - 1; it.t = sc.durata; chiudi(false); }
    }
  }
  /* saltata: tutto sfuma; arrivata in fondo: i rumori tacciono e lo stornello resta, piano, sotto il riepilogo */
  function chiudi(saltata) {
    if (it.finita) return;
    it.finita = true; it.fineOra = performance.now();
    removeEventListener('keydown', tasto); removeEventListener('pointerdown', tasto); removeEventListener('touchend', tasto);
    if (saltata) suoni.chiudi(0.8); else suoni.sottofondo();
  }

  function disegna(ctx) {
    ctx.imageSmoothingEnabled = false;
    if (it.finita) {                                                   // finita: l'ultima immagine (Roma con la scritta), sotto il riepilogo
      roma(ctx, SCENE[5].durata, true); ctx.drawImage(corniceScura, 0, 0); bande(ctx);
      if (suoni.attivo) suoni.tick();
      const buio = 1 - (performance.now() - it.fineOra) / 600;
      if (buio > 0) { ctx.fillStyle = `rgba(5,3,10,${Math.min(1, buio)})`; ctx.fillRect(0, 0, L, A); }
      return;
    }
    const n = Math.max(0, it.scena), sc = SCENE[n], t = it.scena < 0 ? 0 : it.t;
    if (sc.nome === 'terminal') terminal(ctx, t);
    else if (sc.nome === 'gate') gate(ctx, t);
    else if (sc.nome === 'pista') pista(ctx, t);
    else if (sc.nome === 'valle') valle(ctx, t);
    else if (sc.nome === 'nuvole') sopraNuvole(ctx, t);
    else roma(ctx, t);
    ctx.drawImage(corniceScura, 0, 0);
    bande(ctx);
    // le dissolvenze tra un'inquadratura e l'altra (tra l'altopiano e la valle no: c'è la cresta)
    let buio = 0;
    if (it.scena > 0) buio = Math.max(0, 1 - t / 0.6);
    if (it.scena >= 0 && n < SCENE.length - 1) buio = Math.max(buio, (t - (sc.durata - 0.6)) / 0.6);
    if (it.scena <= 0) buio = Math.max(buio, 1 - it.tempo / 1.2);      // all'apertura si accende dal nero
    if (it.uscita) buio = Math.max(buio, it.uscita / 0.6);
    if (buio > 0) { ctx.fillStyle = `rgba(5,3,10,${Math.min(1, buio)})`; ctx.fillRect(0, 0, L, A); }
    // la didascalia: dove e quando, battuta a macchina
    if (sc.nome === 'terminal' && it.scena === 0 && t > 1.2 && t < 7.2) {
      ctx.globalAlpha = Math.min(1, (7.2 - t) / 0.5);
      scritta(ctx, 'AEROPUERTO JOSE MARIA CORDOVA', 8, 21, (t - 1.2) * 16); scritta(ctx, 'RIONEGRO  11:48 PM', 8, 29, (t - 3.2) * 14, '#ffc890');
      ctx.globalAlpha = 1;
    }
    // l'annuncio del gate, come un sottotitolo nella banda in basso
    if (sc.nome === 'gate' && t > 2 && t < 6.2 && !it.salta) {
      const s = tr('PASSEGGERI PER ROMA: ULTIMA CHIAMATA, USCITA 7', 'PASAJEROS CON DESTINO A ROMA: ULTIMA LLAMADA, PUERTA 7');
      scritta(ctx, s, Math.round(L / 2 - s.length * 2), A - 11, (t - 2) * 30, '#e8e0f0');
    }
    // aspettando il primo tasto (da sola)
    if (it.scena < 0 && it.tempo > 1 && Math.floor(it.tempo * 1.6) % 2 === 0) { const p = tr('PREMI UN TASTO', 'PULSA UNA TECLA'); scritta(ctx, p, Math.round(L / 2 - p.length * 2), A - 11, 99, '#ffe8c8'); }
    // la scritta per saltare
    if (it.salta > 0 && !it.uscita) { ctx.globalAlpha = Math.min(1, it.salta * 2); const sp = tr('PREMI DI NUOVO PER SALTARE  -  ESC', 'PULSA OTRA VEZ PARA SALTAR  -  ESC'); scritta(ctx, sp, Math.round(L / 2 - sp.length * 2), A - 11, 99, '#ffffff'); ctx.globalAlpha = 1; }
    else if (it.scena >= 0 && !it.uscita && it.tempo < 8 && !(sc.nome === 'gate' && t > 2)) { const e = tr('ESC: SALTA', 'ESC: OMITIR'); scritta(ctx, e, L - e.length * 4 - 4, A - 11, 99, '#7a7090'); }
  }

  return {
    aggiorna, disegna,
    get finita() { return it.finita; },
    /* per le foto e i test: salta a un'inquadratura e a un tempo */
    vai(n = 0, t = 0) { suoni.avvia(); it.scena = Math.max(0, Math.min(SCENE.length - 1, n | 0)); it.t = t; it.eventi = {}; },
    stato: it, SCENE, suoni,
  };
}
