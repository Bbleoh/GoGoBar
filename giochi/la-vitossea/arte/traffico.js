/* ════════════════════════════════════════════════════════════════
   TRAFFICO: l'Autopista Sur sotto la passerella. Due corsie (quella lontana va a destra, quella vicina
   a sinistra), coi veicoli di Medellín: busetas colorate, taxi gialli, camion, moto, il Metroplús verde.
   A pixel come Celeste, col contorno scuro; la luce viene dall'alto.
   Se Vito cade sulla strada, investi() manda un veicolo apposta a prenderlo (e lo fa volare via).
════════════════════════════════════════════════════════════════ */
import { Entita } from '../entita/entita.js';
import { casuale } from './tile.js';

const CONTORNO = '#1b1426';
function tela(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
const px = (x, a, b, col, w = 1, h = 1) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
function ruota(x, cx, cy, r = 4) {                        // ruota: gomma scura, cerchio grigio, il mozzo
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r + r * 0.5) px(x, cx + dx, cy + dy, '#15161c');
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (dx * dx + dy * dy <= 4) px(x, cx + dx, cy + dy, '#8a8c96');
  px(x, cx, cy, '#c8cad2'); px(x, cx - 1, cy - 1, '#5a5c66');
}
function arco(x, cx, cy, r, col) {                          // il passaruota: un mezzo cerchio scuro nella carrozzeria
  for (let dy = -r; dy <= 0; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r) px(x, cx + dx, cy + dy, col);
}
function contorno(c) {                                      // 1 px scuro attorno alla sagoma
  const x = c.getContext('2d'), w = c.width, h = c.height, d = x.getImageData(0, 0, w, h).data;
  const pieno = (i, j) => i >= 0 && j >= 0 && i < w && j < h && d[(j * w + i) * 4 + 3] > 0;
  x.fillStyle = CONTORNO;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++)
    if (!pieno(i, j) && (pieno(i - 1, j) || pieno(i + 1, j) || pieno(i, j - 1) || pieno(i, j + 1))) x.fillRect(i, j, 1, 1);
  return c;
}

/* i veicoli, guardano a destra, a grandezza vera rispetto a Vito (~20 px = 1,75 m); 1 px di margine per il contorno */
const scuro = (h, k) => { const n = parseInt(h.slice(1), 16), f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16 & 255)},${f(n >> 8 & 255)},${f(n & 255)})`; };
export const VEICOLI = {
  buseta(col) {                                             // la buseta: colorata, coi finestrini in fila e il cartello della ruta
    const [c, x] = tela(62, 27);
    px(x, 2, 2, col, 57, 17); px(x, 2, 2, scuro(col, 1.25), 57, 2); px(x, 2, 17, scuro(col, 0.7), 57, 2);
    px(x, 48, 0, '#f4efe2', 9, 3); px(x, 49, 1, scuro(col, 0.6), 7, 1);                      // il cartello della ruta
    for (let i = 5; i < 44; i += 8) { px(x, i, 5, '#2a3448', 7, 6); px(x, i, 5, '#6a8cb0', 7, 2); px(x, i + 1, 7, '#9fc0dc', 2, 1); }
    px(x, 47, 4, '#2a3448', 10, 9); px(x, 48, 5, '#9fd2e0', 8, 4); px(x, 49, 5, '#d8f0f8', 2, 2);   // il parabrezza
    px(x, 2, 13, '#f4efe2', 57, 2); px(x, 2, 14, '#ffd23f', 57, 1);                          // le fasce
    px(x, 57, 15, '#ffe066', 2, 2); px(x, 2, 15, '#e8473c', 2, 2);                           // fari
    px(x, 1, 19, '#2a2e38', 59, 2);                                                           // paraurti
    arco(x, 12, 19, 5, '#1b1426'); arco(x, 48, 19, 5, '#1b1426'); ruota(x, 12, 20); ruota(x, 48, 20);
    return contorno(c);
  },
  taxi() {                                                  // il taxi giallo di Medellín
    const [c, x] = tela(46, 19);
    px(x, 13, 2, '#f0c020', 20, 7); px(x, 14, 3, '#2a3448', 8, 5); px(x, 23, 3, '#2a3448', 8, 5);
    px(x, 15, 3, '#9fc0dc', 3, 2); px(x, 24, 3, '#9fc0dc', 3, 2);                                // i vetri col riflesso
    px(x, 20, 0, '#2a2e38', 6, 2); px(x, 21, 0, '#f4efe2', 4, 1);                             // l'insegna TAXI
    px(x, 2, 8, '#f0c020', 42, 6); px(x, 2, 8, '#ffe066', 42, 1); px(x, 2, 13, '#b88a10', 42, 1);
    px(x, 42, 10, '#ffffff', 2, 2); px(x, 2, 10, '#e8473c', 2, 2); px(x, 1, 14, '#2a2e38', 44, 1);
    for (let i = 4; i < 42; i += 3) px(x, i, 11, (i >> 1) % 2 ? '#2a2e38' : '#f4efe2');      // la fascia a scacchi
    arco(x, 10, 14, 4, '#1b1426'); arco(x, 35, 14, 4, '#1b1426'); ruota(x, 10, 14, 3); ruota(x, 35, 14, 3);
    return contorno(c);
  },
  carro(col) {                                              // la macchina di un particolare: come il taxi, del suo colore
    const [c, x] = tela(46, 19), sc = scuro(col, 0.7), ch = scuro(col, 1.25);
    px(x, 13, 2, col, 20, 7); px(x, 14, 3, '#2a3448', 8, 5); px(x, 23, 3, '#2a3448', 8, 5);
    px(x, 15, 3, '#9fc0dc', 3, 2); px(x, 24, 3, '#9fc0dc', 3, 2); px(x, 13, 2, ch, 20, 1);
    px(x, 2, 8, col, 42, 6); px(x, 2, 8, ch, 42, 1); px(x, 2, 13, sc, 42, 1); px(x, 21, 9, sc, 1, 4);
    px(x, 42, 10, '#ffffff', 2, 2); px(x, 2, 10, '#e8473c', 2, 2); px(x, 1, 14, '#2a2e38', 44, 1);
    px(x, 30, 10, '#d8dce4', 3, 1); px(x, 17, 10, '#d8dce4', 3, 1);                          // le maniglie
    arco(x, 10, 14, 4, '#1b1426'); arco(x, 35, 14, 4, '#1b1426'); ruota(x, 10, 14, 3); ruota(x, 35, 14, 3);
    return contorno(c);
  },
  camion(col) {
    const [c, x] = tela(78, 31);
    px(x, 1, 1, '#d6d6cf', 55, 21); px(x, 1, 1, '#f0f0ea', 55, 2); px(x, 1, 20, '#9e9e96', 55, 2);
    for (let i = 8; i < 54; i += 12) px(x, i, 3, '#c0c0b8', 1, 17);                          // le nervature del cassone
    px(x, 6, 8, col, 44, 5); px(x, 6, 8, scuro(col, 1.2), 44, 1);                            // la fascia
    px(x, 58, 5, col, 17, 18); px(x, 58, 5, scuro(col, 1.2), 17, 2); px(x, 61, 7, '#2a3448', 11, 7); px(x, 62, 8, '#9fd2e0', 9, 4);
    px(x, 73, 18, '#ffe066', 2, 2); px(x, 1, 22, '#2a2e38', 74, 2);
    for (const cx of [12, 22, 66]) { arco(x, cx, 23, 5, '#1b1426'); ruota(x, cx, 24); }
    return contorno(c);
  },
  moto(col, casco = true) {                                 // senza casco (3 su 10): i capelli al vento
    const [c, x] = tela(24, 22);
    if (casco) { px(x, 10, 0, col, 5, 5); px(x, 13, 2, '#9fd2e0', 2, 2); }                  // il casco
    else { px(x, 11, 1, '#c98a68', 4, 4); px(x, 10, 0, '#2a1a14', 4, 2); px(x, 9, 1, '#2a1a14', 2, 3); px(x, 8, 2, '#2a1a14', 1, 1); px(x, 14, 2, '#1b1426', 1, 1); }
    px(x, 9, 5, '#2e3a5a', 6, 7); px(x, 14, 7, '#c98a68', 3, 2);                              // giubbotto e mani
    px(x, 8, 11, '#3a3e5a', 4, 5);                                                            // le gambe
    px(x, 4, 13, '#3e4452', 16, 3); px(x, 15, 11, '#5a6070', 4, 2); px(x, 19, 12, '#ffe066', 2, 2);
    ruota(x, 5, 17); ruota(x, 18, 17);
    return contorno(c);
  },
  metroplus() {                                             // il Metroplús: verde, snodato
    const [c, x] = tela(106, 28);
    for (const [a, b] of [[1, 49], [54, 48]]) {
      px(x, a, 2, '#3aa85a', b, 17); px(x, a, 2, '#6cce88', b, 2); px(x, a, 14, '#f4efe2', b, 2); px(x, a, 17, '#2a7040', b, 2);
      for (let i = a + 3; i < a + b - 6; i += 9) { px(x, i, 5, '#2a3448', 7, 7); px(x, i, 5, '#6a8cb0', 7, 2); }
    }
    px(x, 50, 3, '#2a2e38', 4, 15); for (let k = 4; k < 18; k += 2) px(x, 50, k, '#3e4452', 4, 1);   // il soffietto
    px(x, 94, 4, '#2a3448', 8, 9); px(x, 95, 5, '#9fd2e0', 6, 5); px(x, 100, 16, '#ffe066', 2, 2); px(x, 1, 19, '#2a2e38', 102, 2);
    for (const cx of [12, 40, 90]) { arco(x, cx, 19, 5, '#1b1426'); ruota(x, cx, 20); }
    return contorno(c);
  },
};
const COLORI = ['#e8473c', '#2f7bd6', '#3aa85a', '#f08a24', '#8a4fd6'];
const SPECIE = [['buseta', 3, 140, 190], ['taxi', 4, 180, 230], ['camion', 2, 115, 150], ['moto', 3, 200, 250], ['metroplus', 1, 145, 170]];

function specchia(c) { const [s, x] = tela(c.width, c.height); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); return s; }

/* strade: [{ x0, x1, y }] in px, y = il fondo della corsia vicina (l'asfalto davanti).
   s.denso (0..1, lo mette il gioco: seduti in panchina davanti alla strada) = l'ora di punta: più veicoli, più lenti e
   in coda, e tante moto che li scartano passando tra le corsie (3 su 10 senza casco) */
export function creaTraffico(strade, seme = 5) {
  const rnd = casuale(seme), veicoli = [], corsie = [];
  const cache = {};
  const sprite = (specie, col, verso, casco = true) => {
    const k = `${specie}-${col}-${verso}-${casco}`;
    if (!cache[k]) { const c = VEICOLI[specie](col, casco); cache[k] = verso > 0 ? c : specchia(c); }
    return cache[k];
  };
  // le corsie: s.corsie = [{ y, verso }] (dal fondo al davanti); di default due, quella vicina è dove sta Vito (s.y)
  for (const s of strade) for (const q of s.corsie || [{ y: s.y - 7, verso: 1 }, { y: s.y, verso: -1 }]) corsie.push({ s, verso: q.verso, y: q.y, t: rnd() * 2 });
  function nuovo(corsia, x, velocita = null) {
    const denso = corsia.s.denso || 0, peso = (q) => q[1] * (q[0] === 'moto' ? 1 + denso * 3 : 1);
    let n = rnd() * SPECIE.reduce((a, q) => a + peso(q), 0), sp = SPECIE[0];
    for (const q of SPECIE) { if ((n -= peso(q)) < 0) { sp = q; break; } }
    const moto = sp[0] === 'moto', casco = !moto || rnd() >= 0.3;
    const col = COLORI[Math.floor(rnd() * COLORI.length)], img = sprite(sp[0], col, corsia.verso, casco);
    // in coda all'ora di punta le macchine vanno piano; le moto no
    const vel = velocita ?? (sp[2] + rnd() * (sp[3] - sp[2])) * (moto ? 1 + denso * 0.15 : 1 - denso * 0.35);
    const v = new Entita({ sagome() { const s = this.corsia.s; return this.x + this.w / 2 < s.x0 || this.x - this.w / 2 > s.x1 ? [] : Entita.prototype.sagome.call(this); },
      x, y: corsia.y, verso: corsia.verso, v: vel, vMax: vel, img, w: img.width, h: img.height, fase: rnd() * 6, corsia, specie: sp[0], col, casco, scarto: 0 });
    veicoli.push(v);
    return v;
  }
  // chi c'è davanti nella stessa corsia (e quanto spazio resta)
  const davanti = (v) => {
    let meglio = null, d = Infinity;
    for (const q of veicoli) {
      if (q === v || q.corsia !== v.corsia || q.specie === 'moto') continue;
      const dist = (q.x - v.x) * v.verso - (q.w + v.w) / 2;
      if (dist > -4 && dist < d) { d = dist; meglio = q; }
    }
    return { q: meglio, d };
  };
  return {
    veicoli,
    aggiorna(dt) {
      for (const c of corsie) {
        if ((c.t -= dt) > 0) continue;
        const x = c.verso > 0 ? c.s.x0 - 30 : c.s.x1 + 30, denso = c.s.denso || 0;   // appena fuori dal bordo della stanza
        // non uno sopra l'altro: l'ultimo partito dev'essere già un po' avanti
        if (veicoli.some((v) => v.corsia === c && Math.abs(v.x - x) < v.w + 24 - denso * 14)) { c.t = 0.3; continue; }
        nuovo(c, x); c.t = (1.4 + rnd() * 3) * (1 - denso * 0.75);
      }
      for (const v of veicoli) {
        const { q, d } = davanti(v), denso = v.corsia.s.denso || 0;
        if (v.specie === 'moto') {
          // la moto: se c'è una macchina davanti la scarta, infilandosi tra le corsie (verso la riga di mezzo), poi rientra
          const verso = v.corsia.s.corsie && v.corsia.s.corsie.length > 1 ? Math.sign(((v.corsia.s.corsie.reduce((a, k) => a + k.y, 0) / v.corsia.s.corsie.length) - v.corsia.y) || 1) : -1;
          const meta = q && d < 46 ? verso * 7 : 0;
          v.scarto += Math.sign(meta - v.scarto) * Math.min(Math.abs(meta - v.scarto), 70 * dt);
          v.y = v.corsia.y + v.scarto + Math.sin((v.x + v.fase * 40) * 0.08) * denso * 1.2;
        } else if (q && d < 10) v.v = Math.min(v.vMax, Math.max(0, q.v - 6));   // in coda: non si passa dentro chi sta davanti
        else if (v.v < v.vMax) v.v = Math.min(v.vMax, v.v + 60 * dt);
        v.x += v.verso * v.v * dt;
      }
      for (let i = veicoli.length - 1; i >= 0; i--) { const v = veicoli[i]; if (v.x < v.corsia.s.x0 - 90 || v.x > v.corsia.s.x1 + 90) { v.togli(); veicoli.splice(i, 1); } }
    },
    /* un veicolo nella corsia vicina che arriva da fuori dello schermo verso x: se lo prende */
    investi(strada, x, verso, camX, larghezza) {
      const c = corsie.find((q) => q.s === strada && Math.abs(q.y - strada.y) < 1) || corsie.find((q) => q.s === strada) || corsie[0];
      const da = verso > 0 ? Math.min(x - 70, camX - 30) : Math.max(x + 70, camX + larghezza + 30);
      const v = nuovo(c, da, 330);
      v.y = strada.y; v.verso = verso;                  // nella corsia di Vito, dalla parte scelta
      if ((v.verso > 0) !== (c.verso > 0)) v.img = sprite(v.specie, v.col, verso, v.casco);
      return v;
    },
    /* i veicoli stanno solo nella stanza della loro strada: fuori non si vedono (né dalle stanze accanto) */
    disegna(ctx, cam, t) {
      for (const s of strade) {
        ctx.save(); ctx.beginPath(); ctx.rect(s.x0 - cam.x, s.y - 80 - cam.y, (s.x1o ?? s.x1) - s.x0, 120); ctx.clip();
        for (const v of [...veicoli].filter((q) => q.corsia.s === s).sort((a, b) => a.y - b.y)) {
          const sx = Math.round(v.x - v.w / 2 - cam.x), sy = Math.round(v.y - v.h - cam.y + (Math.sin(t * 18 + v.fase) > 0.6 ? -1 : 0));
          if (sx > 330 || sx + v.w < -10) continue;
          ctx.drawImage(v.img, sx, sy);
          // la luce dei fari davanti, sull'asfalto
          ctx.fillStyle = 'rgba(255,240,190,0.18)';
          const fx = v.verso > 0 ? sx + v.w : sx - 10;
          ctx.fillRect(fx, sy + v.h - 4, 10, 3);
        }
        ctx.restore();
      }
    },
  };
}

/* l'Autopista nella tela del livello: l'asfalto, le strisce, il marciapiede in fondo e i piloni della passerella */
export function disegnaStrada(ctx, s, m, T) {
  const { x0, y } = s, x1 = s.x1o ?? s.x1;
  const corsie = s.corsie || [{ y: y - 7 }, { y }];
  const su = Math.min(...corsie.map((q) => q.y)) - 14, giu = Math.min(m.altezza, Math.max(...corsie.map((q) => q.y)) + 10);
  ctx.fillStyle = '#3a3c46'; ctx.fillRect(x0, su, x1 - x0, giu - su);
  ctx.fillStyle = '#44464f'; for (let x = x0; x < x1; x += 7) for (let yy = su + 3; yy < giu; yy += 9) ctx.fillRect(x + ((x * 13 + yy) % 5), yy + ((x * 7) % 5), 2, 1);   // grana
  ctx.fillStyle = '#8a8c94'; ctx.fillRect(x0, su - 3, x1 - x0, 3); ctx.fillStyle = '#b8bac0'; ctx.fillRect(x0, su - 3, x1 - x0, 1);    // il guard-rail in fondo
  ctx.fillStyle = '#e8c040'; ctx.fillRect(x0, su + 1, x1 - x0, 1);                    // la riga gialla del bordo
  ctx.fillStyle = '#e8e4d8';
  for (let i = 0; i < corsie.length - 1; i++) { const ly = Math.round((corsie[i].y + corsie[i + 1].y) / 2) - 4; for (let x = x0; x < x1; x += 18) ctx.fillRect(x, ly, 9, 1); }
  ctx.fillRect(x0, giu - 3, x1 - x0, 1);                                               // la riga bianca davanti
}
