# Resident Crevil · maxi rework (dicembre 2026)

Stato e piano del rework chiesto da Leo il 16/12/2026. Serve per riprendere il lavoro in un thread nuovo:
leggi questo file, poi solo le parti di `gioco.js` che servono (`grep -n`, mai il file intero).

## Fasi

| Fase | Cosa | Stato |
| --- | --- | --- |
| 1 | Telefono: GPS sempre, via la quota, 5G con scansione, legenda tasti, data e ora, nebbia sulla mappa, telefono nella mano sinistra | fatta (PR "Resident Crevil rework 1") |
| 2 | AI di Papi: più spaventoso, stalking | fatta (PR "Resident Crevil rework 2") |
| 3 | Progressione: jumpscare al 3° foglio, roncola, Caro, Bimba, casa di Papi al 10° | fatta (PR "Resident Crevil rework 3") |
| 4 | Polaroid al posto dei fogli | fatta (PR "Resident Crevil rework 4") |
| 5 | Boss battle | dopo, la decide Leo |

## Fase 1 (fatta)

- **GPS sempre attivo**: tolti `GPS_QUOTA`, i buchi di segnale, gli errori di posizione e il cerchio "ultima posizione". La UI non mostra più lo stato del GPS.
- **5G** (`RETE`, `scansiona()`, `cinqueG()`): prende solo da fermo (`FERMO_5G` = 0,8 s con `io.vel < 0.25`). Scansione con `R` / `X` sul controller a telefono aperto (lì prendi e meni con RT) / tasto `5G` (solo a mappa aperta sul telefono): cerchio di `SCAN_RAGGIO` = 100 m di raggio (200 di diametro, 22/12) intorno a te, segna **per sempre** fogli e power-up (`visto5g`), attesa `SCAN_ATTESA` = 60 s. Anche camminando, quello che passi entro `VISTA_MAPPA` (14 m) resta segnato. L'aggeggio de Vito ora fa prendere il 5G anche camminando e dimezza l'attesa.
- **Mappa a nebbia** (`NEBBIA_MAPPA`, `scopri()`): griglia 130 x 130 celle da 5 m, grigia finché non ci passi a `VISTA_MAPPA` = 14 m. La scia e i ritrovamenti 5G vanno nel salvataggio (`esplorato`, `visti5g` nel checkpoint).
- **Sotto la mappa**: al posto della quota, i tasti (torcia, GPS, zoom, scan 5G) secondo tastiera, controller o dita, e lo stato del 5G.
- **Schermo di blocco**: giovedì 13 agosto 2026, l'ora parte dalle 03:00 e segue `io.tempo` (`orario()`).
- **Mano sinistra**: `TEL3D.g.scale.x = -1`, texture dello schermo rigirata (`tex.repeat.x = -1`). La roncola resta nella destra e si usa anche a mappa aperta.
- Battuta di Guerrino sul GPS: provvisoria, da far riscrivere a Leo (`BATTUTE.seduto[2]`).

## Fase 2: AI di Papi (fatta)

Leo: "è un po' imprecisa, fa delle cose strane, non è propriamente spaventoso". Regole fisse: **non si teletrasporta mai**; si avvicina di soppiatto, si allontana correndo. Riferimenti: Slender (ti giri e lui è più vicino), Alien Isolation (director che lo allontana, vista e ricerca).

Stati di `papi.stato` in caccia (`aggiornaCaccia`, `aggiornaAgguato`):
- `assente` → nasce lontano (36-50 m) dove non lo vedi (`postoNascosto`), come prima.
- **Agguato** (`AGGUATO`): `aggira` va al prossimo tronco (`copertura`, `prossimoTronco`: dalla sua parte, balzi di 8-14 m da lontano e 4-8 m da vicino, tronchi grossi), a quattro zampe oltre 28 m, camminando sotto. **Si muove solo quando non lo vedi**: beccato allo scoperto si inchioda; sotto 16 m carica, fino a 25 m scappa, più lontano resta immobile come un'ombra (scappa se lo fissi 2,5 s). `nascosto` aspetta a ridosso del tronco e riparte solo quando non è nella tua inquadratura (o dopo 9 s). `sbircia` (sotto 30 m): sporge mezzo corpo (`postoSbircia`) e ti fissa, occhi un po' più accesi; se lo guardi rientra (`rientra`).
- **Director** `papi.minaccia`: ogni avvistamento aggiunge `pesoAvvistamento()` (0,36 a 0 fogli, 0,17 a 9); a 1 scappa (`fugge`, di corsa, via da te) e ti lascia `pausa` secondi. Cala piano da sola.
- **Carica** (`carica`, ex `arriva`): parte se sei sotto `VICINO` = 7 m, se gli dai le spalle a meno di `dAttacco()` (11-16 m) con probabilità `pCarica()` (0,3 + 0,08 a foglio), se lo becchi allo scoperto da vicino,. Poi corsa, tuffo, presa come prima; `INTERESSE` conta da quando lo vedi in carica.
- **Ricerca**: `papi.mira` = dove ti ha visto l'ultima volta (`papiVede`). Se ti nascondi (accovacciato nel cespuglio, dietro un riparo) va lì; se dopo 8 s non ti vede se ne va camminando (`fugge` lento). Idem in carica dopo 6 s.
- Tolti `indietreggia` (camminata all'indietro) e `tCieco` vecchio. Sparisce solo fuori vista (`sparisce`), mai davanti a te.
- Prove: Playwright con `PROVA.tempo = 3`, giocatore che gira lo sguardo, che non lo guarda mai (arriva e prende) e che lo guarda appena è vicino (sbircia, rientra, scappa).

Da tarare giocando (Leo): numeri in testa al blocco "L'agguato" in `gioco.js`.

## Fase 3: progressione (fatta)

- **3° foglio** (`aggiornaProgressione`, `sorpresaGuerrino`, `animaSorpresa`): un secondo dopo averlo preso, `fase = 'scena'`: perdi i comandi, mezzo giro a strattone, Guerrino a un metro (lo piazzo alle tue spalle), tuono addosso (`tuono(true)`) con lampo e statico, `BATTUTE.tre` ("Ah, hai trovato tre fogli? Dammeli." / "Te', pija la roncola."), ti dà la roncola (destra). Poi torna all'albero a piedi (`tornaGuerrino`) e riprende a menare. Dal 22/12 (Leo) non c'è nessun altro scambio con Guerrino.
- **Caro** (`aggiornaCaro`), dal 3° foglio, 30-70 s dopo: nasce nascosto a 18-26 m, viene incontro ballando, a 6 m si presenta e lo scontro parte (`SCONTRO.chi`). Ciclo: ti gira intorno (`gira`) → s'inchioda 0,5 s e decide la direzione (`mira`, schivi di lato) → windmill a 6 m/s per 1,1 s (`windmill`, se ti tocca ti stende: −10% batteria) → intontito 1,4 s (lo meni). Ferito scappa di corsa (45%, 70% sotto metà vita) e torna. 4 colpi.
- **Bimba** (`aggiornaBimba`), al 7° foglio entro 20-110 s: esce da dietro un tronco davanti a te (`postoDavanti`), saltella verso di te, a 7 m `saltoBraccia` e attacca: sta a 3,2-3,6 m (fuori portata: la roncola arriva a 2,9), saltella 0,55 s (preavviso) → slancio e calcio (mentre calcia incassa senza fermarsi) → dopo 2-3 calci riprende fiato 1,7 s (la meni). Colpita fuori dal calcio barcolla e risponde subito. Il calcio ti stende: −15% batteria. 6 colpi.
- Regole comuni: Papi non nasce durante lo scontro e se c'è se ne va (`iniziaScontro`); colpiti barcollano (`barcolla`, a mano: i modelli non hanno animazioni d'attacco né di colpo), morti cadono di schiena (`crollaF`) e restano. Al sicuro (Fonticella) non entrano (`muoviFuori`). Morti salvati nel checkpoint (`caroMorto`, `bimbaMorta`). Prima del 3° foglio non si incontrano più (tolto Caro che chiamava Papi, `papiArrabbiato`, e Bimba sul ponte).
- **10° foglio**: Papi non nasce più (come prima), la porta della casa si apre da sola e la casa compare sulla mappa con i 10 fogli (non più con la roncola). Tolto lo scambio "dieci fogli per la roncola".
- Salvataggi vecchi: con 3+ fogli ti ritrovi la roncola.
- Prove: Playwright con un bot che guarda il figlio e mena quando è a tiro (`window.__crevil.SCONTRO`, `sorpresaGuerrino`, `stato()` con `scontro`, `caro`, `bimba`).
- Da tarare giocando (Leo): numeri in `aggiornaCaro` / `aggiornaBimba`; testi provvisori: "È Caro. Stavolta non scappa…", "Bimba.", "X non si rialza."; il tuono della sorpresa (mixer, canale `tuoni`).

## Fase 4: Polaroid (fatta)

- Le 10 foto di Leo (16/12) stanno in `texture/ps1/polaroid.png`: atlante 5×2 di Polaroid da 88×106 px (foto 80×80 ritagliata quadrata, autocontrasto, colori smorzati, vignetta, 64 colori con dither), 35 KB in tutto. La fa `polaroid.py` (strumenti nella cartella del progetto, fuori dalla repo), dagli originali di WhatsApp che restano fuori.
- La Polaroid n sta sul punto n di `FOGLI_POS` (`geoPolaroid(n)` sceglie la casella con gli UV); le stesse 10 sono appese dentro la casa di Papi. Quando la prendi la vedi in grande per 2,7 s (`#foglio-grande`, pixel grossi).
- HUD "Polaroid N/10", "Prendi la Polaroid", aiuto, trofeo GGB e home parlano di Polaroid; sulla mappa del telefono l'icona è una Polaroid in piccolo. Nelle battute di Guerrino "fogli" è diventato "foto" (solo la parola, Leo può riscriverle).
- Nel codice e nei salvataggi resta il nome `FOGLI`/`io.fogli` (i salvataggi vecchi continuano a funzionare), e anche il suono `foglio`.

## Fase 3b: catture e scontri rifatti (Leo, 16/12)

- **Cattura** (`catturato()`, `CATTURA`, `PENA_CATTURA` = 300 s): Papi, Caro o Bimba che ti prendono = +5 minuti a `io.tempo` (quello della classifica) e si riparte dall'ultimo checkpoint con tutto quello che hai preso. Dal 22/12 (Leo) ogni Polaroid presa è un checkpoint (`provaPrendere`), quindi riparti dall'ultima Polaroid; la Fonticella solo se non c'è checkpoint. Vale anche nel boss. Incubo come prima (da capo). Il Greppo resta "ultimo checkpoint" senza pena. Schermata con `#morte-pena`.
- **Due colpi e muori** (Leo, 23/12): il primo colpo di Caro o Bimba (`ferisci`, `FERITA` in `gioco.js`) ti lascia in piedi con vignetta rossa e schizzi (`ferita.js`, tela `#ferita`), fiatone e battito (preso da `musica/fiato.mp3`, più svelto; rallenta guarendo). Un altro colpo entro 10 s = `stendimi`, la cattura di sempre. Un windmill conta un colpo solo. Papi prende al primo.
- **Caro** (1 colpo): 60% nasce aggrappato a un tronco a 13-22 m (`alberoPerCaro`, `nasceSullAlbero`), mai sugli abeti (rami troppo bassi), sotto la chioma. Dal 22/12 (Leo) le pose sull'albero e nel salto stanno in `animazioni-caro.js` (le usa anche `demo-caro/`): **koala** di profilo rispetto a te, braccia e gambe larghe sul tronco, la testa che ti segue piano; sotto 6,5 m **salta giù** (si raccoglie, spinge, vola girandosi, atterra accovacciato, `SALTO`/`voloCaro`). Poi da lontano `balla` (balla 2 e 3, idle, ti aspetta); sotto 6 m (`CARO_FUGA`) `scappa` 2,2-3,4 s col guardaDietro a 5,6 m/s (`CARO_CORSA`, tu corri a 5,1), a zig zag; poi si ferma e fa `beffa` (balla 1) 2,6-3,8 s: lì lo raggiungi e lo meni fra 1,4 e 2,1 m. Se gli vai sotto 1,4 m (`CARO_TROPPO`) `mira` (scende nella posa d'inizio del windmill) → `presa` = windmill sul posto, parte piano e smette a fine giro, ti stende sotto 1,5 m (`CARO_GAMBE`) → balla 1. Niente didascalie. `PROVA.scena = 'caro'`: solo Caro (per `demo-caro/`). Roncolata = `ragdoll()` + sangue. Pose fatte a mano: prima di `mixer.update` va chiamato `POSE_CARO.ripristina` (il mixer non riscrive un osso se la clip ferma dà lo stesso valore).
- **Bimba** (3 colpi da ogni lato; rifatta il 22/12): dopo la 7ª Polaroid è seduta su un ramo (`RAMO`, `sulRamo`, clip `seduta`) di un albero a 18-28 m e canticchia (`sfx/canto-bimba.mp3`, CC0, canale mixer `canto`). Seduta di lato sul ramo. Guardarla non basta: quando la torcia la prende (`illuminata`: cono 0,4 rad, 30 m, linea libera; a telefono morto se le passi sotto) smette di cantare e gira solo la testa (posa `guarda`), dopo `BIMBA.attesa` = 1,1 s scende col `calcioVolante` ad arco, atterra a 3,2 m, ruggisce, `minaccia` (saltoBraccia) e `lotta`: saltella e ti gira intorno a 2,9 m, ogni 1,6-2,6 s ti punta e prova `calcioAlto` o `calcio`. Nerf (`BIMBA`): calcio solo da 2,3 m, slancio 1,6 m/s, ti prende entro 1,5 m e solo davanti; ogni roncolata la lascia `stordita` 1,8 s e la fa arretrare di 1,5 m (niente più giravolta col calcio). Passaggi tra le clip con dissolvenze 0,4 s e `quasiFinita` (la clip dopo parte prima della fine). `__crevil.provaBimba()` (`PROVA.scena`) = solo la scena di Bimba, senza Papi, Caro, eventi, e torcia che non si scarica. Tu al sicuro: `riposoBimba`, Ferma con piroetta (`gironzola`) o saltello ogni tanto. Demo: `demo-bimba/`.
- **Ragdoll**: Verlet su 15 punti dello scheletro Mixamo (`RAG_PUNTI`, `RAG_LACCI`), le ossa seguono i punti. **Gore** (Leo, 22/12: "un po' più incisivo"): tutto in `gore.js`. `colpo` = schizzo e gocce in faccia; `morte` = getto nel verso della lama, brandelli che rimbalzano, ferita che zampilla (`zampilla`) e lascia la striscia, tronchi vicini che colano, schermo sporco (canvas `#sangue`), poi `pozza`. `inzuppa` tinge i vertici del modello attorno alla ferita, `pulisciCorpo` lo rimette pulito in `nasceFiglio`. Suoni `sfx/gore-*.mp3` (CC0, `LICENZA-gore.txt`), canale `gore` nel mixer. Prova: `demo-gore/` (`provaGore`).
- **Ruggito**: `sfx/ruggito.mp3` = "Monster roar" di zerokingfull su Freesound (CC0, scelto da Leo il 22/12), canale mixer `ruggito`.
- Testi provvisori da far riscrivere a Leo: `PRESO_FRASI`, "Davanti non le fai niente. Girale alle spalle.", didascalia dopo la cattura.
- Testi provvisori da far riscrivere a Leo: `PRESO_FRASI`, "Davanti non le fai niente. Girale alle spalle.", didascalia alla Fonticella.

## Regia della tensione (Leo, 22/12)

"Ti insegue costantemente": prima le pause dopo una fuga erano 8-26 s. Ora `REGIA` (director alla Left 4 Dead + menace gauge di Alien Isolation): tensione che sale mentre c'è, se ne va al picco o dopo `PRESENZA`, poi vuoto di `QUIETE` secondi con i segni nella seconda metà. Da tarare giocando: le due tabelle e i numeri in `tensioneSale`.

## Attacco con la roncola (22/12, `roncola.js`)

- Il gesto sta in `roncola.js`: pose della mano (`POSE`), tempi (`TEMPI`: la botta arriva a 0,29 s, si rimena da 0,6 s), testa che accompagna (`TESTA`), fermo del mondo, tremito e strattone (`BOTTA`).
- `colpoAndato()` in `gioco.js` dice cosa trova la lama: `carne`, `morte`, `legno` (tronco vicino: schegge, l'albero trema, la lama si pianta) o niente. Portata in `PORTATA`: 2,1 m i figli, 3,3 m Papi, 1,3 m i tronchi (prima 2,9 e 3,9). Sul controller si mena solo con RT: X prende e fa la scansione.
- Suoni sul canale mixer `roncola`: `suonaBotta()` mette insieme i colpi di Leo; `sfx/fendente.mp3` è il fruscio.
- Demo: `demo-roncola/` (il gioco vero con `PROVA.scena = 'roncola'`).
- **Mani** (29/12): `braccia.js`, braccio intero con la manica (`modelli/braccio.glb`) e cinematica inversa dalla spalla; le prese di roncola e telefono stanno in `PRESE`. I colpi vanno in combo: dritto, rovescio, dall'alto.
