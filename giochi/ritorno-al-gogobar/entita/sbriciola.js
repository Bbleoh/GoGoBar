/* ════════════════════════════════════════════════════════════════
   LE ROCCE CHE SI SBRICIOLANO (livello 4, la neblina), come i blocchi di Celeste. Una roccia (i tile R attaccati tra loro)
   regge finché Vito non ci sale sopra (o non ci scivola contro): da lì trema per TREMA secondi (si scuote, si crepa, butta
   polvere e sassolini, scricchiola) e poi si sbriciola e cade a pezzi; dopo VIA secondi torna, rimettendosi insieme (se
   Vito non è proprio lì dentro). Sono più chiare delle rocce che reggono, con le crepe: si riconoscono subito.
   Il punto sicuro (dove si riappare dopo le spine o il vuoto) non si segna mai su una di queste rocce (mondo.letale):
   riapparendo lì, la roccia potrebbe non esserci.
     creaSbriciole(m)     → { rocce, aggiorna(dt, vito, ev), ripristina() }   (solo il mondo: lo usa anche l'esploratore dei test)
     suSbriciola(m, v)    → Vito ha sotto i piedi (o accanto, a un passo) una roccia che si sbriciola?
     effettoSbriciole(g)  → il meccanismo per LIVELLO.meccanismi (livelli/laspalmas.js): le aggiorna e le disegna sopra il livello
════════════════════════════════════════════════════════════════ */
import { T } from '../motore/mondo.js';
import { casuale } from '../arte/tile.js';

export const TREMA = 0.6, VIA = 2.4, TORNA = 0.35;

/* le rocce: i gruppi di tile R attaccati tra loro (a destra e a sinistra, sopra e sotto) */
export function creaSbriciole(m) {
  const rocce = [], visto = new Set();
  for (let cy = 0; cy < m.a; cy++) for (let cx = 0; cx < m.l; cx++) {
    if (m.codice(cx, cy) !== 'R' || visto.has(cy * m.l + cx)) continue;
    const tile = [], coda = [[cx, cy]]; visto.add(cy * m.l + cx);
    while (coda.length) {
      const [x, y] = coda.pop(); tile.push([x, y]);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (m.codice(nx, ny) === 'R' && !visto.has(ny * m.l + nx)) { visto.add(ny * m.l + nx); coda.push([nx, ny]); }
      }
    }
    const xs = tile.map((t) => t[0]), ys = tile.map((t) => t[1]);
    rocce.push({ tile, x0: Math.min(...xs) * T, y0: Math.min(...ys) * T, x1: (Math.max(...xs) + 1) * T, y1: (Math.max(...ys) + 1) * T,
                 stato: 'ferma', t: 0, k: rocce.length });
  }
  const metti = (q, tipo) => { for (const [x, y] of q.tile) m.imposta(x, y, tipo); };
  // dove tocca Vito: sotto i piedi (in piedi), o il fianco contro cui scivola
  const sotto = (v, q) => {
    if (v.aTerra) {
      const cy = Math.floor((v.y + 0.5) / T), x0 = Math.floor((v.x - v.w / 2 + 0.01) / T), x1 = Math.floor((v.x + v.w / 2 - 0.01) / T);
      if (Math.abs(v.y - cy * T) < 0.6) for (const [x, y] of q.tile) if (y === cy && x >= x0 && x <= x1) return true;
    }
    if (v.sulMuro) {
      const cx = Math.floor((v.x + v.muroDir * (v.w / 2 + 1)) / T), y0 = Math.floor((v.y - v.h) / T), y1 = Math.floor((v.y - 1) / T);
      for (const [x, y] of q.tile) if (x === cx && y >= y0 && y <= y1) return true;
    }
    return false;
  };
  const dentro = (v, q) => v.x + v.w / 2 > q.x0 && v.x - v.w / 2 < q.x1 && v.y > q.y0 && v.y - v.h < q.y1;
  return {
    rocce,
    aggiorna(dt, v, ev = () => {}) {
      for (const q of rocce) {
        q.t += dt;
        if (q.stato === 'ferma' && sotto(v, q)) { q.stato = 'trema'; q.t = 0; ev('roccia', { q, fase: 'trema' }); }
        else if (q.stato === 'trema' && q.t >= TREMA) { q.stato = 'giu'; q.t = 0; metti(q, 0); ev('roccia', { q, fase: 'giu' }); }
        else if (q.stato === 'giu' && q.t >= VIA && !dentro(v, q)) { q.stato = 'torna'; q.t = 0; ev('roccia', { q, fase: 'torna' }); }
        else if (q.stato === 'torna' && q.t >= TORNA) {
          if (dentro(v, q)) { q.stato = 'giu'; q.t = VIA; continue; }   // (Vito c'è entrato proprio adesso: aspetta)
          q.stato = 'ferma'; q.t = 0; metti(q, 1);
        }
      }
    },
    ripristina() { for (const q of rocce) { q.stato = 'ferma'; q.t = 0; metti(q, 1); } },
  };
}

export function suSbriciola(m, v) {
  const cy = Math.floor((v.y + 0.5) / T);
  for (let x = v.x - v.w / 2 - 4; x <= v.x + v.w / 2 + 4; x += 2) if (m.codice(Math.floor(x / T), cy) === 'R') return true;
  return false;
}

/* ── il disegno: ogni roccia una volta sola, su una tela sua (pietra chiara, il muschio sopra, le crepe che si vedono) ── */
const CONT = '#1a1216';
function dipingiRoccia(q) {
  // la testa di un ago di roccia: piatta sopra (ci si sta), si stringe sotto verso l'ago su cui poggia (lo dipinge la stanza);
  // la pietra più chiara delle rocce che reggono, il muschio sopra, le crepe che si vedono
  const w = q.x1 - q.x0, h = q.y1 - q.y0, c = document.createElement('canvas'); c.width = w + 2; c.height = h + 4;
  const x = c.getContext('2d'), rnd = casuale(q.k * 977 + 13);
  const R = (a, b, ww, hh, col) => { x.fillStyle = col; x.fillRect(a, b, ww, hh); };
  const rientra = (j) => (j < h - 3 ? 0 : j - (h - 4));                 // quanto si stringe ogni riga, nelle ultime tre
  for (let j = 0; j < h; j++) R(1 + rientra(j), 1 + j, w - rientra(j) * 2, 1, '#a8a69a');
  for (let j = 0; j < h; j++) { const k = rientra(j); R(1 + k, 1 + j, 1, 1, '#bcbaac'); R(w - k, 1 + j, 1, 1, '#7e7c72'); }
  R(1, 1, w, 1, '#c8c6b8'); R(4, h - 1, w - 6, 1, '#7e7c72');
  for (let i = 0; i < w * h / 12; i++) { const j = 2 + Math.floor(rnd() * (h - 3)), k = rientra(j); R(1 + k + Math.floor(rnd() * (w - 2 * k)), 1 + j, 1, 1, rnd() < 0.5 ? '#94928a' : '#b8b6aa'); }
  for (let i = 1; i <= w; i++) { const k = rnd(); if (k < 0.75) R(i, 1, 1, k < 0.3 ? 2 : 1, k < 0.4 ? '#5a9a3a' : '#7ab84a'); }   // il muschio sopra, a ciuffi
  for (let cx = 5 + Math.floor(rnd() * 4); cx < w - 2; cx += 7 + Math.floor(rnd() * 4)) {          // le crepe, da sopra a sotto
    let px = cx; for (let y = 2; y < h; y++) { R(px, y, 1, 1, '#4a463e'); if (rnd() < 0.4) px += rnd() < 0.5 ? -1 : 1; }
  }
  // il contorno scuro attorno alla sagoma
  const d = x.getImageData(0, 0, c.width, c.height).data, pieno = (i, j) => i >= 0 && j >= 0 && i < c.width && j < c.height && d[(j * c.width + i) * 4 + 3] > 0;
  x.fillStyle = CONT;
  for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) if (!pieno(i, j) && (pieno(i - 1, j) || pieno(i + 1, j) || pieno(i, j - 1) || pieno(i, j + 1))) x.fillRect(i, j, 1, 1);
  return c;
}

export function effettoSbriciole(g) {
  const s = creaSbriciole(g.mondo), tele = s.rocce.map(dipingiRoccia), pezzi = [];
  const letale = g.mondo.letale;                                      // (chi c'era prima: le strade del livello 2)
  g.mondo.letale = (v) => (letale ? letale(v) : false) || suSbriciola(g.mondo, v);
  let prima = g.vito.vita, sicuro = null;
  const ev = (nome, d) => {
    const q = d.q, cx = (q.x0 + q.x1) / 2;
    if (d.fase === 'trema') { g.audio.suona('atterra', 0.35, 0.6); g.polvere(cx, q.y1, 6, 0.6, ['#b8b6aa', '#94928a', '#7e7c72']); }
    if (d.fase === 'giu') {                                           // a pezzi: i sassi cadono girando
      g.audio.suona('pesante', 0.45, 1.4); g.cam.trema(1, 0.12);
      const rnd = casuale(q.k * 31 + Math.floor(q.t * 100));
      for (let x = q.x0; x < q.x1; x += 4) for (let y = q.y0; y < q.y1; y += 4)
        pezzi.push({ x: x + 2, y: y + 2, vx: (rnd() - 0.5) * 50, vy: -20 - rnd() * 40, vita: 1.2, col: rnd() < 0.5 ? '#a8a69a' : '#7e7c72', d: 2 + Math.floor(rnd() * 2) });
    }
    if (d.fase === 'torna') g.polvere(cx, q.y1, 4, 0.4, ['#c8c6b8', '#a8a69a']);
  };
  return {
    sbriciole: s,
    aggiorna(dt) {
      // perdendo una vita (le spine, il vuoto) o ripartendo dai musicanti, le rocce tornano tutte
      if (g.vito.vita < prima || (sicuro && (g.vito.sicuro !== sicuro) && Math.hypot(g.vito.x - sicuro.x, g.vito.y - sicuro.y) > 64)) s.ripristina();
      prima = g.vito.vita; sicuro = g.vito.sicuro;
      s.aggiorna(dt, g.vito, ev);
      for (const p of pezzi) { p.vy += 600 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vita -= dt; }
      for (let i = pezzi.length - 1; i >= 0; i--) if (pezzi[i].vita <= 0) pezzi.splice(i, 1);
    },
    disegna(ctx, v, t) {
      s.rocce.forEach((q, i) => {
        if (q.x1 < v.x - 8 || q.x0 > v.x + 330 || q.y1 < v.y - 8 || q.y0 > v.y + 190) return;
        let dx = 0, dy = 0, a = 1;
        if (q.stato === 'giu') return;
        if (q.stato === 'trema') { const k = q.t / TREMA; dx = Math.round(Math.sin(t * 70 + i) * (1 + k)); dy = Math.round(Math.cos(t * 53) * k); }
        if (q.stato === 'torna') a = Math.min(1, q.t / TORNA);
        ctx.globalAlpha = a; ctx.drawImage(tele[i], Math.round(q.x0 - 1 - v.x + dx), Math.round(q.y0 - 1 - v.y + dy)); ctx.globalAlpha = 1;
        if (q.stato === 'trema') {                                    // le crepe si aprono: righe chiare che si allargano
          const k = q.t / TREMA; ctx.fillStyle = `rgba(255,250,230,${(0.25 + k * 0.5).toFixed(2)})`;
          for (let x = q.x0 + 4; x < q.x1 - 2; x += 7) ctx.fillRect(Math.round(x - v.x + dx), Math.round(q.y0 + 1 - v.y + dy), 1, Math.round((q.y1 - q.y0 - 2) * k));
          if (Math.floor(t * 20) % 3 === 0) { ctx.fillStyle = '#94928a'; ctx.fillRect(Math.round(q.x0 + ((t * 97) % (q.x1 - q.x0)) - v.x), Math.round(q.y1 + 1 + (t * 40) % 6 - v.y), 1, 1); }
        }
      });
      for (const p of pezzi) { ctx.fillStyle = p.col; ctx.fillRect(Math.round(p.x - v.x), Math.round(p.y - v.y), p.d, p.d); }
    },
  };
}
