/* ════════════════════════════════════════════════════════════════
   LA SCENA INIZIALE: il Metro attraversa la valle di Aburrá all'alba e arriva ad Ayurá.
   Tutto a 320×180 come il gioco, coi pixel del gioco, con le bande nere del cinema. Quattro inquadrature:
     1 · la valle     controluce: il sole sorge dietro le Ande (quelle vere, ricolorate per l'alba, col bordo d'oro),
                      le comunas di mattoni sui pendii, la nebbia sul fondovalle, la città col Coltejer,
                      il viadotto col treno piccolo, il Metrocable, i gallinazos. Il titolo: si aspetta un tasto
                      (che fa anche partire l'audio: il browser lo vuole)
     2 · il viadotto  dall'altra parte: le Ande accese di rosa (l'enrosadira) e la fascia rosa sopra l'ombra
                      della terra; la camera corre accanto al treno, i finestrini accesi, Vito a un finestrino,
                      i pali della catenaria e i piloni che sfrecciano
     3 · dentro       la carrozza in sezione che corre nell'alba: i passeggeri, Vito al palo, le macchie di sole
                      e le ombre dei pali che passano, il display "PROXIMA ESTACION: AYURA"
     4 · Ayurá        il treno frena e si ferma alla banchina; il din-don. Poi il gioco (il prologo, nel vagone)
   Il salto, premuto due volte, la salta.  creaIntro() → { aggiorna(dt), disegna(ctx), finita, vai(scena, t) }
════════════════════════════════════════════════════════════════ */
import { L, A } from '../motore/schermo.js';
import { COMANDI } from '../motore/comandi.js';
import { creaMenu } from './menu.js';
// ?copertina: il titolo senza le scritte (né la lingua, né il menu): l'immagine della card del gioco sul sito (copertina.jpg)
const COPERTINA = /[?&]copertina\b/.test(location.search);
import { treno, interno, banchina, catenaria, pantografo, sedili, P, INTERNO, FILO } from '../arte/metro.js';
import { scrivi } from '../arte/scena.js';
import { LINGUA, tr, tx, cambiaLingua } from '../motore/lingua.js';
import { creaSuoni } from './suono.js';
import { passeggero, SIGNORA, STUDENTE, NONNO, SEDUTO, IN_PIEDI } from '../sprite/passeggeri.js';
import { framePosa } from '../sprite/vito.js';
import { tela, hex, mix, BAYER, h2, stringi, rampa, rampaHex, CIELO_ALBA, CIELO_OVEST, dipingiCielo, ORIZ, MONTI, ricolora } from '../arte/alba.js';
import { SPRITE_UCCELLI } from '../sprite/uccelli.js';

/* ── attrezzi ── */
const carica = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const R = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const rgb = (c, a = 1) => (a >= 1 ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`);
const ease = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
function cerchio(ctx, cx, cy, r, col) {
  ctx.fillStyle = col; const Rr = Math.round(r);
  for (let y = -Rr; y <= Rr; y++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - y * y))); ctx.fillRect(Math.round(cx) - w, Math.round(cy) + y, w * 2 + 1, 1); }
}

/* ── la città sul fondovalle: due file di palazzi (dietro velata, davanti più scura), le finestre accese,
   il filo di luce sui tetti, il Coltejer con la sua punta; w = quanto è larga (si ripete) ── */
function dipingiCitta(w, h, luce, seme = 3) {
  let s = seme; const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const [c, x] = tela(w, h);
  const file = luce === 'controluce'
    ? [{ base: h - 7, col: '#8a5e86', alto: 13, tetto: '#ffc890', finestre: 0.12 }, { base: h, col: '#463664', alto: 9, tetto: '#ff9e70', finestre: 0.2 }]
    : [{ base: h - 7, col: '#8c7aa8', alto: 13, tetto: '#f4b8a8', finestre: 0.05 }, { base: h, col: '#5a4c80', alto: 9, tetto: '#e89a90', finestre: 0.1 }];
  file.forEach((f, n) => {
    let px = 0;
    while (px < w) {
      const bw = 3 + Math.floor(rnd() * 7), torre = rnd() < 0.07, bh = Math.floor(torre ? 16 + rnd() * 14 : 3 + rnd() * f.alto);
      R(x, px, f.base - bh, bw, bh, f.col);
      R(x, px, f.base - bh, bw, 1, f.tetto);
      if (bw > 4 && rnd() < 0.3) R(x, px + 1, f.base - bh - 2, 2, 2, f.col);            // i serbatoi sui tetti
      for (let yy = f.base - bh + 2; yy < f.base - 1; yy += 2) for (let xx = px + 1; xx < px + bw - 1; xx += 2)
        if (rnd() < f.finestre) R(x, xx, yy, 1, 1, n ? '#ffd890' : '#ffe8b8');
      px += bw + (rnd() < 0.25 ? 1 : 0);
    }
  });
  // il Coltejer: alto e stretto, con la punta ad ago
  const cx = Math.round(w * 0.42), base = h - 7;
  const col = file[0].col, tetto = file[0].tetto;
  R(x, cx, base - 30, 6, 30, col); R(x, cx + 5, base - 30, 1, 30, tetto);
  for (let k = 0; k < 9; k++) { const ww = Math.max(1, 6 - Math.floor(k * 0.7)); R(x, cx + Math.round((6 - ww) / 2), base - 31 - k, ww, 1, col); }
  R(x, cx + 2, base - 44, 1, 5, col); R(x, cx + 3, base - 40, 1, 9, tetto);
  for (let yy = base - 28; yy < base - 2; yy += 3) R(x, cx + 1, yy, 4, 1, 'rgba(255,220,160,0.35)');
  return c;
}

/* ── la nebbia: una striscia a ciuffi, chiara, che si ripete ── */
function dipingiNebbia(w, h, col) {
  const [c, x] = tela(w, h), img = x.createImageData(w, h), d = img.data, cc = hex(col);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const v = Math.sin(i * 0.031) * 0.5 + Math.sin(i * 0.083 + 2) * 0.3 + Math.sin(i * 0.17 + j) * 0.2, prof = Math.sin(j / h * Math.PI);
    const a = stringi((v * 0.5 + 0.5) * prof * 1.2 - 0.2, 0, 1);
    const q = Math.round(a * 4 + BAYER[j & 3][i & 3] / 16 - 0.5) / 4, k = (j * w + i) * 4;
    d[k] = cc[0]; d[k + 1] = cc[1]; d[k + 2] = cc[2]; d[k + 3] = Math.max(0, q) * 150;
  }
  x.putImageData(img, 0, 0);
  return c;
}

/* ── le piante davanti in controluce: sagome scure col filo di luce in cima ── */
function sagoma(img, scala, bordo, specchia = false) {
  const w = Math.round(img.width * scala), h = Math.round(img.height * scala), [c, x] = tela(w, h);
  if (specchia) { x.translate(w, 0); x.scale(-1, 1); }
  x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, w, h);
  const id = x.getImageData(0, 0, w, h), d = id.data, a = (i, j) => (i < 0 || j < 0 || i >= w || j >= h ? 0 : d[(j * w + i) * 4 + 3]);
  const out = new Uint8ClampedArray(d.length), b = hex(bordo), scuro = hex('#140e26');
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = (j * w + i) * 4; if (a(i, j) < 110) continue;
    const col = a(i, j - 1) < 110 ? mix(scuro, b, 0.55) : scuro;
    out[k] = col[0]; out[k + 1] = col[1]; out[k + 2] = col[2]; out[k + 3] = 255;
  }
  id.data.set(out); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.putImageData(id, 0, 0);
  return c;
}

/* ── il testo grande del titolo: le lettere del gioco ingrandite, oro in alto e arancio in basso, contorno scuro ── */
function testoGrande(t, k, alto, basso, contorno = '#160c26') {
  const w0 = t.length * 4 - 1, [c1, x1] = tela(w0, 5); scrivi(x1, t, 0, 0, '#ffffff');
  const W = w0 * k + 4, H = 5 * k + 5, [c, x] = tela(W, H);
  x.imageSmoothingEnabled = false; x.drawImage(c1, 2, 2, w0 * k, 5 * k);
  const id = x.getImageData(0, 0, W, H), d = id.data, pieno = (i, j) => i >= 0 && j >= 0 && i < W && j < H && d[(j * W + i) * 4 + 3] > 0;
  const out = new Uint8ClampedArray(d.length), a = hex(alto), b = hex(basso), o = hex(contorno);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const kk = (j * W + i) * 4;
    let col = null;
    if (pieno(i, j)) { const u = (j - 2) / (5 * k); col = mix(a, b, Math.round(u * 4) / 4); if (!pieno(i, j - 1)) col = mix(col, [255, 255, 255], 0.5); }
    else if (pieno(i - 1, j) || pieno(i + 1, j) || pieno(i, j - 1) || pieno(i, j + 1) || pieno(i - 1, j - 1) || pieno(i, j - 2) || pieno(i - 1, j - 2)) col = o;   // il contorno, più spesso sotto (l'ombra)
    if (col) { out[kk] = col[0]; out[kk + 1] = col[1]; out[kk + 2] = col[2]; out[kk + 3] = 255; }
  }
  id.data.set(out); x.clearRect(0, 0, W, H); x.putImageData(id, 0, 0);
  return c;
}

/* ════════════════════════════════════════════════════════════════ */
export async function creaIntro() {
  const [ande, foglie] = await Promise.all([
    Promise.all([0, 1, 2, 3].map((b) => carica(new URL(`../dati/ande-${b}.png`, import.meta.url).href))),
    Promise.all(['banano', 'palma', 'banano2'].map((n) => carica(new URL(`../dati/foglie-${n}.png`, import.meta.url).href))),
  ]);
  const suoni = creaSuoni();

  /* ── le tele cotte una volta sola ── */
  // il sole sorge nella gola dove la valle si apre verso sud (colonne ~540-590 del panorama, tra i due crinali)
  const SOLE = { x: 196, y: 100 };
  const PAN = 40;                                                     // quanto scorre la prima inquadratura (px, ai monti vicini)
  const X0 = 372;                                                     // la colonna del panorama a sinistra dello schermo
  const cielo1 = dipingiCielo(CIELO_ALBA, 122, SOLE);
  const cielo2 = dipingiCielo(CIELO_OVEST, 128, null, 18);
  // le quattro fasce di monti, dalla più lontana: in controluce (1) e all'enrosadira (2, 3, 4)
  const monti1 = [3, 2, 1, 0].map((b, q) => ricolora(ande[b], MONTI.controluce[q], q, SOLE, X0 + PAN * 0.2));
  const monti2 = [3, 2, 1, 0].map((b, q) => ricolora(ande[b], MONTI.enrosadira[q], q, null, 0));
  const citta1 = dipingiCitta(640, 50, 'controluce'), citta2 = dipingiCitta(640, 50, 'enrosadira', 9);
  const nebbia1 = dipingiNebbia(640, 14, '#ffc898'), nebbia2 = dipingiNebbia(640, 14, '#b8a8d0');
  const titolo = testoGrande('RITORNO AL GOGOBAR', 3, '#fff2c0', '#f08a3a');
  const sottotitolo = { it: testoGrande('DA MEDELLIN A ROMA', 1, '#ffe8c8', '#ffc890'), es: testoGrande('DE MEDELLIN A ROMA', 1, '#ffe8c8', '#ffc890') };
  const bananoS = sagoma(foglie[0], 0.62, '#ff9e6a'), banano2S = sagoma(foglie[2], 0.45, '#ff9e6a', true), passaS = sagoma(foglie[2], 0.7, '#e89a80');
  // Vito e i passeggeri
  const testaVito = (() => {                                           // la testa e le spalle di Vito, per il finestrino
    const img = framePosa(IN_PIEDI, { luce: 'sole' }), [c0, x0] = tela(32, 32); x0.putImageData(img, 0, 0);
    let top = 0; for (; top < 32; top++) { let any = false; for (let i = 0; i < 32; i++) if (img.data[(top * 32 + i) * 4 + 3] > 0) any = true; if (any) break; }
    const [c, x] = tela(16, 10); x.drawImage(c0, 8, top, 16, 10, 0, 0, 16, 10); return c;
  })();
  const vitoInPiedi = passeggero({}, IN_PIEDI);
  const PASSEGGERI = [
    { img: passeggero(SIGNORA, SEDUTO), posto: 1 }, { img: passeggero(STUDENTE, SEDUTO, true), posto: 3 },
    { img: passeggero(NONNO, IN_PIEDI, true), x: 0 },                 // x rimesso a ogni frame (dipende dalla carrozza)
  ];
  const inAttesa = [passeggero(STUDENTE, IN_PIEDI), passeggero(SIGNORA, IN_PIEDI, true)];
  const corniceScura = (() => {                                        // la vignettatura: gli angoli un filo più scuri
    const [c, x] = tela(L, A), g = x.createRadialGradient(L / 2, A / 2, 60, L / 2, A / 2, 200);
    g.addColorStop(0, 'rgba(10,6,24,0)'); g.addColorStop(1, 'rgba(10,6,24,0.45)'); x.fillStyle = g; x.fillRect(0, 0, L, A); return c;
  })();

  /* ── lo stato ── */
  const SCENE = [
    { nome: 'valle', durata: 10 },
    { nome: 'viadotto', durata: 7.5 },
    { nome: 'dentro', durata: 8.5 },
    { nome: 'arrivo', durata: 7.5 },
  ];
  const it = { scena: -1, t: 0, tempo: 0, finita: false, salta: 0, pronta: false, colpi: 0, ultimoPalo: 0, eventi: {} };
  // un tasto qualsiasi (o un tocco, o il pad) fa partire la scena; poi: Esc la salta subito,
  // qualsiasi altro tasto la prima volta fa comparire la scritta e la seconda la salta
  const avvia = (subito = false) => {
    suoni.avvia();                                                     // anche dopo: se l'audio era rimasto bloccato si sblocca
    if (it.scena < 0 && !subito) { it.scena = 0; it.t = 0; return; }
    if (subito || it.salta > 0) { it.uscita = it.uscita || 0.01; return; }
    it.salta = 3;
  };
  // sul titolo, sinistra e destra scelgono la lingua (italiano / español) invece di partire
  const scegli = (verso) => { cambiaLingua(verso < 0 ? 'it' : 'es'); suoni.avvia(); it.lingueT = 1.2; };
  // il menu del titolo (GIOCA / LIVELLI): dalla seconda volta, quando la scena iniziale è già stata vista (scena/menu.js)
  const menu = creaMenu();
  const lingueSotto = (q) => q && q.y > A - 30 && q.y < A - 6 && q.x > L / 2 - 56 && q.x < L / 2 + 56;
  function tastoMenu(e) {
    if (e.target && e.target.closest && e.target.closest('.lingue')) return;     // il selettore della pagina
    if (e.clientX !== undefined) {                                             // il mouse o il dito: la voce toccata
      if (it.tempo <= 1.2) return;
      const q = puntoTela(e);
      if (!q) return;
      if (!menu.aperto && lingueSotto(q)) { scegli(q.x < L / 2 + 5 ? -1 : 1); return; }
      if (menu.tocca(q.x, q.y) === 'gioca') avvia(false);
      return;
    }
    const c = e.code || '';
    if (/^(ArrowUp|KeyW)$/.test(c)) { menu.su(); return; }
    if (/^(ArrowDown|KeyS)$/.test(c)) { menu.giu(); return; }
    if (menu.aperto) {
      if (/^(Escape|Backspace)$/.test(c)) menu.indietro();
      else if (!/^(ArrowLeft|ArrowRight|KeyA|KeyD)$/.test(c)) menu.conferma();
      return;
    }
    if (c === 'Backspace') return;                                             // (indietro, ma non c'è niente dietro)
    if (/^(ArrowLeft|ArrowRight|KeyA|KeyD)$/.test(c)) { scegli(/Left|KeyA/.test(c) ? -1 : 1); return; }
    if (c === 'Escape') { avvia(true); return; }                               // (come sempre: Esc salta la scena)
    if (menu.conferma() === 'gioca') avvia(false);
  }
  const tasto = (e) => {
    if (e.repeat || it.finita || menu.scelto) return;                         // (scelto un livello: si sta già andando)
    if (e.code && /^(F\d+|Tab|Alt|Control|Meta|Shift|Caps)/.test(e.code)) return;
    if (it.scena < 0 && !it.uscita && menu.attivo) { tastoMenu(e); return; }
    if (it.scena < 0 && /^(ArrowLeft|ArrowRight|KeyA|KeyD)$/.test(e.code || '')) { scegli(/Left|KeyA/.test(e.code) ? -1 : 1); return; }
    if (e.target && e.target.closest && e.target.closest('.lingue')) return;     // il selettore della pagina
    if (it.scena < 0 && e.clientX !== undefined && it.tempo > 1.2) {           // un tocco (o un clic) su ITALIANO / ESPAÑOL sceglie quella
      const q = puntoTela(e);
      if (q && q.y > A - 30 && q.y < A - 6 && q.x > L / 2 - 56 && q.x < L / 2 + 56) { scegli(q.x < L / 2 + 5 ? -1 : 1); return; }
    }
    avvia(e.code === 'Escape');
  };
  const puntoTela = (e) => {
    const t = document.getElementById('gioco'); if (!t) return null;
    const r = t.getBoundingClientRect(); return { x: (e.clientX - r.left) * L / r.width, y: (e.clientY - r.top) * A / r.height };
  };
  // un tocco manda pointerdown e poi touchend: conta solo il primo (se no un tocco solo fa partire e salta insieme); il
  // touchend serve a sbloccare l'audio (sull'iPhone il pointerdown del dito non vale come gesto)
  const sblocca = () => { if (!it.finita) suoni.avvia(); };
  addEventListener('keydown', tasto); addEventListener('pointerdown', tasto); addEventListener('touchend', sblocca);
  // il mouse sopra una voce del menu la accende
  const punta = (e) => { if (e.pointerType !== 'mouse' || it.scena >= 0 || !menu.attivo) return; const q = puntoTela(e); if (q) menu.punta(q.x, q.y); };
  addEventListener('pointermove', punta);
  // il pad: A (il salto) o Start, letti a ogni tick
  let padPrima = false, latoPrima = 0, suPrima = false, giuPrima = false, bPrima = false;
  const leggiPad = () => {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let a = false, start = false, lato = 0, su = false, giu = false, b = false;
    for (const p of pads) if (p && p.connected) {
      a = a || !!(p.buttons[0] && p.buttons[0].pressed); start = start || !!(p.buttons[9] && p.buttons[9].pressed);
      b = b || !!(p.buttons[1] && p.buttons[1].pressed);
      if ((p.buttons[14] && p.buttons[14].pressed) || (p.axes[0] || 0) < -0.6) lato = -1;
      if ((p.buttons[15] && p.buttons[15].pressed) || (p.axes[0] || 0) > 0.6) lato = 1;
      su = su || !!(p.buttons[12] && p.buttons[12].pressed) || (p.axes[1] || 0) < -0.6;
      giu = giu || !!(p.buttons[13] && p.buttons[13].pressed) || (p.axes[1] || 0) > 0.6;
    }
    const ora = a || start;
    if (menu.scelto) { padPrima = ora; return; }                              // (scelto un livello: si sta già andando)
    if (it.scena < 0 && !it.uscita && menu.attivo && !it.finita) {          // il menu del titolo: ↑ ↓, A / Start, B indietro
      if (su && !suPrima) menu.su();
      if (giu && !giuPrima) menu.giu();
      if (b && !bPrima) menu.indietro();
      if (ora && !padPrima && menu.conferma() === 'gioca') avvia(false);
      if (lato && lato !== latoPrima && !menu.aperto) scegli(lato);
    } else {
      if (ora && !padPrima && !it.finita) avvia(false);
      if (lato && lato !== latoPrima && it.scena < 0 && !it.finita) scegli(lato);
    }
    padPrima = ora; latoPrima = lato; suPrima = su; giuPrima = giu; bPrima = b;
  };
  const una = (nome) => { if (it.eventi[nome]) return false; it.eventi[nome] = true; return true; };

  /* ── le inquadrature ──────────────────────────────────────────── */
  const ripeti = (ctx, c, x, y) => { const w = c.width; let ox = -Math.round(((x % w) + w) % w); for (; ox < L; ox += w) ctx.drawImage(c, ox, Math.round(y)); };
  const nuvole1 = [[10, 28, 96, 4, 1.4], [140, 44, 140, 5, 2.1], [250, 20, 76, 3, 0.9], [70, 62, 120, 4, 2.8], [236, 70, 86, 3, 3.3], [-60, 54, 70, 3, 1.8]];
  /* una nuvola lunga dell'alba: lobi che si sovrappongono, la pancia accesa dal sole, la cima viola in ombra */
  function nuvola(ctx, x, y, w, h, lontana, sole, seme = 1) {
    const sotto = sole ? hex('#ffcf96') : hex('#ffd6c4'), sopra = sole ? hex('#5e4486') : hex('#7a6aa6'), mezzo = sole ? hex('#b86a8c') : hex('#cc96ae');
    const vicinoSole = sole ? Math.exp(-(((x + w / 2 - sole.x) / 120) ** 2)) : 0.4;
    const n = Math.max(2, Math.round(w / 22));
    for (let k = 0; k < n; k++) {
      const cx = x + w * (k + 0.5) / n + (h2(k, seme) - 0.5) * 10, lw = w / n * (0.75 + h2(k, seme + 1) * 0.6), lh = Math.max(2, Math.round(h * (0.6 + h2(k, seme + 2) * 0.7)));
      const top = y + h - lh;
      for (let j = 0; j < lh; j++) {
        const u = lh > 1 ? j / (lh - 1) : 1, half = lw / 2 * Math.sqrt(Math.max(0.15, 1 - ((1 - u) ** 2)));
        const col = u >= 0.75 ? mix(mezzo, sotto, 0.35 + vicinoSole * 0.65) : u >= 0.4 ? mezzo : sopra;
        R(ctx, cx - half, top + j, half * 2, 1, rgb(col, lontana));
      }
    }
  }
  // i gallinazos lontani: una M di pochi pixel che batte le ali piano e plana
  const ALI = [['X...X', '.X.X.', '..X..'], ['.....', 'XX.XX', '..X..'], ['.....', '..X..', 'XX.XX']];
  function gallinazi(ctx, t, cx, cy, n, scala = 1, col = '#1e1630') {
    for (let k = 0; k < n; k++) {
      const a = t * (0.3 + k * 0.06) + k * 2.1, r = (24 + k * 15) * scala;
      const x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r * 0.3);
      const f = ALI[Math.sin(t * 5 + k) > 0.3 ? Math.floor(t * 6 + k) % 3 : 1];
      ctx.fillStyle = col; f.forEach((riga, j) => { for (let i = 0; i < 5; i++) if (riga[i] === 'X') ctx.fillRect(x - 2 + i, y - 1 + j, 1, 1); });
    }
  }
  function trenino(ctx, x, y, t) {                                             // il treno piccolo sul viadotto lontano
    for (let i = 0; i < 3; i++) {
      const cx = Math.round(x + i * 21);
      R(ctx, cx, y, 20, 5, '#e8c8c0'); R(ctx, cx, y, 20, 1, '#fff2d8'); R(ctx, cx, y + 4, 20, 1, '#9a7890');
      for (let k = 2; k < 18; k += 3) R(ctx, cx + k, y + 1, 2, 2, '#ffd27a');
      R(ctx, cx, y + 3, 20, 1, '#5aa860');
    }
    R(ctx, Math.round(x) + 62, y, 3, 5, '#1a1428'); R(ctx, Math.round(x) + 64, y + 3, 1, 1, '#fff6d0');   // il muso e il faro
    R(ctx, Math.round(x) + 30, y - 2, 4, 1, '#3a2c50');                                                     // il pantografo
  }

  function valle(ctx, t, tPan) {
    const pan = PAN * ease(tPan / 9);
    ctx.drawImage(cielo1, 0, 0);
    const sy = SOLE.y - Math.min(5, it.tempo * 0.3);
    // i raggi che salgono a ventaglio dal sole ancora dietro le montagne
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 9; k++) {
      const a = Math.PI * (1.1 + k * 0.1) + Math.sin(it.tempo * 0.25 + k) * 0.012, len = 300, sp = 0.028 + (k % 3) * 0.008;
      ctx.fillStyle = `rgba(255,205,150,${0.028 + (k % 2) * 0.022})`;
      ctx.beginPath(); ctx.moveTo(SOLE.x, sy); ctx.lineTo(SOLE.x + Math.cos(a - sp) * len, sy + Math.sin(a - sp) * len); ctx.lineTo(SOLE.x + Math.cos(a + sp) * len, sy + Math.sin(a + sp) * len); ctx.fill();
    }
    ctx.restore();
    cerchio(ctx, SOLE.x, sy, 13, 'rgba(255,236,190,0.22)'); cerchio(ctx, SOLE.x, sy, 10, '#ffeec8'); cerchio(ctx, SOLE.x, sy, 8, '#fff8ea');
    nuvole1.forEach(([x, y, w, h, v], k) => nuvola(ctx, ((x + it.tempo * v - pan * 0.05) % 470 + 470) % 470 - 80, y, w, h, 0.95, SOLE, k * 5 + 1));
    // le Ande, dalla più lontana alla più vicina, con la parallasse (tutte sulla stessa linea d'orizzonte, come sono)
    const fattori = [0.15, 0.3, 0.55, 0.8];
    monti1.forEach((m, q) => ripeti(ctx, m, X0 + pan * fattori[q], 122 - ORIZ));
    // il Metrocable che sale sul pendio a sinistra, con le cabine
    const c0 = [18 - pan * 0.7, 126], c1 = [84 - pan * 0.7, 86];
    ctx.fillStyle = '#4a3466';
    for (let i = 0; i <= 90; i++) { const u = i / 90; ctx.fillRect(Math.round(c0[0] + (c1[0] - c0[0]) * u), Math.round(c0[1] + (c1[1] - c0[1]) * u + Math.sin(u * Math.PI) * 3), 1, 1); }
    for (let k = 0; k < 4; k++) {
      const u = (it.tempo * 0.025 + k / 4) % 1, x = c0[0] + (c1[0] - c0[0]) * u, y = c0[1] + (c1[1] - c0[1]) * u + Math.sin(u * Math.PI) * 3;
      R(ctx, x, y + 1, 1, 1, '#4a3466'); R(ctx, x - 1, y + 2, 3, 2, '#e0b0a8'); R(ctx, x, y + 2, 1, 1, '#ffe2a0');
    }
    // il fondovalle: la nebbia dietro, la città, la nebbia davanti
    ctx.globalAlpha = 0.7; ripeti(ctx, nebbia1, it.tempo * 3 + pan * 0.5, 110); ctx.globalAlpha = 1;
    ripeti(ctx, citta1, 40 + pan * 0.9, 100);
    ctx.globalAlpha = 0.5; ripeti(ctx, nebbia1, -it.tempo * 4 + pan + 200, 130); ctx.globalAlpha = 1;
    // il fiume: una riga d'oro che riflette il cielo, tra gli alberi
    for (let x = 0; x < L; x++) { const y = 147 + Math.round(Math.sin((x + pan * 1.1) * 0.02) * 1.5); R(ctx, x, y, 1, 1, (x + Math.floor(it.tempo * 6)) % 7 < 4 ? '#ffd8a0' : '#e8956c'); }
    // il viadotto della linea A col treno piccolo (e il filo della catenaria)
    const vy = 136, vp = pan * 1.15;
    R(ctx, 0, vy, L, 2, '#3a2c58'); R(ctx, 0, vy, L, 1, '#ffb878');
    for (let x = -((vp % 26) + 26) % 26; x < L; x += 26) { R(ctx, x, vy + 2, 2, 20, '#3a2c58'); R(ctx, x, vy - 3, 1, 3, '#3a2c58'); }
    R(ctx, 0, vy - 3, L, 1, 'rgba(58,44,88,0.55)');
    if (tPan > 0.8) trenino(ctx, -70 + (tPan - 0.8) * 44 - vp * 0.1, vy - 5, t);
    // i gallinazos: alti sulla valle, e due più vicini al sole
    gallinazi(ctx, it.tempo, 110 - pan * 0.2, 56, 4, 1);
    gallinazi(ctx, it.tempo * 0.8 + 3, 250 - pan * 0.2, 72, 2, 0.7);
    // davanti, in controluce: le chiome degli alberi in basso e i banani negli angoli
    for (let i = 0; i < 28; i++) {
      const x = ((i * 21 - pan * 1.6) % 380 + 380) % 380 - 30, r = 9 + h2(i, 1) * 9, y = 168 + h2(i, 2) * 3;
      cerchio(ctx, x, y, r, '#160f2a');
      R(ctx, x - r * 0.45, y - r, r * 0.9, 1, 'rgba(255,160,110,0.45)');
    }
    ctx.drawImage(bananoS, Math.round(-46 - pan * 1.8), A - bananoS.height + 28);
    ctx.drawImage(banano2S, Math.round(L - banano2S.width + 34 - pan * 1.8), A - banano2S.height + 30);
  }

  /* la seconda e la terza inquadratura condividono il fondo: il cielo a ovest, i monti accesi, la città che scorre */
  function fondoOvest(ctx, s, orizz) {
    ctx.drawImage(cielo2, 0, 0);
    for (const [x, y, w, h, v] of [[30, 34, 110, 3, 0.03], [200, 22, 90, 3, 0.02], [120, 52, 150, 4, 0.05]]) nuvola(ctx, ((x - s * v) % 480 + 480) % 480 - 80, y, w, h, 0.9, null);
    const fattori = [0.01, 0.02, 0.04, 0.07];
    monti2.forEach((m, q) => ripeti(ctx, m, 400 + s * fattori[q], orizz - ORIZ + q * 2));
    ctx.globalAlpha = 0.75; ripeti(ctx, nebbia2, s * 0.08, orizz - 8); ctx.globalAlpha = 1;
    ripeti(ctx, citta2, s * 0.14, orizz - 22);
    ctx.globalAlpha = 0.6; ripeti(ctx, nebbia2, s * 0.2 + 300, orizz + 14); ctx.globalAlpha = 1;
  }
  // i finestrini accesi: la luce calda dentro, le teste dei passeggeri, il cielo rosa riflesso in alto
  const finestrinoAcceso = (ctx, x, y, w, h) => {
    const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#ffe6b8'); g.addColorStop(1, '#f0a868');
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    R(ctx, x, y, w, 2, 'rgba(240,170,190,0.7)');
    if (h2(Math.round(x / 7), 1) < 0.5 && w > 10) { const hx = x + 3 + Math.floor(h2(Math.round(x), 2) * (w - 9)); R(ctx, hx, y + h - 6, 5, 6, '#5a3a3e'); R(ctx, hx + 1, y + h - 8, 3, 2, '#5a3a3e'); }
  };

  /* il treno al sole basso (alle nostre spalle): lo si disegna a parte, lo si scalda (oro in alto, lilla in basso)
     e ci passano sopra le ombre dei pali; ombre = x dei pali sullo schermo */
  const [trenoT, trenoX] = tela(L, A);
  function trenoAlSole(ctx, disegnaTreno, y0, y1, ombre = []) {
    trenoX.clearRect(0, 0, L, A); disegnaTreno(trenoX);
    trenoX.save(); trenoX.globalCompositeOperation = 'source-atop';
    const g = trenoX.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, 'rgba(255,196,130,0.30)'); g.addColorStop(0.55, 'rgba(255,170,120,0.16)'); g.addColorStop(1, 'rgba(90,60,150,0.30)');
    trenoX.fillStyle = g; trenoX.fillRect(0, y0, L, y1 - y0);
    trenoX.fillStyle = 'rgba(46,28,80,0.30)';
    for (const ox of ombre) { trenoX.beginPath(); trenoX.moveTo(ox, y0); trenoX.lineTo(ox + 6, y0); trenoX.lineTo(ox + 18, y1); trenoX.lineTo(ox + 12, y1); trenoX.fill(); }
    trenoX.restore();
    ctx.drawImage(trenoT, 0, 0);
  }

  function viadotto(ctx, t) {
    const V = 120, s = t * V;                                                   // quanto ha corso il treno (px)
    fondoOvest(ctx, s, 118);
    // la trave del viadotto (si vede solo il bordo, sotto ci sono le bande nere)
    R(ctx, 0, 154, L, 10, '#6e5e86'); R(ctx, 0, 154, L, 1, '#f4c0a0'); R(ctx, 0, 157, L, 1, '#8a7aa0');
    // il treno: arriva da sinistra e si mette al passo con la camera; sopra la catenaria
    const arrivo = 1 - ease(t / 2.6), tx = -119 - arrivo * 360, bob = Math.round(Math.sin(t * 9) * 0.5), ty = 108 + bob;
    const passo = 150, pali = []; for (let x = -((s % passo) + passo) % passo; x < L + 20; x += passo) pali.push(x);
    catenaria(ctx, 0, L, ty - FILO, -((s % 96) + 96) % 96);
    trenoAlSole(ctx, (c) => treno(c, tx, ty, 3, 184, { luce: 'alba', riflesso: finestrinoAcceso, vito: 2, testaVito, carrozzaVito: 1 }), ty - 18, ty + 46, pali.map((x) => x - 30));
    // il riflesso del sole che scorre sui finestrini
    const rx = ((t * 70) % 520) - 100;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,225,180,0.10)';
    ctx.beginPath(); ctx.moveTo(rx, ty + 4); ctx.lineTo(rx + 22, ty + 4); ctx.lineTo(rx + 10, ty + 40); ctx.lineTo(rx - 12, ty + 40); ctx.fill(); ctx.restore();
    // i pali della catenaria davanti, che sfrecciano (con la scia), e il loro braccio sopra il treno
    for (const x of pali) {
      for (let k = 3; k >= 0; k--) {
        ctx.globalAlpha = k ? 0.12 : 1; const sx = x + k * 5;
        R(ctx, sx, 66, 4, 88, '#3a3254'); R(ctx, sx, 66, 1, 88, '#d098a0'); R(ctx, sx - 2, 76, 30, 2, '#3a3254'); R(ctx, sx + 20, 78, 1, ty - FILO - 78, '#3a3254');
      }
      ctx.globalAlpha = 1;
      if (Math.abs(x - 160) < 8 && it.tempo - it.ultimoPalo > 0.3) { it.ultimoPalo = it.tempo; suoni.fruscio(0.1); }
    }
    // qualche foglia vicinissima che passa di corsa
    const fx = ((-(s * 2.2) % 900) + 900) % 900 - 200;
    ctx.drawImage(passaS, Math.round(fx), A - passaS.height + 46);
  }

  function dentro(ctx, t) {
    const V = 110, s = t * V, F = 134, C = F - INTERNO.alto, bob = (Math.sin(t * 11) > 0.92 ? 1 : 0);
    fondoOvest(ctx, s, 118);
    // il viadotto sotto la carrozza
    R(ctx, 0, F + 16, L, 9, '#6e5e86'); R(ctx, 0, F + 16, L, 1, '#f4c0a0');
    // sopra la carrozza: la catenaria, e il pantografo che ogni tanto fa la scintilla
    catenaria(ctx, 0, L, C - 5 - FILO, -((s % 96) + 96) % 96);
    ctx.save(); ctx.translate(0, bob);
    pantografo(ctx, 120, C - 5);
    if (h2(Math.floor(t * 8), 5) < 0.12) { R(ctx, 119, C - 5 - FILO - 1, 3, 2, '#d8f0ff'); R(ctx, 120, C - 5 - FILO - 2, 1, 4, '#ffffff'); }
    // fuori dai finestrini: il cielo, i monti lontani, la città e i pali che corrono
    const fuori = (c, x, y, w, h) => {
      c.drawImage(cielo2, x, 70, w, h, x, y, w, h);
      for (let i = x; i < x + w; i++) {
        const hm = 3 + Math.round(2 * Math.sin((i + s * 0.05) * 0.05) + Math.sin((i + s * 0.05) * 0.13));
        R(c, i, y + h - hm - 3, 1, hm, '#9a7aa8'); R(c, i, y + h - hm - 3, 1, 1, '#f0b0a8');
        const hc = Math.round(2 + 2 * h2(Math.floor((i + s * 0.4) / 4), 1));
        R(c, i, y + h - hc, 1, hc, '#5a4c80');
      }
      for (let px = -(((s * 1.1) % 60) + 60) % 60; px < L; px += 60) if (px + 3 > x && px < x + w) R(c, px, y, 3, h, 'rgba(50,40,80,0.8)');
    };
    const porte = [{ x: 62, testo: 'AYURA' }, { x: 238, testo: 'AYURA' }], posti = sedili(-10, 340, porte);
    const ombre = []; for (let px = -(((s * 1.1) % 230) + 230) % 230; px < L + 40; px += 230) ombre.push(px);
    trenoAlSole(ctx, (c) => {
      interno(c, -10, F, 340, { porte, fuori, stazione: 'AYURA' });
      for (const q of PASSEGGERI) if (q.posto != null && posti[q.posto] !== undefined) c.drawImage(q.img, Math.round(posti[q.posto] + 14 - 16), F - 30);
      c.drawImage(PASSEGGERI[2].img, 160 - 16, F - 30);                         // il nonno in piedi
      c.drawImage(vitoInPiedi, 222 - 16, F - 30);                                // Vito, vicino alla porta: la prossima è la sua
    }, C - 9, F + 3, ombre);
    // il display lungo al centro del soffitto: PROXIMA ESTACION: AYURA che scorre
    const dw = 70, dx = 125, dy = C + 3;
    R(ctx, dx - 1, dy - 1, dw + 2, 9, '#2a2e38'); R(ctx, dx, dy, dw, 7, '#120f14');
    ctx.save(); ctx.beginPath(); ctx.rect(dx + 1, dy, dw - 2, 7); ctx.clip();
    if (t > 1.4) { const msg = 'PROXIMA ESTACION: AYURA     ', lw = msg.length * 4, ox = dx + dw - ((t - 1.4) * 22) % (lw + dw); scrivi(ctx, msg, Math.round(ox), dy + 1, P.arancio[1]); scrivi(ctx, msg, Math.round(ox + lw), dy + 1, P.arancio[1]); }
    ctx.restore();
    // il sole che entra dai finestrini (dalla parte che non si vede): lame calde sulla parete
    ctx.save(); ctx.beginPath(); ctx.rect(0, C + 3, L, F - C - 3); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
    for (let x = 6; x < L; x += 36) { ctx.fillStyle = 'rgba(255,170,90,0.09)'; ctx.beginPath(); ctx.moveTo(x, C + 10); ctx.lineTo(x + 26, C + 10); ctx.lineTo(x + 40, F); ctx.lineTo(x + 14, F); ctx.fill(); }
    ctx.restore();
    ctx.restore();
    if (t > 1.6 && una('dindon')) suoni.dindon();
  }

  function arrivo(ctx, t) {
    // il treno entra da sinistra e frena fino a fermarsi (in 4,6 s)
    const u = stringi(t / 4.6, 0, 1), frenata = 1 - Math.pow(1 - u, 3), tx = -980 + 830 * frenata;
    const y = 12, suolo = 140, tetto = y + suolo - 44;
    ctx.drawImage(cielo2, 0, 0);
    for (const [x, yy, w, h] of [[30, 34, 110, 3], [200, 26, 90, 3]]) nuvola(ctx, x, yy, w, h, 0.9, null);
    monti2.forEach((m, q) => ripeti(ctx, m, 190, 118 - ORIZ));
    ctx.globalAlpha = 0.7; ripeti(ctx, nebbia2, it.tempo * 2, 108); ctx.globalAlpha = 1;
    ripeti(ctx, citta2, 120, 96);
    catenaria(ctx, 0, L, tetto - FILO, 32);
    banchina(ctx, 0, y, L, 184, suolo, { nome: 'AYURA', nomeX: 196, luce: 'alba' });
    // il treno davanti ai monti e dietro i pilastri: lo si ridisegna scaldato, poi i pilastri sopra
    trenoAlSole(ctx, (c) => treno(c, tx, tetto, 3, 184, { luce: 'alba', riflesso: finestrinoAcceso }), tetto - 18, tetto + 46);
    for (let px = 30; px < L; px += 96) { R(ctx, px, y + 21, 8, suolo - 21, '#bdbdb5'); R(ctx, px, y + 21, 2, suolo - 21, '#d6d6cf'); R(ctx, px + 6, y + 21, 2, suolo - 21, '#80838a'); }
    R(ctx, 0, y + suolo, L, 6, '#c8c8c0'); R(ctx, 0, y + suolo, L, 1, P.giallo[1]);
    // la gente che aspetta sulla banchina
    ctx.drawImage(inAttesa[0], 58, y + suolo - 30); ctx.drawImage(inAttesa[1], 262, y + suolo - 30);
    gallinazi(ctx, it.tempo, 250, 46, 2, 0.8, '#2a2040');
    // la luce bassa e calda su tutto
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,150,90,0.06)'; ctx.fillRect(0, 0, L, A); ctx.restore();
    // i suoni: la frenata, il rombo che cala, il din-don quando si ferma
    suoni.velocita = 1 - frenata; suoni.volumeTreno = 1 - frenata * 0.6;
    if (t > 1.2 && una('frenata')) suoni.frenata();
    if (t > 4.9 && una('arrivato')) suoni.dindon();
  }

  /* ── il titolo, le bande nere, le scritte ── */
  function bande(ctx, k) { const h = Math.round(16 * k); R(ctx, 0, 0, L, h, '#05030a'); R(ctx, 0, A - h, L, h, '#05030a'); }
  function scritta(ctx, testo, x, y, n, col = '#f4e8d8') {
    const parte = testo.slice(0, Math.max(0, Math.floor(n)));
    scrivi(ctx, parte, x + 1, y + 1, '#05030a'); scrivi(ctx, parte, x, y, col);
  }

  function aggiorna(dt) {
    if (it.finita) return;
    if (it.lingueT > 0) it.lingueT -= dt;
    leggiPad();
    it.tempo += dt;
    if (it.salta > 0) it.salta -= dt;
    menu.aggiorna(dt);
    if (menu.scelto && !it.uscita) it.uscita = 0.01;                    // un livello scelto dal menu: si spegne e si va lì
    if (it.uscita) {
      it.uscita += dt;
      if (it.uscita > 0.7) {
        if (!menu.scelto) chiudi();
        else if (!it.andato) {
          it.andato = true;
          try { sessionStorage.removeItem('ritorno.partita.v1'); } catch (e) {}
          location.search = `?livello=${menu.scelto}&menu`;                  // (gioco.js: dall'inizio, con quel che si aveva arrivandoci)
        }
      }
      return;
    }
    if (it.scena < 0) return;
    it.t += dt;
    const sc = SCENE[it.scena];
    // i suoni di ogni inquadratura
    if (sc.nome === 'valle') Object.assign(suoni, { vento: 0.7, uccelli: 1, volumeTreno: it.t > 1 ? 0.18 : 0, velocita: 0.7, dentro: 0 });
    if (sc.nome === 'viadotto') Object.assign(suoni, { vento: 0.5, uccelli: 0.3, volumeTreno: 1, velocita: 1, dentro: 0 });
    if (sc.nome === 'dentro') Object.assign(suoni, { vento: 0.1, uccelli: 0, volumeTreno: 0.85, velocita: 1 - Math.max(0, it.t - 6) * 0.12, dentro: 1 });
    if (sc.nome === 'arrivo') Object.assign(suoni, { vento: 0.4, uccelli: 0.5, dentro: 0 });
    suoni.aggiorna();
    if (it.t >= sc.durata) {
      it.scena++; it.t = 0;
      if (it.scena >= SCENE.length) chiudi();
    }
  }
  function chiudi() {
    if (it.finita) return;
    it.finita = true; removeEventListener('keydown', tasto); removeEventListener('pointerdown', tasto); removeEventListener('touchend', sblocca); removeEventListener('pointermove', punta);
    suoni.chiudi(0.8);
  }

  function disegna(ctx) {
    ctx.imageSmoothingEnabled = false;
    const sc = it.scena < 0 ? SCENE[0] : SCENE[Math.min(it.scena, SCENE.length - 1)], t = it.scena < 0 ? 0 : it.t;
    if (sc.nome === 'valle') valle(ctx, t, t);
    else if (sc.nome === 'viadotto') viadotto(ctx, t);
    else if (sc.nome === 'dentro') dentro(ctx, t);
    else arrivo(ctx, t);
    ctx.drawImage(corniceScura, 0, 0);
    // le bande nere (entrano piano all'inizio) e le dissolvenze tra un'inquadratura e l'altra
    bande(ctx, it.scena < 0 ? 1 : 1);
    let buio = 0;
    if (it.scena > 0) buio = Math.max(0, 1 - t / 0.7);
    if (it.scena >= 0) buio = Math.max(buio, (t - (sc.durata - 0.7)) / 0.7);
    if (it.scena < 0) buio = Math.max(0, 1 - it.tempo / 1.5);         // all'apertura si accende dal nero
    if (it.uscita) buio = Math.max(buio, it.uscita / 0.6);
    if (buio > 0) { ctx.fillStyle = `rgba(5,3,10,${Math.min(1, buio)})`; ctx.fillRect(0, 0, L, A); }
    // il titolo: fermo finché non si preme un tasto, poi svanisce
    const vis = it.scena < 0 ? Math.min(1, it.tempo / 1.5) : sc.nome === 'valle' ? Math.max(0, 1 - t / 1.4) : 0;
    if (vis > 0) {
      ctx.globalAlpha = vis;
      ctx.drawImage(titolo, Math.round(L / 2 - titolo.width / 2), 24);
      const sotto = tx(sottotitolo); ctx.drawImage(sotto, Math.round(L / 2 - sotto.width / 2), 48);
      if (COPERTINA) {}                                              // (?copertina: solo il titolo, per la copertina del sito)
      else if (it.scena < 0 && menu.attivo && it.tempo > 1.2) menu.disegna(ctx, vis);
      else if (it.scena < 0 && it.tempo > 1.6 && Math.floor(it.tempo * 1.6) % 2 === 0) { const p = (COMANDI === 'tocco' ? tr('TOCCA LO SCHERMO', 'TOCA LA PANTALLA') : tr('PREMI UN TASTO', 'PULSA UNA TECLA')); scritta(ctx, p, Math.round(L / 2 - p.length * 2), A - 30, 99, '#ffe8c8'); }
      if (it.scena < 0 && it.tempo > 1.2 && !COPERTINA) {           // la lingua: < ITALIANO  ESPAÑOL >, quella scelta accesa
        const x0 = Math.round(L / 2 - 39), y = A - 19, acc = '#ffe8c8', spento = '#7a6a8a', k = it.lingueT > 0 ? 1 : 0;
        scritta(ctx, '<', x0 - 8 - k, y, 99, LINGUA === 'it' ? spento : acc); scritta(ctx, '>', x0 + 80 + k, y, 99, LINGUA === 'es' ? spento : acc);
        scritta(ctx, 'ITALIANO', x0, y, 99, LINGUA === 'it' ? acc : spento); scritta(ctx, 'ESPAÑOL', x0 + 48, y, 99, LINGUA === 'es' ? acc : spento);
        ctx.fillStyle = acc; ctx.fillRect(LINGUA === 'it' ? x0 : x0 + 48, y + 7, LINGUA === 'it' ? 31 : 27, 1);
      }
      ctx.globalAlpha = 1;
    }
    if (it.scena < 0 && menu.attivo) {
      menu.disegnaLista(ctx);
      if (it.uscita && menu.scelto) { ctx.fillStyle = `rgba(5,3,10,${Math.min(1, it.uscita / 0.6).toFixed(2)})`; ctx.fillRect(0, 0, L, A); }
    }
    // la didascalia: dove e quando, battuta a macchina
    if (sc.nome === 'valle' && it.scena === 0 && t > 2) {
      const a = Math.min(1, (sc.durata - 0.8 - t) / 0.5); ctx.globalAlpha = Math.max(0, a);
      scritta(ctx, 'VALLE DE ABURRA', 10, A - 34, (t - 2) * 14); scritta(ctx, 'MEDELLIN  5:42 AM', 10, A - 26, (t - 3.2) * 14, '#ffc890');
      ctx.globalAlpha = 1;
    }
    // la scritta per saltare: chiara, al centro della banda nera in basso
    if (it.salta > 0 && !it.uscita) { ctx.globalAlpha = Math.min(1, it.salta * 2); const sp = (COMANDI === 'tocco' ? tr('TOCCA DI NUOVO PER SALTARE', 'TOCA OTRA VEZ PARA SALTAR') : tr('PREMI DI NUOVO PER SALTARE  -  ESC', 'PULSA OTRA VEZ PARA SALTAR  -  ESC')); scritta(ctx, sp, Math.round(L / 2 - sp.length * 2), A - 11, 99, '#ffffff'); ctx.globalAlpha = 1; }
    else if (it.scena >= 0 && !it.uscita && it.tempo < 9) { const e = COMANDI === 'tocco' ? tr('2 TOCCHI: SALTA', '2 TOQUES: OMITIR') : tr('ESC: SALTA', 'ESC: OMITIR'); scritta(ctx, e, L - e.length * 4 - 4, A - 11, 99, '#7a7090'); }
  }

  return {
    aggiorna, disegna,
    get finita() { return it.finita; },
    menu,                                                                       // (per i test)
    /* per le foto e i test: salta a un'inquadratura e a un tempo */
    vai(n = 0, t = 0) { if (it.scena < 0) suoni.avvia(); it.scena = Math.max(0, Math.min(SCENE.length - 1, n | 0)); it.t = t; },
    stato: it,
  };
}
