/* ════════════════════════════════════════════════════════════════
   RITORNO AL GOGOBAR · RIG DEI PERSONAGGI
   I personaggi non sono disegnati frame per frame: sono uno scheletro con volumi (gambe,
   braccia, busto, vestiti) e una testa dipinta a mano pixel per pixel. Ogni posa si rasterizza
   in pixel, senza antialiasing, con una luce "dipinta":
     - tanti toni per materiale con lo spostamento di tinta (ombre fredde, luci calde),
     - luce di contorno colorata dall'ambiente da un lato e una luce fredda di riempimento dall'altro,
     - ombra di contatto dove un pezzo davanti copre uno dietro,
     - niente contorno nero: dal lato in ombra un bordo scuro colorato, dal lato in luce niente.
   La luce viene dal livello e dal tempo (sole, nuvole, pioggia, sera): lo stesso Vito si rillumina.

   Il personaggio guarda a destra; a sinistra si specchia l'immagine.
   Angoli in gradi, misurati dalla verticale verso il basso: positivo = in avanti.
════════════════════════════════════════════════════════════════ */

export const RAD = Math.PI / 180;
export const giu = (a) => [Math.sin(a * RAD), Math.cos(a * RAD)];   // direzione "verso il basso" ruotata in avanti di a
export function norm(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
function hex(c) { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
const mescolaRGB = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/* Luci: dir = da dove arriva la luce principale (x destra, y giù, z verso chi guarda);
   rim = colore del contorno illuminato, rimDa = da che parte arriva (2D); riempi = luce fredda dall'altra parte. */
export const LUCI = {
  sole:     { dir: norm([-0.45, -0.7, 0.55]), rim: '#ffd59a', rimDa: [-1, -0.35], riempi: '#6f8fd8', bordo: '#1b1430' },
  nuvole:   { dir: norm([-0.2, -0.85, 0.5]), rim: '#e8eefa', rimDa: [-0.6, -1], riempi: '#7f8db0', bordo: '#1a1a2a' },
  pioggia:  { dir: norm([0.1, -0.9, 0.45]), rim: '#9fc4ff', rimDa: [0.4, -1], riempi: '#3d4f80', bordo: '#10121e' },
  tramonto: { dir: norm([0.85, -0.3, 0.45]), rim: '#ff9a4d', rimDa: [1, -0.2], riempi: '#7a4fb0', bordo: '#1e1028' },
};
export const LUCE_BASE = LUCI.sole;

/* G-buffer: per ogni pixel il materiale (o un colore dipinto), la normale, il pezzo e l'ordine. */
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

  /* Capsula da A a B. r1 e r2 sono i raggi agli estremi, oppure r1 è una funzione r(t) (polpacci, avambracci).
     mat(t, s) dice il materiale lungo il pezzo (t da 0 in A a 1 in B; s da -1 a 1 attraverso il pezzo). */
  capsula(ax, ay, bx, by, r1, r2, mat, lontano = false) {
    const p = this.nuovoPezzo();
    const rad = typeof r1 === 'function' ? r1 : (t) => r1 + (r2 - r1) * t;
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-6, L = Math.sqrt(L2);
    const ux = dx / L, uy = dy / L;
    let rmax = 0; for (let k = 0; k <= 10; k++) rmax = Math.max(rmax, rad(k / 10));
    const x0 = Math.floor(Math.min(ax, bx) - rmax - 1), x1 = Math.ceil(Math.max(ax, bx) + rmax + 1);
    const y0 = Math.floor(Math.min(ay, by) - rmax - 1), y1 = Math.ceil(Math.max(ay, by) + rmax + 1);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5 - ax, py = y + 0.5 - ay;
      let t = (px * dx + py * dy) / L2; t = Math.max(0, Math.min(1, t));
      const cx = px - dx * t, cy = py - dy * t, d = Math.hypot(cx, cy);
      const r = rad(t);
      if (d > r) continue;
      const nx = cx / r, ny = cy / r;
      const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      this.metti(x, y, typeof mat === 'function' ? mat(t, nx * -uy + ny * ux) : mat, nx, ny, nz, p, lontano);
    }
    return p;
  }

  /* Poligono pieno (vestiti: l'orlo della maglietta, i pantaloncini): normali da un centro. */
  poligono(punti, mat, cx, cy, R, lontano = false) {
    const p = this.nuovoPezzo();
    const xs = punti.map((q) => q[0]), ys = punti.map((q) => q[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++)
      for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) {
        let dentro = false;
        for (let i = 0, j = punti.length - 1; i < punti.length; j = i++) {
          const [xi, yi] = punti[i], [xj, yj] = punti[j];
          if ((yi > y + 0.5) !== (yj > y + 0.5) && x + 0.5 < ((xj - xi) * (y + 0.5 - yi)) / (yj - yi) + xi) dentro = !dentro;
        }
        if (!dentro) continue;
        let nx = (x + 0.5 - cx) / R, ny = (y + 0.5 - cy) / R; const l = Math.hypot(nx, ny); if (l > 0.95) { nx *= 0.95 / l; ny *= 0.95 / l; }
        this.metti(x, y, typeof mat === 'function' ? mat(x, y) : mat, nx, ny, Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), p, lontano);
      }
    return p;
  }

  /* Disegno a mano (righe di caratteri): ogni carattere è un materiale da illuminare o un colore '#rrggbb'
     già dipinto. Le normali (per la luce di contorno) vengono da una sfera di raggio R centrata in (cx, cy). */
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

  /* Dal G-buffer ai colori. pal: materiale → rampa di toni (dal più scuro al più chiaro). */
  colora(pal, luce = LUCE_BASE, opz = {}) {
    const { w, h } = this, out = new Uint8ClampedArray(w * h * 4);
    const L = luce.dir, rim = hex(luce.rim), fill = hex(luce.riempi), bordo = hex(luce.bordo);
    const rd = luce.rimDa, rl = Math.hypot(rd[0], rd[1]) || 1, rdx = rd[0] / rl, rdy = rd[1] / rl;
    const vuoto = (x, y) => x < 0 || y < 0 || x >= w || y >= h || !this.mat[y * w + x];
    const col = new Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, m = this.mat[i];
      if (!m) continue;
      const nx = this.n[i * 3], ny = this.n[i * 3 + 1], nz = this.n[i * 3 + 2];
      let c;
      if (m[0] === '#') c = hex(m);                                   // pixel dipinto a mano
      else {
        const rampa = pal[m];
        if (typeof rampa === 'string') c = hex(rampa);
        else {
          const n = rampa.length;
          const d = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
          let t = Math.round((0.12 + 0.88 * Math.pow(d, 0.9)) * (n - 1));
          if (this.lontano[i]) t -= 1;
          // ombra di contatto: un pezzo disegnato dopo (davanti) tocca questo pixel
          const pz = this.pezzo[i];
          for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const xx = x + ox, yy = y + oy;
            if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
            if (this.pezzo[yy * w + xx] > pz && this.mat[yy * w + xx]) { t -= 2; break; }
          }
          c = hex(rampa[Math.max(0, Math.min(n - 1, t))]);
        }
      }
      // bordi: luce di contorno colorata dal lato della luce, riempimento freddo dall'altro
      let bordoVerso = null;
      for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) if (vuoto(x + ox, y + oy)) { bordoVerso = bordoVerso ? [bordoVerso[0] + ox, bordoVerso[1] + oy] : [ox, oy]; }
      if (bordoVerso && opz.rim !== false) {
        const verso = bordoVerso[0] * rdx + bordoVerso[1] * rdy;
        if (verso > 0.3) c = mescolaRGB(c, rim, m[0] === '#' ? 0.55 : 0.75);
        else if (verso < -0.3 && m[0] !== '#') c = mescolaRGB(c, fill, 0.35);   // la faccia dipinta a mano tiene i suoi colori
      }
      col[i] = c;
      out.set([c[0], c[1], c[2], 255], i * 4);
    }
    // bordo scuro colorato solo dal lato in ombra (dal lato in luce la luce di contorno basta)
    if (opz.bordo !== false) {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (this.mat[i]) continue;
        let somma = null, n = 0, vx = 0, vy = 0;
        for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const xx = x + ox, yy = y + oy;
          if (xx < 0 || yy < 0 || xx >= w || yy >= h || !this.mat[yy * w + xx]) continue;
          const c = col[yy * w + xx]; somma = somma ? [somma[0] + c[0], somma[1] + c[1], somma[2] + c[2]] : [...c]; n++; vx -= ox; vy -= oy;
        }
        if (!n) continue;
        if (vx * rdx + vy * rdy > 0.2) continue;                       // questo pixel vuoto sta verso la luce: niente bordo
        const c = mescolaRGB([somma[0] / n * 0.35, somma[1] / n * 0.35, somma[2] / n * 0.35], bordo, 0.5);
        out.set([c[0], c[1], c[2], 255], i * 4);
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
