# Scena · L'aeroporto e il decollo — APPROVATA (utente, 2026-11-30: "solo una scena") · FATTA (da vedere)

Tra il livello 4 (Las Palmas, che finisce alla recinzione dell'aeroporto José María Córdova, di notte) e Roma.
Una scena come quella iniziale (`scena/intro.js`): 320×180, i pixel del gioco, le bande nere del cinema, il salto
premuto due volte la salta, i testi in ITA/ESP. File: `scena/decollo.js`. Vito non parla.

## Le inquadrature
1. **Il terminal di notte.** Le volte a botte nervate col vetro acceso (il segno dell'aeroporto), la torre di
   controllo di cemento a portale con le lettere nere JOSE MARIA CORDOVA, i lampioni a doppio braccio, le araucarie.
   Vito attraversa di corsa il piazzale verso le porte a vetri. **La gag:** arriva la camioneta di Migración con la
   sirena (l'ultima volta), i due funzionari scendono col megafono ("¡PARE, MIJO!") proprio mentre le porte si
   chiudono; uno dei due getta il cappello per terra.
2. **Il gate.** Dentro, dalla vetrata: l'aereo al finger sotto la pioggerella (l'altopiano è spesso umido), il
   tabellone "ROMA FCO · EMBARQUE / IMBARCO". Vito col naso sul vetro; l'ultimo della fila sale.
3. **Il decollo.** L'aereo rulla sulla pista 01/19 tra le luci blu, prende velocità (le luci della pista che
   sfrecciano), si stacca: sotto l'altopiano di Rionegro di notte (i tetti bianchi delle serre dei fiori sotto la
   luna, le fincas, i frangivento di robles e sietecueros); vira sopra la cresta e per un attimo **la valle di Aburrá illuminata**: la
   città, le luci della Guayabal, la sagoma delle Ande (le stesse del gioco, solo ricolorate per la notte come la scena
   iniziale le ricolora per l'alba, senza ridipingerle).
4. **Sopra le nuvole.** La luna, il mare di nuvole (quelle approvate di `strumenti/nuvole.py`, ricolorate di notte),
   l'aereo piccolo che attraversa lo schermo; un taglio all'alba: il Mediterraneo, la costa, **Roma dall'alto** (il
   Tevere, le cupole, i pini). La scritta grande ROMA. Poi il livello 5.

## L'aereo
Un A320 bianco con la livrea di una **compagnia inventata** (niente Avianca o altre compagnie vere): proposta
"AEROCÓNDOR", coda gialla-blu-rossa a strisce oblique e il condor stilizzato, il nome minuscolo sulla fusoliera.

## Musica e suono
I rumori del terminal (gli annunci "Pasajeros con destino a Roma..."), i motori che salgono di giri, poi la musica:
un tema lento che riprende la papayera di dicembre del livello 1 (la prima musica di Medellín) e la porta verso
uno stornello romano mentre appare Roma.

## Durata
~45–60 s (saltabile).

## Deciso
- **Solo scena** (utente, 2026-11-30): niente corsa giocabile nel terminal.
- La gag della camioneta che arriva tardi e la compagnia inventata AEROCÓNDOR: proposte di Claude, da far vedere con
  le immagini.
- Il livello 5 (Roma) si fa dopo, finita la parte di Medellín: per ora la scena finisce sulla scritta ROMA e sul
  riepilogo del viaggio.

## Com'è fatta (2026-11-30)
**File:** `scena/decollo.js` (la scena: le inquadrature, i tempi, i testi), `scena/suono-decollo.js` (rumori e musica),
`sprite/aereo.js` (l'A320 AEROCÓNDOR di fianco a tre grandezze, girato, visto da dietro; le figurine nel finger),
`arte/aeroporto.js` (il terminal, la torre, il gate, la pista), `arte/roma-alto.js` (Roma dall'alto).
Dura **58 s**; il salto due volte (o Esc) la salta, come quella iniziale.

1. **Il terminal di notte (14 s).** La volta nervata col vetro acceso a strisce e l'occhio vetrato in testa, il piano
   di cemento grezzo, la pensilina con l'insegna SALIDAS, le vetrate accese; dietro la torre a portale col blocco
   JOSE MARIA CORDOVA e la cabina vetrata (la luce rossa in cima); lampioni a due bracci al sodio, araucarie adulte
   (il tronco nudo, la chioma piatta a candelabro), la
   ringhiera gialla, le strisce pedonali. La didascalia "AEROPUERTO JOSE MARIA CORDOVA / RIONEGRO 11:48 PM".
   Vito arriva di corsa ed entra; la camioneta di Migración arriva con la sirena (rosso e blu su vetri e cemento)
   e inchioda; i due funzionari scendono e corrono, uno col megafono ("FERMO, FIGLIOLO!" / "PARE, MIJO!"): le porte si
   chiudono, lui ci sbatte contro (le stelline). Di là dal vetro Vito si gira e li saluta con la mano, poi via.
   L'autista sbatte il cappello per terra e pesta i piedi: "CI E SCAPPATO!" / "SE NOS VOLO!".
2. **Il gate (10 s).** Dalla vetrata (i montanti, le gocce che scivolano): l'aereo al finger sotto la pioggerella, la
   deriva accesa dai fari del logo, il riflesso tremolante sul cemento bagnato, i pali dei fari; il tabellone appeso
   "AC 207 · ROMA FCO · EMBARQUE / PUERTA 7 / ULTIMA LLAMADA" (i cartelli in spagnolo). Il din-don-dan e l'annuncio
   (la voce senza parole, il sottotitolo nella banda: "PASSEGGERI PER ROMA: ULTIMA CHIAMATA, USCITA 7" /
   "PASAJEROS CON DESTINO A ROMA: ULTIMA LLAMADA, PUERTA 7"). Vito di spalle, grande, col naso sul vetro (il fiato
   appanna); poi scatta via, e l'ultimo della fila che corre nel finger è lui.
3. **Il decollo (8 + 9 s).** La pista: l'aereo rulla, si ferma coi motori che salgono di giri, corre (le luci della
   pista con la scia, le luci blu della via di rullaggio davanti, il fascio dei fari d'atterraggio), alza il muso e
   si stacca, tira su il carrello. Poi l'altopiano di Rionegro sotto la luna: le serre coi tetti bianchi, i frangivento
   di robles de tierra fría (la quercia delle Ande: chiome tonde e bitorzolute su tronchi corti) con qualche sietecueros
   fiorito di viola in mezzo, le fincas imbiancate con la finestra accesa, le luci dei paesi in fondo; la cresta col
   bosco tondo controluce sale da sotto (ci si passa sopra) e scende: la valle di Aburrá accesa. Le Ande sono quelle del gioco (dati/ande-0..3.png) ricolorate per la
   notte con `ricolora` (MONTI.notte in arte/alba.js: il filo di luna sulle creste, il bagliore arancio in basso, le
   comunas accese); la città è lo strato di arte/sfondo.js ricolorato (le finestre accese); la Guayabal è la fila dei
   lampioni al sodio con le macchine. L'aereo, visto da dietro, vira davanti alla luna e si allontana sopra la valle.
4. **Sopra le nuvole, poi Roma (7 + 10 s).** La luna grande, le stelle, il pavimento di nuvole con le nuvole approvate
   (strumenti/nuvole.py) ricolorate in luce di luna che ci spuntano sopra; l'aereo piccolo passa con le scie. Taglio
   all'alba: il Mediterraneo rosa, la spiaggia, la pineta e i campi, il Tevere d'oro, Roma coi coppi, i parchi, San
   Pietro col colonnato, le cupole, il Colosseo, i colli lontani; l'aereo scende verso Fiumicino; la scritta grande
   ROMA (e ITALIA). Finita la scena, il riepilogo del viaggio compare sopra quest'ultima immagine.

**L'aereo:** un A320 bianco, la pancia grigia, la deriva a strisce oblique gialla (doppia, come la bandiera), blu e
rossa che scendono a cuneo sulla coda, il condor delle Ande nero col collare bianco sulla deriva, "aerocóndor"
minuscolo in blu sulla fusoliera davanti, le gondole blu, le alette gialle. Le luci vere: la rossa di navigazione
sull'ala sinistra (quella che si vede), lo strobo bianco, l'anticollisione rossa, i fari d'atterraggio.

**Musica e suono:** i grilli dell'altopiano, la sirena, la frenata, il megafono gracchiante, le porte, il botto sul
vetro, il cappello; dentro il brusio, la pioggerella sul vetro, il din-don-dan e la voce dell'altoparlante; i motori
(il fischio delle turbine che sale di giri e il rombo), il carrello. Dal distacco la **papayera di dicembre** del
livello 1 rallentata (la tromba dolce a terze, gli accordi lunghi, un'eco), su Roma lo **stornello** (mandolino col
tremolo e chitarra a valzerino, in do, melodia nostra). Finita la scena i rumori tacciono e lo stornello resta, piano,
sotto il riepilogo; saltata, sfuma tutto.

**Come ci si arriva:** `index.html?scena=decollo` la fa vedere da sola (aspetta un tasto, per l'audio; poi il
riepilogo e, col salto, il titolo). Dal gioco: il livello che finisce all'aeroporto mette nel suo LIVELLO
`riepilogo: true, scenaFinale: 'decollo'` (e niente `prossimo` finché Roma non c'è): all'arrivo `avviaDecollo()`
(gioco.js) ferma e zittisce il gioco, carica la scena e la fa partire; finita (o saltata) il riepilogo del livello
sopra Roma; col salto si va a `LIVELLO.prossimo` se c'è (poi: `'roma'`), altrimenti al titolo.

**Scelte prese senza chiedere:** il volo "AC 207" (niente 568: il 568 sta solo a Roma); la battuta in italiano
"FERMO, FIGLIOLO!" (come i funzionari del livello 3: "mijo" → "figliolo") e la seconda battuta dell'autista; Vito che
saluta da dentro (non parla: un gesto); il cartello SALIDAS e il tabellone solo in spagnolo; l'ultimo della fila è Vito;
l'aereo visto da dietro nella valle (per far vedere la virata senza girare le Ande); l'alba con Roma vista dal
finestrino guardando a nord (il sole a destra); il sottotitolo ITALIA.

**Niente pini e niente triangoli (utente, 2026-11-30):** sull'altopiano e sulla cresta della valle gli alberi sono
robles de tierra fría con qualche sietecueros (gli alberi veri di Rionegro e Santa Elena), tondi; le araucarie del
terminal sono adulte, a ombrello. Restano solo i pini a ombrello di Roma (sono di Roma, e sono piatti).

