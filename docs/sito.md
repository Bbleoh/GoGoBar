# Il sito: moduli comuni

Riassunto di come funzionano i pezzi condivisi da tutte le pagine. L'API completa di ogni modulo è scritta in testa al suo file in `risorse/js/`: leggi quella prima di cambiarlo.

## contenuti.js

Script classico che definisce `CONTENUTI` e le liste piatte `TUTTI_I_VIDEO` e `TUTTI_I_BRANI`. Le pagine calcolano comunque le liste da sole, per difesa.

- `giochi`: card `{ titolo, descrizione, link, immagine, tag, inEvidenza, inArrivo }`.
- `video`: playlist `{ playlist, video: [{ titolo, youtube }] }` (Manicalde, Memozzi, Kasti, Sketch, D'autore, Videoclip). Video YouTube "non in elenco".
- `musica`: album `{ album, copertina, retro?, mappa?, sblocco?, brani: [{ titolo, artisti, prod?, file, durata }] }`. Album: "OG Tracks", "MSF EP", "Re-edit 2026" (a pagamento in GGB), più album segreti sbloccabili giocando ("Corri Marf! OST", "La Bisca der Tromba OST"). `copertina` vuota = segnaposto disegnato da `risorse/js/copertina.js`. `mappa` = zone `[left, top, w, h]` in % sul retro, una per brano: la tracklist cliccabile.
- `chiSiamo`: `membri` (10 × `{ nome, foto }`, foto in `risorse/img/membri/`) e `luoghi` (`{ nome, lat, lon, livello, chi }`, livello 0/1/2, `chi` = i membri che si accendono sotto la mappa al clic) per la mappa a calore su `risorse/img/planisfero.svg`.

Ogni volta che lo cambi, alza `contenuti.js?v=N` in tutte le pagine.

## Account senza password (risorse/js/account.js, risorse/js/account-ui.js)

- Ogni dispositivo fa login anonimo su Firebase (REST Identity Toolkit, niente SDK) e ottiene un `uid`.
- L'account ha come id l'`uid` del dispositivo che l'ha creato. Un secondo dispositivo si collega con un codice di 6 caratteri (mostrato `K7M-4QX`) valido 5 minuti, generato su un dispositivo già collegato. Lo stesso codice serve a recuperare l'account su un telefono nuovo.
- Database: `account/<id>` `{ nome, creato, dispositivi/<uid> }`, `uid2account/<uid>`, `nomi/<chiave>` (nomi unici), `abbinamenti/<CODICE>` `{ account, scade }`.
- **Google** è una chiave in più: un `uid` suo tra i `dispositivi` dell'account, col nome `Google`. I dispositivi già collegati non cambiano accesso; chi rientra con Google riceve un `uid` anonimo nuovo. Finché Google è collegato, uscire dall'ultimo dispositivo non cancella l'account.
  - Si va su Google e si torna su `profilo/` (`response_type=id_token`, niente script di Google). `GOOGLE_ID` in `account.js` è l'ID client OAuth web (pubblico): vuoto = Google spento. Ogni dominio che lo usa va tra gli URI di reindirizzamento autorizzati, come `https://gogobar.org/profilo/`.
  - L'email resta solo in Firebase Authentication, mai nel database.
  - Nella console non attivare la pulizia automatica degli utenti anonimi: cancellerebbe gli accessi dei dispositivi.
- Un nome preso in `nomi/` può essere scritto solo dai dispositivi di quell'account (REST con `?auth=idToken`).
- Nei giochi si gioca solo col proprio account: niente ospiti, niente cambio giocatore, niente omonimi.
- `account-ui.js` disegna il pulsante 👤 e le finestre (home, profilo). La Bisca linka invece alla home `#account`.

## GoGoldBar, la valuta (risorse/js/gogoldbar.js)

- Un portafogli per account, uguale su tutto il sito: `ggb/<idAccount>` `{ saldo, click, guadagnati, spesi, trofei, sbloccati, brani, video, oggi }`. I numeri cambiano solo con incrementi lato server.
- Si guadagna cliccando il maneki neko in home: 1 GGB a clic più i trofei (+1 per album base ascoltato tutto, +1 per playlist vista tutta, +1 per il "+1" raro nel ticker, +5 per gruppi di trofei di Corri Marf e della Bisca).
- Limite del giorno: i trofei contano per i primi 2.500 click (`LIMITE_CLICK`), poi 1 GGB a click fino a mezzanotte italiana. Il conto sta in `ggb/<idAccount>/oggi` `{ g, n }` e vale su tutti i dispositivi; senza le regole Firebase nuove resta solo nel browser.
- Sblocchi a pagamento: Corri Marf 5.000 GGB (gratis per chi aveva già progressi), Re-edit 2026 10.000 GGB.
- La Bisca usa GGB: il buy-in esce dal portafogli e il cash-out ci torna.
- Il simbolo è solo il glifo di Leo (font di un carattere a U+E000 dentro il file, `GoGoldBar.valuta(n)`). Niente lingotto: è stato provato e tolto.
- I clic in attesa stanno in `localStorage` `gogoldbar.click.v1` e partono con `keepalive`.

## FOMO e Marketplace (fomo/, marketplace/, risorse/js/avatar.js, risorse/js/gogome3d*.js)

- **Gogome** (nome scelto da Leo, non si traduce) = l'omino di ognuno, fatto di pezzi. Pezzi, colori, rarità, prezzi e gatti stanno in `risorse/js/avatar.js`; la forma in 3D in `gogome3d-*.js` (stesso id senza categoria). Per aggiungerne uno: `P('categoria.nome', ...)` o la scorciatoia della categoria (`H` capelli, `V` vestiti, `T` testa, `M` mano, `Z` gatti...). **Gli id finiscono nel database: mai cambiarli né toglierli.** Solo lettere minuscole e cifre.
- Chi non ha ancora salvato il suo ha il gogome neutro (`base()`), uguale per tutti (regola di Leo).
- **In 3D, stile giocattolo di vinile** (scelto da Leo, 31/12/2026; bocciati i disegni piatti). `gogome3d.js` = studio, foto e palco dal vivo; `-attrezzi` = materiali, plastilina, tubi; `-faccia` = capelli, occhi, naso, bocca, barba; `-corpo` = corporature, vestiti, braccia; `-cose` = segni, collo, testa, occhiali, mano, compagnia, effetti. three.js è quello di Resident Crevil. Le pagine usano solo `GoGoAvatar.miniatura/figura/sviluppa/palco`. Se tocchi un `gogome3d*.js` alza `?v=` in tutti gli `import` di quei file e `VER` in `avatar.js` (devono essere uguali), poi `avatar.js?v=` nelle pagine.
- **Leggerezza (regola di Leo: la prima versione laggava ed era inutilizzabile).** Mai 3D sul filo della pagina e mai 3D nelle griglie. Le miniature sono tavole già fatte in `risorse/gogome/<categoria>.webp`: **quando aggiungi o cambi un pezzo lancia `node risorse/gogome/rifai.js <categoria>`** e alza `.webp?v=` in `avatar.js`. Il personaggio dal vivo e le foto di FOMO li disegna un Worker (`gogome3d-operaio.js`); il palco si spegne dopo 9 secondi fermo, rimpicciolisce da solo se il computer è lento, e finché non è pronto mostra una foto. Le foto di FOMO restano nella cache del browser (`gogome-foto-<VER>`).
- Lo sfondo resta in SVG, dietro al 3D. Senza WebGL si vede la vecchia versione tutta in SVG, che va tenuta: un pezzo nuovo vuole tutt'e due.
- **Versione SVG: una statuina, mai un collage** (regola di Leo). Luce unica dall'alto a sinistra, contorno del colore del pezzo (`orlo`), sfumatura (`luce`, che scrive `@Grrggbb` e `sfuma()` prepara una volta per disegno), ombra dove un livello si appoggia all'altro (filtro `z` in `svg()`). Usando `p`, `c`, `e`, `volume` un pezzo nuovo ce l'ha già. `corpo` cambia larghezza, pancia e statura.
- Prezzi: gratis solo gli 8 pezzi del gogome neutro (`NEUTRI`), i comuni del corpo (viso, corporatura, capelli, sopracciglia, occhi, naso, bocca, barba: `CORPO`) costano 100, gli altri comuni 1.000 (Leo, 01/01/2027). Chi aveva addosso un pezzo gratis di prima se lo tiene (`haPezzo` guarda anche `av`; il Marketplace lo segna in `pezzi` al primo cambio). Comune 1.000, raro 10.000, epico 100.000, leggendario 1.000.000, mitico 10.000.000; gatti 10.000; frase nel banner 1.000.000 per 24 ore (`PREZZO_BANNER` in `gogoldbar.js`).
- **In mano**: il pezzo ha una `presa`. `impugna` = il manico passa nel pugno (palmo dietro, dita davanti); `regge` = l'oggetto sta davanti alla mano. Mai dietro (regola di Leo). Nei gatti la roba in zampa va in `mano`, con le dita della foto ridisegnate sopra.
- Gatti: colori interi = foto ritinte in `risorse/img/gatti/`; motivi e maglie = `vernice()` / `maglia()`, in multiply sulla foto così resta la ceramica. Per le squadre solo colori e strisce, niente stemmi.
- Acquisti: `GoGoldBar.compra(...)` e `compraBanner(testo)`. In `ggb/<id>`: `pezzi`, `gatti` (con `_` al posto del punto), `av`, `gatto`.
- Pubblici: `vetrina/<id>` (nome, trofei, GGB a click, gogome, gatto; la scrive il sito quando cambiano) e `banner/<id>` (le regole la accettano solo se il saldo scende di 1.000.000 nello stesso aggiornamento). Per togliere una frase: Leo può cancellare `banner/<id>`; chi è in `bacheca/bloccati` non può scriverne.
- Il saldo in FOMO è spento (`SALDO_PUBBLICO` in `gogoldbar.js`): si accende solo con l'ok di Leo.

## Lingue (risorse/js/lingua.js, risorse/lingue/)

- Italiano, inglese, spagnolo, greco e turco. Si cambia dalla bandiera in alto (`data-gogobar-lingua`), la scelta resta in `localStorage` `gogobar.lingua`. In italiano non si scarica niente.
- Il codice delle pagine non sa niente delle lingue: un MutationObserver vede i testi italiani che entrano nella pagina (anche nello shadow DOM di radio, Crivo e bacheca) e mette la traduzione di `testi.js`. Per questo i dati e gli script restano in italiano.
- Il greco manca nei font del sito: `risorse/lingue/font/` ha i glifi greci, agganciati alle stesse famiglie. Il pennarello (Permanent Marker) non ha neanche ğ, ı, ş: in turco le frasi scritte col pennarello vanno formulate senza.

## Le canne di Crivo (risorse/js/crivo.js)

- In Crivo Mode un tasto accanto alla testa vende una canna: 420 GGB la prima, poi per dieci ogni canna di fila (420, 4.200, 42.000, 420.000, 4.200.000). Ne smaltisce una ogni 5 minuti e il prezzo scende con lui. Costanti in testa alla sezione "le canne".
- Lo vede fumato solo chi ha pagato: lo stato è in `localStorage` `crivo.canne.v1` `{ id, n, t, giu }`, legato all'account e a quel browser. Nel database cambia solo il portafogli (`GoGoldBar.aggiungi`): niente regole nuove.
- Nessuna battuta nuova: `guida.json` rallentato (`playbackRate` senza `preservesPitch`), tosse nei silenzi dalla 2ª, blocchi dalla 3ª, risposte sbagliate dalla 4ª, crollo di un minuto alla 5ª.
- Testa in `testa3d.js`: `fumo(n, giu)`, `canna(q, tira)`, `punti()`, `dopo`. La canna è un cono 3D nella scena della testa, col disegno di `giochi/corri-marf/ogg/canna.webp` avvolto sopra: prende da sola dithering e bordo, e le labbra le passano davanti. Si accorcia col tempo e a ogni tiro (uno dopo ogni battuta). La tela della testa sborda da `.posto` (`misura` in `testa3d.js` ne tiene conto) e il fumo, disegnato da `crivo.js`, ha una tela sua grande come lo schermo: niente si deve tagliare.
- Al crollo si prende il trofeo `crivo_ko` (+0 GGB a click).

## Radio (risorse/js/radio.js)

Il lettore unico del sito, con UI in shadow DOM.

- Nei giochi basta `<script src="../../risorse/js/radio.js?v=N"></script>`. Usa come pulsante un elemento con `data-gogobar-radio` se c'è, altrimenti mette un pulsante rotondo.
- Mentre suona silenzia `audio#musica` / `audio[data-musica]` del gioco.
- API: `ascolta`, `carica`, `avanti`, `indietro`, `playPausa`, `casuale(v)`, `loop(v)`, `occupata()`, `brani`, `corrente()`.
- Album accesi/spenti in `localStorage` `gogobarRadio.v1.spenti`. Salta gli album bloccati.
- "Staffetta": `localStorage` `gogobarSuona.v1` `{ file, t, suona, ts }` fa riprendere la musica dopo un caricamento pieno (es. home → gioco).
- La pagina Musica è solo una vista sulla radio (niente `<audio>` suo). `body data-radio="nascosta"` nasconde il pulsante.

## Bacheca (risorse/js/bacheca.js)

- Pannello aperto dal pulsante `data-gogobar-bacheca` (home, Musica, Video). Il pulsante resta nascosto finché il database non risponde, quindi anche senza le regole nuove.
- Leggono tutti, scrive chi ha un account. 300 caratteri al massimo, 5 secondi tra due messaggi, restano gli ultimi 200. Ognuno cancella i suoi, l'account col nome `leo` tutti.
- Collegamento dal vivo (EventSource) solo a pannello aperto e scheda visibile: il piano gratuito ne regge 100.
- Database: `bacheca/messaggi`, `bacheca/conta`, `bacheca/ultimi/<idAccount>`, scritti insieme in un solo PATCH. Per bloccare qualcuno: dalla console `bacheca/bloccati/<idAccount>` = `true` (l'id è in `nomi/<nome>`).
- Tutte le scritte sono in `TESTI`, in testa al file.

## Filodiffusione (risorse/js/filodiffusione.js)

Navigazione senza ricaricare la pagina tra home, musica, video, profilo e chi-siamo, così la musica non si ferma. I giochi si caricano sempre per intero.

- Per attivarla: `<html lang="it" data-filodiffusione>`, `filodiffusione.js` per primo nell'head, `radio.js` prima degli script della pagina, codice inline in una IIFE.
- Gli script esterni si caricano una volta sola; quelli inline si rieseguono a ogni visita. I loro listener su `window`/`document` e le iscrizioni `suCambio`/`ascolta` si tolgono da sole all'uscita. Per il resto: `GoGoFilo.alUscita(fn)`.
- I moduli marcano con `data-resta` i nodi che aggiungono, che sopravvivono al cambio pagina.
- Eventi su `document`: `gogofilo:uscita` e `gogofilo:pagina`.
- Un video YouTube che parte mette in pausa la radio, e viceversa.

## App installabile (manifest.webmanifest, sw.js, offline.html, risorse/js/app.js)

- Il sito si installa come app (PWA). `app.js` e `<link rel="manifest">` stanno nel `<head>` delle pagine del sito, non nei giochi (che dentro l'app si aprono comunque).
- `sw.js` non tiene in cache il sito, apposta: ogni merge si vede subito anche nell'app. Salva solo `offline.html`; se la cambi alza il numero di `CACHE` in `sw.js`.
- Il tasto **App** in home (`data-gogobar-app`) compare solo dove si può installare. Su iPhone apre i due passaggi da fare e il codice per l'account, perché lì l'app non vede la memoria di Safari.
- Icone: `risorse/img/icone/app-*.png` (`app-maschera-512.png` è quella che Android ritaglia).

## Firebase

- Progetto `gogobar-ed267`, database `https://gogobar-ed267-default-rtdb.europe-west1.firebasedatabase.app`.
- Rami: `bisca`, `corrimarf`, `residentcrevil`, `account`, `uid2account`, `nomi`, `abbinamenti`, `ggb`, `bacheca`, `soccerbar`, `suggerimenti` (ognuno legge i suoi, li legge tutti solo l'account col nome `leo`; uno ogni 30 secondi per account).
- Le regole sono in `firebase/regole.json`. Non c'è deploy automatico: **Leo le incolla a mano** in Console Firebase → Realtime Database → Regole. Chi le cambia lo scrive nella PR.
- Le classifiche hanno lettura pubblica e scrittura solo se il punteggio è valido (e di solito solo se migliora). Niente cancellazioni dal client.
- Accesso alla console Firebase: chiedere a Leo.

## Home

- `GIOCHI_CLASSIFICA` in `index.html`: carosello con una slide per gioco. Ogni gioco espone `window.<Gioco>Classifica` con `carica(n) → Promise<[{ nome, punti, data }]>`, che non lancia mai e ritorna `[]` sugli errori.
- Ticker in alto con un "+1" raro (`window.GoGoBarTicker.raro(fn)`), miao raro al tocco del neko (`audio/miao.mp3`).
- Logo e favicon: maneki neko di Leo.
