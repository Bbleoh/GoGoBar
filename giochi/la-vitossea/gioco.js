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
import { creaSfondo, disegnaSfondo, disegnaPrimoPiano } from './arte/sfondo.js';
import { creaPioggia } from './arte/pioggia.js';
import { creaMeteo } from './motore/meteo.js';
import { palestra } from './livelli/palestra.js';

const tela = document.getElementById('gioco');
const { ctx } = creaSchermo(tela);
const input = creaInput();
const audio = creaAudio();
const cam = creaCamera();
const DEBUG = { attivo: /[?&]debug\b/.test(location.search) };

/* ── cottura degli sprite: ogni frame di ogni animazione, una volta sola ── */
function inTela(img) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').putImageData(img, 0, 0); return c; }
// Vito cotto con la luce di ogni tempo (sole, nuvole, pioggia): il gioco usa quella del cielo del momento
const SPRITE_LUCE = {};
for (const [tempo, luce] of [['sereno', LUCI.sole], ['nuvoloso', LUCI.nuvole], ['pioggia', LUCI.pioggia]]) {
  SPRITE_LUCE[tempo] = {};
  for (const nome in ANIMAZIONI) SPRITE_LUCE[tempo][nome] = Array.from({ length: ANIMAZIONI[nome].frames }, (_, i) => inTela(frameVito(nome, i, luce)));
}
let SPRITE = SPRITE_LUCE.sereno;
const MANICHINO = {};
for (let a = -40; a <= 40; a += 4) { MANICHINO[a] = inTela(frameManichino(a)); MANICHINO['L' + a] = inTela(frameManichino(a, true)); }
const OGGETTO = { arepa: spriteOggetto('arepa'), telefono: spriteOggetto('telefono'), bunuelo: spriteOggetto('bunuelo'), mazamorra: spriteOggetto('mazamorra') };

/* ── livello ── */
const mondo = creaMondo(palestra(), { V: 'vito', M: 'manichino', a: 'arepa', f: 'telefono', b: 'bunuelo', z: 'mazamorra' });
const fondoLivello = disegnaLivello(mondo);
const sfondo = creaSfondo();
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
  for (let i = 0; i < n; i++) particelle.push({ x: x + (rnd() - 0.5) * 10, y: y - rnd() * 3, vx: (rnd() - 0.5) * 90 * forza, vy: -rnd() * 60 * forza,
    g: 200, vita: 0.25 + rnd() * 0.25, col: colori[Math.floor(rnd() * colori.length)], d: 1 + (rnd() < 0.3 ? 1 : 0) });
}
function scintille(x, y, n, dir = 0, colori = ['#fff7e0', '#ffd678', '#ff9a46']) {
  for (let i = 0; i < n; i++) {
    const a = (dir ? (dir > 0 ? 0 : Math.PI) : rnd() * Math.PI * 2) + (rnd() - 0.5) * 1.6, v = 80 + rnd() * 220;
    particelle.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, g: 500, vita: 0.15 + rnd() * 0.2, col: colori[Math.floor(rnd() * colori.length)], d: 1 });
  }
}

/* ── eventi di Vito: suoni, polvere, scossa ── */
let fermo = 0;           // hit-stop: il mondo si ferma un attimo quando il colpo arriva
function ev(nome, d) {
  switch (nome) {
    case 'salto': audio.suona('salto', 0.5); polvere(d.x, d.y, 6, 0.7); break;
    case 'saltoMuro': audio.suona('salto', 0.5, 1.1); polvere(d.x, d.y, 6, 0.8); break;
    case 'atterra': if (d.forza > 0.35) { audio.suona('atterra', 0.25 + d.forza * 0.4); polvere(d.x, d.y, 4 + Math.round(d.forza * 8), d.forza); } break;
    case 'dash': audio.suona('dash', 0.55); polvere(d.x - d.dir * 6, d.y, 8, 1, ['#33285a', '#221a38', '#8a6bff']); break;
    case 'tuffo': audio.suona('dash', 0.35, 0.7); break;
    case 'lancia': audio.suona('lancio', 0.5); arepas.push({ x: d.x, y: d.y, vx: d.dir * 300 + vito.vx * 0.3, vy: -230, ferma: false, vita: 6, giro: 0 }); break;
    case 'flash':
      audio.suona('flash', 0.7); lampoFlash = 0.18;
      for (const m of manichini) { const dx = (m.x - d.x) * d.dir; if (dx > -10 && dx < 150 && Math.abs(m.y - vito.y) < 70) { m.storditoT = 2; spingiManichino(m, 0.4, d.dir); } }
      break;
    case 'vuoto': audio.suona('vuoto', 0.3); break;
    case 'rimbalzo': audio.suona('rimbalzo', 0.6); polvere(d.x, d.y, 8, 1.2); break;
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
  if (meteo.tuono) audio.suona('tuono', 0.5, 0.55);
  if (fermo > 0) { fermo -= dt; return; }
  aggiornaVito(vito, input, mondo, dt, ev);
  for (const m of manichini) aggiornaManichino(m, dt);

  // tuffo sulle teste dei manichini: rimbalzo
  const piedi = areaTuffo(vito);
  if (piedi) for (const m of manichini) if (sovrapposti(piedi, testaManichino(m))) {
    rimbalza(vito, ev); spingiManichino(m, 0.6, vito.dir || 1); fermo = 0.04; break;
  }
  // arepas lanciate: volano ad arco, si fermano per terra (lì distraggono), urtano i manichini
  for (const p of arepas) {
    p.vita -= dt;
    if (p.ferma) continue;
    p.vy += 1300 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.giro += dt * 14;
    const t = mondo.tipo(Math.floor(p.x / T), Math.floor((p.y + 3) / T));
    if ((t === 1 || t === 2) && p.vy > 0) { p.y = Math.floor((p.y + 3) / T) * T - 3; p.ferma = true; audio.suona('mangia', 0.25, 1.3); polvere(p.x, p.y + 3, 3, 0.5, ['#e2bb66', '#c49442']); }
    else if (mondo.tipo(Math.floor(p.x / T), Math.floor(p.y / T)) === 1) { p.vx *= -0.3; }
    for (const m of manichini) if (!p.ferma && p.urtato !== m && sovrapposti({ x0: p.x - 4, x1: p.x + 4, y0: p.y - 3, y1: p.y + 3 }, corpoManichino(m))) {
      p.urtato = m;                                           // ogni manichino si urta una volta sola, poi l'arepa cade
      spingiManichino(m, 0.5, Math.sign(p.vx) || 1); p.vx *= -0.2; p.vy = -60; audio.suona('rimbalzo', 0.3, 1.4);
    }
  }
  for (let i = arepas.length - 1; i >= 0; i--) if (arepas[i].vita <= 0) arepas.splice(i, 1);
  lampoFlash -= dt;
  // raccogliere: arepas e telefono in tasca, buñuelos e mazamorra ridanno vita
  const corpoVito = { x0: vito.x - 10, x1: vito.x + 10, y0: vito.y - vito.h, y1: vito.y };
  for (const o of raccogli) {
    if (o.presoT > 0) { o.presoT -= dt; continue; }
    if (!sovrapposti(corpoVito, { x0: o.x - 8, x1: o.x + 8, y0: o.y - 16, y1: o.y })) continue;
    if (o.tipo === 'arepa') vito.oggetti.arepa++;
    else if (o.tipo === 'telefono') vito.oggetti.flash += 2;
    else { if (vito.vita >= vito.vitaMax) continue; vito.vita = Math.min(vito.vitaMax, vito.vita + (o.tipo === 'mazamorra' ? 2 : 1)); audio.suona('mangia', 0.5); }
    o.presoT = 8; audio.suona('raccogli', 0.5, 1.2); scintille(o.x, o.y - 8, 8, 0, ['#fff7e0', '#ffe066', '#ffffff']);
  }
  // passi
  if (vito.anim === 'corsa' && vito.aTerra) {
    if ((vito.frame === 1 || vito.frame === 5) && vito.frame !== passoPrima) { audio.suona('passo', 0.18); if (rnd() < 0.5) polvere(vito.x - vito.dir * 4, vito.y, 1, 0.4); }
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

function disegna() {
  SPRITE = SPRITE_LUCE[meteo.f > 0.5 ? meteo.a : meteo.da];
  const v = cam.vista();
  v.rif = mondo.altezza - A - 3 * T;                       // la camera "a terra": riferimento verticale dello sfondo
  disegnaSfondo(ctx, sfondo, v, meteo, tempo);
  pioggia.disegnaDietro(ctx, v);
  ctx.drawImage(fondoLivello, -v.x, -v.y);

  for (const m of manichini) {
    const a = Math.max(-40, Math.min(40, Math.round(m.inclina / 4) * 4));
    disegnaSprite(MANICHINO[(m.lampo > 0 ? 'L' : '') + a], FRAME_M.ox, FRAME_M.piedi, m.x, m.y, 1, v);
    if (m.storditoT > 0) for (let k = 0; k < 3; k++) {          // stelline sopra la testa di chi è stordito
      const ang = tempo * 5 + k * 2.1, sx = Math.round(m.x - v.x + Math.cos(ang) * 9), sy = Math.round(m.y - m.h - 10 - v.y + Math.sin(ang) * 3);
      ctx.fillStyle = '#ffe066'; ctx.fillRect(sx, sy, 1, 1); ctx.fillRect(sx - 1, sy, 3, 1); ctx.fillRect(sx, sy - 1, 1, 3);
    }
  }
  // oggetti da raccogliere (galleggiano un po') e arepas lanciate
  for (const o of raccogli) {
    if (o.presoT > 0) continue;
    const img = OGGETTO[o.tipo], dy = Math.round(Math.sin(tempo * 3 + o.x) * 1.5);
    ctx.fillStyle = 'rgba(255,240,180,0.25)'; ctx.fillRect(Math.round(o.x - v.x - img.width / 2 - 1), Math.round(o.y - v.y - 14 + dy - 1), img.width + 2, img.height + 2);
    ctx.drawImage(img, Math.round(o.x - v.x - img.width / 2), Math.round(o.y - v.y - 14 + dy));
  }
  for (const p of arepas) ctx.drawImage(OGGETTO.arepa, Math.round(p.x - v.x - 5), Math.round(p.y - v.y - 3));
  // scie del dash: ombre viola che svaniscono
  for (const s of vito.scie) {
    ctx.globalAlpha = Math.max(0, s.vita / 0.22) * 0.55;
    disegnaSprite(SPRITE.dash[s.frame % SPRITE.dash.length], FRAME.ox, FRAME.piedi, s.x, s.y, s.dir, v);
  }
  ctx.globalAlpha = 1;
  const lampeggia = vito.feritoT > 0 && Math.floor(vito.feritoT * 14) % 2 === 0;
  if (!lampeggia) disegnaSprite(SPRITE[vito.anim][vito.frame], FRAME.ox, FRAME.piedi, vito.x, vito.y, vito.azione ? vito.azione.dir : vito.dir, v);
  if (lampoFlash > 0) {                                        // il flash: un cono di luce bianca davanti a Vito
    const fx = Math.round(vito.x - v.x + vito.dir * 14), fy = Math.round(vito.y - v.y - 46);
    ctx.globalAlpha = Math.min(1, lampoFlash / 0.18) * 0.85; ctx.fillStyle = '#ffffff';
    for (let k = 0; k < 60; k += 2) { const h = 3 + k * 0.6; ctx.fillRect(fx + vito.dir * k - (vito.dir < 0 ? 2 : 0), fy - h / 2, 2, h); }
    ctx.globalAlpha = 1;
  }

  for (const p of particelle) { ctx.fillStyle = p.col; ctx.fillRect(Math.round(p.x - v.x), Math.round(p.y - v.y), p.d, p.d); }
  disegnaPrimoPiano(ctx, sfondo, v);
  if (meteo.buio > 0) { ctx.fillStyle = `rgba(14,20,38,${meteo.buio * 0.45})`; ctx.fillRect(0, 0, L, A); }   // il temporale scurisce anche il primo piano
  pioggia.disegnaDavanti(ctx, v);
  if (meteo.lampo > 0) { ctx.fillStyle = `rgba(235,240,255,${meteo.lampo * 0.55})`; ctx.fillRect(0, 0, L, A); }

  // vita: piccoli rombi in alto a sinistra
  for (let i = 0; i < vito.vitaMax; i++) {
    const x = 12 + i * 12, y = 12, pieno = i < vito.vita;
    ctx.fillStyle = '#120e16'; ctx.fillRect(x - 1, y - 1, 9, 9);
    ctx.fillStyle = pieno ? '#e4b33c' : '#3a3446'; ctx.fillRect(x, y, 7, 7);
    if (pieno) { ctx.fillStyle = '#f6d77a'; ctx.fillRect(x, y, 7, 2); }
  }
  // in tasca: arepas e cariche del flash
  ctx.drawImage(OGGETTO.arepa, 12, 26); scrivi(ctx, 'X' + vito.oggetti.arepa, 25, 27, '#f4efe2');
  ctx.drawImage(OGGETTO.telefono, 46, 25); scrivi(ctx, 'X' + vito.oggetti.flash, 54, 27, '#f4efe2');
  if (DEBUG.attivo) {
    const a = areaTuffo(vito);
    ctx.strokeStyle = '#0f0'; ctx.strokeRect(Math.round(vito.x - vito.w / 2 - v.x) + 0.5, Math.round(vito.y - vito.h - v.y) + 0.5, vito.w, vito.h);
    if (a) { ctx.strokeStyle = '#f00'; ctx.strokeRect(Math.round(a.x0 - v.x) + 0.5, Math.round(a.y0 - v.y) + 0.5, a.x1 - a.x0, a.y1 - a.y0); }
    ctx.fillStyle = '#fff'; ctx.font = '8px monospace';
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
const aiuto = document.getElementById('aiuto');
addEventListener('keydown', () => aiuto && aiuto.classList.add('via'), { once: true });

// per i test automatici e per tarare dalla console
window.__vitossea = { vito, input, mondo, manichini, cam, PARAMETRI, DEBUG, meteo, arepas, raccogli };
