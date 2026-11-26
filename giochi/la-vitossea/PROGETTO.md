# La Vitossea · progetto

Vito parte dalla stazione Ayurá della metro di Medellín e deve arrivare al GoGoBar, a Roma,
vicino alla Laurentina. Platform veloce: movimento alla Hornet (Silksong) con il dash-ombra e il
pogo di Hollow Knight, combattimento con le spade di Dead Cells. Pixel art "simpatica" alla Dead Cells.

Documento vivo: i numeri qui sotto sono il punto di partenza da provare col pad in mano.

## Livelli (in ordine geografico)

| # | Livello | Direzione | Note |
| --- | --- | --- | --- |
| 1 | Stazione Ayurá (metro, Linea A) | orizzontale + un po' di verticale | partenza, tutorial del movimento sotto e sopra il viadotto |
| 2 | Centro de la Moda (Itagüí) | orizzontale | primo combattimento vero |
| 3 | Parque de las Chimeneas (Itagüí) | verticale | arrampicata sulle ciminiere di mattoni |
| 4 | Avenida Guayabal | orizzontale, lungo | buche nell'asfalto, bus e moto, velocità, **il grande murale famoso** ricreato |
| 5 | El Poblado | verticale | torri di mattoni: sopra i tetti si vede la Cordillera |
| 6 | Sul tetto del bus per Rionegro | orizzontale, a scorrimento | tramonto → notte, la valle con le luci della città; nemici con le casse di reggaeton |
| – | Aeroporto di Rionegro | scena | l'aereo che decolla |
| 7 | Roma, verso il GoGoBar | solo platform | Viale dell'Aeronautica, Laurentina, il bar col logo GoGoBar |

Graffiti sui muri delle strade (Guayabal, Centro de la Moda, Roma); le stazioni della metro invece restano pulite come nella realtà.

Checkpoint: **canne** in punti precisi della mappa (come le panchine di Hollow Knight).
Morte: si riparte dall'ultima canna. Progressi salvati sull'account GoGoBar; classifica a tempo del viaggio intero.
Comandi: tastiera e pad; touch più avanti.

## Schermo e scala

- Risoluzione interna **640×360**, ingrandita a multipli interi (pixel netti).
- Tile da **16 px**. Vito è alto ~46 px (circa 3 tile): lo schermo è alto ~8 Vito.
- Frame dei personaggi 96×72, cotti dal rig (`sprite/rig.js`): luce a gradini, rim light del livello, contorno.

## Movimento (prima taratura)

| Cosa | Valore | Perché |
| --- | --- | --- |
| Corsa massima | 200 px/s | ~4 Vito al secondo: veloce come Hornet |
| Accelerazione | da 0 al massimo in 0,08 s; frenata in 0,06 s | reattivo, niente ghiaccio |
| Salto | alto fino a 110 px (~2,4 Vito), apice in 0,32 s | gravità ~2150 px/s², spinta ~690 px/s |
| Salto variabile | lasciando il tasto la velocità in salita × 0,45 | salti corti e precisi |
| Caduta | gravità × 1,6 scendendo, massimo 520 px/s | si sale morbidi, si scende decisi |
| Coyote time / buffer del salto | 0,09 s / 0,12 s | perdona i salti al bordo |
| Dash-ombra | 0,18 s, ~120 px, poi 0,45 s di attesa; uno in aria | Vito diventa ombra: passa attraverso nemici, colpi e grate "d'ombra" |
| Muro | scivola (max 140 px/s) e salta via dal muro | serve nei livelli verticali |
| Pogo | colpo in giù in aria; se tocca qualcosa rimbalza (~560 px/s su) e ricarica il dash | come Hollow Knight: si attraversano buche e spuntoni rimbalzando |

## Combattimento (machete)

- Combo di 3 colpi: veloce, veloce, pesante (danno 1, 1, 2). Il colpo dopo va premuto entro 0,35 s.
- Hit-stop: 40 ms sui colpi normali, 80 ms sul terzo; scossa dello schermo solo sul terzo.
- Colpi in su, in giù (pogo) e di lato. Il dash annulla la fine di un colpo (stile Dead Cells: ci si muove sempre).
- Vita: pochi punti, si recupera solo alle canne.

## Nemici (prima idea)

- **Agenti dell'immigrazione colombiana** (caricatura, niente stemmi veri): pattuglia, timbro/manganello, a volte lanciano moduli.
- **Loquitos de la calle**: imprevedibili, scatti e salti, lanciano roba.
- **Ragazzi del barrio con la cassa** (livello del bus): l'attacco è un'onda sonora di reggaeton che si muove sul tetto del bus; si schiva col dash-ombra o saltandola.

## Cosa si riusa dal sito

- Account, GoGoldBar, classifica (`risorse/js/`, `classifica.js` come negli altri giochi), radio del sito.
- Effetti sonori CC0 di Corri Marf (`giochi/corri-marf/sfx/`: passi, salti, atterraggi, fruscii, colpi) e le voci di Vito.
- Le immagini di Corri Marf **no**: lo stile è diverso. Servono solo come riferimento (com'è Vito, com'è la Laurentina).

## Riferimenti

Foto, mappe e dati veri dei posti stanno in `riferimenti/vito-a-roma/` (nella radice del repo, non tracciata da git):
servono per disegnare, non si pubblicano.
