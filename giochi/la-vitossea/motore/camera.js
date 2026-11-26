/* Camera: segue Vito guardando un po' avanti nella direzione in cui corre,
   sale e scende con un margine (così i salti piccoli non fanno ballare lo schermo),
   resta dentro il livello e trema quando serve. */
import { L, A } from './schermo.js';

export function creaCamera() {
  const c = { x: 0, y: 0, avanti: 0, scossa: 0, scossaT: 0 };
  c.segui = (e, m, dt, subito = false) => {
    const voluto = e.dir * Math.min(70, 30 + Math.abs(e.vx) * 0.22);
    c.avanti += (voluto - c.avanti) * Math.min(1, dt * 2.5);
    let tx = e.x + c.avanti - L / 2;
    // verticale: Vito sta nel terzo basso; se è a terra la camera lo raggiunge, in aria tollera un margine
    let ty = c.y;
    const yVito = e.y - 40, alto = c.y + A * 0.35, basso = c.y + A * 0.62;
    if (e.aTerra || yVito < alto || yVito > basso) ty = yVito - A * 0.55;
    if (e.vy > 300) ty = Math.max(ty, yVito - A * 0.45);          // cadendo veloce, guarda più sotto
    tx = Math.max(0, Math.min(m.larghezza - L, tx));
    ty = Math.max(-A, Math.min(m.altezza - A, ty));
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
