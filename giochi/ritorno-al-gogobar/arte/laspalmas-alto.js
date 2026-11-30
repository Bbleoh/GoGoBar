/* ════════════════════════════════════════════════════════════════
   LIVELLO 4 · LAS PALMAS, LA PARTE ALTA: le stanze 7–12 dipinte (le stanze: livelli/laspalmas-alto.js).
   Stesso stile del resto: pixel col contorno scuro, luce da sinistra in alto, toni a bande. Ogni stanza ha due mani:
     ARTE_ALTO[nome](ctx, r, m)    la stanza (il "disegna" dei fondali, come dipingiModa): i pieni T/K coi loro materiali
                                   (la terra del bosco, la roccia muschiosa, il cemento dei muri di contenimento, l'asfalto),
                                   le piattaforme j/e/i come cose vere (rami, tronchi, cartelli, tettoie, serre) e le cose
                                   piantate lì; tile.js poi fa il contorno scuro attorno a tutto
     SFONDO_ALTO[nome](ctx, r, m)  quel che sta dietro (il "sopra" dei fondali: si dipinge dietro a quel che c'è già, senza
                                   contorno): il bosco lontano, i tronchi dei pini dietro i loro rami, il chiosco, la fonda,
                                   l'aeroporto. Lo sfondo approvato (le Ande, la città) resta com'è: qui si lascia vuoto dove
                                   si deve vedere (il mirador soprattutto)
   r = il rettangolo della stanza (px), m = il mondo. Le rocce che si sbriciolano (R) qui non si dipingono: le disegna
   entita/sbriciola.js, perché spariscono. Le cose che si muovono (l'acqua, i lampioni che si accendono, il fuoco, le luci
   dell'aeroporto) le disegna VIVO_ALTO, in fondo a questo file (un effetto per stanza, per LIVELLO.effetti).
════════════════════════════════════════════════════════════════ */
import { T } from '../motore/mondo.js';
import { R, h2, tono } from './moda.js';
import { scrivi } from './scena.js';

const X = (r, k) => r.x0 + k * T, Y = (r, k) => r.y0 + k * T;

/* ════════════ i colori ════════════ */
export const PAL = {
  terra: ['#2e1c14', '#3e2618', '#523222', '#66402a', '#7c5236'],
  erba: ['#24481e', '#2e5e24', '#3e7a2a', '#5a9a34', '#7ab84a', '#a8d060'],
  roccia: ['#2e3430', '#424a44', '#59645c', '#717e74', '#8e9a8e', '#aab4a6'],
  muschio: ['#2a4a1e', '#3e6a28', '#5a8a34', '#7aac44', '#a2cc5a'],
  cemento: ['#5e5a52', '#78746a', '#949086', '#aeaa9e', '#c8c4b8', '#dedad0'],
  asfalto: ['#222228', '#2c2c34', '#383840', '#46464e'],
  legno: ['#3a2214', '#55331e', '#74482a', '#946038', '#b47c4c'],
  eucalipto: ['#6e6658', '#8e8676', '#aea492', '#cec2ac', '#e6dcc4'],
  ago: ['#16301a', '#1e4222', '#2a5a2c', '#3a7638', '#4e9448'],
};

/* le stanze si iscrivono qui, ognuna in fondo alla sua parte: ARTE_ALTO[nome], SFONDO_ALTO[nome], VIVO_ALTO[nome] */
export const ARTE_ALTO = {}, SFONDO_ALTO = {}, VIVO_ALTO = {};

/* ════════════ quel che si muove: VIVO_ALTO[nome](g) → un effetto per LIVELLO.effetti, uno per stanza (in fondo a ogni stanza) ════════════
   il ruscello del bosco e le lucciole; i lampioni del mirador che si accendono uno dopo l'altro quando arriva Vito, le
   lampadine del chiosco, il vapore del canelazo; il fuoco della fonda (le fiamme, le scintille, il fumo dal comignolo);
   le luci dell'aeroporto (le piste, il faro che gira, un aereo che arriva). Le luci (gli aloni) si disegnano davanti a tutto,
   così di sera e di notte restano accese anche sotto il velo scuro. */
const LUCINE = ['#ff4a4a', '#5ad25a', '#ffd84a', '#5aa8ff', '#ff8ad8'];
function alone(ctx, x, y, r, col, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
const vista = (r, v, m = 0) => r && r.x1 > v.x - m && r.x0 < v.x + 320 + m && r.y1 > v.y && r.y0 < v.y + 180;
const stanzaDi = (g, nome) => g.STANZE.find((q) => q.nome === nome);

/* ════════════ i pieni: ogni tile T/K col suo materiale (coordinate globali: i disegni continuano) ════════════ */
// info del tile: aria sopra / sotto / a sinistra / a destra, e quanto è profondo dalla superficie di sopra
function infoTile(m, cx, cy) {
  const pieno = (x, y) => m.tipo(x, y) === 1 && m.codice(x, y) !== 'R';
  let prof = 0; while (prof < 6 && pieno(cx, cy - prof - 1)) prof++;
  return { su: !pieno(cx, cy - 1), giu: !pieno(cx, cy + 1), sx: !pieno(cx - 1, cy), dx: !pieno(cx + 1, cy), prof };
}
const MAT = {
  // la terra del bosco: rosso-bruna, coi sassolini e le radici; sopra l'erba e le felci basse; ai lati le radici che pendono
  terra(ctx, x, y, cx, cy, i) {
    const P = PAL.terra;
    for (let yy = 0; yy < 8; yy++) for (let xx = 0; xx < 8; xx++) {
      const gx = x + xx, gy = y + yy, n = h2(gx >> 1, gy >> 1);
      R(ctx, gx, gy, 1, 1, P[1 + Math.min(3, Math.floor(n * 2.4 + (i.prof === 0 && yy < 4 ? 1 : 0)))]);
    }
    const sa = h2(cx, cy * 3);
    if (sa < 0.12) { const sx = x + 1 + Math.floor(h2(cy, cx) * 5), sy = y + 2 + Math.floor(h2(cx * 2, cy) * 4), w = sa < 0.05 ? 3 : 2; R(ctx, sx, sy, w, 2, '#7a6a5a'); R(ctx, sx, sy, 1, 1, '#9a8a76'); }   // un sasso nella terra
    if (h2(cx * 5, cy) < 0.35) { const rx = x + Math.floor(h2(cx, cy) * 6); for (let k = 0; k < 6; k++) R(ctx, rx + (k % 3 === 2 ? 1 : 0), y + k, 1, 1, '#2a1a10'); }   // una radice
    if (i.su) {                                                        // l'erba in cima: due righe e i fili che spuntano
      R(ctx, x, y, 8, 2, PAL.erba[3]); R(ctx, x, y, 8, 1, PAL.erba[4]); R(ctx, x, y + 2, 8, 1, PAL.erba[1]);
      for (let k = 0; k < 8; k++) if (h2(x + k, cy) < 0.45) R(ctx, x + k, y - 1 - (h2(x + k, 7) < 0.3 ? 1 : 0), 1, 1 + (h2(x + k, 7) < 0.3 ? 1 : 0), PAL.erba[2 + Math.floor(h2(k, x) * 3)]);
    }
    if (i.sx) { R(ctx, x, y, 1, 8, P[0]); if (!i.su) R(ctx, x + 1, y + 2, 1, 3, '#2a1a10'); }
    if (i.dx) R(ctx, x + 7, y, 1, 8, P[0]);
    if (i.giu) { R(ctx, x, y + 7, 8, 1, P[0]); if (h2(cx, cy + 9) < 0.5) { R(ctx, x + 3, y + 8, 1, 3, '#3a2414'); R(ctx, x + 4, y + 10, 1, 2, '#3a2414'); } }   // le radici sotto
  },
  // la roccia muschiosa: grigio-verde a placche, le crepe, il muschio in cima e colato sui fianchi
  roccia(ctx, x, y, cx, cy, i) {
    const P = PAL.roccia;
    for (let yy = 0; yy < 8; yy++) for (let xx = 0; xx < 8; xx++) {
      const gx = x + xx, gy = y + yy, pl = h2(gx >> 2, (gy + ((gx >> 2) & 1) * 2) >> 2), luce = (i.sx && xx < 2 ? 1 : 0) - (i.dx && xx > 5 ? 1 : 0) - (i.giu && yy > 5 ? 1 : 0);
      R(ctx, gx, gy, 1, 1, P[Math.max(1, Math.min(4, 2 + Math.floor(pl * 2.2) + luce))]);
    }
    if (h2(cx * 3, cy) < 0.4) { let px = x + 1 + Math.floor(h2(cx, cy * 7) * 5); for (let k = 0; k < 8; k++) { R(ctx, px, y + k, 1, 1, P[0]); if (h2(px, k) < 0.4) px += h2(k, px) < 0.5 ? -1 : 1; } }   // la crepa
    if (i.su) {
      R(ctx, x, y, 8, 2, PAL.muschio[3]); R(ctx, x, y, 8, 1, PAL.muschio[4]);
      for (let k = 0; k < 8; k++) if (h2(x + k, cy + 3) < 0.5) R(ctx, x + k, y + 2, 1, 1 + Math.floor(h2(k, x + 1) * 3), PAL.muschio[2]);   // il muschio che cola
    } else if (h2(cx, cy * 11) < 0.25) R(ctx, x + 2, y + 2, 3, 2, PAL.muschio[2]);
    if (i.sx && h2(cx, cy + 4) < 0.5) R(ctx, x, y + 1, 1, 5, PAL.muschio[1]);
  },
  // il cemento dei muri di contenimento: i casseri (le righe ogni 8), i lloraderos (i tubi di scolo), le colature scure
  cemento(ctx, x, y, cx, cy, i) {
    const P = PAL.cemento;
    for (let yy = 0; yy < 8; yy++) for (let xx = 0; xx < 8; xx++) {
      const gx = x + xx, gy = y + yy, n = h2(gx >> 1, gy >> 1);
      R(ctx, gx, gy, 1, 1, P[3 + (n < 0.3 ? -1 : 0) + (i.sx && xx < 1 ? 1 : 0) - (i.dx && xx > 6 ? 1 : 0)]);
    }
    if (cy % 2 === 0) R(ctx, x, y + 7, 8, 1, P[2]);                   // il giunto dei casseri, ogni due
    if (cx % 4 === 0) R(ctx, x, y, 1, 8, P[2]);
    if (cx % 4 === 2 && cy % 3 === 1 && !i.su) { R(ctx, x + 2, y + 2, 3, 3, '#2a2824'); R(ctx, x + 2, y + 2, 3, 1, P[1]); R(ctx, x + 3, y + 5, 1, 3, 'rgba(60,80,40,0.55)'); R(ctx, x + 2, y + 6, 3, 2, 'rgba(70,100,50,0.35)'); }   // il lloradero, col verde sotto
    if (h2(cx * 7, cy) < 0.18) R(ctx, x + Math.floor(h2(cx, cy * 5) * 7), y, 1, 8, 'rgba(60,54,46,0.25)');   // la colatura
    if (i.su) { R(ctx, x, y, 8, 1, P[5]); R(ctx, x, y + 1, 8, 1, P[4]); }
  },
};
/* dipinge i pieni della stanza; materiale(cod, x, y) (tile della stanza) → nome in MAT */
function pieni(ctx, r, m, materiale) {
  const c0 = r.x0 / T, r0 = r.y0 / T, c1 = r.x1 / T, r1 = r.y1 / T;
  for (let cy = r0; cy < r1; cy++) for (let cx = c0; cx < c1; cx++) {
    const cod = m.codice(cx, cy);
    if (cod !== 'T' && cod !== 'K') continue;
    MAT[materiale(cod, cx - c0, cy - r0)](ctx, cx * T, cy * T, cx, cy, infoTile(m, cx, cy));
  }
}
/* le file di piattaforme (j e i) della stanza: [{ cod, x0, x1, y }] in tile della stanza */
function file(r, m, codici = 'jei') {
  const out = [], c0 = r.x0 / T, r0 = r.y0 / T;
  for (let cy = r0; cy < r.y1 / T; cy++) for (let cx = c0; cx < r.x1 / T; cx++) {
    const cod = m.codice(cx, cy);
    if (!codici.includes(cod) || m.codice(cx - 1, cy) === cod) continue;
    let e = cx; while (m.codice(e + 1, cy) === cod) e++;
    out.push({ cod, x0: cx - c0, x1: e - c0, y: cy - r0 });
  }
  return out;
}
/* la riga del pavimento sotto (x, y) px: dove arriva un palo che scende */
function terraSotto(m, x, y) { let yy = y; while (yy < m.altezza && m.tipo(Math.floor(x / T), Math.floor(yy / T)) !== 1) yy++; return yy; }

/* ════════════ i pezzi: piattaforme (la loro riga di sopra è dove si sta) e cose piantate ════════════ */
// il palco di un pino (i rami che girano attorno al tronco, tutti alla stessa altezza): una gonna di aghi, spessa vicino al
// tronco e sottile alle punte, coi ciuffi che pendono sotto e qualche pigna; sopra, la riga y, è dove si sta
function palcoPino(ctx, x0, x1, y, cx, seme = 1) {
  const meta = Math.max(cx - x0, x1 - cx);
  for (let x = x0; x < x1; x++) {
    const u = Math.min(1, Math.abs(x + 0.5 - cx) / meta), h = Math.max(2, Math.round(7 - u * 4.6)), giu = h2(x, seme) < 0.45 ? 1 + (h2(seme, x) < 0.3 ? 1 : 0) : 0;
    for (let k = 0; k < h + giu; k++) R(ctx, x, y + k, 1, 1, PAL.ago[k === 0 ? 4 : k === 1 ? 3 : k < h - 1 ? 2 : k < h ? 1 : 0]);
    if (h2(x * 3, seme) < 0.3) R(ctx, x, y, 1, 1, '#7ab860');                         // la punta chiara di un ciuffo, al sole
  }
  for (let x = cx - meta + 3; x < cx + meta - 3; x++) if (Math.abs(x - cx) > 4 && h2(x, seme + 1) < 0.25) R(ctx, x, y + 3, 1, 1, PAL.legno[1]);   // i rami sotto gli aghi
  for (let x = x0 + 2; x < x1 - 2; x += 5) {                         // le punte dei rami che pendono sotto, a dente di sega
    const u = Math.min(1, Math.abs(x - cx) / meta), h0 = Math.max(2, Math.round(7 - u * 4.6)), l = 2 + Math.floor(h2(x, seme + 2) * 2);
    for (let k = 0; k < l; k++) R(ctx, x + (u > 0.3 ? Math.sign(x - cx) * k : 0), y + h0 + k, 2 - (k > 0 ? 1 : 0), 1, PAL.ago[k === 0 ? 1 : 0]);
  }
  for (const k of [-0.6, 0.45]) { const px = Math.round(cx + k * meta); if (h2(px, seme) < 0.7) { R(ctx, px, y + 5, 2, 3, '#7a4a20'); R(ctx, px, y + 5, 1, 1, '#b07038'); R(ctx, px + 1, y + 7, 1, 1, '#5a3418'); } }   // le pigne
}
// un tronco caduto: la corteccia a placche, gli anelli dove è tagliato (o spezzato), il muschio sopra
function tronco(ctx, x0, x1, y, h = 7, cor = PAL.legno, eucalipto = false) {
  const w = x1 - x0;
  for (let yy = 0; yy < h; yy++) for (let k = 0; k < w; k++) {
    const gx = x0 + k, t = yy / (h - 1), n = h2(gx >> (eucalipto ? 2 : 1), yy);
    let c = cor[t < 0.2 ? 4 : t < 0.5 ? 3 : t < 0.85 ? 2 : 1];
    if (eucalipto && n < 0.25) c = ['#c8a088', '#b88a74', '#d8c0a8'][Math.floor(h2(gx, yy + 3) * 3)];   // la corteccia che si stacca a strisce, rosata
    else if (!eucalipto && n < 0.2) c = cor[Math.max(0, (t < 0.5 ? 2 : 1))];
    R(ctx, gx, y + yy, 1, 1, c);
  }
  if (!eucalipto) for (let k = 2; k < w - 2; k += 3) if (h2(x0 + k, 3) < 0.6) R(ctx, x0 + k, y, 2, 1, PAL.muschio[3]);
  for (const [ex, verso] of [[x0, 1], [x1 - 1, -1]]) {                // le teste: gli anelli chiari
    R(ctx, ex, y, 1, h, eucalipto ? '#e8dcc4' : '#c89a64');
    R(ctx, ex + verso, y + 2, 1, h - 4, eucalipto ? '#cfc2a8' : '#a87848');
  }
}
/* ════════════ dietro (SFONDO_ALTO): la pittura velata, senza contorno ════════════ */
// un pino lontano: il cono scuro a palchi, sfumato nel colore dell'aria
function pinoLontano(ctx, cx, base, alto, col) {
  R(ctx, cx - 1, base - alto * 0.3, 2, alto * 0.3, tono(col, 0.7));
  for (let k = 0; k < alto; k++) {
    const u = k / alto, w = Math.round((1 - u) * alto * 0.28 * (0.8 + 0.4 * ((k % 6) < 3 ? 1 : 0.6)));
    R(ctx, cx - w, base - alto * 0.25 - k, w * 2 + 1, 1, col);
  }
}
// l'eucalipto alto: il fusto chiaro e liscio a strisce, la chioma rada a ciuffi grigio-verdi
function eucaliptoDietro(ctx, cx, base, alto, veli = 0) {
  const fus = (c) => tono(c, 1 - veli * 0.35);
  for (let k = 0; k < alto; k++) {
    const w = Math.round(7 - (k / alto) * 3), sx = cx - (w >> 1) + Math.round(Math.sin(k * 0.02) * 2);
    R(ctx, sx, base - k, w, 1, fus('#b8ae9a')); R(ctx, sx, base - k, 1, 1, fus('#e0d6c0')); R(ctx, sx + w - 1, base - k, 1, 1, fus('#8a8270'));
    if (h2(cx + (k >> 4), 3) < 0.4 && (k & 15) < 9) R(ctx, sx + 2, base - k, Math.max(1, w - 4), 1, fus('#c09078'));   // la corteccia rosata che si stacca
  }
  for (let i = 0; i < 16; i++) {                                       // la chioma: ciuffi sottili e pendenti, grigio-verdi, radi
    const a = i * 2.4, rx = cx + 1 + Math.cos(a) * (6 + (i % 5) * 3), ry = base - alto + Math.sin(a) * 6 - (i % 4) * 3, l = 4 + (i % 4);
    for (let k = 0; k < l; k++) R(ctx, Math.round(rx + (k - l / 2) * 1.5), Math.round(ry + k * 0.6), 2, 2 + (k % 2), fus(k < l / 2 ? '#8aa88a' : '#5e7e62'));
  }
  for (let k = 0; k < 3; k++) { const by = base - alto + 10 + k * 7; for (let j = 0; j < 8; j++) R(ctx, cx + (k % 2 ? 2 + j : -j), by - Math.round(j * 0.5), 1, 1, fus('#9a907e')); }   // i rami
}
// la felce: le fronde ad arco
function felce(ctx, x, base, h, col = PAL.erba[3]) {
  for (const [dir, l] of [[-1, h], [1, h], [-0.4, h + 2], [0.5, h + 1]]) for (let k = 0; k < l; k++) {
    const u = k / l, fx = Math.round(x + dir * k * 0.9), fy = Math.round(base - k * (1 - u * 0.9));
    R(ctx, fx, fy, 1, 1, col); if (k % 2 === 0) { R(ctx, fx - 1, fy + 1, 1, 1, tono(col, 0.8)); R(ctx, fx + 1, fy + 1, 1, 1, tono(col, 0.8)); }
  }
}

/* ════════════ 7 · EL BOSQUE ════════════ */
// i sassi del ruscello: tondi, lucidi, scuri di bagnato
MAT.sassi = (ctx, x, y, cx, cy, i) => {
  R(ctx, x, y, 8, 8, '#2a2a2a');
  for (let k = 0; k < 3; k++) {
    const sx = x + Math.floor(h2(cx * 3 + k, cy) * 6), sy = y + Math.floor(h2(cy * 5 + k, cx) * 6), r = 2 + (k % 2);
    const c = ['#5a5e5a', '#6e7270', '#4a4e4c'][k];
    for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy <= r * r) R(ctx, sx + xx, sy + yy, 1, 1, yy < 0 && xx < 0 ? tono(c, 1.3) : c);
    R(ctx, sx - 1, sy - 1, 1, 1, '#c8d0cc');
  }
};
function boscoDisegna(ctx, r, m) {
  // i materiali: la terra del bosco, i sassi del ruscello, la roccia; il muro della alcantarilla in cemento
  pieni(ctx, r, m, (cod, x, y) => (cod === 'T' ? 'terra' : y >= 43 && x >= 12 && x <= 18 ? 'sassi' : x >= 41 && y <= 11 ? 'cemento' : 'roccia'));
  // il tubo della alcantarilla nel muro: la bocca tonda, scura, col bordo di cemento e il muschio (l'acqua la disegna l'effetto)
  const tx = X(r, 41) - 2, ty = Y(r, 8);
  for (let yy = -6; yy <= 6; yy++) for (let xx = 0; xx <= 7; xx++) { const d = Math.hypot(xx - 2, yy); if (d < 6.5) R(ctx, tx + xx, ty + yy, 1, 1, d > 5 ? PAL.cemento[4] : d > 4.2 ? PAL.cemento[1] : '#141414'); }
  R(ctx, tx + 2, ty - 6, 4, 1, PAL.muschio[3]);
  // la scritta del MOP sul muro (il numero dell'alcantarilla) e una felce che ci cresce
  scrivi(ctx, 'K18', X(r, 43), Y(r, 5) + 2, '#5e5a52');
  // le piattaforme: il pino caduto sul ruscello, i palchi di rami del pino grande, l'eucalipto caduto lassù
  for (const f of file(r, m)) {
    const x0 = X(r, f.x0), x1 = X(r, f.x1 + 1), y = Y(r, f.y);
    if (f.y === 40) tronco(ctx, x0, x1, y, 7);
    else if (f.y === 8) tronco(ctx, x0 - 2, x1 + 1, y, 8, PAL.eucalipto, true);
    else palcoPino(ctx, x0, x1, y, X(r, 26) + 4, f.y);
  }
  // le felci e i funghi sul sentiero e sulle sponde; le more mature sui rovi le fa tile.js
  for (const [x, y] of [[3, 41], [8, 41], [27, 41], [33, 41], [44, 41], [7, 21], [13, 21]]) felce(ctx, X(r, x), Y(r, y) - 1, 5, PAL.erba[y === 21 ? 2 : 3]);
  for (const [x, y] of [[5, 41], [30, 41]]) { R(ctx, X(r, x), Y(r, y) - 3, 3, 2, '#e8642a'); R(ctx, X(r, x), Y(r, y) - 3, 1, 1, '#ffa060'); R(ctx, X(r, x) + 1, Y(r, y) - 1, 1, 1, '#e8dcc4'); }
}
function boscoSfondo(ctx, r, m) {
  const W = r.x1 - r.x0, H = r.y1 - r.y0, terra = Y(r, 41);
  // il bosco chiude tutto (dentro non si vede la valle: la si vede uscendo, al mirador). Dal fondo: l'ombra verde-blu che
  // schiarisce in alto, dove il sole del pomeriggio passa tra le chiome
  const fondo = ['#4a6a64', '#3e5e58', '#34524c', '#2c4840', '#253e36', '#1e342c'];
  for (let y = r.y0; y < r.y1; y++) { const u = (y - r.y0) / H, k = Math.min(5, Math.floor(u * 6 + (h2(y, 3) - 0.5) * 0.4)); R(ctx, r.x0, y, W, 1, fondo[Math.max(0, k)]); }
  // le chiome dei pini su per la montagna dietro, a file una sopra l'altra (le punte a zig-zag), più chiare in alto
  for (let fila = 0; fila < 11; fila++) {
    const base = r.y0 + 20 + fila * 34, u = fila / 10, col = ['#5a7a70', '#4e6e64', '#44645a', '#3a5a50', '#325046', '#2a463c'][Math.min(5, Math.floor(u * 6))];
    for (let x = r.x0 - 12 + (fila % 2) * 9; x < r.x1 + 12; x += 13 + Math.floor(h2(fila, x) * 9)) {
      const h = 22 + Math.floor(h2(x, fila) * 18);
      for (let k = 0; k < h; k++) { const w = Math.round((k / h) * 8 + ((k % 5) < 2 ? 1 : 0)); R(ctx, x - w, base - h + k, w * 2 + 1, 1, col); }
      R(ctx, x - 9, base, 19, 34, col);
    }
  }
  // i raggi del sole tra le chiome: strisce calde in diagonale, appena (è il pomeriggio)
  ctx.save(); ctx.globalAlpha = 0.09; ctx.fillStyle = '#ffe8a8';
  for (const x0 of [40, 150, 230, 330]) { ctx.beginPath(); ctx.moveTo(r.x0 + x0, r.y0); ctx.lineTo(r.x0 + x0 + 22, r.y0); ctx.lineTo(r.x0 + x0 + 22 + H * 0.45, r.y1); ctx.lineTo(r.x0 + x0 + H * 0.45, r.y1); ctx.fill(); }
  ctx.restore();
  // i pini e gli eucalipti più vicini: i fusti dal fondo fino in cima (le chiome si perdono sopra), scuri e un po' velati
  for (const x of [5, 15, 33, 44]) {
    const px = X(r, x) + Math.floor(h2(x, 1) * 6);
    for (let y = r.y0; y < terra; y++) { const w = 5 + Math.round((y - r.y0) / H * 3); R(ctx, px - (w >> 1), y, w, 1, '#2a2620'); R(ctx, px - (w >> 1), y, 1, 1, '#4a3e30'); }
    for (let y = r.y0 + 10 + Math.floor(h2(x, 2) * 30); y < terra - 60; y += 46) for (let i = 0; i < 7; i++) {   // ciuffi di aghi lontani, sfumati (non sembrano rami da salire)
      const cx = px + Math.round((h2(x + i, y) - 0.5) * 34), cy = y + Math.round((h2(y, x + i) - 0.5) * 14), rr = 3 + Math.floor(h2(i, y) * 4);
      for (let yy = -rr; yy <= rr; yy++) { const w = Math.round(Math.sqrt(rr * rr - yy * yy) * 1.3); R(ctx, cx - w, cy + yy, w * 2, 1, yy < 0 ? '#31504a' : '#2a463e'); }
    }
  }
  for (const x of [9, 22, 39]) eucaliptoDietro(ctx, X(r, x), terra, H - 10, 0.25);
  // il tronco del pino grande, dietro i suoi palchi: rosso-bruno a placche, fino alla punta
  const px = X(r, 26) + 4, cima = Y(r, 16);
  for (let y = cima; y < terra; y++) {
    const w = 4 + Math.round((y - cima) / (terra - cima) * 5);          // da 4 px in cima a 9 al piede
    for (let k = 0; k < w; k++) { const pl = h2((px + k) >> 1, y >> 2); R(ctx, px - (w >> 1) + k, y, 1, 1, k === 0 ? '#b06a44' : k === w - 1 ? '#3a2014' : pl < 0.25 ? '#4a2a1a' : pl < 0.7 ? '#6e3e26' : '#844c2e'); }
  }
  for (let k = 0; k < 4; k++) R(ctx, px - 6 - k, terra - 1 - k, 3, 1 + k, '#4a2a1a'), R(ctx, px + 3 + k, terra - 1 - k, 3, 1 + k, '#3a2014');   // le radici al piede
  for (let k = 0; k < 30; k++) { const w = Math.max(1, Math.round(1 + k * 0.42)), sp = (k % 6) < 2 ? 1 : 0; R(ctx, px - w - sp, cima - 30 + k, (w + sp) * 2, 1, k % 6 === 0 ? '#2e5a3a' : '#244a30'); }   // la punta (scura: è lontana, dietro)
  // il sottobosco: felci e cespugli scuri lungo il sentiero, il velo d'umido sul ruscello
  for (let x = r.x0; x < r.x1; x += 9) felce(ctx, x + Math.floor(h2(x, 7) * 6), terra - 1, 6 + Math.floor(h2(x, 8) * 4), '#24402e');
  ctx.fillStyle = 'rgba(200,220,210,0.08)'; ctx.fillRect(r.x0, terra - 30, W, 30);
}

function vivoBosque(g) {
  const bosco = stanzaDi(g, 'bosque');
  const lucciole = Array.from({ length: 14 }, (_, k) => ({ x: X(bosco, 4 + h2(k, 1) * 32), y: Y(bosco, 24 + h2(k, 2) * 16), f: h2(k, 3) * 6, v: 0.4 + h2(k, 4) }));
  return {
    aggiorna(dt) { for (const l of lucciole) { l.f += dt * l.v; l.x += Math.cos(l.f * 0.7) * 6 * dt; l.y += Math.sin(l.f) * 4 * dt; } },
    mondo(ctx, v, t) {
      if (!vista(bosco, v)) return;
      // il ruscello sotto il pino caduto: l'acqua che scorre verso sinistra, i riflessi che corrono
      const x0 = X(bosco, 12), x1 = X(bosco, 19), y = Y(bosco, 42) + 2;
      for (let x = x0; x < x1; x++) { ctx.fillStyle = (x - Math.floor(t * 18)) % 9 < 2 ? '#a8e0e8' : '#3a7a8a'; ctx.fillRect(x - v.x, y - v.y, 1, 1); ctx.fillStyle = 'rgba(40,110,130,0.55)'; ctx.fillRect(x - v.x, y + 1 - v.y, 1, 7); }
      // la cascatella dal tubo della alcantarilla, giù sulla roccia, con gli spruzzi
      const px = X(bosco, 40) + 1, py = Y(bosco, 8) - 2;
      for (let yy = py; yy < Y(bosco, 11); yy++) { const k = (yy - Math.floor(t * 40)) % 5; ctx.fillStyle = k < 2 ? '#d8f4f8' : '#7ac8d8'; ctx.fillRect(px - Math.round((yy - py) * 0.15) - v.x, yy - v.y, 3, 1); }
      for (let k = 0; k < 4; k++) { const s = (t * 3 + k * 0.25) % 1; ctx.fillStyle = '#e8f8fc'; ctx.fillRect(Math.round(px - 3 + k * 2 - v.x), Math.round(Y(bosco, 11) - 1 - Math.sin(s * Math.PI) * 4 - v.y), 1, 1); }
    },
    davanti(ctx, v) {
      if (!vista(bosco, v)) return;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const l of lucciole) {                                       // le lucciole: si accendono e si spengono
        const a = Math.max(0, Math.sin(l.f * 2.3)) ** 2;
        if (a > 0.05) { alone(ctx, l.x - v.x, l.y - v.y, 5, '200,255,120', 0.5 * a); ctx.fillStyle = `rgba(230,255,150,${a.toFixed(2)})`; ctx.fillRect(Math.round(l.x - v.x), Math.round(l.y - v.y), 1, 1); }
      }
      ctx.restore();
    },
  };
}

ARTE_ALTO.bosque = boscoDisegna; SFONDO_ALTO.bosque = boscoSfondo; VIVO_ALTO.bosque = vivoBosque;
