/* ════════════════════════════════════════════════════════════════
   LIVELLO 1 · Ayurá → Centro de la Moda (il piano è in livelli/ayura.md)
   Nove stanze come in Celeste. Tile da 8 px; Vito salta ~6 tile in alto e ~5 in lungo, i pozzi per
   saltare tra i muri sono larghi 4, un telone col tuffo rimanda su di ~4 tile (~6 tenendo il salto).
   Il mondo ha due fasce: in alto (righe 0-22) la passerella e la rampa dello svincolo, in basso
   (righe 23-45) la stazione e le strade. Il pavimento delle stanze basse è la riga 18 della stanza.

   Legenda:  #  pieno   t  telone (ci si rimbalza col tuffo)   k  chioma di guayacán (anche)   r  balcone con la reja
             h  tetto della taquilla   %  muro finto   ^  spine
             V  partenza   c  canna (punto di ripresa)   G  GoGoldBar dentro un muro finto   F  arrivo
             u  gallinazo (gira e scende in picchiata)   p  paloma (vola a otto, si posa)   o  perico (a scatti)
             L  loquito (per dopo)   a  arepa   f  telefono   b  buñuelo   z  mazamorra
════════════════════════════════════════════════════════════════ */
import { stanza } from '../motore/stanze.js';
import { D } from '../motore/lingua.js';
import { T } from '../motore/mondo.js';
import { fondaleFiume, filiFiume } from '../arte/fiume.js';

const STANZE = [
  /* 3 · Pasarela: si esce dalla stazione (il prologo) sulla passerella sopra il río Medellín, coi giunti aperti
     per i lavori: chi ci cade finisce nel fiume (la corrente lo porta un attimo, poi si riprende).
     Nella facciata della stazione la porta del Metro: con ↑ si torna dentro (al prologo).
     La stanza è alta 46 righe come l'intercambio: dall'impalcato (righe 18-19) si cade tra i piloni fino al fiume,
     che scorre a livello della strada (il pelo dell'acqua alla riga 41, come la terra dell'intercambio). */
  stanza('pasarela', 80, 0, 80, 46, (r, p) => {
    r(0, 18, 79, 19, '#');                       // l'impalcato
    r(0, 4, 1, 17, '#');                         // la facciata dell'edificio della stazione, da cui si esce
    p(4, 17, 'V');
    r(16, 18, 18, 19, '.'); r(33, 18, 36, 19, '.'); r(51, 18, 54, 19, '.');   // giunti aperti: 3, 4, 4
    r(42, 16, 43, 17, '#');                      // la transenna dei lavori
    // sotto il ponte, a destra: la banchina sul fiume, alla quota della strada dell'intercambio (ci si arriva da lì,
    // camminando a sinistra invece di andare al pozzo). Ci suona la papayera di dicembre; per terra, un telefono
    r(72, 41, 79, 45, '&');
    p(76, 40, 'c'); p(73, 40, 'f');
  }),

  /* 4 · Intercambio: sotto lo svincolo, tra i piloni. Si impara a saltare tra i muri (pozzo a destra).
     GoGoldBar 1: nel muro di sinistra del pozzo c'è un tratto finto (non ci si aggrappa: è l'indizio). */
  stanza('intercambio', 160, 0, 40, 46, (r, p) => {
    r(0, 18, 9, 19, '#');                        // l'arrivo dalla passerella (lungo fino a 2 tile dal pilone: dal pilone ci si torna)
    r(0, 41, 39, 45, '#');                       // terra
    r(0, 20, 0, 36, '#');                        // il muro sotto l'arrivo; in basso il passaggio verso la banchina sotto il ponte
    r(6, 20, 7, 36, '#');                        // un pilastro che pende dall'arrivo: col pilone fa un pozzo (si risale dalla banchina)
    r(12, 23, 15, 40, '#');                      // pilone (la cima a 5 sotto l'arrivo: dal pilone si torna alla passerella)
    r(20, 21, 27, 40, '#');                      // muro A del pozzo
    r(32, 18, 39, 40, '#');                      // muro B: la cima è l'uscita
    r(22, 27, 27, 29, '%'); p(23, 29, 'G');      // la nicchia nascosta, chiusa da un muro finto
  }),

  /* 5 · Rampa: lo svincolo sopra l'Autopista. Salti e muri insieme: dal tratto basso si risale in un pozzo
     tra il pilone che pende dalla carreggiata di sopra e il muro della rampa alta; poi giù a salti fino alla sponda.
     In fondo passa il traffico: chi cade dalla rampa finisce sull'asfalto e lo prende un veicolo. */
  stanza('rampa', 200, 0, 60, 50, (r) => {
    r(0, 18, 12, 19, '#');                       // tratto 1 (dall'intercambio)
    r(17, 22, 25, 23, '#');                      // tratto 2, più in basso
    r(8, 6, 21, 7, '#'); r(20, 8, 21, 18, '#');  // la carreggiata di sopra e il suo pilone che pende: muro sinistro del pozzo
    r(26, 6, 27, 23, '#');                       // muro destro del pozzo: chiude il tratto 2
    r(26, 6, 37, 7, '#');                        // tratto 3, in alto: ci si arriva salendo nel pozzo
    r(41, 10, 49, 11, '#'); r(53, 14, 57, 15, '#');   // tratti 4 e 5, in discesa a gradini di 4 (si risalgono)
    r(47, 12, 48, 41, '#'); r(53, 16, 54, 36, '#');   // i loro piloni (finiscono sul bordo della strada, non ci passano dentro): tra i due un pozzo, per risalire dalla sponda
    r(49, 41, 59, 41, '#');                      // la sponda: si esce a destra (sotto passa l'Autopista; finisce sul guard-rail)
  }),

  /* 6 · Mayorista: il mercato all'ingrosso. Si impara il tuffo sui teloni; le arepas dal carretto.
     Le palomas volano a otto sopra i teloni (un'arepa per terra le distrae).
     A destra il capannone del mercato: dentro si passa; sul tetto (su dai teloni) suona il trio de cuerdas
     e ci sono le arepas. GoGoldBar 2: in fondo al tetto un tratto finto (ci si cade dentro). */
  stanza('mayorista', 260, 23, 80, 23, (r, p) => {
    r(0, 18, 79, 22, '#');
    r(8, 14, 12, 14, 't'); r(14, 9, 17, 17, '#');     // il primo telone e la pila di casse
    r(19, 14, 23, 14, 't');                      // un telone anche dall'altra parte: la pila si scavalca nei due versi
    r(32, 18, 45, 22, '.');                      // il fosso
    r(34, 14, 36, 14, 't'); r(40, 12, 42, 12, 't');   // teloni in fila sopra il fosso
    r(46, 16, 47, 17, '#');                      // due casse sul bordo del fosso: tornando indietro, da qui si salta sul telone
    r(53, 15, 54, 17, '#'); r(56, 12, 59, 12, 't'); r(60, 9, 62, 9, 't');   // verso il tetto del capannone
    r(64, 6, 79, 7, '#');                        // il tetto del capannone (sotto, dentro, si passa)
    r(77, 6, 79, 7, '%'); p(78, 7, 'G');         // in fondo al tetto un tratto finto, col segreto
    p(70, 5, 'c'); p(65, 5, 'a');                // sul tetto: il trio de cuerdas, e le arepas
  }),

  /* 7 · Bodegas: capannoni. I pericos a scatti sopra la strada: qui il flash (se si è trovato il telefono) li spaventa. */
  stanza('bodegas', 340, 23, 40, 23, (r, p) => {
    r(0, 18, 39, 22, '#');
    r(2, 18, 7, 22, '.'); r(2, 22, 5, 22, 'r');  // all'inizio, le scale che scendono al parquecito (il primo pianerottolo)
    r(4, 17, 4, 17, '#'); r(22, 16, 23, 17, '#');     // muretti
    r(28, 14, 30, 17, '#');                           // casse
  }),

  /* 7b · Il parquecito, giù dalle scale all'inizio delle bodegas (una strada più in basso, come succede a Medellín):
     alberi, fiori, una panchina; davanti passano le macchine. Niente uccelli: ci si siede (↑) e si guarda.
     Sulla panchina dorme un cane. Le scale: pianerottoli di grata con la ringhiera, a zig-zag. */
  stanza('parque', 340, 46, 40, 23, (r) => {
    r(0, 0, 1, 13, '&'); r(8, 0, 8, 9, '&');     // la tromba delle scale (muri di contenimento)
    r(2, 4, 5, 4, 'r'); r(4, 7, 7, 7, 'r'); r(2, 10, 5, 10, 'r');   // i pianerottoli (il primo lontano dal bordo: niente andirivieni di stanza)
    r(0, 14, 39, 22, '&');                       // il prato e, davanti, la strada (dipinta: ci passano le macchine)
    r(39, 0, 39, 13, '&');
  }),

  /* 8 · Calle 85: le strade di Itagüí, tutto insieme: il gallinazo che gira sopra la strada.
     Sul tetto della prima casa (dal tetto della seconda, un salto a sinistra) suona la parranda.
     In fondo il palazzo alto col portico: dal tetto della seconda casa si sale balcone dopo balcone (fino all'abuela).
     GoGoldBar 3: in fondo a quel tetto, nel comignolo finto. */
  stanza('calle85', 380, 23, 60, 23, (r, p) => {
    r(0, 18, 59, 22, '#');
    r(8, 14, 10, 14, 't'); r(12, 11, 19, 17, '#');    // telone e il camion parcheggiato
    r(27, 16, 27, 17, '#');                      // un paracarro (fuori dal portico: sotto la casa non ci sarebbe spazio per saltarlo)
    // in fondo il palazzo alto: sotto il portico si passa; sul fianco i balconi salgono fino in cima (l'abuela)
    r(54, 0, 59, 9, '#'); r(52, 3, 53, 3, 'r');   // il primo balcone (il secondo è già nella stanza di sopra)
    r(52, 13, 53, 13, 't');                      // il tendone di un negozio sul fianco della seconda casa: tornando indietro, da qui si sale sul tetto
    r(31, 5, 41, 14, '#'); r(46, 8, 51, 17, '#');     // due case (la prima sporge sul portico: ci si passa sotto); in mezzo si sale tra i muri
    p(37, 4, 'c');                                    // sul tetto della prima casa: la parranda
    r(31, 1, 32, 1, '#'); r(31, 2, 32, 4, '%'); p(31, 4, 'G');   // il comignolo finto
  }),

  /* 8b · In cima al palazzo alto di Calle 85: si sale balcone dopo balcone; sull'ultimo, il più grande, l'abuela
     coi suoi gerani. Lassù, sopra la strada, tira vento e girano i gallinazos. */
  stanza('torre', 420, 0, 40, 23, (r) => {
    r(14, 6, 19, 22, '#');                       // il palazzo
    r(11, 22, 13, 22, 'r'); r(12, 18, 13, 18, 'r'); r(11, 14, 13, 14, 'r');   // i balconi, ogni 4 righe
    r(9, 10, 13, 10, 'r');                       // il balcone dell'abuela
    r(14, 4, 19, 5, '#'); r(16, 2, 18, 3, '#');  // il tetto, col serbatoio dell'acqua
  }),

  /* 9 · Centro de la Moda: mattoni, pilastri-ciminiera, la torre a traliccio. L'arrivo sotto il portico.
     In piazza il mazamorrero (regala una mazamorra: la vita massima passa da 3 a 4), poi il portico */
  stanza('moda', 440, 23, 40, 23, (r, p) => {
    r(0, 18, 39, 22, '#');
    r(26, 16, 39, 17, '#');                      // i gradini del portico
    p(34, 15, 'F');
  }),
];

/* x, y in px nel mondo */
const px = (tile) => tile * T;
// il río Medellín sotto la passerella: il pelo dell'acqua, le sponde (dove comincia e finisce l'acqua), i piloni del ponte
// (a destra la sponda è la banchina, più bassa: ci si cammina, alla quota della strada dell'intercambio)
const FIUME = { stanza: 'pasarela', y: px(41) + 4, y1: px(46), impalcato: px(20), argine: [px(37), px(41)], sponde: [px(80 + 5), px(80 + 72)],
                x0: px(80), x1: px(160), piloni: [px(80 + 26), px(80 + 44), px(80 + 63)], verso: 1 };
// il parquecito: i muri delle scale, due grandi guayacanes fioriti (gialli), le eliconie, il lampione,
// la panchina, il prato col cordolo; sotto il cordolo la strada (la dipinge disegnaStrada) e il marciapiede davanti
function parque(ctx, r, m) {
  const x0 = r.x0, y0 = r.y0, w = r.x1 - r.x0, prato = y0 + px(14);
  const c0 = Math.floor(x0 / T), r0 = Math.floor(y0 / T);
  for (let cy = r0; cy < r0 + 14; cy++) for (let cx = c0; cx < c0 + 40; cx++) {       // i muri: cemento con le righe dei casseri
    if (!m.eProprio(cx, cy)) continue;
    const x = cx * T, y = cy * T;
    ctx.fillStyle = (cx + cy) % 2 ? '#a8a49a' : '#b0aca2'; ctx.fillRect(x, y, T, T); ctx.fillStyle = '#8e8a80'; ctx.fillRect(x, y + 7, T, 1);
    if ((cx * 5 + cy) % 7 === 0) { ctx.fillStyle = '#5a8a3a'; ctx.fillRect(x + 2, y + 3, 2, 3); }
  }
  const albero = (tx, alto, chioma, fiori) => {                          // un guayacán: il tronco storto, la chioma tonda a ciuffi
    const bx = x0 + px(tx);
    ctx.fillStyle = '#5a3a24'; for (let k = 0; k < alto; k++) ctx.fillRect(bx + Math.round(Math.sin(k * 0.08) * 3), prato - k, 4, 1);
    ctx.fillStyle = '#7a5434'; for (let k = 0; k < alto; k++) ctx.fillRect(bx + Math.round(Math.sin(k * 0.08) * 3), prato - k, 1, 1);
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4, rr = chioma * (0.4 + ((i * 37) % 10) / 16), cx = bx + 2 + Math.cos(a) * rr * 1.3, cy = prato - alto - chioma * 0.3 + Math.sin(a) * rr * 0.7;
      const rad = 5 + (i % 4);
      for (let yy = -rad; yy <= rad; yy++) { const ww = Math.round(Math.sqrt(rad * rad - yy * yy) * 1.2); ctx.fillStyle = yy < -rad / 3 ? fiori[2] : yy < rad / 3 ? fiori[1] : fiori[0]; ctx.fillRect(Math.round(cx) - ww, Math.round(cy) + yy, ww * 2, 1); }
    }
  };
  albero(14, 62, 26, ['#c8902a', '#f0b828', '#ffe070']);
  albero(31, 52, 22, ['#3a7a2a', '#4e9a34', '#7ac04a']);
  ctx.fillStyle = '#3a3a44'; ctx.fillRect(x0 + px(36), prato - 44, 2, 44); ctx.fillRect(x0 + px(36) - 6, prato - 44, 8, 2);   // il lampione
  ctx.fillStyle = '#fff2c0'; ctx.fillRect(x0 + px(36) - 6, prato - 42, 4, 2);
  for (const fx of [px(9), px(19), px(27)]) for (let k = 0; k < 5; k++) {   // le eliconie: foglie verdi, i becchi rossi e gialli
    ctx.fillStyle = '#2e7a3a'; ctx.fillRect(x0 + fx + k * 3, prato - 8 - (k % 3) * 2, 2, 8 + (k % 3) * 2);
    ctx.fillStyle = k % 2 ? '#e83a2a' : '#f0c030'; ctx.fillRect(x0 + fx + k * 3, prato - 10 - (k % 3) * 2, 3, 2);
  }
  // la panchina: le doghe di legno sullo zoccolo di cemento
  const bx = x0 + px(22);
  ctx.fillStyle = '#8a8a86'; ctx.fillRect(bx + 2, prato - 6, 3, 6); ctx.fillRect(bx + 19, prato - 6, 3, 6);
  ctx.fillStyle = '#9a6a3a'; ctx.fillRect(bx, prato - 7, 24, 2); ctx.fillRect(bx, prato - 14, 24, 2); ctx.fillRect(bx, prato - 11, 24, 2);
  ctx.fillStyle = '#c08a50'; ctx.fillRect(bx, prato - 7, 24, 1); ctx.fillRect(bx, prato - 14, 24, 1);
  ctx.fillStyle = '#6a4a2a'; ctx.fillRect(bx + 1, prato - 14, 2, 8); ctx.fillRect(bx + 21, prato - 14, 2, 8);
  // il prato col cordolo, e davanti (sotto la strada) il marciapiede
  ctx.fillStyle = '#4e9a34'; ctx.fillRect(x0, prato, w, 5); ctx.fillStyle = '#7ac04a'; ctx.fillRect(x0, prato, w, 1);
  for (let x = x0; x < x0 + w; x += 3) { ctx.fillStyle = (x * 7) % 5 ? '#3a7a2a' : '#8ad05a'; ctx.fillRect(x, prato - 1 - ((x * 13) % 3), 1, 2); }
  ctx.fillStyle = '#c8c4ba'; ctx.fillRect(x0, prato + 5, w, 13); ctx.fillStyle = '#e0dcd2'; ctx.fillRect(x0, prato + 5, w, 1);   // il marciapiede fino alla strada
  ctx.fillStyle = '#b0aca2'; for (let x = x0; x < x0 + w; x += 16) ctx.fillRect(x, prato + 6, 1, 12);
  ctx.fillStyle = '#b8b4aa'; ctx.fillRect(x0, y0 + px(21) + 4, w, r.y1 - (y0 + px(21) + 4)); ctx.fillStyle = '#d0ccc2'; ctx.fillRect(x0, y0 + px(21) + 4, w, 1);
}
// il portico del palazzo alto di Calle 85: due colonne e la trave (dietro: ci si passa davanti), le vetrine in fondo
function portico(ctx, r) {
  const x0 = r.x0 + px(54), x1 = r.x0 + px(60), y0 = r.y0 + px(10), y1 = r.y0 + px(18);
  ctx.fillStyle = '#5a5048'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);                        // l'ombra sotto il portico
  ctx.fillStyle = '#8ab8c8'; ctx.fillRect(x0 + 10, y0 + 18, 22, 30); ctx.fillStyle = '#c8e4ee'; ctx.fillRect(x0 + 10, y0 + 18, 22, 2);   // la vetrina
  ctx.fillStyle = '#3a3a44'; ctx.fillRect(x0 + 10, y0 + 32, 22, 1);
  for (const cx of [x0, x1 - 6]) { ctx.fillStyle = '#b0aca2'; ctx.fillRect(cx, y0, 6, y1 - y0); ctx.fillStyle = '#d0ccc2'; ctx.fillRect(cx, y0, 2, y1 - y0); ctx.fillStyle = '#8e8a80'; ctx.fillRect(cx + 5, y0, 1, y1 - y0); }
}
// dentro il capannone del Mayorista (dietro a tutto, senza contorno): il muro di fondo, i banchi con la frutta,
// le lampadine appese, le colonne che reggono il tetto
function capannone(ctx, r) {
  const x0 = r.x0 + px(64), x1 = r.x1, y0 = r.y0 + px(8), y1 = r.y0 + px(18);
  ctx.fillStyle = '#b8966c'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  ctx.fillStyle = '#a8865e'; for (let y = y0 + 5; y < y1; y += 7) ctx.fillRect(x0, y, x1 - x0, 1);
  ctx.fillStyle = '#6a5040'; ctx.fillRect(x0, y0, x1 - x0, 3);                          // la trave sotto il tetto
  const frutta = ['#f0c020', '#e0502a', '#7ac040', '#f08a30', '#c02a4a'];
  for (let k = 0; k < 3; k++) {
    const bx = x0 + 10 + k * 40;
    ctx.fillStyle = k % 2 ? '#2a8a5a' : '#c8402a'; ctx.fillRect(bx - 2, y1 - 30, 30, 3);         // il tendone del banco
    ctx.fillStyle = '#f4ecd8'; for (let i = 0; i < 30; i += 6) ctx.fillRect(bx - 2 + i, y1 - 30, 3, 3);
    ctx.fillStyle = '#7a4a2a'; ctx.fillRect(bx, y1 - 10, 26, 10); ctx.fillStyle = '#9a6238'; ctx.fillRect(bx, y1 - 10, 26, 1);   // il bancone
    for (let i = 0; i < 12; i++) { ctx.fillStyle = frutta[(i + k) % frutta.length]; ctx.fillRect(bx + 1 + (i % 6) * 4, y1 - 13 + Math.floor(i / 6) * 2 - (i % 2), 3, 2); }
    ctx.fillStyle = '#3a3040'; ctx.fillRect(bx + 12, y0 + 3, 1, 8); ctx.fillStyle = '#ffe08a'; ctx.fillRect(bx + 11, y0 + 11, 3, 2);   // la lampadina
  }
  ctx.fillStyle = '#7a6a5e'; ctx.fillRect(x0 + 1, y0, 5, y1 - y0); ctx.fillRect(x1 - 6, y0, 5, y1 - y0);   // le colonne
  ctx.fillStyle = '#9a8a7a'; ctx.fillRect(x0 + 1, y0, 1, y1 - y0); ctx.fillRect(x1 - 6, y0, 1, y1 - y0);
}

export const LIVELLO = {
  id: 'ayura', nome: 'Ayurá', arrivo: 'Centro de la Moda', riepilogo: true,
  stanze: STANZE,
  quotaMuri: px(2),                            // ci si aggrappa quasi fino in cima (i bordi del mondo da soli non si scalano)
  poteri: { dash: false },                      // il dash si sblocca nel livello 2
  giacca: true,                                  // (tornando dal livello 2 col dash: la giacca nera del sarto)
  prossimo: 'moda',                              // all'arrivo, col salto: La Vía de la Moda
  arrivi: { moda: { x: px(440 + 30) + 4, y: px(23 + 16), dir: -1 } },   // tornando dal livello 2: sui gradini del portico
  // le strade col traffico: y = l'asfalto della corsia vicina (px); cadendoci, un veicolo investe Vito
  // in fondo alla rampa (dove prima c'era il vuoto) l'Autopista: tre corsie; si atterra in quella di mezzo
  fiumi: [FIUME],
  terra: px(50),                                 // il livello della strada per lo sfondo (il parquecito più sotto non conta)
  // la panchina del parquecito: davanti, ↑ per sedersi e guardare; le stanze tranquille: niente reggaeton
  panchine: [{ x: px(340 + 23) + 4, y: px(46 + 14), dir: 1, nome: 'PARQUE LOS GUAYACANES' }],
  quiete: ['parque'],
  // la gente nascosta: il tintero in cima al cavalcavia, l'abuela in cima al palazzo alto, il cane al parquecito
  personaggi: [
    { tipo: 'tintero', x: px(200 + 12) + 4, y: px(6) },
    { tipo: 'abuela', x: px(420 + 11) + 4, y: px(10) },               // sull'ultimo balcone del palazzo alto
    { tipo: 'perro', x: px(340 + 26) + 4, y: px(46 + 14) },           // dorme accanto alla panchina del parquecito
  ],
  mazamorrero: { x: px(440 + 15), y: px(23 + 18) },     // in piazza, prima del portico
  musica: 'reggaeton',                          // per strada, lontano dai musicanti, si sente il reggaeton
  musicanti: ['decembrina', 'pasillo', 'parranda'],   // i punti di ripresa (c), in ordine: la papayera di dicembre, il trio di cuerdas, la parranda
  battuta: { testo: 'JUEPUTA UN GALLINAZO', dopo: 0.8, dura: 3.2 },
  // i pensieri di Vito in due posti tranquilli (senza uccelli): il primo sulla panchina del parquecito (col cane),
  // il secondo vicino all'abuela, ma solo se il primo l'ha già detto (sennò lì sta zitto)
  pensieri: {
    testi: [D('OH! CELE HA DETTO CHE\nSTA USCENDO CON UNA CHINA', 'OH! CELE DIJO QUE ESTA\nSALIENDO CON UNA CHINA'), '...CHE CALLARO'],   // (la seconda è uguale nelle due lingue)
    posti: [{ x: px(340 + 23) + 4, y: px(46 + 14), r: 50 }, { x: px(420 + 11) + 4, y: px(10), r: 40 }],
  },   // appena fuori dalla stazione, i gallinazos sopra la passerella
  fondali: [{ stanza: 'pasarela', disegna: (ctx) => fondaleFiume(ctx, FIUME), sopra: (ctx) => filiFiume(ctx, FIUME) },
            { stanza: 'mayorista', disegna: () => {}, sopra: capannone },
            { stanza: 'parque', disegna: parque },
            { stanza: 'calle85', disegna: () => {}, sopra: portico }],
  // la porta della stazione, nella facciata all'inizio della passerella: con ↑ si torna nel Metro (al prologo)
  uscite: [{ x: px(80) + 16, y: px(18), livello: 'metro', porta: 'stazione' }],
  strade: [{ stanza: 'parque', y: px(46 + 20) + 2, corsie: [{ y: px(46 + 18) + 2, verso: 1 }, { y: px(46 + 20) + 2, verso: -1 }], innocua: true },   // davanti al parquecito
           { stanza: 'rampa', y: px(46), corsie: [{ y: px(46) - 14, verso: 1 }, { y: px(46), verso: -1 }, { y: px(46) + 15, verso: 1 }] }],
  // dentro la stazione: i cartelli blu del Metro (niente graffiti: Cultura Metro)
  cartelli: [
    { x: px(80 + 3), y: px(37) - 38, righe: ['RIO', 'MEDELLIN'], tinta: 'via', terra: px(37) },   // il cartello verde sulla sponda, giù al fiume
    { x: px(440 + 34) + 4, y: px(23 + 7), righe: ['CENTRO DE LA MODA'], tinta: 'moda' },
  ],
  // fuori: le istruzioni sono graffiti, sotto il punto dove servono
  graffiti: [
    { x: px(160 + 20) + 3, y: px(33), testo: 'SALTA', colori: ['#ffd23f', '#ff7a2a', '#2b1d3a'], scala: 2 },
    { x: px(260 + 2), y: px(42) + 3, testo: D('SALTO IN ARIA', 'SALTO EN EL AIRE'), colori: ['#43e8d8', '#2f7bff', '#ffd23f'], scala: 2 },   // (il tutorial: nelle due lingue; SALTA, Q AREPA, E FLASH valgono per tutte e due)
    { x: px(260 + 24), y: px(42) + 3, testo: 'Q AREPA', colori: ['#ffd23f', '#e8a23c', '#ff4fa3'], scala: 2 },
    { x: px(340 + 24), y: px(42) + 3, testo: 'E FLASH', colori: ['#ffffff', '#c9d6ff', '#ff3d6e'], scala: 2 },
    { x: px(380 + 22), y: px(42) + 3, testo: 'MEDALLO', colori: ['#b6ff4a', '#2bb673', '#ff4fa3'], scala: 2 },
  ],
  // gli uccelli (tile del mondo): dalla stanza 3 in poi, tanti e cattivi. Le stanze 1-2 restano tranquille (si impara).
  uccelli: [
    // passerella: gallinazos che girano sopra l'Autopista
    { tipo: 'gallinazo', x: 115, y: 8, r: 44 }, { tipo: 'gallinazo', x: 140, y: 6, r: 50 },
    // intercambio: palomas dentro il pozzo (un otto stretto e alto: si sale tra i muri e tra le ali), un perico al pilone
    { tipo: 'paloma', x: 190, y: 30, ax: 9, ay: 44, vel: 2.2 }, { tipo: 'paloma', x: 190, y: 24, ax: 9, ay: 30, vel: 2.7 },
    { tipo: 'perico', x: 176, y: 30, raggio: 30 },
    // rampa: gallinazos sopra il vuoto, un perico in cima al pozzo
    { tipo: 'gallinazo', x: 225, y: 3, r: 40 }, { tipo: 'perico', x: 224, y: 10, raggio: 22 }, { tipo: 'gallinazo', x: 248, y: 15, r: 44 },
    // mercato: uno stormo di palomas sopra i teloni, un gallinazo
    { tipo: 'paloma', x: 290, y: 31 }, { tipo: 'paloma', x: 296, y: 29 }, { tipo: 'paloma', x: 302, y: 32 },
    { tipo: 'paloma', x: 316, y: 30 }, { tipo: 'paloma', x: 322, y: 34 }, { tipo: 'gallinazo', x: 330, y: 27, r: 40 },
    // bodegas: uno sciame di pericos (il telefono e il flash servono qui)
    { tipo: 'perico', x: 350, y: 34 }, { tipo: 'perico', x: 356, y: 36 }, { tipo: 'perico', x: 366, y: 33 }, { tipo: 'perico', x: 372, y: 35 },
    // calle 85: gallinazos sulla strada e pericos tra le case
    { tipo: 'gallinazo', x: 398, y: 30, r: 46 }, { tipo: 'gallinazo', x: 426, y: 25, r: 40 },
    { tipo: 'perico', x: 405, y: 36 }, { tipo: 'perico', x: 430, y: 33, raggio: 40 }, { tipo: 'perico', x: 432, y: 37 },
    // centro de la moda: niente uccelli (la piazza del mazamorrero è tranquilla)
  ],
  // le piante davanti, vicinissime alla camera
  // (si fanno trasparenti quando dietro c'è Vito o un nemico: entita/entita.js)
  primoPiano: [
    { pianta: 'banano', x: px(86), y: px(2), ancora: 'alto', scala: 0.6, gradi: 172 },          // pasarela: un banano che pende dall'alto
    { pianta: 'felce', x: px(150), y: px(46) + 10, ancora: 'basso', scala: 0.55 },              // e le felci della sponda, davanti al fiume
    { pianta: 'banano', x: px(175), y: px(20), ancora: 'alto', scala: 0.6, gradi: 176 },
    { pianta: 'banano2', x: px(290), y: px(46) + 16, ancora: 'basso', scala: 0.5 },
    { pianta: 'buganvilla', x: px(300), y: px(24), ancora: 'alto', scala: 0.8 },
    { pianta: 'palma', x: px(420), y: px(24), ancora: 'alto', scala: 0.7, gradi: 180, specchia: true },
    { pianta: 'heliconia', x: px(470), y: px(46) + 14, ancora: 'basso', scala: 0.55 },
  ],
};
