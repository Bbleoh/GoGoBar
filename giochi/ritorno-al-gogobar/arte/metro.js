/* ════════════════════════════════════════════════════════════════
   IL METRO DE MEDELLÍN, a pixel e dipinto come il resto (luce dall'alto a sinistra, toni a bande, ombre fredde).
   Riferimenti: riferimenti/vito-a-roma/ayura/NOTE.md (treni MAN modernizzati, stazione di Ayurá).
     carrozza()   il treno visto di fianco: cassa bianca, fascia verde e gialla, finestrini col riflesso del cielo,
                  porte scorrevoli, carrelli; la testa nera lucida coi "baffi" verdi e il display arancione
     interno()    dentro la carrozza: soffitto con le luci, la mappa della linea, i finestrini sul fuori,
                  i sedili blu, i pali d'acciaio con le maniglie, il pavimento; le porte
     porta()      una porta scorrevole (si apre: apertura 0..1) con dietro quel che c'è fuori
     banchina()   la stazione a raso di Ayurá: tettoia verde su travi di cemento, pilastri, il cartello AYURÁ,
                  la banchina in graniglia con la striscia gialla; il treno fermo dietro
   Tutto prende una "luce": 'alba' (la scena iniziale, oro e lilla) o 'giorno'.
════════════════════════════════════════════════════════════════ */
import { scrivi } from './scena.js';

const R = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const LUCI = {
  giorno: { caldo: '#ffffff', cielo: ['#2a3a58', '#3e5a80', '#6a8cb0', '#a8c8e0'], tinta: null },
  alba:   { caldo: '#fff0d8', cielo: ['#2e2a52', '#5a4a78', '#c87a7a', '#f0b080'], tinta: 'rgba(255,170,110,0.10)' },
};
export const P = {
  bianco: ['#8a92a6', '#b0b8c8', '#d6dae4', '#eceef2', '#ffffff'],
  verde: ['#1e6a3a', '#2e8a48', '#3aa85a', '#5ec870'],
  giallo: ['#b08010', '#f0c020', '#f8dc60'],
  nero: ['#0a0c12', '#141822', '#20283a', '#3a4a66'],
  grigio: ['#2a2e38', '#3a3e4a', '#555a68', '#767c8a', '#9aa0ac', '#c0c4cc'],
  arancio: ['#a84a10', '#ff8c1a', '#ffc070'],
  sedile: ['#1a3466', '#244a90', '#2e5aa8', '#4a7ac8'],
};

/* ── la carrozza vista di fianco, a grandezza vera rispetto a Vito (~20 px = 1,75 m) ──────────────
   x, y = angolo in alto a sinistra (y è il tetto); L = lunghezza in px. Alta 46: tetto 4, cassa 34, sottocassa e carrelli.
   opz: muso 'destra'|'sinistra'|null, vito (indice del finestrino con Vito dentro, o -1), testaVito (canvas),
        porteAperte 0..1, pantografo, luce, riflesso(ctx, x, y, w, h) per disegnare cosa si specchia nei vetri */
export const ALTEZZA_CARROZZA = 46;
export function carrozza(ctx, x, y, L, opz = {}) {
  const luce = LUCI[opz.luce || 'giorno'];
  const muso = opz.muso || null, testa = 18;
  const c0 = x + (muso === 'sinistra' ? testa : 0), c1 = x + L - (muso === 'destra' ? testa : 0), lw = c1 - c0;
  // il tetto, con le macchine dell'aria condizionata
  R(ctx, c0 + 2, y, lw - 4, 1, P.grigio[5]); R(ctx, c0 + 1, y + 1, lw - 2, 3, P.grigio[4]); R(ctx, c0 + 1, y + 3, lw - 2, 1, P.grigio[3]);
  for (const k of [0.25, 0.75]) { const ax = c0 + lw * k - 14; R(ctx, ax, y - 4, 28, 4, P.grigio[4]); R(ctx, ax, y - 4, 28, 1, P.grigio[5]); for (let g = 3; g < 26; g += 3) R(ctx, ax + g, y - 3, 1, 2, P.grigio[3]); }
  if (opz.pantografo) pantografo(ctx, c0 + lw * 0.5, y);
  // la cassa: bianca, più chiara in alto, ombra fredda in basso
  for (const [dy, h, t] of [[4, 2, 4], [6, 6, 3], [12, 12, 3], [24, 3, 3], [27, 3, 2], [30, 3, 2], [33, 5, 1]]) R(ctx, c0, y + dy, lw, h, P.bianco[t]);
  R(ctx, c0, y + 27, lw, 2, P.verde[2]); R(ctx, c0, y + 27, lw, 1, P.verde[3]); R(ctx, c0, y + 29, lw, 1, P.giallo[1]);   // fascia verde e filo giallo
  // le porte (4 per lato) e i finestrini nei tratti in mezzo
  const centri = [0.13, 0.38, 0.62, 0.87].map((f) => Math.round(c0 + lw * f)), lp = 16;
  let inizio = c0 + 4, nFin = 0;
  const finestrino = (fx, fw) => {
    const fy = y + 12, fh = 11;
    R(ctx, fx - 1, fy - 1, fw + 2, fh + 2, P.grigio[1]);
    if (opz.riflesso) { ctx.save(); ctx.beginPath(); ctx.rect(fx, fy, fw, fh); ctx.clip(); opz.riflesso(ctx, fx, fy, fw, fh); ctx.restore(); }
    else { const c = luce.cielo; R(ctx, fx, fy, fw, 3, c[0]); R(ctx, fx, fy + 3, fw, 3, c[1]); R(ctx, fx, fy + 6, fw, 3, c[2]); R(ctx, fx, fy + 9, fw, 2, c[3]); }
    if (nFin === opz.vito && opz.testaVito) ctx.drawImage(opz.testaVito, Math.round(fx + fw / 2 - opz.testaVito.width / 2), fy + fh - opz.testaVito.height + 1);
    for (let k = 0; k < 7; k++) R(ctx, fx + 3 + k + (nFin % 2) * 5, fy + 1 + k, 1, 1, 'rgba(255,255,255,0.28)');   // il riflesso a diagonale
    nFin++;
  };
  for (const c of [...centri, c1 + lp]) {
    const fine = c - lp / 2 - 4, spazio = fine - inizio;
    if (spazio > 10) { const n = Math.max(1, Math.round(spazio / 28)), fw = Math.floor((spazio - (n - 1) * 3) / n); for (let i = 0; i < n; i++) finestrino(inizio + i * (fw + 3), fw); }
    inizio = c + lp / 2 + 4;
  }
  for (const c of centri) {
    const px = c - lp / 2, ap = Math.round((opz.porteAperte || 0) * 7);
    R(ctx, px - 1, y + 8, lp + 2, 30, P.grigio[1]);
    if (ap > 0) R(ctx, px, y + 9, lp, 29, P.grigio[0]);
    for (const lx of [px - ap, px + lp / 2 + ap]) {
      R(ctx, lx, y + 9, lp / 2, 29, P.bianco[3]); R(ctx, lx, y + 9, lp / 2, 1, P.bianco[4]); R(ctx, lx, y + 35, lp / 2, 3, P.bianco[1]);
      R(ctx, lx + 2, y + 12, lp / 2 - 4, 10, luce.cielo[1]); R(ctx, lx + 2, y + 18, lp / 2 - 4, 4, luce.cielo[2]);
    }
    R(ctx, px + lp / 2 - 1, y + 6, 2, 1, P.arancio[1]);
  }
  // sottocassa e carrelli
  R(ctx, c0, y + 38, lw, 3, P.grigio[1]); R(ctx, c0, y + 38, lw, 1, P.grigio[2]);
  for (const f of [0.15, 0.85]) {
    const bx = Math.round(c0 + lw * f);
    R(ctx, bx - 16, y + 40, 32, 3, P.grigio[0]); R(ctx, bx - 14, y + 41, 28, 1, P.grigio[2]);
    for (const wx of [bx - 9, bx + 9]) { R(ctx, wx - 3, y + 41, 7, 5, P.grigio[0]); R(ctx, wx - 1, y + 43, 2, 1, P.grigio[3]); }
  }
  // la testa: nera lucida incorniciata di bianco, i baffi verdi, il display arancione, il faro
  if (muso) {
    const d = muso === 'destra' ? 1 : -1, b = muso === 'destra' ? c1 : c0;
    for (let i = 0; i < testa; i++) {
      const xx = muso === 'destra' ? b + i : b - 1 - i, top = y + 2 + Math.max(0, Math.round((i - 9) * 0.7));
      R(ctx, xx, top, 1, 39 - (top - y), P.bianco[i > 14 ? 2 : 3]);
      if (i > 2 && i < testa - 1) {
        const n0 = top + 3, n1 = y + 34;
        R(ctx, xx, n0, 1, n1 - n0, P.nero[i % 4 === 1 ? 3 : 1]);
        if (i === 5 || i === 6) R(ctx, xx, n0 + 2, 1, n1 - n0 - 7, P.nero[3]);
      }
    }
    const lx = muso === 'destra' ? b + 5 : b - 15;
    R(ctx, lx, y + 9, 10, 3, '#14161c'); R(ctx, lx + 1, y + 10, 8, 1, P.arancio[1]);           // il display (LA ESTRELLA)
    for (let k = 0; k < 20; k++) {                                                              // i baffi verdi
      const xx = b + d * (testa - 2 - k * 1.25), yy = y + 33 - Math.round(Math.sin(k / 19 * Math.PI * 0.9) * 7);
      R(ctx, xx, yy, 2, 2, P.verde[k < 4 ? 3 : 2]);
    }
    R(ctx, b + d * (testa - 3), y + 34, 2, 2, '#fff8e0');
    R(ctx, b + d * (testa - 1) - (d > 0 ? 0 : 1), y + 37, 2, 3, P.grigio[1]);
  }
  if (luce.tinta) R(ctx, x, y - 4, L, 50, luce.tinta);
}

/* il treno intero: n carrozze, la testa a destra (va a destra); restituisce la lunghezza */
export function treno(ctx, x, y, n, Lc, opz = {}) {
  for (let i = 0; i < n; i++) {
    const cx = x + i * (Lc + 3);
    carrozza(ctx, cx, y, Lc, { ...opz, muso: i === n - 1 ? 'destra' : i === 0 ? 'sinistra' : null, pantografo: i === 1 && opz.pantografi !== false, vito: i === (opz.carrozzaVito ?? -1) ? opz.vito : -1 });
    if (i < n - 1) { R(ctx, cx + Lc, y + 8, 3, 20, P.grigio[0]); R(ctx, cx + Lc, y + 10, 3, 1, P.grigio[2]); }   // il soffietto tra le carrozze
  }
  return n * (Lc + 3) - 3;
}

/* un treno piccolo, da lontano (la scena della valle): 3 carrozze di "lc" px */
export function trenoLontano(ctx, x, y, lc = 22) {
  for (let i = 0; i < 3; i++) {
    const cx = x + i * (lc + 1);
    R(ctx, cx, y, lc, 5, P.bianco[3]); R(ctx, cx, y, lc, 1, '#ffffff'); R(ctx, cx, y + 4, lc, 1, P.bianco[1]);
    for (let k = 2; k < lc - 2; k += 3) R(ctx, cx + k, y + 1, 2, 2, P.nero[2]);
    R(ctx, cx, y + 3, lc, 1, P.verde[2]);
  }
  R(ctx, x + 3 * (lc + 1) - 1, y, 2, 5, P.nero[1]);
}

/* ── la porta scorrevole dell'interno: x, y in alto a sinistra, 16×30; apertura 0..1; fuori(ctx, x, y, w, h) ── */
/* ── il pantografo sul tetto (cx = il centro, y = il tetto): il braccio a ginocchio che tocca il filo FILO px più su ── */
export const FILO = 16;
export function pantografo(ctx, cx, y) {
  R(ctx, cx - 6, y - 2, 12, 2, P.grigio[1]); R(ctx, cx - 6, y - 2, 12, 1, P.grigio[3]);            // la base con gli isolatori
  R(ctx, cx - 5, y - 3, 1, 1, P.bianco[1]); R(ctx, cx + 4, y - 3, 1, 1, P.bianco[1]);
  for (let k = 0; k <= 7; k++) R(ctx, cx - 4 + k, y - 3 - k, 1, 1, P.grigio[0]);                    // il braccio basso, verso il ginocchio
  for (let k = 0; k <= 6; k++) R(ctx, cx + 3 - Math.round(k * 0.9), y - 10 - k, 1, 1, P.grigio[0]);  // il braccio alto, fino all'archetto
  R(ctx, cx - 7, y - FILO + 1, 14, 1, P.grigio[2]); R(ctx, cx - 8, y - FILO + 2, 1, 1, P.grigio[2]); R(ctx, cx + 7, y - FILO + 2, 1, 1, P.grigio[2]);
}
/* il centro del pantografo di un treno (sulla carrozza di mezzo, come lo mette treno()) */
export function centroPantografo(x, Lc) { return x + (Lc + 3) + Lc / 2; }
/* ── la catenaria: il filo di contatto a yFilo, la fune portante sopra che fa la pancia, i pendini ── */
export function catenaria(ctx, x, w, yFilo, x0 = 0, passo = 96) {
  R(ctx, x, yFilo, w, 1, '#2a2e38');
  for (let k = Math.floor((x - x0) / passo) * passo + x0; k < x + w; k += passo) {
    for (let i = 0; i < passo; i++) {
      const u = i / passo, sag = Math.round(4 * u * (1 - u) * 5), fx = k + i;
      if (fx < x || fx >= x + w) continue;
      R(ctx, fx, yFilo - 9 + sag, 1, 1, '#3a3e4a');
      if (i % 12 === 6) R(ctx, fx, yFilo - 8 + sag, 1, 8 - sag, '#6a6e7a');                   // i pendini
    }
  }
}
/* ── la tettoia della stazione: lamiera grecata verde, la trave di cemento; i pilastri ogni 96 px da x0 fino a y+giu ── */
export function tettoia(ctx, x, y, w, giu, x0) {
  R(ctx, x, y + 6, w, 2, '#6dbe45'); R(ctx, x, y + 8, w, 6, '#3e8e6a');
  for (let gx = x; gx < x + w; gx += 4) R(ctx, gx, y + 8, 1, 6, '#2f7050');
  R(ctx, x, y + 14, w, 2, '#245a40'); R(ctx, x, y + 16, w, 5, '#bdbdb5'); R(ctx, x, y + 16, w, 1, '#d6d6cf'); R(ctx, x, y + 20, w, 1, '#80838a');
  for (let px = x0 + Math.ceil((x - 10 - x0) / 96) * 96; px < x + w; px += 96) {
    R(ctx, px - 1, y + 21, 10, 3, '#a9aaa8');
    R(ctx, px, y + 21, 8, giu - 21, '#bdbdb5'); R(ctx, px, y + 21, 2, giu - 21, '#d6d6cf'); R(ctx, px + 6, y + 21, 2, giu - 21, '#80838a');
  }
}

export const PORTA = { w: 16, h: 30 };
export function porta(ctx, x, y, apertura, fuori) {
  const { w, h } = PORTA, meta = w / 2, ap = Math.round(apertura * (meta - 1));
  R(ctx, x - 1, y - 1, w + 2, h + 1, P.grigio[1]);
  if (ap > 0 && fuori) { ctx.save(); ctx.beginPath(); ctx.rect(x + meta - ap, y, ap * 2, h); ctx.clip(); fuori(ctx, x, y, w, h); ctx.restore(); }
  for (const [lx, verso] of [[x - ap, -1], [x + meta + ap, 1]]) {
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    R(ctx, lx, y, meta, h, '#ccd2dc'); R(ctx, lx, y, meta, 1, '#e8ecf2'); R(ctx, lx + (verso < 0 ? meta - 1 : 0), y, 1, h, '#9aa2b0');
    R(ctx, lx + 2, y + 3, meta - 4, 11, P.grigio[1]); R(ctx, lx + 2, y + 4, meta - 4, 9, '#5a7090'); R(ctx, lx + 3, y + 5, 1, 3, 'rgba(255,255,255,0.35)');
    R(ctx, lx, y + h - 3, meta, 3, '#aab0bc');
    ctx.restore();
  }
}

/* ── dentro la carrozza, in sezione (la parete davanti tolta), a grandezza vera ────────────────────
   x, F = sinistra e pavimento (y); w = larghezza; alta 40 dal pavimento al soffitto, sopra il guscio del tetto.
   opz: porte [{ x, testo }], fuori(ctx, x, y, w, h) = cosa si vede dai finestrini, stazione (quella accesa sulla mappa),
        passeggeri [{ img, x, piedi }] (piedi = y del pavimento sotto di loro; di solito F) */
export const STAZIONI_A = ['NIQUIA', 'BELLO', 'MADERA', 'ACEVEDO', 'TRICENTENARIO', 'CARIBE', 'UNIVERSIDAD', 'HOSPITAL', 'PRADO', 'PARQUE BERRIO',
  'SAN ANTONIO', 'ALPUJARRA', 'EXPOSICIONES', 'INDUSTRIALES', 'POBLADO', 'AGUACATALA', 'AYURA', 'ENVIGADO', 'ITAGUI', 'SABANETA', 'LA ESTRELLA'];
export const INTERNO = { alto: 40 };
/* dove stanno i finestrini (e sotto, i sedili da 32 px): la x sinistra di ognuno; il centro del sedile è x + 14 */
export function sedili(x, w, porte) {
  const vuoti = porte.map((p) => [p.x - 6, p.x + PORTA.w + 6]);
  const libero = (a, b) => vuoti.every(([v0, v1]) => b < v0 || a > v1);
  const out = [];
  for (let fx = x + 8; fx + 28 < x + w; fx += 36) if (libero(fx - 4, fx + 32)) out.push(fx);
  return out;
}
export function interno(ctx, x, F, w, opz = {}) {
  const porte = opz.porte || [], C = F - INTERNO.alto;
  // il guscio del tetto (in sezione), con le macchine dell'aria condizionata
  R(ctx, x, C - 5, w, 5, P.bianco[3]); R(ctx, x, C - 5, w, 1, '#ffffff'); R(ctx, x, C - 1, w, 1, P.bianco[1]);
  for (let ax = x + 30; ax < x + w - 40; ax += 120) { R(ctx, ax, C - 9, 30, 4, P.grigio[4]); R(ctx, ax, C - 9, 30, 1, P.grigio[5]); }
  // il soffitto con le luci
  R(ctx, x, C, w, 3, '#d4d8e0'); for (let lx = x + 6; lx < x + w - 6; lx += 40) R(ctx, lx, C + 1, 30, 1, '#fffef2');
  // la parete
  R(ctx, x, C + 3, w, F - C - 3, '#c8d0dc'); R(ctx, x, C + 3, w, 1, '#b8c0cc');
  // la mappa della linea A, sottile
  R(ctx, x + 2, C + 4, w - 4, 3, '#f4f6f8'); R(ctx, x + 4, C + 5, w - 8, 1, P.verde[2]);
  const n = STAZIONI_A.length, att = STAZIONI_A.indexOf(opz.stazione || 'AYURA');
  for (let i = 0; i < n; i++) { const sx = Math.round(x + 5 + (w - 10) * i / (n - 1)); R(ctx, sx, C + 4, 1, 3, i === att ? P.arancio[1] : P.verde[1]); }
  // il corrimano e le maniglie
  R(ctx, x, C + 9, w, 1, '#e8ecf2');
  for (let hx = x + 8; hx < x + w; hx += 12) { R(ctx, hx, C + 10, 1, 2, '#3a3e4a'); R(ctx, hx - 1, C + 12, 3, 2, '#e8ecf2'); }
  // i finestrini (dove non ci sono porte) e i sedili blu sotto
  for (const fx of sedili(x, w, porte)) {
    R(ctx, fx - 1, F - 29, 30, 14, P.grigio[2]);
    ctx.save(); ctx.beginPath(); ctx.rect(fx, F - 28, 28, 12); ctx.clip();
    if (opz.fuori) opz.fuori(ctx, fx, F - 28, 28, 12); else R(ctx, fx, F - 28, 28, 12, '#6a8cb0');
    ctx.restore();
    R(ctx, fx, F - 28, 28, 1, 'rgba(255,255,255,0.35)');
    R(ctx, fx - 2, F - 13, 32, 7, P.sedile[2]); R(ctx, fx - 2, F - 13, 32, 1, P.sedile[3]);      // lo schienale
    for (let sc = fx + 8; sc < fx + 28; sc += 8) R(ctx, sc, F - 12, 1, 5, P.sedile[1]);
    R(ctx, fx - 2, F - 6, 32, 2, P.sedile[3]); R(ctx, fx - 2, F - 4, 32, 1, P.sedile[0]);        // la seduta
    R(ctx, fx, F - 3, 28, 3, '#8a90a0');
  }
  // le porte (chiuse: quella che si apre la disegna porta() sopra) e il display arancione sopra ognuna
  for (const p of porte) {
    porta(ctx, p.x, F - PORTA.h, 0, null);
    if (p.testo) {
      const tw = p.testo.length * 4 - 1, bx = Math.round(p.x + PORTA.w / 2 - tw / 2 - 2);
      R(ctx, bx, F - PORTA.h - 8, tw + 4, 7, '#14161c'); R(ctx, bx, F - PORTA.h - 8, tw + 4, 1, '#2a2e38');
      scrivi(ctx, p.testo, bx + 2, F - PORTA.h - 7, P.arancio[1]);
    }
  }
  // i pali d'acciaio, ai lati delle porte (dove ci si regge per scendere)
  for (const p of porte) for (const px of [p.x - 6, p.x + PORTA.w + 5]) { R(ctx, px, C + 9, 1, F - C - 9, '#e8ecf2'); R(ctx, px + 1, C + 9, 1, F - C - 9, '#9aa0ac'); }
  // il pavimento, la luce dei finestrini, le strisce gialle davanti alle porte
  R(ctx, x, F, w, 3, '#5a5e6a'); R(ctx, x, F, w, 1, '#8a8e9a');
  for (const p of porte) R(ctx, p.x - 1, F, PORTA.w + 2, 1, P.giallo[1]);
  // sotto il pavimento: il telaio, i carrelli, le rotaie
  R(ctx, x, F + 3, w, 5, P.grigio[1]); R(ctx, x, F + 3, w, 1, P.grigio[2]);
  for (const f of [0.12, 0.88]) {
    const bx = Math.round(x + w * f);
    R(ctx, bx - 16, F + 8, 32, 3, P.grigio[0]);
    for (const wx of [bx - 9, bx + 9]) { R(ctx, wx - 3, F + 9, 7, 6, P.grigio[0]); R(ctx, wx - 1, F + 11, 2, 1, P.grigio[3]); }
  }
  // i passeggeri: x = dove sta il centro del corpo (lo sprite è 32 px, il corpo in mezzo); posto = l'indice del sedile
  const posti = sedili(x, w, porte);
  for (const q of opz.passeggeri || []) {
    const cx = q.posto != null ? posti[q.posto] + 14 : q.x;
    ctx.drawImage(q.img, Math.round(cx - 16), Math.round(F - 30));
  }
}

/* ── la banchina di Ayurá: tettoia verde, travi, pilastri, il nome; il treno fermo dietro ──────────────
   x, y, w, h: il rettangolo; suolo = la y (relativa) del piano della banchina; opz.treno = { x, porteAperte } */
export function banchina(ctx, x, y, w, h, suolo, opz = {}) {
  const luce = LUCI[opz.luce || 'giorno'];
  // il treno dietro, fermo (o che arriva): le ruote sotto il bordo della banchina
  if (opz.treno) treno(ctx, x + opz.treno.x, y + suolo - 44, opz.treno.n || 3, opz.treno.L || 230, { luce: opz.luce, porteAperte: opz.treno.porteAperte || 0, vito: -1, pantografi: opz.pantografi });
  // la tettoia: lamiera grecata verde (il bordo davanti), le travi di cemento, i pilastri
  // (la catenaria e il pantografo li disegna catenariaBanchina, dopo, senza il contorno)
  tettoia(ctx, x, y, w, suolo, (opz.x0 ?? x) + 30);
  // il cartello col nome della stazione, appeso alla trave
  if (opz.nome) {
    const nx = x + (opz.nomeX ?? w / 2), tw = opz.nome.length * 4 + 9;
    R(ctx, nx - tw / 2 + 3, y + 21, 1, 6, '#2a2e38'); R(ctx, nx + tw / 2 - 4, y + 21, 1, 6, '#2a2e38');
    R(ctx, nx - tw / 2 - 1, y + 26, tw + 2, 11, '#10213a'); R(ctx, nx - tw / 2, y + 27, tw, 9, '#1f5fa8'); R(ctx, nx - tw / 2, y + 27, tw, 1, '#3d7fd0');
    scrivi(ctx, opz.nome, nx - tw / 2 + 5, y + 29, '#ffffff');
  }
  // la banchina: il piano in graniglia (visto un po' dall'alto) con la striscia gialla verso i binari, il bordo davanti
  R(ctx, x, y + suolo, w, 6, '#c8c8c0');
  for (let k = 0; k < w; k += 3) R(ctx, x + k + ((k * 7) % 3), y + suolo + 1 + ((k * 5) % 4), 1, 1, (k % 2) ? '#a8a8a0' : '#dcdcd4');
  R(ctx, x, y + suolo, w, 1, P.giallo[1]); for (let k = 0; k < w; k += 2) R(ctx, x + k, y + suolo + 1, 1, 1, P.giallo[0]);
  R(ctx, x, y + suolo + 6, w, h - suolo - 6, '#9e9e96'); R(ctx, x, y + suolo + 6, w, 1, '#80838a');
  for (let k = 0; k < w; k += 32) R(ctx, x + k, y + suolo + 7, 1, h - suolo - 7, '#8a8a84');
  if (luce.tinta) R(ctx, x, y, w, h, luce.tinta);
}
