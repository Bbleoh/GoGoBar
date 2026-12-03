# Livello 3 · La Avenida Guayabal (in moto)

Dal **Parque de las Chimeneas** (dove finisce il livello 2) verso nord lungo l'Avenida Guayabal, fino all'uscita per
**Las Palmas** (il livello 4: su per la montagna verso l'aeroporto, a piedi; il livello El Poblado non c'è più). Mezzogiorno,
sole forte. Niente uccelli. Vita di partenza: quella con cui si arriva.
**Approvato** (utente, 2026-11-29: "un livello in moto, una Suzuki GN 125 rossa sull'Avenida Guayabal"; la moto è di
Vito, parcheggiata vicino al parco; la camioneta di Migración lo insegue per tutto il livello; niente flash contro la
camioneta, niente casco; prima un tutorial vuoto e facile, che si può saltare dopo).

## L'idea
Excitebike + Celeste, sull'avenida più dritta di Medellín. Vista di lato come il resto del gioco; la strada ha **tre
corsie in profondità** (come nelle corse del livello 2) più la **ciclovia blu**. Appena Vito sale sulla sua moto, una
**camioneta di Migración** lo vede e parte l'inseguimento: non si ferma fino alla fine del livello.

## I comandi in moto
- **→ gas, ← freno.** La moto ha peso: parte con una spinta (una piccola impennata), frena decisa. **Le marce**
  (richiesta dell'utente, 2026-11-29: "la velocità deve poter crescere molto di più"): in quinta 420 px/s (~1 s per
  schermo e mezzo), 120 px/s in 0,3 s (tira forte in basso), 400 in ~2,2 s (lunga in alto); a ogni cambio un attimo
  di buco, il motore che cala di giri e lo sbuffo dello scarico. In discesa, atterrando dritti, col dash si va oltre
  (fino a 520). La velocità si sente: la camera guarda sempre più avanti (Vito verso il bordo sinistro), le righe del
  vento sopra i palazzi e sul marciapiede (mai sulle corsie), i capelli lunghi e dritti dietro, il motore che sale, il
  vento nelle orecchie.
- **↑ / ↓ cambia corsia** (anche la ciclovia, quando c'è).
- **Spazio: un saltello** (la GN scavalca huecos, tombini aperti, cordoli).
- **In aria ← / →: si inclina la moto.** Atterrare dritti tiene la velocità e dà una piccola spinta; atterrare di muso
  o di coda fa sbandare e rallentare (non si cade). In aria, sopra Vito, **la livella**: la lancetta è la moto rispetto
  alla strada dove atterrerà (verde dentro la finestra buona, rossa fuori). La moto torna piano dritta da sola; il gas
  tenuto dal salto la porta fino a dritta, non oltre (chi tiene → per andare non atterra di muso). Nel tutorial: "←
  ALZA IL MUSO, → ABBASSA IL MUSO", la finestra più larga, il fantasma bianco della moto dritta, e dopo un atterraggio
  storto il consiglio col tasto giusto ("IL MUSO ERA SU: PREMI → PER ABBASSARLO").
- **Shift: il dash-ombra** (la giacca del livello 2): si passa d'ombra nello spazio tra due veicoli.
- **Tamponare** (richiesta dell'utente, 2026-11-29): il muso nel didietro di un veicolo nella propria corsia (anche
  quello che inchioda) la prima volta è solo una botta: si rallenta di colpo, si sbanda, si rimbalza un po' indietro.
  Per 5 s si è **fragili** (la moto fuma e lampeggia rossa, nell'HUD la vita che si perderebbe lampeggia incrinata): un
  altro tamponamento in quei 5 s è cadere (col crac di lamiera e vetri). La vera perdita è che la camioneta si avvicina.
- **Cadere** (investiti da quello che arriva da dietro, un tombino aperto, una fila di coni presa in pieno, il secondo
  tamponamento, il reductor preso a tutta) costa una vita e si riparte dall'ultima ripresa (finite le vite, dagli ultimi
  musicanti).
- **Si urta solo quello che si vede** (richiesta dell'utente, 2026-11-29: "qualcosa urta senza essere disegnato"): le
  hitbox coincidono col disegno, controllato in automatico pezzo per pezzo (riferimenti/prove-ritorno/livello3/
  audit-ostacoli.py): la moto va dal fanalino dietro alla ruota davanti; in salita e in discesa (la loma, le rampe dei
  ponti) la moto, i veicoli e la camioneta sono girati con la strada e lungo la x sono più corti, e così le loro
  hitbox; cambiando corsia si urta solo chi è davvero accanto (prima bastava una macchina 30 px dietro); le file di
  coni stanno tutte dentro la loro hitbox; il fango ha la crosta chiara, che si vede anche sotto il ponte; le macchine
  ferme delle bahías non hanno un pixel sopra la riga della corsia 2 (2026-12-01).
- **Tutto si annuncia prima** (a 420 px/s lo schermo davanti è poco più di mezzo secondo): quello che inchioda accende
  gli stop quando gli si arriverebbe addosso in 1,6 s (e lo si vede); quello che arriva da dietro parte a 2,6 s e suona
  a 1,1 s; sul **bordo destro** le buche (il triangolo ambra), i tombini e i coni (rosso) nella loro corsia, e il
  reductor (la barra gialla e nera col rombo) quando mancano meno di 1,35 s e non si vedono ancora.
- **El reductor** (richiesta dell'utente, 2026-11-29: "dossi enormi agli incroci, ogni tanto, che obbligano a
  saltare"): il policía acostado gigante, di traverso su tutte le corsie (cambiare corsia non serve), giallo e nero.
  Prima: il cartello giallo REDUCTOR DE VELOCIDAD e quello rosso PELIGRO sullo spartitraffico, le righe bianche di
  traverso sempre più fitte; dopo, le strisce pedonali dell'incrocio. Preso per terra: piano si sobbalza, da 140 px/s
  una botta forte (si sbanda, resta il 55%), da 330 si cade. Saltato pulito: un premio di velocità; lo spazio con la
  ruota sopra (o appena prima) è **il calcio**, un volo lungo da far atterrare dritto (la spinta grossa). La camioneta e
  il traffico ci passano a passo: un salto pulito guadagna terreno.

## L'inseguimento
- La camioneta sta **dietro**, a una distanza che si sente: la sirena (più forte e più acuta quando è vicina), il
  rosso e blu che lampeggia sul bordo sinistro dello schermo, e quando è vicinissima entra nell'inquadratura. Dal
  megafono: "¡PARE LA MOTO!", "¡SUS PAPELES, MIJO!" (in italiano tradotte, come gli altri personaggi).
- **A elastico:** se si guida bene la distanza resta o cresce; gli errori la accorciano: cadere, sbandare in un
  atterraggio, fermarsi al rosso, restare dietro a una tractomula.
- **Si guadagna terreno** con le scorciatoie dove lei non passa (la ciclovia, il parqueadero sul marciapiede, sotto il
  ponte, lo spazio tra due bus col dash) e con gli atterraggi dritti. Anche lei si ferma nel traffico: una buseta che
  esce dalla fermata, una strettoia dei lavori.
- **Presi:** i funzionari fermano Vito e la scritta grande dice DEPORTADO! (in spagnolo anche in italiano, come
  ALTO AHI! al retén: gridati, non tradotti), e si torna agli ultimi musicanti con la camioneta di nuovo a distanza di
  sicurezza.
- **I numeri** (a 420 px/s): crociera 360 px/s, oltre 220 px di distanza accelera (al massimo fino a 490): col gas
  sempre giù resta a ~350 px, chi prende le spinte se ne va; ogni 15–21 s lo slancio (+110 per 3 s).

## Le sezioni (una cosa nuova ciascuna, come le stanze di Celeste)
0. **El parqueadero: il tutorial** (vuoto e facile). Uscendo dal Parque de las Chimeneas: la **GN rossa** parcheggiata
   nel parqueadero accanto al parco, il cuidador col gilet arancione. ↑ per salire. Nel parqueadero vuoto si fa un comando
   alla volta, con l'istruzione chiara in alto (nelle due lingue) e la spunta quando è fatto: gas, freno, cambia corsia,
   saltello (un cono), in aria inclina e atterra dritto (una rampetta), dash tra due macchine parcheggiate. Fatto tutto,
   il cancello si apre sull'avenida: la camioneta di Migración lo vede (¡ALTO AHÍ!) e parte l'inseguimento.
   **Si salta:** chi riparte dopo essere stato preso o caduto ricomincia al cancello; tornando al livello un'altra volta
   il tutorial si salta con ↑.
1. **La salida** (~57 s, 24 100 px; era 26 500). Viale largo: gas, freno, corsie; huecos e rattoppi. Qui si impara che la
   camioneta c'è. Una cosa nuova alla volta, da sola sulla strada vuota: la **macchina che inchioda** davanti (gli stop
   lampeggiano prima, lo stridio), il ritmo delle buche da una corsia all'altra, il primo **tombino aperto** col ramo,
   la **macchina che arriva da dietro** a tutta nella corsia di Vito (i fari, il clacson, la freccia bianca e gialla sul
   bordo sinistro, il rombo che cresce: niente sirena, non è la camioneta; investiti si cade), il primo **reductor**
   all'incrocio, la ciclovia col cordolo e il blocco lento su tutte e tre le corsie. Poi i remix (come le stanze di
   Celeste): due corsie chiuse da un tombino e una buca con una macchina nella terza; quella da dietro col camion lento
   accanto; quella che inchioda col tombino dove si scapperebbe; il reductor subito dopo una che inchioda; il tratto
   fitto (il taxi del cliente, quella che inchioda, quella da dietro); il reductor con quella da dietro che arriva; la
   strada rotta (le buche a scacchi su tutte le corsie, con le macchine in mezzo).
   Il finale: **la loma** (richieste dell'utente, 2026-11-29: "più alta, più panoramica"): la strada sale a 45° di 220 px
   con tutte le corsie, un piano lungo in cima (760 px, ~2 s), e riscende a 45°. In salita si rallenta (in cima ~350
   px/s), in discesa si prende; la camioneta in salita rallenta. La loma serve a far vedere **lo sfondo del gioco** (le
   Ande vere e la città di mattoni di arte/sfondo.js, approvati: gli stessi strati dei livelli 1–2, solo messi più su):
   sulla loma niente palazzi né case, di là solo il muretto con la ringhiera lungo tutta la strada (e i pali coi cavi);
   in cima il mirador (il cartello MIRADOR VALLE DE ABURRA, le panchine, la gente che guarda, la chaza; niente pali né
   alberi) e la camera guarda un po' più su. Ai piedi della loma e accanto alle rampe, giù in strada, le torri alte di
   mattoni: salendo se ne vedono i tetti (e sotto lo sfondo non resta mai il cielo: lo strato più vicino continua in
   basso con la sua strada in ombra). Dalla cresta, a tutta, si vola oltre la discesa sopra i tetti e si atterra in
   piano (la livella lo mostra). Di qua il muro di contenimento con la ringhiera. In fondo il vallenato fuori dalla
   tienda.
2. **Los talleres** (~53 s, 22 100 px; era 24 000). Di là officine e ricambi una dopo l'altra (AUTOMOTRIZ, BATERÍAS, LLANTAS,
   RECTIFICADORA...), di qua **la bahía** davanti alle officine: la corsia 3 con le macchine ferme dei mecánicos, le
   gomme impilate e i bidoni sul marciapiede. **La bahía è un parcheggio, non una corsia** (richiesta dell'utente,
   2026-12-01: "le macchine parcheggiate sembrano occupare una corsia intera"): le macchine ferme urtano solo nella
   corsia 3, ma erano disegnate con le ruote 3 px sopra il cordolo e la carrozzeria alta 19 px copriva tutta la corsia 2
   (10-11 righe sopra la sua riga): sembravano ferme in mezzo alla strada. Ora il parcheggio è ricavato nel marciapiede,
   come le bahías vere: il cordolo rientra di 11 px (le punte inclinate), lì la corsia 3 è più vicina a noi e le
   macchine ci stanno dentro tutte, sotto la riga bianca continua della corsia 2 (che resta libera alla vista: chi ci
   passa ha le ruote sopra i tetti delle macchine ferme); il fondo di lastre di cemento, più chiaro dell'asfalto; i posti
   dipinti in tralice, uno per macchina (ogni macchina ferma sta nel suo posto); la P blu sul marciapiede ai due capi.
   Chi entra nella bahía (la GoGoldBar, la moto, quella della retro) scende col fondo; le hitbox non cambiano. Le cose nuove, prima una alla volta: **la macchina che esce in
   retromarcia** dalla bahía (quando Vito ci arriverebbe in 2,6 s: le luci bianche della retro e il bip-bip-bip, esce
   piano all'indietro nella corsia 2 e ci resta ferma con le quattro frecce finché Vito arriva, poi parte; sul bordo
   destro il triangolo rosso dei veicoli fermi), tre di fila; **la tractomula** verso la Mayorista (lunga 122 px, alta,
   a ~175 px/s: non si salta, la si sorpassa), poi due affiancate sfalsate con quella da dietro che arriva nella corsia
   libera; il reductor con la tractomula che rallenta davanti; **il semaforo col conto alla rovescia** (il palo giallo,
   le due lanterne, i secondi nella scatola nera; il cartello SEMAFORO prima, le strisce, lo spartitraffico aperto): il
   primo, a tutta, si passa col giallo. Poi insieme: la retro accanto alla tractomula, la retro con quella che inchioda;
   **il secondo semaforo scatta rosso quando si arriva**: le macchine ferme alla riga, dalla calle il traffico che
   attraversa (macchine, taxi, moto viste di fronte, giù lungo le strisce: prese in pieno si cade; d'ombra si passa).
   Aspettare il verde costa (la camioneta passa il rosso piano, con la sirena, ma arriva): passare tra uno e l'altro, o
   d'ombra. Il tratto fitto, l'ultimo reductor. Nella bahía un buco tra le macchine ferme: ci si
   entra dalla corsia 2 e se ne esce prima della prossima (la GoGoldBar che c'era è stata tolta il 2026-12-03: troppo in vista).
3. **Las obras del Metroplús** (~21 s, 8 900 px; erano ~60 s e 24 000 px: richiesta dell'utente, 2026-11-30, "the
   construction phase should be way shorter"). Sullo spartitraffico i lavori della linea: la terra smossa, la
   rete verde (polisombra) sui paletti, le escavatrici gialle, i tubi di cemento, i cartelli OBRA METROPLUS. In strada
   **le barriere** di plastica a strisce bianche e arancioni (e prima una fila di **coni**) che chiudono le corsie
   (prese in pieno si cade; sul bordo destro il triangolo rosso). Le cose nuove, una alla volta: **la strettoia**, due corsie chiuse e una aperta, dove la
   camioneta, larga, va piano (300 px/s); **il fango** (la pozzanghera marrone: per terra si scende a 190 px/s, gli
   schizzi); **la rampa di terra** (il cumulo battuto con le tavole: il primo salto vero, ~90 px, da far atterrare
   dritto); **la zanja**, lo scavo nero coi ferri che spuntano, dietro la rampa tra le barriere: per terra ci si cade
   dentro, dalla rampa ci si vola sopra. Poi le due rampe sfalsate col fango in mezzo, davanti al lote dei lavori, con
   **la GoGoldBar** in aria sopra la rampa della corsia 0 (ci si arriva solo saltando a tutta); e il gran finale, **il
   salto lungo** sopra la zanja grande (serve velocità). In fondo, finiti i lavori, **il trío** seduto fuori
   dall'ESTADERO EL TRIO (chitarra, tiple, bandola: un bambuco in 6/8), la seconda ripresa grossa.
   Tolti accorciando (erano le ripetizioni): la strettoia col fango, il reductor dei lavori, la tractomula nella
   strettoia, lo slalom dei coni (i coni restano solo prima della prima strettoia), la rampa e la zanja dopo quella che
   inchioda, l'ultima strettoia, e il riempitivo tra un pezzo e l'altro.
4. **El puente de la Calle 10** (~52 s, 21 800 px; era 24 000). **Il bivio** (il cartello verde PUENTE CALLE 10 prima): le
   corsie 0 e 1 salgono sul cavalcavia (la rampa a 45° col muro di cemento coi graffiti e le ringhiere, il piano alto
   80 px: da lassù lo sfondo, le Ande e la città; dalla cresta, a tutta, **il salto lungo** oltre la rampa che scende,
   da far atterrare dritto); le corsie 2 e 3 passano **sotto**: la soletta sopra, i piloni di cemento coi graffiti a
   turno nella corsia 2 e nella 3 (lo slalom: presi in pieno si cade), l'asfalto dipinto a strisce rosse e gialle (la GoGoldBar
   nella corsia 3 tra i piloni è stata tolta il 2026-12-03: troppo in vista). Tra il ponte e la strada sotto non si passa. **La camioneta prende
   sempre il ponte** (e da lassù non prende chi passa sotto). Tra un ponte e l'altro i remix di prima: il semaforo,
   la bahía con la retro, la tractomula, **due reductores di fila**. Il secondo ponte più alto (90 px) e più lungo:
   sopra arriva quella da dietro, sotto i piloni più fitti col fango tra due piloni (lì conviene rallentare, o salire),
   e la buca nella corsia 3 appena finiti i piloni (prima stavano sotto un pilone: non si vedevano). Poi il tratto
   fitto (quella che inchioda, quella da dietro, la strettoia col fango, la tractomula).
5. **El mural** (~25 s, 10 400 px; era ~40 s, 16 000 px). Un momento di respiro: la strada si allarga (quattro corsie,
   la quarta con la sua riga), poco traffico; prima, **la unidad deportiva** (un tratto aperto: le canchas dietro la
   malla verde, e le Ande); poi di là, al posto dei palazzi, **il muro di contenimento col murale**. Rifatto su
   richiesta dell'utente (2026-12-01: "il graffito enorme è orribile, fallo più corto e cambia il disegno"): era lungo
   7400 px, la griglia al neon col fondo scuro e una fila di parole d'oro ripetute (GUAYABAL, MEDALLO, PARCE...) col
   telefono rosso, il pelado e il robot (dal murale vero, web-telemedellin-mural-guayabal-2026.jpg); ora è **un pezzo
   solo di 1800 px** (~4 s a tutta), alla maniera dei murales della Comuna 13, una composizione unica che si legge
   anche a tutta: il **sole** al centro e i suoi **raggi** su tutto il muro, caldi a sinistra (l'alba: arancione, rosa)
   e freddi a destra (la sera: rosa, viola, blu); sotto, per tutta la lunghezza, **la montagna con le case della
   comuna** una sull'altra (i colori, le finestre accese, i tanques, qualche albero); sopra, da sinistra, **il colibrí**
   che beve dall'**heliconia**, **GUAYABAL** a lettere grosse (una volta sola: il giallo che scende al rosso, l'ombra
   viola), **l'orchidea** (la flor de mayo) e le **mariposas amarillas** che volano verso il centro; al centro **la
   faccia** della donna dai capelli ricci pieni di fiori (girasoli, ibiscos), gli occhi chiusi, gli orecchini d'oro e il
   collare di chaquiras, col sole dietro la testa; a destra **il metrocable** con le cabine rosse sopra le case, **il
   tucano** sul ramo, altre mariposas, i fiori grandi e **la guacamaya** in volo; in fondo la fascia a triangoli come un
   tessuto. Ogni figura col contorno scuro, a pixel come il resto (arte/guayabal.js, murale()). Le piante che pendono in
   cima. Sullo spartitraffico lì solo qualche palma, così il murale si vede. Davanti alla faccia (un po' a sinistra:
   lui e il cartello stanno davanti ai capelli, la faccia si vede tutta) **il fotografo di strada** col treppiede e il
   cartello FOTO, con sopra la GoGoldBar: chi gli passa davanti piano (sotto 150 px/s) si prende la foto col flash e
   **la GoGoldBar**, che vola da Vito; ma rallentare costa, la camioneta si avvicina, e appena passato arriva quella da
   dietro. Accorciato il murale, quello che c'era dopo (i palazzi, il traffico che cresce) è venuto avanti tale e
   quale: tornano i palazzi e il traffico cresce (si arriva all'ora di punta); in fondo **la chirimía** in piedi fuori
   dal CAFE LA CHIRIMIA (clarinetto, redoblante a tracolla, bombardino; camicie bianche e pañuelo rosso), la terza
   ripresa grossa.
6. **Hora pico / la fuga** (~53 s, 22 400 px; era 24 000). L'ora di punta: traffico fitto e più lento (180–230 px/s), la camioneta
   vicinissima (l'elastico più corto: col gas sempre giù resta a ~300 px invece di ~400). Le cose nuove, prima una alla
   volta: **la buseta che lascia il paradero** (la fermata: la caseta col cartello PARADERO e il pannello delle rutas sul
   marciapiede di qua, la corsia 3 più chiara con la riga gialla e BUS dipinto; la buseta ferma con la freccia già accesa e
   sul bordo destro il triangolo giallo nella corsia 2; quando Vito ci arriverebbe in 1,3 s lo sbuffo nero del diesel e il
   clacson, ed entra piano nella corsia 2 davanti a lui, poi va lenta), da sola con le corsie 0 e 1 libere; poi col
   traffico nella corsia accanto (si scappa nell'altra, o si frena); poi **il paradero con due busetas** (la GoGoldBar in mezzo tolta il 2026-12-03) in
   mezzo: quando la prima esce ci si infila nella fermata dietro di lei, si prende la GoGoldBar e se ne esce prima della
   seconda, che resta ferma (la gente che sale). **El trancón**: le tre corsie quasi ferme (45–55 px/s, macchine, taxi,
   busetas e camion quasi attaccati, che si muovono in blocco) e accanto **la ciclovia**, dove la camioneta non entra: la
   prima fuga (nella ciclovia le buche e un tombino da saltare). Poi i remix: il taxi del cliente, quella che inchioda, la
   buseta che esce prima del semaforo col conto alla rovescia (in ciclo), il reductor della CALLE 34. **El lote**: un altro
   lote baldío (un tratto aperto, come quelli delle sezioni 1–5: niente palazzi, dietro le Ande e la città come sono);
   poco traffico, quella da dietro. Poi la buseta che esce con quella da dietro che arriva, e con quella che inchioda.
   **Los dos buses**: il muro di due busetas e una tractomula affiancate, piano (160 px/s), su tutte le corsie: si passa
   solo d'ombra, nello spazio tra le due busetas, e la camioneta, finché è vicina, resta bloccata dietro (la seconda
   fuga); poi il secondo muro (un camion e due busetas, un po' sfalsati).
   **Il finale:** il cartello verde annuncia LAS PALMAS / AEROPUERTO JMC; all'incrocio la coda è ferma al semaforo rosso
   nelle corsie 0–2 (gli stop accesi, in fondo alla corsia 2 una buseta), la corsia 3 è l'uscita (LAS PALMAS dipinto e le
   frecce). Da lì la moto va da sola nella corsia dell'uscita (niente più la fa cadere); la camioneta va dietro a Vito
   verso l'uscita ma resta **incastrata in coda dietro la buseta**, col megafono ("¡MUEVA ESA BUSETA!", "¡VUELVA ACÁ,
   MIJO!", "¡SE NOS VOLÓ!"). Sotto il cartello verde LAS PALMAS / AEROPUERTO JMC con la freccia piegata e la targhetta
   gialla SALIDA, dalla nariz zebrata l'uscita si stacca dalla Guayabal e viene verso di noi (col suo cordolo e il suo
   marciapiede, l'aiuola in mezzo); la camera resta ferma sull'incrocio, la camioneta in coda e il cartello, e Vito se ne
   va giù per l'uscita, fuori dallo schermo. Il riepilogo dice LAS PALMAS; con lo spazio si passa al livello 4 (vita e
   giacca si portano dietro), dove la GN resta senza benzina alla prima fonda.

**Musicanti** (punti di ripresa): tre, sul bordo della strada tra una sezione e l'altra (stili da decidere: vallenato
fuori da una tienda, un trío, una chirimía). **GoGoldBar:** una per sezione dalla 2 alla 6, fuori dalla linea veloce.
**Durata:** ~4 minuti e 20 di avenida, più il tutorial (erano 5 e mezzo: richiesta dell'utente, 2026-11-30, "shorten
a bit the bike level, the construction phase should be way shorter"; i lavori da ~60 a ~21 s, e dalle altre sezioni
lunghe, tranne il murale, tolto un 6–10% di riempitivo tra un pezzo e l'altro; 2026-12-01, il murale da 7400 a 1800 px:
la sua sezione da ~40 a ~25 s).

## Arte (dalle note in riferimenti/vito-a-roma/guayabal/NOTE.md)
- **La GN 125 rossa:** serbatoio a goccia rosso, faro tondo cromato, sella nera a gradino, manubrio alto, scarico cromato.
- **La camioneta di Migración:** doppia cabina bianca, la fascia verde, la barra delle luci, la scritta MIGRACION; i due
  funzionari caricaturali (uno guida, l'altro col megafono dal finestrino).
- **L'avenida:** capannoni bianchi, officine con insegne rosse e bianche, palazzi di mattoni a 3–5 piani, cavi ovunque
  sui pali di cemento, cartelli verdi ("Vía de la Moda", "Terminal del Sur"), semafori gialli sui bracci, la ciclovia
  blu, lo spartitraffico verde con gli alberi, i lampioni a doppio braccio; i taxi gialli, le busetas, le moto, le
  tractomulas.
- **I tratti aperti** (richiesta dell'utente, 2026-11-29: "un 10% del livello senza palazzi"): cinque tratti lunghi
  (1900-2050 px, in tutto ~10 000 px; col lote dell'ora di punta, 1600 px, un decimo del livello, e con la cima della
  loma di più) in punti diversi di ogni sezione, dove di là non c'è nessun palazzo e dietro si vedono le Ande e la città dello sfondo approvato (solo
  scoperte, mai ridipinte). Per terra solo cose basse, e reti e pali sottili che lasciano vedere: nella 1 **el lote
  baldío** (la terra rossa col monte a ciuffi, il muretto di blocchi rotto, gli escombros, le matas de plátano, SE VENDE
  LOTE); nella 2 **il parqueadero di una bodega chiusa** (la malla, l'asfalto vuoto con le erbacce, il portón col
  lucchetto e ARRIENDO, la caseta del vigilante, il camioncino sui blocchi, il lampione spento); nella 3 **el lote
  despejado** dei lavori (la terra spianata, la rete arancione, la ghiaia e la sabbia, il container OBRA, i bagni blu, i
  tubi, i ferri, OBRA METROPLUS); nella 4, appena sceso dal primo ponte, **la orilla de la quebrada** (la baranda,
  l'acqua che scorre, la riva coi sassi, le heliconias, i guaduales); nella 5, prima del murale, **la unidad deportiva**
  (la malla verde alta, le canchas con le righe, gli arcos, i tableros, i reflectores, i pelados che giocano, il
  cartello); nella 6, nell'ora di punta, di nuovo **un lote baldío**. Sullo spartitraffico lì niente chiome larghe: qualche
  palma e i lampioni.

## Deciso
- Niente casco (i capelli al vento). Niente flash contro la camioneta.
- Gli stili dei musicanti (li sceglie Claude): vallenato fuori da una tienda, un trío di cuerdas, una chirimía.
