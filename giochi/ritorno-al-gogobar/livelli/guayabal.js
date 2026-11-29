/* ════════════════════════════════════════════════════════════════
   LIVELLO 3 · La Avenida Guayabal, in moto (il piano approvato: livelli/guayabal.md).
   Mezzogiorno, sole forte, niente uccelli. Dal Parque de las Chimeneas Vito va a piedi al parqueadero dove ha lasciato
   la sua GN 125 rossa; ↑ per salire. Nel parqueadero vuoto il tutorial, un comando alla volta (entita/moto.js); poi la
   talanquera si apre sull'avenida, la camioneta di Migración lo vede e lo insegue fino alla fine del livello.
   Il mondo a tile è solo il parqueadero (lì si cammina): l'avenida è una fascia lunga senza tile, fatta di stanze
   "virtuali" una dopo l'altra (una per sezione, per le GoGoldBar e il tempo che fa), dipinta a pezzi da arte/guayabal.js.
   In moto non ci sono passaggi di stanza: la camera scorre su tutta la fascia.
   Le corsie: la 0 (la più lontana, quella dove si cammina) per terra a y = 120, poi 131 e 142; la ciclovia (3) a 154.
   La moto va a 420 px/s in quinta (1 s = 420 px): le sezioni sono lunghe, e tutto quello che va schivato si annuncia
   prima (le buche e i tombini sul bordo destro, i reductores coi cartelli e le righe bianche, le macchine con le luci).
   Le sezioni si aggiungono in SEZIONI, una dopo l'altra (ognuna da dove finisce quella prima); l'arrivo è in fondo
   all'ultima.
     ostacoli  [tipo, dx, corsia, w?]   hueco (la buca: sbanda e rallenta), tombino (aperto: si cade), parche (il rattoppo:
               niente), cono (salta via: rallenta), conos (la fila di coni: si cade), rampa (si vola)
     reductores [[dx, calle]]   el reductor gigante di traverso su tutte le corsie all'incrocio con la calle (le strisce
               pedonali subito dopo, il semaforo, i cartelli REDUCTOR DE VELOCIDAD e PELIGRO prima, le righe bianche)
     traffico  { specie, dx, corsia, vel, colore?, fa? }   compare quando Vito arriva a dx - 420 (fuori dallo schermo a
               destra), e va alla sua velocità; vel 0 = fermo (un camion che scarica); fa: un comportamento telegrafato
               (entita/moto.js, COMPORTAMENTI): passeggero { dx } il taxi che inchioda per un cliente; inchioda la macchina
               che inchioda di colpo quando Vito le arriva dietro (gli stop che lampeggiano prima); e daDietro: quella che
               parte quando Vito passa da dx, dietro di lui nella sua corsia, a tutta (corsia e x non contano)
     loma      { dx, alto, piano }   la strada sale a 45° di alto px, resta su per piano px, riscende a 45° (tutte le
               corsie insieme); in salita si rallenta, in cima il panorama, dalla cresta chi va forte vola
     riprese   [dx]   dove si riparte dopo una caduta (l'ultima passata); i musicanti sono le riprese grosse
     ciclovia  [[da, a]]   dove c'è la ciclovia (la corsia 3); aperture [[da, a]] dove il cordolo non c'è (di lì ci si
               entra e si esce; altrove solo saltandolo)
     arte      le cose dell'avenida che arte/guayabal.js dipinge in quel tratto (i cartelli verdi, gli incroci...)
════════════════════════════════════════════════════════════════ */
import { stanza } from '../motore/stanze.js';
import { T } from '../motore/mondo.js';

const px = (k) => k * T;
const Y = 120;                                   // la corsia 0 per terra (la riga 15 del parqueadero)
const CORSIE = [0, 11, 22, 34];                  // dy delle corsie dalla 0; la 3 è la ciclovia
const CANCELLO = 1720;                           // la talanquera: la fine del parqueadero, l'inizio dell'avenida

/* 0 · El parqueadero (a piedi, poi il tutorial in moto): a sinistra un pezzo del Parque de las Chimeneas (da lì si torna
   al livello 2, ↑ sulla plaza), poi il parcheggio vuoto, lungo, con la GN rossa parcheggiata nella prima fila e il
   cuidador col gilet arancione; in fondo la caseta e la talanquera */
const STANZE = [
  stanza('parqueadero', 0, 0, CANCELLO / T, 23, (r, p) => {
    r(0, 15, CANCELLO / T - 1, 22, 'A');         // la plaza e l'asfalto del parcheggio (lo dipinge arte/guayabal.js)
    p(7, 14, 'V');
  }),
];

/* ── per scrivere le sezioni lunghe: il riempitivo, sempre uguale (dal seme) ── */
const dado = (a, b) => { let n = (a * 374761393 + b * 668265263) | 0; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
/* rattoppi (innocui) e qualche buca sparsi tra da e a, uno ogni passo px circa, nelle corsie 0-2 */
function sparsi(da, a, passo, seme, buche = 0.3) {
  const out = [];
  for (let x = da, k = 0; x < a; x += passo * (0.6 + dado(k, seme) * 0.8), k++) {
    const c = Math.floor(dado(seme, k) * 3), buca = dado(k + 7, seme) < buche;
    out.push(buca ? ['hueco', Math.round(x), c, 14 + Math.floor(dado(k, seme + 3) * 3) * 2] : ['parche', Math.round(x), c, 16 + Math.floor(dado(k, seme + 5) * 14)]);
  }
  return out;
}
/* il traffico che c'è: macchine, taxi, busetas tra da e a, ognuna nella sua corsia a 210-290 px/s (Vito le passa) */
const TINTE = ['#f4f0ea', '#e8473c', '#2f7bd6', '#3a3e48', '#8a1a2a', '#3aa85a', '#c8c4b8'];
function flusso(da, a, passo, seme) {
  const out = [];
  for (let x = da, k = 0; x < a; x += passo * (0.7 + dado(k, seme) * 0.6), k++) {
    const r = dado(seme, k), specie = r < 0.35 ? 'taxi' : r < 0.8 ? 'carro' : 'buseta';
    out.push({ specie, dx: Math.round(x), corsia: Math.floor(dado(k, seme + 1) * 3), vel: Math.round(specie === 'buseta' ? 210 + dado(k, seme + 2) * 30 : 230 + dado(k, seme + 2) * 60), colore: TINTE[Math.floor(dado(k, seme + 4) * TINTE.length)] });
  }
  return out;
}
const inchioda = (specie, dx, corsia, vel, colore) => ({ specie, dx, corsia, vel, colore, fa: { tipo: 'inchioda' } });
const daDietro = (dx, colore = '#2a2e3a') => ({ specie: 'carro', dx, corsia: 0, vel: 560, colore, fa: { tipo: 'daDietro' } });

/* 1 · La salida (~65 s): viale largo. Gas, freno, corsie; huecos e rattoppi; la camioneta c'è. Una cosa nuova alla volta,
   da sola sulla strada vuota, poi insieme alle altre:
     la macchina che inchioda davanti (gli stop lampeggiano prima) · il ritmo delle buche da una corsia all'altra · il
     primo tombino aperto (col ramo dentro, come si fa a Medellín) · la prima macchina che arriva da dietro a tutta ·
     il primo reductor gigante all'incrocio (cartelli, righe bianche: salto, o calcio) · la ciclovia col cordolo, dove
     la camioneta non entra, e il blocco lento su tutte e tre le corsie (d'ombra in mezzo, o dalla ciclovia).
   Poi i remix: due corsie chiuse da un tombino e una buca (con una macchina nella terza: si salta); quella da dietro con
   un camion lento accanto; quella che inchioda col tombino nella corsia dove si scapperebbe; il reductor subito dopo una
   che inchioda; il tratto fitto (il taxi del cliente, quella che inchioda, quella da dietro, le buche); il reductor con
   quella da dietro che arriva; la strada rotta (le buche a scacchi su tutte le corsie, le macchine in mezzo). Il finale: la loma alta, la salita a 45° fino a vedere le Ande, il piano in cima col
   panorama della valle, il volo dalla cresta; in fondo il vallenato fuori dalla tienda (la prima ripresa grossa) */
const SALIDA = {
  nome: 'salida', lungo: 26500,
  ostacoli: [
    ['cono', 196, 2], ['cono', 210, 2],                                           // i coni del retén, davanti alla camioneta ferma
    ...sparsi(700, 2700, 260, 1, 0.25),
    // il ritmo delle buche: una corsia dopo l'altra
    ['hueco', 4400, 0, 18], ['parche', 4440, 2, 24], ['hueco', 4620, 1, 18], ['hueco', 4840, 2, 18], ['hueco', 5060, 1, 16], ['hueco', 5280, 0, 18], ['parche', 5300, 2, 20],
    // il primo tombino, da solo
    ['parche', 6080, 0, 18], ['tombino', 6250, 1, 12], ['parche', 6400, 2, 22],
    ...sparsi(6700, 8000, 300, 2, 0),
    ['hueco', 10900, 3, 16],                                                      // nella ciclovia
    ...sparsi(12000, 12350, 120, 3, 0),
    // due corsie chiuse: il tombino e la buca affiancati (nella terza c'è una macchina: si salta)
    ['tombino', 12560, 0, 12], ['hueco', 12580, 1, 18],
    ['parche', 13600, 2, 20], ['hueco', 13900, 0, 16],
    // quella che inchioda, e il tombino dove si scapperebbe
    ['tombino', 15060, 0, 12], ['hueco', 15140, 2, 16],
    ...sparsi(16900, 17400, 160, 4, 0.2),
    ['hueco', 17700, 1, 18], ['hueco', 18050, 0, 16], ['parche', 18200, 1, 22], ['hueco', 18450, 2, 18], ['tombino', 18700, 1, 12],
    // la strada rotta: le buche a scacchi su tutte e tre le corsie, con le macchine in mezzo (salti e corsie a tempo)
    ['hueco', 20500, 0, 18], ['hueco', 20540, 2, 16], ['hueco', 20800, 1, 20], ['parche', 20830, 0, 24], ['hueco', 21080, 0, 16], ['hueco', 21100, 2, 18],
    ['hueco', 21380, 1, 18], ['tombino', 21640, 0, 12], ['hueco', 21660, 2, 16], ['hueco', 21950, 1, 20], ['parche', 21980, 2, 22], ['hueco', 22250, 0, 18], ['hueco', 22270, 1, 16],
    ...sparsi(22600, 23300, 220, 5, 0),
    ...sparsi(24850, 25600, 260, 6, 0.2),
  ],
  reductores: [[8800, 'CALLE 4 SUR'], [16500, 'CALLE 6 SUR'], [20000, 'CALLE 7 SUR']],
  traffico: [
    ...flusso(900, 2500, 700, 1),
    inchioda('carro', 3000, 1, 230, '#f4f0ea'),                                   // la prima che inchioda: da sola, con le corsie libere
    { specie: 'taxi', dx: 4300, corsia: 2, vel: 250 },
    { specie: 'carro', dx: 5700, corsia: 0, vel: 260, colore: '#3aa85a' },
    daDietro(7000),                                                               // la prima da dietro: da sola
    // la ciclovia: il blocco lento su tutte e tre le corsie (affiancati, a 180-190: dopo un po' si sfilacciano)
    { specie: 'buseta', dx: 9500, corsia: 0, vel: 230, colore: '#2f7bd6' },
    { specie: 'carro', dx: 10250, corsia: 0, vel: 192, colore: '#3a3e48' },
    { specie: 'buseta', dx: 10240, corsia: 1, vel: 188, colore: '#e8473c' },
    { specie: 'camion', dx: 10230, corsia: 2, vel: 184, colore: '#e8742a' },
    { specie: 'carro', dx: 12050, corsia: 2, vel: 250, colore: '#2f7bd6' },       // nella corsia libera accanto al tombino e alla buca
    // quella da dietro, col camion lento accanto
    { specie: 'camion', dx: 12900, corsia: 1, vel: 205, colore: '#2f7bd6' },
    daDietro(13300, '#c8282e'),
    inchioda('carro', 14650, 1, 240, '#8a1a2a'),                                  // quella che inchioda (di là il tombino, di qua la buca)
    inchioda('taxi', 15800, 2, 240),                                              // il reductor subito dopo una che inchioda
    { specie: 'carro', dx: 16000, corsia: 0, vel: 270, colore: '#f4f0ea' },
    // il tratto fitto
    { specie: 'buseta', dx: 16950, corsia: 1, vel: 215, colore: '#3aa85a' },
    { specie: 'taxi', dx: 17300, corsia: 2, vel: 240, fa: { tipo: 'passeggero', dx: 17950 } },   // il taxi che inchioda per un cliente (la freccia prima)
    inchioda('carro', 17850, 0, 245, '#3a3e48'),
    daDietro(18300, '#1b1b22'),
    ...flusso(18800, 19300, 500, 2),
    daDietro(19150, '#f4f0ea'),                                                   // il reductor con quella da dietro che arriva
    // la strada rotta
    { specie: 'taxi', dx: 20300, corsia: 1, vel: 240 },
    { specie: 'carro', dx: 20900, corsia: 2, vel: 230, colore: '#e8473c' },
    daDietro(21300, '#3a3e48'),
    { specie: 'buseta', dx: 21700, corsia: 1, vel: 215, colore: '#2f7bd6' },
  ],
  riprese: [40, 2000, 4200, 6600, 8300, 9400, 12100, 13100, 14400, 15900, 17000, 18900, 20300, 21500, 22900, 24800, 25800],
  ciclovia: [[9400, 12000]], aperture: [[9400, 9500], [11900, 12000]],
  loma: { dx: 23500, alto: 220, piano: 760 },      // la loma: su a 45° fino a 220 px, il piano in cima (il mirador col panorama), giù a 45°
  arte: { seme: 3, cartelli: [[480, ['TERMINAL DEL SUR', 'EL POBLADO']], [5600, ['BARRIO GUAYABAL', 'AEROPUERTO']], [13400, ['PLAZA MAYORISTA', 'CRISTO REY']], [22950, ['LOMA DEL GUAYABAL', 'MIRADOR']]],
          cruce: [[1880, 'CALLE 2 SUR']], tienda: 26000 },
};

const SEZIONI_DATI = [SALIDA];

/* le sezioni nel mondo: una dopo l'altra dal cancello (x assolute) */
let x0 = CANCELLO;
const SEZIONI = SEZIONI_DATI.map((s) => {
  const a = x0; x0 += s.lungo;
  const red = s.reductores || [];
  return {
    nome: s.nome, x0: a, x1: a + s.lungo,
    ostacoli: [...s.ostacoli.map(([tipo, dx, corsia, w]) => ({ tipo, x: a + dx, corsia, w })), ...red.map(([dx]) => ({ tipo: 'reductor', x: a + dx, corsia: 0 }))],
    traffico: s.traffico.map((q) => ({ ...q, x: a + q.dx, fa: q.fa && { ...q.fa, a: a + q.fa.dx } })),
    riprese: s.riprese.map((dx) => a + dx),
    ciclovia: s.ciclovia.map(([p, q]) => [a + p, a + q]), aperture: s.aperture.map(([p, q]) => [a + p, a + q]),
    arte: { ...s.arte, cartelli: (s.arte.cartelli || []).map(([dx, t]) => [a + dx, t]),
            cruce: [...(s.arte.cruce || []), ...red.map(([dx, calle]) => [dx + 34, calle])].map(([dx, t]) => [a + dx, t]),   // (le strisce pedonali subito dopo il reductor)
            reductores: red.map(([dx]) => a + dx), tienda: s.arte.tienda && a + s.arte.tienda },
    loma: s.loma && (() => { const i = a + s.loma.dx, h = s.loma.alto; return { inizio: i, cima0: i + h, cima1: i + h + s.loma.piano, fine: i + 2 * h + s.loma.piano, alto: h }; })(),
  };
});
const FINE = x0;
const LOME = SEZIONI.map((s) => s.loma).filter(Boolean);

export const LIVELLO = {
  id: 'guayabal', nome: 'Avenida Guayabal', arrivo: 'Avenida Guayabal', riepilogo: true,     // (per ora l'arrivo è in fondo alla sezione 1)
  stanze: STANZE,
  stanzeVirtuali: SEZIONI.map((s) => ({ nome: s.nome, x0: s.x0, y0: -330, x1: s.x1, y1: px(23) })),   // (alte: la camera sale sulla loma)
  // i musicanti e l'arrivo dell'avenida (fuori dal mondo a tile): in px
  oggetti: [{ tipo: 'musicanti', x: SEZIONI[0].arte.tienda, y: 79 }, { tipo: 'arrivo', x: FINE - 100, y: Y + CORSIE[3] }],
  quotaMuri: px(1),
  vita: 4,                                       // quella con cui si arriva dal livello 2
  poteri: { dash: true },                        // la giacca del sarto
  giacca: true,
  uscite: [{ x: px(2) + 4, y: Y, livello: 'moda' }],   // dalla plaza si torna al parco del livello 2
  arrivi: { moda: { x: px(7) + 4, y: Y, dir: 1 } },
  musica: 'reggaeton',
  musicanti: ['vallenato'],                     // fuori dalla tienda in fondo alla sezione 1
  meteoStanze: { parqueadero: 'sereno', salida: 'sereno' },
  moto: {
    y: Y, corsie: CORSIE,
    parcheggio: { x: 330 },                      // la GN rossa, nella corsia 0
    cuidador: { x: 360 },
    parco: 190,                                  // fin dove arriva il parco (poi il parcheggio)
    inizioTutorial: 420,                         // se nel parqueadero non c'è più posto per il passo che viene, si riparte da qui
    cancello: CANCELLO,
    reten: { x: CANCELLO + 250, corsia: 2 },     // la camioneta ferma in un retén appena fuori: vede Vito e parte
    sezioni: SEZIONI, fine: FINE,
    lome: LOME, quote: LOME.flatMap((l) => [[l.inizio, 0], [l.cima0, l.alto], [l.cima1, l.alto], [l.fine, 0]]),   // la quota della strada lungo la x
  },
};
