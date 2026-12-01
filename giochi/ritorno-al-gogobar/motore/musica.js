/* ════════════════════════════════════════════════════════════════
   LA MUSICA DEI MUSICANTI (i punti di ripresa): sintetizzata con WebAudio, melodie nostre, nello stile di:
     decembrina  la papayera di dicembre: cumbia/porro, due trombe a terze, tambora, guacharaca, bombardino
     pasillo     il trio di cuerdas antioqueño: chitarra (basso e accordi), tiple, bandola che canta, in 3/4
     parranda    la parranda con la fisarmonica: fisarmonica col tremolo, caja, guacharaca, basso
   e quelle del livello 2 (Itagüí, la Vía de la Moda):
     salsa       la salsa dura: piano montuno, due trombe a terze in la minore, il tumbao del basso, congas, campana e clave 3-2
     tango       il tango marcato in re minore: bandoneón in ottava, chitarra e basso su tutti e quattro i tempi, l'arrastre
     carrilera   la música de carrilera delle cantinas: chitarra che fa bordón e rasgueo, requinto a terze in sol maggiore, maracas
   e quelle del livello 3 (l'Avenida Guayabal):
     vallenato   il paseo fuori dalla tienda: l'acordeón a terze in sol maggiore, il bajo con la quinta e il colpetto in levare, caja, guacharaca
     bambuco     il trío fuori dall'estadero, in 6/8 in sol maggiore: la bandola che canta (col tremolo sulle note lunghe), il tiple in levare, la chitarra col basso sull'uno e sul quattro (la emiola)
     chirimia    la chirimía a 132 in do maggiore: due clarinetti a terze, il bombardino, il redoblante che rulla, la tambora, i piatti in fondo al giro
   e quelle del livello 4 (Las Palmas):
     trova       la trova paisa al mirador, a 112 in re maggiore: la chitarra col bordón e il rasgueo, e i due trovadores che si
                 alternano a strofe sulla stessa tonada (due voci sintetizzate, una più scura e una più chiara), col requinto tra una
                 strofa e l'altra
     parrandera  la parranda della fonda dell'Alto, a 136 in la maggiore: la fisarmonica a terze, la chitarra che rasguea in levare,
                 il basso fondamentale e quinta, la guacharaca e le maracas
   Ogni banda suona sempre (anche quando non la si sente: così avvicinandosi la si trova a metà pezzo);
   il gioco le dà volume e panorama secondo dove sta Vito (più vicino = più forte, a destra = a destra).
   creaMusica() → { avvia(), banda(stile) → { vol, pan }, aggiorna() }
════════════════════════════════════════════════════════════════ */
import { inPausa, registraAudio } from './pausa.js';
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
  // il vallenato (paseo) fuori dalla tienda del livello 3, a 122 in sol maggiore: l'acordeón che corre a terze, il bajo
  // sull'uno e sul tre col colpetto in levare, la caja, la guacharaca. G G D G | D D G G | G C G G | C G D G
  vallenato: {
    bpm: 122, passiBattuta: 4,
    melodia: [74, 76, 74, 71, 74, '-', 71, 67, 69, 71, 72, 71, 69, '-', 67, null, 66, 69, 72, 74, 76, 74, 72, 69, 71, '-', 69, 66, 67, '-', '-', null,
              79, 78, 76, 74, 76, '-', 72, 76, 74, 72, 71, 72, 74, '-', 71, null, 72, 74, 76, 72, 71, 69, 67, 71, 69, '-', 66, 69, 67, '-', '-', null],
    accordi: [43, 43, 38, 43, 38, 38, 43, 43, 43, 36, 43, 43, 36, 43, 38, 43],
    scala: [67, 69, 71, 72, 74, 76, 78],                     // sol maggiore: per la seconda voce dell'acordeón a terze
  },
  // il bambuco del trío a 150 (un passo = un ottavo, 6 a battuta): G G D D C D G G | Em C D D C D G G
  bambuco: {
    bpm: 150, passiBattuta: 6,
    melodia: [71, null, 74, '-', 72, 71, 69, '-', 67, 71, '-', null, 74, null, 78, '-', 76, 74, 72, '-', 71, 69, '-', null,
              76, null, 74, 72, '-', 76, 74, '-', 72, 71, 69, '-', 71, 74, 79, '-', 78, 76, 74, '-', '-', 71, 67, null,
              76, null, 79, '-', 78, 76, 76, '-', 72, 74, '-', null, 74, null, 78, '-', 81, '-', 78, 76, 74, 72, '-', null,
              72, null, 76, '-', 74, 72, 71, '-', 69, 72, '-', 71, 71, '-', 74, 72, 71, 69, 67, '-', '-', null, null, null],
    accordi: [43, 43, 38, 38, 36, 38, 43, 43, 40, 36, 38, 38, 36, 38, 43, 43],
  },
  // la chirimía a 132 (un passo = un ottavo, 4 a battuta): C C F C | G G C C | C F F G | C G C C
  chirimia: {
    bpm: 132, passiBattuta: 4,
    melodia: [79, 77, 76, 74, 76, '-', 72, null, 74, 76, 77, 79, 81, '-', 79, null, 77, 76, 74, 72, 74, '-', 71, null, 72, 74, 76, 74, 72, '-', '-', null,
              76, 77, 79, '-', 81, 79, 77, 76, 77, '-', 74, null, 76, 74, 72, 71, 72, 76, 79, '-', 77, 76, 74, 72, 74, 71, 67, 71, 72, '-', '-', null],
    accordi: [36, 36, 41, 36, 43, 43, 36, 36, 36, 41, 41, 43, 36, 43, 36, 36],
    scala: [72, 74, 76, 77, 79, 81, 83],                     // do maggiore: per il secondo clarinetto a terze
  },
  // la trova paisa (a 112, 4 ottavi a battuta): una strofa di 8 battute per trovador sulla stessa tonada, poi due battute di
  // requinto; D D A A A A D D | A D. La tonada sta nel registro di chi canta (la-mi della voce d'uomo)
  trova: {
    bpm: 112, passiBattuta: 4,
    verso: [57, 57, 57, 59, 57, '-', 55, 54, 52, '-', 54, 55, 57, '-', null, null, 57, 57, 59, 61, 59, '-', 57, 55, 54, '-', 52, 50, 52, '-', null, null],
    riff: [74, 73, 71, 69, 71, 69, 67, 66],
    accordiVerso: [38, 38, 45, 45, 45, 45, 38, 38], accordiRiff: [45, 38],
  },
  // la parranda della fonda (a 136, 4 ottavi a battuta): A A E E E E A A | D D A A E E A A
  parrandera: {
    bpm: 136, passiBattuta: 4,
    melodia: [76, 76, 78, 76, 73, '-', 69, null, 71, 71, 73, 71, 68, '-', 64, null, 64, 68, 71, 74, 73, 71, 69, 68, 69, '-', 73, '-', 76, '-', null, null,
              81, '-', 78, 76, 78, '-', 74, 73, 74, 74, 76, 74, 71, '-', 68, null, 69, 71, 73, 74, 76, 74, 73, 71, 69, '-', 64, '-', 69, '-', null, null],
    accordi: [45, 45, 40, 40, 40, 40, 45, 45, 38, 38, 45, 45, 40, 40, 45, 45],
    scala: [69, 71, 73, 74, 76, 78, 80],                     // la maggiore: per la seconda voce della fisarmonica a terze
  },
  // la salsa dura (a 180, una battuta = 8 ottavi, la clave 3-2 su due battute): Am Dm E7 Am | F Dm E7 Am.
  // Le trombe attaccano in levare e anticipano l'accordo dopo; voci = le note del montuno, montuno = quale suona a ogni ottavo
  salsa: {
    bpm: 180, passiBattuta: 8,
    melodia: [null, 76, null, 76, 77, 76, 74, 72, 74, null, 69, null, 74, 77, '-', 76, '-', null, 74, 71, null, 68, 71, 74, 72, '-', '-', 71, 69, null, null, null,
              null, 81, null, 81, 79, 77, 76, 77, 81, '-', 77, 74, null, 77, 76, 74, 76, null, 80, '-', 83, '-', 80, 76, 81, '-', '-', '-', null, null, 69, 72],
    accordi: [45, 38, 40, 45, 41, 38, 40, 45],
    voci: [[57, 60, 64], [57, 62, 65], [56, 59, 62], [57, 60, 64], [57, 60, 65], [57, 62, 65], [56, 59, 62], [57, 60, 64]],
    montuno: [null, 2, 1, 0, 1, 2, 1, 0],                    // l'ultimo (0) è già dell'accordo dopo
    scala: [69, 71, 72, 74, 76, 77, 80],                     // la minore armonica: per la seconda tromba a terze
  },
  // il tango a 124, in 4: il marcato (quattro tempi tutti forti), Dm Dm A7 A7 Gm Dm A7 Dm; voci = l'accordo della chitarra
  tango: {
    bpm: 124, passiBattuta: 8,
    melodia: [74, null, 74, null, 74, 76, 77, 74, 81, '-', '-', 77, 76, '-', 74, null, 73, null, 73, null, 73, 74, 76, 73, 79, '-', '-', 76, 77, '-', 76, null,
              79, '-', 82, '-', 81, '-', 79, 77, 77, '-', 76, 74, 81, '-', '-', 77, 76, '-', 73, 76, 79, '-', 77, 76, 74, '-', '-', '-', null, null, null, null],
    accordi: [38, 38, 45, 45, 43, 38, 45, 38],
    voci: [[62, 65, 69], [62, 65, 69], [61, 64, 67], [61, 64, 67], [62, 67, 70], [62, 65, 69], [61, 64, 67], [62, 65, 69]],
  },
  // la música de carrilera a 116, in 2/4 (bordón e rasgueo): G G D7 D7 D7 D7 G G | G7 C C G Em D7 D7 G
  carrilera: {
    bpm: 116, passiBattuta: 4,
    melodia: [67, 71, 74, '-', 76, 74, 71, 74, 72, '-', 69, 66, 69, '-', '-', null, 66, 69, 72, '-', 74, 72, 69, 72, 71, '-', 67, 71, 74, '-', '-', null,
              77, '-', 76, 74, 76, '-', 72, 76, 79, '-', 76, 72, 74, '-', '-', 71, 76, '-', 74, 71, 69, 71, 72, 74, 72, '-', 69, 66, 67, '-', '-', null],
    accordi: [43, 43, 38, 38, 38, 38, 43, 43, 43, 36, 36, 43, 40, 38, 38, 43],
    voci: [[55, 59, 62, 67], [55, 59, 62, 67], [54, 57, 60, 62], [54, 57, 60, 62], [54, 57, 60, 62], [54, 57, 60, 62], [55, 59, 62, 67], [55, 59, 62, 67],
           [55, 59, 62, 65], [55, 60, 64, 67], [55, 60, 64, 67], [55, 59, 62, 67], [55, 59, 64, 67], [54, 57, 60, 62], [54, 57, 60, 62], [55, 59, 62, 67]],
    scala: [67, 69, 71, 72, 74, 76, 78],                     // sol maggiore: per la seconda voce del requinto
  },
};

export function creaMusica() {
  let ctx = null, master = null, rumore = null, inProva = false;
  const bande = [];
  function avvia() {
    if (ctx) { if (ctx.state === 'suspended' && !document.hidden && !inPausa()) ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    rumore = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = rumore.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    registraAudio(ctx); addEventListener('visibilitychange', () => { if (document.hidden) ctx.suspend(); else if (!inPausa()) ctx.resume(); });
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
  function clarinete(n, t, dur, out, vol = 0.085) {               // il clarinetto: la quadra (gli armonici dispari) nel passabasso, un filo di vibrato
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    o.type = 'square'; o.frequency.value = nota(n); lfo.frequency.value = 5.2; lg.gain.value = nota(n) * 0.004; lfo.connect(lg).connect(o.frequency);
    f.type = 'lowpass'; f.Q.value = 0.8; f.frequency.value = 2100;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.025); g.gain.setValueAtTime(vol * 0.85, t + dur * 0.75); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f).connect(g).connect(out); o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
  }
  function piano(n, t, out, vol = 0.05, dur = 0.5) {             // il piano del montuno: il martelletto brillante, gli armonici che si spengono subito
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), g2 = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = nota(n); o2.type = 'sawtooth'; o2.frequency.value = nota(n) * 2.003;
    f.type = 'lowpass'; f.frequency.setValueAtTime(6000, t); f.frequency.exponentialRampToValueAtTime(1100, t + 0.12);
    inviluppo(g, t, 0.002, vol, dur); inviluppo(g2, t, 0.002, vol * 0.4, dur * 0.4);
    o.connect(g).connect(out); o2.connect(f).connect(g2).connect(out); o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }
  function bandoneon(n, t, dur, out, vol = 0.06, att = 0.025) {  // le ance del bandoneón: più scure e nasali della fisarmonica, niente tremolo; il mantice spinge sull'attacco e poi cala
    const g = ctx.createGain(), f = ctx.createBiquadFilter(), naso = ctx.createBiquadFilter(), cala = Math.max(att + 0.01, Math.min(dur * 0.5, 0.22));
    f.type = 'lowpass'; f.frequency.value = 1700; naso.type = 'peaking'; naso.frequency.value = 1150; naso.Q.value = 2.5; naso.gain.value = 7;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(vol * 0.65, t + cala);
    g.gain.setValueAtTime(vol * 0.65, t + Math.max(cala, dur * 0.85)); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(cala + 0.02, dur));
    for (const [tipo, c] of [['sawtooth', -4], ['square', 4]]) { const o = ctx.createOscillator(); o.type = tipo; o.frequency.value = nota(n); o.detune.value = c; o.connect(f); o.start(t); o.stop(t + dur + 0.08); }
    f.connect(naso).connect(g).connect(out);
  }
  /* la voce di chi canta (la trova): il dente di sega nei due formanti di una vocale, il vibrato che arriva piano, lo
     scivolo d'attacco; chiara = l'altro trovador (i formanti più su) */
  const VOCALI = [[700, 1150], [480, 880], [520, 1650], [640, 1050]];        // a, o, e, a scura
  function voce(n, t, dur, out, vol = 0.07, chiara = false, vocale = 0) {
    const o = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), g = ctx.createGain(), [f1, f2] = VOCALI[vocale % VOCALI.length];
    o.type = 'sawtooth'; o.frequency.setValueAtTime(nota(n - 0.5), t); o.frequency.exponentialRampToValueAtTime(nota(n), t + 0.06);
    lfo.frequency.value = 5.4; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(nota(n) * 0.012, t + Math.min(dur, 0.35)); lfo.connect(lg).connect(o.frequency);
    for (const [f, q, k] of [[f1 * (chiara ? 1.12 : 0.92), 5, 1], [f2 * (chiara ? 1.18 : 0.9), 7, 0.6]]) {
      const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const bg = ctx.createGain(); bg.gain.value = k; o.connect(b).connect(bg).connect(g);
    }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.05); g.gain.setValueAtTime(vol * 0.85, t + dur * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(out); o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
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
    vallenato(s, i, t, d, out) {
      const m = s.melodia, n = m[i % m.length], b = Math.floor(i / 4) % s.accordi.length, p = i % 4, r = s.accordi[b];
      if (typeof n === 'number') {                                            // l'acordeón: la melodia e la seconda voce a terze, sotto
        const dur = lunghezza(m, i) * d * 0.9; fisarmonica(n, t, dur, out, 0.075);
        const h = terzaSotto(s.scala, n); if (h) fisarmonica(h, t, dur, out, 0.035);
      }
      if (p === 1 || p === 3) fisarmonica(r + 24 + 4, t, d * 0.35, out, 0.025);   // gli accordi della mano sinistra, in levare
      if (p === 0) basso(r, t, d * 0.9, out, 0.24);                           // il bajo: la fondamentale sull'uno, la quinta sul tre,
      if (p === 2) basso(r + 7, t, d * 0.6, out, 0.2);
      if (p === 3) basso(r + 12, t + d * 0.5, d * 0.4, out, 0.1);             // e il colpetto in levare
      tamburo(t, out, { da: p % 2 ? 300 : 190, a: p % 2 ? 200 : 80, vol: p === 0 ? 0.3 : p === 2 ? 0.22 : 0.1, dur: 0.12 });   // la caja: il colpo pieno e il bordo
      colpo(t, out, { freq: 4200, q: 3, vol: 0.06, dur: d * 0.5 }); colpo(t + d * 0.5, out, { freq: 5200, q: 3, vol: 0.035, dur: d * 0.25 });   // la guacharaca: chuuu-ki
    },
    bambuco(s, i, t, d, out) {
      const m = s.melodia, n = m[i % m.length], b = Math.floor(i / 6) % s.accordi.length, p = i % 6, r = s.accordi[b];
      if (typeof n === 'number') { const dur = lunghezza(m, i) * d; corda(n, t, out, 0.16, Math.max(0.35, dur), 3800); if (dur > d * 1.5) for (let k = 1; k < dur / 0.07; k++) corda(n, t + k * 0.07, out, 0.065, 0.12, 3200); }   // la bandola, col tremolo sulle note lunghe
      if (p === 0) corda(r, t, out, 0.26, 0.6, 900);                          // la chitarra: il basso sull'uno...
      if (p === 3) corda(r + 7, t, out, 0.2, 0.5, 900);                       // ...e sul quattro (la emiola)
      if (p === 2 || p === 5) [r + 24, r + 28, r + 31].forEach((x, k) => corda(x, t + k * 0.012, out, 0.07, 0.28, 2600));   // il tiple, in levare
    },
    chirimia(s, i, t, d, out) {
      const m = s.melodia, n = m[i % m.length], b = Math.floor(i / 4) % s.accordi.length, p = i % 4, r = s.accordi[b];
      if (typeof n === 'number') {                                            // i due clarinetti a terze
        const dur = lunghezza(m, i) * d * 0.9; clarinete(n, t, dur, out, 0.085);
        const h = terzaSotto(s.scala, n); if (h) clarinete(h, t, dur, out, 0.05);
      }
      if (p === 0) basso(r, t, d * 0.8, out, 0.24, 'square');                 // il bombardino: fondamentale e quinta
      if (p === 2) basso(r + 7, t, d * 0.8, out, 0.2, 'square');
      if (p === 0) tamburo(t, out, { vol: 0.35 });                            // la tambora sull'uno
      colpo(t, out, { freq: 1800, q: 0.8, vol: p % 2 ? 0.07 : 0.04, dur: 0.05 }); colpo(t + d / 2, out, { freq: 1900, q: 0.8, vol: 0.03, dur: 0.04 });   // il redoblante che rulla
      if (p === 0 && b % 8 === 0) colpo(t, out, { freq: 7000, tipo: 'highpass', q: 0.5, vol: 0.12, dur: 0.6 });   // i piatti, in fondo al giro
    },
    trova(s, i, t, d, out) {
      const lv = s.verso.length, giro = lv + s.riff.length, q = i % giro, chi = Math.floor(i / giro) % 2, p = i % 4;
      const r = q < lv ? s.accordiVerso[Math.floor(q / 4)] : s.accordiRiff[Math.floor((q - lv) / 4)];
      if (q < lv) {                                                           // la strofa: canta uno dei due trovadores
        const n = s.verso[q];
        if (typeof n === 'number') voce(n, t, Math.max(0.2, lunghezza(s.verso, q) * d * 0.95), out, 0.09, chi === 1, q >> 2);
      } else { const n = s.riff[q - lv]; if (typeof n === 'number') corda(n, t, out, 0.12, 0.4, 4800); }   // il requinto tra le strofe
      if (p === 0) corda(r, t, out, 0.24, 0.5, 900);                          // la chitarra: il bordón sull'uno, la quinta sul tre
      if (p === 2) corda(r + 7, t, out, 0.2, 0.45, 900);
      if (p % 2) [r + 12, r + 16, r + 19].forEach((x, k) => corda(x, t + k * 0.012, out, 0.06, 0.25, 2400));   // il rasgueo in levare
    },
    parrandera(s, i, t, d, out) {
      const m = s.melodia, n = m[i % m.length], b = Math.floor(i / 4) % s.accordi.length, p = i % 4, r = s.accordi[b];
      if (typeof n === 'number') {                                            // la fisarmonica: la melodia e la seconda voce a terze
        const dur = lunghezza(m, i) * d * 0.9; fisarmonica(n, t, dur, out, 0.07);
        const h = terzaSotto(s.scala, n); if (h) fisarmonica(h, t, dur, out, 0.035);
      }
      if (p === 0) basso(r, t, d * 0.8, out, 0.24); if (p === 2) basso(r + 7, t, d * 0.7, out, 0.2);    // il basso: fondamentale e quinta
      if (p % 2) [r + 24, r + 28, r + 31].forEach((x, k) => corda(x, t + k * 0.01, out, 0.05, 0.22, 2600));   // la chitarra che rasguea in levare
      colpo(t, out, { freq: 4000, q: 2.5, vol: 0.055, dur: d * 0.55 }); colpo(t + d / 2, out, { freq: 4800, q: 2.5, vol: 0.035, dur: d * 0.25 });   // la guacharaca
      colpo(t + d / 2, out, { freq: 7000, tipo: 'highpass', q: 0.8, vol: 0.03, dur: d * 0.3 });   // le maracas, in levare
    },
    salsa(s, i, t, d, out) {
      const m = s.melodia, n = m[i % m.length], b = Math.floor(i / 8) % s.accordi.length, p = i % 8, r = s.accordi[b], dopo = (b + 1) % s.accordi.length;
      if (typeof n === 'number') {                                            // le trombe: corte e secche, la seconda una terza sotto
        const dur = lunghezza(m, i) * d * 0.8;
        tromba(n, t, dur, out, 0.145);
        const h = terzaSotto(s.scala, n); if (h) tromba(h, t, dur, out, 0.095);
      }
      const q = s.montuno[p];                                                 // il montuno: in ottave, l'ultimo ottavo è già dell'accordo dopo
      if (q !== null) { const x = s.voci[p === 7 ? dopo : b][q]; piano(x, t, out, 0.08, d * 1.8); piano(x + 12, t, out, 0.07, d * 1.6); }
      if (p === 3) basso(r + 7, t, d * 2.8, out, 0.25);                       // il tumbao: niente sull'uno, il "e" del due...
      if (p === 6) basso(s.accordi[dopo], t, d * 4.5, out, 0.28);             // ...e il quattro, che anticipa l'accordo dopo
      if (p === 2) { colpo(t, out, { freq: 2600, q: 1.4, vol: 0.09, dur: 0.05 }); tamburo(t, out, { da: 480, a: 420, vol: 0.07, dur: 0.05 }); }   // le congas: lo slap sul due
      else if (p === 6) tamburo(t, out, { da: 370, a: 340, vol: 0.2, dur: 0.18 });                                // i due aperti sul quattro: conga...
      else if (p === 7) tamburo(t, out, b % 2 ? { da: 270, a: 245, vol: 0.22, dur: 0.22 } : { da: 370, a: 340, vol: 0.17, dur: 0.18 });   // ...e la tumbadora, una battuta sì e una no
      else tamburo(t, out, { da: 200, a: 180, vol: 0.03, dur: 0.04 });        // tacco e punta, appena
      if (p % 2 === 0) colpo(t, out, { freq: p % 4 ? 1150 : 780, q: 14, vol: p % 4 ? 0.45 : 0.55, dur: 0.07 });   // la campana sui tempi: bocca e collo
      if ([0, 3, 6, 10, 12].includes(i % 16)) colpo(t, out, { freq: 2500, q: 18, vol: 0.6, dur: 0.05 });       // la clave 3-2
    },
    tango(s, i, t, d, out) {
      const m = s.melodia, n = m[i % m.length], b = Math.floor(i / 8) % s.accordi.length, p = i % 8, r = s.accordi[b], dopo = s.accordi[(b + 1) % s.accordi.length];
      if (typeof n === 'number') {                                            // il bandoneón in ottava: le note corte staccate, le lunghe legate
        const k = lunghezza(m, i), dur = k * d * (k > 1 ? 0.95 : 0.6);
        bandoneon(n, t, dur, out, 0.075); bandoneon(n - 12, t, dur, out, 0.038);
      }
      const arrastre = b % 4 === 3;                                           // in fondo a ogni quattro battute: l'arrastre
      if (p % 2 === 0 && !(arrastre && p === 6)) {                           // il marcato: i quattro tempi, tutti forti
        basso(p % 4 ? r + 7 : r, t, d * 0.9, out, p === 0 ? 0.3 : 0.24);
        s.voci[b].forEach((x, k) => corda(x, t + k * 0.008, out, p % 4 ? 0.06 : 0.08, 0.2, 1500));   // la chitarra, corta e secca
      }
      if (arrastre && p === 6) for (let k = 0; k < 4; k++) {                   // la scaletta che sale e si trascina fino all'uno dopo, crescendo
        const x = dopo + 12 + [-5, -4, -3, -1][k], tt = t + k * d / 2;
        bandoneon(x, tt, d * 0.55, out, 0.025 + 0.012 * k, 0.01); basso(x - 12, tt, d * 0.5, out, 0.1 + 0.04 * k);
      }
    },
    carrilera(s, i, t, d, out) {
      const m = s.melodia, n = m[i % m.length], b = Math.floor(i / 4) % s.accordi.length, p = i % 4, r = s.accordi[b], dopo = s.accordi[(b + 1) % s.accordi.length];
      if (typeof n === 'number') {                                            // il requinto: brillante, la seconda voce una terza sotto
        const dur = Math.max(0.45, lunghezza(m, i) * d * 1.2);
        corda(n, t, out, 0.11, dur, 4800);
        const h = terzaSotto(s.scala, n); if (h) corda(h, t + 0.01, out, 0.075, dur, 4200);
      }
      if (p === 0) corda(r, t, out, 0.24, 0.55, 900);                         // il bordón: la fondamentale...
      if (p === 2) corda(dopo !== r ? (dopo < r ? dopo + 2 : dopo - 1) : r - 5 < 36 ? r + 7 : r - 5, t, out, 0.2, 0.5, 900);   // ...poi la quinta, o un passo verso l'accordo dopo
      if (p % 2) s.voci[b].forEach((x, k) => corda(x, t + k * 0.012, out, 0.045, 0.24, 2200));   // il rasgueo in levare
      colpo(t, out, { freq: 6500, tipo: 'highpass', q: 0.8, vol: p % 2 ? 0.05 : 0.035, dur: d * 0.45 }); colpo(t + d / 2, out, { freq: 7000, tipo: 'highpass', q: 0.8, vol: 0.025, dur: d * 0.3 });   // le maracas
    },
  };
  function terzaSotto(scala, n) {                                         // la nota una terza sotto nella scala (null se la nota non c'è)
    const j = scala.findIndex((x) => x % 12 === n % 12); if (j < 0) return null;
    const pc = scala[(j + 5) % 7] % 12; let h = n - 1; while (h % 12 !== pc) h--; return h;
  }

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
