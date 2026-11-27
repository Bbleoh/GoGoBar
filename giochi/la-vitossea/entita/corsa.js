/* ════════════════════════════════════════════════════════════════
   LA CORSA SUI TETTI (livello 2): il traffico a copione della Carrera 52. Ogni linea manda i suoi veicoli a tempo;
   vanno alla loro velocità, si fermano ai paraderos e al rosso, stanno dietro a chi hanno davanti; dove la linea
   finisce (FIN DE RUTA) accostano col lampeggiante e restano lì. Non spariscono mai sotto i piedi: si tolgono solo
   lontano dallo schermo e vuoti; e quello su cui sta Vito non esce dalla strada. I loro tetti sono piattaforme che si muovono
   (mondo.piani): Vito ci sta sopra, ci corre, salta da uno all'altro, e il salto si porta dietro la velocità del
   veicolo (entita/vito.js: trasporto). I tetti delle busetas e del Metroplús sono morbidi: col tuffo si rimbalza.
   Gli ostacoli sopra la strada (cose di Medellín): i pasacalles di stoffa tesi da un lato all'altro (giù,
   accovacciati), il gálibo a strisce gialle e nere (giù), il viadotto del Metro con le travi basse una dopo l'altra (giù,
   e sopra passa il treno), la testa del semaforo (giù), la señal torcida, il cartello piegato da qualche bus che
   sporge nella corsia all'altezza delle ginocchia (salto: si regge da sotto), la valla che arriva quasi al tetto
   (solo d'ombra, col dash). Toccarli fa male e si riparte dall'ultimo marciapiede; cadere sull'asfalto è come cadere
   nel vuoto (sotto le macchine).
   L.corsa = { x0, x1, y (l'asfalto, px), linee: [...], semafori: [...], ostacoli: [...] }
     linea     { specie, colori?, verso, vel, ogni, fase, corsia (dy), fermate: [{ x, sosta }], fine: x (il capolinea) }
     semaforo  { x (la riga di stop), ciclo: { verde, giallo, rosso }, fase, testa: { x, basso } }
     ostacolo  { tipo: 'pasacalle' | 'galibo' | 'viadotto' | 'senal' | 'valla', x0, x1, basso, alto, testo?, passo? }
               (basso/alto: px sopra l'asfalto; il viadotto ha una trave ogni `passo` px)
   creaCorsa(L, mondo) → { aggiorna(dt, g), disegna(ctx, v, tempo, fondo), veicoli, semafori, ostacoli } | null
════════════════════════════════════════════════════════════════ */
import { VEICOLI } from '../arte/traffico.js';
import { semaforo as spriteSemaforo } from '../arte/moda.js';
import { T } from '../motore/mondo.js';
import { Entita } from './entita.js';

// i tetti di ogni specie nella tela che guarda a destra: [da x, a x, y] (il camion: il cassone e, più basso, la cabina)
const TETTI = { buseta: [[2, 59, 2]], taxi: [[13, 33, 2]], camion: [[1, 56, 1], [58, 74, 5]], metroplus: [[1, 103, 2]] };
const ELASTICI = new Set(['buseta', 'metroplus']);
const COLORI = { buseta: ['#e8473c', '#2f7bd6', '#f08a24', '#3aa85a', '#8a4fd6'], camion: ['#e8473c', '#2f7bd6', '#3aa85a', '#f0c020'], moto: ['#e8473c', '#2f7bd6', '#1b1b22'] };
const ACC = 80, FRENO = 240;                       // px/s²: partono piano, frenano decisi

export function creaCorsa(L, mondo) {
  const C = L.corsa;
  if (!C) return null;
  let seme = 3; const rnd = () => ((seme = (seme * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const cache = {};
  const sprite = (specie, col, verso, casco) => {
    const k = `${specie}-${col}-${verso}-${casco}`;
    if (!cache[k]) {
      const c = VEICOLI[specie](col, casco);
      if (verso > 0) cache[k] = c;
      else { const s = document.createElement('canvas'); s.width = c.width; s.height = c.height; const x = s.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); cache[k] = s; }
    }
    return cache[k];
  };
  const semCache = {};
  const semSprite = (stato, n) => semCache[`${stato}${n}`] || (semCache[`${stato}${n}`] = spriteSemaforo(stato, n));

  const linee = C.linee.map((l, i) => ({ verso: 1, corsia: 0, fermate: [], fine: null, ...l, t: 0, prossimo: l.fase || 0, id: i }));
  const semafori = (C.semafori || []).map((s) => ({ ciclo: { verde: 6, giallo: 1.5, rosso: 4 }, ...s, t: s.fase || 0, stato: 'verde', resta: 0 }));
  const ostacoli = (C.ostacoli || []).map((o) => ({ ...o, y0: C.y - o.alto, y1: C.y - o.basso }));
  // le scatole che fanno male di ogni ostacolo (il viadotto: una per trave)
  const scatole = ostacoli.flatMap((o) => (o.tipo === 'viadotto'
    ? Array.from({ length: Math.floor((o.x1 - o.x0) / o.passo) + 1 }, (_, k) => ({ o, x0: o.x0 + k * o.passo, x1: o.x0 + k * o.passo + 8, y0: C.y - o.alto, y1: C.y - o.basso }))
    : [{ o, x0: o.x0, x1: o.x1, y0: o.y0, y1: o.y1 }]));
  const veicoli = [];
  // i marciapiedi rialzati sopra l'asfalto: si ridisegnano sopra i veicoli, che ci passano dietro
  const davanti = [], riga = Math.floor(C.y / T);
  for (let cy = riga - 4; cy < riga + 4; cy++) for (let cx = Math.floor(C.x0 / T); cx < Math.ceil(C.x1 / T); cx++) if (mondo.grezzo(cx, cy) === 1 && mondo.codice(cx, cy) !== 'A') davanti.push([cx * T, cy * T]);
  // l'asfalto della corsa: chi ci finisce sopra è come caduto
  mondo.letale = (v) => v.x > C.x0 && v.x < C.x1 && mondo.codice(Math.floor(v.x / T), Math.floor((v.y + 1) / T)) === 'A';

  function luce(s) {
    const { verde, giallo, rosso } = s.ciclo, tot = verde + giallo + rosso, tt = ((s.t % tot) + tot) % tot;
    if (tt < verde) return { stato: 'verde', resta: verde + giallo - tt };
    if (tt < verde + giallo) return { stato: 'giallo', resta: verde + giallo - tt };
    return { stato: 'rosso', resta: tot - tt };
  }
  const partenza = (l, w) => (l.verso > 0 ? C.x0 - w / 2 - 4 : C.x1 + w / 2 + 4);
  function nuovo(l) {
    const cols = l.colori || COLORI[l.specie] || ['#e8473c'], col = cols[Math.floor(rnd() * cols.length)];
    const casco = l.specie !== 'moto' || rnd() >= 0.3, img = sprite(l.specie, col, l.verso, casco);
    veicoli.push(new Entita({ x: partenza(l, img.width), y: C.y + l.corsia, w: img.width, h: img.height, img, v: l.vel, verso: l.verso, l, specie: l.specie,
                              fatte: new Set(), sosta: 0, finito: false, freccia: false }));
  }
  // i tetti di un veicolo, nel mondo (il primo è il più largo)
  const tetti = (q) => (TETTI[q.specie] || []).map((t) => {
    const sx = q.x - q.w / 2, a = q.verso > 0 ? t[0] : q.w - t[1], b = q.verso > 0 ? t[1] : q.w - t[0];
    return { x0: sx + a, x1: sx + b, y: q.y - q.h + t[2], vx: q.verso * q.v, elastico: ELASTICI.has(q.specie), q };
  });
  const tetto = (q) => tetti(q)[0] || null;

  return {
    veicoli, semafori, ostacoli, scatole, tetto,
    aggiorna(dt, g) {
      for (const s of semafori) { s.t += dt; const lu = luce(s); s.stato = lu.stato; s.resta = lu.resta; }
      // le linee mandano i loro veicoli a tempo (se all'inizio c'è posto)
      for (const l of linee) {
        l.t += dt;
        if (l.t < l.prossimo) continue;
        const w = sprite(l.specie, (l.colori || COLORI[l.specie] || ['#e8473c'])[0], l.verso, true).width, x = partenza(l, w);
        if (veicoli.some((q) => q.l.corsia === l.corsia && Math.abs(q.x - x) < (q.w + w) / 2 + 24)) { l.prossimo = l.t + 0.4; continue; }
        nuovo(l); l.prossimo = l.t + l.ogni;
      }
      // come vanno: la loro velocità, i paraderos, il rosso, chi c'è davanti; al capolinea accostano e restano
      const sopra = g.vito.piano && g.vito.piano.q;                     // il veicolo su cui sta Vito
      for (const q of veicoli) {
        const l = q.l, d = q.verso, muso = q.x + d * q.w / 2;
        let meta = l.vel;
        if (q.finito) meta = 0;
        else {
          if (l.fine != null) {                                         // il capolinea: la freccia, poi accosta e resta
            const dist = (l.fine - q.x) * d; q.freccia = dist < 240;
            meta = Math.min(meta, Math.sqrt(2 * FRENO * 0.6 * Math.max(0, dist)));
            if (dist < 1.5) { q.finito = true; q.v = 0; }
          }
          if (q === sopra) { const dist = (d > 0 ? C.x1 - q.w / 2 - 8 : C.x0 + q.w / 2 + 8) - q.x; meta = Math.min(meta, Math.sqrt(2 * FRENO * 0.6 * Math.max(0, dist * d))); }   // con Vito sopra non esce dalla strada
          if (q.sosta > 0) { q.sosta -= dt; meta = 0; }
          else for (const f of l.fermate) {
            if (q.fatte.has(f)) continue;
            const dist = (f.x - q.x) * d;
            if (dist < -2) { q.fatte.add(f); continue; }
            meta = Math.min(meta, Math.sqrt(2 * FRENO * 0.6 * Math.max(0, dist)));
            if (dist < 1.5) { q.sosta = f.sosta; q.fatte.add(f); q.v = 0; }
          }
          for (const s of semafori) {
            if (s.stato === 'verde') continue;
            const dist = (s.x - muso) * d;
            if (dist < -1 || (s.stato === 'giallo' && dist < (q.v * q.v) / (2 * FRENO) + 2)) continue;   // col giallo, se non ci si ferma più, si passa
            meta = Math.min(meta, Math.sqrt(2 * FRENO * 0.6 * Math.max(0, dist - 2)));
          }
          for (const o of veicoli) {
            if (o === q || o.l.corsia !== l.corsia || o.verso !== d) continue;
            const gap = (o.x - q.x) * d - (o.w + q.w) / 2;
            if (gap > -8 && gap < 140) meta = Math.min(meta, Math.max(0, o.v + (gap - 12) * 1.6));
          }
        }
        q.v += Math.sign(meta - q.v) * Math.min(Math.abs(meta - q.v), (meta > q.v ? ACC : FRENO) * dt);
        q.x += d * q.v * dt;
      }
      // si tolgono solo fuori dallo schermo e vuoti: usciti dalla strada, o fermi al capolinea lontano da Vito
      for (let i = veicoli.length - 1; i >= 0; i--) {
        const q = veicoli[i], lontano = Math.abs(q.x - g.vito.x) > 360 + q.w;
        if (q !== sopra && lontano && (q.finito || q.x < C.x0 - q.w - 60 || q.x > C.x1 + q.w + 60)) { q.togli(); veicoli.splice(i, 1); }
      }
      // i tetti, piattaforme che si muovono
      mondo.piani = veicoli.flatMap(tetti);
      // gli ostacoli sopra la strada, e l'asfalto
      const v = g.vito;
      if (v.invuln > 0 || v.feritoT > 0) return;                        // nel dash (d'ombra) si passa attraverso tutto
      const corpo = { x0: v.x - v.w / 2 + 1, x1: v.x + v.w / 2 - 1, y0: v.y - v.h + 1, y1: v.y - 1 };
      for (const b of scatole) if (corpo.x1 > b.x0 && corpo.x0 < b.x1 && corpo.y1 > b.y0 && corpo.y0 < b.y1) {
        g.ev('ostacolo', { x: v.x, y: v.y - 10, tipo: b.o.tipo }); g.ferisci(v, 1, g.ev, true); return;
      }
      for (const s of semafori) if (s.testa) {
        const x0 = s.testa.x - 4, y0 = C.y - s.testa.basso - 20;
        if (corpo.x1 > x0 && corpo.x0 < x0 + 9 && corpo.y1 > y0 && corpo.y0 < y0 + 20) { g.ev('ostacolo', { x: v.x, y: v.y - 10, tipo: 'semaforo' }); g.ferisci(v, 1, g.ev, true); return; }
      }
      if (v.aTerra && !v.piano && mondo.letale(v)) { g.ev('investitoStrada', { x: v.x, y: v.y - 8 }); g.ferisci(v, 1, g.ev, true); }
    },

    disegna(ctx, v, tempo, fondo = null) {
      const vis = (x0, x1) => x1 > v.x - 20 && x0 < v.x + 340;
      // i pali dei semafori (dietro i veicoli: stanno sul marciapiede di là)
      for (const s of semafori) if (s.testa && vis(s.testa.x - 50, s.testa.x + 50)) {
        const px = Math.round(s.x + 10 - v.x), cima = Math.round(C.y - s.testa.basso - 26 - v.y);
        ctx.fillStyle = '#3a3e48'; ctx.fillRect(px, cima, 3, Math.round(C.y - 18 - v.y) - cima); ctx.fillStyle = '#8a909c'; ctx.fillRect(px, cima, 1, Math.round(C.y - 18 - v.y) - cima);
        ctx.fillStyle = '#3a3e48'; ctx.fillRect(Math.min(px, Math.round(s.testa.x - v.x)), cima, Math.abs(px - Math.round(s.testa.x - v.x)) + 3, 2);
      }
      // i veicoli, dal fondo al davanti, solo dentro la strada
      ctx.save(); ctx.beginPath(); ctx.rect(C.x0 - v.x, C.y - 100 - v.y, C.x1 - C.x0, 120); ctx.clip();
      for (const q of [...veicoli].sort((a, b) => a.y - b.y)) {
        const sx = Math.round(q.x - q.w / 2 - v.x), sy = Math.round(q.y - q.h - v.y);
        if (sx > 340 || sx + q.w < -20) continue;
        ctx.drawImage(q.img, sx, sy);
        if (q.freccia && Math.floor(tempo * 4) % 2 === 0) {               // le quattro frecce: accosta al capolinea
          ctx.fillStyle = '#ffa020'; ctx.fillRect(q.verso > 0 ? sx + q.w - 4 : sx + 1, sy + q.h - 9, 3, 2); ctx.fillRect(q.verso > 0 ? sx + 1 : sx + q.w - 4, sy + q.h - 9, 3, 2);
        }
      }
      ctx.restore();
      if (fondo) for (const [x, y] of davanti) {                           // i marciapiedi davanti ai veicoli
        const sx = x - v.x, sy = y - v.y;
        if (sx > -T && sx < 330 && sy > -T && sy < 190) ctx.drawImage(fondo, x, y, T, T, sx, sy, T, T);
      }
      // le teste dei semafori sopra la strada, col loro conto alla rovescia
      for (const s of semafori) if (s.testa && vis(s.testa.x - 10, s.testa.x + 10)) {
        const tx = Math.round(s.testa.x - v.x), ty = Math.round(C.y - s.testa.basso - 20 - v.y), col = { verde: '#3aff6a', giallo: '#ffc020', rosso: '#ff3a30' }[s.stato];
        ctx.fillStyle = '#f0c020'; ctx.fillRect(tx - 5, ty - 1, 11, 22); ctx.fillStyle = '#16181e'; ctx.fillRect(tx - 4, ty, 9, 20);
        ['rosso', 'giallo', 'verde'].forEach((k, i) => { ctx.fillStyle = s.stato === k ? col : '#2a2c34'; ctx.fillRect(tx - 2, ty + 2 + i * 6, 5, 5); });
        const n = String(Math.min(9, Math.ceil(s.resta))); ctx.fillStyle = '#16181e'; ctx.fillRect(tx - 3, ty - 9, 7, 7);
        ctx.fillStyle = col; for (let i = 0; i < 15; i++) if (CIFRE[n][i] === '1') ctx.fillRect(tx - 1 + (i % 3), ty - 8 + Math.floor(i / 3), 1, 1);
      }
      // gli ostacoli
      for (const o of ostacoli) if (vis(o.x0 - 40, o.x1 + 40)) DISEGNA[o.tipo](ctx, o, v, C, tempo);
    },
  };
}

const LETTERE = { A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011',
  H: '101101111101101', I: '111010010010111', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', R: '110101110101101',
  S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', Y: '101101010010010', Z: '111001010100111', 2: '110001010100111', 3: '110001010001110',
  '.': '000000000000010', '!': '010010010000010', ' ': '000000000000000' };
const CIFRE = { 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110' };
const px = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const DISEGNA = {
  /* il pasacalle: la stoffa colorata tesa da un lato all'altro della strada con le corde, la scritta; il bordo sotto
     sventola. Pende all'altezza della testa: ci si passa accovacciati */
  pasacalle(ctx, o, v, C, tempo) {
    const [fondo, scritta] = o.colori || ['#e8473c', '#ffffff'], w = o.x1 - o.x0, y0 = C.y - o.alto, h = o.alto - o.basso, cima = y0 - 30;
    for (const x of [o.x0 - 22, o.x1 + 20]) { px(ctx, x - v.x, cima - v.y, 3, C.y - 18 - cima, '#a8a498'); px(ctx, x - v.x, cima - v.y, 1, C.y - 18 - cima, '#c8c4b8'); }
    for (const [a, b] of [[o.x0 - 20, o.x0], [o.x1, o.x1 + 21]]) for (let x = a; x <= b; x++) { const u = (x - a) / (b - a), yy = a < o.x0 ? cima + 2 + u * (y0 - cima - 2) : y0 + u * (cima + 2 - y0); px(ctx, x - v.x, yy - v.y, 1, 1, '#d8c8a0'); }
    px(ctx, o.x0 - 1 - v.x, y0 - 1 - v.y, w + 2, h + 1, '#1b1426');
    for (let x = 0; x < w; x++) {                                      // la stoffa: dritta in cima, il bordo sotto che sventola
      const giu = h - 1 + Math.round(Math.sin(tempo * 5 + (o.x0 + x) * 0.09) * 1.2);
      px(ctx, o.x0 + x - v.x, y0 - v.y, 1, giu, fondo); px(ctx, o.x0 + x - v.x, y0 + giu - v.y, 1, 1, '#1b1426');
    }
    px(ctx, o.x0 - v.x, y0 - v.y, w, 1, '#ffffff66');
    const t = o.testo || '', tx = Math.round(o.x0 + w / 2 - (t.length * 4 - 1) / 2);
    for (let k = 0; k < t.length; k++) { const g = LETTERE[t[k]] || LETTERE[' ']; for (let i2 = 0; i2 < 15; i2++) if (g[i2] === '1') px(ctx, tx + k * 4 + (i2 % 3) - v.x, y0 + Math.round(h / 2) - 2 + Math.floor(i2 / 3) - v.y, 1, 1, scritta); }
  },
  /* il gálibo: la sbarra a strisce gialle e nere sul portale (ALTURA MAX), prima della corsia del Metroplús: giù */
  galibo(ctx, o, v, C) {
    const w = o.x1 - o.x0, y0 = C.y - o.alto, h = o.alto - o.basso, cima = y0 - 22;
    for (const x of [o.x0 - 6, o.x1 + 3]) { px(ctx, x - v.x, cima - v.y, 3, C.y - 18 - cima, '#5a606c'); px(ctx, x - v.x, cima - v.y, 1, C.y - 18 - cima, '#8a909c'); }
    px(ctx, o.x0 - 6 - v.x, cima - v.y, w + 12, 3, '#5a606c');
    for (const x of [o.x0 + 2, o.x1 - 4]) px(ctx, x - v.x, cima + 3 - v.y, 1, y0 - cima - 3, '#3a3e48');
    px(ctx, o.x0 - 1 - v.x, y0 - 1 - v.y, w + 2, h + 2, '#1b1426');
    for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) px(ctx, o.x0 + x - v.x, y0 + y - v.y, 1, 1, Math.floor((x + y) / 4) % 2 ? '#1b1b1e' : '#f0c020');
    const t = 'ALTURA 3.2M', tx = Math.round(o.x0 + w / 2 - 22);
    px(ctx, tx - 2 - v.x, cima - 10 - v.y, 47, 8, '#f4f0ea'); px(ctx, tx - 2 - v.x, cima - 10 - v.y, 47, 1, '#e8473c');
    for (let k = 0; k < t.length; k++) { const g = LETTERE[t[k]] || LETTERE[' ']; for (let i2 = 0; i2 < 15; i2++) if (g[i2] === '1') px(ctx, tx + k * 4 + (i2 % 3) - v.x, cima - 8 + Math.floor(i2 / 3) - v.y, 1, 1, '#1b1426'); }
  },
  /* il viadotto del Metro sopra la strada: l'impalcato, i piloni dall'altra parte, le travi basse una dopo l'altra
     (giù, e restare giù finché si passa); ogni tanto sopra passa il treno, coi vagoni bianchi e la riga verde */
  viadotto(ctx, o, v, C, tempo) {
    const yT = C.y - o.alto, imp = yT - 26;
    for (let x = o.x0 - 30; x < o.x1 + 30; x += 64) { px(ctx, x - v.x, imp - v.y, 12, C.y - 18 - imp, '#9a968c'); px(ctx, x - v.x, imp - v.y, 2, C.y - 18 - imp, '#b8b4aa'); }
    const fase = ((tempo * 140) % (o.x1 - o.x0 + 400)) - 200, tx = o.x1 + 60 - fase;      // il treno, da destra a sinistra
    for (let k = 0; k < 3; k++) {
      const x0 = tx + k * 64;
      if (x0 + 62 < o.x0 - 40 || x0 > o.x1 + 40) continue;
      px(ctx, x0 - v.x, imp - 22 - v.y, 62, 20, '#f4f0ea'); px(ctx, x0 - v.x, imp - 22 - v.y, 62, 2, '#ffffff'); px(ctx, x0 - v.x, imp - 9 - v.y, 62, 3, '#3aa85a');
      for (let wx = x0 + 4; wx < x0 + 58; wx += 9) px(ctx, wx - v.x, imp - 18 - v.y, 6, 6, '#2a3448');
      px(ctx, x0 - 1 - v.x, imp - 23 - v.y, 1, 22, '#1b1426'); px(ctx, x0 + 62 - v.x, imp - 23 - v.y, 1, 22, '#1b1426');
    }
    px(ctx, o.x0 - 40 - v.x, imp - 2 - v.y, o.x1 - o.x0 + 80, 2, '#5a606c');                       // la ringhiera, il binario
    px(ctx, o.x0 - 40 - v.x, imp - v.y, o.x1 - o.x0 + 80, yT - imp, '#b8b4aa'); px(ctx, o.x0 - 40 - v.x, imp - v.y, o.x1 - o.x0 + 80, 2, '#d8d4ca');
    px(ctx, o.x0 - 40 - v.x, yT - 3 - v.y, o.x1 - o.x0 + 80, 3, '#8a867c');
    for (let x = o.x0; x <= o.x1; x += o.passo) {                     // le travi basse
      px(ctx, x - 1 - v.x, yT - 1 - v.y, 10, o.alto - o.basso + 2, '#1b1426');
      px(ctx, x - v.x, yT - v.y, 8, o.alto - o.basso, '#a8a498'); px(ctx, x - v.x, yT - v.y, 2, o.alto - o.basso, '#c8c4b8'); px(ctx, x + 6 - v.x, yT - v.y, 2, o.alto - o.basso, '#7a766c');
      px(ctx, x - v.x, C.y - o.basso - 3 - v.y, 8, 3, '#f0c020'); px(ctx, x + 2 - v.x, C.y - o.basso - 3 - v.y, 2, 3, '#1b1b1e'); px(ctx, x + 6 - v.x, C.y - o.basso - 3 - v.y, 2, 3, '#1b1b1e');
    }
  },
  /* la señal torcida: il palo dall'altra parte, piegato da qualche bus, sporge nella corsia all'altezza delle ginocchia
     col cartello giallo a frecce: si regge da sotto, ci si salta sopra */
  senal(ctx, o, v, C) {
    const piede = o.x0 - 20, yb = C.y - o.alto;
    px(ctx, piede - v.x, yb - v.y, 3, C.y - 18 - yb, '#7a808c'); px(ctx, piede - v.x, yb - v.y, 1, C.y - 18 - yb, '#b8bec8');
    px(ctx, piede - v.x, yb - v.y, o.x0 - piede, 3, '#7a808c'); px(ctx, piede - v.x, yb - v.y, o.x0 - piede, 1, '#b8bec8');
    const w = o.x1 - o.x0, h = o.alto - o.basso;
    px(ctx, o.x0 - 1 - v.x, yb - 1 - v.y, w + 2, h + 2, '#1b1426'); px(ctx, o.x0 - v.x, yb - v.y, w, h, '#f0c020');
    for (let k = 0; k < w - 3; k += 5) for (let i2 = 0; i2 < h - 2; i2++) px(ctx, o.x0 + 2 + k + Math.abs(i2 - (h - 3) / 2) - v.x, yb + 1 + i2 - v.y, 2, 1, '#1b1b1e');   // le frecce
  },
  /* la valla sul portale sopra la strada: arriva quasi ai tetti, non si salta e non ci si passa sotto: solo d'ombra */
  valla(ctx, o, v, C, tempo) {
    const w = o.x1 - o.x0, y0 = C.y - o.alto, h = o.alto - o.basso;
    px(ctx, o.x0 - 6 - v.x, y0 - 30 - v.y, 3, C.y - 18 - (y0 - 30), '#5a606c'); px(ctx, o.x1 + 3 - v.x, y0 - 30 - v.y, 3, C.y - 18 - (y0 - 30), '#5a606c');
    px(ctx, o.x0 - 6 - v.x, y0 - 30 - v.y, w + 12, 3, '#5a606c');
    px(ctx, o.x0 - 1 - v.x, y0 - 1 - v.y, w + 2, h + 2, '#1b1426'); px(ctx, o.x0 - v.x, y0 - v.y, w, h, '#a8327a'); px(ctx, o.x0 - v.x, y0 - v.y, w, 3, '#d0559c');
    for (let k = 0; k < h - 10; k += 9) px(ctx, o.x0 + 3 - v.x, y0 + 6 + k - v.y, w - 6, 4, k % 18 ? '#f4f0ea' : '#ffd040');
    if (Math.floor(tempo * 2) % 2) px(ctx, o.x0 + w / 2 - 1 - v.x, y0 + h - 6 - v.y, 3, 3, '#ffffff');
  },
};
