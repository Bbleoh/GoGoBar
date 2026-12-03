/* ════════════════════════════════════════════════════════════════
   NUVOLE: dipinte come le Ande. Le immagini vengono da strumenti/nuvole.py: ogni nuvola è un rilievo
   (cupola + masse + rigonfiamenti) illuminato dalla sua pendenza, a bande pulite, velato con la distanza.
   Tre profondità per tempo (0 lontane, 2 vicine): sereno, nuvoloso (torri del pomeriggio), pioggia.
   Qui si mettono in parallasse, scorrono col vento e sfumano da un tempo all'altro.
════════════════════════════════════════════════════════════════ */
import { L, A } from '../motore/schermo.js';

const carica = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
/* tempo → strati: [indice dell'immagine, f (parallasse), y, vento] */
const STRATI = {
  sereno:   [[0, 0.02, 40, 2], [1, 0.04, 14, 3], [2, 0.07, -8, 5]],
  nuvoloso: [[0, 0.02, 30, 2], [1, 0.04, -70, 3], [2, 0.07, -4, 4]],
  pioggia:  [[0, 0.02, -8, 6], [1, 0.05, 20, 9]],
};
const IMMAGINI = {};
await Promise.all(Object.entries(STRATI).flatMap(([tempo, strati]) => strati.map(async ([k]) => {
  IMMAGINI[`${tempo}-${k}`] = await carica(new URL(`../dati/nuvole-${tempo}-${k}.png`, import.meta.url).href);
})));

export function creaNuvole() {
  const s = {};
  for (const [tempo, strati] of Object.entries(STRATI))
    s[tempo] = strati.map(([k, f, y, vento]) => ({ tela: IMMAGINI[`${tempo}-${k}`], f, y, vento }));
  return s;
}

function ripeti(ctx, c, x, y) {
  const w = c.width; let ox = -Math.round(((x % w) + w) % w);
  for (; ox < L; ox += w) ctx.drawImage(c, ox, y);
}

/* disegna le nuvole del tempo del momento, sfumando tra un tempo e l'altro */
export function disegnaNuvole(ctx, s, cam, meteo, t, rif = 0) {
  const disegnaSet = (tempo, alfa) => {
    if (alfa <= 0.01) return;
    ctx.globalAlpha = alfa;
    for (const st of s[tempo]) ripeti(ctx, st.tela, cam.x * st.f + t * st.vento, Math.round(st.y - (cam.y - rif) * st.f * 0.3));
    ctx.globalAlpha = 1;
  };
  disegnaSet(meteo.da, 1 - meteo.f);
  if (meteo.a !== meteo.da) disegnaSet(meteo.a, meteo.f);
}

/* cielo in stile Celeste: sfumatura liscia, e col sereno il bagliore del sole */
const CIELI = {
  sereno:   [['#1747a8', 0], ['#2f74d6', 0.45], ['#8cc4f2', 0.85], ['#bfe0f8', 1]],
  nuvoloso: [['#335fa8', 0], ['#6f9bd2', 0.5], ['#b9d3ec', 0.85], ['#d9e7f2', 1]],
  pioggia:  [['#1f2531', 0], ['#323b4c', 0.5], ['#4e596d', 0.85], ['#5d687c', 1]],
};
export function creaCieli() {
  const out = {};
  for (const [tempo, stop] of Object.entries(CIELI)) {
    const c = document.createElement('canvas'); c.width = L; c.height = A;
    const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, A);
    for (const [col, p] of stop) g.addColorStop(p, col);
    x.fillStyle = g; x.fillRect(0, 0, L, A);
    if (tempo === 'sereno') {                                       // bagliore del sole in alto a sinistra
      const r = x.createRadialGradient(54, 20, 2, 54, 20, 140);
      r.addColorStop(0, 'rgba(255,246,220,0.55)'); r.addColorStop(0.25, 'rgba(255,236,200,0.18)'); r.addColorStop(1, 'rgba(255,236,200,0)');
      x.fillStyle = r; x.fillRect(0, 0, L, A);
    }
    out[tempo] = c;
  }
  return out;
}
