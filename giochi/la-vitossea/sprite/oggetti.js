/* Oggetti che Vito trova per strada, dipinti a mano pixel per pixel.
   arepa (si lancia: chi la trova si ferma a mangiarla), telefono (flash), buñuelo e mazamorra (ridanno vita). */
const DIPINTI = {
  arepa: {
    righe: [
      '..abbbba..',
      '.abccdcba.',
      'abcxcdxcba',
      'abccdcdcba',
      '.abxcccba.',
      '..abbbba..',
    ],
    colori: { a: '#5a3610', b: '#9a6a2a', c: '#d9ad55', d: '#f4d88e', x: '#6a4214' },
  },
  telefono: {
    righe: [
      'aaaaa',
      'abbba',
      'abcba',
      'abbba',
      'abbba',
      'abbba',
      'aadaa',
    ],
    colori: { a: '#0e1016', b: '#2f4c6c', c: '#9fe6ff', d: '#3a3f4c' },
  },
  bunuelo: {
    righe: [
      '..abba..',
      '.abccba.',
      'abcddcba',
      'abccccba',
      'abbccbba',
      '.abbbba.',
      '..aaaa..',
    ],
    colori: { a: '#6a3a12', b: '#b06a24', c: '#e0a14a', d: '#ffe3a0' },
  },
  mazamorra: {
    righe: [
      '.cdcdcdc.',
      'abbbbbbba',
      'abeebeeba',
      'abbebbeba',
      '.abbbbba.',
      '..aaaaa..',
      '..ffffff.',
    ],
    colori: { a: '#8a8478', b: '#f4efe2', c: '#c98a3a', d: '#e8c26a', e: '#e6dcc2', f: '#5a5248' },
  },
};

/* una tela col disegno, grande quanto le sue righe */
export function spriteOggetto(nome) {
  const d = DIPINTI[nome], h = d.righe.length, w = Math.max(...d.righe.map((r) => r.length));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  d.righe.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (d.colori[r[i]]) { x.fillStyle = d.colori[r[i]]; x.fillRect(i, j, 1, 1); } });
  return c;
}
export const OGGETTI_DIPINTI = Object.keys(DIPINTI);
