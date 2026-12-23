/* La ferita (Leo, 23/12): il primo colpo di Caro o Bimba ti sporca i bordi dello schermo di rosso, il secondo
   ti ammazza. Qui il disegno: vignetta sfumata a retino e schizzi che colano, su una tela piccola coi pixel
   in vista come il resto. Il quando, i suoni e la morte stanno in gioco.js (ferisci, aggiornaFerita). */
const caso = (a, b) => a + Math.random() * (b - a);
const RETINO = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];   // Bayer 4x4
const ROSSI = ['#7d0a0c', '#5a0507', '#96100f'];

export function creaFerita(tela) {
  const W = tela.width = 240, H = tela.height = 135, g = tela.getContext('2d');
  let gocce = [];
  // la vignetta non cambia: la calcolo una volta sola
  const fondo = document.createElement('canvas'); fondo.width = W; fondo.height = H;
  {
    const f = fondo.getContext('2d'), im = f.createImageData(W, H), d = im.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = x / W * 2 - 1, v = y / H * 2 - 1, an = Math.atan2(v, u);
      const orlo = 0.05 * Math.sin(an * 7) + 0.04 * Math.sin(an * 13 + 2);   // bordo irregolare, non un ovale pulito
      const r = Math.pow(Math.pow(Math.abs(u), 2.6) + Math.pow(Math.abs(v), 2.6), 1 / 2.6);
      const k = Math.max(0, Math.min(1, (r + orlo - 0.62) / 0.5));
      const a = Math.floor(k * 6 + RETINO[(y & 3) * 4 + (x & 3)] / 16) / 6, i = (y * W + x) * 4;
      d[i] = 118 - 50 * k; d[i + 1] = 6; d[i + 2] = 8; d[i + 3] = 215 * Math.min(1, a);
    }
    f.putImageData(im, 0, 0);
  }
  function schizza(n) {
    for (let k = 0; k < n; k++) {
      // attaccati ai bordi: in mezzo devi poter vedere
      const an = caso(0, 6.28), l = caso(0.82, 1.12), c = Math.cos(an), s = Math.sin(an), q = 1 / Math.max(Math.abs(c), Math.abs(s));
      const r = Math.random() < 0.4 ? caso(6, 13) : caso(1.5, 4), x = W / 2 + c * q * l * W / 2, y = H / 2 + s * q * l * H / 2;
      const pezzi = [[0, 0, r]];
      for (let j = 0; j < (r > 5 ? 9 : 2); j++) pezzi.push([caso(-1.2, 1.2) * r, caso(-1.2, 1.2) * r, r * caso(0.15, 0.5)]);
      // gli schizzi tirati verso il centro
      if (r > 5) for (let j = 1; j < 6; j++) pezzi.push([-c * r * j * 0.55 + caso(-1, 1), -s * r * j * 0.55 + caso(-1, 1), Math.max(0.7, r * 0.3 / j)]);
      gocce.push({ x, y, r, pezzi, giu: 0, v: r > 5 ? caso(2, 7) : 0, colore: ROSSI[Math.random() * ROSSI.length | 0] });
    }
  }
  return {
    colpo() { schizza(34); },
    // forza: 1 appena colpito, 0 guarito; battito: 1 sul colpo del cuore
    disegna(dt, forza, battito) {
      g.clearRect(0, 0, W, H); g.drawImage(fondo, 0, 0);
      for (const q of gocce) {
        q.giu += q.v * dt * forza;
        g.fillStyle = q.colore; g.beginPath();
        for (const [x, y, r] of q.pezzi) { g.moveTo(q.x + x + r, q.y + y); g.arc(q.x + x, q.y + y, r, 0, 7); }
        g.fill();
        if (q.giu > 1) { const w = Math.max(1, q.r * 0.25); g.fillRect(q.x - w / 2, q.y, w, q.r + q.giu); g.beginPath(); g.arc(q.x, q.y + q.r + q.giu, w * 0.8, 0, 7); g.fill(); }
      }
      tela.style.opacity = Math.min(1, forza * 1.6) * (0.78 + 0.22 * battito);
      tela.style.transform = `scale(${1.12 - 0.12 * forza - 0.03 * battito * forza + 0.03})`;   // sul battito stringe, guarendo si allarga
    },
    pulisci() { gocce = []; tela.style.opacity = 0; }
  };
}
