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
import { D } from '../motore/lingua.js';
import { interno, banchina, tettoia, catenaria, pantografo, centroPantografo, INTERNO, PORTA, FILO } from '../arte/metro.js';
import { SIGNORA, STUDENTE, NONNO, SEDUTO, IN_PIEDI, passeggero } from '../sprite/passeggeri.js';

const STANZE = [
  /* 1 · dentro il vagone: si cammina, si salta la valigia, alla porta ↑ */
  stanza('vagon', 0, 23, 40, 23, (r, p) => {
    r(0, 0, 39, 12, '&');                       // il soffitto della carrozza (e sopra, fuori, la stazione)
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
  ctx.fillStyle = '#a8603e'; for (let k = 0; k < w; k += 5) { const bh = 2 + ((x + k) * 13 % 4); ctx.fillRect(x + k, y + h - 4 - bh, 4, bh); }   // le case lontane
  ctx.fillStyle = '#3e8e6a'; ctx.fillRect(x, y, w, 2); ctx.fillStyle = '#245a40'; ctx.fillRect(x, y + 2, w, 1);              // la tettoia
  ctx.fillStyle = '#bdbdb5'; for (let k = -((x * 3) % 24); k < w; k += 24) ctx.fillRect(x + k, y + 3, 2, h - 6);            // i pilastri
  ctx.fillStyle = '#c8c8c0'; ctx.fillRect(x, y + h - 3, w, 3); ctx.fillStyle = '#f0c020'; ctx.fillRect(x, y + h - 3, w, 1);  // la banchina
}
// la tettoia della stazione sopra il treno, coi pilastri dove li ha la banchina (x0 = 350, uno ogni 96 px)
function sottoTettoia(ctx, x, y, w, giu) { tettoia(ctx, x, y, w, giu - y, 350); }
function fondaleVagone(ctx, r) {
  const x = r.x0, y = r.y0, w = r.x1 - r.x0, F = y + 18 * T, C = F - INTERNO.alto;
  // sopra la carrozza (in sezione) niente cielo dipinto: si vede il fondale vero (le montagne, la città, le nuvole).
  // Qui solo la tettoia verde e i pilastri (allineati con la banchina); la catenaria la mette fili(), dopo
  sottoTettoia(ctx, x, y, w, C - 5);
  // sotto il pavimento: l'ombra sotto la cassa, la massicciata e le rotaie
  ctx.fillStyle = '#24262e'; ctx.fillRect(x, F + 3, w, y + 184 - F - 3);
  ctx.fillStyle = '#3a3c46'; ctx.fillRect(x, F + 15, w, y + 184 - F - 15); ctx.fillStyle = '#767c8a'; ctx.fillRect(x, F + 15, w, 1);
  // i passeggeri: lo studente e la signora seduti (sedili 1 e 3, contando da 0), il nonno in piedi che si regge al palo della porta
  const porte = [{ x: x + 260, testo: 'AYURA' }, { x: x + 76, testo: 'AYURA' }];
  const passeggeri = [
    { img: passeggero(STUDENTE, SEDUTO, true), posto: 1 },
    { img: passeggero(SIGNORA, SEDUTO), posto: 3 },
    { img: passeggero(NONNO, IN_PIEDI, true), x: x + 76 + PORTA.w + 10 },
  ];
  interno(ctx, x, F, w, { porte, fuori: fuoriBanchina, stazione: 'AYURA', passeggeri });
  // le testate della carrozza (le porte d'intercomunicazione) e la valigia
  for (const ex of [x, x + w - 8]) { ctx.fillStyle = '#9aa2b0'; ctx.fillRect(ex, C - 5, 8, F - C + 13); ctx.fillStyle = '#b8bec8'; ctx.fillRect(ex + 2, C + 6, 4, F - C - 6); }
  const vx = x + 22 * T, vy = y + 16 * T;
  ctx.fillStyle = '#7a3a2a'; ctx.fillRect(vx, vy + 2, 16, 14); ctx.fillStyle = '#9a4e36'; ctx.fillRect(vx, vy + 2, 16, 2);
  ctx.fillStyle = '#3a2a22'; ctx.fillRect(vx + 6, vy - 1, 4, 3); ctx.fillStyle = '#c8a060'; ctx.fillRect(vx + 2, vy + 8, 12, 1);
}
// i fili, disegnati dopo il contorno e dietro ai pilastri: la catenaria (le campate da 96 px come sulla banchina) e il pantografo
function filiVagone(ctx, r) {
  const C = r.y0 + 18 * T - INTERNO.alto;
  catenaria(ctx, r.x0, r.x1 - r.x0, C - 5 - FILO, 32);
  pantografo(ctx, r.x0 + 108, C - 5);
}
const TRENO_BANCHINA = { x: -150, n: 3, L: 184 };
function filiBanchina(ctx, r) {
  const tetto = r.y0 + 144 - 44;
  catenaria(ctx, r.x0, r.x1 - r.x0, tetto - FILO, 32);
  pantografo(ctx, centroPantografo(r.x0 + TRENO_BANCHINA.x, TRENO_BANCHINA.L) + 19, tetto);   // un po' a destra: al centro starebbe dietro un pilastro, a sinistra sopra il condizionatore
}
function fondaleBanchina(ctx, r, m) {
  const x = r.x0, y = r.y0, w = r.x1 - r.x0;
  banchina(ctx, x, y, w, 184, 144, { treno: { ...TRENO_BANCHINA, porteAperte: 1 }, pantografi: false, nome: 'AYURA', nomeX: 170 });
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
  fondali: [{ stanza: 'vagon', disegna: fondaleVagone, sopra: filiVagone }, { stanza: 'anden', disegna: fondaleBanchina, sopra: filiBanchina }],
  porte: { apre: 1.2 },
  // si scende dal treno all'alba (com'è finita la scena iniziale) e si esce col giorno: all'uscita, o dopo 90 s, è giorno pieno
  alba: { fine: px(80 + 37), durata: 90 },
  // tornando indietro dal livello 1 (dalla porta della stazione) si rientra in cima al mezzanino, verso sinistra
  arrivi: { ayura: { x: px(80 + 33) + 4, y: px(18), dir: -1 } },                         // le porte del treno si aprono dopo un attimo
  cartelli: [
    { x: 40, y: px(23 + 13) + 2, righe: [D('[←][→] CAMMINA', '[←][→] CAMINAR')] },        // appesi al soffitto della carrozza (il tutorial: nelle due lingue)
    { x: 168, y: px(23 + 13) + 2, righe: [D('[SPAZIO] SALTA', '[ESPACIO] SALTAR', '[A] SALTA', '[A] SALTAR')] },
    { x: 230, y: px(23 + 13) + 2, righe: [D('[↑] ESCI', '[↑] SALIR')] },                 // accanto alla porta che si apre
    { x: px(40 + 22), y: px(23 + 9), righe: [D('USCITA →', 'SALIDA →')] },
    { x: px(40 + 10), y: px(23 + 9), righe: [D('[SHIFT] ROTOLA', '[SHIFT] RODAR', '[B] ROTOLA', '[B] RODAR')] },          // la capriola: per schivare (gli uccelli, fuori)
    { x: px(80 + 30), y: px(12), righe: [D('USCITA →', 'SALIDA →')] },
  ],
  // niente piante davanti: siamo dentro il Metro (le piante davanti ci sono fuori, dal livello 1)
};
