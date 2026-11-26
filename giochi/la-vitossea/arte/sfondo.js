/* Sfondo a strati (parallasse): cielo di Medellín, nuvole sulle creste, tre file di Ande
   che sbiadiscono con la distanza, la città di mattoni ai piedi delle montagne.
   Colori dalle note in riferimenti/vito-a-roma/andes/NOTE.md. Ogni strato è una tela larga
   che si ripete in orizzontale; f è quanto si muove rispetto alla camera (0 = fermo, 1 = come il livello). */
import { L, A } from '../motore/schermo.js';
import { casuale } from './tile.js';

const GIORNO = {
  cielo: ['#7fb3d1', '#94c1da', '#a9cfe2', '#c2deea', '#d9ebf0'],
  nuvola: ['#e9eef0', '#cdd6dc', '#aab6c0'],
  monti: [['#546787', '#61758f'], ['#47525d', '#55616a'], ['#3f4529', '#4d5532']],
  citta: ['#856f57', '#a79082', '#c9b8a6', '#e8e2d6'], finestre: '#5d4b3d', alberi: ['#35401f', '#4a5a2a'],
};

function cresta(rnd, larghezza, base, ampiezza, ruvido) {
  // profilo morbido: somma di onde lunghe (le creste qui sono arrotondate, non a punta)
  const onde = Array.from({ length: 5 }, (_, i) => ({ f: (i + 1) * (Math.PI * 2 / larghezza) * (1 + Math.floor(rnd() * 3)), p: rnd() * 6.28, a: ampiezza / (i + 1.4) }));
  const h = new Float32Array(larghezza);
  for (let x = 0; x < larghezza; x++) {
    let y = base;
    for (const o of onde) y -= Math.sin(x * o.f + o.p) * o.a;
    h[x] = y;
  }
  return h;
}

export function creaSfondo(pal = GIORNO, seme = 11) {
  const rnd = casuale(seme);
  const strati = [];
  const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

  // cielo: bande di colore con un retino ai bordi (pixel art, niente sfumature morbide)
  {
    const [c, x] = tela(L, A);
    const fasce = pal.cielo.length;
    for (let y = 0; y < A; y++) {
      const f = (y / A) * (fasce - 1), i = Math.floor(f), r = f - i;
      for (let xx = 0; xx < L; xx++) {
        const retino = r > 0.92 || (r > 0.78 && (xx + y) % 2 === 0);
        x.fillStyle = pal.cielo[Math.min(fasce - 1, i + (retino ? 1 : 0))];
        x.fillRect(xx, y, 1, 1);
      }
    }
    strati.push({ tela: c, f: 0, y: 0, ripeti: false });
  }
  // nuvole: cumuli a pixel che si appoggiano sulle creste
  {
    const W = 1600, [c, x] = tela(W, 230);
    for (let n = 0; n < 9; n++) {
      const cx = rnd() * W, cy = 60 + rnd() * 70, larg = 50 + rnd() * 90;
      for (let b = 0; b < 7; b++) {
        const bx = cx + (rnd() - 0.5) * larg, by = cy + (rnd() - 0.3) * 18, r = 10 + rnd() * 18;
        for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) {
          if (xx * xx + yy * yy > r * r) continue;
          const lato = yy > r * 0.35 ? 2 : yy > -r * 0.2 ? 1 : 0;
          x.fillStyle = pal.nuvola[lato];
          x.fillRect(Math.round(((bx + xx) % W + W) % W), Math.round(by + yy), 1, 1);
        }
      }
    }
    strati.push({ tela: c, f: 0.06, y: 0, ripeti: true });
  }
  // tre file di montagne
  const file = [{ base: 190, amp: 38, f: 0.1, rough: 1.2 }, { base: 215, amp: 30, f: 0.18, rough: 1.6 }, { base: 245, amp: 22, f: 0.28, rough: 2 }];
  file.forEach((fl, i) => {
    const W = 1280, [c, x] = tela(W, A);
    const h = cresta(rnd, W, fl.base, fl.amp, fl.rough);
    for (let xx = 0; xx < W; xx++) {
      const top = Math.round(h[xx]);
      // lato in luce / in ombra secondo la pendenza media su qualche colonna (niente righe verticali)
      const pend = h[(xx + 4) % W] - h[(xx - 4 + W) % W];
      x.fillStyle = pal.monti[i][pend > 1.2 ? 0 : 1];
      x.fillRect(xx, top, 1, A - top);
      if (i > 0) {                                              // bosco: puntini scuri radi, fissi per colonna e riga
        x.fillStyle = pal.monti[i][pend > 1.2 ? 1 : 0];
        for (let y = top + 3; y < A; y += 3) if (((xx * 73856093) ^ (y * 19349663)) % 11 === 0) x.fillRect(xx, y, 1, 1);
      }
      if (i === 2 && rnd() < 0.35) { x.fillStyle = pal.alberi[rnd() < 0.5 ? 0 : 1]; x.fillRect(xx, top - 1, 1, 2); }   // alberi sulla cresta vicina
    }
    strati.push({ tela: c, f: fl.f, y: 0, ripeti: true });
  });
  // città: torri di mattone con finestre, ai piedi dei monti
  {
    const W = 1600, [c, x] = tela(W, A);
    let xx = 0;
    while (xx < W) {
      const lw = 14 + Math.floor(rnd() * 26), alto = 30 + Math.floor(rnd() * 70), top = 300 - alto;
      const tono = rnd() < 0.75 ? 0 : 2;      // per lo più mattone, qualche torre bianca
      x.fillStyle = pal.citta[tono]; x.fillRect(xx, top, lw, A - top);
      x.fillStyle = pal.citta[tono + 1]; x.fillRect(xx, top, 2, A - top);                  // spigolo in luce
      x.fillStyle = pal.finestre;
      for (let fy = top + 4; fy < 300; fy += 5) for (let fx = xx + 4; fx < xx + lw - 3; fx += 4) if (rnd() < 0.8) x.fillRect(fx, fy, 2, 2);
      xx += lw + Math.floor(rnd() * 6);
    }
    // chiome di alberi tra le case
    for (let n = 0; n < 220; n++) {
      const ax = rnd() * W, ay = 285 + rnd() * 25, r = 3 + rnd() * 6;
      x.fillStyle = pal.alberi[rnd() < 0.5 ? 0 : 1];
      const R = Math.round(r);                                  // cerchio a pixel, niente antialiasing
      for (let yy = -R; yy <= R; yy++) for (let xx2 = -R; xx2 <= R; xx2++)
        if (xx2 * xx2 + yy * yy <= R * R) x.fillRect(Math.round(ax) + xx2, Math.round(ay) + yy, 1, 1);
    }
    strati.push({ tela: c, f: 0.42, y: 0, ripeti: true });
  }
  return strati;
}

/* disegna gli strati: cam.x/cam.y sono la posizione della camera nel livello */
export function disegnaSfondo(ctx, strati, cam) {
  for (const s of strati) {
    const y = Math.round(s.y - cam.y * s.f * 0.5);
    if (!s.ripeti) { ctx.drawImage(s.tela, 0, 0); continue; }
    const w = s.tela.width;
    let x = -Math.round((cam.x * s.f) % w);
    if (x > 0) x -= w;
    for (; x < L; x += w) ctx.drawImage(s.tela, x, y);
  }
}
