/* Comandi: tastiera, pad (API Gamepad, mappatura standard) e touch (i pulsanti sullo schermo, motore/tocco.js) danno
   le stesse azioni. Ogni pressione è ricordata per qualche tick, così un salto premuto poco prima di atterrare
   parte lo stesso (buffer), e si "consuma" quando viene usata.
   Il touch preme dei tasti finti ('Tocco:salto'...): per tutto il resto sono tasti come gli altri (anche i tocchi
   velocissimi contano). L'ultima cosa usata decide i nomi dei tasti nelle scritte (motore/comandi.js). */
import { COMANDI, cambiaComandi } from './comandi.js';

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
  tocco:    [],                                   // un tocco sullo schermo fuori dai pulsanti: va avanti nelle schede e nei dialoghi
};
for (const a in TASTI) TASTI[a].push('Tocco:' + a);  // i tasti finti del touch (in fondo: finto.premi usa il primo)
// pad standard: A salto (premuto in aria: tuffo), X arepa, Y flash, B / RB / RT dash, Start pausa;
// croce e levetta sinistra per muoversi
const PULSANTI = { salto: [0], arepa: [2], flash: [3], colpo: [], dash: [1, 5, 7], pausa: [9], su: [12], giu: [13], sinistra: [14], destra: [15] };
const ZONA_MORTA = 0.35;

export function creaInput() {
  const giu = new Set();                       // tasti tenuti
  const latch = new Set();                     // tasti premuti dall'ultimo tick (anche se già lasciati: i tocchi velocissimi contano)
  const stato = {}, prima = {}, quando = {}, usato = {};
  let tick = 0;
  const azioni = Object.keys(TASTI);
  const codiceAzione = {};
  for (const a of azioni) for (const c of TASTI[a]) codiceAzione[c] = a;

  addEventListener('keydown', (e) => {
    if (!codiceAzione[e.code]) return;
    if (e.target && e.target.closest && e.target.closest('button, a, input')) return;   // i bottoni della pagina (la lingua) si usano anche da tastiera
    e.preventDefault(); if (!e.repeat) latch.add(e.code); giu.add(e.code); cambiaComandi('tastiera');
  });
  addEventListener('keyup', (e) => { giu.delete(e.code); });
  addEventListener('blur', () => giu.clear());

  let padPrima = {};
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
    }
    // il pad diventa i comandi in uso quando qualcosa si preme adesso (non se resta premuto: una levetta che deriva
    // non deve riprendersi i comandi a ogni tick dopo un tasto o un tocco)
    if (Object.keys(s).some((a) => !padPrima[a])) cambiaComandi('pad');
    padPrima = s;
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
    /* i nomi dei tasti da scrivere: quelli del pad (A, B, X, Y) anche col touch, perché i pulsanti sullo schermo li hanno */
    get padUsato() { return COMANDI !== 'tastiera'; },
    get toccoUsato() { return COMANDI === 'tocco'; },
    /* il touch (motore/tocco.js): un pulsante premuto (giu true) o lasciato */
    tocca(a, premuto) {
      const c = 'Tocco:' + a;
      if (premuto) { if (!giu.has(c)) latch.add(c); giu.add(c); cambiaComandi('tocco'); } else giu.delete(c);
    },
    lasciaTocchi() { for (const c of [...giu]) if (c.startsWith('Tocco:')) giu.delete(c); },
    /* per i test automatici: premere e lasciare azioni senza tastiera */
    finto: { premi: (a) => giu.add(TASTI[a][0]), lascia: (a) => giu.delete(TASTI[a][0]) },
  };
}
