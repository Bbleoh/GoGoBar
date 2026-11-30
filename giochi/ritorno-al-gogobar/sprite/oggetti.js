/* Oggetti che Vito trova per strada, a pixel come in Celeste (piccoli, col contorno scuro).
   arepa (si lancia: chi la trova si ferma a mangiarla), telefono (la macchinetta fotografica col flash: si chiama
   ancora così), buñuelo, mazamorra e l'arepa de chócolo della fonda (ridanno vita), le alpargatas (il doppio salto),
   la canna (il punto di ripresa: spenta e accesa), la GoGoldBar nascosta (e il suo fantasma, quando è già presa). */
const DIPINTI = {
  arepa: {                                   // l'arepa di maíz: tonda e piatta, coi segni della griglia e il bordo tostato
    righe: ['..aaaaa..', '.abbdbba.', 'abdbcbdba', 'abbcdcbba', '.abdbdba.', '..aaaaa..'],
    colori: { a: '#9a6424', b: '#e3b25c', c: '#f7dc96', d: '#b07a2e' },
  },
  telefono: {                                // la macchinetta compatta: il flash e il bottone sopra, l'obiettivo grande
    righe: ['.ee...dd.', 'aaaaaaaaa', 'abbcccbba', 'abcfgfcba', 'abcggfcba', 'abbcccbba', 'aaaaaaaaa'],
    colori: { a: '#3a3e48', b: '#565c68', c: '#16181e', d: '#9aa0aa', e: '#fff6c0', f: '#7ab8e0', g: '#2a5a8a' },
  },
  bunuelo: {                                 // il buñuelo: la palla fritta, dorata, con la luce in alto
    righe: ['.abba.', 'abccba', 'bcdcbb', 'bccbba', 'abbbba', '.aaaa.'],
    colori: { a: '#8a5220', b: '#c8842e', c: '#f0be62', d: '#fff0b0' },
  },
  mazamorra: {                               // il bicchiere di mazamorra: il latte, il maíz, la panelita sopra
    righe: ['.cdcdc.', 'aeeeeea', 'abbbbba', 'abfbfba', '.abbba.', '..aaa..'],
    colori: { a: '#8a8478', b: '#f6f1e4', c: '#c98a3a', d: '#e8c26a', e: '#ffffff', f: '#e8dcc0' },
  },
  giacca: {                                  // la giacca di jeans nera del sarto (il dash-ombra): il colletto, i bottoni
    righe: ['.aa.aa.', 'abbcbba', 'abbcbba', 'abdcdba', 'abbcbba', 'abbcbba', '.a...a.'],
    colori: { a: '#2a2a3a', b: '#5a5a78', c: '#8a8aa8', d: '#f0f0ff' },   // (nera, ma schiarita: deve leggersi nella casella scura)
  },
  tinto: {                                   // il tintico: il bicchierino di plastica col caffè fumante
    righe: ['.e.e.', 'e.e..', 'aaaaa', 'abbba', 'abbba', '.aaa.'],
    colori: { a: '#f4f0ea', b: '#5a3418', e: '#c8c8d8' },
  },
  alpargatas: {                              // le alpargatas della silletera (il doppio salto): la tela bianca ricamata, la suola di fique intrecciato
    righe: ['.......aaaa..', 'ab....abbbbba', 'abkkkabcrcbba', 'abbbbbbbbbbba', 'dedededededed', '.ddddddddddd.'],
    colori: { a: '#b8b0a0', b: '#f6f2e8', c: '#d8303e', r: '#2a2228', k: '#4a3a3a', d: '#d0a862', e: '#94703a' },
  },
  chocolo: {                                 // l'arepa de chócolo della fonda: gialla, spessa, col quesito sopra (ridà vita)
    righe: ['..qqqqq..', '.qQQQQQq.', 'abbbbbbba', 'abcbbcbca', 'abbcbbbba', '.aaaaaaa.'],
    colori: { a: '#a8701e', b: '#f2c43a', c: '#ffe27a', q: '#d8d2c4', Q: '#ffffff' },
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
