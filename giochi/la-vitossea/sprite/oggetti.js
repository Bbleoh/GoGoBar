/* Oggetti che Vito trova per strada, a pixel come in Celeste (piccoli, col contorno scuro).
   arepa (si lancia: chi la trova si ferma a mangiarla), telefono (la macchinetta fotografica col flash: si chiama
   ancora così), buñuelo e mazamorra (ridanno vita),
   la canna (il punto di ripresa: spenta e accesa), la GoGoldBar nascosta (e il suo fantasma, quando è già presa). */
const DIPINTI = {
  arepa: {
    righe: ['.aba.', 'abcba', '.aba.'],
    colori: { a: '#b07a2e', b: '#e3b25c', c: '#f7dc96' },
  },
  telefono: {                                // la macchinetta compatta: il flash in alto, il bottone, l'obiettivo
    righe: ['ee.dd.', 'aaaaaa', 'abccba', 'abbbba', 'aaaaaa'],
    colori: { a: '#3a3e48', b: '#16181e', c: '#7ab8e0', d: '#9aa0aa', e: '#fbf6e8' },
  },
  bunuelo: {
    righe: ['.bb.', 'bccb', 'bcbb', '.bb.'],
    colori: { b: '#b8722a', c: '#f0be62' },
  },
  mazamorra: {
    righe: ['cdcdc', 'abbba', '.aba.'],
    colori: { a: '#9a948a', b: '#f6f1e4', c: '#c98a3a', d: '#e8c26a' },
  },
  canna: {                                   // spenta: la punta grigia di cenere
    righe: ['bbbbbbe', 'ddddddf'],
    colori: { b: '#8a6238', d: '#5e3f24', e: '#a8a294', f: '#7a7468' },
  },
  cannaAccesa: {                             // accesa: la brace
    righe: ['bbbbbbe', 'ddddddf'],
    colori: { b: '#8a6238', d: '#5e3f24', e: '#ffd27a', f: '#ff6a1f' },
  },
  gogoldbar: {                               // un lingotto con la luce in alto
    righe: ['.cbbbbb.', 'cbccccbb', 'aaaaaaaa'],
    colori: { a: '#a8741a', b: '#e8b830', c: '#fff1a0' },
  },
  fantasma: {                                // la GoGoldBar già presa: resta la sagoma, trasparente e fredda
    righe: ['.aaaaaa.', 'aaaaaaaa', 'aaaaaaaa'],
    colori: { a: '#9ab8e8' },
  },
};
const CONTORNO = '#1b1426';

/* una tela col disegno e un pixel di contorno tutto intorno */
export function spriteOggetto(nome) {
  const d = DIPINTI[nome], h = d.righe.length + 2, w = Math.max(...d.righe.map((r) => r.length)) + 2;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  const pieno = (i, j) => j >= 0 && j < d.righe.length && i >= 0 && !!d.colori[d.righe[j][i]];
  for (let j = -1; j <= d.righe.length; j++) for (let i = -1; i <= w - 2; i++) {
    const col = pieno(i, j) ? d.colori[d.righe[j][i]] : (pieno(i - 1, j) || pieno(i + 1, j) || pieno(i, j - 1) || pieno(i, j + 1)) ? CONTORNO : null;
    if (col) { x.fillStyle = col; x.fillRect(i + 1, j + 1, 1, 1); }
  }
  return c;
}
export const OGGETTI_DIPINTI = Object.keys(DIPINTI);
