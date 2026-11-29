/* ════════════════════════════════════════════════════════════════
   LA STRADA DEL LIVELLO 2 (e la palestra):
     incroci     un tratto di strada col semaforo: col verde (e un po' col giallo, le moto) entrano i veicoli e
                 attraversano tutta la corsia, a livello della strada: chi c'è in mezzo lo prendono (fa male e lo
                 butta via). Col rosso non entra nessuno: è il momento di attraversare. Il pedonale ha i secondi.
                 Senza semaforo (il parcheggio): una macchina ogni tanto.
     serrande    le saracinesche che salgono e scendono a tempo: chiuse sono grate (solo l'ombra ci passa);
                 non si chiudono mai addosso a Vito
     sacchi      i sacchi da boxe che oscillano: chi li tocca vola via (non fa male: è una palestra)
   Un incrocio: { x0, x1, y, verso, ciclo, semaforo?, senzaSemaforo?, ogni?, veloce? (moltiplica la velocità) }. I veicoli si vedono
   solo nel loro tratto; i pieni rialzati sulla strada (marciapiedi, spartitraffico, banchine) stanno davanti a loro.
   creaStrada(LIVELLO, mondo) → { aggiorna(dt, g), disegna(ctx, v, tempo, fondo), veicoli, incroci, serrande, sacchi }
   g = { vito, ferisci, ev }
════════════════════════════════════════════════════════════════ */
import { VEICOLI } from '../arte/traffico.js';
import { semaforo as spriteSemaforo } from '../arte/moda.js';
import { T } from '../motore/mondo.js';
import { Entita } from './entita.js';

const SPECIE = [['taxi', 5, 140, 170], ['buseta', 3, 100, 125], ['moto', 3, 170, 205], ['camion', 1, 90, 110]];
const COLORI = ['#e8473c', '#2f7bd6', '#3aa85a', '#f08a24', '#8a4fd6'];
const sovrapposti = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

export function creaStrada(L, mondo) {
  let seme = 7; const rnd = () => ((seme = (seme * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const cache = {};
  const sprite = (specie, col, verso) => {
    const k = `${specie}-${col}-${verso}`;
    if (!cache[k]) {
      const c = VEICOLI[specie](col);
      if (verso > 0) cache[k] = c;
      else { const s = document.createElement('canvas'); s.width = c.width; s.height = c.height; const x = s.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); cache[k] = s; }
    }
    return cache[k];
  };
  const semCache = {};
  const semSprite = (stato, n) => semCache[`${stato}${n}`] || (semCache[`${stato}${n}`] = spriteSemaforo(stato, n));

  const incroci = (L.incroci || []).map((c) => ({ ciclo: { verde: 4, giallo: 1.2, rosso: 4.5 }, verso: 1, ...c, t: c.fase || 0, stato: 'rosso', prossimo: 0, giallaMoto: false }));
  const serrande = (L.serrande || []).map((s) => ({ aperta: 3, chiusa: 2.5, ...s, t: s.fase || 0, k: 0 }));      // k: quanto è giù (0 aperta, 1 chiusa)
  const sacchi = (L.sacchi || []).map((s) => ({ lungo: 22, ampiezza: 0.7, periodo: 2.2, fase: 0, ...s, ang: 0, attesa: 0 }));
  const veicoli = [];
  // i pieni rialzati sulla strada (dalle 4 righe sopra l'asfalto in giù, tranne l'asfalto): li si ridisegna sopra i veicoli, che passano dietro
  for (const c of incroci) {
    c.davanti = []; const riga = Math.floor(c.y / T);
    for (let cy = riga - 4; cy < riga + 4; cy++) for (let cx = Math.floor(c.x0 / T); cx < Math.ceil(c.x1 / T); cx++) if (mondo.grezzo(cx, cy) === 1 && mondo.codice(cx, cy) !== 'A') c.davanti.push([cx * T, cy * T]);
  }

  function nuovo(c, specieForzata = null) {
    let sp = SPECIE[0];
    if (specieForzata) sp = SPECIE.find((q) => q[0] === specieForzata);
    else { let n = rnd() * SPECIE.reduce((a, q) => a + q[1], 0); for (const q of SPECIE) { if ((n -= q[1]) < 0) { sp = q; break; } } }
    const col = COLORI[Math.floor(rnd() * COLORI.length)], img = sprite(sp[0], col, c.verso);
    const x = c.verso > 0 ? c.x0 - img.width / 2 - 8 : c.x1 + img.width / 2 + 8;
    veicoli.push(new Entita({ x, y: c.y, w: img.width, h: img.height, img, v: (sp[2] + rnd() * (sp[3] - sp[2])) * (c.veloce || 1), verso: c.verso, c, specie: sp[0], suonato: false }));
  }

  /* un incrocio: lo stato del semaforo e i secondi che mancano a cambiare (per il pedonale) */
  function luce(c) {
    const { verde, giallo, rosso } = c.ciclo, tot = verde + giallo + rosso, tt = ((c.t % tot) + tot) % tot;
    if (tt < verde) return { stato: 'verde', resta: verde + giallo - tt };
    if (tt < verde + giallo) return { stato: 'giallo', resta: verde + giallo - tt };
    return { stato: 'rosso', resta: tot - tt };
  }

  return {
    veicoli, incroci, serrande, sacchi, luce,
    aggiorna(dt, g) {
      const v = g.vito, corpo = { x0: v.x - v.w / 2, x1: v.x + v.w / 2, y0: v.y - v.h, y1: v.y };
      // i semafori e chi entra in strada
      for (const c of incroci) {
        c.t += dt;
        const l = luce(c), prima = c.stato; c.stato = l.stato; c.resta = l.resta;
        if (c.stato === 'verde' && c.t >= c.prossimo) { nuovo(c); c.prossimo = c.t + (c.ogni || 1.3) + rnd() * 1.4; }
        if (c.stato === 'giallo' && prima !== 'giallo' && rnd() < 0.5 && !c.senzaSemaforo) nuovo(c, 'moto');   // la moto che passa col giallo
      }
      // i veicoli: attraversano, e chi è in mezzo lo prendono
      for (const q of veicoli) {
        q.x += q.verso * q.v * dt;
        const fronte = q.x + q.verso * (q.w / 2 - 2);                     // solo il muso prende (non il dietro né il fianco)
        const muso = { x0: Math.min(fronte, fronte - q.verso * 10), x1: Math.max(fronte, fronte - q.verso * 10), y0: q.y - q.h + 3, y1: q.y + 2 };
        if (!q.suonato && v.aTerra && Math.abs(v.y - q.y) < 6 && (v.x - q.x) * q.verso > 0 && (v.x - q.x) * q.verso < 90) { q.suonato = true; g.ev('clacson', q); }
        const davanti = ((q.verso > 0 ? corpo.x0 : corpo.x1) - fronte) * q.verso > -2 && corpo.y1 > muso.y0 && corpo.y0 < muso.y1, primaDavanti = q.davantiPrima;
        q.davantiPrima = davanti;                                         // prende solo chi gli stava davanti (non chi gli arriva da dietro)
        if (primaDavanti && v.y > q.y - 8 && mondo.codice(Math.floor(v.x / T), Math.floor(q.y / T)) === 'A' && sovrapposti(corpo, muso) && v.invuln <= 0 && v.feritoT <= 0) {   // solo giù in strada, sopra l'asfalto
          const vitaPrima = v.vita;
          g.ferisci(v, 1, g.ev, false, q.x);
          if (vitaPrima > 1) { v.vx = q.verso * 230; v.vy = -250; v.aTerra = false; }   // l'ultimo colpo riporta alla ripresa: lì niente spinta
          g.ev('investitoStrada', { x: v.x, y: v.y - 10 });
        }
      }
      for (let i = veicoli.length - 1; i >= 0; i--) { const q = veicoli[i]; if (q.x < q.c.x0 - q.w - 40 || q.x > q.c.x1 + q.w + 40) { q.togli(); veicoli.splice(i, 1); } }
      // le saracinesche: aperta → scende (0,5 s) → chiusa (grata) → sale (0,5 s)
      for (const s of serrande) {
        s.t += dt;
        const tot = s.aperta + 0.5 + s.chiusa + 0.5, tt = ((s.t % tot) + tot) % tot;
        let k = tt < s.aperta ? 0 : tt < s.aperta + 0.5 ? (tt - s.aperta) / 0.5 : tt < s.aperta + 0.5 + s.chiusa ? 1 : 1 - (tt - s.aperta - 0.5 - s.chiusa) / 0.5;
        const sotto = corpo.x1 > s.x * T && corpo.x0 < (s.x + s.w) * T && corpo.y1 > s.y0 * T && corpo.y0 < (s.y1 + 1) * T;
        if (k >= 1 && sotto && s.k < 1) { k = 0.95; s.t -= dt; }                // non si chiude addosso a Vito: aspetta
        s.k = k;
        const chiusa = k >= 1;
        for (let cx = s.x; cx < s.x + s.w; cx++) for (let cy = s.y0; cy <= s.y1; cy++) mondo.imposta(cx, cy, chiusa ? 4 : 0);
      }
      // i sacchi da boxe
      for (const s of sacchi) {
        s.ang = s.ampiezza * Math.sin((g.tempo / s.periodo) * Math.PI * 2 + s.fase);
        s.bx = s.x + Math.sin(s.ang) * s.lungo; s.by = s.y + Math.cos(s.ang) * s.lungo;
        if (s.attesa > 0) { s.attesa -= dt; continue; }
        if (sovrapposti(corpo, { x0: s.bx - 4, x1: s.bx + 4, y0: s.by - 7, y1: s.by + 9 })) {
          if (v.vy > 0 && v.y < s.by - 2) {                              // da sopra: ci si rimbalza (è un sacco: morbido)
            v.vy = -310; v.aTerra = false; v.tuffo = false; v.tagliato = true; v.dashAria = true; s.attesa = 0.25; g.ev('sacco', { x: s.bx, y: s.by - 8 });
          } else {                                                       // di lato: spinge via
            const via = Math.sign(v.x - s.bx) || Math.sign(Math.cos(s.ang + Math.PI / 2)) || 1;
            v.vx = via * 210; v.vy = -170; v.aTerra = false; v.tuffo = false; s.attesa = 0.5; g.ev('sacco', { x: s.bx, y: s.by });
          }
        }
      }
    },
    disegna(ctx, v, tempo, fondo = null) {
      // le saracinesche (giù quanto k), con la cassa in cima
      for (const s of serrande) {
        const x = s.x * T - v.x, y = s.y0 * T - v.y, w = s.w * T, hTot = (s.y1 - s.y0 + 1) * T, h = Math.round(hTot * s.k);
        ctx.fillStyle = '#5a606c'; ctx.fillRect(x - 1, y - 4, w + 2, 4); ctx.fillStyle = '#b8bec8'; ctx.fillRect(x - 1, y - 4, w + 2, 1);
        for (let yy = 0; yy < h; yy += 2) { ctx.fillStyle = '#b8bec8'; ctx.fillRect(x, y + yy, w, 1); ctx.fillStyle = '#8a909c'; ctx.fillRect(x, y + yy + 1, w, 1); }
        if (h > 2) { ctx.fillStyle = '#3a3e48'; ctx.fillRect(x, y + h - 2, w, 2); ctx.fillStyle = '#1b1426'; ctx.fillRect(x - 1, y, 1, h); ctx.fillRect(x + w, y, 1, h); }
      }
      // i sacchi: la catena e il sacco di cuoio
      for (const s of sacchi) {
        const x0 = s.x - v.x, y0 = s.y - v.y, x1 = s.bx - v.x, y1 = s.by - v.y;
        ctx.fillStyle = '#8a909c'; for (let k = 0; k <= 10; k++) ctx.fillRect(Math.round(x0 + (x1 - x0) * k / 10), Math.round(y0 + (y1 - y0) * k / 10) - 7, 1, 1);
        // il sacco da boxe: cuoio rosso, le estremità arrotondate e scure, le fasce, le cinghie che salgono alla catena
        const bx = Math.round(x1), by = Math.round(y1);
        ctx.fillStyle = '#1b1426'; ctx.fillRect(bx - 5, by - 7, 10, 16); ctx.fillRect(bx - 4, by - 8, 8, 18);
        ctx.fillStyle = '#b8242a'; ctx.fillRect(bx - 4, by - 7, 8, 16); ctx.fillRect(bx - 3, by - 8, 6, 18);
        ctx.fillStyle = '#e04a4a'; ctx.fillRect(bx - 3, by - 6, 2, 14);
        ctx.fillStyle = '#7a1418'; ctx.fillRect(bx + 2, by - 6, 2, 14);
        ctx.fillStyle = '#16181c'; ctx.fillRect(bx - 3, by - 8, 6, 2); ctx.fillRect(bx - 3, by + 8, 6, 2); ctx.fillRect(bx - 4, by - 1, 8, 2);
        ctx.fillStyle = '#c8ccd4'; ctx.fillRect(bx - 3, by - 10, 1, 2); ctx.fillRect(bx + 2, by - 10, 1, 2); ctx.fillRect(bx - 1, by - 12, 2, 2);
      }
      // i semafori (col loro conto alla rovescia) e i veicoli
      for (const c of incroci) if (c.semaforo) {
        const img = semSprite(c.stato, Math.min(99, Math.ceil(c.resta || 0)));
        ctx.drawImage(img, Math.round(c.semaforo.x - 5 - v.x), Math.round(c.semaforo.y - img.height + 1 - v.y));
      }
      for (const q of [...veicoli].sort((a, b) => a.y - b.y)) {   // dal fondo al davanti; ognuno solo nel suo tratto
        const c = q.c, sx = Math.round(q.x - q.w / 2 - v.x), sy = Math.round(q.y - q.h - v.y + (Math.sin(tempo * 18 + q.x) > 0.7 ? -1 : 0));
        if (sx > 340 || sx + q.w < -20) continue;
        ctx.save(); ctx.beginPath(); ctx.rect(c.x0 - v.x, c.y - 60 - v.y, c.x1 - c.x0, 80); ctx.clip(); ctx.drawImage(q.img, sx, sy); ctx.restore();
      }
      if (fondo) {                                     // davanti ai veicoli: i marciapiedi e gli spartitraffico (una volta sola)
        const fatti = new Set();
        for (const c of incroci) for (const [x, y] of c.davanti) {
          const sx = x - v.x, sy = y - v.y, k = x * 7919 + y;
          if (fatti.has(k) || sx <= -T || sx >= 330 || sy <= -T || sy >= 190) continue;
          fatti.add(k); ctx.drawImage(fondo, x, y, T, T, sx, sy, T, T);
        }
      }
    },
  };
}
