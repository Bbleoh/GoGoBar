/*
 * ════════════════════════════════════════════════════════════════
 *  RADIO GOGOBAR · mini player per le pagine dei giochi
 * ════════════════════════════════════════════════════════════════
 *
 *  Suona i brani della sezione Musica (contenuti.js) dentro un gioco.
 *  Per aggiungerla a una pagina basta una riga prima di </body>:
 *
 *      <script src="../../risorse/js/radio.js?v=17"></script>
 *
 *  Il pulsante:
 *   - se nella pagina c'è un elemento con  data-gogobar-radio
 *     (es. <button class="top-btn" data-gogobar-radio>📻</button>),
 *     la radio usa quello, con lo stile della pagina;
 *   - altrimenti mette un pulsantino rotondo in basso a sinistra.
 *
 *  Mentre la radio suona, la musica del gioco (<audio id="musica">
 *  o con l'attributo data-musica) viene silenziata, e torna quando
 *  la radio si ferma. Il gioco non deve fare niente.
 */
(function () {
  if (window.GoGoBarRadio) return;
  const me = document.currentScript;
  const radice = new URL('../../', me.src);            // cartella principale del sito
  const versione = new URL(me.src).search || '';

  function avvia() {
    const TUTTI = (typeof TUTTI_I_BRANI !== 'undefined') ? TUTTI_I_BRANI
      : ((typeof CONTENUTI !== 'undefined' && CONTENUTI.musica) || []).flatMap(a =>
          a.brani ? a.brani.map(b => Object.assign({ album: a.album }, b)) : [a]);
    const brani = TUTTI.filter(b => b.file);
    if (!brani.length) return;
    costruisci(brani);
  }

  // contenuti.js serve per la lista dei brani: se la pagina non l'ha già, lo carico io
  if (typeof CONTENUTI !== 'undefined') avvia();
  else {
    const s = document.createElement('script');
    s.src = new URL('contenuti.js' + versione, radice).href;
    s.onload = avvia;
    document.head.appendChild(s);
  }

  function costruisci(brani) {
    const src = b => /^(https?:)?\/\//.test(b.file) ? b.file : new URL('musica/brani/' + b.file, radice).href;
    const mmss = s => isFinite(s) ? Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') : '0:00';
    const CHIAVE = 'gogobarRadio.v1';
    const leggi = () => { try { return JSON.parse(localStorage.getItem(CHIAVE)) || {}; } catch (e) { return {}; } };
    const scrivi = o => { try { localStorage.setItem(CHIAVE, JSON.stringify(o)); } catch (e) {} };

    const audio = new Audio();
    audio.preload = 'none';
    let corrente = Math.min(Math.max(leggi().i | 0, 0), brani.length - 1);
    let casuale = !!leggi().casuale;
    // album spenti: lo shuffle non li pesca e "avanti/indietro" li salta (un brano si può sempre toccare a mano)
    const spenti = new Set(Array.isArray(leggi().spenti) ? leggi().spenti : []);
    const salva = () => scrivi({ i: corrente, casuale, spenti: [...spenti] });
    // album a pagamento non ancora sbloccati (GoGoldBar): la radio li salta e non si possono accendere
    const G = () => window.GoGoldBar;
    // gogoldbar.js può arrivare dopo questo script: aspetto che la pagina abbia caricato gli script
    const conG = fn => { if (G()) fn(G()); else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { if (G()) fn(G()); }); };
    const chiuso = i => !!(G() && G().albumBloccato(brani[i].album));
    const acceso = i => !spenti.has(brani[i].album || '') && !chiuso(i);
    let mazzo = [];          // ordine casuale ancora da suonare
    const storico = [];      // brani già suonati, per tornare indietro in casuale
    // chi ascolta i cambi (es. il player della pagina Musica): fn(tipo) con tipo brano | stato | tempo | casuale | loop
    const ascoltatori = new Set();
    function emetti(tipo) { ascoltatori.forEach(fn => { try { fn(tipo); } catch (e) { console.error(e); } }); }
    function ascolta(fn) {
      ascoltatori.add(fn);
      const via = () => ascoltatori.delete(fn);
      if (window.GoGoFilo && GoGoFilo.diPagina()) GoGoFilo.alUscita(via);   // la pagina se ne va: smette di ascoltare
      return via;
    }

    // ── interfaccia (shadow DOM: gli stili del gioco non la toccano) ──
    const host = document.createElement('div');
    host.id = 'gogobar-radio-host';
    host.setAttribute('data-resta', '');               // filodiffusione: resta quando cambi pagina
    host.style.cssText = 'position:fixed;inset:auto;z-index:2147483000;';
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `
<style>
  :host { all: initial; font-synthesis: none; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  .fab {
    position: fixed; left: 14px; bottom: 14px; width: 46px; height: 46px; border-radius: 0;
    border: 0; background: #e4b33c; color: #1a1408; cursor: pointer;
    display: grid; place-items: center; box-shadow: 4px 4px 0 #d2452f;
    transition: transform .15s, box-shadow .15s, background .2s, color .2s;
  }
  .fab[hidden] { display: none; }
  .fab:hover { background: #f6d77a; transform: translate(-1px, -1px); box-shadow: 5px 5px 0 #d2452f; }
  /* come il tasto radio nelle pagine del sito: giallo da spenta, rossa (ON AIR) quando suona */
  .fab svg { width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: square; stroke-linejoin: miter; }
  .fab.on { background: #d2452f; color: #f2ead6; box-shadow: 4px 4px 0 #e4b33c; }
  .fab.on:hover { background: #e0553d; box-shadow: 5px 5px 0 #e4b33c; }
  .fab.riprendi { animation: pulsa 1.4s ease-in-out infinite; }
  @keyframes pulsa { 0%, 100% { box-shadow: 0 0 0 0 rgba(228,179,60,.7); } 50% { box-shadow: 0 0 0 10px rgba(228,179,60,0); } }
  .pannello {
    position: fixed; width: min(320px, calc(100vw - 24px)); max-height: min(70vh, 460px);
    display: none; flex-direction: column; gap: 12px; padding: 16px;
    background: #18150f; color: #f0ead6; border: 2px solid #e4b33c; border-radius: 0;
    box-shadow: 8px 8px 0 #000;
    font: 400 15px/1.35 'Archivo', 'DM Sans', system-ui, -apple-system, 'Segoe UI', sans-serif;
  }
  .pannello.aperto { display: flex; }
  .testa { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .kicker { font: 700 13px/1 'Courier Prime', 'DM Mono', ui-monospace, monospace; letter-spacing: .06em; text-transform: uppercase; color: #e4b33c; }
  .chiudi { background: none; border: 0; color: #77715f; font-size: 20px; line-height: 1; cursor: pointer; padding: 2px 4px; }
  .chiudi:hover { color: #f0ead6; }
  .titolo { font: 700 24px/1.1 'Anton', 'Fredoka', system-ui, sans-serif; font-synthesis: none; letter-spacing: .01em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .artisti { color: #c8bfa8; font-size: 13.5px; margin-top: 3px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .barra { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 8px; font: 13px 'Courier Prime', 'DM Mono', ui-monospace, monospace; color: #c8bfa8; }
  input[type=range] { -webkit-appearance: none; appearance: none; width: 100%; height: 5px; border-radius: 0; background: #3a3226; cursor: pointer;
    background-image: linear-gradient(#e4b33c, #e4b33c); background-size: var(--p, 0%) 100%; background-repeat: no-repeat; }
  input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 8px; height: 16px; border-radius: 0; background: #f6d77a; border: 0; }
  input[type=range]::-moz-range-thumb { width: 8px; height: 16px; border-radius: 0; background: #f6d77a; border: 0; }
  .tasti { display: flex; justify-content: center; align-items: center; gap: 10px; }
  .tasti button { width: 40px; height: 40px; border-radius: 0; border: 1px solid #4a4031; background: none; color: #f0ead6; cursor: pointer; display: grid; place-items: center; }
  .tasti button:hover { border-color: #e4b33c; color: #f6d77a; }
  .tasti button.play { width: 52px; height: 52px; border-radius: 50%; background: #e4b33c; border-color: #e4b33c; color: #1a1408; }
  .tasti svg { width: 16px; height: 16px; fill: currentColor; }
  .tasti .play svg { width: 20px; height: 20px; }
  .tasti .spazio { width: 40px; }
  .tasti button.shuffle { border-color: transparent; color: #77715f; }
  .tasti button.shuffle:hover { color: #f0ead6; }
  .tasti button.shuffle[aria-pressed="true"] { color: #e4b33c; border-color: #e4b33c; }
  .tasti button.loop { border-color: transparent; color: #77715f; }
  .tasti button.loop:hover { color: #f0ead6; }
  .tasti button.loop[aria-pressed="true"] { color: #e4b33c; border-color: #e4b33c; }
  ol { list-style: none; overflow-y: auto; margin: 0 -6px; scrollbar-width: thin; scrollbar-color: #3a3a33 transparent; }
  li button { width: 100%; display: grid; grid-template-columns: 1.6rem minmax(0,1fr) auto; gap: 8px; align-items: center; text-align: left;
    background: none; border: 0; color: inherit; font: inherit; padding: 7px 6px; border-radius: 0; cursor: pointer; }
  li button:hover { background: #221d15; }
  li .n { font: 13px 'Courier Prime', 'DM Mono', ui-monospace, monospace; color: #77715f; text-align: center; }
  li .t { font: 700 16px 'Anton', 'Fredoka', system-ui, sans-serif; font-synthesis: none; letter-spacing: .02em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  li .d { font: 13px 'Courier Prime', 'DM Mono', ui-monospace, monospace; color: #77715f; }
  li.attivo button { background: #2a241a; box-shadow: inset 3px 0 0 #e4b33c; }
  li.attivo .t, li.attivo .n { color: #f6d77a; }
  .album { font: 700 13px 'Courier Prime', 'DM Mono', ui-monospace, monospace; letter-spacing: .06em; text-transform: uppercase; color: #77715f; padding: 8px 6px 4px; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .album .tog { flex: none; width: 30px; height: 17px; border-radius: 0; border: 1px solid #4a4031; background: #e4b33c; position: relative; cursor: pointer; padding: 0; transition: background .2s; }
  .album .tog::after { content: ''; position: absolute; top: 2px; left: 15px; width: 11px; height: 11px; border-radius: 0; background: #1a1408; transition: left .2s, background .2s; }
  .album .tog[aria-checked="false"] { background: #221d15; }
  .album .tog[aria-checked="false"]::after { left: 2px; background: #77715f; }
  .album .lucc { flex: none; background: none; border: 0; padding: 0 .1rem; font-size: 14px; cursor: pointer; }
  li.spento { opacity: .38; }
  a.tutto { color: #c8bfa8; font: 700 13px 'Courier Prime', 'DM Mono', ui-monospace, monospace; letter-spacing: .06em; text-transform: uppercase; text-decoration: none; text-align: center; }
  a.tutto:hover { color: #e4b33c; }
</style>
<button class="fab" part="fab" aria-label="Radio GoGoBar" hidden>
  <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="8" width="18" height="12" rx="2.5"/><path d="M7 8l10-4"/><circle cx="15.5" cy="14" r="2.6"/><path d="M6.5 12.5h4M6.5 15.5h4"/></svg>
</button>
<div class="pannello" role="dialog" aria-label="Radio GoGoBar">
  <div class="testa"><span class="kicker">📻 Radio GoGoBar</span><button class="chiudi" aria-label="Chiudi">×</button></div>
  <div><p class="titolo"></p><p class="artisti"></p></div>
  <div class="barra"><span class="ora">0:00</span><input type="range" min="0" max="1000" value="0" aria-label="Posizione"><span class="tot">0:00</span></div>
  <div class="tasti">
    <button class="shuffle" aria-label="Ordine casuale" aria-pressed="false" title="Ordine casuale"><svg viewBox="0 0 24 24"><path d="M17 4l4 4-4 4V9h-2.6l-2.5 3 2.5 3H17v-3l4 4-4 4v-3h-3.4L10 14.6 6.4 19H3v-2h2.4l3.3-4L5.4 9H3V7h3.4L10 11.4 13.6 7H17z"/></svg></button>
    <button class="prev" aria-label="Precedente"><svg viewBox="0 0 24 24"><path d="M6 5h2v14H6zM20 5v14L9 12z"/></svg></button>
    <button class="play" aria-label="Play"><svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg></button>
    <button class="next" aria-label="Successivo"><svg viewBox="0 0 24 24"><path d="M16 5h2v14h-2zM4 5l11 7-11 7z"/></svg></button>
    <button class="loop" aria-label="Ripeti il brano" aria-pressed="false" title="Ripeti il brano"><svg viewBox="0 0 24 24"><path d="M7 7h10v3l4-4-4-4v3H5v6h2zM17 17H7v-3l-4 4 4 4v-3h12v-6h-2z"/></svg></button>
  </div>
  <ol></ol>
  <a class="tutto">Apri la pagina Musica →</a>
</div>`;
    const $ = s => root.querySelector(s);
    const pannello = $('.pannello'), fab = $('.fab'), barra = $('input'), lista = $('ol');
    const tutto = $('.tutto');
    tutto.href = new URL('musica/', radice).href;
    // con la filodiffusione la pagina Musica si apre senza fermare la musica; altrimenti in una scheda nuova
    if (!(window.GoGoFilo && GoGoFilo.attiva)) { tutto.target = '_blank'; tutto.rel = 'noopener'; tutto.textContent = 'Apri la pagina Musica ↗'; }
    tutto.addEventListener('click', e => {
      if (window.GoGoFilo && GoGoFilo.attiva) { e.preventDefault(); apri(false); GoGoFilo.vai(tutto.href); }
    });
    document.body.appendChild(host);

    // il pulsante: quello della pagina (data-gogobar-radio) o quello rotondo.
    // Con la filodiffusione la pagina cambia sotto la radio: a ogni pagina nuova si riaggancia.
    // <body data-radio="nascosta"> = niente pulsante (la pagina Musica fa già da player).
    let pagina = null, pulsante = fab;
    function aggancia() {
      pagina = document.querySelector('[data-gogobar-radio]');
      pulsante = pagina || fab;
      fab.hidden = !!pagina || document.body.dataset.radio === 'nascosta';
      pulsante.setAttribute('aria-expanded', 'false');
      if (pagina && !pagina.dataset.radioLegata) { pagina.dataset.radioLegata = '1'; pagina.addEventListener('click', clicPulsante); }
      if (typeof aggiornaStato === 'function' && audio.src) aggiornaStato();
      if (inAttesa) pulsante.classList.add('radio-riprendi');
    }

    // scaletta, divisa per album
    let album;
    brani.forEach(function (b, i) {
      if (b.album !== album) {
        album = b.album;
        const l = document.createElement('li'); l.className = 'album';
        const nome = document.createElement('span'); nome.textContent = album || 'Brani';
        const tog = document.createElement('button'); tog.className = 'tog'; tog.setAttribute('role', 'switch');
        tog.dataset.album = album || '';
        tog.setAttribute('aria-label', 'Riproduci ' + (album || 'Brani') + ' nella radio');
        tog.onclick = () => cambiaAlbum(tog.dataset.album);
        const lucc = document.createElement('button'); lucc.className = 'lucc'; lucc.textContent = '🔒'; lucc.hidden = true;
        lucc.dataset.album = album || '';
        lucc.title = 'Album bloccato: sbloccalo con le GoGoldBar';
        lucc.onclick = () => { const g = G(); if (g) { apri(false); g.chiediSblocco(g.sbloccoDi(lucc.dataset.album)); } };
        l.append(nome, tog, lucc); lista.append(l);
      }
      const li = document.createElement('li'); li.dataset.i = i; li.dataset.album = b.album || '';
      const bt = document.createElement('button');
      const n = document.createElement('span'); n.className = 'n'; n.textContent = brani.slice(0, i + 1).filter(x => x.album === b.album).length;
      const t = document.createElement('span'); t.className = 't'; t.textContent = b.titolo;
      const d = document.createElement('span'); d.className = 'd'; d.textContent = b.durata || '';
      bt.append(n, t, d); li.append(bt); lista.append(li);
      bt.onclick = () => carica(i, true);
    });

    // ── apri / chiudi ──
    function posiziona() {
      const r = pulsante.getBoundingClientRect(), w = pannello.offsetWidth, h = pannello.offsetHeight;
      let x = Math.min(Math.max(12, r.left), innerWidth - w - 12);
      let y = r.bottom + 10;
      if (y + h > innerHeight - 12) y = Math.max(12, r.top - h - 10);
      pannello.style.left = x + 'px'; pannello.style.top = y + 'px';
    }
    function apri(si) {
      pannello.classList.toggle('aperto', si);
      pulsante.setAttribute('aria-expanded', String(si));
      if (si) { posiziona(); const a = lista.querySelector('li.attivo'); if (a) a.scrollIntoView({ block: 'nearest' }); }
    }
    function clicPulsante(e) {
      e.preventDefault(); e.stopPropagation();
      if (inAttesa) riprendi();            // musica rimasta in sospeso dalla pagina prima: un tocco e riparte
      apri(!pannello.classList.contains('aperto'));
    }
    fab.addEventListener('click', clicPulsante);
    document.addEventListener('gogofilo:uscita', () => apri(false));
    document.addEventListener('gogofilo:pagina', aggancia);
    $('.chiudi').onclick = () => apri(false);
    addEventListener('resize', () => { if (pannello.classList.contains('aperto')) posiziona(); });
    document.addEventListener('pointerdown', e => {
      if (pannello.classList.contains('aperto') && !e.composedPath().includes(host) && !e.composedPath().includes(pulsante)) apri(false);
    });
    // i click e i tasti dentro la radio non arrivano al gioco
    ['pointerdown', 'mousedown', 'touchstart', 'keydown', 'keyup', 'click'].forEach(ev =>
      host.addEventListener(ev, e => e.stopPropagation()));

    // ── riproduzione ──
    function carica(i, suona) {
      i = (i + brani.length) % brani.length;
      if (chiuso(i)) {                       // brano di un album ancora da sbloccare
        if (suona && i !== corrente) { const g = G(); apri(false); g.chiediSblocco(g.sbloccoDi(brani[i].album)); return; }
        if (!brani.every((_, k) => chiuso(k))) i = passo(i, 1);
      }
      corrente = i;
      mazzo = mazzo.filter(x => x !== corrente);
      const b = brani[corrente];
      if (audio.dataset.i !== String(corrente)) {
        audio.src = src(b); audio.dataset.i = corrente;
        $('.titolo').textContent = b.titolo;
        $('.artisti').textContent = b.artisti || '';
        $('.tot').textContent = b.durata || '0:00';
        $('.ora').textContent = '0:00';
        barra.value = 0; barra.style.setProperty('--p', '0%');
        lista.querySelectorAll('li[data-i]').forEach(li => li.classList.toggle('attivo', +li.dataset.i === corrente));
        salva();
        if ('mediaSession' in navigator) {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: b.titolo, artist: 'Collettivo M.I.A.O.', album: b.album || 'GoGoBar',
            artwork: b.copertina
              ? [{ src: new URL(b.copertina, radice).href }]
              : [{ src: new URL('risorse/img/maneki-neko.webp', radice).href, sizes: '689x900', type: 'image/webp' }]
          });
        }
        emetti('brano');
      }
      if (suona) audio.play().catch(() => {});
    }
    const ICONA_PLAY = '<path d="M7 4v16l13-8z"/>', ICONA_PAUSA = '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>';
    function aggiornaStato() {
      const on = !audio.paused;
      $('.play svg').innerHTML = on ? ICONA_PAUSA : ICONA_PLAY;
      $('.play').setAttribute('aria-label', on ? 'Pausa' : 'Play');
      fab.classList.toggle('on', on);
      pulsante.classList.toggle('radio-on', on);
      silenziaGioco(on);
      emetti('stato');
    }
    function playPausa() {
      if (inAttesa) return riprendi();
      if (audio.paused) carica(corrente, true); else audio.pause();
    }
    $('.play').onclick = playPausa;
    // ripeti il brano (audio.loop): resta attivo anche se cambi brano
    function segnaLoop() { $('.loop').setAttribute('aria-pressed', String(audio.loop)); emetti('loop'); }
    $('.loop').onclick = () => { audio.loop = !audio.loop; segnaLoop(); };
    // ── ordine casuale: pesca da un mazzo mescolato, così non ripete finché non li ha suonati tutti ──
    function segnaAlbum() {
      const g = G(), bloc = a => !!(g && g.albumBloccato(a));
      lista.querySelectorAll('.tog').forEach(t => { t.setAttribute('aria-checked', String(!spenti.has(t.dataset.album))); t.hidden = bloc(t.dataset.album); });
      lista.querySelectorAll('.lucc').forEach(t => { t.hidden = !bloc(t.dataset.album); });
      lista.querySelectorAll('li[data-i]').forEach(li => li.classList.toggle('spento', spenti.has(li.dataset.album) || bloc(li.dataset.album)));
    }
    conG(g => g.suCambio(() => { segnaAlbum(); mazzo = mazzo.filter(acceso); }));
    function cambiaAlbum(a) {
      if (spenti.has(a)) spenti.delete(a);
      else {
        spenti.add(a);
        if (!brani.some((_, i) => acceso(i))) spenti.delete(a);   // almeno un album deve restare acceso
      }
      mazzo = mazzo.filter(acceso);
      segnaAlbum(); salva();
    }
    // prossimo brano acceso nella direzione dir (se sono tutti spenti, quello subito dopo)
    function passo(da, dir) {
      for (let k = 1; k <= brani.length; k++) {
        const j = ((da + dir * k) % brani.length + brani.length) % brani.length;
        if (acceso(j)) return j;
      }
      return (da + dir + brani.length) % brani.length;
    }
    function mescola() {
      mazzo = brani.map((_, i) => i).filter(i => i !== corrente && acceso(i));
      for (let k = mazzo.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [mazzo[k], mazzo[j]] = [mazzo[j], mazzo[k]]; }
    }
    function avanti() {
      if (!casuale || brani.length < 2) return carica(passo(corrente, 1), true);
      if (!mazzo.length) mescola();
      if (!mazzo.length) return carica(passo(corrente, 1), true);
      storico.push(corrente);
      carica(mazzo.shift(), true);
    }
    function indietro() {
      if (audio.currentTime > 3) { audio.currentTime = 0; return; }
      if (casuale && storico.length) return carica(storico.pop(), true);
      carica(passo(corrente, -1), true);
    }
    function segnaCasuale() {
      $('.shuffle').setAttribute('aria-pressed', String(casuale));
      salva();
      emetti('casuale');
    }
    $('.shuffle').onclick = () => { casuale = !casuale; mazzo = []; storico.length = 0; segnaCasuale(); };
    segnaCasuale();
    segnaAlbum();
    $('.next').onclick = avanti;
    $('.prev').onclick = indietro;
    audio.addEventListener('play', aggiornaStato);
    audio.addEventListener('pause', aggiornaStato);
    audio.addEventListener('ended', avanti);
    conG(g => g.segui(audio, () => brani[corrente] && brani[corrente].file));   // trofei GoGoldBar degli album
    audio.addEventListener('loadedmetadata', () => { $('.tot').textContent = mmss(audio.duration); emetti('tempo'); });
    let trascino = false;
    audio.addEventListener('timeupdate', () => {
      if (trascino || !audio.duration) return;
      const p = audio.currentTime / audio.duration;
      barra.value = Math.round(p * 1000); barra.style.setProperty('--p', (p * 100) + '%');
      $('.ora').textContent = mmss(audio.currentTime);
      emetti('tempo');
    });
    barra.addEventListener('input', () => {
      trascino = true; barra.style.setProperty('--p', (barra.value / 10) + '%');
      if (audio.duration) $('.ora').textContent = mmss(barra.value / 1000 * audio.duration);
    });
    barra.addEventListener('change', () => {
      if (audio.duration) audio.currentTime = barra.value / 1000 * audio.duration;
      trascino = false;
    });
    if ('mediaSession' in navigator) {
      navigator.mediaSession.setActionHandler('play', () => carica(corrente, true));
      navigator.mediaSession.setActionHandler('pause', () => audio.pause());
      navigator.mediaSession.setActionHandler('previoustrack', () => $('.prev').click());
      navigator.mediaSession.setActionHandler('nexttrack', avanti);
    }

    // ── la musica del gioco tace mentre suona la radio ──
    const silenziati = new Set();
    const musicheGioco = () => [...document.querySelectorAll('audio#musica, audio[data-musica]')];
    function silenziaGioco(si) {
      if (si) musicheGioco().forEach(el => { if (!el.muted) { el.muted = true; silenziati.add(el); } });
      else { silenziati.forEach(el => { el.muted = false; }); silenziati.clear(); }
    }
    // se il gioco fa ripartire la sua musica mentre la radio suona, resta muta
    document.addEventListener('play', e => { if (!audio.paused && e.target !== audio) silenziaGioco(true); }, true);

    carica(corrente, false);
    // ── staffetta: la musica continua quando cambi pagina (musica ⇄ home ⇄ giochi) ──
    // Prima di lasciare la pagina si salva brano, secondo e se stava suonando; la pagina dopo riparte da lì.
    // Se il browser blocca l'autoplay, il pulsante radio pulsa e basta un tocco.
    const STAFFETTA = 'gogobarSuona.v1';
    const stile = document.createElement('style');
    stile.textContent = '[data-gogobar-radio].radio-riprendi{animation:gogobarPulsa 1.4s ease-in-out infinite}' +
      '@keyframes gogobarPulsa{0%,100%{box-shadow:0 0 0 0 rgba(228,179,60,.7)}50%{box-shadow:0 0 0 9px rgba(228,179,60,0)}}';
    stile.setAttribute('data-resta', '');
    document.head.appendChild(stile);
    let inAttesa = false;
    let riprendendo = false;             // sta ripartendo dalla pagina prima (staffetta)
    function riprendi() {
      inAttesa = false;
      pulsante.classList.remove('radio-riprendi'); fab.classList.remove('riprendi');
      audio.play().catch(() => {});
      emetti('stato');
    }
    addEventListener('pagehide', function () {
      if (!audio.src) return;
      try {
        localStorage.setItem(STAFFETTA, JSON.stringify({
          file: brani[corrente].file, t: audio.currentTime || 0, suona: inAttesa || !audio.paused, ts: Date.now()
        }));
      } catch (e) {}
    });
    (function () {
      let s; try { s = JSON.parse(localStorage.getItem(STAFFETTA)); } catch (e) {}
      if (!s || !s.suona || Date.now() - s.ts > 120000) return;
      const k = brani.findIndex(b => b.file === s.file);
      if (k < 0) return;
      carica(k, false);
      audio.preload = 'auto';
      riprendendo = true;
      audio.addEventListener('loadedmetadata', function () {
        riprendendo = false;
        audio.currentTime = Math.min(s.t || 0, Math.max(0, audio.duration - 1));
        audio.play().catch(function () {
          inAttesa = true;
          pulsante.classList.add('radio-riprendi'); fab.classList.add('riprendi');
          if (!pagina) fab.hidden = false;
          emetti('stato');
        });
      }, { once: true });
      audio.load();
    })();
    audio.addEventListener('play', () => { if (inAttesa) { inAttesa = false; pulsante.classList.remove('radio-riprendi'); fab.classList.remove('riprendi'); } });

    aggancia();
    window.GoGoBarRadio = {
      play: () => carica(corrente, true), pausa: () => audio.pause(), apri: () => apri(true), audio,
      // per i player delle pagine (Musica): stesso audio, stessa coda
      brani, ascolta, carica, avanti, indietro, playPausa, riprendi,
      corrente: () => corrente,
      inAttesa: () => inAttesa,
      // sta suonando o sta per farlo (ripresa dalla pagina prima): una pagina non deve cambiare brano da sola
      occupata: () => !audio.paused || inAttesa || riprendendo,
      chiuso,
      casuale: v => { if (v !== undefined && !!v !== casuale) { casuale = !!v; mazzo = []; storico.length = 0; segnaCasuale(); } return casuale; },
      loop: v => { if (v !== undefined) { audio.loop = !!v; segnaLoop(); } return audio.loop; }
    };
  }
})();
