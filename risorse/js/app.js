/*
 * ════════════════════════════════════════════════════════════════
 *  APP · GoGoBar installabile su telefono e computer (PWA)
 * ════════════════════════════════════════════════════════════════
 *
 *  - manifest.webmanifest: nome, icone, da dove parte. sw.js: serve solo la pagina "Non c'è linea",
 *    non tiene in cache il sito (le ragioni sono in testa a quel file).
 *  - Ogni elemento con data-gogobar-app diventa il tasto per installare. Resta nascosto (hidden) se
 *    il browser non sa installare o se siamo già dentro l'app.
 *      Chrome, Edge, Android: apre la finestra del browser.
 *      iPhone e iPad: Apple non lo permette, quindi si vedono i due tocchi da fare. Lì l'app ha una
 *      memoria sua: a chi ha un account si dà anche il codice per ritrovarlo dentro l'app.
 *
 *  Nelle pagine va nel <head> dopo lingua.js, insieme a <link rel="manifest">: l'invito del browser
 *  arriva una volta sola e presto, e con la filodiffusione va preso anche fuori dalla home.
 */
(function () {
  if (window.GoGoApp) return;
  window.GoGoApp = {};
  var radice = new URL('../../', document.currentScript.src);

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register(new URL('sw.js', radice).href, { scope: radice.pathname, updateViaCache: 'none' })
      .catch(function (e) { console.warn('[app]', e); });
  }

  var dentro = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  var apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var invito = null;

  function aggiorna() {
    var si = !dentro && !!(invito || apple);
    [].forEach.call(document.querySelectorAll('[data-gogobar-app]'), function (b) { b.hidden = !si; });
  }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); invito = e; aggiorna(); });
  window.addEventListener('appinstalled', function () { invito = null; aggiorna(); });
  document.addEventListener('DOMContentLoaded', aggiorna);
  document.addEventListener('gogofilo:pagina', aggiorna);
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('[data-gogobar-app]')) return;
    if (invito) { var i = invito; invito = null; i.prompt(); i.userChoice.then(aggiorna, aggiorna); }   // vale una volta sola
    else if (apple) apriIstruzioni();
  });

  /* ── iPhone e iPad ── */
  var CSS =
    '.app-ios{margin:auto auto 1rem;width:min(26rem,calc(100vw - 2rem));padding:1.2rem 1.3rem 1.4rem;border:2px solid #e4b33c;background:#0d0d0c;color:#f4efe2;font-family:Archivo,system-ui,sans-serif}' +
    '.app-ios::backdrop{background:rgba(8,7,5,.78)}' +
    '.app-ios-testa{display:flex;align-items:center;justify-content:space-between;gap:1rem;margin-bottom:.9rem}' +
    '.app-ios h2{font:400 2rem/1.1 Anton,Archivo,Impact,sans-serif;text-transform:uppercase;color:#e4b33c}' +
    '.app-ios p{display:flex;align-items:center;gap:.9rem;padding:.55rem 0;font-size:1.05rem;line-height:1.35}' +
    '.app-ios p svg{flex:none;width:1.8rem;height:1.8rem;fill:none;stroke:#e4b33c;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}' +
    '.app-ios-conto{margin-top:.6rem;padding-top:.6rem;border-top:2px solid #3a3226}' +
    '.app-ios-codice{display:block;padding:.3rem 0;font:700 2rem/1.2 "Courier Prime","Courier New",monospace;letter-spacing:.12em;color:#f6d77a}' +
    '.app-ios-errore{color:#ff8b77}';
  var CONDIVIDI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 9H5.5v12h13V9H16M12 15V2.5M8 6l4-3.5L16 6"/></svg>';
  var AGGIUNGI = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
  var finestra = null;

  function el(tag, cls, testo) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (testo) e.textContent = testo;
    return e;
  }
  function riga(icona, testo) {
    var p = el('p'); p.innerHTML = icona; p.append(el('span', '', testo)); return p;
  }
  function apriIstruzioni() {
    if (!finestra) {
      var stile = el('style', '', CSS); stile.setAttribute('data-resta', ''); document.head.append(stile);
      finestra = el('dialog', 'app-ios');
      finestra.setAttribute('data-resta', '');
      finestra.setAttribute('aria-label', "Installa l'app");
      finestra.addEventListener('click', function (e) { if (e.target === finestra) finestra.close(); });
      document.body.append(finestra);
    }
    var testa = el('div', 'app-ios-testa'), x = el('button', 'tasto q', '✕');
    x.type = 'button'; x.setAttribute('aria-label', 'Chiudi');
    x.addEventListener('click', function () { finestra.close(); });
    testa.append(el('h2', '', 'App'), x);
    finestra.replaceChildren(testa,
      riga(CONDIVIDI, 'Condividi, o prima ··· e poi Condividi'),
      riga(AGGIUNGI, 'Aggiungi alla schermata Home'));
    var A = window.GoGoAccount;
    if (A && A.stato().account) finestra.append(conto(A));
    finestra.showModal();
  }
  function conto(A) {
    var box = el('div', 'app-ios-conto'), zona = el('div'), b = el('button', 'tasto', 'Dammi il codice');
    b.type = 'button';
    zona.setAttribute('aria-live', 'polite');
    b.addEventListener('click', function () {
      b.disabled = true;
      A.codice().then(function (c) {
        var cod = el('b', 'app-ios-codice', c.mostra); cod.setAttribute('translate', 'no');
        zona.replaceChildren(cod);
      }, function (e) {
        zona.replaceChildren(el('p', 'app-ios-errore', e.message));
      }).then(function () { b.disabled = false; });
    });
    box.append(el('p', '', 'Nell\'app: 👤 → "Ho già un account"'), zona, b);
    return box;
  }
})();
