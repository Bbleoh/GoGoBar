/* ════════════════════════════════════════════════════════════════
   I PERSONAGGI NASCOSTI: gente che si incontra solo esplorando, e che fa qualcosa per Vito.
     tintero  in cima al cavalcavia della rampa: un tinto → la vita piena, e per 8 s si corre più veloci
     abuela   sul balconcino dietro la seconda casa di Calle 85: le arepas (se non le si ha) o un buñuelo
     perro    al parquecito, accanto alla panchina: dorme; arrivando si sveglia, scodinzola seduto e abbaia contento
              (un incontro: resta lì)
   creaPersonaggio(o) → Entita;  aggiornaPersonaggio(p, g, dt)  con g = { vito, mondo, uccelli, avvisa, suona, stanzaDi, STANZE }
════════════════════════════════════════════════════════════════ */
import { Entita } from './entita.js';
import { muovi } from '../motore/mondo.js';

export const BATTUTE = {
  tintero: { chiama: 'TINTICO! TINTICO!', fa: 'PA QUE SE DESPIERTE MIJO', dopo: 'QUE LE VAYA BIEN' },
  abuela: { chiama: 'AY MIJITO...', fa: 'COMA ALGO QUE ESTA MUY FLACO', dopo: 'CUIDESE MIJO' },
};

export function creaPersonaggio(o) {
  if (o.tipo === 'perro') return new Entita({ ...o, w: 10, h: 8, alto: 12, vx: 0, vy: 0, dir: -1, aTerra: false, muro: 0, soffitto: false, attraversa: -1,
                                              stato: 'dorme', trovato: false, abbaiaT: 0, voce: null, lontanoT: 0, anim: 0 });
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
  if (!p.dato && tocca) {
    p.dato = true; p.fa = 1.2; p.voce = { testo: BATTUTE[p.tipo].fa, t: 2.6 };
    if (p.tipo === 'tintero') { v.vita = v.vitaMax; v.caffe = 8; g.suona('mangia'); g.avvisa('TINTO: VITA PIENA, E PIU VELOCE', 3.5); }
    if (p.tipo === 'abuela') {
      if (!v.trovati.arepa) { v.trovati.arepa = true; v.attesa.arepa = 0; g.avvisa(`AREPAS: ${g.tastoArepa} PER LANCIARLE`, 4); }
      else { v.vita = Math.min(v.vitaMax, v.vita + 1); g.avvisa('UN BUNUELO: +1 VITA', 3); }
      g.suona('mangia');
    }
  } else if (!p.voce && vicino && !g.zitti && !(p.zittoT > 0)) p.voce = { testo: p.dato ? BATTUTE[p.tipo].dopo : BATTUTE[p.tipo].chiama, t: 1.5 };   // zitti mentre Vito pensa ad alta voce
}
