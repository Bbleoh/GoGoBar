/* ════════════════════════════════════════════════════════════════
   LIVELLO 4 · LAS PALMAS, LE STANZE DIPINTE (1-6). A pixel come il resto (contorno scuro, luce dall'alto a sinistra, toni a
   bande), colorato e pieno di cose come un barrio e una vereda di Medellín:
     dipingiStanza(ctx, r, m, nome)  dietro (le case lontane, la fonda, le serre, la finca, la casa dei silleteros, il
                                     burrone), poi i pieni e i piani della stanza (la terra, la pietra, il cemento, le case,
                                     il legno, la lamiera, la plastica), col contorno scuro attorno a dove si sta
     dietroStanza(ctx, r, m, nome)   quel che c'è dietro i muri finti (la nicchia della GoGoldBar nel barrio)
     sopraStanza(ctx, r, m, nome)    i fili sottili contro il cielo (i cavi della luce, i panni stesi, il cavo della garrucha)
     dipingiTerreno(ctx, r, m)       solo i pieni e i piani di una stanza (per le stanze in cima che non hanno il loro dipinto)
   r: il rettangolo della stanza in px; le coordinate dentro una stanza sono in tile della stanza (X(tx), Y(ty)).
   Le finestre si accendono di sera: le luci le mette il livello (LIVELLO.luci), negli stessi posti.
════════════════════════════════════════════════════════════════ */
import { T } from '../motore/mondo.js';
import { CONTORNO, R, h2, scrivi, tono } from './moda.js';
import { palmaCera } from './laspalmas-alto.js';   // la palma de cera (l'albero di Las Palmas: niente pini nel livello)

const casualeH = (a, b, s = 0) => h2(a * 7 + s * 131, b * 13 + s * 71);

/* ── i materiali dei pieni ── */
const ERBA = ['#2e6a2a', '#3e8a32', '#58a83a', '#7cc84a', '#a8e060'];
const TERRA = ['#4a2418', '#6a3420', '#8a4628', '#a65a32', '#c47a44'];
const PIETRA = ['#4a4238', '#6a6052', '#8a7e6a', '#a89a80', '#c8b89a'];
const CEMENTO = ['#5a5852', '#7a7870', '#9a968c', '#b6b2a6', '#d2cec2'];
const ASFALTO = ['#26262c', '#32323a', '#3e3e48', '#4c4c56', '#62626c'];
const FIORI = ['#ff3a6a', '#ffd84a', '#ffffff', '#ff8a2a', '#c84aff', '#ff5a8a', '#f4f0ff', '#ffb0d0'];
const MATTONE = ['#5a2418', '#7a3420', '#9a4a2c', '#b45e36', '#cc7a4c'];
const FACCIATE = ['#e8c840', '#3aa8a0', '#e8683a', '#e86a9a', '#6a8ae8', '#8ac84a', '#f0e8d0', '#c84a4a'];

/* che cosa c'è nella cella (cx, cy) del mondo */
const solido = (m, cx, cy) => m.tipo(cx, cy) === 1 || m.eFinto(cx, cy);
const codice = (m, cx, cy) => m.codice(cx, cy);

/* la terra della montagna (T): l'erba in cima con i ciuffi e i fiorellini, la terra rossa sotto coi sassi e le radici;
   sui fianchi la terra a vista. d = quanto si è sotto la superficie (px) */
function terra(ctx, m, cx, cy) {
  const x0 = cx * T, y0 = cy * T;
  let sopra = 0; for (let k = 1; k <= 3; k++) { if (!solido(m, cx, cy - k) || codice(m, cx, cy - k) !== 'T') break; sopra++; }
  const sx = !solido(m, cx - 1, cy), dx = !solido(m, cx + 1, cy);
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const gx = x0 + x, gy = y0 + y, d = sopra * T + y, n = casualeH(gx, gy), n2 = casualeH(gx >> 2, gy >> 1, 3);
    let col;
    if (sopra === 0 && y < 3 + (n2 < 0.3 ? 1 : 0)) col = ERBA[y === 0 ? (n < 0.3 ? 4 : 3) : y === 1 ? 3 : 2];
    else if (sopra === 0 && y < 5) col = n < 0.5 ? ERBA[1] : TERRA[3];
    else {
      const k = d < 14 ? 3 : d < 30 ? 2 : 1;
      col = TERRA[Math.max(0, Math.min(4, k + (n2 < 0.2 ? -1 : n2 > 0.85 ? 1 : 0)))];
      if (casualeH(gx >> 2, gy >> 2, 9) < 0.06) col = PIETRA[2 + ((gx + gy) & 1)];          // i sassi
      if (casualeH(gx, gy >> 2, 5) < 0.015 && d > 6) col = '#3a2014';                         // le radici
    }
    if (sx && x === 0) col = tono(col, 0.75); if (dx && x === T - 1) col = tono(col, 0.7);
    R(ctx, gx, gy, 1, 1, col);
  }
  if (sopra === 0 && !solido(m, cx, cy - 1)) {                                // i ciuffi d'erba e i fiorellini sopra
    for (let x = 0; x < T; x++) {
      const n = casualeH(x0 + x, y0, 7);
      if (n < 0.35) R(ctx, x0 + x, y0 - 1, 1, 1, ERBA[3]);
      if (n < 0.08) R(ctx, x0 + x, y0 - 2, 1, 1, ERBA[4]);
      if (n > 0.95) { R(ctx, x0 + x, y0 - 2, 1, 1, FIORI[Math.floor(casualeH(x0 + x, 3) * FIORI.length)]); R(ctx, x0 + x, y0 - 1, 1, 1, ERBA[2]); }
    }
  }
}
/* la pietra (K): i muri di pietra a secco delle terrazze e della montagna, sassi irregolari con la malta scura */
function pietra(ctx, m, cx, cy) {
  const x0 = cx * T, y0 = cy * T;
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const gx = x0 + x, gy = y0 + y, fila = Math.floor(gy / 4), sf = (fila % 2) * 3, lx = (gx + sf) % 6, ly = gy % 4;
    const id = Math.floor((gx + sf) / 6) * 31 + fila * 17, giunto = lx === 5 || ly === 3;
    let col = giunto ? '#2e2620' : PIETRA[1 + Math.floor(h2(id, 3) * 3)];
    if (!giunto && ly === 0) col = tono(col, 1.15); if (!giunto && lx === 0) col = tono(col, 1.08);
    if (!giunto && casualeH(gx, gy, 2) < 0.04) col = '#5a8a3a';                                // il muschio
    R(ctx, gx, gy, 1, 1, col);
  }
  if (!solido(m, cx, cy - 1)) { R(ctx, x0, y0, T, 1, PIETRA[4]); for (let x = 0; x < T; x++) if (casualeH(x0 + x, y0, 4) < 0.4) R(ctx, x0 + x, y0 - 1, 1, 1, ERBA[2 + (x & 1)]); }
}
/* il muro liscio (P): l'intonaco bianco delle terrazze, la fascia dipinta azzurra e i fiori dipinti a mano (non ci si
   aggrappa: si vede subito che è liscio, diverso dalla pietra a secco) */
function intonaco(ctx, m, cx, cy) {
  const x0 = cx * T, y0 = cy * T, cima = !solido(m, cx, cy - 1);
  let sopra = 0; for (let k = 1; k < 20 && codice(m, cx, cy - k) === 'P'; k++) sopra++;
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const gx = x0 + x, gy = y0 + y, d = sopra * T + y, n = casualeH(gx, gy, 11);
    let col = n < 0.08 ? '#e4dccc' : '#f4eee2';
    if (d >= 4 && d < 7) col = '#3a8ad8'; else if (d === 7) col = '#2a6ab0';                    // la fascia azzurra
    if (x === 0 && !solido(m, cx - 1, cy)) col = '#ffffff';
    if (x === T - 1 && !solido(m, cx + 1, cy)) col = '#c8c0b0';
    R(ctx, gx, gy, 1, 1, col);
  }
  if ((cy * 3 + cx) % 3 === 1 && sopra > 0) {                                                   // un fiore dipinto
    const fx = x0 + 3, fy = y0 + 3, c = FIORI[(cy + cx) % FIORI.length];
    R(ctx, fx, fy + 2, 1, 3, '#3a8a3a'); R(ctx, fx - 1, fy, 3, 1, c); R(ctx, fx, fy - 1, 1, 3, c); R(ctx, fx, fy, 1, 1, '#ffd84a');
  }
  if (cima) { R(ctx, x0, y0, T, 2, '#c8c0b0'); R(ctx, x0, y0, T, 1, '#e8e0d0'); }                // il cordolo in cima
}
/* il cemento (S) e l'asfalto (A) */
function cemento(ctx, m, cx, cy) {
  const x0 = cx * T, y0 = cy * T, cima = !solido(m, cx, cy - 1);
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const gx = x0 + x, gy = y0 + y, n = casualeH(gx, gy, 6);
    let col = cima && y === 0 ? CEMENTO[4] : cima && y < 3 ? CEMENTO[3] : CEMENTO[n < 0.2 ? 1 : 2];
    if (gx % 24 === 0 && y > 0) col = CEMENTO[1];
    R(ctx, gx, gy, 1, 1, col);
  }
}
function asfalto(ctx, m, cx, cy) {
  const x0 = cx * T, y0 = cy * T, cima = !solido(m, cx, cy - 1);
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const gx = x0 + x, gy = y0 + y, n = casualeH(gx, gy, 8);
    let col = cima && y === 0 ? ASFALTO[4] : ASFALTO[n < 0.15 ? 1 : n > 0.9 ? 3 : 2];
    if (cima && y === 2 && (gx >> 3) % 3 !== 0) col = '#e8d070';                            // la riga gialla sul bordo
    R(ctx, gx, gy, 1, 1, col);
  }
}
/* i piani: legno (j), lamiera (e), plastica delle serre (i) */
function legno(ctx, m, cx, cy) {
  const x0 = cx * T, y0 = cy * T;
  R(ctx, x0, y0, T, 4, '#9a6a34'); R(ctx, x0, y0, T, 1, '#d09a5c'); R(ctx, x0, y0 + 3, T, 1, '#5a3818');
  if (cx % 2 === 0) R(ctx, x0, y0 + 1, 1, 2, '#6a4422');
  for (let x = 0; x < T; x++) if (casualeH(x0 + x, y0, 3) < 0.2) R(ctx, x0 + x, y0 + 2, 1, 1, '#7a5028');
  R(ctx, x0, y0 + 4, T, 1, 'rgba(16,10,26,0.35)');
}
function lamiera(ctx, m, cx, cy) {
  const x0 = cx * T, y0 = cy * T;
  for (let x = 0; x < T; x++) {
    const g = (x0 + x) % 4, col = g === 0 ? '#c8ced6' : g === 1 ? '#9aa2ac' : g === 2 ? '#7a828c' : '#a8b0ba';
    R(ctx, x0 + x, y0, 1, 3, col); R(ctx, x0 + x, y0 + 3, 1, 1, g < 2 ? '#5a626c' : '#4a525c');
    if (casualeH(x0 + x, y0, 5) < 0.12) R(ctx, x0 + x, y0 + 1, 1, 2, '#a86a3a');                // la ruggine
  }
  R(ctx, x0, y0 + 4, T, 1, 'rgba(16,10,26,0.4)');
}
function plastica(ctx, m, cx, cy) {
  const x0 = cx * T, y0 = cy * T, trave = cx % 4 === 0;
  for (let x = 0; x < T; x++) {
    const gx = x0 + x, onda = Math.round(Math.sin(gx * 0.4) * 0.4);
    R(ctx, gx, y0, 1, 1, '#ffffff'); R(ctx, gx, y0 + 1 + onda, 1, 2, (gx >> 1) % 5 === 0 ? '#f4fbff' : '#d8e8ee');
    R(ctx, gx, y0 + 3, 1, 1, '#a8c0c8');
  }
  if (trave) R(ctx, x0, y0, 2, 5, '#8a5a2a');                                                   // la centina di legno
  R(ctx, x0, y0 + 4, T, 1, 'rgba(200,230,240,0.35)');
}

/* i pieni della stanza: la terra, la pietra, il cemento, l'asfalto; i piani j e i; e il contorno scuro attorno a tutto quello
   su cui si sta (i '&' li dipinge la stanza prima, qui solo il contorno) */
export function dipingiTerreno(ctx, r, m) {
  const c0 = Math.floor(r.x0 / T), c1 = Math.ceil(r.x1 / T), r0 = Math.floor(r.y0 / T), r1 = Math.ceil(r.y1 / T);
  for (let cy = r0; cy < r1; cy++) for (let cx = c0; cx < c1; cx++) {
    const c = codice(m, cx, cy);
    if (c === 'T') terra(ctx, m, cx, cy);
    else if (c === 'K') pietra(ctx, m, cx, cy);
    else if (c === 'P') intonaco(ctx, m, cx, cy);
    else if (c === 'S') cemento(ctx, m, cx, cy);
    else if (c === 'A') asfalto(ctx, m, cx, cy);
    else if (c === 'j') legno(ctx, m, cx, cy);
    else if (c === 'e') lamiera(ctx, m, cx, cy);
    else if (c === 'i') plastica(ctx, m, cx, cy);
  }
  contornoPieni(ctx, m, c0, c1, r0, r1);
}
function contornoPieni(ctx, m, c0, c1, r0, r1) {
  const pieno = (cx, cy) => solido(m, cx, cy);
  for (let cy = r0; cy < r1; cy++) for (let cx = c0; cx < c1; cx++) {
    if (!pieno(cx, cy)) continue;
    const x = cx * T, y = cy * T;
    if (!pieno(cx, cy - 1)) R(ctx, x, y - 1, T, 1, CONTORNO);
    if (!pieno(cx - 1, cy)) R(ctx, x - 1, y, 1, T, CONTORNO);
    if (!pieno(cx + 1, cy)) R(ctx, x + T, y, 1, T, CONTORNO);
    if (!pieno(cx, cy + 1)) R(ctx, x, y + T, T, 1, CONTORNO);
  }
  for (let cy = r0; cy < r1; cy++) for (let cx = c0; cx < c1; cx++) {        // sopra i piani di legno, lamiera, plastica
    if ('jei'.includes(codice(m, cx, cy)) && !pieno(cx, cy - 1)) R(ctx, cx * T, cy * T - 1, T, 1, CONTORNO);
  }
}

/* ════════════════ i pezzi ════════════════ */
const Xs = (r) => (tx) => r.x0 + tx * T, Ys = (r) => (ty) => r.y0 + ty * T;
function linea(ctx, x0, y0, x1, y1, col) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0;
  for (let i = 0; i <= n; i++) { const u = n ? i / n : 0; R(ctx, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, 1, 1, col); }
}
function filo(ctx, x0, y0, x1, y1, cala, col) {                            // un filo che pende (catenaria)
  const n = Math.max(1, Math.abs(x1 - x0));
  for (let i = 0; i <= n; i++) { const u = i / n; R(ctx, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * cala, 1, 1, col); }
}
/* un muro di mattoni a vista (le case del barrio), coi riquadri d'intonaco dipinto qua e là */
function mattoniCasa(ctx, x0, y0, w, h, seme, intonaco = null) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const gx = x0 + x, gy = y0 + y, fila = Math.floor(gy / 3), sf = (fila % 2) * 3, lx = (gx + sf) % 6, ly = gy % 3;
    const id = Math.floor((gx + sf) / 6) * 7919 + fila * 104729;
    let col = lx === 5 || ly === 2 ? '#8a6a58' : MATTONE[1 + Math.floor(h2(id, seme) * 3)];
    if (lx !== 5 && ly === 0) col = tono(col, 1.1);
    R(ctx, gx, gy, 1, 1, col);
  }
  if (intonaco) {                                                          // l'intonaco dipinto su una parte della facciata, che si stacca ai bordi
    const lato = h2(seme, 5) < 0.5, ix0 = lato ? x0 + 1 : x0 + Math.round(w * 0.35), ix1 = lato ? x0 + Math.round(w * 0.7) : x0 + w - 1;
    const iy0 = y0 + 4, iy1 = y0 + h - 1;
    for (let y = iy0; y < iy1; y++) for (let x = ix0; x < ix1; x++) {
      const bordo = Math.min(x - ix0, ix1 - 1 - x, y - iy0, iy1 - y);
      if (bordo < 3 && casualeH(x, y, seme) < 0.5) continue;
      if (casualeH(x >> 2, y >> 2, seme + 7) < 0.06) continue;                // i buchi dove è caduto
      R(ctx, x, y, 1, 1, casualeH(x >> 1, y >> 1, seme + 2) < 0.12 ? tono(intonaco, 0.9) : intonaco);
    }
  }
}
/* una casa intonacata tutta (H: liscia, non ci si aggrappa): l'intonaco pieno e uniforme, sporco in basso, le colature sotto
   le finestre; deve leggersi diverso dal mattone a vista (che invece si prende) */
function casaIntonacata(ctx, x0, y0, w, h, colore, seme, opz = {}) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const gx = x0 + x, gy = y0 + y, n = casualeH(gx >> 1, gy >> 1, seme);
    R(ctx, gx, gy, 1, 1, n < 0.07 ? tono(colore, 0.9) : n > 0.97 ? tono(colore, 1.08) : colore);
  }
  for (let y = 0; y < Math.min(4, h); y++) R(ctx, x0, y0 + h - 1 - y, w, 1, tono(colore, 0.78 + y * 0.05));   // lo sporco in basso
  if (!opz.senzaSoletta) { R(ctx, x0, y0, w, 3, CEMENTO[3]); R(ctx, x0, y0, w, 1, CEMENTO[4]); R(ctx, x0, y0 + 3, w, 1, CEMENTO[1]); }   // la soletta
  for (const f of opz.finestre || []) {
    finestra(ctx, x0 + f[0], y0 + f[1], f[2] || 6, f[3] || 6, f[4]);
    for (let k = 0; k < (f[2] || 6); k += 2) if (casualeH(x0 + f[0] + k, seme) < 0.5) R(ctx, x0 + f[0] + k, y0 + f[1] + (f[3] || 6) + 1, 1, 2 + (k % 3), tono(colore, 0.82));   // le colature
  }
  for (const p of opz.porte || []) porta(ctx, x0 + p[0], y0 + p[1], p[2] || 6, p[3] || 11, p[4] || '#3a7ab0');
  for (const v of opz.vasi || []) { R(ctx, x0 + v[0], y0 + v[1], 4, 3, '#b0522e'); R(ctx, x0 + v[0], y0 + v[1] - 3, 4, 3, '#3a8a3a'); R(ctx, x0 + v[0] + 1, y0 + v[1] - 4, 2, 1, FIORI[v[2] || 0]); }
}
/* il mattone a vista sul fianco di una casa intonacata (&: ci si aggrappa): dove l'intonaco non c'è o è caduto. Una striscia
   larga un tile sul fianco (x0: il suo bordo sinistro), col bordo dell'intonaco strappato verso l'interno (verso: -1 la casa è a
   sinistra, 1 a destra) */
function mattoniVista(ctx, x0, y0, h, verso, seme = 3) {
  mattoniCasa(ctx, x0, y0, T, h, seme);
  for (let y = y0; y < y0 + h; y++) {                                      // il bordo strappato: i mattoni entrano un po' nell'intonaco
    const n = Math.floor(casualeH(y >> 1, seme, 9) * 4);
    for (let k = 1; k <= n; k++) { const x = verso < 0 ? x0 - k : x0 + T - 1 + k; R(ctx, x, y, 1, 1, k === n ? '#6a4a3a' : MATTONE[1 + ((y >> 1) % 3)]); }
  }
}
/* l'animita: la cassetta della Virgen del Carmen dove si riparte (l'inizio di un tratto). Il tettino rosso, la Virgen
   bianca e azzurra, le candele e i fiori; su un palo (sopra = y del piano) o appesa al muro (palo = 0) */
function animita(ctx, x, sopra, palo = 10) {
  const y = sopra - palo - 13;
  if (palo) { R(ctx, x + 3, y + 12, 2, palo + 1, '#5a4a3a'); R(ctx, x + 3, y + 12, 1, palo + 1, '#8a7458'); }
  R(ctx, x - 1, y + 2, 10, 11, CONTORNO); R(ctx, x, y + 3, 8, 9, '#f4f0e8'); R(ctx, x + 1, y + 4, 6, 7, '#2a2a3a');   // la cassetta, il vetro
  R(ctx, x - 2, y, 12, 3, '#c83a3a'); R(ctx, x - 2, y, 12, 1, '#e86a5a'); R(ctx, x - 1, y - 1, 10, 1, CONTORNO);     // il tettino
  R(ctx, x + 3, y + 5, 2, 2, '#f0c8a0'); R(ctx, x + 2, y + 7, 4, 4, '#5a8ad8'); R(ctx, x + 3, y + 7, 2, 4, '#ffffff');   // la Virgen
  R(ctx, x + 1, y + 10, 1, 1, '#ffd84a'); R(ctx, x + 6, y + 10, 1, 1, '#ffd84a');                                    // le candele
  R(ctx, x - 1, y + 12, 2, 1, '#ff6a9a'); R(ctx, x + 7, y + 12, 2, 1, '#ffd84a');                                    // i fiori
}
/* una finestra con la reja di ferro (e il vetro scuro, o la tendina) */
function finestra(ctx, x, y, w = 6, h = 6, tenda = '#e8a0b8') {
  R(ctx, x - 1, y - 1, w + 2, h + 2, '#d8d0c0'); R(ctx, x, y, w, h, '#1e2230');
  R(ctx, x, y, w, 2, tenda); R(ctx, x + 1, y + 2, 1, h - 2, '#30384a');
  for (let k = 1; k < w; k += 2) R(ctx, x + k, y, 1, h, '#2a2228');                           // la reja
  R(ctx, x, y + (h >> 1), w, 1, '#2a2228'); R(ctx, x - 1, y + h + 1, w + 2, 1, '#8a8478');
}
function porta(ctx, x, y, w, h, col) {
  R(ctx, x - 1, y - 1, w + 2, h + 1, '#2a2228'); R(ctx, x, y, w, h, col); R(ctx, x, y, w, 1, tono(col, 1.3));
  for (let k = 2; k < h; k += 3) R(ctx, x + 1, y + k, w - 2, 1, tono(col, 0.8));
  R(ctx, x + w - 2, y + (h >> 1), 1, 1, '#e8d070');
}
/* la casa del barrio (un pieno '&' del gioco): mattoni, la soletta di cemento in cima, le finestre con la reja, la porta,
   i vasi; facciata colorata se c'è intonaco */
function casaBarrio(ctx, x0, y0, w, h, seme, opz = {}) {
  mattoniCasa(ctx, x0, y0, w, h, seme, opz.intonaco || null);
  R(ctx, x0, y0, w, 3, CEMENTO[3]); R(ctx, x0, y0, w, 1, CEMENTO[4]); R(ctx, x0, y0 + 3, w, 1, CEMENTO[1]);   // la soletta
  for (const f of opz.finestre || []) finestra(ctx, x0 + f[0], y0 + f[1], f[2] || 6, f[3] || 6, f[4]);
  for (const p of opz.porte || []) porta(ctx, x0 + p[0], y0 + p[1], p[2] || 6, p[3] || 11, p[4] || '#3a7ab0');
  for (const v of opz.vasi || []) { R(ctx, x0 + v[0], y0 + v[1], 4, 3, '#b0522e'); R(ctx, x0 + v[0], y0 + v[1] - 3, 4, 3, '#3a8a3a'); R(ctx, x0 + v[0] + 1, y0 + v[1] - 4, 2, 1, FIORI[v[2] || 0]); }
}
/* il tanque nero dell'acqua (pieno '&'), coi cerchi e il coperchio */
function tanque(ctx, x0, y0, w, h) {
  R(ctx, x0, y0 + 2, w, h - 2, '#22242c'); R(ctx, x0 + 1, y0 + 2, 2, h - 2, '#3a3e4a');
  for (let y = y0 + 5; y < y0 + h; y += 4) R(ctx, x0, y, w, 1, '#16181e');
  R(ctx, x0 + 2, y0, w - 4, 2, '#2e3240'); R(ctx, x0 + 3, y0, w - 6, 1, '#4a4e5c');
}
/* i gradini di cemento della scalinata (pieni '&'): ogni tile ha quattro gradini veri, lo spigolo chiaro */
function gradino(ctx, x0, y0, w, h) {
  R(ctx, x0, y0, w, h, CEMENTO[2]);
  for (let k = 0; k < 4; k++) { R(ctx, x0 + k * 4, y0 + k * 2, w - k * 4, 1, CEMENTO[4]); }
  R(ctx, x0, y0, w, 1, CEMENTO[4]); R(ctx, x0, y0 + 1, w, 1, CEMENTO[3]);
  for (let y = y0 + 3; y < y0 + h; y += 5) R(ctx, x0, y, w, 1, CEMENTO[1]);
}
/* il tronco dell'eucalipto (pieno '&'): la corteccia che si sfoglia a strisce chiare e scure */
function tronco(ctx, x0, y0, w, h) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const gx = x0 + x, gy = y0 + y, n = casualeH(gx, gy >> 2, 4);
    R(ctx, gx, gy, 1, 1, x === 0 ? '#c8b89a' : x === w - 1 ? '#5a4a3a' : n < 0.3 ? '#e8dcc0' : n < 0.6 ? '#a89070' : '#8a7458');
  }
}
/* una pianta di fiori a ciuffi (crisantemi, astromelie, ortensie): verdi in basso, i fiori sopra */
function ciuffi(ctx, x0, y, w, palette, alto = 5, seme = 1) {
  for (let x = 0; x < w; x++) {
    const gx = x0 + x, a = alto - Math.floor(casualeH(gx, seme) * 2);
    for (let k = 0; k < a; k++) R(ctx, gx, y - k, 1, 1, k < a - 2 ? (gx + k) % 3 ? '#2e6a2a' : '#3e8a32' : (casualeH(gx, k + seme) < 0.6 ? palette[(gx * 3 + seme) % palette.length] : '#3e8a32'));
    if (casualeH(gx, seme + 9) < 0.3) R(ctx, gx, y - a, 1, 1, palette[(gx + seme) % palette.length]);
  }
}
/* un albero di sfondo (eucalipto, aguacate): il fusto, la chioma a palle con la luce da sinistra */
function albero(ctx, x, terra, alto, raggio, verdi, seme = 1) {
  R(ctx, x - 1, terra - alto, 3, alto, '#5a3a24'); R(ctx, x - 1, terra - alto, 1, alto, '#8a6a4a');
  for (let i = 0; i < 9; i++) {
    const a = i * 2.3 + seme, rr = raggio * (0.45 + casualeH(i, seme) * 0.5), cx = x + Math.cos(a) * rr * 1.1, cy = terra - alto - raggio * 0.3 + Math.sin(a) * rr * 0.7;
    const rad = Math.max(3, raggio * 0.55 - (i % 3));
    for (let yy = -rad; yy <= rad; yy++) { const ww = Math.round(Math.sqrt(rad * rad - yy * yy) * 1.15); R(ctx, cx - ww, cy + yy, ww * 2, 1, yy < -rad / 3 ? verdi[2] : yy < rad / 3 ? verdi[1] : verdi[0]); }
  }
}
/* una chioma sola (senza fusto): tante palle di foglie con la luce da sinistra in alto, il bordo frastagliato */
function chioma(ctx, cx, cy, raggio, verdi, seme = 1) {
  for (let i = 0; i < 16; i++) {
    const a = i * 2.39 + seme, rr = raggio * Math.sqrt((i + 0.5) / 16), x = cx + Math.cos(a) * rr * 1.25, y = cy + Math.sin(a) * rr * 0.75;
    const rad = 4 + (i % 3);
    for (let yy = -rad; yy <= rad; yy++) {
      const ww = Math.round(Math.sqrt(rad * rad - yy * yy) * 1.1);
      for (let xx = -ww; xx <= ww; xx++) {
        const l = (-xx - yy * 1.4) / (rad * 1.6) + (casualeH(Math.round(x + xx), Math.round(y + yy), seme) - 0.5) * 0.5;
        R(ctx, x + xx, y + yy, 1, 1, l > 0.45 ? verdi[2] : l > -0.2 ? verdi[1] : verdi[0]);
      }
    }
  }
}
const VERDI = { eucalipto: ['#3a5a4a', '#5a7a5a', '#8aa07a'], aguacate: ['#2a5a2a', '#3e7a32', '#6aa04a'] };
/* il palo della luce di cemento coi trasformatori (i fili li fa sopraStanza) */
function paloLuce(ctx, x, terra, alto) {
  R(ctx, x - 1, terra - alto, 3, alto, '#8a8a84'); R(ctx, x - 1, terra - alto, 1, alto, '#b0b0aa');
  R(ctx, x - 6, terra - alto + 3, 13, 1, '#4a4a48'); R(ctx, x + 2, terra - alto + 8, 4, 6, '#5a6070'); R(ctx, x + 2, terra - alto + 8, 1, 6, '#7a8090');
}
function lampione(ctx, x, terra, alto, verso = 1) {
  R(ctx, x - 1, terra - alto, 2, alto, '#4a4a52'); R(ctx, x, terra - alto, verso * 7, 1, '#4a4a52');
  R(ctx, x + verso * 5 - 1, terra - alto + 1, 4, 2, '#3a3a40'); R(ctx, x + verso * 5, terra - alto + 3, 2, 1, '#fff2c0');
}
/* il cartello verde della strada su due pali */
function cartelloStrada(ctx, x, terra, righe) {
  const w = Math.max(...righe.map((t) => t.length)) * 4 + 5, h = righe.length * 7 + 3, y = terra - 34;
  R(ctx, x + 2, y + h, 1, terra - y - h, '#8a8a90'); R(ctx, x + w - 3, y + h, 1, terra - y - h, '#8a8a90');
  R(ctx, x - 1, y - 1, w + 2, h + 2, CONTORNO); R(ctx, x, y, w, h, '#1e7a4a'); R(ctx, x + 1, y + 1, w - 2, h - 2, '#2a9a5a');
  R(ctx, x + 1, y + 1, w - 2, 1, '#f4f4f0'); R(ctx, x + 1, y + h - 2, w - 2, 1, '#f4f4f0');
  righe.forEach((t, k) => scrivi(ctx, t, x + 3, y + 2 + k * 7 + 1, '#ffffff'));
}
/* le banderitas colorate (tra la fonda e il palo) */
function banderine(ctx, x0, y0, x1, y1, cala) {
  const n = Math.abs(x1 - x0);
  for (let i = 0; i <= n; i++) {
    const u = i / n, x = Math.round(x0 + (x1 - x0) * u), y = Math.round(y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * cala);
    R(ctx, x, y, 1, 1, '#2a2228');
    if (i % 5 === 2) { const c = ['#ffd84a', '#2a6ad8', '#e83a3a', '#ffffff', '#3aa85a'][(i / 5 | 0) % 5]; R(ctx, x - 1, y + 1, 3, 2, c); R(ctx, x, y + 3, 1, 1, c); }
  }
}
/* una silleta di legno coi fiori (appoggiata al muro): il telaio, lo schienale coi fiori a disegno, le cinghie */
function silleta(ctx, x, terra, w, h, seme) {
  const y = terra - h;
  R(ctx, x - 1, y - 1, w + 2, h + 1, CONTORNO); R(ctx, x, y, w, h, '#8a6038');
  for (let yy = y + 1; yy < terra - 3; yy++) for (let xx = x + 1; xx < x + w - 1; xx++) {
    const u = (xx - x) / w, v = (yy - y) / h, cerchio = Math.hypot(u - 0.5, v - 0.42) < 0.22;
    R(ctx, xx, yy, 1, 1, cerchio ? FIORI[(seme + 1) % FIORI.length] : casualeH(xx, yy, seme) < 0.25 ? '#2e7a3a' : FIORI[(Math.floor(xx / 2) + Math.floor(yy / 2) + seme) % FIORI.length]);
  }
  for (let k = 0; k < 3; k++) R(ctx, x + 1 + k * 3, y - 2 - (k % 2), 2, 2, k % 2 ? '#3a9a4a' : FIORI[(seme + k) % FIORI.length]);
  R(ctx, x, terra - 3, w, 1, '#5a3a20'); R(ctx, x + 1, terra - 2, 1, 2, '#5a3a20'); R(ctx, x + w - 2, terra - 2, 1, 2, '#5a3a20');
}
/* una casa lontana del barrio sulla montagna (sfondo, più piccola e velata) */
function casetta(ctx, x, terra, w, h, col, seme) {
  R(ctx, x, terra - h, w, h, col); R(ctx, x, terra - h, w, 1, tono(col, 1.2)); R(ctx, x + w - 1, terra - h, 1, h, tono(col, 0.75));
  R(ctx, x - 1, terra - h - 1, w + 2, 1, tono(col, 0.6));
  for (let fy = terra - h + 3; fy < terra - 3; fy += 5) for (let fx = x + 2; fx < x + w - 2; fx += 4) if (casualeH(fx, fy, seme) < 0.7) R(ctx, fx, fy, 2, 2, casualeH(fx, fy, seme + 1) < 0.25 ? '#ffd890' : '#2a2a3a');
  if (casualeH(x, seme) < 0.5) R(ctx, x + w - 4, terra - h - 3, 3, 3, '#1e2028');                // il tanque sul tetto
}
/* la collina dietro: dal profilo (y in funzione di x, px del mondo) giù fino in fondo alla stanza, verde col retino, più
   scura in basso; sopra ci stanno le case, le serre, gli alberi (niente pezzi staccati: il contorno resta solo sul profilo) */
function collina(ctx, r, profilo, verdi = ['#5a8a4a', '#4a7a40', '#3a6a38', '#2e5a32']) {
  for (let x = r.x0; x < r.x1; x++) {
    const top = Math.round(profilo(x));
    for (let y = Math.max(r.y0, top); y < r.y1; y++) {
      const d = y - top, k = d < 2 ? 0 : d < 10 ? 1 : d < 30 ? 2 : 3, q = (x + y) & 1 ? 0 : (casualeH(x >> 1, y >> 1, 2) < 0.3 ? 1 : 0);
      R(ctx, x, y, 1, 1, verdi[Math.min(3, k + q)]);
    }
  }
}
/* le case del barrio sulla collina: piccole, attaccate, una sopra l'altra come nelle comunas (mattone, qualche facciata
   dipinta, i tanques neri, le finestre), che seguono il profilo */
function barrioSulla(ctx, x0, x1, profilo, seme, densita = 1) {
  for (let x = x0, k = 0; x < x1; k++) {
    const w = 12 + Math.floor(h2(k, seme) * 12), base = Math.round(profilo(x + w / 2)) + 6, h = 12 + Math.floor(h2(k, seme + 1) * 14);
    const mattone = h2(k, seme + 2) < 0.55, col = mattone ? MATTONE[2 + (k % 2)] : FACCIATE[Math.floor(h2(k, seme + 3) * FACCIATE.length)];
    R(ctx, x, base - h, w, h + 8, col); R(ctx, x, base - h, w, 1, tono(col, 1.25)); R(ctx, x + w - 1, base - h, 1, h + 8, tono(col, 0.72));
    if (mattone) for (let y = base - h + 2; y < base + 8; y += 3) R(ctx, x, y, w, 1, tono(col, 0.85));
    R(ctx, x - 1, base - h - 1, w + 2, 1, '#8a8478');                                           // la soletta
    for (let fy = base - h + 3; fy < base - 1; fy += 5) for (let fx = x + 2; fx < x + w - 2; fx += 4) if (h2(fx, fy + seme) < 0.75) R(ctx, fx, fy, 2, 2, h2(fx + 1, fy) < 0.2 ? '#ffd890' : '#2a2a3a');
    if (h2(k, seme + 4) < 0.45) { R(ctx, x + w - 5, base - h - 4, 4, 3, '#1e2028'); R(ctx, x + w - 4, base - h - 5, 2, 1, '#2e3240'); }   // il tanque
    if (h2(k, seme + 5) < 0.3) for (let i = 0; i < w - 2; i += 3) R(ctx, x + 1 + i, base - h - 3, 2, 2, FACCIATE[(i + k) % FACCIATE.length]);   // i panni sul tetto
    x += w - Math.floor(h2(k, seme + 6) * 3) * densita;
  }
}
/* la serra lontana sulla collina: il tunnel bianco a capanna, le righe dei telai */
function serraLontana(ctx, x, base, w, h) {
  for (let i = 0; i < w; i++) { const t = Math.round(Math.min(i, w - 1 - i) / (w / 2) * 3); R(ctx, x + i, base - h - t, 1, h + t, i % 6 === 0 ? '#b8c8d0' : '#e4eef2'); R(ctx, x + i, base - h - t, 1, 1, '#ffffff'); }
  R(ctx, x, base - 1, w, 1, '#a8b8c0');
}
/* il velo di foschia sul dietro (così le cose dove si sta si staccano) */
function velo(ctx, r, col) { ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = col; ctx.fillRect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0); ctx.restore(); }

/* ════════════════ le stanze ════════════════ */
const DIETRO = {
  /* 1 · la fonda: la strada col cartello verde e il lampione, la fonda (due piani, le tegole, il balcone di legno, l'insegna,
     la griglia delle arepas, i tavolini, le banderitas), le case lontane che salgono la montagna */
  fonda(ctx, r, m) {
    const X = Xs(r), Y = Ys(r), terra = Y(18);
    // la montagna dietro, che sale a destra, col barrio che ci si arrampica sopra (velato: è lontano)
    const prof = (x) => terra - 10 - Math.max(0, x - X(22)) * 0.36 - Math.sin(x * 0.03) * 4;
    collina(ctx, r, prof);
    barrioSulla(ctx, X(20), r.x1, (x) => prof(x) - 4, 3);
    for (let k = 0; k < 6; k++) albero(ctx, X(24 + k * 7), prof(X(24 + k * 7)) + 6, 16, 7, VERDI.aguacate, k);
    barrioSulla(ctx, X(26), r.x1, (x) => prof(x) + 26, 9);
    velo(ctx, r, 'rgba(200,210,230,0.34)');
    // la fonda
    const fx = X(9), fw = X(30) - fx, ft = Y(6);
    mattoniCasa(ctx, fx, ft + 10, fw, terra - ft - 10, 3, '#f2ead8');
    R(ctx, fx - 3, ft + 6, fw + 6, 5, '#9a3a24');                                   // le tegole di barro
    for (let x = fx - 3; x < fx + fw + 3; x += 3) { R(ctx, x, ft + 6, 2, 5, '#b8502e'); R(ctx, x, ft + 6, 1, 5, '#d06a3e'); }
    R(ctx, fx - 3, ft + 11, fw + 6, 1, '#5a2014');
    R(ctx, fx + 4, ft + 20, fw - 8, 2, '#3a7a3a'); for (let x = fx + 5; x < fx + fw - 4; x += 3) R(ctx, x, ft + 22, 1, 7, '#c83a3a');   // il balcone: la chambrana
    R(ctx, fx + 4, ft + 29, fw - 8, 2, '#3a7a3a');
    finestra(ctx, fx + 10, ft + 16, 8, 8, '#f0c040'); finestra(ctx, fx + fw - 20, ft + 16, 8, 8, '#e86a8a');
    // l'insegna sopra la tettoia
    const ix = fx + 18, iy = Y(10) - 2;
    R(ctx, ix - 1, iy - 1, 92, 12, CONTORNO); R(ctx, ix, iy, 90, 10, '#f4e8c8'); R(ctx, ix, iy, 90, 2, '#c83a3a'); R(ctx, ix, iy + 8, 90, 2, '#3a7a3a');
    scrivi(ctx, 'FONDA LA LOMA', ix + 19, iy + 3, '#3a2014');
    // sotto la tettoia: il muro, la porta, la vetrina, la griglia
    porta(ctx, fx + 30, Y(13) + 8, 9, terra - Y(13) - 8, '#3a6ab0');
    R(ctx, fx, terra - 6, fw, 6, '#c8402e'); R(ctx, fx, terra - 6, fw, 1, '#e0603e');                       // il zoccolo rosso
    for (const vx of [fx + 6, fx + 50, fx + fw - 30]) { R(ctx, vx, Y(13) + 4, 1, 4, '#2a2228'); R(ctx, vx - 3, Y(13) + 8, 7, 4, '#b0522e'); ciuffi(ctx, vx - 4, Y(13) + 9, 9, ['#ff3a6a', '#ffffff', '#ffd84a'], 4, vx); }   // le materas appese
    for (let k = 0; k < 4; k++) { const vx = fx + 8 + k * 40; R(ctx, vx - 3, ft + 29, 7, 3, '#b0522e'); ciuffi(ctx, vx - 4, ft + 29, 9, ['#e83a3a', '#ff8ad8', '#ffffff'], 4, k); }   // i gerani sul balcone
    R(ctx, X(20), Y(15), 22, 1, '#2a2228'); scrivi(ctx, 'AREPAS DE CHOCOLO', X(14) + 2, Y(14) + 1, '#c83a3a');
    const gx = X(22), gy = terra - 9;                                                // la griglia col carbone
    R(ctx, gx - 1, gy - 1, 18, 11, CONTORNO); R(ctx, gx, gy + 3, 16, 6, '#3a3a40'); R(ctx, gx, gy, 16, 3, '#1e1e24');
    for (let x = gx + 1; x < gx + 15; x += 2) R(ctx, x, gy + 1, 1, 1, casualeH(x, 2) < 0.5 ? '#ff6a2a' : '#ffb03a');
    R(ctx, gx + 2, gy + 9, 1, terra - gy - 9, '#2a2a30'); R(ctx, gx + 13, gy + 9, 1, terra - gy - 9, '#2a2a30');
    // i tavolini e le sedie di plastica
    for (const tx of [X(13), X(27)]) {
      R(ctx, tx, terra - 7, 12, 1, '#e8e4dc'); R(ctx, tx + 5, terra - 6, 2, 6, '#c8c4bc');
      for (const sx of [tx - 5, tx + 13]) { R(ctx, sx, terra - 9, 4, 1, '#e83a3a'); R(ctx, sx, terra - 9, 1, 9, '#e83a3a'); R(ctx, sx, terra - 5, 4, 1, '#e83a3a'); R(ctx, sx + 3, terra - 5, 1, 5, '#c82a2a'); }
    }
    // i pali di legno della tettoia
    for (const px_ of [X(11) + 1, X(27) - 3]) { R(ctx, px_, Y(14), 2, terra - Y(14), '#7a5028'); R(ctx, px_, Y(14), 1, terra - Y(14), '#a87848'); }
    R(ctx, X(18) + 4, Y(14), 1, 6, '#2a2228'); R(ctx, X(18) + 3, Y(14) + 6, 3, 2, '#fff2c0');   // la lampadina
    // la strada: il cartello verde e il lampione
    cartelloStrada(ctx, X(1), terra, ['LAS PALMAS', 'AEROPUERTO', 'JMC  >']);
    lampione(ctx, X(8), terra, Y(18) - Y(9), -1);
    paloLuce(ctx, X(48) + 4, terra, 68);
  },
  /* 2 · le escaleras: le case dietro, più su (velate), la Virgen nella nicchia, il ripiano coi vasi */
  escaleras(ctx, r, m) {
    const X = Xs(r), Y = Ys(r);
    const prof = (x) => Y(24) - (x - r.x0) * 0.5 - Math.sin(x * 0.05) * 5;
    collina(ctx, r, prof);
    for (let k = 0; k < 5; k++) barrioSulla(ctx, r.x0 - 10, r.x1, (x) => prof(x) + k * 30, 20 + k * 7);
    velo(ctx, r, 'rgba(190,200,226,0.38)');
    // la Virgen nella nicchia all'inizio del sentiero (davanti; più in là la tapia dell'orto coi vetri)
    const vx = X(29), vy = Y(5) - 12;
    R(ctx, vx - 1, vy - 1, 9, 12, CONTORNO); R(ctx, vx, vy, 7, 11, '#f4f0e8'); R(ctx, vx + 1, vy + 1, 5, 9, '#5a8ad8'); R(ctx, vx + 2, vy + 2, 3, 2, '#f0c8a0'); R(ctx, vx + 2, vy + 4, 3, 5, '#ffffff');
    R(ctx, vx, vy + 11, 7, 1, '#c83a3a'); R(ctx, vx + 1, vy + 12, 1, Y(5) - vy - 12, '#8a8a84'); R(ctx, vx + 5, vy + 12, 1, Y(5) - vy - 12, '#8a8a84');
    R(ctx, vx - 2, vy + 9, 2, 2, '#ffd84a'); R(ctx, vx + 7, vy + 9, 2, 2, '#ff6a9a');
    paloLuce(ctx, X(37), Y(5), 60);
  },
  /* 3 · los invernaderos: le serre lontane sul pendio (la plastica che luccica), la fila di eucalipti, la finca col corredor */
  invernaderos(ctx, r, m) {
    const X = Xs(r), Y = Ys(r);
    const prof = (x) => Y(19) - (x - r.x0) * 0.12 - Math.sin(x * 0.02) * 6;
    for (let k = 0; k < 12; k++) albero(ctx, X(2 + k * 6), prof(X(2 + k * 6)) + 3, 26 + (k % 3) * 6, 8, VERDI.eucalipto, k + 3);   // gli eucalipti sul crinale
    collina(ctx, r, prof, ['#6a9a4a', '#5a8a42', '#4a7a3a', '#3a6a34']);
    for (let k = 0; k < 10; k++) { const x = X(1 + k * 7), b = prof(x + 20) + 12 + (k % 2) * 10; serraLontana(ctx, x, b, 40, 6); }
    for (let k = 0; k < 9; k++) { const x = X(4 + k * 8), b = prof(x) + 34; for (let s = 0; s < 3; s++) for (let i = 0; i < 44; i += 2) R(ctx, x + i + (s & 1), b + s * 3, 1, 1, FIORI[(k + s) % FIORI.length]); }   // i campi di fiori all'aperto
    velo(ctx, r, 'rgba(210,214,230,0.3)');
    // la finca: muri bianchi, il tetto di tegole, le porte e le finestre blu, il corredor con le colonne e i vasi
    const fx = X(40), fy = Y(21), fw = X(56) - fx;
    R(ctx, fx, fy - 30, fw, 30, '#f4f0e6'); R(ctx, fx, fy - 30, fw, 1, '#ffffff'); R(ctx, fx, fy - 4, fw, 4, '#c8402e');   // il zoccolo rosso
    R(ctx, fx - 6, fy - 38, fw + 12, 8, '#9a3a24'); for (let x = fx - 6; x < fx + fw + 6; x += 3) { R(ctx, x, fy - 38, 2, 8, '#b8502e'); R(ctx, x, fy - 38, 1, 8, '#d06a3e'); }
    R(ctx, fx - 6, fy - 30, fw + 12, 1, '#5a2014');
    porta(ctx, fx + 20, fy - 18, 9, 14, '#2a6ab8'); finestra(ctx, fx + 6, fy - 22, 8, 8, '#2a6ab8'); finestra(ctx, fx + fw - 16, fy - 22, 8, 8, '#2a6ab8');
    for (const cx of [fx - 4, fx + fw + 2]) { R(ctx, cx, fy - 30, 3, 30, '#7a5028'); R(ctx, cx, fy - 30, 1, 30, '#a87848'); }
    for (let k = 0; k < 6; k++) { const vx = fx + 2 + k * 20; R(ctx, vx, fy - 29, 1, 3, '#2a2228'); R(ctx, vx - 2, fy - 26, 5, 3, '#b0522e'); ciuffi(ctx, vx - 3, fy - 27, 7, ['#ff3a6a', '#ffffff', '#ff8a2a'], 4, k); }
    scrivi(ctx, 'FINCA EL ROSAL', fx + 14, fy - 28, '#3a7a3a');
  },
  /* 4 · la silletera: la casa dei silleteros (bahareque bianco, tegole, la chambrana colorata, le porte verdi), le silletas
     appoggiate al muro, le ortensie */
  silletera(ctx, r, m) {
    const X = Xs(r), Y = Ys(r), terra = Y(18);
    // gli eucaliptos e, in mezzo, le palmas de cera più alte
    for (let k = 0; k < 6; k++) if (k % 2) palmaCera(ctx, X(2 + k * 9), terra - 2, 50, k + 7); else albero(ctx, X(2 + k * 9), terra - 2, 34, 10, VERDI.eucalipto, k + 7);
    velo(ctx, r, 'rgba(210,214,230,0.28)');
    const hx = X(3), hw = X(24) - hx;
    R(ctx, hx, terra - 40, hw, 40, '#f6f2e6'); R(ctx, hx, terra - 6, hw, 6, '#2a7a4a');                     // il bahareque, lo zoccolo verde
    R(ctx, hx - 8, terra - 50, hw + 16, 10, '#8a3420'); for (let x = hx - 8; x < hx + hw + 8; x += 3) { R(ctx, x, terra - 50, 2, 10, '#b04a2a'); R(ctx, x, terra - 50, 1, 10, '#c8603a'); }
    R(ctx, hx - 8, terra - 40, hw + 16, 1, '#4a1a10');
    porta(ctx, hx + 50, terra - 20, 10, 20, '#2a8a4a'); finestra(ctx, hx + 20, terra - 30, 10, 10, '#e8c040'); finestra(ctx, hx + 92, terra - 30, 10, 10, '#e8c040');
    for (let x = hx; x < hx + hw; x += 4) { R(ctx, x, terra - 12, 2, 6, ['#e83a3a', '#ffd84a', '#2a6ad8'][(x >> 2) % 3]); } R(ctx, hx, terra - 13, hw, 2, '#2a7a4a');   // la chambrana
    for (const cx of [hx - 6, hx + hw + 3]) { R(ctx, cx, terra - 40, 3, 40, '#7a5028'); R(ctx, cx, terra - 40, 1, 40, '#a87848'); }
    R(ctx, X(14) - 1, terra - 40, 1, 4, '#2a2228'); R(ctx, X(14) - 2, terra - 36, 3, 2, '#fff2c0');   // il bombillo
    scrivi(ctx, 'SILLETEROS DE SANTA ELENA', hx + 16, terra - 47, '#ffffff');
    // le silletas appoggiate al muro e il tavolino col buñuelo
    silleta(ctx, hx + 4, terra, 14, 20, 0); silleta(ctx, hx + 64, terra, 14, 20, 3); silleta(ctx, hx + 112, terra, 16, 22, 5);
    R(ctx, X(11) + 2, terra - 7, 14, 1, '#8a5a2a'); R(ctx, X(11) + 3, terra - 6, 1, 6, '#6a4422'); R(ctx, X(11) + 14, terra - 6, 1, 6, '#6a4422');
    // le ortensie davanti alla casa (azzurre e viola) e i vasi di gerani
    for (let k = 0; k < 6; k++) ciuffi(ctx, X(25) + k * 6, terra, 6, ['#6a8ae8', '#a86ae8', '#c8d8ff'], 6, k);
  },
  /* 5 · las terrazas: i campi di fiori lontani a strisce sulle colline, una casita, gli eucalipti */
  terrazas(ctx, r, m) {
    const X = Xs(r), Y = Ys(r);
    // la collina di fronte terrazzata: le fasce di fiori che seguono il pendio, i muretti, gli eucalipti e una casita
    const prof = (x) => Y(34) - (x - r.x0) * 0.42 - Math.sin(x * 0.025) * 8;
    for (let k = 0; k < 7; k++) albero(ctx, X(4 + k * 11), prof(X(4 + k * 11)) + 4, 24, 8, VERDI.eucalipto, k + 11);
    collina(ctx, r, prof, ['#5a8a4a', '#4a7a40', '#3e6e3a', '#345e34']);
    for (let x = r.x0; x < r.x1; x++) {
      const top = prof(x);
      for (let b = 0; b < 9; b++) {
        const y = Math.round(top + 6 + b * 9 + Math.sin(x * 0.04 + b) * 1.5);
        R(ctx, x, y, 1, 3, [FIORI[b % FIORI.length], '#6aa04a', FIORI[(b + 4) % FIORI.length]][b % 3]); R(ctx, x, y + 3, 1, 1, PIETRA[1]);
      }
    }
    // la casita sul pendio: dal lato a valle la regge lo zoccolo di pietra, giù fino all'erba (niente che pende sul vuoto)
    const cx0 = X(52), cbase = Math.round(prof(X(55))) + 8;
    for (let x = cx0 - 1; x <= cx0 + 22; x++) { const giu = Math.round(prof(x)) + 3; if (giu > cbase) R(ctx, x, cbase, 1, giu - cbase, (x - cx0) % 6 === 0 ? PIETRA[1] : PIETRA[2]); }
    casetta(ctx, cx0, cbase, 22, 14, '#f4eee2', 4); R(ctx, cx0 - 2, cbase - 15, 26, 2, '#a8402a');
    velo(ctx, r, 'rgba(214,214,232,0.34)');
    // la chioma dell'eucalipto sopra il tronco (e i rami che ci arrivano)
    const tx = X(37) + 8, ty = Y(23);
    linea(ctx, tx, ty, tx - 8, ty - 10, '#8a7458'); linea(ctx, tx + 1, ty, tx + 9, ty - 12, '#8a7458'); linea(ctx, tx, ty, tx + 1, ty - 16, '#a89070');
    chioma(ctx, tx, ty - 16, 16, ['#2e5040', '#4a7058', '#7a9a78'], 4);
  },
  /* 6 · la garrucha: il burrone (gli alberi sui fianchi, il torrente in fondo), le torrette di legno */
  garrucha(ctx, r, m) {
    const X = Xs(r), Y = Ys(r);
    // il burrone: la montagna di là dietro, i fianchi che scendono fino al torrente, il bosco sui fianchi, la nebbiolina
    const fondo = Y(28);
    const fianco = (x) => { const u = (x - X(13)) / (X(58) - X(13)); return fondo - Math.max(0, Math.min(1, Math.abs(u - 0.5) * 2.4 - 0.25)) * (fondo - Y(16)); };   // la V del burrone
    for (let x = X(12); x < X(60); x++) for (let y = Math.round(fianco(x)); y < r.y1; y++) { const d = y - fianco(x); R(ctx, x, y, 1, 1, d < 2 ? '#3a5a2e' : (x + y) & 1 ? '#2a3e26' : '#24361f'); }
    // sui fianchi gli aguacates e le palmas de cera che spuntano sopra
    for (let k = 0; k < 18; k++) { const x = X(13 + k * 2.6); if (k % 2) palmaCera(ctx, x, fianco(x) + 4, 22 + (k % 4) * 5, k + 31); else albero(ctx, x, fianco(x) + 4, 14 + (k % 4) * 5, 6, VERDI.aguacate, k + 31); }
    for (let x = X(24); x < X(48); x++) { R(ctx, x, fondo + Math.round(Math.sin(x * 0.1) * 1.5), 1, 2, casualeH(x, 1) < 0.3 ? '#e8f4f8' : '#5a8aa8'); }   // il torrente
    for (let k = 0; k < 7; k++) { const sx = X(25 + k * 3), sy = fondo - 1; R(ctx, sx, sy, 5, 3, PIETRA[2]); R(ctx, sx, sy, 5, 1, PIETRA[4]); }
    velo(ctx, r, 'rgba(180,196,216,0.3)');
    for (let y = fondo - 26; y < fondo + 10; y++) { ctx.fillStyle = `rgba(220,226,236,${(0.25 * Math.sin((y - fondo + 26) / 36 * Math.PI)).toFixed(3)})`; ctx.fillRect(X(16), y, X(56) - X(16), 1); }   // la nebbiolina del torrente
    // le torrette di legno: i pali, il tettuccio, la carrucola in cima
    for (const [tx, base] of [[X(8), Y(18)], [X(62), Y(13)]]) {
      for (const dx of [-4, 4]) { R(ctx, tx + dx, Y(9), 2, base - Y(9), '#7a5028'); R(ctx, tx + dx, Y(9), 1, base - Y(9), '#a87848'); }
      R(ctx, tx - 7, Y(9) - 2, 16, 2, '#6a4422'); R(ctx, tx - 8, Y(9) - 5, 18, 3, '#9aa2ac'); R(ctx, tx - 8, Y(9) - 5, 18, 1, '#c8ced6');
      R(ctx, tx - 1, Y(10) + 2, 4, 4, '#2a2a30'); R(ctx, tx, Y(10) + 3, 2, 2, '#a0a0a8');
      linea(ctx, tx - 4, Y(12), tx + 5, base - 2, '#6a4422'); linea(ctx, tx + 5, Y(12), tx - 4, base - 2, '#6a4422');   // le croci
      R(ctx, tx + 5, Y(9), 1, 3, '#2a2228'); R(ctx, tx + 4, Y(9) + 3, 3, 3, '#c8a050'); R(ctx, tx + 5, Y(9) + 4, 1, 1, '#fff2c0');   // la lanterna sotto il tettuccio
    }
    for (const [x0, y0] of [[X(16) - 2, Y(19)], [X(14), Y(19)]]) { linea(ctx, x0, y0, X(12), y0 + (x0 - X(12)) + 2, '#6a4422'); linea(ctx, x0 + 1, y0, X(12) + 1, y0 + (x0 - X(12)) + 2, '#8a5a2a'); }   // le saette che reggono il pontile dalla sponda
    const cx = X(4), cy = Y(14);                                                     // la tabella di legno sui suoi due pali
    R(ctx, cx + 3, cy + 9, 1, Y(18) - cy - 9, '#6a4422'); R(ctx, cx + 33, cy + 9, 1, Y(18) - cy - 9, '#6a4422');
    R(ctx, cx - 1, cy - 1, 38, 11, CONTORNO); R(ctx, cx, cy, 36, 9, '#b07a3e'); R(ctx, cx, cy, 36, 1, '#d09a5c'); scrivi(ctx, 'GARRUCHA', cx + 3, cy + 2, '#2a1a10');
  },
};

/* i pieni dipinti dalla stanza ('&'): le case, i tanques, i gradini, il tronco; e i muri finti delle case (fintiDipinti) */
const PIENI = {
  fonda(ctx, r) {
    const X = Xs(r), Y = Ys(r);
    casaBarrio(ctx, X(30), Y(13), X(37) - X(30), Y(18) - Y(13), 5, { intonaco: '#3aa8a0', finestre: [[4, 10, 8, 7, '#ffd84a']], porte: [[40, 15, 7, 10, '#e8c040']], vasi: [[20, 17, 2]] });
    casaBarrio(ctx, X(40), Y(9), X(48) - X(40), Y(18) - Y(9), 9, { finestre: [[6, 10, 7, 7, '#e86a9a'], [40, 10, 7, 7, '#9ad0ff'], [26, 36, 8, 8, '#ffd84a']], porte: [[8, 59, 8, 13, '#2a8a4a']], vasi: [[18, 21, 4], [50, 21, 1]] });
    tanque(ctx, X(33), Y(11), 16, 16);
  },
  escaleras(ctx, r) {
    const X = Xs(r), Y = Ys(r);
    for (let k = 0; k < 6; k++) gradino(ctx, X(4 + 2 * k), Y(31 - k), 16, Y(32) - Y(31 - k));
    gradino(ctx, X(16), Y(26), 32, Y(32) - Y(26));
    // le case intonacate (H, lisce) e, sul pozzo, i pezzi di mattoni a vista (&: lì ci si aggrappa)
    casaIntonacata(ctx, X(0), Y(0), X(2) - X(0), Y(29) - Y(0), '#e8c24a', 3, { senzaSoletta: true, finestre: [[5, 40, 6, 7, '#ff8a2a'], [5, 120, 6, 7, '#9ad0ff']] });
    casaIntonacata(ctx, X(2), Y(11), X(16) - X(2), Y(21) - Y(11), '#e8683a', 13, { finestre: [[10, 14, 8, 7, '#ffd84a'], [36, 14, 8, 7, '#9ad0ff'], [70, 40, 8, 7, '#e86a9a']], vasi: [[24, 24, 0], [56, 24, 3]] });
    for (let k = 0; k < 4; k++) { const bx = X(3) + k * 28; R(ctx, bx, Y(21), 3, 3, CEMENTO[1]); R(ctx, bx + 1, Y(21) + 3, 1, 2, CEMENTO[0]); }   // le mensole sotto lo sbalzo
    casaIntonacata(ctx, X(8), Y(7), X(16) - X(8), Y(11) - Y(7), '#3aa8a0', 5, { finestre: [[8, 10, 8, 7, '#ffffff'], [36, 10, 8, 7, '#ffd84a']] });
    casaIntonacata(ctx, X(20), Y(10), X(27) - X(20), Y(32) - Y(10), '#6a8ae8', 17, { finestre: [[22, 34, 8, 8, '#ffffff'], [24, 86, 8, 8, '#ffd84a'], [24, 140, 8, 8, '#e86a9a']], porte: [[34, 162, 10, 14, '#c83a3a']], vasi: [[40, 52, 1], [30, 110, 6]] });
    mattoniVista(ctx, X(15), Y(15), Y(21) - Y(15), -1, 4); mattoniVista(ctx, X(15), Y(7) + 4, Y(11) - Y(7) - 4, -1, 6);
    mattoniVista(ctx, X(20), Y(20), Y(26) - Y(20), 1, 8); mattoniVista(ctx, X(20), Y(10) + 4, Y(16) - Y(10) - 4, 1, 9);
    // il tratto finto (righe 12-14): lo stesso intonaco, con una crepa sottile appena diversa (l'indizio)
    for (let y = Y(12) + 2; y < Y(15) - 2; y++) R(ctx, X(15) + 3 + Math.round(Math.sin(y * 0.7) * 1.5), y, 1, 1, tono('#e8683a', 0.72));
    // la tapia dell'orto sul sentiero (i vetri sopra li disegna tile.js)
    mattoniCasa(ctx, X(33), Y(4), X(35) - X(33), T, 2);
    // le animitas delle ripartenze (l'inizio dei due tratti): appesa al muro giallo in fondo alla scalinata, e sul tetto di sopra
    animita(ctx, X(0) + 3, Y(28), 0);
    animita(ctx, X(9), Y(7), 6);
  },
  terrazas(ctx, r) { const X = Xs(r), Y = Ys(r); tronco(ctx, X(37), Y(23), 16, Y(31) - Y(23)); },
};
/* i fiori sopra i pieni, dopo i pieni (le file di crisantemi sulle terrazze, i fiori nelle serre) */
const FIORITURE = {
  invernaderos(ctx, r) {
    const X = Xs(r), Y = Ys(r);
    // le serre: dentro le aiuole di crisantemi e astromelie, il telo di plastica dei fianchi (si vede attraverso), la tenda
    // arrotolata a metà, i pali di legno fino a terra, le traverse
    for (const [x0, x1, tetto] of [[4, 15, 20], [20, 31, 18], [60, 69, 12]]) {
      const terra = tetto === 12 ? Y(17) : Y(25), a = X(x0), b = X(x1 + 1), top = Y(tetto) + 4, h = terra - top;
      R(ctx, a, top, b - a, h, '#2e4a34');                                                    // il buio di dentro
      for (let f = 0; f < 3; f++) ciuffi(ctx, a + 2, terra - 1 - f * 7, b - a - 4, tetto === 18 ? ['#ff8a2a', '#ff5a8a', '#ffd84a'] : ['#ffffff', '#ffd84a', '#c84aff'], 6, x0 + f * 5);
      ctx.fillStyle = 'rgba(232,242,246,0.5)'; ctx.fillRect(a, top, b - a, Math.round(h * 0.45));          // il telo in alto
      ctx.fillStyle = 'rgba(232,242,246,0.28)'; ctx.fillRect(a, top + Math.round(h * 0.45), b - a, h - Math.round(h * 0.45));
      R(ctx, a, top + Math.round(h * 0.45) - 2, b - a, 3, '#e8f0f2'); R(ctx, a, top + Math.round(h * 0.45) + 1, b - a, 1, '#a8bcc4');   // la tenda arrotolata
      for (let x = a; x < b; x += 3) if (casualeH(x, tetto) < 0.3) { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x, top + 2, 1, Math.round(h * 0.4)); }   // i riflessi
      for (let x = a; x <= b - 2; x += 16) { R(ctx, x, top, 2, h, '#7a5028'); R(ctx, x, top, 1, h, '#a87848'); }
      R(ctx, b - 2, top, 2, h, '#7a5028'); R(ctx, a, top + 1, b - a, 1, '#8a5a2a');
      R(ctx, a, terra - 2, b - a, 2, '#5a3a20');                                               // il cordolo delle aiuole
    }
    for (let x = X(38); x < X(58); x += 1) if (casualeH(x, 5) < 0.6) ciuffi(ctx, x, Y(21) - 1, 1, ['#ff3a6a', '#ffd84a'], 2, x);
    // l'eucalipto accanto alla serra grande: il tronco dalla terrazza alta fino in cima, il ramo alto che sporge sopra la
    // serra (il pezzo di legno su cui si sta: j, dipinto qui da ramo vero, con la GoGoldBar posata), la chioma in cima
    const tx = X(70) + 3, base = Y(17);
    for (let y = Y(0) - 8; y < base; y++) {
      const w = 6 - Math.floor((base - y) / 60);
      for (let x = 0; x < w; x++) { const n = casualeH(tx + x, y >> 2, 4); R(ctx, tx + x, y, 1, 1, x === 0 ? '#e0d4b8' : x === w - 1 ? '#5a4a3a' : n < 0.3 ? '#e8dcc0' : n < 0.6 ? '#a89070' : '#8a7458'); }
    }
    R(ctx, tx - 2, base - 2, 10, 2, '#5a4a3a');                                               // le radici
    for (let cx = 66; cx <= 69; cx++) {                                                       // il ramo: la corteccia sul legno del piano
      const x0 = X(cx), y0 = Y(3);
      for (let x = 0; x < T; x++) { R(ctx, x0 + x, y0, 1, 1, '#e8dcc0'); R(ctx, x0 + x, y0 + 1, 1, 2, casualeH(x0 + x, 3) < 0.4 ? '#a89070' : '#8a7458'); R(ctx, x0 + x, y0 + 3, 1, 1, '#5a4a3a'); R(ctx, x0 + x, y0 + 4, 1, 1, 'rgba(16,10,26,0.3)'); }
    }
    linea(ctx, X(69) + 6, Y(3) + 1, tx, Y(3) + 5, '#8a7458'); linea(ctx, X(69) + 6, Y(3) + 2, tx, Y(3) + 6, '#5a4a3a');   // dove il ramo si attacca al tronco
    for (const [cx, cy, rr] of [[tx + 3, Y(1) - 4, 14], [X(66) - 4, Y(3) - 11, 8], [tx + 10, Y(5), 8]]) chioma(ctx, cx, cy, rr, ['#2e5040', '#4a7058', '#7a9a78'], cx);
  },
  terrazas(ctx, r) {
    const X = Xs(r), Y = Ys(r);
    const file = [[0, 11, 41, ['#ffd84a', '#ffffff']], [13, 21, 32, ['#ff3a6a', '#ffb0d0']], [31, 36, 31, ['#c84aff', '#ffffff']], [39, 41, 31, ['#c84aff', '#ffffff']],
                  [43, 53, 17, ['#ff8a2a', '#ffd84a']], [59, 63, 9, ['#6a8ae8', '#c8d8ff']], [65, 71, 4, ['#ff5a8a', '#ffffff']]];
    for (const [a, b, y, pal] of file) ciuffi(ctx, X(a) + 1, Y(y) - 1, X(b + 1) - X(a) - 2, pal, 5, a);
  },
  silletera(ctx, r) { const X = Xs(r), Y = Ys(r); ciuffi(ctx, X(37), Y(9) - 1, X(47) - X(37), ['#6a8ae8', '#a86ae8', '#ffffff'], 6, 4); },
};

export function dipingiStanza(ctx, r, m, nome) {
  if (DIETRO[nome]) DIETRO[nome](ctx, r, m);
  if (PIENI[nome]) PIENI[nome](ctx, r, m);
  dipingiTerreno(ctx, r, m);
  if (FIORITURE[nome]) FIORITURE[nome](ctx, r, m);
}
/* dietro il muro finto della casa a sbalzo: la stanzetta buia (il ripostiglio), una sedia, la radio */
export function dietroStanza(ctx, r, m, nome) {
  if (nome !== 'escaleras') return;
  const X = Xs(r), Y = Ys(r);
  R(ctx, X(13), Y(12), 24, 24, '#2a1e2a'); R(ctx, X(13), Y(14) + 6, 24, 2, '#4a3a3a');
  R(ctx, X(14), Y(13), 4, 4, '#c8a050'); R(ctx, X(14) + 1, Y(13) + 1, 1, 1, '#2a2228');
}
/* i fili contro il cielo: i cavi della luce, i panni stesi, il cavo della garrucha */
export function sopraStanza(ctx, r, m, nome) {
  const X = Xs(r), Y = Ys(r);
  if (nome === 'fonda') {
    filo(ctx, X(6) + 1, Y(9), X(48) + 4, Y(18) - 66, 6, '#1e2028'); filo(ctx, X(48) + 4, Y(18) - 65, r.x1, Y(4), 4, '#1e2028');
    banderine(ctx, X(11) + 2, Y(14) + 1, X(27) - 2, Y(14) + 1, 4);                              // le banderitas, da un palo all'altro della tettoia
  }
  if (nome === 'escaleras') {
    filo(ctx, X(2), Y(2), X(8) + 2, Y(4), 3, '#3a3a40');                                            // i panni stesi in alto, dalla casa gialla
    for (let k = 0; k < 3; k++) { const x = X(3) + k * 13, y = Y(2) + 2 + k * 3; R(ctx, x, y, 6, 8, ['#e83a3a', '#ffffff', '#2a6ad8'][k]); R(ctx, x, y, 6, 1, '#2a2228'); }
    filo(ctx, X(37) + 1, Y(5) - 57, r.x1, Y(0), 3, '#1e2028'); filo(ctx, r.x0, Y(20), X(37) + 1, Y(5) - 57, 10, '#1e2028');
  }
  if (nome === 'garrucha') { filo(ctx, X(8) + 1, Y(10) + 4, X(62) + 1, Y(10) + 4, 1, '#2a2a30'); }
}
