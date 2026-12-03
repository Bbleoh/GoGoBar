/* La pausa (Esc, P, Start): il gioco si ferma e tutti i suoni con lui.
   Ogni modulo che suona registra qui il suo AudioContext; in pausa si sospendono tutti, e niente li fa ripartire
   (né un tasto premuto nel menu, né la scheda che torna visibile) finché la pausa non finisce. */
const contesti = new Set();
let ferma = false;
export const inPausa = () => ferma;
export function registraAudio(ctx) { contesti.add(ctx); if (ferma) ctx.suspend(); }
export function pausaAudio(on) {
  ferma = on;
  for (const c of contesti) {
    if (c.state === 'closed') continue;
    if (on) c.suspend(); else if (!document.hidden) c.resume();
  }
}
