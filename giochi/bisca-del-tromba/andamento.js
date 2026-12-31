/* ════════════════════════════════════════════════════════════════
   ANDAMENTO: la scheda di 👤 Utente col grafico della run (tutto il
   buy-in, oppure un gioco alla volta).
   - I totali stanno nelle stats dell'account, solo numeri, quindi vanno
     online senza regole nuove: ad_<gioco>_n giocate, _v vinto, _p perso.
     adRun = quale run, adPart = buy-in, adBase = netto di prima che ci
     fosse il grafico, adUlt = ultimo gioco, adFine = run chiusa.
   - La curva sta solo nel browser (biscaAndamento.v1). Se giochi da un
     altro dispositivo, quello che manca entra come un punto solo.
   andSegna(gioco, inAria) va chiamata a giocata pagata, prima di memScrivi:
   il netto lo ricava dallo stack, quindi i conti tornano sempre.
   inAria = soldi usciti dallo stack ma ancora in gioco.
   Un gioco nuovo va aggiunto IN FONDO ad AND_IDS.
════════════════════════════════════════════════════════════════ */
const AND_KEY = 'biscaAndamento.v1', AND_MAX = 3000;
const AND_IDS = ['blackjack', 'roulette', 'slot', 'plinko', 'portiere', 'mine', 'hilo', 'dado', 'torre', 'talpe', 'keno', 'ttime', 'poker', 'colombo', 'pani'];
const AND_FISSI = { blackjack: ['🃏', 'Blackjack'], roulette: ['🎡', 'Roulette'], slot: ['🎰', 'Cinquegirelli'], plinko: ['🔻', 'Plinko'], portiere: ['🧤', 'Il Portiere'], mine: ['💣', 'Mine'] };
const AND = { serie: { id: 0, p: [] }, velo: null, scheda: 'andamento', scelto: '', dito: -1 };   // p = [[indice in AND_IDS, netto], ...]

function andNome(g) { return AND_FISSI[g] || (ORIGINALI[g] ? [ORIGINALI[g].icona, ORIGINALI[g].titolo] : ['🎲', g]); }
function andVal(g, k) { return Number(stats['ad_' + g + '_' + k]) || 0; }
function andNetto(g) { return andVal(g, 'v') - andVal(g, 'p'); }
function andTotale() { return AND_IDS.reduce((s, g) => s + andNetto(g), Number(stats.adBase) || 0); }

/* ── dati ── */
function andNuova(base) {
  Object.keys(stats).forEach(k => { if (k.startsWith('ad_')) stats[k] = 0; });
  stats.adRun = Date.now(); stats.adPart = run.partenza; stats.adBase = base || 0; stats.adUlt = 0; stats.adFine = 0;
  AND.serie = { id: stats.adRun, p: [] }; AND.velo = null; AND.scelto = '';
  andScrivi();
}
function andGiocata() {
  if (!AND_IDS.includes(gioco)) return;
  stats['ad_' + gioco + '_n'] = andVal(gioco, 'n') + 1;
  stats.adUlt = AND_IDS.indexOf(gioco) + 1;
}
// soloSeCambia: niente punto se il netto è zero. Restituisce il netto segnato
function andSegna(g, inAria, soloSeCambia) {
  if (!run || !stats.adRun) return 0;
  const d = balance + (inAria || 0) - stats.adPart - andTotale();
  if (!d && soloSeCambia) return 0;
  const k = 'ad_' + g + (d < 0 ? '_p' : '_v');
  stats[k] = (stats[k] || 0) + Math.abs(d);
  andPunto(g, d);
  andScrivi(); andAggiorna();
  return d;
}
// come andSegna, ma l'esito resta coperto finché l'animazione non è finita (andSvela)
function andSegnaCoperta(g) { AND.velo = { g, d: 0 }; AND.velo.d = andSegna(g); }
function andSvela() { if (AND.velo) { AND.velo = null; andAggiorna(); } }
function andPunto(g, d) {
  const p = AND.serie.p;
  p.push([AND_IDS.indexOf(g), d]);
  if (p.length <= AND_MAX) return;
  const out = [];   // run lunghissima: i punti vicini dello stesso gioco si uniscono a due a due
  for (let i = 0; i < p.length; i++) {
    if (i + 1 < p.length && p[i][0] === p[i + 1][0]) { out.push([p[i][0], p[i][1] + p[i + 1][1]]); i++; } else out.push(p[i]);
  }
  AND.serie.p = out;
}
function andLeggi() { try { return JSON.parse(localStorage.getItem(AND_KEY)) || {}; } catch (e) { return {}; } }
function andScrivi() {
  if (!playerName) return;
  try { const m = andLeggi(); m[chiaveNome(playerName)] = AND.serie; localStorage.setItem(AND_KEY, JSON.stringify(m)); } catch (e) {}
}
// all'ingresso (applicaAccount): inAria = serie di rigori o torneo ancora aperti
function andCarica(inAria) {
  AND.velo = null; AND.scelto = '';
  if (run && (!stats.adRun || stats.adFine || stats.adPart !== run.partenza)) { andNuova(balance + inAria - run.partenza); return; }
  if (!stats.adRun) { AND.serie = { id: 0, p: [] }; return; }
  const s = andLeggi()[chiaveNome(playerName)];
  AND.serie = s && s.id === stats.adRun && Array.isArray(s.p) ? s : { id: stats.adRun, p: [] };
  // giocata interrotta chiudendo la pagina: va sull'ultimo gioco
  if (run) andSegna(AND_IDS[stats.adUlt - 1] || 'blackjack', inAria, true);
  // giocate fatte su un altro dispositivo: qui la curva non c'è, si recupera il netto
  const visto = {};
  AND.serie.p.forEach(([i, d]) => { visto[i] = (visto[i] || 0) + d; });
  AND_IDS.forEach((g, i) => { const d = andNetto(g) - (visto[i] || 0); if (d) andPunto(g, d); });
  andScrivi();
}

/* ── vista ── */
const andSegno = n => (n > 0 ? '+' : n < 0 ? '−' : '') + numero(Math.abs(n));
const andClasse = n => n > 0 ? 'su' : n < 0 ? 'giu' : '';
function andScheda(s) {
  AND.scheda = s;
  document.querySelectorAll('#stats-tabs [role=tab]').forEach(b => {
    const si = b.dataset.scheda === s;
    b.setAttribute('aria-selected', si); b.tabIndex = si ? 0 : -1;
    document.getElementById('scheda-' + b.dataset.scheda).hidden = !si;
  });
  andAggiorna();
}
// curva di un gioco ('' = tutta la run): [{ g, d, tot }], parte dal punto zero
function andCurva(g) {
  let p = AND.serie.p;
  if (AND.velo && p.length) p = p.slice(0, -1);
  let tot = g ? 0 : Number(stats.adBase) || 0;
  const out = [{ g: '', d: 0, tot }];
  p.forEach(([i, d]) => { if (!g || AND_IDS[i] === g) { tot += d; out.push({ g: AND_IDS[i], d, tot }); } });
  return out;
}
function andSomme(g) {
  const r = { n: 0, v: 0, p: 0 };
  (g ? [g] : AND_IDS).forEach(x => { r.n += andVal(x, 'n'); r.v += andVal(x, 'v'); r.p += andVal(x, 'p'); });
  const v = AND.velo;
  if (v && (!g || g === v.g)) { if (v.d > 0) r.v -= v.d; else r.p += v.d; }
  r.netto = r.v - r.p + (g ? 0 : Number(stats.adBase) || 0);
  return r;
}
let _andN = 0;
// verde sopra lo zero, rosso sotto: la stessa linea disegnata due volte e tagliata sullo zero
function andDisegna(c, L, H, sopra, sotto, spess) {
  const max = Math.max(0, ...c.map(x => x.tot)), min = Math.min(0, ...c.map(x => x.tot)), giro = max - min || 1;
  const x = i => c.length > 1 ? 2 + i * (L - 8) / (c.length - 1) : 2;
  const y = v => max === min ? H / 2 : sopra + (max - v) / giro * (H - sopra - sotto);
  const y0 = y(0), linea = c.map((p, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.tot).toFixed(1)).join('');
  const area = linea + `L${x(c.length - 1).toFixed(1)} ${y0}L${x(0)} ${y0}Z`, id = 'and' + (++_andN);
  const meta = (cl, da, h) => `<clipPath id="${id + cl}"><rect x="0" y="${da}" width="${L}" height="${Math.max(0, h)}"/></clipPath>` +
    `<g class="${cl}" clip-path="url(#${id + cl})"><path class="and-area" d="${area}"/><path class="and-linea" d="${linea}" stroke-width="${spess}"/></g>`;
  return { x, y, y0, max, min, svg: `<line class="and-zero" x1="0" x2="${L}" y1="${y0}" y2="${y0}"/>` + (c.length > 1 ? meta('su', 0, y0) + meta('giu', y0, H - y0) : '') };
}
function andAggiorna() {
  if (AND.scheda !== 'andamento' || !document.getElementById('stats-modal').classList.contains('show')) return;
  const box = document.getElementById('scheda-andamento');
  const giochi = [...new Set(andCurva('').slice(1).map(p => p.g))];   // in ordine di quando li hai giocati
  if (!giochi.includes(AND.scelto)) AND.scelto = '';
  const s = andSomme(AND.scelto), n = AND.scelto && andNome(AND.scelto);
  if (!box.firstChild) {
    box.innerHTML = '<div class="and-testa"></div><div class="and-grafico" tabindex="0" role="img"><svg></svg><div class="and-tip" hidden><b></b><span></span></div></div><div class="and-lista"></div>';
    const gr = box.querySelector('.and-grafico');
    gr.addEventListener('pointermove', e => andPunta(Math.round((e.clientX - gr.getBoundingClientRect().left - 2) / (gr.clientWidth - 8) * (AND.vista.c.length - 1))));
    gr.addEventListener('pointerdown', e => andPunta(Math.round((e.clientX - gr.getBoundingClientRect().left - 2) / (gr.clientWidth - 8) * (AND.vista.c.length - 1))));
    gr.addEventListener('pointerleave', () => andPunta(-1));
    gr.addEventListener('blur', () => andPunta(-1));
    gr.addEventListener('keydown', e => {
      const v = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (v) { e.preventDefault(); andPunta(Math.max(0, (AND.dito < 0 ? AND.vista.c.length - (v < 0 ? 0 : 1) : AND.dito) + v)); }
    });
    box.querySelector('.and-lista').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { AND.scelto = b.dataset.g; AND.dito = -1; andAggiorna(); } });
  }
  box.querySelector('.and-testa').innerHTML =
    `<div><small>${n ? n[0] + ' ' + n[1] : stats.adPart ? 'Buy-in ' + ggb(stats.adPart) : 'Nessun buy-in'}</small><b class="and-netto ${andClasse(s.netto)}">${andSegno(s.netto)} \uE000</b></div>` +
    `<dl><div><dt>Giocate</dt><dd>${numero(s.n)}</dd></div><div><dt>Vinto</dt><dd>${numero(s.v)}</dd></div><div><dt>Perso</dt><dd>${numero(s.p)}</dd></div></dl>`;
  // grafico grande
  const gr = box.querySelector('.and-grafico'), L = gr.clientWidth, H = gr.clientHeight, c = andCurva(AND.scelto), svg = gr.querySelector('svg');
  const v = andDisegna(c, L, H, 22, 22, 2);
  const eti = (val, yy) => `<text x="6" y="${yy}">${andSegno(val) || '0'}</text>`;
  svg.setAttribute('viewBox', `0 0 ${L} ${H}`);
  svg.innerHTML = v.svg + (v.max > 0 ? eti(v.max, 14) : '') + (v.min < 0 ? eti(v.min, H - 7) : '') + '<g class="and-mira"></g>';
  gr.setAttribute('aria-label', (n ? n[1] : 'Tutta la run') + ': ' + andSegno(s.netto));
  AND.vista = Object.assign(v, { c, L, H });
  andPunta(Math.min(AND.dito, c.length - 1));
  // una riga per la run e una per ogni gioco
  const lista = box.querySelector('.and-lista'), fuoco = lista.contains(document.activeElement) ? document.activeElement.dataset.g : null;
  lista.innerHTML = !giochi.length ? '' : [''].concat(giochi).map(g => {
    const r = andSomme(g), t = g ? andNome(g) : ['💰', 'Tutta la run'];
    return `<button type="button" data-g="${g}" aria-pressed="${g === AND.scelto}"><i>${t[0]}</i><span><b>${t[1]}</b><small>+${numero(r.v)} · −${numero(r.p)}</small></span>` +
      `<svg viewBox="0 0 90 30" aria-hidden="true">${andDisegna(andCurva(g), 90, 30, 3, 3, 1.5).svg}</svg><em class="${andClasse(r.netto)}">${andSegno(r.netto)}</em></button>`;
  }).join('');
  if (fuoco !== null) { const b = [...lista.children].find(x => x.dataset.g === fuoco); if (b) b.focus({ preventScroll: true }); }
}
function andPunta(i) {
  const v = AND.vista, gr = document.querySelector('.and-grafico');
  if (!v || !gr) return;
  const tip = gr.querySelector('.and-tip'), mira = gr.querySelector('.and-mira');
  AND.dito = i < 0 || v.c.length < 2 ? -1 : Math.min(i, v.c.length - 1);
  tip.hidden = AND.dito < 0;
  if (AND.dito < 0) { mira.innerHTML = ''; return; }
  const p = v.c[AND.dito], x = v.x(AND.dito), y = v.y(p.tot);
  mira.innerHTML = `<line x1="${x}" x2="${x}" y1="0" y2="${v.H}"/><circle class="${andClasse(p.tot)}" cx="${x}" cy="${y}" r="5"/>`;
  tip.querySelector('b').textContent = andSegno(p.tot) || '0';
  tip.querySelector('span').textContent = p.g ? andNome(p.g)[1] + ' ' + (andSegno(p.d) || '0') : 'Buy-in';
  tip.style.left = Math.max(0, Math.min(v.L - tip.offsetWidth, x + (x > v.L / 2 ? -tip.offsetWidth - 12 : 12))) + 'px';
  tip.style.top = Math.max(4, Math.min(v.H - tip.offsetHeight - 4, y - tip.offsetHeight / 2)) + 'px';
}
document.getElementById('stats-tabs').addEventListener('click', e => { const b = e.target.closest('[role=tab]'); if (b) andScheda(b.dataset.scheda); });
document.getElementById('stats-tabs').addEventListener('keydown', e => {
  const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key], t = [...e.currentTarget.children];
  if (!d) return;
  e.preventDefault();
  const b = t[(t.findIndex(x => x.dataset.scheda === AND.scheda) + d + t.length) % t.length];
  andScheda(b.dataset.scheda); b.focus();
});
window.addEventListener('resize', andAggiorna);
