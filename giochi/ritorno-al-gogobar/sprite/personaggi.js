/* ════════════════════════════════════════════════════════════════
   I PERSONAGGI NASCOSTI del livello 1 (si trovano esplorando): lo stesso rig di Vito, coi loro attrezzi.
     tintero  il venditore di tinto: gorra, camicia a righe, il termo rosso e i bicchierini
     abuela   la nonna sul balconcino: crocchia grigia, vestito a fiori, l'annaffiatoio verde
     perro    il cane criollo color caramello, disegnato a mano: dorme, si siede scodinzolando, trotta, abbaia
   E quelli del livello 2 (sastre, radio, empanadas, pauli): vedi più sotto.
   SPRITE_PERSONAGGI[tipo] = { fermo: [canvas, canvas], fa: canvas }  (guardano a sinistra; piedi alla riga 30, centro a 16;
     empanadas e pauli hanno una tela loro, coi piedi e il centro in FRAME_EMPANADAS e FRAME_PAULI; pauli ha anche solleva e lancia)
   SPRITE_PERRO = { dorme, seduto: [2], trotto: [2], abbaia }  (12-14 px; piedi in basso, centro a metà)
════════════════════════════════════════════════════════════════ */
import { framePosa, scheletro, POSA_BASE } from './vito.js';
import { IN_PIEDI, SEDUTO } from './passeggeri.js';

const CONTORNO = '#1b1426';
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const tono = (h, k) => '#' + hex(h).map((v) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0')).join('');
const rampa = (h) => [tono(h, 0.55), tono(h, 0.75), h, tono(h, 1.22)];
function aspetto(pelle, capelli, maglia, pantalone, testa, baffi = null) {
  return {
    colori: { capelli, capelliLuce: tono(capelli, 1.3), pelle, pelleOmbra: tono(pelle, 0.8), barba: baffi || pelle, maglia, magliaOmbra: tono(maglia, 0.75),
              pantalone, pantaloneLuce: tono(pantalone, 1.2), pantaloneOmbra: tono(pantalone, 0.78) },
    rampe: { capelli: rampa(capelli), barba: rampa(baffi || pelle), maglia: rampa(maglia), pantalone: rampa(pantalone), pelle: rampa(pelle) },
    testa,
  };
}
function inTela(img) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').putImageData(img, 0, 0); return c; }
function specchia(c) { const s = document.createElement('canvas'); s.width = c.width; s.height = c.height; const x = s.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); return s; }
/* luceMondo: il sole già dall'alto a sinistra a figura girata (come Vito quando guarda a sinistra); senza, la luce
   è quella del disegno prima dello specchio (il tintero e l'abuela). Per chi disegna sopra, oltre a p e R:
     dietro(i, j, col)  dipinge solo dove non c'è ancora niente (la sedia, le cose dietro il corpo)
     colore(i, j)       il colore del rig in quel pixel ([r, g, b, a]), per ritingere un vestito senza perdere la luce
     linea(a, b, col)   una riga di pixel da a a b */
function personaggio(pg, posa, sopra, luceMondo = false) {
  const img = framePosa(posa, { personaggio: pg, luce: 'sole', specchio: luceMondo }), c = inTela(img), x = c.getContext('2d');
  const k = scheletro({ ...POSA_BASE, ...posa }), x0 = Math.round(k.H[0] - 3), y0 = Math.round(k.H[1] - 3.5);
  const prima = img.data, fuori = (i, j) => i < 0 || j < 0 || i >= 32 || j >= 32;
  const nuovi = new Set(), p = (i, j, col) => { i = Math.round(i); j = Math.round(j); x.fillStyle = col; x.fillRect(i, j, 1, 1); nuovi.add(`${i},${j}`); };
  const R = (i, j, w, h, col) => { for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) p(i + a, j + b, col); };
  const colore = (i, j) => (fuori(i, j) ? [0, 0, 0, 0] : [...prima.slice((j * 32 + i) * 4, (j * 32 + i) * 4 + 4)]);
  const dietro = (i, j, col) => { i = Math.round(i); j = Math.round(j); if (!fuori(i, j) && colore(i, j)[3] < 40 && !nuovi.has(`${i},${j}`)) p(i, j, col); };
  const linea = (a, b, col, f = p) => { const n = Math.max(1, Math.round(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])))); for (let i = 0; i <= n; i++) f(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, col); };
  const r = (v) => v.map(Math.round);
  sopra({ p, R, k, x0, y0, dietro, colore, linea, W: r(k.b1.W), W2: r(k.b2.W), E: r(k.b1.E), E2: r(k.b2.E), S: r(k.S), P: r(k.P), K: r(k.g1.K), K2: r(k.g2.K) });
  const d = x.getImageData(0, 0, 32, 32).data, vuoto = (i, j) => i < 0 || j < 0 || i >= 32 || j >= 32 || d[(j * 32 + i) * 4 + 3] < 40;
  x.fillStyle = CONTORNO;
  for (const s of nuovi) { const [i, j] = s.split(',').map(Number); for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (vuoto(i + di, j + dj) && !nuovi.has(`${i + di},${j + dj}`)) x.fillRect(i + di, j + dj, 1, 1); }
  return specchia(c);                                                   // guardano a sinistra (Vito arriva da lì)
}

/* ── il tintero ── */
const TINTERO = aspetto('#b07a58', '#1e1410', '#e8e4dc', '#3a3a48', ['.hhhh..', 'hhhhhh.', 'hhhssss', 'hhhsses', 'hhhssss', 'hhsbbbs', '.hsssss'], '#1e1410');
const gorra = ({ p, x0, y0 }) => {                                     // la gorra rossa con la visiera avanti
  for (let i = 0; i <= 5; i++) { p(x0 + i, y0 - 1, '#c03030'); p(x0 + i, y0, i < 1 ? '#8a2020' : '#d84040'); }
  for (let i = 1; i <= 4; i++) p(x0 + i, y0 - 2, '#c03030');
  for (let i = 5; i <= 8; i++) p(x0 + i, y0 + 1, '#a02828');
};
const righe = ({ p, S, P }) => { for (let j = S[1] + 2; j < P[1]; j += 2) for (let i = -2; i <= 2; i++) p(S[0] + i, j, '#4a7ac8'); };   // la camicia a righe
const termo = (versa) => ({ R, p, W, W2 }) => {
  R(W[0] - 1, W[1] - (versa ? 4 : 1), 3, 6, '#c82a2e'); R(W[0] - 1, W[1] - (versa ? 4 : 1), 1, 6, '#e85a50'); R(W[0] - 1, W[1] - (versa ? 5 : 2), 3, 1, '#f4f0ea');   // il termo
  R(W2[0] - 1, W2[1] - 3, 3, 4, '#f4f0ea'); p(W2[0] - 1, W2[1] - 3, '#ffffff');                                                // i bicchierini
  if (versa) { p(W[0] + 2, W[1] - 4, '#5a3014'); p(W[0] + 3, W[1] - 3, '#5a3014'); }                                         // il tinto che scende
};
const tinteroPosa = (s, g, s2, g2) => ({ ...IN_PIEDI, spalla: s, gomito: g, spalla2: s2, gomito2: g2 });
/* ── l'abuela ── */
const ABUELA = aspetto('#d8a080', '#b8b8c0', '#c84a7a', '#c84a7a', ['..hhh..', '.hhhhh.', 'hhhssss', 'hhhsses', 'hhhssss', 'hhhssss', '..sss..']);
const crocchia = ({ R, x0, y0 }) => { R(x0 - 1, y0 - 1, 3, 3, '#a8a8b0'); R(x0, y0 - 1, 1, 1, '#d0d0d8'); };
const fiori = ({ p, S, P }) => { for (let j = S[1] + 1; j < P[1] + 6; j += 3) for (let i = -2; i <= 2; i += 2) p(S[0] + i + (j % 2), j, j % 6 ? '#ffe070' : '#ffffff'); };
const annaffiatoio = (versa) => ({ R, p, W }) => {
  R(W[0], W[1] - 2, 4, 4, '#3a9a5a'); R(W[0], W[1] - 2, 4, 1, '#5aba7a');
  for (let i = 1; i <= 3; i++) p(W[0] + 3 + i, W[1] - 1 - i + (versa ? 2 : 0), '#2a7a4a');                                 // il beccuccio
  if (versa) for (let i = 0; i < 3; i++) p(W[0] + 8, W[1] + 2 + i * 2, '#8ac8ff');                                       // l'acqua sui gerani
};
const con = (...f) => (a) => f.forEach((g) => g(a));

/* ════════════════════════════════════════════════════════════════
   I PERSONAGGI DEL LIVELLO 2 (La Vía de la Moda): col sole del mondo, dall'alto a sinistra.
     sastre     il vecchio sarto del laboratorio di denim: capelli grigi, occhiali, camicia bianca, gilet scuro,
                il metro giallo al collo; porge a Vito la giacca di jeans nera (il dash-ombra)
     radio      il signore sulla sedia di plastica bianca, la radiolina sul ginocchio e la maglia a righe verdi e
                bianche del Verde: ascolta la partita, e al gol alza le braccia
     empanadas  la venditrice col fazzoletto in testa e il grembiule, accanto al carrettino con la paila nera
                e le empanadas dorate sul vassoio: rimesta, e ne porge una (tela larga, FRAME_EMPANADAS)
     pauli      la padrona del Wellness center: enorme e muscolosissima, verde slime e nero (tela sua, FRAME_PAULI)
════════════════════════════════════════════════════════════════ */
/* i pixel del busto come li mette il rig (vito.js), con la colonna (-2 dietro … +2 davanti): per vestirlo sopra */
function busto(k) {
  const out = [];
  for (let i = 0; i <= 10; i++) {
    const u = -0.5 + (i / 10) * 5.9, cx = k.P[0] + k.su[0] * u, cy = k.P[1] + k.su[1] * u;
    for (let dx = -2; dx <= 2; dx++) out.push([Math.round(cx + dx), Math.round(cy), dx]);
  }
  return out;
}
/* i pixel di un braccio come li mette il rig (la parte di sopra larga 2 per quello vicino, 1 per quello lontano;
   l'avambraccio 1): il vestito sopra il busto li salta, le maniche li ricoprono */
function pixelBraccio(b, largo = true) {
  const s = new Set(), tratto = (a, c, largo) => {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(c[0] - a[0]), Math.abs(c[1] - a[1])) * 2));
    for (let i = 0; i <= n; i++) { const x = a[0] + (c[0] - a[0]) * i / n, y = a[1] + (c[1] - a[1]) * i / n; s.add(`${Math.round(x)},${Math.round(y)}`); if (largo) s.add(`${Math.round(x + 0.6)},${Math.round(y)}`); }
  };
  tratto(b.S0, b.E, largo); tratto(b.E, b.W, false);
  return s;
}
const xy = (s) => s.split(',').map(Number);
/* una figurina a stringhe scritta già girata a sinistra (com'è nel gioco) e messa sul disegno prima dello specchio:
   (i0, j0) è l'angolo in alto a sinistra del suo riquadro nel disegno non specchiato */
const figurina = (p, righe, col, i0, j0) => righe.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (col[r[i]]) p(i0 + r.length - 1 - i, j0 + j, col[r[i]]); });

/* ── el sastre ── */
const SASTRE = aspetto('#dcae8c', '#c4c4cc', '#f0ece2', '#4a4652', ['..hhh..', '.hhhhh.', 'hhhssss', 'hhhsses', 'hhhssss', 'hhsbbbs', '.hssss.'], '#d8d8dc');
const gilet = ({ p, k }) => {                                          // il gilet marrone scuro sopra la camicia, coi bottoncini
  const braccio = pixelBraccio(k.b1), collo = Math.round(k.S[1]) + 1, vita = Math.round(k.P[1] + 1);
  for (const [i, j, dx] of busto(k)) {
    if (braccio.has(`${i},${j}`) || j >= vita) continue;
    p(i, j, dx === 2 ? (j === collo + 1 || j === collo + 3 ? '#e8c888' : '#6e5646') : dx === 1 ? '#584436' : dx === -2 ? '#2e221e' : '#46362c');
  }
};
const maniche = ({ p, k, colore }) => {                                // le maniche lunghe bianche fino al polso (quella lontana in ombra)
  const vicino = pixelBraccio(k.b1), davanti = new Set([...busto(k).map(([i, j]) => `${i},${j}`), ...vicino]);
  const mano = (b, s) => { const [i, j] = xy(s); return Math.hypot(i - b.W[0], j - b.W[1]) < 1.2; };
  for (const s of pixelBraccio(k.b2, false)) if (!davanti.has(s) && !mano(k.b2, s) && colore(...xy(s))[3] > 200) p(...xy(s), '#b4aea2');
  for (const s of vicino) if (!mano(k.b1, s)) p(...xy(s), xy(s)[1] <= k.b1.E[1] ? '#f6f2ea' : '#d8d2c6');
};
const metroGiallo = ({ p, S }) => {                                    // il metro da sarto sulle spalle, un capo che pende davanti al petto
  p(S[0] - 1, S[1] - 1, '#b89018'); p(S[0], S[1] - 1, '#f4cc2a'); p(S[0] + 1, S[1] - 1, '#ffe066');
  for (let j = 0; j <= 5; j++) p(S[0] + 2, S[1] + j, j % 2 ? '#d8ac1c' : '#ffe066');                         // le tacche
};
const occhiali = ({ p, x0, y0 }) => { p(x0 + 3, y0 + 3, '#5a5260'); p(x0 + 4, y0 + 3, CONTORNO); p(x0 + 5, y0 + 3, '#c8ecff'); p(x0 + 6, y0 + 3, CONTORNO); };
const GIACCA = [                                                       // la giacca di jeans nera: colletto, taschini, cuciture dorate, maniche che pendono
  '..CC.CC..',
  'DDCDodCdd',
  'DdssoSSod',
  'DdDbodbod',
  'DdDDbddod',
  'DdDDoddod',
  'Ddsssssod',
  'Dd.....od',
  'ss.....ss',
];
const COL_GIACCA = { C: '#6c6690', D: '#4a4562', d: '#2e2b3e', o: '#1f1d2a', s: '#d8a048', S: '#a87830', b: '#f4c070' };
const giacca = ({ p, W, W2 }) => {                                     // tenuta per le spalle, davanti a lui
  figurina(p, GIACCA, COL_GIACCA, W[0] - 1, W[1] - 1);
  p(W2[0], W2[1], '#b08a70'); p(W[0], W[1], '#dcae8c');
};
const sastrePosa = (s, g, s2, g2, y = 1) => ({ ...IN_PIEDI, lean: 5, y, spalla: s, gomito: g, spalla2: s2, gomito2: g2 });
const vestiSastre = (...extra) => con(gilet, maniche, metroGiallo, occhiali, ...extra);

/* ── el señor de la radio ── */
const HINCHA = aspetto('#a8704a', '#1e1410', '#1a9a4a', '#3e5084', ['.hhhh..', 'hhhhhh.', 'hhhssss', 'hhhsses', 'hhhssss', 'hhsbbss', '.hsss..'], '#24160f');
const righeVerdi = ({ p, colore }) => {                                // le righe bianche sul verde, con la stessa luce del verde sotto
  for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i += 2) {
    const [r, g, b, a] = colore(i, j);
    if (a > 200 && g > r + 40 && g > b + 25) p(i, j, g > 170 ? '#ffffff' : g > 140 ? '#e4e8e2' : '#b4bcb6');
  }
};
const gorraVerde = ({ p, x0, y0 }) => {                                // la gorra verde con la visiera bianca
  for (let i = 0; i <= 5; i++) { p(x0 + i, y0 - 1, i > 3 ? '#2cc060' : '#1a9a4a'); p(x0 + i, y0, i < 1 ? '#0e6a32' : '#1a9a4a'); }
  for (let i = 1; i <= 4; i++) p(x0 + i, y0 - 2, i > 2 ? '#2cc060' : '#1a9a4a');
  for (let i = 5; i <= 8; i++) p(x0 + i, y0 + 1, i > 6 ? '#ffffff' : '#d8dcd8');
};
const sediaBianca = ({ dietro, P }) => {                               // la sedia di plastica bianca, dietro di lui (la luce da destra prima dello specchio)
  const B = '#f6f6f0', M = '#d0d4d4', O = '#a0a6ae';
  for (let j = P[1] - 9; j <= P[1] + 1; j++) { const i = P[0] - 3 - Math.round((P[1] + 1 - j) * 0.22); dietro(i, j, B); dietro(i - 1, j, M); }
  dietro(P[0] - 4 - 1, P[1] - 9, B); dietro(P[0] - 4, P[1] - 10, B);                                       // il bordo tondo dello schienale
  for (let i = P[0] - 3; i <= P[0] + 3; i++) dietro(i, P[1] - 3, i > P[0] ? B : M);                        // il bracciolo
  for (let j = P[1] - 2; j <= P[1] + 1; j++) dietro(P[0] + 3, j, M);
  for (let i = P[0] - 4; i <= P[0] + 4; i++) { dietro(i, P[1] + 2, B); dietro(i, P[1] + 3, M); }          // il sedile
  for (let j = P[1] + 4; j <= 30; j++) { const s = Math.round((j - P[1] - 4) * 0.4); dietro(P[0] + 4 + s, j, B); dietro(P[0] - 4 - s, j, O); }   // le gambe aperte
};
const RADIO = ['a.......', '.a......', '..a.....', '..LLLLLd', '..LGgGrd', '..LgGgdd', '..dddddo'];
const COL_RADIO = { a: '#e0e4ec', L: '#62627a', d: '#34343f', o: '#24242e', g: '#7a828e', G: '#c8ced8', r: '#f0482a' };
const radiolina = (mano) => ({ p, linea, P, E, W }) => {               // la radiolina in grembo, l'antenna tirata su in avanti; la mano la tiene
  figurina(p, RADIO, COL_RADIO, P[0], P[1] - 7);
  if (mano) linea(E, W, '#c48a62');
};
const alzaBraccio = (vicino) => ({ p, dietro, k }) => {                // il braccio teso in su, allungato oltre il rig, col pugno chiuso
  const b = vicino ? k.b1 : k.b2, l = Math.hypot(b.W[0] - b.E[0], b.W[1] - b.E[1]) || 1, d = [(b.W[0] - b.E[0]) / l, (b.W[1] - b.E[1]) / l];
  const f = vicino ? p : dietro, pelle = vicino ? '#a8704a' : '#86593b';
  for (let t = 0.5; t <= 3; t += 0.5) { f(b.W[0] + d[0] * t, b.W[1] + d[1] * t, pelle); if (vicino) f(b.W[0] + d[0] * t + 0.6, b.W[1] + d[1] * t, pelle); }
  const c = [Math.round(b.W[0] + d[0] * 3.6), Math.round(b.W[1] + d[1] * 3.6)];
  for (const [i, j] of [[0, 0], [1, 0], [0, -1], [1, -1]]) f(c[0] + i, c[1] + j, i ? pelle : vicino ? '#c88a5e' : pelle);
};
const boccaAperta = ({ p, x0, y0 }) => { p(x0 + 5, y0 + 5, '#5a1a1a'); p(x0 + 5, y0 + 6, '#5a1a1a'); };
const sedutoRadio = (lean, s, g, s2, g2) => ({ ...SEDUTO, y: 11, lean, spalla: s, gomito: g, spalla2: s2, gomito2: g2 });

/* ── la señora de las empanadas ── */
const EMPANADERA = aspetto('#c08458', '#2a1a14', '#e0507a', '#4a3a5a', ['.hhhh..', 'hhhhhh.', 'hhhssss', 'hhhsses', 'hhhssss', 'hhhssss', '.hsss..']);
const panoleta = ({ p, x0, y0 }) => {                                  // il fazzoletto rosso a pois, annodato dietro
  const A = '#d8382a', L = '#ff6448', O = '#a02620', b = '#fff0e0';
  for (let i = 1; i <= 4; i++) p(x0 + i, y0 - 1, i >= 3 ? L : A);
  for (let i = 0; i <= 5; i++) p(x0 + i, y0, i >= 4 ? L : A);
  for (let i = 0; i <= 3; i++) p(x0 + i, y0 + 1, i === 3 ? L : A);
  for (let j = 2; j <= 3; j++) for (let i = 0; i <= 1; i++) p(x0 + i, y0 + j, O);
  p(x0 - 1, y0 + 2, A); p(x0 - 2, y0 + 3, O); p(x0 - 1, y0 + 4, O);                                       // il nodo e le punte
  p(x0 + 2, y0, b); p(x0 + 4, y0 - 1, b); p(x0 + 1, y0 + 1, b);                                            // i pois
};
const grembiule = ({ p, k }) => {                                      // il grembiule bianco davanti, col laccio dietro
  const braccio = pixelBraccio(k.b1), petto = Math.round(k.S[1]) + 1;
  for (const [i, j, dx] of busto(k)) if (dx >= 0 && j > petto && !braccio.has(`${i},${j}`)) p(i, j, dx === 2 ? '#ffffff' : dx === 1 ? '#f0ece2' : '#d6d0c6');
  p(Math.round(k.P[0]) - 3, Math.round(k.P[1]) - 1, '#d6d0c6');
};
const mestolo = ({ linea, W }) => linea(W, [W[0] + 2, W[1] + 5], '#b8bec8');   // il mestolo che entra nella paila
const EMPANADA = { A: '#ffd884', B: '#e8a640', C: '#b0702a', L: '#fff0b8' };
const empanadaInMano = ({ p, W }) => figurina(p, ['.LA.', 'BBBC'], EMPANADA, W[0] - 2, W[1] - 2);
const empanaderaPosa = (s, g) => ({ ...IN_PIEDI, lean: 3, spalla: s, gomito: g, spalla2: -6, gomito2: 24 });
const POSE_EMPANADERA = { mescola: [empanaderaPosa(76, 58), empanaderaPosa(64, 74)], offre: empanaderaPosa(84, 4) };

/* il carrettino: le ruote, la cassa coi colori della bandiera, il piano d'acciaio, la paila nera sul fornello
   con l'olio e due empanadas che friggono, il vassoio con la piramide di empanadas dorate.
   FRAME_EMPANADAS: la tela larga, la riga dei piedi, la colonna di lei (centro: lì va la x del personaggio),
   il carrettino (le sue colonne e la riga del piano d'acciaio) e la mano che porge (nella tela, e dx/dy rispetto
   ai piedi di lei): l'empanada parte da lì */
export const FRAME_EMPANADAS = (() => {
  const centro = 34, piedi = 30, k = scheletro({ ...POSA_BASE, ...POSE_EMPANADERA.offre });
  const x = centro - 16 + 31 - Math.round(k.b1.W[0]), y = Math.round(k.b1.W[1]) - 1;
  return { w: 48, h: 32, piedi, centro, carretto: { x0: 1, x1: 29, piano: 22 }, mano: { x, y, dx: x - centro, dy: y - piedi } };
})();
function contorna(x, w, h, pixel) {
  const d = x.getImageData(0, 0, w, h).data, vuoto = (i, j) => i < 0 || j < 0 || i >= w || j >= h || d[(j * w + i) * 4 + 3] < 40;
  x.fillStyle = CONTORNO;
  for (const s of pixel) { const [i, j] = xy(s); for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (vuoto(i + di, j + dj) && !pixel.has(`${i + di},${j + dj}`)) x.fillRect(i + di, j + dj, 1, 1); }
}
function carrettoEmpanadas(x, fumo) {
  const nuovi = new Set(), R = (i, j, w, h, col) => { x.fillStyle = col; x.fillRect(i, j, w, h); for (let a = i; a < i + w; a++) for (let b = j; b < j + h; b++) nuovi.add(`${a},${b}`); };
  const empanada = (i, j) => { R(i + 1, j, 2, 1, EMPANADA.A); R(i + 1, j, 1, 1, EMPANADA.L); R(i, j + 1, 3, 1, EMPANADA.B); R(i + 3, j + 1, 1, 1, EMPANADA.C); };
  // la cassa: giallo, blu e rosso, il piano d'acciaio sopra, il fianco in ombra
  R(3, 24, 25, 2, '#f2bc2a'); R(3, 24, 25, 1, '#ffd650'); R(3, 26, 25, 1, '#2a5ab8'); R(3, 27, 25, 1, '#d8382a');
  R(26, 24, 2, 2, '#b0861e'); R(26, 26, 2, 1, '#1e4088'); R(26, 27, 2, 1, '#a02620');
  R(1, 22, 29, 1, '#eef2f6'); R(1, 23, 29, 1, '#98a0ac'); R(1, 22, 1, 2, '#c8ced8');
  // le ruote
  for (const cx of [7, 23]) { R(cx - 1, 27, 3, 4, '#26242e'); R(cx - 2, 28, 5, 2, '#26242e'); R(cx, 28, 1, 1, '#c8ced8'); R(cx - 1, 28, 1, 1, '#4a4856'); }
  // la paila sul fornello: il bordo dietro, l'olio, il bordo davanti, il ventre nero, i manici, la fiamma blu
  R(15, 17, 12, 1, '#3c3a4a'); R(15, 18, 12, 1, '#b8801e'); R(16, 18, 4, 1, '#e0a838'); R(14, 18, 1, 1, '#2a2836'); R(27, 18, 1, 1, '#2a2836');
  R(18, 17, 3, 1, '#f0c060'); R(18, 17, 1, 1, '#ffe08a'); R(22, 18, 3, 1, '#e8b048');                     // le empanadas che friggono
  R(14, 19, 14, 1, '#5a5870'); R(14, 19, 3, 1, '#7c7a94');
  R(15, 20, 12, 1, '#1e1c28'); R(15, 20, 2, 1, '#3c3a4c'); R(16, 21, 10, 1, '#1e1c28');
  R(12, 18, 2, 1, '#2a2836'); R(28, 18, 2, 1, '#2a2836');
  R(15, 21, 1, 1, '#5ab4ff'); R(26, 21, 1, 1, '#5ab4ff');
  // il vassoio d'acciaio con la piramide di empanadas
  R(2, 21, 11, 1, '#c8ced8'); R(2, 21, 2, 1, '#eef2f6');
  empanada(2, 19); empanada(6, 19); empanada(10, 19); empanada(4, 17); empanada(8, 17); empanada(6, 15);
  contorna(x, 48, 32, nuovi);
  // il vapore che sale dall'olio (senza contorno)
  x.fillStyle = 'rgba(244,246,252,0.85)';
  for (const [i, j] of fumo ? [[18, 15], [19, 13], [23, 14], [24, 12], [20, 11]] : [[19, 15], [18, 13], [24, 15], [23, 13], [19, 11], [24, 11]]) x.fillRect(i, j, 1, 1);
}
function conCarretto(donna, fumo) {
  const c = document.createElement('canvas'); c.width = FRAME_EMPANADAS.w; c.height = FRAME_EMPANADAS.h;
  const x = c.getContext('2d');
  x.drawImage(donna, FRAME_EMPANADAS.centro - 16, 0);
  carrettoEmpanadas(x, fumo);
  return c;
}

/* ════════════════════════════════════════════════════════════════
   PAULI, la padrona del Wellness center: enorme (28 px, Vito ne fa 21), spalle larghe, braccia e gambe grosse,
   il top verde slime, i leggings neri con la riga verde, le scarpe nere e verdi, la coda alta, i polsini verdi.
   Il rig di Vito è troppo esile per lei: si dipinge a volumi su una tela sua (40×40), già girata a sinistra e di
   tre quarti, per far vedere i muscoli. Il corpo e la testa sono stampati a mano; le braccia sono volumi tondi
   (deltoide, braccio col bicipite, avambraccio, pugno) che cambiano con la posa.
   La luce è quella di Vito: una normale stimata dalla sagoma, il sole dall'alto a sinistra, 4 toni per materiale;
   i pezzi davanti hanno l'orlo anche contro quelli dietro e ci fanno ombra sopra; il contorno scuro tutto intorno.
   FRAME_PAULI: la tela, la riga dei piedi, la colonna del centro e, nella posa solleva, dove stanno i pugni
   (mani.sinistra, mani.destra: il centro di ciascuno) e il punto sopra i pugni, a metà, dove poggia Vito sollevato
   come un bilanciere (mani.vito nella tela; mani.dx, mani.dy lo stesso punto rispetto a centro e piedi).
════════════════════════════════════════════════════════════════ */
const PW = 40, PH = 40;
const RAMPE_PAULI = {
  pelle:    ['#6a3832', '#9c5c3e', '#c88a5c', '#eeb886'],
  top:      ['#18663c', '#36ac2e', '#7cff3a', '#d0ff8a'],
  leggings: ['#181524', '#252136', '#353048', '#544d6c'],
  capelli:  ['#110a0e', '#211318', '#36211e', '#5a3a2c'],
  scarpa:   ['#0f0e16', '#1a1824', '#28253a', '#3e3a54'],
};
/* le lettere: [materiale, spinta di tono] oppure un colore fisso (la riga verde, la suola, occhi, bocca, denti) */
const LETTERE_PAULI = {
  p: ['pelle', 0], P: ['pelle', 1], q: ['pelle', -1], g: ['top', 0], G: ['top', 1], v: ['top', -1],
  n: ['leggings', 0], N: ['leggings', 1], u: ['leggings', -1], h: ['capelli', 0], H: ['capelli', 1], k: ['scarpa', 0],
  x: '#7cff3a', w: '#e8e4da', e: '#1b1426', b: '#2a1418', m: '#7a2430', t: '#f6eee0', K: CONTORNO,
};
/* il corpo dal collo alle scarpe: [riga, colonna di partenza, pixel] (i addominali sotto il top, la riga verde sui leggings) */
const CORPO_PAULI = [
  [17, 17, 'pppppp'],
  [18, 14, 'PPpppppppppq'],
  [19, 13, 'PpGGGggggggvqq'],
  [20, 13, 'pGGgggggggggvq'],
  [21, 13, 'pGggggvggggvvq'],
  [22, 14, 'nnnnnnnnnnnn'],
  [23, 15, 'ppPPqPPpqq'],
  [24, 15, 'pqqqqqqpqq'],
  [25, 15, 'ppPPqPPpqq'],
  [26, 14, 'GGggggggggvv'],
  [27, 13, 'vNNnnnnnnnnnuv'],
  [28, 13, 'vNnnnnnnnnnnuv'],
  [29, 13, 'vNnnnu..Nnnnuv'],
  [30, 13, 'vNnnnu..Nnnnuv'],
  [31, 13, 'vNnnnu..Nnnnuv'],
  [32, 13, 'vNnnu....Nnnuv'],
  [33, 13, 'vNnnu....Nnnuv'],
  [34, 13, 'vNnnnu..Nnnnuv'],
  [35, 13, 'vNnnu....Nnnuv'],
];
const SCARPE_PAULI = [[36, 13, 'kxxkk....kxxkk'], [37, 11, 'kkkxkkk...kkxkkk'], [38, 11, 'wwwwwww...wwwwww']];
const PUNTE_PAULI = [[35, 15, 'kkk......kkk'], [36, 13, 'kxxkkw...kxxkkw'], [37, 11, 'kkkkkww..kkkkkww'], [38, 11, 'wwwww....wwwww']];   // i talloni alzati, la suola in diagonale
/* la testa di tre quarti (la faccia a sinistra, l'orecchio, i capelli tirati indietro); le facce cambiano le righe 13-17 */
const TESTA_PAULI = [[11, 18, 'hHHhh'], [12, 17, 'hHHhhhh'], [13, 16, 'pbpbphhh'], [14, 16, 'pepepqhh'], [15, 16, 'pppppqh'], [16, 16, 'pmmpqq'], [17, 17, 'ppqq']];
const FACCE_PAULI = {
  fiera:  [],
  ghigno: [[16, 16, 'pttpqq']],
  grida:  [[16, 16, 'pmmpqq'], [17, 17, 'mmqq']],
  sforzo: [[13, 16, 'pbbbphhh'], [16, 16, 'pttpqq']],
  su:     [[13, 16, 'pepephhh'], [14, 16, 'ppppPqhh'], [16, 16, 'ppmpqq']],
};
const CODA_PAULI = [[22, 10], [23.5, 8], [25.5, 7.5], [27, 9], [27.6, 11.5], [27.2, 14]];   // la coda alta che ricade dietro
function telaPauli() { return { c: new Array(PW * PH).fill(null), l: new Int8Array(PW * PH).fill(-1), s: 0 }; }
function mettiP(t, i, j, m) { i = Math.round(i); j = Math.round(j); if (i >= 0 && j >= 0 && i < PW && j < PH) { t.c[j * PW + i] = m; t.l[j * PW + i] = t.s; } }
const stampaP = (t, righe, dy = 0) => { for (const [j, i0, s] of righe) for (let i = 0; i < s.length; i++) if (s[i] !== '.') mettiP(t, i0 + i, j + dy, s[i]); };
/* un volume tondo da a a b, col raggio che va da r1 a r2 (m può dipendere da u, 0 in a … 1 in b) */
function volume(t, a, b, r1, r2, m) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-6, R = Math.max(r1, r2);
  for (let j = Math.floor(Math.min(a[1], b[1]) - R); j <= Math.ceil(Math.max(a[1], b[1]) + R); j++)
    for (let i = Math.floor(Math.min(a[0], b[0]) - R); i <= Math.ceil(Math.max(a[0], b[0]) + R); i++) {
      const u = Math.max(0, Math.min(1, ((i - a[0]) * dx + (j - a[1]) * dy) / L2));
      if (Math.hypot(i - a[0] - dx * u, j - a[1] - dy * u) <= r1 + (r2 - r1) * u) mettiP(t, i, j, typeof m === 'function' ? m(u) : m);
    }
}
/* il pugno (o la mano) in fondo al braccio */
const pugnoPauli = ({ E, W }) => { const l = Math.hypot(W[0] - E[0], W[1] - E[1]) || 1, d = [(W[0] - E[0]) / l, (W[1] - E[1]) / l]; return { d, M: [W[0] + d[0] * 1.3, W[1] + d[1] * 1.3] }; };
function braccioPauli(t, b) {
  const { S, E, W, bic = 2, mano = 'pugno' } = b, vx = E[0] - S[0], vy = E[1] - S[1];
  volume(t, S, E, 2.3, 1.9, 'p');                                              // il braccio
  volume(t, S, S, 2.6, 2.6, 'p');                                              // il deltoide
  if (bic) {                                                                   // il bicipite, gonfio dal lato dell'avambraccio
    let nx = -vy, ny = vx; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    if (nx * (W[0] - E[0]) + ny * (W[1] - E[1]) < 0) { nx = -nx; ny = -ny; }
    const c = [S[0] + vx * 0.55 + nx * 1.2, S[1] + vy * 0.55 + ny * 1.2];
    volume(t, c, c, bic, bic, 'p');
  }
  volume(t, E, W, 1.9, 1.5, (u) => (u > 0.68 ? 'g' : 'p'));                  // l'avambraccio col polsino verde
  const { d, M } = pugnoPauli(b);
  if (mano === 'aperta') { volume(t, [W[0] + d[0], W[1] + d[1]], [W[0] + d[0] * 3, W[1] + d[1] * 3], 1.4, 1.0, 'p'); return; }
  volume(t, M, M, 1.5, 1.5, 'p');
  if (mano === 'indice') volume(t, [M[0] + d[0] * 1.6, M[1] + d[1] * 1.6], [M[0] + d[0] * 3.4, M[1] + d[1] * 3.4], 0.5, 0.5, 'p');   // l'indice che punta
}
function dipingiPauli(t) {
  const c = document.createElement('canvas'); c.width = PW; c.height = PH;
  const x = c.getContext('2d'), img = x.createImageData(PW, PH), d = img.data;
  const SOLE = [-0.55, -0.6, 0.58], pieno = (i, j) => i >= 0 && j >= 0 && i < PW && j < PH && t.c[j * PW + i] !== null;
  const metti = (i, j, h) => d.set([...hex(h), 255], (j * PW + i) * 4);
  for (let j = 0; j < PH; j++) for (let i = 0; i < PW; i++) {
    const nome = t.c[j * PW + i]; if (nome === null) continue;
    const L = LETTERE_PAULI[nome];
    if (typeof L === 'string') { metti(i, j, L); continue; }
    // la normale: verso dove c'è aria (fino a 2 px); un pezzo davanti ha il bordo anche contro quelli dietro
    const st = t.l[j * PW + i]; let ax = 0, ay = 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      if (!dx && !dy) continue;
      const aria = !pieno(i + dx, j + dy) ? 1 : t.l[(j + dy) * PW + i + dx] < st ? 0.6 : 0;
      if (aria) { const w = aria / (dx * dx + dy * dy); ax += dx * w; ay += dy * w; }
    }
    const nl = Math.hypot(ax * 0.9, ay * 0.9, 1), luce = Math.max(0, (ax * 0.9 * SOLE[0] + ay * 0.9 * SOLE[1] + SOLE[2]) / nl);
    let tn = Math.round((0.25 + 0.85 * luce) * 3) + L[1];
    if (pieno(i - 1, j - 1) && t.l[(j - 1) * PW + i - 1] > st) tn -= 1;       // l'ombra del pezzo davanti
    if (L[0] === 'pelle') tn = Math.max(1, tn);                                // la pelle non va mai nel buio
    if (!pieno(i - 1, j) || !pieno(i, j - 1)) tn += 1;                          // l'orlo verso il sole
    metti(i, j, RAMPE_PAULI[L[0]][Math.max(0, Math.min(3, tn))]);
  }
  for (let j = 0; j < PH; j++) for (let i = 0; i < PW; i++)
    if (!pieno(i, j) && (pieno(i - 1, j) || pieno(i + 1, j) || pieno(i, j - 1) || pieno(i, j + 1))) metti(i, j, CONTORNO);
  x.putImageData(img, 0, 0);
  return c;
}
/* le pose: le braccia (lontano = quello a sinistra, dietro il busto; vicino = quello a destra, davanti) e la faccia */
const POSE_PAULI = {
  flex: [
    { faccia: 'fiera', lontano: { S: [13, 20], E: [7, 19], W: [9, 13], bic: 2.8 }, vicino: { S: [27, 20], E: [33, 20], W: [34, 15], bic: 2.0 } },
    { faccia: 'ghigno', lontano: { S: [13, 20], E: [7, 20], W: [6, 15], bic: 2.0 }, vicino: { S: [27, 20], E: [33, 19], W: [31, 13], bic: 2.8 } },
  ],
  fa: { faccia: 'grida', lontano: { S: [13, 20], E: [9, 20], W: [5, 18], bic: 1.9, mano: 'indice' }, vicino: { S: [27, 20], E: [31, 24], W: [27, 26], bic: 1.8 } },
  solleva: { faccia: 'sforzo', lontano: { S: [13, 19], E: [12, 14], W: [12, 9], bic: 1.6 }, vicino: { S: [27, 19], E: [28, 14], W: [28, 9], bic: 1.6 } },
  lancia: { faccia: 'su', punte: true, lontano: { S: [13, 18], E: [10, 13], W: [7, 8], bic: 1.2, mano: 'aperta' }, vicino: { S: [27, 18], E: [26, 12], W: [24, 7], bic: 1.2, mano: 'aperta' } },
};
function pauli(posa) {
  const t = telaPauli();
  t.s = 0; braccioPauli(t, posa.lontano);
  const su = posa.punte ? -1 : 0;                                              // sulle punte tutto il corpo sale di un pixel
  const coda = CODA_PAULI.map(([i, j]) => [i, j + su]);
  t.s = 1; for (let i = 0; i < coda.length - 1; i++) volume(t, coda[i], coda[i + 1], 1.5 - i * 0.12, 1.5 - (i + 1) * 0.12, i < 2 ? 'H' : 'h');
  mettiP(t, 21, 10 + su, 'x'); mettiP(t, 22, 10 + su, 'x'); mettiP(t, 22, 9 + su, 'x');   // l'elastico verde
  t.s = 2; stampaP(t, CORPO_PAULI, su); stampaP(t, posa.punte ? PUNTE_PAULI : SCARPE_PAULI);
  t.s = 3; stampaP(t, TESTA_PAULI, su); stampaP(t, FACCE_PAULI[posa.faccia], su);
  t.s = 4; braccioPauli(t, posa.vicino);
  return dipingiPauli(t);
}
export const FRAME_PAULI = (() => {
  const a = pugnoPauli(POSE_PAULI.solleva.lontano).M.map(Math.round), b = pugnoPauli(POSE_PAULI.solleva.vicino).M.map(Math.round);
  const vito = [Math.round((a[0] + b[0]) / 2), Math.min(a[1], b[1]) - 2];
  return { w: PW, h: PH, piedi: 38, centro: 20, mani: { sinistra: a, destra: b, vito, dx: vito[0] - 20, dy: vito[1] - 38 } };
})();

/* ════════════════════════════════════════════════════════════════
   LIVELLO 4 (Las Palmas):
     silletera  la silletera anziana di Santa Elena: il sombrero aguadeño di paglia con la cinta nera, la crocchia grigia,
                la blusa bianca col ricamo rosso, la gonna lunga col bordo colorato, il bastone; sulla schiena la silleta
                di legno piena di fiori. Porge a Vito le alpargatas (il doppio salto)
════════════════════════════════════════════════════════════════ */
const SILLETERA = aspetto('#c89070', '#b0b0b8', '#f2eee4', '#3a3048', ['..hhh..', '.hhhhh.', 'hhhssss', 'hhhsses', 'hhhssss', 'hhhssss', '..sss..']);
const sombrero = ({ p, x0, y0 }) => {                                  // il sombrero aguadeño: l'ala larga, la cinta nera, la cupola
  for (let i = -2; i <= 8; i++) p(x0 + i, y0 + 1, i < 0 || i > 6 ? '#b89650' : '#e8d49a');
  p(x0 - 2, y0 + 2, '#8a6c34'); p(x0 + 8, y0 + 2, '#8a6c34');            // l'ala che scende un filo ai lati
  for (let i = 0; i <= 5; i++) { p(x0 + i, y0, '#2a2228'); p(x0 + i, y0 - 1, i < 1 ? '#c8a860' : '#ecdaa4'); }
  for (let i = 1; i <= 4; i++) p(x0 + i, y0 - 2, i < 2 ? '#c8a860' : '#f6e8b8');
};
const blusa = ({ p, S }) => { for (let i = -2; i <= 2; i++) p(S[0] + i, S[1] + 1, i % 2 ? '#d8303e' : '#3a8a4a'); };   // il ricamo sul collo
const gonna = ({ p, P }) => {                                          // la gonna lunga fino alle caviglie, col bordo a righe
  for (let j = P[1] - 1; j <= 28; j++) {
    const w = 2 + Math.floor((j - P[1] + 1) / 3);
    for (let i = -w; i <= w; i++) p(P[0] + i, j, j >= 27 ? (i % 2 ? '#e8b030' : '#c83a4a') : i === -w ? '#241a30' : i === w ? '#5a4470' : '#3e2e52');
  }
};
const bastone = ({ linea, W2 }) => linea([W2[0] + 1, W2[1] - 1], [W2[0] + 2, 29], '#6a4424');
const silleta = ({ dietro, S, P }) => {                                // la silleta sulla schiena: il telaio di legno pieno di fiori
  const x0 = S[0] - 8, x1 = S[0] - 2, y0 = S[1] - 9, y1 = P[1] + 3, FIORI = ['#ff3a6a', '#ffd84a', '#ffffff', '#ff8a2a', '#c84aff', '#ff5a3a'];
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
    const bordo = i === x0 || i === x1 || j === y1;
    if (bordo) dietro(i, j, '#7a5030');
    else if (j < y0 + 8) dietro(i, j, (i * 7 + j * 13) % 5 === 0 ? '#2a7a3a' : FIORI[(i * 3 + j * 5) % FIORI.length]);
    else dietro(i, j, (i + j) % 2 ? '#8a6038' : '#6a4426');
  }
  for (let j = y0 - 2; j < y0; j++) for (let i = x0 + 1; i < x1; i += 2) dietro(i, j, '#3a9a4a');                 // le foglie che sporgono in cima
};
const alpargateInMano = ({ R, p, W }) => { R(W[0], W[1] - 3, 4, 2, '#f6f2e8'); p(W[0] + 1, W[1] - 3, '#d8303e'); R(W[0], W[1] - 1, 5, 1, '#c89a52'); };
const vestiSilletera = (...extra) => con(blusa, gonna, sombrero, silleta, ...extra);

export const SPRITE_PERSONAGGI = {
  tintero: {
    fermo: [personaggio(TINTERO, tinteroPosa(20, 30, 40, 50), con(righe, gorra, termo(false))), personaggio(TINTERO, { ...tinteroPosa(20, 30, 40, 50), y: 2 }, con(righe, gorra, termo(false)))],
    fa: personaggio(TINTERO, tinteroPosa(70, 30, 55, 40), con(righe, gorra, termo(true))),
  },
  abuela: {
    fermo: [personaggio(ABUELA, tinteroPosa(45, 40, -6, 20), con(fiori, crocchia, annaffiatoio(false))), personaggio(ABUELA, tinteroPosa(55, 35, -6, 20), con(fiori, crocchia, annaffiatoio(true)))],
    fa: personaggio(ABUELA, tinteroPosa(80, 5, -6, 20), con(fiori, crocchia, annaffiatoio(false))),
  },
  sastre: {
    fermo: [personaggio(SASTRE, sastrePosa(8, 24, -10, 20), vestiSastre(), true), personaggio(SASTRE, sastrePosa(9, 26, -9, 22, 2), vestiSastre(), true)],
    fa: personaggio(SASTRE, sastrePosa(74, 12, 64, 18), vestiSastre(giacca), true),
  },
  radio: {
    fermo: [personaggio(HINCHA, sedutoRadio(4, 40, 40, 10, 50), con(sediaBianca, righeVerdi, gorraVerde, radiolina(true)), true),
            personaggio(HINCHA, sedutoRadio(9, 42, 38, 12, 50), con(sediaBianca, righeVerdi, gorraVerde, radiolina(true)), true)],
    fa: personaggio(HINCHA, sedutoRadio(0, 130, 0, -140, 0), con(alzaBraccio(false), sediaBianca, righeVerdi, gorraVerde, boccaAperta, radiolina(false), alzaBraccio(true)), true),
  },
  empanadas: {
    fermo: POSE_EMPANADERA.mescola.map((posa, i) => conCarretto(personaggio(EMPANADERA, posa, con(grembiule, panoleta, mestolo), true), i)),
    fa: conCarretto(personaggio(EMPANADERA, POSE_EMPANADERA.offre, con(grembiule, panoleta, empanadaInMano), true), 0),
  },
  silletera: {
    fermo: [personaggio(SILLETERA, { ...tinteroPosa(10, 30, 30, 20), lean: 7 }, vestiSilletera(bastone), true),
            personaggio(SILLETERA, { ...tinteroPosa(12, 28, 30, 20), lean: 7, y: 2 }, vestiSilletera(bastone), true)],
    fa: personaggio(SILLETERA, { ...tinteroPosa(78, 4, 30, 20), lean: 5 }, vestiSilletera(bastone, alpargateInMano), true),
  },
  pauli: {
    fermo: POSE_PAULI.flex.map(pauli),
    fa: pauli(POSE_PAULI.fa),
    solleva: pauli(POSE_PAULI.solleva),
    lancia: pauli(POSE_PAULI.lancia),
  },
};

/* ── il perro criollo: c caramello, C chiaro, w bianco, k scuro (naso, zampe), e occhio, t lingua ── */
const COLORI_PERRO = { c: '#c8843c', C: '#e8b070', w: '#f4ecdc', k: '#2a1a14', e: '#1a1010', t: '#e86070', d: '#9a5e28' };
function cuoci(righe) {
  const h = righe.length + 2, w = Math.max(...righe.map((r) => r.length)) + 2;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  const pieno = (i, j) => j >= 0 && j < righe.length && i >= 0 && !!COLORI_PERRO[righe[j][i]];
  for (let j = -1; j <= righe.length; j++) for (let i = -1; i <= w - 2; i++) {
    const col = pieno(i, j) ? COLORI_PERRO[righe[j][i]] : (pieno(i - 1, j) || pieno(i + 1, j) || pieno(i, j - 1) || pieno(i, j + 1)) ? CONTORNO : null;
    if (col) { x.fillStyle = col; x.fillRect(i + 1, j + 1, 1, 1); }
  }
  return c;
}
const PERRO = {
  dorme: ['.............', '.............', '.............', '....dcccc....', '..dcCCCCccce.', '.ccccccccccck', '..dcccccccc..'],
  seduto: [
    ['.......dc....', '......cCcc...', '......cCeCck.', 'c.....cCCwt..', '.c...ccCw....', '..c.ccCCw....', '..cccCCcw....', '...ccc.cc....', '...kk..kk....'],
    ['.......dc....', '......cCcc...', '......cCeCck.', '......cCCwt..', 'c....ccCw....', '.ccccccCCw...', '...ccCCcw....', '...ccc.cc....', '...kk..kk....'],
  ],
  trotto: [
    ['..........dc..', '.........cCcc.', 'c........cCeCk', '.c......ccCCw.', '..cccccccccw..', '..cCCCCCCcc...', '..ccwwwwccc...', '..c.c...c.c...', '..k.k...k.k...'],
    ['..........dc..', '.........cCcc.', '.c.......cCeCk', 'c.......ccCCw.', '.ccccccccccw..', '..cCCCCCCcc...', '..ccwwwwccc...', '...cc...cc....', '...kk...kk....'],
  ],
  abbaia: ['..........dc..', '.........cCcc.', 'c........cCeCk', '.c......ccCCwt', '..cccccccccwt.', '..cCCCCCCcc...', '..ccwwwwccc...', '..c.c...c.c...', '..k.k...k.k...'],
};
const due = (r) => { const c = cuoci(r); return { 1: c, '-1': specchia(c) }; };
export const SPRITE_PERRO = {
  dorme: due(PERRO.dorme), seduto: PERRO.seduto.map(due), trotto: PERRO.trotto.map(due), abbaia: due(PERRO.abbaia),
};
