/* ════════════════════════════════════════════════════════════════
   UCCELLI da evitare, ognuno col suo volo strano e cattivo (livello 1: al posto dei loquitos).
     gallinazo  prevedibile: gira sempre nello stesso giro; ogni 3,2 s esatti stride e si ferma (0,6 s): a terra
                compare il segno di dove scenderà (dov'era Vito in quel momento); poi la picchiata ci passa attraverso
                e risale dall'altra parte
     paloma     vola a otto, veloce e largo; se Vito le passa sotto si ferma un attimo lampeggiando (mira)
                e poi si butta giù a beccarlo; ogni tanto si posa;
                un'arepa per terra lì vicino: ci va e la mangia (distratta)
     perico     a scatti rapidissimi, quasi sempre verso Vito (ma legato al suo posto): prima di ogni scatto
                trema un attimo e si vede la linea di dove andrà; pause corte
   Toccarli toglie 1 di vita. Il flash li spaventa: volano via in alto e tornano dopo un po'.
   Nessuno attacca appena Vito entra nella sua stanza: prima deve esserci da 2 secondi.
   Una paloma posata, se Vito ci arriva addosso, vola via e basta.
════════════════════════════════════════════════════════════════ */
import { T } from '../motore/mondo.js';
import { Entita } from './entita.js';

const caso = () => Math.random();
const ease = (k) => k * k * (3 - 2 * k);
const stringi = (v, a, b) => Math.max(a, Math.min(b, v));

/* un uccello: oltre al corpo si tengono in vista il segno a terra dove scenderà e la linea dello scatto del perico */
class Uccello extends Entita {
  sagome() {
    const s = [{ x0: this.x - 10, x1: this.x + 10, y0: this.y - 8, y1: this.y + 8 }];
    if (this.bersaglio && (this.stato === 'avvisa' || this.stato === 'mira' || this.stato === 'picchia')) s.push({ x0: this.bersaglio.x - 10, x1: this.bersaglio.x + 10, y0: this.bersaglio.terra - 6, y1: this.bersaglio.terra + 4 });
    if (this.tipo === 'perico' && this.carica > 0 && this.a) s.push({ x0: Math.min(this.x, this.a.x), x1: Math.max(this.x, this.a.x), y0: Math.min(this.y, this.a.y), y1: Math.max(this.y, this.a.y) });
    return s;
  }
}
export function creaUccello(tipo, x, y, limiti = null) {
  const u = new Uccello({ tipo, x, y, cx: x, cy: y, casa: { x, y }, ang: caso() * 6.28, t: 0, st: 1 + caso() * 2.5, stato: 'vola', dir: 1, frame: 0, animT: caso() * 3,
              limiti, da: null, a: null, ctrl: null, durata: 0, meta: null, pausa: 0 });
  if (tipo === 'paloma') { u.ax = 44 + caso() * 16; u.ay = 16 + caso() * 10; u.vel = 1.9 + caso() * 0.6; }
  if (tipo === 'gallinazo') { u.r = 40 + caso() * 10; u.vel = 1.2; u.st = 3.2; }
  u.dentroT = 0;                                                     // da quanto Vito è nella stanza di questo uccello
  return u;
}
const GRAZIA = 2;                                                    // secondi dopo l'ingresso di Vito prima di attaccare
const RITMO = 3.2;                                                   // un gallinazo scende ogni 3,2 s
const AVVISO = 0.6;

/* le scatole per toccare Vito (grandi quanto il disegno) */
export function corpoUccello(u) {
  const w = u.tipo === 'gallinazo' ? 7 : u.tipo === 'paloma' ? 5 : 4;
  return { x0: u.x - w, x1: u.x + w, y0: u.y - 3, y1: u.y + 3 };
}
export const innocuo = (u) => u.stato === 'spaventato' || u.stato === 'torna' || u.stato === 'becca' || u.stato === 'mangia' || u.stato === 'scende';
export function spaventa(u, daX) { u.stato = 'spaventato'; u.st = 2.4; u.dir = Math.sign(u.x - daX) || 1; }

/* il primo pieno sotto (x, y) entro "fino" px: per posarsi */
function terraSotto(m, x, y, fino) {
  for (let yy = Math.ceil(y); yy < y + fino; yy++) { const t = m.tipo(Math.floor(x / T), Math.floor(yy / T)); if (t === 1 || t === 2) return Math.floor(yy / T) * T; }
  return null;
}
/* picchiata: una curva che passa per il bersaglio e risale dall'altra parte (Bézier quadratica) */
function picchiata(u, tx, ty, durata) {
  const ex = tx + (tx - u.x) * 0.9, ey = u.y;                       // l'uscita, simmetrica all'entrata
  u.da = { x: u.x, y: u.y }; u.a = { x: ex, y: ey };
  u.ctrl = { x: 2 * tx - (u.x + ex) / 2, y: 2 * ty - (u.y + ey) / 2 };  // così la curva passa da (tx, ty) a metà
  u.stato = 'picchia'; u.st = durata; u.durata = durata;
}
function suCurva(u) {
  const k = 1 - Math.max(0, u.st) / u.durata, a = u.da, c = u.ctrl, b = u.a;
  u.x = (1 - k) * (1 - k) * a.x + 2 * (1 - k) * k * c.x + k * k * b.x;
  u.y = (1 - k) * (1 - k) * a.y + 2 * (1 - k) * k * c.y + k * k * b.y;
}
function verso(u, gx, gy, vel, dt) {                                 // volare verso un punto; true quando ci è arrivato
  const dx = gx - u.x, dy = gy - u.y, d = Math.hypot(dx, dy);
  if (d < 3) return true;
  u.x += dx / d * Math.min(d, vel * dt); u.y += dy / d * Math.min(d, vel * dt);
  return false;
}

export function aggiornaUccello(u, dt, m, vito, arepas, ev) {
  u.t += dt; u.st -= dt;
  const xPrima = u.x;
  if (u.paura > 0) u.paura -= dt;                                    // abbagliato dal flash: per un po' non attacca
  const nellaStanza = !u.limiti || (vito.x >= u.limiti.x0 && vito.x < u.limiti.x1 && (u.limiti.y0 === undefined || (vito.y > u.limiti.y0 && vito.y <= u.limiti.y1)));
  u.dentroT = nellaStanza ? u.dentroT + dt : 0;
  // Vito è qui da un po' (e non è vicino ai musicanti: lì gli uccelli lo lasciano stare)
  const vicino = nellaStanza && !vito.alRiparo && !(u.paura > 0) && u.dentroT > GRAZIA && Math.abs(vito.x - u.casa.x) < 220 && Math.abs(vito.y - u.casa.y) < 160;
  // stati comuni: spaventato (vola via in alto) e il ritorno al suo giro
  if (u.stato === 'spaventato') {
    u.y -= 100 * dt; u.x += u.dir * 60 * dt;
    if (u.st <= 0) u.stato = 'torna';
  } else if (u.stato === 'torna') {
    if (verso(u, u.cx, u.cy, 90, dt)) { u.stato = 'vola'; u.st = 1 + caso() * 1.5; }
  } else if (u.stato === 'picchia') {                                // le picchiate (gallinazo e paloma)
    suCurva(u);
    if (u.st <= 0) { u.stato = 'risale'; }
  } else if (u.stato === 'risale') {
    const gx = u.tipo === 'gallinazo' ? u.cx + Math.cos(u.ang) * u.r : u.cx + Math.sin(u.ang) * u.ax;
    const gy = u.tipo === 'gallinazo' ? u.cy + Math.sin(u.ang) * u.r * 0.35 : u.cy + Math.sin(u.ang * 2) * u.ay;
    if (verso(u, gx, gy, u.tipo === 'gallinazo' ? 150 : 170, dt)) { u.stato = 'vola'; if (u.tipo !== 'gallinazo') u.st = 1.2 + caso(); }
  } else if (u.tipo === 'gallinazo') {
    // il suo giro, sempre lo stesso; il conto alla rovescia per la picchiata gira sempre (anche mentre scende),
    // così le picchiate arrivano a ritmo fisso
    if (u.stato === 'vola') {
      u.ang += u.vel * dt;
      u.x = u.cx + Math.cos(u.ang) * u.r; u.y = u.cy + Math.sin(u.ang) * u.r * 0.35;
      if (u.st <= 0) {
        if (vicino) {                                                // il segnale: si ferma, stride, e a terra il segno
          u.stato = 'avvisa'; u.st = AVVISO; ev('stridio', { x: u.x, y: u.y });
          u.bersaglio = { x: stringi(vito.x, u.cx - 110, u.cx + 110), y: Math.max(u.y + 12, vito.y - 9), terra: vito.y };
        } else u.st = 0.5;                                           // Vito non c'è (o è appena entrato): riprova tra poco
      }
    } else if (u.stato === 'avvisa') {
      u.x += Math.sin(u.t * 60) * 0.6;
      if (vito.alRiparo) { u.stato = 'vola'; u.st = 0.8; u.bersaglio = null; }       // Vito è corso dai musicanti: lascia perdere
      if (u.st <= 0) { picchiata(u, u.bersaglio.x, u.bersaglio.y, 0.75); u.prossima = RITMO - AVVISO; }
    }
    if (u.stato === 'picchia' || u.stato === 'risale') u.prossima -= dt;
    if (u.stato === 'vola' && u.prossima !== undefined) { u.st = Math.max(0.4, u.prossima); u.prossima = undefined; }
    if (u.stato !== 'avvisa' && u.stato !== 'picchia') u.bersaglio = null;
  } else if (u.tipo === 'paloma') {
    // un'arepa per terra lì vicino: ci va (e smette di dare fastidio)
    if (u.stato === 'vola' || u.stato === 'becca') {
      const a = arepas.find((p) => p.ferma && !p.presa && Math.abs(p.x - u.cx) < 120 && Math.abs(p.y - u.cy) < 120);
      if (a) { u.stato = 'va'; u.meta = a; }
    }
    if (u.stato === 'vola') {
      u.ang += u.vel * dt;
      u.x = u.cx + Math.sin(u.ang) * u.ax; u.y = u.cy + Math.sin(u.ang * 2) * u.ay;
      const dx = vito.x - u.x, dy = vito.y - 10 - u.y;
      if (u.st <= 0 && u.dentroT > GRAZIA && !vito.alRiparo && !(u.paura > 0) && Math.abs(dx) < 46 && dy > 6 && dy < 80) {    // Vito sotto (e qui da un po'): prende la mira
        u.stato = 'mira'; u.st = 0.35; u.bersaglio = { x: vito.x, y: vito.y - 9, terra: vito.y }; ev('pigeonMira', u);
      } else if (u.st <= -6) {                                      // ogni tanto si posa a beccare per terra
        const g = terraSotto(m, u.x, u.y + 4, 80);
        if (g !== null) { u.stato = 'scende'; u.da = { x: u.x, y: u.y }; u.a = { x: u.x + 12 * (Math.cos(u.ang) > 0 ? 1 : -1), y: g - 4 }; u.st = 0.5; u.durata = 0.5; }
        else u.st = 0;
      }
    } else if (u.stato === 'mira') {                                 // ferma a mezz'aria, lampeggia: poi giù
      u.y += Math.sin(u.t * 30) * 0.4;
      if (vito.alRiparo) { u.stato = 'vola'; u.st = 1; u.bersaglio = null; }
      if (u.st <= 0) picchiata(u, u.bersaglio.x, u.bersaglio.y, 0.45);
    } else if (u.stato === 'scende' || u.stato === 'sale') {
      const k = ease(1 - Math.max(0, u.st) / u.durata);
      u.x = u.da.x + (u.a.x - u.da.x) * k; u.y = u.da.y + (u.a.y - u.da.y) * k;
      if (u.st <= 0) {
        if (u.stato === 'scende') { u.stato = u.meta ? 'mangia' : 'becca'; u.st = u.meta ? 5 : 1.4; if (u.meta) { u.meta.presa = true; u.meta.vita = 0; ev('pigeonMangia', u); } }
        else { u.stato = 'vola'; u.st = 1 + caso(); }
      }
    } else if (u.stato === 'becca' || u.stato === 'mangia') {
      if (u.st <= 0) { u.stato = 'sale'; u.st = 0.5; u.durata = 0.5; u.da = { x: u.x, y: u.y }; u.a = { x: u.cx + Math.sin(u.ang) * u.ax, y: u.cy + Math.sin(u.ang * 2) * u.ay }; u.meta = null; }
    } else if (u.stato === 'va') {
      const a = u.meta;
      if (!a || a.vita <= 0 || a.presa) { u.stato = 'vola'; u.meta = null; }
      else { u.stato = 'scende'; u.st = 0.6; u.durata = 0.6; u.da = { x: u.x, y: u.y }; u.a = { x: a.x, y: a.y - 3 }; }
    }
  } else if (u.tipo === 'perico') {
    // un ciclo: punta un posto (quasi sempre verso Vito), trema 0,22 s (la linea mostra dove andrà), scatta in 0,18 s, sta fermo
    if (u.fase === undefined) { u.fase = 'fermo'; u.st = 0.3 + caso() * 0.4; u.da = { x: u.x, y: u.y }; u.a = { x: u.x, y: u.y }; }
    if (u.fase === 'fermo') {
      u.y = u.a.y + Math.sin(u.t * 22) * 0.8;
      if (u.st <= 0) {
        let gx, gy;
        if (vicino && caso() < 0.7) { gx = vito.x + (caso() - 0.5) * 30; gy = vito.y - 10 + (caso() - 0.6) * 24; }
        else { gx = u.casa.x + (caso() * 2 - 1) * 50; gy = u.casa.y + (caso() * 2 - 1) * 26; }
        const rg = u.raggio ?? 80;                                   // il guinzaglio: non va oltre questo dal suo posto
        u.da = { x: u.x, y: u.y }; u.a = { x: stringi(gx, u.casa.x - rg, u.casa.x + rg), y: stringi(gy, u.casa.y - rg * 0.6, u.casa.y + rg * 0.75) };
        u.fase = 'carica'; u.carica = 0.22; u.st = 0.22;
      }
    } else if (u.fase === 'carica') {
      u.carica = Math.max(0, u.st); u.x = u.da.x + Math.sin(u.t * 70) * 0.8;
      if (u.st <= 0) { u.fase = 'scatto'; u.st = 0.18; u.carica = 0; }
    } else if (u.fase === 'scatto') {
      const k = ease(1 - Math.max(0, u.st) / 0.18);
      u.x = u.da.x + (u.a.x - u.da.x) * k; u.y = u.da.y + (u.a.y - u.da.y) * k;
      if (u.st <= 0) { u.fase = 'fermo'; u.st = 0.4 + caso() * 0.25; }
    }
  }
  // dentro la sua stanza
  if (u.limiti) u.x = stringi(u.x, u.limiti.x0 + 6, u.limiti.x1 - 6);
  if (Math.abs(u.x - xPrima) > 0.01) u.dir = Math.sign(u.x - xPrima);
  // ali: veloci negli scatti e nelle picchiate; il gallinazo plana quasi sempre
  const fps = u.tipo === 'gallinazo' ? (u.stato === 'vola' ? 3 : 10) : u.tipo === 'perico' ? 16 : 12;
  u.animT += dt * fps; u.frame = Math.floor(u.animT) % 3;
}
