/* ════════════════════════════════════════════════════════════════
   BACHECA GOGOBAR: messaggi dal vivo, in un pannello come quello della radio
   Script classico, da caricare dopo risorse/js/database.js e risorse/js/account.js.
   Il pulsante è l'elemento della pagina con l'attributo data-gogobar-bacheca (messo hidden):
   compare da solo se il database risponde. Pagine senza pulsante = niente bacheca.

   - Leggono tutti, scrive chi ha un account. Ognuno cancella i suoi messaggi, Leo tutti.
   - Il collegamento dal vivo (EventSource) è aperto solo mentre il pannello è aperto e la
     scheda è visibile: il piano gratuito di Firebase ne regge 100 insieme.
   - Restano gli ultimi 200 messaggi: chi scrive cancella quelli usciti dal conto.

   Database (regole in firebase/regole.json)
     bacheca/messaggi/<id>     = { account, chiave, nome, testo, quando, n }
     bacheca/conta             = { n, msg }   numero e id dell'ultimo messaggio
     bacheca/ultimi/<account>  = quando ha scritto l'ultima volta (almeno 5 secondi tra due messaggi)
   I tre si scrivono insieme, se no le regole rifiutano.
════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var A = window.GoGoAccount, DB = window.GoGoDB;
  if (window.GoGoBacheca || !A || !A.attivo || !DB || !DB.attivo || !window.EventSource) return;

  // tutte le scritte stanno qui
  var TESTI = {
    titolo: 'Bacheca',
    chiudi: 'Chiudi',
    scrivi: 'Scrivi qualcosa',
    invia: 'Invia',
    entra: 'Entra per scrivere',
    vuota: 'Ancora niente',
    cancella: 'Cancella',
    conferma: 'Sicuro?',
    nonInviato: 'Non inviato, riprova tra qualche secondo.',
    nonCancellato: 'Non cancellato, riprova.',
    nonCollegata: 'Niente connessione'
  };
  var MASSIMO = 200, LUNGO = 300, ATTESA_MS = 5000;
  var CAPO = 'leo';                                  // come in firebase/regole.json
  var VISTO = 'gogobar.bacheca.visto';
  var ORA = { '.sv': 'timestamp' };
  var radice = document.currentScript ? new URL('../../', document.currentScript.src).href : '/';
  var T = window.GOGOBAR_ACCOUNT_TEST;
  var coda = T && T.dbQuery ? '&' + T.dbQuery : '';

  var host = document.createElement('div');
  host.id = 'gogobar-bacheca-host';
  host.setAttribute('data-resta', '');               // filodiffusione: resta quando cambi pagina
  host.style.cssText = 'position:fixed;inset:auto;z-index:2147482000;';
  var root = host.attachShadow({ mode: 'open' });
  root.innerHTML = '<style>' +
    ':host{all:initial;font-synthesis:none}*{box-sizing:border-box;margin:0;padding:0}' +
    '.pannello{position:fixed;width:min(360px,calc(100vw - 24px));height:min(70vh,520px);display:none;flex-direction:column;' +
    'background:#18150f;color:#f0ead6;border:2px solid #e4b33c;box-shadow:8px 8px 0 #000;font:400 15px/1.4 Archivo,"DM Sans",system-ui,-apple-system,"Segoe UI",sans-serif}' +
    '.pannello.aperto{display:flex}' +
    '.testa{display:flex;align-items:center;justify-content:space-between;padding:12px 14px 10px;border-bottom:1px solid #3a3226}' +
    'h2{font:700 24px/1.1 Anton,Fredoka,system-ui,sans-serif;font-synthesis:none;letter-spacing:.02em;text-transform:uppercase}' +
    '.chiudi{background:none;border:0;color:#a89f88;font-size:24px;line-height:1;cursor:pointer;width:36px;height:36px;margin:-6px -8px -6px 0}.chiudi:hover{color:#f0ead6}' +
    'ol{flex:1;min-height:0;list-style:none;overflow-y:auto;overscroll-behavior:contain;padding:12px 14px;scrollbar-width:thin;scrollbar-color:#4a4031 transparent}' +
    'li{margin-bottom:12px}li:last-child{margin-bottom:0}' +
    '.riga{display:flex;align-items:baseline;gap:8px}' +
    '.nome{font-weight:700;color:#e4b33c;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}li.mio .nome{color:#ff8b77}' +
    'time{flex:none;font:13px "Courier Prime","DM Mono",ui-monospace,monospace;color:#a89f88}' +
    '.via{flex:none;background:none;border:0;color:#a89f88;font:16px "Courier Prime","DM Mono",ui-monospace,monospace;cursor:pointer;min-width:36px;min-height:32px;margin:-8px -10px -8px auto}' +
    '.via:hover,.via.sicuro{color:#ff8b77}' +
    '.testo{white-space:pre-wrap;overflow-wrap:anywhere}' +
    '.vuota{color:#a89f88;text-align:center;padding-top:30%}' +
    '.err{color:#ff8b77;font-size:14px;padding:0 14px 8px}.err:empty{display:none}' +
    'form{display:flex;gap:10px;padding:10px 16px 14px 14px;border-top:1px solid #3a3226;align-items:flex-end}' +
    'textarea{flex:1;min-width:0;height:44px;max-height:120px;resize:none;padding:10px;background:#0f0d0a;color:#f4efe2;border:1px solid #4a4031;border-radius:0;font:inherit;font-size:16px;line-height:22px}' +
    'form button{flex:none;height:44px;min-width:44px;border:0;background:#e4b33c;color:#1a1408;box-shadow:3px 3px 0 #d2452f;cursor:pointer;display:grid;place-items:center;font:700 15px "Courier Prime","DM Mono",monospace;letter-spacing:.05em;text-transform:uppercase}' +
    'form button:hover{background:#f6d77a}form button:disabled{opacity:.4;cursor:default}' +
    'form button svg{width:20px;height:20px;fill:currentColor}.entra{flex:1!important}' +
    ':focus-visible{outline:2px solid #f6d77a;outline-offset:1px}[hidden]{display:none!important}' +
    '</style><div class="pannello" role="dialog"><div class="testa"><h2></h2><button type="button" class="chiudi">×</button></div>' +
    '<ol role="log" tabindex="0"></ol><p class="err" role="alert"></p>' +
    '<form><textarea rows="1" enterkeyhint="send"></textarea>' +
    '<button type="submit" class="invia"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4l18 8-18 8 3-8z"/></svg></button>' +
    '<button type="button" class="entra"></button></form></div>';
  var $ = function (s) { return root.querySelector(s); };
  var pannello = $('.pannello'), lista = $('ol'), campo = $('textarea'), invia = $('.invia'), entra = $('.entra'), err = $('.err');
  pannello.setAttribute('aria-label', TESTI.titolo);
  $('h2').textContent = TESTI.titolo;
  $('.chiudi').setAttribute('aria-label', TESTI.chiudi);
  lista.setAttribute('aria-label', TESTI.titolo);
  campo.placeholder = TESTI.scrivi; campo.setAttribute('aria-label', TESTI.scrivi); campo.maxLength = LUNGO;
  invia.setAttribute('aria-label', TESTI.invia);
  entra.textContent = TESTI.entra;
  document.body.appendChild(host);

  /* ── il pulsante della pagina ── */
  var pulsante = null, disponibile = false, ultimo = 0;
  var stile = document.createElement('style');
  stile.setAttribute('data-resta', '');
  stile.textContent = '[data-gogobar-bacheca]{position:relative}[data-gogobar-bacheca].bacheca-nuovi::before{content:"";position:absolute;top:-4px;right:-4px;width:11px;height:11px;border-radius:50%;background:#d2452f;border:2px solid #0f0d0a;box-sizing:content-box;z-index:1}';
  document.head.appendChild(stile);

  function visto() { try { return Number(localStorage.getItem(VISTO)) || 0; } catch (e) { return 0; } }
  function segnaVisto() { try { localStorage.setItem(VISTO, String(ultimo)); } catch (e) {} pallino(); }
  function pallino() { if (pulsante) pulsante.classList.toggle('bacheca-nuovi', !aperta() && ultimo > visto()); }
  function aggancia() {
    pulsante = document.querySelector('[data-gogobar-bacheca]');
    if (!pulsante) return;
    if (!pulsante.dataset.bachecaLegata) {
      pulsante.dataset.bachecaLegata = '1';
      pulsante.setAttribute('aria-expanded', 'false');
      pulsante.addEventListener('click', function () { apri(!aperta()); });
    }
    pulsante.hidden = !disponibile;
    // com'è messa la bacheca: una lettura sola, niente collegamento aperto
    A.leggi('bacheca/conta').then(function (c) {
      disponibile = true; ultimo = Math.max(ultimo, Number(c && c.n) || 0);
      if (pulsante) pulsante.hidden = false;
      pallino();
    }, function () {});
  }

  /* ── apri e chiudi ── */
  function aperta() { return pannello.classList.contains('aperto'); }
  function posiziona() {
    if (!aperta() || !pulsante) return;
    var v = window.visualViewport, alto = v ? v.height : innerHeight, su = v ? v.offsetTop : 0;   // con la tastiera del telefono lo spazio è meno
    pannello.style.height = Math.min(520, alto - 24, Math.max(alto * .7, 300)) + 'px';
    var r = pulsante.getBoundingClientRect(), w = pannello.offsetWidth, h = pannello.offsetHeight;
    pannello.style.left = Math.max(12, Math.min(r.left, document.documentElement.clientWidth - w - 14)) + 'px';
    pannello.style.top = Math.max(su + 8, Math.min(r.bottom + 10, su + alto - h - 12)) + 'px';
  }
  function apri(si) {
    if (si === aperta() || (si && !pulsante)) return;
    pannello.classList.toggle('aperto', si);
    if (pulsante) pulsante.setAttribute('aria-expanded', String(si));
    err.textContent = '';
    if (si) {
      posiziona(); chi(); disegna(true); collega();
      if (matchMedia('(hover: hover)').matches && !campo.hidden) campo.focus({ preventScroll: true });
    } else { scollega(); segnaVisto(); }
  }
  function chi() {
    var dentro = !!A.stato().account;
    campo.hidden = invia.hidden = !dentro; entra.hidden = dentro;
  }
  A.suCambio(function () { chi(); if (aperta()) disegna(); });

  /* ── collegamento dal vivo ── */
  var messaggi = {}, flusso = null, riprova = null;
  function collega() {
    if (flusso || !aperta() || document.hidden) return;
    clearTimeout(riprova);
    var f = flusso = new EventSource(DB.URL + '/bacheca/messaggi.json?orderBy=%22n%22&limitToLast=' + MASSIMO + coda);
    function arriva(e, unisci) {
      var d; try { d = JSON.parse(e.data); } catch (x) { return; }
      var id = d.path.split('/')[1];
      if (id) { if (d.data) messaggi[id] = d.data; else delete messaggi[id]; }
      else {
        if (!unisci) messaggi = {};
        Object.keys(d.data || {}).forEach(function (k) { if (d.data[k]) messaggi[k] = d.data[k]; else delete messaggi[k]; });
      }
      if (err.textContent === TESTI.nonCollegata) err.textContent = '';
      disegna();
      segnaVisto();
    }
    f.addEventListener('put', function (e) { arriva(e, false); });
    f.addEventListener('patch', function (e) { arriva(e, true); });
    f.addEventListener('cancel', cade);
    f.onerror = cade;
    function cade() {
      if (flusso !== f) return;
      scollega();
      err.textContent = TESTI.nonCollegata;
      riprova = setTimeout(collega, 5000);
    }
  }
  function scollega() { clearTimeout(riprova); if (flusso) { flusso.close(); flusso = null; } }
  document.addEventListener('visibilitychange', function () { if (document.hidden) scollega(); else collega(); });

  /* ── la lista ── */
  function quando(ms) {
    var d = new Date(ms), lingua = document.documentElement.lang || 'it';
    var ora = d.toLocaleTimeString(lingua, { hour: '2-digit', minute: '2-digit' });
    return d.toDateString() === new Date().toDateString() ? ora : d.toLocaleDateString(lingua, { day: 'numeric', month: 'numeric' }) + ' ' + ora;
  }
  function el(tag, cls, testo) { var e = document.createElement(tag); e.className = cls; e.textContent = testo; return e; }
  function riga(id, m) {
    var li = document.createElement('li'), testa = el('div', 'riga', ''), io = A.stato().account;
    var mio = !!io && io.id === m.account;
    li.className = mio ? 'mio' : '';
    var t = el('time', '', quando(m.quando)); t.dateTime = new Date(m.quando).toISOString();
    var nome = el('span', 'nome', m.nome), testo = el('p', 'testo', m.testo);
    nome.translate = testo.translate = false;          // quello che scrivono le persone non si traduce (lingua.js)
    testa.append(nome, t);
    if (mio || (io && A.chiave(io.nome) === CAPO)) {
      var via = el('button', 'via', '×'); via.type = 'button'; via.setAttribute('aria-label', TESTI.cancella);
      via.onclick = function () {
        if (!via.classList.contains('sicuro')) {      // due tocchi: il primo chiede
          via.classList.add('sicuro'); via.textContent = TESTI.conferma; via.removeAttribute('aria-label');
          setTimeout(function () { via.classList.remove('sicuro'); via.textContent = '×'; via.setAttribute('aria-label', TESTI.cancella); }, 3000);
          return;
        }
        err.textContent = '';
        A.db('bacheca/messaggi/' + id, 'DELETE').catch(function () { err.textContent = TESTI.nonCancellato; });
      };
      testa.append(via);
    }
    li.append(testa, testo);
    return li;
  }
  function disegna(inFondo) {
    if (!aperta()) return;
    var giu = inFondo || lista.scrollHeight - lista.scrollTop - lista.clientHeight < 60, prima = lista.scrollTop;
    var ids = Object.keys(messaggi).sort(function (a, b) { return messaggi[a].n - messaggi[b].n; });
    if (ids.length) ultimo = Math.max(ultimo, messaggi[ids[ids.length - 1]].n);
    lista.replaceChildren.apply(lista, ids.map(function (id) { return riga(id, messaggi[id]); }));
    if (!ids.length && flusso) lista.append(el('li', 'vuota', TESTI.vuota));
    lista.scrollTop = giu ? lista.scrollHeight : prima;
  }

  /* ── scrivere ── */
  var inviando = false, fermo = 0;
  function nuovoId() {
    var a = new Uint8Array(16), s = '';
    crypto.getRandomValues(a);
    for (var i = 0; i < 16; i++) s += (a[i] % 36).toString(36);
    return s;
  }
  function spedisci(io, testo, tentativi) {
    return A.leggi('bacheca/conta').then(function (c) {
      var n = (Number(c && c.n) || 0) + 1, id = nuovoId(), pacco = {};
      pacco['messaggi/' + id] = { account: io.id, chiave: A.chiave(io.nome), nome: io.nome, testo: testo, quando: ORA, n: n };
      pacco.conta = { n: n, msg: id };
      pacco['ultimi/' + io.id] = ORA;
      return A.db('bacheca', 'PATCH', pacco).then(function () { return n; }, function (e) {
        if (e.negato && tentativi > 1) return spedisci(io, testo, tentativi - 1);   // qualcuno ha scritto nello stesso istante
        throw e;
      });
    });
  }
  function pulisci(n) {
    Object.keys(messaggi).forEach(function (id) {
      if (messaggi[id].n <= n - MASSIMO) A.db('bacheca/messaggi/' + id, 'DELETE').catch(function () {});
    });
  }
  function tasto() { invia.disabled = inviando || Date.now() < fermo || !campo.value.trim(); }
  function altezza() { campo.style.height = '44px'; campo.style.height = Math.min(120, campo.scrollHeight + 2) + 'px'; }
  $('form').addEventListener('submit', function (e) {
    e.preventDefault();
    var io = A.stato().account, testo = campo.value.trim();
    tasto();
    if (!io || invia.disabled) return;
    inviando = true; tasto(); err.textContent = '';
    spedisci(io, testo, 3).then(function (n) {
      if (campo.value.trim() === testo) campo.value = '';
      altezza();
      fermo = Date.now() + ATTESA_MS; setTimeout(tasto, ATTESA_MS + 50);
      lista.scrollTop = lista.scrollHeight;
      pulisci(n);
    }, function () { err.textContent = TESTI.nonInviato; }).then(function () { inviando = false; tasto(); });
  });
  campo.addEventListener('input', function () { altezza(); tasto(); });
  campo.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('form').requestSubmit(); }
  });
  entra.onclick = function () {
    apri(false);
    if (window.GoGoAccountUI) GoGoAccountUI.apri();
    else if (window.GoGoFilo && GoGoFilo.attiva) GoGoFilo.vai(radice + '#account');
    else location.href = radice + '#account';
  };
  $('.chiudi').onclick = function () { apri(false); if (pulsante) pulsante.focus({ preventScroll: true }); };
  root.addEventListener('keydown', function (e) { if (e.key === 'Escape') $('.chiudi').click(); });
  // clic e tasti dentro la bacheca non arrivano alla pagina
  ['pointerdown', 'mousedown', 'touchstart', 'keydown', 'keyup', 'click'].forEach(function (ev) {
    host.addEventListener(ev, function (e) { e.stopPropagation(); });
  });
  document.addEventListener('pointerdown', function (e) {
    if (aperta() && pulsante && !e.composedPath().includes(pulsante)) apri(false);
  });
  addEventListener('resize', posiziona);
  if (window.visualViewport) { visualViewport.addEventListener('resize', posiziona); visualViewport.addEventListener('scroll', posiziona); }
  document.addEventListener('gogofilo:uscita', function () { apri(false); pulsante = null; });
  document.addEventListener('gogofilo:pagina', aggancia);

  tasto();
  aggancia();
  window.GoGoBacheca = { apri: function () { apri(true); }, chiudi: function () { apri(false); } };
})();
