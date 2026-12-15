/* ════════════════════════════════════════════════════════════════
   RITORNO AL GOGOBAR · il ciclo del gioco
   Fisica a passo fisso (120 al secondo), disegno a ogni frame del browser.
   Il livello si sceglie dall'indirizzo: ?livello=metro (il prologo: si scende dal treno ad Ayurá, di default),
   ?livello=ayura (il livello 1) o ?livello=palestra (la stanza per tarare movimento, tuffo e oggetti).
   Un livello è fatto di stanze come in Celeste, coi musicanti (punti di ripresa), le GoGoldBar nascoste,
   gli uccelli, le porte (del treno) e l'arrivo; se ha un "prossimo", all'arrivo si passa a quello.
════════════════════════════════════════════════════════════════ */
import { creaSchermo, L, A } from './motore/schermo.js';
import { creaInput } from './motore/input.js';
import { creaMondo, sovrapposti, muovi, T } from './motore/mondo.js';
import { componi, stanzaDi } from './motore/stanze.js';
import { creaCamera } from './motore/camera.js';
import { creaAudio } from './motore/audio.js';
import { pausaAudio } from './motore/pausa.js';
import { creaTocco } from './motore/tocco.js';
import { creaVito, aggiornaVito, areaTuffo, rimbalza, ferisci, scegliAnimazione, PARAMETRI, TICK } from './entita/vito.js';
import { creaLoquito, aggiornaLoquito, corpoLoquito, testaLoquito, innocuo, stordisci } from './entita/loquito.js';
import { LOQUITO } from './sprite/loquito.js';
import { creaUccello, aggiornaUccello, corpoUccello, innocuo as uccelloInnocuo, spaventa, AVVISO, PAURA_FLASH } from './entita/uccelli.js';
import { SPRITE_UCCELLI } from './sprite/uccelli.js';
import { creaManichino, aggiornaManichino, corpoManichino, testaManichino, spingiManichino } from './entita/manichino.js';
import { spriteOggetto } from './sprite/oggetti.js';
import { scrivi } from './arte/scena.js';
import { ANIMAZIONI, FRAME, frame as frameVito, LUCI } from './sprite/vito.js';
import { FRAME_M, frameManichino } from './sprite/manichino.js';
import { disegnaLivello, casuale } from './arte/tile.js';
import { creaSfondo, disegnaSfondo, disegnaPrimoPiano, piantePrimoPiano, disegnaLuciSera } from './arte/sfondo.js';
import { creaPioggia } from './arte/pioggia.js';
import { creaTraffico, disegnaStrada } from './arte/traffico.js';
import { porta as disegnaPorta, PORTA } from './arte/metro.js';
import { disegnaAcqua } from './arte/fiume.js';
import { SPRITE_MAZAMORRERO, CARRETTO, MANO_OFFRE } from './sprite/mazamorrero.js';
import { BANDE } from './sprite/musicanti.js';
import { SPRITE_PERSONAGGI, SPRITE_PERRO, FRAME_PAULI, FRAME_EMPANADAS } from './sprite/personaggi.js';
import { passeggero, SEDUTO } from './sprite/passeggeri.js';
import { creaPersonaggio, aggiornaPersonaggio, riceviArepa, daiGiacca, daiAlpargatas, BATTUTE } from './entita/personaggi.js';
import { tr, D, tx, LINGUA, cambiaLingua, quandoCambia } from './motore/lingua.js';
import { quandoCambianoComandi } from './motore/comandi.js';
import { segnaGiocato, ingressoDi, segnaIntroVista } from './motore/partite.js';
import { creaMusica } from './motore/musica.js';
import { creaAmbiente } from './motore/ambiente.js';
import { creaStrada } from './entita/strada.js';
import { creaCorse } from './entita/corsa.js';
import { creaMeteo } from './motore/meteo.js';
import { Entita } from './entita/entita.js';
import { creaMoto } from './entita/moto.js';
import { SERA, aggiornaSera, fissaSera, oraAllAltezza } from './motore/sera.js';

/* il livello: dall'indirizzo (?livello=...), di default il primo */
const LIVELLI = { metro: './livelli/metro.js', ayura: './livelli/ayura.js', moda: './livelli/moda.js', guayabal: './livelli/guayabal.js', laspalmas: './livelli/laspalmas.js', palestra: './livelli/palestra.js' };
const nomeLivello = new URLSearchParams(location.search).get('livello');
// da quale livello si arriva (?da=ayura: tornando indietro dal livello 1 si rientra nella stazione, già di giorno)
const DA = new URLSearchParams(location.search).get('da');
// ?scena=decollo: la scena del decollo da sola (per provarla e per guardarla), senza la scena iniziale
const SCENA = new URLSearchParams(location.search).get('scena');
// ?menu: scelto dal menu dei livelli del titolo (scena/menu.js): dall'inizio, senza la scena iniziale, con quel che Vito
// aveva arrivandoci (motore/partite.js) e la vita piena
const DAL_MENU = /[?&]menu\b/.test(location.search);
const { LIVELLO } = await import(LIVELLI[nomeLivello] || LIVELLI.metro);

const tela = document.getElementById('gioco');
const { ctx, adatta } = creaSchermo(tela);
// il selettore della lingua nella pagina (ITA / ESP): cambia subito, anche quel che è già sullo schermo
{
  const bottoni = [...document.querySelectorAll('.lingue button')];
  const segna = (l) => { for (const b of bottoni) b.setAttribute('aria-pressed', String(b.dataset.lingua === l)); };
  for (const b of bottoni) b.addEventListener('click', (e) => { cambiaLingua(b.dataset.lingua); b.blur(); e.stopPropagation(); });
  // il link per tornare alla selezione dei giochi
  const indietro = document.querySelector('.indietro');
  const scrivi = (l) => { if (indietro) indietro.textContent = l === 'es' ? '← Juegos' : '← Giochi'; };
  quandoCambia((l) => { segna(l); scrivi(l); }); segna(LINGUA); scrivi(LINGUA);
}

// la scena iniziale (il Metro nella valle all'alba) prima del prologo; ?nointro la salta (per i test)
const intro = LIVELLO.intro === 'metro' && !DA && !SCENA && !DAL_MENU && !/[?&]nointro\b/.test(location.search)
  ? await import('./scena/intro.js').then((m) => m.creaIntro()).catch((e) => { console.warn('scena iniziale saltata:', e); return null; })   // se non si carica, si gioca e basta
  : null;
const input = creaInput();
const audio = creaAudio();
const cam = creaCamera();
const DEBUG = { attivo: /[?&]debug\b/.test(location.search) };

/* ── cottura degli sprite: ogni frame di ogni animazione, una volta sola ── */
function inTela(img) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').putImageData(img, 0, 0); return c; }
// Vito cotto: capelli castani (dash pronto) e viola come l'ombra (dash usato), come i capelli di Madeline in Celeste;
// con la luce dipinta del sole e del cielo coperto; e per verso, perché il sole sta sempre a sinistra nel mondo
const cuoci = (opz) => Object.fromEntries(Object.keys(ANIMAZIONI).map((nome) => [nome, Array.from({ length: ANIMAZIONI[nome].frames }, (_, i) => inTela(frameVito(nome, i, null, opz)))]));
const SPRITE_VITO = {};
// col dash-ombra Vito porta la giacca nera di jeans che gli dà il sarto (livello 2)
const GIACCA = { colori: { maglia: '#2a3040', magliaOmbra: '#161a26' }, rampe: { maglia: ['#0e1018', '#161a26', '#2a3040', '#465068'] } };
function cuociVito(giacca) {
  for (const capelli of ['pronto', 'senza']) for (const luce of ['sole', 'coperto']) for (const verso of [1, -1])
    SPRITE_VITO[`${capelli}-${luce}-${verso}`] = cuoci({ senzaDash: capelli === 'senza', luce, specchio: verso < 0, ...(giacca ? { personaggio: GIACCA } : {}) });
}
cuociVito(!!(LIVELLO.poteri && LIVELLO.poteri.dash && LIVELLO.giacca));
const scala = { x: 1, y: 1 };      // allunga e schiaccia (squash & stretch), come in Celeste
// i loquitos sullo stesso rig, con la luce del sole e del cielo coperto, nei due versi
const cuociPg = (pg, opz) => Object.fromEntries(Object.keys(pg.animazioni).map((nome) => [nome, Array.from({ length: pg.animazioni[nome].frames }, (_, i) => inTela(frameVito(nome, i, null, { ...opz, personaggio: pg })))]));
const SPRITE_LOQUITO = {};
for (const luce of ['sole', 'coperto']) for (const verso of [1, -1]) SPRITE_LOQUITO[`${luce}-${verso}`] = cuociPg(LOQUITO, { luce, specchio: verso < 0 });
const MANICHINO = {};
for (let a = -40; a <= 40; a += 4) { MANICHINO[a] = inTela(frameManichino(a)); MANICHINO['L' + a] = inTela(frameManichino(a, true)); }
const OGGETTO = { arepa: spriteOggetto('arepa'), telefono: spriteOggetto('telefono'), bunuelo: spriteOggetto('bunuelo'), mazamorra: spriteOggetto('mazamorra'), chocolo: spriteOggetto('chocolo') };
const LINGOTTO = { pieno: spriteOggetto('gogoldbar'), fantasma: spriteOggetto('fantasma') };
const ICONA = { giacca: spriteOggetto('giacca'), tinto: spriteOggetto('tinto'), alpargatas: spriteOggetto('alpargatas') };   // nell'HUD: il dash-ombra, il caffè che fa correre, il doppio salto
// i comandi touch (telefono, tablet): la croce e i pulsanti A B X Y sullo schermo, con gli oggetti dell'HUD (motore/tocco.js)
const tocco = creaTocco({ input, tela, adatta, icone: { arepa: OGGETTO.arepa, flash: OGGETTO.telefono, giacca: ICONA.giacca } });

/* ── livello ── */
const LEGENDA = { V: 'vito', M: 'manichino', a: 'arepa', f: 'telefono', b: 'bunuelo', z: 'mazamorra', c: 'musicanti', g: 'gogoldbar', F: 'arrivo', L: 'loquito',
  u: 'gallinazo', p: 'paloma', o: 'perico', D: 'porta', d: 'uscitaPorta', y: 'chocolo' };
const { righe, rettangoli: STANZE } = componi(LIVELLO.stanze);
STANZE.push(...(LIVELLO.stanzeVirtuali || []));          // le stanze senza tile (l'avenida del livello 3: ci si va solo in moto)
const mondo = creaMondo(righe, LEGENDA, { quotaMuri: LIVELLO.quotaMuri, fintiDipinti: LIVELLO.fintiDipinti, teloniElastici: LIVELLO.teloniElastici });
mondo.oggetti.push(...(LIVELLO.oggetti || []));          // gli oggetti fuori dal mondo a tile (i musicanti e l'arrivo dell'avenida), in px
/* i tratti (livello 4, come Silksong): spine e vuoto rimettono all'inizio del tratto dove Vito ha toccato terra l'ultima volta,
   non sull'ultimo appoggio. LIVELLO.tratti: [{ x0, y0, x1, y1, rientro: { x, y } }] in px (y è quella dei piedi). Fuori dai
   tratti resta l'ultimo appoggio sicuro (le stanze non ancora divise in tratti) */
const dentroTratto = (q, p) => p.x >= q.x0 && p.x < q.x1 && p.y > q.y0 && p.y <= q.y1;
if (LIVELLO.tratti) mondo.rientro = (v) => { const t = LIVELLO.tratti.find((q) => dentroTratto(q, v)); return !t ? null : v.ripresa && dentroTratto(t, v.ripresa) ? v.ripresa : t.rientro; };   // (i musicanti nel tratto: si riparte da loro)
// i fondali dipinti delle stanze (il vagone, la banchina): stesso rettangolo della stanza
const fondali = (LIVELLO.fondali || []).map((f) => ({ ...STANZE.find((r) => r.nome === f.stanza), disegna: f.disegna, sopra: f.sopra, dietro: f.dietro }));
const disegnato = disegnaLivello(mondo, { graffiti: LIVELLO.graffiti || [], cartelli: LIVELLO.cartelli || [], fondali, spine: LIVELLO.spine });
// la strada del livello 2: i semafori coi veicoli, le saracinesche, i sacchi da boxe
const strada2 = creaStrada(LIVELLO, mondo);
// le corse sui tetti del livello 2 (la 52, la glorieta): il traffico a copione, i tetti che si muovono, gli ostacoli sopra la strada
const corse = creaCorse(LIVELLO, mondo), corsa = corse[0] || null;
// preso da un veicolo della corsa: vola via girando, poi si riparte dai musicanti (muore: tutta la vita)
const gCorsa = { get vito() { return vito; }, ferisci, ev, tempo: 0, investi(q) {
  if (investito) return;
  investito = { t: 0, tColpo: 0, colpito: true, y: vito.y, verso: q.verso, giro: 0, veicolo: q, morte: true };
  Object.assign(vito, { vx: q.verso * 240, vy: -250, invuln: 2, accovacciato: false, h: 17 }); ev('investito', { x: vito.x, y: vito.y - 8 });
} };
const fondoLivello = disegnato.tela, finti = disegnato.finti;
// cambiando lingua: i cartelli del tutorial (il Metro del prologo) si ridipingono al loro posto; i graffiti del tutorial (il
// livello 1) passano per il muro dipinto, e allora si ridipinge la tela del livello (una volta, al cambio). Lo stesso
// passando dalla tastiera al pad o al touch: [SPAZIO] SALTA diventa [A] SALTA, Q AREPA diventa X AREPA
const graffitiBilingui = (LIVELLO.graffiti || []).some((g) => g.testo && typeof g.testo === 'object');
function ridipingiScritte() {
  if (!graffitiBilingui) { disegnato.ridipingiCartelli(); return; }
  const nuovo = disegnaLivello(mondo, { graffiti: LIVELLO.graffiti || [], cartelli: LIVELLO.cartelli || [], fondali, spine: LIVELLO.spine });
  const c = fondoLivello.getContext('2d'); c.clearRect(0, 0, fondoLivello.width, fondoLivello.height); c.drawImage(nuovo.tela, 0, 0);
  sottoStrade();                                             // (e di nuovo l'asfalto, dietro: se no l'Autopista sparisce)
}
quandoCambia(ridipingiScritte);
quandoCambianoComandi((c, scritte) => { if (scritte) ridipingiScritte(); });
// le strade col traffico (l'Autopista sotto la passerella): l'asfalto dietro a tutto il resto del livello
const STRADE = (LIVELLO.strade || []).map((s) => { const k = STANZE.findIndex((r) => r.nome === s.stanza); return { ...s, k, x0: STANZE[k].x0, x1: STANZE[k].x1 }; });
let telaStrade = null;
function sottoStrade() {                                     // la strada su una tela a parte, poi dietro al livello
  if (!STRADE.length) return;
  if (!telaStrade) {
    telaStrade = document.createElement('canvas'); telaStrade.width = fondoLivello.width; telaStrade.height = fondoLivello.height;
    for (const s of STRADE) disegnaStrada(telaStrade.getContext('2d'), s, mondo, T);
  }
  const c2 = fondoLivello.getContext('2d');
  c2.globalCompositeOperation = 'destination-over'; c2.drawImage(telaStrade, 0, 0); c2.globalCompositeOperation = 'source-over';
}
sottoStrade();
const traffico = creaTraffico(STRADE);
let investito = null;          // Vito caduto sull'asfalto: arriva un veicolo e lo fa volare via
// i fiumi (il río Medellín sotto la passerella): cadendoci, la corrente porta Vito un attimo, su e giù, poi si riprende
const FIUMI = (LIVELLO.fiumi || []).map((f) => ({ ...f, k: STANZE.findIndex((r) => r.nome === f.stanza) }));
let nelFiume = null;
// il venditore di mazamorra alla fine del livello 1: passandogli davanti regala una mazamorra e la vita massima sale di 1
const venditore = LIVELLO.mazamorrero ? new Entita({ tipo: 'mazamorrero', x: LIVELLO.mazamorrero.x, y: LIVELLO.mazamorrero.y, w: 8, h: 20, alto: 30, dato: false }) : null;
// la battuta di Vito entrando in un livello (nel livello 1: il primo gallinazo), nella nuvoletta come il mazamorrero
let battuta = LIVELLO.battuta ? { ...LIVELLO.battuta, t: 0 } : null;
const pensieri = LIVELLO.pensieri ? { ...LIVELLO.pensieri, detti: 0 } : null;
// le panchine (il parquecito): davanti, ↑ per sedersi; seduti si guarda (niente HUD, le bande del cinema, i fiori
// che cadono, le macchine che passano); ↑ di nuovo, o muoversi, per alzarsi
const panchine = (LIVELLO.panchine || []).map((b) => ({ ...b, davanti: false }));
let seduto = null;
const VITO_SEDUTO = (() => { const c = passeggero({}, SEDUTO); const s = document.createElement('canvas'); s.width = c.width; s.height = c.height; const x = s.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); return { 1: c, '-1': s }; })();
let regalo = null;             // { t } mentre il venditore porge la mazamorra (Vito si ferma)
/* i colloqui che non si saltano (il sarto della giacca, il mazamorrero): Vito si ferma, il mondo aspetta (anche il
   traffico), le bande del cinema, e ogni riga resta finché non si preme salto (o ↑). { chi, righe: [{ testo | vito, fa? }],
   k, t, tot, fine? }: testo lo dice chi, vito lo dice Vito; fa() parte quando la riga compare */
let colloquio = null;
let vitaNuova = 0;             // il rombo nuovo che si accende nell'HUD
let guidato = false;           // in questo tick Vito lo muove un meccanismo (la GN che arriva): niente ↑ (uscite, porte, panchine)
let bolleDopo = null;          // con la sera (livello 4) le nuvolette si disegnano dopo la luce della sera: non si tingono
const FERMO = { asse: () => 0, tenuto: () => false, appena: () => false, inBuffer: () => false, consuma: () => {}, eta: () => Infinity };   // Vito senza comandi
const sfondo = creaSfondo(11, { alba: !!LIVELLO.alba, sera: !!LIVELLO.sera });
sfondo.primoPiano = piantePrimoPiano(LIVELLO.primoPiano || [], mondo, STANZE);
const meteo = creaMeteo();
// il tempo che fa stanza per stanza (livello 2: sole, poi le nuvole, l'aguacero, il sole di nuovo)
function tempoDellaStanza(subito = false) { const t = LIVELLO.meteoStanze && LIVELLO.meteoStanze[STANZE[stanza] && STANZE[stanza].nome]; if (t) meteo.fissa(t, subito ? 0.01 : 7); }
const pioggia = creaPioggia();
let tempo = 0;
// il prologo comincia all'alba (com'è finita la scena iniziale) e diventa giorno mentre si esce dalla stazione:
// conta quanta strada si è fatta verso l'uscita e quanto tempo è passato; non torna mai indietro, e sfuma piano
let alba = LIVELLO.alba ? 1 : 0, albaVista = alba;
function aggiornaAlba(dt) {
  if (!LIVELLO.alba) return;
  const strada = Math.max(0, Math.min(1, (vito.x - inizio.x) / (LIVELLO.alba.fine - inizio.x)));
  alba = Math.min(alba, Math.max(0, 1 - Math.max(strada, tempoGioco / LIVELLO.alba.durata)));
  albaVista += (alba - albaVista) * Math.min(1, dt * 1.2);
}
const inizio = mondo.oggetti.find((o) => o.tipo === 'vito');
// il dash si sblocca dal livello 2 (in palestra c'è già); la vita massima la dà il livello: 3 all'inizio, 4 dal livello 2
const vito = creaVito(inizio.x, inizio.y, LIVELLO.poteri || {}, LIVELLO.vita || 3);
Object.assign(vito.trovati, LIVELLO.trovati || {});      // in palestra gli oggetti ci sono già
// passando da un livello all'altro (avanti o indietro) Vito si porta dietro la vita e gli oggetti trovati,
// e arriva dove il livello dice per chi viene da lì (LIVELLO.arrivi[da]); tornando nella stazione è già giorno
const PARTITA = 'ritorno.partita.v1';
function portaPartita(p) {
  vito.vitaMax = Math.max(vito.vitaMax, p.vitaMax || 0); vito.vita = Math.max(1, Math.min(vito.vitaMax, p.vita || vito.vitaMax)); Object.assign(vito.trovati, JSON.parse(JSON.stringify(p.trovati || {})));
  for (const [k, on] of Object.entries(p.poteri || {})) if (on) vito.poteri[k] = true;      // i poteri presi non si perdono (il dash del sarto)
  for (const [k, on] of Object.entries(LIVELLO.trovati || {})) if (on) vito.trovati[k] = true;   // e quel che il livello dà per certo resta (come la vita e i poteri)
  if (vito.poteri.dash && LIVELLO.giacca) cuociVito(true);
}
if (DAL_MENU && !DA) { const p = ingressoDi(LIVELLO.id); if (p) portaPartita({ ...p, vita: 0 }); }   // (vita 0: piena)
/* la speedrun (la classifica del sito, classifica.js): il tempo di gioco dalla partita nuova (il prologo dal titolo) al
   decollo, sommato livello per livello in PARTITA. Vale solo se non si è mai ricominciato un livello, ricaricato la pagina
   o scelto un livello dal menu: allora speedrun = null e il riepilogo finale non manda niente */
let speedrun = null;              // { t: secondi dei livelli già finiti } o null (la partita non conta)
if (DA) {
  try {
    const p = JSON.parse(sessionStorage.getItem(PARTITA) || 'null');
    if (p) portaPartita(p);
    if (p && p.corsa && Number.isFinite(p.corsa.t)) speedrun = { t: p.corsa.t };
  } catch (e) {}
  const a = LIVELLO.arrivi && LIVELLO.arrivi[DA];
  if (a) { vito.x = a.x; vito.y = a.y; vito.dir = a.dir || 1; vito.partenza = { x: a.x, y: a.y }; vito.sicuro = { x: a.x, y: a.y }; }
  alba = albaVista = 0;
}
else if (LIVELLO.id === 'metro' && !DAL_MENU && !SCENA) speedrun = { t: 0 };      // la partita nuova: il cronometro parte
if (venditore && vito.vitaMax > (LIVELLO.vita || 3)) venditore.dato = true;      // la mazamorra l'ha già avuta
// la sera del livello 4: l'ora viene dall'altezza (motore/sera.js); si parte da quella del punto dove si arriva
if (LIVELLO.sera) fissaSera(oraAllAltezza(LIVELLO.sera.tappe, vito.y));
// i livelli giocati (il menu del titolo, sull'account: motore/partite.js): quel che Vito ha entrando, segnato al primo tick
// di gioco (il prologo si carica sotto la scena iniziale: guardare solo il titolo non conta), e solo la prima volta che si
// arriva nel livello (rientrandoci dopo essere tornati indietro si avrebbe già quel che si prende lì)
const ingresso = !SCENA && !(DA && DA === LIVELLO.prossimo) ? JSON.parse(JSON.stringify({ vitaMax: vito.vitaMax, trovati: vito.trovati, poteri: vito.poteri })) : null;
let ingressoSegnato = !ingresso;
function cambiaLivello(id) {
  if (cambio) return;
  try { sessionStorage.setItem(PARTITA, JSON.stringify({ vita: vito.vita, vitaMax: vito.vitaMax, trovati: vito.trovati, poteri: vito.poteri, corsa: speedrun && { t: speedrun.t + tempoGioco } })); } catch (e) {}
  dissolvi(() => { location.search = `?livello=${id}&da=${LIVELLO.id}`; }); cambio.resta = true;
}
// le uscite verso un altro livello (la porta della stazione, nel livello 1): davanti, ↑
const usciteLivello = (LIVELLO.uscite || []).map((u) => ({ ...u, davanti: false }));
const pronto = { arepa: 0, flash: 0 };                   // l'oggetto si è appena ricaricato: la casella lampeggia
const nuovoOgg = { arepa: 0, flash: 0, giacca: 0, alpargatas: 0 };      // appena avuto: la casella nuova nell'HUD salta e il suo tasto lampeggia
let fotoPulse = 0;                                       // una foto in più: il contatore accanto alla macchinetta pulsa
/* la scheda di un oggetto appena scoperto: il gioco si ferma, la scheda dice come si usa (il tasto) e cosa fa; col salto
   (o ↑) si chiude. Una volta sola per oggetto (vito.trovati.schede) */
let scheda = null;                                       // { k, t }
const SCHEDE = {
  arepa: { img: () => OGGETTO.arepa, nome: () => 'AREPAS', tasto: () => (input.padUsato ? 'X' : 'Q'), azione: () => tr('LANCIA', 'LANZAR'),
           testo: () => tr(`LANCIANE UNA: CHI HA FAME\nSI FERMA A MANGIARLA.\nDI NUOVO PRONTA IN ${PARAMETRI.attesaArepa} S.`,
                           `TIRA UNA: EL QUE TENGA HAMBRE\nSE PARA A COMERLA.\nLISTA OTRA VEZ EN ${PARAMETRI.attesaArepa} S.`) },
  flash: { img: () => OGGETTO.telefono, nome: () => tr('MACCHINETTA', 'CAMARITA'), tasto: () => (input.padUsato ? 'Y' : 'E'), azione: () => 'FLASH',
           testo: () => tr(`UN LAMPO: GLI UCCELLI SCAPPANO\nE I LOQUITOS RESTANO STORDITI.\nDI NUOVO PRONTA IN ${PARAMETRI.attesaFlash} S.`,
                           `UN FLASH: LOS PAJAROS HUYEN\nY LOS LOQUITOS SE ATURDEN.\nLISTA OTRA VEZ EN ${PARAMETRI.attesaFlash} S.`) },
  giacca: { img: () => ICONA.giacca, nome: () => tr('GIACCA NERA', 'CHAQUETA NEGRA'), tasto: () => (input.padUsato ? 'B' : 'SHIFT'), azione: () => tr('DASH-OMBRA', 'DASH-SOMBRA'),
            testo: () => tr("UNO SCATTO D'OMBRA: PASSI\nLE GRATE E LE COSE SOTTILI.\nFUNZIONA ANCHE IN ARIA.",
                            'UN IMPULSO DE SOMBRA: PASAS\nREJAS Y COSAS DELGADAS.\nFUNCIONA EN EL AIRE.') },
  alpargatas: { img: () => ICONA.alpargatas, nome: () => 'ALPARGATAS', tasto: () => (input.padUsato ? 'A' : tr('SPAZIO', 'ESPACIO')), azione: () => tr('IN ARIA', 'EN EL AIRE'),
                testo: () => tr('UN SECONDO SALTO, LEGGERO\nCOME I FIORI. UNO PER VOLTA: TORNA\nA TERRA, SUI MURI, RIMBALZANDO.',
                                'UN SEGUNDO SALTO, LIVIANO\nCOMO LAS FLORES. UNO A LA VEZ:\nVUELVE EN EL SUELO, MUROS, REBOTES.') },
};
function mostraScheda(k) {
  vito.trovati.schede = vito.trovati.schede || {};
  if (vito.trovati.schede[k]) return;
  vito.trovati.schede[k] = true; scheda = { k, t: 0 }; audio.suona('raccogli', 0.5, 1.5);
}
/* quel che si guadagna, sopra la testa di Vito: +1 coi rombi della vita, che sale e svanisce (al posto degli avvisi) */
const fluttuanti = [];
let ricarica = null;                                     // { da, a, t }: i rombi dell'HUD appena riempiti lampeggiano
const fluttua = (n, col = '#ffe066') => { fluttuanti.push({ n, col, t: 0 }); ricarica = { da: vito.vita - n, a: vito.vita, t: 1.2 }; };
let stanza = Math.max(0, stanzaDi(STANZE, vito.x, vito.y - 8));
let passaggio = null;          // la camera che scivola da una stanza all'altra (il gioco si ferma un attimo)
// dopo una ripresa (o un salto lontano): la stanza giusta e la camera subito lì
const rimettiCamera = () => { const prima = stanza; stanza = Math.max(0, stanzaDi(STANZE, vito.x, vito.y - 8)); seguiCamera(0, true); if (stanza !== prima && typeof tempoDellaStanza === 'function') tempoDellaStanza(); };
// la camera: segue Vito nella sua stanza (in moto la sua, su tutta l'avenida)
let moto = null;               // in moto (il livello 3): più sotto
function seguiCamera(dt, subito = false) { if (moto && moto.inSella) moto.camera(dt, subito); else cam.segui(vito, mondo, dt, subito, STANZE[stanza]); }
// i musicanti: i punti di ripresa. Suonano sempre, e la loro musica si sente più forte avvicinandosi (si trovano anche
// a orecchio); arrivandoci si accendono le loro luci di Natale, diventano la ripresa e ridanno la vita.
// Vicino a loro gli uccelli non attaccano. Lo stile di ognuno (in ordine) lo dà il livello: LIVELLO.musicanti
const musica = creaMusica();
const musicanti = mondo.oggetti.filter((o) => o.tipo === 'musicanti').sort((a, b) => a.x - b.x).map((o, k) => {   // in ordine da sinistra
  const stile = (LIVELLO.musicanti || [])[k] || 'decembrina';
  return new Entita({ ...o, stile, accesa: false, w: 46, h: 22, alto: 34, voce: musica.banda(stile), dice: null, stanza: stanzaDi(STANZE, o.x, o.y - 4) });
});
// i personaggi nascosti (il tintero, l'abuela in cima al palazzo, il cane al parquecito): LIVELLO.personaggi
const personaggi = (LIVELLO.personaggi || []).map(creaPersonaggio);
// Pauli (il Wellness center): ↑ davanti a lei → tira su Vito come un manubrio e lo lancia dal lucernario sui tetti.
// Il suo circuito a tempo (si parte dal tappetino): finito in tempo, il frullato di proteine → +1 vita massima
const pauli = personaggi.find((p) => p.tipo === 'pauli') || null;
let lancio = null;             // { t } mentre Pauli tiene Vito sopra la testa
let circuito = null;           // { t: secondi che restano, k: la prossima tappa }
for (const p of personaggi) if ((p.tipo === 'sastre' && vito.poteri.dash) || (p.tipo === 'empanadas' && vito.trovati.empanada) || (p.tipo === 'silletera' && vito.poteri.doppio)) p.dato = true;   // già fatto (tornando)
const RIPARO = { x: 120, y: 64 };                    // quanto vicino ai musicanti (e alla loro altezza) gli uccelli lasciano stare Vito
const ORECCHIO = 700;                                // fin dove si sente la loro musica (px)
// i rumori del posto: il fiume e l'Autopista, più forti avvicinandosi
const ambiente = creaAmbiente();
let prossimoClacson = 4;
function aggiornaAmbiente() {
  let fiume = 0;
  for (const f of FIUMI) {
    const dx = Math.max(0, f.sponde[0] - vito.x, vito.x - f.sponde[1]), dy = Math.max(0, f.y - vito.y);
    const k = Math.max(0, 1 - Math.hypot(dx, dy * 0.8) / 300); fiume = Math.max(fiume, k * k);
  }
  ambiente.fiume(nelFiume ? 1 : fiume);
  let strada = 0;
  for (const s of STRADE) {                                  // la strada della stanza dove si è si sente tutta, le altre poco
    const dx = Math.max(0, s.x0 - vito.x, vito.x - s.x1), dy = Math.abs(s.y - vito.y);
    const k = Math.max(0, 1 - Math.hypot(dx, dy) / 320); strada = Math.max(strada, k * k * (s.k === stanza ? 1 : 0.3));
  }
  ambiente.traffico(strada);
  const sullaStrada = STRADE.some((s) => s.k === stanza);
  for (const q of traffico.veicoli) {                        // un veicolo che passa davanti a Vito (nella stanza della strada): il suo fruscio
    const lato = Math.sign(q.x - vito.x);
    if (sullaStrada && q.lato !== undefined && lato && lato !== q.lato) {
      const k = Math.max(0, 1 - Math.abs(q.y - vito.y) / 260);
      ambiente.passa(k * k, 0, q.verso, ['buseta', 'camion', 'metroplus'].includes(q.specie));
    }
    q.lato = lato;
  }
  if (strada > 0.08 && tempo > prossimoClacson) { ambiente.clacson(strada, (Math.random() - 0.5) * 1.4); prossimoClacson = tempo + 4 + Math.random() * 8; }
  ambiente.aggiorna();
}
// la musica di fondo del livello (fuori dalla stazione: il reggaeton), che si abbassa vicino ai musicanti
const radio = LIVELLO.musica ? musica.banda(LIVELLO.musica) : null;
// le GoGoldBar nascoste: una per stanza al massimo, l'id viene dal nome della stanza (resta lo stesso se si sposta)
const lingotti = mondo.oggetti.filter((o) => o.tipo === 'gogoldbar').map((o) => {
  const s = stanzaDi(STANZE, o.x, o.y - 4);
  return { ...o, id: `ritorno_${LIVELLO.id}_${s >= 0 ? STANZE[s].nome : Math.round(o.x)}`, fantasma: false };
}).concat(personaggi.filter((p) => p.oro).map((p) => (   // e quelle che regala qualcuno (l'abuela in cima al palazzo): nascoste finché non la dà
  { tipo: 'gogoldbar', x: p.x + 6, y: p.y - 8, id: `ritorno_${LIVELLO.id}_${p.tipo}`, fantasma: false, dono: p, nascosto: true })));
const VALORE_LINGOTTO = 1000;
const OSPITE = 'ritorno.lingotti.ospite.v1';           // senza account: quelle trovate restano almeno su questo browser
const leggiOspite = () => { try { return JSON.parse(localStorage.getItem(OSPITE)) || {}; } catch (e) { return {}; } };
const segnaOspite = (id) => { try { const o = leggiOspite(); o[id] = Date.now(); localStorage.setItem(OSPITE, JSON.stringify(o)); } catch (e) {} };
const GGB = window.GoGoldBar || null;
const conAccount = () => !!(GGB && GGB.saldo() !== null);
const togliOspite = (id) => { try { const o = leggiOspite(); delete o[id]; localStorage.setItem(OSPITE, JSON.stringify(o)); } catch (e) {} };
let incassando = false;
function aggiornaFantasmi() {
  const ospite = leggiOspite(), account = conAccount();
  for (const g of lingotti) {
    if (GGB && GGB.trovato && GGB.trovato(g.id)) g.fantasma = true;
    else if (ospite[g.id] && !account) g.fantasma = true;            // senza account: ricordate su questo browser
  }
  // entrati con l'account: quelle trovate da ospite si incassano adesso (una volta sola)
  if (account && GGB.tesoro && !incassando) {
    const daIncassare = Object.keys(ospite).filter((id) => id.startsWith('ritorno_') && !GGB.trovato(id));
    if (!daIncassare.length) return;
    incassando = true;
    daIncassare.reduce((p, id) => p.then(() => GGB.tesoro(id, VALORE_LINGOTTO).then((nuovo) => {
      togliOspite(id); if (nuovo) avvisa(tr(`+${VALORE_LINGOTTO} GOGOLDBAR INCASSATE`, `+${VALORE_LINGOTTO} GOGOLDBAR COBRADAS`));
    }, () => {})), Promise.resolve()).then(() => { incassando = false; aggiornaFantasmi(); });
  }
}
aggiornaFantasmi();
if (GGB) { GGB.pronto.then(aggiornaFantasmi); GGB.suCambio(aggiornaFantasmi); }
const arrivi = mondo.oggetti.filter((o) => o.tipo === 'arrivo');
const loquitos = mondo.oggetti.filter((o) => o.tipo === 'loquito').map((o) => { const r = STANZE[stanzaDi(STANZE, o.x, o.y - 4)]; return creaLoquito(o.x, o.y, r ? { x0: r.x0, x1: r.x1 } : null); });
// gli uccelli da evitare: ognuno nella sua stanza. Dalla mappa (u, p, o) o dalla lista del livello, coi loro parametri
// (tile del mondo; ax/ay/vel per la paloma, r/vel per il gallinazo, raggio del giro per il perico)
const nuovoUccello = (tipo, x, y, extra = {}) => {
  const r = STANZE[stanzaDi(STANZE, x, y)];
  const u = Object.assign(creaUccello(tipo, x, y, r ? { x0: r.x0, x1: r.x1, y0: r.y0, y1: r.y1 } : null), extra);
  if (tipo === 'perico' && extra.raggio) u.giro = Math.min(36, extra.raggio);     // il perico gira in tondo: il raggio del giro
  return u;
};
const uccelli = [
  ...mondo.oggetti.filter((o) => ['gallinazo', 'paloma', 'perico'].includes(o.tipo)).map((o) => nuovoUccello(o.tipo, o.x, o.y - 4)),
  ...(LIVELLO.uccelli || []).map(({ tipo, x, y, ...extra }) => nuovoUccello(tipo, x * T + 4, y * T + 4, extra)),
];
// le porte del treno: si aprono dopo un attimo; davanti a una porta aperta, ↑ e si esce dov'è la sua uscita
const uscite = mondo.oggetti.filter((o) => o.tipo === 'uscitaPorta');
const porte = mondo.oggetti.filter((o) => o.tipo === 'porta').map((o, k) => ({ ...o, a: uscite[k] || null, apertura: 0, suonata: false }));
let velo = 0, cambio = null;       // il nero dei passaggi: cambio = { t, fase: 'giu'|'su', poi() }
const dissolvi = (poi) => { if (cambio) return false; cambio = { t: 0, fase: 'giu', poi }; return true; };   // (false: c'era già un nero in corso)
let tempoGioco = 0, finito = null, cadute = 0;
const avvisi = [];             // scritte in basso per qualche secondo: { testo, t }
const avvisa = (testo, durata = 3) => { avvisi.push({ testo, t: durata }); if (avvisi.length > 2) avvisi.shift(); };
// oggetti per terra da raccogliere (tornano dopo un po': è una palestra)
const raccogli = mondo.oggetti.filter((o) => OGGETTO[o.tipo]).map((o) => ({ ...o, presoT: 0 }));
const arepas = [];          // arepas lanciate
let lampoFlash = 0, flashSchermo = 0;
const manichini = mondo.oggetti.filter((o) => o.tipo === 'manichino').map((o) => creaManichino(o.x, o.y));
// in moto (il livello 3): la GN di Vito, il traffico a corsie, la camioneta di Migración, il tutorial (entita/moto.js)
moto = LIVELLO.moto ? creaMoto(LIVELLO, { vito, input, audio, ambiente, ev, avvisa, dissolvi, cam, STANZE, polvere, scintille, nuvoletta, testoGrande, lingotti }) : null;
cam.segui(vito, mondo, 1, true, STANZE[stanza]);
tempoDellaStanza(true);

/* ── particelle ── */
const particelle = [];
const rnd = casuale(99);
function polvere(x, y, n, forza = 1, colori = ['#d6d6cf', '#bdbdb5', '#9e9e96']) {
  for (let i = 0; i < n; i++) particelle.push({ x: x + (rnd() - 0.5) * 4, y: y - rnd() * 1, vx: (rnd() - 0.5) * 34 * forza, vy: -rnd() * 22 * forza,
    g: 70, vita: 0.25 + rnd() * 0.25, col: colori[Math.floor(rnd() * colori.length)], d: 1 });
}
function scintille(x, y, n, dir = 0, colori = ['#fff7e0', '#ffd678', '#ff9a46']) {
  for (let i = 0; i < n; i++) {
    const a = (dir ? (dir > 0 ? 0 : Math.PI) : rnd() * Math.PI * 2) + (rnd() - 0.5) * 1.6, v = 26 + rnd() * 70;
    particelle.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 13, g: 160, vita: 0.15 + rnd() * 0.2, col: colori[Math.floor(rnd() * colori.length)], d: 1 });
  }
}
/* i meccanismi del livello (livello 4: la GN senza benzina, la garrucha; e quelli delle stanze in cima): LIVELLO.meccanismi = [crea(g)],
   ognuno → { aggiorna(dt): true se muove lui Vito (allora Vito non si aggiorna), disegna(ctx, v, t): dopo il livello, prima della gente,
   disegnaSopra(ctx, v, t): dopo Vito, disegnaLuce(ctx, v, t): dopo la luce della sera (quel che fa luce da sé), hud(ctx, v, t): sopra l'HUD,
   nascondiVito(): true se Vito lo disegna lui }.
   g = quel che sanno del gioco (qui sotto) */
const meccanismi = (LIVELLO.meccanismi || []).map((crea) => crea({ mondo, vito, input, audio, ambiente, ev, cam, STANZE, polvere, scintille, avvisa, particelle, lingotti, LIVELLO, DA, FERMO,
  get stanza() { return stanza; }, get tempo() { return tempo; }, ferisci, rimettiCamera }));
if (meccanismi.length) rimettiCamera();                  // (la GN che arriva mette Vito più indietro)

/* ── eventi di Vito: suoni, polvere, scossa ── */
let fermo = 0;           // hit-stop: il mondo si ferma un attimo quando il colpo arriva
function ev(nome, d) {
  switch (nome) {
    case 'salto': audio.suona('salto', 0.5); polvere(d.x, d.y, 6, 0.7); scala.x = 0.72; scala.y = 1.3; break;
    case 'saltoMuro': audio.suona('salto', 0.5, 1.1); polvere(d.x, d.y, 6, 0.8); scala.x = 0.75; scala.y = 1.25; break;
    case 'doppio':                                           // il doppio salto delle alpargatas: un fruscio leggero e uno sbuffo di petali
      audio.suona('salto', 0.42, 1.38); audio.suona('dash', 0.16, 1.7); scala.x = 0.78; scala.y = 1.22;
      for (let i = 0; i < 12; i++) {
        const a = Math.PI * (0.15 + 0.7 * (i / 11)), v = 22 + rnd() * 26;
        particelle.push({ x: d.x + Math.cos(a) * 3, y: d.y + 1, vx: Math.cos(a) * v * 1.4, vy: Math.sin(a) * v * 0.6 + 6, g: 40, vita: 0.35 + rnd() * 0.25,
                          col: ['#ffffff', '#ffd84a', '#ff6a9a', '#f4f0e6', '#ff9a3a'][i % 5], d: 1 });
      }
      break;
    case 'atterra': if (d.forza > 0.35) { audio.suona('atterra', 0.25 + d.forza * 0.4); polvere(d.x, d.y, 4 + Math.round(d.forza * 8), d.forza); }
      scala.x = 1 + 0.35 * d.forza; scala.y = 1 - 0.3 * d.forza; break;
    case 'dash': audio.suona('dash', 0.55); polvere(d.x - d.dir * 2, d.y, 8, 1, ['#33285a', '#221a38', '#8a6bff']); scala.x = 1.35; scala.y = 0.75; break;
    case 'tuffo': audio.suona('dash', 0.35, 0.7); break;
    case 'rotola': audio.suona('dash', 0.3, 1.3); polvere(d.x - d.dir * 3, d.y, 6, 0.8); scala.x = 1.2; scala.y = 0.85; break;
    case 'pigeonMira': audio.suona('vuoto', 0.18, 2.2); break;
    case 'lancia': audio.suona('lancio', 0.5); arepas.push({ x: d.x, y: d.y, vx: d.dir * 97 + vito.vx * 0.3, vy: -74, ferma: false, vita: 6, giro: 0 }); break;
    case 'flash': {
      // il flash del telefono: abbaglia davanti fino a 120 px, un po' dietro, e in alto fin dove girano i gallinazos
      // vicini: gli uccelli scappano, restano lontani e per 14 s non attaccano (PAURA_FLASH); manichini e loquitos storditi
      audio.suona('flash', 0.8); lampoFlash = 0.25; flashSchermo = 0.16; cam.trema(1, 0.1);
      const colpito = (x, y) => { const dx = (x - d.x) * d.dir, dy = y - (vito.y - 12); return dx > -45 && dx < 120 && dy > -100 && dy < 50 && (dx > 0 || Math.hypot(dx, dy) < 50); };
      for (const m of manichini) if (colpito(m.x, m.y - 10)) { m.storditoT = 3; spingiManichino(m, 0.4, d.dir); }
      for (const q of loquitos) if (colpito(q.x, q.y - 10)) stordisci(q);
      let presi = 0;
      for (const u of uccelli) if (colpito(u.x, u.y) && u.stato !== 'lontano') { spaventa(u, d.x, PAURA_FLASH.via); u.paura = PAURA_FLASH.paura; presi++; }
      // la foto: se nel lampo c'è almeno un uccello è una foto buona (il tintero ne vuole tre: contano solo dopo che le ha chieste)
      if (presi && vito.trovati.fotoChieste && (vito.trovati.foto || 0) < 3) { vito.trovati.foto = (vito.trovati.foto || 0) + 1; fotoPulse = 1.4; }
      break;
    }
    case 'morto': cadute++; break;
    case 'banda': audio.suona('raccogli', 0.5, 0.8); scintille(d.x, d.y - 30, 16, 0, ['#ff4a4a', '#5ad25a', '#ffd84a', '#5aa8ff', '#ffffff']); avvisa(tr('PUNTO DI RIPRESA', 'PUNTO DE CONTROL'), 2.5); break;
    case 'lingotto': audio.suona('raccogli', 0.7, 1.5); scintille(d.x, d.y - 4, 18, 0, ['#fff1a0', '#e8b830', '#ffffff']); cam.trema(1, 0.15); break;
    case 'loquitoGrida': audio.suona('sforzo', 0.45, 0.8); break;
    case 'loquitoMangia': audio.suona('mangia', 0.4, 0.9); break;
    case 'stridio': audio.suona('vuoto', 0.25, 1.8); break;
    case 'pigeonMangia': audio.suona('mangia', 0.3, 1.4); break;
    case 'arrivo': audio.suona('raccogli', 0.7, 1.2); break;
    case 'porte': audio.suona('raccogli', 0.5, 0.75); setTimeout(() => audio.suona('raccogli', 0.5, 0.6), 260); break;   // il din-don del Metro
    case 'investito': audio.suona('pesante', 0.8, 1.1); audio.suona('ahi', 0.7); cam.trema(4, 0.3); fermo = 0.06;
      scintille(d.x, d.y, 14, 0, ['#ffffff', '#ffe066', '#f4efe2']); break;
    case 'vuoto': audio.suona('vuoto', 0.3); break;
    case 'clacson': ambiente.clacson(0.7, Math.max(-1, Math.min(1, (d.x - vito.x) / 160))); break;
    case 'investitoStrada': audio.suona('pesante', 0.7, 1.2); cam.trema(3, 0.25); scintille(d.x, d.y, 12, 0, ['#ffffff', '#ffe066', '#f4efe2']); break;
    case 'ostacolo': audio.suona('pesante', 0.45, 1.5); cam.trema(2, 0.15); scintille(d.x, d.y, 8, 0, ['#ffffff', '#ffd678']); break;
    case 'sacco': audio.suona('rimbalzo', 0.7, 0.7); cam.trema(1.5, 0.1); break;
    case 'pronto': pronto[d.ogg] = 0.4; audio.suona('raccogli', 0.25, 1.6); break;   // l'oggetto si è ricaricato
    case 'acqua': audio.schizzo(d.piccolo ? 0.4 : 0.8); if (!d.piccolo) cam.trema(2, 0.15);   // lo splash: gocce in alto, che ricadono nell'acqua
      for (let i = 0; i < (d.piccolo ? 8 : 18); i++) {
        const a = -Math.PI / 2 + (rnd() - 0.5) * 1.7, s = 60 + rnd() * 100;
        particelle.push({ x: d.x + (rnd() - 0.5) * 8, y: d.y - 1, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 420, vita: 0.9,
                          col: rnd() < 0.5 ? '#eef2ea' : '#a9b8a6', d: rnd() < 0.3 ? 2 : 1, fondo: d.y });
      }
      break;
    case 'rimbalzo': audio.suona('rimbalzo', 0.6); polvere(d.x, d.y, 8, 1.2); scala.x = 0.7; scala.y = 1.35; break;
    case 'ferito': audio.suona('ahi', 0.7); cam.trema(4, 0.25); fermo = 0.12; break;
  }
}

function aggiornaParticelle(dt) {
  for (const p of particelle) { p.vx *= 0.98; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vita -= dt; if (p.fondo !== undefined && p.vy > 0 && p.y > p.fondo) p.vita = 0; }
  for (let i = particelle.length - 1; i >= 0; i--) if (particelle[i].vita <= 0) particelle.splice(i, 1);
  for (const a of avvisi) a.t -= dt;
  while (avvisi.length && avvisi[0].t <= 0) avvisi.shift();
}

/* ── un tick di gioco ── */
let passoPrima = -1;
function aggiorna(dt) {
  if (!ingressoSegnato) { ingressoSegnato = true; segnaGiocato(LIVELLO.id, ingresso); }
  input.aggiorna(fermo > 0);
  if (input.appena('pausa') && !cambio && !decollo) { apriPausa(); return; }   // Esc, P, Start: il menu della pausa
  tempo += dt;
  meteo.aggiorna(dt);
  if (meteo.tuono) audio.suona('tuono', meteo.tuonoForza, 0.5 + meteo.tuonoForza * 0.1);   // lontano: più piano
  traffico.aggiorna(dt);
  // le dissolvenze: si scurisce, si fa il cambio (porta, livello dopo), si torna a vedere
  if (cambio) {
    cambio.t += dt;
    if (cambio.fase === 'giu') { velo = Math.min(1, cambio.t / 0.35); if (velo >= 1 && !cambio.fatto) { cambio.fatto = !!cambio.resta; cambio.poi(); cambio = cambio.resta ? cambio : { t: 0, fase: 'su' }; } }
    else { velo = Math.max(0, 1 - cambio.t / 0.35); if (velo <= 0) cambio = null; }
    aggiornaParticelle(dt);
    if (velo > 0.5) return;
  }
  // le porte del treno
  for (const p of porte) {
    if (tempoGioco > ((LIVELLO.porte && LIVELLO.porte.apre) || 0)) {
      if (!p.suonata) { p.suonata = true; ev('porte', p); }
      p.apertura = Math.min(1, p.apertura + dt * 1.6);
    }
  }
  if (fermo > 0) { fermo -= dt; return; }
  if (investito) {                                            // caduto sull'Autopista: il veicolo arriva, lo prende, lui vola
    const iv = investito; iv.t += dt; if (cam.scossaT > 0) cam.scossaT -= dt;
    if (!iv.colpito) {
      vito.vx = 0; vito.vy = 0; vito.y = iv.y; vito.dir = -iv.verso;          // guarda chi arriva
      const muso = iv.veicolo.x + (iv.veicolo.w / 2 - 3) * iv.verso;
      if ((muso - vito.x) * iv.verso >= 0) { iv.colpito = true; iv.tColpo = iv.t; vito.vx = iv.verso * 240; vito.vy = -250; ev('investito', { x: vito.x, y: vito.y - 8 }); }
    } else {
      vito.vy += 900 * dt; vito.x += vito.vx * dt; vito.y += vito.vy * dt; iv.giro += dt * 14 * iv.verso;
      if (iv.morte) for (const c of corse) c.aggiorna(dt, gCorsa);       // la strada non si ferma
      if (iv.t > iv.tColpo + 0.85) { investito = null; vito.vx = 0; vito.vy = 0; vito.y = iv.y; vito.invuln = 0; vito.feritoT = 0; ferisci(vito, iv.morte ? vito.vita : 1, ev, true); rimettiCamera(); }
    }
    aggiornaParticelle(dt); pioggia.aggiorna(dt, meteo, cam, mondo);
    return;
  }
  if (finito) {                                               // arrivati: si aspetta il salto per ricominciare
    if (passaggio) { cam.x = passaggio.a.x; cam.y = passaggio.a.y; passaggio = null; }   // la camera finisce il suo passaggio
    finito.t += dt; aggiornaParticelle(dt); pioggia.aggiorna(dt, meteo, cam, mondo);
    if (moto) moto.muto();                                     // (la sirena e il motore tacciono)
    if (finito.t > 1.2 && (input.appena('salto') || input.appena('tocco'))) {
      if (LIVELLO.prossimo && !SCENA) cambiaLivello(LIVELLO.prossimo);      // avanti, al livello dopo, con quel che ci si porta dietro
      else {                                                      // si ricomincia il livello da capo: niente di quel che ci si era portati dietro
        try { sessionStorage.removeItem(PARTITA); } catch (e) {}
        location.search = decollo ? '' : `?livello=${LIVELLO.id}`;   // (dopo il decollo, finché Roma non c'è: di nuovo al titolo)
      }
    }
    return;
  }
  if (passaggio) {                                            // la camera scivola nella stanza nuova, il gioco aspetta
    passaggio.t += dt;
    const u = Math.min(1, passaggio.t / passaggio.durata), e = u * u * (3 - 2 * u);
    cam.x = passaggio.da.x + (passaggio.a.x - passaggio.da.x) * e; cam.y = passaggio.da.y + (passaggio.a.y - passaggio.da.y) * e;
    if (u >= 1) passaggio = null;
    aggiornaParticelle(dt); pioggia.aggiorna(dt, meteo, cam, mondo);
    return;
  }
  if (scheda) {                                               // la scheda di un oggetto nuovo: il mondo aspetta
    scheda.t += dt; aggiornaSegni(dt); scegliAnimazione(vito, dt);
    if (scheda.t > 0.5 && (input.appena('salto') || input.appena('su') || input.appena('tocco'))) { input.consuma('salto'); scheda = null; }
    return;
  }
  if (colloquio) {                                            // si parla: il mondo aspetta (la camera finisce di raggiungere Vito)
    aggiornaColloquio(dt); cam.segui(vito, mondo, dt, false, STANZE[stanza]); aggiornaParticelle(dt); pioggia.aggiorna(dt, meteo, cam, mondo);
    return;
  }
  tempoGioco += dt;
  aggiornaAlba(dt);
  const xPrima = vito.x, yPrima = vito.y;
  guidato = false;                                           // i meccanismi del livello (la garrucha si muove prima di Vito; la GN che arriva lo porta lei)
  for (const mc of meccanismi) if (mc.aggiorna && mc.aggiorna(dt)) guidato = true;
  if (nelFiume) nuota(dt);                                   // nel río Medellín si nuota (niente danno): la corrente porta verso la banchina
  else if (guidato) scegliAnimazione(vito, dt);
  else if (!(moto && moto.aggiorna(dt))) aggiornaVito(vito, regalo || seduto || lancio ? FERMO : input, mondo, dt, ev);   // (in sella la moto muove Vito)
  if (LIVELLO.sera) aggiornaSera(LIVELLO.sera.tappe, vito.y, dt);   // l'ora del livello 4: dall'altezza, mai indietro
  strada2.aggiorna(dt, { vito, ferisci, ev, tempo });
  for (const c of corse) c.aggiorna(dt, gCorsa);
  if (vito.aTerra) { const n = mondo.nastro(Math.floor(vito.x / T), Math.floor((vito.y + 1) / T)); if (n) muovi(mondo, vito, n * 55 * dt, 0); }   // il tapis porta
  // seduti in panchina davanti alla strada viene l'ora di punta: più traffico, e le moto che lo scartano
  for (const s of STRADE) { const meta = seduto && s.k === stanza && seduto.t > 1.2 ? 1 : 0; s.denso = (s.denso || 0) + Math.sign(meta - (s.denso || 0)) * Math.min(Math.abs(meta - (s.denso || 0)), dt / 4); }
  if (seduto) {                                              // seduto in panchina: si guarda finché non ci si alza
    seduto.t += dt; Object.assign(vito, { x: seduto.b.x, vx: 0, dir: seduto.b.dir || 1, invuln: Math.max(vito.invuln, 0.2) });
    if (seduto.t > 0.4 && (input.appena('su') || input.appena('salto') || input.appena('sinistra') || input.appena('destra'))) { seduto = null; input.consuma('salto'); }
    if (seduto && seduto.t > 1 && rnd() < dt * 2.5) particelle.push({ x: cam.x + rnd() * L, y: cam.y - 4, vx: -8 - rnd() * 10, vy: 12 + rnd() * 10, g: 0, vita: 8, col: rnd() < 0.7 ? '#ffd84a' : '#f0a020', d: 1 });   // i fiori del guayacán che cadono
  } else for (const b of panchine) {
    b.davanti = !guidato && vito.aTerra && Math.abs(vito.x - b.x) < 10 && Math.abs(vito.y - b.y) < 4;
    if (b.davanti && input.appena('su')) { seduto = { b, t: 0 }; b.davanti = false; vito.rotolaT = 0; vito.h = 17; vito.accovacciato = false; }
  }
  // il mazamorrero: Vito gli passa davanti (a terra) e lui gli porge un bicchiere: +1 alla vita massima, piena
  if (venditore && !venditore.dato && !regalo && !colloquio && vito.aTerra && Math.abs(vito.x - venditore.x) < 14 && Math.abs(vito.y - venditore.y) < 6) {
    venditore.dato = true;
    parla(venditore, [{ testo: D('EHI FIGLIOLO! UNA\nMAZAMORRITA?', 'QUIUBO MIJO! UNA\nMAZAMORRITA?') },
      { testo: D('CON LA PANELITA,\nCOSI PRENDE FORZA', 'CON PANELITA, PA QUE\nCOJA FUERZAS'), fa: () => { regalo = { t: 0, bevuto: false }; audio.suona('raccogli', 0.5, 0.9); } }, { testo: D('BUON VIAGGIO, FIGLIOLO!', 'BUEN VIAJE MIJO!') }]);
    return;
  }
  // la silletera (livello 4): la prima volta che Vito le arriva vicino, il colloquio e le alpargatas (il doppio salto)
  for (const p of personaggi) if (p.tipo === 'silletera' && !p.dato && !colloquio && vito.aTerra && Math.abs(vito.x - p.x) < 30 && Math.abs(vito.y - p.y) < 20) {
    parla(p, BATTUTE.silletera.dono.map((r) => ({ ...r, fa: r.fa && (() => daiAlpargatas(p, gp())) })), () => { nuovoOgg.alpargatas = 6; mostraScheda('alpargatas'); });
    return;
  }
  // il sarto: la prima volta che Vito gli arriva vicino si presenta; con le due arepas, la giacca (appena Vito tocca terra)
  for (const p of personaggi) if (p.tipo === 'sastre' && !colloquio && vito.aTerra) {
    const tasti = gp();
    if (p.pronto) {
      parla(p, BATTUTE.sastre.giacca.map((r) => ({ ...r, fa: r.fa && (() => daiGiacca(p, gp())) })), () => { nuovoOgg.giacca = 6; mostraScheda('giacca'); });
      return;
    }
    if (!p.salutato && !p.dato && Math.abs(vito.x - p.x) < 40 && Math.abs(vito.y - p.y) < 34) {
      p.salutato = true;
      parla(p, [...BATTUTE.sastre.saluto, ...(vito.trovati.arepa ? [] : [BATTUTE.sastre.senzaArepe])],
            () => { if (vito.trovati.arepa) nuovoOgg.arepa = 4; });   // le arepas che ha già: la loro casella lampeggia (si lanciano a lui)
      return;
    }
  }
  if (regalo) aggiornaRegalo(dt);

  if (vitaNuova > 0) vitaNuova -= dt;
  if (pensieri && !battuta && vito.aTerra && pensieri.detti < pensieri.testi.length && !personaggi.some((p) => p.voce)) {   // aspetta che gli altri abbiano finito di parlare
    // ogni pensiero ha il suo posto, e si dice solo dopo quelli prima (il secondo solo se si è già detto il primo)
    const k = pensieri.detti, q = pensieri.posti[k];
    if (Math.abs(vito.x - q.x) <= q.r && Math.abs(vito.y - q.y) <= 24) { battuta = { testo: pensieri.testi[k], t: 0, dopo: 0.6, dura: 4.5, pensiero: true }; pensieri.detti++; }
  }
  if (battuta) {                                              // finisce col tempo, se Vito si allontana, o se parla qualcun altro
    battuta.t += dt; if (battuta.x0 === undefined && battuta.t > battuta.dopo) battuta.x0 = vito.x;
    const altri = musicanti.some((c) => c.dice) || personaggi.some((p) => p.voce) || (venditore && Math.abs(vito.x - venditore.x) < 90 && Math.abs(vito.y - venditore.y) < 40);
    if (battuta.t > battuta.dopo + battuta.dura || (altri && !battuta.pensiero) || (battuta.x0 !== undefined && Math.abs(vito.x - battuta.x0) > (battuta.pensiero ? 140 : 80))) battuta = null;
  }
  for (const k in pronto) if (pronto[k] > 0) pronto[k] -= dt;
  aggiornaSegni(dt);      // il lampo della casella dell'oggetto appena ricaricato
  // le stanze: passare in un'altra, cadere sotto (si torna all'ultimo punto sicuro), essere rimessi altrove
  const s = stanzaDi(STANZE, vito.x, vito.y - 8);
  if (Math.hypot(vito.x - xPrima, vito.y - yPrima) > 40) rimettiCamera();
  else if (s >= 0 && s !== stanza && moto && moto.inSella) { stanza = s; tempoDellaStanza(); }   // in moto si passa e basta: la camera scorre
  else if (s >= 0 && s !== stanza) {
    stanza = s; passaggio = { t: 0, durata: 0.45, da: { x: cam.x, y: cam.y }, a: cam.mira(vito, mondo, STANZE[s]) }; tempoDellaStanza();
    if (pauli && STANZE[s].nome === 'gimnasio' && !circuito && !lancio) { pauli.voce = { testo: 'HOLIIIIIIII!', t: 1.8 }; pauli.posa = 'fa'; pauli.posaT = 0.9; pauli.zittoT = 2.5; }   // Pauli saluta chi entra
  }
  else if (s < 0 && vito.y - 8 >= STANZE[stanza].y1) { ferisci(vito, 1, ev, true); rimettiCamera(); }
  // caduto sull'asfalto di una strada: arriva un veicolo (da una parte a caso, fuori dallo schermo)
  const strada = STRADE.find((q) => q.k === stanza);
  if (strada && !strada.innocua && vito.y >= strada.y && !investito) {
    const verso = Math.random() < 0.5 ? 1 : -1;
    vito.y = strada.y; vito.vx = 0; vito.vy = 0; vito.tuffo = false; vito.azione = null;
    investito = { t: 0, y: strada.y, verso, giro: 0, colpito: false, veicolo: traffico.investi(strada, vito.x, verso, cam.x, L) };
    ev('atterra', { x: vito.x, y: vito.y, forza: 1 });
    return;
  }
  // caduto nel fiume (tra le sponde): splash, e si nuota
  const fiume = FIUMI.find((q) => q.k === stanza);
  if (!nelFiume && fiume && vito.y >= fiume.y + 2 && vito.x > fiume.sponde[0] && vito.x < fiume.sponde[1]) {
    Object.assign(vito, { tuffo: false, azione: null, dashT: 0, rotolaT: 0, h: 17, anim: 'caduta', frame: 0, feritoT: 0 });
    nelFiume = { t: 0, f: fiume, x: vito.x, cerchio: 0.25, bracciata: 0 }; vito.vx *= 0.3;
    ev('acqua', { x: vito.x, y: fiume.y });
    return;
  }
  const corpo = { x0: vito.x - 3, x1: vito.x + 3, y0: vito.y - vito.h, y1: vito.y };
  // i musicanti: arrivandoci si accendono le luci, diventano la ripresa e ridanno la vita (ogni volta che ci si ripassa)
  vito.alRiparo = false;
  for (const c of musicanti) {
    if (sovrapposti(corpo, { x0: c.x - 24, x1: c.x + 24, y0: c.y - 26, y1: c.y + 1 }) || (moto && moto.inSella && Math.abs(vito.x - c.x) < 24)) {   // (in moto: passandoci davanti, in qualsiasi corsia)
      if (!c.accesa) { c.accesa = true; c.dice = { testo: [D('EPA!', 'EPA!'), D('CHE SI DICE!', 'QUE MAS PUES!'), D('BENVENUTO!', 'BIENVENIDO!')][musicanti.indexOf(c) % 3], t: 2.2 }; ev('banda', c); }
      vito.partenza = { x: c.x, y: c.y }; if (!vito.ripresa || vito.ripresa.x !== c.x || vito.ripresa.y !== c.y) vito.ripresa = vito.sicuro = { x: c.x, y: c.y };
      if (vito.vita < vito.vitaMax) { vito.vita = vito.vitaMax; audio.suona('mangia', 0.3, 1.2); }
    }
    // al riparo: nella stessa stanza e alla loro altezza (non nella strada sotto un tetto coi musicanti)
    if (stanza === c.stanza && Math.abs(vito.x - c.x) < RIPARO.x && vito.y > c.y - RIPARO.y && vito.y <= c.y + 8) vito.alRiparo = true;
    if (c.dice && (c.dice.t -= dt) <= 0) c.dice = null;
  }
  // i personaggi nascosti; vicino alla gente gli uccelli lasciano stare Vito
  const g = gp();
  for (const p of personaggi) {
    aggiornaPersonaggio(p, g, dt);
    if (p.tipo !== 'perro' && Math.abs(vito.x - p.x) < 70 && Math.abs(vito.y - p.y) < 30) vito.alRiparo = true;
  }
  if (pauli) aggiornaPauli(dt);
  aggiornaDoni(dt);
  // GoGoldBar nascoste: 1000 l'una, una volta sola per account; poi resta il fantasma
  for (const g of lingotti) {
    const sopra = sovrapposti(corpo, { x0: g.x - 5, x1: g.x + 5, y0: g.y - 9, y1: g.y });
    if (g.allontanati && !sopra) g.allontanati = false;            // (non salvata: si riprova solo dopo essersene allontanati)
    if (g.fantasma || g.nascosto || g.allontanati || !sopra) continue;
    g.fantasma = true; ev('lingotto', g);
    // errore vero (offline, o le regole del database non ancora aggiornate): la si può riprendere, ma solo tornandoci sopra
    // (restando lì si riproverebbe a ogni giro di rete; quella regalata dall'abuela smette di seguire Vito e resta dov'è)
    if (conAccount() && GGB.tesoro) GGB.tesoro(g.id, VALORE_LINGOTTO).then((nuovo) => avvisa(nuovo ? `+${VALORE_LINGOTTO} GOGOLDBAR` : tr('GIA TROVATA', 'YA ENCONTRADA')),
      () => { g.fantasma = false; g.allontanati = true; g.volo = null; avvisa(tr('NON SALVATA: RIPROVA', 'NO GUARDADA: OTRA VEZ')); });
    else { segnaOspite(g.id); avvisa(`+${VALORE_LINGOTTO} GOGOLDBAR`, 2); avvisa(tr('ACCEDI A GOGOBAR PER INCASSARLE', 'ENTRA EN GOGOBAR PARA COBRARLAS'), 4); }
  }
  // davanti a una porta aperta: ↑ e si esce dalla porta
  for (const p of porte) {
    p.davanti = !guidato && p.a && p.apertura > 0.8 && Math.abs(vito.x - p.x) < 10 && Math.abs(vito.y - p.y) < 4 && vito.aTerra;
    if (p.davanti && input.appena('su')) {
      dissolvi(() => { Object.assign(vito, { x: p.a.x, y: p.a.y, vx: 0, vy: 0 }); vito.sicuro = { x: p.a.x, y: p.a.y }; rimettiCamera(); });
      audio.suona('passo', 0.4);
    }
  }
  // le uscite verso il livello di prima: davanti, a terra, ↑ (non mentre Vito lo porta un meccanismo: la GN che arriva)
  for (const u of usciteLivello) {
    u.davanti = !guidato && vito.aTerra && Math.abs(vito.x - u.x) < 8 && Math.abs(vito.y - u.y) < 4;
    if (u.davanti && input.appena('su')) { audio.suona('passo', 0.4); cambiaLivello(u.livello); }
  }
  // un livello col "prossimo" (il prologo): all'arrivo si passa al livello dopo, senza riepilogo
  if (LIVELLO.prossimo && !LIVELLO.riepilogo) {
    for (const a of arrivi) if (sovrapposti(corpo, { x0: a.x - 8, x1: a.x + 8, y0: a.y - 40, y1: a.y })) {
      cambiaLivello(LIVELLO.prossimo);
    }
  }
  // arrivo
  for (const a of arrivi) if (!finito && !(LIVELLO.prossimo && !LIVELLO.riepilogo) && (sovrapposti(corpo, { x0: a.x - 8, x1: a.x + 8, y0: a.y - 40, y1: a.y }) || (moto && moto.inSella && xPrima < a.x && vito.x >= a.x))) {   // (in moto: passandoci, anche in aria)
    finito = { t: 0, tempo: tempoGioco, lingotti: lingotti.filter((g) => g.fantasma).length, totale: lingotti.length,
               canne: musicanti.filter((c) => c.accesa).length, totaleCanne: musicanti.length, cadute };
    ev('arrivo', a);
    if (LIVELLO.scenaFinale === 'decollo') { salvaCorsa(); avviaDecollo(); }      // il livello 4: l'aeroporto, l'aereo, Roma; poi il riepilogo
  }
  // muri finti: diventano trasparenti quando Vito ci entra
  if (finti.tela) for (const z of finti.zone) {
    const dentro = vito.x + 3 > z.x0 && vito.x - 3 < z.x1 && vito.y > z.y0 && vito.y - vito.h < z.y1;
    z.alfa += ((dentro ? 0.2 : 1) - z.alfa) * Math.min(1, dt * 10);
  }
  // uccelli: volano coi loro giri; toccarli fa male (le palomas posate invece volano via)
  for (const u of uccelli) {
    aggiornaUccello(u, dt, mondo, vito, arepas, ev);
    if (vito.alRiparo || !sovrapposti(corpo, corpoUccello(u))) continue;     // vicino ai musicanti non fanno male
    if (u.stato === 'becca' || u.stato === 'mangia') { spaventa(u, vito.x); audio.suona('lancio', 0.3, 1.3); }
    else if (!uccelloInnocuo(u)) ferisci(vito, 1, ev, false, u.x);
  }
  // loquitos: si muovono, fanno male a toccarli (se non mangiano o non sono storditi)
  for (const q of loquitos) {
    aggiornaLoquito(q, mondo, vito, arepas, dt, ev);
    if (!innocuo(q) && sovrapposti(corpo, corpoLoquito(q))) ferisci(vito, 1, ev, false, q.x);
  }
  for (const m of manichini) aggiornaManichino(m, dt);

  // tuffo sulle teste dei manichini: rimbalzo
  const piedi = areaTuffo(vito);
  if (piedi) for (const m of manichini) if (sovrapposti(piedi, testaManichino(m))) {
    rimbalza(vito, ev, input.tenuto('salto')); spingiManichino(m, 0.6, vito.dir || 1); fermo = 0.04; break;
  }
  // ...e su quelle dei loquitos: rimbalzo, e il loquito resta stordito (niente botte: barcolla e basta)
  if (areaTuffo(vito)) for (const q of loquitos) if (q.stato !== 'stordito' && sovrapposti(areaTuffo(vito), testaLoquito(q))) {
    rimbalza(vito, ev, input.tenuto('salto')); stordisci(q); fermo = 0.04; break;
  }
  // arepas lanciate: volano ad arco, si fermano per terra (lì distraggono), urtano i manichini
  for (const p of arepas) {
    p.vita -= dt;
    if (p.ferma) continue;
    p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.giro += dt * 14;
    const t = mondo.tipo(Math.floor(p.x / T), Math.floor((p.y + 1) / T));
    if ((t === 1 || t === 2) && p.vy > 0) { p.y = Math.floor((p.y + 1) / T) * T - 1; p.ferma = true; audio.suona('mangia', 0.25, 1.3); polvere(p.x, p.y + 3, 3, 0.5, ['#e2bb66', '#c49442']); }
    else if (mondo.tipo(Math.floor(p.x / T), Math.floor(p.y / T)) === 1) { p.vx *= -0.3; }
    for (const m of manichini) if (!p.ferma && p.urtato !== m && sovrapposti({ x0: p.x - 2, x1: p.x + 2, y0: p.y - 1, y1: p.y + 1 }, corpoManichino(m))) {
      p.urtato = m;                                           // ogni manichino si urta una volta sola, poi l'arepa cade
      spingiManichino(m, 0.5, Math.sign(p.vx) || 1); p.vx *= -0.2; p.vy = -20; audio.suona('rimbalzo', 0.3, 1.4);
    }
  }
  // le arepas al sarto: al volo (sul corpo) o da terra lì accanto, le prende lui
  for (const p of arepas) for (const q of personaggi) if (q.tipo === 'sastre' && !q.dato && p.vita > 0
    && (sovrapposti({ x0: p.x - 3, x1: p.x + 3, y0: p.y - 3, y1: p.y + 2 }, { x0: q.x - 7, x1: q.x + 7, y0: q.y - 22, y1: q.y }) || (p.ferma && Math.abs(p.x - q.x) < 14 && Math.abs(p.y - q.y) < 10))) {
    if (riceviArepa(q, gp())) p.vita = 0;
  }
  for (let i = arepas.length - 1; i >= 0; i--) if (arepas[i].vita <= 0) arepas.splice(i, 1);
  lampoFlash -= dt; flashSchermo -= dt;
  // raccogliere: arepas e telefono in tasca, buñuelos e mazamorra ridanno vita
  const corpoVito = { x0: vito.x - 4, x1: vito.x + 4, y0: vito.y - vito.h, y1: vito.y };
  for (const o of raccogli) {
    if (o.presoT > 0) { o.presoT -= dt; continue; }
    if (!sovrapposti(corpoVito, { x0: o.x - 3, x1: o.x + 3, y0: o.y - 7, y1: o.y })) continue;
    if (o.tipo === 'arepa' || o.tipo === 'telefono') {          // trovato: da ora si usa, con la ricarica; ritrovarlo lo ricarica subito
      const ogg = o.tipo === 'arepa' ? 'arepa' : 'flash';
      if (!vito.trovati[ogg]) { nuovoOgg[ogg] = 5; mostraScheda(ogg); }   // la prima volta la scheda; la casella nuova lampeggia col suo tasto
      vito.trovati[ogg] = true; vito.attesa[ogg] = 0; pronto[ogg] = 0.4;
      if (o.tipo === 'telefono') o.presoT = Infinity;            // il telefono è uno solo
    } else {
      if (vito.vita >= vito.vitaMax) continue;
      const prima = vito.vita; vito.vita = Math.min(vito.vitaMax, vito.vita + (o.tipo === 'mazamorra' ? 2 : 1)); audio.suona('mangia', 0.5); fluttua(vito.vita - prima);
    }
    if (o.presoT !== Infinity) o.presoT = 8;
    audio.suona('raccogli', 0.5, 1.2); scintille(o.x, o.y - 4, 8, 0, ['#fff7e0', '#ffe066', '#ffffff']);
  }
  // passi
  if (vito.anim === 'corsa' && vito.aTerra) {
    if ((vito.frame === 1 || vito.frame === 5) && vito.frame !== passoPrima) { audio.suona('passo', 0.18); if (rnd() < 0.5) polvere(vito.x - vito.dir * 2, vito.y, 1, 0.4); }
    passoPrima = vito.frame;
  } else passoPrima = -1;

  aggiornaParticelle(dt);
  seguiCamera(dt);
  pioggia.aggiorna(dt, meteo, cam, mondo);
}

/* ── disegno ── */
function disegnaSprite(img, ox, piedi, x, y, dir, v) {
  const sx = Math.round(x - v.x), sy = Math.round(y - v.y - piedi);
  if (dir >= 0) ctx.drawImage(img, sx - ox, sy);
  else { ctx.save(); ctx.translate(sx, 0); ctx.scale(-1, 1); ctx.drawImage(img, -ox, sy); ctx.restore(); }
}

/* i musicanti: le luci di Natale appese tra due pali sopra di loro (spente finché Vito non arriva, poi lampeggiano
   a tempo), e i tre che suonano muovendosi sul battito della loro musica */
const LUCINE = ['#ff4a4a', '#5ad25a', '#ffd84a', '#5aa8ff', '#ff8ad8'];
function disegnaMusicanti(c, v) {
  const x = Math.round(c.x - v.x), y = Math.round(c.y - v.y);
  if (x < -60 || x > L + 60 || y < -20 || y > A + 60) return;
  // un passo a ogni ottavo; la salsa (veloce) ogni quarto, se no le pose cambiano 6 volte al secondo
  const battito = musica.battito(c.voce), passo = Math.floor(battito / (c.stile === 'salsa' ? 2 : 1));
  ctx.fillStyle = '#3a3040'; ctx.fillRect(x - 27, y - 38, 1, 38); ctx.fillRect(x + 26, y - 38, 1, 38);   // i pali
  for (let i = -26; i <= 26; i++) {                                         // il filo che pende, con le lampadine ogni 4 px
    const yy = y - 37 + Math.round(Math.sin((i + 26) / 52 * Math.PI) * 4);
    ctx.fillStyle = '#2a2430'; ctx.fillRect(x + i, yy, 1, 1);
    if ((i + 26) % 4 === 2) {
      const k = Math.floor((i + 26) / 4), col = LUCINE[k % LUCINE.length], acceso = c.accesa && (k + passo) % 3 !== 0;
      ctx.fillStyle = acceso ? col : '#4a4450'; ctx.fillRect(x + i, yy + 1, 1, 2);
      if (acceso) { ctx.fillStyle = col + '55'; ctx.fillRect(x + i - 1, yy, 3, 4); }
    }
  }
  for (const m of BANDE[c.stile]) {
    const img = m.frame[(((passo + (m.dx > 0 ? 1 : 0)) % 2) + 2) % 2];
    ctx.drawImage(img, x + m.dx - 16, y - 30);
  }
  if (c.dice) nuvoletta(c.dice.testo, x - 15, y - 40);
}
/* il nuoto nel río Medellín: l'impeto lo manda sotto, poi galleggia; ←→ nuota (la corrente porta piano verso la banchina),
   il salto lo tira fuori dall'acqua con un saltello: accanto alla banchina ci si sale (lì suonano i musicanti) */
function nuota(dt) {
  const n = nelFiume, f = n.f; n.t += dt;
  const affonda = n.t < 0.35 ? Math.sin(n.t / 0.35 * Math.PI) * 6 : 0;
  const galla = n.t < 0.35 ? 0 : Math.sin((n.t - 0.35) * 5) * 1.4;
  const asse = n.t < 0.35 ? 0 : input.asse();
  vito.vx += (asse * 52 + f.verso * 14 - vito.vx) * Math.min(1, dt * 4);
  vito.x = Math.max(f.sponde[0] + 6, Math.min(f.sponde[1] - 6, vito.x + vito.vx * dt));
  vito.y = f.y + 10 + affonda + galla; vito.vy = 0; vito.aTerra = false; vito.sulMuro = false; vito.dashT = 0; vito.tuffo = false; vito.azione = null;
  if (asse) vito.dir = asse;
  n.x = vito.x; n.bracciata += dt * (asse ? 7 : 2.5);
  vito.anim = 'caduta'; vito.frame = 0;
  if ((n.cerchio -= dt) <= 0) {                                  // le goccioline delle bracciate
    n.cerchio = asse ? 0.14 : 0.3;
    for (const s of [-1, 1]) particelle.push({ x: vito.x + s * 5, y: f.y - 1, vx: s * (14 + rnd() * 10) + vito.vx * 0.4, vy: -30 - rnd() * 25, g: 300, vita: 0.4, col: '#e2e8dc', d: 1, fondo: f.y });
  }
  if (n.t > 0.35 && input.appena('salto')) {                     // fuori dall'acqua
    input.consuma('salto'); nelFiume = null;
    Object.assign(vito, { y: f.y - 1, vy: -PARAMETRI.salto * 1.02, aTerra: false, tagliato: false, coyote: 0, dashAria: true, inAriaT: 0 });
    ev('acqua', { x: vito.x, y: f.y, piccolo: true });
  }
}
/* l'arcobaleno nella stanza dove smette di piovere (LIVELLO.arcobaleno): esce piano col sereno, a pixel, dietro a tutto */
let arco = 0;
function disegnaArcobaleno() {
  const qui = LIVELLO.arcobaleno && STANZE[stanza].nome === LIVELLO.arcobaleno;
  arco += ((qui ? Math.max(0, 1 - meteo.scure * 2) : 0) - arco) * 0.01;
  if (arco < 0.02) return;
  const r = STANZE[stanza], cx = Math.round(L * 0.6 - (cam.x - r.x0) * 0.15), cy = A + 30;   // si sposta poco: è lontano
  const COLORI = ['#ff4a4a', '#ff9a3a', '#ffe04a', '#5ad85a', '#4aa8ff', '#5a5aff', '#a85aff'];
  ctx.save(); ctx.globalAlpha = arco * 0.42;
  COLORI.forEach((col, k) => {
    const raggio = 150 - k * 3; ctx.fillStyle = col;
    for (let a = Math.PI * 1.08; a < Math.PI * 1.92; a += 1 / raggio) ctx.fillRect(Math.round(cx + Math.cos(a) * raggio), Math.round(cy + Math.sin(a) * raggio), 2, 3);
  });
  ctx.restore();
}
/* la mazamorra: il bicchiere passa dalla mano del venditore a Vito, e a 0,75 s la vita massima sale di 1 */
/* le GoGoldBar regalate (utente, 2026-12-03: quella più in vista del ponte del livello 2 la tiene l'abuela in cima al
   palazzo alto): toccata lei, dopo il suo regalo di sempre (le arepas o il buñuelo, e la sua battuta), dice la sua e la
   GoGoldBar le vola dalle mani a Vito; arrivata, la si prende come le altre (una volta per account) */
function aggiornaDoni(dt) {
  for (const g of lingotti) {
    if (!g.dono || g.fantasma) continue;
    const p = g.dono;
    if (g.volo) {                                                  // in volo: un arco dalle mani di lei a Vito, che può muoversi
      g.volo.t += dt;
      const k = Math.min(1, g.volo.t / 0.7), e = k * k * (3 - 2 * k);
      g.x = g.volo.x + (vito.x - g.volo.x) * e; g.y = g.volo.y + (vito.y - 4 - g.volo.y) * e - Math.sin(k * Math.PI) * 16;
      if (k >= 1) { g.x = vito.x; g.y = vito.y - 4; }            // (arrivata: la prende il controllo qui sotto)
      continue;
    }
    if (!g.chiesto && Math.abs(vito.x - p.x) < 16 && Math.abs(vito.y - p.y) < 10) g.chiesto = true;
    if (g.nascosto && g.chiesto && !p.voce && !scheda && !colloquio && Math.abs(vito.x - p.x) < 90 && Math.abs(vito.y - p.y) < 40) {   // (Vito ancora lì; e una volta sola: data, resta data anche se non si salva)
      p.voce = { testo: BATTUTE[p.tipo].oro, t: 3.2 }; p.zittoT = 5; p.fa = 1.2;
      g.nascosto = false; g.volo = { t: 0, x: g.x, y: g.y };
      audio.suona('raccogli', 0.45, 1.25); scintille(g.x, g.y - 4, 10, 0, ['#fff1a0', '#e8b830', '#ffffff']);
    }
  }
}
function aggiornaRegalo(dt) {
  regalo.t += dt; vito.vx = 0; vito.invuln = Math.max(vito.invuln, 0.3);
  if (!regalo.bevuto && regalo.t > 0.75) {
    regalo.bevuto = true; vito.vitaMax += 1; vito.vita = vito.vitaMax; vitaNuova = 1.6;
    audio.suona('mangia', 0.6); fluttua(1);
    scintille(vito.x, vito.y - 14, 12, 0, ['#fff7e0', '#ffe066', '#ffffff']);
  }
  if (regalo.t > 1.5) regalo = null;
}
/* comincia un colloquio che non si salta: Vito si ferma e si gira verso chi parla */
function parla(chi, righe, fine = null) {
  if (stanzaDi(STANZE, vito.x, vito.y - 8) !== stanza) rimettiCamera();   // (la stanza giusta per la camera, anche se ci si arriva di colpo)
  colloquio = { chi, righe, k: 0, t: 0, tot: 0, fine };
  Object.assign(vito, { vx: 0, rotolaT: 0, h: 17, accovacciato: false, dashT: 0, tuffo: false, azione: null, atterraT: 0 });
  vito.dir = Math.sign(chi.x - vito.x) || vito.dir;
  chi.voce = null; if (battuta && !battuta.pensiero) battuta = null;
  rigaColloquio();
}
function rigaColloquio() {
  const c = colloquio, r = c.righe[c.k];
  if (r.testo) c.chi.fa = Math.max(c.chi.fa || 0, 0.7);
  audio.suona('passo', 0.25, r.vito ? 1.1 : 0.8);
  if (r.fa) r.fa();
}
/* i segni dell'HUD e sopra Vito (la casella nuova, le foto, il +1, i rombi riempiti): corrono anche mentre si parla */
function aggiornaSegni(dt) {
  for (const k in nuovoOgg) if (nuovoOgg[k] > 0) nuovoOgg[k] -= dt;
  if (fotoPulse > 0) fotoPulse -= dt;
  for (let i = fluttuanti.length - 1; i >= 0; i--) if ((fluttuanti[i].t += dt) > 1.4) fluttuanti.splice(i, 1);
  if (ricarica && (ricarica.t -= dt) <= 0) ricarica = null;
}
function aggiornaColloquio(dt) {
  aggiornaSegni(dt);
  const c = colloquio; c.t += dt; c.tot += dt;
  if (c.chi.fa > 0) c.chi.fa -= dt;
  if (regalo) aggiornaRegalo(dt);
  vito.invuln = Math.max(vito.invuln, 0.6); scegliAnimazione(vito, dt);   // fermo, e respira (non resta a metà passo)
  if (c.t > 0.45 && (input.appena('salto') || input.appena('su') || input.appena('tocco'))) {
    input.consuma('salto'); c.k++; c.t = 0;
    if (c.k >= c.righe.length) { colloquio = null; if (c.fine) c.fine(); return; }
    rigaColloquio();
  }
}
/* la scheda dell'oggetto nuovo: il velo, il pannello, l'oggetto grande, il nome, il tasto col suo nome, cosa fa */
function disegnaScheda() {
  const s = SCHEDE[scheda.k], k = Math.min(1, scheda.t / 0.25), e = k * k * (3 - 2 * k);
  ctx.fillStyle = `rgba(8,5,16,${(0.6 * e).toFixed(2)})`; ctx.fillRect(0, 0, L, A);
  const W = 176, H = 96, x0 = Math.round(L / 2 - W / 2), y0 = Math.round(A / 2 - H / 2 + (1 - e) * 12);
  ctx.globalAlpha = e;
  ctx.fillStyle = '#1b1426'; ctx.fillRect(x0 - 2, y0 - 2, W + 4, H + 4);
  ctx.fillStyle = '#2e2840'; ctx.fillRect(x0, y0, W, H); ctx.fillStyle = '#4a4262'; ctx.fillRect(x0, y0, W, 1); ctx.fillRect(x0, y0, 1, H);
  ctx.fillStyle = '#e4b33c'; ctx.fillRect(x0 + 4, y0 + 15, W - 8, 1);
  const titolo = tr('OGGETTO NUOVO', 'OBJETO NUEVO'); scrivi(ctx, titolo, Math.round(L / 2 - titolo.length * 2), y0 + 5, '#e4b33c');
  // l'oggetto, tre volte più grande, su un tondo di luce
  const img = s.img(), S3 = 3, iw = img.width * S3, ih = img.height * S3, cx = x0 + 28, cy = y0 + 42;
  ctx.fillStyle = 'rgba(255,236,160,0.18)'; ctx.fillRect(cx - 18, cy - 14, 36, 28); ctx.fillRect(cx - 14, cy - 18, 28, 36);
  ctx.imageSmoothingEnabled = false; ctx.drawImage(img, Math.round(cx - iw / 2), Math.round(cy - ih / 2 + Math.sin(tempo * 3) * 1.5), iw, ih);
  // il nome, il tasto e l'azione
  const tx = x0 + 56; testoGrande(s.nome(), tx + s.nome().length * 4, y0 + 22, '#fff2c0', 2);
  const t = s.tasto(), kw = t.length * 4 + 3, ky = y0 + 37;
  ctx.fillStyle = '#1b1426'; ctx.fillRect(tx, ky, kw, 9); ctx.fillStyle = '#ffe066'; ctx.fillRect(tx + 1, ky, kw - 2, 7); ctx.fillStyle = '#fff6c0'; ctx.fillRect(tx + 1, ky, kw - 2, 1);
  ctx.fillStyle = '#b08a20'; ctx.fillRect(tx + 1, ky + 7, kw - 2, 1); scrivi(ctx, t, tx + 2, ky + 1, '#1b1426');
  scrivi(ctx, s.azione(), tx + kw + 5, ky + 1, '#7cff3a');
  // cosa fa
  s.testo().split('\n').forEach((r, i) => scrivi(ctx, r, x0 + 8, y0 + 56 + i * 8, '#f4efe2'));
  if (scheda.t > 0.5 && Math.floor(tempo * 2.5) % 2 === 0) { const ok = input.padUsato ? 'A: OK' : tr('SPAZIO: OK', 'ESPACIO: OK'); scrivi(ctx, ok, x0 + W - ok.length * 4 - 5, y0 + H - 9, '#b9b2cc'); }
  ctx.globalAlpha = 1;
}
/* quel che i personaggi sanno del gioco (entita/personaggi.js) */
function gp() {
  return { vito, mondo, uccelli, avvisa, fluttua, nuovo: (k, s = 5) => { nuovoOgg[k] = s; }, scopri: (k) => { nuovoOgg[k] = 5; mostraScheda(k); }, stanzaDi, STANZE, tastoArepa: input.padUsato ? 'X' : 'Q', tastoDash: input.padUsato ? 'B' : 'SHIFT', zitti: !!(battuta && battuta.pensiero),
           batido: !!vito.trovati.batido, giacca: () => cuociVito(!!LIVELLO.giacca),
           suona: (n) => (n === 'abbaia' ? audio.abbaia(0.6) : n === 'gol' ? null : audio.suona(n, 0.5)) };
}
function aggiornaPauli(dt) {
  const P = LIVELLO.pauli || {}, c = P.circuito;
  if (vito.giroLancio > 0) vito.giroLancio -= dt;
  if (pauli.posaT > 0 && (pauli.posaT -= dt) <= 0) pauli.posa = null;
  pauli.davanti = !guidato && !lancio && !circuito && vito.aTerra && Math.abs(vito.x - pauli.x) < 16 && Math.abs(vito.y - pauli.y) < 6;
  if (pauli.davanti && input.appena('su')) {
    lancio = { t: 0 }; pauli.posa = 'solleva'; pauli.posaT = 0; pauli.davanti = false; pauli.voce = { testo: D('SU, FIGLIOLO!', 'ARRIBA MIJO!'), t: 1.1 };
    audio.suona('raccogli', 0.5, 0.6);
  }
  if (lancio) {                                    // sopra la testa, sdraiato sui pugni; poi su, dritto nel lucernario
    lancio.t += dt;
    Object.assign(vito, { x: pauli.x + FRAME_PAULI.mani.dx, y: pauli.y + FRAME_PAULI.mani.dy + 2, vx: 0, vy: 0, aTerra: false, dashT: 0, rotolaT: 0, h: 17,
                          tuffo: false, sulMuro: false, azione: null, invuln: Math.max(vito.invuln, 0.3) });
    if (lancio.t > 0.9) {
      lancio = null; pauli.posa = 'lancia'; pauli.posaT = 0.7;
      Object.assign(vito, { x: P.lucernario ?? pauli.x, vy: -(P.spinta || 575), tagliato: true, dashAria: true, coyote: 0, giroLancio: 0.6, inAriaT: 0 });
      input.consuma('salto');                      // un salto premuto mentre lei lo teneva non diventa un tuffo
      audio.suona('salto', 0.7, 0.75); scintille(vito.x, vito.y, 10, 0, ['#7cff3a', '#ffffff', '#3a8a1a']);
    }
  }
  if (!c || vito.trovati.batido) { circuito = null; tornaPauli(dt); return; }   // (anche dopo che Vito l'ha battuta torna al suo posto)
  // la gara: ↑ sul tappetino; Pauli salta al tappetino, il conto alla rovescia, poi tutti e due il giro
  const su = (q, r) => Math.abs(vito.x - q.x) < r && Math.abs(vito.y - q.y) < 8;
  c.davanti = !guidato && !circuito && !lancio && vito.aTerra && su(c.inizio, 8);   // sul tappetino: ↑ per cominciare (passarci sopra non conta)
  if (c.davanti && input.appena('su')) {
    circuito = { via: -2, k: 0, pk: 0, pt: 0, da: { x: pauli.x, y: pauli.y } }; c.davanti = false;
    pauli.voce = { testo: D('SCOMMETTO CHE NON MI BATTI!', 'A QUE NO ME GANA FLACO!'), t: 1.8 }; pauli.posa = 'fa'; pauli.posaT = 2; audio.suona('raccogli', 0.5, 1.2);
  }
  if (campana.t > 0) campana.t -= dt;
  if (!circuito) { tornaPauli(dt); return; }
  const g = circuito; g.via += dt;
  if (g.via < 0) {                                 // il conto alla rovescia: Pauli salta al tappetino
    const k = Math.min(1, (g.via + 2) / 0.9);
    pauli.x = g.da.x + (c.inizio.x + 14 - g.da.x) * k; pauli.y = g.da.y + (c.inizio.y - g.da.y) * k - Math.sin(k * Math.PI) * 30;
    const n = Math.ceil(-g.via * 1.5); if (n !== g.n) { g.n = n; audio.suona('raccogli', 0.35, 0.9 + (3 - n) * 0.15); }
    return;
  }
  if (!g.partiti) { g.partiti = true; audio.suona('raccogli', 0.6, 1.6); pauli.voce = { testo: 'YA!', t: 0.8 }; g.pda = { x: pauli.x, y: pauli.y }; }
  // Pauli: il suo giro, un pezzo alla volta (di corsa per terra o a salti ad arco)
  const giro = c.giro;
  if (g.pk < giro.length) {
    const [tx, ty, dur, arco = 0, cosa] = giro[g.pk];
    g.pt += dt; const k = Math.min(1, g.pt / dur);
    pauli.x = g.pda.x + (tx - g.pda.x) * k; pauli.y = g.pda.y + (ty - g.pda.y) * k - Math.sin(k * Math.PI) * arco;
    pauli.posa = arco > 20 ? 'lancia' : null;
    if (cosa === 'campana' && k > 0.5 && !g.suonata) { g.suonata = true; suonaCampana(); }
    if (k >= 1) { g.pk++; g.pt = 0; g.pda = { x: tx, y: ty }; g.suonata = false; }
  }
  // Vito: le tappe in ordine (la campana si suona toccandola)
  const q = c.tappe[g.k];
  const presa = q && (q.campana ? Math.abs(vito.x - c.campana.x) < 7 && vito.y - 17 < c.campana.y + 2 && vito.y > c.campana.y - 8 : su(q, 9));
  if (presa) {
    g.k++; if (q.campana) suonaCampana(); else audio.suona('raccogli', 0.45, 1 + g.k * 0.12);
    scintille(vito.x, vito.y - 10, 8, 0, ['#7cff3a', '#ffffff', '#3a8a1a']);
  }
  if (g.k >= c.tappe.length) {                     // arrivato prima di lei: il frullato
    circuito = null; vito.trovati.batido = true; vito.vitaMax += 1; vito.vita = vito.vitaMax; vitaNuova = 1.6;
    pauli.voce = { testo: D('NON CI CREDO! ECCO\nIL TUO BATIDO, SECCO', 'NO PUEDE SER! TOME\nSU BATIDO FLACO'), t: 2.6 }; pauli.posa = 'fa'; pauli.posaT = 1.4; pauli.zittoT = 4;
    fluttua(1); audio.suona('mangia', 0.6);
    scintille(vito.x, vito.y - 14, 14, 0, ['#7cff3a', '#ffffff', '#c8ffa0']);
  } else if (g.pk >= giro.length || STANZE[stanza].nome !== 'gimnasio') {   // ha vinto lei (o Vito è uscito)
    circuito = null; pauli.voce = { testo: D('HO VINTO! RIPROVA, SECCO', 'GANE! OTRA VEZ FLACO'), t: 2 }; pauli.posa = 'lancia'; pauli.posaT = 1; pauli.zittoT = 3;
  }
}
/* la campana del pugilato appesa al soffitto: dong, e oscilla */
const campana = { t: 0 };
function suonaCampana() { campana.t = 1.2; audio.suona('raccogli', 0.7, 2.2); audio.suona('pesante', 0.3, 2); cam.trema(1, 0.12); }
/* finita la gara Pauli torna al suo posto, sotto il patio de luz (un salto) */
function tornaPauli(dt) {
  const casa = LIVELLO.personaggi.find((p) => p.tipo === 'pauli');
  if (!casa || (pauli.x === casa.x && pauli.y === casa.y)) return;
  pauli.torno = pauli.torno || { t: 0, da: { x: pauli.x, y: pauli.y } }; pauli.torno.t += dt;
  const k = Math.min(1, pauli.torno.t / 0.9);
  pauli.x = pauli.torno.da.x + (casa.x - pauli.torno.da.x) * k; pauli.y = pauli.torno.da.y + (casa.y - pauli.torno.da.y) * k - Math.sin(k * Math.PI) * 24;
  if (k >= 1) { pauli.x = casa.x; pauli.y = casa.y; pauli.torno = null; }
}
/* il circuito di Pauli: il tappetino di partenza e, mentre si corre, le tappe (quella che viene pulsa) */
function disegnaCircuito(v) {
  const c = LIVELLO.pauli && LIVELLO.pauli.circuito;
  if (!c) return;
  const sx = (q) => Math.round(q.x - v.x), sy = (q) => Math.round(q.y - v.y);
  // la campana del pugilato, appesa con la catenella; suonata oscilla
  const bx = sx(c.campana), by = sy(c.campana), osc = Math.round(Math.sin(campana.t * 18) * campana.t * 2);
  ctx.fillStyle = '#6a707c'; ctx.fillRect(bx, by - 8, 1, 3);
  ctx.fillStyle = '#1b1426'; ctx.fillRect(bx - 4 + osc, by - 5, 9, 7); ctx.fillStyle = '#d8a030'; ctx.fillRect(bx - 3 + osc, by - 4, 7, 5); ctx.fillStyle = '#f8d878'; ctx.fillRect(bx - 2 + osc, by - 4, 2, 3);
  ctx.fillStyle = '#8a5a18'; ctx.fillRect(bx - 1 + osc, by + 1, 3, 1);
  if (vito.trovati.batido) return;
  const acceso = circuito || Math.floor(tempo * 2) % 2 === 0;
  ctx.fillStyle = '#1b1426'; ctx.fillRect(sx(c.inizio) - 9, sy(c.inizio) - 2, 18, 3);
  ctx.fillStyle = acceso ? '#7cff3a' : '#3a8a1a'; ctx.fillRect(sx(c.inizio) - 8, sy(c.inizio) - 2, 16, 2);
  if (!circuito) { const g = tr('GARA CON PAULI', 'CARRERA CON PAULI'), gx = Math.round(sx(c.inizio) - g.length * 2); scrivi(ctx, g, gx + 1, sy(c.inizio) - 35, '#1b1426'); scrivi(ctx, g, gx, sy(c.inizio) - 36, acceso ? '#7cff3a' : '#3a8a1a'); return; }
  if (circuito.via < 0) { const n = String(Math.ceil(-circuito.via * 1.5)); testoGrande(n, L / 2, 60, '#7cff3a', 2); return; }
  // la prossima tappa di Vito: l'anello che pulsa (la campana: l'anello attorno a lei)
  const q = c.tappe[circuito.k];
  if (q) {
    const p = q.campana ? c.campana : q, x = sx(p), y = q.campana ? sy(p) - 2 : sy(p) - 12, r = 6 + Math.round(Math.sin(tempo * 10));
    ctx.fillStyle = '#7cff3a'; for (let a = 0; a < 16; a++) ctx.fillRect(Math.round(x + Math.cos(a / 16 * Math.PI * 2) * r), Math.round(y + Math.sin(a / 16 * Math.PI * 2) * r), 1, 1);
  }
}
/* i personaggi nascosti: il tintero e l'abuela (coi gerani sul balconcino), il cane (dorme; svegliato, scodinzola e abbaia) */
function disegnaPersonaggio(p, v) {
  const x = Math.round(p.x - v.x), y = Math.round(p.y - v.y);
  if (x < -40 || x > L + 40 || y < -40 || y > A + 40) return;
  if (p.tipo === 'perro') {
    const S = SPRITE_PERRO, d = p.dir >= 0 ? 1 : -1;
    const img = p.stato === 'dorme' ? S.dorme[d] : p.abbaiaT > 0 ? S.abbaia[d] : S.seduto[Math.floor(p.anim) % 2][d];
    ctx.drawImage(img, x - Math.round(img.width / 2), y - img.height + 1);
    if (p.stato === 'dorme') { const k = (tempo * 0.7) % 1; scrivi(ctx, 'Z', x + 4 + Math.round(k * 4), y - 10 - Math.round(k * 8), `rgba(220,220,240,${1 - k})`); }
    if (p.voce) nuvoletta(p.voce.testo, x, y - 12);
    return;
  }
  const S = SPRITE_PERSONAGGI[p.tipo], img = p.fa > 0 ? S.fa : S.fermo[Math.floor(tempo * 1.5) % 2];
  if (p.tipo === 'abuela') for (const k of [-14, 8, 12]) {                  // i vasi di gerani sulla ringhiera
    ctx.fillStyle = '#b0522e'; ctx.fillRect(x + k, y - 4, 4, 3); ctx.fillStyle = '#3a8a3a'; ctx.fillRect(x + k, y - 7, 4, 3);
    ctx.fillStyle = '#e83a4a'; ctx.fillRect(x + k + 1, y - 8, 2, 2);
  }
  if (p.tipo === 'pauli') {                                                // grande: la sua tela, e le pose del lancio
    const im = p.posa ? S[p.posa] : img;
    ctx.drawImage(im, x - FRAME_PAULI.centro, y - FRAME_PAULI.piedi);
    if (p.voce) nuvoletta(p.voce.testo, x, y - 40);
    return;
  }
  if (p.tipo === 'empanadas') { ctx.drawImage(img, x - FRAME_EMPANADAS.centro, y - FRAME_EMPANADAS.piedi); if (p.voce) nuvoletta(p.voce.testo, x, y - 32); return; }
  ctx.drawImage(img, x - 16, y - 30);
  if (p.voce) nuvoletta(p.voce.testo, x, y - 32);
}
/* una nuvoletta di fumetto con la punta in basso verso chi parla (cx, piede = la punta, in coordinate di schermo);
   lato = dove sta la nuvoletta rispetto alla punta: 0 centrata, -1 tutta a sinistra (per non coprire quel che c'è a destra) */
function nuvoletta(testo, cx, piede, lato = 0) {
  if (bolleDopo) { bolleDopo.push([testo, cx, piede, lato]); return; }
  testo = tx(testo);                                          // (una coppia italiano/spagnolo: motore/lingua.js)
  const righe = testo.split('\n'), n = righe.length - 1;
  testo = righe.reduce((a, b) => (b.length > a.length ? b : a), '');
  const w = testo.length * 4 + 5, y = Math.round(piede - 10 - n * 7);
  const x = Math.max(2, Math.min(L - w - 2, Math.round(lato < 0 ? cx - w + 6 : cx - w / 2)));      // dentro lo schermo (la punta resta su chi parla)
  const h = 9 + n * 7;
  ctx.fillStyle = '#1b1426'; ctx.fillRect(x - 1, y, w + 2, h); ctx.fillRect(x, y - 1, w, h + 2);
  ctx.fillStyle = '#fbf6e8'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#1b1426'; ctx.fillRect(Math.round(cx) - 1, y + h + 1, 3, 1); ctx.fillRect(Math.round(cx), y + h + 2, 1, 1);
  ctx.fillStyle = '#fbf6e8'; ctx.fillRect(Math.round(cx) - 1, y + h, 3, 1); ctx.fillRect(Math.round(cx), y + h + 1, 1, 1);
  righe.forEach((r, k) => scrivi(ctx, r, x + 3, y + 2 + k * 7, '#1b1426'));
}
/* come disegnaSprite, ma allungato/schiacciato attorno ai piedi (squash & stretch) */
function disegnaSpriteScalato(img, ox, piedi, x, y, dir, v, sc) {
  const sx = Math.round(x - v.x), sy = Math.round(y - v.y);
  ctx.save(); ctx.translate(sx, sy); ctx.scale(dir >= 0 ? sc.x : -sc.x, sc.y);
  ctx.drawImage(img, -ox, -piedi); ctx.restore();
}

function disegna() {
  // la musica dei musicanti: più forte avvicinandosi, a destra o a sinistra secondo dove sono
  let vicinoBanda = 0;
  for (const c of musicanti) {
    const dx = c.x - vito.x, dy = (c.y - 12) - (vito.y - 10), d = Math.hypot(dx, dy * 1.4);
    const k = Math.max(0, 1 - d / ORECCHIO);
    c.voce.vol = k * k * (c.accesa ? 1 : 0.9) * (finito ? 0.4 : 1); c.voce.pan = Math.max(-1, Math.min(1, dx / 220)) * 0.85;
    vicinoBanda = Math.max(vicinoBanda, k * k);
  }
  const quieto = (LIVELLO.quiete || []).includes(STANZE[stanza].nome);         // nel parquecito niente reggaeton: gli uccellini
  if (radio) radio.vol = 0.42 * Math.max(0, 1 - vicinoBanda * 2.2) * (finito ? 0.5 : 1) * (quieto ? 0 : 1);
  ambiente.uccellini(quieto ? (seduto ? 1 : 0.7) : 0);
  musica.aggiorna();
  aggiornaAmbiente();
  const capelli = !vito.poteri.dash || vito.aTerra || vito.dashAria ? 'pronto' : 'senza';
  scala.x += (1 - scala.x) * 0.2; scala.y += (1 - scala.y) * 0.2;
  const v = cam.vista();
  bolleDopo = LIVELLO.sera ? [] : null;                      // (le nuvolette di chi parla: dopo la luce della sera, vedi sotto)
  v.rif = (LIVELLO.terra ?? mondo.altezza) - A - 3 * T;     // (la fogna sotto il livello non sposta lo sfondo)                       // la camera "a terra": riferimento verticale dello sfondo
  if (LIVELLO.rifSfondo) v.rif = LIVELLO.rifSfondo(v.y);   // (livello 4: si sale sempre, lo sfondo resta inquadrato come per strada)
  if (moto) { v.rif -= moto.salitaCamera(); v.alza = moto.alzaSfondo(); }   // (livello 3: lo sfondo più su, sopra i palazzi dell'avenida; sulla loma segue la camera)
  disegnaSfondo(ctx, sfondo, v, meteo, tempo, albaVista, LIVELLO.sera ? SERA.k : 0);
  pioggia.disegnaDietro(ctx, v);
  disegnaArcobaleno();
  // in moto: i palazzi di là, l'altra carreggiata, lo spartitraffico, la strada (i musicanti sul marciapiede di là, in mezzo)
  if (moto) moto.disegnaFondo(ctx, v, tempo, { musicanti: () => { for (const c of musicanti) disegnaMusicanti(c, v); } });
  ctx.drawImage(fondoLivello, -v.x, -v.y);
  for (const p of porte) {                                     // le porte del treno, che si aprono sulla banchina
    const fuori = (c, x, y, w, h) => { c.fillStyle = '#bfe0f8'; c.fillRect(x, y, w, h); c.fillStyle = '#3e8e6a'; c.fillRect(x, y, w, 3); c.fillStyle = '#c8c8c0'; c.fillRect(x, y + h - 5, w, 5); c.fillStyle = '#f0c020'; c.fillRect(x, y + h - 5, w, 1); };
    disegnaPorta(ctx, Math.round(p.x - PORTA.w / 2 - v.x), Math.round(p.y - PORTA.h - v.y), p.apertura, fuori);
  }
  traffico.disegna(ctx, v, tempo);
  strada2.disegna(ctx, v, tempo, fondoLivello);
  for (const c of corse) c.disegna(ctx, v, tempo, fondoLivello);
  for (const mc of meccanismi) if (mc.disegna) mc.disegna(ctx, v, tempo);
  // i tapis roulant: le righe del nastro che scorrono
  for (let cy = Math.floor(v.y / T); cy <= Math.floor((v.y + A) / T); cy++) for (let cx = Math.floor(v.x / T); cx <= Math.floor((v.x + L) / T); cx++) {
    const n = mondo.nastro(cx, cy); if (!n) continue;
    ctx.fillStyle = '#5a5a62'; for (let k = 0; k < T; k += 4) ctx.fillRect(cx * T + ((k + Math.floor(tempo * 55) * n) % T + T) % T - v.x, cy * T + 1 - v.y, 1, 1);
  }
  // i musicanti e le GoGoldBar (quelle già prese: il fantasma)
  if (!moto) for (const c of musicanti) disegnaMusicanti(c, v);
  for (const p of personaggi) disegnaPersonaggio(p, v);
  disegnaCircuito(v);
  // la porta a vetri della stazione del Metro, nella facciata (da qui si torna dentro)
  for (const u of usciteLivello) if (u.porta === 'stazione') {
    const x = Math.round(u.x - 15 - v.x), y = Math.round(u.y - v.y);
    ctx.fillStyle = '#1e3a2a'; ctx.fillRect(x, y - 24, 14, 24);
    ctx.fillStyle = '#8ab8c8'; ctx.fillRect(x + 2, y - 22, 4, 22); ctx.fillRect(x + 8, y - 22, 4, 22);
    ctx.fillStyle = '#c8e4ee'; ctx.fillRect(x + 2, y - 22, 1, 22); ctx.fillRect(x + 8, y - 22, 1, 22);
    ctx.fillStyle = '#3e8e6a'; ctx.fillRect(x - 3, y - 32, 21, 7); scrivi(ctx, 'METRO', x - 1, y - 31, '#ffffff');
    ctx.fillStyle = '#6dbe45'; ctx.fillRect(x - 3, y - 32, 21, 1);
  }
  for (const g of lingotti) {
    if (g.nascosto || (g.dono && g.fantasma)) continue;           // (quella regalata: niente fantasma dove non è mai stata)
    const dy = g.volo ? 0 : Math.round(Math.sin(tempo * 2.5 + g.x) * 1.2), x = Math.round(g.x - 5 - v.x), y = Math.round(g.y - 9 - v.y + dy);
    if (g.fantasma) { ctx.globalAlpha = 0.45; ctx.drawImage(LINGOTTO.fantasma, x, y); ctx.globalAlpha = 1; continue; }
    ctx.drawImage(LINGOTTO.pieno, x, y);
    if ((tempo * 1.3 + g.x) % 2 < 0.15) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 3, y + 1, 1, 1); ctx.fillRect(x + 2, y + 2, 3, 1); ctx.fillRect(x + 3, y + 3, 1, 1); }
  }
  // la paloma che prende la mira: tutta la sua picchiata a puntini (che corrono verso il basso) e la croce dove becca
  for (const u of uccelli) if (u.stato === 'mira' && u.traccia) {
    const c = u.traccia, punto = (k) => [(1 - k) * (1 - k) * c.da.x + 2 * (1 - k) * k * c.ctrl.x + k * k * c.a.x, (1 - k) * (1 - k) * c.da.y + 2 * (1 - k) * k * c.ctrl.y + k * k * c.a.y];
    const scorre = (tempo * 1.6) % 0.08;
    for (let k = scorre; k < 1; k += 0.08) {
      const [x, y] = punto(k), forte = k < 0.55;
      ctx.fillStyle = '#1b1426'; ctx.fillRect(Math.round(x - v.x) - 1, Math.round(y - v.y) - 1, forte ? 4 : 3, forte ? 4 : 3);
      ctx.fillStyle = forte ? (Math.floor(tempo * 12) % 2 ? '#ff3d3d' : '#ffffff') : '#c8c4d8'; ctx.fillRect(Math.round(x - v.x), Math.round(y - v.y), forte ? 2 : 1, forte ? 2 : 1);
    }
    const bx = Math.round(u.bersaglio.x - v.x), by = Math.round(u.bersaglio.y - v.y);
    ctx.fillStyle = '#ff3d3d'; for (let d = -3; d <= 3; d++) { ctx.fillRect(bx + d, by + d, 1, 1); ctx.fillRect(bx + d, by - d, 1, 1); }
  }
  // il segno a terra dove scenderà il gallinazo (un anello che si stringe, rosso e bianco)
  for (const u of uccelli) if (u.bersaglio && u.stato === 'avvisa') {
    const k = Math.max(0, u.st / AVVISO), r = 3 + Math.round(k * 5), bx = Math.round(u.bersaglio.x - v.x), by = Math.round(u.bersaglio.terra - v.y);
    ctx.fillStyle = Math.floor(tempo * 12) % 2 ? '#ff3d3d' : '#ffffff';
    for (let a = 0; a < 16; a++) { const an = a / 16 * Math.PI * 2; ctx.fillRect(bx + Math.round(Math.cos(an) * r), by + Math.round(Math.sin(an) * r * 0.35), 1, 1); }
    ctx.fillRect(bx, by, 1, 1);
  }
  // le ombre degli uccelli per terra (si vede dove sono rispetto al pavimento) e le loro scie quando vanno veloci
  for (const u of uccelli) {
    if (u.stato === 'lontano') continue;                                // (scappato dal flash: non c'è)
    let gy = null;
    for (let yy = Math.ceil(u.y + 4); yy < u.y + 170; yy += 4) { const t = mondo.tipo(Math.floor(u.x / T), Math.floor(yy / T)); if (t === 1 || t === 2) { gy = Math.floor(yy / T) * T; break; } }
    if (gy !== null) {
      const k = 1 - (gy - u.y) / 170, w = Math.round(2 + k * 5);
      ctx.fillStyle = `rgba(16,10,26,${0.12 + k * 0.3})`;
      ctx.fillRect(Math.round(u.x - w - v.x), Math.round(gy - 1 - v.y), w * 2 + 1, 1);
      ctx.fillRect(Math.round(u.x - w + 1 - v.x), Math.round(gy - 2 - v.y), w * 2 - 1, 1);
    }
    u.scia = u.scia || [];
    const vel = u.prima ? Math.hypot(u.x - u.prima.x, u.y - u.prima.y) * 60 : 0;
    if (vel > 90) u.scia.push({ x: u.x, y: u.y, f: u.frame, vita: 0.12 });
    u.prima = { x: u.x, y: u.y };
    for (const s of u.scia) s.vita -= 1 / 60;
    u.scia = u.scia.filter((s) => s.vita > 0).slice(-4);
    const sp = SPRITE_UCCELLI[u.tipo];
    for (const s of u.scia) { ctx.globalAlpha = s.vita / 0.12 * 0.35; const img = sp.volo[s.f]; ctx.drawImage(img, Math.round(s.x - img.width / 2 - v.x), Math.round(s.y - img.height / 2 - v.y)); }
    ctx.globalAlpha = 1;
  }
  // uccelli: in volo la sagoma a M che batte le ali, la paloma posata di profilo
  for (const u of uccelli) {
    if (u.stato === 'lontano') continue;
    const sp = SPRITE_UCCELLI[u.tipo];
    const posata = (u.stato === 'becca' || u.stato === 'mangia') && sp.posata;
    const img = posata ? sp.posata[u.dir >= 0 ? 1 : -1][Math.floor(tempo * 4 + u.cx) % 2] : sp.volo[u.frame];
    if ((u.stato === 'avvisa' || u.stato === 'mira') && Math.floor(tempo * 16) % 2) continue;   // lampeggia prima della picchiata
    ctx.drawImage(img, Math.round(u.x - img.width / 2 - v.x), Math.round(u.y - img.height / 2 - v.y));
  }
  // loquitos, con la luce del momento come Vito
  for (const q of loquitos) {
    const verso = q.dir >= 0 ? 1 : -1;
    disegnaSprite(SPRITE_LOQUITO[`sole-${verso}`][q.anim][q.frame], FRAME.ox, FRAME.piedi, q.x, q.y, q.dir, v);
    if (meteo.scure > 0.01) { ctx.globalAlpha = Math.min(1, meteo.scure); disegnaSprite(SPRITE_LOQUITO[`coperto-${verso}`][q.anim][q.frame], FRAME.ox, FRAME.piedi, q.x, q.y, q.dir, v); ctx.globalAlpha = 1; }
    if (q.stato === 'stordito') for (let k = 0; k < 3; k++) {
      const ang = tempo * 5 + k * 2.1;
      ctx.fillStyle = '#ffe066'; ctx.fillRect(Math.round(q.x - v.x + Math.cos(ang) * 5), Math.round(q.y - q.h - 6 - v.y + Math.sin(ang) * 1.5), 1, 1);
    }
    if (q.stato === 'allerta') { ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(q.x - v.x), Math.round(q.y - q.h - 9 - v.y), 1, 3); ctx.fillRect(Math.round(q.x - v.x), Math.round(q.y - q.h - 5 - v.y), 1, 1); }
  }

  for (const m of manichini) {
    const a = Math.max(-40, Math.min(40, Math.round(m.inclina / 4) * 4));
    disegnaSprite(MANICHINO[(m.lampo > 0 ? 'L' : '') + a], FRAME_M.ox, FRAME_M.piedi, m.x, m.y, 1, v);
    if (m.storditoT > 0) for (let k = 0; k < 3; k++) {          // stelline sopra la testa di chi è stordito
      const ang = tempo * 5 + k * 2.1, sx = Math.round(m.x - v.x + Math.cos(ang) * 5), sy = Math.round(m.y - m.h - 5 - v.y + Math.sin(ang) * 1.5);
      ctx.fillStyle = '#ffe066'; ctx.fillRect(sx, sy, 1, 1);
    }
  }
  // oggetti da raccogliere (galleggiano un po') e arepas lanciate
  for (const o of raccogli) {
    if (o.presoT > 0) continue;
    // un alone che respira dietro, l'ombra per terra, su e giù piano, e ogni tanto un luccichio: si vede che si prende
    const img = OGGETTO[o.tipo], dy = Math.round(Math.sin(tempo * 3 + o.x) * 1.5), cx = Math.round(o.x - v.x), cy = Math.round(o.y - v.y - 8 + dy) + (img.height >> 1);
    const al = 0.22 + 0.1 * Math.sin(tempo * 4 + o.x);
    ctx.fillStyle = `rgba(255,236,160,${al.toFixed(2)})`; ctx.fillRect(cx - 7, cy - 4, 14, 8); ctx.fillRect(cx - 5, cy - 6, 10, 12);
    ctx.fillStyle = 'rgba(16,10,30,0.3)'; ctx.fillRect(cx - 3 + Math.abs(dy) % 2, Math.round(o.y - v.y) - 1, 6 - (Math.abs(dy) % 2) * 2, 1);
    ctx.drawImage(img, Math.round(cx - img.width / 2), Math.round(o.y - v.y - 8 + dy));
    const lu = (tempo * 0.8 + o.x * 0.013) % 1.6;
    if (lu < 0.25) { const k = lu < 0.12 ? 1 : 0; ctx.fillStyle = '#ffffff'; ctx.fillRect(cx + 3, cy - 4 - k, 1, 1 + k * 2); ctx.fillRect(cx + 2 - k, cy - 3, 1 + k * 2, 1); }
  }
  for (const p of arepas) ctx.drawImage(OGGETTO.arepa, Math.round(p.x - v.x - OGGETTO.arepa.width / 2), Math.round(p.y - v.y - OGGETTO.arepa.height + 2));
  // il mazamorrero col suo carretto (dietro a lui, a destra); rimesta, e quando regala porge il bicchiere
  if (venditore) {
    ctx.drawImage(CARRETTO, Math.round(venditore.x + 4 - v.x), Math.round(venditore.y - CARRETTO.height + 1 - v.y));
    const img = regalo && regalo.t < 1.1 ? SPRITE_MAZAMORRERO.offre : SPRITE_MAZAMORRERO.mescola[Math.floor(tempo * 2.5) % 2];
    ctx.drawImage(img, Math.round(venditore.x - 16 - v.x), Math.round(venditore.y - 30 - v.y));
    if (regalo && regalo.t < 0.75) {                          // il bicchiere va dalla mano del venditore a Vito
      const u = Math.min(1, regalo.t / 0.5), e = u * u * (3 - 2 * u);
      const ax = venditore.x + MANO_OFFRE.dx, ay = venditore.y + MANO_OFFRE.dy, bx = vito.x + vito.dir * 3, by = vito.y - 11;
      ctx.drawImage(OGGETTO.mazamorra, Math.round(ax + (bx - ax) * e - 2 - v.x), Math.round(ay + (by - ay) * e - Math.sin(e * Math.PI) * 4 - 3 - v.y));
    }
    // la nuvoletta: chiama i clienti quando Vito si avvicina; dopo, gli augura buon viaggio
    const vicino = Math.abs(vito.x - venditore.x) < 90 && Math.abs(vito.y - venditore.y) < 40;
    if (!colloquio && (vicino || (regalo && regalo.t > 0.9))) nuvoletta(venditore.dato ? tr('BUON VIAGGIO, FIGLIOLO!', 'BUEN VIAJE MIJO!') : tr('MAZAMORRA, GENTE!', 'MAZAMORRA PUES!'), venditore.x - 2 - v.x, venditore.y - 31 - v.y, -1);   // a sinistra: a destra c'è l'ombrellone
  }
  // quel che si guadagna: +1 e i rombi, accanto alla testa (sotto le nuvolette di chi parla), che salgono e svaniscono
  fluttuanti.forEach((f, k) => {
    const u = f.t / 1.4, y = Math.round(vito.y - v.y - 20 - u * 8 - k * 8), w = 6 + f.n * 6, x = Math.round(vito.x - v.x + (vito.dir > 0 ? -7 - w : 7));   // dalla parte dove non guarda
    ctx.globalAlpha = u < 0.75 ? 1 : (1 - u) / 0.25;
    scrivi(ctx, '+', x + 1, y + 1, '#1b1426'); scrivi(ctx, '+', x, y, f.col);
    for (let i = 0; i < f.n; i++) { const rx = x + 6 + i * 6; ctx.fillStyle = '#1b1426'; ctx.fillRect(rx - 1, y - 1, 7, 7); ctx.fillStyle = '#e4b33c'; ctx.fillRect(rx, y, 5, 5); ctx.fillStyle = '#f6d77a'; ctx.fillRect(rx, y, 5, 1); }
    ctx.globalAlpha = 1;
  });
  if (moto) moto.disegnaStrada(ctx, v, tempo);                 // i veicoli, la camioneta, la moto con Vito sopra, i coni: in profondità
  // scie del dash: ombre viola che svaniscono
  for (const s of vito.scie) {
    ctx.globalAlpha = Math.max(0, s.vita / 0.22) * 0.55;
    const scia = SPRITE_VITO[`${capelli}-sole-1`].dash;
    disegnaSprite(scia[s.frame % scia.length], FRAME.ox, FRAME.piedi, s.x, s.y, s.dir, v);
  }
  ctx.globalAlpha = 1;
  const lampeggia = vito.feritoT > 0 && Math.floor(vito.feritoT * 14) % 2 === 0;
  if (moto && moto.inSella) {                                  // in sella lo disegna la moto
  } else if (meccanismi.some((mc) => mc.nascondiVito && mc.nascondiVito())) {   // (lo disegna un meccanismo: la GN che arriva)
  } else if (vito.giroDoppio > 0 && !vito.aTerra && !vito.sulMuro && vito.dashT <= 0 && !lampeggia) {   // il doppio salto: la capriola in avanti
    const img = SPRITE_VITO[`${capelli}-sole-${vito.dir >= 0 ? 1 : -1}`].rotola[0];
    const ang = (1 - vito.giroDoppio / PARAMETRI.giroDoppio) * Math.PI * 2 * (vito.dir >= 0 ? 1 : -1);
    ctx.save(); ctx.translate(Math.round(vito.x - v.x), Math.round(vito.y - v.y - 8)); ctx.rotate(ang);
    ctx.drawImage(img, -FRAME.ox, -FRAME.piedi + 9); ctx.restore();
  } else if (vito.rotolaT > 0) {                               // la capriola: la palla che gira su sé stessa
    const img = SPRITE_VITO[`${capelli}-sole-${vito.dir >= 0 ? 1 : -1}`].rotola[0];
    const ang = (1 - vito.rotolaT / PARAMETRI.rotola) * Math.PI * 2 * (vito.dir >= 0 ? 1 : -1);
    ctx.save(); ctx.translate(Math.round(vito.x - v.x), Math.round(vito.y - v.y - 7)); ctx.rotate(ang);
    ctx.drawImage(img, -FRAME.ox, -FRAME.piedi + 9); ctx.restore();
  } else if (lancio || vito.giroLancio > 0) {                 // Pauli lo tiene sdraiato sopra la testa; lanciato, fa una giravolta
    const img = SPRITE_VITO[`${capelli}-sole-1`].caduta[0];
    const ang = lancio ? -Math.PI / 2 + Math.sin(lancio.t * 9) * 0.06 : -Math.PI / 2 - (1 - vito.giroLancio / 0.6) * Math.PI * 2;
    ctx.save(); ctx.translate(Math.round(vito.x - v.x), Math.round(vito.y - v.y - (lancio ? 4 : 10))); ctx.rotate(ang);
    ctx.drawImage(img, -FRAME.ox, -FRAME.piedi + 10); ctx.restore();
  } else if (seduto) {                                        // seduto sulla panchina
    ctx.drawImage(VITO_SEDUTO[seduto.b.dir >= 0 ? 1 : -1], Math.round(vito.x - 16 - v.x), Math.round(vito.y - 30 - v.y));
  } else if (investito && investito.colpito) {                 // investito: vola via girando su sé stesso
    const img = SPRITE_VITO[`${capelli}-sole-1`].caduta[0];
    ctx.save(); ctx.translate(Math.round(vito.x - v.x), Math.round(vito.y - v.y - 10)); ctx.rotate(investito.giro);
    ctx.drawImage(img, -FRAME.ox, -FRAME.piedi + 10); ctx.restore();
  } else if (!lampeggia) {                                     // la luce del sole, e sopra quella del cielo coperto quanto è scuro il cielo
    const dir = vito.azione ? vito.azione.dir : vito.dir, verso = dir >= 0 ? 1 : -1;
    disegnaSpriteScalato(SPRITE_VITO[`${capelli}-sole-${verso}`][vito.anim][vito.frame], FRAME.ox, FRAME.piedi, vito.x, vito.y, dir, v, scala);
    if (meteo.scure > 0.01) {
      ctx.globalAlpha = Math.min(1, meteo.scure);
      disegnaSpriteScalato(SPRITE_VITO[`${capelli}-coperto-${verso}`][vito.anim][vito.frame], FRAME.ox, FRAME.piedi, vito.x, vito.y, dir, v, scala);
      ctx.globalAlpha = 1;
    }
  }
  // l'acqua dei fiumi, davanti a Vito (se ci è caduto, se ne vedono solo la testa e le spalle)
  for (const f of FIUMI) disegnaAcqua(ctx, f, v, tempo, nelFiume && nelFiume.f === f ? nelFiume : null);
  if (battuta && battuta.t > battuta.dopo) nuvoletta(battuta.testo, vito.x - v.x, vito.y - 27 - v.y);
  if (lampoFlash > 0) {                                        // il flash: la luce intorno a Vito e il cono largo davanti
    const k = Math.min(1, lampoFlash / 0.25), fx = Math.round(vito.x - v.x + vito.dir * 5), fy = Math.round(vito.y - v.y - 15);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(fx, fy, 2, fx, fy, 80);
    g.addColorStop(0, `rgba(255,255,250,${0.85 * k})`); g.addColorStop(0.35, `rgba(240,245,255,${0.3 * k})`); g.addColorStop(1, 'rgba(240,245,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, L, A);
    ctx.fillStyle = `rgba(255,255,240,${0.3 * k})`; ctx.beginPath(); ctx.moveTo(fx, fy - 2); ctx.lineTo(fx + vito.dir * 125, fy - 60); ctx.lineTo(fx + vito.dir * 125, fy + 35); ctx.lineTo(fx, fy + 2); ctx.fill();
    ctx.restore();
  }

  // i muri finti, davanti a Vito: quando ci entra diventano trasparenti
  if (finti.tela) for (const z of finti.zone) {
    if (z.x1 < v.x || z.x0 > v.x + L || z.y1 < v.y || z.y0 > v.y + A) continue;
    ctx.globalAlpha = z.alfa;
    ctx.drawImage(finti.tela, z.x0, z.y0, z.x1 - z.x0, z.y1 - z.y0, z.x0 - v.x, z.y0 - v.y, z.x1 - z.x0, z.y1 - z.y0);
    ctx.globalAlpha = 1;
  }
  for (const p of particelle) { ctx.fillStyle = p.col; ctx.fillRect(Math.round(p.x - v.x), Math.round(p.y - v.y), p.d, p.d); }
  for (const mc of meccanismi) if (mc.disegnaSopra) mc.disegnaSopra(ctx, v, tempo);
  if (moto) moto.disegnaSopra(ctx, v, tempo);                  // il rosso e blu della camioneta sul bordo, il megafono
  // le piante davanti: si fanno trasparenti se dietro c'è un'Entita (Vito, i nemici, i veicoli, i personaggi: entita/entita.js)
  const importanti = Entita.daNonCoprire().map((q) => ({ x0: q.x0 - v.x, x1: q.x1 - v.x, y0: q.y0 - v.y, y1: q.y1 - v.y }));
  disegnaPrimoPiano(ctx, sfondo, v, tempo, meteo, importanti);
  if (meteo.buio > 0) { ctx.fillStyle = `rgba(14,20,38,${meteo.buio * 0.45 * (1 - meteo.lampo * 0.6)})`; ctx.fillRect(0, 0, L, A); }   // il temporale scurisce anche il primo piano (il lampo lo schiarisce)
  pioggia.disegnaDavanti(ctx, v);
  if (meteo.lampo > 0) { ctx.fillStyle = `rgba(225,232,255,${meteo.lampo * 0.16})`; ctx.fillRect(0, 0, L, A); }   // un filo di lampo anche sul primo piano
  if (flashSchermo > 0) { ctx.fillStyle = `rgba(255,255,255,${Math.min(1, flashSchermo / 0.16) * 0.35})`; ctx.fillRect(0, 0, L, A); }   // il lampo del flash
  // all'alba tutto è più caldo e rosato (il bianco del Metro, il cemento, Vito), poi d'oro, poi il giorno
  if (albaVista > 0.01) {
    const k = albaVista * albaVista * (3 - 2 * albaVista), oro = 4 * albaVista * (1 - albaVista);
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = k * 0.8; ctx.fillStyle = '#f0ccc8'; ctx.fillRect(0, 0, L, A);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1; ctx.fillStyle = `rgba(255,150,90,${0.05 * k + 0.05 * oro})`; ctx.fillRect(0, 0, L, A);
    ctx.restore();
  }

  if (LIVELLO.sera) tingiSera(v);                           // la luce della sera (livello 4) su tutto, poi le luci accese
  for (const mc of meccanismi) if (mc.disegnaLuce) mc.disegnaLuce(ctx, v, tempo);   // quel che fa luce da sé (le fiamme, le lucciole): sopra il buio
  if (bolleDopo) { const b = bolleDopo; bolleDopo = null; for (const q of b) nuvoletta(...q); }   // le nuvolette, coi loro colori anche di notte
  // seduti in panchina: le bande del cinema entrano, il nome del posto, niente HUD
  if (seduto) {
    const k = Math.min(1, seduto.t / 0.8), h = Math.round(16 * k * k * (3 - 2 * k));
    ctx.fillStyle = '#05030a'; ctx.fillRect(0, 0, L, h); ctx.fillRect(0, A - h, L, h);
    if (seduto.t > 1.2 && seduto.b.nome) { ctx.globalAlpha = Math.min(1, (seduto.t - 1.2) / 1.5); scrivi(ctx, seduto.b.nome, 8, A - 11, '#e8e0d0'); ctx.globalAlpha = 1; }
    if (seduto.t > 4 && Math.floor(tempo * 1.2) % 2 === 0) { ctx.globalAlpha = 0.6; const t = tr('SU PER ALZARSI', 'ARRIBA: LEVANTARSE'); scrivi(ctx, t, L - t.length * 4 - 8, A - 11, '#a8a0b8'); ctx.globalAlpha = 1; }
  }
  // il colloquio: le bande del cinema, la riga di chi parla, il tasto per andare avanti
  if (colloquio) {
    const c = colloquio, k = Math.min(1, c.tot / 0.3), h = Math.round(12 * k * k * (3 - 2 * k)), r = c.righe[c.k];
    ctx.fillStyle = '#05030a'; ctx.fillRect(0, 0, L, h); ctx.fillRect(0, A - h, L, h);
    if (r.vito) nuvoletta(r.vito, vito.x - v.x, vito.y - 27 - v.y);
    else if (c.chi === venditore) nuvoletta(r.testo, venditore.x - 2 - v.x, venditore.y - 31 - v.y, -1);
    else nuvoletta(r.testo, c.chi.x - v.x, c.chi.y - 32 - v.y);
    if (c.t > 0.45 && Math.floor(tempo * 2.5) % 2 === 0) { const t = input.padUsato ? tr('A: AVANTI', 'A: SIGUE') : tr('SPAZIO: AVANTI', 'ESPACIO: SIGUE'); scrivi(ctx, t, L - t.length * 4 - 4, A - 9, '#e8e0d0'); }
  }
  if (!seduto) {
  // vita: piccoli rombi in alto a sinistra
  for (let i = 0; i < vito.vitaMax; i++) {
    const x = 6 + i * 7, y = 6, pieno = i < vito.vita;
    const nuovo = vitaNuova > 0 && i === vito.vitaMax - 1, pop = nuovo ? Math.round(Math.max(0, Math.sin(Math.min(1, (1.6 - vitaNuova) / 0.5) * Math.PI)) * 2) : 0;
    ctx.fillStyle = '#1b1426'; ctx.fillRect(x - 1 - pop, y - 1 - pop, 7 + pop * 2, 7 + pop * 2);
    const lampo = ricarica && i >= ricarica.da && i < ricarica.a && Math.floor(ricarica.t * 10) % 2;
    ctx.fillStyle = (nuovo && Math.floor(vitaNuova * 10) % 2) || lampo ? '#ffffff' : pieno ? '#e4b33c' : '#3a3446'; ctx.fillRect(x - pop, y - pop, 5 + pop * 2, 5 + pop * 2);
    if (pieno && !nuovo) { ctx.fillStyle = '#f6d77a'; ctx.fillRect(x, y, 5, 1); }
  }
  // in tasca: gli oggetti trovati, una casella ciascuno col suo tasto sotto (un tastino: si capisce che va premuto);
  // dopo ogni uso la casella si riempie dal basso e conta i secondi; quando è di nuovo pronto lampeggia. Appena avuto,
  // la casella salta e il tasto lampeggia giallo. Poi la giacca (il dash-ombra) e, finché fa correre, il tinto
  const tasti = input.padUsato ? { arepa: 'X', flash: 'Y', giacca: 'B', alpargatas: 'A' } : { arepa: 'Q', flash: 'E', giacca: 'SHIFT', alpargatas: tr('SPAZIO', 'ESPACIO') };
  const tastino = (t, cx, y, acceso) => {
    const w = t.length * 4 + 3, x = Math.round(cx - w / 2);
    ctx.fillStyle = '#1b1426'; ctx.fillRect(x, y, w, 9);
    ctx.fillStyle = acceso ? '#ffe066' : '#4a4262'; ctx.fillRect(x + 1, y, w - 2, 7); ctx.fillStyle = acceso ? '#fff6c0' : '#6a6280'; ctx.fillRect(x + 1, y, w - 2, 1);
    ctx.fillStyle = acceso ? '#b08a20' : '#2e2840'; ctx.fillRect(x + 1, y + 7, w - 2, 1);                                 // il bordo sotto del tasto
    scrivi(ctx, t, x + 2, y + 1, acceso ? '#1b1426' : '#e8e0d0');
  };
  const caselle = [];
  if (vito.trovati.arepa) caselle.push({ k: 'arepa', img: OGGETTO.arepa, att: Math.max(0, vito.attesa.arepa), tot: PARAMETRI.attesaArepa });
  if (vito.trovati.flash) caselle.push({ k: 'flash', img: OGGETTO.telefono, att: Math.max(0, vito.attesa.flash), tot: PARAMETRI.attesaFlash });
  if (vito.poteri.dash) caselle.push({ k: 'giacca', img: ICONA.giacca, att: moto && moto.inSella ? Math.max(0, moto.stato.b.dashAttesa) : 0, tot: moto ? moto.stato.P.dashAttesa : 1 });   // (in moto il dash si ricarica)
  if (vito.poteri.doppio) caselle.push({ k: 'alpargatas', img: ICONA.alpargatas, att: 0, tot: 1, spento: !vito.aTerra && !vito.doppio });   // (in aria, usato: spenta finché non torna)
  let hx = 5;
  const Q = 14;                                               // il lato della casella
  for (const c of caselle) {
    const nu = nuovoOgg[c.k] || 0, kw = tasti[c.k].length * 4 + 3, slot = Math.max(Q, kw), bx = hx + ((slot - Q) >> 1);
    const by = 15 - (nu > 0 ? Math.round(Math.abs(Math.sin(nu * 6)) * Math.min(1, nu) * 2) : 0);
    ctx.fillStyle = '#1b1426'; ctx.fillRect(bx, by, Q, Q);
    ctx.fillStyle = pronto[c.k] > 0 && Math.floor(pronto[c.k] * 15) % 2 ? '#f4efe2' : nu > 0 && Math.floor(nu * 4) % 2 ? '#4a3a6a' : '#2e2840'; ctx.fillRect(bx + 1, by + 1, Q - 2, Q - 2);
    const ix = bx + (Q >> 1) - Math.floor(c.img.width / 2), iy = by + (Q >> 1) - Math.floor(c.img.height / 2);
    if (c.att > 0) {
      const h = Math.round((Q - 2) * (1 - c.att / c.tot));
      ctx.fillStyle = '#4a4262'; ctx.fillRect(bx + 1, by + Q - 1 - h, Q - 2, h);
      ctx.globalAlpha = 0.35; ctx.drawImage(c.img, ix, iy); ctx.globalAlpha = 1;
      const n = String(Math.ceil(c.att)), nx = bx + 8 - n.length * 2;
      scrivi(ctx, n, nx + 1, by + 5, '#1b1426'); scrivi(ctx, n, nx, by + 4, '#ffe066');
    } else { if (c.spento) ctx.globalAlpha = 0.3; ctx.drawImage(c.img, ix, iy); ctx.globalAlpha = 1; }
    tastino(tasti[c.k], hx + slot / 2, 30, nu > 0 && Math.floor(nu * 4) % 2 === 0);
    // le foto per il tintero, sotto la macchinetta (solo dopo che le ha chieste); pulsano quando se ne fa una
    if (c.k === 'flash' && vito.trovati.fotoChieste && ((vito.trovati.foto || 0) < 3 || fotoPulse > 0)) {
      const t = `${vito.trovati.foto || 0}/3`, tx0 = Math.round(hx + slot / 2 - t.length * 2), col = fotoPulse > 0 && Math.floor(fotoPulse * 8) % 2 ? '#ffffff' : '#ffe066';
      scrivi(ctx, t, tx0 + 1, 42, '#1b1426'); scrivi(ctx, t, tx0, 41, col);
    }
    hx += slot + 3;
  }
  if (vito.caffe > 0) {                                       // il tinto: il bicchierino, e sotto quanto dura ancora
    const img = ICONA.tinto, k = Math.min(1, vito.caffe / 8);
    ctx.drawImage(img, hx + 1, 17 + (Math.floor(tempo * 6) % 2));
    ctx.fillStyle = '#1b1426'; ctx.fillRect(hx, 26, img.width + 2, 3); ctx.fillStyle = '#c8783a'; ctx.fillRect(hx + 1, 27, Math.round(img.width * k), 1);
    hx += img.width + 5;
  }
  if (circuito && circuito.via >= 0) {                         // la gara con Pauli: a che punto siete
    const n = LIVELLO.pauli.circuito.tappe.length, giro = LIVELLO.pauli.circuito.giro.length;
    const t = `VITO ${circuito.k}/${n}   PAULI ${Math.min(n, Math.floor(circuito.pk / giro * n))}/${n}`, x = Math.round(L / 2 - t.length * 2);
    scrivi(ctx, t, x + 1, 7, '#1b1426'); scrivi(ctx, t, x, 6, '#7cff3a');
  }
  // GoGoldBar trovate in questo livello
  if (lingotti.length) {
    ctx.drawImage(LINGOTTO.pieno, hx, 17);
    const t = `${lingotti.filter((g) => g.fantasma).length}/${lingotti.length}`;
    scrivi(ctx, t, hx + 12, 19, '#1b1426'); scrivi(ctx, t, hx + 11, 18, '#f4efe2');
  }
  }

  if (moto) moto.disegnaHUD(ctx, v, tempo);                    // l'istruzione del tutorial in alto, ¡DEPORTADO!
  for (const mc of meccanismi) if (mc.hud) mc.hud(ctx, v, tempo);
  // avvisi in basso al centro
  avvisi.forEach((a, k) => {
    const w = a.testo.length * 4 + 7, x = Math.round(L / 2 - w / 2), y = A - 16 - (avvisi.length - 1 - k) * 11;
    ctx.globalAlpha = Math.min(1, a.t * 3);
    ctx.fillStyle = 'rgba(16,12,26,0.82)'; ctx.fillRect(x, y, w, 10);
    scrivi(ctx, a.testo, x + 4, y + 3, a.testo.startsWith('+') ? '#ffe066' : '#f4efe2');
    ctx.globalAlpha = 1;
  });
  // davanti a una porta aperta (o a un'uscita verso l'altro livello): la freccia ↑
  for (const p of [...porte, ...usciteLivello, ...panchine, ...(pauli ? [pauli] : []), ...(LIVELLO.pauli && LIVELLO.pauli.circuito ? [LIVELLO.pauli.circuito] : [])]) if (p.davanti && Math.floor(tempo * 3) % 2 === 0) {
    const fx = Math.round(vito.x - v.x), fy = Math.round(vito.y - v.y - 30);
    for (const [dx, dy] of [[0, 0], [-1, 1], [1, 1], [-2, 2], [2, 2], [0, 1], [0, 2], [0, 3], [0, 4]]) { ctx.fillStyle = '#1b1426'; ctx.fillRect(fx + dx + 1, fy + dy + 1, 1, 1); }
    for (const [dx, dy] of [[0, 0], [-1, 1], [1, 1], [-2, 2], [2, 2], [0, 1], [0, 2], [0, 3], [0, 4]]) { ctx.fillStyle = '#ffffff'; ctx.fillRect(fx + dx, fy + dy, 1, 1); }
  }
  if (scheda) disegnaScheda();
  if (finito) disegnaFine();
  if (velo > 0) { ctx.fillStyle = `rgba(6,4,12,${velo})`; ctx.fillRect(0, 0, L, A); }
  if (DEBUG.attivo) {
    const a = areaTuffo(vito);
    ctx.strokeStyle = '#0f0'; ctx.strokeRect(Math.round(vito.x - vito.w / 2 - v.x) + 0.5, Math.round(vito.y - vito.h - v.y) + 0.5, vito.w, vito.h);
    if (a) { ctx.strokeStyle = '#f00'; ctx.strokeRect(Math.round(a.x0 - v.x) + 0.5, Math.round(a.y0 - v.y) + 0.5, a.x1 - a.x0, a.y1 - a.y0); }
    ctx.fillStyle = '#fff'; ctx.font = '6px monospace';
    ctx.fillText(`${vito.anim} f${vito.frame} vx${vito.vx.toFixed(0)} vy${vito.vy.toFixed(0)} ${vito.aTerra ? 'terra' : 'aria'}${vito.sulMuro ? ' muro' : ''} dash${vito.dashAria ? '+' : '-'}`, 4, A - 6);
  }
}

/* la luce della sera (livello 4, motore/sera.js): tutto prende il colore dell'ora (moltiplicato: il pomeriggio caldo, il
   tramonto arancio, la notte blu ma leggibile), col tramonto un filo d'arancio in più; poi le luci accese, che il buio non
   spegne: quelle della città e dei barrios lontani (dove il livello non le copre) e quelle del livello (LIVELLO.luci:
   le lampadine, i lampioni, le finestre; { x, y, r, col } in px del mondo, r = l'alone) */
const TINTA_SERA = [[0, [255, 246, 232]], [0.2, [255, 228, 200]], [0.38, [252, 198, 172]], [0.55, [196, 164, 196]], [0.75, [138, 142, 196]], [1, [118, 128, 188]]];
/* l'alone di una luce (il gradiente tondo, al centro l'alfa 0.5), fatto una volta per colore e raggio: poi si disegna con globalAlpha */
const ALONI = new Map();
function alonePronto(col, r) {
  const k = col + '|' + r;
  let c = ALONI.get(k);
  if (!c) {
    c = document.createElement('canvas'); c.width = c.height = r * 2;
    const x = c.getContext('2d'), g = x.createRadialGradient(r, r, 0, r, r, r);
    g.addColorStop(0, col.replace('A)', '0.5)')); g.addColorStop(1, col.replace('A)', '0)'));
    x.fillStyle = g; x.fillRect(0, 0, r * 2, r * 2); ALONI.set(k, c);
  }
  return c;
}
function tingiSera(v) {
  const k = SERA.k;
  let c = TINTA_SERA[TINTA_SERA.length - 1][1];
  for (let i = 1; i < TINTA_SERA.length; i++) if (k <= TINTA_SERA[i][0]) { const [k0, a] = TINTA_SERA[i - 1], [k1, b] = TINTA_SERA[i], u = (k - k0) / (k1 - k0); c = a.map((q, j) => q + (b[j] - q) * u); break; }
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; ctx.fillRect(0, 0, L, A);
  if (SERA.tramonto > 0.01) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,110,50,${(0.07 * SERA.tramonto).toFixed(3)})`; ctx.fillRect(0, 0, L, A); }
  ctx.restore();
  // le luci della città: non sopra il livello, né sopra Vito, la gente e i musicanti (le loro sagome, un filo più grandi)
  disegnaLuciSera(ctx, sfondo, v, k, (x) => {
    x.drawImage(fondoLivello, -v.x, -v.y);
    x.fillStyle = '#000';
    for (const q of Entita.daNonCoprire()) x.fillRect(Math.floor(q.x0 - v.x) - 1, Math.floor(q.y0 - v.y) - 4, Math.ceil(q.x1 - q.x0) + 2, Math.ceil(q.y1 - q.y0) + 4);
  }, tempo);
  if (SERA.luci <= 0.01 || !LIVELLO.luci) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const l of LIVELLO.luci) {
    const x = Math.round(l.x - v.x), y = Math.round(l.y - v.y), r = l.r || 6;
    if (x < -r || x > L + r || y < -r || y > A + r || l.col.startsWith('rgba(0,0,0,')) continue;   // (spenta)
    const tremola = l.fuoco ? 0.8 + 0.2 * Math.sin(tempo * 13 + l.x) : 1;
    ctx.globalAlpha = SERA.luci * tremola; ctx.drawImage(alonePronto(l.col, r), x - r, y - r);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  for (const l of LIVELLO.luci) if (l.punto) { ctx.globalAlpha = SERA.luci; ctx.fillStyle = l.punto; ctx.fillRect(Math.round(l.x - v.x) - (l.w || 1) / 2 | 0, Math.round(l.y - v.y) - (l.h || 1) / 2 | 0, l.w || 1, l.h || 1); }
  ctx.restore();
}
/* la schermata d'arrivo: il posto raggiunto, il tempo, le GoGoldBar e i musicanti trovati; col salto si ricomincia */
function testoGrande(t, x, y, col, k = 2) {
  const c = document.createElement('canvas'); c.width = t.length * 4; c.height = 5;
  scrivi(c.getContext('2d'), t, 0, 0, col);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(c, Math.round(x - c.width * k / 2), y, c.width * k, c.height * k);
}
function disegnaFine() {
  const f = finito, a = Math.min(1, f.t * 2.5);
  const giu = f.corsa ? 28 : 0;                                  // (con la speedrun il riquadro è più alto)
  ctx.globalAlpha = a * 0.85; ctx.fillStyle = '#120d1e'; ctx.fillRect(0, 48, L, 86 + giu); ctx.globalAlpha = a;
  ctx.fillStyle = '#e4b33c'; ctx.fillRect(0, 48, L, 1); ctx.fillRect(0, 133 + giu, L, 1);
  testoGrande((f.arrivo || LIVELLO.arrivo || tr('ARRIVATO', 'LLEGASTE')).toUpperCase(), L / 2, 58, '#ffe066', 3);
  const min = Math.floor(f.tempo / 60), sec = Math.floor(f.tempo % 60);
  testoGrande(`${tr('TEMPO', 'TIEMPO')} ${min}:${String(sec).padStart(2, '0')}`, L / 2, 82, '#f4efe2');
  if (f.totale) testoGrande(`GOGOLDBAR ${f.lingotti}/${f.totale}`, L / 2, 96, '#f4efe2');
  if (f.totaleCanne) testoGrande(`${tr('MUSICANTI', 'MUSICOS')} ${f.canne}/${f.totaleCanne}`, L / 2, 110, '#f4efe2');
  if (f.corsa) {                                                // la speedrun intera (dal titolo al decollo)
    const m = Math.floor(f.corsa / 60), s = Math.floor(f.corsa % 60);
    testoGrande(`SPEEDRUN ${m}:${String(s).padStart(2, '0')}`, L / 2, 124, '#ffe066');
    if (f.corsaNota) scrivi(ctx, f.corsaNota, Math.round(L / 2 - f.corsaNota.length * 2), 138, '#b9b2cc');
  }
  if (f.t > 1.2 && Math.floor(f.t * 2) % 2 === 0) testoGrande(LIVELLO.prossimo ? (input.toccoUsato ? tr('TOCCA PER CONTINUARE', 'TOCA PARA SEGUIR') : input.padUsato ? tr('A PER CONTINUARE', 'A PARA SEGUIR') : tr('SPAZIO PER CONTINUARE', 'ESPACIO PARA SEGUIR'))
    : (input.toccoUsato ? tr('TOCCA PER RICOMINCIARE', 'TOCA PARA EMPEZAR DE NUEVO') : input.padUsato ? tr('A PER RICOMINCIARE', 'A PARA EMPEZAR DE NUEVO') : tr('SPAZIO PER RICOMINCIARE', 'ESPACIO PARA EMPEZAR DE NUEVO')), L / 2, 124 + giu, '#b9b2cc', 1);
  ctx.globalAlpha = 1;
}

/* ── la scena del decollo (scena/decollo.js): l'aeroporto di notte, l'aereo, Roma dall'alto ──
   La fa partire l'arrivo di un livello con scenaFinale: 'decollo' (il livello 4, Las Palmas, insieme a riepilogo: true),
   o ?scena=decollo da sola. Il gioco si ferma e tace, la scena va (si salta come quella iniziale), poi il riepilogo
   sopra la sua ultima immagine; col salto si va al livello dopo (LIVELLO.prossimo) o, finché Roma non c'è, al titolo */
let decollo = null;
/* la speedrun finita (arrivati al decollo): il tempo totale nel riepilogo e, con l'account GoGoBar, in classifica */
function salvaCorsa() {
  if (!speedrun || !finito || finito.corsa) return;
  const totale = speedrun.t + tempoGioco; finito.corsa = totale;
  const A = window.GoGoAccount, st = A && A.attivo && A.stato ? A.stato() : null, C = window.RitornoClassifica;
  if (!st || !st.account || !C || !C.attiva) { finito.corsaNota = tr('ENTRA COL TUO NOME PER LA CLASSIFICA', 'ENTRA CON TU NOMBRE PARA LA CLASIFICACION'); return; }
  C.salva(st.account.nome, Math.max(1, Math.round(totale))).then(() => { finito.corsaNota = tr('IN CLASSIFICA!', 'EN LA CLASIFICACION!'); },
    (e) => { console.warn('speedrun non salvata:', e); finito.corsaNota = tr('CLASSIFICA NON RAGGIUNGIBILE', 'CLASIFICACION NO DISPONIBLE'); });
}
function avviaDecollo() {
  if (decollo) return;
  decollo = { scena: null, saltata: false };
  if (!finito) finito = { t: 0, tempo: tempoGioco, lingotti: 0, totale: 0, canne: 0, totaleCanne: 0, cadute, arrivo: 'Aeropuerto JMC' };   // (da sola: il riepilogo vuoto)
  for (const c of musicanti) c.voce.vol = 0;                    // il gioco tace (la musica e i rumori si aggiornano solo giocando)
  if (radio) radio.vol = 0;
  musica.aggiorna(); ambiente.fiume(0); ambiente.traffico(0); ambiente.uccellini(0); ambiente.vento(0); ambiente.aggiorna(); if (moto) moto.muto();
  import('./scena/decollo.js').then((m) => m.creaDecollo({ attendi: !!SCENA })).then((s) => { decollo.scena = s; window.__ritorno.decollo = s; })
    .catch((e) => { console.warn('scena del decollo saltata:', e); decollo.saltata = true; });   // se non si carica: il riepilogo, come sempre
}

/* ── la pausa (Esc, P o Start sul pad; utente, 2026-12-01): il gioco si ferma sotto un velo (l'ultima immagine), i suoni
   tacciono (motore/pausa.js), e il menu: CONTINUA, TORNA AL TITOLO (una partita nuova), ESCI DAL GIOCO (la pagina dei giochi
   del GoGoBar). ↑ ↓ scelgono, salto o Invio confermano, Esc / Start di nuovo continua; col mouse si sceglie e si clicca ── */
let pausa = null;
const VOCI_PAUSA = [
  { nome: () => tr('CONTINUA', 'SEGUIR'), fa: () => chiudiPausa() },
  { nome: () => tr('TORNA AL TITOLO', 'VOLVER AL TITULO'), fa: () => { try { sessionStorage.removeItem(PARTITA); } catch (e) {} location.search = ''; } },
  { nome: () => tr('ESCI DAL GIOCO', 'SALIR DEL JUEGO'), fa: () => { location.href = '../'; } },
];
function apriPausa() {
  const foto = document.createElement('canvas'); foto.width = L; foto.height = A; foto.getContext('2d').drawImage(tela, 0, 0);
  pausa = { t: 0, voce: 0, foto, rette: [], scelta: false };
  pausaAudio(true);
}
function chiudiPausa() {
  pausa = null; pausaAudio(false);
  if (input.svuota) input.svuota();                            // il tasto che ha chiuso il menu non è un salto
  resto = 0; ultimo = performance.now();
}
function aggiornaPausa() {
  const p = pausa; p.t += 1 / 60;
  if (p.scelta) return;                                         // (si sta già andando via)
  if (input.appena('pausa')) { chiudiPausa(); return; }
  const n = VOCI_PAUSA.length;
  if (input.appena('su')) p.voce = (p.voce + n - 1) % n;
  if (input.appena('giu')) p.voce = (p.voce + 1) % n;
  if (p.t > 0.15 && (input.appena('salto') || input.appena('invio'))) scegliPausa(p.voce);
}
function scegliPausa(i) { if (i > 0) pausa.scelta = true; pausa.voce = i; VOCI_PAUSA[i].fa(); }
function disegnaPausa() {
  const p = pausa, k = Math.min(1, p.t / 0.2), e = k * k * (3 - 2 * k);
  ctx.drawImage(p.foto, 0, 0);
  ctx.fillStyle = `rgba(8,5,16,${(0.62 * e).toFixed(2)})`; ctx.fillRect(0, 0, L, A);
  const W = 176, H = 98, x0 = Math.round(L / 2 - W / 2), y0 = Math.round(A / 2 - H / 2 + (1 - e) * 10);
  ctx.globalAlpha = e;
  ctx.fillStyle = '#1b1426'; ctx.fillRect(x0 - 2, y0 - 2, W + 4, H + 4);
  ctx.fillStyle = '#2e2840'; ctx.fillRect(x0, y0, W, H); ctx.fillStyle = '#4a4262'; ctx.fillRect(x0, y0, W, 1); ctx.fillRect(x0, y0, 1, H);
  testoGrande(tr('PAUSA', 'PAUSA'), L / 2, y0 + 6, '#e4b33c', 2);
  ctx.fillStyle = '#e4b33c'; ctx.fillRect(x0 + 4, y0 + 20, W - 8, 1);
  p.rette = VOCI_PAUSA.map((v, i) => {
    const t = v.nome(), y = y0 + 28 + i * 18, su = i === p.voce;
    if (su) { ctx.fillStyle = '#3e3656'; ctx.fillRect(x0 + 6, y - 3, W - 12, 16); ctx.fillStyle = '#ffe066'; ctx.fillRect(x0 + 6, y - 3, 2, 16); }
    testoGrande(t, L / 2, y, su ? '#ffe066' : '#b9b2cc', 2);
    if (su && Math.floor(p.t * 3) % 2 === 0) { testoGrande('>', L / 2 - t.length * 4 - 8, y, '#ffe066', 2); testoGrande('<', L / 2 + t.length * 4 + 7, y, '#ffe066', 2); }
    return { x0: x0 + 6, x1: x0 + W - 6, y0: y - 3, y1: y + 13 };
  });
  const aiuto = input.toccoUsato ? tr('TOCCA UNA VOCE', 'TOCA UNA OPCION') : input.padUsato ? tr('START: CONTINUA', 'START: SEGUIR') : tr('ESC: CONTINUA', 'ESC: SEGUIR');
  scrivi(ctx, aiuto, Math.round(L / 2 - aiuto.length * 2), y0 + H - 9, '#8a82a2');
  ctx.globalAlpha = 1;
}
{
  const punto = (e) => { const r = tela.getBoundingClientRect(); return { x: (e.clientX - r.left) * L / r.width, y: (e.clientY - r.top) * A / r.height }; };
  const sopra = (e) => { if (!pausa || pausa.scelta) return -1; const q = punto(e); return pausa.rette.findIndex((b) => q.x >= b.x0 && q.x < b.x1 && q.y >= b.y0 && q.y < b.y1); };
  tela.addEventListener('pointermove', (e) => { const i = sopra(e); if (i >= 0) pausa.voce = i; });
  tela.addEventListener('pointerdown', (e) => { const i = sopra(e); if (i >= 0) { e.preventDefault(); scegliPausa(i); } });
}

/* i comandi touch: spenti durante le scene (un tocco le fa partire e le salta), in pausa resta il tasto della pausa;
   X e Y quando l'oggetto c'è, e si scuriscono mentre si ricarica, come nell'HUD */
function aggiornaTocco() {
  const scena = (intro && !intro.finita) || (decollo && !decollo.saltata && !(decollo.scena && decollo.scena.finita));
  const inSella = moto && moto.inSella;
  tocco.aggiorna({
    visibile: !scena, pausa: !!pausa, arepa: !!vito.trovati.arepa, flash: !!vito.trovati.flash, giacca: !!vito.poteri.dash,
    attesa: { arepa: Math.max(0, vito.attesa.arepa) / PARAMETRI.attesaArepa, flash: Math.max(0, vito.attesa.flash) / PARAMETRI.attesaFlash,
              dash: inSella ? Math.max(0, moto.stato.b.dashAttesa) / moto.stato.P.dashAttesa : 0 },
  });
}

/* ── ciclo ── */
let ultimo = performance.now(), resto = 0;
function ciclo(ora) {
  resto = Math.max(0, resto + Math.min(0.25, (ora - ultimo) / 1000)); ultimo = ora;   // (mai sotto zero: dopo il caricamento lungo il primo fotogramma può arrivare "prima")
  aggiornaTocco();
  if (decollo && !decollo.saltata) {                          // la scena del decollo; finita, il riepilogo sopra la sua ultima immagine
    const s = decollo.scena;
    if (!s) { ctx.fillStyle = 'rgba(5,3,10,0.15)'; ctx.fillRect(0, 0, L, A); resto = 0; }   // si carica: il gioco fermo si spegne nel nero
    else if (!s.finita) {
      while (resto >= TICK && !s.finita) { s.aggiorna(TICK); resto -= TICK; }
      s.disegna(ctx);
      if (s.finita) { finito.t = 0; if (input.svuota) input.svuota(); else input.consuma('salto'); }
    } else {
      while (resto >= TICK) { aggiorna(TICK); resto -= TICK; }
      s.disegna(ctx); disegnaFine();
      if (velo > 0) { ctx.fillStyle = `rgba(6,4,12,${velo})`; ctx.fillRect(0, 0, L, A); }
    }
    requestAnimationFrame(ciclo);
    return;
  }
  if (intro && !intro.finita) {                               // prima la scena iniziale; finita, il gioco si accende dal nero
    while (resto >= TICK && !intro.finita) { intro.aggiorna(TICK); resto -= TICK; }
    intro.disegna(ctx);
    if (intro.finita) { segnaIntroVista(); velo = 1; cambio = { t: 0, fase: 'su' }; if (input.svuota) input.svuota(); else input.consuma('salto'); }   // (vista: dalla prossima volta il titolo ha il menu dei livelli)
    requestAnimationFrame(ciclo);
    return;
  }
  if (pausa) {                                                 // in pausa: il menu sopra l'ultima immagine, il gioco fermo
    input.aggiorna(); aggiornaPausa(); if (pausa) disegnaPausa(); else disegna();
    resto = 0; requestAnimationFrame(ciclo);
    return;
  }
  while (resto >= TICK && !pausa) { aggiorna(TICK); resto -= TICK; }
  if (pausa) disegnaPausa(); else disegna();
  requestAnimationFrame(ciclo);
}
requestAnimationFrame(ciclo);

addEventListener('keydown', (e) => { if (e.code === 'F3') { DEBUG.attivo = !DEBUG.attivo; e.preventDefault(); } });
// tornando qui col tasto Indietro del browser la pagina può riapparire com'era lasciata (nel nero, a metà di un cambio
// di livello o di una scelta dal menu, e lì ferma): si ricarica
addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });

// i comandi spariscono alla prima mossa


// per i test automatici e per tarare dalla console
window.__ritorno = { strada2, corsa, corse, intro, vito, input, tocco, mondo, manichini, cam, PARAMETRI, DEBUG, meteo, arepas, raccogli, canne: musicanti, musicanti, musica, radio, ambiente, lingotti, loquitos, uccelli, STANZE, traffico, porte, moto,
  get investito() { return investito; }, get alba() { return albaVista; }, forzaAlba(k) { alba = albaVista = k; }, get nelFiume() { return nelFiume; }, get regalo() { return regalo; }, get colloquio() { return colloquio; }, get scheda() { return scheda; }, get lingua() { return LINGUA; }, cambiaLingua, get battuta() { return battuta; }, get seduto() { return seduto; }, venditore, usciteLivello, personaggi,
  get tempo() { return tempo; }, get resto() { return resto; }, get ultimo() { return ultimo; }, get pausa() { return pausa; },
  get stanza() { return stanza; }, get finito() { return finito; }, get passaggio() { return passaggio; }, finti, LIVELLO, fondoLivello,
  SERA, fissaSera, meccanismi, sfondo };
if (SCENA === 'decollo') avviaDecollo();
