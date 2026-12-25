# I giochi

Stato a fine novembre 2026. Per i numeri esatti fa fede il codice: qui c'è quello che serve per orientarsi e le decisioni già prese con Leo, da non rimettere in discussione senza chiedere.

## La Bisca der Tromba · `giochi/bisca-del-tromba/`

Casinò con il "Tromba" come croupier. Il titolo si scrive "La Bisca der Tromba", la cartella resta `bisca-del-tromba`.

- **Struttura:** `index.html` contiene lobby, blackjack, economia, trofei (`TROFEI`) e il registro `ORIGINALI`. Ogni altro tavolo ha il suo `nome.js` + `nome.css` caricati con `?v=N`. Il tavolo attivo è `body[data-gioco=lobby|blackjack|roulette|slot|plinko|portiere|mine|...]`.
- **Tavoli:** blackjack, roulette, slot "Cinquegirelli", Plinko, Il Portiere, Mine, e una seconda fila di "originali" (Hi-Lo, Dice, Torre del Drago, Talpe, Keno, Tromba Time, "Attraversa la Colombo") costruiti su `originali.js` (`ogBase(id, {...})`). La Colombo (`tavoli/colombo.js`, tasto C) ha le tabelle dei 4 livelli in `CC_LIV` (24 corsie, RTP 96,5%, fino a ×12.000; si muore investiti, nel tombino, portati via dal gabbiano o presi dal cinghiale) e i suoni CC0 in `assets/colombo/`.
- **Economia a buy-in:** tavoli da 100 / 1.000 / 10.000 / 100.000 GGB pagati dal portafogli GoGoldBar. Fiches in % dello stack, puntata massima 30× il buy-in, fiches congelate a 60×, salto automatico al tavolo superiore a 100× (slot, plinko e simili saltano appena raggiungi il buy-in successivo). Cash-out solo dopo 20 giocate; in bancarotta il resto torna al portafogli.
- **Regole confermate da Leo:** il banco sta su soft 17, A+10 dopo uno split vale blackjack (3:2). La moneta del blackjack (`#moneta-btn`) arrotonda lo stack in modo equo.
- **RTP:** ogni tavolo è tarato tra ~94% e ~99% (simulazioni). Cap delle vincite 1000×.
- **Classifica unica:** `bisca/profitti/<chiave>` = `{ nome, punti, tavolo, data }`, `punti` = miglior profitto di un cash-out (cash-out − buy-in), anche negativo. API `window.BiscaClassifica` in `classifica.js`. I salvataggi falliti restano in `localStorage` `biscaClassificaPendenti.v1` e si ritentano.
- **Partite a metà** (mine, portiere, hi-lo, torre, talpe) salvate nelle stats dell'account e chiuse al ricaricamento.
- Voci del croupier in `assets/voci/`; le battute nei fumetti le scriverà Leo.

## Corri Marf! · `giochi/corri-marf/`

Endless runner laterale su canvas, in un solo `index.html` (JS ES5 in una IIFE, quasi 5.000 righe). Marf corre a destra per Roma (Laurentina, EUR, Garbatella) e tre ragazze lo inseguono.

- **Comandi:** salto, doppio salto, scivolata; canne lanciate con freccia destra o swipe in su. **Non limitare mai i controlli**, neanche nel boss: Leo ha già bocciato due volte la scivolata limitata.
- **Vite:** 3 colpi e sei preso. **Punteggio:** solo i metri. Le canne raccolte vanno nel portafogli del gioco e si spendono nel Crivo Shop e nell'Officina di Vito (potenziamenti in `upg/`).
- **Boss "MaDeLucata"** ogni 10 km (circa 8 minuti di corsa, ~267 canne). Tutto (prezzi, effetti, frequenze) è calibrato sul boss a 10 km.
- **Altro:** palazzi in cui entrare (corridoi alto/mezzo/basso), missioni giornaliere, 41 trofei (salvati come `upg/tr_<id>`), formazioni di ostacoli, sciame di jet.
- **Firebase:** `corrimarf/classifica` e `corrimarf/giocatori/<chiave>` (canne, upgrade). Un campo nuovo del giocatore va aggiunto sia a `salvaGiocatore` sia a `firebase/regole.json` (lì c'è `$altro: false`).
- **Cartelle:** `ogg/` ostacoli, `sfondo/` quartieri e landmark, `palazzo/`, `boss/`, `shop/`, `sfx/` (licenze in `LICENZA.txt`), `fx/` particelle.
- **Personaggi:** ritagliati da fogli con le parti del corpo (testa, busto, braccia, gambe) e animati con uno scheletro in canvas (`RIG_DATI`).
- **Stile UI:** font Chakra Petch, angoli smussati, bottoni a parallelogramma.
- **Test:** `#prova` = invincibile e `window.corriMarfProva`; `#beta` = boss a 500 m con 30 canne, punteggi non salvati.
- Accesso a pagamento: 5.000 GGB.

## Resident Crevil: morte sul greppo · `giochi/resident-crevil/`

Horror 3D in prima persona di notte nei boschi di Capricchia (vicino ad Amatrice), stile Slender + Alien Isolation, con look PS1. Ex "Slenderrino" (`giochi/slenderrino/` è un redirect).

- **Tecnica:** three.js r170 in `lib/`, codice in `gioco.js` (moduli ES), stile in `stile.css`. Render a bassa risoluzione con vertex snapping e dither (`ps1Shader`), texture 64 px in `texture/ps1/`. Bersaglio prestazioni: da un Poco F4 fino a un iPhone SE.
- **Mappa:** quadrato reale di 1300 m scalato a metà (`SCALA = 0.5`). I dati in `mappa/` sono in metri reali, le costanti in `gioco.js` in metri di gioco.
- **Storia:** il giocatore è Crivo. Guerrino (87 anni) è la spalla comica: ti accompagna alla Fonticella e poi prende a pugni gli alberi. Papi (uomo col cappotto nero, ~4,5 m) è l'entità che ti vuole portare dai suoi figli (Caro e Bimba). Raccogli 10 Polaroid (foto vere di Leo e degli amici, pixelate: `texture/ps1/polaroid.png`; nel codice si chiamano ancora `FOGLI`); alla 3ª Guerrino ti dà la roncola. Dalla 3ª combatti Caro, alla 7ª Bimba; con tutte e 10 si apre la casa di Papi, dove lo affronti. Stato del rework: `giochi/resident-crevil/REWORK.md`.
- **Regia della tensione (22/12):** `REGIA` in `gioco.js`. Mentre Papi c'è la tensione sale (vicino, visto, in carica); piena, o dopo `PRESENZA[Polaroid]` secondi di agguato, se ne va. Poi un vuoto vero di `QUIETE[Polaroid]` secondi (80 s a 0 Polaroid, 16 s a 9, più lungo dopo un picco forte), mai più corto, comunque se ne vada (`sparisce`). Nella seconda metà del vuoto i segni da lontano e fuori vista (`segniQuiete`: ramo, frasche, passi, albero che si muove), sempre più vicini.
- **Boss fight (25/12):** `boss.js` (il corpo che sbatte su muri, colonne, lettini e pavimento; le mosse; candele e sassi che volano), `roncolaBoss` e `preparaBoss` in `gioco.js`. Papi gira intorno, poi carica (ti prende), artiglia o salta (ti feriscono, al secondo colpo ti prende). Le roncolate contano quando è scoperto, piantato contro una colonna, o mentre alza il braccio. Cinque e crolla col ragdoll. A 3 e a 1 vita urla e si spengono le candele. In casa `suoloIo` è il pavimento vero (`PAVIMENTO`).
- **Caro e Bimba appesi (25/12):** `appesi.js`, ragdoll congelato all'avvio, appeso ai ganci nella sala: dondolano, gocciolano, si possono colpire.
- **Pagine di prova:** `demo-boss/` (solo la boss fight), `demo-greppo/`. Con `?demo` il gioco non tocca salvataggio, classifica e trofei.
- **Arrampicata e Greppo (25/12):** tenendo premuto A / Spazio / SALTA ti arrampichi su tutto quello che è più ripido di 40° (`RIPIDO`, `scala`, `PARETE`), in tutta la mappa. Fino a 54° è un pendio: carponi, più piano; se molli ti rialzi. Oltre è parete: se molli resti appeso, all'indietro scendi, il fiato cala al doppio della corsa. Cadendo dal ciglio, o a metà parete senza fiato, hai due secondi per premere A a raffica (`QTE`: 7 colpi): dal ciglio ti tiri su, dalla parete scivoli fino in fondo. Sennò muori. Le mani (telefono e roncola a faccia in giù, gomiti) stanno in `mani-greppo.js`; pagina di prova `demo-greppo/`.
- **Papi arrabbiato (25/12):** `FURIA` in `gioco.js`. Se gli guardi gli occhi verdi la rabbia sale: 3,5 s al centro dello schermo, 15 s sul bordo, esponenziale in mezzo. Piena: urla, occhi rossi, stato `furia`, velocità fino a `FURIA.v` per `FURIA.durata[Polaroid]` secondi. Battito e fiatone fissi, grida da `sfx/urla.mp3` (canale `furia` del mixer). Il fischio parte nel fotogramma in cui si vede il verde e dura almeno 0,7 s (`FISCHIO`).
- **Nascondersi (25/12):** B (tasto, pad o touch) vicino a un cespuglio o un tronco con Papi entro 45 m: `io.dentro`, stato `cerca`. Per 50 s dopo non torna.
- **Papi e l'acqua (25/12):** se il fosso è fra voi non lo passa (`fiumeTra`, `rivaPapi`, stato `esita`): va avanti e indietro sulla sponda 7-11 s e se ne va. I ponti non gli servono.
- **Feticci (25/12):** `feticci.js`, copie ferme e innocue di Papi, senza occhi verdi: solo nei lampi e nella nebbia fitta.
- **Papi che si disgrega (dic 2026):** quando non ti caccia (`fugge`, `arrende`) e lo segui o gli vai entro 12 m, si sfalda in fumo e cenere al vento (`disgregaPapi`, `shaderSfalda`, granelli e sbuffi mossi nello shader in `DISGREGA`); poi torna lontano e fuori vista. `papi.visLibera` (`vedoPapi`/`lineaLibera`: terreno, case, ponti, tronchi, pietre, cespugli) dice se lo vedi. Il fischio "papi-in-vista" suona solo se sullo schermo ci sono i pixel verdi dei suoi occhi (`verdeVisto`: li conta la scheda video con una occlusion query, `contaVerde`; nel riflesso `verdeNellAcqua`). Prima della casa Papi non si vede mai davvero (`papiOmbra`, `LUCE_OMBRA`): sagoma annerita con gli occhi verdi anche alla torcia e nella presa; si scopre nella bossfight (Leo, 23/12). Jumpscare (`JUMP`, nel salvataggio, uno per tipo): alla 1ª Polaroid una sagoma nera con gli occhi verdi a una decina di metri alle spalle; Polaroid infestata (`fotoViva`: la foto `texture/ps1/polaroid-papi.png` si avvicina finché la figura stampata combacia con Papi vero, poi svanisce e lui resta: ombra ferma, sempre fuori dal cerchio della torcia); torcia che sfarfalla dopo la 3ª (`SFARFALLA`, lui c'è nello stesso fotogramma in cui torna la luce, a due metri, annerito, con un espiro rauco: `sfx/espiro.mp3`, lo stesso della presa); riflesso nella vasca della Fonticella (`RIFLESSO`, camera specchiata su una tela; resta finché lo guardi, poi mai più); Papi al posto di Guerrino al 2° ritorno alla Fonticella che si rifà Guerrino (`FINTO`, `MATERIALIZZA`). La presa (`animaPresa`, `TEMPI_PRESA`, `BOCCA`) è un movimento solo: dalla corsa in faccia, la mascella si spalanca, buio. Il suono "papi-in-vista" ora parte solo se vedi i suoi occhi verdi (`vedoOcchi`).
- **Versi e timpano (25/12, Leo):** il cigolio di porta (`scricchiolio`) si sente solo quando si apre la casa di Papi. Jumpscare della foto e colpo mortale di Caro/Bimba = `timpano`; Caro che si abbassa = `rantolo`; Papi colpito nello scontro finale = `papi-grido`, che ti accoglie in casa = `papi-urlo` (voce `papiGrida`, separata dalle frasche così non viene troncata). Canale del mixer: `versi`.
- **Cinghiale (25/12, Leo):** `lanciaCinghiale` fa partire due riprese lunghe quanto la corsa, `cinghiale-verso` (cinghiale vero) e `cinghiale-galoppo`; niente zoccoli ripetuti, erano "troppo meccanici".
- **Ferito (23/12):** Caro e Bimba ti ammazzano al secondo colpo; dopo il primo guarisci in 10 s (`FERITA`, `ferita.js`). Papi prende al primo.
- **Meccaniche:** telefono come torcia, batteria, telefono nella mano sinistra con mappa (GPS sempre attivo, carta che si scopre camminando) e scansione 5G da fermo, piano del rework in `giochi/resident-crevil/REWORK.md`, la Fonticella Petri è l'unica zona sicura, ogni Polaroid presa è un checkpoint e se muori torna tutto com'era in quel momento (batteria, power-up, tempi rimasti, carta; restano solo la penalità e i jumpscare già visti), torcia 30 minuti a batteria piena, corndog 3 minuti poi per sempre, pantofole 2 minuti, 4 minuti, poi per sempre (`DURATE`), il 5G scopre la carta col cono blu che fa il giro (`giraCono`), salvataggio in `localStorage` `residentcrevil.partita`. Difficoltà Normale e Incubo (Incubo ha la sua classifica e azzera alla morte).
- **Firebase:** `residentcrevil/classifica` e `residentcrevil/classificaIncubo` (tempo, più basso è meglio).
- **Audio:** colonna sonora di Leo (10 stem in loop sincronizzati, ognuno con il suo trigger). I volumi si regolano con `mixer.html`: Leo fa il mix lì e incolla in chat "Mix di Resident Crevil: {...}", e quei numeri vanno in `def` dentro `mix.js` (`CANALI`). Preferisci questo a cambiare volumi a orecchio.
- **Canzoni (22/12):** `musica/intro-papi.mp3` suona nel menu e si stacca a "Gioca"; `musica/morte-sul-greppo.mp3` esce da Caro come una radio (filtrata, posizionale) finché c'è, e sfuma in ~4 s quando muore (`aggiornaRadioCaro`). Lo stem `distanza` (casa di Papi) parte solo entro 50 m dalla casa.
- **Modelli:** GLB alleggeriti con gltfpack. Non mettere le clip di un export Rodin sulla mesh di un altro: gli scheletri sono diversi.
- **Debug:** `window.__crevil` (`PROVA.congela`, `PROVA.tempo`, `stato()`, `caccia()`, ...), `?veloce` accorcia le attese.
- Leo decide la direzione un pezzo alla volta: costruisci solo quello che chiede.

## Strumenti fuori dalla repo

Alcuni script di preparazione asset (ritaglio personaggi, sprite audio, texture PS1, preparazione musica, prove Playwright) e i file sorgente pesanti (WAV, ZIP dei modelli) stanno nei file di progetto di Leo, non in questa repo. Se ti servono, chiedili a Leo.
