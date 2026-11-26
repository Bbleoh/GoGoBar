/* ════════════════════════════════════════════════════════════════
   LIVELLO 1 · Ayurá → Centro de la Moda (il piano è in livelli/ayura.md)
   Nove stanze come in Celeste. Tile da 8 px; Vito salta ~6 tile in alto e ~5 in lungo, i pozzi per
   saltare tra i muri sono larghi 4, un telone col tuffo rimanda su di ~4 tile (~6 tenendo il salto).
   Il mondo ha due fasce: in alto (righe 0-22) la passerella e la rampa dello svincolo, in basso
   (righe 23-45) la stazione e le strade. Il pavimento delle stanze basse è la riga 18 della stanza.

   Legenda:  #  pieno   t  telone (ci si rimbalza col tuffo)   k  chioma di guayacán (anche)   r  balcone con la reja
             h  tetto della taquilla   %  muro finto   ^  spine
             V  partenza   c  canna (punto di ripresa)   G  GoGoldBar dentro un muro finto   F  arrivo
             L  loquito    a  arepa   f  telefono   b  buñuelo   z  mazamorra
════════════════════════════════════════════════════════════════ */
import { stanza } from '../motore/stanze.js';
import { T } from '../motore/mondo.js';

const STANZE = [
  /* 1 · Andén: la banchina di Ayurá. Si impara a correre e a saltare (cartelli blu del Metro). */
  stanza('anden', 0, 23, 40, 23, (r, p) => {
    r(0, 18, 39, 22, '#');                       // banchina
    p(4, 17, 'V');
    r(12, 17, 14, 17, '#');                      // panchina
    r(22, 15, 23, 17, '#');                      // valigie
    r(29, 16, 30, 17, '#'); r(31, 14, 33, 17, '#');   // scatoloni: un gradino e poi su
  }),

  /* 2 · Mezzanino: dal livello dei binari al ponte, con i tornelli da saltare. */
  stanza('mezzanino', 40, 0, 40, 46, (r) => {
    r(0, 41, 39, 45, '#');                       // pavimento in basso, quello della banchina
    r(0, 0, 0, 35, '#');                         // muro dell'edificio sopra l'ingresso
    r(39, 20, 39, 45, '#');                      // muro sotto l'uscita in alto
    r(8, 38, 12, 40, '#'); r(13, 35, 17, 40, '#');    // scalini
    r(18, 32, 38, 40, '#');                      // il mezzanino (biglietteria)
    r(22, 30, 22, 31, '#'); r(26, 30, 26, 31, '#');   // tornelli
    // verso il ponte, a zig-zag nella parte aperta della sala: il tetto della taquilla, due guayacanes
    // nelle aiuole della stazione, il balconcino con la reja appeso al pianerottolo
    r(31, 29, 36, 29, 'h'); r(24, 26, 29, 26, 'k'); r(18, 23, 23, 23, 'k'); r(24, 20, 29, 20, 'r');
    r(30, 18, 39, 19, '#');                      // il pianerottolo del ponte: si esce a destra
  }),

  /* 3 · Pasarela: la passerella sopra l'Autopista Sur, coi giunti aperti per i lavori. Canna 1 alla fine.
     Sotto passa il traffico: chi cade nei giunti finisce sull'asfalto e lo prende un veicolo. */
  stanza('pasarela', 80, 0, 80, 23, (r, p) => {
    r(0, 18, 79, 19, '#');                       // l'impalcato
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

  /* 5 · Rampa: lo svincolo sopra la quebrada. Salti e muri insieme: dal tratto basso si risale in un pozzo
     tra il pilone che pende dalla carreggiata di sopra e il muro della rampa alta; poi giù a salti fino alla sponda. */
  stanza('rampa', 200, 0, 60, 46, (r) => {
    r(0, 18, 12, 19, '#');                       // tratto 1 (dall'intercambio)
    r(17, 22, 25, 23, '#');                      // tratto 2, più in basso
    r(8, 6, 21, 7, '#'); r(20, 8, 21, 18, '#');  // la carreggiata di sopra e il suo pilone che pende: muro sinistro del pozzo
    r(26, 6, 27, 23, '#');                       // muro destro del pozzo: chiude il tratto 2
    r(26, 6, 37, 7, '#');                        // tratto 3, in alto: ci si arriva salendo nel pozzo
    r(41, 12, 47, 13, '#'); r(51, 20, 55, 21, '#');   // tratti 4 e 5, in discesa
    r(54, 41, 59, 45, '#');                      // la sponda: si esce a destra
  }),

  /* 6 · Mayorista: il mercato all'ingrosso. Si impara il tuffo sui teloni; le arepas dal carretto.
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

  /* 7 · Bodegas: capannoni. Il primo loquito (saltarlo o distrarlo con un'arepa); il telefono e il flash. */
  stanza('bodegas', 340, 23, 40, 23, (r, p) => {
    r(0, 18, 39, 22, '#');
    r(4, 17, 4, 17, '#'); r(22, 16, 23, 17, '#');     // muretti: il loquito ci si gira
    p(14, 17, 'L');
    r(28, 14, 30, 17, '#'); p(29, 13, 'f');           // casse col telefono sopra
    p(34, 17, 'L');
  }),

  /* 8 · Calle 85: le strade di Itagüí, tutto insieme. Canna 3 all'inizio.
     GoGoldBar 3: sul tetto della prima casa, nel comignolo finto. */
  stanza('calle85', 380, 23, 60, 23, (r, p) => {
    r(0, 18, 59, 22, '#');
    p(3, 17, 'c');
    r(8, 14, 10, 14, 't'); r(12, 11, 19, 17, '#');    // telone e il camion parcheggiato
    p(27, 17, 'L'); r(34, 16, 34, 17, '#');
    r(38, 5, 41, 14, '#'); r(46, 8, 51, 17, '#');     // due case (la prima sporge sul portico: ci si passa sotto); in mezzo si sale tra i muri
    r(38, 1, 39, 1, '#'); r(38, 2, 39, 4, '%'); p(38, 4, 'G');   // il comignolo finto
    p(55, 17, 'L');
  }),

  /* 9 · Centro de la Moda: mattoni, pilastri-ciminiera, la torre a traliccio. L'arrivo sotto il portico. */
  stanza('moda', 440, 23, 40, 23, (r, p) => {
    r(0, 18, 39, 22, '#');
    r(26, 16, 39, 17, '#');                      // i gradini del portico
    p(34, 15, 'F');
  }),
];

/* x, y in px nel mondo */
const px = (tile) => tile * T;

export const LIVELLO = {
  id: 'ayura', nome: 'Ayurá', arrivo: 'Centro de la Moda',
  stanze: STANZE,
  quotaMuri: px(2),                            // ci si aggrappa quasi fino in cima (i bordi del mondo da soli non si scalano)
  poteri: { dash: false },                      // il dash si sblocca nel livello 2
  // le strade col traffico: y = l'asfalto della corsia vicina (px); cadendoci, un veicolo investe Vito
  strade: [{ stanza: 'pasarela', y: px(23) }],     // in fondo alla stanza: dove prima finiva il livello
  // dentro la stazione: i cartelli blu del Metro (niente graffiti: Cultura Metro)
  cartelli: [
    { x: px(5), y: px(23 + 10), righe: ['[←][→] CAMINAR'] },
    { x: px(13), y: px(23 + 10), righe: ['[ESPACIO] SALTAR'] },
    { x: px(40 + 30), y: px(12), righe: ['SALIDA →'] },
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
  // le piante davanti, vicinissime alla camera
  primoPiano: [
    { pianta: 'heliconia', x: px(36), y: px(46) + 14, ancora: 'basso', scala: 0.6 },
    { pianta: 'banano', x: px(175), y: px(20), ancora: 'alto', scala: 0.6, gradi: 176 },
    { pianta: 'banano2', x: px(290), y: px(46) + 16, ancora: 'basso', scala: 0.5 },
    { pianta: 'buganvilla', x: px(300), y: px(24), ancora: 'alto', scala: 0.8 },
    { pianta: 'palma', x: px(420), y: px(24), ancora: 'alto', scala: 0.7, gradi: 180, specchia: true },
    { pianta: 'heliconia', x: px(470), y: px(46) + 14, ancora: 'basso', scala: 0.55 },
  ],
};
