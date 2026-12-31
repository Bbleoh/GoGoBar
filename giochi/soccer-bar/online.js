/* Soccer Bar: le partite online. Restano aperte sul database finché non finiscono: si tira quando tocca, anche giorni dopo.

   Database (regole in firebase/regole.json)
     soccerbar/partite/<id> = {
       a: { id, nome }, b: { id, nome },   a crea la partita, gioca coi gialli; senza b è una proposta
       chi batte il calcio d'inizio: la moneta è l'ora del server in creata, pari = a, dispari = b (le regole lo controllano)
       serie: 1 | 3 | 5, creata, mossa,    mossa = ora dell'ultimo tiro
       n, turno: 'a' | 'b',                n = tiri fatti, turno = a chi tocca
       prima, tiro, dopo,                  l'ultimo tiro, scritto come in campo.js: chi apre la partita lo rivede da qui
       vince: 'a' | 'b', contata           contata = la vittoria è già in classifica
     }
     soccerbar/classifica/<chiave> = { nome, punti (vittorie), partita, data }

   Un collegamento solo (EventSource), aperto quando la scheda è visibile: il piano gratuito ne regge 100. */
(function () {
  'use strict';
  var A = window.GoGoAccount, DB = window.GoGoDB;
  var SCADE = 3 * 24 * 3600 * 1000, ORA = { '.sv': 'timestamp' }, RAMO = 'soccerbar/partite/';
  var T = window.GOGOBAR_ACCOUNT_TEST, coda = T && T.dbQuery ? '?' + T.dbQuery : '';
  var partite = {}, pronte = false, viste = false, flusso = null, riprova = null, ascolta = function () {}, contando = {};
  var attivo = !!(A && A.attivo && DB && DB.attivo && window.EventSource && !/^gogobar-[a-z0-9-]+\.vercel\.app$/.test(location.hostname));   // nelle anteprime le scritture sono finte

  function io() { return attivo ? A.stato().account : null; }
  function lato(p) { var i = io(); return !i ? null : p.a && p.a.id === i.id ? 'a' : p.b && p.b.id === i.id ? 'b' : null; }
  function altro(l) { return l === 'a' ? 'b' : 'a'; }

  function collega() {
    if (!attivo || flusso || document.hidden) return;
    clearTimeout(riprova);
    var f = flusso = new EventSource(DB.URL + '/soccerbar/partite.json' + coda);
    function arriva(e, unisci) {
      var d; try { d = JSON.parse(e.data); } catch (x) { return; }
      var passi = d.path.split('/').filter(Boolean);
      if (!passi.length) {
        if (!unisci) partite = {};
        Object.keys(d.data || {}).forEach(function (k) { metti(k.split('/'), d.data[k]); });
      } else if (unisci) Object.keys(d.data || {}).forEach(function (k) { metti(passi.concat(k.split('/')), d.data[k]); });
      else metti(passi, d.data);
      pronte = viste = true; conta(); ascolta();
    }
    f.addEventListener('put', function (e) { arriva(e, false); });
    f.addEventListener('patch', function (e) { arriva(e, true); });
    f.addEventListener('cancel', cade); f.onerror = cade;
    function cade() { if (flusso !== f) return; scollega(); pronte = false; ascolta(); riprova = setTimeout(collega, 5000); }
  }
  function scollega() { clearTimeout(riprova); if (flusso) { flusso.close(); flusso = null; } }
  function metti(passi, v) {
    var x = partite, i;
    for (i = 0; i < passi.length - 1; i++) x = x[passi[i]] && typeof x[passi[i]] === 'object' ? x[passi[i]] : (x[passi[i]] = {});
    if (v === null) delete x[passi[i]]; else x[passi[i]] = v;
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) scollega(); else collega(); });

  function nuovoId() {
    var a = new Uint8Array(12), s = ''; crypto.getRandomValues(a);
    for (var i = 0; i < 12; i++) s += (a[i] % 36).toString(36);
    return s;
  }
  function crea(serie, stato) {
    var i = io(), id = nuovoId();
    return A.db(RAMO + id, 'PUT', { a: { id: i.id, nome: i.nome }, serie: serie, creata: ORA, mossa: ORA, n: 0, turno: 'a', dopo: stato }).then(function () { return id; });
  }
  function entra(id) {
    var i = io(), p = partite[id], croce = p.creata % 2 === 1;
    return A.db(RAMO + id, 'PATCH', { b: { id: i.id, nome: i.nome }, mossa: ORA, turno: croce ? 'b' : 'a', dopo: croce ? p.dopo.replace('|0|0-0|0-0', '|1|0-0|0-0') : p.dopo });
  }
  function manda(id, n, m) {
    var c = { n: n, prima: m.prima, tiro: m.tiro, dopo: m.dopo, turno: m.dopo.split('|')[1] === '0' ? 'a' : 'b', mossa: ORA };
    if (m.vince !== null) c.vince = m.vince ? 'b' : 'a';
    return A.db(RAMO + id, 'PATCH', c);
  }
  function abbandona(id) {
    var p = partite[id]; if (!p.b) return A.db(RAMO + id, 'DELETE');
    return A.db(RAMO + id, 'PATCH', { vince: altro(lato(p)) });
  }
  function scaduta(p) { var l = lato(p); return !!(l && p.b && !p.vince && p.turno !== l && Date.now() - p.mossa > SCADE); }
  function riscuoti(id) { return A.db(RAMO + id, 'PATCH', { vince: lato(partite[id]) }); }

  // la vittoria va in classifica una volta sola, la scrive chi ha vinto appena vede la partita finita
  function conta() {
    var i = io(); if (!i) return;
    Object.keys(partite).forEach(function (id) {
      var p = partite[id]; if (!p.vince || p.contata || contando[id] || lato(p) !== p.vince) return;
      contando[id] = true; var k = A.chiave(i.nome), c = {};
      A.leggi('soccerbar/classifica/' + k).then(function (r) {
        c['partite/' + id + '/contata'] = true;
        c['classifica/' + k] = { nome: i.nome, punti: (r && r.punti || 0) + 1, partita: id, data: ORA };
        return A.db('soccerbar', 'PATCH', c);
      }).catch(function () { setTimeout(function () { delete contando[id]; }, 15000); });
    });
  }
  function classifica(n) {
    return A.leggi('soccerbar/classifica').then(function (d) {
      return Object.keys(d || {}).map(function (k) { return d[k]; }).filter(function (r) { return r && r.punti > 0; })
        .sort(function (x, y) { return y.punti - x.punti || x.data - y.data; }).slice(0, n);
    }, function () { return []; });
  }
  if (attivo) A.suCambio(function () { ascolta(); });

  window.SoccerOnline = {
    attivo: attivo, io: io, lato: lato, collega: collega, crea: crea, entra: entra, manda: manda, abbandona: abbandona,
    scaduta: scaduta, riscuoti: riscuoti, classifica: classifica,
    partite: function () { return partite; }, pronte: function () { return pronte; },
    viste: function () { return viste; },   // false finché il database non risponde (per esempio senza le regole nuove)
    suCambio: function (fn) { ascolta = fn; }
  };
})();
