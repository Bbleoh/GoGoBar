/* ════════════════════════════════════════════════════════════════
   DATABASE GOGOBAR (Firebase Realtime Database via REST)
   Script classico (niente module): definisce window.GoGoDB.
   Va caricato PRIMA di risorse/js/account.js e delle classifiche dei giochi
   (giochi/<gioco>/classifica.js), che lo usano tutte.

   L'indirizzo del database sta solo qui. Le regole sono in firebase/regole.json.

   API
     GoGoDB.URL                    → indirizzo del database, senza / finale ('' = tutto spento)
     GoGoDB.attivo                 → true se c'è un database
     GoGoDB.chiave(nome)           → chiave di un nome nel database: minuscole, e . $ # [ ] / e spazi
                                     diventano _ (Firebase non li accetta). Stesso nome = stessa riga.
     GoGoDB.richiesta(url, opzioni, negato) → Promise<json>
         fetch con timeout di 8 secondi. Le scritture (metodo diverso da GET) portano il token
         dell'account GoGoBar, se c'è: un nome preso da un account si scrive solo dai suoi dispositivi.
         Gli errori sono Error con un messaggio in italiano da mostrare così com'è;
         negato è il messaggio per un 401/403 (ogni gioco ha il suo).

   Anteprime (gogobar-….vercel.app): niente login. Si è già dentro come "Prova", con GGB finti e tutto sbloccato;
   le classifiche si leggono da quelle vere, ma ogni scrittura resta nel browser e non arriva al database.
════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  // Azzeramento del lancio (27/12/2026): il database è stato svuotato. Qui si buttano, una volta sola per browser,
  // le copie locali di account, saldi, record e partite, se no i giochi le rimanderebbero online.
  // Restano le impostazioni (audio, volumi, lingua, radio). Per un altro azzeramento: svuota il database e cambia EPOCA.
  var EPOCA = '2026-12-27', EPOCA_MEM = 'gogobar.epoca';
  var DATI = /^(gogobarAccount\.|gogoldbar\.|biscaTromba\.|biscaClassificaPendenti\.|corriMarf\.(nome|giocatori|record|corsetta)$|residentcrevil\.(partita|nome)$|ritorno\.(livelli|intro|partite|lingotti)\.|gogo_poker_(wallet|stats|torneo))/;
  try {
    if (localStorage.getItem(EPOCA_MEM) !== EPOCA) {
      Object.keys(localStorage).forEach(function (k) { if (DATI.test(k)) localStorage.removeItem(k); });
      localStorage.setItem(EPOCA_MEM, EPOCA);
    }
  } catch (e) {}

  var URL_DB = 'https://gogobar-ed267-default-rtdb.europe-west1.firebasedatabase.app';
  var QUERY = '';
  if (/^gogobar-[a-z0-9-]+\.vercel\.app$/.test(location.hostname) && !window.GOGOBAR_ACCOUNT_TEST) anteprima();
  // solo per i test con gli emulatori Firebase (vedi risorse/js/account.js)
  var T = window.GOGOBAR_ACCOUNT_TEST;
  if (T) { if (T.db) URL_DB = T.db; QUERY = T.dbQuery || ''; }
  URL_DB = URL_DB.replace(/\/+$/, '');

  var TIMEOUT_MS = 8000;

  function chiave(nome) {
    return String(nome || '').trim().toLowerCase().replace(/[.$#\[\]\/\s]+/g, '_');
  }

  function conAuth(url, opzioni) {
    var metodo = (opzioni && opzioni.method) || 'GET';
    if (metodo === 'GET' || !window.GoGoAccount || !window.GoGoAccount.attivo) return Promise.resolve(url);
    return window.GoGoAccount.token().then(function (t) {
      return t ? url + (url.indexOf('?') < 0 ? '?' : '&') + 'auth=' + encodeURIComponent(t) : url;
    }, function () { return url; });
  }

  function richiesta(url, opzioni, negato) {
    if (QUERY) url += (url.indexOf('?') < 0 ? '?' : '&') + QUERY;
    return conAuth(url, opzioni).then(function (u) {
      var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, TIMEOUT_MS) : null;
      opzioni = opzioni || {};
      if (ctrl) opzioni.signal = ctrl.signal;
      return fetch(u, opzioni).then(function (r) {
        if (timer) clearTimeout(timer);
        if (r.status === 401 || r.status === 403) throw new Error(negato || 'Il database ha rifiutato la richiesta.');
        if (!r.ok) throw new Error('Errore classifica (' + r.status + ')');
        return r.json();
      }, function (e) {
        if (timer) clearTimeout(timer);
        throw new Error(e && e.name === 'AbortError' ? 'La classifica non risponde' : 'Classifica non raggiungibile');
      });
    });
  }

  /* ── anteprime: giocatore di prova e scritture finte ── */
  function anteprima() {
    var MEM = 'gogobar.anteprima', ID = 'prova', NOME = 'Prova', ORIGINE = URL_DB + '/';
    var PRIVATI = /^(ggb|account|uid2account|nomi|abbinamenti)(\/|$)/;   // mai chiesti al database vero
    var vera = window.fetch.bind(window), dati = null;

    function oggetto(x) { return !!x && typeof x === 'object'; }
    function leggi() {
      try { dati = JSON.parse(localStorage.getItem(MEM)) || dati; } catch (e) {}
      if (!dati) {
        dati = { ggb: {}, account: {}, uid2account: {}, nomi: {} };
        dati.ggb[ID] = { creato: Date.now(), saldo: 1000000, sbloccati: { corrimarf: Date.now(), reedit: Date.now() } };
        dati.account[ID] = { nome: NOME, creato: Date.now(), dispositivi: {} };
        dati.account[ID].dispositivi[ID] = { nome: NOME, data: Date.now() };
        dati.uid2account[ID] = ID; dati.nomi[chiave(NOME)] = ID;
      }
      return dati;
    }
    function prendi(d, passi) { return passi.reduce(function (x, k) { return oggetto(x) ? x[k] : undefined; }, d); }
    function metti(d, passi, v) {
      var x = d;
      passi.slice(0, -1).forEach(function (k) { if (!oggetto(x[k])) x[k] = {}; x = x[k]; });
      x[passi[passi.length - 1]] = v;                 // null resta scritto: copre il valore vero
    }
    // { '.sv': 'timestamp' } e { '.sv': { increment: n } }, come li risolve Firebase
    function risolvi(v, prima) {
      if (!oggetto(v)) return v;
      if (v['.sv'] === 'timestamp') return Date.now();
      if (oggetto(v['.sv'])) return (Number(prima) || 0) + v['.sv'].increment;
      if (Array.isArray(v)) return v.map(function (y) { return risolvi(y); });
      var o = {};
      Object.keys(v).forEach(function (k) { o[k] = risolvi(v[k], oggetto(prima) ? prima[k] : undefined); });
      return o;
    }
    function unisci(sotto, sopra) {
      if (sopra === undefined) return sotto === undefined ? null : sotto;
      if (!oggetto(sopra) || Array.isArray(sopra)) return sopra;
      var o = {}, k;
      if (oggetto(sotto)) for (k in sotto) o[k] = sotto[k];
      for (k in sopra) { o[k] = unisci(o[k], sopra[k]); if (o[k] === null) delete o[k]; }
      return Object.keys(o).length ? o : null;
    }
    function risposta(v, status) {
      return new Response(JSON.stringify(v === undefined ? null : v), { status: status || 200, headers: { 'Content-Type': 'application/json' } });
    }

    window.fetch = function (url, opz) {
      var u = String(url && url.url || url);
      if (u.indexOf(ORIGINE) !== 0) return vera(url, opz);
      var x = new URL(u), via = x.pathname.replace(/^\/|\.json$/g, ''), passi = via.split('/').map(decodeURIComponent);
      var metodo = (opz && opz.method || 'GET').toUpperCase(), d = leggi();
      if (metodo === 'GET') {
        if (PRIVATI.test(via)) return Promise.resolve(risposta(unisci(null, prendi(d, passi))));
        x.searchParams.delete('auth');
        return vera(x.href, { signal: opz && opz.signal }).then(function (r) { return r.ok ? r.json() : null; }).then(function (sotto) {
          return risposta(unisci(sotto, prendi(leggi(), passi)));
        });
      }
      var corpo = opz.body ? JSON.parse(opz.body) : null, nuovo = JSON.parse(JSON.stringify(d));
      if (metodo === 'PATCH') Object.keys(corpo || {}).forEach(function (k) {
        var p = passi.concat(k.split('/'));
        metti(nuovo, p, risolvi(corpo[k], prendi(nuovo, p)));
      });
      else metti(nuovo, passi, metodo === 'DELETE' ? null : risolvi(corpo, prendi(nuovo, passi)));
      if (passi[0] === 'ggb' && (prendi(nuovo, ['ggb', passi[1], 'saldo']) || 0) < 0) return Promise.resolve(risposta({ error: 'Permission denied' }, 401));
      dati = nuovo;
      try { localStorage.setItem(MEM, JSON.stringify(dati)); } catch (e) {}
      return Promise.resolve(risposta(corpo));
    };

    window.GOGOBAR_ACCOUNT_TEST = { apiKey: ID };      // account.js: niente chiave vera e niente Google
    try {
      localStorage.setItem('gogobarAccount.v1', JSON.stringify({
        uid: ID, token: ID, refresh: ID, scade: Date.now() + 31536e6, account: { id: ID, nome: NOME }
      }));
    } catch (e) {}
  }

  window.GoGoDB = { URL: URL_DB, attivo: !!URL_DB, chiave: chiave, richiesta: richiesta };
})();
