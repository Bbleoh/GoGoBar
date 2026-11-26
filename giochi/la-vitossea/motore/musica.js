/* ════════════════════════════════════════════════════════════════
   LA MUSICA DEI MUSICANTI (i punti di ripresa): sintetizzata con WebAudio, melodie nostre, nello stile di:
     decembrina  la papayera di dicembre: cumbia/porro, due trombe a terze, tambora, guacharaca, bombardino
     pasillo     il trio di cuerdas antioqueño: chitarra (basso e accordi), tiple, bandola che canta, in 3/4
     parranda    la parranda con la fisarmonica: fisarmonica col tremolo, caja, guacharaca, basso
   Ogni banda suona sempre (anche quando non la si sente: così avvicinandosi la si trova a metà pezzo);
   il gioco le dà volume e panorama secondo dove sta Vito (più vicino = più forte, a destra = a destra).
   creaMusica() → { avvia(), banda(stile) → { vol, pan }, aggiorna() }
════════════════════════════════════════════════════════════════ */
const nota = (n) => 440 * Math.pow(2, (n - 69) / 12);

/* le canzoni: un passo = un ottavo; '-' tiene la nota, null pausa. accordi = una fondamentale (MIDI) per battuta */
const STILI = {
  decembrina: {
    bpm: 104, passiBattuta: 4,
    melodia: [74, 74, 71, 67, 69, 71, 72, 69, 71, 71, 67, 64, 66, 67, 69, '-', 74, 74, 76, 74, 72, 71, 69, 67, 69, 72, 71, 69, 67, '-', '-', null,
              79, '-', 78, 76, 74, '-', 71, 74, 76, '-', 74, 72, 71, '-', 69, '-', 79, '-', 78, 76, 74, 72, 71, 69, 71, 69, 66, 69, 67, '-', '-', null],
    accordi: [43, 50, 40, 50, 43, 48, 50, 43, 43, 43, 48, 50, 43, 50, 50, 43],
    scala: [67, 69, 71, 72, 74, 76, 78],                     // sol maggiore: per la seconda tromba a terze
  },
  pasillo: {
    bpm: 150, passiBattuta: 6,
    melodia: [71, null, 76, null, 79, null, 78, null, 76, null, 75, null, 76, null, 71, null, 67, null, 66, '-', '-', null, null, null,
              69, null, 72, null, 76, null, 75, null, 72, null, 69, null, 71, null, 67, null, 66, null, 64, '-', '-', null, null, null],
    accordi: [40, 47, 40, 47, 45, 47, 40, 40],
    minore: true,
  },
  // il reggaeton che si sente per strada (la musica di fondo del livello 1): dembow, 808, una melodia pizzicata in la minore.
  // Qui un passo è un sedicesimo (bpm doppio): 16 passi a battuta, Am F C G
  reggaeton: {
    bpm: 184, passiBattuta: 16,
    melodia: [69, null, null, 72, null, null, 76, null, 74, null, 72, null, 69, null, null, null,
              65, null, null, 69, null, null, 72, null, 71, null, 69, null, 65, null, 67, null,
              64, null, null, 67, null, null, 72, null, 71, null, 67, null, 64, null, null, null,
              67, null, null, 71, null, null, 74, null, 72, null, 71, null, 67, null, 64, null],
    accordi: [33, 29, 36, 31],
    pad: [[57, 60, 64], [53, 57, 60], [55, 60, 64], [55, 59, 62]],
  },
  parranda: {
    bpm: 124, passiBattuta: 4,
    melodia: [72, 74, 76, 79, 77, 76, 74, 72, 74, 76, 77, 74, 76, '-', 72, null, 72, 74, 76, 79, 81, 79, 77, 76, 74, 77, 76, 74, 72, '-', '-', null],
    accordi: [36, 41, 43, 36, 36, 41, 43, 36],
  },
};

export function creaMusica() {
  let ctx = null, master = null, rumore = null, inProva = false;
  const bande = [];
  function avvia() {
    if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    rumore = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = rumore.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    addEventListener('visibilitychange', () => { if (document.hidden) ctx.suspend(); else ctx.resume(); });
  }
  ['pointerdown', 'keydown', 'touchend'].forEach((e) => addEventListener(e, avvia, { passive: true }));
  addEventListener('gamepadconnected', avvia);

  /* ── gli strumenti: ognuno suona una nota al tempo t nell'uscita "out" ── */
  function inviluppo(g, t, att, vol, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
  function tromba(n, t, dur, out, vol = 0.12) {                   // ottone: dente di sega nel filtro che si apre, un filo di vibrato
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.value = nota(n); lfo.frequency.value = 5.5; lg.gain.value = nota(n) * 0.006; lfo.connect(lg).connect(o.frequency);
    f.type = 'lowpass'; f.Q.value = 1; f.frequency.setValueAtTime(600, t); f.frequency.exponentialRampToValueAtTime(2600, t + 0.05); f.frequency.exponentialRampToValueAtTime(1400, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.03); g.gain.setValueAtTime(vol * 0.8, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f).connect(g).connect(out); o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
  }
  function basso(n, t, dur, out, vol = 0.22, tipo = 'triangle') {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.value = nota(n);
    inviluppo(g, t, 0.01, vol, dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05);
  }
  function corda(n, t, out, vol = 0.1, dur = 0.9, chiaro = 3000) {   // pizzicata: triangolo + quadra smorzate, il filtro che si chiude
    for (const [tipo, k] of [['triangle', 1], ['square', 0.3]]) {
      const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = tipo; o.frequency.value = nota(n); f.type = 'lowpass'; f.frequency.setValueAtTime(chiaro, t); f.frequency.exponentialRampToValueAtTime(400, t + dur);
      inviluppo(g, t, 0.004, vol * k, dur); o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05);
    }
  }
  function fisarmonica(n, t, dur, out, vol = 0.07) {             // due ance un po' stonate tra loro, il tremolo del mantice
    const g = ctx.createGain(), f = ctx.createBiquadFilter(), tr = ctx.createOscillator(), tg = ctx.createGain();
    f.type = 'lowpass'; f.frequency.value = 2600; tr.frequency.value = 6.5; tg.gain.value = vol * 0.25; tr.connect(tg).connect(g.gain);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.setValueAtTime(vol, t + dur * 0.85); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    for (const c of [-9, 9]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = nota(n); o.detune.value = c; o.connect(f); o.start(t); o.stop(t + dur + 0.05); }
    f.connect(g).connect(out); tr.start(t); tr.stop(t + dur + 0.05);
  }
  function colpo(t, out, { freq = 1200, tipo = 'bandpass', q = 1, vol = 0.1, dur = 0.06 } = {}) {   // rumore filtrato: guacharaca, maracas, caja
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = rumore; f.type = tipo; f.frequency.value = freq; f.Q.value = q; inviluppo(g, t, 0.003, vol, dur);
    s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  function tamburo(t, out, { da = 150, a = 55, vol = 0.35, dur = 0.25 } = {}) {   // tambora / cassa: seno che scende
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(da, t); o.frequency.exponentialRampToValueAtTime(a, t + dur * 0.8);
    inviluppo(g, t, 0.003, vol, dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05);
  }

  /* ── un passo (un ottavo) di ogni stile ── */
  function lunghezza(mel, i) { let k = 1; while (mel[(i + k) % mel.length] === '-') k++; return k; }
  const SUONA = {
    decembrina(s, i, t, d, out) {
      const m = s.melodia, n = m[i % m.length], b = Math.floor(i / 4) % s.accordi.length, p = i % 4, r = s.accordi[b];
      if (typeof n === 'number') {
        const dur = lunghezza(m, i) * d * 0.92;
        tromba(n, t, dur, out);
        const j = s.scala.findIndex((x) => x % 12 === n % 12);           // la seconda tromba: una terza sotto, nella scala
        if (j >= 0) { const pc = s.scala[(j + 5) % 7] % 12; let h = n - 1; while (h % 12 !== pc) h--; tromba(h, t, dur, out, 0.07); }
      }
      if (p === 0) basso(r, t, d * 0.8, out, 0.24, 'square');                 // il bombardino: fondamentale e quinta
      if (p === 2) basso(r + 7, t, d * 0.8, out, 0.2, 'square');
      if (p === 0 || p === 2) tamburo(t, out, { vol: p === 0 ? 0.4 : 0.25 });
      if (p === 3) tamburo(t + d / 2, out, { da: 260, a: 140, vol: 0.15, dur: 0.12 });   // la tambora sul legno, in levare
      colpo(t, out, { freq: 3500, q: 2, vol: 0.06, dur: d * 0.7 }); colpo(t + d / 2, out, { freq: 4200, q: 2, vol: 0.035, dur: d * 0.3 });   // guacharaca: chuuu-chi
    },
    pasillo(s, i, t, d, out) {
      const m = s.melodia, n = m[i % m.length], b = Math.floor(i / 6) % s.accordi.length, p = i % 6, r = s.accordi[b];
      if (typeof n === 'number') { const dur = lunghezza(m, i) * d; corda(n, t, out, 0.17, Math.max(0.35, dur), 3800); if (dur > d * 1.5) for (let k = 1; k < dur / 0.07; k++) corda(n, t + k * 0.07, out, 0.07, 0.12, 3200); }   // la bandola fa il tremolo sulle note lunghe
      if (p === 0) corda(r, t, out, 0.26, 0.7, 900);                          // il basso della chitarra
      if (p === 2 || p === 3 || p === 4) {                                    // gli accordi: il tiple sul secondo e il terzo tempo
        const terza = s.minore && (r % 12 === 4 || r % 12 === 9) ? 3 : 4;
        if (p !== 3) [r + 12, r + 12 + terza, r + 19].forEach((x, k) => corda(x + 12, t + k * 0.012, out, 0.075, 0.3, 2400));
      }
    },
    reggaeton(s, i, t, d, out) {
      const p = i % 16, b = Math.floor(i / 16) % 4, giro = Math.floor(i / 64);
      if (p % 4 === 0) tamburo(t, out, { da: 110, a: 42, vol: 0.5, dur: 0.38 });                       // la cassa, su ogni tempo
      if (p === 3 || p === 6 || p === 11 || p === 14) { colpo(t, out, { freq: 1900, q: 0.9, vol: 0.16, dur: 0.11 }); tamburo(t, out, { da: 240, a: 180, vol: 0.08, dur: 0.07 }); }   // il dembow
      if (p % 2 === 0) colpo(t, out, { freq: 8000, tipo: 'highpass', q: 0.7, vol: p % 4 === 2 ? 0.05 : 0.03, dur: 0.03 });   // i charleston
      if (p === 0 || p === 6 || p === 10) basso(s.accordi[b], t, d * (p === 0 ? 5.5 : 3.5), out, 0.3, 'sine');   // l'808 sotto
      if (p === 0) for (const n of s.pad[b]) fisarmonica(n + 12, t, d * 15, out, 0.012);                         // il tappeto
      const n = s.melodia[i % s.melodia.length];
      if (typeof n === 'number' && giro % 2 === 1) corda(n + 12, t, out, 0.05, 0.28, 3400);                        // la melodia, un giro sì e uno no
    },
    parranda(s, i, t, d, out) {
      const m = s.melodia, n = m[i % m.length], b = Math.floor(i / 4) % s.accordi.length, p = i % 4, r = s.accordi[b];
      if (typeof n === 'number') fisarmonica(n, t, lunghezza(m, i) * d * 0.95, out);
      if (p === 1 || p === 3) fisarmonica(r + 24 + 4, t, d * 0.4, out, 0.03);   // il bajo della fisarmonica in levare
      basso(p % 2 ? r + 7 : r, t, d * 0.7, out, 0.2);
      tamburo(t, out, { da: p === 0 ? 170 : 240, a: p === 0 ? 70 : 150, vol: p === 0 ? 0.3 : 0.14, dur: 0.14 });   // la caja
      colpo(t, out, { freq: 3800, q: 2.5, vol: 0.055, dur: d * 0.6 }); colpo(t + d / 2, out, { freq: 4500, q: 2.5, vol: 0.04, dur: d * 0.3 });
    },
  };

  /* per le prove: suona `sec` secondi di uno stile in un contesto offline e dice il picco e il volume medio */
  async function prova(stile, sec = 8) {
    const vero = [ctx, master, rumore]; inProva = true;
    ctx = new OfflineAudioContext(1, Math.ceil(44100 * sec), 44100);
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    rumore = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d0 = rumore.getChannelData(0); for (let i = 0; i < d0.length; i++) d0[i] = Math.random() * 2 - 1;
    const s = STILI[stile], d = 60 / s.bpm / 2, out = ctx.createGain(); out.gain.value = 0.9; out.connect(master);
    for (let i = 0, t = 0.05; t < sec - 0.5; i++, t += d) SUONA[stile](s, i, t, d, out);
    const buf = await ctx.startRendering(), x = buf.getChannelData(0);
    [ctx, master, rumore] = vero; inProva = false;
    let picco = 0, somma = 0; for (const v of x) { picco = Math.max(picco, Math.abs(v)); somma += v * v; }
    return { picco, rms: Math.sqrt(somma / x.length) };
  }
  return {
    avvia, prova,
    /* una banda che suona sempre: il gioco le cambia vol (0..1) e pan (-1..1) */
    banda(stile) { const b = { stile, vol: 0, pan: 0, gain: null, panner: null, prossimo: 0, passo: 0 }; bande.push(b); return b; },
    aggiorna() {
      if (inProva || !ctx || ctx.state !== 'running') return;
      const ora = ctx.currentTime;
      for (const b of bande) {
        const s = STILI[b.stile], d = 60 / s.bpm / 2;
        if (!b.gain) {
          b.gain = ctx.createGain(); b.gain.gain.value = 0;
          b.panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
          if (b.panner) b.gain.connect(b.panner).connect(master); else b.gain.connect(master);
          b.prossimo = ora + 0.05;
        }
        b.gain.gain.setTargetAtTime(b.vol * 0.9, ora, 0.12);
        if (b.panner) b.panner.pan.setTargetAtTime(Math.max(-1, Math.min(1, b.pan)), ora, 0.12);
        if (b.prossimo < ora - 1) b.prossimo = ora;                           // dopo una pausa lunga (scheda nascosta) non si recupera tutto
        while (b.prossimo < ora + 0.15) {
          if (b.vol > 0.003 && b.prossimo > ora - 0.02) SUONA[b.stile](s, b.passo, b.prossimo, d, b.gain); // zitta (o in ritardo dopo un intoppo): il pezzo va avanti, senza note
          b.passo++; b.prossimo += d;
        }
      }
    },
    /* il battito della banda (per far muovere i musicanti a tempo): passi dall'inizio, con la frazione */
    battito(b) { if (!ctx || !b.gain) return performance.now() / 1000 * STILI[b.stile].bpm / 30; return Math.max(0, b.passo - (b.prossimo - ctx.currentTime) / (60 / STILI[b.stile].bpm / 2)); },
  };
}
