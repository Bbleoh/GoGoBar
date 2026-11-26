/* ════════════════════════════════════════════════════════════════
   TRAFFICO: l'Autopista Sur sotto la passerella. Due corsie (quella lontana va a destra, quella vicina
   a sinistra), coi veicoli di Medellín: busetas colorate, taxi gialli, camion, moto, il Metroplús verde.
   A pixel come Celeste, col contorno scuro; la luce viene dall'alto.
   Se Vito cade sulla strada, investi() manda un veicolo apposta a prenderlo (e lo fa volare via).
════════════════════════════════════════════════════════════════ */
import { casuale } from './tile.js';

const CONTORNO = '#1b1426';
function tela(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
const px = (x, a, b, col, w = 1, h = 1) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
function ruota(x, cx, cy) {                                 // ruota con la gomma scura e il cerchio grigio
  px(x, cx - 1, cy - 2, '#15161c', 3, 1); px(x, cx - 2, cy - 1, '#15161c', 5, 3); px(x, cx - 1, cy + 2, '#15161c', 3, 1);
  px(x, cx, cy, '#9a9ca6'); px(x, cx - 1, cy - 1, '#5a5c66');
}
function contorno(c) {                                      // 1 px scuro attorno alla sagoma
  const x = c.getContext('2d'), w = c.width, h = c.height, d = x.getImageData(0, 0, w, h).data;
  const pieno = (i, j) => i >= 0 && j >= 0 && i < w && j < h && d[(j * w + i) * 4 + 3] > 0;
  x.fillStyle = CONTORNO;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++)
    if (!pieno(i, j) && (pieno(i - 1, j) || pieno(i + 1, j) || pieno(i, j - 1) || pieno(i, j + 1))) x.fillRect(i, j, 1, 1);
  return c;
}

/* i veicoli, guardano a destra; margine di 1 px per il contorno */
const VEICOLI = {
  buseta(col) {
    const [c, x] = tela(32, 15);
    px(x, 2, 2, col, 28, 9); px(x, 2, 2, '#ffffff', 28, 1);                    // cassa e luce sul tetto
    px(x, 24, 0, '#f4efe2', 5, 2);                                             // il cartello della ruta
    for (let i = 3; i < 23; i += 5) px(x, i, 3, '#9fd2e0', 4, 3);              // finestrini
    px(x, 25, 3, '#b8e4ee', 4, 4);                                             // parabrezza
    px(x, 2, 8, '#f4efe2', 28, 1); px(x, 2, 9, '#2a2e38', 28, 2);              // la fascia bianca e il sottoscocca
    px(x, 29, 8, '#ffe066');                                                    // faro
    ruota(x, 7, 11); ruota(x, 24, 11);
    return contorno(c);
  },
  taxi() {
    const [c, x] = tela(22, 11);
    px(x, 7, 1, '#f0c020', 8, 3); px(x, 8, 2, '#9fd2e0', 3, 2); px(x, 12, 2, '#9fd2e0', 2, 2);   // abitacolo
    px(x, 10, 0, '#2a2e38', 2, 1);                                             // l'insegna TAXI
    px(x, 2, 4, '#f0c020', 18, 4); px(x, 2, 4, '#ffe066', 18, 1); px(x, 2, 7, '#c89810', 18, 1);
    px(x, 19, 5, '#ffffff'); ruota(x, 6, 8); ruota(x, 16, 8);
    return contorno(c);
  },
  camion(col) {
    const [c, x] = tela(38, 16);
    px(x, 1, 1, '#d6d6cf', 26, 10); px(x, 1, 1, '#f0f0ea', 26, 1); px(x, 1, 10, '#9e9e96', 26, 1);   // il cassone
    px(x, 4, 4, col, 20, 2);                                                   // una fascia di colore
    px(x, 28, 3, col, 8, 9); px(x, 30, 4, '#9fd2e0', 5, 3); px(x, 35, 9, '#ffe066');   // la cabina
    px(x, 1, 11, '#2a2e38', 35, 1);
    ruota(x, 6, 12); ruota(x, 11, 12); ruota(x, 31, 12);
    return contorno(c);
  },
  moto(col) {
    const [c, x] = tela(14, 13);
    px(x, 6, 0, col, 3, 3); px(x, 8, 1, '#9fd2e0');                            // il casco
    px(x, 5, 3, '#2e3a5a', 4, 4); px(x, 8, 4, '#c98a68', 2, 1);                // il motociclista
    px(x, 3, 7, '#3e4452', 8, 2); px(x, 10, 6, '#5a6070', 2, 1);               // la moto
    ruota(x, 3, 9); ruota(x, 10, 9);
    return contorno(c);
  },
  metroplus() {
    const [c, x] = tela(48, 16);
    for (const [a, b] of [[1, 22], [25, 21]]) {
      px(x, a, 2, '#3aa85a', b, 9); px(x, a, 2, '#6cce88', b, 1); px(x, a, 8, '#f4efe2', b, 1);
      for (let i = a + 2; i < a + b - 3; i += 5) px(x, i, 3, '#9fd2e0', 4, 3);
    }
    px(x, 23, 3, '#2a2e38', 2, 8);                                             // il soffietto
    px(x, 42, 3, '#b8e4ee', 3, 4); px(x, 45, 8, '#ffe066'); px(x, 1, 10, '#2a2e38', 45, 1);
    ruota(x, 6, 12); ruota(x, 18, 12); ruota(x, 40, 12);
    return contorno(c);
  },
};
const COLORI = ['#e8473c', '#2f7bd6', '#3aa85a', '#f08a24', '#8a4fd6'];
const SPECIE = [['buseta', 3, 140, 190], ['taxi', 4, 180, 230], ['camion', 2, 115, 150], ['moto', 3, 200, 250], ['metroplus', 1, 145, 170]];

function specchia(c) { const [s, x] = tela(c.width, c.height); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); return s; }

/* strade: [{ x0, x1, y }] in px, y = il fondo della corsia vicina (l'asfalto davanti) */
export function creaTraffico(strade, seme = 5) {
  const rnd = casuale(seme), veicoli = [], corsie = [];
  const cache = {};
  const sprite = (specie, col, verso) => {
    const k = `${specie}-${col}-${verso}`;
    if (!cache[k]) { const c = VEICOLI[specie](col); cache[k] = verso > 0 ? c : specchia(c); }
    return cache[k];
  };
  for (const s of strade) { corsie.push({ s, verso: 1, y: s.y - 7, t: rnd() * 2 }); corsie.push({ s, verso: -1, y: s.y, t: rnd() * 2 }); }
  function nuovo(corsia, x, velocita = null) {
    let n = rnd() * SPECIE.reduce((a, q) => a + q[1], 0), sp = SPECIE[0];
    for (const q of SPECIE) { if ((n -= q[1]) < 0) { sp = q; break; } }
    const col = COLORI[Math.floor(rnd() * COLORI.length)], img = sprite(sp[0], col, corsia.verso);
    const v = { x, y: corsia.y, verso: corsia.verso, v: velocita ?? sp[2] + rnd() * (sp[3] - sp[2]), img, w: img.width, h: img.height, fase: rnd() * 6, corsia };
    veicoli.push(v);
    return v;
  }
  return {
    veicoli,
    aggiorna(dt) {
      for (const c of corsie) {
        if ((c.t -= dt) > 0) continue;
        const x = c.verso > 0 ? c.s.x0 - 30 : c.s.x1 + 30;        // appena fuori dal bordo della stanza
        // non uno sopra l'altro: l'ultimo partito dev'essere già un po' avanti
        if (veicoli.some((v) => v.corsia === c && Math.abs(v.x - x) < v.w + 24)) { c.t = 0.3; continue; }
        nuovo(c, x); c.t = 1.4 + rnd() * 3;
      }
      for (const v of veicoli) v.x += v.verso * v.v * dt;
      for (let i = veicoli.length - 1; i >= 0; i--) { const v = veicoli[i]; if (v.x < v.corsia.s.x0 - 90 || v.x > v.corsia.s.x1 + 90) veicoli.splice(i, 1); }
    },
    /* un veicolo nella corsia vicina che arriva da fuori dello schermo verso x: se lo prende */
    investi(strada, x, verso, camX, larghezza) {
      const c = corsie.find((q) => q.s === strada && q.verso === verso) || corsie[0];
      const da = verso > 0 ? Math.min(x - 70, camX - 30) : Math.max(x + 70, camX + larghezza + 30);
      const v = nuovo(c, da, 330);
      v.y = strada.y;                                   // nella corsia davanti, dove sta Vito, da qualunque parte arrivi
      return v;
    },
    /* i veicoli stanno solo nella stanza della loro strada: fuori non si vedono (né dalle stanze accanto) */
    disegna(ctx, cam, t) {
      for (const s of strade) {
        ctx.save(); ctx.beginPath(); ctx.rect(s.x0 - cam.x, s.y - 40 - cam.y, s.x1 - s.x0, 44); ctx.clip();
        for (const lontana of [true, false]) for (const v of veicoli) {
          if (v.corsia.s !== s || (v.verso > 0) !== lontana) continue;
          const sx = Math.round(v.x - v.w / 2 - cam.x), sy = Math.round(v.y - v.h - cam.y + (Math.sin(t * 18 + v.fase) > 0.6 ? -1 : 0));
          if (sx > 330 || sx + v.w < -10) continue;
          ctx.drawImage(v.img, sx, sy);
        }
        ctx.restore();
      }
    },
  };
}

/* l'Autopista nella tela del livello: l'asfalto, le strisce, il marciapiede in fondo e i piloni della passerella */
export function disegnaStrada(ctx, s, m, T) {
  const { x0, x1, y } = s;
  ctx.fillStyle = '#3a3c46'; ctx.fillRect(x0, y - 15, x1 - x0, 15);
  ctx.fillStyle = '#44464f'; for (let x = x0; x < x1; x += 7) ctx.fillRect(x + ((x * 13) % 5), y - 12 + ((x * 7) % 9), 2, 1);   // grana
  ctx.fillStyle = '#e8c040'; ctx.fillRect(x0, y - 15, x1 - x0, 1);                    // la riga gialla del bordo
  ctx.fillStyle = '#e8e4d8'; for (let x = x0; x < x1; x += 16) ctx.fillRect(x, y - 7, 8, 1);   // la riga tratteggiata tra le corsie
  // i piloni: sotto i tratti pieni della passerella, ogni ~120 px
  for (let x = x0 + 40; x < x1 - 20; x += 120) {
    let su = y - 15; while (su > 0 && m.tipo(Math.floor((x + 3) / T), Math.floor((su - 1) / T)) !== 1) su--;
    if (su <= 0 || y - 15 - su > 80) continue;
    ctx.fillStyle = '#9e9e96'; ctx.fillRect(x, su, 8, y - 15 - su);
    ctx.fillStyle = '#bdbdb5'; ctx.fillRect(x, su, 2, y - 15 - su);
    ctx.fillStyle = '#6e7078'; ctx.fillRect(x + 6, su, 2, y - 15 - su);
    ctx.fillStyle = '#80838a'; ctx.fillRect(x - 2, y - 17, 12, 2);                    // il basamento
  }
}
