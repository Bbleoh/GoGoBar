/* ════════════════════════════════════════════════════════════════
   PROVA · le stanze 7–12 del livello 4 da sole (livelli/laspalmas-alto.js), per provarle mentre le stanze 1–6 si fanno a
   parte: ?livello=provaalto (&stanza=curvas per cominciare da una stanza). Il doppio salto e il dash ci sono già.
   Il cielo qui è finto: un velo per stanza (il pomeriggio nel bosco, l'oro sulle curve, il tramonto al mirador, la sera
   nella nebbia, la notte sull'Alto), con le luci della città accese; quello vero, che cambia salendo, lo fa il livello.
   Da togliere quando le stanze entrano nel livello vero.
════════════════════════════════════════════════════════════════ */
import { STANZE_ALTO, INGRESSO_ALTO, FONDALI_ALTO, EFFETTI_ALTO, MUSICANTI_ALTO, UCCELLI_ALTO, PRIMO_PIANO_ALTO, PARTENZE_ALTO } from './laspalmas-alto.js';
import { T } from '../motore/mondo.js';
import { L, A } from '../motore/schermo.js';
import { casuale } from '../arte/tile.js';

// Vito parte dall'ingresso della stanza 7, o dalla stanza chiesta
const chiesta = new URLSearchParams(location.search).get('stanza');
const [nome, [px, py]] = PARTENZE_ALTO[chiesta] ? [chiesta, PARTENZE_ALTO[chiesta]] : [INGRESSO_ALTO.stanza, [INGRESSO_ALTO.x + 2, INGRESSO_ALTO.riga]];
const stanze = STANZE_ALTO.map((s) => s.nome !== nome ? s : { ...s, righe: s.righe.map((r, y) => (y === py - 1 ? r.slice(0, px) + 'V' + r.slice(px + 1) : r)) });

/* il cielo finto: per stanza un velo sullo sfondo (moltiplica), le luci della città, e il velo sulla stanza */
// (su: quanto sopra la strada si è: lo sfondo inquadrato più in alto, così i piani vicini, le case e i lampioni, scendono via)
const UMORE = {
  bosque: { col: [255, 236, 210], a: 0.3, luci: 0, stanza: 0.08, su: 60 },
  curvas: { col: [255, 205, 150], a: 0.5, luci: 0, stanza: 0.15, su: 160 },
  mirador: { col: [255, 150, 120], a: 0.6, luci: 0.5, stanza: 0.22, su: 280 },
  neblina: { col: [150, 140, 196], a: 0.72, luci: 0.8, stanza: 0.4, su: 320 },
  alto: { col: [60, 74, 136], a: 0.86, luci: 1, stanza: 0.58, su: 360 },
  bajada: { col: [56, 70, 132], a: 0.88, luci: 1, stanza: 0.6, su: 340 },
};
const ora = { col: [255, 236, 210], a: 0.3, luci: 0, stanza: 0.08, su: 60 };
function cieloProva(g) {
  const rnd = casuale(77), citta = Array.from({ length: 420 }, () => ({ x: rnd() * 1400, y: 94 + rnd() ** 0.7 * 56, c: rnd() < 0.7 ? '#ffd890' : rnd() < 0.5 ? '#fff4e0' : '#ff9a50', f: rnd() * 6 }));
  const monti = Array.from({ length: 90 }, () => ({ x: rnd() * 1000, y: 98 + rnd() * 30, f: rnd() * 6 }));
  const tmp = document.createElement('canvas'); tmp.width = L; tmp.height = A; const tx = tmp.getContext('2d');
  return {
    aggiorna(dt) {
      const u = UMORE[g.STANZE[g.stanza()].nome] || UMORE.bosque, k = Math.min(1, dt * 0.8);
      for (let i = 0; i < 3; i++) ora.col[i] += (u.col[i] - ora.col[i]) * k;
      for (const c of ['a', 'luci', 'stanza', 'su']) ora[c] += (u[c] - ora[c]) * k;
    },
    sfondo(ctx, v, t) {
      ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = ora.a;
      ctx.fillStyle = `rgb(${ora.col.map(Math.round).join(',')})`; ctx.fillRect(0, 0, L, A); ctx.restore();
      if (ora.luci < 0.02) return;
      const lumi = (arr, f, W) => { const o = ((v.x * f) % W + W) % W; for (const p of arr) { let x = p.x - o; if (x < 0) x += W; if (x > L) continue; const a = ora.luci * (0.6 + 0.4 * Math.sin(t * 2 + p.f)); ctx.fillStyle = p.c || '#ffd080'; ctx.globalAlpha = a; ctx.fillRect(Math.round(x), Math.round(p.y), 1, 1); } ctx.globalAlpha = 1; };
      lumi(monti, 0.2, 1000); lumi(citta, 0.36, 1400);
    },
    mondo(ctx, v) {                                                    // la stanza un po' più scura, Vito no (si legge sempre)
      if (ora.stanza < 0.02) return;
      tx.globalCompositeOperation = 'copy'; tx.drawImage(g.fondo, v.x, v.y, L, A, 0, 0, L, A);
      tx.globalCompositeOperation = 'source-atop'; tx.fillStyle = `rgba(${ora.col.map((c) => Math.round(c * 0.5)).join(',')},${ora.stanza.toFixed(2)})`; tx.fillRect(0, 0, L, A);
      ctx.drawImage(tmp, 0, 0);
    },
  };
}

export const LIVELLO = {
  id: 'provaalto', nome: 'Las Palmas (prova)', arrivo: 'Aeropuerto JMC', riepilogo: true,
  stanze,
  quotaMuri: 0,
  poteri: { dash: true, doppio: true }, giacca: true, vita: 4,
  spine: 'rovi',
  fondali: FONDALI_ALTO,
  effetti: [cieloProva, ...EFFETTI_ALTO],
  musicanti: MUSICANTI_ALTO,
  uccelli: UCCELLI_ALTO,
  primoPiano: PRIMO_PIANO_ALTO,
  // lo sfondo inquadrato come se si stesse ora.su px sopra la strada, dovunque sia la camera (il livello vero lo fa salendo)
  get terra() { const c = window.__ritorno && window.__ritorno.cam; return c ? c.y + A + 3 * T + ora.su : 0; },
};
