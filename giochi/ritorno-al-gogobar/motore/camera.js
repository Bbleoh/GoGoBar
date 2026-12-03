/* Camera: segue Vito guardando un po' avanti nella direzione in cui corre,
   sale e scende con un margine (così i salti piccoli non fanno ballare lo schermo),
   resta dentro la stanza (o il livello) e trema quando serve. */
import { L, A } from './schermo.js';

export function creaCamera() {
  const c = { x: 0, y: 0, avanti: 0, scossa: 0, scossaT: 0 };
  // dove può stare la camera: dentro il rettangolo della stanza (o il livello intero)
  const limiti = (m, r) => {
    r = r || { x0: 0, y0: 0, x1: m.larghezza, y1: m.altezza };
    return { x0: r.x0, x1: Math.max(r.x0, r.x1 - L), y0: r.y0, y1: Math.max(r.y0, r.y1 - A) };
  };
  const stringi = (v, a, b) => Math.max(a, Math.min(b, v));
  /* dove andrebbe la camera per Vito in quella stanza (per i passaggi da una stanza all'altra) */
  c.mira = (e, m, r) => {
    const lim = limiti(m, r);
    return { x: stringi(e.x + c.avanti - L / 2, lim.x0, lim.x1), y: stringi(e.y - 16 - A * 0.55, lim.y0, lim.y1) };
  };
  c.segui = (e, m, dt, subito = false, r = null) => {
    // sopra un veicolo (o saltando da uno) la camera guarda molto più avanti, verso dove si va: gli ostacoli arrivano da lì
    const tr = e.trasporto || 0;
    const voluto = Math.abs(tr) > 30 ? Math.sign(tr) * Math.min(96, 40 + Math.abs(tr) * 0.45) : e.dir * Math.min(24, 10 + Math.abs(e.vx) * 0.22);
    c.avanti += (voluto - c.avanti) * Math.min(1, dt * 2.5);
    let tx = e.x + c.avanti - L / 2;
    // verticale: Vito sta nel terzo basso; se è a terra la camera lo raggiunge, in aria tollera un margine
    let ty = c.y;
    const yVito = e.y - 16, alto = c.y + A * 0.35, basso = c.y + A * 0.62;
    if (e.aTerra || yVito < alto || yVito > basso) ty = yVito - A * 0.55;
    if (e.vy > 100) ty = Math.max(ty, yVito - A * 0.45);          // cadendo veloce, guarda più sotto
    const lim = limiti(m, r);
    tx = stringi(tx, lim.x0, lim.x1);
    ty = stringi(ty, lim.y0, lim.y1);
    const k = subito ? 1 : Math.min(1, dt * 8);
    c.x += (tx - c.x) * k;
    c.y += (ty - c.y) * (subito ? 1 : Math.min(1, dt * (e.aTerra ? 6 : 4)));
    if (c.scossaT > 0) c.scossaT -= dt;
  };
  c.trema = (forza, durata) => { c.scossa = Math.max(c.scossa, forza); c.scossaT = Math.max(c.scossaT, durata); };
  /* posizione da usare per disegnare: arrotondata ai pixel, con la scossa */
  c.vista = () => {
    let sx = 0, sy = 0;
    if (c.scossaT > 0) { sx = (Math.random() * 2 - 1) * c.scossa; sy = (Math.random() * 2 - 1) * c.scossa; }
    else c.scossa = 0;
    return { x: Math.round(c.x + sx), y: Math.round(c.y + sy) };
  };
  return c;
}
