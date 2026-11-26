/* ════════════════════════════════════════════════════════════════
   I MUSICANTI: i punti di ripresa del gioco. Tre per banda, sullo stesso rig di Vito, che si muovono a tempo
   (due pose: in battere e in levare), col loro strumento disegnato sopra.
     decembrina  la papayera di dicembre, in camicia bianca e rossa: tromba, tambora, bombardino
     pasillo     il trio di cuerdas col sombrero aguadeño, seduti sugli sgabelli: chitarra, tiple, bandola
     parranda    la parranda col sombrero vueltiao: fisarmonica, caja (seduto), guacharaca
   BANDE[stile] = [{ frame: [canvas, canvas], dx }]   (i piedi sulla riga 30 del canvas, il centro a 16)
════════════════════════════════════════════════════════════════ */
import { framePosa, scheletro, POSA_BASE } from './vito.js';
import { SEDUTO } from './passeggeri.js';

const CONTORNO = '#1b1426';
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const tono = (h, k) => '#' + hex(h).map((v) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0')).join('');
const rampa = (h) => [tono(h, 0.55), tono(h, 0.75), h, tono(h, 1.22)];
/* un aspetto: pelle, capelli, maglia, pantaloni (e i baffi, se ci sono) */
function aspetto(pelle, capelli, maglia, pantalone, baffi = null) {
  return {
    colori: { capelli, capelliLuce: tono(capelli, 1.4), pelle, pelleOmbra: tono(pelle, 0.8), barba: baffi || pelle, maglia, magliaOmbra: tono(maglia, 0.75),
              pantalone, pantaloneLuce: tono(pantalone, 1.25), pantaloneOmbra: tono(pantalone, 0.75) },
    rampe: { capelli: rampa(capelli), barba: rampa(baffi || pelle), maglia: rampa(maglia), pantalone: rampa(pantalone), pelle: rampa(pelle) },
    testa: baffi ? ['.hhhh..', 'hhhhhh.', 'hhhssss', 'hhhsses', 'hhhssss', 'hhsbbbs', '.hsssss'] : ['.hhhh..', 'hhhhhh.', 'hhhssss', 'hhhsses', 'hhhssss', 'hhhssss', '.hsss..'],
  };
}
// in piedi che suona: le braccia avanti; in levare si abbassa di un pixel
const IN_PIEDI_SUONA = { lean: 2, y: 1, anca: 4, ginocchio: 6, anca2: -3, ginocchio2: 8, piede: 2, piede2: 5 };
const levare = (p) => ({ ...p, y: (p.y || 0) + 1 });

function inTela(img) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').putImageData(img, 0, 0); return c; }
function specchia(c) { const s = document.createElement('canvas'); s.width = c.width; s.height = c.height; const x = s.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); return s; }
/* un musicista in una posa, con quel che gli si disegna sopra (cappello, strumento) e il contorno attorno al nuovo */
function musicista(pg, posa, sopra, guardaSinistra = false) {
  const c = inTela(framePosa(posa, { personaggio: pg, luce: 'sole' })), x = c.getContext('2d');
  const k = scheletro({ ...POSA_BASE, ...posa }), x0 = Math.round(k.H[0] - 3), y0 = Math.round(k.H[1] - 3.5);
  const nuovi = new Set(), p = (i, j, col) => { i = Math.round(i); j = Math.round(j); x.fillStyle = col; x.fillRect(i, j, 1, 1); nuovi.add(`${i},${j}`); };
  const linea = (a, b, col) => { const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) | 0; for (let i = 0; i <= n; i++) p(a[0] + (b[0] - a[0]) * i / (n || 1), a[1] + (b[1] - a[1]) * i / (n || 1), col); };
  const R = (i, j, w, h, col) => { for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) p(i + a, j + b, col); };
  sopra({ p, linea, R, k, x0, y0, P: k.P.map(Math.round), S: k.S.map(Math.round), W: k.b1.W.map(Math.round), W2: k.b2.W.map(Math.round) });
  const d = x.getImageData(0, 0, 32, 32).data, vuoto = (i, j) => i < 0 || j < 0 || i >= 32 || j >= 32 || d[(j * 32 + i) * 4 + 3] < 40;
  x.fillStyle = CONTORNO;
  for (const s of nuovi) { const [i, j] = s.split(',').map(Number); for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (vuoto(i + di, j + dj) && !nuovi.has(`${i + di},${j + dj}`)) x.fillRect(i + di, j + dj, 1, 1); }
  return guardaSinistra ? specchia(c) : c;
}

/* ── i cappelli ── */
function aguadeno({ p, x0, y0 }) {                                    // paglia chiara, il nastro nero, la tesa larga
  for (let i = 2; i <= 4; i++) p(x0 + i, y0 - 3, '#efe6cc');
  for (let j = -2; j <= -1; j++) for (let i = 1; i <= 5; i++) p(x0 + i, y0 + j, i === 1 ? '#cfc4a4' : '#efe6cc');
  for (let i = 1; i <= 5; i++) p(x0 + i, y0, '#1e1a18');
  for (let i = -2; i <= 8; i++) p(x0 + i, y0 + 1, i < 1 ? '#cfc4a4' : '#f8f2de');
}
function vueltiao({ p, x0, y0 }) {                                    // il sombrero vueltiao: le strisce nere e crema
  for (let i = 2; i <= 4; i++) p(x0 + i, y0 - 3, '#e8dcc0');
  for (let i = 1; i <= 5; i++) { p(x0 + i, y0 - 2, '#1e1a18'); p(x0 + i, y0 - 1, '#e8dcc0'); p(x0 + i, y0, '#1e1a18'); }
  for (let i = -3; i <= 9; i++) p(x0 + i, y0 + 1, Math.floor((i + 3) / 2) % 2 ? '#1e1a18' : '#e8dcc0');
}
const sgabello = ({ R, P }) => { R(P[0] - 3, P[1] + 1, 7, 1, '#8a5a34'); R(P[0] - 2, P[1] + 2, 1, 30 - P[1] - 2, '#5a3a22'); R(P[0] + 2, P[1] + 2, 1, 30 - P[1] - 2, '#5a3a22'); };

/* ── gli strumenti ── */
const ORO = '#e8b030', ORO_LUCE = '#ffe08a', ORO_OMBRA = '#a87818';
function tromba(alza) {
  return ({ p, R, x0, y0 }) => {
    const y = y0 + 5 - alza;
    for (let i = 6; i <= 12; i++) p(x0 + i, y, ORO);
    p(x0 + 9, y - 1, ORO_OMBRA); p(x0 + 10, y - 1, ORO_OMBRA);                // i pistoni
    R(x0 + 12, y - 1, 2, 3, ORO); p(x0 + 13, y - 1, ORO_LUCE);                   // la campana
  };
}
function tambora(su) {
  return ({ p, R, P, linea, W, W2 }) => {
    R(P[0] + 1, P[1] - 4, 9, 7, '#b8262a'); R(P[0] + 1, P[1] - 4, 9, 1, '#f0e8d8'); R(P[0] + 1, P[1] + 2, 9, 1, '#f0e8d8');
    for (let i = 0; i < 9; i += 2) { p(P[0] + 1 + i, P[1] - 2, '#e8c890'); p(P[0] + 2 + i, P[1], '#e8c890'); }   // le corde a zigzag
    linea(W, [W[0] + 3, W[1] - (su ? 5 : 1)], '#d8c8a0'); linea(W2, [W2[0] + 3, W2[1] - (su ? 1 : 5)], '#d8c8a0');   // le bacchette, a turno
  };
}
function bombardino() {
  return ({ p, R, S, linea, x0, y0 }) => {
    R(S[0] + 1, S[1] + 1, 5, 9, ORO); R(S[0] + 1, S[1] + 1, 1, 9, ORO_LUCE); R(S[0] + 5, S[1] + 1, 1, 9, ORO_OMBRA);
    R(S[0] + 2, S[1] - 3, 6, 3, ORO); R(S[0] + 2, S[1] - 3, 6, 1, ORO_LUCE); p(S[0] + 4, S[1] - 2, '#5a3a10');   // la campana in su
    linea([S[0] + 1, S[1] + 2], [x0 + 5, y0 + 5], ORO_OMBRA);                   // il bocchino
  };
}
function chitarra(legno, piccola = false, pera = false) {
  return ({ p, R, P, linea }) => {
    const w = piccola ? 6 : 8, h = piccola ? 5 : 6, bx = P[0] + 1, by = P[1] - h;
    for (let j = 0; j < h; j++) { const rientra = pera ? Math.max(0, 2 - j) : (j === 0 || j === h - 1 ? 1 : 0); R(bx + rientra, by + j, w - rientra * 2 + (pera && j < 2 ? 1 : 0), 1, legno); }
    R(bx, by + 1, 1, h - 2, tono(legno, 0.7));
    p(bx + Math.floor(w / 2), by + Math.floor(h / 2), '#2a1a10');                // la buca
    linea([bx + w, by + 1], [bx + w + (piccola ? 5 : 7), by - (piccola ? 3 : 4)], '#4a2a14');   // il manico, avanti e in su
    p(bx + w + (piccola ? 6 : 8), by - (piccola ? 4 : 5), '#2a1a10');
  };
}
function fisarmonica(stretta) {
  return ({ R, S, p }) => {
    const x = S[0] - 1, y = S[1] + 1, w = stretta ? 7 : 8;
    R(x, y, 2, 8, '#b0202e'); R(x, y, 1, 8, '#d84050');                        // il lato dei bassi, rosso
    for (let i = 2; i < w - 2; i++) R(x + i, y, 1, 8, i % 2 ? '#2a2030' : '#f0e8e0');   // il mantice
    R(x + w - 2, y, 2, 8, '#f4f0e8'); for (let j = 1; j < 8; j += 2) p(x + w - 1, y + j, '#2a2030');   // la tastiera
  };
}
function caja() {
  return ({ R, P }) => { R(P[0] + 4, P[1] - 2, 6, 7, '#c08040'); R(P[0] + 4, P[1] - 2, 6, 1, '#f0e0c0'); R(P[0] + 4, P[1] + 4, 6, 1, '#7a4a20'); R(P[0] + 9, P[1] - 1, 1, 5, '#8a5a2a'); };
}
function guacharaca(giu) {
  return ({ p, linea, S, W }) => {
    const a = [S[0] - 3, S[1] + 9], b = [S[0] + 8, S[1] + 1];
    linea(a, b, '#8a5a2a'); for (let i = 1; i < 10; i += 2) p(a[0] + (b[0] - a[0]) * i / 10, a[1] + (b[1] - a[1]) * i / 10 - 1, '#c89050');   // le righe
    linea(W, [W[0] + 2, W[1] + (giu ? 3 : -2)], '#c8c8d0');                     // la forchetta che gratta
  };
}

/* ── le tre bande ── */
const due = (pg, posa, posa2, sopra1, sopra2, sx = false) => [musicista(pg, posa, sopra1, sx), musicista(pg, posa2, sopra2, sx)];
const con = (...f) => (a) => f.forEach((g) => g(a));
export const BANDE = {
  decembrina: [
    { dx: -15, frame: due(aspetto('#c88a68', '#2a1a14', '#f2eee4', '#2c2a34', '#1e1410'), { ...IN_PIEDI_SUONA, spalla: 62, gomito: 66, spalla2: 50, gomito2: 70 }, levare({ ...IN_PIEDI_SUONA, spalla: 66, gomito: 60, spalla2: 54, gomito2: 66 }), tromba(0), tromba(1)) },
    { dx: 0, frame: due(aspetto('#9a6448', '#141018', '#c8282e', '#2c2a34'), { ...IN_PIEDI_SUONA, spalla: 30, gomito: 70, spalla2: 20, gomito2: 60 }, levare({ ...IN_PIEDI_SUONA, spalla: 25, gomito: 40, spalla2: 30, gomito2: 80 }), tambora(true), tambora(false)) },
    { dx: 15, frame: due(aspetto('#e0a888', '#5a3a24', '#f2eee4', '#3a3248'), { ...IN_PIEDI_SUONA, spalla: 40, gomito: 70, spalla2: 30, gomito2: 80 }, levare({ ...IN_PIEDI_SUONA, spalla: 40, gomito: 70, spalla2: 30, gomito2: 80 }), bombardino(), bombardino(), true) },
  ],
  pasillo: [
    { dx: -15, frame: due(aspetto('#c48a66', '#2a1c16', '#f2eee2', '#3e3a44', '#e8e4dc'), { ...SEDUTO, spalla: 45, gomito: 40, spalla2: 70, gomito2: 20 }, { ...SEDUTO, spalla: 40, gomito: 30, spalla2: 70, gomito2: 20 }, con(sgabello, chitarra('#c07030'), aguadeno), con(sgabello, chitarra('#c07030'), aguadeno)) },
    { dx: 0, frame: due(aspetto('#9e6a4e', '#1e1410', '#e8e0c8', '#4a3a30', '#1e1410'), { ...SEDUTO, spalla: 45, gomito: 45, spalla2: 70, gomito2: 15 }, { ...SEDUTO, spalla: 50, gomito: 35, spalla2: 70, gomito2: 15 }, con(sgabello, chitarra('#d8a050', true), aguadeno), con(sgabello, chitarra('#d8a050', true), aguadeno)) },
    { dx: 15, frame: due(aspetto('#d8a080', '#c8c8c8', '#f2eee2', '#2c2a32', '#d0d0d0'), { ...SEDUTO, spalla: 45, gomito: 40, spalla2: 70, gomito2: 20 }, { ...SEDUTO, spalla: 42, gomito: 46, spalla2: 70, gomito2: 20 }, con(sgabello, chitarra('#b05828', true, true), aguadeno), con(sgabello, chitarra('#b05828', true, true), aguadeno), true) },
  ],
  parranda: [
    { dx: -15, frame: due(aspetto('#8a5a40', '#141018', '#f4f0e8', '#2a2a34'), { ...IN_PIEDI_SUONA, spalla: 40, gomito: 60, spalla2: 30, gomito2: 60 }, levare({ ...IN_PIEDI_SUONA, spalla: 44, gomito: 56, spalla2: 34, gomito2: 56 }), con(fisarmonica(false), vueltiao), con(fisarmonica(true), vueltiao)) },
    { dx: 0, frame: due(aspetto('#6a4430', '#141018', '#e8c040', '#2a2a34'), { ...SEDUTO, spalla: 30, gomito: 50, spalla2: 20, gomito2: 50 }, { ...SEDUTO, spalla: 40, gomito: 30, spalla2: 25, gomito2: 40 }, con(sgabello, caja(), vueltiao), con(sgabello, caja(), vueltiao)) },
    { dx: 15, frame: due(aspetto('#b07a58', '#2a1a14', '#3a8ad0', '#2a2a34', '#2a1a14'), { ...IN_PIEDI_SUONA, spalla: 30, gomito: 60, spalla2: 40, gomito2: 70 }, levare({ ...IN_PIEDI_SUONA, spalla: 34, gomito: 50, spalla2: 40, gomito2: 70 }), con(guacharaca(false), vueltiao), con(guacharaca(true), vueltiao), true) },
  ],
};
