# Livello 4 · Las Palmas (a piedi, in salita) — APPROVATO (utente, 2026-11-29)

L'ultimo livello a Medellín. **Platform puro**, come il livello 1 ma tutto in salita: niente corse sui tetti, niente
moto. Si sale la montagna a est della città lungo la Avenida Las Palmas, fino all'**Alto de Las Palmas** (2512 m) e
giù verso l'aeroporto José María Córdova; poi la scena dell'aereo che decolla, e Roma.
**In questo livello si sblocca il doppio salto** (utente, 2026-11-29). Niente livello El Poblado: si arriva qui dalla
Guayabal (la fuga finisce sotto il cartello LAS PALMAS / AEROPUERTO JMC).

## Il tempo: dal pomeriggio alla notte, salendo
Si parte nel tardo pomeriggio; salendo il sole tramonta dietro la cordigliera di fronte (si guarda a ovest: la cresta
nera contro il cielo arancio e salmone, i cumuli rosa), e verso la cima è sera: **si accendono le luci della città**
giù nella valle. In cima la **nebbia** dell'Alto. Lo sfondo resta quello approvato (le Ande e la città), inquadrato
come per strada, coi colori del tramonto (`arte/sfondo.js` ha già i cieli dell'ovest e dell'oro); di notte le luci.

## Come Vito lascia la moto
**Proposta:** all'inizio la GN tossisce e si spegne: **senza benzina** (la lancetta a zero). Vito la parcheggia al
parqueadero della prima fonda, sotto la tettoia, e prosegue a piedi su per la scorciatoia del barrio.

## Il doppio salto
**Proposta:** a metà della salita, nella vereda di Santa Elena (dove vivono i **silleteros** della Feria de las Flores),
una silletera anziana regala a Vito un paio di **alpargatas** (le espadrillas di fique tradizionali): leggere come i
fiori. Da lì, **spazio premuto in aria = il secondo salto** (lo spazio in aria adesso è libero: il tuffo è ↓). La scheda
dell'oggetto nuovo spiega il tasto e cosa fa. Le stanze dopo sono pensate per il doppio salto (e lo combinano col dash,
il salto dal muro e il tuffo).

## Le stanze (~12, stile Celeste, quasi tutte verticali)
1. **La fonda del pie de la loma** — la GN senza benzina, il parqueadero, la fonda con le arepas de chócolo
   (+vita) e i primi salti: tetti, tanques, rejas (il riscaldamento).
2. **Las escaleras del barrio** — le scalinate di cemento tra le case appese alla montagna, ringhiere, panni stesi,
   balconi; i salti dal muro tra le case.
3. **Los invernaderos** — le serre dei fiori sui pendii: telai di legno e plastica (ci si sta sopra; la plastica tesa
   fa rimbalzare col tuffo), file di crisantemi e astromelie. *Musicanti 1: un trío de cuerdas fuori da una finca.*
4. **La silletera** — la casa dei silleteros, le silletas appoggiate al muro: le **alpargatas**, il doppio salto.
5. **Las terrazas de flores** — terrazze di fiori una sopra l'altra: il doppio salto da imparare (prima facile, poi
   lungo, poi doppio salto + salto dal muro).
6. **La garrucha** — il carrello a cavo dei contadini che attraversa il burrone (una piattaforma che va e viene): ci si
   salta sopra, e si scende al momento giusto.
7. **El bosque** — il bosco di nebbia: palmas de cera, yarumos ed eucalipti, tronchi e rami, muschio; i rovi di **mora de Castilla** (le spine di questo
   livello: verdi e rosse, si leggono subito); un ruscello.
8. **Las curvas** — i tornanti della strada: si sale tagliando dritto, da un tornante all'altro, sui muri di
   contenimento, i guardrail, i cartelli; le moto parcheggiate al mirador. *Musicanti 2: una trova paisa (due
   trovadores che improvvisano) al mirador.*
9. **El mirador** — il momento della vista: il tramonto sulla città, le luci che si accendono; il chiosco degli
   obleas e del canelazo; la GoGoldBar sopra il tetto del chiosco, in un posto difficile.
10. **La neblina** — la nebbia dell'Alto: si vede meno lontano (ma mai un pericolo invisibile: le piattaforme e le
    spine restano sempre leggibili vicino a Vito); rocce che si sbriciolano se ci si sta troppo (come in Celeste).
11. **El Alto de Las Palmas** — il vento della cresta (raffiche telegrafate dalle foglie e dall'erba che si piegano:
    spingono di lato), il cartello verde ALTO DE LAS PALMAS 2512 m. *Musicanti 3: una parranda in una fonda col
    fuoco acceso.*
12. **La bajada al aeropuerto** — dall'altra parte: l'altopiano di Rionegro, le luci dell'aeroporto, la recinzione e
    il terminal. L'arrivo → la scena del decollo → Roma.

**GoGoldBar:** 4, ben nascoste (dietro un muro finto nel barrio, sopra una serra, sopra il chiosco del mirador, nella
nebbia). **Durata:** 8–10 minuti. **Vita di partenza:** quella con cui si arriva.

## Pericoli
Le spine (i rovi), il vuoto, le rocce che si sbriciolano, il vento, la garrucha da prendere al volo. **Uccelli:** pochi
e facili, **solo pericos** (deciso), nei punti aperti, coi tempi più lenti già decisi. Le regole di sempre: niente piattaforme astratte (tutto è una cosa vera della montagna), niente che galleggia,
pericoli chiari, Vito non parla.

## Deciso (utente, 2026-11-29)
- La GN resta **senza benzina** alla prima fonda e Vito la parcheggia lì.
- Il doppio salto: le **alpargatas** della silletera di Santa Elena.
- Uccelli: pochi e facili, **solo pericos**.

## Costruito: le stanze 1-6 e il motore del livello (livelli/laspalmas.js)
Le stanze in cima (7-12) sono in `livelli/laspalmas-alto.js` (`STANZE_ALTO`, `LIVELLO_ALTO`, `SERA_ALTO`) e
`arte/laspalmas-alto.js` (`ARTE_ALTO`): vedi «Stanze 7–12» in fondo. Gli alberi di sfondo di qui sono eucaliptos, aguacates e
**palmas de cera** (`palmaCera` di arte/laspalmas-alto.js): niente pini nel livello 4 (utente, 2026-11-30).

**Dove stanno.** Il gruppo delle stanze basse è tutto relativo a `BX = 0, BY = 210` (tile): si sposta in blocco.
`USCITA_BASSO: x=368, riga=133` (tile assolute, cioè `x = BX + 368`, `riga = BY - 77`): la stanza 6 finisce alla colonna 367 e
la sponda di là esce dal bordo destro col pavimento alla riga 133 (la prima riga piena; Vito ci sta sopra a y = 133·8 px),
con almeno tre righe d'aria libera sopra. La stanza 7 entra dal bordo sinistro su una sporgenza a quella riga (il gruppo in
cima sta in `OX = 368, OY = 0`). `BY = 210` fa il mondo compatto: le stanze più alte (l'Alto e la bajada) stanno a y = 0.
`livelli/laspalmas.js` esporta anche `USCITA_BASSO`, `BX`, `BY`.

| # | Stanza (nome) | Tile (x, y, w, h rel. a BX, BY) | Cosa c'è |
|---|---|---|---|
| 1 | **fonda** | 0, 0, 64, 23 | la strada col cartello verde LAS PALMAS / AEROPUERTO JMC e il lampione; la GN senza benzina si ferma sotto la tettoia di lamiera della FONDA LA LOMA (le arepas de chócolo sulla griglia: +1 vita, tornano dopo un po'); il riscaldamento sui tetti: la tettoia, la casa bassa col tanque nero, il balconcino con la reja, la casa alta, su sul muro di pietra della montagna. Dietro: il barrio che si arrampica sulla collina |
| 2 | **escaleras** | 64, -23, 40, 46 | la scalinata di cemento (sei gradini) sotto la casa a sbalzo, poi il pozzo tra la casa a sbalzo e quella di fronte (salto tra i muri), i tetti, il sentiero con la Virgen. **GoGoldBar 1** (`ritorno_laspalmas_escaleras`): un tratto del muro della casa a sbalzo lungo il pozzo è finto (non ci si aggrappa: l'indizio), dentro la nicchia. Un perico sopra i tetti |
| 3 | **invernaderos** | 104, -43, 72, 30 | tre serre (telai di legno, la plastica tesa: ci si sta sopra, col tuffo rimbalza; dentro le file di crisantemi e astromelie, la tenda arrotolata); la FINCA EL ROSAL col corredor e, fuori, il **trío de cuerdas (musicanti 1, stile pasillo)**; le terrazze coi muretti di pietra. **GoGoldBar 2** (`ritorno_laspalmas_invernaderos`): posata sul ramo alto dell'eucalipto accanto alla serra grande (il ramo, di legno, sporge sopra la serra; il tronco scende fino alla terrazza): dal tetto della serra ci vuole il doppio salto, quindi si torna qui dalla silletera. Un perico sopra le serre |
| 4 | **silletera** | 176, -44, 48, 23 | la casa dei SILLETEROS DE SANTA ELENA (bahareque, tegole, la chambrana colorata, le silletas appoggiate al muro, le ortensie, un buñuelo sul tavolino); la **silletera** sul sentiero: il colloquio (ITA/ESP) e le **alpargatas** (la scheda); subito il muro liscio della terrazza, 9 righe: il primo doppio salto |
| 5 | **terrazas** | 224, -76, 72, 46 | le terrazze di fiori coi muri: facile (un muro liscio di 9), lungo (il fosso coi rovi di mora), tra i muri (il tronco dell'eucalipto e il muro di pietra della terrazza, in cima il doppio salto per scavalcarlo), un altro fosso coi rovi, su fino al sentiero. Un perico nell'aperto |
| 6 | **garrucha** | 296, -90, 72, 30 | il burrone col torrente in fondo e la vista sulla città al tramonto; le torrette di legno, il cavo, il cesto della garrucha che va e viene (`entita/garrucha.js`, un piano mobile come i tetti dei veicoli del livello 2); si sale dal pontile, si attraversa, si salta sulla sponda di là (più alta, coi rovi che pendono dal ciglio). Un perico sopra il burrone |

**Il doppio salto** (`entita/vito.js`, la regola esatta: le stanze in cima la usano così).
- *Quando parte*: spazio premuto in aria negli ultimi 0,05 s, con `poteri.doppio` (le alpargatas) e il doppio salto ancora
  da usare (`v.doppio`). Prima hanno la precedenza, nell'ordine: giù+salto su una piattaforma (si scende), il salto da terra
  col coyote (0,09 s dopo essersi staccati), il salto dal muro (scivolando, o 0,08 s dopo). Non parte: durante il dash;
  nel tuffo (`v.tuffo`); cadendo a un passo da terra (quanto si cade in 0,12 s più 3 px). In questi casi lo spazio resta
  nel buffer (0,12 s): nel tuffo, atterrando su una cosa elastica col salto tenuto si rimbalza alti (come s'impara nel
  livello 1), su terra ferma diventa un salto normale.
- *Cosa fa*: `vy = -262` (`PARAMETRI.doppio`: ~38 px; col primo salto ~85 px in tutto, ~10 tile), si può tagliare
  lasciando lo spazio come un salto normale; si gira dalla parte tenuta; la capriola in avanti (`v.giroDoppio`, 0,3 s), il
  fruscio, lo sbuffo di petali (evento `doppio`). Uno solo per volta in aria.
- *Quando torna* (`v.doppio = true`): a terra; scivolando su un muro; a ogni rimbalzo (il tuffo su una cosa elastica o su una
  testa, i teloni del livello 1, il trampolino). **Il dash non lo ridà** (né quando parte né quando finisce: come le ali di
  Hollow Knight).
- Nell'HUD la casella delle alpargatas col tasto SPAZIO / ESPACIO (A sul pad), spenta in aria quando è già usato.
  `poteri.doppio` passa da un livello all'altro come il dash. La scheda: ALPARGATAS, [SPAZIO] IN ARIA, "un secondo salto,
  leggero come i fiori. Uno per volta: torna a terra, sui muri, rimbalzando".
- *Muro liscio* (`P`, motore/mondo.js): pieno ma non ci si aggrappa (intonaco bianco con la fascia azzurra e i fiori
  dipinti). Serve dove ci vuole proprio il doppio salto: un muro solo, se ci si aggrappa, si scala saltando dal muro e
  tornandoci, quindi un muro alto da solo non basta.

**L'ora del giorno** (`motore/sera.js`): `SERA = { k, tramonto, notte, luci, nebbia }`, da leggere ovunque. `k` viene
dall'altezza di Vito (`LIVELLO.sera.tappe = [[y px, k], ...]`), non torna mai indietro e si muove piano: 0 alla fonda (tardo
pomeriggio), 0.2 ai invernaderos (il sole d'oro), 0.3-0.45 dalla silletera alla garrucha (il tramonto: il sole dietro la
cordigliera di fronte, la cresta nera col filo arancio, i cumuli rosa), poi le tappe delle stanze in cima (`SERA_ALTO`: 0.5
in cima al bosco, 0.62 alla piazzola del mirador, 0.86 in cima alla neblina, 0.97 sull'Alto) fino alla cima della stanza più
alta di STANZE_ALTO (meno 10 tile) dove `k = 1` (notte). `tramonto` è il picco dei colori (k ≈ 0.38), `notte` cresce da k 0.45,
`luci` (le finestre della città e dei barrios) da k 0.5 a 0.8. `nebbia` la scrive la nebbia della neblina e dell'Alto
(arte/nebbia.js: 1 nella neblina, 0.3 sull'Alto, 0 altrove, cambia piano). `fissaSera(k)` la fissa (test, foto). Lo sfondo approvato non si ridipinge: `arte/sfondo.js` mette sopra il
cielo del giorno i cieli della sera (oro, tramonto in controluce, imbrunire, notte con le stelle), vela ogni fascia delle Ande
col colore dell'ora e ci aggiunge il filo di luce sulla cresta; le luci della città (`disegnaLuciSera`) sono puntini caldi
sulle finestre della città e dei barrios e sulle comunas dipinte sui pendii delle Ande vicine, sopra tutto (anche sopra la
tinta della notte) tranne dove il livello le copre e dove ci sono Vito, la gente e i musicanti (le loro sagome:
`Entita.daNonCoprire`). Come le luci vere viste da lontano attraverso l'aria, tremolano e sono un filo più basse (utente,
2026-11-30): ogni luce sta in uno di sei gruppi sparsi, ognuno col suo respiro irregolare e ogni tanto un calo veloce, più
forte per le luci più lontane (le comunas delle Ande lontane, la città) che per i barrios vicini. Con la sera le nuvolette di chi parla si disegnano dopo la tinta (restano bianche). Il gioco (`tingiSera` in gioco.js) tinge tutto col colore dell'ora
(moltiplicato) e poi accende `LIVELLO.luci`. Lo sfondo resta inquadrato come per strada anche salendo (`LIVELLO.rifSfondo`,
con un filo di parallasse); sopra la garrucha la città scende di più (dal mirador e dall'Alto la si guarda dall'alto,
con le Ande di fronte): gli strati scendono soltanto, il loro bordo di sotto non entra mai.

**L'interfaccia per le stanze in cima** (7-12).
- `livelli/laspalmas-alto.js` (importato con `import * as`: quel che manca non dà errore) esporta:
  - `STANZE_ALTO` — un array di `stanza(nome, x, y, w, h, f)` (motore/stanze.js) in **tile assolute del mondo**; si
    aggiunge alle stanze 1-6. La stanza 7 entra dal bordo sinistro alla colonna `USCITA_BASSO.x` con una sporgenza il cui
    pavimento è alla riga `USCITA_BASSO.riga` (si importa da `./laspalmas.js`). L'arrivo (`F`) sta nella stanza 12.
  - `LIVELLO_ALTO` (facoltativo) — un oggetto; queste chiavi si sommano a quelle del livello, le altre si ignorano:
    `musicanti` (gli stili, in ordine, dopo il `pasillo` della stanza 3: i musicanti si contano da sinistra, per x),
    `personaggi`, `uccelli` (in tile, come nel livello 1: `{ tipo: 'perico', x, y, raggio }`), `cartelli`, `graffiti`,
    `primoPiano`, `luci`, `meccanismi`, `meteoStanze` (`{ nomeStanza: 'sereno' | 'nuvoloso' | 'pioggia' }`), `panchine`,
    `quiete`.
- `arte/laspalmas-alto.js` esporta `ARTE_ALTO = { nomeStanza: f | { disegna, dietro, sopra } }`. `f(ctx, r, m)` (= `disegna`)
  dipinge la stanza prima del contorno automatico: `r = { x0, y0, x1, y1 }` è il rettangolo della stanza in px (il disegno è
  ritagliato lì), `m` il mondo (`m.codice(cx, cy)`, `m.tipo`, `m.eFinto`, …). `dietro` = quel che si vede dentro i muri finti,
  `sopra` = i fili sottili (senza contorno, dietro a quel che c'è già). Per una stanza senza voce, o per dipingere i pieni dalla
  propria funzione: `dipingiTerreno(ctx, r, m)` da `arte/laspalmas.js` (la terra T, la roccia K, il muro liscio P, il cemento
  S, l'asfalto A, il legno j, la lamiera e, la plastica i, col contorno scuro). I `&` li dipinge la stanza.
- `LIVELLO.meccanismi` (gioco.js): un array di `crea(g)`, chiamate una volta al caricamento, con `g = { mondo, vito, input,
  audio, ambiente, ev, cam, STANZE, polvere, scintille, avvisa, particelle, lingotti, LIVELLO, DA, FERMO, stanza (getter),
  tempo (getter), ferisci, rimettiCamera }`. Ognuna restituisce un oggetto con, a piacere:
  - `aggiorna(dt)`: a ogni tick di gioco, prima di Vito (non durante i passaggi di stanza, i colloqui, le schede, il volo da
    investito, né dopo l'arrivo: con `finito` i meccanismi si fermano); `true` = in questo tick Vito lo muove lui (la fisica di
    Vito non gira);
  - `disegna(ctx, v, t)`: dopo il livello e il traffico, prima della gente, degli uccelli e di Vito (`v` = la camera: sullo
    schermo `x - v.x`, `y - v.y`);
  - `disegnaSopra(ctx, v, t)`: dopo Vito e le particelle, prima delle piante davanti e della luce della sera;
  - `disegnaLuce(ctx, v, t)`: dopo la luce della sera e `LIVELLO.luci` (quel che fa luce da sé e non va scurito: le fiamme,
    le lucciole, le lampadine che lampeggiano);
  - `hud(ctx, v, t)`: sopra l'HUD, in coordinate di schermo;
  - `nascondiVito()`: `true` = Vito lo disegna il meccanismo.
  Un piano mobile: `{ x0, x1, y, vx, elastico }` dentro `g.mondo.piani`, aggiornato a ogni tick (come entita/garrucha.js).
  Suoni: niente anelli che restano accesi; se se ne aggiunge uno, va spento quando c'è `finito` (la scena del decollo
  zittisce musicanti, radio, rumori del posto, il vento della cresta e moto).
- `LIVELLO.luci`: `{ x, y, r, col: 'rgba(r,g,b,A)', punto, w, h, fuoco }` in px del mondo (`A` = l'alfa; `r` l'alone; `punto`
  il colore del pixel acceso, `w × h`; `fuoco` = tremola), accese con `SERA.luci`. Vanno messe dove c'è davvero la lampadina o
  la finestra dipinta.
- I codici dei tile del livello: `T K P S A &` (pieni dipinti dal livello), `j e i r` (piani), `^` (rovi), `% G` (muro finto e
  GoGoldBar dentro), `g c y b o` (GoGoldBar, musicanti, arepa de chócolo, buñuelo, perico); `R` (roccia che si sbriciola) è
  già pieno in motore/mondo.js e lo fa chi fa la stanza 10. Il livello ha `fintiDipinti: true`, `spine: 'rovi'`,
  `quotaMuri: 8`.

**I meccanismi di qui**: `creaBenzina` (entita/benzina.js: la GN che arriva tossendo, si ferma sotto la tettoia, il
quadrante della benzina con la lancetta sulla E e la spia rossa, Vito scende; il salto salta la scena) e `creaGarrucha`
(entita/garrucha.js: il cesto, piano mobile, che va e viene sul cavo; le ringhiere basse alle due testate sono piene e vanno
col cesto: da dentro non si cade, da fuori ci si sale con un saltello). Mentre un meccanismo muove Vito (`aggiorna` → `true`:
la GN che arriva) le cose col ↑ (le uscite, le porte, le panchine) sono spente: niente ritorno alla Guayabal durante la scena.

**Altro.** Si arriva con la vita e gli oggetti che si hanno (la partita); `arrivi.guayabal` è sotto la tettoia (dopo la scena
della GN); davanti alla GN parcheggiata, ↑: si torna alla Guayabal (in discesa va anche senza benzina; il livello 3 ha
`prossimo: 'laspalmas'` e `arrivi.laspalmas`: in sella alla chirimía). La radio della fonda (carrilera) suona lontano dai musicanti. Il tempo:
sereno alla fonda e alle escaleras, poi i cumuli (che al tramonto diventano rosa). Uccelli: quattro pericos, uno per stanza
nell'aperto (2, 3, 5, 6). Le spine sono i rovi di mora (più spine bianche in cima, le more scure).

**La fine del livello** (coordinatore, 2026-11-30): `riepilogo: true, scenaFinale: 'decollo'`, niente `prossimo` (Roma non c'è
ancora): all'arrivo (la `F` nella stanza 12) gioco.js chiama la scena dell'aereo che decolla (scena/decollo.js) e poi il
riepilogo col titolo `arrivo: 'AEROPUERTO JMC'` (senza maiuscole accentate: il font non le ha). Suoni nuovi che si ripetono:
nessuno (la carrucola della garrucha cigola a colpi singoli e solo mentre il gioco va: con `finito` i meccanismi si fermano).
## Stanze 7–12 (come costruite)
Le stanze della parte alta stanno in `livelli/laspalmas-alto.js` (un blocco per stanza: la pianta e il suo contorno), dipinte da
`arte/laspalmas-alto.js`, e sono attaccate al livello con l'interfaccia qui sopra (vedi «Come sono attaccate», in fondo).
Si provano nel livello vero (`?livello=laspalmas`); i test mettono Vito in una stanza con `PARTENZE_ALTO`.

1. **El bosque** (48×46) — il bosco di nebbia. Si entra in basso a sinistra sul sentiero (riga 41: `INGRESSO_ALTO`), sotto la
   scarpata con le radici. Il ruscello coi sassi, attraversato da una palma de cera caduta; i primi rovi di mora ai piedi del
   **yarumo** grande (il Cecropia antioqueño: il fusto bianco ad anelli, i rami a candelabro con le grandi foglie palmate, verde
   scuro sopra e argento sotto). I suoi tre piani di foglie (il tronco è dietro: ci si passa davanti), uno ogni sette righe: doppi
   salti. Dal piano più alto un doppio salto a sinistra sul masso muschioso che sporge dalla scarpata (sotto si stringe dentro la
   terra), e su per la scarpata coi salti dal muro fino all'eucalipto caduto, incastrato da una parte all'altra sotto il
   terrapieno della strada: ci si corre sopra tra i rovi che pendono dal terrapieno e quelli cresciuti sul tronco (un saltello, non
   di più). In fondo il muro della alcantarilla, col tubo da cui esce la cascatella del ruscello; dal muro un doppio salto e si è
   sulla prima curva. La parete di roccia a destra è tutta coperta di rovi (non è una scorciatoia). Il bosco chiude tutto: le
   chiome tonde e gonfie del bosco di nebbia a file su per la montagna (robles de tierra fría, encenillos, sietecueros coi fiori
   viola), le **palmas de cera** che salgono altissime sopra le chiome, le felci arboree, un eucalipto, i raggi del sole del
   pomeriggio; la valle non si vede, la si vede uscendo. Le lucciole. Niente pini in tutto il livello 4 (utente, 2026-11-30).
2. **Las curvas** (56×46) — i tornanti visti dalla valle: quattro tratti di strada tagliati nella montagna (l'asfalto, la riga
   bianca, il guard-rail). Sotto ogni curva il suo muro di contenimento continua giù, poi il riempimento di terra e d'erba scende
   fino alla curva di sotto: niente lastre appese, la montagna sta dietro dappertutto e il cielo resta solo sopra la piazzola,
   dove salgono le palmas de cera da dietro il pendio.
   Il muro dietro è velato (ci si cammina davanti); le cose piene hanno il contorno scuro in cima e ai lati, sotto solo il giunto. Si sale a zig-zag: il cartello giallo della curva (frecce nere) fino alla 2ª,
   l'animita della Virgen del Carmen (il tettuccio di tegole) fino alla 3ª, il derrumbe che si è mangiato un pezzo della 3ª proprio
   sotto la piazzola (non c'è posto per saltarlo: col dash; o, dalla 2ª curva, su dritti dal buco col doppio salto), il cartello del
   limite (30) fino alla piazzola. Barriera bianca e arancio, il rombo giallo, i coni. In cima la piazzola del mirador: le moto
   parcheggiate e la **trova paisa** (musicanti 2: due trovadores con la ruana che si alternano, la chitarra in mezzo). Un perico.
3. **El mirador** (64×23) — la vista: il marciapiede, il chiosco di legno verde col tetto di lamiera rossa e le lampadine, la
   venditrice, la pentola del canelazo che fuma; il balcone d'acciaio sospeso sul vuoto con la ringhiera e il cannocchiale a
   gettone, retto da una travatura d'acciaio murata nel marciapiede e nella roccia: sotto si vede la città (lo sfondo approvato, com'è). I tre lampioni si accendono uno dopo l'altro quando arriva Vito
   (prima tremolano). **GoGoldBar 1**: in cima all'insegna OBLEAS · CANELAZO, sopra il tetto del chiosco: un doppio salto preciso dal
   bordo del tetto (in cima si arriva 5 px sopra l'insegna) o un salto dal muro sul fianco dell'insegna. A destra le rocce salgono
   verso la nebbia. Un perico.
4. **La neblina** (44×46) — niente sporge per aria: le rocce che si sbriciolano sono le teste degli aghi di roccia che salgono dal
   fondo del burrone (gli aghi sono dietro, velati di nebbia, e ci si passa davanti come davanti al tronco del yarumo del bosco: la
   testa si crepa e cade, l'ago resta); la sporgenza a sinistra e le due cenge a destra si stringono sotto dentro la parete.
   La nebbia dell'Alto (`arte/nebbia.js`): un velo a pixel di 2 col retino, coi banchi che scorrono, che si apre attorno a
   Vito: entro 64 px niente nebbia (le piattaforme, le rocce e le spine lì vicino si vedono come senza), poi si infittisce fino
   a 150 px. Le **rocce che si sbriciolano** (`entita/sbriciola.js`, i tile `R`): più chiare, con le crepe e i
   sassolini sotto; salendoci (o scivolandoci contro) tremano 0,6 s (si scuotono, le crepe si aprono, polvere, scricchiolio), poi
   cadono a pezzi; tornano dopo 2,4 s. Il punto sicuro non si segna mai su di loro. Il percorso: dal ripiano d'ingresso tre salti di
   fila sulle rocce sopra il burrone fino al pinnacolo; su a zig-zag (due rocce, la sporgenza della parete, due rocce) fino alla
   cengia sotto la cresta; un doppio salto e si sbuca sull'Alto. **GoGoldBar 2**: giù in fondo, su una cengia della parete di
   destra, nascosta nella nebbia (ogni tanto luccica attraverso il velo); si risale col salto dal muro. Dietro, le creste una
   dietro l'altra e le palmas de cera che ne spuntano dalla nebbia; felci e sietecueros viola sulle cenge.
5. **El Alto de Las Palmas** (96×23) — la cresta, di notte. Si sbuca accanto al cartello verde ALTO DE LAS PALMAS 2512 M (ci si
   sale sopra). Il **vento** (`motore/vento.js`): tre zone, ognuna sfasata e col suo verso (la bandiera di Colombia dice da dove
   viene), a cicli di calma 2,4 s, avviso 1,1 s (l'erba comincia a piegarsi e a tremare, partono le prime foglie, la bandiera si
   alza, il fischio sale) e raffica 1,7 s (l'erba si stende, foglie e righe bianche, la bandiera sbatte: spinge Vito di lato,
   tutta in aria, metà a terra, quasi niente accovacciati). Il fosso da saltare con la calma (la raffica spinge indietro), i pali
   del recinto sopra i rovi (la raffica spinge avanti, giù dai pali: non ci si ferma), l'ultimo fosso. In mezzo la **fonda** (muri
   bianchi, zoccolo e porte rosse, il balcone coi gerani, le tegole, il comignolo che fuma, FONDA EL ALTO) col fogón acceso davanti
   e la **parranda** (musicanti 3: la fisarmonica con la ruana rossa, la chitarra seduta, la guacharaca che canta). Un velo di
   nebbia leggero.
6. **La bajada al aeropuerto** (64×34) — dall'altra parte, di notte: la terrazza della finca dei fiori con la serra accesa (i
   crisantemi fioriscono con la luce), la quebrada coi rovi in fondo e un'altra serra in mezzo (col tuffo sulla plastica tesa si
   rimbalza fino al pascolo), le vacche che dormono, la recinzione dell'aeroporto col filo spinato, il lampione e il cancello
   aperto, coi pilastri che reggono l'insegna AEROPUERTO JMC: l'**arrivo** `F`. Dietro, l'altopiano di Rionegro, i filari di eucalipti, il terminal con le volte a
   botte e le vetrate accese, la torre di controllo col faro verde e bianco, le luci della pista, un aereo che arriva.

**La musica nuova** (`motore/musica.js`): `trova` (a 112 in re: la chitarra col bordón e il rasgueo, due voci sintetizzate che si
alternano a strofe sulla stessa tonada, il requinto tra una strofa e l'altra) e `parrandera` (a 136 in la: la fisarmonica a terze,
la chitarra in levare, il basso, guacharaca e maracas). Le bande in `sprite/musicanti.js`. Il soffio del vento in
`motore/ambiente.js` (`vento(vol)`).

**Come sono attaccate** (`livelli/laspalmas.js` le prende con `import * as ALTO`):
- **Dove.** Il gruppo sta in `OX = 368, OY = 0` (tile): la stanza 7 comincia alla colonna `USCITA_BASSO.x` col ripiano
  d'ingresso alla sua riga 41 (`INGRESSO_ALTO`), cioè alla riga `USCITA_BASSO.riga` (133); sopra il ripiano quattro righe d'aria
  (la scarpata del bosco finisce alla riga 36). Il mondo è compatto: l'Alto e la bajada stanno a y = 0. Gli ingombri (tile
  assolute): il bosco x 368-415, y 92-137 (la più bassa, a sinistra: la garrucha finisce alla colonna 367); las curvas 368-423,
  46-91; il mirador 424-487, 46-68; la neblina 488-531, 23-68; l'Alto 488-583, 0-22; la bajada 584-647, 0-33. Nessuna si
  sovrappone a un'altra (le stanze basse stanno tutte a x < 368).
- **`LIVELLO_ALTO`**: `musicanti` (`['trova', 'parrandera']`: da sinistra, dopo il pasillo della stanza 3), `uccelli` (i due
  pericos), `primoPiano` (le felci davanti), `luci` (`luciAlto`: le teste e le pozze dei lampioni del mirador, la lampada del
  chiosco, il fuoco e le finestre della fonda dell'Alto, le serre, il lampione del cancello, le vetrate del terminal, le luci
  della pista, il faro della torre), `meccanismi` (le rocce che si sbriciolano, `entita/sbriciola.js`; il vento della cresta,
  `motore/vento.js`; le cose vive di ogni stanza, `VIVO_ALTO` di arte/laspalmas-alto.js; la nebbia, `arte/nebbia.js`),
  `meteoStanze`. I lampioni del mirador e il faro si accendono e si spengono cambiando le loro voci di `luci`.
- **`ARTE_ALTO[nome] = { disegna, sopra }`**: `disegna` la stanza (prima del contorno), `sopra` lo sfondo vicino (le chiome, le
  creste, le palme, dietro a quel che c'è già). Lo sfondo approvato non si tocca: si vede attraverso.
- **`SERA_ALTO`**: le tappe dell'ora (motore/sera.js) di queste stanze, messe tra quella della garrucha e la notte in cima.
- **Il gancio `disegnaLuce(ctx, v, t)`** dei meccanismi (gioco.js): dopo la luce della sera e `LIVELLO.luci`, per quel che fa
  luce da sé e di notte non va scurito (le lucciole del bosco, le lampadine del chiosco, il fuoco del fogón, le luci
  dell'aereo e del terminal).
- `g.ambiente` (il soffio del vento, `ambiente.vento(vol)`) e `g.lingotti` (la nebbia lascia luccicare la GoGoldBar della
  neblina) sono nel contesto dei meccanismi. Il soffio tace da solo quando il gioco si ferma, e `avviaDecollo` lo zittisce;
  si sente avvicinandosi alle zone del vento, anche in verticale (giù nella neblina no). La spinta (`soffia` di
  motore/vento.js, la usa anche l'esploratore) sposta Vito di lato e basta: in aria resta in aria (niente doppio salto gratis
  passando attraverso i pali del recinto).
- Le spine sono quelle del livello (`spine: 'rovi'`); `quotaMuri` è quello del livello (8 px: la riga più alta del mondo).
