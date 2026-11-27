/* ════════════════════════════════════════════════════════════════
   I PERSONAGGI NASCOSTI: gente che si incontra solo esplorando, e che fa qualcosa per Vito.
     tintero  in cima al cavalcavia della rampa: un tinto → la vita piena, e per 8 s si corre più veloci
     abuela   sul balconcino dietro la seconda casa di Calle 85: le arepas (se non le si ha) o un buñuelo
     perro    al parquecito, accanto alla panchina: dorme; arrivando si sveglia, scodinzola seduto e abbaia contento
              (un incontro: resta lì)
   Livello 2:
     sastre    il sarto del laboratorio: stringe a Vito la giacca di jeans nera → il dash-ombra
     pauli     la padrona del Wellness center: chiama; il lancio sui tetti e il circuito li fa gioco.js (↑ davanti a lei)
     radio     il signore del vicolo con la radio: ascolta la partita, e ogni tanto il gol
     empanadas la venditrice sul tetto del chiosco: un'empanada, +1 vita (una volta)
   creaPersonaggio(o) → Entita;  aggiornaPersonaggio(p, g, dt)  con g = { vito, mondo, uccelli, avvisa, suona, stanzaDi, STANZE, giacca, tastoDash }
════════════════════════════════════════════════════════════════ */
import { Entita } from './entita.js';
import { muovi } from '../motore/mondo.js';

export const BATTUTE = {
  tintero: { chiama: 'TINTICO! TINTICO!', fa: 'PA QUE SE DESPIERTE MIJO', dopo: 'QUE LE VAYA BIEN' },
  abuela: { chiama: 'AY MIJITO...', fa: 'COMA ALGO QUE ESTA MUY FLACO', dopo: 'CUIDESE MIJO' },
  sastre: { chiama: 'MUCHACHO! VENGA UN MOMENTICO', fa: 'MIDASE ESTA... DE NEGRO\nNO LO VE NADIE', dopo: 'LE QUEDO DE MAQUINA' },
  empanadas: { chiama: 'EMPANADAS CALIENTICAS!', fa: 'TOME MIJO, CON AJICITO', dopo: 'QUE LE APROVECHE' },
  pauli: { chiama: ['QUIUBO PUES! LO TIRO AL TECHO?', 'O HAGA MI CIRCUITO, FLACO'], dopo: ['ESO ES MUSCULO!', 'VUELVA CUANDO QUIERA'] },
  radio: { chiama: ['ATACA EL VERDE...', 'VA POR LA DERECHA...', 'CENTRO AL AREA...'], gol: 'GOOOOOL DEL VERDE!' },
};

export function creaPersonaggio(o) {
  if (o.tipo === 'perro') return new Entita({ ...o, w: 10, h: 8, alto: 12, vx: 0, vy: 0, dir: -1, aTerra: false, muro: 0, soffitto: false, attraversa: -1,
                                              stato: 'dorme', trovato: false, abbaiaT: 0, voce: null, lontanoT: 0, anim: 0 });
  if (o.tipo === 'pauli') return new Entita({ ...o, w: 20, h: 28, alto: 32, fa: 0, voce: null, dir: -1, posa: null, battuta: 0, davanti: false });
  if (o.tipo === 'radio') return new Entita({ ...o, w: 12, h: 18, alto: 22, fa: 0, voce: null, dir: -1, battuta: 0, golT: 3 });
  return new Entita({ ...o, w: 10, h: 20, alto: 30, dato: false, fa: 0, voce: null, dir: -1 });
}

export function aggiornaPersonaggio(p, g, dt) {
  const v = g.vito;
  if (p.voce && (p.voce.t -= dt) <= 0) { p.voce = null; p.zittoT = 4 + Math.random() * 3; }   // dopo aver parlato sta un po' zitto
  if (p.zittoT > 0) p.zittoT -= dt;
  if (p.tipo === 'perro') {
    if (p.abbaiaT > 0) p.abbaiaT -= dt;
    p.vy = Math.min(p.vy + 1300 * dt, 260); muovi(g.mondo, p, 0, p.vy * dt);
    const vicino = Math.abs(v.x - p.x) < 28 && Math.abs(v.y - p.y) < 16;
    if (p.stato === 'dorme' && vicino) { p.stato = 'sveglio'; p.trovato = true; p.voce = { testo: 'GUAU!', t: 1.2 }; p.abbaiaT = 0.4; g.suona('abbaia'); }
    if (p.stato === 'sveglio') {                                       // seduto, scodinzola, guarda Vito; ogni tanto abbaia contento
      p.anim += dt * 6; p.dir = Math.sign(v.x - p.x) || p.dir;
      p.prossimoAbbaio = (p.prossimoAbbaio ?? 4) - dt;
      if (vicino && p.prossimoAbbaio <= 0 && !g.zitti) { p.voce = { testo: 'GUAU!', t: 0.8 }; p.abbaiaT = 0.4; g.suona('abbaia'); p.prossimoAbbaio = 5 + Math.random() * 4; }
    }
    return;
  }
  // il tintero e l'abuela: chiamano quando Vito è vicino; toccandoli fanno il loro regalo (una volta)
  const vicino = Math.abs(v.x - p.x) < 90 && Math.abs(v.y - p.y) < 40, tocca = Math.abs(v.x - p.x) < 14 && Math.abs(v.y - p.y) < 8;
  if (p.fa > 0) p.fa -= dt;
  if (p.tipo === 'pauli') {                                            // chiama, a frasi alterne (il resto lo fa gioco.js)
    const B = BATTUTE.pauli, frasi = g.batido ? B.dopo : B.chiama;
    if (!p.voce && vicino && !g.zitti && !(p.zittoT > 0) && !p.posa) { p.voce = { testo: frasi[p.battuta++ % frasi.length], t: 1.8 }; p.zittoT = 2.5; }
    return;
  }
  if (p.tipo === 'radio') {                                            // la partita alla radio: ogni tanto, il gol
    const vicinoR = Math.abs(v.x - p.x) < 150 && Math.abs(v.y - p.y) < 50;
    if (vicinoR && !g.zitti) {
      p.golT -= dt;
      if (p.golT <= 0) { p.golT = 9 + Math.random() * 5; p.fa = 2; p.voce = { testo: BATTUTE.radio.gol, t: 2 }; p.zittoT = 2.5; g.suona('gol'); }
      else if (!p.voce && !(p.zittoT > 0)) { p.voce = { testo: BATTUTE.radio.chiama[p.battuta++ % 3], t: 1.6 }; p.zittoT = 2.2; }
    }
    return;
  }
  if (!p.dato && tocca) {
    p.dato = true; p.fa = 1.2; p.voce = { testo: BATTUTE[p.tipo].fa, t: 2.6 };
    if (p.tipo === 'tintero') { v.vita = v.vitaMax; v.caffe = 8; g.suona('mangia'); g.avvisa('TINTO: VITA PIENA, E PIU VELOCE', 3.5); }
    if (p.tipo === 'abuela') {
      if (!v.trovati.arepa) { v.trovati.arepa = true; v.attesa.arepa = 0; g.avvisa(`AREPAS: ${g.tastoArepa} PER LANCIARLE`, 4); }
      else { v.vita = Math.min(v.vitaMax, v.vita + 1); g.avvisa('UN BUNUELO: +1 VITA', 3); }
      g.suona('mangia');
    }
    if (p.tipo === 'sastre') {                                         // la giacca nera: il dash-ombra
      v.poteri.dash = true; g.giacca();
      g.avvisa(`DASH-OMBRA (${g.tastoDash}): PASSA LE GRATE`, 5); g.suona('raccogli');
    }
    if (p.tipo === 'empanadas') {
      if (!v.trovati.empanada) { v.trovati.empanada = true; v.vita = Math.min(v.vitaMax, v.vita + 1); g.avvisa('EMPANADA: +1 VITA', 3); }
      g.suona('mangia');
    }
  } else if (!p.voce && vicino && !g.zitti && !(p.zittoT > 0)) p.voce = { testo: p.dato ? BATTUTE[p.tipo].dopo : BATTUTE[p.tipo].chiama, t: 1.5 };   // zitti mentre Vito pensa ad alta voce
}
