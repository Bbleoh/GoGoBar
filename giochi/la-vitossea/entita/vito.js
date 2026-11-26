/* ════════════════════════════════════════════════════════════════
   VITO: il controllo. Movimento alla Hornet (veloce, salto alto e preciso),
   dash-ombra e pogo alla Hollow Knight, combo di machete alla Dead Cells.
   Tutti i numeri da tarare stanno in PARAMETRI (px, secondi).
════════════════════════════════════════════════════════════════ */
import { muovi, muroAccanto, suTerra, toccaTipo, T } from '../motore/mondo.js';
import { ANIMAZIONI } from '../sprite/vito.js';

export const PARAMETRI = {
  // (Vito è alto ~62 px: tutti i numeri sono scalati con lui, così il feeling resta quello di PROGETTO.md)
  corsa: 250,            // velocità massima di corsa (~4 Vito al secondo)
  accTerra: 3500, frenaTerra: 4600, accAria: 2850, frenaAria: 2000,
  salto: 905,            // spinta del salto: ~150 px di altezza (~2,4 Vito)
  gravita: 2800, gravitaCaduta: 4480, cadutaMax: 690,
  taglio: 0.45,          // lasciando il salto la velocità in salita si moltiplica per questo
  apiceSoglia: 90, apiceGravita: 0.6,   // in cima al salto si galleggia un attimo (tenendo premuto)
  coyote: 0.09, bufferSalto: 0.12,
  dashDurata: 0.18, dashVel: 830, dashAttesa: 0.42, dashSaltoVel: 430,
  muroScivola: 185, muroSaltoX: 330, muroSaltoY: 840, muroBlocco: 0.14, muroCoyote: 0.08,
  pogo: 740,             // rimbalzo del colpo in giù
  comboFinestra: 0.35,   // tempo per attaccare il colpo successivo
  rinculo: 120,          // spinta all'indietro quando il machete colpisce qualcosa di lato
  affondo: 150,          // passo in avanti del primo e del terzo colpo
  invulnColpito: 1.0,
};
const P = PARAMETRI;
export const TICK = 1 / 120;
const tick = (s) => Math.round(s / TICK);

const durata = (nome) => ANIMAZIONI[nome].frames / ANIMAZIONI[nome].fps;

export function creaVito(x, y) {
  return {
    x, y, w: 15, h: 54, vx: 0, vy: 0, dir: 1, aTerra: false, muro: 0, soffitto: false,
    coyote: 0, muroCoyote: 0, muroDir: 0, sulMuro: false, bloccoX: 0, tagliato: true, attraversa: -1,
    feritoT: 0, graziaT: 0, spintaT: 0, partenza: { x, y },
    dashT: 0, dashAttesa: 0, dashAria: true, invuln: 0,
    attacco: null, combo: 0, comboT: 0,
    vita: 5, vitaMax: 5,
    anim: 'fermo', animT: 0, frame: 0,
    scie: [], scieT: 0,
    sicuro: { x, y },
  };
}

/* Un tick di gioco. ev(nome, dati) avvisa il gioco: suoni, polvere, scossa... */
export function aggiornaVito(v, input, m, dt, ev) {
  const asse = input.asse();
  const eraATerra = v.aTerra, vyPrima = v.vy;

  // ── tempi
  v.coyote -= dt; v.muroCoyote -= dt; v.bloccoX -= dt; v.dashAttesa -= dt; v.invuln -= dt;
  v.comboT -= dt; v.atterraT = (v.atterraT || 0) - dt; v.feritoT -= dt; v.graziaT -= dt; v.spintaT -= dt;
  if (v.attraversa >= 0 && v.y > (v.attraversa + 1) * T) v.attraversa = -1;      // passato sotto la piattaforma
  if (v.aTerra) { v.coyote = P.coyote; v.dashAria = true; }

  // ── dash-ombra
  if (input.inBuffer('dash', tick(0.1)) && v.dashAttesa <= 0 && v.dashT <= 0 && (v.aTerra || v.dashAria)) {
    input.consuma('dash');
    if (v.sulMuro) v.dir = -v.muroDir; else if (asse) v.dir = asse;
    v.dashT = P.dashDurata; v.dashAttesa = P.dashDurata + P.dashAttesa;
    if (!v.aTerra) v.dashAria = false;
    v.invuln = Math.max(v.invuln, P.dashDurata + 0.04);
    v.attacco = null; v.sulMuro = false;
    ev('dash', { x: v.x, y: v.y, dir: v.dir });
  }
  if (v.dashT > 0) {
    v.dashT -= dt;
    v.vx = v.dir * P.dashVel; v.vy = 0;
    v.scieT -= dt;
    if (v.scieT <= 0) { v.scieT = 0.022; v.scie.push({ x: v.x, y: v.y, dir: v.dir, vita: 0.22, frame: v.frame }); }
    // dash interrotto da un salto da terra: salto lungo (stile Ori)
    if ((v.aTerra || v.coyote > 0) && input.inBuffer('salto', tick(P.bufferSalto))) {
      input.consuma('salto'); v.dashT = 0;
      v.vx = v.dir * P.dashSaltoVel; v.vy = -P.salto; v.coyote = 0; v.tagliato = false;
      ev('salto', { x: v.x, y: v.y });
    }
    if (v.dashT <= 0 && v.vy === 0) v.vx = v.dir * P.corsa;
  } else {
    // ── corsa
    let voluto = asse * P.corsa;
    const pesante = v.attacco && v.attacco.nome === 'colpo3' && v.aTerra;
    if (pesante) voluto *= 0.25;
    let acc;
    if (v.aTerra && v.spintaT > 0 && !asse) acc = 0;                       // l'affondo del colpo non viene frenato subito
    else if (v.aTerra) acc = asse && Math.sign(asse) !== -Math.sign(v.vx) ? P.accTerra : P.frenaTerra;
    else acc = asse ? P.accAria : P.frenaAria;
    if (v.bloccoX > 0) acc *= 0.25;                                   // dopo il salto dal muro si governa poco
    if (Math.abs(v.vx) > P.corsa && Math.sign(voluto) === Math.sign(v.vx) && !v.aTerra) acc = P.frenaAria * 0.5;  // slancio del dash-salto
    const d = voluto - v.vx;
    v.vx += Math.sign(d) * Math.min(Math.abs(d), acc * dt);
    if (asse && !v.attacco && !v.sulMuro && v.bloccoX <= 0) v.dir = asse;

    // ── muro: scivolare e saltare via
    v.sulMuro = false;
    if (!v.aTerra && v.vy > 0 && asse && muroAccanto(m, v, asse)) {
      v.sulMuro = true; v.muroDir = asse; v.muroCoyote = P.muroCoyote; if (!v.attacco) v.dir = -asse; v.dashAria = true;
    }

    // ── salto
    if (input.inBuffer('salto', tick(P.bufferSalto))) {
      const suPiattaforma = v.aTerra && input.tenuto('giu') && soloPiattaforma(m, v);
      if (suPiattaforma) {
        input.consuma('salto'); v.attraversa = Math.floor((v.y + 0.5) / T); v.aTerra = false; v.coyote = 0; v.y += 1;
      } else if (v.coyote > 0) {
        input.consuma('salto');
        v.vy = -P.salto; v.coyote = 0; v.tagliato = false; v.aTerra = false;
        ev('salto', { x: v.x, y: v.y });
      } else if (v.sulMuro || v.muroCoyote > 0) {
        input.consuma('salto');
        v.vx = -v.muroDir * P.muroSaltoX; v.vy = -P.muroSaltoY; v.dir = -v.muroDir;
        v.bloccoX = P.muroBlocco; v.muroCoyote = 0; v.sulMuro = false; v.tagliato = false;
        ev('saltoMuro', { x: v.x + v.muroDir * 6, y: v.y - 20, dir: v.muroDir });
      }
    }
    if (v.vy < 0 && !v.tagliato && !input.tenuto('salto')) { v.vy *= P.taglio; v.tagliato = true; }

    // ── gravità
    let g = v.vy < 0 ? P.gravita : P.gravitaCaduta;
    if (Math.abs(v.vy) < P.apiceSoglia && input.tenuto('salto') && !v.tagliato) g *= P.apiceGravita;
    v.vy += g * dt;
    v.vy = Math.min(v.vy, v.sulMuro ? P.muroScivola : P.cadutaMax);
  }

  // ── machete
  aggiornaAttacco(v, input, dt, ev, asse);

  // ── movimento e collisioni
  const ent = { ...v };
  muovi(m, ent, v.vx * dt, v.vy * dt);
  v.x = ent.x; v.y = ent.y; v.vx = ent.vx; v.vy = ent.vy; v.aTerra = ent.aTerra; v.muro = ent.muro;
  if (ent.soffitto) v.tagliato = true;
  if (v.aTerra && !eraATerra) {
    ev('atterra', { x: v.x, y: v.y, forza: Math.min(1, vyPrima / P.cadutaMax) });
    if (vyPrima > P.cadutaMax * 0.6) v.atterraT = ANIMAZIONI.atterra.frames / ANIMAZIONI.atterra.fps;
    v.dashAria = true;
  }

  // ── pericoli: spine e vuoto riportano all'ultimo punto sicuro (come Hollow Knight)
  const corpo = { x0: v.x - v.w / 2 + 2, y0: v.y - v.h + 6, x1: v.x + v.w / 2 - 2, y1: v.y };
  if (v.graziaT <= 0 && toccaTipo(m, corpo.x0, corpo.y0, corpo.x1, corpo.y1, 3)) ferisci(v, 1, ev, true);
  else if (v.y > m.altezza + 120) ferisci(v, 1, ev, true);
  else if (v.aTerra && !toccaTipo(m, v.x - 24, v.y - v.h - 8, v.x + 24, v.y + 4, 3) && !vicinoAlBordo(m, v)) v.sicuro = { x: v.x, y: v.y };

  // ── scie del dash
  for (const s of v.scie) s.vita -= dt;
  v.scie = v.scie.filter((s) => s.vita > 0);

  scegliAnimazione(v, dt);
}

function soloPiattaforma(m, v) {
  const cy = Math.floor((v.y + 0.5) / T);
  const x0 = Math.floor((v.x - v.w / 2 + 0.01) / T), x1 = Math.floor((v.x + v.w / 2 - 0.01) / T);
  let piatt = false;
  for (let cx = x0; cx <= x1; cx++) { const t = m.tipo(cx, cy); if (t === 1) return false; if (t === 2) piatt = true; }
  return piatt;
}
function vicinoAlBordo(m, v) {
  const cy = Math.floor((v.y + 0.5) / T);
  return m.tipo(Math.floor((v.x - 10) / T), cy) === 0 || m.tipo(Math.floor((v.x + 10) / T), cy) === 0;
}

/* ── ATTACCO ─────────────────────────────────────────────────────── */
function aggiornaAttacco(v, input, dt, ev, asse) {
  const a = v.attacco;
  if (a) {
    a.t += dt;
    const f = a.t / a.durata;
    if (!a.suonato && f >= a.finestra[0]) { a.suonato = true; ev('fendente', { pesante: a.nome === 'colpo3' }); }
    if (a.nome !== 'pogo' && v.aTerra && !a.spinto && f >= a.finestra[0] && (a.nome === 'colpo1' || a.nome === 'colpo3')) {
      a.spinto = true; v.vx += a.dir * P.affondo; v.spintaT = 0.1;
    }
    if (f >= 1) { v.combo = a.passo; v.comboT = P.comboFinestra; v.attacco = null; }
  }
  // un nuovo colpo parte se non si sta già colpendo, o se il colpo è nella sua coda (si concatena)
  const libero = !v.attacco || v.attacco.t / v.attacco.durata > v.attacco.finestra[1] + 0.05;
  if (v.dashT > 0 || !libero || !input.inBuffer('colpo', tick(0.15))) return;
  input.consuma('colpo');
  if (asse && !v.sulMuro) v.dir = asse;                    // tra un colpo e l'altro ci si può girare
  let nome, tipo, passo = 0;
  if (input.tenuto('giu') && !v.aTerra) { nome = 'pogo'; tipo = 'giu'; }
  else if (input.tenuto('su')) { nome = 'colpo2'; tipo = 'su'; }
  else {
    const prec = v.attacco ? v.attacco.passo : (v.comboT > 0 ? v.combo : 0);
    passo = prec % 3 + 1; nome = 'colpo' + passo; tipo = 'avanti';
  }
  const anim = ANIMAZIONI[nome];
  v.attacco = { nome, tipo, passo, t: 0, durata: durata(nome), finestra: anim.colpo, colpiti: new Set(), dir: v.dir,
                danno: passo === 3 ? 2 : 1, suonato: false, spinto: false };
}

/* Il rettangolo che il machete colpisce adesso (null se non sta colpendo) */
export function areaColpo(v) {
  const a = v.attacco;
  if (!a) return null;
  const f = a.t / a.durata;
  if (f < a.finestra[0] || f > a.finestra[1] + 0.08) return null;
  const dir = a.dir;
  let r;
  if (a.tipo === 'giu') r = { x0: v.x - 22, x1: v.x + 22, y0: v.y - 12, y1: v.y + 36 };
  else if (a.tipo === 'su') r = { x0: v.x - 26 + dir * 8, x1: v.x + 26 + dir * 8, y0: v.y - 114, y1: v.y - 40 };
  else {
    const lungo = a.passo === 3 ? 70 : 62;
    const xa = v.x + dir * 2, xb = v.x + dir * lungo;
    r = { x0: Math.min(xa, xb), x1: Math.max(xa, xb), y0: v.y - 66, y1: v.y - 5 };
  }
  return { ...r, danno: a.danno, tipo: a.tipo, attacco: a };
}

/* Il machete ha preso qualcosa: rinculo o rimbalzo del pogo */
export function haColpito(v, cosa, ev) {
  const a = v.attacco;
  if (!a) return;
  if (a.tipo === 'giu') {
    if (a.rimbalzato) return;
    a.rimbalzato = true;
    v.vy = -P.pogo; v.tagliato = true; v.dashAria = true; v.coyote = 0;
    ev('rimbalzo', { x: v.x, y: v.y + 10 });
  } else if (a.tipo === 'avanti' && cosa !== 'spine') {
    v.vx -= a.dir * P.rinculo;
  }
}

/* danno: da = x di chi colpisce (per spingere Vito dalla parte giusta); i pericoli riportano al punto sicuro */
export function ferisci(v, danno, ev, pericolo = false, da = null) {
  if (!pericolo && (v.invuln > 0 || v.feritoT > 0)) return;
  v.vita -= danno; v.feritoT = P.invulnColpito; v.invuln = Math.max(v.invuln, P.invulnColpito);
  v.attacco = null; v.dashT = 0; v.sulMuro = false; v.bloccoX = 0; v.coyote = 0; v.attraversa = -1;
  ev('ferito', { x: v.x, y: v.y - 20, pericolo });
  if (v.vita <= 0) {                                       // per ora si riparte dall'inizio; poi sarà l'ultima canna
    v.vita = v.vitaMax; v.x = v.partenza.x; v.y = v.partenza.y; v.vx = 0; v.vy = 0; v.sicuro = { ...v.partenza };
    ev('morto', {}); return;
  }
  if (pericolo) { v.x = v.sicuro.x; v.y = v.sicuro.y; v.vx = 0; v.vy = 0; v.graziaT = 0.4; }
  else { const verso = da === null ? -v.dir : Math.sign(v.x - da) || -v.dir; v.vx = verso * 160; v.vy = -280; v.tagliato = true; }
}

/* ── ANIMAZIONE ──────────────────────────────────────────────────── */
function scegliAnimazione(v, dt) {
  let nome;
  if (v.dashT > 0) nome = 'dash';
  else if (v.attacco) nome = v.attacco.nome;
  else if (!v.aTerra) nome = v.vy < -110 ? 'salita' : v.vy < 130 ? 'apice' : 'caduta';
  else if (v.atterraT > 0 && Math.abs(v.vx) < 80) nome = 'atterra';
  else nome = Math.abs(v.vx) > 30 ? 'corsa' : 'fermo';
  if (nome !== v.anim) { v.anim = nome; v.animT = 0; }
  const a = ANIMAZIONI[nome];
  if (v.attacco) v.frame = Math.min(a.frames - 1, Math.round((v.attacco.t / v.attacco.durata) * (a.frames - 1)));   // il frame i è cotto a t = i/(n-1)
  else if (nome === 'atterra') v.frame = Math.min(a.frames - 1, Math.floor(v.animT += dt * a.fps));
  else {
    const vel = nome === 'corsa' ? Math.max(0.6, Math.abs(v.vx) / P.corsa) : 1;
    v.animT += dt * a.fps * vel;
    v.frame = Math.floor(v.animT) % a.frames;
  }
}
