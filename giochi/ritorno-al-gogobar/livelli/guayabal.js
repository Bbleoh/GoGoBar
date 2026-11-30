/* ════════════════════════════════════════════════════════════════
   LIVELLO 3 · La Avenida Guayabal, in moto (il piano approvato: livelli/guayabal.md).
   Mezzogiorno, sole forte, niente uccelli. Dal Parque de las Chimeneas Vito va a piedi al parqueadero dove ha lasciato
   la sua GN 125 rossa; ↑ per salire. Nel parqueadero vuoto il tutorial, un comando alla volta (entita/moto.js); poi la
   talanquera si apre sull'avenida, la camioneta di Migración lo vede e lo insegue fino alla fine del livello: in fondo,
   nell'ora di punta, Vito prende l'uscita per Las Palmas sotto il cartello verde LAS PALMAS / AEROPUERTO JMC e la
   camioneta resta in coda al semaforo dietro una buseta. Dopo il riepilogo, il livello 4 (livelli/laspalmas.js); da lì
   (↑ alla GN parcheggiata alla fonda) si torna qui in sella, alla chirimía, con la camioneta dietro.
   Il mondo a tile è solo il parqueadero (lì si cammina): l'avenida è una fascia lunga senza tile, fatta di stanze
   "virtuali" una dopo l'altra (una per sezione, per le GoGoldBar e il tempo che fa), dipinta a pezzi da arte/guayabal.js.
   In moto non ci sono passaggi di stanza: la camera scorre su tutta la fascia.
   Le corsie: la 0 (la più lontana, quella dove si cammina) per terra a y = 120, poi 131 e 142; la ciclovia (3) a 154.
   La moto va a 420 px/s in quinta (1 s = 420 px): le sezioni sono lunghe, e tutto quello che va schivato si annuncia
   prima (le buche e i tombini sul bordo destro, i reductores coi cartelli e le righe bianche, le macchine con le luci).
   Le sezioni si aggiungono in SEZIONI, una dopo l'altra (ognuna da dove finisce quella prima); l'arrivo è giù per
   l'uscita dell'ultima (o, senza uscita, in fondo).
     ostacoli  [tipo, dx, corsia, w?]   hueco (la buca: sbanda e rallenta), tombino (aperto: si cade), parche (il rattoppo:
               niente), cono (salta via: rallenta), conos (la fila di coni: si cade), rampa (si vola); i lavori:
               barrera (la fila di barriere: si cade), rampaT (la rampa di terra: il salto vero), zanja (lo scavo: ci si
               cade dentro, va saltato), fango (la pozzanghera: rallenta)
     strette   [[da, a]]   le strettoie dei lavori: la camioneta, larga, ci va piano
     ponti     [{ dx, su, alto, piano }]   il cavalcavia: le corsie 0 e 1 salgono a 45° di alto px, il piano lungo piano, giù a
               45° (dalla cresta, a tutta, si vola); le corsie 2 e 3 passano sotto, tra i piloni (pilone: [tipo, dx, corsia]).
               Tra la corsia 1 e la 2 non si passa. La camioneta prende sempre il ponte
     larghe    [[da, a]]   dove la corsia 3 c'è senza ciclovia né bahía (sotto il ponte, la strada larga del murale)
     foto      { dx }   il fotografo di strada davanti al murale: passandogli davanti piano fa la foto (il flash) e la
               GoGoldBar della sezione vola da Vito
     semafori  [{ dx, modo, calle }]   il semaforo col conto alla rovescia (dx della riga di stop; l'incrocio subito dopo):
               modo giallo (a tutta si passa col giallo), rosso (si arriva che scatta il rosso: il traffico che
               attraversa, fermarsi o passare tra uno e l'altro o d'ombra), ciclo
     baie      [[da, a]]   la bahía davanti alle officine: la corsia 3 senza cordolo, con le macchine ferme (traffico in
               corsia 3 a vel 0) e quelle che escono in retromarcia (fa: { tipo: 'retro' })
     reductores [[dx, calle]]   el reductor gigante di traverso su tutte le corsie all'incrocio con la calle (le strisce
               pedonali subito dopo, il semaforo, i cartelli REDUCTOR DE VELOCIDAD e PELIGRO prima, le righe bianche)
     traffico  { specie, dx, corsia, vel, colore?, fa?, blocco? }   compare quando Vito arriva a dx - 420 (fuori dallo
               schermo a destra), e va alla sua velocità; vel 0 = fermo (un camion che scarica); fa: un comportamento
               telegrafato (entita/moto.js, COMPORTAMENTI): passeggero { dx } il taxi che inchioda per un cliente; inchioda
               la macchina che inchioda di colpo quando Vito le arriva dietro (gli stop che lampeggiano prima); retro;
               esce la buseta che lascia il paradero; coda ferma al semaforo rosso; e daDietro: quella che parte quando Vito
               passa da dx, dietro di lui nella sua corsia, a tutta (corsia e x non contano). blocco: le voci con lo stesso
               blocco si muovono insieme da quando compare la prima (el trancón)
     paraderi  [[da, a]]   le fermate delle busetas: la corsia 3 (la caseta sul marciapiede, BUS dipinto), con la buseta
               ferma che esce (fa: { tipo: 'esce' }) o che resta
     caccia    { elastico?, vCaccia? }   la camioneta in questa sezione (l'ora di punta: più vicina)
     uscita    { fuga, nariz, k, max, stop, cartello, arrivo, gap, inquadra }   in fondo all'ultima sezione, l'uscita per
               Las Palmas: da fuga la moto va da sola nella corsia 3 (la camioneta, se era più lontana di gap, si riavvicina
               e resta in coda nella corsia 2); dalla nariz la corsia 3 si stacca e scende verso di noi (k px per px, fino a
               max) e la camera resta ferma (cam.x = nariz + inquadra); stop la riga di stop del semaforo rosso, cartello
               il cartello verde LAS PALMAS / AEROPUERTO JMC, arrivo dove finisce il livello (Vito già fuori dallo schermo)
     loma      { dx, alto, piano }   la strada sale a 45° di alto px, resta su per piano px, riscende a 45° (tutte le
               corsie insieme); in salita si rallenta, in cima il panorama, dalla cresta chi va forte vola
     riprese   [dx]   dove si riparte dopo una caduta (l'ultima passata); i musicanti sono le riprese grosse
     ciclovia  [[da, a]]   dove c'è la ciclovia (la corsia 3); aperture [[da, a]] dove il cordolo non c'è (di lì ci si
               entra e si esce; altrove solo saltandolo)
     arte      le cose dell'avenida che arte/guayabal.js dipinge in quel tratto (i cartelli verdi, gli incroci...);
               aperti [[da, a, tipo]]: i tratti senza palazzi, dove di là si vede lo sfondo (lote, bodega, obra, quebrada,
               cancha: il lote baldío, il parqueadero di una bodega chiusa, il campamento dei lavori, la riva della
               quebrada, la unidad deportiva), in tutto circa un decimo del livello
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
/* il traffico che c'è: macchine, taxi, busetas tra da e a, ognuna nella sua corsia a 210-290 px/s (Vito le passa); lento:
   quello dell'ora di punta, a 180-235 */
const TINTE = ['#f4f0ea', '#e8473c', '#2f7bd6', '#3a3e48', '#8a1a2a', '#3aa85a', '#c8c4b8'];
function flusso(da, a, passo, seme, lento = false) {
  const out = [];
  for (let x = da, k = 0; x < a; x += passo * (0.7 + dado(k, seme) * 0.6), k++) {
    const r = dado(seme, k), specie = r < 0.35 ? 'taxi' : r < 0.8 ? 'carro' : 'buseta';
    const vel = specie === 'buseta' ? (lento ? 180 : 210) + dado(k, seme + 2) * 30 : (lento ? 195 : 230) + dado(k, seme + 2) * (lento ? 40 : 60);
    out.push({ specie, dx: Math.round(x), corsia: Math.floor(dado(k, seme + 1) * 3), vel: Math.round(vel), colore: TINTE[Math.floor(dado(k, seme + 4) * TINTE.length)] });
  }
  return out;
}
const inchioda = (specie, dx, corsia, vel, colore) => ({ specie, dx, corsia, vel, colore, fa: { tipo: 'inchioda' } });
const retro = (dx, colore = '#f4f0ea', specie = 'carro') => ({ specie, dx, corsia: 3, vel: 210, colore, fa: { tipo: 'retro' } });
const tractomula = (dx, corsia, vel, colore = '#c8282e', cassa = '#e8e6de') => ({ specie: 'tractomula', dx, corsia, vel, colore, cassa });
/* le macchine ferme nella bahía, un posto ogni 52 px (qualcuno vuoto), tranne dove ci sono quelle della retro e i buchi */
function parcheggio(da, a, seme, liberi = []) {
  const out = [];
  for (let x = da, k = 0; x < a; x += 52, k++) {
    if (dado(k, seme) < 0.22 || liberi.some(([p, q]) => x > p - 30 && x < q + 30)) continue;
    out.push({ specie: dado(seme, k) < 0.3 ? 'taxi' : 'carro', dx: x, corsia: 3, vel: 0, colore: TINTE[Math.floor(dado(k, seme + 9) * TINTE.length)] });
  }
  return out;
}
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
          cruce: [[1880, 'CALLE 2 SUR']], tienda: 26000, aperti: [[6000, 8300, 'lote']] },
};

/* 2 · Los talleres (~60 s): officine e ricambi di là (AUTOMOTRIZ, BATERÍAS, RECTIFICADORA...), di qua la bahía dove i
   mecánicos lasciano le macchine. Le cose nuove, una alla volta e poi insieme:
     la macchina che esce in retromarcia dalla bahía (le luci bianche e il bip prima: resta ferma un momento nella corsia
     2) · la tractomula verso la Mayorista, lunga e lenta, da sorpassare al momento giusto (due affiancate sfalsate, e
     quella da dietro che arriva nella corsia libera) · il reductor con la tractomula che rallenta davanti · il primo
     semaforo col conto alla rovescia (a tutta si passa col giallo) · la retro accanto alla tractomula, la retro con quella
     che inchioda · il secondo semaforo, che scatta rosso quando si arriva: le macchine ferme alla riga, il traffico che
     attraversa (fermarsi, passare tra uno e l'altro, o d'ombra) · il tratto fitto · l'ultimo reductor.
   La GoGoldBar nella bahía, in un buco tra le macchine ferme (ci si entra dalla corsia 2 e se ne esce prima della
   prossima) */
const TALLERES = {
  nome: 'talleres', lungo: 24000,
  ostacoli: [
    ...sparsi(300, 1400, 240, 21, 0.2),
    ['hueco', 2700, 0, 18], ['hueco', 2900, 1, 16], ['parche', 3500, 0, 22], ['hueco', 4200, 0, 16], ['parche', 4300, 1, 20],
    ...sparsi(5000, 7300, 300, 22, 0.25),
    ['hueco', 8600, 2, 18], ['tombino', 9100, 0, 12],
    ...sparsi(12400, 13000, 200, 23, 0),
    ['hueco', 14000, 1, 18], ['parche', 14100, 0, 22], ['hueco', 15800, 2, 16], ['hueco', 16100, 0, 18],
    ...sparsi(18000, 19000, 220, 24, 0.3),
    ['hueco', 20500, 0, 18], ['tombino', 20900, 1, 12], ['hueco', 21400, 2, 16],
    ...sparsi(22600, 23600, 260, 25, 0.2),
  ],
  reductores: [[9800, 'CALLE 7A SUR'], [22000, 'CALLE 9A SUR']],
  semafori: [{ dx: 11800, modo: 'giallo', calle: 'CALLE 8 SUR' }, { dx: 17400, modo: 'rosso', calle: 'CALLE 9 SUR' }],
  baie: [[400, 6200], [9100, 9500], [10300, 11500], [12100, 16300], [18400, 21600]],
  traffico: [
    ...parcheggio(400, 6200, 31, [[1500, 1700], [3200, 3400], [3800, 4000], [4500, 4700]]),
    retro(1600),                                                                  // la prima che esce in retromarcia: da sola
    retro(3300, '#2f7bd6'), retro(3900, '#e8473c', 'taxi'), retro(4600, '#3a3e48'),   // tre di fila
    { specie: 'carro', dx: 2400, corsia: 0, vel: 260, colore: '#3aa85a' },
    tractomula(5800, 1, 175),                                                    // la prima tractomula: da sola
    // due tractomulas sfalsate, e quella da dietro nella corsia libera
    tractomula(7500, 1, 180, '#2f7bd6', '#f4c040'), tractomula(7850, 2, 172, '#3aa85a'),
    daDietro(8350, '#3a3e48'),
    tractomula(9300, 1, 185, '#e8742a', '#d8d8d0'),                              // davanti al reductor: rallenta
    ...parcheggio(10300, 11500, 32, [[10500, 10700]]),
    retro(10600, '#8a1a2a'), tractomula(10200, 1, 180, '#c8282e', '#2f6ad0'),    // la retro accanto alla tractomula
    // il primo semaforo (giallo): poco traffico
    { specie: 'taxi', dx: 11300, corsia: 0, vel: 250 },
    ...parcheggio(12100, 16300, 33, [[12300, 13000], [13450, 13650], [15100, 15300]]),
    inchioda('carro', 13200, 0, 245, '#f4f0ea'), retro(13550, '#2f7bd6'),        // la retro con quella che inchioda
    daDietro(14700, '#c8282e'),
    retro(15200, '#3a3e48', 'taxi'), tractomula(15000, 0, 178, '#2f7bd6'),
    // il secondo semaforo (rosso): le macchine che ci arrivano e si fermano alla riga
    { specie: 'buseta', dx: 16700, corsia: 0, vel: 230, colore: '#e8473c' }, { specie: 'carro', dx: 16760, corsia: 1, vel: 235, colore: '#f4f0ea' },
    { specie: 'taxi', dx: 16550, corsia: 1, vel: 225 },
    // il tratto fitto
    ...parcheggio(18400, 21600, 34, [[19100, 19300], [20700, 20900]]),
    tractomula(18900, 0, 176, '#c8282e', '#f4c040'), retro(19200, '#e8473c'),
    inchioda('carro', 20100, 1, 240, '#3a3e48'), retro(20800, '#f4f0ea', 'taxi'),
    daDietro(21000, '#1b1b22'), { specie: 'buseta', dx: 21300, corsia: 1, vel: 220, colore: '#2f7bd6' },
    ...flusso(22400, 23400, 600, 26),
  ],
  riprese: [200, 2200, 5200, 7200, 9000, 10900, 12900, 14400, 16300, 18000, 19900, 21800, 23200],
  ciclovia: [], aperture: [],
  oro: { dx: 12650, corsia: 3 },                   // la GoGoldBar nella bahía
  arte: { seme: 5, talleres: true, cartelli: [[600, ['PLAZA MAYORISTA', 'ITAGUI']], [14300, ['CALLE 10', 'EL POBLADO']]], aperti: [[6450, 8850, 'bodega']] },
};

/* chiudere una corsia coi lavori (le barriere, o i coni) da da ad a */
const chiusa = (tipo, da, a, corsia) => [tipo, Math.round((da + a) / 2), corsia, a - da];

/* 3 · Las obras del Metroplús (~60 s): sullo spartitraffico i lavori della linea (la rete verde, le escavatrici, i tubi,
   OBRA METROPLUS); in strada le barriere e i coni che chiudono le corsie. Le cose nuove, una alla volta:
     la strettoia (due corsie chiuse dalle barriere: la camioneta, larga, ci va piano) · il fango (rallenta, schizza) ·
     la rampa di terra (il primo salto vero: atterrare dritti) · la rampa davanti alla zanja (lo scavo: ci si cade
     dentro, va saltato dalla rampa) · la strettoia col fango nell'unica corsia aperta · due rampe sfalsate col fango in
     mezzo · il reductor dei lavori · la tractomula nella strettoia · lo slalom dei coni (una corsia chiusa dopo l'altra) ·
     la rampa e la zanja con quella che inchioda davanti · il salto lungo sopra la zanja grande.
   La GoGoldBar in aria, alta sopra la corsia 0: la si prende solo saltando a tutta dalla rampa lì sotto.
   In fondo, finiti i lavori, il trío fuori dall'estadero (la seconda ripresa grossa) */
const OBRAS = {
  nome: 'obras', lungo: 24000,
  ostacoli: [
    ...sparsi(200, 1500, 260, 41, 0.2),
    chiusa('conos', 500, 760, 0),
    chiusa('barrera', 1800, 2600, 0), chiusa('barrera', 1800, 2600, 1),           // la prima strettoia
    ['fango', 3400, 1, 70],                                                        // il primo fango
    ['rampaT', 4400, 1],                                                           // la prima rampa di terra
    chiusa('barrera', 5500, 6300, 0), chiusa('barrera', 5500, 6300, 2), ['rampaT', 5700, 1], ['zanja', 5810, 1, 100],   // la rampa e la zanja
    chiusa('barrera', 7000, 7800, 0), chiusa('barrera', 7000, 7800, 1), ['fango', 7350, 2, 120],   // la strettoia col fango
    ['rampaT', 8600, 0], ['fango', 8820, 1, 90], ['rampaT', 9150, 2], ['fango', 9380, 1, 80],      // due rampe sfalsate
    ...sparsi(9900, 10300, 150, 42, 0),
    chiusa('barrera', 11200, 11900, 0), chiusa('barrera', 11200, 11900, 1),       // la tractomula nella strettoia
    ['fango', 12500, 1, 60], chiusa('conos', 12900, 13200, 0),
    // lo slalom dei coni
    chiusa('conos', 13900, 14200, 0), chiusa('conos', 14450, 14750, 2), chiusa('conos', 15000, 15300, 1), chiusa('conos', 15550, 15850, 0),
    ['fango', 14600, 1, 50], ['fango', 15420, 2, 50],
    chiusa('barrera', 16800, 17500, 1), chiusa('barrera', 16800, 17500, 2), ['rampaT', 17000, 0], ['zanja', 17140, 0, 120],   // rampa e zanja dopo quella che inchioda
    chiusa('barrera', 18000, 18900, 0), chiusa('barrera', 18000, 18900, 2), ['rampaT', 18150, 1], ['zanja', 18300, 1, 200],   // il salto lungo
    ['fango', 19500, 0, 80], ['fango', 19700, 2, 80], ...sparsi(19900, 20600, 200, 43, 0.3),
    chiusa('barrera', 21000, 21700, 0), chiusa('barrera', 21000, 21700, 1), ['fango', 21300, 2, 90],   // l'ultima strettoia
    ...sparsi(22300, 23200, 260, 44, 0.1),
  ],
  strette: [[1800, 2600], [5500, 6300], [7000, 7800], [11200, 11900], [16800, 17500], [18000, 18900], [21000, 21700]],
  reductores: [[10400, 'CALLE 9B SUR']],
  traffico: [
    ...flusso(300, 1500, 650, 45),
    { specie: 'carro', dx: 3000, corsia: 0, vel: 255, colore: '#f4f0ea' },
    daDietro(4800, '#3a3e48'),
    { specie: 'taxi', dx: 8100, corsia: 1, vel: 240 },
    tractomula(10700, 2, 190, '#3aa85a', '#e8e6de'),                              // la tractomula nella strettoia
    { specie: 'buseta', dx: 12200, corsia: 2, vel: 220, colore: '#e8473c' },
    daDietro(13300, '#c8282e'),
    // quella che inchioda davanti alla rampa e alla zanja: con Vito in qualsiasi corsia, e comunque prima della strettoia,
    // e lì resta (ferma nell'unica corsia che resta aperta, si passa di fianco e ci si rimette davanti con lo slancio)
    { ...inchioda('carro', 15900, 0, 240, '#2f7bd6'), fa: { tipo: 'inchioda', tutte: true, entro: 16450, ferma: 99 } },
    { specie: 'carro', dx: 19300, corsia: 1, vel: 250, colore: '#3a3e48' },
    daDietro(20000, '#f4f0ea'),
    ...flusso(22200, 23000, 500, 46),
  ],
  riprese: [200, 1600, 3200, 4800, 6600, 8300, 10000, 12300, 13800, 16300, 17800, 19300, 20800, 22300, 23300],
  ciclovia: [], aperture: [],
  oro: { dx: 8790, corsia: 0, alto: 86 },          // la GoGoldBar in aria, sopra la rampa della corsia 0 (solo a tutta ci si arriva)
  arte: { seme: 7, obras: true, cartelli: [[700, ['CALLE 10', 'EL POBLADO']], [12000, ['METROPLUS', 'ESTACION GUAYABAL']]], tienda: 23300, insegna: ['ESTADERO EL TRIO', '#e8a8b8'], aperti: [[13200, 15400, 'obra']] },
};

/* i piloni sotto il piano del ponte: uno ogni passo px, a turno nella corsia 2 e nella 3 (lo slalom) */
function piloni(da, a, passo, prima = 2) {
  const out = []; let c = prima;
  for (let x = da; x < a; x += passo, c = 5 - c) out.push(['pilone', x, c]);
  return out;
}

/* 4 · El puente de la Calle 10 (~60 s): il bivio. Le corsie 0 e 1 salgono sul cavalcavia (la rampa a 45°, il piano alto,
   e dalla cresta, a tutta, il salto lungo con le Ande davanti); le corsie 2 e 3 passano sotto, tra i piloni coi
   graffiti sull'asfalto dipinto a strisce rosse e gialle (lo slalom), con la GoGoldBar nella corsia 3. La camioneta
   prende sempre il ponte. Tra un ponte e l'altro i remix di prima: il semaforo, la bahía con la retro, la tractomula,
   due reductores di fila; il secondo ponte più alto e più lungo (sopra quella da dietro, sotto i piloni più fitti e
   il fango); poi il tratto fitto */
const PUENTE = {
  nome: 'puente', lungo: 24000,
  ponti: [{ dx: 4200, su: 80, alto: 80, piano: 720 }, { dx: 14000, su: 90, alto: 90, piano: 900 }],
  larghe: [[4150, 5100], [13950, 15100]],
  ostacoli: [
    ...sparsi(300, 2200, 260, 61, 0.25),
    ...piloni(4340, 4960, 110, 2),                                                // sotto il primo ponte: lo slalom
    ...sparsi(5600, 6600, 240, 62, 0.25),
    ['hueco', 8200, 1, 18], ['tombino', 8500, 0, 12],
    ...piloni(14150, 14960, 90, 3), ['fango', 14650, 2, 40], ['hueco', 15030, 3, 16],   // sotto il secondo: più fitti, il fango tra due piloni (non sotto uno), la buca dopo
    ...sparsi(15600, 16600, 220, 63, 0.3),
    chiusa('barrera', 17600, 18300, 0), chiusa('barrera', 17600, 18300, 1), ['fango', 17950, 2, 80],
    ['hueco', 19300, 2, 18], ['hueco', 19500, 0, 18], ['tombino', 19800, 1, 12], ['hueco', 20200, 2, 16],
    ...sparsi(21000, 23400, 260, 64, 0.2),
  ],
  strette: [[17600, 18300]],
  reductores: [[2400, 'CALLE 9C SUR'], [12000, 'CALLE 10A'], [12560, 'CALLE 10B']],
  semafori: [{ dx: 7400, modo: 'ciclo', calle: 'CALLE 10 SUR' }],
  baie: [[9000, 10600]],
  traffico: [
    ...flusso(400, 3000, 600, 65),
    { specie: 'taxi', dx: 4400, corsia: 0, vel: 150 },                             // sul primo ponte: un taxi piano
    ...flusso(5500, 7000, 550, 66),
    ...parcheggio(9000, 10600, 67, [[9500, 9700], [10100, 10300]]),
    retro(9600, '#2f7bd6'), retro(10200, '#e8473c', 'taxi'),
    tractomula(10900, 1, 180, '#c8282e', '#2f6ad0'),
    { specie: 'carro', dx: 11600, corsia: 2, vel: 240, colore: '#f4f0ea' },
    daDietro(14300, '#3a3e48'),                                                   // sul secondo ponte (o sotto)
    inchioda('carro', 16000, 1, 240, '#8a1a2a'), daDietro(16500, '#c8282e'),
    tractomula(17200, 2, 185, '#3aa85a'),
    inchioda('taxi', 19000, 0, 245), daDietro(19700, '#1b1b22'), { specie: 'buseta', dx: 20000, corsia: 1, vel: 215, colore: '#2f7bd6' },
    ...flusso(21000, 23200, 650, 68),
  ],
  riprese: [200, 2000, 3800, 5400, 7000, 8800, 10800, 12300, 13600, 15400, 17000, 18700, 20500, 22300],
  ciclovia: [], aperture: [],
  oro: { dx: 4595, corsia: 3 },                    // la GoGoldBar sotto il primo ponte, nella corsia 3 subito dopo il pilone della 2: si prende restando nella 3 fino all'ultimo prima del pilone che viene (frenando un po')
  arte: { seme: 9, cartelli: [[3500, ['PUENTE CALLE 10', 'CENTRO']], [13300, ['CALLE 10', 'EL POBLADO']], [21000, ['AV. LAS VEGAS', 'EL POBLADO']]], aperti: [[5250, 7250, 'quebrada']] },
};

/* 5 · El mural (~40 s): un momento di respiro. La strada si allarga (quattro corsie); prima la unidad deportiva (un tratto
   aperto, le canchas), poi di là al posto dei palazzi il muro di contenimento col murale gigante com'è davvero (la griglia
   al neon verde sul fondo scuro, le lettere 3D d'oro, il cerchio rosso col telefono, il pelado col cappellino blu, il
   robot), poco traffico. Davanti al cerchio rosso il fotografo di strada col treppiede e il cartello FOTO con sopra la
   GoGoldBar: chi gli passa davanti piano si prende la foto col flash e la GoGoldBar (ma la camioneta si avvicina). Poi i
   palazzi, il traffico che cresce (si arriva all'ora di punta); in fondo la chirimía fuori dal café (la terza ripresa
   grossa) */
const MURAL = {
  nome: 'mural', lungo: 16000,
  larghe: [[600, 11000]],
  ostacoli: [
    ...sparsi(400, 2000, 300, 81, 0.15),
    ['hueco', 3800, 1, 16], ['parche', 5200, 2, 24], ['hueco', 7600, 0, 18], ['parche', 8800, 3, 22],
    ...sparsi(11500, 15200, 280, 82, 0.3),
  ],
  traffico: [
    { specie: 'carro', dx: 1200, corsia: 1, vel: 250, colore: '#f4f0ea' },
    { specie: 'taxi', dx: 4200, corsia: 2, vel: 240 },
    daDietro(6800, '#3a3e48'),
    { specie: 'buseta', dx: 8600, corsia: 0, vel: 220, colore: '#3aa85a' },
    ...flusso(11000, 15200, 420, 83),
    inchioda('carro', 12600, 1, 240, '#2f7bd6'),
    daDietro(13800, '#c8282e'),
  ],
  riprese: [200, 2200, 4400, 6600, 8800, 11000, 13200, 15400],
  ciclovia: [], aperture: [],
  foto: { dx: 6790 },                              // il fotografo davanti al pannello di MEDELLIN
  oro: { dx: 6797, corsia: 0, alto: 56 },          // la GoGoldBar appoggiata sul suo cartello FOTO (vola da Vito quando fa la foto)
  arte: { seme: 11, murale: [2400, 9800], aperti: [[450, 2350, 'cancha']], cartelli: [[1500, ['EL POBLADO', 'AV. 80']], [11400, ['CALLE 30', 'EL POBLADO']]], tienda: 15400, insegna: ['CAFE LA CHIRIMIA', '#a8d8c0'] },
};

/* la buseta ferma al paradero (corsia 3) con la freccia accesa: esce nella corsia 2 quando Vito arriva (fa: null, resta
   ferma: la gente che sale) */
const buseta = (dx, colore, fa = { tipo: 'esce' }) => ({ specie: 'buseta', dx, corsia: 3, vel: fa ? 175 : 0, colore, fa });
/* el trancón dell'ora di punta: le tre corsie piene, macchine, taxi, busetas e camion quasi attaccati, quasi fermi (ogni
   corsia al suo passo). Si muovono in blocco (blocco: quelli che compaiono dopo sono già andati avanti quanto gli altri) */
function trancon(da, a, seme, vel = [44, 50, 56]) {
  const out = [];
  for (let c = 0; c < 3; c++) for (let x = da + c * 23, k = 0; x < a; k++) {
    const r = dado(k, seme + c), specie = r < 0.3 ? 'taxi' : r < 0.72 ? 'carro' : r < 0.9 ? 'buseta' : 'camion', w = specie === 'buseta' ? 62 : specie === 'camion' ? 78 : 46;
    out.push({ specie, dx: Math.round(x + w / 2), corsia: c, vel: vel[c], colore: TINTE[Math.floor(dado(k + 3, seme + c) * TINTE.length)], blocco: `trancon${seme}` });
    x += w + 16 + Math.floor(dado(seme + c, k) * 30);
  }
  return out;
}
/* la coda ferma al semaforo rosso, nelle corsie 0-2: dalla riga di stop (in tralice: di là più avanti) all'indietro fino a
   da; in fondo alla corsia 2 la buseta (lì dietro resta la camioneta) */
function coda(da, stop, seme) {
  const out = [];
  for (let c = 0; c < 3; c++) {
    let fronte = stop + [12, 7, 3][c] - Math.floor(dado(c, seme) * 8), k = 0;
    const metti = (specie) => { const w = specie === 'buseta' ? 62 : specie === 'camion' ? 78 : 46; out.push({ specie, dx: Math.round(fronte - w / 2), corsia: c, vel: 0, colore: TINTE[Math.floor(dado(k, seme + c + 5) * TINTE.length)], fa: { tipo: 'coda' } }); fronte -= w + 5 + Math.floor(dado(seme + c, k) * 10); k++; };
    while (fronte - 70 > da) { const r = dado(k, seme + c); metti(r < 0.3 ? 'taxi' : r < 0.72 ? 'carro' : r < 0.86 && c < 2 ? 'buseta' : c < 2 ? 'camion' : 'carro'); }
    if (c === 2) metti('buseta');
  }
  return out;
}

/* 6 · Hora pico / la fuga (~60 s): l'ora di punta, il traffico fitto e più lento, la camioneta vicinissima (l'elastico
   più corto). Le cose nuove, una alla volta e poi insieme:
     la buseta che lascia il paradero (ferma nella fermata con la freccia accesa: quando Vito arriva lo sbuffo nero e il
     clacson, ed entra piano nella corsia 2) · al paradero col traffico accanto (si scappa nella corsia libera, o si frena)
     · il paradero con due busetas e la GoGoldBar in mezzo (ci si infila nella fermata quando la prima esce, e se ne esce
     prima della seconda) · el trancón: le tre corsie quasi ferme, e accanto la ciclovia dove la camioneta non entra (la
     prima fuga) · il taxi del cliente, quella che inchioda, il semaforo, la buseta che esce prima del semaforo, il
     reductor · el lote: il terreno vuoto (un tratto aperto), la vista sulle Ande e la città (poco traffico, quella da dietro) · la
     buseta che esce con quella da dietro che arriva, e con quella che inchioda · los dos buses: il muro di due busetas
     e una tractomula affiancate, piano, su tutte le corsie: si passa solo d'ombra, nello spazio tra le due busetas, e la
     camioneta resta bloccata dietro finché è vicina (la seconda fuga: lontana, fuori dallo schermo, poi si fa largo e
     torna, come sempre); poi il secondo muro.
   Il finale: la coda ferma al semaforo rosso dell'incrocio, nelle corsie 0-2; la corsia 3 è l'uscita per Las Palmas
   (LAS PALMAS dipinto, il cartello verde LAS PALMAS / AEROPUERTO JMC con la targhetta SALIDA). Da qui la moto va da sola
   nell'uscita; la camioneta resta in coda dietro la buseta, col megafono; dalla nariz la camera resta sull'incrocio e Vito
   se ne va giù per l'uscita. Fine del livello */
const HORAPICO = {
  nome: 'horapico', lungo: 24000,
  caccia: { elastico: 150 },                       // la camioneta vicinissima: col gas sempre giù resta a ~300 px (non ~400)
  paraderi: [[2300, 2900], [3900, 4500], [5200, 6040], [12000, 12500], [15700, 16300], [17000, 17600]],
  ostacoli: [
    ...sparsi(200, 1700, 280, 101, 0.2),
    ['hueco', 3300, 1, 16], ['parche', 4800, 0, 22],
    ['hueco', 7900, 3, 16], ['tombino', 9100, 3, 12], ['hueco', 10100, 3, 18],    // nella ciclovia del trancón: si saltano
    ...sparsi(11300, 13800, 300, 102, 0.25),
    ['parche', 14600, 1, 26], ['hueco', 15200, 2, 16],
    ...sparsi(16400, 18200, 280, 103, 0.25),
    ['hueco', 19500, 0, 16], ['parche', 20700, 2, 20],
    ...sparsi(21000, 21900, 260, 104, 0.15),
  ],
  reductores: [[13350, 'CALLE 34']],
  semafori: [{ dx: 12750, modo: 'ciclo', calle: 'CALLE 33' }],
  traffico: [
    ...flusso(300, 1800, 380, 101, true),
    // la buseta che esce dal paradero: da sola, le corsie 0 e 1 libere
    { specie: 'carro', dx: 2100, corsia: 0, vel: 230, colore: '#f4f0ea' },
    buseta(2800, '#3aa85a'),
    // al paradero col traffico accanto: nella corsia 1 una macchina, si scappa nella 0 (o si frena)
    { specie: 'carro', dx: 4150, corsia: 1, vel: 225, colore: '#2f7bd6' }, buseta(4400, '#e8473c'),
    // il paradero con due busetas: la prima esce, la seconda resta (la gente che sale); in mezzo la GoGoldBar
    buseta(5530, '#f08a24'), buseta(5960, '#2f7bd6', null),
    { specie: 'taxi', dx: 4700, corsia: 0, vel: 235, fa: { tipo: 'passeggero', dx: 5350 } },
    ...flusso(6000, 6600, 300, 105, true),
    // el trancón: le tre corsie quasi ferme; accanto la ciclovia
    ...trancon(7150, 9850, 106),
    // il taxi del cliente, quella che inchioda, la buseta che esce prima del semaforo, il semaforo, il reductor
    ...flusso(11300, 13600, 420, 107, true),
    { specie: 'taxi', dx: 11500, corsia: 1, vel: 230, fa: { tipo: 'passeggero', dx: 12000 } },
    inchioda('carro', 11900, 0, 225, '#3a3e48'),
    buseta(12440, '#e8473c'),
    // el lote: poco traffico, quella da dietro
    { specie: 'buseta', dx: 14200, corsia: 0, vel: 205, colore: '#2f7bd6' },
    daDietro(14700, '#f4f0ea'),
    // la buseta che esce con quella da dietro che arriva
    ...flusso(15600, 18000, 460, 108, true),
    daDietro(15800, '#c8282e'), buseta(16240, '#3aa85a'),
    inchioda('carro', 17150, 1, 230, '#8a1a2a'), buseta(17540, '#f08a24'),
    // los dos buses: il muro su tutte le corsie, piano; si passa d'ombra tra le due busetas (la camioneta resta dietro)
    tractomula(18940, 0, 160, '#c8282e', '#e8e6de'),
    { specie: 'buseta', dx: 18900, corsia: 1, vel: 160, colore: '#e8473c' }, { specie: 'buseta', dx: 18900, corsia: 2, vel: 160, colore: '#3aa85a' },
    // il secondo muro (un camion e due busetas, un po' sfalsati)
    { specie: 'camion', dx: 20100, corsia: 0, vel: 165, colore: '#2f7bd6' },
    { specie: 'buseta', dx: 20080, corsia: 1, vel: 165, colore: '#f08a24' }, { specie: 'buseta', dx: 20060, corsia: 2, vel: 165, colore: '#2f7bd6' },
    // il finale: la coda ferma al semaforo rosso dell'incrocio (in fondo alla corsia 2 la buseta)
    ...flusso(21000, 21700, 350, 109, true),
    ...coda(22920, 23110, 110),
  ],
  riprese: [200, 1900, 3400, 5000, 6100, 6700, 7800, 9200, 10600, 11400, 12500, 13200, 14100, 15200, 15600, 16600, 17400, 18300, 19500, 20600, 21300, 22000],
  ciclovia: [[6800, 11000]], aperture: [[6800, 7080], [10840, 11000]],      // (l'entrata larga: il trancón si vede arrivare tardi)
  larghe: [[22050, 24000]],                        // la corsia 3 dell'uscita
  oro: { dx: 5650, corsia: 3 },                    // la GoGoldBar nel paradero, tra le due busetas
  uscita: { fuga: 22300, nariz: 23000, k: 0.22, max: 70, stop: 23110, cartello: 22890, arrivo: 23620, gap: 430, inquadra: -200 },
  arte: { seme: 13, cartelli: [[700, ['LAS PALMAS', 'AEROPUERTO JMC']], [11250, ['CALLE 33', 'CENTRO']], [20500, ['LAS PALMAS', 'AEROPUERTO JMC']]], aperti: [[14000, 15600, 'lote']] },
};

const SEZIONI_DATI = [SALIDA, TALLERES, OBRAS, PUENTE, MURAL, HORAPICO];

/* le sezioni nel mondo: una dopo l'altra dal cancello (x assolute) */
let x0 = CANCELLO;
const SEZIONI = SEZIONI_DATI.map((s) => {
  const a = x0; x0 += s.lungo;
  const red = s.reductores || [], sem = s.semafori || [];
  return {
    nome: s.nome, x0: a, x1: a + s.lungo,
    ostacoli: [...s.ostacoli.map(([tipo, dx, corsia, w]) => ({ tipo, x: a + dx, corsia, w })), ...red.map(([dx]) => ({ tipo: 'reductor', x: a + dx, corsia: 0 }))],
    traffico: s.traffico.map((q) => ({ ...q, x: a + q.dx, fa: q.fa && { ...q.fa, a: a + q.fa.dx, ...(q.fa.entro ? { entro: a + q.fa.entro } : {}) } })),
    riprese: s.riprese.map((dx) => a + dx),
    semafori: sem.map((q) => ({ x: a + q.dx, modo: q.modo, calle: q.calle })), baie: (s.baie || []).map(([p, q]) => [a + p, a + q]),
    oro: s.oro && { x: a + s.oro.dx, corsia: s.oro.corsia, alto: s.oro.alto || 0 }, strette: (s.strette || []).map(([p, q]) => [a + p, a + q]),
    larghe: (s.larghe || []).map(([p, q]) => [a + p, a + q]), foto: s.foto && { x: a + s.foto.dx },
    paraderi: (s.paraderi || []).map(([p, q]) => [a + p, a + q]), caccia: s.caccia,
    uscita: s.uscita && (() => { const u = s.uscita; return { fuga: a + u.fuga, x0: a + u.nariz, k: u.k, max: u.max, stop: a + u.stop, cartello: a + u.cartello, arrivo: a + u.arrivo, gap: u.gap, hold: a + u.nariz + u.inquadra }; })(),
    ponti: (s.ponti || []).map((p) => { const i = a + p.dx; return { inizio: i, cima0: i + p.su, cima1: i + p.su + p.piano, fine: i + 2 * p.su + p.piano, alto: p.alto }; }),
    ciclovia: s.ciclovia.map(([p, q]) => [a + p, a + q]), aperture: s.aperture.map(([p, q]) => [a + p, a + q]),
    arte: { ...s.arte, cartelli: (s.arte.cartelli || []).map(([dx, t]) => [a + dx, t]),
            cruce: [...(s.arte.cruce || []), ...red.map(([dx, calle]) => [dx + 34, calle]), ...sem.map((q) => [q.dx + 30, q.calle])].map(([dx, t]) => [a + dx, t]),   // (le strisce pedonali subito dopo il reductor, dopo la riga di stop)
            reductores: red.map(([dx]) => a + dx), semafori: sem.map((q) => a + q.dx), tienda: s.arte.tienda && a + s.arte.tienda },
    loma: s.loma && (() => { const i = a + s.loma.dx, h = s.loma.alto; return { inizio: i, cima0: i + h, cima1: i + h + s.loma.piano, fine: i + 2 * h + s.loma.piano, alto: h }; })(),
  };
});
const FINE = x0;
const LOME = SEZIONI.map((s) => s.loma).filter(Boolean);
const PONTI = SEZIONI.flatMap((s) => s.ponti);
const USCITA = SEZIONI.map((s) => s.uscita).find(Boolean);        // l'uscita per Las Palmas, in fondo all'ultima sezione
const CHIRIMIA = SEZIONI.filter((s) => s.arte.tienda).pop().arte.tienda;   // gli ultimi musicanti (in fondo al murale)

export const LIVELLO = {
  id: 'guayabal', nome: 'Avenida Guayabal', arrivo: 'Las Palmas', riepilogo: true,
  prossimo: 'laspalmas',                         // dopo il riepilogo, il livello 4: su per Las Palmas, a piedi (la GN resta senza benzina)
  stanze: STANZE,
  stanzeVirtuali: SEZIONI.map((s) => ({ nome: s.nome, x0: s.x0, y0: -330, x1: s.x1, y1: px(23) })),   // (alte: la camera sale sulla loma)
  // i musicanti e l'arrivo dell'avenida (fuori dal mondo a tile): in px. L'arrivo: giù per l'uscita, quando Vito è già uscito dallo schermo
  oggetti: [...SEZIONI.filter((s) => s.arte.tienda).map((s) => ({ tipo: 'musicanti', x: s.arte.tienda, y: 79 })), { tipo: 'arrivo', x: USCITA ? USCITA.arrivo : FINE - 100, y: Y + CORSIE[3] },
            ...SEZIONI.filter((s) => s.oro).map((s) => ({ tipo: 'gogoldbar', x: s.oro.x, y: Y + CORSIE[s.oro.corsia] - s.oro.alto }))],   // (le GoGoldBar: una per sezione, fuori dalla linea veloce)
  quotaMuri: px(1),
  vita: 4,                                       // quella con cui si arriva dal livello 2
  poteri: { dash: true },                        // la giacca del sarto
  giacca: true,
  uscite: [{ x: px(2) + 4, y: Y, livello: 'moda' }],   // dalla plaza si torna al parco del livello 2
  arrivi: { moda: { x: px(7) + 4, y: Y, dir: 1 },
            laspalmas: { x: CHIRIMIA, y: Y + CORSIE[1], dir: 1, moto: true } },   // tornando dal livello 4 (la GN alla fonda): in sella alla chirimía, la camioneta dietro
  musica: 'reggaeton',
  musicanti: ['vallenato', 'bambuco', 'chirimia'],   // fuori dalla tienda in fondo alla sezione 1, fuori dall'estadero in fondo alla 3, fuori dal café in fondo alla 5
  meteoStanze: { parqueadero: 'sereno', salida: 'sereno', talleres: 'sereno', obras: 'sereno', puente: 'sereno', mural: 'sereno', horapico: 'sereno' },
  moto: {
    y: Y, corsie: CORSIE,
    parcheggio: { x: 330 },                      // la GN rossa, nella corsia 0
    cuidador: { x: 360 },
    parco: 190,                                  // fin dove arriva il parco (poi il parcheggio)
    inizioTutorial: 420,                         // se nel parqueadero non c'è più posto per il passo che viene, si riparte da qui
    cancello: CANCELLO,
    reten: { x: CANCELLO + 250, corsia: 2 },     // la camioneta ferma in un retén appena fuori: vede Vito e parte
    sezioni: SEZIONI, fine: FINE, uscita: USCITA,
    lome: LOME, quote: LOME.flatMap((l) => [[l.inizio, 0], [l.cima0, l.alto], [l.cima1, l.alto], [l.fine, 0]]),   // la quota della strada lungo la x
    ponti: PONTI, quotePonte: PONTI.flatMap((p) => [[p.inizio, 0], [p.cima0, p.alto], [p.cima1, p.alto], [p.fine, 0]]),   // la quota in più delle corsie 0 e 1 sul ponte
  },
};
