/* Manichino da vetrina del Centro de la Moda (Itagüí): il bersaglio per allenarsi.
   Stesso rig di Vito: plastica color carne su un'asta di metallo con la base tonda. */
import { Tela, LUCE_BASE, giu } from './rig.js';

export const FRAME_M = { w: 48, h: 64, ox: 24, piedi: 62 };
const PAL = {
  plastica: ['#6e5444', '#a9856a', '#d4b08e', '#f0d6b8'],
  asta: ['#2a2c33', '#4d5260', '#7d8494', '#b4bcc9'],
  stoffa: ['#3a1f4a', '#5f2f78', '#8a46a8', '#b46fd0'],   // una maglietta viola in saldo
};
const BIANCO = Object.fromEntries(Object.keys(PAL).map((k) => [k, ['#c9c2b8', '#e9e3da', '#fbf8f2', '#ffffff']]));

/* inclinazione in gradi (oscilla quando lo colpisci); lampo = tutto bianco per un frame */
export function frameManichino(inclina = 0, lampo = false, luce = LUCE_BASE) {
  const t = new Tela(FRAME_M.w, FRAME_M.h);
  const base = [FRAME_M.ox, FRAME_M.piedi];
  t.capsula(base[0] - 8, base[1] - 1, base[0] + 8, base[1] - 1, 1.6, 1.6, 'asta');        // base tonda
  const su = giu(180 + inclina);                                                            // l'asta si inclina dalla base
  const pt = (k) => [base[0] + su[0] * k, base[1] + su[1] * k];
  t.capsula(...pt(1), ...pt(22), 1, 1, 'asta');
  const bacino = pt(22), spalle = pt(40), testa = pt(47);
  t.capsula(...bacino, ...pt(28), 5.5, 5, 'plastica');                                      // fianchi
  t.capsula(...pt(27), ...spalle, 5, 6.2, (u) => (u > 0.1 ? 'stoffa' : 'plastica'));       // busto con la maglia
  for (const lato of [-1, 1]) {                                                             // braccia rigide
    const s = [spalle[0] + lato * 5.5, spalle[1] + 1];
    const g = giu(inclina + lato * 8);
    t.capsula(...s, s[0] + g[0] * 14, s[1] + g[1] * 14, 1.9, 1.6, (u) => (u < 0.35 ? 'stoffa' : 'plastica'), lato < 0);
  }
  t.capsula(...pt(41), ...pt(43), 1.8, 1.8, 'plastica');                                    // collo
  t.capsula(...testa, ...testa, 4.6, 4.6, 'plastica');                                      // testa liscia, senza faccia
  return t.colora(lampo ? BIANCO : PAL, luce);
}
