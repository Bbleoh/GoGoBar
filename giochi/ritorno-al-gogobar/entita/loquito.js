/* ════════════════════════════════════════════════════════════════
   LOQUITO de la calle (livello 1: gentile e leggibile).
   Cammina avanti e indietro (si gira contro i muri e sul bordo dei piani). Se Vito gli è davanti e vicino
   si ferma e alza le braccia gridando (il segnale), poi fa uno scatto corto e si riposa.
   Toccarlo toglie 1 di vita e spinge via Vito. Un'arepa per terra lì vicino: ci va e la mangia.
   Il flash del telefono, o un tuffo sulla testa, lo stordiscono: barcolla e ci si passa accanto.
════════════════════════════════════════════════════════════════ */
import { Entita } from './entita.js';
import { muovi, T } from '../motore/mondo.js';
import { LOQUITO } from '../sprite/loquito.js';

export const P_LOQUITO = { cammina: 30, scatto: 118, va: 44, vista: 60, allerta: 0.55, scattoT: 0.38, riposo: 0.8, mangia: 4, stordito: 2.5 };
const P = P_LOQUITO;

/* limiti = { x0, x1 } in px: la stanza del loquito (non esce, si gira sul bordo) */
export function creaLoquito(x, y, limiti = null) {
  return new Entita({ tipo: 'loquito', alto: 26, x, y, w: 6, h: 17, vx: 0, vy: 0, dir: -1, aTerra: false, muro: 0, soffitto: false, attraversa: -1, limiti,
           stato: 'cammina', t: 0, meta: null, anim: 'cammina', animT: 0, frame: 0 });
}

export const corpoLoquito = (q) => ({ x0: q.x - q.w / 2, x1: q.x + q.w / 2, y0: q.y - q.h, y1: q.y });
export const testaLoquito = (q) => ({ x0: q.x - 4, x1: q.x + 4, y0: q.y - q.h - 2, y1: q.y - q.h + 4 });
export const innocuo = (q) => q.stato === 'mangia' || q.stato === 'stordito';
export function stordisci(q) { q.stato = 'stordito'; q.t = P.stordito; q.vx = 0; }

/* davanti c'è un muro, finisce il pavimento o finisce la sua stanza? */
function bloccato(q, m) {
  const xa = q.x + q.dir * (q.w / 2 + 2);
  // il bordo della stanza blocca solo andando verso fuori (se è già fuori, può rientrare)
  if (q.limiti && ((q.dir < 0 && xa < q.limiti.x0 + 2) || (q.dir > 0 && xa > q.limiti.x1 - 2))) return true;
  const cx = Math.floor(xa / T);
  const muro = m.tipo(cx, Math.floor((q.y - 4) / T)) === 1;
  const sotto = m.tipo(cx, Math.floor((q.y + 2) / T));
  return muro || (q.aTerra && sotto !== 1 && sotto !== 2);
}
function vede(q, v) {
  const dx = (v.x - q.x) * q.dir;
  return dx > 0 && dx < P.vista && Math.abs(v.y - q.y) < 20;
}

export function aggiornaLoquito(q, m, vito, arepas, dt, ev) {
  q.t -= dt;
  // un'arepa per terra lì vicino, sullo stesso piano: ci va
  if (q.stato !== 'stordito' && q.stato !== 'mangia' && q.stato !== 'va') {
    const a = arepas.find((p) => p.ferma && !p.presa && p !== q.ignora && Math.abs(p.x - q.x) < 100 && Math.abs(p.y - q.y) < 20);
    if (a) { q.stato = 'va'; q.meta = a; }
  }
  switch (q.stato) {
    case 'cammina':
      if (q.aTerra && bloccato(q, m)) q.dir = -q.dir;
      q.vx = q.dir * P.cammina;
      if (vede(q, vito)) { q.stato = 'allerta'; q.t = P.allerta; ev('loquitoGrida', { x: q.x, y: q.y - 18 }); }
      break;
    case 'allerta': q.vx = 0; if (q.t <= 0) { q.stato = 'scatto'; q.t = P.scattoT; } break;
    case 'scatto': q.vx = bloccato(q, m) ? 0 : q.dir * P.scatto; if (q.t <= 0) { q.stato = 'riposo'; q.t = P.riposo; } break;
    case 'riposo': q.vx = 0; if (q.t <= 0) q.stato = 'cammina'; break;
    case 'va': {
      const a = q.meta;
      if (!a || a.vita <= 0 || a.presa) { q.stato = 'cammina'; q.meta = null; break; }
      q.dir = Math.sign(a.x - q.x) || q.dir;
      if (bloccato(q, m)) { q.stato = 'cammina'; q.vx = 0; q.ignora = a; q.meta = null; break; }   // non ci arriva: la lascia stare
      q.vx = q.dir * P.va;
      if (Math.abs(a.x - q.x) < 4) { q.stato = 'mangia'; q.t = P.mangia; a.presa = true; a.vita = 0; q.meta = null; ev('loquitoMangia', { x: q.x, y: q.y }); }
      break;
    }
    case 'mangia': case 'stordito': q.vx = 0; if (q.t <= 0) q.stato = 'cammina'; break;
  }
  q.vy = Math.min(q.vy + 1445 * dt, 223);
  muovi(m, q, q.vx * dt, q.vy * dt);
  // animazione
  const anim = { cammina: 'cammina', va: 'cammina', allerta: 'allerta', scatto: 'scatto', riposo: 'fermo', mangia: 'mangia', stordito: 'stordito' }[q.stato];
  if (anim !== q.anim) { q.anim = anim; q.animT = 0; }
  q.animT += dt;
  const A = LOQUITO.animazioni[q.anim];
  q.frame = Math.floor(q.animT * A.fps) % A.frames;
}
