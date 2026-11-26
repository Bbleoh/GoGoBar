/* Effetti sonori: per ora quelli CC0 di Corri Marf (giochi/corri-marf/sfx/, vedi la sua LICENZA.txt).
   Ogni effetto può avere più varianti (salto-1, salto-2...): se ne sceglie una a caso,
   con un filo di intonazione casuale così i colpi ripetuti non suonano meccanici. */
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
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    master = ctx.createGain(); master.gain.value = volume; master.connect(ctx.destination);
    for (const nome of new Set(Object.values(SUONI).flat())) {
      fetch(CARTELLA + nome + '.mp3').then((r) => r.arrayBuffer()).then((d) => ctx.decodeAudioData(d))
        .then((b) => { buffer[nome] = b; }).catch(() => {});
    }
  }
  // il browser lascia partire l'audio solo dopo un gesto
  ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => addEventListener(ev, avvia, { passive: true }));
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
  return { suona, avvia, set volume(v) { volume = v; if (master) master.gain.value = v; } };
}
