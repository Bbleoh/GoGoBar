/* ════════════════════════════════════════════════════════════════
   ATTRAVERSA LA COLOMBO — il gatto del GoGoBar attraversa una strada
   di 24 corsie, una alla volta. Ogni corsia passata alza il
   moltiplicatore; incassi quando vuoi, ma se ti mette sotto una
   macchina perdi la puntata. Si può finire sotto anche alla prima.
   Meccanica e numeri come il gioco "attraversa la strada" dei casinò
   online (24 corsie, 4 livelli, RTP 96,5%, da ×1,10 a ×12.000):
     Facile 1,10 → 30 · Medio 1,20 → 3.000 · Difficile 1,40 → 6.000
     Hardcore 1,70 → 12.000.
   La tabella corsia per corsia non è pubblicata. Facile segue la demo
   (corsia 5 = 1,80, corsia 6 = 2,05). Medio, Difficile e Hardcore hanno
   la forma dei valori di Hardcore citati nelle recensioni (corsia 5 = 10×,
   10 = 120×, 15 = 950×, 20 = 4.500×): le prime corsie sono le più dure
   (Hardcore: 57% di passare la prima, poi 61-64% fino alla decima).
   La probabilità di passare la corsia k è molt(k−1)/molt(k) (la prima
   0,965/molt(1)), così a qualunque corsia ti fermi l'RTP è 96,5%.
   Niente auto, come l'originale: ogni corsia è un clic.
   Una mano lasciata a metà viene incassata al ricaricamento (runOrig).
════════════════════════════════════════════════════════════════ */
const CC_RTP = 0.965, CC_CORSIE = 24;
const CC_LIV = {
  facile:    { nome: 'Facile',    sott: 'domenica mattina', m: [1.1, 1.24, 1.4, 1.59, 1.8, 2.05, 2.33, 2.66, 3.05, 3.5, 4.02, 4.63, 5.35, 6.19, 7.17, 8.34, 9.71, 11.3, 13.3, 15.5, 18.3, 21.5, 25.4, 30],
    ogni: 620, vel: [1700, 2500] },
  medio:     { nome: 'Medio',     sott: 'ora di punta', m: [1.2, 1.77, 2.62, 3.88, 5.74, 8.9, 13.8, 21.4, 33.2, 51.4, 74.1, 107, 154, 222, 320, 421, 554, 729, 959, 1260, 1570, 1950, 2420, 3000],
    ogni: 470, vel: [1300, 2000] },
  difficile: { nome: 'Difficile', sott: 'sabato sera', m: [1.4, 2.13, 3.23, 4.91, 7.45, 11.9, 19, 30.4, 48.6, 77.8, 115, 170, 251, 371, 548, 735, 986, 1320, 1770, 2380, 3000, 3780, 4760, 6000],
    ogni: 360, vel: [1000, 1600] },
  hardcore:  { nome: 'Hardcore',  sott: 'Raccordo all\'alba', m: [1.7, 2.65, 4.12, 6.42, 10, 16.4, 27, 44.4, 73, 120, 182, 275, 415, 628, 950, 1300, 1770, 2420, 3300, 4500, 5750, 7350, 9390, 12000],
    ogni: 270, vel: [750, 1200] },
};
const CC_TETTO = 12000;
function ccMolt(l, k) { return k <= 0 ? 1 : CC_LIV[l].m[Math.min(k, CC_CORSIE) - 1]; }
// probabilità di passare la corsia k (1..24)
function ccPassa(l, k) { return k === 1 ? CC_RTP / ccMolt(l, 1) : ccMolt(l, k - 1) / ccMolt(l, k); }
function ccCaso() { return ogCaso(1000000) / 1000000; }

/* ── i mezzi, visti dall'alto e diretti in giù (il muso è in basso) ── */
const CC_COLORI = ['#d9dde2', '#b3202a', '#2f5d8a', '#f2c230', '#232323', '#3e7d4b', '#7a4fa0', '#e86f2c'];
const CC_MEZZI = {
  utilitaria: { w: .58, h: 1.0, svg: c => `<svg viewBox="0 0 40 70" preserveAspectRatio="none"><rect x="3" y="2" width="34" height="66" rx="8" fill="${c}"/><rect x="3" y="2" width="34" height="66" rx="8" fill="url(#ccLuce)"/><rect x="8" y="10" width="24" height="8" rx="3" fill="#25323d"/><rect x="7" y="20" width="26" height="25" rx="4" fill="rgba(0,0,0,.18)"/><rect x="7" y="46" width="26" height="11" rx="3" fill="#8fc6ee"/><rect x="5" y="62" width="8" height="4" rx="2" fill="#fff6c2"/><rect x="27" y="62" width="8" height="4" rx="2" fill="#fff6c2"/><rect x="6" y="3" width="7" height="3" rx="1.5" fill="#e0281e"/><rect x="27" y="3" width="7" height="3" rx="1.5" fill="#e0281e"/><rect x="0" y="44" width="4" height="5" rx="1" fill="${c}"/><rect x="36" y="44" width="4" height="5" rx="1" fill="${c}"/></svg>` },
  taxi: { w: .6, h: 1.1, svg: () => `<svg viewBox="0 0 40 76" preserveAspectRatio="none"><rect x="3" y="2" width="34" height="72" rx="9" fill="#f4f4ef"/><rect x="3" y="2" width="34" height="72" rx="9" fill="url(#ccLuce)"/><rect x="8" y="10" width="24" height="9" rx="3" fill="#25323d"/><rect x="7" y="21" width="26" height="28" rx="4" fill="rgba(0,0,0,.08)"/><rect x="14" y="30" width="12" height="7" rx="1.5" fill="#f2c230" stroke="#333" stroke-width="1"/><rect x="7" y="50" width="26" height="12" rx="3" fill="#8fc6ee"/><rect x="5" y="67" width="8" height="4" rx="2" fill="#fff6c2"/><rect x="27" y="67" width="8" height="4" rx="2" fill="#fff6c2"/><rect x="6" y="3" width="7" height="3" rx="1.5" fill="#e0281e"/><rect x="27" y="3" width="7" height="3" rx="1.5" fill="#e0281e"/></svg>` },
  bus: { w: .74, h: 2.5, svg: () => `<svg viewBox="0 0 44 170" preserveAspectRatio="none"><rect x="2" y="2" width="40" height="166" rx="6" fill="#e5761c"/><rect x="2" y="2" width="40" height="166" rx="6" fill="url(#ccLuce)"/><rect x="7" y="8" width="30" height="148" rx="3" fill="#f1efe7"/><rect x="11" y="20" width="22" height="16" rx="2" fill="#c7c2b5"/><rect x="11" y="70" width="22" height="16" rx="2" fill="#c7c2b5"/><rect x="11" y="118" width="22" height="16" rx="2" fill="#c7c2b5"/><rect x="5" y="155" width="34" height="9" rx="3" fill="#8fc6ee"/><rect x="4" y="164" width="8" height="3" rx="1.5" fill="#fff6c2"/><rect x="32" y="164" width="8" height="3" rx="1.5" fill="#fff6c2"/></svg>` },
  ape: { w: .46, h: .9, svg: c => `<svg viewBox="0 0 34 60" preserveAspectRatio="none"><rect x="2" y="2" width="30" height="34" rx="2" fill="#9a6a3c"/><path d="M4 6h26M4 14h26M4 22h26M4 30h26" stroke="#7a5230" stroke-width="2"/><rect x="5" y="36" width="24" height="22" rx="7" fill="${c}"/><rect x="5" y="36" width="24" height="22" rx="7" fill="url(#ccLuce)"/><rect x="9" y="46" width="16" height="7" rx="2" fill="#8fc6ee"/><circle cx="17" cy="57" r="2" fill="#fff6c2"/></svg>` },
  motorino: { w: .26, h: .78, svg: c => `<svg viewBox="0 0 20 52" preserveAspectRatio="none"><rect x="7" y="1" width="6" height="9" rx="3" fill="#111"/><rect x="5" y="9" width="10" height="30" rx="5" fill="${c}"/><circle cx="10" cy="24" r="6" fill="#1b1b1b"/><circle cx="10" cy="23" r="4.5" fill="#e9e3d0"/><rect x="1" y="38" width="18" height="3" rx="1.5" fill="#444"/><rect x="7" y="41" width="6" height="10" rx="3" fill="#111"/><circle cx="10" cy="44" r="2" fill="#fff6c2"/></svg>` },
};
// il cinghiale de Roma: solo quando ti viene addosso (game over), non nel traffico normale
CC_MEZZI.cinghiale = { w: .54, h: 1.05, svg: () => `<svg viewBox="0 0 44 80" preserveAspectRatio="none"><path d="M8 8c0-6 28-6 28 0l3 36c1 14-6 22-17 22S4 58 5 44z" fill="#5a3e27"/><path d="M22 2v44" stroke="#2e1f12" stroke-width="5" stroke-linecap="round" stroke-dasharray="3 3"/><path d="M8 8c0-6 28-6 28 0l3 36c1 14-6 22-17 22S4 58 5 44z" fill="url(#ccLuce)"/><path d="M9 52l-6 6 9-2zM35 52l6 6-9-2z" fill="#3b2817"/><ellipse cx="22" cy="68" rx="10" ry="9" fill="#4a321f"/><ellipse cx="22" cy="75" rx="6" ry="4.5" fill="#b08a76"/><circle cx="20" cy="75" r="1.2" fill="#3a2418"/><circle cx="24" cy="75" r="1.2" fill="#3a2418"/><path d="M15 72q-3 4 0 7M29 72q3 4 0 7" stroke="#f3ede0" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="17" cy="64" r="1.6" fill="#111"/><circle cx="27" cy="64" r="1.6" fill="#111"/><path d="M21 6q1 -5 2 0" stroke="#2e1f12" stroke-width="2" fill="none"/></svg>` };
const CC_GABBIANO = `<svg viewBox="0 0 140 80"><g class="cc-ala sx"><path d="M64 34C46 18 22 12 2 20c16 2 30 10 40 22 8 2 16 0 22-8z" fill="#d9dde1"/><path d="M2 20c8 0 14 2 20 5-6 2-12 1-20-5z" fill="#1d1d1d"/></g><g class="cc-ala dx"><path d="M76 34c18-16 42-22 62-14-16 2-30 10-40 22-8 2-16 0-22-8z" fill="#d9dde1"/><path d="M138 20c-8 0-14 2-20 5 6 2 12 1 20-5z" fill="#1d1d1d"/></g><ellipse cx="70" cy="42" rx="11" ry="24" fill="#fbfbf8"/><path d="M63 62l7 14 7-14z" fill="#9aa1a8"/><circle cx="70" cy="20" r="9" fill="#fff"/><path d="M66 13l4-9 4 9z" fill="#f2b51d"/><circle cx="73" cy="8" r="1.4" fill="#d8231c"/><circle cx="66" cy="18" r="1.5" fill="#222"/><circle cx="74" cy="18" r="1.5" fill="#222"/></svg>`;
const CC_PESI = [['utilitaria', 5], ['taxi', 2], ['bus', 1], ['ape', 2], ['motorino', 2]];
function ccMezzoCaso() { let r = Math.random() * 12; for (const [n, p] of CC_PESI) { if ((r -= p) < 0) return n; } return 'utilitaria'; }

/* ── suoni veri (CC0, presi dagli effetti di Corri Marf: vedi assets/colombo/LICENZA.txt) ── */
const CC_SFX = { frenata: 'frenata', tonfo: 'tonfo', salto: 'salto-1', salto2: 'salto-2', monete: 'monete', vrum: 'whoosh-1', vrum2: 'whoosh-2', vetro: 'vetro' };
const _ccBuf = {};
function ccCarica() {
  if (typeof getAC !== 'function') return;
  Object.entries(CC_SFX).forEach(([k, f]) => {
    if (_ccBuf[k]) return;
    _ccBuf[k] = 'carico';
    fetch('assets/colombo/' + f + '.mp3?v=1').then(r => r.arrayBuffer()).then(b => getAC().decodeAudioData(b)).then(d => { _ccBuf[k] = d; }).catch(() => { delete _ccBuf[k]; });
  });
}
function ccSuono(k, vol, rate) {
  if (typeof sfxOff !== 'undefined' && sfxOff) return;
  const b = _ccBuf[k];
  if (!b || typeof b === 'string') return;
  try {
    const c = getAC(), s = c.createBufferSource(), g = c.createGain();
    s.buffer = b; s.playbackRate.value = rate || 1; g.gain.value = vol == null ? .7 : vol;
    s.connect(g); g.connect(c.destination); s.start();
  } catch (e) {}
}

const CC = Object.assign(ogBase('colombo', { titolo: 'Attraversa la Colombo', icona: '🐱', pref: 'cc',
  tasti: 'Tasti: Spazio/Invio/→ avanti · I incassa · 1-4 livello · ↑↓ puntata' }), {
  liv: 'facile', fase: 'bet', mano: null, costruitaPer: '', traffico: null, ultimaCorsia: {}, fermi: {},

  inGioco() { return this.fase === 'play'; },
  puntataInGioco() { return this.mano && this.fase === 'play' ? this.mano.puntata : 0; },
  // mano a metà: si incassa al ricaricamento (se sei appena finito sotto, mano.morto e non c'è niente da salvare)
  stato() { return this.fase === 'play' && this.mano && !this.mano.morto ? { g: 'colombo', puntata: this.mano.puntata, molt: ccMolt(this.mano.liv, this.mano.k) } : null; },
  azzera() { if (this.fase === 'over') { this.fase = 'bet'; this.mano = null; this.rimettiStrada(); } },
  benvenuto() { return 'Ventiquattro corsie de Colombo. Ogni corsia passata moltiplica: incassa prima che te stirano.'; },
  righeStats(s) {
    return [['Attraversate', s.ccPartite || 0], ['Incassate in guadagno', s.ccVinte || 0], ['Corsie più lontano', s.ccCorsieMax || 0],
      ['Moltiplicatore più alto', ogValuta(s.ccMoltMax || 0)], ['Vincita più alta', ggb(s.ccVincitaMax || 0)]];
  },
  dopo() {
    try { const c = JSON.parse(localStorage.getItem('biscaColombo.v1')) || {}; if (CC_LIV[c.liv]) this.liv = c.liv; } catch (e) {}
    this.$('.cc-strada').addEventListener('click', e => {
      const t = e.target.closest('.cc-corsia');
      if (!t || this.busy) return;
      const L = +t.dataset.l, k = this.mano && this.fase === 'play' ? this.mano.k : 0;
      if (L === k + 1) this.avanti();
    });
    window.addEventListener('resize', () => { if (this.visibile()) { this.posGatto(this.posCam || 0, true); } });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && this.visibile()) this.avviaTraffico(); });
    ccCarica();
    this.costruisciStrada();
  },
  salva() { try { localStorage.setItem('biscaColombo.v1', JSON.stringify({ liv: this.liv })); } catch (e) {} },
  entra() {
    this.costruisci(); this.aggiorna();
    if (!this.$('.og-msg').textContent) this.msg(this.benvenuto());
    ccCarica();
    this.avviaTraffico();
    this.camera(true);
  },
  visibile() { return document.body.dataset.gioco === 'colombo' && this.pronto; },

  htmlSx() {
    return `<div class="cc-strada" role="group" aria-label="La strada: clicca la corsia dopo per attraversare">
      <svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="ccLuce" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient></defs></svg>
      <div class="cc-nastro"></div>
      <div class="cc-hud"><span class="cc-hud-ora"></span><span class="cc-hud-netto"></span></div>
      <div class="cc-cartello" hidden></div>
    </div>`;
  },
  htmlDx() {
    return `<div class="mn-riga"><span class="mn-lbl">Livello</span><div class="mn-seg cc-liv">${Object.entries(CC_LIV).map(([k, d], i) => `<button type="button" class="bet-tool" data-l="${k}" onclick="ORIGINALI.colombo.cambiaLiv('${k}')" title="Tasto ${i + 1}">${d.nome}</button>`).join('')}</div></div>
      <div class="mn-riga"><span class="mn-lbl">Traffico</span><span class="og-info cc-info"></span></div>`;
  },

  /* ── la strada ── */
  costruisciStrada() {
    const l = this.mano ? this.mano.liv : this.liv, n = this.$('.cc-nastro');
    if (this.costruitaPer === l) return;
    this.costruitaPer = l;
    let h = `<div class="cc-marciapiede cc-partenza"><div class="cc-insegna">GoGoBar</div><div class="cc-porta"></div></div>`;
    for (let i = 1; i <= CC_CORSIE; i++) {
      h += `<div class="cc-corsia${i === 1 ? ' prima' : ''}" data-l="${i}"><div class="cc-traffico"></div><div class="cc-transenna"><i></i></div><div class="cc-buco"></div>` +
        `<div class="cc-tombino" aria-label="Corsia ${i}: ${ogValuta(ccMolt(l, i))}"><span class="cc-spqr">SPQR</span><b>${ogBreve(ccMolt(l, i))}</b></div></div>`;
    }
    h += `<div class="cc-marciapiede cc-arrivo"><div class="cc-insegna bisca">Bisca</div><div class="cc-porta"></div></div>`;
    h += `<div class="cc-gatto"><div class="cc-ombra"></div><img src="assets/colombo/neko.webp?v=1" alt="Il gatto del GoGoBar" draggable="false"></div>`;
    n.innerHTML = h;
    this.fermi = {}; this.ultimaCorsia = {};
    this.posGatto(0, true);
  },
  rimettiStrada() {
    if (!this.pronto) return;
    this.$$('.cc-corsia').forEach(c => { c.classList.remove('passata', 'chiusa', 'botto', 'prossima', 'aperto'); c.querySelector('.cc-traffico').innerHTML = ''; });
    const g = this.$('.cc-gatto'); g.className = 'cc-gatto'; g.getAnimations().forEach(a => a.cancel());
    this.$$('.cc-gabbiano,.cc-ombra-gabbiano').forEach(e => e.remove());
    this.$('.cc-cartello').hidden = true;
    this.fermi = {};
    this.posGatto(0, true);
  },
  misure() {
    const s = this.$('.cc-strada'), c = this.$('.cc-corsia'), m = this.$('.cc-partenza');
    return { vw: s.clientWidth, H: s.clientHeight, lw: c ? c.offsetWidth : 100, sw: m ? m.offsetWidth : 120 };
  },
  // x del centro della corsia (0 = marciapiede di partenza, 25 = arrivo)
  xCorsia(L) {
    const { lw, sw } = this.misure();
    if (L <= 0) return sw * .55;
    if (L > CC_CORSIE) return sw + CC_CORSIE * lw + sw * .45;
    return sw + (L - .5) * lw;
  },
  yGatto() { return this.misure().H * .64; },
  posGatto(L, subito) {
    const g = this.$('.cc-gatto');
    if (!g) return;
    if (subito) g.style.transition = 'none';
    g.style.left = this.xCorsia(L) + 'px';
    g.style.top = this.yGatto() + 'px';
    if (subito) { void g.offsetWidth; g.style.transition = ''; }
    this.posCam = L;
    this.camera(subito);
  },
  camera(subito) {
    const n = this.$('.cc-nastro');
    if (!n) return;
    const { vw, lw, sw } = this.misure(), tot = sw * 2 + CC_CORSIE * lw;
    const x = Math.max(0, Math.min(tot - vw, this.xCorsia(this.posCam || 0) - vw * .34));
    if (subito) n.style.transition = 'none';
    n.style.transform = `translateX(${-x}px)`;
    if (subito) { void n.offsetWidth; n.style.transition = ''; }
  },

  /* ── il traffico finto: macchine che passano nelle corsie ancora da fare ── */
  avviaTraffico() {
    if (this.traffico) return;
    const giro = () => {
      if (!this.visibile() || document.hidden) { this.traffico = null; return; }
      this.spawnCaso();
      const D = CC_LIV[this.mano ? this.mano.liv : this.liv];
      this.traffico = setTimeout(giro, D.ogni * (.6 + Math.random() * .8));
    };
    this.traffico = setTimeout(giro, 200);
  },
  spawnCaso() {
    const { vw, lw, sw } = this.misure(), k = this.mano && this.fase === 'play' ? this.mano.k : (this.fase === 'over' && this.mano ? this.mano.k : 0);
    const x0 = -parseFloat((this.$('.cc-nastro').style.transform.match(/-?[\d.]+/) || [0])[0]);
    const da = Math.max(k + 1, Math.floor((x0 - sw) / lw) + 1), a = Math.min(CC_CORSIE, Math.ceil((x0 + vw - sw) / lw) + 1);
    const libere = [];
    for (let L = da; L <= a; L++) if (L !== this.bloccata && !(this.fermi[L] && this.fermi[L].chiusa)) libere.push(L);
    if (!libere.length) return;
    const L = libere[Math.floor(Math.random() * libere.length)], D = CC_LIV[this.mano ? this.mano.liv : this.liv];
    const ora = performance.now();
    if (ora - (this.ultimaCorsia[L] || 0) < D.vel[1] * .55) return;
    this.ultimaCorsia[L] = ora;
    this.mezzo(L, D.vel[0] + Math.random() * (D.vel[1] - D.vel[0]));
  },
  // fa passare un mezzo nella corsia L in `durata` ms; torna { el, anim, hMezzo }
  mezzo(L, durata, tipo) {
    const c = this.$(`.cc-corsia[data-l="${L}"] .cc-traffico`);
    if (!c) return null;
    const { lw, H } = this.misure(), t = tipo || ccMezzoCaso(), M = CC_MEZZI[t];
    const w = lw * M.w, h = Math.max(lw * M.h * .9, 40) * (t === 'bus' ? 1 : 1);
    const el = document.createElement('div');
    el.className = 'cc-mezzo ' + t;
    el.style.width = w + 'px'; el.style.height = h + 'px'; el.style.left = (lw - w) / 2 + 'px';
    el.innerHTML = M.svg(CC_COLORI[Math.floor(Math.random() * CC_COLORI.length)]);
    c.appendChild(el);
    const anim = el.animate([{ transform: `translateY(${-h - 10}px)` }, { transform: `translateY(${H + 10}px)` }], { duration: durata, easing: 'linear', fill: 'forwards' });
    anim.onfinish = () => { if (!el.dataset.fermo) el.remove(); };
    el._anim = anim; el._h = h;
    return { el, anim, h };
  },
  // corsia passata: la transenna scende sopra il gatto, chi arriva da sopra inchioda, chi è già sotto se ne va
  chiudiCorsia(L) {
    const corsia = this.$(`.cc-corsia[data-l="${L}"]`);
    if (!corsia) return;
    corsia.classList.add('chiusa');
    const { H } = this.misure(), yT = this.yGatto() - this.misure().lw * .62;
    let fermo = yT - 6, frenato = false;
    this.fermi[L] = { chiusa: true };
    const mezzi = [...corsia.querySelectorAll('.cc-mezzo')].map(el => {
      const tr = getComputedStyle(el).transform, y = tr && tr !== 'none' ? new DOMMatrix(tr).m42 : -999;
      return { el, y };
    }).sort((a, b) => b.y - a.y);
    mezzi.forEach(({ el, y }) => {
      const fondo = y + el._h;
      if (y > yT - 4) { el._anim.playbackRate = 4; return; }   // già oltre la transenna: sparisce in fretta
      el.dataset.fermo = '1';
      el._anim.pause();
      const dest = Math.min(y + 40, fermo - el._h);
      el.animate([{ transform: `translateY(${y}px)` }, { transform: `translateY(${Math.max(dest, y)}px)` }], { duration: 260, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' });
      fermo = Math.max(dest, y) - 8;
      if (fondo > yT - 120) frenato = true;
    });
    if (frenato) ccSuono('frenata', .45, 1.1);
    void H;
  },

  /* ── gioco ── */
  cambiaLiv(l) {
    if (this.occupato() || !CC_LIV[l] || l === this.liv) return;
    this.liv = l; this.azzera(); this.salva();
    this.costruisciStrada();
    sfxChip(); this.aggiorna();
    this.msg('Livello <b>' + CC_LIV[l].nome + '</b> (' + CC_LIV[l].sott + '): arrivi a ' + ogValuta(ccMolt(l, CC_CORSIE)) + '.');
  },
  inizia() {
    this.azzera();
    const p = this.paga();
    if (!p) return false;
    this.mano = { puntata: p, liv: this.liv, k: 0, morto: false };
    this.fase = 'play';
    memScrivi();
    this.costruisciStrada();
    this.rimettiStrada();
    return true;
  },
  async avanti() {
    if (this.busy) return;
    if (this.fase !== 'play' && !this.inizia()) return;
    const m = this.mano, L = m.k + 1, passa = ccCaso() < ccPassa(m.liv, L);
    this.busy = true;
    this.bloccata = L;
    if (!passa) { m.morto = true; memScrivi(); }   // l'esito si salva prima dell'animazione: ricaricare non salva la puntata
    else { m.k = L; memScrivi(); }
    this.aggiorna();
    const g = this.$('.cc-gatto');
    g.classList.remove('salta', 'festa'); void g.offsetWidth; g.classList.add('salta');
    ccSuono(Math.random() < .5 ? 'salto' : 'salto2', .55);
    // se c'è un mezzo in arrivo proprio lì, lo faccio sfrecciare via prima che atterri
    const corsia = this.$(`.cc-corsia[data-l="${L}"]`);
    corsia.querySelectorAll('.cc-mezzo').forEach(el => { el._anim.playbackRate = 5; });
    this.posGatto(L);
    // come si muore: macchina 45%, tombino 20%, gabbiano 17,5%, cinghiale 17,5%
    const r = Math.random(), morte = passa ? '' : r < .45 ? 'stirato' : r < .65 ? 'tombino' : r < .825 ? 'gabbiano' : 'cinghiale';
    if (morte === 'gabbiano') { await this.morteGabbiano(g); this.bloccata = 0; this.busy = false; this.fine('gabbiano'); return; }
    if (morte === 'cinghiale') { await this.morteCinghiale(g, L, corsia); this.bloccata = 0; this.busy = false; this.fine('cinghiale'); return; }
    if (morte === 'tombino') {
      // l'altro game over: il tombino si apre e il gatto ci casca dentro
      await ogAttesa(290);
      corsia.classList.add('aperto');
      ccSuono('tonfo', .7, 1.6);
      await ogAttesa(160);
      g.classList.remove('salta'); void g.offsetWidth; g.classList.add('cade');
      ccSuono('vrum2', .5, .6);
      await ogAttesa(650);
      ccSuono('tonfo', .5, .7);
      await ogAttesa(450);
      this.bloccata = 0; this.busy = false;
      this.fine('tombino');
      return;
    }
    if (!passa) {
      // la macchina che lo prende: parte da sopra e arriva sul gatto appena atterra
      const { H } = this.misure(), dur = 620, mz = this.mezzo(L, dur, Math.random() < .25 ? 'bus' : Math.random() < .5 ? 'taxi' : 'utilitaria');
      ccSuono('vrum', .55, .9);
      const arrivo = dur * (this.yGatto() - mz.h * .2 + mz.h + 10) / (H + mz.h + 20);
      await ogAttesa(Math.max(0, arrivo - 30));
      corsia.classList.add('botto');
      g.classList.remove('salta'); void g.offsetWidth; g.classList.add('stirato');
      ccSuono('tonfo', .9); ccSuono('frenata', .6, .95);
      const s = this.$('.cc-strada'); s.classList.remove('trema'); void s.offsetWidth; s.classList.add('trema');
      await ogAttesa(900);
      this.bloccata = 0; this.busy = false;
      this.fine('stirato');
      return;
    }
    await ogAttesa(300);
    corsia.classList.add('passata');
    this.chiudiCorsia(L);
    const molt = ccMolt(m.liv, m.k);
    ogTono(620 + m.k * 30, .12, 'triangle', .05);
    this.bloccata = 0; this.busy = false;
    if (m.k >= CC_CORSIE) { await ogAttesa(150); this.posGatto(CC_CORSIE + 1); await ogAttesa(380); this.fine('arrivo'); return; }
    this.msg(molt >= 50 ? ogPesca(['Ma che stai a fa\'? Incassa!', 'Qua ce vole er coraggio o la follia. Incassi?', 'Er Tromba già prepara er necrologio.'])
      : ogPesca(['Passato. Ancora vivo, pe\' ora.', 'Liscio. Vai avanti o te fermi?', 'Bravo micio. Un\'altra?', 'Er clacson te saluta.', 'Corsia ' + m.k + ' fatta: ' + ogValuta(molt) + '.']));
    this.aggiorna();
  },
  // un gabbiano de Roma scende in picchiata, acchiappa er gatto e se lo porta via
  async morteGabbiano(g) {
    await ogAttesa(300);
    const n = this.$('.cc-nastro'), uc = document.createElement('div'), om = document.createElement('div');
    uc.className = 'cc-gabbiano'; uc.innerHTML = CC_GABBIANO;
    om.className = 'cc-ombra-gabbiano';
    uc.style.left = om.style.left = g.style.left; uc.style.top = om.style.top = g.style.top;
    n.appendChild(om); n.appendChild(uc);
    om.animate([{ transform: 'translate(-50%,-50%) scale(2.2)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: .5 }], { duration: 560, easing: 'ease-in', fill: 'forwards' });
    ccSuono('vrum2', .6, 1.3);
    await uc.animate([{ transform: 'translate(calc(-50% + 340px),calc(-50% - 380px)) rotate(-35deg) scale(1.35)' }, { transform: 'translate(-50%,-95%) rotate(-8deg) scale(1)' }],
      { duration: 560, easing: 'cubic-bezier(.5,0,.8,.6)', fill: 'forwards' }).finished.catch(() => {});
    g.classList.remove('salta'); void g.offsetWidth; g.classList.add('preso');
    ccSuono('tonfo', .5, 1.5);
    om.animate([{ opacity: .5 }, { opacity: 0 }], { duration: 500, fill: 'forwards' });
    const via = { duration: 950, easing: 'cubic-bezier(.4,0,.9,.6)', fill: 'forwards' };
    uc.animate([{ transform: 'translate(-50%,-95%) rotate(-8deg)' }, { transform: 'translate(calc(-50% - 520px),calc(-95% - 560px)) rotate(-30deg) scale(.7)' }], via);
    ccSuono('vrum', .45, 1.5);
    await g.animate([{ transform: 'translate(-50%,-64%)' }, { transform: 'translate(calc(-50% - 520px),calc(-64% - 560px)) rotate(-25deg) scale(.7)' }], via).finished.catch(() => {});
  },
  // un cinghiale scende di corsa per la corsia e manda er gatto in orbita
  async morteCinghiale(g, L, corsia) {
    const { H } = this.misure(), dur = 560, mz = this.mezzo(L, dur, 'cinghiale');
    ccSuono('vrum2', .6, .7);
    const arrivo = dur * (this.yGatto() - mz.h * .2 + mz.h + 10) / (H + mz.h + 20);
    await ogAttesa(Math.max(0, arrivo - 30));
    corsia.classList.add('botto');
    g.classList.remove('salta'); void g.offsetWidth; g.classList.add('volato');
    ccSuono('tonfo', 1); ccSuono('vrum', .5, .8);
    const s = this.$('.cc-strada'); s.classList.remove('trema'); void s.offsetWidth; s.classList.add('trema');
    const dx = (Math.random() < .5 ? -1 : 1) * (140 + Math.random() * 80);
    await g.animate([
      { transform: 'translate(-50%,-64%) rotate(0)' },
      { transform: `translate(calc(-50% + ${dx * .5}px),calc(-64% - 240px)) rotate(${dx > 0 ? 400 : -400}deg) scale(1.25)`, offset: .45 },
      { transform: `translate(calc(-50% + ${dx}px),calc(-64% - 600px)) rotate(${dx > 0 ? 900 : -900}deg) scale(.9)` }],
      { duration: 1000, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' }).finished.catch(() => {});
  },
  incassa_() {
    if (this.fase !== 'play' || this.busy || !this.mano || this.mano.k < 1) return;
    this.fine('incasso');
  },
  fine(tipo) {
    const m = this.mano, morto = ['stirato', 'tombino', 'gabbiano', 'cinghiale'].includes(tipo), molt = morto ? 0 : ccMolt(m.liv, m.k), v = Math.floor(m.puntata * molt + 1e-6);
    this.fase = 'over';
    stats.ccCorsieMax = Math.max(stats.ccCorsieMax || 0, m.k);
    const g = this.$('.cc-gatto');
    if (!morto) { g.classList.remove('salta', 'festa'); void g.offsetWidth; g.classList.add('festa'); ccSuono('monete', .8); }
    const cart = this.$('.cc-cartello');
    cart.hidden = false;
    cart.className = 'cc-cartello ' + (morto ? 'perso' : 'vinto');
    cart.innerHTML = morto ? '<b>' + ({ stirato: 'STIRATO', tombino: 'NEL TOMBINO', gabbiano: 'VOLATO VIA', cinghiale: 'CINGHIALATO' })[tipo] + '</b><small>corsia ' + (m.k + 1) + '</small>'
      : '<b>' + ogValuta(molt) + '</b><small>+' + ggb(v - m.puntata) + '</small>';
    this.chiudi(m.puntata, molt, tipo === 'gabbiano'
      ? ogPesca(['Un gabbiano de Roma s\'è portato via er micio. Perdi ' + ggb(m.puntata) + '.',
        'I gabbiani de Roma nun perdonano: addio ' + ggb(m.puntata) + '.',
        'Corsia ' + (m.k + 1) + ': er gabbiano ringrazia pe\' er pranzo. Perdi ' + ggb(m.puntata) + '.'])
      : tipo === 'cinghiale'
      ? ogPesca(['Un cinghiale de Roma Nord t\'ha preso in pieno alla corsia ' + (m.k + 1) + '. Perdi ' + ggb(m.puntata) + '.',
        'Er cinghiale passava de là: gatto in orbita, ' + ggb(m.puntata) + ' persi.',
        'Cinghialata in pieno. Er Tromba se piscia sotto: perdi ' + ggb(m.puntata) + '.'])
      : tipo === 'tombino'
      ? ogPesca(['Il tombino s\'apre e er micio sparisce nelle fogne. Perdi ' + ggb(m.puntata) + '.',
        'Corsia ' + (m.k + 1) + ': tombino aperto, gatto di sotto. Saluta ' + ggb(m.puntata) + '.',
        'Roma Capitale non chiude i tombini: perdi ' + ggb(m.puntata) + '.'])
      : tipo === 'stirato'
      ? ogPesca(['SBAM! Corsia ' + (m.k + 1) + ': er micio è diventato un tappetino. Perdi ' + ggb(m.puntata) + '.',
        'Te sei fatto stirà alla corsia ' + (m.k + 1) + '. Er Tromba ride: perdi ' + ggb(m.puntata) + '.',
        'Clacson, frenata, tonfo. Addio ' + ggb(m.puntata) + '.'])
      : tipo === 'arrivo' ? 'Tutte e 24! Sei arrivato alla Bisca vivo: ' + ggb(v) + ' (' + ogValuta(molt) + ').'
      : 'Te fermi alla corsia ' + m.k + ' e incassi ' + ggb(v) + ' (' + ogValuta(molt) + ').');
  },
  giocaManuale() { this.avanti(); },

  principale() {
    if (this.fase === 'play') {
      const m = this.mano, n = Math.min(m.k + 1, CC_CORSIE);
      return { html: 'Avanti <small>' + ogValuta(ccMolt(m.liv, n)) + '</small>', disabled: this.busy || m.morto };
    }
    return { html: 'Attraversa <small>' + ogValuta(ccMolt(this.liv, 1)) + '</small>', disabled: !run || balance < this.bet() };
  },
  secondario() {
    if (this.fase !== 'play') return null;
    const m = this.mano, v = Math.floor(m.puntata * ccMolt(m.liv, m.k) + 1e-6);
    return { html: m.k ? 'Incassa<br><b>' + ggb(v) + '</b>' : 'Incassa', disabled: this.busy || !m.k || m.morto };
  },
  azioneSec() { this.incassa_(); },
  tasto(k) {
    if (k === 'i') { this.incassa_(); return true; }
    if (k === 'arrowright') { this.gioca(); return true; }
    if (/^[1-4]$/.test(k)) { this.cambiaLiv(Object.keys(CC_LIV)[+k - 1]); return true; }
    return false;
  },

  disegna(fermo) {
    const m = this.mano, l = m ? m.liv : this.liv, k = m ? m.k : 0, gioca = this.fase === 'play';
    this.costruisciStrada();
    this.$$('.cc-corsia').forEach(c => { c.classList.toggle('prossima', +c.dataset.l === k + 1 && (gioca || this.fase !== 'over') && !(m && m.morto)); });
    const ora = ccMolt(l, k), netto = gioca && m ? Math.floor(m.puntata * ora + 1e-6) - m.puntata : null;
    this.$('.cc-hud-ora').textContent = gioca ? ogValuta(ora) : ogValuta(ccMolt(l, 1));
    this.$('.cc-hud').classList.toggle('attesa', !gioca);
    this.$('.cc-hud').hidden = this.fase === 'over';
    const nt = this.$('.cc-hud-netto');
    nt.textContent = netto === null ? 'prima corsia' : (netto >= 0 ? '+' : '−') + ggb(Math.abs(netto));
    nt.className = 'cc-hud-netto' + (netto === null ? '' : netto >= 0 ? ' su' : ' giu');
    this.$$('.cc-liv button').forEach(b => { b.classList.toggle('scelto', b.dataset.l === l); b.disabled = !fermo; });
    const p1 = ccPassa(l, 1);
    this.$('.cc-info').innerHTML = CC_LIV[l].sott + ' · prima corsia ' + ogPerc(p1) + '<br>24 corsie, all\'arrivo ' + ogValuta(ccMolt(l, CC_CORSIE)) + ' · RTP 96,5%';
    const sec = this.$('.og-sec');
    sec.classList.toggle('incassa', gioca && !!m && m.k > 0 && !this.busy && !m.morto);
  },
});
ogRegistra(CC);
