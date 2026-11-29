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
import { sabana } from './tile.js';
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
  // i tetti: la culata del palazzo accanto, il tanque col coperchio, le due columnas coi ferri, la casa di mattoni della
  // terraza col tetto di zinc, le gambe della torre bianca e rossa, la casita sotto la torre, la casa rosada, il palazzo in obra negra
  techos: [[0, 0, 1, 22, 'culata'], [13, 15, 16, 18, 'serbatoio'], [14, 14, 15, 14, 'coperchio'], [28, 15, 31, 18, 'cuarto'], [33, 11, 34, 18, 'colonna'], [54, 11, 55, 21, 'colonna'],
    [38, 9, 49, 22, 'casa', { mattone: true, seme: 3, bajante: 'sx' }], [39, 3, 49, 3, 'zinc'], [64, 3, 64, 12, 'gamba'], [68, 3, 68, 12, 'gamba'],
    [62, 16, 71, 22, 'casa', { colore: '#e8e0c4', seme: 6, salta: (k, p) => k >= 1 && p === 0, cartello: ['PELIGRO', 'NO SUBIR', 11] }],
    [74, 7, 79, 22, 'casa', { colore: '#f07ab0', seme: 7, bajante: 'dx' }], [82, 1, 99, 22, 'obra']],
  // il vicolo: la casa azzurra del zaguán, la casa di mattoni col patio de ropas nascosto, la casa verde sopra il garage
  callejon: [[12, 4, 19, 10, 'casa', { colore: '#3a8ad8', seme: 2, sotto: true, bajante: 'dx', piano: 22 }], [23, 3, 34, 12, 'casa', { mattone: true, seme: 5, sotto: true, bajante: 'sx' }],
    [44, 2, 55, 10, 'casa', { colore: '#5ac08a', seme: 4, sotto: true, salta: (k, p) => p === 2, insegna: ['GARAJE', '#c8321e', 60] }]],
  glorieta: [[38, 18, 43, 22, 'aiuola']],                                 // (l'erba e i fiori sopra: primoPianoGlorieta, davanti ai veicoli)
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
  serbatoio(ctx, X, Y, W, H, o) {                                                      // il tanque nero dell'acqua, di plastica a costole, posato sul tetto
    for (let x = X; x < X + W; x++) { const u = (x - X) / (W - 1); R(ctx, x, Y, 1, H, u < 0.12 ? '#50545c' : u < 0.3 ? '#363940' : u > 0.86 ? '#121316' : '#25272c'); }   // il cilindro: la luce a sinistra
    for (let y = Y + 5; y < Y + H - 2; y += 6) { R(ctx, X, y, W, 1, '#121316'); R(ctx, X + 1, y + 1, W - 2, 1, '#3e424a'); }   // le costole
    R(ctx, X, Y, W, 2, '#5a5e66'); R(ctx, X, Y, W, 1, '#7a808a'); R(ctx, X, Y + H - 2, W, 2, '#121316');   // l'orlo in cima (ci si sta), il piede
    R(ctx, X + 7, Y + 12, 18, 9, '#123a80'); R(ctx, X + 8, Y + 13, 16, 7, '#2f6ad0'); scrivi(ctx, 'AGUA', X + 9, Y + 14, '#ffffff');   // il cartellino
    if (o.bagnata) for (let y = Y + 3; y < Y + H - 3; y += 4) R(ctx, X + 2 + (y % 3), y, 1, 2, 'rgba(190,214,240,0.55)');   // la pioggia che ci scivola sopra
  },
  coperchio(ctx, X, Y, W, H) {                                                         // il coperchio a cupola, avvitato
    R(ctx, X, Y + 1, W, H - 1, '#2a2c30'); R(ctx, X + 1, Y, W - 2, 1, '#6a707a'); R(ctx, X, Y + 1, W, 1, '#4a4e56'); R(ctx, X + 2, Y + 2, 3, 3, '#4a4e56');
    for (let x = X + 2; x < X + W - 1; x += 3) R(ctx, x, Y + H - 2, 1, 2, '#16171a');
  },
  // la culata del palazzo accanto: il mattone a vista sul fianco, le placche dei piani, la colonna di cemento dello
  // spigolo, la bajante, l'umido e il muschio della pioggia
  culata(ctx, X, Y, W, H, o) {
    const C = COL.cemento, c = scuro(o.bagnata ? 0.86 : 1);
    mattoni(ctx, X, Y, W, H, 17);
    for (let y = Y + 26; y < Y + H; y += 30) { R(ctx, X, y, W, 3, c(C[2])); R(ctx, X, y, W, 1, c(C[3])); }
    R(ctx, X + W - 5, Y, 5, H, c(C[2])); R(ctx, X + W - 5, Y, 1, H, c(C[3])); R(ctx, X + W - 1, Y, 1, H, c(C[0]));
    R(ctx, X + 3, Y, 3, H, '#5a5a62'); R(ctx, X + 3, Y, 1, H, '#8a8a92'); for (let y = Y + 10; y < Y + H; y += 20) R(ctx, X + 2, y, 5, 1, '#2a2a30');
    for (let y = Y; y < Y + H; y += 3) if (h2(y, 5) < 0.25) R(ctx, X + Math.floor(h2(5, y) * (W - 6)), y, 2, 2 + (y % 3), '#3a6a2a');
    R(ctx, X, Y, W, H, 'rgba(20,30,50,0.14)');
  },
  // il cuarto de San Alejo sul tetto (dove va a finire la roba vecchia): il mattone, la porta di lamiera azzurra col
  // candado, la finestrella con la reja, la placca di cemento in cima (ci si sta sopra)
  cuarto(ctx, X, Y, W, H, o) {
    const C = COL.cemento, c = scuro(o.bagnata ? 0.9 : 1);
    mattoni(ctx, X, Y, W, H, 29);
    R(ctx, X + 3, Y + 9, 12, H - 9, '#1b1426'); R(ctx, X + 4, Y + 10, 10, H - 10, '#3a7ac8'); for (let y = Y + 12; y < Y + H; y += 3) R(ctx, X + 4, y, 10, 1, '#2a5a9a');
    R(ctx, X + 12, Y + 20, 2, 3, '#f0c020'); R(ctx, X + 4, Y + 10, 1, H - 10, '#6aa0f0');
    R(ctx, X + 19, Y + 10, 9, 8, '#1b1426'); R(ctx, X + 20, Y + 11, 7, 6, '#2a3a4e'); for (let k = X + 21; k < X + 27; k += 2) R(ctx, k, Y + 11, 1, 6, '#1b1426');
    R(ctx, X, Y, W, 5, c(C[3])); R(ctx, X, Y, W, 1, C[4]); R(ctx, X, Y + 5, W, 1, '#2a1e22');
    if (o.bagnata) for (let x = X + 2; x < X + W - 3; x += 6) R(ctx, x, Y, 3, 1, '#d8e6f4');
    R(ctx, X, Y, 1, H, 'rgba(255,240,220,0.3)'); R(ctx, X + W - 1, Y, 1, H, 'rgba(20,10,20,0.4)');
  },
  // la columna della seconda planta che non s'è mai fatta: il cemento della cassaforma, le riprese del getto, la ruggine
  // che cola dai ferri in cima
  colonna(ctx, X, Y, W, H, o) {
    const C = COL.cemento, c = scuro(o.bagnata ? 0.88 : 1);
    R(ctx, X, Y, W, H, c(C[2]));
    for (let x = X + 4; x < X + W - 2; x += 4) R(ctx, x, Y, 1, H, c(tono(C[2], 0.93)));
    for (let y = Y + 11; y < Y + H; y += 12) { R(ctx, X, y, W, 1, c(C[1])); R(ctx, X, y + 1, W, 1, c(C[3])); }
    R(ctx, X, Y, 2, H, c(C[3])); R(ctx, X, Y, 1, H, c(C[4])); R(ctx, X + W - 2, Y, 2, H, c(C[1])); R(ctx, X + W - 1, Y, 1, H, c(C[0]));
    for (const rx of [X + 3, X + 8, X + W - 4]) { const l = 8 + Math.floor(h2(rx, H) * 22); R(ctx, rx, Y + 2, 1, l, '#8a5030'); R(ctx, rx + 1, Y + 2, 1, l >> 1, 'rgba(160,96,58,0.6)'); }
    R(ctx, X, Y, W, 2, c(C[1])); for (let x = X; x < X + W; x += 3) R(ctx, x, Y, 2, 1, c(C[0]));   // il getto rotto in cima
    if (o.bagnata) R(ctx, X + 2, Y + 2, W - 4, H - 2, 'rgba(30,40,60,0.12)');
  },
  // la facciata di una casa che è un pieno: ci si sta sul tetto (la copertina del parapetto, chiara e bordata di scuro) e
  // ci si aggrappa ai lati. Intonaco colorato o mattone a vista; i piani con le finestre (la reja, la tenda, la matera sul
  // davanzale, la pianta che pende), le cornici, la bajante. o.salta(k, piano): le finestre che non ci sono; o.cartello:
  // un cartello giallo al posto di una finestra; o.insegna: l'insegna dipinta; o.sotto: la soletta del piano di sopra
  // (sotto la casa si passa: il zaguán, il garage)
  casa(ctx, X, Y, W, H, o) {
    const s = o.seme || 1, c = scuro(o.bagnata ? 0.9 : 1), col = o.colore || '#e8a0b0', C = COL.cemento;
    const ZOC = ['#2f6ad0', '#e8473c', '#3aa85a', '#f0c020', '#8a4fd6', '#e86aa0', '#1b8a8a'];
    if (o.mattone) mattoni(ctx, X, Y, W, H, s);
    else {
      R(ctx, X, Y, W, H, c(col));
      for (let n = 0; n < (W * H) / 70; n++) R(ctx, X + 2 + Math.floor(h2(n, s) * (W - 7)), Y + 7 + Math.floor(h2(s, n) * (H - 9)), 3 + (n % 4), 2, c(tono(col, 0.92)));   // le macchie dell'umido
      R(ctx, X, Y + 5, W, 2, c(ZOC[(s + 3) % ZOC.length]));                         // la fascia dipinta sotto il parapetto
      R(ctx, X, Y + 5, 2, H - 5, c(tono(col, 1.1))); R(ctx, X + W - 2, Y + 5, 2, H - 5, c(tono(col, 0.8)));
    }
    const hp = o.piano || 30, fondo = Y + H - (o.sotto ? 5 : 0); let cartello = !!o.cartello;
    for (let y0 = Y + 8, p = 0; y0 + 18 <= fondo; y0 += hp, p++) {
      const nf = Math.max(1, Math.floor((W - 6) / 22)), passo = (W - nf * 12) / (nf + 1);
      for (let k = 0; k < nf; k++) {
        const fx = Math.round(X + passo + k * (12 + passo)), fy = y0 + 2;
        if (cartello && o.salta && o.salta(k, p)) {                                     // il cartello giallo avvitato al muro (al posto della prima finestra che manca)
          cartello = false;
          const [a, b] = o.cartello, w = Math.max(a.length, b.length) * 4 + 5;
          R(ctx, fx + 6 - w / 2 - 1, fy, w + 2, 16, '#1b1426'); R(ctx, fx + 6 - w / 2, fy + 1, w, 14, '#f0c020');
          scrivi(ctx, a, fx + 6 - (a.length * 4 - 1) / 2, fy + 3, '#1b1426'); scrivi(ctx, b, fx + 6 - (b.length * 4 - 1) / 2, fy + 9, '#c8321e');
          continue;
        }
        if (o.salta && o.salta(k, p)) continue;
        const cornice = ['#f4f0ea', '#2f6ad0', '#e8473c', '#1b8a8a', '#f0c020'][(k + s + p) % 5];
        R(ctx, fx - 1, fy - 1, 14, 15, '#1b1426'); R(ctx, fx, fy, 12, 13, cornice); R(ctx, fx + 1, fy + 1, 10, 11, '#2a3a4e'); R(ctx, fx + 1, fy + 1, 10, 3, '#4a6a82');
        if (h2(fx, s + p) < 0.45) R(ctx, fx + 1, fy + 2, 4, 9, ['#e8473c', '#f0c020', '#f4f0ea', '#e86aa0'][(k + p + s) % 4]);   // la tenda
        else if (h2(fx + 3, s + p) < 0.4) R(ctx, fx + 5, fy + 4, 4, 5, '#ffd870');     // la luce accesa (piove: è buio)
        for (let b = fx + 2; b < fx + 11; b += 3) R(ctx, b, fy + 1, 1, 11, '#1b1426');   // la reja
        R(ctx, fx - 2, fy + 13, 16, 2, c('#e2dcd0')); R(ctx, fx - 2, fy + 15, 16, 1, '#4a3a34');   // il davanzale
        if (h2(fx, s * 3 + p) < 0.75) {                                                // la matera, coi fiori
          R(ctx, fx, fy + 10, 9, 3, '#b0582d'); R(ctx, fx, fy + 10, 9, 1, '#d07a48'); R(ctx, fx + 1, fy + 6, 3, 4, '#3a8a2a'); R(ctx, fx + 4, fy + 5, 4, 5, '#4a9a3a');
          R(ctx, fx + 2, fy + 5, 2, 2, ['#e84a8a', '#f0c020', '#e8473c', '#ffffff'][(k + p + s) % 4]); R(ctx, fx + 6, fy + 4, 2, 2, ['#f0c020', '#e84a8a', '#ffffff', '#e8473c'][(k + p) % 4]);
        }
        if (h2(fx + 1, s + p) < 0.4) for (let q = 0; q < 7; q++) R(ctx, fx + 9 + (q % 2), fy + 15 + q, 1, 2, q % 3 ? '#3a8a2a' : '#5aaa3a');   // la pianta che pende
      }
      if (y0 + hp + 18 <= fondo) { R(ctx, X, y0 + hp - 4, W, 2, c(o.mattone ? C[3] : '#ece6da')); R(ctx, X, y0 + hp - 2, W, 1, c(o.mattone ? C[1] : tono(col, 0.7))); }   // la cornice del piano
    }
    if (o.insegna) {                                                                   // l'insegna dipinta
      const [t, ci, dy] = o.insegna, w = t.length * 4 + 5, ix = Math.round(X + (W - w) / 2);
      R(ctx, ix - 1, Y + dy - 1, w + 2, 9, '#1b1426'); R(ctx, ix, Y + dy, w, 7, ci); R(ctx, ix, Y + dy, w, 1, tono(ci, 1.3)); scrivi(ctx, t, ix + 3, Y + dy + 1, '#ffffff');
    }
    if (o.bajante) {                                                                   // la bajante della pioggia, con le staffe
      const gx = o.bajante === 'sx' ? X + 3 : X + W - 6;
      R(ctx, gx, Y + 4, 3, H - 4, '#6a6a74'); R(ctx, gx, Y + 4, 1, H - 4, '#a0a0aa'); R(ctx, gx + 2, Y + 4, 1, H - 4, '#3a3a42');
      for (let y = Y + 14; y < Y + H; y += 18) R(ctx, gx - 1, y, 5, 1, '#2a2a30');
    }
    if (o.sotto) { R(ctx, X, Y + H - 5, W, 5, c(C[2])); R(ctx, X, Y + H - 5, W, 1, c(C[4])); R(ctx, X, Y + H - 1, W, 1, c(C[0])); }   // la soletta: sotto si passa
    // il parapetto: la copertina di cemento (dove si sta: chiara, col filo di luce e l'ombra sotto)
    R(ctx, X, Y, W, 4, c(C[3])); R(ctx, X, Y, W, 1, C[4]); R(ctx, X, Y + 4, W, 1, '#2a1e22');
    for (let x = X + 3; x < X + W - 3; x += 9) if (h2(x, s + 7) < 0.4) R(ctx, x, Y + 5, 1, 2 + Math.floor(h2(s, x) * 5), 'rgba(30,24,30,0.35)');   // le colature sotto la copertina
    if (o.bagnata) for (let x = X + 2; x < X + W - 4; x += 6) if (h2(x, s) < 0.5) R(ctx, x, Y, 3, 1, '#d8e6f4');
    R(ctx, X, Y, 1, H, 'rgba(255,240,220,0.3)'); R(ctx, X + W - 1, Y, 1, H, 'rgba(20,10,20,0.4)');
  },
  // il tetto di lamiera di zinc della terraza: le onde, la ruggine, i chiodi, la trave di legno sotto
  zinc(ctx, X, Y, W, H) {
    for (let x = X; x < X + W; x++) R(ctx, x, Y, 1, 4, (x - X) % 4 < 2 ? '#c8d0d8' : '#8a949e');
    R(ctx, X, Y, W, 1, '#eef2f6');
    for (let n = 0; n < W / 12; n++) { const rx = X + 2 + Math.floor(h2(n, 77) * (W - 9)); R(ctx, rx, Y + 1, 3 + (n % 3), 3, h2(rx, 2) < 0.5 ? '#a8603a' : '#8a5030'); }
    for (let x = X + 5; x < X + W; x += 11) R(ctx, x, Y + 1, 1, 1, '#3a3e48');
    R(ctx, X, Y + 4, W, 1, '#2a2e38'); R(ctx, X, Y + 5, W, 3, '#7a5a3a'); R(ctx, X, Y + 5, W, 1, '#a07a50'); R(ctx, X, Y + H - 1, W, 1, '#3e2a1a');
  },
  // una gamba della torre a traliccio, bianca e rossa come le torri delle antenne: i due montanti, le crocette, i traversi
  gamba(ctx, X, Y, W, H) {
    for (let y = Y; y < Y + H; y++) {
      const L = Math.floor((y - Y) / 16) % 2 === 0 ? ['#6a1610', '#d0321e', '#f8664a'] : ['#7a766e', '#dcd8d0', '#ffffff'], d = (y - Y) % 8;
      R(ctx, X + 2, y, W - 4, 1, '#2a1e24');
      R(ctx, X + 2 + Math.min(3, d < 4 ? d : 7 - d), y, 1, 1, L[1]);
      R(ctx, X, y, 2, 1, L[1]); R(ctx, X, y, 1, 1, L[2]); R(ctx, X + W - 2, y, 2, 1, L[1]); R(ctx, X + W - 1, y, 1, 1, L[0]);
      if (d === 0) { R(ctx, X, y, W, 1, L[1]); R(ctx, X + 1, y, W - 2, 1, L[2]); }
    }
  },
  // il palazzo in obra negra: la struttura di cemento (le colonne, le placche dei piani), il ladrillo messo a metà, i vani
  // vuoti col buio e le guadue che reggono la placca di sopra, la polisombra verde, il cartello SE VENDE
  obra(ctx, X, Y, W, H, o) {
    const C = COL.cemento, c = scuro(o.bagnata ? 0.88 : 1), hp = 30;
    mattoni(ctx, X, Y, W, H, 23);
    const colonne = []; for (let x = X; x < X + W - 20; x += 46) colonne.push(x); colonne.push(X + W - 8);
    for (let y = Y + 5, p = 0; y < Y + H; y += hp, p++) for (let i = 0; i < colonne.length - 1; i++) {
      const bx = colonne[i] + 8, bw = colonne[i + 1] - bx, bh = Math.min(hp - 5, Y + H - y), q = h2(i * 3 + 1, p + 5);
      if (q < 0.38) {                                                                  // il vano vuoto: il buio, le guadue dentro
        R(ctx, bx, y, bw, bh, '#1c1820'); R(ctx, bx, y, bw, 3, '#0e0c10');
        for (let g = bx + 4 + (p % 3) * 2; g < bx + bw - 3; g += 10) { R(ctx, g, y + 2, 2, bh - 2, '#a8a448'); R(ctx, g, y + 2, 1, bh - 2, '#d0cc70'); for (let k = y + 7; k < y + bh; k += 8) R(ctx, g, k, 2, 1, '#6a6828'); }
        if (p % 2) { R(ctx, bx + bw - 12, y + bh - 6, 8, 6, '#c8c4bc'); R(ctx, bx + bw - 12, y + bh - 6, 8, 1, '#e8e4dc'); }   // un bulto di cemento
      } else if (q < 0.7) {                                                            // il vano della finestra, nel ladrillo
        const fx = bx + Math.floor(bw / 2) - 8; R(ctx, fx - 1, y + 5, 18, 15, '#4a2014'); R(ctx, fx, y + 6, 16, 13, '#1c1820'); R(ctx, fx - 1, y + 19, 18, 2, c(C[2]));
        if (q > 0.55) for (let k = fx + 2; k < fx + 16; k += 4) R(ctx, k, y + 6, 1, 13, '#3a3e48');   // i ferri della finestra provvisoria
      } else if (q < 0.86) {                                                           // la polisombra verde, che sventola
        R(ctx, bx, y, bw, bh, '#1e6a3e'); for (let k = bx; k < bx + bw; k += 2) R(ctx, k, y, 1, bh, '#14502c');
        for (let k = y + 2; k < y + bh; k += 5) R(ctx, bx, k, bw, 1, '#2a8a52');
      }
    }
    for (let y = Y; y < Y + H; y += hp) { R(ctx, X, y, W, 5, c(C[2])); R(ctx, X, y, W, 1, c(C[3])); R(ctx, X, y + 4, W, 1, c(C[0])); }   // le placche
    for (const x of colonne) { R(ctx, x, Y, 8, H, c(C[2])); R(ctx, x, Y, 1, H, c(C[3])); R(ctx, x + 7, Y, 1, H, c(C[0])); for (let y = Y + 8; y < Y + H; y += 9) R(ctx, x + 2, y, 4, 1, c(C[1])); }
    R(ctx, X + 56, Y + 66, 42, 17, '#1b1426'); R(ctx, X + 57, Y + 67, 40, 15, '#f0c020');   // il cartello, avvitato a una placca
    scrivi(ctx, 'SE VENDE', X + 61, Y + 69, '#1b1426'); scrivi(ctx, '3 PISOS', X + 63, Y + 75, '#c8321e');
    R(ctx, X, Y, W, 2, c(C[1]));
  },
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
const PALI = { glorieta: [[6, 17], [29, 17], [52, 17], [87, 17]], callejon: [[3, 18], [36, 18], [58, 18]] };
const PIEDE_PALI = { glorieta: 2 };                                    // (px sotto la riga: i pali della glorieta stanno sul marciapiede di là, e i fili con loro)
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

/* ════════════ la roba dei tetti e del vicolo: piccole tele col contorno, da posare col piede sulla loro terra ════════════ */
const posa = (ctx, c, x, terra) => ctx.drawImage(c, Math.round(x - c.width / 2), Math.round(terra - c.height));
/* il tanque nero col coperchio (quelli sui tetti di là) */
function tanque(w = 14) {
  const h = w + 2, [c, x] = tela(w + 2, h + 1);
  R(x, 1, 5, w, h - 4, '#25272c'); R(x, 1, 5, 3, h - 4, '#4a4e56'); R(x, w - 2, 5, 3, h - 4, '#141518');
  for (let y = 9; y < h; y += 4) R(x, 1, y, w, 1, '#141518');
  R(x, 1, 5, w, 1, '#5a5e66'); R(x, 1 + (w >> 2), 2, w >> 1, 3, '#2a2c30'); R(x, 1 + (w >> 2), 2, w >> 1, 1, '#5a5e66');
  return contorna(c);
}
/* la parabola della tv sul suo palo */
function parabola() {
  const [c, x] = tela(15, 17);
  R(x, 2, 2, 7, 10, '#d8d8d0'); R(x, 3, 1, 5, 12, '#d8d8d0'); R(x, 4, 3, 3, 8, '#b4b4ac'); R(x, 2, 2, 1, 10, '#f4f4ec');
  R(x, 8, 7, 4, 1, '#6a6a6a'); R(x, 11, 6, 3, 3, '#3a3a40');
  R(x, 6, 12, 1, 4, '#6a6a6a'); R(x, 3, 16, 7, 1, '#5a5a5a');
  return contorna(c);
}
/* la matera: la pianta in un vaso di terracotta o in un tarro di pintura, coi fiori */
function matera(seme = 1) {
  const [c, x] = tela(13, 15), tarro = h2(seme, 3) < 0.4;
  if (tarro) { R(x, 3, 8, 7, 7, '#e8e4dc'); R(x, 3, 8, 7, 1, '#ffffff'); R(x, 4, 10, 5, 2, ['#2f6ad0', '#e8473c', '#3aa85a'][seme % 3]); }
  else { R(x, 3, 9, 7, 6, '#b0582d'); R(x, 2, 8, 9, 2, '#d07a48'); }
  const verdi = ['#2e7a2a', '#4a9a3a', '#6aba4a'];
  for (let k = 0; k < 10; k++) R(x, 1 + Math.floor(h2(k, seme) * 9), 1 + Math.floor(h2(seme, k) * 7), 2, 3, verdi[k % 3]);
  if (h2(seme, 9) < 0.7) for (let k = 0; k < 3; k++) R(x, 2 + Math.floor(h2(k + 5, seme) * 8), 1 + Math.floor(h2(seme, k + 5) * 4), 2, 2, ['#e84a8a', '#f0c020', '#ffffff', '#e8473c'][(seme + k) % 4]);
  return contorna(c);
}
/* il lavadero di cemento (la pila per lavare la ropa, con le righe per strofinare e la llave) */
function lavadero() {
  const [c, x] = tela(24, 15), C = COL.cemento;
  R(x, 1, 3, 22, 6, C[2]); R(x, 1, 3, 22, 1, C[4]); R(x, 14, 4, 8, 4, C[1]);
  for (let k = 3; k < 13; k += 2) R(x, k, 5, 1, 3, C[1]);
  R(x, 2, 9, 3, 6, C[1]); R(x, 19, 9, 3, 6, C[1]); R(x, 17, 1, 1, 3, '#8a909c'); R(x, 16, 1, 3, 1, '#8a909c'); R(x, 4, 1, 6, 2, '#2f6ad0');   // le gambe, la llave, il jabón azul
  return contorna(c);
}
/* la pipeta del gas */
function pipeta() {
  const [c, x] = tela(10, 18);
  R(x, 1, 4, 8, 14, '#c8ccd0'); R(x, 1, 4, 2, 14, '#eef0f4'); R(x, 7, 4, 2, 14, '#8a9098'); R(x, 1, 9, 8, 2, '#e8473c'); R(x, 3, 1, 4, 3, '#4a4e58'); R(x, 4, 0, 2, 1, '#2a2e38');
  return contorna(c);
}
/* la silla di plastica, di lato */
function silla(col = '#f4f0ea') {
  const [c, x] = tela(12, 16), s = tono(col, 0.72);
  R(x, 8, 1, 2, 9, col); R(x, 1, 8, 9, 2, col); R(x, 1, 10, 1, 6, s); R(x, 8, 10, 1, 6, s); R(x, 2, 10, 1, 6, col); R(x, 9, 10, 1, 6, col);
  return contorna(c);
}
/* la lavagnetta a cavalletto, col gesso */
function lavagna(t) {
  const w = t.length * 4 + 6, [c, x] = tela(w + 2, 20);
  R(x, 1, 1, w, 11, '#8a5a3a'); R(x, 2, 2, w - 2, 9, '#24302a'); scrivi(x, t, 4, 4, '#f4f0ea');
  R(x, 3, 12, 1, 8, '#6a4428'); R(x, w - 2, 12, 1, 8, '#6a4428');
  return contorna(c);
}
/* la mezcladora del cemento, sul carrello con la ruota */
function mezcladora() {
  const [c, x] = tela(26, 22);
  R(x, 5, 4, 14, 11, '#f08a24'); R(x, 6, 3, 12, 13, '#f08a24'); R(x, 6, 4, 4, 9, '#f8a84a'); R(x, 15, 4, 3, 11, '#c86a14'); R(x, 5, 9, 14, 1, '#a8520a');
  R(x, 2, 2, 6, 4, '#2a2420'); R(x, 1, 1, 8, 1, '#c86a14');
  R(x, 8, 16, 2, 6, '#5a606c'); R(x, 15, 16, 2, 6, '#5a606c'); R(x, 4, 18, 16, 2, '#5a606c'); R(x, 18, 15, 6, 6, '#1b1b1e'); R(x, 20, 17, 2, 2, '#8a909c');
  return contorna(c);
}
/* la carretilla, coi ladrillos dentro */
function carretilla() {
  const [c, x] = tela(26, 13);
  R(x, 4, 2, 16, 6, '#2a8a4a'); R(x, 4, 2, 16, 1, '#4ab06a'); R(x, 5, 1, 4, 2, '#b0583a'); R(x, 10, 0, 4, 3, '#c26a48');
  R(x, 19, 4, 6, 1, '#8a909c'); R(x, 2, 7, 6, 6, '#1b1b1e'); R(x, 4, 9, 2, 2, '#8a909c'); R(x, 16, 8, 1, 5, '#5a606c');
  return contorna(c);
}
/* una pila di ladrillos, e accanto il mucchio della arena */
function ladrillos() {
  const [c, x] = tela(30, 13);
  for (let f = 0; f < 3; f++) for (let k = 0; k < 3 - (f >> 1); k++) { const bx = 2 + k * 7 + (f % 2) * 3, by = 9 - f * 4; R(x, bx, by, 6, 3, ['#b0583a', '#c26a48', '#9a4a2e'][(k + f) % 3]); R(x, bx, by, 6, 1, '#d4825a'); }
  for (let k = 0; k < 9; k++) R(x, 20 - k * 0.2, 12 - k, 9 - Math.abs(k - 1) * 0.6 + 1, 1, k % 2 ? '#c8a870' : '#b8985e');
  return contorna(c);
}
/* il cono dei lavori */
function cono() {
  const [c, x] = tela(9, 12);
  for (let y = 1; y < 10; y++) R(x, 4 - (y >> 2), y, 1 + (y >> 2) * 2, 1, y > 3 && y < 6 ? '#f4f0ea' : '#f06a14');
  R(x, 1, 10, 7, 2, '#c84a0a');
  return contorna(c);
}
/* il cavalletto PELIGRO della zanja */
function cavalletto() {
  const [c, x] = tela(40, 17);
  R(x, 1, 1, 38, 9, '#1b1426'); for (let k = 2; k < 38; k += 4) R(x, k, 2, 2, 7, '#f0c020'); R(x, 5, 2, 30, 7, '#f4f0ea'); scrivi(x, 'PELIGRO', 7, 3, '#c8321e');
  R(x, 6, 10, 2, 7, '#c8c4bc'); R(x, 32, 10, 2, 7, '#c8c4bc');
  return contorna(c);
}
/* le canastas di plastica della cerveza, impilate (i musicanti ci si siedono) */
function canastas(n = 2) {
  const [c, x] = tela(16, n * 6 + 1);
  for (let k = 0; k < n; k++) { const y = 1 + k * 6, col = k % 2 ? '#f0c020' : '#d8281e'; R(x, 1, y, 14, 6, col); R(x, 1, y, 14, 1, tono(col, 1.25)); for (let b = 3; b < 14; b += 3) R(x, b, y + 2, 2, 3, tono(col, 0.6)); }
  return contorna(c);
}
/* una canna di guadua (i pali del tetto di zinc): verde e gialla, coi nodi */
function guadua(ctx, x, y0, y1) {
  R(ctx, x - 1, y0, 5, y1 - y0, CONTORNO); R(ctx, x, y0, 3, y1 - y0, '#b8b04a'); R(ctx, x, y0, 1, y1 - y0, '#e0d878'); R(ctx, x + 2, y0, 1, y1 - y0, '#7a7430');
  for (let y = y0 + 6; y < y1 - 2; y += 9) { R(ctx, x - 1, y, 5, 1, '#5a5420'); R(ctx, x, y + 1, 3, 1, '#d0c868'); }
}
/* un muro del pianterreno che regge i piani di sopra (sotto si passa: è dietro): l'intonaco in ombra, lo zoccolo, il contorno */
function pilastro(ctx, x, y0, y1, col, mattone = false) {
  const h = y1 - y0;
  R(ctx, x - 1, y0, 10, h, CONTORNO);
  if (mattone) { mattoni(ctx, x, y0, 8, h, x); R(ctx, x, y0, 8, h, 'rgba(20,10,30,0.25)'); }
  else { R(ctx, x, y0, 8, h, tono(col, 0.78)); R(ctx, x, y0, 2, h, tono(col, 0.92)); R(ctx, x + 6, y0, 2, h, tono(col, 0.6)); }
  R(ctx, x, y1 - 8, 8, 8, '#4a4652'); R(ctx, x, y1 - 8, 8, 1, '#6a6672');                 // lo zoccolo di cemento
  R(ctx, x, y0, 8, 3, 'rgba(10,8,20,0.45)');                                              // l'ombra della soletta
}
/* una fila di pezzi di traliccio bianchi e rossi, storta: il piede della torre che si apre sul tetto (da (xa, ya) a (xb, yb)) */
function piedeTorre(ctx, xa, ya, xb, yb) {
  for (let y = ya; y < yb; y++) {
    const u = (y - ya) / (yb - ya), x = Math.round(xa + (xb - xa) * u), d = (y - ya) % 8;
    const L = Math.floor((y - ya + 80) / 16) % 2 === 0 ? ['#6a1610', '#d0321e', '#f8664a'] : ['#7a766e', '#dcd8d0', '#ffffff'];
    R(ctx, x - 1, y, 10, 1, CONTORNO); R(ctx, x + 2, y, 4, 1, '#2a1e24');
    R(ctx, x, y, 2, 1, L[1]); R(ctx, x, y, 1, 1, L[2]); R(ctx, x + 6, y, 2, 1, L[1]); R(ctx, x + 7, y, 1, 1, L[0]);
    R(ctx, x + 2 + Math.min(3, d < 4 ? d : 7 - d), y, 1, 1, L[1]);
    if (d === 0) R(ctx, x, y, 8, 1, L[1]);
  }
  R(ctx, xb - 3, yb, 14, 4, COL.cemento[2]); R(ctx, xb - 3, yb, 14, 1, COL.cemento[4]); R(ctx, xb - 4, yb, 1, 4, CONTORNO); R(ctx, xb + 11, yb, 1, 4, CONTORNO); R(ctx, xb - 4, yb - 1, 16, 1, CONTORNO);   // il dado di cemento
}
/* la buganvilla che sale su un palo della pergola e ne ricade sotto: le foglie, i fiori fucsia */
function buganvilla(ctx, xp, ytop, terra, x1) {
  for (let y = ytop; y < terra; y += 2) { const k = h2(y, 3); R(ctx, xp - 2 + Math.round(Math.sin(y * 0.3) * 2), y, 3, 3, k < 0.5 ? '#2e6a2a' : '#4a8a3a'); if (k < 0.3) R(ctx, xp + 1 + Math.round(Math.sin(y * 0.3) * 2), y, 2, 2, '#e8308a'); }
  for (let x = xp; x < x1; x += 2) {
    const l = 3 + Math.floor(h2(x, 5) * 9 * (1 - (x - xp) / (x1 - xp)));
    for (let y = ytop; y < ytop + l; y += 2) R(ctx, x, y, 2, 2, h2(x, y) < 0.3 ? (h2(y, x) < 0.5 ? '#e8308a' : '#f870b8') : h2(x + 1, y) < 0.5 ? '#2e6a2a' : '#4a8a3a');
  }
}
/* i tetti del barrio intorno: case basse una accanto all'altra (dove stanno, per i fili e le antenne) */
function barrioCase(x0, x1, base, seme, hmax = 44) {
  const out = [];
  for (let x = x0, n = 0; x < x1; n++) {
    const w = 34 + Math.floor(h2(n, seme) * 42), h = 10 + Math.floor(h2(seme, n) * hmax);
    out.push({ x, w, top: base - h, n, mattone: h2(n, seme + 1) < 0.5 });
    x += w + (h2(n, seme + 9) < 0.25 ? 6 : 0);
  }
  return out;
}
/* e dipinte: il mattone o l'intonaco, il parapetto, le finestre (qualcuna accesa: piove), sul tetto il tanque, la parabola,
   le materas. Giù fino in fondo (nel buco dove si scende non restano appese). Le antenne e la ropa stesa: nei fili */
function barrio(ctx, x0, x1, base, fondo, seme, hmax = 44) {
  const INT = ['#e8b0a0', '#c8d8a0', '#a8c8e0', '#f0d890', '#e0a8c8', '#f4f0e0', '#f0a868'];
  for (const k of barrioCase(x0, x1, base, seme, hmax)) {
    const { x, w, top, n } = k, col = INT[Math.floor(h2(n, seme + 2) * INT.length)];
    if (k.mattone) mattoni(ctx, x, top, w, fondo - top, n + seme); else R(ctx, x, top, w, fondo - top, col);
    R(ctx, x, top, w, 3, COL.cemento[3]); R(ctx, x, top, w, 1, COL.cemento[4]); R(ctx, x, top + 3, w, 1, '#4a3a3a'); R(ctx, x + w - 2, top, 2, fondo - top, 'rgba(20,10,20,0.25)');
    for (let y = top + 8; y < fondo - 6; y += 24) for (let fx = x + 5; fx < x + w - 10; fx += 14) {
      R(ctx, fx - 1, y - 1, 10, 11, k.mattone ? '#d8d0c4' : tono(col, 0.75)); R(ctx, fx, y, 8, 9, '#3a4a5a'); R(ctx, fx, y, 8, 3, '#5a7088');
      if (h2(fx, y) < 0.3) R(ctx, fx + 1, y + 3, 6, 5, '#ffd870');
      for (let b = fx + 1; b < fx + 8; b += 2) R(ctx, b, y, 1, 9, '#2a2a34');
    }
    if (h2(n, seme + 3) < 0.65) posa(ctx, tanque(10 + Math.floor(h2(n, 4) * 6)), x + 8 + Math.floor(h2(n, 5) * (w - 22)), top);
    if (h2(n, seme + 4) < 0.35) posa(ctx, parabola(), x + w - 10, top);
    if (h2(n, seme + 6) < 0.5) for (let j = 0; j < 2; j++) posa(ctx, matera(n * 3 + j), x + 6 + j * 9 + Math.floor(h2(n, 8) * (w - 30)), top);
  }
}
/* la obra di sotto, dietro la plancha coi ferri: il muro di bloque tirato su a metà (scalettato in cima, coi vani), le guadue
   appoggiate, la mezcladora, i ladrillos e la arena, la carretilla */
function obraSotto(ctx, x0, x1, top, terra, seme) {
  for (let y = top, f = 0; y < terra; y += 5, f++) {
    for (let bx = x0 - (f % 2) * 4; bx < x1; bx += 8) {
      const cima = top + Math.floor(h2(Math.floor((bx + 4) / 16), seme) * 3) * 5;
      if (y < cima) continue;
      const a = Math.max(x0, bx), b = Math.min(x1, bx + 8); if (b <= a) continue;
      R(ctx, a, y, b - a, 5, '#6a6862'); R(ctx, a, y, Math.min(b, bx + 7) - a, 4, h2(bx, y) < 0.3 ? '#8a8880' : '#a2a096'); R(ctx, a, y, Math.min(b, bx + 7) - a, 1, '#b8b6ac');
    }
  }
  const w = x1 - x0;
  if (w > 60) {                                                                    // il vano della finestra, con l'architrave
    R(ctx, x0 + 22, top + 22, 20, 18, '#24202a'); R(ctx, x0 + 20, top + 20, 24, 3, COL.cemento[2]);
    for (let g = 0; g < 2; g++) { const gx = x0 + 54 + g * 6; for (let y = top + 26 + g * 4; y < terra; y++) { const xx = gx + Math.round((terra - y) * 0.3); R(ctx, xx - 1, y, 5, 1, CONTORNO); R(ctx, xx, y, 3, 1, (y + g * 3) % 9 ? '#c0b850' : '#6a6428'); R(ctx, xx, y, 1, 1, '#e0d878'); } }   // le guadue appoggiate al muro
    posa(ctx, mezcladora(), x0 + 17, terra); posa(ctx, carretilla(), x0 + 66, terra); posa(ctx, ladrillos(), x0 + 82, terra);
  } else posa(ctx, ladrillos(), x0 + w / 2, terra);
}

/* ════════════ la glorieta: i pezzi suoi ════════════ */
/* la valle nella nebbia: due file di colline, i barrios che ci salgono (mattoni, le finestre accese) */
function colline(ctx, x0, x1, terra, seme = 1) {
  for (const [k, col, alto, fq] of [[0, '#5a6a82', 96, 0.009], [1, '#4c5c72', 70, 0.015]]) {
    for (let x = x0; x < x1; x++) {
      const h = Math.round(alto + Math.sin(x * fq + k * 2 + seme) * 16 + Math.sin(x * fq * 2.7 + seme) * 7);
      R(ctx, x, terra - h, 1, h, col);
      if (h2(x, k + seme) < 0.16) R(ctx, x, terra - h + 3 + Math.floor(h2(seme, x) * (h - 10)), 2, 2, h2(x, 7) < 0.3 ? '#e8c070' : tono('#8a5a4a', k ? 0.85 : 0.75));   // le casette, qualche luce
    }
  }
}
/* la parroquia lontana: la facciata color crema, il frontone, il campanile con la croce */
function iglesia(ctx, x, terra) {
  const c = '#c8c0b0', s = '#a8a090';
  R(ctx, x, terra - 54, 48, 54, c); R(ctx, x, terra - 54, 48, 2, '#d8d0c0'); R(ctx, x + 46, terra - 54, 2, 54, s);
  for (let k = 0; k < 12; k++) R(ctx, x + 12 + k, terra - 54 - k, 24 - 2 * k, 1, c);                                  // il frontone
  R(ctx, x + 19, terra - 30, 10, 30, '#6a4a3a'); R(ctx, x + 19, terra - 34, 10, 4, '#7a5a4a');                       // il portone
  R(ctx, x + 21, terra - 50, 6, 8, '#7a8aa8'); R(ctx, x + 23, terra - 50, 2, 8, '#a8b8d0');                          // il rosone
  R(ctx, x + 50, terra - 96, 18, 96, c); R(ctx, x + 66, terra - 96, 2, 96, s);                                      // il campanile
  R(ctx, x + 54, terra - 86, 10, 14, '#3a3a48'); R(ctx, x + 57, terra - 82, 4, 6, '#a88a3a');                       // la campana
  for (let k = 0; k < 8; k++) R(ctx, x + 51 + k, terra - 96 - k * 2, 16 - 2 * k, 2, '#8a6a5a');                     // il tetto a punta
  R(ctx, x + 58, terra - 120, 2, 10, '#5a5a62'); R(ctx, x + 55, terra - 117, 8, 2, '#5a5a62');                      // la croce
}
/* il negozio al piano terra: la serranda su, dentro la luce calda e la merce, il tendone a righe, l'insegna */
function bottega(ctx, x, terra, w, insegna, col, tipo) {
  const y = terra - 30;
  R(ctx, x - 1, y - 1, w + 2, 33, '#1b1426');
  if (tipo === 'chiusa') {                                                                                            // la saracinesca giù
    R(ctx, x, y, w, 31, '#5a5e66'); for (let k = y + 7; k < y + 31; k += 2) R(ctx, x, k, w, 1, '#4a4e56');
    R(ctx, x, y, w, 6, col); scrivi(ctx, insegna, x + Math.round(w / 2 - (insegna.length * 4 - 1) / 2), y + 1, '#c8c0b0'); return;
  }
  R(ctx, x, y + 9, w, 21, '#d8b07a'); R(ctx, x, y + 9, w, 3, '#e8c48a'); R(ctx, x, y + 26, w, 4, '#a88a58');          // dentro: la luce
  if (tipo === 'pan') for (let k = x + 3; k < x + w - 4; k += 5) { R(ctx, k, y + 16, 4, 2, '#c88a3a'); R(ctx, k + 1, y + 21, 3, 2, '#e8b060'); }
  else if (tipo === 'droga') { for (let s = y + 14; s < y + 26; s += 4) for (let k = x + 3; k < x + w - 3; k += 3) R(ctx, k, s, 2, 3, ['#f4f0ea', '#3a8ad0', '#e85a5a', '#5ab85a'][(k + s) % 4]); R(ctx, x + w - 9, y + 12, 6, 2, '#3aff7a'); R(ctx, x + w - 7, y + 10, 2, 6, '#3aff7a'); }
  else if (tipo === 'billar') { R(ctx, x + 4, y + 20, w - 8, 4, '#1a7a3a'); R(ctx, x + 4, y + 24, 2, 6, '#4a2a1a'); R(ctx, x + w - 6, y + 24, 2, 6, '#4a2a1a'); R(ctx, x + w / 2 - 3, y + 11, 6, 2, '#ffe890'); R(ctx, x + w / 2, y + 9, 1, 2, '#3a3a40'); }
  else if (tipo === 'carne') for (let k = x + 4; k < x + w - 4; k += 6) { R(ctx, k, y + 12, 1, 4, '#8a8a90'); R(ctx, k - 1, y + 16, 3, 6, '#c84a4a'); }
  else for (let s = y + 13; s < y + 27; s += 5) for (let k = x + 3; k < x + w - 4; k += 4) R(ctx, k, s, 3, 3, ['#e85a7a', '#3aa8d8', '#e8c050', '#5ab85a', '#a86ad0'][(k * 3 + s) % 5]);
  R(ctx, x, y + 6, w, 3, '#3a3e48'); for (let k = x; k < x + w; k += 2) R(ctx, k, y + 6, 1, 3, '#5a5e68');           // la serranda arrotolata
  for (let k = 0; k < w; k++) R(ctx, x + k, y + 9, 1, 2 + (k % 4 === 0 ? 1 : 0), Math.floor(k / 4) % 2 ? tono(col, 1.4) : '#d8d0c0');   // il tendone
  R(ctx, x, y, w, 6, col); R(ctx, x, y, w, 1, tono(col, 1.3));
  scrivi(ctx, insegna, x + Math.round(w / 2 - (insegna.length * 4 - 1) / 2), y + 1, '#f0e0c0');
}
/* uno che passa con l'ombrello (scuro), sul marciapiede di là: i piedi a terra */
function paraguas(ctx, x, terra, col, seme) {
  const pelle = ['#c98a68', '#8a5a3a', '#e0b090'][seme % 3], panni = ['#3a3e5a', '#5a3a2a', '#2a4a3a', '#6a2a3a'][seme % 4];
  R(ctx, x + 1, terra - 6, 2, 6, '#24242a'); R(ctx, x + 4, terra - 6, 2, 6, '#24242a');                            // le gambe
  R(ctx, x, terra - 14, 7, 8, panni); R(ctx, x + 2, terra - 17, 3, 3, pelle);                                       // il corpo, la testa
  R(ctx, x + 6, terra - 22, 1, 10, '#2a2a30');                                                                       // il manico
  for (let k = 0; k < 5; k++) R(ctx, x - 1 + k, terra - 23 - k + (k > 2 ? (k - 2) * 2 : 0), 16 - 2 * k + (k > 2 ? 0 : 0), 1, col);
  R(ctx, x - 2, terra - 22, 18, 2, col); R(ctx, x - 2, terra - 21, 18, 1, tono(col, 0.7)); R(ctx, x + 5, terra - 27, 3, 2, col);   // la cupola
  R(ctx, x + 1, terra - 25, 4, 1, tono(col, 1.6));
}
/* il venditore di chance col suo tavolino e l'ombrello verde */
function chance(ctx, x, terra) {
  R(ctx, x, terra - 9, 14, 2, '#8a5a3a'); R(ctx, x + 1, terra - 7, 1, 7, '#5a3a24'); R(ctx, x + 12, terra - 7, 1, 7, '#5a3a24');
  for (let k = 0; k < 3; k++) R(ctx, x + 2 + k * 4, terra - 11, 3, 2, ['#e8c050', '#f4f0ea', '#3aa8d8'][k]);
  paraguas(ctx, x + 16, terra, '#2a6a4a', 2);
}
/* un lampione acceso, col suo alone nella pioggia */
function lampioneAcceso(ctx, x, terra, h = 70) {
  R(ctx, x, terra - h, 2, h, A[1]); R(ctx, x, terra - h, 1, h, A[3]); R(ctx, x, terra - h, 12, 2, A[1]);
  R(ctx, x + 7, terra - h + 2, 7, 2, '#fff0b0'); R(ctx, x - 2, terra - 2, 6, 2, A[0]);
  ctx.fillStyle = 'rgba(255,230,160,0.13)'; ctx.beginPath(); ctx.moveTo(x + 7, terra - h + 4); ctx.lineTo(x + 14, terra - h + 4); ctx.lineTo(x + 22, terra - h + 26); ctx.lineTo(x - 1, terra - h + 26); ctx.fill();
}
/* il cartello del cargue y descargue (blu, il camioncino bianco), sul suo palo */
function cartelloCargue(ctx, x, terra) {
  R(ctx, x, terra - 44, 2, 44, A[1]); R(ctx, x, terra - 44, 1, 44, A[2]);
  R(ctx, x - 13, terra - 58, 28, 15, '#1b1426'); R(ctx, x - 12, terra - 57, 26, 13, '#2a5aa8');
  R(ctx, x - 8, terra - 54, 11, 6, '#e8e8e0'); R(ctx, x + 3, terra - 52, 5, 4, '#e8e8e0'); R(ctx, x - 6, terra - 48, 2, 2, '#1b1426'); R(ctx, x + 4, terra - 48, 2, 2, '#1b1426');
  R(ctx, x - 13, terra - 42, 28, 7, '#e8e8e0'); scrivi(ctx, 'CARGUE', x - 11, terra - 41, '#2a5aa8');
}
/* il FIN DE RUTA della buseta, alto sul palo (sopra il tetto della buseta che ci si ferma davanti) */
function finRuta(ctx, x, terra) {
  R(ctx, x, terra - 54, 1, 54, A[1]);
  R(ctx, x - 14, terra - 62, 30, 15, '#1b1426'); R(ctx, x - 13, terra - 61, 28, 13, '#b83a30');
  scrivi(ctx, 'FIN DE', x - 11, terra - 60, '#f0e0d0'); scrivi(ctx, 'RUTA', x - 7, terra - 54, '#f0e0d0');
}
/* la pensilina del paradero Santa María, sul marciapiede di qua: i pali, il tetto verde col nome (una piattaforma: x0..x1,
   la riga 12 della stanza, 48 px sopra il marciapiede), il pannello della
   pubblicità (Qué más pues, l'arepa) in fondo a sinistra, dove la buseta non arriva; la panchina dove ci si siede, la caneca */
function pensilina(ctx, x0, x1, terra) {
  const w = x1 - x0, cima = terra - 40;
  for (const px of [x0 + 3, x1 - 6]) { R(ctx, px - 1, cima, 4, 40, '#1b1426'); R(ctx, px, cima, 2, 40, A[1]); R(ctx, px, cima, 1, 40, A[3]); }
  R(ctx, x0, cima - 9, w + 1, 10, '#1b1426'); R(ctx, x0 + 1, cima - 8, w - 1, 8, '#2a8a4a'); R(ctx, x0 + 1, cima - 8, w - 1, 1, '#5ab878');   // il tetto (ci si sta sopra: la riga 12)
  for (let x = x0 + 2; x < x1 - 3; x += 3) R(ctx, x, cima + 1, 1, 1 + ((x >> 1) % 2), '#9ad0e8');                    // le gocce che cadono dal bordo
  scrivi(ctx, 'PARADERO SANTA MARIA', x0 + Math.round(w / 2 - 39.5), cima - 6, '#f4f0ea');
  // il pannello: la pubblicità dell'arepa
  const px = x0 + 7; R(ctx, px - 1, terra - 35, 24, 30, '#1b1426'); R(ctx, px, terra - 34, 22, 27, '#c8327a'); R(ctx, px, terra - 34, 22, 1, '#e85a9a');
  scrivi(ctx, 'QUE', px + 5, terra - 32, '#ffffff'); scrivi(ctx, 'MAS', px + 5, terra - 26, '#ffffff'); scrivi(ctx, 'PUES', px + 3, terra - 20, '#ffd040');
  R(ctx, px + 6, terra - 13, 10, 4, '#e8c878'); R(ctx, px + 7, terra - 14, 8, 1, '#f8e4b0'); R(ctx, px + 9, terra - 12, 4, 1, '#c8a050');   // l'arepa
  R(ctx, px + 2, terra - 7, 1, 7, A[1]); R(ctx, px + 19, terra - 7, 1, 7, A[1]);                                     // i piedi del pannello
  // la panchina (le gambe reggono anche lo schienale)
  R(ctx, x0 + 31, terra - 13, 25, 4, '#1b1426'); R(ctx, x0 + 31, terra - 8, 25, 4, '#1b1426');
  R(ctx, x0 + 33, terra - 12, 1, 12, A[1]); R(ctx, x0 + 52, terra - 12, 1, 12, A[1]);
  R(ctx, x0 + 32, terra - 7, 23, 2, '#6b4423'); R(ctx, x0 + 32, terra - 7, 23, 1, '#8a5a3a'); R(ctx, x0 + 32, terra - 12, 23, 2, '#6b4423'); R(ctx, x0 + 32, terra - 12, 23, 1, '#8a5a3a');
  const cx = x1 - 16; R(ctx, cx - 1, terra - 9, 10, 9, '#1b1426'); R(ctx, cx, terra - 8, 8, 8, '#2a6a3a'); R(ctx, cx + 1, terra - 8, 6, 1, '#4a9a5a'); R(ctx, cx + 2, terra - 5, 4, 1, '#f4f0ea');   // la caneca verde
}
/* la bahía dei taxi: il palo col cartello */
function bahiaTaxi(ctx, x, terra) {
  R(ctx, x - 1, terra - 30, 4, 30, '#1b1426'); R(ctx, x, terra - 30, 2, 30, A[1]); R(ctx, x, terra - 30, 1, 30, A[3]);
  R(ctx, x - 9, terra - 40, 20, 11, '#1b1426'); R(ctx, x - 8, terra - 39, 18, 9, '#2a5aa8'); scrivi(ctx, 'TAXI', x - 7, terra - 37, '#f4f0ea');
}
/* l'angolo del callejón: la targa della calle sul suo palo, i vasi in fondo (dove il taxi che si ferma non arriva) */
function angolo(ctx, x, terra) {
  R(ctx, x + 9, terra - 36, 4, 36, '#1b1426'); R(ctx, x + 10, terra - 36, 2, 36, A[1]); R(ctx, x + 10, terra - 36, 1, 36, A[3]);
  R(ctx, x + 2, terra - 44, 40, 9, '#1b1426'); R(ctx, x + 3, terra - 43, 38, 7, '#2a5aa8'); scrivi(ctx, 'CALLE 36', x + 6, terra - 42, '#f4f0ea');
  for (let k = 0; k < 2; k++) { const vx = x + 49 + k * 8; R(ctx, vx - 1, terra - 7, 8, 7, '#1b1426'); R(ctx, vx, terra - 6, 6, 6, '#a0522d'); R(ctx, vx - 1, terra - 13, 8, 7, k % 2 ? '#3a8a2a' : '#4a9a3a'); R(ctx, vx + 2, terra - 14, 2, 2, ['#e84a8a', '#f0c020'][k]); }
}
/* la Virgen della glorieta: la grotta di pietra, lei col manto celeste, i fiori, le candele */
function virgen(ctx, x, terra) {
  R(ctx, x - 4, terra - 6, 52, 6, '#6a6a62'); R(ctx, x - 4, terra - 6, 52, 1, '#8a8a80');                              // il basamento
  for (let k = 0; k < 40; k++) { const u = k / 39, h = Math.round(Math.sin(u * Math.PI) * 14); R(ctx, x + 4 + k, terra - 40 - h, 1, 34 + h, h2(k, 3) < 0.5 ? '#7a7a70' : '#8a8a7e'); }   // la grotta
  for (let k = 0; k < 28; k++) { const u = k / 27, h = Math.round(Math.sin(u * Math.PI) * 10); R(ctx, x + 10 + k, terra - 34 - h, 1, 28 + h, '#2a3448'); }
  R(ctx, x + 20, terra - 36, 8, 4, '#f4f0ea'); R(ctx, x + 21, terra - 34, 6, 3, '#e0b090');                         // il velo, il viso
  R(ctx, x + 19, terra - 31, 10, 20, '#8ab8e0'); R(ctx, x + 21, terra - 31, 6, 20, '#f4f0ea'); R(ctx, x + 22, terra - 26, 4, 3, '#e0b090');   // il manto, le mani
  R(ctx, x + 21, terra - 39, 6, 2, '#e8c050');                                                                       // la corona
  for (let k = 0; k < 9; k++) { const fx = x + 6 + k * 4; R(ctx, fx, terra - 10, 1, 4, '#3a8a2a'); R(ctx, fx - 1, terra - 12, 3, 2, ['#e84a8a', '#f0c030', '#ffffff', '#e8473c'][k % 4]); }
  for (const cx of [x + 14, x + 33]) { R(ctx, cx, terra - 11, 2, 5, '#f4f0ea'); R(ctx, cx, terra - 13, 2, 2, '#ffc040'); }   // le candele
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

  /* i tetti sopra la palestra, sotto l'aguacero: dietro, il barrio di tetti piatti che sale verso la montagna (i tanques neri,
     le parabole, le materas; le antenne e la ropa le fanno i fili); il pozzo del lucernario con la luce verde della
     palestra; la obra di sotto (il bloque a metà, le guadue, la mezcladora); le crocette tra le gambe della torre; il buco
     stretto e bagnato tra la casa rosada e il palazzo, da dove si scende. La roba davanti la dipinge graffiti */
  techos(ctx, r) {
    const X = (k) => r.x0 + k * T, Y = (k) => r.y0 + k * T, W = r.x1 - r.x0;
    barrio(ctx, r.x0 - 24, r.x1, Y(13), r.y1, 41, 30);                                 // i tetti più lontani, verso la montagna
    ctx.save(); ctx.globalCompositeOperation = 'source-atop'; R(ctx, r.x0, r.y0, W, r.y1 - r.y0, 'rgba(140,154,178,0.42)'); ctx.restore();
    barrio(ctx, r.x0 - 8, r.x1, Y(18), r.y1, 7);                                       // e quelli qui accanto
    // il lucernario della palestra: il pozzo, la luce verde che sale
    R(ctx, X(20), Y(19), 40, r.y1 - Y(19), '#141c18'); R(ctx, X(20), Y(20), 40, r.y1 - Y(20), 'rgba(124,255,58,0.16)'); R(ctx, X(20), Y(22), 40, 8, 'rgba(124,255,58,0.22)');
    // la obra di sotto
    obraSotto(ctx, X(50), X(62), Y(12), Y(21) + 5, 3);
    obraSotto(ctx, X(72), X(74), Y(14), Y(21) + 5, 4);
    // la torre: le crocette e i traversi tra le due gambe (dietro: ci si sale davanti)
    for (let y = Y(3); y < Y(13); y += 16) for (let k = 0; k < 24; k++) { R(ctx, X(65) + k, y + Math.round(k * 15 / 23), 1, 1, '#c8483a'); R(ctx, X(68) - 1 - k, y + Math.round(k * 15 / 23), 1, 1, '#d8d4cc'); }
    for (let y = Y(3); y <= Y(13); y += 16) { R(ctx, X(65), y, 24, 2, '#d8d4cc'); R(ctx, X(65), y + 1, 24, 1, '#8a8680'); }
    // il buco tra la casa rosada e il palazzo: il fondo scuro e bagnato, la bajante che versa (giù, la glorieta)
    R(ctx, X(80), Y(7), 16, r.y1 - Y(7), '#262a36'); R(ctx, X(80), Y(7), 3, r.y1 - Y(7), '#1a1e2a');
    for (let y = Y(7) + 3; y < r.y1; y += 6) R(ctx, X(80) + 5 + (y % 7), y, 1, 3, 'rgba(160,190,220,0.4)');
  },

  /* la Glorieta de Santa María sotto la pioggia: dietro la valle nella nebbia coi barrios accesi e il campanile della
     parroquia; le case colorate coi balconi fioriti, i negozi accesi (la panadería, la droguería, i billares, la
     miscelánea), i fili, i panni, la gente con l'ombrello; in mezzo alla glorieta la Virgen nella sua grotta coi fiori e le
     candele, accanto il FIN DE RUTA della buseta, il cartello del cargue dove scarica il camion. Le cose di là stanno tra
     un ostacolo e l'altro (il campanile sopra il paradero, non dietro la valla; i pali e i lampioni non dietro i portali).
     Il marciapiede di qua (la pensilina con la panchina, la bahía, l'angolo) lo disegna primoPianoGlorieta, davanti ai
     veicoli. All'altezza dei tetti (dove passano gli ostacoli) i colori restano bassi: niente bianchi forti né rosso e
     bianco (sono delle sombrillas) */
  glorieta(ctx, r) {
    const X = (k) => r.x0 + k * T, Y = (k) => r.y0 + k * T, terra = Y(17);
    colline(ctx, r.x0, r.x1, terra - 18, 4);
    iglesia(ctx, X(1), terra - 12);                                    // (il campanile sopra il paradero: lontano dalla valla)
    marciapiedeLontano(ctx, r.x0, r.x1, terra, Y(19), true);
    // le case di là, fitte, coi negozi accesi al piano terra
    // (dietro il cartello della glorieta una casa rossa, dietro la valla magenta una verdeacqua: i colori non si confondono)
    const fila = [['#e8a030', 64, 84, 2], ['#2a9a8a', 72, 100, 3], ['#c8505a', 64, 72, 4], ['#6a7ad8', 80, 96, 5], ['#e0c050', 56, 80, 6], ['#7ab848', 72, 92, 1],
      ['#2a9a8a', 64, 76, 2], ['#d86aa0', 56, 104, 3], ['#c8505a', 72, 84, 4], ['#e8a030', 64, 92, 5], ['#6a7ad8', 72, 80, 6]];
    const piedi = [];
    let x = r.x0 - 10; for (const [col, w, h, sd] of fila) { if (x > r.x1) break; const c = casa(w, h, col, sd); ctx.drawImage(c, x, terra - c.height + 2); piedi.push([x, w]); x += w + 2; }
    // (dietro la sombrilla e dietro il pasacalle le saracinesche abbassate: lì niente merce colorata)
    const negozi = [[0, 'PANADERIA', '#8a4a2a', 'pan'], [1, 'DROGUERIA', '#1f6a4a', 'droga'], [3, 'ARRIENDO', '#4a4e58', 'chiusa'], [5, 'MISCELANEA', '#5a3a8a', 'varie'],
      [7, 'BILLARES', '#2a3a6a', 'billar'], [8, 'CARNICERIA', '#8a2a2a', 'carne'], [9, 'TALLER', '#4a4e58', 'chiusa'], [10, 'PELUQUERIA', '#7a3a6a', 'varie']];
    for (const [k, t, col, tipo] of negozi) if (piedi[k]) bottega(ctx, piedi[k][0] + 4, terra, piedi[k][1] - 8, t, col, tipo);
    // la Virgen della glorieta, nella grotta di pietra coi fiori e le candele (in mezzo, di là dal separador)
    virgen(ctx, X(36), terra);
    // il guayacán amarillo e un mango (le chiome sopra i tetti, lontano dagli ostacoli)
    { const a = albero(56, 96, 41, '#f0c838'); ctx.drawImage(a, X(27) - 28, terra - a.height + 3); }
    { const a = albero(52, 90, 43); ctx.drawImage(a, X(80) - 26, terra - a.height + 3); }
    // la gente di là, con l'ombrello (scuro: le sombrillas rosse e bianche sono degli ostacoli), il venditore di chance
    for (const [px, col, sd] of [[X(7) + 4, '#1b2440', 1], [X(19), '#2a5a3a', 2], [X(45), '#3a2a4a', 3], [X(53) + 2, '#1b1b22', 4], [X(68), '#24406a', 5], [X(86), '#5a2a2a', 6]]) paraguas(ctx, px, terra + 3, col, sd);
    chance(ctx, X(10), terra + 3);
    // i lampioni accesi (non dietro gli ostacoli), il cartello del cargue y descargue dove il camion scarica, il FIN DE RUTA
    // della buseta (accanto alla Virgen, non davanti), i pali della luce coi loro fili
    for (const lx of [X(11) + 4, X(75)]) lampioneAcceso(ctx, lx, terra + 2, 70);
    cartelloCargue(ctx, X(66), terra + 2);
    finRuta(ctx, X(43) + 4, terra + 2);
    for (const [px, t] of PALI.glorieta) poste(ctx, X(px), Y(t) + PIEDE_PALI.glorieta);
    // (la pensilina del paradero, la bahía dei taxi e l'angolo stanno sul marciapiede di qua: davanti ai veicoli, li
    // disegna la corsa con primoPianoGlorieta)
    // le pozzanghere sul marciapiede di là, con la luce dei negozi che ci si specchia
    for (const [k, , col, tipo] of negozi) if (piedi[k] && tipo !== 'chiusa') for (let y = terra + 2; y < terra + 8; y += 2) R(ctx, piedi[k][0] + 10 + (y % 4), y, piedi[k][1] - 22, 1, `${tono(col, 1.8)}55`);
  },

  /* il vicolo: le case strette e colorate in fila (le insegne, le rejas, le piante), le grondaie; il zaguán sotto la
     casa azzurra (il muro di fondo in ombra, la lampadina, il Sagrado Corazón, la bici), il fondo stretto del camino, le
     moto parcheggiate sotto la casa di mattoni, la terra della zanja col tubo rotto, il garage dei musicanti (la lampadina,
     gli attrezzi, le canastas); i pali coi fili. I muri che reggono i piani, le cose davanti: graffiti */
  callejon(ctx, r) {
    const X = (k) => r.x0 + k * T, Y = (k) => r.y0 + k * T, terra = Y(18);
    const fila = [['#f0e060', 48, 100, 1], ['#e8505a', 56, 120, 2], ['#2ab0a0', 64, 96, 3], ['#b08ae8', 72, 140, 4], ['#f0b030', 64, 110, 5], ['#8ad050', 72, 100, 6], ['#f07ab0', 64, 120, 7], ['#7a8ae8', 64, 104, 0]];
    let x = r.x0 - 4; for (const [col, w, h, s] of fila) { if (x > r.x1) break; const c = casa(w, h, col, s); ctx.drawImage(c, x, terra - c.height + 2); x += w; }
    for (const gx of [X(3) + 2, X(36) + 4, X(58)]) { R(ctx, gx, Y(2), 3, terra - Y(2), '#6a6a72'); R(ctx, gx, Y(2), 1, terra - Y(2), '#9a9aa2'); R(ctx, gx - 2, terra - 3, 7, 3, '#6a6a72'); }   // le grondaie
    // il zaguán sotto la casa azzurra: il fondo in ombra, la lampadina, il Sagrado Corazón, i contatori, la bici
    { const x0 = X(12), x1 = X(20), y0 = Y(11);
      R(ctx, x0, y0, x1 - x0, terra - y0, '#3a3046'); R(ctx, x0, terra - 12, x1 - x0, 12, '#2c2438'); R(ctx, x0, terra - 12, x1 - x0, 1, '#4a4058');
      R(ctx, x0 + 32, y0, 1, 7, '#1b1b1e'); R(ctx, x0 + 31, y0 + 7, 3, 3, '#ffe890'); R(ctx, x0 + 22, y0 + 5, 22, 12, 'rgba(255,232,144,0.14)');
      R(ctx, x0 + 11, y0 + 14, 8, 10, '#c8a040'); R(ctx, x0 + 12, y0 + 15, 6, 8, '#a82a2a'); R(ctx, x0 + 14, y0 + 18, 2, 2, '#ffd0a0');
      R(ctx, x0 + 44, y0 + 12, 9, 7, '#9aa0a8'); R(ctx, x0 + 45, y0 + 13, 3, 3, '#e8eef0'); R(ctx, x0 + 49, y0 + 13, 3, 3, '#e8eef0');
      for (const wx of [x0 + 46, x0 + 57]) { R(ctx, wx - 4, terra - 9, 9, 1, '#1b1b22'); R(ctx, wx - 4, terra - 1, 9, 1, '#1b1b22'); R(ctx, wx - 4, terra - 9, 1, 9, '#1b1b22'); R(ctx, wx + 4, terra - 9, 1, 9, '#1b1b22'); }
      R(ctx, x0 + 46, terra - 11, 12, 1, '#2f6ad0'); R(ctx, x0 + 51, terra - 14, 1, 4, '#2f6ad0'); R(ctx, x0 + 56, terra - 14, 4, 1, '#1b1b22'); }
    // il camino tra le due case: il fondo stretto, in ombra
    R(ctx, X(20), Y(1), 24, terra - Y(1), 'rgba(16,12,28,0.4)');
    // sotto la casa di mattoni: il muro di fondo, le moto parcheggiate, il casco appeso
    { const x0 = X(23), x1 = X(35), y0 = Y(13);
      R(ctx, x0, y0, x1 - x0, terra - y0, '#4a4a54'); R(ctx, x0, y0 + 14, x1 - x0, 2, '#f0c020');
      for (const [mx, col] of [[x0 + 14, '#e8473c'], [x0 + 52, '#1b1b22']]) { const v = VEICOLI.moto(col, true); ctx.drawImage(v, mx, terra - v.height + 1); }
      R(ctx, x0 + 44, y0 + 6, 1, 4, '#1b1b22'); R(ctx, x0 + 42, y0 + 10, 5, 4, '#2f6ad0'); R(ctx, x0 + 42, y0 + 10, 5, 1, '#6aa0f0'); }
    // la zanja: la terra bagnata, il tubo rotto che perde, la pozza
    R(ctx, X(37), terra, 56, Y(20) - terra, '#3a2a22'); R(ctx, X(37), terra, 56, 2, '#2a1e18');
    R(ctx, X(37), terra + 5, 22, 4, '#8a9aa8'); R(ctx, X(37), terra + 5, 22, 1, '#b8c4d0'); R(ctx, X(41) + 2, terra + 5, 26, 4, '#8a9aa8'); R(ctx, X(41) + 2, terra + 5, 26, 1, '#b8c4d0');
    for (let k = 0; k < 5; k++) R(ctx, X(40) + 1 + (k % 3) * 2, terra + 4 - (k >> 1), 1, 2, 'rgba(170,210,240,0.8)');
    R(ctx, X(37), Y(20) - 3, 56, 3, '#4a5a6a'); R(ctx, X(38), Y(20) - 3, 20, 1, '#8aa0b8');
    // il garage della casa verde: il fondo, la lampadina, gli attrezzi appesi, il cartellone, la llanta
    { const x0 = X(44), x1 = X(56), y0 = Y(11);
      R(ctx, x0, y0, x1 - x0, terra - y0, '#3a2c26'); R(ctx, x0, terra - 10, x1 - x0, 10, '#2a201c');
      R(ctx, x0 + 46, y0, 1, 8, '#1b1b1e'); R(ctx, x0 + 45, y0 + 8, 3, 3, '#ffe890'); R(ctx, x0 + 34, y0 + 6, 26, 16, 'rgba(255,232,144,0.12)');
      R(ctx, x0 + 22, y0 + 10, 18, 12, '#6a5a44'); for (let k = 0; k < 5; k++) R(ctx, x0 + 24 + k * 3, y0 + 12 + (k % 2) * 2, 1, 7, '#b8bec8');   // il pannello degli attrezzi
      R(ctx, x0 + 62, y0 + 8, 14, 18, '#1b1426'); R(ctx, x0 + 63, y0 + 9, 12, 16, '#e8c050'); R(ctx, x0 + 64, y0 + 11, 10, 6, '#c8321e'); R(ctx, x0 + 64, y0 + 19, 10, 2, '#1b1426');   // il cartellone della fonda
      R(ctx, x0 + 78, terra - 14, 12, 14, '#1b1b1e'); R(ctx, x0 + 81, terra - 11, 6, 8, '#3a3a40'); }
    const a = albero(44, 60, 3, '#e88ab8'); ctx.drawImage(a, X(1) - 12, terra - a.height + 2);
    roba(ctx, r, [[56, 'vasi']], 18);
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

/* il marciapiede di qua della glorieta: la pensilina del paradero (la panchina dove ci si siede), il palo della bahía
   dei taxi, l'angolo del callejón coi vasi. Stanno davanti alla strada: la corsa (entita/corsa.js, C.primoPiano) li
   disegna dopo i veicoli, che passano dietro il cordolo (se no la buseta ferma al paradero copre la panchina) */
let primoGlorieta = null;
export function primoPianoGlorieta(ctx, v) {
  const x0 = 400 * T, y0 = 23 * T;
  if (!primoGlorieta) {
    const [c, x] = tela(90 * T, 23 * T), qua = 18 * T; x.translate(-x0, 0);
    pensilina(x, x0, x0 + 11 * T, qua); bahiaTaxi(x, x0 + 69 * T, qua); angolo(x, x0 + 82 * T, qua);
    { const X = x0 + 38 * T, W = 6 * T;                                  // l'erba e i fiori del separador (spuntano sopra il cordolo)
      for (let k = X + 3; k < X + W - 3; k += 3) { R(x, k, qua - 2, 1, 2, '#3a8a2a'); R(x, k + 1, qua - 1, 1, 1, '#7ac458'); }
      for (let k = X + 4; k < X + W - 3; k += 5) { R(x, k, qua - 4, 1, 3, '#3a8a2a'); R(x, k - 1, qua - 5, 3, 2, ['#f0c030', '#e84a8a', '#ffffff'][(k >> 2) % 3]); } }
    primoGlorieta = c;
  }
  if (v.x + 330 > x0 && v.x - 10 < x0 + primoGlorieta.width) ctx.drawImage(primoGlorieta, Math.round(x0 - v.x), Math.round(y0 - v.y));
}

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
  if (nome === 'techos') {
    // la roba sul tetto della palestra: il lavadero, la pipeta, le materas, il tubo del tanque, la silla, la parabola; il
    // telaio della claraboya aperta (il lucernario)
    posa(ctx, lavadero(), X(4) + 4, Y(19)); posa(ctx, pipeta(), X(8), Y(19)); posa(ctx, matera(1), X(10), Y(19)); posa(ctx, matera(2), X(11) + 4, Y(19));
    R(ctx, X(12) - 6, Y(19) - 3, 10, 3, CONTORNO); R(ctx, X(12) - 6, Y(19) - 2, 10, 1, '#e8e4dc'); R(ctx, X(12) + 3, Y(17), 3, Y(19) - Y(17), CONTORNO); R(ctx, X(12) + 4, Y(17), 1, Y(19) - Y(17), '#e8e4dc');
    posa(ctx, silla('#e8473c'), X(26) + 2, Y(19)); posa(ctx, parabola(), X(30) + 4, Y(15)); posa(ctx, matera(4), X(36), Y(19)); posa(ctx, matera(15), X(28) + 5, Y(15));
    R(ctx, X(32) + 1, Y(19) - 22, 4, 17, CONTORNO); R(ctx, X(32) + 2, Y(19) - 21, 2, 16, '#a86a3a'); R(ctx, X(32), Y(19) - 6, 6, 6, CONTORNO); R(ctx, X(32) + 1, Y(19) - 5, 4, 5, '#f0c020');   // la escoba appoggiata al cuarto
    for (const fx of [X(19) + 6, X(25) - 2]) { R(ctx, fx - 1, Y(19) - 5, 4, 5, CONTORNO); R(ctx, fx, Y(19) - 4, 2, 4, A[2]); }
    R(ctx, X(25) - 3, Y(19) - 13, 4, 9, CONTORNO); R(ctx, X(25) - 2, Y(19) - 12, 2, 8, 'rgba(200,232,244,0.7)');   // il vetro aperto della claraboya
    // i pali della pergola, fino al tetto, e la buganvilla che ci sale e ne ricade sotto
    for (const px of [X(18) + 1, X(26) + 5]) { R(ctx, px - 1, Y(10) + 6, 4, Y(19) - Y(10) - 6, CONTORNO); R(ctx, px, Y(10) + 6, 2, Y(19) - Y(10) - 6, A[2]); R(ctx, px, Y(10) + 6, 1, Y(19) - Y(10) - 6, A[3]); }
    buganvilla(ctx, X(18) + 2, Y(10) + 6, Y(19), X(24));
    // la terraza: i pali di guadua del tetto di zinc, le lucine, le materas, la lavagnetta; l'acqua che cade dallo zinc
    for (const gx of [X(39) + 1, X(49) + 4]) guadua(ctx, gx, Y(4), Y(9));
    for (let k = 0; k <= 78; k++) { const lx = X(39) + 3 + k, ly = Y(4) + 3 + Math.round(Math.sin(k / 78 * Math.PI) * 5); R(ctx, lx, ly, 1, 1, '#2a2a30'); if (k % 7 === 3) R(ctx, lx, ly + 1, 2, 2, ['#ffe060', '#ff6a5a', '#7aff9a', '#6ac8ff'][(k / 7 | 0) % 4]); }
    posa(ctx, matera(6), X(39) + 8, Y(9)); posa(ctx, matera(9), X(48) + 2, Y(9)); posa(ctx, lavagna('TANGO'), X(40) + 6, Y(9));
    for (let y = Y(4); y < Y(9); y += 3) R(ctx, X(39) - 2 + (y % 2), y, 1, 2, 'rgba(180,210,240,0.75)');
    R(ctx, X(39) - 4, Y(9) - 1, 6, 1, 'rgba(200,225,250,0.7)');
    // la torre: i piedi che si aprono sul tetto della casita, sui dadi di cemento; l'antenna sopra la piattaforma
    piedeTorre(ctx, X(64), Y(13), X(62) + 1, Y(16) - 4); piedeTorre(ctx, X(68), Y(13), X(70) + 2, Y(16) - 4);
    R(ctx, X(66) + 2, r.y0, 4, Y(2), CONTORNO); for (let y = r.y0; y < Y(2); y++) R(ctx, X(66) + 3, y, 2, 1, (y >> 2) % 2 ? '#f4f0ea' : '#d0321e');
    R(ctx, X(65) + 1, Y(0) + 4, 22, 3, CONTORNO); R(ctx, X(65) + 2, Y(0) + 5, 20, 1, '#a8aeb8');                      // il braccio, coi due pannelli delle antenne del celular
    for (const ax of [X(65), X(67) + 4]) { R(ctx, ax, Y(0) + 2, 5, 12, CONTORNO); R(ctx, ax + 1, Y(0) + 3, 3, 10, '#d8dce2'); R(ctx, ax + 3, Y(0) + 3, 1, 10, '#9aa0aa'); }
    R(ctx, X(66) + 2, r.y0, 4, 2, '#ff3a2a');
    // sulle case: il tanque e le materas della casa rosada, quelle della casita
    posa(ctx, tanque(14), X(77), Y(7)); posa(ctx, matera(11), X(79) + 2, Y(7)); posa(ctx, matera(12), X(63) + 6, Y(16)); posa(ctx, tanque(12), X(71) - 1, Y(16));
    // le sábanas: la falda di dietro che pende sotto il filo (del colore della sua sábana, coi fiori, l'orlo storto,
    // gocciola), e i pali giù fino al loro tetto (il banner li fa lunghi tre tile)
    for (const [a, b, riga, ts, td] of [[35, 37, 16, Y(19), Y(19)], [50, 53, 12, Y(21) + 5, Y(21) + 5], [56, 61, 14, Y(21) + 5, Y(21) + 5]]) {
      const y = Y(riga), x0 = X(a), x1 = X(b + 1), sc = sabana(Math.round(x0 / T));
      for (let x = x0 + 2; x < x1 - 2; x++) {
        const l = 8 + Math.round(Math.sin((x - x0) * 0.4) * 1.5 + h2(x, riga) * 2);
        R(ctx, x, y + 6, 1, l, (x - x0) % 6 === 0 ? sc.piega : sc.falda); R(ctx, x, y + 6 + l, 1, 1, CONTORNO);
        if (h2(x, 33) < 0.12) R(ctx, x, y + 8 + l, 1, 2, 'rgba(190,214,240,0.7)');
      }
      for (let x = x0 + 4; x < x1 - 5; x += 6) { const fy = y + 9 + ((x >> 3) % 2) * 3; R(ctx, x, fy, 3, 1, sc.luce); R(ctx, x + 1, fy - 1, 1, 3, sc.luce); R(ctx, x + 1, fy, 1, 1, '#ffffff'); }
      for (const [px, t, sc] of [[x0, ts, '#8a909c'], [x1 - 2, td, '#3a3e48']]) { R(ctx, px, y + 22, 1, t - y - 22, '#5a606c'); R(ctx, px + 1, y + 22, 1, t - y - 22, sc); }
    }
  }
  if (nome === 'callejon') {
    // i muri che reggono i piani di sopra: il zaguán della casa azzurra, le colonne sotto la casa di mattoni, quella del garage
    for (const px of [X(12), X(19)]) pilastro(ctx, px, Y(11), Y(18), '#3a8ad8');
    for (const px of [X(23), X(28) + 4, X(34)]) pilastro(ctx, px, Y(13), Y(18), '', true);
    pilastro(ctx, X(55), Y(11), Y(18), '#5ac08a');
    // la roba sui tetti: il tanque, le materas, la parabola, le antenne (nei fili)
    posa(ctx, tanque(14), X(14), Y(4)); posa(ctx, matera(21), X(17) + 4, Y(4)); posa(ctx, matera(22), X(24) + 4, Y(3)); posa(ctx, parabola(), X(32) + 4, Y(3));
    posa(ctx, tanque(16), X(47), Y(2)); posa(ctx, matera(23), X(51), Y(2)); posa(ctx, matera(24), X(53) + 4, Y(2));
    // la tienda del signore della radio: le materas sul marciapiede; la zanja: il cavalletto, i coni; nel garage le canastas
    posa(ctx, matera(25), X(1) + 2, Y(18)); posa(ctx, matera(26), X(11) + 2, Y(18));
    posa(ctx, cavalletto(), X(35) + 2, Y(18)); posa(ctx, cono(), X(36) + 5, Y(18)); posa(ctx, cono(), X(46) + 2, Y(18));
    posa(ctx, canastas(2), X(48) + 4, Y(18)); posa(ctx, canastas(3), X(53), Y(18));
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
    // il patio de ropas della casa di mattoni, dietro la facciata finta: il muro verde chiaro, le baldosas, la luce che
    // scende dal buco del tetto, il lavadero, la ropa stesa, i helechos appesi; a destra la porta che dà sul vicolo
    const x0 = X(25), x1 = X(34), y0 = Y(3), y1 = Y(12);
    R(ctx, x0, y0, x1 - x0, y1 - y0, '#cfe0c4'); R(ctx, x0, y0, x1 - x0, Y(5) - y0 + 2, '#8a9a86');
    for (let x = x0; x < x1; x += 6) for (let y = Y(9); y < y1; y += 6) { R(ctx, x, y, 6, 6, '#e8eef0'); R(ctx, x, y, 6, 1, '#a8b4b8'); R(ctx, x, y, 1, 6, '#a8b4b8'); }
    R(ctx, x0, y1 - 2, x1 - x0, 2, '#9a3a2a');
    ctx.fillStyle = 'rgba(255,250,220,0.3)'; ctx.beginPath(); ctx.moveTo(X(28), y0); ctx.lineTo(X(30), y0); ctx.lineTo(X(31) + 4, y1); ctx.lineTo(X(27) - 4, y1); ctx.fill();
    posa(ctx, lavadero(), X(31) + 2, y1 - 2);
    R(ctx, x0, Y(6), x1 - x0, 1, '#e8e4dc'); for (let k = 0; k < 6; k++) { const c = ['#e84a4a', '#f4f0ea', '#2f6ad0', '#f0c030', '#3aa85a', '#e86aa0'][k]; R(ctx, x0 + 22 + k * 8, Y(6) + 1, 6, 8 + (k % 3) * 2, c); R(ctx, x0 + 22 + k * 8, Y(6) + 1, 6, 1, tono(c, 0.8)); }
    for (const hx of [x0 + 6, x1 - 8]) { R(ctx, hx + 2, Y(5) + 2, 1, 4, '#5a5a5a'); R(ctx, hx, Y(5) + 6, 6, 4, '#b0582d'); for (let k = 0; k < 7; k++) R(ctx, hx - 2 + k * 1.5, Y(5) + 9 + (k % 3), 1, 4 + (k % 4) * 2, k % 2 ? '#3a8a2a' : '#5aaa3a'); }
    R(ctx, X(34), Y(9), 8, 24, '#7a8aa0'); R(ctx, X(34), Y(9), 8, 3, '#5a4a40'); R(ctx, X(34), Y(9), 1, 24, '#5a4a40');   // la porta: di là il vicolo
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
    const alto = nome === 'callejon' ? 96 : 84, giu = PIEDE_PALI[nome] || 0;
    for (let k = -1; k < pali.length; k++) {
      const a = k < 0 ? [pali[0][0] - 30, pali[0][1]] : pali[k], b = k + 1 < pali.length ? pali[k + 1] : [pali[k][0] + 30, pali[k][1]];
      const ya = Y(a[1]) - alto + 4 + giu, yb = Y(b[1]) - alto + 4 + giu;
      for (const [dx, dy, col] of [[-8, 0, '#1b1b22'], [-3, 1, '#2a2a30'], [5, 0, '#1b1b22'], [10, 2, '#3a2a2a'], [0, 14, '#2a2a30'], [2, 18, '#1b1b22']]) filo(X(a[0]) + dx, ya + dy, X(b[0]) + dx, yb + dy + (k % 2), false, col);
      if (k >= 0 && k % 2 === 0) {                                                   // le scarpe appese
        const sx = Math.round((X(a[0]) + X(b[0])) / 2), sy = Math.round((ya + yb) / 2) + Math.round(Math.abs(X(b[0]) - X(a[0])) * 0.06);
        R(ctx, sx, sy, 1, 6, '#2a2a30'); R(ctx, sx + 3, sy, 1, 8, '#2a2a30'); R(ctx, sx - 2, sy + 6, 4, 2, '#f4f0ea'); R(ctx, sx + 2, sy + 8, 4, 2, '#e8473c');
      }
    }
    for (const [px, terra] of pali) filo(X(px) + 1, Y(terra) - alto + 18 + giu, X(px) + 34, Y(terra) - alto + 40 + giu, false, '#2a2a30');   // i fili che vanno alle case
  }
  // l'antenna della tv a spina di pesce, sul suo palo
  const antenna = (x, terra, h) => { R(ctx, x, terra - h, 1, h, '#9aa0aa'); for (let k = 0; k < 4; k++) R(ctx, x - 6 + k * 1.5, terra - h + 2 + k * 3, 13 - k * 3, 1, '#c8ccd4'); };
  if (nome === 'techos') {
    // sui tetti del barrio: le antenne, la ropa stesa sui paletti
    for (const [x0, base, seme, hmax] of [[r.x0 - 24, Y(13), 41, 30], [r.x0 - 8, Y(18), 7, 44]]) for (const k of barrioCase(x0, r.x1, base, seme, hmax)) {
      if (h2(k.n, seme + 5) < 0.45) antenna(k.x + k.w - 5, k.top, 18 + Math.floor(h2(k.n, 6) * 14));
      if (h2(k.n, seme + 7) < 0.4) { R(ctx, k.x + 3, k.top - 13, 1, 13, '#6a6a6a'); R(ctx, k.x + k.w - 14, k.top - 13, 1, 13, '#6a6a6a'); filo(k.x + 3, k.top - 13, k.x + k.w - 14, k.top - 12, true, '#d8d8d0'); }
    }
    // qua: l'antenna sul tetto della palestra, quella della casa rosada; la ropa dalla culata al tanque; i cavi da un palazzo
    // all'altro, alla torre; la ringhiera della piattaforma in cima alla torre
    antenna(X(29) + 2, Y(15), 40); antenna(X(78) + 4, Y(7), 30);
    filo(X(2), Y(14) + 2, X(12) + 4, Y(17), true, '#d8d8d0');
    filo(X(2), Y(4), X(64), Y(5), false, '#1b1b22'); filo(X(2), Y(7), X(38), Y(10) + 2, false, '#2a2a30'); filo(X(49) + 6, Y(9), X(64), Y(7), false, '#1b1b22');
    filo(X(69), Y(4), X(82), Y(6), false, '#1b1b22'); filo(X(69), Y(8), X(74), Y(10), false, '#2a2a30');
    R(ctx, X(64), Y(2) - 8, 40, 1, '#c8ccd4'); for (let x = X(64); x < X(69); x += 4) R(ctx, x, Y(2) - 7, 1, 7, '#a8aeb8');
  }
  if (nome === 'callejon') {
    filo(X(0), Y(5), X(9), Y(6), true, '#d8d8d0'); filo(X(20), Y(6), X(23), Y(6) + 1, true, '#d8d8d0'); filo(X(35), Y(7), X(44), Y(6), true, '#d8d8d0'); filo(X(56), Y(6), X(60), Y(7), true, '#d8d8d0');
    antenna(X(18), Y(4), 28); antenna(X(26), Y(3), 34); antenna(X(54), Y(2), 26);
  }
  if (nome === 'glorieta') { filo(X(14), Y(6), X(26), Y(7), true, '#c8c8c0'); filo(X(66), Y(5), X(76), Y(6), true, '#c8c8c0'); }   // i panni tra le case (alti: sopra gli ostacoli)
  if (nome === 'chimeneas') {                                                        // il parafulmine in cima alla ciminiera alta
    R(ctx, X(25) + 3, Y(3) - 13, 1, 13, '#3a3e48'); R(ctx, X(25) + 2, Y(3) - 14, 3, 1, '#6a707c'); R(ctx, X(25) + 3, Y(3) - 16, 1, 2, '#8a909c');
  }

}
