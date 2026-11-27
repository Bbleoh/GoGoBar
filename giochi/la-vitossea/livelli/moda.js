/* ════════════════════════════════════════════════════════════════
   LIVELLO 2 · La Vía de la Moda (Itagüí): dal Centro de la Moda al Parque de las Chimeneas (il piano: livelli/moda.md).
   Mattina, niente uccelli. Si sblocca il dash-ombra (il sarto, nel laboratorio). Il tempo cambia stanza per stanza.
   Legenda come livelli/ayura.js, più (motore/mondo.js):
     n banner (morbido)   x grata (l'ombra ci passa)   w W tapis roulant (a sinistra, a destra)   l tavolo
     S marciapiede / pavimento   A asfalto   B mattone a vista   C cemento del sotterraneo
   Il mondo: la fascia della strada nelle righe 23-45 (la strada alla riga 41, come nel livello 1); sotto, la quebrada e
   il parque sotto il viadotto (righe 40-62); sopra la palestra, i tetti (righe 0-22).
════════════════════════════════════════════════════════════════ */
import { stanza } from '../motore/stanze.js';
import { T } from '../motore/mondo.js';
import { dipingiModa, fintiModa, filiModa } from '../arte/stanze-moda.js';

const px = (tile) => tile * T;

const STANZE = [
  /* 1 · La 52: dal Centro de la Moda al Wellness center sopra il traffico. Si sale sul tetto della buseta al paradero
     e si va: giù sotto il pasacalle e la testa del semaforo, su sopra la señal torcida; al secondo paradero il sarto
     (il dash-ombra) e la salsa; al rosso tutto si ferma; il puente peatonal da cui si sale (la GoGoldBar); la buseta
     finisce la corsa alla estación del Metroplús (FIN DE RUTA): si cambia; sotto il viadotto del Metro, la valla da
     passare d'ombra, il gálibo; il Metroplús arriva al capolinea davanti alla palestra: giù. L'asfalto non perdona. */
  stanza('la52', 0, 23, 300, 23, (r, p) => {
    r(0, 19, 299, 22, 'A');                      // l'asfalto: cadere qui è finire sotto le macchine
    r(0, 17, 22, 22, 'S');                       // il marciapiede del Centro de la Moda, col primo paradero
    p(4, 16, 'V');
    r(62, 17, 76, 22, 'S');                      // il paradero de la 30: il banchetto del sarto, la salsa
    p(73, 16, 'c');
    r(112, 12, 124, 12, '=');                    // il puente peatonal (dal tetto di un camion o di una buseta, col salto)
    r(136, 17, 146, 22, 'S');                    // la estación del Metroplús: lì si cambia (la buseta gira subito dopo)
    p(118, 11, 'g');
    r(262, 17, 299, 22, 'S');                    // il marciapiede del Wellness center
  }),

  /* 6 · Wellness center: la palestra di Pauli, al primo piano (si sale dalla scala a destra). Nera e verde slime.
     Tapis roulant, sacchi da boxe, il rack dei bilancieri; il circuito di Pauli; il lucernario da cui lei lancia
     Vito sui tetti. */
  stanza('gimnasio', 300, 23, 50, 23, (r) => {
    r(0, 18, 49, 22, 'S');                       // la strada davanti (si arriva da sinistra)
    r(0, 0, 49, 2, 'C');                         // il tetto della palestra, col lucernario
    r(20, 0, 24, 2, '.');
    r(6, 11, 49, 12, 'C');                       // il pavimento della palestra (primo piano)
    r(1, 15, 4, 17, 'S'); r(3, 13, 5, 14, 'S');  // la scala da fuori (i gradini)
    r(10, 10, 16, 10, 'w'); r(34, 10, 40, 10, 'W');   // i tapis roulant
    r(27, 8, 31, 8, '=');                        // il rack dei bilancieri (la sbarra)
    r(49, 3, 49, 17, 'B');                       // il muro di fondo, fino in strada: avanti si va solo dai tetti
  }),

  /* 7 · Los techos: sopra la palestra e i portici. I pilastri-ciminiera (si sale tra i muri), i serbatoi, i panni;
     arriva l'aguacero. In fondo la torre a traliccio; dall'altra parte si scende all'incrocio. Su una terrazza
     coperta i musicanti del tango. */
  stanza('techos', 300, 0, 100, 23, (r, p) => {
    r(0, 19, 19, 22, 'B'); r(25, 19, 49, 22, 'B');    // i tetti (in mezzo il lucernario della palestra)
    r(18, 10, 26, 10, '=');                      // la pergola sopra il lucernario: ci si atterra dal lancio di Pauli
    r(8, 12, 9, 18, 'B'); r(14, 12, 15, 18, 'B');     // due pilastri-ciminiera (si sale tra i muri)
    r(30, 15, 33, 18, 'S'); r(31, 13, 32, 14, 'S');   // un serbatoio
    r(38, 10, 46, 10, '='); r(46, 11, 46, 18, 'B');   // la terrazza coperta (il tetto della pergola)
    p(42, 18, 'c');
    r(50, 16, 63, 22, 'B');                      // il tetto dopo, più basso
    r(64, 4, 66, 22, 'S');                       // la torre a traliccio
    r(57, 12, 60, 12, '='); r(60, 8, 63, 8, '=');     // i ballatoi della torre
    r(67, 4, 74, 4, '=');                        // la passerella in cima
    r(67, 14, 79, 22, 'B');                      // il tetto sotto la passerella
    r(82, 14, 99, 22, 'B');                      // il tetto più basso; in mezzo (80-81) si scende all'incrocio
  }),

  /* 8 · La glorieta de Santa María: il grande incrocio sotto la pioggia. Più veicoli, più veloci; rifugi rialzati
     (la pensilina dell'autobus, il chiosco, lo spartitraffico). Sulla panchina della pensilina ci si siede. */
  stanza('glorieta', 380, 23, 90, 23, (r) => {
    r(0, 19, 89, 22, 'A');
    r(0, 17, 5, 18, 'S');
    r(14, 13, 22, 13, '=');                      // il tetto della pensilina (i pali sono dipinti)
    r(15, 17, 21, 18, 'S');                      // la banchina della fermata
    r(36, 15, 42, 18, 'S');                      // lo spartitraffico con la palma
    r(52, 16, 53, 18, 'S'); r(54, 12, 58, 18, 'S');   // il gradino e il chiosco
    r(70, 15, 76, 18, 'S');
    r(84, 17, 89, 18, 'S');
  }),

  /* 9 · El callejón: il vicolo, dopo l'incrocio. Calma: le grondaie, i panni, un signore con la radio che ascolta
     la partita. Dietro un muro finto il cortile con la GoGoldBar; in un garage i musicanti della carrilera. */
  stanza('callejon', 470, 23, 60, 23, (r, p) => {
    r(0, 18, 59, 22, 'S');
    r(12, 12, 18, 12, '='); r(24, 9, 30, 9, '=');     // i balconcini coi panni
    r(34, 3, 45, 12, 'B');                       // il palazzo sopra il vicolo (sotto si passa)
    r(34, 6, 43, 11, '%'); p(41, 11, 'G');            // dentro, dietro un muro finto, il cortile
    r(48, 12, 55, 12, 'C'); r(48, 13, 48, 14, 'C'); r(55, 13, 55, 14, 'C');   // il garage
    p(51, 17, 'c');
  }),

  /* 10 · Parque de las Chimeneas: smette di piovere, il sole e l'arcobaleno; la pensilina d'acciaio forato sulle
     colonne nere; le ciminiere di mattoni. L'arrivo; in cima alla pensilina la GoGoldBar. */
  stanza('chimeneas', 530, 23, 50, 23, (r, p) => {
    r(0, 18, 49, 22, 'S');
    r(6, 14, 9, 17, 'S');                        // l'aiuola
    r(10, 9, 30, 9, '=');                        // la pensilina d'acciaio forato (le colonne sono dipinte)
    r(18, 5, 20, 5, '='); p(19, 4, 'g');
    p(47, 17, 'F');
  }),
];

/* i fondali dipinti: i pieni S/A/B/C, e dietro i palazzi, le palme, la torre (arte/moda.js) */
const fondali = STANZE.map((s) => ({ stanza: s.nome, disegna: (ctx, r, m) => dipingiModa(ctx, r, m, s.nome),
  dietro: (ctx, r, m) => fintiModa(ctx, r, m, s.nome), sopra: (ctx, r, m) => filiModa(ctx, r, m, s.nome) }));

export const LIVELLO = {
  id: 'moda', nome: 'La Vía de la Moda', arrivo: 'Parque de las Chimeneas', riepilogo: true,
  stanze: STANZE,
  quotaMuri: px(1),
  vita: 4,                                       // dopo la mazamorra del livello 1
  poteri: { dash: false },                       // il dash-ombra lo dà il sarto, nel laboratorio
  giacca: true,                                  // col dash Vito porta la giacca nera
  terra: px(46),
  spine: 'ferri',                                // le "spine": i ferri dei lavori del viadotto
  fondali,
  fintiDipinti: true,                            // i muri finti li dipinge il fondale (non sono mattoni di muri.js)
  // si torna al livello 1 dalla porta del portico; dal livello 1 si arriva qui
  uscite: [{ x: px(1) + 6, y: px(23 + 17), livello: 'ayura', porta: 'portico' }],   // le porte di vetro del Centro de la Moda (dipinte)
  arrivi: {},
  musica: 'reggaeton',
  quiete: [],
  musicanti: ['salsa', 'tango', 'carrilera'],
  // il tempo stanza per stanza
  meteoStanze: { la52: 'sereno', gimnasio: 'nuvoloso',
                 techos: 'pioggia', glorieta: 'pioggia', callejon: 'nuvoloso', chimeneas: 'sereno' },
  arcobaleno: 'chimeneas',
  // la corsa sui tetti della 52 (entita/corsa.js): le linee, il semaforo, gli ostacoli sopra la strada.
  // Altezze sopra l'asfalto: tetto buseta 25, Metroplús 26, taxi 17; Vito in piedi 17, accovacciato 10.
  // I veicoli non spariscono sotto i piedi: la buseta finisce la corsa accanto alla estación del Metroplús e resta lì
  corsa: {
    x0: px(0), x1: px(300), y: px(23 + 19),
    linee: [
      // la buseta: i due paraderos, poi il capolinea accanto alla estación del Metroplús (FIN DE RUTA: lì si cambia)
      { specie: 'buseta', vel: 100, ogni: 10, fase: 1.5, corsia: 0, fermate: [{ x: px(14), sosta: 3.5 }, { x: px(69), sosta: 3.5 }], fine: px(131) },
      // il Metroplús: alla estación aspetta 6 s su 8; il suo capolinea è davanti al Wellness center
      { specie: 'metroplus', vel: 110, ogni: 8, fase: 4, corsia: -3, fermate: [{ x: px(141), sosta: 6 }], fine: px(256) },
      { specie: 'taxi', colori: ['#f0c020'], vel: 165, ogni: 4.5, fase: 3, corsia: 3 },
      { specie: 'moto', vel: 190, ogni: 6.5, fase: 5, corsia: 3 },
    ],
    semafori: [{ x: px(96), ciclo: { verde: 6, giallo: 1.5, rosso: 4.5 }, fase: 2, testa: { x: px(99), basso: 41 } }],
    ostacoli: [
      // sulla buseta (tetto a 25): giù 35, in piedi 42
      { tipo: 'pasacalle', x0: px(34), x1: px(45), basso: 37, alto: 47, testo: 'FERIA DE LAS FLORES', colori: ['#e8473c', '#ffffff'] },
      { tipo: 'senal', x0: px(54), x1: px(56), basso: 29, alto: 32 },
      // sul Metroplús (tetto a 26): giù 36, in piedi 43
      { tipo: 'viadotto', x0: px(156), x1: px(176), basso: 38, alto: 60, passo: 40 },
      { tipo: 'senal', x0: px(188), x1: px(190), basso: 30, alto: 33 },
      { tipo: 'valla', x0: px(205), x1: px(207), basso: 30, alto: 96 },                // solo d'ombra (il dash)
      { tipo: 'pasacalle', x0: px(221), x1: px(232), basso: 38, alto: 48, testo: 'VIVA EL VERDE', colori: ['#2a9a5a', '#ffffff'] },
      { tipo: 'galibo', x0: px(243), x1: px(248), basso: 38, alto: 43 },
    ],
  },
  sacchi: [
    { x: px(300 + 18) + 4, y: px(23 + 3), lungo: 34, periodo: 2.4 }, { x: px(300 + 34) + 4, y: px(23 + 3), lungo: 34, periodo: 2.4, fase: Math.PI },
  ],
  incroci: [
    { x0: px(380), x1: px(470), y: px(23 + 19), verso: 1, ciclo: { verde: 4.5, giallo: 1, rosso: 4 }, ogni: 0.9, semaforo: { x: px(380 + 5) + 6, y: px(23 + 17) } },
  ],
  // le panchine: la pensilina dell'incrocio
  panchine: [{ x: px(380 + 18) + 4, y: px(23 + 17), dir: 1, nome: 'PARADERO SANTA MARIA' }],
  // la gente: il sarto degli arreglos (il dash), Pauli (la palestra), il signore con la radio, la venditrice di empanadas
  personaggi: [
    { tipo: 'sastre', x: px(65) + 4, y: px(23 + 17) },              // al paradero de la 30, col suo banchetto
    { tipo: 'pauli', x: px(300 + 22) + 4, y: px(23 + 11) },        // sotto il lucernario
    { tipo: 'radio', x: px(470 + 8) + 4, y: px(23 + 18) },
    { tipo: 'empanadas', x: px(280) + 4, y: px(23 + 17) },          // sul marciapiede della palestra, dopo la corsa
  ],
  // Pauli lancia dal lucernario (spinta: ~180 px, fino alla pergola sui tetti); il circuito: tapis contro, il rack,
  // il fondo, l'altro tapis contro, e di nuovo al tappetino (tra i sacchi)
  pauli: { lucernario: px(300 + 22) + 4, spinta: 575, circuito: { inizio: { x: px(300 + 8) + 4, y: px(23 + 11) }, tempo: 16,
           tappe: [{ x: px(300 + 13) + 4, y: px(23 + 10) }, { x: px(300 + 29) + 4, y: px(23 + 8) }, { x: px(300 + 46) + 4, y: px(23 + 11) },
                   { x: px(300 + 37) + 4, y: px(23 + 10) }, { x: px(300 + 8) + 4, y: px(23 + 11) }] } },
  cartelli: [
    { x: px(300 + 26), y: px(23 + 3) + 1, righe: ['WELLNESS CENTER'], tinta: 'palestra' },
  ],
  primoPiano: [],
};
