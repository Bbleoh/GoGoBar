/* ════════════════════════════════════════════════════════════════
   I RUMORI DEL POSTO, sintetizzati: si sentono avvicinandosi a quel che li fa.
     fiume     il río Medellín: il fondo basso dell'acqua e lo scroscio, che va e viene piano
     traffico  l'Autopista: il rombo dei motori, il fruscio di ogni veicolo che passa, ogni tanto un clacson
     vento     il vento della cresta (livello 4): il soffio che sale con le raffiche e fischia
   creaAmbiente() → { avvia(), fiume(vol), traffico(vol), vento(vol), passa(vol, pan, verso), clacson(vol, pan), aggiorna() }
════════════════════════════════════════════════════════════════ */
import { inPausa, registraAudio } from './pausa.js';
export function creaAmbiente() {
  let ctx = null, master = null, bianco = null, marrone = null;
  const anelli = {};
  const voluto = { fiume: 0, traffico: 0, uccellini: 0, vento: 0 };
  let prossimoCanto = 0;
  function rumore(sec, colore) {
    const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0);
    let u = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (colore) { u = (u + 0.02 * w) / 1.02; d[i] = u * 3.5; } else d[i] = w; }
    return b;
  }
  function anello(buf, tipo, freq, q) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = buf; s.loop = true; f.type = tipo; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0;
    s.connect(f).connect(g).connect(master); s.start(0, Math.random() * buf.duration);
    return { f, g };
  }
  function avvia() {
    if (ctx) { if (ctx.state === 'suspended' && !document.hidden && !inPausa()) ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ctx.createGain(); master.gain.value = 0.6; master.connect(ctx.destination);
    bianco = rumore(2.3, false); marrone = rumore(3.1, true);
    anelli.fiumeFondo = anello(marrone, 'lowpass', 500, 0.6);            // il fondo dell'acqua
    anelli.fiumeScroscio = anello(bianco, 'bandpass', 1300, 0.7);       // lo scroscio contro i piloni
    anelli.motori = anello(marrone, 'lowpass', 260, 0.9);               // il rombo dell'Autopista
    anelli.vento = anello(bianco, 'bandpass', 520, 1.4);                // il vento della cresta
    registraAudio(ctx); addEventListener('visibilitychange', () => { if (document.hidden) ctx.suspend(); else if (!inPausa()) ctx.resume(); });
  }
  ['pointerdown', 'keydown', 'touchend'].forEach((e) => addEventListener(e, avvia, { passive: true }));
  addEventListener('gamepadconnected', avvia);

  return {
    avvia,
    fiume(v) { voluto.fiume = v; },
    traffico(v) { voluto.traffico = v; },
    uccellini(v) { voluto.uccellini = v; },
    vento(v) { voluto.vento = v; },
    /* un veicolo che passa davanti a Vito: un fruscio che sale e scende, da una parte all'altra */
    passa(vol, pan, verso, grosso = false) {
      if (!ctx || ctx.state !== 'running' || vol < 0.01) return;
      const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      s.buffer = bianco; f.type = 'bandpass'; f.Q.value = 0.8;
      f.frequency.setValueAtTime(grosso ? 500 : 900, t); f.frequency.exponentialRampToValueAtTime(grosso ? 220 : 380, t + 0.7);   // l'effetto Doppler, a orecchio
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * (grosso ? 0.5 : 0.35), t + 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
      if (p) { p.pan.setValueAtTime(-verso * 0.8 + pan * 0.2, t); p.pan.linearRampToValueAtTime(verso * 0.8 + pan * 0.2, t + 0.7); s.connect(f).connect(g).connect(p).connect(master); }
      else s.connect(f).connect(g).connect(master);
      s.start(t, Math.random()); s.stop(t + 0.85);
    },
    /* un clacson: due note quadre un po' stonate, corte */
    clacson(vol, pan) {
      if (!ctx || ctx.state !== 'running' || vol < 0.01) return;
      const t = ctx.currentTime, g = ctx.createGain(), f = ctx.createBiquadFilter(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      f.type = 'lowpass'; f.frequency.value = 1800;
      const lungo = Math.random() < 0.5 ? 0.18 : 0.42, doppio = Math.random() < 0.5;
      g.gain.setValueAtTime(0.0001, t);
      for (const [a, b] of doppio ? [[0, lungo * 0.5], [lungo * 0.65, lungo * 1.1]] : [[0, lungo]]) { g.gain.setValueAtTime(vol * 0.12, t + a); g.gain.setValueAtTime(0.0001, t + b); }
      for (const fr of [415, 494]) { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = fr * (0.98 + Math.random() * 0.04); o.connect(f); o.start(t); o.stop(t + lungo * 1.2); }
      if (p) { p.pan.value = pan; f.connect(g).connect(p).connect(master); } else f.connect(g).connect(master);
    },
    aggiorna() {
      if (!ctx || ctx.state !== 'running') return;
      const t = ctx.currentTime;
      anelli.fiumeFondo.g.gain.setTargetAtTime(voluto.fiume * 0.5, t, 0.25);
      anelli.fiumeScroscio.g.gain.setTargetAtTime(voluto.fiume * (0.1 + 0.04 * Math.sin(t * 0.7)), t, 0.25);
      anelli.fiumeScroscio.f.frequency.setTargetAtTime(1200 + 300 * Math.sin(t * 0.37), t, 0.5);
      anelli.motori.g.gain.setTargetAtTime(voluto.traffico * 0.45, t, 0.25);
      anelli.vento.g.gain.setTargetAtTime(voluto.vento * 0.35, t, 0.2);                 // il soffio: più forte e più acuto con la raffica
      anelli.vento.f.frequency.setTargetAtTime(380 + voluto.vento * 900 + 60 * Math.sin(t * 2.3), t, 0.3);
      // gli uccellini del parco: due o tre fischi che salgono, ogni tanto, da una parte o dall'altra
      if (voluto.uccellini > 0 && t > prossimoCanto) {
        const f = 2600 + Math.random() * 2200, n = 2 + Math.floor(Math.random() * 3), pan = Math.random() * 1.6 - 0.8;
        for (let i = 0; i < n; i++) {
          const ti = t + i * (0.09 + Math.random() * 0.05), o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
          o.frequency.setValueAtTime(f * (1 + i * 0.06), ti); o.frequency.exponentialRampToValueAtTime(f * (1.25 + i * 0.08), ti + 0.07);
          g.gain.setValueAtTime(0.0001, ti); g.gain.exponentialRampToValueAtTime(0.05 * voluto.uccellini, ti + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, ti + 0.08);
          if (p) { p.pan.value = pan; o.connect(g).connect(p).connect(master); } else o.connect(g).connect(master);
          o.start(ti); o.stop(ti + 0.1);
        }
        prossimoCanto = t + 0.5 + Math.random() * 1.6;
      }
    },
  };
}
