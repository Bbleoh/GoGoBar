/* ════════════════════════════════════════════════════════════════
   LIVELLO 2 · LE STANZE DIPINTE. I pieni del livello (S marciapiede o pavimento, A asfalto, B mattone a vista,
   C cemento, e i muri finti % G che ci stanno dentro) e dietro, stanza per stanza, il fondale: la zona delle comidas
   rápidas col D1, i palazzi di mattoni, la quebrada, il parque sotto il viadotto, la palestra, i tetti, l'incrocio,
   il vicolo, il parco. Coi pezzi di arte/moda.js (stesso stile: contorno scuro, luce da sinistra in alto, toni a bande).
     dipingiModa(ctx, r, m, nome)   il fondale e i pieni della stanza (r: il rettangolo della stanza, in px)
     fintiModa(ctx, r, m, nome)     quel che c'è dietro i muri finti (si vede quando Vito ci entra)
     filiModa(ctx, r, m, nome)      i fili della luce e dei panni (la parte contro il cielo): senza contorno, se no diventano
                                    grossi; la parte davanti alle case la disegna il fondale, sopra quel che ha già dipinto
   Il fondale ha un velo (un po' di foschia, o il buio di dentro) e un contorno suo attorno ai pieni, così le cose
   dove si sta si staccano da quel che c'è dietro.
════════════════════════════════════════════════════════════════ */
import { T } from '../motore/mondo.js';
import { COL, CONTORNO, tela, R, h2, scrivi, contorna, tono, mattoni, edificio, palma, vetrina, macchinaCucire } from './moda.js';
import { VEICOLI } from './traffico.js';

const A = COL.acciaio;
const BAGNATE = new Set(['techos', 'glorieta', 'callejon', 'chimeneas']);
// il velo sul fondale: la foschia del mattino, il grigio della pioggia, la penombra di dentro
const VELO = { comidas: 'rgba(130,160,200,0.2)', carrera52: 'rgba(130,160,200,0.22)', quebrada: 'rgba(60,90,90,0.24)', arreglos: 'rgba(60,70,90,0.26)',
  vitrinas: 'rgba(110,130,160,0.26)', gimnasio: 'rgba(20,30,20,0.22)', techos: 'rgba(70,84,104,0.36)', glorieta: 'rgba(66,78,98,0.38)',
  callejon: 'rgba(80,90,110,0.3)', chimeneas: 'rgba(150,170,200,0.2)' };
// i materiali dei pieni, stanza per stanza (se no: S lastra, A asfalto, B mattone, C cemento)
const MATERIALI = {
  gimnasio: { C: 'nero' }, chimeneas: { S: 'adoquin' }, comidas: { S: 'adoquin' },
  // la quebrada: il marciapiede, il muro di contenimento, il ponte pedonale, il sentiero; sotto il viadotto: l'impalcato e il sentiero
  quebrada: (cod, x, y) => (y >= 35 ? 'adoquin' : x <= 3 && y >= 19 ? 'contenimento' : y === 19 || x === 39 ? 'ponte' : 'lastra'),
  arreglos: (cod, x, y) => (cod === 'C' ? 'cemento' : y >= 28 ? 'adoquin' : 'ponte'),
};
// i pezzi speciali (in tile della stanza): dipinti tutti interi
const PEZZI = {
  comidas: [[51, 10, 56, 14, 'kiosco'], [26, 16, 33, 17, 'aiuola', { fiori: true }]],
  carrera52: [[44, 15, 51, 18, 'scatoloni'], [24, 15, 31, 18, 'aiuola']],
  vitrinas: [[54, 10, 59, 17, 'chiosco', { testo: 'EMPANADAS', colore: '#e8a020' }]],
  techos: [[64, 4, 66, 22, 'traliccio'], [30, 15, 33, 18, 'serbatoio'], [31, 13, 32, 14, 'coperchio']],
  glorieta: [[54, 12, 58, 18, 'chiosco', { testo: 'CHANCE', colore: '#2a9a5a' }], [36, 15, 42, 18, 'aiuola'], [70, 15, 76, 18, 'aiuola']],
  chimeneas: [[6, 14, 9, 17, 'aiuola', { fiori: true }]],
};

/* ════════════ i pieni, un tile alla volta (coordinate globali: i disegni continuano da un tile all'altro) ════════════ */
const scuro = (k) => (col) => (k === 1 ? col : tono(col, k));
const TILE = {
  lastra(ctx, X, Y, cx, cy, i) {
    const C = COL.cemento, c = scuro(i.bagnata ? 0.72 : 1);
    if (i.prof === 0) {
      R(ctx, X, Y, 8, 3, c(C[4])); R(ctx, X, Y + 3, 8, 1, c(C[3])); R(ctx, X, Y + 4, 8, 4, c(C[2]));
      if (X % 16 === 0) R(ctx, X, Y, 1, 3, c(C[2]));                                  // i giunti delle lastre
      if (h2(cx, cy) < 0.25) R(ctx, X + 2 + Math.floor(h2(cy, cx) * 4), Y + 5, 2, 1, c(C[1]));
      if (i.bagnata && h2(cx >> 2, cy + 5) < 0.45) { R(ctx, X, Y, 8, 2, '#7a8ca4'); R(ctx, X + 1 + (cx % 3), Y, 4, 1, '#b8cce0'); }   // le pozzanghere
    } else if (i.prof === 1) { R(ctx, X, Y, 8, 8, c(C[2])); R(ctx, X, Y + 3, 8, 1, c(C[1])); }
    else { R(ctx, X, Y, 8, 8, c('#6a655c')); if (h2(cx * 3, cy) < 0.5) R(ctx, X + ((cx * 5) % 6), Y + ((cy * 3) % 6), 2, 1, c('#585248')); }
    if (i.sx) { R(ctx, X, Y, 2, 8, c(C[3])); R(ctx, X, Y, 1, 8, c(C[4])); }
    if (i.dx) { R(ctx, X + 6, Y, 2, 8, c(C[3])); R(ctx, X + 7, Y, 1, 8, c(C[1])); }
    if ((i.sx || i.dx) && i.prof <= 1) for (let k = 0; k < 8; k += 4) R(ctx, i.sx ? X : X + 7, Y + k, 1, 2, '#f0c020');   // il cordolo giallo e nero
    if (i.giu) R(ctx, X, Y + 7, 8, 1, c(C[0]));
  },
  asfalto(ctx, X, Y, cx, cy, i) {
    const S = COL.asfalto, c = scuro(i.bagnata ? 0.8 : 1);
    if (i.prof === 0) {
      R(ctx, X, Y, 8, 4, c(S[3])); R(ctx, X, Y, 8, 1, c('#5a5e68')); R(ctx, X, Y + 4, 8, 4, c(S[1]));
      for (let x = 0; x < 8; x++) { const g = (X + x) % 32; if (g >= 8 && g < 20) R(ctx, X + x, Y + 2, 1, 1, i.bagnata ? '#b0b6c0' : '#e8e4d8'); }   // la riga tratteggiata
      if (i.bagnata) {
        for (let x = 0; x < 8; x += 2) if (h2(X + x, 9) < 0.35) R(ctx, X + x, Y + 4, 1, 2 + Math.floor(h2(X + x, 4) * 4), 'rgba(170,190,220,0.32)');   // i riflessi lunghi
        if (h2(cx >> 2, 3) < 0.35) { R(ctx, X, Y, 8, 2, '#56667e'); R(ctx, X + 2, Y, 4, 1, '#9ab0cc'); }
      }
    } else R(ctx, X, Y, 8, 8, c(i.prof === 1 ? S[1] : '#1e2024'));
    for (let n = 0; n < 3; n++) { const gx = Math.floor(h2(cx * 7 + n, cy) * 8), gy = Math.floor(h2(cy * 5 + n, cx) * 8); if (gy >= 4 || i.prof) R(ctx, X + gx, Y + gy, 1, 1, c(S[2])); }
    if (i.sx) R(ctx, X, Y, 1, 8, c(S[2])); if (i.dx) R(ctx, X + 7, Y, 1, 8, c(S[0]));
  },
  mattone(ctx, X, Y, cx, cy, i) {
    const c = scuro(i.bagnata ? 0.8 : 1);
    R(ctx, X, Y, 8, 8, c(COL.malta));
    for (let y = 0; y < 8; y++) {
      const gy = Y + y, fila = gy >> 2, ly = gy & 3; if (ly === 3) continue;
      const sf = (fila & 1) * 4;
      for (let bx = X - sf; bx < X + 8; bx += 8) {
        const a = Math.max(X, bx), b = Math.min(X + 8, bx + 7); if (b <= a) continue;
        const q = h2(Math.floor((bx + sf) / 8) * 7919 + fila * 104729, 11), t = q < 0.08 ? 0 : q < 0.45 ? 2 : q < 0.85 ? 3 : 4;
        R(ctx, a, gy, b - a, 1, c(COL.mattone[ly === 0 ? Math.min(4, t + 1) : ly === 2 && t > 0 ? t - 1 : t]));
      }
    }
    if (i.prof === 0) {                                                                // la copertina di cemento in cima
      R(ctx, X, Y, 8, 3, c(COL.cemento[3])); R(ctx, X, Y, 8, 1, c(COL.cemento[4])); R(ctx, X, Y + 3, 8, 1, c('#4a2014'));
      if (i.bagnata && h2(cx >> 1, cy) < 0.5) R(ctx, X + 1, Y, 5, 1, '#c4d4e4');
    }
    if (i.giu) { R(ctx, X, Y + 6, 8, 2, c(COL.cemento[2])); R(ctx, X, Y + 7, 8, 1, c(COL.cemento[0])); }
    if (i.sx) R(ctx, X, Y, 1, 8, 'rgba(255,220,180,0.25)'); if (i.dx) R(ctx, X + 7, Y, 1, 8, 'rgba(40,10,10,0.3)');
  },
  cemento(ctx, X, Y, cx, cy, i, k = 1) {
    const C = COL.cemento, c = scuro(k * (i.bagnata ? 0.8 : 1));
    for (let y = 0; y < 8; y += 4) {                                                   // il cemento a vista: le tavole della cassaforma
      const q = h2(X >> 5, (Y + y) >> 2);
      R(ctx, X, Y + y, 8, 4, c(tono(C[2], q < 0.3 ? 0.93 : q < 0.85 ? 1 : 1.05))); R(ctx, X, Y + y, 8, 1, c(tono(C[2], 0.88)));
    }
    if (X % 24 === 8 && Y % 16 === 8) R(ctx, X + 3, Y + 3, 2, 2, c(C[0]));                // i buchi dei distanziatori
    if (h2(cx, 31) < 0.12) R(ctx, X + Math.floor(h2(cx, 32) * 7), Y, 1, 8, c(tono(C[2], 0.82)));   // le colature
    if (i.su) { R(ctx, X, Y, 8, 1, c(C[4])); R(ctx, X, Y + 1, 8, 1, c(C[3])); }
    if (i.giu) R(ctx, X, Y + 7, 8, 1, c(C[0]));
    if (i.sx) R(ctx, X, Y, 1, 8, c(C[3])); if (i.dx) R(ctx, X + 7, Y, 1, 8, c(C[1]));
  },
  ponte(ctx, X, Y, cx, cy, i) {                                                        // il cemento liscio dei ponti, con le colature
    const C = COL.cemento;
    R(ctx, X, Y, 8, 8, C[2]); if (h2(cx, 41) < 0.2) R(ctx, X + Math.floor(h2(cx, 42) * 7), Y, 1, 8, tono(C[2], 0.86));
    if (i.su) { R(ctx, X, Y, 8, 2, C[3]); R(ctx, X, Y, 8, 1, C[4]); R(ctx, X, Y + 2, 8, 1, C[1]); }
    if (i.giu) { R(ctx, X, Y + 6, 8, 1, C[1]); R(ctx, X, Y + 7, 8, 1, C[0]); }
    if (X % 32 === 0) R(ctx, X, Y + (i.su ? 3 : 0), 1, i.su ? 5 : 8, C[1]);                // i giunti
    if (i.sx) R(ctx, X, Y, 1, 8, C[3]); if (i.dx) R(ctx, X + 7, Y, 1, 8, C[1]);
  },
  contenimento(ctx, X, Y, cx, cy, i) {                                                 // il muro della sponda: blocchi di cemento, il muschio
    const C = COL.cemento;
    R(ctx, X, Y, 8, 8, tono(C[2], 0.92)); R(ctx, X, Y + ((cy & 1) ? 7 : 3), 8, 1, C[1]); if (((cx + cy) & 1) === 0) R(ctx, X + 4, Y, 1, 8, C[1]);
    if (h2(cx, cy) < 0.35) { const mx = Math.floor(h2(cy, cx) * 5); R(ctx, X + mx, Y + 2, 3, 3, '#4a7a3a'); R(ctx, X + mx + 1, Y + 1, 2, 1, '#6a9a4a'); }
    if (i.dx) { R(ctx, X + 7, Y, 1, 8, C[1]); if (h2(cx, cy + 3) < 0.5) R(ctx, X + 6, Y + 3, 2, 4, '#3a6a2a'); }
  },
  nero(ctx, X, Y, cx, cy, i) {                                                         // la palestra: gomma nera, il verde slime
    R(ctx, X, Y, 8, 8, '#16181a');
    if (h2(cx, cy) < 0.6) R(ctx, X + Math.floor(h2(cy, cx) * 7), Y + 2 + Math.floor(h2(cx + 1, cy) * 5), 1, 1, '#24272a');
    if (i.su) { R(ctx, X, Y, 8, 1, '#7cff3a'); R(ctx, X, Y + 1, 8, 1, '#3a8a1a'); }
    if (i.giu) { R(ctx, X, Y + 5, 8, 1, '#7cff3a'); R(ctx, X, Y + 6, 8, 2, '#0c0d0e'); }   // la striscia di led sotto
    if (i.sx) R(ctx, X, Y, 1, 8, '#2a2e30');
  },
  adoquin(ctx, X, Y, cx, cy, i) {                                                      // i mattoncini rossi del parco
    const c = scuro(i.bagnata ? 0.82 : 1);
    if (i.prof === 0) {
      R(ctx, X, Y, 8, 3, c('#c0603a')); R(ctx, X, Y, 8, 1, c('#d8805a'));
      for (let x = 0; x < 8; x++) if ((X + x) % 6 === 0) R(ctx, X + x, Y, 1, 3, c('#8a3a24'));
      R(ctx, X, Y + 3, 8, 1, c('#6a2818')); R(ctx, X, Y + 4, 8, 4, c(COL.cemento[2])); R(ctx, X, Y + 4, 8, 1, c(COL.cemento[3]));
      if (i.bagnata && h2(cx >> 2, cy) < 0.5) { R(ctx, X, Y, 8, 2, '#8aa4c4'); R(ctx, X + 1 + (cx % 4), Y, 3, 1, '#ffffff'); }   // le pozzanghere al sole
    } else if (i.prof === 1) { R(ctx, X, Y, 8, 8, c(COL.cemento[2])); R(ctx, X, Y + 3, 8, 1, c(COL.cemento[1])); }
    else { R(ctx, X, Y, 8, 8, c('#6a655c')); if (h2(cx * 3, cy) < 0.5) R(ctx, X + ((cx * 5) % 6), Y + ((cy * 3) % 6), 2, 1, c('#585248')); }
    if (i.sx) R(ctx, X, Y, 1, 8, c('#d8805a')); if (i.dx) R(ctx, X + 7, Y, 1, 8, c('#4a2014'));
  },
};
const PREDEFINITI = { S: 'lastra', A: 'asfalto', B: 'mattone', C: 'cemento' };

/* ════════════ i pezzi speciali, interi (X, Y, W, H in px) ════════════ */
const PEZZO = {
  kiosco(ctx, X, Y, W, H) {                                                            // il kiosco delle hamburguesas (a destra il banco: finto)
    R(ctx, X, Y, W, H, '#f4f0ea'); R(ctx, X, Y, 1, H, '#ffffff'); R(ctx, X + W - 1, Y, 1, H, '#b8b4aa');
    R(ctx, X - 0, Y, W, 4, '#e8473c'); R(ctx, X, Y, W, 1, '#ff7a6a');
    for (let x = 0; x < W; x += 6) { R(ctx, X + x, Y + 4, 3, 4, '#e8473c'); R(ctx, X + x + 3, Y + 4, 3, 4, '#f0c020'); }   // il tendone
    R(ctx, X, Y + 10, W, 8, '#1b1426'); scrivi(ctx, 'HAMBURGUESAS', X + Math.round(W / 2 - 23.5), Y + 11, '#ffd040');
    R(ctx, X + 3, Y + 20, W - 6, 10, '#3a2a20'); R(ctx, X + 3, Y + 20, W - 6, 1, '#5a4030');    // la finestrella, la piastra che fuma
    for (let k = 0; k < 4; k++) { const bx = X + 6 + k * 10; R(ctx, bx, Y + 25, 7, 2, '#d89040'); R(ctx, bx, Y + 27, 7, 1, '#5a3a24'); }
    R(ctx, X, Y + 31, W, 2, '#c8c4ba'); R(ctx, X, Y + H - 2, W, 2, '#8a8680');
    for (let y = Y + 33; y < Y + H - 2; y += 3) R(ctx, X + 1, y, W - 2, 1, '#e4e0d6');
    scrivi(ctx, 'EL GORDO', X + 4, Y + 34, '#e8473c');
  },
  scatoloni(ctx, X, Y, W, H) {                                                         // la banchina di carico con gli scatoloni sul pallet
    const C = COL.cemento;
    R(ctx, X, Y + 16, W, H - 16, C[2]); R(ctx, X, Y + 16, W, 1, C[4]); R(ctx, X, Y + H - 1, W, 1, C[0]);
    for (let k = 0; k < W; k += 8) { R(ctx, X + k, Y + 17, 4, 3, '#f0c020'); R(ctx, X + k + 4, Y + 17, 4, 3, '#1b1426'); }
    R(ctx, X + 6, Y + 22, 4, 7, '#1b1b1e'); R(ctx, X + W - 10, Y + 22, 4, 7, '#1b1b1e');
    R(ctx, X, Y + 14, W, 2, '#a87a4a'); for (let k = 2; k < W; k += 10) R(ctx, X + k, Y + 15, 3, 1, '#6a4a2a');   // il pallet
    for (let fila = 0; fila < 2; fila++) for (let bx = X + (fila ? 6 : 0); bx < X + W; bx += 14) {
      const by = Y + fila * 7, bw = Math.min(14, X + W - bx); if (bw < 3) continue;
      const col = h2(bx, fila) < 0.5 ? '#c8955a' : '#b8854a';
      R(ctx, bx, by, bw, 7, col); R(ctx, bx, by, bw, 1, '#e0b47a'); R(ctx, bx + bw - 1, by, 1, 7, '#8a5a30');
      if (bw > 8) { R(ctx, bx + (bw >> 1), by, 1, 7, '#e8d0a0'); R(ctx, bx + 2, by + 3, 3, 2, '#6a4a2a'); }
    }
    if (Y % 2 === 0) R(ctx, X, Y, 14, 7, '#c8955a');                                    // il bordo di sinistra pieno (ci si sta sopra)
    R(ctx, X, Y, W, 1, '#e0b47a');
  },
  aiuola(ctx, X, Y, W, H, o) {                                                         // lo spartitraffico, l'aiuola: cemento, terra, erba
    const C = COL.cemento, c = scuro(o.bagnata ? 0.75 : 1);
    R(ctx, X, Y, W, H, c(C[2])); R(ctx, X, Y + 4, W, 1, c(C[3])); R(ctx, X, Y + H - 1, W, 1, c(C[0]));
    for (let y = Y + 5; y < Y + H; y += 6) R(ctx, X, y, W, 1, c(C[1]));
    for (let y = Y; y < Y + H; y += 4) { R(ctx, X, y, 2, 2, '#f0c020'); R(ctx, X + W - 2, y, 2, 2, '#f0c020'); R(ctx, X, y + 2, 2, 2, '#1b1426'); R(ctx, X + W - 2, y + 2, 2, 2, '#1b1426'); }
    R(ctx, X + 2, Y, W - 4, 3, c('#5a3a24')); R(ctx, X + 2, Y, W - 4, 1, c('#4a9a3a'));
    for (let x = X + 3; x < X + W - 3; x += 3) { R(ctx, x, Y - 2, 1, 2, '#3a8a2a'); R(ctx, x + 1, Y - 1, 1, 1, '#7ac458'); }   // i ciuffi d'erba
    if (o.fiori) for (let x = X + 4; x < X + W - 3; x += 5) { R(ctx, x, Y - 4, 1, 3, '#3a8a2a'); R(ctx, x - 1, Y - 5, 3, 2, ['#f0c030', '#e84a8a', '#ffffff'][(x >> 2) % 3]); }
  },
  traliccio(ctx, X, Y, W, H, o) {                                                      // la torre a traliccio: si sta sopra e ci si aggrappa
    const luce = o.bagnata ? '#9ab0cc' : A[4];
    R(ctx, X, Y, W, H, '#2a2e38');
    for (let y = Y + 4; y < Y + H; y += 12) {
      R(ctx, X, y, W, 2, A[2]); R(ctx, X, y, W, 1, A[3]);
      for (let k = 0; k < 10; k++) { R(ctx, X + 3 + Math.round(k * (W - 7) / 9), y + 2 + k, 1, 1, A[1]); R(ctx, X + W - 4 - Math.round(k * (W - 7) / 9), y + 2 + k, 1, 1, A[1]); }
    }
    R(ctx, X, Y, 3, H, A[2]); R(ctx, X, Y, 1, H, luce); R(ctx, X + W - 3, Y, 3, H, A[2]); R(ctx, X + W - 1, Y, 1, H, A[0]);
    R(ctx, X, Y, W, 3, A[3]); R(ctx, X, Y, W, 1, luce);
  },
  serbatoio(ctx, X, Y, W, H) {                                                         // il tanque nero dell'acqua
    R(ctx, X, Y, W, H, '#24262a'); R(ctx, X, Y, W, 2, '#3a3e44');
    for (let y = Y + 5; y < Y + H; y += 5) R(ctx, X, y, W, 1, '#16171a');
    R(ctx, X + 1, Y, 2, H, '#4a4e56'); R(ctx, X + W - 2, Y, 2, H, '#141518');
    R(ctx, X + 8, Y + 8, 16, 6, '#2a6ad0'); R(ctx, X + 9, Y + 9, 14, 1, '#6aa0f0');
  },
  coperchio(ctx, X, Y, W, H) { R(ctx, X, Y, W, H, '#2a2c30'); R(ctx, X, Y, W, 1, '#4a4e56'); R(ctx, X, Y + H - 2, W, 1, '#16171a'); },
  chiosco(ctx, X, Y, W, H, o) {                                                        // il chiosco: lamiera dipinta, il tendone a righe, l'insegna
    const col = o.colore || '#e8a020', c = scuro(o.bagnata ? 0.8 : 1);
    R(ctx, X, Y, W, H, c(col)); R(ctx, X, Y, 1, H, c(tono(col, 1.15))); R(ctx, X + W - 1, Y, 1, H, c(tono(col, 0.7)));
    R(ctx, X, Y, W, 3, c('#e8e4dc')); R(ctx, X, Y, W, 1, c('#ffffff'));
    for (let x = 0; x < W; x += 4) R(ctx, X + x, Y + 3, 2, 5, c('#e83a3a')), R(ctx, X + x + 2, Y + 3, 2, 5, c('#f4f0ea'));
    R(ctx, X + 2, Y + 10, W - 4, 7, '#1b1426'); scrivi(ctx, o.testo || '', X + Math.round(W / 2 - ((o.testo || '').length * 4 - 1) / 2), Y + 11, '#ffd040');
    R(ctx, X + 3, Y + 20, W - 6, 14, '#c8dce4'); R(ctx, X + 3, Y + 20, W - 6, 2, '#e4f0f4');
    for (let x = X + 5; x < X + W - 6; x += 4) R(ctx, x, Y + 28, 3, 5, ['#e8c050', '#c8327a', '#3aa85a', '#f4f0ea'][(x >> 2) % 4]);
    R(ctx, X, Y + 36, W, 1, c(tono(col, 0.6))); for (let y = Y + 40; y < Y + H; y += 6) R(ctx, X + 1, y, W - 2, 1, c(tono(col, 0.82)));
  },
};

/* ════════════ i pezzi del fondale ════════════ */
/* un negozio visto da fuori: l'insegna, la vetrina, dentro la luce e la merce */
function negozio(ctx, x, y, w, h, insegna, colore, tipo = 'vestiti') {
  R(ctx, x, y, w, 9, colore); R(ctx, x, y, w, 1, tono(colore, 1.3)); R(ctx, x, y + 8, w, 1, tono(colore, 0.6));
  scrivi(ctx, insegna, x + Math.round(w / 2 - (insegna.length * 4 - 1) / 2), y + 2, '#ffffff');
  const gy = y + 9, gh = h - 9;
  if (tipo === 'serranda') { R(ctx, x, gy, w, gh, A[1]); for (let k = gy + 1; k < gy + gh; k += 2) R(ctx, x + 1, k, w - 2, 1, A[3]); return; }
  R(ctx, x, gy, w, gh, A[1]); R(ctx, x + 2, gy + 1, w - 4, gh - 1, '#e8dcc0'); R(ctx, x + 2, gy + 1, w - 4, 2, '#fff4d8');
  const vestiti = ['#2a3550', '#c8327a', '#f0c030', '#3aa85a', '#ffffff', '#24304e', '#e85a3a', '#8a4fd6'];
  if (tipo === 'vestiti') {
    R(ctx, x + 5, gy + 6, w - 10, 1, A[2]);
    for (let k = x + 6, n = 0; k < x + w - 8; k += 5, n++) { R(ctx, k, gy + 7, 4, 9 + (n % 3) * 2, vestiti[(n + (x >> 3)) % vestiti.length]); R(ctx, k + 1, gy + 6, 2, 1, A[3]); }
  } else if (tipo === 'jeans') {
    for (let s = gy + 6; s < gy + gh - 4; s += 7) { R(ctx, x + 4, s + 4, w - 8, 1, '#8a6a4a'); for (let k = x + 5; k < x + w - 7; k += 6) R(ctx, k, s, 5, 4, COL.denim[1 + ((k + s) % 3)]); }
  } else if (tipo === 'scarpe') {
    for (let s = gy + 6; s < gy + gh - 3; s += 5) { R(ctx, x + 4, s + 3, w - 8, 1, '#c8b088'); for (let k = x + 5; k < x + w - 6; k += 5) R(ctx, k, s + 1, 4, 2, vestiti[(k + s) % vestiti.length]); }
  } else if (tipo === 'manichini') {
    for (let k = x + 6, n = 0; k < x + w - 8; k += 12, n++) {
      R(ctx, k + 1, gy + 4, 3, 3, '#e8d8c8'); R(ctx, k, gy + 7, 5, 8, vestiti[(n * 3 + (x >> 4)) % vestiti.length]);
      R(ctx, k, gy + 15, 2, 8, COL.denim[2]); R(ctx, k + 3, gy + 15, 2, 8, COL.denim[2]);
    }
  } else if (tipo === 'comida') {
    R(ctx, x + 2, gy + gh - 12, w - 4, 12, '#c8b088'); R(ctx, x + 2, gy + gh - 12, w - 4, 1, '#e8d4ac');
    for (let k = x + 5; k < x + w - 6; k += 7) { R(ctx, k, gy + gh - 16, 5, 4, ['#e8c050', '#c84a2a', '#f4f0ea'][(k >> 3) % 3]); }
    R(ctx, x + 4, gy + 4, w - 8, 6, '#2a2a30'); for (let k = x + 6; k < x + w - 8; k += 6) R(ctx, k, gy + 6, 4, 1, '#ffd040');   // il menù
  }
  R(ctx, x + (w >> 1), gy, 1, gh, A[2]);
  for (let k = 0; k < 8; k++) R(ctx, x + 4 + k, gy + 2 + k * 2, 1, 2, 'rgba(255,255,255,0.45)');   // il riflesso del vetro
}

/* una casa del vicolo o della glorieta: intonaco colorato, le finestre con la reja, il tetto col tanque */
function casa(w, h, colore, seme = 1) {
  const [c, x] = tela(w, h + 12), top = 12;
  R(x, 0, top, w, h, colore); R(x, 0, top, 2, h, tono(colore, 1.12)); R(x, w - 2, top, 2, h, tono(colore, 0.8));
  for (let n = 0; n < (w * h) / 90; n++) R(x, Math.floor(h2(n, seme) * w), top + Math.floor(h2(seme, n) * h), 3 + (n % 3), 2, tono(colore, 0.9));   // le macchie
  const ZOCCOLI = ['#2f6ad0', '#e8473c', '#3aa85a', '#f0c020', '#8a4fd6', '#e86aa0', '#1b8a8a'], zoc = ZOCCOLI[seme % ZOCCOLI.length];
  R(x, 0, top + h - 8, w, 8, zoc); R(x, 0, top + h - 8, w, 1, tono(zoc, 1.25));          // lo zoccolo dipinto
  R(x, 0, top + 2, w, 3, ZOCCOLI[(seme + 3) % ZOCCOLI.length]);                            // la fascia in cima
  const piani = Math.max(1, Math.floor(h / 34));
  for (let p = 0; p < piani; p++) {
    const y0 = top + h - (p + 1) * 34;
    R(x, 0, y0, w, 2, '#d8d0c4'); R(x, 0, y0 + 2, w, 1, tono(colore, 0.75));
    if (p === 0) {                                                                         // il piano terra: la porta di lamiera e una finestra
      const px = 6 + Math.floor(h2(seme, 3) * Math.max(1, w - 30));
      R(x, px, y0 + 10, 12, 24, ['#2a6a5a', '#8a2a2a', '#2a3a7a', '#c8a020', '#6a2a8a'][seme % 5]); R(x, px + 1, y0 + 11, 10, 1, '#ffffff33');
      const insegne = ['TIENDA', 'MINUTOS', 'SE ARRIENDA', 'PAN', 'CERRAJERIA', 'PAPELERIA', 'FRUTAS', 'BARBERIA'], ins = insegne[seme % insegne.length];
      if (w > ins.length * 4 + 8) { const ix = Math.min(w - ins.length * 4 - 4, px + 14); R(x, ix - 2, y0 + 3, ins.length * 4 + 3, 7, '#f4f0ea'); scrivi(x, ins, ix, y0 + 4, ZOCCOLI[(seme + 1) % ZOCCOLI.length]); }
      R(x, px - 6, y0 + 28, 5, 6, '#a0522d'); R(x, px - 7, y0 + 22, 7, 6, '#3a8a2a'); R(x, px - 6, y0 + 21, 2, 2, '#e84a8a');   // la pianta in vaso sulla porta
      for (let k = y0 + 14; k < y0 + 32; k += 4) R(x, px + 1, k, 10, 1, '#00000033');
      if (w > 40) { const fx = px + 18 < w - 16 ? px + 18 : 4; R(x, fx, y0 + 12, 12, 10, '#2a2a34'); for (let k = fx + 1; k < fx + 12; k += 2) R(x, k, y0 + 12, 1, 10, '#1b1426'); R(x, fx, y0 + 22, 12, 1, '#d8d0c4'); }
    } else {
      for (let fx = 5; fx < w - 14; fx += 20) {
        const cornice = ['#f4f0ea', '#2f6ad0', '#e8473c', '#1b8a8a'][(fx + seme + p) % 4];
        R(x, fx - 1, y0 + 8, 14, 15, cornice); R(x, fx, y0 + 9, 12, 13, '#3a4a5a'); R(x, fx, y0 + 9, 12, 4, '#5a7a8a');
        if (h2(fx, seme * 3 + p) < 0.4) R(x, fx + 1, y0 + 10, 5, 10, ['#e8473c', '#f0c020', '#f4f0ea'][(fx + p) % 3]);   // la tenda
        for (let k = fx + 1; k < fx + 12; k += 3) R(x, k, y0 + 9, 1, 13, '#1b1426');      // la reja
        R(x, fx - 1, y0 + 22, 14, 1, '#d8d0c4');
        if (h2(fx, seme + p) < 0.8) { R(x, fx + 1, y0 + 20, 10, 3, '#a0522d'); R(x, fx + 2, y0 + 16, 3, 4, '#3a8a2a'); R(x, fx + 6, y0 + 15, 4, 5, '#4a9a3a'); R(x, fx + 3, y0 + 15, 2, 2, ['#e84a8a', '#f0c020', '#e8473c'][(fx + p) % 3]); }   // le piante sul davanzale
        if (h2(fx + 1, seme + p) < 0.45) { R(x, fx + 12, y0 + 23, 1, 4, '#5a5a5a'); R(x, fx + 10, y0 + 27, 5, 3, '#a0522d'); for (let k = 0; k < 4; k++) R(x, fx + 9 + k, y0 + 30 + (k % 2) * 2, 1, 3 + k, '#3a8a2a'); }   // la pianta che pende
      }
    }
  }
  R(x, 0, top - 1, w, 2, '#c8c0b4');                                                       // il tetto, col tanque e i ferri
  if (w > 30) { const tx = 4 + Math.floor(h2(seme, 9) * (w - 20)); R(x, tx, 2, 12, 10, '#24262a'); R(x, tx, 2, 12, 1, '#4a4e56'); R(x, tx + 1, 2, 1, 10, '#4a4e56'); }
  if (w > 44) { const ax = w - 14; R(x, ax, 3, 8, 6, '#d8d8d0'); R(x, ax + 1, 4, 6, 4, '#b8b8b0'); R(x, ax + 3, 9, 1, 2, '#6a6a6a'); }   // l'antenna parabolica
  if (h2(seme, 11) < 0.6) for (let k = 4; k < Math.min(w - 4, 30); k += 6) { R(x, k, top - 5, 4, 4, '#a0522d'); R(x, k - 1, top - 9, 6, 5, '#3a8a2a'); R(x, k + 1, top - 10, 2, 2, '#e84a8a'); }   // le piante sul tetto
  for (let k = 3; k < w; k += 9) if (h2(k, seme) < 0.4) R(x, k, top - 6, 1, 5, '#6a5a50');
  return contorna(c);
}
/* un albero tondo (il parco, il vicolo); fiori: i guayacanes (gialli, rosa) */
function albero(w = 40, h = 56, seme = 1, fiori = null) {
  const [c, x] = tela(w, h);
  R(x, (w >> 1) - 2, h - 26, 4, 26, '#5a3a24'); R(x, (w >> 1) - 2, h - 26, 1, 26, '#8a5a3a');
  const verdi = ['#1e5a22', '#2e7a2a', '#4a9a3a', '#7ac458'];
  for (let n = 0; n < 70; n++) {
    const a = h2(n, seme) * Math.PI * 2, d = Math.sqrt(h2(seme, n)) * (w / 2 - 4), bx = w / 2 + Math.cos(a) * d, by = (h - 24) / 2 + Math.sin(a) * d * 0.75;
    const t = Math.max(0, Math.min(3, Math.round(2 - Math.sin(a) * 1.4 - Math.cos(a) * 0.8 + (h2(n, 5) - 0.5))));
    R(x, bx - 3, by - 2, 6, 5, verdi[t]);
  }
  if (fiori) for (let n = 0; n < 34; n++) {
    const a = h2(n, seme + 9) * Math.PI * 2, d = Math.sqrt(h2(seme + 9, n)) * (w / 2 - 5);
    R(x, w / 2 + Math.cos(a) * d, (h - 24) / 2 + Math.sin(a) * d * 0.75 - 1, 2, 2, n % 3 ? fiori : tono(fiori, 1.2));
  }
  return contorna(c);
}
/* il carrito delle comidas rápidas: l'ombrellone a spicchi, le salse, la vetrina, la plancha, l'insegna */
function carrito(testo, colore, cibo = 'salchipapa') {
  const W = 56, H = 50, [c, x] = tela(W, H);
  for (let k = 0; k < 8; k++) { const w = 14 + k * 5, x0 = Math.round(W / 2 - w / 2); for (let i = 0; i < w; i++) R(x, x0 + i, 2 + k, 1, 1, Math.floor((i / w) * 8) % 2 ? '#f4f0ea' : colore); }
  for (let i = 0; i < 46; i += 4) R(x, 5 + i, 10, 2, 1, tono(colore, 0.75));
  R(x, 27, 0, 2, 3, A[2]); R(x, 27, 10, 2, 14, A[1]);
  for (const [k, col] of [[0, '#f0a0a0'], [1, '#f0d030'], [2, '#e8a020'], [3, '#f4f0ea']]) { R(x, 8 + k * 4, 19, 3, 5, col); R(x, 8 + k * 4, 18, 3, 1, '#c83a2a'); }   // le salse
  R(x, 4, 24, 48, 16, A[3]); R(x, 4, 24, 48, 1, A[4]); R(x, 4, 39, 48, 1, A[1]);
  R(x, 6, 26, 26, 7, '#c8dce4'); R(x, 6, 26, 26, 1, '#e4f0f4');
  if (cibo === 'salchipapa') { R(x, 8, 29, 22, 4, '#f0c040'); for (let k = 0; k < 4; k++) R(x, 9 + k * 5, 29, 3, 2, '#c84a2a'); }
  else if (cibo === 'hamburguesa') for (let k = 0; k < 3; k++) { const bx = 8 + k * 8; R(x, bx, 28, 6, 2, '#d89040'); R(x, bx, 30, 6, 1, '#3aa85a'); R(x, bx, 31, 6, 1, '#5a3a24'); R(x, bx, 32, 6, 1, '#d89040'); }
  else for (let k = 0; k < 3; k++) { R(x, 8 + k * 8, 30, 7, 2, '#e8c070'); R(x, 9 + k * 8, 29, 5, 1, '#c84a2a'); }
  R(x, 34, 26, 16, 7, '#3a3e48'); R(x, 35, 27, 14, 2, '#1b1b1e'); R(x, 37, 27, 4, 1, '#c84a2a'); R(x, 43, 27, 4, 1, '#c84a2a');   // la plancha
  R(x, 4, 33, 48, 6, colore); scrivi(x, testo, Math.round(28 - (testo.length * 4 - 1) / 2), 34, '#ffffff');
  for (const wx of [12, 42]) { R(x, wx - 3, 40, 7, 7, '#1b1b1e'); R(x, wx - 1, 42, 3, 3, A[2]); }
  R(x, 1, 28, 3, 2, A[1]); R(x, 1, 28, 1, 10, A[1]);
  return contorna(c);
}
/* il tavolino di plastica con le due sedie (e la gaseosa) */
function mesa(colore = '#e8473c') {
  const [c, x] = tela(30, 16), sc = tono(colore, 0.78);
  R(x, 7, 6, 16, 2, colore); R(x, 7, 6, 16, 1, tono(colore, 1.2)); R(x, 14, 8, 2, 8, sc); R(x, 10, 14, 10, 2, sc);
  R(x, 1, 2, 2, 8, colore); R(x, 1, 9, 7, 2, colore); R(x, 1, 11, 1, 5, sc); R(x, 6, 11, 1, 5, sc);
  R(x, 27, 2, 2, 8, colore); R(x, 22, 9, 7, 2, colore); R(x, 22, 11, 1, 5, sc); R(x, 28, 11, 1, 5, sc);
  R(x, 10, 2, 2, 4, '#3a1a0a'); R(x, 10, 1, 2, 1, '#e8473c'); R(x, 15, 5, 6, 1, '#f4f0ea'); R(x, 16, 4, 4, 1, '#f0c040');
  return contorna(c);
}
/* il D1: la fascia rossa, il logo, le vetrine con gli scaffali, la porta, i carrelli */
function d1() {
  const W = 132, H = 74, [c, x] = tela(W, H);
  R(x, 0, 14, W, H - 14, '#f4f0ea'); R(x, 0, 14, W, 2, '#ffffff'); R(x, W - 2, 14, 2, H - 14, '#c8c4ba');
  R(x, 0, 2, W, 14, '#e3141b'); R(x, 0, 2, W, 1, '#ff5a5a'); R(x, 0, 15, W, 1, '#a00c10');
  R(x, 8, 0, 32, 28, '#e3141b'); R(x, 8, 0, 32, 1, '#ff5a5a'); R(x, 39, 0, 1, 28, '#a00c10'); R(x, 8, 27, 32, 1, '#a00c10');
  scriviGrande(x, 'D1', 12, 6, '#ffffff', 3);
  R(x, 46, 22, 80, 46, A[1]); R(x, 47, 23, 78, 45, '#d8eef8'); R(x, 47, 23, 78, 8, '#f4fbff');
  for (let k = 0; k < 4; k++) { const sy = 34 + k * 8; R(x, 49, sy, 34, 1, '#c8b088'); for (let i = 0; i < 8; i++) R(x, 50 + i * 4, sy - 3, 3, 3, ['#e3141b', '#f0c020', '#2f7bd6', '#3aa85a', '#f4f0ea'][(i + k) % 5]); }
  R(x, 86, 23, 1, 45, A[2]); R(x, 92, 30, 28, 38, A[2]); R(x, 93, 31, 26, 37, '#e8f6fc'); R(x, 105, 30, 1, 38, A[2]);
  for (let k = 0; k < 6; k++) R(x, 50 + k * 4, 25 + k * 2, 1, 2, '#ffffff');
  for (const cx of [6, 22]) { R(x, cx, 56, 14, 1, A[3]); R(x, cx, 56, 1, 9, A[3]); R(x, cx + 13, 56, 1, 9, A[3]); R(x, cx, 64, 14, 1, A[3]); for (let k = cx + 3; k < cx + 13; k += 3) R(x, k, 57, 1, 7, A[2]); R(x, cx + 2, 66, 2, 2, '#1b1b1e'); R(x, cx + 11, 66, 2, 2, '#1b1b1e'); }
  return contorna(c);
}
/* il parquecito: l'altalena e lo scivolo */
function columpio() {
  const [c, x] = tela(34, 28);
  R(x, 2, 2, 30, 2, '#e8473c'); R(x, 2, 2, 30, 1, '#ff7a6a');
  for (const [a, b] of [[3, 0], [30, 1]]) for (let y = 4; y < 28; y++) R(x, a + (b ? 1 : -1) * Math.floor((y - 4) / 6), y, 2, 1, '#2f7bd6');
  for (const sx of [10, 21]) { R(x, sx, 4, 1, 16, A[2]); R(x, sx + 4, 4, 1, 16, A[2]); R(x, sx - 1, 20, 7, 2, '#f0c020'); }
  return contorna(c);
}
function tobogan() {
  const [c, x] = tela(36, 28);
  for (let y = 4; y < 28; y += 4) R(x, 3, y, 8, 1, A[2]); R(x, 2, 2, 1, 26, A[1]); R(x, 11, 2, 1, 26, A[1]);
  R(x, 2, 2, 12, 2, '#3aa85a');
  for (let k = 0; k < 22; k++) R(x, 12 + k, 3 + Math.round(k * 1.05), 3, 2, k % 2 ? '#f0c020' : '#f8d040');
  return contorna(c);
}
/* un palo della luce di cemento, col traverso, gli isolatori e il trasformatore */
function poste(ctx, x, terra, h = 84) {
  R(ctx, x, terra - h, 3, h, '#a8a498'); R(ctx, x, terra - h, 1, h, '#c8c4b8'); R(ctx, x + 2, terra - h, 1, h, '#7a766c');
  R(ctx, x - 9, terra - h + 4, 21, 2, '#6a6660'); for (const k of [-8, -3, 5, 10]) R(ctx, x + k, terra - h + 2, 1, 2, '#e8e4dc');
  R(ctx, x + 3, terra - h + 14, 7, 11, '#7a8088'); R(ctx, x + 3, terra - h + 14, 7, 1, '#9aa0a8'); R(ctx, x + 4, terra - h + 17, 5, 1, '#5a6068');
  R(ctx, x - 3, terra - h + 40, 9, 5, '#f0c020'); R(ctx, x - 2, terra - h + 41, 7, 3, '#1b1426');    // un avviso giallo
}
/* dove stanno i pali della luce nelle stanze coi fili (in tile della stanza), e a che altezza è la terra */
const PALI = { comidas: [[1, 15], [24, 16], [47, 15]], glorieta: [[3, 17], [33, 15], [61, 18], [88, 17]], callejon: [[2, 18], [27, 18], [52, 18]],
               arreglos: [[4, 10], [30, 10], [52, 10]], quebrada: [[6, 17], [36, 19]] };
/* una ciminiera di mattoni del parco (le alte, del livello 3): si stringe in alto, coi cerchi di cemento */
function ciminiera(h = 150) {
  const W = 26, [c, x] = tela(W, h);
  for (let y = 0; y < h; y++) {
    const k = y / h, w = Math.round(14 + k * 10), x0 = (W - w) >> 1;
    for (let xx = x0; xx < x0 + w; xx++) {
      const fila = y >> 2, ly = y & 3, sf = (fila & 1) * 4, lx = (xx + sf) % 8;
      const q = h2(((xx + sf) >> 3) * 31 + fila * 7, 3), t = q < 0.1 ? 0 : q < 0.5 ? 2 : 3;
      x.fillStyle = ly === 3 || lx === 7 ? COL.malta : COL.mattone[xx - x0 < 3 ? Math.min(4, t + 1) : xx - x0 > w - 4 ? Math.max(0, t - 2) : t];
      x.fillRect(xx, y, 1, 1);
    }
  }
  for (let y = 18; y < h - 8; y += 34) { const w = Math.round(16 + (y / h) * 10), x0 = (W - w) >> 1; R(x, x0, y, w, 3, COL.cemento[2]); R(x, x0, y, w, 1, COL.cemento[4]); }
  R(x, 4, 0, 18, 4, COL.mattone[0]); R(x, 4, 0, 18, 1, COL.mattone[2]);
  return contorna(c);
}
/* una fila di palazzi del Centro de la Moda, col piede a terra in y */
function palazzi(ctx, x0, x1, terra, seme = 1) {
  const insegne = [[['JEANS', '#2f6ad0'], ['MODA', '#e04a6a'], ['TELAS', '#e8a020']], [['BLUSAS', '#8a4fd6'], ['DENIM', '#24304e'], ['CALZADO', '#3aa85a']], [['OUTLET', '#e04a6a'], ['JEANS', '#2f6ad0'], ['MODA', '#c8327a']]];
  const negozi = [['serranda', 'vetrina', 'aperto'], ['aperto', 'serranda', 'vetrina'], ['vetrina', 'aperto', 'serranda']];
  for (let x = x0, n = seme; x < x1; x += 176, n++) ctx.drawImage(edificio({ insegne: insegne[n % 3], negozi: negozi[n % 3], banner: n % 2 === 0 }), x, terra - 100);
}
/* il marciapiede di là dalla strada: dal piede dei palazzi fino all'asfalto */
function marciapiedeLontano(ctx, x0, x1, y0, y1, bagnato = false) {
  const C = COL.cemento, c = scuro(bagnato ? 0.75 : 1), m = Math.min(y1 - y0, 10);       // il marciapiede di là (10 px), poi la corsia lontana
  R(ctx, x0, y0, x1 - x0, m, c(C[2])); R(ctx, x0, y0, x1 - x0, 3, c(C[3]));
  for (let x = x0; x < x1; x += 16) R(ctx, x, y0, 1, 3, c(C[1]));
  R(ctx, x0, y0 + m - 3, x1 - x0, 3, c(C[1])); for (let x = x0; x < x1; x += 8) R(ctx, x, y0 + m - 3, 4, 1, '#c8a020');   // il cordolo giallo
  if (y1 - y0 > m) {
    R(ctx, x0, y0 + m, x1 - x0, y1 - y0 - m, c(COL.asfalto[2])); R(ctx, x0, y0 + m, x1 - x0, 1, c(COL.asfalto[3]));
    for (let x = x0; x < x1; x += 24) R(ctx, x, y0 + m + Math.round((y1 - y0 - m) / 2), 10, 1, '#d8d4c8');
  }
}
/* un lampione della strada */
function lampione(ctx, x, terra, h = 64) {
  R(ctx, x, terra - h, 2, h, A[1]); R(ctx, x, terra - h, 1, h, A[3]);
  R(ctx, x, terra - h, 12, 2, A[1]); R(ctx, x + 8, terra - h + 2, 6, 2, '#e8e4c0'); R(ctx, x - 2, terra - 2, 6, 2, A[0]);
}
function scriviGrande(ctx, t, x, y, col, s = 2) {
  const [c, cx] = tela(t.length * 4, 5); scrivi(cx, t, 0, 0, col);
  ctx.imageSmoothingEnabled = false; ctx.drawImage(c, 0, 0, c.width, 5, x, y, c.width * s, 5 * s);
}

/* ════════════ i fondali, stanza per stanza ════════════ */
const FONDI = {
  /* la zona delle comidas rápidas, fuori dal Centro de la Moda: il portico (di lì si torna), il D1, i palazzi, gli alberi,
     i carritos di salchipapas, hamburguesas e perros, i tavolini di plastica, le lucine; il parquecito sullo spartitraffico */
  comidas(ctx, r) {
    const X = (k) => r.x0 + k * T, Y = (k) => r.y0 + k * T;
    marciapiedeLontano(ctx, r.x0, r.x1, Y(15), Y(19));
    // dietro: i palazzi colorati, il D1, il Centro de la Moda col portico
    let x = X(10); for (const [col, w, h, sd] of [['#e8d8a0', 64, 96, 2], ['#5aa8a0', 56, 120, 6], ['#d86a6a', 72, 84, 4]]) { const c = casa(w, h, col, sd); ctx.drawImage(c, x, Y(15) - c.height + 2); x += w + 2; }
    const d = d1(); ctx.drawImage(d, X(33), Y(15) - d.height);
    { const c = casa(64, 110, '#c8b0d8', 7); ctx.drawImage(c, X(50), Y(15) - c.height + 2); }
    R(ctx, X(0), Y(1), 80, Y(15) - Y(1), COL.cemento[3]); R(ctx, X(0), Y(1), 80, 2, COL.cemento[4]); R(ctx, X(0) + 78, Y(1), 2, Y(15) - Y(1), COL.cemento[1]);
    R(ctx, X(0), Y(3), 80, 12, '#a8327a'); scrivi(ctx, 'CENTRO DE LA MODA', X(0) + 6, Y(3) + 4, '#ffffff');
    R(ctx, X(0) + 2, Y(15) - 38, 30, 38, A[1]); R(ctx, X(0) + 3, Y(15) - 37, 28, 37, '#cfe8f4'); R(ctx, X(0) + 3, Y(15) - 37, 28, 8, '#f4fbff'); R(ctx, X(0) + 17, Y(15) - 38, 1, 38, A[2]);
    for (let k = 0; k < 3; k++) { R(ctx, X(0) + 40 + k * 12, Y(6), 9, 20, '#5a8ea2'); R(ctx, X(0) + 40 + k * 12, Y(6), 9, 6, '#9ccadc'); }
    // gli alberi (tanti): mango, guayacanes gialli e rosa
    for (const [ax, s, w, h, f] of [[17, 1, 48, 70, null], [36, 2, 44, 64, '#f0c020'], [57, 3, 40, 58, '#e88ab8'], [22, 5, 36, 50, null]]) { const a = albero(w, h, s, f); ctx.drawImage(a, X(ax) - w / 2, Y(15) - h + 4); }
    // i carritos e i tavolini sulle plazoletas
    for (const [cx, t, col, cibo] of [[6, 'SALCHIPAPAS', '#e8473c', 'salchipapa'], [13, 'SALCHIPAPAS', '#f08a24', 'salchipapa'], [29.5, 'PERROS', '#2f7bd6', 'perro'], [47.5, 'HAMBURGUESAS', '#3aa85a', 'hamburguesa']]) { const c = carrito(t, col, cibo); ctx.drawImage(c, X(cx) - 28, Y(15) - c.height); }
    for (const [mx, col] of [[2, '#e8473c'], [10, '#f4f0ea'], [57, '#2f7bd6']]) { const m = mesa(col); ctx.drawImage(m, X(mx) - 15, Y(15) - m.height); }
    // il parquecito dello spartitraffico: la panchina, i fiori
    R(ctx, X(27), Y(16) - 6, 18, 2, '#6b4423'); R(ctx, X(27), Y(16) - 6, 18, 1, '#8a5a3a'); R(ctx, X(27) + 2, Y(16) - 4, 1, 4, A[1]); R(ctx, X(27) + 15, Y(16) - 4, 1, 4, A[1]); R(ctx, X(27), Y(16) - 11, 18, 2, '#6b4423');
    // le lucine tra gli alberi
    for (let k = 0; k < 30; k++) R(ctx, X(2) + k * 6, Y(9) + Math.round(Math.sin(k * 0.5) * 3), 2, 2, ['#ffe060', '#ff7a5a', '#7aff9a', '#7ac8ff'][k % 4]);
    for (const [px, terra] of PALI.comidas) poste(ctx, X(px), Y(terra));
  },

  /* la Carrera 52D: l'uscita del centro commerciale, i palazzi di mattoni, la palma sullo spartitraffico, il parcheggio */
  carrera52(ctx, r) {
    const X = (k) => r.x0 + k * T, Y = (k) => r.y0 + k * T, terra = Y(17);
    marciapiedeLontano(ctx, r.x0, r.x1, terra, Y(19));
    palazzi(ctx, X(8), X(62), terra, 1);
    // il Centro de la Moda: la facciata di cemento con la fascia magenta
    R(ctx, X(0), Y(3), 88, terra - Y(3), COL.cemento[3]); R(ctx, X(0), Y(3), 88, 2, COL.cemento[4]); R(ctx, X(0) + 86, Y(3), 2, terra - Y(3), COL.cemento[1]);
    R(ctx, X(0), Y(5), 88, 14, '#a8327a'); scrivi(ctx, 'CENTRO DE LA MODA', X(0) + 10, Y(5) + 5, '#ffffff');
    for (let k = 0; k < 4; k++) { R(ctx, X(0) + 6 + k * 20, Y(8), 14, 22, '#5a8ea2'); R(ctx, X(0) + 6 + k * 20, Y(8), 14, 6, '#9ccadc'); }
    R(ctx, X(0) + 20, terra - 40, 48, 40, A[1]); R(ctx, X(0) + 21, terra - 39, 46, 39, '#cfe8f4'); R(ctx, X(0) + 44, terra - 40, 1, 40, A[2]);
    // la palma sullo spartitraffico
    const p = palma(); ctx.drawImage(p, X(28) - 22, Y(15) - p.height + 2);
    // il parcheggio in fondo: la P blu, la freccia giù
    R(ctx, X(60), Y(4), 80, terra - Y(4), COL.cemento[2]); for (let y = Y(6); y < terra - 8; y += 24) R(ctx, X(60), y, 80, 4, COL.cemento[4]);
    R(ctx, X(63), Y(7), 16, 16, '#2f6ad0'); scriviGrande(ctx, 'P', X(63) + 5, Y(7) + 3, '#ffffff', 2);
    scrivi(ctx, 'PARQUEADERO', X(66) - 4, Y(7) + 20, '#2a2e38'); R(ctx, X(68), Y(11), 4, 6, '#f0c020'); R(ctx, X(68) - 2, Y(11) + 6, 8, 2, '#f0c020'); R(ctx, X(68), Y(11) + 8, 4, 2, '#f0c020');
    for (const lx of [X(12), X(36), X(56)]) lampione(ctx, lx, lx === X(36) ? Y(15) : lx === X(12) ? Y(17) : Y(15), 70);
  },

  /* la quebrada: il parque giù nella sponda; gli alberi, le guaduas, le felci, l'acqua che scorre, il carrito delle salchipapas */
  quebrada(ctx, r) {
    const X = (k) => r.x0 + k * T, Y = (k) => r.y0 + k * T, W = r.x1 - r.x0;
    // sopra, la strada: i palazzi di là
    let x = r.x0; for (const [col, w, h, sd] of [['#f0c020', 64, 90, 8], ['#2f7bd6', 72, 110, 9], ['#e86aa0', 64, 80, 10], ['#3aa85a', 64, 100, 11]]) { const c = casa(w, h, col, sd); ctx.drawImage(c, x, Y(17) - c.height + 2); x += w; }
    // giù: il verde fitto della sponda
    R(ctx, r.x0, Y(19), W, Y(35) - Y(19), '#2e5a2a');
    for (let n = 0; n < 90; n++) { const bx = r.x0 + h2(n, 3) * W, by = Y(19) + h2(3, n) * (Y(35) - Y(19)); R(ctx, bx - 4, by - 3, 9, 7, ['#3a7a2a', '#2a6a2a', '#4a8a3a', '#1e4a22'][n % 4]); }
    for (const gx of [X(7), X(13), X(34)]) for (let k = 0; k < 3; k++) { const xx = gx + k * 3; R(ctx, xx, Y(19), 2, Y(35) - Y(19), k % 2 ? '#8aa040' : '#a8b850'); for (let y = Y(20); y < Y(35); y += 9) R(ctx, xx, y, 2, 1, '#5a7030'); }   // le guaduas
    for (const [ax, s, f] of [[18, 4, null], [30, 6, '#f0c020'], [10, 7, null]]) { const a = albero(52, 72, s, f); ctx.drawImage(a, X(ax) - 26, Y(35) - 70); }
    // l'acqua della quebrada, dietro il sentiero, con la cascatella
    R(ctx, r.x0, Y(35) - 6, W, 6, '#4a7a8a'); for (let k = 0; k < W; k += 7) R(ctx, r.x0 + k, Y(35) - 5 + (k % 3), 4, 1, '#9cc8d4');
    R(ctx, X(24), Y(31), 6, Y(35) - Y(31) - 4, '#9cc8d4'); R(ctx, X(24) + 1, Y(31), 2, Y(35) - Y(31) - 4, '#d8f0f8');
    for (let k = 0; k < 6; k++) R(ctx, X(4) + k * 40, Y(35) - 3, 6, 3, '#8a8680');                  // le pietre
    // il carrito delle salchipapas, coi tavolini
    { const c = carrito('SALCHIPAPAS', '#e8473c', 'salchipapa'); ctx.drawImage(c, X(7) - 28, Y(35) - c.height); }
    { const m = mesa('#f0c020'); ctx.drawImage(m, X(14), Y(35) - m.height); }
    // i graffiti sul muro della sponda (li copre il muro: qui solo dove si vede, nel fondale accanto)
    for (const [px, terra] of PALI.quebrada) poste(ctx, X(px), Y(terra));
  },

  /* sotto il viadotto: di sopra la strada col traffico (le case di là); sotto il parquecito lungo la quebrada: il banchetto
     del sarto (arreglos de ropa), l'altalena, lo scivolo, il carrito delle hamburguesas, i graffiti sui piloni */
  arreglos(ctx, r) {
    const X = (k) => r.x0 + k * T, Y = (k) => r.y0 + k * T, W = r.x1 - r.x0;
    let x = r.x0 - 8; for (const [col, w, h, sd] of [['#e86aa0', 64, 70, 12], ['#f0c020', 56, 80, 13], ['#5aa8a0', 72, 74, 14], ['#d86a6a', 64, 78, 15], ['#8a9ad0', 72, 70, 16]]) { const c = casa(w, h, col, sd); ctx.drawImage(c, x, Y(10) - c.height + 2); x += w; }
    // la ringhiera del viadotto
    R(ctx, r.x0, Y(10) - 7, W, 1, A[3]); for (let k = r.x0; k < r.x1; k += 4) R(ctx, k, Y(10) - 6, 1, 6, A[2]);
    // sotto: l'ombra dell'impalcato, il parque al sole più in là
    R(ctx, r.x0, Y(12), W, Y(28) - Y(12), '#7aa8c8'); R(ctx, r.x0, Y(20), W, Y(28) - Y(20), '#5a8a3a'); R(ctx, r.x0, Y(20), W, 2, '#7aaa4a');
    for (const [ax, s, f] of [[5, 21, null], [22, 22, '#e88ab8'], [36, 23, null], [44, 24, '#f0c020']]) { const a = albero(48, 64, s, f); ctx.drawImage(a, X(ax) - 24, Y(28) - 62); }
    ctx.drawImage(columpio(), X(29), Y(28) - 28); ctx.drawImage(tobogan(), X(33), Y(28) - 28);
    R(ctx, r.x0, Y(12), W, 10, 'rgba(20,24,40,0.45)'); R(ctx, r.x0, Y(12) + 10, W, 8, 'rgba(20,24,40,0.2)');   // l'ombra sotto l'impalcato
    // il banchetto del sarto: il telone blu, la macchina da cucire, i jeans appesi, l'insegna
    R(ctx, X(2), Y(17), 64, 3, '#2f6ad0'); R(ctx, X(2), Y(17), 64, 1, '#6aa0f0'); R(ctx, X(2), Y(17) + 3, 1, Y(28) - Y(17) - 3, A[1]); R(ctx, X(10), Y(17) + 3, 1, Y(28) - Y(17) - 3, A[1]);
    R(ctx, X(2) + 4, Y(19), 56, 7, '#f4f0ea'); scrivi(ctx, 'ARREGLOS DE ROPA', X(2) + 5, Y(19) + 1, '#2f6ad0');
    R(ctx, X(2) + 4, Y(20) + 4, 56, 1, A[2]); for (let k = 0; k < 6; k++) R(ctx, X(2) + 8 + k * 9, Y(20) + 5, 6, 12, [COL.denim[2], '#1b1b22', COL.denim[1], '#f4f0ea', COL.denim[3], '#1b1b22'][k]);
    ctx.drawImage(macchinaCucire(), X(10) + 2, Y(25) - 18);
    // il carrito delle hamburguesas, e la sua mesa
    { const c = carrito('HAMBURGUESAS', '#3aa85a', 'hamburguesa'); ctx.drawImage(c, X(40) - 28, Y(28) - c.height); }
    // i graffiti sui piloni
    for (const [px, terra] of PALI.arreglos) poste(ctx, X(px), Y(terra), 70);
  },

  /* Calle 86: i portici coi negozi (le saracinesche, le vetrine), le case colorate, il cielo che si copre */
  vitrinas(ctx, r) {
    const X = (k) => r.x0 + k * T, Y = (k) => r.y0 + k * T, terra = Y(18);
    // i palazzi: il primo piano dietro i portici, il piano terra coi negozi
    for (const [a, b, col] of [[0, 25, null], [25, 42, '#5aa8a0'], [42, 70, null]]) {
      if (col) { const c = casa(X(b) - X(a), terra - Y(3), col, 3); ctx.drawImage(c, X(a), Y(3) - 12); continue; }
      mattoni(ctx, X(a), Y(2), X(b) - X(a), terra - Y(2), a + 5);
      R(ctx, X(a), Y(2) - 3, X(b) - X(a), 3, COL.cemento[3]); R(ctx, X(a), Y(2) - 3, X(b) - X(a), 1, COL.cemento[4]);
      for (let x = X(a) + 8; x < X(b) - 24; x += 40) { R(ctx, x - 1, Y(3), 26, 28, A[2]); R(ctx, x, Y(3) + 1, 24, 26, COL.vetro[1]); R(ctx, x, Y(3) + 1, 24, 9, COL.vetro[2]); }
    }
    const neg = [['JEANS', '#2f6ad0', 'jeans'], ['MODA', '#e04a6a', 'manichini'], ['TELAS', '#e8a020', 'vestiti'], ['BLUSAS', '#8a4fd6', 'vestiti'], ['CALZADO', '#3aa85a', 'scarpe'], ['OUTLET', '#c8327a', 'manichini']];
    for (const [a, b, k] of [[1, 9, 0], [11, 16, 1], [18, 22, 2], [23, 28, 4], [29, 34, 3], [36, 42, 5], [43, 53, 0]]) negozio(ctx, X(a) + 2, Y(12), X(b) - X(a) - 4, terra - Y(12), ...neg[k]);
    ctx.drawImage(vetrina(), X(44) + 8, terra - 27);
    for (const k of [10, 22, 28, 38]) { const px = X(k) + (k === 22 || k === 38 ? 2 : 0); mattoni(ctx, px, Y(12), 6, terra - Y(12), k); R(ctx, px, Y(12), 1, terra - Y(12), 'rgba(255,220,180,0.3)'); R(ctx, px + 5, Y(12), 1, terra - Y(12), 'rgba(40,10,10,0.35)'); }
  },

  /* Wellness center: dentro nero e verde slime, gli specchi, il rack, i kettlebell; sotto il portico con l'ingresso */
  gimnasio(ctx, r) {
    const X = (k) => r.x0 + k * T, Y = (k) => r.y0 + k * T;
    // il palazzo
    mattoni(ctx, X(5), Y(0), r.x1 - X(5), Y(18) - Y(0), 9);
    // dentro: il muro nero, la fascia verde, gli specchi
    R(ctx, X(6), Y(3), X(49) - X(6), Y(11) - Y(3), '#141618');
    R(ctx, X(6), Y(3) + 4, X(49) - X(6), 3, '#7cff3a'); R(ctx, X(6), Y(3) + 7, X(49) - X(6), 1, '#3a8a1a');
    for (let x = X(8); x < X(47); x += 40) {
      R(ctx, x, Y(5), 34, 36, A[2]); R(ctx, x + 1, Y(5) + 1, 32, 34, '#8aa0aa'); R(ctx, x + 1, Y(5) + 1, 32, 6, '#a8bcc4');
      for (let k = 0; k < 10; k++) R(ctx, x + 4 + k * 2, Y(5) + 6 + k * 3, 1, 3, 'rgba(255,255,255,0.4)');
    }
    // il lucernario: la luce che scende
    ctx.fillStyle = 'rgba(255,250,220,0.18)'; ctx.beginPath(); ctx.moveTo(X(20), Y(3)); ctx.lineTo(X(25), Y(3)); ctx.lineTo(X(27), Y(11)); ctx.lineTo(X(18), Y(11)); ctx.fill();
    // il rack dei bilancieri (la sbarra è la piattaforma), i dischi; le panche, i kettlebell, i manubri
    R(ctx, X(27), Y(8), 2, Y(11) - Y(8), A[1]); R(ctx, X(31) + 6, Y(8), 2, Y(11) - Y(8), A[1]);
    for (const [dx, raggio] of [[-3, 6], [42, 6]]) { R(ctx, X(27) + dx, Y(8) - raggio + 3, 3, raggio * 2 - 2, '#1b1b1e'); R(ctx, X(27) + dx + 1, Y(8) - raggio + 4, 1, raggio * 2 - 4, '#7cff3a'); }
    R(ctx, X(42), Y(11) - 6, 16, 3, '#2a2a2e'); R(ctx, X(42) + 2, Y(11) - 3, 2, 3, A[1]); R(ctx, X(42) + 12, Y(11) - 3, 2, 3, A[1]);
    for (let k = 0; k < 4; k++) { const kx = X(18) + k * 7; R(ctx, kx, Y(11) - 5, 5, 5, '#1b1b1e'); R(ctx, kx + 1, Y(11) - 7, 3, 2, A[2]); R(ctx, kx + 1, Y(11) - 4, 1, 1, '#7cff3a'); }
    for (let k = 0; k < 3; k++) { const dx = X(7) + 4; R(ctx, dx, Y(5) + 4 + k * 7, 10, 2, A[2]); R(ctx, dx - 2, Y(5) + 3 + k * 7, 3, 4, '#1b1b1e'); R(ctx, dx + 9, Y(5) + 3 + k * 7, 3, 4, '#1b1b1e'); }
    // sotto: il portico, l'ingresso della palestra
    R(ctx, X(5), Y(13), r.x1 - X(5), Y(18) - Y(13), '#2a2228');
    R(ctx, X(14), Y(13) + 4, 40, 7, '#101214'); scrivi(ctx, 'WELLNESS', X(14) + 4, Y(13) + 5, '#7cff3a');
    R(ctx, X(14) + 6, Y(14) + 4, 28, Y(18) - Y(14) - 4, '#1b1b1e'); R(ctx, X(14) + 7, Y(14) + 5, 26, Y(18) - Y(14) - 5, '#2a3a2a'); R(ctx, X(14) + 20, Y(14) + 4, 1, Y(18) - Y(14) - 4, '#7cff3a');
    negozio(ctx, X(26), Y(13) + 2, 64, Y(18) - Y(13) - 2, 'PROTEINA', '#3a8a1a', 'comida');
  },

  /* i tetti: gli altri tetti attorno, i tanques, le antenne, la pergola sopra il lucernario, la terrazza dei musicanti */
  techos(ctx, r) {
    const X = (k) => r.x0 + k * T, Y = (k) => r.y0 + k * T;
    // i tetti lontani (più bassi, più grigi)
    for (let x = r.x0 - 10, n = 0; x < r.x1; n++) {
      const w = 40 + Math.floor(h2(n, 4) * 50), h = 20 + Math.floor(h2(n, 5) * 40), col = ['#8a6a5a', '#9a8a7a', '#7a8a8a', '#a07a5a'][n % 4];
      R(ctx, x, Y(19) - h, w, h, col); R(ctx, x, Y(19) - h, w, 2, tono(col, 1.2));
      for (let k = x + 4; k < x + w - 8; k += 12) R(ctx, k, Y(19) - h + 6, 6, 6, '#4a5a6a');
      if (h2(n, 6) < 0.6) { R(ctx, x + 6, Y(19) - h - 8, 10, 8, '#24262a'); }
      if (h2(n, 7) < 0.5) { R(ctx, x + w - 8, Y(19) - h - 20, 1, 20, A[1]); R(ctx, x + w - 12, Y(19) - h - 16, 9, 1, A[1]); }
      x += w + 2;
    }
    // la pergola: i pali sotto la grata
    for (const px of [X(18) + 1, X(26) + 5]) { R(ctx, px, Y(11), 2, Y(19) - Y(11), A[1]); R(ctx, px, Y(11), 1, Y(19) - Y(11), A[3]); }
    // la luce del lucernario (la palestra sotto)
    R(ctx, X(20), Y(19), X(25) - X(20), Y(23) - Y(19), '#2a3a2a'); R(ctx, X(20), Y(22), X(25) - X(20), 8, 'rgba(124,255,58,0.25)');
    // la terrazza coperta: il palo, le piante, le lucine
    R(ctx, X(38) + 1, Y(11), 2, Y(19) - Y(11), A[1]);
    for (let k = 0; k < 9; k++) R(ctx, X(39) + k * 7, Y(11) + 2 + Math.round(Math.sin(k * 0.7) * 2), 2, 2, ['#ffe060', '#ff7a5a', '#7aff9a'][k % 3]);
    for (const px of [X(39), X(44)]) { R(ctx, px, Y(19) - 7, 7, 7, '#a0522d'); R(ctx, px - 1, Y(19) - 14, 9, 8, '#3a8a2a'); R(ctx, px + 1, Y(19) - 15, 4, 3, '#7ac458'); }
    // l'antenna in cima alla torre, col lampeggiante
    R(ctx, X(65), Y(0), 1, Y(4) - Y(0), A[1]); R(ctx, X(65) - 1, Y(0), 3, 2, '#e83a3a');
    // la ringhiera della passerella
    R(ctx, X(67), Y(4) - 8, X(75) - X(67), 1, A[3]); for (let x = X(67); x < X(75); x += 4) R(ctx, x, Y(4) - 7, 1, 7, A[2]);
  },

  /* la Glorieta de Santa María: l'incrocio grande sotto la pioggia, le case, la pensilina coi pali, il monumento */
  glorieta(ctx, r) {
    const X = (k) => r.x0 + k * T, Y = (k) => r.y0 + k * T, terra = Y(17);
    marciapiedeLontano(ctx, r.x0, r.x1, terra, Y(19), true);
    const case_ = [['#f0b030', 72, 70], ['#2ab0a0', 64, 90], ['#e8505a', 80, 64], ['#7a8ae8', 72, 100], ['#f0e060', 64, 76], ['#8ad050', 80, 84], ['#f07ab0', 72, 70], ['#2ab0a0', 64, 90], ['#e8505a', 80, 64], ['#f0e060', 64, 76]];
    let x = r.x0 - 8; for (const [col, w, h] of case_) { if (x > r.x1) break; const c = casa(w, h, col, (x >> 3) % 7); ctx.drawImage(c, x, terra - c.height + 2); x += w + 4; }
    // il monumento della glorieta: il prato tondo, la scultura
    R(ctx, X(26), terra - 10, 96, 10, '#3a7a2a'); R(ctx, X(26), terra - 10, 96, 2, '#5a9a3a');
    R(ctx, X(31), terra - 46, 8, 36, '#8a8a80'); R(ctx, X(31), terra - 46, 2, 36, '#aaa89c'); R(ctx, X(29), terra - 50, 12, 4, '#6a6a62');
    R(ctx, X(30) + 2, terra - 62, 6, 12, '#5a7a6a'); R(ctx, X(30) + 4, terra - 66, 3, 4, '#5a7a6a');
    // la pensilina della fermata: i pali sotto il tetto, il pannello, la panchina
    for (const px of [X(14) + 2, X(22) + 4]) { R(ctx, px, Y(14), 2, Y(17) - Y(14), A[1]); R(ctx, px, Y(14), 1, Y(17) - Y(14), A[3]); }
    R(ctx, X(15), Y(14), 12, 20, '#2a2e38'); R(ctx, X(15) + 1, Y(14) + 1, 10, 18, '#e8a020'); scrivi(ctx, 'MIO', X(15) + 1, Y(14) + 3, '#1b1426');
    R(ctx, X(17), Y(17) - 6, 22, 2, '#6b4423'); R(ctx, X(17), Y(17) - 6, 22, 1, '#8a5a3a'); R(ctx, X(17) + 2, Y(17) - 4, 1, 4, A[1]); R(ctx, X(17) + 19, Y(17) - 4, 1, 4, A[1]);
    R(ctx, X(17), Y(17) - 12, 22, 2, '#6b4423');
    scrivi(ctx, 'PARADERO', X(15), Y(13) - 7, '#ffffff');
    // le palme
    const p = palma(); ctx.drawImage(p, X(39) - 22, Y(15) - p.height + 2); ctx.drawImage(p, X(73) - 22, Y(15) - p.height + 2);
    for (const lx of [X(4), X(60), X(86)]) lampione(ctx, lx, lx === X(60) ? Y(12) : Y(17), 64);
    roba(ctx, r, [[8, 'moto'], [26, 'vasi'], [46, 'frutas'], [66, 'bici'], [80, 'vasi']], 17);
    for (const [px, terra] of PALI.glorieta) poste(ctx, X(px), Y(terra));
  },

  /* il vicolo: le case strette, le grondaie, il palazzo che passa sopra, il garage */
  callejon(ctx, r) {
    const X = (k) => r.x0 + k * T, Y = (k) => r.y0 + k * T, terra = Y(18);
    const fila = [['#f0e060', 48, 100, 1], ['#e8505a', 56, 120, 2], ['#2ab0a0', 64, 96, 3], ['#b08ae8', 72, 140, 4], ['#f0b030', 64, 110, 5], ['#8ad050', 72, 100, 6], ['#f07ab0', 64, 120, 7]];
    let x = r.x0 - 4; for (const [col, w, h, s] of fila) { if (x > r.x1) break; const c = casa(w, h, col, s); ctx.drawImage(c, x, terra - c.height + 2); x += w; }
    // le grondaie che scendono
    for (const gx of [X(10), X(22), X(32), X(58)]) { R(ctx, gx, Y(2), 3, terra - Y(2), '#6a6a72'); R(ctx, gx, Y(2), 1, terra - Y(2), '#9a9aa2'); R(ctx, gx - 2, terra - 3, 7, 3, '#6a6a72'); }
    // l'arco del palazzo (sotto si passa): l'ombra
    R(ctx, X(34), Y(13), X(46) - X(34), terra - Y(13), 'rgba(20,16,30,0.45)');
    // il garage dei musicanti: dentro, la lampadina
    R(ctx, X(49), Y(13), X(55) - X(49), terra - Y(13), '#2a2420'); R(ctx, X(51) + 4, Y(13), 1, 6, '#2a2a30'); R(ctx, X(51) + 3, Y(13) + 6, 3, 3, '#ffe890');
    R(ctx, X(49), Y(13), X(55) - X(49), 4, A[2]); for (let k = Y(13) + 1; k < Y(13) + 4; k += 2) R(ctx, X(49), k, X(55) - X(49), 1, A[3]);   // la saracinesca arrotolata
    // un albero
    const a = albero(44, 60, 3, '#e88ab8'); ctx.drawImage(a, X(4) - 10, terra - a.height + 2);
    roba(ctx, r, [[16, 'vasi'], [21, 'moto'], [30, 'bici'], [44, 'vasi'], [57, 'vasi']], 18);
    for (const [px, terra2] of PALI.callejon) poste(ctx, X(px), Y(terra2), 96);
  },

  /* il Parque de las Chimeneas: il sole, le ciminiere di mattoni, gli alberi, le colonne nere della pensilina */
  chimeneas(ctx, r) {
    const X = (k) => r.x0 + k * T, Y = (k) => r.y0 + k * T, terra = Y(18);
    // il prato in fondo
    R(ctx, r.x0, terra - 14, r.x1 - r.x0, 14, '#4a8a3a'); R(ctx, r.x0, terra - 14, r.x1 - r.x0, 2, '#6aaa4a');
    // le ciminiere (alte: escono dalla stanza)
    for (const [cx, h] of [[33, 190], [40, 150], [2, 120]]) { const c = ciminiera(h); ctx.drawImage(c, X(cx), terra - h); }
    for (const [ax, s] of [[X(36) - 4, 1], [X(43), 2], [X(12), 4]]) { const a = albero(44, 60, s); ctx.drawImage(a, ax, terra - 58); }
    // le colonne nere della pensilina, coi capitelli
    for (const cx of [10, 20, 30]) { R(ctx, X(cx) + 2, Y(10), 4, terra - Y(10), '#1b1b1e'); R(ctx, X(cx) + 3, Y(10), 1, terra - Y(10), '#3a3a42'); R(ctx, X(cx), Y(10), 8, 2, '#1b1b1e'); }
    // il cartello del parco
    R(ctx, X(36), terra - 20, 2, 20, A[1]); R(ctx, X(44), terra - 20, 2, 20, A[1]);
    R(ctx, X(35), terra - 30, 80, 12, '#24784a'); R(ctx, X(35), terra - 30, 80, 1, '#3e9a62');
    scrivi(ctx, 'PARQUE DE LAS', X(35) + 14, terra - 28, '#ffffff'); scrivi(ctx, 'CHIMENEAS', X(35) + 22, terra - 23, '#ffffff');
  },
};

/* la roba per strada: le moto parcheggiate, le bici, i vasi di piante, il carretto della frutta */
function roba(ctx, r, cose, riga) {
  const terra = r.y0 + riga * T;
  for (const [cx, cosa] of cose) {
    const x = r.x0 + cx * T;
    if (cosa === 'moto') { const v = VEICOLI.moto(['#e8473c', '#2f7bd6', '#1b1b22'][cx % 3], true); ctx.drawImage(v, x, terra - v.height + 1); }
    else if (cosa === 'bici') { for (const wx of [x + 3, x + 15]) { R(ctx, wx - 3, terra - 7, 7, 1, '#1b1b22'); R(ctx, wx - 3, terra - 1, 7, 1, '#1b1b22'); R(ctx, wx - 3, terra - 7, 1, 7, '#1b1b22'); R(ctx, wx + 3, terra - 7, 1, 7, '#1b1b22'); } R(ctx, x + 3, terra - 9, 13, 1, '#e8473c'); R(ctx, x + 9, terra - 12, 1, 4, '#e8473c'); R(ctx, x + 14, terra - 12, 3, 1, '#1b1b22'); }
    else if (cosa === 'vasi') for (let k = 0; k < 3; k++) { const vx = x + k * 7; R(ctx, vx, terra - 6, 6, 6, '#a0522d'); R(ctx, vx - 1, terra - 13, 8, 7, k % 2 ? '#3a8a2a' : '#4a9a3a'); R(ctx, vx + 2, terra - 14, 2, 2, ['#e84a8a', '#f0c020', '#ffffff'][k]); }
    else if (cosa === 'frutas') { R(ctx, x, terra - 14, 30, 8, '#8a5a3a'); for (let k = 0; k < 9; k++) R(ctx, x + 2 + k * 3, terra - 17, 3, 3, ['#f0c020', '#e8473c', '#3aa85a', '#f08a24'][k % 4]); R(ctx, x + 3, terra - 6, 5, 5, '#1b1b22'); R(ctx, x + 22, terra - 6, 5, 5, '#1b1b22'); R(ctx, x + 6, terra - 24, 20, 6, '#f4f0ea'); scrivi(ctx, 'FRUTAS', x + 4, terra - 23, '#3aa85a'); }
  }
}
/* ════════════ il contorno dei pieni sopra il fondale (dove il fondale è vuoto il contorno lo fa tile.js) ════════════ */
function contornoPieni(ctx, r, m) {
  const W = r.x1 - r.x0, H = r.y1 - r.y0, mask = new Uint8Array(W * H);
  const cx0 = r.x0 / T, cy0 = r.y0 / T;
  for (let cy = cy0; cy < r.y1 / T; cy++) for (let cx = cx0; cx < r.x1 / T; cx++) {
    const t = m.grezzo(cx, cy), finto = m.eFinto(cx, cy);
    let h = 0;
    if (t === 1 || t === 4 || finto) h = T; else if (t === 2) h = 6;
    if (!h) continue;
    for (let y = 0; y < h; y++) mask.fill(1, ((cy - cy0) * T + y) * W + (cx - cx0) * T, ((cy - cy0) * T + y) * W + (cx - cx0) * T + T);
  }
  const [c, x] = tela(W, H); x.fillStyle = CONTORNO;
  const P = (i, j) => i >= 0 && j >= 0 && i < W && j < H && mask[j * W + i];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (!mask[j * W + i] && (P(i - 1, j) || P(i + 1, j) || P(i, j - 1) || P(i, j + 1))) x.fillRect(i, j, 1, 1);
  ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.drawImage(c, r.x0, r.y0); ctx.restore();
}

/* ════════════ i pieni della stanza ════════════ */
function pieni(ctx, r, m, nome) {
  const cx0 = r.x0 / T, cy0 = r.y0 / T, cx1 = r.x1 / T, cy1 = r.y1 / T, bagnata = BAGNATE.has(nome);
  const solido = (cx, cy) => m.grezzo(cx, cy) === 1 || m.eFinto(cx, cy);
  const pezzi = (PEZZI[nome] || []).map(([a, b, c, d, mat, opz]) => ({ x0: cx0 + a, y0: cy0 + b, x1: cx0 + c, y1: cy0 + d, mat, opz: { bagnata, ...(opz || {}) } }));
  const inPezzo = (cx, cy) => pezzi.some((p) => cx >= p.x0 && cx <= p.x1 && cy >= p.y0 && cy <= p.y1);
  const M = MATERIALI[nome];
  const materialeDi = (cod, cx, cy) => (typeof M === 'function' ? M(cod, cx - cx0, cy - cy0) : M && M[cod]) || PREDEFINITI[cod];
  // un muro finto ha il materiale di quel che ha intorno
  const vicino = (cx, cy) => {
    for (let d = 1; d < 8; d++) for (const [dx, dy] of [[-d, 0], [d, 0], [0, -d], [0, d]]) { const c = m.codice(cx + dx, cy + dy); if ('SABC'.includes(c) && c !== '.') return c; }
    return 'B';
  };
  for (let cy = cy0; cy < cy1; cy++) for (let cx = cx0; cx < cx1; cx++) {
    let cod = m.codice(cx, cy);
    if (cod === '%' || cod === 'G') cod = vicino(cx, cy);
    if (!'SABC'.includes(cod) || cod === '.' || inPezzo(cx, cy)) continue;
    let prof = 0; while (prof < 6 && solido(cx, cy - 1 - prof)) prof++;
    TILE[materialeDi(cod, cx, cy)](ctx, cx * T, cy * T, cx, cy, { su: !solido(cx, cy - 1), giu: !solido(cx, cy + 1), sx: !solido(cx - 1, cy), dx: !solido(cx + 1, cy), prof, bagnata });
  }
  for (const p of pezzi) PEZZO[p.mat](ctx, p.x0 * T, p.y0 * T, (p.x1 - p.x0 + 1) * T, (p.y1 - p.y0 + 1) * T, p.opz);
}

const GRAFFITI_MODA = { quebrada: [[0, 24, 'PARCHE', '#e86aa0', '#2ab0a0'], [0, 30, 'NO', '#f0c020', '#1b1426']], arreglos: [[46, 13, 'ITAGUI', '#f0c020', '#e8473c'], [0, 13, 'PAZ', '#7ac8ff', '#1b1426']] };
const MURALES = { comidas: [[0, 17, 13, 21], [46, 17, 59, 21], [26, 18, 33, 21]] };
function murales(ctx, r, nome) {                                                    // le facce delle plazoletas: il cielo, il sole, le colline, i fiori
  for (const [a, b, c, d] of MURALES[nome] || []) {
    const x0 = r.x0 + a * T, y0 = r.y0 + b * T, w = (c - a + 1) * T, h = (d - b + 1) * T;
    R(ctx, x0, y0, w, h, '#7ac8f0'); R(ctx, x0, y0, w, 2, '#a8e0ff');
    const sx = x0 + Math.round(w * 0.7); for (let k = -5; k <= 5; k++) R(ctx, sx + k, y0 + 10 - Math.round(Math.sqrt(25 - k * k)), 1, Math.round(Math.sqrt(25 - k * k)) * 2, '#f0c020');
    for (let x = 0; x < w; x++) {
      const y1 = Math.round(h * 0.45 + Math.sin((x0 + x) * 0.07) * 5), y2 = Math.round(h * 0.68 + Math.sin((x0 + x) * 0.11 + 2) * 4);
      R(ctx, x0 + x, y0 + y1, 1, h - y1, '#3aa85a'); R(ctx, x0 + x, y0 + y2, 1, h - y2, '#2a8a4a');
      if ((x0 + x) % 9 === 0) { R(ctx, x0 + x - 1, y0 + y2 + 3, 3, 3, ['#e84a8a', '#f0c020', '#ffffff', '#e8473c'][((x0 + x) / 9) % 4 | 0]); }
    }
    R(ctx, x0, y0 + h - 2, w, 2, '#1b8a4a');
  }
}
function graffiti(ctx, r, nome) {
  murales(ctx, r, nome);
  for (const [cx, cy, t, col, bordo] of GRAFFITI_MODA[nome] || []) {             // scritti in verticale sui muri stretti
    const x = r.x0 + cx * T, y = r.y0 + cy * T;
    [...t].forEach((ch, k) => { scrivi(ctx, ch, x + 3, y + 2 + k * 7, bordo); scrivi(ctx, ch, x + 2, y + 1 + k * 7, col); });
  }
}
export function dipingiModa(ctx, r, m, nome) {
  if (FONDI[nome]) FONDI[nome](ctx, r, m);
  ctx.save(); ctx.globalCompositeOperation = 'source-atop'; fili(ctx, r, nome); ctx.restore();      // i fili davanti alle case
  ctx.save(); ctx.globalCompositeOperation = 'source-atop'; R(ctx, r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0, VELO[nome] || 'rgba(80,90,120,0.2)'); ctx.restore();
  contornoPieni(ctx, r, m);
  pieni(ctx, r, m, nome);
  graffiti(ctx, r, nome);
}

/* dietro i muri finti: il dentro del camerino, il cortile del vicolo */
export function fintiModa(ctx, r, m, nome) {
  const X = (k) => r.x0 + k * T, Y = (k) => r.y0 + k * T;
  if (nome === 'comidas') {                                                         // dentro il kiosco: la piastra, i panini, il frigo
    R(ctx, X(55), Y(11), 16, 32, '#4a3a30'); R(ctx, X(55), Y(11), 16, 2, '#6a5040');
    R(ctx, X(55) + 1, Y(12), 6, 12, '#d8e4ec'); R(ctx, X(55) + 2, Y(13), 4, 2, '#e8473c'); R(ctx, X(55) + 2, Y(16), 4, 2, '#f0c020');   // il frigo delle gaseosas
    R(ctx, X(55) + 8, Y(13), 8, 3, '#1b1b1e'); for (let k = 0; k < 3; k++) R(ctx, X(55) + 9 + k * 2, Y(12) + 4, 1, 2, '#c84a2a');
  } else if (nome === 'callejon') {
    R(ctx, X(34), Y(6), 80, 48, '#c8b0d8'); R(ctx, X(34), Y(6), 80, 3, '#a890b8');
    for (let k = 0; k < 4; k++) { const px = X(35) + k * 18; R(ctx, px, Y(12) - 7, 7, 7, '#a0522d'); R(ctx, px - 2, Y(12) - 15, 11, 9, '#3a8a2a'); R(ctx, px, Y(12) - 16, 5, 3, '#7ac458'); R(ctx, px + 2, Y(12) - 18, 2, 2, '#e84a8a'); }
    R(ctx, X(40), Y(6), 1, 8, '#2a2a30'); R(ctx, X(40) - 1, Y(7), 3, 3, '#ffe890');
  } else FONDI[nome] && FONDI[nome](ctx, r, m);
}

/* i fili: della luce (da un palo all'altro, a mazzi, storti; con le scarpe appese), dei panni stesi */
export const filiModa = (ctx, r, m, nome) => fili(ctx, r, nome);
function fili(ctx, r, nome) {
  const X = (k) => r.x0 + k * T, Y = (k) => r.y0 + k * T;
  const filo = (x0, y0, x1, y1, panni = false, col = '#2a2a30') => {
    const n = Math.max(2, Math.round(Math.abs(x1 - x0)));
    for (let k = 0; k <= n; k++) { const u = k / n, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * Math.abs(x1 - x0) * 0.06; R(ctx, x, y, 1, 1, col);
      if (panni && k % 9 === 4 && k < n - 4) { const c = ['#e84a4a', '#f4f0ea', '#2f6ad0', '#f0c030', '#3aa85a'][(k / 9 | 0) % 5]; R(ctx, x, y + 1, 6, 7 + (k % 3), c); R(ctx, x, y + 1, 6, 1, tono(c, 0.8)); } }
  };
  if (nome === 'carrera52' || nome === 'vitrinas') {
    const w = (r.x1 - r.x0) / T;
    for (let k = 0; k < w; k += 22) { filo(X(k), Y(4), X(k + 22), Y(5)); filo(X(k), Y(5) + 3, X(k + 22), Y(6) + 3); }
  }
  const pali = PALI[nome];
  if (pali) {                                                                        // da un palo all'altro: tanti fili, storti, a mazzi
    const alto = nome === 'arreglos' ? 70 : nome === 'callejon' ? 96 : 84, cima = (k) => Y(pali[k][1]) - alto + 4;
    for (let k = -1; k < pali.length; k++) {
      const a = k < 0 ? [pali[0][0] - 30, pali[0][1]] : pali[k], b = k + 1 < pali.length ? pali[k + 1] : [pali[k][0] + 30, pali[k][1]];
      const ya = Y(a[1]) - alto + 4, yb = Y(b[1]) - alto + 4;
      for (const [dx, dy, col] of [[-8, 0, '#1b1b22'], [-3, 1, '#2a2a30'], [5, 0, '#1b1b22'], [10, 2, '#3a2a2a'], [0, 14, '#2a2a30'], [2, 18, '#1b1b22']]) filo(X(a[0]) + dx, ya + dy, X(b[0]) + dx, yb + dy + (k % 2), false, col);
      if (k >= 0 && k % 2 === 0) {                                                   // le scarpe appese
        const sx = Math.round((X(a[0]) + X(b[0])) / 2), sy = Math.round((ya + yb) / 2) + Math.round(Math.abs(X(b[0]) - X(a[0])) * 0.06);
        R(ctx, sx, sy, 1, 6, '#2a2a30'); R(ctx, sx + 3, sy, 1, 8, '#2a2a30'); R(ctx, sx - 2, sy + 6, 4, 2, '#f4f0ea'); R(ctx, sx + 2, sy + 8, 4, 2, '#e8473c');
      }
    }
    for (const [px, terra] of pali) filo(X(px) + 1, Y(terra) - alto + 18, X(px) + 34, Y(terra) - alto + 40, false, '#2a2a30');   // i fili che vanno alle case
  }
  if (nome === 'techos') { filo(X(10), Y(13), X(14), Y(13) + 2, true, '#d8d8d0'); filo(X(47), Y(12), X(57), Y(13), true, '#d8d8d0'); }
  if (nome === 'callejon') { filo(X(12), Y(9), X(24), Y(7), true, '#d8d8d0'); filo(X(18), Y(12) - 4, X(30), Y(10), true, '#d8d8d0'); filo(X(46), Y(8), X(58), Y(9), true, '#d8d8d0'); filo(X(4), Y(5), X(16), Y(6), true, '#d8d8d0'); }
  if (nome === 'glorieta') { filo(X(64), Y(8), X(80), Y(9), true, '#d8d8d0'); filo(X(6), Y(10), X(14), Y(10) + 3, true, '#d8d8d0'); }
  if (nome === 'comidas') { filo(X(56), Y(5), X(59), Y(6), true, '#d8d8d0'); }
}
