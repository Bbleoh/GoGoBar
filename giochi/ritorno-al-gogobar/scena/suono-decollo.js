/* ════════════════════════════════════════════════════════════════
   I SUONI DELLA SCENA DEL DECOLLO, sintetizzati (WebAudio) come quelli della scena iniziale (scena/suono.js):
     i grilli dell'altopiano di notte, la sirena della camioneta di Migración (l'ultima volta), la frenata, la voce
     gracchiante del megafono e quella dell'altoparlante del gate (bla-bla con le vocali, non parole), il din-don-dan
     degli annunci, le porte a vetri, il botto contro il vetro, la pioggerella sulla vetrata, il brusio del terminal,
     i motori dell'aereo (il fischio delle turbine che sale di giri e il rombo), il vento in quota.
   E la musica: un tema lento che riprende la papayera di dicembre del livello 1 (la prima musica di Medellín:
   la decembrina di motore/musica.js, rallentata, tromba dolce e accordi lunghi) e la porta verso uno stornello
   romano (mandolino col tremolo e chitarra, in 3/4, melodia nostra) quando appare Roma.
   creaSuoniDecollo() → { avvia(), aggiorna(), musica(nome), ... }  — avvia() va chiamato dopo un tasto (o dentro
   il gioco, che i tasti li ha già avuti)
════════════════════════════════════════════════════════════════ */
const nota = (n) => 440 * Math.pow(2, (n - 69) / 12);

/* la prima frase della decembrina (motore/musica.js: un passo = un ottavo; '-' tiene la nota, null pausa) */
const PAPAYERA = {
  passo: 60 / 64 / 2, passiBattuta: 4,
  melodia: [74, 74, 71, 67, 69, 71, 72, 69, 71, 71, 67, 64, 66, 67, 69, '-', 74, 74, 76, 74, 72, 71, 69, 67, 69, 72, 71, 69, 67, '-', '-', null,
            79, '-', 78, 76, 74, '-', 71, 74, 76, '-', 74, 72, 71, '-', 69, '-', 79, '-', 78, 76, 74, 72, 71, 69, 71, 69, 66, 69, 67, '-', '-', null],
  accordi: [43, 50, 40, 50, 43, 48, 50, 43, 43, 43, 48, 50, 43, 50, 50, 43],
  scala: [67, 69, 71, 72, 74, 76, 78],
};
/* lo stornello: 3/4, sei ottavi a battuta, do maggiore. C C G7 G7 G7 G7 C C | C7 F F C C G7 G7 C */
const STORNELLO = {
  passo: 60 / 108 / 2, passiBattuta: 6,
  melodia: [76, '-', 79, '-', 76, 77, 76, '-', '-', '-', 72, 74, 77, '-', 74, '-', 71, 72, 74, '-', '-', '-', null, null,
            74, '-', 77, '-', 74, 76, 77, '-', 79, '-', 77, 74, 76, '-', 72, '-', 79, '-', 72, '-', '-', '-', null, 67,
            79, '-', 82, '-', 79, 76, 77, '-', '-', '-', 81, '-', 81, '-', 79, '-', 77, 76, 76, '-', '-', '-', 72, 74,
            76, '-', 79, '-', 76, 72, 74, '-', 77, '-', 74, 71, 74, '-', 71, '-', 67, 71, 72, '-', '-', '-', null, null],
  accordi: [36, 36, 43, 43, 43, 43, 36, 36, 36, 41, 41, 36, 36, 43, 43, 36],
  settima: [0, 0, 1, 1, 1, 1, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0],
};

export function creaSuoniDecollo() {
  let ctx = null, master = null, rumore = null, marrone = null, musOut = null;
  const s = { grilli: 0, sirena: 0, vicina: 0, jet: 0, spinta: 0, rombo: 0, pioggia: 0, brusio: 0, vento: 0, attivo: false };
  const anelli = {};
  let sir = null, sib = null, prossimoGrillo = 0, fase = 0, prima = 0;
  const brani = { papayera: { def: PAPAYERA, g: null, passo: 0, prossimo: 0, vol: 0 }, stornello: { def: STORNELLO, g: null, passo: 0, prossimo: 0, vol: 0 } };

  function buffer(sec, colore) {
    const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0);
    let u = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (colore) { u = (u + 0.02 * w) / 1.02; d[i] = u * 3.5; } else d[i] = w; }
    return b;
  }
  function anello(buf, tipo, freq, q = 0.7) {
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = buf; src.loop = true; f.type = tipo; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0;
    src.connect(f).connect(g).connect(master); src.start(0, Math.random() * buf.duration);
    return { f, g };
  }
  s.avvia = () => {
    if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    addEventListener('visibilitychange', () => { if (!ctx || ctx.state === 'closed') return; if (document.hidden) ctx.suspend(); else ctx.resume(); });
    master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination);
    rumore = buffer(2); marrone = buffer(3, true);
    anelli.vento = anello(rumore, 'bandpass', 500, 0.4);
    anelli.rombo = anello(marrone, 'lowpass', 200, 0.8);
    anelli.pioggia = anello(rumore, 'highpass', 3500, 0.5);
    anelli.brusio = anello(marrone, 'lowpass', 380, 0.6);
    // la sirena: dente di sega e quadra nel passabasso (come motore/sirena.js)
    sir = { a: ctx.createOscillator(), b: ctx.createOscillator(), f: ctx.createBiquadFilter(), g: ctx.createGain() };
    sir.a.type = 'sawtooth'; sir.b.type = 'square'; sir.f.type = 'lowpass'; sir.f.Q.value = 2; sir.g.gain.value = 0;
    const gb = ctx.createGain(); gb.gain.value = 0.35; sir.a.connect(sir.f); sir.b.connect(gb).connect(sir.f); sir.f.connect(sir.g).connect(master); sir.a.start(); sir.b.start();
    // il fischio delle turbine: due denti di sega acuti nel passabanda stretto
    sib = { a: ctx.createOscillator(), b: ctx.createOscillator(), f: ctx.createBiquadFilter(), g: ctx.createGain() };
    sib.a.type = 'sawtooth'; sib.b.type = 'triangle'; sib.f.type = 'bandpass'; sib.f.Q.value = 5; sib.g.gain.value = 0;
    sib.a.connect(sib.f); sib.b.connect(sib.f); sib.f.connect(sib.g).connect(master); sib.a.start(); sib.b.start();
    // la musica: un'eco leggera (ritardo che si ripete), così il tema lento suona largo
    musOut = ctx.createGain(); musOut.gain.value = 1; musOut.connect(master);
    const eco = ctx.createDelay(1), fb = ctx.createGain(), ef = ctx.createBiquadFilter();
    eco.delayTime.value = 0.33; fb.gain.value = 0.28; ef.type = 'lowpass'; ef.frequency.value = 2200;
    musOut.connect(eco); eco.connect(ef).connect(fb).connect(eco); ef.connect(master);
    for (const b of Object.values(brani)) { b.g = ctx.createGain(); b.g.gain.value = 0; b.g.connect(musOut); }
    s.attivo = true;
  };
  const vivo = () => ctx && ctx.state === 'running';
  function tono(freq, t, dur, vol, tipo = 'sine', freq2 = null, out = master) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.setValueAtTime(freq, t);
    if (freq2) o.frequency.exponentialRampToValueAtTime(freq2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05);
  }
  function soffio(t, dur, vol, tipo, freq, freq2 = null, q = 0.8) {
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = rumore; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(freq, t); if (freq2) f.frequency.exponentialRampToValueAtTime(freq2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(master); src.start(t, Math.random()); src.stop(t + dur + 0.05);
  }
  /* una voce che parla senza parole: sillabe di dente di sega con le formanti (due filtri a campana) che saltano tra
     le vocali; megafono = gracchiante (distorto e stretto), altoparlante = ovattato e lontano */
  s.voce = (sillabe = 8, tipo = 'megafono', base = 150) => {
    if (!vivo()) return;
    const t0 = ctx.currentTime, out = ctx.createGain(), hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = tipo === 'megafono' ? 600 : 300; lp.type = 'lowpass'; lp.frequency.value = tipo === 'megafono' ? 3200 : 2200;
    out.gain.value = tipo === 'megafono' ? 0.5 : 0.22;
    if (tipo === 'megafono') {
      const ws = ctx.createWaveShaper(), curva = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; curva[i] = Math.tanh(x * 4); } ws.curve = curva;
      out.connect(ws).connect(hp).connect(lp).connect(master);
    } else out.connect(hp).connect(lp).connect(master);
    const VOCALI = [[730, 1090], [530, 1840], [270, 2290], [570, 840], [300, 870]];
    let t = t0;
    for (let k = 0; k < sillabe; k++) {
      const dur = 0.09 + Math.random() * 0.1, [f1, f2] = VOCALI[Math.floor(Math.random() * VOCALI.length)];
      const o = ctx.createOscillator(), g = ctx.createGain(), a = ctx.createBiquadFilter(), b = ctx.createBiquadFilter(), mix = ctx.createGain();
      o.type = 'sawtooth'; const p = base * (1 + (Math.random() - 0.5) * 0.25) * (k === sillabe - 1 ? 1.25 : 1);
      o.frequency.setValueAtTime(p, t); o.frequency.linearRampToValueAtTime(p * (k === sillabe - 1 ? 1.15 : 0.94), t + dur);
      a.type = 'bandpass'; a.frequency.value = f1; a.Q.value = 6; b.type = 'bandpass'; b.frequency.value = f2; b.Q.value = 8;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1, t + 0.02); g.gain.setValueAtTime(0.9, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(a).connect(mix); g.connect(b).connect(mix); mix.connect(out);
      o.start(t); o.stop(t + dur + 0.05);
      t += dur + (Math.random() < 0.2 ? 0.08 : 0.02);
    }
  };
  /* gli annunci: il din-don-dan dell'altoparlante (tre note di campana che scendono) */
  s.dindondan = () => { if (!vivo()) return; const t = ctx.currentTime; [[784, 0], [659, 0.38], [523, 0.76]].forEach(([f, d]) => { tono(f, t + d, 1.3, 0.13); tono(f * 2.01, t + d, 0.5, 0.025); }); };
  s.frenata = () => { if (!vivo()) return; const t = ctx.currentTime; tono(1900, t, 1.4, 0.03, 'sawtooth', 1200); soffio(t, 1.1, 0.12, 'bandpass', 2600, 1800, 12); };
  s.porte = () => { if (!vivo()) return; soffio(ctx.currentTime, 0.7, 0.12, 'highpass', 2500); };
  s.botto = () => {                                         // contro il vetro: il tonfo e il vetro che vibra
    if (!vivo()) return; const t = ctx.currentTime;
    tono(170, t, 0.25, 0.4, 'sine', 55); soffio(t, 0.35, 0.08, 'bandpass', 3200, 2400, 9); tono(1250, t, 0.4, 0.02, 'triangle'); tono(1330, t + 0.01, 0.35, 0.018, 'triangle');
  };
  s.cappello = () => { if (!vivo()) return; soffio(ctx.currentTime, 0.12, 0.16, 'lowpass', 500); };
  s.passo = (vol = 0.06) => { if (!vivo()) return; soffio(ctx.currentTime, 0.05, vol, 'bandpass', 900, null, 1.5); };
  s.carrello = () => { if (!vivo()) return; const t = ctx.currentTime; tono(90, t, 0.3, 0.12, 'square', 60); soffio(t, 0.5, 0.05, 'lowpass', 600); };

  /* a ogni frame: i rumori di fondo seguono i valori di s (0..1) */
  s.aggiorna = () => {
    if (!vivo()) return;
    const t = ctx.currentTime, dt = Math.min(0.1, t - prima); prima = t;
    anelli.vento.g.gain.setTargetAtTime(s.vento * 0.06, t, 0.3); anelli.vento.f.frequency.setTargetAtTime(400 + s.vento * 500, t, 0.4);
    anelli.pioggia.g.gain.setTargetAtTime(s.pioggia * 0.045, t, 0.3);
    anelli.brusio.g.gain.setTargetAtTime(s.brusio * 0.18, t, 0.3);
    anelli.rombo.g.gain.setTargetAtTime(s.rombo * 0.5, t, 0.25); anelli.rombo.f.frequency.setTargetAtTime(160 + s.spinta * 700, t, 0.3);
    // le turbine: il fischio sale coi giri
    sib.a.frequency.setTargetAtTime(700 + s.spinta * 2300, t, 0.6); sib.b.frequency.setTargetAtTime((700 + s.spinta * 2300) * 1.5, t, 0.6);
    sib.f.frequency.setTargetAtTime(900 + s.spinta * 2600, t, 0.6); sib.g.gain.setTargetAtTime(s.jet * (0.012 + s.spinta * 0.012), t, 0.4);
    // la sirena: il lamento che sale e scende, più acuto e svelto da vicino
    fase += dt * (0.45 + s.vicina * 0.9);
    const u = 0.5 - 0.5 * Math.cos(fase * Math.PI * 2), f = (540 + s.vicina * 220) * (1 + 0.42 * u);
    sir.a.frequency.setTargetAtTime(f, t, 0.02); sir.b.frequency.setTargetAtTime(f * 0.5, t, 0.02);
    sir.f.frequency.setTargetAtTime(700 + s.sirena * s.sirena * 2600, t, 0.1); sir.g.gain.setTargetAtTime(0.1 * s.sirena * s.sirena, t, 0.15);
    // i grilli: tre o quattro trilli corti e acuti, ogni tanto, da una parte o dall'altra
    if (s.grilli > 0 && t > prossimoGrillo) {
      const fr = 4200 + Math.random() * 900, n = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) tono(fr, t + i * 0.045, 0.03, 0.02 * s.grilli, 'sine');
      prossimoGrillo = t + 0.25 + Math.random() * 0.7;
    }
    musicaTick();
  };

  /* ── la musica ── */
  function corda(n, t, vol, dur, chiaro, out) {                 // pizzicata: triangolo + quadra smorzate (come motore/musica.js)
    for (const [tipo, k] of [['triangle', 1], ['square', 0.3]]) {
      const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = tipo; o.frequency.value = nota(n); f.type = 'lowpass'; f.frequency.setValueAtTime(chiaro, t); f.frequency.exponentialRampToValueAtTime(400, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * k, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05);
    }
  }
  function trombaDolce(n, t, dur, vol, out) {                   // la tromba della papayera, ma piano: il filtro chiuso, l'attacco lento, il vibrato
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.value = nota(n); lfo.frequency.value = 5; lg.gain.value = nota(n) * 0.007; lfo.connect(lg).connect(o.frequency);
    f.type = 'lowpass'; f.Q.value = 0.7; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(1400, t + 0.15); f.frequency.linearRampToValueAtTime(900, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.09); g.gain.setValueAtTime(vol * 0.85, t + dur * 0.75); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.1);
    o.connect(f).connect(g).connect(out); o.start(t); lfo.start(t); o.stop(t + dur + 0.15); lfo.stop(t + dur + 0.15);
  }
  function tappeto(note, t, dur, vol, out) {                    // gli accordi lunghi: due denti di sega un po' stonati, nel passabasso
    const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'lowpass'; f.frequency.value = 900;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.3); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    for (const n of note) for (const dd of [-7, 7]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = nota(n); o.detune.value = dd; o.connect(f); o.start(t); o.stop(t + dur + 0.05); }
    f.connect(g).connect(out);
  }
  function basso(n, t, dur, vol, out) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = nota(n); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05); }
  const lunghezza = (m, i) => { let k = 1; while (m[(i + k) % m.length] === '-') k++; return k; };
  const terzaSotto = (scala, n) => { const j = scala.findIndex((x) => x % 12 === n % 12); if (j < 0) return null; const pc = scala[(j + 5) % 7] % 12; let h = n - 1; while (h % 12 !== pc) h--; return h; };
  const SUONA = {
    papayera(b, i, t) {
      const s0 = b.def, m = s0.melodia, n = m[i % m.length], d = s0.passo, p = i % 4, bat = Math.floor(i / 4) % s0.accordi.length, r = s0.accordi[bat];
      if (typeof n === 'number') {
        const dur = lunghezza(m, i) * d * 0.96; trombaDolce(n, t, dur, 0.075, b.g);
        const h = terzaSotto(s0.scala, n); if (h) trombaDolce(h, t, dur, 0.032, b.g);
      }
      if (p === 0) { const minore = r % 12 === 4; tappeto([r + 12, r + 12 + (minore ? 3 : 4), r + 19], t, d * 4.1, 0.024, b.g); basso(r, t, d * 3.5, 0.2, b.g); }
      if (p === 2) basso(r + 7, t, d * 1.6, 0.1, b.g);
    },
    stornello(b, i, t) {
      const s0 = b.def, m = s0.melodia, n = m[i % m.length], d = s0.passo, p = i % 6, bat = Math.floor(i / 6) % s0.accordi.length, r = s0.accordi[bat];
      if (typeof n === 'number') {                                       // il mandolino: col tremolo sulle note lunghe
        const dur = lunghezza(m, i) * d; corda(n, t, 0.11, Math.max(0.3, dur), 4200, b.g);
        if (dur > d * 1.5) for (let k = 1; k < dur / 0.065; k++) corda(n, t + k * 0.065, 0.05 + 0.02 * (k % 2), 0.1, 3600, b.g);
      }
      if (p === 0) corda(r, t, 0.22, 0.6, 900, b.g);                     // la chitarra: il basso sull'uno...
      if (p === 2 || p === 4) {                                          // ...e l'accordo sul due e sul tre (il valzerino)
        const voci = [r + 12, r + 16, r + 19, s0.settima[bat] ? r + 22 : r + 24];
        voci.forEach((x, k) => corda(x, t + k * 0.01, 0.05, 0.25, 2200, b.g));
      }
    },
  };
  function musicaTick() {
    if (!vivo()) return;
    const ora = ctx.currentTime;
    for (const [nome, b] of Object.entries(brani)) {
      b.g.gain.setTargetAtTime(b.vol, ora, nome === 'papayera' ? 0.6 : 0.3);
      if (b.vol <= 0.003 && b.passo === 0) continue;
      if (b.prossimo < ora - 1) b.prossimo = ora;
      while (b.prossimo < ora + 0.2) { if (b.vol > 0.003) SUONA[nome](b, b.passo, b.prossimo); b.passo++; b.prossimo += b.def.passo; }
    }
  }
  /* quale brano suona: 'papayera' (dal decollo), 'stornello' (Roma), null (niente) */
  s.musica = (nome) => {
    for (const [k, b] of Object.entries(brani)) {
      const prima = b.vol; b.vol = k === nome ? (k === 'papayera' ? 0.9 : 0.85) : 0;
      if (b.vol && !prima && ctx) { b.passo = 0; b.prossimo = ctx.currentTime + 0.12; }
    }
  };
  s.sfuma = (sec = 1) => { if (master) master.gain.setTargetAtTime(0, ctx.currentTime, sec / 3); };
  /* finita la scena: i rumori tacciono, la musica resta, più piano, sotto il riepilogo */
  s.sottofondo = () => { if (!ctx) return; Object.assign(s, { grilli: 0, sirena: 0, jet: 0, rombo: 0, pioggia: 0, brusio: 0, vento: 0 }); s.aggiorna(); master.gain.setTargetAtTime(0.32, ctx.currentTime, 1.2); };
  /* sfuma e spegne tutto */
  s.chiudi = (sec = 1) => { if (!ctx) return; s.sfuma(sec); const c = ctx; setTimeout(() => { if (c.state !== 'closed') c.close(); }, sec * 1000 + 400); s.attivo = false; };
  s.tick = musicaTick;
  s.stato = () => (ctx ? ctx.state : 'spento');                // (per le prove: 'running' se suona)
  s.brano = () => Object.keys(brani).find((k) => brani[k].vol > 0) || null;
  return s;
}
