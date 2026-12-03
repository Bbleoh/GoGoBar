/* Effetti sonori: per ora quelli CC0 di Corri Marf (giochi/corri-marf/sfx/, vedi la sua LICENZA.txt).
   Ogni effetto può avere più varianti (salto-1, salto-2...): se ne sceglie una a caso,
   con un filo di intonazione casuale così i colpi ripetuti non suonano meccanici. */
import { inPausa, registraAudio } from './pausa.js';
const CARTELLA = '../corri-marf/sfx/';
const SUONI = {
  salto:   ['salto-1', 'salto-2', 'salto-3'],
  atterra: ['atterra-1', 'atterra-2'],
  passo:   ['passo-1', 'passo-2', 'passo-3', 'passo-4', 'passo-5'],
  fendente:['swish-1', 'swish-2', 'swish-3'],
  dash:    ['whoosh-1', 'whoosh-2'],
  colpito: ['pugno-1', 'pugno-2', 'pugno-3'],
  pesante: ['mazzata'],
  rimbalzo:['thump-1', 'thump-2'],
  ahi:     ['ahi-1', 'ahi-2', 'ahi-3'],
  sforzo:  ['sforzo-1', 'sforzo-2'],
  tuono:   ['boato'],
  lancio:  ['swish-1', 'swish-2'],
  flash:   ['click'],
  raccogli:['ding'],
  mangia:  ['morso'],
  vuoto:   ['errore'],
};

export function creaAudio() {
  let ctx = null, master = null;
  const buffer = {};
  let volume = 0.7;

  function avvia() {
    if (ctx) { if (ctx.state === 'suspended' && !inPausa()) ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ctx.createGain(); master.gain.value = volume; master.connect(ctx.destination); registraAudio(ctx);
    for (const nome of new Set(Object.values(SUONI).flat())) {
      fetch(CARTELLA + nome + '.mp3').then((r) => r.arrayBuffer()).then((d) => ctx.decodeAudioData(d))
        .then((b) => { buffer[nome] = b; }).catch(() => {});
    }
  }
  // il browser lascia partire l'audio solo dopo un gesto (col dito, sull'iPhone, vale solo quando si alza: touchend)
  ['pointerdown', 'keydown', 'touchstart', 'touchend'].forEach((ev) => addEventListener(ev, avvia, { passive: true }));
  addEventListener('gamepadconnected', avvia);

  function suona(effetto, vol = 1, tono = 1) {
    if (!ctx || !SUONI[effetto]) return;
    const pronti = SUONI[effetto].filter((n) => buffer[n]);
    if (!pronti.length) return;
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = buffer[pronti[Math.floor(Math.random() * pronti.length)]];
    src.playbackRate.value = tono * (0.94 + Math.random() * 0.12);
    g.gain.value = vol;
    src.connect(g).connect(master);
    src.start();
  }
  /* lo splash nell'acqua: rumore bianco filtrato che scende (sintetizzato, non c'è un campione) */
  function schizzo(vol = 1) {
    if (!ctx) return;
    const t = ctx.currentTime, n = Math.floor(ctx.sampleRate * 0.7), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    const src = ctx.createBufferSource(); src.buffer = b;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.8;
    f.frequency.setValueAtTime(2200, t); f.frequency.exponentialRampToValueAtTime(380, t + 0.6);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9 * vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
    src.connect(f).connect(g).connect(master); src.start(t);
  }
  /* un abbaio: due colpi di rumore e voce che scendono (come un cane di strada) */
  function abbaia(vol = 0.6) {
    if (!ctx) return;
    for (const dt of [0, 0.19]) {
      const t = ctx.currentTime + dt, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(260, t + 0.11);
      f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 1.5;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * 0.5, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
      o.connect(f).connect(g).connect(master); o.start(t); o.stop(t + 0.16);
    }
  }
  return { suona, avvia, schizzo, abbaia, set volume(v) { volume = v; if (master) master.gain.value = v; } };
}
