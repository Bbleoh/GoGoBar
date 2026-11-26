/* ════════════════════════════════════════════════════════════════
   PROLOGO · il Metro e la stazione di Ayurá (dopo la scena del treno nella valle).
   Vito scende dal treno e esce dalla stazione: è il tutorial (correre, saltare) coi cartelli blu del Metro
   (Cultura Metro: dentro niente graffiti). Poi si continua col livello 1, fuori, sulla passerella.
     1 · vagone    dentro la carrozza ferma ad Ayurá: le porte si aprono; davanti alla porta, ↑ per scendere
     2 · banchina  la banchina a raso, il treno fermo dietro; panchina, valigie, scatoloni da saltare
     3 · mezzanino dal livello dei binari al ponte: scalini, tornelli, la taquilla, i guayacanes, il balconcino
   Legenda come livelli/ayura.js, più:  &  pieno disegnato dal fondale   D  porta del treno   d  dove porta
════════════════════════════════════════════════════════════════ */
import { stanza } from '../motore/stanze.js';
import { T } from '../motore/mondo.js';
import { interno, banchina, P } from '../arte/metro.js';
import { framePosa } from '../sprite/vito.js';

const STANZE = [
  /* 1 · dentro il vagone: si cammina, si salta la valigia, alla porta ↑ */
  stanza('vagon', 0, 23, 40, 23, (r, p) => {
    r(0, 0, 39, 4, '&');                        // il soffitto
    r(0, 18, 39, 22, '&');                      // il pavimento
    r(0, 0, 0, 22, '&'); r(39, 0, 39, 22, '&'); // le testate della carrozza
    r(22, 16, 23, 17, '&');                     // una valigia nel corridoio
    p(4, 17, 'V');
    p(33, 17, 'D');                             // la porta che si apre sulla banchina
  }),
  /* 2 · la banchina di Ayurá */
  stanza('anden', 40, 23, 40, 23, (r, p) => {
    r(0, 18, 39, 22, '&');                      // la banchina (graniglia)
    p(8, 17, 'd');                              // si scende dal treno qui
    r(14, 17, 16, 17, '&');                     // panchina
    r(22, 15, 23, 17, '&');                     // valigie
    r(29, 16, 30, 17, '&'); r(31, 14, 33, 17, '&');   // scatoloni: un gradino e poi su
  }),
  /* 3 · il mezzanino: dal livello dei binari al ponte */
  stanza('mezzanino', 80, 0, 40, 46, (r, p) => {
    r(0, 41, 39, 45, '#');                       // pavimento in basso, quello della banchina
    r(0, 0, 0, 35, '#');                         // muro dell'edificio sopra l'ingresso
    r(39, 20, 39, 45, '#');                      // muro sotto l'uscita in alto
    r(8, 38, 12, 40, '#'); r(13, 35, 17, 40, '#');    // scalini
    r(18, 32, 38, 40, '#');                      // il mezzanino (biglietteria)
    r(22, 30, 22, 31, '#'); r(26, 30, 26, 31, '#');   // tornelli
    r(31, 29, 36, 29, 'h'); r(24, 26, 29, 26, 'k'); r(18, 23, 23, 23, 'k'); r(24, 20, 29, 20, 'r');
    r(30, 18, 39, 19, '#');                      // il pianerottolo del ponte
    p(37, 17, 'F');                              // l'uscita: fuori c'è la passerella (livello 1)
  }),
];

/* ── i fondali dipinti ── */
const px = (tile) => tile * T;
// fuori dai finestrini del vagone: la banchina di Ayurá (il treno è fermo)
function fuoriBanchina(ctx, x, y, w, h) {
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#5a9ee6'); g.addColorStop(1, '#bfe0f8');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#a8603e'; for (let k = 0; k < w; k += 9) { const bh = 8 + ((x + k) * 13 % 11); ctx.fillRect(x + k, y + h - 14 - bh, 7, bh); }   // le case lontane
  ctx.fillStyle = '#3e8e6a'; ctx.fillRect(x, y, w, 5); ctx.fillStyle = '#245a40'; ctx.fillRect(x, y + 5, w, 1);              // la tettoia
  ctx.fillStyle = '#bdbdb5'; for (let k = -((x * 3) % 48); k < w; k += 48) ctx.fillRect(x + k, y + 6, 4, h - 14);           // i pilastri
  ctx.fillStyle = '#c8c8c0'; ctx.fillRect(x, y + h - 9, w, 9); ctx.fillStyle = '#f0c020'; ctx.fillRect(x, y + h - 9, w, 1);  // la banchina
}
// i passeggeri: lo stesso rig di Vito, altri colori (seduti e in piedi)
const SEDUTO = { lean: 4, y: 8, anca: 80, ginocchio: 80, piede: 0, anca2: 76, ginocchio2: 76, piede2: 0, spalla: 20, gomito: 60, spalla2: 10, gomito2: 50 };
const IN_PIEDI = { lean: 1, y: 1, anca: 4, ginocchio: 6, anca2: -3, ginocchio2: 8, piede: 2, piede2: 5, spalla: 150, gomito: 10, spalla2: -6, gomito2: 18 };
const SIGNORA = { colori: { capelli: '#2a1a14', capelliLuce: '#4a3024', pelle: '#c99070', pelleOmbra: '#a8664c', barba: '#c99070', maglia: '#c8327a', magliaOmbra: '#8e2458', pantalone: '#3a3e5a', pantaloneLuce: '#4a4e6a', pantaloneOmbra: '#2a2e44' },
  rampe: { capelli: ['#140c0a', '#1e1410', '#2a1a14', '#4a3024'], barba: ['#7a4638', '#a8664c', '#c99070', '#e8b08a'], maglia: ['#5a1430', '#8e2458', '#c8327a', '#e85aa0'], pantalone: ['#1a1e30', '#2a2e44', '#3a3e5a', '#4a4e6a'] },
  testa: ['.hhhh..', 'hhhhhh.', 'hhhssss', 'hhhsses', 'hhhssss', 'hhhssss', '.h.ss..'] };
const STUDENTE = { colori: { capelli: '#141418', capelliLuce: '#2a2a32', pelle: '#e8b896', pelleOmbra: '#c88a6c', barba: '#e8b896', maglia: '#3a8a5a', magliaOmbra: '#2a6a44', pantalone: '#4a5a8a', pantaloneLuce: '#5a6a9a', pantaloneOmbra: '#3a4a7a' },
  rampe: { capelli: ['#08080c', '#101014', '#141418', '#2a2a32'], barba: ['#a8664c', '#c88a6c', '#e8b896', '#f8d0b0'], maglia: ['#1a4a30', '#2a6a44', '#3a8a5a', '#5aae78'], pantalone: ['#2a3a6a', '#3a4a7a', '#4a5a8a', '#5a6a9a'] },
  testa: ['.hhhh..', 'hhhhhhh', 'hhhhsss', 'hhhsses', 'hhhssss', 'hhhssss', '..sss..'] };
const NONNO = { colori: { capelli: '#c8c8c8', capelliLuce: '#e8e8e8', pelle: '#d8a080', pelleOmbra: '#b07a60', barba: '#d0d0d0', maglia: '#e8e0c8', magliaOmbra: '#b8b098', pantalone: '#6a5a4a', pantaloneLuce: '#7a6a5a', pantaloneOmbra: '#5a4a3a' },
  rampe: { capelli: ['#8a8a8a', '#a8a8a8', '#c8c8c8', '#e8e8e8'], pelle: ['#8a5040', '#b07a60', '#d8a080', '#f0c0a0'], barba: ['#909090', '#b0b0b0', '#d0d0d0', '#eeeeee'], maglia: ['#887e68', '#b8b098', '#e8e0c8', '#ffffff'], pantalone: ['#3a2a1a', '#5a4a3a', '#6a5a4a', '#7a6a5a'] },
  testa: ['.hhhh..', 'h....h.', 'hhhssss', 'hhhsses', 'hhhssss', 'hhbbbbs', '.hbbbb.'] };
function passeggero(pg, posa, specchio = false) {
  const img = framePosa(posa, { personaggio: pg, luce: 'sole', specchio });
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').putImageData(img, 0, 0);
  if (!specchio) return c;
  const s = document.createElement('canvas'); s.width = c.width; s.height = c.height;
  const x = s.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); return s;
}

function fondaleVagone(ctx, r) {
  const x = r.x0, y = r.y0, w = r.x1 - r.x0;
  // i passeggeri: la signora e lo studente seduti, il nonno in piedi al palo
  const passeggeri = [
    { img: passeggero(SIGNORA, SEDUTO), x: 56, y: 100 },
    { img: passeggero(STUDENTE, SEDUTO, true), x: 196, y: 100 },
    { img: passeggero(NONNO, IN_PIEDI, true), x: 120, y: 114 },
  ].map((q) => ({ ...q, x: x + q.x }));
  interno(ctx, x, y, w, { porte: [{ x: x + 251, testo: 'AYURA' }, { x: x + 107, testo: 'AYURA' }], fuori: fuoriBanchina, stazione: 'AYURA', passeggeri });
  // le testate della carrozza (le porte d'intercomunicazione) e la valigia
  for (const ex of [x, x + w - 8]) { ctx.fillStyle = '#9aa2b0'; ctx.fillRect(ex, y, 8, 184); ctx.fillStyle = '#b8bec8'; ctx.fillRect(ex + 2, y + 50, 4, 94); }
  const vx = x + 22 * T, vy = y + 16 * T;
  ctx.fillStyle = '#7a3a2a'; ctx.fillRect(vx, vy + 2, 16, 14); ctx.fillStyle = '#9a4e36'; ctx.fillRect(vx, vy + 2, 16, 2);
  ctx.fillStyle = '#3a2a22'; ctx.fillRect(vx + 6, vy - 1, 4, 3); ctx.fillStyle = '#c8a060'; ctx.fillRect(vx + 2, vy + 8, 12, 1);
}
function fondaleBanchina(ctx, r, m) {
  const x = r.x0, y = r.y0, w = r.x1 - r.x0;
  banchina(ctx, x, y, w, 184, 144, { treno: { x: -150, n: 3, L: 184, porteAperte: 1 }, nome: 'AYURA', nomeX: 170 });
  // la panchina, le valigie, gli scatoloni (i pieni '&' sopra la banchina)
  const tile = (cx, cy) => [x + cx * T, y + cy * T];
  { const [bx, by] = tile(14, 17); ctx.fillStyle = '#3a3e4a'; ctx.fillRect(bx + 2, by + 4, 2, 4); ctx.fillRect(bx + 20, by + 4, 2, 4);
    ctx.fillStyle = '#8a5a34'; ctx.fillRect(bx, by + 1, 24, 3); ctx.fillStyle = '#a8744a'; ctx.fillRect(bx, by + 1, 24, 1); }
  { const [bx, by] = tile(22, 15); ctx.fillStyle = '#2a4a8a'; ctx.fillRect(bx, by + 10, 16, 14); ctx.fillStyle = '#3a6ab0'; ctx.fillRect(bx, by + 10, 16, 2);
    ctx.fillStyle = '#8a2a3a'; ctx.fillRect(bx + 2, by + 1, 12, 9); ctx.fillStyle = '#aa3a4a'; ctx.fillRect(bx + 2, by + 1, 12, 2); ctx.fillStyle = '#2a2e38'; ctx.fillRect(bx + 6, by - 1, 4, 2); }
  for (const [cx, cy, cw, ch] of [[29, 16, 2, 2], [31, 14, 3, 4]]) {
    const [bx, by] = tile(cx, cy); ctx.fillStyle = '#b08a5a'; ctx.fillRect(bx, by, cw * T, ch * T);
    ctx.fillStyle = '#c8a070'; ctx.fillRect(bx, by, cw * T, 2); ctx.fillStyle = '#8a6a44'; ctx.fillRect(bx + cw * T - 2, by, 2, ch * T);
    ctx.fillStyle = '#d8c090'; ctx.fillRect(bx + Math.floor(cw * T / 2) - 1, by, 2, ch * T);
  }
}

export const LIVELLO = {
  id: 'metro', nome: 'Estación Ayurá', intro: 'metro', prossimo: 'ayura',
  stanze: STANZE,
  quotaMuri: px(2),
  poteri: { dash: false },
  fondali: [{ stanza: 'vagon', disegna: fondaleVagone }, { stanza: 'anden', disegna: fondaleBanchina }],
  porte: { apre: 1.2 },                         // le porte del treno si aprono dopo un attimo
  cartelli: [
    { x: 40, y: px(23 + 8), righe: ['[←][→] CAMINAR'] },            // sopra i finestrini, appesi al corrimano
    { x: 178, y: px(23 + 8), righe: ['[ESPACIO] SALTAR'] },
    { x: 222, y: px(23 + 10), righe: ['[↑] SALIR'] },                   // accanto alla porta che si apre
    { x: px(40 + 22), y: px(23 + 9), righe: ['SALIDA →'] },
    { x: px(80 + 30), y: px(12), righe: ['SALIDA →'] },
  ],
  primoPiano: [
    { pianta: 'heliconia', x: px(76), y: px(46) + 14, ancora: 'basso', scala: 0.6 },
  ],
};
