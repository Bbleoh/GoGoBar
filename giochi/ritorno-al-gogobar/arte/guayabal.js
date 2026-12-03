/* ════════════════════════════════════════════════════════════════
   LIVELLO 3 · L'AVENIDA GUAYABAL DIPINTA (riferimenti/vito-a-roma/guayabal/NOTE.md): dal Parque de las Chimeneas e il
   parqueadero fino in fondo all'avenida. È troppo lunga per una tela sola: la si dipinge a pezzi larghi 256 px quando
   entrano nell'inquadratura (e i pezzi lontani si buttano), sempre uguali (tutto viene dalla x, non da un dado che gira).
   Due strati, perché in mezzo passano le cose che si muovono:
     lontano  i palazzi di là (capannoni bianchi, officine con le insegne rosse e bianche, palazzi di mattoni, le tiende;
              nei tratti aperti niente palazzi, solo cose basse e reti: dietro lo sfondo; il murale della sezione 5),
              il marciapiede di là coi pali di cemento e i cavi dappertutto, l'altra carreggiata (i veicoli che vanno a
              sinistra li disegna entita/moto.js tra i due strati, e lì anche i musicanti)
     vicino   lo spartitraffico verde (gli alberi, i lampioni a doppio braccio, i cartelli verdi e i semafori gialli sui
              bracci), le nostre tre corsie con le strisce, la ciclovia blu col cordolo giallo e nero, le strisce pedonali
              degli incroci, il marciapiede di qua; davanti alle officine la bahía (il parcheggio ricavato nel
              marciapiede: il cordolo rientra, i posti dipinti, la riga continua della corsia 2; rientro(M) dice quanto).
              Nel parqueadero: il parco a sinistra, il recinto con i cartelli, le
              macchine e le moto nella fila di dietro, le righe dei posti, la caseta della talanquera
   Dove la strada sale (la loma: L.moto.quote, la quota lungo la x) tutto sale con lei: la terra si dipinge piatta e poi
   la si sposta su colonna per colonna; sotto, il muro di contenimento con la ringhiera di qua; di là il muretto con la
   ringhiera lungo tutta la loma, e in cima il mirador (il cartello, i lampioni, le panchine, la gente che guarda, la
   chaza; niente pali né alberi): dietro, lo sfondo del gioco, le Ande e la città. Ai piedi della loma le torri alte, e
   accanto alle rampe, giù in strada, le più alte (dietro la strada che sale: salendo se ne vedono i tetti).
   Prima di ogni reductor, sullo spartitraffico: il cartello giallo REDUCTOR DE VELOCIDAD e poi quello rosso PELIGRO.
   L'ora di punta (sezione 6): i paraderi (la corsia 3 più chiara con la riga gialla e BUS; la caseta la disegna
   entita/moto.js davanti alla strada), e in fondo l'uscita per Las Palmas (il cartello verde con SALIDA, il semaforo
   rosso, la riga di stop, la nariz zebrata, la corsia 3 che si stacca e scende verso di noi col suo marciapiede).
   creaScenario(L) → { disegna(ctx, v, strato, tempo), cancello(ctx, v, k, tempo), xCancello(y) }
   profilo(quote) → { quota(x), pend(x), angolo(x) }: la strada che sale e scende (quote = [[x, quota], ...] in px)
   rientro(L.moto) → (x) => quanto più giù (verso di noi) è la corsia 3 nella bahía lì (0 fuori)
   Le y (px nel mondo): i palazzi coi piedi a 79; l'altra carreggiata da 86 a 101; lo spartitraffico da 101 a 111; le
   nostre corsie da 111 (la 0 per terra a 120, la 1 a 131, la 2 a 142); la ciclovia a 154; il marciapiede da 157.
════════════════════════════════════════════════════════════════ */
import { COL, R, h2, mattoni, contorna, tono } from './moda.js';
import { scrivi } from './scena.js';
import { L } from '../motore/schermo.js';
import { VEICOLI } from './traffico.js';
import { motoSola } from '../sprite/moto.js';
import { passeggero, IN_PIEDI, SIGNORA, STUDENTE, NONNO } from '../sprite/passeggeri.js';

const CH = 256, H = 184, YT = -330, HC = H - YT;     // i pezzi: larghi 256, dalla y -330 (la loma sale) a 184
const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const CONTORNO = '#1b1426';
const scritta = (ctx, t, x, y, col, ombra = null) => { if (ombra) scrivi(ctx, t, x + 1, y + 1, ombra); scrivi(ctx, t, x, y, col); };
const largo = (t) => t.length * 4 - 1;

/* ════════════ i palazzi di là: ogni funzione dà una tela col contorno, i piedi sull'ultima riga ════════════ */
const BIANCHI = ['#c8c4b8', '#dedad0', '#eeebe2', '#faf8f2'];
/* il capannone bianco (bodega): il muro bianco, il tetto a shed grigio, le finestre alte con le grate, il portone a
   saracinesca, il nome dipinto in rosso o in blu */
function bodega(w, h, seme, nome) {
  const [c, x] = tela(w, h + 8), base = h + 8;
  const shed = h2(seme, 3) < 0.5;
  // il tetto: a denti di sega (shed) o a due falde basse, lamiera grigia
  if (shed) for (let k = 0; k < w; k += 16) for (let i = 0; i < 16 && k + i < w; i++) R(x, k + i, 8 - Math.round(i * 0.45), 1, Math.round(i * 0.45) + 1, i === 15 ? '#5a606c' : i % 3 ? '#9aa0aa' : '#b8bec8');
  else for (let i = 0; i < w; i++) { const hh = Math.round(6 - Math.abs(i - w / 2) / (w / 2) * 5); R(x, i, 8 - hh, 1, hh, i % 4 ? '#9aa0aa' : '#7a808c'); }
  R(x, 0, 8, w, h, BIANCHI[2]); R(x, 0, 8, w, 2, BIANCHI[3]); R(x, 0, base - 4, w, 4, BIANCHI[0]);            // il muro, lo zoccolo
  for (let k = 6; k < w - 6; k += 22) R(x, k, 9, 2, h - 4, BIANCHI[1]);                                      // le lesene
  // le finestre alte in fila, con le grate
  for (let k = 10; k < w - 12; k += 22) { R(x, k, 14, 12, 6, '#3a4a5a'); R(x, k, 14, 12, 2, '#6a8a9a'); for (let j = k + 3; j < k + 12; j += 3) R(x, j, 14, 1, 6, '#26303a'); }
  // il portone: la saracinesca grigia (aperta a metà nelle bodegas che lavorano)
  const pw = Math.min(30, w - 20), px = Math.round(w * (0.3 + h2(seme, 5) * 0.4) - pw / 2), aperta = h2(seme, 6) < 0.5;
  R(x, px - 1, base - 25, pw + 2, 25, '#7a808c');
  for (let y = base - 24; y < base; y += 2) R(x, px, y, pw, 1, aperta && y > base - 12 ? '#26262e' : '#a8aeb8');
  if (aperta) { R(x, px, base - 12, pw, 12, '#2a2a32'); R(x, px + 3, base - 9, 7, 9, '#c8a060'); R(x, px + 11, base - 7, 6, 7, '#b08a50'); }   // dentro: le casse, i bulti
  // il nome, dipinto sul muro
  const col = h2(seme, 7) < 0.5 ? '#c8282e' : '#1f4fae', t = nome, tx = Math.max(3, Math.round(w / 2 - largo(t) / 2));
  scritta(x, t, tx, 24, col);
  return contorna(c);
}
/* l'officina (taller): l'insegna rossa e bianca, il garage aperto con la macchina sul ponte, le gomme impilate fuori */
function taller(w, h, seme, nome) {
  const [c, x] = tela(w, h), muro = h2(seme, 2) < 0.5 ? '#e8e2d4' : '#d8d0c0';
  R(x, 0, 6, w, h - 6, muro); R(x, 0, 6, w, 1, tono(muro, 1.06)); R(x, 0, 0, w, 6, tono(muro, 0.85));          // il muro, il cornicione
  for (let k = 4; k < w - 4; k += 7) R(x, k, 1, 4, 3, '#7a808c');                                              // i forati del parapetto
  // l'insegna: la fascia rossa con le lettere bianche (o bianca con le rosse), il bordo
  const rossa = h2(seme, 4) < 0.65, ins = rossa ? '#c8282e' : '#f4f0ea', lett = rossa ? '#ffffff' : '#c8282e';
  R(x, 2, 8, w - 4, 9, ins); R(x, 2, 8, w - 4, 1, tono(ins, 1.2)); R(x, 2, 16, w - 4, 1, tono(ins, 0.7));
  scritta(x, nome, Math.max(4, Math.round(w / 2 - largo(nome) / 2)), 10, lett);
  // il garage aperto: dentro scuro, il ponte con una macchina su, la luce in fondo
  const gw = Math.min(w - 14, 40), gx = Math.round((w - gw) / 2), gy = 20;
  R(x, gx, gy, gw, h - gy, '#24242c'); R(x, gx, gy, gw, 2, '#3a3a44'); R(x, gx + 3, gy + 3, gw - 6, 1, '#e8e8c8');
  const tinte = ['#e8473c', '#2f7bd6', '#f4f0ea', '#3a3e48', '#f0c020'], tinta = tinte[Math.floor(h2(seme, 8) * tinte.length)];
  R(x, gx + 4, gy + 9, gw - 8, 5, tinta); R(x, gx + 9, gy + 6, gw - 18, 4, tinta); R(x, gx + 10, gy + 7, gw - 20, 2, '#6a8cb0');   // la macchina sul ponte
  R(x, gx + 6, gy + 14, 2, h - gy - 14, '#c8282e'); R(x, gx + gw - 8, gy + 14, 2, h - gy - 14, '#c8282e');      // le colonne del ponte
  R(x, gx, h - 2, gw, 2, '#3a3a40'); R(x, gx + 8, h - 2, 8, 1, '#1a1a1e');                                     // la macchia d'olio
  // le gomme impilate fuori, il bidone
  const gom = (gx2, n) => { for (let k = 0; k < n; k++) { R(x, gx2, h - 4 - k * 4, 8, 4, '#1e1e24'); R(x, gx2 + 2, h - 3 - k * 4, 4, 2, '#4a4a52'); } };
  gom(2, 2 + Math.floor(h2(seme, 9) * 2)); if (w > 56) gom(w - 10, 2);
  if (h2(seme, 10) < 0.5) { R(x, gx + gw + 1, h - 9, 5, 9, '#2f6ad0'); R(x, gx + gw + 1, h - 7, 5, 1, '#1f4a90'); }
  return contorna(c);
}
/* il palazzo di mattoni a 3-5 piani: le finestre col telaio (qualcuna con la reja), il negozio al piano terra, il
   tanque sul tetto */
function palazzo(w, piani, seme, negozio) {
  const hp = 12, h = piani * hp + 16, [c, x] = tela(w, h + 6), base = h + 6;
  mattoni(x, 0, 6, w, base - 6, seme);
  R(x, 0, 6, w, 2, COL.cemento[3]); R(x, 0, 6, w, 1, COL.cemento[4]);                                          // il cornicione
  if (h2(seme, 1) < 0.7) { R(x, Math.round(w * 0.7), 0, 8, 6, '#1e1e24'); R(x, Math.round(w * 0.7), 0, 8, 1, '#3a3a44'); }   // il tanque nero
  for (let p = 0; p < piani; p++) {
    const y = 10 + p * hp;
    R(x, 0, y + hp - 2, w, 1, COL.cemento[2]);                                                                  // la soletta
    for (let k = 4; k < w - 8; k += 12) {
      R(x, k, y + 2, 8, 7, '#e8e4dc'); R(x, k + 1, y + 3, 6, 5, h2(k + p * 31, seme) < 0.25 ? '#e8d8a0' : '#3a4a5a'); R(x, k + 1, y + 3, 6, 1, '#6a8a9a');
      if (h2(k * 3 + p, seme + 2) < 0.4) for (let j = k + 1; j < k + 7; j += 2) R(x, j, y + 3, 1, 5, '#1e1e24');   // la reja
      if (h2(k + p, seme + 5) < 0.2) { R(x, k + 1, y + 8, 6, 2, '#b0582d'); R(x, k + 2, y + 6, 4, 2, '#3a8a2a'); R(x, k + 3, y + 6, 1, 1, '#e8473c'); }   // la matera
    }
  }
  // il piano terra: il negozio con l'insegna e la saracinesca alzata, o il portone
  const y = base - 14;
  R(x, 0, y, w, 14, '#d8d0c0');
  const [testo, colore] = negozio;
  R(x, 2, y + 1, w - 4, 7, colore); scritta(x, testo, Math.max(3, Math.round(w / 2 - largo(testo) / 2)), y + 2, '#ffffff');
  R(x, 4, y + 8, w - 8, 6, '#2a2a32'); R(x, 4, y + 8, w - 8, 1, '#8a909c');
  return contorna(c);
}
/* la casa di due piani a intonaco colorato col negozio sotto (la tienda, la droguería, i minutos) */
function casa(w, seme, colore, negozio) {
  const h = 38, [c, x] = tela(w, h);
  R(x, 0, 2, w, h - 2, colore); R(x, 0, 2, w, 1, tono(colore, 1.12)); R(x, 0, 0, w, 3, tono(colore, 0.7));
  for (let k = 4; k < w - 8; k += 13) { R(x, k, 7, 9, 8, '#e8e4dc'); R(x, k + 1, 8, 7, 6, '#3a4a5a'); for (let j = k + 1; j < k + 8; j += 2) R(x, j, 8, 1, 6, '#1e1e24'); }
  R(x, 0, 17, w, 2, tono(colore, 0.8));
  const [testo, ins] = negozio;
  R(x, 2, 20, w - 4, 7, ins); scritta(x, testo, Math.max(3, Math.round(w / 2 - largo(testo) / 2)), 21, '#ffffff');
  R(x, 4, 27, w - 8, 11, '#e8dcc0'); R(x, 4, 27, w - 8, 1, '#fff4d8');
  for (let k = 7; k < w - 8; k += 5) R(x, k, 30, 3, 6, ['#e8473c', '#f0c020', '#3aa85a', '#2f7bd6'][(k + seme) % 4]);   // la merce sugli scaffali
  return contorna(c);
}
/* la tienda dei musicanti: gialla, l'insegna, la vetrina col frigo delle bibite, le sedie di plastica e le canastas */
function tienda(w, nome = 'TIENDA DONDE CHUCHO', muro = '#f0c84a') {
  const h = 40, [c, x] = tela(w, h);
  R(x, 0, 2, w, h - 2, muro); R(x, 0, 2, w, 1, tono(muro, 1.1)); R(x, 0, 0, w, 3, tono(muro, 0.7));
  for (let k = 6; k < w - 10; k += 14) { R(x, k, 6, 9, 8, '#e8e4dc'); R(x, k + 1, 7, 7, 6, '#3a4a5a'); }
  R(x, 2, 16, w - 4, 8, '#c8282e'); scritta(x, nome, Math.max(3, Math.round(w / 2 - largo(nome) / 2)), 18, '#ffffff');
  R(x, 4, 24, w - 8, 16, '#2a2a32'); R(x, 6, 26, 10, 14, '#d8e8f0'); for (let k = 0; k < 4; k++) R(x, 7, 27 + k * 3, 8, 2, ['#c8282e', '#f08a24', '#3aa85a', '#2f6ad0'][k]);   // il frigo
  R(x, 20, 30, w - 28, 2, '#a8743a'); R(x, 20, 32, 2, 8, '#7a5228'); R(x, w - 10, 32, 2, 8, '#7a5228');      // il bancone
  R(x, w - 30, 6, 22, 7, '#f4f0ea'); scritta(x, 'FRIA', w - 27, 7, '#1f4fae');
  return contorna(c);
}
/* il muro di un lotto vuoto, coi graffiti e la rete sopra */
function lotto(w, seme) {
  const h = 30, [c, x] = tela(w, h);
  R(x, 0, 12, w, h - 12, '#c8c0b0'); R(x, 0, 12, w, 1, '#e0d8c8');
  for (let k = 0; k < w; k += 4) R(x, k, 0, 1, 12, '#8a909c'); R(x, 0, 0, w, 1, '#8a909c'); R(x, 0, 6, w, 1, '#6a707c');
  const t = ['MEDALLO', 'PARCE', 'GUAYABAL', 'LA 15'][Math.floor(h2(seme, 1) * 4)], cols = ['#e84a8a', '#2f7bd6', '#3aa85a', '#f08a24'];
  const col = cols[Math.floor(h2(seme, 2) * 4)], tx = Math.round(w / 2 - largo(t) / 2);
  R(x, tx - 3, 15, largo(t) + 6, 10, tono(col, 0.6)); scritta(x, t, tx, 18, '#ffffff', CONTORNO);
  return contorna(c);
}

/* ── le cose dei tratti aperti (basse, o sottili: dietro si deve vedere lo sfondo) ── */
/* la mata de plátano: il fusto verde, le foglie larghe che pendono, una rotta e secca */
function platano(seme) {
  const [c, x] = tela(26, 30);
  R(x, 12, 12, 3, 18, '#5a7a2a'); R(x, 12, 12, 1, 18, '#7a9a3a'); R(x, 14, 14, 1, 16, '#3a5a1e');
  for (const [a, l, col] of [[-2.7, 12, '#3a8a2a'], [-0.4, 12, '#4a9a3a'], [-1.9, 10, '#2e7a24'], [-1.1, 11, '#5aaa42'], [-3.0, 9, '#8a8a3a']]) {
    const aa = a + (h2(seme, l) - 0.5) * 0.3;
    for (let i = 0; i < l; i++) { const u = i / l, px = 13 + Math.cos(aa) * i, py = 12 + Math.sin(aa) * i + u * u * l * 0.9; R(x, px, py, 2, 3 - Math.round(u * 1.5), col); }
  }
  return contorna(c);
}
/* il camioncino fermo da mesi sui blocchi (senza ruote), la cassa bianca, la cabina rossa sbiadita */
function camioncinoFermo() {
  const [c, x] = tela(44, 22);
  R(x, 1, 2, 28, 14, '#e8e4d8'); R(x, 1, 2, 28, 1, '#f8f4ec'); R(x, 1, 14, 28, 2, '#b8b4a8'); for (let k = 6; k < 28; k += 7) R(x, k, 3, 1, 11, '#d0ccc0');
  R(x, 30, 5, 12, 11, '#b8483a'); R(x, 30, 5, 12, 1, '#d8685a'); R(x, 33, 7, 8, 4, '#3a4a5a'); R(x, 34, 7, 3, 1, '#8aa0b0');
  R(x, 1, 16, 41, 1, '#3a3a40');
  for (const bx of [6, 22, 35]) { R(x, bx, 17, 5, 4, '#8a8a84'); R(x, bx, 17, 5, 1, '#aaa8a0'); }                                   // i blocchi al posto delle ruote
  R(x, 4, 8, 12, 3, '#c8282e');                                                                                                   // la scritta sbiadita
  return contorna(c);
}
/* il container dell'ufficio di cantiere: bianco, la fascia blu, la finestra con la grata, la porta, OBRA */
function containerObra() {
  const [c, x] = tela(40, 17);
  R(x, 1, 1, 38, 15, '#eeebe2'); R(x, 1, 1, 38, 2, '#2f6ad0'); R(x, 1, 14, 38, 2, '#b8b4a8'); for (let k = 3; k < 38; k += 4) R(x, k, 3, 1, 11, '#dedad0');
  R(x, 6, 6, 10, 5, '#3a4a5a'); for (let k = 7; k < 16; k += 2) R(x, k, 6, 1, 5, '#1e1e24'); R(x, 28, 5, 6, 10, '#8a909c'); R(x, 32, 10, 1, 1, '#1e1e24');
  scrivi(x, 'OBRA', 17, 7, '#2f6ad0');
  return contorna(c);
}
/* il bagno portatile blu del cantiere */
function bagnoObra() {
  const [c, x] = tela(9, 17);
  R(x, 1, 2, 7, 14, '#2f7bd6'); R(x, 1, 1, 7, 2, '#e8e4d8'); R(x, 2, 4, 5, 11, '#2a6ac0'); R(x, 6, 9, 1, 2, '#e8e4d8');
  return contorna(c);
}
/* il guadual: le canne sottili e alte di guadua, piegate, i ciuffi di foglie in cima (ci si vede attraverso) */
function guadual(seme) {
  const [c, x] = tela(30, 50);
  for (let k = 0; k < 6; k++) {
    const x0 = 9 + Math.round(h2(seme, k) * 12), pieg = (h2(k, seme) - 0.5) * 0.5, alto = 30 + Math.round(h2(k + 3, seme) * 16);
    for (let i = 0; i < alto; i++) { const px = x0 + Math.round(Math.sin(pieg) * i * i / alto), py = 49 - i; R(x, px, py, 1, 1, i % 7 === 0 ? '#c8c070' : '#8aa040'); }
    const tx = x0 + Math.round(Math.sin(pieg) * alto), ty = 49 - alto;
    for (let j = 0; j < 7; j++) R(x, tx - 4 + Math.round(h2(j, k + seme) * 8), ty - 2 + Math.round(h2(k + seme, j) * 5), 3, 1, j % 2 ? '#4a8a2a' : '#6aaa3a');
  }
  return c;
}
/* l'arco de microfútbol: il telaio bianco, la rete */
function arco(verso) {
  const [c, x] = tela(13, 10);
  R(x, 1, 1, 11, 1, '#f4f0ea'); R(x, verso > 0 ? 11 : 1, 1, 1, 9, '#f4f0ea'); R(x, verso > 0 ? 1 : 11, 1, 1, 9, '#c8c4b8');
  for (let k = 2; k < 11; k += 2) for (let j = 2; j < 10; j += 2) R(x, k, j, 1, 1, 'rgba(240,240,232,0.55)');
  return contorna(c);
}
/* il tablero de baloncesto sul palo: il palo blu, il tabellone bianco col quadrato, il canestro rosso, la retina */
function tablero(verso) {
  const [c, x] = tela(14, 30);
  const px = verso > 0 ? 2 : 10;
  R(x, px, 6, 2, 24, '#2f6ad0'); R(x, px, 6, 1, 24, '#4a8ae0');
  const tx = verso > 0 ? 3 : 1; R(x, tx, 1, 10, 7, '#f4f0ea'); R(x, tx + 3, 3, 4, 3, '#c8282e'); R(x, tx + 4, 4, 2, 1, '#f4f0ea');
  const rx = verso > 0 ? 9 : 1; R(x, rx, 8, 4, 1, '#e8302a'); for (let j = 9; j < 12; j++) R(x, rx + (j % 2), j, 1, 1, '#f4f0ea'), R(x, rx + 3 - (j % 2), j, 1, 1, '#f4f0ea');
  return contorna(c);
}
/* la torre dei reflectores della cancha: il palo sottile, la testa con le lampade */
function reflector() {
  const [c, x] = tela(12, 60);
  R(x, 5, 6, 2, 54, '#8a909c'); R(x, 5, 6, 1, 54, '#b8bec8');
  R(x, 1, 1, 10, 5, '#3a3e48'); for (const k of [2, 5, 8]) R(x, k, 2, 2, 3, '#fff4c8');
  return contorna(c);
}

/* ════════════ lo spartitraffico e la strada: gli alberi, i lampioni, i cartelli ════════════ */
const VERDI = ['#1e5a22', '#2e7a2a', '#4a9a3a', '#7ac458'];
/* l'albero largo dello spartitraffico (carbonero, samán): la chioma larga e piatta sopra, il tronco che si apre */
function alberone(w, h, seme) {
  const [c, x] = tela(w, h), tt = Math.round(h * 0.45);
  R(x, (w >> 1) - 2, tt, 4, h - tt, '#5a3a24'); R(x, (w >> 1) - 2, tt, 1, h - tt, '#8a5a3a');
  for (const d of [-1, 1]) for (let k = 0; k < 8; k++) R(x, (w >> 1) + d * (2 + k), tt + 4 - Math.round(k * 0.7), 1, 2, '#5a3a24');   // i rami che si aprono
  for (let n = 0; n < 110; n++) {
    const u = h2(n, seme), bx = 3 + u * (w - 6), mezzo = 1 - Math.abs(bx - w / 2) / (w / 2), by = 4 + h2(seme, n) * (tt + 2) * (0.4 + mezzo * 0.6) + (1 - mezzo) * tt * 0.4;
    const t = Math.max(0, Math.min(3, Math.round(2.6 - (by / tt) * 2.2 - (bx / w) * 0.7 + (h2(n, 5) - 0.5))));
    R(x, bx - 3, by - 2, 6, 4, VERDI[t]);
  }
  return contorna(c);
}
/* la palma dello spartitraffico (più piccola) */
function palmetta(seme) {
  const W = 30, Hh = 70, [c, x] = tela(W, Hh);
  for (let y = 14; y < Hh; y++) { const cx = 15 + Math.round(Math.sin(y * 0.05 + seme) * 1.2); R(x, cx - 1, y, 3, 1, y % 4 ? '#9e9a92' : '#7e7a72'); }
  for (const [a, l] of [[-2.6, 14], [-0.5, 14], [-1.6, 10], [-3.1, 12], [0, 12], [-2.1, 13], [-1.1, 13]]) for (let i = 0; i < l; i++) { const u = i / l; R(x, 15 + Math.cos(a) * i, 12 + Math.sin(a) * i + u * u * l * 0.7, 2, 2, VERDI[1 + (i % 2)]); }
  return contorna(c);
}
/* il lampione a doppio braccio dello spartitraffico: il palo grigio alto, i due bracci, le due lampade */
function lampioneDoppio() {
  const [c, x] = tela(44, 86), A = COL.acciaio;
  R(x, 21, 6, 3, 80, A[2]); R(x, 21, 6, 1, 80, A[3]); R(x, 23, 6, 1, 80, A[1]); R(x, 19, 82, 7, 4, A[1]);
  for (const d of [-1, 1]) {
    for (let k = 0; k < 16; k++) R(x, 22 + d * (2 + k), 7 - Math.round(Math.sin(k / 16 * Math.PI / 2) * 4), 1, 2, A[2]);
    R(x, 22 + d * 18 - (d < 0 ? 6 : 0), 3, 7, 3, A[1]); R(x, 22 + d * 18 - (d < 0 ? 6 : 0), 5, 7, 1, '#f4f0d8');
  }
  return contorna(c);
}
/* il cartello verde su palo a bandiera dallo spartitraffico: il braccio sopra le nostre corsie, la tabella con le scritte bianche */
function cartelloVerde(righe) {
  const tw = Math.max(...righe.map(largo)) + 16, [c, x] = tela(tw + 40, 96), A = COL.acciaio;
  R(x, 6, 4, 4, 92, A[2]); R(x, 6, 4, 1, 92, A[3]); R(x, 4, 92, 8, 4, A[1]);                                     // il palo
  R(x, 6, 6, tw + 26, 3, A[2]); R(x, 6, 6, tw + 26, 1, A[3]);                                                   // il braccio
  for (let k = 0; k < 12; k++) R(x, 9 + k, 9 + Math.round(k * 0.6), 2, 1, A[1]);                                // il tirante
  const tx = 24, ty = 10, th = righe.length * 8 + 6;
  R(x, tx, ty, tw, th, '#f4f0ea'); R(x, tx + 1, ty + 1, tw - 2, th - 2, '#0e7a4a'); R(x, tx + 1, ty + 1, tw - 2, 1, '#2a9a6a');
  righe.forEach((t, k) => { scrivi(x, t, tx + 10, ty + 4 + k * 8, '#ffffff'); R(x, tx + 4, ty + 5 + k * 8, 1, 3, '#ffffff'); R(x, tx + 3, ty + 6 + k * 8, 3, 1, '#ffffff'); R(x, tx + 4, ty + 4 + k * 8, 1, 1, '#ffffff'); });   // la freccia in su: dritto
  return contorna(c);
}
/* il semaforo giallo sul braccio giallo, dallo spartitraffico sopra le nostre corsie (verde: si passa; rosso: la coda
   dell'ora di punta all'incrocio di Las Palmas, col bagliore) */
function semaforoGiallo(rosso = false) {
  const [c, x] = tela(70, 96), k0 = rosso ? 0 : 2, luce = rosso ? '#ff3a30' : '#3aff6a';
  R(x, 6, 4, 4, 92, '#f2c200'); R(x, 6, 4, 1, 92, '#ffe066'); R(x, 4, 92, 8, 4, '#b08a20');
  R(x, 6, 6, 56, 3, '#f2c200'); R(x, 6, 6, 56, 1, '#ffe066');
  for (const lx of [40, 54]) {
    R(x, lx - 1, 9, 9, 22, '#f2c200'); R(x, lx, 10, 7, 20, '#16181e'); for (let k = 0; k < 3; k++) R(x, lx + 1, 11 + k * 6, 5, 5, k === k0 ? luce : '#2a2c34');
    R(x, lx + 2, 12 + k0 * 6, 2, 2, rosso ? '#ffd0c8' : '#c8ffd8');
  }
  contorna(c);
  if (rosso) { x.globalAlpha = 0.3; for (const lx of [40, 54]) R(x, lx - 2, 9, 11, 9, luce); x.globalAlpha = 1; }   // il bagliore (dopo il contorno: non lo allarga)
  return c;
}
/* il cartello verde dell'uscita (in fondo all'avenida, sul palo a bandiera dallo spartitraffico): la tabella grande con
   le scritte bianche, l'aeroplanino davanti ad AEROPUERTO, la freccia piegata a destra (l'uscita); sopra, la targhetta
   gialla SALIDA */
function cartelloUscita(righe) {
  const tw = Math.max(...righe.map(largo)) + 34, th = righe.length * 9 + 8, [c, x] = tela(tw + 40, 100), A = COL.acciaio;
  R(x, 6, 4, 5, 96, A[2]); R(x, 6, 4, 1, 96, A[3]); R(x, 4, 96, 9, 4, A[1]);                                     // il palo, più grosso
  R(x, 6, 6, tw + 30, 4, A[2]); R(x, 6, 6, tw + 30, 1, A[3]);                                                   // il braccio
  for (let k = 0; k < 14; k++) R(x, 10 + k, 10 + Math.round(k * 0.6), 2, 1, A[1]);                              // il tirante
  const tx = 26, ty = 18;
  R(x, tx + 4, 10, 3, 8, A[1]); R(x, tx + tw - 7, 10, 3, 8, A[1]);                                              // gli attacchi al braccio
  R(x, tx, ty, tw, th, '#f4f0ea'); R(x, tx + 1, ty + 1, tw - 2, th - 2, '#0e7a4a'); R(x, tx + 1, ty + 1, tw - 2, 1, '#2a9a6a');
  righe.forEach((t, k) => {
    const y = ty + 5 + k * 9, aereo = /AEROPUERTO/.test(t);
    if (aereo) { R(x, tx + 4, y + 2, 7, 1, '#ffffff'); R(x, tx + 7, y, 1, 5, '#ffffff'); R(x, tx + 6, y + 1, 3, 3, '#ffffff'); R(x, tx + 4, y + 1, 1, 3, '#ffffff'); }   // l'aeroplanino
    scrivi(x, t, tx + (aereo ? 13 : 6), y, '#ffffff');
  });
  // la freccia dell'uscita: su, poi piegata a destra
  const ax = tx + tw - 14, ay = ty + 5;
  R(x, ax, ay + 4, 2, th - 12, '#ffffff'); for (let k = 0; k < 6; k++) R(x, ax + 1 + k, ay + 4 - k, 2, 2, '#ffffff');
  R(x, ax + 4, ay - 2, 5, 2, '#ffffff'); R(x, ax + 7, ay - 2, 2, 5, '#ffffff');
  R(x, tx + 4, ty - 7, 26, 7, '#f2c200'); R(x, tx + 4, ty - 7, 26, 1, '#ffe680'); scrivi(x, 'SALIDA', tx + 5, ty - 6, '#1b1426');   // la targhetta SALIDA
  return contorna(c);
}
/* la caseta del paradero, sul marciapiede di qua (la si vede da dietro, dalla strada: davanti a lei si ferma la buseta):
   i due montanti, il tetto bianco col bordo verde, il vetro, il pannello con le rutas, la panchina dentro, la tabella
   PARADERO sul tetto. 52 × 28, i piedi sull'ultima riga */
export function casetaParadero(seme = 1) {
  const W = 52, Hh = 28, [c, x] = tela(W, Hh), cols = ['#e8478a', '#f08a24', '#2f9ad6', '#3aa85a'];
  R(x, 9, 0, 35, 7, '#1f4fae'); R(x, 9, 0, 35, 1, '#4a7ad8'); scrivi(x, 'PARADERO', 11, 1, '#ffffff');            // la tabella
  R(x, 3, 9, 2, Hh - 9, '#5a606c'); R(x, W - 5, 9, 2, Hh - 9, '#5a606c'); R(x, 3, 9, 1, Hh - 9, '#8a909c'); R(x, W - 5, 9, 1, Hh - 9, '#8a909c');   // i montanti
  R(x, 0, 7, W, 3, '#f4f0ea'); R(x, 0, 9, W, 1, '#2a9a3a');                                                       // il tetto
  x.globalAlpha = 0.3; R(x, 5, 10, W - 10, 14, '#bfe4f4'); x.globalAlpha = 1; R(x, 5, 10, W - 10, 1, '#e8f6fc');   // il vetro (si vede dietro)
  const pc = cols[seme % cols.length]; R(x, W - 21, 10, 15, 14, pc); R(x, W - 21, 10, 15, 1, tono(pc, 1.25));      // il pannello con le rutas
  scrivi(x, String(100 + (seme * 37) % 200), W - 19, 12, '#ffffff'); scrivi(x, String(300 + (seme * 53) % 90), W - 19, 18, '#ffffff');
  R(x, 8, 19, 20, 2, '#8a909c'); R(x, 9, 21, 1, 5, '#5a606c'); R(x, 26, 21, 1, 5, '#5a606c');                    // la panchina
  R(x, 5, Hh - 2, W - 10, 2, '#9a968c');                                                                           // la base
  return contorna(c);
}
/* il cartello della bahía, sul marciapiede di qua ai due capi del parcheggio: la P bianca sul quadrato blu (la zona di
   parcheggio), il palo grigio (lo disegna entita/moto.js davanti alla strada, come la caseta del paradero) */
export function cartelloBahia() {
  const [c, x] = tela(15, 32), P = ['11110', '11011', '11011', '11110', '11000', '11000', '11000'];
  R(x, 7, 12, 1, 20, '#8a909c'); R(x, 8, 12, 1, 20, '#5a606c');                                                  // il palo
  R(x, 2, 1, 11, 11, '#f4f0ea'); R(x, 3, 2, 9, 9, '#1f5fc8'); R(x, 3, 2, 9, 1, '#4a86e0');                        // la tabella
  P.forEach((r, j) => [...r].forEach((v, i) => { if (v === '1') R(x, 5 + i, 3 + j, 1, 1, '#ffffff'); }));
  return contorna(c);
}
/* il cartello del reductor (sullo spartitraffico): il rombo giallo col bordo nero e la gobba, sotto la tabella bianca
   REDUCTOR / DE VELOCIDAD; o (peligro) la tabella rossa PELIGRO col rombo e il punto esclamativo */
function cartelloReductor(peligro = false, semaforo = false) {
  const righe = semaforo ? ['SEMAFORO'] : peligro ? ['PELIGRO'] : ['REDUCTOR', 'DE VELOCIDAD'], tw = Math.max(...righe.map(largo)) + 6, th = righe.length * 7 + 3;
  const W = Math.max(tw, 21) + 2, Hh = 74, [c, x] = tela(W, Hh), A = COL.acciaio, cx = Math.floor(W / 2);
  R(x, cx - 1, 18, 3, Hh - 18, A[2]); R(x, cx - 1, 18, 1, Hh - 18, A[3]); R(x, cx - 3, Hh - 3, 7, 3, A[1]);     // il palo
  for (let j = -9; j <= 9; j++) { const w = 9 - Math.abs(j); R(x, cx - w, 10 + j, w * 2 + 1, 1, '#1b1426'); }   // il rombo: il bordo nero
  for (let j = -7; j <= 7; j++) { const w = 7 - Math.abs(j); R(x, cx - w, 10 + j, w * 2 + 1, 1, '#ffd21a'); }   // giallo
  if (semaforo) { R(x, cx - 2, 3, 5, 14, '#1b1426'); for (const [k, cc] of [[0, '#ff3a30'], [1, '#ffd21a'], [2, '#3aff6a']]) R(x, cx - 1, 4 + k * 4, 3, 3, cc); }   // il semaforo
  else if (peligro) { R(x, cx, 5, 1, 6, '#1b1426'); R(x, cx, 13, 1, 2, '#1b1426'); }                              // il punto esclamativo
  else { R(x, cx - 4, 13, 9, 1, '#1b1426'); R(x, cx - 3, 12, 7, 1, '#1b1426'); R(x, cx - 2, 11, 5, 1, '#1b1426'); }   // la gobba
  const ty = 22, fondo = peligro ? '#c8282e' : '#f4f0ea', lett = peligro ? '#ffffff' : '#1b1426';
  R(x, Math.round(cx - tw / 2), ty, tw, th, fondo); R(x, Math.round(cx - tw / 2), ty, tw, 1, peligro ? '#e85a50' : '#ffffff');
  righe.forEach((t, k) => scrivi(x, t, Math.round(cx - largo(t) / 2), ty + 2 + k * 7, lett));
  return contorna(c);
}
/* ── il murale (sezione 5; rifatto su richiesta dell'utente, 2026-12-01: "il graffito enorme è orribile: fallo più corto e
   cambia il disegno"). Prima era lungo 7400 px, una fila di parole d'oro ripetute sulla griglia al neon; ora è un pezzo
   solo, alla maniera dei murales della Comuna 13, lungo 1800 px (a tutta, ~4 s). Un'unica composizione: il sole al
   centro, dietro la faccia, e i raggi che attraversano tutto il muro (caldi a sinistra, l'alba; freddi a destra, la
   sera); sotto, per tutta la lunghezza, la montagna con le case della comuna una sull'altra; sopra, da sinistra: il
   colibrí che beve dall'heliconia, GUAYABAL a lettere grosse, l'orchidea (la flor de mayo) e le mariposas amarillas che
   volano verso la faccia; al centro la faccia (la donna coi fiori nei capelli, gli occhi chiusi, gli orecchini d'oro e il
   collare di chaquiras: davanti, il fotografo di strada); a destra il metrocable sopra le case col tucano sul ramo, altre
   mariposas, il secondo colibrí, e in fondo la fascia a triangoli come un tessuto. A pixel come il resto, ogni figura
   col contorno scuro: si legge anche a tutta ── */
const GLIFI = { A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'], B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  G: ['01111', '10000', '10000', '10011', '10001', '10001', '01111'], L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'], Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'] };
/* a pixel interi (niente sfumature sui bordi): l'ellisse (anche girata), il poligono, il tratto */
function ellisse(x, cx, cy, rx, ry, col, ang = 0) {
  const c = Math.cos(ang), s = Math.sin(ang), m = Math.ceil(Math.max(rx, ry)) + 1;
  for (let j = Math.floor(cy) - m; j <= Math.ceil(cy) + m; j++) for (let i = Math.floor(cx) - m; i <= Math.ceil(cx) + m; i++) {
    const dx = i + 0.5 - cx, dy = j + 0.5 - cy, a = (dx * c + dy * s) / rx, b = (-dx * s + dy * c) / ry;
    if (a * a + b * b <= 1) R(x, i, j, 1, 1, col);
  }
}
function poligono(x, P, col) {
  const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]);
  for (let j = Math.floor(Math.min(...ys)); j <= Math.ceil(Math.max(...ys)); j++) for (let i = Math.floor(Math.min(...xs)); i <= Math.ceil(Math.max(...xs)); i++) {
    const X = i + 0.5, Y = j + 0.5; let dentro = false;
    for (let k = 0, l = P.length - 1; k < P.length; l = k++) { const [xa, ya] = P[k], [xb, yb] = P[l]; if ((ya > Y) !== (yb > Y) && X < xa + (Y - ya) * (xb - xa) / (yb - ya)) dentro = !dentro; }
    if (dentro) R(x, i, j, 1, 1, col);
  }
}
function tratto(x, x0, y0, x1, y1, col, w = 1) {
  const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let k = 0; k <= n; k++) R(x, Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n), w, w, col);
}
const specchio = (c) => { const [c2, x2] = tela(c.width, c.height); x2.translate(c.width, 0); x2.scale(-1, 1); x2.drawImage(c, 0, 0); return c2; };
/* il colibrí in volo verso destra: le ali alzate, la gola fucsia, il becco lungo */
function colibri() {
  const [c, x] = tela(82, 54);
  poligono(x, [[42, 24], [52, 4], [59, 6], [49, 26]], '#1a8a9a');                                                  // l'ala di là
  poligono(x, [[34, 28], [13, 6], [21, 3], [31, 7], [46, 24]], '#5ad8e8');                                         // l'ala di qua
  for (const [a, b] of [[[33, 26], [17, 6]], [[37, 25], [24, 4]], [[41, 24], [30, 6]]]) tratto(x, a[0], a[1], b[0], b[1], '#2a9ab8');
  tratto(x, 14, 5, 30, 6, '#b8f4fa');
  poligono(x, [[25, 35], [6, 47], [12, 49], [19, 44], [15, 52], [21, 52], [31, 39]], '#1a7a4a');                   // la coda a forbice
  ellisse(x, 37, 33, 15, 8, '#2fbf6a', -0.45); ellisse(x, 35, 31, 10, 4, '#6ae08a', -0.45);                      // il corpo verde
  ellisse(x, 40, 37, 10, 3.5, '#b8f0c8', -0.45);                                                                    // la pancia
  ellisse(x, 53, 22, 7, 6.5, '#28c8a0'); ellisse(x, 52, 19, 4, 2, '#8af4d8');                                       // la testa
  poligono(x, [[47, 26], [57, 25], [55, 31], [46, 31]], '#e8308a'); R(x, 50, 27, 4, 1, '#ff8ac8');                 // la gola
  R(x, 54, 20, 2, 2, '#1b1426'); R(x, 54, 20, 1, 1, '#ffffff');                                                     // l'occhio
  tratto(x, 59, 23, 80, 29, '#1b1426'); tratto(x, 59, 22, 66, 24, '#1b1426');                                      // il becco
  return contorna(c);
}
/* l'heliconia: lo stelo, le brattee rosse a zig-zag con l'orlo giallo e la punta verde, le foglie larghe */
function heliconia() {
  const [c, x] = tela(42, 66);
  poligono(x, [[20, 65], [2, 40], [7, 38], [21, 58]], '#3a9a3a'); poligono(x, [[22, 65], [40, 44], [35, 42], [21, 58]], '#2e8a2e');
  tratto(x, 20, 64, 5, 40, '#5ab84a'); tratto(x, 22, 64, 37, 44, '#4aa83a');
  R(x, 20, 5, 2, 60, '#2e7a2a');
  for (let k = 0; k < 5; k++) {
    const y = 6 + k * 9, s = k % 2 ? -1 : 1, tip = [21 + s * 17, y - 3];
    poligono(x, [[21, y + 1], tip, [21 + s * 13, y + 4], [21, y + 10]], '#e8302a');
    poligono(x, [[21, y + 5], [21 + s * 13, y + 4], [21, y + 10]], '#b81c26');
    tratto(x, 21, y + 1, tip[0], tip[1], '#ffd23f'); R(x, tip[0] - (s > 0 ? 2 : 0), tip[1], 3, 2, '#7ad84a');
  }
  return contorna(c);
}
/* le lettere grosse (una parola, una volta sola): a blocchi, un po' saltellanti, il giallo che scende all'arancione e al
   rosso, la luce bianca sugli spigoli, la riga rosa in mezzo, l'ombra 3D viola */
function letteroni(parola) {
  const B = 4, passo = 5 * B + 4, n = parola.length, W = n * passo + 12, Hh = 7 * B + 14, [c, x] = tela(W, Hh);
  const M = new Uint8Array(W * Hh), Y = new Float32Array(W * Hh), salta = [1, -1, 2, 0, -2, 1, -1, 2];
  [...parola].forEach((ch, k) => {
    const g = GLIFI[ch]; if (!g) return;
    const x0 = 4 + k * passo, y0 = 5 + salta[k % salta.length];
    for (let r = 0; r < 7; r++) for (let q = 0; q < 5; q++) if (g[r][q] === '1') for (let dy = 0; dy < B; dy++) for (let dx = 0; dx < B; dx++) {
      const i = x0 + q * B + dx, j = y0 + r * B + dy; M[j * W + i] = 1; Y[j * W + i] = (r * B + dy) / (7 * B);
    }
  });
  for (let d = 4; d >= 1; d--) for (let j = 0; j < Hh - d; j++) for (let i = 0; i < W - d; i++) if (M[j * W + i] && !M[(j + d) * W + i + d]) R(x, i + d, j + d, 1, 1, d > 2 ? '#2a1240' : '#4a2a78');
  const GR = ['#fff27a', '#ffe04a', '#ffc83a', '#f9a02a', '#f97a2a', '#f0502a', '#d8302a'];
  for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) if (M[j * W + i]) {
    const h = Y[j * W + i], luce = !M[(j - 1) * W + i] || !M[j * W + i - 1];
    R(x, i, j, 1, 1, luce ? '#fffbe8' : h > 0.42 && h < 0.5 ? '#f0509a' : GR[Math.min(6, Math.floor(h * 7))]);
  }
  return contorna(c);
}
/* un fiore (per i capelli e i prati): il girasole, l'ibisco rosa, il fiore arancione */
function fiore(x, cx, cy, tipo, r = 5) {
  if (tipo === 'sole') { for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; ellisse(x, cx + Math.cos(a) * r * 0.75, cy + Math.sin(a) * r * 0.75, r * 0.42, r * 0.42, k % 2 ? '#ffd23f' : '#f9b52a'); } ellisse(x, cx, cy, r * 0.5, r * 0.5, '#6a3a1a'); R(x, cx - 1, cy - 1, 1, 1, '#9a5a2a'); return; }
  const [a, b, m] = tipo === 'rosa' ? ['#f0509a', '#c8287a', '#ffe04a'] : ['#f9902a', '#e8602a', '#fff27a'];
  for (let k = 0; k < 5; k++) { const an = k / 5 * 6.283 - 1.57; ellisse(x, cx + Math.cos(an) * r * 0.55, cy + Math.sin(an) * r * 0.55, r * 0.55, r * 0.55, a); }
  ellisse(x, cx, cy, r * 0.4, r * 0.4, b); R(x, cx, cy - 2, 1, 2, m); R(x, cx + 1, cy - 3, 1, 1, m);
}
/* la faccia, al centro: la donna coi capelli ricci pieni di fiori, gli occhi chiusi con l'ombretto turchese, le labbra
   rosse, gli orecchini d'oro, il collare di chaquiras sulla blusa turchese */
function faccia() {
  const W = 116, Hh = 68, [c, x] = tela(W, Hh), cx = 58;
  poligono(x, [[18, 68], [28, 58], [46, 54], [70, 54], [88, 58], [98, 68]], '#2fb8c8');                             // la blusa
  for (let i = 22; i < 95; i += 6) R(x, i, 64 + (i % 4), 3, 1, '#8ae8f0');
  ellisse(x, cx, 30, 32, 30, '#2a1a30');                                                                            // i capelli
  for (let k = 0; k < 140; k++) { const a = h2(k, 5) * 6.283, r = Math.sqrt(h2(5, k)) * 29; R(x, Math.round(cx + Math.cos(a) * r), Math.round(30 + Math.sin(a) * r * 0.95), 2, 1, k % 3 ? '#4a2a5a' : '#140c1c'); }
  for (const [fx, fy, t, r] of [[33, 9, 'sole', 6], [46, 3, 'rosa', 5], [58, 1, 'sole', 6], [71, 3, 'rosa', 5], [83, 9, 'sole', 6], [28, 23, 'arancio', 5], [88, 23, 'arancio', 5], [39, 5, 'arancio', 3], [77, 5, 'arancio', 3]]) {
    ellisse(x, fx + 4, fy + 3, 3, 1.5, '#3a9a3a', 0.6); fiore(x, fx, fy, t, r);
  }
  R(x, cx - 8, 50, 17, 10, '#8a4a24'); R(x, cx - 8, 50, 5, 10, '#9a5a2e');                                         // il collo
  for (let row = 0; row < 3; row++) for (let i = cx - 22; i <= cx + 22; i++) {                                     // il collare di chaquiras
    const y = Math.round(55 + row * 2 + (i - cx) * (i - cx) / 70);
    R(x, i, y, 1, 2, ['#e8302a', '#ffd23f', '#2a6ad8', '#ffffff', '#1b1426', '#3ab84a'][(Math.floor((i - cx + 30) / 2) + row * 2) % 6]);
  }
  ellisse(x, cx - 16, 37, 2.5, 4, '#8a4a24'); ellisse(x, cx + 16, 37, 2.5, 4, '#7a4020');                            // le orecchie
  ellisse(x, cx, 33, 15.5, 19, '#a8602e'); ellisse(x, cx - 4, 31, 11, 15, '#b87040');                               // la faccia, la luce da sinistra
  ellisse(x, cx - 9, 40, 3, 2, '#c8584a'); ellisse(x, cx + 9, 40, 3, 2, '#a84a3a');                                 // le guance
  ellisse(x, cx - 7, 29.5, 3.5, 1.6, '#2a9ab8'); ellisse(x, cx + 7, 29.5, 3.5, 1.6, '#2a9ab8');                     // l'ombretto
  for (const s of [-1, 1]) {                                                                                         // gli occhi chiusi: la riga delle ciglia, le ciglia, le sopracciglia
    const ex = cx + s * 7;
    R(x, ex - 4, 30, 1, 1, '#1b1426'); R(x, ex - 3, 31, 7, 1, '#1b1426'); R(x, ex + 4, 30, 1, 1, '#1b1426');
    for (const d of [-3, -1, 1, 3]) R(x, ex + d, 32, 1, 1, '#1b1426');
    tratto(x, ex - 4, 25, ex + 3, 24, '#1b1426');
  }
  R(x, cx, 32, 1, 8, '#8a4a24'); R(x, cx - 2, 40, 2, 1, '#5a2a14'); R(x, cx + 2, 40, 2, 1, '#5a2a14'); R(x, cx - 1, 39, 2, 1, '#c88a5a');   // il naso
  poligono(x, [[cx - 6, 45], [cx, 44], [cx + 6, 45], [cx, 46]], '#8a1a3a'); ellisse(x, cx, 47, 5, 1.6, '#c83a5a'); R(x, cx - 2, 47, 2, 1, '#f07a8a');   // le labbra
  for (const s of [-1, 1]) for (let a = 0; a < 16; a++) { const an = a / 16 * 6.283; R(x, Math.round(cx + s * 16 + Math.cos(an) * 3), Math.round(45 + Math.sin(an) * 3.4), 1, 1, a < 8 ? '#ffd23f' : '#f9a02a'); }   // gli orecchini d'oro
  return contorna(c);
}
/* il tucano sul ramo: nero, il petto giallo chiaro, l'occhio azzurro, il becco enorme giallo e arancione con la punta rossa */
function tucano() {
  const [c, x] = tela(58, 48);
  tratto(x, 0, 42, 57, 37, '#6a4a2a', 3); for (const [a, b] of [[8, 38], [44, 35], [52, 34]]) ellisse(x, a, b, 3, 1.5, '#3a9a3a', -0.4);   // il ramo, le foglie
  poligono(x, [[10, 30], [5, 46], [11, 47], [17, 34]], '#1e1e24');                                                  // la coda
  ellisse(x, 17, 27, 9, 13, '#26262e', 0.15); ellisse(x, 15, 24, 4, 8, '#3a3a46', 0.15);                           // il corpo
  R(x, 13, 37, 6, 3, '#e8302a');                                                                                    // il rosso sotto la coda
  ellisse(x, 23, 19, 6, 7, '#fff2b0'); R(x, 18, 25, 10, 1, '#e8302a');                                             // il petto
  ellisse(x, 21, 11, 7, 6.5, '#26262e');                                                                            // la testa
  ellisse(x, 25, 10, 2.5, 2.5, '#3ab8f0'); R(x, 25, 10, 1, 1, '#1b1426');                                          // l'occhio
  poligono(x, [[28, 6], [52, 10], [54, 13], [47, 16], [28, 16]], '#f9902a'); poligono(x, [[28, 6], [52, 10], [50, 11], [28, 10]], '#ffd23f');   // il becco
  tratto(x, 28, 6, 50, 9, '#3ab84a'); poligono(x, [[47, 10], [54, 13], [47, 16]], '#e8302a'); tratto(x, 28, 12, 51, 13, '#1b1426');
  R(x, 15, 38, 2, 3, '#5a8ab8'); R(x, 20, 38, 2, 3, '#5a8ab8');                                                    // le zampe
  return contorna(c);
}
/* l'orchidea (la Cattleya, la flor de mayo): i sepali stretti lilla, i petali larghi rosa, il labello viola con la gola gialla */
function orquidea() {
  const [c, x] = tela(48, 48);
  poligono(x, [[22, 47], [8, 34], [12, 33], [24, 42]], '#3a9a3a'); poligono(x, [[26, 47], [42, 36], [38, 34], [24, 42]], '#2e8a2e'); R(x, 23, 30, 2, 17, '#2e7a2a');
  ellisse(x, 24, 9, 3.5, 9, '#d8a0e8'); ellisse(x, 13, 27, 3.5, 9, '#d8a0e8', 1.0); ellisse(x, 35, 27, 3.5, 9, '#d8a0e8', -1.0);   // i sepali
  ellisse(x, 13, 16, 10, 6.5, '#e070c8', -0.5); ellisse(x, 35, 16, 10, 6.5, '#e070c8', 0.5);                     // i petali
  ellisse(x, 11, 15, 6, 3, '#f0a0e0', -0.5); ellisse(x, 37, 15, 6, 3, '#f0a0e0', 0.5);
  ellisse(x, 24, 24, 7.5, 8, '#a8185a'); ellisse(x, 24, 26, 5.5, 5, '#c82a7a'); ellisse(x, 24, 20, 3, 4, '#ffd23f'); R(x, 23, 18, 2, 3, '#ffffff');   // il labello
  return contorna(c);
}
/* la guacamaya in volo verso destra: rossa, le ali col giallo e il blu, la coda lunga, la faccia bianca e il becco a uncino */
function guacamaya() {
  const [c, x] = tela(70, 52);
  poligono(x, [[31, 30], [2, 45], [5, 49], [34, 35]], '#c8202a'); tratto(x, 29, 32, 6, 46, '#2a6ad8');            // la coda
  poligono(x, [[37, 24], [31, 4], [41, 2], [49, 22]], '#1f4aa8');                                                  // l'ala di là
  ellisse(x, 39, 29, 13, 7, '#e8302a', -0.2); ellisse(x, 37, 27, 8, 3, '#ff5a4a', -0.2);                         // il corpo
  poligono(x, [[34, 27], [9, 7], [18, 3], [31, 10], [47, 23]], '#2a6ad8');                                         // l'ala di qua: blu in punta,
  poligono(x, [[35, 27], [19, 12], [26, 8], [47, 23]], '#ffd23f');                                                 // il giallo,
  poligono(x, [[37, 27], [28, 17], [33, 14], [47, 24]], '#e8302a'); tratto(x, 10, 6, 18, 4, '#5a9ae8');          // il rosso vicino al corpo
  ellisse(x, 54, 21, 6, 5.5, '#e8302a'); ellisse(x, 56, 22, 3, 2.5, '#f4f0ea'); R(x, 56, 21, 1, 1, '#1b1426');     // la testa, la faccia bianca
  poligono(x, [[59, 18], [65, 19], [65, 25], [62, 23], [59, 23]], '#e8e4d8'); R(x, 59, 23, 3, 2, '#1b1426');       // il becco
  return contorna(c);
}
/* la mariposa amarilla (k: la posa delle ali; grande: il doppio) */
function mariposa(k = 0, grande = false) {
  const s = grande ? 2 : 1, [c, x] = tela(12 * s + 2, 10 * s + 2), alte = k % 2 === 0;
  for (const d of [-1, 1]) {
    ellisse(x, (6 + d * 3) * s + 1, (alte ? 3.5 : 4.5) * s + 1, 3 * s, (alte ? 3 : 2.2) * s, '#ffd23f', d * 0.5);
    ellisse(x, (6 + d * 2.5) * s + 1, 7 * s + 1, 2 * s, 1.8 * s, '#f9b52a', d * 0.3);
    R(x, (6 + d * 4.5) * s + 1, (alte ? 1.5 : 3) * s + 1, s, s, '#e8602a');
  }
  R(x, 6 * s + 1, 2 * s + 1, s, 7 * s, '#1b1426'); R(x, 5 * s + 1, s, 1, 2, '#1b1426'); R(x, 7 * s + 1, s, 1, 2, '#1b1426');
  return contorna(c);
}
/* la fascia a triangoli in fondo al murale (come un tessuto: rosso, giallo, turchese, viola) */
function tessuto(x, u0, w, H) {
  const C = ['#e8302a', '#ffd23f', '#2fb8c8', '#8a3ab8', '#f9902a', '#3ab84a'];
  R(x, u0, 0, w, H, '#1b1426');
  for (let i = 0; i < w; i++) for (let j = 0; j < H; j++) {
    const fila = Math.floor(j / 11), v = j % 11, k = Math.floor((i + fila * 6) / 12), t = (i + fila * 6) % 12, su = Math.abs(t - 6) <= v * 0.6;
    R(x, u0 + i, j, 1, 1, v === 0 ? '#1b1426' : su ? C[(k + fila) % C.length] : C[(k + fila + 3) % C.length]);
  }
}
/* il murale intero, dipinto una volta (largo W, alto H = la parte dipinta del muro), la faccia centrata in uF */
function murale(W, H, uF) {
  const [c, x] = tela(W, H), img = x.createImageData(W, H), D = img.data;
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  // i raggi del sole (al centro, dietro la faccia): il colore cambia lungo il muro (l'alba a sinistra, la sera a destra)
  const STOP = [[0, '#f06a2a'], [0.25, '#f0509a'], [0.5, '#f9a82a'], [0.64, '#f0608a'], [0.8, '#9a3ab8'], [1, '#2f4ac8']].map(([k, h]) => [k * W, hex(h)]);
  const tinta = (u) => { let i = 0; while (i < STOP.length - 2 && u > STOP[i + 1][0]) i++; const [a, A] = STOP[i], [b, B] = STOP[i + 1], t = Math.min(1, Math.max(0, (u - a) / (b - a))); return A.map((v, k) => v + (B[k] - v) * t); };
  const vS = 30, SOLE = 40;
  // la montagna con le case della comuna, lungo tutto il muro (in basso)
  const monte = (u) => H - Math.round(13 + 6 * Math.sin(u / 83) + 4 * Math.sin(u / 31 + 1.3) + 2 * Math.sin(u / 13));
  for (let v = 0; v < H; v++) for (let u = 0; u < W; u++) {
    const i = (v * W + u) * 4, du = u - uF, dv = v - vS, r = Math.hypot(du, dv);
    let col;
    if (r < SOLE) col = hex(r < SOLE - 10 ? '#ffe680' : r < SOLE - 4 ? '#ffd23f' : '#f9a02a');
    else if (r < SOLE + 2) col = hex('#e8602a');
    else {
      const th = Math.atan2(dv, du * 0.2), raggio = Math.floor((th + Math.PI) / (Math.PI / 13)) % 2, t = tinta(u);
      col = raggio ? t.map((q) => q + (255 - q) * 0.22) : t;
    }
    if (v >= monte(u)) col = hex(v === monte(u) ? '#3aa85a' : (u + v) % 7 === 0 ? '#1a4a32' : '#1e5a3a');
    D[i] = col[0]; D[i + 1] = col[1]; D[i + 2] = col[2]; D[i + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  // le case della comuna, una sull'altra su per la montagna: file dall'alto (lontane) in giù (vicine, davanti), larghe e
  // alte a caso, il mattone e i colori, il lato in ombra, il tetto di teja o il tanque dell'acqua, le finestre (qualcuna
  // accesa) e le porte; qualche albero in mezzo
  const CASE = ['#c8643a', '#b8542e', '#e8a8b8', '#f0d080', '#a8d8c0', '#b8c8f0', '#f4f0ea', '#e8473c', '#2f9ad6', '#f9902a'];
  for (let r = 8; r >= 0; r--) {
    const vb = H - 3 * r;
    for (let u = Math.floor(h2(r, 41) * 7); u < W - 4;) {
      const w = 4 + Math.floor(h2(u, r + 31) * 5), hh = 4 + Math.floor(h2(r + 31, u) * 4), top = vb - hh, q = h2(u, r + 21);
      if (top < Math.max(monte(u), monte(u + w - 1)) - 1) { u += w; continue; }
      if (q < 0.1) { ellisse(x, u + w / 2, top + 2, w / 2 + 0.5, 3, q < 0.05 ? '#2e8a3a' : '#3aa84a'); u += w; continue; }
      const col = CASE[Math.floor(h2(r, u) * CASE.length)];
      R(x, u, top, w, hh, col); R(x, u + w - 1, top, 1, hh, tono(col, 0.75));
      if (q < 0.55) R(x, u, top, w, 1, '#8a3a2a'); else if (q < 0.7) { R(x, u + 1, top - 2, 2, 2, '#f4f0ea'); R(x, u + 1, top - 2, 2, 1, '#2f6ad0'); }   // la teja, o il tanque
      const fin = (i) => (h2(u + i, r) < 0.25 ? '#ffe680' : '#2a2438');
      if (w >= 6) { R(x, u + 1, top + 2, 2, 1, fin(1)); R(x, u + w - 3, top + 2, 1, 1, fin(2)); } else R(x, u + 1 + Math.floor(q * 2), top + 2, 1, 1, fin(1));
      if (hh >= 6 && h2(r, u + 7) < 0.5) R(x, u + w - 3, top + hh - 2, 1, 2, '#3a2a24');                              // la porta
      u += w;
    }
  }
  // il metrocable sopra le case, a destra: le torri, il cavo, le cabine rosse
  const [c0, c1] = [uF + 170, uF + 620], cav = (u) => 14 + (u - c0) * 10 / (c1 - c0) + 6 * Math.sin((u - c0) / (c1 - c0) * Math.PI);
  for (const t of [c0, c1]) { const top = Math.round(cav(t)) - 1; for (let v = top; v < H; v++) { R(x, t - 2, v, 1, 1, '#3a3e48'); R(x, t + 2, v, 1, 1, '#3a3e48'); if ((v - top) % 4 === 0) R(x, t - 2, v, 5, 1, '#5a606c'); } R(x, t - 4, top, 9, 2, '#5a606c'); }
  for (let u = c0; u <= c1; u++) R(x, u, Math.round(cav(u)), 1, 1, '#1b1426');
  for (let u = c0 + 40; u < c1 - 20; u += 74) { const v = Math.round(cav(u)); R(x, u, v, 1, 4, '#1b1426'); R(x, u - 4, v + 4, 9, 7, '#1b1426'); R(x, u - 3, v + 5, 7, 5, '#e8302a'); R(x, u - 2, v + 6, 5, 2, '#bfe4f4'); R(x, u - 3, v + 5, 7, 1, '#ff6a5a'); }
  // le figure, da sinistra
  const posa = (img, u, v) => x.drawImage(img, Math.round(u), Math.round(v));
  posa(heliconia(), 150, H - 64); posa(colibri(), 70, 2);
  posa(letteroni('GUAYABAL'), 250, 8);
  posa(orquidea(), uF - 340, H - 50);
  for (const [du, dv, k, g] of [[-430, 30, 0, false], [-280, 6, 1, true], [-230, 26, 0, false], [-190, 12, 1, false], [-150, 30, 0, true], [-110, 8, 1, false], [-85, 40, 0, false]]) posa(mariposa(k, g), uF + du, dv);
  posa(faccia(), uF - 58, H - 66);
  posa(tucano(), uF + 300, H - 52);
  for (const [du, dv, k, g] of [[90, 10, 1, false], [120, 34, 0, true], [430, 10, 0, false], [470, 30, 1, true], [520, 16, 0, false]]) posa(mariposa(k, g), uF + du, dv);
  for (const [du, t, r] of [[560, 'sole', 8], [586, 'rosa', 6], [610, 'sole', 7], [640, 'arancio', 7], [668, 'rosa', 8], [700, 'sole', 6]]) {   // i fiori grandi sulla montagna
    const fu = uF + du, fv = H - 12 - Math.round(4 * Math.sin(du));
    R(x, fu, fv, 1, H - fv, '#2e7a2a'); ellisse(x, fu - 3, fv + 6, 3, 1.5, '#3a9a3a', 0.5); ellisse(x, fu + 3, fv + 9, 3, 1.5, '#3a9a3a', -0.5); fiore(x, fu, fv, t, r);
  }
  posa(specchio(guacamaya()), uF + 590, 4);
  tessuto(x, W - 70, 70, H);
  return c;
}
/* il fotografo di strada: la macchina sul treppiede col panno nero, il cartello FOTOS (lui lo mette la scena) */
function treppiede() {
  const [c, x] = tela(42, 30);
  for (const [a, b] of [[8, 29], [14, 29], [11, 29]]) for (let k = 0; k < 14; k++) R(x, Math.round(11 + (a - 11) * k / 14), 15 + k, 1, 1, '#5a3a24');
  R(x, 6, 7, 12, 9, '#1b1b22'); R(x, 7, 8, 10, 7, '#3a3a40'); R(x, 17, 10, 3, 4, '#c8ccd4'); R(x, 18, 11, 1, 2, '#2a3448');           // la macchina, l'obiettivo
  R(x, 3, 6, 6, 12, '#14141a');                                                                                                    // il panno nero
  R(x, 22, 13, 19, 8, '#f4f0ea'); scrivi(x, 'FOTO', 24, 14, '#c8282e'); R(x, 31, 21, 1, 9, '#7a5228');                             // il cartello
  return contorna(c);
}

/* ── i lavori del Metroplús ── */
/* la rete verde dello spartitraffico: la polisombra tesa sui paletti di ferro, un po' trasparente, le fascette */
function recinto(ctx, a, b) {
  const y0 = 92, y1 = 106;
  for (let xx = a; xx < b; xx++) {
    R(ctx, xx, y0, 1, y1 - y0, (xx + Math.floor(xx / 3)) % 3 === 0 ? 'rgba(30,90,46,0.92)' : 'rgba(46,112,58,0.82)');
    if ((xx & 3) === 0) R(ctx, xx, y0 + 4, 1, 1, '#1e5a2e');
  }
  R(ctx, a, y0, b - a, 1, '#1b4a26'); R(ctx, a, y1 - 1, b - a, 1, '#1b4a26');
  for (let xx = Math.ceil(a / 32) * 32; xx < b; xx += 32) { R(ctx, xx, y0 - 2, 2, y1 - y0 + 4, '#5a606c'); R(ctx, xx, y0 - 2, 1, y1 - y0 + 4, '#8a909c'); }
}
/* il cartello dei lavori: bianco e arancione, OBRA METROPLUS, su due paletti */
function cartelloObra() {
  const [c, x] = tela(52, 26);
  R(x, 8, 14, 2, 12, '#5a606c'); R(x, 42, 14, 2, 12, '#5a606c');
  R(x, 0, 0, 52, 15, '#f4f0ea'); R(x, 0, 0, 52, 3, '#f06a14'); R(x, 0, 12, 52, 3, '#f06a14');
  scritta(x, 'OBRA', 18, 3, '#1b1426'); scritta(x, 'METROPLUS', 7, 8, '#2a9a3a');
  return contorna(c);
}
/* l'escavatrice gialla dietro la rete: il carro coi cingoli, la cabina, il braccio piegato e la benna */
function escavatrice(seme) {
  const [c, x] = tela(58, 40), giallo = '#f2b81a', ombra = '#b08410';
  R(x, 6, 32, 34, 7, '#2a2a30'); for (let k = 8; k < 38; k += 4) R(x, k, 33, 2, 5, '#4a4a52');               // i cingoli
  R(x, 4, 20, 30, 12, giallo); R(x, 4, 20, 30, 1, '#ffd84a'); R(x, 4, 30, 30, 2, ombra);                        // il corpo
  R(x, 20, 10, 13, 12, giallo); R(x, 22, 12, 9, 7, '#2a3448'); R(x, 23, 12, 7, 2, '#6a8cb0');                    // la cabina
  for (let k = 0; k < 14; k++) R(x, 32 + k, 18 - Math.round(k * 0.8), 3, 3, giallo);                            // il braccio che sale
  for (let k = 0; k < 12; k++) R(x, 46 + Math.round(k * 0.3), 7 + k, 3, 2, ombra);                              // l'avambraccio che scende
  R(x, 46, 19, 9, 6, '#5a5a62'); R(x, 46, 24, 9, 1, '#3a3a40');                                                 // la benna
  if (h2(seme, 3) < 0.5) R(x, 4, 22, 10, 3, '#1b1426');
  return contorna(c);
}
/* i tubi di cemento accatastati */
function tubi(ctx, x0, y) {
  for (const [dx, dy] of [[0, 0], [11, 0], [5, -9]]) {
    R(ctx, x0 + dx - 1, y + dy - 11, 12, 12, CONTORNO); R(ctx, x0 + dx, y + dy - 10, 10, 10, '#b8b2a6'); R(ctx, x0 + dx + 3, y + dy - 7, 4, 4, '#3a3a40'); R(ctx, x0 + dx, y + dy - 10, 10, 1, '#d8d2c6');
  }
}
/* il palo della luce di cemento coi cavi: il traverso, gli isolatori, il trasformatore, il rotolo di cavo appeso */
function poste(ctx, x, terra, seme) {
  const h = 70;
  R(ctx, x, terra - h, 3, h, '#a8a498'); R(ctx, x, terra - h, 1, h, '#c8c4b8'); R(ctx, x + 2, terra - h, 1, h, '#7a766c');
  R(ctx, x - 9, terra - h + 4, 21, 2, '#6a6660'); for (const k of [-8, -3, 5, 10]) R(ctx, x + k, terra - h + 2, 1, 2, '#e8e4dc');
  if (h2(seme, 1) < 0.5) { R(ctx, x + 3, terra - h + 12, 7, 10, '#7a8088'); R(ctx, x + 3, terra - h + 12, 7, 1, '#9aa0a8'); }
  if (h2(seme, 2) < 0.5) for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; R(ctx, x + 1 + Math.round(Math.cos(a) * 3), terra - h + 30 + Math.round(Math.sin(a) * 3), 1, 1, '#1b1b22'); }   // il rotolo di cavo, appeso al palo
  R(ctx, x - 2, terra - 2, 7, 2, '#7a766c');
}
const filo = (ctx, x0, y0, x1, y1, cala, col) => {
  const n = Math.max(2, Math.round(Math.abs(x1 - x0)));
  ctx.fillStyle = col;
  for (let k = 0; k <= n; k++) { const u = k / n; ctx.fillRect(Math.round(x0 + (x1 - x0) * u), Math.round(y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * cala), 1, 1); }
};

/* la strada che sale e scende: la quota (px in su) per tratti dritti tra i punti [x, quota]; fuori dai punti, 0 */
export function profilo(quote) {
  const Q = [...quote].sort((a, b) => a[0] - b[0]);
  const tratto = (x) => { for (let i = 0; i < Q.length - 1; i++) if (x >= Q[i][0] && x < Q[i + 1][0]) return i; return -1; };
  const quota = (x) => { const i = tratto(x); if (i < 0) return 0; const [a, ha] = Q[i], [b, hb] = Q[i + 1]; return ha + (hb - ha) * (x - a) / (b - a); };
  const pend = (x) => { const i = tratto(x); if (i < 0) return 0; const [a, ha] = Q[i], [b, hb] = Q[i + 1]; return (hb - ha) / (b - a); };
  return { quota, pend, angolo: (x) => Math.atan(pend(x)) * 180 / Math.PI };
}

/* la bahía davanti alle officine (M.bahia: { giu, rampa }): il cordolo di qua rientra nel marciapiede di giu px, con le
   punte inclinate lunghe rampa px. rientro(M) → (x) => quanto più giù è lì la corsia 3 (0 fuori dalle bahías) */
export function rientro(M) {
  const B = M.bahia || { giu: 0, rampa: 1 }, baie = (M.sezioni || []).flatMap((s) => s.baie || []);
  return (x) => { for (const [p, q] of baie) if (x > p && x < q) return B.giu * Math.min(1, (x - p) / B.rampa, (q - x) / B.rampa); return 0; };
}

export function creaScenario(LV) {
  const M = LV.moto, Y0 = M.y, GATE = M.cancello, FINE = M.fine, PARCO = M.parco;
  const yC = (k) => Y0 + M.corsie[k];
  const PIEDI = 79, SU = Y0 - 9, GIU = yC(3) + 3, MEZZO_SU = 101;          // i piedi dei palazzi, la nostra strada da SU a GIU
  const PERNO = GIU - 5, SBARRA = [28, PERNO - SU - 2];                    // la talanquera: il perno di qua, la sbarra fino di là
  const sezioni = M.sezioni;
  const ciclovie = sezioni.flatMap((s) => s.ciclovia), aperture = sezioni.flatMap((s) => s.aperture);
  const inCiclo = (x) => ciclovie.some(([p, q]) => x >= p && x < q), aperta = (x) => aperture.some(([p, q]) => x >= p && x < q);
  const baie = sezioni.flatMap((s) => s.baie || []), inBaia = (x) => baie.some(([p, q]) => x >= p && x < q);   // la bahía davanti alle officine (corsia 3)
  const giuBaia = rientro(M), BA = M.bahia || { giu: 0, rampa: 1, posto: 52 };   // (lì il cordolo rientra: le macchine ferme stanno nella bahía, fuori dalle corsie)
  const larghe = sezioni.flatMap((s) => s.larghe || []), inLarga = (x) => larghe.some(([p, q]) => x >= p && x < q) && !sullaLoma(x, x);   // la strada larga: la corsia 3 è una corsia
  const lontano = [], vicino = [], dietro = [];                             // dietro: per terra giù in strada, dietro la strada che sale (si dipinge prima di lei)
  const { quota } = profilo(M.quote || []);
  const lome = M.lome || [];                                                 // [{ inizio, cima0, cima1, fine, alto }]
  const sullaLoma = (a, b) => lome.some((l) => b > l.inizio - 6 && a < l.fine + 6);
  // un pezzo nella lista: ancora = la x dove poggia (si alza con la strada lì); null = si arrangia da solo con le quote
  const metti = (lista, x0, x1, f, ancora = (x0 + x1) / 2) => lista.push({ x0, x1, f, ancora });
  const pezzo = (lista, c, x, terra, ancora) => metti(lista, x, x + c.width, (ctx) => ctx.drawImage(c, x, terra - c.height), ancora ?? x + c.width / 2);

  // ── i palazzi di là: dal parco in fondo all'avenida, una facciata accanto all'altra
  const TALLERES = ['TALLER AUTOMOTRIZ', 'MECANICA', 'BATERIAS', 'LLANTAS', 'LUJOS', 'RECTIFICADORA', 'AUTOPARTES', 'LUBRICANTES', 'PINTUEXPRESS', 'SINCRONIZACION'];
  const BODEGAS = ['TEXTILES', 'DISTRIBUIDORA', 'ALUMINIOS', 'EMPAQUES', 'BODEGA 12', 'FRIGORIFICO', 'MADERAS', 'PLASTICOS'];
  const NEGOZI = [['PANADERIA', '#c8782e'], ['DROGUERIA', '#2a9a3a'], ['MINUTOS', '#2f6ad0'], ['FERRETERIA', '#c8282e'], ['ASADERO', '#e8742a'], ['RESTAURANTE', '#8a3a6a'], ['CACHARRERIA', '#3a7ab0']];
  const TINTE = ['#e8a8b8', '#a8d8c0', '#f0d080', '#b8c8f0', '#f0b890', '#d0e8a0'];
  const tienda0 = sezioni.map((s) => s.arte.tienda).filter(Boolean);
  const murali = sezioni.filter((s) => s.arte.murale).map((s) => [s.x0 + s.arte.murale[0], s.x0 + s.arte.murale[1]]);
  const fotografi = sezioni.filter((s) => s.foto).map((s) => s.foto.x);
  const insegne = Object.fromEntries(sezioni.filter((s) => s.arte.tienda).map((s) => [s.arte.tienda, s.arte.insegna || ['TIENDA DONDE CHUCHO', '#f0c84a']]));
  const obras = sezioni.filter((s) => s.arte.obras).map((s) => [s.x0 + 200, s.x1 - 600]), inObra = (x) => obras.some(([p, q]) => x >= p && x < q);   // i lavori del Metroplús sullo spartitraffico
  const cruci = sezioni.flatMap((s) => s.arte.cruce || []);
  // i tratti aperti (richiesta dell'utente, 2026-11-29): di là niente palazzi, e dietro si vede lo sfondo del gioco (le
  // Ande e la città di arte/sfondo.js: gli strati approvati, solo scoperti, pixel 1:1); per terra solo cose basse e sottili
  const aperti = sezioni.flatMap((s) => (s.arte.aperti || []).map(([p, q, tipo]) => [s.x0 + p, s.x0 + q, tipo]));
  const inAperto = (x) => aperti.some(([p, q]) => x >= p && x < q);
  const paraderi = sezioni.flatMap((s) => s.paraderi || []), inParadero = (x) => paraderi.some(([p, q]) => x >= p && x < q);   // le fermate delle busetas (corsia 3)
  const US = M.uscita || null;                                               // l'uscita verso Las Palmas, in fondo all'avenida
  let x = PARCO + 30, n = 0;
  while (x < FINE + 400) {
    n++;
    if (n > 20000) break;
    const t = tienda0.find((q) => q - 42 >= x - 30 && q < x + 130);          // (ognuna una volta: dopo, x è già oltre)
    if (t) { const c = tienda(84, ...insegne[t]); pezzo(lontano, c, t - 42, PIEDI); x = t + 46; continue; }
    const cr = cruci.find(([q]) => q - 30 >= x - 30 && q < x + 90);
    if (cr) { cartelloCalle(cr[0], cr[1]); x = cr[0] + 44; continue; }
    // la loma: ai due piedi le torri alte di mattoni, per terra (da su per la salita, e dalla cresta in volo, si vedono
    // dall'alto); sulla loma niente palazzi né case: il muretto con la ringhiera, e dietro lo sfondo
    const ap = aperti.find(([p, q]) => x + 60 > p && x < q);
    if (ap) {                                                                // un tratto aperto: fino a lì un palazzo, poi niente
      const [p, q, tipo] = ap, a = Math.max(x, p - 2);
      if (a > x + 12) { const c = palazzo(a - x, 3, n, NEGOZI[n % NEGOZI.length]); pezzo(lontano, c, x, PIEDI); }
      tratto(p, q, tipo); x = q + 2; continue;
    }
    const mur = murali.find(([p, q]) => x + 60 > p && x < q);
    if (mur) {                                                               // il murale: il muro di contenimento coi pannelli
      const [p, q] = mur, a = Math.max(x, p - 2);
      if (a > x + 12) { const c = palazzo(a - x, 3, n, NEGOZI[n % NEGOZI.length]); pezzo(lontano, c, x, PIEDI); }
      muroMurale(a, q); x = q + 2; continue;
    }
    const torri = lome.find((l) => x + 80 > l.inizio - 460 && x < l.fine + 420);   // (da qui: anche se ci manca poco)
    if (torri) {
      if (x >= torri.inizio - 2 && x < torri.fine + 2) { x = torri.fine + 2; continue; }
      const fine = x < torri.inizio ? torri.inizio - 2 : torri.fine + 420;
      let w = Math.min(fine - x, 52 + Math.floor(h2(n, 3) * 22));
      if (fine - x - w < 26) w = fine - x;                                   // (l'ultimo pezzo: la torre arriva fino in fondo)
      if (w >= 12) pezzo(lontano, palazzo(w, 9 + Math.floor(h2(n, 4) * 3), n, NEGOZI[n % NEGOZI.length]), x, PIEDI);
      x += w; continue;
    }
    const s = h2(n, 77), zona = x < GATE ? 'barrio' : sezioni.some((q) => q.arte.talleres && x >= q.x0 && x < q.x1) ? 'talleres' : 'avenida';
    let c;
    if (zona === 'talleres') {                                                // los talleres: officine una dopo l'altra, qualche bodega e palazzo
      if (s < 0.68) { const nome = TALLERES[n % TALLERES.length]; c = taller(Math.max(56, largo(nome) + 14, 50 + Math.floor(h2(n, 2) * 30)), 30 + Math.floor(h2(n, 3) * 8), n, nome); }
      else if (s < 0.84) c = bodega(90 + Math.floor(h2(n, 2) * 50), 30 + Math.floor(h2(n, 3) * 12), n, BODEGAS[n % BODEGAS.length]);
      else c = palazzo(50 + Math.floor(h2(n, 3) * 20), 3 + Math.floor(h2(n, 4) * 2), n, NEGOZI[n % NEGOZI.length]);
    } else
    if (zona === 'barrio') c = s < 0.5 ? casa(44 + Math.floor(h2(n, 2) * 24), n, TINTE[n % TINTE.length], NEGOZI[n % NEGOZI.length]) : palazzo(48 + Math.floor(h2(n, 3) * 20), 2 + Math.floor(h2(n, 4) * 2), n, NEGOZI[(n + 3) % NEGOZI.length]);
    else if (s < 0.3) c = bodega(90 + Math.floor(h2(n, 2) * 70), 30 + Math.floor(h2(n, 3) * 14), n, BODEGAS[n % BODEGAS.length]);
    else if (s < 0.6) { const nome = TALLERES[n % TALLERES.length]; c = taller(Math.max(56, largo(nome) + 14, 50 + Math.floor(h2(n, 2) * 30)), 30 + Math.floor(h2(n, 3) * 8), n, nome); }
    else if (s < 0.82) c = palazzo(50 + Math.floor(h2(n, 3) * 26), 3 + Math.floor(h2(n, 4) * 3), n, NEGOZI[n % NEGOZI.length]);
    else if (s < 0.92) c = casa(46 + Math.floor(h2(n, 2) * 20), n, TINTE[n % TINTE.length], NEGOZI[(n + 1) % NEGOZI.length]);
    else c = lotto(40 + Math.floor(h2(n, 2) * 30), n);
    const lm2 = lome.find((l) => x + c.width > l.inizio - 460 && x < l.fine + 420);
    if (lm2) { const c2 = palazzo(lm2.inizio - 460 - x + 2, 7, n, NEGOZI[n % NEGOZI.length]); pezzo(lontano, c2, x, PIEDI); x = lm2.inizio - 458; continue; }   // (fino alle torri)
    const fermo = [...aperti, ...murali].find(([p]) => x + c.width > p - 2 && x < p - 2);   // (mai dentro un tratto aperto né sopra il murale: lì il palazzo finisce prima)
    if (fermo) { if (fermo[0] - 2 - x > 12) pezzo(lontano, palazzo(fermo[0] - 2 - x, 3, n, NEGOZI[n % NEGOZI.length]), x, PIEDI); x = fermo[0] - 2; continue; }
    pezzo(lontano, c, x, PIEDI);
    x += c.width + (h2(n, 9) < 0.3 ? 2 + Math.floor(h2(n, 10) * 8) : 0);
  }
  /* il muro di contenimento del murale, da a a b: il cemento in cima e al piede, le piante che pendono; la pittura (murale():
     dipinta una volta, la prima volta che serve) a pezzi larghi 128; la faccia proprio dietro al fotografo, un po' a
     destra (lui, il treppiede e il cartello FOTO stanno davanti ai capelli: la faccia si vede tutta) */
  function muroMurale(a, b) {
    const H0 = PIEDI - 74, Y1 = H0 + 4, Y2 = PIEDI - 4;
    const fx = fotografi.find((f) => f > a && f < b), uF = fx !== undefined ? fx - a + 45 : (b - a) >> 1;
    let dipinto = null; const pittura = () => dipinto || (dipinto = murale(b - a, Y2 - Y1, uF));
    for (let xx = a; xx < b; xx += 128) { const x0 = xx, x1 = Math.min(b, xx + 128); metti(lontano, x0 - 1, x1 + 1, (ctx) => {
      R(ctx, x0, H0, x1 - x0, 74, '#b8b2a6'); R(ctx, x0, H0, x1 - x0, 2, '#d8d2c6'); R(ctx, x0, PIEDI - 3, x1 - x0, 3, '#9a9486');
      ctx.drawImage(pittura(), x0 - a, 0, x1 - x0, Y2 - Y1, x0, Y1, x1 - x0, Y2 - Y1);
      for (let k = x0; k < x1; k++) if (h2(k, 13) < 0.5) R(ctx, k, H0 - 2, 1, 3 + Math.floor(h2(k, 14) * 6), h2(k, 15) < 0.5 ? '#2e7a2a' : '#4a9a3a');   // le piante in cima
      R(ctx, x0, Y1 - 1, x1 - x0, 1, '#6a665c'); R(ctx, x0, Y2, x1 - x0, 1, '#6a665c');
    }); }
    for (const f of fotografi) if (f > a && f < b) { const c = treppiede(); let pg = null; metti(lontano, f - 30, f + 30, (ctx) => { pg = pg || passeggero(GENTE[2], FERMO, true); ctx.drawImage(c, f - 24, PIEDI + 2 - 30); ctx.drawImage(pg, f + 3, PIEDI + 2 - 30); }); }   // (il fotografo si cuoce al primo disegno: la gente è più sotto; accanto al cartello FOTO, dove sta la GoGoldBar)
  }
  // l'incrocio: la calle che entra di là (il palazzo all'angolo, la targa della calle)
  function cartelloCalle(cx, nome) {
    metti(lontano, cx - 30, cx + 30 + largo(nome) + 12, (ctx) => {
      R(ctx, cx - 30, PIEDI - 6, 70, 6, '#8a8a86');                                                             // la calle che va via, di là
      for (let k = 0; k < 70; k += 8) R(ctx, cx - 30 + k, PIEDI - 3, 4, 1, '#e8e4d8');
      R(ctx, cx + 30, PIEDI - 40, 2, 40, '#5a606c'); R(ctx, cx + 22, PIEDI - 44, largo(nome) + 6, 7, '#1f4fae'); scrivi(ctx, nome, cx + 25, PIEDI - 43, '#ffffff');
    });
  }
  /* ── i tratti aperti: cosa c'è di là al posto dei palazzi (basso, o sottile e trasparente come le reti) ── */
  function tratto(a, b, tipo) { ({ lote: lote, bodega: parqueaderoBodega, obra: campamentoObra, quebrada: quebrada, cancha: cancha })[tipo](a, b); }
  /* a pezzi larghi 128 (come il muro del murale): f(ctx, x0, x1) dipinge la terra e le cose lunghe di quel pezzo */
  function aPezzi(a, b, f) { for (let xx = a; xx < b; xx += 128) { const x0 = xx, x1 = Math.min(b, xx + 128); metti(lontano, x0 - 2, x1 + 2, (ctx) => f(ctx, x0, x1)); } }
  /* la rete metallica sui pali (si vede attraverso): i pali ogni passo, il tubo in cima, i rombi della maglia */
  function malla(ctx, x0, x1, alto, passo, palo, maglia) {
    const y0 = PIEDI - alto;
    for (let k = x0; k < x1; k++) for (let y = y0 + 1; y < PIEDI - 1; y++) if ((k + y) % 6 === 0 || (k - y + 600) % 6 === 0) R(ctx, k, y, 1, 1, maglia);
    R(ctx, x0, y0, x1 - x0, 1, palo);
    for (let k = Math.ceil(x0 / passo) * passo; k < x1; k += passo) { R(ctx, k, y0 - 1, 2, alto + 1, palo); R(ctx, k, y0 - 1, 1, alto + 1, tono(palo, 1.3)); }
  }
  /* un cartello su due pali (bianco o colorato), le righe di testo */
  function cartelloPali(ctx, cx, righe, fondo, testo, alto = 20) {
    const w = Math.max(...righe.map(largo)) + 8, hh = righe.length * 7 + 3, y0 = PIEDI - alto;
    R(ctx, cx - (w >> 1) + 3, y0 + hh, 2, alto - hh, '#6a4a2a'); R(ctx, cx + (w >> 1) - 5, y0 + hh, 2, alto - hh, '#6a4a2a');
    R(ctx, cx - (w >> 1) - 1, y0 - 1, w + 2, hh + 2, CONTORNO); R(ctx, cx - (w >> 1), y0, w, hh, fondo); R(ctx, cx - (w >> 1), y0, w, 1, tono(fondo, 1.15));
    righe.forEach((t, k) => scrivi(ctx, t, cx - (largo(t) >> 1), y0 + 2 + k * 7, testo));
  }
  /* un mucchio (di escombros, di ghiaia, di sabbia): un cumulo coi sassi di più colori */
  function mucchio(ctx, x0, w, cols, seme) {
    for (let k = 0; k < w; k++) {
      const u = (k + 0.5) / w, h = Math.max(1, Math.round(Math.sin(u * Math.PI) * w * 0.32 + (h2(k, seme) - 0.5) * 2));
      R(ctx, x0 + k, PIEDI - 1 - h, 1, 1, CONTORNO);
      for (let j = 0; j < h; j++) R(ctx, x0 + k, PIEDI - h + j, 1, 1, cols[Math.floor(h2(k * 7 + j, seme) * cols.length)]);
    }
  }
  /* 1 · el lote baldío (sezione 1): la terra rossa col monte (l'erba alta a ciuffi), il muretto di blocchi rotto a tratti
     lungo il marciapiede, i mucchi di escombros, qualche mata de plátano, il cartello SE VENDE LOTE */
  function lote(a, b) {
    aPezzi(a, b, (ctx, x0, x1) => {
      for (let k = x0; k < x1; k++) {
        R(ctx, k, PIEDI - 4, 1, 4, h2(k >> 1, 31) < 0.5 ? '#8a5a36' : '#9a6a40');
        const ciuffo = Math.floor(k / 7), dentro = (k % 7) / 6, alto = h2(ciuffo, 32) < 0.6 ? 3 + Math.floor(h2(ciuffo, 33) * 7) : 0;   // il monte a ciuffi
        const hh = Math.round(alto * Math.sin(dentro * Math.PI) + (h2(k, 30) - 0.5) * 2);
        if (hh > 0) R(ctx, k, PIEDI - 3 - hh, 1, hh, h2(k, 29) < 0.3 ? '#6aaa3a' : h2(ciuffo, 28) < 0.5 ? '#4a8a2a' : '#3a6a22');
      }
    });
    for (let xx = a + 90, k = 0; xx < b - 60; xx += 240 + Math.floor(h2(k, 36) * 300), k++) { const x0 = xx, w = 16 + Math.floor(h2(k, 37) * 16), kk = k; metti(lontano, x0 - 2, x0 + w + 2, (ctx) => mucchio(ctx, x0, w, ['#9a968c', '#b04a22', '#c8c4b8', '#7a766c', '#d0632f'], kk + 40)); }
    for (let xx = a + 180, k = 0; xx < b - 40; xx += 380 + Math.floor(h2(k, 38) * 360), k++) pezzo(lontano, platano(k), xx, PIEDI - 1);
    const cx = a + Math.round((b - a) * 0.42);
    metti(lontano, cx - 30, cx + 30, (ctx) => cartelloPali(ctx, cx, ['SE VENDE', 'LOTE'], '#f4f0ea', '#c8282e', 22));
    aPezzi(a, b, (ctx, x0, x1) => { for (let k = x0; k < x1; k++) { const bl = Math.floor(k / 9); if (h2(bl, 34) < 0.4) { const hh = 4 + Math.floor(h2(bl, 35) * 4); R(ctx, k, PIEDI - hh, 1, hh, k % 9 === 0 ? '#8a8a84' : '#b0aea4'); R(ctx, k, PIEDI - hh, 1, 1, '#d0cec4'); } } });   // il muretto rotto, davanti
  }
  /* 2 · el parqueadero de una bodega cerrada (sezione 2): la malla sui pali, dietro l'asfalto vuoto con le righe dei posti
     e le erbacce nelle crepe; il portón chiuso col lucchetto e lo striscione SE ARRIENDA, la caseta del vigilante, il
     camioncino fermo sui blocchi, un lampione spento */
  function parqueaderoBodega(a, b) {
    const porta = a + Math.round((b - a) * 0.3);
    aPezzi(a, b, (ctx, x0, x1) => {
      for (let k = x0; k < x1; k++) {
        R(ctx, k, PIEDI - 8, 1, 7, h2(k >> 2, 41) < 0.5 ? '#7a7a74' : '#82827c');
        if (k % 34 === 0) R(ctx, k, PIEDI - 7, 1, 5, '#d8d4c8');
        if (h2(k, 42) < 0.06) R(ctx, k, PIEDI - 9 - Math.floor(h2(k, 43) * 3), 1, 3, '#5a9a3a');
      }
      R(ctx, x0, PIEDI - 1, x1 - x0, 1, '#8a8a86');
    });
    metti(lontano, porta - 4, porta + 44, (ctx) => {                          // il portón chiuso: le sbarre, il lucchetto, lo striscione
      R(ctx, porta - 1, PIEDI - 25, 40, 25, CONTORNO); R(ctx, porta, PIEDI - 24, 38, 1, '#7a808c'); R(ctx, porta, PIEDI - 2, 38, 1, '#7a808c');
      for (let k = porta + 1; k < porta + 38; k += 3) R(ctx, k, PIEDI - 23, 1, 21, '#9aa0aa');
      R(ctx, porta + 18, PIEDI - 23, 2, 21, '#5a606c'); R(ctx, porta + 17, PIEDI - 13, 4, 3, '#c8a020');
      R(ctx, porta + 2, PIEDI - 21, 34, 9, '#f4f0ea'); R(ctx, porta + 2, PIEDI - 21, 34, 1, '#ffffff'); scrivi(ctx, 'ARRIENDO', porta + 3, PIEDI - 19, '#1f4fae');
    });
    metti(lontano, porta - 22, porta - 2, (ctx) => {                          // la caseta del vigilante, chiusa
      R(ctx, porta - 20, PIEDI - 19, 16, 19, CONTORNO); R(ctx, porta - 19, PIEDI - 18, 14, 18, '#e8e4d8'); R(ctx, porta - 19, PIEDI - 18, 14, 3, '#2f6ad0');
      R(ctx, porta - 17, PIEDI - 13, 10, 5, '#3a4a5a'); for (let k = porta - 17; k < porta - 7; k += 2) R(ctx, k, PIEDI - 13, 1, 5, '#1e1e24');
    });
    const cx = a + Math.round((b - a) * 0.64); pezzo(lontano, camioncinoFermo(), cx, PIEDI - 3);
    const lx = a + Math.round((b - a) * 0.82);
    metti(lontano, lx - 6, lx + 10, (ctx) => { R(ctx, lx, PIEDI - 50, 2, 47, '#6a707c'); R(ctx, lx, PIEDI - 50, 1, 47, '#8a909c'); R(ctx, lx - 4, PIEDI - 52, 10, 3, '#3a3e48'); R(ctx, lx - 3, PIEDI - 50, 8, 1, '#6a6a60'); });   // il lampione spento
    aPezzi(a, b, (ctx, x0, x1) => {                                         // la malla, davanti (tranne dov'è il portón)
      const p0 = Math.max(x0, porta - 22), p1 = Math.min(x1, porta + 40);
      if (p1 <= p0) malla(ctx, x0, x1, 22, 32, '#5a606c', 'rgba(176,182,192,0.55)');
      else { if (p0 > x0) malla(ctx, x0, p0, 22, 32, '#5a606c', 'rgba(176,182,192,0.55)'); if (p1 < x1) malla(ctx, p1, x1, 22, 32, '#5a606c', 'rgba(176,182,192,0.55)'); }
    });
  }
  /* 3 · el lote despejado (sezione 3): il terreno spianato per il campamento dei lavori del Metroplús, le tracce delle
     ruote, la rete arancione bassa, i mucchi di ghiaia e di sabbia, il container dell'ufficio, i bagni portatili, i tubi
     di cemento, i fasci di ferri, il cartello OBRA METROPLUS */
  function campamentoObra(a, b) {
    aPezzi(a, b, (ctx, x0, x1) => {
      for (let k = x0; k < x1; k++) { R(ctx, k, PIEDI - 6, 1, 6, h2(k >> 1, 51) < 0.5 ? '#b8945a' : '#ac8850'); if ((k >> 3) % 3 === 0) R(ctx, k, PIEDI - 4, 1, 1, '#8a6a3a'); if ((k >> 3) % 3 === 1) R(ctx, k, PIEDI - 2, 1, 1, '#8a6a3a'); }
    });
    const cose = [['mucchio', 0.08], ['container', 0.22], ['bagni', 0.36], ['mucchioS', 0.47], ['tubi', 0.6], ['ferri', 0.7], ['mucchio', 0.82], ['cartello', 0.93]];
    for (const [cosa, u] of cose) {
      const xx = Math.round(a + (b - a) * u);
      if (cosa === 'mucchio' || cosa === 'mucchioS') { const w = cosa === 'mucchio' ? 30 : 22; metti(lontano, xx - 2, xx + w + 2, (ctx) => mucchio(ctx, xx, w, cosa === 'mucchio' ? ['#8a8a86', '#a8a8a2', '#6a6a66', '#c0c0b8'] : ['#d8b86a', '#c8a85a', '#e8c87a'], xx)); }
      else if (cosa === 'container') pezzo(lontano, containerObra(), xx, PIEDI - 2);
      else if (cosa === 'bagni') { pezzo(lontano, bagnoObra(), xx, PIEDI - 2); pezzo(lontano, bagnoObra(), xx + 10, PIEDI - 2); }
      else if (cosa === 'tubi') metti(lontano, xx - 2, xx + 24, (ctx) => tubi(ctx, xx, PIEDI - 2));
      else if (cosa === 'ferri') metti(lontano, xx - 2, xx + 34, (ctx) => { for (let j = 0; j < 4; j++) { R(ctx, xx, PIEDI - 4 - j * 2, 32, 1, j % 2 ? '#5a5a62' : '#8a6a5a'); } R(ctx, xx + 4, PIEDI - 9, 1, 8, '#3a3a40'); R(ctx, xx + 26, PIEDI - 9, 1, 8, '#3a3a40'); });
      else { const c = cartelloObra(); metti(lontano, xx - 28, xx + 28, (ctx) => ctx.drawImage(c, xx - 26, PIEDI - 26)); }
    }
    aPezzi(a, b, (ctx, x0, x1) => {                                         // la rete arancione bassa, davanti
      for (let k = x0; k < x1; k++) for (let y = PIEDI - 9; y < PIEDI - 1; y++) if ((k + y) % 3 === 0 && y % 2 === 0) R(ctx, k, y, 1, 1, 'rgba(240,106,20,0.8)');
      R(ctx, x0, PIEDI - 10, x1 - x0, 1, 'rgba(240,106,20,0.9)');
      for (let k = Math.ceil(x0 / 24) * 24; k < x1; k += 24) R(ctx, k, PIEDI - 11, 1, 11, '#8a909c');
    });
  }
  /* 4 · la orilla de la quebrada (sezione 4): la baranda di ferro sul bordo del marciapiede, dietro l'acqua torbida che
     scorre bassa, la riva di là coi sassi e l'erba, le heliconias, i guaduales radi */
  function quebrada(a, b) {
    aPezzi(a, b, (ctx, x0, x1) => {
      for (let k = x0; k < x1; k++) {
        R(ctx, k, PIEDI - 13, 1, 3, h2(k, 61) < 0.5 ? '#5a9a3a' : '#4a8a2a');                                // la riva di là: l'erba
        R(ctx, k, PIEDI - 11, 1, 3, h2(k >> 2, 62) < 0.5 ? '#8a8a80' : '#a8a498'); if (h2(k >> 2, 63) < 0.3) R(ctx, k, PIEDI - 10, 1, 1, '#6a6a62');   // i sassi
        for (let y = PIEDI - 8; y < PIEDI; y++) R(ctx, k, y, 1, 1, ((y * 7 + Math.floor((k + y * 5) / 9)) % 6 === 0) ? '#8aaea0' : y < PIEDI - 5 ? '#4a6e66' : '#5a8076');   // l'acqua che scorre
        if (h2(k, 64) < 0.1) R(ctx, k, PIEDI - 7 + Math.floor(h2(k, 65) * 6), 3, 1, '#c8dcd2');             // i riflessi, la schiuma
        if (h2(k, 66) < 0.35) R(ctx, k, PIEDI - 14 - Math.floor(h2(k, 67) * 3), 1, 2, '#6aaa3a');
      }
    });
    for (let xx = a + 120, k = 0; xx < b - 60; xx += 340 + Math.floor(h2(k, 68) * 420), k++) { const c = guadual(k + 7); pezzo(lontano, c, xx, PIEDI - 11); }
    for (let xx = a + 60, k = 0; xx < b - 20; xx += 110 + Math.floor(h2(k, 69) * 120), k++) { const x0 = xx; metti(lontano, x0 - 6, x0 + 8, (ctx) => cespuglio(ctx, x0, PIEDI - 11, x0 + 3)); }
    aPezzi(a, b, (ctx, x0, x1) => {                                         // la baranda sul bordo del marciapiede, davanti
      R(ctx, x0, PIEDI - 7, x1 - x0, 1, '#5a606c'); R(ctx, x0, PIEDI - 8, x1 - x0, 1, '#8a909c'); R(ctx, x0, PIEDI - 4, x1 - x0, 1, '#5a606c');
      for (let k = Math.ceil(x0 / 12) * 12; k < x1; k += 12) R(ctx, k, PIEDI - 8, 1, 8, '#3a3e48');
    });
  }
  /* 5 · la unidad deportiva (sezione 5, prima del murale): la malla verde alta sui pali (trasparente: dietro le Ande), la
     cancha di cemento verde con le righe bianche, gli arcos de microfútbol, i tableros de baloncesto, le torri dei
     reflectores, i pelados che giocano col pallone, il cartello UNIDAD DEPORTIVA */
  function cancha(a, b) {
    const campi = []; for (let xx = a + 40; xx + 150 < b - 30; xx += 190) campi.push(xx);
    aPezzi(a, b, (ctx, x0, x1) => {
      for (let k = x0; k < x1; k++) {
        const campo = campi.some((p) => k >= p && k < p + 150);
        R(ctx, k, PIEDI - 8, 1, 8, campo ? (h2(k >> 3, 71) < 0.5 ? '#3a8a5a' : '#36845a') : '#a8a498');
        if (campo) { R(ctx, k, PIEDI - 8, 1, 1, '#e8f0e8'); R(ctx, k, PIEDI - 1, 1, 1, '#e8f0e8'); }
      }
      for (const p of campi) for (const xx of [p, p + 75, p + 149]) if (xx >= x0 && xx < x1) for (let y = PIEDI - 8; y < PIEDI; y++) R(ctx, xx + Math.round((PIEDI - y) * 0.4), y, 1, 1, '#e8f0e8');
    });
    campi.forEach((p, k) => {
      if (k % 2 === 0) { pezzo(lontano, arco(1), p + 1, PIEDI - 1); pezzo(lontano, arco(-1), p + 136, PIEDI - 1); }
      else { pezzo(lontano, tablero(1), p + 2, PIEDI - 1); pezzo(lontano, tablero(-1), p + 134, PIEDI - 1); }
    });
    for (let xx = a + 20; xx < b - 10; xx += 300) pezzo(lontano, reflector(), xx, PIEDI);
    // i pelados che giocano (si cuociono al primo disegno: la gente è più sotto), il pallone
    campi.forEach((p, k) => {
      const xs = [p + 30 + (k * 17) % 30, p + 70, p + 104 - (k * 11) % 20];
      let pgs = null;
      metti(lontano, p, p + 150, (ctx) => {
        pgs = pgs || xs.map((x0, j) => passeggero(GENTE[(k + j) % GENTE.length], POSE_GENTE[(k + j) % 2 ? 2 : 3], j % 2 === 1));
        xs.forEach((x0, j) => ctx.drawImage(pgs[j], x0 - 16, PIEDI - 4 - 30));
        R(ctx, p + 58 + (k * 13) % 30, PIEDI - 7, 2, 2, '#ffffff'); R(ctx, p + 58 + (k * 13) % 30, PIEDI - 5, 2, 1, '#1b1426');
      });
    });
    aPezzi(a, b, (ctx, x0, x1) => malla(ctx, x0, x1, 34, 40, '#2e6a3a', 'rgba(70,150,90,0.42)'));   // la malla verde alta, davanti ai pelados
    const cx = a + 18 + Math.round((campi[0] ? campi[0] - a : 40) * 0.3);
    metti(lontano, cx - 2, cx + 74, (ctx) => { const t1 = 'UNIDAD DEPORTIVA', t2 = 'GUAYABAL', w = largo(t1) + 8; R(ctx, cx - 1, PIEDI - 37, w + 2, 17, CONTORNO); R(ctx, cx, PIEDI - 36, w, 15, '#1e7a4a'); R(ctx, cx, PIEDI - 36, w, 1, '#3a9a6a'); scrivi(ctx, t1, cx + 4, PIEDI - 34, '#ffffff'); scrivi(ctx, t2, cx + Math.round(w / 2 - largo(t2) / 2), PIEDI - 27, '#f2c200'); });
  }
  // la gente sul marciapiede di là (davanti ai negozi, alla fermata, col carrito della fruta): piccola, lontana, viva
  const GENTE = [SIGNORA, STUDENTE, NONNO,
    { ...STUDENTE, colori: { ...STUDENTE.colori, maglia: '#e8742a', magliaOmbra: '#b85a1a' }, rampe: { ...STUDENTE.rampe, maglia: ['#7a3a0a', '#b85a1a', '#e8742a', '#ffa860'] } },
    { ...SIGNORA, colori: { ...SIGNORA.colori, maglia: '#2f7bd6', magliaOmbra: '#1f5aa6' }, rampe: { ...SIGNORA.rampe, maglia: ['#0f2a66', '#1f5aa6', '#2f7bd6', '#6aa8ff'] } }];
  const FERMO = { ...IN_PIEDI, spalla: 6, gomito: 18 };
  const POSE_GENTE = [FERMO, { ...FERMO, lean: 4, spalla: -10, gomito: 40, spalla2: 20, gomito2: 30 }, { ...FERMO, spalla: 30, gomito: 90 }, IN_PIEDI];   // fermi, col telefono, il braccio alzato (chiama un taxi)
  const carrito = (() => {                                                                                   // il carrito della fruta: l'ombrellone, la vetrina coi bicchieri di frutta
    const [c, xx] = tela(26, 30);
    R(xx, 12, 6, 2, 16, '#8a909c');
    for (let k = 0; k < 24; k++) { const h = Math.round(Math.sin((k + 0.5) / 24 * Math.PI) * 5); R(xx, 1 + k, 6 - h, 1, h + 1, Math.floor(k / 4) % 2 ? '#f4f0ea' : '#e8302a'); }
    R(xx, 4, 18, 18, 7, '#3aa85a'); R(xx, 5, 15, 16, 4, '#d8f0f8'); for (let k = 0; k < 5; k++) R(xx, 6 + k * 3, 16, 2, 3, ['#f0a020', '#e8476a', '#8ac040', '#f0a020', '#e8476a'][k]);
    R(xx, 5, 25, 3, 3, '#1b1b22'); R(xx, 18, 25, 3, 3, '#1b1b22');
    return contorna(c);
  })();
  for (let p = PARCO + 40, k = 0; p < FINE + 300; p += 60 + Math.floor(h2(k, 61) * 140), k++) {
    if (cruci.some(([q]) => Math.abs(q - p) < 40) || tienda0.some((q) => Math.abs(q - p) < 70) || fotografi.some((q) => Math.abs(q - p) < 50) || sullaLoma(p - 16, p + 24)) continue;   // (non davanti ai musicanti, non sulla loma)
    if (h2(k, 62) < 0.15) { pezzo(lontano, carrito, p - 13, PIEDI + 2); continue; }
    const pg = GENTE[Math.floor(h2(k, 63) * GENTE.length)], c = passeggero(pg, POSE_GENTE[Math.floor(h2(k, 64) * POSE_GENTE.length)], h2(k, 65) < 0.5);
    metti(lontano, p - 16, p + 16, (ctx) => ctx.drawImage(c, p - 16, PIEDI + 2 - 30));
    if (h2(k, 66) < 0.3) { const c2 = passeggero(GENTE[(Math.floor(h2(k, 67) * GENTE.length) + 1) % GENTE.length], FERMO, h2(k, 65) >= 0.5); metti(lontano, p - 8, p + 24, (ctx) => ctx.drawImage(c2, p - 8, PIEDI + 2 - 30)); }   // a due a due: chiacchierano
  }
  // ── la loma: di là il muretto con la ringhiera lungo tutta la strada (e in cima il mirador: il cartello, le panchine, la
  //    gente, la chaza; dietro lo sfondo, le Ande e la città); di qua la ringhiera sul muro di contenimento
  for (const l of lome) {
    mirador(l.inizio - 2, l.fine + 2);                                         // il muretto con la ringhiera lungo tutta la loma
    // accanto ai piedi delle rampe, giù in strada, le torri più alte (10-13 piani): salendo se ne vedono i tetti; più su i lati sono aperti
    for (const [a, b] of [[l.inizio - 2, l.inizio + Math.round(l.alto * 0.45)], [l.fine - Math.round(l.alto * 0.45), l.fine + 2]]) {
      for (let xx = a, k = 0; xx < b; k++) {
        let w = Math.min(b - xx, 50 + Math.floor(h2(k, l.inizio) * 22)); if (b - xx - w < 26) w = b - xx;
        const c = palazzo(w, 10 + Math.floor(h2(l.inizio, k) * 4), k + 300, NEGOZI[k % NEGOZI.length]), x0 = xx;
        metti(dietro, x0, x0 + w, (ctx) => ctx.drawImage(c, x0, PIEDI - c.height), null);
        xx += w;
      }
    }
    metti(vicino, l.inizio - 4, l.fine + 4, (ctx) => ringhiera(ctx, l.inizio - 2, l.fine + 2, GIU + 14), null);
    metti(vicino, l.inizio - 4, l.fine + 4, (ctx) => ringhiera(ctx, l.inizio - 2, l.fine + 2, MEZZO_SU + 1, true), null);   // la ringhiera bassa dello spartitraffico
  }
  /* il mirador in cima: il muretto col corrimano lungo il marciapiede di là, i lampioni, la panchina sul piano */
  function mirador(a, b) {
    metti(lontano, a - 2, b + 2, (ctx) => {
      for (let xx = a; xx < b; xx++) {
        const y = Math.round(PIEDI - quota(xx));
        R(ctx, xx, y - 6, 1, 6, (xx % 9) ? '#d8d0c0' : '#b8b0a0'); R(ctx, xx, y - 6, 1, 1, '#f0e8d8'); R(ctx, xx, y - 1, 1, 1, '#9a9282');   // il muretto
        R(ctx, xx, y - 11, 1, 1, '#5a606c');                                                                    // il corrimano
        if (xx % 6 === 0) R(ctx, xx, y - 11, 1, 5, '#5a606c');
      }
      for (let lx = a + 10; lx < b - 6; lx += 150) { const y = Math.round(PIEDI - quota(lx)); R(ctx, lx, y - 40, 2, 34, '#3a3e48'); R(ctx, lx - 3, y - 42, 8, 3, '#3a3e48'); R(ctx, lx - 2, y - 40, 6, 1, '#fff4c8'); }   // i lampioni
      const cima = lome.find((l) => l.cima0 >= a && l.cima1 <= b);
      if (cima) for (let bx = cima.cima0 + 60; bx < cima.cima1 - 40; bx += 230) {                               // le panchine sul piano, a guardare la valle
        const y = Math.round(PIEDI - quota(bx + 9));
        R(ctx, bx, y - 7, 18, 2, '#8a5a34'); R(ctx, bx, y - 7, 18, 1, '#b07a4a'); R(ctx, bx + 1, y - 5, 1, 5, '#3a3e48'); R(ctx, bx + 16, y - 5, 1, 5, '#3a3e48'); R(ctx, bx, y - 11, 18, 2, '#8a5a34');
      }
    }, null);
    const cima = lome.find((l) => l.cima0 >= a && l.cima1 <= b);
    if (cima) {
      // la gente al mirador: di spalle alla strada no (sono piccoli): ferma a guardare, col telefono, a due a due
      for (let p = cima.cima0 + 40, k = 0; p < cima.cima1 - 30; p += 90 + Math.floor(h2(k, 81) * 70), k++) {
        const pg = GENTE[Math.floor(h2(k, 83) * GENTE.length)], img = passeggero(pg, POSE_GENTE[Math.floor(h2(k, 84) * 3)], h2(k, 85) < 0.5);
        metti(lontano, p - 16, p + 16, (ctx) => ctx.drawImage(img, p - 16, PIEDI + 2 - 30));
      }
      // la chaza: il carretto dei dolci e delle bibite, con l'ombrellone
      const cx = Math.round(cima.cima0 + (cima.cima1 - cima.cima0) * 0.62);
      pezzo(lontano, carrito, cx - 13, PIEDI + 2);
      // il cartello del mirador
      metti(lontano, cima.cima0 + 8, cima.cima0 + 70, (ctx) => {
        const x0 = cima.cima0 + 12, t1 = 'MIRADOR', t2 = 'VALLE DE ABURRA', w = largo(t2) + 8;
        R(ctx, x0 + 4, PIEDI - 34, 2, 34, '#5a3a24'); R(ctx, x0 + w - 6, PIEDI - 34, 2, 34, '#5a3a24');
        R(ctx, x0 - 1, PIEDI - 45, w + 2, 18, CONTORNO); R(ctx, x0, PIEDI - 44, w, 16, '#7a4a2a'); R(ctx, x0, PIEDI - 44, w, 1, '#a8703a');
        scrivi(ctx, t1, x0 + Math.round(w / 2 - largo(t1) / 2), PIEDI - 42, '#f4e8c8'); scrivi(ctx, t2, x0 + 4, PIEDI - 35, '#f4e8c8');
      });
    }
  }
  /* una ringhiera di ferro che segue la strada (alla y del bordo, prima di salire con la loma) */
  function ringhiera(ctx, a, b, yBordo, bassa = false) {
    const alto = bassa ? 4 : 7;
    for (let xx = a; xx < b; xx++) {
      const y = Math.round(yBordo - quota(xx));
      R(ctx, xx, y - alto, 1, 1, '#2a2e38'); R(ctx, xx, y - alto - 1, 1, 1, '#8a909c');
      if (xx % 5 === 0) R(ctx, xx, y - alto, 1, alto, '#3a3e48');
    }
  }
  // i pali di cemento sul marciapiede di là, coi cavi da uno all'altro (a mazzi, storti) e verso i palazzi
  // (in cima alla loma la vista è aperta: né pali né alberi né lampioni sul piano)
  const aperto = (a, b) => lome.some((l) => b > l.cima0 - 20 && a < l.cima1 + 20);
  const pali = []; for (let p = PARCO + 60, k = 0; p < FINE + 300; p += 104 + Math.floor(h2(k, 21) * 30), k++) if (!aperto(p - 4, p + 4)) pali.push(p);
  for (let k = 0; k < pali.length; k++) {
    const p = pali[k], q = pali[k + 1] || p + 120, cavi = q - p < 200;                   // (l'ultimo prima della vista aperta: niente cavi)
    metti(lontano, p - 12, q + 12, (ctx) => {
      const qa = Math.round(quota(p)), qb = Math.round(quota(q)), qm = Math.round(quota((p + q) / 2));
      poste(ctx, p, PIEDI + 3 - qa, k);
      if (!cavi) return;
      for (const [dy, cala, col] of [[3, 7, '#1b1b22'], [5, 9, '#2a2a30'], [9, 6, '#1b1b22'], [12, 11, '#3a2a2a'], [20, 8, '#2a2a30']]) filo(ctx, p + 1, PIEDI + 3 - 70 + dy - qa, q + 1, PIEDI + 3 - 70 + dy + (k % 2) - qb, cala, col);
      if (k % 3 === 1 && !sullaLoma(p, p + 30) && !inAperto(p + 15)) filo(ctx, p + 2, PIEDI - 50, p + 30, PIEDI - 28, 3, '#2a2a30');   // verso un palazzo
      if (k % 4 === 2) { const sx = Math.round((p + q) / 2); R(ctx, sx, PIEDI - 60 - qm, 1, 6, '#2a2a30'); R(ctx, sx + 3, PIEDI - 60 - qm, 1, 8, '#2a2a30'); R(ctx, sx - 2, PIEDI - 54 - qm, 4, 2, '#f4f0ea'); R(ctx, sx + 2, PIEDI - 52 - qm, 4, 2, '#e8473c'); }   // le scarpe appese
    }, null);
  }

  // ── lo spartitraffico (sull'avenida): gli alberi, le palme, i lampioni a doppio braccio, i cartelli verdi, i semafori
  const cartelli = sezioni.flatMap((s) => s.arte.cartelli || []);
  const semafori = sezioni.flatMap((s) => s.arte.semafori || []);           // [x della riga di stop] dei semafori col conto alla rovescia
  const segnali = [...sezioni.flatMap((s) => (s.arte.reductores || []).flatMap((x) => [x - 460, x - 250])), ...semafori.flatMap((x) => [x - 480, x - 40, x, x + 40, x + 70]),
    ...(US ? [US.cartello, US.cartello + 30, US.cartello + 60, US.cartello + 90, US.cartello + 120, US.stop - 80, US.stop - 50, US.stop - 20, US.stop + 20] : [])];   // i cartelli, le aperture degli incroci
  const liberi = (cx, r) => !tienda0.some((t) => Math.abs(t - cx) < r) && !cartelli.some(([q]) => Math.abs(q - cx) < r * 0.6) && !segnali.some((q) => Math.abs(q - cx) < r * 0.5);
  for (let p = GATE + 60, k = 0; p < FINE + 300; p += 70 + Math.floor(h2(k, 31) * 60), k++) {
    if (!liberi(p, 60) || aperto(p - 36, p + 36) || inObra(p - 36) || inObra(p + 36) || fotografi.some((f) => Math.abs(f - p) < 90)) continue;   // (davanti al fotografo niente: lo si deve vedere)
    const vista = inAperto(p - 36) || inAperto(p + 36) || murali.some(([q0, q1]) => p + 36 > q0 && p - 36 < q1);   // (nei tratti aperti e davanti al murale niente chiome larghe: qualche palma, si vede)
    if (vista && h2(k, 39) < 0.55) continue;
    const c = vista || h2(k, 32) < 0.18 ? palmetta(k) : alberone(48 + Math.floor(h2(k, 33) * 24), 52 + Math.floor(h2(k, 34) * 16), k);
    pezzo(vicino, c, p - (c.width >> 1), 108);
  }
  for (let p = GATE + 130; p < FINE + 300; p += 190) if (liberi(p, 30) && !aperto(p - 22, p + 22) && !inObra(p) && !fotografi.some((f) => Math.abs(f - p) < 50)) { const c = lampioneDoppio(); pezzo(vicino, c, p - 22, 108); }
  // i lavori del Metroplús sullo spartitraffico: la rete verde (polisombra) sui paletti, i cartelli OBRA METROPLUS, le
  // escavatrici gialle e i tubi di cemento dietro la rete, gli operai col gilet arancione
  for (const [p, q] of obras) {
    for (let xx = p; xx < q; xx += 128) { const a = xx, b = Math.min(q, xx + 128); metti(vicino, a - 2, b + 2, (ctx) => recinto(ctx, a, b)); }
    for (let xx = p + 260, k = 0; xx < q - 100; xx += 700 + Math.floor(h2(k, 71) * 400), k++) { const c = escavatrice(k); pezzo(vicino, c, xx, 103); }
    for (let xx = p + 560, k = 0; xx < q - 60; xx += 900 + Math.floor(h2(k, 73) * 300), k++) { const x0 = xx; metti(vicino, x0 - 2, x0 + 30, (ctx) => tubi(ctx, x0, 106)); }
    for (let xx = p + 120, k = 0; xx < q - 60; xx += 620, k++) { const c = cartelloObra(); pezzo(vicino, c, xx, 109); }
  }
  for (const [cx, righe] of cartelli) { const c = cartelloVerde(righe); pezzo(vicino, c, cx - 8, 108); }
  if (US) {                                                                 // in fondo: il cartello dell'uscita per Las Palmas, il semaforo rosso dell'incrocio
    const c = cartelloUscita(['LAS PALMAS', 'AEROPUERTO JMC']); pezzo(vicino, c, US.cartello - 8, 108);
    const s = semaforoGiallo(true); pezzo(vicino, s, US.stop - 80, 108);       // (le lanterne sopra la coda, prima della riga di stop)
  }
  for (const [cx] of cruci) { if (semafori.some((x) => Math.abs(x + 30 - cx) < 4)) continue; const c = semaforoGiallo(); pezzo(vicino, c, cx - 8 - 40, 108); }   // (quello col conto alla rovescia lo disegna la moto)
  for (const x of semafori) { const c = cartelloReductor(false, true); pezzo(vicino, c, x - 480 - (c.width >> 1), 108); }
  for (const s of sezioni) for (const x of s.arte.reductores || []) {
    const c1 = cartelloReductor(false), c2 = cartelloReductor(true);
    pezzo(vicino, c1, x - 460 - (c1.width >> 1), 108); pezzo(vicino, c2, x - 250 - (c2.width >> 1), 108);
  }

  // ── davanti alle officine, sul marciapiede di qua: le gomme impilate, i bidoni, il cerchione del montallantas
  for (const [p, q] of baie) for (let xx = p + 30, k = 0; xx < q - 20; xx += 70 + Math.floor(h2(k, 91) * 90), k++) {
    const r = h2(k, 92), x0 = xx;
    metti(vicino, x0 - 8, x0 + 16, (ctx) => {
      const y = GIU + 12 + Math.round(giuBaia(x0 + 4));                      // (sul marciapiede: davanti alla bahía è più giù)
      if (r < 0.45) for (let j = 0; j < 2 + (k % 3); j++) { R(ctx, x0 - 1, y - 4 - j * 3, 10, 4, CONTORNO); R(ctx, x0, y - 3 - j * 3, 8, 3, '#1e1e24'); R(ctx, x0 + 2, y - 3 - j * 3, 4, 1, '#4a4a52'); }
      else if (r < 0.7) { R(ctx, x0 - 1, y - 9, 7, 10, CONTORNO); R(ctx, x0, y - 8, 5, 8, '#2f6ad0'); R(ctx, x0, y - 6, 5, 1, '#1f4a90'); R(ctx, x0 + 7, y - 7, 6, 8, CONTORNO); R(ctx, x0 + 8, y - 6, 4, 6, '#c8282e'); }
      else { R(ctx, x0 + 3, y - 8, 1, 8, '#5a606c'); for (let a2 = 0; a2 < 16; a2++) { const an = a2 / 16 * Math.PI * 2; R(ctx, x0 + 3 + Math.round(Math.cos(an) * 3), y - 10 + Math.round(Math.sin(an) * 3), 1, 1, '#1e1e24'); } R(ctx, x0 + 2, y - 11, 3, 3, '#c8c8d0'); }   // (basso: tutto sul marciapiede, davanti alle macchine ferme)
    }, null);
  }
  // ── il parqueadero: il recinto di rete coi cartelli, la fila di dietro (macchine e moto), la caseta, i lampioni
  const parcheggiate = [];
  for (let p = PARCO + 60, k = 0; p < GATE - 120; p += 54 + Math.floor(h2(k, 41) * 30), k++) {
    if (Math.abs(p - M.parcheggio.x) < 60 || Math.abs(p - M.cuidador.x) < 30) continue;
    parcheggiate.push([p, k]);
  }
  const fondoParq = (ctx, x0, x1) => {
    // il recinto: il muretto e la rete metallica sopra, i pali
    const a = Math.max(x0, PARCO), b = Math.min(x1, GATE);
    if (b <= a) return;
    R(ctx, a, 86, b - a, 25, '#8a8a86');                                                                       // la strada dietro il recinto
    R(ctx, a, 100, b - a, 9, '#b8b2a6'); R(ctx, a, 100, b - a, 1, '#d8d2c6'); R(ctx, a, 108, b - a, 3, '#8a8478');   // il muretto
    for (let xx = a - (a % 3); xx < b; xx += 3) for (let yy = 66; yy < 100; yy += 3) { R(ctx, xx, yy, 1, 1, '#8a909c'); R(ctx, xx + 1, yy + 1, 1, 1, '#6a707c'); }   // la rete
    R(ctx, a, 66, b - a, 1, '#5a606c');
    for (let xx = Math.ceil(a / 48) * 48; xx < b; xx += 48) R(ctx, xx, 64, 2, 37, '#5a606c');
  };
  for (const [p, k] of parcheggiate) {
    const moto = h2(k, 42) < 0.4, c = moto ? motoSola(['#2a5ad8', '#1e1e24', '#e8a020', '#3aa85a'][k % 4]) : VEICOLI[h2(k, 43) < 0.3 ? 'taxi' : 'carro'](['#e8473c', '#2f7bd6', '#f4f0ea', '#3a3e48', '#8a1a2a'][k % 5]);
    pezzo(vicino, c, p - (c.width >> 1), 110);
  }
  // i cartelli del parqueadero, sul recinto
  const cartelloP = (cx, righe, fondo, testo) => metti(vicino, cx - 50, cx + 50, (ctx) => {
    const w = Math.max(...righe.map(largo)) + 8, hh = righe.length * 7 + 4;
    R(ctx, cx - (w >> 1) - 1, 70, w + 2, hh + 2, CONTORNO); R(ctx, cx - (w >> 1), 71, w, hh, fondo);
    righe.forEach((t, k) => scrivi(ctx, t, cx - (largo(t) >> 1), 73 + k * 7, testo));
  });
  cartelloP(PARCO + 120, ['PARQUEADERO', 'EL CHIMENEO'], '#1f4fae', '#ffffff');
  cartelloP(PARCO + 420, ['MOTOS $1.500 HORA', 'CARROS $3.000 HORA'], '#f4f0ea', '#1b1426');
  cartelloP(GATE - 300, ['VELOCIDAD', 'MAXIMA 10'], '#f4f0ea', '#c8282e');
  // la caseta del cuidador alla talanquera: bianca e blu, la finestrella, SALIDA
  metti(vicino, GATE - 40, GATE + 30, (ctx) => {
    R(ctx, GATE - 34, 76, 30, 34, CONTORNO); R(ctx, GATE - 33, 77, 28, 32, '#f4f0ea'); R(ctx, GATE - 33, 77, 28, 5, '#1f4fae');
    R(ctx, GATE - 29, 85, 20, 10, '#3a4a5a'); R(ctx, GATE - 29, 85, 20, 2, '#6a8a9a'); R(ctx, GATE - 33, 104, 28, 5, '#d8d0c0');
    R(ctx, GATE - 6, 58, 34, 9, CONTORNO); R(ctx, GATE - 5, 59, 32, 7, '#2a9a3a'); scrivi(ctx, 'SALIDA', GATE - 1, 60, '#ffffff');
    R(ctx, GATE + 10, 67, 2, 10, '#5a606c');
  });

  // ── il parco (a sinistra): la plaza, la ciminiera della ladrillera, i guayacanes
  const ciminiera = (() => {
    const [c, xx] = tela(18, 96); mattoni(xx, 2, 4, 14, 92, 3); R(xx, 2, 4, 2, 92, 'rgba(255,220,180,0.28)'); R(xx, 13, 4, 3, 92, 'rgba(40,10,10,0.32)');
    R(xx, 0, 0, 18, 5, COL.cemento[2]); R(xx, 0, 0, 18, 1, COL.cemento[4]); R(xx, 5, 40, 8, 12, '#2a1a14'); return contorna(c);
  })();
  pezzo(lontano, ciminiera, 30, 96);
  for (const [cx, k, fiori] of [[90, 1, '#f0c020'], [150, 2, null]]) {
    const c = alberone(46, 60, k + 50);
    if (fiori) { const xx = c.getContext('2d'); for (let q = 0; q < 30; q++) R(xx, 6 + h2(q, 9) * 34, 6 + h2(9, q) * 22, 2, 2, fiori); }
    pezzo(vicino, c, cx - 23, 108);
  }

  // ── la terra di ogni pezzo: dal marciapiede di là al marciapiede di qua
  function terraLontana(ctx, x0, x1) {
    if (x1 > PARCO) {                                                                                          // il marciapiede di là, il cordolo, l'altra carreggiata
      const a = Math.max(x0, PARCO);
      R(ctx, a, PIEDI, x1 - a, 5, COL.cemento[3]); R(ctx, a, PIEDI, x1 - a, 1, COL.cemento[4]);
      for (let xx = a - (a % 12); xx < x1; xx += 12) R(ctx, xx, PIEDI + 1, 1, 4, COL.cemento[2]);
      R(ctx, a, PIEDI + 5, x1 - a, 2, '#9a968c');
      asfalto(ctx, a, x1, PIEDI + 7, MEZZO_SU, ['#7e7e7a', '#868682', '#8e8e8a']);
      for (let xx = a - (a % 24); xx < x1; xx += 24) R(ctx, xx, 93, 10, 1, '#d8d4c8');                          // la riga tratteggiata di là
    }
    if (x0 < PARCO) { const b = Math.min(x1, PARCO); R(ctx, x0, PIEDI - 2, b - x0, MEZZO_SU - PIEDI + 2, '#c8b8a0'); }   // il parco: la plaza fino in fondo
  }
  function asfalto(ctx, x0, x1, y0, y1, toni) {
    R(ctx, x0, y0, x1 - x0, y1 - y0, toni[1]);
    for (let xx = Math.floor(x0); xx < x1; xx += 3) for (let yy = y0; yy < y1; yy += 3) { const q = h2(xx, yy); if (q < 0.18) R(ctx, xx + (q * 10 % 3 | 0), yy, 1, 1, toni[0]); else if (q > 0.86) R(ctx, xx, yy + 1, 1, 1, toni[2]); }
  }
  function terraVicina(ctx, x0, x1) {
    // il parco: la plaza di mattonelle calde
    if (x0 < PARCO) {
      const b = Math.min(x1, PARCO);
      R(ctx, x0, MEZZO_SU, b - x0, H - MEZZO_SU, '#c8b8a0');
      for (let yy = MEZZO_SU; yy < H; yy += 6) for (let xx = x0 - (x0 % 12) + (yy % 12 ? 6 : 0); xx < b; xx += 12) { R(ctx, xx, yy, 1, 6, '#a89880'); R(ctx, xx, yy, 12, 1, '#b8a890'); }
      R(ctx, x0, 110, b - x0, 2, '#a89880');
    }
    const a = Math.max(x0, PARCO);
    if (a >= x1) return;
    const parq = (xx) => xx < GATE;
    // lo spartitraffico (nell'avenida): il cordolo di là, l'erba, il cordolo di qua con la riga gialla
    const sa = Math.max(a, GATE);
    if (sa < x1) {
      R(ctx, sa, MEZZO_SU, x1 - sa, 2, '#a8a498'); R(ctx, sa, MEZZO_SU + 2, x1 - sa, 6, '#5a9a3a');
      for (let xx = sa; xx < x1; xx++) if (inObra(xx)) { R(ctx, xx, MEZZO_SU + 2, 1, 6, h2(xx >> 1, 5) < 0.5 ? '#9a7a52' : '#a8875c'); if (xx % 9 < 2) R(ctx, xx, MEZZO_SU + 4 + (xx % 3), 1, 1, '#6a5238'); }   // i lavori: la terra smossa
      for (let xx = sa; xx < x1; xx += 2) if (h2(xx, 7) < 0.5) R(ctx, xx, MEZZO_SU + 2 + Math.floor(h2(xx, 8) * 4), 1, 2, h2(xx, 9) < 0.5 ? '#3a7a2a' : '#7aba4a');
      R(ctx, sa, 108, x1 - sa, 3, '#c8c4b8'); R(ctx, sa, 108, x1 - sa, 1, '#e8e4d8'); R(ctx, sa, 110, x1 - sa, 1, '#f2c200');
    }
    // le nostre corsie (e nel parqueadero il piazzale)
    asfalto(ctx, a, x1, SU, GIU, ['#5e5e5c', '#6a6a66', '#787874']);
    for (let xx = a; xx < x1; xx++) {
      if (parq(xx)) {
        // il parqueadero: le righe bianche dei posti nella prima e nell'ultima fila, le frecce in mezzo
        if (xx % 30 === 0) { R(ctx, xx, SU + 1, 1, 9, '#e8e4d8'); R(ctx, xx + 1, GIU - 13, 1, 9, '#e8e4d8'); }
        if (xx % 90 === 45) { R(ctx, xx, yC(1) - 5, 8, 1, '#e8e4d8'); R(ctx, xx + 6, yC(1) - 6, 1, 3, '#e8e4d8'); R(ctx, xx + 7, yC(1) - 5, 1, 1, '#e8e4d8'); }
        continue;
      }
      R(ctx, xx, SU + 1, 1, 1, '#e8e4d8');                                                                      // la riga continua di là
      if (Math.floor(xx / 12) % 2 === 0) { R(ctx, xx, Math.round((yC(0) + yC(1)) / 2) - 1, 1, 1, '#e8e4d8'); R(ctx, xx, Math.round((yC(1) + yC(2)) / 2) - 1, 1, 1, '#e8e4d8'); }   // le strisce tratteggiate
      if (inCiclo(xx)) {
        R(ctx, xx, yC(2) + 3, 1, GIU - yC(2) - 3, '#2e6fd0'); R(ctx, xx, yC(2) + 3, 1, 1, '#5a8ae0');            // la ciclovia blu
        if (!aperta(xx)) { R(ctx, xx, yC(2) + 2, 1, 2, Math.floor(xx / 4) % 2 ? '#f2c200' : '#1e1e24'); }       // il cordolo giallo e nero
        else if (xx % 6 < 3) R(ctx, xx, yC(2) + 2, 1, 1, '#f4f0ea');                                            // l'apertura: la riga tratteggiata
      } else if (inBaia(xx)) {}                                                                                  // la bahía: la si dipinge dopo il marciapiede (colonnaBaia)
      else if (inParadero(xx)) {
        R(ctx, xx, yC(2) + 3, 1, GIU - yC(2) - 3, h2(xx >> 2, 4) < 0.5 ? '#70706c' : '#747470');                // il paradero: asfalto più chiaro
        if (xx % 6 < 3) R(ctx, xx, yC(2) + 3, 1, 1, '#f2c200');                                                  // la riga gialla tratteggiata
        R(ctx, xx, GIU - 2, 1, 1, '#f2c200');                                                                    // e quella lungo il cordolo
        if (h2(xx, 43) < 0.04) R(ctx, xx, GIU - 5, 2, 1, '#3a3a40');                                             // le macchie d'olio delle busetas
      } else if (inLarga(xx)) { R(ctx, xx, GIU - 2, 1, 1, '#e8e4d8'); if (Math.floor(xx / 12) % 2 === 0) R(ctx, xx, Math.round((yC(2) + yC(3)) / 2) - 1, 1, 1, '#e8e4d8'); }   // la quarta corsia
      else R(ctx, xx, GIU - 2, 1, 1, '#e8e4d8');                                                              // la riga continua di qua
    }
    for (let o = Math.floor((a - 20) / 700) * 700 + 350; o < x1 + 20; o += 700) if (o > GATE && !cruci.some(([q]) => Math.abs(q - o) < 80) && !sullaLoma(o - 12, o + 12)) ovale(ctx, o, yC(1) - 3);   // il 09 dipinto nella corsia di mezzo
    // i bolardi della ciclovia (sul cordolo) e la bici dipinta
    for (const [p, q] of ciclovie) for (let xx = Math.ceil(p / 16) * 16; xx < q; xx += 16) if (xx >= a && xx < x1 && !aperta(xx)) { R(ctx, xx, yC(2) - 3, 2, 6, CONTORNO); R(ctx, xx, yC(2) - 2, 2, 2, '#f2c200'); R(ctx, xx, yC(2), 2, 2, '#1e1e24'); }
    for (const [p, q] of ciclovie) for (let xx = p + 60; xx < q - 30; xx += 150) if (xx >= a - 20 && xx < x1) bici(ctx, xx, yC(3) - 2);
    // il cordolo e il marciapiede di qua
    R(ctx, a, GIU, x1 - a, 3, '#d8d4c8'); R(ctx, a, GIU, x1 - a, 1, '#f4f0ea'); R(ctx, a, GIU + 3, x1 - a, H - GIU - 3, COL.cemento[3]);
    for (let xx = a - (a % 16); xx < x1; xx += 16) R(ctx, xx, GIU + 3, 1, H - GIU - 3, COL.cemento[2]);
    R(ctx, a, GIU + 13, x1 - a, 1, COL.cemento[2]);
    // la zona verde in fondo al marciapiede: l'erba, il cordolo basso, le piante (basse: non coprono la strada)
    R(ctx, a, GIU + 15, x1 - a, H - GIU - 15, '#5a9a3a'); R(ctx, a, GIU + 14, x1 - a, 1, '#a8a498');
    for (let xx = a; xx < x1; xx += 2) if (h2(xx, 17) < 0.55) R(ctx, xx, GIU + 15 + Math.floor(h2(xx, 18) * 8), 1, 2, h2(xx, 19) < 0.5 ? '#3a7a2a' : '#7aba4a');
    for (let xx = a - (a % 46); xx < x1 + 46; xx += 46) { const q = h2(xx, 23); if (q < 0.45 && giuBaia(xx + Math.floor(q * 30)) < 2) cespuglio(ctx, xx + Math.floor(q * 30), H - 1, xx); }
    for (const [p, q] of baie) if (q > a && p < x1) for (let xx = Math.max(a, p); xx < Math.min(x1, q); xx++) colonnaBaia(ctx, xx, p, q);   // la bahía, col marciapiede più giù
    for (let xx = a - (a % 200); xx < x1; xx += 200) { if (h2(xx, 5) < 0.5 && giuBaia(xx + 45) < 1) { const yg = GIU + 16 + Math.round(giuBaia(xx + 45)); R(ctx, xx + 40, yg, 10, 4, '#5a5a5e'); for (let k = 0; k < 10; k += 2) R(ctx, xx + 40 + k, yg, 1, 4, '#2a2a30'); } }   // le griglie dei tombini (chiusi; davanti alla bahía l'erba è più giù, fuori dallo schermo)
    for (let xx = a - (a % 340); xx < x1; xx += 340) if (xx > GATE && giuBaia(xx + 122) < 1) { const yi = GIU + Math.round(giuBaia(xx + 122)); R(ctx, xx + 120, yi + 14, 5, 9, CONTORNO); R(ctx, xx + 121, yi + 15, 3, 7, '#f2c200'); R(ctx, xx + 120, yi + 17, 5, 1, '#c89a00'); }   // l'idrante giallo
    // gli incroci col semaforo: lo spartitraffico aperto (asfalto), la calle che continua di qua giù dal marciapiede
    for (const sx of semafori) {
      const cx = sx + 30;
      if (cx + 70 < a || cx - 40 > x1) continue;
      for (let yy = MEZZO_SU; yy < H; yy++) {
        if (yy >= SU && yy < GIU + 3) continue;
        const x0r = Math.round(cx - 8 + (GIU - yy) * 0.4), toni = yy < SU ? ['#5e5e5c', '#6a6a66', '#787874'] : ['#5a5a58', '#666662', '#747470'];
        for (let xx = Math.max(a, x0r); xx < Math.min(x1, x0r + 32); xx++) R(ctx, xx, yy, 1, 1, h2(xx, yy) < 0.15 ? toni[0] : h2(yy, xx) > 0.88 ? toni[2] : toni[1]);
      }
      for (let yy = MEZZO_SU; yy < SU; yy++) if (((yy - SU) >> 1) % 2 === 0) R(ctx, Math.round(cx + (GIU - yy) * 0.4), yy, 14, 1, '#ece8dc');   // le strisce attraverso lo spartitraffico
    }
    // le strisce pedonali degli incroci (un po' in tralice: di là sono più a destra)
    for (const [cx] of cruci) if (cx + 40 > a && cx - 20 < x1) for (let yy = SU; yy < GIU; yy++) if (((yy - SU) >> 1) % 2 === 0) R(ctx, Math.round(cx + (GIU - yy) * 0.4), yy, 14, 1, '#ece8dc');
    // i paraderi: BUS dipinto in giallo nella fermata
    for (const [p, q] of paraderi) for (const tx of [q - 70, q - 170]) if (tx + 12 > a && tx < x1) scrivi(ctx, 'BUS', tx, yC(3) - 4, '#f2c200');
    if (US) uscita(ctx, a, x1);
  }
  /* l'uscita per Las Palmas, in fondo all'avenida: prima, nella corsia 3, LAS PALMAS dipinto e le frecce; dalla nariz (x0)
     la corsia 3 si stacca e viene verso di noi (k px giù per px), col suo cordolo e il suo marciapiede; tra lei e la
     Guayabal la nariz zebrata e poi l'aiuola. Sulle corsie 0-2 la riga di stop e le strisce del semaforo rosso */
  function uscita(ctx, a, x1) {
    const Yb = Math.round((yC(2) + yC(3)) / 2) - 1;                          // la riga tra la corsia 2 e la 3
    for (const dx of [US.x0 - 560, US.x0 - 300]) if (dx + 60 > a && dx - 10 < x1) {
      scrivi(ctx, 'LAS PALMAS', dx, yC(3) - 4, '#e8e4d8');
      const fx = dx + 46, fy = yC(3) - 2; R(ctx, fx, fy, 12, 1, '#e8e4d8'); for (let k = 0; k < 4; k++) R(ctx, fx + 12 + k, fy + Math.round(k * 0.5), 1, 1, '#e8e4d8');   // la freccia: avanti, poi verso di noi
      R(ctx, fx + 13, fy + 2, 4, 1, '#e8e4d8'); R(ctx, fx + 16, fy - 1, 1, 4, '#e8e4d8');
    }
    // la riga di stop e le strisce sulle corsie 0-2 (la corsia 3 se n'è già andata)
    for (let yy = SU; yy < Yb; yy++) {
      const xs = Math.round(US.stop + (GIU - yy) * 0.4);
      if (xs + 3 > a && xs < x1) R(ctx, xs, yy, 3, 1, '#ece8dc');
      if (((yy - SU) >> 1) % 2 === 0 && xs + 22 > a && xs + 6 < x1) R(ctx, xs + 8, yy, 14, 1, '#ece8dc');
    }
    for (let xx = Math.max(a, Math.floor(US.x0)); xx < x1; xx++) {
      const o = Math.round(Math.min(US.max, (xx - US.x0) * US.k));
      R(ctx, xx, Yb, 1, 1, '#e8e4d8');                                                                         // la riga continua della Guayabal
      for (let r = 1; r < o; r++) {                                                                            // la nariz: zebrata, poi l'aiuola
        const y = Yb + r, bordo = r === 1 || r === o - 1;
        if (o < 16 || r < 4 || r > o - 4) R(ctx, xx, y, 1, 1, bordo || (xx - r * 2 + 1000) % 9 < 3 ? '#e8e4d8' : h2(xx, y) < 0.15 ? '#5e5e5c' : '#6a6a66');
        else R(ctx, xx, y, 1, 1, r === 4 || r === o - 4 ? '#d8d4c8' : h2(xx, y) < 0.3 ? '#3a7a2a' : h2(y, xx) < 0.3 ? '#7aba4a' : '#5a9a3a');
      }
      for (let y = Yb + o; y < GIU + o && y < H; y++) R(ctx, xx, y, 1, 1, y === Yb + o && o > 0 ? '#e8e4d8' : h2(xx, y) < 0.18 ? '#5e5e5c' : h2(y, xx) > 0.86 ? '#787874' : '#6a6a66');   // l'uscita
      for (let y = GIU + o; y < H; y++) {                                                                      // il suo cordolo, il marciapiede, l'erba
        const r = y - GIU - o;
        R(ctx, xx, y, 1, 1, r < 3 ? (r === 0 ? '#f4f0ea' : '#d8d4c8') : r < 13 ? ((xx % 16 === 0 || r === 10) ? COL.cemento[2] : COL.cemento[3]) : r < 15 ? '#a8a498' : h2(xx, y) < 0.25 ? '#3a7a2a' : '#5a9a3a');
      }
    }
  }
  /* la bahía, una colonna alla volta (richiesta dell'utente, 2026-12-01: "le macchine parcheggiate sembrano occupare una
     corsia intera"): è il parcheggio ricavato nel marciapiede, non una corsia. Il cordolo rientra (giuBaia: le punte
     inclinate), il fondo è di lastre di cemento, più chiaro dell'asfalto; tra la corsia 2 e la bahía la riga bianca
     continua (fin lì è strada: le macchine ferme stanno tutte sotto); i posti dipinti in tralice come le strisce, uno per
     macchina ferma (dall'inizio della bahía, ogni BA.posto px: dove le mette livelli/guayabal.js), il bordo della cuneta
     lungo il cordolo, le macchie d'olio; sotto, il cordolo, il marciapiede e l'erba, giù quanto rientra la bahía */
  function colonnaBaia(ctx, xx, p, q) {
    const d = Math.round(giuBaia(xx)), y0 = yC(2) + 3, gc = GIU + d, yr = yC(3) + d;          // la riga della corsia 2, il cordolo, dove poggiano le ruote
    const n = Math.floor((q - p) / BA.posto) - 1, mezzo = BA.posto >> 1;                     // i posti: le righe da p + mezzo a p + mezzo + n posti
    for (let y = y0 + 1; y < gc; y++) {
      const lastra = (xx - Math.round((yr - y) * 0.4) - p + 1000 * BA.posto) % (BA.posto >> 1) === 0 || y === y0 + 6;   // le fughe tra le lastre
      const k = xx - p - mezzo - Math.round((yr - y) * 0.4);
      const riga = k >= 0 && k <= n * BA.posto && k % BA.posto === 0;
      R(ctx, xx, y, 1, 1, riga ? '#f4f0ea' : y >= gc - 1 ? '#6e6a62' : lastra ? '#7c786e' : h2(xx, y) < 0.12 ? '#8a867c' : h2(y, xx) > 0.9 ? '#a29e94' : '#96928a');
    }
    if (h2(xx, 41) < 0.04 && d > 6) R(ctx, xx, yr - 2, 3, 1, '#4a4842');                    // le macchie d'olio (sotto le macchine)
    R(ctx, xx, y0, 1, 1, '#f4f0ea'); R(ctx, xx, y0 - 1, 1, 1, '#d8d4c8');                    // la riga continua della corsia 2
    R(ctx, xx, gc, 1, 3, '#d8d4c8'); R(ctx, xx, gc, 1, 1, '#f4f0ea');                         // il cordolo, rientrato
    R(ctx, xx, gc + 3, 1, 10, xx % 16 === 0 ? COL.cemento[2] : COL.cemento[3]); R(ctx, xx, gc + 13, 1, 1, COL.cemento[2]);   // il marciapiede
    R(ctx, xx, gc + 14, 1, 1, '#a8a498');
    if (gc + 15 < H) { R(ctx, xx, gc + 15, 1, H - gc - 15, '#5a9a3a'); if (xx % 2 === 0 && h2(xx, 17) < 0.55) R(ctx, xx, gc + 15 + Math.floor(h2(xx, 18) * 4), 1, 2, h2(xx, 19) < 0.5 ? '#3a7a2a' : '#7aba4a'); }
  }
  function cespuglio(ctx, cx, terra, seme) {                                                                   // le piante basse della zona verde
    if (h2(seme, 3) < 0.5) {                                                                                   // le heliconias: foglie larghe e i becchi rossi e gialli
      for (let k = -2; k <= 2; k++) { R(ctx, cx + k * 3, terra - 9 + Math.abs(k), 2, 9 - Math.abs(k), k % 2 ? '#2e7a2a' : '#4a9a3a'); }
      R(ctx, cx - 1, terra - 12, 2, 3, '#e8302a'); R(ctx, cx - 1, terra - 13, 1, 1, '#f2c200'); R(ctx, cx + 4, terra - 10, 2, 2, '#e8302a');
    } else { for (let n = 0; n < 9; n++) R(ctx, cx - 6 + h2(seme, n) * 12, terra - 7 + h2(n, seme) * 4, 4, 4, VERDI[1 + (n % 3)]); }   // il cespuglio tondo
  }
  function ovale(ctx, cx, y) {                                                                                 // il numero della corsia nell'ovale bianco (come nella foto della Calle 14)
    const B = '#dcd8cc';
    for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2; R(ctx, cx + Math.round(Math.cos(a) * 11), y + Math.round(Math.sin(a) * 2.5), 1, 1, B); }
    scrivi(ctx, '09', cx - 4, y - 2, B);
  }
  function bici(ctx, cx, y) {                                                                                  // la bici dipinta sulla ciclovia
    const B = '#e8eef8';
    for (const dx of [-4, 4]) for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; R(ctx, cx + dx + Math.round(Math.cos(a) * 2), y - 2 + Math.round(Math.sin(a) * 1.2), 1, 1, B); }
    R(ctx, cx - 3, y - 4, 6, 1, B); R(ctx, cx, y - 5, 1, 2, B); R(ctx, cx + 3, y - 5, 2, 1, B);
  }

  // ── i pezzi: dipinti la prima volta che servono, e tenuti (gli ultimi 12)
  const cache = { lontano: new Map(), vicino: new Map() };
  const piatta = tela(CH, HC);
  function dipingi(strato, k) {
    const m = cache[strato];
    if (m.has(k)) { const c = m.get(k); m.delete(k); m.set(k, c); return c; }
    const [c, ctx] = tela(CH, HC), x0 = k * CH, x1 = x0 + CH;
    // la terra, piatta, su una tela a parte; poi colonna per colonna alla sua quota
    const [fc, fx] = piatta; fx.setTransform(1, 0, 0, 1, 0, 0); fx.clearRect(0, 0, CH, HC); fx.translate(-x0, -YT);
    if (strato === 'lontano') terraLontana(fx, x0, x1); else { fondoParq(fx, x0, x1); terraVicina(fx, x0, x1); }
    if (strato === 'lontano') { ctx.save(); ctx.translate(-x0, -YT); for (const e of dietro) if (e.x1 > x0 - 2 && e.x0 < x1 + 2) e.f(ctx); ctx.restore(); }
    let su = 0; for (let i = 0; i < CH; i += 4) su = Math.max(su, quota(x0 + i));
    if (su <= 0 && quota(x1 - 1) <= 0) ctx.drawImage(fc, 0, 0);
    else for (let i = 0; i < CH; i++) {
      const q = Math.round(quota(x0 + i));
      ctx.drawImage(fc, i, 0, 1, HC, i, -q, 1, HC);
      if (strato === 'vicino' && q > 0) muro(ctx, i, x0 + i, HC - q, HC);                          // sotto: il muro di contenimento
    }
    ctx.translate(-x0, -YT);
    for (const e of strato === 'lontano' ? lontano : vicino) if (e.x1 > x0 - 2 && e.x0 < x1 + 2) {
      if (e.ancora === null) { e.f(ctx); continue; }
      const q = Math.round(quota(e.ancora));
      if (q) { ctx.save(); ctx.translate(0, -q); e.f(ctx); ctx.restore(); } else e.f(ctx);
    }
    m.set(k, c); if (m.size > 12) m.delete(m.keys().next().value);
    return c;
  }
  /* il muro di contenimento sotto il marciapiede di qua, sulla loma: pietre di cemento, le fughe, i buchi di scolo */
  function muro(ctx, i, x, y0, y1) {
    for (let y = Math.max(0, y0); y < y1; y++) {
      const fila = Math.floor((y + 1000) / 6), giunto = (y % 6) === 5 || ((x + (fila % 2) * 7) % 14) === 0;
      ctx.fillStyle = giunto ? '#8a8478' : h2(Math.floor((x + (fila % 2) * 7) / 14), fila) < 0.5 ? '#bab2a2' : '#aaa292';
      ctx.fillRect(i, y, 1, 1);
    }
    if (x % 40 === 20) { ctx.fillStyle = '#2a2a30'; ctx.fillRect(i, y0 + 12, 1, 3); }
    ctx.fillStyle = '#6a6458'; ctx.fillRect(i, y0, 1, 1);
  }
  return {
    disegna(ctx, v, strato) {
      for (let k = Math.floor(v.x / CH); k <= Math.floor((v.x + L) / CH); k++) if (k >= 0) ctx.drawImage(dipingi(strato, k), k * CH - v.x, YT - v.y);
    },
    /* la talanquera: il palo bianco e rosso dal pilastro di qua; giù sta di traverso sulle corsie, su punta al cielo */
    cancello(ctx, v, k) {
      const px = GATE - v.x, py = PERNO - v.y;
      if (px < -60 || px > L + 60) return;
      const a = (1 - k) * Math.atan2(SBARRA[0], SBARRA[1]), lung = Math.hypot(SBARRA[0], SBARRA[1]), ex = px + Math.sin(a) * lung, ey = py - Math.cos(a) * lung;
      const n = Math.ceil(lung), punto = (i) => [Math.round(px + (ex - px) * i / n), Math.round(py + (ey - py) * i / n)];
      ctx.fillStyle = CONTORNO; for (let i = 0; i <= n; i++) { const [xx, yy] = punto(i); ctx.fillRect(xx - 1, yy - 1, 3, 3); }
      for (let i = 0; i <= n; i++) { const [xx, yy] = punto(i); ctx.fillStyle = Math.floor(i / 5) % 2 ? '#f4f0ea' : '#d8302a'; ctx.fillRect(xx, yy, 1, 1); }
      R(ctx, px - 3, py - 4, 7, GIU + 2 - PERNO + 4, CONTORNO); R(ctx, px - 2, py - 3, 5, GIU + 1 - PERNO + 3, '#f2c200'); R(ctx, px - 2, py - 3, 5, 2, '#1e1e24');   // il pilastro
      R(ctx, px - 1, py - 7, 3, 3, k > 0.5 ? '#3aff6a' : '#ff3a30');                                                     // la lucetta
    },
    /* dove la sbarra abbassata attraversa la corsia a quella y (lì la moto si ferma) */
    xCancello: (y) => GATE + Math.max(0, PERNO - y) * SBARRA[0] / SBARRA[1],
  };
}
