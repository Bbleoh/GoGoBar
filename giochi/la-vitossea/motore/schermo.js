/* Schermo a pixel: il gioco disegna su una tela 480×270 e la si ingrandisce di un fattore intero
   (calcolato sui pixel veri dello schermo), così ogni pixel del gioco è un quadrato netto. */
export const L = 480, A = 270;   // pixel grandi: a 1080p ogni pixel del gioco è 4×4

export function creaSchermo(tela) {
  const ctx = tela.getContext('2d');
  tela.width = L; tela.height = A;
  ctx.imageSmoothingEnabled = false;

  function adatta() {
    const dpr = window.devicePixelRatio || 1;
    const k = Math.floor(Math.min(innerWidth * dpr / L, innerHeight * dpr / A));
    // su schermi più piccoli di 640×360 si rimpicciolisce (non intero, pazienza)
    const scala = k >= 1 ? k / dpr : Math.min(innerWidth / L, innerHeight / A);
    tela.style.width = Math.round(L * scala) + 'px';
    tela.style.height = Math.round(A * scala) + 'px';
  }
  addEventListener('resize', adatta);
  adatta();
  return { ctx, adatta };
}
