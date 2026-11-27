/* ════════════════════════════════════════════════════════════════
   LIVELLO 2 · LA VÍA DE LA MODA (Itagüí): i pezzi, a pixel come il resto (contorno scuro, luce da sinistra in alto,
   toni a bande). Riferimenti: riferimenti/vito-a-roma/itagui-centro-moda (mattone a vista coi pilastri che spuntano
   sopra il tetto come ciminiere, ballatoi con la ringhiera d'acciaio, la torre a traliccio, palme reali, lastre di cemento).
     edificio()      il complesso di mattoni a due piani: negozi col portico, il ballatoio, i pilastri-ciminiera, il banner
     torre()         la torre a traliccio grigia con la scala dentro e l'antenna
     palma()         la palma reale: il fusto liscio ad anelli, il collo verde, le foglie ad arco
     semaforo(stato) il semaforo col braccio sulla strada ('rosso' | 'giallo' | 'verde'), il pedonale e il conto alla rovescia
     serranda(su)    la saracinesca: chiusa, o mezza su (ci si sale sopra)
     vetrina()       la vetrina coi manichini vestiti
     strada(w, bagnata)  il marciapiede di lastre, il cordolo, l'asfalto con le strisce (bagnati: lucidi, con le pozzanghere)
     laboratorio: tavolo da taglio col rotolo di denim, macchina da cucire, pila di jeans, neon; il muro del parcheggio
   Ogni funzione restituisce un canvas col contorno già fatto.
════════════════════════════════════════════════════════════════ */
export const CONTORNO = '#1b1426';
export const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
export const R = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
export const h2 = (a, b) => { let n = (a * 374761393 + b * 668265263) | 0; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export function scrivi(ctx, t, x, y, col) {                               // il micro font 3×5 del gioco (solo le lettere che servono qui)
  const F = { A: '010101111101101', B: '110101110101110', D: '110101101101110', E: '111100110100111', G: '011100101101011', H: '101101111101101', I: '111010010010111',
    J: '001001001101010', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', R: '110101110101101',
    S: '011100010001110', T: '111010010010010', U: '101101101101111', Y: '101101010010010', Z: '111001010100111', C: '011100100100011', '%': '101001010100101',
    0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110',
    6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110', '-': '000000111000000', ' ': '000000000000000', '!': '010010010000010',
    F: '111100110100100', K: '101101110101101', Q: '010101101110011', V: '101101101101010', W: '101101111111101', X: '101101010101101', '.': '000000000000010', ':': '000010000010000' };
  let cx = x;
  for (const ch of t) { const g = F[ch] || F[' ']; for (let i = 0; i < 15; i++) if (g[i] === '1') R(ctx, cx + (i % 3), y + Math.floor(i / 3), 1, 1, col); cx += 4; }
}
/* il contorno scuro di 1 px tutto intorno a quel che è pieno (come i personaggi e le cose del gioco) */
export function contorna(c) {
  const x = c.getContext('2d'), w = c.width, h = c.height, d = x.getImageData(0, 0, w, h).data;
  const pieno = (i, j) => i >= 0 && j >= 0 && i < w && j < h && d[(j * w + i) * 4 + 3] > 60;
  x.fillStyle = CONTORNO;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!pieno(i, j) && (pieno(i - 1, j) || pieno(i + 1, j) || pieno(i, j - 1) || pieno(i, j + 1))) x.fillRect(i, j, 1, 1);
  return c;
}

export const COL = {
  mattone: ['#6a2818', '#8b3a24', '#a64a2e', '#bd5a38', '#d4774e'], malta: '#b8a48a',
  cemento: ['#76726a', '#96928a', '#b6b2a8', '#cfcac0', '#e6e2d8'],
  acciaio: ['#3a3e48', '#5a606c', '#8a909c', '#b8bec8', '#e2e6ec'],
  vetro: ['#22404e', '#355e70', '#5a8ea2', '#9ccadc', '#d8f0f8'],
  magenta: ['#5a1038', '#9a2a6e', '#c84a92', '#ec86ba'],
  denim: ['#18203a', '#24304e', '#34466a', '#52688e'],
  asfalto: ['#26282e', '#303238', '#3a3c44', '#474a54'],
};

/* ── un muro di mattoni a vista: file di 3 px, giunti sfalsati, tono per mattone; luce in alto, ombra in basso ── */
export function mattoni(ctx, x, y, w, h, seme = 1, scuro = 0) {
  R(ctx, x, y, w, h, COL.malta);
  for (let r = 0, yy = y; yy < y + h; r++, yy += 4) {
    const off = (r % 2) * 4;
    for (let xx = x - off; xx < x + w; xx += 8) {
      const k = h2(Math.round(xx) + seme * 31, r + seme * 7), t = k < 0.08 ? 0 : k < 0.45 ? 2 : k < 0.85 ? 3 : 4;
      const t2 = Math.max(0, Math.min(4, t - scuro - (yy - y > h - 6 ? 1 : 0)));
      const a = Math.max(x, xx), b = Math.min(x + w, xx + 7);
      if (b > a) { R(ctx, a, yy, b - a, 3, COL.mattone[t2]); if (t2 > 1) R(ctx, a, yy, b - a, 1, COL.mattone[Math.min(4, t2 + 1)]); }
    }
  }
}

/* ── il complesso del Centro de la Moda: 176 × 100 ── */
export function edificio(opz = {}) {
  const W = opz.w || 176, H = 100, [c, x] = tela(W, H);
  const base = H, pianoT = H - 36, ballatoio = H - 40, primo = H - 76, tetto = H - 80, cima = H - 96;
  const pilastri = []; for (let px = 0; px <= W - 8; px += 56) pilastri.push(px);
  // il primo piano: mattone, coi finestroni d'alluminio dietro il ballatoio
  mattoni(x, 0, primo, W, ballatoio - primo, 3);
  for (let i = 0; i < pilastri.length - 1; i++) {
    const fx = pilastri[i] + 12, fw = 56 - 24;
    R(x, fx - 1, primo + 6, fw + 2, 26, COL.acciaio[2]);
    R(x, fx, primo + 7, fw, 24, COL.vetro[1]); R(x, fx, primo + 7, fw, 10, COL.vetro[2]); R(x, fx, primo + 7, fw, 3, COL.vetro[3]);
    for (let k = 0; k < fw; k += 11) R(x, fx + k, primo + 7, 1, 24, COL.acciaio[2]);
    for (let k = 0; k < 6; k++) R(x, fx + 3 + k, primo + 8 + k, 1, 1, COL.vetro[4]);        // il riflesso a diagonale
  }
  // il tetto: la copertina di cemento
  R(x, 0, tetto, W, 4, COL.cemento[2]); R(x, 0, tetto, W, 1, COL.cemento[4]); R(x, 0, tetto + 3, W, 1, COL.cemento[0]);
  // il ballatoio: la soletta di cemento e la ringhiera d'acciaio inox
  R(x, 0, ballatoio, W, 4, COL.cemento[3]); R(x, 0, ballatoio, W, 1, COL.cemento[4]); R(x, 0, ballatoio + 3, W, 1, COL.cemento[1]);
  R(x, 0, ballatoio - 10, W, 1, COL.acciaio[4]); R(x, 0, ballatoio - 9, W, 1, COL.acciaio[2]);
  for (let k = 1; k < W; k += 3) R(x, k, ballatoio - 8, 1, 8, k % 6 === 1 ? COL.acciaio[3] : COL.acciaio[2]);
  R(x, 0, ballatoio - 4, W, 1, COL.acciaio[3]);
  // il piano terra: il portico in ombra coi negozi; sopra ognuno l'insegna
  R(x, 0, pianoT, W, base - pianoT, '#3a3036'); R(x, 0, pianoT, W, 4, '#2a2228');           // l'ombra del ballatoio
  const insegne = opz.insegne || [['JEANS', '#2f6ad0'], ['MODA', '#e04a6a'], ['TELAS', '#e8a020']];
  for (let i = 0; i < pilastri.length - 1; i++) {
    const bx = pilastri[i] + 8, bw = 48, [testo, colore] = insegne[i % insegne.length];
    R(x, bx + 2, pianoT + 2, bw - 4, 7, colore); R(x, bx + 2, pianoT + 2, bw - 4, 1, '#ffffff55');
    scrivi(x, testo, bx + Math.round(bw / 2 - testo.length * 2), pianoT + 3, '#ffffff');
    const tipo = (opz.negozi || ['serranda', 'vetrina', 'aperto'])[i % 3];
    if (tipo === 'serranda') x.drawImage(serranda(true, false), bx + 4, pianoT + 9);
    else if (tipo === 'vetrina') x.drawImage(vetrina(false), bx + 2, pianoT + 9);
    else {                                                                              // aperto: i vestiti appesi, la luce dentro
      R(x, bx + 4, pianoT + 10, bw - 8, 26, '#e8dcc0'); R(x, bx + 4, pianoT + 10, bw - 8, 2, '#fff4d8');
      R(x, bx + 6, pianoT + 14, bw - 12, 1, COL.acciaio[1]);
      const vestiti = ['#2a3550', '#c8327a', '#f0c030', '#3aa85a', '#ffffff', '#2a3550', '#e85a3a'];
      for (let k = 0; k < 7; k++) { R(x, bx + 8 + k * 5, pianoT + 15, 4, 10 + (k % 3) * 2, vestiti[k]); R(x, bx + 9 + k * 5, pianoT + 14, 2, 1, COL.acciaio[3]); }
      R(x, bx + 4, base - 3, bw - 8, 3, '#b04a2e');                                        // il pavimento in cotto
    }
  }
  // i pilastri di mattone: sporgono sopra il tetto come piccole ciminiere, col cappello di cemento
  for (const px of pilastri) {
    mattoni(x, px, cima, 8, base - cima, px + 11);
    R(x, px, cima, 2, base - cima, 'rgba(255,220,180,0.28)'); R(x, px + 6, cima, 2, base - cima, 'rgba(40,10,10,0.32)');
    R(x, px - 1, cima - 3, 10, 3, COL.cemento[2]); R(x, px - 1, cima - 3, 10, 1, COL.cemento[4]);
  }
  // il banner magenta appeso al tetto, davanti a un pilastro
  if (opz.banner !== false) {
    const bw = 24, bx = pilastri[2] - 8, by = tetto + 3, centro = (t, y, col) => scrivi(x, t, bx + Math.round(bw / 2 - (t.length * 4 - 1) / 2), y, col);
    R(x, bx + 2, by - 1, 1, 2, COL.acciaio[1]); R(x, bx + bw - 3, by - 1, 1, 2, COL.acciaio[1]);
    R(x, bx, by + 1, bw, 40, COL.magenta[1]); R(x, bx, by + 1, 1, 40, COL.magenta[2]); R(x, bx + bw - 1, by + 1, 1, 40, COL.magenta[0]);
    R(x, bx + 2, by + 3, bw - 4, 9, COL.magenta[3]);
    centro('GRAN', by + 5, COL.magenta[0]); centro('SALDO', by + 15, '#ffffff'); centro('JEANS', by + 22, '#ffffff'); centro('-50%', by + 31, '#ffe060');
  }
  return contorna(c);
}

/* ── la torre a traliccio: 20 × 132 ── */
export function torre() {
  const W = 20, H = 132, [c, x] = tela(W, H), A = COL.acciaio;
  const gambe = [2, 15];
  for (const g of gambe) { R(x, g, 12, 3, H - 12, A[2]); R(x, g, 12, 1, H - 12, A[4]); R(x, g + 2, 12, 1, H - 12, A[1]); }
  for (let y = 14; y < H; y += 12) {
    R(x, 2, y, 16, 2, A[2]); R(x, 2, y, 16, 1, A[3]);
    for (let k = 0; k < 12; k++) { R(x, 4 + Math.round(k * 11 / 12), y + 2 + k * (10 / 12), 1, 1, A[1]); R(x, 15 - Math.round(k * 11 / 12), y + 2 + k * (10 / 12), 1, 1, A[1]); }
  }
  for (let y = 16; y < H - 2; y += 12) {                             // la scala dentro, a zig-zag, coi gradini
    const su = (y / 12) % 2 < 1;
    for (let k = 0; k < 10; k++) { const sx = su ? 5 + k : 14 - k; R(x, sx, y + k, 1, 1, '#d0d4da'); if (k % 2 === 0) R(x, sx, y + k + 1, 2, 1, A[3]); }
  }
  R(x, 0, 8, W, 4, A[2]); R(x, 0, 8, W, 1, A[4]);                     // la piattaforma in cima, con la ringhiera
  for (let k = 0; k < W; k += 3) R(x, k, 3, 1, 5, A[3]); R(x, 0, 3, W, 1, A[3]);
  R(x, 9, 0, 1, 4, A[1]); R(x, 8, 0, 3, 1, '#e83a3a');                // l'antenna con la luce rossa
  return contorna(c);
}

/* ── la palma reale: 44 × 112 ── */
export function palma() {
  const W = 44, H = 112, [c, x] = tela(W, H);
  for (let y = 22; y < H; y++) {                                      // il fusto liscio, un po' gonfio a metà, ad anelli
    const k = (y - 22) / (H - 22), w = Math.round(4 + Math.sin(k * Math.PI) * 1.4), cx = 22 + Math.round(Math.sin(k * 2.2) * 1.5);
    R(x, cx - w / 2, y, w, 1, (y % 5) ? '#9e9a92' : '#7e7a72'); R(x, cx - w / 2, y, 1, 1, '#c4c0b6');
  }
  R(x, 20, 12, 5, 12, '#5a9a3a'); R(x, 20, 12, 1, 12, '#8ac860'); R(x, 24, 12, 1, 12, '#3a6a2a');   // il collo verde
  // le foglie: dal collo partono ad arco (su, di lato, giù), il rachide spesso e le foglioline fitte che pendono;
  // prima quelle dietro (più scure), poi quelle davanti (più chiare)
  const foglie = [[-1.55, 26, 0], [-2.3, 30, 0], [-0.85, 30, 0], [-2.85, 26, 1], [-0.25, 26, 1], [-1.95, 32, 1], [-1.15, 32, 1], [-3.2, 20, 1], [0.15, 20, 1]];
  for (const [ang, lung, davanti] of foglie) {
    const verde = davanti ? ['#2e6e2a', '#4a9a3a', '#7ac458'] : ['#1e4e22', '#2e6a2a', '#4a8a3a'];
    for (let i = 0; i < lung; i++) {
      const u = i / lung, fx = 22 + Math.cos(ang) * i * (1 - u * 0.15), fy = 12 + Math.sin(ang) * i + u * u * lung * 0.75;
      R(x, fx, fy, 1, 2, verde[0]);                                   // il rachide
      if (i > 2 && i % 2 === 0) {
        const pend = 2 + Math.round(u * 5), lato = Math.cos(ang) >= 0 ? 1 : -1;
        for (let k = 1; k <= pend; k++) {
          R(x, fx + lato * k * 0.45, fy + 1 + k, 1, 1, k === 1 ? verde[2] : verde[1]);
          R(x, fx - lato * k * 0.3, fy + 1 + k * 0.8, 1, 1, verde[1]);
        }
      }
    }
  }
  return contorna(c);
}

/* ── il semaforo: palo, braccio sulla strada, le tre luci; il pedonale col conto alla rovescia. 48 × 62 ── */
export function semaforo(stato = 'rosso', secondi = 15) {
  const W = 48, H = 62, [c, x] = tela(W, H), A = COL.acciaio;
  R(x, 4, 6, 3, H - 6, A[1]); R(x, 4, 6, 1, H - 6, A[3]);             // il palo
  R(x, 4, 6, 40, 2, A[1]); R(x, 4, 6, 40, 1, A[3]);                   // il braccio sopra la strada
  const lampade = (lx, ly) => {
    R(x, lx - 1, ly - 1, 9, 22, '#f0c020'); R(x, lx, ly, 7, 20, '#16181e');   // la cornice gialla e la cassa nera
    for (const [k, col, acceso] of [[0, '#ff3a30', stato === 'rosso'], [1, '#ffc020', stato === 'giallo'], [2, '#3aff6a', stato === 'verde']]) {
      const yy = ly + 1 + k * 6;
      R(x, lx + 1, yy, 5, 5, acceso ? col : '#2a2c34');
      if (acceso) { R(x, lx + 2, yy + 1, 2, 2, '#ffffff'); }
    }
  };
  lampade(36, 9); lampade(8, 24);                                      // una lampada sulla strada, una sul palo
  // il pedonale: l'omino rosso (fermo) o verde (cammina), e i secondi che mancano
  const pv = stato === 'verde' ? '#ff3a30' : '#3aff6a';                 // (i pedoni hanno il contrario delle macchine)
  R(x, 8, 46, 7, 10, '#16181e');
  if (stato === 'verde') { R(x, 10, 47, 3, 2, pv); R(x, 10, 49, 3, 3, pv); R(x, 10, 52, 1, 3, pv); R(x, 12, 52, 1, 3, pv); }
  else { R(x, 11, 47, 2, 2, pv); R(x, 10, 49, 3, 3, pv); R(x, 9, 52, 1, 3, pv); R(x, 13, 51, 1, 3, pv); }
  const n = String(secondi); R(x, 16, 46, Math.max(9, n.length * 4 + 1), 7, '#16181e'); scrivi(x, n, 17, 47, stato === 'verde' ? '#ff5a40' : '#5aff7a');
  return contorna(c);
}

/* ── la saracinesca: 40 × 27 (chiusa, o mezza su: il bordo diventa un appoggio) ── */
export function serranda(meta = false, conContorno = true) {
  const W = 40, H = 27, [c, x] = tela(W, H), A = COL.acciaio;
  R(x, 0, 0, W, 4, A[1]); R(x, 0, 0, W, 1, A[3]);                    // la cassa dove si arrotola
  const giu = meta ? 14 : H;
  if (meta) { R(x, 1, 4, W - 2, H - 4, '#e8dcc0'); R(x, 3, 16, W - 6, 1, A[1]); for (let k = 0; k < 6; k++) R(x, 6 + k * 5, 17, 3, 8, ['#2a3550', '#c8327a', '#f0c030', '#2a3550', '#3aa85a', '#e85a3a'][k]); }
  for (let y = 4; y < giu; y += 2) { R(x, 1, y, W - 2, 1, A[3]); R(x, 1, y + 1, W - 2, 1, A[2]); }
  R(x, 1, giu - 2, W - 2, 2, A[1]); R(x, W / 2 - 3, giu - 3, 6, 1, A[0]);  // il bordo con la maniglia
  if (!meta) { R(x, 8, 10, 10, 2, '#ff3a8a'); R(x, 10, 8, 2, 6, '#ff3a8a'); R(x, 20, 9, 9, 4, '#3ad0ff'); R(x, 21, 10, 7, 2, '#16181e'); }   // un tag
  return conContorno ? contorna(c) : c;
}

/* ── la vetrina coi manichini vestiti: 44 × 27 ── */
export function vetrina(conContorno = true) {
  const W = 44, H = 27, [c, x] = tela(W, H);
  R(x, 0, 0, W, H, COL.acciaio[2]); R(x, 1, 1, W - 2, H - 2, '#c8dce4'); R(x, 1, 1, W - 2, 8, '#e4f0f4');
  const manichino = (mx, vestito, pantaloni) => {
    R(x, mx + 1, 3, 3, 3, '#e8d8c8');                                  // la testa liscia
    R(x, mx, 6, 5, 8, vestito); R(x, mx, 6, 1, 8, '#ffffff44');
    if (pantaloni) { R(x, mx, 14, 2, 9, pantaloni); R(x, mx + 3, 14, 2, 9, pantaloni); } else { R(x, mx - 1, 14, 7, 6, vestito); R(x, mx + 1, 20, 1, 3, '#e8d8c8'); R(x, mx + 3, 20, 1, 3, '#e8d8c8'); }
    R(x, mx + 2, 23, 1, 2, COL.acciaio[1]); R(x, mx, 25, 5, 1, COL.acciaio[1]);
  };
  manichino(7, '#f4f0ea', COL.denim[2]); manichino(19, '#c8327a', null); manichino(31, '#2a2a30', COL.denim[1]);
  R(x, 26, 9, 5, 3, '#ffffff'); scrivi(x, '5', 27, 9, '#e8203a');       // il cartellino del prezzo
  for (let k = 0; k < 10; k++) R(x, 3 + k, 1 + k * 2, 1, 2, '#ffffff88');  // il riflesso
  return conContorno ? contorna(c) : c;
}

/* ── la strada: marciapiede di lastre (Vito ci cammina), il cordolo, l'asfalto con le strisce. w × 30 ──
   bagnata: le superfici scure e lucide, le pozzanghere che riflettono il cielo, i riflessi delle luci */
export function strada(W = 160, bagnata = false, marciapiede = 64) {
  const H = 30, [c, x] = tela(W, H), C = COL.cemento, Asf = COL.asfalto;
  const scurisci = (col) => (bagnata ? tono(col, 0.68) : col);
  // il marciapiede: la superficie (2 px, vista un po' dall'alto) e la faccia delle lastre
  R(x, 0, 0, marciapiede, 3, scurisci(C[4])); R(x, 0, 3, marciapiede, H - 3, scurisci(C[2]));
  for (let k = 0; k < marciapiede; k += 16) R(x, k, 0, 1, 3, scurisci(C[1]));
  for (let y = 7; y < H; y += 6) R(x, 0, y, marciapiede, 1, scurisci(C[1]));
  for (let k = 0; k < marciapiede; k += 7) if (h2(k, 3) < 0.35) R(x, k, 9 + Math.floor(h2(k, 5) * 16), 2 + Math.floor(h2(k, 7) * 4), 1, scurisci(C[1]));   // macchie
  for (let k = 0; k < marciapiede; k += 32) { R(x, k + 4, 8, 3, 2, scurisci(C[1])); R(x, k + 5, 9, 1, 1, scurisci(C[0])); }   // gli scoli
  R(x, marciapiede - 2, 0, 2, 7, scurisci(C[3])); R(x, marciapiede - 2, 0, 1, 7, scurisci(C[4]));   // il cordolo
  for (let k = 0; k < 7; k += 2) R(x, marciapiede - 1, k, 1, 1, '#f0c020');
  // l'asfalto: più basso di 4 px, la superficie con la striscia tratteggiata, la faccia scura
  const ay = 4;
  R(x, marciapiede, ay, W - marciapiede, 4, scurisci(Asf[3])); R(x, marciapiede, ay + 4, W - marciapiede, H - ay - 4, scurisci(Asf[1]));
  for (let k = marciapiede + 6; k < W; k += 18) R(x, k, ay + 1, 9, 1, bagnata ? '#b8bcc4' : '#e8e4d8');
  for (let k = marciapiede; k < W; k += 5) R(x, k + (k * 7) % 3, ay + 6 + (k * 13) % 9, 1, 1, scurisci(Asf[2]));   // la grana
  if (bagnata) {
    // le pozzanghere: il cielo grigio-azzurro riflesso, una riga chiara, i cerchi della pioggia
    for (const [px, pw] of [[10, 22], [marciapiede + 22, 30], [marciapiede + 70, 18]]) {
      R(x, px, px < marciapiede ? 1 : ay + 1, pw, 2, '#8a9cb4'); R(x, px + 2, px < marciapiede ? 1 : ay + 1, pw - 6, 1, '#c4d4e4');
    }
    for (let k = marciapiede; k < W; k += 7) R(x, k, ay + 4 + (k % 3), 1, 6 + (k * 7) % 8, 'rgba(160,180,210,0.25)');   // i riflessi lunghi
  }
  return contorna(c);
}
export const tono = (h, k) => '#' + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(h.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');

/* ── il laboratorio di confezione sotto il complesso e il parcheggio ── */
export function tavoloTaglio() {
  const [c, x] = tela(44, 20);
  R(x, 0, 8, 44, 3, '#c8b088'); R(x, 0, 8, 44, 1, '#e8d4ac'); R(x, 2, 11, 2, 9, COL.acciaio[1]); R(x, 40, 11, 2, 9, COL.acciaio[1]); R(x, 2, 16, 40, 1, COL.acciaio[1]);
  R(x, 4, 7, 26, 1, '#f4f0e6'); R(x, 6, 6, 20, 1, '#e8e2d4');            // la carta del modello
  R(x, 8, 1, 30, 6, COL.denim[2]); R(x, 8, 1, 30, 2, COL.denim[3]); R(x, 8, 5, 30, 1, COL.denim[1]);   // il rotolo di denim
  R(x, 37, 1, 2, 6, '#c8b088'); R(x, 38, 3, 1, 2, '#8a7458');
  R(x, 31, 6, 6, 1, '#c8c8d0'); R(x, 33, 5, 1, 1, '#c8c8d0');            // le forbici
  return contorna(c);
}
export function macchinaCucire() {
  const [c, x] = tela(22, 22);
  R(x, 0, 12, 22, 3, '#3a3a40'); R(x, 0, 12, 22, 1, '#5a5a62'); R(x, 3, 15, 2, 7, COL.acciaio[1]); R(x, 17, 15, 2, 7, COL.acciaio[1]);   // il tavolo
  R(x, 3, 4, 14, 3, '#e8e4dc'); R(x, 3, 4, 14, 1, '#ffffff'); R(x, 13, 4, 4, 8, '#e8e4dc'); R(x, 3, 7, 3, 5, '#d0ccc4');   // la testa (bianca, industriale)
  R(x, 4, 9, 1, 3, COL.acciaio[3]); R(x, 2, 11, 5, 1, COL.acciaio[2]);   // l'ago e il piedino
  R(x, 10, 1, 3, 3, '#e83a4a'); R(x, 11, 0, 1, 1, COL.acciaio[3]);       // il rocchetto
  R(x, 6, 10, 9, 2, COL.denim[2]);                                       // il jeans sotto l'ago
  return contorna(c);
}
export function pilaJeans() {
  const [c, x] = tela(16, 14);
  for (let k = 0; k < 6; k++) { const y = 12 - k * 2; R(x, 1 + (k % 2), y, 13, 2, COL.denim[1 + (k % 3)]); R(x, 1 + (k % 2), y, 13, 1, COL.denim[3]); R(x, 2 + (k % 2), y + 1, 2, 1, '#c8a050'); }
  return contorna(c);
}
export function neon() {
  const [c, x] = tela(22, 9);
  R(x, 3, 0, 1, 5, COL.acciaio[1]); R(x, 18, 0, 1, 5, COL.acciaio[1]);
  R(x, 1, 5, 20, 3, COL.acciaio[2]); R(x, 2, 6, 18, 1, '#f4fcff');
  return contorna(c);
}
export function muroParcheggio(W = 64, H = 40) {
  const [c, x] = tela(W, H);
  R(x, 0, 0, W, H, '#dcd8ce');
  for (let y = 0, r = 0; y < H; y += 6, r++) { R(x, 0, y, W, 1, '#b8b4aa'); for (let k = (r % 2) * 8; k < W; k += 16) R(x, k, y, 1, 6, '#b8b4aa'); }
  R(x, 0, H - 6, W, 6, '#8a8680');                                       // lo zoccolo grigio scuro
  for (let y = 8; y < 26; y += 6) R(x, W - 10, y, 10, 3, y % 12 === 8 ? '#f0c020' : '#1a1a1e');   // lo spigolo giallo e nero
  R(x, 8, 6, 15, 7, '#c8402a'); scrivi(x, '9905', 9, 7, '#ffffff');       // il numero del posto
  R(x, 0, 2, W, 2, '#c8b060'); R(x, 0, 2, W, 1, '#e0cc80');               // il tubo giallo
  return contorna(c);
}
