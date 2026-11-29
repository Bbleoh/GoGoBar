/* ════════════════════════════════════════════════════════════════
   LIVELLO 3 · La Avenida Guayabal, in moto (il piano approvato: livelli/guayabal.md).
   Mezzogiorno, sole forte, niente uccelli. Dal Parque de las Chimeneas Vito va a piedi al parqueadero dove ha lasciato
   la sua GN 125 rossa; ↑ per salire. Nel parqueadero vuoto il tutorial, un comando alla volta (entita/moto.js); poi la
   talanquera si apre sull'avenida, la camioneta di Migración lo vede e lo insegue fino alla fine del livello.
   Il mondo a tile è solo il parqueadero (lì si cammina): l'avenida è una fascia lunga senza tile, fatta di stanze
   "virtuali" una dopo l'altra (una per sezione, per le GoGoldBar e il tempo che fa), dipinta a pezzi da arte/guayabal.js.
   In moto non ci sono passaggi di stanza: la camera scorre su tutta la fascia.
   Le corsie: la 0 (la più lontana, quella dove si cammina) per terra a y = 120, poi 131 e 142; la ciclovia (3) a 154.
   Per ora c'è la sezione 1 (La salida); le sezioni 2-6 si aggiungono in SEZIONI, una dopo l'altra (ognuna da dove
   finisce quella prima), e l'arrivo va spostato in fondo all'ultima.
     ostacoli  [tipo, dx, corsia, w?]   hueco (la buca: sbanda e rallenta), tombino (aperto: si cade), parche (il rattoppo:
               niente), cono (salta via: rallenta), conos (la fila di coni: si cade), rampa (si vola)
     traffico  { specie, dx, corsia, vel, colore? }   compare quando Vito arriva a dx - 400 (appena fuori dallo schermo a
               destra), e va alla sua velocità; vel 0 = fermo (un camion che scarica)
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

/* 1 · La salida: viale largo, poco traffico. Gas, freno, corsie; huecos e rattoppi da saltare o da evitare; il primo
   tombino aperto (col ramo dentro, come si fa a Medellín); la ciclovia col cordolo, dove la camioneta non entra; un
   blocco lento su tutte e tre le corsie (una buseta, un camion e una macchina affiancati): o d'ombra in mezzo, o dalla
   ciclovia. Qui si impara che la camioneta c'è. In fondo il vallenato fuori dalla tienda (la prima ripresa grossa) */
const SALIDA = {
  nome: 'salida', lungo: 6400,
  ostacoli: [
    ['cono', 196, 2], ['cono', 210, 2],                                           // i coni del retén, davanti alla camioneta ferma
    ['parche', 620, 0, 22], ['hueco', 900, 1, 16], ['parche', 960, 2, 28], ['parche', 1120, 0, 18],
    ['hueco', 1400, 0, 18], ['hueco', 1480, 2, 16], ['parche', 1560, 1, 24], ['hueco', 1720, 1, 20], ['parche', 1760, 0, 16],
    ['hueco', 2020, 2, 14], ['tombino', 2320, 2, 12], ['parche', 2380, 1, 20],
    ['hueco', 3300, 3, 16],                                                     // nella ciclovia
    ['hueco', 4100, 0, 18], ['hueco', 4200, 1, 16], ['hueco', 4300, 2, 18], ['tombino', 4460, 0, 12], ['parche', 4520, 2, 26],
    ['hueco', 5100, 1, 18], ['hueco', 5160, 2, 16], ['parche', 5240, 1, 18], ['hueco', 5300, 0, 18], ['hueco', 5380, 1, 16], ['tombino', 5560, 2, 12],
  ],
  traffico: [
    { specie: 'taxi', dx: 1250, corsia: 0, vel: 140 },
    { specie: 'buseta', dx: 2050, corsia: 1, vel: 108, colore: '#2f7bd6' },
    { specie: 'carro', dx: 2150, corsia: 2, vel: 150, colore: '#f4f0ea' },
    // il blocco lento: tutti e tre quasi alla stessa velocità, affiancati (dopo un po' si sfilacciano)
    { specie: 'carro', dx: 3000, corsia: 0, vel: 101, colore: '#3a3e48' },
    { specie: 'buseta', dx: 2990, corsia: 1, vel: 98, colore: '#e8473c' },
    { specie: 'camion', dx: 2980, corsia: 2, vel: 95, colore: '#e8742a' },
    { specie: 'camion', dx: 4700, corsia: 1, vel: 92, colore: '#2f7bd6' },
    { specie: 'taxi', dx: 4750, corsia: 2, vel: 150 },
    { specie: 'carro', dx: 5450, corsia: 0, vel: 130, colore: '#8a1a2a' },
  ],
  riprese: [40, 1300, 2550, 4000, 5000],
  ciclovia: [[2600, 4000]], aperture: [[2600, 2690], [3900, 4000]],
  arte: { seme: 3, cartelli: [[480, ['TERMINAL DEL SUR', 'EL POBLADO']], [3500, ['BARRIO GUAYABAL', 'AEROPUERTO']]], cruce: [[1880, 'CALLE 2 SUR']], tienda: 6000 },
};

const SEZIONI_DATI = [SALIDA];

/* le sezioni nel mondo: una dopo l'altra dal cancello (x assolute) */
let x0 = CANCELLO;
const SEZIONI = SEZIONI_DATI.map((s) => {
  const a = x0; x0 += s.lungo;
  return {
    nome: s.nome, x0: a, x1: a + s.lungo,
    ostacoli: s.ostacoli.map(([tipo, dx, corsia, w]) => ({ tipo, x: a + dx, corsia, w: w || 14 })),
    traffico: s.traffico.map((q) => ({ ...q, x: a + q.dx })),
    riprese: s.riprese.map((dx) => a + dx),
    ciclovia: s.ciclovia.map(([p, q]) => [a + p, a + q]), aperture: s.aperture.map(([p, q]) => [a + p, a + q]),
    arte: { ...s.arte, cartelli: (s.arte.cartelli || []).map(([dx, t]) => [a + dx, t]), cruce: (s.arte.cruce || []).map(([dx, t]) => [a + dx, t]), tienda: s.arte.tienda && a + s.arte.tienda },
  };
});
const FINE = x0;

export const LIVELLO = {
  id: 'guayabal', nome: 'Avenida Guayabal', arrivo: 'Avenida Guayabal', riepilogo: true,     // (per ora l'arrivo è in fondo alla sezione 1)
  stanze: STANZE,
  stanzeVirtuali: SEZIONI.map((s) => ({ nome: s.nome, x0: s.x0, y0: 0, x1: s.x1, y1: px(23) })),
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
  },
};
