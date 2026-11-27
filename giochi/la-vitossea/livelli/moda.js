/* ════════════════════════════════════════════════════════════════
   LIVELLO 2 · La Vía de la Moda (Itagüí): dal Centro de la Moda al Parque de las Chimeneas (il piano: livelli/moda.md).
   Mattina, niente uccelli. Si sblocca il dash-ombra (il sarto, nel laboratorio). Il tempo cambia stanza per stanza.
   Legenda come livelli/ayura.js, più (motore/mondo.js):
     n banner (morbido)   x grata (l'ombra ci passa)   w W tapis roulant (a sinistra, a destra)   l tavolo da taglio
     S marciapiede / pavimento   A asfalto   B mattone a vista   C cemento del sotterraneo
   Il mondo: la fascia della strada nelle righe 23-45 (la strada alla riga 41, come nel livello 1); sotto, la quebrada e
   il parque sotto il viadotto (righe 40-62); sopra la palestra, i tetti (righe 0-22).
════════════════════════════════════════════════════════════════ */
import { stanza } from '../motore/stanze.js';
import { T } from '../motore/mondo.js';
import { dipingiModa, fintiModa, filiModa } from '../arte/stanze-moda.js';

const px = (tile) => tile * T;

const STANZE = [
  /* 1 · La 52 de las comidas: fuori dal Centro de la Moda, la zona delle comidas rápidas. Due plazoletas piene di
     carritos (salchipapas, hamburguesas, perros), tavolini di plastica, alberi; in mezzo l'avenida dove le macchine
     corrono forte (sotto, a livello della strada: chi ci cade lo prendono). Si passa di sopra: la chioma del mango,
     i pendones tesi sopra l'avenida (col tuffo si rimbalza), lo spartitraffico col parquecito. Dietro, il D1.
     Il kiosco delle hamburguesas: dietro il banco (si entra da destra, il muro è finto) la GoGoldBar. */
  stanza('comidas', 0, 23, 60, 23, (r, p) => {
    r(0, 19, 59, 22, 'A');                       // l'avenida
    r(0, 15, 13, 22, 'S');                       // la plazoleta davanti al Centro de la Moda (si arriva dal portico)
    p(3, 14, 'V');
    r(9, 10, 14, 10, 'k');                       // il mango sul bordo della plazoleta
    r(19, 11, 23, 11, 'n');                      // il primo pendón sopra l'avenida
    r(26, 16, 33, 22, 'S');                      // lo spartitraffico: il parquecito con la panchina
    r(28, 10, 31, 10, 'k');                      // il suo guayacán
    r(36, 12, 39, 12, 'n'); r(40, 9, 43, 9, 'n');     // due pendones, uno più alto
    r(46, 15, 59, 22, 'S');                      // la plazoleta delle hamburguesas
    r(48, 12, 50, 12, 't');                      // il tendone del carrito
    r(51, 10, 56, 14, 'S'); r(55, 11, 56, 14, '%'); p(55, 14, 'G');   // il kiosco: dietro il banco, da destra
  }),

  /* 2 · Carrera 52D: la strada. Il primo semaforo: col verde passano i veicoli (si sta sul marciapiede rialzato,
     sul cassone del camion, sulle saracinesche mezze su); col rosso si attraversa. */
  stanza('carrera52', 60, 23, 70, 23, (r) => {
    r(0, 19, 69, 22, 'A');                       // l'asfalto
    r(0, 17, 9, 18, 'S');                        // il marciapiede davanti all'uscita del centro
    r(24, 15, 31, 18, 'S');                      // l'isola spartitraffico, con la palma
    r(44, 15, 51, 18, 'S');                      // la banchina di carico di un negozio
    r(60, 17, 69, 18, 'S');                      // il marciapiede in fondo, dove scende la rampa del parcheggio
  }),

  /* 3 · La quebrada: in fondo alla Carrera 52D si scende nel parque della quebrada (il ponte pedonale passa sopra,
     a livello della strada). Le scale col pianerottolo, le chiome degli alberi (si rimbalza), il carrito delle
     salchipapas giù sul sentiero, l'acqua che scorre. A destra, sotto il ponte, si va avanti. */
  stanza('quebrada', 130, 23, 40, 40, (r) => {
    r(0, 17, 8, 18, 'S');                        // il marciapiede (dalla strada), con la ringhiera del parque
    r(0, 19, 3, 39, 'S');                        // il muro di contenimento della sponda
    r(14, 19, 39, 19, 'S');                      // il ponte pedonale sopra la quebrada
    r(39, 20, 39, 28, 'S');                      // la spalla del ponte (sotto, a destra, si passa)
    r(10, 22, 15, 22, 'r');                      // il primo pianerottolo, sotto la discesa
    r(19, 26, 24, 26, 'k'); r(27, 30, 32, 30, 'k');   // le chiome
    r(33, 32, 37, 32, 'r');                      // un pianerottolo per risalire
    r(5, 31, 9, 31, 't');                        // il tendone del carrito delle salchipapas
    r(0, 35, 39, 39, 'S');                       // il sentiero lungo la quebrada
  }),

  /* 4 · Bajo el puente: sotto il viadotto, il parquecito lungo la quebrada. Il sarto degli arreglos de ropa ha il suo
     banchetto sotto il ponte: stringe a Vito una giacca di jeans nera, il dash-ombra. Subito le rejas del parque da
     passare d'ombra, i tavoli, i ferri dei lavori del ponte; dietro un pilone i musicanti della salsa; il carrito
     delle hamburguesas; in fondo la scaletta che risale alla strada (di sopra, la reja: solo d'ombra). */
  stanza('arreglos', 170, 30, 60, 33, (r, p) => {
    r(0, 10, 53, 11, 'S'); r(58, 10, 59, 11, 'S');    // la strada sul viadotto; tra 54 e 57 la scaletta
    r(59, 0, 59, 9, 'x');                        // la reja in fondo (di là, Calle 86)
    r(0, 28, 59, 32, 'S');                       // il sentiero del parque
    r(0, 12, 0, 21, 'C');                        // la spalla del viadotto (sotto si arriva dalla quebrada)
    r(10, 25, 14, 25, 'l'); r(20, 25, 24, 25, 'l');   // il banco del sarto, un tavolo del parque
    r(17, 27, 18, 27, '^');                      // i ferri dei lavori
    r(27, 12, 27, 27, 'x');                      // la reja del parque (si passa solo d'ombra)
    r(31, 24, 35, 24, 'l'); r(36, 27, 38, 27, '^'); r(39, 22, 43, 22, 'l');
    r(46, 12, 46, 24, 'C'); r(46, 25, 46, 27, 'x');   // il pilone, con la reja in basso (alta tre: Vito ci passa d'ombra)
    r(47, 18, 52, 18, 'C');                      // la mensola del pilone: i musicanti
    p(49, 17, 'c');
    r(53, 12, 53, 12, 'C'); r(53, 18, 53, 24, 'C'); r(58, 12, 58, 27, 'C');   // la torretta della scaletta (tra 54 e 57); dalla scaletta una porta sulla mensola
  }),

  /* 5 · Calle 86, las vitrinas: le saracinesche che salgono e scendono (sotto, o d'ombra quando sono chiuse),
     le vetrine coi manichini, il cielo che si copre. Sul tetto del chiosco (dietro l'insegna) le empanadas. */
  stanza('vitrinas', 230, 23, 70, 23, (r, p) => {
    r(0, 18, 69, 22, 'S');                       // il marciapiede
    r(0, 0, 0, 6, 'B');                          // lo spigolo del palazzo (sotto si arriva dal laboratorio)
    r(10, 9, 22, 11, 'B');                       // il primo portico (una saracinesca lo chiude a tempo)
    p(6, 17, 'M');
    r(28, 9, 38, 11, 'B');                       // il secondo portico
    r(44, 13, 50, 13, 't'); r(54, 10, 59, 17, 'B');   // il telone e il chiosco
    r(56, 6, 60, 6, 'n');                        // l'insegna-banner sopra il chiosco
    p(25, 17, 'M');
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
  uscite: [{ x: px(1) + 6, y: px(23 + 15), livello: 'ayura', porta: 'portico' }],   // le porte di vetro del Centro de la Moda (dipinte)
  arrivi: {},
  musica: 'reggaeton',
  quiete: [],
  musicanti: ['salsa', 'tango', 'carrilera'],
  // il tempo stanza per stanza
  meteoStanze: { comidas: 'sereno', carrera52: 'sereno', quebrada: 'sereno', arreglos: 'sereno', vitrinas: 'nuvoloso', gimnasio: 'nuvoloso',
                 techos: 'pioggia', glorieta: 'pioggia', callejon: 'nuvoloso', chimeneas: 'sereno' },
  arcobaleno: 'chimeneas',
  // i semafori: col verde i veicoli attraversano tutta la strada (y = l'asfalto)
  incroci: [
    // l'avenida delle comidas: niente semaforo, le macchine corrono sempre (due corsie)
    { x0: px(0), x1: px(60), y: px(23 + 19) + 2, verso: 1, senzaSemaforo: true, ciclo: { verde: 1, giallo: 0, rosso: 0 }, ogni: 0.9, veloce: 1.45 },
    { x0: px(0), x1: px(60), y: px(23 + 19) - 2, verso: -1, senzaSemaforo: true, ciclo: { verde: 1, giallo: 0, rosso: 0 }, ogni: 1.2, veloce: 1.3, fase: 0.5 },
    { x0: px(60), x1: px(130), y: px(23 + 19), verso: 1, ciclo: { verde: 3.5, giallo: 1, rosso: 5 }, semaforo: { x: px(60 + 9) + 6, y: px(23 + 17) } },
    { x0: px(380), x1: px(470), y: px(23 + 19), verso: 1, ciclo: { verde: 4.5, giallo: 1, rosso: 4 }, ogni: 0.9, semaforo: { x: px(380 + 5) + 6, y: px(23 + 17) } },
  ],
  serrande: [
    { x: 16, w: 2, y0: 23 + 12, y1: 23 + 17, aperta: 2.5, chiusa: 2.2 },
    { x: 34, w: 2, y0: 23 + 12, y1: 23 + 17, aperta: 2, chiusa: 2.6, fase: 1.4 },
  ].map((s) => ({ ...s, x: s.x + 230 })),
  sacchi: [
    { x: px(300 + 18) + 4, y: px(23 + 3), lungo: 34, periodo: 2.4 }, { x: px(300 + 34) + 4, y: px(23 + 3), lungo: 34, periodo: 2.4, fase: Math.PI },
  ],
  // le panchine: la pensilina dell'incrocio
  panchine: [{ x: px(380 + 18) + 4, y: px(23 + 17), dir: 1, nome: 'PARADERO SANTA MARIA' }],
  // la gente: il sarto degli arreglos (il dash), Pauli (la palestra), il signore con la radio, la venditrice di empanadas
  personaggi: [
    { tipo: 'sastre', x: px(170 + 6) + 4, y: px(30 + 28) },
    { tipo: 'pauli', x: px(300 + 22) + 4, y: px(23 + 11) },        // sotto il lucernario
    { tipo: 'radio', x: px(470 + 8) + 4, y: px(23 + 18) },
    { tipo: 'empanadas', x: px(230 + 57) + 4, y: px(23 + 10) },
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
