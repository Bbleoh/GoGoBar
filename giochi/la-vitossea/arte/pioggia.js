/* Pioggia di Medellín: gocce oblique in due profondità (lontane dietro al gioco, vicine davanti)
   e schizzi dove le gocce vicine toccano qualcosa di pieno. L'intensità viene dal meteo. */
import { L, A } from '../motore/schermo.js';
import { T } from '../motore/mondo.js';

export function creaPioggia() {
  const lontane = [], vicine = [], schizzi = [];
  const VENTO = -80;

  function nuova(cam, vicina, sopra = true) {
    return {
      x: cam.x - 40 + Math.random() * (L + 120),
      y: sopra ? cam.y - 20 - Math.random() * 60 : cam.y + Math.random() * A,
      v: vicina ? 430 + Math.random() * 140 : 300 + Math.random() * 80,
      l: vicina ? 5 + Math.floor(Math.random() * 3) : 3,
    };
  }

  function aggiorna(dt, meteo, cam, mondo) {
    const nV = Math.round(meteo.pioggia * 170), nL = Math.round(meteo.pioggia * 140);
    while (vicine.length < nV) vicine.push(nuova(cam, true, vicine.length > nV * 0.5 ? true : false));
    while (lontane.length < nL) lontane.push(nuova(cam, false, false));
    vicine.length = Math.min(vicine.length, nV); lontane.length = Math.min(lontane.length, nL);
    for (const g of lontane) {
      g.y += g.v * dt; g.x += VENTO * 0.6 * dt;
      if (g.y > cam.y + A + 10 || g.x < cam.x - 60) Object.assign(g, nuova(cam, false));
    }
    for (const g of vicine) {
      g.y += g.v * dt; g.x += VENTO * dt;
      const t = mondo.tipo(Math.floor(g.x / T), Math.floor(g.y / T));
      if (t === 1 || t === 2) {
        schizzi.push({ x: g.x, y: Math.floor(g.y / T) * T, vita: 0.12 });
        Object.assign(g, nuova(cam, true));
      } else if (g.y > cam.y + A + 10 || g.x < cam.x - 60) Object.assign(g, nuova(cam, true));
    }
    for (const s of schizzi) s.vita -= dt;
    for (let i = schizzi.length - 1; i >= 0; i--) if (schizzi[i].vita <= 0) schizzi.splice(i, 1);
  }

  function goccia(ctx, g, cam, col) {
    const x = Math.round(g.x - cam.x), y = Math.round(g.y - cam.y);
    ctx.fillStyle = col;
    for (let i = 0; i < g.l; i++) ctx.fillRect(x - Math.round(i * 0.18), y - i, 1, 1);
  }
  return {
    aggiorna,
    disegnaDietro(ctx, cam) { for (const g of lontane) goccia(ctx, g, cam, 'rgba(170,200,255,0.35)'); },
    disegnaDavanti(ctx, cam) {
      for (const g of vicine) goccia(ctx, g, cam, 'rgba(200,225,255,0.75)');
      ctx.fillStyle = 'rgba(220,235,255,0.85)';
      for (const s of schizzi) {
        const x = Math.round(s.x - cam.x), y = Math.round(s.y - cam.y), k = s.vita > 0.06 ? 1 : 2;
        ctx.fillRect(x - k, y - 1, 1, 1); ctx.fillRect(x + k, y - 1, 1, 1); if (k === 1) ctx.fillRect(x, y - 2, 1, 1);
      }
    },
  };
}
