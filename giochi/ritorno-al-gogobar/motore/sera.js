/* ════════════════════════════════════════════════════════════════
   LA SERA (livello 4, Las Palmas): l'ora del giorno che va avanti salendo la montagna. Si parte nel tardo pomeriggio,
   salendo il sole tramonta dietro la cordigliera di fronte, verso la cima è notte e giù nella valle si accendono le luci.
   L'ora la dà l'altezza di Vito (non il tempo): il livello dichiara le tappe, LIVELLO.sera.tappe = [[y nel mondo (px), k], ...]
   (dalla più bassa alla più alta), e tra una tappa e l'altra si va dritti. L'ora non torna mai indietro (scendendo di
   nuovo, o nella bajada dopo l'Alto, resta notte) e si muove piano (non salta passando da una stanza all'altra).

   SERA = { k, tramonto, notte, luci, nebbia }, da leggere ovunque (import { SERA } from '../motore/sera.js'):
     k          0 tardo pomeriggio · 0.2 il sole d'oro basso · 0.38 il tramonto (il sole sulla cresta) · 0.6 l'imbrunire · 1 notte
     tramonto   0..1..0, il picco dei colori del tramonto (arancio, salmone, i cumuli rosa) intorno a k = 0.38
     notte      0..1, quanto è buio (da k = 0.45 a 1)
     luci       0..1, le luci della città e delle case (si accendono da k = 0.5, tutte a k = 0.8)
     nebbia     0..1, la nebbia dell'Alto: la scrive arte/nebbia.js (1 nella neblina, 0.3 sull'Alto, 0 altrove; qui resta 0)
════════════════════════════════════════════════════════════════ */
export const SERA = { k: 0, tramonto: 0, notte: 0, luci: 0, nebbia: 0, attiva: false };

const liscio = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };

/* k all'altezza y (px nel mondo, y verso il basso: più su = y più piccola) */
export function oraAllAltezza(tappe, y) {
  if (!tappe || !tappe.length) return 0;
  if (y >= tappe[0][0]) return tappe[0][1];
  for (let i = 1; i < tappe.length; i++) {
    const [y1, k1] = tappe[i], [y0, k0] = tappe[i - 1];
    if (y >= y1) return k0 + (k1 - k0) * (y0 - y) / Math.max(1, y0 - y1);
  }
  return tappe[tappe.length - 1][1];
}

/* fissa l'ora (per i test, o per chi arriva in un punto già alto) */
export function fissaSera(k) {
  SERA.k = Math.max(0, Math.min(1, k));
  SERA.tramonto = Math.max(0, 1 - Math.abs(SERA.k - 0.38) / 0.24);
  SERA.tramonto = SERA.tramonto * SERA.tramonto * (3 - 2 * SERA.tramonto);
  SERA.notte = liscio((SERA.k - 0.45) / 0.5);
  SERA.luci = liscio((SERA.k - 0.5) / 0.3);
}

/* un tick: l'ora va verso quella dell'altezza di Vito, piano, e mai indietro */
export function aggiornaSera(tappe, y, dt) {
  SERA.attiva = true;
  const meta = Math.max(SERA.k, oraAllAltezza(tappe, y));
  fissaSera(SERA.k + (meta - SERA.k) * Math.min(1, dt * 0.8));
}
