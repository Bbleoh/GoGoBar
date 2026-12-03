/* Manichino da vetrina del Centro de la Moda (Itagüí), in stile Celeste: testa liscia senza faccia,
   maglietta viola in saldo, asta e base tonda, contorno scuro. Alto ~20 px come Vito.
   Quando oscilla si piega dall'asta: le righe in alto scorrono di lato (niente rotazioni sfocate). */
export const FRAME_M = { w: 20, h: 26, ox: 10, piedi: 24 };

const DISEGNO = [
  '...ppp...',
  '..ppPpp..',
  '..ppppp..',
  '...ppp...',
  '....p....',
  '.vvvvvvv.',
  'vvVVVVVvv',
  'pvVVVVVvp',
  'p.vVVVv.p',
  'p.vvvvv.p',
  '..vvvvv..',
  '..ppppp..',
  '..ppppp..',
  '....a....',
  '....a....',
  '....a....',
  '....a....',
  '....a....',
  '....a....',
  '....a....',
  '..aaaaa..',
  '.aAAAAAa.',
];
const COLORI = { p: '#d9b896', P: '#f2dcc0', v: '#6a2f8a', V: '#8e46b0', a: '#3a3f4e', A: '#6b7386' };
const BIANCO = Object.fromEntries(Object.keys(COLORI).map((k) => [k, '#f4f0ea']));
const CONTORNO = '#1b1426';

/* inclinazione in gradi (positiva = la testa va a destra); lampo = tutto bianco per un frame */
export function frameManichino(inclina = 0, lampo = false) {
  const { w, h } = FRAME_M, col = lampo ? BIANCO : COLORI;
  const c = new Array(w * h).fill(null);
  const altezza = DISEGNO.length, x0 = FRAME_M.ox - 4, y0 = FRAME_M.piedi - altezza + 1;
  DISEGNO.forEach((r, j) => {
    const sopra = altezza - 1 - j;                                   // righe dalla base
    const sposta = Math.round(Math.tan(inclina * Math.PI / 180) * sopra * 0.9);
    for (let i = 0; i < r.length; i++) if (col[r[i]]) {
      const x = x0 + i + sposta, y = y0 + j;
      if (x >= 0 && x < w && y >= 0 && y < h) c[y * w + x] = col[r[i]];
    }
  });
  const out = new Uint8ClampedArray(w * h * 4);
  const pieno = (x, y) => x >= 0 && y >= 0 && x < w && y < h && c[y * w + x];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let hex = c[y * w + x];
    if (!hex && (pieno(x - 1, y) || pieno(x + 1, y) || pieno(x, y - 1) || pieno(x, y + 1))) hex = CONTORNO;
    if (!hex) continue;
    const n = parseInt(hex.slice(1), 16);
    out.set([n >> 16 & 255, n >> 8 & 255, n & 255, 255], (y * w + x) * 4);
  }
  return new ImageData(out, w, h);
}
