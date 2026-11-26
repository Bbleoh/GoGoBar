/* Pioggia di Medellín: gocce in due profondità (lontane dietro al gioco, vicine davanti), portate dal vento
   del meteo (m.vento): cadono storte, di più con le raffiche, e la scia segue la direzione in cui vanno.
   Schizzi dove le gocce vicine toccano qualcosa di pieno. L'intensità viene dal meteo. */
import { L, A } from '../motore/schermo.js';
import { T } from '../motore/mondo.js';

export function creaPioggia() {
  const lontane = [], vicine = [], schizzi = [];

  let vento = 0;
  // le gocce nascono anche fuori dallo schermo dalla parte da cui soffia il vento, così lo attraversano tutto
  function nuova(cam, vicina, sopra = true) {
    const largo = L + 60 + Math.abs(vento) * 1.3;
    return {
      x: vento < 0 ? cam.x - 20 + Math.random() * largo : cam.x + L + 20 - Math.random() * largo,
      k: 0.85 + Math.random() * 0.3,
      y: sopra ? cam.y - 10 - Math.random() * 30 : cam.y + Math.random() * A,
      v: vicina ? 170 + Math.random() * 50 : 120 + Math.random() * 30,
      l: vicina ? 4 + Math.floor(Math.random() * 3) : 3,
    };
  }

  // fuori: margine largo da tutte e due le parti, così le gocce nate sopravvento (anche col vento verso destra) non spariscono subito
  const fuori = (g, cam) => { const m = 80 + Math.abs(vento) * 1.3; return g.y > cam.y + A + 10 || g.x < cam.x - m || g.x > cam.x + L + m; };
  function aggiorna(dt, meteo, cam, mondo) {
    vento = meteo.vento || 0;
    const nV = Math.round(meteo.pioggia * 110), nL = Math.round(meteo.pioggia * 90);
    while (vicine.length < nV) vicine.push(nuova(cam, true, vicine.length > nV * 0.5 ? true : false));
    while (lontane.length < nL) lontane.push(nuova(cam, false, false));
    // quando smette di piovere le gocce in volo non spariscono: finiscono di cadere e non ne nascono di nuove
    for (let i = lontane.length - 1; i >= 0; i--) {
      const g = lontane[i];
      g.y += g.v * dt; g.x += vento * 0.75 * g.k * dt;
      if (fuori(g, cam)) { if (lontane.length > nL) lontane.splice(i, 1); else Object.assign(g, nuova(cam, false)); }
    }
    for (let i = vicine.length - 1; i >= 0; i--) {
      const g = vicine[i];
      g.y += g.v * dt; g.x += vento * g.k * dt;
      const t = mondo.tipo(Math.floor(g.x / T), Math.floor(g.y / T)), tocca = t === 1 || t === 2;
      if (tocca) schizzi.push({ x: g.x, y: Math.floor(g.y / T) * T, vita: 0.12 });
      if (tocca || fuori(g, cam)) { if (vicine.length > nV) vicine.splice(i, 1); else Object.assign(g, nuova(cam, true)); }
    }
    for (const s of schizzi) s.vita -= dt;
    for (let i = schizzi.length - 1; i >= 0; i--) if (schizzi[i].vita <= 0) schizzi.splice(i, 1);
  }

  // la scia della goccia va all'indietro lungo la sua velocità: storta quanto la spinge il vento
  function goccia(ctx, g, cam, col, f) {
    const x = g.x - cam.x, y = Math.round(g.y - cam.y), pend = (vento * f * g.k) / g.v;
    ctx.fillStyle = col;
    for (let i = 0; i < g.l; i++) ctx.fillRect(Math.round(x - i * pend), y - i, 1, 1);
  }
  return {
    aggiorna,
    disegnaDietro(ctx, cam) { for (const g of lontane) goccia(ctx, g, cam, 'rgba(170,200,255,0.35)', 0.75); },
    disegnaDavanti(ctx, cam) {
      for (const g of vicine) goccia(ctx, g, cam, 'rgba(200,225,255,0.75)', 1);
      ctx.fillStyle = 'rgba(220,235,255,0.85)';
      for (const s of schizzi) {
        const x = Math.round(s.x - cam.x), y = Math.round(s.y - cam.y), k = s.vita > 0.06 ? 1 : 2;
        ctx.fillRect(x - k, y - 1, 1, 1); ctx.fillRect(x + k, y - 1, 1, 1); if (k === 1) ctx.fillRect(x, y - 2, 1, 1);
      }
    },
  };
}
