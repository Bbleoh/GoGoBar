# Resident Crevil · maxi rework (dicembre 2026)

Stato e piano del rework chiesto da Leo il 16/12/2026. Serve per riprendere il lavoro in un thread nuovo:
leggi questo file, poi solo le parti di `gioco.js` che servono (`grep -n`, mai il file intero).

## Fasi

| Fase | Cosa | Stato |
| --- | --- | --- |
| 1 | Telefono: GPS sempre, via la quota, 5G con scansione, legenda tasti, data e ora, nebbia sulla mappa, telefono nella mano sinistra | fatta (PR "Resident Crevil rework 1") |
| 2 | AI di Papi: più spaventoso, stalking | fatta (PR "Resident Crevil rework 2") |
| 3 | Progressione: jumpscare al 3° foglio, roncola, Caro, Bimba, casa di Papi al 10° | da fare |
| 4 | Polaroid al posto dei fogli | aspetta gli asset di Leo (10 foto) |
| 5 | Boss battle | dopo, la decide Leo |

## Fase 1 (fatta)

- **GPS sempre attivo**: tolti `GPS_QUOTA`, i buchi di segnale, gli errori di posizione e il cerchio "ultima posizione". La UI non mostra più lo stato del GPS.
- **5G** (`RETE`, `scansiona()`, `cinqueG()`): prende solo da fermo (`FERMO_5G` = 0,8 s con `io.vel < 0.25`). Scansione con `R` / `X` sul controller a telefono aperto (lì prendi e meni con RT) / tasto `5G` (solo a mappa aperta sul telefono): cerchio di `SCAN_RAGGIO` = 25 m di raggio intorno a te, segna **per sempre** fogli e power-up (`visto5g`), attesa `SCAN_ATTESA` = 60 s. L'aggeggio de Vito ora fa prendere il 5G anche camminando e dimezza l'attesa.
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
- **Carica** (`carica`, ex `arriva`): parte se sei sotto `VICINO` = 7 m, se gli dai le spalle a meno di `dAttacco()` (11-16 m) con probabilità `pCarica()` (0,3 + 0,08 a foglio), se lo becchi allo scoperto da vicino, o se Caro lo chiama (`papiArrabbiato`). Poi corsa, tuffo, presa come prima; `INTERESSE` conta da quando lo vedi in carica.
- **Ricerca**: `papi.mira` = dove ti ha visto l'ultima volta (`papiVede`). Se ti nascondi (accovacciato nel cespuglio, dietro un riparo) va lì; se dopo 8 s non ti vede se ne va camminando (`fugge` lento). Idem in carica dopo 6 s.
- Tolti `indietreggia` (camminata all'indietro) e `tCieco` vecchio. Sparisce solo fuori vista (`sparisce`), mai davanti a te.
- Prove: Playwright con `PROVA.tempo = 3`, giocatore che gira lo sguardo, che non lo guarda mai (arriva e prende) e che lo guarda appena è vicino (sbircia, rientra, scappa).

Da tarare giocando (Leo): numeri in testa al blocco "L'agguato" in `gioco.js`.

## Fase 3: progressione (da fare)

- **3° foglio**: appena preso, perdi i controlli, la camera si gira di spalle: Guerrino vicinissimo, colpo forte (tuono o tamburo), dice "Ah, hai trovato tre fogli? Dammeli" e ti dà la roncola (`dammiRoncola`). I 3 fogli vanno a lui.
- Dal 3° foglio può comparire **Caro**: si presenta, scappa e si riavvicina, ci combatti e lo finisci con la roncola. Papi non si avvicina durante lo scontro.
- **7° foglio**: entro 2 minuti compare **Bimba** davanti a te e ti combatte. Stesse regole.
- **10° foglio**: Papi non si incontra più in giro, si va alla sua casa (`CASA`, `entraCasa`, `BOSS`) come già c'è.
- Da chiarire con Leo: con la roncola presa al 3° foglio, le statuette di Guerrino (scambio fogli) restano? Il segnaposto della casa sulla mappa ora compare con la roncola (`io.roncola`): spostarlo al 10° foglio.

## Fase 4: Polaroid (aspetta asset)

10 Polaroid al posto dei fogli: Leo manda le foto, vanno pixelate in stile PS1 (64-128 px, dither, palette ridotta: vedi `texPs1`, `strumenti/ps1tex.py`) dentro una cornice Polaroid. `FOGLI`, `texFoglio()`, testo "Fogli N/10" e mappa vanno rinominati.
