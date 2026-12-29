/*
 * ════════════════════════════════════════════════════════════════
 *  LINGUA · il sito in italiano, inglese, spagnolo, greco e turco
 * ════════════════════════════════════════════════════════════════
 *
 *  Le pagine e i moduli si scrivono sempre e solo in italiano. Questo script guarda i testi che
 *  compaiono nella pagina (anche quelli messi dopo da JavaScript, e nello shadow DOM di radio e Crivo)
 *  e li cambia con la traduzione presa da risorse/lingue/testi.js. Un testo che lì manca resta in italiano.
 *  In italiano non fa niente e non scarica niente.
 *
 *  Per metterlo in una pagina, nel <head> subito dopo filodiffusione.js:
 *      <script src="risorse/js/lingua.js?v=2"></script>            (con ../ se la pagina è in una cartella)
 *  e in alto il tasto con la bandiera:
 *      <button type="button" class="tasto-lingua" data-gogobar-lingua aria-label="Lingua"></button>
 *
 *  I giochi non lo caricano: per ora restano in italiano.
 *
 *  Cosa scrivere in testi.js: istruzioni in testa a quel file. Se lo cambi alza lingua.js?v=N (testi.js usa lo stesso N).
 *  Quello che scrivono le persone (nomi, messaggi) non va tradotto: metti translate="no" sull'elemento che lo contiene.
 *
 *  API (window.GoGoLingua):
 *    attuale()                 → 'it' | 'en' | 'es' | 'el' | 'tr'
 *    imposta('en')             → Promise: cambia lingua senza ricaricare
 *    traduci('Entra')          → il testo nella lingua attuale (serve solo dove non c'è un elemento, es. un canvas)
 *    italiano('Enter')         → il testo di partenza (o com'è, se non lo conosce)
 *    aggiungi(it, [en, es, el, tr])   → una traduzione in più, presa da un file di dati (es. novita.json)
 */
(function () {
  if (window.GoGoLingua) return;
  var me = document.currentScript;
  var LINGUE = ['en', 'es', 'el', 'tr'];
  var NOMI = { it: 'Italiano', en: 'English', es: 'Español', el: 'Ελληνικά', tr: 'Türkçe' };
  var CHIAVE = 'gogobar.lingua';
  var html = document.documentElement;
  var lingua = 'it';
  try { var salvata = localStorage.getItem(CHIAVE); if (LINGUE.indexOf(salvata) >= 0) lingua = salvata; } catch (e) {}

  /* ── le traduzioni ── */
  var testi = new Map(), alContrario = new Map(), schemi = null, pronte = new Map();
  function pulito(s) { return s.replace(/\s+/g, ' ').trim(); }
  function aggiungi(it, tr) {
    it = pulito(it);
    if (testi.has(it)) return;
    testi.set(it, tr); schemi = null; pronte.clear();
    if (!/\{\d/.test(it)) tr.forEach(function (t) { if (t && !alContrario.has(t)) alContrario.set(t, it); });
  }
  // le chiavi coi buchi ({0} qualunque cosa, {0n} un numero) diventano espressioni regolari; prima quelle con più testo fisso
  function preparaSchemi() {
    schemi = [];
    testi.forEach(function (tr, it) {
      if (!/\{\d/.test(it)) return;
      var ordine = [];
      var re = it.split(/(\{\dn?\})/).map(function (p) {
        var m = /^\{(\d)(n?)\}$/.exec(p);
        if (!m) return p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        ordine.push(m[1]);
        return m[2] ? '([\\d.,:/+-]+)' : '(.+?)';
      }).join('');
      schemi.push({ re: new RegExp('^' + re + '$'), tr: tr, ordine: ordine, peso: it.replace(/\{\dn?\}/g, '').length });
    });
    schemi.sort(function (a, b) { return b.peso - a.peso; });
  }
  var MESI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
  // la traduzione di un testo già pulito, o null se non c'è
  function cerca(s, dentro) {
    var n = LINGUE.indexOf(lingua), t = testi.get(s);
    if (t) return t[n] || null;
    var data = /^(\d{1,2}) ([a-z]{3})([a-z]*) (\d{4})$/.exec(s);
    if (data && MESI.indexOf(data[2]) >= 0)
      return new Date(+data[4], MESI.indexOf(data[2]), +data[1], 12).toLocaleDateString(lingua === 'en' ? 'en-GB' : lingua, { day: 'numeric', month: data[3] ? 'long' : 'short', year: 'numeric' });
    // pezzi separati: "8 brani · 24 min"
    var taglio = s.indexOf(' · ') > 0 ? ' · ' : dentro && s.indexOf(', ') > 0 ? ', ' : null;
    if (taglio) {
      var trovato = false, r = s.split(taglio).map(function (p) { var x = cerca(p, dentro); if (x) trovato = true; return x || p; });
      if (trovato) return r.join(taglio);
    }
    if (!schemi) preparaSchemi();
    for (var i = 0; i < schemi.length; i++) {
      var m = schemi[i].re.exec(s);
      if (!m || !schemi[i].tr[n]) continue;
      var pezzi = {};
      schemi[i].ordine.forEach(function (k, j) { pezzi[k] = cerca(m[j + 1], true) || m[j + 1]; });
      return schemi[i].tr[n].replace(/\{(\d)n?\}/g, function (_, k) { return pezzi[k]; });
    }
    // simboli attorno: "👤 Entra", "Chiudi ✕"
    var bordo = /^([^\p{L}\p{N}+(«"]+\s)?(.*?)(\s[^\p{L}\p{N}.!?)»"]+)?$/u.exec(s);
    if (bordo && (bordo[1] || bordo[3])) { var c = cerca(bordo[2], dentro); if (c) return (bordo[1] || '') + c + (bordo[3] || ''); }
    return null;
  }
  function traduci(s) {
    if (lingua === 'it') return s;
    var fatto = pronte.get(s);
    if (fatto !== undefined) return fatto;
    var r = s, corpo = s.trim();
    if (/\p{L}/u.test(corpo)) {
      // su più righe: se intera non c'è, ogni riga va per conto suo
      var t = null, righe = corpo.split('\n');
      if (righe.length > 1 && !testi.has(pulito(corpo))) {
        t = righe.map(function (x) { return cerca(pulito(x)) || x; }).join('\n');
        if (t === corpo) t = null;
      }
      t = t || cerca(pulito(corpo));
      if (t) r = s.slice(0, s.indexOf(corpo)) + t + s.slice(s.indexOf(corpo) + corpo.length);
    }
    if (lingua === 'en') r = r.replace(/\b\d{1,3}(?:\.\d{3})+\b/g, function (x) { return x.replace(/\./g, ','); });   // 5.000 → 5,000
    if (pronte.size > 3000) pronte.clear();
    pronte.set(s, r);
    return r;
  }

  /* ── la pagina ──
     Di ogni testo si ricorda l'originale: se quello che c'è adesso è la nostra traduzione vale l'originale,
     altrimenti uno script l'ha riscritto e si riparte da lì. */
  var SALTA = 'script, style, noscript, textarea, iframe, [translate="no"], .velo,' +
    '.board .nome, .gga h2 span, .testa > div > h1';       // nomi degli account
  var ATTRIBUTI = ['aria-label', 'title', 'placeholder', 'alt', 'data-scritta'];
  var memTesto = new WeakMap(), memAttr = new WeakMap(), memMisti = new WeakMap(), radici = [];
  function originale(ora, info) {
    if (info && info.tr === ora) return info.it;
    var p = pulito(ora);
    return !testi.has(p) && alContrario.has(p) ? alContrario.get(p) : ora;
  }
  function vediTesto(n) {
    var info = memTesto.get(n);
    if (info && info.misto) return;
    if (!/\S/.test(n.data)) return;
    var it = originale(n.data, info), tr = traduci(it);
    memTesto.set(n, { it: it, tr: tr });
    if (n.data !== tr) n.data = tr;
    // in turco il maiuscolo dei CSS cambia la i: quello che resta in italiano (nomi, titoli) lo si dice al browser
    var p = n.parentElement;
    if (!p || p === html || p.tagName === 'TITLE') return;
    if (lingua === 'tr' && tr === it && /[a-z]/i.test(it)) { if (!p.lang) { p.lang = 'it'; memAttr.set(p, Object.assign(memAttr.get(p) || {}, { lang: true })); } }
    else if (memAttr.get(p) && memAttr.get(p).lang) { p.removeAttribute('lang'); memAttr.get(p).lang = false; }
  }
  function vediAttributi(el) {
    for (var i = 0; i < ATTRIBUTI.length; i++) {
      var a = ATTRIBUTI[i], v = el.getAttribute(a);
      if (!v) continue;
      var m = memAttr.get(el); if (!m) memAttr.set(el, m = {});
      var it = originale(v, m[a]), tr = traduci(it);
      m[a] = { it: it, tr: tr };
      if (v !== tr) el.setAttribute(a, tr);
    }
  }
  // frasi con dei pezzi dentro ("Tocca <b>👤</b> in alto"): si cercano intere, "Tocca {0} in alto", così ogni lingua li mette dove le serve.
  // I pezzi sono gli stessi nodi di prima, solo spostati: i loro eventi e i riferimenti degli script restano buoni.
  function vediMisto(el) {
    var ora = [].slice.call(el.childNodes), m = memMisti.get(el);
    if (m) {
      if (m.ora.length === ora.length && m.ora.every(function (n, i) { return n === ora[i]; })) {
        if (m.lingua === lingua) return;
        el.replaceChildren.apply(el, ora = m.prima);
      }
      memMisti.delete(el);
    }
    if (lingua === 'it' || !el.firstElementChild) return;
    var pezzi = [], scritto = false;
    var chiave = pulito(ora.map(function (n) {
      if (n.nodeType === 3) { if (/\p{L}/u.test(n.data)) scritto = true; return originale(n.data, memTesto.get(n)); }
      return n.nodeType === 1 ? '{' + (pezzi.push(n) - 1) + '}' : '';
    }).join(''));
    var tr = scritto && testi.get(chiave); tr = tr && tr[LINGUE.indexOf(lingua)];
    if (!tr) return;
    var nuovi = tr.split(/(\{\d\})/).filter(Boolean).map(function (p) {
      var k = /^\{(\d)\}$/.exec(p); if (k) return pezzi[+k[1]];
      var t = document.createTextNode(p); memTesto.set(t, { misto: true }); return t;
    });
    memMisti.set(el, { prima: ora, ora: nuovi, lingua: lingua });
    el.replaceChildren.apply(el, nuovi);
  }
  function vedi(el) {
    if (el.nodeType === 1) {
      if (el.matches(SALTA)) { if (el.tagName === 'TEXTAREA' && !el.closest('[translate="no"]')) vediAttributi(el); return; }   // del campo solo la scritta grigia, non quello che scrivi
      vediAttributi(el);
      vediMisto(el);
      if (el.shadowRoot && radici.indexOf(el.shadowRoot) < 0) segui(el.shadowRoot);
      if (el.shadowRoot) vedi(el.shadowRoot);
    }
    for (var n = el.firstChild, dopo; n; n = dopo) {
      dopo = n.nextSibling;
      if (n.nodeType === 3) vediTesto(n); else if (n.nodeType === 1) vedi(n);
    }
  }
  function daSaltare(n) { var e = n.nodeType === 1 ? n : n.parentElement; return !!(e && e.closest(SALTA)); }
  var osservatore = new MutationObserver(function (cambi) {
    cambi.forEach(function (c) {
      var n = c.target;
      if (!n.isConnected || daSaltare(n)) return;
      if (c.type === 'characterData') return vediTesto(n);
      if (c.type === 'attributes') return vediAttributi(n);
      if (n.nodeType === 1) vediMisto(n);
      c.addedNodes.forEach(function (x) { if (!x.isConnected) return; if (x.nodeType === 3) vediTesto(x); else if (x.nodeType === 1) vedi(x); });
    });
  });
  function segui(radice) {
    radici.push(radice);
    osservatore.observe(radice, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRIBUTI });
  }
  function applica() {
    html.lang = lingua;
    if (lingua !== 'it' && !radici.length) segui(html);
    if (radici.length) vedi(html);
  }

  /* ── cambio lingua ── */
  var indirizzo = new URL('../lingue/testi.js' + (new URL(me.src).search || ''), me.src).href, caricamento = null;
  function carica() {
    return caricamento || (caricamento = new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = indirizzo;
      s.onload = ok; s.onerror = function () { caricamento = null; s.remove(); no(new Error('traduzioni non caricate')); };
      document.head.appendChild(s);
    }));
  }
  function imposta(l) {
    if (l !== 'it' && LINGUE.indexOf(l) < 0) return Promise.reject(new Error('lingua sconosciuta'));
    return (l === 'it' ? Promise.resolve() : carica()).then(function () {
      lingua = l; pronte.clear();
      try { localStorage.setItem(CHIAVE, l); } catch (e) {}
      applica(); segna();
    });
  }
  window.GoGoLingua = {
    attuale: function () { return lingua; }, imposta: imposta, traduci: traduci, aggiungi: aggiungi,
    italiano: function (s) { return alContrario.get(pulito(s)) || s; },
    testi: function (tabella) { Object.keys(tabella).forEach(function (k) { aggiungi(k, tabella[k]); }); if (lingua !== 'it') applica(); }
  };

  /* ── il tasto con la bandiera ── */
  var svg = function (w, h, dentro) { return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none">' + dentro + '</svg>').replace(/'/g, '%27') + '")'; };
  var stella = '<path fill="#fff" d="' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (i) { var a = Math.PI + i * Math.PI / 5, r = i % 2 ? 1.91 : 5; return (i ? 'L' : 'M') + (38.5 + r * Math.cos(a)).toFixed(2) + ' ' + (20 + r * Math.sin(a)).toFixed(2); }).join('') + 'Z"/>';
  var BANDIERE = {
    it: svg(3, 2, '<path fill="#009246" d="M0 0h1v2H0z"/><path fill="#fff" d="M1 0h1v2H1z"/><path fill="#ce2b37" d="M2 0h1v2H2z"/>'),
    en: svg(60, 40, '<clipPath id="a"><path d="M30 20h30v20zv20H0zH0V0zV0h30z"/></clipPath><path fill="#012169" d="M0 0h60v40H0z"/><path stroke="#fff" stroke-width="8" d="M0 0l60 40M60 0L0 40"/><path clip-path="url(#a)" stroke="#c8102e" stroke-width="5" d="M0 0l60 40M60 0L0 40"/><path stroke="#fff" stroke-width="13" d="M30 0v40M0 20h60"/><path stroke="#c8102e" stroke-width="8" d="M30 0v40M0 20h60"/>'),
    es: svg(3, 2, '<path fill="#aa151b" d="M0 0h3v2H0z"/><path fill="#f1bf00" d="M0 .5h3v1H0z"/><path fill="#aa151b" d="M.72.78h.4v.3a.2.2 0 0 1-.4 0z"/><path fill="#aa151b" d="M.75.68h.34v.07H.75z"/>'),
    el: svg(27, 18, '<path fill="#0d5eaf" d="M0 0h27v18H0z"/><path stroke="#fff" stroke-width="2" d="M10 3h17M10 7h17M0 11h27M0 15h27M5 0v10M0 5h10"/>'),
    tr: svg(60, 40, '<path fill="#e30a17" d="M0 0h60v40H0z"/><circle cx="21" cy="20" r="10" fill="#fff"/><circle cx="23.5" cy="20" r="8" fill="#e30a17"/>' + stella)
  };
  var F = new URL('../lingue/font/', me.src).href, GRECO = 'U+0370-03FF,U+1F00-1FFF';
  var faccia = function (nome, peso, file, dove) { return '@font-face{font-family:"' + nome + '";font-weight:' + peso + ';font-display:swap;src:url("' + F + file + '.woff2") format("woff2");unicode-range:' + dove + '}'; };
  var stile = document.createElement('style');
  stile.setAttribute('data-resta', '');
  stile.textContent =
    // i caratteri del sito non hanno il greco: stessa famiglia, glifi in più. Si scaricano solo se servono.
    // (il pennarello non ha neanche ğ ı ş: in turco i testi col pennarello si scrivono senza)
    faccia('Anton', 400, 'titoli-el', GRECO) + faccia('Fredoka', 700, 'titoli-el', GRECO) +
    [400, 500, 700, 800].map(function (p) { return faccia('Archivo', p, 'testo-el', GRECO); }).join('') +
    faccia('Courier Prime', 400, 'mono-el', GRECO) + faccia('Courier Prime', 700, 'mono-grassetto-el', GRECO) +
    faccia('Permanent Marker', 400, 'mano-el', GRECO) +
    '.tasto-lingua{flex:none;width:2.1rem;height:1.4rem;padding:0;border:0;border-radius:0;cursor:pointer;background:center/100% 100% no-repeat;box-shadow:3px 3px 0 #d2452f;' +
    'transition:transform .15s,box-shadow .15s;-webkit-tap-highlight-color:transparent;position:relative}' +
    '.tasto-lingua::before{content:"";position:absolute;inset:-.65rem -.3rem}' +
    '.tasto-lingua:hover{transform:translate(-1px,-1px);box-shadow:4px 4px 0 #d2452f}' +
    '.tasto-lingua:focus-visible{outline:2px solid #f6d77a;outline-offset:2px}' +
    ['it'].concat(LINGUE).map(function (l) { return 'html[lang="' + l + '"] .tasto-lingua,.menu-lingua [data-l="' + l + '"] i{background-image:' + BANDIERE[l] + '}'; }).join('') +
    '.menu-lingua{position:fixed;z-index:2147483000;min-width:10rem;background:#18150f;border:2px solid #e4b33c;box-shadow:5px 5px 0 #000;font-synthesis:none}' +
    '.menu-lingua[hidden]{display:none}' +
    '.menu-lingua button{display:flex;align-items:center;gap:.7rem;width:100%;min-height:2.75rem;padding:.4rem .9rem;border:0;border-radius:0;background:none;color:#f4efe2;font:500 1rem Archivo,system-ui,sans-serif;text-align:left;cursor:pointer}' +
    '.menu-lingua button:hover,.menu-lingua button:focus-visible{background:#2b2418;outline:none}' +
    '.menu-lingua button[aria-checked="true"]{background:#e4b33c;color:#1a1408;font-weight:700}' +
    '.menu-lingua i{flex:none;width:1.65rem;height:1.1rem;background:center/100% 100% no-repeat}' +
    // sul telefono la bandiera prende il posto della scritta del logo: resta il gatto
    '@media (max-width:560px){html .nav a.brand,html .top a.logo{font-size:0;gap:0}html .nav a.brand img,html .top a.logo img{width:2rem;height:2rem}}' +
    '@media (prefers-reduced-motion:reduce){.tasto-lingua{transition:none}}';
  document.head.appendChild(stile);

  var menu = null, tasto = null;
  function segna() { if (menu) [].forEach.call(menu.children, function (b) { b.setAttribute('aria-checked', String(b.dataset.l === lingua)); }); }
  function chiudi(fuoco) {
    if (!menu || menu.hidden) return;
    menu.hidden = true;
    if (tasto) { tasto.setAttribute('aria-expanded', 'false'); if (fuoco) tasto.focus({ preventScroll: true }); }
  }
  function apri(b) {
    if (!menu) {
      menu = document.createElement('div'); menu.className = 'menu-lingua'; menu.hidden = true;
      menu.setAttribute('role', 'menu'); menu.setAttribute('translate', 'no'); menu.setAttribute('data-resta', '');
      ['it'].concat(LINGUE).forEach(function (l) {
        var v = document.createElement('button'); v.type = 'button'; v.dataset.l = l; v.lang = l; v.setAttribute('role', 'menuitemradio');
        v.append(document.createElement('i'), NOMI[l]);
        v.addEventListener('click', function () { chiudi(true); imposta(l).catch(function (e) { console.warn('[lingua]', e.message); }); });
        menu.appendChild(v);
      });
      menu.addEventListener('keydown', function (e) {
        var d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return;
        e.preventDefault(); e.stopPropagation();
        var v = [].slice.call(menu.children); v[(v.indexOf(document.activeElement) + d + v.length) % v.length].focus();
      });
      document.body.appendChild(menu);
    }
    tasto = b; segna(); menu.hidden = false; b.setAttribute('aria-expanded', 'true');
    var r = b.getBoundingClientRect(), w = menu.offsetWidth;
    menu.style.left = Math.max(8, Math.min(r.right - w, html.clientWidth - w - 8)) + 'px';
    menu.style.top = r.bottom + 12 + 'px';
    menu.querySelector('[aria-checked="true"]').focus({ preventScroll: true });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-gogobar-lingua]');
    if (b) { if (menu && !menu.hidden) chiudi(); else apri(b); }
    else if (menu && !menu.contains(e.target)) chiudi();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') chiudi(true); });
  addEventListener('scroll', function () { chiudi(); }, { passive: true });
  addEventListener('resize', function () { chiudi(); });
  document.addEventListener('gogofilo:uscita', function () { chiudi(); });

  /* ── avvio: se la lingua non è l'italiano le traduzioni arrivano prima del contenuto, così non si vede il cambio ── */
  if (lingua !== 'it') {
    html.lang = lingua;
    if (document.readyState === 'loading') {
      caricamento = Promise.resolve();
      document.write('<script src="' + indirizzo + '"><\/script>');
    } else carica().catch(function () {});
  }
})();
