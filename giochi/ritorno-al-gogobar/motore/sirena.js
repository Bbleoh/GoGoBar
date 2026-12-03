/* ════════════════════════════════════════════════════════════════
   I SUONI IN MOTO (livello 3), sintetizzati come i rumori del posto (motore/ambiente.js):
     sirena   la camioneta di Migración: il lamento che sale e scende (più forte, più acuto e più svelto quando è
              vicina; lontana è ovattata), da sinistra, dove sta lei
     motore   la GN 125: il monocilindrico che batte basso al minimo e sale coi giri; col gas il filtro si apre
     rombo    la macchina che arriva da dietro a tutta: il motore che cresce e sale di tono avvicinandosi (niente sirena:
              si distingue dalla camioneta), da sinistra
     stridio  le gomme che stridono: la macchina davanti che inchioda
     vento    il vento nelle orecchie, forte: rumore nel passabanda, sale con la velocità
     crac     la seconda botta (fragili): lamiera e vetro
     bip      il bip-bip-bip della retromarcia (le macchine che escono dalle officine)
   creaSuoniMoto() → { avvia(), aggiorna({ sirena 0..1, vicino 0..1, motore 0..1, giri 0..1+, gas, aria, rombo 0..1, vento 0..1+ }), stridio(vol), crac(), bip(vol) }
════════════════════════════════════════════════════════════════ */
import { inPausa, registraAudio } from './pausa.js';
export function creaSuoniMoto() {
  let ctx = null, master = null, s = null, m = null, r = null, w = null, rumore = null, fase = 0, prima = 0;
  function avvia() {
    if (ctx) { if (ctx.state === 'suspended' && !document.hidden && !inPausa()) ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination);
    const pan = (v) => { if (!ctx.createStereoPanner) return null; const p = ctx.createStereoPanner(); p.pan.value = v; return p; };
    // la sirena: due oscillatori (dente di sega e quadra) nel passabasso, col panorama a sinistra
    s = { a: ctx.createOscillator(), b: ctx.createOscillator(), f: ctx.createBiquadFilter(), g: ctx.createGain(), p: pan(-0.6) };
    s.a.type = 'sawtooth'; s.b.type = 'square'; s.f.type = 'lowpass'; s.f.Q.value = 2; s.g.gain.value = 0;
    const gb = ctx.createGain(); gb.gain.value = 0.35;
    s.a.connect(s.f); s.b.connect(gb).connect(s.f);
    if (s.p) s.f.connect(s.g).connect(s.p).connect(master); else s.f.connect(s.g).connect(master);
    s.a.start(); s.b.start();
    // il motore: il battito basso (dente di sega), una sub-ottava quadra, il passabasso che si apre col gas
    m = { a: ctx.createOscillator(), b: ctx.createOscillator(), f: ctx.createBiquadFilter(), g: ctx.createGain(), lfo: ctx.createOscillator(), lg: ctx.createGain() };
    m.a.type = 'sawtooth'; m.b.type = 'square'; m.f.type = 'lowpass'; m.f.Q.value = 3; m.g.gain.value = 0;
    const mb = ctx.createGain(); mb.gain.value = 0.5;
    m.lfo.type = 'square'; m.lg.gain.value = 0;                        // il "put-put" del monocilindrico: l'ampiezza che pulsa
    m.lfo.connect(m.lg).connect(m.g.gain);
    m.a.connect(m.f); m.b.connect(mb).connect(m.f); m.f.connect(m.g).connect(master);
    m.a.start(); m.b.start(); m.lfo.start();
    // il rombo della macchina da dietro: due denti di sega un po' stonati, il passabasso, da sinistra
    r = { a: ctx.createOscillator(), b: ctx.createOscillator(), f: ctx.createBiquadFilter(), g: ctx.createGain(), p: pan(-0.5) };
    r.a.type = 'sawtooth'; r.b.type = 'sawtooth'; r.b.detune.value = 14; r.f.type = 'lowpass'; r.f.Q.value = 1.5; r.g.gain.value = 0;
    r.a.connect(r.f); r.b.connect(r.f);
    if (r.p) r.f.connect(r.g).connect(r.p).connect(master); else r.f.connect(r.g).connect(master);
    r.a.start(); r.b.start();
    rumore = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = rumore.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // il vento: il rumore in giro continuo, nel passabanda
    w = { src: ctx.createBufferSource(), f: ctx.createBiquadFilter(), g: ctx.createGain() };
    w.src.buffer = rumore; w.src.loop = true; w.f.type = 'bandpass'; w.f.Q.value = 0.6; w.f.frequency.value = 700; w.g.gain.value = 0;
    w.src.connect(w.f).connect(w.g).connect(master); w.src.start();
    registraAudio(ctx); addEventListener('visibilitychange', () => { if (document.hidden) ctx.suspend(); else if (!inPausa()) ctx.resume(); });
  }
  ['pointerdown', 'keydown', 'touchend'].forEach((e) => addEventListener(e, avvia, { passive: true }));
  addEventListener('gamepadconnected', avvia);

  return {
    avvia,
    aggiorna(o) {
      if (!ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime, dt = Math.min(0.1, t - prima); prima = t;
      // la sirena: il lamento (su e giù) più svelto e più acuto da vicino
      const k = Math.max(0, Math.min(1, o.sirena || 0)), vic = Math.max(0, Math.min(1, o.vicino || 0));
      fase += dt * (0.45 + vic * 0.9);
      const u = 0.5 - 0.5 * Math.cos(fase * Math.PI * 2), base = 540 + vic * 220, f = base * (1 + 0.42 * u);
      s.a.frequency.setTargetAtTime(f, t, 0.02); s.b.frequency.setTargetAtTime(f * 0.5, t, 0.02);
      s.f.frequency.setTargetAtTime(700 + k * k * 2600, t, 0.1);
      s.g.gain.setTargetAtTime(0.11 * k * k, t, 0.15);
      // il motore
      const acceso = (o.motore || 0) > 0, giri = Math.max(0, o.giri || 0), gas = acceso && o.gas;
      const fm = 26 + giri * 70 + (o.aria ? 14 : 0);
      m.a.frequency.setTargetAtTime(fm, t, 0.06); m.b.frequency.setTargetAtTime(fm * 0.5, t, 0.06);
      m.lfo.frequency.setTargetAtTime(fm * 0.25, t, 0.06);
      m.f.frequency.setTargetAtTime(180 + giri * 380 + (gas ? 320 : 0), t, 0.08);
      const vol = acceso ? 0.05 + (gas ? 0.035 : 0) + giri * 0.02 : 0;
      m.g.gain.setTargetAtTime(vol, t, 0.12); m.lg.gain.setTargetAtTime(vol * 0.6, t, 0.12);
      // il rombo: più forte e più acuto avvicinandosi
      const rr = Math.max(0, Math.min(1, o.rombo || 0)), fr = 55 + rr * 70;
      r.a.frequency.setTargetAtTime(fr, t, 0.05); r.b.frequency.setTargetAtTime(fr * 1.5, t, 0.05);
      r.f.frequency.setTargetAtTime(300 + rr * 1500, t, 0.08);
      r.g.gain.setTargetAtTime(0.09 * rr * rr, t, 0.1);
      // il vento: da metà velocità in su
      const vv = Math.max(0, Math.min(1.3, o.vento || 0) - 0.45) / 0.85;
      w.f.frequency.setTargetAtTime(500 + vv * 900, t, 0.2); w.g.gain.setTargetAtTime(0.07 * vv * vv, t, 0.2);
    },
    /* il bip della retromarcia: tre bip acuti */
    bip(vol = 0.3) {
      if (!ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime;
      for (let k = 0; k < 3; k++) {
        const o = ctx.createOscillator(), gg = ctx.createGain(), t0 = t + k * 0.32;
        o.type = 'square'; o.frequency.value = 1180; gg.gain.setValueAtTime(0.0001, t0); gg.gain.exponentialRampToValueAtTime(vol * 0.35, t0 + 0.01);
        gg.gain.setValueAtTime(vol * 0.35, t0 + 0.14); gg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
        o.connect(gg).connect(master); o.start(t0); o.stop(t0 + 0.18);
      }
    },
    /* la seconda botta: un colpo di lamiera (quadra che crolla) e i vetri (rumore acuto che si spegne) */
    crac() {
      if (!ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime, o = ctx.createOscillator(), go = ctx.createGain(), src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'square'; o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.35);
      go.gain.setValueAtTime(0.25, t); go.gain.exponentialRampToValueAtTime(0.0001, t + 0.4); o.connect(go).connect(master); o.start(t); o.stop(t + 0.42);
      src.buffer = rumore; f.type = 'highpass'; f.frequency.value = 3500; g.gain.setValueAtTime(0.3, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      src.connect(f).connect(g).connect(master); src.start(t, Math.random() * 0.4); src.stop(t + 0.55);
    },
    /* le gomme che stridono: rumore in un passabanda stretto e acuto che scende un po' */
    stridio(vol = 0.5) {
      if (!ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = rumore; f.type = 'bandpass'; f.Q.value = 18; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(2300, t + 0.55);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.03); g.gain.setValueAtTime(vol * 0.8, t + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      src.connect(f).connect(g).connect(master); src.start(t, Math.random() * 0.3); src.stop(t + 0.65);
    },
  };
}
