/* ════════════════════════════════════════════════════════════════
   I MUSICANTI: i punti di ripresa del gioco. Tre per banda, sullo stesso rig di Vito, che si muovono a tempo
   (due pose: in battere e in levare), col loro strumento disegnato sopra.
     decembrina  la papayera di dicembre, in camicia bianca e rossa: tromba, tambora, bombardino
     pasillo     il trio di cuerdas col sombrero aguadeño, seduti sugli sgabelli: chitarra, tiple, bandola
     parranda    la parranda col sombrero vueltiao: fisarmonica, caja (seduto), guacharaca
   e quelle del livello 2:
     salsa       in guayabera dai colori accesi: congas (in piedi dietro, con la boina), tromba (col sombrero chiaro), bongó (seduto)
     tango       il cantante in abito scuro e sombrero de ala con la mano alzata, il bandoneón sulle ginocchia, la chitarra
     carrilera   chitarra (camicia a quadri, sombrero de paño), il cantante con le maracas (camicia di jeans, aguadeño), il requinto (baffi)
   e quelle del livello 3:
     vallenato   fuori dalla tienda: l'acordeón (guayabera bianca, vueltiao), la caja (seduto su una canasta di birra, la boina), la guacharaca (canta, sombrero de paño chiaro)
     bambuco     il trío fuori dall'estadero, seduti: la chitarra (camicia granata, sombrero de paño), il tiple (camicia bianca, aguadeño), la bandola (camicia blu, la boina)
     chirimia    la chirimía in piedi, in camicia bianca col pañuelo rosso: il clarinetto, il redoblante a tracolla, il bombardino
   e quelle del livello 4:
     trova       la trova paisa al mirador: due trovadores in piedi uno di fronte all'altro, col sombrero aguadeño e la ruana
                 sulla spalla, che si alternano (uno canta con la mano alzata, l'altro ascolta), e in mezzo la chitarra seduta
     parrandera  la parranda della fonda: la fisarmonica (la ruana rossa), la chitarra seduta sulla panca, la guacharaca che canta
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
  const img = framePosa(posa, { personaggio: pg, luce: 'sole' });
  if (pg.quadri) quadretti(img, pg, posa);
  const c = inTela(img), x = c.getContext('2d');
  const k = scheletro({ ...POSA_BASE, ...posa }), x0 = Math.round(k.H[0] - 3), y0 = Math.round(k.H[1] - 3.5);
  const nuovi = new Set(), p = (i, j, col) => { i = Math.round(i); j = Math.round(j); x.fillStyle = col; x.fillRect(i, j, 1, 1); nuovi.add(`${i},${j}`); };
  const linea = (a, b, col) => { const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) | 0; for (let i = 0; i <= n; i++) p(a[0] + (b[0] - a[0]) * i / (n || 1), a[1] + (b[1] - a[1]) * i / (n || 1), col); };
  const R = (i, j, w, h, col) => { for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) p(i + a, j + b, col); };
  const mano = (q) => p(q[0], q[1], pg.colori.pelle);                    // una mano rimessa sopra lo strumento (quella che ci batte)
  sopra({ p, linea, R, k, x0, y0, mano, pg, P: k.P.map(Math.round), S: k.S.map(Math.round), W: k.b1.W.map(Math.round), W2: k.b2.W.map(Math.round) });
  const d = x.getImageData(0, 0, 32, 32).data, vuoto = (i, j) => i < 0 || j < 0 || i >= 32 || j >= 32 || d[(j * 32 + i) * 4 + 3] < 40;
  x.fillStyle = CONTORNO;
  for (const s of nuovi) { const [i, j] = s.split(',').map(Number); for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (vuoto(i + di, j + dj) && !nuovi.has(`${i + di},${j + dj}`)) x.fillRect(i + di, j + dj, 1, 1); }
  return guardaSinistra ? specchia(c) : c;
}

/* la camicia a quadri: si cuoce la stessa posa con la camicia di un verde segnaposto per sapere quali pixel sono camicia,
   e lì si passano le righe del colore dei quadri (una colonna e una riga ogni due; dove si incrociano, piene) */
function quadretti(img, pg, posa) {
  const V = '#00ff00', segno = { ...pg, colori: { ...pg.colori, maglia: V, magliaOmbra: V }, rampe: { ...pg.rampe, maglia: [V, V, V, V] } };
  const m = framePosa(posa, { personaggio: segno, luce: 'sole' }).data, d = img.data, q = hex(pg.quadri);
  for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) {
    const o = (j * 32 + i) * 4, righe = (i % 2 ? 0 : 1) + (j % 2 ? 0 : 1);
    if (!righe || !(m[o + 1] > 180 && m[o] < 120 && m[o + 2] < 120)) continue;
    const a = righe === 2 ? 0.8 : 0.45; for (let c = 0; c < 3; c++) d[o + c] = Math.round(d[o + c] * (1 - a) + q[c] * a);
  }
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
function fedora(feltro, nastro) {                                       // il sombrero de ala: la cupola con la piega in cima, il nastro, la tesa corta abbassata davanti
  return ({ p, x0, y0 }) => {
    const luce = tono(feltro, 1.45), ombra = tono(feltro, 0.6);
    p(x0 + 2, y0 - 3, luce); p(x0 + 3, y0 - 3, ombra); p(x0 + 4, y0 - 3, feltro);
    for (let i = 1; i <= 5; i++) p(x0 + i, y0 - 2, i < 3 ? luce : feltro);
    for (let i = 1; i <= 5; i++) p(x0 + i, y0 - 1, nastro);
    for (let i = -1; i <= 6; i++) p(x0 + i, y0, i < 2 ? luce : feltro);
    p(x0 + 7, y0 + 1, feltro);
  };
}
function coppola(stoffa) {                                              // la boina (gorra plana): bassa, tonda dietro, la visiera corta davanti
  return ({ p, x0, y0 }) => {
    const luce = tono(stoffa, 1.35), ombra = tono(stoffa, 0.65);
    for (let i = 1; i <= 5; i++) p(x0 + i, y0 - 1, i < 3 ? luce : stoffa);
    for (let i = 0; i <= 6; i++) p(x0 + i, y0, i === 0 ? ombra : stoffa);
    p(x0 + 6, y0 + 1, ombra); p(x0 + 7, y0 + 1, ombra);
  };
}
function pano(feltro, nastro) {                                         // il sombrero de paño, scuro: la cupola tonda, la tesa dritta (più stretta dell'aguadeño)
  return ({ p, x0, y0 }) => {
    const luce = tono(feltro, 1.5);
    for (let i = 2; i <= 4; i++) p(x0 + i, y0 - 3, i === 2 ? luce : feltro);
    for (let j = -2; j <= -1; j++) for (let i = 1; i <= 5; i++) p(x0 + i, y0 + j, i === 1 ? luce : feltro);
    for (let i = 1; i <= 5; i++) p(x0 + i, y0, nastro);
    for (let i = -1; i <= 7; i++) p(x0 + i, y0 + 1, i < 1 ? luce : feltro);
  };
}
/* la guayabera: la piega davanti e la camicia fuori dai pantaloni */
const guayabera = ({ p, linea, P, S, pg }) => {
  const piega = tono(pg.colori.maglia, 1.3);
  linea([S[0] + 1, S[1] + 1], [P[0] + 1, P[1] - 1], piega);
  for (let i = -2; i <= 1; i++) p(P[0] + i, P[1] + 1, i < -1 ? pg.colori.magliaOmbra : pg.colori.maglia);
};
/* l'abito scuro: lo sparato bianco della camicia e la cravatta (si vedono se il braccio vicino non ci passa davanti) */
const abito = (cravatta) => ({ p, S }) => { p(S[0] + 2, S[1], '#f0ece4'); p(S[0] + 2, S[1] + 1, '#f0ece4'); p(S[0] + 1, S[1], '#f0ece4'); p(S[0] + 1, S[1] + 1, cravatta); p(S[0] + 1, S[1] + 2, cravatta); };
/* la bocca aperta di chi canta */
const canta = ({ p, x0, y0 }) => p(x0 + 6, y0 + 5, '#5a1a20');
/* la canasta di plastica rossa della birra, per sedersi (fuori dalla tienda) */
const canasta = ({ R, P }) => { R(P[0] - 4, P[1] + 1, 9, 30 - P[1] - 1, '#c8282e'); R(P[0] - 4, P[1] + 1, 9, 1, '#e85a50'); for (let j = P[1] + 3; j < 30; j += 2) R(P[0] - 3, j, 7, 1, '#8a1a1e'); };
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

const LEGNO = '#b4682e', LEGNO_LUCE = '#dc9450', LEGNO_OMBRA = '#7a4220', PELLE_TAMBURO = '#efe2c4', METALLO = '#c8ccd6', METALLO_OMBRA = '#868a98';
function congas() {                                                     // la conga e la tumbadora, alte fino a terra: doghe di legno, cerchi e tiranti di metallo; le mani a turno sulla pelle
  return ({ p, R, P, W, W2, mano }) => {
    const tamburo = (x, top) => {
      R(x, top, 4, 1, PELLE_TAMBURO); R(x, top + 1, 4, 1, METALLO);
      for (let j = top + 2; j <= 30; j++) {
        const r = j >= 29 ? 1 : 0;                                       // si stringe in fondo
        for (let i = r; i < 4 - r; i++) p(x + i, j, i === r ? LEGNO_LUCE : i === 3 - r ? LEGNO_OMBRA : LEGNO);
      }
      p(x, top + 3, METALLO); p(x + 3, top + 3, METALLO_OMBRA); R(x + 1, 27, 2, 1, METALLO_OMBRA);   // i tiranti e l'anello di sotto
    };
    tamburo(P[0] + 1, P[1] - 2); tamburo(P[0] + 5, P[1] - 1);
    mano(W); mano(W2);
  };
}
function bongo() {                                                      // i bongó tra le ginocchia: il macho piccolo e la hembra più larga
  return ({ R, p, P, W, W2, mano }) => {
    const [x, y] = P;
    R(x + 2, y - 2, 3, 1, PELLE_TAMBURO); R(x + 2, y - 1, 3, 1, METALLO); R(x + 2, y, 3, 2, LEGNO); p(x + 2, y, LEGNO_LUCE); R(x + 4, y, 1, 2, LEGNO_OMBRA);
    p(x + 5, y, METALLO_OMBRA);                                          // il ponte
    R(x + 6, y - 3, 4, 1, PELLE_TAMBURO); R(x + 6, y - 2, 4, 1, METALLO); R(x + 6, y - 1, 4, 3, LEGNO); p(x + 6, y - 1, LEGNO_LUCE); R(x + 9, y - 1, 1, 3, LEGNO_OMBRA);
    mano(W); mano(W2);
  };
}
function bandoneon(aperto) {                                            // il bandoneón sulle ginocchia: due casse quadre nere col filo di madreperla e i bottoni, il mantice a pieghe che si apre e si chiude
  return ({ R, p, P, W, mano }) => {
    const y = P[1] - 6, m = aperto ? 5 : 3, x = P[0] - 4;
    const cassa = (cx, filo) => { R(cx, y, 3, 6, '#221c26'); R(cx, y, 3, 1, '#5a5064'); R(cx + filo, y + 1, 1, 5, '#b8b0c4'); p(cx + 1, y + 2, '#efe8dc'); p(cx + 1, y + 4, '#efe8dc'); };
    cassa(x, 0);
    for (let i = 0; i < m; i++) {                                        // le pieghe: le creste col bordo chiaro in cima e in fondo, le valli più scure e più basse
      if (i % 2) R(x + 3 + i, y + 1, 1, 4, '#16121a'); else { R(x + 3 + i, y, 1, 6, '#3e3848'); p(x + 3 + i, y, '#e0d8c8'); p(x + 3 + i, y + 5, '#b8b0a4'); }
    }
    cassa(x + 3 + m, 2);
    mano(W);                                                             // la mano di là resta dietro la cassa
  };
}
function maracas(vicinaSu) {                                            // le maracas, una per mano, che vanno su e giù a turno
  return ({ p, R, linea, W, W2, mano }) => {
    for (const [w, su, col] of [[W2, !vicinaSu, '#3a9a52'], [W, vicinaSu, '#e0542a']]) {
      const c = [w[0] + 1, w[1] - 3];
      linea([w[0], w[1] - 1], [c[0], c[1] + 1], '#6a4020');                     // il manico
      R(c[0] - 1, c[1] - 2, 3, 3, col); p(c[0] - 1, c[1] - 2, tono(col, 1.45)); p(c[0] + 1, c[1], tono(col, 0.7));   // la zucca
      mano(w);
    }
  };
}
/* il clarinetto: il tubo nero dalla bocca giù in avanti, le chiavi d'argento, la campana; le dita sopra */
function clarinete(su) {
  return ({ p, linea, x0, y0, W, W2, mano }) => {
    const a = [x0 + 6, y0 + 6], b = [x0 + 10, y0 + 15 + (su ? 0 : 1)];
    linea(a, b, '#1a1418'); for (let k = 2; k < 8; k += 2) p(a[0] + (b[0] - a[0]) * k / 9, a[1] + (b[1] - a[1]) * k / 9, '#c8ccd6');
    p(b[0], b[1] + 1, '#2a2430'); p(b[0] + 1, b[1] + 1, '#2a2430'); p(b[0] - 1, b[1] + 1, '#2a2430');
    mano(W); mano(W2);
  };
}
/* il redoblante a tracolla, sul fianco: la pelle bianca, il fusto rosso coi tiranti; le bacchette a turno */
function redoblante(su) {
  return ({ R, p, P, linea, W, W2 }) => {
    R(P[0] + 1, P[1] - 4, 8, 5, '#c8282e'); R(P[0] + 1, P[1] - 5, 8, 1, '#f4f0ea'); R(P[0] + 1, P[1], 8, 1, '#e8e4dc');
    for (let i = 1; i < 8; i += 2) p(P[0] + 1 + i, P[1] - 3, '#e8c890');
    linea(W, [W[0] + 3, W[1] - (su ? 5 : 1)], '#d8c8a0'); linea(W2, [W2[0] + 3, W2[1] - (su ? 1 : 5)], '#d8c8a0');
  };
}
/* il pañuelo rosso al collo */
const panuelo = ({ R, k }) => { const c = k.N || k.S; if (!c) return; R(Math.round(c[0]) - 1, Math.round(c[1]) - 1, 3, 2, '#d8302a'); };
/* la mano aperta, alzata verso chi ascolta */
const manoAlta = ({ p, W, pg }) => { p(W[0], W[1], pg.colori.pelle); p(W[0], W[1] - 1, pg.colori.pelle); };

/* la ruana sulla spalla (livello 4, la montagna fredda): il telo di lana a righe che scende dalla spalla di qua */
const ruana = (col, riga) => ({ R, S, p }) => { R(S[0] - 1, S[1], 4, 7, col); for (let j = 1; j < 7; j += 3) R(S[0] - 1, S[1] + j, 4, 1, riga); p(S[0] + 2, S[1] + 7, col); };

/* ── le bande ── */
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
  salsa: [
    { dx: -15, frame: due(aspetto('#7a4a34', '#141018', '#e8842a', '#2a2a34'), { ...IN_PIEDI_SUONA, lean: 6, spalla: 60, gomito: 0, spalla2: 30, gomito2: 120 }, levare({ ...IN_PIEDI_SUONA, lean: 6, spalla: 75, gomito: 60, spalla2: 10, gomito2: 100 }), con(guayabera, congas(), coppola('#b0a080')), con(guayabera, congas(), coppola('#b0a080'))) },
    { dx: 0, frame: due(aspetto('#c8906c', '#2a1a14', '#28b0b0', '#ece6da', '#1e1410'), { ...IN_PIEDI_SUONA, spalla: 62, gomito: 66, spalla2: 50, gomito2: 70 }, levare({ ...IN_PIEDI_SUONA, spalla: 66, gomito: 60, spalla2: 54, gomito2: 66 }), con(guayabera, tromba(0), fedora('#ece2c8', '#1e1a18')), con(guayabera, tromba(1), fedora('#ece2c8', '#1e1a18'))) },
    { dx: 15, frame: due(aspetto('#9a6448', '#141018', '#e8608a', '#2c2a34', '#141018'), { ...SEDUTO, spalla: 81, gomito: 0, spalla2: 40, gomito2: 116 }, { ...SEDUTO, spalla: 86, gomito: 30, spalla2: 50, gomito2: 60 }, con(sgabello, guayabera, bongo()), con(sgabello, guayabera, bongo()), true) },
  ],
  tango: [
    { dx: -15, frame: due(aspetto('#e0b090', '#1a1418', '#3a3848', '#2e2c38'), { ...IN_PIEDI_SUONA, lean: 0, spalla: 130, gomito: -20, spalla2: 20, gomito2: 90 }, levare({ ...IN_PIEDI_SUONA, lean: 0, spalla: 95, gomito: 0, spalla2: 20, gomito2: 90 }), con(abito('#a01a2a'), canta, manoAlta, fedora('#2a2630', '#6a1a24')), con(abito('#a01a2a'), manoAlta, fedora('#2a2630', '#6a1a24'))) },
    { dx: 0, frame: due(aspetto('#d8a888', '#1a1418', '#4a4858', '#26242e'), { ...SEDUTO, spalla: 70, gomito: 15, spalla2: -20, gomito2: 110 }, { ...SEDUTO, spalla: 30, gomito: 80, spalla2: -20, gomito2: 110 }, con(sgabello, abito('#1a1418'), bandoneon(true)), con(sgabello, abito('#1a1418'), bandoneon(false))) },
    { dx: 15, frame: due(aspetto('#c48a66', '#2a1c16', '#ece8e0', '#2c2a32', '#1a1210'), { ...SEDUTO, spalla: 45, gomito: 40, spalla2: 70, gomito2: 20 }, { ...SEDUTO, spalla: 40, gomito: 30, spalla2: 70, gomito2: 20 }, con(sgabello, chitarra('#8a4a22')), con(sgabello, chitarra('#8a4a22')), true) },
  ],
  vallenato: [
    { dx: -15, frame: due(aspetto('#a87050', '#141018', '#f4f0e8', '#3a3a48', '#141018'), { ...IN_PIEDI_SUONA, spalla: 40, gomito: 60, spalla2: 30, gomito2: 60 }, levare({ ...IN_PIEDI_SUONA, spalla: 44, gomito: 56, spalla2: 34, gomito2: 56 }), con(guayabera, fisarmonica(false), vueltiao), con(guayabera, fisarmonica(true), vueltiao)) },
    { dx: 0, frame: due(aspetto('#7a4a34', '#141018', '#5aa8d8', '#2a2a34'), { ...SEDUTO, spalla: 30, gomito: 50, spalla2: 20, gomito2: 50 }, { ...SEDUTO, spalla: 40, gomito: 30, spalla2: 25, gomito2: 40 }, con(canasta, caja(), coppola('#3a3a42')), con(canasta, caja(), coppola('#3a3a42'))) },
    { dx: 15, frame: due(aspetto('#c88a68', '#2a1a14', '#e8c040', '#2a2a34', '#2a1a14'), { ...IN_PIEDI_SUONA, spalla: 30, gomito: 60, spalla2: 40, gomito2: 70 }, levare({ ...IN_PIEDI_SUONA, spalla: 34, gomito: 50, spalla2: 40, gomito2: 70 }), con(guacharaca(false), canta, pano('#e8e0c8', '#2a2a30')), con(guacharaca(true), pano('#e8e0c8', '#2a2a30')), true) },
  ],
  bambuco: [
    { dx: -15, frame: due(aspetto('#b07a58', '#2a1c16', '#8a2a3a', '#3e3a44', '#2a1c16'), { ...SEDUTO, spalla: 45, gomito: 40, spalla2: 70, gomito2: 20 }, { ...SEDUTO, spalla: 40, gomito: 30, spalla2: 70, gomito2: 20 }, con(sgabello, chitarra('#a86030'), pano('#4a3a2a', '#1a1410')), con(sgabello, chitarra('#a86030'), pano('#4a3a2a', '#1a1410'))) },
    { dx: 0, frame: due(aspetto('#9e6a4e', '#1e1410', '#f2eee2', '#4a3a30', '#1e1410'), { ...SEDUTO, spalla: 45, gomito: 45, spalla2: 70, gomito2: 15 }, { ...SEDUTO, spalla: 50, gomito: 35, spalla2: 70, gomito2: 15 }, con(sgabello, chitarra('#d8a050', true), aguadeno), con(sgabello, chitarra('#d8a050', true), aguadeno)) },
    { dx: 15, frame: due(aspetto('#d8a080', '#5a3a24', '#2a5a8a', '#2c2a32', '#5a3a24'), { ...SEDUTO, spalla: 45, gomito: 40, spalla2: 70, gomito2: 20 }, { ...SEDUTO, spalla: 42, gomito: 46, spalla2: 70, gomito2: 20 }, con(sgabello, chitarra('#b05828', true, true), coppola('#4a4038')), con(sgabello, chitarra('#b05828', true, true), coppola('#4a4038')), true) },
  ],
  chirimia: [
    { dx: -15, frame: due(aspetto('#a87050', '#141018', '#f4f0e8', '#2a2a34', '#141018'), { ...IN_PIEDI_SUONA, spalla: 30, gomito: 70, spalla2: 20, gomito2: 80 }, levare({ ...IN_PIEDI_SUONA, spalla: 34, gomito: 66, spalla2: 24, gomito2: 76 }), con(clarinete(true), panuelo), con(clarinete(false), panuelo)) },
    { dx: 0, frame: due(aspetto('#7a4a34', '#141018', '#f4f0e8', '#2a2a34'), { ...IN_PIEDI_SUONA, spalla: 30, gomito: 70, spalla2: 20, gomito2: 60 }, levare({ ...IN_PIEDI_SUONA, spalla: 25, gomito: 40, spalla2: 30, gomito2: 80 }), con(redoblante(true), panuelo, aguadeno), con(redoblante(false), panuelo, aguadeno)) },
    { dx: 15, frame: due(aspetto('#c88a68', '#2a1a14', '#f4f0e8', '#3a3248', '#2a1a14'), { ...IN_PIEDI_SUONA, spalla: 40, gomito: 70, spalla2: 30, gomito2: 80 }, levare({ ...IN_PIEDI_SUONA, spalla: 40, gomito: 70, spalla2: 30, gomito2: 80 }), con(bombardino(), panuelo), con(bombardino(), panuelo), true) },
  ],
  trova: [
    { dx: -15, frame: due(aspetto('#c88a68', '#2a1a14', '#f2eee4', '#3a3a48', '#2a1a14'), { ...IN_PIEDI_SUONA, lean: 0, spalla: 130, gomito: -20, spalla2: 20, gomito2: 60 }, levare({ ...IN_PIEDI_SUONA, lean: 0, spalla: 40, gomito: 20, spalla2: 20, gomito2: 60 }), con(ruana('#8a2a2a', '#e8d8b0'), canta, manoAlta, aguadeno), con(ruana('#8a2a2a', '#e8d8b0'), aguadeno)) },
    { dx: 0, frame: due(aspetto('#a87050', '#1e1410', '#3a6a9a', '#2e2c34', '#1e1410'), { ...SEDUTO, spalla: 45, gomito: 40, spalla2: 70, gomito2: 20 }, { ...SEDUTO, spalla: 40, gomito: 30, spalla2: 70, gomito2: 20 }, con(sgabello, chitarra('#c07030'), pano('#3a2a22', '#14100e')), con(sgabello, chitarra('#c07030'), pano('#3a2a22', '#14100e'))) },
    { dx: 15, frame: due(aspetto('#9a6448', '#5a5a5a', '#e8e0c8', '#3a3248', '#6a6a6a'), { ...IN_PIEDI_SUONA, lean: 0, spalla: 130, gomito: -20, spalla2: 20, gomito2: 60 }, levare({ ...IN_PIEDI_SUONA, lean: 0, spalla: 40, gomito: 20, spalla2: 20, gomito2: 60 }), con(ruana('#2a4a7a', '#e8d8b0'), canta, manoAlta, aguadeno), con(ruana('#2a4a7a', '#e8d8b0'), aguadeno), true) },
  ],
  parrandera: [
    { dx: -15, frame: due(aspetto('#b07a58', '#141018', '#f4f0e8', '#2a2a34', '#141018'), { ...IN_PIEDI_SUONA, spalla: 40, gomito: 60, spalla2: 30, gomito2: 60 }, levare({ ...IN_PIEDI_SUONA, spalla: 44, gomito: 56, spalla2: 34, gomito2: 56 }), con(ruana('#b8202a', '#f4e8c8'), fisarmonica(false), aguadeno), con(ruana('#b8202a', '#f4e8c8'), fisarmonica(true), aguadeno)) },
    { dx: 0, frame: due(aspetto('#8a5a40', '#2a1a14', '#5a8a3a', '#2e2c34', '#2a1a14'), { ...SEDUTO, spalla: 45, gomito: 40, spalla2: 70, gomito2: 20 }, { ...SEDUTO, spalla: 42, gomito: 46, spalla2: 70, gomito2: 20 }, con(sgabello, chitarra('#a86030'), coppola('#4a4038')), con(sgabello, chitarra('#a86030'), coppola('#4a4038'))) },
    { dx: 15, frame: due(aspetto('#d8a080', '#3a2618', '#e8a020', '#2a2a34', '#3a2618'), { ...IN_PIEDI_SUONA, spalla: 30, gomito: 60, spalla2: 40, gomito2: 70 }, levare({ ...IN_PIEDI_SUONA, spalla: 34, gomito: 50, spalla2: 40, gomito2: 70 }), con(guacharaca(false), canta, aguadeno), con(guacharaca(true), aguadeno), true) },
  ],
  carrilera: [
    { dx: -15, frame: due({ ...aspetto('#c88a68', '#2a1a14', '#c0303a', '#3a4a6e'), quadri: '#24182a' }, { ...SEDUTO, spalla: 45, gomito: 40, spalla2: 70, gomito2: 20 }, { ...SEDUTO, spalla: 40, gomito: 30, spalla2: 70, gomito2: 20 }, con(sgabello, chitarra('#c07030'), pano('#3a2a22', '#14100e')), con(sgabello, chitarra('#c07030'), pano('#3a2a22', '#14100e'))) },
    { dx: 0, frame: due(aspetto('#a87050', '#1e1410', '#5a7ab0', '#2e2c34'), { ...IN_PIEDI_SUONA, spalla: 105, gomito: 15, spalla2: 45, gomito2: 20 }, levare({ ...IN_PIEDI_SUONA, spalla: 45, gomito: 20, spalla2: 105, gomito2: 15 }), con(maracas(true), canta, aguadeno), con(maracas(false), aguadeno)) },
    { dx: 15, frame: due({ ...aspetto('#d8a080', '#3a2618', '#3a8a5a', '#3a4a6e', '#3a2618'), quadri: '#f0ece0' }, { ...SEDUTO, spalla: 45, gomito: 40, spalla2: 70, gomito2: 20 }, { ...SEDUTO, spalla: 42, gomito: 46, spalla2: 70, gomito2: 20 }, con(sgabello, chitarra('#d8a050', true)), con(sgabello, chitarra('#d8a050', true)), true) },
  ],
};
