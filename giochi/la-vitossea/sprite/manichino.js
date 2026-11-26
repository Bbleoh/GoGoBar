/* Manichino da vetrina del Centro de la Moda (Itagüí): il bersaglio per allenarsi.
   Stesso rig di Vito: plastica color carne su un'asta di metallo con la base tonda. */
import { Tela, LUCE_BASE, giu } from './rig.js';

export const FRAME_M = { w: 64, h: 86, ox: 32, piedi: 83 };
const PAL = {
  plastica: ['#4a3430', '#76584a', '#a17f68', '#c8a68a', '#e4c8aa', '#f6e2c8'],
  asta: ['#14151c', '#262833', '#3d414f', '#5a6070', '#7f8696', '#aab2c2'],
  stoffa: ['#1e1028', '#3a1c4c', '#5a2a74', '#7c3c9c', '#a05cc0', '#c88ae0'],   // una maglietta viola in saldo
};
const BIANCO = Object.fromEntries(Object.keys(PAL).map((k) => [k, ['#c9c2b8', '#ddd6cc', '#ebe5dc', '#f5f0e8', '#fbf8f2', '#ffffff']]));

/* inclinazione in gradi (oscilla quando lo colpisci); lampo = tutto bianco per un frame */
export function frameManichino(inclina = 0, lampo = false, luce = LUCE_BASE) {
  const K = 1.35;                                               // stessa scala di Vito
  const t = new Tela(FRAME_M.w, FRAME_M.h);
  const base = [FRAME_M.ox, FRAME_M.piedi];
  t.capsula(base[0] - 11, base[1] - 1, base[0] + 11, base[1] - 1, 2, 2, 'asta');          // base tonda
  const su = giu(180 + inclina);                                                            // l'asta si inclina dalla base
  const pt = (k) => [base[0] + su[0] * k * K, base[1] + su[1] * k * K];
  t.capsula(...pt(1), ...pt(22), 1.3, 1.3, 'asta');
  const bacino = pt(22), spalle = pt(40), testa = pt(47);
  t.capsula(...bacino, ...pt(28), 5.4, 5, 'plastica');                                      // fianchi
  t.capsula(...pt(27), ...spalle, 4.8, 6, (u) => (u > 0.1 ? 'stoffa' : 'plastica'));        // busto con la maglia
  for (const lato of [-1, 1]) {                                                             // braccia rigide
    const s = [spalle[0] + lato * 5.5, spalle[1] + 1];
    const g = giu(inclina + lato * 8);
    t.capsula(...s, s[0] + g[0] * 18, s[1] + g[1] * 18, 2, 1.6, (u) => (u < 0.35 ? 'stoffa' : 'plastica'), lato < 0);
  }
  t.capsula(...pt(41), ...pt(43), 2.4, 2.4, 'plastica');                                    // collo
  t.capsula(...testa, ...testa, 4.4, 4.4, 'plastica');                                      // testa liscia, senza faccia
  return t.colora(lampo ? BIANCO : PAL, luce);
}
