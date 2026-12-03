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
   In tutto ~4 minuti e 20 di avenida (richiesta dell'utente, 2026-11-30: i lavori molto più corti, ~21 s invece di
   ~60, e le altre sezioni lunghe un po' più corte, togliendo il riempitivo tra un pezzo e l'altro; 2026-12-01: il murale
   da 7400 a 1800 px, e la sua sezione più corta di tanto).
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
     baie      [[da, a]]   la bahía davanti alle officine: il parcheggio ricavato nel marciapiede (il cordolo rientra:
               BAHIA), la corsia 3 lì, con le macchine ferme nei posti dipinti (traffico in corsia 3 a vel 0) e quelle che
               escono in retromarcia (fa: { tipo: 'retro' })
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
/* la bahía davanti alle officine (richiesta dell'utente, 2026-12-01: "le macchine parcheggiate sembrano occupare una corsia
   intera"): non è una corsia ma il parcheggio, ricavato nel marciapiede di qua. Il cordolo rientra di giu px (la corsia 3
   lì è più vicina a noi: le macchine ferme ci stanno dentro tutte, sotto la riga continua della corsia 2, che resta
   libera alla vista), con le punte inclinate lunghe rampa px; i posti dipinti ogni posto px dall'inizio della bahía, e
   ogni macchina ferma sta in un posto (il centro a da + posto, da + 2 posto...) */
const BAHIA = { giu: 11, rampa: 20, posto: 52 };
/* le macchine ferme nella bahía, una per posto (qualcuno vuoto), tranne dove ci sono quelle della retro e i buchi */
function parcheggio(da, a, seme, liberi = []) {
  const out = [];
  for (let x = da + BAHIA.posto, k = 0; x <= a - BAHIA.posto; x += BAHIA.posto, k++) {
    if (dado(k, seme) < 0.22 || liberi.some(([p, q]) => x > p - 30 && x < q + 30)) continue;
    out.push({ specie: dado(seme, k) < 0.3 ? 'taxi' : 'carro', dx: x, corsia: 3, vel: 0, colore: TINTE[Math.floor(dado(k, seme + 9) * TINTE.length)] });
  }
  return out;
}
const daDietro = (dx, colore = '#2a2e3a') => ({ specie: 'carro', dx, corsia: 0, vel: 560, colore, fa: { tipo: 'daDietro' } });

/* 1 · La salida (~57 s): viale largo. Gas, freno, corsie; huecos e rattoppi; la camioneta c'è. Una cosa nuova alla volta,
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
  nome: 'salida', lungo: 24100,
  ostacoli: [
    ['cono', 196, 2], ['cono', 210, 2],                                           // i coni del retén, davanti alla camioneta ferma
    ...sparsi(700, 1900, 260, 1, 0.25),
    // il ritmo delle buche: una corsia dopo l'altra
    ['hueco', 3300, 0, 18], ['parche', 3340, 2, 24], ['hueco', 3520, 1, 18], ['hueco', 3740, 2, 18], ['hueco', 3960, 1, 16], ['hueco', 4180, 0, 18], ['parche', 4200, 2, 20],
    // il primo tombino, da solo
    ['parche', 4980, 0, 18], ['tombino', 5150, 1, 12], ['parche', 5300, 2, 22],
    ...sparsi(5550, 6600, 300, 2, 0),
    ['hueco', 9500, 3, 16],                                                       // nella ciclovia
    ...sparsi(10600, 10950, 120, 3, 0),
    // due corsie chiuse: il tombino e la buca affiancati (nella terza c'è una macchina: si salta)
    ['tombino', 11160, 0, 12], ['hueco', 11180, 1, 18],
    ['parche', 12200, 2, 20], ['hueco', 12500, 0, 16],
    // quella che inchioda, e il tombino dove si scapperebbe
    ['tombino', 13660, 0, 12], ['hueco', 13740, 2, 16],
    ...sparsi(15500, 16000, 160, 4, 0.2),
    ['hueco', 16300, 1, 18], ['hueco', 16650, 0, 16], ['parche', 16800, 1, 22], ['hueco', 17050, 2, 18], ['tombino', 17300, 1, 12],
    // la strada rotta: le buche a scacchi su tutte e tre le corsie, con le macchine in mezzo (salti e corsie a tempo)
    ['hueco', 19100, 0, 18], ['hueco', 19140, 2, 16], ['hueco', 19400, 1, 20], ['parche', 19430, 0, 24], ['hueco', 19680, 0, 16], ['hueco', 19700, 2, 18],
    ['hueco', 19980, 1, 18], ['tombino', 20240, 0, 12], ['hueco', 20260, 2, 16], ['hueco', 20550, 1, 20], ['parche', 20580, 2, 22], ['hueco', 20850, 0, 18], ['hueco', 20870, 1, 16],
    ...sparsi(20950, 21400, 220, 5, 0),
    ...sparsi(22950, 23200, 260, 6, 0.2),
  ],
  reductores: [[7400, 'CALLE 4 SUR'], [15100, 'CALLE 6 SUR'], [18600, 'CALLE 7 SUR']],
  traffico: [
    ...flusso(900, 1800, 700, 1),
    inchioda('carro', 2200, 1, 230, '#f4f0ea'),                                   // la prima che inchioda: da sola, con le corsie libere
    { specie: 'taxi', dx: 3200, corsia: 2, vel: 250 },
    { specie: 'carro', dx: 4600, corsia: 0, vel: 260, colore: '#3aa85a' },
    daDietro(5600),                                                               // la prima da dietro: da sola
    // la ciclovia: il blocco lento su tutte e tre le corsie (affiancati, a 180-190: dopo un po' si sfilacciano)
    { specie: 'buseta', dx: 8100, corsia: 0, vel: 230, colore: '#2f7bd6' },
    { specie: 'carro', dx: 8850, corsia: 0, vel: 192, colore: '#3a3e48' },
    { specie: 'buseta', dx: 8840, corsia: 1, vel: 188, colore: '#e8473c' },
    { specie: 'camion', dx: 8830, corsia: 2, vel: 184, colore: '#e8742a' },
    { specie: 'carro', dx: 10650, corsia: 2, vel: 250, colore: '#2f7bd6' },       // nella corsia libera accanto al tombino e alla buca
    // quella da dietro, col camion lento accanto
    { specie: 'camion', dx: 11500, corsia: 1, vel: 205, colore: '#2f7bd6' },
    daDietro(11900, '#c8282e'),
    inchioda('carro', 13250, 1, 240, '#8a1a2a'),                                  // quella che inchioda (di là il tombino, di qua la buca)
    inchioda('taxi', 14400, 2, 240),                                              // il reductor subito dopo una che inchioda
    { specie: 'carro', dx: 14600, corsia: 0, vel: 270, colore: '#f4f0ea' },
    // il tratto fitto
    { specie: 'buseta', dx: 15550, corsia: 1, vel: 215, colore: '#3aa85a' },
    { specie: 'taxi', dx: 15900, corsia: 2, vel: 240, fa: { tipo: 'passeggero', dx: 16550 } },   // il taxi che inchioda per un cliente (la freccia prima)
    inchioda('carro', 16450, 0, 245, '#3a3e48'),
    daDietro(16900, '#1b1b22'),
    ...flusso(17400, 17900, 500, 2),
    daDietro(17750, '#f4f0ea'),                                                   // il reductor con quella da dietro che arriva
    // la strada rotta
    { specie: 'taxi', dx: 18900, corsia: 1, vel: 240 },
    { specie: 'carro', dx: 19500, corsia: 2, vel: 230, colore: '#e8473c' },
    daDietro(19900, '#3a3e48'),
    { specie: 'buseta', dx: 20300, corsia: 1, vel: 215, colore: '#2f7bd6' },
  ],
  riprese: [40, 1400, 3100, 5500, 6900, 8000, 10700, 11700, 13000, 14500, 15600, 17500, 18900, 20100, 21000, 22900, 23400],
  ciclovia: [[8000, 10600]], aperture: [[8000, 8100], [10500, 10600]],
  loma: { dx: 21600, alto: 220, piano: 760 },      // la loma: su a 45° fino a 220 px, il piano in cima (il mirador col panorama), giù a 45°
  arte: { seme: 3, cartelli: [[480, ['TERMINAL DEL SUR', 'EL POBLADO']], [4500, ['BARRIO GUAYABAL', 'AEROPUERTO']], [12000, ['PLAZA MAYORISTA', 'CRISTO REY']], [21050, ['LOMA DEL GUAYABAL', 'MIRADOR']]],
          cruce: [[1150, 'CALLE 2 SUR']], tienda: 23600, aperti: [[4900, 6900, 'lote']] },
};

/* 2 · Los talleres (~53 s): officine e ricambi di là (AUTOMOTRIZ, BATERÍAS, RECTIFICADORA...), di qua la bahía dove i
   mecánicos lasciano le macchine. Le cose nuove, una alla volta e poi insieme:
     la macchina che esce in retromarcia dalla bahía (le luci bianche e il bip prima: resta ferma un momento nella corsia
     2) · la tractomula verso la Mayorista, lunga e lenta, da sorpassare al momento giusto (due affiancate sfalsate, e
     quella da dietro che arriva nella corsia libera) · il reductor con la tractomula che rallenta davanti · il primo
     semaforo col conto alla rovescia (a tutta si passa col giallo) · la retro accanto alla tractomula, la retro con quella
     che inchioda · il secondo semaforo, che scatta rosso quando si arriva: le macchine ferme alla riga, il traffico che
     attraversa (fermarsi, passare tra uno e l'altro, o d'ombra) · il tratto fitto · l'ultimo reductor.
   Nella bahía un buco tra le macchine ferme (ci si entra dalla corsia 2 e se ne esce prima della prossima; la GoGoldBar
   che c'era è stata tolta, troppo in vista: utente 2026-12-03) */
const TALLERES = {
  nome: 'talleres', lungo: 22100,
  ostacoli: [
    ...sparsi(300, 1400, 240, 21, 0.2),
    ['hueco', 2700, 0, 18], ['hueco', 2900, 1, 16], ['parche', 3500, 0, 22], ['hueco', 4200, 0, 16], ['parche', 4300, 1, 20],
    ...sparsi(5000, 6900, 300, 22, 0.25),
    ['hueco', 8200, 2, 18], ['tombino', 8700, 0, 12],
    ...sparsi(12000, 12600, 200, 23, 0),
    ['hueco', 13600, 1, 18], ['parche', 13700, 0, 22], ['hueco', 15400, 2, 16], ['hueco', 15700, 0, 18],
    ...sparsi(17200, 18200, 220, 24, 0.3),
    ['hueco', 19700, 0, 18], ['tombino', 20100, 1, 12], ['hueco', 20600, 2, 16],
    ...sparsi(21500, 21700, 260, 25, 0.2),
  ],
  reductores: [[9400, 'CALLE 7A SUR'], [21200, 'CALLE 9A SUR']],
  semafori: [{ dx: 11400, modo: 'giallo', calle: 'CALLE 8 SUR' }, { dx: 17000, modo: 'rosso', calle: 'CALLE 9 SUR' }],
  baie: [[400, 6200], [8700, 9100], [9900, 11100], [11700, 15900], [17600, 20800]],
  traffico: [
    ...parcheggio(400, 6200, 31, [[1500, 1700], [3200, 3400], [3800, 4000], [4500, 4700]]),
    retro(1600),                                                                  // la prima che esce in retromarcia: da sola
    retro(3300, '#2f7bd6'), retro(3900, '#e8473c', 'taxi'), retro(4600, '#3a3e48'),   // tre di fila
    { specie: 'carro', dx: 2400, corsia: 0, vel: 260, colore: '#3aa85a' },
    tractomula(5800, 1, 175),                                                    // la prima tractomula: da sola
    // due tractomulas sfalsate, e quella da dietro nella corsia libera
    tractomula(7100, 1, 180, '#2f7bd6', '#f4c040'), tractomula(7450, 2, 172, '#3aa85a'),
    daDietro(7950, '#3a3e48'),
    tractomula(8900, 1, 185, '#e8742a', '#d8d8d0'),                              // davanti al reductor: rallenta
    ...parcheggio(9900, 11100, 32, [[10100, 10300]]),
    retro(10200, '#8a1a2a'), tractomula(9800, 1, 180, '#c8282e', '#2f6ad0'),     // la retro accanto alla tractomula
    // il primo semaforo (giallo): poco traffico
    { specie: 'taxi', dx: 10900, corsia: 0, vel: 250 },
    ...parcheggio(11700, 15900, 33, [[11900, 12600], [13050, 13250], [14700, 14900]]),
    inchioda('carro', 12800, 0, 245, '#f4f0ea'), retro(13150, '#2f7bd6'),        // la retro con quella che inchioda
    daDietro(14300, '#c8282e'),
    retro(14800, '#3a3e48', 'taxi'), tractomula(14600, 0, 178, '#2f7bd6'),
    // il secondo semaforo (rosso): le macchine che ci arrivano e si fermano alla riga
    { specie: 'buseta', dx: 16300, corsia: 0, vel: 230, colore: '#e8473c' }, { specie: 'carro', dx: 16360, corsia: 1, vel: 235, colore: '#f4f0ea' },
    { specie: 'taxi', dx: 16150, corsia: 1, vel: 225 },
    // il tratto fitto
    ...parcheggio(17600, 20800, 34, [[18300, 18500], [19900, 20100]]),
    tractomula(18100, 0, 176, '#c8282e', '#f4c040'), retro(18400, '#e8473c'),
    inchioda('carro', 19300, 1, 240, '#3a3e48'), retro(20000, '#f4f0ea', 'taxi'),
    daDietro(20200, '#1b1b22'), { specie: 'buseta', dx: 20500, corsia: 1, vel: 220, colore: '#2f7bd6' },
  ],
  riprese: [200, 2200, 5200, 6800, 8600, 10500, 12500, 14000, 15900, 17200, 19100, 21000],
  ciclovia: [], aperture: [],
  // (la GoGoldBar qui era troppo in vista, in mezzo alla corsia: tolta, utente 2026-12-03)
  arte: { seme: 5, talleres: true, cartelli: [[600, ['PLAZA MAYORISTA', 'ITAGUI']], [13900, ['CALLE 10', 'EL POBLADO']]], aperti: [[6400, 8450, 'bodega']] },
};

/* chiudere una corsia coi lavori (le barriere, o i coni) da da ad a */
const chiusa = (tipo, da, a, corsia) => [tipo, Math.round((da + a) / 2), corsia, a - da];

/* 3 · Las obras del Metroplús (~21 s; erano ~60: richiesta dell'utente, 2026-11-30, i lavori molto più corti): sullo
   spartitraffico i lavori della linea (la rete verde, le escavatrici, i tubi, OBRA METROPLUS); in strada le barriere
   (e i coni prima) che chiudono le corsie. Le cose nuove, una alla volta, e poi i due salti grossi:
     la strettoia (due corsie chiuse dalle barriere: la camioneta, larga, ci va piano) · il fango (rallenta, schizza) ·
     la rampa di terra (il primo salto vero: atterrare dritti) · la rampa davanti alla zanja (lo scavo: ci si cade
     dentro, va saltato dalla rampa) · due rampe sfalsate col fango in mezzo, davanti al lote dei lavori · il salto lungo
     sopra la zanja grande.
   La GoGoldBar in aria, alta sopra la corsia 0: la si prende solo saltando a tutta dalla rampa lì sotto.
   In fondo, finiti i lavori, il trío fuori dall'estadero (la seconda ripresa grossa) */
const OBRAS = {
  nome: 'obras', lungo: 8900,
  ostacoli: [
    ...sparsi(200, 560, 260, 41, 0.2),
    chiusa('conos', 400, 600, 0),                                                  // i coni prima delle barriere
    chiusa('barrera', 600, 1400, 0), chiusa('barrera', 600, 1400, 1),             // la prima strettoia
    ['fango', 2200, 1, 70],                                                        // il primo fango
    ['rampaT', 3000, 1],                                                           // la prima rampa di terra
    chiusa('barrera', 4100, 4900, 0), chiusa('barrera', 4100, 4900, 2), ['rampaT', 4300, 1], ['zanja', 4410, 1, 100],   // la rampa e la zanja
    ['rampaT', 5900, 0], ['fango', 6120, 1, 90], ['rampaT', 6450, 2], ['fango', 6680, 1, 80],      // due rampe sfalsate
    chiusa('barrera', 7300, 8200, 0), chiusa('barrera', 7300, 8200, 2), ['rampaT', 7450, 1], ['zanja', 7600, 1, 200],   // il salto lungo
    ...sparsi(8300, 8700, 260, 44, 0.1),
  ],
  strette: [[600, 1400], [4100, 4900], [7300, 8200]],
  traffico: [
    { specie: 'carro', dx: 1800, corsia: 0, vel: 255, colore: '#f4f0ea' },
    daDietro(3400, '#3a3e48'),
    { specie: 'taxi', dx: 5400, corsia: 1, vel: 240 },
    ...flusso(8300, 8700, 500, 46),
  ],
  riprese: [200, 2000, 3400, 5300, 7100, 8400],
  ciclovia: [], aperture: [],
  oro: { dx: 6090, corsia: 0, alto: 86 },          // la GoGoldBar in aria, sopra la rampa della corsia 0 (solo a tutta ci si arriva)
  arte: { seme: 7, obras: true, cartelli: [[300, ['CALLE 10', 'EL POBLADO']], [2600, ['METROPLUS', 'ESTACION GUAYABAL']]], tienda: 8400, insegna: ['ESTADERO EL TRIO', '#e8a8b8'], aperti: [[4900, 6900, 'obra']] },
};

/* i piloni sotto il piano del ponte: uno ogni passo px, a turno nella corsia 2 e nella 3 (lo slalom) */
function piloni(da, a, passo, prima = 2) {
  const out = []; let c = prima;
  for (let x = da; x < a; x += passo, c = 5 - c) out.push(['pilone', x, c]);
  return out;
}

/* 4 · El puente de la Calle 10 (~52 s): il bivio. Le corsie 0 e 1 salgono sul cavalcavia (la rampa a 45°, il piano alto,
   e dalla cresta, a tutta, il salto lungo con le Ande davanti); le corsie 2 e 3 passano sotto, tra i piloni coi
   graffiti sull'asfalto dipinto a strisce rosse e gialle (lo slalom). La camioneta
   prende sempre il ponte. Tra un ponte e l'altro i remix di prima: il semaforo, la bahía con la retro, la tractomula,
   due reductores di fila; il secondo ponte più alto e più lungo (sopra quella da dietro, sotto i piloni più fitti e
   il fango); poi il tratto fitto */
const PUENTE = {
  nome: 'puente', lungo: 21800,
  ponti: [{ dx: 4200, su: 80, alto: 80, piano: 720 }, { dx: 13600, su: 90, alto: 90, piano: 900 }],
  larghe: [[4150, 5100], [13550, 14700]],
  ostacoli: [
    ...sparsi(300, 2200, 260, 61, 0.25),
    ...piloni(4340, 4960, 110, 2),                                                // sotto il primo ponte: lo slalom
    ...sparsi(5600, 6600, 240, 62, 0.25),
    ['hueco', 8200, 1, 18], ['tombino', 8500, 0, 12],
    ...piloni(13750, 14560, 90, 3), ['fango', 14250, 2, 40], ['hueco', 14630, 3, 16],   // sotto il secondo: più fitti, il fango tra due piloni (non sotto uno), la buca dopo
    ...sparsi(15200, 16200, 220, 63, 0.3),
    chiusa('barrera', 17200, 17900, 0), chiusa('barrera', 17200, 17900, 1), ['fango', 17550, 2, 80],
    ['hueco', 18900, 2, 18], ['hueco', 19100, 0, 18], ['tombino', 19400, 1, 12], ['hueco', 19800, 2, 16],
    ...sparsi(20600, 21200, 260, 64, 0.2),
  ],
  strette: [[17200, 17900]],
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
    daDietro(13900, '#3a3e48'),                                                   // sul secondo ponte (o sotto)
    inchioda('carro', 15600, 1, 240, '#8a1a2a'), daDietro(16100, '#c8282e'),
    tractomula(16800, 2, 185, '#3aa85a'),
    inchioda('taxi', 18600, 0, 245), daDietro(19300, '#1b1b22'), { specie: 'buseta', dx: 19600, corsia: 1, vel: 215, colore: '#2f7bd6' },
    ...flusso(20600, 21000, 650, 68),
  ],
  riprese: [200, 2000, 3800, 5400, 7000, 8800, 10800, 12300, 13200, 15000, 16600, 18300, 20100],
  ciclovia: [], aperture: [],
  // (la GoGoldBar sotto il primo ponte, in corsia 3, era troppo in vista: tolta, utente 2026-12-03)
  arte: { seme: 9, cartelli: [[3500, ['PUENTE CALLE 10', 'CENTRO']], [13100, ['CALLE 10', 'EL POBLADO']], [20600, ['AV. LAS VEGAS', 'EL POBLADO']]], aperti: [[5250, 7250, 'quebrada']] },
};

/* 5 · El mural (~25 s): un momento di respiro. La strada si allarga (quattro corsie); prima la unidad deportiva (un tratto
   aperto, le canchas), poi di là al posto dei palazzi il muro di contenimento col murale (rifatto su richiesta
   dell'utente, 2026-12-01: "il graffito enorme è orribile, fallo più corto e cambia il disegno": da 7400 a 1800 px, un
   pezzo solo alla maniera della Comuna 13, arte/guayabal.js murale()): il sole al centro coi raggi su tutto il muro, la
   montagna con le case della comuna, il colibrí e l'heliconia, GUAYABAL, l'orchidea e le mariposas amarillas, la faccia
   della donna coi fiori nei capelli, il metrocable col tucano. Poco traffico. Davanti alla faccia il fotografo di strada
   col treppiede e il cartello FOTO con sopra la GoGoldBar: chi gli passa davanti piano si prende la foto col flash e la
   GoGoldBar (ma la camioneta si avvicina, e subito dopo arriva quella da dietro). Poi i palazzi, il traffico che cresce
   (si arriva all'ora di punta); in fondo la chirimía fuori dal café (la terza ripresa grossa). Accorciando il murale la
   sezione è più corta di 5600 px (era 16000): quello che c'era dopo il murale è venuto avanti tale e quale */
const MURAL = {
  nome: 'mural', lungo: 10400,
  larghe: [[600, 5400]],
  ostacoli: [
    ...sparsi(400, 2000, 300, 81, 0.15),
    ['hueco', 2700, 0, 18], ['parche', 3700, 2, 24], ['hueco', 4500, 1, 16], ['parche', 5000, 3, 22],
    ...sparsi(5900, 9600, 280, 82, 0.3),
  ],
  traffico: [
    { specie: 'carro', dx: 1200, corsia: 1, vel: 250, colore: '#f4f0ea' },
    { specie: 'taxi', dx: 2600, corsia: 2, vel: 240 },
    daDietro(3265, '#3a3e48'),                                                    // passato il fotografo (chi ha rallentato per la foto la sente arrivare)
    { specie: 'buseta', dx: 4800, corsia: 0, vel: 220, colore: '#3aa85a' },
    ...flusso(5400, 9600, 420, 83),
    inchioda('carro', 7000, 1, 240, '#2f7bd6'),
    daDietro(8200, '#c8282e'),
  ],
  riprese: [200, 2200, 4400, 6200, 7800, 9800],
  ciclovia: [], aperture: [],
  foto: { dx: 3255 },                              // il fotografo davanti al murale: la faccia gli sta dietro, un po' a destra (al centro del muro)
  oro: { dx: 3262, corsia: 0, alto: 56 },          // la GoGoldBar appoggiata sul suo cartello FOTO (vola da Vito quando fa la foto)
  arte: { seme: 11, murale: [2400, 4200], aperti: [[450, 2350, 'cancha']], cartelli: [[1500, ['EL POBLADO', 'AV. 80']], [5800, ['CALLE 30', 'EL POBLADO']]], tienda: 9800, insegna: ['CAFE LA CHIRIMIA', '#a8d8c0'] },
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

/* 6 · Hora pico / la fuga (~53 s): l'ora di punta, il traffico fitto e più lento, la camioneta vicinissima (l'elastico
   più corto). Le cose nuove, una alla volta e poi insieme:
     la buseta che lascia il paradero (ferma nella fermata con la freccia accesa: quando Vito arriva lo sbuffo nero e il
     clacson, ed entra piano nella corsia 2) · al paradero col traffico accanto (si scappa nella corsia libera, o si frena)
     · il paradero con due busetas (ci si infila nella fermata quando la prima esce, e se ne esce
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
  nome: 'horapico', lungo: 22400,
  caccia: { elastico: 150 },                       // la camioneta vicinissima: col gas sempre giù resta a ~300 px (non ~400)
  paraderi: [[1300, 1900], [2900, 3500], [4200, 5040], [11000, 11500], [14700, 15300], [16000, 16600]],
  ostacoli: [
    ...sparsi(200, 700, 280, 101, 0.2),
    ['hueco', 2300, 1, 16], ['parche', 3800, 0, 22],
    ['hueco', 6900, 3, 16], ['tombino', 8100, 3, 12], ['hueco', 9100, 3, 18],    // nella ciclovia del trancón: si saltano
    ...sparsi(10300, 12800, 300, 102, 0.25),
    ['parche', 13600, 1, 26], ['hueco', 14200, 2, 16],
    ...sparsi(15400, 17200, 280, 103, 0.25),
    ['hueco', 18500, 0, 16], ['parche', 19700, 2, 20],
    ...sparsi(19800, 20300, 260, 104, 0.15),
  ],
  reductores: [[12350, 'CALLE 34']],
  semafori: [{ dx: 11750, modo: 'ciclo', calle: 'CALLE 33' }],
  traffico: [
    ...flusso(300, 800, 380, 101, true),
    // la buseta che esce dal paradero: da sola, le corsie 0 e 1 libere
    { specie: 'carro', dx: 1100, corsia: 0, vel: 230, colore: '#f4f0ea' },
    buseta(1800, '#3aa85a'),
    // al paradero col traffico accanto: nella corsia 1 una macchina, si scappa nella 0 (o si frena)
    { specie: 'carro', dx: 3150, corsia: 1, vel: 225, colore: '#2f7bd6' }, buseta(3400, '#e8473c'),
    // il paradero con due busetas: la prima esce, la seconda resta (la gente che sale)
    buseta(4530, '#f08a24'), buseta(4960, '#2f7bd6', null),
    { specie: 'taxi', dx: 3700, corsia: 0, vel: 235, fa: { tipo: 'passeggero', dx: 4350 } },
    ...flusso(5000, 5600, 300, 105, true),
    // el trancón: le tre corsie quasi ferme; accanto la ciclovia
    ...trancon(6150, 8850, 106),
    // il taxi del cliente, quella che inchioda, la buseta che esce prima del semaforo, il semaforo, il reductor
    ...flusso(10300, 12600, 420, 107, true),
    { specie: 'taxi', dx: 10500, corsia: 1, vel: 230, fa: { tipo: 'passeggero', dx: 11000 } },
    inchioda('carro', 10900, 0, 225, '#3a3e48'),
    buseta(11440, '#e8473c'),
    // el lote: poco traffico, quella da dietro
    { specie: 'buseta', dx: 13200, corsia: 0, vel: 205, colore: '#2f7bd6' },
    daDietro(13700, '#f4f0ea'),
    // la buseta che esce con quella da dietro che arriva
    ...flusso(14600, 17000, 460, 108, true),
    daDietro(14800, '#c8282e'), buseta(15240, '#3aa85a'),
    inchioda('carro', 16150, 1, 230, '#8a1a2a'), buseta(16540, '#f08a24'),
    // los dos buses: il muro su tutte le corsie, piano; si passa d'ombra tra le due busetas (la camioneta resta dietro)
    tractomula(17940, 0, 160, '#c8282e', '#e8e6de'),
    { specie: 'buseta', dx: 17900, corsia: 1, vel: 160, colore: '#e8473c' }, { specie: 'buseta', dx: 17900, corsia: 2, vel: 160, colore: '#3aa85a' },
    // il secondo muro (un camion e due busetas, un po' sfalsati)
    { specie: 'camion', dx: 19100, corsia: 0, vel: 165, colore: '#2f7bd6' },
    { specie: 'buseta', dx: 19080, corsia: 1, vel: 165, colore: '#f08a24' }, { specie: 'buseta', dx: 19060, corsia: 2, vel: 165, colore: '#2f7bd6' },
    // il finale: la coda ferma al semaforo rosso dell'incrocio (in fondo alla corsia 2 la buseta)
    ...flusso(19800, 20100, 350, 109, true),
    ...coda(21320, 21510, 110),
  ],
  riprese: [200, 900, 2400, 4000, 5100, 5700, 6800, 8200, 9600, 10400, 11500, 12200, 13100, 14200, 14600, 15600, 16400, 17300, 18500, 19600, 20400],
  ciclovia: [[5800, 10000]], aperture: [[5800, 6080], [9840, 10000]],      // (l'entrata larga: il trancón si vede arrivare tardi)
  larghe: [[20450, 22400]],                        // la corsia 3 dell'uscita
  // (la GoGoldBar qui era troppo in vista, in mezzo alla corsia: tolta, utente 2026-12-03)
  uscita: { fuga: 20700, nariz: 21400, k: 0.22, max: 70, stop: 21510, cartello: 21290, arrivo: 22020, gap: 430, inquadra: -200 },
  arte: { seme: 13, cartelli: [[700, ['LAS PALMAS', 'AEROPUERTO JMC']], [10250, ['CALLE 33', 'CENTRO']], [19500, ['LAS PALMAS', 'AEROPUERTO JMC']]], aperti: [[13000, 14600, 'lote']] },
};

const SEZIONI_DATI = [SALIDA, TALLERES, OBRAS, PUENTE, MURAL, HORAPICO];

/* le sezioni nel mondo: una dopo l'altra dal cancello (x assolute) */
let x0 = CANCELLO;
/* dove sta una macchina ferma nella bahía (corsia 3): nel posto dipinto più vicino (anche quelle della retro) */
const nelPosto = (s, q) => {
  const b = q.corsia === 3 && (s.baie || []).find(([p, r]) => q.dx > p && q.dx < r);
  return b ? b[0] + BAHIA.posto * Math.max(1, Math.min(Math.floor((b[1] - b[0]) / BAHIA.posto) - 1, Math.round((q.dx - b[0]) / BAHIA.posto))) : q.dx;
};
const inBahia = (s, dx) => (s.baie || []).some(([p, q]) => dx > p + BAHIA.rampa && dx < q - BAHIA.rampa);
const SEZIONI = SEZIONI_DATI.map((s) => {
  const a = x0; x0 += s.lungo;
  const red = s.reductores || [], sem = s.semafori || [];
  return {
    nome: s.nome, x0: a, x1: a + s.lungo,
    ostacoli: [...s.ostacoli.map(([tipo, dx, corsia, w]) => ({ tipo, x: a + dx, corsia, w })), ...red.map(([dx]) => ({ tipo: 'reductor', x: a + dx, corsia: 0 }))],
    traffico: s.traffico.map((q) => ({ ...q, x: a + nelPosto(s, q), fa: q.fa && { ...q.fa, a: a + q.fa.dx, ...(q.fa.entro ? { entro: a + q.fa.entro } : {}) } })),
    riprese: s.riprese.map((dx) => a + dx),
    semafori: sem.map((q) => ({ x: a + q.dx, modo: q.modo, calle: q.calle })), baie: (s.baie || []).map(([p, q]) => [a + p, a + q]),
    oro: s.oro && { x: a + s.oro.dx, corsia: s.oro.corsia, alto: s.oro.alto || 0, giu: s.oro.corsia === 3 && inBahia(s, s.oro.dx) ? BAHIA.giu : 0 }, strette: (s.strette || []).map(([p, q]) => [a + p, a + q]),   // (la GoGoldBar nella bahía: più giù, come la corsia 3 lì)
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
            ...SEZIONI.filter((s) => s.oro).map((s) => ({ tipo: 'gogoldbar', x: s.oro.x, y: Y + CORSIE[s.oro.corsia] - s.oro.alto + s.oro.giu }))],   // (le GoGoldBar: una per sezione, fuori dalla linea veloce)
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
    y: Y, corsie: CORSIE, bahia: BAHIA,          // (la bahía: il cordolo che rientra, i posti)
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
