/* Schermo a pixel: il gioco disegna su una tela 320×180 e la si ingrandisce di un fattore intero
   (calcolato sui pixel veri dello schermo), così ogni pixel del gioco è un quadrato netto. */
export const L = 320, A = 180;   // come Celeste: a 1080p ogni pixel del gioco è 6×6

export function creaSchermo(tela) {
  const ctx = tela.getContext('2d');
  tela.width = L; tela.height = A;
  ctx.imageSmoothingEnabled = false;

  function adatta() {
    const dpr = window.devicePixelRatio || 1;
    const k = Math.floor(Math.min(innerWidth * dpr / L, innerHeight * dpr / A));
    // su schermi più piccoli di 640×360 si rimpicciolisce (non intero, pazienza)
    let scala = k >= 1 ? k / dpr : Math.min(innerWidth / L, innerHeight / A);
    // col touch in verticale il gioco prende tutta la larghezza (i comandi stanno sotto): i pixel interi lascerebbero
    // un bordo largo su un telefono (320 px su 390); a quella densità i pixel un po' diseguali non si vedono
    if (document.body && document.body.classList.contains('tocco') && innerHeight > innerWidth) scala = Math.min(innerWidth / L, innerHeight * 0.6 / A);
    tela.style.width = Math.round(L * scala) + 'px';
    tela.style.height = Math.round(A * scala) + 'px';
  }
  addEventListener('resize', adatta);
  adatta();
  return { ctx, adatta };
}
