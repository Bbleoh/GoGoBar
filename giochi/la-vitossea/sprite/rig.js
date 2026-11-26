/* ════════════════════════════════════════════════════════════════
   LA VITOSSEA · RIG DEI PERSONAGGI
   Come in Dead Cells i personaggi non sono disegnati frame per frame: sono un piccolo
   scheletro con volumi (gambe, braccia, busto) e una testa disegnata a pixel. Ogni posa
   si rasterizza direttamente in pixel, senza antialiasing, con:
     - luce a gradini (4 toni per materiale) calcolata da normali finte (cilindri e sfere),
     - luce di contorno (rim) dal fondo, col colore del livello,
     - ombra di contatto dove un pezzo davanti copre uno dietro,
     - un contorno scuro di 1 pixel.
   Così le animazioni hanno tutti i frame che vogliamo e lo stesso Vito si può
   rilluminare in ogni livello (tramonto, metro, notte) o diventare ombra nel dash.

   Il personaggio guarda a destra; a sinistra si specchia l'immagine.
   Angoli in gradi, misurati dalla verticale verso il basso: positivo = in avanti.
════════════════════════════════════════════════════════════════ */

export const RAD = Math.PI / 180;
const giu = (a) => [Math.sin(a * RAD), Math.cos(a * RAD)];   // direzione "verso il basso" ruotata in avanti di a

/* Luce di base: dall'alto, un po' davanti. Ogni livello può passarne una sua. */
export const LUCE_BASE = { dir: norm([0.35, -0.75, 0.55]), rim: '#ffd9a0', rimForza: 1, contorno: '#120e16' };

export function norm(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }

function hex(c) { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }

/* G-buffer: per ogni pixel il materiale, la normale, il pezzo e l'ordine in cui è stato disegnato. */
export class Tela {
  constructor(w, h) {
    this.w = w; this.h = h;
    this.mat = new Array(w * h).fill(null);
    this.n = new Float32Array(w * h * 3);
    this.pezzo = new Int16Array(w * h).fill(-1);
    this.lontano = new Uint8Array(w * h);
    this.nPezzi = 0;
  }
  nuovoPezzo() { return this.nPezzi++; }
  metti(x, y, mat, nx, ny, nz, pezzo, lontano) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || !mat) return;
    const i = y * this.w + x;
    this.mat[i] = mat; this.n[i * 3] = nx; this.n[i * 3 + 1] = ny; this.n[i * 3 + 2] = nz;
    this.pezzo[i] = pezzo; this.lontano[i] = lontano ? 1 : 0;
  }

  /* Capsula da A a B con raggio r1 → r2. mat(t) dice il materiale lungo il pezzo (t = 0 in A, 1 in B). */
  capsula(ax, ay, bx, by, r1, r2, mat, lontano = false) {
    const p = this.nuovoPezzo();
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-6, L = Math.sqrt(L2);
    const ux = dx / L, uy = dy / L;
    const rmax = Math.max(r1, r2);
    const x0 = Math.floor(Math.min(ax, bx) - rmax - 1), x1 = Math.ceil(Math.max(ax, bx) + rmax + 1);
    const y0 = Math.floor(Math.min(ay, by) - rmax - 1), y1 = Math.ceil(Math.max(ay, by) + rmax + 1);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5 - ax, py = y + 0.5 - ay;
      let t = (px * dx + py * dy) / L2; t = Math.max(0, Math.min(1, t));
      const cx = px - dx * t, cy = py - dy * t, d = Math.hypot(cx, cy);
      const r = r1 + (r2 - r1) * t;
      if (d > r) continue;
      // normale: cilindro lungo il pezzo (sfera agli estremi)
      let nx = cx / r, ny = cy / r;
      const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      this.metti(x, y, typeof mat === 'function' ? mat(t, nx * -uy + ny * ux) : mat, nx, ny, nz, p, lontano);
    }
    return p;
  }

  /* Disegno a pixel (righe di caratteri) con normali da una sfera: per la testa. */
  pixel(righe, legenda, x0, y0, cx, cy, R, lontano = false) {
    const p = this.nuovoPezzo();
    righe.forEach((riga, j) => {
      for (let i = 0; i < riga.length; i++) {
        const m = legenda[riga[i]];
        if (!m) continue;
        const x = x0 + i, y = y0 + j;
        let nx = (x + 0.5 - cx) / R, ny = (y + 0.5 - cy) / R;
        const l = Math.hypot(nx, ny); if (l > 0.98) { nx /= l / 0.98; ny /= l / 0.98; }
        this.metti(x, y, m, nx, ny, Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), p, lontano);
      }
    });
    return p;
  }

  /* Dal G-buffer ai colori. pal: materiale → 4 toni (scuro → chiaro) o un colore fisso. */
  colora(pal, luce = LUCE_BASE, opz = {}) {
    const { w, h } = this, out = new Uint8ClampedArray(w * h * 4);
    const L = luce.dir, rim = hex(luce.rim), cont = hex(luce.contorno);
    const vuoto = (x, y) => x < 0 || y < 0 || x >= w || y >= h || !this.mat[y * w + x];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, m = this.mat[i];
      if (!m) continue;
      const tonoFisso = pal[m];
      let c;
      if (typeof tonoFisso === 'string') c = hex(tonoFisso);
      else {
        const nx = this.n[i * 3], ny = this.n[i * 3 + 1], nz = this.n[i * 3 + 2];
        const d = nx * L[0] + ny * L[1] + nz * L[2];
        let t = d > 0.8 ? 3 : d > 0.42 ? 2 : d > 0.05 ? 1 : 0;
        if (this.lontano[i]) t = Math.max(0, t - 1);
        // ombra di contatto: questo pixel sta dietro a un pezzo disegnato dopo, che lo tocca
        const pz = this.pezzo[i];
        for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const xx = x + ox, yy = y + oy;
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          const q = this.pezzo[yy * w + xx];
          if (q > pz && this.mat[yy * w + xx] && !(opz.senzaAO && opz.senzaAO.includes(m))) { t = Math.max(0, Math.min(t, 1) - 1); break; }
        }
        // luce di contorno sui bordi rivolti indietro / in alto
        const bordo = vuoto(x - 1, y) || vuoto(x, y - 1);
        if (bordo && nx < -0.55 && ny < 0.35 && luce.rimForza > 0) { c = rim; }
        else c = hex(tonoFisso[t]);
      }
      out.set([c[0], c[1], c[2], 255], i * 4);
    }
    // contorno esterno di 1 pixel
    if (!opz.senzaContorno) {
      const copia = out.slice();
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (copia[i * 4 + 3]) continue;
        const vicino = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([ox, oy]) => {
          const xx = x + ox, yy = y + oy;
          return xx >= 0 && yy >= 0 && xx < w && yy < h && copia[(yy * w + xx) * 4 + 3];
        });
        if (vicino) out.set([cont[0], cont[1], cont[2], 255], i * 4);
      }
    }
    return new ImageData(out, w, h);
  }
}

/* Interpolazione tra pose (oggetti di numeri), con un'eventuale curva. */
export function mescola(a, b, t) {
  const o = {};
  for (const k in a) o[k] = typeof a[k] === 'number' && typeof b[k] === 'number' ? a[k] + (b[k] - a[k]) * t : (t < 0.5 ? a[k] : b[k]);
  for (const k in b) if (!(k in o)) o[k] = b[k];
  return o;
}
export const curve = {
  lineare: (t) => t,
  morbida: (t) => t * t * (3 - 2 * t),
  scatto: (t) => 1 - Math.pow(1 - t, 3),     // parte veloce e frena: i colpi
  carica: (t) => t * t,                       // parte lenta: le rincorse
};

/* Campiona un'animazione a chiavi: chiavi = [{ t: 0..1, posa, curva? }] */
export function campiona(chiavi, t) {
  if (t <= chiavi[0].t) return { ...chiavi[0].posa };
  for (let i = 0; i < chiavi.length - 1; i++) {
    const a = chiavi[i], b = chiavi[i + 1];
    if (t <= b.t) {
      const f = (t - a.t) / (b.t - a.t || 1);
      return mescola(a.posa, b.posa, (curve[b.curva] || curve.morbida)(f));
    }
  }
  return { ...chiavi[chiavi.length - 1].posa };
}

export { giu };
