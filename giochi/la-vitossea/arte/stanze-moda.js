/* ════════════════════════════════════════════════════════════════
   LIVELLO 2 · LE STANZE DIPINTE. I pieni del livello (S marciapiede o pavimento, A asfalto, B mattone a vista,
   C cemento, e i muri finti % G che ci stanno dentro) e dietro, stanza per stanza, il fondale: la 52 (le comidas
   rápidas col D1, i palazzi di mattoni, i paraderos, il Metroplús, le case), la palestra, i tetti, l'incrocio,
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
import { passeggero, SEDUTO, SIGNORA, STUDENTE, NONNO } from '../sprite/passeggeri.js';

const A = COL.acciaio;
const BAGNATE = new Set(['techos', 'glorieta', 'callejon', 'chimeneas']);
// il velo sul fondale: la foschia del mattino, il grigio della pioggia, la penombra di dentro (al parco, dopo la pioggia,
// quasi niente: l'aria lavata; la foschia del lontano la dà il parco stesso)
const VELO = { la52: 'rgba(160,182,214,0.3)', alcantarilla: 'rgba(8,10,16,0.5)', gimnasio: 'rgba(10,14,30,0.12)', techos: 'rgba(70,84,104,0.36)', glorieta: 'rgba(66,78,98,0.38)',
  callejon: 'rgba(80,90,110,0.3)', chimeneas: 'rgba(255,236,200,0.06)' };
// i materiali dei pieni, stanza per stanza (se no: S lastra, A asfalto, B mattone, C cemento)
const MATERIALI = {
  // la plaza: la riga di sopra è sempre la superficie (anche sotto il piede delle ciminiere), sotto il suo spessore
  chimeneas: (cod, x, y) => (cod === 'S' ? ['plaza', 'plaza1', 'plaza2'][Math.min(2, y - 18)] : null),
  alcantarilla: { C: 'fogna', B: 'mattoneFogna' },
  la52: (cod, x) => (cod === 'S' && x >= 282 ? 'baldosa' : null),                     // davanti alla palestra: le piastrelle a medaglioni
  // la palestra: fuori il marciapiede a medaglioni; dentro la gomma, e il prato sintetico in mezzo; la gomma da trattore
  gimnasio: (cod, x, y) => (cod === 'S' && y === 17 ? 'pneumatico' : cod === 'S' && x < 8 ? 'baldosa' : cod === 'S' && x >= 24 && x <= 36 ? 'prato' : cod === 'S' ? 'gomma' : null),
};
// i pezzi speciali (in tile della stanza): dipinti tutti interi
const PEZZI = {
  techos: [[64, 4, 66, 22, 'traliccio'], [30, 15, 33, 18, 'serbatoio'], [31, 13, 32, 14, 'coperchio']],
  glorieta: [[54, 12, 58, 18, 'chiosco', { testo: 'CHANCE', colore: '#2a9a5a' }], [36, 15, 42, 18, 'aiuola'], [70, 15, 76, 18, 'aiuola']],
  // le tre ciminiere delle vecchie ladrilleras (una più alta dell'altra) e la pensilina d'acciaio forato
  chimeneas: [[12, 12, 14, 17, 'ciminiera', { seme: 1, vecchia: true }], [18, 8, 20, 17, 'ciminiera', { seme: 2 }],
              [24, 3, 26, 17, 'ciminiera', { seme: 3, scritta: 'LADRILLERA', bocca: true }], [38, 7, 49, 7, 'pensilina']],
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
  fogna(ctx, X, Y, cx, cy, i) {                                                        // il cemento della fogna: scuro, umido, col muschio
    TILE.cemento(ctx, X, Y, cx, cy, i, 0.42); R(ctx, X, Y, 8, 8, 'rgba(16,26,22,0.35)');
    if (i.su) { R(ctx, X, Y, 8, 1, '#5a6a5a'); if (h2(cx, cy) < 0.4) R(ctx, X + Math.floor(h2(cy, cx) * 6), Y + 1, 2, 1, '#3a5a3a'); }
  },
  mattoneFogna(ctx, X, Y, cx, cy, i) {
    TILE.mattone(ctx, X, Y, cx, cy, { ...i, bagnata: true });
    R(ctx, X, Y, 8, 8, 'rgba(10,8,14,0.45)');
    if (i.giu && h2(cx, 5) < 0.3) R(ctx, X + 3, Y + 7, 1, 2, '#6a8a7a');          // le gocce
  },
  baldosa(ctx, X, Y, cx, cy, i) {                                                      // le piastrelle del marciapiede, coi medaglioni scuri
    if (i.prof === 0) {
      R(ctx, X, Y, 8, 3, '#c8c2b4'); R(ctx, X, Y, 8, 1, '#dcd6c8'); R(ctx, X, Y + 3, 8, 1, '#9a9488'); R(ctx, X, Y + 4, 8, 4, '#a8a294');
      if (X % 16 === 0) R(ctx, X, Y, 1, 3, '#8a8478');
      if (X % 24 === 8) { R(ctx, X + 1, Y, 6, 2, '#6a5a4a'); R(ctx, X + 2, Y, 4, 1, '#8a7a62'); }               // il medaglione
    } else R(ctx, X, Y, 8, 8, i.prof === 1 ? '#a8a294' : '#6a655c');
    if (i.sx) R(ctx, X, Y, 1, 8, '#dcd6c8');
  },
  gomma(ctx, X, Y, cx, cy, i) {                                                        // il pavimento della palestra: piastre di gomma
    if (i.prof === 0) { R(ctx, X, Y, 8, 3, '#3a3e46'); R(ctx, X, Y, 8, 1, '#5a606a'); if (X % 32 === 0) R(ctx, X, Y, 1, 3, '#24272c'); R(ctx, X, Y + 3, 8, 5, '#26282e'); for (let k = 0; k < 3; k++) R(ctx, X + ((cx * 3 + k * 3) % 8), Y + 1, 1, 1, '#4a4e58'); }
    else R(ctx, X, Y, 8, 8, '#1e2024');
  },
  prato(ctx, X, Y, cx, cy, i) {                                                        // il prato sintetico, coi suoi fili e la riga gialla
    if (i.prof === 0) {
      R(ctx, X, Y, 8, 3, '#3a9a3a'); R(ctx, X, Y + 3, 8, 5, '#26282e');
      for (let x = 0; x < 8; x++) if (h2(X + x, 5) < 0.6) R(ctx, X + x, Y - 1, 1, 1 + (x % 2), h2(X + x, 6) < 0.5 ? '#5aba4a' : '#2a8a2a');
      if (cx % 6 === 0) R(ctx, X, Y + 1, 8, 1, '#d8e040');
    } else R(ctx, X, Y, 8, 8, '#1e2024');
  },
  pneumatico(ctx, X, Y, cx, cy, i) {                                                   // la gomma da trattore, sdraiata
    R(ctx, X, Y + 1, 8, 7, '#1b1b1e'); R(ctx, X, Y + 1, 8, 1, '#3a3a40');
    for (let x = 0; x < 8; x += 2) R(ctx, X + x, Y + 3, 1, 4, '#2a2a30');
    if (i.sx) { R(ctx, X, Y + 1, 2, 7, '#101012'); R(ctx, X, Y, 2, 1, '#1b1b1e'); } if (i.dx) { R(ctx, X + 6, Y + 1, 2, 7, '#101012'); R(ctx, X + 6, Y, 2, 1, '#1b1b1e'); }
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
  plaza(ctx, X, Y, cx, cy, i) { TILE.lastraParco(ctx, X, Y, cx, cy, { ...i, prof: 0 }); },
  plaza1(ctx, X, Y, cx, cy, i) { TILE.lastraParco(ctx, X, Y, cx, cy, { ...i, prof: 1 }); },
  plaza2(ctx, X, Y, cx, cy, i) { TILE.lastraParco(ctx, X, Y, cx, cy, { ...i, prof: 2 }); },
  lastraParco(ctx, X, Y, cx, cy, i) {                                                  // le lastre chiare della plaza, con le fasce di granito scuro;
    const c = scuro(i.bagnata ? 0.9 : 1);                                              // bagnate: le pozzanghere col cielo dentro e il sole che ci brilla
    if (i.prof === 0) {
      const fascia = cx % 10 === 6;
      R(ctx, X, Y, 8, 3, c(fascia ? '#8a8a88' : '#d6d0c4')); R(ctx, X, Y, 8, 1, c(fascia ? '#a8a8a6' : '#eeeae0'));
      if (X % 24 === 0) R(ctx, X, Y, 1, 3, c('#a8a296'));                              // i giunti delle lastre
      R(ctx, X, Y + 3, 8, 1, c('#8a8478')); R(ctx, X, Y + 4, 8, 4, c('#b0aa9e')); R(ctx, X, Y + 4, 8, 1, c('#c4beb2'));
      if (X % 24 === 0) R(ctx, X, Y + 4, 1, 4, c('#9a948a'));
      if (i.bagnata && i.su) {                                                          // le pozzanghere: larghe e basse, il cielo dentro, il bordo scuro, un lampo di sole
        const p = h2(cx >> 2, cy * 7 + 3);
        if (p < 0.5) {
          const a = (cx & 3) === 0 ? 2 : 0, b = (cx & 3) === 3 ? 6 : 8;
          R(ctx, X + a, Y, b - a, 2, '#8cbce4'); R(ctx, X + a, Y, b - a, 1, '#b8dcf8'); R(ctx, X + a, Y + 2, b - a, 1, c('#7a8a96'));
          if (h2(cx, cy + 11) < 0.3) { R(ctx, X + 3, Y, 2, 1, '#ffffff'); R(ctx, X + 2, Y + 1, 1, 1, '#ffffff'); }
        }
      }
    } else if (i.prof === 1) { R(ctx, X, Y, 8, 8, c('#a49e92')); R(ctx, X, Y + 3, 8, 1, c('#948e82')); }
    else { R(ctx, X, Y, 8, 8, c('#6a655c')); if (h2(cx * 3, cy) < 0.5) R(ctx, X + ((cx * 5) % 6), Y + ((cy * 3) % 6), 2, 1, c('#585248')); }
    if (i.sx) R(ctx, X, Y, 1, 8, c('#eeeae0')); if (i.dx) R(ctx, X + 7, Y, 1, 8, c('#6a655c'));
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
  /* una ciminiera delle vecchie ladrilleras (il parco): mattone pieno, tonda (la luce da sinistra), gli anelli di ferro
     con la ruggine che cola, la cima annerita dal fumo col cappello di cemento (ci si sta sopra: il bordo chiaro), lo
     zoccolo di cemento in basso. o.vecchia: le crepe con le felci; o.scritta: il nome della fabbrica, in verticale;
     o.bocca: la ciminiera è vuota: in basso a destra la bocca del forno aperta, bassa (le sue tile sono vuote: ci si entra
     accovacciati), con lo sportello di ferro spalancato; in cima la bocca nera della canna sotto la griglia */
  ciminiera(ctx, X, Y, W, H, o) {
    const s = o.seme || 1, luce = (x) => (x < 2 ? 1.22 : x < 6 ? 1.1 : x < 11 ? 1 : x < W - 7 ? 0.9 : x < W - 3 ? 0.78 : 0.64);
    for (let y = 0; y < H; y++) {
      const gy = Y + y, fila = gy >> 2, ly = gy & 3, sf = (fila & 1) * 4;
      for (let x = 0; x < W; x++) {
        const gx = X + x + sf;
        if (ly === 3 || (gx & 7) === 7) { R(ctx, X + x, gy, 1, 1, tono(COL.malta, luce(x) * 0.92)); continue; }
        const q = h2((gx >> 3) * 31 + s * 977, fila * 7 + s), t = q < 0.1 ? 1 : q < 0.5 ? 2 : q < 0.88 ? 3 : 4;
        R(ctx, X + x, gy, 1, 1, tono(COL.mattone[ly === 0 ? Math.min(4, t + 1) : t], luce(x)));
      }
    }
    // la pioggia appena passata: le strisce più scure che scendono dalla cima, e il fumo di cent'anni lassù
    for (let x = 2; x < W - 2; x += 3) if (h2(x + s * 13, 5) < 0.45) R(ctx, X + x, Y + 6, 1, 10 + Math.floor(h2(x, s) * 30), 'rgba(50,16,12,0.22)');
    for (let y = 0; y < 12; y++) R(ctx, X, Y + 3 + y, W, 1, `rgba(28,18,18,${(0.6 - y * 0.05).toFixed(2)})`);
    // gli anelli di ferro, con la ruggine sotto
    for (let y = Y + 18; y < Y + H - 16; y += 24) {
      R(ctx, X, y, W, 2, '#34363e'); R(ctx, X, y, W, 1, '#5a5e68'); R(ctx, X, y, 3, 2, '#7a808c');
      for (let k = 4; k < W - 2; k += 6) { R(ctx, X + k, y, 1, 1, '#8a909c'); if (h2(k, y) < 0.5) R(ctx, X + k, y + 2, 1, 2 + (k % 3), '#8a4a2a'); }
    }
    // il cappello di cemento in cima (ci si sale: il bordo chiaro), bagnato
    R(ctx, X, Y, W, 3, COL.cemento[3]); R(ctx, X, Y, W, 1, COL.cemento[4]); R(ctx, X, Y + 3, W, 1, '#2a1a16');
    R(ctx, X + W - 5, Y, 5, 3, COL.cemento[1]);
    if (o.bagnata) { R(ctx, X + 3, Y, 7, 1, '#e8f4ff'); R(ctx, X + 4, Y, 2, 1, '#ffffff'); }
    if (o.bocca) { R(ctx, X + 8, Y, 8, 8, '#0c0708'); R(ctx, X + 7, Y, 1, 4, COL.cemento[2]); R(ctx, X + 16, Y, 1, 4, COL.cemento[1]); }   // la bocca della canna, nera (sopra c'è la griglia)
    // lo zoccolo di cemento
    R(ctx, X, Y + H - 8, W, 8, COL.cemento[2]); R(ctx, X, Y + H - 8, W, 1, COL.cemento[4]); R(ctx, X, Y + H - 7, W, 1, COL.cemento[3]);
    R(ctx, X + W - 4, Y + H - 8, 4, 8, COL.cemento[1]); R(ctx, X, Y + H - 1, W, 1, COL.cemento[0]);
    if (o.vecchia) {                                                                     // le crepe, i mattoni che mancano, le felci
      for (const [cx, cy] of [[6, 14], [15, 26], [4, 34]]) {
        if (cy > H - 12) continue;
        R(ctx, X + cx, Y + cy, 4, 3, '#4a2418'); R(ctx, X + cx, Y + cy + 2, 4, 1, '#2a1410');
        R(ctx, X + cx + 1, Y + cy - 2, 1, 2, '#3a8a2a'); R(ctx, X + cx + 2, Y + cy - 3, 2, 1, '#5aaa3a'); R(ctx, X + cx - 1, Y + cy - 1, 2, 1, '#4a9a32');
      }
    }
    if (o.scritta) [...o.scritta].forEach((ch, k) => {                                 // il nome della fabbrica, a calce, sbiadito
      const y = Y + 22 + k * 7; if (y > Y + H - 16) return;
      scrivi(ctx, ch, X + 11, y + 1, 'rgba(60,20,14,0.5)'); scrivi(ctx, ch, X + 10, y, '#ead8bc');
    });
    if (o.bocca) {                                                                       // la bocca del forno: l'arco, il buio, la cenere; giù per la canna un filo di sole
      const bx = X + 9, bw = W - 12, by = Y + H - 14, arco = (k) => Math.round(4 - 4 * Math.sqrt(Math.max(0, 1 - ((k - (bw - 1) / 2) / (bw / 2)) ** 2)));
      for (let k = -2; k < bw + 2; k++) {                                               // i mattoni dell'arco, di taglio
        const a = arco(Math.max(0, Math.min(bw - 1, k)));
        R(ctx, bx + k, by + a - 2, 1, 2, tono(COL.mattone[(k & 1) ? 3 : 4], 1.05)); R(ctx, bx + k, by + a - 3, 1, 1, '#2a1410');
      }
      for (let k = 0; k < bw; k++) {
        const a = arco(k), lato = k < 2 || k > bw - 3;
        R(ctx, bx + k, by + a, 1, Y + H - by - a, lato ? '#0c0708' : '#1a1012');
        R(ctx, bx + k, by + a, 1, 1, '#060304');
      }
      R(ctx, bx - 2, by + 4, 2, Y + H - by - 4, tono(COL.mattone[2], 0.85)); R(ctx, bx + bw, by + 4, 2, Y + H - by - 4, tono(COL.mattone[1], 0.8));   // gli stipiti
      R(ctx, bx + 1, Y + H - 3, bw - 2, 3, '#4a423e'); for (let k = 2; k < bw - 2; k += 3) R(ctx, bx + k, Y + H - 3, 1, 1, '#8a8078');   // la cenere vecchia
      R(ctx, bx - 1, by + 3, 4, Y + H - by - 6, 'rgba(255,236,190,0.16)'); R(ctx, bx - 2, Y + H - 4, 6, 2, 'rgba(255,236,190,0.3)');   // la luce che scende dalla canna
      // lo sportello di ferro, spalancato contro il mattone a sinistra (un cardine, la ruggine)
      R(ctx, bx - 8, by + 1, 5, 11, '#1b1426'); R(ctx, bx - 7, by + 2, 3, 9, '#4a4e58'); R(ctx, bx - 7, by + 2, 1, 9, '#7a808c');
      R(ctx, bx - 4, by + 3, 1, 2, '#8a909c'); R(ctx, bx - 4, by + 8, 1, 2, '#8a909c'); R(ctx, bx - 6, by + 7, 2, 3, '#8a4a2a');
    }
  },
  /* la pensilina d'acciaio forato: la lamiera antracite piena di buchi (dentro, il cielo), il bordo lucido dove ci si sta
     sopra (con l'acqua rimasta), la testata a sinistra; continua oltre la stanza */
  pensilina(ctx, X, Y, W, H) {
    R(ctx, X, Y, W, H, '#2a2d34'); R(ctx, X, Y, W, 1, '#d0d6de'); R(ctx, X, Y + 1, W, 1, '#7a808c');
    for (let y = Y + 3; y < Y + H - 1; y++) for (let x = X + 3 + (y & 1) * 2; x < X + W; x += 4) R(ctx, x, y, 1, 1, (y & 1) ? '#5a86ae' : '#86b4dc');
    R(ctx, X, Y + H - 1, W, 1, '#121318');
    R(ctx, X, Y, 3, H, '#4a4e58'); R(ctx, X, Y, 1, H, '#9aa0aa'); R(ctx, X, Y, 3, 1, '#e6eaf0');
    for (let x = X + 7; x < X + W - 10; x += 23) { R(ctx, x, Y, 10, 1, '#eaf6ff'); R(ctx, x + 2, Y, 3, 1, '#ffffff'); }   // l'acqua rimasta, al sole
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
export function albero(w = 40, h = 56, seme = 1, fiori = null) {
  const [c, x] = tela(w, h), tt = Math.min(h - 26, Math.round((h - 24) / 2 + (w / 2 - 4) * 0.4));   // il tronco parte da dentro la chioma
  R(x, (w >> 1) - 2, tt, 4, h - tt, '#5a3a24'); R(x, (w >> 1) - 2, tt, 1, h - tt, '#8a5a3a');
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
  const W = 56, H = 48, [c, x] = tela(W, H);                                          // (alto fin sotto le ruote: si posa a terra)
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
/* l'asador de arepas: la griglia a carbone sulle gambe, la brace, tre arepas coi segni della griglia, il fumo; dietro,
   sul bastone, il cartoncino AREPAS (si posa a terra: le gambe arrivano all'ultima riga della tela) */
function asador() {
  const W = 27, H = 31, [c, x] = tela(W, H);
  R(x, 11, 8, 2, 16, '#8a5a3a'); R(x, 11, 8, 1, 16, '#b07a4a');                                 // il bastone
  R(x, 1, 1, 25, 7, '#e8d0a0'); R(x, 1, 1, 25, 1, '#f4e4c0'); R(x, 1, 7, 25, 1, '#c8a878'); scrivi(x, 'AREPAS', 2, 2, '#b8321e');   // il cartoncino
  R(x, 5, 24, 1, 7, A[1]); R(x, 18, 24, 1, 7, A[1]); R(x, 5, 28, 14, 1, A[1]);                   // le gambe, il traverso
  R(x, 4, 20, 16, 4, '#2a2c30'); R(x, 4, 20, 16, 1, '#4a4e56'); R(x, 5, 23, 14, 1, '#1b1b1e');    // la vaschetta del carbone
  for (let k = 5; k < 19; k += 2) R(x, k, 21, 1, 1, k % 3 ? '#e8602a' : '#ffc040');           // la brace
  R(x, 3, 19, 18, 1, A[3]); R(x, 1, 20, 3, 1, A[2]);                                              // la griglia, il manico
  for (const ax of [5, 10, 15]) { R(x, ax, 17, 4, 2, '#e8c878'); R(x, ax + 1, 17, 2, 1, '#f8e4b0'); R(x, ax + 1, 18, 1, 1, '#a07838'); }   // le arepas
  contorna(c);
  for (const [fx, fy, h] of [[6, 13, 2], [7, 11, 1], [14, 13, 2], [17, 12, 2], [16, 10, 1]]) R(x, fx, fy, 1, h, 'rgba(244,244,240,0.55)');   // il fumo (senza contorno)
  return c;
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
  for (const cx of [6, 22]) { R(x, cx, 62, 14, 1, A[3]); R(x, cx, 62, 1, 9, A[3]); R(x, cx + 13, 62, 1, 9, A[3]); R(x, cx, 70, 14, 1, A[3]); for (let k = cx + 3; k < cx + 13; k += 3) R(x, k, 63, 1, 7, A[2]); R(x, cx + 2, 72, 2, 2, '#1b1b1e'); R(x, cx + 11, 72, 2, 2, '#1b1b1e'); }   // i carrelli, con le ruote a terra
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
const PALI = { glorieta: [[3, 17], [33, 17], [61, 18], [88, 17]], callejon: [[2, 18], [27, 18], [52, 18]] };
/* un fascio di colonne della pensilina del parco: quattro tubi neri (come canne di ciminiera) coi giunti, sul plinto
   di cemento; dalla trave sotto la lamiera fino a terra */
function colonneFascio(ctx, x, cima, terra) {
  for (let k = 0; k < 4; k++) {
    const tx = x + k * 4;
    R(ctx, tx, cima, 3, terra - 5 - cima, '#1e2026'); R(ctx, tx, cima, 1, terra - 5 - cima, '#4e535e'); R(ctx, tx + 2, cima, 1, terra - 5 - cima, '#121318');
    for (let y = cima + 9 + k * 5; y < terra - 12; y += 21) R(ctx, tx, y, 3, 1, '#5e636e');
  }
  R(ctx, x - 3, cima - 1, 21, 2, '#16171c');                                                // il capitello sotto la trave
  R(ctx, x - 3, terra - 5, 21, 5, COL.cemento[2]); R(ctx, x - 3, terra - 5, 21, 1, COL.cemento[4]); R(ctx, x + 15, terra - 5, 3, 5, COL.cemento[1]); R(ctx, x - 3, terra - 1, 21, 1, COL.cemento[0]);
}
/* una fila di palazzi del Centro de la Moda, col piede a terra in y */
function palazzi(ctx, x0, x1, terra, seme = 1) {
  const insegne = [[['JEANS', '#2f6ad0'], ['MODA', '#e04a6a'], ['TELAS', '#e8a020']], [['BLUSAS', '#8a4fd6'], ['DENIM', '#24304e'], ['CALZADO', '#3aa85a']], [['OUTLET', '#e04a6a'], ['JEANS', '#2f6ad0'], ['MODA', '#c8327a']]];
  const negozi = [['serranda', 'vetrina', 'aperto'], ['aperto', 'serranda', 'vetrina'], ['vetrina', 'aperto', 'serranda']];
  for (let x = x0, n = seme; x < x1; x += 176, n++) ctx.drawImage(edificio({ insegne: insegne[n % 3], negozi: negozi[n % 3], banner: n % 2 === 0 }), x, terra - 100);
}
/* il palazzo del Wellness, visto dalla strada: mattoni ai piani di sopra (le finestre con le rejas), al piano terra le
   saracinesche (la peluquería chiusa, col cartello delle foto), la tettoia di lamiera ondulata; sul marciapiede le gomme
   di moto, le moto parcheggiate, la bandiera GYM WELLNESS, i paletti con le catene lungo il cordolo */
function vicinatoPalestra(ctx, x0, x1, terra, cima) {
  mattoni(ctx, x0, cima, x1 - x0, terra - cima, 41);
  R(ctx, x0, cima - 3, x1 - x0, 3, COL.cemento[3]); R(ctx, x0, cima - 3, x1 - x0, 1, COL.cemento[4]);
  for (let x = x0 + 10; x < x1 - 20; x += 44) { R(ctx, x - 1, cima + 8, 24, 22, '#1b1426'); R(ctx, x, cima + 9, 22, 20, '#3a4a5a'); R(ctx, x, cima + 9, 22, 6, '#5a7a8a'); for (let k = x + 1; k < x + 22; k += 3) R(ctx, k, cima + 9, 1, 20, '#1b1426'); }
  const pt = terra - 40;                                              // il piano terra
  // la saracinesca della peluquería, giù, col tag
  R(ctx, x0 + 6, pt + 6, 70, 34, '#3a3c42'); for (let y = pt + 7; y < terra; y += 3) R(ctx, x0 + 7, y, 68, 1, '#2a2c30');
  R(ctx, x0 + 28, pt + 22, 18, 4, '#f4f0ea'); R(ctx, x0 + 32, pt + 20, 3, 8, '#f4f0ea'); R(ctx, x0 + 40, pt + 21, 4, 5, '#f4f0ea');
  // il cartello della peluquería: le facce, le scritte
  R(ctx, x0 + 4, pt - 22, 74, 24, '#1b1426'); R(ctx, x0 + 5, pt - 21, 72, 22, '#2a2a30');
  for (let k = 0; k < 3; k++) { const fx = x0 + 34 + k * 14; R(ctx, fx, pt - 19, 12, 14, '#c89a7a'); R(ctx, fx, pt - 19, 12, 6, ['#3a2418', '#8a5a2a', '#c8a050'][k]); R(ctx, fx + 3, pt - 12, 6, 1, '#8a3a3a'); }
  scrivi(ctx, 'DAMA', x0 + 8, pt - 19, '#f4f0ea'); scrivi(ctx, 'KERAT', x0 + 8, pt - 12, '#f4f0ea'); scrivi(ctx, 'PEDICURE', x0 + 8, pt - 5, '#e86aa0');
  // la tettoia di lamiera ondulata sopra il piano terra
  R(ctx, x0, pt - 25, x1 - x0, 4, '#1b1426'); for (let x = x0; x < x1; x++) R(ctx, x, pt - 24, 1, 2, x % 4 < 2 ? '#c8ccd0' : '#9aa0a8');
  // il portone di ferro bianco accanto, le gomme di moto impilate
  R(ctx, x0 + 84, pt + 4, 22, 36, '#1b1426'); R(ctx, x0 + 85, pt + 5, 20, 35, '#e8e4dc'); for (let k = x0 + 87; k < x0 + 104; k += 3) R(ctx, k, pt + 7, 1, 31, '#9a968c');
  for (let k = 0; k < 3; k++) { R(ctx, x0 + 112, terra - 7 - k * 6, 16, 6, '#1b1b1e'); R(ctx, x0 + 115, terra - 6 - k * 6, 10, 3, '#3a3a40'); }
  // le moto parcheggiate
  for (const [mx, col] of [[x0 + 140, '#1b1b22'], [x0 + 196, '#e8473c']]) { const v = VEICOLI.moto(col, true); ctx.drawImage(v, mx, terra - v.height + 1); }
  // la bandiera della palestra (la vela bordeaux, GYM, il logo, WELLNESS, le righe)
  bandieraGym(ctx, x0 + 236, terra);
  // i paletti con le catene lungo il cordolo
  for (let x = x0 + 4; x < x1 - 4; x += 40) {
    R(ctx, x, terra - 12, 3, 12, '#5a5e68'); R(ctx, x, terra - 12, 1, 12, '#8a909c');
    if (x + 40 < x1) for (let k = 0; k <= 37; k++) R(ctx, x + 2 + k, terra - 9 + Math.sin(k / 37 * Math.PI) * 4, 1, 1, k % 2 ? '#3a3e48' : '#6a707c');
  }
}
/* la bandiera a vela della palestra: il palo che si piega, la vela bordeaux con GYM, il logo e le scritte */
function bandieraGym(ctx, x, terra) {
  R(ctx, x, terra - 92, 2, 92, '#6a707c'); R(ctx, x, terra - 92, 1, 92, '#9aa0a8');
  for (let y = 0; y < 82; y++) { const w = 16 + Math.round(Math.sin(y / 82 * Math.PI) * 4) - (y > 70 ? (y - 70) : 0); R(ctx, x + 2, terra - 92 + y, Math.max(2, w), 1, y % 20 < 1 ? '#7a2a3a' : '#8a3048'); }
  R(ctx, x + 2, terra - 92, 18, 1, '#1b1426');
  scrivi(ctx, 'GYM', x + 5, terra - 86, '#f4f0ea');
  logoWF(ctx, x + 4, terra - 76, '#f4f0ea', 1);
  for (let k = 0; k < 6; k++) R(ctx, x + 4, terra - 62 + k * 6, 12 - (k % 3) * 2, 1, '#e8c8d0');
}
/* il logo del Wellness Funcional: il manubrio coi dischi e, in mezzo, l'esagono con WF */
function logoWF(ctx, x, y, col, s = 1) {
  const P = (a, b, w, h) => R(ctx, x + a * s, y + b * s, w * s, h * s, col);
  P(0, 3, 2, 5); P(2, 2, 2, 7); P(12, 2, 2, 7); P(14, 3, 2, 5); P(4, 5, 8, 1);          // il manubrio
  P(5, 1, 6, 1); P(4, 2, 1, 6); P(11, 2, 1, 6); P(5, 8, 6, 1);                           // l'esagono
  P(5, 3, 1, 3); P(6, 5, 1, 1); P(7, 3, 1, 3); P(9, 3, 2, 1); P(9, 3, 1, 3); P(9, 4, 2, 1);   // W e F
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
/* la città lontana nella foschia: una fila continua di palazzi chiari (alti e bassi), con le finestre appena segnate */
function skylineLontano(ctx, x0, x1, terra, seme = 1) {
  for (let x = x0, n = 0; x < x1; n++) {
    const w = 22 + Math.floor(h2(n, seme) * 44), h = 64 + Math.floor(h2(seme, n) * 48), col = ['#c8d6e8', '#bccbe0', '#d0dcec', '#b6c6dc'][n % 4];
    R(ctx, x, terra - h, w, h, col); R(ctx, x, terra - h, w, 1, tono(col, 1.05));
    for (let y = terra - h + 6; y < terra - 10; y += 9) for (let k = x + 3; k < x + w - 4; k += 7) R(ctx, k, y, 2, 3, tono(col, 0.94));
    if (h2(n, seme + 3) < 0.4) R(ctx, x + Math.floor(w / 2), terra - h - 10, 1, 10, tono(col, 0.85));
    x += w;
  }
}
/* la pensilina del paradero: due pali, il tetto, il cartello */
function paradero(ctx, x, terra, testo) {
  R(ctx, x - 22, terra - 34, 48, 3, '#3aa85a'); R(ctx, x - 22, terra - 34, 48, 1, '#6acc8a'); R(ctx, x - 21, terra - 31, 1, 31, A[1]); R(ctx, x + 24, terra - 31, 1, 31, A[1]);
  R(ctx, x - 12, terra - 30, testo.length * 4 + 3, 7, '#f4f0ea'); scrivi(ctx, testo, x - 11, terra - 29, '#2a8a4a');
  R(ctx, x - 16, terra - 8, 26, 2, '#6b4423'); R(ctx, x - 14, terra - 6, 1, 6, A[1]); R(ctx, x + 7, terra - 6, 1, 6, A[1]);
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

/* ════════════ il Parque de las Chimeneas: la gente, i carretti dei venditori, le cose della plaza ════════════ */
// la gente sullo stesso rig di Vito (sprite/passeggeri.js), coi suoi colori: ferma in piedi a braccia giù, o seduta
const POSA_FERMA = { lean: 1, y: 1, anca: 3, ginocchio: 5, anca2: -3, ginocchio2: 6, piede: 1, piede2: 2, spalla: 6, gomito: 24, spalla2: -6, gomito2: 18 };
function vestito(pg, maglia, pantalone = null) {
  const v = { ...pg, colori: { ...pg.colori, maglia, magliaOmbra: tono(maglia, 0.7) }, rampe: { ...pg.rampe, maglia: [tono(maglia, 0.45), tono(maglia, 0.7), maglia, tono(maglia, 1.22)] } };
  if (pantalone) {
    v.colori = { ...v.colori, pantalone, pantaloneLuce: tono(pantalone, 1.2), pantaloneOmbra: tono(pantalone, 0.75) };
    v.rampe = { ...v.rampe, pantalone: [tono(pantalone, 0.5), tono(pantalone, 0.75), pantalone, tono(pantalone, 1.2)] };
  }
  return v;
}
// x al centro, i piedi sulla terra (il rig li ha alla riga 30 della sua tela di 32)
const persona = (ctx, pg, posa, x, terra, specchio = false) => ctx.drawImage(passeggero(pg, posa, specchio), Math.round(x) - 16, terra - 30);
const ruota = (x, cx, y) => { R(x, cx - 2, y, 5, 5, '#1b1b1e'); R(x, cx - 1, y + 1, 3, 3, '#3a3e48'); R(x, cx, y + 2, 1, 1, '#9aa0aa'); };
/* il carrito de las obleas: la vetrinetta coi barattoli (arequipe, mora, queso, leche condensada) e la pila di obleas,
   il carretto bianco con la fascia rosa */
function carritoObleas() {
  const W = 24, H = 19, [c, x] = tela(W, H);
  R(x, 2, 0, 20, 7, '#c8dce4'); R(x, 2, 0, 20, 1, '#eef8fc'); R(x, 2, 6, 20, 1, A[2]);
  for (const [k, col, tappo] of [[0, '#8a4a1a', '#e8473c'], [1, '#6a1a4a', '#f0c020'], [2, '#f4e8b0', '#2f7bd6']]) { R(x, 3 + k * 4, 3, 3, 3, col); R(x, 3 + k * 4, 2, 3, 1, tappo); }
  for (let k = 0; k < 4; k++) R(x, 15, 5 - k, 5, 1, k % 2 ? '#e8cc90' : '#f4e0a8');                     // la pila di obleas
  R(x, 0, 7, W, 8, '#f4f0ea'); R(x, 0, 7, W, 1, '#ffffff'); R(x, W - 1, 7, 1, 8, '#c8c0b4');
  R(x, 0, 8, W, 7, '#e85a8a'); R(x, 0, 8, W, 1, '#f48ab0'); scrivi(x, 'OBLEAS', 1, 9, '#ffffff');
  R(x, 0, 14, W, 1, '#a8326a'); ruota(x, 5, 14); ruota(x, 18, 14);
  return contorna(c);
}
/* il carrito del mango biche: la vetrina coi vasitos di mango verde a tiritas e i limoni; il carretto verde */
function carritoMango() {
  const W = 22, H = 20, [c, x] = tela(W, H);
  R(x, 1, 0, 20, 8, '#c8dce4'); R(x, 1, 0, 20, 1, '#eef8fc'); R(x, 1, 7, 20, 1, A[2]);
  for (let k = 0; k < 3; k++) { const bx = 2 + k * 5; R(x, bx, 4, 4, 3, '#e4eef0'); R(x, bx, 3, 4, 2, k % 2 ? '#9ac83a' : '#c8dc58'); R(x, bx + 1, 1, 1, 3, '#b8d850'); R(x, bx + 2, 2, 1, 2, '#88b830'); }
  R(x, 17, 4, 3, 3, '#7ac040'); R(x, 17, 4, 1, 1, '#b8e070');                                              // i limoni
  R(x, 0, 8, W, 8, '#2a9a5a'); R(x, 0, 8, W, 1, '#6acc8a'); R(x, W - 1, 8, 1, 8, '#1a6a3a');
  scrivi(x, 'MANGO', 1, 10, '#f8e848');
  R(x, 0, 15, W, 1, '#1a6a3a'); ruota(x, 5, 15); ruota(x, 16, 15);
  return contorna(c);
}
/* il carrito del raspao: il blocco di ghiaccio con la grattugia, le bottiglie degli sciroppi in fila, il carretto azzurro */
function carritoRaspao() {
  const W = 25, H = 20, [c, x] = tela(W, H);
  R(x, 1, 2, 9, 6, '#dff4ff'); R(x, 1, 2, 9, 1, '#ffffff'); R(x, 9, 2, 1, 6, '#a8d4ec'); R(x, 3, 4, 3, 1, '#ffffff');   // il blocco di ghiaccio
  R(x, 4, 0, 4, 2, A[2]); R(x, 5, 0, 2, 1, A[3]);                                                          // la grattugia
  [['#e8303a', 12], ['#3ac04a', 15], ['#f0c020', 18], ['#2a8ae0', 21]].forEach(([col, bx]) => { R(x, bx, 2, 2, 6, col); R(x, bx, 1, 2, 1, '#f4f0ea'); R(x, bx, 3, 1, 3, tono(col, 1.3)); });
  R(x, 0, 8, W, 8, '#3a8ad8'); R(x, 0, 8, W, 1, '#8ac4f4'); R(x, W - 1, 8, 1, 8, '#2a5a9a');
  scrivi(x, 'RASPAO', 1, 10, '#ffffff');
  R(x, 0, 15, W, 1, '#2a5a9a'); ruota(x, 5, 15); ruota(x, 19, 15);
  return contorna(c);
}
/* il puesto de frutas: il tavolo di legno, i mucchi di mango, la piña, i banani, la papaya, la sandía aperta; sotto la
   cassetta col cartello */
function puestoFrutas() {
  const W = 25, H = 15, [c, x] = tela(W, H);
  R(x, 1, 6, 1, 9, '#6a4428'); R(x, W - 2, 6, 1, 9, '#6a4428');                                            // le gambe
  R(x, 0, 5, W, 2, '#a87a4a'); R(x, 0, 5, W, 1, '#c8955a');                                                 // il piano
  for (let k = 0; k < 3; k++) { R(x, 1 + k * 3, 2, 3, 3, k % 2 ? '#f0a020' : '#e86a20'); R(x, 2 + k * 3, 2, 1, 1, '#ffd060'); }   // i mango
  R(x, 3, 0, 3, 2, '#e8a030');
  R(x, 10, 1, 3, 4, '#e8b020'); R(x, 10, 0, 1, 1, '#3a8a2a'); R(x, 11, 0, 1, 1, '#5aaa3a'); R(x, 11, 3, 1, 1, '#a87a20');   // la piña
  R(x, 14, 3, 4, 2, '#f0d840'); R(x, 14, 3, 4, 1, '#fff080');                                               // i banani
  R(x, 19, 1, 5, 4, '#2a8a3a'); R(x, 20, 1, 3, 3, '#e8473c'); R(x, 21, 2, 1, 1, '#1b1b1e');                 // la sandía aperta
  R(x, 0, 8, W, 7, '#c8955a'); R(x, 0, 8, W, 1, '#e0b47a'); R(x, 0, 14, W, 1, '#8a5a30');                 // la cassetta, col cartello
  R(x, 0, 9, W, 5, '#f4f0ea'); scrivi(x, 'FRUTAS', 1, 9, '#2a8a3a');
  return contorna(c);
}
/* la panchina del parco (corta, da due): le doghe di legno sui piedi di ferro */
function banca(w = 18) {
  const [c, x] = tela(w, 12);
  R(x, 1, 0, w - 2, 2, '#8a5a3a'); R(x, 1, 0, w - 2, 1, '#b07a4a'); R(x, 1, 3, w - 2, 1, '#7a4a2a');        // lo schienale
  R(x, 0, 7, w, 2, '#a06a40'); R(x, 0, 7, w, 1, '#c8905a');                                                // il sedile
  for (const lx of [2, w - 4]) { R(x, lx, 0, 2, 12, '#24262c'); R(x, lx - 1, 11, 4, 1, '#24262c'); }
  return contorna(c);
}
/* le letras de ITAGUI: le lettere grandi colorate dove la gente si fa la foto (stanno in piedi sulla plaza) */
function letrasItagui() {
  const t = 'ITAGUI', s = 3, W = t.length * (4 * s - 1) + 3, H = 5 * s + 4, [c, x] = tela(W, H);
  const COLORI = ['#f0c020', '#2f7bd6', '#e8473c', '#3aa85a', '#e86aa0', '#f08a24'];
  [...t].forEach((ch, k) => {
    const lx = 1 + k * (4 * s - 1);
    scriviGrande(x, ch, lx + 2, 2, tono(COLORI[k], 0.5), s);                                                 // il fianco (lo spessore)
    scriviGrande(x, ch, lx + 1, 1, tono(COLORI[k], 0.72), s);
    scriviGrande(x, ch, lx, 0, COLORI[k], s);
  });
  R(x, 0, H - 2, W, 2, COL.cemento[2]); R(x, 0, H - 2, W, 1, COL.cemento[4]);                             // lo zoccolino
  return contorna(c);
}
/* la fontanella tra le ciminiere: la vasca tonda di pietra, l'acqua, lo zampillo che ricade */
function fontanella() {
  const W = 22, H = 22, [c, x] = tela(W, H);
  R(x, 1, 14, 20, 8, COL.cemento[3]); R(x, 1, 14, 20, 1, COL.cemento[4]); R(x, 1, 21, 20, 1, COL.cemento[1]); R(x, 18, 15, 3, 6, COL.cemento[2]);
  R(x, 2, 13, 18, 2, '#5aa8e0'); R(x, 3, 13, 6, 1, '#bfe4fa');                                              // l'acqua
  R(x, 9, 8, 4, 6, COL.cemento[2]); R(x, 9, 8, 4, 1, COL.cemento[4]);                                      // la colonnina
  R(x, 10, 1, 2, 7, '#cdeefc'); R(x, 10, 1, 1, 7, '#ffffff');                                               // lo zampillo
  for (const [dx, dy] of [[-1, 1], [-2, 2], [-3, 4], [-4, 7], [-5, 10], [2, 1], [3, 2], [4, 4], [5, 7], [6, 10]]) R(x, 10 + dx, 1 + dy, 1, 2, '#9ed6f6');   // l'acqua che ricade a ombrello
  return contorna(c);
}
/* il vaso dei platanillos (le heliconias): il bordo di cemento, la terra, le foglie larghe, le brattee rosse e gialle */
function jardinera(seme = 1, W = 22) {
  const H = 22, [c, x] = tela(W, H);
  for (let fx = 1; fx < W - 2; fx += 3) {                                                                    // le foglie larghe
    const fh = 8 + Math.floor(h2(fx, seme) * 6);
    R(x, fx, H - 5 - fh, 3, fh, (fx >> 1) % 2 ? '#2e7a2a' : '#4a9a3a'); R(x, fx, H - 5 - fh, 1, fh, '#6aba4a');
  }
  for (let hx = 2; hx < W - 1; hx += 7) {                                                                    // i platanillos: le brattee a zig-zag
    const hy = 1 + Math.floor(h2(hx, seme + 1) * 4);
    for (let k = 0; k < 4; k++) { R(x, hx + (k % 2), hy + k * 2, 2, 2, '#e8303a'); R(x, hx + (k % 2 ? 2 : -1), hy + k * 2, 1, 1, '#f0c020'); }
  }
  R(x, 0, H - 5, W, 5, COL.cemento[2]); R(x, 0, H - 5, W, 1, COL.cemento[4]); R(x, 1, H - 5, W - 2, 1, '#5a3a24'); R(x, 0, H - 1, W, 1, COL.cemento[0]);
  return contorna(c);
}
/* un lampione del parco: il palo nero, il globo bianco */
function lampioneParco(ctx, x, terra, h = 66) {
  R(ctx, x - 1, terra - 4, 5, 4, '#24262c'); R(ctx, x, terra - h, 3, h, '#24262c'); R(ctx, x, terra - h, 1, h, '#5a5e68');
  R(ctx, x - 2, terra - h - 7, 7, 7, '#f4f0e0'); R(ctx, x - 1, terra - h - 6, 2, 3, '#ffffff'); R(ctx, x - 2, terra - h - 8, 7, 1, '#24262c'); R(ctx, x, terra - h - 9, 3, 1, '#24262c');
}
/* Itagüí lontana, dietro il parco: le case di mattoni coi tetti di tegole, qualche palazzo chiaro, la chiesa bianca
   col campanile (il piede di tutto sulla terra: il davanti lo copre la siepe del parco) */
function itaguiLontana(ctx, x0, x1, terra, xChiesa) {
  for (let x = x0, n = 0; x < x1; n++) {
    const w = 24 + Math.floor(h2(n, 71) * 30), h = 20 + Math.floor(h2(71, n) * 30), mattone = h2(n, 72) < 0.62;
    const col = mattone ? ['#b8664a', '#a85a40', '#c47a56'][n % 3] : ['#ece2d0', '#f2e4b8', '#dcd0e4', '#cfe4d6'][n % 4];
    if (Math.abs(x + w / 2 - xChiesa) < 40) { x += w; continue; }                                            // lì c'è la chiesa
    R(ctx, x, terra - h, w, h, col); R(ctx, x, terra - h, 2, h, tono(col, 1.08)); R(ctx, x + w - 2, terra - h, 2, h, tono(col, 0.86));
    for (let y = terra - h + 5; y < terra - 6; y += 8) for (let k = x + 4; k < x + w - 5; k += 7) R(ctx, k, y, 3, 4, '#5a6a7e');
    if (h2(n, 73) < 0.6) for (let k = 0; k < 6; k++) R(ctx, x - 2 + k, terra - h - 6 + k, w + 4 - 2 * k, 1, k % 2 ? '#a8482a' : '#bc5a34');   // il tetto di tegole
    else { R(ctx, x, terra - h - 2, w, 2, tono(col, 0.8)); if (h2(n, 74) < 0.6) R(ctx, x + 4, terra - h - 8, 8, 6, '#3a3c42'); }    // il tetto piano, col tanque
    x += w + (h2(n, 75) < 0.3 ? 3 : 0);
  }
  // la chiesa: la facciata bianca, la porta, il campanile con la cupoletta e la croce
  const cx = xChiesa;
  R(ctx, cx - 22, terra - 34, 44, 34, '#f4f0e6'); R(ctx, cx - 22, terra - 34, 2, 34, '#ffffff'); R(ctx, cx + 20, terra - 34, 2, 34, '#d0ccc0');
  for (let k = 0; k < 6; k++) R(ctx, cx - 22 + k * 2, terra - 40 + k, 44 - k * 4, 1, '#c86a44');
  R(ctx, cx - 4, terra - 14, 8, 14, '#7a4a2a'); R(ctx, cx - 4, terra - 15, 8, 1, '#d0ccc0'); R(ctx, cx - 1, terra - 28, 2, 6, '#5a7a9a');
  R(ctx, cx + 8, terra - 66, 12, 66, '#f8f4ea'); R(ctx, cx + 8, terra - 66, 2, 66, '#ffffff'); R(ctx, cx + 18, terra - 66, 2, 66, '#d0ccc0');
  R(ctx, cx + 11, terra - 58, 6, 8, '#5a6a7e'); R(ctx, cx + 13, terra - 56, 2, 4, '#c8a040');                 // la campana
  R(ctx, cx + 7, terra - 67, 14, 2, '#d8d2c4'); R(ctx, cx + 9, terra - 71, 10, 4, '#c86a44'); R(ctx, cx + 11, terra - 74, 6, 3, '#c86a44');
  R(ctx, cx + 13, terra - 81, 2, 7, '#e8d8a0'); R(ctx, cx + 11, terra - 79, 6, 2, '#e8d8a0');                // la croce
}
/* il cartello del parco all'ingresso: la tabella verde del municipio su due pali neri */
function cartelloParco(ctx, x, terra, alto) {
  for (const px of [x + 2, x + 54]) { R(ctx, px, terra - alto, 2, alto, '#24262c'); R(ctx, px, terra - alto, 1, alto, '#5a5e68'); }
  R(ctx, x, terra - alto - 16, 58, 17, '#1b1426'); R(ctx, x + 1, terra - alto - 15, 56, 15, '#24784a'); R(ctx, x + 1, terra - alto - 15, 56, 1, '#4aa870');
  scrivi(ctx, 'PARQUE DE LAS', x + 4, terra - alto - 13, '#ffffff'); scrivi(ctx, 'CHIMENEAS', x + 12, terra - alto - 6, '#f0d040');
}

/* ════════════ i fondali, stanza per stanza ════════════ */
const FONDI = {
  /* la 52, da un capo all'altro: il Centro de la Moda col carrito, il primo paradero e l'asador de arepas, il D1,
     i complessi di mattoni, il paradero de la 30 col banchetto del sarto, le torri delle scale del puente peatonal, le
     case colorate, un parquecito, di nuovo i mattoni, la facciata del Wellness center. Dietro, sempre, la città lontana
     nella foschia (così tra un palazzo e l'altro non si vede il vuoto) */
  la52(ctx, r) {
    // terra: il piede di quel che sta di là dalla strada (il marciapiede lontano); qua: il marciapiede di qua, alto una
    // tile (la riga 18), dove stanno il Centro de la Moda, il carrito, i paraderos, il banchetto del sarto, la estación
    const X = (k) => r.x0 + k * T, Y = (k) => r.y0 + k * T, terra = Y(17), qua = Y(18);
    skylineLontano(ctx, r.x0, r.x1, terra, 5);
    marciapiedeLontano(ctx, r.x0, r.x1, terra, Y(19));
    // il Centro de la Moda, col portico (di lì si torna al livello 1): sta sul suo marciapiede, le porte a filo
    R(ctx, X(0), Y(2), 96, qua - Y(2), COL.cemento[3]); R(ctx, X(0), Y(2), 96, 2, COL.cemento[4]); R(ctx, X(0) + 94, Y(2), 2, qua - Y(2), COL.cemento[1]);
    R(ctx, X(0), Y(4), 96, 12, '#a8327a'); scrivi(ctx, 'CENTRO DE LA MODA', X(0) + 14, Y(4) + 4, '#ffffff');
    for (let k = 0; k < 4; k++) { R(ctx, X(0) + 40 + k * 13, Y(7), 10, 22, '#5a8ea2'); R(ctx, X(0) + 40 + k * 13, Y(7), 10, 7, '#9ccadc'); }
    R(ctx, X(0) + 2, qua - 40, 30, 40, A[1]); R(ctx, X(0) + 3, qua - 39, 28, 39, '#cfe8f4'); R(ctx, X(0) + 3, qua - 39, 28, 9, '#f4fbff'); R(ctx, X(0) + 17, qua - 40, 1, 40, A[2]);
    // il carrito sul marciapiede, il primo paradero, l'asador de arepas
    { const c = carrito('SALCHIPAPAS', '#e8473c', 'salchipapa'); ctx.drawImage(c, X(10) - 24, qua - c.height); }   // (a sinistra del paradero)
    paradero(ctx, X(17), qua, 'PARADERO');
    // un primo tratto di mattoni (la corsa comincia qui)
    palazzi(ctx, X(23), X(46), terra, 6);
    { const a = asador(); ctx.drawImage(a, X(20) + 2, qua - a.height); }                 // tra il paradero e la fine del marciapiede (il cartello sta davanti ai mattoni)
    // il D1
    const d = d1(); ctx.drawImage(d, X(46), terra - d.height);
    // i complessi di mattoni
    palazzi(ctx, X(66), X(82), terra, 3);
    { const a = albero(52, 74, 31); ctx.drawImage(a, X(64) - 26, terra - 72); }        // il mango, sul marciapiede davanti ai palazzi (non dietro)
    // il paradero de la 30: il banchetto del sarto (arreglos de ropa), la pensilina
    R(ctx, X(82), qua - 30, 40, 2, '#2f6ad0'); R(ctx, X(82), qua - 30, 40, 1, '#6aa0f0'); R(ctx, X(82) + 1, qua - 28, 1, 28, A[1]); R(ctx, X(82) + 38, qua - 28, 1, 28, A[1]);
    R(ctx, X(82) + 3, qua - 26, 34, 7, '#f4f0ea'); scrivi(ctx, 'ARREGLOS', X(82) + 4, qua - 25, '#2f6ad0');
    R(ctx, X(82) + 3, qua - 18, 34, 1, A[2]); for (let k = 0; k < 4; k++) R(ctx, X(82) + 6 + k * 8, qua - 17, 6, 11, [COL.denim[2], '#1b1b22', '#f4f0ea', COL.denim[1]][k]);
    ctx.drawImage(macchinaCucire(), X(82) + 30, qua - 22);
    paradero(ctx, X(89), qua, 'LA 30');
    palazzi(ctx, X(97), X(130), terra, 4);
    { const p = palma(); ctx.drawImage(p, X(110) - 22, terra - p.height + 2); }
    // il puente peatonal: le torri delle scale (il ponte è la piattaforma)
    for (const tx of [X(128), X(145)]) { R(ctx, tx, Y(12), 32, terra - Y(12), '#8a909c'); R(ctx, tx, Y(12), 32, 2, '#b8bec8'); for (let y = Y(13); y < terra; y += 6) { R(ctx, tx + 2, y, 28, 1, '#5a606c'); R(ctx, tx + ((y >> 1) % 2 ? 4 : 18), y + 1, 10, Math.min(4, terra - y - 1), '#6a707c'); } }   // (l'ultimo gradino non esce sotto la torre)
    R(ctx, X(132), Y(12) - 8, X(145) - X(132), 1, A[3]); for (let x = X(132); x < X(145); x += 4) R(ctx, x, Y(12) - 7, 1, 7, A[2]);
    scrivi(ctx, 'PUENTE PEATONAL', X(133), Y(12) - 16, '#f4f0ea');
    // la fessura del tombino (il coperchio lo disegna dettagli: sopra l'asfalto); il pozzo della estación
    R(ctx, X(105), Y(19), 8, Y(23) - Y(19), '#0e0c10');
    R(ctx, X(158), Y(19), 32, Y(23) - Y(19), '#0e0c10');
    // la estación del Metroplús (sulla sua banchina, di qua): la pensilina verde, i vetri, il nome
    R(ctx, X(155), qua - 40, X(167) - X(155), 4, '#3aa85a'); R(ctx, X(155), qua - 40, X(167) - X(155), 1, '#6cce88'); R(ctx, X(155), qua - 36, X(167) - X(155), 1, '#2a7040');
    for (let k = X(156); k < X(167); k += 22) { R(ctx, k, qua - 36, 1, 36, A[1]); R(ctx, k + 2, qua - 30, 18, 22, 'rgba(200,232,244,0.7)'); }
    R(ctx, X(157), qua - 50, 64, 9, '#2a7040'); scrivi(ctx, 'METROPLUS', X(157) + 14, qua - 48, '#ffffff');
    R(ctx, X(147), terra - 30, 1, 30, A[1]); R(ctx, X(147) - 14, terra - 38, 30, 8, '#e8473c'); scrivi(ctx, 'FIN DE', X(147) - 11, terra - 37, '#ffffff');   // il capolinea della buseta
    R(ctx, X(147) - 14, terra - 30, 30, 7, '#e8473c'); scrivi(ctx, 'RUTA', X(147) - 7, terra - 29, '#ffffff');
    // le case colorate
    let x = X(169); for (const [col, w, h, sd] of [['#f0b030', 64, 86, 21], ['#2ab0a0', 56, 104, 22], ['#e8505a', 72, 80, 23], ['#7a8ae8', 64, 96, 24], ['#8ad050', 72, 84, 25]]) { const c = casa(w, h, col, sd); ctx.drawImage(c, x, terra - c.height + 2); x += w + 4; }
    // il parquecito: il prato, due guayacanes, la panchina, il lampione
    R(ctx, X(192), terra - 8, X(220) - X(192), 8, '#4a8a3a'); R(ctx, X(192), terra - 8, X(220) - X(192), 2, '#6aaa4a');
    for (const [ax, sd, f] of [[177, 32, '#f0c020'], [194, 33, '#e88ab8']]) { const a = albero(52, 74, sd, f); ctx.drawImage(a, X(ax) - 26, terra - 72); }
    R(ctx, X(204) + 2, terra - 12, 1, 12, A[1]); R(ctx, X(204) + 17, terra - 12, 1, 12, A[1]); R(ctx, X(204), terra - 7, 20, 2, '#6b4423'); R(ctx, X(204), terra - 12, 20, 2, '#6b4423');   // (le gambe reggono anche lo schienale)
    lampione(ctx, X(209), terra, 60);
    // di nuovo i mattoni, le palme
    palazzi(ctx, X(232), X(282), terra, 5);
    for (const px of [X(234), X(260)]) { const p = palma(); ctx.drawImage(p, px - 22, terra - p.height + 2); }
    // davanti alla palestra: il palazzo di mattoni col piano terra a saracinesche, la peluquería chiusa col suo cartello,
    // la tettoia di lamiera, le gomme di moto, le moto parcheggiate, la bandiera della palestra, i paletti con le catene
    vicinatoPalestra(ctx, X(282), r.x1, qua, Y(2));
  },

  /* la alcantarilla: la volta di mattoni vecchi con gli archi, il canale dell'acqua scura, i tubi che gocciolano, il
     muschio in basso e sulle pietre, le felci nelle crepe, la luce calda che scende dalle due aperture, con la polvere */
  alcantarilla(ctx, r) {
    const X = (k) => r.x0 + k * T, Y = (k) => r.y0 + k * T, W = r.x1 - r.x0;
    mattoni(ctx, r.x0, r.y0, W, r.y1 - r.y0, 77, 1);
    R(ctx, r.x0, r.y0, W, r.y1 - r.y0, 'rgba(20,14,24,0.35)');
    for (let x = r.x0 + 40; x < r.x1; x += 96) {                      // gli archi della volta: costoloni di mattoni più chiari
      for (let k = 0; k < 40; k++) { const u = k / 39, ax = x + (u - 0.5) * 70, ay = Y(2) + 6 - Math.sin(u * Math.PI) * 6; R(ctx, ax, ay, 3, Y(14) - ay, k % 2 ? '#8a4a30' : '#9a5a3a'); }
      R(ctx, x - 37, Y(2) + 6, 4, Y(14) - Y(2) - 6, '#6a3a24'); R(ctx, x + 34, Y(2) + 6, 4, Y(14) - Y(2) - 6, '#6a3a24');
    }
    // il canale: l'acqua scura, i riflessi, la pietra del bordo col muschio
    R(ctx, r.x0, Y(14) - 2, W, Y(16) - Y(14) + 2, '#16262a'); R(ctx, r.x0, Y(14) - 2, W, 1, '#2a4a48');
    for (let x = r.x0; x < r.x1; x += 7) R(ctx, x + (x % 5), Y(14) + 3 + (x % 7 > 3 ? 1 : 0), 3 + (x % 3), 1, '#3a6a6a');
    for (let x = r.x0; x < r.x1; x += 3) { const h = 2 + Math.floor(h2(x, 4) * 5); R(ctx, x, Y(14) - 2 - h, 3, h, h2(x, 8) < 0.5 ? '#2e5a2a' : '#3a7a32'); if (h2(x, 9) < 0.2) R(ctx, x + 1, Y(14) - 3 - h, 1, 1, '#7ac458'); }   // il muschio sopra l'acqua
    // i tubi che escono dal muro, e il filo d'acqua che ne cade nel canale
    for (const [px, py] of [[X(5), Y(9)], [X(24), Y(7)], [X(41), Y(10)], [X(55), Y(8)]]) {
      R(ctx, px - 1, py - 1, 14, 9, '#1b1426'); R(ctx, px, py, 12, 7, '#5a6068'); R(ctx, px, py, 12, 2, '#8a9098'); R(ctx, px + 9, py, 3, 7, '#3a3e48');
      R(ctx, px + 9, py + 2, 2, 4, '#1a1a1e'); R(ctx, px + 9, py + 7, 2, Y(14) - py - 7, 'rgba(150,200,210,0.55)'); R(ctx, px + 9, py + 7, 1, Y(14) - py - 7, 'rgba(220,240,250,0.6)');
      R(ctx, px + 6, Y(14) - 1, 8, 1, 'rgba(220,240,250,0.5)');                                      // lo schizzo dove cade
      for (let k = 0; k < 6; k++) R(ctx, px - 2 + k * 3, py + 7 + (k % 3), 2, 2 + k % 2, '#3a7a32');     // il muschio sotto il tubo
    }
    // le felci nelle crepe del muro
    for (const [fx, fy] of [[X(14), Y(6)], [X(33), Y(11)], [X(48), Y(5)], [X(60), Y(12)], [X(3), Y(4)]]) {
      for (let k = -3; k <= 3; k++) for (let q = 0; q < 6; q++) R(ctx, fx + k * q * 0.8, fy - q + Math.abs(k) * 0.6 + q * q * 0.08, 1, 1, q > 3 ? '#7ac458' : '#4a9a3a');
      R(ctx, fx - 1, fy, 3, 2, '#2a1a14');
    }
    // la luce che scende dalle due aperture, con la polvere che ci gira dentro
    for (const [cx, w] of [[9, 8], [62, 32]]) {
      ctx.fillStyle = 'rgba(255,236,180,0.18)'; ctx.beginPath(); ctx.moveTo(X(cx), r.y0); ctx.lineTo(X(cx) + w, r.y0); ctx.lineTo(X(cx) + w + 18, Y(16)); ctx.lineTo(X(cx) - 14, Y(16)); ctx.fill();
      for (let k = 0; k < 14; k++) R(ctx, X(cx) - 6 + h2(k, cx) * (w + 18), r.y0 + 10 + h2(cx, k) * (Y(15) - r.y0 - 10), 1, 1, 'rgba(255,244,210,0.7)');
    }
  },

  /* Wellness center (il Wellness Funcional), al piano terra, aperto sulla strada: fuori il marciapiede a medaglioni, la
     bandiera, una moto; dentro i muri blu notte col logo bianco, lo specchio, il neon verde, i tubi di luce, il rack nero,
     il ventilatore, le fasce del TRX, i coni, i dischi verdi e rosa, la luce che scende dal patio de luz */
  gimnasio(ctx, r) {
    const X = (k) => r.x0 + k * T, Y = (k) => r.y0 + k * T, terra = Y(18);
    // fuori: il cielo sopra il marciapiede, la moto, la bandiera; il palazzo di prima che finisce
    { const v = VEICOLI.moto('#2f6ad0', true); ctx.drawImage(v, X(1), terra - v.height + 1); }
    bandieraGym(ctx, X(5), terra);
    // dentro: il muro blu notte, il neon verde, i tubi di luce
    R(ctx, X(8), Y(9), X(49) - X(8), terra - Y(9), '#1c2440'); R(ctx, X(8), terra - 14, X(49) - X(8), 14, '#161c34');
    for (let x = X(8); x < X(49); x += 3) if (h2(x, 31) < 0.3) R(ctx, x, Y(10) + Math.floor(h2(31, x) * 50), 2, 1, '#222c4a');
    R(ctx, X(9), Y(9) + 7, X(49) - X(9), 1, '#7cff3a'); R(ctx, X(9), Y(9) + 8, X(49) - X(9), 1, 'rgba(124,255,58,0.35)');
    for (const tx of [X(11), X(29), X(41)]) { R(ctx, tx, Y(9), 20, 3, '#e8f4ff'); R(ctx, tx - 2, Y(9), 24, 1, '#6a707c'); R(ctx, tx - 4, Y(9) + 3, 28, 4, 'rgba(220,240,255,0.12)'); }
    // il logo sul muro: WELLNESS FUNCIONAL e il manubrio con l'esagono
    scriviGrande(ctx, 'WELLNESS', X(26), Y(10) + 3, '#f4f0ea', 1.5); scrivi(ctx, 'FUNCIONAL', X(29), Y(10) + 13, '#f4f0ea');
    logoWF(ctx, X(26) + 54, Y(10) + 1, '#f4f0ea', 1);
    // lo specchio grande, col riflesso della strada di fuori
    R(ctx, X(37) - 1, Y(13) - 1, 66, 34, '#8a909c'); R(ctx, X(37), Y(13), 64, 32, '#6a7a90'); R(ctx, X(37), Y(13), 64, 8, '#8aa0b4');
    R(ctx, X(39), Y(13) + 12, 18, 14, '#4a5468'); R(ctx, X(46), Y(13) + 16, 10, 10, '#c86a4a');
    for (let k = 0; k < 8; k++) R(ctx, X(37) + 6 + k * 2, Y(13) + 2 + k * 3, 1, 3, 'rgba(255,255,255,0.45)');
    // il rack nero (la sbarra è la piattaforma), i dischi, il bilanciere
    for (const x of [X(12), X(16) + 6]) { R(ctx, x, Y(13), 2, terra - Y(13), '#0e1014'); R(ctx, x, Y(13), 1, terra - Y(13), '#3a3e48'); }
    R(ctx, X(12), Y(13) - 6, X(16) - X(12) + 8, 2, '#0e1014');
    R(ctx, X(12) - 4, terra - 14, X(16) - X(12) + 16, 1, '#c8ccd4'); R(ctx, X(12) - 5, terra - 18, 3, 9, '#2a9a3a'); R(ctx, X(16) + 10, terra - 18, 3, 9, '#2a9a3a');
    // il ventilatore, le fasce del TRX, i coni, i dischi per terra, la palla medica
    R(ctx, X(18), terra - 26, 1, 26, '#3a3e48'); R(ctx, X(18) - 5, terra - 32, 11, 10, '#1b1b1e'); R(ctx, X(18) - 4, terra - 31, 9, 8, '#5a606a'); R(ctx, X(18), terra - 27, 1, 1, '#c8ccd4');
    for (const fx of [X(44), X(44) + 5]) { R(ctx, fx, Y(9) + 2, 1, 34, '#1b1b1e'); R(ctx, fx, Y(9) + 22, 1, 10, '#f0c020'); R(ctx, fx - 1, Y(9) + 36, 3, 3, '#e8473c'); }
    for (const cx of [X(21), X(23) + 2]) { R(ctx, cx + 2, terra - 7, 2, 2, '#f08a24'); R(ctx, cx + 1, terra - 5, 4, 2, '#f08a24'); R(ctx, cx, terra - 3, 6, 3, '#e85a14'); R(ctx, cx + 1, terra - 4, 4, 1, '#f4f0ea'); }
    for (const [dx, col] of [[X(27), '#2a9a3a'], [X(34), '#e86aa0']]) { R(ctx, dx, terra - 3, 10, 3, '#1b1b1e'); R(ctx, dx + 1, terra - 3, 8, 2, col); }
    R(ctx, X(47), terra - 7, 7, 7, '#2a6ad0'); R(ctx, X(47) + 1, terra - 6, 3, 2, '#6aa0f0');
    // il patio de luz dentro il palazzo: il pozzo scuro, la luce che ci scende
    R(ctx, X(20), r.y0, X(25) - X(20), Y(9) - r.y0, '#2a2e3a'); R(ctx, X(20), r.y0, 2, Y(9) - r.y0, '#3a3e4a');
    for (let y = r.y0; y < Y(9); y += 6) R(ctx, X(20), y, X(25) - X(20), 1, '#22262e');
    R(ctx, X(21), r.y0, X(24) - X(21), Y(9) - r.y0, 'rgba(255,250,220,0.18)');
    // la luce che scende dal patio de luz
    ctx.fillStyle = 'rgba(255,250,220,0.22)'; ctx.beginPath(); ctx.moveTo(X(20), Y(9)); ctx.lineTo(X(25), Y(9)); ctx.lineTo(X(27), terra); ctx.lineTo(X(18), terra); ctx.fill();
  },

  /* i tetti: gli altri tetti attorno, i tanques, le antenne, la pergola sopra il lucernario, la terrazza dei musicanti */
  techos(ctx, r) {
    const X = (k) => r.x0 + k * T, Y = (k) => r.y0 + k * T;
    // i tetti lontani (più bassi, più grigi)
    for (let x = r.x0 - 10, n = 0; x < r.x1; n++) {
      const w = 40 + Math.floor(h2(n, 4) * 50), h = 20 + Math.floor(h2(n, 5) * 40), col = ['#8a6a5a', '#9a8a7a', '#7a8a8a', '#a07a5a'][n % 4];
      R(ctx, x, Y(19) - h, w, r.y1 - Y(19) + h, col); R(ctx, x, Y(19) - h, w, 2, tono(col, 1.2));   // (fino in fondo: nel buco dove si scende non restano appesi)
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
    R(ctx, X(17) + 2, Y(17) - 12, 1, 12, A[1]); R(ctx, X(17) + 19, Y(17) - 12, 1, 12, A[1]);       // le gambe, che reggono anche lo schienale
    R(ctx, X(17), Y(17) - 6, 22, 2, '#6b4423'); R(ctx, X(17), Y(17) - 6, 22, 1, '#8a5a3a');
    R(ctx, X(17), Y(17) - 12, 22, 2, '#6b4423');
    scrivi(ctx, 'PARADERO', X(15), Y(13) - 7, '#ffffff');
    // le palme
    const p = palma(); ctx.drawImage(p, X(39) - 22, Y(15) - p.height + 2); ctx.drawImage(p, X(73) - 22, Y(15) - p.height + 2);
    for (const lx of [X(4), X(64), X(86)]) lampione(ctx, lx, Y(17), 64);                  // tutti coi piedi a terra (quello di mezzo, di là dal chiosco)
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

  /* il Parque de las Chimeneas, appena smesso di piovere: dietro, Itagüí nella luce lavata (i mattoni, le tegole, la
     chiesa bianca), gli alberi del parco e la siepe fiorita; all'ingresso il cartello e i venditori sotto i loro tendoni
     (le obleas, il mango biche); tra le tre ciminiere l'aiuola dei platanillos e la fontanella; poi il raspao e la
     frutería; sotto la pensilina d'acciaio forato le colonne a fascio, l'ombra coi buchi di sole, le letras de ITAGUI */
  chimeneas(ctx, r) {
    const X = (k) => r.x0 + k * T, Y = (k) => r.y0 + k * T, terra = Y(18), fondo = terra - 12;   // fondo: il piede di quel che sta dietro la siepe
    // la città lontana, schiarita dalla luce dopo la pioggia (su una tela sua, col suo velo)
    { const [lc, lx] = tela(r.x1 - r.x0, r.y1 - r.y0); lx.translate(-r.x0, -r.y0);
      itaguiLontana(lx, r.x0 - 10, r.x1 + 10, fondo, X(33));
      lx.setTransform(1, 0, 0, 1, 0, 0); lx.globalCompositeOperation = 'source-atop'; R(lx, 0, 0, lc.width, lc.height, 'rgba(176,204,232,0.42)');
      ctx.drawImage(lc, r.x0, r.y0); }
    // gli alberi del parco, dietro la siepe: i guayacanes in fiore (rosa, giallo) e i verdi
    for (const [ax, w, h, s, f] of [[1, 44, 60, 52, null], [9, 52, 72, 41, '#e88ab8'], [17, 40, 56, 43, null], [30, 60, 82, 44, '#f0c020'], [37, 44, 62, 46, null], [45, 50, 66, 47, '#e88ab8']]) {
      const a = albero(w, h, s, f); ctx.drawImage(a, X(ax) - (w >> 1), fondo + 3 - h);
    }
    // la siepe fiorita in fondo alla plaza (copre il piede degli alberi)
    R(ctx, r.x0, fondo, r.x1 - r.x0, terra - fondo, '#2e6e2a'); R(ctx, r.x0, terra - 3, r.x1 - r.x0, 3, '#245a22');
    for (let x = r.x0; x < r.x1; x += 3) {
      const b = 1 + Math.floor(h2(x, 61) * 3); R(ctx, x, fondo - b, 3, b + 1, h2(x, 62) < 0.5 ? '#3e8a32' : '#4a9a3a'); R(ctx, x, fondo - b, 2, 1, '#6aba4a');
      if (h2(x, 63) < 0.34) R(ctx, x + 1, fondo + 1 + Math.floor(h2(x, 64) * 6), 2, 2, ['#e8303a', '#f0c020', '#ffffff', '#e86aa0', '#f08a24'][Math.floor(h2(x, 65) * 5)]);
    }
    // l'ingresso: il cartello del parco sui suoi pali (tra i tendoni)
    cartelloParco(ctx, X(0), terra, 82);
    lampioneParco(ctx, X(27) + 3, terra, 70);
    // tra le ciminiere: la panchina col señor che legge il giornale e il vaso dei platanillos; la fontanella
    { const b = banca(16); ctx.drawImage(b, X(15) + 1, terra - b.height); }
    persona(ctx, vestito(NONNO, '#6a8ac8', '#4a4a52'), { ...SEDUTO, spalla: 40, gomito: 70, spalla2: 30, gomito2: 70 }, X(16) + 1, terra);
    R(ctx, X(16) - 2, terra - 18, 8, 7, '#f4f0ea'); R(ctx, X(16) - 2, terra - 18, 8, 1, '#c8c4ba'); R(ctx, X(16) + 2, terra - 18, 1, 7, '#c8c4ba');   // el periódico
    for (let k = 0; k < 2; k++) R(ctx, X(16) - 1, terra - 16 + k * 2, 6, 1, '#8a8a90');
    { const j = jardinera(3, 7); ctx.drawImage(j, X(17) + 1, terra - j.height); }
    { const f = fontanella(); ctx.drawImage(f, X(21) + 1, terra - f.height); }
    // sotto la pensilina (su una tela sua, per dargli l'ombra): la trave sotto la lamiera, i fasci di colonne sui plinti
    // (il secondo dietro le lettere), le letras de ITAGUI e chi le fotografa col telefono; poi l'ombra della lamiera e i
    // buchi di sole che passano dai fori
    { const x0 = X(37), y0 = Y(8), [sc, sx] = tela(r.x1 - x0, terra - y0); sx.translate(-x0, -y0);
      R(sx, X(38), Y(8), r.x1 - X(38), 2, '#16171c'); R(sx, X(38), Y(8) + 2, r.x1 - X(38), 1, '#2a2d34');
      colonneFascio(sx, X(39) + 5, Y(8) + 2, terra); colonneFascio(sx, X(47) + 4, Y(8) + 2, terra);
      const l = letrasItagui(); sx.drawImage(l, X(41) + 3, terra - l.height);
      persona(sx, vestito(STUDENTE, '#f0c020', '#2a3a7a'), { ...POSA_FERMA, spalla: 70, gomito: 10, spalla2: 60, gomito2: 20, telefono: 1 }, X(40) + 4, terra);   // con la maglia gialla della Selección
      sx.setTransform(1, 0, 0, 1, 0, 0); sx.globalCompositeOperation = 'source-atop';
      for (let x = 0; x < sc.width; x++) R(sx, x, 0, 1, sc.height, `rgba(16,20,46,${(x < 10 ? x * 0.017 : 0.17).toFixed(3)})`);   // l'ombra (il bordo sfuma: il sole viene da sinistra)
      for (let y = 4; y < sc.height; y += 3) for (let x = (y * 7) % 5; x < sc.width; x += 5) if (h2(x + x0, y + 91) < 0.3) R(sx, x, y, 2, 1, 'rgba(255,244,206,0.5)');
      ctx.drawImage(sc, x0, y0); }
    // i venditori coi loro carretti, sotto i tendoni (i tendoni li disegna il livello: qui il carretto e chi vende)
    persona(ctx, vestito(SIGNORA, '#f4f0ea', '#3a3e5a'), POSA_FERMA, X(1) + 2, terra);
    { const c = carritoObleas(); ctx.drawImage(c, X(2) + 4, terra - c.height); }
    persona(ctx, vestito(NONNO, '#f0c020', '#3a3a44'), POSA_FERMA, X(7) + 5, terra);
    { const c = carritoMango(); ctx.drawImage(c, X(8) + 2, terra - c.height); }
    persona(ctx, vestito(STUDENTE, '#3a8ad8', '#2a2e3a'), POSA_FERMA, X(29) + 2, terra);
    { const c = carritoRaspao(); ctx.drawImage(c, X(30) + 3, terra - c.height); }
    persona(ctx, vestito(SIGNORA, '#f08a24', '#5a3a6a'), POSA_FERMA, X(34) + 4, terra);
    { const c = puestoFrutas(); ctx.drawImage(c, X(35) + 3, terra - c.height); }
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

const GRAFFITI_MODA = {};
const MURALES = {};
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
  const X = (k) => r.x0 + k * T, Y = (k) => r.y0 + k * T;
  if (nome === 'la52') {                                              // il coperchio del tombino, spostato di lato: resta una fessura scura
    R(ctx, X(104) - 1, Y(19), 10, 3, '#1b1426'); R(ctx, X(104), Y(19), 9, 2, '#4a4e58'); R(ctx, X(104) + 1, Y(19), 6, 1, '#7a808c');
    for (let k = 1; k < 8; k += 2) R(ctx, X(104) + k, Y(19) + 1, 1, 1, '#2a2e38');
  }
  if (nome === 'gimnasio') {
    // lo striscione nero col logo sopra l'ingresso, sulla facciata di mattoni
    R(ctx, X(9) - 1, Y(4) - 1, 114, 24, '#1b1426'); R(ctx, X(9), Y(4), 112, 22, '#202226'); R(ctx, X(9), Y(4), 112, 1, '#4a4e58');
    scrivi(ctx, 'ENTRENAMIENTO PERSONALIZADO', X(9) + 2, Y(4) + 2, '#f4f0ea');
    logoWF(ctx, X(9) + 30, Y(4) + 9, '#f4f0ea', 1); scrivi(ctx, 'WELLNESS', X(9) + 50, Y(4) + 13, '#f4f0ea');
    R(ctx, X(9) + 86, Y(4) + 12, 5, 5, '#3aa85a'); scrivi(ctx, '305', X(9) + 93, Y(4) + 12, '#f4f0ea');
    // la tettoia di lamiera ondulata sopra l'ingresso e il marciapiede
    R(ctx, r.x0, Y(8) + 3, X(30) - r.x0, 4, '#1b1426'); for (let x = r.x0; x < X(30); x++) R(ctx, x, Y(8) + 4, 1, 2, x % 4 < 2 ? '#c8ccd0' : '#9aa0a8');
    R(ctx, X(2), Y(8) + 7, 1, Y(18) - Y(8) - 7, '#6a707c');                                    // il palo della tettoia
    // la saracinesca arrotolata in alto, nella sua cassa
    R(ctx, X(8), Y(9), X(49) - X(8), 7, '#1b1426'); R(ctx, X(8), Y(9), X(49) - X(8), 6, '#5a5e68'); R(ctx, X(8), Y(9), X(49) - X(8), 1, '#8a909c');
    for (let x = X(8); x < X(49); x += 6) R(ctx, x, Y(9) + 2, 4, 1, '#3a3e48');
  }
  if (nome === 'chimeneas') {
    const t = Y(18);
    // sotto la pensilina: l'ombra sulle lastre, coi buchi di sole che passano dalla lamiera forata
    R(ctx, X(38), t, r.x1 - X(38), 3, 'rgba(20,24,44,0.3)');
    for (let x = X(38) + 2; x < r.x1 - 1; x += 4) if (h2(x, 81) < 0.55) R(ctx, x, t + (h2(x, 82) < 0.5 ? 0 : 1), 2, 1, 'rgba(255,246,214,0.6)');
    // i fiori caduti dai guayacanes sulle lastre bagnate
    for (const [a, b, col] of [[5, 13, '#f4a0c8'], [26, 35, '#f8d040'], [41, 49, '#f4a0c8']]) {
      for (let x = X(a); x < X(b); x += 2) if (h2(x, 83) < 0.28) R(ctx, x, t + Math.floor(h2(x, 84) * 2), 1, 1, col);
    }
  }
  if (nome === 'alcantarilla') {
    for (let x = r.x0 + 2; x < r.x1 - 2; x += 5) {                    // l'edera che pende dalla volta, a ciuffi
      if (h2(x, 21) > 0.55 || (x >= X(9) - 4 && x <= X(10) + 4) || (x >= X(62) - 4 && x <= X(66) + 4)) continue;
      const lungo = 6 + Math.floor(h2(x, 22) * 34);
      for (let y = 0; y < lungo; y++) { R(ctx, x + Math.round(Math.sin(y * 0.35 + x) * 1.2), Y(2) + y, 1, 1, '#2e5a2a'); if (y % 4 === 2) R(ctx, x - 1 + Math.round(Math.sin(y * 0.35 + x) * 1.2), Y(2) + y, 3, 2, y % 8 === 2 ? '#4a9a3a' : '#3a7a32'); }
    }
    for (let x = r.x0 + 1; x < r.x1; x += 2) if (h2(x, 23) < 0.45) R(ctx, x, Y(16) - 1, 2 + (x % 3 === 0 ? 1 : 0), 1, h2(x, 24) < 0.5 ? '#3a7a32' : '#5a9a42');   // il muschio sul bordo del camminamento
  }
  for (const [cx, cy, t, col, bordo] of GRAFFITI_MODA[nome] || []) {             // scritti in verticale sui muri stretti
    const x = r.x0 + cx * T, y = r.y0 + cy * T;
    [...t].forEach((ch, k) => { scrivi(ctx, ch, x + 3, y + 2 + k * 7, bordo); scrivi(ctx, ch, x + 2, y + 1 + k * 7, col); });
  }
}
const CORSE = new Set(['la52', 'glorieta']);                          // le stanze della corsa sui tetti: il fondale più calmo
export function dipingiModa(ctx, r, m, nome) {
  if (FONDI[nome]) FONDI[nome](ctx, r, m);
  if (CORSE.has(nome)) {                                               // meno saturo e meno contrastato: gli ostacoli devono staccarsi
    const W = r.x1 - r.x0, H = r.y1 - r.y0, t = document.createElement('canvas'); t.width = W; t.height = H;
    const tx = t.getContext('2d'); tx.filter = 'saturate(0.6) contrast(0.82) brightness(1.04)'; tx.drawImage(ctx.canvas, r.x0, r.y0, W, H, 0, 0, W, H);
    ctx.clearRect(r.x0, r.y0, W, H); ctx.drawImage(t, r.x0, r.y0);
  }
  ctx.save(); ctx.globalCompositeOperation = 'source-atop'; fili(ctx, r, nome); ctx.restore();      // i fili davanti alle case
  ctx.save(); ctx.globalCompositeOperation = 'source-atop'; R(ctx, r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0, VELO[nome] || 'rgba(80,90,120,0.2)'); ctx.restore();
  contornoPieni(ctx, r, m);
  pieni(ctx, r, m, nome);
  graffiti(ctx, r, nome);
}

/* dietro i muri finti: il dentro del camerino, il cortile del vicolo */
export function fintiModa(ctx, r, m, nome) {
  const X = (k) => r.x0 + k * T, Y = (k) => r.y0 + k * T;
  if (nome === 'callejon') {
    R(ctx, X(34), Y(6), 80, 48, '#c8b0d8'); R(ctx, X(34), Y(6), 80, 3, '#a890b8');
    for (let k = 0; k < 4; k++) { const px = X(35) + k * 18; R(ctx, px, Y(12) - 7, 7, 7, '#a0522d'); R(ctx, px - 2, Y(12) - 15, 11, 9, '#3a8a2a'); R(ctx, px, Y(12) - 16, 5, 3, '#7ac458'); R(ctx, px + 2, Y(12) - 18, 2, 2, '#e84a8a'); }
    R(ctx, X(40), Y(6), 1, 8, '#2a2a30'); R(ctx, X(40) - 1, Y(7), 3, 3, '#ffe890');
  } else if (nome === 'chimeneas') {                                                   // dentro la canna della ciminiera alta
    // i mattoni neri di fuliggine (più chiari in alto, dove arriva il sole dalla griglia), le pareti in ombra, le felci
    const x0 = X(25), y0 = Y(3), y1 = Y(16);
    for (let y = y0; y < y1; y++) {
      const fila = y >> 2, sole = Math.max(0, 1 - (y - y0) / (y1 - y0)) ** 1.6;
      for (let x = x0; x < x0 + T; x++) {
        const malta = (y & 3) === 3 || ((x + (fila & 1) * 4) & 7) === 7;
        R(ctx, x, y, 1, 1, malta ? tono('#4a3028', 0.45 + sole * 0.7) : tono(COL.mattone[1 + Math.floor(h2(x >> 3, fila) * 3)], 0.28 + sole * 0.75));
      }
    }
    R(ctx, x0, y0, 1, y1 - y0, 'rgba(0,0,0,0.55)'); R(ctx, x0 + T - 1, y0, 1, y1 - y0, 'rgba(0,0,0,0.4)');
    R(ctx, x0 + 3, y0, 2, y1 - y0, 'rgba(255,236,190,0.12)');                                      // il filo di sole che scende
    for (const fy of [Y(7) + 3, Y(12) + 5]) { R(ctx, x0 + 1, fy, 2, 1, '#3a7a2a'); R(ctx, x0 + 1, fy - 1, 1, 1, '#5aa03a'); }   // le felci nelle fughe
    R(ctx, x0 + 5, Y(9), 2, 1, '#7a808c'); R(ctx, x0 + 6, Y(9) + 1, 1, 2, '#5a606c');                 // un ferro della vecchia scaletta interna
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
  const pali = PALI[nome];
  if (pali) {                                                                        // da un palo all'altro: tanti fili, storti, a mazzi
    const alto = nome === 'callejon' ? 96 : 84;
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
  if (nome === 'chimeneas') {                                                        // il parafulmine in cima alla ciminiera alta
    R(ctx, X(25) + 3, Y(3) - 13, 1, 13, '#3a3e48'); R(ctx, X(25) + 2, Y(3) - 14, 3, 1, '#6a707c'); R(ctx, X(25) + 3, Y(3) - 16, 1, 2, '#8a909c');
  }

}
