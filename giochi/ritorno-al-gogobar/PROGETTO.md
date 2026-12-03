# Ritorno al GoGoBar · progetto

Vito parte dalla stazione Ayurá della metro di Medellín e deve arrivare al GoGoBar, a Roma,
vicino alla Laurentina. Platform veloce: movimento alla Hornet (Silksong) con il dash-ombra e il
pogo di Hollow Knight (qui un tuffo a piedi in giù). Niente armi: i nemici si evitano.
Pixel art dipinta alla Dead Cells: luce, atmosfera, peso nelle animazioni.

Documento vivo: i numeri qui sotto sono il punto di partenza da provare col pad in mano.

## Livelli (in ordine geografico)
_(Aggiornato 2026-11-30: niente El Poblado né bus per Rionegro; il resto di questo documento è la prima idea, in parte superata: valgono i piani in livelli/*.md e TODO.md.)_


| # | Livello | Direzione | Note |
| --- | --- | --- | --- |
| – | Il Metro all'alba e il prologo (`metro`) | scena + tutorial | il treno nella valle, i cartelli del Metro |
| 1 | Ayurá → Centro de la Moda (`ayura`) | platform, orizzontale + verticale | il río, il mercato, il tintero, il mazamorrero |
| 2 | La Vía de la Moda, Itagüí (`moda`) | corse sui tetti del traffico + stanze | la palestra di Pauli, i tetti, il vicolo, il Parque de las Chimeneas |
| 3 | Avenida Guayabal (`guayabal`) | in moto (la GN rossa), inseguiti dalla Migración | sei sezioni, **il grande murale** ricreato, la fuga verso Las Palmas |
| 4 | Las Palmas (`laspalmas`) | platform puro, in salita | dal pomeriggio alla notte, il doppio salto (le alpargatas), fino all'aeroporto JMC |
| – | L'aeroporto e il decollo (`?scena=decollo`) | scena | l'aereo che decolla, la valle accesa, Roma dall'alto |
| 5 | Roma, verso il GoGoBar | solo platform | da fare dopo Medellín (proposta in livelli/roma.md): dal 568 alla Laurentina e al GoGoBar |

Graffiti sui muri delle strade (Guayabal, Centro de la Moda, Roma); le stazioni della metro invece restano pulite come nella realtà.

Checkpoint: **canne** in punti precisi della mappa (come le panchine di Hollow Knight).
Morte: si riparte dall'ultima canna. Progressi salvati sull'account GoGoBar; classifica a tempo del viaggio intero.
Comandi: tastiera, pad e touch (motore/tocco.js, dal 3 dicembre 2026): sul telefono la croce a sinistra e A B X Y a destra
con le lettere del pad (A salto, B capriola/dash, X arepa, Y flash; X e Y compaiono quando l'oggetto è trovato), la pausa in
alto; grandi in proporzione al lato corto dello schermo. Le scritte e i cartelli del tutorial seguono i comandi in uso
(motore/comandi.js): [SPAZIO] SALTA diventa [A] SALTA. In verticale il gioco sta in alto e i comandi sotto.
Sul computer (mouse, tastiera, pad, penna di una tavoletta grafica) i comandi touch non compaiono: li accende solo un dito.
Menu dei livelli (dal 3 dicembre 2026, scena/menu.js, motore/partite.js): dopo che la scena iniziale è stata vista una volta,
il titolo ha GIOCA e LIVELLI; nell'elenco si scelgono solo i livelli già giocati (gli altri ???); un livello scelto riparte
dal suo inizio con quel che Vito aveva arrivandoci la prima volta e la vita piena (?livello=<id>&menu).
I progressi (scena vista, livelli giocati) stanno sull'account GoGoBar (ritorno/<idAccount>, regole in firebase/regole.json)
con una copia nel browser; da ospite solo nel browser, e al primo accesso passano all'account.

## Schermo e scala

- Risoluzione interna **480×270**, ingrandita a multipli interi (pixel grandi: 4× a 1080p).
- Tile da **16 px**. Vito è alto ~62 px (circa 4 tile): lo schermo è alto ~4,4 Vito.
- Frame dei personaggi 120×96, cotti dal rig (`sprite/rig.js`): luce dipinta a 6 toni, luce di contorno
  del tempo (sole, nuvole, pioggia, tramonto), niente contorno nero; la testa di Vito è dipinta a mano.

## Movimento (prima taratura)

| Cosa | Valore | Perché |
| --- | --- | --- |
| Corsa massima | 250 px/s | ~4 Vito al secondo: veloce come Hornet |
| Accelerazione | da 0 al massimo in 0,08 s; frenata in 0,06 s | reattivo, niente ghiaccio |
| Salto | alto fino a ~150 px (~2,4 Vito), apice in ~0,32 s | gravità 2800 px/s², spinta 905 px/s |
| Salto variabile | lasciando il tasto la velocità in salita × 0,45 | salti corti e precisi |
| Caduta | gravità × 1,6 scendendo, massimo 690 px/s | si sale morbidi, si scende decisi |
| Coyote time / buffer del salto | 0,09 s / 0,12 s | perdona i salti al bordo |
| Dash-ombra | 0,18 s, ~150 px, poi 0,42 s di attesa; uno in aria; si sblocca al livello 2 | Vito diventa ombra: passa attraverso persone, onde e grate "d'ombra" |
| Muro | scivola (max 185 px/s) e salta via dal muro | serve nei livelli verticali |
| Tuffo | ↓ + azione in aria; sulle cose elastiche rimbalza e ricarica il dash | il pogo di Hollow Knight, senza armi |

## Niente armi: si scappa

Vito non combatte. I nemici sono ostacoli con un carattere: si evitano, si confondono, si superano.

- **Agenti dell'immigrazione colombiana** (caricatura, niente stemmi veri): pattugliano e, se ti vedono,
  ti inseguono. Se ti prendono sei "deportato": si riparte dall'ultima canna. Le fughe sono i momenti più tesi.
- **Loquitos de la calle**: imprevedibili, scatti improvvisi, roba lanciata dai balconi.
- **Ragazzi del barrio con la cassa**: onde sonore di reggaeton da saltare o da attraversare col dash-ombra.

Mosse:
- **Dash-ombra**: Vito diventa ombra e passa attraverso persone e onde. Si sblocca al livello 2.
- **Tuffo** (↓ + azione in aria): a piedi in giù; rimbalza sulle cose elastiche (toldos dei negozi, tetti
  di macchine e bus, la testa di chi sta sotto, che resta stordito ma senza farsi male). I ferri fanno male.
- **Cuffie** (livello 4): Vito se le mette e le onde di reggaeton non gli fanno più niente.

Oggetti trovati per strada (usi limitati):
- **Arepa**: si lancia; chi la trova si ferma a mangiarla (distrae).
- **Flash del telefono** (↑ + azione): acceca per un attimo chi ha davanti.
- **Buñuelos e mazamorra**: ridanno vita.

Pausa: **Esc** (o P, o Start sul pad) ferma il gioco e i suoni e apre il menu: continua, torna al titolo (partita nuova),
esci dal gioco (la pagina dei giochi del GoGoBar).

## Cosa si riusa dal sito

- Account, GoGoldBar, classifica (`risorse/js/`, `classifica.js` come negli altri giochi), radio del sito.
- Effetti sonori CC0 di Corri Marf (`giochi/corri-marf/sfx/`: passi, salti, atterraggi, fruscii, colpi) e le voci di Vito.
- Le immagini di Corri Marf **no**: lo stile è diverso. Servono solo come riferimento (com'è Vito, com'è la Laurentina).

## Riferimenti

Foto, mappe e dati veri dei posti stanno in `riferimenti/vito-a-roma/` (nella radice del repo, non tracciata da git):
servono per disegnare, non si pubblicano.
