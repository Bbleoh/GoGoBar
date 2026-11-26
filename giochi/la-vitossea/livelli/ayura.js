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
import { T } from '../motore/mondo.js';
import { fondaleFiume, filiFiume } from '../arte/fiume.js';

const STANZE = [
  /* 3 · Pasarela: si esce dalla stazione (il prologo) sulla passerella sopra il río Medellín, coi giunti aperti
     per i lavori: chi ci cade finisce nel fiume (la corrente lo porta un attimo, poi si riprende). Canna 1 alla fine.
     La stanza è alta 46 righe come l'intercambio: dall'impalcato (righe 18-19) si cade tra i piloni fino al fiume,
     che scorre a livello della strada (il pelo dell'acqua alla riga 41, come la terra dell'intercambio). */
  stanza('pasarela', 80, 0, 80, 46, (r, p) => {
    r(0, 18, 79, 19, '#');                       // l'impalcato
    r(0, 4, 1, 17, '#');                         // la facciata dell'edificio della stazione, da cui si esce
    p(4, 17, 'V');
    r(16, 18, 18, 19, '.'); r(33, 18, 36, 19, '.'); r(51, 18, 54, 19, '.');   // giunti aperti: 3, 4, 4
    r(42, 16, 43, 17, '#');                      // la transenna dei lavori
    p(66, 17, 'c');
  }),

  /* 4 · Intercambio: sotto lo svincolo, tra i piloni. Si impara a saltare tra i muri (pozzo a destra).
     GoGoldBar 1: nel muro di sinistra del pozzo c'è un tratto finto (non ci si aggrappa: è l'indizio). */
  stanza('intercambio', 160, 0, 40, 46, (r, p) => {
    r(0, 18, 7, 19, '#');                        // l'arrivo dalla passerella
    r(0, 41, 39, 45, '#');                       // terra
    r(0, 20, 0, 40, '#');                        // il muro sotto l'arrivo (a sinistra c'è il vuoto sotto la passerella)
    r(12, 26, 15, 40, '#');                      // pilone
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
    r(41, 12, 47, 13, '#'); r(51, 20, 55, 21, '#');   // tratti 4 e 5, in discesa
    r(54, 41, 59, 42, '#');                      // la sponda: si esce a destra (sotto passa l'Autopista)
  }),

  /* 6 · Mayorista: il mercato all'ingrosso. Si impara il tuffo sui teloni; le arepas dal carretto.
     Le palomas volano a otto sopra i teloni (un'arepa per terra le distrae).
     Canna 2. GoGoldBar 2: su in cima, nel blocco del tetto (si entra dal lato sinistro). */
  stanza('mayorista', 260, 23, 80, 23, (r, p) => {
    r(0, 18, 79, 22, '#');
    r(8, 14, 12, 14, 't'); r(14, 9, 17, 17, '#');     // il primo telone e la pila di casse
    for (const x of [22, 24, 26]) p(x, 17, 'a');      // le arepas del carretto
    r(32, 18, 45, 22, '.');                      // il fosso
    r(34, 14, 36, 14, 't'); r(40, 12, 42, 12, 't');   // teloni in fila sopra il fosso
    p(52, 17, 'c');
    r(53, 15, 54, 17, '#'); r(56, 12, 59, 12, 't'); r(61, 7, 63, 7, 't');   // verso il tetto
    r(66, 1, 74, 5, '#'); r(66, 2, 72, 4, '%'); p(70, 4, 'G');        // il blocco del tetto e il segreto
  }),

  /* 7 · Bodegas: capannoni. I pericos a scatti sopra la strada; il telefono e il flash (li spaventa). */
  stanza('bodegas', 340, 23, 40, 23, (r, p) => {
    r(0, 18, 39, 22, '#');
    r(4, 17, 4, 17, '#'); r(22, 16, 23, 17, '#');     // muretti
    r(28, 14, 30, 17, '#'); p(29, 13, 'f');           // casse col telefono sopra
  }),

  /* 8 · Calle 85: le strade di Itagüí, tutto insieme: il gallinazo che gira sopra la strada. Canna 3 all'inizio.
     GoGoldBar 3: sul tetto della prima casa, nel comignolo finto. */
  stanza('calle85', 380, 23, 60, 23, (r, p) => {
    r(0, 18, 59, 22, '#');
    p(3, 17, 'c');
    r(8, 14, 10, 14, 't'); r(12, 11, 19, 17, '#');    // telone e il camion parcheggiato
    r(34, 16, 34, 17, '#');
    r(38, 5, 41, 14, '#'); r(46, 8, 51, 17, '#');     // due case (la prima sporge sul portico: ci si passa sotto); in mezzo si sale tra i muri
    r(38, 1, 39, 1, '#'); r(38, 2, 39, 4, '%'); p(38, 4, 'G');   // il comignolo finto
  }),

  /* 9 · Centro de la Moda: mattoni, pilastri-ciminiera, la torre a traliccio. L'arrivo sotto il portico. */
  /* 9 · Centro de la Moda: in piazza il mazamorrero (regala una mazamorra: la vita massima passa da 3 a 4), poi il portico */
  stanza('moda', 440, 23, 40, 23, (r, p) => {
    r(0, 18, 39, 22, '#');
    r(26, 16, 39, 17, '#');                      // i gradini del portico
    p(34, 15, 'F');
  }),
];

/* x, y in px nel mondo */
const px = (tile) => tile * T;
// il río Medellín sotto la passerella: il pelo dell'acqua, le sponde (dove comincia e finisce l'acqua), i piloni del ponte
const FIUME = { stanza: 'pasarela', y: px(41) + 4, y1: px(46), impalcato: px(20), argine: px(37), sponde: [px(80 + 5), px(80 + 76)],
                piloni: [px(80 + 26), px(80 + 44), px(80 + 63)], verso: 1 };

export const LIVELLO = {
  id: 'ayura', nome: 'Ayurá', arrivo: 'Centro de la Moda', riepilogo: true,
  stanze: STANZE,
  quotaMuri: px(2),                            // ci si aggrappa quasi fino in cima (i bordi del mondo da soli non si scalano)
  poteri: { dash: false },                      // il dash si sblocca nel livello 2
  // le strade col traffico: y = l'asfalto della corsia vicina (px); cadendoci, un veicolo investe Vito
  // in fondo alla rampa (dove prima c'era il vuoto) l'Autopista: tre corsie; si atterra in quella di mezzo
  fiumi: [FIUME],
  mazamorrero: { x: px(440 + 15), y: px(23 + 18) },     // in piazza, prima del portico
  battuta: { testo: 'JUEPUTA UN GALLINAZO', dopo: 0.8, dura: 3.2 },   // appena fuori dalla stazione, i gallinazos sopra la passerella
  fondali: [{ stanza: 'pasarela', disegna: (ctx) => fondaleFiume(ctx, FIUME), sopra: (ctx) => filiFiume(ctx, FIUME) }],
  strade: [{ stanza: 'rampa', y: px(46), corsie: [{ y: px(46) - 14, verso: 1 }, { y: px(46), verso: -1 }, { y: px(46) + 15, verso: 1 }] }],
  // dentro la stazione: i cartelli blu del Metro (niente graffiti: Cultura Metro)
  cartelli: [
    { x: px(80 + 3), y: px(37) - 38, righe: ['RIO', 'MEDELLIN'], tinta: 'via', terra: px(37) },   // il cartello verde sulla sponda, giù al fiume
    { x: px(440 + 34) + 4, y: px(23 + 7), righe: ['CENTRO DE LA MODA'], tinta: 'moda' },
  ],
  // fuori: le istruzioni sono graffiti, sotto il punto dove servono
  graffiti: [
    { x: px(160 + 20) + 3, y: px(33), testo: 'SALTA', colori: ['#ffd23f', '#ff7a2a', '#2b1d3a'], scala: 2 },
    { x: px(260 + 2), y: px(42) + 3, testo: 'SALTO EN EL AIRE', colori: ['#43e8d8', '#2f7bff', '#ffd23f'], scala: 2 },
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
    { tipo: 'perico', x: 173, y: 23, raggio: 30 },
    // rampa: gallinazos sopra il vuoto, un perico in cima al pozzo
    { tipo: 'gallinazo', x: 225, y: 3, r: 40 }, { tipo: 'perico', x: 224, y: 10, raggio: 22 }, { tipo: 'gallinazo', x: 248, y: 15, r: 44 },
    // mercato: uno stormo di palomas sopra i teloni, un gallinazo
    { tipo: 'paloma', x: 290, y: 31 }, { tipo: 'paloma', x: 296, y: 29 }, { tipo: 'paloma', x: 302, y: 32 },
    { tipo: 'paloma', x: 316, y: 30 }, { tipo: 'paloma', x: 322, y: 34 }, { tipo: 'gallinazo', x: 330, y: 27, r: 40 },
    // bodegas: uno sciame di pericos (il telefono e il flash servono qui)
    { tipo: 'perico', x: 350, y: 34 }, { tipo: 'perico', x: 356, y: 36 }, { tipo: 'perico', x: 366, y: 33 }, { tipo: 'perico', x: 372, y: 35 },
    // calle 85: gallinazos sulla strada e pericos tra le case
    { tipo: 'gallinazo', x: 398, y: 30, r: 46 }, { tipo: 'gallinazo', x: 426, y: 25, r: 40 },
    { tipo: 'perico', x: 405, y: 36 }, { tipo: 'perico', x: 430, y: 33, raggio: 40 }, { tipo: 'perico', x: 436, y: 37 },
    // centro de la moda: le palomas della piazza
    { tipo: 'paloma', x: 450, y: 34 }, { tipo: 'paloma', x: 458, y: 32 }, { tipo: 'paloma', x: 466, y: 35 }, { tipo: 'paloma', x: 472, y: 33 },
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
