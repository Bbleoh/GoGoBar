/* Comandi: tastiera e pad (API Gamepad, mappatura standard) danno le stesse azioni.
   Ogni pressione è ricordata per qualche tick, così un salto premuto poco prima di atterrare
   parte lo stesso (buffer), e si "consuma" quando viene usata. */

const TASTI = {
  sinistra: ['ArrowLeft', 'KeyA'],
  destra:   ['ArrowRight', 'KeyD'],
  su:       ['ArrowUp', 'KeyW'],
  giu:      ['ArrowDown', 'KeyS'],
  salto:    ['Space', 'KeyZ', 'KeyK'],
  arepa:    ['KeyQ', 'Digit1', 'Numpad1'],      // lancia un'arepa
  flash:    ['KeyE', 'Digit2', 'Numpad2'],      // il flash del telefono
  colpo:    ['KeyX', 'KeyJ'],                   // vecchio tasto unico: arepa, ↑ flash
  dash:     ['KeyC', 'KeyL', 'ShiftLeft', 'ShiftRight'],
  pausa:    ['Escape', 'KeyP'],                  // il menu della pausa (gioco.js)
  invio:    ['Enter', 'NumpadEnter'],             // conferma nei menu (come il salto)
};
// pad standard: A salto (premuto in aria: tuffo), X arepa, Y flash, B / RB / RT dash, Start pausa;
// croce e levetta sinistra per muoversi
const PULSANTI = { salto: [0], arepa: [2], flash: [3], colpo: [], dash: [1, 5, 7], pausa: [9], su: [12], giu: [13], sinistra: [14], destra: [15] };
const ZONA_MORTA = 0.35;

export function creaInput() {
  const giu = new Set();                       // tasti tenuti
  const latch = new Set();                     // tasti premuti dall'ultimo tick (anche se già lasciati: i tocchi velocissimi contano)
  const stato = {}, prima = {}, quando = {}, usato = {};
  let tick = 0, padUsato = false;
  const azioni = Object.keys(TASTI);
  const codiceAzione = {};
  for (const a of azioni) for (const c of TASTI[a]) codiceAzione[c] = a;

  addEventListener('keydown', (e) => {
    if (!codiceAzione[e.code]) return;
    if (e.target && e.target.closest && e.target.closest('button, a, input')) return;   // i bottoni della pagina (la lingua) si usano anche da tastiera
    e.preventDefault(); if (!e.repeat) latch.add(e.code); giu.add(e.code); padUsato = false;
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
      if (y > 0.65) s.giu = true;                 // giù più deciso: correndo con la levetta un po' bassa non si fa il pogo per sbaglio
      if (Object.keys(s).length) padUsato = true;
    }
    return s;
  }

  return {
    /* dimentica tutto quel che è stato premuto finora (dopo la scena iniziale: il tasto che l'ha saltata non è un salto);
       i tasti ancora tenuti contano come già tenuti, non come premuti adesso */
    svuota() {
      latch.clear(); const pad = leggiPad();
      for (const a of azioni) { stato[a] = prima[a] = !!pad[a] || TASTI[a].some((c) => giu.has(c)); delete quando[a]; usato[a] = true; }
    },
    /* da chiamare una volta per tick, prima di leggere */
    aggiorna(congelato = false) {
      tick++;
      // durante l'hit-stop il tempo dei buffer non scorre: le pressioni già fatte non invecchiano
      if (congelato) for (const a of azioni) if (quando[a] !== undefined) quando[a]++;
      const pad = leggiPad();
      for (const a of azioni) {
        prima[a] = stato[a];
        const premutoOra = TASTI[a].some((c) => latch.has(c));
        stato[a] = !!pad[a] || TASTI[a].some((c) => giu.has(c)) || premutoOra;
        if ((stato[a] && !prima[a]) || (premutoOra && prima[a] && !TASTI[a].some((c) => giu.has(c)))) { quando[a] = tick; usato[a] = false; }
      }
      latch.clear();
    },
    tenuto: (a) => !!stato[a],
    appena: (a) => !!stato[a] && !prima[a],
    lasciato: (a) => !stato[a] && !!prima[a],
    /* premuto negli ultimi `finestra` tick e non ancora usato */
    inBuffer: (a, finestra) => quando[a] !== undefined && !usato[a] && tick - quando[a] <= finestra,
    consuma: (a) => { usato[a] = true; },
    /* da quanti tick è stata premuta l'azione (Infinity se mai) */
    eta: (a) => (quando[a] === undefined ? Infinity : tick - quando[a]),
    asse: () => (stato.destra ? 1 : 0) - (stato.sinistra ? 1 : 0),
    get padUsato() { return padUsato; },
    /* per i test automatici: premere e lasciare azioni senza tastiera */
    finto: { premi: (a) => giu.add(TASTI[a][0]), lascia: (a) => giu.delete(TASTI[a][0]) },
  };
}
