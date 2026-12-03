/* ════════════════════════════════════════════════════════════════
   LA LINGUA: italiano o spagnolo. Cambiano l'HUD, gli avvisi, i menu, quel che dice Vito e quel che dicono i
   personaggi (in italiano hanno la loro traduzione); i cartelli, i graffiti e i nomi dei posti restano di Medellín.
     LINGUA            'it' | 'es' (scelta salvata nel browser; la prima volta: quella del browser)
     tr(it, es)        la stringa nella lingua di adesso (per quel che si scrive subito: avvisi, HUD)
     D(it, es)         la coppia, da risolvere quando si disegna (battute dei personaggi, pensieri): così cambiando
                       lingua cambia anche quel che è già sullo schermo
     D(it, es, padIt, padEs)  con i nomi dei tasti: la seconda coppia vale col pad e col touch (i cartelli del tutorial:
                       [SPAZIO] SALTA → [A] SALTA; motore/comandi.js)
     tx(v)             risolve una coppia (o lascia com'è una stringa)
     cambiaLingua(l)   la cambia (la salva e avvisa chi ascolta: il selettore della pagina, il titolo)
════════════════════════════════════════════════════════════════ */
import { PULSANTI } from './comandi.js';
const CHIAVE = 'ritorno-lingua';

export let LINGUA = (() => {
  try { const l = localStorage.getItem(CHIAVE); if (l === 'it' || l === 'es') return l; } catch (e) {}
  return /^es\b/i.test(navigator.language || '') ? 'es' : 'it';
})();

const ascolta = new Set();
export const tr = (it, es) => (LINGUA === 'es' ? es : it);
export const D = (it, es, padIt, padEs = padIt) => (padIt === undefined ? { it, es } : { it, es, pad: { it: padIt, es: padEs } });
// (l: una lingua precisa; pad: le scritte coi tasti del pad e del touch)
export const tx = (v, l = LINGUA, pad = PULSANTI()) => (v && typeof v === 'object' && 'it' in v ? (pad && v.pad ? v.pad[l] : v[l]) : v);
export function cambiaLingua(l) {
  if (l !== 'it' && l !== 'es') return;
  LINGUA = l;
  try { localStorage.setItem(CHIAVE, l); } catch (e) {}
  document.documentElement.lang = l;
  for (const f of ascolta) f(l);
}
export const quandoCambia = (f) => { ascolta.add(f); return () => ascolta.delete(f); };
document.documentElement.lang = LINGUA;
