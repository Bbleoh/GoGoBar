/* ════════════════════════════════════════════════════════════════
   BORSA DEI PANI: la corsa dei cani (Leo, 31/12/2026). Nome e nomi dei cani sono suoi.
   A ogni corsa sei levrieri pescati da PANI. Ognuno ha manto, carattere e gamba fissi; la forma
   del giorno cambia. Dalla forza escono le probabilità vere (modello di Plackett-Luce: chi vince
   è pescato in proporzione alla forza, poi il secondo tra i restanti, e così via) e da quelle le
   quote: BP_RITORNO / probabilità, arrotondate per difetto. Ritorno medio ~95% su ogni puntata.
   Puntate: v<i> vincente, p<i> piazzato (primi due), a<ij> accoppiata (primi due in qualsiasi ordine).
   L'ordine d'arrivo si estrae e si paga PRIMA dell'animazione (se ricarichi i soldi sono già tuoi):
   carattere, scenette e imprevisti cambiano solo come si vede la corsa.
   La scena 3D è ippodromo.js (modulo caricato entrando al tavolo); senza WebGL si vede solo il risultato.
════════════════════════════════════════════════════════════════ */
(function () {
const BP_RITORNO = .957, BP_MAX = 30, BP_FOTO = .3;
// nome, manto, carattere (come corre), gamba (1 = media), scenetta quando arriva ultimo
const PANI = [
  ['Fetente', 'scuro', 'matto', .95], ['Guazzabuglio', 'pezzato', 'matto', .9], ['Argo', 'sabbia', 'costante', 1.25], ['Lucifero', 'nero', 'razzo', 1.35],
  ['Molock', 'focato', 'bomba', 1.3], ['Giuda', 'rosso', 'scia', 1.1], ['Big Yahu', 'blu', 'costante', 1.05], ['Loris', 'fulvo', 'tardi', .8, 'dorme'],
  ['Gennarino', 'pezzato', 'razzo', 1.05], ['Buscetta', 'sabbia', 'scia', 1.1], ['Pippa', 'bianco', 'tardi', .6, 'ruzzola'], ['Scarsone', 'tigrato', 'costante', .5, 'ruzzola'],
  ['Colabrodo', 'mucca', 'razzo', .7, 'ruzzola'], ['Fellatio', 'fulvo', 'bomba', 1.1], ['Bastardo', 'scuro', 'scia', 1.2], ['Infingardo', 'blu', 'tardi', .75, 'dorme'],
  ['Galeotto', 'tigrato', 'razzo', 1.1, 'fuga'], ['Pisciasotto', 'fulvo', 'matto', .8, 'piscia'], ['Cacato', 'scuro', 'tardi', .75, 'cacca'], ['Sburato', 'sabbia', 'razzo', 1],
  ['Pistorius', 'blu', 'bomba', 1.25], ['Mostro', 'nero', 'costante', 1.4], ['China Delice', 'rosso', 'scia', 1], ['Latitante', 'focato', 'razzo', 1.15, 'fuga'],
  ['Colluso', 'tigrato', 'scia', 1.05], ['Ciarlatano', 'mucca', 'matto', .9], ['Bangkok', 'fulvo', 'bomba', 1], ['Varenne', 'rosso', 'bomba', 1.6],
  ['Killer', 'nero', 'razzo', 1.3], ['Sudone', 'pezzato', 'tardi', .7, 'dorme'], ['Brasiles', 'mucca', 'matto', 1.05], ['Stabbio', 'scuro', 'costante', .85, 'cacca'],
];
const MANIERA = { razzo: 'Parte a razzo', bomba: 'Finale a bomba', costante: 'Passo costante', matto: 'Matto', tardi: 'Si sveglia tardi', scia: 'Sta in scia' };
const COL = [['#d8232a', '#fff'], ['#1f5fc4', '#fff'], ['#f6f4ee', '#161616'], ['#1c1c1f', '#ffd45c'], ['#f08a1c', '#161616'], ['linear-gradient(#f4f2ec,#f4f2ec) 50% 50%/60% 100% no-repeat,repeating-linear-gradient(0deg,#f4f2ec 0 4px,#17171a 4px 8px)', '#c8141c']];

const caso = () => ogCaso(4294967296) / 4294967296;
const gauss = () => Math.sqrt(-2 * Math.log(1 - caso())) * Math.cos(2 * Math.PI * caso());
const somma = b => Object.values(b).reduce((s, v) => s + v, 0);
function quota(p) { const q = BP_RITORNO / p, g = q < 10 ? .05 : q < 30 ? .5 : 1; return Math.max(1.05, Math.min(OG_TETTO, Math.floor(q / g + 1e-9) * g)); }
function schiera() {
  const l = PANI.map((_, i) => i); for (let i = l.length - 1; i > 0; i--) { const j = ogCaso(i + 1);[l[i], l[j]] = [l[j], l[i]]; }
  const cani = l.slice(0, 6).map(i => { const d = PANI[i]; return { nome: d[0], manto: d[1], car: d[2], scena: d[4] || '', seme: i + 1, forza: Math.pow(d[3], 1.35) * Math.exp(gauss() * .42) }; });
  const T = cani.reduce((s, c) => s + c.forza, 0), p = cani.map(c => c.forza / T), Q = {}, duo = (i, j) => p[i] * p[j] / (1 - p[i]);
  for (let i = 0; i < 6; i++) {
    let pz = p[i]; Q['v' + i] = quota(p[i]);
    for (let j = 0; j < 6; j++) if (j !== i) { pz += duo(j, i); if (i < j) Q['a' + i + j] = quota(duo(i, j) + duo(j, i)); }
    Q['p' + i] = quota(pz);
  }
  return { cani, p, Q };
}
function arrivo(p) {
  const r = [0, 1, 2, 3, 4, 5], ord = [];
  while (r.length) { let x = caso() * r.reduce((s, i) => s + p[i], 0), k = 0; while (k < r.length - 1 && (x -= p[r[k]]) >= 0) k++; ord.push(r.splice(k, 1)[0]); }
  return ord;
}
/* imprevisti: fino a tre per corsa, su cani diversi. Chi è arrivato davanti ha più spesso un colpo di fortuna, chi è dietro
   un guaio, ma non sempre. Al terzo momento non c'è più il tempo per recuperare: lì solo fortuna. */
const GUAI = ['ruzzola', 'ruzzola', 'banana', 'filone', 'pallina'], FORTUNE = ['peperoncino', 'calabrone', 'skate'];
function imprevisti(ord, scena) {
  const x = caso(), n = x < .08 ? 0 : x < .45 ? 1 : x < .85 ? 2 : 3, usati = scena ? [scena.i] : [], tipi = [], out = [];
  let quando = [3.2 + caso() * .9, 6.5 + caso() * .9, 10.3 + caso() * .6]; if (scena) quando.splice(1, 1);
  while (quando.length > n) quando.splice(ogCaso(quando.length), 1);
  quando.forEach(t => {
    const bene = t > 9 || caso() < .42, pesi = ord.map((i, k) => usati.includes(i) ? 0 : (bene ? [4, 4, 2, 1, 1, 1] : [1, 1, 2, 3, 3, 2])[k]);
    let y = caso() * pesi.reduce((a, b) => a + b, 0), k = 0; while (k < 5 && (y -= pesi[k]) >= 0) k++;
    const l = (bene ? FORTUNE : GUAI).filter(v => !tipi.includes(v)), tipo = l[ogCaso(l.length)];
    usati.push(ord[k]); tipi.push(tipo); out.push({ i: ord[k], tipo, t, bene, posto: k });
  });
  return out;
}
function pagate(ord) { const a = [ord[0], ord[1]].sort(); return ['v' + ord[0], 'p' + ord[0], 'p' + ord[1], 'a' + a[0] + a[1]]; }
window.BorsaMotore = { schiera, arrivo, pagate, imprevisti };   // per le prove (ritorno delle quote)

/* ── suoni veri (CC0: assets/pani/LICENZA.txt) ── */
const FILE = ['galoppo', 'boato', 'brusio', 'latrati', 'gabbie', 'scatto'], buf = {}; let giri = null;
const muto = () => typeof sfxOff !== 'undefined' && sfxOff;
function carica() { FILE.forEach(f => { if (buf[f]) return; buf[f] = 'carico'; fetch('assets/pani/' + f + '.mp3?v=1').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => getAC().decodeAudioData(b)).then(d => { buf[f] = d; }).catch(() => { delete buf[f]; }); }); }
function suona(k, vol, giro, da) {
  const b = buf[k]; if (!b || typeof b === 'string' || muto()) return null;
  try { const c = getAC(), s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = !!giro; g.gain.value = vol; s.connect(g).connect(c.destination); s.start(0, da || 0); return { s, g }; } catch (e) { return null; }
}
function volume(n, v) { if (!n) return; try { n.g.gain.setTargetAtTime(muto() ? 0 : v, getAC().currentTime, .12); } catch (e) {} }
function zitti() { if (!giri) return; const g = giri; giri = null; Object.values(g).forEach(n => { if (!n) return; volume(n, 0); try { n.s.stop(getAC().currentTime + .6); } catch (e) {} }); }

const num = i => `<i class="bp-num" style="background:${COL[i][0]};color:${COL[i][1]}">${i + 1}</i>`;
const qt = q => '×' + ogBreve(q).slice(0, -1);

const BP = Object.assign(ogBase('pani', { titolo: 'Borsa dei Pani', icona: '🥖', pref: 'bp',
  tasti: 'Tasti: 1-6 vincente · Maiusc+1-6 piazzato · clic destro o pressione lunga toglie · U annulla · X raddoppia · Canc pulisci · ↑↓ fiche · Spazio via' }), {
  corsa: null, bets: {}, undo: [], fase: 'bet', esito: null, scena: null, promessa: null,

  benvenuto() { return ''; },
  righeStats(s) { return [['Corse giocate', s.bpPartite || 0], ['Corse in guadagno', s.bpVinte || 0], ['Quota più alta presa', ogValuta(s.bpMoltMax || 0)], ['Vincita più alta', ggb(s.bpVincitaMax || 0)]]; },
  azzera() { this.bets = {}; this.undo = []; },
  salto() { this.puntI = 0; this.azzera(); },
  reset() {
    if (!run) { this.azzera(); this.busy = false; this.nascosto = 0; zitti(); if (this.fase !== 'bet') this.nuova(); }
    if (this.pronto) this.aggiorna();
  },

  htmlSx() {
    return `<div class="bp-palco"><canvas class="bp-tela" aria-hidden="true"></canvas>
      <ol class="bp-classifica" aria-label="Classifica" hidden></ol>
      <div class="bp-metri" hidden><i></i></div>
      <div class="bp-nome" hidden></div>
      <div class="bp-foto" hidden><img alt=""><b>Fotofinish</b></div>
      <div class="bp-esito" hidden></div>
      <button type="button" class="bet-tool bp-salta" onclick="ORIGINALI.pani.salta()" hidden>Salta ▸▸</button></div>`;
  },
  htmlDx() {
    return `<div class="bp-lista" role="group" aria-label="Vincente e piazzato"></div>
      <div class="bp-acc" role="group" aria-label="Accoppiata"></div>
      <div class="bp-cassa"><div class="mn-riga bp-attrezzi"><span class="og-info bp-tot"></span><div class="mn-seg" style="flex:none">` +
      `<button type="button" class="bet-tool bp-ann" onclick="ORIGINALI.pani.annulla()" title="U">↶</button><button type="button" class="bet-tool bp-x2" onclick="ORIGINALI.pani.raddoppia()" title="X">×2</button><button type="button" class="bet-tool bp-pul" onclick="ORIGINALI.pani.pulisci()" title="Canc">Pulisci</button></div></div></div>`;
  },
  dopo() {
    this.$('.s-puntata small').textContent = 'Fiche';
    this.$('.bp-cassa').append(this.$('.mn-pannello'), this.$('.og-azioni'));
    const dx = this.$('.mn-dx'); let lungo = 0, fatto = false;
    const chiave = e => { const b = e.target.closest('[data-k]'); return b && !b.disabled ? b.dataset.k : ''; };
    dx.addEventListener('click', e => { if (fatto) { fatto = false; return; } const k = chiave(e); if (k) this.punta(k); });
    dx.addEventListener('contextmenu', e => { const k = chiave(e); if (k) { e.preventDefault(); this.togli(k); } });
    dx.addEventListener('touchstart', e => { const k = chiave(e); clearTimeout(lungo); fatto = false; if (k) lungo = setTimeout(() => { fatto = true; this.togli(k); if (navigator.vibrate) navigator.vibrate(15); }, 450); }, { passive: true });
    ['touchend', 'touchmove', 'touchcancel'].forEach(ev => dx.addEventListener(ev, () => clearTimeout(lungo), { passive: true }));
    // passando su un cane la camera va da lui
    dx.addEventListener('pointerover', e => { if (e.pointerType === 'touch') return; const r = e.target.closest('.bp-cane'); this.guarda(r ? +r.dataset.i : null); });
    dx.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') this.guarda(null); });
    // fuori dal tavolo o con la scheda nascosta la scena si ferma
    new MutationObserver(() => this.accendi()).observe(document.body, { attributes: true, attributeFilter: ['data-gioco'] });
    document.addEventListener('visibilitychange', () => this.accendi());
    this.nuova();
  },
  entra() {
    this.costruisci(); this.aggiorna(); carica();
    if (!this.promessa) this.promessa = import(new URL('tavoli/ippodromo.js?v=2', document.baseURI)).then(async m => {
      try { await Promise.race([document.fonts.load("400 40px Bungee"), ogAttesa(1500)]); } catch (e) {}
      this.scena = m.crea(this.$('.bp-tela'), {
        classifica: (o, u) => this.classifica(o, u),
        gabbia: () => { zitti(); giri = { brusio: suona('brusio', .3, true, Math.random() * 5) }; suona('latrati', .4); },
        via: () => { suona('gabbie', .9); if (giri) { giri.galoppo = suona('galoppo', .0, true); giri.boato = suona('boato', .0, true, 2); } },
        volume: (v, lento, folla) => { if (!giri) return; volume(giri.galoppo, v * .8 * (lento < .5 ? .25 : 1)); if (giri.galoppo) try { giri.galoppo.s.playbackRate.value = 1.12 * (lento < .5 ? .5 : 1); } catch (e) {} volume(giri.boato, Math.max(0, folla - .15) * .55); volume(giri.brusio, .2 + folla * .25); },
        foto: u => { suona('scatto', 1); const f = this.$('.bp-foto'); if (u) { f.querySelector('img').src = u; f.hidden = false; setTimeout(() => { f.hidden = true; }, 1900); } },
      });
      this.scena.presenta(this.corsa.cani); this.provaStili(); this.accendi();
    }).catch(e => { console.warn('Ippodromo non disponibile:', e); this.scena = null; this.$('.bp-palco').classList.add('senza'); });
    this.accendi();
  },
  // PROVVISORIO, solo in anteprima e in locale: si cambia il post processing dal vivo finché Leo non sceglie
  provaStili() {
    if (!/^(gogobar-.*\.vercel\.app|localhost)$/.test(location.hostname) || this.$('.bp-stili')) return;
    const S = this.scena.STILI, d = document.createElement('div'), MEM = 'gogobar.prova.stile'; d.className = 'bp-stili';
    const usa = n => { this.scena.stile(n); try { localStorage.setItem(MEM, n); } catch (e) {} [...d.children].forEach(b => b.classList.toggle('on', b.dataset.n === n)); };
    d.innerHTML = Object.keys(S).map(n => `<button type="button" data-n="${n}">${S[n].nome}</button>`).join(''); d.addEventListener('click', e => { const b = e.target.closest('button'); if (b) usa(b.dataset.n); });
    this.$('.bp-palco').appendChild(d); let m = ''; try { m = localStorage.getItem(MEM); } catch (e) {} usa(S[m] ? m : 'cinema');
  },
  accendi() { const si = gioco === 'pani' && !document.hidden; if (this.scena) this.scena.attivo(si); if (gioco !== 'pani') zitti(); },
  guarda(i) { if (this.fase !== 'bet') return; if (this.scena) this.scena.guarda(i); const n = this.$('.bp-nome'); n.hidden = i == null; if (i != null) n.innerHTML = num(i) + '<b>' + this.corsa.cani[i].nome + '</b><small>' + MANIERA[this.corsa.cani[i].car] + '</small>'; },

  nuova() {
    this.fase = 'bet'; this.esito = null; this.corsa = schiera(); this.azzera();
    if (!this.pronto) return;
    const C = this.corsa;
    this.$('.bp-lista').innerHTML = '<div class="bp-testa"><span></span><b>Vincente</b><b>Piazzato</b></div>' + C.cani.map((c, i) =>
      `<div class="bp-cane" data-i="${i}">${num(i)}<span class="bp-chi"><b>${c.nome}</b><small>${MANIERA[c.car]}</small></span>` +
      ['v', 'p'].map(t => `<button type="button" class="bp-q" data-k="${t}${i}" aria-label="${c.nome} ${t === 'v' ? 'vincente' : 'piazzato'}, quota ${qt(C.Q[t + i])}"><b>${qt(C.Q[t + i])}</b><em></em></button>`).join('') + '</div>').join('');
    let h = '<div class="bp-testa"><b>Accoppiata</b></div><div class="bp-griglia">';
    for (let i = 0; i < 5; i++) { h += `<span class="bp-capo">${num(i)}</span>`; for (let j = 1; j < 6; j++) h += j > i ? `<button type="button" class="bp-q" data-k="a${i}${j}" aria-label="Accoppiata ${C.cani[i].nome} e ${C.cani[j].nome}, quota ${qt(C.Q['a' + i + j])}"><b>${qt(C.Q['a' + i + j])}</b><em></em></button>` : '<span></span>'; }
    this.$('.bp-acc').innerHTML = h + '<span></span>' + [1, 2, 3, 4, 5].map(j => `<span class="bp-capo">${num(j)}</span>`).join('') + '</div>';
    ['.bp-esito', '.bp-foto', '.bp-classifica', '.bp-metri', '.bp-salta', '.bp-nome'].forEach(s => { this.$(s).hidden = true; });
    this.$('.og').classList.remove('corre', 'arrivo');
    if (this.scena) this.scena.presenta(C.cani);
  },

  /* ── puntate ── */
  libero() { return !!run && this.fase === 'bet' && !this.busy; },
  punta(k) {
    if (!this.libero() || !this.corsa.Q[k]) return;
    const v = this.bet(), cur = this.bets[k] || 0, max = run.tavolo * BP_MAX;
    if (cur + v > max) { sfxError(); this.msg('Massimo <b>' + ggb(max) + '</b> per puntata.', 'lose'); return; }
    if (somma(this.bets) + v > balance) { sfxError(); this.msg('Lo stack non basta.', 'lose'); return; }
    this.bets[k] = cur + v; this.undo.push([k, v]); sfxChip(); this.msg(''); this.aggiorna();
  },
  leva(k, v) { this.bets[k] -= v; if (this.bets[k] <= 0) delete this.bets[k]; },
  annulla() { if (!this.libero()) return; const u = this.undo.pop(); if (!u) return; this.leva(u[0], u[1]); sfxChip(); this.aggiorna(); },
  togli(k) {
    if (!this.libero() || !this.bets[k]) return;
    let r = Math.min(this.bet(), this.bets[k]); this.leva(k, r);
    for (let i = this.undo.length - 1; i >= 0 && r > 0; i--) if (this.undo[i][0] === k) { const x = Math.min(r, this.undo[i][1]); this.undo[i][1] -= x; r -= x; if (!this.undo[i][1]) this.undo.splice(i, 1); }
    sfxChip(); this.aggiorna();
  },
  raddoppia() {
    if (!this.libero() || !somma(this.bets)) return;
    if (Object.values(this.bets).some(v => v * 2 > run.tavolo * BP_MAX)) { sfxError(); this.msg('Raddoppio oltre il massimo per puntata.', 'lose'); return; }
    if (somma(this.bets) * 2 > balance) { sfxError(); this.msg('Lo stack non basta.', 'lose'); return; }
    Object.keys(this.bets).forEach(k => { this.undo.push([k, this.bets[k]]); this.bets[k] *= 2; }); sfxChip(); this.aggiorna();
  },
  pulisci() { if (!this.libero() || !somma(this.bets)) return; this.azzera(); sfxChip(); this.aggiorna(); },

  /* ── corsa ── */
  principale() {
    if (this.fase === 'esito') return { html: 'Altra corsa', disabled: !run };
    return { html: 'Via!', disabled: !run || !somma(this.bets) || somma(this.bets) > balance };
  },
  giocaManuale() { if (this.fase === 'esito') { this.nuova(); this.msg(''); this.aggiorna(); return; } this.corri(); },
  async corri() {
    if (!this.libero()) return;
    const bets = Object.assign({}, this.bets), tot = somma(bets), C = this.corsa;
    if (!tot || tot > balance) { sfxError(); return; }
    // paga, estrae l'arrivo e salva subito
    startMusic(); balance -= tot; contaGiocata();
    const st = stats, ord = arrivo(C.p), presi = pagate(ord).filter(k => bets[k]);
    let vinto = 0, top = 0; presi.forEach(k => { vinto += Math.floor(bets[k] * C.Q[k] + 1e-6); top = Math.max(top, C.Q[k]); });
    balance += vinto; this.ultima = vinto - tot;
    st.bpPartite = (st.bpPartite || 0) + 1; if (vinto > tot) st.bpVinte = (st.bpVinte || 0) + 1;
    st.bpVincitaMax = Math.max(st.bpVincitaMax || 0, vinto); st.bpMoltMax = Math.max(st.bpMoltMax || 0, top);
    memScrivi();
    this.busy = true; this.fase = 'corsa'; this.nascosto = vinto;
    // distacchi in metri: ogni tanto al fotofinish
    const foto = caso() < BP_FOTO, dist = []; let d = 0; ord.forEach((i, k) => { if (k) d += k === 1 ? (foto ? .16 + caso() * .22 : .6 + caso() * 2.6) : .4 + caso() * 2.4; dist[i] = d; });
    const u = ord[5], scena = C.cani[u].scena && caso() < .55 ? { i: u, tipo: C.cani[u].scena, t: 6.9 + caso() * .6 } : null;
    const eventi = imprevisti(ord, scena);
    // chi ha avuto un guaio e non è sul podio arriva più staccato (e con lui chi gli sta dietro)
    eventi.forEach(e => { if (!e.bene && e.posto > 1) { const x = 1.5 + caso() * 3.5; for (let k = e.posto; k < 6; k++) dist[ord[k]] += x; } });
    this.msg(''); this.aggiorna(); document.getElementById('balance-display').textContent = ggb(balance - vinto);
    if (this.scena && !this.$('.bp-palco').classList.contains('senza')) {
      this.$('.og').classList.add('corre'); ['.bp-classifica', '.bp-metri', '.bp-salta'].forEach(s => { this.$(s).hidden = false; }); this.$('.bp-nome').hidden = true;
      this.classifica([0, 1, 2, 3, 4, 5], 0); this.el.scrollTop = 0;
      const mie = {}; Object.keys(bets).forEach(k => k.slice(1).split('').forEach(i => { mie[i] = true; }));
      this.mie = mie;
      await new Promise(ok => this.scena.corri({ ord, dist, foto, scena, eventi, puntati: mie, fine: ok }));
    } else await ogAttesa(900);
    this.busy = false; if (!run) return;
    this.fase = 'esito'; if (giri) { volume(giri.galoppo, 0); setTimeout(zitti, 2600); }
    this.$('.og').classList.remove('corre'); this.$('.og').classList.add('arrivo'); ['.bp-classifica', '.bp-metri', '.bp-salta', '.bp-foto'].forEach(s => { this.$(s).hidden = true; });
    const nomeP = k => k[0] === 'v' ? C.cani[k[1]].nome + ' vincente' : k[0] === 'p' ? C.cani[k[1]].nome + ' piazzato' : C.cani[k[1]].nome + ' e ' + C.cani[k[2]].nome;
    const e = this.$('.bp-esito');
    e.innerHTML = `<ol>${ord.map(i => `<li class="${bets['v' + i] || bets['p' + i] ? 'mio' : ''}">${num(i)}<b>${C.cani[i].nome}</b></li>`).join('')}</ol>` +
      (presi.length ? `<ul>${presi.map(k => `<li><span>${nomeP(k)} <i>${qt(C.Q[k])}</i></span><b>${ggb(Math.floor(bets[k] * C.Q[k] + 1e-6))}</b></li>`).join('')}</ul>` : '') +
      `<button type="button" class="btn og-gioca bp-altra" onclick="ORIGINALI.pani.gioca()">Altra corsa</button>`;
    e.hidden = false;
    const g = vinto - tot, nome = '<b>' + C.cani[ord[0]].nome + '</b>';
    this.mostra(tot, vinto, 'Vince ' + nome + (g > 0 ? ': +' + ggb(g) : g < 0 ? ': −' + ggb(-g) : '.'));
  },
  salta() { if (this.fase === 'corsa' && this.scena) this.scena.salta(); },
  classifica(o, u) {
    const l = this.$('.bp-classifica'), C = this.corsa;
    if (l.childElementCount !== 6 || this.firma !== C) { this.firma = C; l.innerHTML = C.cani.map((c, i) => `<li data-i="${i}">${num(i)}<b>${c.nome}</b></li>`).join(''); }
    [...l.children].forEach(e => { e.style.transform = 'translateY(' + o.indexOf(+e.dataset.i) * 100 + '%)'; e.classList.toggle('mio', !!(this.mie && this.mie[e.dataset.i])); });
    this.$('.bp-metri i').style.transform = 'scaleX(' + u + ')';
  },

  disegna(fermo) {
    this.$('.og').classList.toggle('punta', this.fase === 'bet');
    const tot = somma(this.bets), si = this.libero();
    this.$$('.bp-q').forEach(b => { const v = this.bets[b.dataset.k] || 0; b.classList.toggle('on', !!v); b.lastChild.textContent = v ? chipBreve(v) : ''; b.disabled = !si; });
    this.$('.bp-tot').innerHTML = tot ? 'In gioco <b>' + ggb(tot) + '</b>' : '';
    this.$('.bp-ann').disabled = !si || !this.undo.length; this.$('.bp-x2').disabled = this.$('.bp-pul').disabled = !si || !tot;
  },
  tasto(k, e) {
    if (e.repeat) return false;
    const n = /^Digit([1-6])$/.exec(e.code || '') || /^Numpad([1-6])$/.exec(e.code || '');
    if (n) { this.punta((e.shiftKey ? 'p' : 'v') + (n[1] - 1)); return true; }
    const f = { u: () => this.annulla(), x: () => this.raddoppia(), delete: () => this.pulisci(), backspace: () => this.pulisci(), escape: () => this.salta() }[k];
    if (f) { f(); return true; } return false;
  },
});
ogRegistra(BP);
})();
