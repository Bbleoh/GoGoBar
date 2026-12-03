/* ════════════════════════════════════════════════════════════════
   LA GN SENZA BENZINA (livello 4, l'inizio): Vito arriva dalla Guayabal sulla GN rossa, che tossisce (sbuffi di fumo nero,
   due strattoni), perde giri e si ferma da sola sotto la tettoia della fonda. La lancetta della benzina è a zero: lo dice
   il quadrante che spunta sopra la moto (la lancetta che cade sulla E, la spia rossa che lampeggia). Vito scende, mette il
   cavalletto e prosegue a piedi; la GN resta lì parcheggiata (davanti, ↑: si torna alla Guayabal, in discesa va anche
   senza benzina: LIVELLO.uscite). Il salto salta la scena.
     def = { x0: da dove arriva (px), x: dove si ferma (px, il centro della moto), y: il piano della strada (px), scena: bool }
   Si usa come meccanismo del livello (gioco.js: LIVELLO.meccanismi): creaBenzina(def) → (g) → { aggiorna, disegna, hud, nascondiVito }
════════════════════════════════════════════════════════════════ */
import { cuociSella, motoSola, SELLA } from '../sprite/moto.js';
import { scrivi } from '../arte/scena.js';

const CONTORNO = '#1b1426';
const GIACCA = { colori: { maglia: '#2a3040', magliaOmbra: '#161a26' }, rampe: { maglia: ['#0e1018', '#161a26', '#2a3040', '#465068'] } };
const DURATA = 2.6, SCENDE = 3.2, FINE = 3.6;                // si ferma, Vito scende, si gioca
const TOSSI = [0.55, 1.15, 1.7, 2.15];                       // quando tossisce

export function creaBenzina(def) {
  return (g) => {
    const ferma = motoSola();
    let selle = null, scena = def.scena ? { t: 0, tossi: 0, quadrante: 0 } : null;
    const quadro = { t: def.scena ? 0 : 99 };                // il quadrante della benzina (sparisce dopo un po')
    const xMoto = () => (scena && scena.t < DURATA ? def.x0 + (def.x - def.x0) * (1 - Math.pow(1 - scena.t / DURATA, 2.2)) : def.x);
    if (scena) {
      selle = cuociSella(GIACCA);
      Object.assign(g.vito, { x: def.x0, y: def.y, vx: 0, vy: 0, dir: 1 });
    }
    function finisci() {
      scena = null; quadro.t = Math.max(quadro.t, 2.4);
      Object.assign(g.vito, { x: def.x + 13, y: def.y, vx: 0, vy: 0, dir: 1, aTerra: true });
      g.vito.partenza = { x: g.vito.x, y: g.vito.y }; g.vito.sicuro = { x: g.vito.x, y: g.vito.y };
    }
    const fumo = (x, y, n, nero = true) => {
      for (let i = 0; i < n; i++) g.particelle.push({ x: x + (Math.random() - 0.5) * 3, y: y - Math.random() * 2, vx: -12 - Math.random() * 18, vy: -10 - Math.random() * 14, g: -6,
                                                      vita: 0.5 + Math.random() * 0.5, col: nero ? (Math.random() < 0.5 ? '#2a2630' : '#4a4650') : '#c8c4bc', d: Math.random() < 0.4 ? 2 : 1 });
    };
    return {
      get inScena() { return !!scena; },
      aggiorna(dt) {
        quadro.t += dt;
        if (!scena) return false;
        scena.t += dt;
        const x = xMoto();                                                     // (sceso dalla moto, Vito sta già dove resta: accanto, a destra)
        Object.assign(g.vito, { x: scena.t >= SCENDE ? def.x + 13 : x, y: def.y, vx: 0, vy: 0, dir: 1, aTerra: true, invuln: Math.max(g.vito.invuln, 0.3) });
        if (scena.t < DURATA && Math.random() < dt * 14) fumo(x - 14, def.y - 6, 1, false);   // lo scarico che fuma ancora un po'
        while (scena.tossi < TOSSI.length && scena.t >= TOSSI[scena.tossi]) {                     // tossisce: lo sbuffo nero, lo strattone
          fumo(x - 14, def.y - 6, 7); g.audio.suona('pesante', 0.28, 0.55 + scena.tossi * 0.08); g.cam.trema(0.6, 0.08);
          scena.tossi++;
        }
        if (scena.t >= DURATA && !scena.vuoto) { scena.vuoto = true; g.audio.suona('vuoto', 0.35, 0.8); setTimeout(() => g.audio.suona('vuoto', 0.3, 0.7), 260); }
        if (scena.t >= SCENDE && !scena.giu) { scena.giu = true; g.audio.suona('passo', 0.4); g.polvere(def.x + 13, def.y, 4, 0.6); }
        if (scena.t >= FINE || (scena.t > 0.6 && g.input.appena('salto'))) { if (g.input.appena('salto')) g.input.consuma('salto'); finisci(); }
        return true;
      },
      nascondiVito() { return !!scena && scena.t < SCENDE; },
      disegna(ctx, v, tempo) {
        const x = xMoto();
        if (scena && scena.t < SCENDE) {                                       // in sella, che rallenta (e si ferma)
          const giro = scena.t < DURATA ? Math.floor(scena.t * (12 - scena.t * 3.5)) % 2 : 0;
          const scatto = TOSSI.some((q) => scena.t > q && scena.t < q + 0.1) ? -1 : 0;
          const img = selle.dritto[giro][0].vero;
          ctx.drawImage(img, Math.round(x - v.x - SELLA.cx + scatto), Math.round(def.y - v.y - SELLA.cy));
          return;
        }
        ctx.drawImage(ferma, Math.round(def.x - v.x - ferma.width / 2), Math.round(def.y - v.y - ferma.height + 1));
      },
      // il quadrante della benzina, sopra la moto: la lancetta che cade sulla E, la spia rossa che lampeggia
      hud(ctx, v, tempo) {
        const t = quadro.t - (DURATA - 0.9);
        if (t < 0 || t > 4.2) return;
        const a = Math.min(1, t / 0.25, (4.2 - t) / 0.5);
        const cx = Math.round(xMoto() - v.x + 2), cy = Math.round(def.y - v.y - 44);
        ctx.save(); ctx.globalAlpha = a;
        const R = 11;
        for (let yy = -R - 1; yy <= 2; yy++) for (let xx = -R - 1; xx <= R + 1; xx++) {          // il mezzo tondo del quadrante
          const d = Math.hypot(xx, yy);
          if (d <= R + 1.2) { ctx.fillStyle = d > R ? CONTORNO : d > R - 1.5 ? '#c8c8d0' : '#1e1e26'; ctx.fillRect(cx + xx, cy + yy, 1, 1); }
        }
        ctx.fillStyle = CONTORNO; ctx.fillRect(cx - R - 1, cy + 2, 2 * R + 3, 3);
        for (let k = 0; k <= 4; k++) {                                         // le tacche, la E rossa a sinistra, la F a destra
          const an = Math.PI + (k / 4) * Math.PI, r0 = R - 4, r1 = R - 2;
          for (let r = r0; r <= r1; r++) { ctx.fillStyle = k === 0 ? '#ff3a3a' : '#e8e8f0'; ctx.fillRect(Math.round(cx + Math.cos(an) * r), Math.round(cy + Math.sin(an) * r), 1, 1); }
        }
        scrivi(ctx, 'E', cx - R + 2, cy - 4, '#ff4a4a'); scrivi(ctx, 'F', cx + R - 4, cy - 4, '#e8e8f0');
        const giu = Math.min(1, Math.max(0, t / 0.8)), an = Math.PI * (1.45 - 0.45 * giu * giu) + (giu >= 1 ? Math.sin(tempo * 30) * 0.02 : 0);   // dalla riserva alla E, poi trema
        for (let r = 0; r <= R - 3; r++) { ctx.fillStyle = '#ff7a2a'; ctx.fillRect(Math.round(cx + Math.cos(an) * r), Math.round(cy + Math.sin(an) * r), 1, 1); }
        ctx.fillStyle = '#e8e8f0'; ctx.fillRect(cx - 1, cy - 1, 3, 3);
        if (giu >= 1 && Math.floor(tempo * 5) % 2 === 0) {                     // la spia della riserva: la pompa di benzina rossa
          ctx.fillStyle = '#ff2a2a'; ctx.fillRect(cx - 2, cy - 8, 4, 5); ctx.fillStyle = '#ffd0d0'; ctx.fillRect(cx - 1, cy - 7, 2, 1);
          ctx.fillStyle = '#ff2a2a'; ctx.fillRect(cx + 2, cy - 7, 1, 3);
        }
        ctx.restore();
      },
    };
  };
}
