/* ════════════════════════════════════════════════════════════════
   UCCELLI di Medellín, a pixel come Celeste (piccoli, col contorno scuro), visti in volo di fronte
   (la sagoma a M si legge meglio a questa dimensione):
     gallinazo  l'avvoltoio nero che gira sopra la città: ali larghe con le punte grigie, la testa grigia
     paloma     il piccione grigio-azzurro col collo verde cangiante (e da posato, che becca per terra)
     perico     il pappagallino verde con la testa gialla
   Ogni specie ha i frame del battito d'ali (su, piano, giù); la paloma anche posata (testa su, testa giù).
════════════════════════════════════════════════════════════════ */
const CONTORNO = '#1b1426';
const DISEGNI = {
  gallinazo: {
    colori: { k: '#26242c', K: '#3a3842', g: '#8a8890', h: '#a8a098' },
    frame: [
      ['gg...........gg', '.gk.........kg.', '..kK.......Kk..', '...kkK.h.Kkk...', '.....kkhkk.....', '.......k.......'],
      ['...............', '...............', 'gkKk...h...kKkg', '..kkkKkhkKkkk..', '.....kkkkk.....', '.......k.......'],
      ['.......h.......', '.....kkhkk.....', '...kkKkkkKkk...', '..kK.......Kk..', '.gk.........kg.', 'gg...........gg'],
    ],
  },
  paloma: {
    colori: { w: '#a8b0c0', W: '#c8d0dc', b: '#7a849a', n: '#5aa890', r: '#e88a8a' },
    frame: [
      ['W.......W', 'ww.....ww', '.www.www.', '..bbnbb..', '...bbbb..', '....bb...'],
      ['.........', '.........', 'wwwbnbwww', '..bbbbb..', '...bbb...', '....b....'],
      ['.........', '...bbnb..', '..bbbbbb.', '.www.www.', 'ww.....ww', 'W.......W'],
    ],
    posata: [
      ['...nb', '.bbbb', 'bbbb.', '.r.r.'],
      ['.....', '.bbbn', 'bbbbb', '.r.r.'],
    ],
  },
  perico: {
    colori: { v: '#2e9a40', V: '#5ac85a', g: '#8ade6a', y: '#f0d040' },
    frame: [
      ['V.....V', 'vV...Vv', '.vgygv.', '..ggg..', '...g...'],
      ['.......', 'vvVyVvv', '..ggg..', '..ggg..', '...g...'],
      ['...y...', '..gyg..', '.vgggv.', 'vV...Vv', 'V.....V'],
    ],
  },
};

function cuoci(righe, colori) {
  const h = righe.length + 2, w = Math.max(...righe.map((r) => r.length)) + 2;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  const pieno = (i, j) => j >= 0 && j < righe.length && i >= 0 && !!colori[righe[j][i]];
  for (let j = -1; j <= righe.length; j++) for (let i = -1; i <= w - 2; i++) {
    const col = pieno(i, j) ? colori[righe[j][i]] : (pieno(i - 1, j) || pieno(i + 1, j) || pieno(i, j - 1) || pieno(i, j + 1)) ? CONTORNO : null;
    if (col) { x.fillStyle = col; x.fillRect(i + 1, j + 1, 1, 1); }
  }
  return c;
}
function specchia(c) {
  const s = document.createElement('canvas'); s.width = c.width; s.height = c.height;
  const x = s.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); return s;
}

/* SPRITE_UCCELLI[specie] = { volo: [canvas...], posata: { 1: [...], -1: [...] } } */
export const SPRITE_UCCELLI = Object.fromEntries(Object.entries(DISEGNI).map(([nome, d]) => {
  const out = { volo: d.frame.map((f) => cuoci(f, d.colori)) };
  if (d.posata) { const dx = d.posata.map((f) => cuoci(f, d.colori)); out.posata = { 1: dx, '-1': dx.map(specchia) }; }
  return [nome, out];
}));
