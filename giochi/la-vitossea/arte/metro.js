/* ════════════════════════════════════════════════════════════════
   IL METRO DE MEDELLÍN, a pixel e dipinto come il resto (luce dall'alto a sinistra, toni a bande, ombre fredde).
   Riferimenti: riferimenti/vito-a-roma/ayura/NOTE.md (treni MAN modernizzati, stazione di Ayurá).
     carrozza()   il treno visto di fianco: cassa bianca, fascia verde e gialla, finestrini col riflesso del cielo,
                  porte scorrevoli, carrelli; la testa nera lucida coi "baffi" verdi e il display arancione
     interno()    dentro la carrozza: soffitto con le luci, la mappa della linea, i finestrini sul fuori,
                  i sedili blu, i pali d'acciaio con le maniglie, il pavimento; le porte
     porta()      una porta scorrevole (si apre: apertura 0..1) con dietro quel che c'è fuori
     banchina()   la stazione a raso di Ayurá: tettoia verde su travi di cemento, pilastri, il cartello AYURÁ,
                  la banchina in graniglia con la striscia gialla; il treno fermo dietro
   Tutto prende una "luce": 'alba' (la scena iniziale, oro e lilla) o 'giorno'.
════════════════════════════════════════════════════════════════ */
import { scrivi } from './scena.js';

const R = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const LUCI = {
  giorno: { caldo: '#ffffff', cielo: ['#2a3a58', '#3e5a80', '#6a8cb0', '#a8c8e0'], tinta: null },
  alba:   { caldo: '#fff0d8', cielo: ['#2e2a52', '#5a4a78', '#c87a7a', '#f0b080'], tinta: 'rgba(255,170,110,0.10)' },
};
export const P = {
  bianco: ['#8a92a6', '#b0b8c8', '#d6dae4', '#eceef2', '#ffffff'],
  verde: ['#1e6a3a', '#2e8a48', '#3aa85a', '#5ec870'],
  giallo: ['#b08010', '#f0c020', '#f8dc60'],
  nero: ['#0a0c12', '#141822', '#20283a', '#3a4a66'],
  grigio: ['#2a2e38', '#3a3e4a', '#555a68', '#767c8a', '#9aa0ac', '#c0c4cc'],
  arancio: ['#a84a10', '#ff8c1a', '#ffc070'],
  sedile: ['#1a3466', '#244a90', '#2e5aa8', '#4a7ac8'],
};

/* ── la carrozza vista di fianco ───────────────────────────────────────
   x, y = angolo in alto a sinistra (y è il tetto); L = lunghezza in px. Alta 38.
   opz: muso 'destra'|'sinistra'|null, vito (indice del finestrino con Vito dentro, o -1), testaVito (canvas),
        porteAperte 0..1, pantografo, luce, riflesso(ctx, x, y, w, h) per disegnare cosa si specchia nei vetri */
export function carrozza(ctx, x, y, L, opz = {}) {
  const luce = LUCI[opz.luce || 'giorno'];
  const muso = opz.muso || null, testa = 16;
  const corpo0 = x + (muso === 'sinistra' ? testa : 0), corpo1 = x + L - (muso === 'destra' ? testa : 0);
  // tetto, con le macchine dell'aria condizionata
  R(ctx, corpo0 + 2, y, corpo1 - corpo0 - 4, 1, P.grigio[5]); R(ctx, corpo0 + 1, y + 1, corpo1 - corpo0 - 2, 3, P.grigio[4]);
  for (let k = 0.25; k < 0.9; k += 0.5) { const ax = corpo0 + (corpo1 - corpo0) * k - 12; R(ctx, ax, y - 3, 24, 3, P.grigio[4]); R(ctx, ax, y - 3, 24, 1, P.grigio[5]); R(ctx, ax + 2, y - 2, 20, 1, P.grigio[3]); }
  if (opz.pantografo) {                                       // il pantografo: un rombo di aste fino al filo
    const px = corpo0 + (corpo1 - corpo0) * 0.5;
    for (let k = 0; k < 9; k++) { R(ctx, px - 9 + k, y - 4 - k, 1, 1, P.grigio[1]); R(ctx, px + 9 - k, y - 4 - k, 1, 1, P.grigio[1]); }
    R(ctx, px - 6, y - 13, 12, 1, P.grigio[2]);
  }
  // la cassa: bianca, più chiara in alto, ombra fredda in basso
  const fasce = [[4, 2, 4], [6, 3, 3], [9, 14, 3], [23, 4, 2], [27, 3, 1]];
  for (const [dy, h, t] of fasce) R(ctx, corpo0, y + dy, corpo1 - corpo0, h, P.bianco[t]);
  // fascia verde e filo giallo sotto i finestrini
  R(ctx, corpo0, y + 21, corpo1 - corpo0, 2, P.verde[2]); R(ctx, corpo0, y + 21, corpo1 - corpo0, 1, P.verde[3]);
  R(ctx, corpo0, y + 23, corpo1 - corpo0, 1, P.giallo[1]);
  // porte (4 per lato) e finestrini nei tratti in mezzo
  const centri = [0.14, 0.38, 0.62, 0.86].map((f) => Math.round(corpo0 + (corpo1 - corpo0) * f));
  const lp = 14;
  let inizio = corpo0 + 4, nFin = 0;
  const finestrino = (fx, fw) => {
    const fy = y + 9, fh = 10;
    R(ctx, fx - 1, fy - 1, fw + 2, fh + 2, P.grigio[1]);                   // la gomma
    if (opz.riflesso) { ctx.save(); ctx.beginPath(); ctx.rect(fx, fy, fw, fh); ctx.clip(); opz.riflesso(ctx, fx, fy, fw, fh); ctx.restore(); }
    else { const c = luce.cielo; R(ctx, fx, fy, fw, 3, c[0]); R(ctx, fx, fy + 3, fw, 3, c[1]); R(ctx, fx, fy + 6, fw, 2, c[2]); R(ctx, fx, fy + 8, fw, 2, c[3]); }
    if (nFin === opz.vito && opz.testaVito) ctx.drawImage(opz.testaVito, Math.round(fx + fw / 2 - opz.testaVito.width / 2), fy + fh - opz.testaVito.height + 2);
    for (let k = 0; k < 6; k++) R(ctx, fx + 3 + k + (nFin % 2) * 4, fy + 1 + k, 1, 1, 'rgba(255,255,255,0.28)');   // il riflesso a diagonale
    nFin++;
  };
  for (const c of [...centri, corpo1 + lp]) {
    const fine = c - lp / 2 - 4, spazio = fine - inizio;
    if (spazio > 10) {
      const n = Math.max(1, Math.round(spazio / 24)), fw = Math.floor((spazio - (n - 1) * 3) / n);
      for (let i = 0; i < n; i++) finestrino(inizio + i * (fw + 3), fw);
    }
    inizio = c + lp / 2 + 4;
  }
  for (const c of centri) {
    const px = c - lp / 2, ap = Math.round((opz.porteAperte || 0) * 6);
    R(ctx, px - 1, y + 6, lp + 2, 24, P.grigio[1]);                         // il vano
    if (ap > 0) R(ctx, px, y + 7, lp, 23, P.grigio[0]);                      // dentro, scuro
    for (const [lx, lw] of [[px - ap, lp / 2], [px + lp / 2 + ap, lp / 2]]) {
      R(ctx, lx, y + 7, lw, 23, P.bianco[3]); R(ctx, lx, y + 7, lw, 1, P.bianco[4]); R(ctx, lx, y + 27, lw, 3, P.bianco[1]);
      R(ctx, lx + 2, y + 10, lw - 4, 9, luce.cielo[1]); R(ctx, lx + 2, y + 15, lw - 4, 4, luce.cielo[2]);
    }
    R(ctx, px + lp / 2 - 1, y + 4, 2, 1, P.arancio[1]);                     // la spia della porta
  }
  // sottocassa e carrelli
  R(ctx, corpo0, y + 30, corpo1 - corpo0, 3, P.grigio[1]); R(ctx, corpo0, y + 30, corpo1 - corpo0, 1, P.grigio[2]);
  for (const f of [0.16, 0.84]) {
    const bx = Math.round(corpo0 + (corpo1 - corpo0) * f);
    R(ctx, bx - 14, y + 32, 28, 3, P.grigio[0]); R(ctx, bx - 12, y + 33, 24, 1, P.grigio[2]);
    for (const wx of [bx - 8, bx + 8]) { R(ctx, wx - 3, y + 33, 7, 5, P.grigio[0]); R(ctx, wx - 1, y + 35, 2, 1, P.grigio[3]); }
  }
  // la testa: nera lucida incorniciata di bianco, i baffi verdi, il display arancione, il faro
  if (muso) {
    const d = muso === 'destra' ? 1 : -1, b = muso === 'destra' ? corpo1 : corpo0;    // b = dove finisce la cassa
    for (let i = 0; i < testa; i++) {
      const xx = muso === 'destra' ? b + i : b - 1 - i, top = y + 2 + Math.max(0, Math.round((i - 8) * 0.6));
      R(ctx, xx, top, 1, 31 - (top - y), P.bianco[i > 12 ? 2 : 3]);                // la cornice bianca
      if (i > 2 && i < testa - 1) {
        const n0 = top + 3, n1 = y + 27;
        R(ctx, xx, n0, 1, n1 - n0, P.nero[i % 4 === 1 ? 3 : 1]);                   // il nero lucido
        if (i === 5 || i === 6) R(ctx, xx, n0 + 2, 1, n1 - n0 - 6, P.nero[3]);      // il lampo di luce sul vetro
      }
    }
    const lx = muso === 'destra' ? b + 5 : b - 13;
    R(ctx, lx, y + 7, 8, 2, P.arancio[1]); R(ctx, lx + 1, y + 7, 2, 1, P.arancio[2]);   // il display "LA ESTRELLA"
    for (let k = 0; k < 18; k++) {                                                    // i baffi verdi: una curva dal muso verso la cassa
      const xx = b + d * (testa - 2 - k * 1.2), yy = y + 26 - Math.round(Math.sin(k / 17 * Math.PI * 0.9) * 6);
      R(ctx, xx, yy, 2, 2, P.verde[k < 4 ? 3 : 2]);
    }
    R(ctx, b + d * (testa - 3), y + 27, 2, 2, '#fff8e0');                                // il faro
    R(ctx, b + d * (testa - 1) - (d > 0 ? 0 : 1), y + 30, 2, 3, P.grigio[1]);             // il gancio
  }
  if (luce.tinta) { R(ctx, x, y - 3, L, 41, luce.tinta); }
}

/* il treno intero: n carrozze, la testa a destra (va a destra); restituisce la lunghezza */
export function treno(ctx, x, y, n, Lc, opz = {}) {
  for (let i = 0; i < n; i++) {
    const cx = x + i * (Lc + 3);
    carrozza(ctx, cx, y, Lc, { ...opz, muso: i === n - 1 ? 'destra' : i === 0 ? 'sinistra' : null, pantografo: i === 1, vito: i === (opz.carrozzaVito ?? -1) ? opz.vito : -1 });
    if (i < n - 1) { R(ctx, cx + Lc, y + 8, 3, 20, P.grigio[0]); R(ctx, cx + Lc, y + 10, 3, 1, P.grigio[2]); }   // il soffietto tra le carrozze
  }
  return n * (Lc + 3) - 3;
}

/* un treno piccolo, da lontano (la scena della valle): 3 carrozze di "lc" px */
export function trenoLontano(ctx, x, y, lc = 22) {
  for (let i = 0; i < 3; i++) {
    const cx = x + i * (lc + 1);
    R(ctx, cx, y, lc, 5, P.bianco[3]); R(ctx, cx, y, lc, 1, '#ffffff'); R(ctx, cx, y + 4, lc, 1, P.bianco[1]);
    for (let k = 2; k < lc - 2; k += 3) R(ctx, cx + k, y + 1, 2, 2, P.nero[2]);
    R(ctx, cx, y + 3, lc, 1, P.verde[2]);
  }
  R(ctx, x + 3 * (lc + 1) - 1, y, 2, 5, P.nero[1]);
}

/* ── la porta scorrevole dell'interno: x, y in alto a sinistra, 34×92; apertura 0..1; fuori(ctx, x, y, w, h) ── */
export function porta(ctx, x, y, apertura, fuori) {
  const w = 34, h = 92, ap = Math.round(apertura * 15);
  R(ctx, x - 2, y - 2, w + 4, h + 2, P.grigio[1]);
  if (ap > 0 && fuori) { ctx.save(); ctx.beginPath(); ctx.rect(x + 17 - ap, y, ap * 2, h); ctx.clip(); fuori(ctx, x, y, w, h); ctx.restore(); }
  for (const [lx, verso] of [[x - ap, -1], [x + 17 + ap, 1]]) {
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    R(ctx, lx, y, 17, h, '#ccd2dc'); R(ctx, lx, y, 17, 2, '#e8ecf2'); R(ctx, lx + (verso < 0 ? 15 : 0), y, 2, h, '#9aa2b0');
    R(ctx, lx + 4, y + 10, 9, 38, P.grigio[1]); R(ctx, lx + 5, y + 11, 7, 36, '#5a7090');               // il vetro
    for (let k = 0; k < 10; k++) R(ctx, lx + 6 + (k >> 2), y + 13 + k * 3, 1, 2, 'rgba(255,255,255,0.25)');
    R(ctx, lx + (verso < 0 ? 13 : 2), y + 52, 2, 14, P.grigio[2]);                                          // la maniglia
    R(ctx, lx, y + h - 6, 17, 6, '#aab0bc');
    ctx.restore();
  }
}

/* ── dentro la carrozza ─────────────────────────────────────────────────
   x, y, w = il rettangolo (alto 184); opz: porte [{ x }], fuori(ctx, x, y, w, h) = cosa si vede dai finestrini,
   linea = le stazioni della mappa e quella attuale, passeggeri [{ img, x, y }] */
export const STAZIONI_A = ['NIQUIA', 'BELLO', 'MADERA', 'ACEVEDO', 'TRICENTENARIO', 'CARIBE', 'UNIVERSIDAD', 'HOSPITAL', 'PRADO', 'PARQUE BERRIO',
  'SAN ANTONIO', 'ALPUJARRA', 'EXPOSICIONES', 'INDUSTRIALES', 'POBLADO', 'AGUACATALA', 'AYURA', 'ENVIGADO', 'ITAGUI', 'SABANETA', 'LA ESTRELLA'];
export function interno(ctx, x, y, w, opz = {}) {
  const porte = opz.porte || [];
  // soffitto
  R(ctx, x, y, w, 46, '#d4d8e0'); R(ctx, x, y + 40, w, 4, '#b8bec8'); R(ctx, x, y + 44, w, 2, '#9aa2b0');
  for (let lx = x + 8; lx < x + w - 8; lx += 64) { R(ctx, lx, y + 26, 48, 1, '#eef0e8'); R(ctx, lx, y + 27, 48, 3, '#fffef2'); R(ctx, lx, y + 30, 48, 1, '#eef0e8'); }
  // la mappa della linea A sopra i finestrini: la riga verde, i pallini, quella attuale arancione
  R(ctx, x, y + 46, w, 10, '#c0c8d4');
  R(ctx, x + 4, y + 48, w - 8, 6, '#f4f6f8'); R(ctx, x + 8, y + 50, w - 16, 2, P.verde[2]);
  const n = STAZIONI_A.length, att = STAZIONI_A.indexOf(opz.stazione || 'AYURA');
  for (let i = 0; i < n; i++) { const sx = Math.round(x + 10 + (w - 20) * i / (n - 1)); R(ctx, sx - 1, y + 49, 3, 4, i === att ? P.arancio[1] : '#ffffff'); R(ctx, sx, y + 50, 1, 2, i === att ? P.arancio[2] : P.verde[1]); }
  // la parete: pannelli, finestrini grandi sul fuori, i sedili blu sotto
  R(ctx, x, y + 56, w, 88, '#c8d0dc');
  const vuoti = porte.map((p) => [p.x - 4, p.x + 38]);
  const libero = (a, b) => vuoti.every(([v0, v1]) => b < v0 || a > v1);
  for (let fx = x + 10; fx + 56 < x + w; fx += 70) {
    if (!libero(fx, fx + 56)) continue;
    R(ctx, fx - 2, y + 60, 60, 46, P.grigio[2]); R(ctx, fx - 2, y + 60, 60, 1, P.grigio[3]);
    ctx.save(); ctx.beginPath(); ctx.rect(fx, y + 62, 56, 42); ctx.clip();
    if (opz.fuori) opz.fuori(ctx, fx, y + 62, 56, 42); else R(ctx, fx, y + 62, 56, 42, '#6a8cb0');
    ctx.restore();
    R(ctx, fx, y + 62, 56, 1, 'rgba(255,255,255,0.35)');
    // i sedili sotto il finestrino
    R(ctx, fx - 2, y + 106, 60, 14, P.sedile[2]); R(ctx, fx - 2, y + 106, 60, 2, P.sedile[3]); R(ctx, fx - 2, y + 118, 60, 2, P.sedile[1]);
    for (let s = fx + 13; s < fx + 56; s += 15) R(ctx, s, y + 108, 1, 10, P.sedile[1]);
    R(ctx, fx - 2, y + 120, 60, 6, P.sedile[3]); R(ctx, fx - 2, y + 125, 60, 1, P.sedile[0]);
    R(ctx, fx, y + 126, 56, 18, '#8a90a0'); R(ctx, fx, y + 126, 56, 2, '#6a7080');
  }
  // le porte (chiuse; quelle che si aprono le disegna porta() sopra) e il display sopra
  for (const p of porte) {
    porta(ctx, p.x, y + 52, 0, null);
    R(ctx, p.x + 2, y + 44, 30, 7, '#14161c'); R(ctx, p.x + 2, y + 44, 30, 1, '#2a2e38');
    if (p.testo) scrivi(ctx, p.testo, p.x + 4, y + 45, P.arancio[1]);
  }
  // il pavimento: gomma grigia, le strisce gialle davanti alle porte, la luce dei finestrini
  R(ctx, x, y + 144, w, 40, '#5a5e6a'); R(ctx, x, y + 144, w, 1, '#8a8e9a'); R(ctx, x, y + 145, w, 2, '#6e7280');
  for (let fx = x + 22; fx < x + w; fx += 70) { ctx.fillStyle = 'rgba(255,236,200,0.10)'; ctx.beginPath(); ctx.moveTo(fx, y + 147); ctx.lineTo(fx + 40, y + 147); ctx.lineTo(fx + 64, y + 184); ctx.lineTo(fx + 24, y + 184); ctx.fill(); }
  for (const p of porte) R(ctx, p.x - 2, y + 144, 38, 2, P.giallo[1]);
  // i pali d'acciaio e il corrimano in alto con le maniglie
  R(ctx, x, y + 38, w, 2, '#e8ecf2'); R(ctx, x, y + 40, w, 1, '#9aa0ac');
  for (let hx = x + 12; hx < x + w; hx += 16) { R(ctx, hx, y + 41, 1, 6, '#3a3e4a'); R(ctx, hx - 1, y + 47, 3, 3, '#e8ecf2'); R(ctx, hx, y + 48, 1, 1, '#3a3e4a'); }
  for (let px = x + 46; px < x + w; px += 96) { R(ctx, px, y + 40, 2, 104, '#e8ecf2'); R(ctx, px + 2, y + 40, 1, 104, '#9aa0ac'); R(ctx, px - 1, y + 142, 4, 2, '#767c8a'); }
  // i passeggeri (seduti o in piedi)
  for (const q of opz.passeggeri || []) ctx.drawImage(q.img, Math.round(q.x), Math.round(y + q.y));
}

/* ── la banchina di Ayurá: tettoia verde, travi, pilastri, il nome; il treno fermo dietro ──────────────
   x, y, w, h: il rettangolo; suolo = la y (relativa) del piano della banchina; opz.treno = { x, porteAperte } */
export function banchina(ctx, x, y, w, h, suolo, opz = {}) {
  const luce = LUCI[opz.luce || 'giorno'];
  // il treno dietro, fermo (o che arriva): le ruote sotto il bordo della banchina
  if (opz.treno) treno(ctx, x + opz.treno.x, y + suolo - 36, opz.treno.n || 3, opz.treno.L || 184, { luce: opz.luce, porteAperte: opz.treno.porteAperte || 0, vito: -1 });
  // la tettoia: lamiera grecata verde (il bordo davanti), sotto le travi a T di cemento
  R(ctx, x, y + 6, w, 2, '#6dbe45'); R(ctx, x, y + 8, w, 6, '#3e8e6a');
  for (let gx = x; gx < x + w; gx += 4) R(ctx, gx, y + 8, 1, 6, '#2f7050');
  R(ctx, x, y + 14, w, 2, '#245a40'); R(ctx, x, y + 16, w, 5, '#bdbdb5'); R(ctx, x, y + 16, w, 1, '#d6d6cf'); R(ctx, x, y + 20, w, 1, '#80838a');
  // i pilastri di cemento, ogni 96 px
  for (let px = x + 30; px < x + w; px += 96) {
    R(ctx, px - 1, y + 21, 10, 3, '#a9aaa8');
    R(ctx, px, y + 21, 8, suolo - 21, '#bdbdb5'); R(ctx, px, y + 21, 2, suolo - 21, '#d6d6cf'); R(ctx, px + 6, y + 21, 2, suolo - 21, '#80838a');
  }
  // il cartello col nome della stazione, appeso alla trave
  if (opz.nome) {
    const nx = x + (opz.nomeX ?? w / 2), tw = opz.nome.length * 4 + 9;
    R(ctx, nx - tw / 2 + 3, y + 21, 1, 6, '#2a2e38'); R(ctx, nx + tw / 2 - 4, y + 21, 1, 6, '#2a2e38');
    R(ctx, nx - tw / 2 - 1, y + 26, tw + 2, 11, '#10213a'); R(ctx, nx - tw / 2, y + 27, tw, 9, '#1f5fa8'); R(ctx, nx - tw / 2, y + 27, tw, 1, '#3d7fd0');
    scrivi(ctx, opz.nome, nx - tw / 2 + 5, y + 29, '#ffffff');
  }
  // la banchina: il piano in graniglia (visto un po' dall'alto) con la striscia gialla verso i binari, il bordo davanti
  R(ctx, x, y + suolo, w, 6, '#c8c8c0');
  for (let k = 0; k < w; k += 3) R(ctx, x + k + ((k * 7) % 3), y + suolo + 1 + ((k * 5) % 4), 1, 1, (k % 2) ? '#a8a8a0' : '#dcdcd4');
  R(ctx, x, y + suolo, w, 1, P.giallo[1]); for (let k = 0; k < w; k += 2) R(ctx, x + k, y + suolo + 1, 1, 1, P.giallo[0]);
  R(ctx, x, y + suolo + 6, w, h - suolo - 6, '#9e9e96'); R(ctx, x, y + suolo + 6, w, 1, '#80838a');
  for (let k = 0; k < w; k += 32) R(ctx, x + k, y + suolo + 7, 1, h - suolo - 7, '#8a8a84');
  if (luce.tinta) R(ctx, x, y, w, h, luce.tinta);
}
