/* ════════════════════════════════════════════════════════════════
   I SUONI DELLA SCENA INIZIALE, sintetizzati (WebAudio): non ci sono campioni per questi.
     vento, uccellini dell'alba, il treno (rombo basso e i colpi delle rotaie, che seguono la velocità),
     il "fruscio" dei piloni che passano, il din-don del Metro, la frenata, l'aria delle porte.
   Tutto parte da avvia(), che va chiamato dopo un tasto (il browser lascia suonare solo dopo un gesto).
════════════════════════════════════════════════════════════════ */
export function creaSuoni() {
  let ctx = null, master = null, rumore = null;
  const s = { velocita: 0, volumeTreno: 0, dentro: 0, vento: 0, uccelli: 0, attivo: false };
  let rombo = null, ventoN = null, prossimoColpo = 0, prossimoCanto = 0;

  function buffer(sec, colore = 'bianco') {
    const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0);
    let ultimo = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      if (colore === 'marrone') { ultimo = (ultimo + 0.02 * w) / 1.02; d[i] = ultimo * 3.5; } else d[i] = w;
    }
    return b;
  }
  function anello(buf, filtro, freq, q = 0.7) {
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = filtro; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(f).connect(g).connect(master); src.start();
    return { f, g };
  }
  s.avvia = () => {
    if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return; }   // un tocco che non bastava a sbloccarlo: si riprova
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    // con la scheda nascosta il treno tace (le immagini si fermano, i suoni continuerebbero)
    addEventListener('visibilitychange', () => { if (!ctx || ctx.state === 'closed') return; if (document.hidden) ctx.suspend(); else ctx.resume(); });
    master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination);
    rumore = buffer(2); const marrone = buffer(3, 'marrone');
    rombo = anello(marrone, 'lowpass', 180, 0.9);
    ventoN = anello(rumore, 'bandpass', 500, 0.4);
    s.attivo = true;
  };
  function colpo(t, forte, chiaro) {                         // un colpo delle rotaie: rumore breve filtrato
    const src = ctx.createBufferSource(); src.buffer = rumore;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = chiaro ? 1500 : 700; f.Q.value = 2;
    const g = ctx.createGain(); g.gain.setValueAtTime(forte, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    src.connect(f).connect(g).connect(master); src.start(t, Math.random()); src.stop(t + 0.1);
  }
  function tono(freq, t, dur, vol, tipo = 'sine', freq2 = null) {
    const o = ctx.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(freq, t);
    if (freq2) o.frequency.exponentialRampToValueAtTime(freq2, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  /* il din-don del Metro: due note che suonano insieme un attimo */
  s.dindon = () => { if (!ctx) return; const t = ctx.currentTime; tono(784, t, 1.1, 0.22); tono(659, t + 0.42, 1.4, 0.22); tono(1568, t, 0.5, 0.04); };
  s.frenata = () => { if (!ctx) return; const t = ctx.currentTime; tono(1900, t, 2.2, 0.035, 'sawtooth', 1150); tono(2380, t + 0.3, 1.8, 0.02, 'sine', 1500); };
  s.aria = () => {                                          // l'aria compressa delle porte
    if (!ctx) return;
    const t = ctx.currentTime, src = ctx.createBufferSource(); src.buffer = rumore;
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
    src.connect(f).connect(g).connect(master); src.start(t); src.stop(t + 0.8);
  };
  s.fruscio = (forte = 0.12) => {                           // un pilone che passa vicino
    if (!ctx) return;
    const t = ctx.currentTime, src = ctx.createBufferSource(); src.buffer = rumore;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(300, t + 0.25);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(forte, t + 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    src.connect(f).connect(g).connect(master); src.start(t, Math.random()); src.stop(t + 0.35);
  };
  /* a ogni frame: il rombo e i colpi seguono la velocità del treno; il vento e gli uccelli l'alba */
  s.aggiorna = () => {
    if (!ctx) return;
    const t = ctx.currentTime, k = 0.08;
    rombo.g.gain.setTargetAtTime(s.volumeTreno * (0.35 + s.velocita * 0.4) * (s.dentro ? 0.8 : 1), t, k);
    rombo.f.frequency.setTargetAtTime((s.dentro ? 140 : 220) + s.velocita * 160, t, k);
    ventoN.g.gain.setTargetAtTime(s.vento * 0.05, t, 0.3);
    if (s.volumeTreno > 0.05 && s.velocita > 0.05 && t > prossimoColpo) {
      const passo = 0.9 / (0.25 + s.velocita);              // due colpi ravvicinati, poi una pausa (i giunti delle rotaie)
      colpo(t, 0.16 * s.volumeTreno * (s.dentro ? 0.6 : 1), !s.dentro); colpo(t + passo * 0.12, 0.12 * s.volumeTreno * (s.dentro ? 0.6 : 1), !s.dentro);
      prossimoColpo = t + passo;
    }
    if (s.uccelli > 0 && t > prossimoCanto) {               // un uccellino: due fischi che salgono
      const f = 2800 + Math.random() * 1800;
      tono(f, t, 0.09, 0.03 * s.uccelli, 'sine', f * 1.3); tono(f * 1.1, t + 0.12, 0.08, 0.025 * s.uccelli, 'sine', f * 1.45);
      prossimoCanto = t + 0.6 + Math.random() * 1.8;
    }
  };
  s.sfuma = (sec = 1) => { if (master) master.gain.setTargetAtTime(0, ctx.currentTime, sec / 3); };
  /* sfuma e poi spegne tutto (i suoni in loop non restano accesi per il resto della partita) */
  s.chiudi = (sec = 1) => { if (!ctx) return; s.sfuma(sec); const c = ctx; setTimeout(() => { if (c.state !== 'closed') c.close(); }, sec * 1000 + 400); s.attivo = false; };
  return s;
}
