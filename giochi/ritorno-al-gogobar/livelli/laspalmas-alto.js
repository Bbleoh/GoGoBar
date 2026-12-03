/* ════════════════════════════════════════════════════════════════
   LIVELLO 4 · LAS PALMAS, LA PARTE ALTA: le stanze 7–12 (il piano: livelli/laspalmas.md)
   Dal bosco sopra la garrucha fino all'aeroporto: el bosque, las curvas, el mirador, la neblina, el Alto de Las Palmas,
   la bajada. Tutte pensate per il doppio salto (le alpargatas della stanza 4) insieme al dash, al salto dal muro e al tuffo.
   Le stanze 1–6 e il livello sono in livelli/laspalmas.js, che prende da qui (l'interfaccia è descritta in livelli/laspalmas.md):
     STANZE_ALTO     le sei stanze (stanza() di motore/stanze.js) in tile assolute del mondo: il gruppo sta in OX, OY (qui sotto),
                     messo in modo che la stanza 7 entri da USCITA_BASSO (livelli/laspalmas.js); tutte le posizioni vengono dalle
                     stanze (niente px fissi)
     LIVELLO_ALTO    quel che si somma al livello: musicanti (la trova paisa, la parranda, da sinistra dopo il pasillo della stanza
                     3), uccelli (i pochi pericos), primoPiano (le felci davanti), luci (arte/laspalmas-alto.js: luciAlto),
                     meccanismi (le rocce che si sbriciolano: entita/sbriciola.js; il vento della cresta: motore/vento.js; le cose
                     vive di ogni stanza: VIVO_ALTO; la nebbia: arte/nebbia.js), meteoStanze
     SERA_ALTO       le tappe dell'ora (motore/sera.js) per queste stanze, [y px, k]: il tramonto che finisce nel bosco, le luci
                     della città che si accendono al mirador, la notte sull'Alto
     INGRESSO_ALTO   dove si entra nella stanza 7: il ripiano sul bordo sinistro, { stanza, riga (della stanza), x }
     ZONE_VENTO, ZONE_NEBBIA   le zone del vento e della nebbia (in tile della stanza)
     PARTENZE_ALTO   per i test e le foto: dove mettere Vito in ogni stanza
   Ogni stanza è un blocco { s: stanza(...), e il suo contorno: partenza, musicanti, pericos, felci, nebbia, vento }.
   Legenda (motore/mondo.js):  T terra   K roccia, muri di contenimento, cemento (pieni dipinti dal livello)
     R roccia che si sbriciola (entita/sbriciola.js)   j legno: rami, tronchi caduti, tavole, tettoie (piattaforma)
     e ferro: guard-rail, cartelli, ringhiere, lamiere (piattaforma)   ^ rovi di mora (le spine: LIVELLO.spine = 'rovi')
     c musicanti (punto di ripresa)   g GoGoldBar   F arrivo   o perico
════════════════════════════════════════════════════════════════ */
import { stanza } from '../motore/stanze.js';
import { T } from '../motore/mondo.js';
import { VIVO_ALTO, luciAlto } from '../arte/laspalmas-alto.js';
import { effettoSbriciole } from '../entita/sbriciola.js';
import { effettoVento } from '../motore/vento.js';
import { effettoNebbia } from '../arte/nebbia.js';

/* dove sta il gruppo nel mondo (tile): la stanza 7 (OX, OY + 92) ha il ripiano d'ingresso alla sua riga 41, che deve essere la
   riga di USCITA_BASSO di livelli/laspalmas.js (x = BX + 368, riga = BY - 77: con BX = 0 e BY = 210, x 368 e riga 133). Il
   gruppo in cima tocca y = 0 (l'Alto e la bajada). (Non si importa USCITA_BASSO: laspalmas.js importa questo file.) */
const OX = 368, OY = 0;

const STANZE = [
  /* 7 · El bosque: il bosco di nebbia sopra la garrucha, sotto la strada (le palmas de cera, i yarumos, le felci arboree). Si
     entra in basso a sinistra sul sentiero, si passa il ruscello sulla palma caduta (i primi rovi di mora), si sale da un piano
     all'altro del yarumo grande (i rami a candelabro con le foglie d'argento), si salta sul
     masso muschioso attaccato alla scarpata e su per la scarpata (salti dal muro) fino all'eucalipto caduto, incastrato da
     una parte all'altra sotto il terrapieno della strada: ci si corre sopra tra i rovi che pendono e quelli che ci sono
     cresciuti sopra; in fondo il muro della alcantarilla da cui esce il ruscello, e di lì un doppio salto: la strada.
     La parete di roccia a destra è tutta coperta di rovi (non ci si arrampica). */
  { s: stanza('bosque', OX + 0, OY + 92, 48, 46, (r, p) => {
      r(0, 0, 5, 33, 'T'); r(0, 0, 2, 36, 'T');    // la scarpata a sinistra; sotto, il sentiero ci passa (sporge con le radici: quattro righe d'aria)
      r(0, 41, 11, 45, 'T');                       // il sentiero: l'ingresso
      r(12, 43, 18, 45, 'K');                      // il letto del ruscello, coi sassi (l'acqua è dipinta)
      r(19, 41, 47, 45, 'T');                      // l'altra sponda
      r(10, 40, 19, 40, 'j');                      // la palma de cera caduta sul ruscello
      r(22, 40, 24, 40, '^');                      // i primi rovi di mora, ai piedi del yarumo grande
      // il yarumo grande: i piani di foglie, uno ogni sette (il tronco è dietro: ci si passa davanti)
      r(21, 36, 32, 36, 'j'); r(22, 29, 31, 29, 'j'); r(23, 22, 30, 22, 'j');
      // il masso muschioso attaccato alla scarpata: dal palco a 22 un doppio salto a sinistra
      r(6, 21, 15, 22, 'K'); r(6, 23, 13, 23, 'K'); r(6, 24, 10, 25, 'K'); r(6, 26, 8, 27, 'K');   // (sotto si stringe dentro la scarpata)
      r(10, 20, 11, 20, '^');                      // un ciuffo di rovi sul masso
      // la parete di roccia a destra, coperta di rovi; sopra, il muro della alcantarilla col tubo (il ruscello cade di lì)
      r(37, 11, 47, 40, 'K'); r(36, 12, 36, 39, '^');
      r(41, 4, 47, 11, 'K');
      // l'eucalipto caduto, incastrato tra la scarpata e il muro della alcantarilla; sopra il terrapieno della strada coi rovi
      // che pendono, e rovi cresciuti sul tronco (un saltello, non di più)
      r(6, 8, 40, 8, 'j');
      r(0, 0, 36, 1, 'T');
      r(12, 2, 16, 2, '^'); r(27, 2, 31, 2, '^');
      r(21, 7, 22, 7, '^');
    }),
    partenza: [2, 41], felci: [[6, 46, 0.6], [40, 46, 0.5, true]] },

  /* 8 · Las curvas: i tornanti della Avenida Las Palmas, visti dalla valle: quattro tratti di strada uno sopra l'altro, ognuno
     attaccato alla montagna da una parte (il muro di contenimento sotto l'asfalto). Si sale dritti da una curva all'altra, a
     zig-zag: il cartello giallo della curva, l'animita della Virgen del Carmen sulla seconda, il derrumbe che si è mangiato un
     pezzo della terza (sotto la piazzola non c'è posto per saltarlo: col dash; o su dritti dal buco, dalla seconda curva), il
     cartello del limite. In cima la
     piazzola del mirador: le moto parcheggiate e la trova paisa. */
  { s: stanza('curvas', OX + 0, OY + 46, 56, 46, (r, p) => {
      r(0, 0, 1, 45, 'K'); r(0, 0, 13, 9, 'T');    // la montagna a sinistra (e sopra la piazzola, il pendio; dietro salgono le palmas de cera)
      // 1ª curva (riga 43), sopra il bosco: aperta dove si sale dalla alcantarilla
      r(2, 43, 36, 45, 'K'); r(45, 43, 55, 45, 'K');
      r(2, 42, 4, 42, '^');                        // rovi ai piedi della montagna
      r(9, 38, 11, 38, 'e');                       // il cartello giallo della curva (sul suo palo)
      // 2ª curva (riga 34), attaccata alla montagna a destra
      r(16, 34, 55, 36, 'K');
      r(46, 30, 49, 30, 'j');                      // l'animita della Virgen del Carmen (il tettuccio)
      // 3ª curva (riga 25), attaccata a sinistra: il derrumbe in mezzo
      r(2, 25, 40, 27, 'K'); r(2, 28, 9, 30, 'K');
      r(22, 25, 27, 27, '.');                      // il derrumbe (sotto si vede la 2ª curva)
      r(2, 24, 4, 24, '^');                        // rovi in fondo alla curva
      // 4ª: la piazzola del mirador (riga 16), attaccata a destra
      r(18, 16, 55, 18, 'K');
      r(11, 20, 13, 20, 'e');                      // il cartello del limite di velocità
      p(44, 15, 'c');                              // la trova paisa
      // il bordo destro: la montagna sotto il mirador
      r(54, 19, 55, 33, 'K'); r(54, 37, 55, 42, 'K');
    }),
    partenza: [30, 43], musicanti: 'trova', pericos: [[47, 22, 26]] },

  /* 9 · El mirador: la piazzola sopra la città al tramonto; il chiosco delle obleas e del canelazo, il balcone d'acciaio
     sospeso sul vuoto con la ringhiera (sotto, la città), i lampioni che si accendono. Sopra l'insegna del
     chiosco, alta: un doppio salto preciso dal tetto (o un salto dal muro sul fianco dell'insegna). A destra le rocce della
     montagna salgono nella nebbia. */
  { s: stanza('mirador', OX + 56, OY + 46, 64, 23, (r, p) => {
      r(0, 16, 23, 22, 'K');                       // il marciapiede della piazzola
      r(9, 12, 20, 12, 'e');                       // il tetto di lamiera del chiosco
      r(11, 2, 18, 4, 'K');                        // l'insegna OBLEAS · CANELAZO sui suoi pali (la GoGoldBar in cima era troppo in vista: tolta, utente 2026-12-03)
      r(24, 16, 45, 16, 'K');                      // il balcone d'acciaio sospeso sul vuoto
      r(46, 14, 54, 22, 'K'); r(55, 9, 63, 22, 'K');   // le rocce della montagna, verso la nebbia
    }),
    partenza: [2, 16], pericos: [[34, 7, 30]] },

  /* 10 · La neblina: la nebbia dell'Alto (si vede meno lontano, ma vicino a Vito tutto resta chiaro). Le rocce muschiose, le
     felci, i sietecueros viola; le rocce che si sbriciolano se ci si sta troppo, sopra il burrone. Si entra dalle rocce del
     mirador, si passa il burrone sulle rocce che si sbriciolano fino al pinnacolo, poi su a zig-zag fino alla cengia sotto la
     cresta. La GoGoldBar nascosta nella nebbia: giù in fondo, su una cengia della parete di destra (ogni tanto luccica). */
  { s: stanza('neblina', OX + 120, OY + 23, 44, 46, (r, p) => {
      r(0, 32, 9, 45, 'K');                        // si entra dalle rocce del mirador
      r(0, 0, 3, 27, 'K');                         // la parete a sinistra: scende fino alla bocca sopra il ripiano d'ingresso
      r(4, 12, 7, 13, 'K'); r(4, 14, 6, 16, 'K'); r(4, 17, 5, 19, 'K'); r(4, 20, 4, 21, 'K');   // la sporgenza, che si stringe sotto dentro la parete
      r(40, 0, 43, 45, 'K'); r(39, 9, 39, 24, '^');   // la parete a destra (i rovi a metà)
      // le rocce che si sbriciolano: le teste degli aghi di roccia che salgono dal fondo del burrone (gli aghi sono lontani, dietro:
      // ci si passa davanti); la testa si crepa e cade, l'ago resta
      r(13, 31, 15, 31, 'R'); r(20, 29, 22, 29, 'R');
      r(27, 26, 32, 45, 'K');                      // il pinnacolo, dal fondo del burrone
      r(19, 21, 21, 21, 'R'); r(11, 17, 13, 17, 'R');
      r(12, 8, 15, 8, 'R'); r(20, 5, 23, 5, 'R');
      r(28, 3, 39, 4, 'K'); r(32, 5, 39, 5, 'K'); r(35, 6, 39, 7, 'K'); r(37, 8, 39, 8, 'K');   // la cengia sotto la cresta: sporge dalla parete, sotto si stringe
      r(35, 40, 39, 41, 'K'); r(37, 42, 39, 42, 'K'); r(38, 43, 39, 43, 'K'); p(37, 39, 'g');   // la cengia nascosta, con la GoGoldBar
    }),
    partenza: [3, 32], nebbia: { forza: 1, colore: [150, 160, 182] }, felci: [[20, 46, 0.55]] },

  /* 11 · El Alto de Las Palmas: la cresta, 2512 m. Si sbuca dalla nebbia accanto al cartello verde; poi le raffiche di vento
     da est (l'erba e le foglie si piegano prima): il fosso da saltare quando c'è calma, i pali del recinto sopra i rovi; la
     fonda col fuoco acceso e la parranda; l'ultimo fosso, e giù dall'altra parte. */
  { s: stanza('alto', OX + 120, OY + 0, 96, 23, (r, p) => {
      r(0, 0, 1, 22, 'K');                         // la roccia a sinistra
      r(0, 19, 20, 22, 'T'); r(30, 19, 43, 22, 'T');   // l'erba della cresta (in mezzo si sale dalla nebbia)
      r(33, 13, 40, 13, 'e');                      // il cartello verde ALTO DE LAS PALMAS 2512 m, sui suoi pali
      r(50, 19, 63, 22, 'T');                      // di là dal fosso
      r(53, 18, 62, 18, '^');                      // i rovi lungo il recinto
      p(52, 15, 'j'); p(55, 15, 'j'); p(58, 15, 'j'); p(61, 15, 'j');   // i pali del recinto
      r(64, 19, 83, 22, 'T'); r(89, 19, 95, 22, 'T');
      p(72, 18, 'c');                              // la parranda, davanti alla fonda col fuoco
    }),
    partenza: [33, 19], musicanti: 'parrandera', nebbia: { forza: 0.3, colore: [120, 128, 150] },
    // il vento: tre zone, ognuna col suo verso e sfasata dalle altre (la bandiera di Colombia dice da dove viene)
    vento: [{ x0: 41, x1: 50, y0: 6, y1: 22, verso: -1, forza: 75, fase: 0, bandiera: [42, 19] },      // il fosso: spinge indietro
            { x0: 51, x1: 63, y0: 6, y1: 22, verso: 1, forza: 70, fase: 2.6, bandiera: [63, 19] },     // i pali del recinto: spinge avanti, giù dai pali
            { x0: 82, x1: 95, y0: 6, y1: 22, verso: -1, forza: 80, fase: 1.3, bandiera: [82, 19] }] },

  /* 12 · La bajada al aeropuerto: dall'altra parte, giù verso l'altopiano di Rionegro, di notte. La terrazza della finca dei
     fiori con la sua serra accesa (i crisantemi fioriscono con la luce), la quebrada coi rovi in fondo e un'altra serra in
     mezzo (col tuffo ci si rimbalza sulla plastica, un bel salto fino al pascolo), il pascolo, la recinzione e le luci
     dell'aeroporto; l'arrivo al cancello. */
  { s: stanza('bajada', OX + 216, OY + 0, 64, 34, (r, p) => {
      r(0, 19, 13, 33, 'T');                       // il pendio che scende dall'Alto
      r(14, 24, 27, 33, 'T');                      // la terrazza della finca dei fiori
      r(15, 21, 22, 21, 'i');                      // la serra (il tetto di plastica)
      r(28, 31, 39, 33, 'T');                      // il fondo della quebrada
      r(28, 30, 30, 30, '^'); r(37, 30, 39, 30, '^');   // i rovi di mora sulle sponde, in fondo
      r(31, 26, 36, 26, 'i');                      // la serra in mezzo alla quebrada
      r(40, 29, 63, 33, 'T');                      // il pascolo dell'altopiano, fino alla recinzione dell'aeroporto
      p(58, 28, 'F');                              // l'arrivo: il cancello del terminal
    }),
    partenza: [3, 19] },
];

/* dove si entra (la stanza 6 esce dal bordo destro su un ripiano alla stessa riga) */
export const INGRESSO_ALTO = { stanza: 'bosque', riga: 41, x: 0 };

export const STANZE_ALTO = STANZE.map((q) => q.s);
/* il vento della cresta e la nebbia: le zone delle stanze (in tile della stanza) */
export const ZONE_VENTO = STANZE.flatMap((q) => (q.vento || []).map((z) => ({ stanza: q.s.nome, ...z })));
export const ZONE_NEBBIA = STANZE.filter((q) => q.nebbia).map((q) => ({ stanza: q.s.nome, ...q.nebbia }));
const P = (nome, x, y) => { const q = STANZE.find((b) => b.s.nome === nome).s; return { x: (q.x + x) * T, y: (q.y + y) * T }; };   // un punto di una stanza, in px del mondo

/* l'ora salendo (motore/sera.js, dalla tappa più bassa alla più alta), dopo quella della garrucha (0.45, all'ingresso del bosco:
   il tramonto è finito): nel bosco l'imbrunire, sulle curve e al mirador si accendono le luci della città (SERA.luci comincia da
   0.5), nella nebbia la sera, sull'Alto la notte (la notte piena la dà livelli/laspalmas.js in cima alla stanza più alta) */
export const SERA_ALTO = [[P('bosque', 0, 8).y, 0.5], [P('curvas', 0, 43).y, 0.52], [P('curvas', 0, 16).y, 0.62],
                          [P('neblina', 0, 32).y, 0.68], [P('neblina', 0, 3).y, 0.86], [P('alto', 0, 19).y, 0.97]];

/* quel che si somma al livello (livelli/laspalmas.js) */
export const LIVELLO_ALTO = {
  musicanti: STANZE.filter((q) => q.musicanti).map((q) => q.musicanti),        // la trova paisa, la parranda
  uccelli: STANZE.flatMap((q) => (q.pericos || []).map(([x, y, raggio]) => ({ tipo: 'perico', x: q.s.x + x, y: q.s.y + y, raggio }))),
  primoPiano: STANZE.flatMap((q) => (q.felci || []).map(([x, y, scala, specchia]) => ({ pianta: 'felce', x: (q.s.x + x) * T, y: (q.s.y + y) * T + 10, ancora: 'basso', scala, specchia: !!specchia }))),
  luci: luciAlto(STANZE.map((q) => q.s)),
  meccanismi: [effettoSbriciole, effettoVento(ZONE_VENTO), ...STANZE.filter((q) => VIVO_ALTO[q.s.nome]).map((q) => VIVO_ALTO[q.s.nome]), effettoNebbia(ZONE_NEBBIA)],
  meteoStanze: { bosque: 'nuvoloso', curvas: 'nuvoloso', mirador: 'sereno', neblina: 'nuvoloso', alto: 'sereno', bajada: 'sereno' },
};
/* per i test e le foto: dove mettere Vito in ogni stanza (tile della stanza: x, riga dei piedi) */
export const PARTENZE_ALTO = Object.fromEntries(STANZE.map((q) => [q.s.nome, q.partenza]));
