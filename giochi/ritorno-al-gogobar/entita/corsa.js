/* ════════════════════════════════════════════════════════════════
   LA CORSA SUI TETTI (livello 2): il traffico a copione della Carrera 52. Ogni linea manda i suoi veicoli a tempo;
   vanno alla loro velocità, si fermano ai paraderos e al rosso, stanno dietro a chi hanno davanti; dove la linea
   finisce (FIN DE RUTA) accostano col lampeggiante e restano lì. Non spariscono mai sotto i piedi: si tolgono solo
   lontano dallo schermo e vuoti; e quello su cui sta Vito non esce dalla strada. I loro tetti sono piattaforme che si muovono
   (mondo.piani): Vito ci sta sopra, ci corre, salta da uno all'altro, e il salto si porta dietro la velocità del
   veicolo (entita/vito.js: trasporto). I tetti delle busetas e del Metroplús sono morbidi: col tuffo si rimbalza.
   Gli ostacoli sopra la strada (cose di Medellín, chiari tra tutto il resto: contorno scuro, colori loro, niente giallo
   come i taxi): la silleta della Feria de las Flores appesa con le corde (legno, mosaico di fiori, sopra la corona di
   fiori: non ci si sale), i pasacalles di stoffa, il puente vehicular (la soletta di cemento con la fascia bianca e
   rossa: giù e restare giù), il gálibo bianco e rosso con le catenelle, la testa del semaforo (tutti: giù), l'aviso
   che sporge da un palo sul suo braccio all'altezza delle ginocchia (la croce verde della droguería, i MINUTOS: salto,
   si regge di lato), la valla che arriva quasi al tetto (solo d'ombra, col dash). Si tocca col corpo disegnato: in piedi
   22 px sopra i piedi, accovacciati 15. Toccarli fa male e si riparte dall'ultimo marciapiede; cadere sull'asfalto è come cadere
   nel vuoto? No: giù in strada si cammina, ma un veicolo che prende Vito lo uccide (g.investi: si riparte dai musicanti).
   Nella strada, un tombino senza coperchio porta alla alcantarilla (la fogna): ci si cade dritti o a piedi.
   Le corse possono essere più d'una (la 52, la glorieta): L.corsa e/o L.corse = [...], ognuna col suo tratto e il suo
   asfalto. I tetti di tutte stanno insieme in mondo.piani; mondo.letale guarda tutte le strade.
   corsa = { x0, x1, y (l'asfalto, px), linee: [...], semafori: [...], ostacoli: [...], pioggia?, seme? }
     pioggia   la strada bagnata: i veicoli coi fari accesi, i loro riflessi sull'asfalto, gli spruzzi delle ruote
     linea     { specie, colori?, verso, vel, ogni, fase, corsia (dy), corsia2? (la corsia per chi sta dietro a chi, se
               due linee hanno quasi lo stesso dy), fermate: [{ x, sosta }], fine: x (il capolinea),
               riparte?: s (dal capolinea, vuoto da s secondi, se ne va fuori servizio: con Vito sopra si ferma),
               zigzag?: [dy da, dy a, periodo] (le moto che si infilano tra le corsie, avanti e indietro),
               sfondo?: true (l'altra mano della glorieta, di là: nella foschia, non ci si sale e non investe) }
     primoPiano?(ctx, v)  quel che sta sul marciapiede di qua (la pensilina, i cartelli): si disegna dopo i veicoli
     semaforo  { x (la riga di stop), ciclo: { verde, giallo, rosso }, fase, verso? (ferma solo chi va da quella parte),
               testa: { x, basso } (la testa sopra la strada: un ostacolo) | lato: { x } (sul palo di là: sfondo) }
     ostacolo  { tipo: 'silleta' | 'pasacalle' | 'puente' | 'galibo' | 'aviso' | 'valla' | 'senal' | 'sombrilla', x0, x1,
               basso, alto, testo?, icona?, colori? }  (basso/alto: px sopra l'asfalto)
   Un solo linguaggio: GIÙ sotto quel che PENDE dall'alto (corde, cavi, il ponte, il portale), e ha sempre una frangia sul
   bordo di sotto (fiori, nappe, catenelle, la fascia bianca e rossa) che segna la riga del pericolo; SALTO sopra quel che
   SALE DA SOTTO (la sombrilla dei venditori, sul suo palo). Ogni ostacolo ha la sua ombra, che lo stacca dal fondale
   creaCorse(L, mondo) → [{ aggiorna(dt, g), disegna(ctx, v, tempo, fondo), veicoli, semafori, ostacoli, piani, letale }]
   creaCorsa(L, mondo) → la prima (o null)
════════════════════════════════════════════════════════════════ */
import { VEICOLI } from '../arte/traffico.js';
import { semaforo as spriteSemaforo } from '../arte/moda.js';
import { T } from '../motore/mondo.js';
import { Entita } from './entita.js';

// i tetti di ogni specie nella tela che guarda a destra: [da x, a x, y] (il camion: il cassone e, più basso, la cabina)
const TETTI = { buseta: [[2, 59, 2]], taxi: [[13, 33, 2]], carro: [[13, 33, 2]], camion: [[1, 56, 1], [58, 74, 5]], metroplus: [[1, 103, 2]] };
const ELASTICI = new Set(['buseta', 'metroplus']);
const COLORI = { buseta: ['#e8473c', '#2f7bd6', '#f08a24', '#3aa85a', '#8a4fd6'], camion: ['#e8473c', '#2f7bd6', '#3aa85a', '#f0c020'], moto: ['#e8473c', '#2f7bd6', '#1b1b22'],
  carro: ['#e8473c', '#2f7bd6', '#f4f0ea', '#3a3e48', '#8a1a2a', '#2a8a6a'] };
// i fari e gli stop di ogni specie nella tela che guarda a destra (con la pioggia sono accesi e si specchiano sull'asfalto)
const FARI = { buseta: [57, 15], taxi: [42, 10], carro: [42, 10], camion: [73, 18], moto: [19, 12], metroplus: [100, 16] };
const STOP = { buseta: [2, 15], taxi: [2, 10], carro: [2, 10], camion: [1, 19], moto: [4, 13], metroplus: [1, 16] };
const ACC = 80, FRENO = 240;                       // px/s²: partono piano, frenano decisi
const ALTO_SU = 22, ALTO_GIU = 15;                 // quanto è alto Vito disegnato sopra i piedi: in piedi, accovacciato

/* tutte le corse del livello: in mezzo a una qualsiasi strada non è un posto sicuro dove riprendere (vito.js: sicuro) */
export function creaCorse(L, mondo) {
  const corse = [];
  for (const C of [L.corsa, ...(L.corse || [])]) if (C) unaCorsa(C, mondo, corse);      // (ognuna si mette in corse da sé)
  if (corse.length) mondo.letale = (v) => corse.some((c) => c.letale(v));
  return corse;
}
export const creaCorsa = (L, mondo) => creaCorse(L, mondo)[0] || null;

function unaCorsa(C, mondo, tutte) {
  let seme = C.seme ?? 3; const rnd = () => ((seme = (seme * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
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
  const semSprite = (stato, n, verso = 1) => {                          // (per chi va a sinistra il braccio guarda di là)
    const k = `${stato}${n}${verso}`;
    if (!semCache[k]) {
      const c = spriteSemaforo(stato, n); if (verso > 0) semCache[k] = c;
      else {                                                            // (il pedonale e i secondi però si leggono dritti)
        const s = document.createElement('canvas'); s.width = c.width; s.height = c.height; const x = s.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0);
        x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(c.width - 27, 45, 20, 13); x.drawImage(c, 7, 45, 20, 13, c.width - 27, 45, 20, 13); semCache[k] = s;
      }
    }
    return semCache[k];
  };

  const linee = C.linee.map((l, i) => ({ verso: 1, corsia: 0, fermate: [], fine: null, ...l, t: 0, prossimo: l.fase || 0, id: i }));
  const semafori = (C.semafori || []).map((s) => ({ ciclo: { verde: 6, giallo: 1.5, rosso: 4 }, ...s, t: s.fase || 0, stato: 'verde', resta: 0 }));
  for (const s of semafori) { const lu = luce(s); s.stato = lu.stato; s.resta = lu.resta; }
  const ostacoli = (C.ostacoli || []).map((o) => ({ ...o, y0: C.y - o.alto, y1: C.y - o.basso }));
  // le scatole che fanno male di ogni ostacolo
  const scatole = ostacoli.map((o) => ({ o, x0: o.x0, x1: o.x1, y0: o.y0, y1: o.y1 }));
  const veicoli = [];
  // i marciapiedi rialzati sopra l'asfalto: si ridisegnano sopra i veicoli, che ci passano dietro
  const davanti = [], riga = Math.floor(C.y / T);
  for (let cy = riga - 4; cy < riga + 4; cy++) for (let cx = Math.floor(C.x0 / T); cx < Math.ceil(C.x1 / T); cx++) if (mondo.grezzo(cx, cy) === 1 && mondo.codice(cx, cy) !== 'A') davanti.push([cx * T, cy * T]);
  // le colonne della strada vera (asfalto sotto, niente marciapiede sopra): solo lì un veicolo può prendere Vito
  const strada = new Set();
  for (let cx = Math.floor(C.x0 / T); cx < Math.ceil(C.x1 / T); cx++) if (mondo.codice(cx, riga) === 'A' && mondo.grezzo(cx, riga - 1) !== 1) strada.add(cx);
  // in mezzo alla strada: non è un posto sicuro dove riprendere (vito.js: sicuro)
  const letale = (v) => v.x > C.x0 && v.x < C.x1 && mondo.codice(Math.floor(v.x / T), Math.floor((v.y + 1) / T)) === 'A';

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
                              fatte: new Set(), sosta: 0, finito: false, freccia: false, fermoT: 0, ripartito: false, zt: l.zigzag ? rnd() * 10 : 0 }));   // (zt: solo le moto che si infilano; la 52 tiene i suoi colori)
  }
  // i tetti di un veicolo, nel mondo (il primo è il più largo)
  const tetti = (q) => (q.l.sfondo ? [] : TETTI[q.specie] || []).map((t) => {
    const sx = q.x - q.w / 2, a = q.verso > 0 ? t[0] : q.w - t[1], b = q.verso > 0 ? t[1] : q.w - t[0];
    return { x0: sx + a, x1: sx + b, y: q.y - q.h + t[2], vx: q.verso * q.v, elastico: ELASTICI.has(q.specie), q };
  });
  const tetto = (q) => tetti(q)[0] || null;

  let codaOmbra = 0;                                                    // un attimo d'ombra dopo il dash (per finire di passare la valla)
  const corsa = {
    C, veicoli, semafori, ostacoli, scatole, tetto, letale, piani: [], aPiedi: 0,
    aggiorna(dt, g) {
      for (const s of semafori) { s.t += dt; const lu = luce(s); s.stato = lu.stato; s.resta = lu.resta; }
      // Vito a piedi in strada (sull'asfalto, non sopra un veicolo): passano più macchine. Sale piano (1,5 s) e piano
      // torna com'era; solo le linee che passano e basta (taxi, carros, moto): quelle col capolinea ci lascerebbero la fila
      const v0 = g.vito, aPiedi = !v0.piano && v0.x > C.x0 && v0.x < C.x1 && strada.has(Math.floor(v0.x / T)) && v0.y > C.y - 24 && v0.y <= C.y + 2;
      corsa.aPiedi = Math.max(0, Math.min(1, corsa.aPiedi + (aPiedi ? dt / 1.5 : -dt / 3)));
      // le linee mandano i loro veicoli a tempo (se all'inizio c'è posto)
      for (const l of linee) {
        l.t += dt * (l.fine == null ? 1 + 2 * corsa.aPiedi : 1);
        if (l.t < l.prossimo) continue;
        const w = sprite(l.specie, (l.colori || COLORI[l.specie] || ['#e8473c'])[0], l.verso, true).width, x = partenza(l, w);
        if (veicoli.some((q) => (q.l.corsia2 ?? q.l.corsia) === (l.corsia2 ?? l.corsia) && Math.abs(q.x - x) < (q.w + w) / 2 + 24)) { l.prossimo = l.t + 0.4; continue; }
        nuovo(l); l.prossimo = l.t + l.ogni;
      }
      // come vanno: la loro velocità, i paraderos, il rosso, chi c'è davanti; al capolinea accostano e restano
      const sopra = g.vito.piano && g.vito.piano.q;                     // il veicolo su cui sta Vito
      for (const q of veicoli) {
        const l = q.l, d = q.verso, muso = q.x + d * q.w / 2;
        let meta = l.vel;
        if (l.zigzag) { const [a, b, per] = l.zigzag; q.zt += dt; q.y = C.y + a + (b - a) * (0.5 - 0.5 * Math.cos((q.zt / per) * Math.PI * 2)); }   // la moto si infila tra le corsie
        if (q.finito) {
          meta = 0;
          if (l.riparte != null) {                                      // al capolinea, vuoto da un po': se ne va, fuori servizio
            q.fermoT = q === sopra ? 0 : q.fermoT + dt;
            if (q.fermoT > l.riparte) { q.finito = false; q.ripartito = true; q.freccia = false; }
          }
        } else {
          if (q.ripartito && q === sopra) meta = 0;                     // fuori servizio: con Vito sopra si ferma (non porta più nessuno)
          if (l.fine != null && !q.ripartito) {                         // il capolinea: la freccia, poi accosta e resta
            const dist = (l.fine - q.x) * d; q.freccia = dist < 240;
            meta = Math.min(meta, Math.sqrt(2 * FRENO * 0.6 * Math.max(0, dist)));
            if (dist < 1.5) { q.finito = true; q.v = 0; }
          }
          if (q === sopra) { const dist = (d > 0 ? C.x1 - q.w / 2 - 8 : C.x0 + q.w / 2 + 8) - q.x; meta = Math.min(meta, Math.sqrt(2 * FRENO * 0.6 * Math.max(0, dist * d))); }   // con Vito sopra non esce dalla strada
          // Vito ci salta sopra mentre è fermo alla fermata: riparte subito (se c'era già sopra arrivando, la fermata è normale)
          const salito = q === sopra && !q.conVito && g.vito.aTerra; q.conVito = q === sopra;
          if (salito && q.sosta > 0.35) q.sosta = 0.35;
          if (q.sosta > 0) { q.sosta -= dt; meta = 0; }
          else for (const f of l.fermate) {
            if (q.fatte.has(f)) continue;
            const dist = (f.x - q.x) * d;
            if (dist < -2) { q.fatte.add(f); continue; }
            meta = Math.min(meta, Math.sqrt(2 * FRENO * 0.6 * Math.max(0, dist)));
            if (dist < 1.5) { q.sosta = f.sosta; q.fatte.add(f); q.v = 0; }
          }
          for (const s of semafori) {
            if (s.stato === 'verde' || (s.verso && s.verso !== d)) continue;   // (un semaforo con verso ferma solo chi va da quella parte)
            const dist = (s.x - muso) * d;
            if (dist < -1 || (s.stato === 'giallo' && dist < (q.v * q.v) / (2 * FRENO) + 2)) continue;   // col giallo, se non ci si ferma più, si passa
            meta = Math.min(meta, Math.sqrt(2 * FRENO * 0.6 * Math.max(0, dist - 2)));
          }
          for (const o of veicoli) {
            if (o === q || (o.l.corsia2 ?? o.l.corsia) !== (l.corsia2 ?? l.corsia) || o.verso !== d) continue;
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
      // i tetti, piattaforme che si muovono (quelli di tutte le corse)
      corsa.piani = veicoli.flatMap(tetti);
      mondo.piani = tutte.flatMap((c) => c.piani);
      // gli ostacoli sopra la strada, e l'asfalto
      const v = g.vito;
      codaOmbra = v.dashT > 0 ? 0.15 : codaOmbra - dt;
      if (v.dashT > 0 || codaOmbra > 0 || v.feritoT > 0 || v.graziaT > 0) return;   // d'ombra (il dash, e un attimo dopo) si passa attraverso tutto; e appena ripresi
      // il corpo com'è disegnato (gli ostacoli si toccano con la testa vera, non con la scatola dei piedi)
      const corpo = { x0: v.x - v.w / 2 + 1, x1: v.x + v.w / 2 - 1, y0: v.y - (v.accovacciato && v.aTerra ? ALTO_GIU : ALTO_SU), y1: v.y - 1 };
      for (const b of scatole) if (corpo.x1 > b.x0 && corpo.x0 < b.x1 && corpo.y1 > b.y0 && corpo.y0 < b.y1) {
        g.ev('ostacolo', { x: v.x, y: v.y - 10, tipo: b.o.tipo }); g.ferisci(v, 1, g.ev, true); return;
      }
      for (const s of semafori) if (s.testa) {
        const x0 = s.testa.x - 5, y0 = C.y - s.testa.basso - 22;
        if (corpo.x1 > x0 && corpo.x0 < x0 + 11 && corpo.y1 > y0 && corpo.y0 < y0 + 22) { g.ev('ostacolo', { x: v.x, y: v.y - 10, tipo: 'semaforo' }); g.ferisci(v, 1, g.ev, true); return; }
      }
      // giù in strada: il muso del veicolo che arriva addosso a Vito lo uccide. Solo sopra la strada vera (non sopra un
      // marciapiede, la banchina, il pozzo, il tombino), solo il muso, e solo se Vito un attimo prima gli stava davanti
      // (chi gli cammina dietro o di fianco e arriva al muso no)
      const inStrada = strada.has(Math.floor(v.x / T));
      for (const q of veicoli) {
        if (q.l.sfondo) continue;                                       // quelli di là, nella foschia
        const muso = q.x + q.verso * (q.w / 2 - 2), b0 = Math.min(muso, muso - q.verso * 10), b1 = Math.max(muso, muso - q.verso * 10), t0 = q.y - q.h + 4;
        const davanti = ((q.verso > 0 ? corpo.x0 : corpo.x1) - muso) * q.verso > -2;   // Vito (tutto o quasi) oltre il muso
        const viene = q.v > 2 && q.v - (v.vx + (v.aTerra ? 0 : v.trasporto || 0)) * q.verso > 0;   // (fermo, o con Vito che gli va via davanti, non investe: chi gli passa davanti al rosso no)
        const preso = q !== sopra && inStrada && viene && q.davantiPrima && corpo.x1 > b0 && corpo.x0 < b1 && corpo.y1 > t0 && corpo.y0 < q.y && v.y > t0 + 4;
        q.davantiPrima = davanti && corpo.y1 > t0 && corpo.y0 < q.y;
        if (preso) { g.investi(q); return; }
      }
    },

    disegna(ctx, v, tempo, fondo = null) {
      const vis = (x0, x1) => x1 > v.x - 20 && x0 < v.x + 340;
      if (!vis(C.x0 - 60, C.x1 + 60)) return;
      // i pali dei semafori (dietro i veicoli: stanno sul marciapiede di là)
      for (const s of semafori) if (s.testa && vis(s.testa.x - 50, s.testa.x + 50)) {
        const px = Math.round(s.x + 10 - v.x), cima = Math.round(C.y - s.testa.basso - 26 - v.y);
        ctx.fillStyle = '#3a3e48'; ctx.fillRect(px, cima, 3, Math.round(C.y - PIEDE - v.y) - cima); ctx.fillStyle = '#8a909c'; ctx.fillRect(px, cima, 1, Math.round(C.y - PIEDE - v.y) - cima);
        ctx.fillStyle = '#3a3e48'; ctx.fillRect(Math.min(px, Math.round(s.testa.x - v.x)), cima, Math.abs(px - Math.round(s.testa.x - v.x)) + 3, 2);
      }
      // i semafori sul palo di là (per chi va dall'altra parte): sfondo, col pedonale e i secondi; nella foschia come quei veicoli
      for (const s of semafori) if (s.lato && vis(s.lato.x - 50, s.lato.x + 50)) {
        const img = lontano(semSprite(s.stato, Math.min(99, Math.ceil(s.resta || 0)), s.verso || 1), C.foschia);
        ctx.drawImage(img, Math.round(s.lato.x - (s.verso < 0 ? img.width - 6 : 6) - v.x), Math.round(C.y - PIEDE - img.height - v.y));
      }
      // i sostegni degli ostacoli (pali, piloni, corde): stanno dall'altra parte della strada, dietro i veicoli
      for (const o of ostacoli) if (DIETRO[o.tipo] && vis(o.x0 - 60, o.x1 + 60)) DIETRO[o.tipo](ctx, o, v, C, tempo);
      // i veicoli, dal fondo al davanti, solo dentro la strada: prima quelli di là, nella foschia; con la pioggia, sotto
      // ognuno il suo riflesso sull'asfalto bagnato, e sopra i fari accesi
      ctx.save(); ctx.beginPath(); ctx.rect(C.x0 - v.x, C.y - 100 - v.y, C.x1 - C.x0, 120); ctx.clip();
      const ordine = [...veicoli].sort((a, b) => (a.l.sfondo ? 0 : 1) - (b.l.sfondo ? 0 : 1) || a.y - b.y);
      const visti = ordine.filter((q) => { const sx = q.x - q.w / 2 - v.x; return sx < 340 && sx + q.w > -40; });
      if (C.pioggia) for (const q of visti) ctx.drawImage(riflesso(q.img, q.l.sfondo), Math.round(q.x - q.w / 2 - v.x), Math.round(q.y - v.y));
      for (const q of visti) {
        const sx = Math.round(q.x - q.w / 2 - v.x), sy = Math.round(q.y - q.h - v.y);
        ctx.drawImage(q.l.sfondo ? lontano(q.img, C.foschia) : q.img, sx, sy);
        if (C.pioggia) luci(ctx, q, sx, sy, tempo);
        if (q.freccia && Math.floor(tempo * 4) % 2 === 0) {               // le quattro frecce: accosta al capolinea
          ctx.fillStyle = '#ffa020'; ctx.fillRect(q.verso > 0 ? sx + q.w - 4 : sx + 1, sy + q.h - 9, 3, 2); ctx.fillRect(q.verso > 0 ? sx + 1 : sx + q.w - 4, sy + q.h - 9, 3, 2);
        }
      }
      ctx.restore();
      if (fondo) for (const [x, y] of davanti) {                           // i marciapiedi davanti ai veicoli
        const sx = x - v.x, sy = y - v.y;
        if (sx > -T && sx < 330 && sy > -T && sy < 190) ctx.drawImage(fondo, x, y, T, T, sx, sy, T, T);
      }
      if (C.primoPiano) C.primoPiano(ctx, v);                              // le cose sul marciapiede di qua, davanti ai veicoli
      // le teste dei semafori sopra la strada, col loro conto alla rovescia
      for (const s of semafori) if (s.testa && vis(s.testa.x - 10, s.testa.x + 10)) {
        const tx = Math.round(s.testa.x - v.x), ty = Math.round(C.y - s.testa.basso - 20 - v.y), col = { verde: '#3aff6a', giallo: '#ffc020', rosso: '#ff3a30' }[s.stato];
        ctx.fillStyle = '#1b1426'; ctx.fillRect(tx - 6, ty - 2, 13, 24); ctx.fillStyle = '#f4f0ea'; ctx.fillRect(tx - 5, ty - 1, 11, 22); ctx.fillStyle = '#16181e'; ctx.fillRect(tx - 4, ty, 9, 20);
        ['rosso', 'giallo', 'verde'].forEach((k, i) => { ctx.fillStyle = s.stato === k ? col : '#2a2c34'; ctx.fillRect(tx - 2, ty + 2 + i * 6, 5, 5); });
        const n = String(Math.min(9, Math.ceil(s.resta))); ctx.fillStyle = '#16181e'; ctx.fillRect(tx - 3, ty - 9, 7, 7);
        ctx.fillStyle = col; for (let i = 0; i < 15; i++) if (CIFRE[n][i] === '1') ctx.fillRect(tx - 1 + (i % 3), ty - 8 + Math.floor(i / 3), 1, 1);
        if (C.pioggia) { ctx.fillStyle = col; ctx.globalAlpha = 0.25; ctx.fillRect(tx - 5, ty + 23, 11, 1); ctx.globalAlpha = 1; }   // la luce sul bordo bagnato
      }
      // gli ostacoli
      for (const o of ostacoli) if (DISEGNA[o.tipo] && vis(o.x0 - 40, o.x1 + 40)) {
        ctx.fillStyle = 'rgba(10,8,22,0.3)'; ctx.fillRect(Math.round(o.x0 + 2 - v.x), Math.round(o.y0 + 2 - v.y), o.x1 - o.x0, o.y1 - o.y0);   // l'ombra
        DISEGNA[o.tipo](ctx, o, v, C, tempo);
      }
    },
  };
  tutte.push(corsa);
  return corsa;
}

/* con la pioggia: il riflesso del veicolo sull'asfalto bagnato (capovolto, che sfuma), i fari accesi col loro cono, gli
   stop rossi, le strisce di luce che si specchiano sotto, gli spruzzi delle ruote */
const RIFLESSI = new WeakMap(), LONTANI = new WeakMap();
function riflesso(img, sfondo) {
  const k = RIFLESSI.get(img) || {}; if (k[sfondo ? 1 : 0]) return k[sfondo ? 1 : 0];
  const H = 14, c = document.createElement('canvas'); c.width = img.width; c.height = H;
  const x = c.getContext('2d'); x.translate(0, img.height); x.scale(1, -1); x.drawImage(img, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0);
  x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(70,90,130,0.45)'; x.fillRect(0, 0, c.width, H);
  x.globalCompositeOperation = 'destination-in';
  const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, `rgba(0,0,0,${sfondo ? 0.2 : 0.42})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = gr; x.fillRect(0, 0, c.width, H);
  for (let y = 1; y < H; y += 2) x.clearRect(0, y, c.width, 1);                          // a righe, come l'acqua che si muove
  k[sfondo ? 1 : 0] = c; RIFLESSI.set(img, k); return c;
}
function lontano(img, foschia = 'rgba(64,78,100,0.5)') {                                 // l'altra mano della glorieta, nella pioggia
  if (LONTANI.has(img)) return LONTANI.get(img);
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = foschia; x.fillRect(0, 0, c.width, c.height);
  LONTANI.set(img, c); return c;
}
function luci(ctx, q, sx, sy, tempo) {
  const f = FARI[q.specie], b = STOP[q.specie]; if (!f) return;
  const d = q.verso, fx = sx + (d > 0 ? f[0] : q.w - f[0] - 2), fy = sy + f[1], bx = sx + (d > 0 ? b[0] : q.w - b[0] - 2), by = sy + b[1], k = q.l.sfondo ? 0.5 : 1;
  const terra = Math.round(sy + q.h);
  ctx.globalAlpha = 0.1 * k; ctx.fillStyle = '#fff0b8';                                    // il cono dei fari nella pioggia
  ctx.beginPath(); ctx.moveTo(fx + 1, fy); ctx.lineTo(fx + 1 + d * 30, fy - 4); ctx.lineTo(fx + 1 + d * 30, fy + 7); ctx.lineTo(fx + 1, fy + 2); ctx.fill();
  ctx.globalAlpha = 0.3 * k; for (let y = terra; y < terra + 12; y += 2) { ctx.fillStyle = '#ffe8a0'; ctx.fillRect(fx + ((y >> 1) % 2), y, 2, 1); ctx.fillStyle = '#ff5a40'; ctx.fillRect(bx + ((y >> 1) % 2), y, 2, 1); }   // le strisce sull'asfalto
  ctx.globalAlpha = k; ctx.fillStyle = '#fffbe0'; ctx.fillRect(fx, fy, 2, 2); ctx.fillStyle = '#ff4a3a'; ctx.fillRect(bx, by, 2, 2);
  if (q.v > 30 && !q.l.sfondo) {                                                             // gli spruzzi dietro le ruote
    ctx.fillStyle = '#dce6f0';
    for (let n = 0; n < 6; n++) {
      const u = ((tempo * 3 + n / 6 + q.zt) % 1), rx = d > 0 ? sx + 3 : sx + q.w - 3;
      ctx.globalAlpha = 0.55 * (1 - u); ctx.fillRect(Math.round(rx - d * u * 14), Math.round(terra - 2 - Math.sin(u * Math.PI) * 4 - (n % 2)), 1, 1);
    }
  }
  ctx.globalAlpha = 1;
}

const LETTERE = { A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011',
  H: '101101111101101', I: '111010010010111', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', R: '110101110101101',
  S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', Y: '101101010010010', Z: '111001010100111', 2: '110001010100111', 3: '110001010001110',
  '.': '000000000000010', '!': '010010010000010', ' ': '000000000000000' };
const CIFRE = { 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110' };
const px = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const contorno = (ctx, x, y, w, h, v) => px(ctx, x - 1 - v.x, y - 1 - v.y, w + 2, h + 2, '#1b1426');
const scrivi5 = (ctx, t, x, y, col, v) => { for (let k = 0; k < t.length; k++) { const g = LETTERE[t[k]] || LETTERE[' ']; for (let i = 0; i < 15; i++) if (g[i] === '1') px(ctx, x + k * 4 + (i % 3) - v.x, y + Math.floor(i / 3) - v.y, 1, 1, col); } };
const FIORI = ['#f0c020', '#e84a8a', '#ffffff', '#f08a24', '#e8473c', '#b04ad0', '#ff9ac8'];
const h1 = (a, b) => { let n = (a * 374761393 + b * 668265263) | 0; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
/* i sostegni, dietro i veicoli. Stanno sul marciapiede di là (arte/stanze-moda.js: marciapiedeLontano, da 16 a 6 px sopra
   l'asfalto): il piede a PIEDE px sopra l'asfalto, appena prima del cordolo, così non restano appesi */
const PIEDE = 10;
const palo = (ctx, x, cima, C, v, col = '#8a909c') => { px(ctx, x - v.x, cima - v.y, 3, C.y - PIEDE - cima, col); px(ctx, x - v.x, cima - v.y, 1, C.y - PIEDE - cima, '#c8ccd4'); px(ctx, x + 2 - v.x, cima - v.y, 1, C.y - PIEDE - cima, '#4a4e58'); };
const corda = (ctx, a, ya, b, yb, v) => { for (let x = Math.min(a, b); x <= Math.max(a, b); x++) { const u = (x - a) / (b - a); px(ctx, x - v.x, ya + (yb - ya) * u + Math.sin(u * Math.PI) * 3 - v.y, 1, 1, '#d8c8a0'); } };
const DIETRO = {
  valla(ctx, o, v, C) { const y0 = C.y - o.alto; palo(ctx, o.x0 - 6, y0 - 30, C, v, '#5a606c'); palo(ctx, o.x1 + 3, y0 - 30, C, v, '#5a606c'); },
  silleta(ctx, o, v, C) {
    const cima = C.y - o.alto - 18, yt = C.y - o.basso - 12;
    palo(ctx, o.x0 - 22, cima, C, v); palo(ctx, o.x1 + 20, cima, C, v);
    corda(ctx, o.x0 - 20, cima + 1, o.x0 + 2, yt, v); corda(ctx, o.x1 + 20, cima + 1, o.x1 - 2, yt, v);
  },
  pasacalle(ctx, o, v, C) {
    const cima = C.y - o.alto - 18, yt = C.y - o.alto;
    palo(ctx, o.x0 - 22, cima, C, v); palo(ctx, o.x1 + 20, cima, C, v);
    corda(ctx, o.x0 - 20, cima + 1, o.x0, yt, v); corda(ctx, o.x1 + 20, cima + 1, o.x1, yt, v);
  },
  galibo(ctx, o, v, C) {
    const cima = C.y - o.alto - 16;
    palo(ctx, o.x0 - 8, cima, C, v, '#5a606c'); palo(ctx, o.x1 + 5, cima, C, v, '#5a606c');
    contorno(ctx, o.x0 - 8, cima, o.x1 - o.x0 + 16, 3, v); px(ctx, o.x0 - 8 - v.x, cima - v.y, o.x1 - o.x0 + 16, 3, '#5a606c');
    for (const x of [o.x0 + 3, o.x1 - 4]) px(ctx, x - v.x, cima + 3 - v.y, 1, 14, '#3a3e48');
  },
  puente(ctx, o, v, C) {                                              // i piloni dall'altra parte
    for (const x of [o.x0 + 6, o.x1 - 18]) { contorno(ctx, x, C.y - o.basso, 12, o.basso - PIEDE, v); px(ctx, x - v.x, C.y - o.basso - v.y, 12, o.basso - PIEDE, '#8a867c'); px(ctx, x - v.x, C.y - o.basso - v.y, 3, o.basso - PIEDE, '#a8a498'); }
  },
  aviso(ctx, o, v, C) {
    palo(ctx, o.x0 - 26, C.y - o.alto - 6, C, v, '#5a606c');
  },
  senal(ctx, o, v, C) {                                               // il portale: i due pali e la trave a traliccio
    const cima = C.y - o.alto - 12;
    palo(ctx, o.x0 - 12, cima, C, v, '#5a606c'); palo(ctx, o.x1 + 9, cima, C, v, '#5a606c');
    contorno(ctx, o.x0 - 13, cima, o.x1 - o.x0 + 26, 5, v); px(ctx, o.x0 - 13 - v.x, cima - v.y, o.x1 - o.x0 + 26, 5, '#5a606c');
    px(ctx, o.x0 - 13 - v.x, cima - v.y, o.x1 - o.x0 + 26, 1, '#8a909c'); px(ctx, o.x0 - 13 - v.x, cima + 4 - v.y, o.x1 - o.x0 + 26, 1, '#3a3e48');
    for (let x = o.x0 - 12; x < o.x1 + 12; x += 6) { px(ctx, x - v.x, cima + 1 - v.y, 1, 3, '#3a3e48'); px(ctx, x + 2 - v.x, cima + 2 - v.y, 2, 1, '#3a3e48'); }
  },
  /* la chaza del mango biche, tutta qui dietro: la carretilla sul marciapiede di là (più bassa dei tetti, sparisce dietro
     una buseta), il palo e la sombrilla, che spunta qualche px sopra il tetto. Dietro i veicoli, così un bus le passa
     davanti senza tagliarla, e tra il tetto e la cupola si vede sempre il palo: non galleggia */
  sombrilla(ctx, o, v, C, tempo) {
    const cx = Math.round((o.x0 + o.x1) / 2), ya = C.y - o.alto, yb = C.y - o.basso, h = yb - ya, piede = C.y - PIEDE;
    const c0 = cx - 10, cw = 20, yv = piede - 14, yp = piede - 9;                 // la carretilla: vetrina da yv, pannello da yp
    px(ctx, c0 - 2 - v.x, piede - 1 - v.y, cw + 4, 2, 'rgba(10,8,22,0.3)');                                       // l'ombra a terra
    // il palo, dalla cupola giù fino dentro la carretilla
    px(ctx, cx - 2 - v.x, yb - v.y, 4, yv - yb, '#1b1426'); px(ctx, cx - 1 - v.x, yb - v.y, 2, yv - yb, '#8a909c'); px(ctx, cx - 1 - v.x, yb - v.y, 1, yv - yb, '#d8dce4');
    // le ruote e il manico
    for (const x of [c0 + 2, c0 + cw - 6]) { px(ctx, x - v.x, piede - 4 - v.y, 4, 4, '#1b1426'); px(ctx, x + 1 - v.x, piede - 3 - v.y, 2, 2, '#8a909c'); }
    px(ctx, c0 + cw - v.x, yp + 1 - v.y, 4, 1, '#1b1426'); px(ctx, c0 + cw + 3 - v.x, yp - 1 - v.y, 1, 3, '#1b1426');
    // il pannello coi colori della bandiera, e la scritta
    contorno(ctx, c0, yp, cw, 5, v); px(ctx, c0 - v.x, yp - v.y, cw, 5, '#f0c020'); px(ctx, c0 - v.x, yp + 3 - v.y, cw, 1, '#2f6ad0'); px(ctx, c0 - v.x, yp + 4 - v.y, cw, 1, '#d8352c');
    px(ctx, c0 - v.x, yp - v.y, cw, 1, '#fff0a0');
    // la vetrina: i vasitos di mango biche, papaya e sandía
    contorno(ctx, c0 + 1, yv, cw - 2, 5, v); px(ctx, c0 + 1 - v.x, yv - v.y, cw - 2, 5, '#bfe4ee'); px(ctx, c0 + 1 - v.x, yv - v.y, cw - 2, 1, '#f4f0ea');
    ['#8ac040', '#f0a020', '#e8476a', '#8ac040', '#f0a020', '#8ac040'].forEach((col, k) => { px(ctx, c0 + 2 + k * 3 - v.x, yv + 2 - v.y, 2, 3, '#f4f0ea'); px(ctx, c0 + 2 + k * 3 - v.x, yv + 2 - v.y, 2, 2, col); });
    // la cupola: spicchi rossi e bianchi che convergono sul pomo, contorno scuro, orlo a festoni
    const R = Math.round((o.x1 - o.x0) / 2) + 3;
    for (let y = 0; y < h; y++) {
      const u = (y + 1) / h, mezza = Math.max(1, Math.round(R * Math.sqrt(1 - (1 - u) * (1 - u))));
      px(ctx, cx - mezza - 1 - v.x, ya + y - v.y, mezza * 2 + 2, 1, '#1b1426');
      for (let x = -mezza; x < mezza; x++) {
        const k = Math.floor(((x + 0.5) / mezza) * 3 + 3), bianco = k % 2 === 1, luce = y < h / 2 && x < 0;
        px(ctx, cx + x - v.x, ya + y - v.y, 1, 1, bianco ? (luce ? '#ffffff' : '#ece4d8') : (luce ? '#f05a48' : '#d8352c'));
      }
    }
    px(ctx, cx - R - 1 - v.x, yb - v.y, R * 2 + 2, 1, '#1b1426');
    for (let k = 0; k < 6; k++) px(ctx, cx - R + Math.round(k * R / 3) + 1 - v.x, yb - v.y, Math.round(R / 3) - 2, 1, k % 2 ? '#ece4d8' : '#b02a22');   // i festoni
    px(ctx, cx - 1 - v.x, ya - 3 - v.y, 2, 3, '#1b1426'); px(ctx, cx - v.x, ya - 3 - v.y, 1, 2, '#d8dce4');                           // il pomo
  },
};
/* i corpi degli ostacoli, davanti */
const DISEGNA = {
  /* la silleta della Feria de las Flores: il telaio di legno, il mosaico di fiori con la scritta, la corona di fiori sopra */
  silleta(ctx, o, v, C, tempo) {
    const w = o.x1 - o.x0, yb = C.y - o.basso, yt = yb - 12;
    contorno(ctx, o.x0, yt, w, 12, v);
    px(ctx, o.x0 - v.x, yt - v.y, w, 12, '#8a5a3a'); px(ctx, o.x0 - v.x, yt - v.y, w, 1, '#b07a4a'); px(ctx, o.x0 - v.x, yb - 1 - v.y, w, 1, '#5a3a24');
    for (let y = yt + 2; y < yb - 2; y++) for (let x = o.x0 + 2; x < o.x1 - 2; x++) {       // il mosaico: foglie e fiori fitti
      const q = h1(x, y);
      px(ctx, x - v.x, y - v.y, 1, 1, q < 0.5 ? FIORI[Math.floor(h1(x >> 1, y >> 1) * FIORI.length)] : q < 0.8 ? '#3a8a2a' : '#2a6a2a');
    }
    const t = o.testo || '', tx = Math.round(o.x0 + w / 2 - (t.length * 4 - 1) / 2), ty = yt + 3;
    px(ctx, tx - 2 - v.x, ty - 1 - v.y, t.length * 4 + 3, 7, '#5a3a24');                     // la fascia della scritta, di fiori bianchi su legno scuro
    scrivi5(ctx, t, tx, ty, '#ffffff', v);
    for (let x = o.x0 + 1; x < o.x1 - 1; x += 3) {                                             // la ghirlanda che pende: la riga del pericolo
      const col = FIORI[Math.floor(h1(x, 11) * FIORI.length)];
      px(ctx, x - v.x, yb - v.y, 1, 1, '#3a8a2a'); px(ctx, x - 1 - v.x, yb + 1 - v.y, 3, 2, '#1b1426'); px(ctx, x - v.x, yb + 1 - v.y, 1, 1, col);
    }
    for (const x of [o.x0, o.x1 - 2]) { contorno(ctx, x, yt - 6, 2, 18, v); px(ctx, x - v.x, yt - 6 - v.y, 2, 18, '#6a4a2a'); }   // i due bastoni della silleta (non scendono sotto il telaio)
    for (let x = o.x0; x < o.x1; x += 3) {                                                     // la corona di fiori che trabocca
      const hgt = 3 + Math.floor(h1(x, 7) * 5), col = FIORI[Math.floor(h1(x, 3) * FIORI.length)];
      px(ctx, x - v.x, yt - hgt - v.y, 1, hgt, '#3a8a2a');
      contorno(ctx, x - 1, yt - hgt - 2, 3, 3, v); px(ctx, x - 1 - v.x, yt - hgt - 2 - v.y, 3, 3, col); px(ctx, x - v.x, yt - hgt - 1 - v.y, 1, 1, '#ffe8a0');
    }
  },
  /* il pasacalle di stoffa: la scritta, il bordo sotto che sventola */
  pasacalle(ctx, o, v, C, tempo) {
    const [fondo, scritta] = o.colori || ['#e8473c', '#ffffff'], w = o.x1 - o.x0, y0 = C.y - o.alto, h = o.alto - o.basso;
    contorno(ctx, o.x0, y0, w, h, v);
    for (let x = 0; x < w; x++) {
      const giu = h - 1 + Math.round(Math.sin(tempo * 5 + (o.x0 + x) * 0.09) * 1.2);
      px(ctx, o.x0 + x - v.x, y0 - v.y, 1, giu, fondo); px(ctx, o.x0 + x - v.x, y0 + giu - v.y, 1, 1, '#1b1426');
    }
    px(ctx, o.x0 - v.x, y0 - v.y, w, 1, '#ffffff88'); px(ctx, o.x0 - v.x, y0 + 2 - v.y, w, 1, '#ffffff55');
    for (let x = o.x0 + 2; x < o.x1 - 1; x += 4) { px(ctx, x - v.x, y0 + h - v.y, 1, 3, '#1b1426'); px(ctx, x - 1 - v.x, y0 + h + 2 - v.y, 3, 2, '#f0c040'); }   // le nappe: la riga del pericolo
    scrivi5(ctx, o.testo || '', Math.round(o.x0 + w / 2 - ((o.testo || '').length * 4 - 1) / 2), y0 + Math.round(h / 2) - 2, scritta, v);
  },
  /* il puente vehicular visto di fianco: la soletta di cemento, la fascia bianca e rossa del limite d'altezza, la ringhiera sopra */
  puente(ctx, o, v, C) {
    const w = o.x1 - o.x0, yb = C.y - o.basso, yt = C.y - o.alto, rg = yt + 6;
    contorno(ctx, o.x0, rg, w, yb - rg, v);
    px(ctx, o.x0 - v.x, rg - v.y, w, yb - rg, '#b0aca2'); px(ctx, o.x0 - v.x, rg - v.y, w, 2, '#d0ccc2'); px(ctx, o.x0 - v.x, yb - 6 - v.y, w, 2, '#8a867c');
    for (let x = 0; x < w; x++) px(ctx, o.x0 + x - v.x, yb - 4 - v.y, 1, 4, Math.floor((x + (o.x0 & 7)) / 4) % 2 ? '#f4f0ea' : '#e8473c');   // la fascia del limite
    const t = 'ALTURA 3.2M', tx = Math.round(o.x0 + w / 2 - 22);
    px(ctx, tx - 2 - v.x, rg + 4 - v.y, 47, 8, '#1b1426'); px(ctx, tx - 1 - v.x, rg + 5 - v.y, 45, 6, '#f4f0ea'); scrivi5(ctx, t, tx, rg + 5, '#1b1426', v);
    px(ctx, o.x0 - v.x, yt - v.y, w, 1, '#5a606c'); for (let x = o.x0; x < o.x1; x += 4) px(ctx, x - v.x, yt - v.y, 1, 6, '#5a606c');   // la ringhiera
  },
  /* il gálibo: la sbarra bianca e rossa sul portale, con le catenelle che pendono (le prende chi è troppo alto) */
  galibo(ctx, o, v, C) {
    const w = o.x1 - o.x0, ya = C.y - o.alto, yb = C.y - o.basso - 5;
    contorno(ctx, o.x0, ya, w, yb - ya, v);
    for (let x = 0; x < w; x++) for (let y = 0; y < yb - ya; y++) px(ctx, o.x0 + x - v.x, ya + y - v.y, 1, 1, Math.floor((x + y) / 4) % 2 ? '#f4f0ea' : '#e8473c');
    for (let x = o.x0 + 2; x < o.x1 - 1; x += 4) for (let k = 0; k < 5; k++) px(ctx, x - v.x, yb + k - v.y, 1, 1, k % 2 ? '#3a3e48' : '#8a909c');
    const t = 'ALTURA 3.2M', tx = Math.round(o.x0 + w / 2 - 22), ty = ya - 30;
    contorno(ctx, tx - 2, ty, 47, 8, v); px(ctx, tx - 2 - v.x, ty - v.y, 47, 8, '#f4f0ea'); px(ctx, tx - 2 - v.x, ty - v.y, 47, 1, '#e8473c'); scrivi5(ctx, t, tx, ty + 2, '#1b1426', v);
  },
  /* l'aviso che sporge dal palo sul suo braccio, all'altezza delle ginocchia: la droguería (la croce verde), i MINUTOS (il telefono) */
  aviso(ctx, o, v, C) {
    const w = o.x1 - o.x0, ya = C.y - o.alto, yb = C.y - o.basso, braccio = ya - 2;
    px(ctx, o.x0 - 26 - v.x, braccio - 1 - v.y, o.x1 - o.x0 + 28, 4, '#1b1426'); px(ctx, o.x0 - 26 - v.x, braccio - v.y, o.x1 - o.x0 + 27, 2, '#5a606c'); px(ctx, o.x0 - 26 - v.x, braccio - v.y, o.x1 - o.x0 + 27, 1, '#8a909c');
    for (let k = 0; k < 8; k++) px(ctx, o.x0 - 24 + k * 2 - v.x, braccio - 2 - k - v.y, 2, 1, '#5a606c');   // il tirante
    contorno(ctx, o.x0, ya, w, yb - ya, v); px(ctx, o.x0 - v.x, ya - v.y, w, yb - ya, '#f4f0ea'); px(ctx, o.x0 - v.x, ya - v.y, w, 1, '#ffffff');
    const cx = Math.round(o.x0 + w / 2), cy = Math.round((ya + yb) / 2);
    if (o.icona === 'minutos') { px(ctx, cx - 3 - v.x, cy - 4 - v.y, 6, 9, '#2f6ad0'); px(ctx, cx - 2 - v.x, cy - 3 - v.y, 4, 4, '#9fd2e0'); for (let k = 0; k < 3; k++) px(ctx, cx - 2 + k * 2 - v.x, cy + 2 - v.y, 1, 1, '#ffffff'); }
    else { px(ctx, cx - 1 - v.x, cy - 4 - v.y, 3, 9, '#2a9a3a'); px(ctx, cx - 4 - v.x, cy - 1 - v.y, 9, 3, '#2a9a3a'); }   // la croce verde
    px(ctx, o.x0 - v.x, yb - 2 - v.y, w, 2, o.icona === 'minutos' ? '#2f6ad0' : '#2a9a3a');
  },
  /* il cartello della glorieta appeso al portale (giù): blu, il bordo bianco, le scritte; appeso alla trave coi tiranti,
     sotto la fascia bianca e rossa che segna fin dove arriva */
  senal(ctx, o, v, C) {
    const w = o.x1 - o.x0, y0 = C.y - o.alto, yb = C.y - o.basso, fascia = 4, cima = C.y - o.alto - 12;
    for (const x of [o.x0 + 6, o.x1 - 8]) { px(ctx, x - v.x, cima + 5 - v.y, 2, y0 - cima - 5, '#3a3e48'); px(ctx, x - v.x, cima + 5 - v.y, 1, y0 - cima - 5, '#8a909c'); }   // i tiranti
    contorno(ctx, o.x0, y0, w, yb - y0, v);
    px(ctx, o.x0 - v.x, y0 - v.y, w, yb - y0 - fascia, '#f4f0ea'); px(ctx, o.x0 + 1 - v.x, y0 + 1 - v.y, w - 2, yb - y0 - fascia - 2, '#1f4fae');
    px(ctx, o.x0 + 1 - v.x, y0 + 1 - v.y, w - 2, 1, '#3a6ad0');
    const righe = Array.isArray(o.testo) ? o.testo : [o.testo || ''];
    righe.forEach((t, k) => scrivi5(ctx, t, Math.round(o.x0 + w / 2 - (t.length * 4 - 1) / 2), y0 + 3 + k * 7, '#ffffff', v));
    for (let x = 0; x < w; x++) px(ctx, o.x0 + x - v.x, yb - fascia - v.y, 1, fascia, Math.floor((x + (o.x0 & 7)) / 4) % 2 ? '#f4f0ea' : '#e8473c');   // la fascia del limite
    px(ctx, o.x0 - v.x, yb - fascia - v.y, w, 1, '#1b1426');
  },
  /* la valla sul portale sopra la strada: arriva quasi ai tetti, non si salta e non ci si passa sotto: solo d'ombra */
  valla(ctx, o, v, C, tempo) {
    const w = o.x1 - o.x0, y0 = C.y - o.alto, h = o.alto - o.basso;
    px(ctx, o.x0 - 6 - v.x, y0 - 30 - v.y, w + 12, 3, '#5a606c');
    px(ctx, o.x0 - 1 - v.x, y0 - 1 - v.y, w + 2, h + 2, '#1b1426'); px(ctx, o.x0 - v.x, y0 - v.y, w, h, '#a8327a'); px(ctx, o.x0 - v.x, y0 - v.y, w, 3, '#d0559c');
    for (let k = 0; k < h - 10; k += 9) px(ctx, o.x0 + 3 - v.x, y0 + 6 + k - v.y, w - 6, 4, k % 18 ? '#f4f0ea' : '#ffd040');
    if (Math.floor(tempo * 2) % 2) px(ctx, o.x0 + w / 2 - 1 - v.x, y0 + h - 6 - v.y, 3, 3, '#ffffff');
  },
};
