/* ════════════════════════════════════════════════════════════════
   I PERSONAGGI NASCOSTI: gente che si incontra solo esplorando, e che fa qualcosa per Vito.
     tintero  in cima al cavalcavia della rampa: vuole tre foto di uccelli (fatte col flash della macchinetta); con le
              tre foto, un tinto → la vita piena, e per 8 s si corre più veloci
     abuela   sul balconcino dietro la seconda casa di Calle 85: le arepas (se non le si ha) o un buñuelo
     perro    al parquecito, accanto alla panchina: dorme; arrivando si sveglia, scodinzola seduto e abbaia contento
              (un incontro: resta lì)
   Livello 2:
     sastre    il sarto degli arreglos al paradero: la prima volta si presenta e chiede un'arepa (un colloquio che ferma
               Vito); con due arepas (lanciate: le prende al volo o da terra lì accanto) un altro colloquio, e stringe a
               Vito la giacca di jeans nera → il dash-ombra
     pauli     la padrona del Wellness center: chiama; il lancio sui tetti e il circuito li fa gioco.js (↑ davanti a lei)
     radio     il signore del vicolo con la radio: ascolta la partita, e ogni tanto il gol
     empanadas la venditrice sul marciapiede della palestra: chiama e dà un'empanada (+1 vita, una volta) solo a Vito
               ferito; a vita piena sta zitta (non offre quel che non serve)
   Livello 4:
     silletera la silletera anziana di Santa Elena, davanti alla casa dei silleteros: chiama; arrivandole vicino un
               colloquio (gioco.js: parla) e regala a Vito le alpargatas → il doppio salto (daiAlpargatas)
   creaPersonaggio(o) → Entita;  aggiornaPersonaggio(p, g, dt)  con g = { vito, mondo, uccelli, avvisa, fluttua (+n sopra Vito), nuovo (la casella nuova nell'HUD), suona, stanzaDi, STANZE, giacca, tastoDash }
════════════════════════════════════════════════════════════════ */
import { Entita } from './entita.js';
import { muovi } from '../motore/mondo.js';
import { D } from '../motore/lingua.js';

/* quel che dicono: D(italiano, spagnolo) (motore/lingua.js; si risolve quando si disegna la nuvoletta). In spagnolo
   parlano paisa; in italiano la traduzione, coi nomi delle cose di là (tintico, arepita, mazamorra) */
export const BATTUTE = {
  tintero: { chiama: D('UN TINTICO! MI FA TRE FOTINE\nDI UCCELLI, FIGLIOLO?', 'TINTICO! ME TOMA TRES FOTICOS\nDE PAJAROS MIJO?'),
             fa: D("CHE BELLEZZA! UN TINTICO:\nCORRERA' COME UN FULMINE", 'QUE BELLEZA! TOME SU TINTICO:\nVA A CORRER COMO UN TIRO'), dopo: D('CHE LE VADA BENE', 'QUE LE VAYA BIEN'),
             manca: (n) => D(`NE HA FATTE ${n} SU TRE\nFORZA, CONTINUI`, `LLEVA ${n} DE TRES MIJO\nSIGA PUES`),
             // senza la macchinetta: un accenno, non la strada (è sulla banchina sotto il ponte, dove suona la papayera)
             senza: [D('E LA MACCHINETTA, NIENTE?', 'Y CAMARITA NO TIENE?'), D("A UN TURISTA NE E' CADUTA UNA\nLAGGIU, VERSO IL FIUME...", 'A UN TURISTA SE LE CAYO UNA\nALLA ABAJO POR EL RIO...'),
                     D('...DOVE SUONANO LA PAPAYERA\nDI DICEMBRE. CHE ROBA', '...DONDE TOCAN LA PAPAYERA\nDE DICIEMBRE. QUE COSA')] },
  abuela: { chiama: D('AY, FIGLIOLO MIO...', 'AY MIJITO...'), fa: D("MANGI QUALCOSA,\nE' TROPPO MAGRO", 'COMA ALGO QUE ESTA MUY FLACO'),
            faArepe: D('TENGA, AREPITAS: LE TIRI\nAI LOQUITOS, SI DISTRAGGONO', 'TOME AREPITAS: SE LAS TIRA\nA LOS LOQUITOS Y SE DISTRAEN'), dopo: D('SI RIGUARDI, FIGLIOLO', 'CUIDESE MIJO'),
            // la GoGoldBar che tiene da parte per Vito (gioco.js, il regalo dopo il suo di sempre)
            oro: D("E QUESTA LA TENEVO\nDA PARTE PER LEI, FIGLIOLO", 'Y ESTO SE LO TENIA\nGUARDADO, MIJO') },
  sastre: { chiama: D("CIAO! MI DA UN'AREPITA,\nFIGLIOLO?", 'HOLA! TIENE UNA AREPITA MIJO?'), grazie: D("GRAZIE FIGLIOLO!\nE UN'ALTRA?", 'GRACIAS MIJO! Y OTRA?'),
            dopo: D('LE STA A PENNELLO', 'LE QUEDO DE MAQUINA'),
            // i due colloqui che non si saltano (gioco.js: parla): la prima volta che Vito gli arriva vicino, e con la seconda arepa
            // (subito l'arepa, senza chiacchiere; Vito nei colloqui non risponde: parla solo l'altro)
            saluto: [{ testo: D("CIAO FIGLIOLO! MI DA\nUN'AREPITA?", 'HOLA MIJO! ME REGALA\nUNA AREPITA?') },
                     { testo: D('SE ME NE REGALA DUE, HO\nUNA SORPRESINA PER LEI', 'SI ME REGALA DOS, LE TENGO\nUNA SORPRESITA') }],
            senzaArepe: { testo: D("ALLA GRIGLIA DELL'ALTRA\nFERMATA FANNO LE AREPAS", 'EN EL ASADOR DEL OTRO\nPARADERO HAY AREPAS') },
            giacca: [{ testo: D('CHE BUONA! GRAZIE FIGLIOLO', 'QUE RICO! GRACIAS MIJO') },
                     { testo: D("TENGA QUESTA GIACCHETTA,\nL'HO CUCITA IO", 'TOME ESTA CHAQUETICA,\nLA COSI YO MISMO'), fa: 'giacca' },
                     { testo: D('NERA NERA, COSI\nNON LA VEDE NESSUNO', 'NEGRITA, PA QUE\nNO LO VEAN') },
                     { testo: D("CON QUESTA PASSA LE GRATE\nCOME UN'OMBRA", 'CON ESTA PASA LAS REJAS\nCOMO UNA SOMBRA') }] },
  empanadas: { chiama: D('EMPANADAS CALDE CALDE!', 'EMPANADAS CALIENTICAS!'), fa: D("TENGA, CON L'AJICITO", 'TOME MIJO, CON AJICITO'), dopo: D('BUON APPETITO', 'QUE LE APROVECHE') },
  pauli: { chiama: [D('EHI! TI LANCIO SUL TETTO?', 'QUIUBO PUES! LO TIRO AL TECHO?'), D('O FAI IL MIO CIRCUITO, SECCO', 'O HAGA MI CIRCUITO, FLACO')],
           dopo: [D("QUESTO E' MUSCOLO!", 'ESO ES MUSCULO!'), D('TORNA QUANDO VUOI', 'VUELVA CUANDO QUIERA')] },
  silletera: { chiama: D('AY FIGLIOLO, VENGA, VENGA', 'AY MIJO, VENGA PUES'), dopo: D('VADA CON DIO, FIGLIOLO', 'VAYA CON DIOS MIJO'),
               // il colloquio che non si salta (gioco.js), la prima volta che Vito le arriva vicino: alla terza riga le alpargatas
               dono: [{ testo: D('DOVE VA COSI DI FRETTA,\nFIGLIOLO?', 'PA DONDE VA TAN AFANADO,\nMIJO?') },
                      { testo: D("FINO ALL'AEROPORTO? A PIEDI?\nSU PER LA MONTAGNA?", 'HASTA EL AEROPUERTO? A PIE?\nLOMA ARRIBA?') },
                      { testo: D('TENGA QUESTE ALPARGATAS,\nLEGGERE COME I FIORI', 'TOME ESTAS ALPARGATICAS,\nLIVIANITAS COMO LAS FLORES'), fa: 'alpargatas' },
                      { testo: D('CON QUESTE LA SALITA\nSI FA A SALTI', 'CON ESTAS LA LOMA\nSE SUBE A BRINCOS') }] },
  radio: { chiama: [D('ATTACCA IL VERDE...', 'ATACA EL VERDE...'), D('VA SULLA DESTRA...', 'VA POR LA DERECHA...'), D('CROSS IN AREA...', 'CENTRO AL AREA...')],
           gol: D('GOOOOOL DEL VERDE!', 'GOOOOOL DEL VERDE!') },
};

export function creaPersonaggio(o) {
  if (o.tipo === 'perro') return new Entita({ ...o, w: 10, h: 8, alto: 12, vx: 0, vy: 0, dir: -1, aTerra: false, muro: 0, soffitto: false, attraversa: -1,
                                              stato: 'dorme', trovato: false, abbaiaT: 0, voce: null, lontanoT: 0, anim: 0 });
  if (o.tipo === 'pauli') return new Entita({ ...o, w: 20, h: 28, alto: 32, fa: 0, voce: null, dir: -1, posa: null, battuta: 0, davanti: false });
  if (o.tipo === 'radio') return new Entita({ ...o, w: 12, h: 18, alto: 22, fa: 0, voce: null, dir: -1, battuta: 0, golT: 3 });
  return new Entita({ ...o, w: 10, h: 20, alto: 30, dato: false, fa: 0, voce: null, dir: -1 });
}

/* un'arepa arriva al sarto (presa al volo, o da terra lì accanto): alla seconda è pronto a dare la giacca, che dà a voce
   (gioco.js apre il colloquio appena Vito tocca terra, e alla riga giusta chiama daiGiacca) */
export function riceviArepa(p, g) {
  if (p.tipo !== 'sastre' || p.dato || p.pronto) return false;
  p.arepe = (p.arepe || 0) + 1; p.fa = 0.8; g.suona('mangia');
  if (p.arepe < 2) { p.voce = { testo: BATTUTE.sastre.grazie, t: 2 }; p.zittoT = 3; return true; }
  p.pronto = true; p.voce = null; p.fa = 1.6;
  return true;
}
/* la giacca nera di jeans: il dash-ombra */
export function daiGiacca(p, g) {
  p.dato = true; p.pronto = false; p.fa = 1.6;
  g.vito.poteri.dash = true; g.giacca(); g.suona('raccogli');
}
/* le alpargatas della silletera: il doppio salto */
export function daiAlpargatas(p, g) {
  p.dato = true; p.fa = 1.6;
  g.vito.poteri.doppio = true; g.suona('raccogli');
}
/* il buñuelo dell'abuela (se le arepas le ha già) si dà una volta sola: con la vita piena si tiene per quando serve
   (intanto chiama e basta). L'empanada: più sotto (a vita piena la venditrice sta zitta) */
const regaloInutile = (p, v) => v.vita >= v.vitaMax && p.tipo === 'abuela' && v.trovati.arepa;
export function aggiornaPersonaggio(p, g, dt) {
  const v = g.vito;
  if (p.voce && (p.voce.t -= dt) <= 0) { p.voce = p.voce.poi ? { testo: p.voce.poi, t: 1.6, dono: p.voce.dono } : null; p.zittoT = 4 + Math.random() * 3; }   // dopo aver parlato sta un po' zitto (o dice la riga dopo)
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
  if (p.tipo === 'silletera') {                                       // chiama finché non ha dato le alpargatas, poi saluta (il colloquio lo fa gioco.js)
    if (!p.voce && vicino && !g.zitti && !(p.zittoT > 0)) { p.voce = { testo: p.dato ? BATTUTE.silletera.dopo : BATTUTE.silletera.chiama, t: 1.8 }; p.zittoT = 3; }
    return;
  }
  if (p.tipo === 'empanadas') {                                       // parla solo se ha qualcosa per Vito: a vita piena sta zitta (niente offerte che non servono)
    const piena = v.vita >= v.vitaMax;
    if (p.voce && !p.voce.dono && (piena || p.dato)) p.voce = null;   // (se intanto la vita torna piena, smette di chiamare)
    if (!p.dato && !piena && tocca) {                                 // l'empanada: +1 vita, una volta; poi buon appetito, e basta
      p.dato = true; p.fa = 1.2; p.voce = { testo: BATTUTE.empanadas.fa, t: 2.4, dono: true, poi: BATTUTE.empanadas.dopo };
      if (!v.trovati.empanada) { v.trovati.empanada = true; v.vita += 1; g.fluttua(1); }
      g.suona('mangia');
    } else if (!p.dato && !piena && !p.voce && vicino && !g.zitti && !(p.zittoT > 0)) p.voce = { testo: BATTUTE.empanadas.chiama, t: 1.5 };
    return;
  }
  if (p.pronto) return;                                                // il sarto aspetta Vito per la giacca (il colloquio)
  if (!p.dato && tocca && p.tipo === 'tintero' && (v.trovati.foto || 0) < 3) {   // il tintero vuole prima le tre foto
    v.trovati.fotoChieste = true;
    if (!p.voce || p.voce.manca === undefined) {
      const S = BATTUTE.tintero.senza;
      p.voce = { testo: v.trovati.flash ? BATTUTE.tintero.manca(v.trovati.foto || 0) : S[(p.accenno = ((p.accenno ?? -1) + 1) % S.length)], t: 2.6, manca: true };
    }
  } else if (!p.dato && tocca && p.tipo !== 'sastre' && !regaloInutile(p, v)) {   // il sarto non regala niente toccandolo: vuole due arepas
    p.dato = true; p.fa = 1.2; p.voce = { testo: BATTUTE[p.tipo].fa, t: 2.6 };
    if (p.tipo === 'tintero') { const n = v.vitaMax - v.vita; v.vita = v.vitaMax; v.caffe = 8; g.suona('mangia'); if (n > 0) g.fluttua(n); }
    if (p.tipo === 'abuela') {
      if (!v.trovati.arepa) { v.trovati.arepa = true; v.attesa.arepa = 0; p.voce = { testo: BATTUTE.abuela.faArepe, t: 3.6 }; g.scopri('arepa'); }
      else { v.vita += 1; g.fluttua(1); }
      g.suona('mangia');
    }
  } else if (!p.voce && vicino && !g.zitti && !(p.zittoT > 0)) {   // zitti mentre Vito pensa ad alta voce
    if (p.tipo === 'tintero' && !p.dato && !v.trovati.flash && p.chiesto) {                     // dopo la domanda, l'accenno: dove sarà mai una camarita
      const S = BATTUTE.tintero.senza; p.voce = { testo: S[(p.accenno = ((p.accenno ?? -1) + 1) % S.length)], t: 2.6 };
      if (p.accenno === S.length - 1) p.chiesto = false;                                        // finito l'accenno, di nuovo la domanda
    } else {
      p.voce = { testo: p.dato ? BATTUTE[p.tipo].dopo : BATTUTE[p.tipo].chiama, t: p.tipo === 'tintero' ? 2.2 : 1.5 };
      if (p.tipo === 'tintero') { p.chiesto = true; if (!p.dato) v.trovati.fotoChieste = true; }   // da ora le foto di uccelli contano
    }
  }
}
