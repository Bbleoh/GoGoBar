/* ════════════════════════════════════════════════════════════════
   LIVELLO 4 · LAS PALMAS, LA PARTE ALTA: le stanze 7–12 dipinte (le stanze: livelli/laspalmas-alto.js).
   Stesso stile del resto: pixel col contorno scuro, luce da sinistra in alto, toni a bande. Ogni stanza ha due mani:
     ARTE_ALTO[nome] = { disegna, sopra } (l'interfaccia di livelli/laspalmas.js: i fondali del livello)
     disegna(ctx, r, m)            la stanza (come dipingiModa): i pieni T/K coi loro materiali
                                   (la terra del bosco, la roccia muschiosa, il cemento dei muri di contenimento, l'asfalto),
                                   le piattaforme j/e/i come cose vere (rami, tronchi, cartelli, tettoie, serre) e le cose
                                   piantate lì; tile.js poi fa il contorno scuro attorno a tutto
     sopra(ctx, r, m)              quel che sta dietro (si dipinge dietro a quel che c'è già, senza
                                   contorno): il bosco lontano, le palmas de cera, il tronco del yarumo dietro i suoi rami, il chiosco, la fonda,
                                   l'aeroporto. Lo sfondo approvato (le Ande, la città) resta com'è: qui si lascia vuoto dove
                                   si deve vedere (il mirador soprattutto)
   r = il rettangolo della stanza (px), m = il mondo. Le rocce che si sbriciolano (R) qui non si dipingono: le disegna
   entita/sbriciola.js, perché spariscono. Le cose che si muovono (l'acqua, i lampioni che si accendono, il fuoco, le luci
   dell'aeroporto) le disegna VIVO_ALTO[nome](g): un meccanismo per stanza (LIVELLO.meccanismi), in fondo a ogni stanza. Le
   luci che di notte restano accese (i lampioni, il fuoco, le serre, l'aeroporto) sono LIVELLO.luci: luciAlto(STANZE_ALTO).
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
  cera: ['#6e6a62', '#8e8a80', '#b0aca0', '#d2cec2', '#e8e4d8'],      // il fusto grigio-bianco della palma de cera e del yarumo
  foglia: ['#1e3a1e', '#2e5a2a', '#3e7034', '#5a8a44'], argento: ['#a8b4a4', '#c8d2c4', '#e2e8dc'],   // il yarumo: verde sopra, argento sotto
};

/* le stanze si iscrivono qui, ognuna in fondo alla sua parte: ARTE_ALTO[nome] = { disegna, sopra }, VIVO_ALTO[nome] */
export const ARTE_ALTO = {}, VIVO_ALTO = {};

/* ════════════ quel che si muove: VIVO_ALTO[nome](g) → un meccanismo per LIVELLO.meccanismi, uno per stanza (in fondo a ogni stanza) ════════════
   (disegna: dopo il livello, prima della gente; disegnaLuce: dopo la luce della sera, quel che fa luce da sé)
   il ruscello del bosco e le lucciole; i lampioni del mirador che si accendono uno dopo l'altro quando arriva Vito, le
   lampadine del chiosco, il vapore del canelazo; il fuoco della fonda (le fiamme, le scintille, il fumo dal comignolo);
   le luci dell'aeroporto (le piste, il faro che gira, un aereo che arriva). Le luci (gli aloni) sono LIVELLO.luci (luciAlto,
   qui sotto) e quel che fa luce da sé (le fiamme, le lucciole, le lampadine) va in disegnaLuce: dopo il velo scuro della sera,
   così di notte restano accese. */
const LUCINE = ['#ff4a4a', '#5ad25a', '#ffd84a', '#5aa8ff', '#ff8ad8'];
const ALONI = new Map();                 // (l'alone fatto una volta per colore e raggio, poi disegnato con globalAlpha)
function alone(ctx, x, y, r, col, a) {
  const k = col + '|' + r;
  let c = ALONI.get(k);
  if (!c) {
    c = document.createElement('canvas'); c.width = c.height = r * 2;
    const t = c.getContext('2d'), g = t.createRadialGradient(r, r, 0, r, r, r);
    g.addColorStop(0, `rgba(${col},1)`); g.addColorStop(1, `rgba(${col},0)`);
    t.fillStyle = g; t.fillRect(0, 0, r * 2, r * 2); ALONI.set(k, c);
  }
  const ga = ctx.globalAlpha; ctx.globalAlpha = ga * a; ctx.drawImage(c, Math.round(x - r), Math.round(y - r)); ctx.globalAlpha = ga;
}
/* le luci che di notte restano accese (LIVELLO.luci: { x, y, r, col: 'rgba(r,g,b,A)', punto, w, h, fuoco } in px del mondo):
   le teste e le pozze di luce dei lampioni del mirador (le accende vivoMirador), la lampada del chiosco, il fuoco e le finestre
   della fonda, le serre accese, il lampione del cancello, le vetrate e le luci della pista dell'aeroporto, il faro della torre */
const SPENTA = 'rgba(0,0,0,A)', LAMPADE = [];
const FOGON = 66.5;                    // la colonna del fogón dell'Alto (davanti alla fonda, a sinistra della parranda che sta a 69-75)
let FARO = null;
export function luciAlto(stanze) {
  const Q = (n) => { const s = stanze.find((q) => q.nome === n); return s && { x0: s.x * T, y0: s.y * T, x1: (s.x + s.w) * T, y1: (s.y + s.h) * T }; };
  const out = [], mir = Q('mirador'), alto = Q('alto'), baj = Q('bajada');
  LAMPADE.length = 0; FARO = null;
  if (mir) {
    for (const [x, y] of [[26, 16], [40, 16], [52, 14]]) {
      const lx = X(mir, x) - 3, ly = Y(mir, y) - 38;
      const testa = { x: lx, y: ly, r: 26, col: SPENTA, acceso: 'rgba(255,190,110,A)', punto: null, w: 6, h: 2 }, pozza = { x: lx, y: ly + 30, r: 34, col: SPENTA, acceso: 'rgba(255,170,90,A)' };
      LAMPADE.push([testa, pozza]); out.push(testa, pozza);
    }
    out.push({ x: X(mir, 15), y: Y(mir, 14), r: 24, col: 'rgba(255,200,120,A)' });                              // la lampada dentro il chiosco
  }
  if (alto) {
    out.push({ x: X(alto, FOGON) + 4, y: Y(alto, 19) - 8, r: 34, col: 'rgba(255,140,50,A)', fuoco: true });    // il fogón
    for (const fx of [16, 35, 52, 88]) out.push({ x: X(alto, 66) + fx, y: Y(alto, 19) - 16, r: 16, col: 'rgba(255,200,110,A)' });   // le finestre e la porta della fonda
  }
  if (baj) {
    for (const [a, b, y] of [[15, 23, 21], [31, 37, 26]]) out.push({ x: (X(baj, a) + X(baj, b)) / 2, y: Y(baj, y) + 10, r: 34, col: 'rgba(255,236,170,A)' });   // le serre
    out.push({ x: X(baj, 55), y: Y(baj, 29) - 44, r: 30, col: 'rgba(255,220,150,A)', punto: '#fff2c8', w: 6, h: 1 });                        // il lampione del cancello
    const tx = X(baj, 34), base = Y(baj, 29) - 18;
    for (let k = 0; k < 6; k++) out.push({ x: tx + 18 + k * 33, y: base - 6, r: 14, col: 'rgba(255,210,140,A)', punto: '#ffd890', w: 20, h: 2 });   // le vetrate del terminal
    for (let k = 0; k < 17; k++) out.push({ x: tx - 30 + k * 16, y: base + 2, r: 4, col: k % 2 ? 'rgba(200,220,255,A)' : 'rgba(255,240,200,A)', punto: k % 2 ? '#6aa8ff' : '#f4f0e0', w: 1, h: 1 });   // la pista
    FARO = { x: X(baj, 52) + 7, y: base - 84, r: 10, col: SPENTA, punto: null, w: 2, h: 2 }; out.push(FARO);  // il faro della torre (lo fa lampeggiare vivoBajada)
  }
  return out;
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
// un piano del yarumo (il Cecropia dalle foglie d'argento): i rami a candelabro che escono dal tronco e alla stessa altezza
// portano le grandi foglie palmate, verde scuro sopra (la riga y, dove si sta) e argento sotto, coi lobi che pendono
function palcoYarumo(ctx, x0, x1, y, cx, seme = 1) {
  const meta = (x1 - x0) / 2;
  for (let x = x0 + 2; x < x1 - 2; x++) {                             // il ramo: chiaro, che sale un poco verso le punte (il candelabro)
    const u = Math.min(1, Math.abs(x + 0.5 - cx) / meta), yy = y + 5 - Math.round(u * u * 3);
    R(ctx, x, yy, 1, 2, u < 0.15 ? PAL.cera[3] : PAL.cera[2]); R(ctx, x, yy + 1, 1, 1, PAL.cera[1]);
  }
  for (let lx = x0 + 3; lx < x1 - 1; lx += 7) {                       // le foglie, una accanto all'altra lungo il piano
    const s = h2(lx, seme), dx = Math.round((s - 0.5) * 2), girata = s > 0.6;   // (qualcuna girata dal vento: tutta d'argento)
    for (let i = 0; i < 7; i++) {                                       // i lobi che pendono dal picciolo, a ventaglio: verdi, l'argento di sotto verso le punte
      const a = Math.PI / 2 + (i - 3) * 0.46, l = 3 + (i % 2) + Math.floor(s * 2);
      for (let k = 1; k <= l; k++) R(ctx, Math.round(lx + dx + Math.cos(a) * k * 1.2), Math.round(y + 1 + Math.sin(a) * k), 1, 1,
        girata ? (k === l ? PAL.argento[0] : PAL.argento[2]) : k <= 2 ? PAL.foglia[2] : k === l ? PAL.foglia[0] : PAL.argento[1]);
    }
    R(ctx, lx + dx - 4, y, 9, 1, PAL.foglia[2]); R(ctx, lx + dx - 3, y, 6, 1, PAL.foglia[3]);   // la foglia vista da sopra: verde scuro
    R(ctx, lx + dx - 4, y + 1, 9, 1, PAL.foglia[1]); R(ctx, lx + dx, y + 1, 1, 2, PAL.foglia[0]);
  }
}
// un tronco caduto: la corteccia a placche, gli anelli dove è tagliato (o spezzato), il muschio sopra
function tronco(ctx, x0, x1, y, h = 7, cor = PAL.legno, eucalipto = false, palma = false) {
  const w = x1 - x0;
  if (palma) {                                                         // la palma caduta: il fusto chiaro con gli anelli, il muschio, la testa spezzata
    for (let yy = 0; yy < h; yy++) for (let k = 0; k < w; k++) { const t = yy / (h - 1); R(ctx, x0 + k, y + yy, 1, 1, (x0 + k) % 5 === 0 ? PAL.cera[1] : PAL.cera[t < 0.2 ? 4 : t < 0.55 ? 3 : t < 0.85 ? 2 : 1]); }
    for (let k = 2; k < w - 2; k += 3) if (h2(x0 + k, 5) < 0.55) R(ctx, x0 + k, y, 2, 1, PAL.muschio[3]);
    for (let yy = 0; yy < h; yy += 2) R(ctx, x1 - 1 - (yy % 4 ? 1 : 0), y + yy, 1, 2, PAL.cera[0]);   // la testa spezzata, frastagliata
    R(ctx, x0, y, 1, h, PAL.cera[4]); R(ctx, x0 + 1, y + 2, 1, h - 4, PAL.cera[2]);                    // il piede tagliato
    return;
  }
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
/* ════════════ dietro (il "sopra" dei fondali): la pittura velata, senza contorno ════════════ */
// la palma de cera del Quindío (Ceroxylon, l'albero nazionale: cresce proprio qui, nel bosco di nebbia tra i 2000 e i 3000 m):
// il fusto altissimo e sottile, grigio-bianco con gli anelli, un po' curvo; in cima la piccola chioma tonda di foglie, più su di
// tutto. velo: quanto è persa nel colore dell'aria (0 vicina, 1 tutta aria)
export function palmaCera(ctx, cx, base, alto, seme = 1, velo = 0, aria = [70, 100, 96]) {
  const col = (h) => { const n = parseInt(h.slice(1), 16), f = (v, a) => Math.round(v * (1 - velo) + a * velo); return `rgb(${f(n >> 16 & 255, aria[0])},${f(n >> 8 & 255, aria[1])},${f(n & 255, aria[2])})`; };
  const curva = (h2(seme, 7) - 0.5) * alto * 0.12, fx = (k) => Math.round(cx + Math.sin((k / alto) * Math.PI * 0.8) * curva);
  const chiaro = col(PAL.cera[3]), anello = col(PAL.cera[1]), ombra = col(PAL.cera[2]);
  for (let k = 0; k < alto; k++) { const x = fx(k), w = k < alto * 0.05 ? 3 : 2; R(ctx, x, base - k, w, 1, k % 6 === 0 ? anello : chiaro); R(ctx, x + w - 1, base - k, 1, 1, k % 6 === 0 ? anello : ombra); }
  const tx = fx(alto) + 1, ty = base - alto;
  R(ctx, tx - 1, ty - 1, 3, 5, col('#6a8a52'));                       // il collo verde sotto la chioma
  for (let i = 0; i < 11; i++) {                                       // le foglie: archi che escono dal centro e ricadono
    const a = -Math.PI / 2 + (i - 5) * 0.32 + (h2(seme, i) - 0.5) * 0.18, l = 8 + Math.floor(h2(i, seme) * 5);
    for (let k = 1; k <= l; k++) {
      const px = Math.round(tx + Math.cos(a) * k * 1.05), py = Math.round(ty + Math.sin(a) * k * 0.8 + 0.07 * k * k);
      R(ctx, px, py, 1, 1, col(k < l * 0.5 ? '#4a7a40' : '#6a9a52'));
      if (k % 2 === 0 && k > 2) R(ctx, px, py + 1, 1, 1, col('#2e5430'));           // le foglioline sotto la costa
    }
  }
  for (const d of [-1, 1]) for (let k = 0; k < 6; k++) R(ctx, tx + d * (1 + Math.round(k * 0.3)), ty + 2 + k, 1, 1, col('#8a7a5a'));   // le foglie secche che pendono
}
// un albero del bosco di nebbia, lontano: la chioma tonda a bozzi (per i filari dell'altopiano e la volta del bosco)
function alberoTondo(ctx, cx, base, rr, colore) {
  R(ctx, cx - 1, base - rr, 2, rr, tono(colore, 0.8));
  for (let i = 0; i < 5; i++) {
    const bx = cx + Math.round((h2(cx, i) - 0.5) * rr * 1.4), by = base - rr - Math.round(h2(i, cx) * rr * 0.6), q = Math.round(rr * (0.55 + h2(cx + i, 2) * 0.35));
    for (let yy = -q; yy <= q; yy++) { const w = Math.round(Math.sqrt(q * q - yy * yy) * 1.15); R(ctx, bx - w, by + yy, w * 2, 1, yy < -q / 3 ? tono(colore, 1.12) : colore); }
  }
}
// la felce arborea (il helecho del bosco di nebbia): il fusto fibroso scuro, in cima le fronde lunghe ad arco
function felceArborea(ctx, cx, base, alto, velo = 0) {
  const c = (h) => tono(h, 1 - velo * 0.4);
  for (let k = 0; k < alto; k++) { R(ctx, cx - 1, base - k, 3, 1, c(k % 3 ? '#3a2a1e' : '#4a3626')); if (h2(cx, k) < 0.2) R(ctx, cx + (k % 2 ? -2 : 2), base - k, 1, 1, c('#5a4632')); }
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i - 4) * 0.42, l = 12 + (i % 3) * 3;
    for (let k = 1; k <= l; k++) { const px = Math.round(cx + Math.cos(a) * k * 1.1), py = Math.round(base - alto + Math.sin(a) * k * 0.7 + 0.06 * k * k); R(ctx, px, py, 1, 1, c('#3e7a34')); if (k % 2) R(ctx, px, py + 1, 1, 1, c('#2a5a26')); }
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
  // le piattaforme: la palma de cera caduta sul ruscello, i piani del yarumo grande, l'eucalipto caduto lassù
  for (const f of file(r, m)) {
    const x0 = X(r, f.x0), x1 = X(r, f.x1 + 1), y = Y(r, f.y);
    if (f.y === 40) tronco(ctx, x0, x1, y, 7, PAL.cera, false, true);
    else if (f.y === 8) tronco(ctx, x0 - 2, x1 + 1, y, 8, PAL.eucalipto, true);
    else palcoYarumo(ctx, x0, x1, y, X(r, 26) + 4, f.y);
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
  // il bosco di nebbia su per la montagna dietro, a file una sopra l'altra: le chiome tonde e gonfie dei robles de tierra fría,
  // degli encenillos (più chiari) e dei sietecueros (coi fiori viola), più chiare in alto; e da ogni fila le palmas de cera che
  // salgono altissime sopra le chiome, coi loro ciuffi tondi in cima
  const colori = ['#5a7a70', '#4e6e64', '#44645a', '#3a5a50', '#325046', '#2a463c'];
  for (let fila = 0; fila < 11; fila++) {
    const base = r.y0 + 20 + fila * 34, u = fila / 10, col = colori[Math.min(5, Math.floor(u * 6))], aria = [0, 2, 4].map((o) => parseInt(col.slice(1 + o, 3 + o), 16));
    if (fila % 2 === 0 || fila > 6) for (let x = r.x0 + 6 + (fila % 3) * 31; x < r.x1; x += 84 + Math.floor(h2(fila, x) * 60)) palmaCera(ctx, x, base + 4, 60 + Math.floor(h2(x, fila) * 90), x + fila, 0.55 - u * 0.2, aria);
    for (let x = r.x0 - 12 + (fila % 2) * 9; x < r.x1 + 12; x += 14 + Math.floor(h2(fila, x) * 9)) {
      const q = 8 + Math.floor(h2(x, fila) * 6), specie = h2(x * 3, fila), c = specie < 0.25 ? tono(col, 1.1) : col;   // (un encenillo: più chiaro)
      for (let yy = -q; yy <= q; yy++) { const w = Math.round(Math.sqrt(q * q - yy * yy) * 1.25 + (h2(x + yy, fila) < 0.3 ? 1 : 0)); R(ctx, x - w, base - q + yy, w * 2 + 1, 1, yy < -q / 2 ? tono(c, 1.08) : c); }
      if (specie > 0.8) for (let i = 0; i < 7; i++) {                 // un sietecueros fiorito: le macchie viola, velate come la sua fila
        const fx = x + Math.round((h2(x, i) - 0.5) * q * 1.8), fy = base - q + Math.round(h2(i, x) * q * 1.2), a = 0.35 + u * 0.4;
        R(ctx, fx, fy, 2, 1, `rgb(${Math.round(150 * (1 - a) + aria[0] * a)},${Math.round(80 * (1 - a) + aria[1] * a)},${Math.round(200 * (1 - a) + aria[2] * a)})`);
      }
      R(ctx, x - 9, base, 19, 34, col);
    }
  }
  // i raggi del sole tra le chiome: strisce calde in diagonale, appena (è il pomeriggio)
  ctx.save(); ctx.globalAlpha = 0.09; ctx.fillStyle = '#ffe8a8';
  for (const x0 of [40, 150, 230, 330]) { ctx.beginPath(); ctx.moveTo(r.x0 + x0, r.y0); ctx.lineTo(r.x0 + x0 + 22, r.y0); ctx.lineTo(r.x0 + x0 + 22 + H * 0.45, r.y1); ctx.lineTo(r.x0 + x0 + H * 0.45, r.y1); ctx.fill(); }
  ctx.restore();
  // più vicine: due palmas de cera dal fondo fino in cima (le chiome contro la luce), un eucalipto, le felci arboree
  for (const [x, alto] of [[5, H - 24], [34, H - 40]]) palmaCera(ctx, X(r, x), terra, alto, x, 0.35, [44, 72, 64]);
  eucaliptoDietro(ctx, X(r, 39), terra, H - 10, 0.25);
  for (const [x, alto] of [[13, 46], [44, 38], [20, 30]]) felceArborea(ctx, X(r, x), terra, alto, 0.3);
  // il tronco del yarumo grande, dietro i suoi piani: grigio-bianco con le cicatrici ad anello delle foglie cadute; in cima l'ultimo
  // ciuffo di foglie, scuro (è dietro)
  const px = X(r, 26) + 4, cima = Y(r, 17);
  for (let y = cima; y < terra; y++) {
    const w = 4 + Math.round((y - cima) / (terra - cima) * 3);
    for (let k = 0; k < w; k++) R(ctx, px - (w >> 1) + k, y, 1, 1, (y - cima) % 7 === 0 ? PAL.cera[1] : k === 0 ? PAL.cera[4] : k === w - 1 ? PAL.cera[1] : PAL.cera[3]);
  }
  for (let k = 0; k < 4; k++) R(ctx, px - 6 - k, terra - 1 - k, 3, 1 + k, PAL.cera[2]), R(ctx, px + 3 + k, terra - 1 - k, 3, 1 + k, PAL.cera[1]);   // le radici a contrafforte al piede
  for (const d of [-1, 1]) for (let k = 0; k < 9; k++) R(ctx, px + d * (2 + k), cima - Math.round(k * 0.8), 2, 1, PAL.cera[2]);   // i due rami in cima, a candelabro
  for (const [ox, oy] of [[-12, -9], [0, -7], [12, -9]]) for (let i = 0; i < 7; i++) {   // le ultime foglie in cima
    const a = Math.PI / 2 + (i - 3) * 0.44;
    for (let k = 1; k <= 5; k++) R(ctx, Math.round(px + ox + Math.cos(a) * k * 1.15), Math.round(cima + oy + Math.sin(a) * k), 1, 1, (i + k) % 3 ? '#9aa69a' : '#2e4a2e');
    R(ctx, px + ox - 4, cima + oy - 1, 9, 2, '#24402a');
  }
  // il sottobosco: felci e cespugli scuri lungo il sentiero, il velo d'umido sul ruscello
  for (let x = r.x0; x < r.x1; x += 9) felce(ctx, x + Math.floor(h2(x, 7) * 6), terra - 1, 6 + Math.floor(h2(x, 8) * 4), '#24402e');
  ctx.fillStyle = 'rgba(200,220,210,0.08)'; ctx.fillRect(r.x0, terra - 30, W, 30);
}

function vivoBosque(g) {
  const bosco = stanzaDi(g, 'bosque');
  const lucciole = Array.from({ length: 14 }, (_, k) => ({ x: X(bosco, 4 + h2(k, 1) * 32), y: Y(bosco, 24 + h2(k, 2) * 16), f: h2(k, 3) * 6, v: 0.4 + h2(k, 4) }));
  return {
    aggiorna(dt) { for (const l of lucciole) { l.f += dt * l.v; l.x += Math.cos(l.f * 0.7) * 6 * dt; l.y += Math.sin(l.f) * 4 * dt; } },
    disegna(ctx, v, t) {
      if (!vista(bosco, v)) return;
      // il ruscello sotto la palma caduta: l'acqua che scorre verso sinistra, i riflessi che corrono
      const x0 = X(bosco, 12), x1 = X(bosco, 19), y = Y(bosco, 42) + 2;
      for (let x = x0; x < x1; x++) { ctx.fillStyle = (x - Math.floor(t * 18)) % 9 < 2 ? '#a8e0e8' : '#3a7a8a'; ctx.fillRect(x - v.x, y - v.y, 1, 1); ctx.fillStyle = 'rgba(40,110,130,0.55)'; ctx.fillRect(x - v.x, y + 1 - v.y, 1, 7); }
      // la cascatella dal tubo della alcantarilla, giù sulla roccia, con gli spruzzi
      const px = X(bosco, 40) + 1, py = Y(bosco, 8) - 2;
      for (let yy = py; yy < Y(bosco, 11); yy++) { const k = (yy - Math.floor(t * 40)) % 5; ctx.fillStyle = k < 2 ? '#d8f4f8' : '#7ac8d8'; ctx.fillRect(px - Math.round((yy - py) * 0.15) - v.x, yy - v.y, 3, 1); }
      for (let k = 0; k < 4; k++) { const s = (t * 3 + k * 0.25) % 1; ctx.fillStyle = '#e8f8fc'; ctx.fillRect(Math.round(px - 3 + k * 2 - v.x), Math.round(Y(bosco, 11) - 1 - Math.sin(s * Math.PI) * 4 - v.y), 1, 1); }
    },
    disegnaLuce(ctx, v) {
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

ARTE_ALTO.bosque = { disegna: boscoDisegna, sopra: boscoSfondo }; VIVO_ALTO.bosque = vivoBosque;

/* ════════════ 8 · LAS CURVAS ════════════ */
// il cartello giallo della curva: le frecce nere a punta (chevron) sul giallo; la riga di sopra è dove si sta; il palo fino a terra
function cartelloChevron(ctx, m, x0, x1, y, verso = 1) {
  const w = x1 - x0, terra = terraSotto(m, (x0 + x1) / 2, y + 12);
  R(ctx, Math.round((x0 + x1) / 2) - 1, y + 10, 2, terra - y - 10, '#6a6e78'); R(ctx, Math.round((x0 + x1) / 2) - 1, y + 10, 1, terra - y - 10, '#9aa0aa');
  R(ctx, x0, y, w, 10, '#f4c81a'); R(ctx, x0, y, w, 1, '#ffe46a'); R(ctx, x0, y + 9, w, 1, '#b08a10');
  for (let k = 0; k < 3; k++) for (let j = 0; j < 6; j++) { const cx = x0 + 4 + k * 6 + (verso > 0 ? (j < 3 ? j : 5 - j) : (j < 3 ? 2 - j : j - 3)); R(ctx, cx, y + 2 + j, 2, 1, '#1a1a1a'); }
}
// il cartello del limite: il tondo bianco col bordo rosso e il 30, sul palo; sopra si sta (il bordo del disco)
function cartelloLimite(ctx, m, cx, y, testo = '30') {
  const terra = terraSotto(m, cx, y + 14);
  R(ctx, cx - 1, y + 12, 2, terra - y - 12, '#6a6e78'); R(ctx, cx - 1, y + 12, 1, terra - y - 12, '#9aa0aa');
  for (let yy = 0; yy < 12; yy++) for (let xx = 0; xx < 12; xx++) {
    const d = Math.hypot(xx - 5.5, yy - 5.5);
    if (d < 6) R(ctx, cx - 6 + xx, y + yy, 1, 1, d > 4.4 ? '#d8202a' : '#f8f6f0');
  }
  R(ctx, cx - 6, y, 12, 1, '#d8202a');                                 // (in cima il bordo è piatto: ci si sta sopra)
  scrivi(ctx, testo, cx - 4, y + 4, '#1a1a1a');
}
// il guard-rail lungo il bordo della strada (davanti all'asfalto): la lama ondulata zincata sui paletti, i catarifrangenti
function guardrail(ctx, x0, x1, y) {
  for (let x = x0; x < x1; x += 16) { R(ctx, x + 6, y - 6, 2, 6, '#5a5e66'); R(ctx, x + 6, y - 6, 1, 6, '#8a909a'); }
  R(ctx, x0, y - 6, x1 - x0, 3, '#a8aeb6'); R(ctx, x0, y - 6, x1 - x0, 1, '#d8dce2'); R(ctx, x0, y - 4, x1 - x0, 1, '#7a808a');
  for (let x = x0 + 3; x < x1; x += 16) { R(ctx, x, y - 5, 2, 1, h2(x, 1) < 0.5 ? '#f4c81a' : '#e8e4d8'); }
}

// l'asfalto della strada (in cima al muro di contenimento): la fascia scura, la riga bianca del bordo
MAT.strada = (ctx, x, y, cx, cy, i) => {
  if (i.prof === 0) {
    R(ctx, x, y, 8, 3, PAL.asfalto[2]); R(ctx, x, y, 8, 1, PAL.asfalto[3]);
    for (let k = 0; k < 8; k++) if (h2(x + k, y) < 0.2) R(ctx, x + k, y + 1, 1, 1, PAL.asfalto[1]);
    R(ctx, x, y + 3, 8, 1, '#e8e4d8');                                // la riga bianca del bordo
    R(ctx, x, y + 4, 8, 4, PAL.cemento[3]); R(ctx, x, y + 4, 8, 1, PAL.cemento[4]); R(ctx, x, y + 7, 8, 1, PAL.cemento[1]);   // il cordolo
  } else MAT.cemento(ctx, x, y, cx, cy, i);
};
function curveDisegna(ctx, r, m) {
  montagnaCurve(ctx, r, m);
  pieni(ctx, r, m, (cod, x, y) => (cod === 'T' ? 'terra' : x <= 1 || (x >= 54 && (y <= 33 || (y >= 37 && y <= 42))) ? 'roccia' : 'strada'));
  contornoCurve(ctx, r, m);
  // i guard-rail lungo il bordo davanti di ogni curva (dove si cade)
  for (const [a, b, y] of [[3, 36, 43], [46, 55, 43], [16, 54, 34], [10, 22, 25], [28, 40, 25], [19, 54, 16]]) guardrail(ctx, X(r, a), X(r, b), Y(r, y));
  // il derrumbe: i bordi spezzati della strada, i ferri, le macerie giù sulla 2ª curva, la barriera bianca e arancio, il cartello
  for (const [ex, v] of [[X(r, 22), 1], [X(r, 28) - 1, -1]]) for (let k = 0; k < 24; k++) if (h2(ex, k) < 0.6) R(ctx, ex + (h2(k, ex) < 0.5 ? 0 : v), Y(r, 25) + k, 1, 1, PAL.cemento[0]);
  for (const x of [X(r, 22) + 2, X(r, 27) + 4]) { R(ctx, x, Y(r, 26), 1, 6, '#7a4a2a'); R(ctx, x + 2, Y(r, 26) + 2, 1, 5, '#7a4a2a'); }
  for (let k = 0; k < 14; k++) { const x = X(r, 21) + Math.floor(h2(k, 9) * 56), s = 2 + Math.floor(h2(k, 4) * 3); R(ctx, x, Y(r, 34) - s, s + 1, s, k % 2 ? PAL.cemento[2] : '#6a4a30'); R(ctx, x, Y(r, 34) - s, s, 1, PAL.cemento[4]); }
  const bx = X(r, 17);
  R(ctx, bx, Y(r, 25) - 9, 2, 9, '#5a5e66'); R(ctx, bx + 14, Y(r, 25) - 9, 2, 9, '#5a5e66');
  for (let k = 0; k < 16; k += 4) { R(ctx, bx + k, Y(r, 25) - 9, 2, 4, '#f08a1a'); R(ctx, bx + k + 2, Y(r, 25) - 9, 2, 4, '#f4f0e8'); }
  for (let yy = 0; yy < 9; yy++) { const w = yy < 5 ? yy : 9 - yy; R(ctx, X(r, 29) + 4 - w, Y(r, 25) - 22 + yy, w * 2 + 1, 1, '#f4c81a'); }   // il rombo giallo PELIGRO sul suo palo
  R(ctx, X(r, 29) + 4, Y(r, 25) - 13, 1, 13, '#6a6e78'); R(ctx, X(r, 29) + 4, Y(r, 25) - 20, 1, 3, '#1a1a1a'); R(ctx, X(r, 29) + 4, Y(r, 25) - 16, 1, 1, '#1a1a1a');
  // i coni arancio sulla curva prima del derrumbe
  for (const x of [X(r, 30), X(r, 33)]) { R(ctx, x, Y(r, 25) - 6, 3, 6, '#f06a1a'); R(ctx, x - 1, Y(r, 25) - 1, 5, 1, '#3a3a3a'); R(ctx, x, Y(r, 25) - 4, 3, 1, '#f4f0e8'); }
  // le piattaforme: i cartelli, il tetto dell'animita
  for (const f of file(r, m)) {
    const x0 = X(r, f.x0), x1 = X(r, f.x1 + 1), y = Y(r, f.y);
    if (f.y === 38) cartelloChevron(ctx, m, x0 - 2, x1 + 2, y, -1);
    else if (f.y === 20) cartelloLimite(ctx, m, (x0 + x1) / 2, y);
    else if (f.cod === 'j') animita(ctx, m, x0, x1, y);
  }
  // le moto parcheggiate nella piazzola del mirador, sul cavalletto
  moto(ctx, X(r, 24), Y(r, 16), '#c8202a'); moto(ctx, X(r, 30), Y(r, 16), '#1a3a8a', true); moto(ctx, X(r, 36), Y(r, 16), '#2a2a2a');
}
/* dietro la montagna delle curve: le palmas de cera che salgono da dietro il pendio e da sotto la piazzola, contro il cielo */
function curveSfondo(ctx, r, m) {
  for (const [x, piede, alto, velo] of [[15, 20, 150, 0.25], [18, 22, 120, 0.35], [22, 21, 158, 0.2], [27, 22, 112, 0.45], [31, 21, 140, 0.3]])
    palmaCera(ctx, X(r, x), Y(r, piede), alto, x * 3, velo, [120, 150, 190]);
}
// l'animita della Virgen del Carmen: il pilastrino di mattoni, la nicchia con la Vergine (il manto marrone), i fiori, le
// candele; il tettuccio di tegole (dove si sta)
function animita(ctx, m, x0, x1, y) {
  const w = x1 - x0, cx = Math.round((x0 + x1) / 2), terra = terraSotto(m, cx, y + 8);
  R(ctx, x0, y, w, 3, '#a8402a'); R(ctx, x0, y, w, 1, '#d0603a'); for (let k = 0; k < w; k += 3) R(ctx, x0 + k, y + 2, 1, 1, '#7a2a1a');   // le tegole
  R(ctx, x0 + 3, y + 3, w - 6, terra - y - 3, '#e8e0d0'); R(ctx, x0 + 3, y + 3, 1, terra - y - 3, '#f8f4ea'); R(ctx, x1 - 4, y + 3, 1, terra - y - 3, '#b8b0a0');
  R(ctx, cx - 5, y + 5, 10, 13, '#3a6aa8');                            // la nicchia azzurra
  R(ctx, cx - 2, y + 7, 4, 10, '#6a3a1e'); R(ctx, cx - 1, y + 6, 2, 2, '#e8c4a0'); R(ctx, cx - 2, y + 6, 4, 1, '#f4f0e8');   // la Vergine col manto
  R(ctx, cx - 4, y + 16, 2, 2, '#e83a5a'); R(ctx, cx + 2, y + 16, 2, 2, '#f4d02a'); R(ctx, cx - 3, y + 15, 1, 1, '#4a9a3a');   // i fiori
  R(ctx, x0 + 4, y + 20, 1, 3, '#f4f0e0'); R(ctx, x1 - 5, y + 20, 1, 3, '#f4f0e0');                       // le candele
}
// una moto parcheggiata (vista di fianco), per la piazzola del mirador
function moto(ctx, x, terra, col, scooter = false) {
  const ruota = (cx) => {                                               // la gomma, il cerchione, i raggi
    for (let yy = -3; yy <= 3; yy++) for (let xx = -3; xx <= 3; xx++) { const d = xx * xx + yy * yy; if (d <= 12) R(ctx, cx + xx, terra - 4 + yy, 1, 1, d > 6 ? '#16161a' : d > 2 ? '#8a909a' : '#c8ccd4'); }
  };
  ruota(x + 4); ruota(x + 17);
  R(ctx, x + 6, terra - 6, 9, 1, '#5a5e66'); R(ctx, x + 2, terra - 7, 4, 1, '#5a5e66');                 // il telaio, il forcellone
  R(ctx, x + 1, terra - 5, 7, 1, '#9aa0aa'); R(ctx, x + 1, terra - 6, 2, 1, '#c8ccd4');               // lo scappamento cromato
  if (scooter) {
    R(ctx, x + 3, terra - 10, 11, 4, col); R(ctx, x + 3, terra - 10, 11, 1, tono(col, 1.35)); R(ctx, x + 3, terra - 12, 7, 2, '#1e1e22');   // la scocca e la sella
    R(ctx, x + 13, terra - 14, 3, 8, col); R(ctx, x + 13, terra - 14, 1, 8, tono(col, 1.35));
  } else {
    R(ctx, x + 9, terra - 11, 6, 3, col); R(ctx, x + 9, terra - 11, 6, 1, tono(col, 1.4));             // il serbatoio
    R(ctx, x + 3, terra - 10, 7, 2, '#1e1e22'); R(ctx, x + 3, terra - 10, 7, 1, '#3a3a40');            // la sella
    R(ctx, x + 8, terra - 8, 5, 3, '#6a707a'); R(ctx, x + 9, terra - 7, 3, 1, '#9aa0aa');              // il motore
    R(ctx, x + 1, terra - 9, 4, 2, col);                                                               // il parafango dietro
  }
  R(ctx, x + 16, terra - 15, 1, 9, '#5a5e66'); R(ctx, x + 14, terra - 15, 4, 1, '#2a2a2e');             // la forcella e il manubrio
  R(ctx, x + 18, terra - 12, 2, 2, '#f4f0d0'); R(ctx, x + 1, terra - 9, 1, 1, '#e83a2a');               // il faro, il fanalino
  R(ctx, x + 10, terra - 1, 1, 1, '#3a3a40'); R(ctx, x + 9, terra, 3, 1, 'rgba(20,20,26,0.5)');          // il cavalletto, l'ombra
}
/* la montagna dietro le curve (nella stessa mano della stanza, così le strade ci stanno attaccate: niente contorno tra il loro
   muro e quel che c'è sotto). Sotto ogni curva il suo muro di contenimento continua giù per un pezzo, poi il riempimento: la
   scarpata di terra e d'erba che scende fino alla curva di sotto (o giù verso il bosco). Tutto un po' velato: è dietro, ci si
   cammina davanti. Il derrumbe: la frana di terra rossa, coi sassi. Il cielo resta solo sopra la piazzola */
const VELO_CURVE = (c, k = 0.8) => { const n = parseInt(c.slice(1), 16), f = (v, h) => Math.round(v * k * 0.84 + h * 0.16); return `rgb(${f(n >> 16 & 255, 92)},${f(n >> 8 & 255, 104)},${f(n & 255, 140)})`; };
const ERBA_CURVE = ['#3a642e', '#427032', '#4a7a36', '#548438', '#5e8e3e'].map((c) => VELO_CURVE(c)), TERRA_CURVE = ['#6a4a30', '#7a5636', '#5a3e28'].map((c) => VELO_CURVE(c));
const MURO_CURVE = ['#8a867c', '#96928a', '#7e7a70', '#6e6a60'].map((c) => VELO_CURVE(c, 0.85)), FRANA = ['#8a5e3c', '#7a4e30', '#9a6e48', '#6a6260'].map((c) => VELO_CURVE(c, 0.9));
function montagnaCurve(ctx, r, m) {
  const c0 = r.x0 / T, r0 = r.y0 / T, W = r.x1 - r.x0, H = r.y1 - r.y0;
  const strada = (tx, ty) => m.tipo(c0 + tx, r0 + ty) === 1 && m.codice(c0 + tx, r0 + ty) === 'K' && tx >= 2 && tx <= 53;
  const cielo = (px) => { const x = px / T; return Math.round((x < 14 ? 10 : x < 18 ? 10 + (x - 13) * 1.5 : 16) * T); };   // dove finisce il cielo
  for (let px = 0; px < W; px++) {
    const tx = px >> 3; let sotto = -1e9, daStrada = false;
    for (let py = cielo(px); py < H; py++) {
      const ty = py >> 3;
      if (m.tipo(c0 + tx, r0 + ty) === 1) { sotto = (ty + 1) * T; daStrada = strada(tx, ty); continue; }   // il fondo della cosa piena sopra
      const gx = r.x0 + px, gy = r.y0 + py, d = py - sotto, n = h2(gx >> 1, gy >> 1) * 0.45 + h2((gx + (gy >> 3) * 5) >> 3, gy >> 2) * 0.55;
      let col;
      if (py >= 25 * T && ty <= 33 && Math.abs(px - 25 * T) < 3 * T + (py - 25 * T) * 0.35 + h2(gx >> 1, gy >> 2) * 4) col = FRANA[Math.floor(h2(gx >> 1, gy >> 1) * 4)];   // la frana del derrumbe
      else if (daStrada && d < 22) col = (d % 8 === 7 || gx % 32 === 0) ? MURO_CURVE[3] : MURO_CURVE[n < 0.3 ? 2 : n < 0.8 ? 0 : 1];   // il muro che scende
      else if (daStrada && d < 28) col = TERRA_CURVE[Math.floor(n * 3)];                                         // il piede del muro: la terra tagliata
      else col = ERBA_CURVE[Math.max(0, Math.min(4, Math.floor(n * 3 + h2(gx >> 3, gy >> 2) * 2)))];
      R(ctx, gx, gy, 1, 1, col);
    }
  }
  // i lloraderos e le colature sui muri, le chiazze di terra e i fiori sull'erba, i cespugli contro ogni curva (dietro il guard-rail)
  for (let k = 0; k < 40; k++) {
    const x = r.x0 + Math.floor(h2(k, 3) * W), y = r.y0 + Math.floor(h2(3, k) * H), tx = (x - r.x0) >> 3, ty = (y - r.y0) >> 3;
    if (m.tipo(c0 + tx, r0 + ty) !== 0 || y < r.y0 + cielo(x - r.x0)) continue;
    R(ctx, x, y, 1, 1, h2(k, 9) < 0.5 ? VELO_CURVE('#f4d84a') : VELO_CURVE('#f4f0e0'));
  }
  for (let tx = 2; tx < 54; tx++) for (let ty = 1; ty < 46; ty++) {
    if (!(m.tipo(c0 + tx, r0 + ty) === 1 && m.tipo(c0 + tx, r0 + ty - 1) !== 1) || h2(tx, ty) > 0.45 || (tx >= 22 && tx <= 27 && ty === 25)) continue;
    const bx = X(r, tx) + 4, by = Y(r, ty), rr = 3 + Math.floor(h2(ty, tx) * 3);                 // un cespuglio sull'orlo dietro la strada
    for (let yy = -rr; yy <= 0; yy++) { const w = Math.round(Math.sqrt(rr * rr - yy * yy) * 1.3); R(ctx, bx - w, by - 1 + yy, w * 2, 1, VELO_CURVE(yy < -rr / 2 ? '#3e7a2e' : '#2e5e24')); }
  }
}
/* i pieni davanti alla montagna: il loro contorno a mano (in cima e ai lati scuro; sotto, dove il muro continua, il giunto) */
function contornoCurve(ctx, r, m) {
  const c0 = r.x0 / T, r0 = r.y0 / T, pieno = (tx, ty) => m.tipo(c0 + tx, r0 + ty) === 1;
  for (let ty = 0; ty < 46; ty++) for (let tx = 0; tx < 56; tx++) {
    if (!pieno(tx, ty)) continue;
    const x = X(r, tx), y = Y(r, ty);
    if (ty > 0 && !pieno(tx, ty - 1)) R(ctx, x, y - 1, 8, 1, '#1b1426');
    if (tx > 0 && !pieno(tx - 1, ty)) R(ctx, x - 1, y, 1, 8, '#1b1426');
    if (tx < 55 && !pieno(tx + 1, ty)) R(ctx, x + 8, y, 1, 8, '#1b1426');
    if (ty < 45 && !pieno(tx, ty + 1)) R(ctx, x, y + 8, 8, 1, VELO_CURVE('#5e5a52'));
  }
}
ARTE_ALTO.curvas = { disegna: curveDisegna, sopra: curveSfondo };

/* ════════════ 9 · EL MIRADOR ════════════ */
function miradorDisegna(ctx, r, m) {
  pieni(ctx, r, m, (cod, x, y) => (y <= 4 && x >= 11 && x <= 18 ? 'insegna' : x <= 23 ? 'strada' : x <= 45 ? 'balcone' : 'roccia'));
  // la ringhiera del balcone (davanti, sul bordo verso la valle) e quella del marciapiede: il corrimano, i montanti
  const ringhiera = (x0, x1, y) => { R(ctx, x0, y - 8, x1 - x0, 1, '#2a2e36'); R(ctx, x0, y - 9, x1 - x0, 1, '#6a707c'); for (let x = x0; x < x1; x += 4) R(ctx, x, y - 8, 1, 8, '#3a3e48'); };
  ringhiera(X(r, 24), X(r, 46), Y(r, 16));
  // le moto e la gente? no: qui il chiosco (dietro) e i lampioni (dietro). Il tetto di lamiera del chiosco:
  for (const f of file(r, m)) if (f.cod === 'e') lamiera(ctx, X(r, f.x0) - 2, X(r, f.x1 + 1) + 2, Y(r, f.y));
  // il cannocchiale a gettone sul balcone, e i vasi di geranio sul marciapiede
  const cx = X(r, 34); R(ctx, cx, Y(r, 16) - 12, 2, 12, '#3a3e48'); R(ctx, cx - 3, Y(r, 16) - 16, 8, 4, '#2a6a4a'); R(ctx, cx + 5, Y(r, 16) - 15, 2, 2, '#9ad0e0'); R(ctx, cx - 3, Y(r, 16) - 16, 8, 1, '#4a9a6a');
  for (const x of [2, 6]) { R(ctx, X(r, x), Y(r, 16) - 5, 6, 5, '#b0522e'); R(ctx, X(r, x), Y(r, 16) - 5, 6, 1, '#d0703a'); R(ctx, X(r, x) + 1, Y(r, 16) - 9, 4, 4, '#3a8a3a'); R(ctx, X(r, x) + 2, Y(r, 16) - 10, 2, 2, '#e83a4a'); }
}
// la lamiera ondulata del tetto del chiosco, rossa, col bordo; la riga di sopra è dove si sta
function lamiera(ctx, x0, x1, y) {
  for (let x = x0; x < x1; x++) { const o = x % 4 < 2; R(ctx, x, y, 1, 4, o ? '#c8302a' : '#9a2420'); R(ctx, x, y, 1, 1, o ? '#e85a4a' : '#c8402e'); }
  R(ctx, x0, y + 4, x1 - x0, 1, '#5a1410');
}
MAT.insegna = (ctx, x, y, cx, cy, i) => R(ctx, x, y, 8, 8, '#f4e8c8');          // (l'insegna la ridipinge intera miradorInsegna)
MAT.balcone = (ctx, x, y, cx, cy, i) => {                                           // il balcone d'acciaio: le doghe, il bordo, le mensole
  R(ctx, x, y, 8, 3, '#8a6a4a'); R(ctx, x, y, 8, 1, '#b08a5a'); for (let k = 0; k < 8; k += 4) R(ctx, x + k, y, 1, 3, '#5a3a24');
  R(ctx, x, y + 3, 8, 2, '#5a606c'); R(ctx, x, y + 3, 8, 1, '#8a909c'); R(ctx, x, y + 5, 8, 1, '#2a2e36');
  if (cx % 3 === 0) { for (let k = 0; k < 6; k++) R(ctx, x + 2 + k, y + 6 + k, 2, 1, '#4a4e58'); }   // le mensole in diagonale
};
function miradorInsegna(ctx, r) {
  const x0 = X(r, 11), y0 = Y(r, 2), w = 8 * T, h = 3 * T;
  R(ctx, x0, y0, w, h, '#1e7a4a'); R(ctx, x0 + 1, y0 + 1, w - 2, h - 2, '#f4e8c8');
  for (let k = 0; k < w; k += 6) R(ctx, x0 + k, y0, 3, 2, ['#e8302a', '#f4c81a', '#1e5aa8'][(k / 6) % 3]);   // il festone a colori
  scrivi(ctx, 'OBLEAS', x0 + 9, y0 + 5, '#c8302a'); scrivi(ctx, 'CANELAZO', x0 + 6, y0 + 12, '#1e5aa8');
  R(ctx, x0 + 50, y0 + 4, 7, 9, '#e8c890'); R(ctx, x0 + 50, y0 + 4, 7, 1, '#fff0c8'); R(ctx, x0 + 51, y0 + 7, 5, 1, '#c8302a');   // l'oblea disegnata
}
function miradorSfondo(ctx, r, m) {
  // il chiosco di legno dipinto, sotto il suo tetto: il bancone, le obleas appese, la pentola del canelazo, la venditrice
  const x0 = X(r, 10), x1 = X(r, 20), terra = Y(r, 16), tetto = Y(r, 12) + 5;
  R(ctx, x0, tetto, x1 - x0, terra - tetto, '#2a8a5a'); R(ctx, x0, tetto, 2, terra - tetto, '#4aaa7a');
  for (let x = x0 + 2; x < x1; x += 6) R(ctx, x, tetto, 1, terra - tetto, '#1e6a44');
  R(ctx, x0 + 2, tetto + 4, x1 - x0 - 4, 10, '#3a2214');                              // l'apertura
  R(ctx, x0 + 18, tetto + 7, 6, 7, '#5a3a2a'); R(ctx, x0 + 19, tetto + 5, 4, 3, '#e8c4a0'); R(ctx, x0 + 18, tetto + 4, 6, 2, '#2a1a14');   // la venditrice
  R(ctx, x0 + 6, tetto + 10, 7, 4, '#9aa0aa'); R(ctx, x0 + 6, tetto + 10, 7, 1, '#c8ccd4');            // la pentola del canelazo
  for (let k = 0; k < 4; k++) { R(ctx, x0 + 30 + k * 5, tetto + 5, 4, 4, '#e8c890'); R(ctx, x0 + 30 + k * 5, tetto + 5, 4, 1, '#fff0c8'); }   // le obleas appese
  R(ctx, x0, tetto + 14, x1 - x0, 3, '#f4c81a'); R(ctx, x0, tetto + 14, x1 - x0, 1, '#ffe46a');          // il bancone giallo
  // i pali dell'insegna, dal tetto
  for (const x of [X(r, 12), X(r, 17) + 4]) R(ctx, x, Y(r, 5), 2, Y(r, 12) - Y(r, 5), '#5a3a24');
  // i lampioni (le teste le accende l'effetto)
  for (const x of [26, 40, 52]) { const lx = X(r, x), base = x === 52 ? Y(r, 14) : Y(r, 16); R(ctx, lx, base - 40, 2, 40, '#3a3e48'); R(ctx, lx, base - 40, 1, 40, '#6a707c'); R(ctx, lx - 5, base - 41, 8, 2, '#3a3e48'); }
  // la travatura d'acciaio sotto il balcone: il corrente di sotto murato nel marciapiede e nella roccia, i montanti e le diagonali
  const ta = X(r, 24) - 4, tb = X(r, 46) + 4, t0 = Y(r, 17), t1 = Y(r, 17) + 18;
  R(ctx, ta, t1, tb - ta, 3, '#3a3e48'); R(ctx, ta, t1, tb - ta, 1, '#6a707c'); R(ctx, ta, t0, tb - ta, 2, '#4a4e58');
  for (let x = ta + 4, k = 0; x < tb; x += 22, k++) {
    R(ctx, x, t0, 2, t1 - t0, '#3a3e48'); R(ctx, x, t0, 1, t1 - t0, '#6a707c');
    if (x + 22 < tb) for (let j = 0; j < 18; j++) R(ctx, x + Math.round(j * 22 / 18), (k % 2 ? t0 + j : t1 - j), 2, 1, '#3a3e48');
  }
  for (const x of [ta, tb - 6]) { R(ctx, x, t0 - 2, 6, t1 - t0 + 7, '#5a5e66'); R(ctx, x + 1, t0, 1, t1 - t0 + 3, '#2a2e36'); }   // le piastre d'ancoraggio
}

function vivoMirador(g) {
  const mir = stanzaDi(g, 'mirador');
  const lampioni = [[26, 16], [40, 16], [52, 14]].map(([x, y], k) => ({ x: X(mir, x) - 2, y: Y(mir, y) - 40, accesa: 0, quando: 0.6 + k * 0.7, luci: LAMPADE[k] || [] }));
  let tMirador = 0, orologio = 0;
  const trema = (l, t) => l.accesa > 0 && l.accesa < 0.6 && Math.sin(t * 40 + l.x) > 0.2;
  return {
    lampioni,
    aggiorna(dt) {
      const v = g.vito; orologio += dt;
      if (v.x >= mir.x0 && v.x < mir.x1 && v.y - 8 >= mir.y0 && v.y - 8 < mir.y1) tMirador += dt;   // arrivando al mirador si accendono, uno dopo l'altro
      for (const l of lampioni) {
        if (tMirador > l.quando) l.accesa = Math.min(1, l.accesa + dt * 0.8);
        const on = l.accesa > 0 && !trema(l, orologio);                // la luce vera (LIVELLO.luci, accesa anche sotto il buio): prima tremola
        for (const q of l.luci) { q.col = on ? q.acceso : SPENTA; if ('punto' in q) q.punto = on ? '#ffd890' : null; }
      }
    },
    disegna(ctx, v, t) {
      if (!vista(mir, v)) return;
      // le lampadine del chiosco lungo il bordo del tetto, che lampeggiano a turno; il vapore del canelazo
      const y = Y(mir, 12) + 5;
      for (let k = 0; k < 22; k++) { const x = X(mir, 9) + k * 4; ctx.fillStyle = '#2a2430'; ctx.fillRect(x - v.x, y - v.y, 3, 1); ctx.fillStyle = '#4a4450'; ctx.fillRect(x + 1 - v.x, y + 1 - v.y, 1, 2); }   // (accese: disegnaLuce)
      for (let k = 0; k < 3; k++) { const s = (t * 0.6 + k / 3) % 1; ctx.fillStyle = `rgba(240,240,240,${(0.5 * (1 - s)).toFixed(2)})`; ctx.fillRect(Math.round(X(mir, 10) + 9 + Math.sin(s * 6 + k) * 2 - v.x), Math.round(Y(mir, 12) + 13 - s * 14 - v.y), 2, 2); }
      for (const l of lampioni) {                                       // le teste dei lampioni: spente grigie, accese arancio (prima tremolano)
        ctx.fillStyle = l.accesa > 0 && !trema(l, t) ? '#ffd890' : '#6a6e78'; ctx.fillRect(Math.round(l.x - 4 - v.x), Math.round(l.y + 1 - v.y), 6, 2);
      }
    },
    disegnaLuce(ctx, v, t) {                                            // le lampadine del chiosco accese, a turno
      if (!vista(mir, v)) return;
      const y = Y(mir, 12) + 5;
      for (let k = 0; k < 22; k++) if ((k + Math.floor(t * 3)) % 3 !== 0) { ctx.fillStyle = LUCINE[k % 5]; ctx.fillRect(X(mir, 9) + k * 4 + 1 - v.x, y + 1 - v.y, 1, 2); }
    },
  };
}

ARTE_ALTO.mirador = { disegna: (ctx, r, m) => { miradorDisegna(ctx, r, m); miradorInsegna(ctx, r); }, sopra: miradorSfondo }; VIVO_ALTO.mirador = vivoMirador;

/* ════════════ 10 · LA NEBLINA ════════════ */
function nebbiaDisegna(ctx, r, m) {
  pieni(ctx, r, m, () => 'roccia');
  // felci e sietecueros (i fiori viola) sulle cenge; i licheni
  for (const [x, y] of [[3, 32], [7, 32], [29, 26], [31, 26], [2, 12], [5, 12], [30, 3], [36, 3], [37, 40]]) felce(ctx, X(r, x), Y(r, y) - 1, 4, PAL.erba[2]);
  for (const [x, y] of [[5, 32], [32, 3], [4, 12]]) sietecueros(ctx, X(r, x), Y(r, y));
}
// il sietecueros: l'arbusto coi fiori viola
function sietecueros(ctx, x, terra) {
  R(ctx, x, terra - 8, 1, 8, '#4a3020');
  for (let k = 0; k < 10; k++) { const fx = x - 5 + Math.floor(h2(k, x) * 11), fy = terra - 8 - Math.floor(h2(x, k) * 7); R(ctx, fx, fy, 2, 2, k % 3 ? '#7a3aa8' : '#a85ad8'); R(ctx, fx, fy, 1, 1, '#d8a0f0'); }
  for (let k = 0; k < 6; k++) R(ctx, x - 4 + k * 2, terra - 5 - (k % 2), 2, 1, '#2e5a24');
}
function nebbiaSfondo(ctx, r, m) {
  // dietro la nebbia: le creste rocciose una dietro l'altra e le palmas de cera che ne spuntano altissime, sempre più chiare
  // quanto più sono lontane (tanto la nebbia le vela ancora)
  const W = r.x1 - r.x0;
  for (const [k, col, alto, f] of [[0, '#8a94a8', 0.25, 0.013], [1, '#77829a', 0.45, 0.021], [2, '#646f88', 0.65, 0.034]]) {
    for (let x = r.x0; x < r.x1; x++) {
      const top = r.y0 + (r.y1 - r.y0) * alto + Math.sin(x * f + k * 2) * 26 + Math.sin(x * f * 2.7 + k) * 10;
      R(ctx, x, top, 1, r.y1 - top, col);
    }
    const aria = [0, 2, 4].map((o) => parseInt(col.slice(1 + o, 3 + o), 16));
    for (let x = r.x0 + 9 + k * 21; x < r.x1; x += 38 + k * 11 + Math.floor(h2(x, k) * 20)) {   // le palmas de cera su quella cresta, che spuntano dalla nebbia
      const base = r.y0 + (r.y1 - r.y0) * alto + Math.sin(x * f + k * 2) * 26 + Math.sin(x * f * 2.7 + k) * 10 + 6;
      palmaCera(ctx, x, base, 70 + k * 30 + Math.floor(h2(x, 4) * 60), x + k, 0.6 - k * 0.2, aria);
    }
  }
}

/* gli aghi di roccia che salgono dal fondo del burrone: sopra ognuno la sua testa, la roccia che si sbriciola (la disegna
   entita/sbriciola.js, davanti). Sono lontani, dietro (ci si passa davanti, come davanti al tronco del yarumo del bosco): chiari di
   nebbia, più chiari quanto più scendono; la testa cade, l'ago resta */
function aghiNebbia(ctx, r, m) {
  const c0 = r.x0 / T, r0 = r.y0 / T, aghi = [];
  for (let ty = 0; ty < (r.y1 - r.y0) / T; ty++) for (let tx = 0; tx < (r.x1 - r.x0) / T; tx++) {
    if (m.codice(c0 + tx, r0 + ty) !== 'R' || m.codice(c0 + tx - 1, r0 + ty) === 'R') continue;
    let e = tx; while (m.codice(c0 + e + 1, r0 + ty) === 'R') e++;
    aghi.push({ x0: X(r, tx), x1: X(r, e + 1), y: Y(r, ty + 1) });
  }
  aghi.sort((a, b) => a.y - b.y);                                       // prima i più alti: quelli sotto passano davanti
  for (const a of aghi) {
    const cx = Math.round((a.x0 + a.x1) / 2), mezzo = (a.x1 - a.x0) / 2 - 3, alto = r.y1 - a.y;
    for (let y = a.y; y < r.y1; y++) {
      const u = (y - a.y) / alto, w = Math.round(mezzo + u * 6 + Math.sin(y * 0.21 + cx) * 1.2), nebbia = 0.06 + u * 0.5;
      for (let x = -w - 1; x <= w + 1; x++) {
        const bordo = x === -w - 1 || x === w + 1, lato = x < -w + 2 ? 1.22 : x > w - 3 ? 0.7 : 1, strato = (y + cx) % 9 === 0 ? 0.82 : 1;
        const k = bordo ? 0.36 : lato * strato * (0.92 + h2((cx + x) >> 1, y >> 2) * 0.16), g = (v, f) => Math.round(v * k * (1 - nebbia) + f * nebbia);
        R(ctx, cx + x, y, 1, 1, `rgb(${g(128, 150)},${g(122, 160)},${g(110, 182)})`);   // la pietra calda dell'ago, velata giù in basso
      }
      if (y < a.y + 10 && h2(cx, y) < 0.5) R(ctx, cx - w + Math.floor(h2(y, cx) * w * 2), y, 2, 1, '#5a7a4a');   // il muschio sotto la testa
    }
  }
}

ARTE_ALTO.neblina = { disegna: nebbiaDisegna, sopra: (ctx, r, m) => { nebbiaSfondo(ctx, r, m); aghiNebbia(ctx, r, m); } };

/* ════════════ 11 · EL ALTO DE LAS PALMAS ════════════ */
// l'erba della cresta: più chiara e corta (spazzata dal vento), la terra nera del páramo sotto
MAT.cresta = (ctx, x, y, cx, cy, i) => {
  for (let yy = 0; yy < 8; yy++) for (let xx = 0; xx < 8; xx++) { const n = h2((x + xx) >> 1, (y + yy) >> 1); R(ctx, x + xx, y + yy, 1, 1, n < 0.3 ? '#241a16' : n < 0.75 ? '#30221a' : '#3e2c20'); }
  if (i.su) { R(ctx, x, y, 8, 3, '#5a8a3a'); R(ctx, x, y, 8, 1, '#8ab84e'); R(ctx, x, y + 3, 8, 1, '#3e6a2a'); }
  if (i.sx) R(ctx, x, y, 1, 8, '#1a120e'); if (i.dx) R(ctx, x + 7, y, 1, 8, '#1a120e');
};
function altoDisegna(ctx, r, m) {
  pieni(ctx, r, m, (cod, x) => (cod === 'K' ? 'roccia' : 'cresta'));
  for (const f of file(r, m)) {
    const x0 = X(r, f.x0), x1 = X(r, f.x1 + 1), y = Y(r, f.y);
    if (f.cod === 'e') cartelloAlto(ctx, m, x0, x1, y);
    else paloRecinto(ctx, m, x0, y);
  }
  // il filo spinato tra i pali del recinto (sottile: davanti ai rovi)
  for (let x = X(r, 52) + 4; x < X(r, 61) + 4; x++) { R(ctx, x, Y(r, 15) + 3 + Math.round(Math.sin((x - X(r, 52)) / 24 * Math.PI) * 1), 1, 1, '#6a6a70'); if (x % 5 === 0) R(ctx, x, Y(r, 15) + 2, 1, 3, '#8a8a90'); }
}
// il cartello verde delle strade colombiane, coi due pali: ALTO DE LAS PALMAS / 2512 m. La riga di sopra è dove si sta
function cartelloAlto(ctx, m, x0, x1, y) {
  const w = x1 - x0, h = 20;
  for (const px of [x0 + 6, x1 - 8]) { const terra = terraSotto(m, px, y + h); R(ctx, px, y + h, 2, terra - y - h, '#5a5e66'); R(ctx, px, y + h, 1, terra - y - h, '#8a909a'); }
  R(ctx, x0, y, w, h, '#f4f0e8'); R(ctx, x0 + 1, y + 1, w - 2, h - 2, '#1e7a3e'); R(ctx, x0 + 1, y + 1, w - 2, 1, '#3a9a5a');
  scrivi(ctx, 'ALTO DE', x0 + Math.round(w / 2) - 14, y + 3, '#f4f0e8'); scrivi(ctx, 'LAS PALMAS', x0 + Math.round(w / 2) - 20, y + 9, '#f4f0e8');
  scrivi(ctx, '2512 M', x0 + Math.round(w / 2) - 12, y + 15 - 1, '#f4d02a');
}
// il palo del recinto: legno scuro, la cima tagliata dove si sta (largo un tile)
function paloRecinto(ctx, m, x, y) {
  const terra = terraSotto(m, x + 4, y + 8);
  R(ctx, x + 2, y, 4, terra - y, '#5a3a22'); R(ctx, x + 2, y, 1, terra - y, '#7a5232'); R(ctx, x + 5, y, 1, terra - y, '#3a2414');
  R(ctx, x + 1, y, 6, 2, '#8a6a42'); R(ctx, x + 1, y, 6, 1, '#b08a5a');
}
function altoSfondo(ctx, r, m) {
  // la fonda: i muri bianchi, le porte e le finestre rosse, il balcone di legno coi gerani, il tetto di tegole, l'insegna;
  // il fogón davanti (il fuoco lo accende l'effetto), le panche, la tavola
  const x0 = X(r, 66), x1 = X(r, 81), terra = Y(r, 19), gronda = terra - 44;
  R(ctx, x0, gronda, x1 - x0, terra - gronda, '#ece6d6'); R(ctx, x0, gronda, 2, terra - gronda, '#fffaf0'); R(ctx, x1 - 3, gronda, 3, terra - gronda, '#c8c0ae');
  R(ctx, x0, terra - 8, x1 - x0, 8, '#c8302a');                                     // lo zoccolo rosso
  for (const fx of [x0 + 10, x0 + 46, x0 + 82]) { R(ctx, fx, terra - 24, 12, 16, '#c8302a'); R(ctx, fx + 1, terra - 23, 10, 14, '#ffd88a'); R(ctx, fx + 6, terra - 23, 1, 14, '#c8302a'); }   // porte e finestre accese
  R(ctx, x0 + 28, terra - 26, 14, 26, '#8a2a1e'); R(ctx, x0 + 30, terra - 24, 10, 24, '#ffcc70');      // la porta grande aperta, la luce dentro
  R(ctx, x0 - 2, gronda + 8, x1 - x0 + 4, 3, '#6a4026'); for (let x = x0; x < x1; x += 5) R(ctx, x, gronda + 11, 1, 6, '#6a4026');   // il balcone
  for (let x = x0 + 4; x < x1 - 4; x += 12) { R(ctx, x, gronda + 4, 5, 4, '#b0522e'); R(ctx, x, gronda + 1, 5, 3, '#3a8a3a'); R(ctx, x + 1, gronda, 2, 2, '#e83a5a'); }   // i gerani
  for (let k = 0; k < 10; k++) { const w = x1 - x0 + 12 - k * 2; R(ctx, x0 - 6 + k, gronda - 10 + k, w, 1, k % 3 === 0 ? '#7a2a1a' : '#a8402a'); }   // il tetto di tegole
  R(ctx, x0 + 40, gronda - 18, 6, 10, '#7a6a5e');                                    // il comignolo
  R(ctx, x0 + 22, gronda + 18, 70, 9, '#1e5a2e'); scrivi(ctx, 'FONDA EL ALTO', x0 + 31, gronda + 20, '#f4e8c8');   // l'insegna
  // il fogón di mattoni davanti, con la pentola; le panche e la tavola
  const fx = X(r, FOGON) - 6; R(ctx, fx, terra - 10, 20, 10, '#9a4a2e'); R(ctx, fx, terra - 10, 20, 2, '#c06a42'); R(ctx, fx + 6, terra - 8, 8, 5, '#2a1a14');
  R(ctx, fx + 4, terra - 16, 12, 6, '#3a3a40'); R(ctx, fx + 4, terra - 16, 12, 1, '#6a6a74');
  R(ctx, X(r, 75), terra - 9, 20, 2, '#8a5a34'); R(ctx, X(r, 75) + 2, terra - 7, 2, 7, '#5a3a22'); R(ctx, X(r, 75) + 16, terra - 7, 2, 7, '#5a3a22');
  // le palmas de cera della cresta (l'Alto de Las Palmas) e un eucalipto
  // (tutti sulla terra della cresta: niente sopra i fossi, 21-29, 44-49, 84-88)
  palmaCera(ctx, X(r, 8), terra, 120, 8, 0.4, [40, 50, 80]); palmaCera(ctx, X(r, 83), terra, 105, 88, 0.45, [40, 50, 80]); palmaCera(ctx, X(r, 92), terra, 140, 92, 0.55, [40, 50, 80]);
  eucaliptoDietro(ctx, X(r, 17), terra, 80, 0.4);
}

function vivoAlto(g) {
  const alto = stanzaDi(g, 'alto');
  let scintille = [], fumo = [];
  return {
    aggiorna(dt) {
      if (Math.random() < dt * 8) scintille.push({ x: X(alto, FOGON) + 4 + (Math.random() - 0.5) * 6, y: Y(alto, 19) - 14, vy: -20 - Math.random() * 25, vx: (Math.random() - 0.5) * 8, vita: 0.8 + Math.random() * 0.6 });
      if (Math.random() < dt * 3) fumo.push({ x: X(alto, 66) + 43, y: Y(alto, 19) - 62, r: 2, vita: 3 });
      for (const s of scintille) { s.x += s.vx * dt; s.y += s.vy * dt; s.vita -= dt; }
      for (const f of fumo) { f.y -= 9 * dt; f.x -= 6 * dt; f.r += 2 * dt; f.vita -= dt; }
      scintille = scintille.filter((s) => s.vita > 0); fumo = fumo.filter((f) => f.vita > 0);
    },
    disegna(ctx, v, t) {
      if (!vista(alto, v)) return;
      // il fumo dal comignolo della fonda (il fuoco del fogón: disegnaLuce)
      for (const f of fumo) { ctx.fillStyle = `rgba(180,176,170,${(f.vita / 3 * 0.45).toFixed(2)})`; ctx.fillRect(Math.round(f.x - f.r - v.x), Math.round(f.y - f.r - v.y), Math.round(f.r * 2), Math.round(f.r * 2)); }
    },
    disegnaLuce(ctx, v, t) {                                            // il fuoco nel fogón: le fiamme che saltano, le scintille
      if (!vista(alto, v)) return;
      const fx = X(alto, FOGON), fy = Y(alto, 19) - 4;
      for (let k = 0; k < 8; k++) { const h = 2 + Math.floor((Math.sin(t * 13 + k * 1.7) + 1) * 2.2); ctx.fillStyle = k % 3 ? '#ff8a20' : '#ffd040'; ctx.fillRect(fx + k - v.x, fy - h - v.y, 1, h); }
      for (const s of scintille) { ctx.fillStyle = s.vita > 0.5 ? '#ffe070' : '#ff7020'; ctx.fillRect(Math.round(s.x - v.x), Math.round(s.y - v.y), 1, 1); }
    },
  };
}

ARTE_ALTO.alto = { disegna: altoDisegna, sopra: altoSfondo }; VIVO_ALTO.alto = vivoAlto;

/* ════════════ 12 · LA BAJADA ════════════ */
// i pascoli dell'altopiano: verde, il kikuyo, qualche fiore bianco
MAT.pascolo = (ctx, x, y, cx, cy, i) => {
  for (let yy = 0; yy < 8; yy++) for (let xx = 0; xx < 8; xx++) { const n = h2((x + xx) >> 1, (y + yy) >> 1); R(ctx, x + xx, y + yy, 1, 1, n < 0.35 ? '#3a2a1c' : '#4a3424'); }
  if (i.su) {
    R(ctx, x, y, 8, 3, '#4e8a34'); R(ctx, x, y, 8, 1, '#7ab04a'); R(ctx, x, y + 3, 8, 1, '#36602a');
    if (h2(cx, cy * 3) < 0.3) { R(ctx, x + 3, y - 1, 1, 1, '#f4f0e0'); R(ctx, x + 3, y, 1, 1, '#e8d84a'); }
  }
  if (i.sx) R(ctx, x, y, 1, 8, '#2a1e14'); if (i.dx) R(ctx, x + 7, y, 1, 8, '#2a1e14');
};
function bajadaDisegna(ctx, r, m) {
  pieni(ctx, r, m, () => 'pascolo');
  for (const f of file(r, m)) if (f.cod === 'i') serra(ctx, m, X(r, f.x0), X(r, f.x1 + 1), Y(r, f.y));
  // la recinzione dell'aeroporto: i pali di cemento, la rete, il filo spinato in cima; il cancello aperto con l'insegna
  const terra = Y(r, 29), x0 = X(r, 46), x1 = X(r, 64);
  R(ctx, X(r, 55), terra - 44, 2, 44, '#5a5e66'); R(ctx, X(r, 55) - 4, terra - 45, 8, 2, '#3a3e48'); R(ctx, X(r, 55) - 3, terra - 43, 6, 1, '#fff2c8');   // il lampione del cancello
  for (const [x, c] of [[42, '#f4f0e8'], [49, '#2a2a2a']]) {        // due vacche che dormono nel pascolo (bianca e nera)
    const vx = X(r, x); R(ctx, vx, terra - 7, 14, 6, c); R(ctx, vx + 12, terra - 9, 5, 5, c); R(ctx, vx + 15, terra - 7, 2, 2, '#e8a0a0');
    R(ctx, vx + 3, terra - 6, 4, 3, c === '#2a2a2a' ? '#f4f0e8' : '#2a2a2a'); R(ctx, vx + 1, terra - 1, 12, 1, 'rgba(10,10,20,0.4)');
  }
  for (let x = x0; x < x1; x += 12) { R(ctx, x, terra - 30, 2, 30, '#a8a49a'); R(ctx, x, terra - 30, 1, 30, '#d0ccc2'); R(ctx, x - 2, terra - 32, 4, 2, '#8a867c'); }
  for (let y = terra - 28; y < terra; y += 3) for (let x = x0; x < x1; x += 3) if (!(x > X(r, 56) && x < X(r, 61))) R(ctx, x + ((y / 3) % 2 ? 1 : 0), y, 1, 1, '#8a909a');
  for (const x of [X(r, 56), X(r, 61)]) { R(ctx, x, terra - 40, 3, 40, '#c8c4b8'); R(ctx, x, terra - 40, 1, 40, '#e8e4d8'); }   // i pilastri del cancello aperto, che reggono l'insegna
  for (let x = x0; x < x1; x += 2) R(ctx, x, terra - 31 + (x % 6 < 3 ? 0 : 1), 1, 1, '#6a6a70');
  R(ctx, X(r, 55) - 2, terra - 49, 60, 9, '#1e3a6a'); R(ctx, X(r, 55) - 2, terra - 49, 60, 1, '#4a6a9a'); scrivi(ctx, 'AEROPUERTO JMC', X(r, 55) + 3, terra - 47, '#f4f0e8');   // l'insegna, in cima ai pilastri
}
// la serra dei fiori: il telaio di legno, la plastica bianca tesa (ci si rimbalza col tuffo), dentro le file di fiori
function serra(ctx, m, x0, x1, y) {
  const terra = terraSotto(m, (x0 + x1) / 2, y + 8), h = terra - y;
  R(ctx, x0, y + 3, x1 - x0, h - 3, '#f4e8b8');                        // dentro, la luce delle lampade (i crisantemi fioriscono con la luce di notte)
  for (let k = 0; k < x1 - x0; k += 2) {                               // le file di fiori sui bancali
    R(ctx, x0 + k, terra - 6, 2, 3, ['#e83a5a', '#f4d02a', '#f4f0f0', '#e87a2a', '#c85ad8'][Math.floor(k / 6) % 5]); R(ctx, x0 + k, terra - 3, 2, 3, '#2e6a2a');
  }
  R(ctx, x0, terra - 1, x1 - x0, 1, '#5a3a24');
  for (let k = 0; k < 3; k++) R(ctx, x0 + 6 + k * 18, y + 4, 3, 1, '#fffae0');                       // le lampadine appese
  R(ctx, x0, y + 3, x1 - x0, 5, 'rgba(236,240,244,0.85)');            // la tenda di plastica arrotolata a metà
  for (let x = x0; x < x1; x += 4) R(ctx, x, y + 7, 2, 1, '#c8d0d8');
  for (let x = x0; x <= x1 - 2; x += 14) { R(ctx, x, y, 2, h, '#6a4a2a'); R(ctx, x, y, 1, h, '#8a6a42'); }   // i pali di legno
  R(ctx, x1 - 2, y, 2, h, '#6a4a2a');
  R(ctx, x0 - 1, y, x1 - x0 + 2, 3, '#f4f8fa'); R(ctx, x0 - 1, y, x1 - x0 + 2, 1, '#ffffff');      // la plastica del tetto, tesa
  for (let x = x0; x < x1; x += 7) R(ctx, x + 3, y + 2, 3, 1, '#d0d8e0');                          // dove la plastica cala tra un listello e l'altro
}
function bajadaSfondo(ctx, r, m) {
  // l'altopiano di Rionegro, di notte: le colline basse, i filari d'alberi e qualche palma de cera, l'aeroporto (il terminal con le volte a botte,
  // la torre di controllo con le lettere); le luci le accende l'effetto
  const terra = Y(r, 29);
  for (let x = r.x0; x < r.x1; x++) { const h = 30 + Math.sin(x * 0.012) * 10 + Math.sin(x * 0.031) * 5; R(ctx, x, terra - 40 - h * 0.4, 1, h * 0.4 + 40, '#3a5a3e'); }
  for (let x = r.x0; x < r.x1; x += 13) alberoTondo(ctx, x + Math.floor(h2(x, 3) * 5), terra - 26, 7 + Math.floor(h2(x, 1) * 4), '#24402c');
  for (const x of [6, 21, 47, 60]) palmaCera(ctx, X(r, x), terra - 26, 70 + Math.floor(h2(x, 2) * 30), x, 0.55, [30, 48, 44]);
  const tx = X(r, 34), base = terra - 18;
  R(ctx, tx - 20, base, 240, 6, '#2a3a2e');                                          // il prato della pista, davanti
  R(ctx, tx, base - 12, 200, 12, '#8a8478'); R(ctx, tx, base - 12, 200, 1, '#b4ab9e');  // il corpo di cemento grezzo, basso
  R(ctx, tx, base - 7, 200, 3, '#3a3a44');                                           // la fascia delle vetrate, accese
  for (let k = 0; k < 50; k++) if ((k * 7) % 11 < 8) R(ctx, tx + 2 + k * 4, base - 7, 3, 2, k % 9 === 0 ? '#fff8e8' : '#ffd890');
  for (let k = 0; k < 34; k++) R(ctx, tx - 30 + k * 8, base + 2, 1, 1, k % 2 ? '#f4f0e0' : '#6aa8ff');            // le luci della pista e del raccordo
  for (let k = 0; k < 6; k++) {                                       // le volte a botte: costoloni di metallo scuro, l'occhio di vetro in testa
    const vx = tx + 4 + k * 33;
    for (let yy = 0; yy < 12; yy++) { const w = Math.round(Math.sqrt(144 - (12 - yy) ** 2) * 1.25); for (let xx = -w; xx < w; xx++) R(ctx, vx + 14 + xx, base - 12 - 12 + yy, 1, 1, (xx + 40) % 3 === 0 ? '#5a5e66' : yy < 3 ? '#6a6e78' : '#4a4e58'); }
    R(ctx, vx + 11, base - 21, 6, 8, '#2a2f33'); R(ctx, vx + 12, base - 20, 4, 6, '#46505a');
  }
  const tw = X(r, 52);                                                // la torre di controllo: due fusti, il blocco con le lettere, la cabina
  R(ctx, tw, base - 54, 5, 42, '#b4a9a2'); R(ctx, tw + 9, base - 54, 5, 42, '#a89e96'); R(ctx, tw, base - 54, 1, 42, '#d0c6be');
  R(ctx, tw - 3, base - 64, 20, 11, '#b4a9a2'); R(ctx, tw - 3, base - 64, 20, 1, '#d0c6be');
  for (let k = 0; k < 7; k++) R(ctx, tw - 1 + k * 2 + (k > 3 ? 1 : 0), base - 61, 1, 3, '#2a2a2e');   // le lettere nere sul blocco (lontane: un filo)
  R(ctx, tw - 5, base - 73, 24, 9, '#24384a'); R(ctx, tw - 5, base - 73, 24, 1, '#6a8aa0'); for (let k = 0; k < 24; k += 4) R(ctx, tw - 5 + k, base - 73, 1, 9, '#5a6a78');
  R(ctx, tw - 6, base - 74, 26, 1, '#5a5e66'); R(ctx, tw + 6, base - 82, 1, 8, '#8a8a90'); R(ctx, tw + 2, base - 79, 1, 5, '#8a8a90');
}

function vivoBajada(g) {
  const baj = stanzaDi(g, 'bajada');
  let orologio = 0;
  return {
    aggiorna(dt) {                                                      // il faro della torre: verde e bianco, a lampi (una luce: LIVELLO.luci)
      orologio += dt;
      if (FARO) { const on = Math.floor(orologio * 1.2) % 2 === 0, verde = Math.floor(orologio * 2.4) % 2; FARO.col = on ? (verde ? 'rgba(120,255,140,A)' : 'rgba(255,255,255,A)') : SPENTA; FARO.punto = on ? (verde ? '#9aff9a' : '#ffffff') : null; }
    },
    disegna(ctx, v, t) {
      if (!vista(baj, v, 200)) return;
      const ax = ((t * 22) % 700) - 200, ay = 30 + Math.sin(t * 0.3) * 4;   // nel cielo: un aereo che scende verso la pista, con le luci
      ctx.fillStyle = '#e8ecf4'; ctx.fillRect(Math.round(ax), Math.round(ay), 7, 2); ctx.fillStyle = '#d8202a'; ctx.fillRect(Math.round(ax + 5), Math.round(ay - 2), 2, 2);
    },
    disegnaLuce(ctx, v, t) {                                            // le luci dell'aereo e quelle rosse in cima alle volte del terminal
      if (!vista(baj, v, 200)) return;
      const ax = ((t * 22) % 700) - 200, ay = 30 + Math.sin(t * 0.3) * 4;
      if (Math.floor(t * 3) % 3 === 0) { ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(ax - 1), Math.round(ay), 1, 1); }
      ctx.fillStyle = '#ff3030'; ctx.fillRect(Math.round(ax + 3), Math.round(ay + 2), 1, 1);
      if (!vista(baj, v)) return;
      const tx = X(baj, 34) - v.x, base = Y(baj, 29) - 18 - v.y;
      for (let k = 0; k < 6; k++) { ctx.fillStyle = '#ff3a2a'; if (Math.floor(t * 1.5 + k * 0.3) % 2 === 0) ctx.fillRect(Math.round(tx + 18 + k * 33), Math.round(base - 25), 1, 1); }
    },
  };
}

ARTE_ALTO.bajada = { disegna: bajadaDisegna, sopra: bajadaSfondo }; VIVO_ALTO.bajada = vivoBajada;
