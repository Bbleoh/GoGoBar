/* ════════════════════════════════════════════════════════════════
   I SUONI IN MOTO (livello 3), sintetizzati come i rumori del posto (motore/ambiente.js):
     sirena  la camioneta di Migración: il lamento che sale e scende (più forte, più acuto e più svelto quando è
             vicina; lontana è ovattata), da sinistra, dove sta lei
     motore  la GN 125: il monocilindrico che batte basso al minimo e sale coi giri; col gas il filtro si apre
   creaSuoniMoto() → { avvia(), aggiorna({ sirena 0..1, vicino 0..1, motore 0..1, giri 0..1+, gas, aria }) }
════════════════════════════════════════════════════════════════ */
export function creaSuoniMoto() {
  let ctx = null, master = null, s = null, m = null, fase = 0, prima = 0;
  function avvia() {
    if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination);
    // la sirena: due oscillatori (dente di sega e quadra) nel passabasso, col panorama a sinistra
    s = { a: ctx.createOscillator(), b: ctx.createOscillator(), f: ctx.createBiquadFilter(), g: ctx.createGain(), p: ctx.createStereoPanner ? ctx.createStereoPanner() : null };
    s.a.type = 'sawtooth'; s.b.type = 'square'; s.f.type = 'lowpass'; s.f.Q.value = 2; s.g.gain.value = 0;
    const gb = ctx.createGain(); gb.gain.value = 0.35;
    s.a.connect(s.f); s.b.connect(gb).connect(s.f);
    if (s.p) { s.p.pan.value = -0.6; s.f.connect(s.g).connect(s.p).connect(master); } else s.f.connect(s.g).connect(master);
    s.a.start(); s.b.start();
    // il motore: il battito basso (dente di sega), una sub-ottava quadra, il passabasso che si apre col gas
    m = { a: ctx.createOscillator(), b: ctx.createOscillator(), f: ctx.createBiquadFilter(), g: ctx.createGain(), lfo: ctx.createOscillator(), lg: ctx.createGain() };
    m.a.type = 'sawtooth'; m.b.type = 'square'; m.f.type = 'lowpass'; m.f.Q.value = 3; m.g.gain.value = 0;
    const mb = ctx.createGain(); mb.gain.value = 0.5;
    m.lfo.type = 'square'; m.lg.gain.value = 0;                        // il "put-put" del monocilindrico: l'ampiezza che pulsa
    m.lfo.connect(m.lg).connect(m.g.gain);
    m.a.connect(m.f); m.b.connect(mb).connect(m.f); m.f.connect(m.g).connect(master);
    m.a.start(); m.b.start(); m.lfo.start();
    addEventListener('visibilitychange', () => { if (document.hidden) ctx.suspend(); else ctx.resume(); });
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
    },
  };
}
