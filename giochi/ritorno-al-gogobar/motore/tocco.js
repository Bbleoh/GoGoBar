/* ════════════════════════════════════════════════════════════════
   I COMANDI TOUCH (telefono, tablet; utente, 2026-12-03: "add touch controls, so that it is playable on smartphone").
   La croce a sinistra; a destra i pulsanti con le lettere del pad, così ogni scritta del gioco ("A: OK", la X sotto
   l'arepa nell'HUD, i cartelli del tutorial) vale anche qui: A salto, B capriola / dash-ombra, X arepa, Y flash (X e Y
   compaiono quando l'oggetto è trovato, e come le caselle dell'HUD si scuriscono finché si ricaricano); la pausa in alto.
   Disegnati a pixel come il gioco, ciascuno sulla sua tela piccola ingrandita senza sfumare.
   I tocchi li legge la finestra: più dita insieme; il dito può scivolare da un pulsante all'altro (da A a B: salto poi
   dash) e sulla croce conta dove sta rispetto al centro (le diagonali servono in moto: gas e cambio di corsia). Giù e
   su vogliono il pollice deciso sul loro braccio, perché giù in aria è il tuffo e su davanti a una panchina ci si siede.
   Un tocco sullo schermo fuori dai pulsanti preme 'tocco': va avanti nelle schede, nei dialoghi e alla fine del livello.
   Il primo tocco chiede lo schermo intero e l'orizzontale, dove il browser lo permette (Android; l'iPhone no).
     creaTocco({ input, tela, icone, adatta }) → { aggiorna(stato) }   (adatta: ridimensiona la tela del gioco, motore/schermo.js)
       icone: { arepa, flash, giacca } (tele degli oggetti dell'HUD)
       stato (a ogni fotogramma): { visibile, pausa, arepa, flash, giacca, attesa: { arepa, flash, dash } (0..1: quanto manca) }
════════════════════════════════════════════════════════════════ */
import { scrivi } from '../arte/scena.js';
import { COMANDI, cambiaComandi, quandoCambianoComandi } from './comandi.js';
import { tr, quandoCambia } from './lingua.js';

// le misure, in pixel dei comandi (ingranditi di `s` px della pagina)
const CROCE = 51, BRACCIO = 17;                         // la croce: 51 di lato, bracci larghi 17 (dispari: le frecce stanno nel mezzo)
const BOTTONI = [                                       // attorno al centro del grappolo, come sul pad
  { id: 'A', azione: 'salto', dx: 0, dy: 21, r: 15 },
  { id: 'B', azione: 'dash', dx: 23, dy: 0, r: 12 },
  { id: 'X', azione: 'arepa', dx: -23, dy: 0, r: 12 },
  { id: 'Y', azione: 'flash', dx: 0, dy: -21, r: 12 },
];
const PAUSA = { w: 18, h: 16 };
const LETTERE = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
};
const GRAPPOLO = { sx: 35, dx: 35, su: 33, giu: 37 };   // quanto si allarga il grappolo attorno al suo centro (+ il fianco)

// i colori: quelli dell'HUD, mezzi trasparenti (il gioco si vede sotto)
const C = {
  corpo: 'rgba(46,40,64,0.58)', fianco: 'rgba(20,14,30,0.62)', bordo: 'rgba(233,226,208,0.55)', luce: 'rgba(255,250,235,0.7)',
  segno: 'rgba(240,234,218,0.92)', premuto: 'rgba(228,179,60,0.9)', premutoLuce: 'rgba(255,230,140,0.95)', segnoPremuto: '#1b1426',
  carica: 'rgba(110,100,140,0.55)',
};

export function creaTocco({ input, tela, icone = {}, adatta = () => {} }) {
  const radice = document.createElement('div');
  radice.id = 'comandi'; radice.setAttribute('aria-hidden', 'true');
  document.body.appendChild(radice);
  const nuovaTela = (w, h) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.className = 'comando';
    radice.appendChild(c); return c;
  };
  const croce = { tela: nuovaTela(CROCE, CROCE + 2), x: 0, y: 0, su: false, giu: false, sinistra: false, destra: false, chiave: '' };
  const bottoni = BOTTONI.map((b) => ({ ...b, tela: nuovaTela(b.r * 2, b.r * 2 + 2), x: 0, y: 0, visibile: true, premuto: false, chiave: '' }));
  const pausa = { tela: nuovaTela(PAUSA.w, PAUSA.h + 2), x: 0, y: 0, premuto: false, chiave: '' };
  pausa.tela.classList.add('tasto-pausa');                     // (in pausa resta solo lei)
  const gira = { tela: nuovaTela(1, 7), chiave: '' };         // in verticale: "gira il telefono"
  let s = 2, W = 0, H = 0, verticale = false, acceso = false, inPausa = false;

  /* ── dove stanno: in basso agli angoli (in verticale sotto il gioco), la pausa in alto a sinistra ── */
  const sonda = document.createElement('div');
  sonda.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  document.body.appendChild(sonda);
  function disponi() {
    W = innerWidth; H = innerHeight; verticale = H > W;
    document.body.classList.toggle('verticale', verticale);
    const cs = getComputedStyle(sonda), bordo = (k) => parseFloat(cs[k]) || 0;
    const sL = bordo('paddingLeft'), sR = bordo('paddingRight'), sT = bordo('paddingTop'), sB = bordo('paddingBottom');
    // la grandezza: in proporzione allo schermo (il lato corto; utente, 2026-12-03: "50% bigger, scale with the screen
    // size"): in orizzontale la croce è ~46% dell'altezza (il salto ~105 px su un telefono), sul tablet cresce con lui.
    // Deve starci: in verticale croce e pulsanti uno accanto all'altro nella larghezza, in orizzontale il grappolo
    // nell'altezza. Sugli schermi fitti (telefoni, tablet) la misura esatta; sotto i 2 pixel per punto, a pixel interi
    // (lì un pixel diseguale si vedrebbe)
    const dpr = window.devicePixelRatio || 1, largo = CROCE + GRAPPOLO.sx + GRAPPOLO.dx, altoG = GRAPPOLO.su + GRAPPOLO.giu + 2;
    s = verticale ? Math.min(W / 100, (W - 32) / (largo + 6)) : Math.min(H / 113, (H * 0.8) / altoG, (W * 0.6) / largo);
    if (dpr < 2) s = Math.max(1, Math.floor(s * dpr)) / dpr;
    const m = Math.max(8, Math.round(3 * s));
    const piede = verticale ? Math.max(m, H * 0.06) : m;      // in verticale un po' più su (il bordo in basso è dei gesti)
    croce.x = sL + m + (CROCE / 2) * s; croce.y = H - sB - piede - (CROCE / 2 + 2) * s;
    const gx = W - sR - m - GRAPPOLO.dx * s, gy = H - sB - piede - GRAPPOLO.giu * s;
    for (const b of bottoni) { b.x = gx + b.dx * s; b.y = gy + b.dy * s; }
    // la pausa: in alto a sinistra; in verticale in mezzo, sopra i comandi (come lo Start), perché in alto c'è il gioco
    const alti = Math.min(croce.y - (CROCE / 2) * s, gy - GRAPPOLO.su * s);
    if (verticale) { pausa.x = W / 2 - (PAUSA.w / 2) * s; pausa.y = alti - (PAUSA.h + 2) * s - 14; }
    else { pausa.x = sL + m; pausa.y = sT + m; }
    metti(croce.tela, croce.x - (CROCE / 2) * s, croce.y - (CROCE / 2) * s);
    for (const b of bottoni) metti(b.tela, b.x - b.r * s, b.y - b.r * s);
    metti(pausa.tela, pausa.x, pausa.y);
    // "gira il telefono": a metà tra il gioco e i comandi
    const r = tela.getBoundingClientRect(), alto = verticale ? pausa.y : alti;
    gira.y = (r.bottom + alto) / 2; gira.chiave = '';
    gira.tela.style.display = verticale && alto - r.bottom > 40 ? '' : 'none';
  }
  function metti(c, x, y) {
    c.style.left = Math.round(x * 100) / 100 + 'px'; c.style.top = Math.round(y * 100) / 100 + 'px';
    c.style.width = c.width * s + 'px'; c.style.height = c.height * s + 'px';
  }
  addEventListener('resize', disponi);
  addEventListener('orientationchange', () => setTimeout(disponi, 200));
  if (window.visualViewport) visualViewport.addEventListener('resize', disponi);

  /* ── i disegni, a pixel ── */
  const px = (c, x, y, col, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  // le lettere dei pulsanti: 5×7, più piene del micro font; con un'ombra sotto (si leggono sopra il gioco)
  function lettera(c, t, cx, cy, col, k) {
    const g = LETTERE[t], w = 5 * k, h = 7 * k, x0 = Math.round(cx - w / 2), y0 = Math.round(cy - h / 2);
    for (const [cc, oy] of [['rgba(20,14,30,0.55)', k], [col, 0]]) {
      for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) if (g[j][i] === '#') px(c, x0 + i * k, y0 + j * k + oy, cc, k, k);
    }
  }
  // un pulsante tondo con il fianco sotto (premuto, scende e il fianco sparisce); att: 0..1 quanto manca alla carica
  function disegnaBottone(b, icona, att) {
    const c = b.tela.getContext('2d'), r = b.r, giu = b.premuto ? 2 : 0;
    c.clearRect(0, 0, b.tela.width, b.tela.height);
    const dentro = (x, y, oy) => Math.hypot(x + 0.5 - r, y + 0.5 - r - oy) <= r - 0.2;
    for (let y = 0; y < b.tela.height; y++) for (let x = 0; x < b.tela.width; x++) {
      if (dentro(x, y, giu)) {
        const bordo = !dentro(x - 1, y, giu) || !dentro(x + 1, y, giu) || !dentro(x, y - 1, giu) || !dentro(x, y + 1, giu);
        const alto = y - giu < r - 2 && x < r + 1;
        px(c, x, y, bordo ? (alto ? (b.premuto ? C.premutoLuce : C.luce) : C.bordo) : b.premuto ? C.premuto : C.corpo);
      } else if (!b.premuto && dentro(x, y, 2)) px(c, x, y, C.fianco);       // il fianco: la profondità, come le cose del gioco
    }
    // la ricarica: il tondo si riempie dal basso (come la casella dell'HUD)
    if (att > 0) {
      const pieno = Math.round((r * 2 - 4) * (1 - att));
      for (let y = r * 2 - 2 - pieno; y < r * 2 - 2; y++) for (let x = 2; x < r * 2 - 2; x++) if (dentro(x, y, giu) && dentro(x - 1, y, giu) && dentro(x + 1, y, giu)) px(c, x, y, C.carica);
    }
    const col = b.premuto ? C.segnoPremuto : C.segno;
    if (icona) {                                                // l'oggetto in alto, la lettera piccola sotto (dentro al tondo)
      c.globalAlpha = att > 0 ? 0.4 : 1;
      c.imageSmoothingEnabled = false; c.drawImage(icona, Math.round(r - icona.width / 2), Math.round(r - 3 - icona.height / 2) + giu);
      c.globalAlpha = 1;
      lettera(c, b.id, r, r + 6 + giu, col, 1);
    } else lettera(c, b.id, r, r + giu, col, 2);
  }
  function disegnaCroce() {
    const c = croce.tela.getContext('2d'), n = CROCE, a = (n - BRACCIO) / 2, b = a + BRACCIO;
    c.clearRect(0, 0, n, n + 2);
    // il braccio di (x, y): quale freccia
    const braccio = (x, y) => (y < a ? 'su' : y >= b ? 'giu' : x < a ? 'sinistra' : x >= b ? 'destra' : null);
    const inCroce = (x, y) => x >= 0 && y >= 0 && x < n && y < n && ((x >= a && x < b) || (y >= a && y < b))
      && !((x === 0 || x === n - 1) && (y === a || y === b - 1)) && !((y === 0 || y === n - 1) && (x === a || x === b - 1));   // gli spigoli smussati
    for (let y = 0; y < n + 2; y++) for (let x = 0; x < n; x++) {
      if (inCroce(x, y)) {
        const k = braccio(x, y), su = k && croce[k];
        const bordo = !inCroce(x - 1, y) || !inCroce(x + 1, y) || !inCroce(x, y - 1) || !inCroce(x, y + 1);
        const alto = !inCroce(x, y - 1) || !inCroce(x - 1, y);
        px(c, x, y, bordo ? (alto ? (su ? C.premutoLuce : C.luce) : C.bordo) : su ? C.premuto : C.corpo);
      } else if (inCroce(x, y - 2)) px(c, x, y, C.fianco);
    }
    // il centro: una conca
    const m = (n - 1) / 2;
    for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (Math.hypot(x, y) < 3.3) px(c, m + x, m + y, 'rgba(20,14,30,0.35)');
    // le frecce: triangoli pieni a metà di ogni braccio, la punta verso fuori (vx, vy)
    const freccia = (k, cx, cy, vx, vy) => {
      const col = croce[k] ? C.segnoPremuto : C.segno;
      for (let i = 0; i < 4; i++) for (let j = -i; j <= i; j++) px(c, cx + vx * (2 - i) + Math.abs(vy) * j, cy + vy * (2 - i) + Math.abs(vx) * j, col);
    };
    const q = Math.floor(a / 2) + 1;
    freccia('su', m, q, 0, -1); freccia('giu', m, n - 1 - q, 0, 1); freccia('sinistra', q, m, -1, 0); freccia('destra', n - 1 - q, m, 1, 0);
  }
  function disegnaPausa() {
    const c = pausa.tela.getContext('2d'), w = PAUSA.w, h = PAUSA.h, giu = pausa.premuto ? 2 : 0;
    c.clearRect(0, 0, w, h + 2);
    const dentro = (x, y, oy) => x >= 0 && x < w && y - oy >= 0 && y - oy < h && !((x === 0 || x === w - 1) && (y - oy === 0 || y - oy === h - 1));
    for (let y = 0; y < h + 2; y++) for (let x = 0; x < w; x++) {
      if (dentro(x, y, giu)) {
        const bordo = !dentro(x - 1, y, giu) || !dentro(x + 1, y, giu) || !dentro(x, y - 1, giu) || !dentro(x, y + 1, giu);
        px(c, x, y, bordo ? (y - giu < 2 || x < 1 ? C.luce : C.bordo) : pausa.premuto || inPausa ? C.premuto : C.corpo);
      } else if (!pausa.premuto && dentro(x, y, 2)) px(c, x, y, C.fianco);
    }
    const col = pausa.premuto || inPausa ? C.segnoPremuto : C.segno;
    px(c, 6, 4 + giu, col, 2, 8); px(c, 10, 4 + giu, col, 2, 8);
  }
  function disegnaGira() {
    const t = tr('GIRA IL TELEFONO: SI GIOCA IN ORIZZONTALE', 'GIRA EL TELEFONO: SE JUEGA EN HORIZONTAL');
    const c = gira.tela; c.width = t.length * 4 + 8; c.height = 7;
    const x = c.getContext('2d'); x.clearRect(0, 0, c.width, 7);
    scrivi(x, t, 8, 1, 'rgba(233,226,208,0.75)');
    // il telefono che gira: un rettangolino storto
    px(x, 1, 1, 'rgba(228,179,60,0.9)', 5, 3); px(x, 2, 4, 'rgba(228,179,60,0.6)', 3, 1);
    const k = Math.max(1, Math.round(s * 0.75 * (window.devicePixelRatio || 1))) / (window.devicePixelRatio || 1);
    c.style.width = c.width * k + 'px'; c.style.height = 7 * k + 'px';
    c.style.left = Math.round(W / 2 - (c.width * k) / 2) + 'px'; c.style.top = Math.round(gira.y - 3.5 * k) + 'px';
  }

  /* ── le dita ── */
  const dita = new Map();                                       // pointerId → { cosa: 'croce'|'bottone'|'pausa'|'schermo', b }
  const visibili = () => bottoni.filter((b) => b.visibile);
  function bottoneVicino(x, y, limite) {
    let meglio = null, dm = limite;
    for (const b of visibili()) { const d = Math.hypot(x - b.x, y - b.y) / (b.r * s); if (d < dm) { dm = d; meglio = b; } }
    return meglio;
  }
  const nellaCroce = (x, y) => {
    const R = (CROCE / 2) * s, dx = x - croce.x, dy = y - croce.y;
    return dx < R * 1.6 && dy > -R * 1.7 && x < W * 0.5 && Math.hypot(dx, dy) < R * 2.4;
  };
  const sullaPausa = (x, y) => x >= pausa.x - 8 && x < pausa.x + (PAUSA.w * s) + 8 && y >= pausa.y - 8 && y < pausa.y + (PAUSA.h * s) + 8;
  // la croce: le direzioni dal centro (orizzontale fino a 62°, verticale da 32° e solo oltre metà del braccio)
  function direzioni() {
    const d = { su: false, giu: false, sinistra: false, destra: false };
    for (const t of dita.values()) {
      if (t.cosa !== 'croce') continue;
      const dx = t.x - croce.x, dy = t.y - croce.y, dist = Math.hypot(dx, dy);
      if (dist < 5 * s) continue;                               // il centro: niente
      const ang = Math.atan2(Math.abs(dy), Math.abs(dx)) * 180 / Math.PI;
      if (ang < 62) d[dx < 0 ? 'sinistra' : 'destra'] = true;
      if (ang > 32 && Math.abs(dy) > (BRACCIO / 2) * s) d[dy < 0 ? 'su' : 'giu'] = true;
    }
    for (const k in d) if (d[k] !== croce[k]) { croce[k] = d[k]; input.tocca(k, d[k]); }
  }
  function premiBottoni() {
    for (const b of bottoni) {
      const giu = [...dita.values()].some((t) => t.cosa === 'bottone' && t.b === b);
      if (giu !== b.premuto) { b.premuto = giu; input.tocca(b.azione, giu); }
    }
    const p = [...dita.values()].some((t) => t.cosa === 'pausa');
    if (p !== pausa.premuto) { pausa.premuto = p; input.tocca('pausa', p); }
  }
  // il dito accende i comandi; il mouse mai. La penna li usa solo se ci sono già (un tablet con la penna), ma non li
  // accende: su un computer la penna di una tavoletta grafica fa da mouse, e lì i comandi touch non devono comparire
  // (utente, 2026-12-03)
  const eDito = (e) => e.pointerType === 'touch' || (e.pointerType === 'pen' && COMANDI === 'tocco');
  let chiestoSchermo = false;
  addEventListener('pointerdown', (e) => {
    if (!eDito(e)) return;
    if (e.pointerType === 'touch') cambiaComandi('tocco');       // (un tocco: i comandi diventano quelli del touch)
    if (!acceso || e.defaultPrevented) return;                   // (preso prima dalla tela: una voce del menu della pausa)
    if (e.target && e.target.closest && e.target.closest('a, button, input')) return;   // i link della pagina e la lingua
    const x = e.clientX, y = e.clientY;
    let t;
    if (sullaPausa(x, y)) t = { cosa: 'pausa' };
    else if (!inPausa) {
      const b = bottoneVicino(x, y, 1.35);
      if (b) t = { cosa: 'bottone', b };
      else if (nellaCroce(x, y)) t = { cosa: 'croce' };
    }
    if (!t) {                                                   // fuori dai pulsanti: un tocco sullo schermo (in pausa no: il menu è della tela)
      if (!inPausa) { dita.set(e.pointerId, { cosa: 'schermo', x, y }); input.tocca('tocco', true); }
      return;
    }
    e.preventDefault();
    t.x = x; t.y = y; dita.set(e.pointerId, t);
    direzioni(); premiBottoni();
  }, { passive: false });
  addEventListener('pointermove', (e) => {
    const t = dita.get(e.pointerId);
    if (!t) return;
    t.x = e.clientX; t.y = e.clientY;
    if (t.cosa === 'croce') direzioni();
    else if (t.cosa === 'bottone') {
      // scivolando: resta sul suo finché non entra bene in un altro (o se ne va lontano)
      const altro = bottoneVicino(t.x, t.y, 1.0);
      if (altro) t.b = altro;                                    // (anche tornando su un pulsante dopo essersene andati)
      else if (t.b && Math.hypot(t.x - t.b.x, t.y - t.b.y) / (t.b.r * s) > 2) t.b = null;
      premiBottoni();
    }
  });
  const lascia = (e) => {
    const t = dita.get(e.pointerId);
    // il primo tocco lasciato (un gesto vero, per il browser): lo schermo intero e l'orizzontale, una volta
    if (eDito(e) && !chiestoSchermo && COMANDI === 'tocco') {
      chiestoSchermo = true;
      const el = document.documentElement;
      if (el.requestFullscreen && !document.fullscreenElement) {
        el.requestFullscreen({ navigationUI: 'hide' })
          .then(() => (screen.orientation && screen.orientation.lock ? screen.orientation.lock('landscape') : null))
          .catch(() => {});
      }
    }
    if (!t) return;
    dita.delete(e.pointerId);
    if (t.cosa === 'schermo') { if (![...dita.values()].some((d) => d.cosa === 'schermo')) input.tocca('tocco', false); return; }
    direzioni(); premiBottoni();
  };
  addEventListener('pointerup', lascia);
  addEventListener('pointercancel', lascia);
  function lasciaTutto() {
    dita.clear(); input.tocca('tocco', false);
    direzioni(); premiBottoni();
  }
  // la finestra perde il fuoco (una chiamata, un'altra app): input dimentica i tasti tenuti, e qui le dita, se no un dito
  // rimasto "giù" non premerebbe più il suo pulsante
  addEventListener('blur', lasciaTutto);
  document.addEventListener('visibilitychange', () => { if (document.hidden) lasciaTutto(); });

  /* ── a ogni fotogramma: cosa si vede, e i disegni che sono cambiati ── */
  function aggiorna(st) {
    const on = COMANDI === 'tocco' && !!st.visibile;
    if (on !== acceso) {
      acceso = on; radice.classList.toggle('acceso', on);
      if (!on) lasciaTutto();
    }
    if (!!st.pausa !== inPausa) {
      inPausa = !!st.pausa; radice.classList.toggle('pausa', inPausa);
      for (const [id, t] of dita) if (t.cosa === 'croce' || t.cosa === 'bottone') dita.delete(id);   // in pausa solo il menu e la pausa
      direzioni(); premiBottoni();
    }
    if (!acceso) return;
    const att = st.attesa || {};
    for (const b of bottoni) {
      const vis = b.azione === 'arepa' ? !!st.arepa : b.azione === 'flash' ? !!st.flash : true;
      if (vis !== b.visibile) { b.visibile = vis; b.tela.style.display = vis ? '' : 'none'; }
      if (!vis) continue;
      const icona = b.azione === 'arepa' ? icone.arepa : b.azione === 'flash' ? icone.flash : b.azione === 'dash' && st.giacca ? icone.giacca : null;
      const a = b.azione === 'arepa' ? att.arepa : b.azione === 'flash' ? att.flash : b.azione === 'dash' ? att.dash : 0;
      const ch = `${b.premuto}|${!!icona}|${Math.ceil((a || 0) * 20)}`;
      if (ch !== b.chiave) { b.chiave = ch; disegnaBottone(b, icona, a > 0 ? Math.ceil(a * 20) / 20 : 0); }
    }
    const cc = `${croce.su}${croce.giu}${croce.sinistra}${croce.destra}`;
    if (cc !== croce.chiave) { croce.chiave = cc; disegnaCroce(); }
    const pc = `${pausa.premuto}|${inPausa}`;
    if (pc !== pausa.chiave) { pausa.chiave = pc; disegnaPausa(); }
    if (verticale && gira.tela.style.display !== 'none' && !gira.chiave) { gira.chiave = 'x'; disegnaGira(); }
  }
  quandoCambia(() => { gira.chiave = ''; });
  quandoCambianoComandi((c) => { document.body.classList.toggle('tocco', c === 'tocco'); adatta(); requestAnimationFrame(disponi); });
  // niente zoom col pizzico, niente rimbalzo della pagina (dove touch-action non basta: Safari)
  document.addEventListener('touchmove', (e) => { if (COMANDI === 'tocco' && e.cancelable && !(e.target.closest && e.target.closest('a, button'))) e.preventDefault(); }, { passive: false });
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.body.classList.toggle('tocco', COMANDI === 'tocco');
  adatta(); disponi();
  return { aggiorna, disponi, get acceso() { return acceso; } };
}
