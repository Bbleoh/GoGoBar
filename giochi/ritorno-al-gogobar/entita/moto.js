/* ════════════════════════════════════════════════════════════════
   IN MOTO (livello 3): la GN 125 rossa di Vito, il traffico a corsie, la camioneta di Migración che lo insegue, il
   tutorial nel parqueadero. Quando Vito è in sella questo modulo prende il posto di aggiornaVito: la x e la y di Vito
   seguono la moto, così la camera, i musicanti, l'arrivo e tutto il resto del gioco continuano a funzionare.
   La strada si vede di lato, con tre corsie in profondità (dy 0, 11, 22) più la ciclovia (34) dove c'è; dove la strada
   sale (la loma: M.quote, la quota della strada lungo la x) tutte le corsie salgono insieme.
     → gas (la moto ha peso: parte con una piccola impennata), ← freno; ↑ ↓ cambia corsia; spazio un saltello (tenuto,
     un po' più alto); in aria ← alza il muso, → lo abbassa: atterrare dritti (paralleli alla strada dove si cade) tiene la
     velocità e dà una spinta, di muso o di coda si sbanda e si rallenta (non si cade). In aria la moto torna piano dritta
     da sola; il gas tenuto dal salto l'aiuta a scendere fino a dritta (non oltre). Sopra Vito, in aria, la livella: la
     lancetta è la moto rispetto alla strada dove atterrerà, verde dentro la finestra buona.
     shift il dash-ombra (la giacca del sarto): d'ombra si passa attraverso tutto, anche tra due veicoli affiancati.
     Niente flash, niente arepas.
   In salita si perde velocità (serve slancio o gas), in discesa se ne prende; in cima, dove la strada scende di colpo,
   chi va forte vola.
   Tamponare un veicolo (il muso di Vito nel didietro di uno nella sua corsia, anche quello che inchioda) la prima volta
   è solo una botta: si rallenta di colpo, si sbanda, si rimbalza un po' indietro; per 5 s si è fragili (la moto fuma e
   lampeggia rossa, nell'HUD la vita che si perderebbe lampeggia incrinata) e un'altra botta così è cadere. Si cade
   (una vita, e si riparte dall'ultima ripresa) anche investiti da quello che arriva da dietro a tutta e non frena, in un
   tombino aperto, in una fila di coni, e sul reductor (il policía acostado gigante, di traverso su tutte le corsie)
   preso per terra a tutta (meno forte è una botta; lo si salta, o ci si fa lanciare: il calcio); finite le vite, dagli
   ultimi musicanti.
   Gli altri veicoli che arrivano da dietro frenano e suonano. Cambiare corsia addosso a qualcuno non si può.
   La camioneta sta dietro a elastico: guidando bene la distanza resta o cresce, gli errori la accorciano. Il traffico la
   ferma (non passa dove passa una moto: né la ciclovia né d'ombra), la salita la rallenta. Si sente senza misure: la
   sirena (più forte e più acuta quando è vicina), il rosso e blu sul bordo sinistro, il megafono; vicinissima entra
   nell'inquadratura. Presi: ¡DEPORTADO!, e si torna agli ultimi musicanti con la camioneta di nuovo lontana.
   La fuga (M.uscita, in fondo all'avenida): la moto va da sola nella corsia 3, l'uscita per Las Palmas, la camioneta resta
   in coda al semaforo rosso dietro una buseta col megafono, la camera si ferma sull'incrocio e Vito esce giù dallo schermo.
   Tutti i numeri da tarare stanno in PARAMETRI_MOTO (px, secondi).
   creaMoto(L, g) → { inSella, aggiorna(dt) (true se ha mosso lui Vito), camera(dt, subito), disegnaFondo, disegnaStrada,
                      disegnaSopra, disegnaHUD, muto(), stato }
   g = { vito, input, audio, ambiente, ev, avvisa, dissolvi, cam, STANZE, polvere, scintille, nuvoletta, testoGrande, lingotti }
════════════════════════════════════════════════════════════════ */
import { cuociSella, SELLA, motoSola, vitoInVolo, camioneta, CAMIONETA, SPRITE_CUIDADOR, cono as spriteCono, rampa as spriteRampa, contorno, tractomula, ALTO_TRACTOMULA, frontale, rampaTerra, barrera } from '../sprite/moto.js';
import { VEICOLI } from '../arte/traffico.js';
import { creaScenario, profilo, rientro, casetaParadero, cartelloBahia } from '../arte/guayabal.js';
import { creaSuoniMoto } from '../motore/sirena.js';
import { tr, D, tx } from '../motore/lingua.js';
import { scrivi } from '../arte/scena.js';
import { L, A } from '../motore/schermo.js';

export const PARAMETRI_MOTO = {
  vMax: 420, vTutorial: 190,      // px/s (in orizzontale) col gas tenuto, in quinta (nel parqueadero di meno)
  marce: [[0, 520], [120, 400], [215, 290], [295, 150], [360, 80]],   // le marce: da che velocità (con vMax 420) e quanto tira (px/s²): forte in basso, lunga in alto
  cambio: 0.09,                   // il cambio di marcia: per un attimo tira poco (il motore cala di giri, il fumo)
  freno: 720, attrito: 60,        // la frenata, e quanto cala senza gas né freno
  sovraMax: 100, sovraCala: 90,   // oltre vMax (le spinte: atterraggi dritti, il dash, la discesa) e quanto in fretta torna giù
  pendio: 260,                    // la gravità lungo la strada: a 45° in salita si perdono ~180 px/s² (col gas si sale a ~290), in discesa si prendono
  salto: 160, gravita: 900, tenuto: 0.72, rampaSpinta: [70, 0.75],   // il saltello (tenendo lo spazio la gravità in salita è più bassa); dalla rampa: vz = a + b·v
  inclina: 150, aiuto: 60, livella: 30,       // gradi al secondo in aria: ← o → premuti in aria; il gas tenuto dal salto (verso dritto, non oltre); senza tasti (verso dritto)
  decolloSalto: 12, decolloRampa: 16,          // il muso che sale staccandosi da terra
  dritto: 8, drittoTutorial: 14, storto: 18,   // atterraggio: entro 8° dritto (spinta; nel tutorial 14), oltre 18° di muso o di coda (sbanda)
  spinta: [20, 70, 80],           // la spinta dell'atterraggio dritto: a + b·(secondi in aria), al massimo c
  sbanda: 0.6, sbandaVel: 0.7,    // atterraggio storto: quanto dura e quanta velocità resta
  buca: 0.5, bucaVel: 0.74,       // una buca presa per terra
  corsia: 9,                      // corsie al secondo (cambiare corsia)
  dash: 0.36, dashVel: 140, dashAttesa: 1.0,    // il dash-ombra: quanto dura, la spinta, la ricarica (e se finisce dentro un veicolo, l'ombra resta finché non ne è uscito)
  caduta: 1.15,                   // quanto dura la caduta prima di ripartire
  // la camioneta
  vCaccia: 340, accP: 320, frenoP: 640, corsiaP: 3.2,
  elastico: 220, kElastico: 0.45, elasticoMax: 150,   // oltre 220 px di distanza accelera (0,45 px/s per px, al massimo +150): col gas sempre giù la distanza resta ~400; chi prende tutte le spinte se ne va
  fuoriVista: 620,                // più lontana di così (fuori dallo schermo) il traffico non la ferma più: passa, e torna a farsi sentire
  slancio: [110, 3.0, 15, 6, 6],  // ogni tanto l'autista dà gas: +110 px/s per 3 s, ogni 15-21 s (la prima volta 6 s dopo la partenza): si avvicina, poi ricade
  salitaP: 0.4,                   // in salita (45°) la camioneta va il 40% più piano
  gapRipresa: 380, gapMinCaduta: 200,   // dopo essere stati presi (o morti) / dopo una caduta (al massimo gapRipresa)
  sirenaFin: 820, bagliore: 460,  // da che distanza si sente la sirena, si vede il bagliore
  // il traffico che si deve schivare: tutto a tempo (a 420 px/s lo schermo davanti è poco più di mezzo secondo)
  fragile: 5,                     // dopo un tamponamento: per tanti secondi un'altra botta così è cadere
  foto: [150, 46],                // il fotografo del murale: la foto la fa a chi gli passa davanti più piano di 150 px/s (entro 46 px)
  semaforoP: 150,                 // la camioneta, col rosso, passa l'incrocio a questa velocità (con la sirena)
  strettaP: 300,                  // la camioneta, larga, nelle strettoie dei lavori (coni e barriere) non va più forte di così
  fango: [190, 1500],             // il fango: per terra si scende fino a 190 px/s, a 1500 px/s² (gli schizzi marroni)
  avvisoFrenata: 0.7, frenataForte: 820, tempoFrenata: 1.6,   // quella che inchioda: quando Vito le arriverebbe addosso in 1,6 s (ed è sullo schermo) gli stop lampeggiano 0,7 s, poi frena forte
  daDietro: [2.6, 1.1, 130],      // quella che arriva da dietro: parte a 2,6 s da Vito, suona a 1,1 s; va almeno 130 px/s più di lui
  avvisi: 1.35,                   // il bordo destro: le buche, i tombini, i reductores a meno di 1,35 s, ancora fuori dallo schermo, hanno il segnale
  // el reductor (il policía acostado gigante, di traverso su tutte le corsie): alto, largo; per terra da botta px/s si sbanda
  // (resta vel della velocità), da cade px/s si cade; il saltello preso con la ruota sopra (o appena prima) è il calcio
  // (vz = salto + calcio·v), e passarlo in aria pulito dà premio px/s; la camioneta e il traffico ci passano a passo px/s
  reductor: { alto: 7, largo: 24, botta: 140, cade: 330, vel: 0.55, sbanda: 0.8, calcio: 0.42, finestra: 30, premio: 30, passo: 120 },
};
const P = PARAMETRI_MOTO;
const GRADI = 180 / Math.PI;
const MEZZA = 12, MEZZA_P = 31, CODA = 15;       // mezza lunghezza della moto (dal centro al muso) e della camioneta; dal centro della moto al fanalino e alla targa
const ALTO = { buseta: 27, taxi: 19, carro: 19, camion: 31, moto: 22, metroplus: 28, camioneta: 31, tractomula: ALTO_TRACTOMULA };   // (alti come il disegno: il saltello non scavalca nessuno)
/* i comportamenti del traffico, telegrafati (si vede prima cosa sta per fare): una voce del traffico con fa: { tipo, ... }
   chiama COMPORTAMENTI[tipo](q, dt, f, api) a ogni tick e ne usa il risultato come tetto della velocità; le luci le
   accende lei (q.freccia la freccia, q.lampoStop gli stop che lampeggiano, q.stopFisso gli stop accesi).
     passeggero { dx }      il taxi che vede un cliente: la freccia 1,2 s prima, poi inchioda e resta fermo 2 s, poi riparte
     inchioda { avviso?, tutte?, entro?, ferma? }   la macchina che inchioda di colpo quando Vito le arriva dietro nella
                            sua corsia (quando le sarebbe addosso in avviso s, P.tempoFrenata se no, e la si vede): gli stop
                            lampeggiano (P.avvisoFrenata), lo stridio, la frenata forte, ferma 1,4 s (o ferma s). tutte:
                            anche con Vito in un'altra corsia; entro: inchioda comunque arrivata lì (prima della strettoia)
     retro { avviso? }      la macchina parcheggiata nella bahía (corsia 3) davanti a un'officina che esce in
                            retromarcia nella corsia 2 quando Vito ci arriverebbe in avviso s (2,6 se no): le luci bianche
                            della retro e il bip, esce piano all'indietro, resta lì ferma con le luci un momento, poi parte
     esce { avviso? }       la buseta ferma al paradero (corsia 3) con la freccia già accesa (si vede da lontano che sta
                            per partire, e sul bordo destro il triangolo giallo nella corsia 2): quando Vito ci arriverebbe
                            in avviso s (1,3 se no) lo sbuffo nero del diesel e il clacson, ed entra piano nella corsia 2
                            davanti a lui, poi prende la sua velocità (lenta)
     coda                   ferma in coda al semaforo rosso dell'ora di punta, con gli stop accesi
   E un tipo di voce a parte: daDietro, la macchina che arriva da dietro a tutta nella corsia dove sta Vito (e non frena per
   lui): i fari, il clacson, la freccia bianca sul bordo sinistro all'altezza della sua corsia, il rombo che cresce. */
const COMPORTAMENTI = {
  passeggero(q, dt, f) {
    const d = f.a - q.x;
    if (f.fatto) { q.freccia = false; return Infinity; }
    q.freccia = d < q.v * 1.4 + 60;                                    // la freccia: si vede che sta per fermarsi
    if (d < 2) { f.ferma = (f.ferma || 0) + dt; if (f.ferma > 2) f.fatto = true; return 0; }
    return d < 180 ? Math.sqrt(2 * 520 * Math.max(0, d)) : Infinity;   // frena deciso fino al punto
  },
  inchioda(q, dt, f, api) {
    if (!f.stato) {                                                    // aspetta che Vito le arrivi dietro nella sua corsia
      const d = (q.x - q.w / 2) - api.muso, chiude = Math.max(1, api.v - q.v);
      if (((api.corsia === q.c || f.tutte) && d > -4 && d < api.vista && d / chiude < (f.avviso || P.tempoFrenata)) || (f.entro && q.x + q.w / 2 > f.entro)) { f.stato = 'avvisa'; f.t = 0; }
      return Infinity;
    }
    f.t += dt;
    if (f.stato === 'avvisa') { q.lampoStop = true; if (f.t > P.avvisoFrenata) { f.stato = 'frena'; f.t = 0; q.lampoStop = false; q.stopFisso = true; q.freno = P.frenataForte; api.stridio(q); } return Infinity; }
    if (f.stato === 'frena') { if (f.t > (f.ferma || 1.4)) { f.stato = 'va'; q.stopFisso = false; q.freno = null; } return 10; }
    return Infinity;
  },
};
COMPORTAMENTI.retro = (q, dt, f, api) => {
  if (!f.stato) {                                                    // ferma nella bahía: aspetta che Vito arrivi
    const d = q.x - api.muso;
    if (d > -20 && d / Math.max(140, api.v) < (f.avviso || 2.6)) { f.stato = 'luci'; f.t = 0; q.retroLuci = true; api.bip(q); }
    return 0;
  }
  f.t += dt;
  if (f.stato === 'luci') { if (f.t > 0.5) { f.stato = 'esce'; f.t = 0; } return 0; }
  if (f.stato === 'esce') {                                          // all'indietro, dalla bahía alla corsia 2
    q.cv = 3 - Math.min(1, f.t / 0.8); if (q.cv < 2.5) q.c = 2;   // (la corsia dell'urto è quella più vicina a dove la si disegna)
    if (f.t > 0.8) { f.stato = 'aspetta'; f.t = 0; q.cv = 2; q.c = 2; }
    return -60;
  }
  if (f.stato === 'aspetta') { if (f.t > (f.ferma || 1.5)) { f.stato = 'va'; q.retroLuci = false; } return 0; }
  return Infinity;
};
COMPORTAMENTI.esce = (q, dt, f, api) => {
  if (!f.stato) {                                                    // ferma al paradero, la freccia accesa: aspetta che Vito arrivi
    q.freccia = true;
    const d = q.x - q.w / 2 - api.muso;
    const ora = (d > 40 && d / Math.max(140, api.v) < (f.avviso || 1.3)) || d < -q.w - 40;   // (o Vito le è già passato davanti: parte dietro di lui)
    if (ora && api.libera(2, q.x - q.w / 2 - 34, q.x + q.w / 2 + 8, q)) { f.stato = 'parte'; f.t = 0; api.parte(q); }   // (non addosso a chi passa nella corsia 2)
    return 0;
  }
  f.t += dt;
  if (f.stato === 'parte') { if (f.t > 0.35) { f.stato = 'esce'; f.t = 0; } return 0; }
  if (f.stato === 'esce') {                                          // in avanti, dalla fermata alla corsia 2
    if (q.c === 3 && 3 - f.t / 1.1 < 2.5 && (!api.libera(2, q.x - q.w / 2 - 10, q.x + q.w / 2 + 8, q) || (api.corsia === 2 && api.muso > q.x - q.w / 2 - 6 && api.muso - 25 < q.x + q.w / 2))) { f.t -= dt; return 20; }   // (qualcuno accanto nella corsia 2, anche Vito: aspetta a metà)
    q.cv = 3 - Math.min(1, f.t / 1.1); if (q.cv < 2.5) q.c = 2;
    if (f.t > 1.1) { f.stato = 'va'; q.cv = 2; q.c = 2; q.freccia = false; }
    return 50 + f.t * 80;
  }
  return Infinity;
};
COMPORTAMENTI.coda = (q) => { q.stopCoda = true; return 0; };
const FERME = ['retro', 'esce', 'coda'];                             // (ci sono già, ferme, prima che Vito arrivi)
const SALVA = 'ritorno.guayabal.tutorial.v1';
const fatto = () => { try { return localStorage.getItem(SALVA) === '1'; } catch (e) { return false; } };
const segnaFatto = () => { try { localStorage.setItem(SALVA, '1'); } catch (e) {} };
const stringi = (v, a, b) => Math.max(a, Math.min(b, v));
const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function specchia(c) { const s = tela(c.width, c.height), x = s.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); return s; }
function velato(c, col) { const s = tela(c.width, c.height), x = s.getContext('2d'); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return s; }

const FRASI = [D('FERMA LA MOTO!', 'PARE LA MOTO!'), D('I DOCUMENTI, FIGLIOLO!', 'SUS PAPELES, MIJO!'), D('ACCOSTA!', 'ORILLESE!'),
  D('NON SCAPPARE, AMICO!', 'NO SE ME VUELE, PARCE!'), D('FERMO, IN NOME DELLA LEGGE!', 'ALTO, EN NOMBRE DE LA LEY!')];
const ALTO_LI = D('ALTO AHI!', 'ALTO AHI!'), DEPORTADO = D('DEPORTADO!', 'DEPORTADO!');   // (gridati in spagnolo anche in italiano: si capiscono, e sono di lì)
const INCASTRATA = [D('SPOSTA QUELLA BUSETA!', 'MUEVA ESA BUSETA!'), D('TORNA QUI, FIGLIOLO!', 'VUELVA ACA, MIJO!'), D('CE NE SCAPPA!', 'SE NOS VOLO!')];   // (in coda dietro la buseta, mentre Vito se ne va)

export function creaMoto(LV, g) {
  const M = LV.moto, Y0 = M.y, DY = M.corsie, vito = g.vito, input = g.input;
  const SEZ = M.sezioni, GATE = M.cancello;
  const yCorsia = (c) => { c = stringi(c, 0, DY.length - 1); const a = Math.floor(c), b = Math.min(DY.length - 1, Math.ceil(c)), k = c - a; return Y0 + DY[a] + (DY[b] - DY[a]) * k; };
  const { quota, pend, angolo: angoloStrada } = profilo(M.quote || []);      // la strada che sale e scende (la loma)
  // i ponti (il cavalcavia della Calle 10): le corsie 0 e 1 salgono sulla rampa (M.quotePonte, la quota in più lungo la x),
  // le 2 e 3 restano giù e passano sotto (sul piano, sopra di loro, il ponte; i piloni). La quota della strada per corsia:
  const PONTI = M.ponti || [];
  const { quota: qPonte, pend: pPonte } = profilo(M.quotePonte || []);
  // l'uscita verso Las Palmas, in fondo all'avenida (M.uscita): dalla nariz (x0) la corsia 3 si stacca dalla Guayabal e
  // viene verso di noi (scende sullo schermo di k px per px, fino a max), la strada che gira e se ne va
  const US = M.uscita || null;
  const scendeUscita = (c, x) => (US && c > 2.5 && x > US.x0 ? Math.min(US.max, (x - US.x0) * US.k) : 0);
  // la bahía davanti alle officine (M.bahia): il cordolo rientra nel marciapiede, e la corsia 3 lì è più vicina a noi (più
  // giù sullo schermo): le macchine ferme ci stanno dentro, sotto la riga della corsia 2. Chi entra o esce dalla bahía
  // (la moto, quella della retro) scende o sale con la corsia (tra la 2 e la 3 per quanto è vicino alla 3)
  const giuBaia = rientro(M);
  const scendeBaia = (c, x) => (c > 2 ? giuBaia(x) * Math.min(1, c - 2) : 0);
  const quotaC = (c, x) => quota(x) + (c < 1.5 ? qPonte(x) : 0) - scendeUscita(c, x) - scendeBaia(c, x);
  const pendC = (c, x) => pend(x) + (c < 1.5 ? pPonte(x) : 0);
  const angoloC = (c, x) => Math.atan(pendC(c, x)) * GRADI;
  const sulPonte = (x) => PONTI.some((p) => x > p.inizio - 4 && x < p.fine + 4);
  const terra = (c, x) => yCorsia(c) - quotaC(c, x);                          // dove tocca per terra chi sta nella corsia c, alla x
  // ── gli sprite
  const GIACCA = { colori: { maglia: '#2a3040', magliaOmbra: '#161a26' }, rampe: { maglia: ['#0e1018', '#161a26', '#2a3040', '#465068'] } };   // la giacca nera del sarto
  const SELLE = cuociSella(GIACCA), SELLE_VENTO = cuociSella(GIACCA, true), IN_VOLO = vitoInVolo(GIACCA);   // (col vento: i capelli lunghi e dritti dietro)
  const ROSSE = {};                                                          // la moto rossa che lampeggia (fragili)
  const rossa = (s) => { let r = ROSSE[s.k]; if (!r) r = ROSSE[s.k] = velato(s.c, 'rgba(255,70,50,0.62)'); return r; };
  const SAGOME = {};                                                          // la sagoma bianca della moto (il fantasma dritto del tutorial)
  const sagoma = (nome, a) => { const k = nome + a; if (!SAGOME[k]) SAGOME[k] = velato(SELLE[nome][0][a].vero, '#ffffff'); return SAGOME[k]; };
  const MOTO_FERMA = motoSola(), MOTO_SOLA = motoSola('#d42a2a', false);
  const CAMIO = [camioneta(0), camioneta(1)];
  const CONO = spriteCono(), RAMPA = spriteRampa(), RAMPA_T = rampaTerra(), BARRERA = barrera();
  const cache = {};
  const sprite = (specie, col, verso = 1, cassa = null) => {
    const k = `${specie}${col}${verso}${cassa}`;
    if (!cache[k]) { const c = specie === 'tractomula' ? tractomula(col || '#c8282e', cassa || '#e8e6de') : VEICOLI[specie](col || '#e8473c', true); cache[k] = verso > 0 ? c : specchia(c); }
    return cache[k];
  };
  const FRONTALI = [['#f0c020', 'taxi'], ['#f0c020', 'taxi'], ['#f4f0ea', 'carro'], ['#e8473c', 'carro'], ['#2f7bd6', 'carro'], ['#3a3e48', 'carro'], ['#2f7bd6', 'moto'], ['#e8473c', 'moto']].map(([c, s]) => frontale(c, s));
  const scenario = creaScenario(LV);
  const suoni = creaSuoniMoto();

  // ── la moto: x (orizzontale), corsia, alt = la quota delle ruote (per terra = quella della strada), z = sopra la strada
  const b = { x: M.parcheggio.x, c: 0, meta: 0, z: 0, alt: 0, vz: 0, v: 0, beccheggio: 0, aria: false, ariaT: 0, volo: null, usato: false, mira: 0, posaAria: 'dritto',
              sbanda: 0, dashT: 0, dashAttesa: 0, dashLato: 1, dentro: false, pendPrima: 0, impennata: 0,
              strada: 0, salto: false, tenuto: { destra: false, sinistra: false }, scie: [], scieT: 0, sobbalzo: 0, frena: false, rampa: null, atterraggio: null,
              marcia: 0, giri: 0, cambioT: 0, fragile: 0, grazia: null, fumoT: 0 };
  let inSella = false, tempo = 0, accensione = 0;
  let caduta = null, presa = null;
  // la fuga (in fondo all'avenida): da US.fuga la moto va da sola nella corsia 3, l'uscita per Las Palmas (non c'è più
  // niente che faccia cadere), la camioneta resta in coda al semaforo dietro la buseta; dalla nariz la camera si ferma
  // sull'incrocio e Vito se ne va giù per l'uscita
  const fuga = { attiva: false, hold: null, megaT: 0.6, frase: 0 };
  let ultimaRipresa = GATE + 40;
  const riprese = SEZ.flatMap((s) => s.riprese).sort((p, q) => p - q);
  const ciclovie = SEZ.flatMap((s) => s.ciclovia), aperture = SEZ.flatMap((s) => s.aperture);
  const ciclovia = (x) => ciclovie.some(([p, q]) => x > p && x < q);
  const cordolo = (x) => ciclovia(x) && !aperture.some(([p, q]) => x > p && x < q);
  const baie = SEZ.flatMap((s) => s.baie || []);                      // la bahía davanti alle officine: la corsia 3 senza cordolo, con le macchine ferme
  const baia = (x) => baie.some(([p, q]) => x > p && x < q);
  const larghe = SEZ.flatMap((s) => s.larghe || []);                  // dove la corsia 3 c'è e basta (sotto il ponte)
  const paraderi = SEZ.flatMap((s) => s.paraderi || []);              // le fermate delle busetas: la corsia 3 per la buseta ferma
  const casete = paraderi.map(([p, q], k) => ({ x: q - 110, img: casetaParadero(k + 1) }));   // (la caseta dove si ferma la buseta)
  const CARTELLO_P = cartelloBahia(), cartelliP = baie.flatMap(([p, q]) => [p - 10, q + 10]);   // la P blu sul marciapiede, ai due capi della bahía
  const corsia3 = (x) => ciclovia(x) || baia(x) || paraderi.some(([p, q]) => x > p && x < q) || larghe.some(([p, q]) => x > p && x < q);
  const nCorsie = (x) => (corsia3(x) ? 4 : 3);
  // gli ostacoli per terra (le buche, i tombini, i rattoppi), e le cose che si muovono (i coni, le rampe del tutorial)
  const COSE_TIPI = ['cono', 'rampa', 'conos', 'barrera', 'rampaT', 'pilone'];
  const buche = SEZ.flatMap((s) => s.ostacoli).filter((o) => !COSE_TIPI.includes(o.tipo) && o.tipo !== 'reductor').map((o) => { const w = o.w || 14; return { ...o, w, x0: o.x - w / 2, x1: o.x + w / 2, colpito: false }; });
  // i reductores: di traverso su tutte le corsie (anche la ciclovia), in tralice come le strisce pedonali (di là più a destra)
  const RD = P.reductor, SU_ = Y0 - 9, GIU_ = yCorsia(DY.length - 1) + 3;
  const reductores = SEZ.flatMap((s) => s.ostacoli).filter((o) => o.tipo === 'reductor').map((o) => ({ x: o.x, preso: false, pulito: false }));
  const xRed = (r, c) => r.x + (GIU_ - yCorsia(c)) * 0.4;
  /* la gobba sotto una ruota alla x nella corsia c (0 fuori dai reductores) */
  function gobba(x, c) { for (const r of reductores) { const a = xRed(r, c); if (x > a && x < a + RD.largo) return RD.alto * Math.sin(Math.PI * (x - a) / RD.largo); } return 0; }
  /* la velocità a cui va chi ha il muso in x nella corsia c, frenando a fr px/s²: a passo sopra il reductor, frenando prima */
  function aPasso(x, c, fr, lungo = 40) {
    let v = Infinity;
    for (const r of reductores) { const d = xRed(r, c) - 4 - x; if (d > -RD.largo - lungo && d < 700) v = Math.min(v, Math.sqrt(RD.passo * RD.passo + 2 * fr * Math.max(0, d))); }
    return v;
  }
  /* il calcio: il reductor sotto (o appena davanti) la ruota davanti, nella corsia di Vito */
  function calcio() { for (const r of reductores) { if (r.preso) continue; const a = xRed(r, b.c), w = b.x + 9; if (w > a - RD.finestra && w < a + 6) return r; } return null; }
  // i semafori col conto alla rovescia: la riga di stop in tralice come le strisce (x = quella della corsia 3), l'incrocio
  // subito dopo. Verde, giallo, rosso; col rosso dalla calle attraversa il traffico (dall'alto verso di noi: si cade se
  // ti prende), le macchine si fermano alla riga, la camioneta passa piano con la sirena. Il ciclo parte quando Vito è a
  // 1150 px: modo giallo (il primo: a tutta si passa col giallo), rosso (si arriva che diventa rosso), ciclo
  const FASI = { verde: 7, giallo: 2.2, rosso: 3.6 };
  const semafori = SEZ.flatMap((s) => s.semafori || []).map((q) => ({ ...q, fase: 'verde', t: 9, armato: false, incrocio: [], prossimo: 0 }));
  const xStop = (s, c) => s.x + (GIU_ - yCorsia(c)) * 0.4;
  const xIncrocio = (s, y) => s.x + 30 + 7 + (GIU_ - y) * 0.4;           // (dove passa chi attraversa, alla y)
  function aggiornaSemafori(dt) {
    for (const s of semafori) {
      if (!s.armato && inSella && tut.finito && s.x - b.x < 1150 && s.x > b.x - 60) { s.armato = true; s.fase = s.modo === 'rosso' ? 'giallo' : 'verde'; s.t = s.modo === 'rosso' ? 1.4 : s.modo === 'giallo' ? 1.4 : 4; }   // (rosso: quando si arriva a tutta attraversano già da un secondo)
      if (s.armato) {
        s.t -= dt;
        if (s.t <= 0) { s.fase = s.fase === 'verde' ? 'giallo' : s.fase === 'giallo' ? 'rosso' : 'verde'; s.t = FASI[s.fase]; if (s.fase === 'rosso') s.prossimo = 0.3; }
      }
      if (s.fase === 'rosso' && s.armato && Math.abs(s.x - b.x) < 900 && (s.prossimo -= dt) <= 0) {
        s.prossimo = 0.5 + Math.random() * 0.35;
        const k = Math.floor(Math.random() * FRONTALI.length);
        s.incrocio.push({ y: Y0 - 38, v: 165 + Math.random() * 35, img: FRONTALI[k], moto: k >= 6 });
      }
      for (const q of s.incrocio) q.y += q.v * dt;
      s.incrocio = s.incrocio.filter((q) => q.y < Y0 + 80);
    }
  }
  /* chi si ferma al semaforo: la velocità a cui può andare chi ha il muso in x nella corsia c (col giallo si ferma solo
     chi ce la fa, col rosso tutti quelli che non sono già passati) */
  function alSemaforo(x, c, v, fr) {
    let m = Infinity;
    for (const s of semafori) {
      if (s.fase === 'verde' || !s.armato) continue;
      const d = xStop(s, c) - 3 - x;
      if (d < -2 || d > 600) continue;
      if (s.fase === 'giallo' && d < v * v / (2 * fr) + 6) continue;
      m = Math.min(m, Math.sqrt(2 * fr * Math.max(0, d)));
    }
    return m;
  }
  // il fotografo di strada davanti al murale (la macchina sul treppiede, il cartello FOTOS): a chi gli passa davanti
  // piano fa la foto (il flash), e la GoGoldBar della stanza vola da Vito
  const fotografi = SEZ.flatMap((s) => (s.foto ? [{ x: s.foto.x, stanza: s.nome, fatto: false, flash: 0 }] : []));
  let flash = 0;
  function aggiornaFotografi(dt) {
    if (flash > 0) flash -= dt;
    for (const f of fotografi) {
      if (f.volo) {                                                     // la GoGoldBar che vola da Vito
        const l = f.volo; l.k = Math.min(1, l.k + dt * 2.5); l.o.x = l.x0 + (vito.x - l.x0) * l.k; l.o.y = l.y0 + (vito.y - 4 - l.y0) * l.k;
        if (l.k >= 1) f.volo = null;
      }
      if (f.fatto || !inSella || caduta || presa || Math.abs(b.x - f.x) > P.foto[1] || b.v > P.foto[0]) continue;
      f.fatto = true; flash = 0.35; g.audio.suona('flash', 0.7, 1); g.cam.trema(0.5, 0.05);
      const o = (g.lingotti || []).find((l) => l.id && l.id.endsWith('_' + f.stanza) && !l.fantasma);
      if (o) f.volo = { o, k: 0, x0: o.x, y0: o.y };
    }
  }
  const cose = [];
  const COSE_SEZ = SEZ.flatMap((s) => s.ostacoli).filter((o) => COSE_TIPI.includes(o.tipo));
  const strette = SEZ.flatMap((s) => s.strette || []);                  // le strettoie dei lavori: la camioneta rallenta
  const ALTO_COSA = { cono: 6, conos: 7, barrera: 10, pilone: 999 };   // sopra quanto la moto ci passa (in aria)
  const mettiCosa = (tipo, x, corsia, extra = {}) => { const o = { tipo, x, c: corsia, w: tipo === 'rampa' ? 22 : tipo === 'rampaT' ? 40 : tipo === 'conos' || tipo === 'barrera' ? extra.w || 40 : tipo === 'pilone' ? 10 : 7, alto: tipo === 'rampaT' ? 12 : 7, colpito: false, volo: null, ...extra }; cose.push(o); return o; };
  for (const o of COSE_SEZ) mettiCosa(o.tipo, o.x, o.corsia, { ...(o.w ? { w: o.w } : {}), fisso: true, x0: o.x });
  // ── il traffico: le voci delle sezioni compaiono quando Vito ci arriva vicino
  const voci = SEZ.flatMap((s) => s.traffico).map((q) => ({ ...q, nato: false }));
  // i blocchi (el trancón): le voci di un blocco si muovono insieme da quando compare la prima, così quelle che compaiono
  // dopo sono già andate avanti quanto le altre (se no, comparendo una dopo l'altra, si ammucchierebbero)
  const blocchi = {};
  const xNascita = (q) => (q.blocco && blocchi[q.blocco] !== undefined ? q.x + q.vel * (tempo - blocchi[q.blocco]) : q.x);
  const veicoli = [];
  function nuovoVeicolo(q, x, corsia, extra = {}) {
    const img = sprite(q.specie, q.colore, 1, q.cassa);
    const v = { specie: q.specie, img, w: img.width, h: img.height, x, c: corsia, v: q.vel, vMax: q.vel, alto: ALTO[q.specie] || 16, clacsonT: 0, fase: Math.random() * 6,
                fa: q.fa ? { ...q.fa } : null, freno: null, ...extra };
    veicoli.push(v); return v;
  }
  let prossimaMoto = 3;                                  // le moto che passano da dietro, veloci, nelle altre corsie
  const oltre = [];                                      // l'altra carreggiata, di là dallo spartitraffico (verso sinistra)
  const OLTRE = [{ y: Y0 - 27, t: 0.5 }, { y: Y0 - 20, t: 1.7 }], VELATI = {};
  // ── la camioneta
  const pk = { x: -9999, c: 2, meta: 2, v: 0, stato: 'via', attesa: 0, cambioT: 0, voce: null, megaT: 2, frase: 0, luce: 0, parla: 0, slancio: 0, prossimo: P.slancio[4] };
  // ── gli ingombri lungo la x (le hitbox come il disegno): in salita e in discesa la moto, i veicoli e la camioneta si
  //    disegnano girati con la strada, e lungo la x sono più corti (per il coseno della pendenza); in piano k = 1
  const kPend = (c, x) => 1 / Math.sqrt(1 + pendC(c, x) ** 2);
  const mezzaQ = (q) => (q.w / 2 - 2) * kPend(q.cv ?? q.c, q.x);                    // mezzo veicolo (senza il contorno)
  const mezzaP = () => MEZZA_P * kPend(pk.c, pk.x);
  const kMoto = () => (b.aria ? Math.cos(b.beccheggio / GRADI) : kPend(b.c, b.x));
  const muso = () => b.x + (MEZZA + 1) * kMoto(), coda = () => b.x - CODA * kMoto();   // (davanti la ruota, dietro il fanalino e la targa)
  // ── il tutorial
  const conosciuto = fatto();
  const PASSI = [
    { id: 'gas', parti: ['→', D('GAS', 'ACELERA')] },
    { id: 'freno', parti: ['←', D('FRENA FINO A FERMARTI', 'FRENA HASTA PARAR')] },
    { id: 'corsia', parti: ['↑', '↓', D('CAMBIA CORSIA', 'CAMBIA DE CARRIL')] },
    { id: 'salto', parti: ['SPAZIO', D('SALTA IL CONO', 'SALTA EL CONO')] },
    { id: 'rampa', parti: ['←', D('ALZA IL MUSO', 'SUBE LA NARIZ'), '→', D('ABBASSA IL MUSO', 'BAJA LA NARIZ')],
      sotto: D('SALTA DALLA RAMPA E ATTERRA COL SEGNO NEL VERDE', 'SALTA DE LA RAMPA Y CAE CON LA AGUJA EN EL VERDE') },
    { id: 'dash', parti: ['SHIFT', D("PASSA D'OMBRA TRA LE MACCHINE", 'PASA DE SOMBRA ENTRE LOS CARROS')] },
  ];
  const CONSIGLI = {                                                          // dopo un atterraggio sbagliato dalla rampa: cosa è successo, che tasto
    su: D('IL MUSO ERA SU: PREMI → PER ABBASSARLO', 'LA NARIZ ESTABA ARRIBA: OPRIME → PARA BAJARLA'),
    giu: D('IL MUSO ERA GIU: PREMI ← PER ALZARLO', 'LA NARIZ ESTABA ABAJO: OPRIME ← PARA SUBIRLA'),
    tasti: D('DRITTO! ORA RIPROVA USANDO ← O →', 'DERECHO! AHORA OTRA VEZ USANDO ← O →'),
  };
  const tut = { k: -1, ok: 0, ancora: 0, su: false, giu: false, oggetto: null, aperto: false, via: 0, fermoT: 0, finito: false, consiglio: null };
  let cancello = 0;                                      // la talanquera: 0 giù, 1 su
  const cuidador = { x: M.cuidador.x, chiamato: false, voce: null, saluto: 0 };

  function vicinoAllaMoto() { return !inSella && vito.aTerra && Math.abs(vito.x - M.parcheggio.x) < 16 && Math.abs(vito.y - Y0) < 4; }
  // ── salire in moto: col tutorial (la prima volta, o ↓ chi lo vuole rifare), o dritti al cancello (↑, le volte dopo)
  function monta(rifai) {
    if (conosciuto && !rifai) {
      if (tut.salendo) return;
      tut.salendo = g.dissolvi(() => { tut.salendo = false; inSella = true; posa(GATE - 40, 1); apriCancello(true); tut.finito = true; tut.k = PASSI.length; accensione = 0.5; avviaCaccia(); camera(0, true); }) !== false;
      return;
    }
    inSella = true; posa(M.parcheggio.x, 0); accensione = 0.6; tut.k = 0; tut.ok = 0;
    g.audio.suona('dash', 0.4, 0.5); g.polvere(b.x - 16, Y0, 6, 0.6, ['#c8c8c0', '#a8a8a0', '#e8e8e0']);
    cuidador.voce = { testo: D('BUON VIAGGIO, VITO!', 'QUE LE VAYA BIEN, VITO!'), t: 2.2 }; cuidador.saluto = 2.5;
  }
  function posa(x, corsia) {
    Object.assign(b, { x, c: corsia, meta: corsia, z: 0, alt: quotaC(corsia, x), vz: 0, v: 0, beccheggio: angoloC(corsia, x), aria: false, ariaT: 0, volo: null, sbanda: 0, dashT: 0, dentro: false,
                       rampa: null, scie: [], salto: false, pendPrima: pendC(corsia, x), impennata: 0 });
    sincronizza();
  }
  function sincronizza() {
    vito.x = b.x; vito.y = Math.min(Y0 + 66, yCorsia(b.c + (b.dashT > 0 ? b.dashLato * dashK() * 0.5 : 0)) - b.alt);   // (giù per l'uscita esce dallo schermo: per il gioco resta nella stanza)
    vito.vx = b.v; vito.vy = -b.vz; vito.aTerra = !b.aria; vito.dir = 1; vito.anim = 'fermo'; vito.frame = 0;
    vito.invuln = Math.max(vito.invuln, 0.2); vito.h = 17; vito.accovacciato = false; vito.azione = null; vito.tuffo = false;
  }
  const dashK = () => (b.dashT > 0 ? Math.sin(Math.min(1, (P.dash - b.dashT) / P.dash) * Math.PI) : 0);

  // ── la talanquera e la caccia
  function apriCancello(subito = false) {
    if (tut.aperto) return;
    tut.aperto = true; if (subito) cancello = 1;
    segnaFatto();
    vito.partenza = { x: GATE + 24, y: Y0 + DY[1] }; vito.sicuro = { ...vito.partenza };
    pk.stato = 'reten'; pk.x = M.reten.x; pk.c = pk.meta = M.reten.corsia; pk.v = 0;
  }
  function avviaCaccia() { if (pk.stato === 'via') { pk.stato = 'reten'; pk.x = M.reten.x; pk.c = pk.meta = M.reten.corsia; } }
  function parlaCamioneta(testo, t = 1.8) { pk.voce = { testo, t }; pk.parla = t; }

  // ── chi c'è in una corsia attorno a x (per cambiare corsia, per la camioneta)
  function occupata(corsia, x0, x1, salta = null) {
    for (const q of veicoli) if (q !== salta && q.c === corsia && q.x + mezzaQ(q) > x0 && q.x - mezzaQ(q) < x1) return q;
    if (salta !== pk && pk.stato !== 'via' && Math.round(pk.c) === corsia && pk.x + mezzaP() > x0 && pk.x - mezzaP() < x1) return pk;
    return null;
  }
  const corsiaMoto = () => Math.round(b.c);

  /* ════════════ un tick ════════════ */
  function aggiorna(dt) {
    tempo += dt;
    aggiornaSemafori(dt); aggiornaTraffico(dt); aggiornaOltre(dt); aggiornaCose(dt); aggiornaFotografi(dt);
    if (cuidador.voce && (cuidador.voce.t -= dt) <= 0) cuidador.voce = null;
    if (cuidador.saluto > 0) cuidador.saluto -= dt;
    if (pk.voce && (pk.voce.t -= dt) <= 0) pk.voce = null;
    if (pk.parla > 0) pk.parla -= dt;
    if (tut.ok > 0) tut.ok -= dt;
    if (tut.ancora > 0) tut.ancora -= dt;
    if (tut.via > 0) tut.via -= dt;
    cancello += ((tut.aperto ? 1 : 0) - cancello) * Math.min(1, dt * 3);
    if (!inSella) {
      // a piedi: il cuidador chiama Vito quando si avvicina; davanti alla moto, ↑ (o ↓) per salire
      if (!cuidador.chiamato && Math.abs(vito.x - cuidador.x) < 230) { cuidador.chiamato = true; cuidador.voce = { testo: D('VITO! LA TUA MOTO E QUI!', 'VITO! SU MOTO ESTA AQUI!'), t: 3 }; }
      if (vicinoAllaMoto() && (input.appena('su') || (conosciuto && input.appena('giu')))) { const rifai = input.appena('giu'); input.consuma('salto'); input.consuma('su'); input.consuma('giu'); vito.scie = []; monta(rifai); }
      suoni.aggiorna({ sirena: 0, motore: 0 });
      return false;
    }
    if (accensione > 0) accensione -= dt;
    if (pk.attesa === Infinity && b.v > 30) pk.attesa = 0.9;        // (tornati dal livello 4: la camioneta aspetta che Vito dia gas)
    if (b.grazia && (b.grazia.t -= dt) <= 0) b.grazia = null;
    if (b.fragile > 0 && !caduta && !presa) {                                // fragili: la moto fuma
      b.fragile -= dt;
      if ((b.fumoT -= dt) <= 0) { b.fumoT = 0.08; fumi.push({ x: b.x + 2 + Math.random() * 4, y: terra(b.c, b.x) - b.z - 10, t: 0.7, r: 1, scuro: true }); }
    }
    aggiornaVento(dt);
    if (US && !fuga.attiva && tut.finito && !caduta && !presa && b.x > US.fuga) iniziaFuga();
    if (fuga.attiva && fuga.hold === null && b.x > US.x0) fuga.hold = US.hold;   // dalla nariz: la camera resta sull'incrocio
    if (fuga.hold !== null) {                                       // (tanto indietro da vedere la camioneta ferma dietro l'ultimo della coda, al massimo 150 px)
      let fondo = Infinity; for (const q of veicoli) if (q.c === Math.round(pk.c) && q.x > pk.x && q.v < 30) fondo = Math.min(fondo, q.x - q.w / 2);
      if (fondo < Infinity) fuga.hold = Math.max(US.hold - 150, Math.min(US.hold, fondo - 8 - 2 * MEZZA_P - 16));
    }
    if (presa) aggiornaPresa(dt);
    else if (caduta) aggiornaCaduta(dt);
    else { guida(dt); urti(); if (!tut.finito) tutorial(dt); }
    aggiornaCamioneta(dt);
    // le riprese: l'ultima passata (mai prima dei musicanti o del cancello)
    for (const r of riprese) if (r <= b.x - 20 && r > ultimaRipresa) ultimaRipresa = r;
    if (vito.partenza && vito.partenza.x > ultimaRipresa && vito.partenza.x <= b.x) ultimaRipresa = vito.partenza.x;
    audio();
    if (!caduta) sincronizza();
    return true;
  }

  /* ── la guida ── */
  function guida(dt) {
    const gas = input.tenuto('destra') || fuga.attiva, frena = input.tenuto('sinistra') && !fuga.attiva;   // (nella fuga la moto va da sola: dà gas lei)
    const vMax = tut.finito || b.x > GATE ? P.vMax : P.vTutorial;
    if (b.dashAttesa > 0) b.dashAttesa -= dt;
    if (b.cambioT > 0) b.cambioT -= dt;
    marcia(vMax, gas && !frena && !b.aria);
    if (b.sbanda > 0) b.sbanda -= dt;
    b.frena = false;
    if (!b.aria) {
      const th = Math.atan(pendC(b.c, b.x)), ang = th * GRADI;
      // la velocità: col gas sale (meno vicino al massimo), col freno scende deciso, senza niente cala piano (nel dash è
      // quella dello scatto, e basta); la salita frena, la discesa spinge
      if (b.dashT > 0) {}
      else if (gas && !frena) { b.v += tiro(b.v, vMax) * (b.sbanda > 0 ? 0.45 : 1) * (b.cambioT > 0 ? 0.35 : 1) * dt; }
      else if (frena) { b.v = Math.max(0, b.v - P.freno * dt); b.frena = b.v > 20; }
      else b.v = Math.max(0, b.v - P.attrito * dt);
      if (b.dashT <= 0) b.v = Math.max(0, Math.min(vMax + P.sovraMax, b.v - P.pendio * Math.sin(th) * dt));
      if (b.v > vMax && b.dashT <= 0 && th > -0.1) b.v = Math.max(vMax, b.v - P.sovraCala * dt);
      if (b.sbanda > 0 && b.dashT <= 0) b.v = Math.min(b.v, vMax * 0.78);
      // il muso: segue la strada; parte con l'impennata (gas da fermo), frenando affonda
      const voluto = gas && b.v < 150 && !frena ? 14 * (1 - b.v / 150) : frena && b.v > 40 ? -3 : 0;
      const prima = b.impennata;
      b.impennata += (voluto - b.impennata) * Math.min(1, dt * (voluto > b.impennata ? 9 : 12));
      if (prima > 6 && b.impennata <= 6 && !b.rampa) { b.sobbalzo = 0.1; g.polvere(b.x + 9, terra(b.c, b.x), 4, 0.6); g.audio.suona('atterra', 0.18, 1.4); }   // la ruota davanti che torna giù
      b.beccheggio += (ang + b.impennata - b.beccheggio) * Math.min(1, dt * 14);
      // la rampa: ci si sale sopra (la z segue le tavole); in cima si vola
      b.z = 0;
      if (b.rampa) {
        const r = b.rampa, k = (b.x + 9 - (r.x - r.w / 2)) / r.w;
        if (k >= 1 || Math.round(b.c) !== r.c) { b.z = r.alto; b.rampa = null; decolla(P.rampaSpinta[0] + P.rampaSpinta[1] * b.v, ang + P.decolloRampa, 'rampa'); }
        else { b.z = Math.max(0, k) * r.alto; b.beccheggio = ang + 18; }
      }
      // il saltello
      if (!b.aria && input.inBuffer('salto', 14)) {
        input.consuma('salto');
        const rk = calcio();
        if (rk) { decolla(P.salto + b.v * RD.calcio, ang + P.decolloSalto + 6, 'calcio'); g.audio.suona('salto', 0.5, 0.6); g.polvere(b.x + 9, terra(b.c, b.x), 6, 0.9, ['#f2c200', '#c8c8c0', '#e8e8e0']); }
        else { decolla(P.salto + b.v * Math.max(0, pendC(b.c, b.x)), ang + P.decolloSalto, 'salto'); g.audio.suona('salto', 0.35, 0.7); }
      }
    } else {
      // in aria: ←/→ inclinano, se no la moto torna piano dritta (rispetto alla strada dove atterrerà)
      b.ariaT += dt;
      b.mira = angoloAtterraggio();
      inclina(dt);
      const tenuto = (b.volo === 'salto' || b.volo === 'calcio') && input.tenuto('salto') && b.vz > 0;
      b.vz -= P.gravita * (tenuto ? P.tenuto : 1) * dt; b.alt += b.vz * dt;
    }
    // le corsie: una per pressione (anche in aria); addosso a qualcuno no, nel cordolo della ciclovia solo saltando
    const voglio = input.inBuffer('su', 10) ? -1 : input.inBuffer('giu', 10) ? 1 : 0;
    if (voglio) {
      input.consuma(voglio < 0 ? 'su' : 'giu');
      const meta = b.meta + voglio, n = nCorsie(b.x);
      if (meta >= 0 && meta < n && !fuga.attiva) {                     // (nella fuga la corsia la sceglie la moto: l'uscita)
        const chi = b.dashT > 0 ? null : occupata(meta, coda() - 6, muso() + 3);   // (chi è davvero accanto: la moto e un filo dietro, come si vede)
        const muro = ((meta === 3 || b.meta === 3) && cordolo(b.x) && b.z < 4) || (Math.min(meta, b.meta) === 1 && Math.max(meta, b.meta) === 2 && qPonte(b.x) > 1);   // (il cordolo della ciclovia; il ponte e la strada sotto)
        if (chi || muro) colpetto(chi);
        else { b.meta = meta; if (voglio < 0) tut.su = true; else tut.giu = true; g.audio.suona('dash', 0.12, 1.6); }
      }
    }
    if (fuga.attiva && b.meta < 3 && Math.abs(b.c - b.meta) < 0.1) b.meta++;   // la fuga: da sola verso l'uscita, una corsia alla volta
    if (fuga.hold !== null && b.v > 330) b.v = Math.max(330, b.v - 420 * dt);   // (l'uscita gira: un po' più piano)
    if (b.meta === 3 && !corsia3(b.x + 20)) {                 // finisce la ciclovia (o la bahía): si rientra (se c'è qualcuno accanto, si rallenta e si aspetta)
      const chi = occupata(2, b.x - MEZZA - 14, b.x + MEZZA + 3);
      if (!chi) b.meta = 2; else if (b.dashT <= 0) b.v = Math.min(b.v, Math.max(20, (chi.v || 0) - 30));
    }
    b.c += Math.sign(b.meta - b.c) * Math.min(Math.abs(b.meta - b.c), P.corsia * dt);
    // il dash-ombra: uno scatto, d'ombra, verso la riga tra due corsie
    if (input.inBuffer('dash', 12) && b.dashAttesa <= 0 && b.dashT <= 0) {
      input.consuma('dash');
      b.dashT = P.dash; b.dashAttesa = P.dashAttesa; b.v = Math.min(P.vMax + P.sovraMax, Math.max(b.v, 260) + P.dashVel);
      b.dashLato = b.meta >= nCorsie(b.x) - 1 ? -1 : 1;
      g.ev('dash', { x: b.x, y: terra(b.c, b.x), dir: 1 });
    }
    if (b.dashT > 0) {
      b.dashT -= dt; b.scieT -= dt;
      if (b.dashT <= 0) { const c = corsiaMoto(), x0 = coda(), x1 = muso(); b.dentro = veicoli.some((q) => q.c === c && x1 > q.x - mezzaQ(q) && x0 < q.x + mezzaQ(q)) || (pk.stato !== 'via' && Math.round(pk.c) === c && x1 > pk.x - mezzaP() + 2 && x0 < pk.x + mezzaP() - 2); }
      if (b.scieT <= 0) { b.scieT = 0.03; b.scie.push({ x: b.x, y: vito.y, a: angolo(), posa: posaVito(), vita: 0.24 }); }
    }
    for (const s of b.scie) s.vita -= dt;
    b.scie = b.scie.filter((s) => s.vita > 0);
    // avanti; per terra si segue la strada, in aria si guarda se la si ritocca (in fondo all'avenida ci si ferma)
    b.x = Math.min(M.fine - MEZZA, b.x + b.v * dt); b.strada += b.v * dt;
    if (!b.aria && b.dashT <= 0) for (const o of buche) if (o.tipo === 'fango' && o.corsia === corsiaMoto() && b.x + 9 > o.x0 + 2 && b.x - 9 < o.x1 - 2) {   // il fango: frena, schizza
      if (b.v > P.fango[0]) b.v = Math.max(P.fango[0], b.v - P.fango[1] * dt);
      if (Math.random() < dt * 30) g.polvere(b.x - 8, terra(b.c, b.x) - 1, 2, 0.8, ['#6a4a2a', '#8a6a3a', '#4a3420']);
      if (!o.sentito) { o.sentito = true; g.audio.suona('atterra', 0.3, 0.6); }
      break;
    }
    if (!b.aria) {
      b.z = Math.max(b.z, gobba(b.x, b.c));
      b.alt = quotaC(b.c, b.x) + b.z;
      // dove la strada scende di colpo (la cresta della loma) chi va forte vola, col suo slancio
      const p = pendC(b.c, b.x);
      if (!b.rampa && p < -0.2 && b.pendPrima > p + 0.3 && b.v > 40) decolla(b.v * Math.max(0, b.pendPrima), b.beccheggio, 'cresta');
      b.pendPrima = p;
    } else {
      b.z = b.alt - quotaC(b.c, b.x);
      if (b.z <= 0) atterra();
    }
    // il cancello chiuso: ci si ferma contro (nel tutorial)
    const xc = scenario.xCancello(yCorsia(b.c)) - 2;
    if (!tut.aperto && b.x + MEZZA > xc) { b.x = xc - MEZZA; if (b.v > 20) colpetto(null); b.v = 0; }
    // il fumo dello scarico, le strisciate della frenata
    if (gas && !b.aria && Math.random() < dt * (b.v < 80 ? 14 : 5)) fumo(b.x - 16, terra(b.c, b.x) - 4);
    if (b.frena && !b.aria && Math.random() < dt * 30) segni.push({ x: b.x - 9, y: terra(b.c, b.x), t: 2.5 });
    if (b.sobbalzo > 0) b.sobbalzo -= dt;
  }
  /* il motore: in che marcia si è e quanto tira (px/s²). In ogni marcia tira un po' meno salendo di giri; in quinta
     fino a zero a vMax. Le soglie delle marce valgono per vMax 420 (nel parqueadero si stringono) */
  function marcaDi(v, vMax) {
    const k = vMax / P.vMax, M = P.marce;
    let g = 0; while (g < M.length - 1 && v >= M[g + 1][0] * k) g++;
    const v0 = M[g][0] * k, v1 = g < M.length - 1 ? M[g + 1][0] * k : vMax;
    return { g, u: stringi((v - v0) / Math.max(1, v1 - v0), 0, 1) };
  }
  function tiro(v, vMax) {
    const { g, u } = marcaDi(v, vMax), a = P.marce[g][1];
    return g < P.marce.length - 1 ? a * (1 - 0.28 * u) : a * Math.max(0, 1 - u * u);
  }
  /* la marcia che cambia (salendo col gas: il buco, lo scoppio dello scarico); i giri del motore per il suono */
  function marcia(vMax, gas) {
    const { g, u } = marcaDi(b.v, vMax);
    if (g > b.marcia && gas && b.v > 30) { b.cambioT = P.cambio; fumo(b.x - 16, terra(b.c, b.x) - 4); fumo(b.x - 18, terra(b.c, b.x) - 5); }
    b.marcia = g; b.giri = 0.25 + 0.75 * u + g * 0.06 - (b.cambioT > 0 ? 0.25 : 0);
  }
  /* in aria: ← (premuto in aria) alza il muso, → lo abbassa; il gas (o il freno) tenuto dal salto porta il muso fino a dritto
     e non oltre (chi tiene → per andare atterra dritto, non di muso); senza tasti la moto torna piano dritta da sola.
     "Dritto" = parallelo alla strada dove si atterrerà (b.mira) */
  function inclina(dt) {
    if (!input.tenuto('destra')) b.tenuto.destra = false;
    if (!input.tenuto('sinistra')) b.tenuto.sinistra = false;
    const D_ = input.tenuto('destra'), S_ = input.tenuto('sinistra');
    const fA = D_ && !b.tenuto.destra, fI = S_ && !b.tenuto.sinistra, hA = D_ && b.tenuto.destra, hI = S_ && b.tenuto.sinistra, m = b.mira;
    if (D_ || S_) b.usato = true;
    let dir = 0;
    if (fA && !fI) { b.beccheggio -= P.inclina * dt; dir = 1; }
    else if (fI && !fA) { b.beccheggio += P.inclina * dt; dir = -1; }
    else if (hA && b.beccheggio > m) { b.beccheggio = Math.max(m, b.beccheggio - P.aiuto * dt); dir = 1; }
    else if (hI && b.beccheggio < m) { b.beccheggio = Math.min(m, b.beccheggio + P.aiuto * dt); dir = -1; }
    else b.beccheggio += stringi(m - b.beccheggio, -P.livella * dt, P.livella * dt);
    b.beccheggio = stringi(b.beccheggio, -60, 60);
    b.posaAria = dir > 0 ? 'avanti' : dir < 0 ? 'indietro' : 'dritto';
  }
  /* la pendenza della strada dove si atterrerà (si prova la caduta in avanti, un sessantesimo di secondo alla volta) */
  function angoloAtterraggio() {
    let x = b.x, alt = b.alt, vz = b.vz;
    for (let i = 0; i < 150; i++) { x += b.v / 60; vz -= P.gravita / 60; alt += vz / 60; if (alt <= quotaC(b.c, x)) return angoloC(b.c, x); }
    return angoloC(b.c, b.x);
  }
  const ricorda = () => { b.tenuto = { destra: input.tenuto('destra'), sinistra: input.tenuto('sinistra') }; };
  function decolla(vz, muso, tipo) {
    ricorda(); b.rampa = null;
    b.aria = true; b.vz = vz; b.ariaT = 0; b.alt = quotaC(b.c, b.x) + Math.max(b.z, 0.5); b.z = b.alt - quotaC(b.c, b.x); b.volo = tipo; b.salto = tipo === 'salto';
    b.beccheggio = muso; b.usato = false; b.mira = angoloC(b.c, b.x); b.posaAria = 'dritto';
    if (tipo === 'calcio') b.salto = true;
    if (tipo === 'rampa') { g.audio.suona('salto', 0.5, 0.6); g.polvere(b.x, terra(b.c, b.x), 6, 0.8, ['#d8a058', '#a8743a', '#c8c8c0']); }
    if (tipo === 'cresta') g.audio.suona('salto', 0.4, 0.55);
  }
  function atterra() {
    const ang = angoloC(b.c, b.x), rel = b.beccheggio - ang, t = b.ariaT, tipo = b.volo;
    b.z = 0; b.alt = quotaC(b.c, b.x); b.vz = 0; b.aria = false; b.salto = false; b.volo = null; b.pendPrima = pendC(b.c, b.x); b.impennata = 0;
    const y = terra(b.c, b.x);
    b.sobbalzo = 0.15;
    if (tipo === 'buca') { b.beccheggio = ang; g.polvere(b.x, y, 4, 0.6); return; }          // il sobbalzo della buca: niente giudizio
    const fin = tut.finito ? P.dritto : P.drittoTutorial;
    if (Math.abs(rel) <= fin) {
      // dritto: la spinta, la polvere da tutte e due le ruote, un lampo bianco
      const sp = Math.min(P.spinta[2], P.spinta[0] + P.spinta[1] * t);
      b.v = Math.min(P.vMax + P.sovraMax, b.v + sp);
      b.atterraggio = { tipo: 'dritto', t: 0.35 };
      g.polvere(b.x - 9, y, 6, 1.1); g.polvere(b.x + 9, y, 6, 1.1); g.scintille(b.x, y - 2, 8, 0, ['#ffffff', '#fff6c8', '#c8f0ff']);
      g.audio.suona('atterra', 0.45, 1.25); g.audio.suona('dash', 0.3, 1.5); g.cam.trema(1, 0.08);
    } else if (Math.abs(rel) <= Math.max(P.storto, fin + 4)) {
      b.atterraggio = { tipo: 'ok', t: 0.2 };
      g.polvere(b.x, y, 5, 0.8); g.audio.suona('atterra', 0.35, 1);
    } else {
      // di muso o di coda: sbanda e rallenta
      b.v *= P.sbandaVel; b.sbanda = P.sbanda; b.atterraggio = { tipo: 'storto', t: 0.5 };
      g.scintille(b.x + (rel > 0 ? -12 : 12), y - 1, 10, rel > 0 ? -1 : 1); g.polvere(b.x, y, 8, 1.2);
      g.audio.suona('pesante', 0.4, 1.3); g.cam.trema(2, 0.18);
    }
    b.atterraggio.rel = rel;
    b.beccheggio = ang + stringi(rel, -6, 6);
    if (!tut.finito && PASSI[tut.k] && PASSI[tut.k].id === 'rampa' && tut.oggetto && tut.oggetto.saltata) {
      if (b.atterraggio.tipo === 'dritto' && b.usato) passoFatto();
      else { tut.ancora = 2.2; tut.consiglio = b.atterraggio.tipo === 'dritto' ? 'tasti' : rel > 0 ? 'su' : 'giu'; tut.oggetto.morta = true; tut.oggetto = null; }
    }
  }
  /* il colpetto: contro qualcuno cambiando corsia, contro il cancello, contro le macchine del tutorial */
  function colpetto(chi) {
    b.sbanda = Math.max(b.sbanda, 0.25); g.audio.suona('rimbalzo', 0.4, 1.2); g.cam.trema(1, 0.1);
    if (chi && chi !== pk) g.ambiente.clacson(0.6, -0.2);
  }

  /* ── gli urti: i veicoli nella propria corsia, le buche, i tombini, i coni ── */
  function urti() {
    const c = corsiaMoto(), x0 = coda(), x1 = muso();
    const ombra = b.dashT > 0 || b.dentro || fuga.attiva;            // (nella fuga la moto va da sola verso l'uscita: niente la ferma)
    if (b.dentro && !veicoli.some((q) => q.c === c && x1 > q.x - mezzaQ(q) && x0 < q.x + mezzaQ(q)) && !(pk.stato !== 'via' && Math.round(pk.c) === c && x1 > pk.x - mezzaP() + 2 && x0 < pk.x + mezzaP() - 2)) b.dentro = false;   // uscito: l'ombra finisce
    if (!ombra) {
      for (const q of veicoli) if (q.c === c && b.z < q.alto && x1 > q.x - mezzaQ(q) && x0 < q.x + mezzaQ(q)) {
        if (q.x < b.x && !q.investe && !q.parcheggiata) { q.x = x0 - mezzaQ(q) - 1; q.v = Math.min(q.v, b.v); continue; }   // da dietro (frenava): resta dietro, non investe
        if (!tut.finito || q.parcheggiata) { b.x = q.x - mezzaQ(q) - (MEZZA + 1) * kMoto() - 2; b.v = 0; colpetto(q); return; }
        if (q.investe && q.x < b.x) { cadi(); return; }                                           // investiti da quella che arriva da dietro
        tampona(q); return;
      }
      if (pk.stato !== 'via' && Math.round(pk.c) === c && b.z < ALTO.camioneta && x1 > pk.x - mezzaP() + 2 && x0 < pk.x + mezzaP() - 2) {
        if (pk.stato === 'reten') { if (b.x < pk.x) { b.x = pk.x - mezzaP() + 2 - (MEZZA + 1) * kMoto() - 2; b.v = 0; colpetto(pk); if (!pk.voce) parlaCamioneta(ALTO_LI, 1.6); } return; }   // ferma al retén: un colpetto (parte quando Vito le passa davanti)
        prendi(); return;
      }
    }
    // chi attraversa col rosso: preso in pieno si cade (d'ombra si passa)
    if (!ombra && b.z < 16) for (const s of semafori) for (const q of s.incrocio) {
      const yc = yCorsia(b.c); if (Math.abs(q.y - yc) > 5) continue;
      const xq = xIncrocio(s, q.y), mezza = q.moto ? 5 : 11;
      if (muso() > xq - mezza && coda() < xq + mezza) { g.ambiente.clacson(0.9, 0.2); cadi(); return; }
    }
    // i reductores: per terra la ruota davanti ci sbatte (a tutta si cade); in aria si passa sopra pulito (il premio) o lo
    // si tocca con le ruote (troppo basso: una botta piccola)
    for (const r of reductores) {
      if (r.preso) continue;
      const a = xRed(r, b.c), z = a + RD.largo;
      if (!b.aria) {
        if (b.x + 9 > a + 6 && b.x - 9 < z) {
          r.preso = true;
          if (b.v >= RD.cade && tut.finito) { g.audio.suona('pesante', 0.6, 0.7); cadi(); return; }
          if (b.v >= RD.botta) {
            b.v *= RD.vel; b.sbanda = Math.max(b.sbanda, RD.sbanda); decolla(70 + b.v * 0.3, angoloC(b.c, b.x) + 16, 'buca');
            g.audio.suona('pesante', 0.55, 1.1); g.audio.suona('rimbalzo', 0.5, 0.8); g.cam.trema(2.5, 0.2); g.scintille(b.x + 9, terra(b.c, b.x) - 3, 10, 1, ['#ffffff', '#ffe066', '#ff9a46']);
          } else { b.v *= 0.9; b.sobbalzo = 0.15; g.audio.suona('atterra', 0.3, 1.3); }
        }
      } else {
        const tocca = (w) => w > a && w < z && b.z < gobba(w, b.c) * 0.6;
        if (tocca(b.x + 9) || tocca(b.x - 9)) { r.preso = true; b.v *= 0.85; b.sbanda = Math.max(b.sbanda, 0.35); g.audio.suona('rimbalzo', 0.45, 1.1); g.cam.trema(1.2, 0.1); }
        else if (b.x - 9 > z && b.x - 9 < z + 60) {
          r.preso = true; r.pulito = true; b.v = Math.min(P.vMax + P.sovraMax, b.v + RD.premio);   // passato in aria, pulito: il premio
          g.audio.suona('raccogli', 0.25, 1.7); g.scintille(z, terra(b.c, z) - 6, 6, 0, ['#ffffff', '#fff6c8', '#ffe066']);
        }
      }
    }
    // per terra: le ruote sopra le buche e i tombini
    if (!b.aria && !ombra) {
      for (const o of buche) if (!o.colpito && o.corsia === c && o.tipo !== 'parche' && o.tipo !== 'fango') {
        const sopra = (w) => w > o.x0 + 2 && w < o.x1 - 2;
        if (!sopra(b.x + 9) && !sopra(b.x - 9)) continue;
        o.colpito = true;
        if (o.tipo === 'tombino' || o.tipo === 'zanja') { cadi(); return; }
        // la buca: il sobbalzo, sbanda, rallenta
        b.v *= P.bucaVel; b.sbanda = Math.max(b.sbanda, P.buca); decolla(70, angoloC(b.c, b.x) - 8, 'buca');
        g.audio.suona('pesante', 0.35, 1.6); g.polvere(o.x, terra(c, o.x), 7, 1, ['#3a3a40', '#5a5a5e', '#8a8a86']); g.cam.trema(1.5, 0.12);
      }
    }
    // i coni e le rampe
    for (const o of cose) {
      if (o.volo || o.morta || o.c !== c) continue;
      const a = o.x - o.w / 2, z = o.x + o.w / 2;
      if (o.tipo === 'rampa' || o.tipo === 'rampaT') { if (!b.aria && !b.rampa && b.x + 9 > a && b.x + 9 < a + 8 && !ombra) { b.rampa = o; o.saltata = true; } continue; }
      if (x1 - 2 <= a || x0 + 1 >= z) {
        // passato: il cono del tutorial saltato (o schivato)
        if (o.tut && x0 >= z && !o.passato) { o.passato = true; if (o.sopra) passoFatto(); else { o.morta = true; tut.oggetto = null; } }
        continue;
      }
      if (ombra) continue;
      if (b.z > (ALTO_COSA[o.tipo] || 6)) { o.sopra = true; continue; }    // (i coni alti 8: le ruote ci passano sopra già da 6)
      if ((o.tipo === 'conos' || o.tipo === 'barrera' || o.tipo === 'pilone') && tut.finito) { cadi(); return; }
      // il cono preso: vola via, si rallenta un po'
      o.volo = { vx: b.v * 0.6 + 40, vy: -140, z: 0, giro: 0 }; b.v *= 0.85; b.sbanda = Math.max(b.sbanda, 0.3);
      g.audio.suona('rimbalzo', 0.5, 1.4);
      if (o.tut) { tut.ancora = 1.2; tut.oggetto = null; }
    }
  }

  /* il tamponamento: la prima volta una botta (si rallenta sotto di lei, si sbanda, si rimbalza un po' indietro: per
     0,6 s la stessa non conta, ci si resta dietro); poi 5 s fragili, e la seconda botta è cadere */
  function tampona(q) {
    if (b.grazia && b.grazia.q === q && b.grazia.t > 0) { b.x = q.x - mezzaQ(q) - (MEZZA + 1) * kMoto() - 2; b.v = Math.min(b.v, Math.max(0, q.v - 20)); return; }
    if (b.fragile > 0) { suoni.crac(); g.audio.suona('vuoto', 0.6, 0.7); cadi(); return; }
    b.fragile = P.fragile; b.grazia = { q, t: 0.6 };
    b.x = q.x - mezzaQ(q) - (MEZZA + 1) * kMoto() - 2 - 7; b.v = Math.max(0, Math.min(b.v * 0.3, q.v - 50)); b.dashT = 0; b.scie = [];
    b.sbanda = Math.max(b.sbanda, 0.5); b.sobbalzo = 0.2; b.impennata = -6;
    g.audio.suona('rimbalzo', 0.7, 0.75); g.audio.suona('colpito', 0.45, 0.6); g.cam.trema(2.5, 0.22); g.ambiente.clacson(0.8, 0.1);
    g.scintille(b.x + MEZZA + 6, terra(b.c, b.x) - 8, 10, -1, ['#ffffff', '#ffe066', '#ff9a46']);
  }
  /* ── la caduta: Vito vola avanti girando, la moto striscia sul fianco con le scintille; poi si riparte ── */
  function cadi() {
    if (caduta || presa) return;
    const y = terra(b.c, b.x);
    caduta = { t: 0, x: b.x, y: y - b.z, vx: b.v * 0.55 + 30, vy: -170, giro: 0, mx: b.x, mv: b.v * 0.7, my: y, c: b.c, rip: false };
    vito.vita -= 1; g.ev('ferito', { x: b.x, y: y - 18, pericolo: true }); g.audio.suona('pesante', 0.7, 0.9);
    g.scintille(b.x + 10, y - 6, 16, 0, ['#ffffff', '#ffe066', '#ff9a46']);
    b.v = 0; b.dashT = 0; b.scie = []; b.fragile = 0; b.grazia = null;
  }
  function aggiornaCaduta(dt) {
    const c = caduta; c.t += dt;
    c.vy += 620 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.giro += dt * 12;
    const suolo = terra(c.c, c.x) - 4;
    if (c.y > suolo) { c.y = suolo; c.vy *= -0.3; c.vx *= 0.6; }
    c.mv = Math.max(0, c.mv - 260 * dt); c.mx += c.mv * dt; c.my = terra(c.c, c.mx);
    if (c.mv > 20 && Math.random() < dt * 40) g.scintille(c.mx - 6, c.my - 1, 2, -1);
    vito.x = c.x; vito.y = c.y; b.x = c.mx;
    if (c.t > P.caduta && !c.rip) {
      const morto = vito.vita <= 0, gapOra = distanza();
      c.rip = g.dissolvi(() => {
        if (morto) { vito.vita = vito.vitaMax; g.ev('morto', {}); riparti(vito.partenza.x, P.gapRipresa); }
        else riparti(ultimaRipresa, stringi(gapOra, P.gapMinCaduta, P.gapRipresa));
      }) !== false;
    }
  }
  /* ── presi: la camioneta accosta, ¡DEPORTADO!, e si torna agli ultimi musicanti ── */
  function prendi() {
    if (presa || caduta) return;
    presa = { t: 0, x: b.x }; b.v = 0; b.dashT = 0; b.scie = [];
    pk.voce = null; pk.parla = 2.4; presa.grido = DEPORTADO; g.audio.suona('pesante', 0.6, 0.7); g.cam.trema(2, 0.2);   // (il megafono urla: lo dice la scritta grande)
  }
  function aggiornaPresa(dt) {
    presa.t += dt; b.v = 0; b.aria = false; b.z = 0; b.vz = 0; b.alt = quotaC(b.c, b.x); b.beccheggio = angoloC(b.c, b.x);
    // la camioneta accosta di fianco (nella corsia accanto), un po' indietro: il funzionario col megafono all'altezza di Vito
    pk.v = 0; pk.x += ((b.x - 4) - pk.x) * Math.min(1, dt * 4); pk.meta = Math.min(2, Math.max(0, corsiaMoto() >= 2 ? corsiaMoto() - 1 : corsiaMoto() + 1));
    pk.c += Math.sign(pk.meta - pk.c) * Math.min(Math.abs(pk.meta - pk.c), P.corsiaP * 1.5 * dt);
    if (presa.t > 2.4 && !presa.rip) {
      presa.rip = g.dissolvi(() => { vito.vita = vito.vitaMax; g.ev('morto', {}); riparti(vito.partenza.x, P.gapRipresa); }) !== false;
    }
  }
  /* si riparte da x, fermi nella corsia di mezzo (dentro una ciclovia nella ciclovia), con la camioneta a gap px dietro; il
     traffico davanti torna com'era */
  function riparti(x, gap) {
    caduta = null; presa = null;
    posa(x, ciclovia(x) ? 3 : 1);                                  // (dentro una ciclovia si riparte nella ciclovia)
    veicoli.length = 0;
    for (const q of voci) q.nato = q.fa && q.fa.tipo === 'daDietro' ? q.x < x : q.x < x + 260;   // quelli già sullo schermo no (spunterebbero dal nulla)
    for (const k in blocchi) delete blocchi[k];                    // (i blocchi ripartono da dove erano scritti)
    for (const o of buche) if (o.x > x - 40) o.colpito = false;
    for (const r of reductores) if (r.x > x - 60) { r.preso = false; r.pulito = false; }
    for (const s of semafori) if (s.x > x - 60) { s.armato = false; s.fase = 'verde'; s.t = 9; s.incrocio = []; }
    for (let i = cose.length - 1; i >= 0; i--) { const o = cose[i]; if (o.fisso) { o.volo = null; o.colpito = false; o.sopra = false; o.x = o.x0; } else cose.splice(i, 1); }
    segni.length = 0;
    ultimaRipresa = x;
    if (US && x < US.fuga) { fuga.attiva = false; fuga.hold = null; }
    if (pk.stato !== 'via' && pk.stato !== 'reten') { pk.stato = 'caccia'; pk.x = x - CODA - gap - MEZZA_P; pk.v = 0; pk.c = pk.meta = 1; pk.attesa = 0.9; pk.voce = null; pk.slancio = 0; pk.prossimo = Math.max(pk.prossimo, 8); }
    prossimaMoto = 3;
    camera(0, true);
  }

  /* ── il tutorial: un comando alla volta; le cose per il passo (il cono, la rampa, le macchine) davanti a Vito ── */
  function tutorial(dt) {
    const p = PASSI[tut.k];
    if (!p) return;
    if (tut.ok > 0 || tut.prossimo) return;                          // la spunta: un attimo, poi il passo dopo
    const corsia = Math.round(b.meta);
    switch (p.id) {
      case 'gas': if (b.v > 105) passoFatto(); break;
      case 'freno': if (input.tenuto('sinistra') && b.v < 3) passoFatto(); break;
      case 'corsia': if (tut.su && tut.giu) passoFatto(); break;
      case 'salto':
        if (!tut.oggetto && tut.ancora <= 0.6) tut.oggetto = mettiDavanti('cono', 140, corsia);
        else if (tut.oggetto && !tut.oggetto.passato && !tut.oggetto.volo && b.x - MEZZA > tut.oggetto.x + 8) { tut.oggetto.morta = true; tut.oggetto = null; }   // schivato cambiando corsia: un altro
        break;
      case 'rampa':
        if (!tut.oggetto && tut.ancora <= 1.4 && !b.aria) tut.oggetto = mettiDavanti('rampa', 150, corsia);
        else if (tut.oggetto && !tut.oggetto.saltata && b.x - MEZZA > tut.oggetto.x + 12) { tut.oggetto.morta = true; tut.oggetto = null; }
        break;
      case 'dash':
        if (!tut.oggetto) tut.oggetto = mettiMacchine();
        else if (b.x - MEZZA > tut.oggetto.x + 26) passoFatto();
        break;
    }
    // contro il cancello col passo da fare (non c'è più posto): si torna all'inizio del parqueadero
    if (b.x + MEZZA > scenario.xCancello(yCorsia(b.c)) - 6 && b.v < 5 && p.id !== 'freno' && p.id !== 'corsia') { tut.fermoT += dt; if (tut.fermoT > 0.8) indietro(); } else tut.fermoT = 0;
  }
  function mettiDavanti(tipo, dx, corsia) {
    const x = b.x + dx;
    if (x + 60 > GATE - 10) { indietro(); return null; }
    const o = mettiCosa(tipo, x, corsia, { tut: true }); return o;
  }
  function mettiMacchine() {
    const x = b.x + 170;
    if (x + 60 > GATE - 10) { indietro(); return null; }
    // tre macchine parcheggiate di traverso su tutte e tre le corsie (la gente parcheggia come le pare): si passa solo d'ombra
    const cols = ['#2f7bd6', '#f4f0ea', '#8a1a2a'];
    for (let c = 0; c < 3; c++) nuovoVeicolo({ specie: c === 1 ? 'taxi' : 'carro', vel: 0, colore: cols[c] }, x + [8, 0, -7][c], c, { parcheggiata: true });   // (un po' storte)
    return { x };
  }
  function indietro() {
    if (tut.indietro) return;
    tut.indietro = g.dissolvi(() => {
      tut.indietro = false; tut.fermoT = 0;
      for (let i = veicoli.length - 1; i >= 0; i--) if (veicoli[i].parcheggiata) veicoli.splice(i, 1);
      for (let i = cose.length - 1; i >= 0; i--) if (cose[i].tut) cose.splice(i, 1);
      tut.oggetto = null; posa(M.inizioTutorial, 1); camera(0, true);
    }) !== false;
  }
  function passoFatto() {
    tut.ok = 0.9; tut.ancora = 0; tut.consiglio = null; g.audio.suona('raccogli', 0.55, 1.3);
    const p = PASSI[tut.k];
    if (tut.oggetto && p.id === 'dash') for (let i = veicoli.length - 1; i >= 0; i--) if (veicoli[i].parcheggiata) veicoli[i].lascia = true;
    tut.oggetto = null;
    tut.prossimo = true;
  }
  function avanzaTutorial() {
    if (!tut.prossimo || tut.ok > 0) return;
    tut.prossimo = false; tut.k++;
    if (PASSI[tut.k] && PASSI[tut.k].id === 'corsia') { tut.su = false; tut.giu = false; }   // (contano solo i cambi fatti adesso)
    if (tut.k >= PASSI.length) { tut.finito = true; apriCancello(); tut.via = 3.5; g.audio.suona('raccogli', 0.6, 1.6); }
  }

  /* ── il traffico ── */
  const api = { muso: 0, corsia: 0, v: 0, vista: 250, bip: (q) => suoni.bip(Math.abs(q.x - b.x) < 400 ? 0.3 : 0.15), stridio: (q) => { suoni.stridio(Math.abs(q.x - b.x) < 300 ? 0.45 : 0.2); g.polvere(q.x - q.w / 2 + 6, terra(q.c, q.x), 4, 0.5, ['#3a3a40', '#5a5a5e']); },
                libera: (c, x0, x1, q) => !occupata(c, x0, x1, q),
                parte: (q) => {                                      // la buseta che lascia il paradero: lo sbuffo nero del diesel, il clacson
                  const y = terra(q.c, q.x) - 4, k = stringi(1 - Math.abs(q.x - b.x) / 700, 0.15, 1);
                  for (let n = 0; n < 7; n++) fumi.push({ x: q.x - q.w / 2 - 2 - n * 2, y: y - Math.random() * 4, t: 0.9 + n * 0.08, r: 1 + n * 0.4, scuro: true });
                  g.ambiente.clacson(0.7 * k, stringi((q.x - b.x) / 300, -1, 1));
                } };
  function aggiornaTraffico(dt) {
    api.muso = b.x + MEZZA; api.corsia = corsiaMoto(); api.v = b.v; api.vista = g.cam.x + L - api.muso - 6;
    // nascono le voci quando Vito arriva a 420 px (fuori dallo schermo a destra); quelle da dietro quando Vito passa da lì:
    // dietro di lui nella sua corsia (dalla ciclovia: nella corsia accanto), dove gli arriveranno addosso in P.daDietro[0] s
    if (inSella) for (const q of voci) {
      if (q.nato) continue;
      if (q.fa && q.fa.tipo === 'daDietro') {
        if (b.x > q.x && tut.finito && !caduta && !presa && !fuga.attiva) {
          q.nato = true; const vel = Math.max(q.vel, b.v + P.daDietro[2]);
          nuovoVeicolo({ ...q, vel }, b.x - stringi((vel - b.v) * P.daDietro[0], 260, 640), Math.min(2, corsiaMoto()), { investe: true, fa: null });
        }
      } else if (b.x > xNascita(q) - (q.vel === 0 || (q.fa && FERME.includes(q.fa.tipo)) ? 1300 : 420)) {   // (quelle ferme nella bahía e al paradero ci sono già da prima; quella della retro e la buseta partono ferme)
        q.nato = true;
        if (q.blocco && blocchi[q.blocco] === undefined) blocchi[q.blocco] = tempo;
        const x = xNascita(q);
        if (x > g.cam.x + L + 30) nuovoVeicolo(q, x, q.corsia, q.fa && FERME.includes(q.fa.tipo) ? { v: 0 } : {});
      }
    }
    // le moto da dietro, veloci, nelle corsie dove non sta né Vito né la camioneta
    if (inSella && tut.finito && !caduta && !presa && !fuga.attiva && !(US && b.x > US.fuga - 1600) && (prossimaMoto -= dt) <= 0) {   // (non prima della fuga: in coda dietro la buseta c'è posto solo per la camioneta)
      prossimaMoto = 4 + Math.random() * 4;
      const libere = [0, 1, 2].filter((c) => c !== corsiaMoto() && c !== Math.round(pk.c) && !occupata(c, b.x - 300, b.x - 100));
      if (libere.length && b.v > 60) nuovoVeicolo({ specie: 'moto', vel: Math.max(300, b.v + 90 + Math.random() * 40), colore: ['#e8473c', '#2f7bd6', '#1b1b22'][Math.floor(Math.random() * 3)] }, b.x - 230, libere[Math.floor(Math.random() * libere.length)]);
    }
    for (const q of veicoli) {
      if (q.parcheggiata) { if (q.lascia && Math.abs(q.x - b.x) > 300) q.morto = true; continue; }
      // chi c'è davanti nella sua corsia (un veicolo, la moto, la camioneta): ci si mette dietro. Quella che arriva da dietro
      // a tutta per Vito non frena: suona
      let gap = Infinity, vd = 0, moto = false;
      for (const o of veicoli) if (o !== q && o.c === q.c && o.x > q.x) { const d = o.x - o.w / 2 - (q.x + q.w / 2); if (d < gap) { gap = d; vd = o.v; } }
      if (inSella && !caduta && corsiaMoto() === q.c && b.x > q.x) {
        const d = coda() - (q.x + q.w / 2);
        if (q.investe) {
          q.vMax = Math.max(q.vMax, b.v + P.daDietro[2]);                          // a tutta: gli arriva addosso anche se Vito accelera
          if (d / Math.max(1, q.v - b.v) < P.daDietro[1] && (q.clacsonT -= dt) <= 0) { q.clacsonT = 0.6; g.ambiente.clacson(0.8, -0.6); }
        }
        else if (d < gap) { gap = d; vd = b.v; moto = true; }
      }
      if (pk.stato !== 'via' && Math.round(pk.c) === q.c && pk.x > q.x) { const d = pk.x - MEZZA_P - (q.x + q.w / 2); if (d < gap) { gap = d; vd = pk.v; moto = false; } }
      let meta = q.vMax;
      if (q.fa && COMPORTAMENTI[q.fa.tipo]) meta = Math.min(meta, COMPORTAMENTI[q.fa.tipo](q, dt, q.fa, api));
      if (gap < 200) meta = Math.min(meta, Math.max(0, vd + (gap - 12) * 2.4));
      meta = Math.min(meta, aPasso(q.x + q.w / 2, q.c, 550, q.w));               // i reductores: a passo
      if (!q.investe) meta = Math.min(meta, alSemaforo(q.x + q.w / 2, q.c, q.v, 550)); // i semafori
      q.v += stringi(meta - q.v, -(q.freno || 550) * dt, 200 * dt); q.x += q.v * dt;
      if (q.stopFisso && q.v > 25 && Math.random() < dt * 40) segni.push({ x: q.x - q.w / 2 + 8, y: terra(q.c, q.x), t: 2.5 }, { x: q.x + q.w / 2 - 12, y: terra(q.c, q.x), t: 2.5 });   // le strisciate dell'inchiodata
      if (moto && gap < 30 && q.v < q.vMax - 30 && (q.clacsonT -= dt) <= 0) { q.clacsonT = 1.8 + Math.random(); g.ambiente.clacson(0.5, -0.4); }
    }
    // si tolgono lontano: dietro a Vito e alla camioneta, o molto avanti
    const dietro = Math.min(b.x, pk.stato !== 'via' ? pk.x : b.x) - 360 - 640;
    for (let i = veicoli.length - 1; i >= 0; i--) { const q = veicoli[i]; if (q.morto || q.x < dietro || q.x > b.x + 1500) veicoli.splice(i, 1); }
  }
  function aggiornaOltre(dt) {                                       // l'altra carreggiata: di là, verso sinistra, nella foschia
    const cx = g.cam.x;
    for (const o of OLTRE) if ((o.t -= dt) <= 0) {
      o.t = 1.1 + Math.random() * 2.4;
      const sp = ['taxi', 'taxi', 'carro', 'buseta', 'moto', 'camion'][Math.floor(Math.random() * 6)], col = ['#e8473c', '#2f7bd6', '#f4f0ea', '#3aa85a', '#f08a24'][Math.floor(Math.random() * 5)];
      const kv = sp + col; if (!VELATI[kv]) VELATI[kv] = velato(sprite(sp, col, -1), 'rgba(150,170,196,0.42)');
      const img = VELATI[kv];
      if (cx + L + 60 > GATE + 40) oltre.push({ img, x: cx + L + 60, y: o.y, v: 150 + Math.random() * 70 });   // (solo sull'avenida)
    }
    for (const q of oltre) q.x -= q.v * dt;
    for (let i = oltre.length - 1; i >= 0; i--) if (oltre[i].x < g.cam.x - 120) oltre.splice(i, 1);
  }
  function aggiornaCose(dt) {
    for (const o of cose) if (o.volo) { const f = o.volo; f.vy += 600 * dt; f.z -= f.vy * dt; o.x += f.vx * dt; f.giro += dt * 14; f.vx *= 0.99; if (f.z < 0 && f.vy > 0) { f.z = 0; f.vy *= -0.35; f.vx *= 0.5; if (Math.abs(f.vy) < 30) { f.vy = 0; f.fermo = true; } } }
    for (let i = cose.length - 1; i >= 0; i--) { const o = cose[i]; if ((o.morta || (o.volo && o.volo.fermo)) && !o.fisso && Math.abs(o.x - b.x) > 340) cose.splice(i, 1); }
    avanzaTutorial();
  }
  /* la macchina da dietro più vicina nella corsia di Vito (per la freccia sul bordo e il rombo) */
  function minacciaDietro() {
    let q0 = null, d0 = Infinity;
    for (const q of veicoli) if (q.investe && q.x < b.x) { const d = coda() - (q.x + mezzaQ(q)); if (d > -10 && d < d0) { d0 = d; q0 = q; } }
    return q0 ? { q: q0, d: d0 } : null;
  }

  /* le righe della velocità (sullo schermo): sopra i palazzi e sul marciapiede di qua, mai sulle corsie; più fitte e più
     lunghe quanto più si va forte */
  const righe = []; let rigaT = 0;
  function aggiornaVento(dt) {
    const k = inSella && !caduta && !presa && tut.finito && fuga.hold === null ? (b.v - 300) / 160 : 0;   // (con la camera ferma sull'incrocio no)
    if (k > 0) {
      rigaT += dt * Math.min(1.4, k) * 40;
      const y0 = yCorsia(0) - quota(b.x) - g.cam.y, y3 = yCorsia(DY.length - 1) - quota(b.x) - g.cam.y;
      while (rigaT > 1) {
        rigaT--;
        const su = Math.random() < 0.6, a = su ? 4 : y3 + 12, z = su ? y0 - 44 : A - 3;
        if (z - a > 4) righe.push({ x: L + Math.random() * 30, y: Math.round(a + Math.random() * (z - a)), l: Math.round(8 + Math.random() * 18 * Math.min(1.4, k)), v: b.v * (1.6 + Math.random() * 0.9), al: 0.18 + Math.random() * 0.3 });
      }
    }
    for (const r of righe) r.x -= r.v * dt;
    for (let i = righe.length - 1; i >= 0; i--) if (righe[i].x + righe[i].l < 0) righe.splice(i, 1);
  }

  /* ── la camioneta: dietro, a elastico; il traffico la ferma; cambia corsia per stare dietro a Vito ── */
  function distanza() { return coda() - (pk.x + mezzaP()); }   // (dal fanalino della moto al muso della camioneta, lungo la x)
  /* la fuga comincia: la moto va da sola verso l'uscita; la camioneta, se era rimasta molto indietro (fuori dallo schermo),
     si riavvicina di colpo, così arriva in coda all'incrocio mentre Vito se ne va */
  function iniziaFuga() {
    fuga.attiva = true; fuga.megaT = 0.6; fuga.frase = 0;
    if (pk.stato === 'caccia' && distanza() > US.gap) {                // (fuori dallo schermo, in un posto libero)
      let x = b.x - CODA - US.gap - MEZZA_P, c = Math.round(pk.c);
      for (let k = 0; k < 12; k++, x -= 40) { const libera = [c, 2, 1, 0].find((cc) => !occupata(cc, x - MEZZA_P - 10, x + MEZZA_P + 10, pk)); if (libera !== undefined) { c = libera; break; } }
      pk.x = x; pk.c = pk.meta = c;
    }
    pk.slancio = 0; pk.prossimo = 99;
  }
  function aggiornaCamioneta(dt) {
    pk.luce += dt;
    if (pk.stato === 'via') return;
    if (pk.stato === 'reten') {                                      // ferma al retén: vede Vito che passa
      if (!pk.avvisato && Math.abs(b.x - pk.x) < 130) { pk.avvisato = true; parlaCamioneta(FRASI[1], 1.6); }   // (avvicinandosi: i documenti!)
      if (coda() > pk.x + mezzaP() + 6) { pk.stato = 'caccia'; pk.attesa = 0.7; parlaCamioneta(ALTO_LI, 1.8); pk.megaT = 4; }   // Vito le passa davanti
      return;
    }
    const gap = distanza();
    const sz = SEZ.find((s) => pk.x >= s.x0 && pk.x < s.x1), cc = (sz && sz.caccia) || {};   // (l'ora di punta: la camioneta più vicina)
    let vT = cc.vCaccia ?? P.vCaccia; const el = cc.elastico ?? P.elastico;
    if (gap > el) vT += Math.min(P.elasticoMax, (gap - el) * P.kElastico);
    // lo slancio: l'autista dà gas per un po' (e il megafono lo dice); poi l'elastico la riporta dov'era
    if (!caduta && !presa && pk.attesa <= 0) {
      if (pk.slancio > 0) { pk.slancio -= dt; vT += P.slancio[0]; }
      else if ((pk.prossimo -= dt) <= 0) { pk.slancio = P.slancio[1]; pk.prossimo = P.slancio[2] + Math.random() * P.slancio[3]; parlaCamioneta(FRASI[pk.frase++ % FRASI.length]); pk.megaT = 4; }
    }
    const pp = pend(pk.x); vT *= pp > 0 ? 1 - P.salitaP * pp : 1 - 0.1 * pp;      // in salita piano, in discesa un filo di più
    if (caduta) vT *= 0.6;
    if (presa) return;
    if (pk.attesa > 0) { pk.attesa -= dt; vT = 0; }
    // chi c'è davanti nella sua corsia
    const c = Math.round(pk.c);
    let davanti = null, dg = Infinity;
    for (const q of veicoli) if (q.c === c && q.x > pk.x) { const d = q.x - q.w / 2 - (pk.x + MEZZA_P); if (d > -10 && d < dg) { dg = d; davanti = q; } }
    if (gap > P.fuoriVista && !fuga.attiva) davanti = null;          // fuori dallo schermo: si fa largo (nella fuga no: resta in coda)
    if (davanti && fuga.attiva) vT = Math.min(vT, davanti.v + Math.sqrt(2 * 560 * Math.max(0, dg - 8)));   // (in coda: frena per tempo e si ferma dietro)
    else if (davanti && dg < 140) vT = Math.min(vT, Math.max(0, davanti.v + (dg - 12) * 3));
    vT = Math.min(vT, aPasso(pk.x + MEZZA_P, Math.round(pk.c), P.frenoP * 0.9, 2 * MEZZA_P));   // i reductores: frena e ci passa a passo
    if (strette.some(([p, q]) => pk.x + MEZZA_P > p - 60 && pk.x - MEZZA_P < q)) vT = Math.min(vT, P.strettaP);   // nella strettoia, larga, va piano
    for (const s of semafori) if (s.fase === 'rosso') { const d = xStop(s, Math.round(pk.c)) - (pk.x + MEZZA_P); if (d > -2 * MEZZA_P - 40 && d < 320) vT = Math.min(vT, Math.max(P.semaforoP, Math.sqrt(P.semaforoP ** 2 + 2 * P.frenoP * Math.max(0, d)))); }   // col rosso: piano, con la sirena
    // la corsia: quella di Vito (la ciclovia no: lì resta accanto); se è chiusa davanti, un'altra libera
    if (fuga.attiva) { const k = pk.meta + Math.sign(2 - pk.meta); if (Math.abs(pk.c - pk.meta) < 0.05 && pk.meta !== 2 && !occupata(k, pk.x - MEZZA_P - 16, pk.x + MEZZA_P + 16, pk)) pk.meta = k; }   // la fuga: va verso l'uscita dietro a Vito (nella corsia 2, quando c'è posto), e lì resta in coda
    else if ((pk.cambioT -= dt) <= 0 && Math.abs(pk.c - pk.meta) < 0.05) {
      const voluta = PONTI.some((p) => pk.x > p.inizio - 400 && pk.x < p.fine) ? Math.min(1, corsiaMoto()) : Math.min(2, corsiaMoto());   // (sul ponte va sempre)
      const libera = (k) => !occupata(k, pk.x - MEZZA_P - 16, pk.x + MEZZA_P + 80, pk);
      let meta = pk.meta;
      if (voluta !== pk.meta && libera(voluta) && Math.abs(voluta - pk.meta) === 1) meta = voluta;
      else if (voluta !== pk.meta && Math.abs(voluta - pk.meta) === 2 && libera(1)) meta = 1;
      else if (davanti && dg < 110 && davanti.v < vT + 1) { for (const k of [pk.meta - 1, pk.meta + 1]) if (k >= 0 && k <= 2 && libera(k)) { meta = k; break; } }
      if (meta !== pk.meta) { pk.meta = meta; pk.cambioT = 0.7; }
    }
    pk.c += Math.sign(pk.meta - pk.c) * Math.min(Math.abs(pk.meta - pk.c), P.corsiaP * dt);
    pk.v += stringi(vT - pk.v, -P.frenoP * dt, P.accP * dt); pk.x += pk.v * dt;
    // il megafono, quando è vicina (nella fuga: ferma in coda dietro la buseta, mentre Vito se ne va)
    if (fuga.attiva) { if (pk.v < 40 && fuga.hold !== null && (fuga.megaT -= dt) <= 0) { fuga.megaT = 1.6; parlaCamioneta(INCASTRATA[fuga.frase++ % INCASTRATA.length], 1.4); if (fuga.frase === 1) g.ambiente.clacson(0.5, -0.3); } }
    else if ((pk.megaT -= dt) <= 0 && gap < 260 && !caduta) { pk.megaT = 3.6 + Math.random(); parlaCamioneta(FRASI[pk.frase++ % FRASI.length]); }
    // presa: la raggiunge (d'ombra no)
    const separati = qPonte(b.x) > 4 && (Math.round(pk.c) <= 1) !== (corsiaMoto() <= 1);   // uno sul ponte, l'altro sotto
    if (gap <= 0 && gap > -2 * MEZZA_P && pk.attesa <= 0 && b.dashT <= 0 && !b.dentro && !caduta && tut.finito && !separati && !fuga.attiva) prendi();
  }

  /* ── i suoni: la sirena (forte e acuta quando è vicina), il motore della GN, il rombo di quella da dietro ── */
  function audio() {
    const gap = pk.stato === 'caccia' ? distanza() : pk.stato === 'reten' ? Math.abs(b.x - pk.x) + 120 : Infinity;
    const k = Math.max(0, 1 - gap / P.sirenaFin), md = minacciaDietro();
    suoni.aggiorna({ sirena: presa ? 0.9 : Math.max(k, pk.slancio > 0 ? 0.6 : 0), vicino: Math.max(pk.slancio > 0 ? 0.7 : 0, 1 - gap / 300), motore: caduta || presa ? 0 : 1,
                     giri: b.giri, gas: input.tenuto('destra') && !b.aria, aria: b.aria, vento: caduta || presa ? 0 : b.v / P.vMax,
                     rombo: md ? Math.max(0, 1 - md.d / Math.max(200, (md.q.v - b.v) * P.daDietro[0])) : 0 });
  }

  /* ════════════ la camera: Vito a sinistra quando va forte (si vede cosa arriva); su e giù con la strada ════════════ */
  let avanti = 0, quotaCam = 0;
  /* lo sfondo del gioco (arte/sfondo.js: il cielo, le Ande, la città) qui va più su che negli altri livelli: la strada sta
     a metà schermo e di là ci sono i palazzi alti. 44 px in su, tutti gli strati insieme (pixel 1:1, solo spostato). Sulla
     loma lo sfondo segue la camera che sale (quasi del tutto: un filo di parallasse), così si vede sempre la stessa fascia
     che per strada (le creste, i fianchi alti, le torri della città), mai la parte bassa né il fondo: il panorama lo
     fanno i lati aperti, la ringhiera, il cielo e il mirador */
  const alzaSfondo = () => 44;
  const salitaCamera = () => (inSella ? (quotaCam + panorama() * 22) * 0.92 : 0);
  /* in cima alle lome la camera guarda un po' più su (la strada scende sullo schermo): il panorama. 0 in basso, 1 in cima */
  const LOME = M.lome || [];
  const panorama = () => { let k = 0; for (const l of LOME) k = Math.max(k, stringi(quotaCam / l.alto, 0, 1) * (quotaCam > 1 && b.x > l.inizio - 200 && b.x < l.fine + 400 ? 1 : 0)); return k * k; };
  const unione = () => { const r = g.STANZE; return { x0: Math.min(...r.map((s) => s.x0)), x1: Math.max(...r.map((s) => s.x1)), y0: Math.min(...r.map((s) => s.y0)), y1: Math.max(...r.map((s) => s.y1)) }; };
  let U = null;
  function camera(dt, subito = false) {
    U = U || unione();
    const gap = pk.stato === 'caccia' ? distanza() : Infinity;
    const voluto = stringi(b.v * 0.36, 0, 110) - (gap < 140 ? 34 : 0);
    avanti = subito ? voluto : avanti + (voluto - avanti) * Math.min(1, dt * 1.6);
    const cx = caduta ? caduta.x : b.x;
    const cc = caduta ? caduta.c : b.c, xq = cx + avanti * 0.5 + b.v * 0.25;
    let qv = quotaC(cc, xq) + scendeUscita(cc, xq) + scendeBaia(cc, xq);      // (la discesa dell'uscita e la bahía no: la camera resta all'altezza della strada)
    if (b.aria && !caduta) qv = Math.max(qv, b.alt - 66);                      // in aria (la cresta, le rampe): non esce dallo schermo in alto (con la livella sopra)
    const su = b.alt + 176 - yCorsia(b.c) - panorama() * 22;                  // (salendo guarda avanti, verso la cima, ma Vito resta sullo schermo: per terra al massimo a y 171)
    if (!caduta) qv = Math.min(qv, su);
    quotaCam = subito ? qv : quotaCam + (qv - quotaCam) * Math.min(1, dt * 8);
    if (!caduta) quotaCam = stringi(quotaCam, b.alt - (b.aria ? 95 : 60), Math.max(su, b.alt - 60));
    g.cam.x = stringi(cx + avanti - L / 2, U.x0, U.x1 - L);
    if (fuga.hold !== null) { fuga.camX = subito || fuga.camX === undefined ? g.cam.x : fuga.camX + (fuga.hold - fuga.camX) * Math.min(1, dt * 3); g.cam.x = fuga.camX; quotaCam = 0; }   // l'uscita: la camera resta sull'incrocio, Vito se ne va
    else fuga.camX = undefined;
    g.cam.y = stringi(Y0 - 16 - A * 0.55 - quotaCam - panorama() * 22, U.y0, U.y1 - A);
    if (g.cam.scossaT > 0) g.cam.scossaT -= dt;
  }

  /* ════════════ il disegno ════════════ */
  const segni = [];                                                  // le strisciate della frenata sull'asfalto
  const fumi = [];
  function fumo(x, y) { fumi.push({ x, y, t: 0.6, r: 1 }); }
  function posaVito() {
    if (b.aria) return b.posaAria;
    return b.frena || b.impennata > 6 ? 'indietro' : 'dritto';
  }
  function angolo() {
    let a = b.beccheggio;
    if (b.sbanda > 0) a += Math.sin(tempo * 40) * 6 * Math.min(1, b.sbanda / 0.3);
    if (accensione > 0) a += Math.sin(tempo * 50) * 2;
    return stringi(Math.round(a / 5) * 5, -45, 45);
  }
  // dove va disegnato il perno della sella (il centro della moto all'altezza dei mozzi): per terra con tutte e due le
  // ruote sulla strada (o la ruota di dietro, nell'impennata), in aria all'altezza giusta
  function perno(x, yLinea, alt, a, aria) {
    if (aria) return [x, yLinea - alt - SELLA.perno];
    const s = angoloC(b.c, x), rel = Math.abs(a - s) / GRADI;
    return [x, yLinea - alt - SELLA.perno / Math.cos(s / GRADI) - 9 * Math.sin(rel)];
  }
  function disegnaSella(ctx, v, x, y0, a, nome, ombra, alfa = 1) {
    const giro = Math.floor(b.strada / 5) % 2, vento = !ombra && b.v > 330 && !caduta, s = (vento ? SELLE_VENTO : SELLE)[nome][giro][a][ombra ? 'ombra' : 'vero'];
    const sx = Math.round(x - v.x - SELLA.cx), sy = Math.round(y0 - v.y - (SELLA.cy - SELLA.perno));
    if (alfa < 1) ctx.globalAlpha = alfa;
    ctx.drawImage(s, sx, sy);
    ctx.globalAlpha = 1;
    if (!ombra && b.fragile > 0 && Math.floor(tempo * (b.fragile < 1.2 ? 16 : 8)) % 2 === 0) ctx.drawImage(rossa({ k: `${vento}${nome}${giro}${a}`, c: s }), sx, sy);
  }
  function ombraTerra(ctx, v, x, y, w, k = 0.35) {
    ctx.fillStyle = `rgba(16,10,26,${k})`; ctx.fillRect(Math.round(x - w / 2 - v.x), Math.round(y - 1 - v.y), Math.round(w), 2); ctx.fillRect(Math.round(x - w / 2 + 2 - v.x), Math.round(y + 1 - v.y), Math.round(w - 4), 1);
  }
  /* un veicolo (o la camioneta) per terra alla x: in salita o in discesa lo si gira sulla strada */
  function veicoloPerTerra(ctx, v, img, x, yTerra, sobbalzo = 0, c = 9) {
    const a = Math.atan(pendC(c, x));
    if (Math.abs(a) < 0.01) { ctx.drawImage(img, Math.round(x - img.width / 2 - v.x), Math.round(yTerra - img.height - v.y + sobbalzo)); return [Math.round(x - img.width / 2 - v.x), Math.round(yTerra - img.height - v.y + sobbalzo)]; }
    ctx.save(); ctx.translate(Math.round(x - v.x), Math.round(yTerra - v.y + sobbalzo)); ctx.rotate(-a); ctx.drawImage(img, -Math.round(img.width / 2), -img.height); ctx.restore();
    return null;
  }

  /* el reductor, dipinto una volta: ogni riga della strada (dalla più lontana alla più vicina) ha la sua gobba alta RD.alto,
     in tralice come le strisce pedonali; le strisce gialle e nere dipinte sopra, la faccia di qua in ombra, il contorno */
  const GOBBA = (() => {
    const h = GIU_ - SU_, W = RD.largo + Math.ceil(h * 0.4) + 4, H = h + RD.alto + 4, c = tela(W, H), x = c.getContext('2d');
    for (let y = SU_ + 1; y < GIU_; y++) {
      const ox = 2 + Math.round((GIU_ - y) * 0.4), base = y - SU_ + RD.alto + 1;
      for (let k = 0; k < RD.largo; k++) {
        const hh = Math.max(1, Math.round(RD.alto * Math.sin(Math.PI * (k + 0.5) / RD.largo))), giallo = Math.floor((k + (GIU_ - y) * 0.5) / 4) % 2 === 0;
        for (let j = 0; j < hh; j++) {
          const cima = j === hh - 1, davanti = y >= GIU_ - 2;
          x.fillStyle = giallo ? (cima ? '#ffe680' : davanti ? '#c89a00' : '#f2c200') : (cima ? '#5a5a62' : davanti ? '#101014' : '#1e1e24');
          x.fillRect(ox + k, base - j, 1, 1);
        }
      }
    }
    return contorno(c);
  })();
  const GOBBA_OX = 2, GOBBA_OY = RD.alto + 1 - SU_;                            // dove sta (r.x, SU_) nella tela
  const BANDA = (() => {                                                     // la riga bianca dipinta di traverso prima del reductor
    const h = GIU_ - SU_, c = tela(Math.ceil(h * 0.4) + 4, h), x = c.getContext('2d');
    for (let y = SU_ + 1; y < GIU_; y++) { x.fillStyle = (y - SU_) % 11 === 0 ? 'rgba(236,232,220,0.55)' : 'rgba(236,232,220,0.85)'; x.fillRect(Math.round((GIU_ - y) * 0.4), y - SU_, 3, 1); }
    return c;
  })();
  const BANDE = [330, 262, 202, 150, 106, 70, 42];                           // le righe bianche prima del reductor, sempre più fitte

  /* lo sfondo (i palazzi, l'altra carreggiata), i musicanti, lo spartitraffico e la strada, le buche */
  function disegnaFondo(ctx, v, t, aggancio = {}) {
    // (dietro c'è lo sfondo del gioco, arte/sfondo.js: le Ande e la città, alzate di alzaSfondo())
    scenario.disegna(ctx, v, 'lontano', t);
    if (aggancio.musicanti) aggancio.musicanti();
    ctx.save(); ctx.beginPath(); ctx.rect(GATE - v.x, -A, 1e5, A * 3); ctx.clip();          // (l'altra carreggiata comincia dopo il parqueadero)
    for (const q of oltre) { const sx = Math.round(q.x - q.img.width / 2 - v.x); if (sx > -80 && sx < L + 10) veicoloPerTerra(ctx, v, q.img, q.x, q.y - quota(q.x)); }
    ctx.restore();
    scenario.disegna(ctx, v, 'vicino', t);
    for (const s of semafori) if (s.x - 80 < v.x + L + 20 && s.x + 40 > v.x) disegnaSemaforo(ctx, v, s, t);
    for (const p of PONTI) if (p.inizio < v.x + L + 10 && p.fine > v.x - 10) disegnaRampa(ctx, v, p, t);
    // le buche, i tombini, i rattoppi (a filo dell'asfalto, nella loro corsia)
    for (const o of buche) {
      const sx = Math.round(o.x0 - v.x); if (sx > L + 10 || sx + o.w < -10) continue;
      disegnaBuca(ctx, o, sx, Math.round(terra(o.corsia, o.x) - v.y), t);
    }
    // i reductores e le righe bianche prima (di traverso su tutte le corsie)
    for (const r of reductores) {
      if (r.x - 340 > v.x + L + 20 || r.x + 60 < v.x) continue;
      for (const d of BANDE) { const sx = Math.round(r.x - d - v.x); if (sx > -24 && sx < L + 4) ctx.drawImage(BANDA, sx, Math.round(SU_ - quota(r.x - d) - v.y)); }
      ctx.drawImage(GOBBA, Math.round(r.x - GOBBA_OX - v.x), Math.round(-GOBBA_OY - quota(r.x) - v.y));
    }
    // le strisciate della frenata
    ctx.fillStyle = 'rgba(20,18,24,0.35)';
    for (let i = segni.length - 1; i >= 0; i--) { const s = segni[i]; s.t -= 1 / 60; if (s.t <= 0) { segni.splice(i, 1); continue; } ctx.globalAlpha = Math.min(1, s.t); ctx.fillRect(Math.round(s.x - v.x), Math.round(s.y - v.y), 3, 1); }
    ctx.globalAlpha = 1;
    scenario.cancello(ctx, v, cancello, t);                         // la talanquera
  }
  /* il semaforo col conto alla rovescia: il palo giallo dallo spartitraffico, il braccio sopra le corsie, due lanterne
     (rosso, giallo, verde: quella accesa col bagliore) e accanto la scatola nera coi secondi; la riga di stop larga */
  function disegnaSemaforo(ctx, v, s, t) {
    for (let k = 0; k < 2; k++) ctx.drawImage(BANDA, Math.round(xStop(s, 3) - (GIU_ - SU_) * 0 - 3 + k * 2 - v.x), Math.round(SU_ - quota(s.x) - v.y));
    const px = Math.round(s.x - 64 - v.x), base = Math.round(108 - quota(s.x) - v.y), top = base - 92;
    ctx.fillStyle = '#1b1426'; ctx.fillRect(px - 1, top - 1, 6, 94); ctx.fillRect(px - 1, top + 1, 66, 5);
    ctx.fillStyle = '#f2c200'; ctx.fillRect(px, top, 4, 92); ctx.fillRect(px, top + 2, 64, 3); ctx.fillStyle = '#ffe066'; ctx.fillRect(px, top, 1, 92); ctx.fillRect(px, top + 2, 64, 1);
    ctx.fillStyle = '#b08a20'; ctx.fillRect(px - 2, base - 4, 8, 4);
    const col = { verde: '#3aff6a', giallo: '#ffd21a', rosso: '#ff3a30' }[s.fase], k0 = { rosso: 0, giallo: 1, verde: 2 }[s.fase];
    for (const lx of [px + 40, px + 54]) {
      ctx.fillStyle = '#1b1426'; ctx.fillRect(lx - 2, top + 4, 11, 24); ctx.fillStyle = '#f2c200'; ctx.fillRect(lx - 1, top + 5, 9, 22); ctx.fillStyle = '#16181e'; ctx.fillRect(lx, top + 6, 7, 20);
      for (let k = 0; k < 3; k++) { ctx.fillStyle = k === k0 ? col : '#2a2c34'; ctx.fillRect(lx + 1, top + 7 + k * 6, 5, 5); }
      ctx.globalAlpha = 0.28; ctx.fillStyle = col; ctx.fillRect(lx - 3, top + 5 + k0 * 6, 13, 9); ctx.globalAlpha = 1;
    }
    const n = String(Math.max(0, Math.ceil(s.armato ? s.t : 9))).padStart(2, '0'), bx = px + 22;
    ctx.fillStyle = '#1b1426'; ctx.fillRect(bx - 1, top + 6, 13, 11); ctx.fillStyle = '#0a0a0e'; ctx.fillRect(bx, top + 7, 11, 9);
    scrivi(ctx, n, bx + 2, top + 9, s.fase === 'giallo' ? '#ffd21a' : col);
  }
  /* il cavalcavia della Calle 10: per le corsie 0 e 1 la rampa e il piano (l'asfalto con la riga, il muro di cemento di
     qua coi graffiti, le ringhiere); sotto il piano, sulle corsie 2 e 3, l'ombra e l'asfalto dipinto a strisce rosse e gialle */
  const Y_MEZZO = Math.round((yCorsia(1) + yCorsia(2)) / 2) - 1;          // dove finisce di qua la strada del ponte (tra la corsia 1 e la 2)
  const GRAF = ['#e8478a', '#2f9ad6', '#f2c200', '#3aa85a', '#e8742a', '#8a4fd6'];
  function disegnaRampa(ctx, v, p, t) {
    for (let sx = Math.max(0, Math.floor(p.inizio - v.x)); sx < Math.min(L, Math.ceil(p.fine - v.x)); sx++) {
      const wx = v.x + sx, q = Math.round(qPonte(wx)); if (q <= 0) continue;
      const yTop = Math.round(SU_ - q - v.y), yMezzo = Math.round(Y_MEZZO - q - v.y), yBase = Math.round(Y_MEZZO - v.y);
      ctx.fillStyle = h2c(wx, 3) ? '#6a6a66' : '#626260'; ctx.fillRect(sx, yTop, 1, yMezzo - yTop);                    // l'asfalto del ponte
      ctx.fillStyle = '#e8e4d8'; ctx.fillRect(sx, yTop + 1, 1, 1); if (Math.floor(wx / 12) % 2 === 0) ctx.fillRect(sx, Math.round((yCorsia(0) + yCorsia(1)) / 2) - 1 - q - v.y, 1, 1);
      ctx.fillStyle = (wx % 5 === 0) ? '#3a3e48' : '#2a2e38'; ctx.fillRect(sx, yTop - 5, 1, wx % 5 === 0 ? 5 : 1); ctx.fillStyle = '#8a909c'; ctx.fillRect(sx, yTop - 6, 1, 1);   // la ringhiera di là
      for (let y = yMezzo; y < yBase; y++) {                                                                               // il muro di qua, di cemento
        const giunto = ((y - yMezzo) % 7 === 6) || (wx % 24 === 0);
        ctx.fillStyle = giunto ? '#8a8478' : y > yBase - 4 ? '#9a9486' : '#b8b2a6'; ctx.fillRect(sx, y, 1, 1);
      }
      const gx = Math.floor(wx / 46);                                                                                  // i graffiti sul muro
      if (h2c(gx, 7) && yBase - yMezzo > 14) { const col = GRAF[gx % GRAF.length], y0 = yBase - 12 - (gx % 3) * 2; if ((wx % 46) > 6 && (wx % 46) < 38 && Math.sin(wx * 0.7 + gx) > -0.3) { ctx.fillStyle = col; ctx.fillRect(sx, y0 + Math.round(Math.sin(wx * 0.5) * 2), 1, 4); } }
      ctx.fillStyle = '#1b1426'; ctx.fillRect(sx, yMezzo, 1, 1);
      ctx.fillStyle = '#2a2e38'; ctx.fillRect(sx, yMezzo - 4, 1, 1); if (wx % 6 === 0) { ctx.fillStyle = '#3a3e48'; ctx.fillRect(sx, yMezzo - 4, 1, 4); }   // la ringhiera di qua
      if (wx > p.cima0 && wx < p.cima1) {                                                                              // sotto il ponte: l'ombra, le strisce dipinte
        const y2 = Math.round(Y_MEZZO + 1 - v.y), y3 = Math.round(GIU_ - v.y);
        ctx.fillStyle = Math.floor((wx + 4) / 9) % 2 ? 'rgba(200,40,40,0.5)' : 'rgba(240,190,20,0.5)'; ctx.fillRect(sx, y2 + 2, 1, y3 - y2 - 4);
        ctx.fillStyle = 'rgba(10,8,20,0.38)'; ctx.fillRect(sx, y2, 1, y3 - y2);
      }
    }
  }
  const h2c = (a, b) => ((a * 374761393 + b * 668265263) >>> 0) % 7 < 3;
  /* sul piano del ponte, sopra le corsie 2 e 3: la soletta (il bordo di cemento davanti, la ringhiera di qua) */
  function disegnaImpalcato(ctx, v, p) {
    const q = p.alto;
    for (let sx = Math.max(0, Math.floor(p.cima0 - v.x)); sx < Math.min(L, Math.ceil(p.cima1 - v.x)); sx++) {
      const wx = v.x + sx, y0 = Math.round(Y_MEZZO - q - v.y), y1 = Math.round(GIU_ - q - v.y);
      ctx.fillStyle = '#6a6a66'; ctx.fillRect(sx, y0, 1, y1 - y0);                                                     // l'asfalto
      if (Math.floor(wx / 12) % 2 === 0) { ctx.fillStyle = '#e8e4d8'; ctx.fillRect(sx, Math.round((yCorsia(2) + yCorsia(3)) / 2) - 1 - q - v.y, 1, 1); }
      ctx.fillStyle = '#c8c2b6'; ctx.fillRect(sx, y1, 1, 7); ctx.fillStyle = '#9a9486'; ctx.fillRect(sx, y1 + 5, 1, 2); ctx.fillStyle = '#1b1426'; ctx.fillRect(sx, y1 + 7, 1, 1);   // il bordo della soletta
      ctx.fillStyle = '#2a2e38'; ctx.fillRect(sx, y1 - 5, 1, 1); if (wx % 6 === 0) { ctx.fillStyle = '#3a3e48'; ctx.fillRect(sx, y1 - 5, 1, 5); }   // la ringhiera
    }
    for (const xx of [p.cima0, p.cima1]) { const sx = Math.round(xx - v.x); if (sx < -2 || sx > L + 2) continue; ctx.fillStyle = '#1b1426'; ctx.fillRect(sx - 1, Math.round(Y_MEZZO - q - v.y), 2, GIU_ - Y_MEZZO + 8); }   // i bordi
  }
  /* il pilone sotto il ponte: la colonna di cemento dalla strada alla soletta, i graffiti */
  function disegnaPilone(ctx, v, o, sx, sy) {
    const p = PONTI.find((p) => o.x > p.inizio && o.x < p.fine), q = p ? p.alto : 70, top = Math.round(GIU_ - q - v.y + 7);
    ctx.fillStyle = '#1b1426'; ctx.fillRect(sx - 6, top, 12, sy - top + 1);
    ctx.fillStyle = '#b8b2a6'; ctx.fillRect(sx - 5, top, 10, sy - top); ctx.fillStyle = '#d8d2c6'; ctx.fillRect(sx - 5, top, 2, sy - top); ctx.fillStyle = '#8a8478'; ctx.fillRect(sx + 3, top, 2, sy - top);
    const k = Math.floor(o.x / 7), col = GRAF[k % GRAF.length];
    ctx.fillStyle = col; ctx.fillRect(sx - 4, sy - 22, 8, 3); ctx.fillRect(sx - 3, sy - 26 - (k % 4), 5, 2); ctx.fillStyle = GRAF[(k + 2) % GRAF.length]; ctx.fillRect(sx - 4, sy - 15, 6, 2);
    ombraTerra(ctx, v, o.x, sy + v.y, 14, 0.4);
  }
  function disegnaBuca(ctx, o, sx, y, t) {
    const w = o.w;
    if (o.tipo === 'parche') {                                        // il rattoppo: asfalto più scuro, piatto, coi bordi sigillati
      ctx.fillStyle = '#4a4a4a'; ctx.fillRect(sx, y - 3, w, 4); ctx.fillStyle = '#5a5a58'; ctx.fillRect(sx, y - 3, w, 1); ctx.fillStyle = '#3a3a3c'; ctx.fillRect(sx + 1, y, w - 2, 1);
      return;
    }
    if (o.tipo === 'hueco') {
      // la buca: l'orlo d'asfalto rotto chiaro dalla parte di là, nera e fonda dentro, il labbro scuro di qua, i sassi
      // intorno; nelle più grandi il ramo piantato dentro (l'avviso di Medellín)
      for (let k = 0; k < w; k++) {
        const u = (k + 0.5) / w, h = Math.max(2, Math.round(Math.sin(u * Math.PI) * 4.6 + ((k * 7) % 3 === 1 ? 0.7 : 0))), top = y - 2 - Math.floor(h / 2);
        ctx.fillStyle = '#c4c0b2'; ctx.fillRect(sx + k, top - 1, 1, 1);
        ctx.fillStyle = '#08080c'; ctx.fillRect(sx + k, top, 1, h);
        if (h > 3) { ctx.fillStyle = '#2a2a32'; ctx.fillRect(sx + k, top, 1, 1); }
        ctx.fillStyle = '#3a3a3e'; ctx.fillRect(sx + k, top + h, 1, 1);
      }
      ctx.fillStyle = '#b4b0a4'; for (const [dx, dy] of [[-2, 0], [-1, 1], [w + 1, -1], [w, 1], [3, 2], [w - 4, 2]]) ctx.fillRect(sx + dx, y + dy - 1, 1, 1);
      if (w >= 18) ramo(ctx, sx + Math.round(w * 0.6), y - 1, 12, false, t);
      return;
    }
    if (o.tipo === 'zanja') {
      // la zanja dei lavori: lo scavo lungo e nero, i bordi di terra rossa e le zolle, le tavole rotte, i ferri che spuntano
      ctx.fillStyle = '#1b1426'; ctx.fillRect(sx - 2, y - 6, w + 4, 8);
      ctx.fillStyle = '#9a5a2a'; ctx.fillRect(sx - 1, y - 5, w + 2, 6); ctx.fillStyle = '#b8743a'; ctx.fillRect(sx - 1, y - 5, w + 2, 1);
      ctx.fillStyle = '#07060a'; ctx.fillRect(sx + 2, y - 4, w - 4, 4); ctx.fillStyle = '#1e1410'; ctx.fillRect(sx + 2, y - 4, w - 4, 1);
      for (let k = 6; k < w - 6; k += 17) { ctx.fillStyle = '#5a5a62'; ctx.fillRect(sx + k, y - 7, 1, 4); ctx.fillRect(sx + k + 3, y - 6, 1, 3); }   // i ferri
      for (const dx of [-5, w + 2]) { ctx.fillStyle = '#1b1426'; ctx.fillRect(sx + dx - 1, y - 8, 6, 6); ctx.fillStyle = '#a8642e'; ctx.fillRect(sx + dx, y - 7, 4, 4); ctx.fillStyle = '#c88a4a'; ctx.fillRect(sx + dx, y - 7, 4, 1); }   // le zolle
      return;
    }
    if (o.tipo === 'fango') {
      // la pozzanghera di fango: dentro marrone scuro col cielo riflesso a chiazze, la crosta di fango secco chiara tutto
      // intorno (si vede su ogni asfalto, anche sulle strisce rosse e gialle sotto il ponte), gli schizzi ai lati
      for (let k = 0; k < w; k++) {
        const u = (k + 0.5) / w, h = Math.max(1, Math.round(Math.sin(u * Math.PI) * 4 + ((k * 5) % 4 === 1 ? 0.6 : 0))), top = y - 1 - h;
        ctx.fillStyle = '#d2b07a'; ctx.fillRect(sx + k, top - 1, 1, 1); ctx.fillStyle = '#5a3a1e'; ctx.fillRect(sx + k, top, 1, h + 1);
        ctx.fillStyle = '#b08a58'; ctx.fillRect(sx + k, y, 1, 1);
        if ((k + Math.floor(t * 2)) % 9 < 3 && h > 2) { ctx.fillStyle = '#a8bccc'; ctx.fillRect(sx + k, top + 1, 1, 1); }
      }
      ctx.fillStyle = '#d2b07a'; for (const [dx, dy] of [[-2, -1], [-1, 0], [w, 0], [w + 1, -1], [2, 1], [w - 3, 1]]) ctx.fillRect(sx + dx, y + dy - 1, 1, 1);
      return;
    }
    if (o.tipo === 'tombino') {
      // il tombino aperto: l'anello di cemento chiaro, il buco nero, il coperchio arrugginito appoggiato accanto, il ramo dentro
      const cx = sx + Math.round(w / 2);
      ctx.fillStyle = '#1b1426'; ctx.fillRect(sx - 1, y - 4, w + 2, 6);
      ctx.fillStyle = '#d8d4c8'; ctx.fillRect(sx, y - 3, w, 4); ctx.fillStyle = '#050508'; ctx.fillRect(sx + 1, y - 2, w - 2, 2);
      ctx.fillStyle = '#1b1426'; ctx.fillRect(sx + w + 1, y - 5, 8, 6); ctx.fillStyle = '#8a5a2a'; ctx.fillRect(sx + w + 2, y - 4, 6, 4); ctx.fillStyle = '#b07a3a'; ctx.fillRect(sx + w + 2, y - 4, 6, 1);
      ramo(ctx, cx, y - 1, 16, true, t);
    }
  }
  /* il ramo piantato nel buco: lo stecco, le foglie in cima a ciuffi; nei tombini lo straccio rosso legato, che sventola */
  function ramo(ctx, x, piede, alto, straccio, t) {
    const ty = piede - alto;
    ctx.fillStyle = '#1b1426'; ctx.fillRect(x - 1, ty + 2, 3, alto - 2); ctx.fillRect(x + 1, ty + 3, 3, 2);
    ctx.fillStyle = '#7a5228'; ctx.fillRect(x, ty + 3, 1, alto - 3); ctx.fillRect(x + 1, ty + 4, 2, 1);                       // lo stecco e un rametto
    for (const [dx, dy, w, h] of [[-4, -1, 4, 3], [0, -3, 4, 3], [2, 0, 4, 3], [-2, 1, 3, 2]]) { ctx.fillStyle = '#1b1426'; ctx.fillRect(x + dx - 1, ty + dy - 1, w + 2, h + 2); }
    for (const [dx, dy, w, h, c] of [[-4, -1, 4, 3, '#2e7a2a'], [0, -3, 4, 3, '#4a9a3a'], [2, 0, 4, 3, '#3a8a2a'], [-2, 1, 3, 2, '#4a9a3a']]) { ctx.fillStyle = c; ctx.fillRect(x + dx, ty + dy, w, h); }
    ctx.fillStyle = '#7aca4a'; ctx.fillRect(x + 1, ty - 3, 2, 1); ctx.fillRect(x - 4, ty - 1, 1, 1);
    if (straccio) { const f = Math.floor(t * 4) % 2; ctx.fillStyle = '#1b1426'; ctx.fillRect(x + 1, ty + 5, 6 + f, 4); ctx.fillStyle = '#e8302a'; ctx.fillRect(x + 1, ty + 6, 5 + f, 2); ctx.fillStyle = '#ff7a6a'; ctx.fillRect(x + 1, ty + 6, 2, 1); }
  }

  /* i veicoli, la camioneta, la moto, i coni e le rampe, il cuidador: in ordine di profondità */
  function disegnaStrada(ctx, v, t) {
    const lista = [];
    const vis = (x, w) => x + w / 2 > v.x - 20 && x - w / 2 < v.x + L + 20;
    for (const q of veicoli) if (vis(q.x, q.w + (q.investe ? 80 : 0))) lista.push({ y: yCorsia(q.cv ?? q.c), f: () => disegnaVeicolo(ctx, v, t, q) });
    for (const s of semafori) for (const q of s.incrocio) { const xq = xIncrocio(s, q.y); if (vis(xq, q.img.width + 20)) lista.push({ y: q.y, f: () => { ombraTerra(ctx, v, xq, q.y - quota(xq), q.moto ? 8 : 20, 0.3); ctx.drawImage(q.img, Math.round(xq - q.img.width / 2 - v.x), Math.round(q.y - quota(xq) - q.img.height + 1 - v.y)); } }); }
    if (pk.stato !== 'via' && vis(pk.x, 64)) lista.push({ y: yCorsia(pk.c), f: () => disegnaCamioneta(ctx, v, t) });
    // (le cose si disegnano se ne entra un pezzo qualsiasi: per la larghezza vera, le file di barriere e di coni sono lunghe)
    for (const o of cose) if (!o.morta && vis(o.x, Math.max(30, o.w) + 30)) lista.push({ y: yCorsia(o.c) + 0.1, f: () => {
      const yt = terra(o.c, o.x), sx = Math.round(o.x - v.x), sy = Math.round(yt - v.y);
      if (o.tipo === 'rampa') { ombraTerra(ctx, v, o.x, yt, 22, 0.25); ctx.drawImage(RAMPA, sx - 12, sy - 10); return; }
      if (o.tipo === 'rampaT') { ctx.drawImage(RAMPA_T, sx - 22, sy - 15); return; }
      if (o.tipo === 'pilone') { disegnaPilone(ctx, v, o, sx, sy); return; }
      if (o.tipo === 'barrera') { ombraTerra(ctx, v, o.x, yt, o.w, 0.3); for (let k = 0; k < o.w - 2; k += 24) { const w = Math.min(25, o.w - k); ctx.drawImage(BARRERA, 0, 0, w, 13, sx - Math.round(o.w / 2) + k, sy - 12, w, 13); } return; }   // (l'ultimo pezzo tagliato, non schiacciato)
      if (o.volo) {
        ctx.save(); ctx.translate(sx, sy - 4 - Math.round(o.volo.z)); ctx.rotate(o.volo.giro); ctx.drawImage(CONO, -4, -6); ctx.restore(); return;
      }
      ombraTerra(ctx, v, o.x, yt, 8, 0.3);
      if (o.tipo === 'conos') { const n = Math.max(1, Math.ceil((o.w - 6) / 9)); for (let i = 0; i <= n; i++) ctx.drawImage(CONO, sx - Math.round(o.w / 2) + Math.round(i * (o.w - 6) / n) - 1, sy - 9); }   // (la fila tutta dentro la sua hitbox: l'ultimo cono non sporge)
      else ctx.drawImage(CONO, sx - 4, sy - 9);
    } });
    // le casete dei paraderi, sul marciapiede di qua: davanti alla buseta ferma (e a chi passa nella corsia 3)
    for (const c of casete) if (vis(c.x, 60)) lista.push({ y: GIU_ + 11, f: () => ctx.drawImage(c.img, Math.round(c.x - 26 - v.x), Math.round(GIU_ + 11 - c.img.height - v.y)) });
    for (const x of cartelliP) if (vis(x, 20)) lista.push({ y: GIU_ + 9, f: () => ctx.drawImage(CARTELLO_P, Math.round(x - 8 - v.x), Math.round(GIU_ + 9 + giuBaia(x) - CARTELLO_P.height - v.y)) });   // (i cartelli della bahía, sul marciapiede)
    // il cuidador (dietro la prima fila) e la GN parcheggiata
    if (vis(cuidador.x, 30)) lista.push({ y: Y0 - 2, f: () => {
      const s = SPRITE_CUIDADOR[cuidador.saluto > 0 || !inSella ? Math.floor(t * 4) % 2 : 2];
      ctx.drawImage(s, Math.round(cuidador.x - 16 - v.x), Math.round(Y0 - 2 - 30 - v.y));
    } });
    if (!inSella) lista.push({ y: Y0, f: () => { ombraTerra(ctx, v, M.parcheggio.x, Y0, 26); ctx.drawImage(MOTO_FERMA, Math.round(M.parcheggio.x - 18 - v.x), Math.round(Y0 - 24 - v.y)); } });
    else lista.push({ y: (caduta ? yCorsia(caduta.c) : yCorsia(b.c)) + 0.05, f: () => disegnaMoto(ctx, v, t) });
    for (const p of PONTI) if (p.cima0 < v.x + L + 10 && p.cima1 > v.x - 10) lista.push({ y: 999, f: () => disegnaImpalcato(ctx, v, p) });   // il ponte sopra le corsie 2 e 3: davanti a tutto
    lista.sort((p, q) => p.y - q.y);
    for (const d of lista) d.f();
    // il fumo dello scarico
    for (let i = fumi.length - 1; i >= 0; i--) {
      const f = fumi[i]; f.t -= 1 / 60; f.x -= (f.scuro ? 30 : 8) / 60; f.y -= (f.scuro ? 16 : 10) / 60; f.r += 3 / 60;
      if (f.t <= 0) { fumi.splice(i, 1); continue; }
      ctx.fillStyle = f.scuro ? `rgba(64,60,70,${(f.t * 0.75).toFixed(2)})` : `rgba(210,210,206,${(f.t * 0.7).toFixed(2)})`; const r = Math.round(f.r); ctx.fillRect(Math.round(f.x - v.x) - r, Math.round(f.y - v.y) - r, r * 2 + 1, r * 2);
    }
  }
  function disegnaVeicolo(ctx, v, t, q) {
    const yt = yCorsia(q.cv ?? q.c) - quotaC(q.cv ?? q.c, q.x);
    ombraTerra(ctx, v, q.x, yt, q.w - 4, 0.3);
    if (q.investe) {                                                  // quella che arriva da dietro: gli abbaglianti accesi, il fascio sull'asfalto
      const fx = Math.round(q.x + q.w / 2 - v.x), fy = Math.round(yt - 9 - v.y);
      ctx.save(); ctx.globalAlpha = 0.22 + (Math.floor(t * 8) % 2) * 0.12; ctx.fillStyle = '#fff4c0';
      ctx.beginPath(); ctx.moveTo(fx, fy - 1); ctx.lineTo(fx + 70, fy - 8); ctx.lineTo(fx + 70, fy + 9); ctx.lineTo(fx, fy + 3); ctx.fill(); ctx.restore();
    }
    const sob = (q.v > 5 && Math.sin(t * 18 + q.fase) > 0.7 ? -1 : 0) - Math.round(Math.max(gobba(q.x - q.w / 2 + 6, q.c), gobba(q.x + q.w / 2 - 6, q.c)) * 0.6);
    const pos = veicoloPerTerra(ctx, v, q.img, q.x, yt, sob, q.cv ?? q.c);
    if (!pos) return;
    const [sx, sy] = pos;
    if (q.investe) { ctx.fillStyle = Math.floor(t * 8) % 2 ? '#ffffff' : '#fff4c0'; ctx.fillRect(sx + q.w - 4, sy + q.h - 10, 3, 3); }   // i fari che lampeggiano
    if (q.retroLuci) {                                                // la retro: le luci bianche dietro, accese, col bagliore; le quattro frecce
      const gx = sx + 1, gy = sy + q.h - 9;
      ctx.fillStyle = '#ffffff'; ctx.fillRect(sx, gy - 1, 3, 3);
      ctx.fillStyle = '#fffbe0'; for (const [r, al] of [[9, 0.14], [6, 0.24], [3, 0.42]]) { ctx.globalAlpha = al; ctx.fillRect(gx - r - 2, gy - Math.round(r * 0.6), r * 2, Math.round(r * 1.2)); } ctx.globalAlpha = 1;
      if (Math.floor(t * 4) % 2 === 0) { ctx.fillStyle = '#ffa020'; ctx.fillRect(sx + q.w - 4, gy, 3, 2); ctx.fillRect(sx + 3, gy - 3, 2, 2); }
    }
    if (q.freccia && Math.floor(t * 4) % 2 === 0) { ctx.fillStyle = '#ffa020'; ctx.fillRect(sx + 1, sy + q.h - 9, 3, 2); ctx.fillRect(sx + q.w - 4, sy + q.h - 9, 3, 2); ctx.globalAlpha = 0.3; ctx.fillRect(sx - 2, sy + q.h - 11, 7, 6); ctx.globalAlpha = 1; }   // la freccia
    const stop = q.stopFisso || q.stopCoda || (q.lampoStop && Math.floor(t * 10) % 2 === 0) || (q.v < q.vMax - 40 && q.v > 2 && !q.parcheggiata);
    if (stop) {                                                       // gli stop: accesi quando frena, che lampeggiano prima di inchiodare
      const forte = q.stopFisso || q.lampoStop;
      ctx.fillStyle = '#ff2a1a'; ctx.fillRect(sx, sy + q.h - 10, forte ? 3 : 2, forte ? 3 : 2);
      if (forte) { const gx = sx + 1, gy = sy + q.h - 9; ctx.fillStyle = '#ff3a20'; for (const [r, al] of [[10, 0.14], [7, 0.22], [4, 0.4]]) { ctx.globalAlpha = al; ctx.fillRect(gx - r, gy - Math.round(r * 0.6), r * 2, Math.round(r * 1.2)); ctx.fillRect(gx - Math.round(r * 0.6), gy - r, Math.round(r * 1.2), r * 2); } ctx.globalAlpha = 1; }
    }
  }
  function disegnaMoto(ctx, v, t) {
    if (caduta) {
      // la moto: s'impenna di colpo, poi va giù sul fianco (schiacciata: la si vede da sopra) e striscia; Vito che vola girando
      const c = caduta, k = Math.min(1, c.t / 0.25), giu = Math.min(1, Math.max(0, (c.t - 0.18) / 0.2));
      ombraTerra(ctx, v, c.mx, c.my, 26);
      ctx.save(); ctx.translate(Math.round(c.mx - v.x), Math.round(c.my - v.y)); ctx.rotate(-Math.atan(pendC(c.c, c.mx)) - 0.5 * Math.sin(k * Math.PI) * (1 - giu)); ctx.scale(1, 1 - giu * 0.55);
      ctx.drawImage(MOTO_SOLA, -18, -24); ctx.restore();
      ombraTerra(ctx, v, c.x, terra(c.c, c.x), 12);
      ctx.save(); ctx.translate(Math.round(c.x - v.x), Math.round(c.y - 10 - v.y)); ctx.rotate(c.giro); ctx.drawImage(IN_VOLO, -15, -20); ctx.restore();
      return;
    }
    const a = angolo(), linea = yCorsia(b.c + (b.dashT > 0 ? b.dashLato * dashK() * 0.5 : 0)), nome = posaVito();
    ombraTerra(ctx, v, b.x, terra(b.c, b.x), b.aria ? Math.max(12, 26 - b.z * 0.6) : 26, b.aria ? 0.25 : 0.35);
    for (const s of b.scie) { const [px, py] = perno(s.x, s.y + quotaC(b.c, s.x), quotaC(b.c, s.x), s.a, b.aria); disegnaSella(ctx, v, px, py, s.a, s.posa, true, s.vita / 0.24 * 0.5); }
    const yb = linea - b.alt;
    if (b.v > P.vMax * 0.75 && b.dashT <= 0) {                        // forte (e oltre il massimo, la spinta): le righe del vento dietro Vito
      const k = Math.min(1, (b.v - P.vMax * 0.75) / (P.vMax * 0.25 + P.sovraMax)); ctx.fillStyle = `rgba(255,255,255,${(0.3 + 0.4 * k).toFixed(2)})`;
      for (let n = 0; n < 4; n++) { const ph = (b.strada * 0.9 + n * 23) % 46; ctx.fillRect(Math.round(b.x - 20 - ph - v.x), Math.round(yb - 4 - n * 5 - v.y), Math.round(4 + k * 10), 1); }
    }
    const [px, py] = perno(b.x, linea + (b.sobbalzo > 0 ? 1 : 0), b.alt, a, b.aria);
    // nel tutorial, in aria dalla rampa: il fantasma bianco della moto dritta (com'è che deve atterrare)
    if (b.aria && !tut.finito && PASSI[tut.k] && PASSI[tut.k].id === 'rampa' && b.volo === 'rampa') {
      const am = stringi(Math.round(b.mira / 5) * 5, -45, 45), s = sagoma('dritto', am);
      ctx.globalAlpha = 0.45 + 0.12 * Math.sin(t * 8); ctx.drawImage(s, Math.round(px - v.x - SELLA.cx), Math.round(py - v.y - (SELLA.cy - SELLA.perno))); ctx.globalAlpha = 1;
    }
    disegnaSella(ctx, v, px, py, a, nome, b.dashT > 0);
    if (b.atterraggio && (b.atterraggio.t -= 1 / 60) > 0 && b.atterraggio.tipo === 'dritto') {   // le righe di velocità dell'atterraggio dritto
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      for (let k = 0; k < 3; k++) ctx.fillRect(Math.round(b.x - 30 - k * 6 - (1 - b.atterraggio.t / 0.35) * 20 - v.x), Math.round(yb - 6 - k * 5 - v.y), 8, 1);
    }
  }
  function disegnaCamioneta(ctx, v, t) {
    const yt = terra(pk.c, pk.x), salta = (pk.v > 5 && Math.sin(t * 16) > 0.75 ? -1 : 0) - Math.round(Math.max(gobba(pk.x - 22, Math.round(pk.c)), gobba(pk.x + 22, Math.round(pk.c))) * 0.6);
    ombraTerra(ctx, v, pk.x, yt, 58, 0.3);
    const parla = pk.parla > 0 && Math.floor(t * 6) % 2, fase = Math.floor(pk.luce * 6) % 2;
    const a = Math.atan(pendC(pk.c, pk.x));
    ctx.save(); ctx.translate(Math.round(pk.x - v.x), Math.round(yt - 1 - v.y + salta)); if (a) ctx.rotate(-a);
    const x = -CAMIONETA.w / 2, sy = -CAMIONETA.terra;
    ctx.drawImage(CAMIO[parla ? 1 : 0], x, sy);
    if (pk.parla > 0) {                                               // il megafono che urla: le onde davanti alla bocca
      ctx.fillStyle = '#fbf6e8'; const bx = x + CAMIONETA.bocca[0] + 2, by = sy + CAMIONETA.bocca[1] + 2 - (parla ? 1 : 0), k = Math.floor(t * 8) % 3;
      for (let n = 0; n < 2; n++) { const r = 2 + ((k + n * 2) % 4); for (let j = -r; j <= r; j++) if (Math.abs(j) > r / 3) ctx.fillRect(bx + r, by + j, 1, 1); }
    }
    // la barra delle luci: rosso e blu a turno; i fari che lampeggiano quando insegue
    const bx = x + CAMIONETA.barra.x, by = sy + CAMIONETA.barra.y;
    if (pk.stato === 'caccia' && Math.floor(pk.luce * 8) % 2) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 59, sy + 16, 3, 2); ctx.globalAlpha = 0.3; ctx.fillRect(x + 62, sy + 14, 8, 6); ctx.globalAlpha = 1; }
    ctx.fillStyle = fase ? '#ff4a3a' : '#7a2a2a'; ctx.fillRect(bx, by, 7, 1); ctx.fillStyle = fase ? '#2a3a7a' : '#4a8aff'; ctx.fillRect(bx + 7, by, 7, 1);
    ctx.globalAlpha = 0.35; ctx.fillStyle = fase ? '#ff4a3a' : '#4a8aff'; ctx.fillRect(bx + (fase ? -2 : 7), by - 2, 9, 4); ctx.globalAlpha = 1;
    ctx.restore();
  }

  /* sopra la strada: la livella in aria, il bagliore rosso e blu della camioneta sul bordo sinistro, la freccia bianca di
     quella che arriva da dietro, il megafono, la nuvoletta del cuidador */
  function disegnaSopra(ctx, v, t) {
    if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${(Math.min(1, flash / 0.2) * 0.85).toFixed(2)})`; ctx.fillRect(0, 0, L, A); }   // il flash della foto
    for (const r of righe) { ctx.fillStyle = `rgba(255,255,255,${r.al.toFixed(2)})`; ctx.fillRect(Math.round(r.x), r.y, r.l, 1); }
    avvisiDestra(ctx, v, t);
    if (cuidador.voce && Math.abs(cuidador.x - v.x - L / 2) < L / 2 + 20) g.nuvoletta(cuidador.voce.testo, cuidador.x - v.x, Y0 - 34 - v.y);
    if (inSella && !caduta && b.aria && b.volo !== 'buca' && b.ariaT > 0.03 && (b.volo !== 'salto' || b.ariaT > 0.12 || !tut.finito)) livella(ctx, v, t);
    // la macchina da dietro, ancora fuori dallo schermo: la freccia bianca e gialla all'altezza della sua corsia, il fascio dei fari
    const md = minacciaDietro();
    if (md && md.q.x + md.q.w / 2 < v.x + 12) {
      const q = md.q, y = Math.round(terra(q.c, v.x + 6) - 8 - v.y), k = Math.max(0, 1 - (v.x - (q.x + q.w / 2)) / 360), lampo = Math.floor(t * (4 + k * 10)) % 2;
      const gr = ctx.createLinearGradient(0, 0, 40, 0); gr.addColorStop(0, `rgba(255,244,200,${(0.25 + 0.45 * k).toFixed(2)})`); gr.addColorStop(1, 'rgba(255,244,200,0)');
      ctx.fillStyle = gr; ctx.fillRect(0, y - 6, 40, 13);
      for (let n = 0; n < 2; n++) {
        const x0 = 3 + n * 6;
        ctx.fillStyle = '#1b1426'; for (let j = -4; j <= 4; j++) ctx.fillRect(x0 + (4 - Math.abs(j)) - 1, y + j, 4, 1);
        ctx.fillStyle = lampo ? '#ffffff' : '#ffd84a'; for (let j = -3; j <= 3; j++) ctx.fillRect(x0 + (4 - Math.abs(j)) - 1 + 1, y + j, 2, 1);
      }
    }
    if (pk.stato === 'via') return;
    const gap = pk.stato === 'caccia' ? distanza() : 400;
    const k = presa ? 1 : stringi(1 - gap / P.bagliore, 0, 1);
    if (k > 0.01) {
      const fase = Math.floor(t * 5) % 2, col = fase ? [255, 50, 40] : [50, 110, 255], w = Math.round(10 + k * 34);
      const gr = ctx.createLinearGradient(0, 0, w, 0);
      gr.addColorStop(0, `rgba(${col},${(0.55 * k).toFixed(2)})`); gr.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = gr; ctx.fillRect(0, 0, w, A);
    }
    if (pk.voce) {
      const sx = pk.x + 18 - v.x, sy = terra(pk.c, pk.x) - CAMIONETA.terra - v.y;
      if (sx > -10) g.nuvoletta(pk.voce.testo, Math.min(L - 4, sx + 4), sy - 2);
      else if (gap < 260) {                                           // fuori dallo schermo: la voce arriva da sinistra
        const yy = terra(1, v.x) - 44 - v.y;
        g.nuvoletta(pk.voce.testo, 6, yy, 1);
        ctx.fillStyle = '#fbf6e8'; ctx.fillRect(1, Math.round(yy - 5), 2, 3);
      }
    }
  }
  /* il bordo destro: quello che arriva e non si vede ancora (a meno di P.avvisi s): nella sua corsia il triangolo delle
     buche (ambra) e dei tombini e dei coni (rosso), che lampeggia più svelto avvicinandosi; il reductor, su tutte le corsie,
     la barra gialla e nera col rombo giallo */
  function avvisiDestra(ctx, v, t) {
    if (!inSella || caduta || presa || !tut.finito || fuga.attiva) return;   // (nella fuga la moto va da sola: niente avvisi)
    const xd = v.x + L, lim = b.x + Math.max(b.v, 160) * P.avvisi, per = [];
    const metti = (c, x, rosso) => { if (x > xd - 2 && x < lim && (!per[c] || x < per[c].x)) per[c] = { x, rosso }; };
    for (const o of buche) if (o.tipo !== 'parche' && !o.colpito) metti(o.corsia, o.x0, o.tipo === 'tombino' || o.tipo === 'zanja');
    for (const o of cose) if (o.fisso && !o.volo && !o.morta) metti(o.c, o.x - o.w / 2, true);
    for (const q of veicoli) if (q.v < 60 && !q.investe && !q.parcheggiata && (q.c < 3 || b.meta === 3) && !(q.blocco && b.meta === 3)) metti(q.c, q.x - q.w / 2, true);   // fermi (o all'indietro) in una corsia (el trancón visto dalla ciclovia no)
    for (const q of veicoli) if (q.fa && q.fa.tipo === 'esce' && !q.fa.stato) metti(2, q.x - q.w / 2, false);   // la buseta al paradero con la freccia: sta per entrare nella corsia 2
    for (const s of semafori) {                                          // il semaforo: piccolo in alto a destra, la luce accesa e i secondi
      if (s.x <= xd - 30 || (s.x - b.x) / Math.max(b.v, 160) > P.avvisi + 0.3 || !s.armato) continue;
      const x = L - 11, y = 34, col = { verde: '#3aff6a', giallo: '#ffd21a', rosso: '#ff3a30' }[s.fase];
      ctx.fillStyle = '#1b1426'; ctx.fillRect(x - 1, y - 1, 9, 21); ctx.fillStyle = '#f2c200'; ctx.fillRect(x, y, 7, 19); ctx.fillStyle = '#16181e'; ctx.fillRect(x + 1, y + 1, 5, 17);
      ['rosso', 'giallo', 'verde'].forEach((f, k) => { ctx.fillStyle = f === s.fase ? col : '#2a2c34'; ctx.fillRect(x + 2, y + 2 + k * 5, 3, 4); });
      const n = String(Math.max(0, Math.ceil(s.t))); ctx.fillStyle = '#1b1426'; ctx.fillRect(x - 2, y + 21, n.length * 4 + 3, 8); scrivi(ctx, n, x - 1, y + 22, col);
    }
    const vicino = (x) => stringi(1 - (x - xd) / Math.max(1, lim - xd), 0, 1);
    per.forEach((p, c) => {
      if (!p) return;
      const k = vicino(p.x), y = Math.round(terra(c, xd) - 7 - v.y), x = L - 11;
      if (y < 4 || y > A - 4) return;
      const lampo = Math.floor(t * (3 + k * 9)) % 2 === 0;
      ctx.globalAlpha = 0.6 + 0.4 * k;
      for (let j = 0; j < 8; j++) { ctx.fillStyle = '#1b1426'; ctx.fillRect(x + 4 - (j >> 1) - 1, y + j - 1, (j >> 1) * 2 + 3, 1); }
      ctx.fillStyle = '#1b1426'; ctx.fillRect(x - 1, y + 7, 11, 1);
      for (let j = 0; j < 7; j++) { ctx.fillStyle = lampo ? (p.rosso ? '#ff3a2a' : '#ffb020') : (p.rosso ? '#ffd0c0' : '#fff0b0'); ctx.fillRect(x + 4 - (j >> 1), y + j, (j >> 1) * 2 + 1, 1); }
      ctx.fillStyle = '#1b1426'; ctx.fillRect(x + 4, y + 2, 1, 2); ctx.fillRect(x + 4, y + 5, 1, 1);
      ctx.globalAlpha = 1;
    });
    for (const r of reductores) {
      if (r.preso || r.x <= xd - 2 || r.x >= lim) continue;
      const k = vicino(r.x), y0 = Math.round(SU_ - quota(xd) - v.y), y1 = Math.round(GIU_ - quota(xd) - v.y), lampo = Math.floor(t * (3 + k * 9)) % 2 === 0;
      ctx.globalAlpha = 0.6 + 0.4 * k;
      ctx.fillStyle = '#1b1426'; ctx.fillRect(L - 6, y0 - 1, 6, y1 - y0 + 2);
      for (let y = y0; y < y1; y++) { ctx.fillStyle = Math.floor((y - y0 + Math.floor(t * 20)) / 3) % 2 ? '#1e1e24' : '#f2c200'; ctx.fillRect(L - 5, y, 5, 1); }
      const cy = Math.round((y0 + y1) / 2), cx = L - 15;                    // il rombo giallo con la gobba nera
      for (let j = -6; j <= 6; j++) { const w = 6 - Math.abs(j); ctx.fillStyle = '#1b1426'; ctx.fillRect(cx - w - 1, cy + j, w * 2 + 3, 1); }
      for (let j = -5; j <= 5; j++) { const w = 5 - Math.abs(j); ctx.fillStyle = lampo ? '#ffd21a' : '#fff4b0'; ctx.fillRect(cx - w, cy + j, w * 2 + 1, 1); }
      ctx.fillStyle = '#1b1426'; ctx.fillRect(cx - 3, cy + 2, 7, 1); ctx.fillRect(cx - 2, cy + 1, 5, 1); ctx.fillRect(cx - 1, cy, 3, 1);
      ctx.globalAlpha = 1;
    }
  }
  /* la livella sopra Vito, in aria: un arco con la zona verde (atterrare lì = dritti), la riga bianca dove è dritto, e la
     lancetta: la moto rispetto alla strada dove si atterrerà (verde dentro la finestra, rossa fuori) */
  function livella(ctx, v, t) {
    const fin = tut.finito ? P.dritto : P.drittoTutorial, rel = stringi(b.beccheggio - b.mira, -70, 70), dentro = Math.abs(rel) <= fin;
    const cx = Math.round(b.x - 8 - v.x), cy = Math.round(yCorsia(b.c) - b.alt - 40 - v.y), R = 12;
    const punto = (deg, r) => [cx + Math.round(Math.cos(deg / GRADI) * r), cy - Math.round(Math.sin(deg / GRADI) * r)];
    // il fondo: mezzo disco scuro col bordo, come uno strumento
    for (let dy = -R - 4; dy <= R + 4; dy++) { const w = Math.round(Math.sqrt(Math.max(0, (R + 4) ** 2 - dy * dy))); ctx.fillStyle = '#1b1426'; ctx.fillRect(cx - 4, cy + dy, w + 5, 1); }
    for (let dy = -R - 3; dy <= R + 3; dy++) { const w = Math.round(Math.sqrt(Math.max(0, (R + 3) ** 2 - dy * dy))); ctx.fillStyle = 'rgba(40,34,60,0.92)'; ctx.fillRect(cx - 3, cy + dy, w + 3, 1); }
    // l'arco: la zona verde (atterrare lì = dritti), rossa fuori; spesso 2 px
    for (let d = -64; d <= 64; d += 2) for (const r of [R, R - 1]) {
      const [x, y] = punto(d, r), ok = Math.abs(d) <= fin;
      ctx.fillStyle = ok ? '#7cff3a' : '#e8483a'; ctx.fillRect(x, y, 1, 1);
    }
    const [hx, hy] = punto(0, R + 2); ctx.fillStyle = '#ffffff'; ctx.fillRect(hx, hy - 1, 2, 3);                 // la tacca del dritto
    // la lancetta: la moto (il muso verso destra), verde nella finestra, rossa e bianca fuori
    const col = dentro ? '#7cff3a' : Math.floor(t * 10) % 2 ? '#ff4a3a' : '#ffffff';
    for (let r = -3; r <= R - 3; r++) { const [x, y] = punto(rel, r); ctx.fillStyle = col; ctx.fillRect(x, y, 2, 2); }
    const [px, py] = punto(rel, R - 3); ctx.fillStyle = '#1b1426'; ctx.fillRect(px - 1, py - 1, 4, 4); ctx.fillStyle = col; ctx.fillRect(px, py, 2, 2);
    ctx.fillStyle = '#1b1426'; ctx.fillRect(cx - 1, cy - 1, 3, 3); ctx.fillStyle = '#e8e0d0'; ctx.fillRect(cx, cy, 1, 1);   // il perno
  }
  /* l'HUD: l'istruzione del tutorial in alto (coi tasti), ¡DEPORTADO! */
  const FRECCE = { '→': ['00100', '00110', '11111', '00110', '00100'], '←': ['00100', '01100', '11111', '01100', '00100'], '↑': ['00100', '01110', '11111', '00100', '00100'], '↓': ['00100', '00100', '11111', '01110', '00100'] };
  const etichetta = (k) => (k === 'SPAZIO' ? (input.padUsato ? 'A' : tr('SPAZIO', 'ESPACIO')) : k === 'SHIFT' ? (input.padUsato ? 'B' : 'SHIFT') : k);
  const eTasto = (p) => typeof p === 'string' && (FRECCE[p] || p === 'SPAZIO' || p === 'SHIFT');
  const largoTasto = (k) => (FRECCE[k] ? 9 : etichetta(k).length * 4 + 3);
  function tasto(ctx, k, x, y, acceso) {
    const freccia = FRECCE[k], testo = freccia ? '' : etichetta(k), w = largoTasto(k);
    ctx.fillStyle = '#1b1426'; ctx.fillRect(x, y, w, 10);
    ctx.fillStyle = acceso ? '#ffe066' : '#4a4262'; ctx.fillRect(x + 1, y, w - 2, 8); ctx.fillStyle = acceso ? '#fff6c0' : '#6a6280'; ctx.fillRect(x + 1, y, w - 2, 1);
    ctx.fillStyle = acceso ? '#b08a20' : '#2e2840'; ctx.fillRect(x + 1, y + 8, w - 2, 1);
    const col = acceso ? '#1b1426' : '#e8e0d0';
    if (freccia) { ctx.fillStyle = col; freccia.forEach((r, j) => { for (let i = 0; i < 5; i++) if (r[i] === '1') ctx.fillRect(x + 2 + i, y + 2 + j - 1, 1, 1); }); }
    else scrivi(ctx, testo, x + 2, y + 2, col);
    return w;
  }
  /* una riga d'istruzione: tasti e parole in fila (parti: '→', 'SPAZIO', 'SHIFT'... o testi); stato 0 da fare, 1 fatto (la
     spunta), 2 di nuovo (rosso) */
  function riga(ctx, parti, y, stato) {
    const larg = (p) => (eTasto(p) ? largoTasto(p) + 2 : tx(p).length * 4 + 5);
    const w = parti.reduce((s, p) => s + larg(p), 0) + 4 + (stato === 1 ? 10 : 0), x0 = Math.round(L / 2 - w / 2);
    ctx.fillStyle = stato === 1 ? 'rgba(20,60,24,0.88)' : stato === 2 ? 'rgba(80,16,20,0.88)' : 'rgba(16,12,26,0.85)'; ctx.fillRect(x0, y, w, 14);
    ctx.fillStyle = stato === 1 ? '#7cff3a' : stato === 2 ? '#ff5a4a' : '#e4b33c'; ctx.fillRect(x0, y + 13, w, 1);
    let x = x0 + 3;
    for (const p of parti) {
      if (eTasto(p)) { const acceso = stato === 0 && (tastoTenuto(p) || Math.floor(tempo * 2) % 2 === 0); x += tasto(ctx, p, x, y + 2, acceso) + 2; }
      else { const t = tx(p); x += 1; scrivi(ctx, t, x, y + 4, stato === 1 ? '#c8ffa0' : '#f4efe2'); x += t.length * 4 + 4; }
    }
    if (stato === 1) { ctx.fillStyle = '#7cff3a'; for (const [i, j] of [[0, 3], [1, 4], [2, 5], [3, 4], [4, 3], [5, 2], [6, 1]]) ctx.fillRect(x + i, y + 3 + j, 1, 2); }
  }
  /* una riga piccola sotto il pannello (le frecce dentro il testo si disegnano come frecce) */
  function sottoriga(ctx, testo, y, col) {
    const parti = tx(testo).split(/([←→])/), w = parti.reduce((s, q) => s + (FRECCE[q] ? 6 : q.length * 4), 0), x0 = Math.round(L / 2 - w / 2);
    ctx.fillStyle = 'rgba(16,12,26,0.78)'; ctx.fillRect(x0 - 3, y - 2, w + 6, 9);
    let xx = x0;
    for (const q of parti) { if (FRECCE[q]) { ctx.fillStyle = col; FRECCE[q].forEach((r, j) => { for (let i = 0; i < 5; i++) if (r[i] === '1') ctx.fillRect(xx + i, y + j, 1, 1); }); xx += 6; } else { scrivi(ctx, q, xx, y, col); xx += q.length * 4; } }
  }
  const tastoTenuto = (k) => ({ '→': input.tenuto('destra'), '←': input.tenuto('sinistra'), '↑': input.tenuto('su'), '↓': input.tenuto('giu'), SPAZIO: input.tenuto('salto'), SHIFT: input.tenuto('dash') }[k]);
  function disegnaHUD(ctx, v, t) {
    if (presa) {                                                      // ¡DEPORTADO!: le bande del cinema e la scritta grande
      const k = Math.min(1, presa.t / 0.4), h = Math.round(18 * k);
      ctx.fillStyle = '#05030a'; ctx.fillRect(0, 0, L, h); ctx.fillRect(0, A - h, L, h);
      if (presa.t > 0.3) {
        const w = tx(DEPORTADO).length * 12 + 16;
        ctx.fillStyle = 'rgba(8,5,16,0.82)'; ctx.fillRect(Math.round(L / 2 - w / 2), 48, w, 25); ctx.fillStyle = '#ff4a3a'; ctx.fillRect(Math.round(L / 2 - w / 2), 48, w, 1); ctx.fillRect(Math.round(L / 2 - w / 2), 72, w, 1);
        g.testoGrande(tx(DEPORTADO), L / 2, 53, Math.floor(t * 6) % 2 ? '#ff4a3a' : '#ffffff', 3);
      }
      return;
    }
    if (!inSella) {
      if (vicinoAllaMoto()) {
        if (conosciuto) { riga(ctx, ['↑', D('SALI E PARTI SUBITO', 'SUBETE Y ARRANCA YA')], 4, 0); riga(ctx, ['↓', D('SALI E RIPASSA I COMANDI', 'SUBETE Y REPASA LOS CONTROLES')], 20, 0); }
        else riga(ctx, ['↑', D('SALI SULLA MOTO', 'SUBETE A LA MOTO')], 4, 0);
      }
      return;
    }
    if (!tut.finito) {
      const p = PASSI[tut.k]; if (!p) return;
      riga(ctx, p.parti, 4, tut.ok > 0 ? 1 : tut.ancora > 0 ? 2 : 0);
      if (tut.ancora > 0 && tut.ok <= 0) sottoriga(ctx, p.id === 'rampa' && tut.consiglio ? CONSIGLI[tut.consiglio] : D('ANCORA UNA VOLTA', 'OTRA VEZ'), 21, '#ff8a7a');
      else if (p.sotto && tut.ok <= 0) sottoriga(ctx, p.sotto, 21, '#ffe9a0');
      const n = `${tut.k + 1}/${PASSI.length}`; scrivi(ctx, n, L - n.length * 4 - 6, 8, '#b9b2cc');
    } else if (tut.via > 0 && b.x < GATE + 40) riga(ctx, ['→', D('VAI! LA SBARRA E APERTA', 'DALE! LA TALANQUERA ESTA ABIERTA')], 4, 0);
    if (b.fragile > 0 && !caduta && vito.vita > 0) {                   // fragili: la vita che si perderebbe lampeggia rossa, incrinata
      const x = 6 + (vito.vita - 1) * 7, y = 6, lampo = Math.floor(tempo * (b.fragile < 1.2 ? 16 : 8)) % 2 === 0;
      ctx.fillStyle = '#1b1426'; ctx.fillRect(x - 2, y - 2, 9, 9);
      ctx.fillStyle = lampo ? '#ff4a3a' : '#ffd0c8'; ctx.fillRect(x - 1, y - 1, 7, 7);
      ctx.fillStyle = '#1b1426'; for (const [i, j] of [[3, -1], [2, 0], [3, 1], [1, 2], [2, 3], [1, 4], [2, 5]]) ctx.fillRect(x + i, y + j, 1, 1);   // la crepa
    }
  }

  // tornando dal livello 4 (?da=laspalmas: LV.arrivi[da] con moto): di nuovo in sella dove dice il livello (la chirimía,
  // l'ultima ripresa grossa), il tutorial già fatto e la talanquera aperta, la camioneta dietro a distanza di sicurezza
  // come dopo una ripresa
  {
    const da = new URLSearchParams(location.search).get('da'), ar = da && LV.arrivi && LV.arrivi[da];
    if (ar && ar.moto) {
      inSella = true; tut.finito = true; tut.k = PASSI.length; apriCancello(true);
      pk.stato = 'caccia'; riparti(ar.x, P.gapRipresa); pk.attesa = Infinity;   // (la camioneta parte quando parte Vito: si arriva dal nero di un altro livello)
      vito.partenza = { x: ar.x, y: ar.y }; vito.sicuro = { ...vito.partenza };
    }
  }

  return {
    get inSella() { return inSella; }, aggiorna, camera, disegnaFondo, disegnaStrada, disegnaSopra, disegnaHUD, alzaSfondo, salitaCamera,
    muto() { suoni.aggiorna({ sirena: 0, motore: 0 }); },
    get vicinoAllaMoto() { return vicinoAllaMoto(); },
    // per i test e per tarare
    stato: { b, pk, veicoli, cose, buche, tut, PASSI, get caduta() { return caduta; }, get presa() { return presa; }, get grido() { return presa && presa.grido ? tx(presa.grido) : null; }, get distanza() { return pk.stato === 'caccia' ? distanza() : null; },
             get ultimaRipresa() { return ultimaRipresa; }, yCorsia,
             estensione: (q) => [q.x - mezzaQ(q), q.x + mezzaQ(q)], estensioneMoto: () => [coda(), muso()], estensioneP: () => [pk.x - mezzaP() + 2, pk.x + mezzaP() - 2], cordolo, ciclovia, riparti, P, quota, pend, angoloStrada, minacciaDietro, reductores, xRed, righe, nuovoVeicolo, voci, semafori, xStop, xIncrocio, corsia3, strette, quotaC, PONTI, fotografi, fuga, uscita: US },
  };
}
