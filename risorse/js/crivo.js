/*
 * ════════════════════════════════════════════════════════════════
 *  CRIVO MODE · la guida del sito
 * ════════════════════════════════════════════════════════════════
 *
 *  In basso a destra spunta la cima della sua testa. Toccandola si entra in Crivo Mode: esce tutta la testa,
 *  il sito va sotto un velo scuro e i tasti non fanno più niente. Passando sopra un pezzo spiegabile, quello affiora dal
 *  velo scontornato nella sua forma; cliccandolo Crivo dice a cosa serve (da telefono un tocco fa tutto).
 *  Si esce toccando di nuovo lui, o con Esc.
 *
 *  Per metterlo in una pagina, dopo radio.js:
 *      <script src="risorse/js/crivo.js?v=1"></script>            (con ../ se la pagina è in una cartella)
 *
 *  Cosa spiega e cosa dice sta in risorse/crivo/guida.json:
 *    { regole: [{ id, pagine, sel }], battute: { id: [{ f: file in voci/, t: testo, b: apertura della bocca }] } }
 *    b = una cifra 0-4 ogni 40 ms. pagine: nome della cartella ('home' per la radice) oppure '*'.
 *    Vince il componente più interno; a parità, la regola scritta prima.
 *  La testa è in 3D, mossa come un pupazzo: risorse/crivo/testa3d.js. Le voci sono sintetiche, generate in locale con la voce di Crivo.
 *
 *  Per farlo ragionare (un domani, con un modello dietro) basta dargli un cervello; senza, o se non risponde, resta il copione:
 *    GoGoCrivo.cervello = function (richiesta) { return Promise<battuta | [battute]> }
 *      richiesta = { tipo: 'tip' | 'niente' | 'entra' | 'domanda', testo, pagina, oggetto: { id, scritta, stato, copione }, storia: [{ chi, testo }] }
 *      battuta   = { t: testo, audio: URL o Blob, s: smorfia, b: bocca (se manca si ricava dall'audio) }
 *    GoGoCrivo.chiedi('testo')   domanda libera        GoGoCrivo.parla(battuta, true)   mette in coda: così può parlare mentre pensa il resto
 */
(function () {
  if (window.GoGoCrivo) return;
  var me = document.currentScript;
  var radice = new URL('../../', me.src), casa = new URL('risorse/crivo/', radice);
  var versione = new URL(me.src).search || '';
  var file = function (n) { return new URL(n + versione, casa).href; };

  function pagina() {
    var p = location.pathname.slice(radice.pathname.length).split('/')[0];
    return !p || p === 'index.html' ? 'home' : p;
  }

  // ── interfaccia (shadow DOM: gli stili delle pagine non la toccano) ──
  var host = document.createElement('div');
  host.id = 'gogobar-crivo';
  host.setAttribute('data-resta', '');                     // filodiffusione: resta quando cambi pagina
  var root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
<style>
  /* agganciato solo al fondo: così sul telefono segue la barra del browser che va e viene. Tutto scende --sotto oltre il bordo, per non staccarsi mai */
  :host { all: initial; position: fixed; left: 0; right: 0; bottom: 0; height: 0; --sotto: 120px; z-index: 60; pointer-events: none; font-synthesis: none; }
  :host([data-modo]) { z-index: 2147483600; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  .velo { position: absolute; left: 0; bottom: -120px; width: 100%; height: calc(100vh + 120px); height: calc(100lvh + 120px); opacity: 0; transition: opacity .3s; }
  .modo .velo { opacity: 1; pointer-events: auto; cursor: default; }
  .velo .presa { pointer-events: none; }                  /* prende i clic solo in Crivo Mode: da spento il sito resta cliccabile */
  .modo .velo .presa { pointer-events: all; }
  /* il punto interrogativo dice: qui ho qualcosa da dirti */
  .modo .velo.spiega { cursor: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32'%3E%3Crect x='6' y='6' width='24' height='24' fill='%23d2452f'/%3E%3Crect x='3' y='3' width='24' height='24' fill='%23f2ead6' stroke='%231a1408' stroke-width='2'/%3E%3Cpath d='M11 12q0-4 4-4t4 3.600q0 2-2 3t-2 3M15 20v2.500' fill='none' stroke='%231a1408' stroke-width='2.600'/%3E%3C/svg%3E") 4 4, help; }
  .velo .buco { opacity: 0; transition: opacity .16s; }
  .velo .buco.on { opacity: 1; }
  .velo .pezzo { opacity: 0; transition: opacity .16s; }
  .velo .pezzo.on { opacity: 1; }
  .posto { position: absolute; right: calc(var(--largo) * -.12); bottom: calc(var(--alza, 0px) - var(--sotto)); width: var(--largo); height: calc(var(--largo) * 1.5 + var(--sotto)); --largo: clamp(300px, 30vw, 440px); overflow: hidden; }
  .posto canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
  /* dove si tocca: solo la cima da fermo, tutta la testa in Crivo Mode */
  .crivo { position: absolute; left: 50%; bottom: var(--sotto); width: 44%; height: calc(var(--largo) * .21); transform: translateX(-50%); border: 0; background: none; cursor: pointer; pointer-events: none; -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
  .pronto .crivo { pointer-events: auto; }
  .modo .crivo { width: 50%; height: calc(var(--largo) * 1.2); }
  .crivo:focus { outline: none; }
  .crivo:focus-visible { outline: 2px solid #f6d77a; outline-offset: -2px; }
  .fumetto { position: absolute; right: calc(clamp(300px, 30vw, 440px) * .74); bottom: calc(clamp(300px, 30vw, 440px) * .62 + var(--alza, 0px)); width: max-content; max-width: min(290px, calc(100vw - 40px)); padding: .7rem .85rem;
    background: #f2ead6; color: #1a1408; border: 2px solid #1a1408; box-shadow: 4px 4px 0 #d2452f;
    font: 700 16px/1.35 'Courier Prime', 'Courier New', monospace; text-wrap: pretty;
    transform-origin: 100% 80%; transform: scale(.6) rotate(-3deg); opacity: 0; visibility: hidden; transition: transform .2s cubic-bezier(.34, 1.56, .64, 1), opacity .1s, visibility 0s .2s; }
  .fumetto::after { content: ''; position: absolute; right: -16px; bottom: 14px; width: 16px; height: 20px; background: #1a1408; clip-path: polygon(0 0, 100% 100%, 0 70%); }
  .detto .fumetto { transform: rotate(-1deg); opacity: 1; visibility: visible; transition-delay: 0s; }
  @media (max-width: 700px) { .posto { --largo: 230px; } .fumetto::after { right: 34px; bottom: -15px; width: 20px; height: 15px; clip-path: polygon(0 0, 100% 0, 100% 100%); } .fumetto { transform-origin: 80% 100%; right: 30px; bottom: calc(230px * 1.22 + var(--alza, 0px)); font-size: 15px; } }
  @media (max-height: 520px) { .posto { --largo: 220px; } .fumetto { right: 190px; bottom: 110px; } }
  @media (prefers-reduced-motion: reduce) { .fumetto { transition-duration: .01s; } }
</style>
<div class="tutto">
  <svg class="velo" aria-hidden="true">
    <defs>
      <pattern id="filigrana" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(-32)"><path d="M0 3.5Q3.5 0 7 3.5T14 3.5M0 10.5Q3.5 7 7 10.5T14 10.5" fill="none" stroke="#e4b33c" stroke-opacity=".075"/></pattern>
      <mask id="buchi" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%"><rect width="100%" height="100%" fill="#fff"/><g class="buchi"></g></mask>
      <filter id="nero" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB"><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 4 -.6"/></filter>
      <filter id="inchiostro" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB"><feColorMatrix values="0 0 0 0 .102  0 0 0 0 .078  0 0 0 0 .031  0 0 0 1 0"/></filter>
      <filter id="avorio" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feMorphology operator="dilate" radius="1"/><feColorMatrix values="0 0 0 0 .949  0 0 0 0 .918  0 0 0 0 .839  0 0 0 4 0"/></filter>
    </defs>
    <rect class="presa" width="100%" height="100%" fill="#000" fill-opacity="0"/>
    <g mask="url(#buchi)"><rect width="100%" height="100%" fill="#080604" fill-opacity=".74"/><rect width="100%" height="100%" fill="url(#filigrana)"/></g>
    <g class="bordi"></g>
  </svg>
  <div class="fumetto" role="status"></div>
  <div class="posto"><canvas aria-hidden="true"></canvas><button class="crivo" type="button" aria-label="Crivo Mode" aria-pressed="false"></button></div>
</div>`;
  var $ = function (s) { return root.querySelector(s); };
  var tutto = $('.tutto'), corpo = $('.crivo'), fumetto = $('.fumetto'), velo = $('.velo'), buchi = $('.buchi'), bordi = $('.bordi');
  var guida = null, testa = null, modo = false;
  // finché parla Crivo le etichette del sito non spuntano sopra i pezzi, e la nuvola si può indicare come il gatto
  var foglio = document.createElement('style');
  foglio.textContent = '.crivo-mode .nav-icona::after { display: none !important; } .crivo-mode .mascot .cloud { pointer-events: auto !important; }';
  document.documentElement.appendChild(foglio);

  // guarda verso un punto dello schermo
  function guardaVerso(x, y) {
    var r = corpo.getBoundingClientRect();
    testa.guarda((x - (r.left + r.width / 2)) / 480, ((r.top + r.height * .38) - y) / 380);
  }

  // ── voce: una battuta alla volta, le altre aspettano in coda ──
  var lettori = [new Audio(), new Audio()], audio = lettori[0], inCorso = null, coda = [], quadro = 0, tFumetto = 0, volumeRadio = null, storia = [], turno = 0, vecchioUrl = null;
  var R = function () { return window.GoGoBarRadio; };
  // il volume scivola, non salta (dove il volume non si può toccare, come su iPhone, si ferma e basta)
  function scivola(a, a2, ms, poi) {
    var da = a.volume, t0 = performance.now(), io = a.giro = (a.giro || 0) + 1;
    (function passo() { if (a.giro !== io) return; var k = Math.min(1, (performance.now() - t0) / ms); try { a.volume = da + (a2 - da) * k; } catch (e) {} if (k < 1) setTimeout(passo, 12); else if (poi) poi(); })();
  }
  function radioGiu() { var r = R(); if (r && volumeRadio === null && !r.audio.paused) { volumeRadio = r.audio.volume; scivola(r.audio, volumeRadio * .25, 220); } }
  function radioSu() { var r = R(); if (r && volumeRadio !== null) scivola(r.audio, volumeRadio, 500); volumeRadio = null; }
  function ricorda(chi, testo) { storia.push({ chi: chi, testo: testo }); if (storia.length > 24) storia.shift(); }
  function anima() {
    if (!inCorso) return;
    testa.bocca((+(inCorso.b || '').charAt(Math.floor(audio.currentTime * 25 + 1)) || 0) / 4);
    quadro = requestAnimationFrame(anima);
  }
  function zitto(subito) {
    cancelAnimationFrame(quadro); clearTimeout(tFumetto);
    inCorso = null; if (testa) testa.parla(false);
    tutto.classList.remove('parla');
    if (subito) { coda = []; if (!audio.paused) { var via = audio; scivola(via, 0, 60, function () { via.pause(); }); } tutto.classList.remove('detto'); }
    else { radioSu(); tFumetto = setTimeout(function () { tutto.classList.remove('detto'); }, 1800); }
  }
  lettori.forEach(function (a) { a.preload = 'auto'; a.addEventListener('ended', function () { if (a !== audio) return; if (coda.length) dici(coda.shift()); else zitto(false); }); });
  // apertura della bocca ricavata dal suono: 25 cifre 0-4 al secondo, come in guida.json
  function labiale(pezzo) {
    var C = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    return pezzo.arrayBuffer().then(function (a) { return new C(1, 1, 24000).decodeAudioData(a); }).then(function (s) {
      var x = s.getChannelData(0), h = Math.round(s.sampleRate / 25), e = [];
      for (var i = 0; i + h <= x.length; i += h) { var q = 0; for (var j = 0; j < h; j++) q += x[i + j] * x[i + j]; e.push(20 * Math.log10(Math.sqrt(q / h) + 1e-5)); }
      var forte = e.slice().sort(function (a, b) { return a - b; })[Math.floor(e.length * .95)] || 0;
      return e.map(function (v) { return Math.round(4 * Math.pow(Math.max(0, Math.min(1, (v - forte + 24) / 24)), 1.3)); }).join('');
    });
  }
  function dici(b) {
    cancelAnimationFrame(quadro); clearTimeout(tFumetto);
    inCorso = b; ricorda('crivo', b.t); if (b.f) segnaDetta(b.f);
    fumetto.textContent = b.t; tutto.classList.add('detto', 'parla');
    testa.smorfia(b.s || 'ghigno'); radioGiu();
    if (vecchioUrl) { setTimeout(URL.revokeObjectURL.bind(URL, vecchioUrl), 500); vecchioUrl = null; }
    var muto = function () { if (inCorso === b) { if (coda.length) setTimeout(function () { if (inCorso === b) dici(coda.shift()); }, 900 + b.t.length * 45); else setTimeout(function () { if (inCorso === b) zitto(false); }, b.t.length * 45); } };   // senza audio resta il fumetto
    if (!b.f && !b.audio) return muto();
    if (b.audio && !b.b) (typeof b.audio === 'string' ? fetch(b.audio).then(function (r) { return r.blob(); }) : Promise.resolve(b.audio)).then(labiale).then(function (v) { b.b = v; }).catch(function () {});
    if (!audio.paused) audio = lettori[audio === lettori[0] ? 1 : 0];
    audio.giro = (audio.giro || 0) + 1; audio.volume = 1;
    audio.src = b.pezzo ? (vecchioUrl = URL.createObjectURL(b.pezzo)) : b.f ? file('voci/' + b.f + '.mp3') : typeof b.audio === 'string' ? b.audio : (vecchioUrl = URL.createObjectURL(b.audio));
    var suo = audio;
    suo.play().then(function () { if (inCorso === b && suo === audio) { testa.parla(true); anima(); } }).catch(muto);
  }
  function parla(b, inCoda) {
    if (!testa || !b || !b.t) return;
    if (inCoda && inCorso) return void coda.push(b);
    turno++; zitto(true); dici(b);
  }
  // ── cosa sa: le battute con "cosa" valgono solo per quel gioco, disco, video, persona… e il pezzo indicato dice da sé cos'è ──
  function slug(t) { return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function testi(n) {                                      // tutto quello che c'è scritto nel pezzo, in italiano anche se il sito è in un'altra lingua
    if (!n) return '';
    var L = window.GoGoLingua, it = function (s) { return L && L.italiano ? L.italiano(s) : s; }, o = [it(n.getAttribute('aria-label') || ''), (n.dataset && n.dataset.nomi) || ''], g = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
    while (g.nextNode()) o.push(it(g.currentNode.data));
    return o.join(' ');
  }
  function dentro() { try { return !!GoGoAccount.stato().account; } catch (e) { return false; } }
  function contesto(id, n) {                               // e quello che non c'è scritto: gioco scelto, disco girato, musica accesa, lucchetti
    var t = testi(n), r = R(), suona = r && !r.audio.paused, d = n && n.closest('.pannello'), q = function (s) { var e = document.querySelector(s); return e ? e.textContent : ''; };
    if (id === 'start' || id === 'schermo') t = q('#titolo') + (/🔒/.test(q('#start')) ? ' chiuso' : '');
    if (id === 'dischi') t += ' ' + ((n && n.dataset.album) || (d ? d.dataset.album : ''));
    if (id === 'ascolta') t = (d ? d.dataset.album : '') + (/🔒/.test(t) ? ' chiuso' : '');
    if (id === 'account' || id === 'gatto') t = dentro() ? 'dentro' : '';
    if (id === 'radio' || id === 'play') t = suona ? 'accesa' : '';
    return t;
  }
  var MEMORIA = 'gogobarCrivo.v1', dette = [];
  try { dette = JSON.parse(localStorage.getItem(MEMORIA) || '[]'); if (!Array.isArray(dette)) dette = []; } catch (e) {}
  function segnaDetta(f) { dette = dette.filter(function (x) { return x !== f; }).concat(f).slice(-400); try { localStorage.setItem(MEMORIA, JSON.stringify(dette)); } catch (e) {} }
  // prima le cose precise mai dette, poi quelle generali mai dette, poi la più vecchia: non si ripete finché ha altro da dire
  function delCopione(id, n) {
    var tutte = guida && guida.battute[id];
    if (!tutte) return null;
    var t = '-' + slug(contesto(id, n)) + '-', lungo = 0;
    var calza = tutte.filter(function (b) { return b.c && t.indexOf('-' + b.c + '-') >= 0; });
    if (calza.some(function (b) { return b.c === 'chiuso'; })) calza = calza.filter(function (b) { return b.c === 'chiuso'; });
    calza.forEach(function (b) { lungo = Math.max(lungo, b.c.length); });
    calza = calza.filter(function (b) { return b.c.length === lungo; });
    var libere = tutte.filter(function (b) { return !b.c; }), mai = function (b) { return dette.indexOf(b.f) < 0; };
    var precise = /^(film|brano|dischi|banda|posto|filtri|manifesto|istruzioni)$/.test(id) && calza.length || lungo && calza[0].c === 'chiuso';
    var giro = precise ? calza : calza.concat(libere), scelte = calza.filter(mai);
    if (!scelte.length) scelte = giro.filter(mai);
    if (!scelte.length) scelte = [giro.slice().sort(function (a, b) { return dette.indexOf(a.f) - dette.indexOf(b.f); })[0]];
    var b = scelte[Math.floor(Math.random() * scelte.length)];
    return b && { t: b.t, f: b.f, b: b.b, s: b.s || { esce: 'beato', niente: 'perplesso', insisti: 'perplesso' }[id] };
  }
  // la voce si scarica già al passaggio del mouse: al clic parte subito e intera
  var pronta = null, uguali = { el: null, n: 0, t: 0 };
  function prepara(c) {
    var b = delCopione(c.id, c.el); if (!b) return;
    pronta = { el: c.el, b: b, t: contesto(c.id, c.el) };
    fetch(file('voci/' + b.f + '.mp3')).then(function (r) { return r.ok ? r.blob() : null; }).then(function (p) { if (p) b.pezzo = p; }).catch(function () {});
  }
  function perIl(r) {
    if (!r.el) return delCopione(r.id || r.tipo);
    var ora = Date.now(); if (uguali.el === r.el && ora - uguali.t < 25000) uguali.n++; else uguali = { el: r.el, n: 1 }; uguali.t = ora;
    if (uguali.n > 3 && uguali.n % 2 === 0) return delCopione('insisti');
    var b = pronta && pronta.el === r.el && pronta.t === contesto(r.id, r.el) && pronta.b; pronta = null;
    return b || delCopione(r.id, r.el);
  }
  // chiede al cervello, se c'è; se tace, sbaglia o ci mette troppo, va il copione
  function chiedi(r) {
    var io = ++turno, riserva = perIl(r), pensa = window.GoGoCrivo && GoGoCrivo.cervello;
    if (r.testo) ricorda('visitatore', r.testo);
    if (typeof pensa !== 'function') { if (riserva) parla(riserva); return Promise.resolve(); }
    var n = r.el, scritta = n ? (n.getAttribute('aria-label') || n.textContent.trim() || (n.querySelector('[alt]') || n).alt || '').replace(/\s+/g, ' ').trim().slice(0, 200) : '';
    var richiesta = { tipo: r.tipo, testo: r.testo || '', pagina: pagina(), oggetto: r.id ? { id: r.id, scritta: scritta, stato: contesto(r.id, r.el).replace(/\s+/g, ' ').trim().slice(0, 200), copione: guida.battute[r.id].map(function (b) { return b.t; }) } : null, storia: storia.slice() };
    zitto(true); testa.smorfia('perplesso');
    return Promise.race([Promise.resolve().then(function () { return pensa(richiesta); }), new Promise(function (_, no) { setTimeout(function () { no(new Error('troppo lento')); }, 8000); })])
      .then(function (b) { if (io !== turno || !modo) return; b = [].concat(b || []).filter(function (x) { return x && x.t; }); if (!b.length) throw new Error('muto'); parla(b[0]); b.slice(1).forEach(function (x) { parla(x, true); }); })
      .catch(function (e) { if (io !== turno || !modo) return; console.warn('[crivo]', e.message); if (riserva) parla(riserva); });
  }

  // ── che componente c'è sotto il puntatore ──
  function regole() {
    var p = pagina();
    return guida.regole.filter(function (r) { return r.pagine === '*' || r.pagine.split(',').indexOf(p) >= 0; });
  }
  var attive = [], INTERI = { gatto: '.float' };            // il gatto affiora con la sua nuvola, non le passa attraverso
  // il nodo, o il primo dei suoi contenitori, che ha una regola
  function componente(n) {
    for (; n && n.nodeType === 1 && n !== document.body; n = n.parentElement)
      for (var i = 0; i < attive.length; i++) if (n.matches(attive[i].sel)) return { el: INTERI[attive[i].id] && n.closest(INTERI[attive[i].id]) || n, id: attive[i].id };
    return null;
  }
  function sotto(x, y) {
    var pila = document.elementsFromPoint(x, y);
    for (var i = 0; i < pila.length; i++) {
      if (pila[i] === host) continue;
      var c = componente(pila[i]);
      if (c) return c;
    }
    return null;
  }

  // ── sagome: la forma vera di un pezzo di pagina, fatta di riquadri, immagini, icone e lettere ──
  var SVG = 'http://www.w3.org/2000/svg';
  function nodo(tipo, attr, dove) { var n = document.createElementNS(SVG, tipo); for (var k in attr) n.setAttribute(k, attr[k]); if (dove) dove.appendChild(n); return n; }
  function trasparente(c) { return c === 'transparent' || /,\s*0\)$/.test(c) || /\/\s*0\)$/.test(c); }
  // quanto un nodo è girato e scalato, contando i contenitori
  function piega(n) {
    var m = new DOMMatrix();
    for (; n && n.nodeType === 1; n = n.parentElement) {
      var c = getComputedStyle(n), t = new DOMMatrix();
      if (c.rotate && c.rotate !== 'none') t.rotateSelf(parseFloat(c.rotate) || 0);
      if (c.scale && c.scale !== 'none') { var s = c.scale.split(' ').map(Number); t.scaleSelf(s[0], s[1] === undefined ? s[0] : s[1]); }
      if (c.transform !== 'none') t.multiplySelf(new DOMMatrix(c.transform));
      m = t.multiply(m);
    }
    return m;
  }
  // una tela disegnata in trasparenza, resa piena: altrimenti il contorno non la vede
  function piena(n) {
    var t = document.createElement('canvas'), d = t.getContext('2d'); t.width = n.width; t.height = n.height;
    for (var i = 0; i < 16; i++) d.drawImage(n, 0, 0);
    return t.toDataURL();
  }
  function sagoma(el) {
    var corpo = 0, forma = nodo('g', {}), sopra = nodo('g', {}), segni = nodo('g', { filter: 'url(#inchiostro)' }, sopra), base = el.getBoundingClientRect(), parole = 0, box = [], tela = document.createElement('canvas').getContext('2d'), pieghe = new Map();
    var gira = function (n) { if (!pieghe.has(n)) pieghe.set(n, piega(n)); return pieghe.get(n); };
    // un riferimento centrato sul nodo, già girato come lui
    var posa = function (r, m) { return 'matrix(' + [m.a, m.b, m.c, m.d, r.left + r.width / 2 - base.left, r.top + r.height / 2 - base.top].map(function (v) { return +v.toFixed(4); }).join(' ') + ')'; };
    var coperto = function (r) { return box.some(function (b) { return r.left >= b.left - 1 && r.right <= b.right + 1 && r.top >= b.top - 1 && r.bottom <= b.bottom + 1; }); };
    function disegno(n) {                                  // un'icona: si copia con i suoi colori, e si mette dove sta
      var copia = n.cloneNode(true), da = [n].concat([].slice.call(n.querySelectorAll('*'))), a = [copia].concat([].slice.call(copia.querySelectorAll('*')));
      da.forEach(function (x, i) { var c = getComputedStyle(x); ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'display', 'visibility', 'font', 'text-anchor'].forEach(function (p) { a[i].style.setProperty(p, c.getPropertyValue(p)); }); a[i].removeAttribute('class'); });
      var m = n.getScreenCTM && n.getScreenCTM(); if (!m) return;
      var g = nodo('g', { transform: 'matrix(' + [m.a, m.b, m.c, m.d, m.e - base.left, m.f - base.top].join(' ') + ')' });
      if (n.tagName.toLowerCase() === 'svg') while (copia.firstChild) g.appendChild(copia.firstChild); else { copia.removeAttribute('transform'); copia.style.transform = 'none'; g.appendChild(copia); }
      forma.appendChild(g); segni.appendChild(g.cloneNode(true));
    }
    function immagine(n, src, r, c, dove) {
      var w = n.offsetWidth, h = n.offsetHeight, adatta = { cover: 'xMidYMid slice', fill: 'none' }[c.objectFit] || 'xMidYMid meet';
      nodo('image', { href: src, x: -w / 2, y: -h / 2, width: w, height: h, preserveAspectRatio: adatta, transform: posa(r, gira(n)) }, dove);
    }
    function lettere(t) {
      var p = t.parentElement, c = getComputedStyle(p), s = t.data, re = /\S+/g, q, giro = document.createRange();
      if (trasparente(c.color) && trasparente(c.webkitTextStrokeColor)) return;
      tela.font = c.font; var alto = tela.measureText('H').fontBoundingBoxAscent, basso = tela.measureText('H').fontBoundingBoxDescent;
      while ((q = re.exec(s)) && parole < 90) {
        giro.setStart(t, q.index); giro.setEnd(t, q.index + q[0].length); var r = giro.getBoundingClientRect();
        if (!r.width || coperto(r)) continue;
        parole++; corpo = Math.max(corpo, parseFloat(c.fontSize) || 0); var x = q[0]; if (c.textTransform === 'uppercase') x = x.toLocaleUpperCase((p.closest('[lang]') || {}).lang || 'it'); else if (c.textTransform === 'lowercase') x = x.toLowerCase();
        var l = nodo('text', { x: 0, y: (alto - basso) / 2, 'text-anchor': 'middle', transform: posa(r, gira(p)) }, forma); l.textContent = x; l.style.font = c.font; l.style.letterSpacing = c.letterSpacing; l.style.fill = '#000'; segni.appendChild(l.cloneNode(true));
      }
    }
    (function scendi(n) {
      if (n.nodeType === 3) return lettere(n);
      if (n.nodeType !== 1) return;
      var c = getComputedStyle(n), r = n.getBoundingClientRect(), tipo = n.tagName.toLowerCase();
      if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < .05) return;
      if (n instanceof SVGElement) { if (!coperto(r)) disegno(n); return; }
      var w = n.offsetWidth, h = n.offsetHeight, bordo = ['Top', 'Right', 'Bottom', 'Left'].filter(function (k) { return parseFloat(c['border' + k + 'Width']) > 0 && c['border' + k + 'Style'] !== 'none' && !trasparente(c['border' + k + 'Color']); }).length;
      if (w && h && !coperto(r)) {
        if (tipo === 'img' && /\.(png|webp|svg|gif)(\?|$)/i.test(n.currentSrc || n.src)) { immagine(n, n.currentSrc || n.src, r, c, forma); immagine(n, n.currentSrc || n.src, r, c, sopra); }
        else if (tipo === 'canvas' && trasparente(c.backgroundColor)) { try { immagine(n, piena(n), r, c, forma); } catch (e) { box.push(r); } }
        else if (tipo === 'img' || tipo === 'video' || !trasparente(c.backgroundColor) || bordo > 2 || (c.backgroundImage !== 'none' && c.backgroundSize === 'auto')) {
          var ritaglio = c.maskImage && c.maskImage !== 'none' || c.clipPath !== 'none';
          if (ritaglio) {                                  // carta strappata e simili: stesso ritaglio della pagina
            var fo = nodo('foreignObject', { x: -w / 2, y: -h / 2, width: w, height: h, transform: posa(r, gira(n)) }, forma), d = document.createElement('div');
            d.style.cssText = 'width:100%;height:100%;background:#000'; ['clip-path', 'mask-image', 'mask-size', 'mask-position', 'mask-repeat', 'mask-composite', 'mask-origin', 'mask-clip'].forEach(function (k) { d.style.setProperty(k, c.getPropertyValue(k)); }); fo.appendChild(d);
          } else nodo('rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: /%/.test(c.borderTopLeftRadius) ? Math.min(w, h) * parseFloat(c.borderTopLeftRadius) / 100 : Math.min(parseFloat(c.borderTopLeftRadius) || 0, w / 2, h / 2), transform: posa(r, gira(n)) }, forma);
          box.push(r); if (c.overflowX !== 'visible') return;
        }
      }
      for (var f = n.firstChild; f; f = f.nextSibling) scendi(f);
    })(el);
    if (!forma.childNodes.length) nodo('rect', { x: 0, y: 0, width: base.width, height: base.height }, forma);
    return { forma: forma, sopra: sopra, sottile: !!segni.childNodes.length, corpo: corpo };
  }

  // ── velo: il pezzo scelto affiora, scontornato come Crivo (bordo avorio, ombra rossa, un po' di luce attorno) ──
  var scelto = null, tScende = 0, giro = 0, punto = null, conto = 0;
  function firma(el) { var r = el.getBoundingClientRect(), m = getComputedStyle(el).transform; return [Math.round(r.width), Math.round(r.height), m, el.className && el.className.baseVal === undefined ? el.className : '', el.textContent.length].join('|'); }
  function ricalca(s) {
    var g = sagoma(s.el); s.buco.replaceChildren(g.forma); s.ombra.replaceChildren(g.forma.cloneNode(true)); s.sopra.replaceChildren(g.sopra); s.fondo.replaceChildren(g.sopra.firstChild.cloneNode(true)); s.fondo.firstChild.removeAttribute('filter'); var chiude = g.sottile ? Math.min(16, Math.max(4, g.corpo * .15)) : 0, m = s.filtro.querySelectorAll('feMorphology');   // tra una lettera e l'altra il fondo resta pieno
    m[0].setAttribute('radius', (g.sottile ? 5 : 3) + chiude); m[1].setAttribute('radius', chiude || .01); s.firma = firma(s.el); s.quando = performance.now();
  }
  // quanto del pezzo, da sopra, sta dietro la barra che resta ferma in cima: lì non affiora
  function fermo(n) { for (; n && n.nodeType === 1; n = n.parentElement) if (/fixed|sticky/.test(getComputedStyle(n).position)) return true; return false; }
  function nascosto(s, r) {
    var barra = 0, da = Math.max(0, r.top), a = Math.min(innerHeight, r.bottom), x = punto && punto.pointerType === 'mouse' && punto.clientX > r.left && punto.clientX < r.right ? punto.clientX : r.left + r.width / 2;
    for (var y = da + 1; y < a; y += 6) { var p = document.elementsFromPoint(x, y).filter(function (n) { return n !== host; })[0]; if (p && s.el.contains(p)) break; if (p && !p.contains(s.el) && fermo(p)) barra = y; }
    return y >= a || !barra || y - barra > 12 ? 0 : y - r.top - 3;
  }
  function misura(s) {
    var ora = performance.now(); if (ora - s.quando > 90 && firma(s.el) !== s.firma) ricalca(s);
    var r = s.el.getBoundingClientRect(), t = 'translate(' + r.left + ' ' + (r.top - velo.getBoundingClientRect().top) + ')';
    if (t === s.dove && s.dentro === s.firma) return; s.dove = t; s.dentro = s.firma;
    var su = nascosto(s, r); s.taglio.setAttribute('y', su || -60); s.taglio.setAttribute('height', r.height + 120); s.taglio.setAttribute('x', -60); s.taglio.setAttribute('width', r.width + 120);
    s.buco.setAttribute('transform', t); s.pezzo.setAttribute('transform', t);
    var f = { x: -40, y: -40, width: r.width + 80, height: r.height + 80 }; for (var k in f) s.filtro.setAttribute(k, f[k]);
  }
  function lascia() {
    if (!scelto) return;
    var s = scelto; scelto = null;
    velo.classList.remove('spiega'); s.buco.classList.remove('on'); s.pezzo.classList.remove('on');
    setTimeout(function () { s.buco.remove(); s.pezzo.remove(); }, 200);
  }
  var ghignato = 0;
  function scegli(c) {
    if (!c) return lascia();
    if (scelto && scelto.el === c.el) return;
    lascia();
    var id = 'contorno' + (++conto), s = scelto = { el: c.el, id: c.id, buco: nodo('g', { 'class': 'buco', filter: 'url(#nero)' }, buchi), pezzo: nodo('g', { 'class': 'pezzo' }, bordi), quando: 0 };
    s.filtro = nodo('filter', { id: id, filterUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' }, s.pezzo);
    s.filtro.innerHTML = '<feColorMatrix in="SourceAlpha" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 5 -1" result="f"/><feMorphology in="f" operator="dilate" radius="3" result="d0"/><feMorphology in="d0" operator="erode" radius="0" result="d"/><feOffset in="d" dx="4" dy="4" result="o"/>' +
      '<feGaussianBlur in="d" stdDeviation="11" result="l"/><feFlood flood-color="#f6d77a" flood-opacity=".55"/><feComposite in2="l" operator="in" result="luce"/><feFlood flood-color="#d2452f"/><feComposite in2="o" operator="in" result="rosso"/>' +
      '<feFlood flood-color="#f2ead6"/><feComposite in2="d" operator="in" result="avorio"/><feMerge result="t"><feMergeNode in="luce"/><feMergeNode in="rosso"/><feMergeNode in="avorio"/></feMerge><feComposite in="t" in2="f" operator="out"/>';
    var taglio = nodo('clipPath', { id: id + 't' }, s.pezzo); s.taglio = nodo('rect', {}, taglio); s.buco.setAttribute('clip-path', 'url(#' + id + 't)'); s.pezzo.setAttribute('clip-path', 'url(#' + id + 't)');
    s.ombra = nodo('g', { filter: 'url(#' + id + ')' }, s.pezzo); s.fondo = nodo('g', { filter: 'url(#avorio)' }, s.pezzo); s.sopra = nodo('g', {}, s.pezzo);
    ricalca(s); misura(s); void s.buco.getBoundingClientRect();
    prepara(c);
    velo.classList.add('spiega'); s.buco.classList.add('on'); s.pezzo.classList.add('on');
    if (!inCorso && performance.now() - ghignato > 2500) { ghignato = performance.now(); testa.smorfia('ghigno'); }   // ha qualcosa da dire
  }
  // la copertina di un disco si gira: sul retro ci sono le canzoni, e si indicano quelle
  function gira(el, su) {
    if (!el.gira || el.classList.contains('girata') === su) return;
    el.gira(su);
    var retro = el.firstElementChild;
    (function aspetta(n) {                                 // il contorno si ricalca quando il disco è fermo
      if (n && (retro.classList.contains('girando') || Math.abs(new DOMMatrix(getComputedStyle(retro).transform).m11) < .99)) return void setTimeout(aspetta, 120, n - 1);
      if (scelto && scelto.el === el) { scelto.firma = ''; misura(scelto); }
    })(30);
  }
  function spiega(c) { scegli(c); testa.colpo(); if (c.el.gira) gira(c.el, !c.el.classList.contains('girata')); chiedi({ tipo: 'tip', id: c.id, el: c.el }).then(function () { if (scelto && scelto.el === c.el) prepara(c); }); }
  function segui() {                                       // scorrendo o con le animazioni della pagina il pezzo si sposta
    if (!modo) return;
    if (scelto) { if (scelto.el.isConnected) misura(scelto); else lascia(); }
    giro = requestAnimationFrame(segui);
  }
  velo.addEventListener('pointermove', function (e) {
    punto = e; guardaVerso(e.clientX, e.clientY);
    if (e.pointerType === 'mouse') scegli(sotto(e.clientX, e.clientY));
  });
  velo.addEventListener('pointerleave', function () { punto = null; lascia(); });
  velo.addEventListener('click', function (e) {
    var c = sotto(e.clientX, e.clientY);
    guardaVerso(e.clientX, e.clientY);
    if (c) spiega(c); else { lascia(); chiedi({ tipo: 'niente' }); }
  });
  addEventListener('scroll', function () { if (modo && punto && punto.pointerType === 'mouse') scegli(sotto(punto.clientX, punto.clientY)); }, { passive: true, capture: true });

  // da tastiera: Tab sceglie, Invio o Spazio fanno parlare Crivo invece di premere il tasto, Esc esce
  document.addEventListener('focusin', function (e) {
    if (!modo || e.target === host) return;
    var c = componente(e.target);
    if (c) { scegli(c); var r = c.el.getBoundingClientRect(); guardaVerso(r.left + r.width / 2, r.top + r.height / 2); }
  });
  addEventListener('keydown', function (e) {
    if (!modo) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); return esci(); }
    if (e.target !== host && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopImmediatePropagation(); var c = componente(e.target); if (c && !e.repeat) spiega(c); }
  }, true);

  // ── dentro e fuori ──
  function entra() {
    if (modo || !guida) return;
    modo = true; document.documentElement.classList.add('crivo-mode'); attive = regole();
    host.setAttribute('data-modo', ''); tutto.classList.add('modo'); corpo.setAttribute('aria-pressed', 'true');
    testa.modo(true); segui(); chiedi({ tipo: 'entra' });
  }
  function esci(zittoSubito) {
    if (!modo) return;
    modo = false; document.documentElement.classList.remove('crivo-mode'); punto = null; lascia(); cancelAnimationFrame(giro);
    document.querySelectorAll('.girata').forEach(function (d) { if (d.gira) d.gira(false); });
    tutto.classList.remove('modo'); corpo.setAttribute('aria-pressed', 'false');
    setTimeout(function () { if (!modo) host.removeAttribute('data-modo'); }, 320);
    if (zittoSubito) { zitto(true); radioSu(); testa.modo(false); return; }
    parla(delCopione('esce'));                                              // saluta, poi scende
    clearTimeout(tScende); tScende = setTimeout(function () { if (!modo) testa.modo(false); }, 1500);
  }
  corpo.addEventListener('click', function () { if (modo) esci(); else entra(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && inCorso) { zitto(true); radioSu(); } });

  // ── pagina ──
  function sistema() {
    var barra = document.querySelector('.lettore-b');      // il lettore fisso di Musica: Crivo ci sta sopra
    var alza = barra && getComputedStyle(barra).position === 'fixed' ? barra.offsetHeight : 0;
    host.style.setProperty('--alza', alza + 'px'); host.style.setProperty('--sotto', alza ? '0px' : '120px');
    if (guida) attive = regole();
  }
  document.addEventListener('gogofilo:uscita', function () { esci(true); });
  document.addEventListener('gogofilo:pagina', sistema);
  addEventListener('resize', sistema);

  document.body.appendChild(host); sistema();
  // three.js e la geometria pesano: si caricano a pagina ferma, una volta per visita (con la filodiffusione restano)
  function carica() {
    Promise.all([
      fetch(file('guida.json')).then(function (r) { return r.json(); }),
      import(file('testa3d.js')).then(function (m) { return m.crea($('canvas'), casa.href, versione); })
    ]).then(function (x) {
      guida = x[0]; testa = x[1]; sistema();
      tutto.classList.add('pronto');
    }).catch(function (e) { console.error('[crivo]', e); host.remove(); });   // senza WebGL il sito resta com'era
  }
  var quando = window.requestIdleCallback ? function () { requestIdleCallback(carica, { timeout: 3000 }); } : function () { setTimeout(carica, 800); };
  if (document.readyState === 'complete') quando(); else addEventListener('load', quando);

  window.GoGoCrivo = {
    entra: entra, esci: esci, attivo: function () { return modo; }, cervello: null, parla: parla,
    chiedi: function (testo) { if (guida && !modo) entra(); return chiedi({ tipo: 'domanda', testo: testo }); }
  };
})();
