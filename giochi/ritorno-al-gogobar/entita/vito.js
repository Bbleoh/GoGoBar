/* ════════════════════════════════════════════════════════════════
   VITO: il controllo. Movimento alla Hornet (veloce, salto alto e preciso), dash-ombra e
   pogo alla Hollow Knight (qui un tuffo a piedi in giù). Niente armi: Vito evita i nemici
   e usa quello che trova per strada (arepas da lanciare, il flash del telefono): trovati, non finiscono, ma dopo ogni uso
   c'è da aspettare che si ricarichino.
   I poteri si sbloccano coi livelli (il dash al livello 2, il doppio salto al 4: le alpargatas della silletera).
   Il doppio salto: lo spazio premuto in aria (fuori dal coyote e non contro un muro) è un secondo salto, uno per volta in
   aria; torna toccando terra, scivolando su un muro e rimbalzando (il dash no: come le ali di Hollow Knight). Vicino a
   terra il salto premuto resta prenotato per l'atterraggio (come prima). Fa una capriola in avanti (la disegna il gioco:
   v.giroDoppio).
   Tutti i numeri da tarare stanno in PARAMETRI (px, secondi).
════════════════════════════════════════════════════════════════ */
import { Entita } from './entita.js';
import { muovi, muroAccanto, toccaTipo, T } from '../motore/mondo.js';
import { ANIMAZIONI } from '../sprite/vito.js';

export const PARAMETRI = {
  // Vito è alto ~20 px (come Celeste): distanze e velocità sono in proporzione, i tempi restano quelli di PROGETTO.md
  corsa: 82,             // velocità massima di corsa (~4 Vito al secondo)
  accTerra: 1130, frenaTerra: 1480, accAria: 920, frenaAria: 645,
  salto: 292,            // spinta del salto: ~48 px di altezza (~2,4 Vito)
  gravita: 903, gravitaCaduta: 1445, cadutaMax: 223,
  taglio: 0.45,          // lasciando il salto la velocità in salita si moltiplica per questo
  apiceSoglia: 29, apiceGravita: 0.6,   // in cima al salto si galleggia un attimo (tenendo premuto)
  coyote: 0.09, bufferSalto: 0.12,
  dashDurata: 0.18, dashVel: 268, dashAttesa: 0.42, dashSaltoVel: 139,
  muroScivola: 60, muroSaltoX: 106, muroSaltoY: 271, muroBlocco: 0.07, muroCoyote: 0.08,   // dopo il salto dal muro: un attimo solo di controllo ridotto
  tuffoVel: 232,         // velocità del tuffo a piedi in giù
  rotola: 0.36, rotolaVel: 165, rotolaAttesa: 0.22, rotolaH: 10,   // la capriola: veloce, bassa, intoccabile (non attraversa niente)
  accovacciatoH: 10, accovacciatoVel: 24,                 // accovacciati (giù a terra): bassi come la capriola, si va piano
  attesaArepa: 1, attesaFlash: 2,     // gli oggetti non finiscono: dopo ogni uso c'è il conto alla rovescia (secondi)
  pogo: 239,             // rimbalzo del tuffo sulle cose elastiche (toldos, tetti, teste)
  telone: 365, teloneAnticipo: 0.2, teloneRitardo: 0.15,   // i teloni del mercato (livello 1): saltando ci si rimbalza alti (~74 px, il salto ~48),
                                                          // premendo il salto fino a 0,2 s prima di toccarlo o 0,15 s dopo, o saltando da fermi sopra
  doppio: 262, giroDoppio: 0.3,   // il doppio salto (le alpargatas): ~38 px in più (~4,7 tile); la capriola dura 0,3 s
  invulnColpito: 1.0,
};
const P = PARAMETRI;
export const TICK = 1 / 120;
const tick = (s) => Math.round(s / TICK);

const durata = (nome) => ANIMAZIONI[nome].frames / ANIMAZIONI[nome].fps;

export function creaVito(x, y, poteri = {}, vitaMax = 3) {
  return new Entita({
    x, y, w: 6, h: 17, vx: 0, vy: 0, dir: 1, aTerra: false, muro: 0, soffitto: false,
    coyote: 0, muroCoyote: 0, muroDir: 0, sulMuro: false, bloccoX: 0, tagliato: true, attraversa: -1,
    feritoT: 0, graziaT: 0, atterraT: 0, partenza: { x, y },
    dashT: 0, dashAttesa: 0, dashAria: true, invuln: 0, doppio: true, giroDoppio: 0,
    azione: null, tuffo: false, inAriaT: 0, rotolaT: 0, rotolaAttesa: 0,
    trovati: { arepa: false, flash: false },            // gli oggetti si trovano nel livello (le arepas, il telefono)
    attesa: { arepa: 0, flash: 0 },                     // e dopo ogni uso si ricaricano: quanto manca
    poteri: { dash: false, doppio: false, ...poteri },  // si sbloccano coi livelli (doppio: il doppio salto delle alpargatas)
    vita: vitaMax, vitaMax,                            // si comincia con 3; il venditore di mazamorra alla fine del livello 1 ne dà una in più
    alto: 26,                                           // il disegno (coi capelli) è più alto della scatola per i colpi
    anim: 'fermo', animT: 0, frame: 0,
    scie: [], scieT: 0,
    sicuro: { x, y },
  });
}

/* Un tick di gioco. ev(nome, dati) avvisa il gioco: suoni, polvere, oggetti lanciati... */
export function aggiornaVito(v, input, m, dt, ev) {
  const asse = input.asse();
  const eraATerra = v.aTerra, vyPrima = v.vy;
  if (v.aTerra || v.vy <= 0) v.apiceY = v.y;                         // da dove si sta cadendo (la cima del salto, o il bordo da cui si è scesi)

  // ── tempi
  v.coyote -= dt; v.muroCoyote -= dt; v.bloccoX -= dt; v.dashAttesa -= dt; v.invuln -= dt;
  // l'ombra: nel dash (e finché è ancora dentro una grata) le grate dei negozi per Vito sono vuote
  if (m.ombra) { m.ombra.attiva = false; m.ombra.attiva = v.dashT > 0 || dentroGrata(m, v); }
  v.atterraT -= dt; v.feritoT -= dt; v.graziaT -= dt; v.inAriaT += dt; v.rotolaAttesa -= dt;
  if (v.caffe > 0) v.caffe -= dt;
  if (v.giroDoppio > 0) v.giroDoppio -= dt;
  for (const k of ['arepa', 'flash']) if (v.attesa[k] > 0 && (v.attesa[k] -= dt) <= 0) { v.attesa[k] = 0; ev('pronto', { ogg: k }); }
  if (v.attraversa >= 0 && v.y > (v.attraversa + 1) * T) v.attraversa = -1;      // passato sotto la piattaforma
  if (v.aTerra) { v.coyote = P.coyote; v.dashAria = true; v.doppio = true; v.inAriaT = 0; v.giroDoppio = 0; }      // il tempo in aria conta da quando ci si stacca, in qualsiasi modo

  // ── capriola (finché il dash non è sbloccato, Shift a terra): una rotolata veloce e bassa, intoccabile.
  //    Non passa attraverso niente: si ferma contro i muri come la corsa. Il salto la interrompe.
  if (!v.poteri.dash && v.aTerra && v.rotolaT <= 0 && v.rotolaAttesa <= 0 && !v.azione && input.inBuffer('dash', tick(0.1))) {
    input.consuma('dash');
    if (asse) v.dir = asse;
    v.rotolaT = P.rotola; v.invuln = Math.max(v.invuln, P.rotola + 0.04); v.h = P.rotolaH; v.accovacciato = false;
    ev('rotola', { x: v.x, y: v.y, dir: v.dir });
  }
  if (v.rotolaT > 0) {
    v.rotolaT -= dt;
    const k = Math.max(0, v.rotolaT / P.rotola);
    v.vx = v.dir * (P.corsa + (P.rotolaVel - P.corsa) * k);
    if (v.rotolaT <= 0 || input.inBuffer('salto', tick(P.bufferSalto))) { v.rotolaT = 0; v.h = 17; v.rotolaAttesa = P.rotolaAttesa; }
  }

  // ── dash-ombra (se sbloccato)
  if (v.poteri.dash && input.inBuffer('dash', tick(0.1)) && v.dashAttesa <= 0 && v.dashT <= 0 && (v.aTerra || v.dashAria)) {
    input.consuma('dash');
    if (v.sulMuro) v.dir = -v.muroDir; else if (asse) v.dir = asse;
    v.dashT = P.dashDurata; v.dashAttesa = P.dashDurata + P.dashAttesa; if (m.ombra) m.ombra.attiva = true;
    if (!v.aTerra) v.dashAria = false;
    v.invuln = Math.max(v.invuln, P.dashDurata + 0.04);
    v.azione = null; v.tuffo = false; v.sulMuro = false;
    ev('dash', { x: v.x, y: v.y, dir: v.dir });
  }
  if (v.dashT > 0) {
    v.dashT -= dt;
    v.vx = v.dir * P.dashVel; v.vy = 0;
    v.scieT -= dt;
    if (v.scieT <= 0) { v.scieT = 0.03; v.scie.push({ x: v.x, y: v.y, dir: v.dir, vita: 0.22, frame: v.frame }); }
    // dash interrotto da un salto da terra: salto lungo (stile Ori)
    if ((v.aTerra || v.coyote > 0) && input.inBuffer('salto', tick(P.bufferSalto))) {
      input.consuma('salto'); v.dashT = 0;
      v.vx = v.dir * P.dashSaltoVel; v.vy = -P.salto; v.coyote = 0; v.tagliato = false;
      ev('salto', { x: v.x, y: v.y });
    }
    if (v.dashT <= 0 && v.vy === 0) v.vx = v.dir * P.corsa;
  } else {
    // ── giù a terra: accovacciati (si passa sotto le cose basse), si va piano; ci si rialza se sopra c'è posto
    const giu = v.aTerra && input.tenuto('giu') && !v.azione && v.rotolaT <= 0;
    if (giu && !v.accovacciato) { v.accovacciato = true; v.h = P.accovacciatoH; }
    else if (!giu && v.accovacciato && v.rotolaT <= 0 && !toccaTipo(m, v.x - v.w / 2 + 1, v.y - 17, v.x + v.w / 2 - 1, v.y - 1, 1)) { v.accovacciato = false; v.h = 17; }
    // ── corsa
    const voluto = asse * (v.accovacciato ? P.accovacciatoVel : P.corsa * (v.caffe > 0 ? 1.3 : 1));       // col tinto si corre più veloci
    let acc;
    if (v.aTerra) acc = asse && Math.sign(asse) !== -Math.sign(v.vx) ? P.accTerra : P.frenaTerra;
    else acc = asse ? P.accAria : P.frenaAria;
    if (v.bloccoX > 0) acc *= 0.5;                                    // subito dopo il salto dal muro si governa un po' meno (poco: si torna presto verso il muro)
    if (v.tuffo) acc *= 0.5;                                          // nel tuffo si governa meno
    if (Math.abs(v.vx) > P.corsa && Math.sign(voluto) === Math.sign(v.vx) && !v.aTerra) acc = P.frenaAria * 0.5;  // slancio del dash-salto
    const d = voluto - v.vx;
    v.vx += Math.sign(d) * Math.min(Math.abs(d), acc * dt);
    if (asse && !v.azione && !v.sulMuro && v.bloccoX <= 0) v.dir = asse;

    // ── muro: scivolare e saltare via
    v.sulMuro = false;
    if (!v.aTerra && !v.tuffo && v.vy > 0 && asse && v.y > m.quotaMuri && muroAccanto(m, v, asse)) {
      v.sulMuro = true; v.muroDir = asse; v.muroCoyote = P.muroCoyote; if (!v.azione) v.dir = -asse; v.dashAria = true; v.doppio = true; v.giroDoppio = 0;
    }

    // ── il salto premuto appena dopo il rimbalzo su un telone: diventa il rimbalzo alto (arriva alla stessa altezza,
    //    come se fosse stato premuto prima)
    if (v.teloneT > 0) {
      v.teloneT -= dt;
      const salito = v.teloneY - v.y, cima = (P.telone * P.telone) / (2 * P.gravita);
      if (v.vy < 0 && salito < cima && input.inBuffer('salto', tick(0.05))) { input.consuma('salto'); v.vy = -Math.sqrt(2 * P.gravita * (cima - salito)); v.teloneT = 0; ev('rimbalzo', { x: v.x, y: v.y + 4 }); }
    }
    // ── salto
    if (input.inBuffer('salto', tick(P.bufferSalto))) {
      const suPiattaforma = v.aTerra && input.tenuto('giu') && soloPiattaforma(m, v);
      if (suPiattaforma) {
        input.consuma('salto'); v.attraversa = Math.floor((v.y + 0.5) / T); v.aTerra = false; v.coyote = 0; v.y += 1;
      } else if (v.coyote > 0 && v.aTerra && m.teloniElastici && soloPiattaforma(m, v) && suTelone(m, v)) {
        input.consuma('salto');                                      // in piedi su un telone, il salto è il rimbalzo alto (sempre uguale: non si taglia)
        v.vy = -P.telone; v.coyote = 0; v.tagliato = true; v.aTerra = false; v.tuffo = false; v.inAriaT = 0; v.dashAria = true; v.doppio = true;
        ev('rimbalzo', { x: v.x, y: v.y + 4 });
      } else if (v.coyote > 0) {
        input.consuma('salto');
        v.vy = -P.salto; v.coyote = 0; v.tagliato = false; v.aTerra = false; v.tuffo = false; v.inAriaT = 0;
        ev('salto', { x: v.x, y: v.y });
      } else if (v.sulMuro || v.muroCoyote > 0) {
        input.consuma('salto');
        v.vx = -v.muroDir * P.muroSaltoX; v.vy = -P.muroSaltoY; v.dir = -v.muroDir;
        v.bloccoX = P.muroBlocco; v.muroCoyote = 0; v.sulMuro = false; v.tagliato = false; v.inAriaT = 0;
        ev('saltoMuro', { x: v.x + v.muroDir * 6, y: v.y - 20, dir: v.muroDir });
      } else if (v.poteri.doppio && v.doppio && !v.tuffo && input.inBuffer('salto', tick(0.05)) && !(v.vy > 0 && terraVicina(m, v))) {
        // il doppio salto (le alpargatas): appena premuto in aria (cadendo, non a un passo da terra: lì si aspetta l'atterraggio).
        // Nel tuffo no: lì il salto premuto resta per il rimbalzo (tenuto, si rimbalza alti: come s'impara nel livello 1)
        input.consuma('salto');
        v.vy = -P.doppio; v.doppio = false; v.tagliato = false; v.giroDoppio = P.giroDoppio;
        if (asse) v.dir = asse;
        ev('doppio', { x: v.x, y: v.y, dir: v.dir });
      }
      // (senza doppio salto, il salto premuto in aria resta prenotato per quando si atterra: lo spazio non fa più il tuffo)
    }
    // ── il tuffo: ↓ premuto in aria (non tenuto: accovacciati sul tetto della buseta e poi un salto non tuffano)
    if (input.appena('giu') && !v.aTerra && !v.tuffo && !v.azione && !v.sulMuro && v.inAriaT > 0.05 && !terraVicina(m, v)) tuffa(v, ev);
    if (v.vy < 0 && !v.tagliato && !input.tenuto('salto')) { v.vy *= P.taglio; v.tagliato = true; }

    // ── gravità
    let g = v.vy < 0 ? P.gravita : P.gravitaCaduta;
    if (Math.abs(v.vy) < P.apiceSoglia && input.tenuto('salto') && !v.tagliato) g *= P.apiceGravita;
    v.vy += g * dt;
    v.vy = Math.min(v.vy, v.sulMuro ? P.muroScivola : P.cadutaMax);
    if (v.tuffo) v.vy = Math.max(v.vy, P.tuffoVel);
  }

  // ── azione: tuffo, lancio dell'arepa, flash del telefono
  aggiornaAzione(v, input, dt, ev, asse);

  // ── movimento e collisioni
  // sopra un veicolo ci si muove con lui; saltando via la sua velocità resta (finché non si tocca terra ferma)
  if (v.piano && v.aTerra) v.trasporto = v.piano.vx; else if (v.aTerra) v.trasporto = 0;
  const ent = { ...v };
  // il dash sopra un veicolo è un passo d'ombra corto (si resta sul tetto, e si passa la valla che arriva); a terra, il dash intero
  const dx = v.dashT > 0 && v.trasporto ? v.trasporto + Math.sign(v.vx) * P.dashVel * 0.3 : v.vx + (v.dashT > 0 ? 0 : v.trasporto || 0);
  muovi(m, ent, dx * dt, v.vy * dt);
  if (ent.muro && Math.sign(v.trasporto || 0) === ent.muro) v.trasporto = 0;        // contro un muro il trasporto si perde
  v.x = ent.x; v.y = ent.y; v.vx = ent.vx; v.vy = ent.vy; v.aTerra = ent.aTerra; v.muro = ent.muro; v.piano = ent.piano;
  if (v.aTerra && !v.piano) v.trasporto = 0;
  // da un tetto a un altro appena più alto (la buseta ferma accanto al Metroplús): il gradino si sale camminandoci
  // dentro dal suo bordo (non se un tetto più alto ci passa sotto: lì si resta dove si è)
  if (v.aTerra && m.piani && Math.abs(v.vx) > 5) for (const p of m.piani) {
    if (p === v.piano || p.y >= v.y || v.y - p.y > 6 || !(v.x + v.w / 2 > p.x0 && v.x - v.w / 2 < p.x1)) continue;
    const bordo = v.vx > 0 ? v.x + v.w / 2 - p.x0 : p.x1 - (v.x - v.w / 2);
    if (bordo < 4 && !toccaTipo(m, v.x - v.w / 2 + 1, p.y - v.h, v.x + v.w / 2 - 1, p.y - 1, 1)) { v.y = p.y; v.piano = p; v.trasporto = p.vx; break; }
  }
  if (ent.soffitto) v.tagliato = true;
  const teloneAlto = () => input.tenuto('salto') || input.inBuffer('salto', tick(P.teloneAnticipo));                     // (i teloni: sotto)
  const teloneBasso = () => Math.sqrt(2 * P.gravita * Math.min(26.5, 0.5 * (v.y - v.apiceY)));                           // metà della caduta, al più 3/4 di salto
  if (v.aTerra && !eraATerra && suTrampolino(m, v)) {                // il mini trampolino della palestra: rimbalza sempre (tenendo il salto, più in alto)
    const alto = input.tenuto('salto');
    v.vy = -(alto ? P.salto * 1.25 : P.salto * 0.85); v.aTerra = false; v.tuffo = false; v.tagliato = !alto; v.dashAria = true; v.doppio = true; v.coyote = 0; v.inAriaT = 0;
    ev('rimbalzo', { x: v.x, y: v.y + 4 });
  } else if (v.aTerra && !eraATerra && !v.tuffo && m.teloniElastici && vyPrima > 140 && soloPiattaforma(m, v) && suTelone(m, v)
             && (teloneAlto() || teloneBasso() >= 90)) {
    // i teloni del mercato (livello 1): cadendoci sopra si rimbalza alto metà della caduta (al più 3/4 di un salto), e così i
    // rimbalzi si spengono (24, 12, 6 px, fermo: prima si rimbalzava per sempre, 26 px ogni volta); col salto (tenuto, premuto fino a 0,2 s prima, o fino a
    // 0,15 s dopo: sopra) il rimbalzo alto, sempre uguale (lasciare il salto non lo taglia: utente, 2026-12-01, "make it easier
    // to bounce higher when you jump"). Un passo giù no: ci si cammina sopra
    const alto = teloneAlto();
    if (alto) input.consuma('salto');
    v.vy = -(alto ? P.telone : teloneBasso()); v.aTerra = false; v.tagliato = true; v.dashAria = true; v.doppio = true; v.coyote = 0; v.inAriaT = 0;
    v.teloneT = alto ? 0 : P.teloneRitardo; v.teloneY = v.y;
    ev('rimbalzo', { x: v.x, y: v.y + 4 });
  } else if (v.aTerra && !eraATerra) {
    if (v.tuffo && ((soloPiattaforma(m, v) && suElastico(m, v)) || (v.piano && v.piano.elastico))) {   // teloni, chiome, tetti delle busetas: si rimbalza
      if (v.piano) v.trasporto = v.piano.vx;                        // (dal tetto che va, con la sua velocità)
      rimbalza(v, ev, input.tenuto('salto'));
    }
    else {
      const forza = v.tuffo ? 1 : Math.min(1, vyPrima / P.cadutaMax);
      ev('atterra', { x: v.x, y: v.y, forza });
      if (v.tuffo || vyPrima > P.cadutaMax * 0.6) v.atterraT = ANIMAZIONI.atterra.frames / ANIMAZIONI.atterra.fps;
      v.tuffo = false; v.dashAria = true;
    }
  }

  // ── pericoli: spine e vuoto riportano all'ultimo punto sicuro (come Hollow Knight), o all'inizio del tratto (livello 4)
  const corpo = { x0: v.x - v.w / 2 + 1, y0: v.y - v.h + 2, x1: v.x + v.w / 2 - 1, y1: v.y };
  if (v.graziaT <= 0 && toccaTipo(m, corpo.x0, corpo.y0, corpo.x1, corpo.y1, 3)) ferisci(v, 1, ev, true);
  else if (v.y > m.altezza + 120) ferisci(v, 1, ev, true);
  else if (v.aTerra) {
    const tratto = m.rientro && m.rientro(v);              // dentro un tratto (livello 4): si riparte dal suo inizio, sempre lo stesso
    if (tratto) { if (v.sicuro.x !== tratto.x || v.sicuro.y !== tratto.y) v.sicuro = { x: tratto.x, y: tratto.y }; }   // (un oggetto nuovo solo quando cambia: entita/sbriciola.js guarda quando cambia)
    else if (!v.piano && !toccaTipo(m, v.x - 8, v.y - v.h - 3, v.x + 8, v.y + 2, 3) && !vicinoAlBordo(m, v) && !(m.letale && m.letale(v))) v.sicuro = { x: v.x, y: v.y };   // (sui veicoli no: si muovono)
  }

  // ── scie del dash
  for (const s of v.scie) s.vita -= dt;
  v.scie = v.scie.filter((s) => s.vita > 0);

  scegliAnimazione(v, dt);
}

/* sotto i piedi c'è qualcosa di morbido (un telone, una chioma)? */
function suElastico(m, v) {
  const cy = Math.floor((v.y + 0.5) / T);
  const x0 = Math.floor((v.x - v.w / 2 + 0.01) / T), x1 = Math.floor((v.x + v.w / 2 - 0.01) / T);
  for (let cx = x0; cx <= x1; cx++) if (m.tipo(cx, cy) === 2 && m.elastico && m.elastico(cx, cy)) return true;
  return false;
}
function suTelone(m, v) {
  const cy = Math.floor((v.y + 0.5) / T), x0 = Math.floor((v.x - v.w / 2 + 0.01) / T), x1 = Math.floor((v.x + v.w / 2 - 0.01) / T);
  for (let cx = x0; cx <= x1; cx++) if (m.codice && m.codice(cx, cy) === 't') return true;
  return false;
}
function suTrampolino(m, v) {
  const cy = Math.floor((v.y + 0.5) / T), x0 = Math.floor((v.x - v.w / 2 + 0.01) / T), x1 = Math.floor((v.x + v.w / 2 - 0.01) / T);
  for (let cx = x0; cx <= x1; cx++) if (m.codice && m.codice(cx, cy) === 'm') return true;
  return false;
}
function soloPiattaforma(m, v) {
  const cy = Math.floor((v.y + 0.5) / T);
  const x0 = Math.floor((v.x - v.w / 2 + 0.01) / T), x1 = Math.floor((v.x + v.w / 2 - 0.01) / T);
  let piatt = false;
  for (let cx = x0; cx <= x1; cx++) { const t = m.tipo(cx, cy); if (t === 1 || (m.codice && m.codice(cx, cy) === 'q')) return false; if (t === 2) piatt = true; }   // la botola: non ci si lascia cadere
  return piatt;
}
function vicinoAlBordo(m, v) {
  const cy = Math.floor((v.y + 0.5) / T);
  return m.tipo(Math.floor((v.x - 4) / T), cy) === 0 || m.tipo(Math.floor((v.x + 4) / T), cy) === 0;
}

/* ── AZIONE ──────────────────────────────────────────────────────────
   Il tuffo è il salto premuto in aria. Ogni oggetto ha il suo tasto: Q / 1 lancia un'arepa,
   E / 2 il flash del telefono (sul pad X e Y). Resta anche il vecchio tasto unico X: arepa, ↑ + X flash. */
/* c'è terra (o una piattaforma) appena sotto i piedi? quanto "appena" dipende da quanto veloce si cade */
function terraVicina(m, v) {
  // quanto si cade nel tempo del buffer del salto, gravità compresa (più un filo di margine)
  const b = P.bufferSalto, margine = Math.min(P.cadutaMax * b, Math.max(0, v.vy) * b + 0.5 * P.gravitaCaduta * b * b) + 3;
  const x0 = Math.floor((v.x - v.w / 2 + 0.01) / T), x1 = Math.floor((v.x + v.w / 2 - 0.01) / T);
  if ((m.piani || []).some((p) => p.y >= v.y + 1 && p.y <= v.y + margine && v.x + v.w / 2 > p.x0 && v.x - v.w / 2 < p.x1)) return true;
  for (let y = v.y + 1; y <= v.y + margine; y += 1) {
    const cy = Math.floor(y / T);
    for (let cx = x0; cx <= x1; cx++) { const t = m.tipo(cx, cy); if (t === 1 || t === 2) return true; }
  }
  return false;
}
function tuffa(v, ev) {
  v.tuffo = true; v.vy = Math.max(v.vy, P.tuffoVel); v.vx *= 0.4; v.sulMuro = false; v.giroDoppio = 0;   // (il tuffo interrompe la capriola del doppio salto)
  ev('tuffo', { x: v.x, y: v.y });
}
function aggiornaAzione(v, input, dt, ev, asse) {
  const a = v.azione;
  if (a) {
    a.t += dt;
    const f = a.t / a.durata;
    if (!a.fatto && f >= a.rilascio) { a.fatto = true; ev(a.nome, { x: v.x + a.dir * 4, y: v.y - 14, dir: a.dir }); }
    if (f >= 1) v.azione = null;
  }
  if (v.dashT > 0 || v.azione) return;
  const finestra = tick(0.15);
  let nome;
  if (input.inBuffer('arepa', finestra)) { input.consuma('arepa'); nome = 'lancia'; }
  else if (input.inBuffer('flash', finestra)) { input.consuma('flash'); nome = 'flash'; }
  else if (input.inBuffer('colpo', finestra)) {                     // il vecchio tasto unico
    input.consuma('colpo');
    nome = input.tenuto('su') || !v.trovati.arepa ? 'flash' : 'lancia';
  } else return;
  const ogg = nome === 'lancia' ? 'arepa' : 'flash';
  if (!v.trovati[ogg] || v.attesa[ogg] > 0) { ev('vuoto', {}); return; }      // non ancora trovato, o non ancora pronto
  v.attesa[ogg] = ogg === 'arepa' ? P.attesaArepa : P.attesaFlash;
  if (asse && !v.sulMuro) v.dir = asse;
  const anim = ANIMAZIONI[nome];
  v.azione = { nome, t: 0, durata: durata(nome), rilascio: anim.rilascio, fatto: false, dir: v.dir };
  v.giroDoppio = 0;                                                   // (un lancio interrompe la capriola del doppio salto: si vede il gesto)
}

/* Il tuffo ha preso qualcosa di elastico (una testa, un tetto): rimbalzo che ricarica il dash.
   forte = il salto è ancora tenuto: si rimbalza alto come un salto (e lasciandolo si taglia, come un salto) */
export function rimbalza(v, ev, forte = false) {
  v.vy = -(forte ? P.salto : P.pogo); v.aTerra = false; v.tuffo = false; v.tagliato = !forte; v.dashAria = true; v.doppio = true; v.coyote = 0; v.inAriaT = 0;
  ev('rimbalzo', { x: v.x, y: v.y + 4 });
}

function dentroGrata(m, v) {
  const x0 = Math.floor((v.x - v.w / 2) / T), x1 = Math.floor((v.x + v.w / 2 - 0.01) / T), y0 = Math.floor((v.y - v.h) / T), y1 = Math.floor((v.y - 0.01) / T);
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) if (m.grezzo(cx, cy) === 4) return true;
  return false;
}
/* I piedi del tuffo (per rimbalzare sulle teste): null se Vito non si sta tuffando */
export function areaTuffo(v) {
  return v.tuffo && v.vy > 0 ? { x0: v.x - 4, x1: v.x + 4, y0: v.y - 2, y1: v.y + 3 } : null;
}

/* danno: da = x di chi colpisce (per spingere Vito dalla parte giusta); i pericoli riportano al punto sicuro */
export function ferisci(v, danno, ev, pericolo = false, da = null) {
  if (!pericolo && (v.invuln > 0 || v.feritoT > 0)) return;
  v.vita -= danno; v.feritoT = P.invulnColpito; v.invuln = Math.max(v.invuln, P.invulnColpito);
  v.azione = null; v.tuffo = false; v.dashT = 0; v.sulMuro = false; v.bloccoX = 0; v.coyote = 0; v.attraversa = -1;
  v.rotolaT = 0; v.h = 17; v.accovacciato = false; v.giroDoppio = 0;
  ev('ferito', { x: v.x, y: v.y - 20, pericolo });
  if (v.vita <= 0) {                                       // per ora si riparte dall'inizio; poi sarà l'ultima canna
    v.vita = v.vitaMax; v.x = v.partenza.x; v.y = v.partenza.y; v.vx = 0; v.vy = 0; v.sicuro = { ...v.partenza };
    ev('morto', {}); return;
  }
  if (pericolo) { v.x = v.sicuro.x; v.y = v.sicuro.y; v.vx = 0; v.vy = 0; v.graziaT = 0.4; }
  else { const verso = da === null ? -v.dir : Math.sign(v.x - da) || -v.dir; v.vx = verso * 52; v.vy = -90; v.tagliato = true; }
}

/* ── ANIMAZIONE ──────────────────────────────────────────────────── */
export function scegliAnimazione(v, dt) {
  let nome;
  if (v.rotolaT > 0) nome = 'rotola';
  else if (v.dashT > 0) nome = 'dash';
  else if (v.azione) nome = v.azione.nome;
  else if (v.tuffo) nome = 'tuffo';
  else if (v.accovacciato && v.aTerra) nome = 'accovacciato';
  else if (!v.aTerra) nome = v.vy < -36 ? 'salita' : v.vy < 42 ? 'apice' : 'caduta';
  else if (v.atterraT > 0 && Math.abs(v.vx) < 26) nome = 'atterra';
  else nome = Math.abs(v.vx) > 10 ? 'corsa' : 'fermo';
  if (nome !== v.anim) { v.anim = nome; v.animT = 0; }
  const a = ANIMAZIONI[nome];
  if (v.azione) v.frame = Math.min(a.frames - 1, Math.round((v.azione.t / v.azione.durata) * (a.frames - 1)));   // il frame i è cotto a t = i/(n-1)
  else if (nome === 'atterra') v.frame = Math.min(a.frames - 1, Math.floor(v.animT += dt * a.fps));
  else {
    const vel = nome === 'corsa' ? Math.max(0.6, Math.abs(v.vx) / P.corsa) : 1;
    v.animT += dt * a.fps * vel;
    v.frame = Math.floor(v.animT) % a.frames;
  }
}
