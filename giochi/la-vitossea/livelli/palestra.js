/* Palestra: la stanza per tarare il movimento, il tuffo e gli oggetti.
   Tile da 8 px; Vito è alto ~2 tile e salta ~6 tile. Si costruisce a rettangoli.
     #  pieno   =  piattaforma (solo cose vere: toldos, balconi... arrivano coi palazzi)   ^  spine
     V  partenza di Vito   M  manichino   a arepa   f telefono   b buñuelo   z mazamorra
   Niente soffitto né muri di bordo: sopra c'è il cielo, e i lati del livello sono già pieni per il gioco.
   Perché non si esca arrampicandosi sui bordi, sopra QUOTA_MURI non ci si aggrappa più ai muri. */
const W = 80, H = 30;
export const QUOTA_MURI = 10;           // riga: sopra la cima dei muri più alti (il piano di sopra) non ci si aggrappa

export function palestra() {
  const g = Array.from({ length: H }, () => Array(W).fill('.'));
  const r = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g[y][x] = c; };

  r(0, 26, W - 1, H - 1, '#');                                // pavimento

  // 1 · partenza: manichini, un muretto e un blocco per salire, un'arepa per terra e il telefono sul blocco
  g[25][4] = 'V';
  for (const x of [12, 15, 18]) g[25][x] = 'M';
  r(8, 24, 10, 25, '#');                // muretto (2 tile)
  g[25][6] = 'a'; g[23][9] = 'f';

  // 2 · fossa coi ferri: si salta o si passa col dash
  r(22, 26, 27, 26, '.'); r(22, 27, 27, 27, '^');

  // 3 · gradino alto 3 tile, con la mazamorra sopra
  r(32, 23, 36, 25, '#');
  g[22][34] = 'z';

  // 4 · pozzo per i salti tra i muri: si entra da destra, sotto il muro (3 tile di luce)
  r(41, 10, 42, 25, '#');               // muro sinistro (alto quanto il piano di sopra)
  r(47, 12, 48, 22, '#');               // muro destro

  // 5 · piano di sopra, raggiungibile dal pozzo; dal fondo si risale coi gradini a destra
  r(47, 10, W - 1, 11, '#');
  r(52, 9, 56, 9, '^');                              // ferri sul piano di sopra: si saltano
  r(74, 21, 77, 25, '#'); r(70, 16, 72, 17, '#');    // gradini per tornare su dal rettilineo
  r(74, 13, 77, 13, '#');                            // ultimo gradino, sotto il buco nel pavimento di sopra
  r(74, 10, 77, 11, '.');                            // buco nel piano di sopra: si risale da qui
  for (const x of [62, 66]) g[9][x] = 'M';
  g[9][70] = 'b';

  // 6 · rettilineo in basso per la velocità e il dash-salto, con una fossa in fondo
  r(64, 26, 68, 26, '.'); r(64, 27, 68, 27, '^');
  g[25][58] = 'M'; g[25][71] = 'a';

  return g.map((riga) => riga.join(''));
}
