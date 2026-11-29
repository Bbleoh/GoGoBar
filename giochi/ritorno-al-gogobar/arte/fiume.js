/* ════════════════════════════════════════════════════════════════
   IL RÍO MEDELLÍN sotto la passerella di Ayurá: il canale di cemento e l'acqua torbida che scorre.
     fondaleFiume()  fermo, nel fondale della stanza: le due sponde inclinate di cemento (con la riga scura
                     dell'acqua alta e l'erba in cima), i piloni del ponte sotto l'impalcato
     disegnaAcqua()  a ogni frame, davanti a Vito: l'acqua verde-marrone a bande, le strisce chiare che vanno
                     con la corrente (più veloci in superficie), il riflesso del cielo sul pelo dell'acqua,
                     la schiuma contro i piloni e la scia dietro; e intorno a Vito, se ci è caduto, l'anello di schiuma
   f = { y (il pelo dell'acqua), y1 (il fondo della stanza), sponde: [x0, x1], piloni: [x...], impalcato (y sotto il ponte),
         argine (y della cima delle sponde, a livello della strada; o [sinistra, destra]), verso }
════════════════════════════════════════════════════════════════ */
const argine = (f, lato) => (Array.isArray(f.argine) ? f.argine[lato < 0 ? 0 : 1] : f.argine ?? f.impalcato);
const R = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const ACQUA = ['#38463a', '#425140', '#4f5f49', '#5e6f54', '#7a8a68', '#a9b79c'];   // torbida, verde oliva
const CEMENTO = ['#5e5b52', '#77746a', '#8f8c80', '#a8a597', '#c2bfb0'];
export const PILONE = 16;

// un numero a caso ma sempre lo stesso per (a, b): le strisce restano dove sono mentre scorrono
const h2 = (a, b) => { let n = (a * 374761393 + b * 668265263) | 0; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

export function fondaleFiume(ctx, f) {
  const [s0, s1] = f.sponde, giu = f.y1, su = f.impalcato;
  // le sponde: muri di cemento un po' inclinati verso l'acqua (più stretti in basso), dalla strada in giù
  for (const [lato, xs] of [[-1, s0], [1, s1]]) {
    const cima = argine(f, lato);
    for (let y = cima; y < giu; y++) {
      const k = (y - cima) / (giu - cima), dx = Math.round(k * 6) * -lato;          // la scarpata
      const bordo = xs + dx, x0 = lato < 0 ? (f.x0 ?? bordo - 40) : bordo, w = lato < 0 ? bordo - x0 : (f.x1 ?? bordo + 40) - bordo;   // fino al bordo della stanza
      let tono = y < f.y - 7 ? 3 : y < f.y ? 1 : 0;                                // la riga scura dove arriva l'acqua alta
      if (y - cima < 2) tono = 4;                                                  // il cordolo in cima, preso dalla luce
      R(ctx, x0, y, w, 1, CEMENTO[tono]);
      R(ctx, lato < 0 ? bordo - 2 : bordo, y, 2, 1, CEMENTO[tono + 1] || CEMENTO[4]);   // lo spigolo, preso dalla luce
      if ((y - cima) % 9 === 0) R(ctx, x0, y, w, 1, CEMENTO[Math.max(0, tono - 1)]); // i giunti delle lastre
    }
    // un tubo di scarico che esce dal muro, con la macchia sotto
    const tx = lato < 0 ? s0 - 10 : s1 + 6, ty = f.y - 18;
    if (ty > cima + 3) { R(ctx, tx, ty, 5, 4, '#3a3a36'); R(ctx, tx + 1, ty + 1, 3, 2, '#1e1e1c'); R(ctx, tx + 1, ty + 4, 3, 9, 'rgba(60,62,40,0.35)'); }
  }
  // i piloni del ponte: cemento, la luce da sinistra, il capitello sotto l'impalcato, la macchia scura in basso
  for (const px of f.piloni) {
    const x = px - PILONE / 2;
    R(ctx, x - 2, su, PILONE + 4, 4, CEMENTO[2]); R(ctx, x - 2, su + 3, PILONE + 4, 1, CEMENTO[1]);
    R(ctx, x, su + 4, PILONE, giu - su - 4, CEMENTO[2]);
    R(ctx, x, su + 4, 3, giu - su - 4, CEMENTO[3]); R(ctx, x + PILONE - 3, su + 4, 3, giu - su - 4, CEMENTO[1]);
    R(ctx, x, f.y - 7, PILONE, 7, CEMENTO[1]); R(ctx, x, f.y - 7, 3, 7, CEMENTO[2]);
    R(ctx, x + 3, su + 4, PILONE - 6, 2, CEMENTO[0]);                               // l'ombra del capitello
    for (let k = 0; k < 4; k++) R(ctx, x + 4 + k * 3, f.y - 12 - (k % 2) * 5, 1, 3, 'rgba(70,90,50,0.6)');   // muschio
  }
}

/* i fili sottili, da disegnare senza il contorno (il "sopra" dei fondali): in cima alle sponde, a livello della strada,
   la ringhiera verde del lungofiume e l'erba */
export function filiFiume(ctx, f) {
  const [s0, s1] = f.sponde;
  for (const lato of [-1, 1]) {
    const cima = argine(f, lato), rx0 = lato < 0 ? s0 - 40 : s1, rx1 = rx0 + 40;
    R(ctx, rx0, cima - 7, 40, 1, '#2e6a44'); R(ctx, rx0, cima - 4, 40, 1, '#2e6a44');
    for (let px = rx0 + 2; px < rx1; px += 6) R(ctx, px, cima - 7, 1, 7, '#24543a');
    for (let i = 0; i < 34; i++) {
      const gx = rx0 + 3 + Math.floor(h2(i, lato + 7) * 34), gh = 1 + Math.floor(h2(i, 3) * 4);
      R(ctx, gx, cima - gh + 1, 1, gh, h2(i, 5) < 0.5 ? '#3f7a32' : '#5a9a3c');
    }
  }
}

/* v = la camera, t = il tempo; galleggia = Vito nell'acqua ({ x, t }) o null */
export function disegnaAcqua(ctx, f, v, t, galleggia = null) {
  const [s0, s1] = f.sponde, x0 = Math.max(s0 - 8, v.x - 2), x1 = Math.min(s1 + 8, v.x + 330);
  if (x1 <= x0 || f.y - v.y > 190 || f.y1 - v.y < -4) return;
  const corrente = 34 * f.verso;
  // il corpo dell'acqua a bande (più scuro in fondo), dentro la scarpata delle sponde
  const giu = f.y1, c0 = argine(f, -1), c1 = argine(f, 1);
  for (let y = f.y; y < giu; y++) {
    const a = s0 + Math.round((y - c0) / (giu - c0) * 6) - 1, b = s1 - Math.round((y - c1) / (giu - c1) * 6) + 1;
    const d = y - f.y, tono = d < 2 ? 3 : d < 6 ? 2 : d < 12 ? 1 : 0;
    R(ctx, Math.max(a, x0) - v.x, y - v.y, Math.min(b, x1) - Math.max(a, x0), 1, ACQUA[tono]);
  }
  // le strisce che vanno con la corrente: più lunghe e veloci in superficie, rade e lente in fondo
  for (let y = f.y + 1; y < giu; y += 2) {
    const d = y - f.y, vel = corrente * (1 - Math.min(0.7, d / 30)), passo = 22 + d;
    const off = ((t * vel) % passo + passo) % passo;
    for (let gx = Math.floor((x0 - off) / passo) * passo; gx < x1; gx += passo) {
      const cella = Math.round(gx / passo), r = h2(cella, y);
      if (r > 0.55) continue;
      const lx = gx + off + Math.floor(r * passo * 0.6), lw = 2 + Math.floor(h2(y, cella) * (d < 4 ? 6 : 3));
      if (lx + lw < s0 || lx > s1) continue;
      R(ctx, lx - v.x, y - v.y, lw, 1, d < 4 ? ACQUA[5] : ACQUA[d < 10 ? 3 : 2]);
    }
  }
  // i riflessi: i piloni (colonne scure che tremano) e il cielo (lampi azzurri radi, appena sotto il pelo)
  for (const px of f.piloni) for (let y = f.y + 1; y < Math.min(giu, f.y + 14); y++) {
    const dx = Math.round(Math.sin(y * 1.3 + t * 5) * (1 + (y - f.y) * 0.08));
    ctx.globalAlpha = 0.55 * (1 - (y - f.y) / 16); R(ctx, px - PILONE / 2 + dx - v.x, y - v.y, PILONE, 1, '#2a3428');
  }
  ctx.globalAlpha = 1;
  for (let y = f.y + 2; y < f.y + 6; y++) {
    const passo = 17 + (y - f.y) * 5, off = ((t * corrente * 0.5) % passo + passo) % passo;
    for (let gx = Math.floor((x0 - off) / passo) * passo; gx < x1; gx += passo) {
      const cella = Math.round(gx / passo); if (h2(cella, y + 99) > 0.4) continue;
      const lx = gx + off; if (lx < s0 || lx > s1) continue;
      R(ctx, lx - v.x, y - v.y, 2 + Math.floor(h2(y, cella + 5) * 4), 1, '#93aeb4');
    }
  }
  // il pelo dell'acqua: il riflesso del cielo, con le increspature che scorrono
  for (let x = Math.floor(x0); x < x1; x++) {
    if (x < s0 || x > s1) continue;
    const onda = Math.sin((x - t * corrente * 1.4) * 0.21) + 0.6 * Math.sin((x + t * 9) * 0.53);
    R(ctx, x - v.x, f.y - v.y - (onda > 1.1 ? 1 : 0), 1, 1, onda > 1.1 ? '#eef2ea' : '#b4c6c0');
  }
  // contro i piloni: la schiuma a monte (che si agita) e la scia a valle
  for (const px of f.piloni) {
    const monte = px - (PILONE / 2 + 1) * f.verso, valle = px + (PILONE / 2) * f.verso;
    for (let k = 0; k < 6; k++) {
      const fx = monte - f.verso * Math.floor(h2(k, Math.floor(t * 8)) * 4), fy = f.y - 1 + Math.floor(h2(Math.floor(t * 8), k) * 3);
      R(ctx, fx - v.x, fy - v.y, 1, 1, k % 2 ? '#f2f4ee' : '#d4dacf');
    }
    for (let i = 0; i < 26; i++) {                                                  // la scia: due righe chiare che si aprono
      const sx = valle + f.verso * i, aperto = Math.floor(i / 5), luce = ((i + Math.floor(t * 20)) % 6) < 3;
      if (!luce) continue;
      R(ctx, sx - v.x, f.y + 1 + aperto - v.y, 1, 1, '#c9cfba'); R(ctx, sx - v.x, f.y + 2 + aperto * 2 - v.y, 1, 1, ACQUA[4]);
    }
  }
  // qualche foglia e un ramo che passano portati dalla corrente
  for (let k = 0; k < 3; k++) {
    const lung = s1 - s0, fx = s0 + (((t * corrente * 0.9 + k * lung / 3) % lung) + lung) % lung, by = Math.round(Math.sin(t * 3 + k) * 0.6);
    if (k === 1) { R(ctx, fx - v.x, f.y - 1 + by - v.y, 6, 1, '#5a4030'); R(ctx, fx + 2 - v.x, f.y - 2 + by - v.y, 1, 1, '#5a4030'); }
    else { R(ctx, fx - v.x, f.y - 1 + by - v.y, 2, 1, '#4f8a38'); R(ctx, fx + 1 - v.x, f.y - 2 + by - v.y, 1, 1, '#6aa848'); }
  }
  // Vito nell'acqua: l'anello di schiuma intorno, che si allarga e si richiude col su e giù
  if (galleggia) {
    const w = 5 + Math.round(Math.sin(galleggia.t * 7) * 1.2);
    for (let dx = -w; dx <= w; dx++) {
      const bordo = Math.abs(dx) >= w - 1;
      R(ctx, galleggia.x + dx - v.x, f.y - v.y - (bordo ? 0 : 1), 1, 1, bordo ? '#f4f6f0' : 'rgba(236,240,230,0.8)');
    }
    R(ctx, galleggia.x - w - 3 - v.x, f.y + 1 - v.y, 2, 1, '#d4dacf'); R(ctx, galleggia.x + w + 2 - v.x, f.y + 1 - v.y, 2, 1, '#d4dacf');
  }
}
