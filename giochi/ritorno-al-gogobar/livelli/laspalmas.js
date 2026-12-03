/* ════════════════════════════════════════════════════════════════
   LIVELLO 4 · Las Palmas (il piano: livelli/laspalmas.md). A piedi, in salita, su per la montagna a est della città verso
   l'aeroporto: platform puro, dal tardo pomeriggio alla notte (l'ora viene dall'altezza: motore/sera.js). Qui si
   sbloccano le alpargatas della silletera: il doppio salto.
   Le stanze 1-6 sono qui (la fonda, le escaleras, i invernaderos, la silletera, las terrazas, la garrucha); le 7-12
   (el bosque … la bajada al aeropuerto) sono in livelli/laspalmas-alto.js (STANZE_ALTO) e si dipingono con
   arte/laspalmas-alto.js (ARTE_ALTO). Tile da 8 px; Vito salta ~6 tile, col doppio salto ~10; i muri per saltare
   tra i muri distano 4.

   Il gruppo delle stanze basse sta tutto in (BX, BY): ogni x, y qui sotto è relativa a quello, così si sposta in blocco.
   USCITA_BASSO (dove la stanza 6 esce a destra, su una sporgenza calpestabile): vedi più sotto, e livelli/laspalmas.md.

   Legenda (come livelli/ayura.js, più quella del livello 4 in motore/mondo.js):
     &  pieno dipinto dalla stanza (le case del barrio, il tanque, le scale di cemento, il tronco: arte/laspalmas.js)
     T  terra della montagna (l'erba, la terra rossa)   K  roccia, i muri di pietra (ci si aggrappa)   S  cemento (il piazzale della fonda)
     P  muro liscio intonacato e dipinto (non ci si aggrappa: lì serve il doppio salto)
     A  asfalto (la strada)   e  ferro, lamiera (la tettoia della fonda)   j  legno (le travi delle serre, le tavole)
     i  la plastica tesa delle serre (il tuffo ci rimbalza)   r  balcone con la reja   ^  i rovi di mora (le spine)
     %  muro finto   G  GoGoldBar nel muro finto   g  GoGoldBar   c  musicanti   y  arepa de chócolo   b  buñuelo
     o  perico   V  partenza
════════════════════════════════════════════════════════════════ */
import { stanza } from '../motore/stanze.js';
import { T } from '../motore/mondo.js';
import { L, A } from '../motore/schermo.js';
import { creaBenzina } from '../entita/benzina.js';
import { creaGarrucha } from '../entita/garrucha.js';
import { dipingiStanza, dietroStanza, sopraStanza, dipingiTerreno } from '../arte/laspalmas.js';
import * as ALTO from './laspalmas-alto.js';
import * as ARTE from '../arte/laspalmas-alto.js';

const px = (tile) => tile * T;
// la base del gruppo delle stanze basse (in tile): tutto quel che sta qui sotto è relativo a questa
export const BX = 0, BY = 210;

/* le stanze, con le loro coordinate in tile relative a (BX, BY) */
const S = {
  fonda: { x: 0, y: 0, w: 64, h: 23 },
  escaleras: { x: 64, y: -23, w: 40, h: 46 },
  invernaderos: { x: 104, y: -43, w: 72, h: 30 },
  silletera: { x: 176, y: -44, w: 48, h: 23 },
  terrazas: { x: 224, y: -76, w: 72, h: 46 },
  garrucha: { x: 296, y: -90, w: 72, h: 30 },
};
// x, y in px nel mondo di un punto (in tile) della stanza
const W = (nome, tx, ty) => ({ x: px(BX + S[nome].x + tx), y: px(BY + S[nome].y + ty) });
const sta = (nome, f) => stanza(nome, BX + S[nome].x, BY + S[nome].y, S[nome].w, S[nome].h, f);

/* USCITA_BASSO: x=368, riga=133 (in tile, assolute con BX = 0 e BY = 210: x = BX + 368, riga = BY - 77).
   La stanza 6 (la garrucha) finisce alla colonna x - 1; la sporgenza della sponda di là esce dal bordo destro col
   pavimento alla riga 133 (la prima riga piena; Vito ci sta sopra a y = 133·8 px), tre righe d'aria libera sopra.
   (BY = 210: il mondo è compatto, le stanze più in alto, l'Alto e la bajada, stanno a y = 0.)
   La stanza 7 comincia alla colonna 368 con una sporgenza alla stessa riga. */
export const USCITA_BASSO = { x: BX + S.garrucha.x + S.garrucha.w, riga: BY + S.garrucha.y + 13 };

const STANZE = [
  /* 1 · La fonda del pie de la loma. La strada che sale dalla Guayabal, il piazzale di cemento della fonda con la tettoia
     di lamiera (sotto ci si ferma la GN senza benzina), la griglia delle arepas de chócolo; poi le prime case del barrio
     ai piedi della montagna: il tetto della casa bassa col tanque nero, il balconcino con la reja, il tetto della casa
     alta, e su sul muro di pietra della montagna, dove comincia il barrio. Il riscaldamento: niente pericoli. */
  sta('fonda', (r, p) => {
    r(0, 18, 13, 22, 'A');                       // la strada (la GN arriva da qui)
    r(14, 18, 33, 22, 'S');                      // il piazzale di cemento della fonda
    r(34, 18, 49, 22, 'T');                      // la terra battuta davanti alle case
    r(11, 13, 26, 13, 'e');                      // la tettoia di lamiera sui pali di legno (ci si sale da sotto)
    p(18, 17, 'V');
    p(23, 17, 'y');                              // le arepas de chócolo sulla griglia della fonda
    r(30, 13, 36, 17, '&');                      // la casa bassa
    r(33, 11, 34, 12, '&');                      // il tanque dell'acqua sul tetto
    r(38, 13, 39, 13, 'r');                      // il balconcino con la reja della casa alta
    r(40, 9, 47, 17, '&');                       // la casa alta (due piani)
    r(50, 9, 51, 22, 'K');                       // il muro di pietra della montagna
    r(52, 9, 63, 22, 'T');                       // sopra: la terra, il sentiero che entra nel barrio
  }),

  /* 2 · Las escaleras del barrio. Le case appese alla montagna: si sale la scalinata di cemento (i gradini alti come
     Vito al ginocchio: a saltelli) che passa sotto la casa a sbalzo, poi tra la casa a sbalzo e quella di fronte si sale
     saltando da un muro all'altro, fino ai tetti e al sentiero di sopra. I panni stesi, i balconi, i vasi.
     GoGoldBar 1: nel muro della casa a sbalzo, lungo il pozzo, un tratto è finto (non ci si aggrappa: è l'indizio). */
  sta('escaleras', (r, p) => {
    /* (più difficile, 2026-11-30: il piano «Più difficile come platform») Le case intonacate sono lisce (H: non ci si
       aggrappa), il mattone a vista sì (&): nel pozzo i pezzi di mattoni stanno a zig-zag, una volta da una parte e una
       dall'altra, e si sale saltando dall'uno all'altro. I vetri rotti in cima ai muri (v). Due tratti: la scalinata e il
       pozzo (si riparte in fondo alla scalinata), poi i tetti (si riparte sul tetto della casa di sopra). */
    r(0, 32, 39, 45, 'T');                       // la terra sotto tutto
    r(0, 0, 1, 28, 'H');                         // a sinistra il muro intonacato di una casa (liscio: niente scalata)
    for (let k = 0; k < 6; k++) r(4 + 2 * k, 31 - k, 5 + 2 * k, 31, '&');   // la scalinata: sei gradini di cemento
    r(10, 27, 11, 27, 'v');                      // la tapia coi vetri sul quarto gradino: il primo vetro, da saltare
    r(16, 26, 19, 31, '&');                      // il pianerottolo in cima (il fondo del pozzo)
    // la casa a sbalzo sopra la scalinata (intonacata) e il suo piano di sopra, arretrato: il fianco sul pozzo è di mattoni
    // a vista sotto (righe 15-20) e in cima (7-10), liscio in mezzo, e lì un tratto finto con la nicchia della GoGoldBar
    r(2, 11, 15, 20, 'H'); r(8, 7, 15, 10, 'H');
    r(15, 15, 15, 20, '&'); r(15, 7, 15, 10, '&');
    r(13, 12, 15, 14, '%'); p(13, 14, 'G');      // il tratto finto, e dentro la nicchia con la GoGoldBar
    // la casa di fronte (intonacata, tre piani dal fondo della scalinata): sul pozzo due pezzi di mattoni a vista (20-25 e
    // 10-15), liscio in mezzo; sul tetto il muretto coi vetri e la reja della terrazza (col dash ci si passa attraverso)
    r(20, 10, 26, 31, 'H'); r(20, 20, 20, 25, '&'); r(20, 10, 20, 15, '&');
    r(20, 9, 21, 9, 'v'); r(24, 9, 26, 9, 'v');
    r(22, 0, 23, 9, 'x');                        // (alta fino in cima: sopra non ci si sta, si passa solo col dash)
    r(27, 5, 39, 31, 'T');                       // la montagna a destra, col sentiero di sopra
    r(33, 4, 34, 4, '&'); r(33, 3, 34, 3, 'v');  // sul sentiero la tapia di un orto, coi vetri
    p(24, 1, 'o');                               // un perico sopra i tetti (nell'aperto)
  }),

  /* 3 · Los invernaderos. I campi di fiori sul pendio: le serre coi telai di legno e la plastica tesa (ci si sta sopra;
     col tuffo la plastica fa rimbalzare), le file di crisantemi e astromelie. Sulla terrazza di mezzo la finca col
     corredor: fuori suona il trío de cuerdas (musicanti 1: la ripresa). Sulla terrazza alta la serra grande.
     GoGoldBar 2: in cima all'eucalipto accanto alla serra grande, sul ramo alto che sporge sopra la serra (dal tetto della
     serra ci vuole il doppio salto: si torna qui dalla silletera). Il ramo è di legno (j), il tronco dietro scende a terra. */
  sta('invernaderos', (r, p) => {
    r(0, 25, 37, 29, 'T');                       // il campo basso
    r(4, 20, 15, 20, 'i');                       // la serra 1 (bassa: ci si sale da sotto, dentro le file di fiori)
    r(20, 18, 31, 18, 'i');                      // la serra 2 (più alta)
    r(38, 21, 57, 29, 'T'); r(38, 21, 38, 24, 'K');   // la terrazza della finca, col muretto di pietra
    p(47, 20, 'c');                              // il trío de cuerdas fuori dalla finca
    r(58, 17, 71, 29, 'T'); r(58, 17, 58, 20, 'K');   // la terrazza alta
    r(60, 12, 69, 12, 'i');                      // la serra grande
    r(66, 3, 69, 3, 'j');                        // il ramo alto dell'eucalipto (il tronco sta a destra della serra, dipinto dietro)
    p(67, 2, 'g');                               // la GoGoldBar, posata sul ramo
    p(18, 9, 'o');                               // un perico sopra le serre
  }),

  /* 4 · La silletera. La casa dei silleteros di Santa Elena: le silletas appoggiate al muro, i fiori. La silletera
     anziana sul sentiero regala a Vito le alpargatas (il colloquio e la scheda): il doppio salto. Subito dopo il muro
     della terrazza di sopra, troppo alto per un salto solo: il primo doppio salto. */
  sta('silletera', (r, p) => {
    r(0, 18, 33, 22, 'T');                       // il sentiero davanti alla casa
    p(12, 17, 'b');                              // un buñuelo sul tavolino del corredor
    r(36, 9, 47, 22, 'T'); r(34, 9, 35, 22, 'P');   // il muro liscio della terrazza (9 righe, intonacato: col doppio salto)
  }),

  /* 5 · Las terrazas de flores. Le terrazze dei fiori una sopra l'altra, coi muri di pietra: il doppio salto da imparare.
     Prima facile (un muro alto), poi lungo (il fosso coi rovi di mora), poi col salto dal muro (tra il tronco
     dell'eucalipto e il muro della terrazza, e in cima il doppio salto per scavalcarlo), poi su fino al sentiero. */
  sta('terrazas', (r, p) => {
    r(0, 41, 11, 45, 'T');                       // terrazza 1 (si entra da qui)
    r(12, 32, 21, 45, 'T'); r(12, 32, 12, 40, 'P');   // terrazza 2: il muro liscio di 9 (il doppio salto, facile)
    r(22, 43, 29, 45, 'T'); r(22, 42, 29, 42, '^');   // il fosso coi rovi di mora
    r(30, 31, 41, 45, 'T'); r(30, 31, 30, 41, 'P');   // terrazza 3, al di là del fosso (lungo: doppio salto)
    r(37, 23, 38, 30, '&');                      // il tronco dell'eucalipto, accanto al muro della terrazza 4
    r(42, 17, 53, 45, 'T'); r(42, 17, 42, 30, 'K');   // terrazza 4: il muro alto 14 (tra i muri, poi il doppio salto)
    r(54, 23, 57, 45, 'T'); r(54, 22, 57, 22, '^');   // un altro fosso coi rovi
    r(58, 9, 63, 45, 'T'); r(58, 9, 58, 16, 'P');     // terrazza 5 (muro liscio)
    r(64, 4, 71, 45, 'T'); r(64, 4, 64, 8, 'K');      // terrazza 6: il sentiero verso la garrucha
    p(48, 8, 'o');                               // un perico nell'aperto sopra le terrazze
  }),

  /* 6 · La garrucha. Il burrone col torrente in fondo, il carrello a cavo dei contadini che va e viene da una sponda
     all'altra (entita/garrucha.js): ci si salta sopra, si attraversa, e si salta sulla sponda di là (più alta, coi
     rovi che pendono dal ciglio) al momento giusto. Un perico gira sopra il burrone. */
  sta('garrucha', (r, p) => {
    r(0, 18, 11, 29, 'T'); r(12, 18, 15, 18, 'j');   // la sponda di qua, e il pontile di tavole della torretta sul burrone
    r(58, 13, 71, 29, 'T'); r(58, 13, 59, 13, 'j');   // la sponda di là, più alta (la piattaforma della torretta)
    r(58, 14, 58, 20, '^');                      // i rovi che pendono dal ciglio della sponda di là
    p(36, 6, 'o');                               // un perico sopra il burrone
  }),
];

/* ── le stanze in cima (7-12): da laspalmas-alto.js, coi loro dipinti da arte/laspalmas-alto.js ──
   ALTO.LIVELLO_ALTO (se c'è) aggiunge al livello: musicanti (gli stili, in ordine), personaggi, uccelli, cartelli, graffiti,
   primoPiano, luci, meccanismi, meteoStanze, panchine, quiete (si sommano a quelli di qui) */
const STANZE_ALTO = ALTO.STANZE_ALTO || [];
const EXTRA = ALTO.LIVELLO_ALTO || {};
const ARTE_ALTO = ARTE.ARTE_ALTO || {};

/* i fondali: le stanze basse le dipinge arte/laspalmas.js; quelle in cima ARTE_ALTO[nome] (una funzione (ctx, r, m), o
   { disegna, dietro, sopra } come nel livello 2); se manca, la terra e i piani di base (dipingiTerreno) */
const fondali = [
  ...STANZE.map((s) => ({ stanza: s.nome, disegna: (ctx, r, m) => dipingiStanza(ctx, r, m, s.nome), dietro: (ctx, r, m) => dietroStanza(ctx, r, m, s.nome),
                           sopra: (ctx, r, m) => sopraStanza(ctx, r, m, s.nome) })),
  ...STANZE_ALTO.map((s) => {
    const a = ARTE_ALTO[s.nome];
    if (typeof a === 'function') return { stanza: s.nome, disegna: a };
    if (a && typeof a === 'object') return { stanza: s.nome, disegna: a.disegna || dipingiTerreno, dietro: a.dietro, sopra: a.sopra };
    return { stanza: s.nome, disegna: dipingiTerreno };
  }),
];

/* ── l'ora: dall'altezza (motore/sera.js). Tardo pomeriggio alla fonda; il sole d'oro basso ai invernaderos; il tramonto
   dalla silletera alla garrucha (il sole che scende dietro la cordigliera di fronte); poi, salendo nelle stanze in cima,
   l'imbrunire, le luci della città al mirador e la notte all'Alto. Le tappe in cima vengono dalle stanze di là
   (ALTO.SERA_ALTO, in mezzo); la più alta (la cima della stanza più in alto, meno 10 tile) è la notte piena; senza, si
   conta su altre 140 tile di salita */
const tappa = (nome, ty) => W(nome, 0, ty).y;
const cimaBassa = tappa('garrucha', 13);
const cimaAlta = STANZE_ALTO.length ? Math.min(...STANZE_ALTO.map((s) => s.y * T)) + px(10) : cimaBassa - px(140);
const SERA_TAPPE = [[tappa('fonda', 18), 0], [tappa('escaleras', 5), 0.1], [tappa('invernaderos', 17), 0.2], [tappa('silletera', 9), 0.3],
                    [tappa('terrazas', 4), 0.4], [cimaBassa, 0.45], ...(ALTO.SERA_ALTO || []), [cimaAlta, 1]];

/* lo sfondo inquadrato come per strada: la camera sale sempre, lo sfondo la segue (un filo di parallasse: salendo la città
   si abbassa appena). Sopra la garrucha (le stanze in cima) la città scende di più: dal mirador e dall'Alto la si guarda
   dall'alto, giù sotto il balcone e le creste, con le Ande dall'altra parte della valle (gli strati dello sfondo scendono e
   basta: il loro bordo di sotto resta fuori dallo schermo; i lampioni della strada escono da sotto) */
const Y_STRADA = tappa('fonda', 18) - 16 - A * 0.55;
const Y_CIMA = cimaBassa - 16 - A * 0.55;       // la camera all'uscita della garrucha
const rifSfondo = (camY) => camY - 17 - (camY - Y_STRADA) * 0.06 + Math.max(0, Y_CIMA - camY) * 0.45;

/* le luci della sera (gioco.js: tingiSera), in px del mondo: col: 'rgba(r,g,b,A)' (A = l'alfa), r = l'alone, punto = il pixel acceso */
const luce = (nome, tx, ty, dx, dy, col, r, punto, extra = {}) => { const q = W(nome, tx, ty); return { x: q.x + dx, y: q.y + dy, col, r, punto, ...extra }; };
const CALDA = 'rgba(255,190,110,A)', BIANCA = 'rgba(230,240,255,A)', FUOCO = 'rgba(255,140,60,A)';
const LUCI = [
  luce('fonda', 18, 14, 4, 7, CALDA, 22, '#fff2c0', { w: 2, h: 2 }),         // la lampadina sotto la tettoia
  luce('fonda', 23, 18, 0, -8, FUOCO, 12, null, { fuoco: true }),            // la brace della griglia
  luce('fonda', 8, 9, -4, 3, CALDA, 26, '#fff4d0', { w: 3, h: 2 }),          // il lampione della strada
  luce('fonda', 31, 14, 0, 5, CALDA, 8, '#ffd27a', { w: 3, h: 3 }),          // le finestre delle case
  luce('fonda', 41, 10, 2, 5, BIANCA, 8, '#e8f0ff', { w: 3, h: 3 }), luce('fonda', 45, 10, 4, 5, CALDA, 8, '#ffd27a', { w: 3, h: 3 }),
  luce('fonda', 43, 14, 6, 0, CALDA, 8, '#ffd27a', { w: 3, h: 3 }),
  luce('escaleras', 3, 12, 6, 7, CALDA, 9, '#ffd27a', { w: 3, h: 3 }), luce('escaleras', 7, 12, 0, 7, BIANCA, 9, '#e8f0ff', { w: 3, h: 3 }),
  luce('escaleras', 10, 16, 10, 3, CALDA, 9, '#ffd27a', { w: 3, h: 3 }),   // (la terza finestra della casa arancione)
  luce('escaleras', 23, 14, 2, 6, BIANCA, 9, '#e8f0ff', { w: 3, h: 3 }), luce('escaleras', 23, 21, 4, 4, CALDA, 9, '#ffd27a', { w: 3, h: 3 }),
  luce('escaleras', 23, 28, 4, 0, CALDA, 9, '#ffd27a', { w: 3, h: 3 }),
  luce('invernaderos', 41, 18, 2, 6, CALDA, 12, '#ffd27a', { w: 3, h: 3 }), luce('invernaderos', 54, 18, 4, 6, CALDA, 12, '#ffd27a', { w: 3, h: 3 }),   // la finca
  luce('invernaderos', 47, 16, 4, 3, CALDA, 22, null),                       // le lucine dei musicanti
  luce('silletera', 6, 15, 1, 1, CALDA, 10, '#ffd27a', { w: 3, h: 3 }), luce('silletera', 15, 15, 1, 1, CALDA, 10, '#ffd27a', { w: 3, h: 3 }),
  luce('silletera', 14, 18, -1, -35, CALDA, 20, '#fff2c0', { w: 2, h: 2 }),  // il bombillo del corredor
  luce('garrucha', 8, 9, 5, 4, CALDA, 16, '#fff2c0', { w: 2, h: 2 }), luce('garrucha', 62, 9, 5, 4, CALDA, 16, '#fff2c0', { w: 2, h: 2 }),   // le lanterne sotto i tettucci delle torrette
];

const GN = W('fonda', 18, 18);                  // dove si ferma la GN (sotto la tettoia)
const garr = W('garrucha', 0, 0);

/* i tratti (il piano «Più difficile come platform»): spine, vetri e vuoto rimettono Vito all'inizio del tratto dove ha
   toccato terra l'ultima volta (come in Silksong), non sull'ultimo appoggio. In tile della stanza: il rettangolo [x0, y0, x1, y1]
   (i piedi di Vito: y0 < y ≤ y1) e il punto di ripartenza [x, y] (y: la riga su cui sta). Le stanze senza tratti restano come
   prima (l'ultimo appoggio sicuro). */
const tratto = (nome, [x0, y0, x1, y1], [rx, ry]) => ({ stanza: nome, x0: W(nome, x0, 0).x, x1: W(nome, x1, 0).x, y0: W(nome, 0, y0).y, y1: W(nome, 0, y1).y,
  rientro: { x: W(nome, rx, 0).x + T / 2, y: W(nome, 0, ry).y } });
const TRATTI = [
  tratto('escaleras', [0, 7, 40, 32], [3, 32]),   // 1: la scalinata coi vetri e il pozzo a zig-zag (si riparte in fondo alla scalinata)
  tratto('escaleras', [0, -8, 40, 7], [11, 7]),   // 2: i tetti, la reja della terrazza, il sentiero (si riparte sul tetto di sopra)
];

export const LIVELLO = {
  id: 'laspalmas', nome: 'Las Palmas', arrivo: 'AEROPUERTO JMC', riepilogo: true,   // (il titolo del riepilogo: niente maiuscole accentate)
  scenaFinale: 'decollo',                        // all'arrivo (stanza 12) la scena dell'aereo che decolla, poi il riepilogo; niente prossimo: Roma non c'è ancora
  stanze: [...STANZE, ...STANZE_ALTO],
  quotaMuri: px(1),
  vita: 4,                                       // (si arriva con la vita che si ha: la porta la partita)
  poteri: { dash: true, doppio: false },         // la giacca del sarto; il doppio salto lo danno le alpargatas della silletera
  tratti: [...TRATTI, ...(ALTO.TRATTI_ALTO || [])],
  trovati: { arepa: true, flash: true },         // le arepas (al sarto ne ha date due per la giacca) e la macchinetta: Vito le ha già
  giacca: true,
  spine: 'rovi',                                 // le spine del livello: i rovi della mora de Castilla
  fondali,
  fintiDipinti: true,                            // i muri finti li dipinge la stanza (sono case del barrio, non mattoni di muri.js)
  sera: { tappe: SERA_TAPPE },
  rifSfondo,
  luci: [...LUCI, ...(EXTRA.luci || [])],
  // la GN senza benzina all'inizio (arrivando dalla Guayabal, o cominciando il livello), poi la garrucha
  meccanismi: [
    creaBenzina({ x0: px(BX) - 60, x: GN.x, y: GN.y, scena: true }),
    creaGarrucha({ x0: garr.x + px(18), x1: garr.x + px(53), y: garr.y + px(18), cavo: garr.y + px(10) + 4, largo: 32, vel: 40, sosta: 1.4 }),
    ...(EXTRA.meccanismi || []),
  ],
  // davanti alla GN parcheggiata, ↑: si torna alla Guayabal (in discesa, anche senza benzina); dalla Guayabal si arriva qui
  uscite: [{ x: GN.x, y: GN.y, livello: 'guayabal' }],
  arrivi: { guayabal: { x: GN.x + 13, y: GN.y, dir: 1 } },
  musica: 'carrilera',                           // la radio della fonda, e lontano dai musicanti
  musicanti: ['pasillo', ...(EXTRA.musicanti || [])],   // il trío de cuerdas fuori dalla finca; poi quelli delle stanze in cima
  meteoStanze: { fonda: 'sereno', escaleras: 'sereno', invernaderos: 'nuvoloso', silletera: 'nuvoloso', terrazas: 'nuvoloso', garrucha: 'nuvoloso', ...(EXTRA.meteoStanze || {}) },
  quiete: [...(EXTRA.quiete || [])],
  panchine: [...(EXTRA.panchine || [])],
  personaggi: [
    { tipo: 'silletera', ...W('silletera', 27, 18), x: W('silletera', 27, 18).x + 4 },
    ...(EXTRA.personaggi || []),
  ],
  uccelli: [...(EXTRA.uccelli || [])],
  cartelli: [...(EXTRA.cartelli || [])],
  graffiti: [...(EXTRA.graffiti || [])],
  primoPiano: [
    { pianta: 'banano', x: W('fonda', 2, 0).x, y: W('fonda', 0, 2).y, ancora: 'alto', scala: 0.6, gradi: 174 },
    { pianta: 'felce', x: W('escaleras', 36, 0).x, y: W('escaleras', 0, 46).y + 6, ancora: 'basso', scala: 0.5 },
    { pianta: 'heliconia', x: W('invernaderos', 34, 0).x, y: W('invernaderos', 0, 30).y + 10, ancora: 'basso', scala: 0.5 },
    { pianta: 'buganvilla', x: W('silletera', 40, 0).x, y: W('silletera', 0, 1).y, ancora: 'alto', scala: 0.7 },
    { pianta: 'felce', x: W('terrazas', 6, 0).x, y: W('terrazas', 0, 46).y + 8, ancora: 'basso', scala: 0.55 },
    { pianta: 'banano2', x: W('garrucha', 66, 0).x, y: W('garrucha', 0, 30).y + 12, ancora: 'basso', scala: 0.5 },
    ...(EXTRA.primoPiano || []),
  ],
};
