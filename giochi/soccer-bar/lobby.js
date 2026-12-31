/* Soccer Bar: la lobby e il collegamento fra campo, bot e partite online. */
(function () {
  'use strict';
  var C = window.SoccerCampo, B = window.SoccerBot, O = window.SoccerOnline;
  var $ = function (id) { return document.getElementById(id); };
  var MEM = 'soccerBar.scelte', scelte = { serie: 1, livello: 'normale' };
  try { Object.assign(scelte, JSON.parse(localStorage.getItem(MEM)) || {}); } catch (e) {}
  var lanciate = {};                                                   // partite online di cui si è già vista la moneta
  var aperta = null, vista = 0, chiusa = false, inviando = null;       // la partita online sullo schermo

  function el(tag, cls, testo) { var e = document.createElement(tag); if (cls) e.className = cls; if (testo !== undefined) e.textContent = testo; return e; }
  function errore(e) { $('errore').textContent = e ? e.message || String(e) : ''; }

  // ---- scelte
  function gruppo(id, chiave) {
    var tasti = $(id).querySelectorAll('button');
    function segna() { tasti.forEach(function (b) { b.setAttribute('aria-pressed', String(b.value === String(scelte[chiave]))); }); }
    tasti.forEach(function (b) {
      b.onclick = function () { scelte[chiave] = chiave === 'serie' ? +b.value : b.value; try { localStorage.setItem(MEM, JSON.stringify(scelte)); } catch (e) {} segna(); if (chiave === 'livello') robot(); };
    });
    segna();
  }
  // ---- i tappi della lobby: facce diverse a ogni visita
  function facce() {
    var da = Math.random() * 5 | 0;
    document.querySelectorAll('[data-squadra]').forEach(function (t, i) { var s = +t.dataset.squadra; C.ritratto(t, s, C.SQUADRE[s][(da + i * 2) % 5]); });
    robot();
  }
  function robot() { C.ritratto($('robot'), 1, 'bot-' + scelte.livello); }
  document.querySelectorAll('.palla').forEach(function (t) { C.ritratto(t, 0, 'palla'); });
  document.querySelectorAll('.scena').forEach(function (s) { s.onclick = function () { var b = s.parentNode.querySelector('.tasto.grande:not([hidden])'); if (b) b.click(); }; });
  gruppo('serie', 'serie'); gruppo('livello', 'livello'); facce();

  // ---- partite sullo stesso dispositivo
  function entraInCampo() { document.body.classList.add('in-campo'); errore(); }
  function mioNome() { var i = O.io(); return i ? i.nome : ''; }
  function demo() { C.avvia({ tipo: 'demo', serie: 1, nomi: ['', ''], umani: [false, false], suTurno: function () { B.gioca('facile'); } }, 0); }
  function lobby() {
    aperta = null; inviando = null; B.ferma(); $('attesa').hidden = true; document.body.classList.remove('in-campo'); facce();
    if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
    demo(); disegna(); podio();
  }
  $('bot').onclick = function () {
    var l = scelte.livello; entraInCampo();
    C.avvia({ tipo: 'bot', serie: scelte.serie, nomi: [mioNome(), 'Bot'], umani: [true, false], moneta: true, suTurno: function (t) { if (t === 1) B.gioca(l); } }, 0);
  };
  $('due').onclick = function () { B.ferma(); entraInCampo(); C.avvia({ tipo: 'due', serie: scelte.serie, nomi: ['', ''], umani: [true, true], moneta: true }, 0); };
  $('via').onclick = lobby;

  // ---- partita online
  $('crea').onclick = function () {
    var b = this; b.disabled = true; errore();
    O.crea(scelte.serie, C.INIZIO).then(function (id) { apri(id); }, errore).then(function () { b.disabled = false; });
  };
  function apri(id) {
    var p = O.partite()[id]; aperta = id; vista = -1; chiusa = false; inviando = null; B.ferma(); entraInCampo();
    history.replaceState(history.state, '', '#' + id);
    if (p) mostra(p);
  }
  function mostra(p) {
    var l = O.lato(p), io = l === 'b' ? 1 : 0, solo = !l;
    $('attesa').hidden = !!p.b;
    if (vista < 0) {
      // ultimo tiro dell'altro: si rivede; il proprio no
      var rivedi = p.n > 0 && p.prima && (+p.prima.split('|')[1] !== io || solo);
      // chi apre per la prima volta vede la moneta, poi (da controlla) l'eventuale primo tiro
      var moneta = !!p.b && !p.vince && p.n <= (rivedi ? 1 : 0) && !lanciate[aperta]; if (moneta) lanciate[aperta] = true;
      vista = moneta ? 0 : p.n;
      C.avvia({ tipo: 'online', serie: p.serie, nomi: [p.a.nome, p.b ? p.b.nome : ''], umani: [!solo && io === 0, !solo && io === 1], stato: rivedi ? p.prima : p.dopo, moneta: moneta, attendi: !p.b || (rivedi && !moneta) || !!p.vince,
        suTiro: function (m) { tirato(p, m); }, suTurno: function () { controlla(); }, suUscita: lobby });
      if (p.b && !moneta) { if (rivedi) C.riproduci(p.prima, p.tiro, p.vince ? null : p.dopo); else if (p.vince) { chiusa = true; C.chiudi(p.vince === 'b' ? 1 : 0); } }
      return;
    }
    if (p.b && C.fase() === 'attendi') { vista = -1; return mostra(p); }
    controlla();
  }
  // novità arrivate mentre il campo si muoveva: si guardano appena è fermo
  function controlla() {
    var p = aperta && O.partite()[aperta]; if (!p || inviando || C.fase() !== 'mira') return;
    if (p.n > vista) { vista = p.n; C.riproduci(p.prima, p.tiro, p.vince ? null : p.dopo); }
    else if (p.vince && !chiusa) { chiusa = true; C.chiudi(p.vince === 'b' ? 1 : 0); }
  }
  function tirato(p, m) {
    var id = aperta, n = ++vista, prove = 0; inviando = n; if (m.vince !== null) chiusa = true;
    (function prova() {
      O.manda(id, n, m).then(function () { if (aperta === id) { inviando = null; errore(); controlla(); } }, function (e) {
        if (aperta !== id) return;
        var ora = O.partite()[id];
        if (ora && ora.n >= n) { inviando = null; return; }                // era arrivato: si è persa solo la risposta
        if (++prove < 6) return setTimeout(prova, 1500 * prove);
        errore(e); lobby();
      });
    })();
  }
  $('copia').onclick = function () {
    var b = this, t = location.href;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) return navigator.share({ title: 'Soccer Bar', url: t }).catch(function () {});
    navigator.clipboard.writeText(t).then(function () { b.textContent = 'Copiato'; setTimeout(function () { b.textContent = 'Copia il link'; }, 1500); }, function () {});
  };

  // ---- elenco
  function nomeSerie(n) { return n === 1 ? 'Partita secca' : 'Al meglio di ' + n; }
  function riga(id, p) {
    var l = O.lato(p), li = el('li'), chi = el('b', 'nome', !l || !p.b ? p.a.nome : p[l === 'a' ? 'b' : 'a'].nome), sotto = el('small', '', nomeSerie(p.serie)), b = el('button', 'tasto'), via;
    chi.translate = false;
    if (l && p.b) {
      var g = p.dopo.split('|')[2].split('-'), v = p.dopo.split('|')[3].split('-'); if (l === 'b') { g.reverse(); v.reverse(); }
      sotto.textContent += ' · ' + g.join('-') + (p.serie > 1 ? ' (' + v.join('-') + ')' : '');
    }
    var testo = el('span', 'testo'), faccia = el('canvas', 'faccina'), s = l === 'a' && p.b ? 1 : 0, n = 0; testo.append(chi, sotto);
    faccia.width = faccia.height = 96; id.split('').forEach(function (c) { n += c.charCodeAt(0); }); C.ritratto(faccia, s, C.SQUADRE[s][n % 5]); li.append(faccia, testo);
    if (l && !p.vince) {
      via = el('button', 'lascia', '×'); via.type = 'button'; via.setAttribute('aria-label', p.b ? 'Abbandona' : 'Annulla');
      via.onclick = function () {
        if (!via.classList.contains('sicuro')) { via.classList.add('sicuro'); via.textContent = p.b ? 'Abbandona' : 'Annulla'; return; }
        via.disabled = true; O.abbandona(id).catch(errore);
      };
      li.append(via);
    }
    b.type = 'button';
    if (!l) { b.textContent = 'Gioca'; b.onclick = function () { b.disabled = true; errore(); O.entra(id).then(function () { apri(id); }, function (e) { b.disabled = false; errore(e); }); }; }
    else if (O.scaduta(p)) { b.textContent = 'Vinci'; b.onclick = function () { b.disabled = true; O.riscuoti(id).then(function () { apri(id); }, errore); }; }
    else { b.textContent = p.vince ? (p.vince === l ? 'Vinta' : 'Persa') : p.b && p.turno === l ? 'Tocca a te' : 'Guarda'; b.onclick = function () { apri(id); }; if (!(p.b && p.turno === l) || p.vince) b.classList.add('piano'); else li.className = 'tocca'; }
    li.append(b);
    return li;
  }
  function peso(p) { var l = O.lato(p); return p.vince ? 4 : l && p.b && p.turno === l ? 0 : !l ? 1 : p.b ? 2 : 3; }
  function disegna() {
    var io = O.io(), tutte = O.partite(), oggi = Date.now();
    $('online').hidden = !O.viste(); document.body.classList.toggle('solo-qui', !O.viste());
    $('entra').hidden = !!io; $('crea').hidden = !io;
    var ids = Object.keys(tutte).filter(function (id) {
      var p = tutte[id]; if (!p.a || !p.dopo) return false;
      return O.lato(p) ? !p.vince || oggi - p.mossa < 2 * 864e5 : !!io && !p.b;
    }).sort(function (x, y) { return peso(tutte[x]) - peso(tutte[y]) || tutte[y].mossa - tutte[x].mossa; }).slice(0, 30);
    var firma = JSON.stringify(ids.map(function (id) { var p = tutte[id]; return [id, p.n, p.turno, p.b && p.b.nome, p.vince, O.scaduta(p)]; })) + (io && io.id);
    if (firma !== disegna.firma) { disegna.firma = firma; $('elenco').replaceChildren.apply($('elenco'), ids.map(function (id) { return riga(id, tutte[id]); })); }
    $('online').classList.toggle('piena', ids.length > 0);
    var tocca = ids.filter(function (id) { return peso(tutte[id]) === 0; }).length;
    document.title = (tocca ? '(' + tocca + ') ' : '') + 'Soccer Bar · GoGoBar';
  }
  function podio() {
    if (!O.attivo) return;
    O.classifica(3).then(function (r) {
      $('podio').replaceChildren.apply($('podio'), r.map(function (x) { var li = el('li'), n = el('b', '', x.nome); n.translate = false; li.append(n, el('span', '', x.punti)); return li; }));
      $('classifica').hidden = !r.length;
    });
  }

  O.suCambio(function () {
    disegna();
    var p = aperta && O.partite()[aperta];
    if (p) mostra(p); else if (aperta && O.pronte() && vista >= 0) lobby();
  });
  // arrivo da un link di invito: #<id>
  var invito = location.hash.slice(1); demo(); disegna(); podio();
  if (O.attivo) {
    O.collega();
    if (/^[a-z0-9]{12}$/.test(invito)) (function aspetta(n) {
      var p = O.partite()[invito];
      if (p && O.io()) { if (O.lato(p)) apri(invito); else if (!p.b) O.entra(invito).then(function () { apri(invito); }, errore); }
      else if (n < 60) setTimeout(aspetta, 250, n + 1);
    })(0);
  }
  window.SoccerLobby = { aperta: function () { return aperta; }, apri: apri, vista: function () { return vista; } };
})();
