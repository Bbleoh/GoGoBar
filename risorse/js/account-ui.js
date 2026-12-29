/* ════════════════════════════════════════════════════════════════
   PANNELLO ACCOUNT GOGOBAR (👤)
   Script classico, da caricare dopo risorse/js/account.js.
   Ogni elemento con l'attributo data-gogobar-account diventa il pulsante
   che apre il pannello: mostra "Entra" oppure il nome dell'account.
   Se gli account sono spenti (manca la chiave API) il pulsante resta nascosto.
════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var A = window.GoGoAccount;
  if (!A || !A.attivo) return;
  if (document.querySelector('dialog.gga')) return;   // già caricato (scheda aperta da prima di un aggiornamento)
  var radice = document.currentScript ? new URL('../../', document.currentScript.src).href : '/';

  var CSS = '' +
    '.gga{margin:auto;max-height:calc(100dvh - 32px);overflow:auto;border:2px solid #e4b33c;border-radius:0;background:#18150f;color:#f4efe2;padding:0;width:min(420px,calc(100vw - 32px));' +
    'font-family:Archivo,"DM Sans",system-ui,sans-serif;font-synthesis:none;box-shadow:8px 8px 0 #000}' +
    '.gga::backdrop{background:rgba(0,0,0,.65)}' +
    '.gga *{box-sizing:border-box}' +
    '.gga-in{padding:1.4rem 1.3rem 1.3rem;display:flex;flex-direction:column;gap:.9rem}' +
    '.gga-testa{display:flex;align-items:center;justify-content:space-between;gap:1rem}' +
    '.gga h2{font-family:Anton,Fredoka,"DM Sans",sans-serif;font-size:1.7rem;font-weight:700;font-synthesis:none;letter-spacing:.02em;text-transform:uppercase;margin:0}' +
    '.gga h2 span{color:#e4b33c}' +
    '.gga-x{background:none;border:0;color:#c9c0a9;font-size:1.5rem;cursor:pointer;line-height:1;padding:.2rem .4rem}' +
    '.gga p{margin:0;color:#c9c0a9;font-size:1.03rem;line-height:1.45}' +
    '.gga-schede{display:grid;grid-template-columns:1fr 1fr;gap:0;background:none;border:2px solid #3a3226;border-radius:0;padding:0}' +
    '.gga-schede button{border:0;border-radius:0;padding:.55rem;background:none;color:#cfc4a8;font:inherit;font-size:.98rem;font-weight:500;cursor:pointer}' +
    '.gga-schede button.on{background:#e4b33c;color:#1a1408;font-weight:700}' +
    '.gga label{font-family:"Courier Prime","DM Mono",monospace;font-weight:700;font-size:.83rem;letter-spacing:.06em;text-transform:uppercase;color:#877d66}' +
    '.gga input{width:100%;margin-top:.35rem;padding:.75rem .9rem;border-radius:0;border:1px solid #3a3226;border-bottom:2px solid #cfc4a8;background:#0f0d0a;color:#f4efe2;font:inherit;font-size:1rem}' +
    '.gga input:focus{outline:2px solid #e4b33c;outline-offset:1px}' +
    '.gga input.codice{font-family:"Courier Prime","DM Mono",monospace;font-weight:700;font-size:1.4rem;letter-spacing:.25em;text-transform:uppercase;text-align:center}' +
    '.gga-btn{display:block;width:100%;border:2px solid #e4b33c;border-radius:0;padding:.7rem 1rem;background:#e4b33c;color:#1a1408;' +
    'font-family:Anton,Fredoka,"DM Sans",sans-serif;font-weight:700;font-synthesis:none;font-size:1.2rem;letter-spacing:.04em;text-transform:uppercase;cursor:pointer}' +
    '.gga-btn:hover{background:#f6d77a}' +
    '.gga-btn.ghost{background:none;color:#f6d77a}' +
    '.gga-btn.ghost:hover{background:#0f0d0a}' +
    '.gga-btn.rosso{background:none;border-color:#d2452f;color:#ff8b77}' +
    '.gga-btn[disabled]{opacity:.55;cursor:wait}' +
    '.gga-err{color:#ff8b77!important;min-height:1.2em}' +
    '.gga-ok{color:#9fd39a!important}' +
    '.gga-codice{text-align:center;background:#f2ead6;color:#1a1408;border:0;border-radius:0;padding:1rem;transform:rotate(-1deg)}' +
    '.gga-codice b{display:block;font-family:"Courier Prime","DM Mono",monospace;font-weight:700;font-size:2.1rem;letter-spacing:.18em;color:#1a1408}' +
    '.gga-codice small{font-family:"Courier Prime","DM Mono",monospace;color:#6d624a;font-size:.88rem}' +
    '.gga ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:.35rem}' +
    '.gga li{display:flex;align-items:center;justify-content:space-between;gap:.6rem;background:#221d15;border-radius:0;padding:.55rem .75rem;font-size:1rem}' +
    '.gga li small{color:#877d66;font-family:"Courier Prime","DM Mono",monospace;font-size:.84rem}' +
    '.gga li button{background:none;border:1px solid #3a3226;border-radius:0;color:#c9c0a9;font:inherit;font-size:.86rem;padding:.3rem .7rem;cursor:pointer}' +
    '.gga li button:hover{border-color:#d2452f;color:#ff8b77}' +
    '.gga-sez{display:flex;flex-direction:column;gap:.5rem}' +
    '.gga-sez[hidden]{display:none}' +
    '.gga-invito{position:fixed;z-index:60;left:16px;right:16px;bottom:16px;margin:0 auto;max-width:560px;display:flex;flex-wrap:wrap;align-items:center;gap:.7rem 1rem;padding:.9rem 1rem;' +
    'background:#18150f;color:#f4efe2;border:2px solid #e4b33c;box-shadow:6px 6px 0 #000;font-family:Archivo,"DM Sans",system-ui,sans-serif;font-size:1.03rem}' +
    '.gga-invito span{flex:1 1 13rem}' +
    '.gga-invito .gga-btn{width:auto;font-size:1.05rem;padding:.5rem .9rem}' +
    '.gga-invito .gga-poi{background:none;border:0;color:#c9c0a9;font:inherit;padding:.5rem .3rem;cursor:pointer;text-decoration:underline}';

  var st = document.createElement('style'); st.textContent = CSS; st.setAttribute('data-resta', ''); document.head.appendChild(st);

  var dlg = document.createElement('dialog');
  dlg.className = 'gga';
  dlg.setAttribute('aria-label', 'Account GoGoBar');
  dlg.setAttribute('data-resta', '');               // filodiffusione: resta quando cambi pagina
  document.body.appendChild(dlg);
  dlg.addEventListener('click', function (e) { if (e.target === dlg) chiudi(); });   // clic sullo sfondo

  function el(tag, cls, testo) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (testo != null) e.textContent = testo;
    return e;
  }
  function bottone(testo, cls, fn) {
    var b = el('button', 'gga-btn' + (cls ? ' ' + cls : ''), testo); b.type = 'button';
    b.addEventListener('click', fn); return b;
  }
  // esegue p() con il pulsante in attesa e scrive l'errore in errEl
  function attendi(btn, errEl, testoAttesa, p) {
    var prima = btn.textContent;
    btn.disabled = true; btn.textContent = testoAttesa; errEl.textContent = '';
    return p().then(function (x) { btn.disabled = false; btn.textContent = prima; return x; }, function (e) {
      btn.disabled = false; btn.textContent = prima;
      errEl.textContent = (e && e.message) || 'Qualcosa è andato storto, riprova.';
      throw e;
    });
  }

  var timerCodice = null;
  function chiudi() { clearInterval(timerCodice); if (dlg.open) dlg.close(); }
  dlg.addEventListener('close', function () { clearInterval(timerCodice); });
  document.addEventListener('gogofilo:uscita', chiudi);   // cambio di pagina (anche avanti/indietro): via il pannello

  function testa(titolo) {
    var t = el('div', 'gga-testa');
    var h = el('h2'); h.innerHTML = titolo;
    var x = el('button', 'gga-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Chiudi');
    x.addEventListener('click', chiudi);
    t.append(h, x); return t;
  }

  /* ── Senza account: crea oppure entra con un codice ── */
  function disegnaOspite(scheda, errore) {
    scheda = scheda || 'crea';
    var box = el('div', 'gga-in');
    box.append(testa('Il tuo account <span>GoGoBar</span>'));
    box.append(el('p', null, 'Niente password: questo dispositivo diventa la tua chiave. Con un codice colleghi anche gli altri.'));
    var schede = el('div', 'gga-schede');
    var s1 = el('button', scheda === 'crea' ? 'on' : '', 'Nuovo account');
    var s2 = el('button', scheda === 'codice' ? 'on' : '', 'Ho già un account');
    s1.type = s2.type = 'button';
    s1.onclick = function () { disegna(disegnaOspite('crea')); };
    s2.onclick = function () { disegna(disegnaOspite('codice')); };
    schede.append(s1, s2); box.append(schede);

    var sez = el('div', 'gga-sez'), err = el('p', 'gga-err');
    if (scheda === 'crea') {
      var lab = el('label', null, 'Il tuo nome'), inp = el('input');
      inp.maxLength = 20; inp.placeholder = 'Es. Marf'; inp.autocomplete = 'nickname';
      lab.append(inp);
      var vai = bottone('Crea account', '', function () {
        attendi(vai, err, 'Creo...', function () { return A.crea(inp.value); })
          .then(function () { disegna(disegnaAccount(true)); }, function () {});
      });
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') vai.click(); });
      sez.append(lab, el('p', null, 'Il nome resta tuo: classifiche e salvataggi con quel nome li scrive solo il tuo account. Se nei giochi lo usavi già, ritrovi tutto.'), vai, err);
      setTimeout(function () { inp.focus(); }, 30);
    } else {
      var lab2 = el('label', null, 'Codice'), inp2 = el('input', 'codice');
      inp2.maxLength = 7; inp2.placeholder = 'K7M-4QX'; inp2.autocomplete = 'off'; inp2.spellcheck = false;
      inp2.setAttribute('autocapitalize', 'characters');
      lab2.append(inp2);
      var entra = bottone('Entra', '', function () {
        attendi(entra, err, 'Controllo...', function () { return A.usaCodice(inp2.value); })
          .then(function () { disegna(disegnaAccount(false, true)); }, function () {});
      });
      inp2.addEventListener('keydown', function (e) { if (e.key === 'Enter') entra.click(); });
      if (A.googleAttivo) {
        var conG = bottone('Entra con Google', '', function () {
          attendi(conG, err, 'Apro Google...', A.entraGoogle).catch(function () {});
        });
        sez.append(conG);
      }
      sez.append(el('p', null, 'Sul dispositivo dove hai già l\'account apri 👤 e tocca "Collega un dispositivo": ti dà un codice valido 5 minuti.'), lab2, entra, err);
      setTimeout(function () { inp2.focus(); }, 30);
    }
    if (errore) err.textContent = errore;
    box.append(sez);
    return box;
  }

  /* ── Con account: codice per gli altri dispositivi, elenco, uscita ── */
  function disegnaAccount(appenaCreato, appenaEntrato, daGoogle) {
    var s = A.stato(), box = el('div', 'gga-in');
    box.append(testa('Ciao, <span></span>'));
    box.querySelector('h2 span').textContent = s.account.nome;
    if (appenaCreato) box.append(el('p', 'gga-ok', 'Account creato! Da ora i giochi usano questo nome.'));
    if (appenaEntrato) box.append(el('p', 'gga-ok', 'Dispositivo collegato. Bentornato!'));

    if (daGoogle && !daGoogle.errore) box.append(el('p', 'gga-ok', 'Google collegato.'));

    // Google: compare solo se l'account non ce l'ha ancora (lo dice l'elenco dei dispositivi)
    var errG = el('p', 'gga-err'), google = el('div', 'gga-sez');
    google.hidden = true;
    if (A.googleAttivo) {
      var btnG = bottone('Collega Google', '', function () {
        attendi(btnG, errG, 'Apro Google...', A.collegaGoogle).catch(function () {});
      });
      google.append(el('p', null, 'Se svuoti il browser o cambi telefono, rientri con Google.'), btnG);
      if (daGoogle && daGoogle.errore) errG.textContent = daGoogle.errore;
      google.append(errG);
      box.append(google);
    }

    // area personale: GoGoldBar, statistiche e trofei
    var area = el('a', 'gga-btn', '📊 Area personale');
    area.href = radice + 'profilo/'; area.style.textAlign = 'center'; area.style.textDecoration = 'none';
    // il pannello si chiude da solo: con la filodiffusione la pagina cambia sotto la finestra aperta.
    // Se sei già nell'area personale basta chiuderlo: niente ricarica (la radio non si interrompe)
    area.addEventListener('click', function (e) {
      chiudi();
      if (area.pathname === location.pathname && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) e.preventDefault();
    });
    if (window.GoGoldBar) {
      var st = window.GoGoldBar.stato();
      if (st.saldo != null) area.textContent = '📊 Area personale · ' + window.GoGoldBar.valuta(st.saldo);
    }
    box.append(area);

    var err = el('p', 'gga-err');
    var zona = el('div', 'gga-sez');
    var colleg = bottone('Collega un dispositivo', '', function () {
      attendi(colleg, err, 'Creo il codice...', A.codice).then(function (c) {
        var riq = el('div', 'gga-codice'), b = el('b', null, c.mostra), sm = el('small');
        riq.append(b, sm);
        zona.replaceChildren(riq, el('p', null, 'Sull\'altro dispositivo apri GoGoBar, tocca 👤 → "Ho già un account" e scrivi questo codice.'), colleg);
        colleg.textContent = 'Nuovo codice';
        clearInterval(timerCodice);
        var conta = function () {
          var r = Math.max(0, Math.round((c.scade - Date.now()) / 1000));
          sm.textContent = r ? 'scade tra ' + Math.floor(r / 60) + ':' + ('0' + r % 60).slice(-2) : 'scaduto';
          if (!r) { clearInterval(timerCodice); b.style.opacity = '.35'; }
        };
        conta(); timerCodice = setInterval(conta, 1000);
        aggiornaLista();
      }, function () {});
    });
    zona.append(el('p', null, 'Per giocare dallo stesso account su un altro telefono o PC, o per ritrovarlo su un telefono nuovo.'), colleg);
    box.append(zona, err);

    box.append(el('label', null, 'Dispositivi collegati'));
    var ul = el('ul'); ul.append(el('li', null, 'Carico...'));
    box.append(ul);
    var unico = true;
    function aggiornaLista() {
      A.dispositivi().then(function (lista) {
        if (!A.stato().account) return disegna(disegnaOspite('codice'));
        ul.replaceChildren();
        google.hidden = lista.some(function (d) { return d.google; });
        unico = lista.filter(function (d) { return !d.questo; }).length === 0;
        lista.forEach(function (d) {
          var li = el('li'), t = el('span', null, d.nome + ' ');
          t.append(el('small', null, d.questo ? 'questo' : (d.data ? 'dal ' + new Date(d.data).toLocaleDateString('it-IT') : '')));
          li.append(t);
          if (!d.questo) {
            var x = el('button', null, 'Scollega'); x.type = 'button';
            x.onclick = function () {
              if (x.dataset.sicuro !== '1') { x.dataset.sicuro = '1'; x.textContent = 'Sicuro?'; return; }
              x.disabled = true;
              A.togli(d.uid).then(aggiornaLista, function (e) { err.textContent = e.message; x.disabled = false; });
            };
            li.append(x);
          }
          ul.append(li);
        });
      }, function (e) { ul.replaceChildren(el('li', null, (e && e.message) || 'Non riesco a leggere i dispositivi.')); });
    }
    aggiornaLista();

    var esci = bottone('Esci da questo dispositivo', 'rosso', function () {
      if (esci.dataset.sicuro !== '1') {
        esci.dataset.sicuro = '1';
        esci.textContent = unico ? 'Sicuro? È l\'unico dispositivo: l\'account si cancella' : 'Sicuro? Tocca di nuovo per uscire';
        return;
      }
      attendi(esci, err, 'Esco...', A.esci).then(function () { disegna(disegnaOspite('crea')); }, function () {});
    });
    box.append(esci);
    return box;
  }

  function disegna(contenuto) { dlg.replaceChildren(contenuto); }
  function apri() { mostraPannello(A.stato().account ? disegnaAccount() : disegnaOspite()); }
  function mostraPannello(contenuto) {
    clearInterval(timerCodice);
    disegna(contenuto);
    if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
  }

  /* ── Pulsanti 👤 nella pagina ── */
  function aggiornaPulsanti() {
    var s = A.stato();
    [].forEach.call(document.querySelectorAll('[data-gogobar-account]'), function (b) {
      b.hidden = false;
      var ico = document.createElement('span'), txt = document.createElement('span');
      ico.className = 'gga-ico'; ico.textContent = '👤 ';
      txt.className = 'gga-txt'; txt.textContent = s.account ? s.account.nome : 'Entra';
      b.replaceChildren(ico, txt);
      b.classList.toggle('gga-dentro', !!s.account);
      b.title = s.account ? 'Il tuo account GoGoBar' : 'Crea il tuo account GoGoBar o entra con un codice';
      if (!b.dataset.ggaPronto) { b.dataset.ggaPronto = '1'; b.addEventListener('click', apri); }
    });
  }
  aggiornaPulsanti();
  A.suCambio(function () {
    aggiornaPulsanti();
    if (dlg.open && !A.stato().account) disegna(disegnaOspite('crea'));
  });
  A.pronto.then(aggiornaPulsanti);

  // tornati da Google: il pannello si riapre con l'esito
  A.ritorno.then(function (r) {
    if (!r) return;
    if (!A.stato().account) return mostraPannello(disegnaOspite('codice', r.errore));
    if (r.azione === 'entra') { if (!r.errore) mostraPannello(disegnaAccount(false, true)); return; }
    mostraPannello(disegnaAccount(false, false, r));
  });

  /* ── Invito a collegare Google: solo a chi ha l'account su un dispositivo solo ── */
  var MEM_INVITO = 'gogobar.invitoGoogle', POI = 7 * 24 * 3600 * 1000, invito = null;
  function togliInvito() { if (invito) { invito.remove(); invito = null; } }
  function forseInvita() {
    if (!A.googleAttivo || !A.stato().account) return togliInvito();
    var fino = 0;
    try { fino = Number(localStorage.getItem(MEM_INVITO)) || 0; } catch (e) {}
    if (invito || fino > Date.now()) return;
    A.dispositivi().then(function (lista) {
      if (invito || lista.length !== 1 || !A.stato().account) return;
      invito = el('div', 'gga-invito'); invito.setAttribute('data-resta', ''); invito.setAttribute('role', 'region');
      invito.setAttribute('aria-label', 'Collega Google');
      var testo = el('span', null, 'Se svuoti il browser perdi l\'account ' + A.stato().account.nome + '.');
      var si = bottone('Collega Google', '', function () {
        si.disabled = true;
        A.collegaGoogle().catch(function (e) { si.disabled = false; testo.textContent = e.message; });
      });
      var poi = el('button', 'gga-poi', 'Più tardi'); poi.type = 'button';
      poi.addEventListener('click', function () {
        try { localStorage.setItem(MEM_INVITO, String(Date.now() + POI)); } catch (e) {}
        togliInvito();
      });
      invito.append(testo, si, poi);
      document.body.appendChild(invito);
    }, function () {});
  }
  A.ritorno.then(function (r) { if (!r) forseInvita(); });
  A.suCambio(function () { if (!A.stato().account) togliInvito(); });
  document.addEventListener('gogofilo:pagina', aggiornaPulsanti);   // pagina nuova, pulsanti 👤 nuovi

  window.GoGoAccountUI = { apri: apri };
})();
