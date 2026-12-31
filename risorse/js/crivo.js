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
 *      richiesta = { tipo: 'tip' | 'niente' | 'entra' | 'domanda', testo, pagina, oggetto: { id, scritta, copione }, storia: [{ chi, testo }] }
 *      battuta   = { t: testo, audio: URL o Blob, s: smorfia, b: bocca (se manca si ricava dall'audio) }
 *    GoGoCrivo.chiedi('testo')   domanda libera        GoGoCrivo.parla(battuta, true)   mette in coda: così può parlare mentre pensa il resto
 *
 *  Le canne: in Crivo Mode se ne compra una con le GoGoldBar (PREZZO, poi PER volte tanto per ogni canna di fila), e lo vede fumato solo chi ha pagato.
 *  Niente battute nuove: sono quelle di guida.json rallentate, con la tosse nei silenzi, i blocchi e, dalla quarta, la battuta di un'altra cosa.
 *  Ne smaltisce una ogni SMALTISCE; alla quinta crolla e per CROLLO non risponde. Stato in localStorage 'crivo.canne.v1' { id, n, t, giu }.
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

  var TRIFASE = new URL('giochi/corri-marf/ogg/trifase.webp', radice).href;   // la canna è quella di Corri Marf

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
  .bomba, .fumo { pointer-events: none; } .fumo { image-rendering: pixelated; }
  /* la canna in vendita: un tasto del sito, a sinistra della testa */
  .canna { position: absolute; right: calc(clamp(300px, 30vw, 440px) * .72); bottom: calc(clamp(300px, 30vw, 440px) * .16 + var(--alza, 0px)); display: inline-flex; align-items: center; gap: .55rem; min-height: 44px; padding: .5rem .8rem;
    background: #e4b33c; color: #1a1408; border: 0; box-shadow: 3px 3px 0 #d2452f; cursor: pointer; font: 700 16px/1 'Courier Prime', 'Courier New', monospace; white-space: nowrap; touch-action: manipulation; -webkit-tap-highlight-color: transparent;
    opacity: 0; visibility: hidden; transform: translateY(8px); transition: transform .15s, box-shadow .15s, background .2s, opacity .2s, visibility 0s .2s; }
  .modo .canna:not([hidden]) { opacity: 1; visibility: visible; transform: none; pointer-events: auto; transition-delay: 0s; }
  .canna[hidden] { display: none; }
  .modo .canna:hover, .modo .canna:focus-visible { background: #f6d77a; transform: translate(-1px, -1px); box-shadow: 4px 4px 0 #d2452f; outline: none; }
  .modo .canna:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0 #d2452f; }
  .canna.no { animation: no .3s; }
  @keyframes no { 20%, 60% { translate: -5px 0; } 40%, 80% { translate: 5px 0; } }
  .canna .spino { width: 84px; height: 63px; flex: none; margin: -24px 2px -14px -18px; rotate: 18deg; filter: drop-shadow(2px 2px 0 #1a1408); transition: rotate .2s; }
  .modo .canna:hover .spino { rotate: 8deg; }
  .canna .prezzo { display: inline-flex; align-items: center; gap: .3em; }
  .canna .prezzo svg { width: 1em; height: 1em; }
  .fumetto { z-index: 1; position: absolute; right: calc(clamp(300px, 30vw, 440px) * .74); bottom: calc(clamp(300px, 30vw, 440px) * .62 + var(--alza, 0px)); width: max-content; max-width: min(290px, calc(100vw - 40px)); padding: .7rem .85rem;
    background: #f2ead6; color: #1a1408; border: 2px solid #1a1408; box-shadow: 4px 4px 0 #d2452f;
    font: 700 16px/1.35 'Courier Prime', 'Courier New', monospace; text-wrap: pretty;
    transform-origin: 100% 80%; transform: scale(.6) rotate(-3deg); opacity: 0; visibility: hidden; transition: transform .2s cubic-bezier(.34, 1.56, .64, 1), opacity .1s, visibility 0s .2s; }
  .fumetto::after { content: ''; position: absolute; right: -16px; bottom: 14px; width: 16px; height: 20px; background: #1a1408; clip-path: polygon(0 0, 100% 100%, 0 70%); }
  .detto .fumetto { transform: rotate(-1deg); opacity: 1; visibility: visible; transition-delay: 0s; }
  @media (max-width: 700px) { .posto { --largo: 230px; } .fumetto::after { right: 34px; bottom: -15px; width: 20px; height: 15px; clip-path: polygon(0 0, 100% 0, 100% 100%); } .canna { right: calc(230px * .74); bottom: calc(18px + var(--alza, 0px)); padding: .5rem .6rem; } .canna .spino { width: 68px; height: 51px; margin: -20px 0 -12px -14px; } .fumetto { transform-origin: 80% 100%; right: 30px; bottom: calc(230px * 1.22 + var(--alza, 0px)); font-size: 15px; } }
  @media (max-height: 520px) { .posto { --largo: 220px; } .canna { right: 165px; bottom: calc(18px + var(--alza, 0px)); } .fumetto { right: 190px; bottom: 110px; } }
  @media (prefers-reduced-motion: reduce) { .fumetto { transition-duration: .01s; } .canna.no { animation: none; } }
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
  <div class="posto"><canvas aria-hidden="true"></canvas><canvas class="bomba" aria-hidden="true"></canvas><canvas class="fumo" aria-hidden="true"></canvas><button class="crivo" type="button" aria-label="Crivo Mode" aria-pressed="false"></button></div>
  <button class="canna" type="button" aria-label="Offri una canna a Crivo" hidden><img class="spino" alt="" src="${TRIFASE}"><span class="prezzo" translate="no"></span></button>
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
  var audio = new Audio(), inCorso = null, coda = [], quadro = 0, tFumetto = 0, volumeRadio = null, ultima = {}, storia = [], turno = 0, vecchioUrl = null;
  audio.preload = 'auto'; audio.preservesPitch = audio.webkitPreservesPitch = audio.mozPreservesPitch = false;   // rallentata, la voce scende anche di tono
  var R = function () { return window.GoGoBarRadio; };
  function radioGiu() { var r = R(); if (r && volumeRadio === null && !r.audio.paused) { volumeRadio = r.audio.volume; r.audio.volume = volumeRadio * .25; } }
  function radioSu() { var r = R(); if (r && volumeRadio !== null) r.audio.volume = volumeRadio; volumeRadio = null; }
  function ricorda(chi, testo) { storia.push({ chi: chi, testo: testo }); if (storia.length > 24) storia.shift(); }
  function anima() {
    if (!inCorso) return;
    if (inciampa()) return;
    testa.bocca((+(inCorso.b || '').charAt(Math.floor(audio.currentTime * 25 + 1)) || 0) / 4);
    quadro = requestAnimationFrame(anima);
  }
  function zitto(subito) {
    cancelAnimationFrame(quadro); clearTimeout(tFumetto); clearTimeout(tInciampo);
    inCorso = null; if (testa) testa.parla(false);
    tutto.classList.remove('parla');
    if (subito) { coda = []; audio.pause(); tutto.classList.remove('detto'); }
    else { radioSu(); tFumetto = setTimeout(function () { tutto.classList.remove('detto'); }, 1800); }
  }
  audio.addEventListener('ended', function () { if (coda.length) dici(coda.shift()); else zitto(false); });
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
    cancelAnimationFrame(quadro); clearTimeout(tFumetto); clearTimeout(tInciampo);
    inCorso = b; ricorda('crivo', b.t);
    fumetto.textContent = b.t; tutto.classList.add('detto', 'parla');
    testa.smorfia(b.s || 'ghigno'); radioGiu();
    if (vecchioUrl) { URL.revokeObjectURL(vecchioUrl); vecchioUrl = null; }
    var muto = function () { if (inCorso === b) { if (coda.length) setTimeout(function () { if (inCorso === b) dici(coda.shift()); }, 900 + b.t.length * 45); else setTimeout(function () { if (inCorso === b) zitto(false); }, b.t.length * 45); } };   // senza audio resta il fumetto
    if (!b.f && !b.audio) return muto();
    if (b.audio && !b.b) (typeof b.audio === 'string' ? fetch(b.audio).then(function (r) { return r.blob(); }) : Promise.resolve(b.audio)).then(labiale).then(function (v) { b.b = v; }).catch(function () {});
    audio.src = b.f ? file('voci/' + b.f + '.mp3') : typeof b.audio === 'string' ? b.audio : (vecchioUrl = URL.createObjectURL(b.audio));
    audio.defaultPlaybackRate = audio.playbackRate = LENTO[fatto()]; preparaInciampi(b);
    audio.play().then(function () { if (inCorso === b) { testa.parla(true); anima(); } }).catch(muto);
  }
  function parla(b, inCoda) {
    if (!testa || !b || !b.t) return;
    if (crollato()) return testa.colpo();                  // dorme
    if (inCoda && inCorso) return void coda.push(b);
    turno++; zitto(true); dici(b);
  }
  function delCopione(id) {
    if (guida && regola(id) && Math.random() < (SBAGLIA[fatto()] || 0)) {   // risponde su un'altra cosa
      var altre = guida.regole.filter(function (r) { return r.id !== id && guida.battute[r.id] && guida.battute[r.id][0].f; });
      id = altre[Math.floor(Math.random() * altre.length)].id;
    }
    var lista = guida && guida.battute[id];
    if (!lista) return null;
    var scelte = lista.length > 1 ? lista.filter(function (b) { return b.f !== ultima[id]; }) : lista;
    var b = scelte[Math.floor(Math.random() * scelte.length)];
    ultima[id] = b.f;
    return { t: b.t, f: b.f, b: b.b, s: b.s || { esce: 'beato', niente: 'perplesso' }[id] };
  }
  // chiede al cervello, se c'è; se tace, sbaglia o ci mette troppo, va il copione
  function chiedi(r) {
    var io = ++turno, riserva = delCopione(r.id || r.tipo), pensa = window.GoGoCrivo && GoGoCrivo.cervello;
    if (r.testo) ricorda('visitatore', r.testo);
    if (typeof pensa !== 'function') { if (riserva) parla(riserva); return Promise.resolve(); }
    var n = r.el, scritta = n ? (n.getAttribute('aria-label') || n.textContent.trim() || (n.querySelector('[alt]') || n).alt || '').replace(/\s+/g, ' ').trim().slice(0, 200) : '';
    var richiesta = { tipo: r.tipo, testo: r.testo || '', pagina: pagina(), oggetto: r.id ? { id: r.id, scritta: scritta, copione: guida.battute[r.id].map(function (b) { return b.t; }) } : null, storia: storia.slice() };
    zitto(true); testa.smorfia('perplesso');
    return Promise.race([Promise.resolve().then(function () { return pensa(richiesta); }), new Promise(function (_, no) { setTimeout(function () { no(new Error('troppo lento')); }, 8000); })])
      .then(function (b) { if (io !== turno || !modo) return; b = [].concat(b || []).filter(function (x) { return x && x.t; }); if (!b.length) throw new Error('muto'); parla(b[0]); b.slice(1).forEach(function (x) { parla(x, true); }); })
      .catch(function (e) { if (io !== turno || !modo) return; console.warn('[crivo]', e.message); if (riserva) parla(riserva); });
  }

  // ── le canne ──
  var PREZZO = 420, PER = 10, MASSIMO = 5, SMALTISCE = 5 * 60000, CROLLO = 60000, MEMORIA = 'crivo.canne.v1';
  var LENTO = [1, .92, .88, .83, .78, .72], SBAGLIA = [0, 0, 0, 0, .4, .85];   // per canne in corpo: velocità della voce, quanto spesso sbaglia risposta
  var canna = $('.canna'), inciampi = [], tInciampo = 0, compra = false, tiro = 0, ultimoGiro = 0, colpi = new Audio(), ultimaTosse = 0, riserva = null;   // riserva: se il browser non lascia scrivere, vale finché resta la pagina
  function regola(id) { return guida.regole.some(function (r) { return r.id === id; }); }
  function mioId() { var a = window.GoGoAccount && GoGoAccount.stato().account; return a ? a.id : null; }
  function memoria() {
    var m = null; try { m = JSON.parse(localStorage.getItem(MEMORIA)); } catch (e) { m = riserva; }
    if (!m || !m.n || m.id !== mioId()) return { n: 0, t: 0, giu: 0 };
    var via = Math.max(0, Math.floor((Date.now() - m.t) / SMALTISCE));
    return { n: Math.max(0, Math.min(MASSIMO, m.n) - via), t: m.t + via * SMALTISCE, giu: m.giu || 0 };
  }
  var ora = { n: 0, t: 0, giu: 0 };                         // la memoria riletta ogni secondo: qui la guarda anche chi disegna
  function fatto() { return ora.n; }
  function crollato() { return !compra && ora.n > 0 && Date.now() < ora.giu; }
  function prezzo() { return PREZZO * Math.pow(PER, ora.n); }
  function aggiornaCanne() {
    ora = memoria(); if (!testa) return;
    testa.fumo(ora.n, crollato());
    canna.hidden = !window.GoGoldBar || compra || ora.n >= MASSIMO;
    if (!canna.hidden && canna.dataset.n !== String(ora.n)) { canna.dataset.n = ora.n; canna.querySelector('.prezzo').innerHTML = GoGoldBar.formatta(prezzo()) + GoGoldBar.icona; }
  }
  setInterval(aggiornaCanne, 1000);
  addEventListener('storage', function (e) { if (e.key === MEMORIA) aggiornaCanne(); });
  function nega(id) { canna.classList.remove('no'); void canna.offsetWidth; canna.classList.add('no'); parla(delCopione(id)); }
  canna.addEventListener('click', function () {
    aggiornaCanne(); if (compra || canna.hidden) return;
    if (!mioId()) return nega('account');
    var costo = prezzo(), saldo = GoGoldBar.saldo();
    if (saldo === null || saldo < costo) return nega('sblocchi');
    compra = true; aggiornaCanne();
    GoGoldBar.aggiungi(-costo).then(function () {
      var m = memoria(), n = Math.min(MASSIMO, m.n + 1);
      riserva = { id: mioId(), n: n, t: Date.now(), giu: n === MASSIMO ? Date.now() + 6500 + CROLLO : 0 };
      try { localStorage.setItem(MEMORIA, JSON.stringify(riserva)); } catch (e) {}
      fuma(n);
    }, function (e) { compra = false; aggiornaCanne(); if (e && e.insufficiente) nega('sblocchi'); else { canna.classList.remove('no'); void canna.offsetWidth; canna.classList.add('no'); } });
  });
  // un tiro lungo, la nuvola, la tosse; alla quinta va giù
  function fuma(n) {
    turno++; zitto(true); ora = memoria(); radioGiu();
    testa.fumo(n, false); testa.smorfia('beato'); tiro = performance.now();
    setTimeout(function () { 
      tossisci(n > 2, function () {
        var fine = function () { compra = false; if (n === MASSIMO) { zitto(true); GoGoldBar.trofeo('crivo_ko'); } if (!inCorso) radioSu(); aggiornaCanne(); };
        if (n < MASSIMO) fine(); else { testa.smorfia('sgranato'); setTimeout(fine, 1500); }
      });
    }, 1700);
  }
  function tossisci(forte, poi) {
    var n; do n = forte ? 4 + Math.floor(Math.random() * 2) : 1 + Math.floor(Math.random() * 3); while (n === ultimaTosse); ultimaTosse = n;
    var fine = false, finito = function () { if (fine) return; fine = true; clearInterval(scuoti); colpi.onended = null; testa.bocca(0); poi && poi(); };
    var scuoti = setInterval(function () { if (colpi.paused) return; testa.bocca(.4 + Math.random() * .6); testa.colpo(); nuvola(5); }, 260);
    colpi.src = file('voci/tosse-' + n + '.mp3'); colpi.volume = .8; colpi.onended = finito; nuvola(forte ? 26 : 14); testa.bocca(.9); testa.colpo();
    colpi.play().catch(function () {}); setTimeout(finito, forte ? 3400 : 1300);
  }
  // dove la battuta si ferma: tosse nei silenzi, e dalla terza canna si blocca a metà parola
  function preparaInciampi(b) {
    inciampi = []; var n = fatto(), v = b.b || '', re = /0{5,}/g, q;
    if (n < 2) return;
    while ((q = re.exec(v))) if (q.index > 8 && q.index + q[0].length < v.length - 8 && Math.random() < .55) inciampi.push({ i: q.index + 2, tosse: n < 3 || Math.random() < .5 });
    if (n > 2 && v.length > 40) inciampi.push({ i: Math.round(v.length * (.3 + Math.random() * .4)), tosse: false });
    inciampi.sort(function (a, b) { return a.i - b.i; });
  }
  function inciampa() {
    var n = fatto(), t = performance.now();
    if (n > 2 && t - ultimoGiro > 120) { ultimoGiro = t; audio.playbackRate = LENTO[n] * (1 + Math.sin(t / 420) * .02 * n); }   // la voce ondeggia
    if (!inciampi.length || audio.currentTime * 25 < inciampi[0].i) return false;
    var x = inciampi.shift(), b = inCorso, riprendi = function () { if (inCorso !== b) return; audio.play().then(function () { if (inCorso === b) anima(); }, function () { if (inCorso === b) zitto(false); }); };
    audio.pause(); testa.bocca(0);
    if (x.tosse) tossisci(n > 3, riprendi); else { testa.smorfia('perplesso'); testa.bocca(.25); tInciampo = setTimeout(riprendi, 900 + Math.random() * 350 * n); }
    return true;
  }

  // la canna in bocca e il fumo: stessi pixel grossi e stessi colori della testa
  var tela = $('.fumo'), penna = tela.getContext('2d', { willReadFrequently: true }), sbuffi = [], sporca = false, prima = 0;
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  var quieto = matchMedia('(prefers-reduced-motion: reduce)');
  function sbuffo(x, y, vx, vy, r, vita, forza) { if (sbuffi.length < 90) sbuffi.push({ x: x, y: y, vx: vx, vy: vy, r: r, eta: 0, vita: vita, forza: forza, f: Math.random() * 6 }); }
  function nuvola(quanti) {
    if (!testa || quieto.matches) return;
    var l = testa.labbro(), k = tela.clientWidth / 400;
    for (var i = 0; i < quanti; i++) sbuffo(l.x, l.y, (-30 - Math.random() * 80) * k, (-10 - Math.random() * 45) * k, (7 + Math.random() * 9) * k, 1.6 + Math.random() * 1.6, .55);
  }
  // la trifase raddrizzata: filtro a sinistra, brace a destra, col bordo avorio da adesivo. Una accesa e una spenta
  var spino = null, SL = 306, SA = 84, BRACE = 62, tavola = $('.bomba'), mano = tavola.getContext('2d');
  (function () {
    var im = new Image();
    im.onload = function () {
      var foglio = function () { var c = document.createElement('canvas'); c.width = SL; c.height = SA; return c; };
      spino = [0, 1].map(function (spenta) {
        var dritta = foglio(), g = dritta.getContext('2d'), bordo = foglio(), b = bordo.getContext('2d'), c = foglio(), f = c.getContext('2d');
        g.translate(12, SA / 2); g.rotate(Math.atan2(163, 226)); g.drawImage(im, -10, -181); g.setTransform(1, 0, 0, 1, 0, 0);
        if (spenta) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(40,36,32,.78)'; g.fillRect(SL - BRACE, 0, BRACE, SA); }
        for (var i = 0; i < 24; i++) b.drawImage(dritta, Math.cos(i * Math.PI / 12) * 5, Math.sin(i * Math.PI / 12) * 5);
        b.globalCompositeOperation = 'source-in'; b.fillStyle = '#f2ead6'; b.fillRect(0, 0, SL, SA);
        f.drawImage(bordo, 0, 0); f.drawImage(dritta, 0, 0); return c;
      });
    };
    im.src = TRIFASE;
  })();
  var gocce = [];                                         // trasuda
  function disegnaFumo() {
    var adesso = performance.now(), dt = Math.min(.12, (adesso - prima) / 1000); prima = adesso;
    if (!ora.n && !sbuffi.length) { if (sporca) { penna.clearRect(0, 0, tela.width, tela.height); mano.clearRect(0, 0, tavola.width, tavola.height); gocce = []; sporca = false; } return; }
    var L = tela.clientWidth, A = tela.clientHeight, w = Math.ceil(L / 2), h = Math.ceil(A / 2), k = L / 400; if (!w || !h) return;
    if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; }
    sporca = true; penna.clearRect(0, 0, w, h);
    var l = testa.labbro(), resto = ora.n ? 1 - Math.min(1, Math.max(0, (Date.now() - ora.t) / SMALTISCE)) : 0;   // si accorcia finché non la smaltisce
    var largoL = Math.hypot(l.dx, l.dy + 6 * k) || 1, giusta = 165 * k * (.7 + .3 * Math.min(1, largoL / (45 * k))) / largoL; l.dx *= giusta; l.dy = (l.dy + 6 * k) * giusta; var lunga = .45 + .55 * resto, bx = l.x + l.dx * lunga, by = l.y + l.dy * lunga, tira = adesso - tiro < 1500, spenta = crollato(), fondo = corpo.offsetTop + corpo.offsetHeight;
    if (ora.n && !quieto.matches && Math.random() < dt * (spenta ? 2 : 7 + ora.n * 2)) sbuffo(modo ? bx : l.x - (70 + Math.random() * 25) * k, Math.min(by, fondo), (modo ? -12 - Math.random() * 14 : -4) * k, (-34 - Math.random() * 16) * k, (4.5 + Math.random() * 3) * k, 2.4 + Math.random() * 1.8, .85);   // giù, esce da sotto il bordo
    sbuffi = sbuffi.filter(function (s) { s.eta += dt; return s.eta < s.vita; });
    sbuffi.forEach(function (s) {
      s.vx *= 1 - dt * 1.1; s.vy += (-38 * k - s.vy) * dt * .8; s.x += (s.vx + Math.sin(s.eta * 2.4 + s.f) * 9 * k) * dt; s.y += s.vy * dt;
      var q = s.eta / s.vita, r = Math.max(1, s.r * (1 + q * 2.6) / 2), a = s.forza * (1 - q) * Math.min(1, s.y / (40 * k)); if (a <= 0) return;
      var g = penna.createRadialGradient(s.x / 2, s.y / 2, 0, s.x / 2, s.y / 2, r); g.addColorStop(0, 'rgba(255,255,255,' + a + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
      penna.fillStyle = g; penna.fillRect(s.x / 2 - r, s.y / 2 - r, r * 2, r * 2);
    });
    var foto = penna.getImageData(0, 0, w, h), d = foto.data;
    for (var i = 3, n = 0; i < d.length; i += 4, n++) {
      if (!d[i]) continue;
      var v = d[i] / 255, s = (BAYER[(n % w & 3) + ((n / w & 3) << 2)] + .5) / 16;
      if (v * 1.25 < s) { d[i] = 0; continue; }
      var chiaro = v * 1.1 > s * .6 + .3; d[i - 3] = chiaro ? 242 : 168; d[i - 2] = chiaro ? 234 : 156; d[i - 1] = chiaro ? 214 : 130; d[i] = 255;
    }
    penna.putImageData(foto, 0, 0);
    // la bomba: a fuoco pieno, non a pixel
    var dpr = Math.min(devicePixelRatio || 1, 2); if (tavola.width !== Math.round(L * dpr) || tavola.height !== Math.round(A * dpr)) { tavola.width = Math.round(L * dpr); tavola.height = Math.round(A * dpr); }
    mano.setTransform(dpr, 0, 0, dpr, 0, 0); mano.clearRect(0, 0, L, A);
    if (!ora.n || !spino) return;
    var q = Math.hypot(l.dx, l.dy) / SL, taglio = Math.round(SL * lunga) - BRACE, grossa = 1.2, su = -SA / 2 * q * grossa, alta = SA * q * grossa, pezzo = spino[spenta ? 1 : 0];
    mano.save(); mano.translate(l.x, l.y); mano.rotate(Math.atan2(l.dy, l.dx)); mano.translate(-10 * k, 0);
    mano.drawImage(pezzo, 0, 0, taglio, SA, 0, su, taglio * q + .5, alta); mano.drawImage(pezzo, SL - BRACE, 0, BRACE, SA, taglio * q, su, BRACE * q, alta);
    if (!spenta) { var luce = tira ? .9 : .25 + .2 * Math.sin(adesso / 300), cx = (taglio + BRACE - 22) * q, gl = mano.createRadialGradient(cx, 0, 0, cx, 0, 26 * k); gl.addColorStop(0, 'rgba(255,150,40,' + luce + ')'); gl.addColorStop(1, 'rgba(255,90,20,0)'); mano.globalCompositeOperation = 'lighter'; mano.fillStyle = gl; mano.fillRect(cx - 26 * k, -26 * k, 52 * k, 52 * k); }
    mano.restore();
    // trasuda: la goccia si gonfia sotto la canna, poi cade
    if (!spenta && !quieto.matches && gocce.length < 5 && Math.random() < dt * 1.8) gocce.push({ u: .3 + Math.random() * .4, eta: 0, dura: .7 + Math.random() * .6, v: 0 });
    gocce = gocce.filter(function (o) { return !(o.y > A); });
    gocce.forEach(function (o) {
      var g = Math.min(1, (o.eta += dt) / o.dura), m = 4.2 * k * g;
      if (g < 1) { o.x = l.x + l.dx * lunga * o.u; o.y = l.y + l.dy * lunga * o.u + (13 + 5 * g) * k; } else { o.v += 420 * k * dt; o.y += o.v * dt; }
      var coda = m * (1.9 + Math.min(2, o.v / (120 * k)));
      mano.beginPath(); mano.moveTo(o.x, o.y - coda); mano.quadraticCurveTo(o.x + m, o.y - m * .6, o.x + m, o.y); mano.arc(o.x, o.y, m, 0, Math.PI); mano.quadraticCurveTo(o.x - m, o.y - m * .6, o.x, o.y - coda); mano.closePath();
      mano.fillStyle = '#a9c334'; mano.fill(); mano.lineWidth = 1.4 * k; mano.strokeStyle = '#1a1408'; mano.stroke();
      mano.fillStyle = '#f4f7c0'; mano.beginPath(); mano.arc(o.x - m * .3, o.y - m * .1, m * .3, 0, 7); mano.fill();
    });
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
    velo.classList.add('spiega'); s.buco.classList.add('on'); s.pezzo.classList.add('on');
    if (!inCorso && performance.now() - ghignato > 2500) { ghignato = performance.now(); testa.smorfia('ghigno'); }   // ha qualcosa da dire
  }
  function spiega(c) { scegli(c); testa.colpo(); chiedi({ tipo: 'tip', id: c.id, el: c.el }); }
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
      guida = x[0]; testa = x[1]; sistema(); testa.dopo = disegnaFumo; aggiornaCanne();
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
