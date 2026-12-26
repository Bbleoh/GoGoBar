/* La voce di Papi: il doppiatore registrato da Leo (25/12/2026), già col doppio a -7 semitoni e il riverbero.
   Nel bosco non parla mai: respiri e rantoli quando ti segue, versi forti da arrabbiato. Le frasi solo in casa sua.
   Tre nastri in sfx/voce-*.mp3; ogni pezzo è [inizio, durata con la coda, durata della voce], in secondi. */
const NASTRI = {
  respiri: [[0, 2.12, 1.83], [2.266, 1.95, 1.7], [4.366, 1.54, 1.3], [6.056, 1, 0.73], [7.205, 1.08, 0.8]],
  forti: [[0, 1.54, 1.32], [1.69, 1.05, 0.64], [2.891, 1.17, 0.65], [4.21, 1.42, 1.05], [5.781, 1.06, 0.65], [6.991, 1.17, 0.73], [8.316, 1.13, 0.76], [9.595, 1.51, 1.2], [11.25, 1.16, 0.8], [12.565, 1.24, 1.05], [13.957, 1.13, 0.78], [15.24, 1.32, 0.98]],
  frasi: [[0, 3.39, 1.05], [3.536, 3.46, 1.45], [7.144, 3.38, 1.43], [10.679, 3.7, 1.38], [14.527, 3.55, 1.18], [18.224, 3.46, 1.08], [21.833, 3.61, 1.15], [25.597, 3.32, 0.6], [29.064, 3.4, 1.14], [32.611, 3.19, 0.8], [35.954, 3.5, 1.33], [39.602, 3.3, 1.15], [43.047, 3.51, 1.15], [46.703, 3.58, 1.35], [50.432, 3.06, 0.8], [53.646, 3.58, 1.33], [57.375, 3.62, 1.27], [61.143, 3.21, 1.08], [64.505, 3.51, 1.12], [68.163, 3.11, 0.92]],
};
export const FILE_VOCE = Object.keys(NASTRI).map(n => 'voce-' + n);
const CANALE = { respiri: 'papiRespiri', forti: 'furia', frasi: 'papiParla' };
// i mazzi: [nastro, pezzi]. Si pesca senza ripetere finché non sono usciti tutti
const MAZZI = {
  respiri: ['respiri', [0, 1, 2, 3, 4]],
  forti: ['forti', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]],
  chiSei: ['frasi', [3, 13]],                                      // "Chi cazzo sei tu?", urlato: quando entri e quando si incazza
  piano: ['frasi', [9, 10, 11, 14, 15, 16, 17, 18, 19]],           // a mezza voce, mentre ti gira intorno
  mancato: ['frasi', [0, 4, 5, 6, 7]],                             // la mossa è andata a vuoto, o si è piantato
  colpito: ['frasi', [1, 2, 8, 12]],                               // gli hai dato una roncolata
};

// G: { papi, buf, mix(canale), voci: [tre PositionalAudio], furia(), boss() → stato o null, dist(), attiva(), pausa() }
export function creaVocePapi(G) {
  const resto = {}, ultimo = {}, caso = (m, M) => m + Math.random() * (M - m);
  const V = { fine: 0, attesa: 3, t: 0, detti: [] };
  let turno = 0, prima = null, coda = null;
  function pesca(m) {
    const [, pezzi] = MAZZI[m];
    if (!resto[m]?.length) { resto[m] = [...pezzi].sort(() => Math.random() - 0.5); if (resto[m].length > 1 && resto[m][0] === ultimo[m]) resto[m].push(resto[m].shift()); }
    return ultimo[m] = resto[m].shift();
  }
  function di(m, vol = 1, storto = 0.05) {
    const nastro = MAZZI[m][0], b = G.buf['voce-' + nastro]; if (!b) return 0;
    const n = pesca(m), [da, lungo, voce] = NASTRI[nastro][n], a = G.voci[turno = (turno + 1) % G.voci.length], r = 1 + caso(-storto, storto);
    if (a.isPlaying) a.stop();
    a.setBuffer(b); a.offset = da; a.duration = lungo; a.setPlaybackRate(r); a.setRefDistance(nastro === 'forti' ? 12 : 8); a.setVolume(vol * G.mix(CANALE[nastro])); a.play();
    V.fine = V.t + voce / r; V.detti.push([+V.t.toFixed(1), m, n]); if (V.detti.length > 60) V.detti.shift();
    return voce / r;
  }
  function zitto(subito) {
    for (const a of G.voci) if (a.isPlaying) { if (subito) a.stop(); else a.gain.gain.setTargetAtTime(0, a.context.currentTime, 0.12); }
    coda = null; V.fine = V.t;
  }
  // in casa: le frasi seguono la lotta
  function casa(s) {
    if (s !== prima) {
      const da = prima; prima = s;
      if (s === 'entra') coda = { m: 'chiSei', t: V.t + 2.3 };
      else if (s === 'colpito') coda = { m: 'colpito', t: V.t + 0.6 };
      else if (s === 'va') coda = { m: 'chiSei', t: V.t };
      else if ((s === 'sbatte' || (s === 'scoperto' && da !== 'mira')) && Math.random() < 0.6) coda = { m: 'mancato', t: V.t + 0.35 };
      else if (s === 'gira') V.attesa = V.t + caso(0.3, 1.1);
      else if (s === 'morto') zitto();
    }
    if (s === 'morto' || s === 'fermo') return;
    if (coda) {
      if (V.t >= coda.t && V.t >= V.fine + 0.15) { if (V.t - coda.t < 1.2) di(coda.m, 1, 0.03); coda = null; }
    } else if (s === 'gira' && V.t > V.attesa && V.t > V.fine + 0.8) { di('piano', 1, 0.03); V.attesa = V.t + caso(3, 5); }
  }
  function aggiorna(dt) {
    if (!G.attiva()) { if (G.pausa()) zitto(true); coda = prima = null; return; }   // se ti prende, la coda finisce da sola
    V.t += dt;
    const boss = G.boss(); if (boss) { casa(boss); return; }
    prima = coda = null;
    const s = G.papi.stato, d = G.dist();
    if (G.furia()) {
      if (V.modo !== 'furia') { V.modo = 'furia'; V.attesa = V.t; }
      if (V.t < V.attesa) return;
      const esita = s === 'esita';
      V.attesa = V.t + di('forti', esita ? 0.55 : 1, 0.08) + (esita ? 1.4 : 0.35) + Math.random() * Math.random() * 1.8;
      return;
    }
    const segue = ['aggira', 'nascosto', 'sbircia', 'rientra', 'cerca'].includes(s), carica = ['carica', 'salta', 'riprova'].includes(s);
    if (!segue && !carica) { V.modo = ''; return; }
    const modo = carica ? 'carica' : 'segue';
    if (V.modo !== modo) { V.modo = modo; V.attesa = carica ? Math.min(V.attesa, V.t + 0.5) : V.t + caso(2, 5); }
    if (V.t < V.attesa || d > 34) return;
    // più è vicino, più respira spesso
    V.attesa = V.t + di('respiri', 1, 0.07) + (carica ? caso(0.6, 1.8) : caso(2.5, 5) + d * 0.2);
  }
  return Object.assign(V, { di, aggiorna, zitto });
}
