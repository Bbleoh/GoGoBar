/* Palestra: la stanza per tarare il movimento e i colpi.
   Si costruisce a rettangoli (più facile da cambiare di una griglia scritta a mano).
     #  pieno   =  piattaforma (o toldo: col tuffo ci si rimbalza)   ^  spine
     V  partenza di Vito   M  manichino   a arepa   f telefono   b buñuelo   z mazamorra */
const W = 96, H = 26;

export function palestra() {
  const g = Array.from({ length: H }, () => Array(W).fill('.'));
  const r = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g[y][x] = c; };

  r(0, 0, 1, H - 1, '#'); r(W - 2, 0, W - 1, H - 1, '#');   // muri ai lati
  r(0, 0, W - 1, 0, '#');                                     // soffitto
  r(0, 22, W - 1, H - 1, '#');                                // pavimento

  // 1 · partenza con i manichini e due piattaforme
  g[21][5] = 'V';
  for (const x of [13, 17, 21]) g[21][x] = 'M';
  g[21][9] = 'a'; g[16][11] = 'a'; g[12][19] = 'f';            // oggetti da raccogliere
  r(8, 17, 13, 17, '=');
  r(16, 13, 21, 13, '=');

  // 2 · fossa con i ferri: si salta, si fa il dash, o si rimbalza col pogo
  r(28, 22, 36, 22, '.'); r(28, 23, 36, 23, '^');

  // 3 · gradino alto (3 tile) e muro di partenza del pozzo
  r(41, 19, 47, 21, '#');

  // 4 · pozzo per i salti tra i muri: si entra da destra, sotto il muro
  r(52, 2, 53, 21, '#');                // muro sinistro
  r(60, 10, 61, 17, '#');               // muro destro (sotto si passa: 4 tile)
  // 5 · piano di sopra, raggiungibile dal pozzo o dalla grata
  r(60, 8, W - 1, 9, '#');
  r(78, 8, 81, 9, '.'); r(78, 8, 81, 8, '=');   // grata nel pavimento: ci si sale da sotto
  r(72, 14, 77, 14, '=');                        // piattaforma per arrivarci
  r(66, 7, 71, 7, '^');                          // ferri sul piano di sopra: pogo per passare
  for (const x of [86, 90]) g[7][x] = 'M';
  g[7][93] = 'b'; g[18][44] = 'z'; g[21][70] = 'a';      // la mazamorra sta sopra il gradino

  // 6 · rettilineo in basso per la velocità e il dash-salto, con una fossa larga in fondo
  r(84, 22, 89, 22, '.'); r(84, 23, 89, 23, '^');
  g[21][66] = 'M';

  return g.map((riga) => riga.join(''));
}
