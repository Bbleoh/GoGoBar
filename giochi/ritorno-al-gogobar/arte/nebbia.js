/* ════════════════════════════════════════════════════════════════
   LA NEBBIA DELL'ALTO (livello 4): un velo davanti a tutto, a pixel di 2 (col retino), che si apre attorno a Vito.
   Vicino a lui (entro CHIARO px) non c'è nebbia per niente: le piattaforme, le rocce che si sbriciolano e le spine lì
   intorno si vedono sempre come senza nebbia; poi si infittisce fino a LONTANO px, e oltre resta un velo (mai nero: le
   sagome lontane si indovinano). Dentro, banchi più densi che scorrono piano col vento.
   Una GoGoldBar nascosta nella nebbia ogni tanto luccica attraverso il velo (è l'indizio).
   zone: [{ stanza, forza (0..1), colore? }]; la forza segue piano Vito da una stanza all'altra, ed è anche SERA.nebbia
   (motore/sera.js: chi vuole sa quanta nebbia c'è).
     effettoNebbia(zone)(g) → il meccanismo per LIVELLO.meccanismi: disegna il velo (disegnaSopra: prima della luce della sera)
     velo(forza, d, n)       → quanto copre un punto a d px da Vito (n: il rumore dei banchi), per i test
════════════════════════════════════════════════════════════════ */
import { L, A } from '../motore/schermo.js';
import { BAYER } from './alba.js';
import { SERA } from '../motore/sera.js';

export const CHIARO = 64, LONTANO = 150, MASSIMO = 0.88;
const liscio = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
export const velo = (forza, d, n = 0.5) => forza * liscio(CHIARO, LONTANO, d) * MASSIMO * (0.7 + 0.3 * n);

/* il rumore dei banchi: una griglia 64×64 che si ripete, interpolata (value noise a due ottave) */
const N = 64, GRIGLIA = (() => { let s = 99; const r = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); return Float32Array.from({ length: N * N }, r); })();
function rumore(x, y) {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, a = (i, j) => GRIGLIA[(((j % N) + N) % N) * N + (((i % N) + N) % N)];
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return (a(x0, y0) * (1 - sx) + a(x0 + 1, y0) * sx) * (1 - sy) + (a(x0, y0 + 1) * (1 - sx) + a(x0 + 1, y0 + 1) * sx) * sy;
}

export function effettoNebbia(zone) {
  return (g) => {
    const W = L / 2, H = A / 2, tela = document.createElement('canvas'); tela.width = W; tela.height = H;
    const tx = tela.getContext('2d'), img = tx.createImageData(W, H), d = img.data;
    const forzaDi = (k) => { const r = g.STANZE[k]; const z = r && zone.find((q) => q.stanza === r.nome); return z ? z : null; };
    let forza = 0, col = [154, 164, 184];
    const neb = {
      get forza() { return forza; },
      aggiorna(dt) {
        const z = forzaDi(g.stanza);
        const voluta = z ? z.forza : 0;
        forza += (voluta - forza) * Math.min(1, dt * 1.2);
        if (z && z.colore) col = z.colore;
        SERA.nebbia = forza;
      },
      disegnaSopra(ctx, v, t) {
        if (forza < 0.01) return;
        const cx = g.vito.x - v.x, cy = g.vito.y - 9 - v.y;
        for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
          const px = i * 2 + 1, py = j * 2 + 1, dist = Math.hypot(px - cx, (py - cy) * 1.1);
          const wx = (v.x + px) / 46, wy = (v.y + py) / 30;
          const n = rumore(wx + t * 0.12, wy) * 0.65 + rumore(wx * 2.3 - t * 0.2, wy * 2.1 + 17) * 0.35;
          let a = velo(forza, dist, n);
          a = Math.round(a * 8 + BAYER[j & 3][i & 3] / 16 - 0.5) / 8;     // a scalini col retino, come i cieli
          const o = (j * W + i) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = Math.max(0, Math.min(255, a * 255));
        }
        tx.putImageData(img, 0, 0);
        ctx.imageSmoothingEnabled = false; ctx.drawImage(tela, 0, 0, L, A);
        // il luccichio delle GoGoldBar dentro la nebbia (non ancora prese): un attimo ogni tanto
        for (const b of g.lingotti || []) {
          if (b.fantasma) continue;
          const x = Math.round(b.x - v.x), y = Math.round(b.y - 6 - v.y), lu = (t * 0.45 + b.x * 0.001) % 1;
          if (x < -4 || x > L + 4 || y < -4 || y > A + 4 || lu > 0.1 || Math.hypot(x - cx, y - cy) < CHIARO) continue;
          const k = lu < 0.05 ? 2 : 1;
          ctx.fillStyle = 'rgba(255,240,170,0.9)'; ctx.fillRect(x - k, y, k * 2 + 1, 1); ctx.fillRect(x, y - k, 1, k * 2 + 1);
          ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, 1, 1);
        }
      },
    };
    return neb;
  };
}
