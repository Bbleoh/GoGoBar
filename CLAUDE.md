# GoGoBar · istruzioni per Claude Code

Questo file lo legge in automatico Claude Code in ogni sessione dentro questa repo.
La guida per le persone (setup, primo giro) è in [ONBOARDING.md](ONBOARDING.md).
I dettagli dei giochi sono in [docs/giochi.md](docs/giochi.md), quelli dei moduli comuni in [docs/sito.md](docs/sito.md).

## Cos'è

GoGoBar è un sito fatto per divertimento da Leo (GitHub `Bbleoh`) per sé e gli amici del Collettivo M.I.A.O.
Ospita video (YouTube non in elenco), musica (MP3 nostri) e videogiochi nel browser.

- Sito statico su **GitHub Pages**, ramo `main`, cartella radice. Dominio `gogobar.org` (file `CNAME`), copia anche su https://bbleoh.github.io/GoGoBar/.
- Nessun build, nessun bundler, nessun `package.json`: HTML, CSS e JavaScript scritti a mano. Quello che è in `main` è quello che va online (~40 s dopo il merge).
- `.nojekyll` è voluto: non toglierlo.
- Backend: solo **Firebase Realtime Database** (progetto `gogobar-ed267`) via REST, più Firebase Anonymous Auth. Niente SDK Firebase.

## Lingua e tono

- Tutto in **italiano**: testi del sito, nomi di variabili e funzioni, commenti, messaggi di commit, PR.
- I testi di gioco e i nomi li decide Leo: usa le sue frasi esatte, non riscriverle né "correggerle" (es. "La Bisca der Tromba" è voluto).
- Risposte brevi e dirette.

## Risparmio token (per Claude)

Leo vuole limitare l'uso. Valgono sempre:

- **Risposte corte**: prima il risultato, poi solo quello che serve a Leo per decidere o provare. Niente riassunti del lavoro fatto, niente elenchi di opzioni che non segui.
- **Leggi poco e mirato**: `grep -n` e `sed -n 'a,bp'` sui file grandi (`giochi/corri-marf/gioco.js`, `giochi/bisca-del-tromba/index.html`, `giochi/resident-crevil/gioco.js`), mai il file intero. Non rileggere un file appena modificato per controllarlo.
- **Memoria corta**: nella memoria del progetto solo fatti stabili in una riga e il puntatore al file `.md` che ha i dettagli. I dettagli stanno qui, in `docs/` o nei `.md` dei singoli giochi.
- **Niente lavoro ripetuto**: non rilanciare prove che sono già passate se non è cambiato niente, niente subagent o ricerche profonde se Leo non li chiede, screenshot piccoli (scala 1) quando li guardi solo tu.
- **Chiudi i thread**: un thread si chiude appena il lavoro è finito (PR mergiata e deploy controllato, o risposta data). Se una conversazione supera **circa 150.000 token di contesto** (o se il contesto è già stato riassunto una volta), finisci il passo in corso, scrivi lo stato in un `.md` (o in memoria, una riga col puntatore) e chiudi: il resto riparte in un thread nuovo, più leggero.

## Mappa della repo

| Percorso | Cosa c'è |
| --- | --- |
| `index.html` | Home: hero con mascotte (maneki neko), sezioni giochi/video/musica, carosello classifiche (`GIOCHI_CLASSIFICA`), clic sul neko = GGB |
| `contenuti.js` | **L'unica fonte dei contenuti**: `CONTENUTI.giochi`, `.video` (playlist), `.musica` (album), `.chiSiamo`. Istruzioni in testa al file |
| `novita.json` | Le voci della lista **Novità!** in home. Si aggiorna in ogni PR (regola 11) |
| `video/`, `musica/`, `profilo/`, `chi-siamo/`, `suggerimenti/` | Pagine Video, Musica (giradischi e scaffale album), Area personale, Chi siamo, Suggerimenti |
| `fomo/`, `marketplace/`, `risorse/js/avatar.js`, `risorse/js/gogome3d*.js` | FOMO (tutti gli iscritti), Marketplace (gogome, gatto, frase nel banner), catalogo e prezzi dei pezzi, gogome in 3D (three.js). Dettagli in docs/sito.md |
| `risorse/js/account.js`, `risorse/js/account-ui.js` | Account senza password (Firebase Anonymous Auth + codice di abbinamento) |
| `risorse/js/gogoldbar.js` | Valuta del sito GoGoldBar (GGB), trofei, paywall |
| `risorse/js/radio.js` | Il lettore unico del sito (radio) |
| `risorse/js/bacheca.js` | La bacheca: messaggi dal vivo su home, Musica e Video |
| `risorse/js/filodiffusione.js` | Navigazione "morbida" tra le pagine così la musica non si ferma |
| `risorse/js/lingua.js`, `risorse/lingue/` | Cambio lingua (it, en, es, el, tr) con la bandiera in alto; le traduzioni sono in `testi.js` (regola 12) |
| `risorse/js/copertina.js` | Copertine segnaposto disegnate per gli album senza immagine |
| `manifest.webmanifest`, `sw.js`, `offline.html`, `risorse/js/app.js` | GoGoBar come app installabile. `sw.js` non tiene in cache il sito, apposta: dettagli in docs/sito.md |
| `firebase/regole.json` | Regole del database. **Leo le incolla a mano** nella console Firebase |
| `giochi/bisca-del-tromba/` | Casinò "La Bisca der Tromba" (blackjack, roulette, slot, plinko, mine, ...) |
| `giochi/corri-marf/` | "Corri Marf!", endless runner 2D su canvas, un solo `index.html` |
| `giochi/resident-crevil/` | "Resident Crevil: morte sul greppo", horror 3D in three.js r170 (in `lib/`) |
| `giochi/gogobarty/` | "GoGoBarty", party game a parole e dadi passando il telefono |
| `giochi/soccer-bar/` | "Soccer Bar", calcio coi tappi a turni: contro il bot, in due, online a partite aperte |
| `giochi/ritorno-al-gogobar/` | "Ritorno al GoGoBar", con i suoi `PROGETTO.md` e `TODO.md` |
| `risorse/css/tasti.css` | Il tasto del sito: quadrato giallo con ombra rossa (`class="tasto"`). Usalo per ogni pulsante di navigazione, anche "← Giochi" nei giochi |
| `musica/brani/`, `musica/copertine/`, `risorse/img/` | Media |

## Regole che contano

1. **Cache di Pages (~10 minuti).** I file JS/CSS si caricano con `?v=N` (es. `contenuti.js?v=28`, `radio.js?v=16`, `gogoldbar.js?v=7`). Quando modifichi un file, **alza N in tutte le pagine che lo caricano** (`grep -rn "nomefile.js?v=" .`). Una volta un `contenuti.js` vecchio in cache ha svuotato la home.
2. **Firebase.** Se cambi un percorso del database o la forma dei dati, aggiorna `firebase/regole.json` e scrivi nella PR che Leo deve incollarle nella console. Senza le regole nuove le scritture falliscono in silenzio (es. Bisca a 0 GGB, Corri Marf bloccato per tutti).
3. **Il database è quello vero.** Anche in locale (`localhost`) le scritture vanno sulle classifiche e sui portafogli reali. Per provare usa le modalità test dei giochi (sotto) o gli emulatori Firebase; non lasciare punteggi finti in classifica.
4. **JS classico, niente dipendenze npm** sul sito (unica eccezione: Resident Crevil usa moduli ES, `gioco.js` con three.js da `lib/`). Ogni pagina ha il suo codice inline in una IIFE `(function () { ... })()`. Le librerie esterne vanno copiate nella repo (come three.js in `giochi/resident-crevil/lib/`), mai da CDN.
5. **Pagine in filodiffusione** (home, musica, video, profilo, chi-siamo, suggerimenti): il codice inline viene rieseguito a ogni visita. Dentro una IIFE, pulizia con `GoGoFilo.alUscita(fn)`, e `history.replaceState(history.state, ...)` mai con `null`. Istruzioni in testa a `risorse/js/filodiffusione.js`.
6. **Account e nomi.** L'account è globale sul sito, niente ospiti e niente omonimi nei giochi (`GoGoAccount.nomeLibero`). Le classifiche sono indicizzate per nome tramite `GoGoAccount.chiave(nome)`.
7. **Footer senza link GitHub.**
8. **Suoni:** reali/foley con licenza CC0 o CC BY (licenze in file `LICENZA*.txt` nella cartella `sfx/`), mai 8-bit. Mai inventare asset sostitutivi senza dirlo: meglio un segnaposto chiaro.
9. **Mai didascalici (regola categorica di Leo).** In giochi e sito niente scritte, didascalie o messaggi che spiegano quello che il giocatore o l'utente capisce da solo. Esempio bocciato: "Si riparte dall'ultima Polaroid" sulla schermata di morte di Resident Crevil. Nel dubbio non aggiungere la scritta, o chiedi a Leo.
10. **Corri Marf: non limitare mai i controlli del giocatore**, neanche durante il boss. Gli exploit si risolvono col design degli attacchi.
11. **Ogni cambiamento va nelle Novità! (regola di Leo).** Ogni PR che cambia qualcosa che si vede, si sente o si gioca (funzioni nuove, cambiamenti ai giochi, bug sistemati, contenuti) aggiunge la sua voce in cima a `novita.json`, nella stessa PR. Restano fuori solo documentazione e lavori interni che nessuno nota. Una riga per voce:
    `{"data": "2026-12-29", "dove": "Corri Marf!", "tipo": "nuovo", "testo": "...", "en": "...", "es": "...", "el": "...", "tr": "..."},`
    - `data`: giorno in cui va online (se il merge slitta, correggila). `dove`: nome del gioco o della pagina, scritto come nelle altre voci. `tipo`: `nuovo`, `cambiato` o `sistemato` (bug).
    - `testo`: una frase corta per gli amici, senza punto finale, numeri di PR o termini tecnici. Per i giochi resta sul generico: di' quale ambito è cambiato (es. "Cambiamenti a Papi e alle apparizioni"), mai cosa cambia di preciso, sennò si rovina la sorpresa a chi gioca. Più ritocchi allo stesso ambito nello stesso giorno stanno in una voce sola.
    - `en`, `es`, `el`, `tr`: la stessa frase in inglese, spagnolo, greco e turco (regola 12).
    - Niente `?v=` da alzare. È JSON: virgola tra le voci, non dopo l'ultima. Controlla con `python3 -m json.tool novita.json > /dev/null`.
12. **Ogni testo nuovo del sito va tradotto.** Nelle pagine si scrive solo in italiano; `risorse/js/lingua.js` lo sostituisce da solo con la riga di `risorse/lingue/testi.js`. Nella stessa PR: aggiungi la riga con le 4 traduzioni (come si scrive è in testa al file), alza `lingua.js?v=N` in tutte le pagine e lancia `python3 risorse/lingue/controlla.py`. Se cambi un testo italiano, cambia anche la sua chiave.
    - Vale anche per le battute di Crivo (`risorse/crivo/guida.json`): la voce resta in italiano, si traduce il fumetto.
    - Quello che scrivono gli utenti (nomi, messaggi) sta in un elemento con `translate="no"`. Titoli di giochi, brani e video, nomi, "M.I.A.O." e "MInchia Anche Org!" non si traducono.
    - I giochi per ora restano in italiano e non caricano `lingua.js`.

## Segreti e cosa NON committare

- Non c'è nessun segreto nella repo e deve restare così.
- La `API_KEY` in `risorse/js/account.js` è la **chiave web pubblica** di Firebase: è fatta per stare nel browser, la sicurezza la danno le regole in `firebase/regole.json`. Va bene che sia committata.
- Mai committare: file di account di servizio Firebase (`*-firebase-adminsdk-*.json`), token, `.env`, `.claude/settings.local.json`, password della console, dati personali degli amici (oltre a nomi d'arte e foto che Leo ha messo in `contenuti.js`).
- Niente file enormi: WAV, OBJ, ZIP sorgente e modelli grezzi restano fuori. Musica in MP3 192 kbps, immagini in WebP/JPG, modelli in GLB alleggeriti.
- La repo è pubblica attraverso Pages: tutto quello che committi, anche un `.md`, è scaricabile da gogobar.org.

## Flusso di lavoro

1. Riparti sempre da `main` aggiornato: `git fetch origin main && git checkout -B <ramo> origin/main`.
2. Un ramo per richiesta, PR piccole e su un'area sola. Nomi ramo con prefisso di chi lavora (es. `leo/...`, `marco/...`, `claude/...`).
3. Prova in locale con un server statico dalla radice della repo (vedi sotto) e, se cambi la grafica, guarda la pagina con Playwright o nel browser, anche a larghezza telefono (~390 px).
4. Commit e PR in italiano su `Bbleoh/GoGoBar`, verso `main`. Nella descrizione: cosa cambia, come provarlo, se servono regole Firebase nuove. La voce in `novita.json` c'è già (regola 11).
5. Merge **squash**, solo dopo l'ok esplicito di Leo (da dicembre 2026 il merge automatico non c'è più). In caso di dubbio su un cambio grosso o su un'area di un altro, chiedi prima.
6. Dopo il merge controlla il workflow "pages build and deployment" (`gh api repos/Bbleoh/GoGoBar/actions/runs?per_page=3`). A volte va in timeout lato GitHub e il sito resta vecchio: un re-run può restare in coda per sempre, meglio mergiare un piccolo commit nuovo.

File a rischio conflitti quando si lavora in due: `contenuti.js`, `index.html`, `firebase/regole.json`, `giochi/bisca-del-tromba/index.html`, `giochi/corri-marf/index.html` (quasi 5.000 righe). Ribasa o fai merge di `main` prima di aprire la PR e risolvi i conflitti a mano.

## Provare in locale

```bash
python3 -m http.server 8000      # dalla radice della repo
# poi http://localhost:8000/
```

- Serve un server: aprendo i file con `file://` fetch, audio e moduli non funzionano.
- Non usare `pkill -f http.server`: salva il PID (`... & echo $! > /tmp/srv.pid`) e chiudi con `kill $(cat /tmp/srv.pid)`.
- Modalità test:
  - Corri Marf: `giochi/corri-marf/#prova` (invincibile, espone `window.corriMarfProva`: `salta`, `giu`, `vai(metri)`, `boss`, ...).
  - Resident Crevil: `window.__crevil` (es. `PROVA.tempo`, `salta`, `caccia`, `stato()`), `?veloce` accorcia le attese.
  - **Anteprime su Vercel: mai il login (regola di Leo).** Il progetto si chiama `gogobar-preview-<PR>`: su `gogobar-….vercel.app` si entra da soli come "Prova", con GGB finti, e nessuna scrittura arriva al database (`anteprima()` in `risorse/js/database.js`).
  - Account con emulatori: `window.GOGOBAR_ACCOUNT_TEST = {apiKey, db, auth, token, dbQuery}` prima di `account.js`; emulatori con `npx firebase-tools emulators:start` (namespace `demo-gogobar-default-rtdb`).
- Playwright con Chromium headless funziona per screenshot e prove; per il 3D di Resident Crevil va lento (swiftshader, ~5 fps): aspetta gli stati invece dei secondi.
- **Mai catturare il mouse nelle prove.** Un pointer lock chiesto da un browser di prova, anche headless, può bloccare il cursore vero di Leo in un angolo dello schermo. Resident Crevil non lo chiede se vede un browser automatico (`catturaMouse` in `gioco.js`): ogni pagina nuova che usa il pointer lock deve fare lo stesso. Negli script Playwright, prima del `goto`, metti comunque `await page.addInitScript(() => { Element.prototype.requestPointerLock = function () {}; });` (serve anche per i rami e le anteprime vecchi). Nel browser dell'app e in Chrome non avviare la partita senza aver prima fatto la stessa sostituzione. Per girare la visuale usa `__crevil.guarda(x, z)`.

## Aggiungere contenuti (i casi più comuni)

- **Video:** in `contenuti.js` → `video`, aggiungi `{ titolo, youtube: '<codice>' }` nella playlist giusta. Alza `contenuti.js?v=`.
- **Brano:** MP3 192 kbps con tag ID3 in `musica/brani/<slug>.mp3` (`ffmpeg -i in.wav -b:a 192k out.mp3`), poi `{ titolo, artisti, prod, file, durata }` nell'album. Se l'album ha `mappa` (zone cliccabili sul retro) il numero di zone deve combaciare con i brani, altrimenti si vede la lista semplice.
- **Gioco nuovo:** cartella `giochi/<nome>/` con `index.html` e `copertina.jpg` 16:9, card in `contenuti.giochi`. Per la classifica in home: un `classifica.js` con `carica(n) → Promise<[{nome, punti, data}]>` (non lancia mai) e una voce in `GIOCHI_CLASSIFICA` di `index.html`. Radio e account: vedi [docs/sito.md](docs/sito.md).

## Brand

Font Fredoka, oro `#e4b33c` su quasi nero. Logo `risorse/img/logo-miao.webp`, mascotte maneki neko, sottotitolo "MInchia Anche Org!". Ogni gioco ha il suo stile (Corri Marf: Chakra Petch e angoli smussati; Bisca: tavolo verde e oro; Resident Crevil: look PS1).
