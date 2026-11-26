/* ════════════════════════════════════════════════════════════════
   LA VITOSSEA · il ciclo del gioco
   Fisica a passo fisso (120 al secondo), disegno a ogni frame del browser.
   Per ora c'è la palestra: la stanza per tarare movimento, tuffo e oggetti.
════════════════════════════════════════════════════════════════ */
import { creaSchermo, L, A } from './motore/schermo.js';
import { creaInput } from './motore/input.js';
import { creaMondo, sovrapposti, T } from './motore/mondo.js';
import { creaCamera } from './motore/camera.js';
import { creaAudio } from './motore/audio.js';
import { creaVito, aggiornaVito, areaTuffo, rimbalza, PARAMETRI, TICK } from './entita/vito.js';
import { creaManichino, aggiornaManichino, corpoManichino, testaManichino, spingiManichino } from './entita/manichino.js';
import { spriteOggetto } from './sprite/oggetti.js';
import { scrivi } from './arte/scena.js';
import { ANIMAZIONI, FRAME, frame as frameVito, LUCI } from './sprite/vito.js';
import { FRAME_M, frameManichino } from './sprite/manichino.js';
import { disegnaLivello, casuale } from './arte/tile.js';
import { creaSfondo, disegnaSfondo, disegnaPrimoPiano, piantePrimoPiano } from './arte/sfondo.js';
import { creaPioggia } from './arte/pioggia.js';
import { creaMeteo } from './motore/meteo.js';
import { palestra, QUOTA_MURI, GRAFFITI, PRIMO_PIANO } from './livelli/palestra.js';

const tela = document.getElementById('gioco');
const { ctx } = creaSchermo(tela);
const input = creaInput();
const audio = creaAudio();
const cam = creaCamera();
const DEBUG = { attivo: /[?&]debug\b/.test(location.search) };

/* ── cottura degli sprite: ogni frame di ogni animazione, una volta sola ── */
function inTela(img) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').putImageData(img, 0, 0); return c; }
// Vito cotto: capelli castani (dash pronto) e viola come l'ombra (dash usato), come i capelli di Madeline in Celeste;
// con la luce dipinta del sole e del cielo coperto; e per verso, perché il sole sta sempre a sinistra nel mondo
const cuoci = (opz) => Object.fromEntries(Object.keys(ANIMAZIONI).map((nome) => [nome, Array.from({ length: ANIMAZIONI[nome].frames }, (_, i) => inTela(frameVito(nome, i, null, opz)))]));
const SPRITE_VITO = {};
for (const capelli of ['pronto', 'senza']) for (const luce of ['sole', 'coperto']) for (const verso of [1, -1])
  SPRITE_VITO[`${capelli}-${luce}-${verso}`] = cuoci({ senzaDash: capelli === 'senza', luce, specchio: verso < 0 });
const scala = { x: 1, y: 1 };      // allunga e schiaccia (squash & stretch), come in Celeste
const MANICHINO = {};
for (let a = -40; a <= 40; a += 4) { MANICHINO[a] = inTela(frameManichino(a)); MANICHINO['L' + a] = inTela(frameManichino(a, true)); }
const OGGETTO = { arepa: spriteOggetto('arepa'), telefono: spriteOggetto('telefono'), bunuelo: spriteOggetto('bunuelo'), mazamorra: spriteOggetto('mazamorra') };

/* ── livello ── */
const mondo = creaMondo(palestra(), { V: 'vito', M: 'manichino', a: 'arepa', f: 'telefono', b: 'bunuelo', z: 'mazamorra' }, { quotaMuri: QUOTA_MURI * T });
const fondoLivello = disegnaLivello(mondo, { graffiti: GRAFFITI });
const sfondo = creaSfondo();
sfondo.primoPiano = piantePrimoPiano(PRIMO_PIANO, mondo);
const meteo = creaMeteo();
const pioggia = creaPioggia();
let tempo = 0;
const inizio = mondo.oggetti.find((o) => o.tipo === 'vito');
const vito = creaVito(inizio.x, inizio.y, { dash: true });   // in palestra il dash è già sbloccato
// oggetti per terra da raccogliere (tornano dopo un po': è una palestra)
const raccogli = mondo.oggetti.filter((o) => OGGETTO[o.tipo]).map((o) => ({ ...o, presoT: 0 }));
const arepas = [];          // arepas lanciate
let lampoFlash = 0;
const manichini = mondo.oggetti.filter((o) => o.tipo === 'manichino').map((o) => creaManichino(o.x, o.y));
cam.segui(vito, mondo, 1, true);

/* ── particelle ── */
const particelle = [];
const rnd = casuale(99);
function polvere(x, y, n, forza = 1, colori = ['#d6d6cf', '#bdbdb5', '#9e9e96']) {
  for (let i = 0; i < n; i++) particelle.push({ x: x + (rnd() - 0.5) * 4, y: y - rnd() * 1, vx: (rnd() - 0.5) * 34 * forza, vy: -rnd() * 22 * forza,
    g: 70, vita: 0.25 + rnd() * 0.25, col: colori[Math.floor(rnd() * colori.length)], d: 1 });
}
function scintille(x, y, n, dir = 0, colori = ['#fff7e0', '#ffd678', '#ff9a46']) {
  for (let i = 0; i < n; i++) {
    const a = (dir ? (dir > 0 ? 0 : Math.PI) : rnd() * Math.PI * 2) + (rnd() - 0.5) * 1.6, v = 26 + rnd() * 70;
    particelle.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 13, g: 160, vita: 0.15 + rnd() * 0.2, col: colori[Math.floor(rnd() * colori.length)], d: 1 });
  }
}

/* ── eventi di Vito: suoni, polvere, scossa ── */
let fermo = 0;           // hit-stop: il mondo si ferma un attimo quando il colpo arriva
function ev(nome, d) {
  switch (nome) {
    case 'salto': audio.suona('salto', 0.5); polvere(d.x, d.y, 6, 0.7); scala.x = 0.72; scala.y = 1.3; break;
    case 'saltoMuro': audio.suona('salto', 0.5, 1.1); polvere(d.x, d.y, 6, 0.8); scala.x = 0.75; scala.y = 1.25; break;
    case 'atterra': if (d.forza > 0.35) { audio.suona('atterra', 0.25 + d.forza * 0.4); polvere(d.x, d.y, 4 + Math.round(d.forza * 8), d.forza); }
      scala.x = 1 + 0.35 * d.forza; scala.y = 1 - 0.3 * d.forza; break;
    case 'dash': audio.suona('dash', 0.55); polvere(d.x - d.dir * 2, d.y, 8, 1, ['#33285a', '#221a38', '#8a6bff']); scala.x = 1.35; scala.y = 0.75; break;
    case 'tuffo': audio.suona('dash', 0.35, 0.7); break;
    case 'lancia': audio.suona('lancio', 0.5); arepas.push({ x: d.x, y: d.y, vx: d.dir * 97 + vito.vx * 0.3, vy: -74, ferma: false, vita: 6, giro: 0 }); break;
    case 'flash':
      audio.suona('flash', 0.7); lampoFlash = 0.18;
      for (const m of manichini) { const dx = (m.x - d.x) * d.dir; if (dx > -4 && dx < 50 && Math.abs(m.y - vito.y) < 24) { m.storditoT = 2; spingiManichino(m, 0.4, d.dir); } }
      break;
    case 'vuoto': audio.suona('vuoto', 0.3); break;
    case 'rimbalzo': audio.suona('rimbalzo', 0.6); polvere(d.x, d.y, 8, 1.2); scala.x = 0.7; scala.y = 1.35; break;
    case 'ferito': audio.suona('ahi', 0.7); cam.trema(4, 0.25); fermo = 0.12; break;
  }
}

/* ── un tick di gioco ── */
let passoPrima = -1;
function aggiorna(dt) {
  input.aggiorna(fermo > 0);
  if (input.appena('pausa') && false) {}
  tempo += dt;
  meteo.aggiorna(dt);
  if (meteo.tuono) audio.suona('tuono', meteo.tuonoForza, 0.5 + meteo.tuonoForza * 0.1);   // lontano: più piano
  if (fermo > 0) { fermo -= dt; return; }
  aggiornaVito(vito, input, mondo, dt, ev);
  for (const m of manichini) aggiornaManichino(m, dt);

  // tuffo sulle teste dei manichini: rimbalzo
  const piedi = areaTuffo(vito);
  if (piedi) for (const m of manichini) if (sovrapposti(piedi, testaManichino(m))) {
    rimbalza(vito, ev, input.tenuto('salto')); spingiManichino(m, 0.6, vito.dir || 1); fermo = 0.04; break;
  }
  // arepas lanciate: volano ad arco, si fermano per terra (lì distraggono), urtano i manichini
  for (const p of arepas) {
    p.vita -= dt;
    if (p.ferma) continue;
    p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.giro += dt * 14;
    const t = mondo.tipo(Math.floor(p.x / T), Math.floor((p.y + 1) / T));
    if ((t === 1 || t === 2) && p.vy > 0) { p.y = Math.floor((p.y + 1) / T) * T - 1; p.ferma = true; audio.suona('mangia', 0.25, 1.3); polvere(p.x, p.y + 3, 3, 0.5, ['#e2bb66', '#c49442']); }
    else if (mondo.tipo(Math.floor(p.x / T), Math.floor(p.y / T)) === 1) { p.vx *= -0.3; }
    for (const m of manichini) if (!p.ferma && p.urtato !== m && sovrapposti({ x0: p.x - 2, x1: p.x + 2, y0: p.y - 1, y1: p.y + 1 }, corpoManichino(m))) {
      p.urtato = m;                                           // ogni manichino si urta una volta sola, poi l'arepa cade
      spingiManichino(m, 0.5, Math.sign(p.vx) || 1); p.vx *= -0.2; p.vy = -20; audio.suona('rimbalzo', 0.3, 1.4);
    }
  }
  for (let i = arepas.length - 1; i >= 0; i--) if (arepas[i].vita <= 0) arepas.splice(i, 1);
  lampoFlash -= dt;
  // raccogliere: arepas e telefono in tasca, buñuelos e mazamorra ridanno vita
  const corpoVito = { x0: vito.x - 4, x1: vito.x + 4, y0: vito.y - vito.h, y1: vito.y };
  for (const o of raccogli) {
    if (o.presoT > 0) { o.presoT -= dt; continue; }
    if (!sovrapposti(corpoVito, { x0: o.x - 3, x1: o.x + 3, y0: o.y - 7, y1: o.y })) continue;
    if (o.tipo === 'arepa') vito.oggetti.arepa++;
    else if (o.tipo === 'telefono') vito.oggetti.flash += 2;
    else { if (vito.vita >= vito.vitaMax) continue; vito.vita = Math.min(vito.vitaMax, vito.vita + (o.tipo === 'mazamorra' ? 2 : 1)); audio.suona('mangia', 0.5); }
    o.presoT = 8; audio.suona('raccogli', 0.5, 1.2); scintille(o.x, o.y - 4, 8, 0, ['#fff7e0', '#ffe066', '#ffffff']);
  }
  // passi
  if (vito.anim === 'corsa' && vito.aTerra) {
    if ((vito.frame === 1 || vito.frame === 5) && vito.frame !== passoPrima) { audio.suona('passo', 0.18); if (rnd() < 0.5) polvere(vito.x - vito.dir * 2, vito.y, 1, 0.4); }
    passoPrima = vito.frame;
  } else passoPrima = -1;

  for (const p of particelle) { p.vx *= 0.98; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vita -= dt; }
  for (let i = particelle.length - 1; i >= 0; i--) if (particelle[i].vita <= 0) particelle.splice(i, 1);
  cam.segui(vito, mondo, dt);
  pioggia.aggiorna(dt, meteo, cam, mondo);
}

/* ── disegno ── */
function disegnaSprite(img, ox, piedi, x, y, dir, v) {
  const sx = Math.round(x - v.x), sy = Math.round(y - v.y - piedi);
  if (dir >= 0) ctx.drawImage(img, sx - ox, sy);
  else { ctx.save(); ctx.translate(sx, 0); ctx.scale(-1, 1); ctx.drawImage(img, -ox, sy); ctx.restore(); }
}

/* come disegnaSprite, ma allungato/schiacciato attorno ai piedi (squash & stretch) */
function disegnaSpriteScalato(img, ox, piedi, x, y, dir, v, sc) {
  const sx = Math.round(x - v.x), sy = Math.round(y - v.y);
  ctx.save(); ctx.translate(sx, sy); ctx.scale(dir >= 0 ? sc.x : -sc.x, sc.y);
  ctx.drawImage(img, -ox, -piedi); ctx.restore();
}

function disegna() {
  const capelli = !vito.poteri.dash || vito.aTerra || vito.dashAria ? 'pronto' : 'senza';
  scala.x += (1 - scala.x) * 0.2; scala.y += (1 - scala.y) * 0.2;
  const v = cam.vista();
  v.rif = mondo.altezza - A - 3 * T;                       // la camera "a terra": riferimento verticale dello sfondo
  disegnaSfondo(ctx, sfondo, v, meteo, tempo);
  pioggia.disegnaDietro(ctx, v);
  ctx.drawImage(fondoLivello, -v.x, -v.y);

  for (const m of manichini) {
    const a = Math.max(-40, Math.min(40, Math.round(m.inclina / 4) * 4));
    disegnaSprite(MANICHINO[(m.lampo > 0 ? 'L' : '') + a], FRAME_M.ox, FRAME_M.piedi, m.x, m.y, 1, v);
    if (m.storditoT > 0) for (let k = 0; k < 3; k++) {          // stelline sopra la testa di chi è stordito
      const ang = tempo * 5 + k * 2.1, sx = Math.round(m.x - v.x + Math.cos(ang) * 5), sy = Math.round(m.y - m.h - 5 - v.y + Math.sin(ang) * 1.5);
      ctx.fillStyle = '#ffe066'; ctx.fillRect(sx, sy, 1, 1);
    }
  }
  // oggetti da raccogliere (galleggiano un po') e arepas lanciate
  for (const o of raccogli) {
    if (o.presoT > 0) continue;
    const img = OGGETTO[o.tipo], dy = Math.round(Math.sin(tempo * 3 + o.x) * 1);
    ctx.drawImage(img, Math.round(o.x - v.x - img.width / 2), Math.round(o.y - v.y - 8 + dy));
  }
  for (const p of arepas) ctx.drawImage(OGGETTO.arepa, Math.round(p.x - v.x - 3), Math.round(p.y - v.y - 2));
  // scie del dash: ombre viola che svaniscono
  for (const s of vito.scie) {
    ctx.globalAlpha = Math.max(0, s.vita / 0.22) * 0.55;
    const scia = SPRITE_VITO[`${capelli}-sole-1`].dash;
    disegnaSprite(scia[s.frame % scia.length], FRAME.ox, FRAME.piedi, s.x, s.y, s.dir, v);
  }
  ctx.globalAlpha = 1;
  const lampeggia = vito.feritoT > 0 && Math.floor(vito.feritoT * 14) % 2 === 0;
  if (!lampeggia) {                                            // la luce del sole, e sopra quella del cielo coperto quanto è scuro il cielo
    const dir = vito.azione ? vito.azione.dir : vito.dir, verso = dir >= 0 ? 1 : -1;
    disegnaSpriteScalato(SPRITE_VITO[`${capelli}-sole-${verso}`][vito.anim][vito.frame], FRAME.ox, FRAME.piedi, vito.x, vito.y, dir, v, scala);
    if (meteo.scure > 0.01) {
      ctx.globalAlpha = Math.min(1, meteo.scure);
      disegnaSpriteScalato(SPRITE_VITO[`${capelli}-coperto-${verso}`][vito.anim][vito.frame], FRAME.ox, FRAME.piedi, vito.x, vito.y, dir, v, scala);
      ctx.globalAlpha = 1;
    }
  }
  if (lampoFlash > 0) {                                        // il flash: un cono di luce bianca davanti a Vito
    const fx = Math.round(vito.x - v.x + vito.dir * 5), fy = Math.round(vito.y - v.y - 15);
    ctx.globalAlpha = Math.min(1, lampoFlash / 0.18) * 0.85; ctx.fillStyle = '#ffffff';
    for (let k = 0; k < 24; k++) { const h = 1 + Math.round(k * 0.45); ctx.fillRect(fx + vito.dir * k, fy - Math.floor(h / 2), 1, h); }
    ctx.globalAlpha = 1;
  }

  for (const p of particelle) { ctx.fillStyle = p.col; ctx.fillRect(Math.round(p.x - v.x), Math.round(p.y - v.y), p.d, p.d); }
  disegnaPrimoPiano(ctx, sfondo, v, tempo, meteo);
  if (meteo.buio > 0) { ctx.fillStyle = `rgba(14,20,38,${meteo.buio * 0.45 * (1 - meteo.lampo * 0.6)})`; ctx.fillRect(0, 0, L, A); }   // il temporale scurisce anche il primo piano (il lampo lo schiarisce)
  pioggia.disegnaDavanti(ctx, v);
  if (meteo.lampo > 0) { ctx.fillStyle = `rgba(225,232,255,${meteo.lampo * 0.16})`; ctx.fillRect(0, 0, L, A); }   // un filo di lampo anche sul primo piano

  // vita: piccoli rombi in alto a sinistra
  for (let i = 0; i < vito.vitaMax; i++) {
    const x = 6 + i * 7, y = 6, pieno = i < vito.vita;
    ctx.fillStyle = '#1b1426'; ctx.fillRect(x - 1, y - 1, 7, 7);
    ctx.fillStyle = pieno ? '#e4b33c' : '#3a3446'; ctx.fillRect(x, y, 5, 5);
    if (pieno) { ctx.fillStyle = '#f6d77a'; ctx.fillRect(x, y, 5, 1); }
  }
  // in tasca: arepas e cariche del flash
  ctx.drawImage(OGGETTO.arepa, 5, 15); scrivi(ctx, String(vito.oggetti.arepa), 13, 16, '#f4efe2');
  ctx.drawImage(OGGETTO.telefono, 20, 14); scrivi(ctx, String(vito.oggetti.flash), 26, 16, '#f4efe2');
  const [tArepa, tFlash] = input.padUsato ? ['X', 'Y'] : ['Q', 'E'];          // con che tasto si usano
  for (const [t, x] of [[tArepa, 6], [tFlash, 21]]) { scrivi(ctx, t, x + 1, 24, '#1b1426'); scrivi(ctx, t, x, 23, '#b9b2cc'); }
  if (DEBUG.attivo) {
    const a = areaTuffo(vito);
    ctx.strokeStyle = '#0f0'; ctx.strokeRect(Math.round(vito.x - vito.w / 2 - v.x) + 0.5, Math.round(vito.y - vito.h - v.y) + 0.5, vito.w, vito.h);
    if (a) { ctx.strokeStyle = '#f00'; ctx.strokeRect(Math.round(a.x0 - v.x) + 0.5, Math.round(a.y0 - v.y) + 0.5, a.x1 - a.x0, a.y1 - a.y0); }
    ctx.fillStyle = '#fff'; ctx.font = '6px monospace';
    ctx.fillText(`${vito.anim} f${vito.frame} vx${vito.vx.toFixed(0)} vy${vito.vy.toFixed(0)} ${vito.aTerra ? 'terra' : 'aria'}${vito.sulMuro ? ' muro' : ''} dash${vito.dashAria ? '+' : '-'}`, 4, A - 6);
  }
}

/* ── ciclo ── */
let ultimo = performance.now(), resto = 0;
function ciclo(ora) {
  resto += Math.min(0.25, (ora - ultimo) / 1000); ultimo = ora;
  while (resto >= TICK) { aggiorna(TICK); resto -= TICK; }
  disegna();
  requestAnimationFrame(ciclo);
}
requestAnimationFrame(ciclo);

addEventListener('keydown', (e) => { if (e.code === 'F3') { DEBUG.attivo = !DEBUG.attivo; e.preventDefault(); } });

// i comandi spariscono alla prima mossa

// per i test automatici e per tarare dalla console
window.__vitossea = { vito, input, mondo, manichini, cam, PARAMETRI, DEBUG, meteo, arepas, raccogli };
