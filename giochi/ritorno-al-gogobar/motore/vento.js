/* ════════════════════════════════════════════════════════════════
   IL VENTO DELLA CRESTA (livello 4, l'Alto de Las Palmas): raffiche che spingono di lato, a cicli sempre uguali:
     calma    CALMA s: l'erba ondeggia appena, la bandiera pende
     avviso   AVVISO s: l'erba comincia a piegarsi e a tremare, partono le prime foglie, la bandiera si alza, il fischio sale
     raffica  RAFFICA s: l'erba si stende, le foglie e le righe bianche del vento volano, la bandiera sbatte: spinge Vito
   La spinta (px/s) si somma al movimento di Vito: in aria tutta, a terra metà, accovacciati quasi niente, nel dash poca.
   Il soffio (il rumore del vento, motore/ambiente.js) tace da solo quando il gioco si ferma (l'arrivo, i colloqui, le schede:
   gioco.js non chiama più aggiorna), o subito con muto(); la scena del decollo lo spegne con gli altri rumori del posto.
   zone: [{ stanza, x0, x1, y0, y1 (tile della stanza), verso: -1 | 1, forza (px/s), fase (s), bandiera?: [x, y] (tile) }]
     creaVento(zone, STANZE)  → { zone (in px), t, aggiorna(dt), spinta(v), fase(z) }   (lo usa anche l'esploratore dei test)
     soffia(m, v, dx)         sposta Vito di lato per la spinta (anche l'esploratore): in aria resta in aria
     effettoVento(zone)(g)    → il meccanismo per LIVELLO.meccanismi: spinge Vito, disegna l'erba, le foglie, la bandiera;
                                muto(): il soffio tace (da richiamare dove il gioco ammutolisce i rumori, se serve)
════════════════════════════════════════════════════════════════ */
import { T, muovi } from './mondo.js';
import { casuale } from '../arte/tile.js';

export const CALMA = 2.4, AVVISO = 1.1, RAFFICA = 1.7, CICLO = CALMA + AVVISO + RAFFICA;

/* a che punto del ciclo è una zona al tempo t: { nome, k (0..1 dentro la fase), spinta (0..1) } */
export function faseVento(z, t) {
  const u = (((t + (z.fase || 0)) % CICLO) + CICLO) % CICLO;
  if (u < CALMA) return { nome: 'calma', k: u / CALMA, spinta: 0, piega: 0 };
  if (u < CALMA + AVVISO) { const k = (u - CALMA) / AVVISO; return { nome: 'avviso', k, spinta: 0, piega: k * k * 0.55 }; }
  const k = (u - CALMA - AVVISO) / RAFFICA, s = Math.min(1, k / 0.12, (1 - k) / 0.12);
  return { nome: 'raffica', k, spinta: s, piega: 0.55 + 0.45 * s };
}

export function creaVento(zone, STANZE) {
  const zz = zone.map((z) => {
    const r = STANZE.find((q) => q.nome === z.stanza);
    return { ...z, x0: r.x0 + z.x0 * T, x1: r.x0 + (z.x1 + 1) * T, y0: r.y0 + z.y0 * T, y1: r.y0 + (z.y1 + 1) * T,
             bandiera: z.bandiera ? { x: r.x0 + z.bandiera[0] * T + 4, y: r.y0 + z.bandiera[1] * T } : null };
  });
  const v = {
    zone: zz, t: 0,
    aggiorna(dt) { v.t += dt; },
    fase: (z) => faseVento(z, v.t),
    /* la spinta su Vito adesso (px/s, col segno) */
    spinta(e) {
      let s = 0;
      for (const z of zz) {
        if (e.x < z.x0 || e.x > z.x1 || e.y - 8 < z.y0 || e.y - 8 > z.y1) continue;
        s += z.verso * (z.forza || 70) * faseVento(z, v.t).spinta;
      }
      if (!s) return 0;
      if (e.dashT > 0) return s * 0.3;
      if (e.aTerra) return s * (e.accovacciato ? 0.15 : 0.5);
      return s;
    },
  };
  return v;
}

/* la spinta sposta Vito di lato e basta: in aria resta in aria (muovi con dy = 0 guarda se c'è qualcosa sotto i piedi, e salendo
   attraverso un palo del recinto, una piattaforma, lo darebbe a terra: il doppio salto e il coyote di nuovo, gratis) */
export function soffia(m, v, dx) {
  const aTerra = v.aTerra, piano = v.piano;
  muovi(m, v, dx, 0);
  if (!aTerra) { v.aTerra = false; v.piano = piano; }
}

/* ── l'effetto: la spinta, e quel che la annuncia ── */
const ERBA = ['#3e7a2a', '#5a9a34', '#7ab84a', '#9ad05a', '#c8d870'];
const FOGLIE = ['#7a9a3a', '#c8b040', '#a86a2a', '#e8e0c8', '#5a8a3a', '#f0a0c0'];
export function effettoVento(zone) {
  return (g) => {
    const vento = creaVento(zone, g.STANZE), m = g.mondo, rnd = casuale(4242);
    // i ciuffi d'erba sulle superfici dentro le zone (la terra con l'aria sopra)
    const ciuffi = [];
    for (const z of vento.zone) for (let cx = Math.floor(z.x0 / T); cx < Math.ceil(z.x1 / T); cx++) for (let cy = Math.floor(z.y0 / T); cy <= Math.floor(z.y1 / T) + 1; cy++) {
      if (m.codice(cx, cy) !== 'T' || m.tipo(cx, cy - 1) !== 0) continue;
      for (let k = 0; k < 4; k++) ciuffi.push({ z, x: cx * T + k * 2 + Math.floor(rnd() * 2), y: cy * T, h: 3 + Math.floor(rnd() * 4), col: ERBA[Math.floor(rnd() * ERBA.length)], f: rnd() * 6 });
    }
    const foglie = [];
    let soffio = 0, vivo = 0, tPrima = null, zitto = false;
    const taci = () => { soffio = 0; if (g.ambiente && g.ambiente.vento) g.ambiente.vento(0); };
    return {
      vento,
      muto() { zitto = true; taci(); },
      aggiorna(dt) {
        vivo = 0.6;                                                   // (il gioco va: il soffio può suonare; il passaggio tra due stanze dura meno)
        vento.aggiorna(dt);
        const s = vento.spinta(g.vito);
        if (s) soffia(m, g.vito, s * dt);
        // le foglie: qualcuna nell'avviso, tante nella raffica, dal lato da cui viene il vento
        let forte = 0;
        for (const z of vento.zone) {
          const f = vento.fase(z), quante = f.nome === 'raffica' ? 26 * f.spinta : f.nome === 'avviso' ? 5 * f.k : 0;
          const fuori = Math.hypot(Math.max(0, z.x0 - g.vito.x, g.vito.x - z.x1), Math.max(0, z.y0 - (g.vito.y - 8), g.vito.y - 8 - z.y1));   // (anche in verticale: giù nella neblina non si sente)
          const vicino = Math.max(0, 1 - fuori / 200);
          forte = Math.max(forte, vicino * (f.nome === 'raffica' ? 0.5 + 0.5 * f.spinta : f.nome === 'avviso' ? f.k * 0.4 : 0.05));
          if (rnd() < quante * dt && vicino > 0) {
            const da = z.verso > 0 ? z.x0 - 20 : z.x1 + 20;
            foglie.push({ x: da + (rnd() - 0.5) * 30, y: z.y0 + rnd() * (z.y1 - z.y0), vx: z.verso * (f.nome === 'raffica' ? 150 + rnd() * 90 : 50 + rnd() * 30),
                          vy: (rnd() - 0.5) * 20, vita: 3, col: FOGLIE[Math.floor(rnd() * FOGLIE.length)], riga: f.nome === 'raffica' && rnd() < 0.35, f: rnd() * 6 });
          }
        }
        for (const p of foglie) { p.x += p.vx * dt; p.y += (p.vy + Math.sin(p.f + p.x * 0.05) * 18) * dt; p.vita -= dt; }
        for (let i = foglie.length - 1; i >= 0; i--) if (foglie[i].vita <= 0) foglie.splice(i, 1);
        soffio += (forte - soffio) * Math.min(1, dt * 4);
        if (g.ambiente && g.ambiente.vento) g.ambiente.vento(zitto ? 0 : soffio);
      },
      disegna(ctx, v, t) {
        // se il gioco si è fermato (arrivati: gioco.js non chiama più aggiorna, ma il tempo va avanti) il soffio tace
        if (tPrima !== null && vivo > 0 && (vivo -= Math.max(0, t - tPrima)) <= 0) taci();
        tPrima = t;
        // l'erba: un filo per ciuffo, piegato dal vento (in cima di più)
        for (const c of ciuffi) {
          if (c.x < v.x - 4 || c.x > v.x + 324 || c.y < v.y - 4 || c.y > v.y + 190) continue;
          const f = vento.fase(c.z), trema = f.nome === 'calma' ? 0.15 * Math.sin(t * 1.6 + c.f) : (0.25 + f.piega * 0.3) * Math.sin(t * (f.nome === 'raffica' ? 22 : 11) + c.f);
          const piega = c.z.verso * (f.piega * 1.25 + 0.08) + trema * 0.5;
          ctx.fillStyle = c.col;
          for (let k = 0; k < c.h; k++) { const u = k / c.h, dx = Math.round(Math.sin(piega) * k * (0.6 + u)); ctx.fillRect(Math.round(c.x + dx - v.x), Math.round(c.y - 1 - k * Math.cos(piega * 0.9) - v.y), 1, 1); }
        }
        // la bandiera di Colombia sul suo palo: pende, si alza, sbatte
        for (const z of vento.zone) if (z.bandiera) {
          const f = vento.fase(z), b = z.bandiera, x = Math.round(b.x - v.x), y = Math.round(b.y - v.y);
          if (x < -30 || x > 350) continue;
          ctx.fillStyle = '#1a1216'; ctx.fillRect(x - 1, y - 30, 3, 30); ctx.fillStyle = '#c8c8c0'; ctx.fillRect(x, y - 30, 1, 30); ctx.fillRect(x - 1, y - 32, 3, 2);
          const su = f.nome === 'calma' ? 0.08 : f.piega;              // quanto si alza: 0 pende lungo il palo, 1 tesa nel vento
          for (let i = 0; i < 10; i++) {                                 // dieci colonne di stoffa, ognuna gialla, blu e rossa
            const onda = Math.sin(t * (f.nome === 'raffica' ? 18 : 6) - i * 0.9) * (1 + su * 1.5);
            const cx = x + z.verso * Math.round(1 + i * su), cy = y - 29 + Math.round(i * (1 - su) + onda * (0.3 + su * 0.5));
            ctx.fillStyle = '#f4c81a'; ctx.fillRect(cx, cy, 1, 3); ctx.fillStyle = '#1a3a9a'; ctx.fillRect(cx, cy + 3, 1, 2); ctx.fillStyle = '#d81e2a'; ctx.fillRect(cx, cy + 5, 1, 1);
          }
        }
      },
      disegnaSopra(ctx, v, t) {
        for (const p of foglie) {
          const x = Math.round(p.x - v.x), y = Math.round(p.y - v.y);
          if (x < -10 || x > 330 || y < -10 || y > 190) continue;
          if (p.riga) { ctx.fillStyle = 'rgba(240,244,255,0.45)'; ctx.fillRect(x, y, 6 + Math.round(Math.abs(p.vx) / 40), 1); }
          else { ctx.fillStyle = p.col; ctx.fillRect(x, y, 2, 1); if (Math.sin(t * 9 + p.f) > 0) ctx.fillRect(x, y + 1, 1, 1); }
        }
      },
    };
  };
}
