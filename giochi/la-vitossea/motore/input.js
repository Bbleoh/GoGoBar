/* Comandi: tastiera e pad (API Gamepad, mappatura standard) danno le stesse azioni.
   Ogni pressione è ricordata per qualche tick, così un salto premuto poco prima di atterrare
   parte lo stesso (buffer), e si "consuma" quando viene usata. */

const TASTI = {
  sinistra: ['ArrowLeft', 'KeyA'],
  destra:   ['ArrowRight', 'KeyD'],
  su:       ['ArrowUp', 'KeyW'],
  giu:      ['ArrowDown', 'KeyS'],
  salto:    ['Space', 'KeyZ', 'KeyK'],
  colpo:    ['KeyX', 'KeyJ'],
  dash:     ['KeyC', 'KeyL', 'ShiftLeft', 'ShiftRight'],
  pausa:    ['Escape', 'KeyP', 'Enter'],
};
// pad standard: A salto, X colpo, B / RB / RT dash, Start pausa; croce e levetta sinistra per muoversi
const PULSANTI = { salto: [0], colpo: [2], dash: [1, 5, 7], pausa: [9], su: [12], giu: [13], sinistra: [14], destra: [15] };
const ZONA_MORTA = 0.35;

export function creaInput() {
  const giu = new Set();                       // tasti tenuti
  const stato = {}, prima = {}, quando = {}, usato = {};
  let tick = 0, padUsato = false;
  const azioni = Object.keys(TASTI);
  const codiceAzione = {};
  for (const a of azioni) for (const c of TASTI[a]) codiceAzione[c] = a;

  addEventListener('keydown', (e) => {
    if (!codiceAzione[e.code]) return;
    e.preventDefault(); giu.add(e.code); padUsato = false;
  });
  addEventListener('keyup', (e) => { giu.delete(e.code); });
  addEventListener('blur', () => giu.clear());

  function leggiPad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const s = {};
    for (const p of pads) {
      if (!p || !p.connected) continue;
      for (const a in PULSANTI) if (PULSANTI[a].some((i) => p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.5))) s[a] = true;
      const x = p.axes[0] || 0, y = p.axes[1] || 0;
      if (x < -ZONA_MORTA) s.sinistra = true;
      if (x > ZONA_MORTA) s.destra = true;
      if (y < -ZONA_MORTA - 0.15) s.su = true;
      if (y > ZONA_MORTA + 0.15) s.giu = true;
      if (Object.keys(s).length) padUsato = true;
    }
    return s;
  }

  return {
    /* da chiamare una volta per tick, prima di leggere */
    aggiorna() {
      tick++;
      const pad = leggiPad();
      for (const a of azioni) {
        prima[a] = stato[a];
        stato[a] = !!pad[a] || TASTI[a].some((c) => giu.has(c));
        if (stato[a] && !prima[a]) { quando[a] = tick; usato[a] = false; }
      }
    },
    tenuto: (a) => !!stato[a],
    appena: (a) => !!stato[a] && !prima[a],
    lasciato: (a) => !stato[a] && !!prima[a],
    /* premuto negli ultimi `finestra` tick e non ancora usato */
    inBuffer: (a, finestra) => quando[a] !== undefined && !usato[a] && tick - quando[a] <= finestra,
    consuma: (a) => { usato[a] = true; },
    asse: () => (stato.destra ? 1 : 0) - (stato.sinistra ? 1 : 0),
    get padUsato() { return padUsato; },
    /* per i test automatici: premere e lasciare azioni senza tastiera */
    finto: { premi: (a) => giu.add(TASTI[a][0]), lascia: (a) => giu.delete(TASTI[a][0]) },
  };
}
