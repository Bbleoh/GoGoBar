/* Palestra: la stanza per tarare il movimento, il tuffo e gli oggetti.
   Tile da 8 px; Vito è alto ~2 tile e salta ~6 tile. Si costruisce a rettangoli.
     #  pieno   =  piattaforma (o toldo: col tuffo ci si rimbalza)   ^  spine
     V  partenza di Vito   M  manichino   a arepa   f telefono   b buñuelo   z mazamorra */
const W = 80, H = 30;

export function palestra() {
  const g = Array.from({ length: H }, () => Array(W).fill('.'));
  const r = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g[y][x] = c; };

  r(0, 0, 1, H - 1, '#'); r(W - 2, 0, W - 1, H - 1, '#');   // muri ai lati
  r(0, 0, W - 1, 0, '#');                                     // soffitto
  r(0, 26, W - 1, H - 1, '#');                                // pavimento

  // 1 · partenza: manichini, due piattaforme a scalini, un'arepa per terra e una sulla prima piattaforma
  g[25][4] = 'V';
  for (const x of [12, 15, 18]) g[25][x] = 'M';
  r(7, 21, 11, 21, '=');
  r(13, 17, 17, 17, '=');
  g[25][8] = 'a'; g[20][9] = 'a'; g[16][15] = 'f';

  // 2 · fossa coi ferri: si salta o si passa col dash
  r(22, 26, 27, 26, '.'); r(22, 27, 27, 27, '^');

  // 3 · gradino alto 3 tile, con la mazamorra sopra
  r(32, 23, 36, 25, '#');
  g[22][34] = 'z';

  // 4 · pozzo per i salti tra i muri: si entra da destra, sotto il muro (3 tile di luce)
  r(41, 5, 42, 25, '#');                // muro sinistro
  r(47, 12, 48, 22, '#');               // muro destro

  // 5 · piano di sopra, raggiungibile dal pozzo o dalle piattaforme e dalla grata
  r(47, 10, W - 1, 11, '#');
  r(62, 10, 64, 11, '.'); r(62, 10, 64, 10, '=');    // grata nel pavimento: ci si sale da sotto
  r(52, 21, 55, 21, '=');                            // piattaforme per arrivarci
  r(58, 15, 62, 15, '=');
  r(52, 9, 56, 9, '^');                              // ferri sul piano di sopra: si saltano
  for (const x of [68, 72]) g[9][x] = 'M';
  g[9][75] = 'b';

  // 6 · rettilineo in basso per la velocità e il dash-salto, con una fossa in fondo
  r(66, 26, 70, 26, '.'); r(66, 27, 70, 27, '^');
  g[25][58] = 'M'; g[25][74] = 'a';

  return g.map((riga) => riga.join(''));
}
