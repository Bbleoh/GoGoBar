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
7. **El bosque** — pini ed eucalipti, tronchi e rami, muschio; i rovi di **mora de Castilla** (le spine di questo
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
Le stanze in cima (7-12) le fa un altro ramo in `livelli/laspalmas-alto.js` (`STANZE_ALTO`) e `arte/laspalmas-alto.js`
(`ARTE_ALTO`); qui ci sono dei segnaposto vuoti.

**Dove stanno.** Il gruppo delle stanze basse è tutto relativo a `BX = 0, BY = 250` (tile): si sposta in blocco.
`USCITA_BASSO: x=368, riga=173` (tile assolute, cioè `x = BX + 368`, `riga = BY - 77`): la stanza 6 finisce alla colonna 367 e
la sponda di là esce dal bordo destro col pavimento alla riga 173 (la prima riga piena; Vito ci sta sopra a y = 173·8 px),
con almeno tre righe d'aria libera sopra. La stanza 7 entra dal bordo sinistro su una sporgenza a quella riga.
`livelli/laspalmas.js` esporta anche `USCITA_BASSO`, `BX`, `BY`.

| # | Stanza (nome) | Tile (x, y, w, h rel. a BX, BY) | Cosa c'è |
|---|---|---|---|
| 1 | **fonda** | 0, 0, 64, 23 | la strada col cartello verde LAS PALMAS / AEROPUERTO JMC e il lampione; la GN senza benzina si ferma sotto la tettoia di lamiera della FONDA LA LOMA (le arepas de chócolo sulla griglia: +1 vita, tornano dopo un po'); il riscaldamento sui tetti: la tettoia, la casa bassa col tanque nero, il balconcino con la reja, la casa alta, su sul muro di pietra della montagna. Dietro: il barrio che si arrampica sulla collina |
| 2 | **escaleras** | 64, -23, 40, 46 | la scalinata di cemento (sei gradini) sotto la casa a sbalzo, poi il pozzo tra la casa a sbalzo e quella di fronte (salto tra i muri), i tetti, il sentiero con la Virgen. **GoGoldBar 1** (`ritorno_laspalmas_escaleras`): un tratto del muro della casa a sbalzo lungo il pozzo è finto (non ci si aggrappa: l'indizio), dentro la nicchia. Un perico sopra i tetti |
| 3 | **invernaderos** | 104, -43, 72, 30 | tre serre (telai di legno, la plastica tesa: ci si sta sopra, col tuffo rimbalza; dentro le file di crisantemi e astromelie, la tenda arrotolata); la FINCA EL ROSAL col corredor e, fuori, il **trío de cuerdas (musicanti 1, stile pasillo)**; le terrazze coi muretti di pietra. **GoGoldBar 2** (`ritorno_laspalmas_invernaderos`): alta sopra la serra grande, nell'aria: ci si arriva col doppio salto (tornando dalla silletera: il tuffo sulla plastica, il rimbalzo e il doppio salto). Un perico sopra le serre |
| 4 | **silletera** | 176, -44, 48, 23 | la casa dei SILLETEROS DE SANTA ELENA (bahareque, tegole, la chambrana colorata, le silletas appoggiate al muro, le ortensie, un buñuelo sul tavolino); la **silletera** sul sentiero: il colloquio (ITA/ESP) e le **alpargatas** (la scheda); subito il muro liscio della terrazza, 9 righe: il primo doppio salto |
| 5 | **terrazas** | 224, -76, 72, 46 | le terrazze di fiori coi muri: facile (un muro liscio di 9), lungo (il fosso coi rovi di mora), tra i muri (il tronco dell'eucalipto e il muro di pietra della terrazza, in cima il doppio salto per scavalcarlo), un altro fosso coi rovi, su fino al sentiero. Un perico nell'aperto |
| 6 | **garrucha** | 296, -90, 72, 30 | il burrone col torrente in fondo e la vista sulla città al tramonto; le torrette di legno, il cavo, il cesto della garrucha che va e viene (`entita/garrucha.js`, un piano mobile come i tetti dei veicoli del livello 2); si sale dal pontile, si attraversa, si salta sulla sponda di là (più alta, coi rovi che pendono dal ciglio). Un perico sopra il burrone |

**Il doppio salto** (`entita/vito.js`): spazio premuto in aria (fuori dal coyote, non contro un muro, non a un passo da terra
mentre si cade: lì resta prenotato per l'atterraggio) → un secondo salto (~38 px), uno per volta; torna toccando terra,
scivolando su un muro, rimbalzando (il dash no). Nel tuffo lo spazio non fa il doppio salto: resta per il rimbalzo alto, come
s'impara nel livello 1. La capriola in avanti (`v.giroDoppio`), il fruscio, lo sbuffo di petali; nell'HUD la casella delle
alpargatas col tasto SPAZIO / ESPACIO (A sul pad), spenta in aria quando il doppio salto è già usato. `poteri.doppio` passa
da un livello all'altro come il dash. La scheda: ALPARGATAS, [SPAZIO] IN ARIA, "un secondo salto, leggero come i fiori…".
**Muro liscio** (`P`, motore/mondo.js): pieno ma non ci si aggrappa (intonaco bianco con la fascia azzurra e i fiori dipinti):
dove serve il doppio salto (un muro solo si può scalare saltando dal muro e tornandoci, quindi un muro alto non basta).

**L'ora del giorno** (`motore/sera.js`): `SERA = { k, tramonto, notte, luci, nebbia }`, da leggere ovunque. `k` viene
dall'altezza di Vito (`LIVELLO.sera.tappe = [[y px, k], ...]`), non torna mai indietro e si muove piano: 0 alla fonda (tardo
pomeriggio), 0.2 ai invernaderos (il sole d'oro), 0.3-0.45 dalla silletera alla garrucha (il tramonto: il sole dietro la
cordigliera di fronte, la cresta nera col filo arancio, i cumuli rosa), poi su fino alla cima della stanza più alta di
STANZE_ALTO (meno 10 tile) dove `k = 1` (notte). `tramonto` è il picco dei colori (k ≈ 0.38), `notte` cresce da k 0.45,
`luci` (le finestre della città e dei barrios) da k 0.5 a 0.8. `nebbia` resta 0: è lì per la nebbia dell'Alto (stanza 10).
`fissaSera(k)` la fissa (test, foto). Lo sfondo approvato non si ridipinge: `arte/sfondo.js` mette sopra il cielo del giorno
i cieli della sera (oro, tramonto in controluce, imbrunire, notte con le stelle), vela ogni fascia delle Ande col colore
dell'ora e ci aggiunge il filo di luce sulla cresta; le luci della città (`disegnaLuciSera`) sono puntini caldi sulle finestre
della città e dei barrios e sulle comunas dipinte sui pendii delle Ande vicine, sopra tutto (anche sopra la tinta della notte)
tranne dove il livello le copre. Il gioco (`tingiSera` in gioco.js) tinge tutto col colore dell'ora (moltiplicato) e poi
accende `LIVELLO.luci` (lampadine, lampioni, finestre: `{ x, y, r, col: 'rgba(r,g,b,A)', punto, w, h, fuoco }`).
Lo sfondo resta inquadrato come per strada anche salendo (`LIVELLO.rifSfondo`, con un filo di parallasse).

**I meccanismi** (`LIVELLO.meccanismi`, gioco.js): `[crea(g)]`, ognuno `{ aggiorna(dt) → true se muove lui Vito, disegna,
disegnaSopra, hud, nascondiVito }`. Qui: `creaBenzina` (entita/benzina.js: la GN che arriva tossendo, si ferma sotto la
tettoia, il quadrante della benzina con la lancetta sulla E e la spia rossa, Vito scende; il salto salta la scena) e
`creaGarrucha`. Le stanze in cima possono mettere lì le rocce che si sbriciolano, il vento, la nebbia.

**Per le stanze in cima** (`livelli/laspalmas-alto.js`): `STANZE_ALTO` si somma alle stanze; se il file esporta anche
`LIVELLO_ALTO = { musicanti, personaggi, uccelli, cartelli, graffiti, primoPiano, luci, meccanismi, meteoStanze, panchine,
quiete }`, si somma al livello (i musicanti: gli stili in ordine dopo il pasillo della stanza 3; i musicanti si ordinano per x).
`ARTE_ALTO[nome]` è `(ctx, r, m) => …` (come `dipingiModa` del livello 2) o `{ disegna, dietro, sopra }`; se una stanza non
ce l'ha, `dipingiTerreno` (arte/laspalmas.js) le dipinge la terra (T), la roccia (K), il muro liscio (P), il legno (j), la
lamiera (e), la plastica (i), col contorno. Il livello ha `fintiDipinti: true` (i muri finti li dipinge la stanza) e
`spine: 'rovi'`.

**Altro.** Si arriva con la vita e gli oggetti che si hanno (la partita); `arrivi.guayabal` è sotto la tettoia (dopo la scena
della GN); davanti alla GN parcheggiata, ↑: si torna alla Guayabal (in discesa va anche senza benzina) — il livello 3 deve
avere `arrivi.laspalmas` e `prossimo: 'laspalmas'`. La radio della fonda (carrilera) suona lontano dai musicanti. Il tempo:
sereno alla fonda e alle escaleras, poi i cumuli (che al tramonto diventano rosa). Uccelli: quattro pericos, uno per stanza
nell'aperto (2, 3, 5, 6). Le spine sono i rovi di mora (più spine bianche in cima, le more scure).

**La fine del livello** (coordinatore, 2026-11-30): `riepilogo: true, scenaFinale: 'decollo'`, niente `prossimo` (Roma non c'è
ancora): all'arrivo (la `F` nella stanza 12) gioco.js chiama la scena dell'aereo che decolla (scena/decollo.js) e poi il
riepilogo col titolo `arrivo: 'AEROPUERTO JMC'` (senza maiuscole accentate: il font non le ha). Suoni nuovi che si ripetono:
nessuno (la carrucola della garrucha cigola a colpi singoli e solo mentre il gioco va: con `finito` i meccanismi si fermano).
