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
import { dipingiModa, fintiModa, filiModa, primoPianoGlorieta } from '../arte/stanze-moda.js';
import { fulmineTorre } from '../entita/fulmine.js';

const px = (tile) => tile * T;

const STANZE = [
  /* 1 · La 52: dal Centro de la Moda al Wellness center sopra il traffico. Si prendono le arepas all'asador, si sale sul
     tetto della buseta al paradero e si va: giù sotto la silleta e la testa del semaforo, su sopra la sombrilla; al secondo
     paradero il sarto (gli si lanciano due arepas: il dash-ombra) e la salsa; al rosso tutto si ferma; il puente peatonal da cui si sale; la buseta
     finisce la corsa alla estación del Metroplús (FIN DE RUTA): si cambia; sotto il viadotto del Metro, la valla da
     passare d'ombra, il gálibo; il Metroplús arriva al capolinea davanti alla palestra: giù. L'asfalto non perdona. */
  stanza('la52', 0, 23, 320, 23, (r, p) => {
    r(0, 19, 319, 22, 'A');                      // l'asfalto (si cammina; ma un veicolo che ti prende è la fine)
    r(0, 18, 22, 22, 'S');                       // il marciapiede del Centro de la Moda, col primo paradero (alto una tile: i taxi passano dietro)
    p(4, 17, 'V');
    p(21, 17, 'a');                              // le arepas dell'asador (per il sarto: ne vuole due)
    r(82, 18, 96, 22, 'S');                      // il paradero de la 30: il banchetto del sarto, la salsa
    p(93, 17, 'c');
    r(105, 19, 105, 22, '.');                    // il tombino col coperchio mezzo spostato: resta una fessura (ci si cade dritti, o a piedi). Sotto, la alcantarilla
    r(132, 12, 144, 12, '=');                    // il puente peatonal (dal tetto di un camion o di una buseta, col salto)
    // (la GoGoldBar sul ponte era troppo in vista: utente, 2026-12-03. Ora la regala l'abuela del livello 1)
    r(156, 18, 166, 22, 'S');                    // la estación del Metroplús: lì si cambia (la buseta finisce la corsa accanto)
    // il pozzo della alcantarilla esce qui, nascosto: dentro la banchina un muro finto (si vede solo standoci dentro), in
    // cima una botola che sembra marciapiede (da sotto si passa, da sopra ci si sta e basta: si entra solo dalla fogna)
    r(158, 19, 161, 22, '%'); r(158, 18, 161, 18, 'q');
    r(282, 18, 319, 22, 'S');                    // il marciapiede del Wellness center
  }),

  /* 1b · La alcantarilla: sotto la 52, la fogna di mattoni coperta di muschio e d'edera. Ci si cade dalla fessura del
     tombino col coperchio mezzo spostato (dritti da un tetto, o a piedi schivando le macchine); i ferri lasciati dagli operai, i tubi, la GoGoldBar sul tubo alto; il pozzo (si sale sui
     tubi, a zig-zag) risale alla estación del Metroplús, sotto la rejilla: una scorciatoia. */
  stanza('alcantarilla', 96, 46, 70, 23, (r, p) => {
    r(0, 0, 69, 1, 'B');                         // la volta, sotto l'asfalto
    r(9, 0, 9, 1, '.');                          // il tombino (da lì si cade)
    r(62, 0, 65, 1, '.');                        // il pozzo verso la estación
    r(0, 2, 0, 22, 'B'); r(69, 2, 69, 22, 'B');
    r(0, 16, 69, 22, 'C');                       // il camminamento
    r(14, 15, 15, 15, '^'); r(40, 15, 42, 15, '^');   // i ferri lasciati dagli operai
    r(20, 12, 25, 12, '='); r(28, 8, 33, 8, '='); p(31, 7, 'g');   // i tubi; sul più alto la GoGoldBar
    r(44, 11, 48, 11, '=');
    r(61, 2, 61, 12, 'B'); r(66, 2, 66, 15, 'B');     // il pozzo (ci si entra da sotto il muro: alto 3): si risale sui tubi, da una parte e dall'altra
    r(64, 12, 65, 12, '='); r(62, 8, 63, 8, '='); r(64, 4, 65, 4, '='); r(62, 0, 63, 0, '=');
  }),

  /* 2 · Wellness center (il Wellness Funcional): al piano terra di un palazzo di mattoni, aperto sulla strada come un
     garage: la saracinesca arrotolata in alto, la tettoia di lamiera, lo striscione nero col logo, la bandiera GYM
     WELLNESS sul marciapiede. Dentro i muri blu notte col logo bianco, lo specchio, il neon verde, i tubi di luce, la
     gomma e il prato sintetico; il rack, il mini trampolino (ci si rimbalza), la gomma da trattore, il tapis, i sacchi.
     Pauli sta sotto il patio de luz: ↑ e lancia Vito sui tetti. Il circuito parte dal tappetino (↑). */
  stanza('gimnasio', 320, 23, 50, 23, (r) => {
    r(0, 18, 49, 22, 'S');                       // il marciapiede (fuori) e il pavimento della palestra (dentro)
    r(8, 0, 49, 8, 'B');                         // il palazzo di mattoni sopra: è il soffitto della palestra
    r(20, 0, 24, 8, '.');                        // il patio de luz: da lì Pauli lancia Vito sui tetti
    r(49, 9, 49, 17, 'B');                       // il muro di fondo (avanti si va solo dai tetti)
    r(12, 13, 16, 13, '=');                      // il rack dei bilancieri (la sbarra in alto)
    r(30, 16, 33, 16, 'm');                      // il mini trampolino
    r(30, 7, 33, 8, '.');                        // la nicchia nel soffitto dove pende la campana (col salto da terra non ci si arriva)
    r(37, 17, 38, 17, 'S');                      // la gomma da trattore
    r(41, 17, 46, 17, 'W');                      // il tapis roulant
  }),

  /* 7 · Los techos: sopra la palestra, e arriva l'aguacero. Si atterra sulla pergola del lucernario (il lancio di Pauli). Poi
     la columna coi ferri della seconda planta che non s'è mai fatta e la casa di mattoni della terraza: tra le due si sale da
     un muro all'altro (in fondo la sábana stesa: col tuffo ci si rimbalza). Sulla terraza, sotto il tetto di zinc sui pali di
     guadua, i musicanti del tango. Di là la obra negra coi ferri che spuntano dalla plancha: le sábanas stese da un muro
     all'altro, la columna da saltare; la torre a traliccio bianca e rossa sulla casita (ci si entra da sotto, tra i piedi, e
     si sale da una gamba all'altra); dalla piattaforma in cima il salto lungo fino alla casa rosada. Tra la casa e il
     palazzo in obra negra si scende all'incrocio. A sinistra il tanque sul tetto: di lì si torna sulla pergola. */
  stanza('techos', 320, 0, 100, 23, (r, p) => {
    r(0, 0, 1, 22, 'B');                         // la culata del palazzo accanto (chiude a sinistra)
    r(2, 19, 19, 22, 'B'); r(25, 19, 37, 22, 'B');    // il tetto della palestra; in mezzo il lucernario (da lì arriva il lancio di Pauli)
    r(13, 15, 16, 18, 'S'); r(14, 14, 15, 14, 'S');   // il tanque nero dell'acqua col coperchio: dal tetto ci si risale sulla pergola
    r(18, 10, 26, 10, '=');                      // la pergola sopra il lucernario (i pali e la buganvilla li dipinge il fondale)
    r(28, 15, 31, 18, 'B');                      // il cuarto de San Alejo sul tetto (la roba vecchia): di lì si torna sulla pergola, o si salta la columna
    // 1. il primo camino: tra la columna coi ferri e il muro della casa della terraza si sale saltando da un muro all'altro;
    //    in fondo la sábana stesa tra i due (col tuffo ci si rimbalza). Ci si arriva saltando la columna (dalla pergola o dal cuarto)
    r(33, 11, 34, 18, 'C'); r(33, 10, 34, 10, '^');
    r(35, 16, 37, 16, 'n');
    // la casa della terraza, col tetto di zinc sui pali di guadua: i musicanti del tango
    r(38, 9, 49, 22, 'B'); r(39, 3, 49, 3, 'S');
    p(44, 8, 'c');
    // 2. la obra negra: la plancha coi ferri che spuntano, e sopra le sábanas stese da un muro all'altro (dalla casa alla
    //    columna, dalla columna alla casita della torre); in mezzo la columna coi ferri da saltare
    r(50, 22, 74, 22, 'C'); r(50, 21, 74, 21, '^');
    r(50, 12, 53, 12, 'n');
    r(54, 11, 55, 21, 'C'); r(54, 10, 55, 10, '^');
    r(56, 14, 61, 14, 'n');
    // 3. la torre a traliccio sulla casita: le gambe aprono i piedi sul tetto, ci si entra da sotto e si sale dentro, da una
    //    gamba all'altra; dalla piattaforma in cima il salto lungo fino alla casa rosada (sotto, i ferri); di là il buco tra
    //    le case: si scende all'incrocio
    r(62, 16, 71, 22, 'B');
    r(64, 3, 64, 12, 'S'); r(68, 3, 68, 12, 'S');
    r(64, 2, 68, 2, '=');
    r(74, 7, 79, 22, 'B');
    r(82, 1, 99, 22, 'B'); r(82, 0, 99, 0, '^');      // il palazzo in obra negra (chiude a destra: in cima i ferri)
  }),

  /* 8 · La glorieta de Santa María: il grande incrocio sotto la pioggia, la seconda corsa sui tetti (più stretta e più
     tesa della 52). Dal buco dei techos si cade sul tetto della pensilina del paradero, e di lì si sceglie quando scendere
     (sotto, la panchina: ci si siede, ↑); la buseta, giù sotto il portale
     della glorieta, su sopra la sombrilla, e la fine della sua ruta sul separador accanto al rosso dove aspetta il camion;
     il camion (giù sotto la testa del semaforo appena riparte, la valla d'ombra) fino alla bahía dei taxi (CARGUE); il taxi,
     basso e veloce, giù sotto il pasacalle fino all'angolo del callejón. O a piedi, coi tempi del semaforo: i marciapiedi
     sono alti una tile (i veicoli passano dietro), e nessun ostacolo sta sopra un cordolo dove si sale col saltello. */
  stanza('glorieta', 400, 23, 90, 23, (r) => {
    r(0, 19, 89, 22, 'A');                       // l'asfalto bagnato
    r(0, 18, 11, 22, 'S');                       // il paradero Santa María (dal tetto si cade qui: 0-1)
    r(0, 12, 10, 12, '=');                       // il tetto della pensilina: cadendo dai techos ci si atterra (sopra i tetti
                                                 // dei veicoli: nessun camion che ti porta via alla cieca); dal marciapiede col salto pieno
    r(38, 18, 43, 22, 'S');                      // il separador in mezzo alla glorieta: la buseta finisce la ruta qui
    r(68, 18, 74, 22, 'S');                      // la bahía dei taxi (accanto il camion scarica)
    r(82, 18, 89, 22, 'S');                      // l'angolo: di lì il callejón
  }),

  /* 9 · El callejón: il vicolo, dopo l'incrocio. Calma, pioviggina: le grondaie, i panni, un signore con la radio sotto il
     toldo della tienda che ascolta la partita. La casa azzurra del zaguán: sotto, il pasaje con la reja chiusa (ci si
     passa solo d'ombra); o su dal toldo e dal balcone, sui tetti. Tra la casa azzurra e quella di mattoni il camino (da un
     muro all'altro); sotto la casa di mattoni le moto parcheggiate. Nel tetto della casa di mattoni un buco finto: giù nel
     patio de ropas nascosto, con la GoGoldBar; si esce dal muro finto di destra. Poi la zanja dei lavori coi ferri, in
     mezzo il guayacán (col tuffo ci si rimbalza), e la reja del garage: d'ombra, al volo. Dentro, i musicanti della
     carrilera. Di là il parco. */
  stanza('callejon', 490, 23, 60, 23, (r, p) => {
    r(0, 18, 59, 22, 'S');
    r(5, 13, 10, 13, 't');                       // il toldo della tienda (sotto, il signore con la radio)
    r(9, 8, 11, 8, 'r');                         // il balcone coi vasi
    // 1. la casa azzurra: i due piani di sopra (ci si sale dal balcone); sotto il zaguán, tra i due muri dipinti, con la reja
    //    chiusa (ci si passa solo d'ombra)
    r(12, 4, 19, 10, 'B'); r(15, 11, 16, 17, 'x');
    // 2. tra le due case il camino (da un muro all'altro); sui tetti la strada nascosta: nel tetto della casa di mattoni un
    //    buco finto, giù nel patio de ropas con la GoGoldBar; si esce dal muro finto di destra. Sotto, sulle colonne, le moto
    r(23, 3, 34, 12, 'B');
    r(25, 5, 33, 11, '%'); r(28, 3, 29, 4, '%'); r(34, 9, 34, 11, '%'); p(26, 11, 'G');
    // 3. la zanja dei lavori coi ferri; in mezzo il guayacán (col tuffo ci si rimbalza); di là la reja del garage della casa
    //    verde: d'ombra, al volo. Dentro, i musicanti della carrilera
    r(37, 18, 43, 18, '.'); r(37, 19, 43, 19, '^');
    r(39, 14, 41, 14, 'k');
    r(44, 2, 55, 10, 'B'); r(44, 11, 45, 17, 'x');
    p(50, 17, 'c');
  }),

  /* 10 · Parque de las Chimeneas: smette di piovere, il sole e l'arcobaleno; i venditori sotto i tendoni, le tre ciminiere
     delle vecchie ladrilleras da salire una dopo l'altra, la pensilina d'acciaio forato sui fasci di colonne nere, le letras
     de ITAGUI. L'arrivo è sotto la pensilina; sopra, la GoGoldBar: dalla cima della ciminiera alta, un salto lungo col dash.
     Chi lo manca rientra nella ciminiera dalla bocca del forno e risale dentro la canna. */
  stanza('chimeneas', 550, 23, 50, 23, (r, p) => {
    r(0, 18, 49, 22, 'S');                       // la plaza (dal vicolo si entra alla riga 18)
    r(2, 14, 5, 14, 't'); r(7, 13, 10, 13, 't');   // i tendoni delle obleas e del mango biche
    r(12, 12, 14, 17, 'B'); r(18, 8, 20, 17, 'B'); r(24, 3, 26, 17, 'B');   // le tre ciminiere
    // la alta è vuota: dalla bocca del forno, bassa (ci si entra accovacciati, da destra), si sale dentro la canna
    // (stretta: un salto a ogni parete) e si esce in cima dalla griglia di ferro. Chi manca il salto alla pensilina riprova da qui
    r(25, 4, 25, 15, '%'); r(25, 16, 26, 17, '.'); p(25, 3, '=');
    r(30, 14, 33, 14, 't'); r(35, 15, 38, 15, 't');   // il raspao, la frutería
    r(38, 7, 49, 7, 'C');                        // la pensilina d'acciaio forato (i fasci di colonne sono dipinti, dietro)
    p(43, 6, 'g');                               // dalla ciminiera alta: salto, e il dash in aria (senza non ci si arriva)
    p(47, 17, 'F');
  }),
];

/* i fondali dipinti: i pieni S/A/B/C, e dietro i palazzi, le palme, la torre (arte/moda.js) */
const fondali = STANZE.map((s) => ({ stanza: s.nome, disegna: (ctx, r, m) => dipingiModa(ctx, r, m, s.nome),
  dietro: (ctx, r, m) => fintiModa(ctx, r, m, s.nome), sopra: (ctx, r, m) => filiModa(ctx, r, m, s.nome) }));

/* la corsa della glorieta, sotto la pioggia (G(k): la x nel mondo della colonna k della stanza). Più corsie: di là l'altra
   mano della glorieta (nella foschia, verso sinistra: non ci si sale), il camion, la buseta, i taxi, le macchine, le moto che
   si infilano. Due semafori sfasati: quando si ferma la nostra mano va l'altra. Tutto torna ogni 12 s (la buseta, il camion,
   il ciclo del semaforo). Si cambia due volte: dalla buseta al camion fermo al rosso lì accanto (saltando la sombrilla ci
   si atterra già sopra, o dalla FIN DE RUTA sul separador: i tetti si sovrappongono, 7 px più su), dal camion (scarica
   accanto alla bahía) al taxi che aspetta il passeggero. Altezze sopra l'asfalto: tetto buseta 25, camion 32 (la cabina
   28), taxi 14, macchine 11. Quel che pende scende a 16 px sopra il tetto (in piedi prende Vito in faccia, accovacciati si
   passa): giù sotto la testa del semaforo (48) sul camion, sotto il pasacalle (30, con le nappe) sul taxi; la sombrilla si
   salta (l'orlo 5 px sopra il tetto della buseta), o ci si sale; la valla solo d'ombra (in fondo al cassone, se no il dash
   porta giù davanti al camion). Il portale GLORIETA SANTA MARIA non è un ostacolo: il cartello (da 49) passa sopra Vito
   in piedi sulla buseta, e sulla trave (71) si cammina da un palo all'altro: dal tetto della pensilina ci si salta sopra,
   dalla buseta che ci passa sotto pure (col salto pieno), e di lì si torna giù sui tetti o in strada. */
function glorieta() {
  const G = (k) => px(400 + k);
  return {
    x0: G(0), x1: G(90), y: px(23 + 19), pioggia: true, seme: 11, foschia: 'rgba(58,70,94,0.58)',
    primoPiano: primoPianoGlorieta,                // la pensilina, il palo della bahía, l'angolo: davanti ai veicoli
    linee: [
      // la buseta: il paradero Santa María, poi la fine della ruta sul separador (vuota, dopo un po' se ne va fuori servizio)
      { specie: 'buseta', vel: 100, ogni: 12, fase: 2, corsia: 0, fermate: [{ x: G(7) + 4, sosta: 3.5 }], fine: G(41), riparte: 3 },
      // il camion: aspetta al rosso accanto alla buseta, poi scarica accanto alla bahía dei taxi
      { specie: 'camion', vel: 110, ogni: 12, fase: 5, corsia: -2, fine: G(64), riparte: 4 },
      // i taxi: alla bahía aspettano il passeggero, all'angolo lo lasciano
      { specie: 'taxi', vel: 140, ogni: 6, fase: 1, corsia: 3, fermate: [{ x: G(71), sosta: 4 }, { x: G(86), sosta: 2.5 }] },
      // le macchine, più vicine e più veloci; le moto che si infilano tra le corsie (passano anche col giallo)
      { specie: 'carro', vel: 160, ogni: 7, fase: 4.5, corsia: 6 },
      { specie: 'moto', vel: 185, ogni: 3.5, fase: 0.5, corsia: 2, corsia2: 'moto', zigzag: [1, 6, 2.4] },
      // l'altra mano della glorieta, di là (verso sinistra, nella foschia)
      { specie: 'taxi', vel: 150, ogni: 5, fase: 0, corsia: -7, corsia2: 'lejos', verso: -1, sfondo: true },
      { specie: 'buseta', vel: 110, ogni: 9, fase: 3, corsia: -7, corsia2: 'lejos', verso: -1, sfondo: true },
      { specie: 'metroplus', vel: 120, ogni: 19, fase: 7, corsia: -7, corsia2: 'lejos', verso: -1, sfondo: true },
      { specie: 'moto', vel: 180, ogni: 4, fase: 2, corsia: -6, corsia2: 'lejosMoto', verso: -1, sfondo: true },
      { specie: 'carro', vel: 150, ogni: 6, fase: 1.5, corsia: -7, corsia2: 'lejos', verso: -1, sfondo: true },
    ],
    semafori: [
      // la nostra mano: la testa sopra la strada (giù), subito dopo il separador
      { x: G(47), ciclo: { verde: 5, giallo: 1.5, rosso: 5.5 }, fase: 10.5, verso: 1, testa: { x: G(49) + 4, basso: 48 } },
      // l'altra mano: sul palo di là, sfasato (nella foschia; la lampada in cima al braccio resta dietro la valla)
      { x: G(60), ciclo: { verde: 5, giallo: 1.5, rosso: 5.5 }, fase: 4.5, verso: -1, lato: { x: G(62) } },
    ],
    ostacoli: [
      // sulla buseta: il portale della glorieta (non fa male: ci si cammina sopra, sulla trave), la sombrilla
      { tipo: 'senal', x0: G(16), x1: G(23), basso: 49, alto: 66, testo: ['GLORIETA', 'SANTA MARIA'] },
      { tipo: 'sombrilla', x0: G(32), x1: G(34), basso: 30, alto: 39 },              // sulla buseta (tetto 25): l'orlo 5 px sopra
      // sul camion (dopo la testa del semaforo)
      { tipo: 'valla', x0: G(56), x1: G(58), basso: 34, alto: 96 },
      // sul taxi (lontano dai cordoli: chi va a piedi e sale sul marciapiede col saltello non ci sbatte la testa)
      { tipo: 'pasacalle', x0: G(76), x1: G(79) + 4, basso: 30, alto: 44, testo: 'ITAGUI', colori: ['#2a9a5a', '#ffffff'] },   // (verde: non come la valla; le nappe bianche e verdi, non gialle sul taxi)
    ],
  };
}

export const LIVELLO = {
  id: 'moda', nome: 'La Vía de la Moda', arrivo: 'Parque de las Chimeneas', riepilogo: true,
  prossimo: 'guayabal',                          // dopo il riepilogo, il livello 3 (in moto sull'Avenida Guayabal)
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
  uscite: [{ x: px(1) + 6, y: px(23 + 18), livello: 'ayura', porta: 'portico' }],   // le porte di vetro del Centro de la Moda (dipinte)
  arrivi: { guayabal: { x: px(550 + 40) + 4, y: px(23 + 18), dir: -1 } },   // tornando dal livello 3: sulla plaza del parco (prima dell'arrivo)
  musica: 'reggaeton',
  quiete: [],
  musicanti: ['salsa', 'tango', 'carrilera'],
  // il tempo stanza per stanza
  meteoStanze: { la52: 'sereno', alcantarilla: 'sereno', gimnasio: 'sereno',
                 techos: 'pioggia', glorieta: 'pioggia', callejon: 'nuvoloso', chimeneas: 'sereno' },
  arcobaleno: 'chimeneas',
  // la corsa sui tetti della 52 (entita/corsa.js): le linee, il semaforo, gli ostacoli sopra la strada.
  // Altezze sopra l'asfalto: tetto buseta 25, Metroplús 27 (corsia di là), taxi 14. Gli ostacoli da passare giù scendono
  // (frangia compresa) a 16 px sopra il tetto del loro veicolo: 41 sulla buseta, 43 sul Metroplús. Accovacciati (15) si
  // passa netti; in piedi (23 coi capelli) prendono Vito in faccia, non solo la punta della testa (che non fa male)
  // I veicoli non spariscono sotto i piedi: la buseta finisce la corsa accanto alla estación del Metroplús e resta lì
  corsa: {
    x0: px(0), x1: px(320), y: px(23 + 19),
    linee: [
      // la buseta: i due paraderos, poi il capolinea accanto alla estación del Metroplús (FIN DE RUTA: lì si cambia)
      { specie: 'buseta', vel: 100, ogni: 10, fase: 1.5, corsia: 0, fermate: [{ x: px(14), sosta: 3.5 }, { x: px(89), sosta: 3.5 }], fine: px(151) },
      // il Metroplús: alla estación aspetta 6 s su 8; il suo capolinea è davanti al Wellness center
      { specie: 'metroplus', vel: 110, ogni: 8, fase: 4, corsia: -1, corsia2: 'lontana', fermate: [{ x: px(161), sosta: 6 }], fine: px(276) },
      { specie: 'taxi', colori: ['#f0c020'], vel: 165, ogni: 4.5, fase: 3, corsia: 3 },
      { specie: 'moto', vel: 190, ogni: 6.5, fase: 5, corsia: 3 },
    ],
    semafori: [{ x: px(116), ciclo: { verde: 6, giallo: 1.5, rosso: 4.5 }, fase: 2, testa: { x: px(119), basso: 41 } }],
    ostacoli: [
      // sulla buseta. Prima si va un po' (dal paradero alla 50), per sentire la corsa
      { tipo: 'silleta', x0: px(50), x1: px(62), basso: 41, alto: 56, testo: 'FERIA DE LAS FLORES' },
      { tipo: 'sombrilla', x0: px(72), x1: px(74), basso: 30, alto: 39 },              // salto: la sombrilla sale da sotto (o ci si sale)
      // sul Metroplús
      { tipo: 'puente', x0: px(176), x1: px(188), basso: 43, alto: 70 },
      { tipo: 'sombrilla', x0: px(208), x1: px(210), basso: 33, alto: 42 },
      { tipo: 'valla', x0: px(225), x1: px(227), basso: 30, alto: 96 },                 // solo d'ombra (il dash)
      // (bianco e verde del Nacional, la stoffa bianca: sul Metroplús verde non sparisce)
      { tipo: 'pasacalle', x0: px(241), x1: px(252), basso: 43, alto: 57, testo: 'VIVA EL VERDE', colori: ['#f4f0ea', '#1f8a4a'] },
      { tipo: 'galibo', x0: px(263), x1: px(268), basso: 43, alto: 55 },
    ],
  },
  // la seconda corsa: la glorieta de Santa María, sotto la pioggia (qui sotto, glorieta())
  corse: [glorieta()],
  sacchi: [
    { x: px(320 + 17) + 4, y: px(23 + 9), lungo: 54, ampiezza: 0.55, periodo: 2.4 }, { x: px(320 + 36) + 4, y: px(23 + 9), lungo: 54, ampiezza: 0.55, periodo: 2.4, fase: Math.PI },
  ],
  // le panchine: la pensilina del paradero della glorieta (seduti si guarda la pioggia e il traffico)
  panchine: [{ x: px(400 + 5) + 4, y: px(23 + 18), dir: 1, nome: 'PARADERO SANTA MARIA' }],
  // la gente: il sarto degli arreglos (il dash), Pauli (la palestra), il signore con la radio, la venditrice di empanadas
  personaggi: [
    { tipo: 'sastre', x: px(85) + 4, y: px(23 + 18) },              // al paradero de la 30, col suo banchetto
    { tipo: 'pauli', x: px(320 + 22) + 4, y: px(23 + 18) },        // sotto il patio de luz
    { tipo: 'radio', x: px(490 + 8) + 4, y: px(23 + 18) },
    { tipo: 'empanadas', x: px(300) + 4, y: px(23 + 18) },          // sul marciapiede della palestra, dopo la corsa
  ],
  // Pauli lancia dal patio de luz (spinta: su per due piani fino alla pergola sui tetti).
  // La gara con Pauli (↑ sul tappetino): su sul rack, il rimbalzo sul trampolino fino a suonare la campana appesa al
  // soffitto (col salto da terra non ci si arriva), in fondo oltre il tapis, e di nuovo al tappetino (oltre la gomma, tra i
  // sacchi). Lei fa lo stesso giro coi suoi tempi: chi torna prima al tappetino vince (Vito: il batido, +1 vita massima)
  pauli: { lucernario: px(320 + 22) + 4, spinta: 700, circuito: {
    inizio: { x: px(320 + 10) + 4, y: px(23 + 18) }, campana: { x: px(320 + 32), y: px(23 + 7) + 6 },
    tappe: [{ x: px(320 + 14) + 4, y: px(23 + 13) }, { campana: true }, { x: px(320 + 47) + 4, y: px(23 + 18) }, { x: px(320 + 10) + 4, y: px(23 + 18) }],
    // il giro di Pauli: [x, y, secondi dal punto prima, altezza dell'arco, 'campana' quando la suona]
    giro: [[px(320 + 12), px(23 + 18), 0.6], [px(320 + 14) + 4, px(23 + 13), 0.8, 26], [px(320 + 29), px(23 + 18), 1.5, 10], [px(320 + 31) + 4, px(23 + 16), 0.5, 10],
           [px(320 + 31) + 4, px(23 + 16), 1.1, 62, 'campana'], [px(320 + 47) + 4, px(23 + 18), 2.0, 12], [px(320 + 39), px(23 + 18), 1.8, 20], [px(320 + 10) + 4, px(23 + 18), 2.6]] } },
  cartelli: [],
  primoPiano: [],
  // los techos: arrivando dai musicanti del tango, il fulmine cade sulla torre a traliccio accanto (non fa male a nessuno;
  // una volta per visita). La torre: l'antenna sulla colonna 66 (la luce rossa in cima), la piattaforma alla riga 2, le
  // gambe sulle colonne 64 e 68 fino alla riga 13, i piedi sul tetto della casita (arte/stanze-moda.js, techos)
  meccanismi: [fulmineTorre({ stanza: 'techos', punta: { x: px(320 + 66) + 4, y: 0 }, pannelli: [{ x: px(320 + 65) + 2, y: 8 }, { x: px(320 + 67) + 6, y: 8 }],
    piattaforma: px(2), gambeY: [px(3), px(13)], gambe: [{ x: px(320 + 64) + 4, piede: { x: px(320 + 62) + 3, y: px(16) - 4 } }, { x: px(320 + 68) + 4, piede: { x: px(320 + 70) + 4, y: px(16) - 4 } }],
    luce: { x: px(320 + 66) + 2, y: 0, w: 4, h: 2 } })],
};
