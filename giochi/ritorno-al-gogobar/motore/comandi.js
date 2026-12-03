/* ════════════════════════════════════════════════════════════════
   CON COSA SI GIOCA: la tastiera, il pad o il touch (telefono, tablet). Lo decide motore/input.js (l'ultima cosa usata);
   qui lo sanno tutti quelli che scrivono qualcosa sui tasti:
     COMANDI               'tastiera' | 'pad' | 'tocco'
     PULSANTI()            true col pad e col touch: i pulsanti sullo schermo hanno le lettere del pad (A salto, B dash,
                           X arepa, Y flash), così ogni scritta "A: OK", "X" vale per tutti e due
     cambiaComandi(c)      lo cambia e avvisa chi ascolta (i cartelli del tutorial si ridipingono: [SPAZIO] → [A])
     quandoCambianoComandi(f)
   Si parte col touch se lo schermo è il puntatore principale (un telefono, un tablet); se no con la tastiera.
════════════════════════════════════════════════════════════════ */
const toccoPrima = (() => {
  try { return matchMedia('(pointer: coarse)').matches && (navigator.maxTouchPoints || 0) > 0; } catch (e) { return false; }
})();
export let COMANDI = toccoPrima ? 'tocco' : 'tastiera';
export const PULSANTI = () => COMANDI !== 'tastiera';
const ascolta = new Set();
export function cambiaComandi(c) {
  if (c === COMANDI) return;
  const prima = PULSANTI();
  COMANDI = c;
  for (const f of ascolta) f(c, prima !== PULSANTI());       // (il secondo: sono cambiate le scritte dei tasti)
}
export const quandoCambianoComandi = (f) => { ascolta.add(f); return () => ascolta.delete(f); };
