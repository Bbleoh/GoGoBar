/* ════════════════════════════════════════════════════════════════
   UCCELLI da evitare, ognuno col suo volo strano e cattivo (livello 1: al posto dei loquitos).
     gallinazo  prevedibile: gira sempre nello stesso giro; ogni 4,2 s esatti stride e si ferma (1 s): a terra
                compare il segno di dove scenderà (dov'era Vito in quel momento); poi la picchiata ci passa attraverso
                e risale dall'altra parte
     paloma     vola a otto, veloce e largo; se Vito le passa sotto si ferma un attimo lampeggiando (mira): si vede
                tutta la traiettoria della picchiata (la linea a puntini fino al segno) e poi si butta giù a beccarlo;
                ogni tanto si posa;
                un'arepa per terra lì vicino: ci va e la mangia (distratta)
     perico     gira in tondo attorno al suo posto, sempre uguale, un giro ogni 3,2 s (chi in un verso chi nell'altro): non insegue,
                è un ostacolo a ritmo: si guarda il giro e si passa quando è dall'altra parte
   Facili da schivare (utente, 2026-11-29): avvisano a lungo, scendono piano, e le scatole sono un po' più piccole del
   disegno (lo sfiorano non conta). Toccarli toglie 1 di vita. Il flash li spaventa: volano via in alto, restano lontani
   (fuori dallo schermo) e tornano piano; per 14 s dal flash non attaccano (utente, 2026-12-01: tornavano troppo presto).
   Nessuno attacca appena Vito entra nella sua stanza: prima deve esserci da 2 secondi.
   Una paloma posata, se Vito ci arriva addosso, vola via e basta.
════════════════════════════════════════════════════════════════ */
import { T } from '../motore/mondo.js';
import { Entita } from './entita.js';

const caso = () => Math.random();
const ease = (k) => k * k * (3 - 2 * k);
const stringi = (v, a, b) => Math.max(a, Math.min(b, v));

/* un uccello: oltre al corpo si tiene in vista il segno a terra dove scenderà */
class Uccello extends Entita {
  sagome() {
    const s = [{ x0: this.x - 10, x1: this.x + 10, y0: this.y - 8, y1: this.y + 8 }];
    if (this.bersaglio && (this.stato === 'avvisa' || this.stato === 'mira' || this.stato === 'picchia')) s.push({ x0: this.bersaglio.x - 10, x1: this.bersaglio.x + 10, y0: this.bersaglio.terra - 6, y1: this.bersaglio.terra + 4 });
    return s;
  }
}
export function creaUccello(tipo, x, y, limiti = null) {
  const u = new Uccello({ tipo, x, y, cx: x, cy: y, casa: { x, y }, ang: caso() * 6.28, t: 0, st: 1 + caso() * 2.5, stato: 'vola', dir: 1, frame: 0, animT: caso() * 3,
              limiti, da: null, a: null, ctrl: null, durata: 0, meta: null, pausa: 0 });
  if (tipo === 'paloma') { u.ax = 44 + caso() * 16; u.ay = 16 + caso() * 10; u.vel = 1.4 + caso() * 0.4; }   // (l'otto, più lento: si legge)
  if (tipo === 'gallinazo') { u.r = 40 + caso() * 10; u.vel = 1.2; u.st = RITMO; }
  if (tipo === 'perico') { u.giro = 26; u.verso = caso() < 0.5 ? 1 : -1; }   // il raggio del giro (il livello può darlo: raggio)
  u.dentroT = 0;                                                     // da quanto Vito è nella stanza di questo uccello
  return u;
}
const GRAZIA = 2;                                                    // secondi dopo l'ingresso di Vito prima di attaccare
const RITMO = 4.2;                                                   // un gallinazo scende ogni 4,2 s
export const AVVISO = 1.0;                                                  // e prima avvisa per 1 s (il segno a terra)
const PICCHIATA_GALLINAZO = 1.0, MIRA_PALOMA = 1.0, PICCHIATA_PALOMA = 0.7;   // secondi: si vede arrivare, si fa in tempo
const OMEGA_PERICO = Math.PI * 2 / 3.2;                              // un giro ogni 3,2 s

/* le scatole per toccare Vito (grandi quanto il disegno) */
export function corpoUccello(u) {
  const w = u.tipo === 'gallinazo' ? 5 : u.tipo === 'paloma' ? 4 : 3;              // (un po' più piccole del disegno)
  return { x0: u.x - w, x1: u.x + w, y0: u.y - 2, y1: u.y + 2 };
}
export const innocuo = (u) => u.stato === 'spaventato' || u.stato === 'lontano' || u.stato === 'torna' || u.stato === 'becca' || u.stato === 'mangia' || u.stato === 'scende';
/* spaventato: vola via in alto per 2,4 s; poi (lontano: col flash) resta via ancora un po', e torna piano */
export function spaventa(u, daX, lontano = 0) { u.stato = 'spaventato'; u.st = 2.4; u.via = lontano; u.dir = Math.sign(u.x - daX) || 1; }
export const PAURA_FLASH = { via: 6, paura: 14 };                    // col flash: 6 s lontano dopo la fuga, e per 14 s non attacca

/* il primo pieno sotto (x, y) entro "fino" px: per posarsi */
function terraSotto(m, x, y, fino) {
  for (let yy = Math.ceil(y); yy < y + fino; yy++) { const t = m.tipo(Math.floor(x / T), Math.floor(yy / T)); if (t === 1 || t === 2) return Math.floor(yy / T) * T; }
  return null;
}
/* picchiata: una curva che passa per il bersaglio e risale dall'altra parte (Bézier quadratica) */
/* la curva di una picchiata da (x, y) che passa da (tx, ty) a metà e risale simmetrica */
export function curva(x, y, tx, ty) {
  const ex = tx + (tx - x) * 0.9, ey = y;                            // l'uscita, simmetrica all'entrata
  return { da: { x, y }, a: { x: ex, y: ey }, ctrl: { x: 2 * tx - (x + ex) / 2, y: 2 * ty - (y + ey) / 2 } };
}
function picchiata(u, tx, ty, durata) {
  const c = curva(u.x, u.y, tx, ty);
  u.da = c.da; u.a = c.a; u.ctrl = c.ctrl;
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
    if (u.st <= 0) { if (u.via > 0) { u.stato = 'lontano'; u.st = u.via; } else u.stato = 'torna'; }
  } else if (u.stato === 'lontano') {                                // via, sopra lo schermo: aspetta
    if (u.st <= 0) u.stato = 'torna';
  } else if (u.stato === 'torna') {
    const tx = u.tipo === 'perico' ? u.casa.x + Math.cos(u.ang) * u.giro : u.cx, ty = u.tipo === 'perico' ? u.casa.y + Math.sin(u.ang) * u.giro * 0.8 : u.cy;
    if (verso(u, tx, ty, u.via > 0 ? 60 : 90, dt)) { u.stato = 'vola'; u.st = 1 + caso() * 1.5; u.via = 0; }
  } else if (u.stato === 'picchia') {                                // le picchiate (gallinazo e paloma)
    suCurva(u);
    if (u.st <= 0) { u.stato = 'risale'; }
  } else if (u.stato === 'risale') {
    const gx = u.tipo === 'gallinazo' ? u.cx + Math.cos(u.ang) * u.r : u.cx + Math.sin(u.ang) * u.ax;
    const gy = u.tipo === 'gallinazo' ? u.cy + Math.sin(u.ang) * u.r * 0.35 : u.cy + Math.sin(u.ang * 2) * u.ay;
    if (verso(u, gx, gy, u.tipo === 'gallinazo' ? 150 : 170, dt)) { u.stato = 'vola'; if (u.tipo !== 'gallinazo') u.st = 2.4 + caso(); }   // (la paloma, prima di mirare di nuovo, aspetta)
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
      if (u.st <= 0) { picchiata(u, u.bersaglio.x, u.bersaglio.y, PICCHIATA_GALLINAZO); u.prossima = RITMO - AVVISO; }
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
        u.stato = 'mira'; u.st = MIRA_PALOMA; u.bersaglio = { x: vito.x, y: vito.y - 9, terra: vito.y }; ev('pigeonMira', u);
        u.traccia = curva(u.x, u.y, u.bersaglio.x, u.bersaglio.y);                // la picchiata che verrà, da far vedere
      } else if (u.st <= -6) {                                      // ogni tanto si posa a beccare per terra
        const g = terraSotto(m, u.x, u.y + 4, 80);
        if (g !== null) { u.stato = 'scende'; u.da = { x: u.x, y: u.y }; u.a = { x: u.x + 12 * (Math.cos(u.ang) > 0 ? 1 : -1), y: g - 4 }; u.st = 0.5; u.durata = 0.5; }
        else u.st = 0;
      }
    } else if (u.stato === 'mira') {                                 // ferma a mezz'aria, lampeggia: poi giù
      u.y += Math.sin(u.t * 30) * 0.4;
      if (vito.alRiparo) { u.stato = 'vola'; u.st = 1; u.bersaglio = null; u.traccia = null; }
      if (u.st <= 0) { picchiata(u, u.bersaglio.x, u.bersaglio.y, PICCHIATA_PALOMA); u.da = u.traccia.da; u.ctrl = u.traccia.ctrl; u.a = u.traccia.a; u.x = u.da.x; u.y = u.da.y; u.traccia = null; }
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
    // gira in tondo attorno al suo posto, sempre uguale (un giro ogni 3,2 s, chi in un verso chi nell'altro):
    // non insegue nessuno, si impara il ritmo e si passa quando è dall'altra parte
    u.ang += u.verso * OMEGA_PERICO * dt;
    u.x = u.casa.x + Math.cos(u.ang) * u.giro; u.y = u.casa.y + Math.sin(u.ang) * u.giro * 0.8;
  }
  // dentro la sua stanza
  if (u.limiti) u.x = stringi(u.x, u.limiti.x0 + 6, u.limiti.x1 - 6);
  if (Math.abs(u.x - xPrima) > 0.01) u.dir = Math.sign(u.x - xPrima);
  // ali: veloci negli scatti e nelle picchiate; il gallinazo plana quasi sempre
  const fps = u.tipo === 'gallinazo' ? (u.stato === 'vola' ? 3 : 10) : u.tipo === 'perico' ? 16 : 12;
  u.animT += dt * fps; u.frame = Math.floor(u.animT) % 3;
}
