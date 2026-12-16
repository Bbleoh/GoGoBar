/* ════════════════════════════════════════════════════════════════
   CORRI MARF!: tutto il gioco (corsa, Market, missioni, boss, disegno sul canvas).
   Lo stile è in stile.css; classifica e salvataggi online in classifica.js.
════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ── Mondo logico: 960 × 420, scalato per stare nello schermo ── */
  var W = 960, H = 420, TERRA = 360;
  var VIS_W = W, VIS_H = H;              // pezzo di mondo visibile: più grande quando la camera si allontana (zoom sul palazzo)   // TERRA = dove poggiano i piedi, sul marciapiede
  var cv = document.getElementById('c');
  var ctx = cv.getContext('2d');
  var scala = 1;

  var stage = cv.parentElement.parentElement;
  function adatta() {
    var ruota = document.body.classList.contains('fs') && innerHeight > innerWidth;
    document.body.classList.toggle('ruota', ruota);
    stage.style.width = ruota ? innerHeight + 'px' : '';
    stage.style.height = ruota ? innerWidth + 'px' : '';
    var pad = document.body.classList.contains('fs') ? 0 : 24;
    var s = Math.min((stage.clientWidth - pad) / W, (stage.clientHeight - pad) / H);
    var dpr = window.devicePixelRatio || 1;
    cv.style.width = Math.floor(W * s) + 'px';
    cv.style.height = Math.floor(H * s) + 'px';
    cv.width = Math.floor(W * s * dpr);
    cv.height = Math.floor(H * s * dpr);
    scala = s * dpr;
  }
  window.addEventListener('resize', function () { adatta(); if (typeof preparaSfondo === 'function') preparaSfondo(); });
  adatta();

  /* ── Salvataggi locali ── */
  function leggi(k, def) { try { var v = localStorage.getItem('corriMarf.' + k); return v === null ? def : v; } catch (e) { return def; } }
  function scrivi(k, v) { try { localStorage.setItem('corriMarf.' + k, String(v)); } catch (e) {} }
  /* ── Giocatori: il nome è l'account (come nella Bisca) ──
     corriMarf.giocatori = { chiave: { nome, record } } su questo browser; online i record stanno in classifica */
  var NOME_OK = /^[\wÀ-ÿ _\-]+$/;
  function chiaveNome(n) { return String(n || '').trim().toLowerCase(); }
  function giocatori() { try { var x = JSON.parse(leggi('giocatori', '{}')); return x && typeof x === 'object' ? x : {}; } catch (e) { return {}; } }
  function salvaGiocatori(x) { scrivi('giocatori', JSON.stringify(x)); upgCache = null; }
  var giocatore = leggi('nome', '');
  // con un account GoGoBar (👤 nella home) corre sempre il nome dell'account
  var ACC = window.GoGoAccount && window.GoGoAccount.attivo ? window.GoGoAccount : null;
  function nomeAccount() { var s = ACC && ACC.stato(); return s && s.account ? s.account.nome : ''; }
  if (nomeAccount()) giocatore = nomeAccount();
  (function () {                       // migra il vecchio record unico sul nome salvato
    var vecchio = +leggi('record', 0) || 0, tutti = giocatori();
    if (giocatore && !tutti[chiaveNome(giocatore)]) { tutti[chiaveNome(giocatore)] = { nome: giocatore, record: vecchio }; salvaGiocatori(tutti); }
  })();
  // portafoglio e upgrade del Market, per giocatore e su questo dispositivo: giocatori[chiave].canne / .upg
  function datiDi(nome) { var a = giocatori()[chiaveNome(nome)] || {}; return { canne: +a.canne || 0, upg: a.upg || {} }; }
  function salvaDati(nome, f) {
    var tutti = giocatori(), k = chiaveNome(nome), a = tutti[k] || { nome: nome, record: 0 };
    a.canne = +a.canne || 0; a.upg = a.upg || {}; f(a); a.aggiornato = new Date().toISOString();
    tutti[k] = a; salvaGiocatori(tutti); spedisci();
  }
  /* ── Portafoglio online: corrimarf/giocatori su Firebase (classifica.js); localStorage fa da cache ──
     Vince la copia aggiornata più di recente. Se il nome è di un account, scrivono solo i suoi dispositivi. */
  var syncTimer = null, scaricati = {};
  function spedisci(subito) {
    var C = window.CorriMarfClassifica;
    if (!C || !C.attiva || !C.salvaGiocatore || !giocatore) return;
    clearTimeout(syncTimer); syncTimer = null;
    var nome = giocatore;
    function vai() {
      syncTimer = null;
      var a = giocatori()[chiaveNome(nome)] || {};
      C.salvaGiocatore(nome, { canne: +a.canne || 0, upg: a.upg || {}, record: +a.record || 0 }, !!subito).catch(function () {});
    }
    if (subito) vai(); else syncTimer = setTimeout(vai, 800);
  }
  window.addEventListener('pagehide', function () { if (syncTimer) spedisci(true); if (syncMissioni) spedisciMissioni(true); });
  // le missioni stanno in un posto a parte (corrimarf/missioni): se il database non le accetta, il portafoglio si salva lo stesso
  var syncMissioni = null;
  function spedisciMissioni(subito) {
    var C = window.CorriMarfClassifica;
    if (!C || !C.attiva || !C.salvaMissioni || !giocatore || !missioni) return;
    clearTimeout(syncMissioni); syncMissioni = null;
    var nome = giocatore, m = missioni;
    function vai() { syncMissioni = null; C.salvaMissioni(nome, m, !!subito).catch(function () {}); }
    if (subito) vai(); else syncMissioni = setTimeout(vai, 1000);
  }
  function scaricaDati(nome) {
    var C = window.CorriMarfClassifica, k = chiaveNome(nome);
    if (!C || !C.attiva || !C.caricaGiocatore || !nome || scaricati[k]) return;
    scaricati[k] = true;
    C.caricaGiocatore(nome).then(function (r) {
      var tutti = giocatori(), a = tutti[k] || { nome: nome, record: 0 };
      if (r && (r.aggiornato || '') > (a.aggiornato || '')) {
        a.canne = r.canne; a.upg = r.upg; a.aggiornato = r.aggiornato; tutti[k] = a; salvaGiocatori(tutti);
        if (chiaveNome(giocatore) === k && !document.getElementById('market').hidden) disegnaMarket();
      } else if ((+a.canne || Object.keys(a.upg || {}).length) && (!r || (a.aggiornato || '') > (r.aggiornato || ''))) {
        if (chiaveNome(giocatore) === k) spedisci();
      }
    }, function () { scaricati[k] = false; });
    if (C.caricaMissioni) C.caricaMissioni(nome).then(function (r) {
      var tutti = giocatori(), a = tutti[k] || { nome: nome, record: 0 }, loc = a.missioni;
      if (r && (r.aggiornato || '') > ((loc && loc.aggiornato) || '')) {
        a.missioni = pulisciMissioni(r); a.missioni.aggiornato = r.aggiornato; tutti[k] = a; salvaGiocatori(tutti);
        if (missioniChi === k) { missioni = null; disegnaMissioni(); }
      } else if (loc && (!r || (loc.aggiornato || '') > (r.aggiornato || '')) && chiaveNome(giocatore) === k) { mieMissioni(); spedisciMissioni(); }
    }, function () {});
  }
  function aggiungiCanne(nome, n) { if (nome) salvaDati(nome, function (a) { a.canne += n; }); }
  // gli upgrade si leggono a ogni frame (Scimmia): si tengono in memoria e si rileggono solo quando cambia qualcosa
  var upgCache = null;
  function livello(id) {
    if (!giocatore) return 0;
    if (!upgCache || upgCache.chi !== giocatore) upgCache = { chi: giocatore, upg: datiDi(giocatore).upg };
    return +upgCache.upg[id] || 0;
  }
  function recordDi(nome) { var a = giocatori()[chiaveNome(nome)]; return a ? +a.record || 0 : 0; }
  var record = giocatore ? recordDi(giocatore) : 0;

  /* ── Missioni (come in Jetpack Joyride): tre alla volta. Ogni missione compiuta paga canne nel portafoglio,
     ogni 3 missioni compiute sali di grado e Crivo te ne regala altre. Quelle compiute si cambiano a fine corsa.
     modo: 'somma' = si accumula fra le corse, 'corsa' = si accumula in una corsa sola, 'valore' = il migliore della corsa,
     'sotto' = compiuta se il valore resta sotto l'obiettivo. ── */
  var GRADI = ['Sgraffignetto', 'Pupo', 'Regazzino', 'Pischello', 'Er Socio', 'Er più Socio de tutti', 'Capo de zona',
    'Principe de Laurentina', 'Re de Roma', 'Leggenda de GoGoBar'];
  var MISSIONI_PER_GRADO = 3;
  function nomeGrado(gr) { return gr < GRADI.length ? GRADI[gr] : GRADI[GRADI.length - 1] + ' ' + (gr - GRADI.length + 2); }
  function premioGrado(gr) { return 60 + 40 * gr; }
  function quanti(n, uno, piu) { return n === 1 ? uno : n.toLocaleString('it-IT') + ' ' + piu; }
  var MISSIONI = [
    { id: 'metri', ev: 'metri', modo: 'valore', premio: 20, obj: function (gr) { return [500, 1000, 1500, 2000, 3000, 4000, 5000, 7000, 10000][Math.min(gr, 8)]; },
      t: function (n) { return 'Corri ' + n.toLocaleString('it-IT') + ' m in una corsa'; } },
    { id: 'metriTot', ev: 'metri', modo: 'somma', premio: 20, obj: function (gr) { return 3000 + 2000 * gr; },
      t: function (n) { return 'Corri ' + n.toLocaleString('it-IT') + ' m in totale'; } },
    { id: 'canne', ev: 'canne', modo: 'corsa', premio: 20, obj: function (gr) { return 10 + 6 * gr; },
      t: function (n) { return 'Raccogli ' + n + ' canne in una corsa'; } },
    { id: 'canneTot', ev: 'canne', modo: 'somma', premio: 20, obj: function (gr) { return 50 + 30 * gr; },
      t: function (n) { return 'Raccogli ' + n + ' canne in totale'; } },
    { id: 'senzaColpi', ev: 'senzaColpi', modo: 'valore', premio: 25, obj: function (gr) { return 400 + 250 * gr; },
      t: function (n) { return 'Corri ' + n.toLocaleString('it-IT') + ' m senza prendere colpi'; } },
    { id: 'doppi', ev: 'doppio', modo: 'corsa', premio: 15, obj: function (gr) { return 15 + 5 * gr; },
      t: function (n) { return 'Fai ' + n + ' doppi salti in una corsa'; } },
    { id: 'pesci', ev: 'form-pesci', modo: 'somma', premio: 30, obj: function (gr) { return 1 + Math.floor(gr / 3); },
      t: function (n) { return 'Scivola sotto i 3 pesci spada' + (n > 1 ? ' ' + n + ' volte' : ''); } },
    { id: 'castello', ev: 'form-castello', modo: 'somma', premio: 30, obj: function (gr) { return 1 + Math.floor(gr / 3); },
      t: function (n) { return 'Salta il castello di carte di Durex' + (n > 1 ? ' ' + n + ' volte' : ''); } },
    { id: 'matto', ev: 'form-matto', modo: 'somma', premio: 30, obj: function (gr) { return 1 + Math.floor(gr / 3); },
      t: function (n) { return 'Schiva l\'Aygo che inchioda e riparte' + (n > 1 ? ' ' + n + ' volte' : ''); } },
    { id: 'transenne', ev: 'form-transenne', modo: 'somma', premio: 30, obj: function (gr) { return 1 + Math.floor(gr / 3); },
      t: function (n) { return 'Salta 3 transenne in un colpo solo' + (n > 1 ? ' ' + n + ' volte' : ''); } },
    { id: 'formCanne', ev: 'canneTutte', modo: 'somma', premio: 25, obj: function (gr) { return 1 + Math.floor(gr / 2); },
      t: function (n) { return 'Prendi tutte le canne di ' + quanti(n, 'una formazione', 'formazioni'); } },
    { id: 'sette', ev: 'canne7', modo: 'somma', premio: 40, da: 2, obj: function () { return 1; },
      t: function () { return 'Prendi tutte e 7 le canne sparse'; } },
    { id: 'sgambetto', ev: 'sgambetto', modo: 'somma', premio: 30, da: 1, obj: function (gr) { return 1 + Math.floor(gr / 3); },
      t: function (n) { return 'Fai lo sgambetto a ' + quanti(n, 'un carabiniere', 'carabinieri'); } },
    { id: 'abbatti', ev: 'abbatti', modo: 'somma', premio: 25, da: 1, obj: function (gr) { return 2 + gr; },
      t: function (n) { return 'Abbatti ' + n + ' tifosi con una canna'; } },
    { id: 'palazzi', ev: 'palazzo', modo: 'somma', premio: 25, obj: function (gr) { return 1 + Math.floor(gr / 2); },
      t: function (n) { return 'Attraversa ' + quanti(n, 'un palazzo', 'palazzi'); } },
    { id: 'jet', ev: 'jet', modo: 'somma', premio: 25, obj: function (gr) { return 1 + Math.floor(gr / 3); },
      t: function (n) { return 'Schiva lo stormo di jet' + (n > 1 ? ' ' + n + ' volte' : ''); } },
    { id: 'pringles', ev: 'pringles', modo: 'somma', premio: 20, obj: function (gr) { return 1 + Math.floor(gr / 2); },
      t: function (n) { return 'Mangia ' + quanti(n, 'un tubo di Pringles', 'tubi di Pringles'); } },
    { id: 'compra', ev: 'compra', modo: 'somma', premio: 15, obj: function () { return 1; },
      // all'avvio della pagina UPGRADE non è ancora definito: allora va bene sempre
      se: function () { return !UPGRADE || UPGRADE.some(function (u) { return livello(u.id) < u.prezzi.length; }); },
      t: function () { return 'Compra qualcosa al Crivo Shop'; } },
    { id: 'muori', ev: 'preso', modo: 'sotto', premio: 15, da: 1, obj: function () { return 300; },
      t: function (n) { return 'Fatti prendere prima dei ' + n + ' m'; } },
    { id: 'colpiBoss', ev: 'colpoBoss', modo: 'somma', premio: 40, da: 3, obj: function (gr) { return 10 + 5 * gr; },
      t: function (n) { return 'Colpisci MaDeLucata con ' + n + ' canne'; } },
    { id: 'sfascia', ev: 'sfascia', modo: 'somma', premio: 25, da: 1, obj: function (gr) { return 5 + 3 * gr; },
      t: function (n) { return 'Sfascia ' + n + ' ostacoli col carrello della spesa'; } },
    { id: 'boss', ev: 'boss', modo: 'somma', premio: 100, da: 4, obj: function () { return 1; },
      t: function () { return 'Sconfiggi il Boss'; } }
  ];
  var MISSIONE = {}; MISSIONI.forEach(function (x) { MISSIONE[x.id] = x; });
  function premioMissione(x, gr) { return Math.round(x.premio * (1 + 0.3 * gr) / 5) * 5; }
  function nuovaMissione(m) {
    var attive = m.slot.map(function (z) { return z.id; });
    var ok = MISSIONI.filter(function (x) { return attive.indexOf(x.id) < 0 && (x.da || 0) <= m.grado && (!x.se || x.se()); });
    var x = ok[Math.floor(Math.random() * ok.length)];
    return { id: x.id, obj: x.obj(m.grado), n: 0, fatta: false };
  }
  function pulisciMissioni(m) {
    if (!m || typeof m !== 'object' || !Array.isArray(m.slot)) m = { grado: 0, fatte: 0, slot: [] };
    m.grado = Math.max(0, Math.floor(+m.grado) || 0); m.fatte = Math.max(0, Math.floor(+m.fatte) || 0);
    m.slot = m.slot.filter(function (z) { return z && MISSIONE[z.id] && +z.obj > 0; }).slice(0, 3)
      .map(function (z) { return { id: z.id, obj: +z.obj, n: Math.max(0, +z.n || 0), fatta: !!z.fatta }; });
    while (m.slot.length < 3) m.slot.push(nuovaMissione(m));
    return m;
  }
  var missioni = null, missioniChi = '';
  function mieMissioni() {
    if (!missioni || missioniChi !== chiaveNome(giocatore)) {
      missioniChi = chiaveNome(giocatore);
      var a = giocatori()[missioniChi] || {};
      missioni = pulisciMissioni(a.missioni);
    }
    return missioni;
  }
  function salvaMissioni() {
    if (PROVA || !giocatore || !missioni || missioniChi !== chiaveNome(giocatore)) return;
    var tutti = giocatori(), a = tutti[missioniChi] || { nome: giocatore, record: 0 };
    missioni.aggiornato = new Date().toISOString(); a.missioni = missioni; tutti[missioniChi] = a; salvaGiocatori(tutti);
    spedisciMissioni();
  }
  // un evento del gioco fa avanzare le missioni che lo aspettano
  function evento(ev, quanto, val) {
    if (!giocatore) return;
    eventoTrofei(ev, quanto, val);
    var m = mieMissioni(), salva = false;
    m.slot.forEach(function (z) {
      var x = MISSIONE[z.id];
      if (z.fatta || x.ev !== ev) return;
      if (x.modo === 'valore') { if (val > z.n) z.n = val; }
      else if (x.modo === 'sotto') { if (val < z.obj) z.n = z.obj; }
      else z.n += quanto == null ? 1 : quanto;
      if (z.n >= z.obj) { compiuta(z, x); salva = true; }
    });
    if (salva || (stato !== 'gioco' && stato !== 'preso')) salvaMissioni();
  }
  function compiuta(z, x) {
    z.fatta = true; z.n = z.obj;
    var premio = premioMissione(x, mieMissioni().grado);
    if (!PROVA) aggiungiCanne(giocatore, premio);
    avvisoMissione(x.t(z.obj), '+' + premio + ' canne');
    fx('ding', 0.5, 1.1); setTimeout(function () { fx('monete', 0.45); }, 160);
  }
  // a inizio corsa ripartono da zero le missioni "in una corsa"
  function iniziaMissioni() {
    if (!giocatore) return;
    mieMissioni().slot.forEach(function (z) { var x = MISSIONE[z.id]; if (!z.fatta && x.modo !== 'somma') z.n = 0; });
  }
  // a fine corsa: le compiute si cambiano, ogni 3 sali di grado. Restituisce cosa mostrare nella schermata finale
  function chiudiMissioni() {
    if (!giocatore) return null;
    var m = mieMissioni(), prima = m.grado, righe = m.slot.map(function (z) { return { z: { id: z.id, obj: z.obj, n: z.n, fatta: z.fatta }, x: MISSIONE[z.id], gr: m.grado }; });   // copia: com'erano a fine corsa
    m.slot = m.slot.map(function (z) {
      if (!z.fatta) { if (MISSIONE[z.id].modo !== 'somma') z.n = 0; return z; }
      m.fatte++; return null;
    });
    m.grado = Math.floor(m.fatte / MISSIONI_PER_GRADO);
    var resto = m.slot.filter(Boolean); m.slot = resto;
    while (m.slot.length < 3) m.slot.push(nuovaMissione(m));
    var regalo = 0;
    for (var gr = prima + 1; gr <= m.grado; gr++) regalo += premioGrado(gr);
    if (regalo && !PROVA) aggiungiCanne(giocatore, regalo);
    salvaMissioni();
    return { righe: righe, grado: m.grado, salito: m.grado > prima, regalo: regalo };
  }
  function stelleGrado(m) {
    var k = m.fatte % MISSIONI_PER_GRADO, s = '';
    for (var i = 0; i < MISSIONI_PER_GRADO; i++) s += i < k ? '★' : '☆';
    return s;
  }
  function rigaMissione(z, x, gr) {
    var li = document.createElement('li'); if (z.fatta) li.className = 'fatta';
    var cosa = testo('span', x.t(z.obj)); cosa.className = 'cosa';
    var premio = testo('b', '+' + premioMissione(x, gr)); premio.title = 'canne';
    var barra = document.createElement('i'); barra.className = 'barra';
    var dentro = document.createElement('i'); dentro.style.width = Math.min(100, z.n / z.obj * 100) + '%'; barra.append(dentro);
    var conto = testo('small', z.fatta ? 'fatta' : x.modo === 'sotto' ? '' : Math.floor(z.n).toLocaleString('it-IT') + ' / ' + z.obj.toLocaleString('it-IT'));
    li.append(cosa, premio, barra, conto);
    return li;
  }
  function disegnaMissioni() {
    var str = document.getElementById('apriMissioni');
    str.hidden = !giocatore;
    aggiornaContoTrofei();
    if (!giocatore) return;
    var m = mieMissioni(), da = m.slot.filter(function (z) { return !z.fatta; }).length;
    document.getElementById('gradoStriscia').textContent = nomeGrado(m.grado) + ' ' + stelleGrado(m);
    document.getElementById('contoStriscia').textContent = da === 1 ? '1 da fare' : da + ' da fare';
    document.getElementById('gradoPan').textContent = nomeGrado(m.grado);
    document.getElementById('stellePan').textContent = stelleGrado(m);
    var dopo = MISSIONI_PER_GRADO - m.fatte % MISSIONI_PER_GRADO;
    document.getElementById('prossimoGrado').textContent = 'Ancora ' + quanti(dopo, 'una missione', 'missioni') + ' per diventare ' + nomeGrado(m.grado + 1) + ' (+' + premioGrado(m.grado + 1) + ' canne)';
    var ol = document.getElementById('listaMissioni'); ol.textContent = '';
    m.slot.forEach(function (z) { ol.append(rigaMissione(z, MISSIONE[z.id], m.grado)); });
  }
  function missioniFine(r) {
    var box = document.getElementById('missioniFine');
    box.hidden = !r;
    if (!r) return;
    var m = mieMissioni();
    document.getElementById('gradoFine').textContent = nomeGrado(r.grado) + ' ' + stelleGrado(m);
    var ol = document.getElementById('listaMissioniFine'); ol.textContent = '';
    r.righe.forEach(function (w) { ol.append(rigaMissione(w.z, w.x, w.gr)); });
    var su = document.getElementById('gradoSu');
    su.hidden = !r.salito;
    if (r.salito) su.textContent = 'Sei salito di grado: ' + nomeGrado(r.grado) + '! Crivo ti regala ' + r.regalo + ' canne';
  }
  // avviso in alto quando compi una missione (in corsa o al Crivo Shop); se ne arrivano due di fila si mettono in coda
  var codaAvvisi = [], avvisoTimer = null;
  function avvisoMissione(cosa, premio, titolo, classe) {
    codaAvvisi.push([cosa, premio, titolo || 'Missione compiuta', classe || '']);
    if (!avvisoTimer) prossimoAvviso();
  }
  function prossimoAvviso() {
    var el = document.getElementById('avvisoMissione'), a = codaAvvisi.shift();
    if (!a) { el.hidden = true; avvisoTimer = null; return; }
    el.querySelector('b').textContent = a[0]; el.querySelector('span').textContent = a[1]; el.querySelector('small').textContent = a[2];
    el.className = 'avviso-missione' + (a[3] ? ' ' + a[3] : '');
    el.hidden = false; void el.offsetWidth; el.classList.add('entra');
    avvisoTimer = setTimeout(prossimoAvviso, codaAvvisi.length ? 1700 : 2900);   // se ce ne sono altri in coda, più svelto
  }

  /* ── Achievement: divisi per rarità come i trofei della Bisca; quelli nascosti compaiono solo quando li sblocchi.
     Ognuno ascolta un evento del gioco (gli stessi delle missioni, più qualcuno suo): `ok(val, c)` dice se è preso,
     con `val` il valore dell'evento e `c` i contatori della corsa (quante volte è successo ogni evento).
     Si salvano fra gli upgrade del giocatore come upg/tr_<id> = 1, così viaggiano online senza regole nuove. ── */
  var RARITA = { comune: 'Comune', raro: 'Raro', epico: 'Epico', leggendario: 'Leggendario' };
  var TROFEI = [
    { id: 'km1', r: 'comune', nome: 'Scaldato', desc: 'Corri 1 km in una corsa', ev: 'metri', ok: function (v) { return v >= 1000; } },
    { id: 'canne25', r: 'comune', nome: 'Fumantino', desc: 'Raccogli 25 canne in una corsa', ev: 'canne', ok: function (v, c) { return c.canne >= 25; } },
    { id: 'doppi10', r: 'comune', nome: 'Molleggiato', desc: 'Fai 10 doppi salti in una corsa', ev: 'doppio', ok: function (v, c) { return c.doppio >= 10; } },
    { id: 'sgambetto', r: 'comune', nome: 'Sgambetto', desc: 'Fai lo sgambetto a un carabiniere', ev: 'sgambetto' },
    { id: 'palazzo', r: 'comune', nome: 'Condomino', desc: 'Attraversa un palazzo', ev: 'palazzo' },
    { id: 'pringles', r: 'comune', nome: 'Once you pop', desc: 'Mangia un tubo di Pringles', ev: 'pringles' },
    { id: 'abbatti', r: 'comune', nome: 'Cecchino', desc: 'Abbatti un calciatore con una canna', ev: 'abbatti' },
    { id: 'compra', r: 'comune', nome: 'Cliente', desc: 'Compra qualcosa da Crivo o da Vito', ev: 'compra' },
    { id: 'sfascia5', r: 'comune', nome: 'Sfasciacarrozze', desc: 'Sfascia 5 ostacoli col carrello in una corsa', ev: 'sfascia', ok: function (v, c) { return c.sfascia >= 5; } },

    { id: 'km5', r: 'raro', nome: 'Maratoneta', desc: 'Corri 5 km in una corsa', ev: 'metri', ok: function (v) { return v >= 5000; } },
    { id: 'canne100', r: 'raro', nome: 'Coltivatore diretto', desc: 'Raccogli 100 canne in una corsa', ev: 'canne', ok: function (v, c) { return c.canne >= 100; } },
    { id: 'senza2', r: 'raro', nome: 'Intoccabile', desc: 'Corri 2 km senza prendere colpi', ev: 'senzaColpi', ok: function (v) { return v >= 2000; } },
    { id: 'jet', r: 'raro', nome: 'Top Gun', desc: 'Schiva le frecce', ev: 'jet' },
    { id: 'castello', r: 'raro', nome: 'Architetto', desc: 'Salta il castello di carte di Durex', ev: 'form-castello' },
    { id: 'matto', r: 'raro', nome: 'Riflessi', desc: 'Schiva l\'Aygo che inchioda e riparte', ev: 'form-matto' },
    { id: 'pila', r: 'raro', nome: 'Asta', desc: 'Salta le tre transenne impilate 5 volte in una corsa', ev: 'pila', ok: function (v, c) { return c.pila >= 5; } },
    { id: 'palazzi3', r: 'raro', nome: 'Amministratore', desc: 'Attraversa 3 palazzi in una corsa', ev: 'palazzo', ok: function (v, c) { return c.palazzo >= 3; } },
    { id: 'sgambetti3', r: 'raro', nome: 'Recidivo', desc: 'Fai 3 sgambetti in una corsa', ev: 'sgambetto', ok: function (v, c) { return c.sgambetto >= 3; } },
    { id: 'bossArriva', r: 'raro', nome: 'Faccia a faccia', desc: 'Arriva davanti a MaDeLucata', ev: 'bossArriva' },
    { id: 'grado3', r: 'raro', nome: 'Pischello', desc: 'Diventa Pischello con le missioni', ev: 'stato', ok: function () { return mieMissioni().grado >= 3; } },

    { id: 'boss', r: 'epico', nome: 'Killala Killer', desc: 'Sconfiggi MaDeLucata', ev: 'boss' },
    { id: 'km15', r: 'epico', nome: 'Fondista', desc: 'Corri 15 km in una corsa', ev: 'metri', ok: function (v) { return v >= 15000; } },
    { id: 'senza5', r: 'epico', nome: 'Fantasma', desc: 'Corri 5 km senza prendere colpi', ev: 'senzaColpi', ok: function (v) { return v >= 5000; } },
    { id: 'canne300', r: 'epico', nome: 'Piantagione', desc: 'Raccogli 300 canne in una corsa', ev: 'canne', ok: function (v, c) { return c.canne >= 300; } },
    { id: 'sfascia20', r: 'epico', nome: 'Demolitore', desc: 'Sfascia 20 ostacoli col carrello in una corsa', ev: 'sfascia', ok: function (v, c) { return c.sfascia >= 20; } },
    { id: 'crivoPieno', r: 'epico', nome: 'Miglior cliente', desc: 'Compra tutto il Crivo Shop', ev: 'stato', ok: function () { return negozioPieno(UPGRADE); } },
    { id: 'vitoPieno', r: 'epico', nome: 'Carrello da corsa', desc: 'Compra tutta l\'Officina di Vito', ev: 'stato', ok: function () { return negozioPieno(UPGRADE_VITO); } },
    { id: 'grado7', r: 'epico', nome: 'Principe', desc: 'Diventa Principe de Laurentina', ev: 'stato', ok: function () { return mieMissioni().grado >= 7; } },

    { id: 'km25', r: 'leggendario', nome: 'Forrest Marf', desc: 'Corri 25 km in una corsa', ev: 'metri', ok: function (v) { return v >= 25000; } },
    { id: 'boss2', r: 'leggendario', nome: 'Doppietta', desc: 'Sconfiggi MaDeLucata due volte in una corsa', ev: 'boss', ok: function (v, c) { return c.boss >= 2; } },
    { id: 'bossIlleso', r: 'leggendario', nome: 'Manco un graffio', desc: 'Sconfiggi MaDeLucata senza prendere colpi durante lo scontro', ev: 'boss', ok: function (v, c) { return (c.colpo || 0) === (c.colpiAlBoss || 0); } },
    { id: 'grado9', r: 'leggendario', nome: 'Leggenda', desc: 'Diventa Leggenda de GoGoBar', ev: 'stato', ok: function () { return mieMissioni().grado >= 9; } },

    { id: 'oltraggio', r: 'comune', segreto: true, nome: 'Oltraggio', desc: 'Tira una canna a un carabiniere', ev: 'oltraggio' },
    { id: 'presto', r: 'comune', segreto: true, nome: 'Manco partito', desc: 'Fatti prendere prima dei 50 m', ev: 'preso', ok: function (v) { return v < 50; } },
    { id: 'facciata', r: 'comune', segreto: true, nome: 'Testata', desc: 'Sbatti contro la facciata di un palazzo', ev: 'facciata' },
    { id: 'povero', r: 'comune', segreto: true, nome: 'Morto de fame', desc: 'Chiedi 5 volte di fila qualcosa che non ti puoi permettere', ev: 'povero', ok: function (v, c) { return c.povero >= 5; } },
    { id: 'vuoto', r: 'comune', segreto: true, nome: 'A secco', desc: 'Prova a tirare 10 volte senza canne in una corsa', ev: 'vuoto', ok: function (v, c) { return c.vuoto >= 10; } },
    { id: 'inchioda', r: 'raro', segreto: true, nome: 'Fammi scendere', desc: 'Fai inchiodare Crivo nei primi 100 m', ev: 'inchioda', ok: function (v) { return v < 100; } },
    { id: 'aSecco', r: 'raro', segreto: true, nome: 'Tasche vuote', desc: 'Arriva a 3 km senza raccogliere canne', ev: 'metri', ok: function (v, c) { return v >= 3000 && !c.canne; } },
    { id: 'seconda', r: 'epico', segreto: true, nome: 'Miracolato', desc: 'Usa la seconda possibilità', ev: 'seconda' },
    { id: 'bossSenzaCanne', r: 'leggendario', segreto: true, nome: 'A mani nude', desc: 'Sconfiggi MaDeLucata senza tirarle neanche una canna', ev: 'boss', ok: function (v, c) { return (c.colpoBoss || 0) === (c.colpiBossPrima || 0); } }
  ];
  var contiTrofei = {}, trofeiProva = {};
  function negozioPieno(lista) { return lista.every(function (u) { return livello(u.id) >= u.prezzi.length; }); }
  function haTrofeo(id) { return PROVA ? !!trofeiProva[id] : livello('tr_' + id) > 0; }
  function sbloccaTrofeo(t) {
    if (haTrofeo(t.id)) return;
    if (PROVA) trofeiProva[t.id] = 1;
    else salvaDati(giocatore, function (a) { a.upg['tr_' + t.id] = 1; });
    avvisoMissione(t.nome, t.desc, 'Achievement ' + RARITA[t.r].toLowerCase(), 'r-' + t.r);
    fx('ding', 0.5, t.r === 'leggendario' ? 0.8 : t.r === 'epico' ? 0.95 : 1.2); setTimeout(function () { fx('potere', 0.35, 1.2); }, 140);
    aggiornaContoTrofei();
  }
  function eventoTrofei(ev, quanto, val) {
    if (!giocatore) return;
    var c = contiTrofei;
    c[ev] = (c[ev] || 0) + (quanto == null ? 1 : quanto);
    if (ev === 'bossArriva') { c.colpiAlBoss = c.colpo || 0; c.colpiBossPrima = c.colpoBoss || 0; }
    if (ev !== 'povero') c.povero = ev === 'compra' ? 0 : c.povero;
    if (ev === 'compra' || ev === 'preso') eventoTrofei('stato', 0);
    for (var i = 0; i < TROFEI.length; i++) {
      var t = TROFEI[i];
      if (t.ev === ev && !haTrofeo(t.id) && (!t.ok || t.ok(val, c))) sbloccaTrofeo(t);
    }
  }
  // platini GoGoldBar (+5 GGB a click ciascuno): fino agli epici, i leggendari, i nascosti. Solo per il proprio account
  function controllaPlatino() {
    if (PROVA || !window.GoGoldBar || !giocatore || chiaveNome(giocatore) !== chiaveNome(nomeAccount())) return;
    function tutti(f) { return TROFEI.filter(f).every(function (t) { return haTrofeo(t.id); }); }
    if (tutti(function (t) { return !t.segreto && t.r !== 'leggendario'; })) GoGoldBar.trofeo('cm_epico');
    if (tutti(function (t) { return !t.segreto && t.r === 'leggendario'; })) GoGoldBar.trofeo('cm_leggendario');
    if (tutti(function (t) { return t.segreto; })) GoGoldBar.trofeo('cm_nascosti');
  }
  function aggiornaContoTrofei() {
    var str = document.getElementById('apriTrofei'); str.hidden = !giocatore;
    if (!giocatore) return;
    controllaPlatino();
    var presi = TROFEI.filter(function (t) { return haTrofeo(t.id); }).length;
    document.getElementById('contoTrofei').textContent = presi + ' / ' + TROFEI.length;
  }
  function disegnaTrofei() {
    eventoTrofei('stato', 0);
    var box = document.getElementById('trofeiGriglia'); box.textContent = '';
    var presi = TROFEI.filter(function (t) { return haTrofeo(t.id); }).length;
    document.getElementById('trofeiPresi').textContent = presi + ' / ' + TROFEI.length;
    Object.keys(RARITA).forEach(function (r) {
      var lista = TROFEI.filter(function (t) { return t.r === r && (!t.segreto || haTrofeo(t.id)); });
      var capo = document.createElement('div'); capo.className = 'rarita-capo r-' + r;
      capo.append(RARITA[r], testo('small', lista.filter(function (t) { return haTrofeo(t.id); }).length + ' / ' + lista.length));
      box.append(capo);
      lista.forEach(function (t) {
        var d = document.createElement('div'); d.className = 'trofeo r-' + r + (haTrofeo(t.id) ? ' ok' : '');
        d.append(testo('b', t.nome), testo('small', t.desc + (t.segreto ? ' · nascosto' : ''))); box.append(d);
      });
    });
    var nascosti = TROFEI.filter(function (t) { return t.segreto && !haTrofeo(t.id); }).length;
    if (nascosti) {
      var cn = document.createElement('div'); cn.className = 'rarita-capo'; cn.style.setProperty('--rc', 'var(--muted)');
      cn.append('Nascosti', testo('small', nascosti === 1 ? 'ne manca 1' : 'ne mancano ' + nascosti)); box.append(cn);
      for (var i = 0; i < nascosti; i++) { var q = document.createElement('div'); q.className = 'trofeo segreto'; q.append(testo('b', '???'), testo('small', 'Compare quando lo sblocchi')); box.append(q); }
    }
  }
  (function () {
    var pan = document.getElementById('trofeiPan'), apri = document.getElementById('apriTrofei');
    function mostra() { disegnaTrofei(); menu.hidden = true; pan.hidden = false; fx('click', 0.4, 1.3); }
    apri.addEventListener('click', mostra);
    apri.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); mostra(); } });
    document.getElementById('chiudiTrofei').addEventListener('click', function () { pan.hidden = true; menu.hidden = false; aggiornaContoTrofei(); });
  })();

  /* ── Musica e suoni ── */
  // tre musiche: lobby (menu), corsa, morte (schermata finale); ne suona una alla volta
  var musica = document.getElementById('musica');
  var TRACCE = { gioco: musica, jungle: document.getElementById('musicaJungle'), lobby: document.getElementById('musicaLobby'), morte: document.getElementById('musicaMorte'), boss: document.getElementById('musicaBoss') };
  Object.keys(TRACCE).forEach(function (k) { TRACCE[k].volume = k === 'jungle' || k === 'boss' ? 0.87 : 0.55; });   // jungle e boss 4 dB sopra (Leo)
  var traccia = 'lobby';
  // in corsa le due tracce si alternano: parte sempre la prima (corri-marf-corsa.mp3), finita quella la jungle, poi di nuovo la prima
  var DOPO = { gioco: 'jungle', jungle: 'gioco' };
  Object.keys(DOPO).forEach(function (k) {
    TRACCE[k].addEventListener('ended', function () { if (traccia === k) suona(DOPO[k]); });
  });
  function suona(nome) {
    Object.keys(TRACCE).forEach(function (k) { if (k !== nome) TRACCE[k].pause(); });
    if (traccia !== nome) { traccia = nome; try { TRACCE[nome].currentTime = 0; } catch (e) {} }
    avviaMusica();
  }
  var audioOn = leggi('audio', '1') === '1', actx = null;
  var btnAudio = document.getElementById('audio');
  function aggiornaAudio() {
    btnAudio.textContent = audioOn ? '♪ on' : '♪ off';
    Object.keys(TRACCE).forEach(function (k) { TRACCE[k].muted = !audioOn; });
  }
  aggiornaAudio();
  btnAudio.addEventListener('click', function () {
    audioOn = !audioOn; scrivi('audio', audioOn ? '1' : '0'); aggiornaAudio();
    if (audioOn) avviaMusica();
  });
  function avviaMusica() { if (!audioOn) return; var p = TRACCE[traccia].play(); if (p && p.catch) p.catch(function () {}); }
  // il browser non fa partire l'audio da solo: la musica della lobby parte al primo tocco o tasto
  function primoGesto() {
    window.removeEventListener('pointerdown', primoGesto, true); window.removeEventListener('keydown', primoGesto, true);
    if (TRACCE[traccia].paused) avviaMusica();
  }
  window.addEventListener('pointerdown', primoGesto, true); window.addEventListener('keydown', primoGesto, true);
  /* ── Effetti sonori: foley e sound design royalty free (Oculus Audio Pack di Meta e Kenney, CC0: sfx/LICENZA.txt), in Web Audio ──
     fx(nome, volume, velocità): la velocità cambia anche l'intonazione (0.5 = un'ottava sotto).
     I suoni con più varianti (salto-1, salto-2…) ne pescano una a caso, così i colpi ripetuti non suonano tutti uguali. */
  var SFX = {}, SFX_VARIANTI = { salto: 3, atterra: 2, swish: 3, fruscio: 2, whoosh: 2, pugno: 3, cazzotto: 3, calcio: 2, uomo: 2, lei: 4,
    sforzo: 2, campanella: 2, strega: 3, sputo: 2, ding: 2, disco: 2, passo: 5, thump: 2,
    'crivo-costosa': 5, 'crivo-riuscita': 6, 'crivo-fallita': 7,
    'vito-apre': 3, 'vito-guarda': 2, 'vito-riuscita': 6, 'vito-costosa': 1, 'vito-fallita': 1,
    // la voce di Marf (registrata da Leo)
    'marf-partenza': 4, 'marf-frenata': 5, 'marf-salto': 3, 'marf-scivolata': 4, 'marf-lancio': 7, 'marf-morte': 10,
    'marf-danno': 8, 'marf-jesus': 12, 'marf-crivo': 11, 'marf-vito': 7 };   // e di Vito, all'officina   // voci del mercante del Crivo Shop
  var SFX_NOMI = ['canna', 'brace', 'morso', 'monete', 'mazzata', 'urlo', 'boato', 'tonfo', 'parata', 'click', 'errore', 'allarme', 'potere',
    'laser', 'carica-laser', 'jet', 'esplosione', 'oro', 'ding-carica', 'spada-accesa', 'spada-colpo', 'fruscio-scivolata', 'scivolata-loop',
    'motore-loop', 'frenata', 'vetro'];
  var VOLUME_FX = 0.5;   // tutti gli effetti 6 dB sotto
  Object.keys(SFX_VARIANTI).forEach(function (n) { for (var i = 1; i <= SFX_VARIANTI[n]; i++) SFX_NOMI.push(n + '-' + i); });
  function contestoAudio() {
    try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
    if (actx.state === 'suspended' && actx.resume) actx.resume().catch(function () {});
    if (!SFX._caricati) {
      SFX._caricati = true;
      SFX_NOMI.forEach(function (n) {
        fetch('sfx/' + n + '.mp3').then(function (r) { return r.arrayBuffer(); }).then(function (dati) {
          actx.decodeAudioData(dati, function (buf) { SFX[n] = buf; }, function () {});
        }).catch(function () {});
      });
    }
    return actx;
  }
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, contestoAudio, { once: true, passive: true }); });
  function fx(nome, vol, vel) {
    if (!audioOn) return;
    try {
      if (SFX_VARIANTI[nome]) nome += '-' + (1 + Math.floor(Math.random() * SFX_VARIANTI[nome]));
      var c = contestoAudio(), buf = SFX[nome]; if (!c || !buf) return;
      var s = c.createBufferSource(), gn = c.createGain();
      s.buffer = buf; s.playbackRate.value = vel || 1; gn.gain.value = (vol == null ? 0.5 : vol) * VOLUME_FX;
      s.connect(gn); gn.connect(c.destination); s.start();
      return s;
    } catch (e) {}
  }

  /* la voce di Marf: per ogni tipo le registrazioni girano a sacchetto (tutte prima di ripeterne una, mai la stessa due volte di fila);
     da/a scelgono un sottoinsieme (frenata 1-2 al parabrezza, 3-5 all'atterraggio; morte 8-10 solo se lo prendono le pischelle).
     Una battuta nuova taglia quella che sta ancora dicendo; con coda aspetta che finisca. Torna i secondi che dura. */
  var VOL_MARF = 1, voceM = null, fineVoceM = 0, sacchiMarf = {};
  function voceMarf(tipo, da, a, coda) {
    var n = SFX_VARIANTI['marf-' + tipo]; if (!n || !audioOn) return 0;
    da = da || 1; a = Math.min(a || n, n);
    var chiave = tipo + da + '-' + a, sac = sacchiMarf[chiave] || (sacchiMarf[chiave] = { pesca: [], ultima: 0 });
    if (!sac.pesca.length) {
      for (var i = da; i <= a; i++) sac.pesca.push(i);
      for (var j = sac.pesca.length - 1; j > 0; j--) { var r = Math.floor(Math.random() * (j + 1)), t = sac.pesca[j]; sac.pesca[j] = sac.pesca[r]; sac.pesca[r] = t; }
      if (sac.pesca.length > 1 && sac.pesca[sac.pesca.length - 1] === sac.ultima) sac.pesca.unshift(sac.pesca.pop());
    }
    var k = sac.pesca.pop(); sac.ultima = k;
    try {
      var c = contestoAudio(), buf = SFX['marf-' + tipo + '-' + k]; if (!c || !buf) return 0;
      var quando = coda ? Math.max(c.currentTime, fineVoceM) : c.currentTime;
      if (!coda && voceM) { try { voceM.stop(); } catch (e) {} }
      var s = c.createBufferSource(), gn = c.createGain();
      s.buffer = buf; gn.gain.value = VOL_MARF * VOLUME_FX;
      s.connect(gn); gn.connect(c.destination); s.start(quando);
      voceM = s; fineVoceM = quando + buf.duration;
      return fineVoceM - c.currentTime;
    } catch (e) { return 0; }
  }
  // salti e scivolate: la battuta scappa ogni tanto, più o meno una volta ogni 20
  var contaVoce = { salto: 8 + Math.floor(Math.random() * 12), scivolata: 8 + Math.floor(Math.random() * 12) };
  function voceOgniTanto(tipo) {
    if (--contaVoce[tipo] > 0) return;
    contaVoce[tipo] = 14 + Math.floor(Math.random() * 13);
    voceMarf(tipo);
  }

  // fruscio continuo mentre Marf scivola a terra: un loop che parte e si spegne con una piccola dissolvenza
  var scivolata = null;
  function suonoScivolata(on) {
    try {
      if (on && !scivolata && audioOn && actx && SFX['scivolata-loop']) {
        var s = actx.createBufferSource(), gn = actx.createGain(), buf = SFX['scivolata-loop'];
        s.buffer = buf; s.loop = true; s.loopStart = 0.05; s.loopEnd = buf.duration - 0.05;
        gn.gain.setValueAtTime(0, actx.currentTime); gn.gain.linearRampToValueAtTime(0.16 * VOLUME_FX, actx.currentTime + 0.08);
        s.connect(gn); gn.connect(actx.destination); s.start(0, 0.05);
        scivolata = { s: s, gn: gn };
      } else if ((!on || !audioOn) && scivolata) {
        var v = scivolata; scivolata = null;
        v.gn.gain.cancelScheduledValues(actx.currentTime); v.gn.gain.setValueAtTime(v.gn.gain.value, actx.currentTime);
        v.gn.gain.linearRampToValueAtTime(0, actx.currentTime + 0.1); v.s.stop(actx.currentTime + 0.12);
      }
    } catch (e) { scivolata = null; }
  }

  // loop generico (il motore della Punto): parte, cambia giri e si spegne con una piccola dissolvenza
  var LOOP = {};
  function suonoLoop(nome, on, vol, giri) {
    try {
      var l = LOOP[nome];
      if (on && !l && audioOn && actx && SFX[nome]) {
        var s = actx.createBufferSource(), gn = actx.createGain(), buf = SFX[nome];
        s.buffer = buf; s.loop = true; s.loopStart = 0.05; s.loopEnd = buf.duration - 0.05;
        gn.gain.setValueAtTime(0, actx.currentTime); gn.gain.linearRampToValueAtTime((vol || 0.4) * VOLUME_FX, actx.currentTime + 0.15);
        s.connect(gn); gn.connect(actx.destination); s.start(0, 0.05);
        l = LOOP[nome] = { s: s, gn: gn };
      } else if ((!on || !audioOn) && l) {
        LOOP[nome] = null;
        l.gn.gain.cancelScheduledValues(actx.currentTime); l.gn.gain.setValueAtTime(l.gn.gain.value, actx.currentTime);
        l.gn.gain.linearRampToValueAtTime(0, actx.currentTime + 0.12); l.s.stop(actx.currentTime + 0.15);
        return;
      }
      if (l && giri) l.s.playbackRate.value = giri;
    } catch (e) { LOOP[nome] = null; }
  }

  // i font del canvas vanno caricati a mano (il DOM non li usa tutti)
  if (document.fonts && document.fonts.load) ['italic 700 32px "Chakra Petch"', '600 13px "Chakra Petch"', '500 13px "DM Mono"']
    .forEach(function (f) { document.fonts.load(f).catch(function () {}); });

  /* ── Pannelli, giocatori e classifica ── */
  var menu = document.getElementById('menu'), fine = document.getElementById('fine');
  var nomeMenu = document.getElementById('nomeMenu'), notaMenu = document.getElementById('notaMenu');
  var nota = document.getElementById('nota'), btnSalva = document.getElementById('salva');
  var API = window.CorriMarfClassifica;
  var online = {};                     // chiave → { nome, punti } dalla classifica

  function scegli(nome, punti) {
    var tutti = giocatori(), k = chiaveNome(nome), a = tutti[k] || { nome: nome, record: 0 };
    if (API && API.letta) {            // la classifica online comanda: se lì il record non c'è (o è stato tolto), riparte da 0
      a.record = online[k] ? online[k].punti : 0;
      if (online[k]) a.nome = online[k].nome;
    }
    if (punti) a.record = Math.max(+a.record || 0, punti);
    tutti[k] = a; salvaGiocatori(tutti);
    giocatore = a.nome; record = +a.record || 0; scrivi('nome', giocatore);
    scaricaDati(giocatore);
    aggiornaChi();
  }
  // Corsetta: dopo aver battuto MaDeLucata la prima volta compare lo switch fra Corri e Crivo Shop.
  // Acceso, il bottone diventa "Corsetta": niente boss, corsa libera infinita (lo switch si ricorda per questo browser)
  function corsettaSbloccata() { return !!giocatore && (haTrofeo('boss') || record > 10000); }   // record oltre i 10 km del boss = l'hai battuto (i metri si fermano durante lo scontro)
  function corsettaAttiva() { return corsettaSbloccata() && leggi('corsetta', '') === '1'; }
  function aggiornaCorsetta() {
    var su = corsettaSbloccata(), on = corsettaAttiva(), swCorsetta = document.getElementById('corsetta'), btnGioca = document.getElementById('gioca');
    swCorsetta.hidden = !su; swCorsetta.setAttribute('aria-checked', on ? 'true' : 'false');
    btnGioca.textContent = on ? 'Corsetta' : 'Corri!'; btnGioca.classList.toggle('corsetta', on);
    adattaAzioni();
  }
  // Corri, switch, Crivo Shop e Officina stanno sempre su una riga: se non ci stanno si rimpicciolisce il testo
  function adattaAzioni() {
    var r = document.querySelector('.azioni'); if (!r || !r.offsetParent) return;
    var corti = [['apriMarket', 'Crivo Shop', 'Crivo'], ['apriOfficina', 'Officina di Vito', 'Officina']];
    function prova(corto, min) {
      corti.forEach(function (c) { document.getElementById(c[0]).textContent = c[corto ? 2 : 1]; });
      var f = 1; r.style.fontSize = '';
      while (r.scrollWidth > r.clientWidth + 1 && f > min) { f -= 0.03; r.style.fontSize = f.toFixed(2) + 'em'; }
      return f;
    }
    if (prova(false, 0.78) <= 0.78 && r.scrollWidth > r.clientWidth + 1) prova(true, 0.5);   // sui telefoni: nomi corti
  }
  if (window.ResizeObserver) { var azW = 0; new ResizeObserver(function (e) { var w = Math.round(e[0].contentRect.width); if (w && w !== azW) { azW = w; adattaAzioni(); } }).observe(document.querySelector('.azioni')); }
  else window.addEventListener('resize', function () { setTimeout(adattaAzioni, 60); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(adattaAzioni);
  document.getElementById('corsetta').addEventListener('click', function () {
    scrivi('corsetta', corsettaAttiva() ? '' : '1'); fx('click', 0.4, 1.3); aggiornaCorsetta();
  });
  function aggiornaChi() {
    var chi = document.getElementById('chiCorre');
    chi.textContent = '';
    var conAccount = !!nomeAccount();
    if (giocatore) { chi.append('Corre '); chi.append(testo('b', giocatore)); chi.append((conAccount ? ' (account GoGoBar)' : '') + ' · record ' + record.toLocaleString('it-IT') + ' m'); }
    else chi.textContent = 'Chi corre? Scegli il tuo nome o scrivine uno nuovo.';
    nomeMenu.hidden = conAccount;
    disegnaMissioni();
    document.getElementById('cambia').hidden = false;
    document.getElementById('cambia').textContent = conAccount ? 'Torna alla lobby' : 'Cambia giocatore';
    disegnaGiocatori();
    aggiornaCorsetta();
  }
  function disegnaGiocatori() {
    var box = document.getElementById('giocatori'), tutti = {}, loc = giocatori();
    if (nomeAccount()) { box.hidden = true; return; }   // con l'account non si cambia giocatore
    var letta = API && API.letta;
    Object.keys(loc).forEach(function (k) { tutti[k] = { nome: loc[k].nome || k, punti: letta ? 0 : +loc[k].record || 0 }; });
    Object.keys(online).forEach(function (k) { tutti[k] = { nome: online[k].nome, punti: online[k].punti }; });
    var arr = Object.keys(tutti).map(function (k) { return tutti[k]; }).filter(function (x) { return NOME_OK.test(x.nome); })
      .sort(function (a, b) { return b.punti - a.punti || a.nome.localeCompare(b.nome); });
    box.textContent = ''; box.hidden = !arr.length;
    arr.forEach(function (x) {
      var b = document.createElement('button');
      b.type = 'button'; b.title = 'Corri come ' + x.nome;
      b.className = 'giocatore-chip' + (chiaveNome(x.nome) === chiaveNome(giocatore) ? ' attuale' : '');
      b.append(x.nome, testo('small', x.punti.toLocaleString('it-IT')));
      b.addEventListener('click', function () {
        nomeMenu.value = ''; notaMenu.textContent = '';
        nomeConsentito(x.nome).then(function (ok) { if (ok) { scegli(x.nome); inizia(); } });
      });
      box.append(b);
    });
  }
  function caricaOnline() {
    if (!API || !API.attiva) return;
    API.carica(200).then(function (righe) {
      online = {};
      righe.forEach(function (r) { online[chiaveNome(r.nome)] = r; });
      if (giocatore) scegli(giocatore); else disegnaGiocatori();
    });
  }

  function mostraClassifica(box) {
    var giro = box.giro = (box.giro || 0) + 1;        // se arriva una richiesta più nuova, questa non scrive
    box.innerHTML = '';
    var h = document.createElement('h3'); h.textContent = 'Classifica'; box.append(h);
    if (!API || !API.attiva) { box.append(testo('p', 'Record su questo telefono: ' + record + ' m')); return; }
    var attesa = testo('p', 'Carico...'); box.append(attesa);
    API.carica(10).then(function (righe) {
      if (giro !== box.giro) return;
      attesa.remove();
      if (!righe.length) { box.append(testo('p', 'Ancora nessuno. Il primo posto è tuo!')); return; }
      var io = chiaveNome(giocatore);
      var ol = document.createElement('ol');
      righe.forEach(function (r) {
        var li = document.createElement('li');
        if (io && chiaveNome(r.nome) === io) li.className = 'io';
        li.append(testo('span', r.nome), testo('span', r.punti.toLocaleString('it-IT') + ' m'));
        ol.append(li);
      });
      box.append(ol);
    });
  }
  function testo(tag, t) { var e = document.createElement(tag); e.textContent = t; return e; }

  // a fine partita salva da solo sul nome di chi corre (in classifica resta il migliore)
  var daSalvare = 0;
  function salva() {
    if (!API || !API.attiva || !giocatore || !daSalvare) return;
    btnSalva.hidden = true; nota.textContent = 'Salvo in classifica...';
    var punti = daSalvare;
    API.salva(giocatore, punti).then(function () {
      daSalvare = 0;
      nota.textContent = 'Salvato in classifica come ' + giocatore + '.';
      var k = chiaveNome(giocatore);
      if (!online[k] || online[k].punti < punti) online[k] = { nome: giocatore, punti: punti };
      mostraClassifica(document.getElementById('classificaFine'));
      mostraClassifica(document.getElementById('classificaMenu'));   // anche la lobby vede subito il nuovo record
    }, function (e) {
      btnSalva.hidden = false; nota.textContent = (e && e.message) || 'Non sono riuscito a salvare.';
    });
  }
  function provaAvvio() {
    var n = nomeAccount() ? '' : nomeMenu.value.trim();
    notaMenu.textContent = '';
    if (n) {
      if (n.length > 20) { notaMenu.textContent = 'Max 20 caratteri.'; return; }
      if (!NOME_OK.test(n)) { notaMenu.textContent = 'Solo lettere, numeri, spazi e trattini.'; return; }
    }
    if (!n && !giocatore) { notaMenu.textContent = 'Scrivi il tuo nome per correre.'; nomeMenu.focus(); return; }
    nomeConsentito(n || giocatore).then(function (ok) {
      if (!ok) return;
      if (n) { nomeMenu.value = ''; scegli(n); }
      inizia();
    });
  }
  // niente omonimi: un nome preso da un account GoGoBar lo usa solo quell'account
  var controllo = false;
  function nomeConsentito(n) {
    if (!ACC || nomeAccount() || controllo) return Promise.resolve(!controllo);
    controllo = true;
    return ACC.nomeLibero(n).then(function (ok) {
      controllo = false;
      if (!ok) {
        notaMenu.textContent = ACC.nomePreso(n);
        if (chiaveNome(n) === chiaveNome(giocatore)) { giocatore = ''; record = 0; scrivi('nome', ''); aggiornaChi(); }
      }
      return ok;
    });
  }
  function cambiaGiocatore() {
    stato = 'menu'; fine.hidden = true; menu.hidden = false; suona('lobby');
    nomeMenu.value = ''; notaMenu.textContent = '';
    aggiornaChi(); caricaOnline();
    mostraClassifica(document.getElementById('classificaMenu'));
  }
  btnSalva.addEventListener('click', salva);
  nomeMenu.addEventListener('keydown', function (e) { if (e.key === 'Enter') provaAvvio(); });
  document.getElementById('gioca').addEventListener('click', provaAvvio);
  document.getElementById('riprova').addEventListener('click', inizia);
  document.getElementById('cambia').addEventListener('click', cambiaGiocatore);
  aggiornaChi(); caricaOnline();
  if (giocatore) scaricaDati(giocatore);
  if (ACC) {                           // l'account si conferma (o cambia) dopo il controllo online
    var seguiAccount = function () {
      var n = nomeAccount();
      if (n && chiaveNome(n) !== chiaveNome(giocatore)) scegli(n); else aggiornaChi();
      if (!n && giocatore) nomeConsentito(giocatore);   // il nome salvato qui è diventato di un altro account?
    };
    ACC.pronto.then(seguiAccount); ACC.suCambio(seguiAccount);
  }


  /* ── Crivo Shop: upgrade comprati con le canne del portafoglio ──
     Gli id restano quelli vecchi (scudo, vita, magnete, scatto, pringles) così chi li ha già comprati li tiene. */
  var UPGRADE = [
    { id: 'scudo', nome: 'Cuffie insonorizzate', desc: 'Aiutano a stare in bolla per più tempo', prezzi: [75, 180, 400], val: [12, 16, 20, 25], u: function (v) { return 'scudo di ' + v + ' s'; } },
    // l'ultimo livello (7.5) = 7 vite e la seconda possibilità: quando ti prendono paghi canne e riparti
    { id: 'vita', nome: 'Pensiero', desc: 'Un passo più lontano dal greppo', prezzi: [220, 540, 2600], val: [5, 6, 7, 7.5],
      u: function (v) { return 'fino a ' + Math.floor(v) + ' vite' + (v % 1 ? ' e la seconda possibilità' : ''); } },
    { id: 'magnete', nome: 'Scimmia', desc: 'Te ne sfuggono tante... le bombe mai', prezzi: [90, 240, 470], val: [0, 70, 120, 180], u: function (v) { return 'attira da ' + v + ' px'; } },
    { id: 'scatto', nome: 'Bless', desc: 'Momento di chilling', prezzi: [55, 145, 325], val: [0, 0.1, 0.2, 0.3], u: function (v) { return v.toLocaleString('it-IT') + ' s invincibile dopo una canna'; } },
    { id: 'pringles', nome: 'Chimica', desc: 'Il dio Carrefour ti blessa con le sue Pringles', prezzi: [120, 300, 600], val: [0.08, 0.12, 0.16, 0.2], u: function (v) { return Math.round(v * 100) + '% di Pringles'; } },
    // ogni canna raccolta ne vale 2 (bifase) o 3 (trifase): raddoppia o triplica quello che guadagni, quindi costa caro
    { id: 'gian', nome: 'Benedizione der Gian', desc: 'Ti ha insegnato arti oscure...', prezzi: [780, 2340], val: [1, 2, 3],
      u: function (v) { return CANNE_GIAN[v - 1]; }, piu: function (v) { return v > 1 ? 'ogni canna vale ' + v + ' e fa ' + v + ' volte il danno' : 'ogni canna vale 1'; } },
    // a inizio corsa la Punto ti porta avanti di tanti metri: costi stralunati
    { id: 'punto', nome: 'Punto bianca', desc: 'Crivo te da no strappo', prezzi: [650, 1625, 3000, 4800, 7000], val: [0, 1000, 2000, 4000, 6000, 8000],
      u: function (v) { return 'passaggio fino a ' + v.toLocaleString('it-IT') + ' m'; } }
  ];
  /* ── Officina di Vito: upgrade del carrello della spesa, stesse canne e stesso salvataggio (upg/car_*).
     `niente: true` = al livello 0 l'articolo non fa ancora nulla (anche se il suo valore non è zero). ── */
  var UPGRADE_VITO = [
    { id: 'car_durata', nome: 'Ruote nuove', desc: 'Il carrello regge più a lungo', prezzi: [360, 900, 1950], val: [15, 20, 25, 30], u: function (v) { return 'carrello per ' + v + ' s'; } },
    { id: 'car_fiuto', nome: 'Fiuto der carrello', desc: 'Ne trovi di più, e prima', niente: true, prezzi: [450, 1140, 2400], val: [1, 0.85, 0.7, 0.55],
      u: function (v) { return 'un carrello ogni ' + Math.round(2100 * v).toLocaleString('it-IT') + ' m circa'; } },
    // calciatori, transenne, Durex, carabinieri e ragazze li sfasci ma tolgono secondi; pesci spada, Aygo e frecce tricolori ti disarcionano sempre
    { id: 'car_telaio', nome: 'Telaio saldato', desc: 'Sfasciare gli ostacoli gli toglie meno tempo', sempre: true, prezzi: [420, 1050, 2250, 4200], val: [5, 3, 2, 1, 0],
      u: function (v) { return v ? 'ogni ostacolo toglie ' + v + ' s' : 'gli ostacoli non tolgono niente'; } },
    { id: 'car_molle', nome: 'Molle', desc: 'Il carrello salta come si deve', prezzi: [600, 1650], val: [0, 1, 2], u: function (v) { return v > 1 ? 'doppio salto in carrello' : 'salto normale in carrello'; } },
    // ultimo livello (-1): una canna a ostacolo come il terzo, e in più i carabinieri si mettono sotto e valgono una vita
    { id: 'car_cestello', nome: 'Cestello pieno', desc: 'Quello che sfasci finisce nel cestello', prezzi: [540, 1350, 2850, 5400], val: [0, 3, 2, 1, -1],
      u: function (v) { return v > 1 ? '1 canna ogni ' + v + ' ostacoli sfasciati' : v < 0 ? '1 canna a ostacolo, e una vita per ogni carabiniere messo sotto' : '1 canna a ostacolo sfasciato'; } },
    { id: 'car_partenza', nome: 'Carrello in partenza', desc: 'Parti già a bordo', prezzi: [4500], val: [0, 1], u: function () { return 'inizi ogni corsa nel carrello'; } }
  ];
  var CARRELLO_PRIMO = [800, 600, 400, 200];           // Fiuto der carrello: a quanti metri arriva il primo
  var CANNE_GIAN = ['canna', 'bifase', 'trifase'];
  var UPG_ID = {}; UPGRADE.concat(UPGRADE_VITO).forEach(function (u) { UPG_ID[u.id] = u; });
  var NEGOZI = { crivo: { titolo: 'Crivo Shop', lista: UPGRADE, voce: 'crivo', vol: 1.2 },
                 vito: { titolo: 'Officina di Vito', lista: UPGRADE_VITO, voce: 'vito', vol: 2 } };
  var negozio = NEGOZI.crivo;
  // i negozianti si caricano e si decodificano subito, così aprendo lo shop compaiono all'istante
  // finché non sono pronti, il pannello mostra la loro anteprima leggera (nel CSS)
  var NEGOZIANTI_IMG = [['personaggi/mercante.webp', 'crivo-ok'], ['personaggi/vito.webp', 'vito-ok']].map(function (x) {
    var im = new Image();
    im.onload = function () {
      var ok = function () { document.getElementById('market').classList.add(x[1]); };
      if (im.decode) im.decode().then(ok, ok); else ok();
    };
    im.src = x[0]; return im;
  });
  (function () {                                     // lo stesso per Marf nella lobby
    var el = document.getElementById('posterMarf'), vera = new Image();
    vera.onload = function () {
      var ok = function () { el.src = vera.src; el.classList.remove('lq'); };
      if (vera.decode) vera.decode().then(ok, ok); else ok();
    };
    vera.src = el.getAttribute('data-vera');
  })();
  function valore(id) { return UPG_ID[id].val[livello(id)]; }
  var market = document.getElementById('market'), negoziante = market.querySelector('.negoziante');
  /* il mercante reagisce: una voce a caso del tipo giusto, mai la stessa di prima, e la nuova taglia quella che sta ancora parlando */
  var voceCrivo = null, ultimaVoce = {};
  function reazioneCrivo(tipo, mossa) {
    var nome = negozio.voce + '-' + tipo, n = SFX_VARIANTI[nome], k;
    if (n) {
      do { k = 1 + Math.floor(Math.random() * n); } while (n > 1 && k === ultimaVoce[nome]);
      ultimaVoce[nome] = k;
      if (voceCrivo) { try { voceCrivo.stop(); } catch (e) {} }
      voceCrivo = fx(nome + '-' + k, negozio.vol);
    }
    if (!mossa) return;
    negoziante.classList.remove('contento', 'colpito', 'stizzito'); void negoziante.offsetWidth; negoziante.classList.add(mossa);
  }
  // immagini degli articoli: una per livello, arrivano da Leo (shop/<id>-<livello>.webp); intanto quelle che ci sono già nel gioco
  var IMMAGINI_SHOP = {
    scatto: ['shop/scatto-0.webp', 'shop/scatto-1.webp', 'shop/scatto-2.webp', 'shop/scatto-3.webp'],   // Bless: pugno, pollice, shaka, shaka che scuote (di Leo)
    gian: ['shop/gian-0.webp?v=2', 'shop/gian-1.webp?v=2', 'shop/gian-2.webp?v=2'],   // Gian base, bifase, trifase (di Leo)
    // Punto bianca: al livello 0 la citazione di Crivo, dal 1 la Punto base e poi sempre più blessata (di Leo)
    punto: [{ citazione: 'Vai a fette fratè', autore: 'Crivo, sempre' }, 'ogg/punto.webp', 'shop/punto-1.webp', 'shop/punto-2.webp', 'shop/punto-3.webp', 'shop/punto-4.webp'],
    scudo: ['shop/scudo-0.webp?v=2', 'shop/scudo-1.webp?v=2', 'shop/scudo-2.webp?v=2', 'shop/scudo-3.webp?v=2'],   // Cuffie insonorizzate: Sony, da studio, corazzate, in esplosione (di Leo)
    magnete: ['shop/magnete-0.webp?v=2', 'shop/magnete-1.webp?v=2', 'shop/magnete-2.webp?v=2', 'shop/magnete-3.webp?v=2'],   // Scimmia: scimmietta triste, gorilla, gorilla furioso, gorilla armato (di Leo)
    vita: ['shop/vita-0.webp?v=2', 'shop/vita-1.webp?v=2', 'shop/vita-2.webp?v=2', 'shop/vita-3.webp?v=2'],   // Pensiero: cervello grigio, rosa, laser, illuminato (di Leo)
    pringles: ['shop/pringles-0.webp', 'shop/pringles-1.webp', 'shop/pringles-2.webp', 'shop/pringles-3.webp']   // Chimica: a secco, si lecca i baffi, unto, re del Carrefour (di Leo)
  };
  function immagineArticolo(u, lv) {
    var l = IMMAGINI_SHOP[u.id];
    if (!l) return null;
    return l[Math.min(lv, l.length - 1)];
  }
  function haEffetto(u, lv) { return u.sempre || (!!u.val[lv] && !(u.niente && !lv)); }
  function testoOra(u, lv) { return haEffetto(u, lv) ? u.u(u.val[lv]) : 'niente'; }
  function boxOra(u, lv) {
    var o = document.createElement('div'); o.className = 'ora' + (haEffetto(u, lv) ? '' : ' niente');
    o.append(testo('small', 'ora'), testo('span', testoOra(u, lv)));
    return o;
  }
  var scelto = null;                                   // id dell'articolo aperto nella scheda
  // all'Officina, a ogni acquisto Vito risponde col suo saluto o con le battute da acquisto (all'ultimo livello quella da "costosa")
  function compraDaVito(ultimo) {
    if (ultimo) reazioneCrivo('costosa', 'colpito');
    else reazioneCrivo(Math.random() < 1 / 3 ? 'apre' : 'riuscita', 'contento');
  }
  function apriMarket(quale) {
    if (!giocatore) { notaMenu.textContent = 'Scrivi prima il tuo nome: il portafoglio è del giocatore.'; nomeMenu.focus(); return; }
    negozio = NEGOZI[quale] || NEGOZI.crivo;
    market.classList.toggle('vito', negozio === NEGOZI.vito);
    document.getElementById('titoloMarket').textContent = negozio.titolo;
    scelto = null; menu.hidden = true; market.hidden = false; disegnaMarket();
    voceMarf(negozio.voce);                         // Marf saluta entrando (Vito parla solo quando compri)
  }
  function chiudiMarket() { market.hidden = true; menu.hidden = false; aggiornaChi(); }
  // Officina di Vito: lo schermo col carrello. Per ogni articolo il punto da inquadrare (frazioni dell'immagine) e lo zoom
  var PEZZI_CARRELLO = {
    car_durata:   { x: 0.235, y: 0.885, z: 3,   nome: 'Ruote' },
    car_fiuto:    { x: 0.935, y: 0.29,  z: 3.2, nome: 'Muso' },
    car_telaio:   { x: 0.5,   y: 0.79,  z: 2.4, nome: 'Telaio' },
    car_molle:    { x: 0.87,  y: 0.84,  z: 3,   nome: 'Sospensioni' },
    car_cestello: { x: 0.56,  y: 0.4,   z: 1.65, nome: 'Cestello' },
    car_partenza: { x: 0.11,  y: 0.1,   z: 3,   nome: 'Manico' }
  };
  var schermo = null;
  function schermoCarrello() {
    if (schermo) return schermo;
    schermo = document.createElement('div'); schermo.className = 'vitoscopio';
    schermo.innerHTML = '<div class="griglia"></div><div class="vista"><div class="inquadra">' +
      '<img alt="" src="ogg/carrello.webp?v=1"><img alt="" src="ogg/carrello-davanti.webp?v=1"></div></div>' +
      '<div class="mirino"></div><div class="etichetta"><span>Vitoscopio</span><i>● rec</i></div><div class="dida"><b></b><small></small></div>';
    return schermo;
  }
  function inquadraCarrello(id, lv, max) {
    var sc = schermoCarrello(), q = PEZZI_CARRELLO[id], box = sc.querySelector('.inquadra');
    sc.classList.toggle('zoom', !!q);
    // origine in alto a sinistra: il punto (x, y) finisce al centro dello schermo
    box.style.transform = q ? 'translate(' + (50 - q.z * q.x * 100) + '%, ' + (50 - q.z * q.y * 100) + '%) scale(' + q.z + ')' : 'none';
    sc.querySelector('.dida b').textContent = q ? q.nome : 'Carrello';
    sc.querySelector('.dida small').textContent = q ? 'liv ' + lv + '/' + max : '';
  }
  function disegnaScheda(d) {
    var u = negozio.lista.filter(function (x) { return x.id === scelto; })[0];
    market.classList.toggle('aperta', !!u);
    if (!u) { if (schermo) inquadraCarrello(null); return; }   // chiusa: la prossima volta si riparte dal carrello intero
    var lv = +d.upg[u.id] || 0, max = u.prezzi.length;
    var foto = document.getElementById('schedaFoto');
    if (negozio === NEGOZI.vito) {                       // Vito: schermo col carrello che zooma sul pezzo
      var sc = schermoCarrello();
      if (sc.parentNode !== foto) {                      // appena aperto: si parte dal carrello intero e poi si stringe
        foto.textContent = ''; foto.append(sc); inquadraCarrello(null);
        void sc.offsetWidth;
        setTimeout(function () { if (scelto) inquadraCarrello(scelto, +datiDi(giocatore).upg[scelto] || 0, (negozio.lista.filter(function (x) { return x.id === scelto; })[0] || u).prezzi.length); }, 220);
      } else inquadraCarrello(u.id, lv, max);
    } else foto.textContent = '';
    var src = negozio === NEGOZI.vito ? null : immagineArticolo(u, lv);
    if (negozio === NEGOZI.vito) { /* lo schermo è già lì */ }
    else if (src && src.citazione) {                          // al posto della foto una citazione
      var cit = document.createElement('blockquote'); cit.className = 'citazione';
      var fo = document.createElement('footer'); fo.textContent = '— ' + src.autore;
      cit.append(testo('p', src.citazione), fo); foto.append(cit);
    }
    else if (src) { var im = new Image(); im.src = src; im.alt = u.nome; if (!lv && IMMAGINI_SHOP[u.id].length <= u.prezzi.length) im.className = 'futuro'; foto.append(im); }   // grigia solo se il livello 0 non ha un'immagine sua
    else foto.append(testo('span', 'immagine in arrivo')), foto.lastChild.className = 'manca';
    document.getElementById('schedaNome').textContent = u.nome;
    document.getElementById('schedaDesc').textContent = u.desc;
    document.getElementById('schedaProssimo').textContent = lv >= max ? 'Al massimo' :
      'Prossimo livello: ' + u.u(u.val[lv + 1]) + (u.piu ? ' (' + u.piu(u.val[lv + 1]) + ')' : '') + ' · ' + u.prezzi[lv] + ' canne';
    var ora = document.getElementById('schedaOra');
    ora.className = 'ora' + (haEffetto(u, lv) ? '' : ' niente'); ora.querySelector('span').textContent = testoOra(u, lv) + (u.piu && u.val[lv] ? ' · ' + u.piu(u.val[lv]) : '');
  }
  function disegnaMarket() {
    var d = datiDi(giocatore);
    document.getElementById('portafoglio').textContent = d.canne.toLocaleString('it-IT');
    var box = document.getElementById('scaffale'); box.textContent = '';
    negozio.lista.forEach(function (u) {
      var lv = +d.upg[u.id] || 0, max = u.prezzi.length, prezzo = u.prezzi[lv];
      var r = document.createElement('div'); r.className = 'articolo' + (scelto === u.id ? ' scelto' : '');
      // il nome apre (o chiude) la scheda descrittiva
      var nome = document.createElement('button'); nome.type = 'button'; nome.className = 'nome-art'; nome.setAttribute('aria-expanded', scelto === u.id ? 'true' : 'false');
      var pal = document.createElement('i'); pal.className = 'livelli';
      for (var i = 0; i < max; i++) { var p = document.createElement('em'); if (i < lv) p.className = 'si'; pal.append(p); }
      nome.append(testo('b', u.nome), pal);
      nome.addEventListener('click', function () { scelto = scelto === u.id ? null : u.id; fx('click', 0.4, 1.3); if (scelto) reazioneCrivo('guarda'); disegnaMarket(); });
      var b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (lv >= max ? ' secondario' : '');
      if (lv >= max) { b.textContent = 'Al massimo'; b.disabled = true; }
      else {
        // chi non ha abbastanza canne può comunque cliccare: il mercante gli risponde male
        var povero = d.canne < prezzo;
        b.textContent = prezzo + ' canne'; b.title = 'Prossimo livello: ' + u.u(u.val[lv + 1]) + (u.piu ? ' (' + u.piu(u.val[lv + 1]) + ')' : '');
        if (povero) { b.classList.add('povero'); b.setAttribute('aria-disabled', 'true'); b.title = 'Ti mancano ' + (prezzo - d.canne) + ' canne'; }
        b.addEventListener('click', function () {
          if (datiDi(giocatore).canne < prezzo) {
            reazioneCrivo('fallita', 'stizzito'); eventoTrofei('povero');
            b.classList.remove('no'); void b.offsetWidth; b.classList.add('no');
            return;
          }
          salvaDati(giocatore, function (a) { if (a.canne >= prezzo && (+a.upg[u.id] || 0) === lv) { a.canne -= prezzo; a.upg[u.id] = lv + 1; } });
          fx('monete', 0.6);
          evento('compra', 1);
          if (negozio === NEGOZI.vito) compraDaVito(lv + 1 >= max);
          else if (lv + 1 >= max) reazioneCrivo('costosa', 'colpito'); else reazioneCrivo('riuscita', 'contento');
          disegnaMarket();
        });
      }
      r.append(nome, boxOra(u, lv), b); box.append(r);
    });
    disegnaScheda(d);
  }
  document.getElementById('apriMarket').addEventListener('click', function () { apriMarket('crivo'); });
  document.getElementById('apriOfficina').addEventListener('click', function () { apriMarket('vito'); });
  document.getElementById('chiudiMarket').addEventListener('click', chiudiMarket);

  /* ── Consigli che scorrono nella lobby (cliccando si apre la lista). Quelli sul boss compaiono solo quando ti prende lei ── */
  var CONSIGLI = [
    'Salta con spazio, ↑ o un tocco. Fallo due volte per il doppio salto.',
    'Scivola con ↓ o con uno swipe in giù: pesci spada e frecce si passano solo da sotto.',
    'Il punteggio sono i metri. Le canne che ti restano in tasca a fine corsa finiscono in saccoccia: spendile al Crivo Shop.',
    'Le Pringles ti mettono lo scudo: para un colpo, poi scoppia.',
    'Scivola sulle caviglie del carabiniere: guadagni una vita.',
    'Al terzo colpo ti prendono. Con i carabinieri arrivi fino a 5 vite, col Pensiero der Crivo Shop anche di più.',
    'Occhio all\'Aygo der tromba: ti viene incontro più veloce degli altri e toglie due vite.',
    'Se senti l\'allarme e vedi i punti esclamativi, arrivano le frecce: scivola, ti tolgono due vite!',
    'Tieni premuto → (o swipe in su tenendo il dito) per caricare una canna, lascia per tirarla: abbatte i calciatori.',
    'Mai tirare una canna a un carabiniere: oltraggio a pubblico ufficiale, perdi una vita.',
    'Ogni 2 km c\'è un palazzo: entra nel corridoio, se è in alto serve un doppio salto perfetto.',
    'Hai battuto MaDeLucata? Accendi lo switch accanto a Corri: con la Corsetta il boss non arriva e corri quanto vuoi.',
    'Con la Punto bianca del Crivo Shop parti già avanti. Se salti durante il viaggio, Crivo inchioda.',
    'Tocca ⛶ per lo schermo intero. Sul telefono il gioco si mette in orizzontale.'
  ];
  var CONSIGLI_BOSS = [
    'Le canne cariche le fanno più male: tieni premuto → (o swipe in su) e lascia quando la canna luccica.',
    'Le canne volano dritte: salta o sali sulle pedane per arrivare all\'altezza della sua testa.',
    'Attacco romano: quando lancia i supplì colpiscine uno con una canna. Contrattacco siculo: le torna indietro un arancino e la stordisce.',
    'Dopo lo schianto resta stordita per qualche secondo: stordita prende danno doppio.',
    'I Super Santos si saltano, oppure ci vai in scivolata e glieli rimandi.',
    'Attento all\'ultima fase.'
  ];
  function riempiLista(el, lista) { el.textContent = ''; lista.forEach(function (c) { el.append(testo('li', c)); }); }
  (function () {
    var el = document.getElementById('nastro');
    var ordine = CONSIGLI.slice().sort(function () { return Math.random() - 0.5; });
    ordine.forEach(function (c, i) { if (i) { var sep = document.createElement('i'); sep.textContent = '◆'; el.append(sep); } el.append(c); });
    el.style.setProperty('--durata', Math.round(ordine.join('').length / 9) + 's');   // ~9 caratteri al secondo
    var pan = document.getElementById('consigliPan'), apri = document.getElementById('apriConsigli');
    riempiLista(document.getElementById('listaConsigli'), CONSIGLI);
    function mostra() { menu.hidden = true; pan.hidden = false; fx('click', 0.4, 1.3); }
    apri.addEventListener('click', mostra);
    apri.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); mostra(); } });
    document.getElementById('chiudiConsigli').addEventListener('click', function () { pan.hidden = true; menu.hidden = false; });
  })();
  (function () {
    var pan = document.getElementById('missioniPan'), apri = document.getElementById('apriMissioni');
    function mostra() { disegnaMissioni(); menu.hidden = true; pan.hidden = false; fx('click', 0.4, 1.3); }
    apri.addEventListener('click', mostra);
    apri.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); mostra(); } });
    document.getElementById('chiudiMissioni').addEventListener('click', function () { pan.hidden = true; menu.hidden = false; disegnaMissioni(); });
  })();
  // dopo una morte durante il boss: 4 consigli a caso su come batterla
  function consigliDopoBoss(boss) {
    var box = document.getElementById('consigliBoss');
    box.hidden = !boss;
    if (boss) riempiLista(document.getElementById('listaBoss'), CONSIGLI_BOSS.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 4));
  }

  /* ── Schermo intero: su telefono prova anche a bloccare l'orizzontale; se non si può (iPhone), gira il gioco via CSS ── */
  var btnFs = document.getElementById('schermoIntero');
  function fsAttivo() { return document.fullscreenElement || document.webkitFullscreenElement; }
  function entraFs() {
    document.body.classList.add('fs');
    var el = document.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (req) {
      try {
        var pr = req.call(el, { navigationUI: 'hide' });
        if (pr && pr.then) pr.then(function () {
          if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () {});
          setTimeout(adatta, 250);
        }, function () {});
      } catch (e) {}
    }
    adatta(); setTimeout(adatta, 400);
  }
  function esciFs() {
    document.body.classList.remove('fs');
    if (screen.orientation && screen.orientation.unlock) try { screen.orientation.unlock(); } catch (e) {}
    if (fsAttivo()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    adatta(); setTimeout(adatta, 400);
  }
  btnFs.addEventListener('click', function () {
    if (document.body.classList.contains('fs')) esciFs(); else entraFs();
    btnFs.blur();
  });
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (ev) {
    document.addEventListener(ev, function () {
      if (!fsAttivo() && document.body.classList.contains('fs') && (document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen)) {
        document.body.classList.remove('fs');   // uscito con Esc o col tasto indietro
      }
      adatta(); setTimeout(adatta, 300);
    });
  });

  // aprendo la pagina con #prova le ragazze non ti prendono mai (utile per provare le animazioni)
  var PROVA = location.hash === '#prova';
  if (PROVA) window.corriMarfProva = { salta: function () { salta(); }, giu: function (v) { giu(v); }, stato: function () { return g; }, vai: function (m) { scorrimento = m * 40; g.metri = m; },
    metti: function (tipo, x, quante) { var o = nuovoOstacolo(tipo, x); if (quante) { o.quante = quante; o.h = TIPI[tipo].h * quante; } g.ostacoli.push(o); return o; },
    jet: function () { g.prossimoJet = 0; }, palazzo: function (v) { g.ostacoli.length = 0; g.prossimoPalazzo = g.metri; g.variante = v; }, pal: function () { return palazzo; },
    boss: function () { g.ostacoli.length = 0; g.prossimoBoss = g.metri + 1; g.munizioni = arguments.length ? arguments[0] : 12; },
    lancia: function (k) { iniziaTiro(); if (g.tiro != null) g.tiro = (k == null ? 1 : k) * TIRO_MAX; lancia(); },
    missioni: function () { return mieMissioni(); }, evento: function (e, q, v) { evento(e, q, v); },
    carrello: function () { nuovoCarrelloPickup(); }, seconda: function () { g.seconda = 1; secondaPossibilita(); },
    ritmo: function (f, t) { g.ritmo = { fase: f, t: t || 30 }; },
    formazione: function (f) { g.ostacoli.length = 0; generaFormazione(f); },
    canne: function (n) { var f = FORMAZIONI_CANNE.filter(function (z) { return z.n === n; })[0]; f.punti(80).forEach(function (q) { g.birreA.push({ x: W + 30 + q[0], y: TERRA - q[1] }); }); },
    carica: function () { iniziaTiro(); }, rilascia: function () { lancia(); }, prendi: function () { preso(); }, detriti: function (x) { detriti(x); } };

  /* ── Stato ── */
  var FRASI = ['MARF!', 'Aspettaaa!', 'Dove scappi?', 'Ti amo Marf!', 'Un bacino!', 'Marfiiino!', 'Torna qui!'];
  var FRASI_VICINE = ['MARFIIII!!', 'CI SIAMO QUASI!', 'È MIOOO!', 'TI PRENDOOO!', 'SPOSAMI!!', 'UN BACIOOO!', 'NON SCAPPIII!'];
  var stato = 'menu'; // menu | gioco | preso
  var g;

  function nuovaPartita() {
    scorrimento = 0; palazzo = null; contiTrofei = {};
    g = {
      t: 0, tv: 0, vel: 380, metri: 0, birre: 0, passi: 0,
      marf: { y: TERRA, vy: 0, salti: 0, giu: false, botta: 0, aTerra: true },
      distacco: 230,       // px tra la prima inseguitrice e Marf (solo scena: ti prendono al terzo colpo)
      ostacoli: [], birreA: [], prossimo: 1.2, prossimaBirra: 3,
      fumetto: null, prossimoFumetto: 1.5, scatto: 0, scuoti: 0,
      anim: nuovaAnim(), ragazze: [0, 1, 2].map(function (i) { return { fase: i * 0.37, posa: null }; }),
      fx: [], detriti: [], colpi: 0, scudo: 0,
      jets: [], fumo: [], jetAvviso: 0, prossimoJet: 700 + Math.random() * 500, prossimoPalazzo: PALAZZO_OGNI,
      vetri: [], fumoGomme: [], sgommate: [], volo: null, auto: null,
      munizioni: 0, bonus: 0, boss: null, prossimoBoss: BOSS_PRIMO, bless: 0, blessPausa: 0, pedane: [], super: 0, tiro: null, livelloBoss: 1, sfere: [], lanci: [], speciali: [], laser: null
    };
  }
  nuovaPartita();
  mostraClassifica(document.getElementById('classificaMenu'));
  setTimeout(preparaSfondo, 300);          // dopo: QUARTIERI e GIUNTURE sono definiti più sotto

  function inizia() {
    if (stato === 'gioco') return;
    if (!giocatore) { menu.hidden = false; fine.hidden = true; stato = 'menu'; nomeMenu.focus(); return; }
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    nuovaPartita(); stato = 'gioco';
    if (corsettaAttiva()) { g.corsetta = true; g.prossimoBoss = Infinity; }   // Corsetta: il boss non arriva mai
    g.maxVite = Math.floor(valore('vita'));                     // Pensiero del Crivo Shop: quante vite puoi accumulare
    g.seconda = valore('vita') % 1 ? 1 : 0;                     // ultimo livello di Pensiero: una seconda possibilità a corsa
    g.segnaposti = segnaposti();
    g.valCanna = valore('gian');                                // Benedizione der Gian: una canna vale 1, 2 (bifase) o 3 (trifase)
    g.prossimoCarrello = CARRELLO_PRIMO[livello('car_fiuto')] + Math.random() * 700 * valore('car_fiuto');   // Fiuto der carrello
    g.sfasciati = 0;
    if (valore('car_partenza')) { if (valore('punto')) g.carrelloDopoPunto = true; else { saliCarrello(true); g.prossimoCarrello = (1500 + Math.random() * 1200) * valore('car_fiuto'); } }   // Carrello in partenza
    if (valore('punto')) g.passaggio = { fino: valore('punto'), t: 0, fase: 'corsa', ruota: 0, v: 0 };   // Punto bianca: Crivo ti porta avanti
    menu.hidden = true; fine.hidden = true;
    iniziaMissioni();
    traccia = ''; suona('gioco');
    voceMarf('partenza');
  }

  function preso() {
    stato = 'preso';
    if (!g.rag) avviaRagdoll();                     // dopo una seconda possibilità rifiutata è già a terra
    if (!g.urlato) voceMorte();                     // (e ha già urlato)
    var fr = MARF_X - 30 - Math.max(g.distacco, 0);   // le ragazze si tuffano addosso a Marf da dove sono
    g.tuffo = { t: 0, x0: RAGAZZE.map(function (r, i) { return fr - i * 46; }) };
    setTimeout(function () { if (stato === 'preso') fx('swish', 0.4, 0.8); }, 120);
    setTimeout(function () { if (stato === 'preso') fx('tonfo', 0.45, 1.1); }, 650);
    var punti = punteggio(), nuovo = punti > record;
    var incassate = PROVA ? 0 : g.munizioni;        // le canne rimaste in tasca vanno nel portafoglio per il Crivo Shop
    if (incassate) aggiungiCanne(giocatore, incassate);
    if (nuovo) { record = punti; scegli(giocatore, punti); }
    document.getElementById('risultato').textContent =
      punti.toLocaleString('it-IT') + ' m' + (incassate ? ' · +' + incassate + ' canne in saccoccia' : '') + (nuovo ? ' · nuovo record!' : '');
    nota.textContent = API && API.attiva ? '' : 'Corre ' + giocatore + ' · classifica online non attiva, salvo su questo telefono.';
    btnSalva.hidden = true; daSalvare = PROVA ? 0 : punti;
    mostraClassifica(document.getElementById('classificaFine'));
    consigliDopoBoss(!!g.boss);
    evento('preso', 0, punti);
    missioniFine(chiudiMissioni());
    setTimeout(function () {
      if (stato !== 'preso') return;
      fine.hidden = false;
      salva();
    }, 2600);   // prima si gode il ragdoll e il mucchio di ragazze
    setTimeout(function () { if (stato === 'preso') suona('morte'); }, 900);
    TRACCE[traccia].pause();
    fx('mazzata', 0.6); setTimeout(function () { fx('tonfo', 0.5, 0.8); }, 260);
  }

  // l'ultimo urlo: le 8-10 solo quando lo prendono le pischelle, non contro un palazzo o durante il boss
  function voceMorte() { g.urlato = true; voceMarf('morte', 1, g.boss || g.causa === 'facciata' ? 7 : 10); }

  /* ── Seconda possibilità (ultimo livello di Pensiero): quando ti prendono il gioco si ferma,
     paghi canne (prima quelle in tasca, poi il portafoglio) e riparti con tutte le vite. Una volta a corsa. ── */
  var SECONDA_T = 5;
  function prezzoSeconda() { return 75 + Math.round(g.metri / 40); }
  function canneDisponibili() { return g.munizioni + (giocatore ? datiDi(giocatore).canne : 0); }
  var secondaTimer = null;
  function secondaPossibilita() {
    g.seconda = 0; stato = 'scelta';
    avviaRagdoll(); voceMorte();                    // intanto che scegli Marf cade a peso morto
    fx('mazzata', 0.6); setTimeout(function () { if (stato === 'scelta') fx('tonfo', 0.5, 0.8); }, 260);
    var pan = document.getElementById('seconda'), prezzo = prezzoSeconda(), ok = canneDisponibili() >= prezzo;
    var si = document.getElementById('secondaSi');
    si.textContent = 'Riparti · ' + prezzo + ' canne'; si.disabled = !ok;
    document.getElementById('secondaNota').textContent = ok ? 'Hai ' + canneDisponibili() + ' canne fra tasca e saccoccia' : 'Ti mancano ' + (prezzo - canneDisponibili()) + ' canne';
    pan.hidden = false; pan.classList.remove('conta'); void pan.offsetWidth; pan.classList.add('conta');
    fx('allarme', 0.4);
    clearTimeout(secondaTimer); secondaTimer = setTimeout(function () { rinuncia(); }, SECONDA_T * 1000);
  }
  function rinuncia() {
    clearTimeout(secondaTimer);
    if (stato !== 'scelta') return;
    document.getElementById('seconda').hidden = true;
    stato = 'gioco'; preso();
  }
  function riparti() {
    if (stato !== 'scelta') return;
    var prezzo = prezzoSeconda();
    if (canneDisponibili() < prezzo) return;
    clearTimeout(secondaTimer);
    var daTasca = Math.min(g.munizioni, prezzo);
    g.munizioni -= daTasca;
    if (prezzo > daTasca && !PROVA) salvaDati(giocatore, function (a) { a.canne = Math.max(0, a.canne - (prezzo - daTasca)); });
    document.getElementById('seconda').hidden = true; eventoTrofei('seconda');
    // si riparte puliti: vite piene, niente ostacoli addosso, ragazze lontane, un attimo di invincibilità
    g.colpi = 0; g.distacco = 230; g.bless = 2; g.marf.botta = 0; g.causa = null; g.urlato = false;
    g.ostacoli = g.ostacoli.filter(function (o) { return o.x > MARF_X + 420 || o.volo !== undefined; });
    g.jets.length = 0; g.jetAvviso = 0; g.prossimo = Math.max(g.prossimo, 1.2);
    avvisoMissione('Seconda possibilità', '-' + prezzo + ' canne', 'Pensiero');
    fx('potere', 0.55); voceMarf('jesus');
    if (!g.rag) { stato = 'gioco'; stelline(MARF_X, g.marf.y - 40); return; }
    // Marf si solleva da terra avvolto da una luce radiosa, si raddrizza e riparte a correre
    var rg = g.rag, giro = Math.PI * 2;
    stato = 'risorge';
    g.risorge = { t: 0, x0: rg.x, y0: rg.y, rot0: rg.rot, rot1: Math.round(rg.rot / giro) * giro, po0: rg.po };
    rg.po = {}; CHIAVI.forEach(function (k) { rg.po[k] = g.risorge.po0[k]; });
  }
  var RISORGE_T = 1.5, RISORGE_SU = 120;
  function aggiornaRisorge(dt) {
    var q = g.risorge, rg = g.rag, m = g.marf, a = g.anim;
    q.t += dt;
    var u = Math.min(1, q.t / RISORGE_T), e = u * u * (3 - 2 * u), su = Math.min(1, u / 0.7), es = su * su * (3 - 2 * su);
    var suolo = palazzo && palazzo.dentro ? palazzo.pav : TERRA;
    rg.vx = rg.vy = rg.vrot = 0;
    var alza = palazzo && palazzo.dentro ? 4 : RISORGE_SU;   // nel corridoio il soffitto è basso
    rg.x = q.x0 * (1 - es); rg.y = q.y0 + (suolo - alza + a.anca - q.y0) * es + Math.sin(g.t * 5) * 3 * es;
    rg.rot = q.rot0 + (q.rot1 - q.rot0) * es;
    CHIAVI.forEach(function (k) {                 // gli arti tornano alla posa di corsa
      var d = Math.atan2(Math.sin(a.posa[k] - q.po0[k]), Math.cos(a.posa[k] - q.po0[k]));
      rg.po[k] = q.po0[k] + d * e;
    });
    if (Math.random() < dt * 5) stelline(MARF_X + rg.x + (Math.random() - .5) * 60, rg.y + (Math.random() - .5) * 80);
    if (u >= 1) {                                  // pronto: cade in piedi e riparte, con un attimo di invincibilità
      m.y = rg.y - a.anca; m.vy = 0; m.aTerra = false; m.salti = 1; m.giu = false; m.picchiata = false;
      g.rag = null; g.risorge = null; g.bless = Math.max(g.bless, 2); stato = 'gioco';
      fx('spada-accesa', 0.45, 1.2);
    }
  }
  // la luce radiosa: alone caldo e raggi che girano dietro a Marf
  function luceRadiosa(x, y, k) {
    ctx.save(); ctx.translate(x, y); ctx.globalCompositeOperation = 'lighter';
    var R0 = 150 * k, gr = ctx.createRadialGradient(0, 0, 4, 0, 0, R0);
    gr.addColorStop(0, 'rgba(255,250,220,' + (0.95 * k) + ')'); gr.addColorStop(0.35, 'rgba(255,224,130,' + (0.5 * k) + ')'); gr.addColorStop(1, 'rgba(255,200,80,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, R0, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(g.t * 0.9);
    for (var i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      var lung = (170 + 60 * Math.sin(g.t * 3 + i * 1.7)) * k, lg = ctx.createLinearGradient(0, 0, lung, 0);
      lg.addColorStop(0, 'rgba(255,244,200,' + (0.55 * k) + ')'); lg.addColorStop(1, 'rgba(255,230,150,0)');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(10, -3); ctx.lineTo(lung, -12 * k); ctx.lineTo(lung, 12 * k); ctx.lineTo(10, 3); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  document.getElementById('secondaSi').addEventListener('click', riparti);
  document.getElementById('secondaNo').addEventListener('click', rinuncia);

  /* ── Segnaposti sulla strada: il tuo record e quelli degli altri giocatori (classifica online e giocatori di questo telefono).
     Quando ne superi uno compare l'avviso. ── */
  function segnaposti() {
    var io = chiaveNome(giocatore), punti = {}, loc = giocatori();
    Object.keys(online).forEach(function (k) { if (k !== io && online[k].punti > 0) punti[k] = { m: online[k].punti, nome: online[k].nome }; });
    Object.keys(loc).forEach(function (k) {
      var r = +loc[k].record || 0;
      if (k !== io && r > 0 && (!punti[k] || punti[k].m < r)) punti[k] = { m: r, nome: loc[k].nome || k };
    });
    var lista = Object.keys(punti).map(function (k) { return { m: punti[k].m, nomi: [punti[k].nome], io: false }; });
    if (record > 0) lista.push({ m: record, nomi: ['Il tuo record'], io: true });
    lista.sort(function (a, b) { return a.m - b.m; });
    var uniti = [];                                   // segnaposti a meno di 25 m l'uno dall'altro diventano uno solo
    lista.forEach(function (s) {
      var u = uniti[uniti.length - 1];
      if (u && s.m - u.m < 25) { u.nomi = s.io ? s.nomi.concat(u.nomi) : u.nomi.concat(s.nomi); u.io = u.io || s.io; u.m = Math.max(u.m, s.m); }
      else uniti.push({ m: s.m, nomi: s.nomi.slice(), io: s.io });
    });
    return uniti;
  }
  function aggiornaSegnaposti() {
    (g.segnaposti || []).forEach(function (s) {
      if (s.passato || g.metri < s.m) return;
      s.passato = true;
      if (s.io) { avvisoMissione('Nuovo record!', 'Oltre ' + s.m.toLocaleString('it-IT') + ' m', 'Record'); fx('campanella', 0.5, 1.1); }
      else { avvisoMissione('Hai superato ' + s.nomi.join(', '), s.m.toLocaleString('it-IT') + ' m', 'Sorpasso'); fx('ding', 0.45, 1.2); }
    });
  }
  function disegnaSegnaposti() {
    if (!g.segnaposti || !g.segnaposti.length) return;
    ctx.save();
    ctx.font = 'italic 700 18px "Chakra Petch", sans-serif'; ctx.textBaseline = 'middle';
    g.segnaposti.forEach(function (s) {
      var x = MARF_X + 18 + (s.m - g.metri) * 40;
      if (x < -160 || x > VIS_W + 40) return;
      var testoS = (s.nomi.length > 2 ? s.nomi.slice(0, 2).join(', ') + ' +' + (s.nomi.length - 2) : s.nomi.join(', ')).toUpperCase();
      var sotto = s.m.toLocaleString('it-IT') + ' m', col = s.io ? '#e4b33c' : '#ff5c8a', alto = 150;
      ctx.globalAlpha = s.passato ? 0.45 : 1;
      // linea sull'asfalto
      ctx.fillStyle = col; ctx.globalAlpha *= 0.55; ctx.fillRect(x - 2, TERRA - 2, 4, 26); ctx.globalAlpha = s.passato ? 0.45 : 1;
      // palo
      ctx.fillStyle = '#121216'; ctx.fillRect(x - 2.5, TERRA - alto, 5, alto);
      ctx.fillStyle = col; ctx.fillRect(x - 1.5, TERRA - alto, 3, alto);
      // bandierina obliqua col nome
      var wNome = ctx.measureText(testoS).width;
      ctx.font = '500 16px "DM Mono", monospace'; var wM = ctx.measureText(sotto).width; ctx.font = 'italic 700 18px "Chakra Petch", sans-serif';
      var w = Math.max(wNome, wM, 60) + 24, y = TERRA - alto;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w - 10, y + 44); ctx.lineTo(x, y + 44); ctx.closePath();
      ctx.fillStyle = 'rgba(9,9,11,.85)'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = col; ctx.fillText(testoS, x + 8, y + 13);
      ctx.font = '500 16px "DM Mono", monospace'; ctx.fillStyle = '#f4efe2'; ctx.fillText(sotto, x + 8, y + 32);
      ctx.font = 'italic 700 18px "Chakra Petch", sans-serif';
    });
    ctx.restore();
  }

  /* ── Carrello della spesa (veicolo a tempo, disegnato a mano finché non arriva l'asset di Leo).
     Raro, si prende come una canna. Dentro il carrello: un salto solo, ↓ ti abbassi nel cestello (passi sotto i pesci),
     gli ostacoli a terra li sfasci. Pesci, Aygo, carabinieri, jet e muri ti rompono il carrello ma non ti tolgono vite. ── */
  var CARRELLO_T = 15, CARRELLO_DA = 800;
  function nuovoCarrelloPickup() {
    g.birreA.push({ x: VIS_W + 40, y: TERRA - 46, carrello: true, pringles: false });
    g.prossimoCarrello = g.metri + (1500 + Math.random() * 1200) * valore('car_fiuto');
  }
  function saliCarrello(zitto) {
    var dura = valore('car_durata');
    g.carrello = { t: dura, max: dura, giro: 0 };
    var m = g.marf; m.vy = Math.min(m.vy, -380); m.salti = 1;
    fx('tonfo', 0.5, 1.2); fx('fruscio', 0.4, 1.3);
    if (!zitto) avvisoMissione('Carrello della spesa!', 'Sfascia tutto per ' + dura + ' s', 'Veicolo');
  }
  // una botta da quello che il carrello non sfascia: non si rompe, perde secondi (5, meno col Telaio saldato di Vito)
  function bottaCarrello() {
    var c = g.carrello; if (!c) return;
    var via = valore('car_telaio');
    c.trema = 0.35; g.scuoti = Math.max(g.scuoti || 0, 0.2); stelline(MARF_X + 30, g.marf.y - 50);
    fx('mazzata', 0.5, 1.35); fx('parata', 0.45, 0.9);
    if (!via) return;
    c.t -= via; c.meno = { q: via, t: 0.9 };
    if (c.t <= 0) scendiCarrello(true);
  }
  function scendiCarrello(rotto) {
    var c = g.carrello; if (!c) return;
    g.carrello = null;
    g.carrelloVia = { x: MARF_X, y: TERRA, vx: rotto ? -120 : 60, vy: rotto ? -320 : -120, r: 0, vr: rotto ? -6 : -1.5, t: 0 };
    var m = g.marf; m.vy = -560; m.salti = 1; m.giu = false; m.botta = 0; g.bless = Math.max(g.bless, 0.8);
    fx(rotto ? 'mazzata' : 'tonfo', 0.55, rotto ? 0.9 : 1.1);
    if (rotto) { g.scuoti = 0.25; stelline(MARF_X, TERRA - 40); }
  }
  function aggiornaCarrello(dt, dx) {
    var c = g.carrello;
    if (c) {
      c.t -= dt; c.giro += dx; if (c.trema > 0) c.trema -= dt; if (c.meno) c.meno.t -= dt;
      if (g.cannaCestello > 0) g.cannaCestello -= dt;
      if (c.t <= 0 || zonaPalazzo() || zonaBoss()) scendiCarrello(false);
    }
    var v = g.carrelloVia;
    if (v) {
      v.t += dt; v.vy += 1500 * dt; v.x += (v.vx * dt) - dx; v.y = Math.min(TERRA, v.y + v.vy * dt); v.r += v.vr * dt;
      if (v.y >= TERRA) { v.vy = 0; v.vr *= 0.9; }
      if (v.x < -120 || v.t > 4) g.carrelloVia = null;
    }
  }
  // un ostacolo preso col carrello: a terra si sfascia, gli altri rompono il carrello
  function urtoCarrello(o) {
    o.preso = true;
    var sotto = o.tipo === 'carabiniere' && valore('car_cestello') < 0;   // Cestello pieno al massimo: il carabiniere lo metti sotto
    // pesci spada e Aygo ti disarcionano sempre; calciatori, transenne, Durex, carabinieri e ragazze li sfasci ma ti tolgono secondi (Telaio saldato)
    if (o.t.aria || o.tipo === 'aygo' || o.tipo === 'palazzo') { scendiCarrello(true); return; }
    if (sotto) {
      if (3 - g.colpi < (g.maxVite || 5)) { g.colpi--; g.piuUno = 1.1; }   // una vita, se c'è posto
      setTimeout(function () { fx('uomo', 0.5); }, 70);
    }
    if (o.parti) crollaCastello(o); else { o.volo = 0; o.vx0 = o.x + o.w / 2; }
    stelline(o.x + o.w / 2, TERRA - 40); g.scuoti = Math.max(g.scuoti, 0.12);
    fx('mazzata', 0.5, 1.1 + Math.random() * 0.2);
    evento('sfascia', 1);
    var ogni = Math.abs(valore('car_cestello'));   // Cestello pieno: quello che sfasci ti lascia una canna
    if (ogni && ++g.sfasciati % ogni === 0) { g.munizioni += 1; g.cannaCestello = 0.9; fx('ding', 0.35, 1.5); }
    if (!sotto && valore('car_telaio')) bottaCarrello();   // la botta toglie secondi (al massimo del Telaio niente)
  }
  // il carrello disegnato a mano: cestello di filo con la griglia, maniglia rossa, quattro ruote (se ne vedono due)
  // carrello di Leo in due strati: dietro (telaio, ruote e cestello) sotto Marf, davanti (la sponda con la targa) sopra
  var CARRELLO_W = 124;
  function disegnaCarrello(x, y, r, giro, piccolo, strato) {
    if (!pronta(OGG.carrello) || !pronta(OGG['carrello-davanti'])) { if (strato !== 'dietro') disegnaCarrelloMano(x, y, r, giro, piccolo); return; }
    var k = piccolo ? 0.55 : 1, w = CARRELLO_W * k, h = w * OGG.carrello.naturalHeight / OGG.carrello.naturalWidth;
    ctx.save(); ctx.translate(x, y); ctx.rotate(r || 0);
    if (strato !== 'davanti') ctx.drawImage(OGG.carrello, -w / 2, -h, w, h);
    if (strato !== 'dietro') ctx.drawImage(OGG['carrello-davanti'], -w / 2, -h, w, h);
    ctx.restore();
  }
  function disegnaCarrelloMano(x, y, r, giro, piccolo) {
    var k = piccolo ? 0.55 : 1;
    ctx.save(); ctx.translate(x, y); ctx.rotate(r || 0); ctx.scale(k, k);
    var L = -44, R = 40, top = -74, fondo = -24;
    // cestello
    ctx.beginPath(); ctx.moveTo(L, top); ctx.lineTo(R + 6, top); ctx.lineTo(R - 4, fondo); ctx.lineTo(L + 10, fondo); ctx.closePath();
    ctx.fillStyle = 'rgba(205,210,220,.18)'; ctx.fill();
    ctx.strokeStyle = '#121216'; ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = '#cfd4dc'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(207,212,220,.75)';
    for (var i = 1; i < 7; i++) { var u = i / 7; ctx.beginPath(); ctx.moveTo(L + (R + 6 - L) * u, top); ctx.lineTo(L + 10 + (R - 4 - L - 10) * u, fondo); ctx.stroke(); }
    for (var j = 1; j < 3; j++) { var w = j / 3, yy = top + (fondo - top) * w; ctx.beginPath(); ctx.moveTo(L + 10 * w, yy); ctx.lineTo(R + 6 - 10 * w, yy); ctx.stroke(); }
    // telaio e maniglia
    ctx.strokeStyle = '#121216'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(L + 10, fondo); ctx.lineTo(L + 6, -10); ctx.lineTo(R, -10); ctx.lineTo(R - 4, fondo); ctx.stroke();
    ctx.strokeStyle = '#9aa0aa'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = '#121216'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(L, top); ctx.lineTo(L - 12, top - 10); ctx.stroke();
    ctx.strokeStyle = '#d2452f'; ctx.lineWidth = 3; ctx.stroke();
    // ruote
    [L + 8, R - 4].forEach(function (rx) {
      ctx.fillStyle = '#121216'; ctx.beginPath(); ctx.arc(rx, -6, 7, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#6c6a73'; ctx.lineWidth = 2; ctx.beginPath(); var a = (giro || 0) / 7; ctx.moveTo(rx + Math.cos(a) * 5, -6 + Math.sin(a) * 5); ctx.lineTo(rx - Math.cos(a) * 5, -6 - Math.sin(a) * 5); ctx.stroke();
    });
    ctx.restore();
  }

  /* ── Comandi ── */
  function salta() {
    if (stato !== 'gioco') return;
    if (g.passaggio) { inchioda(); return; }         // in Punto: Crivo inchioda subito
    if (g.volo) return;                              // proiettato fuori dalla macchina
    var m = g.marf;
    if (m.corridoio) return;                        // nel corridoio il soffitto è basso: niente salti
    if (g.carrello) {                               // nel carrello: un salto solo, più pesante
      var molle = valore('car_molle');               // Molle di Vito: salto normale, poi anche il doppio
      if (m.aTerra) { m.vy = molle ? -720 : -680; m.salti = 1; m.giu = false; fx('salto', 0.5, molle ? 1 : 0.85); voceOgniTanto('salto'); }
      else if (molle > 1 && m.salti < 2) { m.vy = -620; m.salti = 2; fx('fruscio', 0.5, 0.9); voceOgniTanto('salto'); }
      return;
    }
    if (m.salti < 2) {
      m.vy = m.salti === 0 ? -720 : -620; m.salti++; m.giu = false; m.picchiata = false;
      if (m.salti === 1) fx('salto', 0.6); else fx('fruscio', 0.5, 0.9);
      voceOgniTanto('salto');
      if (m.salti === 1) polvere(MARF_X - 4, m.y, 5, 1);
      else { g.anim.giro = 1; evento('doppio', 1); }   // secondo salto: capriola
    }
  }
  function giu(attivo) {
    if (stato !== 'gioco' || g.passaggio || g.volo) return;
    var m = g.marf;
    if (attivo) {
      if (!m.aTerra) { m.vy = Math.max(m.vy, 900); if (!m.giu) { m.picchiata = true; fx('fruscio', 0.5, 0.7); } }   // a terra in fretta
      else if (!m.giu && !g.carrello) { fx('fruscio-scivolata', 0.6, 1 + Math.random() * 0.15); voceOgniTanto('scivolata'); }
    }
    m.giu = attivo;
  }

  function inCampo(e) { return e.target && (/^(INPUT|BUTTON)$/.test(e.target.tagName) || (e.target.getAttribute && e.target.getAttribute('role') === 'button')); }
  window.addEventListener('keydown', function (e) {
    if (inCampo(e)) return;
    var su = e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW';
    if (su) {
      e.preventDefault();
      if (e.repeat) return;
      if (stato === 'gioco') salta(); else if ((stato === 'menu' && !menu.hidden) || !fine.hidden) inizia();
    }
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') { e.preventDefault(); giu(true); }
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') { e.preventDefault(); if (!e.repeat) iniziaTiro(); }   // tieni premuto: carica
    else if (e.code === 'Enter' && stato !== 'gioco' && ((stato === 'menu' && !menu.hidden) || !fine.hidden)) inizia();
  });
  window.addEventListener('keyup', function (e) {
    if (e.code === 'ArrowDown' || e.code === 'KeyS') giu(false);
    if (e.code === 'ArrowRight' || e.code === 'KeyD') lancia();                // lasci: parte la canna
  });

  // telefono: il salto parte appena il dito tocca; se poi il dito scivola giù è una scivolata,
  // e il salto appena partito da terra si annulla (Marf torna giù e scivola subito)
  var tocco = null;
  cv.addEventListener('touchstart', function (e) {
    e.preventDefault(); var p = e.changedTouches[0], m = g.marf;
    tocco = { x: p.clientX, y: p.clientY, giu: false, t: performance.now(), daTerra: stato === 'gioco' && m.aTerra && !m.corridoio, y0: m.y };
    salta();
  }, { passive: false });
  cv.addEventListener('touchmove', function (e) {
    e.preventDefault(); if (!tocco) return; var p = e.changedTouches[0];
    var verso = document.body.classList.contains('ruota') ? tocco.x - p.clientX : p.clientY - tocco.y;   // gioco girato: "giù" va verso sinistra
    var annulla = function () {             // il salto partito al tocco non era voluto: Marf torna giù
      var m = g.marf;
      if (stato === 'gioco' && tocco.daTerra && m.salti === 1 && performance.now() - tocco.t < 300) {
        m.y = tocco.y0; m.vy = 0; m.salti = 0; m.aTerra = true;
      }
    };
    if (!tocco.giu && !tocco.su && verso > 24) { tocco.giu = true; annulla(); giu(true); }
    else if (!tocco.giu && !tocco.su && verso < -24) { tocco.su = true; annulla(); iniziaTiro(); }   // swipe in su tenendo il dito: carica la canna
  }, { passive: false });
  cv.addEventListener('touchend', function (e) {
    e.preventDefault(); if (!tocco) return;
    if (tocco.giu) giu(false);
    if (tocco.su) lancia();                 // staccando il dito parte la canna
    tocco = null;
  }, { passive: false });
  cv.addEventListener('mousedown', salta);

  document.addEventListener('visibilitychange', function () {
    ultimo = performance.now();
    if (document.hidden) TRACCE[traccia].pause(); else avviaMusica();
  });

  /* ── Generazione ostacoli ── */
  // basso = da saltare, alto = da scivolarci sotto
  // ogni tipo: immagine, misura disegnata (alta dh), hitbox (w × h) e, per quelli in aria, a che altezza stanno
  var TIPI = {
    ragazza:     { img: 'ragazza-a-terra', dh: 46, w: 96, h: 36 },
    durex:       { img: 'durex', dh: 26, w: 84, h: 26 },          // impilabili: h × quante
    transenna:   { img: 'transenna', dh: 68, w: 104, h: 62 },
    pila:        { img: 'transenna', dh: 68, w: 90, h: 146 },     // tre transenne una sopra l'altra: serve il doppio salto
    sgabello:    { img: 'ragazza-a-terra', dh: 46, w: 96, h: 132 }, // calciatore in piedi sulla schiena della ragazza accovacciata
    juve:        { img: 'juve', dh: 106, w: 28, h: 100 },
    lazio:       { img: 'lazio', dh: 106, w: 28, h: 100 },
    carabiniere: { img: 'carabiniere', dh: 110, w: 22, h: 104 },
    pesce:       { img: 'pesce-spada', dh: 56, w: 128, h: 40, aria: 88 },   // si passa sotto scivolando
    aygo:        { img: 'aygo', dh: 68, w: 112, h: 56, corre: 260 }       // ti viene incontro
  };
  // canne e pringles non stanno mai sopra un ostacolo: niente oggetti a meno di 90 px in orizzontale
  var DIST_OGG = 90;
  function postoOccupato(x) {
    if (g.jetAvviso > 0 || g.jets.length || zonaPalazzo() || (zonaBoss() && !bossDietro())) return true;
    for (var i = 0; i < g.ostacoli.length; i++) {
      var o = g.ostacoli[i];
      if (o.volo !== undefined) continue;
      if (o.t.corre && o.x > MARF_X) return true;               // l'Aygo corre più del mondo: finché è davanti, niente canne
      if (o.x - DIST_OGG < x && o.x + o.w + DIST_OGG > x) return true;
    }
    return false;
  }
  function generaOstacolo() {
    for (var b = 0; b < g.birreA.length; b++) if (!g.birreA[b].scia && g.birreA[b].x > VIS_W + 40 - DIST_OGG - 120) { g.prossimo = 0.15; return; }
    if (g.ostacoli.some(function (o) { return o.matto && o.x > MARF_X - 60; })) { g.prossimo = 0.2; return; }   // l'Aygo matto passa da solo
    var fase = faseRitmo(), lvl = Math.min(g.metri / 1500, 1);
    if (fase === 'normale' && !g.boss && g.metri > FORMAZIONI_DA && Math.random() < 0.06 + 0.06 * Math.min(1, (g.metri - FORMAZIONI_DA) / 6000) && generaFormazione()) return;
    // il tipo di questo ostacolo era già stato deciso col precedente, così la distanza fra i due è sempre fattibile
    var tipo = g.prossimoTipo || scegliTipo(fase), coppia = g.coppia;
    g.prossimoTipo = null; g.coppia = false;
    if (tipo === 'carabiniere') {                 // al massimo un carabiniere ogni 500 m, e mai nei primi 500
      if (g.metri < 500 || g.metri - (g.ultimoCarab === undefined ? -1e9 : g.ultimoCarab) < 500) tipo = Math.random() < 0.5 ? 'juve' : 'lazio';
      else g.ultimoCarab = g.metri;
    }
    if (tipo === 'aygo' && g.birreA.some(function (b) { return b.x > MARF_X - 40; })) tipo = 'transenna';   // l'Aygo passerebbe sopra le canne
    var t = TIPI[tipo], o = nuovoOstacolo(tipo, VIS_W + 40);
    if (tipo === 'durex' && !coppia) { o.quante = 1 + (Math.random() < 0.4 + lvl * 0.3 ? 1 : 0) + (Math.random() < lvl * 0.45 ? 1 : 0); o.h = t.h * o.quante; }
    g.ostacoli.push(o);
    g.prossimoTipo = scegliTipo(fase);
    g.prossimo = distanzaRitmo(fase, o, g.prossimoTipo, lvl, coppia);
    if (!coppia && !g.coppia && tipo !== 'aygo' && g.metri > CANNE_DA && Math.random() < (fase === 'fitta' ? 0.3 : fase === 'normale' ? 0.08 : 0)) sciaCanne(o);
    if (bossDietro()) g.prossimo *= 1.5;            // ultima fase del boss: ostacoli più radi
  }
  function scegliTipo(fase) {
    var r = Math.random(), tipo;
    if (g.metri > 400 && r < 0.07) tipo = fase === 'normale' ? 'aygo' : 'transenna';   // l'Aygo corre più del mondo: nelle ondate niente
    else if (r < 0.25) tipo = g.metri > SGABELLO_DA && fase !== 'fitta' && Math.random() < 0.3 ? 'sgabello' : 'ragazza';   // ogni tanto col calciatore sopra
    else if (r < 0.42) tipo = 'durex';
    else if (r < 0.56) tipo = g.metri > PILA_DA && fase !== 'fitta' && Math.random() < 0.45 ? 'pila' : 'transenna';   // ogni tanto impilate
    else if (r < 0.79) { var q = Math.random(); tipo = q < 0.16 ? 'carabiniere' : q < 0.58 ? 'juve' : 'lazio'; }   // il carabiniere è una variante rara
    else tipo = 'pesce';
    return tipo;
  }

  // scia di canne che segue la mossa giusta: un arco sopra gli ostacoli da saltare, una fila sotto i pesci
  function sciaCanne(o) {
    var cx = o.x + o.w / 2, punti;
    if (o.t.aria) punti = [[-40, 26], [0, 26], [40, 26]];
    else { var h = Math.max(o.h, 40); punti = [[-80, h + 30], [-40, h + 58], [0, h + 68], [40, h + 58], [80, h + 30]]; }
    var gruppo = { n: punti.length, presi: 0 };
    punti.forEach(function (q) { g.birreA.push({ x: cx + q[0], y: TERRA - q[1], pringles: false, scia: true, gruppo: gruppo }); });
  }

  /* ── Ritmo della corsa: tratti normali, ondate fitte di ostacoli (meno canne) e respiri con poche cose e tante canne.
     Nelle ondate gli ostacoli arrivano a raffica ma sempre a una distanza che si può fare: salta e poi scivola,
     scivola e poi salta, due salti di fila, o due ostacoli bassi attaccati da prendere con un salto lungo. ── */
  var RITMO = { normale: [7, 11], fitta: [5, 7.5], respiro: [3.5, 5] }, RITMO_DA = 400;
  var CANNE_RITMO = { normale: 1, fitta: 2.4, respiro: 0.45 };   // moltiplica l'attesa fra una canna e l'altra
  function aggiornaRitmo(dt) {
    var r = g.ritmo || (g.ritmo = { fase: 'normale', t: 8 });
    if ((r.t -= dt) > 0) return;
    r.fase = r.fase === 'fitta' ? 'respiro' : r.fase === 'respiro' ? 'normale' : g.metri > RITMO_DA ? 'fitta' : 'normale';
    var d = RITMO[r.fase]; r.t = d[0] + Math.random() * (d[1] - d[0]);
  }
  function faseRitmo() { return g.ritmo && !g.boss ? g.ritmo.fase : 'normale'; }
  function basso(tipo) { return tipo === 'ragazza' || tipo === 'durex' || tipo === 'transenna'; }
  // secondi minimi fra un ostacolo e il successivo (più il tempo per superare il primo): tarati col bot
  // nelle ondate, dopo un ostacolo basso il pesce arriva presto: bisogna tornare giù in picchiata (↓ in aria) e scivolare
  function distanzaMinima(o, dopo, fitta) {
    var aria1 = !!o.t.aria, aria2 = !!TIPI[dopo].aria, v = Math.max(g.vel, 380);
    var base = aria1 && aria2 ? 0.05 : aria1 ? 0.38 : aria2 ? (fitta && o.h <= 62 ? 0.42 : 0.6) : (o.h > 62 || TIPI[dopo].h > 62 ? 0.8 : 0.72);
    return base + (o.w + 36) / v;
  }
  function distanzaRitmo(fase, o, dopo, lvl, coppia) {
    var v = Math.max(g.vel, 380);
    if (fase === 'respiro') return 1.7 + Math.random() * 0.8;
    if (fase === 'fitta') {
      // a volte due ostacoli bassi attaccati: un salto lungo (solo se si va abbastanza forte)
      if (!coppia && basso(o.tipo) && o.h <= 62 && basso(dopo) && v >= 600 && Math.random() < 0.4) { g.coppia = true; return (o.w + 40) / v; }
      if (o.t.aria && Math.random() < 0.45) { g.prossimoTipo = dopo = 'pesce'; }       // pesci in fila: una scivolata lunga
      return distanzaMinima(o, dopo, true) + Math.random() * (0.22 - 0.1 * lvl);
    }
    if (o.tipo !== 'aygo' && dopo !== 'aygo' && g.metri > RITMO_DA && Math.random() < 0.2) return distanzaMinima(o, dopo) + Math.random() * 0.25;   // ogni tanto una combinazione veloce
    return Math.max(distanzaMinima(o, dopo), 1.15 - lvl * 0.4 + Math.random() * 0.9) + (o.tipo === 'aygo' ? 0.5 : 0);
  }

  var PILA_DA = 500, PILA_PASSO = 44;                  // da quanti metri compaiono le transenne impilate; quanto sale ogni transenna
  // calciatore sopra la ragazza: dove poggia i piedi (sulla schiena) e i due pezzi della hitbox [x, da terra, larghezza, altezza]
  var SGABELLO_DA = 700, SGABELLO_DX = 10, SGABELLO_PIEDI = 38;
  var SGABELLO_PEZZI = [[0, 0, 96, 36], [48 + SGABELLO_DX - 13, SGABELLO_PIEDI, 26, 94]];
  function nuovoOstacolo(tipo, x) {
    var t = TIPI[tipo], o = { tipo: tipo, t: t, x: x, w: t.w, h: t.h, quante: tipo === 'pila' ? 3 : 1 };
    if (tipo === 'sgabello') { o.pezzi = SGABELLO_PEZZI; o.squadra = Math.random() < 0.5 ? 'juve' : 'lazio'; }
    return o;
  }

  /* ── Conformazioni rare: più rare degli ostacoli normali, mai durante il boss ──
     pesci: tre pesci spada uno sopra l'altro, si passa solo scivolando
     castello: castello di carte fatto di scatole di Durex, serve il doppio salto (salto alto)
     matto: l'Aygo frena di botto, sta fermo e riparte (riflessi)
     transenne: tre transenne di fila, salto lungo (doppio se vai piano) */
  var FORMAZIONI_DA = 600, PESCI_PASSO = 50, TRANSENNE_PASSO = 112;
  // castello: carte lunghe CARTA_L, inclinate di CARTA_A dal verticale; due "Λ" sotto, una scatola piatta sopra, una "Λ" in cima
  var CARTA_L = 66, CARTA_T = CARTA_L * 240 / 801, CARTA_A = 0.28;
  var CASTELLO = (function () {
    var sx = CARTA_L * Math.sin(CARTA_A), hy = CARTA_L * Math.cos(CARTA_A), coppia = sx * 2 + CARTA_T, carte = [];
    function lambda(xc, base) {                     // due carte che si appoggiano in cima: [centro x, centro y, rotazione]
      carte.push([xc - sx / 2 - 1, base - hy / 2, Math.PI / 2 + CARTA_A]);   // sinistra, pende verso il centro
      carte.push([xc + sx / 2 + 1, base - hy / 2, Math.PI / 2 - CARTA_A]);   // destra
    }
    var w = coppia * 2, x1 = coppia / 2, x2 = coppia * 1.5;
    lambda(x1, 0); lambda(x2, 0);
    carte.push([w / 2, -hy - CARTA_T / 2, 0]);      // la scatola piatta che fa da piano
    lambda(w / 2, -hy - CARTA_T);
    var alto = hy * 2 + CARTA_T;
    return { w: w, h: alto, carte: carte,
      parti: [[2, 0, w - 4, hy + CARTA_T], [w / 2 - coppia / 2 + 4, hy + CARTA_T, coppia - 8, hy]] };   // [x, da terra, larghezza, altezza]
  })();
  TIPI.castello = { img: 'durex', dh: CASTELLO.h, w: CASTELLO.w, h: CASTELLO.h };
  function generaFormazione(forza) {
    var scelte = forza ? [forza] : ['pesci', 'castello', 'matto', 'transenne'].filter(function (f) {
      if (f === g.ultimaFormazione) return false;                                   // mai la stessa due volte di fila
      if (f === 'transenne') return g.vel >= 540;                                    // sennò il salto lungo non ci arriva
      if (f === 'matto') return !g.birreA.some(function (b) { return b.x > MARF_X - 40; });
      return true;
    });
    if (!scelte.length) return false;
    var f = scelte[Math.floor(Math.random() * scelte.length)], x = VIS_W + 40, lungo = 0, i, o, n0 = g.ostacoli.length;
    g.ultimaFormazione = f;
    if (f === 'pesci') {
      for (i = 0; i < 3; i++) { o = nuovoOstacolo('pesce', x); o.aria = TIPI.pesce.aria + i * PESCI_PASSO; g.ostacoli.push(o); }
      lungo = TIPI.pesce.w;
    } else if (f === 'transenne') {
      for (i = 0; i < 3; i++) g.ostacoli.push(nuovoOstacolo('transenna', x + i * TRANSENNE_PASSO));
      lungo = TRANSENNE_PASSO * 2 + TIPI.transenna.w;
    } else if (f === 'castello') {
      o = nuovoOstacolo('castello', x); o.parti = CASTELLO.parti; g.ostacoli.push(o);
      lungo = CASTELLO.w;
    } else {
      o = nuovoOstacolo('aygo', x); o.vc = 300;
      o.matto = { fase: 'arriva', t: 0, frenaA: W - 10 - Math.random() * 70, frenate: 0, vmax: 470 + Math.random() * 80 };
      g.ostacoli.push(o);
      lungo = 200;
    }
    var gruppo = { nome: f, n: g.ostacoli.length - n0, passati: 0, preso: false };   // per le missioni: passata senza colpi?
    for (i = n0; i < g.ostacoli.length; i++) g.ostacoli[i].gruppo = gruppo;
    g.prossimo = 1.3 + lungo / Math.max(g.vel, 380) + Math.random() * 0.6;
    return true;
  }
  // Aygo matto: arriva, inchioda (sgommate, fumo, stop rossi), sta fermo un attimo e riparte di scatto.
  // Riparte quando è ancora abbastanza lontano da Marf (sempre più di MATTO_VICINO): se è già vicino resta fermo e ti arriva addosso alla velocità del mondo.
  var MATTO_FRENO = 2200, MATTO_SCATTO = 2600, MATTO_VICINO = 340;
  function aggiornaMatto(o, dt) {
    var a = o.matto, d = o.x - MARF_X;
    a.t += dt;
    if (a.fase === 'arriva' && o.x < a.frenaA) { a.fase = 'frena'; a.t = 0; a.frenate++; fx('frenata', 0.3, 1.15); }
    if (a.fase === 'frena') {
      o.vc = Math.max(0, o.vc - MATTO_FRENO * dt);
      if (!o.vc) { a.fase = 'ferma'; a.t = 0; a.riparteA = MATTO_VICINO + 20 + Math.random() * 110; }   // riparte quando è a questa distanza da Marf
    } else if (a.fase === 'ferma') {
      if (a.t >= 0.15 && d <= a.riparteA && d > MATTO_VICINO) { a.fase = 'scatta'; a.t = 0; var sm = fx('motore-loop', 0.4, 1.6); if (sm) setTimeout(function () { try { sm.stop(); } catch (e) {} }, 500); }   // sgasata
    } else if (a.fase === 'scatta') {
      o.vc = Math.min(a.vmax, o.vc + MATTO_SCATTO * dt);
      // a volte inchioda una seconda volta, se ha ancora spazio
      if (o.vc >= a.vmax && a.frenate < 2 && d > 560 && !a.deciso) { a.deciso = true; if (Math.random() < 0.5) { a.fase = 'arriva'; a.frenaA = o.x - 60 - Math.random() * 120; } }
    }
    // beccheggio a molla: il muso va giù frenando, su quando riparte
    var voluto = a.fase === 'frena' ? -0.06 : a.fase === 'scatta' && a.t < 0.35 ? 0.05 : 0;
    o.vb = (o.vb || 0) + ((voluto - (o.beccheggio || 0)) * 260 - (o.vb || 0) * 13) * dt;
    o.beccheggio = (o.beccheggio || 0) + o.vb * dt;
    // sgommate e fumo mentre frena e quando parte sgommando
    if (a.fase === 'frena' || (a.fase === 'scatta' && a.t < 0.25)) {
      var img = OGG.aygo, k = TIPI.aygo.dh / (img.naturalHeight || 220), dw = TIPI.aygo.dh * (img.naturalWidth || 403) / (img.naturalHeight || 220);
      AYGO_RUOTE.forEach(function (r, i) {
        var wx = o.x + o.w / 2 - dw / 2 + r[0] * k, mondo = wx + scorrimento;
        if (a.fase === 'frena') { g.sgommate.push({ x0: (o.ultima && o.ultima[i]) || mondo, x1: mondo, t: 0 }); (o.ultima || (o.ultima = {}))[i] = mondo; }
        if (Math.random() < dt * 30) g.fumoGomme.push({ x: wx + (Math.random() - .5) * 16, y: TERRA - 4, vx: (a.fase === 'scatta' ? 120 : -40) + (Math.random() - .5) * 50, vy: -25 - Math.random() * 45, t: 0, vita: 0.7 + Math.random() * 0.5 });
      });
    } else if (o.ultima) o.ultima = null;
  }
  // castello di carte colpito: le scatole crollano (e Marf ci passa in mezzo)
  function crollaCastello(o) {
    o.crollo = CASTELLO.carte.map(function (c) {
      return { x: c[0], y: c[1], r: c[2], vx: -40 + Math.random() * 220, vy: -120 - Math.random() * 260, vr: (Math.random() - .5) * 9, terra: false };
    });
    fx('tonfo', 0.4, 1.3);
  }
  function aggiornaCrollo(o, dt) {
    o.crollo.forEach(function (c) {
      if (c.terra) return;
      c.vy += 1500 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.r += c.vr * dt;
      if (c.y >= -CARTA_T / 2) { c.y = -CARTA_T / 2; c.terra = true; c.r = Math.round(c.r / Math.PI) * Math.PI; }
    });
  }

  /* ── Formazioni di canne: 3 di fila, 4 a rombo, 5 in colonna, 6 a triangolo, 7 sparse.
     Più canne ci sono, più è rara. Punti: [dx, altezza sopra il marciapiede] ── */
  var CANNE_DA = 300, CANNE_PASSO = 46;
  var FORMAZIONI_CANNE = [
    { n: 3, p: 0.09, punti: function (h) { return [[0, h], [CANNE_PASSO, h], [CANNE_PASSO * 2, h]]; } },
    { n: 4, p: 0.05, punti: function (h) { h = Math.max(h, 85); return [[0, h], [CANNE_PASSO, h + 42], [CANNE_PASSO, h - 42], [CANNE_PASSO * 2, h]]; } },
    { n: 5, p: 0.032, punti: function () { return [0, 1, 2, 3, 4].map(function (i) { return [0, 40 + i * 38]; }); } },
    { n: 6, p: 0.02, punti: function () { var P = CANNE_PASSO; return [[0, 40], [P, 40], [P * 2, 40], [P / 2, 82], [P * 1.5, 82], [P, 124]]; } },
    { n: 7, p: 0.012, punti: function () {
      var l = [], tent = 0;
      while (l.length < 7 && tent++ < 200) {
        var q = [Math.random() * 300, 40 + Math.random() * 150];
        if (l.every(function (z) { return Math.hypot(z[0] - q[0], z[1] - q[1]) > 44; })) l.push(q);
      }
      return l;
    } }
  ];
  function formazioneCanne() {
    if (g.metri < CANNE_DA || g.boss) return 0;
    var r = Math.random(), f = null;
    for (var i = 0; i < FORMAZIONI_CANNE.length; i++) { if (r < FORMAZIONI_CANNE[i].p) { f = FORMAZIONI_CANNE[i]; break; } r -= FORMAZIONI_CANNE[i].p; }
    if (!f) return 0;
    var punti = f.punti(40 + Math.random() * 100);
    if (punti.some(function (q) { return postoOccupato(VIS_W + 30 + q[0]); })) return 0;   // c'è un ostacolo in mezzo: allora una canna sola
    var gruppo = { n: punti.length, presi: 0 };
    punti.forEach(function (q) { g.birreA.push({ x: VIS_W + 30 + q[0], y: TERRA - q[1], pringles: false, gruppo: gruppo }); });
    return punti.length;
  }

  // evento raro: cinque jet in formazione a punta di freccia, si schivano solo scivolando sotto
  var JET_DH = 34, JET_POS = [               // [dx, altezza del centro sopra il marciapiede, colore del fumo]
    [0, 170, 'bianco'], [80, 124, 'rosso'], [160, 78, 'rosso'], [80, 216, 'verde'], [160, 262, 'verde']
  ];
  function lanciaJet() {
    JET_POS.forEach(function (p) { g.jets.push({ x: VIS_W + 60 + p[0], y: TERRA - p[1], fumo: p[2], preso: false }); });
    fx('jet', 0.5);
  }

  /* ── Punto bianca: a inizio corsa Crivo ti dà uno strappo fino a 1000…8000 m.
     In macchina non succede niente (niente ostacoli, canne, palazzi o boss). Alla fine inchioda di botto:
     sgommate e fumo, il parabrezza si frantuma e Marf esce proiettato di testa, atterra con una capriola e riparte.
     Saltando durante il viaggio Crivo inchioda subito. ── */
  var PUNTO = { dh: 119, dx: -36,                          // rispetto a MARF_X: il parabrezza cade proprio su Marf
    ruote: [[401.0, 192.1, 44.3], [85.2, 194.0, 44.0]],     // centri e raggi delle ruote nell'immagine (anteriore, posteriore)
    vetro: [330, 82] };                                     // dove si rompe il parabrezza
  var FRENATA = 0.5, LANCIO = 0.13;                         // s per fermarsi; dopo quanto Marf sfonda il vetro
  function aggiornaStrappo(dt) {
    var p = g.passaggio, dx;
    if (p && p.fase === 'corsa') {
      var k = Math.min(g.metri / p.fino, 1);
      var dur = 3.5 + p.fino / 2000, vmax = p.fino * 40 / dur * 1.6;    // più è lontano, più va forte: da 4 a 9 s circa
      p.t += dt;
      var base = 380 + 320 * k;
      g.vel = base + (vmax - base) * Math.pow(Math.sin(Math.PI * Math.max(k, 0.02)), k < 0.5 ? 0.6 : 1.5) * Math.min(1, p.t / 0.8);   // in fondo rallenta prima di inchiodare
      p.v = g.vel; p.ruota += g.vel * dt / (44 * PUNTO.dh / 238);
      g.scatto = 0.5;                                       // linee di velocità
      suonoLoop('motore-loop', true, 0.35, 0.75 + 0.6 * Math.min(1, g.vel / 9000));
      if (g.metri >= p.fino - 15) inchioda();
    } else if (p && p.fase === 'frena') {
      p.tf += dt;
      p.v = Math.max(0, p.v - p.v0 / FRENATA * dt); g.vel = p.v;   // la macchina sta ferma sullo schermo finché Marf è dentro
      if (p.tf >= LANCIO) lanciaMarf();
    }
    if (g.volo) aggiornaProiettato(dt);
    dx = g.vel * dt;
    g.metri += dx / 40; scorrimento += dx; g.passi += dt * 9;
    g.distacco = 420;                                       // le ragazze restano fuori schermo
    aggiornaAuto(dt);
  }
  function inchioda() {
    var p = g.passaggio;
    if (!p || p.fase !== 'corsa') return;
    p.fase = 'frena'; p.tf = 0; p.v0 = p.v = Math.max(g.vel, 500); g.scatto = 0; eventoTrofei('inchioda', 1, g.metri);
    suonoLoop('motore-loop', false);
    fx('frenata', 0.75); g.scuoti = 0.15;
  }
  function lanciaMarf() {
    var p = g.passaggio, m = g.marf, kk = PUNTO.dh / 238;
    g.passaggio = null;
    g.prossimoCarrello = Math.max(g.prossimoCarrello, g.metri + (1200 + Math.random() * 1500) * valore('car_fiuto'));   // appena sceso dalla Punto niente carrello subito
    if (g.carrelloDopoPunto) { g.carrelloDopoPunto = false; g.prossimoCarrello = g.metri + 160; }   // Carrello in partenza: ti aspetta appena atterri
    g.auto = { x: (MARF_X + PUNTO.dx), v: p.v, dec: p.v0 / FRENATA, ruota: p.ruota, beccheggio: p.beccheggio || 0, vb: p.vb || 0, ultima: p.ultima };
    // il parabrezza esplode in pezzetti azzurri che volano avanti e finiscono sull'asfalto
    var vx0 = (MARF_X + PUNTO.dx) + (PUNTO.vetro[0] - 257) * kk, vy0 = TERRA + 2 - (238 - PUNTO.vetro[1]) * kk;
    for (var i = 0; i < 70; i++) {
      var u = Math.random();
      g.vetri.push({ x: vx0 - 14 + u * 28, y: vy0 - 18 + u * 30 + Math.random() * 6, vx: 120 + Math.random() * 520, vy: -380 + Math.random() * 380,
        r: Math.random() * TAU, vr: (Math.random() - .5) * 24, s: 1.5 + Math.random() * 3.2, terra: TERRA + 6 + Math.random() * 46, t: 0,
        c: Math.random() < 0.25 ? '#eaf8ff' : Math.random() < 0.5 ? '#a9dcf5' : '#7fc4e8' });
    }
    fx('vetro', 0.8); fx('whoosh', 0.5, 1.1); voceMarf('frenata', 1, 2);
    g.volo = { fase: 'aria', t: 0, y: vy0 - 6, vy: -430, rot: Math.PI / 2 - 0.15 };
    g.vel = Math.max(p.v, 540);
    m.aTerra = false; m.giu = false; m.salti = 2; g.anim.giro = 0;
  }
  function aggiornaProiettato(dt) {
    var v = g.volo, m = g.marf;
    v.t += dt;
    g.vel += (600 - g.vel) * Math.min(1, dt * 2.5);         // Marf vola avanti e piano piano riprende a correre
    if (v.fase === 'aria') {
      v.vy += 1700 * dt; v.y += v.vy * dt;
      v.rot += (Math.PI / 2 + Math.atan2(v.vy, 900) * 0.7 - v.rot) * Math.min(1, dt * 8);   // di testa, si inclina mentre scende
      if (v.y >= TERRA - 20 && v.vy > 0) {
        v.fase = 'rotola'; v.t = 0; v.rot0 = v.rot; v.y = TERRA - 20;
        fx('thump', 0.55); fx('fruscio', 0.5, 0.9); polvere(MARF_X + 10, TERRA, 6, 1.2); g.scuoti = 0.12;
        voceMarf('frenata', 3, 5, true);                   // atterrato: si lamenta appena finisce la battuta del parabrezza
      }
    } else {
      var u = Math.min(1, v.t / 0.45);
      v.rot = v.rot0 + (TAU - v.rot0) * liscia(u);
      v.y = TERRA - 26 - Math.sin(Math.PI * u) * 10;
      if (u >= 1) {                                         // in piedi: si corre
        g.volo = null;
        m.y = TERRA; m.vy = 0; m.aTerra = true; m.salti = 0; g.anim.atterra = 1;
        g.tv = (g.vel - 380) / 9;
        g.prossimo = 1.4; g.prossimaBirra = 0.6;
        // quello che hai saltato in macchina riparte dopo: il palazzo, i jet e il boss non si perdono
        g.prossimoPalazzo = Math.max(g.prossimoPalazzo, g.metri + 400);
        g.prossimoJet = Math.max(g.prossimoJet, g.metri + 500 + Math.random() * 500);
        g.prossimoBoss = Math.max(g.prossimoBoss, g.metri + 300);
        polvere(MARF_X, TERRA, 4, 1);
      }
    }
  }
  // la Punto dopo l'inchiodata: finisce di frenare (sgommate e fumo), beccheggia e resta indietro.
  // Anche i pezzi di vetro vivono qui: restano fermi sull'asfalto e scorrono via col mondo.
  function aggiornaAuto(dt) {
    var a = g.auto, kk = PUNTO.dh / 238, p = g.passaggio;
    var c = a || (p && p.fase === 'frena' ? p : null);
    if (c) {
      if (a) { a.v = Math.max(0, a.v - a.dec * dt); a.x += (a.v - g.vel) * dt; }
      var x = a ? a.x : (MARF_X + PUNTO.dx), frenando = c.v > 0 && (a || p.tf > 0);
      // beccheggio: il muso va giù mentre frena, poi rimbalza
      var voluto = frenando ? 0.07 : 0;
      c.vb = (c.vb || 0) + ((voluto - (c.beccheggio || 0)) * 220 - (c.vb || 0) * 14) * dt;
      c.beccheggio = (c.beccheggio || 0) + c.vb * dt;
      c.ruota += c.v * dt / (44 * kk) * 0.15;               // le ruote bloccate girano appena
      if (frenando) {
        PUNTO.ruote.forEach(function (r) {
          var wx = x + (r[0] - 257) * kk, mondo = wx + scorrimento;
          g.sgommate.push({ x0: (c.ultima && c.ultima[r[0]]) || mondo, x1: mondo, t: 0 });
          (c.ultima || (c.ultima = {}))[r[0]] = mondo;
          if (Math.random() < dt * 40) g.fumoGomme.push({ x: wx + (Math.random() - .5) * 20, y: TERRA - 4, vx: -g.vel * 0.15 + (Math.random() - .5) * 60, vy: -30 - Math.random() * 50, t: 0, vita: 0.9 + Math.random() * 0.6 });
        });
      }
      if (a && a.x < -300) g.auto = null;
    }
    for (var i = g.sgommate.length - 1; i >= 0; i--) { var sg = g.sgommate[i]; sg.t += dt; if (sg.t > 5 || sg.x1 - scorrimento < -40) g.sgommate.splice(i, 1); }
    for (var j = g.fumoGomme.length - 1; j >= 0; j--) {
      var f = g.fumoGomme[j]; f.t += dt; f.x += (f.vx - g.vel * 0.85) * dt; f.y += f.vy * dt; f.vy *= 0.97;
      if (f.t > f.vita) g.fumoGomme.splice(j, 1);
    }
    for (var k = g.vetri.length - 1; k >= 0; k--) {
      var v = g.vetri[k]; v.t += dt;
      if (v.y < v.terra) { v.vy += 1600 * dt; v.x += v.vx * dt; v.y += v.vy * dt; v.r += v.vr * dt; if (v.y >= v.terra) { v.y = v.terra; v.vr = 0; } }
      v.x -= g.vel * dt;
      if (v.x < -20 || v.t > 6) g.vetri.splice(k, 1);
    }
  }
  function ruotaAuto(img, r, x, y, scala, ang) {           // una ruota: il cerchio ritagliato che gira sul suo centro
    var d = img.naturalWidth * scala;
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.drawImage(cache(img, d, d), -d / 2, -d / 2, d, d);
    ctx.restore();
  }
  function disegnaAuto() {
    var p = g.passaggio, a = g.auto, kk = PUNTO.dh / 238, i;
    // sgommate sotto a tutto
    ctx.strokeStyle = '#141414'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (i = 0; i < g.sgommate.length; i++) {
      var sg = g.sgommate[i];
      ctx.globalAlpha = 0.5 * (1 - sg.t / 5);
      ctx.beginPath(); ctx.moveTo(sg.x0 - scorrimento, TERRA + 1); ctx.lineTo(sg.x1 - scorrimento + 0.5, TERRA + 1); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    var c = a || p;
    if (c && pronta(OGG.punto)) {
      var x = a ? a.x : (MARF_X + PUNTO.dx), dw = PUNTO.dh * OGG.punto.naturalWidth / OGG.punto.naturalHeight;
      var y = TERRA + 2 + (p && p.fase === 'corsa' ? Math.sin(g.t * 38) * 1 : 0);
      var fx0 = x + (PUNTO.ruote[0][0] - 257) * kk;         // il muso affonda attorno alla ruota anteriore
      ctx.save(); ctx.translate(fx0, y); ctx.rotate(c.beccheggio || 0); ctx.translate(-fx0, -y);
      if (p && p.fase === 'frena') ctx.translate((Math.random() - .5) * 2, 0);
      conContorno(OGG.punto, Math.round(x - dw / 2), Math.round(y - PUNTO.dh), dw, PUNTO.dh);
      if (pronta(OGG['punto-ruota'])) PUNTO.ruote.forEach(function (r) {
        ruotaAuto(OGG['punto-ruota'], r[2], x + (r[0] - 257) * kk, y - PUNTO.dh + r[1] * kk, kk * r[2] / 44.1, c.ruota || 0);
      });
      ctx.restore();
    }
    // fumo delle gomme
    for (i = 0; i < g.fumoGomme.length; i++) {
      var f = g.fumoGomme[i], u = f.t / f.vita, rr = 8 + 26 * Math.sqrt(u);
      ctx.globalAlpha = 0.55 * (1 - u);
      ctx.drawImage(FUMO.bianco, f.x - rr, f.y - rr, rr * 2, rr * 2);
    }
    // vetri del parabrezza
    for (i = 0; i < g.vetri.length; i++) {
      var v = g.vetri[i], fermo = v.y >= v.terra;
      ctx.globalAlpha = Math.min(1, (6 - v.t) / 1.5) * (fermo && Math.sin(g.t * 9 + i) > 0.85 ? 1 : 0.85);
      ctx.fillStyle = fermo && Math.sin(g.t * 9 + i) > 0.85 ? '#ffffff' : v.c;
      ctx.save(); ctx.translate(v.x, v.y); ctx.rotate(v.r);
      ctx.beginPath(); ctx.moveTo(-v.s, -v.s * 0.6); ctx.lineTo(v.s, -v.s * 0.2); ctx.lineTo(-v.s * 0.2, v.s * 0.7); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  /* ── Aggiornamento ── */
  function aggiorna(dt) {
    g.t += dt;
    animaTutto(dt);
    if (stato !== 'gioco') { suonoLoop('motore-loop', false); return; }
    var m = g.marf;
    if (g.metri > (g.mVisti || 0)) { evento('metri', g.metri - (g.mVisti || 0), g.metri); g.mVisti = g.metri; }
    if (g.passaggio || g.volo) g.ultimoColpoM = g.metri;        // i metri in Punto non valgono per "senza colpi"
    else evento('senzaColpi', 0, g.metri - (g.ultimoColpoM || 0));
    if (g.passaggio || g.volo) { aggiornaStrappo(dt); return; }
    if (g.auto || g.vetri.length || g.fumoGomme.length || g.sgommate.length) aggiornaAuto(dt);

    g.tv += dt;                                              // il "tempo" della velocità: cala dopo una botta e dopo il boss
    g.vel = Math.min(380 + g.tv * 9, 820) * (g.scatto > 0 ? 1.15 : 1);
    var dx = g.vel * dt;
    if (!g.boss) g.metri += dx / 40;                             // durante il boss i metri non contano
    scorrimento += dx;
    for (var pi = g.pedane.length - 1; pi >= 0; pi--) { g.pedane[pi].x -= dx; if (g.pedane[pi].x + g.pedane[pi].w < -60) g.pedane.splice(pi, 1); }
    g.passi += dt * (7 + g.vel / 90);

    // fisica di Marf
    var y0 = m.y;
    m.vy += 2100 * dt;
    m.y += m.vy * dt;
    var suolo = palazzo && palazzo.dentro ? palazzo.pav : TERRA;   // dentro il corridoio il pavimento è quello del palazzo
    var ped = pedanaSotto(y0); if (ped !== null && ped < suolo) suolo = ped;   // pedane del boss: ci atterri da sopra
    m.aTerra = m.y >= suolo;
    if (m.y > suolo && m.vy < 0) m.aTerra = false;               // sta risalendo dalle cantine
    if (m.aTerra) {
      if (m.vy > 250) atterraggio(m.vy);
      m.y = suolo; m.vy = 0; m.salti = 0;
    }
    aggiornaPalazzo(dx);
    aggiornaZoom(dt);
    if (m.botta > 0) m.botta -= dt;
    if (g.scatto > 0) g.scatto -= dt;
    if (g.scudo > 0) g.scudo -= dt;
    if (g.bless > 0) g.bless -= dt;
    if (g.blessPausa > 0) g.blessPausa -= dt;

    // le inseguitrici restano indietro piano piano, molto di più durante lo scatto
    g.distacco = g.distacco > 260 ? Math.max(260, g.distacco - 110 * dt)   // dopo il passaggio in Punto le ragazze rientrano da sinistra
      : Math.min(g.distacco + (g.scatto > 0 ? 40 : 6) * dt, 260);

    // ostacoli
    aggiornaRitmo(dt);
    g.prossimo -= dt;
    if (g.prossimo <= 0 && g.jetAvviso <= 0 && !g.jets.length && !zonaPalazzo() && ostacoliAmmessi()) generaOstacolo();
    var hb = hitboxMarf();
    for (var i = g.ostacoli.length - 1; i >= 0; i--) {
      var o = g.ostacoli[i];
      if (o.matto) aggiornaMatto(o, dt);
      var vc = o.vc !== undefined ? o.vc : (o.t.corre || 0);
      o.x -= dx + vc * dt;
      if (o.t.corre) o.giro = (o.giro || 0) + vc * dt;
      if (o.crollo) aggiornaCrollo(o, dt);
      else if (o.parti && o.preso) crollaCastello(o);
      if (o.x + o.w < -200 && !(o.volo < VOLO_T + 0.5)) { g.ostacoli.splice(i, 1); continue; }
      if (o.volo !== undefined) aggiornaVolo(o, dt);
      if (!o.preso && toccaOstacolo(hb, o)) {
        if (g.carrello) urtoCarrello(o);
        else if (o.tipo === 'carabiniere' && m.giu && m.aTerra) sgambetto(o);
        else colpito(o);
      }
      if (o.tipo === 'pila' && !o.passato && o.x + o.w < MARF_X - 18) { o.passato = true; if (!o.preso) eventoTrofei('pila'); }
      if (o.gruppo && !o.passato && o.x + o.w < MARF_X - 18) {      // formazione superata: se nessun pezzo ti ha preso, vale per le missioni
        o.passato = true; var gp = o.gruppo;
        if (o.preso) gp.preso = true;
        if (++gp.passati === gp.n && !gp.preso) evento('form-' + gp.nome, 1);
      }
    }

    // jet: avviso, poi lo sciame; il fumo resta 5 s e scorre col mondo
    if (g.metri > g.prossimoJet && g.jetAvviso <= 0 && !g.jets.length && !g.ostacoli.some(function (o) { return o.matto && o.x > MARF_X - 60; }) && !zonaPalazzo() && !zonaBoss() && g.metri < g.prossimoPalazzo - 120) {
      g.jetAvviso = 1.4; g.prossimoJet = g.metri + 900 + Math.random() * 900;
      g.prossimo = Math.max(g.prossimo, 3.2);
      fx('allarme', 0.45); setTimeout(function () { fx('allarme', 0.45); }, 420);
    }
    if (g.jetAvviso > 0 && (g.jetAvviso -= dt) <= 0) lanciaJet();
    for (var k = g.jets.length - 1; k >= 0; k--) {
      var j = g.jets[k];
      var passo = 620 * dt, jw = JET_DH * 2.73;
      j.x -= dx + passo;
      // sbuffi a distanza fissa lungo la scia, così il fumo è continuo a qualunque fps
      j.scia = (j.scia || 0) + passo;
      for (; j.scia >= 9; j.scia -= 9) g.fumo.push({ x: j.x + jw * 0.48 + j.scia, y: j.y - 2 + (Math.random() - .5) * 4, t: 0, c: j.fumo });
      if (j.x + jw < -40) {
        g.jets.splice(k, 1);
        if (!g.jets.length) { if (!g.jetPreso) evento('jet', 1); g.jetPreso = false; }   // stormo passato senza colpi
        continue;
      }
      var bj = { x: j.x + 6, y: j.y - 13, w: jw - 14, h: 26 };
      if (!j.preso && tocca(hb, bj)) { if (g.carrello) { j.preso = true; scendiCarrello(true); } else colpito(j); g.jetPreso = true; }
    }
    for (var f = g.fumo.length - 1; f >= 0; f--) {
      var pf = g.fumo[f]; pf.t += dt; pf.x -= dx;
      if (pf.t > 5 || pf.x < -40) g.fumo.splice(f, 1);
    }

    aggiornaBoss(dt, dx);
    suonoScivolata(g.marf.giu && g.marf.aTerra && !g.marf.corridoio && !g.carrello);
    aggiornaCarrello(dt, dx);
    aggiornaSegnaposti();
    aggiornaLanci(dt);

    // birre
    g.prossimaBirra -= dt;
    if (g.metri > g.prossimoCarrello && !g.carrello && !zonaBoss() && g.metri < g.prossimoPalazzo - 200 && !postoOccupato(VIS_W + 40)) nuovoCarrelloPickup();
    if (g.prossimaBirra <= 0 && !postoOccupato(VIS_W + 30)) {
      // a volte arriva una formazione di canne (più canne = più rara), sennò una canna sola o le pringles (scudo), molto più rare
      var nf = formazioneCanne();
      if (!nf) g.birreA.push({ x: VIS_W + 30, y: TERRA - 40 - Math.random() * 150, pringles: g.scudo <= 0 && Math.random() < valore('pringles') });
      g.prossimaBirra = (2.5 + Math.random() * 3.5) * (nf ? 0.6 + 0.4 * nf : 1) * CANNE_RITMO[faseRitmo()];   // nel respiro piovono canne, nelle ondate meno   // dopo una formazione la prossima canna tarda un po' di più
    }
    var magnete = valore('magnete');
    for (var j = g.birreA.length - 1; j >= 0; j--) {
      var b = g.birreA[j];
      b.x -= dx;
      if (b.x < -30) { g.birreA.splice(j, 1); continue; }
      if (magnete && !b.pringles && !b.carrello) {                    // magnete: le canne vicine volano verso Marf
        var mx = MARF_X - b.x, my = g.marf.y - 45 - b.y, md = Math.hypot(mx, my);
        if (b.attratta || md < magnete) {
          // una volta agganciata la canna non subisce più lo scorrimento della strada: sennò a tutta velocità
          // restava ~90 px dietro a Marf e lo inseguiva per sempre senza farsi prendere
          b.attratta = true; b.x += dx + mx * Math.min(1, dt * 12); b.y += my * Math.min(1, dt * 12);
        }
      }
      if (tocca(hb, { x: b.x - 12, y: b.y - 22, w: 24, h: 40 })) {
        g.birreA.splice(j, 1);
        if (b.carrello) { saliCarrello(); continue; }
        if (b.pringles) {
          g.scudo = g.scudoMax = valore('scudo');                         // Cuffie insonorizzate: lo scudo dura di più
          evento('pringles', 1);
          fx('morso', 0.7); setTimeout(function () { fx('spada-accesa', 0.5); }, 170);   // morso, poi lo scudo si accende
        } else {
          // la canna si conta solo se le ragazze sono già alla distanza massima, sennò serve solo a staccarle
          if (g.distacco >= 255) g.birre++;
          g.munizioni += g.valCanna || 1;                    // le canne raccolte si possono lanciare al boss (bifase e trifase valgono 2 e 3)
          g.distacco = Math.min(g.distacco + 55, 260); g.scatto = 1.2;
          if (g.blessPausa <= 0 && valore('scatto') > 0) {   // Bless: un attimo di invincibilità dopo una canna,
            g.bless = Math.max(g.bless, valore('scatto'));   // poi una pausa: con 5 canne di fila non si riaccende a ogni canna
            g.blessPausa = valore('scatto') + BLESS_PAUSA;
          }
          evento('canne', 1);
          if (b.gruppo && ++b.gruppo.presi === b.gruppo.n) { evento('canneTutte', 1); if (b.gruppo.n === 7) evento('canne7', 1); }
          fx('canna', 0.45, 1.2); fx('brace', 0.55, 0.9 + Math.random() * 0.2); fx('campanella', 0.45, 1.05 + Math.random() * 0.1);
        }
      }
    }

    // fumetti delle inseguitrici
    g.prossimoFumetto -= dt;
    if (g.prossimoFumetto <= 0) {
      var sm = smania(), lista = sm > 0.55 ? FRASI_VICINE : FRASI;   // vicine: frasi più eccitate e più spesso
      g.fumetto = { testo: lista[Math.floor(Math.random() * lista.length)], chi: Math.floor(Math.random() * 3), t: 1.6 - 0.4 * sm };
      g.prossimoFumetto = (2.5 + Math.random() * 3) * (1 - 0.65 * sm);
    }
    if (g.fumetto && (g.fumetto.t -= dt) <= 0) g.fumetto = null;

    if (PROVA) { g.distacco = Math.max(g.distacco, 120); g.colpi = Math.min(g.colpi, 2); }   // modalità prova: non ti prendono mai
    if (g.colpi >= 3) { if (g.seconda && !PROVA) secondaPossibilita(); else preso(); }
  }

  // scivolata sulle caviglie del carabiniere: vola via in cielo come il Team Rocket e Marf guadagna una vita (al massimo 5)
  var VOLO_T = 1.3;
  function sgambetto(o) {
    o.preso = true; o.volo = 0; o.vx0 = o.x + o.w / 2; evento('sgambetto', 1);
    if (3 - g.colpi < (g.maxVite || 5)) { g.colpi--; g.piuUno = 1.1; }   // il "+1" solo se la vita c'è davvero
    stelline(MARF_X, g.marf.y - 40);
    g.scuoti = 0.15;
    fx('calcio', 0.6); setTimeout(function () { fx('uomo', 0.5); }, 70);
  }
  function aggiornaVolo(o, dt) {
    var prima = o.volo; o.volo += dt;
    if (prima < VOLO_T && o.volo >= VOLO_T) { fx('ding', 0.4, 1.3); }   // ding!
  }
  function disegnaVolo(o) {
    var t = o.volo, img = OGG[o.t.img] || OGG.carabiniere;   // carabiniere sgambettato o umano abbattuto con una canna
    // traiettoria sullo schermo (non segue la strada): su e avanti, sempre più piccolo, girando
    var u = Math.min(t / VOLO_T, 1), e = 1 - Math.pow(1 - u, 2.2);
    var x = o.vx0 + e * 420, y = TERRA - 50 - e * 300 - Math.sin(u * Math.PI) * 40, sc = 1 - e * 0.94;
    if ((o.tipo === 'durex' || o.tipo === 'pila') && u < 1 && pronta(img)) {      // scatole di Durex e transenne impilate: ogni pezzo vola per conto suo
      var dhd = o.t.dh, dwd = dhd * img.naturalWidth / img.naturalHeight;
      for (var q = 0; q < (o.quante || 1); q++) {
        var a = (q - (o.quante - 1) / 2) * 0.35, xq = x + Math.sin(a) * e * 160, yq = y + q * 22 * (1 - e) - Math.cos(a) * e * 40 + 40 * e;
        ctx.save(); ctx.translate(xq, yq); ctx.rotate(t * (11 + q * 4) * (q % 2 ? -1 : 1)); ctx.scale(sc, sc);
        conContorno(img, -dwd / 2, -dhd / 2, dwd, dhd);
        ctx.restore();
      }
    } else if (o.tipo === 'sgabello' && u < 1 && pronta(img) && pronta(OGG[o.squadra])) {   // ragazza e calciatore volano ognuno per conto suo
      [[img, o.t.dh, -1], [OGG[o.squadra], TIPI[o.squadra].dh, 1]].forEach(function (pz) {
        var im = pz[0], dhp = pz[1], dwp = dhp * im.naturalWidth / im.naturalHeight;
        ctx.save(); ctx.translate(x + pz[2] * e * 90, y - (pz[2] > 0 ? 60 * (1 - e) + 50 * e : 0)); ctx.rotate(t * (pz[2] > 0 ? 15 : -10)); ctx.scale(sc, sc);
        conContorno(im, -dwp / 2, -dhp / 2, dwp, dhp);
        ctx.restore();
      });
    } else if (u < 1 && pronta(img)) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * 13); ctx.scale(sc, sc);
      var dh = o.t.dh, dw = dh * img.naturalWidth / img.naturalHeight;
      conContorno(img, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();
    }
    var k = (t - VOLO_T) / 0.5;                   // il luccichio quando sparisce
    if (k > 0 && k < 1) {
      var r = 6 + Math.sin(k * Math.PI) * 14;
      ctx.save(); ctx.globalAlpha = 1 - k * k; ctx.translate(x, y); ctx.rotate(k * 2);
      ctx.drawImage(STELLA, -r, -r, r * 2, r * 2); ctx.restore();
    }
  }
  var STELLA = (function () {
    var c = document.createElement('canvas'); c.width = c.height = 32;
    var x = c.getContext('2d'); x.translate(16, 16); x.beginPath();
    for (var i = 0; i < 10; i++) { var r = i % 2 ? 6 : 15, a = i * Math.PI / 5 - Math.PI / 2; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    x.closePath(); x.fillStyle = '#ffe27a'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#fff6dc'; x.stroke();
    return c;
  })();
  function stelline(x, y) {
    if (!g.stelle) g.stelle = [];
    for (var i = 0; i < 12; i++) {
      var a = i / 12 * TAU, v = 90 + Math.random() * 60;
      g.stelle.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t: 0, vita: 0.8 + Math.random() * 0.3, giro: Math.random() * 6 });
    }
  }
  function aggiornaStelle(dt) {
    if (g.piuUno > 0) g.piuUno -= dt;
    if (!g.stelle) return;
    for (var i = g.stelle.length - 1; i >= 0; i--) {
      var s = g.stelle[i]; s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 0.94; s.vy *= 0.94; s.giro += dt * 8;
      if (s.t > s.vita) g.stelle.splice(i, 1);
    }
  }
  function disegnaStelle() {
    if (g.stelle) for (var i = 0; i < g.stelle.length; i++) {
      var s = g.stelle[i], u = s.t / s.vita, r = 9 * (1 - u * 0.5);
      ctx.save(); ctx.globalAlpha = 1 - u * u; ctx.translate(s.x, s.y); ctx.rotate(s.giro);
      ctx.drawImage(STELLA, -r, -r, r * 2, r * 2); ctx.restore();
    }
    if (g.piuUno > 0) {
      var k = 1 - g.piuUno / 1.1;
      ctx.save(); ctx.globalAlpha = Math.min(1, g.piuUno * 2);
      ctx.font = 'italic 700 29px "Chakra Petch", sans-serif'; ctx.textAlign = 'left';
      cuore(MARF_X + 30, g.marf.y - 112 - k * 30, '#ff5c8a');
      ctx.fillStyle = '#fff6dc'; ctx.strokeStyle = 'rgba(27,21,48,.6)'; ctx.lineWidth = 4;
      ctx.strokeText('+1', MARF_X + 44, g.marf.y - 104 - k * 30); ctx.fillText('+1', MARF_X + 44, g.marf.y - 104 - k * 30);
      ctx.restore();
    }
  }

  /* ── Boss: MaDeLucata (musica: Maledotta Miotta) ──
     Una testa gigante. Fasi 1 e 2: sta davanti, a destra, e cambia altezza a sottofasi (bassa, media, alta);
     compaiono pedane in aria. Le canne volano dritte: per colpirla devi stare alla sua altezza (salto, doppio salto, pedane).
     Si caricano tenendo premuto → (o swipe in su tenendo il dito) e partono lasciando: più carichi, più danno.
     Sfere: si saltano, o ci scivoli sopra e gliele rimandi. Dopo lo schianto resta stordita: doppio danno.
     Una volta per fase fa l'attacco romano (supplì): se ne colpisci uno con una canna parte il contrattacco siculo, un arancino torna da lei e la stordisce. La barra super si riempie
     facendole male: piena, il prossimo tiro a carica piena è una canna super.
     Fase 3: vola via e ricompare dietro Marf; tornano gli ostacoli, che colpiscono anche lei: è una fase a tempo. */
  var BOSS_OGNI = 10000, BOSS_PRIMO = BOSS_OGNI, BOSS_H = 230, BOSS_X = 775, BOSS_Y = 195, LASER_Y = TERRA - 70, LASER_BASSO_Y = TERRA - 14;
  // durata: tarata col bot perché la battaglia duri circa 2 minuti
  var BOSS_VITA = 170, BOSS_VITA_PIU = 40, DANNO_SFERA = 4, RABBIA_T = 3.2;
  // tiro delle canne: danno da DANNO_MIN (tocco) a DANNO_MAX (carica piena, TIRO_MAX secondi)
  var TIRO_MAX = 0.9, DANNO_MIN = 0.4, DANNO_MAX = 1.6;
  var DANNO_SUPER = 0.08, DANNO_OSTACOLO = 1.8, STORDITA_T = 4, STORDITA_ORO = 4;   // oro e super: frazioni della vita massima
  // sottofasi: altezza del centro della testa. La mano di Marf da terra è a TERRA-62: la colpisci da terra solo se è bassa
  var QUOTE = { bassa: 232, media: 168, alta: 112 }, QUOTA_T = [8, 3];
  var PEDANA_BASSA = TERRA - 105, PEDANA_ALTA = TERRA - 190;
  // carica: ti viene addosso ad altezza testa (scivola); schianto: salta, ti cade davanti e manda un'onda a terra (salta)
  var ATTACCHI = {
    1: ['sputo', 'sputo', 'laser', 'pioggia', 'carica'],
    2: ['sputo', 'raffica', 'laserBasso', 'boomerang', 'carica', 'schianto', 'muro', 'combo', 'doppio'],
    3: ['sputo', 'raffica', 'laser', 'sputo', 'carica']                  // da dietro
  };
  var ORO = { 1: ['basso', 'alto'], 2: ['alto', 'basso', 'alto'], 3: ['basso', 'alto'] };   // attacco d'oro: salta i bassi, scivola sotto gli alti
  var MOSSE = { carica: 1, schianto: 1, oro: 1 };
  // suono d'avviso all'inizio di ogni attacco: così si capisce cosa arriva anche senza guardarla
  function allarme(tipo) {
    if (tipo === 'laser') fx('carica-laser', 0.5);
    else if (tipo === 'carica') fx('sforzo', 0.6);
    else if (tipo === 'schianto') { fx('sforzo', 0.6, 0.9); fx('whoosh', 0.4, 0.7); }
    else if (tipo === 'oro') fx('oro', 0.6);
  }    // attacchi lunghi: il cambio di fase aspetta che finiscano
  var CARICA_Y = 218, CARICA_V = 1250, CARICA_AVVISO = 0.85;
  // tempi (s dall'inizio dell'attacco) in cui parte ogni pezzo degli attacchi speciali, e quando finisce l'attacco
  var SPECIALI = { pioggia: { t: [0.5], fine: 1.1 }, boomerang: { t: [0.5], fine: 1.0 }, muro: { t: [0.45, 1.15, 1.85], fine: 2.2 } };
  var PAUSE = { 1: [0.9, 0.5], 2: [0.8, 0.4], 3: [1.1, 0.5] };      // pausa fra un attacco e l'altro: minima + casuale
  var SFERA_MAX_T = 7, SFERA_MAX_T_VUOTO = 4;   // massimo di secondi senza sfere (con canne in tasca / senza)
  var BOSS_NOME = 'MaDeLucata';
  var BOSS_IMG = {}; ['base', 'attacco', 'sconfitta'].forEach(function (n) {
    var i = new Image(); i.src = 'boss/' + n + '.webp?v=1'; BOSS_IMG[n] = i;
    if (i.decode) i.decode().catch(function () {});
  });
  // la testa (per la carica) e quando è fuori dallo schermo (non la puoi colpire)
  function boxBoss(b) { return { x: b.x - 80, y: b.y - 85, w: 160, h: 175 }; }
  function bossFuori(b) { return b.x < -100 || b.x > W + 110 || b.y < -80; }
  function bossDietro() { return !!(g.boss && g.boss.dietro); }
  function zonaBoss() { return !!g.boss || g.metri > g.prossimoBoss - 90; }
  // nell'ultima fase (lei dietro) gli ostacoli tornano, ma mai mentre attacca o subito dopo
  function ostacoliAmmessi() {
    if (!zonaBoss()) return true;
    var b = g.boss; return !!(b && b.dietro && b.fase === 'lotta' && !b.az && !(b.calma > 0));
  }
  function nuovoBoss() {
    var liv = g.livelloBoss, hp = BOSS_VITA + (liv - 1) * BOSS_VITA_PIU;
    eventoTrofei('bossArriva');
    g.boss = { fase: 'arrivo', t: 0, x: W + 200, y: BOSS_Y, hp: hp, hpMax: hp, liv: liv, az: null, prossimo: 1.2, ferita: 0, lampo: 0, fn: 1, rabbia: 0,
      quota: 'bassa', tQuota: QUOTA_T[0] + 2, tFase: 0, oroT: 12 + Math.random() * 8, oroFatto: {}, prossimaCanna: 1.5, prossimaPedana: 2, stordita: 0 };
    g.sfere = []; g.lanci = []; g.speciali = []; g.laser = null; g.banner = 2.8; g.super = 0; g.tiro = null;
    suona('boss');
    fx('boato', 0.6); setTimeout(function () { fx('strega', 0.65); }, 250);
  }

  // tiro delle canne: si carica tenendo premuto, parte lasciando, vola dritta verso destra dall'altezza della mano
  function manoY() { var m = g.marf; return m.y - (m.giu && m.aTerra ? 28 : 62); }
  function puoTirare() { return stato === 'gioco' && !g.passaggio && !g.volo && !(g.boss && g.boss.uscita); }   // si tira sempre, non solo col boss
  function iniziaTiro() {
    if (!puoTirare() || g.tiro != null) return;
    if (g.munizioni <= 0) { g.vuoto = 0.5; fx('click', 0.6); eventoTrofei('vuoto'); return; }
    g.tiro = 0;
  }
  function lancia() {
    var t = g.tiro; g.tiro = null;
    if (t == null || !puoTirare() || g.munizioni <= 0) return;
    var k = Math.min(t / TIRO_MAX, 1), sup = k >= 1 && !!g.boss && g.super >= 1;
    g.munizioni--; g.anim.lancio = 0.22;
    if (sup) { g.super = 0; g.scuoti = Math.max(g.scuoti, 0.2); }
    g.lanci.push({ x: MARF_X + 22, y: manoY(), vx: 900 + 500 * k, k: k, sup: sup,
      danno: (sup ? g.boss.hpMax * DANNO_SUPER : DANNO_MIN + (DANNO_MAX - DANNO_MIN) * k) * (g.valCanna || 1) });   // bifase x2, trifase x3 (anche la super)
    if (sup) { fx('whoosh', 0.7, 0.7); fx('potere', 0.4); }
    else fx('swish', 0.45 + 0.25 * k, 1.25 - 0.35 * k);
    if (k >= 1) voceMarf('lancio');                   // carica piena: Marf la scaglia urlando
  }

  // premio per aver battuto MaDeLucata: la prima volta si sblocca l'album della soundtrack (sezione Musica del sito),
  // le volte dopo 1000 canne in saccoccia
  var PREMIO_BOSS = 1000;
  function premioBoss() {
    if (!corsettaSbloccata()) { avvisoMissione('Album sbloccato!', 'Corri Marf! OST nella sezione Musica', 'MaDeLucata battuta', 'r-leggendario'); return; }
    if (!PROVA) salvaDati(giocatore, function (a) { a.canne += PREMIO_BOSS; });
    avvisoMissione('MaDeLucata battuta', '+' + PREMIO_BOSS.toLocaleString('it-IT') + ' canne in saccoccia', 'Premio');
  }
  function feriscBoss(danno, x, y, nonRiempie) {
    var b = g.boss; if (!b || b.fase !== 'lotta') return;
    if (b.rabbia > 0 || b.uscita) { fx('click', 0.4); return; }      // mentre si arrabbia non si fa niente
    if (b.stordita > 0) danno *= 2;                                                  // stordita: doppio danno
    b.hp = Math.max(0, b.hp - danno); b.ferita = 0.3; b.lampo = 0.15;
    if (!nonRiempie) g.super = Math.min(1, (g.super || 0) + danno / (b.hpMax * 0.45));
    stelline(x, y);
    fx(danno > 1 ? 'cazzotto' : 'pugno', 0.55); if (danno > 1 || Math.random() < 0.3) fx('lei', 0.4);
    if (b.hp <= 0) {
      b.fase = 'sconfitta'; b.t = 0; premioBoss(); evento('boss', 1); b.az = null; g.laser = null; g.allarme = 0; b.ombra = null; b.stira = 0; b.stordita = 0; b.oro = 0;
      g.tiro = null; g.scuoti = 0.5;
      g.sfere.forEach(function (s) { s.via = true; }); g.speciali = [];
      fx('urlo', 0.6); fx('esplosione', 0.5);
    }
  }
  // l'arancino del contrattacco siculo la colpisce: si stordisce (smette di attaccare, scende giù e prende danno doppio)
  function stordisci(b, x, y) {
    feriscBoss(DANNO_SFERA, x, y);
    if (b.fase !== 'lotta') return;
    b.stordita = STORDITA_ORO;
    if (b.az && !MOSSE[b.az.tipo]) { b.az = null; g.laser = null; }
    g.super = Math.min(1, (g.super || 0) + 0.25); g.contro = 1.8; g.scuoti = 0.4;
    fx('ding', 0.55, 0.8); fx('lei', 0.5);
  }

  // pedane in aria: le metti sotto i piedi saltando, servono per arrivare alla sua altezza (e spesso c'è una canna sopra)
  function nuovaPedana(b) {
    var basse = b.quota !== 'alta';
    if (b.quota === 'bassa' && Math.random() < 0.55) { b.prossimaPedana = 1.2; return; }
    var p = { x: W + 40, y: PEDANA_BASSA, w: 170 + Math.random() * 50 };
    g.pedane.push(p);
    if (Math.random() < 0.4) g.birreA.push({ x: p.x + p.w / 2, y: p.y - 34 });
    if (!basse) {                                         // in alto: una bassa per salire e una alta subito dopo
      var q = { x: p.x + p.w + 70, y: PEDANA_ALTA, w: 190 };
      g.pedane.push(q);
      if (Math.random() < 0.55) g.birreA.push({ x: q.x + q.w / 2, y: q.y - 34 });
    }
    b.prossimaPedana = basse ? 1.6 + Math.random() * 0.7 : 2.4 + Math.random() * 0.6;
  }
  // l'altezza della pedana su cui Marf atterra o sta (solo dall'alto: da sotto ci passi attraverso)
  function pedanaSotto(y0) {
    var m = g.marf, sopra = null;
    for (var i = 0; i < g.pedane.length; i++) {
      var p = g.pedane[i];
      if (MARF_X + 12 > p.x && MARF_X - 12 < p.x + p.w && y0 <= p.y + 1 && m.y >= p.y - 1 && (sopra === null || p.y < sopra)) sopra = p.y;
    }
    return sopra;
  }

  function aggiornaBoss(dt, dx) {
    if (g.vuoto > 0) g.vuoto -= dt;
    if (g.banner > 0) g.banner -= dt;
    if (g.bonusT > 0) g.bonusT -= dt;
    if (g.contro > 0) g.contro -= dt;
    if (g.siculo > 0) g.siculo -= dt;
    if (g.scritta && (g.scritta.t -= dt) <= 0) g.scritta = null;
    if (g.tiro != null) {
      if (puoTirare()) { var tPrima = g.tiro; g.tiro += dt; if (tPrima < TIRO_MAX && g.tiro >= TIRO_MAX) fx('ding-carica', 0.55); }   // carica piena: ding
      else g.tiro = null;
    }
    if (!g.boss) {
      if (g.metri >= g.prossimoBoss) nuovoBoss();
      return;
    }
    var b = g.boss, m = g.marf, hb = hitboxMarf();
    b.t += dt; if (b.ferita > 0) b.ferita -= dt; if (b.lampo > 0) b.lampo -= dt;
    b.tSfera = (b.tSfera || 0) + dt;
    var ritmo = Math.pow(0.9, b.liv - 1);
    if (g.avvisoFase > 0) g.avvisoFase -= dt;
    var quotaY = BOSS_Y + Math.sin(g.t * 1.7) * 22;
    if (b.fase === 'arrivo') {
      var u = Math.min(b.t / 1.6, 1), e = 1 - Math.pow(1 - u, 3);
      b.x = W + 200 + (BOSS_X - W - 200) * e; b.y = quotaY + (QUOTE.bassa - BOSS_Y) * e;
      if (u >= 1) { b.fase = 'lotta'; b.t = 0; }
    } else if (b.fase === 'lotta') {
      // non sta mai ferma: gira a otto attorno al suo posto, più svelta nelle fasi avanzate
      var px0 = b.x, dir = b.dietro ? 1 : -1;            // dir: verso dove vanno i suoi colpi
      b.tFase += dt;
      if (b.stordita > 0) b.stordita -= dt;
      if (b.calma > 0) b.calma -= dt;
      b.giro8 = (b.giro8 || 0) + dt * (0.7 + b.fn * 0.25);
      var tx, mira;
      if (b.dietro) { tx = 55 + Math.sin(b.giro8) * 22;   // ultima fase: più a sinistra, mezza fuori dallo schermo
        mira = 245 + Math.sin(b.giro8 * 2) * 8; }
      else { tx = BOSS_X - 20 + Math.sin(b.giro8) * 60; mira = QUOTE[b.quota] + Math.sin(b.giro8 * 2) * 10 + Math.sin(g.t * 1.7) * 5; }
      var kx = 3, ky = 5, libera = false;     // libera: la posizione la decide l'attacco, niente inseguimento morbido
      b.trema = 0; b.stira = 0; g.allarme = 0; b.ombra = null; b.oro = 0;
      if (b.schiaccia > 0) b.schiaccia -= dt * 2.5;
      // sottofasi: ogni tanto cambia altezza (quando non sta attaccando)
      if (!b.dietro) {
        b.tQuota -= dt;
        if (b.tQuota <= 0 && !b.az && !(b.rabbia > 0)) {
          var altre = ['bassa', 'media', 'alta'].filter(function (q) { return q !== b.quota; });
          b.quota = altre[Math.floor(Math.random() * altre.length)];
          b.tQuota = QUOTA_T[0] + Math.random() * QUOTA_T[1];
        }
        // canne e pedane durante la battaglia: le canne puoi tirarle o tenerle per il portafoglio
        b.prossimaPedana -= dt; if (b.prossimaPedana <= 0) nuovaPedana(b);
        b.prossimaCanna -= dt;
        if (b.prossimaCanna <= 0) {
          b.prossimaCanna = 3 + Math.random() * 1.5;
          g.birreA.push({ x: W + 30, y: TERRA - 40 - Math.random() * (b.quota === 'alta' ? 230 : 150) });
        }
      }
      // tre fasi (a 2/3 e 1/3 della vita): a ogni cambio si arrabbia, è invulnerabile per un po' e cambia attacchi
      var fase = b.hp > b.hpMax * 2 / 3 ? 1 : b.hp > b.hpMax / 3 ? 2 : 3;
      if (fase > b.fn && !(b.az && MOSSE[b.az.tipo])) {
        b.fn = fase; b.rabbia = RABBIA_T; b.az = null; g.laser = null; b.prossimo = 0.6; b.stordita = 0;
        b.tFase = 0; b.oroT = (fase === 3 ? 6 : 10) + Math.random() * 6;
        g.scuoti = 0.6; g.avvisoFase = 2; fx('strega', 0.65);
      }
      if (b.uscita) {
        // ultima fase: vola via in alto e ricompare dietro Marf
        libera = true; b.y -= 900 * dt;
        if (b.y < -170) {
          b.uscita = false; b.dietro = true; b.x = -230; b.y = 245; b.prossimo = 2.2; b.calma = 1.2;
          g.avvisoFase = 2; g.prossimo = Math.max(g.prossimo, 1.4); g.pedane.length = 0;
          fx('whoosh', 0.6, 0.6);
        }
      } else if (b.rabbia > 0) {
        // si alza, si schianta a terra e lascia delle ragazze accovacciate da saltare, poi torna su
        b.rabbia -= dt; var rt = RABBIA_T - b.rabbia;
        tx = BOSS_X; kx = 5;
        if (rt < 0.55) { mira = BOSS_Y - 60; b.trema = 1; }
        else if (rt < 1.6) { mira = TERRA - 75; b.schianto = true; }
        else mira = BOSS_Y;
        if (rt >= 0.8 && !b.schiantata) {
          b.schiantata = true; g.scuoti = 0.5; detriti(b.x); fx('mazzata', 0.7, 0.7); fx('tonfo', 0.6, 0.7); b.schiaccia = 1;
          polvere(b.x - 60, TERRA, 14, 2);
          // le ragazze compaiono da sotto di lei in poi (più lontane da Marf, così c'è tempo per vederle)
          [0, 420, 840].forEach(function (d) { g.ostacoli.push({ tipo: 'ragazza', t: TIPI.ragazza, x: BOSS_X + 100 + d, w: TIPI.ragazza.w, h: TIPI.ragazza.h, quante: 1 }); });
        }
        if (b.rabbia <= 0) { b.schiantata = false; b.schianto = false; if (b.fn === 3 && !b.dietro) b.uscita = true; }
      } else {
        if (b.stordita > 0 && !b.az && !b.dietro) { mira = QUOTE.bassa + 8; tx = BOSS_X; }   // stordita: scende giù, la prendi da terra
        if (!b.az && !(b.stordita > 0)) {
          b.prossimo -= dt;
          // da dietro aspetta che davanti a Marf non ci sia un ostacolo vicino: mai chiuso da due lati
          var sgombro = !b.dietro || !g.ostacoli.some(function (o) { return o.volo === undefined && o.x + o.w > MARF_X - 30 && o.x < MARF_X + 620; });
          if (b.prossimo <= 0 && sgombro) {
            var scelte = ATTACCHI[b.fn], tipo = scelte[Math.floor(Math.random() * scelte.length)];
            if (tipo === b.ultimo) tipo = scelte[Math.floor(Math.random() * scelte.length)];    // raramente due uguali di fila
            // da dietro, carica e laser alto si passano solo scivolando: partono solo se davanti non c'è nessun ostacolo
            // da saltare, nemmeno quello appena comparso a destra (sennò saresti chiuso da due lati)
            if (b.dietro && (tipo === 'carica' || tipo === 'laser') && g.ostacoli.some(function (o) { return o.volo === undefined && o.x + o.w > MARF_X - 30 && o.x < W + 120; }))
              tipo = Math.random() < 0.5 ? 'sputo' : 'raffica';
            // senza canne l'unico modo di farle male sono le sfere: se non ne sputa da un po', la prossima mossa è uno sputo
            if (b.tSfera > (g.munizioni > 0 ? SFERA_MAX_T : SFERA_MAX_T_VUOTO)) tipo = b.fn === 1 ? 'sputo' : 'raffica';
            if (!b.oroFatto[b.fn] && b.tFase > b.oroT) { tipo = 'oro'; b.oroFatto[b.fn] = true; }   // una volta per fase
            b.ultimo = tipo;
            b.az = { tipo: tipo, t: 0, fatti: 0, finiti: 0, avviso: CARICA_AVVISO,
              volte: (tipo === 'schianto' || tipo === 'carica') && b.fn >= 2 && Math.random() < 0.35 ? 2 : 1 };
            if (b.az.tipo === 'doppio') { b.az.tipo = 'laser'; b.az.dopo = 'basso'; }
            if (b.az.tipo === 'laserBasso') { b.az.tipo = 'laser'; b.az.basso = true; }
            allarme(b.az.tipo);
          }
        }
        var a = b.az;
        if (a) {
          a.t += dt;
          var colpi = { sputo: [0.5], raffica: [0.5, 0.95, 1.4], combo: [0.5] }[a.tipo], sp = SPECIALI[a.tipo];
          if (sp) {
            while (a.fatti < sp.t.length && a.t >= sp.t[a.fatti]) { speciale(a.tipo, a.fatti, b); a.fatti++; }
            if (a.t >= sp.fine) fineAzione(b, ritmo);
          } else if (colpi) {
            while (a.fatti < colpi.length && a.t >= colpi[a.fatti]) { sputa(b); a.fatti++; }
            if (a.tipo === 'combo' && a.t >= 0.7) { a.tipo = 'laser'; a.t = 0; }
            else if (a.t >= colpi[colpi.length - 1] + 0.3) fineAzione(b, ritmo);
          } else if (a.tipo === 'laser') {
            var ly = a.basso ? LASER_BASSO_Y : LASER_Y;
            mira = ly;
            if (a.t < 0.85) g.laser = { y: ly, carica: a.t / 0.85, dir: dir };
            else if (a.t < 1.25) { if (!g.laser || g.laser.carica < 2) fx('laser', 0.55, 0.8); g.laser = { y: ly, carica: 2, dir: dir }; }
            else {
              g.laser = null;
              if (a.dopo && a.t >= 1.3) { a.t = 0.25; a.basso = true; a.dopo = null; }     // doppio: subito dopo quello basso
              else if (a.t >= 1.5) fineAzione(b, ritmo);
            }
          } else if (a.tipo === 'carica') {
            // si tira indietro tremando, poi si lancia contro Marf ad altezza testa: si passa solo scivolando.
            // Esce dall'altra parte e rientra dal suo lato; a volte ricarica subito.
            mira = CARICA_Y; ky = 9;
            if (!a.corsa) {
              tx = dir < 0 ? W - 90 : 0; kx = 6; b.trema = 1; g.allarme = Math.min(1, a.t / a.avviso);
              if (a.t >= a.avviso) { a.corsa = true; a.preso = false; fx('whoosh', 0.6, 0.8); g.scuoti = 0.2; }
            } else if (!a.fuori) {
              libera = true; b.stira = 1;
              b.x += dir * CARICA_V * dt; b.y += (mira - b.y) * Math.min(1, dt * ky);
              if (!a.preso && tocca(hb, boxBoss(b))) { a.preso = true; colpito({ tipo: 'boss' }); }
              if (dir < 0 ? b.x < -180 : b.x > W + 180) a.fuori = 0.001;
            } else {
              libera = true; a.fuori += dt;
              if (a.fuori > 0.35) {
                b.x = dir < 0 ? W + 180 : -200;
                if (--a.volte > 0) { a.corsa = false; a.fuori = 0; a.t = 0; a.avviso = 0.55; b.y = CARICA_Y; }
                else { b.y = dir < 0 ? 40 : 245; fineAzione(b, ritmo); }         // e rientra al suo posto
              }
            }
          } else if (a.tipo === 'schianto') {
            // salta fuori dallo schermo in alto, l'ombra dice dove cade, si schianta e manda un'onda a terra verso Marf (si salta).
            // Poi resta stordita un po': doppio danno, e da terra la prendi
            if (a.bx == null) a.bx = 520 + Math.random() * 140;
            if (a.t < 0.5) { tx = a.bx; mira = -170; kx = 5; ky = 7; b.ombra = a.bx; }
            else if (!a.giu) {
              libera = true; b.x = a.bx; b.y = Math.min(b.y, -170); b.ombra = a.bx;
              if (a.t > 0.85) { a.giu = true; b.vy = 300; }
            } else if (a.terra == null) {
              libera = true; b.ombra = a.bx; b.vy += 5200 * dt; b.y += b.vy * dt;
              if (b.y >= TERRA - 112) {
                b.y = TERRA - 112; a.terra = a.t; b.schiaccia = 1; g.scuoti = 0.45;
                polvere(b.x - 90, TERRA, 10, 2); polvere(b.x + 90, TERRA, 10, 2); detriti(b.x);
                g.speciali.push({ tipo: 'onda', x: b.x - 110, s: 30 });
                fx('tonfo', 0.6, 0.9);
                if (a.volte <= 1) b.stordita = STORDITA_T;
              }
            } else {
              libera = true;
              if (a.t - a.terra > (a.volte > 1 ? 0.55 : STORDITA_T)) {
                if (--a.volte > 0) { a.t = 0; a.giu = false; a.terra = null; a.bx = 480 + Math.random() * 180; }
                else fineAzione(b, ritmo);
              }
            }
          } else if (a.tipo === 'oro') {
            // attacco d'oro: si illumina, poi lancia la sequenza (bassi da saltare, alti da scivolarci sotto)
            var seq = ORO[b.fn], passo = dir < 0 ? 0.6 : 0.75;
            b.oro = 1; if (a.t < 0.9) b.trema = 1;
            while (a.fatti < seq.length && a.t >= 0.9 + a.fatti * passo) {
              g.speciali.push({ tipo: 'oro', alto: seq[a.fatti] === 'alto', x: dir < 0 ? b.x - 100 : -60, dir: dir, v: dir < 0 ? 650 : 430, az: a });
              fx('disco', 0.45, seq[a.fatti] === 'alto' ? 1.2 : 0.95); a.fatti++;
            }
            if (a.fatti >= seq.length && a.finiti >= seq.length) fineAzione(b, ritmo);
            else if (a.t > 8) fineAzione(b, ritmo);
          }
        }
      }
      // ultima fase: gli ostacoli che le arrivano addosso le fanno male (è lei che ti insegue)
      if (b.dietro && !b.uscita) {
        for (var oi = g.ostacoli.length - 1; oi >= 0; oi--) {
          var ob = g.ostacoli[oi]; if (ob.volo !== undefined) continue;
          if (ob.x < b.x + 70) {
            g.ostacoli.splice(oi, 1); polvere(ob.x + ob.w / 2, TERRA, 8, 2);
            g.scuoti = Math.max(g.scuoti, 0.15); feriscBoss(DANNO_OSTACOLO, b.x + 50, b.y + 30, true);
            if (b.fase !== 'lotta') break;
          }
        }
      }
      if (!libera) {
        b.x += (tx - b.x) * Math.min(1, dt * kx);
        b.y += (mira - b.y) * Math.min(1, dt * (g.laser || b.schianto ? 12 : ky));
      }
      b.vx = (b.vx || 0) + ((b.x - px0) / Math.max(dt, 0.001) - (b.vx || 0)) * Math.min(1, dt * 10);
      // il laser: in alto si passa scivolando, in basso saltando
      if (g.laser && g.laser.carica >= 2) {
        var occhioX = b.x + g.laser.dir * BOSS_H * 0.18;
        var fascia = g.laser.dir < 0 ? { x: 0, w: occhioX } : { x: occhioX, w: W - occhioX };
        if (tocca(hb, { x: fascia.x, y: g.laser.y - 8, w: fascia.w, h: 16 })) colpito({ tipo: 'laser' });
      }
    } else if (b.fase === 'sconfitta') {
      if (b.t > 0.9 && !b.volo) { b.volo = true; b.x0 = b.x; b.y0 = b.y; }
      if (b.volo) {
        var k = (b.t - 0.9) / 1.4;
        if (k >= 1 && !b.ding) { b.ding = true; fx('tonfo', 0.5, 0.8); }
        if (k >= 1.5) fineBoss();
      }
    }
    // sfere: cadono dalla bocca, rimbalzano e rotolano verso Marf; scivolandoci sopra tornano indietro
    for (var i = g.sfere.length - 1; i >= 0; i--) {
      var s = g.sfere[i];
      if (s.ritorno) {
        if (g.boss && g.boss.fase === 'lotta' && !bossFuori(b)) {     // un filo di guida verso la testa
          var ddx = b.x - s.x, ddy = b.y - s.y, dd = Math.hypot(ddx, ddy) || 1;
          s.vx += (ddx / dd * 1100 - s.vx) * Math.min(1, dt * 6); s.vy += (ddy / dd * 1100 - s.vy) * Math.min(1, dt * 6);
          if (dd < BOSS_H * 0.38) { feriscBoss(DANNO_SFERA, s.x, s.y); g.sfere.splice(i, 1); continue; }
        }
        s.x += s.vx * dt; s.y += s.vy * dt;
      } else {
        s.vy += 1500 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
        if (s.y > TERRA - s.r) { s.y = TERRA - s.r; s.vy = Math.abs(s.vy) > 200 ? -Math.abs(s.vy) * 0.35 : 0; s.vx = s.dir > 0 ? 270 : -(g.vel * 0.9 + 120); }
        if (!s.via && !s.preso && tocca(hb, { x: s.x - s.r + 4, y: s.y - s.r + 4, w: s.r * 2 - 8, h: s.r * 2 - 8 })) {
          if (m.giu && m.aTerra) {
            s.ritorno = true; s.vx = s.dir > 0 ? -700 : 700; s.vy = -500;
            fx('parata', 0.5, 1.2);
          } else { colpito(s); s.via = true; }
        }
      }
      s.giro += dt * 9; if (s.via) s.svanisce = (s.svanisce || 0) + dt;
      if (s.x < -260 || s.x > W + 120 || s.y < -80 || s.svanisce > 0.25) g.sfere.splice(i, 1);
    }
    aggiornaSpeciali(dt, dx, hb);
  }
  // canne lanciate (sempre, non solo col boss): volano dritte. Colpiscono i supplì dell'attacco romano, gli ostacoli umani e il boss
  var UMANI = { ragazza: 1, juve: 1, lazio: 1, carabiniere: 1, sgabello: 1 };
  function aggiornaLanci(dt) {
    for (var j = g.lanci.length - 1; j >= 0; j--) {
      var c = g.lanci[j];
      c.x += c.vx * dt;
      if (bersaglio(c) || c.x > W + 80) g.lanci.splice(j, 1);
    }
  }
  function bersaglio(c) {
    for (var i = 0; i < g.speciali.length; i++) {          // supplì: torna indietro verso di lei come arancino
      var o = g.speciali[i];
      if (o.tipo !== 'oro' || o.rimandato || o.preso) continue;
      var bo = boxSpeciale(o);
      if (c.x + 16 >= bo.x && c.x - 16 <= bo.x + bo.w && c.y >= bo.y - 12 && c.y <= bo.y + bo.h + 12) { rimanda(o); return true; }
    }
    for (var k = 0; k < g.ostacoli.length; k++) {          // ostacoli umani: volano via; il carabiniere no, e tu perdi una vita
      var ob = g.ostacoli[k];
      if (ob.preso || ob.volo !== undefined || !UMANI[ob.tipo]) continue;
      var bx = boxOstacolo(ob);
      if (c.x + 18 >= bx.x && c.x - 18 <= bx.x + bx.w && c.y >= bx.y - 6 && c.y <= bx.y + bx.h + 6) {
        if (ob.tipo === 'carabiniere') oltraggio(); else abbatti(ob, c);
        return true;
      }
    }
    var b = g.boss;
    if (b && b.fase === 'lotta' && !b.dietro && !bossFuori(b) &&
        Math.abs(c.y - b.y) < (c.sup ? 95 : 80) && c.x > b.x - 90 && c.x < b.x + 90) { feriscBoss(c.danno, c.x, c.y); evento('colpoBoss', 1); return true; }
    return false;
  }
  function rimanda(o) {
    var bo = boxSpeciale(o);
    o.rimandato = true; o.y = bo.y + bo.h / 2; o.vx = -o.dir * 900; o.vy = -200;   // contrattacco siculo: il supplì diventa un arancino
    g.siculo = 1.8;
    if (!o.finito) { o.finito = true; o.az.finiti++; }
    stelline(o.x, o.y); fx('parata', 0.55);
  }
  function abbatti(o, c) {
    o.preso = true; o.volo = 0; o.vx0 = o.x + o.w / 2;
    if (o.tipo === 'juve' || o.tipo === 'lazio' || o.tipo === 'sgabello') evento('abbatti', 1);
    stelline(c.x, c.y); g.scuoti = Math.max(g.scuoti, 0.12);
    fx('calcio', 0.6); setTimeout(function () { fx(o.tipo === 'ragazza' ? 'lei' : 'uomo', 0.45, 1.1); }, 60);
  }
  function oltraggio() {
    var m = g.marf;
    g.colpi += 1; m.botta = 1.1; g.scuoti = 0.3; g.scritta = { testo: 'OLTRAGGIO!', t: 1.6 }; eventoTrofei('oltraggio'); g.ultimoColpoM = g.metri;
    g.distacco = Math.max(g.distacco - 85, 25);
    fx('errore', 0.55); fx('pugno', 0.55);
    if (g.colpi < 3) voceMarf('danno');
  }
  function sputa(b) {
    b.tSfera = 0; var d = b.dietro ? 1 : -1;
    g.sfere.push({ x: b.x + d * BOSS_H * 0.13, y: b.y + BOSS_H * 0.22, vx: d * (d > 0 ? 200 : 260 + Math.random() * 80), vy: -260, r: 16, giro: 0, dir: d });
    fx('sputo', 0.5, 1.1);
  }
  // attacchi speciali. Grafica neutra (blocchi grigi) finché non arrivano gli asset di Leo: NEUTRO dice le misure
  var NEUTRO = { pioggia: 44, boomerang: 34, muro: 40 };
  function speciale(tipo, i, b) {
    if (tipo === 'pioggia') {           // tre oggetti cadono dal cielo davanti a Marf: l'ombra a terra dice dove; poi restano a terra da saltare
      for (var k = 0; k < 3; k++) g.speciali.push({ tipo: tipo, x: W + 200 + k * 260, y: -60 - k * 40, vy: 0, s: NEUTRO.pioggia, terra: false });
      fx('whoosh', 0.5, 0.75);
    } else if (tipo === 'boomerang') {  // passa ad altezza testa (scivola), esce a sinistra e torna basso da dietro (salta)
      g.speciali.push({ tipo: tipo, x: b.x - 110, y: LASER_Y, vx: -720, s: NEUTRO.boomerang, giro: 0, ritorno: 0 });
      fx('swish', 0.55, 0.8);
    } else if (tipo === 'muro') {       // muri alternati: alto (scivola), basso (salta), alto
      var alto = i !== 1;
      g.speciali.push({ tipo: tipo, x: W + 30, y0: alto ? TERRA - 230 : TERRA - 46, y1: alto ? TERRA - 47 : TERRA, s: NEUTRO.muro });
      fx('tonfo', 0.55, alto ? 1 : 0.75);
    }
  }
  function boxSpeciale(o) {
    if (o.tipo === 'muro') return { x: o.x, y: o.y0, w: o.s, h: o.y1 - o.y0 };
    if (o.tipo === 'onda') return { x: o.x - 13, y: TERRA - 30, w: 26, h: 30 };
    if (o.tipo === 'boomerang') return { x: o.x - 32, y: o.y - 14, w: 64, h: 28 };   // il pappagallo: lungo e basso
    if (o.tipo === 'oro') return o.alto ? { x: o.x - 30, y: TERRA - 112, w: 60, h: 52 } : { x: o.x - 15, y: TERRA - 30, w: 30, h: 30 };
    return { x: o.x - o.s / 2 + 3, y: o.y - o.s / 2 + 3, w: o.s - 6, h: o.s - 6 };
  }
  function aggiornaSpeciali(dt, dx, hb) {
    for (var i = g.speciali.length - 1; i >= 0; i--) {
      var o = g.speciali[i];
      if (o.tipo === 'pioggia') {
        o.x -= dx;
        if (!o.terra) { o.vy += 1500 * dt; o.y += o.vy * dt; if (o.y >= TERRA - o.s / 2) { o.y = TERRA - o.s / 2; o.terra = true; g.scuoti = Math.max(g.scuoti, 0.12); polvere(o.x, TERRA, 5, 1); } }
      } else if (o.tipo === 'boomerang') {
        o.giro += dt * 14;
        if (o.ritorno > 0) { o.ritorno -= dt; if (o.ritorno <= 0) { o.x = -60; o.y = TERRA - 18; o.vx = 640; } continue; }
        o.x += o.vx * dt;
        if (o.vx < 0 && o.x < -70) { o.ritorno = 0.7; o.avviso = 0.7; }
      } else if (o.tipo === 'onda') o.x -= dx + 300 * dt;
      else if (o.tipo === 'oro' && o.rimandato) {            // rimandato con una canna: torna da lei e la stordisce
        o.giro = (o.giro || 0) + dt * 16;
        var bb = g.boss;
        if (bb && bb.fase === 'lotta' && !bossFuori(bb)) {
          var ddx = bb.x - o.x, ddy = bb.y - o.y, dd = Math.hypot(ddx, ddy) || 1;
          o.vx += (ddx / dd * 1100 - o.vx) * Math.min(1, dt * 6); o.vy += (ddy / dd * 1100 - o.vy) * Math.min(1, dt * 6);
          if (dd < BOSS_H * 0.38) { stordisci(bb, o.x, o.y); g.speciali.splice(i, 1); continue; }
        }
        o.x += o.vx * dt; o.y += o.vy * dt;
        if (o.y < -80 || o.y > H + 80) { g.speciali.splice(i, 1); continue; }
      }
      else if (o.tipo === 'oro') {
        o.x += o.dir * o.v * dt; o.giro = (o.giro || 0) + dt * 12;
        if (!o.finito && (o.dir < 0 ? o.x < MARF_X - 60 : o.x > MARF_X + 60)) { o.finito = true; o.az.finiti++; }
      }
      else o.x -= dx + 120 * dt;
      if (o.x < -120 || o.x > W + 160) {
        if (o.tipo === 'oro' && !o.finito) { o.finito = true; o.az.finiti++; }
        g.speciali.splice(i, 1); continue;
      }
      if (!o.preso && !o.rimandato && tocca(hb, boxSpeciale(o))) { o.preso = true; colpito({ tipo: 'speciale' }); }
    }
  }
  // onda d'urto dello schianto: la strada stessa si gonfia e corre verso Marf (colonne della striscia alzate e stirate)
  function disegnaOnde() {
    if (!g.speciali || !pronta(SF.strada)) return;
    var img = SF.strada, sw = Math.round(img.naturalWidth * SF_S), sh = img.naturalHeight * SF_S, k = img.naturalWidth / sw;
    for (var i = 0; i < g.speciali.length; i++) {
      var o = g.speciali[i];
      if (o.tipo !== 'onda') continue;
      var R = 54, A = 34 + Math.sin(g.t * 40) * 2;
      for (var X = Math.floor(o.x - R); X < o.x + R; X += 2) {
        var u = (X - o.x) / R, d = A * Math.pow(Math.cos(u * Math.PI / 2), 2);
        if (d < 0.6) continue;
        var tu = ((X + scorrimento) % sw + sw) % sw, cw = Math.min(2, sw - tu);
        ctx.drawImage(img, tu * k, 0, cw * k, img.naturalHeight, X, STRADA_Y - d, 2.4, sh + d);
        // il fronte che arriva verso Marf è in ombra, la cresta prende luce
        var pend = -Math.sin(u * Math.PI) * Math.PI / 2;
        ctx.fillStyle = pend > 0 ? 'rgba(0,0,0,' + (0.32 * pend).toFixed(3) + ')' : 'rgba(255,255,255,' + (0.12 * -pend).toFixed(3) + ')';
        ctx.fillRect(X, STRADA_Y - d, 2.4, d + 16);
      }
    }
  }
  function disegnaSpeciali() {
    if (!g.speciali) return;
    ctx.save();
    for (var i = 0; i < g.speciali.length; i++) {
      var o = g.speciali[i];
      if (o.tipo === 'pioggia' && !o.terra) {          // ombra che si allarga mentre cade
        var k = Math.max(0, Math.min(1, (o.y + 60) / (TERRA + 60)));
        ctx.fillStyle = 'rgba(0,0,0,' + (0.15 + 0.3 * k) + ')';
        ctx.beginPath(); ctx.ellipse(o.x, TERRA - 2, o.s * (0.3 + 0.4 * k), 5, 0, 0, TAU); ctx.fill();
        if (pronta(FXI.mirino)) { var pm = o.s * (1.2 + 0.6 * k); ctx.save(); ctx.globalAlpha = 0.5 + 0.4 * k; ctx.translate(o.x, TERRA - 2); ctx.scale(1, 0.26);
          ctx.drawImage(FXI.mirino, -pm / 2, -pm / 2, pm, pm); ctx.restore(); }
      }
      if (o.tipo === 'boomerang' && o.ritorno > 0) {   // avviso: torna da dietro, in basso
        if (pronta(FXI.esclama)) { icona('esclama', 30, TERRA - 26, 44); icona('esclama', 58, TERRA - 26, 44); }
        else {
          ctx.globalAlpha = Math.sin(g.t * 30) > 0 ? 1 : 0.4;
          ctx.fillStyle = '#ff3a6e'; ctx.font = 'italic 700 35px "Chakra Petch", sans-serif'; ctx.textAlign = 'left';
          ctx.fillText('!!', 14, TERRA - 8); ctx.globalAlpha = 1;
        }
        continue;
      }
      if (o.tipo === 'onda') continue;                 // l'onda d'urto è una deformazione della strada: disegnaOnde()
      if (o.tipo === 'oro') {                          // attacco romano: supplì basso (salta, rotola) o alto (scivola); rimandato = arancino
        ctx.save();
        var bb = boxSpeciale(o), cx = o.rimandato ? o.x : bb.x + bb.w / 2, cy = o.rimandato ? o.y : bb.y + bb.h / 2;
        var al = ctx.createRadialGradient(cx, cy, 4, cx, cy, 48);
        al.addColorStop(0, 'rgba(255,170,60,.6)'); al.addColorStop(1, 'rgba(255,170,60,0)');
        ctx.fillStyle = al; ctx.fillRect(cx - 48, cy - 48, 96, 96);
        ctx.translate(cx, cy);
        var cibo = o.rimandato ? OGG.arancino : OGG.suppli;
        if (pronta(cibo)) {
          if (o.rimandato) {                           // arancino: la punta va dove vola (verso di lei)
            var ah = 58, aw = ah * cibo.naturalWidth / cibo.naturalHeight;
            ctx.rotate(Math.atan2(o.vy || 0, o.vx || 1) + Math.PI / 2);
            ctx.drawImage(cache(cibo, aw, ah), -aw / 2, -ah * 0.45, aw, ah);
          } else {
            var sw = o.alto ? 70 : 46, sh = sw * cibo.naturalHeight / cibo.naturalWidth;
            if (o.alto) ctx.rotate(Math.sin(g.t * 9 + o.x * 0.02) * 0.12);   // in volo: ondeggia
            else ctx.rotate(o.dir * o.giro);                                  // a terra: rotola
            if (o.dir > 0) ctx.scale(-1, 1);
            ctx.drawImage(cache(cibo, sw, sh), -sw / 2, -sh / 2, sw, sh);
          }
          ctx.restore(); continue;
        }
        if (o.alto) {
          ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(0, 0, 33, 15, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = '#e4a01c'; ctx.beginPath(); ctx.ellipse(0, 0, 32, 14, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.ellipse(-4, -3, 22, 7, 0, 0, TAU); ctx.fill();
        } else {
          ctx.rotate(o.giro);
          ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(0, 0, 17, 0, TAU); ctx.fill();
          ctx.fillStyle = '#e4a01c'; ctx.beginPath(); ctx.arc(0, 0, 16, 0, TAU); ctx.fill();
          ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 10, 0, 4); ctx.stroke();
        }
        ctx.restore(); continue;
      }
      ctx.fillStyle = '#000';
      if (o.tipo === 'muro' && pronta(OGG['quattro-quadri'])) {    // muro = 4 di quadri: in alto sospeso, in basso piantato nell'asfalto
        var cq = OGG['quattro-quadri'], alt = Math.max(o.y1 - o.y0, 183), lw = o.s * 1.2, lx = o.x - (lw - o.s) / 2;
        ctx.save();
        if (o.y1 >= TERRA - 1) { ctx.beginPath(); ctx.rect(lx - 10, o.y0 - 10, lw + 20, TERRA - o.y0 + 10); ctx.clip(); }
        ctx.drawImage(cache(cq, lw, alt), lx, o.y0, lw, alt);
        ctx.restore();
        continue;
      }
      if (o.tipo === 'muro') {
        ctx.fillRect(o.x - 1, o.y0 - 1, o.s + 2, o.y1 - o.y0 + 2);
        for (var y = o.y0; y < o.y1 - 1; y += o.s) {
          ctx.fillStyle = '#9a9aa4'; ctx.fillRect(o.x, y, o.s, Math.min(o.s, o.y1 - y) - 1);
          ctx.fillStyle = '#c4c4cc'; ctx.fillRect(o.x + 3, y + 3, o.s - 6, 4);
        }
        continue;
      }
      if (o.tipo === 'boomerang' && pronta(OGG.pappagallo)) {    // boomerang = pappagallo di Leo: in picchiata, girato verso dove vola
        var pp = OGG.pappagallo, pw = 112, ph = pw * pp.naturalHeight / pp.naturalWidth;
        ctx.save(); ctx.translate(o.x, o.y + Math.sin(g.t * 18) * 2);
        if (o.vx < 0) ctx.scale(-1, 1);
        ctx.rotate(-0.42); ctx.scale(1, 1 + Math.sin(g.t * 26) * 0.05);
        ctx.drawImage(cache(pp, pw, ph), -pw * 0.55, -ph * 0.5, pw, ph);
        ctx.restore(); continue;
      }
      ctx.save(); ctx.translate(o.x, o.y); if (o.giro) ctx.rotate(o.giro);
      var h = o.s / 2;
      ctx.fillRect(-h - 1, -h - 1, o.s + 2, o.s + 2);
      ctx.fillStyle = '#9a9aa4'; ctx.fillRect(-h, -h, o.s, o.s);
      ctx.fillStyle = '#c4c4cc'; ctx.fillRect(-h + 3, -h + 3, o.s - 6, 5);
      ctx.restore();
    }
    ctx.restore();
  }
  // pedane: biscotti (blocchi neutri finché l'immagine non è carica)
  function disegnaPedane() {
    if (!g.pedane || !g.pedane.length) return;
    ctx.save();
    for (var i = 0; i < g.pedane.length; i++) {
      var p = g.pedane[i];
      if (pronta(OGG.biscotto)) {                       // pedana = biscotto di Leo, coricato: si sta in piedi a metà della faccia di sopra
        var bk = OGG.biscotto, bh = p.w * bk.naturalHeight / bk.naturalWidth;
        ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.beginPath(); ctx.ellipse(p.x + p.w / 2, p.y + bh * 0.85, p.w * 0.42, 6, 0, 0, TAU); ctx.fill();
        ctx.drawImage(cache(bk, p.w, bh), p.x, p.y - bh * 0.3, p.w, bh);
        continue;
      }
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(p.x + 8, p.y + 22, p.w - 16, 6);
      ctx.fillStyle = '#000'; ctx.fillRect(p.x - 1, p.y - 1, p.w + 2, 18);
      ctx.fillStyle = '#5a5a66'; ctx.fillRect(p.x, p.y, p.w, 16);
      ctx.fillStyle = '#9a9aa4'; ctx.fillRect(p.x, p.y, p.w, 4);
      ctx.fillStyle = 'rgba(255,92,138,.75)'; ctx.fillRect(p.x + 4, p.y + 12, p.w - 8, 2);
    }
    ctx.restore();
  }
  function fineAzione(b, ritmo) {
    b.az = null; g.laser = null;
    var pausa = PAUSE[b.fn];
    b.prossimo = (pausa[0] + Math.random() * pausa[1]) * ritmo;
    if (b.dietro) b.calma = 0.8;
  }
  function fineBoss() {
    g.bonusT = 2.2;
    g.boss = null; g.sfere = []; g.lanci = []; g.speciali = []; g.laser = null; g.allarme = 0; g.tiro = null; g.super = 0;
    g.colpi = Math.min(g.colpi, 0);            // battuta: vita piena
    g.livelloBoss++; g.prossimoBoss += BOSS_OGNI;
    rallenta(VEL_BOSS);                        // dopo il boss si riparte molto più piano
    g.prossimoPalazzo = Math.max(g.prossimoPalazzo, g.metri + 700);
    g.prossimoJet = Math.max(g.prossimoJet, g.metri + 600);
    g.prossimo = 1; g.prossimaBirra = 1.5;
    suona('gioco');
  }
  function disegnaBoss() {
    var b = g.boss; if (!b) return;
    var faccia = b.fase === 'sconfitta' ? 'sconfitta' : b.rabbia > 0 || (b.az && (b.az.tipo !== 'laser' || b.az.t < 1.3)) ? 'attacco' : 'base';
    var img = BOSS_IMG[faccia]; if (!pronta(img)) return;
    var h = BOSS_H, w = h * img.naturalWidth / img.naturalHeight, x = b.x, y = b.y, rot = 0, sc = 1;
    var verso = b.dietro ? -1 : 1, dir = -verso;       // da dietro guarda a destra (immagine specchiata)
    if (b.fase === 'sconfitta') {
      if (b.volo) {
        var k = Math.min((b.t - 0.9) / 1.4, 1), e = 1 - Math.pow(1 - k, 2.2);
        x = b.x0 + e * 260; y = b.y0 - e * 320; rot = (b.t - 0.9) * 11; sc = 1 - e * 0.95;
        if (k >= 1) { disegnaLuccichio(x, y, (b.t - 2.3) / 0.5); return; }
      } else { x += (Math.random() - .5) * 10; y += (Math.random() - .5) * 8; }
    } else if (b.ferita > 0) { x -= dir * b.ferita * 30; }     // colpita: un colpo all'indietro
    // animazione stile cartone: respira, si piega nella direzione in cui va, si stira quando carica, si schiaccia quando cade
    var sx = 1, sy = 1;
    if (b.fase !== 'sconfitta') {
      var resp = Math.sin(g.t * 5) * 0.035; sx = 1 + resp; sy = 1 - resp;
      rot = Math.max(-0.3, Math.min(0.3, (b.vx || 0) / 4000));
      if (b.stira) { sx = 1.18; sy = 0.85; }
      if (b.schiaccia > 0) { sx += 0.3 * b.schiaccia; sy -= 0.25 * b.schiaccia; y += h / 2 * (1 - sy); }
      if (b.trema) { x += (Math.random() - .5) * 9; y += (Math.random() - .5) * 6; }
      if (b.stordita > 0) rot += Math.sin(g.t * 9) * 0.12;
      if (b.ombra != null) {                         // ombra a terra dove sta per cadere
        var ko = Math.max(0, Math.min(1, (b.y + 200) / 450));
        var ro = 70 + 50 * ko + Math.sin(g.t * 20) * 4;
        ctx.fillStyle = 'rgba(0,0,0,' + (0.4 + 0.3 * ko) + ')';
        ctx.beginPath(); ctx.ellipse(b.ombra, TERRA - 2, ro, 11, 0, 0, TAU); ctx.fill();
        if (pronta(FXI.mirino)) {                    // mirino schiacciato in prospettiva sul punto d'impatto
          var mr = (ro + 14) * 2;
          ctx.save(); ctx.globalAlpha = 0.65 + 0.35 * Math.sin(g.t * 25); ctx.translate(b.ombra, TERRA - 2); ctx.scale(1, 0.24);
          ctx.drawImage(FXI.mirino, -mr / 2, -mr / 2, mr, mr); ctx.restore();
        } else {
          ctx.strokeStyle = 'rgba(255,58,110,' + (0.5 + 0.4 * Math.sin(g.t * 25)) + ')'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.ellipse(b.ombra, TERRA - 2, ro + 8, 15, 0, 0, TAU); ctx.stroke();
        }
      }
      if (b.stira) {                                 // scia di copie mentre si lancia
        for (var gi = 3; gi >= 1; gi--) {
          ctx.save(); ctx.globalAlpha = 0.22 / gi; ctx.translate(x - dir * gi * 70, y); ctx.rotate(rot); ctx.scale(sx * verso, sy);
          ctx.drawImage(cache(img, w, h), -w / 2, -h / 2, w, h); ctx.restore();
        }
      }
    }
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc * sx * verso, sc * sy);
    // alone dietro la testa: viola, rosso quando attacca, oro per l'attacco d'oro
    var alone = ctx.createRadialGradient(0, 0, h * 0.2, 0, 0, h * 0.62);
    alone.addColorStop(0, b.oro ? 'rgba(255,200,60,.85)' : b.rabbia > 0 ? 'rgba(255,30,30,.75)' : faccia === 'attacco' ? 'rgba(255,60,60,.45)' : 'rgba(150,60,200,.35)'); alone.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = alone; ctx.beginPath(); ctx.arc(0, 0, h * 0.62, 0, TAU); ctx.fill();
    conContorno(img, -w / 2, -h / 2, w, h);
    if (b.lampo > 0) { ctx.globalAlpha = b.lampo / 0.15 * 0.7; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(cache(img, w, h), -w / 2, -h / 2, w, h); }
    ctx.restore();
    if (b.stordita > 0 && b.fase === 'lotta') {      // stordita: stelline che girano sopra la testa e "×2"
      for (var si = 0; si < 4; si++) {
        var an = g.t * 5 + si * TAU / 4, rs = 9;
        ctx.save(); ctx.translate(x + Math.cos(an) * 70, y - h * 0.42 + Math.sin(an) * 14); ctx.rotate(an);
        ctx.drawImage(STELLA, -rs, -rs, rs * 2, rs * 2); ctx.restore();
      }
      ctx.save(); ctx.textAlign = 'center'; ctx.font = 'italic 700 31px "Chakra Petch", sans-serif';
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(27,21,48,.8)'; ctx.strokeText('×2', x, y - h * 0.5 - 14);
      ctx.fillStyle = '#e4b33c'; ctx.fillText('×2', x, y - h * 0.5 - 14); ctx.restore();
    }
  }
  function disegnaLuccichio(x, y, k) {
    if (k <= 0 || k >= 1) return;
    var r = 8 + Math.sin(k * Math.PI) * 18;
    ctx.save(); ctx.globalAlpha = 1 - k * k; ctx.translate(x, y); ctx.rotate(k * 2);
    ctx.drawImage(STELLA, -r, -r, r * 2, r * 2); ctx.restore();
  }
  function disegnaColpiBoss() {
    if (!g.sfere) return;
    for (var i = 0; i < g.sfere.length; i++) {
      var s = g.sfere[i], oro = s.ritorno;
      ctx.save(); if (s.svanisce) ctx.globalAlpha = Math.max(0, 1 - s.svanisce / 0.25);
      for (var t = 3; t >= 1; t--) {                 // scia
        ctx.globalAlpha *= 0.85;
        ctx.fillStyle = oro ? 'rgba(255,214,90,.25)' : 'rgba(255,120,30,.22)';
        ctx.beginPath(); ctx.arc(s.x - s.vx * 0.012 * t, s.y - s.vy * 0.012 * t, s.r * (1 - t * 0.15), 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = s.svanisce ? Math.max(0, 1 - s.svanisce / 0.25) : 1;
      if (pronta(OGG['super-santos'])) {              // la sfera è un Super Santos che rotola; rimandato indietro si accende d'oro
        if (oro) {
          var al = ctx.createRadialGradient(s.x, s.y, s.r * 0.6, s.x, s.y, s.r * 2);
          al.addColorStop(0, 'rgba(255,214,90,.75)'); al.addColorStop(1, 'rgba(255,214,90,0)');
          ctx.fillStyle = al; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 2, 0, TAU); ctx.fill();
        }
        ctx.translate(s.x, s.y); ctx.rotate(s.giro * 2.2);
        ctx.drawImage(cache(OGG['super-santos'], s.r * 2.3, s.r * 2.3), -s.r * 1.15, -s.r * 1.15, s.r * 2.3, s.r * 2.3);
      } else {
        var gr = ctx.createRadialGradient(s.x - 4, s.y - 5, 2, s.x, s.y, s.r);
        gr.addColorStop(0, '#fff'); gr.addColorStop(0.35, oro ? '#ffe27a' : '#ff8ad8'); gr.addColorStop(1, oro ? '#e4a01c' : '#b0157a');
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r + BORDO, 0, TAU); ctx.fill();
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill();
      }
      ctx.restore();
    }
    // canne lanciate: dritte come pugnali, la brace davanti; più carica = più grande, la super è dorata
    for (var j = 0; j < g.lanci.length; j++) {
      var c = g.lanci[j];
      var IC = imgCanna();
      if (!pronta(IC)) break;
      var sc = c.sup ? 1.9 : 1 + 0.45 * c.k, cw = 46 * sc, ch = cw * IC.naturalHeight / IC.naturalWidth;
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.4 * c.k;                              // scia
      var sg = ctx.createLinearGradient(c.x - 90 * sc, 0, c.x, 0);
      sg.addColorStop(0, 'rgba(255,140,60,0)'); sg.addColorStop(1, c.sup ? 'rgba(255,214,90,.9)' : 'rgba(255,140,60,.8)');
      ctx.fillStyle = sg; ctx.fillRect(c.x - 90 * sc, c.y - 2 - 2 * sc, 90 * sc, 4 + 4 * sc);
      ctx.globalAlpha = 1;
      if (c.sup) { ctx.drawImage(BAGLIORE, c.x - 60, c.y - 60, 120, 120); }
      ctx.translate(c.x, c.y); ctx.rotate(0.58);                       // la canna è disegnata in diagonale: così sta orizzontale
      ctx.drawImage(cache(IC, cw, ch), -cw / 2, -ch / 2, cw, ch);
      ctx.restore();
    }
  }
  // carica del tiro: barretta sopra Marf; piena diventa oro, con la super pronta lampeggia
  function disegnaTiro() {
    if (g.tiro == null || stato !== 'gioco') return;
    var k = Math.min(g.tiro / TIRO_MAX, 1), m = g.marf, x = MARF_X - 24, y = m.y - 112;
    ctx.save();
    ctx.fillStyle = 'rgba(10,10,14,.7)'; obliquo(x - 2, y - 2, 52, 10, 4); ctx.fill();
    var pieno = k >= 1, sup = pieno && g.super >= 1;
    ctx.fillStyle = sup ? (Math.sin(g.t * 30) > 0 ? '#fff' : '#e4b33c') : pieno ? '#e4b33c' : '#ff8a3c';
    obliquo(x, y, 48 * k, 6, 3); ctx.fill();
    if (sup) {
      ctx.textAlign = 'center'; ctx.font = 'italic 700 18px "Chakra Petch", sans-serif'; ctx.fillStyle = '#e4b33c';
      ctx.fillText('SUPER', x + 24, y - 6);
    }
    ctx.restore();
  }
  // la carica sta per partire: fascia rossa con le frecce all'altezza in cui passerà
  function disegnaAllarme() {
    var b = g.boss; if (!b || !(g.allarme > 0)) return;
    var dir = b.dietro ? 1 : -1, k = g.allarme, y0 = CARICA_Y - 85, y1 = CARICA_Y + 90, cy = (y0 + y1) / 2;
    var xa = 0, xb = W;   // la fascia parte da dietro la testa (si disegna sotto il boss) e attraversa tutto lo schermo
    ctx.save();
    ctx.globalAlpha = (0.10 + 0.14 * k) * (0.7 + 0.3 * Math.sin(g.t * 30));
    ctx.fillStyle = '#ff2a2a'; ctx.fillRect(xa, y0, xb - xa, y1 - y0);
    ctx.globalAlpha = 0.35 + 0.55 * k; ctx.strokeStyle = '#ff5a5a'; ctx.lineWidth = 5; ctx.lineJoin = 'miter';
    var off = (g.t * 300) % 90, fr = FXI.freccia;
    for (var x = dir < 0 ? xb - off : xa + off; dir < 0 ? x > xa + 30 : x < xb - 30; x += dir * 90) {
      if (pronta(fr)) {                               // frecce che corrono nella direzione della carica
        ctx.save(); ctx.translate(x, cy); ctx.scale(-dir, 1); ctx.drawImage(fr, -26, -26, 52, 52); ctx.restore();
      } else { ctx.beginPath(); ctx.moveTo(x, cy - 28); ctx.lineTo(x + dir * 28, cy); ctx.lineTo(x, cy + 28); ctx.stroke(); }
    }
    ctx.restore();
  }
  // icona d'avviso (Game Icons di Kenney, CC0) che pulsa e lampeggia
  function icona(nome, x, y, lato, fisso) {
    var im = FXI[nome]; if (!pronta(im)) return;
    var p = fisso ? 1 : 1 + 0.12 * Math.sin(g.t * 18), l = lato * p;
    ctx.save(); ctx.globalAlpha = fisso ? 1 : (Math.sin(g.t * 24) > -0.3 ? 1 : 0.45);
    ctx.drawImage(im, x - l / 2, y - l / 2, l, l); ctx.restore();
  }
  // avvisi sopra la scena: dove cade lo schianto, da che lato arriva il laser, l'attacco d'oro che parte
  function disegnaAvvisi() {
    var b = g.boss; if (!b || b.fase !== 'lotta') return;
    if (b.ombra != null && b.y < TERRA - 140) icona('avviso', b.ombra, TERRA - 70 + Math.sin(g.t * 8) * 5, 54);
    if (g.laser && g.laser.carica < 2) {
      var dl = g.laser.dir || -1;
      icona('avviso', dl < 0 ? 34 : W - 34, g.laser.y - 34, 44);
    }
    if (g.allarme > 0) icona('avviso', b.x + (b.dietro ? 175 : -175), CARICA_Y - 110, 50);   // davanti alla faccia, dal lato dove arriva
    if (b.az && b.az.tipo === 'oro' && b.az.t < 0.9) icona('esclama-oro', b.x + (b.dietro ? 170 : -170), b.y - 60 + Math.sin(g.t * 10) * 4, 62);   // di fianco alla faccia, verso Marf
  }
  function disegnaLaser() {
    var b = g.boss; if (!b || !g.laser) return;
    var dir = g.laser.dir || -1, x1 = b.x + dir * BOSS_H * 0.18, y = g.laser.y, xa = dir < 0 ? 0 : x1, xb = dir < 0 ? x1 : W;
    ctx.save();
    if (g.laser.carica < 2) {            // mira: linea sottile che lampeggia
      var k = g.laser.carica;
      ctx.globalAlpha = 0.12 + 0.18 * k; ctx.fillStyle = '#ff2a2a'; ctx.fillRect(xa, y - 10, xb - xa, 20);   // la fascia che sta per colpire
      ctx.globalAlpha = 0.55 + 0.45 * (Math.sin(g.t * 40) * 0.5 + 0.5);
      ctx.strokeStyle = '#ff5a5a'; ctx.lineWidth = 2 + k * 2; ctx.setLineDash([16, 10]); ctx.lineDashOffset = -dir * g.t * 160;
      ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(dir < 0 ? 0 : W, y); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#fff'; ctx.globalAlpha = k; ctx.beginPath(); ctx.arc(x1, y, 3 + k * 6, 0, TAU); ctx.fill();
      if (pronta(FXI['laser-bagliore'])) {               // si carica: bagliore che cresce sulla bocca
        var bg = 30 + 70 * k * (0.85 + 0.15 * Math.sin(g.t * 50));
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.4 + 0.6 * k;
        ctx.drawImage(FXI['laser-bagliore'], x1 - bg / 2, y - bg / 2, bg, bg);
        ctx.globalCompositeOperation = 'source-over';
      }
    } else {
      var sp = 10 + Math.random() * 4;
      var gr = ctx.createLinearGradient(0, y - sp * 1.8, 0, y + sp * 1.8);
      gr.addColorStop(0, 'rgba(255,40,40,0)'); gr.addColorStop(0.3, 'rgba(255,60,60,.8)'); gr.addColorStop(0.5, '#fff');
      gr.addColorStop(0.7, 'rgba(255,60,60,.8)'); gr.addColorStop(1, 'rgba(255,40,40,0)');
      ctx.fillStyle = gr; ctx.fillRect(xa, y - sp * 1.8, xb - xa, sp * 3.6);
      raggioLaser(x1, y, xa, xb, dir);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x1, y, sp * 1.4, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  // effetti grafici del laser e dello schianto: texture del Particle Pack di Kenney (CC0, fx/LICENZA-kenney.txt), colorate in anticipo
  var FXI = {};
  ['laser-raggio', 'laser-scarica-1', 'laser-scarica-2', 'laser-bocca', 'laser-bagliore', 'sasso-1', 'sasso-2', 'sasso-3', 'sasso-4', 'sasso-5', 'schizzo', 'polverone', 'impatto', 'avviso', 'esclama', 'esclama-oro', 'mirino', 'freccia']
    .forEach(function (n) { var im = new Image(); im.src = 'fx/' + n + '.webp?v=1'; FXI[n] = im; });
  // il raggio: alone che vibra lungo tutto il fascio, scariche elettriche che cambiano a ogni frame, fiammata alla bocca
  function raggioLaser(x1, y, xa, xb, dir) {
    if (!pronta(FXI['laser-raggio'])) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    var lun = xb - xa, hr = 54 + Math.random() * 14;
    ctx.globalAlpha = 0.9; ctx.drawImage(FXI['laser-raggio'], xa - 30, y - hr / 2, lun + 60, hr);
    var tile = 190;
    for (var x = 0; x < lun; x += tile * 0.8) {
      var sc = FXI[Math.random() < 0.5 ? 'laser-scarica-1' : 'laser-scarica-2'];
      if (!pronta(sc)) break;
      var hs = 30 + Math.random() * 18, px = dir < 0 ? xb - x - tile : xa + x;
      ctx.save(); ctx.translate(px + tile / 2, y); ctx.scale(Math.random() < 0.5 ? 1 : -1, Math.random() < 0.5 ? 1 : -1);
      ctx.globalAlpha = 0.55 + Math.random() * 0.45;
      ctx.drawImage(sc, -tile / 2, -hs / 2, tile, hs);
      ctx.restore();
    }
    if (pronta(FXI['laser-bocca'])) {
      var bw = 110 + Math.random() * 30, bh = bw * 0.55;
      ctx.save(); ctx.translate(x1, y); ctx.scale(dir, 1); ctx.globalAlpha = 1;
      ctx.drawImage(FXI['laser-bocca'], -10, -bh / 2, bw, bh);
      ctx.restore();
    }
    if (pronta(FXI['laser-bagliore'])) { var bg = 110 + Math.random() * 30; ctx.drawImage(FXI['laser-bagliore'], x1 - bg / 2, y - bg / 2, bg, bg); }
    ctx.restore();
  }
  // schianto del boss: sassi e pezzi d'asfalto che schizzano, polverone che si allarga, lampo a terra
  function detriti(x) {
    var d = g.detriti;
    d.push({ img: 'impatto', x: x, y: TERRA - 8, vx: 0, vy: 0, s: 90, cresce: 260, vita: 0.28, t: 0, luce: true });
    for (var i = 0; i < 4; i++) d.push({ img: 'polverone', x: x + (i - 1.5) * 60, y: TERRA - 20 - Math.random() * 20, vx: (i - 1.5) * 70, vy: -20 - Math.random() * 30,
      s: 70, cresce: 150, vita: 0.9 + Math.random() * 0.4, t: 0, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 1.5 });
    for (var k = -1; k <= 1; k += 2) d.push({ img: 'schizzo', x: x + k * 50, y: TERRA - 30, vx: k * 160, vy: -120, s: 60, cresce: 110, vita: 0.45, t: 0,
      rot: Math.random() * TAU, vr: k * 3 });
    for (var j = 0; j < 14; j++) {
      var lato = j % 2 ? 1 : -1;
      d.push({ img: 'sasso-' + (1 + j % 5), x: x + lato * (20 + Math.random() * 60), y: TERRA - 10, vx: lato * (120 + Math.random() * 340), vy: -(280 + Math.random() * 460),
        s: 9 + Math.random() * 17, g: 1700, vita: 1.1 + Math.random() * 0.4, t: 0, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 14, rimbalzi: 1 });
    }
    if (d.length > 60) d.splice(0, d.length - 60);
  }
  function aggiornaDetriti(dt) {
    var d = g.detriti; if (!d) return;
    for (var i = d.length - 1; i >= 0; i--) {
      var p = d[i]; p.t += dt;
      if (p.t >= p.vita) { d.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; if (p.g) p.vy += p.g * dt; if (p.vr) p.rot += p.vr * dt;
      if (p.g && p.y > TERRA - p.s * 0.3) {
        p.y = TERRA - p.s * 0.3;
        if (p.rimbalzi-- > 0) { p.vy *= -0.35; p.vx *= 0.6; p.vr *= 0.5; } else { p.vy = 0; p.vx *= 0.8; p.vr = 0; }
      }
      if (!p.g) { p.vx *= 1 - dt * 1.5; }
    }
  }
  function disegnaDetriti() {
    var d = g.detriti; if (!d || !d.length) return;
    ctx.save();
    for (var i = 0; i < d.length; i++) {
      var p = d[i], im = FXI[p.img]; if (!pronta(im)) continue;
      var u = p.t / p.vita, s = p.s + (p.cresce || 0) * Math.sqrt(u), h = s * im.naturalHeight / im.naturalWidth;
      ctx.globalCompositeOperation = p.luce ? 'lighter' : 'source-over';
      ctx.globalAlpha = p.g ? Math.min(1, (1 - u) * 3) : (1 - u) * (p.luce ? 1 : 0.85);
      ctx.save(); ctx.translate(p.x, p.y); if (p.rot) ctx.rotate(p.rot);
      ctx.drawImage(im, -s / 2, -h / 2, s, h);
      ctx.restore();
    }
    ctx.restore();
  }
  function scrittaGrande(testo, y, colore, al) {
    ctx.globalAlpha = al; ctx.textAlign = 'center';
    ctx.font = 'italic 700 39px "Chakra Petch", sans-serif'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(27,21,48,.75)';
    var x = W / 2 + (Math.random() - .5) * 4;
    ctx.strokeText(testo, x, y); ctx.fillStyle = colore; ctx.fillText(testo, x, y);
    ctx.globalAlpha = 1;
  }
  function hudBoss() {
    ctx.save();
    if (g.boss && g.boss.fase !== 'arrivo' || g.boss && g.boss.t > 0.6) {
      var b = g.boss, bw = 360, bx = W / 2 - bw / 2, by = 14;
      ctx.fillStyle = 'rgba(10,10,14,.78)'; smusso(bx, by, bw, 68, 10); ctx.fill();
      ctx.fillStyle = '#c23bd6'; ctx.fillRect(bx, by + 10, 3, 48);
      ctx.textAlign = 'left'; ctx.font = 'italic 700 19px "Chakra Petch", sans-serif'; ctx.fillStyle = '#f4efe2';
      ctx.fillText(BOSS_NOME + (b.liv > 1 ? ' ×' + b.liv : ''), bx + 14, by + 23);
      var p = b.hp / b.hpMax;
      ctx.fillStyle = 'rgba(255,255,255,.12)'; obliquo(bx + 14, by + 31, bw - 34, 12, 6); ctx.fill();
      ctx.fillStyle = p < 0.5 ? '#ff3a6e' : '#c23bd6'; obliquo(bx + 14, by + 31, (bw - 34) * p, 12, 6); ctx.fill();
      // barra super: si riempie facendole male; piena, il prossimo tiro carico al massimo è una canna super
      var su = Math.min(g.super || 0, 1);
      ctx.fillStyle = 'rgba(255,255,255,.10)'; obliquo(bx + 72, by + 52, bw - 92, 6, 3); ctx.fill();
      ctx.fillStyle = su >= 1 ? (Math.sin(g.t * 12) > 0 ? '#fff3c4' : '#e4b33c') : '#e4b33c'; obliquo(bx + 72, by + 52, (bw - 92) * su, 6, 3); ctx.fill();
      ctx.textAlign = 'left'; ctx.font = '500 14px "DM Mono", monospace'; ctx.fillStyle = su >= 1 ? '#e4b33c' : 'rgba(244,239,226,.55)';
      ctx.fillText('SUPER', bx + 14, by + 60);
    }
    if (g.avvisoFase > 0 && g.boss) {    // cambio di fase: si arrabbia; nell'ultima ricompare dietro
      var kf = g.avvisoFase;
      scrittaGrande(g.boss.dietro ? 'MO TE VOJO VEDE!' : g.boss.fn === 3 ? 'MO BASTA!' : 'SI È INCAZZATA!', 140, '#ff3a6e', Math.min(1, kf * 2, (2 - kf) * 6));
    }
    if (g.boss && g.boss.az && g.boss.az.tipo === 'oro' && g.boss.az.t < 1.4) {
      scrittaGrande('ATTACCO ROMANO!', 140, '#e4b33c', Math.sin(g.t * 20) > -0.3 ? 1 : 0.5);
    }
    if (g.scritta) scrittaGrande(g.scritta.testo, 150 - (1.6 - g.scritta.t) * 10, '#ff3a6e', Math.min(1, g.scritta.t * 2));
    if (g.siculo > 0) scrittaGrande('CONTRATTACCO SICULO!', 140, '#ffb02e', Math.min(1, g.siculo * 2));
    if (g.contro > 0) scrittaGrande('STORDITA!', g.siculo > 0 ? 184 : 150 - (1.8 - g.contro) * 12, '#e4b33c', Math.min(1, g.contro * 2));
    if (g.banner > 0) {                  // avviso d'arrivo
      var k = g.banner, al = Math.min(1, k * 2, (2.8 - k) * 4);
      ctx.globalAlpha = al; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(10,10,14,.7)'; obliquo(W / 2 - 300, 150, 600, 86, 18); ctx.fill();
      ctx.fillStyle = '#ff3a6e'; ctx.font = '600 18px "DM Mono", monospace'; ctx.fillText('⚠  BOSS  ⚠', W / 2, 176);
      ctx.fillStyle = '#f4efe2'; ctx.font = 'italic 700 45px "Chakra Petch", sans-serif';
      ctx.fillText(BOSS_NOME, W / 2 + (Math.random() - .5) * 3, 218);
    }
    if (g.bonusT > 0) {
      ctx.globalAlpha = Math.min(1, g.bonusT * 2); ctx.textAlign = 'center';
      ctx.font = 'italic 700 39px "Chakra Petch", sans-serif'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(27,21,48,.7)';
      var ty = 150 - (2.2 - g.bonusT) * 14;
      var tb = 'KILLALA KILLER!! VITA PIENA';
      ctx.strokeText(tb, W / 2, ty); ctx.fillStyle = '#e4b33c'; ctx.fillText(tb, W / 2, ty);
    }
    ctx.restore();
  }

  // un colpo: con lo scudo delle pringles non conta, al terzo ti prendono
  function colpito(o) {
    var m = g.marf;
    o.preso = true;
    if (g.bless > 0) return;                            // Bless: subito dopo una canna non ti fa niente
    if (g.scudo > 0) {                                  // lo scudo para il colpo e si rompe
      g.scudo = 0; m.botta = 0.7; scoppiaScudo();
      fx('spada-colpo', 0.6);
      return;
    }
    if (m.botta > 0) return;
    var danno = o.tipo === 'aygo' || o.fumo ? 2 : 1;   // auto e jet tolgono due vite
    g.ultimoColpoM = g.metri;
    g.colpi += danno; m.botta = 1.1; g.scuoti = danno > 1 ? 0.4 : 0.25; eventoTrofei('colpo');
    rallenta(VEL_BOTTA);
    g.distacco = Math.max(g.distacco - 85, 25);
    fx('pugno', 0.6);
    if (g.colpi < 3) voceMarf('danno');                // al colpo che lo stende parla la morte
  }

  // la velocità sale di 9 px/s al secondo fino a 820: rallentare = riportare indietro quel tempo
  var VEL_BOTTA = 45, VEL_BOSS = 300;
  function rallenta(quanto) { g.tv = Math.max(0, Math.min(g.tv, (820 - 380) / 9) - quanto / 9); }
  function punteggio() { return Math.floor(g.metri); }   // il punteggio sono solo i metri

  var MARF_X = 300;
  var BLESS_PAUSA = 3;                 // secondi dopo la fine del Bless prima che una canna lo riaccenda
  function hitboxMarf() {
    var m = g.marf;
    if (g.carrello) { var hc = m.giu ? 60 : 112; return { x: MARF_X - 34, y: m.y - hc, w: 70, h: hc }; }   // carrello: più largo, e ti abbassi nel cestello
    var h = (m.giu || m.corridoio) && m.aTerra ? 42 : 86;
    return { x: MARF_X - 18, y: m.y - h, w: 36, h: h };
  }
  function boxOstacolo(o) {
    if (o.t.aria) return { x: o.x, y: TERRA - (o.aria || o.t.aria) - o.h / 2, w: o.w, h: o.h };
    return { x: o.x, y: TERRA - o.h, w: o.w, h: o.h };
  }
  function toccaOstacolo(hb, o) {                   // il castello di carte e il calciatore sopra la ragazza hanno più pezzi, gli altri un rettangolo solo
    var parti = o.parti || o.pezzi;
    if (!parti) return tocca(hb, boxOstacolo(o));
    for (var i = 0; i < parti.length; i++) { var p = parti[i]; if (tocca(hb, { x: o.x + p[0], y: TERRA - p[1] - p[3], w: p[2], h: p[3] })) return true; }
    return false;
  }
  function tocca(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }

  /* ── Disegno ── */
  var scorrimento = 0;
  function disegna() {
    ctx.setTransform(scala, 0, 0, scala, 0, 0);
    if (g.scuoti > 0) ctx.translate((Math.random() - .5) * 8, (Math.random() - .5) * 6);
    var z = stato === 'menu' ? 1 : (g.zoom || 1);
    VIS_W = W / z; VIS_H = H / z;
    cielo();
    if (z !== 1) { ctx.translate(0, H * (1 - z)); ctx.scale(z, z); }     // la camera si allontana tenendo fermi strada e lato sinistro

    sfondo();
    disegnaOnde();
    disegnaFumo();
    disegnaAllarme();                    // la fascia della carica sta dietro la testa del boss
    disegnaBoss();
    disegnaPedane();
    disegnaCorridoio();
    disegnaSegnaposti();
    g.birreA.forEach(birra);
    g.ostacoli.forEach(ostacolo);
    disegnaColpiBoss();
    disegnaSpeciali();
    disegnaDetriti();
    g.jets.forEach(disegnaJet);
    avvisoJet();
    disegnaPolvere();
    if (stato !== 'preso') inseguitrici();
    disegnaLinee();
    disegnaAuto();                       // la Punto sta sotto Marf: quando scende salta fuori da sopra
    if (g.carrello) marfNelCarrello();
    else if (!g.passaggio) marf();                              // in macchina non si vede
    if (g.carrelloVia) { var cv = g.carrelloVia; disegnaCarrello(cv.x, cv.y, cv.r, 0); }
    if (stato === 'preso') inseguitrici();   // preso: gli sono saltate addosso, stanno sopra di lui
    disegnaLaser(); disegnaAvvisi(); disegnaTiro();
    disegnaScudo();
    disegnaFacciata();
    disegnaStelle();
    ctx.setTransform(scala, 0, 0, scala, 0, 0);
    if (stato !== 'menu') hud();
  }


  /* ── Palazzo col corridoio: ogni PALAZZO_OGNI metri. Il palazzo poggia sempre a terra,
     il corridoio può stare in alto (ufficio), a metà (casa) o in basso (cantine).
     Per alto e mezzo si salta; quando arrivi alla quota giusta Marf entra da solo e scivola fino in fondo.
     La facciata è tagliata all'altezza dei piani; le strisce laterali hanno i balconi allineati ai piani. ── */
  var PALAZZO_OGNI = 2000;
  var PAL = {}; ['corr-alto', 'corr-mezzo', 'corr-basso', 'bordo', 'facciata'].forEach(function (n) {
    var i = new Image(); i.src = 'palazzo/' + n + '.webp?v=2'; PAL[n] = i;
    if (i.decode) i.decode().catch(function () {});            // decodifica subito, così non scatta quando arriva il palazzo
  });
  var PAL_S = 0.5, PIANI = { alto: 162, mezzo: 324, basso: 649 }, FACC_H = 649, CORR_H = 206, BORDO_W = 96, CORR_W = 1460;
  var PAV = 0.95, SOFF = 0.05;
  var ENTRATA_MIN = 22, ENTRATA_SOTTO = 46;
  // piano alto: tarato sull'apice del doppio salto, con margini generosi (piedi fino a 100 px sotto il pavimento
  // se hai già fatto il doppio salto) e un po' di tolleranza sul bordo della facciata finché stai ancora salendo
  var ENTRATA_SOTTO_ALTO = 100, ENTRATA_TOLLERANZA = 50;   // per entrare: almeno 22 px di Marf nell'apertura, piedi al massimo 46 px sotto il pavimento            // pavimento e soffitto del corridoio, in frazione della sua altezza
  /* il palazzo è più alto dell'immagine: sotto il tetto si ripetono altri piani (la fascia RIPETI_DA..+RIPETI_H
     dell'immagine, due piani), finché la cima esce dallo schermo anche con lo zoom out. Le righe "virtuali" vanno
     da 0 alla cima a FACC_H + piani extra: segmenti() le traduce nelle righe vere dell'immagine */
  var RIPETI_DA = 162, RIPETI_H = 162;
  function segmenti(v0, v1, extra) {
    var out = [], a = v0;
    while (a < v1) {
      var sy, fine;
      if (a < RIPETI_DA) { sy = a; fine = RIPETI_DA; }
      else if (a < RIPETI_DA + extra) { var q = (a - RIPETI_DA) % RIPETI_H; sy = RIPETI_DA + q; fine = a + RIPETI_H - q; }
      else { sy = a - extra; fine = Infinity; }
      fine = Math.min(fine, v1);
      out.push({ v: a, sy: sy, sh: fine - a });
      a = fine;
    }
    return out;
  }
  var palazzo = null;
  function nuovoPalazzo(v) {
    var cut = PIANI[v], ch = CORR_H * PAL_S, sotto = (FACC_H - cut) * PAL_S;
    var bottom = H + 2, top = bottom - sotto - ch;        // in primo piano: poggia sul bordo dello schermo, davanti alla strada
    var bw = BORDO_W * PAL_S, cw = CORR_W * PAL_S;
    var cima = H - H / ZOOM_PALAZZO - 30;                 // il bordo alto dello schermo con lo zoom out, più un margine
    var extra = Math.max(0, Math.ceil((top - cut * PAL_S - cima) / (RIPETI_H * PAL_S))) * RIPETI_H;
    var cutV = cut + extra;
    palazzo = { v: v, x: VIS_W + 40, bw: bw, cw: cw, w: bw * 2 + cw, cut: cut, cutV: cutV, extra: extra, ch: ch, top: top, bottom: bottom,
                pav: top + ch * PAV, soff: top + ch * SOFF, alto: top - cutV * PAL_S, dentro: false, preso: false };
    // qualche canna lungo il corridoio, come premio
    for (var i = 0; i < 3; i++) g.birreA.push({ x: palazzo.x + bw + cw * (0.3 + i * 0.22), y: palazzo.pav - 20, pringles: false, palazzo: true });
  }
  /* zoom out lento verso il palazzo: da ZOOM_DA metri prima la camera si allontana fino a ZOOM_PALAZZO,
     resta così finché sei dentro e torna normale in ZOOM_RITORNO metri dopo l'uscita */
  var ZOOM_PALAZZO = 0.75, ZOOM_DA = 200, ZOOM_RITORNO = 120;
  function liscio(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
  function aggiornaZoom(dt) {
    var z = 1, giu = 1 - ZOOM_PALAZZO;
    if (!g.boss && !zonaBoss()) {
      if (palazzo && !palazzo.uscito) z = ZOOM_PALAZZO;
      else if (!palazzo) z = 1 - giu * liscio((ZOOM_DA - (g.prossimoPalazzo - g.metri)) / (ZOOM_DA - 20));
      if (g.uscitoPalazzoM !== undefined && g.metri - g.uscitoPalazzoM < ZOOM_RITORNO)
        z = Math.min(z, ZOOM_PALAZZO + giu * liscio((g.metri - g.uscitoPalazzoM) / ZOOM_RITORNO));
    }
    g.zoom = (g.zoom || 1) + (z - (g.zoom || 1)) * Math.min(1, dt * 4);
  }
  function zonaPalazzo() { return !!palazzo || g.metri > g.prossimoPalazzo - 60; }
  function aggiornaPalazzo(dx) {
    var m = g.marf;
    if (!palazzo && g.metri >= g.prossimoPalazzo && !zonaBoss()) {
      var vv = ['alto', 'mezzo', 'basso'];
      nuovoPalazzo(g.variante || vv[Math.floor(Math.random() * 3)]); g.variante = null;
      g.prossimoPalazzo += PALAZZO_OGNI;
    }
    if (!palazzo) { m.corridoio = false; return; }
    var p = palazzo;
    p.x -= dx;
    var hb = { x: MARF_X - 18, w: 36 };
    var muro = hb.x + hb.w - 4;                                // x della facciata quando Marf ci sbatte contro
    if (!p.dentro && p.x <= muro && hb.x < p.x + p.w - 4) {
      // arrivato alla facciata: se un pezzo di Marf (almeno le gambe) sta nell'apertura del corridoio è dentro,
      // anche se con la testa tocca il soffitto o con i piedi sta sotto il pavimento: lo si sistema e niente danno
      var mh = hitboxMarf().h, dentro = Math.min(m.y, p.pav) - Math.max(m.y - mh, p.soff);
      var sotto = p.v === 'alto' && m.salti >= 2 ? ENTRATA_SOTTO_ALTO : ENTRATA_SOTTO;
      var buono = dentro >= ENTRATA_MIN && m.y <= p.pav + sotto;
      var aspetta = !buono && p.v === 'alto' && p.x > muro - ENTRATA_TOLLERANZA && (m.vy < 0 || m.y <= p.pav + sotto + 40);
      if (aspetta) { /* ancora qualche pixel: magari arriva all'apice */ }
      else if (buono) {
        p.dentro = true;
        if (m.y > p.pav) m.vy = -Math.sqrt(2 * 2100 * (m.y - p.pav + 4));   // piedi sotto il pavimento: un saltello e ci sale sopra
        else if (m.vy < 0) m.vy = 0;
      } else {
        // contro la facciata: perdi tutte le vite (lo scudo e Bless non bastano contro un palazzo)
        p.dentro = true; p.preso = true;
        if (m.y > p.pav) { m.vy = -Math.sqrt(2 * 2100 * (m.y - p.pav + 14)); m.salti = 1; }
        else m.vy = Math.max(m.vy, 420);
        g.bless = 0; g.scudo = 0; m.botta = 0; eventoTrofei('facciata'); g.causa = 'facciata';
        g.ultimoColpoM = g.metri; g.colpi = Math.max(g.colpi, 3);
        fx('pugno', 0.6);
        fx('tonfo', 0.8); g.scuoti = Math.max(g.scuoti || 0, 0.5);
      }
    }
    if (p.dentro && hb.x >= p.x + p.w - 4) {                  // uscito: si torna a correre (se è in alto si cade)
      p.dentro = false; p.uscito = true; g.uscitoPalazzoM = g.metri; if (!p.preso) evento('palazzo', 1);     // la missione vale solo se ci entri pulito
      if (m.y > TERRA) m.vy = -Math.sqrt(2 * 2100 * (m.y - TERRA + 14));   // dalle cantine risale in strada con un saltello
    }
    m.corridoio = p.dentro;
    if (p.x + p.w < -60) { palazzo = null; m.corridoio = false; }
  }
  // il palazzo si disegna una volta sola in due tele (dietro e davanti a Marf): a ogni frame si copiano e basta
  function disegnaCorridoio() { tela(0); }
  function disegnaFacciata() { tela(1); }
  function tela(i) {
    if (!palazzo) return;
    var p = palazzo;
    if (!p.tele || p.scala !== scala) {
      if (!pronta(PAL.facciata) || !pronta(PAL.bordo) || !pronta(PAL['corr-' + p.v])) return;
      p.scala = scala;
      // la tela di dietro copre solo la fascia del corridoio, quella davanti tutto il palazzo
      var y0 = Math.floor(p.top - 30), y1 = Math.min(H + 12, Math.ceil(p.top + p.ch + 30));
      p.tele0 = [y0, y1];
      p.tele = [componi(p, 'retro', y0, y1), componi(p, 'fronte', Math.floor(p.alto) - 2, H + 12)];
    }
    var t = p.tele[i];
    ctx.drawImage(t, p.x - 2, t.y0, p.w + 4, t.y1 - t.y0);
  }
  function componi(p, fase, y0, y1) {
    var c = document.createElement('canvas');
    c.width = Math.ceil((p.w + 4) * scala); c.height = Math.ceil((y1 - y0) * scala);
    c.y0 = y0; c.y1 = y0 + c.height / scala;
    var vero = ctx; ctx = c.getContext('2d');
    ctx.setTransform(scala, 0, 0, scala, 2 * scala, -y0 * scala);
    if (fase === 'retro') {
      mattoni(p, y0, y1);                                            // dietro al corridoio (come li ha messi Leo nel banco del palazzo)
      ctx.drawImage(PAL['corr-' + p.v], p.bw, p.top, p.cw, p.ch);
      ctx.globalCompositeOperation = 'source-atop';                  // corridoio più scuro, si stacca dalla facciata
      ctx.fillStyle = 'rgba(8,6,12,.4)'; ctx.fillRect(p.bw, p.top, p.cw, p.ch);
      ctx.globalCompositeOperation = 'source-over';
    } else {
      // fuori dalla fascia del corridoio i mattoni stanno nella tela davanti, sotto facciata e lati (lì Marf non passa mai)
      mattoni(p, y0, p.tele0[0]); mattoni(p, p.tele0[1], y1);
      var f = PAL.facciata, fh = f.naturalHeight;
      segmenti(0, p.cutV, p.extra).forEach(function (sg) { pezzoFacciata(p.bw, p.cw, sg.sy, sg.sh, p.alto + sg.v * PAL_S); });
      if (p.cut < fh) pezzoFacciata(p.bw, p.cw, p.cut, fh - p.cut, p.top + p.ch);
      lati(p);
    }
    ctx = vero;
    return c;
  }
  function pezzoFacciata(x0, w, sy, sh, dy) {          // la facciata si ripete in orizzontale
    var f = PAL.facciata, tw = f.naturalWidth * PAL_S;
    for (var x = 0; x < w; x += tw) {
      var ww = Math.min(tw, w - x);
      ctx.drawImage(f, 0, sy, ww / PAL_S, sh, x0 + x, dy, ww, sh * PAL_S);
    }
  }
  function lati(p) {
    var b = PAL.bordo, cut = p.cut, bw = b.naturalWidth, bh = b.naturalHeight, S = PAL_S;
    // in prospettiva i balconi del fianco sono inclinati: pendenza misurata ~1.5 in alto, ~0.2 al pianterreno;
    // i primi 13 px (il fronte del balcone) sono dritti. Con le cantine il taglio segue il bordo inferiore: dritto 40 px, poi sale (-0.25)
    var basso = cut >= bh, fx = basso ? 40 : 13, k = basso ? -0.25 : 1.6 - 0.0023 * cut;
    var fr = fx * S, dk = k * (bw - fx) * S;
    [0, p.bw + p.cw].forEach(function (bx, i) {
      ctx.save();
      ctx.translate(bx, 0);
      if (!i) { ctx.translate(p.bw, 0); ctx.scale(-1, 1); }             // a sinistra specchiata: i balconi girano l'angolo
      var ySopra = p.alto + (basso ? p.cutV - 4 : p.cutV) * S, ySotto = p.top + p.ch;
      {
        ctx.save();                                                    // pezzo sopra, tagliato lungo il balcone
        ctx.beginPath(); ctx.moveTo(0, p.alto - 2); ctx.lineTo(p.bw, p.alto - 2); ctx.lineTo(p.bw, ySopra + dk); ctx.lineTo(fr, ySopra); ctx.lineTo(0, ySopra); ctx.closePath(); ctx.clip();
        segmenti(0, bh + p.extra, p.extra).forEach(function (sg) { ctx.drawImage(b, 0, sg.sy, bw, sg.sh, 0, p.alto + sg.v * S, p.bw, sg.sh * S); });
        ctx.restore();
        if (cut < bh) {                                                // pezzo sotto, con lo stesso taglio
          ctx.beginPath(); ctx.moveTo(0, ySotto); ctx.lineTo(fr, ySotto); ctx.lineTo(p.bw, ySotto + dk); ctx.lineTo(p.bw, H + 10); ctx.lineTo(0, H + 10); ctx.closePath(); ctx.clip();
          ctx.drawImage(b, 0, 0, bw, bh, 0, ySotto - cut * S, p.bw, bh * S);
        }
      }
      ctx.restore();
    });
  }
  /* colonne di mattoni dietro ai lati, come le ha allineate Leo nel banco del palazzo (2026-11-07):
     [x, y, larghezza, altezza] con il palazzo che parte da x = 0; la cima segue il tetto (y misurata dal tetto
     del palazzo senza piani in più, a -5.5), il fondo resta dov'è (il palazzo poggia sul fondo dello schermo) */
  var MATTONI_LATI = {
    alto: [[4, 43, 47.1, 369.5], [772, 43, 50.7, 364.2]],
    mezzo: [[4, 42, 46.2, 370.4], [772, 53, 49.8, 362.4]],
    basso: [[5, 40, 56, 381.9], [776, 44, 47.1, 380.1]]
  };
  function mattoni(p, da, a) {                         // solo la parte fra le quote da e a
    if (a <= da) return;
    ctx.save();
    ctx.beginPath(); ctx.rect(-4, da, p.w + 8, a - da); ctx.clip();
    ctx.fillStyle = ctx.createPattern(MATTONI, 'repeat');
    (MATTONI_LATI[p.v] || MATTONI_LATI.mezzo).forEach(function (m) {
      var cima = p.alto + m[1] + 5.5, fondo = m[1] + m[3];
      ctx.fillRect(m[0], cima, m[2], fondo - cima);
    });
    ctx.restore();
  }
  // muro di mattoni scuri (disegnato una volta sola)
  var MATTONI = (function () {
    var c = document.createElement('canvas'); c.width = 24; c.height = 12;
    var x = c.getContext('2d');
    x.fillStyle = '#0c0706'; x.fillRect(0, 0, 24, 12);
    var col = ['#24130e', '#2b1711', '#1e100c'];
    function m(px, py, w) { x.fillStyle = col[(px + py) % 3 | 0]; x.fillRect(px, py, w, 5); }
    m(0, 0, 11); m(12, 0, 11); m(-6, 6, 11); m(6, 6, 11); m(18, 6, 11);
    return c;
  })();

  /* ── Sfondo a strati (i disegni di Leo), dal più lontano:
     1 cielo · 2 palazzi e colline che si alternano ogni QUARTIERE_M metri · 3 strada.
     I monumenti stanno davanti a palazzi/colline, proprio sulla giuntura fra due tratti:
     torre Telecom a 2 km, centro idrico Acea a 4 km, poi di nuovo ogni 4 km.
     Tutte le strisce sono disegnate alla stessa scala (le originali sono alte 724 px). ── */
  /* Le quattro strisce che si vedono subito (cielo, colline, palazzi, strada) partono da un'anteprima minuscola scritta qui dentro,
     [immagine, larghezza vera, altezza vera]: lo sfondo compare intero e sfocato al primo istante, e quando le quattro vere
     sono arrivate si scambiano tutte insieme, invece di comparire una alla volta. */
  var SF = {}, SF_VERE = {}, SF_ATTESE = 0;
  var SF_ANTEPRIME = {
    cielo: ['data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABALDA4MChAODQ4SERATGCgaGBYWGDEjJR0oOjM9PDkzODdASFxOQERXRTc4UG1RV19iZ2hnPk1xeXBkeFxlZ2P/2wBDARESEhgVGC8aGi9jQjhCY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2P/wAARCAA0AJwDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDM8ujZWlFYNLgq8YXuznbj8+tatraWNnHIXeOeRsqNw4C/Q9DXrzqxh5s82FNyOY8ujy617mwiUloLiIg/wFuR/SoI4o13ebDK+P7rbQP0q1NNXRLi07Mz/Lo8utCOzebJiXIHYnmtC20u1jEcl3MrNnLRKQRj0yO9KdSMdwjCUtjn9lHl10OpQ2c5LRPHG6jAAG0Ee9ZhtW3EIDJjnKgmiE1JX2CcXF2KPl0eXV82rRSBZ4ZRnnaBgmh4YmY7P3QH8MjZP8qq6JKGyjy60GjiMXywyhh/HuyD+lIbOZVDNDIARkHaelF11AoeXRsrSgs4mZTNOqIeuOv6itZ4dOnskhOxCp4dF5Hr9c1nOqotaGkKbktzl9lHl1r3GlskzCB0lj6htwz+I9agjiiG5Xhkkb1RsY/SrU01dEOLTszP8ujy6vx2vmN95Y1PeQ4rWsLaytm/eNDPuGCxwQPoKmdRQXcqEHNnNeXR5dbdzpUYLNbTxsN3CM2Dj6nrVF4AhwWGe/BqozjJaClFx3JfLo8urnl+1Hle1PmM7FMIQcgkH2pSGPVmP1NWvKo8r2ougKnl0eXVvyqXyvajmCxT2EHIJp2ZM53vn/eNWfK9qPKoug1KpDnqzH8TSbDVvyqPKougKoVh0JH0NL+86eY//fRqz5XtS+VSuh6lQhyMFmP1NJ5dW/K9qPK9qdxFTy/agIR0Jq35VHlUcwWKpDkYLMR6Z4pPLq35XtS+VRcCn5fGKPL9qt+VS+V7UcwWLvlUeV7Vf8j2o8muH2yOv2LKHlUeVV/yfajyaPbIPYsoeVR5XtV/yfajyPaj2yD2LKHlUnlVoeRR5HtR7ZB7FlDyaTyq0PJ9qPI9qPbIPYsoeV7UeVV/yPajyPaj2yD2LKHlUeTV/wAijyPaj2yD2LKHlUeVV/yPajyPaj2yD2LKHlUeVV/yPajyfaj2yD2LKHlUeVV/yfajyPaj2yD2LLu0UbRRRXlXZ6Vg2ijaKKKLsLBtFG0UUUXYWDaKNoooouwsG0UbRRRRdhYNoo2iiii7CwbRRtFFFF2Fg2ijaKKKLsLBtFG0UUUXYWDaKNoooouwsf/Z', 2172, 724],
    colline: ['data:image/webp;base64,UklGRnYFAABXRUJQVlA4WAoAAAAQAAAAkQAABwAAQUxQSNoCAAAFoETbtmnbGXPvi2/btm3btm3UYtu2bdvmt23bP3n37r2Cl2rKETEBeAVzREBY6aOx+KTuRba++C0ZGTSf0cKtf+arpAVvAYSBrM3IBjlfv3giRB+g3ayGOcseXZeMItt2bL3Tz78DHldyQqf0ry+vl4HAAG+4bOdhtU5+/tb5qGjk6Tam1sXvn9zNf8uZKcrAReQt4Np2vL3Qsmr8kf6yJ7LujR+6cm4skGb+QwBewShVrORPS28HuOVSKu7tOeGZrvMThaDzd8DC+zidXfF8nicjPDsJYPJLdU+kd4CcggFPTwFYfB8w8ciun4r9kYdzjY+X3P8n5kQWQNaz+Ouh2R8bgCL5bigzKN33QvXMzzU75rQ60aLCB2uyu5r+und7G/dVn50/QcFk9+pFLqnd+0yT73eU61q7y329Whz4fP2WJr/44y33V9y+p0WFEtvqznbXli26Yuvuau1WuU8O3LKh+IMFwmmg/R5XsXC1P1v9XtSnOzxY7TauO/Zbg8Krz/42psmaT48DuB7bdlbY+01nlh3vxg9vVelS4WQqtaHKkS/LNSlWHcAyKTgeP/90VH8OleGugz3rcWZd6a+PVC9U40L5+kmAnBS2Y8tTteaVB772VUqnFEIKyPx2LO/zoXixvstq0tj2fri9/9jDvsSTP3dsmVM7L8CfLhmWnV65uc6RdrWWH2xYfNvveQe1O7q/xk+dQ0wSceRqItcQEHIBJQAyJHMSjn/nJBy5xox8dLLoHcCfLvoEmAVPMFlS5H4uv8g1myB4AMsIIaJ35JrN5CXXTBL40xMsQTQkkyIYksAQuUbDgcgiCRcDwplkOBMGEcPJRETiv4MUwbwPJsxMzqQADskAE2YQwTsCGOacmUKa/5+rTYA5jOikiKJJJmHmQxTCkHz2X8JwBJEIJmcmk5mZEzITKGI+OBejJ+ucgcmc4YI5M8kkIs4MhxkELwVAJpxFBY8MVlA4IHYCAACwDACdASqSAAgAPslQoUunpKMhuZIMAPAZCWQAnTLVTM/IcO+jv/s7oDnjPQBvFu87V4ekVlgaY+aF5JQ3SmRXh9F4UDDqEqy7fnMkM8Zfbk0QSzb9o7GbOktN2JRRVW0gzJrXg2pnH1dWRpbMAAD+vDxNHlZy48wFuUGtvPJDQaJeUO/ebysWKCZ4dnZ3setg5CnVZ84+WNtjTohnkI879zqinL7jXcA6e6oPGL0W2W+rV0dWDwGAoLRzGw5CBSght6YJ2ioOqe+4bbHO062P0626fZyp1h4Sh04dj6fFzmeU/rjV2ed6WlNqv/GyV0ZSre3FO9llbspY9exJU21HqV/paLiDo/MnN5n8GyHdms7JmzlDni6rXFeLixzSiUe3cuWeHHqmqmUXe0E1mfDdriw/7rQGVljMM9OcWy60zS/5UgLme2N5ZI0xojNtDgw4ZFTaIbVLg73GD1lPK55Ns07ieTK55b/PFh38060p8umNAavV3V862twUmIc+5gdVc6dAOiI5+L3vXaEl6SHGksdcchQgnSWVg6gD/EbX/VqWwbP/KY9PCXfvTWH3WfHx27p7uED/WHo11v2vM/VrXneGl+ldyaAdrKg2LLhJ2T6DxX+KtucuSdel/EvOFJ1BmVcKMLtkmhopEQj8e28Cos967MnBUqtPwMACVALPvuG3q1Uk4GPpciXjFbhhzu2MLFGMlXaXc/tHn2YLIf9Z8tcuPFBE5dFVaEbGP6YXzgCLIMzYmarSmllulVae5eeGS6Z2e/XTvmnBnkwJ4pwq/vn3fq1GCCcjs17NghnFmV6j1hYxz+/xNVARpoU1ekIyYHaIAAA=', 2172, 119],
    palazzi: ['data:image/webp;base64,UklGRsYJAABXRUJQVlA4WAoAAAAQAAAAlwAAEwAAQUxQSFMEAAABDlrYtp2RpFSlqqs1tm3bts2jtW3btm0bjWmtbdvb7jFS+AdJ5a+avfb4++v98yUiHLltI0nt7tlOdDL1CQqQW5yQYNOFYSdKmkYEtFyUIyNHu3kw7RylSDp9RzkLyHWXB3mUPaB3F4ciK1+5NjODDm72MF8n0+aadsDgIUjWJZKknSIzO8up6DEnAzLlh53bK+xWM9Q5m01F1PG8gzJTbXilBnVKPjFvcPfGEyPBgKLwgCOfGjqyGQxSqtPwUDBvSq5BROF288/y+u5rFlQ923QfZoKcaT0nj+yjxOhRh93YwqBgiBtPzHYbN7eONF3TyuTsDtk2Y3hEEzNv9b5O+ct+E5UvbnomCJNhqNH5zI1bhx0bHNC5xWTPIIJfI/BJ7WctAxw2mvQgolGGx1mBw+o/rBTWg9lEZA7o2aWdYV+H17l5iDsOz6FgyPPwwMbCv8WvC7OIyJwe8dSosO32QvnsNV+VTfOOIQpNd6xtSQeituHVi9u8J2DFBd6yjW340uK5BrWDY9sXfdSKutB4fpXWiZ2WQEO+QZQ1fNHklktOG0NEdJJIxHeh0jj0qwuNJtl0YXGrfa1MmtCCaOS3pw236csEElHgpb7rD2jS1KDei+zbo85DDTrhMCr6YMslfFZmXtgglTfi0/vGDjljr/SjnfEoxfzE2y3arDrvoYaq37+59OBnSmYZFKDGc6rFlZe9fs93wBPv7NXpRO2A1gvOfn7rnz+Ui+jWq04d0ey8xI54jDbd/JNouO+JF077EpdOjRhE0595+IBzf9SVDU+fva5dy/LEzthetlUr8M6Jw0fdXjHMdj6mPHfPynO2/PCmcGR+JDf4gACQAKyoiNuzq7ZeJMuOIUbYeBbasimsmECciJk3b4Q9TAlAV2+xmQFo2IUCk02v/w4kS6Zulw0XI1jKYXk0kBMZtFM4rFEGoPXW3+cY54mdmuMWiLT9stXbZTGzVkpDbykMB66P7yS9C0oTwcETiNlxxKwUCTiGycTKgmLm2g7G7Q3aglI6zgwFgQTZw0TaIta+ON9o+eUWjuq9Uq3jzoj3p90Ei1zDnBwh8FrgWuxKEUfM7O5KbB90XZWIUkyS6pgebm70XEJIeCxRuUNRqokxHvlaMe2H8KcCOmWa8otATCRzUzpiCVkduxBkPkKzDNU1Cpb0FtJzc8oXy3VlnZ5lQqI+J+/C9J8Iu42J0wF1QXJqB0diNszpOF6yI2ViVwbLWlmmCqdpnEzEnMonyd+I01OIOV07VZIHK20UmYUzpViXyU7bb/9e3i80ZibidLfQSQItGUADSGKDO0oDrmjI2pOYnC0g0ULrJCzxv5UNhSU+yt7Q8AFm+AxdrFWBzz7htWKqKNU++/4GxQwuRwleL/D94hIfjAIffnlJQQYA+YVK7fWgFFB+CWnFAHOhKgUADaWhwf6rRbqwwC/R8FmVvukp/WqB0pkSXYBSMIr8EsVETMgUohQAVlA4IEwFAADwFgCdASqYABQAPtFUo0yoJKMiLmgBABoJZgCdMypRxqZA3f12WvRn/0PT06RvOx+gDocPWT/lvTh0xRig6DxTDhuojv/v/DynkL7p+snnH/UeInjI7677L/xehUz5fW3sFh6sjTkc2W3U5I1yJ2/qtAkswp2mfWxdRfWonkTyQC5kJRKvmnlyxSmS4qNhQt21lsXfHiGCZ/V+prm+Eb48OHUY4irC7Hq34eYbC5WgDLql4yKiTz7rSnmDz51ZWpAA/oYOrpWJdt5xgK9kOe5ssp4pfClTKdGCCABInj1yu2t0eiBtgyZ0ddpigzAERyXpzKdjCwB+uTyMsPQHbPHxNbpKc/chI+8aTGdN+YViOU3YHQIoW3/92NOcEz1D0Ani7jj74E9l7KHwg7MNe76pn0b0frghfMPM0Cwt3z61ELZ/k4wfRF/VqRwN4sT4fWozMtCE9DcKtdwiOFNzZyIuPdAZzgO9VaAWZE6mO6SujfR+/mkHjcW/tAeozq8qsHfi1Dzun+kdIqGCW9vs5MNuc6Vstb4CzKcJ6KVay/eJkT95Inon/ca3TEygM4zqa9sSxooMavDY7ZICEZRP8zbC8t/8u6dWSdRLZJnfynbEh4mL/wBmJ45WkgAB6LrKRd267Tz9+wTcSZzOngYsiJPE1vbGBKHVGcu0QR7jdNjbh4SMfJ156jlVyfDXF6VNj+v7SFYfxfzJaaTB7h2AeRAIIg19A53ZrbGdRWW9NPmGJNBlnePE4UwKhZBEjyax/AARLsDX8pCYUE2pYoMfSzWNp7U4Rksa67b6z7Qjkb+O8yVU7qNydfkuKt9k3v8NQwIpPj6iy2de7i9z2wj3c9BUjTNTVWJw1E8xFOhg+nb48ZyAtXtsI5qc80thnw9ju2b3j9NscE9cxnM1DGm2s/7flAeOwd4TTZni2LH6Xb9XGreP7RpQZY4lflXK769VJ4u0FZHOxx3B7P4c5VYBk9P3uf3sHatScg5Q0eMvWiaENBDvwY93ME4NJLlF488+G7XfYepYxez/DeWW1IymIolmTPQFz2s0uJjiY7yINB/SXpxl43yE9kNfnPz2d/9UNTD4uP7lFznJtTl23+NpDEUnd7CT8CONnJ0M6fwjR0BAoCoIDsSHV1X0J+/XBnpwR9LIKqzwBDQ220V5Sb/RV7Z+j4t8Ce5zLeMyKywl+v0/Wfr+Mzkhe/mVyyR0/KmeD8xrtFajSRb1tlUw4VEKdTY9UVnEk7r1Y7xzyZJOfr/GtEFtLm3zSR0MRdYD7jPgLqgj5OiV1l3Y+8oAWPxsb7uE+SXMH9mWd03pCx93OxgQimuSbHZ/XjPmbAsXFi0UM9R7enmGyVk9DUZiIMyTLwxcpJ/N0ybnTWg4UmIBSh8tYlRERBx+bUBRApDF8ehaqE0zbdoZy9KYMsBawtqfO9DelbEqnzXT+hrARGHG+bdsgn5SAngXZCtHi8RcdhngLPnGuzKfrJcnKs163yq2RzHl3x3alADkDwzen3bRrX1Mqz5N5dtS6OXNoEVtHoCYuXESxao1bnNjHCysc4RKWNfZDitb66SoOGYxojc+He7MlN2tD8pypELArAiJQNMAroSOapkMtKtDoaI2jNHEWSwtzLdahCutx+P8yggQIZGdqz2sGKnFukgFwXasT4T3gDYai8vafXYVmIazVdmpZr+3c1Ws3HLuKiM0aKADb0oeDE041b336aiFVG7/yBAq4/tRklW3/8pUlAnSbJL0eAzBgXXFXa7yoFh+qB6hG7ozPjNQZEcHRftlKtrYH6B0qJcoelW6Fld7sLQAAAA=', 2172, 285],
    strada: ['data:image/webp;base64,UklGRtwCAABXRUJQVlA4WAoAAAAQAAAAnwAACQAAQUxQSEYBAAABuYzof2goR5LkSJIWMrX8HwVHDUaVVYv3bSX3Nol/ihFQBMz9IyZgAn76hzf2a3+ad/yd8hfzrRkKn/0L/699b3LYgaEze9zTA3KnhgRZPW2e++VRIHLYNjKPN+JoPDPhTuHF51afuWfvPSGjwxhsPuBH94UkTxLIRUhesFUmhJ8vCRf5mQI/RZJsjrlIThNClsmXLi3APl1e+ITJ5eRzh19K5gEI+aR5Njs/3eVAIPCSXYPwJE/yI0KIhYcUcpVnSEK0AfJSngS4YhGhi5Cr+TEBrpC8cBogB8ALQEIgJ7IMryDhtUaWIYCHpIMBkgEYGHSQOEorIePcEz42EeJoEoAkSQASa8l8jx/dn7mJZ0Qr8QbjKcbd7O3Mf5PcG6snkTHiufedbGf2jgg3eCtj4cYWcqNtBkxIpu3NPkwbbWSPB3G6BVZQOCBwAQAAUAcAnQEqoAAKAD7FUKFLp6SjIbM1XfjwGIlnPX3+sgFVopQdS4VbR+PeLU6XESjcc3v8N2Pf3BZyCPxpz95WtMUFlADh63f2kH/RDGLGJzbOosytp5F6i+yMmeUT/+k0wkg15cqbl2X8u0dMzj3bHqwKGcNjDAhVczv/58SyLoWvH0ZjRM9/15MEaaHP3qyFVhf4CMEaqD/zq5AKUGqRY2y45i9aLulSdZVTPpdUZMpQ8vtxZPh/z0rPJ6YnL16din/GnKdcNNeitjZuhERlEKgpfmR5dOGtdiSkL1TL1675KWxBRwP+O7k1h8mllxByQBobxAxGVx+kwgiTMOZsh7wHtC51L7jDvyY1jqS2s8qrPPfzlySm/biD3X0RgQLKQiIs4+6115RCqfl3prfx5dn+zwHPRXzWZd/KSYwXmioUEmYvWCbCkxletv8vzhHjPRPMzQl6rYmPjpy5P2qmqXlbH6bBlibsOiCy4Y/QAAA=', 2172, 136]
  };
  function scambiaSfondo() { if (!SF_VERE) return; Object.keys(SF_VERE).forEach(function (k) { if (pronta(SF_VERE[k])) SF[k] = SF_VERE[k]; }); SF_VERE = null; }
  Object.keys(SF_ANTEPRIME).forEach(function (k) {
    var a = SF_ANTEPRIME[k], mini = new Image();
    mini.onload = function () {
      if (!SF_VERE) return;                          // le vere hanno già fatto prima
      var c = document.createElement('canvas'); c.width = mini.naturalWidth; c.height = mini.naturalHeight;
      c.getContext('2d').drawImage(mini, 0, 0);
      c.naturalWidth = a[1]; c.naturalHeight = a[2]; c.complete = true;   // si fa passare per l'immagine vera: stesse misure
      SF[k] = c;
    };
    mini.src = a[0];
  });
  ['cielo.jpg', 'colline.webp', 'palazzi.webp', 'eur.webp', 'garbatella.webp', 'strada.webp', 'torre-telecom.webp', 'centro-idrico.webp', 'bar-568.webp', 'metro-laurentina.webp', 'lupa.webp', 'pizzeria-kebab.webp'].forEach(function (n) {
    var img = new Image(), k = n.split('.')[0];
    if (SF_ANTEPRIME[k]) {
      SF_VERE[k] = img; SF_ATTESE++;
      img.onload = img.onerror = function () { if (--SF_ATTESE <= 0) scambiaSfondo(); };
    } else SF[k] = img;
    img.src = 'sfondo/' + n + '?v=3';
  });
  setTimeout(scambiaSfondo, 15000);                  // se una non arriva mai, le altre non restano sfocate
  var SF_S = H / 724;                      // scala unica delle strisce: il cielo riempie lo schermo, niente zoom
  var STRADA_Y = H + 1 - 136 * SF_S;       // la striscia della strada (136 px) poggia sul fondo dello schermo
  var QUARTIERE_M = 1000;
  // ordine dei tratti: i quartieri di città separati dalla campagna, poi si ricomincia
  // quartieri a ciclo (palazzi = Laurentina): colline, Laurentina, EUR, Garbatella, EUR, Laurentina
  var QUARTIERI = ['colline', 'palazzi', 'eur', 'garbatella', 'eur', 'palazzi'];
  // un monumento su ogni giuntura, a giro: la giuntura k sta fra il quartiere k-1 e il quartiere k
  var GIUNTURE = [
    { img: 'metro-laurentina', alto: 185, giu: 8 },          // colline → Laurentina
    { img: 'torre-telecom', alto: 400 },                      // Laurentina → EUR
    { img: 'lupa', alto: 150, giu: 6 },                       // EUR → Garbatella
    { img: 'bar-568', alto: 128, giu: 6 },                    // Garbatella → EUR
    { img: 'pizzeria-kebab', alto: 136, giu: 6 },             // EUR → Laurentina
    { img: 'centro-idrico', alto: 340, sposta: 0.1 }          // Laurentina → colline (centro idrico Acea)
  ];
  var GIUNTURA_X = W * 0.6;                // la giuntura k arriva qui sullo schermo intorno al metro k·QUARTIERE_M
  function pronta(img) { return img && img.complete && img.naturalWidth > 0; }
  // copia dell'immagine già ridimensionata alla misura in cui va disegnata (in pixel veri dello schermo):
  // ridurre ogni frame immagini grandi come le torri o le strisce era la parte più pesante del disegno
  // lontano = sfondo: meno saturo e con un velo d'aria azzurrina, così ostacoli, canne e personaggi si staccano
  var SFONDO_SAT = 0.7, SFONDO_FOSCHIA = 0.1, FOSCHIA = [196, 214, 236];
  function lontano(x, cw, ch) {
    try {
      var d = x.getImageData(0, 0, cw, ch), a = d.data, s = SFONDO_SAT, f = SFONDO_FOSCHIA;
      for (var i = 0; i < a.length; i += 4) {
        if (!a[i + 3]) continue;
        var l = 0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2];
        a[i] = (l + (a[i] - l) * s) * (1 - f) + FOSCHIA[0] * f;
        a[i + 1] = (l + (a[i + 1] - l) * s) * (1 - f) + FOSCHIA[1] * f;
        a[i + 2] = (l + (a[i + 2] - l) * s) * (1 - f) + FOSCHIA[2] * f;
      }
      x.putImageData(d, 0, 0);
    } catch (e) {}                                   // (file:// o immagine non leggibile: resta com'è)
  }
  var CACHE_MISURE = 6;
  function cache(img, w, h, sfumato) {
    var cw = Math.max(1, Math.ceil(w * scala)), ch = Math.max(1, Math.ceil(h * scala));
    var c = img._cache || (img._cache = { misure: {}, ordine: [] }), k = cw + 'x' + ch;
    var cv = c.misure[k];
    if (!cv) {
      cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
      var x = cv.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, cw, ch);
      if (sfumato) lontano(x, cw, ch);
      // tiene qualche misura (la canna sta sia in strada sia nell'HUD: con una misura sola la rifaceva a ogni frame)
      c.misure[k] = cv; c.ordine.push(k);
      if (c.ordine.length > CACHE_MISURE) delete c.misure[c.ordine.shift()];
    }
    return cv;
  }
  // ripete una striscia: par = velocità rispetto alla strada
  function striscia(par, larg, disegna) {
    var L = scorrimento * par, i0 = Math.floor(L / larg);
    for (var i = i0; i * larg - L < VIS_W; i++) disegna(i, Math.floor(i * larg - L));
  }
  // il cielo è lontanissimo: non si zooma, copre sempre lo schermo
  function cielo() {
    if (pronta(SF.cielo)) {
      var cw = Math.ceil(SF.cielo.naturalWidth * SF_S);
      var cc = cache(SF.cielo, cw + 1, H);
      var L = scorrimento * 0.03, i0 = Math.floor(L / cw);
      for (var i = i0; i * cw - L < W; i++) ctx.drawImage(cc, Math.floor(i * cw - L), 0, cw + 1, H);
    } else {
      var gr = ctx.createLinearGradient(0, 0, 0, STRADA_Y);
      gr.addColorStop(0, '#4a86d8'); gr.addColorStop(1, '#f3dfb4');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    }
  }
  function sfondo() {
    // 2. palazzi o colline: N ripetizioni per tratto, la parallasse è scelta perché un tratto duri QUARTIERE_M metri
    if (pronta(SF.palazzi) && pronta(SF.colline)) {
      var qw = Math.round(SF.palazzi.naturalWidth * SF_S);
      var N = Math.max(1, Math.round(QUARTIERE_M * 40 * 0.32 / qw));
      var par = N * qw / (QUARTIERE_M * 40);
      var L = scorrimento * par - GIUNTURA_X;           // in coordinate dello strato, la giuntura k è a x = k·N·qw
      var fondo = STRADA_Y + 4, T = N * qw;
      // ogni tratto ripete la sua striscia (larghe diverse) ed è tagliato alla giuntura, dove sta un monumento
      for (var q = Math.floor(L / T); q * T - L < VIS_W; q++) {
        var img = SF[QUARTIERI[((q % QUARTIERI.length) + QUARTIERI.length) % QUARTIERI.length]];
        if (!pronta(img)) img = SF.palazzi;
        var x0 = q * T - L, x1 = x0 + T, iw = Math.round(img.naturalWidth * SF_S), h = img.naturalHeight * SF_S;
        var cv = cache(img, iw + 1, h, true), taglia = x0 > 0 || x1 < VIS_W;
        if (taglia) { ctx.save(); ctx.beginPath(); ctx.rect(Math.max(0, x0), H - VIS_H, Math.min(VIS_W, x1) - Math.max(0, x0), VIS_H); ctx.clip(); }
        for (var xi = x0 + Math.max(0, Math.floor(-x0 / iw)) * iw; xi < Math.min(x1, VIS_W); xi += iw)
          ctx.drawImage(cv, Math.floor(xi), fondo - h, iw + 1, h);
        if (taglia) ctx.restore();
      }
      // un monumento su ogni giuntura (km 1, 2, 3…), secondo i quartieri che unisce
      for (var k = Math.max(1, Math.floor((L - 400) / (N * qw))); k * N * qw - L < VIS_W + 400; k++) {
        var mo = GIUNTURE[(k - 1) % GIUNTURE.length], mi = SF[mo.img];
        if (!pronta(mi)) continue;
        var mh = mo.alto, mw = mi.naturalWidth * mh / mi.naturalHeight;
        var mx = k * N * qw - L - mw / 2 + (mo.sposta || 0) * mw;   // sposta: decentrato a destra
        if (mx + mw < 0 || mx > VIS_W) continue;
        ctx.drawImage(cache(mi, mw, mh, true), Math.floor(mx), fondo + (mo.giu || 28) - mh, mw, mh);
      }
    }
    // 3. strada
    if (pronta(SF.strada)) {
      var sw = Math.round(SF.strada.naturalWidth * SF_S), sh = SF.strada.naturalHeight * SF_S;
      var cs = cache(SF.strada, sw + 1, sh);
      striscia(1, sw, function (i, x) { ctx.drawImage(cs, x, STRADA_Y, sw + 1, sh); });
    } else {
      ctx.fillStyle = '#4a4550'; ctx.fillRect(0, STRADA_Y, VIS_W, H - STRADA_Y);
    }
  }

  /* prepara in anticipo, un'immagine alla volta, le copie sbiadite di quartieri e monumenti alla misura dello schermo:
     sbiadirle (getImageData) costa decine di ms, e farlo in corsa quando compare un quartiere nuovo dava uno scatto */
  var preparaTimer = null;
  function preparaSfondo() {
    clearTimeout(preparaTimer);
    var lista = [];
    QUARTIERI.forEach(function (n) { if (lista.indexOf(n) < 0) lista.push(n); });
    GIUNTURE.forEach(function (mo) { lista.push(mo); });
    (function prossima() {
      if (!lista.length) return;
      if (stato === 'gioco') { preparaTimer = setTimeout(prossima, 1500); return; }   // in corsa non si ruba tempo al disegno
      var x = lista.shift(), img = SF[typeof x === 'string' ? x : x.img];
      if (!pronta(img)) { lista.push(x); preparaTimer = setTimeout(prossima, 400); return; }
      if (typeof x === 'string') cache(img, Math.round(img.naturalWidth * SF_S) + 1, img.naturalHeight * SF_S, true);
      else cache(img, img.naturalWidth * x.alto / img.naturalHeight, x.alto, true);
      preparaTimer = setTimeout(prossima, 60);
    })();
  }

  // oggetti disegnati da Leo: la canna (al posto della birra) e la ragazza accovacciata (al posto della sedia)
  var OGG = {};
  ['canna', 'bifase', 'trifase', 'pringles', 'ragazza-a-terra', 'durex', 'transenna', 'juve', 'lazio', 'carabiniere', 'pesce-spada', 'aygo', 'jet', 'quattro-quadri', 'super-santos', 'punto', 'punto-ruota', 'carrello', 'carrello-davanti', 'biscotto', 'pappagallo', 'suppli', 'arancino'].forEach(function (n) {
    var img = new Image(); img.src = 'ogg/' + n + '.webp?v=1'; OGG[n] = img;
  });
  // contorno nero sottile (BORDO px) attorno a ostacoli e nemici, per farli notare meglio:
  // si fa la sagoma nera dell'immagine e la si stampa tutt'intorno, poi sopra l'immagine
  var BORDO = 1, SAGOMA = document.createElement('canvas');
  function bordoPx() { return Math.ceil(BORDO * scala); }
  function conBordo(src, out) {
    var r = bordoPx(), w = src.width + r * 2, h = src.height + r * 2;
    if (SAGOMA.width !== src.width || SAGOMA.height !== src.height) { SAGOMA.width = src.width; SAGOMA.height = src.height; }
    var sx = SAGOMA.getContext('2d');
    sx.globalCompositeOperation = 'copy'; sx.drawImage(src, 0, 0);
    sx.globalCompositeOperation = 'source-in'; sx.fillStyle = '#000'; sx.fillRect(0, 0, src.width, src.height);
    sx.globalCompositeOperation = 'source-over';
    if (out.width !== w || out.height !== h) { out.width = w; out.height = h; }
    var ox = out.getContext('2d');
    ox.clearRect(0, 0, w, h);
    for (var i = 0; i < 8; i++) { var a = i / 8 * Math.PI * 2; ox.drawImage(SAGOMA, r + Math.cos(a) * r, r + Math.sin(a) * r); }
    ox.drawImage(src, r, r);
    return out;
  }
  // l'immagine col bordo, già alla misura giusta (in cache come cache())
  function contorno(img, w, h) {
    var src = cache(img, w, h), k = src.width + 'x' + src.height;
    if (!img._bordo || img._bordo.k !== k) img._bordo = { k: k, cv: conBordo(src, document.createElement('canvas')) };
    return img._bordo.cv;
  }
  // disegna un'immagine col bordo: (x, y, w, h) è dove andrebbe l'immagine senza bordo
  function conContorno(img, x, y, w, h) {
    var p = bordoPx() / scala;
    ctx.drawImage(contorno(img, w, h), x - p, y - p, w + p * 2, h + p * 2);
  }
  function disegnaOgg(nome, cx, fondo, dh, bordo) {        // centrata in orizzontale, appoggiata su "fondo"
    var img = OGG[nome];
    if (!pronta(img)) return false;
    var dw = dh * img.naturalWidth / img.naturalHeight;
    if (bordo) conContorno(img, Math.round(cx - dw / 2), Math.round(fondo - dh), dw, dh);
    else ctx.drawImage(cache(img, dw, dh), Math.round(cx - dw / 2), Math.round(fondo - dh), dw, dh);
    return true;
  }
  function imgCanna() { var n = CANNE_GIAN[(g && g.valCanna || 1) - 1]; return pronta(OGG[n]) ? OGG[n] : OGG.canna; }
  function birra(b) {
    var y = b.y + Math.sin(g.t * 5 + b.x * 0.02) * 4;
    if (b.carrello) {
      ctx.save(); ctx.fillStyle = 'rgba(255,92,138,.22)'; ctx.beginPath(); ctx.arc(b.x, y - 6, 30 + Math.sin(g.t * 6) * 3, 0, TAU); ctx.fill(); ctx.restore();
      disegnaCarrello(b.x + 2, y + 18, Math.sin(g.t * 4) * 0.08, 0, true);
      return;
    }
    ctx.save(); ctx.translate(b.x, y);
    ctx.fillStyle = 'rgba(228,179,60,.25)'; ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
    if (b.pringles) {
      ctx.fillStyle = 'rgba(120,220,90,.3)'; ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
      ctx.rotate(Math.sin(g.t * 3 + b.x * 0.01) * 0.15);
      if (disegnaOgg('pringles', 0, 21, 42)) { ctx.restore(); return; }
    }
    var IC = imgCanna();
    if (pronta(IC)) {
      var cw = 46, ch = cw * IC.naturalHeight / IC.naturalWidth;
      ctx.rotate(Math.sin(g.t * 3 + b.x * 0.01) * 0.12);
      ctx.drawImage(cache(IC, cw, ch), -cw / 2, -ch / 2, cw, ch);
      ctx.restore(); return;
    }
    ctx.fillStyle = '#e4b33c'; ctx.fillRect(-9, -12, 18, 26);
    ctx.fillStyle = '#fff6dc'; ctx.fillRect(-10, -18, 20, 8);
    ctx.strokeStyle = '#e4b33c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(11, 0, 6, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    ctx.restore();
  }

  function ostacolo(o) {
    var t = o.t, cx = o.x + o.w / 2, ok;
    if (o.volo !== undefined && !t.aria && o.tipo !== 'castello') { disegnaVolo(o); return; }   // sbalzato (carrello, sgambetto, canna)
    if (o.tipo === 'durex') {
      ok = true;
      for (var i = 0; i < o.quante; i++) ok = disegnaOgg('durex', cx + (i % 2 ? 3 : -2), TERRA + 1 - i * t.h, t.dh, true) && ok;
    } else if (o.tipo === 'pila') {
      ok = true;                                   // dall'alto in giù: quelle sopra restano dietro a quelle sotto
      for (var ip = 2; ip >= 0; ip--) ok = disegnaOgg('transenna', cx + (ip === 1 ? 4 : -2), TERRA + 2 - ip * PILA_PASSO, t.dh, true) && ok;
    } else if (o.tipo === 'sgabello') {
      ok = disegnaOgg('ragazza-a-terra', cx, TERRA + 2, t.dh, true);
      ok = disegnaOgg(o.squadra, cx + SGABELLO_DX, TERRA + 2 - SGABELLO_PIEDI, TIPI[o.squadra].dh, true) && ok;
    } else if (o.tipo === 'castello') {
      ok = disegnaCastello(o);
    } else if (t.aria) {
      ok = disegnaOgg(t.img, cx - 8, TERRA - (o.aria || t.aria) + t.dh / 2 + Math.sin(g.t * 4 + o.x * 0.01) * 3, t.dh, true);
    } else if (o.volo !== undefined) { disegnaVolo(o); return; }
    else if (o.tipo === 'aygo') {
      // ruota attorno al centro in basso: muso giù quando frena, su quando riparte
      ctx.save(); ctx.translate(cx, TERRA + 2); ctx.rotate(o.beccheggio || 0); ctx.translate(-cx, -TERRA - 2);
      ok = disegnaOgg(t.img, cx, TERRA + 2, t.dh, true);
      if (ok) { ruoteAygo(cx, t, o.giro); if (o.matto && (o.matto.fase === 'frena' || o.matto.fase === 'ferma')) stopAygo(cx, t); }
      ctx.restore();
    }
    else ok = disegnaOgg(t.img, cx, TERRA + 2, t.dh, true);
    if (!ok) { var bx = boxOstacolo(o); ctx.fillStyle = '#6b4a2b'; ctx.fillRect(bx.x, bx.y, bx.w, bx.h); }
  }

  // ruote dell'Aygo ritagliate dall'immagine: girano mentre ti viene incontro
  var AYGO_RUOTE = [[71.0, 180.1, 39.4], [345.3, 178.8, 40.6]], ruoteAygoImg = null;
  // stop rossi accesi sul fanale posteriore (a destra: l'Aygo viene verso Marf)
  function stopAygo(cx, t) {
    var img = OGG.aygo, k = t.dh / img.naturalHeight, x0 = cx - t.dh * img.naturalWidth / img.naturalHeight / 2, y0 = TERRA + 2 - t.dh;
    var x = x0 + 376 * k, y = y0 + 88 * k, acceso = 0.75 + 0.25 * Math.sin(g.t * 40);
    ctx.globalAlpha = 0.45 * acceso; ctx.fillStyle = '#ff2a1a';
    ctx.beginPath(); ctx.arc(x, y, 13, 0, TAU); ctx.fill();
    ctx.globalAlpha = acceso; ctx.fillStyle = '#ff5a3c';
    ctx.beginPath(); ctx.ellipse(x, y, 3.5, 6, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
  }
  // castello di carte di Durex: le carte in piedi a coppie, una scatola piatta, e quando crolla le scatole cadono
  function disegnaCastello(o) {
    var img = OGG.durex;
    if (!pronta(img)) return false;
    var cv = contorno(img, CARTA_L, CARTA_T), p = bordoPx() / scala;
    (o.crollo || CASTELLO.carte.map(function (c) { return { x: c[0], y: c[1], r: c[2] }; })).forEach(function (c) {
      ctx.save(); ctx.translate(o.x + c.x, TERRA + 1 + c.y); ctx.rotate(c.r);
      ctx.drawImage(cv, -CARTA_L / 2 - p, -CARTA_T / 2 - p, CARTA_L + p * 2, CARTA_T + p * 2);
      ctx.restore();
    });
    return true;
  }
  function ruoteAygo(cx, t, giro) {
    var img = OGG.aygo, nw = img.naturalWidth, nh = img.naturalHeight;
    if (!ruoteAygoImg) ruoteAygoImg = AYGO_RUOTE.map(function (r) {
      var d = Math.ceil(r[2] * 2), c = document.createElement('canvas'); c.width = c.height = d;
      var x = c.getContext('2d'); x.beginPath(); x.arc(d / 2, d / 2, r[2] - 0.5, 0, TAU); x.clip();
      x.drawImage(img, r[0] - d / 2, r[1] - d / 2, d, d, 0, 0, d, d);
      var im = new Image(); im.src = c.toDataURL(); return im;
    });
    var k = t.dh / nh, dw = t.dh * nw / nh, x0 = Math.round(cx - dw / 2), y0 = Math.round(TERRA + 2 - t.dh);
    AYGO_RUOTE.forEach(function (r, i) {
      if (pronta(ruoteAygoImg[i])) ruotaAuto(ruoteAygoImg[i], r[2], x0 + r[0] * k, y0 + r[1] * k, k, -(giro !== undefined ? giro : g.t * t.corre) / (r[2] * k));
    });
  }

  // fumo dei jet: tre sprite sfumati (rosso, bianco, verde) copiati con trasparenza, niente gradienti per frame
  var FUMO = {};
  [['rosso', '224,50,43'], ['bianco', '246,246,246'], ['verde', '31,163,74']].forEach(function (c) {
    var cv = document.createElement('canvas'); cv.width = cv.height = 64;
    var x = cv.getContext('2d'), r = x.createRadialGradient(32, 32, 2, 32, 32, 32);
    r.addColorStop(0, 'rgba(' + c[1] + ',1)'); r.addColorStop(0.55, 'rgba(' + c[1] + ',.7)'); r.addColorStop(1, 'rgba(' + c[1] + ',0)');
    x.fillStyle = r; x.fillRect(0, 0, 64, 64); FUMO[c[0]] = cv;
  });
  function disegnaFumo() {
    for (var i = 0; i < g.fumo.length; i++) {
      var p = g.fumo[i], u = p.t / 5, r = 9 + 16 * Math.sqrt(u);
      ctx.globalAlpha = 0.75 * (1 - u) * (1 - u);
      ctx.drawImage(FUMO[p.c], p.x - r, p.y - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
  }
  var BOLLA = (function () {
    var cv = document.createElement('canvas'); cv.width = cv.height = 128;
    var x = cv.getContext('2d'), r = x.createRadialGradient(64, 64, 30, 64, 64, 64);
    r.addColorStop(0, 'rgba(140,230,255,0)'); r.addColorStop(0.8, 'rgba(140,230,255,.35)'); r.addColorStop(0.95, 'rgba(220,250,255,.9)'); r.addColorStop(1, 'rgba(220,250,255,0)');
    x.fillStyle = r; x.fillRect(0, 0, 128, 128); return cv;
  })();
  function scoppiaScudo() { g.scoppio = g.t; }
  function disegnaScudo() {          // bolla delle pringles: lampeggia quando sta per finire, scoppia al primo colpo
    var u = g.scoppio !== undefined ? (g.t - g.scoppio) / 0.3 : 2;
    if (u < 1) {
      var ys = g.marf.y - ((g.marf.giu || g.marf.corridoio) && g.marf.aTerra ? 24 : 50), rs = 64 * (1 + u * 0.8);
      ctx.globalAlpha = 1 - u; ctx.drawImage(BOLLA, MARF_X - rs, ys - rs, rs * 2, rs * 2); ctx.globalAlpha = 1;
    }
    if (!g.scudo || g.scudo <= 0 || stato !== 'gioco') return;
    if (g.scudo < 1.5 && Math.floor(g.scudo * 8) % 2) return;
    var y = g.marf.y - ((g.marf.giu || g.marf.corridoio) && g.marf.aTerra ? 24 : 50), r = 64 + Math.sin(g.t * 6) * 3;
    ctx.drawImage(BOLLA, MARF_X - r, y - r, r * 2, r * 2);
  }
  function disegnaJet(j) { disegnaOgg('jet', j.x + JET_DH * 1.36, j.y + JET_DH / 2, JET_DH, true); }
  function avvisoJet() {
    if (g.jetAvviso <= 0 || Math.floor(g.jetAvviso * 6) % 2) return;
    ctx.save(); ctx.fillStyle = '#d2452f'; ctx.font = 'italic 700 41px "Chakra Petch", sans-serif'; ctx.textAlign = 'center';
    JET_POS.forEach(function (p) { ctx.fillText('!', W - 24 - p[0] * 0.1, TERRA - p[1] + 12); });
    ctx.restore();
  }

  /* ── Marf: ricci neri, giacca nera aperta, felpa blu-grigia, jeans, sneakers ── */
  // Marf si disegna solo col rig dei pezzi: finché il foglio non è caricato non compare niente
  function marf() { if (PEZZI.pronto) marfNuovo(); }
  // Marf accovacciato nel carrello: il cestello sta davanti a lui; abbassandosi sparisce quasi tutto dentro
  function marfNelCarrello() {
    var m = g.marf, c = g.carrello, giu = m.giu ? 34 : 0;
    var sobbalza = m.aTerra ? Math.sin(c.giro * 0.09) * 1.2 : 0, inclina = m.aTerra ? 0 : -0.06;
    if (c.trema > 0) inclina += Math.sin(g.t * 60) * 0.12 * (c.trema / 0.35);      // appena presa una botta
    disegnaCarrello(MARF_X, m.y + sobbalza, inclina, c.giro, false, 'dietro');
    ctx.save(); ctx.beginPath(); ctx.rect(-50, -1000, VIS_W + 100, m.y - 36 + 1000); ctx.clip();          // le gambe restano nel cestello
    ctx.translate(4, -46 + giu);
    marf();
    ctx.restore();
    disegnaCarrello(MARF_X, m.y + sobbalza, inclina, c.giro, false, 'davanti');
    // quanto manca: barretta sopra la testa
    var u = Math.max(0, c.t / (c.max || CARRELLO_T));
    if (c.meno && c.meno.t > 0) {                     // "-5 s" quando una botta toglie tempo
      ctx.save(); ctx.globalAlpha = Math.min(1, c.meno.t * 2); ctx.textAlign = 'center'; ctx.font = 'italic 700 20px "Chakra Petch", sans-serif';
      ctx.fillStyle = '#ff5c8a'; ctx.fillText('-' + c.meno.q + ' s', MARF_X, m.y - 160 - (0.9 - c.meno.t) * 26); ctx.restore();
    }
    if (g.cannaCestello > 0) {                        // "+1" della canna finita nel cestello
      ctx.save(); ctx.globalAlpha = Math.min(1, g.cannaCestello * 2); ctx.textAlign = 'center'; ctx.font = 'italic 700 20px "Chakra Petch", sans-serif';
      ctx.fillStyle = '#e4b33c'; ctx.fillText('+1', MARF_X + 46, m.y - 120 - (0.9 - g.cannaCestello) * 30); ctx.restore();
    }
    ctx.fillStyle = 'rgba(9,9,11,.7)'; ctx.fillRect(MARF_X - 30, m.y - 152, 60, 6);
    ctx.fillStyle = u < 0.25 && Math.sin(g.t * 20) > 0 ? '#ff5c8a' : '#e4b33c'; ctx.fillRect(MARF_X - 29, m.y - 151, 58 * u, 4);
  }
  /* ── Personaggi a pezzi: i fogli disegnati da Leo, scontornati e montati su uno scheletro ──
     I dati vengono dallo script che taglia i fogli: per ogni pezzo il rettangolo nell'atlante
     (scala 0.25), l'origine e il perno in pixel del foglio originale (girato verso destra),
     la lunghezza delle ossa; anca e spalla sono punti del foglio. K porta i pixel nel mondo. */
  var RIG_DATI = {"marf":{"atlante":{"testa":[0,0,87,92],"busto":[89,0,91,165],"braccio":[182,0,41,95],"braccioDietro":[225,0,41,95],"avambraccio":[268,0,34,83],"avambraccioDietro":[304,0,34,83],"coscia":[340,0,44,101],"cosciaDietro":[386,0,44,101],"stinco":[432,0,36,93],"stincoDietro":[470,0,36,93],"piede":[508,0,56,33],"piedeDietro":[566,0,56,33]},"parti":{"testa":{"o":[1060,9],"w":346,"h":368,"p":[155,356]},"busto":{"o":[1046,354],"w":364,"h":658},"braccio":{"o":[546,88],"w":163,"h":381,"p":[82,62],"L":295},"avambraccio":{"o":[575,593],"w":137,"h":333,"p":[65,32]},"coscia":{"o":[48,64],"w":177,"h":405,"p":[87,51],"L":330},"stinco":{"o":[62,484],"w":144,"h":371,"p":[68,26],"L":330},"piede":{"o":[1215,862],"w":224,"h":132,"p":[47,25]}},"anca":[1215,940],"spalla":[1105,572],"testaGiu":35},"ragazza":{"atlante":{"busto":[0,0,109,242],"braccio":[111,0,45,90],"braccioDietro":[158,0,45,90],"avambraccio":[205,0,38,115],"avambraccioDietro":[245,0,38,115],"coscia":[285,0,54,112],"cosciaDietro":[341,0,54,112],"stinco":[397,0,29,75],"stincoDietro":[428,0,29,75],"piede":[459,0,55,30],"piedeDietro":[516,0,55,30]},"parti":{"busto":{"o":[1070,29],"w":437,"h":969},"braccio":{"o":[576,88],"w":178,"h":359,"p":[92,52],"L":280},"avambraccio":{"o":[596,477],"w":151,"h":461,"p":[72,33]},"coscia":{"o":[26,97],"w":215,"h":448,"p":[104,53],"L":370},"stinco":{"o":[99,559],"w":114,"h":301,"p":[51,16],"L":265},"piede":{"o":[1299,867],"w":220,"h":120,"p":[41,18]}},"anca":[1290,915],"spalla":[1200,560],"testaGiu":0}};
  var RIG = {};
  Object.keys(RIG_DATI).forEach(function (nome) {
    var d = RIG_DATI[nome], img = new Image();
    var r = { d: d, img: img, pronto: false, K: 0.062 };
    r.gamba = d.parti.coscia.L + d.parti.stinco.L + (d.parti.piede.h - d.parti.piede.p[1]); // anca → suola
    img.onload = function () { r.pronto = true; };
    img.src = 'personaggi/' + nome + '-pezzi.webp?v=3';
    RIG[nome] = r;
  });
  var PEZZI = RIG.marf;

  function pezzoR(R, nome, dietro, ang) {
    var pt = R.d.parti[nome], at = R.d.atlante[nome + (dietro ? 'Dietro' : '')], k = R.K;
    ctx.save(); ctx.rotate(-ang);
    ctx.drawImage(R.img, at[0], at[1], at[2], at[3], -pt.p[0] * k, -pt.p[1] * k, pt.w * k, pt.h * k);
    ctx.restore();
  }
  function lungo(R, nome, ang) { var L = R.d.parti[nome].L * R.K; ctx.translate(Math.sin(ang) * L, Math.cos(ang) * L); }
  function gambaR(R, dietro, coscia, stinco, piede, anca) {
    ctx.save(); ctx.translate(dietro ? -4 : 3, anca);
    ctx.save(); lungo(R, 'coscia', coscia);
    ctx.save(); lungo(R, 'stinco', stinco);
    pezzoR(R, 'piede', dietro, piede);
    ctx.restore();
    pezzoR(R, 'stinco', dietro, stinco);
    ctx.restore();
    pezzoR(R, 'coscia', dietro, coscia);
    ctx.restore();
  }
  function braccioR(R, dietro, omero, avamb, inMano) {
    var k = R.K, A = R.d.anca, Sp = R.d.spalla;
    ctx.save(); ctx.translate((Sp[0] - A[0] - (dietro ? 12 : 0)) * k, (Sp[1] - A[1]) * k);
    ctx.save(); lungo(R, 'braccio', omero);
    if (inMano) inMano(avamb);                      // la canna nella mano, dietro alle dita
    pezzoR(R, 'avambraccio', dietro, avamb);
    ctx.restore();
    pezzoR(R, 'braccio', dietro, omero);
    ctx.restore();
  }
  // disegna il personaggio con l'origine sui piedi; anca = y dell'anca (negativa)
  function personaggio(R, anca, po, inMano) {
    var k = R.K, A = R.d.anca, pt = R.d.parti, piega = po.lean, testaAng = po.head;
    ctx.save(); ctx.translate(0, anca); ctx.rotate(-piega);
    braccioR(R, true, po.bB, po.gB);              // braccio lontano, dietro a tutto
    ctx.restore();
    gambaR(R, true, po.cB, po.sB, po.fB, anca);
    gambaR(R, false, po.cA, po.sA, po.fA, anca);
    ctx.save(); ctx.translate(0, anca); ctx.rotate(-piega);
    if (pt.testa) {                                // testa separata: dietro al busto, così il cappuccio copre il collo
      var t = pt.testa;
      ctx.save();
      ctx.translate((t.o[0] + t.p[0] - A[0]) * k, (t.o[1] + t.p[1] + R.d.testaGiu - A[1]) * k);
      pezzoR(R, 'testa', false, testaAng || 0);
      ctx.restore();
    }
    var b = R.d.atlante.busto;
    ctx.drawImage(R.img, b[0], b[1], b[2], b[3], (pt.busto.o[0] - A[0]) * k, (pt.busto.o[1] - A[1]) * k, pt.busto.w * k, pt.busto.h * k);
    braccioR(R, false, po.bA, po.gA, inMano);
    ctx.restore();
  }
  // la canna in mano mentre carica il tiro: in fondo all'avambraccio, con la brace in avanti
  function cannaInMano(avamb) {
    var IC = imgCanna();
    if (!pronta(IC)) return;
    var pt = PEZZI.d.parti.avambraccio, mano = (pt.h - pt.p[1]) * PEZZI.K * 0.78;
    var cw = 38, ch = cw * IC.naturalHeight / IC.naturalWidth;
    ctx.save(); ctx.rotate(-avamb); ctx.translate(0, mano); ctx.rotate(avamb + 0.58);   // di nuovo dritta nel mondo: orizzontale, brace avanti
    var piena = g.tiro != null && g.tiro >= TIRO_MAX;
    if (piena) { ctx.shadowColor = '#ffd76a'; ctx.shadowBlur = 14 + 6 * Math.sin(g.t * 18); }
    ctx.drawImage(cache(IC, cw, ch), -cw / 2, -ch / 2, cw, ch);
    ctx.shadowBlur = 0;
    if (piena) luccichio(cw, ch);
    ctx.restore();
  }
  // carica piena: la canna luccica (stelline che si accendono e spengono lungo la canna)
  function luccichio(cw, ch) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 4; i++) {
      var ph = g.t * 3.1 + i * 0.37, k = ph - Math.floor(ph), s = Math.sin(k * Math.PI) * (5 + i % 2 * 3);
      var x = (((i * 0.29 + Math.floor(ph) * 0.61) % 1) - 0.5) * cw, y = ((i % 3) - 1) * ch * 0.6;
      ctx.fillStyle = 'rgba(255, 236, 160, ' + (0.4 + 0.6 * Math.sin(k * Math.PI)).toFixed(2) + ')';
      ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.25, y - s * 0.25); ctx.lineTo(x + s, y); ctx.lineTo(x + s * 0.25, y + s * 0.25);
      ctx.lineTo(x, y + s); ctx.lineTo(x - s * 0.25, y + s * 0.25); ctx.lineTo(x - s, y); ctx.lineTo(x - s * 0.25, y - s * 0.25); ctx.fill();
    }
    ctx.restore();
  }
  /* ── Animazione ──────────────────────────────────────────────────────────
     Come nei cutout animati: ogni movimento è fatto di pose chiave
     (contatto, carico, spinta, stacco, ritorno, passaggio, slancio per la corsa)
     interpolate con curve morbide (Catmull-Rom). Fra uno stato e l'altro
     (corsa, salto, atterraggio, scivolata) la posa non salta: ogni giuntura
     insegue quella nuova con una molla, quindi i passaggi sono sempre fluidi.
     L'anca si alza e si abbassa da sola tenendo il piede d'appoggio a terra. */
  var TAU = Math.PI * 2;
  var CHIAVI = ['cA', 'sA', 'fA', 'cB', 'sB', 'fB', 'bA', 'gA', 'bB', 'gB', 'lean', 'head'];

  function catmull(p0, p1, p2, p3, t) {
    var t2 = t * t, t3 = t2 * t;
    return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
  }
  // curva ciclica: chiavi [[tempo 0..1, valore], ...]
  function curva(k, t) {
    t = ((t % 1) + 1) % 1;
    var n = k.length, i = n - 1;
    for (var j = 0; j < n; j++) if (k[j][0] > t) { i = j - 1; break; }
    if (i < 0) i = n - 1;
    var a = k[i], b = k[(i + 1) % n];
    var ta = a[0], tb = b[0] <= ta ? b[0] + 1 : b[0], tt = t < ta ? t + 1 : t;
    var u = (tt - ta) / (tb - ta);
    return catmull(k[(i - 1 + n) % n][1], a[1], b[1], k[(i + 2) % n][1], u);
  }

  // Ciclo di corsa di una gamba (0 = il tallone tocca terra davanti).
  // coscia e piede sono angoli assoluti, ginocchio è relativo alla coscia (negativo = piegato).
  var CORSA = {
    coscia:    [[0, .55], [.12, .32], [.3, -.18], [.45, -.52], [.62, -.32], [.8, .58], [.92, .76]],
    ginocchio: [[0, -.12], [.12, -.55], [.3, -.28], [.45, -.32], [.62, -1.85], [.8, -1.6], [.92, -.45]],
    piede:     [[0, .3], [.12, 0], [.3, -.04], [.45, -.7], [.62, -.85], [.8, -.35], [.92, .15]],
    // braccio dello stesso lato: va indietro quando la gamba va avanti
    omero:     [[0, -.72], [.25, -.05], [.5, .8], [.75, .05]],
    gomito:    [[0, 1.2], [.25, 1.45], [.5, 1.9], [.75, 1.5]]
  };
  function posaCorsa(t, amp, out) {
    out = out || {};
    var cA = curva(CORSA.coscia, t) * amp, cB = curva(CORSA.coscia, t + .5) * amp;
    out.cA = cA; out.sA = cA + curva(CORSA.ginocchio, t); out.fA = curva(CORSA.piede, t);
    out.cB = cB; out.sB = cB + curva(CORSA.ginocchio, t + .5); out.fB = curva(CORSA.piede, t + .5);
    // le braccia arrivano un attimo dopo le gambe (sovrapposizione)
    out.bA = curva(CORSA.omero, t - .04) * amp; out.gA = out.bA + curva(CORSA.gomito, t - .04);
    out.bB = curva(CORSA.omero, t + .46) * amp; out.gB = out.bB + curva(CORSA.gomito, t + .46);
    var oscilla = Math.sin(TAU * 2 * t + 1.1);          // due passi per ciclo
    out.lean = 0.17 + 0.035 * oscilla;
    out.head = -0.6 * 0.035 * oscilla;                   // la testa compensa e resta stabile
    return out;
  }
  function mescola(a, b, u, out) {
    out = out || {};
    for (var i = 0; i < CHIAVI.length; i++) { var k = CHIAVI[i]; out[k] = a[k] + (b[k] - a[k]) * u; }
    return out;
  }
  function liscia(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }

  // pose fisse
  var P_SALITA = { cA: 1.25, sA: -.35, fA: -.3, cB: -.45, sB: -1.55, fB: -.9, bA: 2.5, gA: 2.75, bB: -.95, gB: -.45, lean: .2, head: -.05 };
  var P_CIMA   = { cA: 1.1, sA: -.45, fA: -.2, cB: .35, sB: -1.35, fB: -.6, bA: 1.9, gA: 2.5, bB: -.6, gB: .1, lean: .12, head: 0 };
  var P_DISCESA= { cA: .55, sA: .2, fA: .25, cB: -.15, sB: -.75, fB: -.3, bA: 1.55, gA: 1.85, bB: -1.25, gB: -.9, lean: .04, head: .05 };
  var P_PALLA  = { cA: 1.7, sA: -.6, fA: -.4, cB: 1.5, sB: -.8, fB: -.5, bA: 1.2, gA: 2.6, bB: .9, gB: 2.4, lean: .3, head: -.1 };
  var P_ATTERRA= { cA: .7, sA: -.55, fA: 0, cB: -.15, sB: -1.4, fB: -.2, bA: .55, gA: 1.4, bB: -.45, gB: .5, lean: .42, head: -.2 };
  // scivolata: il corpo ruota all'indietro di ROT_SCIVOLA, quindi questi angoli sono "nel corpo"
  var ROT_SCIVOLA = -1.25;
  var P_SCIVOLA= { cA: .37, sA: .4, fA: .6, cB: .85, sB: -.35, fB: .3, bA: -2.6, gA: -.15, bB: .55, gB: 3.1, lean: 0, head: -.8 };
  var P_COCCA  = { bA: -2.35, gA: -3.05, lean: -.05 };     // braccio caricato dietro la testa, canna in mano
  var P_LANCIO = { bA: 1.75, gA: 1.55 };                   // braccio teso in avanti appena tirato
  var P_TUFFO  = { cA: -.12, sA: -.35, fA: .5, cB: .05, sB: -.25, fB: .5, bA: 2.95, gA: 3.05, bB: 2.75, gB: 2.9, lean: 0, head: -.9 };
  var P_CARRELLO = { cA: 1.45, sA: -1.2, fA: .3, cB: 1.25, sB: -1.1, fB: .3, bA: 1.15, gA: 1.75, bB: .95, gB: 1.6, lean: .12, head: -.05 };   // accovacciato nel carrello, mani sul bordo
  var P_FERMO  = { cA: .08, sA: .02, fA: 0, cB: -.08, sB: -.12, fB: 0, bA: -.15, gA: .35, bB: .15, gB: .6, lean: .03, head: 0 };

  function nuovaAnim() {
    return { fase: 0, posa: null, anca: null, scivola: 0, giro: 0, atterra: 0, ripresa: 1, eraInAria: false, tmp: {}, tmp2: {} };
  }

  // quanto scende il punto più basso del piede (in unità del mondo), per tenere il piede a terra
  function piedeBasso(R, f) {
    var p = R.d.parti.piede, k = R.K, sn = Math.sin(f), cs = Math.cos(f);
    var yb = (p.h - p.p[1] - 6), x1 = -p.p[0], x2 = p.w - p.p[0];
    return Math.max(-x1 * sn + yb * cs, -x2 * sn + yb * cs) * k;
  }
  function altezzaAnca(R, po) {
    var k = R.K, L1 = R.d.parti.coscia.L * k, L2 = R.d.parti.stinco.L * k;
    var a = L1 * Math.cos(po.cA) + L2 * Math.cos(po.sA) + piedeBasso(R, po.fA);
    var b = L1 * Math.cos(po.cB) + L2 * Math.cos(po.sB) + piedeBasso(R, po.fB);
    return -Math.max(a, b);
  }
  function verso(cur, tgt, dt, vel) {
    var u = 1 - Math.exp(-dt * vel);
    for (var i = 0; i < CHIAVI.length; i++) { var k = CHIAVI[i]; cur[k] += (tgt[k] - cur[k]) * u; }
  }

  function atterraggio(vy) {
    var a = g.anim;
    a.atterra = Math.min(1, 0.45 + vy / 1600);
    a.ripresa = 0; a.giro = 0;
    polvere(MARF_X, g.marf.y, 7 + Math.floor(vy / 200), 1.4);
    if (g.marf.picchiata) { g.marf.picchiata = false; fx('thump', 0.8); }   // giù in aria: tonfo sordo
    else fx('atterra', Math.min(0.6, 0.2 + vy / 2400));
  }

  function animaTutto(dt) {
    if (!g) return;
    animaMarf(dt);
    animaRagazze(dt);
    aggiornaPolvere(dt);
    aggiornaDetriti(dt);
    aggiornaLinee(dt);
    aggiornaStelle(dt);
    if (g.risorge) aggiornaRisorge(dt);
    else if (g.rag) aggiornaRagdoll(dt);
    if (g.scuoti > 0) g.scuoti -= dt;   // qui e non in aggiorna: così si ferma anche a partita finita
  }

  function animaMarf(dt) {
    var a = g.anim, m = g.marf, R = PEZZI;
    if (!R || !R.pronto) return;
    if (!a.posa) a.posa = posaCorsa(a.fase, 1, {});
    var inGioco = stato === 'gioco', aTerra = stato !== 'gioco' || m.aTerra;
    var vel = inGioco ? g.vel : 380;
    var target;
    a.ripresa = Math.min(1, a.ripresa + dt * 3.2);

    if (g.volo && inGioco) {                           // in volo dalla Punto: braccia avanti come superman, poi a palla
      verso(a.posa, g.volo.fase === 'aria' ? P_TUFFO : P_PALLA, dt, g.volo.fase === 'aria' ? 16 : 20);
      a.ripresa = 0; aTerra = false;
    } else if (g.carrello && inGioco) {                       // nel carrello: accovacciato, si regge al bordo
      verso(a.posa, P_CARRELLO, dt, 12); a.ripresa = 0;
    } else if (stato === 'preso') {                           // preso: si ferma e si arrende
      target = P_FERMO; verso(a.posa, target, dt, 6);
    } else if (!aTerra && inGioco) {
      var u = (m.vy + 650) / 1300;                     // -650 → salita, 0 → cima, +650 → discesa
      target = u < .5 ? mescola(P_SALITA, P_CIMA, liscia(u * 2), a.tmp) : mescola(P_CIMA, P_DISCESA, liscia(u * 2 - 1), a.tmp);
      if (a.giro > 0) target = mescola(target, P_PALLA, liscia(Math.min(1, a.giro * 2.2)), a.tmp2);
      verso(a.posa, target, dt, 14);
      a.ripresa = 0;
    } else {
      var freq = 1.45 + vel / 430;                      // passi più rapidi quando va veloce
      var fasePrima = a.fase;
      a.fase += dt * freq;
      target = posaCorsa(a.fase, 0.92 + Math.min(vel, 820) / 4000, a.tmp);
      if (a.atterra > 0) target = mescola(target, P_ATTERRA, liscia(a.atterra), a.tmp2);
      if (m.botta > 0.75) {                             // inciampo appena preso l'ostacolo
        var b = liscia((m.botta - 0.75) / 0.35);
        target.lean += 0.45 * b; target.head -= 0.3 * b;
        target.bA += Math.sin(g.t * 38) * 0.9 * b; target.bB += Math.cos(g.t * 33) * 0.9 * b;
      }
      verso(a.posa, target, dt, 10 + 32 * a.ripresa);
      // polvere a ogni appoggio
      if (inGioco && a.scivola < .2 && Math.floor(fasePrima * 2) !== Math.floor(a.fase * 2)) { polvere(MARF_X + 6, m.y, 2, .5); fx('passo', 0.32, 0.92 + Math.random() * 0.16); }
    }
    a.atterra = Math.max(0, a.atterra - dt * 5.5);
    var vuoleCocca = inGioco && g.tiro != null ? 1 : 0;
    a.cocca = (a.cocca || 0) + (vuoleCocca - (a.cocca || 0)) * (1 - Math.exp(-dt * (vuoleCocca ? 12 : 30)));
    if (a.lancio > 0) a.lancio = Math.max(0, a.lancio - dt);
    if (a.giro > 0) a.giro = Math.max(0, a.giro - dt * 1.9);

    // scivolata: il corpo si stende piano piano e si rialza piano piano
    var vuoleScivolare = inGioco && (m.giu || m.corridoio) && aTerra && !g.carrello;
    a.scivola += ((vuoleScivolare ? 1 : 0) - a.scivola) * (1 - Math.exp(-dt * (vuoleScivolare ? 16 : 10)));
    if (a.scivola > 0.02) {
      mescola(a.posa, P_SCIVOLA, liscia(a.scivola), a.mostra || (a.mostra = {}));
      if (vuoleScivolare && Math.random() < dt * 30) polvere(MARF_X + 34, m.y, 1, .9);
    } else a.mostra = null;

    // anca: a terra la decide il piede d'appoggio, in aria resta all'altezza da in piedi
    var po = a.mostra || a.posa;
    var ancaVoluta = aTerra || !inGioco ? altezzaAnca(R, a.posa) : -R.gamba * R.K * 0.97;
    ancaVoluta += (-R.gamba * R.K * 0.08 - ancaVoluta) * liscia(a.scivola);   // in scivolata l'anca va giù
    if (a.anca === null) a.anca = ancaVoluta;
    a.anca += (ancaVoluta - a.anca) * (1 - Math.exp(-dt * (aTerra ? 30 : 12)));
  }

  /* ── Ragdoll quando ti prendono: Marf viene sbalzato, ruota, rimbalza e gli arti vanno a peso morto.
     Ogni giuntura ha una velocità propria, smorzata, con un po' di "gravità" che tira gli arti verso il basso. */
  function avviaRagdoll() {
    var a = g.anim, m = g.marf, R = PEZZI;
    if (!R || !R.pronto || a.anca === null) return;
    var po = {}; CHIAVI.forEach(function (k) { po[k] = (a.mostra || a.posa)[k]; });
    var v = {}; CHIAVI.forEach(function (k) { v[k] = (Math.random() - .5) * 14; });
    g.rag = { x: 0, y: m.y + a.anca, vx: 160 + Math.random() * 80, vy: -620 - Math.random() * 120,
      rot: a.scivola > 0.5 ? ROT_SCIVOLA : 0, vrot: 7 + Math.random() * 4, po: po, v: v, fermo: false };
    if (palazzo && palazzo.dentro) {           // nel corridoio: soffitto basso, quindi un salto piccolo, e resta dentro (pavimento e muri del palazzo)
      g.rag.corr = true; g.rag.vy = -300 - Math.random() * 60; g.rag.vx = 120 + Math.random() * 60; g.rag.vrot = 5 + Math.random() * 3;
    }
  }
  function aggiornaRagdoll(dt) {
    var r = g.rag, R = PEZZI, alto = -R.gamba * R.K;              // quanto sta l'anca sopra i piedi da in piedi
    r.vy += 2100 * dt; r.x += r.vx * dt; r.y += r.vy * dt; r.rot += r.vrot * dt;
    // per terra: da sdraiato l'anca sta bassa, da dritto sta all'altezza delle gambe
    var piano = TERRA, p = r.corr && palazzo;
    if (p) {                                   // nel corridoio del palazzo: pavimento del corridoio, rimbalza sul soffitto e non esce dai lati
      piano = p.pav;
      var cielo = p.soff + 26;
      if (r.y < cielo) { r.y = cielo; if (r.vy < 0) r.vy *= -0.3; }
      var xa = p.x + p.bw + 34 - MARF_X, xb = p.x + p.bw + p.cw - 40 - MARF_X;
      if (r.x > xb) { r.x = xb; r.vx = -Math.abs(r.vx) * 0.3; }
      if (r.x < xa) r.x += (xa - r.x) * (1 - Math.exp(-dt * 5));   // appena entrato è ancora dietro il lato: scivola dentro piano
    }
    var suolo = piano - 10 + alto * 0.8 * Math.abs(Math.cos(r.rot));
    if (r.y > suolo) {
      r.y = suolo;
      if (r.vy > 120) {
        r.vy *= -0.38; r.vx *= 0.55; r.vrot *= 0.45;
        CHIAVI.forEach(function (k) { r.v[k] += (Math.random() - .5) * 10; });
        polvere(MARF_X + r.x, piano, 6, 1.2);
      } else {
        r.vy = 0; r.vx *= Math.exp(-dt * 6);
        // si adagia sul fianco più vicino
        var piatto = Math.round((r.rot - Math.PI / 2) / Math.PI) * Math.PI + Math.PI / 2;
        r.rot += (piatto - r.rot) * (1 - Math.exp(-dt * 8)); r.vrot *= Math.exp(-dt * 8);
      }
    }
    var smorza = Math.exp(-dt * 2.5);
    CHIAVI.forEach(function (k) {
      if (k === 'lean') return;
      // gli arti cadono verso il basso del mondo (angolo nel corpo = rotazione del corpo), testa e busto solo smorzati
      var d = k === 'head' ? -r.po[k] : Math.atan2(Math.sin(r.rot - r.po[k]), Math.cos(r.rot - r.po[k]));
      r.v[k] = (r.v[k] + d * 9 * dt) * smorza;
      r.po[k] += r.v[k] * dt;
    });
  }

  function marfNuovo() {
    var a = g.anim, m = g.marf, R = PEZZI;
    if (a.anca === null) return;
    if (g.rag) {
      if (g.risorge) { var ur = g.risorge.t / RISORGE_T; luceRadiosa(MARF_X + g.rag.x, g.rag.y - 20, Math.min(1, ur * 4, (1 - ur) * 5 + 0.25)); }
      ctx.save(); ctx.translate(MARF_X + g.rag.x, g.rag.y); ctx.rotate(g.rag.rot);
      personaggio(R, 0, g.rag.po); ctx.restore();
      return;
    }
    var po = a.mostra || a.posa, inMano = null;
    if (a.cocca > 0.01 || a.lancio > 0) {              // tiro: il braccio davanti va indietro a caricare, poi scatta in avanti
      var o = a.arma || (a.arma = {});
      CHIAVI.forEach(function (c) { o[c] = po[c]; });
      var kc = liscia(a.cocca), tr = g.tiro != null && g.tiro >= TIRO_MAX ? Math.sin(g.t * 50) * 0.06 : 0;
      o.bA += (P_COCCA.bA - o.bA) * kc + tr; o.gA += (P_COCCA.gA - o.gA) * kc + tr;
      o.lean += (P_COCCA.lean - o.lean) * kc * 0.5;
      if (a.lancio > 0) { var kl = liscia(a.lancio / 0.22); o.bA += (P_LANCIO.bA - o.bA) * kl; o.gA += (P_LANCIO.gA - o.gA) * kl; }
      po = o;
      if (a.cocca > 0.3) inMano = cannaInMano;
    }
    ctx.save();
    if (m.botta > 0) ctx.globalAlpha = Math.floor(m.botta * 12) % 2 === 0 ? 0.35 : 1;  // lampeggia dopo una botta
    if (g.volo) {                                        // proiettato dalla Punto: di testa, poi la capriola a terra
      var cv = a.anca * 1.35;
      ctx.translate(MARF_X, g.volo.y); ctx.rotate(g.volo.rot); ctx.translate(0, -cv);
    } else ctx.translate(MARF_X, m.y);
    if (a.giro > 0 && !g.volo) {                                    // capriola del doppio salto, attorno alla pancia
      var cy = a.anca * 1.35, giro = (1 - Math.pow(a.giro, 1.6)) * TAU;
      ctx.translate(0, cy); ctx.rotate(giro); ctx.translate(0, -cy);
    }
    if (a.scivola > 0.02) {                              // scivolata: ruota all'indietro attorno all'anca
      ctx.translate(-6 * a.scivola, a.anca); ctx.rotate(ROT_SCIVOLA * liscia(a.scivola)); ctx.translate(0, -a.anca);
    }
    personaggio(R, a.anca, po, inMano);
    ctx.restore();
  }

  /* ── Linee di velocità dello scatto (dopo una birra): tratti bianchi stile manga
     che partono dal corpo di Marf e volano indietro assottigliandosi ── */
  function aggiornaLinee(dt) {
    if (!g.linee) g.linee = [];
    var m = g.marf;
    if (stato === 'gioco' && g.scatto > 0) {
      var quante = dt * 70 * Math.min(1, g.scatto * 2);
      while (quante > 0) {
        if (Math.random() < quante) {
          var vicino = Math.random() < 0.55; // metà attorno a Marf, metà su tutto lo schermo
          g.linee.push({
            x: vicino ? MARF_X + 20 + Math.random() * 60 : W + Math.random() * 80,
            y: vicino ? m.y - 6 - Math.random() * 96 : 80 + Math.random() * (TERRA - 70),
            len: vicino ? 60 + Math.random() * 110 : 160 + Math.random() * 260,
            v: 1300 + Math.random() * 900,
            spess: 1.5 + Math.random() * 2.5, vita: vicino ? 0.25 + Math.random() * 0.15 : 0.5 + Math.random() * 0.3, t: 0
          });
        }
        quante -= 1;
      }
    }
    for (var i = g.linee.length - 1; i >= 0; i--) {
      var l = g.linee[i]; l.t += dt; l.x -= l.v * dt;
      if (l.t >= l.vita || l.x + l.len < -20) g.linee.splice(i, 1);
    }
  }
  // le scie e il bagliore sono disegnati una volta sola su canvas piccoli e poi solo copiati:
  // creare gradienti nuovi per ogni scia a ogni frame faceva calare gli fps durante lo scatto
  // scia a fuso: sottile, appuntita ai due capi, più luminosa in testa
  var SCIA = (function () {
    var c = document.createElement('canvas'); c.width = 256; c.height = 8;
    var x = c.getContext('2d');
    x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, 4);
    x.quadraticCurveTo(70, 0.4, 256, 4); x.quadraticCurveTo(70, 7.6, 0, 4); x.fill();
    x.globalCompositeOperation = 'destination-in';
    var gr = x.createLinearGradient(0, 0, 256, 0);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.35, 'rgba(0,0,0,.8)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 256, 8);
    return c;
  })();
  var BAGLIORE = (function () {
    var c = document.createElement('canvas'); c.width = c.height = 160;
    var x = c.getContext('2d'), r = x.createRadialGradient(80, 80, 5, 80, 80, 80);
    r.addColorStop(0, 'rgba(246,215,122,1)'); r.addColorStop(1, 'rgba(246,215,122,0)');
    x.fillStyle = r; x.fillRect(0, 0, 160, 160);
    return c;
  })();
  function disegnaLinee() {
    if (!g.linee) return;
    if (g.scatto > 0 && stato === 'gioco' && !g.passaggio) {   // bagliore dorato attorno a Marf mentre lo scatto dura
      ctx.globalAlpha = 0.28 * Math.min(1, g.scatto * 2);
      ctx.drawImage(BAGLIORE, MARF_X - 80, g.marf.y - 135, 160, 160);
    }
    if (g.bless > 0 && stato === 'gioco') {    // Bless: anello che pulsa finché sei invincibile
      ctx.globalAlpha = Math.min(1, g.bless * 4) * (0.55 + 0.45 * Math.sin(g.t * 30));
      ctx.strokeStyle = '#9dffb0'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(MARF_X, g.marf.y - 45, 36, 54, 0, 0, TAU); ctx.stroke();
    }
    for (var i = 0; i < g.linee.length; i++) {
      var l = g.linee[i], u = l.t / l.vita;
      ctx.globalAlpha = Math.sin(Math.PI * Math.min(1, u * 1.4)) * 0.85;
      var h = 2 + l.spess * 0.7 * (1 - u * 0.5);
      ctx.drawImage(SCIA, l.x, l.y - h / 2, l.len, h);
    }
    ctx.globalAlpha = 1;
  }

  // ragazze: stessa corsa, un po' più saltellante, col braccio che cerca di afferrare Marf
  function animaRagazze(dt) {
    var R = RIG.ragazza;
    if (!R || !R.pronto || !g.ragazze) return;
    var vel = stato === 'gioco' ? g.vel : 380, k = smania();
    if (stato === 'preso' && g.tuffo) g.tuffo.t += dt;
    g.ragazze.forEach(function (r, i) {
      if (stato !== 'preso') r.fase += dt * (1.5 + vel / 430) * (1 + i * 0.03) * (1 + 0.35 * k);
      var t = posaCorsa(r.fase, 1 + 0.15 * k, r.tmp || (r.tmp = {}));
      // più sono vicine più si agitano: braccia tese che si sbracciano, busto in avanti
      var afferra = Math.sin(g.t * (6 + 11 * k) + i * 2), agita = Math.sin(g.t * (9 + 13 * k) + i * 1.3);
      t.bA = 1.3 + 0.35 * k + (0.22 + 0.5 * k) * afferra; t.gA = t.bA + 0.25 + 0.2 * Math.max(0, -afferra);
      t.bB = t.bB * (1 - k) + (1.5 + 0.6 * agita) * k; t.gB = t.bB + 0.3;
      t.lean = 0.22 + 0.12 * k + (t.lean - 0.17);
      if (stato === 'preso' && g.tuffo) {                // il tuffo: braccia avanti, gambe indietro; poi sgambettano contente
        var u = Math.min(1, Math.max(0, (g.tuffo.t - i * 0.16) / 0.55)), sopra = u >= 1;
        var calcia = sopra ? Math.sin(g.t * 14 + i * 2) * 0.5 : 0;
        t.bA = 2.6; t.gA = 2.7; t.bB = 2.3 + (sopra ? 0.3 * Math.sin(g.t * 9 + i) : 0); t.gB = t.bB + 0.2;
        t.cA = -0.25 + calcia; t.sA = t.cA - 0.9; t.cB = -0.55 - calcia; t.sB = t.cB - 1.1; t.lean = 0; t.head = -0.25;
      }
      if (!r.posa) r.posa = mescola(t, t, 0);
      verso(r.posa, t, dt, 30);
      r.anca = altezzaAnca(R, r.posa);
    });
  }

  // polvere: nuvolette che restano indietro mentre il mondo scorre
  function polvere(x, y, n, forza) {
    if (!g) return;
    for (var i = 0; i < n; i++) {
      g.fx.push({ x: x + (Math.random() - .5) * 10, y: y - Math.random() * 3,
        vx: -(30 + Math.random() * 90) * forza, vy: -(20 + Math.random() * 70) * forza,
        r: 2.5 + Math.random() * 3.5 * forza, vita: 0.35 + Math.random() * 0.35, t: 0 });
    }
    if (g.fx.length > 80) g.fx.splice(0, g.fx.length - 80);
  }
  function aggiornaPolvere(dt) {
    var scorre = stato === 'gioco' ? g.vel : 0;
    for (var i = g.fx.length - 1; i >= 0; i--) {
      var p = g.fx[i];
      p.t += dt; if (p.t >= p.vita) { g.fx.splice(i, 1); continue; }
      p.x += (p.vx - scorre * 0.6) * dt; p.y += p.vy * dt; p.vy += 120 * dt; p.vx *= 1 - dt * 3;
      if (p.y > TERRA) { p.y = TERRA; p.vy = 0; }
    }
  }
  function disegnaPolvere() {
    if (!g.fx) return;
    g.fx.forEach(function (p) {
      var u = p.t / p.vita;
      ctx.fillStyle = 'rgba(241,239,233,' + (0.38 * (1 - u)).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 + u * 1.2), 0, TAU); ctx.fill();
    });
  }

  // quanto sono agitate le ragazze: 0 lontane, 1 addosso a Marf
  function smania() {
    if (!g || stato === 'menu') return 0;
    var d = Math.max(0, Math.min(1, (Math.max(g.distacco, 0) - 25) / 235));
    return Math.pow(1 - d, 1.4);
  }
  // Le tre inseguitrici: per ora la stessa ragazza ripetuta (poi ne arrivano altre)
  var RAGAZZE = [
    { rig: 'ragazza', scala: 1 },
    { rig: 'ragazza', scala: 0.96 },
    { rig: 'ragazza', scala: 1.03 }
  ];
  var RAG_W = 170, RAG_H = 160, RAG_OX = 85, RAG_OY = 145;           // tela della ragazza: piedi in (RAG_OX, RAG_OY)
  var RAG_TELA = document.createElement('canvas'), RAG_BORDO = document.createElement('canvas');
  function inseguitrici() {
    if (stato === 'menu') return;
    var fronte = MARF_X - 30 - Math.max(g.distacco, 0), k = smania();
    var fase = g.t * (14 + 8 * k);
    for (var i = RAGAZZE.length - 1; i >= 0; i--) {
      var r = RAGAZZE[i], R = RIG[r.rig];
      var x = fronte - i * 46 + (Math.random() - 0.5) * 3 * k, y = TERRA - Math.abs(Math.sin(fase + i)) * (4 + 12 * k);
      var tuffo = stato === 'preso' && g.tuffo, rot = 0;
      if (tuffo) {                                        // salto addosso a Marf: arco, poi una sopra l'altra su di lui
        var u = Math.min(1, Math.max(0, (g.tuffo.t - i * 0.16) / 0.55)), e = u * u * (3 - 2 * u);
        var rg = g.rag, tx = MARF_X + (rg ? rg.x : 0) - 70 + i * 16, ty = TERRA - 16 - i * 19;
        x = g.tuffo.x0[i] + (tx - g.tuffo.x0[i]) * e;
        y = TERRA + (ty - TERRA) * e - Math.sin(u * Math.PI) * 110;
        rot = 1.45 * e;
        if (u >= 1) y -= Math.abs(Math.sin(g.t * 9 + i)) * 3;
      }
      if (x < -60) continue;
      if (R && R.pronto && g.ragazze && g.ragazze[i].posa) {
        var gr = g.ragazze[i];
        // la ragazza si disegna su una tela a parte, così le si può dare il contorno nero (il rimbalzo lo fa già lo scheletro)
        var tl = RAG_TELA, tw = Math.ceil(RAG_W * scala), th = Math.ceil(RAG_H * scala);
        if (tl.width !== tw || tl.height !== th) { tl.width = tw; tl.height = th; }
        var vero = ctx; ctx = tl.getContext('2d');
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, tw, th);
        ctx.setTransform(scala, 0, 0, scala, RAG_OX * scala, RAG_OY * scala);
        ctx.scale(r.scala, r.scala);
        personaggio(R, gr.anca, gr.posa);
        ctx = vero;
        var pb = bordoPx() / scala;
        if (tuffo) {                                      // ruota attorno ai piedi: da in piedi a distesa in avanti
          ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
          ctx.drawImage(conBordo(tl, RAG_BORDO), -RAG_OX - pb, -RAG_OY - pb, RAG_W + pb * 2, RAG_H + pb * 2);
          ctx.restore();
          if (g.tuffo.t > 0.7 + i * 0.16) {               // cuoricini che salgono dal mucchio
            var ct = (g.tuffo.t * 0.9 + i * 0.33) % 1;
            ctx.save(); ctx.globalAlpha = 1 - ct; cuore(x + 40 + i * 14 + Math.sin(ct * 9) * 6, y - 90 - ct * 60, '#ff5c8a'); ctx.restore();
          }
        } else {
          ctx.drawImage(conBordo(tl, RAG_BORDO), x - RAG_OX - pb, y - RAG_OY - pb, RAG_W + pb * 2, RAG_H + pb * 2);
          ctx.save(); ctx.translate(x, TERRA); ctx.scale(r.scala * (1 + 0.35 * k), r.scala * (1 + 0.35 * k));
          cuore(16, -112 / (1 + 0.35 * k) - Math.abs(Math.sin(fase * 0.5 + i)) * (10 + 10 * k), '#ff5c8a');
          ctx.restore();
        }
      }
      if (g.fumetto && g.fumetto.chi === i && stato === 'gioco') fumetto(x, y - 120, g.fumetto.testo);
    }
  }
  // fumetto nello stile della UI: pannello scuro con gli angoli tagliati, filo chiaro, barretta rosa, testo in Chakra Petch
  function fumetto(x, y, testo) {
    var k = smania(), forte = k > 0.55;
    ctx.save(); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.font = 'italic 700 ' + (forte ? 22 : 20) + 'px "Chakra Petch", sans-serif';
    var w = ctx.measureText(testo).width + 28, h = 34;
    var bx = Math.max(8, Math.min(x - w / 2, W - w - 8)), by = y - 40;
    if (forte) { bx += (Math.random() - 0.5) * 2.5; by += (Math.random() - 0.5) * 2.5; }   // trema quando sono vicine
    var px = Math.max(bx + 14, Math.min(x, bx + w - 14));
    ctx.fillStyle = 'rgba(10,10,14,.82)';
    smusso(bx, by, w, h, 8); ctx.fill();
    ctx.beginPath(); ctx.moveTo(px - 7, by + h); ctx.lineTo(px + 5, by + h); ctx.lineTo(px - 5, by + h + 10); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = forte ? 'rgba(255,92,138,.55)' : 'rgba(255,255,255,.14)'; ctx.lineWidth = 1;
    smusso(bx + .5, by + .5, w - 1, h - 1, 8); ctx.stroke();
    ctx.fillStyle = '#ff5c8a'; ctx.fillRect(bx, by + 6, 3, h - 12);
    ctx.fillStyle = forte ? '#ff8db0' : '#f4efe2'; ctx.fillText(testo, bx + 14, by + 24);
    ctx.restore();
  }


  function cuore(x, y, colore) {
    ctx.fillStyle = colore; ctx.beginPath();
    ctx.moveTo(x, y + 7); ctx.bezierCurveTo(x - 13, y - 2, x - 6, y - 12, x, y - 5);
    ctx.bezierCurveTo(x + 6, y - 12, x + 13, y - 2, x, y + 7); ctx.fill();
  }
  // pannello con angoli tagliati (stile della UI)
  function smusso(x, y, w, h, c) {
    ctx.beginPath();
    ctx.moveTo(x + c, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + h - c);
    ctx.lineTo(x + w - c, y + h); ctx.lineTo(x, y + h); ctx.lineTo(x, y + c); ctx.closePath();
  }
  function obliquo(x, y, w, h, k) {
    ctx.beginPath(); ctx.moveTo(x + k, y); ctx.lineTo(x + w + k, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath();
  }
  function hud() {
    ctx.save(); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    // sinistra: metri, canne, record
    ctx.fillStyle = 'rgba(10,10,14,.72)'; smusso(12, 12, 280, 80, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.10)'; ctx.lineWidth = 1; smusso(12.5, 12.5, 279, 79, 12); ctx.stroke();
    ctx.fillStyle = '#e4b33c'; ctx.fillRect(12, 26, 3, 52);
    ctx.fillStyle = '#f4efe2'; ctx.font = 'italic 700 37px "Chakra Petch", sans-serif';
    var mt = String(Math.floor(g.metri));
    ctx.fillText(mt, 26, 52);
    var mw = ctx.measureText(mt).width;
    ctx.fillStyle = '#e4b33c'; ctx.font = '600 18px "Chakra Petch", sans-serif';
    ctx.fillText('M', 31 + mw, 52);
    ctx.font = '500 17px "DM Mono", monospace'; ctx.fillStyle = 'rgba(244,239,226,.55)';
    ctx.textAlign = 'right'; ctx.fillText('REC ' + record + ' m', 278, 82); ctx.textAlign = 'left';
    var IC = imgCanna(); if (pronta(IC)) ctx.drawImage(cache(IC, 26, 20), 26, 66, 26, 20);
    ctx.fillStyle = g.vuoto > 0 ? '#ff5c5c' : '#f4efe2'; ctx.font = '500 18px "DM Mono", monospace';
    ctx.fillText('× ' + g.munizioni, 58, 82);       // canne in tasca: si consumano lanciandole (rosso: finite)
    // destra: distacco a segmenti, vite, scudo
    var px = W - 292;
    ctx.fillStyle = 'rgba(10,10,14,.72)'; smusso(px, 12, 280, 80, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.10)'; smusso(px + .5, 12.5, 279, 79, 12); ctx.stroke();
    ctx.fillStyle = '#ff5c8a'; ctx.fillRect(W - 15, 26, 3, 52);
    ctx.font = '500 16px "DM Mono", monospace'; ctx.fillStyle = 'rgba(244,239,226,.55)';
    ctx.fillText('FEMMINE', px + 14, 38);
    var p = 1 - Math.max(g.distacco, 0) / 260, seg = 10, sw = 16;
    for (var i = 0; i < seg; i++) {
      var on = i < Math.round(p * seg);
      ctx.fillStyle = on ? (p > 0.7 ? '#d2452f' : '#ff5c8a') : 'rgba(255,255,255,.12)';
      obliquo(px + 96 + i * sw, 26, sw - 5, 12, 4); ctx.fill();
    }
    var vite = 3 - g.colpi;
    ctx.fillStyle = 'rgba(244,239,226,.55)'; ctx.fillText('VITE', px + 14, 78);
    for (var v = 0; v < Math.max(3, vite); v++) {
      ctx.fillStyle = v < vite ? (v >= 3 ? '#e4b33c' : '#ff5c8a') : 'rgba(255,255,255,.14)';
      obliquo(px + 66 + v * 24, 63, 16, 16, 5); ctx.fill();
    }
    if (g.scudo > 0) {                                 // scudo: barra azzurra sotto le vite che si svuota
      var su = Math.min(1, g.scudo / (g.scudoMax || g.scudo)), sx0 = px + 66, sbw = 196;
      ctx.fillStyle = 'rgba(127,227,255,.16)'; obliquo(sx0, 84, sbw, 5, 3); ctx.fill();
      if (!(g.scudo < 1.5 && Math.floor(g.scudo * 8) % 2)) {
        ctx.fillStyle = '#7fe3ff'; ctx.shadowColor = 'rgba(127,227,255,.8)'; ctx.shadowBlur = 8;
        obliquo(sx0, 84, Math.max(0, sbw * su), 5, 3); ctx.fill(); ctx.shadowBlur = 0;
      }
    }
    ctx.restore();
    hudBoss();
  }


  /* ── Ciclo ── */
  var ultimo = performance.now();
  function ciclo(ora) {
    var dt = Math.min((ora - ultimo) / 1000, 1 / 20);
    ultimo = ora;
    aggiorna(dt);
    if (stato !== 'gioco') suonoScivolata(false);
    disegna();
    requestAnimationFrame(ciclo);
  }
  requestAnimationFrame(ciclo);
})();
