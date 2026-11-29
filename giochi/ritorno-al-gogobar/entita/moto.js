/* ════════════════════════════════════════════════════════════════
   IN MOTO (livello 3): la GN 125 rossa di Vito, il traffico a corsie, la camioneta di Migración che lo insegue, il
   tutorial nel parqueadero. Quando Vito è in sella questo modulo prende il posto di aggiornaVito: la x e la y di Vito
   seguono la moto, così la camera, i musicanti, l'arrivo e tutto il resto del gioco continuano a funzionare.
   La strada si vede di lato, con tre corsie in profondità (dy 0, 11, 22) più la ciclovia (34) dove c'è.
     → gas (la moto ha peso: parte con una piccola impennata), ← freno; ↑ ↓ cambia corsia; spazio un saltello (tenuto,
     un po' più alto); in aria ← → inclina: atterrare dritti tiene la velocità e dà una spinta, di muso o di coda si
     sbanda e si rallenta (non si cade); shift il dash-ombra (la giacca del sarto): d'ombra si passa attraverso tutto,
     anche tra due veicoli affiancati. Niente flash, niente arepas.
   Si cade (una vita, e si riparte dall'ultima ripresa) prendendo un veicolo nella propria corsia, un tombino aperto,
   una fila di coni; finite le vite, dagli ultimi musicanti. I veicoli che arrivano da dietro frenano e suonano: non
   investono mai. Cambiare corsia addosso a qualcuno non si può (un colpetto, e si resta dove si è).
   La camioneta sta dietro a elastico: guidando bene la distanza resta o cresce, gli errori la accorciano. Il traffico la
   ferma (non passa dove passa una moto: né la ciclovia né d'ombra). Si sente senza misure: la sirena (più forte e più
   acuta quando è vicina), il rosso e blu sul bordo sinistro, il megafono; vicinissima entra nell'inquadratura.
   Presi: ¡DEPORTADO!, e si torna agli ultimi musicanti con la camioneta di nuovo lontana.
   Tutti i numeri da tarare stanno in PARAMETRI_MOTO (px, secondi).
   creaMoto(L, g) → { inSella, aggiorna(dt) (true se ha mosso lui Vito), camera(dt, subito), disegnaFondo, disegnaStrada,
                      disegnaSopra, disegnaHUD, muto(), stato }
   g = { vito, input, audio, ambiente, ev, avvisa, dissolvi, cam, STANZE, polvere, scintille, nuvoletta, testoGrande }
════════════════════════════════════════════════════════════════ */
import { cuociSella, SELLA, motoSola, vitoInVolo, camioneta, CAMIONETA, SPRITE_CUIDADOR, cono as spriteCono, rampa as spriteRampa } from '../sprite/moto.js';
import { VEICOLI } from '../arte/traffico.js';
import { creaScenario } from '../arte/guayabal.js';
import { creaSuoniMoto } from '../motore/sirena.js';
import { tr, D, tx } from '../motore/lingua.js';
import { scrivi } from '../arte/scena.js';
import { L, A } from '../motore/schermo.js';

export const PARAMETRI_MOTO = {
  vMax: 210, vTutorial: 150,      // px/s col gas tenuto (nel parqueadero di meno)
  acc: 330, freno: 440, attrito: 38,           // accelerazione (che cala avvicinandosi a vMax), frenata, senza gas né freno
  sovraMax: 55, sovraCala: 65,    // oltre vMax (le spinte: atterraggi dritti, il dash) e quanto in fretta torna giù
  salto: 160, gravita: 900, tenuto: 0.72, rampaSpinta: [60, 0.95],   // il saltello (tenendo lo spazio la gravità in salita è più bassa); dalla rampa: vz = a + b·v
  inclina: 220, decolloSalto: 12, decolloRampa: 16,   // gradi al secondo in aria con ←/→; il muso che sale staccandosi da terra (senza toccare niente si atterra benino: per la spinta bisogna inclinare)
  dritto: 7, storto: 18,          // atterraggio: entro 7° dritto (spinta), oltre 18° di muso o di coda (sbanda)
  spinta: [20, 40, 45],           // la spinta dell'atterraggio dritto: a + b·(secondi in aria), al massimo c
  sbanda: 0.6, sbandaVel: 0.7,    // atterraggio storto: quanto dura e quanta velocità resta
  buca: 0.5, bucaVel: 0.74,       // una buca presa per terra
  corsia: 7,                      // corsie al secondo (cambiare corsia)
  dash: 0.36, dashVel: 80, dashAttesa: 1.0,     // il dash-ombra: quanto dura, la spinta, la ricarica (e se finisce dentro un veicolo, l'ombra resta finché non ne è uscito)
  caduta: 1.15,                   // quanto dura la caduta prima di ripartire
  // la camioneta
  vCaccia: 180, accP: 150, frenoP: 320, corsiaP: 2.4,
  elastico: 180, kElastico: 0.3,  // oltre 180 px di distanza accelera (0,3 px/s per px): col gas sempre giù la distanza resta ~280, con le spinte ~380
  fuoriVista: 520,                // più lontana di così (fuori dallo schermo) il traffico non la ferma più: passa, e torna a farsi sentire
  gapRipresa: 300, gapMinCaduta: 150,   // dopo essere stati presi (o morti) / dopo una caduta (al massimo gapRipresa)
  sirenaFin: 600, bagliore: 330,  // da che distanza si sente la sirena, si vede il bagliore
};
const P = PARAMETRI_MOTO;
const MEZZA = 12, MEZZA_P = 31, MONTI = 74;            // ... e la riga dell'orizzonte delle Ande, sullo schermo                         // mezza lunghezza della moto (dal centro al muso) e della camioneta
const ALTO = { buseta: 25, taxi: 15, carro: 15, camion: 28, moto: 20, metroplus: 26, camioneta: 26 };
const SALVA = 'ritorno.guayabal.tutorial.v1';
const fatto = () => { try { return localStorage.getItem(SALVA) === '1'; } catch (e) { return false; } };
const segnaFatto = () => { try { localStorage.setItem(SALVA, '1'); } catch (e) {} };
const stringi = (v, a, b) => Math.max(a, Math.min(b, v));
const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function specchia(c) { const s = tela(c.width, c.height), x = s.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); return s; }
function velato(c, col) { const s = tela(c.width, c.height), x = s.getContext('2d'); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return s; }

const FRASI = [D('FERMA LA MOTO!', 'PARE LA MOTO!'), D('I DOCUMENTI, FIGLIOLO!', 'SUS PAPELES, MIJO!'), D('ACCOSTA!', 'ORILLESE!'),
  D('NON SCAPPARE, AMICO!', 'NO SE ME VUELE, PARCE!'), D('FERMO, IN NOME DELLA LEGGE!', 'ALTO, EN NOMBRE DE LA LEY!')];
const ALTO_LI = D('FERMO LI!', 'ALTO AHI!'), DEPORTATO = D('DEPORTATO!', 'DEPORTADO!');

export function creaMoto(LV, g) {
  const M = LV.moto, Y0 = M.y, DY = M.corsie, vito = g.vito, input = g.input;
  const SEZ = M.sezioni, GATE = M.cancello;
  const yCorsia = (c) => { const a = Math.floor(c), b = Math.min(DY.length - 1, Math.ceil(c)), k = c - a; return Y0 + DY[a] + (DY[b] - DY[a]) * k; };
  // ── gli sprite
  const GIACCA = { colori: { maglia: '#2a3040', magliaOmbra: '#161a26' }, rampe: { maglia: ['#0e1018', '#161a26', '#2a3040', '#465068'] } };   // la giacca nera del sarto
  const SELLE = cuociSella(GIACCA), IN_VOLO = vitoInVolo(GIACCA);
  const MOTO_FERMA = motoSola(), MOTO_SOLA = motoSola('#d42a2a', false);
  const CAMIO = [camioneta(0), camioneta(1)];
  const CONO = spriteCono(), RAMPA = spriteRampa();
  const cache = {};
  const sprite = (specie, col, verso = 1) => {
    const k = `${specie}${col}${verso}`;
    if (!cache[k]) { const c = VEICOLI[specie](col || '#e8473c', true); cache[k] = verso > 0 ? c : specchia(c); }
    return cache[k];
  };
  const scenario = creaScenario(LV);
  const suoni = creaSuoniMoto();

  // ── la moto
  const b = { x: M.parcheggio.x, c: 0, meta: 0, z: 0, vz: 0, v: 0, beccheggio: 0, aria: false, ariaT: 0, sbanda: 0, dashT: 0, dashAttesa: 0, dashLato: 1,
              strada: 0, salto: false, tenuto: { destra: false, sinistra: false }, scie: [], scieT: 0, sobbalzo: 0, frena: false, rampa: null, atterraggio: null };
  let inSella = false, tempo = 0, accensione = 0;
  let caduta = null, presa = null;
  let ultimaRipresa = GATE + 40;
  const riprese = SEZ.flatMap((s) => s.riprese).sort((p, q) => p - q);
  const ciclovie = SEZ.flatMap((s) => s.ciclovia), aperture = SEZ.flatMap((s) => s.aperture);
  const ciclovia = (x) => ciclovie.some(([p, q]) => x > p && x < q);
  const cordolo = (x) => ciclovia(x) && !aperture.some(([p, q]) => x > p && x < q);
  const nCorsie = (x) => (ciclovia(x) ? 4 : 3);
  // gli ostacoli per terra (le buche, i tombini, i rattoppi), e le cose che si muovono (i coni, le rampe del tutorial)
  const buche = SEZ.flatMap((s) => s.ostacoli).filter((o) => o.tipo !== 'cono' && o.tipo !== 'rampa' && o.tipo !== 'conos').map((o) => ({ ...o, x0: o.x - o.w / 2, x1: o.x + o.w / 2, colpito: false }));
  const cose = [];
  const COSE_SEZ = SEZ.flatMap((s) => s.ostacoli).filter((o) => o.tipo === 'cono' || o.tipo === 'rampa' || o.tipo === 'conos');
  const mettiCosa = (tipo, x, corsia, extra = {}) => { const o = { tipo, x, c: corsia, w: tipo === 'rampa' ? 22 : tipo === 'conos' ? extra.w || 40 : 7, colpito: false, volo: null, ...extra }; cose.push(o); return o; };
  for (const o of COSE_SEZ) mettiCosa(o.tipo, o.x, o.corsia, { w: o.w, fisso: true });
  // ── il traffico: le voci delle sezioni compaiono quando Vito ci arriva vicino
  const voci = SEZ.flatMap((s) => s.traffico).map((q) => ({ ...q, nato: false }));
  const veicoli = [];
  function nuovoVeicolo(q, x, corsia, extra = {}) {
    const img = sprite(q.specie, q.colore, 1);
    const v = { specie: q.specie, img, w: img.width, h: img.height, x, c: corsia, v: q.vel, vMax: q.vel, alto: ALTO[q.specie] || 16, clacsonT: 0, fase: Math.random() * 6, ...extra };
    veicoli.push(v); return v;
  }
  let prossimaMoto = 3;                                  // le moto che passano da dietro, veloci, nelle altre corsie
  const oltre = [];                                      // l'altra carreggiata, di là dallo spartitraffico (verso sinistra)
  const OLTRE = [{ y: Y0 - 27, t: 0.5 }, { y: Y0 - 20, t: 1.7 }];
  // ── la camioneta
  const pk = { x: -9999, c: 2, meta: 2, v: 0, stato: 'via', attesa: 0, cambioT: 0, voce: null, megaT: 2, frase: 0, luce: 0, parla: 0 };
  // ── il tutorial
  const conosciuto = fatto();
  const PASSI = [
    { id: 'gas', tasti: ['→'], testo: D('GAS', 'ACELERA') },
    { id: 'freno', tasti: ['←'], testo: D('FRENA FINO A FERMARTI', 'FRENA HASTA PARAR') },
    { id: 'corsia', tasti: ['↑', '↓'], testo: D('CAMBIA CORSIA', 'CAMBIA DE CARRIL') },
    { id: 'salto', tasti: ['SPAZIO'], testo: D('SALTA IL CONO', 'SALTA EL CONO') },
    { id: 'rampa', tasti: ['←', '→'], testo: D('IN ARIA INCLINA: ATTERRA DRITTO', 'EN EL AIRE INCLINA: CAE DERECHO') },
    { id: 'dash', tasti: ['SHIFT'], testo: D("PASSA D'OMBRA TRA LE MACCHINE", 'PASA DE SOMBRA ENTRE LOS CARROS') },
  ];
  const tut = { k: -1, ok: 0, ancora: 0, su: false, giu: false, oggetto: null, aperto: false, via: 0, fermoT: 0, finito: false };
  let cancello = 0;                                      // la talanquera: 0 giù, 1 su
  const cuidador = { x: M.cuidador.x, chiamato: false, voce: null, saluto: 0 };

  function vicinoAllaMoto() { return !inSella && vito.aTerra && Math.abs(vito.x - M.parcheggio.x) < 16 && Math.abs(vito.y - Y0) < 4; }
  // ── salire in moto: col tutorial (la prima volta, o ↓ chi lo vuole rifare), o dritti al cancello (↑, le volte dopo)
  function monta(rifai) {
    if (conosciuto && !rifai) {
      g.dissolvi(() => { inSella = true; posa(GATE - 40, 1); apriCancello(true); tut.finito = true; tut.k = PASSI.length; accensione = 0.5; avviaCaccia(); });
      return;
    }
    inSella = true; posa(M.parcheggio.x, 0); accensione = 0.6; tut.k = 0; tut.ok = 0;
    g.audio.suona('dash', 0.4, 0.5); g.polvere(b.x - 16, Y0, 6, 0.6, ['#c8c8c0', '#a8a8a0', '#e8e8e0']);
    cuidador.voce = { testo: D('BUON VIAGGIO, VITO!', 'QUE LE VAYA BIEN, VITO!'), t: 2.2 }; cuidador.saluto = 2.5;
  }
  function posa(x, corsia) {
    Object.assign(b, { x, c: corsia, meta: corsia, z: 0, vz: 0, v: 0, beccheggio: 0, aria: false, ariaT: 0, sbanda: 0, dashT: 0, rampa: null, scie: [], salto: false });
    sincronizza();
  }
  function sincronizza() {
    vito.x = b.x; vito.y = yCorsia(b.c + (b.dashT > 0 ? b.dashLato * dashK() * 0.5 : 0)) - b.z;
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
    for (const q of veicoli) if (q !== salta && q.c === corsia && q.x + q.w / 2 - 2 > x0 && q.x - q.w / 2 + 2 < x1) return q;
    if (salta !== pk && pk.stato !== 'via' && Math.round(pk.c) === corsia && pk.x + MEZZA_P > x0 && pk.x - MEZZA_P < x1) return pk;
    return null;
  }
  const corsiaMoto = () => Math.round(b.c);

  /* ════════════ un tick ════════════ */
  function aggiorna(dt) {
    tempo += dt;
    aggiornaTraffico(dt); aggiornaOltre(dt); aggiornaCose(dt);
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
      if (vicinoAllaMoto() && (input.appena('su') || (conosciuto && input.appena('giu')))) { input.consuma('salto'); monta(input.appena('giu')); }
      suoni.aggiorna({ sirena: 0, motore: 0 });
      return false;
    }
    if (accensione > 0) accensione -= dt;
    if (presa) aggiornaPresa(dt);
    else if (caduta) aggiornaCaduta(dt);
    else { guida(dt); urti(); if (!tut.finito) tutorial(dt); }
    aggiornaCamioneta(dt);
    // le riprese: l'ultima passata (mai prima dei musicanti o del cancello)
    for (const r of riprese) if (r <= b.x - 20 && r > ultimaRipresa) ultimaRipresa = r;
    if (vito.partenza && vito.partenza.x > ultimaRipresa && vito.partenza.x <= b.x) ultimaRipresa = vito.partenza.x;
    audio(dt);
    if (!caduta) sincronizza();
    return true;
  }

  /* ── la guida ── */
  function guida(dt) {
    const gas = input.tenuto('destra'), frena = input.tenuto('sinistra');
    const vMax = tut.finito || b.x > GATE ? P.vMax : P.vTutorial;
    if (b.dashAttesa > 0) b.dashAttesa -= dt;
    if (b.sbanda > 0) b.sbanda -= dt;
    b.frena = false;
    if (!b.aria) {
      // la velocità: col gas sale (meno vicino al massimo), col freno scende deciso, senza niente cala piano (nel dash è
      // quella dello scatto, e basta)
      if (b.dashT > 0) {}
      else if (gas && !frena) { const k = Math.max(0, 1 - (b.v / vMax) ** 2); b.v += P.acc * k * (b.sbanda > 0 ? 0.45 : 1) * dt; }
      else if (frena) { b.v = Math.max(0, b.v - P.freno * dt); b.frena = b.v > 20; }
      else b.v = Math.max(0, b.v - P.attrito * dt);
      if (b.v > vMax && b.dashT <= 0) b.v = Math.max(vMax, b.v - P.sovraCala * dt);
      if (b.sbanda > 0 && b.dashT <= 0) b.v = Math.min(b.v, vMax * 0.78);
      // il muso: parte con l'impennata (gas da fermo), frenando affonda; per terra torna giù
      const voluto = gas && b.v < 110 && !frena ? 14 * (1 - b.v / 110) : frena && b.v > 30 ? -3 : 0;
      b.beccheggio += (voluto - b.beccheggio) * Math.min(1, dt * (voluto > b.beccheggio ? 9 : 12));
      // la rampa: ci si sale sopra (la z segue le tavole); in cima si vola
      if (b.rampa) {
        const r = b.rampa, k = (b.x + 9 - (r.x - r.w / 2)) / r.w;
        if (k >= 1 || Math.round(b.c) !== r.c) { decolla(P.rampaSpinta[0] + P.rampaSpinta[1] * b.v, P.decolloRampa, true); b.rampa = null; }
        else { b.z = Math.max(0, k) * 7; b.beccheggio = 18; }
      }
      // il saltello
      if (!b.aria && input.inBuffer('salto', 14)) { input.consuma('salto'); decolla(P.salto, P.decolloSalto, false); b.salto = true; g.audio.suona('salto', 0.35, 0.7); }
    } else {
      // in aria: ←/→ inclinano (il muso su, il muso giù); nient'altro
      b.ariaT += dt;
      const [avanti, indietro] = inclina();
      if (indietro) b.beccheggio += P.inclina * dt; if (avanti) b.beccheggio -= P.inclina * dt;
      b.beccheggio = stringi(b.beccheggio, -40, 40);
      const tenuto = b.salto && input.tenuto('salto') && b.vz > 0;
      b.vz -= P.gravita * (tenuto ? P.tenuto : 1) * dt; b.z += b.vz * dt;
      if (b.z <= 0) atterra();
    }
    // le corsie: una per pressione (anche in aria); addosso a qualcuno no, nel cordolo della ciclovia solo saltando
    const voglio = input.inBuffer('su', 10) ? -1 : input.inBuffer('giu', 10) ? 1 : 0;
    if (voglio) {
      input.consuma(voglio < 0 ? 'su' : 'giu');
      const meta = b.meta + voglio, n = nCorsie(b.x);
      if (meta >= 0 && meta < n) {
        const chi = b.dashT > 0 ? null : occupata(meta, b.x - MEZZA - 14, b.x + MEZZA + 3);
        const muro = (meta === 3 || b.meta === 3) && cordolo(b.x) && b.z < 4;
        if (chi || muro) colpetto(chi);
        else { b.meta = meta; if (voglio < 0) tut.su = true; else tut.giu = true; g.audio.suona('dash', 0.12, 1.6); }
      }
    }
    if (b.meta === 3 && !ciclovia(b.x + 20)) {                // finisce la ciclovia: si rientra (se c'è qualcuno accanto, si rallenta e si aspetta)
      const chi = occupata(2, b.x - MEZZA - 14, b.x + MEZZA + 3);
      if (!chi) b.meta = 2; else b.v = Math.min(b.v, Math.max(0, (chi.v || 0) - 30));
    }
    b.c += Math.sign(b.meta - b.c) * Math.min(Math.abs(b.meta - b.c), P.corsia * dt);
    // il dash-ombra: uno scatto, d'ombra, verso la riga tra due corsie
    if (input.inBuffer('dash', 12) && b.dashAttesa <= 0 && b.dashT <= 0) {
      input.consuma('dash');
      b.dashT = P.dash; b.dashAttesa = P.dashAttesa; b.v = Math.max(b.v, 140) + P.dashVel;
      b.dashLato = b.meta >= nCorsie(b.x) - 1 ? -1 : 1;
      g.ev('dash', { x: b.x, y: yCorsia(b.c), dir: 1 });
    }
    if (b.dashT > 0) {
      b.dashT -= dt; b.scieT -= dt;
      if (b.dashT <= 0) { const c = corsiaMoto(); b.dentro = veicoli.some((q) => q.c === c && b.x + MEZZA + 1 > q.x - q.w / 2 + 2 && b.x - MEZZA < q.x + q.w / 2 - 2); }
      if (b.scieT <= 0) { b.scieT = 0.03; b.scie.push({ x: b.x, y: vito.y, a: angolo(), posa: posaVito(), vita: 0.24 }); }
    }
    for (const s of b.scie) s.vita -= dt;
    b.scie = b.scie.filter((s) => s.vita > 0);
    // avanti
    b.x += b.v * dt; b.strada += b.v * dt;
    // il cancello chiuso: ci si ferma contro (nel tutorial)
    const xc = scenario.xCancello(yCorsia(b.c)) - 2;
    if (!tut.aperto && b.x + MEZZA > xc) { b.x = xc - MEZZA; if (b.v > 20) colpetto(null); b.v = 0; }
    // il fumo dello scarico, le strisciate della frenata
    if (gas && !b.aria && Math.random() < dt * (b.v < 80 ? 14 : 5)) fumo(b.x - 16, yCorsia(b.c) - 4);
    if (b.frena && !b.aria && Math.random() < dt * 30) segni.push({ x: b.x - 9, y: yCorsia(b.c), t: 2.5 });
    if (b.sobbalzo > 0) b.sobbalzo -= dt;
  }
  /* in aria ←/→ inclinano; ma il gas (o il freno) già tenuto staccandosi da terra non conta finché non lo si lascia: chi tiene
     → per andare non si ritrova col muso per terra, e per inclinare basta premere (o ripremere) */
  function inclina() {
    if (!input.tenuto('destra')) b.tenuto.destra = false;
    if (!input.tenuto('sinistra')) b.tenuto.sinistra = false;
    const avanti = input.tenuto('destra') && !b.tenuto.destra, indietro = input.tenuto('sinistra') && !b.tenuto.sinistra;
    return avanti && indietro ? [false, false] : [avanti, indietro];
  }
  const ricorda = () => { b.tenuto = { destra: input.tenuto('destra'), sinistra: input.tenuto('sinistra') }; };
  function decolla(vz, muso, rampa) {
    ricorda();
    b.aria = true; b.vz = vz; b.ariaT = 0; b.z = Math.max(b.z, 0.5); b.salto = !rampa; b.beccheggio = muso;
    if (rampa) { g.audio.suona('salto', 0.5, 0.6); g.polvere(b.x, yCorsia(b.c), 6, 0.8, ['#d8a058', '#a8743a', '#c8c8c0']); }
  }
  function atterra() {
    const a = b.beccheggio, t = b.ariaT;
    b.z = 0; b.vz = 0; b.aria = false; b.salto = false;
    const y = yCorsia(b.c);
    if (Math.abs(a) <= P.dritto) {
      // dritto: la spinta, la polvere da tutte e due le ruote, un lampo bianco
      const sp = Math.min(P.spinta[2], P.spinta[0] + P.spinta[1] * t);
      b.v = Math.min(P.vMax + P.sovraMax, b.v + sp);
      b.atterraggio = { tipo: 'dritto', t: 0.35 };
      g.polvere(b.x - 9, y, 6, 1.1); g.polvere(b.x + 9, y, 6, 1.1); g.scintille(b.x, y - 2, 8, 0, ['#ffffff', '#fff6c8', '#c8f0ff']);
      g.audio.suona('atterra', 0.45, 1.25); g.audio.suona('dash', 0.3, 1.5); g.cam.trema(1, 0.08);
    } else if (Math.abs(a) <= P.storto) {
      b.atterraggio = { tipo: 'ok', t: 0.2 };
      g.polvere(b.x, y, 5, 0.8); g.audio.suona('atterra', 0.35, 1);
    } else {
      // di muso o di coda: sbanda e rallenta
      b.v *= P.sbandaVel; b.sbanda = P.sbanda; b.atterraggio = { tipo: 'storto', t: 0.5 };
      g.scintille(b.x + (a > 0 ? -12 : 12), y - 1, 10, a > 0 ? -1 : 1); g.polvere(b.x, y, 8, 1.2);
      g.audio.suona('pesante', 0.4, 1.3); g.cam.trema(2, 0.18);
    }
    b.beccheggio = a > 0 ? Math.min(a, 6) : Math.max(a, -6);
    b.sobbalzo = 0.15;
    if (!tut.finito && PASSI[tut.k] && PASSI[tut.k].id === 'rampa' && tut.oggetto && tut.oggetto.saltata) {
      if (b.atterraggio.tipo === 'dritto') passoFatto();
      else { tut.ancora = 1.6; tut.consiglio = a > 0 ? 'giu' : 'su'; tut.oggetto.morta = true; tut.oggetto = null; }   // (col consiglio: il muso era su o giù)
    }
  }
  /* il colpetto: contro qualcuno cambiando corsia, contro il cancello, contro le macchine del tutorial */
  function colpetto(chi) {
    b.sbanda = Math.max(b.sbanda, 0.25); g.audio.suona('rimbalzo', 0.4, 1.2); g.cam.trema(1, 0.1);
    if (chi && chi !== pk) g.ambiente.clacson(0.6, -0.2);
  }

  /* ── gli urti: i veicoli nella propria corsia, le buche, i tombini, i coni ── */
  function urti() {
    const c = corsiaMoto(), x0 = b.x - MEZZA, x1 = b.x + MEZZA + 1;
    const ombra = b.dashT > 0 || b.dentro;
    if (b.dentro && !veicoli.some((q) => q.c === c && x1 > q.x - q.w / 2 + 2 && x0 < q.x + q.w / 2 - 2)) b.dentro = false;   // uscito dal veicolo: l'ombra finisce
    if (!ombra) {
      for (const q of veicoli) if (q.c === c && b.z < q.alto - 2 && x1 > q.x - q.w / 2 + 2 && x0 < q.x + q.w / 2 - 2) {
        if (!tut.finito || q.parcheggiata) { b.x = q.x - q.w / 2 + 2 - MEZZA - 3; b.v = 0; colpetto(q); return; }
        cadi(); return;
      }
      if (pk.stato !== 'via' && Math.round(pk.c) === c && b.z < ALTO.camioneta - 2 && x1 > pk.x - MEZZA_P + 2 && x0 < pk.x + MEZZA_P - 2) {
        if (pk.stato === 'reten') { b.x = pk.x - MEZZA_P + 2 - MEZZA - 3; b.v = 0; colpetto(pk); if (!pk.voce) parlaCamioneta(ALTO_LI, 1.6); return; }   // ferma al retén: un colpetto (parte quando Vito le passa davanti)
        prendi(); return;
      }
    }
    // per terra: le ruote sopra le buche e i tombini
    if (!b.aria && !ombra) {
      for (const o of buche) if (!o.colpito && o.corsia === c && o.tipo !== 'parche') {
        const sopra = (w) => w > o.x0 + 2 && w < o.x1 - 2;
        if (!sopra(b.x + 9) && !sopra(b.x - 9)) continue;
        o.colpito = true;
        if (o.tipo === 'tombino') { cadi(); return; }
        // la buca: il sobbalzo, sbanda, rallenta
        b.v *= P.bucaVel; b.sbanda = Math.max(b.sbanda, P.buca); b.aria = true; b.vz = 70; b.z = 0.5; b.ariaT = 0; b.beccheggio = -8; b.salto = false; ricorda();
        g.audio.suona('pesante', 0.35, 1.6); g.polvere(o.x, yCorsia(c), 7, 1, ['#3a3a40', '#5a5a5e', '#8a8a86']); g.cam.trema(1.5, 0.12);
      }
    }
    // i coni e le rampe
    for (const o of cose) {
      if (o.volo || o.morta || o.c !== c) continue;
      const a = o.x - o.w / 2, z = o.x + o.w / 2;
      if (o.tipo === 'rampa') { if (!b.aria && !b.rampa && b.x + 9 > a && b.x + 9 < a + 6 && !ombra) { b.rampa = o; o.saltata = true; } continue; }
      if (b.x + 11 <= a || b.x - 11 >= z) {
        // passato: il cono del tutorial saltato (o schivato)
        if (o.tut && x0 >= z && !o.passato) { o.passato = true; if (o.sopra) passoFatto(); else { o.morta = true; tut.oggetto = null; } }
        continue;
      }
      if (ombra) continue;
      if (b.z > (o.tipo === 'conos' ? 7 : 6)) { o.sopra = true; continue; }    // (i coni alti 8: le ruote ci passano sopra già da 6)
      if (o.tipo === 'conos' && tut.finito) { cadi(); return; }
      // il cono preso: vola via, si rallenta un po'
      o.volo = { vx: b.v * 0.6 + 40, vy: -140, z: 0, giro: 0 }; b.v *= 0.85; b.sbanda = Math.max(b.sbanda, 0.3);
      g.audio.suona('rimbalzo', 0.5, 1.4);
      if (o.tut) { tut.ancora = 1.2; tut.oggetto = null; }
    }
  }

  /* ── la caduta: Vito vola avanti girando, la moto striscia sul fianco con le scintille; poi si riparte ── */
  function cadi() {
    if (caduta || presa) return;
    const y = yCorsia(b.c);
    caduta = { t: 0, x: b.x, y: y - b.z, vx: b.v * 0.55 + 30, vy: -170, giro: 0, mx: b.x, mv: b.v * 0.7, my: y, rip: false };
    vito.vita -= 1; g.ev('ferito', { x: b.x, y: y - 18, pericolo: true }); g.audio.suona('pesante', 0.7, 0.9);
    g.scintille(b.x + 10, y - 6, 16, 0, ['#ffffff', '#ffe066', '#ff9a46']);
    b.v = 0; b.dashT = 0; b.scie = [];
  }
  function aggiornaCaduta(dt) {
    const c = caduta; c.t += dt;
    c.vy += 620 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.giro += dt * 12;
    if (c.y > c.my - 4) { c.y = c.my - 4; c.vy *= -0.3; c.vx *= 0.6; }
    c.mv = Math.max(0, c.mv - 260 * dt); c.mx += c.mv * dt;
    if (c.mv > 20 && Math.random() < dt * 40) g.scintille(c.mx - 6, c.my - 1, 2, -1);
    vito.x = c.x; vito.y = c.y; b.x = c.mx;
    if (c.t > P.caduta && !c.rip) {
      c.rip = true;
      const morto = vito.vita <= 0, gapOra = distanza();
      g.dissolvi(() => {
        if (morto) { vito.vita = vito.vitaMax; g.ev('morto', {}); riparti(vito.partenza.x, P.gapRipresa); }
        else riparti(ultimaRipresa, stringi(gapOra, P.gapMinCaduta, P.gapRipresa));
      });
    }
  }
  /* ── presi: la camioneta accosta, ¡DEPORTADO!, e si torna agli ultimi musicanti ── */
  function prendi() {
    if (presa || caduta) return;
    presa = { t: 0, x: b.x }; b.v = 0; b.dashT = 0; b.scie = [];
    parlaCamioneta(DEPORTATO, 2.4); g.audio.suona('pesante', 0.6, 0.7); g.cam.trema(2, 0.2);
  }
  function aggiornaPresa(dt) {
    presa.t += dt; b.v = 0;
    // la camioneta accosta di fianco (nella corsia accanto), un po' indietro: il funzionario col megafono all'altezza di Vito
    pk.v = 0; pk.x += ((b.x - 4) - pk.x) * Math.min(1, dt * 4); pk.meta = Math.min(2, Math.max(0, corsiaMoto() >= 2 ? corsiaMoto() - 1 : corsiaMoto() + 1));
    pk.c += Math.sign(pk.meta - pk.c) * Math.min(Math.abs(pk.meta - pk.c), P.corsiaP * 1.5 * dt);
    if (presa.t > 2.4 && !presa.rip) {
      presa.rip = true;
      g.dissolvi(() => { vito.vita = vito.vitaMax; g.ev('morto', {}); riparti(vito.partenza.x, P.gapRipresa); });
    }
  }
  /* si riparte da x, fermi nella corsia di mezzo, con la camioneta a gap px dietro; il traffico davanti torna com'era */
  function riparti(x, gap) {
    caduta = null; presa = null;
    posa(x, 1);
    veicoli.length = 0;
    for (const q of voci) q.nato = q.x < x + 260;                    // quelli già sullo schermo no (spunterebbero dal nulla)
    for (const o of buche) if (o.x > x - 40) o.colpito = false;
    for (let i = cose.length - 1; i >= 0; i--) { const o = cose[i]; if (o.fisso) { o.volo = null; o.colpito = false; o.sopra = false; } else cose.splice(i, 1); }
    segni.length = 0;
    ultimaRipresa = x;
    if (pk.stato !== 'via') { pk.stato = 'caccia'; pk.x = x - MEZZA - gap - MEZZA_P; pk.v = 0; pk.c = pk.meta = 1; pk.attesa = 0.9; pk.voce = null; }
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
      case 'rampa': if (!tut.oggetto && tut.ancora <= 0.6 && !b.aria) tut.oggetto = mettiDavanti('rampa', 150, corsia); else if (tut.oggetto && !tut.oggetto.saltata && b.x - MEZZA > tut.oggetto.x + 12) { tut.oggetto.morta = true; tut.oggetto = null; } break;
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
    tut.indietro = true;
    g.dissolvi(() => {
      tut.indietro = false; tut.fermoT = 0;
      for (let i = veicoli.length - 1; i >= 0; i--) if (veicoli[i].parcheggiata) veicoli.splice(i, 1);
      for (let i = cose.length - 1; i >= 0; i--) if (cose[i].tut) cose.splice(i, 1);
      tut.oggetto = null; posa(M.inizioTutorial, 1); camera(0, true);
    });
  }
  function passoFatto() {
    tut.ok = 0.9; g.audio.suona('raccogli', 0.55, 1.3);
    const p = PASSI[tut.k];
    if (tut.oggetto && p.id === 'dash') for (let i = veicoli.length - 1; i >= 0; i--) if (veicoli[i].parcheggiata) veicoli[i].lascia = true;
    tut.oggetto = null;
    tut.prossimo = true;
  }
  function avanzaTutorial() {
    if (!tut.prossimo || tut.ok > 0) return;
    tut.prossimo = false; tut.k++;
    if (tut.k >= PASSI.length) { tut.finito = true; apriCancello(); tut.via = 3.5; g.audio.suona('raccogli', 0.6, 1.6); }
  }

  /* ── il traffico ── */
  function aggiornaTraffico(dt) {
    // nascono le voci quando Vito arriva a 400 px (appena fuori dallo schermo a destra)
    if (inSella) for (const q of voci) if (!q.nato && b.x > q.x - 400) { q.nato = true; if (q.x > b.x + 250) nuovoVeicolo(q, q.x, q.corsia); }
    // le moto da dietro, veloci, nelle corsie dove non sta né Vito né la camioneta
    if (inSella && tut.finito && !caduta && !presa && (prossimaMoto -= dt) <= 0) {
      prossimaMoto = 4 + Math.random() * 4;
      const libere = [0, 1, 2].filter((c) => c !== corsiaMoto() && c !== Math.round(pk.c) && !occupata(c, b.x - 260, b.x - 120));
      if (libere.length) nuovoVeicolo({ specie: 'moto', vel: 245 + Math.random() * 20, colore: ['#e8473c', '#2f7bd6', '#1b1b22'][Math.floor(Math.random() * 3)] }, b.x - 230, libere[Math.floor(Math.random() * libere.length)]);
    }
    for (const q of veicoli) {
      if (q.parcheggiata) { if (q.lascia && Math.abs(q.x - b.x) > 300) q.morto = true; continue; }
      // chi c'è davanti nella sua corsia (un veicolo, la moto, la camioneta): ci si mette dietro
      let gap = Infinity, vd = 0, moto = false;
      for (const o of veicoli) if (o !== q && o.c === q.c && o.x > q.x) { const d = o.x - o.w / 2 - (q.x + q.w / 2); if (d < gap) { gap = d; vd = o.v; } }
      if (inSella && !caduta && corsiaMoto() === q.c && b.x > q.x) { const d = b.x - MEZZA - (q.x + q.w / 2); if (d < gap) { gap = d; vd = b.v; moto = true; } }
      if (pk.stato !== 'via' && Math.round(pk.c) === q.c && pk.x > q.x) { const d = pk.x - MEZZA_P - (q.x + q.w / 2); if (d < gap) { gap = d; vd = pk.v; moto = false; } }
      let meta = q.vMax;
      if (gap < 120) meta = Math.min(meta, Math.max(0, vd + (gap - 12) * 1.6));
      q.v += stringi(meta - q.v, -300 * dt, 110 * dt); q.x += q.v * dt;
      if (moto && gap < 30 && q.v < q.vMax - 30 && (q.clacsonT -= dt) <= 0) { q.clacsonT = 1.8 + Math.random(); g.ambiente.clacson(0.5, -0.4); }
    }
    // si tolgono lontano: dietro a Vito e alla camioneta, o molto avanti
    const dietro = Math.min(b.x, pk.stato !== 'via' ? pk.x : b.x) - 360;
    for (let i = veicoli.length - 1; i >= 0; i--) { const q = veicoli[i]; if (q.morto || q.x < dietro || q.x > b.x + 900) veicoli.splice(i, 1); }
  }
  function aggiornaOltre(dt) {                                       // l'altra carreggiata: di là, verso sinistra, nella foschia
    const cx = g.cam.x;
    for (const o of OLTRE) if ((o.t -= dt) <= 0) {
      o.t = 1.1 + Math.random() * 2.4;
      const sp = ['taxi', 'taxi', 'carro', 'buseta', 'moto', 'camion'][Math.floor(Math.random() * 6)], col = ['#e8473c', '#2f7bd6', '#f4f0ea', '#3aa85a', '#f08a24'][Math.floor(Math.random() * 5)];
      const img = velato(sprite(sp, col, -1), 'rgba(150,170,196,0.42)');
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

  /* ── la camioneta: dietro, a elastico; il traffico la ferma; cambia corsia per stare dietro a Vito ── */
  function distanza() { return (b.x - MEZZA) - (pk.x + MEZZA_P); }
  function aggiornaCamioneta(dt) {
    pk.luce += dt;
    if (pk.stato === 'via') return;
    if (pk.stato === 'reten') {                                      // ferma al retén: vede Vito che passa
      if (!pk.avvisato && Math.abs(b.x - pk.x) < 130) { pk.avvisato = true; parlaCamioneta(FRASI[1], 1.6); }   // (avvicinandosi: i documenti!)
      if (b.x - MEZZA > pk.x + MEZZA_P + 6) { pk.stato = 'caccia'; pk.attesa = 0.7; parlaCamioneta(ALTO_LI, 1.8); pk.megaT = 4; }   // Vito le passa davanti
      return;
    }
    const gap = distanza();
    let vT = P.vCaccia;
    if (gap > P.elastico) vT += (gap - P.elastico) * P.kElastico;
    if (caduta) vT *= 0.6;
    if (presa) return;
    if (pk.attesa > 0) { pk.attesa -= dt; vT = 0; }
    // chi c'è davanti nella sua corsia
    const c = Math.round(pk.c);
    let davanti = null, dg = Infinity;
    for (const q of veicoli) if (q.c === c && q.x > pk.x) { const d = q.x - q.w / 2 - (pk.x + MEZZA_P); if (d > -10 && d < dg) { dg = d; davanti = q; } }
    if (gap > P.fuoriVista) davanti = null;                          // fuori dallo schermo: si fa largo
    if (davanti && dg < 80) vT = Math.min(vT, Math.max(0, davanti.v + (dg - 12) * 2.2));
    // la corsia: quella di Vito (la ciclovia no: lì resta accanto); se è chiusa davanti, un'altra libera
    if ((pk.cambioT -= dt) <= 0 && Math.abs(pk.c - pk.meta) < 0.05) {
      const voluta = Math.min(2, corsiaMoto());
      const libera = (k) => !occupata(k, pk.x - MEZZA_P - 16, pk.x + MEZZA_P + 50, pk);
      let meta = pk.meta;
      if (voluta !== pk.meta && libera(voluta) && Math.abs(voluta - pk.meta) === 1) meta = voluta;
      else if (voluta !== pk.meta && Math.abs(voluta - pk.meta) === 2 && libera(1)) meta = 1;
      else if (davanti && dg < 60 && davanti.v < vT + 1) { for (const k of [pk.meta - 1, pk.meta + 1]) if (k >= 0 && k <= 2 && libera(k)) { meta = k; break; } }
      if (meta !== pk.meta) { pk.meta = meta; pk.cambioT = 0.7; }
    }
    pk.c += Math.sign(pk.meta - pk.c) * Math.min(Math.abs(pk.meta - pk.c), P.corsiaP * dt);
    pk.v += stringi(vT - pk.v, -P.frenoP * dt, P.accP * dt); pk.x += pk.v * dt;
    // il megafono, quando è vicina
    if ((pk.megaT -= dt) <= 0 && gap < 220 && !caduta) { pk.megaT = 3.6 + Math.random(); parlaCamioneta(FRASI[pk.frase++ % FRASI.length]); }
    // presa: la raggiunge (d'ombra no)
    if (gap <= 0 && gap > -2 * MEZZA_P && b.dashT <= 0 && !b.dentro && !caduta && tut.finito) prendi();
  }

  /* ── i suoni: la sirena (forte e acuta quando è vicina), il motore della GN ── */
  function audio() {
    const gap = pk.stato === 'caccia' ? distanza() : pk.stato === 'reten' ? 260 : Infinity;
    const k = Math.max(0, 1 - gap / P.sirenaFin);
    suoni.aggiorna({ sirena: presa ? 0.9 : k, vicino: Math.max(0, 1 - gap / 300), motore: caduta || presa ? 0 : 1, giri: b.v / P.vMax, gas: input.tenuto('destra') && !b.aria, aria: b.aria });
  }

  /* ════════════ la camera: Vito a sinistra quando va forte (si vede cosa arriva) ════════════ */
  let avanti = 0;
  const unione = () => { const r = g.STANZE; return { x0: Math.min(...r.map((s) => s.x0)), x1: Math.max(...r.map((s) => s.x1)), y0: r[0].y0, y1: r[0].y1 }; };
  let U = null;
  function camera(dt, subito = false) {
    U = U || unione();
    const gap = pk.stato === 'caccia' ? distanza() : Infinity;
    const voluto = stringi(b.v * 0.42, 0, 88) - (gap < 120 ? 22 : 0);
    avanti = subito ? voluto : avanti + (voluto - avanti) * Math.min(1, dt * 1.6);
    const cx = caduta ? caduta.x : b.x;
    g.cam.x = stringi(cx + avanti - L / 2, U.x0, U.x1 - L);
    g.cam.y = stringi(Y0 - 16 - A * 0.55, U.y0, U.y1 - A);
    if (g.cam.scossaT > 0) g.cam.scossaT -= dt;
  }

  /* ════════════ il disegno ════════════ */
  const segni = [];                                                  // le strisciate della frenata sull'asfalto
  const fumi = [];
  function fumo(x, y) { fumi.push({ x, y, t: 0.6, r: 1 }); }
  function posaVito() {
    if (b.aria) { const [avanti, indietro] = inclina(); return indietro ? 'indietro' : avanti ? 'avanti' : 'dritto'; }
    return b.frena || b.beccheggio > 6 ? 'indietro' : 'dritto';
  }
  function angolo() {
    let a = b.beccheggio;
    if (b.sbanda > 0) a += Math.sin(tempo * 40) * 6 * Math.min(1, b.sbanda / 0.3);
    if (accensione > 0) a += Math.sin(tempo * 50) * 2;
    return stringi(Math.round(a / 5) * 5, -30, 30);
  }
  // dove va disegnato il perno della sella (il centro della moto all'altezza dei mozzi), con la ruota giusta per terra
  function perno(x, terra, z, a) {
    const r = Math.abs(a) * Math.PI / 180, su = b.aria || z > 0.5 ? z + SELLA.perno : 9 * Math.sin(r) + SELLA.perno * Math.cos(r);
    return [x, terra - su];
  }
  function disegnaSella(ctx, v, x, y0, a, nome, ombra, alfa = 1) {
    const giro = Math.floor(b.strada / 5) % 2, s = SELLE[nome][giro][a][ombra ? 'ombra' : 'vero'];
    if (alfa < 1) ctx.globalAlpha = alfa;
    ctx.drawImage(s, Math.round(x - v.x - SELLA.cx), Math.round(y0 - v.y - (SELLA.cy - SELLA.perno)));
    ctx.globalAlpha = 1;
  }
  function ombraTerra(ctx, v, x, y, w, k = 0.35) {
    ctx.fillStyle = `rgba(16,10,26,${k})`; ctx.fillRect(Math.round(x - w / 2 - v.x), Math.round(y - 1 - v.y), Math.round(w), 2); ctx.fillRect(Math.round(x - w / 2 + 2 - v.x), Math.round(y + 1 - v.y), Math.round(w - 4), 1);
  }

  /* lo sfondo (i palazzi, l'altra carreggiata), i musicanti, lo spartitraffico e la strada, le buche */
  function disegnaFondo(ctx, v, t, aggancio = {}) {
    // le Ande dietro i capannoni (quelle dello sfondo stanno troppo in basso: qui la strada è bassa e i palazzi alti), con
    // la foschia di mezzogiorno
    if (g.sfondo) for (const a of g.sfondo.ande) {
      if (a.fascia < 1) continue;
      const c = a.tela, w = c.width, y = MONTI - 78 + (3 - a.fascia) * 4;
      let x = -Math.round((v.x * a.f) % w); if (x > 0) x -= w;
      for (; x < L; x += w) ctx.drawImage(c, x, y);
      ctx.fillStyle = `rgba(200,222,240,${0.22 - a.fascia * 0.05})`; ctx.fillRect(0, y + 60, L, 40);
    }
    scenario.disegna(ctx, v, 'lontano', t);
    if (aggancio.musicanti) aggancio.musicanti();
    ctx.save(); ctx.beginPath(); ctx.rect(GATE - v.x, 0, 1e5, A); ctx.clip();               // (l'altra carreggiata comincia dopo il parqueadero)
    for (const q of oltre) { const sx = Math.round(q.x - q.img.width / 2 - v.x); if (sx > -80 && sx < L + 10) ctx.drawImage(q.img, sx, Math.round(q.y - q.img.height - v.y)); }
    ctx.restore();
    scenario.disegna(ctx, v, 'vicino', t);
    // le buche, i tombini, i rattoppi (a filo dell'asfalto, nella loro corsia)
    for (const o of buche) {
      const sx = Math.round(o.x0 - v.x); if (sx > L + 10 || sx + o.w < -10) continue;
      const y = Math.round(yCorsia(o.corsia) - v.y);
      disegnaBuca(ctx, o, sx, y, t);
    }
    // le strisciate della frenata
    ctx.fillStyle = 'rgba(20,18,24,0.35)';
    for (let i = segni.length - 1; i >= 0; i--) { const s = segni[i]; s.t -= 1 / 60; if (s.t <= 0) { segni.splice(i, 1); continue; } ctx.globalAlpha = Math.min(1, s.t); ctx.fillRect(Math.round(s.x - v.x), Math.round(s.y - v.y), 3, 1); }
    ctx.globalAlpha = 1;
    // la talanquera, quando è lontana dal bordo
    scenario.cancello(ctx, v, cancello, t);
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
    for (const q of veicoli) if (vis(q.x, q.w)) lista.push({ y: yCorsia(q.c), f: () => {
      ombraTerra(ctx, v, q.x, yCorsia(q.c), q.w - 4, 0.3);
      const sy = Math.round(yCorsia(q.c) - q.h - v.y + (q.v > 5 && Math.sin(t * 18 + q.fase) > 0.7 ? -1 : 0));
      ctx.drawImage(q.img, Math.round(q.x - q.w / 2 - v.x), sy);
    } });
    if (pk.stato !== 'via' && vis(pk.x, 64)) lista.push({ y: yCorsia(pk.c), f: () => disegnaCamioneta(ctx, v, t) });
    for (const o of cose) if (!o.morta && vis(o.x, 30)) lista.push({ y: yCorsia(o.c) + 0.1, f: () => {
      const sx = Math.round(o.x - v.x), sy = Math.round(yCorsia(o.c) - v.y);
      if (o.tipo === 'rampa') { ombraTerra(ctx, v, o.x, yCorsia(o.c), 22, 0.25); ctx.drawImage(RAMPA, sx - 12, sy - 10); return; }
      if (o.volo) {
        ctx.save(); ctx.translate(sx, sy - 4 - Math.round(o.volo.z)); ctx.rotate(o.volo.giro); ctx.drawImage(CONO, -4, -6); ctx.restore(); return;
      }
      ombraTerra(ctx, v, o.x, yCorsia(o.c), 8, 0.3);
      if (o.tipo === 'conos') for (let k = 0; k < o.w; k += 9) ctx.drawImage(CONO, sx - Math.round(o.w / 2) + k - 1, sy - 9);
      else ctx.drawImage(CONO, sx - 4, sy - 9);
    } });
    // il cuidador (dietro la prima fila) e la GN parcheggiata
    if (vis(cuidador.x, 30)) lista.push({ y: Y0 - 2, f: () => {
      const s = SPRITE_CUIDADOR[cuidador.saluto > 0 || !inSella ? Math.floor(t * 4) % 2 : 2];
      ctx.drawImage(s, Math.round(cuidador.x - 16 - v.x), Math.round(Y0 - 2 - 30 - v.y));
    } });
    if (!inSella) lista.push({ y: Y0, f: () => { ombraTerra(ctx, v, M.parcheggio.x, Y0, 26); ctx.drawImage(MOTO_FERMA, Math.round(M.parcheggio.x - 18 - v.x), Math.round(Y0 - 24 - v.y)); } });
    else lista.push({ y: caduta ? caduta.my : yCorsia(b.c) + 0.05, f: () => disegnaMoto(ctx, v, t) });
    lista.sort((p, q) => p.y - q.y);
    for (const d of lista) d.f();
    // il fumo dello scarico
    for (let i = fumi.length - 1; i >= 0; i--) {
      const f = fumi[i]; f.t -= 1 / 60; f.x -= 8 / 60; f.y -= 10 / 60; f.r += 3 / 60;
      if (f.t <= 0) { fumi.splice(i, 1); continue; }
      ctx.fillStyle = `rgba(210,210,206,${(f.t * 0.7).toFixed(2)})`; const r = Math.round(f.r); ctx.fillRect(Math.round(f.x - v.x) - r, Math.round(f.y - v.y) - r, r * 2 + 1, r * 2);
    }
  }
  function disegnaMoto(ctx, v, t) {
    if (caduta) {
      // la moto che striscia sul fianco, e Vito che vola girando
      const c = caduta;
      // la moto: s'impenna di colpo, poi va giù sul fianco (schiacciata: la si vede da sopra) e striscia
      const k = Math.min(1, c.t / 0.25), giu = Math.min(1, Math.max(0, (c.t - 0.18) / 0.2));
      ombraTerra(ctx, v, c.mx, c.my, 26);
      ctx.save(); ctx.translate(Math.round(c.mx - v.x), Math.round(c.my - v.y)); ctx.rotate(-0.5 * Math.sin(k * Math.PI) * (1 - giu)); ctx.scale(1, 1 - giu * 0.55);
      ctx.drawImage(MOTO_SOLA, -18, -24); ctx.restore();
      // Vito che vola avanti girando
      ombraTerra(ctx, v, c.x, c.my, 12);
      ctx.save(); ctx.translate(Math.round(c.x - v.x), Math.round(c.y - 10 - v.y)); ctx.rotate(c.giro); ctx.drawImage(IN_VOLO, -15, -20); ctx.restore();
      return;
    }
    const a = angolo(), terra = yCorsia(b.c + (b.dashT > 0 ? b.dashLato * dashK() * 0.5 : 0)), nome = posaVito();
    ombraTerra(ctx, v, b.x, yCorsia(b.c), b.aria ? Math.max(12, 26 - b.z * 0.6) : 26, b.aria ? 0.25 : 0.35);
    for (const s of b.scie) { const [px, py] = perno(s.x, s.y, 0, 0); disegnaSella(ctx, v, px, py, s.a, s.posa, true, s.vita / 0.24 * 0.5); }
    if (b.v > P.vMax + 8 && b.dashT <= 0) {                           // oltre il massimo (la spinta): le righe del vento
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; const k = Math.min(1, (b.v - P.vMax) / P.sovraMax);
      for (let n = 0; n < 3; n++) { const ph = (b.strada * 0.9 + n * 23) % 40; ctx.fillRect(Math.round(b.x - 22 - ph - v.x), Math.round(terra - 7 - n * 6 - b.z - v.y), Math.round(4 + k * 6), 1); }
    }
    const sob = b.sobbalzo > 0 ? 1 : 0;
    const [px, py] = perno(b.x, terra + sob, b.z, a);
    disegnaSella(ctx, v, px, py, a, nome, b.dashT > 0);
    if (b.atterraggio && (b.atterraggio.t -= 1 / 60) > 0 && b.atterraggio.tipo === 'dritto') {   // le righe di velocità dell'atterraggio dritto
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      for (let k = 0; k < 3; k++) ctx.fillRect(Math.round(b.x - 30 - k * 6 - (1 - b.atterraggio.t / 0.35) * 20 - v.x), Math.round(terra - 6 - k * 5 - v.y), 8, 1);
    }
  }
  function disegnaCamioneta(ctx, v, t) {
    const y = yCorsia(pk.c), x = Math.round(pk.x - CAMIONETA.w / 2 - v.x), sy = Math.round(y - CAMIONETA.terra - 1 - v.y + (pk.v > 5 && Math.sin(t * 16) > 0.75 ? -1 : 0));
    ombraTerra(ctx, v, pk.x, y, 58, 0.3);
    const parla = pk.parla > 0 && Math.floor(t * 6) % 2;
    ctx.drawImage(CAMIO[parla ? 1 : 0], x, sy);
    if (pk.parla > 0) {                                               // il megafono che urla: le onde davanti alla bocca
      ctx.fillStyle = '#fbf6e8'; const bx = x + CAMIONETA.bocca[0] + 2, by = sy + CAMIONETA.bocca[1] + 2 - (parla ? 1 : 0), k = Math.floor(t * 8) % 3;
      for (let n = 0; n < 2; n++) { const r = 2 + ((k + n * 2) % 4); for (let j = -r; j <= r; j++) if (Math.abs(j) > r / 3) ctx.fillRect(bx + r, by + j, 1, 1); }
    }
    // la barra delle luci: rosso e blu a turno
    const fase = Math.floor(pk.luce * 6) % 2, bx = x + CAMIONETA.barra.x, by = sy + CAMIONETA.barra.y;
    ctx.fillStyle = fase ? '#ff4a3a' : '#7a2a2a'; ctx.fillRect(bx, by, 7, 1); ctx.fillStyle = fase ? '#2a3a7a' : '#4a8aff'; ctx.fillRect(bx + 7, by, 7, 1);
    ctx.globalAlpha = 0.35; ctx.fillStyle = fase ? '#ff4a3a' : '#4a8aff'; ctx.fillRect(bx + (fase ? -2 : 7), by - 2, 9, 4); ctx.globalAlpha = 1;
  }

  /* sopra la strada: il bagliore rosso e blu sul bordo sinistro, il megafono, la nuvoletta del cuidador */
  function disegnaSopra(ctx, v, t) {
    if (cuidador.voce && Math.abs(cuidador.x - v.x - L / 2) < L / 2 + 20) g.nuvoletta(cuidador.voce.testo, cuidador.x - v.x, Y0 - 34 - v.y);
    if (pk.stato === 'via') return;
    const gap = pk.stato === 'caccia' ? distanza() : 400;
    const k = presa ? 1 : Math.max(0, 1 - gap / P.bagliore);
    if (k > 0.01) {
      const fase = Math.floor(t * 5) % 2, col = fase ? [255, 50, 40] : [50, 110, 255], w = Math.round(10 + k * 34);
      const gr = ctx.createLinearGradient(0, 0, w, 0);
      gr.addColorStop(0, `rgba(${col},${(0.55 * k).toFixed(2)})`); gr.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = gr; ctx.fillRect(0, 0, w, A);
    }
    if (pk.voce) {
      const sx = pk.x + 18 - v.x, sy = yCorsia(pk.c) - CAMIONETA.terra - v.y;
      if (sx > -10) g.nuvoletta(pk.voce.testo, Math.min(L - 4, sx + 4), sy - 2);
      else if (gap < 260) {                                           // fuori dallo schermo: la voce arriva da sinistra
        g.nuvoletta(pk.voce.testo, 6, Y0 - 44 - v.y, 1);
        ctx.fillStyle = '#fbf6e8'; ctx.fillRect(1, Math.round(Y0 - 49 - v.y), 2, 3);
      }
    }
  }
  /* l'HUD: l'istruzione del tutorial in alto (coi tasti), ¡DEPORTADO! */
  const FRECCE = { '→': ['00100', '00110', '11111', '00110', '00100'], '←': ['00100', '01100', '11111', '01100', '00100'], '↑': ['00100', '01110', '11111', '00100', '00100'], '↓': ['00100', '00100', '11111', '01110', '00100'] };
  function tasto(ctx, t, x, y, acceso) {
    const freccia = FRECCE[t], testo = freccia ? '' : (t === 'SPAZIO' ? (input.padUsato ? 'A' : tr('SPAZIO', 'ESPACIO')) : t === 'SHIFT' ? (input.padUsato ? 'B' : 'SHIFT') : t);
    const w = freccia ? 9 : testo.length * 4 + 3;
    ctx.fillStyle = '#1b1426'; ctx.fillRect(x, y, w, 10);
    ctx.fillStyle = acceso ? '#ffe066' : '#4a4262'; ctx.fillRect(x + 1, y, w - 2, 8); ctx.fillStyle = acceso ? '#fff6c0' : '#6a6280'; ctx.fillRect(x + 1, y, w - 2, 1);
    ctx.fillStyle = acceso ? '#b08a20' : '#2e2840'; ctx.fillRect(x + 1, y + 8, w - 2, 1);
    const col = acceso ? '#1b1426' : '#e8e0d0';
    if (freccia) { ctx.fillStyle = col; freccia.forEach((r, j) => { for (let i = 0; i < 5; i++) if (r[i] === '1') ctx.fillRect(x + 2 + i, y + 2 + j - 1, 1, 1); }); }
    else scrivi(ctx, testo, x + 2, y + 2, col);
    return w;
  }
  function riga(ctx, tasti, testo, y, stato) {                        // stato: 0 da fare, 1 fatto (la spunta), 2 di nuovo (rosso)
    const t = tx(testo), larghe = tasti.map((k) => (FRECCE[k] ? 9 : (k === 'SPAZIO' ? (input.padUsato ? 'A' : tr('SPAZIO', 'ESPACIO')) : k === 'SHIFT' ? (input.padUsato ? 'B' : 'SHIFT') : k).length * 4 + 3));
    const w = larghe.reduce((p, q) => p + q + 2, 0) + 3 + t.length * 4 + (stato === 1 ? 10 : 0) + 6, x0 = Math.round(L / 2 - w / 2);
    ctx.fillStyle = stato === 1 ? 'rgba(20,60,24,0.88)' : stato === 2 ? 'rgba(80,16,20,0.88)' : 'rgba(16,12,26,0.85)'; ctx.fillRect(x0, y, w, 14);
    ctx.fillStyle = stato === 1 ? '#7cff3a' : stato === 2 ? '#ff5a4a' : '#e4b33c'; ctx.fillRect(x0, y + 13, w, 1);
    let x = x0 + 3;
    const acceso = stato === 0 && tasti.some((k) => tastoTenuto(k));
    for (const k of tasti) { x += tasto(ctx, k, x, y + 2, acceso || (stato === 0 && Math.floor(tempo * 2) % 2 === 0)) + 2; }
    x += 3; scrivi(ctx, t, x, y + 4, stato === 1 ? '#c8ffa0' : '#f4efe2'); x += t.length * 4 + 2;
    if (stato === 1) { ctx.fillStyle = '#7cff3a'; for (const [i, j] of [[0, 3], [1, 4], [2, 5], [3, 4], [4, 3], [5, 2], [6, 1]]) ctx.fillRect(x + i, y + 3 + j, 1, 2); }
  }
  const tastoTenuto = (k) => ({ '→': input.tenuto('destra'), '←': input.tenuto('sinistra'), '↑': input.tenuto('su'), '↓': input.tenuto('giu'), SPAZIO: input.tenuto('salto'), SHIFT: input.tenuto('dash') }[k]);
  function disegnaHUD(ctx, v, t) {
    if (presa) {                                                      // ¡DEPORTADO!: le bande del cinema e la scritta grande
      const k = Math.min(1, presa.t / 0.4), h = Math.round(18 * k);
      ctx.fillStyle = '#05030a'; ctx.fillRect(0, 0, L, h); ctx.fillRect(0, A - h, L, h);
      if (presa.t > 0.3) {
        const w = tx(DEPORTATO).length * 12 + 16;
        ctx.fillStyle = 'rgba(8,5,16,0.82)'; ctx.fillRect(Math.round(L / 2 - w / 2), 48, w, 25); ctx.fillStyle = '#ff4a3a'; ctx.fillRect(Math.round(L / 2 - w / 2), 48, w, 1); ctx.fillRect(Math.round(L / 2 - w / 2), 72, w, 1);
        g.testoGrande(tx(DEPORTATO), L / 2, 53, Math.floor(t * 6) % 2 ? '#ff4a3a' : '#ffffff', 3);
      }
      return;
    }
    if (!inSella) {
      if (vicinoAllaMoto()) {
        if (conosciuto) { riga(ctx, ['↑'], D('SALI E PARTI SUBITO', 'SUBETE Y ARRANCA YA'), 4, 0); riga(ctx, ['↓'], D('SALI E RIPASSA I COMANDI', 'SUBETE Y REPASA LOS CONTROLES'), 20, 0); }
        else riga(ctx, ['↑'], D('SALI SULLA MOTO', 'SUBETE A LA MOTO'), 4, 0);
      }
      return;
    }
    if (!tut.finito) {
      const p = PASSI[tut.k]; if (!p) return;
      riga(ctx, p.tasti, p.testo, 4, tut.ok > 0 ? 1 : tut.ancora > 0 ? 2 : 0);
      if (tut.ancora > 0 && tut.ok <= 0) {
        const a = p.id === 'rampa' && tut.consiglio ? (tut.consiglio === 'giu' ? tr('MUSO IN SU: IN ARIA PREMI →', 'NARIZ ARRIBA: EN EL AIRE OPRIME →') : tr('MUSO IN GIU: IN ARIA PREMI ←', 'NARIZ ABAJO: EN EL AIRE OPRIME ←')) : tr('ANCORA UNA VOLTA', 'OTRA VEZ');
        const parti = a.split(/([←→])/), w = parti.reduce((s, q) => s + (FRECCE[q] ? 6 : q.length * 4), 0), x0 = Math.round(L / 2 - w / 2);
        ctx.fillStyle = 'rgba(16,12,26,0.7)'; ctx.fillRect(x0 - 3, 19, w + 6, 9);
        let xx = x0; for (const q of parti) { if (FRECCE[q]) { ctx.fillStyle = '#ff8a7a'; FRECCE[q].forEach((r, j) => { for (let i = 0; i < 5; i++) if (r[i] === '1') ctx.fillRect(xx + i, 21 + j, 1, 1); }); xx += 6; } else { scrivi(ctx, q, xx, 21, '#ff8a7a'); xx += q.length * 4; } }
      }
      const n = `${tut.k + 1}/${PASSI.length}`; scrivi(ctx, n, L - n.length * 4 - 6, 8, '#b9b2cc');
    } else if (tut.via > 0 && b.x < GATE + 40) riga(ctx, ['→'], D('VAI! LA SBARRA E APERTA', 'DALE! LA TALANQUERA ESTA ABIERTA'), 4, 0);
  }

  return {
    get inSella() { return inSella; }, aggiorna, camera, disegnaFondo, disegnaStrada, disegnaSopra, disegnaHUD,
    muto() { suoni.aggiorna({ sirena: 0, motore: 0 }); },
    get vicinoAllaMoto() { return vicinoAllaMoto(); },
    // per i test e per tarare
    stato: { b, pk, veicoli, cose, buche, tut, PASSI, get caduta() { return caduta; }, get presa() { return presa; }, get distanza() { return pk.stato === 'caccia' ? distanza() : null; },
             get ultimaRipresa() { return ultimaRipresa; }, yCorsia, cordolo, ciclovia, riparti, P },
  };
}
