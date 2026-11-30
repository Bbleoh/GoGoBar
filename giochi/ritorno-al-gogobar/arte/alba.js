/* ════════════════════════════════════════════════════════════════
   L'ALBA: i colori del mattino di Medellín, condivisi dalla scena iniziale (scena/intro.js) e dal prologo,
   dove il cielo e le Ande passano piano dall'alba rosa al giorno (arte/sfondo.js).
     dipingiCielo()  un cielo a bande col retino (e l'alone del sole, se c'è)
     ricolora()      una fascia delle Ande vere (dati/ande-N.png) coi colori dell'alba: in controluce o all'enrosadira
════════════════════════════════════════════════════════════════ */
import { L, A } from '../motore/schermo.js';

export const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
export const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
export const h2 = (a, b) => { let n = (a * 374761393 + b * 668265263) | 0; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export const stringi = (v, a, b) => Math.max(a, Math.min(b, v));
export const rampa = (stops, u) => {
  for (let i = 1; i < stops.length; i++) if (u <= stops[i][0]) { const [p0, c0] = stops[i - 1], [p1, c1] = stops[i]; return mix(c0, c1, (u - p0) / (p1 - p0)); }
  return stops[stops.length - 1][1];
};
export const rampaHex = (s) => s.map(([p, c]) => [p, hex(c)]);

/* ── i cieli: gradiente a bande con il retino (come i pixel di una volta), e l'alone del sole ── */
// controluce, guardando l'alba: indaco in alto, viola, rosa, corallo, oro all'orizzonte
export const CIELO_ALBA = rampaHex([[0, '#16153a'], [0.2, '#2a245c'], [0.4, '#523878'], [0.58, '#93497a'], [0.72, '#d0686c'], [0.85, '#f39c62'], [1, '#ffd080'], [1.25, '#ffecb4'], [1.5, '#fff8e6']]);
// dall'altra parte: blu in alto, la fascia rosa (la cintura di Venere), poi l'ombra della terra, blu-viola, sull'orizzonte
export const CIELO_OVEST = rampaHex([[0, '#1c2a62'], [0.3, '#34407c'], [0.52, '#6a5a98'], [0.66, '#c084a8'], [0.76, '#eaa2a8'], [0.84, '#b08aac'], [0.93, '#6e6c9e'], [1, '#5c5e92']]);
export function dipingiCielo(stops, orizzonte, sole = null, bande = 22) {
  const [c, x] = tela(L, A), img = x.createImageData(L, A), d = img.data;
  for (let y = 0; y < A; y++) for (let px = 0; px < L; px++) {
    let v = Math.min(1, y / orizzonte);
    if (sole) {
      const r = Math.hypot((px - sole.x) / 1.7, (y - sole.y) * 1.15), alone = Math.max(0, 1 - r / 170), nucleo = Math.max(0, 1 - r / 30);
      v = v * 0.9 + alone * alone * 0.4 + nucleo * nucleo * 0.6;
    }
    const q = Math.max(0, Math.round(v * bande + BAYER[y & 3][px & 3] / 16 - 0.47)) / bande;
    const col = rampa(stops, q), i = (y * L + px) * 4;
    d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  return c;
}

/* ── le Ande vere (dati/ande-0..3.png, viste da Ayurá), ricolorate per l'alba ──
   controluce: sagome viola sempre più chiare e rosate con la distanza, la nebbia d'oro in basso,
   il bordo acceso dal sole dietro (più forte vicino al sole). enrosadira: le facce rivolte a noi prendono il rosa.
   notte (la scena del decollo): blu notte col filo di luna sulle creste, il bagliore arancio della città in basso
   e le comunas accese (opz: finestre = quante case hanno la luce, casa = il colore delle case al buio). */
export const ORIZ = 78;                                 // la riga dell'orizzonte nelle immagini
export const MONTI = {
  controluce: [
    { ombra: '#a67896', luce: '#dca0a2', foschia: '#ffcf9c', bordo: '#fff4d0' },      // 0 = la fascia più lontana (ande-3)
    { ombra: '#7a5888', luce: '#a87e96', foschia: '#f2b08e', bordo: '#ffe0a8' },
    { ombra: '#523f74', luce: '#76608c', foschia: '#d8968a', bordo: '#ffca8c' },
    { ombra: '#2c2650', luce: '#463a6c', foschia: '#a06c88', bordo: '#ffb070' },      // 3 = la più vicina (ande-0)
  ],
  enrosadira: [
    { ombra: '#8a7aa8', luce: '#f0b8b0', foschia: '#a8a0c8', bordo: '#ffe2c8' },
    { ombra: '#6a5c94', luce: '#e8a098', foschia: '#9088b8', bordo: '#ffd0b0' },
    { ombra: '#4c4278', luce: '#c47c84', foschia: '#7a72a6', bordo: '#ffb890' },
    { ombra: '#302a58', luce: '#86587a', foschia: '#5e5888', bordo: '#f0a080' },
  ],
  notte: [
    { ombra: '#2a2c58', luce: '#3c4076', foschia: '#7a4e6a', bordo: '#8e98cc' },
    { ombra: '#202250', luce: '#30356a', foschia: '#86505e', bordo: '#7682bc' },
    { ombra: '#181a40', luce: '#262a58', foschia: '#96564e', bordo: '#5c68a2' },
    { ombra: '#10122c', luce: '#1c2046', foschia: '#a25c42', bordo: '#48528a' },
  ],
};
export function ricolora(img, p, quale, sole, x0, opz = {}) {
  const W = img.width, H = img.height, [c, x] = tela(W, H); x.drawImage(img, 0, 0);
  const id = x.getImageData(0, 0, W, H), d = id.data, out = new Uint8ClampedArray(d.length);
  const [om, lu, fo, bo] = [p.ombra, p.luce, p.foschia, p.bordo].map(hex);
  const pieno = (i, j) => j >= 0 && j < H && d[(j * W + ((i % W) + W) % W) * 4 + 3] > 100;
  const vicina = quale >= 2, casa = hex(opz.casa || '#c0644a'), finestra = hex(opz.finestra || '#ffe0a0'), luci = opz.finestre ?? (sole ? 0.035 : 0.015);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = (j * W + i) * 4; if (d[k + 3] < 100) continue;
    const l = (0.3 * d[k] + 0.59 * d[k + 1] + 0.11 * d[k + 2]) / 255;
    // il rilievo dell'immagine resta, schiacciato: in controluce quasi sagoma, all'enrosadira più acceso
    let col = mix(om, lu, stringi((l - 0.18) / 0.6, 0, 1) * (sole ? 0.55 : 0.9));
    // le comunas: casette di mattoni che salgono sui pendii vicini (più fitte in basso), qualche finestra accesa
    const sotto = j - (ORIZ - (vicina ? 24 : 10));
    if (quale >= 2 && sotto > 0) {
      const cx = Math.floor(i / 2), cy = j, r = h2(cx, cy);
      if (r < Math.min(0.55, sotto / (quale === 3 ? 34 : 26)) && (j % 2 === 0 || h2(cx, cy - 1) < 0.5)) {
        const tono = mix(col, mix(casa, fo, quale === 3 ? 0.3 : 0.55), quale === 3 ? 0.55 : 0.4);    // le case: un velo di mattone sul pendio
        col = h2(cx + 7, cy) < 0.25 ? mix(tono, hex('#f0d8c8'), 0.25) : tono;
        if (h2(cx, cy + 9) < luci) col = mix(finestra, fo, quale === 3 ? 0 : 0.35);
      }
    }
    // la nebbia del fondovalle, che si alza verso l'orizzonte
    const neb = stringi((j - (ORIZ - 36)) / 44, 0, 1); col = mix(col, fo, neb * neb * 0.8);
    // il bordo: in controluce il sole dietro accende le creste (di più vicino al sole); all'enrosadira le cime
    if (!pieno(i, j - 1) || !pieno(i, j - 2)) {
      const forte = !pieno(i, j - 1) ? 1 : 0.45;
      const k2 = sole ? 0.35 + 0.65 * Math.exp(-((((i - x0) - sole.x) / 120) ** 2)) : 0.7;
      col = mix(col, bo, forte * k2);
    }
    // il retino: mezzo passo di colore sì e no, per non fare bande lisce da computer
    const q = (BAYER[j & 3][i & 3] / 16 - 0.5) * 6;
    out[k] = col[0] + q; out[k + 1] = col[1] + q; out[k + 2] = col[2] + q; out[k + 3] = 255;
  }
  id.data.set(out); x.putImageData(id, 0, 0);
  return c;
}

// il mattino che viene dopo l'alba: il cielo già blu, ma ancora caldo sull'orizzonte
export const CIELO_ORO = rampaHex([[0, '#2a58a6'], [0.4, '#467ec6'], [0.7, '#8ab4dc'], [0.86, '#e2d2bc'], [1, '#ffd6a0']]);
