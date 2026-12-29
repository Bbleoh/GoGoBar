/* ════════════════════════════════════════════════════════════════
   RESIDENT CREVIL: MORTE SUL GREPPO — prototipo
   Notte nei boschi di Capricchia (Amatrice). Guerrino ti porta alla
   Fonticella Petri, si stanca e si mette a prendere a pugni un albero.
   Tu cerchi i 10 fogli. Dopo qualche minuto nel bosco arriva Papi,
   alto tre metri: se ti prende, ricominci dall'ultimo foglio.

   Mappa: il quadrato vero di 1300 m centrato su 42.6263 N, 13.3445 E, rimpicciolito a metà in tutte
   e tre le direzioni (SCALA): nel gioco è largo 650 m e le pendenze restano quelle vere.
   Coordinate di gioco: x = est (m), z = sud (m), y = quota di gioco (quota vera × SCALA).
   File in mappa/ (in misure vere): terreno.bin (quote, griglia 261x261 ogni 5 m, uint16 in 5 cm sopra
   i 1000 m), bosco.png (densità alberi), colori.jpg (colore del suolo), osm.json (case, strade, fossi).
   Prova veloce: ?veloce (attese corte).
════════════════════════════════════════════════════════════════ */
import * as THREE from 'three';
import { GLTFLoader } from './lib/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from './lib/addons/libs/meshopt_decoder.module.js';
import { mergeGeometries } from './lib/addons/utils/BufferGeometryUtils.js';
import { ritargetta } from './animazioni-papi.js?v=3';
import { creaPoseCaro, SALTO, voloCaro } from './animazioni-caro.js?v=2';
import { creaRoncola } from './roncola.js?v=9';
import { creaBraccio, creaLuce, materiale, PRESE } from './braccia.js?v=5';
import { creaGore } from './gore.js?v=2';
import { creaFerita } from './ferita.js?v=1';
import { creaTrofei } from './trofei.js?v=1';
import { creaComandi } from './comandi.js?v=2';
import { creaBoss, PAVIMENTO, RAGGI_RAG } from './boss.js?v=6';
import { creaPulviscolo } from './pulviscolo.js?v=1';
import { arreda, tele, uvMetri } from './casa.js?v=2';
import { creaAppesi } from './appesi.js?v=2';
import { creaManiGreppo } from './mani-greppo.js?v=2';
import { creaGraffito, creaStatua, CORTE, fessura } from './chicche.js?v=2';
import { creaFinale } from './finale.js?v=3';
import { URLO } from './fumo.js?v=2';
import { creaFeticci } from './feticci.js?v=6';
import { creaVocePapi, FILE_VOCE } from './voce-papi.js?v=1';
import { MODI, modoValido, modoDopo, creaSegnale } from './modi.js?v=1';
import { creaRive, maglieRive } from './rive.js?v=1';
import { creaArredo } from './arredo.js?v=2';
import { PEZZI, GIRO, INIZIO_GIRO, CANALE_DIRETTA, caricaMix, lineare } from './mix.js?v=18';

import { creaRecinto } from './recinto.js?v=1';

const VELOCE = /veloce/.test(location.search);
const DEMO = /[?&]demo/.test(location.search);   // le pagine di prova: non toccano il salvataggio né la classifica di chi gioca
const DEV = /[?&]dev\b/.test(location.search);   // modalità dev provvisoria (Leo, 17/11): con ?dev, V per volare
const PROVA = { congela: false, tempo: 1, scena: null };   // per i test: ferma la storia (Guerrino e Papi), accelera il tempo; scena = 'bimba' o 'caro': c'è solo lei/lui (pagine di prova)
const SCALA = 0.5;   // quanto è rimpicciolita la mappa vera
const HALF = 650 * SCALA, N = 261, CELLA = 5 * SCALA, LIMITE = 615 * SCALA, FERMO_BORDO = LIMITE - 0.2;   // FERMO_BORDO = dove ti fermi tu: non proprio su una riga della griglia, che lì il terreno davanti spariva
const NB = 13;       // il bosco è a blocchi di 50 m
const TOCCO = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
if (TOCCO) document.body.classList.add('tocco');
// le indicazioni dei tasti seguono quello che stai usando: tastiera e mouse, controller o dita
let INGRESSO = TOCCO ? 'tocco' : 'tastiera';
const TASTI = {
  // (Leo, 16/12) sul controller X è la scansione 5G quando il telefono è aperto: lì prendi con RT. (22/12) La roncola solo con RT, mai con X
  prendi: { tastiera: 'E', pad: () => tel.aperto ? 'RT' : 'X', tocco: 'PRENDI' },
  mena: { tastiera: 'clic o E', pad: 'RT', tocco: 'COLPISCI' },
  torcia: { tastiera: 'F', pad: 'LB', tocco: '🔦' },
  telefono: { tastiera: 'M', pad: 'Y', tocco: 'GPS' },
  zoom: { tastiera: 'Z', pad: 'RB', tocco: 'tocca' },
  scansione: { tastiera: 'R', pad: 'X', tocco: '5G' },
  salvati: { tastiera: 'SPAZIO', pad: 'A', tocco: '✋' },
  nascondi: { tastiera: 'B', pad: 'B', tocco: 'NASCONDITI' },
  apri: { tastiera: 'E', pad: 'A', tocco: 'APRI' },
  tocca: { tastiera: 'E', pad: 'A', tocco: 'TOCCA' },
};
const tasto = a => { const k = TASTI[a][INGRESSO]; return typeof k === 'function' ? k() : k; };
function usaIngresso(chi) {
  if (chi === INGRESSO) return;
  INGRESSO = chi;
  document.body.classList.remove('in-tastiera', 'in-pad', 'in-tocco'); document.body.classList.add('in-' + chi);
  const pr = document.getElementById('prendi'); if (pr) pr.dataset.cosa = '';   // si riscrive col tasto giusto
}
document.body.classList.add('in-' + INGRESSO);
addEventListener('keydown', () => usaIngresso('tastiera'), true);
let tUltimoTocco = -1e9;   // dopo un tocco il browser finge anche il mouse: per un attimo non gli credo
const mouseVero = () => performance.now() - tUltimoTocco > 1000;
addEventListener('mousedown', () => { if (mouseVero()) usaIngresso('tastiera'); }, true);
addEventListener('mousemove', e => { if (mouseVero() && Math.abs(e.movementX) + Math.abs(e.movementY) > 2) usaIngresso('tastiera'); }, true);
addEventListener('touchstart', () => { tUltimoTocco = performance.now(); usaIngresso('tocco'); }, { capture: true, passive: true });

/* ── testi (Leo li cambierà: sono tutti qui) ── */
const BATTUTE = {
  dieci: ["Dieci foto. L'altra bestia sta su in cima, verso levante: la casa co' le punte."],
  tre: ["Ah, hai trovato tre foto? Dammele.", "Te', pija la roncola."],   // (Leo, 16/12) al terzo foglio; fase 4: fogli → foto
  intro: [
    "Oh, eccote. Tu sei Crivo, giusto? Er fijo de... vabbè, nun importa.",
    "Io so' Guerrino. Stanotte te porto alla Fonticella Petri, che è qui vicino.",
    "Accendi 'sta torcia, va'. Io ar buio ce vedo uguale. Abitudine.",
    "Statte dietro e nun te perde. Qua se so' persi pure i cani da tartufo.",
  ],
  strada: [
    "Da regazzino qua ce venivo a fa' la legna co' mi' padre. Co' la roncola, mica co' 'ste motoseghe.",
    "Senti che silenzio? D'estate ce stanno i grilli. D'inverno... d'inverno ce sto io.",
    "Quell'albero lì l'ho piantato io. Ner cinquantotto. O ner sessantotto. Comunque è venuto storto.",
    "Ahò, piano. C'ho ottantasett'anni, mica venti.",
  ],
  fonte: [
    "Ecco la Fonticella Petri. Fermamose.",
    "Uff... aspetta... nun c'ho più er fiato.",
  ],
  seduto: [
    "Me metto a sede' un attimo sulla Fonticella.",
    "Tu intanto va' a cercà le foto attaccate agli alberi. So' dieci. Trovali tutti prima che arriva l'altra bestia.",
  ],
  sfogo: [
    "Mo' me so' stancato pure d'esse stanco.",
    "'St'albero me guarda storto da quarant'anni. Mo' je faccio vede' io.",
  ],
  pausa: ["Pausa. Er pugno ce l'ho, er fiato no.", "Mezzo minuto e ricomincio, eh.", "Me riposo, ma l'albero nun se ne va."],
  mena: ["Pija questa!", "E questa è pe' mi' cognato!", "Nun me guardà, cerca le foto!", "Quarant'anni che me guardi storto!", "Ahia. Vabbè, continuo.", "Er fiato nun ce l'ho, ma er pugno sì."],
  indietro: ["Daje, che c'hai le gambe de ricotta?", "Ahò, de qua!", "Nun me fa' tornà indietro.", "Sbrighete, che fa freddo."],
  caccia: ["CRIVO! È ARIVATA L'ALTRA BESTIA!"],   // una volta sola a partita (Leo, 27/12)
  cascato: ["Er Vagno Scuro nun perdona. Manco io ce vado più.", "Te l'avevo detto de guardà 'ndo metti i piedi.", "Giù dar Vagno Scuro ce so' cascate pure le capre."],
  preso: ["L'altra bestia è arta quattro metri e mezzo. Tu no.", "L'altra bestia s'è ripresa le foto.", "Guerrino nun ha manco smesso de menà l'albero.", "Te l'avevo detto: nun la guardà fissa.", "L'altra bestia nun corre. L'altra bestia arriva."],
};

/* ── DOM ── */
const $ = id => document.getElementById(id);
const ui = {
  lampo: $('lampo'),
  fogli: $('fogli'), fiato: $('fiato'), prendi: $('prendi'),
  dialogo: $('dialogo'), chi: $('chi'), battuta: $('battuta'), didascalia: $('didascalia'),
  statico: $('statico'), buio: $('buio'), effetti: $('effetti'),
};
function mostra(id, si) { $(id).classList.toggle('nascosto', !si); }
// impostazioni di chi gioca (menu Impostazioni), salvate nel browser
const IMPOSTA = { sens: 1, volume: 1, musica: 1, invertiY: false };
try { Object.assign(IMPOSTA, JSON.parse(localStorage.getItem('residentcrevil.impostazioni') || '{}')); } catch (e) {}
function salvaImpostazioni() { try { localStorage.setItem('residentcrevil.impostazioni', JSON.stringify(IMPOSTA)); } catch (e) {} }
// il controller (Xbox 360 e simili, mappatura standard): letto a ogni fotogramma in leggiPad()
const pad = { x: 0, y: 0, gx: 0, gy: 0, corri: false, attivo: false, prima: [] };

/* ════════ RENDERER E SCENA ════════ */
const canvas = $('scena');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scena = new THREE.Scene();
const NEBBIA = new THREE.Color(0x262a2e);   // nebbia grigia: contro, Papi è una sagoma nera
scena.background = NEBBIA;
scena.fog = new THREE.FogExp2(NEBBIA, 0.034);
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.08, 95);
const camLobby = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 1, 1600);   // la lobby: la mappa dall'alto
scena.add(camera);
// il telefono in mano si disegna a parte, sopra, a piena risoluzione: la mappa sullo schermo deve leggersi
const telCanvas = document.createElement('canvas'); telCanvas.id = 'telefono3d'; canvas.after(telCanvas);
const rendTel = new THREE.WebGLRenderer({ canvas: telCanvas, alpha: true, antialias: false });
rendTel.setPixelRatio(1); rendTel.outputColorSpace = THREE.SRGBColorSpace; rendTel.setClearColor(0x000000, 0);
const scenaTel = new THREE.Scene(), camTel = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.01, 3);
let telDisegnato = false;

/* ── resa da PS1 ──
   Il gioco è disegnato a 270 righe e ingrandito a pixel netti; i vertici scattano sulla griglia dei
   pixel (il tremolio dei poligoni della PS1); i colori sono a 15 bit col retino 4x4; le texture sono
   piccole (64 px) e senza sfumatura fra un pixel e l'altro. */
const PS1 = { altezza: 270, ris: { value: new THREE.Vector2(240, 135) } };
function ps1Shader(sh) {
  sh.uniforms.ps1Ris = PS1.ris;
  sh.vertexShader = 'uniform vec2 ps1Ris;\n' + sh.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\n\tif (gl_Position.w > 0.05) gl_Position.xy = floor(gl_Position.xy / gl_Position.w * ps1Ris + 0.5) / ps1Ris * gl_Position.w;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
	{
		const mat4 retino = mat4(0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);
		ivec2 px = ivec2(mod(gl_FragCoord.xy, 4.0));
		gl_FragColor.rgb = floor(gl_FragColor.rgb * 31.0 + (retino[px.x][px.y] + 0.5) / 16.0) / 31.0;
	}`);
}
function ps1(mat) { mat.onBeforeCompile = ps1Shader; return mat; }
// la mano col telefono sta su una tela a risoluzione doppia: stessa filigrana del bosco, coi pixel grandi come i suoi
PS1.pixTel = { value: 0.5 };
function ps1ShaderMano(sh, grana = 0.22) {
  sh.uniforms.ps1Ris = PS1.ris; sh.uniforms.ps1Pix = PS1.pixTel;
  sh.vertexShader = 'uniform vec2 ps1Ris;\n' + sh.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\n\tif (gl_Position.w > 0.05) gl_Position.xy = floor(gl_Position.xy / gl_Position.w * ps1Ris + 0.5) / ps1Ris * gl_Position.w;');
  sh.fragmentShader = 'uniform float ps1Pix;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
	{
		const mat4 retino = mat4(0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);
		vec2 cella = floor(gl_FragCoord.xy * ps1Pix);
		ivec2 px = ivec2(mod(cella, 4.0));
		float grana = fract(sin(dot(cella, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
		gl_FragColor.rgb *= 1.0 + grana * ${grana.toFixed(2)};
		gl_FragColor.rgb = floor(gl_FragColor.rgb * 31.0 + (retino[px.x][px.y] + 0.5) / 16.0) / 31.0;
	}`);
}
function texPs1(t, sx = 1, sy = sx) {
  t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(sx, sy);
  return t;
}
function ridimensiona() {
  const h = PS1.altezza, w = Math.max(160, Math.round(h * innerWidth / innerHeight));
  renderer.setSize(w, h, false);
  PS1.ris.value.set(w / 2, h / 2);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  { camLobby.aspect = camera.aspect; camLobby.updateProjectionMatrix(); }
  // il telefono a metà strada: pixel il doppio più piccoli del bosco (PS1.altezza), ma sempre pixel
  const hT = Math.min(innerHeight * (devicePixelRatio || 1), PS1.altezza * 2);
  rendTel.setSize(Math.round(hT * innerWidth / innerHeight), hT, false); PS1.pixTel.value = PS1.altezza / hT; camTel.aspect = camera.aspect; camTel.updateProjectionMatrix();
}
ridimensiona();
const cielo = new THREE.HemisphereLight(0x4a5a7a, 0x10120c, 1.1);
scena.add(cielo);
const luna = new THREE.DirectionalLight(0x8090b0, 0.25);
// all'inizio la notte è chiara; più vai avanti più si fa buio: tutto nero dopo 3 minuti nel bosco (o 9 fogli)
const LAMPO = new THREE.Color(0x8a93a8);
const BUIO = { k: 0, chiaro: new THREE.Color(0x262a2e), scuro: new THREE.Color(0x0b0e11) };   // non nero pieno: le sagome degli alberi restano
function aggiornaBuio(dt) {
  const ob = storia === 'intro' || storia === 'strada' || storia === 'fonte' ? 0 : Math.min(1, io.fogli / 9 + io.tempo / 180);
  BUIO.k += (ob - BUIO.k) * Math.min(1, dt / 8);
  const k = BUIO.k;
  NEBBIA.copy(BUIO.chiaro).lerp(BUIO.scuro, k); scena.fog.color.copy(NEBBIA);
  cielo.intensity = 1.1 - k * 0.8 + EV.lampo * 2.4; luna.intensity = 0.25 - k * 0.21 + EV.lampo * 1.5;
  if (EV.lampo > 0) scena.fog.color.lerp(LAMPO, EV.lampo * 0.5);
  ui.lampo.style.opacity = (EV.lampo * 0.4).toFixed(3);
  scena.fog.density = (0.034 + k * 0.01) * (1 + EV.nebbia * 1.7);
}
luna.position.set(-0.4, 1, 0.3);
scena.add(luna);
// la torcia di Crivo
const TORCIA_MAX = 120;
const torcia = new THREE.SpotLight(0xffe6c0, TORCIA_MAX, 48, 0.42, 0.5, 1.25);
torcia.position.set(0.18, -0.12, 0.1);
camera.add(torcia);
torcia.target.position.set(0, -0.6, -6);
camera.add(torcia.target);
const alone = new THREE.PointLight(0xffe6c0, 1.2, 6, 2);   // un po' di luce vicino alle mani
camera.add(alone);

addEventListener('resize', () => {
  ridimensiona();
  controllaOrizzontale();
});

/* ════════ CARICAMENTO ════════ */
const gestore = new THREE.LoadingManager();
gestore.onProgress = (u, fatti, tot) => { $('prog').style.width = Math.round(fatti / tot * 100) + '%'; };
const caricaTex = new THREE.TextureLoader(gestore);
const caricaAudio = new THREE.AudioLoader(gestore);
const caricaFile = new THREE.FileLoader(gestore);
const gltf = new GLTFLoader(gestore);
gltf.setMeshoptDecoder(MeshoptDecoder);

function promessa(loader, url, opz) {
  return new Promise((ok, ko) => loader.load(url, ok, undefined, ko));
}
function immagineDati(url) {
  return promessa(caricaTex, url).then(t => {
    const c = document.createElement('canvas');
    c.width = t.image.width; c.height = t.image.height;
    const g = c.getContext('2d'); g.drawImage(t.image, 0, 0);
    return { w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data };
  });
}
caricaFile.setResponseType('arraybuffer');

// texture da PS1 (Kenney e Poly Haven, CC0): vedi texture/LICENZA.txt
const TEX_PS1 = ['erba', 'terra', 'roccia', 'ciottoli', 'acqua', 'tetto', 'muro', 'corteccia', 'fronde', 'polaroid'], TEX = {};
const SUONI = ['telefono-su', 'telefono-giu', 'portone', 'stanga', 'macerie', 'notte', 'fosso', 'colpo', 'timpano', 'rantolo', 'papi-grido', 'papi-urlo', 'cinghiale-verso', 'cinghiale-galoppo', 'foglio', 'fiatone', 'scricchiolio', 'frasche', 'passi', 'colpi', 'ruggito', 'canto-bimba', 'gore-lama', 'gore-carne', 'gore-spruzzo', 'gore-splatter', 'fendente', 'espiro', 'qte-vento', 'qte-mano', 'qte-presa'];
const buf = {};

const pronto = Promise.all([
  promessa(caricaFile, 'mappa/terreno.bin'),
  immagineDati('mappa/bosco.png'),
  promessa(caricaTex, 'mappa/colori.jpg?v=2'),
  fetch('mappa/osm.json?v=3').then(r => r.json()),
  promessa(gltf, 'modelli/guerrino.glb?v=2'),
  promessa(gltf, 'modelli/roncola.glb').catch(() => null),
  promessa(gltf, 'modelli/papi.glb?v=3'),
  ...TEX_PS1.map(n => promessa(caricaTex, 'texture/ps1/' + n + '.png')),
  ...SUONI.map(s => promessa(caricaAudio, 'sfx/' + s + '.mp3').then(b => { buf[s] = b; }, () => {})),
]).then(([bin, bosco, colori, osm, modello, roncola, modelloPapi, ...resto]) => {
  TEX_PS1.forEach((n, i) => { TEX[n] = texPs1(resto[i]); });
  costruisci(bin, bosco, colori, osm, modello, roncola, modelloPapi, [TEX.corteccia, TEX.fronde]);
  Promise.all([promessa(gltf, 'modelli/mano-telefono.glb'), promessa(gltf, 'modelli/braccio.glb')]).then(([m, b]) => { creaManoTelefono(m); creaBraccia(b); }, e => console.warn('mani non caricate', e));
  promessa(gltf, 'modelli/papi-testa.glb').then(creaTestaPapi, e => console.warn('testa di Papi non caricata', e));
  for (const s of FILE_VOCE) promessa(caricaAudio, 'sfx/' + s + '.mp3').then(b => { buf[s] = b; }, e => console.warn('voce di Papi non caricata', e));
  // i figli di Papi arrivano dopo, mentre giochi già
  Promise.all([promessa(gltf, 'modelli/caro.glb?v=3'), promessa(gltf, 'modelli/bimba.glb?v=3')])
    .then(([c, b]) => { creaFiglio(caro, c); creaFiglio(bimba, b); appendiFigli(); })
    .catch(e => console.warn('figli di Papi non caricati', e));
});

/* ════════ TERRENO ════════ */
let Q;   // Float32Array quote
let RIVE = null;   // le celle fini lungo i fossi (rive.js)
const PEZZI_RIVE = [];
let ARREDO = null;
function quota(x, z) {
  let fx = (x + HALF) / CELLA, fz = (z + HALF) / CELLA;
  fx = Math.min(N - 1.001, Math.max(0, fx)); fz = Math.min(N - 1.001, Math.max(0, fz));
  const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * N + i;
  if (RIVE && RIVE.cella[k] >= 0) return RIVE.quota(RIVE.cella[k], u, v);
  // stessi triangoli della PlaneGeometry (diagonale da (i,j+1) a (i+1,j))
  if (u + v < 1) return Q[k] + (Q[k + 1] - Q[k]) * u + (Q[k + N] - Q[k]) * v;
  return Q[k + N + 1] + (Q[k + N] - Q[k + N + 1]) * (1 - u) + (Q[k + 1] - Q[k + N + 1]) * (1 - v);
}

// maschera del suolo: rosso = strade e sentieri, verde = quanto bosco c'è
function texMaschera(bosco, osm) {
  const L = 1024, c = document.createElement('canvas'); c.width = c.height = L;
  const g = c.getContext('2d'), img = g.createImageData(L, L), d = img.data;
  for (let j = 0; j < L; j++) for (let i = 0; i < L; i++) {
    const k = (j * L + i) * 4;
    d[k + 1] = bosco.d[((j * bosco.h / L | 0) * bosco.w + (i * bosco.w / L | 0)) * 4]; d[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  g.globalCompositeOperation = 'lighter'; g.strokeStyle = '#f00'; g.lineJoin = g.lineCap = 'round';
  const px = q => (q + HALF) / (HALF * 2) * L;
  for (const [tipo, pts] of osm.strade) {
    g.lineWidth = (tipo === 't' || tipo === 'p' ? 2.2 : 3.6) / (HALF * 2) * L;
    g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(px(p[0]), px(p[1])) : g.moveTo(px(p[0]), px(p[1]))); g.stroke();
  }
  // blu = terra bagnata: le sponde dei fossi e intorno alla Fonticella
  for (const [largo, tinta] of [[9, '#000030'], [7, '#000048'], [5, '#000060']]) {
    g.lineWidth = largo / (HALF * 2) * L; g.strokeStyle = tinta;
    for (const { pts } of PROFILI) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(px(p[0]), px(p[1])) : g.moveTo(px(p[0]), px(p[1]))); g.stroke(); }
    g.fillStyle = tinta; g.beginPath(); g.arc(px(FONTE.x), px(FONTE.z), largo * 0.34 / (HALF * 2) * L, 0, 7); g.fill();
  }
  const fatto = g.getImageData(0, 0, L, L).data;
  SENTIERI = new Uint8Array(L * L);
  for (let i = 0; i < L * L; i++) SENTIERI[i] = fatto[i * 4] > 110 ? 1 : 0;
  const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
  return t;
}
let SENTIERI = null;   // griglia 1024x1024: 1 = strada o sentiero
function suSentiero(x, z) {
  if (!SENTIERI) return false;
  const i = (x + HALF) / (HALF * 2) * 1024 | 0, j = (z + HALF) / (HALF * 2) * 1024 | 0;
  return i >= 0 && j >= 0 && i < 1024 && j < 1024 && SENTIERI[j * 1024 + i] === 1;
}
function pendenza(x, z) { return Math.hypot(quota(x + 1, z) - quota(x - 1, z), quota(x, z + 1) - quota(x, z - 1)) / 2; }

function creaTerreno(colori, bosco, osm) {
  const geo = new THREE.PlaneGeometry(HALF * 2, HALF * 2, N - 1, N - 1);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, Q[i]);
  geo.computeVertexNormals();
  colori.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshLambertMaterial({ map: colori });
  const maschera = texMaschera(bosco, osm);
  // sul suolo le texture hanno le mipmap (a scatti): senza, da lontano sfarfalla tutto
  for (const n of ['erba', 'terra', 'roccia']) { TEX[n].generateMipmaps = true; TEX[n].minFilter = THREE.NearestMipmapNearestFilter; TEX[n].needsUpdate = true; }
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { tErba: { value: TEX.erba }, tTerra: { value: TEX.terra }, tRoccia: { value: TEX.roccia }, tMaschera: { value: maschera } });
    sh.vertexShader = 'varying float vPend;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvPend = 1.0 - normal.y;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <map_pars_fragment>', '#include <map_pars_fragment>\nuniform sampler2D tErba, tTerra, tRoccia, tMaschera;\nvarying float vPend;')
      .replace('#include <map_fragment>', `#include <map_fragment>
	{
		vec2 uvP = vMapUv * ${(HALF * 2 / 3).toFixed(1)};   // una piastrella ogni 3 metri
		vec4 mk = texture2D(tMaschera, vMapUv);
		vec3 terra = texture2D(tTerra, uvP).rgb;
		vec3 suolo = mix(texture2D(tErba, uvP).rgb * 1.25, terra * vec3(0.55, 0.47, 0.34), mk.g * 0.92);   // nel bosco: lettiera di foglie
		suolo = mix(suolo, terra * 0.95, min(1.0, mk.r * 1.4));                                              // strade e sentieri
		suolo = mix(suolo, texture2D(tRoccia, uvP * 0.5).rgb * 0.7, smoothstep(0.17, 0.3, vPend));           // sul ripido: roccia
		suolo = mix(suolo, terra * vec3(0.5, 0.46, 0.4), min(0.85, mk.b * 1.05) * (1.0 - min(1.0, mk.r * 1.4) * 0.6) * (1.0 - smoothstep(0.24, 0.42, vPend) * 0.75));   // bagnato: fango
		diffuseColor.rgb = suolo * mix(vec3(1.0), diffuseColor.rgb * 6.0, 0.3) * 1.5;
	}`);
    ps1Shader(sh);
  };
  if (RIVE) for (const p of maglieRive(THREE, { RIVE, geo, mat, quota, N, HALF, CELLA })) { scena.add(p); PEZZI_RIVE.push(p); }
  const m = new THREE.Mesh(geo, mat);
  m.matrixAutoUpdate = false;
  scena.add(m);
}

/* ════════ BOSCO ════════ */
function rand(seme) {
  let s = seme >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
}
// alberi fatti a mano con texture CC0 di Poly Haven (island_tree_01): corteccia vera e fronde
// fatte di foglie vere ritagliate (texture/fronde.webp: a sinistra latifoglia, a destra abete)
function tronco(r0, r1, h, segs = 7, alti = 1) {
  const g = new THREE.CylinderGeometry(r1, r0, h, segs, alti, true).translate(0, h / 2, 0);
  const uv = g.attributes.uv, p = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, p.getY(i) / 1.4);
  return g;
}
function ramoLegno(base, az, incl, lung, r) {
  const g = tronco(r, r * 0.35, lung, 4);
  g.rotateZ(-incl); g.rotateY(az); g.translate(base.x, base.y, base.z);
  return g;
}
// una fronda: piano col ramo che parte dal basso; crociata = due piani a 90°
function fronda(lista, base, az, incl, w, h, conifera, centro, croce = true) {
  const u0 = conifera ? 0.5 : 0, u1 = conifera ? 1 : 0.5;
  for (let k = 0; k < (croce ? 2 : 1); k++) {
    const g = new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, u0 + uv.getX(i) * (u1 - u0));
    g.rotateY((croce ? k : 1) * Math.PI / 2);   // da sola: piatta, come un ramo d'abete
    g.rotateZ(-incl); g.rotateY(az); g.translate(base.x, base.y, base.z);
    // normali "a palla" dal centro della chioma: luce morbida, niente lati neri
    const p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.set(p.getX(i) - centro.x, (p.getY(i) - centro.y) * 0.7 + 0.4, p.getZ(i) - centro.z).normalize();
      n.setXYZ(i, v.x, v.y, v.z);
    }
    lista.push(g);
  }
}
function modelliAlberi() {
  const r = rand(5), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const modelli = [];
  // A: latifoglia (cerro, faggio): chioma larga
  {
    const legno = [tronco(0.3, 0.17, 6.2)], fr = [], c = V(0, 6.4, 0);
    for (let i = 0; i < 5; i++) { const az = i * 1.26 + r() * 0.5; legno.push(ramoLegno(V(0, 3.6 + i * 0.5, 0), az, 0.75 + r() * 0.3, 2.4, 0.09)); }
    for (let i = 0; i < 13; i++) {
      const az = i * 2.4 + r() * 0.6, y = 3.9 + r() * 2.6, d = 0.2 + r() * 0.5;
      fronda(fr, V(Math.sin(az) * d, y, Math.cos(az) * d), az, 0.55 + r() * 0.6, 3.2 + r(), 3.6 + r() * 1.2, false, c);
    }
    for (let i = 0; i < 4; i++) fronda(fr, V((r() - 0.5) * 0.8, 6.6, (r() - 0.5) * 0.8), r() * 6.28, r() * 0.35, 3, 3.2, false, c);
    modelli.push([legno, fr]);
  }
  // B: faggio alto e sottile
  {
    const legno = [tronco(0.24, 0.12, 9.5)], fr = [], c = V(0, 9, 0);
    for (let i = 0; i < 4; i++) legno.push(ramoLegno(V(0, 6.5 + i * 0.6, 0), i * 1.6 + r(), 0.6 + r() * 0.3, 1.8, 0.07));
    for (let i = 0; i < 10; i++) {
      const az = i * 2.4 + r() * 0.6, y = 6.6 + r() * 2.8;
      fronda(fr, V(Math.sin(az) * 0.2, y, Math.cos(az) * 0.2), az, 0.45 + r() * 0.5, 2.4 + r() * 0.8, 3 + r(), false, c);
    }
    fronda(fr, V(0, 9.3, 0), 0, 0.1, 2.4, 2.6, false, c);
    modelli.push([legno, fr]);
  }
  // C: abete / pino nero: palchi di rami che pendono
  {
    const legno = [tronco(0.25, 0.04, 10, 6)], fr = [], c = V(0, 5, 0);
    const palchi = 7;
    for (let j = 0; j < palchi; j++) {
      const y = 1.6 + j * 1.15, lung = 3.4 - j * 0.38, n = 6 - (j > 4 ? 2 : 0);
      for (let i = 0; i < n; i++) {
        const az = i * 6.28 / n + j * 0.7 + r() * 0.3;
        fronda(fr, V(0, y, 0), az, 1.75 + r() * 0.2, lung * 0.75, lung, true, V(0, y, 0), false);
      }
    }
    fronda(fr, V(0, 9.2, 0), 0, 0, 1, 1.4, true, c);
    modelli.push([legno, fr]);
  }
  // D: cespuglio
  {
    const fr = [], c = V(0, 0.2, 0);
    for (let i = 0; i < 6; i++) { const az = i * 1.05 + r() * 0.4; fronda(fr, V(0, -0.1, 0), az, 0.6 + r() * 0.5, 1.5, 1.6, false, c); }
    modelli.push([[], fr]);
  }
  const unisci = l => {
    if (!l.length) return null;
    const g = mergeGeometries(l.map(x => { x = x.index ? x.toNonIndexed() : x; for (const k of Object.keys(x.attributes)) if (!['position', 'normal', 'uv'].includes(k)) x.deleteAttribute(k); return x; }));
    g.clearGroups(); return g;
  };
  return modelli.map(([a, b]) => [unisci(a), unisci(b)]);
}
function materialiAlberi(corteccia, fronde) {
  const legno = ps1(new THREE.MeshLambertMaterial({ map: corteccia, color: 0x9a9088 }));
  const foglie = new THREE.MeshLambertMaterial({ map: fronde, color: 0x7c8670, alphaTest: 0.42, side: THREE.DoubleSide });
  // il retro delle fronde non va al buio: tengo la normale "a palla" su tutti e due i lati
  foglie.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\n\tnormal *= faceDirection;\n#endif');
    ps1Shader(sh);
  };
  return [legno, foglie];
}

const TRONCHI = new Map();   // griglia 10 m → [{x,z,r,mesh,i,s}]
function chiaveG(x, z) { return ((x + HALF) / 10 | 0) * 1000 + ((z + HALF) / 10 | 0); }
function aggiungiTronco(t) { const k = chiaveG(t.x, t.z); let l = TRONCHI.get(k); if (!l) TRONCHI.set(k, l = []); l.push(t); }
function tronchiVicini(x, z, raggio, fn) {
  const r = Math.ceil(raggio / 10);
  const ci = (x + HALF) / 10 | 0, cj = (z + HALF) / 10 | 0;
  for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) {
    const l = TRONCHI.get(i * 1000 + j); if (l) for (const t of l) fn(t);
  }
}

const BLOCCHI = [];   // pezzi di bosco 50x50 m, accesi solo vicino al giocatore
const BLOCCO = new Map();   // numero del blocco → gruppo
// posto libero: non addosso ai fogli, alla Fonticella o al punto di partenza
function libero(x, z, largo = 0) {
  return !zonaGreppo(x, z) && !FOGLI_ANCORE.some(f => Math.hypot(f.x - x, f.z - z) < 2.5 + largo) && Math.hypot(FONTE.x - x, FONTE.z - z) > 5 + largo && Math.hypot(io.x - x, io.z - z) > 4 + largo;
}
function bloccoDi(x, z) {
  const LATO = HALF * 2 / NB;
  const bi = Math.max(0, Math.min(NB - 1, (x + HALF) / LATO | 0)), bj = Math.max(0, Math.min(NB - 1, (z + HALF) / LATO | 0)), k = bj * NB + bi;
  let g = BLOCCO.get(k);
  if (!g) {
    g = new THREE.Group(); g.userData.cx = (bi + 0.5) * LATO - HALF; g.userData.cz = (bj + 0.5) * LATO - HALF;
    BLOCCO.set(k, g); scena.add(g); BLOCCHI.push(g);
  }
  return g;
}
// niente tronchi in mezzo a strade e sentieri (serve per il sentiero nuovo del Greppo, che attraversa il bosco)
let STRADE_SEG = [];
function suStrada(x, z) {
  for (const [ax, az, bx, bz, w] of STRADE_SEG) {
    if (x < Math.min(ax, bx) - w || x > Math.max(ax, bx) + w || z < Math.min(az, bz) - w || z > Math.max(az, bz) + w) continue;
    const ex = bx - ax, ez = bz - az, L = ex * ex + ez * ez || 1, k = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L));
    if (Math.hypot(x - ax - ex * k, z - az - ez * k) < w) return true;
  }
  return false;
}
function creaBosco(bosco, osm, fogliPos, texAlberi) {
  STRADE_SEG = [];
  for (const [tipo, s] of osm.strade) for (let i = 1; i < s.length; i++) STRADE_SEG.push([s[i - 1][0], s[i - 1][1], s[i][0], s[i][1], tipo === 't' || tipo === 'p' ? 1.6 : 2.4]);
  const geos = modelliAlberi();
  const mats = materialiAlberi(...texAlberi);
  const r = rand(1234);
  const dens = (x, z) => {
    const i = Math.min(bosco.w - 1, Math.max(0, Math.round((x + HALF) / (HALF * 2) * (bosco.w - 1))));
    const j = Math.min(bosco.h - 1, Math.max(0, Math.round((z + HALF) / (HALF * 2) * (bosco.h - 1))));
    return bosco.d[(j * bosco.w + i) * 4] / 255;
  };
  const lista = [];   // [x, z, tipo, scala, rot]
  const PASSO = 5.2;
  for (let z = -HALF + 2; z < HALF - 2; z += PASSO) for (let x = -HALF + 2; x < HALF - 2; x += PASSO) {
    const px = x + r() * PASSO, pz = z + r() * PASSO;
    const orlo = Math.max(Math.abs(px), Math.abs(pz)) - LIMITE, bordo = orlo > -10 ? 1 : 0, caso = r();   // fuori dal recinto: muro di alberi
    if (caso > Math.max(dens(px, pz), bordo) || !libero(px, pz) || vicinoCasa(px, pz) || suStrada(px, pz)) continue;
    const q = r(); const tipo = q < 0.5 ? 0 : q < 0.72 ? 1 : 2, scala = 0.75 + r() * 0.6, rot = r() * 6.28;
    if (orlo > -2.2 && orlo < 2.4 || orlo < 0 && caso > dens(px, pz)) continue;   // lungo il recinto si vede bene, e dentro il bosco è quello vero
    if (distFosso(px, pz) > 2.5) lista.push([px, pz, tipo, scala, rot]);   // niente tronchi piantati in mezzo all'acqua
  }
  for (let z = -HALF + 2; z < HALF - 2; z += 7) for (let x = -HALF + 2; x < HALF - 2; x += 7) {
    const px = x + r() * 7, pz = z + r() * 7;
    if (r() > dens(px, pz) * 0.55 || !libero(px, pz) || vicinoCasa(px, pz)) continue;
    const scala = 0.6 + r() * 0.9, rot = r() * 6.28;
    if (distFosso(px, pz) < 2.6) continue;
    lista.push([px, pz, 3, scala, rot]);
    CESPUGLI.push([px, pz, lista[lista.length - 1][3]]);
  }
  for (let i = lista.length - 1; i >= 0; i--) if (Math.hypot(lista[i][0] - PONTE_VECCHIO[0], lista[i][1] - PONTE_VECCHIO[1]) < 7) lista.splice(i, 1);   // niente tronchi sul ponte dimenticato
  // i fogli: ognuno sulla superficie verticale più vicina al punto di Leo, un tronco o il muro di una casa;
  // in mezzo a un prato senza niente intorno ci pianto un albero
  const TR = [[0.3, 0.17, 6.2], [0.24, 0.12, 9.5], [0.25, 0.04, 10]];   // raggio in basso, in cima, altezza (modelliAlberi)
  FOGLI_ANCORE.length = 0;
  const raggioT = t => { const [r0, r1, h] = TR[t[2]]; return t[3] * r0 - (r0 - r1) * 1.45 / h; };
  const coperto = (x, z, io) => lista.some(t => t !== io && t[2] < 3 && Math.hypot(t[0] - x, t[1] - z) < raggioT(t) + 0.06);   // dentro un altro tronco
  for (const [fx, fz] of fogliPos) {
    const ponte = PONTI.find(p => Math.hypot(p.x - fx, p.z - fz) < 3);
    if (ponte) { FOGLI_ANCORE.push(ancoraArco(ponte)); continue; }
    let best = null, bd = 14;
    for (const t of lista) {
      if (t[2] > 2) continue;
      const rt = raggioT(t);   // il tronco all'altezza del foglio
      const d = Math.hypot(t[0] - fx, t[1] - fz) - rt + (t[2] === 2 ? 12 : 0);   // gli abeti hanno i rami bassi che coprono il foglio: solo se non c'è altro
      if (d >= bd) continue;
      const a = Math.atan2(fx - t[0], fz - t[1]), x = t[0] + Math.sin(a) * (rt + 0.025), z = t[1] + Math.cos(a) * (rt + 0.025);
      if (coperto(x + Math.sin(a) * 0.3, z + Math.cos(a) * 0.3, t) || coperto(x, z, t)) continue;
      bd = d; best = { x, z, dir: a, y: quota(t[0], t[1]) + 1.45, albero: [t[0], t[1]] };
    }
    for (const pts of osm.case) {
      if (pts.length < 3) continue;
      let cx = 0, cz = 0; for (const q of pts) { cx += q[0] / pts.length; cz += q[1] / pts.length; }
      for (let i = 0; i < pts.length; i++) {
        const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length], ex = bx - ax, ez = bz - az, L = ex * ex + ez * ez;
        if (L < 0.5) continue;
        const k = Math.max(0.1, Math.min(0.9, ((fx - ax) * ex + (fz - az) * ez) / L)), px = ax + ex * k, pz = az + ez * k;
        const d = Math.hypot(fx - px, fz - pz);
        if (d >= bd) continue;
        let nx = -ez, nz = ex; const l = Math.hypot(nx, nz); nx /= l; nz /= l;
        if ((px - cx) * nx + (pz - cz) * nz < 0) { nx = -nx; nz = -nz; }   // la faccia di fuori
        bd = d; best = { x: px + nx * 0.03, z: pz + nz * 0.03, dir: Math.atan2(nx, nz), y: quota(px + nx, pz + nz) + 1.45 };
      }
    }
    if (!best) {
      lista.push([fx, fz, 0, 1.35, 0]);
      const rt = 1.35 * 0.3 - 0.13 * 1.45 / 6.2;
      best = { x: fx, z: fz + rt + 0.025, dir: 0, y: quota(fx, fz) + 1.45, albero: [fx, fz] };
    }
    FOGLI_ANCORE.push(best);
  }
  // i cespugli cresciuti dietro la Fonticella e di lato, dove arriva l'acqua (davanti resta libero: ci passa Guerrino)
  for (const [lx, lz, s] of [[-1.7, -1.7, 0.75], [0.2, -2, 0.95], [2, -1.5, 0.8], [3, -0.4, 0.6], [-2.6, -2.7, 0.9]]) { const [x, z] = daFonte(lx, lz); if (!suStrada(x, z)) lista.push([x, z, 3, s, lx * 3]); }
  // l'albero che Guerrino prende a pugni, accanto alla Fonticella
  lista.push([FONTE.x + 4.2, FONTE.z - 2.6, 0, 1.25, 1.1]);

  const LATO = HALF * 2 / NB;
  const perBlocco = new Map();
  for (const t of lista) {
    const bi = Math.min(NB - 1, (t[0] + HALF) / LATO | 0), bj = Math.min(NB - 1, (t[1] + HALF) / LATO | 0);
    const k = bj * NB + bi; let b = perBlocco.get(k);
    if (!b) perBlocco.set(k, b = [[], [], [], []]);
    b[t[2]].push(t);
  }
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), su = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3();
  for (const [k, tipi] of perBlocco) {
    const g = bloccoDi(((k % NB) + 0.5) * LATO - HALF, ((k / NB | 0) + 0.5) * LATO - HALF);
    tipi.forEach((l, tipo) => {
      if (!l.length) return;
      const ims = geos[tipo].map((geo, k) => geo && new THREE.InstancedMesh(geo, mats[k], l.length)).filter(Boolean);
      l.forEach((t, i) => {
        qq.setFromAxisAngle(su, t[4]); sc.set(t[3], t[3] * (0.9 + (i % 5) * 0.06), t[3]);
        v.set(t[0], quota(t[0], t[1]) - 0.15, t[1]);
        m4.compose(v, qq, sc); for (const im of ims) im.setMatrixAt(i, m4);
        if (tipo < 3) aggiungiTronco({ x: t[0], z: t[1], r: (tipo === 1 ? 0.22 : 0.28) * t[3] + 0.05, mesh: ims, tipo, i, s: t[3], sy: sc.y, rot: t[4], y: v.y });
      });
      for (const im of ims) { im.computeBoundingSphere(); g.add(im); }
    });
  }
  FRONDE_MAT = mats[1];
}
let FRONDE_MAT = null;
const CESPUGLI = [];   // [x, z, scala]: dove Papi si accovaccia

/* ════════ SOTTOBOSCO: STERPAGLIE E PIETRE ════════ */
// due ciuffi disegnati a mano a 64 px: a sinistra sterpi secchi, a destra erba alta e felci
function texSterpi() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const g = c.getContext('2d'), r = rand(31);
  g.lineCap = 'round';
  for (let i = 0; i < 26; i++) {   // sterpi: rametti secchi che si aprono a ventaglio e si biforcano
    const a = (r() - 0.5) * 2.1, l = 26 + r() * 34, x0 = 32 + (r() - 0.5) * 10, x1 = x0 + Math.sin(a) * l, y1 = 64 - Math.cos(a) * l;
    g.strokeStyle = ['#7d6a45', '#5f5034', '#93825a', '#4c4029', '#a39468'][i % 5]; g.lineWidth = r() < 0.3 ? 2 : 1;
    g.beginPath(); g.moveTo(x0, 64); g.quadraticCurveTo(x0 + Math.sin(a) * l * 0.4 + (r() - 0.5) * 8, 64 - l * 0.5, x1, y1); g.stroke();
    if (r() < 0.6) { const b = a + (r() - 0.5) * 1.4; g.lineWidth = 1; g.beginPath(); g.moveTo(x1, y1); g.lineTo(Math.max(1, Math.min(62, x1 + Math.sin(b) * 9)), Math.max(1, y1 - Math.cos(b) * 9)); g.stroke(); }
  }
  for (let i = 0; i < 34; i++) {   // erba alta
    const a = (r() - 0.5) * 1.5, l = 18 + r() * 40, x0 = 96 + (r() - 0.5) * 22, x1 = Math.max(66, Math.min(126, x0 + Math.sin(a) * l)), y1 = 64 - Math.cos(a) * l;
    g.strokeStyle = ['#56633a', '#6f7a48', '#3f4a2c', '#87854f', '#4a5a34'][i % 5]; g.lineWidth = r() < 0.5 ? 2 : 1;
    g.beginPath(); g.moveTo(x0, 64); g.quadraticCurveTo(x0, 64 - l * 0.6, x1, y1); g.stroke();
  }
  // niente mezze trasparenze: i pixel o ci sono o no, come sulla PS1
  const img = g.getImageData(0, 0, 128, 64), d = img.data;
  for (let i = 3; i < d.length; i += 4) d[i] = d[i] > 90 ? 255 : 0;
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function geoSterpo() {
  // due piani in croce di sterpi e uno d'erba di traverso
  const l = [];
  [[0, 0], [Math.PI / 2, 0], [Math.PI / 4, 1]].forEach(([rot, quale]) => {
    const g = new THREE.PlaneGeometry(1.1, 0.9).translate(0, 0.43, 0), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, (quale + uv.getX(i)) / 2);
    g.rotateY(rot);
    const pp = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3();
    for (let i = 0; i < pp.count; i++) { v.set(pp.getX(i), 0.8, pp.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
    l.push(g.toNonIndexed());
  });
  const g = mergeGeometries(l); g.clearGroups(); return g;
}
function geoPietra(seme) {
  // un sasso: icosaedro schiacciato e ammaccato, a facce piatte
  const g = new THREE.IcosahedronGeometry(1, 0), pp = g.attributes.position;
  for (let i = 0; i < pp.count; i++) {
    const x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i);
    const k = 0.78 + rand(Math.round((x * 31 + y * 57 + z * 91) * 1000) + seme)() * 0.44;   // stesso spigolo, stessa ammaccatura
    pp.setXYZ(i, x * k, y * k * 0.72, z * k);
  }
  g.computeVertexNormals();
  return g;
}
function creaSottobosco(bosco) {
  const r = rand(4321);
  const dens = (x, z) => bosco.d[(Math.min(bosco.h - 1, Math.max(0, Math.round((z + HALF) / (HALF * 2) * (bosco.h - 1)))) * bosco.w + Math.min(bosco.w - 1, Math.max(0, Math.round((x + HALF) / (HALF * 2) * (bosco.w - 1))))) * 4] / 255;
  const inCasa = (x, z) => CASE.some(c => x > c.minx - 1 && x < c.maxx + 1 && z > c.minz - 1 && z < c.maxz + 1);
  const viaLibera = (x, z, m) => !suSentiero(x, z) && !suSentiero(x + m, z) && !suSentiero(x - m, z) && !suSentiero(x, z + m) && !suSentiero(x, z - m);
  const sterpi = new Map(), pietre = new Map();
  const metti = (mappa, x, z, dati) => { const g = bloccoDi(x, z); let l = mappa.get(g); if (!l) mappa.set(g, l = []); l.push(dati); };
  const M = LIMITE + 20;
  // sterpaglie: fitte nel bosco, rade nei prati, niente su strade e sentieri
  for (let z = -M; z < M; z += 3.3) for (let x = -M; x < M; x += 3.3) {
    const px = x + r() * 3.3, pz = z + r() * 3.3, q = r(), s = 0.55 + r() * 0.75 + (r() < 0.08 ? 0.6 : 0), rot = r() * 6.28;
    if (q > 0.2 + dens(px, pz) * 0.55 || suSentiero(px, pz) || inCasa(px, pz) || vicinoCasa(px, pz) || Math.hypot(FONTE.x - px, FONTE.z - pz) < 2.4 || pendenza(px, pz) > 0.7 || distFosso(px, pz) < 2.2) continue;
    metti(sterpi, px, pz, [px, pz, s, s * (0.8 + r() * 0.5), rot, 0, 0]);
  }
  // pietre: piccole dappertutto, medie ogni tanto, grandi rare (di più sul ripido e lungo i fossi)
  const giro = (passo, prob, da, a, largo) => {
    for (let z = -M; z < M; z += passo) for (let x = -M; x < M; x += passo) {
      const px = x + r() * passo, pz = z + r() * passo, q = r(), s = da + r() * (a - da), rot = r() * 6.28, sy = 0.7 + r() * 0.6, tx = (r() - 0.5) * 0.5, tz = (r() - 0.5) * 0.5;
      const aspro = pendenza(px, pz) > 0.3 || distFosso(px, pz) < 7 ? 1.8 : 1;
      if (q > prob * aspro || inCasa(px, pz) || vicinoCasa(px, pz) || !viaLibera(px, pz, largo) || (largo > 0.5 && !libero(px, pz, largo))) continue;
      metti(pietre, px, pz, [px, pz, s, s * sy, rot, tx, tz]);
      if (s > 0.33) aggiungiTronco({ x: px, z: pz, r: s * 0.8, mesh: null, basso: true });   // contro le medie e le grandi si sbatte
    }
  };
  giro(4.6, 0.42, 0.1, 0.26, 0.4);
  giro(10.5, 0.4, 0.34, 0.7, 1.4);
  giro(25, 0.34, 0.9, 1.7, 2.6);

  const matSterpi = new THREE.MeshLambertMaterial({ map: texSterpi(), color: 0xb0aa98, alphaTest: 0.5, side: THREE.DoubleSide });
  matSterpi.onBeforeCompile = FRONDE_MAT.onBeforeCompile;
  const matPietra = ps1(new THREE.MeshLambertMaterial({ map: TEX.roccia, color: 0x9a9892, flatShading: true }));
  const gS = geoSterpo(), gP = geoPietra(3);
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  const monta = (mappa, geo, mat, affonda) => {
    for (const [g, l] of mappa) {
      const im = new THREE.InstancedMesh(geo, mat, l.length);
      l.forEach((t, i) => {
        e.set(t[5], t[4], t[6]); qq.setFromEuler(e); sc.set(t[2], t[3], t[2]);
        v.set(t[0], quota(t[0], t[1]) - affonda * t[3], t[1]);
        m4.compose(v, qq, sc); im.setMatrixAt(i, m4);
      });
      im.computeBoundingSphere(); g.add(im);
    }
  };
  monta(sterpi, gS, matSterpi, 0.04);
  monta(pietre, gP, matPietra, 0.3);
}

/* ════════ ACQUA DEI FOSSI ════════ */
// una striscia d'acqua lungo ogni fosso, che scorre in discesa (la texture cammina)
let acquaFossi = null;
// Il Greppo (Leo, 16/11): uno sperone in quota a nord; davanti, a valle, un salto di roccia a strapiombo.
// Ci si arriva col sentiero viola; chi ci cade dentro muore.
const GREPPO = { x: 101, z: -292, salto: 13 };
const SENTIERO_GREPPO = [[23, 77], [26, 77], [37, 65], [42, 47], [42, -21], [25, -60], [-2, -89], [-29, -97], [-90, -69], [-137, -58], [-240, -64], [-253, -84], [-240, -140], [-244, -178], [-238, -191], [-214, -211], [-172, -230], [-158, -264], [-128, -283], [-87, -289], [-40, -310 + 3], [25, -309 + 3], [66, -296], [81, -299], [94, -294], [101, -292]];
// quanto scende il terreno nel punto (dx, dz) rispetto al Greppo: il ciglio è un arco 5 m a sud dello sperone
function saltoGreppo(dx, dz) {
  const ax = Math.abs(dx); if (ax > 30) return 0;
  const s = dz - (5 + (dx / 20) * (dx / 20) * 5);   // metri oltre il ciglio
  if (s <= 0) return 0;
  const lato = ax < 20 ? 1 : 1 - (ax - 20) / 10, giu = Math.min(1, s / 2.4), risale = s < 9 ? 1 : Math.max(0, 1 - (s - 9) / 24);
  return GREPPO.salto * giu * risale * lato * lato * (3 - 2 * lato);
}
function scavaGreppo() {
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const d = saltoGreppo(i * CELLA - HALF - GREPPO.x, j * CELLA - HALF - GREPPO.z);
    if (d > 0) Q[j * N + i] -= d;
  }
}
// niente alberi sul ciglio e sulla parete: dal Greppo si deve vedere il vuoto
function zonaGreppo(x, z) {
  const dx = x - GREPPO.x, dz = z - GREPPO.z;
  return Math.abs(dx) < 32 && dz > -4 && dz < 5 + (dx / 20) * (dx / 20) * 5 + 9;
}

// I fossi scendono sempre: lungo ogni fosso il livello dell'acqua può solo calare verso valle.
// Dove il terreno fa una gobba (una stradina su un argine) taglio il letto sotto quel livello,
// e dove una strada passa sopra al fosso c'è un ponticello di legno (Leo, 16/11).
let PROFILI = [];   // [{pts: [[x,z]...], liv: [quota dell'acqua...], verso}]
const PONTE_VECCHIO = [-274, -276];
const PONTI = [];   // {x, z, rx, rz, L, W, yA, yB, arco}
// mezza luce dell'arco (attorno al fosso, in aQ): resta sempre almeno una cella di muratura piena fra l'arco e la testata
const luceP = p => Math.max(0.9, Math.min(2.6, p.L / 2 - 2.9 - Math.abs(p.aQ)));
function preparaFossiEPonti(osm) {
  PROFILI = [];
  for (const f of FOSSI) {
    if (f.length < 2) continue;
    const pts = [];   // un punto ogni metro e un quarto
    for (let i = 1; i < f.length; i++) {
      const [ax, az] = f[i - 1], [bx, bz] = f[i], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 1.25));
      for (let k = i === 1 ? 0 : 1; k <= n; k++) pts.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]);
    }
    const liv = pts.map(([x, z]) => quota(x, z));
    const verso = liv[0] > liv[liv.length - 1] ? 1 : -1;
    if (verso > 0) for (let i = 1; i < liv.length; i++) liv[i] = Math.min(liv[i], liv[i - 1]);
    else for (let i = liv.length - 2; i >= 0; i--) liv[i] = Math.min(liv[i], liv[i + 1]);
    PROFILI.push({ pts, liv, verso });
  }
  // scavo: vicino al fosso il terreno non sta mai sopra il livello dell'acqua (raccordo dopo 1,8 m)
  for (const { pts, liv } of PROFILI) for (let k = 0; k < pts.length; k++) {
    const [x, z] = pts[k], i0 = Math.floor((x - 3.4 + HALF) / CELLA), j0 = Math.floor((z - 3.4 + HALF) / CELLA);
    for (let j = j0; j <= j0 + 3; j++) for (let i = i0; i <= i0 + 3; i++) {
      if (i < 0 || j < 0 || i >= N || j >= N) continue;
      const d = Math.hypot(i * CELLA - HALF - x, j * CELLA - HALF - z); if (d > 3.4) continue;
      const lim = liv[k] - 0.06 + Math.max(0, d - 1.8) * 0.5;
      if (Q[j * N + i] > lim) Q[j * N + i] = lim;
    }
  }
  // i ponti di pietra: dove una strada o un sentiero taglia un fosso. Gli estremi stanno sul percorso stesso,
  // abbastanza lontano dal fosso da poggiare sul terreno vero (fuori dallo scavo): così combaciano
  const incrocio = (a, b, c, d) => {
    const den = (a[0] - b[0]) * (c[1] - d[1]) - (a[1] - b[1]) * (c[0] - d[0]); if (Math.abs(den) < 1e-9) return null;
    const t = ((a[0] - c[0]) * (c[1] - d[1]) - (a[1] - c[1]) * (c[0] - d[0])) / den, u = -((a[0] - b[0]) * (a[1] - c[1]) - (a[1] - b[1]) * (a[0] - c[0])) / den;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), u] : null;
  };
  // da un punto della strada (segmento j, frazione u) cammino lungo la strada per d metri, avanti (+1) o indietro (-1)
  const lungo = (s, j, u, d, verso) => {
    let x = s[j - 1][0] + (s[j][0] - s[j - 1][0]) * u, z = s[j - 1][1] + (s[j][1] - s[j - 1][1]) * u, k = verso > 0 ? j : j - 1;
    while (d > 0 && k >= 0 && k < s.length) {
      const l = Math.hypot(s[k][0] - x, s[k][1] - z);
      if (l >= d) { x += (s[k][0] - x) * d / l; z += (s[k][1] - z) * d / l; return [x, z]; }
      d -= l; x = s[k][0]; z = s[k][1]; k += verso;
    }
    return [x, z];
  };
  for (const pr of PROFILI) for (const [tipo, s] of osm.strade) for (let j = 1; j < s.length; j++) for (let i = 1; i < pr.pts.length; i++) {
    const q = incrocio(pr.pts[i - 1], pr.pts[i], s[j - 1], s[j]);
    if (!q || Math.max(Math.abs(q[0]), Math.abs(q[1])) > LIMITE - 4 || PONTI.some(o => Math.hypot(o.x - q[0], o.z - q[1]) < 8)) continue;
    let fx = pr.pts[i][0] - pr.pts[i - 1][0], fz = pr.pts[i][1] - pr.pts[i - 1][1]; const lf = Math.hypot(fx, fz) || 1; fx /= lf; fz /= lf;
    let rx = s[j][0] - s[j - 1][0], rz = s[j][1] - s[j - 1][1]; const l0 = Math.hypot(rx, rz) || 1; rx /= l0; rz /= l0;
    const seno = Math.max(0.45, Math.abs(rx * fz - rz * fx)), mezza = Math.min(7.5, 4.9 / seno);   // un metro in più per lato: le spalle poggiano sul terreno pieno
    let A = lungo(s, j, q[2], mezza, -1), B = lungo(s, j, q[2], mezza, 1);
    // se il fosso cade lontano dal mezzo, allungo il lato corto: fra l'arco e ogni testata almeno una cella di muratura
    {
      const dA = Math.hypot(A[0] - q[0], A[1] - q[1]), dB = Math.hypot(B[0] - q[0], B[1] - q[1]), lato = Math.max(dA, dB, 3.8);
      if (dA < lato) A = lungo(s, j, q[2], mezza + lato - dA, -1);
      if (dB < lato) B = lungo(s, j, q[2], mezza + lato - dB, 1);
    }
    const cx = (A[0] + B[0]) / 2, cz = (A[1] + B[1]) / 2, L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    if (L < 4) continue;
    const ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L;
    const yA = quota(A[0], A[1]), yB = quota(B[0], B[1]), aQ = (q[0] - cx) * ux + (q[1] - cz) * uz;
    const acqua = pr.liv[i] + 0.14, tQ = aQ / L + 0.5;
    const arco = Math.max(0.3, acqua + 1.75 - (yA + (yB - yA) * tQ));   // sotto ci passa l'acqua con un metro e mezzo d'aria
    PONTI.push({ x: cx, z: cz, rx: ux, rz: uz, L, W: tipo === 't' || tipo === 'p' ? 2.4 : 3.4, yA, yB, arco, aQ, acqua });
  }
  // il ponte dimenticato (Leo, 29/12): nessuna strada ci passa, non sta sulla mappa e non ha Polaroid vicino. Sotto c'è il
  // graffito. Resta l'ultimo della lista: i salvataggi ricordano i ponti per numero
  let i0 = 0, pr0 = null, m = 1e9; for (const pr of PROFILI) pr.pts.forEach(([x, z], i) => { const d = Math.hypot(x - PONTE_VECCHIO[0], z - PONTE_VECCHIO[1]); if (d < m) { m = d; i0 = i; pr0 = pr; } });
  const [x, z] = pr0.pts[i0], a = pr0.pts[i0 - 2], b = pr0.pts[i0 + 2], l = Math.hypot(b[0] - a[0], b[1] - a[1]), rx = -(b[1] - a[1]) / l, rz = (b[0] - a[0]) / l, L = 10.4;
  const yA = quota(x - rx * L / 2, z - rz * L / 2), yB = quota(x + rx * L / 2, z + rz * L / 2), acqua = pr0.liv[i0] + 0.14;
  PONTI.push({ x, z, rx, rz, L, W: 2.4, yA, yB, arco: Math.max(0.3, acqua + 3.3 - (yA + yB) / 2), aQ: 0, acqua });
}
// Il sentiero del Greppo l'ha disegnato Leo sulla mappa, non segue il terreno: qui gli rifaccio il terreno
// intorno (Leo, 17/11). Lungo il sentiero il profilo è lisciato, di traverso è in piano (una cengia scavata
// nel pendio), e vicino al ponte sale o scende con calma fino alle spalle, alla loro quota.
function spianaSentiero(s) {
  const pts = [], prog = [];   // un punto ogni metro, con i metri fatti dall'inizio
  for (let i = 1; i < s.length; i++) {
    const [ax, az] = s[i - 1], [bx, bz] = s[i], l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) { pts.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]); prog.push((prog.length ? prog[prog.length - 1] : 0) + (k ? l / n : 0)); }
  }
  const n = pts.length, h0 = pts.map(([x, z]) => quota(x, z));
  // profilo lisciato (media su ±8 m, due passate), al massimo 2 m sopra o sotto il terreno vero
  let h = h0.slice();
  for (let pass = 0; pass < 2; pass++) {
    const o = h.slice();
    for (let k = 0; k < n; k++) { let t = 0, c = 0; for (let q = Math.max(0, k - 8); q <= Math.min(n - 1, k + 8); q++) { t += o[q]; c++; } h[k] = t / c; }
  }
  for (let k = 0; k < n; k++) h[k] = Math.max(h0[k] - 2, Math.min(h0[k] + 2, h[k]));
  // i ponti: il tratto sopra il fosso non lo tocco; davanti alle spalle 3 m in piano, poi al massimo il 40% di pendenza
  const salta = new Uint8Array(n), vicino = (x, z) => { let b = 0, m = Infinity; for (let k = 0; k < n; k++) { const d = Math.hypot(pts[k][0] - x, pts[k][1] - z); if (d < m) { m = d; b = k; } } return [b, m]; };
  for (const p of PONTI) {
    if (vicino(p.x, p.z)[1] > 1.5) continue;
    const ends = [[p.x - p.rx * p.L / 2, p.z - p.rz * p.L / 2, p.yA], [p.x + p.rx * p.L / 2, p.z + p.rz * p.L / 2, p.yB]].map(([x, z, y]) => [vicino(x, z)[0], y]);
    const lo = Math.min(ends[0][0], ends[1][0]), hi = Math.max(ends[0][0], ends[1][0]);
    for (let k = lo + 1; k < hi; k++) salta[k] = 1;
    for (const [ke, y] of ends) for (let k = 0; k < n; k++) {
      if (k > lo && k < hi) continue;
      const d = Math.max(0, Math.abs(prog[k] - prog[ke]) - 3);   // 3 m in piano davanti alla spalla
      h[k] = Math.max(y - 0.4 * d, Math.min(y + 0.4 * d, h[k]));
    }
  }
  // sul terreno: ogni nodo prende il punto di sentiero più vicino; in piano fino a 1,7 m, raccordo fino a 6 m
  const best = new Map();
  for (let k = 0; k < n; k++) {
    const [x, z] = pts[k], i0 = Math.floor((x - 6 + HALF) / CELLA), j0 = Math.floor((z - 6 + HALF) / CELLA);
    for (let j = j0; j <= j0 + 5; j++) for (let i = i0; i <= i0 + 5; i++) {
      if (i < 0 || j < 0 || i >= N || j >= N) continue;
      const d = Math.hypot(i * CELLA - HALF - x, j * CELLA - HALF - z), id = j * N + i, b = best.get(id);
      if (d < 6 && (!b || d < b[0])) best.set(id, [d, k]);
    }
  }
  for (const [id, [d, k]] of best) {
    if (salta[k]) continue;
    const kk = d < 1.7 ? 1 : 1 - (d - 1.7) / 4.3, w = kk * kk * (3 - 2 * kk);
    let y = Q[id] + (h[k] - Q[id]) * w;
    // vicino all'acqua il terreno può solo scendere: il letto dei fossi resta sgombro
    if (y > Q[id] && distFosso((id % N) * CELLA - HALF, (id / N | 0) * CELLA - HALF) < 3.6) y = Q[id];
    Q[id] = y;
  }
  // sotto le spalle (la muratura piena, fuori dall'arco) il terreno arriva alla quota del ponte:
  // la griglia è di 2,5 m e senza questo, appena sceso dal ponte, ci sarebbe una buca verso il fosso
  for (const p of PONTI) {
    if (vicino(p.x, p.z)[1] > 1.5) continue;
    const luce = luceP(p), i0 = Math.floor((p.x - p.L + HALF) / CELLA), j0 = Math.floor((p.z - p.L + HALF) / CELLA);
    for (let j = j0; j <= j0 + Math.ceil(2 * p.L / CELLA); j++) for (let i = i0; i <= i0 + Math.ceil(2 * p.L / CELLA); i++) {
      if (i < 0 || j < 0 || i >= N || j >= N) continue;
      const dx = i * CELLA - HALF - p.x, dz = j * CELLA - HALF - p.z, a = dx * p.rx + dz * p.rz, b = -dx * p.rz + dz * p.rx;
      if (Math.abs(b) < p.W / 2 + 1.2 && Math.abs(a - p.aQ) > luce + 0.3 && Math.abs(a) <= p.L / 2 + 0.3) Q[j * N + i] = (a < 0 ? p.yA : p.yB) - 0.05;
      // e subito fuori dalle spalle il terreno non resta sotto il piano: niente scalino davanti al ponte
      else if (Math.abs(b) < p.W / 2 + 1.2 && Math.abs(a) > p.L / 2 && Math.abs(a) <= p.L / 2 + CELLA + 0.2) Q[j * N + i] = Math.max(Q[j * N + i], (a < 0 ? p.yA : p.yB) - 0.05);
    }
  }
}
// tutti i ponti (Leo, 17/11): il terreno che tocca il ponte sta alla quota del piano, ai due lati.
// Sotto la muratura delle spalle un filo più basso (niente sfarfallio col selciato), fuori in piano
// per una cella e poi un raccordo di qualche metro col terreno vero
function raccordaPonti() {
  for (const p of PONTI) {
    const luce = luceP(p), R = p.L / 2 + 8;
    const i0 = Math.floor((p.x - R + HALF) / CELLA), j0 = Math.floor((p.z - R + HALF) / CELLA), nn = Math.ceil(2 * R / CELLA);
    for (let j = j0; j <= j0 + nn; j++) for (let i = i0; i <= i0 + nn; i++) {
      if (i < 0 || j < 0 || i >= N || j >= N) continue;
      const dx = i * CELLA - HALF - p.x, dz = j * CELLA - HALF - p.z, a = dx * p.rx + dz * p.rz, b = -dx * p.rz + dz * p.rx;
      const fuori = Math.abs(a) - p.L / 2, y = pianoPonte(p, a < 0 ? 0 : 1), id = j * N + i;
      const lat = Math.abs(b) - p.W / 2;
      if (lat > 3.5 || Math.abs(a - p.aQ) <= luce + 0.3) continue;
      if (fuori <= 0) { if (lat < 1.2) Q[id] = y - 0.03; continue; }
      if (fuori > 7) continue;
      const wa = fuori < CELLA + 0.2 ? 1 : 1 - (fuori - CELLA - 0.2) / (7 - CELLA - 0.2), wb = lat < 1 ? 1 : 1 - (lat - 1) / 2.5;
      const w = Math.max(0, Math.min(1, wa)) * Math.max(0, Math.min(1, wb)), k = w * w * (3 - 2 * w);
      let nuovo = Q[id] + (y - Q[id]) * k;
      if (nuovo > Q[id] && distFosso(i * CELLA - HALF, j * CELLA - HALF) < 2.2) nuovo = Q[id];   // il letto del fosso resta sgombro
      Q[id] = nuovo;
    }
  }
}
// il ponte sotto cui stai passando a piedi nel fosso (Leo, 17/12): per te quel ponte non ha piano,
// sennò camminando nell'acqua sotto l'arco ti ritrovavi sopra
let PONTE_SOTTO = null;
function nelPonte(p, x, z, m) {
  const dx = x - p.x, dz = z - p.z, a = dx * p.rx + dz * p.rz, b = -dx * p.rz + dz * p.rx;
  return Math.abs(a) < p.L / 2 + m * 5 && Math.abs(b) < p.W / 2 + m;
}
// (x, z) = dove stai per mettere i piedi: se ci entri da sotto (il piano è più di un metro sopra di te) passi sotto
function aggiornaSottoPonte(x, z) {
  if (PONTE_SOTTO && !nelPonte(PONTE_SOTTO, io.x, io.z, 0.3)) PONTE_SOTTO = null;
  if (PONTE_SOTTO) return;
  const qui = suoloIo(io.x, io.z);
  for (const p of PONTI) {
    // il margine è quello della rampetta di sulPonte: sennò risalendo la corrente ti fermavi contro il bordo dell'arco
    if (!nelPonte(p, x, z, 0.3) || nelPonte(p, io.x, io.z, 0)) continue;
    const a = (x - p.x) * p.rx + (z - p.z) * p.rz;
    if (pianoPonte(p, a / p.L + 0.5) - qui > 1) { PONTE_SOTTO = p; return; }
  }
}
// il piano del ponte sotto i piedi (null se non ci sei sopra)
function sulPonte(x, z) {
  for (const p of PONTI) {
    if (p === PONTE_SOTTO) continue;
    const dx = x - p.x, dz = z - p.z, a = dx * p.rx + dz * p.rz, b = -dx * p.rz + dz * p.rx;
    if (Math.abs(a) < p.L / 2 && Math.abs(b) < p.W / 2) return pianoPonte(p, a / p.L + 0.5);
    // appena fuori dalle spalle una rampetta invisibile: se il terreno è un filo più basso del piano, ci si sale lo stesso
    if (Math.abs(a) < p.L / 2 + 1.5 && Math.abs(b) < p.W / 2 + 0.3) return pianoPonte(p, a < 0 ? 0 : 1) - (Math.abs(a) - p.L / 2) * 0.4;
  }
  return null;
}
function pianoPonte(p, t) { return p.yA + (p.yB - p.yA) * t + p.arco * Math.pow(Math.sin(t * Math.PI), 0.7) + 0.03; }
function suoloIo(x, z) {
  const cx = x - CASA.x, cz = z - CASA.z;   // in casa di Papi si sta sul pavimento, non sul terreno che ci sta sotto
  if (cx > -6.8 && cx < 6.4 && Math.abs(cz) < (cx > -6.1 ? 8.2 : 1.2)) return quota(CASA.x, CASA.z) + (cx > -6.1 ? PAVIMENTO : PAVIMENTO / 2);
  const q = quota(x, z), p = sulPonte(x, z); return p === null ? q : Math.max(q, p);
}
// Ponte di pietra ad arco (fatto qui, su misura: ogni ponte ha la sua luce e le sue sponde):
// spalle e arco ribassato in conci, piano in ciottoli, parapetti bassi
// l'arco: mezza luce, quota d'imposta, raggio, centro e mezzo angolo
function arcoP(p) {
  const luce = luceP(p), sp = p.acqua + 0.05;
  const sotto = pianoPonte(p, p.aQ / p.L + 0.5) - 0.42, freccia = Math.max(0.35, Math.min(luce, sotto - sp));
  const R = (luce * luce + freccia * freccia) / (2 * freccia);
  return { luce, sp, R, cy: sp + freccia - R, a0: Math.asin(Math.min(1, luce / R)) };
}
// una Polaroid sulla parete dell'arco, sotto il ponte (Leo, 25/12): il più in basso possibile, dov'è quasi verticale,
// ma sopra il fango delle sponde
function ancoraArco(p) {
  const { R, cy } = arcoP(p);
  for (let h = 0.95; ; h += 0.05) for (const b of [0, 0.4, -0.4, 0.8, -0.8]) for (const s of [1, -1]) {
    const y = p.acqua + h, su = Math.min(1, (y - cy) / R), fuori = Math.sqrt(1 - su * su);   // su, fuori: la normale dell'arco in quel punto
    const punto = d => { const a = p.aQ + s * (fuori * R - d); return [p.x + p.rx * a - p.rz * b, p.z + p.rz * a + p.rx * b]; };
    const [x, z] = punto(0.03);
    if (h < 1.6 && [0, 0.25, 0.5].some(d => quota(...punto(d)) > y - 0.24)) continue;
    return { x, z, y: y - su * 0.03, dir: Math.atan2(-s * p.rx, -s * p.rz), giu: Math.asin(su) };
  }
}
function creaPonti() {
  if (!PONTI.length) return;
  const pietra = ps1(new THREE.MeshLambertMaterial({ map: texPs1(TEX.muro.clone(), 1 / 2.2), color: 0x9b958a }));
  const selciato = ps1(new THREE.MeshLambertMaterial({ map: texPs1(TEX.ciottoli.clone(), 1 / 1.4), color: 0x8f8a80 }));
  const muri = [], piani = [];
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
  const metti = (lista, geo, x, y, z, rx, ry) => { e.set(rx, ry, 0, 'YXZ'); qq.setFromEuler(e); v.set(x, y, z); m4.compose(v, qq, sc); geo.applyMatrix4(m4); lista.push(geo); };
  for (const p of PONTI) {
    const ry = Math.atan2(p.rx, p.rz), n = Math.max(6, Math.round(p.L / 0.8));
    // il corpo: profilo lungo il ponte (sopra il piano, sotto un arco ribassato sul fosso) estruso per la larghezza
    const fondo = p.acqua - 1.6, { luce, sp, R, cy, a0 } = arcoP(p);
    const forma = new THREE.Shape();
    forma.moveTo(-p.L / 2, fondo);
    for (let i = 0; i <= n; i++) { const tt = i / n; forma.lineTo((tt - 0.5) * p.L, pianoPonte(p, tt) - 0.12); }
    forma.lineTo(p.L / 2, fondo);
    forma.lineTo(p.aQ + luce, fondo); forma.lineTo(p.aQ + luce, sp);
    for (let i = 0; i <= 10; i++) { const an = a0 - 2 * a0 * i / 10; forma.lineTo(p.aQ + Math.sin(an) * R, cy + Math.cos(an) * R); }
    forma.lineTo(p.aQ - luce, fondo);
    forma.lineTo(-p.L / 2, fondo);
    const corpo = new THREE.ExtrudeGeometry(forma, { depth: p.W, bevelEnabled: false });
    corpo.translate(0, 0, -p.W / 2);
    // le UV dell'estrusione sono in metri: la texture del muro (una ogni 2,2 m) si ripete da sola
    metti(muri, corpo, p.x, 0, p.z, 0, ry - Math.PI / 2);
    // il piano in ciottoli e i parapetti, a pezzi che seguono la schiena del ponte
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, y0 = pianoPonte(p, t0), y1 = pianoPonte(p, t1), lseg = Math.hypot(p.L / n, y1 - y0) + 0.03;
      const am = ((t0 + t1) / 2 - 0.5) * p.L, ym = (y0 + y1) / 2, pend = Math.atan2(y1 - y0, p.L / n);
      const xm = p.x + p.rx * am, zm = p.z + p.rz * am;
      metti(piani, new THREE.BoxGeometry(p.W - 0.5, 0.1, lseg), xm, ym - 0.05, zm, -pend, ry);
      for (const s of [-1, 1]) {
        const ox = -p.rz * s * (p.W / 2 - 0.13), oz = p.rx * s * (p.W / 2 - 0.13);
        metti(muri, new THREE.BoxGeometry(0.26, 0.62, lseg), xm + ox, ym + 0.2, zm + oz, -pend, ry);
      }
    }
  }
  const unisci = l => mergeGeometries(l.map(x => { x = x.index ? x.toNonIndexed() : x; for (const k of Object.keys(x.attributes)) if (!['position', 'normal', 'uv'].includes(k)) x.deleteAttribute(k); return x; }));
  for (const [l, mat] of [[muri, pietra], [piani, selciato]]) { const m = new THREE.Mesh(unisci(l), mat); m.matrixAutoUpdate = false; scena.add(m); }
}

function creaAcqua() {
  acquaFossi = TEX.acqua.clone(); texPs1(acquaFossi, 1, 1); acquaFossi.generateMipmaps = true; acquaFossi.minFilter = THREE.NearestMipmapNearestFilter; acquaFossi.needsUpdate = true;
  const mat = ps1(new THREE.MeshLambertMaterial({ map: acquaFossi, color: 0x86aabb, emissive: 0x13232b, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }));
  for (const { pts, liv, verso } of PROFILI) {
    let lung = 0;
    const PEZZO = 40;   // pezzi da 50 m: quelli fuori vista non si disegnano
    for (let i0 = 0; i0 < pts.length - 1; i0 += PEZZO) {
      const pos = [], uv = [], nor = [], idx = [];
      for (let i = i0; i <= Math.min(pts.length - 1, i0 + PEZZO); i++) {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], pt = pts[i];
        let tx = b[0] - a[0], tz = b[1] - a[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
        if (i > i0) lung += Math.hypot(pt[0] - pts[i - 1][0], pt[1] - pts[i - 1][1]);
        // larga da una sponda all'altra: i bordi entrano nel terreno, così non resta mai sospesa
        const w = PONTI.some(p => Math.hypot(p.x - pt[0], p.z - pt[1]) < p.L / 2 + 6) ? 2.3 : 2.5, vv = lung / 4.6 * verso;
        const y = liv[i] + 0.14;   // il livello scende sempre verso valle (preparaFossiEPonti)
        pos.push(pt[0] + tz * w, y, pt[1] - tx * w, pt[0] - tz * w, y, pt[1] + tx * w);
        uv.push(0, vv, 1, vv); nor.push(0, 1, 0, 0, 1, 0);
        const k = (i - i0) * 2;
        if (i > i0) idx.push(k - 2, k - 1, k, k - 1, k + 1, k);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; scena.add(m);
    }
  }
}

/* ════════ EVENTI A CASO: IL CINGHIALE ════════ */
// ogni tanto (una volta ogni 8-14 minuti) un cinghiale attraversa di corsa davanti a te
const cinghiale = { g: new THREE.Group(), attivo: false, prossimo: Infinity, x: 0, z: 0, dx: 0, dz: 0, fine: 0, fase: 0, zampe: [], voce: null, passi: null };
function creaCinghiale() {
  const pelo = ps1(new THREE.MeshLambertMaterial({ color: 0x4a3d32, flatShading: true }));
  const scuro = ps1(new THREE.MeshLambertMaterial({ color: 0x2a221c, flatShading: true }));
  const osso = ps1(new THREE.MeshLambertMaterial({ color: 0xcfc6a8, flatShading: true }));
  const corpo = new THREE.Group(), pezzo = (geo, mat, x, y, z, rx = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.x = rx; corpo.add(m); return m; };
  pezzo(new THREE.SphereGeometry(0.5, 6, 4).scale(0.62, 0.74, 1.3), pelo, 0, 0.64, 0);                  // il corpo, alto di spalle
  pezzo(new THREE.BoxGeometry(0.1, 0.16, 0.9), scuro, 0, 1.0, 0.12);                                    // la criniera sulla schiena
  pezzo(new THREE.ConeGeometry(0.3, 0.8, 5), pelo, 0, 0.52, 0.86, Math.PI / 2 + 0.25);                  // la testa a cuneo
  pezzo(new THREE.BoxGeometry(0.16, 0.14, 0.1), scuro, 0, 0.4, 1.24);                                   // il grugno
  for (const s of [-1, 1]) {
    pezzo(new THREE.ConeGeometry(0.07, 0.18, 4), scuro, s * 0.15, 0.82, 0.62);                          // le orecchie
    pezzo(new THREE.ConeGeometry(0.025, 0.14, 4), osso, s * 0.1, 0.46, 1.16, -0.3);                     // le zanne
  }
  pezzo(new THREE.BoxGeometry(0.04, 0.22, 0.04), scuro, 0, 0.7, -0.66, 0.5);                            // la coda
  for (const [x, z] of [[-0.2, 0.36], [0.2, 0.36], [-0.2, -0.38], [0.2, -0.38]]) {
    const anca = new THREE.Group(); anca.position.set(x, 0.46, z);
    const zampa = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.1), scuro); zampa.position.y = -0.23; anca.add(zampa);
    corpo.add(anca); cinghiale.zampe.push(anca);
  }
  cinghiale.corpo = corpo; cinghiale.g.add(corpo); cinghiale.g.visible = false;
  scena.add(cinghiale.g);
}
function lanciaCinghiale(t) {
  // parte di lato e ti taglia la strada a 9-13 m (Leo, 27/12)
  const av = avanti(), lato = Math.random() < 0.5 ? 1 : -1, D = 9 + Math.random() * 4;
  cinghiale.dx = -av.z * lato; cinghiale.dz = av.x * lato;
  cinghiale.x = io.x + av.x * D - cinghiale.dx * 45; cinghiale.z = io.z + av.z * D - cinghiale.dz * 45;
  cinghiale.attivo = true; cinghiale.fine = t + 7; cinghiale.fase = 0;
  cinghiale.g.visible = true;
  // due riprese continue lunghe quanto la corsa, non zoccoli ripetuti (Leo, 25/12)
  for (const [a, nome] of [[cinghiale.voce, 'cinghiale-verso'], [cinghiale.passi, 'cinghiale-galoppo']]) {
    if (!a || !buf[nome]) continue;
    if (a.isPlaying) a.stop();
    a.setBuffer(buf[nome]); a.setPlaybackRate(0.95 + Math.random() * 0.1); a.setVolume(mixG('cinghiale')); a.play();
  }
  cinghiale.prossimo = t + (VELOCE ? 40 : 660) + Math.random() * (VELOCE ? 20 : 480);
}
function aggiornaCinghiale(dt, t) {
  if (!cinghiale.attivo) {
    const quieto = (storia === 'solo' || storia === 'caccia') && papi.stato === 'assente';
    if (t > cinghiale.prossimo && quieto && Math.hypot(io.x - tel.paese[0], io.z - tel.paese[1]) > 60) lanciaCinghiale(t);
    return;
  }
  const c = cinghiale, V = 15;
  let dx = c.dx, dz = c.dz;
  tronchiVicini(c.x + dx * 1.2, c.z + dz * 1.2, 1.6, tr => {   // schiva tronchi e pietre
    const ox = c.x + dx * 1.2 - tr.x, oz = c.z + dz * 1.2 - tr.z, od = Math.hypot(ox, oz) || 1;
    if (od < tr.r + 0.7) { dx += ox / od * 0.9; dz += oz / od * 0.9; }
  });
  const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
  c.x += dx * V * dt; c.z += dz * V * dt; c.fase += dt * 24;
  const y = quota(c.x, c.z);
  c.g.position.set(c.x, y, c.z);
  c.g.rotation.y = Math.atan2(dx, dz);
  // galoppo: davanti e dietro sfasate, il corpo che beccheggia
  c.corpo.position.y = Math.abs(Math.sin(c.fase * 0.5)) * 0.12;
  c.corpo.rotation.x = Math.sin(c.fase) * 0.09;
  c.zampe.forEach((z, i) => { z.rotation.x = Math.sin(c.fase + (i < 2 ? 0 : 2.4) + (i % 2) * 0.5) * 0.9; });
  if (t > c.fine || Math.hypot(c.x - io.x, c.z - io.z) > 80) { c.attivo = false; c.g.visible = false; for (const a of [c.voce, c.passi]) if (a && a.isPlaying) a.stop(); }
}

/* ════════ PAESE ════════ */
const CASE = [];   // [{pts, minx, maxx, minz, maxz}]
function creaPaese(osm) {
  const muri = [], tetti = [];
  const r = rand(77);
  for (const pts of osm.case) {
    if (pts.length < 3) continue;
    const forma = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
    let qmin = Infinity, qmax = -Infinity;
    for (const p of pts) { const q = quota(p[0], p[1]); qmin = Math.min(qmin, q); qmax = Math.max(qmax, q); }
    const h = 3.6 + r() * 2.2 + (qmax - qmin);
    const g = new THREE.ExtrudeGeometry(forma, { depth: h, bevelEnabled: false });
    g.rotateX(Math.PI / 2);
    g.translate(0, qmin - 0.8 + h, 0);
    muri.push(g);
    // tetto: una lastra scura che sporge un po'
    const tetto = new THREE.ExtrudeGeometry(forma, { depth: 0.3, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.15, bevelSegments: 1 });
    tetto.rotateX(Math.PI / 2); tetto.translate(0, qmin - 0.8 + h + 0.35, 0);
    tetti.push(tetto);
    let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
    for (const p of pts) { minx = Math.min(minx, p[0]); maxx = Math.max(maxx, p[0]); minz = Math.min(minz, p[1]); maxz = Math.max(maxz, p[1]); }
    CASE.push({ pts, minx, maxx, minz, maxz, alto: qmin - 0.8 + h + 0.35 });
  }
  if (!muri.length) return;
  const unisci = l => { const g = mergeGeometries(l.map(x => x.index ? x.toNonIndexed() : x)); g.clearGroups(); return g; };
  scena.add(new THREE.Mesh(unisci(muri), ps1(new THREE.MeshLambertMaterial({ map: texPs1(TEX.muro, 1 / 3.4) }))));   // pietra a corsi con le finestre
  scena.add(new THREE.Mesh(unisci(tetti), ps1(new THREE.MeshLambertMaterial({ map: texPs1(TEX.tetto, 1 / 1.6), color: 0x8a7a70 }))));
}
function spingiFuoriCase(p, raggio) {
  for (const c of CASE) {
    if (p.x < c.minx - raggio || p.x > c.maxx + raggio || p.z < c.minz - raggio || p.z > c.maxz + raggio) continue;
    const pts = c.pts; let dentro = false, best = Infinity, bx = 0, bz = 0;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, zi] = pts[i], [xj, zj] = pts[j];
      if ((zi > p.z) !== (zj > p.z) && p.x < (xj - xi) * (p.z - zi) / (zj - zi) + xi) dentro = !dentro;
      const dx = xj - xi, dz = zj - zi, L = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((p.x - xi) * dx + (p.z - zi) * dz) / L));
      const cx = xi + t * dx, cz = zi + t * dz, d = Math.hypot(p.x - cx, p.z - cz);
      if (d < best) { best = d; bx = cx; bz = cz; }
    }
    if (dentro || best < raggio) {
      let nx = p.x - bx, nz = p.z - bz; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
      if (dentro) { nx = -nx; nz = -nz; }
      p.x = bx + nx * raggio; p.z = bz + nz * raggio;
    }
  }
}

/* ════════ FONTICELLA ════════ */
const FONTE = { x: -13.5, z: 156.5, rot: 0.6 + Math.PI };   // a 70 m di strada dalla fine del paese; la vasca guarda a nord-ovest
// un punto contato dalla Fonticella: lx = di lato, lz = davanti alla vasca (metri)
function daFonte(lx, lz) { const c = Math.cos(FONTE.rot), s = Math.sin(FONTE.rot); return [FONTE.x + lx * c + lz * s, FONTE.z - lx * s + lz * c]; }
function creaFonte() {
  const pietra = ps1(new THREE.MeshLambertMaterial({ map: TEX.ciottoli, color: 0x8f8a80 }));
  const g = new THREE.Group();
  // la vasca è cava: fondo e quattro sponde, il bordo all'altezza di una seduta (55 cm)
  const pezzo = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), pietra); m.position.set(x, y, z); g.add(m); };
  const L = 2.2, P = 1, H = 0.55, S = 0.14;
  pezzo(L, 0.18, P, 0, 0.09, 0);
  pezzo(L, H, S, 0, H / 2, P / 2 - S / 2); pezzo(L, H, S, 0, H / 2, -P / 2 + S / 2);
  pezzo(S, H, P - 2 * S, L / 2 - S / 2, H / 2, 0); pezzo(S, H, P - 2 * S, -L / 2 + S / 2, H / 2, 0);
  const muro = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.6, 0.4), pietra); muro.position.set(0, 0.8, -0.6); g.add(muro);
  const tAcqua = texPs1(TEX.acqua.clone(), 2, 1); tAcqua.generateMipmaps = true; tAcqua.minFilter = THREE.NearestMipmapNearestFilter; tAcqua.needsUpdate = true;
  const acqua = new THREE.Mesh(new THREE.PlaneGeometry(L - 2 * S, P - 2 * S), ps1(new THREE.MeshLambertMaterial({ map: tAcqua, color: 0x4a6a78, emissive: 0x04080a })));
  FONTE.acqua = tAcqua;
  acqua.rotation.x = -Math.PI / 2; acqua.position.y = H - 0.1; g.add(acqua);   // dieci centimetri sotto il labbro
  // il velo del riflesso di Papi (jumpscare): un filo sopra l'acqua, acceso solo quando serve
  const velo = new THREE.Mesh(acqua.geometry, new THREE.MeshBasicMaterial({ visible: false }));
  velo.rotation.x = -Math.PI / 2; velo.position.y = H - 0.1 + 0.004; velo.renderOrder = 2; velo.visible = false; g.add(velo);
  FONTE.velo = velo; FONTE.yAcqua = quota(FONTE.x, FONTE.z) + H - 0.1;
  const tubo = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 6), ps1(new THREE.MeshLambertMaterial({ color: 0x333333 })));
  tubo.rotation.x = Math.PI / 2; tubo.position.set(0, 1.1, -0.3); g.add(tubo);
  g.position.set(FONTE.x, quota(FONTE.x, FONTE.z), FONTE.z);
  g.rotation.y = FONTE.rot;
  scena.add(g);
  aggiungiTronco({ x: FONTE.x, z: FONTE.z, r: 1.1, mesh: null });
}

/* ════════ FOGLI ════════ */
// [x, z]: il giro del 25/12 (Leo): Guerrino ti porta a est, e il giro continua di là; il ponte est, il bosco in mezzo,
// i ponti a nord e a ovest, Capricchia, i boschi a nord e il Greppo. Niente entro 200 m dalla casa di Papi, che dev'essere
// una sorpresa, e più di 100 m fra una e l'altra, che una scansione 5G presa accanto a una Polaroid non trovi già la prossima.
// Il foglio va inchiodato sulla superficie verticale più vicina: un tronco o il muro di una casa (vedi creaBosco);
// se il punto è su un ponte sta sotto, sulla parete dell'arco (ancoraArco). La 7ª è quella infestata: serve un tronco
// con un po' di largo dietro (postoFoto).
const FOGLI_POS = [
  [28, 169], [127, 131], [-82, 48], [-218, 235], [-6.5, -90.3],
  [-212.8, 33.9], [-176, -122], [42, 10], [-24, -196], [120, -302],
];
const FOGLI_ANCORE = [];   // {x, z, dir, giu}: dove sta davvero ogni foglio, verso dove guarda e quanto pende in basso
const FOGLI = [];
// (fase 4, 16/12) i fogli ora sono le 10 Polaroid di Leo: foto vere, pixelate e ridotte di colori
// (texture/ps1/polaroid.png, 5×2 Polaroid da 88×106 px, la fa strumenti/polaroid.py). Nel codice si chiamano ancora FOGLI
// (anche nei salvataggi): conta l'ordine, la Polaroid n è la casella n della texture.
const POLAROID = { w: 0.26, h: 0.26 * 106 / 88 };
function geoPolaroid(n, w = POLAROID.w, h = POLAROID.h) {
  const geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv;
  const u0 = (n % 5) / 5, v0 = 1 - (Math.floor(n / 5) + 1) / 2;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) / 5, v0 + uv.getY(i) / 2);
  return geo;
}
let matPolaroid = null;
const materialePolaroid = () => matPolaroid ||= ps1(new THREE.MeshLambertMaterial({ map: TEX.polaroid, color: 0xa8a49a, emissive: 0x24221b, side: THREE.DoubleSide }));   // un filo più chiare al buio
function creaFogli() {
  const mat = materialePolaroid();
  for (const [n, { x: px, z: pz, dir, y, albero, giu = 0 }] of FOGLI_ANCORE.entries()) {
    const m = new THREE.Mesh(geoPolaroid(n), mat);
    m.position.set(px, y, pz);
    m.rotation.set(giu, dir, (Math.random() - 0.5) * 0.2, 'YXZ');
    scena.add(m);
    FOGLI.push({ m, n, x: px, z: pz, preso: false, albero });
  }
}

/* ════════ PERSONAGGI: GUERRINO E PAPI ════════ */
// Guerrino: l'export nuovo di Leo da Rodin, tutto dallo stesso file (modello, scheletro e 9 animazioni:
// mischiare il modello vecchio con le animazioni nuove gli storceva spalle e braccia)
// (jab, combo, affondo, stanco, calcioAlto, pugno, calcio, calcio2, cammina).
// Papi: in piedi alto 5 metri (Leo, 26/12; prima 4,5. Di corsa, curvo, ne fa 3,9).
const guerrino = { g: new THREE.Group(), x: 0, z: 0, rot: 0, tappa: 0, vel: 0, prossimo: 0, mena: false, tinta: 0x77716a, scala: 1 };
const papi = { g: new THREE.Group(), x: 0, z: 0, rot: 0, vel: 0, stato: 'assente', prossimo: 0, fine: 0, tinta: 0x9a9690, scala: 5.1 / 1.9, pres: 0, presV: 0, vis: 0 };
function preparaPersonaggio(p, modello) {
  const m = modello.scene;
  p.mat = [];
  // Lambert come il resto della scena: col PBR la torcia li sbianca
  m.traverse(o => {
    if (!o.isMesh) return;
    o.frustumCulled = false;
    const v = o.material;
    o.material = ps1(new THREE.MeshLambertMaterial({ map: v.map || null, normalMap: v.normalMap || null, color: p.tinta }));
    p.mat.push(o.material);
  });
  m.scale.setScalar(p.scala);
  p.corpo = m; p.g.add(m);
  p.mixer = new THREE.AnimationMixer(m);
  p.az = {}; p.v0 = {};
  for (const clip of modello.animations) {
    // tolgo lo spostamento in avanti delle anche: dove va lo decide il gioco.
    // v0 = metri al secondo dell'animazione originale (già in scala)
    const tr = clip.tracks.find(t => /Hips\.position$/.test(t.name));
    if (tr) {
      const v = tr.values, n = v.length / 3;
      p.v0[clip.name] = Math.max(0.3, Math.hypot(v[(n - 1) * 3] - v[0], v[(n - 1) * 3 + 2] - v[2]) / clip.duration * p.scala);
      for (let i = 0; i < n; i++) { v[i * 3] = v[0]; v[i * 3 + 2] = v[2]; }
    }
    p.az[clip.name] = p.mixer.clipAction(clip);
  }
  p.corrente = null; p.nomeAz = '';
  scena.add(p.g);
}
// passa a un'animazione con una dissolvenza; una = una volta sola e resta sull'ultimo fotogramma
function recita(p, nome, una = false, fade = 0.25) {
  const a = p.az[nome]; if (!a) return null;
  if (p.corrente === a && !una) return a;
  a.reset(); a.setLoop(una ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = una; a.timeScale = 1;
  a.play();
  if (p.corrente && p.corrente !== a) p.corrente.crossFadeTo(a, fade, false);
  p.corrente = a; p.nomeAz = nome;
  return a;
}
function finita(p) { const a = p.corrente; return !a || (a.loop === THREE.LoopOnce && a.time >= a.getClip().duration - 0.02); }

function creaGuerrino(modello, roncola) {
  preparaPersonaggio(guerrino, modello);
  const m = guerrino.corpo, osso = n => m.getObjectByName(n);
  // posa da fermo: il fotogramma della camminata con i piedi più vicini
  const cam = guerrino.az.cammina;
  if (cam) {
    cam.play();
    const clip = cam.getClip(), piedeS = osso('LeftFoot'), piedeD = osso('RightFoot'), a = new THREE.Vector3(), b = new THREE.Vector3();
    let best = 0, bd = Infinity;
    for (let t = 0; t < clip.duration; t += clip.duration / 32) {
      guerrino.mixer.setTime(t); m.updateMatrixWorld(true);
      const d = piedeS.getWorldPosition(a).distanceTo(piedeD.getWorldPosition(b));
      if (d < bd) { bd = d; best = t; }
    }
    guerrino.tFermo = best; cam.stop();
    recita(guerrino, 'cammina');
  }
  // la roncola di Leo in mano destra: il manico passa dentro il pugno (asse x della mano, dal mignolo
  // all'indice), la lama esce dal lato del pollice col filo verso le nocche
  const mano = osso('RightHand');
  if (roncola && mano) {
    const r = roncola.scene;
    r.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.material = ps1(new THREE.MeshLambertMaterial({ map: o.material.map, color: 0x9c9890 })); } });
    r.position.set(0, -1.65, 0);            // il punto del manico che sta nel palmo (modello alto 1,9)
    const giro = new THREE.Group(); giro.add(r); giro.rotation.y = -Math.PI / 2;
    const perno = new THREE.Group(); perno.add(giro);
    perno.scale.setScalar(0.27); perno.position.set(0, 0.13, 0.03); perno.rotation.set(0, 0, Math.PI / 2);
    mano.add(perno); guerrino.roncola = perno;
    creaRoncolaMia(r);
  }
  // per il jumpscare in cui Papi diventa lui: Guerrino si rifà dalla polvere (MATERIALIZZA)
  m.traverse(o => { if (o.isMesh) o.material.onBeforeCompile = sh => { ps1Shader(sh); shaderSfalda(sh, MATERIALIZZA, true); }; });
}
function creaPapi(modello) {
  // la seduta di Guerrino sullo scheletro di Papi, per quando si finge lui sulla vasca (Leo, 22/12)
  const stanco = guerrino.az && guerrino.az.stanco;
  if (stanco) try { const c = ritargetta(THREE, guerrino.corpo, stanco.getClip(), modello.scene, 'seduto'); if (c) modello.animations.push(c); } catch (e) { console.warn(e); }
  preparaPersonaggio(papi, modello);
  for (const m of papi.mat) { m.fog = false; m.onBeforeCompile = shaderPapi; }   // la nebbia gliela metto io: vedi aspettoPapi
  papi.g.visible = false;
  recita(papi, 'gattona');
  // gli occhi: un filo di luce verde, che nell'ombra delle fratte lo tradisce
  papi.testa = papi.corpo.getObjectByName('Head');
  const cv = document.createElement('canvas'); cv.width = cv.height = 32;
  const c2 = cv.getContext('2d'), gr = c2.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  c2.fillStyle = gr; c2.fillRect(0, 0, 32, 32);
  const tex = new THREE.CanvasTexture(cv); tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;   // piccolo da lontano: senza mipmap non si spegne
  papi.occhi = [-1, 1].map(lato => {
    // alphaTest: il bordo quasi trasparente non conta come verde (vedi contaVerde)
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0x7dff70, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0, alphaTest: 0.06 }));
    s.userData.lato = lato; s.visible = false; contaVerde(s); scena.add(s); return s;
  });
}
// la testa ad alta definizione (tagliata dal modello originale di Leo): serve solo nella presa, dove la
// faccia riempie lo schermo e si avvita. Sta attaccata all'osso della testa, nella posa di riferimento
const TESTA_BIND = [0.99766582, 0.00951965, -0.0676183, 0, -0.01065195, 0.99980855, -0.01640457, 0, 0.06744922, 0.01708659, 0.9975763, 0, 0.00537155, -1.64805567, 0.03404692, 1];
function creaTestaPapi(m) {
  let pelle = null; papi.corpo.traverse(o => { if (o.isSkinnedMesh) pelle = o; });
  let mesh = null; m.scene.traverse(o => { if (o.isMesh) mesh = o; });
  if (!pelle || !mesh) return;
  const i = pelle.skeleton.bones.indexOf(papi.testa); if (i < 0) return;
  const tela = new THREE.Group(); tela.matrixAutoUpdate = false;
  // la testa fine è in metri, come il modello originale: le serve la bind inversa originale dell'osso Head
  // (quella di papi.glb è compressa da gltfpack). Un filo più grande, così copre la testa leggera che ci sta sotto
  tela.matrix.makeScale(1.015, 1.015, 1.015).multiply(new THREE.Matrix4().fromArray(TESTA_BIND));
  // la sua texture, non quella del corpo: gltfpack dà a ogni file il suo KHR_texture_transform per le UV
  // quantizzate, e con quello del corpo la faccia si riempiva di toppe grigie (Leo, 4/12)
  const mat = ps1(new THREE.MeshLambertMaterial({ map: mesh.material.map || papi.mat[0].map, color: papi.tinta }));
  mat.fog = false; mat.onBeforeCompile = shaderPapi;
  // attorno alla bocca il viso va spezzato fitto, se no quando si spalanca si piega a triangoloni
  mesh.material = mat; mesh.frustumCulled = false; papi.mat.push(mat);
  tela.add(mesh); papi.testa.add(tela); papi.testaHD = tela;
  // (la distanza dagli occhi si misura nel mondo, in metri)
  papi.g.updateMatrixWorld(true);
  try { mesh.geometry = suddividiViso(mesh.geometry, mesh.matrixWorld, papi.testa.localToWorld(new THREE.Vector3(VOLTO.mezzo, OCCHI[1] + VOLTO.bocca - 0.02, OCCHI[2])), 0.24, 2); } catch (e) { console.warn(e); }
  try { renderer.compile(tela, camera, scena); } catch (e) {}   // lo shader pronto subito, non al momento della presa
  tela.visible = false;
}
// Prima della bossfight Papi non si vede mai davvero (Leo, 23/12): una sagoma annerita con gli occhi verdi, anche alla
// torcia, da vicino e nella presa. Solo nella casa si scopre
const papiOmbra = () => storia !== 'casa' && storia !== 'fine';
const LUCE_OMBRA = { torcia: 0.007, presa: 0.045, resto: 0.045 };   // quanto si intravedono i lineamenti
// allo sfarfallio della torcia, a due metri da te
const papiAllaTorcia = () => SPETTRO.tipo === 'torcia' && (papi.stato === 'apparizione' || papi.stato === 'disgrega');
const VERDE_OCCHI = new THREE.Color(0x7dff70), ROSSO_OCCHI = new THREE.Color(0xff1408);
const _occhio = new THREE.Vector3(), OCCHI = [0.032, 0.13, 0.17], _verso = new THREE.Vector3();
// le pupille nere del modello, misurate sulla faccia dietro agli occhiali: [corpo], [testa fine] (Leo, 25/12)
const PUPILLE = [[[-0.0457, 0.12, 0.119], [0.021, 0.1053, 0.137]], [[-0.048, 0.122, 0.124], [0.021, 0.1067, 0.139]]];
const pupilla = (lato, v) => papi.testa.localToWorld(v.fromArray(PUPILLE[papi.testaHD && papi.testaHD.visible ? 1 : 0][lato > 0 ? 1 : 0]));
function occhiPapi() {
  if (!papi.occhi || !papi.testa) return;
  const su = papi.g.visible && papi.pres > 0.02 && papi.stato !== 'assente' && DISGREGA.prog.value < 0.6;
  for (const s of papi.occhi) s.visible = su;
  if (!su) return;
  papi.testa.updateWorldMatrix(true, false);
  const d = Math.hypot(io.x - papi.x, io.z - papi.z), nebbia = Math.exp(-Math.pow(scena.fog.density * d, 2) * 0.6);
  const resta = Math.min(1, (0.6 - DISGREGA.prog.value) / 0.3);   // mentre si sfalda gli occhi si spengono per ultimi
  const bossRosso = papi.stato === 'boss' && BOSSO ? BOSSO.rosso : 0;   // nella casa, quando si incazza, restano accesi anche da vicino
  for (const s of papi.occhi) {
    pupilla(s.userData.lato, _occhio);
    s.position.copy(_occhio);
    s.material.color.copy(VERDE_OCCHI).lerp(ROSSO_OCCHI, Math.max(FURIA.rosso, bossRosso));
    const lato = (0.03 + Math.min(d, 60) * 0.014) * (papi.buio || papiAllaTorcia() ? 1.5 : 1) * (1 + 0.35 * Math.max(FURIA.rosso, 1.6 * bossRosso));    // mai meno di un paio di pixel, anche da lontano
    s.scale.set(lato, lato, 1);
    // visto da davanti il bagliore viene un filo verso di te, sulla stessa linea: resta sulla pupilla e il naso non lo taglia
    _verso.subVectors(camera.position, _occhio); const quanto = _verso.length() || 1; _verso.divideScalar(quanto);
    if (_verso.dot(_of.set(-0.25, 0, 1).transformDirection(papi.testa.matrixWorld)) > 0.25) s.position.addScaledVector(_verso, Math.min(lato * 0.5, quanto * 0.3));
    s.material.opacity = Math.max(bossRosso * resta, (papi.stato === 'sbircia' ? 0.95 : 0.75) * papi.pres * resta * (papi.buio || papi.stato === 'preso' ? 1.33 : papiOmbra() ? 1.33 * Math.max(0.3, nebbia) : Math.max(0.3, nebbia) * Math.max(0, Math.min(1, (d - 2.5) / 3))));   // scoperto (nella casa), da vicino lo vedi in faccia: il riflesso sparisce
  }
}
// Da lontano Papi è una sagoma nera contro la nebbia grigia (prende meno nebbia degli alberi, così
// stacca); da vicino, alla torcia, si vede com'è. Compare e sparisce sfumando nella nebbia.
function aspettoPapi(dt) {
  // allo sfarfallio della torcia è a due metri: la testa fine, come nella presa
  if (papi.testaHD && PRESA.t < 0) papi.testaHD.visible = papiAllaTorcia();
  occhiPapi();
  if (!papi.g.visible) return;
  const passo = dt / 1.1;
  papi.pres += Math.max(-passo, Math.min(passo, papi.presV - papi.pres));
  if (papi.pres <= 0 && papi.presV <= 0) { papi.g.visible = false; return; }
  const d = Math.hypot(io.x - papi.x, io.z - papi.z);
  let luce = fase === 'morto' ? 1 : papi.buio ? 0 : Math.max(0, Math.min(1, (10 - d) / 5));   // nella presa: il viso scuro
  if (papiOmbra()) luce *= papi.stato === 'preso' ? LUCE_OMBRA.presa : papiAllaTorcia() ? LUCE_OMBRA.torcia : LUCE_OMBRA.resto;
  const nebbia = (1 - Math.exp(-Math.pow(scena.fog.density * d, 2))) * 0.4;
  for (const m of papi.mat) {
    m.color.setHex(papi.tinta).multiplyScalar(luce * papi.pres);
    m.emissive.copy(NEBBIA).multiplyScalar(1 - papi.pres * (1 - nebbia));
  }
}
function mostraPapi() { papi.g.visible = true; papi.pres = 0; papi.presV = 1; }
function viaPapi(subito) { papi.presV = 0; if (subito) { papi.pres = 0; papi.g.visible = false; } }
// fermo: non ha un'animazione da fermo, tengo un fotogramma. Accovacciato: quello della strisciata
const PAPI_FERMO = ['salto', 0], PAPI_GIU = ['urlo', 0.6];   // giù: in ginocchio, dal salto con l'urlo
function papiInPiedi(fade = 0.3, posa = PAPI_FERMO) {
  const a = recita(papi, posa[0], true, fade);
  if (a) { a.time = a.getClip().duration * posa[1]; a.paused = true; }
}
const papiGiu = (fade = 0.3) => papiInPiedi(fade, PAPI_GIU);

function animaGuerrino(dt) {
  if (!guerrino.mixer) return;
  guerrino.g.visible = Math.hypot(guerrino.x - io.x, guerrino.z - io.z) < 75 && !guerrino.nascosto;
  if (!guerrino.g.visible && !guerrino.mena) return;
  const cam = guerrino.az.cammina;
  if (guerrino.corrente === cam && cam) {
    const v = guerrino.vel || 0;
    if (v > 0.05) { cam.paused = false; cam.timeScale = v / (guerrino.v0.cammina || 1.2); }
    else { cam.paused = true; cam.time += (guerrino.tFermo - cam.time) * Math.min(1, dt * 6); }
  }
  guerrino.mixer.update(dt);
}
function animaPapi(dt) {
  if (!papi.mixer || !papi.g.visible) return;
  const a = papi.corrente;
  if (a && ANDATURE.includes(papi.nomeAz)) {
    const v = papi.vel || 0;
    a.paused = v < 0.05;
    if (v >= 0.05) a.timeScale = Math.min(3, v / (papi.v0[papi.nomeAz] || 1));
  }
  if (papi.rag) { aggiornaRagdoll(papi, dt); return; }
  if (papi.stato !== 'disgrega' && !(papi.gelo > 0 && INCHIODABILE.includes(papi.stato))) papi.mixer.update(dt);   // mentre si disfa resta com'era
  if (papi.stato === 'preso' || (papi.stato === 'apparizione' && papi.testa)) testaVerso(papi.stato === 'preso' || papi.buio ? 0.06 : 0.22, papi.stato === 'preso' ? PRESA.guarda : 1);
  if (papi.stato === 'boss' && BOSSO) BOSSO.corpo(dt);
}
// l'osso della testa girato dritto verso di te (un po' storto, 'piega' in radianti): nei jumpscare e nella presa ti fissa
const _qT = new THREE.Quaternion(), _qP = new THREE.Quaternion(), _mT = new THREE.Matrix4(), _vT1 = new THREE.Vector3(), _vT2 = new THREE.Vector3(), _vT3 = new THREE.Vector3(), _suT = new THREE.Vector3(0, 1, 0), _avT = new THREE.Vector3(0, 0, 1);
const VOLTO = { giro: 0.3, mezzo: -0.045, bocca: -0.082 };   // il viso del modello è un po' girato rispetto all'osso; la bocca, dagli occhi (metri del modello)
function testaVerso(piega, quanto = 1) {
  const o = papi.testa; if (!o) return;
  o.updateWorldMatrix(true, false);
  o.getWorldPosition(_vT1); camera.getWorldPosition(_vT2);
  // nella presa sta a un palmo: dritto contro lo sguardo. Se no mira coi suoi occhi, che stanno sopra l'osso
  if (papi.stato === 'preso') _vT2.copy(_vT1).sub(camera.getWorldDirection(_vT3)); else _vT2.y -= 0.3;
  _qT.setFromRotationMatrix(_mT.lookAt(_vT2, _vT1, _suT)).multiply(_qP.setFromAxisAngle(_avT, piega)).multiply(_qP.setFromAxisAngle(_suT, VOLTO.giro));
  o.quaternion.slerp(o.parent.getWorldQuaternion(_qP).invert().multiply(_qT), quanto);
}

/* ════════ AUDIO ════════ */
const ascolto = new THREE.AudioListener();
camera.add(ascolto);
let ambiente, fosso, fiatone, rumore, rumoreGain;
// il mix (mix.js): un volume in dB per ogni gruppo di suoni, che Leo regola dal mixer (mixer.html)
const MIX = caricaMix();
const mixG = id => lineare(MIX[id] ?? 0);
function applicaMix() {
  ascolto.setMasterVolume(mixG('generale') * IMPOSTA.volume);
  if (ambiente) ambiente.setVolume(0.275 * mixG('ambiente'));
  if (MUS.bus) MUS.bus.gain.value = mixG('musica') * IMPOSTA.musica;
  try { if (EV.pioggia) EV.pioggia.g.gain.setTargetAtTime(EV.pioggia.vol * mixG('temporale'), ascolto.context.currentTime, 0.1); } catch (e) {}   // il temporale in diretta dal mixer
  FISCHIO.vol = -1; for (const n in MUS.pezzi) MUS.pezzi[n].ob = -1;   // al prossimo giro riprendono il volume nuovo
  if (INTRO.s) INTRO.g.gain.setTargetAtTime(volumeIntro(), ascolto.context.currentTime, 0.05);
  if (RADIO.a) RADIO.a.setVolume(VOL_RADIO * mixG('radioCaro'));
}
// il mixer aperto in un'altra scheda manda il mix in diretta
try {
  const bc = new BroadcastChannel(CANALE_DIRETTA);
  bc.onmessage = e => {
    if (e.data && e.data.mix) { Object.assign(MIX, e.data.mix); applicaMix(); }
    if (e.data && e.data.chi) bc.postMessage({ gioco: true });
  };
} catch (e) {}
function suono(nome, vol = 1, rate = 1, canale = null) {
  if (!buf[nome]) return null;
  const a = new THREE.Audio(ascolto); a.setBuffer(buf[nome]); a.setVolume(vol * (canale ? mixG(canale) : 1)); a.setPlaybackRate(rate); a.play();
  return a;
}
function preparaAudio() {
  const loop = (nome, vol) => { if (!buf[nome]) return null; const a = new THREE.Audio(ascolto); a.setBuffer(buf[nome]); a.setLoop(true); a.setVolume(vol); return a; };
  ambiente = loop('notte', 0.275 * mixG('ambiente'));   // −6 dB (Leo)
  fosso = loop('fosso', 0);
  // statico: rumore bianco generato
  const ctx = ascolto.context, len = ctx.sampleRate * 2;
  const b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  rumore = new THREE.Audio(ascolto); rumore.setBuffer(b); rumore.setLoop(true); rumore.setVolume(0);
  const posizionale = (dove, rif, y) => {
    const a = new THREE.PositionalAudio(ascolto);
    a.setRefDistance(rif); a.setRolloffFactor(0.9); a.setDistanceModel('inverse'); a.position.set(0, y, 0);
    dove.add(a); return a;
  };
  pugnoAudio = posizionale(guerrino.g, 8, 1.2);   // i colpi di Guerrino calano con la distanza come tutto il resto, senza eco (Leo, 27/12)
  papiVoce = posizionale(papi.g, 8, 2);
  papiGrida = posizionale(papi.g, 8, 3);   // urla e grida: le frasche dei suoi movimenti non le troncano
  papiPassi = posizionale(papi.g, 7, 0.2);
  VOCE = creaVocePapi({
    papi, buf, mix: mixG, voci: [0, 1, 2].map(() => posizionale(papi.g, 8, 3.6)),   // tre, così la coda di una frase non viene troncata dalla prossima
    attiva: () => fase === 'gioco' && papi.g.visible, pausa: () => fase === 'pausa', furia: () => FURIA.attiva, dist: () => Math.hypot(io.x - papi.x, io.z - papi.z),
    boss: () => papi.stato === 'boss' ? BOSS.stato : null,
  });
  scena.add(REGIA.punto); REGIA.voce = posizionale(REGIA.punto, 9, 1.5);
  cinghiale.voce = posizionale(cinghiale.g, 9, 0.6);
  cinghiale.passi = posizionale(cinghiale.g, 7, 0.2);
  tagliaPassi();
  applicaMix();
}
// sfx/passi.mp3 è un nastro a caselle da 1,2 s: 5 passi sul sottobosco, 5 di corsa, 5 sul sentiero,
// 5 di corsa, i due atterraggi del salto, i due grugniti del cinghiale, 5 passi nell'acqua, 3 di corsa,
// l'atterraggio nell'acqua e 3 zoccoli (Oculus Audio Pack, CC BY 4.0, e il Nature Sounds Pack di Leo).
// sfx/colpi.mp3: 12 colpi di roncola e 12 pugni sull'albero, caselle da 1,7 s (registrati da Leo)
const NASTRO = ['s1', 's2', 's3', 's4', 's5', 'sc1', 'sc2', 'sc3', 'sc4', 'sc5', 't1', 't2', 't3', 't4', 't5', 'tc1', 'tc2', 'tc3', 'tc4', 'tc5', 'giuS', 'giuT', 'cing1', 'cing2',
  'a1', 'a2', 'a3', 'a4', 'a5', 'ac1', 'ac2', 'ac3', 'giuA', 'zoc1', 'zoc2', 'zoc3'];
function taglia(b, nomi, casella, lung) {
  if (!b) return;
  const ctx = ascolto.context, R = b.sampleRate, d = b.getChannelData(0), len = Math.round(lung * R);
  nomi.forEach((n, k) => {
    const da = Math.round((k * casella + 0.01) * R), o = ctx.createBuffer(1, len, R);
    o.getChannelData(0).set(d.subarray(da, Math.min(d.length, da + len)));
    buf[n] = o;
  });
}
function tagliaPassi() {
  taglia(buf.passi, NASTRO.map(n => n), 1.2, 1.16);
  taglia(buf.colpi, Array.from({ length: 24 }, (_, k) => (k < 12 ? 'ron' : 'pug') + (k % 12)), 1.7, 1.66);
  taglia(buf.fendente, ['fen0', 'fen1', 'fen2'], 0.6, 0.58);
}
// dove metti i piedi: sentiero, acqua (guadi il fosso) o sottobosco
function suolo() { return sulPonte(io.x, io.z) !== null ? 'sentiero' : distFosso(io.x, io.z) < 1.1 ? 'acqua' : suSentiero(io.x, io.z) ? 'sentiero' : 'sottobosco'; }
let ultimoPasso = 0;
function suonoPasso(corre) {
  const s = suolo(), max = s === 'acqua' && corre ? 3 : 5;
  let n; do { n = 1 + (Math.random() * max | 0); } while (n === ultimoPasso && max > 1);
  ultimoPasso = n;
  const nome = s === 'acqua' ? 'a' + (corre ? 'c' : '') + n : (s === 'sentiero' ? 't' : 's') + (corre ? 'c' : '') + n;
  const canale = s === 'acqua' ? 'passiAcqua' : s === 'sentiero' ? 'passiSentiero' : 'passiSottobosco';
  suono(nome, (corre ? 0.5 : 0.4) * (io.giu ? 0.45 : 1) * (passiLeggeri() ? 0.35 : 1), 0.94 + Math.random() * 0.12, canale);
}
// la voce di Guerrino: un colpetto d'onda quadra a ogni lettera, come nei giochi vecchi
let blipBuf = null;
function blip() {
  const ctx = ascolto.context;
  if (!blipBuf) {
    const n = ctx.sampleRate * 0.05 | 0; blipBuf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = blipBuf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = ((i / ctx.sampleRate * 132) % 1 < 0.5 ? 1 : -1) * Math.min(1, i / 30) * Math.pow(1 - i / n, 1.6);
  }
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = blipBuf; s.playbackRate.value = 0.86 + Math.random() * 0.3; g.gain.value = 0.085 * mixG('voce');
  s.connect(g); g.connect(ascolto.getInput()); s.start();
}

/* ════════ COLONNA SONORA (i dieci pezzi di Leo) ════════
   Sono lunghi tutti uguale (un giro = 85,24 s) e girano insieme, a tempo, dal primo all'ultimo: il gioco
   alza e abbassa ciascuno secondo quello che succede.
     foglio1..5      entrano uno alla volta e restano: al 2°, 4°, 6°, 8° e 10° foglio
     prossimita      sale da 30 m da Papi, al massimo a 2 m
     papi-in-vista   finché sullo schermo ci sono i pixel verdi dei suoi occhi, forte quanto si vedono
     fiato           mentre recuperi il fiato
     torcia          finché la torcia è accesa
     distanza        vicino alla casa di Papi: comincia a 50 m dalla casa e sale fino a 10 m
   Nei file il giro ha 0,25 s di coda prima e 0,25 s di testa dopo: una finestra lunga un giro si chiude
   senza scatto ovunque cada, anche col ritardo che aggiunge l'mp3. */
const MUS = {
  giro: GIRO, da: INIZIO_GIRO, t0: 0, bus: null, tic: 0, pezzi: {},
  // frequenza del file, secondi di salita e di discesa. Il volume di base è in mix.js (PEZZI): i tre pezzi
  // più bassi nel mix di Leo (papi-in-vista, torcia, distanza) sono alzati, se no non si sentono
  elenco: {
    foglio1: [24000, 3, 1.4], foglio2: [24000, 3, 1.4], foglio3: [24000, 3, 1.4], foglio4: [24000, 3, 1.4], foglio5: [24000, 3, 1.4],
    prossimita: [24000, 0.35, 0.6], 'papi-in-vista': [44100, 0.04, 0.5], fiato: [24000, 0.12, 0.12], torcia: [44100, 0.06, 0.12], distanza: [24000, 1, 1],
  },
};
function caricaPezzo(nome) {
  if (MUS.pezzi[nome] || !MUS.bus) return;
  const ctx = ascolto.context, [hz] = MUS.elenco[nome];
  const pz = MUS.pezzi[nome] = { g: ctx.createGain(), ob: 0, pronto: false };
  pz.g.gain.value = 0; pz.g.connect(MUS.bus);
  fetch('musica/' + nome + '.mp3').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(dati => {
    // decodifico alla frequenza del file e non a quella della scheda audio: metà della memoria
    let dec = ctx;
    try { dec = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, hz); } catch (e) {}
    return new Promise((ok, ko) => { const pr = dec.decodeAudioData(dati, ok, ko); if (pr && pr.catch) pr.catch(ko); });
  }).then(b => {
    const s = ctx.createBufferSource(), da = Math.max(0, Math.min(MUS.da, b.duration - MUS.giro - 0.01));
    pz.buf = b; s.buffer = b; s.loop = true; s.loopStart = da; s.loopEnd = Math.min(b.duration, da + MUS.giro);
    s.connect(pz.g);
    const quando = ctx.currentTime + 0.06;
    if (!MUS.t0) MUS.t0 = quando;
    s.start(quando, da + ((quando - MUS.t0) % MUS.giro));   // entra a tempo con quelli che già girano
    pz.pronto = true; pz.ob = -1;
  }).catch(e => { console.warn('colonna sonora: ' + nome + ' non caricato', e); });
}
function avviaMusica() {
  if (MUS.bus) return;
  MUS.bus = ascolto.context.createGain(); MUS.bus.gain.value = mixG('musica') * IMPOSTA.musica; MUS.bus.connect(ascolto.getInput());
  for (const n of ['torcia', 'distanza', 'fiato']) caricaPezzo(n);
}
// Il fischio (Leo, 27/12): suona solo mentre il verde dei suoi occhi è sullo schermo, letto dai pixel dell'immagine finita
// (misuraVerde), e forte quanto si vedono: 0 dB da vicino e belli accesi, fino a -24 dB appena visibili in fondo alla nebbia
const FISCHIO = { vol: 0, db: -99 };
function aggiornaFischio() {
  const su = fase !== 'vinto' && FURIA.rosso < 0.5 && verdeVisto();
  const vicino = Math.max(0, Math.min(1, 1 - Math.log(VERDE.d / 5) / Math.log(10)));   // 1 fino a 5 m, 0 a 50 m
  FISCHIO.db = su ? -24 * (1 - (vicino + VERDE.quanto) / 2) : -99;
  const pz = MUS.pezzi['papi-in-vista']; if (!pz || !pz.pronto) return;
  const v = su ? lineare(FISCHIO.db) * PEZZI['papi-in-vista'] * mixG('mus-papi-in-vista') : 0;
  if (Math.abs(v - FISCHIO.vol) < 0.01 && (v > 0) === (FISCHIO.vol > 0)) return;
  pz.g.gain.setTargetAtTime(v, ascolto.context.currentTime, v > FISCHIO.vol ? 0.015 : 0.03);
  FISCHIO.vol = v; pz.ob = su ? +lineare(FISCHIO.db).toFixed(3) : 0;
}
function aggiornaMusica(dt) {
  aggiornaFischio();
  if (!MUS.bus || (MUS.tic -= dt) > 0) return;
  MUS.tic = 0.1;
  const ob = {}, lim = v => Math.max(0, Math.min(1, v));
  for (let k = 1; k <= 5; k++) {
    if (io.fogli >= 2 * k - 1) caricaPezzo('foglio' + k);   // lo scarico un foglio prima che serva
    ob['foglio' + k] = io.fogli >= 2 * k ? 1 : 0;
  }
  if (storia === 'solo' || storia === 'caccia') { caricaPezzo('prossimita'); caricaPezzo('papi-in-vista'); }
  const ce = papi.stato !== 'assente' && papi.g.visible && fase !== 'vinto';
  ob.prossimita = ce ? lim((30 - Math.hypot(io.x - papi.x, io.z - papi.z)) / 28) * papi.pres : 0;
  if (['apparizione', 'disgrega', 'riflesso', 'finto', 'grida'].includes(papi.stato)) ob.prossimita = 0;   // il jumpscare alle spalle: zitto finché non ti giri
  // il battito: sale mentre consumi il fiato, scende mentre lo recuperi; ma solo se Papi è nei dintorni (Leo, 17/11)
  const vicino = storia === 'casa' ? 1 : ce ? lim((45 - Math.hypot(io.x - papi.x, io.z - papi.z)) / 15) : 0;
  ob.fiato = FURIA.attiva ? 1 : FERITA.resta > 0 ? 0 : lim((1 - io.fiato) * 1.3) * vicino;   // da ferito il cuore batte per conto suo (aggiornaFerita)
  ob.torcia = io.torcia ? 1 : 0;
  ob.distanza = lim((50 - Math.hypot(io.x - CASA.x, io.z - CASA.z)) / 40);   // solo nel raggio di 50 m dalla casa di Papi, pieno a 10 m (Leo, 22/12)
  const ora = ascolto.context.currentTime;
  for (const n in MUS.pezzi) {
    if (n === 'papi-in-vista') continue;   // aggiornaFischio, a ogni fotogramma
    const pz = MUS.pezzi[n], v = ob[n] || 0;
    if (!pz.pronto || Math.abs(v - pz.ob) < 0.004) continue;
    const e = MUS.elenco[n];
    const g = pz.g.gain, vol = v * PEZZI[n] * mixG('mus-' + n);
    if (n.startsWith('foglio') && v > 0) { const da = g.value; g.cancelScheduledValues(ora); g.setValueAtTime(da, ora); g.linearRampToValueAtTime(vol, ora + (da > 0.001 && pz.ob < 0 ? 0.15 : e[1])); }   // le Polaroid: entrata lineare di 3 s (Leo, 27/12)
    else g.setTargetAtTime(vol, ora, (v > pz.ob ? e[1] : e[2]) / 3);
    pz.ob = v;
  }
}
// nella lobby suona già la notte: parte al primo clic o tasto (prima il browser non lascia partire l'audio)
function ambienteLobby() {
  if (!ambiente) return false;
  ascolto.context.resume?.()?.then?.(suonaIntro, () => {});
  if (!ambiente.isPlaying) { sfumaDentro(); ambiente.play(); }
  return true;
}
// quando l'audio parte, il volume generale sale da zero in mezzo secondo: niente scatto nelle casse
function sfumaDentro() {
  const g = ascolto.gain.gain, t = ascolto.context.currentTime;
  g.cancelScheduledValues(t); g.setValueAtTime(0, t); g.linearRampToValueAtTime(mixG('generale') * IMPOSTA.volume, t + 0.6);
}

/* ════════ LE CANZONI DI LEO (22/12) ════════
   "Papi" è l'intro: suona nel menu da quando apri il gioco (o dal primo clic, se il browser non lascia
   partire l'audio da solo) e si stacca appena entri in partita.
   "Morte sul greppo" esce da Caro come da una radietta: filtrata, direzionale, più forte man mano che
   gli vai vicino. È lei che ti dice che sta aggrappato a un albero lì intorno; quando lo ammazzi sfuma. */
function caricaCanzone(file) {
  return fetch(file).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
    .then(d => new Promise((ok, ko) => { const pr = ascolto.context.decodeAudioData(d, ok, ko); if (pr && pr.catch) pr.catch(ko); }));
}
const INTRO = { buf: null, s: null, g: null, via: false };
const volumeIntro = () => mixG('introPapi') * IMPOSTA.musica;
function suonaIntro() {
  const ctx = ascolto.context;
  if (INTRO.via || INTRO.s || !INTRO.buf || ctx.state !== 'running' || fase !== 'menu') return;
  INTRO.g = ctx.createGain(); INTRO.g.connect(ascolto.getInput());
  INTRO.g.gain.setValueAtTime(0, ctx.currentTime); INTRO.g.gain.linearRampToValueAtTime(volumeIntro(), ctx.currentTime + 1);
  INTRO.s = ctx.createBufferSource(); INTRO.s.buffer = INTRO.buf; INTRO.s.loop = true; INTRO.s.connect(INTRO.g); INTRO.s.start();
}
function staccaIntro() {
  INTRO.via = true;
  if (!INTRO.s) return;
  const t = ascolto.context.currentTime, g = INTRO.g.gain;
  g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + 0.35);   // staccata, ma senza scatto nelle casse
  INTRO.s.stop(t + 0.4); INTRO.s = null;
}
caricaCanzone('musica/intro-papi.mp3').then(b => {
  INTRO.buf = b; suonaIntro();
  if (ascolto.context.state !== 'running') ascolto.context.resume?.()?.then?.(suonaIntro, () => {});   // se il browser lo permette parte subito
}, e => console.warn('intro non caricata', e));

const RADIO = { buf: null, chiesta: false, a: null, f: null, lpD: null, su: false, muta: false, ferma: 0 };
const VOL_RADIO = 0.19;   // la catena picca a +2,4 dB: così vicino a Caro picca a -12 dB (Leo)
// Leo (22/12): mono, da un punto solo (Caro), e che suoni davvero come una radiolina scassata
function preparaRadio() {
  const ctx = ascolto.context, a = new THREE.PositionalAudio(ascolto);
  a.setBuffer(RADIO.buf); a.setLoop(true); a.setDistanceModel('inverse'); a.setRefDistance(1.6); a.setRolloffFactor(1.3);
  const pan = a.panner; pan.panningModel = 'HRTF'; pan.channelCount = 1; pan.channelCountMode = 'explicit';   // una sorgente puntiforme
  const filtro = (tipo, hz, q, db = 0) => { const b = ctx.createBiquadFilter(); b.type = tipo; b.frequency.value = hz; b.Q.value = q; b.gain.value = db; return b; };
  const mono = ctx.createGain(); mono.channelCount = 1; mono.channelCountMode = 'explicit'; mono.channelInterpretation = 'speakers';   // tutto a un canale
  // l'altoparlantino: banda stretta 700 Hz - 2,6 kHz con le pendenze ripide, un naso leggero sui medi
  const hp1 = filtro('highpass', 700, 1.1), hp2 = filtro('highpass', 700, 0.8), naso = filtro('peaking', 1300, 1, 3), cassa = filtro('peaking', 900, 2, 2.5), dip = filtro('peaking', 2100, 1.4, -5), dip4 = filtro('peaking', 4000, 1, -5);   // medie meno fastidiose (Leo)
  // distorto e a pochi gradini (come una radio da quattro soldi), poi di nuovo tagliato sopra
  const sat = ctx.createWaveShaper(), n = 2048, curva = new Float32Array(n), gradini = 40;
  for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1, y = Math.tanh(5 * x) / Math.tanh(5); curva[i] = Math.round(y * gradini) / gradini; }
  sat.curve = curva; sat.oversample = 'none';
  const lp1 = filtro('lowpass', 2600, 1.2), lp2 = filtro('lowpass', 2600, 0.8);
  const lpD = filtro('lowpass', 2600, 0.7);   // da lontano arriva più ovattata (la muove aggiornaRadioCaro)
  const f = ctx.createGain(); f.gain.value = 0;   // le sfumate
  a.setFilters([mono, hp1, hp2, cassa, naso, sat, dip, dip4, lp1, lp2, lpD, f]);
  // fruscio e scoppiettii della radio, sempre sotto la canzone, dentro la stessa catena
  const len = ctx.sampleRate * 3, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
  let pop = 0;
  for (let i = 0; i < len; i++) {
    if (Math.random() < 0.00025) pop = 0.5 + Math.random() * 0.5;
    d[i] = (Math.random() * 2 - 1) * (0.05 + pop); pop *= 0.985;
  }
  const fr = ctx.createBufferSource(); fr.buffer = b; fr.loop = true;
  const frG = ctx.createGain(); frG.gain.value = 0.35; fr.connect(frG); frG.connect(hp1); fr.start();
  a.position.set(0, caro.altezza * 0.85, 0); caro.g.add(a);
  RADIO.a = a; RADIO.f = f; RADIO.lpD = lpD;
}
function aggiornaRadioCaro() {
  const p = caro, ctx = ascolto.context, t = ctx.currentTime;
  if (io.roncola && !RADIO.chiesta) {   // Caro arriva solo dopo la roncola: la scarico lì
    RADIO.chiesta = true;
    caricaCanzone('musica/morte-sul-greppo.mp3').then(b => { RADIO.buf = b; }, e => console.warn('radio di Caro non caricata', e));
  }
  if (!RADIO.buf) return;
  if (fase === 'pausa') {   // in pausa si zittisce e basta: poi riprende da dov'era
    if (RADIO.su && !RADIO.muta) { RADIO.muta = true; RADIO.f.gain.setTargetAtTime(0, t, 0.05); }
    return;
  }
  if (RADIO.muta) { RADIO.muta = false; if (RADIO.su) RADIO.f.gain.setTargetAtTime(1, t, 0.1); }
  const c = (fase === 'gioco' || fase === 'scena' || fase === 'steso') && p.g.visible && !p.morto && p.stato !== 'assente' && p.stato !== 'crolla';
  if (c && !RADIO.su) {
    if (!RADIO.a) preparaRadio();
    RADIO.a.setVolume(VOL_RADIO * mixG('radioCaro'));
    if (!RADIO.a.isPlaying) RADIO.a.play();   // ogni Caro nuovo la fa ripartire da capo
    RADIO.f.gain.cancelScheduledValues(t); RADIO.f.gain.setTargetAtTime(1, t, 0.25);
    RADIO.su = true; RADIO.ferma = 0;
  } else if (!c && RADIO.su) {
    // ammazzato: sfuma piano (circa 4 s); sparito o hai preso tu: sfuma svelta
    const lento = p.morto || p.stato === 'crolla';
    RADIO.f.gain.cancelScheduledValues(t); RADIO.f.gain.setTargetAtTime(0, t, lento ? 1.1 : 0.25);
    RADIO.su = false; RADIO.ferma = t + (lento ? 6 : 1.5);
  }
  if (!RADIO.su && RADIO.ferma && t > RADIO.ferma) { RADIO.ferma = 0; if (RADIO.a.isPlaying) RADIO.a.stop(); }
  if (RADIO.su) { const dc = Math.hypot(io.x - p.x, io.z - p.z); RADIO.lpD.frequency.setTargetAtTime(Math.max(700, 2600 - Math.max(0, dc - 4) * 90), t, 0.2); }
}

for (const ev of ['pointerdown', 'keydown', 'touchstart']) addEventListener(ev, function primo() {
  if (fase !== 'menu' && !document.body.classList.contains('lobby')) return;
  if (ambienteLobby()) for (const e of ['pointerdown', 'keydown', 'touchstart']) removeEventListener(e, primo, true);
}, true);
function avviaLoop() {
  for (const a of [ambiente, fosso, rumore]) if (a && !a.isPlaying) a.play();
}

/* ════════ GIOCATORE ════════ */
const io = {
  x: -75, z: 192, yaw: -Math.PI / 2, pitch: -0.05, fiato: 1, sfinito: false, batteria: 1, torcia: false,   // si parte a torcia spenta
  passi: 0, dondolo: 0, fogli: 0, check: { x: -75, z: 192 }, morti: 0, tempo: 0, vel: 0, alto: 0, vy: 0, botta: 0, recupera: false, giu: false, hGiu: 0, fiatoneFatto: false,
};
const tasti = {};
const joy = { x: 0, y: 0, attivo: false, id: null, ox: 0, oy: 0 };
let corriTouch = false, saltaTouch = false;
const tieneA = () => !!(tasti.Space || pad.a || saltaTouch);   // A tenuto premuto: si scala
let fase = 'menu';          // menu | gioco | scena | steso | pausa | morto | vinto
let storia = 'intro';       // intro | strada | fonte | solo | caccia | fine
let tStoria = 0, attesa = 0, livello = 0, staticoV = 0, tCaccia = 0;

function avanti() { return new THREE.Vector3(-Math.sin(io.yaw), 0, -Math.cos(io.yaw)); }

addEventListener('keydown', e => {
  tasti[e.code] = true;
  if (fase !== 'gioco') return;
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) salta(); }
  if (e.code === 'KeyF') cambiaTorcia();
  if (e.code === 'KeyE') apriTu() || provaPrendere();
  if (e.code === 'KeyB' && !e.repeat) nasconditi();
  if (e.code === 'KeyM') apriTelefono();
  if (e.code === 'KeyZ' && tel.aperto) zoomTelefono();
  if (e.code === 'KeyR' && !e.repeat) scansiona();
  if ((e.code === 'KeyC' || e.code === 'ControlLeft' || e.code === 'ControlRight') && !e.repeat && !io.volo) accovacciati();
  if (DEV && e.code === 'KeyV' && !e.repeat) cambiaVolo();
});
// DEV: volo libero alla Minecraft creativa. Guardi dove vai, Spazio sale, C/Ctrl scende, Shift va a tutta. Papi non ti tocca.
function cambiaVolo() {
  io.volo = !io.volo;
  if (io.volo) { io.voloY = camera.position.y + 2; io.giu = false; io.alto = 0; io.vy = 0; }
  else io.alto = 0;
  didascalia(io.volo ? 'DEV: volo acceso (V per spegnere)' : 'DEV: volo spento', 2000);
}
function vola(dt) {
  let ax = 0, az = 0, ay = 0;
  if (tasti.KeyW || tasti.ArrowUp) az -= 1;
  if (tasti.KeyS || tasti.ArrowDown) az += 1;
  if (tasti.KeyA || tasti.ArrowLeft) ax -= 1;
  if (tasti.KeyD || tasti.ArrowRight) ax += 1;
  if (joy.id !== null) { ax += joy.x; az += joy.y; }
  ax += pad.x; az += pad.y;
  if (tasti.Space) ay += 1;
  if (tasti.KeyC || tasti.ControlLeft || tasti.ControlRight) ay -= 1;
  const v = (tasti.ShiftLeft || tasti.ShiftRight || corriTouch || pad.corri ? 90 : 28) * dt;
  const s = Math.sin(io.yaw), c = Math.cos(io.yaw), cp = Math.cos(io.pitch), sp = Math.sin(io.pitch);
  // avanti segue anche lo sguardo in su e in giù
  io.x += (ax * c + az * s * cp) * v; io.z += (-ax * s + az * c * cp) * v; io.voloY += (-az * sp + ay) * v;
  io.x = Math.max(-FERMO_BORDO, Math.min(FERMO_BORDO, io.x)); io.z = Math.max(-FERMO_BORDO, Math.min(FERMO_BORDO, io.z));
  io.voloY = Math.max(suoloIo(io.x, io.z) + 0.6, Math.min(400, io.voloY));
  io.vel = 0; io.fiato = 1; io.sfinito = false;
  camera.position.set(io.x, io.voloY, io.z);
  camera.rotation.set(io.pitch, io.yaw, 0, 'YXZ');
}
addEventListener('keyup', e => { tasti[e.code] = false; });
function cambiaTorcia() {
  if (io.torcia) { io.torcia = false; suono('colpo', 0.08, 2.6, 'interfaccia'); return; }   // spegnere: subito
  if (io.batteria <= 0 || TEL3D.gesto >= 0 || fase !== 'gioco') return;
  TEL3D.gesto = 0; TEL3D.scossi = 0;   // accendere: alzi il telefono a schermo spento e lo scuoti tre volte
  if (!tel.aperto) schermoNero();
}
function accovacciati(si = !io.giu) { if (fase === 'gioco' && !appeso() && !io.dentro) { io.giu = si; $('t-giu')?.classList.toggle('premuto', si); } }
function salta() {
  if (appeso()) { afferra(); return; }
  if (io.dentro) return;
  if (!io.alto && !io.sfinito && pareteDavanti() && attaccati()) return;   // contro il Greppo A non salta: ti arrampichi
  if (fase !== 'gioco' || io.alto > 0 || io.sfinito) return;
  if (io.giu) { accovacciati(false); return; }   // da accovacciato: ti rialzi
  io.qSalto = suoloIo(io.x, io.z);
  io.vy = 3.4; io.alto = 0.001; io.fiato = Math.max(0, io.fiato - 0.04);   // mezzo metro, e costa un po' di fiato
}

// nelle prove automatiche il mouse non si cattura mai: anche da headless Chromium può bloccare il cursore vero del PC
const AUTOMATICO = navigator.webdriver || /Headless/.test(navigator.userAgent);
function catturaMouse() { if (!AUTOMATICO) canvas.requestPointerLock?.()?.catch?.(() => {}); }
canvas.addEventListener('click', () => {
  if (fase !== 'gioco' || TOCCO) return;
  if (document.pointerLockElement !== canvas) catturaMouse();
  else provaPrendere();
});
document.addEventListener('pointerlockchange', () => {
  if (!TOCCO && document.pointerLockElement !== canvas && fase === 'gioco') pausa(true);
});
addEventListener('mousemove', e => {
  if (fase !== 'gioco' || document.pointerLockElement !== canvas) return;
  const k = 0.0022 * IMPOSTA.sens;
  io.yaw -= e.movementX * k; io.pitch -= e.movementY * k * (IMPOSTA.invertiY ? -1 : 1);
  io.pitch = Math.max(-1.3, Math.min(1.3, io.pitch));
});

// touch: metà sinistra joystick, metà destra guardare
const sguardo = { id: null, x: 0, y: 0 };
addEventListener('touchstart', e => {
  if (fase !== 'gioco') return;
  for (const t of e.changedTouches) {
    if (t.target.closest && t.target.closest('button')) continue;
    if (tel.aperto && toccaSchermo(t.clientX, t.clientY)) { zoomTelefono(); continue; }   // lo zoom: un tocco sullo schermo del telefono
    if (t.clientX < innerWidth * 0.45 && joy.id === null) {
      joy.id = t.identifier; joy.ox = t.clientX; joy.oy = t.clientY; joy.x = joy.y = 0;
      const j = $('joy'); j.style.left = t.clientX + 'px'; j.style.top = t.clientY + 'px'; j.classList.add('on');
    } else if (sguardo.id === null) { sguardo.id = t.identifier; sguardo.x = t.clientX; sguardo.y = t.clientY; }
  }
}, { passive: true });
addEventListener('touchmove', e => {
  for (const t of e.changedTouches) {
    if (t.identifier === joy.id) {
      let dx = t.clientX - joy.ox, dy = t.clientY - joy.oy; const l = Math.hypot(dx, dy), M = 50;
      if (l > M) { dx *= M / l; dy *= M / l; }
      joy.x = dx / M; joy.y = dy / M;
      $('joy-pomello').style.transform = `translate(${dx}px,${dy}px)`;
    } else if (t.identifier === sguardo.id) {
      io.yaw -= (t.clientX - sguardo.x) * 0.0055 * IMPOSTA.sens; io.pitch -= (t.clientY - sguardo.y) * 0.0045 * IMPOSTA.sens * (IMPOSTA.invertiY ? -1 : 1);
      io.pitch = Math.max(-1.2, Math.min(1.2, io.pitch));
      sguardo.x = t.clientX; sguardo.y = t.clientY;
    }
  }
}, { passive: true });
function fineTocco(e) {
  for (const t of e.changedTouches) {
    if (t.identifier === joy.id) { joy.id = null; joy.x = joy.y = 0; $('joy').classList.remove('on'); $('joy-pomello').style.transform = ''; }
    if (t.identifier === sguardo.id) sguardo.id = null;
  }
}
addEventListener('touchend', fineTocco); addEventListener('touchcancel', fineTocco);
const bCorri = $('t-corri');
bCorri.addEventListener('touchstart', e => { e.preventDefault(); corriTouch = !corriTouch; bCorri.classList.toggle('premuto', corriTouch); });
$('t-torcia').addEventListener('touchstart', e => { e.preventDefault(); cambiaTorcia(); });
$('t-nascondi').addEventListener('touchstart', e => { e.preventDefault(); nasconditi(); });
$('t-prendi').addEventListener('touchstart', e => { e.preventDefault(); apriTu() || provaPrendere(); });
$('t-salta').addEventListener('touchstart', e => { e.preventDefault(); saltaTouch = true; salta(); });
for (const ev of ['touchend', 'touchcancel']) $('t-salta').addEventListener(ev, () => { saltaTouch = false; });
$('qte').addEventListener('touchstart', e => { e.preventDefault(); afferra(); });
$('t-giu').addEventListener('touchstart', e => { e.preventDefault(); accovacciati(); });
$('t-5g').addEventListener('touchstart', e => { e.preventDefault(); scansiona(); });
if (DEV) {   // DEV: un bottone per volare anche dal telefono
  const b = document.createElement('button'); b.textContent = 'VOLA'; b.className = 'tondo';
  b.style.cssText = 'position:fixed;left:12px;top:50%;z-index:30;opacity:.7';
  b.addEventListener('touchstart', e => { e.preventDefault(); cambiaVolo(); });
  b.addEventListener('click', () => cambiaVolo());
  document.body.appendChild(b);
}

function muoviGiocatore(dt) {
  let ax = 0, az = 0;
  if (tasti.KeyW || tasti.ArrowUp) az -= 1;
  if (tasti.KeyS || tasti.ArrowDown) az += 1;
  if (tasti.KeyA || tasti.ArrowLeft) ax -= 1;
  if (tasti.KeyD || tasti.ArrowRight) ax += 1;
  if (joy.id !== null) { ax += joy.x; az += joy.y; }
  ax += pad.x; az += pad.y;
  let l = Math.hypot(ax, az); if (l > 1) { ax /= l; az /= l; l = 1; }
  if (PARETE.su) { scala(ax, az, dt); return; }
  if (io.dentro) { staNascosto(l, dt); return; }
  const vuoleCorrere = (tasti.ShiftLeft || tasti.ShiftRight || corriTouch || pad.corri) && l > 0.3 && az < 0.2;
  if (vuoleCorrere && io.giu) accovacciati(false);
  const corre = io.corre = vuoleCorrere && !io.sfinito && io.fiato > 0;
  // senza fiato non cammini: corri piano, fra il passo e la corsa (Leo, 17/11: sennò si scappa a Papi all'infinito), e il fiato torna più lento
  const lento = vuoleCorrere && io.sfinito;
  if (corre) { io.fiato -= dt / 9 * (fiatoDoppio() ? 0.5 : 1); if (io.fiato <= 0) { io.fiato = 0; io.sfinito = true; } }
  else { io.fiato = Math.min(1, io.fiato + dt / (lento ? 32 : io.sfinito ? 14 : 10)); if (io.sfinito && io.fiato > 0.35) io.sfinito = false; }
  // senza fiato: un fiatone solo, non in loop
  if (io.fiato < 0.3 && !io.fiatoneFatto) { io.fiatoneFatto = true; if (!(FERITA.resta > 0)) suono('fiatone', 0.25, 0.95 + Math.random() * 0.1, 'fiatone'); }
  if (io.fiato > 0.7) io.fiatoneFatto = false;
  io.recupera = !corre && io.fiato < 1;
  const acqua = distFosso(io.x, io.z) < 1.1 && sulPonte(io.x, io.z) === null;
  const vmax = (corre ? 5.1 : lento ? 3.3 : io.giu ? 1.15 : 2.3) * (acqua ? 0.7 : 1);
  const s = Math.sin(io.yaw), c = Math.cos(io.yaw);
  let dx = (ax * c + az * s) * vmax * dt, dz = (-ax * s + az * c) * vmax * dt;
  // pendenza: in salita ripida si rallenta, oltre i 40° non si sale
  // la pendenza la guardo mezzo metro avanti: un gradino di venti centimetri (il bordo di un ponte) si sale, una parete no
  const passo = Math.hypot(dx, dz);
  if (passo > 0) aggiornaSottoPonte(io.x + dx / passo * 0.5, io.z + dz / passo * 0.5);
  if (passo > 0) {
    const av = Math.max(passo, 0.5), q0 = suoloIo(io.x, io.z), q1 = suoloIo(io.x + dx / passo * av, io.z + dz / passo * av);
    const pend = (q1 - q0) / av;
    const greppo = pend > 0.85 && pareteGreppo(io.x, io.z);
    if (tieneA() && pend > RIPIDO && !io.alto && !io.sfinito && attaccati()) return;
    // sotto la parete del Greppo il ghiaione si risale, piano: sennò alla roccia non ci arrivi
    if (pend > 1.4) { dx = 0; dz = 0; } else if (pend > 0.85) { const k = greppo ? 0.45 : 0.15; dx *= k; dz *= k; } else if (pend > 0.3) { const k = 1 - (pend - 0.3) * 0.9; dx *= k; dz *= k; }
  }
  const p = { x: io.x + dx, z: io.z + dz };
  // coi piedi nel fosso la corrente ti trascina verso valle
  if (acqua && !io.alto) { const c = corrente(io.x, io.z); if (c) { p.x += c[0] * 1.0 * dt; p.z += c[1] * 1.0 * dt; } }
  // tronchi
  tronchiVicini(p.x, p.z, 2, t => {
    const ddx = p.x - t.x, ddz = p.z - t.z, d = Math.hypot(ddx, ddz), m = t.r + 0.32;
    if (d < m && d > 0.0001) { p.x = t.x + ddx / d * m; p.z = t.z + ddz / d * m; }
  });
  spingiFuoriCase(p, fessura(p.x, p.z) ? 0.28 : 0.35);
  // Guerrino è ciccia e ossa: non gli passi attraverso
  if (guerrino.mixer) {
    const gx = p.x - guerrino.x, gz = p.z - guerrino.z, gd = Math.hypot(gx, gz), gm = 0.62;
    if (gd < gm && gd > 1e-4) { p.x = guerrino.x + gx / gd * gm; p.z = guerrino.z + gz / gd * gm; }
  }
  p.x = Math.max(-FERMO_BORDO, Math.min(FERMO_BORDO, p.x)); p.z = Math.max(-FERMO_BORDO, Math.min(FERMO_BORDO, p.z));
  // giù dal ciglio: sulla parete del Greppo non si sta in piedi (e a saltarci oltre si casca lo stesso)
  if (sulPonte(p.x, p.z) === null && pendenza(p.x, p.z) > 1.4 && vuotoSotto(p.x, p.z) > 4
    && suoloIo(p.x, p.z) < (io.alto ? io.qSalto - 1.5 : suoloIo(io.x, io.z) - 0.02)) { io.x = p.x; io.z = p.z; cadi(); return; }
  if (!io.alto && pendenza(p.x, p.z) <= 1.4) { PARETE.saldo.x = p.x; PARETE.saldo.z = p.z; }
  const fatto = Math.hypot(p.x - io.x, p.z - io.z);
  io.vel = fatto / Math.max(dt, 1e-4);
  io.x = p.x; io.z = p.z;
  // il salto
  if (io.alto > 0) {
    io.vy -= 11 * dt; io.alto += io.vy * dt;
    if (io.alto <= 0) { io.alto = 0; io.vy = 0; io.botta = 1; io.passi = 0; const s = suolo(); suono(s === 'acqua' ? 'giuA' : s === 'sentiero' ? 'giuT' : 'giuS', 0.55, 0.95 + Math.random() * 0.1, s === 'acqua' ? 'passiAcqua' : 'salto'); }
  } else io.passi += fatto;
  io.botta = Math.max(0, io.botta - dt * 5);
  const lungo = corre ? 1.25 : lento ? 1.05 : io.giu ? 0.6 : 0.8;
  if (io.passi > lungo) { io.passi = 0; suonoPasso(corre || lento); }
  if (!io.alto) io.dondolo += fatto * (corre ? 5.2 : lento ? 5.6 : 6.5);
  const bob = Math.sin(io.dondolo) * (corre ? 0.07 : lento ? 0.055 : 0.035) * Math.min(1, io.vel);
  io.hGiu += ((io.giu ? 1 : 0) - io.hGiu) * Math.min(1, dt * 8);
  camera.position.set(io.x, suoloIo(io.x, io.z) + 1.65 - io.hGiu * 0.7 + bob + io.alto - Math.sin(io.botta * Math.PI) * 0.09 - (acqua ? 0.12 : 0), io.z);
  camera.rotation.set(io.pitch, io.yaw, Math.sin(io.dondolo * 0.5) * 0.006 * io.vel, 'YXZ');
}

function aggiornaTorcia(dt, t) {
  if (io.torcia) io.batteria = Math.max(0, io.batteria - dt * regole().batteria / (VELOCE ? 600 : 1800));   // mezz'ora di torcia (Leo, 25/12: il doppio di prima)
  if (tel.aperto) io.batteria = Math.max(0, io.batteria - dt * regole().batteria / (VELOCE ? 600 : 2400));   // anche lo schermo acceso
  if (io.batteria <= 0 && (io.torcia || !io.morto)) { io.torcia = false; io.morto = true; }
  if (io.batteria > 0) io.morto = false;
  let k = io.torcia ? 0.35 + 0.65 * Math.min(1, io.batteria * 3) : 0;
  if (io.torcia && io.batteria < 0.15 && Math.sin(t * 23) * Math.sin(t * 7.3) > 0.55) k *= 0.15;   // tremolio a batteria scarica
  k *= SFARFALLA.fattore;   // il jumpscare della torcia
  torcia.intensity = TORCIA_MAX * k; alone.intensity = 1.2 * k + 0.1;
  ui.fiato.style.width = (io.fiato * 100) + '%';
  ui.fiato.classList.toggle('basso', io.sfinito);
}

/* ── fogli ── */
let foglioVicino = null;
function cercaFoglio() {
  foglioVicino = null;
  const av = avanti();
  for (const f of FOGLI) {
    if (f.preso) continue;
    const dx = f.x - io.x, dz = f.z - io.z, d = Math.hypot(dx, dz);
    if (Math.abs(f.m.position.y - camera.position.y) > 2.2) continue;   // sotto il ponte, e tu sei sopra
    if (d < 1.9 && (dx * av.x + dz * av.z) / d > 0.55) { foglioVicino = f; break; }
  }
  powerVicino = null;
  if (!foglioVicino) for (const pu of POWER) {
    if (pu.preso) continue;
    const dx = pu.x - io.x, dz = pu.z - io.z, d = Math.hypot(dx, dz);
    if (d < 1.9 && (dx * av.x + dz * av.z) / d > 0.3) { powerVicino = pu; break; }
  }
  const cosa = foglioVicino ? 'la Polaroid' : powerVicino ? POWER_NOMI[powerVicino.tipo] : null;
  if (cosa && ui.prendi.dataset.cosa !== cosa + tasto('prendi')) { ui.prendi.dataset.cosa = cosa + tasto('prendi'); ui.prendi.innerHTML = `Prendi ${cosa} <kbd>${tasto('prendi')}</kbd>`; }
  cercaNascondiglio();
  const nasc = !cosa && !!NASC.vicino && !io.dentro;
  if (nasc && ui.prendi.dataset.cosa !== 'nasc' + tasto('nascondi')) { ui.prendi.dataset.cosa = 'nasc' + tasto('nascondi'); ui.prendi.innerHTML = `Nasconditi <kbd>${tasto('nascondi')}</kbd>`; }
  mostra('t-nascondi', (nasc || !!io.dentro) && TOCCO); $('t-nascondi').textContent = io.dentro ? 'ESCI' : 'NASCONDITI';
  const figlio = !cosa && !nasc && davantiAlFiglio();
  if (figlio && ui.prendi.dataset.cosa !== figlio.nome + tasto('tocca')) { ui.prendi.dataset.cosa = figlio.nome + tasto('tocca'); ui.prendi.innerHTML = `Tocca ${figlio.nome} <kbd>${tasto('tocca')}</kbd>`; }
  const porta = !cosa && !nasc && allaPorta();
  if (porta && ui.prendi.dataset.cosa !== 'porta' + tasto('apri')) { ui.prendi.dataset.cosa = 'porta' + tasto('apri'); ui.prendi.innerHTML = `Apri la porta <kbd>${tasto('apri')}</kbd>`; }
  mostra('prendi', (!!cosa || nasc || porta || figlio) && INGRESSO !== 'tocco');
  const colpire = io.roncola && !cosa && !io.dentro && !porta && !figlio;
  mostra('t-prendi', (!!cosa || colpire || porta || !!figlio) && TOCCO);
  $('t-prendi').textContent = figlio ? 'TOCCA' : porta ? 'APRI' : colpire ? 'COLPISCI' : 'PRENDI';
}
let powerVicino = null;
// sconfitto Papi giri per la stanza quanto ti pare; la porta la apri tu, e dietro c'è Guerrino (Leo, 26/12)
function allaPorta() {
  if (storia !== 'casa' || BOSS.stato !== 'morto' || BOSS.t < 1.5 || CASA.aperta) return false;
  return io.x < CASA.x - 3.9 && Math.abs(io.z - CASA.z) < 1.8 && Math.sin(io.yaw) > 0.4;   // davanti, e la guardi
}
function apriTu() { const f = davantiAlFiglio(); if (f) { toccaFiglio(f); return true; } if (!allaPorta()) return false; mostra('prendi', false); mostra('t-prendi', false); iniziaFinale(); return true; }
function provaPrendere(mena = true) {
  if (io.dentro) return;
  if (!foglioVicino) {
    if (powerVicino) { prendiPowerUp(powerVicino); powerVicino = null; }
    else if (io.roncola && mena) colpisci();
    return;
  }
  const f = foglioVicino; f.preso = true; f.m.visible = false; foglioVicino = null;
  io.fogli++;
  if (storia === 'solo') attesa -= 30;    // ogni foglio preso lo fa tornare prima
  if (io.fogli >= 10) { io.tuttiFogli = true; didascalia(BATTUTE.dieci[0], 6000); }
  io.tFoglio = tGioco;
  // i jumpscare: la Polaroid infestata (lui nella foto, e poi oltre il tronco), se no alla prima ti si mette alle spalle
  const daGuerrino = figliInGioco() && io.fogli >= 3 && !io.roncola, infestata = !daGuerrino && f.n === sceltaInfestata() && !JUMP.albero;
  if (io.fogli === 1 && !infestata) preparaApparizione();
  // ogni Polaroid presa è un checkpoint (Leo, 22/12): se ti prendono riparti da qui
  if (storia === 'solo' || storia === 'caccia') checkpoint();
  prendiPolaroid(f, { daGuerrino, infestata });
}
// le tappe dei fogli (Leo, 16/12): al 3° Guerrino ti dà la roncola, al 7° entro due minuti arriva Bimba
function aggiornaProgressione(t) {
  if (!figliInGioco()) return;
  if (io.fogli >= 3 && !io.roncola && t > (io.tFoglio || 0) + 1.1) sorpresaGuerrino();   // se riparti da lì senza roncola
  // appena presa la 7ª Polaroid arriva subito; se t'ha preso e riparti, ci mette di più
  if (io.fogli >= 7 && !bimba.morto && !bimba.arriva) bimba.arriva = t + (VELOCE ? 6 : t - (io.tFoglio || -99) < 8 ? 2.5 + Math.random() * 3 : 25 + Math.random() * 50);
}

/* ── dialoghi ── */
const coda = []; let parlando = null, tParla = 0, tScrivi = 0, tBlip = 0;
// Guerrino da lontano non lo senti, tranne quando urla dell'altra bestia
const UDITO = 22;
// forte = si sente da lontano (le urla dell'altra bestia, il "vabbè" quando te ne vai)
function dici(testo, durata, forte) { coda.push({ testo, durata: durata || 2600 + testo.length * 45, urla: forte || /altra bestia/i.test(testo) }); }
let dialogoSu = false;
function aggiornaDialogo(dt) {
  while (!parlando && coda.length && !coda[0].urla && storia !== 'casa' && Math.hypot(io.x - guerrino.x, io.z - guerrino.z) > UDITO) coda.shift();
  if (!parlando && coda.length) { parlando = coda.shift(); tParla = 0; tScrivi = 0; tBlip = -2; ui.battuta.textContent = ''; mostra('dialogo', true); dialogoSu = true; }
  if (!parlando) { if (dialogoSu) { dialogoSu = false; mostra('dialogo', false); } return; }
  tParla += dt * 1000;
  const n = Math.min(parlando.testo.length, Math.floor(tParla / 28));
  if (n !== tScrivi) {
    tScrivi = n; ui.battuta.textContent = parlando.testo.slice(0, n);
    if (n - tBlip >= 2 && /[a-zàèéìòù]/i.test(parlando.testo[n - 1] || '')) { tBlip = n; blip(); }
  }
  if (tParla > parlando.durata) parlando = null;
}
let tDid = null;
// l'intestazione della boss fight: il nome e basta
let tNome = 0;
function nomeBoss(si) {
  clearTimeout(tNome); mostra('nome-boss', false); if (!si) return;
  clearTimeout(tDid); mostra('didascalia', false);
  void $('nome-boss').offsetWidth; mostra('nome-boss', true); tNome = setTimeout(() => mostra('nome-boss', false), 5200);   // offsetWidth: l'animazione riparte da capo
}
function didascalia(testo, ms = 4500) {
  ui.didascalia.textContent = testo; mostra('didascalia', true); ui.didascalia.style.opacity = 1;
  clearTimeout(tDid); tDid = setTimeout(() => { ui.didascalia.style.opacity = 0; setTimeout(() => mostra('didascalia', false), 800); }, ms);
}
function pesca(l) { return l[Math.random() * l.length | 0]; }

/* ── percorso di Guerrino: dalla fine del paese, su per la carrareccia, fino alla Fonticella Petri ── */
const PERCORSO = [[-64, 190], [-58.5, 188.5], [-54, 183.5], [-37.5, 177], [-25, 168.5], [-17, 162.5], daFonte(0.9, 2.2)];
const SEDILE = daFonte(0.55, 0.7);   // il bordo davanti della vasca, dove Guerrino si siede
const SEDUTA = VELOCE ? 6 : 30;      // secondi seduto prima di menare
const TAPPE_FRASI = { 1: 0, 3: 1, 4: 2, 5: 3 };
const MOSSE = ['pugno', 'jab', 'calcio', 'combo', 'jab', 'calcioAlto', 'pugno', 'calcio2', 'affondo'];
// quando arriva il colpo, in frazione dell'animazione
const COLPI = { pugno: [0.4], jab: [0.25], calcio: [0.46], combo: [0.17, 0.44], calcioAlto: [0.5], calcio2: [0.36], affondo: [0.555] };
// quanto deve stare lontano dal centro del tronco perché, in quel momento, la mano o il piede tocchi la corteccia
// (Leo, 25/12: misurato sulle ossa di ogni mossa, sul tronco accanto alla Fonticella)
const BRACCIO = { pugno: 1.1, jab: 1.16, calcio: 1.2, combo: 0.96, calcioAlto: 1.24, calcio2: 1.25, affondo: 1.28 };

function posa(p, x, z, rot) {
  p.x = x; p.z = z; p.rot = rot;
  p.g.position.set(x, quota(x, z), z);
  p.g.rotation.set(0, rot, 0);
}
function posaGuerrino(x, z, rot) { posa(guerrino, x, z, rot); }
function disegna(p) { p.g.position.set(p.x, quota(p.x, p.z), p.z); p.g.rotation.set(0, p.rot, 0); }
function guardaVerso(x, z, p = guerrino) { return Math.atan2(x - p.x, z - p.z); }
function giraVerso(target, dt, vel = 4, p = guerrino) {
  let d = target - p.rot; d = Math.atan2(Math.sin(d), Math.cos(d));
  p.rot += d * Math.min(1, dt * vel);
}

// preciso = quanto vicino all'ultimo punto deve arrivare (le tappe in mezzo le sfiora e basta)
function camminaSu(lista, dt, vel, preciso = 0.6) {
  if (guerrino.tappa >= lista.length) return true;   // già arrivato
  const [tx, tz] = lista[guerrino.tappa];
  const dx = tx - guerrino.x, dz = tz - guerrino.z, d = Math.hypot(dx, dz);
  if (d < (guerrino.tappa === lista.length - 1 ? preciso : 0.6)) { guerrino.tappa++; return guerrino.tappa >= lista.length; }
  const s = Math.min(d, vel * dt);
  guerrino.x += dx / d * s; guerrino.z += dz / d * s; guerrino.vel = vel;
  giraVerso(Math.atan2(dx, dz), dt, 5);
  return false;
}

// l'albero che Guerrino si mette a menare: il più vicino alla Fonticella
function alberoDiGuerrino() {
  let best = null, bd = Infinity;
  tronchiVicini(FONTE.x, FONTE.z, 14, tr => {
    if (!tr.mesh) return;
    const d = Math.hypot(tr.x - FONTE.x, tr.z - FONTE.z);
    if (d > 2.5 && d < bd) { bd = d; best = tr; }
  });
  return best;
}

// colpisce con la mano destra (quella della roncola)? La guardo nel momento del colpo
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
function conLaRoncola(tr) {
  const m = guerrino.corpo; if (!tr || !m) return false;
  const dx = m.getObjectByName('RightHand'), sx = m.getObjectByName('LeftHand'), pd = m.getObjectByName('RightFoot'), ps = m.getObjectByName('LeftFoot');
  if (!dx) return false;
  m.updateMatrixWorld(true);
  const d = o => o ? Math.hypot(o.getWorldPosition(_a).x - tr.x, _a.z - tr.z) : Infinity;
  return d(dx) < Math.min(d(sx), d(pd), d(ps));
}
// i colpi da lontano: −10 dB ogni 100 metri, senza scalini (Leo, 16/11)
// Guerrino mena l'albero, per sempre: una mossa dopo l'altra, col botto a tempo
function aggiornaMena(dt, t) {
  const tr = guerrino.albero;
  if (guerrino.riposo) { riposoGuerrino(dt, t); return; }
  guerrino.tMena = (guerrino.tMena || 0) + dt;
  if (guerrino.tMena > 60 && guerrino.corrente && (finita(guerrino) || guerrino.colpiFatti >= (COLPI[guerrino.nomeAz] || []).length)) {
    guerrino.riposo = 1; guerrino.tappa = 0; guerrino.posto = [guerrino.x, guerrino.z];
    guerrino.giro = [daFonte(-1.7, 1.1), SEDILE];
    recita(guerrino, 'cammina', false, 0.4);
    return;
  }
  if (!guerrino.corrente || finita(guerrino) || guerrino.nomeAz === 'cammina') {
    guerrino.mossa = (guerrino.mossa + 1) % MOSSE.length;
    const nome = MOSSE[guerrino.mossa];
    recita(guerrino, nome, true, 0.2);
    guerrino.colpiFatti = 0;
  }
  const a = guerrino.corrente, nome = guerrino.nomeAz, fr = a.time / a.getClip().duration, lista = COLPI[nome] || [];
  while (guerrino.colpiFatti < lista.length && fr >= lista[guerrino.colpiFatti]) {
    guerrino.colpiFatti++;
    scuoti(tr, 0.6);
    if (pugnoAudio && buf.ron0) {
      // round robin: mai lo stesso colpo due volte di fila
      const tipo = !io.roncola && conLaRoncola(tr) ? 'ron' : 'pug';   // la roncola, dopo, ce l'hai tu
      let k; do { k = Math.random() * 12 | 0; } while (k === guerrino.ultimoColpo);
      guerrino.ultimoColpo = k;
      pugnoAudio.setBuffer(buf[tipo + k]);
      pugnoAudio.setPlaybackRate(0.96 + Math.random() * 0.08); pugnoAudio.setVolume(0.9 * mixG('colpi'));
      if (pugnoAudio.isPlaying) pugnoAudio.stop();
      pugnoAudio.play();
    }
  }
  if (tr) {
    // un passetto avanti o indietro a ogni mossa: così il colpo arriva sul tronco
    const dx = guerrino.x - tr.x, dz = guerrino.z - tr.z, d0 = Math.hypot(dx, dz) || 1, d1 = d0 + ((BRACCIO[guerrino.nomeAz] || d0) - d0) * Math.min(1, dt * 9);
    guerrino.x = tr.x + dx / d0 * d1; guerrino.z = tr.z + dz / d0 * d1;
    giraVerso(Math.atan2(tr.x - guerrino.x, tr.z - guerrino.z), dt, 3); disegna(guerrino);
  }
  // se gli passi vicino, ti dice qualcosa
  const d = Math.hypot(io.x - guerrino.x, io.z - guerrino.z);
  if (d < 7 && t > guerrino.prossimo && storia !== 'caccia') { guerrino.prossimo = t + 14; dici(pesca(BATTUTE.mena), 2600); }
}

// la pausa: va alla vasca, si siede trenta secondi, torna all'albero
function riposoGuerrino(dt, t) {
  const r = guerrino.riposo;
  if (r === 1) { if (camminaSu(guerrino.giro, dt, 0.9, 0.08)) guerrino.riposo = 2; }
  else if (r === 2) {
    giraVerso(FONTE.rot, dt, 5);
    if (Math.abs(Math.sin((FONTE.rot - guerrino.rot) / 2)) < 0.04) {
      guerrino.riposo = 3; guerrino.tRiposo = 0;
      guerrino.x = SEDILE[0]; guerrino.z = SEDILE[1]; guerrino.rot = FONTE.rot;
      recita(guerrino, 'stanco', false, 0.5);
      if (storia !== 'caccia') dici(pesca(BATTUTE.pausa), 2600);
    }
  } else if (r === 3) {
    if ((guerrino.tRiposo += dt) > (VELOCE ? 8 : 30)) {
      guerrino.riposo = 4; guerrino.tappa = 0; guerrino.giro = [daFonte(-1.7, 1.1), guerrino.posto];
      recita(guerrino, 'cammina', false, 0.5);
    }
  } else if (camminaSu(guerrino.giro, dt, 0.9, 0.08)) {
    guerrino.riposo = 0; guerrino.tMena = 0; guerrino.mossa = -1; guerrino.prossimo = t + 10;
  }
  disegna(guerrino);
  if (guerrino.riposo === 3) guerrino.g.position.y = quota(FONTE.x, FONTE.z);   // seduto sulla vasca
}

function aggiornaStoria(dt, t) {
  tStoria += dt;
  guerrino.vel = 0;
  if (guerrino.torna) tornaGuerrino(dt, t);
  else if (guerrino.mena) aggiornaMena(dt, t);
  const dGioc = Math.hypot(io.x - guerrino.x, io.z - guerrino.z);
  // te ne vai mentre ti spiega le cose (oltre 50 m): "vabbè, fa' come te pare", e va a menare l'albero in silenzio
  if (!guerrino.zitto && dGioc > 50 && (storia === 'intro' || storia === 'strada' || (storia === 'fonte' && guerrino.fase < 5))) {
    guerrino.zitto = true; coda.length = 0; parlando = null;
    dici("Vabbè, fa' come te pare.", 2800, true);
    if (storia === 'intro') { storia = 'strada'; tStoria = 0; guerrino.tappa = 0; }
    else if (storia === 'fonte') { guerrino.fase = 5; recita(guerrino, 'cammina', false, 0.5); }
  }
  if (storia === 'intro') {
    giraVerso(guardaVerso(io.x, io.z), dt, 3);
    disegna(guerrino);
    if (tStoria > 0.8 && !guerrino.detto) { guerrino.detto = true; BATTUTE.intro.forEach(b => dici(b)); }
    if (guerrino.detto && !coda.length && !parlando) { storia = 'strada'; tStoria = 0; guerrino.tappa = 0; }
    return;
  }
  if (storia === 'strada') {
    // non ti aspetta: va alla Fonticella per conto suo
    const prima = guerrino.tappa;
    const arrivato = camminaSu(PERCORSO, dt, 1.25);
    if (guerrino.tappa !== prima && !guerrino.zitto && TAPPE_FRASI[guerrino.tappa] !== undefined) dici(BATTUTE.strada[TAPPE_FRASI[guerrino.tappa]]);
    if (arrivato) { storia = 'fonte'; tStoria = 0; guerrino.fase = guerrino.zitto ? 5 : 0; }
    disegna(guerrino);
    return;
  }
  if (storia === 'fonte') {
    // arriva e ha il fiatone; si siede sulla Fonticella per mezzo minuto; poi se la prende con l'albero
    if (guerrino.fase === 0) {
      giraVerso(guardaVerso(io.x, io.z), dt, 3); disegna(guerrino);
      if (tStoria > 0.6) { guerrino.fase = 1; BATTUTE.fonte.forEach(b => dici(b)); }
    } else if (guerrino.fase === 1) {
      giraVerso(guardaVerso(io.x, io.z), dt, 3); disegna(guerrino);
      if (!coda.length && !parlando) { guerrino.fase = 2; guerrino.tappa = 0; }
    } else if (guerrino.fase === 2) {
      // va al bordo della vasca
      if (camminaSu([SEDILE], dt, 0.9, 0.08)) guerrino.fase = 3;
      disegna(guerrino);
    } else if (guerrino.fase === 3) {
      // si gira con la schiena alla fonte e si siede
      giraVerso(FONTE.rot, dt, 5); disegna(guerrino);
      if (Math.abs(Math.sin((FONTE.rot - guerrino.rot) / 2)) < 0.04) {
        guerrino.fase = 4; tStoria = 0;
        guerrino.x = SEDILE[0]; guerrino.z = SEDILE[1]; guerrino.rot = FONTE.rot;
        recita(guerrino, 'stanco', false, 0.5);
        BATTUTE.seduto.forEach(b => dici(b));
      }
    } else if (guerrino.fase === 4) {
      disegna(guerrino);
      guerrino.g.position.y = quota(FONTE.x, FONTE.z);   // seduto sulla vasca, non sul pendio
      if (tStoria > SEDUTA) { guerrino.fase = 5; recita(guerrino, 'cammina', false, 0.5); BATTUTE.sfogo.forEach(b => dici(b)); }
    } else if (guerrino.fase === 5) {
      // si alza e, mentre dice le sue, s'avvia già verso l'albero
      disegna(guerrino);
      {
        guerrino.fase = 6;
        const tr = alberoDiGuerrino(); guerrino.albero = tr;
        // gira intorno alla vasca e si pianta a un braccio dal tronco
        const giro = daFonte(-1.7, 1.1);
        if (tr) { const dx = giro[0] - tr.x, dz = giro[1] - tr.z, d = Math.hypot(dx, dz) || 1, r = BRACCIO.pugno; guerrino.verso = [giro, [tr.x + dx / d * r, tr.z + dz / d * r]]; }
        else guerrino.verso = [[guerrino.x, guerrino.z]];
        guerrino.tappa = 0;
      }
    } else if (guerrino.fase === 6) {
      if (camminaSu(guerrino.verso, dt, 0.9, 0.08) && !coda.length && !parlando) {
        guerrino.mena = true; guerrino.mossa = -1; guerrino.corrente = guerrino.az.cammina; guerrino.prossimo = t + 10;
        storia = 'solo'; tStoria = 0;
        checkpoint();   // il primo: Guerrino s'è messo a menare
        attesa = VELOCE ? 25 : 240;
        cinghiale.prossimo = t + (VELOCE ? 8 : 260 + Math.random() * 240);
      }
      disegna(guerrino);
    }
    return;
  }
  const spettro = ['apparizione', 'disgrega', 'riflesso', 'finto', 'grida'].includes(papi.stato) || SPETTRO.attesa >= 0 || SFARFALLA.t >= 0;
  if (storia === 'solo') {
    attesa -= dt;
    if (attesa <= 0 && !spettro) iniziaCaccia(t);
    return;
  }
  if (storia === 'caccia' && !spettro) aggiornaCaccia(dt, t);
  if (storia === 'caccia' && spettro) { staticoOb = 0; tCaccia += dt; }
  if (storia === 'casa') { preparaFinale(); aggiornaBoss(dt, t); }
  aggiornaFinale(dt, t);
}

/* ── alberi che tremano (i pugni di Guerrino, Papi che passa) ── */
const SCOSSI = [];
function scuoti(tr, forza = 1) {
  if (!tr || !tr.mesh) return;
  const s = SCOSSI.find(x => x.tr === tr);
  if (s) { s.t = 0; s.k = forza; } else SCOSSI.push({ tr, t: 0, k: forza });
}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Euler();
function aggiornaScossi(dt) {
  for (let n = SCOSSI.length - 1; n >= 0; n--) {
    const s = SCOSSI[n], tr = s.tr;
    s.t += dt;
    const k = Math.max(0, 1 - s.t / 1.6) * s.k;
    const f = Math.sin(s.t * 16) * 0.03 * k;
    _e.set(f, tr.rot, f * 0.6); _q.setFromEuler(_e);
    _s.set(tr.s, tr.sy || tr.s, tr.s); _p.set(tr.x, tr.y, tr.z);
    _m4.compose(_p, _q, _s);
    for (const im of tr.mesh) { im.setMatrixAt(tr.i, _m4); im.instanceMatrix.needsUpdate = true; }
    if (k <= 0) SCOSSI.splice(n, 1);
  }
}

/* ════════ LA CACCIA: PAPI ════════
   Nasce lontano dove non lo vedi, si avvicina di soppiatto di tronco in tronco (l'agguato), poi carica:
   di corsa, e alla fine si lancia. Niente teletrasporti. Lo semini solo scappando lontano. Alla Fonticella Petri
   si arrende: si ferma, sbuffa e se ne va saltando (Leo, 17/11). */
let VOCE = null;   // il doppiatore (voce-papi.js)
let papiVoce = null, papiGrida = null, papiPassi = null, pugnoAudio = null;
const SICURO = 14;   // metri intorno alla Fonticella dove Papi non mette piede
function alSicuro(x = io.x, z = io.z) { return io.volo || Math.hypot(x - FONTE.x, z - FONTE.z) < SICURO; }
function iniziaCaccia(t) {
  storia = 'caccia'; tCaccia = 0;
  setTimeout(() => { if (storia === 'caccia' && fase === 'gioco') dici(BATTUTE.caccia[0], 3000); }, 6000);
  viaPapi(true); papi.stato = 'assente'; papi.prossimo = t + (VELOCE ? 4 : 10);
  versoPapi('frasche', 1, 0.8);
}
function versoPapi(nome, vol = 1, rate = 1) {
  const grida = nome.startsWith('papi-'), v = grida ? papiGrida : papiVoce;
  if (!v || !buf[nome]) return;
  if (v.isPlaying) v.stop();
  v.setBuffer(buf[nome]); v.setVolume(vol * mixG(grida ? 'versi' : 'papiVersi')); v.setPlaybackRate(rate); v.play();
}

const _v = new THREE.Vector3();
// c'è un tronco fra me e quel punto?
function coperto(x, z) {
  const dx = x - io.x, dz = z - io.z, d = Math.hypot(dx, dz);
  let si = false;
  const passi = Math.ceil(d / 3);
  for (let i = 1; i < passi && !si; i++) {
    const px = io.x + dx * i / passi, pz = io.z + dz * i / passi;
    tronchiVicini(px, pz, 1, tr => {
      if (si || tr.basso) return;   // le pietre sono basse: non coprono
      const t2 = ((tr.x - io.x) * dx + (tr.z - io.z) * dz) / (d * d);
      if (t2 <= 0.05 || t2 >= 1 - 0.4 / d) return;   // vale anche il tronco subito davanti a lui
      const cx = io.x + dx * t2, cz = io.z + dz * t2;
      if (Math.hypot(tr.x - cx, tr.z - cz) < tr.r * 0.9) si = true;
    });
  }
  return si;
}
// quanto vedo un personaggio (0 = per niente): nell'inquadratura e senza tronchi in mezzo
function visibileDaMe(p, maxD, altezza = 1.3) {
  const d = Math.hypot(p.x - io.x, p.z - io.z);
  if (!p.g.visible || d > maxD) return 0;
  _v.set(p.x, quota(p.x, p.z) + altezza, p.z).project(camera);
  if (_v.z > 1 || Math.abs(_v.x) > 0.95 || Math.abs(_v.y) > 0.95) return 0;
  return coperto(p.x, p.z) ? 0 : 1 - Math.abs(_v.x) * 0.5;
}

// Papi ti vede? (Leo, 17/11) Serve una linea diretta dai suoi occhi alla tua testa: la tagliano il terreno,
// i tronchi, le case e, se stai basso, le pietre. Accovacciato in un cespuglio o sotto le fronde di un albero non ti vede.
function dentroCase(x, z) {
  for (const c of CASE) {
    if (x < c.minx || x > c.maxx || z < c.minz || z > c.maxz) continue;
    const pts = c.pts; let dentro = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, zi] = pts[i], [xj, zj] = pts[j];
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) dentro = !dentro;
    }
    if (dentro) return true;
  }
  return false;
}
function nascostoQui() {
  if (io.hGiu < 0.6) return false;
  for (const c of CESPUGLI) if (Math.abs(c[0] - io.x) < 2 && Math.abs(c[1] - io.z) < 2 && Math.hypot(c[0] - io.x, c[1] - io.z) < 1.1 * c[2] + 0.3) return true;
  let si = false;
  tronchiVicini(io.x, io.z, 2, tr => { if (!si && !tr.basso && tr.mesh && Math.hypot(tr.x - io.x, tr.z - io.z) < 1.2 + tr.s * 0.6) si = true; });
  return si;
}
function papiVede(perche = false) {
  if (io.dentro) return perche ? 'nascosto' : false;
  if (nascostoQui()) return perche ? 'nascosto' : false;
  const occhi = quota(papi.x, papi.z) + (strisciaPapi() ? 2 : 4.65);
  const testa = suoloIo(io.x, io.z) + 1.65 - io.hGiu * 0.7;
  const dx = io.x - papi.x, dz = io.z - papi.z, d = Math.hypot(dx, dz) || 1;
  const passi = Math.ceil(d / 2);
  for (let i = 1; i < passi; i++) {
    const k = i / passi, x = papi.x + dx * k, z = papi.z + dz * k, h = occhi + (testa - occhi) * k;
    if (quota(x, z) > h - 0.1 || sulPonte(x, z) > h || dentroCase(x, z)) return perche ? 'terreno ' + k.toFixed(2) + ' ' + (quota(x, z) - h).toFixed(2) : false;
  }
  // i tronchi contano se ci stai dietro (entro 5 m da te): uno lontano lo scansa con lo sguardo
  let si = true;
  {
    tronchiVicini(io.x, io.z, 5, tr => {
      if (Math.hypot(tr.x - io.x, tr.z - io.z) > 5) return;
      if (!si) return;
      const k = ((tr.x - papi.x) * dx + (tr.z - papi.z) * dz) / (d * d);
      if (k <= 0.02 || k >= 1 - 0.2 / d) return;
      const cx = papi.x + dx * k, cz = papi.z + dz * k, off = Math.hypot(tr.x - cx, tr.z - cz);
      if (tr.basso) { if (off < tr.r && occhi + (testa - occhi) * k - quota(cx, cz) < tr.r * 0.9) si = false; }
      else if (off < tr.r + 0.12) si = false;
      if (!si && perche) si = 0;
    });
  }
  return perche ? (si === 0 ? 'tronco' : si) : si;
}

// È nella mia inquadratura (a prescindere dai tronchi)?
function inVista(x, z, h = 1.5) { _v.set(x, suoloIo(x, z) + h, z).project(camera); return _v.z < 1 && Math.abs(_v.x) < 1.1 && Math.abs(_v.y) < 1.1; }
// un posto da cui partire senza farsi vedere: dietro di te o coperto da un tronco, a quella distanza
function postoNascosto(dmin, dmax) {
  const av = avanti(), base = Math.atan2(av.x, av.z);
  for (let k = 0; k < 48; k++) {
    const a = base + Math.PI + (Math.random() - 0.5) * (k < 24 ? 2.4 : 4.8), d = dmin + Math.random() * (dmax - dmin);
    const x = io.x + Math.sin(a) * d, z = io.z + Math.cos(a) * d;
    if (Math.abs(x) > LIMITE - 3 || Math.abs(z) > LIMITE - 3) continue;
    if (Math.hypot(x - FONTE.x, z - FONTE.z) < SICURO + 8 || distFosso(x, z) < 2 || vicinoCasa(x, z)) continue;
    if (inVista(x, z, 2) && !coperto(x, z)) continue;
    return { x, z };
  }
  return null;
}
// Papi nasce dove non lo vedi, lontano nella nebbia e già tutto lì (niente dissolvenze), e da lì comincia l'agguato
function nascePapi(posto, t) {
  posa(papi, posto.x, posto.z, 0); papi.rot = guardaVerso(io.x, io.z, papi); disegna(papi);
  papi.g.visible = true; papi.pres = papi.presV = 1; REGIA.tensione = 0; REGIA.picco = 0;
  Object.assign(papi, { andatura: '', agganciato: false, tPerso: 0, nervoso: 0, tVisto: -1, ritiro: false, pausaVia: 0,
    vede: true, tVede: 0, tCieco: 0, minaccia: 0, tAgguato: 0, tronco: null, mira: [io.x, io.z],
    rabbia: 0, fissato: false, riva: null, tEsita: 0, beffato: false });
  if (!prossimoTronco()) { papi.stato = 'aggira'; papi.tStato = 0; papi.meta = [io.x, io.z]; papi.tronco = null; }
}
// carica: basta nascondersi, viene a prenderti (corsa, scatto, tuffo)
function caricaPapi(t) {
  papi.stato = 'carica'; papi.agganciato = true; papi.tVisto = -1; papi.tronco = null; papi.andatura = ''; papi.tAndatura = tGioco + 1;
  andaturaPapi(andaturaVoluta(Math.hypot(io.x - papi.x, io.z - papi.z)));
  versoPapi('frasche', 1, 0.6);
}
const strisciaPapi = () => papi.andatura === 'striscia' || papi.andatura === 'gattona';
// l'escalation della carica (Leo, 17/11, modello nuovo): da lontano a quattro zampe, a metà strada
// avanza con le braccia tese; da vicino corre curvo, e coi fogli (o nervoso) scatta
const ANDATURE = ['striscia', 'gattona', 'cammina', 'avanza', 'corsa', 'scatto'];
// (Leo, 29/12) fino alla seconda Polaroid sta solo a quattro zampe, da lì in poi solo in piedi: mai a mezz'aria fra le due
const ritto = () => io.fogli >= 2;
// un angelo piangente: finché non hai cinque Polaroid lo sguardo lo tiene inchiodato; dopo ti viene incontro lo stesso, camminando
const ANGELO = 5, INCHIODABILE = ['aggira', 'nascosto', 'sbircia', 'rientra', 'carica', 'salta', 'riprova', 'fugge', 'arrende', 'esita'];
function inchiodato(dt, vis) {
  if (io.fogli >= ANGELO || !INCHIODABILE.includes(papi.stato)) { papi.gelo = 0; return false; }
  papi.gelo = vis > 0 ? 0.3 : Math.max(0, (papi.gelo || 0) - dt);   // un ramo che passa davanti non lo libera
  return papi.gelo > 0;
}
function andaturaVoluta(d) {
  if (io.fogli >= ANGELO && papi.tPerso < 0.5) return 'cammina';
  if (d > 15) return livello < 3 ? 'cammina' : 'avanza';
  return 'scatto';   // la corsa curva non la vuole (Leo, 22/12)
}
function velPapi(a) {
  return a === 'striscia' ? 2.0 + livello * 0.04 : a === 'gattona' ? 2.3 + livello * 0.04 : a === 'cammina' ? 2.3 + livello * 0.03
    : a === 'avanza' ? 2.7 + livello * 0.03 : a === 'corsa' ? Math.min(4.0, 3.3 + livello * 0.06) : Math.min(4.5, 4.0 + livello * 0.05);
}
function andaturaPapi(a) {
  if (!ritto()) a = 'gattona'; else if (a === 'gattona' || a === 'striscia') a = 'cammina';
  if (papi.andatura === a) return;
  const cambia = strisciaPapi() !== (a === 'gattona');
  papi.andatura = a;
  recita(papi, a, false, cambia ? 0.01 : 0.6);
}
// fermo in piedi (dietro un tronco, o quando lo becchi): dimentica l'andatura così la prossima riparte
function fermoPapi() {
  if (!ritto()) { andaturaPapi('gattona'); papi.vel = 0; return; }   // a quattro zampe: si blocca a metà passo
  if (papi.andatura !== 'fermo') { const giu = strisciaPapi(); papi.andatura = 'fermo'; papiInPiedi(giu ? 0.01 : 0.35); }
}
function sparisce(t, pausa) {
  viaPapi(true); papi.stato = 'assente'; papi.tronco = null; papi.rabbia = 0;
  if (papi.beffato) { papi.beffato = false; pausa = Math.max(pausa, 50); }   // ti eri nascosto: per un po' non torna
  papi.prossimo = t + Math.max(pausa * (0.75 + Math.random() * 0.5), quiete());
  REGIA.inizio = t; REGIA.fine = papi.prossimo; REGIA.tSegno = t + (REGIA.fine - t) * 0.55; REGIA.tensione = 0;
}

/* ── La regia della tensione (Leo, 22/12): "dei momenti di vuoto in cui lui se ne va, e un'ansia che cresce" ──
   Come il director di Left 4 Dead (sale, picco, calma) e la menace gauge di Alien Isolation: mentre Papi c'è,
   REGIA.tensione sale (vicino, visto, in carica); quando è piena se ne va lui, anche se non l'hai visto.
   Poi la quiete: un vuoto vero, senza di lui, che dura QUIETE[Polaroid] secondi, di più se il picco è stato forte.
   Nella prima metà della quiete silenzio; nella seconda i segni: un ramo, dei passi, un albero che si muove
   lontano nella nebbia, sempre più vicini. Coi fogli i vuoti si accorciano e lui resta di più (PRESENZA). */
const QUIETE = [80, 72, 64, 56, 48, 42, 35, 28, 22, 16];      // secondi di vuoto dopo che se ne va, per Polaroid
const PRESENZA = [40, 45, 50, 55, 60, 65, 75, 85, 95, 110];   // quanto gira intorno al massimo prima di andarsene
const REGIA = { tensione: 0, picco: 0, inizio: 0, fine: 0, tSegno: 0, punto: new THREE.Object3D(), voce: null };
function quiete() {
  const f = Math.min(io.fogli, 9);
  return (VELOCE ? 0.3 : 1) * regole().quiete * QUIETE[f] * (0.75 + 0.5 * REGIA.picco) * (0.85 + Math.random() * 0.3);
}
// mentre c'è: la tensione sale, e quando è piena Papi va "dietro le quinte"
function tensioneSale(dt, d, vis) {
  let k = d < 35 ? (35 - d) / 35 * 0.035 : 0;
  if (vis > 0) k += 0.05;
  if (papi.stato === 'carica' || papi.stato === 'salta' || papi.stato === 'furia') k += 0.06;
  REGIA.tensione = Math.min(1, REGIA.tensione + k * regole().tensione * dt);
  REGIA.picco = Math.max(REGIA.picco * (1 - dt * 0.004), REGIA.tensione);
  if (!papi.fissato && AGGUATO.includes(papi.stato) && (REGIA.tensione >= 1 || papi.tAgguato > PRESENZA[Math.min(io.fogli, 9)] * regole().presenza)) fuggePapi(vis === 0);
}
// durante la quiete: nella seconda metà i segni che sta tornando, da lontano, fuori vista
function segniQuiete(t) {
  if (!REGIA.voce || t < REGIA.tSegno || t > REGIA.fine - 2 || alSicuro()) return;
  const resta = Math.max(0, (REGIA.fine - t) / Math.max(1, REGIA.fine - REGIA.inizio));   // da 0,45 a 0
  REGIA.tSegno = t + 7 + Math.random() * 7;
  const posto = postoNascosto(30 + resta * 40, 38 + resta * 40);
  if (!posto) return;
  REGIA.punto.position.set(posto.x, quota(posto.x, posto.z) + 1.5, posto.z);
  const r = Math.random(), v = REGIA.voce;
  if (r < 0.35) { const tr = trovaTronco(posto.x, posto.z); if (tr) scuoti(tr, 0.8); }
  const nome = r < 0.65 ? 'frasche' : 'sc' + (1 + (Math.random() * 5 | 0));
  if (!buf[nome]) return;
  if (v.isPlaying) v.stop();
  v.setBuffer(buf[nome]); v.setPlaybackRate(nome !== 'frasche' ? 0.5 : 0.75 + Math.random() * 0.2);
  v.setVolume((0.35 + (1 - resta) * 0.4) * mixG('papiVersi')); v.play();
}
function trovaTronco(x, z) { let tr = null; tronchiVicini(x, z, 6, a => { if (!tr && a.mesh && !a.basso) tr = a; }); return tr; }

// perdita d'interesse (Leo, 17/11): dalla prima volta che lo vedi mentre ti carica, un inseguimento dura al massimo
// tanti secondi quanti ne dice questa tabella, secondo i fogli presi.
// Con 10 fogli non ti insegue più: ti aspetta alla casa.
const INTERESSE = [10, 15, 20, 25, 30, 40, 50, 60, 70, 80];
const interesse = () => INTERESSE[Math.min(io.fogli, 9)] * regole().presenza;
// alla Fonticella (o quando si è stufato): lascia perdere
function arrendePapi(stufo = false) {
  papi.stato = 'arrende'; papi.tArr = 0; papi.saltoVia = false; papi.andatura = ''; papi.nervoso = 0; papi.tronco = null;
  papi.ritiro = true; papi.tRiprova = tGioco + 4 + Math.random() * 3;
  fermoPapi(); versoPapi('frasche', 0.8, 0.6);
}
// muove Papi verso di te (o verso meta, o via) schivando i tronchi; ogni tanto fa tremare l'albero che sfiora.
// Il tronco dietro cui vuole nascondersi non lo schiva, se no non ci arriva mai a ridosso
function avanzaPapi(dt, v, via = false, meta = null) {
  // l'acqua gli fa paura: mentre ti cerca o t'insegue nel fosso non ci mette piede (quando se ne va sì, ma di solito va dall'altra parte)
  const x0 = papi.x, z0 = papi.z;
  const mx = meta ? meta[0] : io.x, mz = meta ? meta[1] : io.z;
  let dx = (mx - papi.x) * (via ? -1 : 1), dz = (mz - papi.z) * (via ? -1 : 1); const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
  tronchiVicini(papi.x + dx * 1.4, papi.z + dz * 1.4, 1.6, tr => {
    if (tr === papi.tronco) return;
    const ox = papi.x + dx * 1.4 - tr.x, oz = papi.z + dz * 1.4 - tr.z, od = Math.hypot(ox, oz) || 1;
    if (od < tr.r + 0.8) { dx += ox / od * 0.8; dz += oz / od * 0.8; if (Math.random() < dt * 2) scuoti(tr, 0.5); }
  });
  const l2 = Math.hypot(dx, dz) || 1;
  papi.x = Math.max(-LIMITE, Math.min(LIMITE, papi.x + dx / l2 * v * dt)); papi.z = Math.max(-LIMITE, Math.min(LIMITE, papi.z + dz / l2 * v * dt));
  if (papi.riva && papi.stato !== 'fugge' && papi.stato !== 'arrende') { const f1 = distFosso(papi.x, papi.z); if (f1 < RIVA - 0.9 && f1 < distFosso(x0, z0)) { papi.x = x0; papi.z = z0; } }
  papi.vel = v;
  giraVerso(Math.atan2(dx, dz), dt, 6, papi);
  papi.passo = (papi.passo || 0) + v * dt;
}
// va fino a meta e si ferma lì; true quando c'è arrivato
function versoMeta(dt, v, meta) {
  const dm = Math.hypot(meta[0] - papi.x, meta[1] - papi.z);
  if (dm < 0.25) return true;
  avanzaPapi(dt, Math.min(v, dm / dt), false, meta);
  return false;
}
function passoPapi(ogni, vol) {
  if (papi.passo < ogni || !papiPassi) return;
  papi.passo = 0;
  papiPassi.setBuffer(buf['sc' + (1 + (Math.random() * 5 | 0))]);
  papiPassi.setPlaybackRate(0.5 + Math.random() * 0.08); papiPassi.setVolume(vol * mixG('papiPassi'));
  if (papiPassi.isPlaying) papiPassi.stop();
  papiPassi.play();
}

let staticoOb = 0;
// scappato davvero: lontano, e da un po' non lo vedi più
const FUGA = 32;
function scappato(d, vis) { return vis === 0 && (d > 46 || (d > FUGA && papi.tPerso > 2.5)); }
// se lo guardi dritto in faccia si innervosisce: trema, sbuffa, e va più svelto
function nervosoPapi(dt, vis) {
  const dritto = vis > 0 && Math.abs(_v.x) < 0.3 && Math.abs(_v.y) < 0.45;
  papi.nervoso = Math.max(0, Math.min(1, (papi.nervoso || 0) + (dritto ? dt * 0.55 : -dt * 0.25)));
  if (papi.nervoso > 0.45 && !papi.sbuffato) { papi.sbuffato = true; versoPapi('frasche', 0.9, 1.35); }
  if (papi.nervoso < 0.15) papi.sbuffato = false;
  if (papi.stato !== 'assente' && papi.nervoso > 0.05) {
    const n = papi.nervoso;
    if (papi.gelo > 0 && papi.rabbia < 0.55) return;   // immobile davvero; trema solo quando sta per scoppiare
    papi.g.rotation.y = papi.rot + (Math.random() - 0.5) * 0.2 * n;
    papi.g.rotation.z = (Math.random() - 0.5) * 0.07 * n;
  }
}

/* ── L'agguato (fase 2 del rework, Leo 16/12): "si avvicina di soppiatto e si allontana correndo" ──
   Papi non si teletrasporta mai. Va di tronco in tronco verso di te e parte solo quando non guardi:
   ti giri e lui è più vicino, dietro un altro albero. Ogni tanto sporge mezzo corpo a guardarti; se lo
   fissi rientra. Se lo becchi allo scoperto da lontano scappa via di corsa, da vicino ti carica.
   Il "director" (come in Alien Isolation) è papi.minaccia: sale ogni volta che lo vedi, quando è piena
   Papi se ne va di corsa e ti lascia respirare. Coi fogli diventa più paziente e carica più volentieri.
   Se ti nascondi (accovacciato in un cespuglio, dietro un riparo) va dove ti ha visto l'ultima volta,
   e se lì non ti trova se ne va. Stati: aggira → nascosto ⇄ sbircia/rientra → carica | fugge. */
const AGGUATO = ['aggira', 'nascosto', 'sbircia', 'rientra'];
const VICINO = 7;                                            // più vicino di così non si nasconde: carica
const dAttacco = () => Math.min(16, 11 + livello * 0.5);    // da qui, se gli dai le spalle, può caricare
const pCarica = () => Math.min(0.9, 0.3 + livello * 0.08);  // quanto spesso lo fa
const pesoAvvistamento = () => Math.max(0.17, 0.36 - livello * 0.02) * regole().tensione;   // a 0 fogli scappa dopo 3 sguardi, a 9 dopo 5-6
// il tronco migliore per il prossimo balzo: dalla sua parte, più vicino a te di qualche metro, e grosso
function copertura(mx, mz, dMira) {
  const ax = papi.x - mx, az = papi.z - mz, al = Math.hypot(ax, az) || 1;
  let meglio = null, punti = -1e9;
  tronchiVicini((mx + papi.x) / 2, (mz + papi.z) / 2, Math.min(30, al / 2 + 8), tr => {
    if (tr.basso || !tr.mesh || tr === papi.tronco || tr.r < 0.3 || fiumeTra(papi.x, papi.z, tr.x, tr.z)) return;
    const tx = tr.x - mx, tz = tr.z - mz, d = Math.hypot(tx, tz);
    if (d < dMira - 4 || d > dMira + 4 || d < VICINO) return;
    const balzo = Math.hypot(tr.x - papi.x, tr.z - papi.z);
    if (balzo > 20 || balzo < 2.5) return;
    const cos = (tx * ax + tz * az) / (d * al);
    if (cos < 0.25) return;   // resta dalla sua parte: non ti passa davanti per aggirarti
    if (alSicuro(tr.x, tr.z) || vicinoCasa(tr.x, tr.z) || distFosso(tr.x, tr.z) < 2) return;
    const p = -Math.abs(d - dMira) + cos * 2.5 + tr.r * 4 + Math.random() * 1.5;
    if (p > punti) { punti = p; meglio = tr; }
  });
  return meglio;
}
// sceglie il prossimo tronco e ci va; il nascondiglio è a ridosso del tronco, dalla parte opposta a te
function prossimoTronco() {
  const [mx, mz] = papi.mira;
  const dOra = Math.hypot(papi.x - mx, papi.z - mz);
  const passo = dOra > 25 ? 8 + Math.random() * 6 : 4 + Math.random() * 4;   // da lontano balzi lunghi, da vicino corti
  const tr = copertura(mx, mz, Math.max(VICINO + 2, dOra - passo));
  if (!tr) return false;
  const ux = tr.x - mx, uz = tr.z - mz, ul = Math.hypot(ux, uz) || 1;
  papi.tronco = tr; papi.meta = [tr.x + ux / ul * (tr.r + 0.3), tr.z + uz / ul * (tr.r + 0.3)];
  papi.lato = Math.random() < 0.5 ? -1 : 1; papi.sbirciato = false;
  papi.stato = 'aggira'; papi.tStato = 0; papi.colto = 0;
  return true;
}
// dove sporge: di lato al tronco, mezzo corpo fuori
function postoSbircia() {
  const tr = papi.tronco, [mx, mz] = papi.mira;
  const ux = tr.x - mx, uz = tr.z - mz, ul = Math.hypot(ux, uz) || 1;
  const o = tr.r * 1.3 + 0.55;   // il tronco disegnato è più largo del suo raggio d'urto, e Papi è magro
  return [tr.x + (-uz / ul) * papi.lato * o + ux / ul * 0.15, tr.z + (ux / ul) * papi.lato * o + uz / ul * 0.15];
}
function fuggePapi(lento = false) {
  papi.stato = 'fugge'; papi.tStato = 0; papi.tronco = null; papi.lento = lento; papi.andatura = '';
  andaturaPapi(lento ? 'cammina' : 'scatto');
  if (!lento) versoPapi('frasche', 0.7, 0.9);
}
// ha appena deciso di non stare più fermo: carica se sei vicino e gli dai le spalle, se no si sposta
function decidePapi(t, d, guardato) {
  if (d < dAttacco() && !guardato && Math.random() < pCarica()) { caricaPapi(t); return; }
  if (!prossimoTronco()) {
    // niente tronchi buoni: se sei a tiro carica, se no si avvicina allo scoperto (solo quando non guardi)
    if (d < dAttacco()) caricaPapi(t);
    else { const [mx, mz] = papi.mira, k = Math.max(VICINO + 2, d - 7) / d; papi.tronco = null; papi.meta = [mx + (papi.x - mx) * k, mz + (papi.z - mz) * k]; papi.stato = 'aggira'; papi.tStato = 0; papi.colto = 0; }
  }
}
function aggiornaAgguato(dt, t, d, vis) {
  papi.tStato += dt; papi.tAgguato += dt;
  papi.minaccia = Math.max(0, papi.minaccia - dt * 0.015);
  const guardato = inVista(papi.x, papi.z, 3);   // è nella tua inquadratura (anche se dietro al tronco)
  const [mx, mz] = papi.mira;
  if (d < VICINO || (io.fogli >= ANGELO && vis > 0)) { caricaPapi(t); return; }   // da cinque Polaroid in su, se lo vedi ti viene incontro
  if (io.fogli < ANGELO && papi.minaccia >= 1) { fuggePapi(); return; }   // l'hai guardato abbastanza: se ne va mentre sei girato
  // ti ha perso: va dove ti ha visto l'ultima volta, e se lì non ci sei se ne va camminando
  if (papi.tCieco > 4 && Math.hypot(papi.x - mx, papi.z - mz) < 12) { fuggePapi(true); return; }
  if (d > 75) { fuggePapi(true); return; }   // si è stancato, o l'hai seminato

  if (papi.stato === 'aggira') {
    if (vis > 0) {
      // beccato allo scoperto: si inchioda e ti guarda. Da vicino carica; più in là scappa. Lontano, nella
      // nebbia, resta immobile come un'ombra fra gli alberi finché non ti giri (o finché non lo fissi troppo)
      // (Leo, 25/12) da lontano, finché gli guardi gli occhi non scappa: resta lì, trema, e la rabbia gli sale (aggiornaRabbia)
      papi.colto += dt; fermoPapi(); giraVerso(guardaVerso(io.x, io.z, papi), dt, 5, papi);
      if (papi.fissato && d >= 16) { papi.sfida = true; disegna(papi); return; }
      if (papi.colto > (d > 25 ? 2.5 : 0.45)) { papi.minaccia += pesoAvvistamento(); if (d < 16) caricaPapi(t); else fuggePapi(); }
    } else {
      papi.colto = 0;
      if (papi.sfida) { papi.sfida = false; papi.minaccia += pesoAvvistamento(); if (papi.minaccia >= 1) { fuggePapi(); return; } }   // hai smesso di guardarlo: torna ad avvicinarsi
      const lontano = d > 28, a = lontano ? 'gattona' : 'cammina';
      andaturaPapi(a);
      if (versoMeta(dt, lontano ? velPapi('gattona') + 0.4 : 2.3, papi.meta)) {
        papi.stato = 'nascosto'; papi.tStato = 0; papi.attesa = 1 + Math.random() * 2.5; fermoPapi();
        if (d < 30 && Math.random() < 0.35) versoPapi('frasche', 0.3, 0.8);   // un ramo che si spezza: è lì
      }
      passoPapi(2.4, lontano ? 0.25 : 0.4);
    }
  } else if (papi.stato === 'nascosto') {
    giraVerso(guardaVerso(mx, mz, papi), dt, 3, papi);
    // parte solo quando non lo guardi; se lo fissi a lungo prima o poi sporge lo stesso
    const pronto = papi.tStato > papi.attesa && (!guardato || papi.tStato > 9);
    if (pronto) {
      if (papi.tronco && !papi.sbirciato && d < 30 && (guardato || Math.random() < 0.5)) {   // da più lontano nella nebbia non lo vedresti
        papi.stato = 'sbircia'; papi.tStato = 0; papi.tSguardo = 0; papi.sporge = postoSbircia(); papi.fuori = false; papi.attesaSb = 0.5 + Math.random() * 0.7;
      } else decidePapi(t, d, guardato);
    }
  } else if (papi.stato === 'sbircia') {
    // sporge piano, mezzo corpo fuori dal tronco, e ti fissa
    if (!papi.fuori) { andaturaPapi('cammina'); if (versoMeta(dt, 1.1, papi.sporge)) { papi.fuori = true; fermoPapi(); } }
    giraVerso(guardaVerso(io.x, io.z, papi), dt, 4, papi);
    if (papi.fissato) papi.tStato = Math.min(papi.tStato, 4);   // lo fissi: resta affacciato a fissarti
    else if (vis > 0) papi.tSguardo += dt * (1 + (papi.nervoso || 0));
    if (!papi.fissato && papi.tSguardo > papi.attesaSb) {
      papi.minaccia += pesoAvvistamento(); papi.stato = 'rientra'; papi.tStato = 0;
      if (Math.random() < 0.5) versoPapi('frasche', 0.45, 1.1);
    } else if (papi.tStato > 5 + papi.tSguardo * 3) {
      // non l'hai visto: rientra senza fretta, o se gli dai le spalle a tiro ti carica
      if (d < dAttacco() && !guardato && Math.random() < pCarica()) caricaPapi(t);
      else { papi.stato = 'rientra'; papi.tStato = 0; }
    }
  } else if (papi.stato === 'rientra') {
    andaturaPapi('cammina');
    if (versoMeta(dt, 3, papi.meta)) {
      if (papi.minaccia >= 1) { fuggePapi(); return; }
      papi.stato = 'nascosto'; papi.tStato = 0; papi.sbirciato = true; papi.attesa = 0.6 + Math.random() * 1.5; fermoPapi();
    }
  }
  disegna(papi);
}
// La caccia (Leo, 16/11 e 16/12): Papi non si teletrasporta e non compare in dissolvenza. Nasce lontano
// dove non lo vedi, ti viene vicino di soppiatto (l'agguato qui sopra), e quando carica ti raggiunge
// correndo e alla fine si lancia. Lo semini solo scappando lontano; se ne va sempre correndo, mai sparendo davanti a te.
function aggiornaCaccia(dt, t) {
  tCaccia += dt;
  livello = io.fogli + tCaccia / 120;
  papi.vel = 0;
  const d = Math.hypot(io.x - papi.x, io.z - papi.z);
  const vis = papi.vis = papi.stato === 'assente' ? 0 : visibileDaMe(papi, 45, strisciaPapi() ? 1.2 : 3.55);
  const sicuro = alSicuro();
  papi.tPerso = vis > 0 ? 0 : (papi.tPerso || 0) + dt;
  const ner = 1 + (papi.nervoso || 0) * 0.2;
  const pausa = Math.max(8, 26 - livello * 1.6);     // quanto ti lascia in pace quando lo semini

  if (papi.gelo > 0) { /* finché lo guardi non cambia idea */ }
  else if (sicuro && papi.stato !== 'assente' && papi.stato !== 'arrende' && papi.stato !== 'fugge') arrendePapi();
  // si stufa: il conto parte la prima volta che lo vedi mentre carica; con 10 fogli lascia perdere subito
  if (!(papi.gelo > 0) && !papi.ritiro && papi.stato !== 'assente' && papi.stato !== 'arrende' && papi.stato !== 'fugge') {
    if (papi.stato === 'carica' && vis > 0 && papi.tVisto < 0) papi.tVisto = t;
    if (io.fogli >= 10 || (papi.tVisto >= 0 && t - papi.tVisto > interesse())) arrendePapi(true);
  }
  // ti vede? (e se sì, si ricorda dove sei)
  if (papi.stato === 'carica' || AGGUATO.includes(papi.stato)) {
    papi.tVede = (papi.tVede || 0) - dt;
    if (papi.tVede <= 0) { papi.tVede = 0.25; papi.vede = papiVede(); if (papi.vede) papi.mira = [io.x, io.z]; }
    papi.tCieco = papi.vede ? 0 : (papi.tCieco || 0) + dt;
  }

  aggiornaRabbia(dt, t);
  if (io.dentro && (AGGUATO.includes(papi.stato) || INSEGUE.includes(papi.stato))) cercaPapi();
  papi.riva = AGGUATO.includes(papi.stato) || INSEGUE.includes(papi.stato) || papi.stato === 'esita' || papi.stato === 'cerca' ? rivaPapi() : null;
  if (papi.riva && (AGGUATO.includes(papi.stato) || INSEGUE.includes(papi.stato)) && distFosso(papi.x, papi.z) < RIVA) esitaPapi();
  if (seguiPapi(dt, t, d, pausa)) return;
  if (ritto() && strisciaPapi() && vis === 0) fermoPapi();   // la seconda Polaroid: si rialza dove non lo vedi
  const fermo = inchiodato(dt, papi.visLibera || 0);
  if (papi.stato !== 'assente') tensioneSale(dt, d, vis);
  if (fermo) {   // a metà passo, com'era quando l'hai visto
    papi.minaccia += dt * 0.12; disegna(papi);
  } else if (papi.stato === 'assente') {
    segniQuiete(t);
    if (t > papi.prossimo && !sicuro && !fumoInGiro() && io.fogli < 10 && !SCONTRO.chi && !io.dentro) {
      let posto = postoNascosto(36, 50);
      for (let k = 0; k < 6 && posto && fiumeTra(posto.x, posto.z, io.x, io.z); k++) posto = postoNascosto(36, 50) || posto;   // dalla tua parte del fosso, se si può
      if (posto) nascePapi(posto, t); else papi.prossimo = t + 3;
    }
  } else if (AGGUATO.includes(papi.stato)) {
    aggiornaAgguato(dt, t, d, vis);
  } else if (papi.stato === 'fugge') {
    // se ne va di corsa (o camminando, se t'ha perso), via da te; sparisce solo quando non lo vedi più
    papi.tStato += dt;
    avanzaPapi(dt, papi.lento ? 2.4 : velPapi('scatto') + 0.4, true);
    passoPapi(papi.lento ? 2.4 : 1.9, papi.lento ? 0.4 : 0.9);
    disegna(papi);
    if (vis === 0 && papi.tPerso > 1 && (d > 30 || papi.tStato > 12)) sparisce(t, papi.lento ? pausa * 0.6 : pausa);
  } else if (papi.stato === 'carica') {
    // non cambia passo più di una volta al secondo
    const vuole = andaturaVoluta(d);
    if (t > (papi.tAndatura || 0) && vuole !== papi.andatura) { papi.tAndatura = t + 1; andaturaPapi(vuole); }
    const a = papi.andatura, sotto = a === 'gattona' && d < 15, svelto = a === 'corsa' || a === 'scatto' || sotto;
    avanzaPapi(dt, (sotto ? 3.5 + livello * 0.1 : velPapi(a)) * ner);
    passoPapi(svelto ? 1.9 : 2.4, svelto ? 1 : 0.6);
    disegna(papi);
    if (svelto && d < 7.5 && t > (papi.tSaltoOk || 0)) {
      // l'ultimo scatto: niente tuffo per terra (Leo, 22/12), ti si butta addosso correndo e la presa continua da lì
      papi.stato = 'salta'; papi.tSalto = 0; versoPapi('frasche', 1, 0.6);
    } else if (scappato(d, vis)) sparisce(t, pausa);
    // nascosto bene: arriva dove ti ha visto, non ti trova, e se ne va
    else if (papi.tCieco > 3.5 && Math.hypot(papi.x - papi.mira[0], papi.z - papi.mira[1]) < 4) fuggePapi(true);
  } else if (papi.stato === 'salta') {
    // il balzo: nella parte in volo dell'animazione ti viene addosso
    papi.tSalto += dt;
    if (papi.andatura !== 'scatto') andaturaPapi('scatto');
    if (d > 2.2) avanzaPapi(dt, 8.5);
    disegna(papi);
    // mancato: rallenta, e per un po' non ci riprova
    if (papi.tSalto > 0.6) {
      papi.tSaltoOk = t + 4;
      if (papi.ritiro) { papi.stato = 'arrende'; papi.saltoVia = true; papi.tRiprova = t + 5 + Math.random() * 4; } else papi.stato = 'carica';
    }
  } else if (papi.stato === 'furia') {
    aggiornaCorsaFuria(dt, t, d, vis);
  } else if (papi.stato === 'esita') {
    aggiornaEsita(dt, t, d, vis, pausa);
  } else if (papi.stato === 'cerca') {
    aggiornaCerca(dt, t, d);
  } else if (papi.stato === 'riprova') {
    // mentre si ritira, se gli stai entro 20 m ogni tanto si gira e prova a prenderti lo stesso
    papi.tRip += dt;
    if (papi.andatura !== 'scatto') andaturaPapi('scatto');
    avanzaPapi(dt, velPapi('scatto')); passoPapi(1.9, 1); disegna(papi);
    if (d < 7.5) { papi.stato = 'salta'; papi.tSalto = 0; versoPapi('frasche', 1, 0.6); }
    else if (papi.tRip > 4 || d > 26) { papi.stato = 'arrende'; papi.saltoVia = true; papi.andatura = ''; andaturaPapi('corsa'); papi.tRiprova = t + 5 + Math.random() * 4; }
  } else if (papi.stato === 'arrende') {
    // si arrende: un attimo fermo a guardarti, poi se ne torna di corsa verso casa sua.
    // Sparisce solo quando non lo vedi più (Leo, 17/11): se lo segui, lo vedi rientrare
    papi.tArr += dt;
    // verso casa sua; ma se casa sua sta dalla tua parte, prima si allontana da te (non ti passa accanto)
    let casa = CASA.porta;
    {
      const hx = casa[0] - papi.x, hz = casa[1] - papi.z, hl = Math.hypot(hx, hz) || 1, px = io.x - papi.x, pz = io.z - papi.z, pl = Math.hypot(px, pz) || 1;
      if (pl < 30 && (hx * px + hz * pz) / (hl * pl) > 0.4) casa = [papi.x - px / pl * 10, papi.z - pz / pl * 10];
    }
    if (papi.tArr < 0.9) giraVerso(guardaVerso(io.x, io.z, papi), dt, 4, papi);
    else {
      if (!papi.saltoVia) { papi.saltoVia = true; versoPapi('frasche', 0.9, 0.75); }
      andaturaPapi('corsa');
      avanzaPapi(dt, 4.2, false, casa); passoPapi(1.9, 0.7);
      if (!sicuro && d < 20 && t > papi.tRiprova) { papi.stato = 'riprova'; papi.tRip = 0; versoPapi('frasche', 1, 0.6); }
    }
    disegna(papi);
    const pausaVia = papi.pausaVia || (sicuro ? 16 : pausa);
    if (papi.tArr > 1.5 && vis === 0 && papi.tPerso > 0.6) sparisce(t, pausaVia);
    else if (Math.hypot(papi.x - casa[0], papi.z - casa[1]) < 6) sparisce(t, pausaVia);   // è rientrato in casa
  }

  nervosoPapi(dt, vis);
  if (FURIA.attiva || papi.fissato) papi.nervoso = Math.max(papi.nervoso, FURIA.attiva ? 0.8 : papi.rabbia * 0.8);
  // lo statico: poco, e solo quando ce l'hai addosso. Ti prende se ti tocca.
  const c = papi.stato !== 'assente' && !sicuro ? Math.max(0, 1 - d / 18) : 0;
  staticoOb = c * c * (vis > 0 ? 0.9 : AGGUATO.includes(papi.stato) ? 0.15 : 0.5) * papi.pres;   // nascosto lo senti appena
  if ((papi.stato === 'carica' || papi.stato === 'salta' || papi.stato === 'riprova' || (papi.stato === 'furia' && papi.tStato > 0.7)) && !sicuro && !papi.riva && !io.dentro && Math.hypot(io.x - papi.x, io.z - papi.z) < 3.2) preso();
}

/* ════════ PAPI ARRABBIATO, IL FIUME, I NASCONDIGLI (Leo, 25/12) ════════
   Se gli fissi gli occhi (il verde sullo schermo, come per il fischio) gli sale la rabbia: 3,5 s se lo guardi dritto,
   15 s con la coda dell'occhio, in mezzo cresce in modo esponenziale. Piena: urla, gli occhi diventano rossi e ti
   viene incontro sempre più svelto, per un tempo che cresce con le Polaroid. Lo fermano la Fonticella, un nascondiglio
   (B) o il fosso: l'acqua gli fa paura, resta sulla sponda e dopo un po' se ne va. */
const FURIA = {
  dritto: 3.5, coda: 15, durata: [8, 10, 12, 14, 17, 20, 23, 26, 30, 34], v: 4.6,   // secondi, secondi, secondi per Polaroid, m/s (tu corri a 5,1 finché hai fiato, poi 3,3)
  attiva: false, resta: 0, calma: 0, rosso: 0, fiatone: null,
};
const INSEGUE = ['carica', 'salta', 'riprova', 'furia'];
// dove cade il suo sguardo sul tuo schermo: 0 = al centro, 1 = sul bordo; -1 se il verde non si vede
function occhiSulloSchermo() {
  if (!verdeVisto()) return -1;
  _v.copy(papi.occhi[0].position).lerp(papi.occhi[1].position, 0.5).project(camera);
  return Math.min(1, Math.max(0, Math.hypot(_v.x, _v.y) - 0.15) / 0.85);
}
const tempoRabbia = e => regole().rabbia * FURIA.dritto * Math.pow(FURIA.coda / FURIA.dritto, e);
function aggiornaRabbia(dt, t) {
  if (FURIA.attiva) { papi.fissato = false; return; }
  const puo = (AGGUATO.includes(papi.stato) || papi.stato === 'carica') && t > FURIA.calma && !alSicuro() && !io.dentro && io.fogli < 10 && !SCONTRO.chi;
  let e = puo ? occhiSulloSchermo() : -1;
  if (puo && e < 0 && papi.gelo > 0 && papi.vis > 0) e = 1;   // inchiodato di spalle: anche così, se lo fissi troppo, si arrabbia
  papi.tFisso = e >= 0 ? 0 : (papi.tFisso || 0) + dt;
  papi.fissato = puo && papi.tFisso < 0.3;   // una fronda che passa davanti non conta
  papi.rabbia = Math.max(0, Math.min(1, (papi.rabbia || 0) + (e >= 0 ? dt / tempoRabbia(e) : papi.fissato ? 0 : -dt / 8 * regole().sbollire)));
  if (papi.rabbia >= 1) infuria();
}
function infuria() {
  papi.stato = 'furia'; papi.tStato = 0; papi.tronco = null; papi.andatura = ''; papi.ritiro = false; papi.agganciato = true; papi.fissato = false; papi.sfida = false; papi.rabbia = 0;
  FURIA.attiva = true; FURIA.resta = FURIA.durata[Math.min(io.fogli, 9)] * regole().furia;
  fermoPapi();   // s'inchioda e trema (nervosoPapi), poi parte
}
function calmaPapi() { if (FURIA.attiva) { FURIA.attiva = false; FURIA.calma = tGioco + 15 * regole().sbollire; } }
function aggiornaCorsaFuria(dt, t, d, vis) {
  papi.tStato += dt;
  if (papi.tStato < 0.7) { giraVerso(guardaVerso(io.x, io.z, papi), dt, 9, papi); disegna(papi); return; }
  FURIA.resta -= dt;
  const v = 2.6 + (FURIA.v - 2.6) * Math.min(1, (papi.tStato - 0.7) / 4);
  andaturaPapi(v < 3.3 ? 'avanza' : 'scatto');
  avanzaPapi(dt, v); passoPapi(1.9, 1.2); disegna(papi);
  if (FURIA.resta <= 0) { calmaPapi(); fuggePapi(); } else if (d > 75 && vis === 0) sparisce(t, 10);
}
// ogni fotogramma, anche da morto o in pausa: gli occhi rossi, le grida, il fiatone fisso
function aggiornaFuria(dt) {
  if (FURIA.attiva && !['furia', 'esita', 'preso'].includes(papi.stato)) calmaPapi();
  const F = FURIA.fiatone, viva = FURIA.attiva && fase === 'gioco';
  if (viva && !F && buf.fiatone) { const a = FURIA.fiatone = new THREE.Audio(ascolto); a.setBuffer(buf.fiatone); a.setLoop(true); a.setVolume(1.1 * mixG('fiatone')); a.play(); }
  else if (F && fase === 'pausa') { if (F.isPlaying) F.pause(); }
  else if (F && viva) { if (!F.isPlaying) F.play(); io.fiatoneFatto = true; }
  else if (F) { FURIA.fiatone = null; const g = F.gain.gain, ora = ascolto.context.currentTime; g.cancelScheduledValues(ora); g.setTargetAtTime(0, ora, 0.5); setTimeout(() => { try { F.stop(); } catch (e) {} }, 2500); }
  if (fase === 'pausa') return;
  const ob = FURIA.attiva || (papi.stato === 'preso' && FURIA.rosso > 0.5) ? 1 : 0;
  FURIA.rosso += Math.max(-dt * 1.2, Math.min(dt * 5, ob - FURIA.rosso));
}

/* ── il fiume ── */
const RIVA = 2.7;   // quanto si tiene lontano dal mezzo del fosso
// il segmento da a verso b taglia un fosso? Il punto più vicino ad a, o null
function fiumeTra(ax, az, bx, bz) {
  let best = 2, p = null; const rx = bx - ax, rz = bz - az;
  for (const f of FOSSI) for (let i = 1; i < f.length; i++) {
    const [cx, cz] = f[i - 1], sx = f[i][0] - cx, sz = f[i][1] - cz, den = rx * sz - rz * sx; if (Math.abs(den) < 1e-9) continue;
    const u = ((cx - ax) * sz - (cz - az) * sx) / den, w = ((cx - ax) * rz - (cz - az) * rx) / den;
    if (u >= 0 && u <= 1 && w >= 0 && w <= 1 && u < best) { best = u; p = [ax + rx * u, az + rz * u]; }
  }
  return p;
}
// l'acqua fra me e lui: anche se ci sono dentro coi piedi
function rivaPapi() { return fiumeTra(papi.x, papi.z, io.x, io.z) || (distFosso(io.x, io.z) < 1.1 && sulPonte(io.x, io.z) === null ? [io.x, io.z] : null); }
function esitaPapi() {
  papi.stato = 'esita'; papi.tStato = 0; papi.tronco = null; papi.passi = 0; papi.sosta = 1.2; papi.sponda = [papi.x, papi.z]; papi.pazienza = papi.tEsita > 0 ? papi.pazienza : 7 + Math.random() * 4;
  papi.andatura = ''; fermoPapi(); versoPapi('frasche', 0.9, 0.7);
}
// va avanti e indietro sulla sponda e ti guarda; se torni di qua riparte, se no si arrende
function aggiornaEsita(dt, t, d, vis, pausa) {
  papi.tStato += dt; papi.tEsita = (papi.tEsita || 0) + dt;
  const via = () => { papi.tEsita = 0; calmaPapi(); fuggePapi(true); };
  if (papi.tEsita > papi.pazienza) { via(); return; }
  if (d > 50 && vis === 0) { sparisce(t, pausa); return; }
  if (io.dentro) { calmaPapi(); cercaPapi(); return; }
  if (!papi.riva || Math.hypot(papi.riva[0] - papi.sponda[0], papi.riva[1] - papi.sponda[1]) > 8) {   // sei tornato di qua, o ti sposti lungo l'acqua: ti viene dietro
    papi.andatura = ''; if (FURIA.attiva) { papi.stato = 'furia'; papi.tStato = 1.5; } else caricaPapi(t);
    if (!papi.riva) papi.tEsita = 0;
    return;
  }
  if (papi.sosta > 0) {
    papi.sosta -= dt; fermoPapi(); giraVerso(guardaVerso(io.x, io.z, papi), dt, 6, papi);
    if (papi.sosta <= 0) {
      const ux = papi.riva[0] - papi.sponda[0], uz = papi.riva[1] - papi.sponda[1], l = Math.hypot(ux, uz) || 1, k = papi.passi++ % 4;
      const a = k % 2 ? 0 : 0.7, b = k === 1 ? 1.8 : k === 3 ? -1.8 : 0;   // un passo verso l'acqua, poi di lato
      papi.meta = [papi.sponda[0] + ux / l * a - uz / l * b, papi.sponda[1] + uz / l * a + ux / l * b]; papi.tPasso = 0;
    }
  } else {
    andaturaPapi('cammina');
    if (versoMeta(dt, 1.7, papi.meta) || (papi.tPasso += dt) > 2) papi.sosta = 0.5 + Math.random() * 0.8;
    passoPapi(1.6, 0.5);
  }
  disegna(papi);
}

/* ── nascondersi ── */
const NASC = { vicino: null, fuori: 0 };
const LONTANO_DA = ['assente', 'fugge', 'arrende', 'esita', 'preso', 'boss', 'disgrega', 'riflesso', 'finto', 'apparizione', 'grida'];
function cercaNascondiglio() {
  NASC.vicino = null;
  if (io.dentro || storia !== 'caccia' || LONTANO_DA.includes(papi.stato) || SCONTRO.chi || io.alto || appeso() || alSicuro() || Math.hypot(papi.x - io.x, papi.z - io.z) > 45) return;
  let best = 1e9;
  tronchiVicini(io.x, io.z, 2, tr => {
    if (tr.basso || !tr.mesh || tr.r < 0.24) return;
    const d = Math.hypot(tr.x - io.x, tr.z - io.z) - tr.r; if (d < 1.2 && d < best) { best = d; NASC.vicino = { tronco: tr }; }
  });
  for (const c of CESPUGLI) {
    if (Math.abs(c[0] - io.x) > 2.6 || Math.abs(c[1] - io.z) > 2.6) continue;
    const d = Math.hypot(c[0] - io.x, c[1] - io.z) - 0.7 * c[2]; if (d < 1.1 && d < best && distFosso(c[0], c[1]) > 1.5) { best = d; NASC.vicino = { cespuglio: c }; }
  }
}
// B: ti nascondi, o esci. Risponde se ha fatto qualcosa
function nasconditi() {
  if (fase !== 'gioco') return false;
  if (io.dentro) { esciNascosto(); return true; }
  if (!NASC.vicino) return false;
  const q = io.dentro = NASC.vicino; NASC.vicino = null; NASC.fuori = 0;
  q.torcia = io.torcia; io.torcia = false; q.da = [io.x, io.z]; q.y = camera.position.y - suoloIo(io.x, io.z);
  if (q.tronco) q.ang = Math.atan2(io.x - q.tronco.x, io.z - q.tronco.z);
  io.giu = false; io.vel = 0; suono('frasche', 0.5, 0.9 + Math.random() * 0.2, 'salto');
  return true;
}
function esciNascosto() {
  const q = io.dentro; if (!q) return;
  io.dentro = null; io.passi = 0; io.hGiu = q.cespuglio ? 1 : 0;
  if (q.torcia && io.batteria > 0) io.torcia = true;
  suono('frasche', 0.4, 1.1, 'salto');
}
// fermo lì dentro: guardi in giro e riprendi fiato. Se ti muovi esci. Dietro al tronco giri piano per tenerlo fra te e lui
function staNascosto(l, dt) {
  const q = io.dentro; let x, z, y;
  if (q.tronco) {
    const tr = q.tronco, ob = papi.stato === 'assente' ? q.ang : Math.atan2(tr.x - papi.x, tr.z - papi.z);
    let da = ob - q.ang; da = Math.atan2(Math.sin(da), Math.cos(da)); q.ang += Math.max(-1.8 * dt, Math.min(1.8 * dt, da));
    x = tr.x + Math.sin(q.ang) * (tr.r + 0.5); z = tr.z + Math.cos(q.ang) * (tr.r + 0.5); y = 1.5;
  } else { [x, z] = q.cespuglio; y = 0.55 + 0.35 * q.cespuglio[2]; }
  const k = Math.min(1, dt * 6);
  io.x += (x - io.x) * k; io.z += (z - io.z) * k; q.y += (y - q.y) * k;
  io.vel = 0; io.alto = 0; io.recupera = io.fiato < 1;
  io.fiato = Math.min(1, io.fiato + dt / 10); if (io.fiato > 0.35) io.sfinito = false;
  io.dondolo += dt * 1.6;
  camera.position.set(io.x, suoloIo(io.x, io.z) + q.y + Math.sin(io.dondolo) * 0.015, io.z);
  camera.rotation.set(io.pitch, io.yaw, 0, 'YXZ');
  NASC.fuori = l > 0.5 ? NASC.fuori + dt : 0;
  if (NASC.fuori > 0.25) esciNascosto();
}
// t'ha perso: viene a vedere lì intorno, annusa una volta e lascia perdere: in tutto una decina di secondi (Leo, 27/12)
const CERCA_MAX = 9;
function cercaPapi() {
  calmaPapi();
  papi.stato = 'cerca'; papi.tStato = 0; papi.andatura = ''; papi.tronco = null; papi.giri = 0; papi.sosta = 0.6; papi.rabbia = 0; papi.fissato = false;
  papi.meta = null; papi.verso0 = Math.atan2(papi.x - io.x, papi.z - io.z); fermoPapi();
}
function aggiornaCerca(dt, t, d) {
  papi.tStato += dt;
  if (!io.dentro) {   // sei uscito mentre era ancora lì
    if (papi.vede = papiVede()) caricaPapi(t); else { papi.stato = 'nascosto'; papi.tStato = 0; papi.attesa = 1; papi.sbirciato = true; papi.tCieco = 0; papi.mira = [io.x, io.z]; }
    return;
  }
  if (papi.tStato > CERCA_MAX) { papi.beffato = true; fuggePapi(true); return; }
  if (papi.sosta > 0) {
    papi.sosta -= dt; fermoPapi(); papi.rot += Math.sin(papi.tStato * 2.1) * dt * 1.1;   // si guarda intorno
    if (papi.sosta <= 0) {
      if (papi.giri++ >= 1) { papi.beffato = true; fuggePapi(true); return; }
      const a = papi.verso0 + (Math.random() - 0.5) * 0.4, r = 5.5 + Math.random() * 2;
      papi.meta = [io.x + Math.sin(a) * r, io.z + Math.cos(a) * r]; papi.tPasso = 0;
    }
  } else {
    andaturaPapi('cammina'); papi.tPasso += dt;
    if (versoMeta(dt, d > 20 ? 4 : 2.4, papi.meta) || papi.tPasso > (d > 20 ? 14 : 5)) { papi.sosta = 1.4 + Math.random() * 1.2; if (d < 15) versoPapi('espiro', 4, 0.8 + Math.random() * 0.2); }
    passoPapi(2.4, 0.9);
  }
  disegna(papi);
}

/* ── i feticci (feticci.js) ── */
let FETICCI = null;
const fumoInGiro = () => !!FETICCI?.fumo && FETICCI.fumo.t >= 0;

/* ── la torcia addosso al Papi di fumo (Leo, 29/12): urla, si sfalda in un vortice che ti viene addosso,
   e per un minuto vedi come in fondo a un tunnel ── */
const GRIDA = { t: -1 };
const TUNNEL = { resta: 0, dura: 60, k: 0, battito: 0, vista: $('tunnel') };
// il fascio della torcia lo prende?
function fumoIlluminato() {
  const F = FETICCI?.fumo;
  if (!F || F.t < 2.2 || F.t > F.U.via.value + 0.6 || !io.torcia || io.batteria <= 0 || papi.stato !== 'assente' || alSicuro()) return false;
  const y = quota(F.position.x, F.position.z) + 3, d = Math.hypot(F.position.x - camera.position.x, F.position.z - camera.position.z);
  if (d > 30) return false;
  camera.getWorldDirection(_v2t); _v.set(F.position.x, y, F.position.z).sub(camera.position).normalize();
  return _v.dot(_v2t) > Math.cos(torcia.angle * 0.8) && lineaLibera(F.position.x, y, F.position.z);
}
const _v2t = new THREE.Vector3();
function fumoUrla() {
  const F = FETICCI.fumo, p = F.position;
  F.urla(); GRIDA.t = 0;
  // Papi non c'è: il suo posto serve solo al grido, che viene da lì e ti corre incontro
  posa(papi, p.x, p.z, 0); disegna(papi); Object.assign(papi, { andatura: '', nervoso: 0, buio: false, stato: 'grida', vel: 0, gelo: 0 }); papi.g.visible = false; GRIDA.da = [p.x, p.z];
  if (papiGrida && buf['papi-urlo']) { if (papiGrida.isPlaying) papiGrida.stop(); papiGrida.setBuffer(buf['papi-urlo']); papiGrida.setPlaybackRate(1.18); papiGrida.setVolume(2.2 * mixG('jumpscare')); papiGrida.play(); }
  suono('frasche', 1, 0.6, 'jumpscare');
}
function aggiornaGrida(dt) {
  if (fase === 'gioco') {
    if (GRIDA.t < 0 && fumoIlluminato()) fumoUrla();
    TUNNEL.resta = Math.max(0, TUNNEL.resta - dt);
  } else if (fase !== 'pausa' && GRIDA.t >= 0) { GRIDA.t = -1; GRIDA.preso = false; if (papi.stato === 'grida') papi.stato = 'assente'; }
  if (GRIDA.t >= 0 && fase === 'gioco') {
    const T = GRIDA.t += dt;
    if (papi.stato === 'grida') { const k = Math.pow(Math.min(1, T / URLO), 2); papi.x = GRIDA.da[0] + (io.x - GRIDA.da[0]) * k; papi.z = GRIDA.da[1] + (io.z - GRIDA.da[1]) * k; disegna(papi); papi.g.visible = false; }
    if (T > URLO * 0.88 && !GRIDA.preso) { GRIDA.preso = true; TUNNEL.resta = TUNNEL.dura; suono('espiro', 1, 0.8, 'jumpscare'); }
    if (T > URLO + 0.4) { GRIDA.t = -1; GRIDA.preso = false; if (papi.stato === 'grida') { viaPapi(true); papi.stato = 'assente'; finitoSpavento(tGioco); } }
  }
  // il tunnel: si chiude in fretta, pulsa col cuore, si riapre piano negli ultimi secondi
  const ob = fase === 'gioco' || fase === 'pausa' ? Math.min(1, TUNNEL.resta / 9) : 0;
  TUNNEL.k += (ob - TUNNEL.k) * Math.min(1, dt * (ob > TUNNEL.k ? 5 : 2));
  if (TUNNEL.k < 0.004) { if (TUNNEL.vista.style.opacity !== '0') TUNNEL.vista.style.opacity = '0'; return; }
  if (fase === 'gioco') TUNNEL.battito = (TUNNEL.battito + dt * 1.25) % 1;
  const b = Math.exp(-TUNNEL.battito * 6) + 0.6 * Math.exp(-Math.abs(TUNNEL.battito - 0.28) * 14);
  TUNNEL.vista.style.opacity = Math.min(1, TUNNEL.k * 1.4).toFixed(3);
  TUNNEL.vista.style.setProperty('--buco', (64 - 30 * TUNNEL.k - 2.4 * b * TUNNEL.k).toFixed(2) + 'vmin');
}
function postoFeticcio(dmin, dmax, apertura) {
  const av = avanti(), base = Math.atan2(av.x, av.z);
  for (let k = 0; k < 10; k++) {
    const a = base + (Math.random() - 0.5) * 2 * apertura, d = dmin + Math.random() * (dmax - dmin), x = io.x + Math.sin(a) * d, z = io.z + Math.cos(a) * d;
    if (postoLibero(x, z) && lineaLibera(x, quota(x, z) + 3.6, z) && lineaLibera(x, quota(x, z) + 2, z)) return { x, z, io };
  }
  return null;
}

/* ════════ I FIGLI DI PAPI: CARO E BIMBA ════════
   (Leo, 16/12) Non si incontrano più per caso: sono tappe della progressione, e ci si combatte con la roncola.
   - Dal 3° foglio (quando Guerrino t'ha dato la roncola), prima o poi ti si presenta Caro: ti viene incontro
     ballando, ti gira intorno e ti si butta addosso col windmill. Prima di buttarsi s'inchioda un attimo (spostati
     di lato: la direzione la sceglie lì), dopo resta intontito (lì lo meni). Ferito, ogni tanto scappa di corsa
     e poi torna (non si teletrasporta, come il padre). Quattro colpi e crolla.
   - Al 7° foglio, entro due minuti, Bimba si palesa davanti a te e ti viene addosso a calci. Resta appena fuori dalla
     portata della roncola, saltella (è il preavviso: fai un passo indietro) e ti salta addosso col calcio; mentre
     calcia incassa senza fermarsi. Dopo due o tre calci si ferma a riprendere fiato: lì la meni.
     Sei colpi e crolla.
   - Durante lo scontro Papi non si avvicina (se c'è, se ne va). Se ti prendono vai giù e ti risvegli con meno
     batteria; lo scontro continua. Alla Fonticella non vengono: t'aspettano fuori.
   I modelli di Leo (modelli/caro.glb, bimba.glb) sono alleggeriti, con le texture di Leo. Caro è alto 1,40 m, Bimba 2 m.
   Caro non ha animazioni d'attacco: il windmill è la sua mossa di ballo; barcollare e crollare li faccio a mano. */
const POSE_CARO = creaPoseCaro(THREE);
const caro = { testa: {}, nome: 'Caro', g: new THREE.Group(), x: 0, z: 0, y: 0, rot: 0, vel: 0, tinta: 0x77716a, altezza: 1.4, scala: 1, stato: 'assente', prossimo: 0, ballo: 0, VITA: 1, vita: 1, morto: false, botta: 0, giu: 0, peso: 1 };
const bimba = { nome: 'Bimba', g: new THREE.Group(), x: 0, z: 0, y: 0, rot: 0, vel: 0, tinta: 0x77716a, altezza: 2.0, scala: 1, stato: 'assente', arriva: 0, VITA: 3, vita: 3, morto: false, botta: 0, giu: 0, peso: 0.55 };
const SCONTRO = { chi: null };
const CALCI = ['calcioVolante', 'calcioAlto', 'calcioLato', 'calcio'];
const COLPO_CALCIO = { calcioVolante: 0.32, calcioAlto: 0.4, calcioLato: 0.42, calcio: 0.4 };   // quando il piede arriva
function creaFiglio(p, modello) {
  const bb = new THREE.Box3().setFromObject(modello.scene);
  p.scala = p.altezza / Math.max(0.5, bb.max.y - bb.min.y);
  preparaPersonaggio(p, modello);
  p.g.visible = false;
  if (p === bimba) bimba.sedere = quotaSedere(p) - 0.08;
}
// barcolla quando lo colpisci; p.y = quanto sta sopra il terreno (Caro sull'albero, in volo)
function disegnaF(p) { p.g.position.set(p.x, suoloIo(p.x, p.z) + p.y, p.z); p.g.rotation.set(-p.botta * 0.35, p.rot, p.barcolla || 0, 'YXZ'); }
function viaFiglio(p, t, pausa) {
  p.g.visible = false; p.stato = 'assente'; p.giu = p.botta = 0; p.y = 0; p.posa = null; p.barcolla = 0;
  if (p === bimba) { if (RAMO.mesh) RAMO.mesh.visible = false; zittaCanto(p, 0); }
  if (p.rag) { p.rag = null; p.mixer.stopAllAction(); p.corrente = null; p.nomeAz = ''; }   // il mixer rimette lo scheletro com'era
  if (p === caro) p.prossimo = t + pausa * (0.7 + Math.random() * 0.6);
  if (SCONTRO.chi === p) SCONTRO.chi = null;
}
// muove un figlio nella direzione (dx, dz) schivando i tronchi
function muoviF(p, dx, dz, dt, v) {
  const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
  tronchiVicini(p.x + dx * 1.2, p.z + dz * 1.2, 1.4, tr => {
    const ox = p.x + dx * 1.2 - tr.x, oz = p.z + dz * 1.2 - tr.z, od = Math.hypot(ox, oz) || 1;
    if (od < tr.r + 0.6) { dx += ox / od * 0.9; dz += oz / od * 0.9; }
  });
  const l2 = Math.hypot(dx, dz) || 1;
  p.x = Math.max(-LIMITE, Math.min(LIMITE, p.x + dx / l2 * v * dt)); p.z = Math.max(-LIMITE, Math.min(LIMITE, p.z + dz / l2 * v * dt));
  p.vel = v;
  return Math.atan2(dx, dz);
}
// al sicuro non entrano: se il passo li porta dentro, restano dove sono
function muoviFuori(p, dx, dz, dt, v) {
  const x = p.x, z = p.z, r = muoviF(p, dx, dz, dt, v);
  if (alSicuro(p.x, p.z)) { p.x = x; p.z = z; p.vel = 0; }
  return r;
}
// si gira verso di te ma non più svelto di vmax radianti al secondo (Bimba: girandole intorno le arrivi alle spalle)
function giraMax(p, target, dt, vmax) {
  let d = target - p.rot; d = Math.atan2(Math.sin(d), Math.cos(d));
  p.rot += Math.max(-vmax * dt, Math.min(vmax * dt, d));
}
const figliInGioco = () => (storia === 'solo' || storia === 'caccia') && fase === 'gioco';
function passa(p, s, t) { p.stato = s; p.tS = t; }

// lo scontro comincia: Papi se ne va (di corsa se lo vedi) e finché dura non torna
function iniziaScontro(p, t) {
  SCONTRO.chi = p; p.vita = p.VITA; p.presentato = false;
  if (papi.stato !== 'assente') { if (papi.vis > 0) fuggePapi(); else sparisce(t, 30); }
}
function nasceFiglio(p, q, t) {
  if (p.rag) viaFiglio(p, t, 0);
  gore().pulisciCorpo(p.g);   // pronto prima della botta: niente scatto sul primo colpo
  p.x = q.x; p.z = q.z; p.y = 0; p.rot = guardaVerso(io.x, io.z, p); p.botta = p.giu = 0; p.posa = null;
  p.g.visible = true; disegnaF(p); iniziaScontro(p, t);
}
// un posto davanti a te ma dietro un tronco: da lì esce allo scoperto
function postoDavanti(dmin, dmax) {
  const av = avanti(), base = Math.atan2(av.x, av.z);
  for (let k = 0; k < 60; k++) {
    const a = base + (Math.random() - 0.5) * (k < 30 ? 1.2 : 2.6), d = dmin + Math.random() * (dmax - dmin);
    const x = io.x + Math.sin(a) * d, z = io.z + Math.cos(a) * d;
    if (Math.abs(x) > LIMITE - 3 || Math.abs(z) > LIMITE - 3 || alSicuro(x, z) || distFosso(x, z) < 2 || vicinoCasa(x, z)) continue;
    if (coperto(x, z)) return { x, z };
  }
  return null;
}
// la roncola lo prende (Bimba da tutti i lati, Leo 22/12: solo alle spalle era ingiocabile)
function feriscoFiglio(p, t) {
  const d = Math.hypot(io.x - p.x, io.z - p.z) || 1;
  if (p === bimba && (p.stato === 'ramo' || p.stato === 'guarda' || p.stato === 'scende' || p.stato === 'stordita')) return null;   // sul ramo non ci arrivi; stordita la lasci stare
  p.vita--; p.botta = 1;
  sanguina(p, d, p.vita <= 0 ? 1 : 0.5);
  const cosa = p.vita <= 0 ? 'morte' : 'carne'; suonaBotta(cosa);
  if (p.vita <= 0) crollaF(p, t); else if (p === bimba) stordisci(p, t);
  return cosa;
}
function crollaF(p, t) {
  passa(p, 'crolla', t); p.morto = true; SCONTRO.chi = null; p.posa = null;
  // la botta lo butta via da te: lo scheletro va per conto suo (ragdoll)
  const d = Math.hypot(p.x - io.x, p.z - io.z) || 1;
  // e di lato, dalla parte dove va la lama (da destra a sinistra)
  const nx = (p.x - io.x) / d, nz = (p.z - io.z) / d;
  ragdoll(p, new THREE.Vector3((nx * 3.8 + nz * 2.6) * p.peso, 2.4 * p.peso, (nz * 3.8 - nx * 2.6) * p.peso));
  suono('colpo', 0.8, 0.6, 'papiVersi');
  papi.prossimo = Math.max(papi.prossimo, t + (VELOCE ? 10 : 40));
  setTimeout(() => { if (p.rag) gore().pozza(p.rag.punti.Spine2.p.x, p.rag.punti.Spine2.p.z, 0.85 + 0.25 * (1 - p.peso)); }, 1200);
  checkpoint();
}
// per terra: resta lì finché non te ne vai
function aggiornaCrollo(p, dt, t) {
  if (t - p.tS > 20 && Math.hypot(io.x - p.x, io.z - p.z) > 30 && !inVista(p.x, p.z)) viaFiglio(p, t, 0);
}
// voce dei figli: un audio posizionale ciascuno, fatto la prima volta che serve
function versoFiglio(p, nome, vol = 1, rate = 1) {
  if (!buf[nome] || !ascolto) return;
  if (!p.voce) { p.voce = new THREE.PositionalAudio(ascolto); p.voce.setRefDistance(9); p.voce.setRolloffFactor(0.8); p.voce.position.set(0, p.altezza * 0.85, 0); p.g.add(p.voce); }
  if (p.voce.isPlaying) p.voce.stop();
  p.voce.setBuffer(buf[nome]); p.voce.setVolume(vol * mixG({ ruggito: 'ruggito', rantolo: 'versi' }[nome] || 'papiVersi')); p.voce.setPlaybackRate(rate); p.voce.play();
}
function passoFiglio(p, vol, rate) {
  if (!ascolto) return;
  if (!p.passiA) { p.passiA = new THREE.PositionalAudio(ascolto); p.passiA.setRefDistance(8); p.passiA.setRolloffFactor(0.8); p.passiA.position.set(0, 0.2, 0); p.g.add(p.passiA); }
  const b = buf['sc' + (1 + (Math.random() * 5 | 0))]; if (!b) return;
  if (p.passiA.isPlaying) p.passiA.stop();
  p.passiA.setBuffer(b); p.passiA.setPlaybackRate(rate * (0.95 + Math.random() * 0.1)); p.passiA.setVolume(vol * mixG('papiPassi')); p.passiA.play();
}

/* ── CARO (Leo, 16/12): a volte ti aspetta aggrappato a un albero e ti salta davanti (non addosso);
   ti balla davanti coi balletti suoi, poi prova a prenderti. Una roncolata e va giù come un sacco ── */
// un tronco grosso a 13-22 m, di preferenza dalla parte dove vai, che adesso non vedi
// davanti = per la pagina di prova: un tronco che vedi, a 10-16 m, così lo vedi lassù
function alberoPerCaro(davanti = false) {
  const av = avanti(), base = Math.atan2(av.x, av.z);
  let best = null, bv = -Infinity;
  tronchiVicini(io.x, io.z, 22, tr => {
    // niente abeti (tipo 2): coi rami fin da un metro e mezzo, lassù non lo vedresti
    if (tr.basso || tr.r < 0.18 || tr.tipo === 2 || !tr.mesh) return;
    const dx = tr.x - io.x, dz = tr.z - io.z, d = Math.hypot(dx, dz);
    if (davanti ? (d < 10 || d > 16 || !inVista(tr.x, tr.z, 3.4)) : (d < 13 || d > 22 || inVista(tr.x, tr.z, 3.4))) return;
    if (alSicuro(tr.x, tr.z) || vicinoCasa(tr.x, tr.z)) return;
    let da = Math.atan2(dx, dz) - base; da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
    const v = -da + tr.r + Math.random() * 0.6 + (tr.tipo === 1 ? 0.5 : 0);   // meglio il faggio: tronco nudo fino in alto
    if (v > bv) { bv = v; best = tr; }
  });
  return best;
}
function nasceSullAlbero(tr, t) {
  const p = caro, dx = io.x - tr.x, dz = io.z - tr.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
  // (Leo, 22/12) come un koala: abbracciato al tronco con braccia e gambe larghe, sul fianco del tronco rispetto
  // a te (lo vedi di profilo) e con la testa girata a guardarti. Tre metri buoni d'altezza
  const lato = Math.random() < 0.5 ? 1 : -1, lx = -uz * 0.85 * lato + ux * 0.5, lz = ux * 0.85 * lato + uz * 0.5, l = Math.hypot(lx, lz);
  nasceFiglio(p, { x: tr.x + lx / l * (tr.r + 0.24), z: tr.z + lz / l * (tr.r + 0.24) }, t);
  p.albero = tr; p.rot = Math.atan2(-lx, -lz);
  // sotto la chioma: il faggio è nudo fino a sei metri, la latifoglia ha i rami da tre e mezzo
  p.y = Math.max(1.9, Math.min(2.6 + Math.random() * 0.8, tr.tipo === 1 ? 4 : 3.6 * (tr.sy || 1) - 1.5));
  passa(p, 'albero', t); p.posa = 'koala'; p.testa.yaw = p.testa.pitch = 0;
  const a = recita(p, 'girati', false, 0.01); if (a) { a.paused = true; a.time = 0; }
  disegnaF(p);
}
function aggiornaCaro(dt, t) {
  const p = caro; if (!p.mixer) return;
  p.vel = 0; p.botta = Math.max(0, p.botta - dt * 3);
  if (p.stato === 'crolla') { aggiornaCrollo(p, dt, t); return; }
  if (p.stato === 'assente') {
    if (!io.roncola || p.morto || !figliInGioco() || SCONTRO.chi || alSicuro()) return;
    if (!p.prossimo) p.prossimo = t + (VELOCE ? 8 : 30 + Math.random() * 40);
    if (t < p.prossimo) return;
    const tr = Math.random() < 0.6 ? alberoPerCaro() : null;
    if (tr) { nasceSullAlbero(tr, t); return; }
    const q = postoNascosto(16, 24); if (!q) { p.prossimo = t + 3; return; }
    nasceFiglio(p, q, t); avanzaCaro(t);
    return;
  }
  if (!figliInGioco()) return;
  const d = Math.hypot(io.x - p.x, io.z - p.z) || 0.01, verso = guardaVerso(io.x, io.z, p), fuori = alSicuro();
  if (p.stato === 'albero') {
    // aspetta che passi e ti guarda (anche se l'hai visto: resta lì a fissarti); quando sei vicino si stacca e ti piomba davanti
    if (!fuori && d < 6.5) {
      const ux = (p.x - io.x) / d, uz = (p.z - io.z) / d, dove = Math.min(2.6, d - 0.5);
      p.salto = { x0: p.x, z0: p.z, y0: p.y, x1: io.x + ux * dove, z1: io.z + uz * dove };
      passa(p, 'salta', t); p.posa = 'salto';
    } else if (d > 45 && !inVista(p.x, p.z, p.y)) viaFiglio(p, t, 25);
  } else if (p.stato === 'salta') {
    // (Leo, 22/12) un salto vero: si raccoglie, spinge sul tronco, vola girandosi verso di te, atterra accovacciato
    const k = t - p.tS, S = p.salto, w = voloCaro(k, S.y0);
    p.x = S.x0 + (S.x1 - S.x0) * w.f; p.z = S.z0 + (S.z1 - S.z0) * w.f; p.y = w.y;
    if (k > SALTO.carica && !p.spinto) { p.spinto = true; suono('frasche', 0.8, 1.2, 'papiVersi'); if (p.albero) scuoti(p.albero, 1); }
    if (k > SALTO.stacco) giraVerso(verso, dt, 9, p);
    if (k >= SALTO.atterra && !p.atterrato) {
      p.atterrato = true; suono('giuS', 0.9, 0.85, 'salto');
      const a = recita(p, 'balla2', false, 0.6); if (a) { a.paused = false; a.timeScale = 1; }
    }
    if (k >= SALTO.su) { p.spinto = p.atterrato = false; p.posa = null; ballaCaro(t, 'balla2'); }
  } else if (p.stato === 'avanza') {
    // ti viene incontro ballando, piano
    giraVerso(muoviFuori(p, io.x - p.x, io.z - p.z, dt, 1.6), dt, 4, p);
    if (d < 8 && !fuori) ballaCaro(t);
  } else if (p.stato === 'balla') {
    // (Leo, 22/12) da lontano balla 2 e balla 3, il suo idle, e ti aspetta; se ti avvicini scappa
    giraVerso(verso, dt, 5, p);
    if (d > 9) muoviFuori(p, io.x - p.x, io.z - p.z, dt, Math.min(3.6, 0.9 + (d - 9) * 0.8));
    if (d < CARO_FUGA && !fuori && t - p.tS > 1.2) scappaCaro(t);
    else if (t > p.fine) ballaCaro(t, p.nomeAz === 'balla2' ? 'balla3' : 'balla2');
  } else if (p.stato === 'scappa') {
    // corre via guardandosi indietro (guardaDietro), un po' più svelto di te; ma dura poco, poi si ferma a sfotterti
    const dx = p.x - io.x, dz = p.z - io.z, l = Math.hypot(dx, dz) || 1, s = Math.sin(t * 0.9 + p.zig) * 0.5;   // non dritto: un po' a zig zag
    giraVerso(muoviFuori(p, dx / l - dz / l * s, dz / l + dx / l * s, dt, CARO_CORSA), dt, 7, p);
    if (t > p.fine) ballaCaro(t, 'balla1');
  } else if (p.stato === 'beffa') {
    // balla 1: ti prende in giro e ti aspetta. È il momento per menarlo (fra CARO_TROPPO e la portata della roncola, 2,1 m);
    // se gli vai troppo sotto parte il windmill per attaccarti
    giraVerso(verso, dt, 5, p);
    if (d < CARO_TROPPO && !fuori && t - p.tS > 0.3) {
      // s'abbassa nella posa d'inizio del windmill (dissolvenza lunga, così scende e non scatta) e resta lì un attimo
      passa(p, 'mira', t); p.posa = null;
      const a = recita(p, 'windmill', false, 0.4); if (a) { a.paused = true; a.time = 0.02; }
      versoFiglio(p, 'rantolo');
    } else if (t > p.fine) { if (d < CARO_FUGA && !fuori) scappaCaro(t); else ballaCaro(t, 'balla2'); }
  } else if (p.stato === 'mira') {
    giraVerso(verso, dt, 6, p);
    if (t - p.tS > 0.65) {
      passa(p, 'presa', t); p.colpito = false;
      const a = recita(p, 'windmill', false, 0.1); if (a) { a.paused = false; a.timeScale = 0; }
      suono('frasche', 0.5, 1.7, 'papiVersi');   // non dalla sua voce: troncherebbe il rantolo
    }
  } else if (p.stato === 'presa') {
    // il windmill sul posto: le gambe che girano ti prendono se gli stai sotto
    // (Leo, 22/12: "fa uno scattino") parte piano e prende velocità, e smette solo a fine giro, dove è di nuovo raccolto
    const k = t - p.tS, a = p.corrente;
    if (a) a.timeScale = 1.2 * liscia(k / 0.35);
    if (!p.colpito && d < CARO_GAMBE && fase === 'gioco' && k > 0.2) { p.colpito = true; ferisci(t, p); if (fase !== 'gioco') return; }   // un windmill = un colpo solo
    if (k > 1.5 && (!a || a.time % a.getClip().duration < 0.06 || k > 2.6)) { const a = recita(p, 'balla1', false, 0.7); if (a) { a.paused = false; a.timeScale = 1; } passa(p, 'beffa', t); p.fine = t + 2.5 + Math.random(); }
  }
  if (p.stato !== 'assente') disegnaF(p);
}
const CARO_FUGA = 6;      // più vicino di così: scappa
const CARO_CORSA = 5.6;   // m/s, tu corri a 5,1
const CARO_TROPPO = 1.4;  // più vicino di così: windmill
const CARO_GAMBE = 1.5;   // le gambe del windmill arrivano fin qui
function avanzaCaro(t) {
  const p = caro; passa(p, 'avanza', t); p.posa = null;
  const a = recita(p, Math.random() < 0.5 ? 'balla2' : 'balla3', false, 0.3); if (a) a.paused = false;
}
function scappaCaro(t) {
  const p = caro; passa(p, 'scappa', t); p.posa = null; p.zig = Math.random() * 6.28;
  p.fine = t + 2.2 + Math.random() * 1.2;
  const a = recita(p, 'guardaDietro', false, 0.35); if (a) a.paused = false;
}
// balla2 e balla3 = idle, da lontano; balla1 = ti prende in giro, dopo che è scappato
function ballaCaro(t, nome = 'balla2') {
  const p = caro; passa(p, nome === 'balla1' ? 'beffa' : 'balla', t); p.posa = null;
  p.fine = t + (nome === 'balla1' ? 2.6 + Math.random() * 1.2 : 4 + Math.random() * 2.5);
  const a = recita(p, nome, false, p.nomeAz === 'windmill' ? 0.7 : 0.8); if (a) { a.paused = false; a.timeScale = 1; }
}

/* ── BIMBA (Leo, 16/12, rifatta il 22/12): dopo la 7ª Polaroid la trovi seduta su un ramo che canticchia (la senti
   da lontano). Se la guardi e basta non fa niente: appena la illumini con la torcia scende col calcio volante e ti
   atterra davanti, ruggisce e si comincia. In lotta saltella e ti gira intorno, ogni tanto ti punta e prova calcio
   alto o calcio. Si colpisce da tutti i lati (Leo, 22/12: solo alle spalle era ingiocabile); colpita resta
   stordita e arretra. A riposo (tu alla Fonticella) sta Ferma e ogni tanto fa
   la piroetta (Ti segue) o il saltello (Minaccia). Nerf (Leo, 22/12): il calcio prende solo da vicino ── */
const BIMBA = {
  giro: 1.6,            // rad/s: correndole intorno da vicino (5,1 m/s a 2,5 m = 2 rad/s) le arrivi dietro
  giraDist: 2.9,        // a che distanza ti gira intorno saltellando
  saltella: 2.4,        // m/s
  calcioDa: 2.3,        // comincia il calcio solo da qui (prima 3,3 m)
  slancio: 1.6,         // m/s di slancio prima del colpo (prima 3,2)
  colpo: 1.5,           // il piede ti prende entro 1,5 m e solo se sei davanti a lei (prima 1,9 m + lo slancio)
  pausa: [1.6, 2.6],    // secondi tra un calcio e l'altro (prima 0,5-1)
  stordita: 1.8,        // secondi stordita dopo una roncolata (prima si girava di scatto e calciava)
  arretra: 1.5,         // metri che arretra per la botta
  ramoY: 3.3,           // altezza del ramo
  torcia: 30,           // fin dove la torcia la "prende"
  attesa: 1.1           // secondi tra la torcia e il salto: intanto gira la testa a guardarti
};
const BIMBA_GIRO = BIMBA.giro;
// passaggi morbidi (Leo, 22/12): la clip dopo parte in dissolvenza un po' prima che finisca quella da una volta sola
function quasiFinita(p, anticipo = 0.3) { const a = p.corrente; return !a || (a.loop === THREE.LoopOnce && a.time >= a.getClip().duration - anticipo * Math.abs(a.timeScale || 1)); }
const CALCI_BIMBA = ['calcioAlto', 'calcio'];
// il ramo dove sta seduta: uno solo, attaccato al tronco dalla tua parte
const RAMO = { mesh: null };
function mettiRamo(tr, dx, dz) {
  if (!RAMO.mesh) {
    const g = new THREE.CylinderGeometry(0.07, 0.13, 1.5, 6); g.rotateX(Math.PI / 2); g.translate(0, 0, 0.75);
    RAMO.mesh = new THREE.Mesh(g, ps1(new THREE.MeshLambertMaterial({ map: TEX.corteccia || null, color: 0x9a9088 })));
    scena.add(RAMO.mesh);
  }
  RAMO.mesh.position.set(tr.x + dx * tr.r * 0.7, suoloIo(tr.x, tr.z) + BIMBA.ramoY - 0.12, tr.z + dz * tr.r * 0.7);
  RAMO.mesh.rotation.set(-0.12, Math.atan2(dx, dz), 0, 'YXZ');
  RAMO.mesh.visible = true;
}
// quanto sta in alto il bacino nella posa da seduta, coi piedi a terra: serve per metterla sul ramo
function quotaSedere(p) {
  const a = p.az.seduta, h = ossa(p).Hips; if (!a || !h) return 0.85;
  p.mixer.stopAllAction(); a.reset().play(); p.mixer.update(0);
  p.g.position.set(0, 0, 0); p.g.rotation.set(0, 0, 0); p.g.updateMatrixWorld(true);
  const y = h.getWorldPosition(_va).y; a.stop(); p.corrente = null; p.nomeAz = '';
  return y;
}
// il canto: un audio posizionale in loop, si sente da lontano
function cantaBimba(p) {
  if (!buf['canto-bimba'] || !ascolto) return;
  if (!p.canto) { p.canto = new THREE.PositionalAudio(ascolto); p.canto.setRefDistance(6); p.canto.setRolloffFactor(0.9); p.canto.setLoop(true); p.canto.position.set(0, 1.5, 0); p.g.add(p.canto); }
  if (p.canto.isPlaying) return;
  p.canto.setBuffer(buf['canto-bimba']); p.canto.setVolume(mixG('canto')); p.canto.play();
}
function zittaCanto(p, dopo = 0.3) {
  const c = p.canto; if (!c || !c.isPlaying) return;
  if (!dopo) { c.stop(); return; }
  const g = c.gain.gain, ct = c.context.currentTime; g.setValueAtTime(g.value, ct); g.linearRampToValueAtTime(0, ct + dopo);
  setTimeout(() => { if (c.isPlaying) c.stop(); c.setVolume(mixG('canto')); }, dopo * 1000 + 60);
}
// un tronco a 18-28 m dove sederla, che adesso non vedi
function alberoPerBimba() {
  let best = null, bv = -Infinity;
  tronchiVicini(io.x, io.z, 28, tr => {
    if (tr.basso || tr.r < 0.2) return;
    const d = Math.hypot(tr.x - io.x, tr.z - io.z);
    if (d < 18 || d > 28 || alSicuro(tr.x, tr.z) || vicinoCasa(tr.x, tr.z) || distFosso(tr.x, tr.z) < 3 || inVista(tr.x, tr.z, 3.4)) return;
    const v = tr.r + Math.random();
    if (v > bv) { bv = v; best = tr; }
  });
  return best;
}
function sulRamo(p, tr, t) {
  const dx = io.x - tr.x, dz = io.z - tr.z, d = Math.hypot(dx, dz) || 1;
  mettiRamo(tr, dx / d, dz / d);
  nasceFiglio(p, { x: tr.x + dx / d * (tr.r + 0.55), z: tr.z + dz / d * (tr.r + 0.55) }, t);
  p.albero = tr; p.y = BIMBA.ramoY - (p.sedere || 0.85);
  p.rot = Math.atan2(dx, dz) + Math.PI / 2;   // di lato sul ramo (Leo, 22/12), le gambe giù di fianco
  passa(p, 'ramo', t); p.ruggiti = 0; p.barcolla = 0;
  recita(p, 'seduta', false, 0.01); cantaBimba(p);
  disegnaF(p);
}
// la torcia la prende: accesa, lei dentro il cono, a tiro e senza niente in mezzo
const _vt = new THREE.Vector3(), _vc2 = new THREE.Vector3();
function illuminata(p) {
  if (!io.torcia || torcia.intensity < 1) return false;
  const y = suoloIo(p.x, p.z) + p.y + 1.1;
  camera.getWorldPosition(_vt); camera.getWorldDirection(_vc2);
  const dx = p.x - _vt.x, dy = y - _vt.y, dz = p.z - _vt.z, d = Math.hypot(dx, dy, dz);
  if (d > BIMBA.torcia || (dx * _vc2.x + dy * _vc2.y + dz * _vc2.z) / d < Math.cos(0.4)) return false;
  return lineaLibera(p.x, y, p.z);
}
// per la demo: solo Bimba sul ramo qui vicino, con la roncola in mano e nient'altro intorno
function provaBimba(t) {
  PROVA.scena = 'bimba';
  if (storia !== 'solo' && storia !== 'caccia') { storia = 'caccia'; tStoria = 0; }
  viaPapi(true); papi.stato = 'assente'; papi.prossimo = t + 1e6;
  if (caro.mixer) viaFiglio(caro, t, 0);
  if (!io.roncola) dammiRoncola();
  io.fogli = Math.max(7, io.fogli); io.batteria = 1; io.torcia = true;
  viaFiglio(bimba, t, 0); bimba.morto = false; bimba.vita = bimba.VITA; bimba.arriva = t + 0.2;
}
function aggiornaBimba(dt, t) {
  const p = bimba; if (!p.mixer) return;
  p.vel = 0; p.botta = Math.max(0, p.botta - dt * (p.stato === 'stordita' ? 0.4 : 3));
  if (p.stato === 'crolla') { aggiornaCrollo(p, dt, t); return; }
  if (p.stato === 'assente') {
    if (p.morto || !p.arriva || t < p.arriva || !figliInGioco() || SCONTRO.chi || alSicuro()) return;
    const tr = alberoPerBimba(); if (!tr) { p.arriva = t + 2; return; }
    sulRamo(p, tr, t);
    return;
  }
  if (!figliInGioco()) return;
  const d = Math.hypot(io.x - p.x, io.z - p.z) || 0.01, verso = guardaVerso(io.x, io.z, p), fuori = alSicuro();
  const davanti = (Math.sin(p.rot) * (io.x - p.x) + Math.cos(p.rot) * (io.z - p.z)) / d;   // 1 = ti ha in faccia
  p.barcolla = 0;
  if (p.stato === 'ramo') {
    // canticchia seduta e aspetta: guardarla non basta, la deve prendere la torcia (a telefono morto, se le passi sotto)
    cantaBimba(p);
    if (!fuori && (illuminata(p) || (io.morto && d < 6))) { passa(p, 'guarda', t); p.posa = 'guarda'; }
    else if (d > 60 && !inVista(p.x, p.z, p.y + 1)) { viaFiglio(p, t, 0); p.arriva = t + 3; }   // sei andato via: ti aspetta su un altro albero
  } else if (p.stato === 'guarda') {
    // la torcia l'ha presa: smette di cantare, gira la testa verso di te e dopo un secondo salta
    if (t - p.tS > 0.15) zittaCanto(p, 0.4);
    if (t - p.tS > BIMBA.attesa) {
      const ux = (p.x - io.x) / d, uz = (p.z - io.z) / d, dove = Math.min(3.2, d - 0.8);
      p.salto = { x0: p.x, z0: p.z, y0: p.y, x1: io.x + ux * dove, z1: io.z + uz * dove };
      passa(p, 'scende', t); p.posa = null; recita(p, 'calcioVolante', true, 0.3);
      suono('frasche', 0.8, 1.3, 'papiVersi'); if (p.albero) scuoti(p.albero, 0.7);
    }
  } else if (p.stato === 'scende') {
    // il calcio volante giù dal ramo, ad arco, fino a tre metri davanti a te
    const k = Math.min(1, (t - p.tS) / 0.85), S = p.salto;
    p.x = S.x0 + (S.x1 - S.x0) * k; p.z = S.z0 + (S.z1 - S.z0) * k;
    p.y = S.y0 * (1 - k) * (1 - k) + Math.sin(k * Math.PI) * 0.6 * (1 - k);
    giraMax(p, verso, dt, 5);   // dal ramo era girata di lato: si gira verso di te mentre cade
    if (k >= 1 && !p.atterrata) { p.atterrata = true; p.y = 0; suono('giuS', 0.9, 0.75, 'salto'); }
    if (k >= 1 && quasiFinita(p)) { p.atterrata = false; ruggisce(p, t); }
  } else if (p.stato === 'ruggito') {
    // ferma, petto aperto, non si gira: è la finestra per girarle dietro
    if (t - p.tS > RUGGITO_DURA) {
      if (p.ruggiti === 1) { passa(p, 'minaccia', t); recita(p, 'saltoBraccia', true, 0.4); }
      else lottaBimba(p, t);
    }
  } else if (p.stato === 'minaccia') {
    giraMax(p, verso, dt, BIMBA.giro);
    if (quasiFinita(p)) lottaBimba(p, t);
  } else if (p.stato === 'lotta') {
    if (fuori) riposoBimba(p, verso, dt, t);
    else {
      // saltella: ti gira intorno a distanza, poi a tratti ti punta e calcia
      giraMax(p, verso, dt, BIMBA.giro);
      if (p.nomeAz !== 'saltella') recita(p, 'saltella', false, 0.4);
      const ux = (io.x - p.x) / d, uz = (io.z - p.z) / d;
      let mx = -uz * p.lato, mz = ux * p.lato;
      if (d > BIMBA.giraDist + 0.3) { mx = mx * 0.4 + ux; mz = mz * 0.4 + uz; } else if (d < BIMBA.giraDist - 0.4) { mx -= ux * 0.7; mz -= uz * 0.7; }
      if (t > p.prossimoCalcio) { mx = ux; mz = uz; if (d < BIMBA.calcioDa && davanti > 0.8) { calcioBimba(p, t); disegnaF(p); return; } }
      const r = p.rot; muoviFuori(p, mx, mz, dt, BIMBA.saltella); p.rot = r;
      if (Math.random() < dt * 0.25) p.lato = -p.lato;
      if (t > p.prossimoRuggito && t < p.prossimoCalcio - 1) ruggisce(p, t);
    }
  } else if (p.stato === 'calcio') {
    // slancio corto verso di te fino al colpo; se in quel momento sei davanti e vicino, t'ha preso
    const a = p.corrente, nome = p.nomeAz, fr = a ? a.time / a.getClip().duration : 1;
    giraMax(p, verso, dt, BIMBA.giro);
    if (d > 1.1 && fr < COLPO_CALCIO[nome]) { const r = p.rot; muoviFuori(p, io.x - p.x, io.z - p.z, dt, BIMBA.slancio); p.rot = r; }
    if (!p.colpito && fr >= COLPO_CALCIO[nome]) { p.colpito = true; if (d < BIMBA.colpo && davanti > 0.7 && fase === 'gioco') { ferisci(t, p); if (fase !== 'gioco') return; } }
    if (quasiFinita(p)) lottaBimba(p, t);
  } else if (p.stato === 'stordita') {
    // la botta alle spalle: barcolla e arretra (via da te), e per un attimo non si gira
    const k = (t - p.tS) / BIMBA.stordita, v = BIMBA.arretra / BIMBA.stordita * 2 * Math.max(0, 1 - k);
    const r = p.rot; muoviFuori(p, p.spinta.x, p.spinta.z, dt, v); p.rot = r;
    p.barcolla = Math.sin((t - p.tS) * 7) * 0.12 * p.botta;
    if (k >= 1) { p.botta = 0; lottaBimba(p, t); }
  }
  if (p.stato !== 'assente') disegnaF(p);
}
// tu sei al sicuro: lei aspetta fuori, Ferma, e ogni tanto la piroetta (Ti segue) o il saltello (Minaccia)
function riposoBimba(p, verso, dt, t) {
  giraMax(p, verso, dt, 1.2);
  if (p.nomeAz === 'saltella' || (p.nomeAz !== 'fermo' && quasiFinita(p))) recita(p, 'fermo', false, 0.45);
  if (p.nomeAz === 'fermo' && t > (p.prossimoVezzo || 0)) {
    if (p.prossimoVezzo) { if (Math.random() < 0.5) recita(p, 'gironzola', true, 0.45); else recita(p, 'saltoBraccia', true, 0.4); }
    p.prossimoVezzo = t + 4 + Math.random() * 4;
  }
}
function lottaBimba(p, t) {
  passa(p, 'lotta', t); p.posa = null; p.lato = Math.random() < 0.5 ? 1 : -1; p.prossimoVezzo = 0;
  if (!(p.prossimoRuggito > t)) p.prossimoRuggito = t + 12 + Math.random() * 6;
  p.prossimoCalcio = t + BIMBA.pausa[0] + Math.random() * (BIMBA.pausa[1] - BIMBA.pausa[0]);
  recita(p, 'saltella', false, 0.4);
}
function calcioBimba(p, t) {
  passa(p, 'calcio', t); p.colpito = false; p.posa = null;
  p.calcio = (p.calcio + 1 || 0) % CALCI_BIMBA.length; recita(p, CALCI_BIMBA[p.calcio], true, 0.22);
}
function stordisci(p, t) {
  const d = Math.hypot(p.x - io.x, p.z - io.z) || 1;
  p.spinta = { x: (p.x - io.x) / d, z: (p.z - io.z) / d };
  passa(p, 'stordita', t); p.posa = null; p.botta = 1;
  const a = recita(p, 'fermo', false, 0.25); if (a) a.timeScale = 0.35;
  versoFiglio(p, 'ruggito', 0.45, 1.5);
}
const RUGGITO_DURA = 3.0;
function ruggisce(p, t) {
  passa(p, 'ruggito', t); p.posa = 'ruggito'; p.ruggiti++;
  p.prossimoRuggito = t + RUGGITO_DURA + 7 + Math.random() * 5;
  recita(p, 'fermo', false, 0.2);
  setTimeout(() => { if (p.stato === 'ruggito') versoFiglio(p, 'ruggito', 1, 0.97 + Math.random() * 0.06); }, 380);
  if (p.ruggiti === 1) didascalia('Bimba.', 3000);
}

/* ── pose fatte a mano sopra le animazioni (i modelli non hanno clip d'attacco né di ruggito) ── */
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qI = new THREE.Quaternion(), _va = new THREE.Vector3(), _vb = new THREE.Vector3(), _vc = new THREE.Vector3(), _vd = new THREE.Vector3();
const SU = new THREE.Vector3(0, 1, 0);
function ossa(p) {
  if (!p.ossa) { p.ossa = {}; p.corpo.traverse(o => { if (o.isBone) p.ossa[o.name.replace(/^mixamorig:?/, '')] = o; }); }
  return p.ossa;
}
// dà all'osso questa rotazione nel mondo
function quatMondo(o, q) {
  o.parent.getWorldQuaternion(_qb); o.quaternion.copy(_qb.invert().multiply(q)); o.updateMatrixWorld(true);
}
// gira l'osso perché il suo figlio stia nella direzione dir (nel mondo); w = quanto (0-1)
function puntaOsso(o, figlio, dir, w = 1) {
  if (!o || !figlio || w <= 0) return;
  o.getWorldPosition(_va); figlio.getWorldPosition(_vb);
  _vc.subVectors(_vb, _va).normalize(); _vd.copy(dir).normalize();
  _qa.setFromUnitVectors(_vc, _vd); if (w < 1) _qa.slerpQuaternions(_qI, _qa, w);
  o.getWorldQuaternion(_qb); quatMondo(o, _qa.multiply(_qb));
}
// gira l'osso attorno a un asse del mondo
function ruotaOsso(o, asse, ang) {
  if (!o || !ang) return;
  _qa.setFromAxisAngle(asse, ang); o.getWorldQuaternion(_qb); quatMondo(o, _qa.multiply(_qb));
}
const liscia = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
function posaFiglio(p, t, dt = 1 / 60) {
  if (!p.posa) return;
  const O = ossa(p); p.g.updateMatrixWorld(true);
  const F = _vd.set(Math.sin(p.rot), 0, Math.cos(p.rot)).clone(), SX = new THREE.Vector3(F.z, 0, -F.x);   // avanti e la sua sinistra
  // Caro sull'albero e nel salto giù: le pose stanno in animazioni-caro.js (le stesse della pagina di prova)
  if (p.posa === 'koala' || p.posa === 'salto') {
    const A = { F, SX, SU }, occhi = camera.getWorldPosition(new THREE.Vector3());
    if (p.posa === 'koala') POSE_CARO.koala(O, A, t - p.tS, dt, p.testa, occhi);
    else POSE_CARO.salta(O, A, t - p.tS, dt, p.testa, occhi);
    return;
  }
  const dir = (...c) => { const v = new THREE.Vector3(); for (let i = 0; i < c.length; i += 2) v.addScaledVector(c[i], c[i + 1]); return v; };
  if (p.posa === 'albero') {
    // abbracciato al tronco: braccia avanti e un po' in su, gambe che stringono
    puntaOsso(O.LeftArm, O.LeftForeArm, dir(F, 0.8, SX, 0.35, SU, 0.45));
    puntaOsso(O.RightArm, O.RightForeArm, dir(F, 0.8, SX, -0.35, SU, 0.45));
    puntaOsso(O.LeftForeArm, O.LeftHand, dir(F, 0.3, SX, -0.85, SU, 0.2));
    puntaOsso(O.RightForeArm, O.RightHand, dir(F, 0.3, SX, 0.85, SU, 0.2));
    puntaOsso(O.LeftUpLeg, O.LeftLeg, dir(F, 0.75, SX, 0.4, SU, -0.4));
    puntaOsso(O.RightUpLeg, O.RightLeg, dir(F, 0.75, SX, -0.4, SU, -0.4));
    puntaOsso(O.LeftLeg, O.LeftFoot, dir(F, 0.2, SX, -0.5, SU, -0.85));
    puntaOsso(O.RightLeg, O.RightFoot, dir(F, 0.2, SX, 0.5, SU, -0.85));
    // la testa si gira a guardarti da sopra la spalla
    const dx = io.x - p.x, dz = io.z - p.z, a = Math.atan2(dx, dz) - p.rot;
    ruotaOsso(O.Neck, SU, Math.max(-1.3, Math.min(1.3, Math.atan2(Math.sin(a), Math.cos(a)))) * liscia((t - p.tS) / 2));
  } else if (p.posa === 'guarda') {
    // Bimba sul ramo, illuminata: il corpo resta seduto, si gira solo la testa (collo e testa a metà) a guardarti
    const dx = io.x - p.x, dz = io.z - p.z, a = Math.atan2(dx, dz) - p.rot, w = liscia((t - p.tS) / 0.45);
    const g = Math.max(-1.6, Math.min(1.6, Math.atan2(Math.sin(a), Math.cos(a)))) * w;
    ruotaOsso(O.Neck, SU, g * 0.45); ruotaOsso(O.Head, SU, g * 0.55);
  } else if (p.posa === 'mira' || p.posa === 'presa') {
    // le braccia tese verso di te: ti vuole prendere
    const w = p.posa === 'mira' ? liscia((t - p.tS) / 0.3) : 1;
    if (p.posa === 'mira') ruotaOsso(O.Spine1, SX, 0.35 * w);
    puntaOsso(O.LeftArm, O.LeftForeArm, dir(F, 1, SX, 0.15, SU, 0.12), w);
    puntaOsso(O.RightArm, O.RightForeArm, dir(F, 1, SX, -0.15, SU, 0.12), w);
    puntaOsso(O.LeftForeArm, O.LeftHand, dir(F, 1, SU, 0.05), w);
    puntaOsso(O.RightForeArm, O.RightHand, dir(F, 1, SU, 0.05), w);
  } else if (p.posa === 'ruggito') {
    // si carica in avanti, poi si spalanca: schiena inarcata, braccia larghe e alte, testa all'indietro che trema
    const k = t - p.tS, carica = liscia(k / 0.35) * (1 - liscia((k - 0.35) / 0.2));
    const apri = liscia((k - 0.4) / 0.22) * (1 - liscia((k - RUGGITO_DURA + 0.45) / 0.45));
    const trema = Math.sin(k * 47) * 0.04 * apri;
    ruotaOsso(O.Spine, SX, 0.25 * carica - 0.12 * apri);
    ruotaOsso(O.Spine1, SX, 0.2 * carica - 0.14 * apri + trema);
    ruotaOsso(O.Spine2, SX, 0.1 * carica - 0.1 * apri);
    if (apri > 0) {
      // il petto si spalanca: spalle indietro, braccia larghe di lato, avambracci in su con le mani ad artiglio verso di te
      puntaOsso(O.LeftArm, O.LeftForeArm, dir(SX, 1, SU, 0.28, F, -0.3), apri);
      puntaOsso(O.RightArm, O.RightForeArm, dir(SX, -1, SU, 0.28, F, -0.3), apri);
      puntaOsso(O.LeftForeArm, O.LeftHand, dir(SU, 0.6, SX, 0.15, F, 0.55), apri);
      puntaOsso(O.RightForeArm, O.RightHand, dir(SU, 0.6, SX, -0.15, F, 0.55), apri);
      ruotaOsso(O.LeftShoulder, SU, -0.3 * apri); ruotaOsso(O.RightShoulder, SU, 0.3 * apri);
    } else {
      puntaOsso(O.LeftArm, O.LeftForeArm, dir(F, 0.6, SU, -0.8, SX, 0.1), carica * 0.7);
      puntaOsso(O.RightArm, O.RightForeArm, dir(F, 0.6, SU, -0.8, SX, -0.1), carica * 0.7);
    }
    ruotaOsso(O.Neck, SX, 0.2 * carica + 0.15 * apri);   // il collo avanti: ti urla in faccia
    ruotaOsso(O.Head, SX, -0.3 * apri + trema * 2);
    // vicino trema anche il mondo
    const dd = Math.hypot(io.x - p.x, io.z - p.z);
    if (fase === 'gioco' && dd < 20) { const s = apri * 0.045 * (1 - dd / 20); camera.position.x += (Math.random() - 0.5) * s; camera.position.y += (Math.random() - 0.5) * s; }
  }
}

/* ── RAGDOLL: quindici punti con gravità e bastoncini fra loro (Verlet); lo scheletro li segue ── */
const RAG_PUNTI = ['Hips', 'Spine2', 'Head', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot'];
const RAG_ARTI = [['LeftArm', 'LeftForeArm'], ['LeftForeArm', 'LeftHand'], ['RightArm', 'RightForeArm'], ['RightForeArm', 'RightHand'], ['LeftUpLeg', 'LeftLeg'], ['LeftLeg', 'LeftFoot'], ['RightUpLeg', 'RightLeg'], ['RightLeg', 'RightFoot']];
const RAG_LACCI = [...RAG_ARTI, ['Hips', 'Spine2'], ['Spine2', 'Head'], ['Spine2', 'LeftArm'], ['Spine2', 'RightArm'], ['Hips', 'LeftUpLeg'], ['Hips', 'RightUpLeg'],
  // il busto è un pezzo solo: non si accartoccia
  ['LeftArm', 'RightArm'], ['LeftUpLeg', 'RightUpLeg'], ['Hips', 'LeftArm'], ['Hips', 'RightArm'], ['Spine2', 'LeftUpLeg'], ['Spine2', 'RightUpLeg'],
  ['Head', 'LeftArm'], ['Head', 'RightArm'], ['LeftArm', 'RightUpLeg'], ['RightArm', 'LeftUpLeg'], ['Hips', 'Head']];
const _mRag = new THREE.Matrix4();
function base(qOut, su, lato) {
  const x = _va.copy(lato).normalize(), y = _vb.copy(su).addScaledVector(x, -x.dot(su)).normalize(), z = _vc.crossVectors(x, y);
  return qOut.setFromRotationMatrix(_mRag.makeBasis(x, y, z));
}
function ragdoll(p, spinta) {
  const O = ossa(p); p.g.updateMatrixWorld(true);
  const R = p.rag = { punti: {}, lacci: [], acc: 0, t: 0, q0: {}, d0: {} };
  for (const n of RAG_PUNTI) {
    const v = O[n].getWorldPosition(new THREE.Vector3());
    const busto = n === 'Hips' || n === 'Spine2' || n === 'Head' ? 1 : 0.6;
    const prima = v.clone().addScaledVector(spinta, -busto / 60);
    prima.x += (Math.random() - 0.5) * 0.02; prima.z += (Math.random() - 0.5) * 0.02;
    R.punti[n] = { p: v, v: prima };
  }
  for (const [a, b] of RAG_LACCI) R.lacci.push([R.punti[a], R.punti[b], R.punti[a].p.distanceTo(R.punti[b].p)]);
  const P = n => R.punti[n].p;
  // com'erano le ossa al momento della botta, rispetto al loro "telaio" di punti
  R.kH = base(new THREE.Quaternion(), _vd.subVectors(P('Spine2'), P('Hips')), new THREE.Vector3().subVectors(P('LeftUpLeg'), P('RightUpLeg'))).invert().multiply(O.Hips.getWorldQuaternion(new THREE.Quaternion()));
  R.kS = base(new THREE.Quaternion(), _vd.subVectors(P('Spine2'), P('Hips')), new THREE.Vector3().subVectors(P('LeftArm'), P('RightArm'))).invert().multiply(O.Spine.getWorldQuaternion(new THREE.Quaternion()));
  for (const [a, b] of RAG_ARTI) { R.q0[a] = O[a].getWorldQuaternion(new THREE.Quaternion()); R.d0[a] = new THREE.Vector3().subVectors(P(b), P(a)).normalize(); }
  R.lista = Object.values(R.punti);
  p.posa = null;
}
function passoRag(R) {
  const g = -9.8 / 3600;
  for (const q of R.lista) {
    const vx = (q.p.x - q.v.x) * 0.995, vy = (q.p.y - q.v.y) * 0.995, vz = (q.p.z - q.v.z) * 0.995;
    q.v.copy(q.p); q.p.x += vx; q.p.y += vy + g; q.p.z += vz;
  }
  for (let it = 0; it < 6; it++) {
    for (const [a, b, L] of R.lacci) {
      const dx = b.p.x - a.p.x, dy = b.p.y - a.p.y, dz = b.p.z - a.p.z, d = Math.hypot(dx, dy, dz) || 1e-4, k = (d - L) / d * 0.5;
      a.p.x += dx * k; a.p.y += dy * k; a.p.z += dz * k; b.p.x -= dx * k; b.p.y -= dy * k; b.p.z -= dz * k;
    }
    for (const q of R.lista) {
      const s = suoloIo(q.p.x, q.p.z) + (q.r || 0.07);
      if (R.fuori && R.fuori(q.p, q.r || 0.1)) { q.v.x += (q.p.x - q.v.x) * 0.3; q.v.z += (q.p.z - q.v.z) * 0.3; }
      if (q.p.y < s) { q.p.y = s; q.v.y = Math.min(q.v.y, s); q.v.x += (q.p.x - q.v.x) * 0.35; q.v.z += (q.p.z - q.v.z) * 0.35; }   // per terra striscia e si ferma
    }
  }
}
function aggiornaRagdoll(p, dt) {
  const R = p.rag; if (!R || R.t > 7) return;
  R.t += dt; R.acc += Math.min(dt, 0.05);
  while (R.acc >= 1 / 60) { R.acc -= 1 / 60; passoRag(R); }
  seguiRag(p);
}
// lo scheletro va dove stanno i punti
function seguiRag(p) {
  const R = p.rag;
  const O = ossa(p), P = n => R.punti[n].p;
  p.g.updateMatrixWorld(true);
  O.Hips.position.copy(O.Hips.parent.worldToLocal(_va.copy(P('Hips'))));
  O.Hips.updateMatrixWorld(true);
  const lato = new THREE.Vector3(), su = new THREE.Vector3().subVectors(P('Spine2'), P('Hips'));
  quatMondo(O.Hips, base(_qa, su, lato.subVectors(P('LeftUpLeg'), P('RightUpLeg'))).multiply(R.kH).clone());
  quatMondo(O.Spine, base(_qa, su, lato.subVectors(P('LeftArm'), P('RightArm'))).multiply(R.kS).clone());
  for (const [a, b] of RAG_ARTI) {
    _vd.subVectors(P(b), P(a)).normalize();
    quatMondo(O[a], _qa.setFromUnitVectors(R.d0[a], _vd).multiply(R.q0[a]).clone());
  }
}

/* ── GORE (Leo, 22/12): il sangue sta in gore.js; qui da dove esce e che rumore fa ── */
let GORE = null;
const gore = () => GORE || (GORE = creaGore(THREE, { scena, suolo: suoloIo, tronchi: tronchiVicini, ps1 }));
function sanguina(p, d, forza) {
  const O = ossa(p), v = (O.Spine2 || O.Hips).getWorldPosition(new THREE.Vector3());
  const dx = (p.x - io.x) / d, dz = (p.z - io.z) / d, k = 0.94 + Math.random() * 0.12;
  gore().inzuppa(p.g, v, (forza < 1 ? 0.17 : 0.33) * Math.sqrt(p.altezza / 1.4));
  if (forza < 1) { gore().colpo(v, dx, dz, d); suono('gore-carne', 0.9, k, 'gore'); suono('gore-spruzzo', 0.6, k, 'gore'); return; }
  gore().morte(v, dx, dz, d, () => p.rag ? p.rag.punti.Spine2.p : p.g.visible ? v : null);
  suono('gore-lama', 1, k, 'gore'); suono('gore-carne', 1, k * 0.8, 'gore'); suono('gore-spruzzo', 0.8, k * 0.9, 'gore');
  setTimeout(() => suono('gore-splatter', 0.9, k * 0.95, 'gore'), 220);
}
// il corpo tocca terra: un tonfo bagnato, una volta sola
function tonfoGore(p) {
  const R = p.rag; if (!R || R.tonfo || R.t < 0.15) return;
  const q = R.punti.Spine2.p; if (q.y - suoloIo(q.x, q.z) > 0.2) return;
  R.tonfo = true; suono('gore-carne', 0.8, 0.62, 'gore');
  gore().schizza(q.x, q.y + 0.05, q.z, 0, 1, 40, 1.5, undefined, 1.1, 6.28);
}
// per la demo (demo-gore/): Caro o Bimba fermi davanti a te, basta una roncolata
function provaGore(chi) {
  const p = chi === 'bimba' ? bimba : caro, av = avanti();
  PROVA.scena = 'gore'; if (storia !== 'solo' && storia !== 'caccia') { storia = 'caccia'; tStoria = 0; }
  viaPapi(true); papi.stato = 'assente'; papi.prossimo = tGioco + 1e6; if (!io.roncola) dammiRoncola();
  viaFiglio(caro, tGioco, 0); viaFiglio(bimba, tGioco, 0); gore().pulisci();
  p.morto = false; nasceFiglio(p, { x: io.x + av.x * 1.9, z: io.z + av.z * 1.9 }, tGioco);
  p.vita = chi === 'bimba' ? 3 : 1; passa(p, 'prova', tGioco); recita(p, p === caro ? 'balla2' : 'fermo', false, 0.01);
}

/* ── ferito (Leo, 23/12): il primo colpo di Caro o Bimba ti lascia in piedi, coi bordi rossi, il fiatone e il cuore
   che batte; se ti colpiscono ancora prima che passi, muori. Passa in 10 s dal colpo. Papi prende sempre al primo ── */
const FERITA = { resta: 0, dura: 10, battito: 0, prossimo: 0, scossa: 0, lato: 1, fiatone: null, vista: creaFerita($('ferita')) };
function ferisci(t, chi) {
  if (fase !== 'gioco' || CADUTA.t >= 0) return;
  const secondo = FERITA.resta > 0;
  FERITA.vista.colpo();
  suono('pug' + (Math.random() * 12 | 0), 1, 0.6, 'roncola'); suono('gore-carne', 0.9, 0.85, 'gore');
  if (TOCCO) navigator.vibrate?.(120);
  else if (pad.attivo) for (const g of navigator.getGamepads?.() || []) g?.vibrationActuator?.playEffect?.('dual-rumble', { duration: 300, strongMagnitude: 1, weakMagnitude: 0.8 })?.catch?.(() => {});
  if (secondo) { FERITA.vista.disegna(0, 1, 1); stendimi(t, chi); return; }
  FERITA.resta = FERITA.dura; FERITA.prossimo = 0.15; FERITA.scossa = 1; FERITA.lato = Math.random() < 0.5 ? 1 : -1;
  FERITA.fiatone = suono('fiatone', 1.8, 1, 'fiatone');
}
// un battito (tu-tum) preso dal pezzo di Leo, che di suo ne ha uno ogni due secondi: qui serve più svelto
function battitoFerita(forza) { FERITA.battito = 1; suonaBattito(forza); }
function suonaBattito(forza) {
  const b = MUS.pezzi.fiato?.buf; if (!b) return;
  const ctx = ascolto.context, s = ctx.createBufferSource(), g = ctx.createGain(), v = (0.7 + 0.9 * forza) * PEZZI.fiato * mixG('mus-fiato'), ora = ctx.currentTime;
  s.buffer = b; s.playbackRate.value = 1 + 0.25 * forza;
  g.gain.setValueAtTime(0, ora); g.gain.linearRampToValueAtTime(v, ora + 0.02); g.gain.setValueAtTime(v, ora + 0.5); g.gain.linearRampToValueAtTime(0, ora + 0.62);
  s.connect(g); g.connect(MUS.bus); s.start(ora, 0.38, 0.9);
}
function zittaFerita() { if (FERITA.fiatone?.isPlaying) FERITA.fiatone.stop(); FERITA.fiatone = null; }
function guarisci() { FERITA.resta = FERITA.battito = FERITA.scossa = 0; zittaFerita(); FERITA.vista.pulisci(); }
function aggiornaFerita(dt) {
  if (!(FERITA.resta > 0)) return;
  const f = FERITA.fiatone;
  if (fase === 'pausa') { if (f?.isPlaying) { f.pause(); FERITA.inPausa = true; } return; }
  if (fase !== 'gioco' && fase !== 'scena') { zittaFerita(); return; }   // morto: il rosso resta, il fiato no
  if (FERITA.inPausa) { FERITA.inPausa = false; f?.play(); }
  FERITA.resta -= dt;
  if (FERITA.resta <= 0) { guarisci(); return; }
  const forza = FERITA.resta / FERITA.dura;
  if ((FERITA.prossimo -= dt) <= 0) { FERITA.prossimo = 1.15 - 0.5 * forza; battitoFerita(forza); }
  FERITA.battito *= Math.exp(-dt * 6); FERITA.scossa = Math.max(0, FERITA.scossa - dt * 2.5);
  FERITA.vista.disegna(dt, forza, FERITA.battito);
  // la botta: la testa scatta di lato e torna
  const S = FERITA.scossa * FERITA.scossa;
  camera.rotation.z += FERITA.lato * 0.16 * S; camera.rotation.x -= 0.07 * S;
}

// t'hanno preso (Caro o Bimba): vai giù, buio, e si riparte dall'ultimo checkpoint con cinque minuti in più
const STESO = { t: -1 };
const PRESO_FRASI = { Caro: ['Caro balla meglio de te. E corre pure.'], Bimba: ['Bimba nun se gira de spalle pe\' gentilezza.'] };   // provvisorie: le riscrive Leo
function stendimi(t, chi = bimba) {
  if (fase !== 'gioco' || CADUTA.t >= 0) return;
  staccati(); esciNascosto();
  fase = 'steso'; STESO.t = 0; STESO.yaw = io.yaw; STESO.pitch = io.pitch; STESO.chi = chi; apriTelefono(false);
  io.morti++; catturato();
  suono('timpano', 1, 1, 'jumpscare');
  if (chi === bimba) versoFiglio(chi, 'ruggito', 0.8, 1.2);
  io.fiato = Math.min(io.fiato, 0.3);
}
function animaSteso(dt) {
  if (STESO.t < 0) return;
  const T = STESO.t += dt, k = Math.min(1, T / 0.55), e = k * k * (3 - 2 * k);
  // la testa ti viene girata verso chi t'ha preso, e vai giù
  const p = STESO.chi, a = Math.atan2(-(p.x - io.x), -(p.z - io.z));
  let dy = a - STESO.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  camera.position.set(io.x, suoloIo(io.x, io.z) + 1.65 - 1.42 * e, io.z);
  camera.rotation.set(STESO.pitch + (0.5 - STESO.pitch) * e, STESO.yaw + dy * Math.min(1, T / 0.25), 1.15 * e, 'YXZ');
  if (T > 0.8 && !STESO.buio) { STESO.buio = true; ui.buio.style.opacity = 1; }
  if (T > 2.2) {
    STESO.t = -1; STESO.buio = false; fase = 'morto';
    mostraMorte(`${p.nome || 'Papi'} t'ha preso`, pesca(PRESO_FRASI[p.nome] || BATTUTE.preso), true);
  }
}
function animaFigli(dt) {
  for (const p of [caro, bimba]) {
    if (!p.mixer || !p.g.visible) continue;
    if (Math.hypot(p.x - io.x, p.z - io.z) > 70) continue;
    if (p.rag) { aggiornaRagdoll(p, dt); tonfoGore(p); continue; }
    const a = p.corrente;
    if (a && p.nomeAz === 'guardaDietro' && p.stato !== 'presa') a.timeScale = Math.min(2.2, Math.max(0.5, p.vel / (p.v0.guardaDietro || 1.3)));
    if (p === caro) POSE_CARO.ripristina(ossa(p), p.testa);
    p.mixer.update(dt);
    posaFiglio(p, tGioco, dt);
  }
  if (GORE) GORE.aggiorna(dt);
}

/* ── statico a schermo: sale svelto, scende in dissolvenza; al centro resta una finestra (vedi stile.css) ── */
const sg = ui.statico.getContext('2d');
const sImg = sg.createImageData(160, 90);
function disegnaStatico(dt) {
  const ob = fase === 'morto' ? (PRESA.t >= 0 && !PRESA.fatto ? 0.1 : 0.55) : storia === 'caccia' ? staticoOb * 0.7 : 0;   // meno statico, e sfumato (Leo, 17/11)
  staticoV += Math.max(-dt * 0.55, Math.min(dt * 3, ob - staticoV));
  const k = staticoV;
  ui.statico.style.opacity = (k * k * 0.85).toFixed(3);
  if (rumore) rumore.setVolume(k * k * 0.2 * mixG('statico'));   // −8 dB (Leo)
  if (k < 0.02) return;
  const d = sImg.data;
  for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255 | 0; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
  sg.putImageData(sImg, 0, 0);
}

/* ── fosso: il rumore dell'acqua vicino ai fossi ── */
let FOSSI = [];
function distFosso(x, z) {
  let best = Infinity;
  for (const p of FOSSI) for (let i = 1; i < p.length; i++) {
    const [ax, az] = p[i - 1], [bx, bz] = p[i], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L));
    best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return best;
}

// verso dove scorre l'acqua lì vicino (vettore unitario), o null se non sei in un fosso
function corrente(x, z) {
  let best = 1.8, dir = null;
  for (const { pts, verso } of PROFILI) for (let k = 0; k < pts.length; k++) {
    const dx = pts[k][0] - x, dz = pts[k][1] - z; if (Math.abs(dx) > best || Math.abs(dz) > best) continue;
    const d = Math.hypot(dx, dz); if (d >= best) continue;
    const a = pts[Math.max(0, Math.min(pts.length - 1, k - verso))], b = pts[Math.max(0, Math.min(pts.length - 1, k + verso))];
    const vx = b[0] - a[0], vz = b[1] - a[1], l = Math.hypot(vx, vz); if (!l) continue;
    best = d; dir = [vx / l, vz / l];
  }
  return dir;
}

/* ════════ TELEFONO: APP MAPPA, GPS E 5G ════════
   (Leo, 16/12) Il GPS prende sempre: la mappa sa sempre dove sei. La carta però si scopre camminando
   (nebbia alla Age of Empires: grigia dove non sei mai stato, la scia resta). Il 5G è un'altra cosa:
   prende solo da fermo, e da fermo puoi fare una scansione di 100 m di raggio (200 di diametro, Leo 22/12) intorno a te che segna per
   sempre sulla mappa i fogli e gli upgrade che ci stanno. Poi un minuto di attesa. */
const tel = { aperto: false, ux: io.x, uz: io.z, zoom: 0, zk: 0, mappa: null, tDis: 0, paese: [0, 0] };
// Il telefono in mano: un parallelepipedo nero con lo schermo acceso e la mano che lo tiene.
// (Leo, 16/12) Il telefono sta nella SINISTRA, così la destra resta libera per la roncola: il gruppo
// è specchiato (scale.x = -1) e la texture dello schermo è rigirata per leggersi dritta.
// Lo schermo fa un filo di luce: con il telefono aperto Papi ti vede meglio.
const TEL3D = { g: new THREE.Group(), su: 0, cv: document.createElement('canvas'), gesto: -1, scossi: 0 };
TEL3D.cv.width = 384; TEL3D.cv.height = 688;   // il doppio: si disegna in coordinate 192 x 344 (setTransform 2)
TEL3D.tex = new THREE.CanvasTexture(TEL3D.cv);
TEL3D.tex.repeat.set(-1, 1); TEL3D.tex.offset.set(1, 0);   // lo specchio della mano sinistra la rigira: così si legge dritta
TEL3D.tex.colorSpace = THREE.SRGBColorSpace; TEL3D.tex.minFilter = THREE.LinearMipmapLinearFilter; TEL3D.tex.magFilter = THREE.LinearFilter;
{
  // la mano e il telefono non prendono le luci della scena (a un palmo dalla torcia verrebbero bianchi):
  // ogni faccia ha la sua ombra fissa, e il colore si scurisce col buio (animaTelefono)
  const ombre = geo => { const n = geo.attributes.normal, col = []; for (let i = 0; i < n.count; i++) { const y = n.getY(i), z = n.getZ(i), x = n.getX(i); const k = y > 0.5 ? 1 : y < -0.5 ? 0.45 : z > 0.5 ? 0.82 : x > 0.5 ? 0.62 : 0.55; col.push(k, k, k); } geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return geo; };
  // le texture (Leo, 16/11): plastica nera graffiata col bordo lucido, e pelle a chiazze con le pieghe; a pixel, da PS1
  const texTel = (w, h, f) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; f(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t; };
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const plastica = texTel(32, 64, (c, w, h) => {
    c.fillStyle = '#9a9ca0'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const v = 130 + rnd() * 50 | 0; c.fillStyle = `rgb(${v},${v},${v + 4})`; c.fillRect(rnd() * w | 0, rnd() * h | 0, 1, 1); }
    c.strokeStyle = 'rgba(230,232,236,.55)'; c.strokeRect(0.5, 0.5, w - 1, h - 1);              // il bordo che prende luce
    c.strokeStyle = 'rgba(210,212,216,.35)'; for (let i = 0; i < 5; i++) { c.beginPath(); const x = rnd() * w, y = rnd() * h; c.moveTo(x, y); c.lineTo(x + rnd() * 8 - 4, y + rnd() * 10 - 5); c.stroke(); }   // graffi
    c.fillStyle = '#50525a'; c.fillRect(w / 2 - 5, 3, 10, 1);                                       // l'altoparlante
    c.fillStyle = '#3a3c44'; c.beginPath(); c.arc(w / 2, 9, 1.6, 0, 6.3); c.fill();                  // la fotocamera
  });
  const cute = texTel(32, 32, (c, w, h) => {
    c.fillStyle = '#e8ddd6'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 180; i++) { const r = 205 + rnd() * 50 | 0, gg = r - 18 - rnd() * 14 | 0; c.fillStyle = `rgb(${r},${gg},${gg - 6})`; c.fillRect(rnd() * w | 0, rnd() * h | 0, 1 + (rnd() * 2 | 0), 1); }
    c.strokeStyle = 'rgba(150,100,90,.45)'; for (let i = 0; i < 4; i++) { c.beginPath(); const y = 6 + i * 7 + rnd() * 2; c.moveTo(2, y); c.quadraticCurveTo(w / 2, y + 2, w - 2, y - 1); c.stroke(); }   // pieghe
  });
  const g = TEL3D.g, nero = new THREE.MeshBasicMaterial({ color: 0x2a2b2e, map: plastica, vertexColors: true }), pelle = new THREE.MeshBasicMaterial({ color: 0x9a7058, map: cute, vertexColors: true });
  TEL3D.pelle = pelle;
  const box = (w, h, d, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const b = new THREE.Mesh(ombre(new THREE.BoxGeometry(w, h, d)), m); b.position.set(x, y, z); b.rotation.set(rx, ry, rz); g.add(b); return b; };
  box(0.074, 0.15, 0.009, nero, 0, 0, 0);
  const schermo = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.118), new THREE.MeshBasicMaterial({ map: TEL3D.tex, fog: false }));
  schermo.position.set(0, 0.004, 0.0047); g.add(schermo);
  // il palmo dietro, il pollice sul bordo destro, le dita che spuntano a sinistra, il polso che scende
  // (è la mano di riserva: appena arriva modelli/mano-telefono.glb la sostituisce, vedi creaManoTelefono)
  const prima = g.children.length;
  box(0.07, 0.08, 0.022, pelle, 0.008, -0.04, -0.016);
  // pollice e dita: salsicciotti (cilindri con le punte tonde)
  const dito = (r, l, x, y, z, rz) => { const d = new THREE.Mesh(ombre(new THREE.CapsuleGeometry(r, l, 3, 7)), pelle); d.position.set(x, y, z); d.rotation.z = rz; g.add(d); return d; };
  dito(0.0085, 0.04, 0.041, -0.036, 0.004, 0.32);
  for (let i = 0; i < 4; i++) dito(0.0078, 0.011 - (i === 3 ? 0.003 : 0), -0.04, 0.006 - i * 0.0168, -0.005, Math.PI / 2 + 0.08 * (i - 1.5));
  box(0.058, 0.13, 0.05, pelle, 0.022, -0.125, -0.03, 0.35, 0, -0.18);
  TEL3D.riserva = g.children.slice(prima);
  TEL3D.cute = cute;
  TEL3D.luce = new THREE.PointLight(0x9cc0ff, 0, 2.5, 2); TEL3D.luce.position.set(-0.09, -0.04, -0.12); camera.add(TEL3D.luce);   // il filo di luce dello schermo resta nel bosco
  g.scale.x = -1;   // mano sinistra
  g.visible = false; scenaTel.add(g);
}
/* La mano col telefono di Leo (17/11): modelli/mano-telefono.glb, low poly a colori sui vertici, già in presa.
   Arriva dopo il resto: finché non c'è resta la mano di riserva fatta qui sopra. Sullo schermo del suo telefono
   (PHONE_screen_inner) ci metto la stessa canvas di prima, con le UV fatte qui in piano. */
function creaManoTelefono(m) {
  // il modello non ha le normali: facce piatte, da low poly
  const plastica = materiale(THREE, LUCE_MANI, ps1ShaderMano, { vertexColors: true });   // la stessa luce delle mani
  m.scene.traverse(o => {
    if (!o.isMesh) return;
    o.frustumCulled = false;
    if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
    if (o.name === 'PHONE_screen_inner') {
      const g = o.geometry, p = g.attributes.position; g.computeBoundingBox();
      const bb = g.boundingBox, uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) - bb.min.x) / (bb.max.x - bb.min.x); uv[i * 2 + 1] = (p.getY(i) - bb.min.y) / (bb.max.y - bb.min.y); }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      o.material = new THREE.MeshBasicMaterial({ map: TEL3D.tex, fog: false });
      o.material.onBeforeCompile = sh => ps1ShaderMano(sh, 0.12);   // un filo di filigrana anche sullo schermo (Leo, 17/11)
      o.position.z += 0.004;   // un filo sopra il vetro
    } else { o.material = plastica; o.visible = !/^HAND/.test(o.name); }
  });
  for (const o of TEL3D.g.children) o.visible = false;
  m.scene.scale.setScalar(0.045);   // il suo telefono è largo 1,75: così fa 8 cm
  TEL3D.g.add(m.scene);
  TEL3D.leo = true; TEL3D.modello = m.scene;
}
/* Le braccia (braccia.js): la sinistra col telefono sta sulla tela del telefono, la destra con la roncola nel bosco.
   La luce è la stessa per tutt'e due ed è quella del posto dove sei: a torcia spenta sono buie come gli alberi. */
const LUCE_MANI = creaLuce(THREE);
const BRACCIA = { sx: null, dx: null, spallaT: new THREE.Vector3(0.3, -0.3, 0.1), gomitoT: new THREE.Vector3(0.6, -0.8, 0.1), spallaP: new THREE.Vector3(0.32, -0.32, 0.08), gomitoP: new THREE.Vector3(0.34, -0.94, 0.1), p: new THREE.Vector3(), q: new THREE.Quaternion(), qi: new THREE.Quaternion() };
function creaBraccia(m) {
  const B = BRACCIA;
  B.dx = creaBraccio(THREE, m.scene, LUCE_MANI, ps1Shader); B.dx.dita(PRESE.roncola.dita); camera.add(B.dx.g); B.presaR = B.dx.presa(PRESE.roncola);
  B.sx = creaBraccio(THREE, m.scene, LUCE_MANI, ps1ShaderMano); B.sx.dita(PRESE.telefono.dita); B.sx.g.scale.x = -1; scenaTel.add(B.sx.g); B.presaT = B.sx.presa(PRESE.telefono);
}
function luceMani() {
  const L = LUCE_MANI, q = BRACCIA.qi.copy(camera.quaternion).invert(), k = torcia.intensity / TORCIA_MAX;
  L.su.value.set(0, 1, 0).applyQuaternion(q); L.luna.value.copy(luna.position).normalize().applyQuaternion(q);
  L.cielo.value.copy(cielo.color).multiplyScalar(cielo.intensity); L.terra.value.copy(cielo.groundColor).multiplyScalar(cielo.intensity);
  L.lunaC.value.copy(luna.color).multiplyScalar(luna.intensity);
  if (storia === 'casa' && CASA.lume) L.cielo.value.add(BRACCIA.lume.copy(CASA.lume.color).multiplyScalar(CASA.lume.intensity * 0.12));
  L.torciaC.value.copy(torcia.color).multiplyScalar(0.32 * k);
  const s = TEL3D.su * (io.batteria > 0 ? 1 : 0); L.schermoC.value.setRGB(0.5, 0.62, 0.95).multiplyScalar(1.1 * s); L.schermo.value.copy(TEL3D.g.position).add(BRACCIA.p.set(0, 0, 0.1));
}
BRACCIA.lume = new THREE.Color();
function schermoNero() { const g = TEL3D.cv.getContext('2d'); g.fillStyle = '#030404'; g.fillRect(0, 0, TEL3D.cv.width, TEL3D.cv.height); TEL3D.tex.needsUpdate = true; }
const _qTel = new THREE.Quaternion(), _qOcchio = new THREE.Quaternion();
function animaTelefono(dt) {
  luceMani();
  let ob = !MANI_GIU.ob && !(PRESINA.t >= 0 && camera.aspect < 0.9) && (tel.aperto || io.torcia || chiamaPapi() || appeso()) && fase !== 'menu' && fase !== 'morto' ? 1 : 0, scossa = 0;   // con la torcia accesa il telefono resta in mano; quando chiama Papi lo tiri su
  if (TEL3D.gesto >= 0) {
    const k = TEL3D.gesto += dt;
    ob = 1;
    if (k > 0.3 && k < 1.2) {
      const n = Math.floor((k - 0.3) / 0.3), f = (k - 0.3) / 0.3 - n;
      scossa = Math.sin(f * Math.PI * 2);   // di lato, avanti e indietro, come il gesto del Motorola
      if (n >= TEL3D.scossi) { TEL3D.scossi = n + 1; suono('frasche', 0.05, 2.4, 'interfaccia'); }
    }
    if (k >= 1.2 && !io.torcia && TEL3D.scossi < 9) { TEL3D.scossi = 9; if (io.batteria > 0 && (fase === 'gioco' || fase === 'scena')) { io.torcia = true; suono('colpo', 0.08, 2.6, 'interfaccia'); } }
    if (k > 1.5) TEL3D.gesto = -1;
  }
  TEL3D.su += (ob - TEL3D.su) * Math.min(1, dt * 9);
  const s = TEL3D.su, g = TEL3D.g;
  g.visible = s > 0.01; if (BRACCIA.sx) BRACCIA.sx.g.visible = g.visible;
  TEL3D.luce.intensity = 0.7 * s * s;
  if (!g.visible) return;
  const bob = Math.sin(io.dondolo) * 0.004 * Math.min(1, io.vel);
  // in basso a sinistra; sullo schermo stretto (telefono in verticale) si avvicina al centro
  const mezzoL = 0.2 * Math.tan(camTel.fov * Math.PI / 360) * camera.aspect, px = Math.max(0.015, Math.min(0.15, mezzoL - 0.06));
  const verso = tel.aperto && !io.torcia && TEL3D.gesto < 0 ? 1 : 0;
  TEL3D.verso = (TEL3D.verso || 0) + (verso - (TEL3D.verso || 0)) * Math.min(1, dt * 7);
  const v = TEL3D.verso;
  g.position.set(-px - scossa * 0.035, -0.27 + s * 0.18 + bob + 0.025 * v, -0.2);   // dritto è più alto: lo alzo un filo
  g.rotation.set(-0.12 - (1 - s) * 0.6, -0.22 - scossa * 0.55, -0.06 + Math.sin(io.dondolo * 0.5) * 0.01 + scossa * 0.3);
  if (v > 0.001) {
    // girato verso l'occhio: lo schermo guarda dritto la camera, senza storcersi
    _qTel.copy(g.quaternion); g.lookAt(0, 0, 0); g.rotateX(-(1 - s) * 0.6);
    _qOcchio.copy(g.quaternion); g.quaternion.slerpQuaternions(_qTel, _qOcchio, v);
  }
  MANI.telefono(g);
  if (BRACCIA.sx) {   // nello specchio: la sinistra è una destra coi conti rigirati
    BRACCIA.p.set(-g.position.x, g.position.y, g.position.z); BRACCIA.q.set(g.quaternion.x, -g.quaternion.y, -g.quaternion.z, g.quaternion.w);
    BRACCIA.sx.tieni(BRACCIA.presaT, BRACCIA.p, BRACCIA.q, BRACCIA.spallaT, BRACCIA.gomitoT);
  }
}
// dove sta lo schermo del telefono sullo schermo vero (per lo zoom col dito)
function toccaSchermo(x, y) {
  if (TEL3D.su < 0.8) return false;
  const v = new THREE.Vector3(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  TEL3D.g.updateMatrixWorld(true);
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    v.set(a * 0.04, b * 0.08, 0); TEL3D.g.localToWorld(v); v.project(camTel);
    const px = (v.x + 1) / 2 * innerWidth, py = (1 - v.y) / 2 * innerHeight;
    x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
  }
  return x >= x0 && x <= x1 && y >= y0 && y <= y1;
}

// la carta, disegnata una volta sola dal terreno vero: ombre, curve di livello, bosco, fossi, strade, case
function creaMappaTelefono(bosco, osm) {
  const L = 1024, c = document.createElement('canvas'); c.width = c.height = L;   // 1,6 px al metro: si legge anche zoomata
  const g = c.getContext('2d'), img = g.createImageData(L, L), d = img.data;
  const H = new Float32Array(L * L), m = HALF * 2 / L, passo = m / SCALA * 2;
  for (let j = 0; j < L; j++) for (let i = 0; i < L; i++) H[j * L + i] = quota((i + 0.5) * m - HALF, (j + 0.5) * m - HALF) / SCALA;
  for (let j = 0; j < L; j++) for (let i = 0; i < L; i++) {
    const k = j * L + i, h = H[k];
    const est = H[j * L + Math.min(L - 1, i + 1)], ovest = H[j * L + Math.max(0, i - 1)], sud = H[Math.min(L - 1, j + 1) * L + i], nord = H[Math.max(0, j - 1) * L + i];
    const luce = Math.max(0.4, Math.min(1.55, 1 + ((est - ovest) + (sud - nord)) / passo * 0.55));   // sole finto da nord-ovest
    const b = bosco.d[((j * bosco.h / L | 0) * bosco.w + (i * bosco.w / L | 0)) * 4] / 255;
    let r = (50 - 24 * b) * luce, v = (56 - 10 * b) * luce, bl = (50 - 20 * b) * luce;
    // curve di livello ogni 10 m, più marcate ogni 50
    if ((h / 10 | 0) !== (est / 10 | 0) || (h / 10 | 0) !== (sud / 10 | 0)) {
      const a = (h / 50 | 0) !== (est / 50 | 0) || (h / 50 | 0) !== (sud / 50 | 0) ? 58 : 24;
      r += a; v += a; bl += a * 0.85;
    }
    d[k * 4] = r; d[k * 4 + 1] = v; d[k * 4 + 2] = bl; d[k * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const px = q => (q + HALF) / m;
  const linea = pts => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(px(p[0]), px(p[1])) : g.moveTo(px(p[0]), px(p[1]))); };
  g.lineJoin = g.lineCap = 'round';
  g.strokeStyle = '#4a8fba'; g.lineWidth = 3.4; for (const f of osm.fossi) { linea(f); g.stroke(); }
  for (const [tipo, pts] of osm.strade) {
    const sentiero = tipo === 't' || tipo === 'p';
    g.setLineDash(sentiero ? [9, 7] : []); g.lineWidth = sentiero ? 2.4 : 4; g.strokeStyle = sentiero ? '#c2b592' : '#e0dac8';
    linea(pts); g.stroke();
  }
  g.setLineDash([]);
  g.fillStyle = '#a89c86'; let sx = 0, sz = 0, n = 0;
  for (const pts of osm.case) { if (pts.length < 3) continue; linea(pts); g.closePath(); g.fill(); for (const p of pts) { sx += p[0]; sz += p[1]; n++; } }
  if (n) tel.paese = [sx / n, sz / n];
  tel.mappa = c;
}

function apriTelefono(si = !tel.aperto) {
  if (si === tel.aperto) return;
  tel.aperto = si; tel.tDis = 0;
  if (si) disegnaTelefono(tGioco);
  suono(si ? 'telefono-su' : 'telefono-giu', si ? 0.5 : 0.35, 0.95 + Math.random() * 0.1, 'interfaccia');   // la stoffa della tasca (Leo, 27/12)
}
function zoomTelefono() { tel.zoom ^= 1; tel.tDis = 0; }
const ZOOM_DURA = 0.55;   // secondi: la carta si allarga e si stringe, non salta (Leo, 27/12)

// La nebbia sulla carta: una griglia di celle da 5 m, grigia finché non ci passi vicino.
// La scia che lasci resta (e finisce nel salvataggio).
const NEBBIA_MAPPA = { n: 130, d: null, cv: null, img: null, sporca: false, t: 0 };
const VISTA_MAPPA = 14;   // metri di carta che scopri intorno a te mentre cammini
function preparaNebbiaMappa() {
  const N = NEBBIA_MAPPA.n, cv = document.createElement('canvas'); cv.width = cv.height = N;
  NEBBIA_MAPPA.cv = cv; NEBBIA_MAPPA.d = new Uint8Array(N * N); NEBBIA_MAPPA.img = cv.getContext('2d').createImageData(N, N);
  rifaiNebbiaMappa();
}
function rifaiNebbiaMappa() {
  const { d, img } = NEBBIA_MAPPA, px = img.data;
  for (let i = 0; i < d.length; i++) { px[i * 4] = 84; px[i * 4 + 1] = 88; px[i * 4 + 2] = 90; px[i * 4 + 3] = d[i] ? 0 : 225; }
  NEBBIA_MAPPA.cv.getContext('2d').putImageData(img, 0, 0); NEBBIA_MAPPA.sporca = false;
}
const giroDa = (a, da) => ((a - da) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);   // l'angolo da "da" ad "a", in avanti
// scopre un cerchio di raggio r (o un quadrato di lato 2r, o uno spicchio [da, ampiezza]) intorno a x, z
function scopri(x, z, r, quadrato = false, spicchio = null) {
  const { n: N, d } = NEBBIA_MAPPA, c = HALF * 2 / N, px = NEBBIA_MAPPA.img.data;
  const i0 = Math.max(0, Math.floor((x - r + HALF) / c)), i1 = Math.min(N - 1, Math.floor((x + r + HALF) / c));
  const j0 = Math.max(0, Math.floor((z - r + HALF) / c)), j1 = Math.min(N - 1, Math.floor((z + r + HALF) / c));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const k = j * N + i; if (d[k]) continue;
    const dx = (i + 0.5) * c - HALF - x, dz = (j + 0.5) * c - HALF - z;
    if (quadrato ? Math.max(Math.abs(dx), Math.abs(dz)) > r : Math.hypot(dx, dz) > r) continue;
    if (spicchio && giroDa(Math.atan2(dz, dx), spicchio[0]) > spicchio[1]) continue;
    d[k] = 1; px[k * 4 + 3] = 0; NEBBIA_MAPPA.sporca = true;
  }
}
function nebbiaInTesto() {
  const d = NEBBIA_MAPPA.d, b = new Uint8Array(Math.ceil(d.length / 8)); let s = '';
  for (let i = 0; i < d.length; i++) if (d[i]) b[i >> 3] |= 1 << (i & 7);
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s);
}
function nebbiaDaTesto(t) {
  const d = NEBBIA_MAPPA.d; d.fill(0);
  if (t) try { const s = atob(t); for (let i = 0; i < d.length; i++) d[i] = (s.charCodeAt(i >> 3) >> (i & 7)) & 1; } catch (e) {}
  rifaiNebbiaMappa();
}

// Il 5G: prende solo da fermo (l'aggeggio de Vito lo fa prendere anche camminando e dimezza l'attesa).
const RETE = { pronto: 0, fermoDa: 0, onda: -1, ox: 0, oz: 0, ang: 0, fatto: 0, trovati: [], tasto5g: false };
const SCAN_GIRO = 1.8;   // secondi che ci mette il cono blu a fare il giro (Leo, 25/12)
const SCAN_RAGGIO = 100, SCAN_ATTESA = 60, FERMO_5G = 0.8;   // metri, secondi, secondi fermo prima che prenda
const SEGNALE = creaSegnale();   // solo in Incubo: il 5G va e viene
function campo5G() { return !regole().segnale || SEGNALE.stato === 'pieno'; }
function aggeggio() { return !!io.aggeggio || io.tAggeggio > 0; }
function cinqueG() { return io.batteria > 0 && campo5G() && (RETE.fermoDa >= FERMO_5G || aggeggio()); }
function attesa5G(t = tGioco) { return Math.max(0, RETE.pronto - t); }
function scansiona(t = tGioco) {
  if (fase !== 'gioco' || io.batteria <= 0) return;
  if (!tel.aperto) apriTelefono(true);
  if (!campo5G()) return;   // lo dice il telefono: niente tacche, o in rosso
  if (!cinqueG() || attesa5G(t) > 0) return;   // il perché è scritto sullo schermo del telefono
  RETE.pronto = t + SCAN_ATTESA * regole().attesa5g * (aggeggio() ? 0.5 : 1); RETE.onda = 0; RETE.ox = io.x; RETE.oz = io.z;
  const dentro = o => Math.hypot(o.x - io.x, o.z - io.z) <= SCAN_RAGGIO;
  // (Leo, 16/12) segna sulla mappa dove sta ogni cosa (tutto in rosso: Polaroid e power-up)
  const pol = FOGLI.filter(o => !o.preso && dentro(o)), pw = POWER.filter(o => !o.preso && dentro(o));
  // il cono parte da dove guardi e fa un giro intero: scopre la carta e i segni man mano che ci passa sopra (giraCono)
  const av = avanti(); RETE.ang = Math.atan2(av.z, av.x); RETE.fatto = 0; RETE.trovati = [...pol, ...pw];
  blip(); tel.tDis = 0;
}
// quanto ha girato il cono, in radianti: parte e si ferma piano
function giroCono() { const k = Math.min(1, RETE.onda / SCAN_GIRO); return k * k * (3 - 2 * k) * Math.PI * 2; }
function giraCono() {
  const a = giroCono();
  scopri(RETE.ox, RETE.oz, SCAN_RAGGIO, false, [RETE.ang + RETE.fatto - 0.05, a - RETE.fatto + 0.05]);
  RETE.fatto = a;
  RETE.trovati = RETE.trovati.filter(o => {
    if (giroDa(Math.atan2(o.z - RETE.oz, o.x - RETE.ox), RETE.ang) > a) return true;
    o.visto5g = true; return false;
  });
  if (RETE.onda < SCAN_GIRO) return;
  for (const o of RETE.trovati) o.visto5g = true;
  RETE.trovati = []; RETE.onda = -1;
}
function aggiornaRete(dt, t) {
  if (regole().segnale && fase === 'gioco') SEGNALE.aggiorna(dt, RETE.onda >= 0);
  RETE.fermoDa = io.vel < 0.25 && fase === 'gioco' ? RETE.fermoDa + dt : 0;
  if (RETE.onda >= 0) { RETE.onda += dt; giraCono(); NEBBIA_MAPPA.t = 0; if (tel.tDis > 0.03) tel.tDis = 0.03; }
  if ((NEBBIA_MAPPA.t -= dt) <= 0) {
    NEBBIA_MAPPA.t = 0.25;
    if (fase === 'gioco') {
      scopri(io.x, io.z, VISTA_MAPPA);
      // (Leo, 17/12) quello che ti passa accanto mentre scopri la carta ci resta segnato, come col 5G
      for (const o of FOGLI) if (!o.preso && !o.visto5g && Math.hypot(o.x - io.x, o.z - io.z) <= VISTA_MAPPA) o.visto5g = true;
      for (const o of POWER) if (!o.preso && !o.visto5g && Math.hypot(o.x - io.x, o.z - io.z) <= VISTA_MAPPA) o.visto5g = true;
    }
    if (NEBBIA_MAPPA.sporca) { NEBBIA_MAPPA.cv.getContext('2d').putImageData(NEBBIA_MAPPA.img, 0, 0); NEBBIA_MAPPA.sporca = false; }
  }
  tel.ux = io.x; tel.uz = io.z;   // il GPS prende sempre
  const su5g = TOCCO && fase === 'gioco' && tel.aperto;
  if (su5g !== RETE.tasto5g) { RETE.tasto5g = su5g; mostra('t-5g', su5g); }
  if (tel.zk !== tel.zoom) { const p = tel.aperto ? dt / ZOOM_DURA : 1; tel.zk = tel.zoom ? Math.min(1, tel.zk + p) : Math.max(0, tel.zk - p); tel.tDis = 0; }
  if (tel.aperto && (tel.tDis -= dt) <= 0) { tel.tDis = 0.1; disegnaTelefono(t); }
  else if (!tel.aperto && (io.torcia || chiamaPapi()) && TEL3D.gesto < 0 && (tel.tDis -= dt) <= 0) { tel.tDis = chiamaPapi() ? 0.2 : 1; disegnaBlocco(t); }
}
// l'ora sul telefono: la notte del 13 agosto 2026, si parte alle 3 (conta il tempo della partita, anche dopo un salvataggio)
function orario() { const min = 180 + Math.floor(io.tempo / 60); return String(Math.floor(min / 60) % 24).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0'); }
// le tacche del 5G: piene da fermo, una sola mentre cammini
function tacche5G(g, x, y) {
  const rosso = regole().segnale && SEGNALE.stato === 'rosso', n = io.batteria <= 0 ? 0 : rosso ? 1 : !campo5G() ? 0 : cinqueG() ? 4 : 1;
  g.font = '500 12px "DM Mono", monospace'; g.textAlign = 'right'; g.fillStyle = rosso ? '#e2574a' : n === 4 ? '#e9e4d6' : 'rgba(233,228,214,.4)'; g.fillText('5G', x - 2, y - 7);
  for (let i = 0; i < 4; i++) { g.fillStyle = i < n ? (rosso ? '#e2574a' : '#e9e4d6') : 'rgba(233,228,214,.2)'; g.fillRect(x + i * 8, y - (i + 1) * 4, 6, (i + 1) * 4); }
}
// con la torcia accesa e la mappa chiusa: lo schermo di blocco, l'unico posto dove vedi la batteria
// Papi che ti chiama: la sua foto a tutto schermo
const FOTO_PAPI = new Image(); FOTO_PAPI.src = 'texture/papi-chiama.jpg';
function chiamaPapi() { return EV.attivo === 'telefono' && tGioco < EV.fine && io.batteria > 0 && !tel.aperto && fase === 'gioco'; }
function disegnaChiamata(t) {
  const cv = TEL3D.cv, W = 192, H = 344, g = cv.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0);
  const font = (px, peso = 500) => { g.font = `${peso} ${px}px "DM Mono", monospace`; };
  g.fillStyle = '#050607'; g.fillRect(0, 0, W, H);
  if (FOTO_PAPI.complete && FOTO_PAPI.naturalWidth) g.drawImage(FOTO_PAPI, 0, 0, W, 269);
  const sf = g.createLinearGradient(0, 190, 0, 280); sf.addColorStop(0, 'rgba(5,6,7,0)'); sf.addColorStop(1, 'rgba(5,6,7,1)');
  g.fillStyle = sf; g.fillRect(0, 190, W, 90);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(5,6,7,.55)'; g.fillRect(0, 0, W, 26);
  font(13); g.fillStyle = Math.sin(t * 6) > -0.3 ? '#e9e4d6' : 'rgba(233,228,214,.35)'; g.fillText('chiamata in arrivo', W / 2, 13);
  font(34, 500); g.fillStyle = '#e9e4d6'; g.fillText('Papi', W / 2, 252);
  font(12); g.fillStyle = '#9a968b'; g.fillText('cellulare', W / 2, 276);
  // rispondi (verde) e rifiuta (rosso): si risponde solo a Papi, e a Papi non si risponde
  const tondo = (x, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, 312, 15, 0, Math.PI * 2); g.fill(); };
  tondo(52, '#3e9a5c'); tondo(140, '#c2443a');
  g.strokeStyle = '#e9e4d6'; g.lineWidth = 3; g.lineCap = 'round';
  g.beginPath(); g.arc(52, 315, 7, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
  g.beginPath(); g.arc(140, 309, 7, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
  TEL3D.tex.needsUpdate = true;
}
function disegnaBlocco(t) {
  if (io.batteria <= 0) { schermoNero(); return; }
  if (chiamaPapi()) { disegnaChiamata(t); return; }
  const cv = TEL3D.cv, W = 192, H = 344, g = cv.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0);
  const font = (px, peso = 500) => { g.font = `${peso} ${px}px "DM Mono", monospace`; };
  g.fillStyle = '#050607'; g.fillRect(0, 0, W, H);
  g.textBaseline = 'middle';
  tacche5G(g, 30, 23);
  font(19); g.textAlign = 'right'; g.fillStyle = io.batteria < 0.2 ? '#e2574a' : '#e9e4d6'; g.fillText(Math.ceil(io.batteria * 100) + '%', W - 8, 15);
  g.textAlign = 'center'; font(54, 400); g.fillStyle = '#e9e4d6'; g.fillText(orario(), W / 2, 105);
  font(15); g.fillStyle = '#9a968b'; g.fillText('giovedì 13 agosto', W / 2, 145); font(13); g.fillText('2026', W / 2, 164);
  // la pila grande
  const bw = 96, bh = 40, bx = (W - bw) / 2, by = 196;
  g.strokeStyle = '#e9e4d6'; g.lineWidth = 3; g.strokeRect(bx, by, bw, bh); g.fillStyle = '#e9e4d6'; g.fillRect(bx + bw + 2, by + 12, 6, 16);
  g.fillStyle = io.batteria < 0.2 ? '#e2574a' : '#72d590'; g.fillRect(bx + 5, by + 5, (bw - 10) * Math.max(0.02, io.batteria), bh - 10);
  font(17); g.fillStyle = '#e9e4d6'; g.fillText('torcia accesa', W / 2, 270);
  TEL3D.tex.needsUpdate = true;
}

function disegnaTelefono(t) {
  if (!tel.mappa) return;
  if (io.batteria <= 0) { schermoNero(); return; }   // scarico: schermo nero
  const cv = TEL3D.cv, W = 192, H = 344, g = cv.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0);
  const font = (px, peso = 500) => { g.font = `${peso} ${px}px "DM Mono", monospace`; };
  g.fillStyle = '#07090a'; g.fillRect(0, 0, W, H);
  g.textBaseline = 'middle'; g.lineJoin = 'round';
  // barra di stato: ora, 5G, batteria
  font(19); g.textAlign = 'left'; g.fillStyle = '#e9e4d6'; g.fillText(orario(), 9, 15);
  tacche5G(g, W - 96, 23);
  font(19); g.textAlign = 'right'; g.fillStyle = io.batteria < 0.2 ? '#e2574a' : '#e9e4d6'; g.fillText(Math.round(io.batteria * 100) + '%', W - 8, 15);
  // l'app: il nome e lo stato della scansione 5G
  g.textAlign = 'left'; font(23); g.fillStyle = '#e9e4d6'; g.fillText('Mappe', 9, 45);
  const manca = Math.ceil(attesa5G(t));
  const senza = !campo5G(), spento = regole().segnale && SEGNALE.stato === 'rosso' ? '#e2574a' : '#8b8f88';
  const [scr, col] = !cinqueG() ? ['5G —', spento] : manca > 0 ? [`5G ${manca}s`, '#e6b450'] : ['5G ok', '#72d590'];
  font(15); const lw = g.measureText(scr).width + 14;
  g.fillStyle = col; g.globalAlpha = 0.2; g.fillRect(W - 8 - lw, 34, lw, 22); g.globalAlpha = 1;
  g.textAlign = 'right'; g.fillText(scr, W - 15, 45);
  // la carta, con sopra la nebbia dove non sei ancora passato
  const M0 = 64, S = W, u = S / 150;
  const kz = tel.zk * tel.zk * (3 - 2 * tel.zk), campo = 170 * Math.pow(HALF * 2 / 170, kz);      // metri di mappa nel riquadro
  const lontano = (campo - 170) / (HALF * 2 - 170), cx = tel.ux * (1 - lontano), cz = tel.uz * (1 - lontano);
  const sx = x => ((x - cx) / campo + 0.5) * S, sy = z => ((z - cz) / campo + 0.5) * S;
  g.save(); g.beginPath(); g.rect(0, M0, S, S); g.clip(); g.translate(0, M0);
  g.fillStyle = '#0c0f0e'; g.fillRect(0, 0, S, S);
  const x0 = Math.max(-HALF, cx - campo / 2), x1 = Math.min(HALF, cx + campo / 2), z0 = Math.max(-HALF, cz - campo / 2), z1 = Math.min(HALF, cz + campo / 2);
  if (x1 > x0 && z1 > z0) {
    const pezzo = (img, k) => g.drawImage(img, (x0 + HALF) * k, (z0 + HALF) * k, (x1 - x0) * k, (z1 - z0) * k, sx(x0), sy(z0), sx(x1) - sx(x0), sy(z1) - sy(z0));
    pezzo(tel.mappa, tel.mappa.width / (HALF * 2));
    g.imageSmoothingEnabled = true; pezzo(NEBBIA_MAPPA.cv, NEBBIA_MAPPA.n / (HALF * 2));
  }
  const scritta = (testo, x, y, colore = '#e9e4d6', corpo = 16) => {
    font(corpo); g.textAlign = 'left';
    g.lineWidth = 4; g.strokeStyle = 'rgba(8,10,9,.9)'; g.strokeText(testo, x, y); g.fillStyle = colore; g.fillText(testo, x, y);
  };
  // il nome di un posto: finché il posto è nel riquadro ci sta tutto (Leo, 27/12)
  const nome = (testo, x, z, dy, colore) => {
    const X = sx(x), Y = sy(z), dentro = X > 0 && X < S && Y > 0 && Y < S;
    font(16); const w = g.measureText(testo).width;
    scritta(testo, dentro ? Math.max(5, Math.min(S - 5 - w, X - w / 2)) : X - w / 2, dentro ? Math.max(32, Math.min(S - 11, Y + dy)) : Y + dy, colore);
  };
  nome('Capricchia', tel.paese[0], tel.paese[1], 22, '#d8d2c0');
  g.fillStyle = '#5fb7ea'; g.strokeStyle = '#fff'; g.lineWidth = 2;
  g.beginPath(); g.arc(sx(FONTE.x), sy(FONTE.z), 3.5 * u, 0, 6.3); g.fill(); g.stroke();
  nome('Fonticella Petri', FONTE.x, FONTE.z, 17, '#bfe2f7');
  if (io.tuttiFogli) {
    g.fillStyle = '#e2574a'; g.beginPath(); g.moveTo(sx(CASA.x), sy(CASA.z) - 6 * u); g.lineTo(sx(CASA.x) + 4 * u, sy(CASA.z) + 3 * u); g.lineTo(sx(CASA.x) - 4 * u, sy(CASA.z) + 3 * u); g.closePath(); g.fill();
    nome('Casa di Papi', CASA.x, CASA.z, 17, '#f0a39a');
  }
  const foglio = (x, y, bordo) => {   // una Polaroid in piccolo: cornice bianca e la foto scura
    g.fillStyle = '#efeadb'; g.strokeStyle = bordo; g.lineWidth = 1.5; g.beginPath(); g.rect(x - 3.5 * u, y - 4 * u, 7 * u, 8.5 * u); g.fill(); g.stroke();
    g.fillStyle = '#3a4048'; g.fillRect(x - 2.5 * u, y - 3 * u, 5 * u, 5 * u);
  };
  for (const f of FOGLI) if (f.preso) foglio(sx(f.x), sy(f.z), '#1a1812');
  // quello che il 5G ha trovato resta segnato finché non lo prendi
  const batti = 0.5 + 0.5 * Math.sin(t * 4);
  for (const f of FOGLI) if (f.visto5g && !f.preso) {
    const x = sx(f.x), y = sy(f.z);
    g.strokeStyle = `rgba(226,87,74,${0.3 + batti * 0.5})`; g.lineWidth = 2;
    g.beginPath(); g.arc(x, y, (7 + batti * 3) * u, 0, 6.3); g.stroke();
    foglio(x, y, '#e2574a');
  }
  for (const p of POWER) if (p.visto5g && !p.preso) {
    g.strokeStyle = `rgba(226,87,74,${0.3 + batti * 0.5})`; g.lineWidth = 2;   // (Leo, 16/12) tutti i segni rossi, come le Polaroid
    g.beginPath(); g.arc(sx(p.x), sy(p.z), (7 + batti * 3) * u, 0, 6.3); g.stroke();
    g.fillStyle = '#e2574a'; g.strokeStyle = '#efeadb'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(sx(p.x), sy(p.z) - 4 * u); g.lineTo(sx(p.x) + 4 * u, sy(p.z)); g.lineTo(sx(p.x), sy(p.z) + 4 * u); g.lineTo(sx(p.x) - 4 * u, sy(p.z)); g.closePath(); g.fill(); g.stroke();
  }
  // tu: il GPS prende sempre, pallino e direzione
  const px = sx(tel.ux), py = sy(tel.uz), av = avanti(), ang = Math.atan2(av.z, av.x);
  const spicchio = (r, a, b, alfa) => { g.fillStyle = `rgba(86,160,255,${alfa})`; g.beginPath(); g.moveTo(px, py); g.arc(px, py, r, a, b); g.closePath(); g.fill(); };
  if (RETE.onda >= 0) {
    // la scansione: il cono blu si allunga fino ai 100 m e fa il giro intorno a te, con la scia
    const a = giroCono(), dir = RETE.ang + a, apre = Math.min(1, RETE.onda / 0.25, (SCAN_GIRO - RETE.onda) / 0.2), r = 26 * u + (SCAN_RAGGIO / campo * S - 26 * u) * Math.max(0, apre);
    for (let i = 0; i < 6; i++) spicchio(r, dir - Math.min(a, 0.22 * (i + 1)), dir - Math.min(a, 0.22 * i), 0.26 - i * 0.04);
    spicchio(r, dir, dir + 0.5, 0.4);
  } else spicchio(26 * u, ang - 0.5, ang + 0.5, 0.3);
  g.fillStyle = '#4c9bff'; g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.arc(px, py, 4.5 * u, 0, 6.3); g.fill(); g.stroke();
  // il nord e la scala
  g.fillStyle = 'rgba(8,10,9,.75)'; g.beginPath(); g.arc(S - 18, 18, 13, 0, 6.3); g.fill();
  g.fillStyle = '#e9e4d6'; g.beginPath(); g.moveTo(S - 18, 7); g.lineTo(S - 12, 20); g.lineTo(S - 24, 20); g.closePath(); g.fill();
  const metri = campo > 420 ? 200 : 50, lung = metri / campo * S;
  g.strokeStyle = '#e9e4d6'; g.lineWidth = 2; g.beginPath(); g.moveTo(8, 9); g.lineTo(8, 15); g.lineTo(8 + lung, 15); g.lineTo(8 + lung, 9); g.stroke();
  scritta(metri + ' m', 13 + lung, 12, '#e9e4d6', 15);
  g.restore();
  // sotto la carta: i tasti che servono (seguono tastiera, controller o dita) e lo stato del 5G
  const voce = (azione, testo, x, y) => {
    font(13); g.textAlign = 'left';
    const k = tasto(azione), kw = g.measureText(k).width + 8;
    g.strokeStyle = 'rgba(233,228,214,.7)'; g.lineWidth = 1.2; g.strokeRect(x + 0.5, y - 8.5, kw, 17);
    g.fillStyle = '#e9e4d6'; g.fillText(k, x + 4.5, y + 0.5);
    g.fillStyle = '#9a968b'; g.fillText(testo, x + kw + 5, y + 0.5);
  };
  voce('torcia', 'torcia', 9, M0 + S + 18); voce('telefono', 'GPS', 100, M0 + S + 18);
  voce('zoom', 'zoom', 9, M0 + S + 42); voce('scansione', 'scan', 100, M0 + S + 42);
  font(13); g.textAlign = 'left';
  g.fillStyle = !cinqueG() ? spento : manca > 0 ? '#e6b450' : '#72d590';
  g.fillText(senza ? 'nessun segnale' : !cinqueG() ? 'il 5G prende da fermo' : manca > 0 ? `scansione tra ${manca} s` : '5G pronto: scansiona!', 9, M0 + S + 68);
  TEL3D.tex.needsUpdate = true;
}
$('t-mappa').addEventListener('touchstart', e => { e.preventDefault(); apriTelefono(); });

/* ════════ POWER-UP (i punti: il giro del 25/12, vedi FOGLI_POS) ════════
   power bank +15% al telefono; l'aggeggio de Vito: GPS sempre; corndog: fiato che dura il doppio;
   drummini: passi più leggeri, Papi ti nota meno. Quanto durano (Leo, 25/12): DURATE. */
const POWER_POS = {
  powerbank: [[-117, 195], [78, 224], [9, 84], [-90, -69], [-246, -130], [-50, -306]],
  aggeggio: [[-135, 73]],
  corndog: [[92, 161], [-160, -262]],
  drummini: [[-189, 219], [40, -25], [-230, 60]],
};
const POWER_NOMI = { powerbank: 'il power bank', aggeggio: "l'aggeggio de Vito", corndog: 'il corndog', drummini: 'le pantofole' };
const POWER = [];
const COLORE_POWER = { powerbank: 0x5a8cff, aggeggio: 0xff6050, corndog: 0xffb050, drummini: 0x6a8cff };
let _texAlone = null;
function texAlone() {
  if (_texAlone) return _texAlone;
  const cv = document.createElement('canvas'); cv.width = cv.height = 32;
  const c2 = cv.getContext('2d'), gr = c2.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  c2.fillStyle = gr; c2.fillRect(0, 0, 32, 32);
  _texAlone = new THREE.CanvasTexture(cv); _texAlone.generateMipmaps = false; _texAlone.minFilter = THREE.LinearFilter;
  return _texAlone;
}
function creaPowerUp() {
  const mat = (c, e = 0x000000) => ps1(new THREE.MeshLambertMaterial({ color: c, emissive: e }));
  const box = (g, w, h, d, m, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
  const modelli = {
    powerbank: () => { const g = new THREE.Group(); box(g, 0.13, 0.035, 0.24, mat(0x161718, 0x070707)); box(g, 0.02, 0.012, 0.012, mat(0x2a6cff, 0x2a6cff), 0.04, 0.02, 0.1); return g; },
    aggeggio: () => {
      const g = new THREE.Group(); box(g, 0.3, 0.14, 0.22, mat(0x464843, 0x080808));
      const asta = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.7, 5), mat(0xb0b0a8)); asta.position.set(0.08, 0.42, 0); g.add(asta);
      const piatto = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.06, 8, 1, true), ps1(new THREE.MeshLambertMaterial({ color: 0xc8c8c0, emissive: 0x111111, side: THREE.DoubleSide })));
      piatto.position.set(-0.06, 0.2, 0); piatto.rotation.z = 0.9; g.add(piatto);
      g.userData.led = box(g, 0.03, 0.03, 0.03, new THREE.MeshBasicMaterial({ color: 0xff2020 }), 0.08, 0.79, 0);
      return g;
    },
    corndog: () => {
      const g = new THREE.Group();
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.32, 4), mat(0xc9a66b)); st.position.y = -0.06; g.add(st);
      const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.15, 3, 6), mat(0xb8742c, 0x140a02)); c.position.y = 0.1; g.add(c);
      box(g, 0.012, 0.15, 0.03, mat(0xe8c020, 0x302400), 0.043, 0.1, 0);   // la senape
      return g;
    },
    drummini: () => {
      const g = new THREE.Group();
      for (const x of [-0.07, 0.07]) { const s = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.14, 3, 6), mat(0x2a4c9a, 0x050a18)); s.rotation.x = Math.PI / 2; s.scale.set(1, 1, 0.55); s.position.x = x; g.add(s); }
      return g;
    },
  };
  for (const [tipo, lista] of Object.entries(POWER_POS)) for (const [x0, z0] of lista) {
    let x = Math.max(-LIMITE + 2, Math.min(LIMITE - 2, x0)), z = Math.max(-LIMITE + 2, Math.min(LIMITE - 2, z0));
    tronchiVicini(x, z, 2, tr => { const d = Math.hypot(x - tr.x, z - tr.z), m = tr.r + 0.7; if (d < m) { const k = m / (d || 1); x = tr.x + (x - tr.x) * k; z = tr.z + (z - tr.z) * k; } });
    const g = modelli[tipo](); g.scale.setScalar(1.5);
    // un filo di luce: un alone appena accennato e i colori che si accendono un poco
    g.traverse(o => { if (o.isMesh && o.material.emissive) o.material.emissive.lerp(o.material.color, 0.18); });
    const alone = new THREE.Sprite(new THREE.SpriteMaterial({ map: texAlone(), color: COLORE_POWER[tipo], blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.22 }));
    alone.scale.setScalar(0.75); g.add(alone);
    g.position.set(x, quota(x, z) + 0.55, z); scena.add(g);
    POWER.push({ tipo, g, x, z, preso: false, fase: Math.random() * 6 });
  }
}
function animaPowerUp(t) {
  for (const pu of POWER) if (!pu.preso && Math.abs(pu.x - io.x) < 40 && Math.abs(pu.z - io.z) < 40) {
    pu.g.rotation.y = t * 1.2 + pu.fase; pu.g.position.y = quota(pu.x, pu.z) + 0.55 + Math.sin(t * 2 + pu.fase) * 0.06;
    if (pu.g.userData.led) pu.g.userData.led.visible = (t * 1.5 + pu.fase) % 1 < 0.5;
  }
}
function prendiPowerUp(pu) {
  pu.preso = true; pu.g.visible = false;
  suono('colpo', 0.12, 1.8, 'foglio');
  if (pu.tipo === 'powerbank') { io.batteria = Math.min(1, io.batteria + 0.15); }
  if (pu.tipo === 'aggeggio') {
    if (regole().perSempre) io.aggeggio = true; else io.tAggeggio = AGGEGGIO_DURA * regole().durate;
    didascalia(`L'aggeggio de Vito: ${io.aggeggio ? '' : `per ${IN_PAROLE[io.tAggeggio]} `}il 5G prende anche mentre cammini, e scansioni il doppio delle volte.`, 5000);
  }
  if (pu.tipo === 'corndog') { const s = durata('corndog'); io.tCorndog = s; didascalia(s ? `Corndog: per ${IN_PAROLE[s]} il fiato dura il doppio.` : 'Stomaco pieno: il fiato dura il doppio.', 4000); }
  if (pu.tipo === 'drummini') { const s = durata('drummini'); io.tDrummini = s; didascalia(s ? `Pantofole: per ${IN_PAROLE[s]} fai meno rumore.` : 'Pantofole: fai meno rumore.', 4000); }
}
// (Leo, 25/12) il primo corndog dura tre minuti, col secondo hai lo stomaco pieno per sempre; le pantofole due minuti, poi
// quattro, poi per sempre. Quanti ne hai presi lo dicono i POWER stessi, così un checkpoint li rimette a posto da solo.
const DURATE = { corndog: [180], drummini: [120, 240] };
const presi = tipo => POWER.reduce((n, p) => n + (p.preso && p.tipo === tipo ? 1 : 0), 0);
// (27/12) in Difficile durano la metà e non diventano mai per sempre: dall'ultima durata in poi si ripete quella
const AGGEGGIO_DURA = 360;   // solo dove l'aggeggio non è per sempre: 6 minuti, dimezzati
const IN_PAROLE = { 60: 'un minuto', 90: 'un minuto e mezzo', 120: 'due minuti', 180: 'tre minuti', 240: 'quattro minuti' };
const durata = tipo => (DURATE[tipo][presi(tipo) - 1] || (regole().perSempre ? 0 : DURATE[tipo].at(-1))) * regole().durate;
const perSempre = tipo => regole().perSempre && presi(tipo) > DURATE[tipo].length;
function fiatoDoppio() { return io.tCorndog > 0 || perSempre('corndog'); }
function passiLeggeri() { return io.tDrummini > 0 || perSempre('drummini'); }

/* ════════ CHECKPOINT E SALVATAGGIO ════════
   Il checkpoint è una foto della partita: se muori ricominci da lì, se chiudi e rientri riparti da lì
   ("Continua" nel menu). Il tempo della run invece corre sempre: è il record. In Incubo chi muore
   ricomincia da capo, ma se chiudi e rientri riparti dal checkpoint. */
const SALVA = 'residentcrevil.partita';
let CHECK = null;
const GIRO_MAPPA = 2;   // cambia quando si spostano Polaroid e power-up: nei salvataggi di prima i power-up tornano tutti
function leggiSalvataggio() {
  try {
    const s = JSON.parse(localStorage.getItem(SALVA) || 'null'); if (!s || s.v !== 1) return null;
    if (s.giro !== GIRO_MAPPA) { s.giro = GIRO_MAPPA; s.powerPresi = []; s.visti5g = [[], []]; }
    return s;
  } catch (e) { return null; }
}
function scriviSalvataggio() { if (!CHECK || DEMO) return; try { localStorage.setItem(SALVA, JSON.stringify({ ...CHECK, tempo: io.tempo, morti: io.morti })); } catch (e) {} }
function cancellaSalvataggio() { CHECK = null; if (DEMO) return; try { localStorage.removeItem(SALVA); } catch (e) {} }
const spaventiVisti = () => ({ ...JUMP, quandoTorcia: -1, lontano: false });
function checkpoint(x = io.x, z = io.z) {
  CHECK = {
    v: 1, giro: GIRO_MAPPA, sotto: PONTI.indexOf(PONTE_SOTTO), modo: MODO, storia: storia === 'solo' ? 'solo' : 'caccia', attesa, tCaccia, x, z, yaw: io.yaw,
    batteria: io.batteria, torcia: io.torcia, tCorndog: io.tCorndog || 0, tDrummini: io.tDrummini || 0, tAggeggio: io.tAggeggio || 0, rete: attesa5G(), fogli: io.fogli, tuttiFogli: !!io.tuttiFogli, roncola: !!io.roncola, aggeggio: !!io.aggeggio,
    fogliPresi: FOGLI.map((f, i) => f.preso ? i : -1).filter(i => i >= 0),
    powerPresi: POWER.map((p, i) => p.preso ? i : -1).filter(i => i >= 0),
    casa: CASA.aperta, bossVita: BOSS.vita, caroMorto: caro.morto, bimbaMorta: bimba.morto,
    esplorato: nebbiaInTesto(),
    spaventi: spaventiVisti(),
    visti5g: [FOGLI, POWER].map(l => l.map((o, i) => o.visto5g ? i : -1).filter(i => i >= 0)),
  };
  io.check = { x, z };
  scriviSalvataggio();
}
// Guerrino già all'albero, a menare (per chi riparte da un checkpoint)
function guerrinoAllAlbero(t) {
  const tr = alberoDiGuerrino(); guerrino.albero = tr;
  if (tr) { const giro = daFonte(-1.7, 1.1), dx = giro[0] - tr.x, dz = giro[1] - tr.z, d = Math.hypot(dx, dz) || 1, rr = BRACCIO.pugno; guerrino.x = tr.x + dx / d * rr; guerrino.z = tr.z + dz / d * rr; }
  guerrino.fase = 6; guerrino.riposo = 0; guerrino.tMena = 0; guerrino.zitto = false; guerrino.detto = true;
  guerrino.mena = true; guerrino.mossa = -1; guerrino.corrente = null; guerrino.prossimo = t + 10;
  if (guerrino.roncola) guerrino.roncola.visible = !io.roncola;
  disegna(guerrino);
}
function ripristina(S, t) {
  if (BOSSO) BOSSO.rimettiAppesi(); svegliaPapi(); io.dentro = null; calmaPapi(); FURIA.rosso = 0; if (FETICCI) FETICCI.pulisci(); TUNNEL.resta = 0; GRIDA.t = -1; GRIDA.preso = false; papi.gelo = 0; papi.g.rotation.x = 0;
  MODO = modoValido(S.modo); preparaModo();
  Object.assign(io, { x: S.x, z: S.z, yaw: S.yaw, pitch: -0.05, batteria: S.batteria, fogli: S.fogli, tuttiFogli: S.tuttiFogli, roncola: S.roncola, aggeggio: S.aggeggio && regole().perSempre && regole().power, tAggeggio: S.tAggeggio || 0,
    fiato: 1, sfinito: false, alto: 0, vy: 0, giu: false, tCorndog: S.tCorndog || 0, tDrummini: S.tDrummini || 0, torcia: !!S.torcia && S.batteria > 0, check: { x: S.x, z: S.z } });
  PONTE_SOTTO = PONTI[S.sotto] || null;   // se la Polaroid era sotto un ponte, riparti da sotto
  FOGLI.forEach((f, i) => { f.preso = S.fogliPresi.includes(i); f.m.visible = !f.preso; });
  POWER.forEach((p, i) => { p.preso = S.powerPresi.includes(i); p.g.visible = !p.preso; });
  const [fv, pv] = S.visti5g || [[], []];
  FOGLI.forEach((f, i) => { f.visto5g = fv.includes(i); }); POWER.forEach((p, i) => { p.visto5g = pv.includes(i); });
  nebbiaDaTesto(S.esplorato); RETE.pronto = t + (S.rete || 0); RETE.onda = -1; RETE.trovati = [];
  Object.assign(JUMP, { torcia: false, quandoTorcia: -1, riflesso: false, guerrino: false, ritorni: 0, lontano: false, albero: false, telefonata: false }, S.spaventi || {});
  ui.fogli.innerHTML = `Polaroid <b>${io.fogli}</b>/10`;
  storia = S.storia; tStoria = 0; attesa = S.attesa; tCaccia = S.tCaccia;
  // i salvataggi di prima del 16/12: dal terzo foglio la roncola ce l'hai
  if (io.fogli >= 3) io.roncola = true;
  guerrinoAllAlbero(t);
  coda.length = 0; parlando = null;
  viaPapi(true); papi.stato = 'assente'; papi.prossimo = t + 30;
  caro.morto = !!S.caroMorto; bimba.morto = !!S.bimbaMorta; bimba.arriva = 0; SCONTRO.chi = null; PRESINA.via();
  guerrino.torna = false;
  for (const p of [caro, bimba]) if (p.mixer) viaFiglio(p, t, 40);
  if (S.casa) apriPorta(true);
  BOSS.vita = S.bossVita ?? 5;
  CHECK = S;
}
let tEffetti = 0;
function aggiornaEffetti(dt) {
  io.tCorndog = Math.max(0, (io.tCorndog || 0) - dt); io.tDrummini = Math.max(0, (io.tDrummini || 0) - dt); io.tAggeggio = Math.max(0, (io.tAggeggio || 0) - dt);
  if ((tEffetti -= dt) > 0) return;
  tEffetti = 0.5;
  const parti = [];
  if (perSempre('corndog')) parti.push('Stomaco pieno'); else if (io.tCorndog > 0) parti.push('Corndog ' + mmss(Math.ceil(io.tCorndog)));
  if (perSempre('drummini')) parti.push('Pantofole'); else if (io.tDrummini > 0) parti.push('Pantofole ' + mmss(Math.ceil(io.tDrummini)));
  if (io.aggeggio) parti.push('5G de Vito'); else if (io.tAggeggio > 0) parti.push('5G de Vito ' + mmss(Math.ceil(io.tAggeggio)));
  if (io.roncola) parti.push('Roncola');
  ui.effetti.textContent = parti.join(' · ');
}

/* ════════ LA CASA DI PAPI ════════
   Gotica, coi tetti a punta e le guglie, in cima verso levante (Leo l'ha messa a 310, −22: la sposto
   un po' a ponente perché il bordo della mappa è a 307). Chiusa finché non hai i dieci fogli e non li hai
   (dal 16/12 basta averli: la roncola te l'ha già data Guerrino al terzo). Dentro, una sala sola: i lettini dei "fiji", e Papi. */
const CASA = { x: 294, z: -22, aperta: false };
CASA.porta = [CASA.x - 7.6, CASA.z]; CASA.fuori = [CASA.x - 9.5, CASA.z]; CASA.dentro = [CASA.x - 4.5, CASA.z];
function vicinoCasa(x, z) { return Math.abs(x - CASA.x) < 15 && Math.abs(z - CASA.z) < 18; }
function dentroCasa(x = io.x, z = io.z) { return x > CASA.x - 5.6 && x < CASA.x + 6 && Math.abs(z - CASA.z) < 8; }
function dentroSala(p) { p.x = Math.max(CASA.x - 5, Math.min(CASA.x + 5, p.x)); p.z = Math.max(CASA.z - 7, Math.min(CASA.z + 7, p.z)); }
function muroCasa(x0, z0, x1, z1) {
  const c = { pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], minx: Math.min(x0, x1), maxx: Math.max(x0, x1), minz: Math.min(z0, z1), maxz: Math.max(z0, z1) };
  CASE.push(c); return c;
}
function creaCasa() {
  const y0 = quota(CASA.x, CASA.z), X = CASA.x, Z = CASA.z, H = 6.5;
  const rip = (t, sx, sy) => { const c = t.clone(); c.repeat.set(sx, sy); c.needsUpdate = true; return c; };
  const T = tele(THREE), pietra = ps1(new THREE.MeshLambertMaterial({ map: T.pietra, color: 0xd8d0c4 }));
  const ardesia = ps1(new THREE.MeshLambertMaterial({ map: rip(TEX.tetto, 5, 4), color: 0x3a3b40 }));
  const legno = ps1(new THREE.MeshLambertMaterial({ map: T.legno, color: 0x8a7a6c }));
  const pavimento = ps1(new THREE.MeshLambertMaterial({ map: T.lastre, color: 0xc4bab0 }));
  const lenzuola = ps1(new THREE.MeshLambertMaterial({ color: 0x8c8676 }));
  const tappeto = ps1(new THREE.MeshLambertMaterial({ map: T.tappeto }));
  const cera = ps1(new THREE.MeshLambertMaterial({ color: 0xd8d0b8, emissive: 0x2a2418 }));
  const fiamma = new THREE.MeshBasicMaterial({ color: 0xffa040 });
  const vetro = new THREE.MeshBasicMaterial({ map: T.vetro, side: THREE.DoubleSide });   // luce di candela dalle finestre
  const g = new THREE.Group(); g.position.set(X, y0, Z); scena.add(g);
  const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return m.map && m !== tappeto ? uvMetri(THREE, b) : b; };
  // basamento, pavimento e muri; la porta a ponente, verso il bosco
  box(13.6, 1.4, 17.6, pietra, 0, -0.6, 0);
  box(12, 0.12, 16, pavimento, 0, 0.12, 0);
  box(0.4, H, 16.8, pietra, 6.2, H / 2, 0);
  box(12.8, H, 0.4, pietra, 0, H / 2, -8.2); box(12.8, H, 0.4, pietra, 0, H / 2, 8.2);
  box(0.4, H, 7.2, pietra, -6.2, H / 2, -4.8); box(0.4, H, 7.2, pietra, -6.2, H / 2, 4.8);
  // il tetto ripidissimo; i frontoni a punta davanti (sopra la porta) e dietro
  const Lt = Math.hypot(8.6, 7), at = Math.atan2(7, 8.6);
  for (const s of [-1, 1]) { const b = box(13.6, 0.3, Lt + 0.4, ardesia, 0, H + 3.5, s * 4.3); b.rotation.x = s * at; }
  const tri = new THREE.Shape([new THREE.Vector2(-8.6, 0), new THREE.Vector2(8.6, 0), new THREE.Vector2(0, 7)]);
  const geoTri = new THREE.ExtrudeGeometry(tri, { depth: 0.4, bevelEnabled: false });
  for (const x of [-6.4, 6.0]) { const m = new THREE.Mesh(geoTri, pietra); m.rotation.y = Math.PI / 2; m.position.y = H; uvMetri(THREE, m); m.position.x = x; g.add(m); }
  // le guglie: due torri tonde ai lati della porta, una in mezzo al tetto, i pinnacoli sui frontoni
  const cono = (r, h, seg, m, x, y, z, ry = 0) => { const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), m); c.position.set(x, y, z); c.rotation.y = ry; g.add(c); return c; };
  for (const z of [-8.8, 8.8]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 11.5, 8), pietra); t.position.set(-6.8, 5.1, z); g.add(t);
    cono(2, 8, 8, ardesia, -6.8, 14.85, z);
    cono(0.12, 1.8, 4, legno, -6.8, 19.7, z);
    muroCasa(X - 8.5, Z + z - 1.7, X - 5.1, Z + z + 1.7);
  }
  box(1.6, 3, 1.6, ardesia, 1.6, H + 6.2, 0);
  cono(1.25, 7, 4, ardesia, 1.6, H + 11.2, 0, Math.PI / 4);
  cono(0.1, 1.6, 4, legno, 1.6, H + 15.4, 0);
  for (const x of [-6.2, 6.2]) cono(0.35, 2.6, 4, ardesia, x, H + 8.1, 0, Math.PI / 4);
  // finestre a sesto acuto, accese da dentro
  const arco = new THREE.Shape(); arco.moveTo(-0.45, 0); arco.lineTo(0.45, 0); arco.lineTo(0.45, 1.3);
  arco.quadraticCurveTo(0.45, 1.85, 0, 2.2); arco.quadraticCurveTo(-0.45, 1.85, -0.45, 1.3); arco.closePath();
  const geoArco = new THREE.ShapeGeometry(arco, 4);
  { const u = geoArco.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (u.getX(i) + 0.45) / 0.9, u.getY(i) / 2.2); }
  const finestra = (x, y, z, ry) => { const m = new THREE.Mesh(geoArco, vetro); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); };
  for (const x of [-3.2, 0, 3.2]) { finestra(x, 2, 8.41, 0); finestra(x, 2, 7.99, 0); finestra(x, 2, -8.41, Math.PI); finestra(x, 2, -7.99, Math.PI); }
  for (const z of [-3.5, 3.5]) { finestra(6.41, 2, z, Math.PI / 2); finestra(5.99, 2, z, Math.PI / 2); }
  for (const z of [-4.6, 4.6]) { finestra(-6.41, 2, z, -Math.PI / 2); finestra(-5.99, 2, z, -Math.PI / 2); }
  for (const z of [-8.8, 8.8]) finestra(-8.35, 6.5, z, -Math.PI / 2);
  for (const x of [-6.42, 6.42]) { const m = new THREE.Mesh(geoArco, vetro); m.scale.set(1.4, 1.4, 1); m.position.set(x, H + 1.3, 0); m.rotation.y = x < 0 ? -Math.PI / 2 : Math.PI / 2; g.add(m); }   // le finestre grandi sui frontoni
  // dentro: quattro colonne, il tappeto, i lettini dei "fiji" in fondo, candele, disegni attaccati ai muri
  for (const px of [-2.5, 1.5]) for (const pz of [-3.6, 3.6]) { box(0.7, H, 0.7, pietra, px, H / 2, pz); muroCasa(X + px - 0.35, Z + pz - 0.35, X + px + 0.35, Z + pz + 0.35); }
  box(9, 0.02, 3, tappeto, -0.5, 0.19, 0);
  for (const bz of [-6, -3.6, 3.6, 6]) {
    box(1.7, 0.4, 0.9, legno, 4.9, 0.38, bz); box(1.5, 0.1, 0.8, lenzuola, 4.9, 0.63, bz); box(0.3, 0.12, 0.6, lenzuola, 5.5, 0.72, bz);
    muroCasa(X + 4.05, Z + bz - 0.45, X + 5.75, Z + bz + 0.45);
  }
  const candele = [[3.6, -7.5], [3.6, 7.5], [5.8, -4.8], [5.8, 4.8], [5.8, 0.9], [5.8, -0.9], [-5.6, -7.5], [-5.6, 7.5], [0, -7.6], [0, 7.6]];
  CASA.gruppo = g;
  CASA.candele = candele.map(([x, z]) => { const c = box(0.07, 0.22, 0.07, cera, x, 0.29, z), f = box(0.045, 0.07, 0.045, fiamma, 0, 0.15, 0); c.add(f); return { cera: c, fiamma: f, x, z, volo: null, accesa: true }; });
  const r = rand(616);
  for (let i = 0; i < 10; i++) {   // le dieci Polaroid, appese pure qui
    const lato = i % 2 ? 1 : -1, m = new THREE.Mesh(geoPolaroid(i, 0.2, 0.24), materialePolaroid());
    m.position.set(-4.5 + r() * 9.5, 1.2 + r() * 1.3, lato * 7.98); m.rotation.set(0, lato > 0 ? Math.PI : 0, (r() - 0.5) * 0.4); g.add(m);
  }
  // il portone, le catene, il lampadario e la roba loro (casa.js)
  const botto = (x, z, k) => { const d = Math.hypot(io.x - x, io.z - z); if (RONCOLA && d < 25) RONCOLA.trema = Math.max(RONCOLA.trema, k * (1 - d / 25)); };
  const lontanoIo = (x, z) => Math.max(0, 1 - Math.hypot(io.x - x, io.z - z) / 60);
  CASA.arredi = arreda(THREE, { g, ps1, T, H, X, Y: y0, Z, G: {
    // un botto che scuote la casa: le candele quasi si spengono
    sbatte: () => { suono('portone', lontanoIo(X - 6, Z), 1, 'portone'); botto(X - 6, Z, 0.1); CASA.luce = 0.12; if (TOCCO) navigator.vibrate?.(160); if (gore()) for (const z of [-1, 0, 1]) gore().schizza(X - 5.9, y0 + 3.4 - Math.abs(z), Z + z, 1, 0, 14, 0.7, 0x6b655c, 0.5, 2); },
    stanga: () => { suono('stanga', lontanoIo(X - 6, Z), 1, 'portone'); botto(X - 6, Z, 0.035); },
    lampadarioGiu: (x, z) => {
      suono('stanga', 1, 0.8, 'portone'); suono('ron3', 1, 0.45, 'roncola'); suono('ron7', 1, 0.6, 'roncola'); botto(x, z, 0.09); gore().schizza(x, y0 + 0.3, z, 0, 0, 60, 2, 0x6b655c, 0.7, 6.28);
      const dx = io.x - x, dz = io.z - z, d = Math.hypot(dx, dz) || 1; if (d < 1.3 && fase === 'gioco' && papi.stato === 'boss') BOSSO.ferisci(dx / d, dz / d);
    }
  } });
  // muri per chi cammina
  muroCasa(X + 6.0, Z - 8.4, X + 6.4, Z + 8.4);
  muroCasa(X - 6.4, Z - 8.4, X + 6.4, Z - 8.0); muroCasa(X - 6.4, Z + 8.0, X + 6.4, Z + 8.4);
  muroCasa(X - 6.4, Z - 8.4, X - 6.0, Z - 1.2); muroCasa(X - 6.4, Z + 1.2, X - 6.0, Z + 8.4);
  CASA.muroPorta = muroCasa(X - 6.4, Z - 1.2, X - 6.0, Z + 1.2);
  // la luce delle candele (accesa solo quando sei nei paraggi)
  CASA.lume = new THREE.PointLight(0xff7a3a, 0, 18, 1.4); CASA.lume.position.set(X + 1.2, y0 + 3.2, Z); scena.add(CASA.lume);
}
function apriPorta(zitto) {
  if (CASA.aperta) return;
  CASA.aperta = true;
  const i = CASE.indexOf(CASA.muroPorta); if (i >= 0) CASE.splice(i, 1);
  if (!zitto) { suono('scricchiolio', 0.5, 0.6, 'papiVersi'); }
}
function chiudiPorta() {
  if (!CASA.aperta) return;
  CASA.aperta = false; CASE.push(CASA.muroPorta);
}

/* ── la roncola: Guerrino te la dà al terzo foglio ── */
// fin dove arriva la lama, in metri (Leo, 22/12: prima 2,9 e 3,9, "un reach un po' troppo ampio")
const PORTATA = { figli: 2.1, papi: 3.3, legno: 1.3 };   // Papi: alla casa ti prende a 2,1 m, serve il tempo di menarlo
let RONCOLA = null;   // il gesto, la scia e lo schermo che trema stanno in roncola.js
function creaRoncolaMia(r) {
  const c = r.clone(true);
  c.traverse(o => { if (o.isMesh) { o.material = materiale(THREE, LUCE_MANI, ps1Shader, { map: o.material.map }); o.frustumCulled = false; } });
  RONCOLA = creaRoncola(THREE, c, camera);
}
function dammiRoncola() {
  io.roncola = true;
  if (guerrino.roncola) guerrino.roncola.visible = false;
  setTimeout(() => didascalia(`${tasto('mena')} per menare.`, 4500), 3500);
}

/* ── prendere una Polaroid (Leo, 29/12): una scenetta di pochi secondi, senza comandi. Ti fai sotto, la roncola va giù, la
   destra la stacca e te la porta davanti; poi la abbassi e riprendi. Il telefono resta nella sinistra, e fa luce.
   - la terza: ti giri verso un posto libero, te la porti agli occhi e quando la abbassi dietro c'è Guerrino, che ti dà la roncola
   - quella infestata: ti giri con la foto ferma davanti agli occhi (Leo, 29/12: mai spostarla di lato), la abbassi e dietro c'è Papi
   La mano è quella di braccia.js (presa `polaroid`): cambiandola non si tocca niente qui. ── */
const PRESINA = { t: -1, modo: '', fuori: -1, giu: 0, tocca: false, carta: null, w: 0.125, h: 0.125 * 106 / 88, q: new THREE.Vector3(), da: new THREE.Vector3(), occhi: new THREE.Vector3(), scossa: 0,
  via() { this.t = this.fuori = -1; this.giu = 0; this.scossa = 0; if (this.carta) this.carta.visible = false; this.dita(false); } };
const morbido = (a, b, T) => { const x = Math.max(0, Math.min(1, (T - a) / (b - a))); return x * x * (3 - 2 * x); };
const TIENI = new THREE.Vector3(0.015, -0.015, -0.24), BASSA = new THREE.Vector3(0.09, -0.12, -0.27), VIA = new THREE.Vector3(0.2, -0.45, -0.2), AGLI_OCCHI = new THREE.Vector3(0, 0, -0.1);
PRESINA.dita = function (si) {
  if (this.tocca === si || !BRACCIA.dx) return; this.tocca = si;
  BRACCIA.presaP ||= BRACCIA.dx.presa(PRESE.polaroid);
  BRACCIA.dx.dita((si ? PRESE.polaroid : PRESE.roncola).dita);
};
function cartaInMano(n, infestata) {
  const P = PRESINA;
  if (!P.carta) {
    P.stampe = ps1(new THREE.MeshBasicMaterial({ map: TEX.polaroid, color: 0xc4beb0, fog: false, side: THREE.DoubleSide }));
    const tex = new THREE.TextureLoader().load('texture/ps1/polaroid-papi.png?v=3'); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
    P.lui = ps1(new THREE.MeshBasicMaterial({ map: tex, color: 0xc4beb0, fog: false, side: THREE.DoubleSide }));
    P.carta = new THREE.Mesh(geoPolaroid(0, P.w, P.h), P.stampe); P.carta.frustumCulled = false; camera.add(P.carta);
    // sta davanti al bosco come le mani
    const gl = renderer.getContext(); P.carta.onBeforeRender = () => gl.depthRange(0, 0.001); P.carta.onAfterRender = () => gl.depthRange(0, 1);
  }
  P.carta.geometry.dispose(); P.carta.geometry = infestata ? new THREE.PlaneGeometry(P.w, P.h) : geoPolaroid(n, P.w, P.h);
  P.carta.material = infestata ? P.lui : P.stampe; P.carta.scale.setScalar(1); P.carta.rotation.set(0, 0, 0);
}
function prendiPolaroid(f, { daGuerrino, infestata }) {
  const P = PRESINA; P.via(); cartaInMano(f.n, infestata);
  P.t = 0; P.f = f; P.modo = daGuerrino ? 'guerrino' : infestata ? 'papi' : ''; P.preso = P.detto = P.dato = P.botto = P.girata = P.messo = false; P.papi = false; P.verso = null;
  fase = 'scena'; io.ultimaCarta = f.n; f.m.visible = true; mostra('prendi', false); mostra('t-prendi', false);
  if (RONCOLA) { RONCOLA.t = -1; RONCOLA.prenota = false; }
  P.x0 = io.x; P.z0 = io.z; P.y0 = camera.position.y; P.yaw0 = io.yaw; P.pitch0 = io.pitch; P.s0 = suoloIo(io.x, io.z);
  const v = f.m.position, dx = v.x - io.x, dz = v.z - io.z, d = Math.hypot(dx, dz) || 1, k = d > 4 ? 0 : Math.max(0, d - 0.85) / d;
  P.x1 = io.x + dx * k; P.z1 = io.z + dz * k; P.yaw1 = girato(P.yaw0, Math.atan2(-dx, -dz));
  P.pitch1 = Math.max(-1, Math.min(0.9, Math.atan2(v.y - (P.y0 + suoloIo(P.x1, P.z1) - P.s0), Math.max(0.5, d * (1 - k)))));
}
// l'angolo più vicino a `da`, senza fare il giro lungo
function girato(da, a) { let d = (a - da) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return da + d; }
// un posto libero per Guerrino: a un passo e mezzo, niente tronchi in mezzo e un po' di largo dietro; il più vicino a dove guardi
function postoGuerrino() {
  const q0 = suoloIo(io.x, io.z); let ripiego = null;
  for (let i = 0; i < 24; i++) {
    const a = io.yaw + (i % 2 ? 1 : -1) * (1.2 + Math.floor(i / 2) * 0.17), sx = -Math.sin(a), sz = -Math.cos(a), x = io.x + sx * 1.35, z = io.z + sz * 1.35;
    if (Math.abs(quota(x, z) - q0) > 0.35 || dentroCase(x, z)) continue;
    let urta = false; tronchiVicini(x, z, 4, tr => { const u = (tr.x - io.x) * sx + (tr.z - io.z) * sz, l = Math.abs((tr.x - io.x) * sz - (tr.z - io.z) * sx); if (u > 0 && u < 4 && l < tr.r + 0.55) urta = true; });
    if (urta) { continue; }
    if (postoLibero(x, z)) return { x, z, yaw: a };
    ripiego ||= { x, z, yaw: a };
  }
  return ripiego || { x: io.x + Math.sin(io.yaw) * 1.35, z: io.z + Math.cos(io.yaw) * 1.35, yaw: io.yaw + Math.PI };
}
// si riparte con tre Polaroid e senza roncola: la scena comincia da quando ti giri
function sorpresaGuerrino() { const P = PRESINA; prendiPolaroid({ n: io.ultimaCarta || 0, m: { position: camera.position.clone().add(avanti()), visible: false } }, { daGuerrino: true }); P.t = 1; P.preso = true; P.giu = 1; P.da.copy(BASSA); P.s1 = 1; }
function occhiScena(yaw, pitch) {
  const P = PRESINA, b = P.scossa; io.yaw = yaw; io.pitch = pitch;
  camera.rotation.set(pitch + (Math.random() - 0.5) * 0.04 * b, yaw + (Math.random() - 0.5) * 0.05 * b, 0, 'YXZ'); camera.updateMatrixWorld();
}
PRESINA.mano = function () {
  if (!BRACCIA.dx) return; this.dita(true); maniDavanti(true);
  // tiene l'angolo in basso a destra, anche quando la carta è ancora grande come sul tronco
  const c = this.carta, s = c.scale.x - 1; _mp.set(this.w / 2 * s, -this.h / 2 * s, 0).applyQuaternion(c.quaternion).add(c.position);
  BRACCIA.dx.g.visible = true; BRACCIA.dx.tieni(BRACCIA.presaP, _mp, c.quaternion, BRACCIA.spallaP, BRACCIA.gomitoP);
};
const _mp = new THREE.Vector3();
function aggiornaPresina(dt) {
  const P = PRESINA, c = P.carta;
  // l'uscita: la mano porta giù la foto e la roncola torna su, coi comandi già tuoi
  if (P.t < 0) {
    if (P.fuori >= 0) {
      P.fuori += dt; const k = morbido(0, 0.32, P.fuori); c.position.lerpVectors(P.da, VIA, k); c.rotation.z = -0.05 - 0.5 * k; c.scale.setScalar(P.s1 + (1 - P.s1) * k);
      if (k >= 1) { P.fuori = -1; c.visible = false; P.dita(false); } else P.mano();
    } else if (P.giu > 0) P.giu = Math.max(0, P.giu - dt * 4);
    return;
  }
  if (fase !== 'scena') { P.via(); return; }
  const T = P.t += dt, lascia = () => { P.fuori = 0; P.da.copy(c.position); P.s1 = c.scale.x; }, finita = () => { P.t = -1; fase = 'gioco'; };
  P.scossa = Math.max(0, P.scossa - dt * 2.2);
  if (T < 1) {
    const a = morbido(0, 0.45, T), su = morbido(0.5, 0.95, T);
    io.x = P.x0 + (P.x1 - P.x0) * a; io.z = P.z0 + (P.z1 - P.z0) * a; io.vel = 0;
    camera.position.set(io.x, P.y0 + suoloIo(io.x, io.z) - P.s0, io.z);
    occhiScena(P.yaw0 + (P.yaw1 - P.yaw0) * a, P.pitch0 + (P.pitch1 - P.pitch0) * a + (-0.04 - P.pitch1) * su);
    P.giu = Math.min(1, T / 0.2);
    if (P.giu < 1 && io.roncola) { animaRoncola(dt, false); return; }
    if (RONCOLA) RONCOLA.g.visible = false;
    if (!P.preso) {   // la mano va verso il tronco: la foto è ancora lì
      camera.worldToLocal(P.q.copy(P.f.m.position)); const d = P.q.length(), l = Math.min(0.5, d); P.q.multiplyScalar(l / d); P.s1 = POLAROID.w * l / d / P.w;
      c.visible = false; c.scale.setScalar(P.s1); c.position.lerpVectors(VIA, P.q, morbido(0.16, 0.48, T)); c.rotation.set(0, 0, P.f.m.rotation.z || 0); P.mano();
      if (T > 0.5) { P.preso = true; P.f.m.visible = false; P.da.copy(P.q); suono('foglio', 0.9, 1, 'foglio'); ui.fogli.innerHTML = `Polaroid <b>${io.fogli}</b>/10`; }
      else return;
    }
    c.visible = true; c.position.lerpVectors(P.da, TIENI, su); c.rotation.z = -0.05 * su; c.scale.setScalar(P.s1 + (1 - P.s1) * su); P.mano();
    return;
  }
  P.giu = 1; if (RONCOLA) RONCOLA.g.visible = false;
  if (P.modo === 'guerrino') { scenaGuerrino(T, dt, lascia); return; }
  c.visible = true; c.position.copy(TIENI); c.position.y += Math.sin(T * 2.2) * 0.0015; c.rotation.z = -0.05; c.scale.setScalar(1);
  if (P.modo === 'papi') {   // ti giri tu, con la foto sempre davanti agli occhi; quando la abbassi lui era lì dietro
    if (!P.papi) { P.papi = true; P.yaw2 = io.yaw; P.pitch2 = io.pitch; if (!escePapiDallaFoto()) P.modo = ''; else JUMP.albero = true; }
    if (P.modo) {
      const k = morbido(1.7, 2.65, T), su = Math.atan2(quota(papi.x, papi.z) + 3 - camera.position.y, Math.hypot(papi.x - io.x, papi.z - io.z));
      occhiScena(P.yaw2 + (girato(P.yaw2, P.verso) - P.yaw2) * k, P.pitch2 + (su - P.pitch2) * k);
      c.position.lerpVectors(TIENI, AGLI_OCCHI, 0.42 * k); c.rotation.z = -0.05 * (1 - k);
      if (T > 3) { papi.rot = guardaVerso(io.x, io.z, papi); disegna(papi); papi.g.visible = true; SPETTRO.foto = -1; SPETTRO.tVisto = 0; lascia(); finita(); }
    }
    P.mano(); return;
  }
  P.mano();
  if (T > 2.1) { lascia(); finita(); }
}
function scenaGuerrino(T, dt, lascia) {
  const P = PRESINA, c = P.carta;
  if (T < 3.75) {
    if (!P.girata) { P.girata = true; P.dove = postoGuerrino(); P.yaw0 = io.yaw; P.pitch0 = io.pitch; }
    const g = morbido(1.45, 2.35, T), su = morbido(2.35, 2.85, T), giu = morbido(1.2, 1.6, T);
    occhiScena(P.yaw0 + (girato(P.yaw0, P.dove.yaw) - P.yaw0) * g, P.pitch0 + (-0.04 - P.pitch0) * g);
    c.visible = true; c.scale.setScalar(1); c.position.lerpVectors(TIENI, BASSA, giu).lerp(AGLI_OCCHI, su); c.rotation.z = -0.05 * (1 - su); P.mano();
    if (su >= 1 && !P.messo) {   // coperto dalla foto
      P.messo = true; coda.length = 0; parlando = null; guerrino.mena = false; guerrino.riposo = 0;
      posa(guerrino, P.dove.x, P.dove.z, guardaVerso(io.x, io.z, { x: P.dove.x, z: P.dove.z }));
      recita(guerrino, 'cammina', false, 0.01); guerrino.vel = 0;
      viaPapi(true); papi.stato = 'assente'; papi.prossimo = Math.max(papi.prossimo, tGioco + (VELOCE ? 15 : 45));
    }
    if (P.messo) { disegna(guerrino); guerrino.g.visible = true; }
    return;
  }
  if (!P.botto) { P.botto = true; lascia(); P.scossa = 1; tuono(true); suono('colpo', 1, 0.55, 'papiVersi'); EV.lampo = 1; staticoV = 0.5; }
  if (P.fuori >= 0) { const t = P.t; P.t = -1; aggiornaPresina(dt); P.t = t; }
  occhiScena(io.yaw, -0.04); disegna(guerrino); guerrino.g.visible = true;
  if (!P.detto && T > 4.6) { P.detto = true; dici(BATTUTE.tre[0], 2800); }
  if (P.detto && !P.dato && !parlando && !coda.length && T > 5) { P.dato = true; P.tDato = T; recita(guerrino, 'jab', true, 0.2); dammiRoncola(); dici(BATTUTE.tre[1], 2200); }
  if (P.dato) { P.giu = 1 - morbido(P.tDato + 0.25, P.tDato + 0.7, T); animaRoncola(dt, false); }
  if (P.dato && !parlando && !coda.length && T > P.tDato + 1) {
    P.via(); fase = 'gioco'; guerrino.torna = true; guerrino.tappa = 0; recita(guerrino, 'cammina', false, 0.4); checkpoint();
  }
}
// se ne torna all'albero a piedi; quando non lo vedi più è già lì, e riprende a menare
function tornaGuerrino(dt, t) {
  const tr = alberoDiGuerrino();
  const meta = tr ? [tr.x, tr.z] : [FONTE.x, FONTE.z];
  const arrivato = camminaSu([meta], dt, 1.1, 2);
  disegna(guerrino);
  if (arrivato || (Math.hypot(io.x - guerrino.x, io.z - guerrino.z) > 20 && !inVista(guerrino.x, guerrino.z))) { guerrino.torna = false; guerrinoAllAlbero(t); }
}
function colpisci() {
  if (!io.roncola || !RONCOLA || fase !== 'gioco' || appeso() || !RONCOLA.colpisci()) return;
  suono('fen' + (Math.random() * 3 | 0), 0.8, 0.9 + Math.random() * 0.15, 'roncola');
}
// le mani sulla roccia (mani-greppo.js): cosa stai facendo, e quanto sei avanti con le bracciate
const MANI = creaManiGreppo(THREE, camera);
function muoviMani(dt) {
  if (CADUTA.t >= 0 && CADUTA.stato !== 'scivola') MANI.aggiorna(dt, CADUTA.stato === 'presa' ? 'presa' : 'vuoto', { T: CADUTA.t, presa: MANI.presa + (CADUTA.colpi * 1 - MANI.presa) * Math.min(1, dt * 14) });
  else if (PARETE.su || CADUTA.t >= 0) { const g = inSu(io.x, io.z), k = Math.min(1, dt * 6); MANI.aggiorna(dt, 'parete', { gx: g.x, gz: g.z, p: MANI.k ? MANI.p + (Math.min(4, g.p) - MANI.p) * k : Math.min(4, g.p), presa: PARETE.presa }); }
  else MANI.aggiorna(dt, '');
}
// la roccia è a un palmo: le mani si disegnano nella prima fetta della profondità, sennò ci finiscono dentro
function maniDavanti(si) {
  if (MANI.davanti === si) return; MANI.davanti = si;
  const gl = renderer.getContext();
  for (const g of [RONCOLA.g, BRACCIA.dx?.g]) g?.traverse(o => { if (o.isMesh) { o.onBeforeRender = si ? () => gl.depthRange(0, 0.001) : () => {}; o.onAfterRender = si ? () => gl.depthRange(0, 1) : () => {}; } });
}
function animaRoncola(dt, vero) {
  if (!RONCOLA) return;
  if (!io.roncola) RONCOLA.pulita();
  muoviMani(dt);
  RONCOLA.g.visible = !!io.roncola || MANI.k > 0.02;   // nella destra: il telefono sta nella sinistra (Leo, 16/12)
  RONCOLA.ferro.visible = !!io.roncola;                // senza roncola ti arrampichi a mano nuda
  if (BRACCIA.dx) BRACCIA.dx.g.visible = RONCOLA.g.visible;
  if (!RONCOLA.g.visible) return;
  if (RONCOLA.prenota && (RONCOLA.t < 0 || RONCOLA.t >= RONCOLA.colpo.ancora)) { RONCOLA.prenota = false; colpisci(); }
  RONCOLA.aggiorna(dt, vero, Math.sin(io.dondolo) * 0.012 * Math.min(1, io.vel), colpoContato);
  MANI.roncola(RONCOLA.g); RONCOLA.g.position.y -= MANI_GIU.k * 0.8 + PRESINA.giu * 0.5; maniDavanti(MANI.k > 0);
  if (BRACCIA.dx) BRACCIA.dx.tieni(BRACCIA.presaR, RONCOLA.g.position, RONCOLA.g.quaternion, RONCOLA.spalla, RONCOLA.gomito);
  RONCOLA.scuoti();
}
// la botta: più suoni di Leo uno sull'altro (la roncola, un pugno basso, il tonfo) e il controller che vibra
function suonaBotta(cosa) {
  const n = Math.random() * 12 | 0, morte = cosa === 'morte';
  if (cosa === 'legno') { suono('ron' + n, 1, 0.9 + Math.random() * 0.1, 'roncola'); suono('pug' + n, 0.5, 0.7, 'roncola'); }
  else { suono('ron' + n, 0.75, 0.8, 'roncola'); suono('pug' + n, 1, morte ? 0.5 : 0.62, 'roncola'); suono('colpo', morte ? 1 : 0.7, 0.5, 'roncola'); }
  if (TOCCO) navigator.vibrate?.(morte ? 90 : 45);
  else if (pad.attivo) for (const p of navigator.getGamepads?.() || []) p?.vibrationActuator?.playEffect?.('dual-rumble', { duration: morte ? 260 : 160, strongMagnitude: 1, weakMagnitude: 0.6 })?.catch?.(() => {});
}
// il tronco che la lama trova davanti a te
function troncoATiro() {
  const av = avanti(); let best = null, bd = PORTATA.legno;
  tronchiVicini(io.x + av.x, io.z + av.z, 2.5, tr => {
    const dx = tr.x - io.x, dz = tr.z - io.z, lungo = dx * av.x + dz * av.z, lato = Math.abs(dx * av.z - dz * av.x), d = Math.hypot(dx, dz) - tr.r;
    if (!tr.basso && lungo > 0 && lato < tr.r + 0.35 && d < bd) { bd = d; best = tr; }
  });
  return best;
}
// per la demo (demo-roncola/): Caro che balla fermo davanti a te; due roncolate, va giù, e dopo un po' ne arriva un altro
function provaRoncola(dt, t) {
  const p = caro; if (!p.mixer) return;
  if (PROVA.albero) { if (p.stato !== 'assente') viaFiglio(p, t, 0); return; }   // solo tu e un tronco
  p.botta = Math.max(0, p.botta - dt * 3);
  if (p.stato === 'crolla' ? t - p.tS > 3.5 : p.stato !== 'prova' || Math.hypot(io.x - p.x, io.z - p.z) > 9) {
    const av = avanti(); p.morto = false;
    nasceFiglio(p, { x: io.x + av.x * 1.9, z: io.z + av.z * 1.9 }, t);
    p.vita = 2; passa(p, 'prova', t); recita(p, 'balla2', false, 0.01);
  } else if (p.stato === 'prova') p.rot = guardaVerso(io.x, io.z, p);
}
// davanti a te e a portata di roncola?
function aTiro(x, z, max) {
  const dx = x - io.x, dz = z - io.z, d = Math.hypot(dx, dz), av = avanti();
  return d <= max && (dx * av.x + dz * av.z) / (d || 1) >= 0.45;
}
function colpoAndato() {
  const f = SCONTRO.chi, fumo = FETICCI?.fumo;
  // (Leo, 29/12) nel bosco Papi non si mena: chi ci prova viene divorato, anche se quella era solo un'apparizione
  if (storia !== 'casa' && fumo && fumo.t >= 0 && papi.stato === 'assente' && aTiro(fumo.position.x, fumo.position.z, PORTATA.papi)) {
    posa(papi, fumo.position.x, fumo.position.z, 0); papi.rot = guardaVerso(io.x, io.z, papi); disegna(papi); FETICCI.pulisci(); preso(); return null;
  }
  if (f && f.g.visible && f.stato !== 'crolla' && aTiro(f.x, f.z, PORTATA.figli)) { return feriscoFiglio(f, tGioco); }
  if (!papi.g.visible || papi.rag || !aTiro(papi.x, papi.z, PORTATA.papi)) {
    const ap = BOSSO && BOSSO.APPESI.find(a => a.stato === 'appeso' && aTiro(a.g.position.x, a.g.position.z, PORTATA.figli));
    if (ap) {   // Caro o Bimba sul gancio: dondolano e schizzano
      const dx = ap.g.position.x - io.x, dz = ap.g.position.z - io.z, d = Math.hypot(dx, dz) || 1;
      BOSSO.dondola(ap, dx / d * 3.4, dz / d * 3.4); gore().colpo(_v.set(ap.g.position.x, io_y() - 0.2, ap.g.position.z), dx / d, dz / d, d); suono('gore-carne', 0.9, 0.9, 'gore'); suonaBotta('carne'); return 'carne';
    }
    const tr = troncoATiro(); if (!tr) return null;
    const dx = io.x - tr.x, dz = io.z - tr.z, d = Math.hypot(dx, dz) || 1;
    scuoti(tr, 0.8); suonaBotta('legno');
    gore().schizza(tr.x + dx / d * (tr.r + 0.05), suoloIo(io.x, io.z) + 1.5, tr.z + dz / d * (tr.r + 0.05), dx, dz, 16, 1.2, 0x3a2614, 0.35);   // schegge
    return 'legno';
  }
  if (storia === 'casa') {
    return roncolaBoss();
  } else if (papi.stato !== 'assente' && papi.stato !== 'riflesso') { suonaBotta('carne'); preso(); return null; }
  else return null;
  suonaBotta('carne'); return 'carne';
}

/* ════════ ACHIEVEMENT (trofei.js) ════════ */
function colpoContato() {
  const tr = troncoATiro(), suGuerrino = guerrino.g.visible && aTiro(guerrino.x, guerrino.z, PORTATA.figli), cosa = colpoAndato();
  TROFEI.colpo(cosa, tr, suGuerrino);
  return cosa;
}
const TROFEI = creaTrofei({
  demo: DEMO || !!PROVA.scena, suona: () => suono('foglio', 0.5, 0.7, 'interfaccia'),
  leggi: () => ({
    fase, storia, modo: MODO, morti: io.morti, fogli: io.fogli, tFoglio: io.tFoglio, torcia: io.torcia, batteria: io.batteria, roncola: !!io.roncola, y: suoloIo(io.x, io.z),
    caro: caro.morto, bimba: bimba.morto, boss: BOSS.stato, corndog: presi('corndog'), furia: FURIA.attiva, nascosto: !!io.dentro,
    papi: papi.g.visible ? Math.hypot(papi.x - io.x, papi.z - io.z) : 99,
    cinghiale: cinghiale.attivo ? Math.hypot(cinghiale.x - io.x, cinghiale.z - io.z) : 99,
    guerrino: guerrino.mena && !guerrino.nascosto ? Math.hypot(guerrino.x - io.x, guerrino.z - io.z) : 99,
    parete: PARETE.su, caduta: CADUTA.t >= 0 ? CADUTA.stato : '', squilla: EV.attivo === 'telefono', graffito: vedoGraffito(),
  }),
});
// il gatto sotto al ponte (chicche.js): ci stai davanti, sotto l'arco, e lo guardi
function vedoGraffito() {
  const G = window.__crevil?.GRAFFITO; if (!G) return false;
  _v.set(G.x, G.y, G.z).sub(camera.position); if (Math.abs(_v.y) > 1.6 || _v.length() > 5) return false;
  return (io.torcia || EV.lampo > 0.3) && _v.normalize().dot(camera.getWorldDirection(_vG)) > 0.8;
}
const _vG = new THREE.Vector3();

/* ── il boss: Papi in fondo alla sala. (Leo, 25/12) Ti gira intorno, poi carica dritto, artiglia o ti salta addosso.
   Si vede da come si prepara, e si schiva: se manca resta scoperto, se finisce contro una colonna si pianta.
   Cinque roncolate a segno e crolla. La carica ti prende, artigli e salto prima ti feriscono. Se ti prende, riparti
   fuori dalla porta. Le mosse, il corpo e le cose che volano stanno in boss.js ── */
const BOSS = { vita: 5, get stato() { return BOSSO ? BOSSO.stato : 'fermo'; }, set stato(s) { if (BOSSO) BOSSO.stato = s; }, get t() { return BOSSO ? BOSSO.t : 0; }, set t(v) { if (BOSSO) BOSSO.t = v; } };
let BOSSO = null;
const io_y = () => suoloIo(io.x, io.z) + 1.5, SPINTA_IO = { x: 0, z: 0 };
const VERSI_BOSS = { grugnito: ['papi-grido', 0.6, 0.8], carica: ['papi-grido', 1, 0.9], salto: ['papi-grido', 0.9, 1.05], artiglio: ['fen1', 1, 0.55], urlo: ['papi-urlo', 1, 0.95] };
function preparaBoss() {
  BOSSO = creaBoss(THREE, {
    lampadario: CASA.arredi.LAMP, scuotiCatene: CASA.arredi.impulso, puntaOsso, testaVerso,
    zampata: p => suono('t' + (1 + (Math.random() * 5 | 0)), Math.max(0.15, 1 - Math.hypot(p.x - io.x, p.z - io.z) / 16), 0.5 + Math.random() * 0.1, 'papiPassi'),
    briciole: p => gore().schizza(p.x, p.y, p.z, 0, 0, 5, 0.4, 0x6b655c, 0.35, 6.28),
    ferraglia: k => { for (let i = 0; i < 2; i++) suono('ron' + (Math.random() * 12 | 0), k * 0.8, 0.5 + i * 0.22, 'roncola'); },
    papi, io, CASA, ossa, quatMondo, scena, quota, ps1, candele: CASA.candele,
    vita: () => BOSS.vita, recita: (n, una, fade) => recita(papi, n, una, fade),
    verso: v => { const [n, vol, r] = VERSI_BOSS[v]; versoPapi(n, vol, r * (0.95 + Math.random() * 0.1)); },
    abbagliato: () => io.torcia && papi.vis > 0,
    vel: () => [-Math.sin(io.yaw) * (io.vel > 0.5 ? 1 : 0), -Math.cos(io.yaw) * (io.vel > 0.5 ? 1 : 0)],
    polvere: (x, y, z, dx, dz) => gore().schizza(x, y, z, dx, dz, 40, 1.8, 0x6b655c, 0.6, dx || dz ? 2.4 : 6.28),
    goccia: (x, y, z) => gore().schizza(x, y, z, 0, 1, 1, 0.1, undefined, 0.8, 6.28),
    schianto: k => { suono('giuS', 1, 0.5, 'papiVersi'); suono('ron' + (Math.random() * 12 | 0), k, 0.45, 'roncola'); if (RONCOLA) RONCOLA.trema = Math.max(RONCOLA.trema, 0.075 * k); if (TOCCO) navigator.vibrate?.(80); },
    macerie: () => suono('macerie', 1, 0.94 + Math.random() * 0.12, 'portone'),   // contro una colonna (Leo, 27/12)
    tonfo: () => suono('gore-carne', 0.35, 0.7, 'gore'),
    prendi: () => preso(),
    // stacca Caro o Bimba dal gancio, e dopo il volo il corpo scoppia: sangue sul muro, per terra e su di te
    strappo: (p, nz) => {
      gore().schizza(p.x, p.y, p.z, 0, nz, 90, 3, undefined, 1.1, 3); gore().brandelli(p.x, p.y, p.z, 0, nz, 8, 2.4);
      suono('gore-splatter', 1, 0.85, 'gore'); suono('ron' + (Math.random() * 12 | 0), 0.9, 0.5, 'roncola'); versoPapi('papi-grido', 1, 0.75); RONCOLA.trema = Math.max(RONCOLA.trema, 0.03);
    },
    esplode: (c, nx, nz, muro, addosso) => {
      const G = gore(), d = Math.hypot(io.x - c.x, io.z - c.z);
      G.schizza(c.x, c.y, c.z, nx, nz, 170, 4.6, undefined, 1.5, 6.28); G.schizza(c.x, c.y, c.z, (io.x - c.x) / (d || 1), (io.z - c.z) / (d || 1), 60, 3.6, undefined, 1.2); G.brandelli(c.x, c.y, c.z, nx, nz, 26, 5); G.pozza(c.x + nx * 0.5, c.z + nz * 0.5, 1.3);
      if (d < 5) G.schermo(addosso ? 34 : 16, addosso ? 7 : 4);
      suono('gore-splatter', 1.2, 0.75, 'gore'); suono('gore-carne', 1, 0.6, 'gore'); suono('gore-spruzzo', 1, 0.7, 'gore'); suono('giuS', 1, 0.5, 'papiVersi'); RONCOLA.trema = Math.max(RONCOLA.trema, 0.08); if (TOCCO) navigator.vibrate?.(120);
      const y0 = quota(CASA.x, CASA.z), M = CASA.macchie; if (M) {
        const n = CASA.nMacchia = ((CASA.nMacchia ?? -1) + 1) % 2, t = M.terra[n], m = M.muro[n];
        t.position.set(Math.max(CASA.x - 4.5, Math.min(CASA.x + 4.5, c.x + nx * 0.6)), y0 + PAVIMENTO + 0.016 + n * 0.004, Math.max(CASA.z - 6.4, Math.min(CASA.z + 6.4, c.z + nz * 0.6))); t.rotation.z = Math.random() * 6; t.visible = true;
        if (muro) { m.position.set(muro.x + nx * (0.02 + n * 0.005), Math.max(y0 + 2.1, c.y - 0.5), muro.z + nz * (0.02 + n * 0.005)); m.rotation.y = Math.atan2(nx, nz); m.scale.x = muro.k; m.visible = true; }
      }
      if (addosso) { FERITA.vista.colpo(); FERITA.vista.disegna(0, 1, 1); stendimi(tGioco, papi); }   // questa non ferisce: ammazza
    },
    pulisciMuri: () => { if (CASA.macchie) for (const m of [...CASA.macchie.muro, ...CASA.macchie.terra]) m.visible = false; },
    ferisci: (dx, dz) => {   // il primo colpo ti ferisce e ti sbatte via, il secondo ti prende
      if (FERITA.resta > 0) { preso(); return; }
      ferisci(tGioco, papi); SPINTA_IO.x += dx * 7; SPINTA_IO.z += dz * 7;
    }
  });
  BOSSO.togli = () => --BOSS.vita;
  BOSSO.ferisci = (dx, dz) => { if (FERITA.resta > 0) preso(); else { ferisci(tGioco, papi); SPINTA_IO.x += dx * 5; SPINTA_IO.z += dz * 5; } };
  BOSSO.vita = () => BOSS.vita;
}
// la luce della sala: quante candele sono ancora accese
function luceCasa(dt) {
  const n = CASA.candele.filter(c => c.fiamma.visible).length / CASA.candele.length;
  CASA.luce = (CASA.luce ?? 1) + ((0.3 + 0.7 * n) - (CASA.luce ?? 1)) * Math.min(1, dt * 4); return CASA.luce;
}
/* ── la casa vuota (Leo, 27/12): la porta ti si chiude alle spalle e giri fra i corpi di Caro e Bimba. Toccati tutti e due,
   dalle bocche esce il pulviscolo che in mezzo alla sala si compone in Papi (pulviscolo.js). Se poi muori e riprovi, i corpi
   sono già svegli: appena entri fanno da soli ── */
const ISPEZIONE = { ultimo: 0, svegli: false, toccati: 0 };
let PULVISCOLO = null;
function preparaIspezione() {
  if (!PULVISCOLO) PULVISCOLO = creaPulviscolo(THREE, { scena, scala: () => renderer.getDrawingBufferSize(_v2d).y / (2 * Math.tan(camera.fov * Math.PI / 360)) });
  // la forma: Papi in piedi, fermo
  posa(papi, CASA.x, CASA.z, 0); papiInPiedi(0, ['guardia', 0]); papi.mixer.update(0); papi.g.updateMatrixWorld(true);
  let pelle = null; papi.corpo.traverse(o => { if (o.isSkinnedMesh && (!pelle || o.geometry.attributes.position.count > pelle.geometry.attributes.position.count)) pelle = o; });
  pelle.skeleton.update(); PULVISCOLO.pulisci(); PULVISCOLO.prepara(pelle, papi.g.position); PULVISCOLO.U.centro.value.set(CASA.x, quota(CASA.x, CASA.z) + PAVIMENTO, CASA.z);
  viaPapi(true); papi.stato = 'assente';
  Object.assign(ISPEZIONE, { ultimo: 0, toccati: 0 }); for (const a of BOSSO.APPESI) a.toccato = -1;
}
function davantiAlFiglio() {
  if (storia !== 'casa' || BOSS.stato !== 'ispeziona' || ISPEZIONE.svegli) return null;
  const av = avanti();
  return BOSSO.APPESI.find(a => { const dx = a.g.position.x - io.x, dz = a.g.position.z - io.z, d = Math.hypot(dx, dz) || 1; return a.toccato < 0 && d < 2.1 && (dx * av.x + dz * av.z) / d > 0.5; }) || null;
}
function toccaFiglio(a) {
  const i = BOSSO.APPESI.indexOf(a), dx = a.g.position.x - io.x, dz = a.g.position.z - io.z, d = Math.hypot(dx, dz) || 1;
  a.toccato = 0; ISPEZIONE.toccati++; ISPEZIONE.ultimo = 0; mostra('prendi', false);
  BOSSO.dondola(a, dx / d * 1.1, dz / d * 1.1); PULVISCOLO.esci(i); CASA.luce = 0.3;
  suono('gore-carne', 0.4, 0.75, 'gore'); suono('rantolo', 0.6, i ? 0.8 : 1.05, 'papiVersi'); suono('frasche', 0.5, 0.45, 'papiVersi');
}
function aggiornaIspezione(dt) {
  const A = BOSSO.APPESI, T = BOSS.t; ISPEZIONE.ultimo += dt;
  if (BOSS.stato === 'ispeziona') {
    if (ISPEZIONE.svegli && !CASA.aperta && T > 1.2) for (const a of A) if (a.toccato < 0 && (a === A[0] || A[0].toccato > 0.5)) toccaFiglio(a);
    if (ISPEZIONE.toccati >= A.length && ISPEZIONE.ultimo > 3.4) {
      ISPEZIONE.svegli = true; BOSSO.passa('compone');
      posa(papi, CASA.x, CASA.z, Math.atan2(io.x - CASA.x, io.z - CASA.z)); PULVISCOLO.componi(papi.rot);
      papi.stato = 'boss'; papi.g.visible = true; papi.pres = papi.presV = 1; papi.giu = false; papiInPiedi(0, ['guardia', 0]);
      DISGREGA.t = -1; DISGREGA.dopo = null; DISGREGA.prog.value = 1.05; DISGREGA.alto.value = 5.2; DISGREGA.vento.value.set(1, 0, 0);
      suono('frasche', 0.7, 0.4, 'papiVersi');
    }
  } else {
    DISGREGA.base.value.set(papi.x, papi.g.position.y, papi.z);
    DISGREGA.prog.value = Math.max(0, 1.05 * (1 - Math.max(0, T - 1.9) / 1.6));
    const dx = io.x - papi.x, dz = io.z - papi.z, d = Math.hypot(dx, dz) || 1; if (d < 1.9) { io.x += dx / d * Math.min(1.9 - d, 2 * dt); io.z += dz / d * Math.min(1.9 - d, 2 * dt); spingiFuoriCase(io, 0.35); }   // stavi proprio lì in mezzo: ti scansa
    if (T > 3.9) { DISGREGA.prog.value = 0; svegliaBoss(); }
  }
}
// ce l'hai davanti: comincia la lotta
function svegliaBoss() {
  BOSSO.passa('entra'); papi.stato = 'boss'; papi.visto = true; papi.giu = false;
  const u = recita(papi, 'urlo', true, 0.15); if (u) u.timeScale = 1.1;
  nomeBoss(true); versoPapi('papi-urlo', 1, 1);
}
// subito: senza ispezione, per le pagine di prova
function entraCasa(t, subito) {
  storia = 'casa'; checkpoint(CASA.fuori[0], CASA.fuori[1]);
  if (!BOSSO) preparaBoss();
  calmaPapi(); papi.fissato = false; papi.nervoso = 0; svegliaPapi(); BOSSO.vita = () => BOSS.vita; BOSSO.furie = 0; BOSSO.ispeziona(); SPINTA_IO.x = SPINTA_IO.z = 0; staticoOb = 0;
  gore().pulisciCorpo(papi.g);
  preparaIspezione();
  if (subito || BOSSO.APPESI.length < 2) { posa(papi, CASA.x + 3.1, CASA.z, -Math.PI / 2); mostraPapi(); svegliaBoss(); }
}
// se era crollato, lo scheletro torna al mixer
function svegliaPapi() { if (!papi.rag) return; papi.rag = null; papi.mixer.stopAllAction(); papi.corrente = null; papi.nomeAz = ''; }
function roncolaBoss() {
  const dx = papi.x - io.x, dz = papi.z - io.z, d = Math.hypot(dx, dz) || 1, esito = BOSSO.colpito(dx / d, dz / d);
  if (!esito) return null;
  const v = ossa(papi).Spine.getWorldPosition(new THREE.Vector3()); v.x -= dx / d * 0.4; v.z -= dz / d * 0.4; v.y = Math.min(v.y, io_y() + 0.9);
  if (esito === 'striscio') { gore().schizza(v.x, v.y, v.z, dx / d, dz / d, 10, 1.8); suono('ron' + (Math.random() * 12 | 0), 0.7, 1.2, 'roncola'); return 'legno'; }   // la lama rimbalza sul cappotto
  gore().inzuppa(papi.g, v, 0.6); staticoOb = 0.8;
  if (esito === 'danno') {
    gore().colpo(v, dx / d, dz / d, d); suono('gore-carne', 1, 0.8, 'gore'); suono('gore-spruzzo', 0.7, 0.8, 'gore');
    versoPapi('papi-grido', 1, 0.94 + Math.random() * 0.12);
    suonaBotta('carne'); return 'carne';
  }
  // l'ultima: crolla per davvero, tutto intero, addosso a quello che trova
  papi.g.updateMatrixWorld(true); ragdoll(papi, new THREE.Vector3(dx / d * 4.6, 1.6, dz / d * 4.6));
  papi.rag.fuori = BOSSO.fuori; for (const n in RAGGI_RAG) if (papi.rag.punti[n]) papi.rag.punti[n].r = RAGGI_RAG[n];
  gore().morte(v, dx / d, dz / d, d, () => papi.rag ? papi.rag.punti.Spine2.p : null);
  suono('gore-lama', 1, 0.8, 'gore'); suono('gore-splatter', 1, 0.8, 'gore'); versoPapi('papi-grido', 1, 0.8);
  suonaBotta('morte'); return 'morte';
}
function aggiornaBoss(dt, t) {
  if (CASA.aperta && io.x > CASA.x - 4.4) chiudiPorta();   // la porta ti si chiude alle spalle
  papi.vis = visibileDaMe(papi, 30, 2);
  const d = Math.hypot(io.x - papi.x, io.z - papi.z);
  staticoOb = BOSS.stato === 'carica' ? Math.max(0, 1 - d / 9) * 0.3 : 0;
  BOSSO.aggiorna(dt); if (fase !== 'gioco') return;
  PULVISCOLO.aggiorna(dt, io.torcia ? 0.8 : 0);
  if (BOSS.stato === 'ispeziona' || BOSS.stato === 'compone') { aggiornaIspezione(dt); return; }
  if (BOSS.stato === 'morto') {
    const R = papi.rag;
    if (R && !R.tonfo && R.t > 0.25 && R.punti.Spine2.p.y - suoloIo(CASA.x, CASA.z) < 0.95) {   // tocca terra: trema la sala
      R.tonfo = true; suono('giuS', 1.2, 0.42, 'papiVersi'); suono('gore-carne', 1, 0.5, 'gore'); RONCOLA.trema = 0.09; const q = R.punti.Spine2.p;
      BOSSO.spinta(q.x, q.z, 6, 3); gore().schizza(q.x, q.y, q.z, 0, 1, 60, 2, undefined, 1.2, 6.28); setTimeout(() => { if (papi.rag) gore().pozza(papi.rag.punti.Spine2.p.x, papi.rag.punti.Spine2.p.z, 1.5); }, 700);
    }
  } else if (d < 0.95) { io.x += (io.x - papi.x) / (d || 1) * (0.95 - d); io.z += (io.z - papi.z) / (d || 1) * (0.95 - d); spingiFuoriCase(io, 0.35); }   // non gli passi attraverso
  if (Math.abs(SPINTA_IO.x) + Math.abs(SPINTA_IO.z) > 0.05) { io.x += SPINTA_IO.x * dt; io.z += SPINTA_IO.z * dt; spingiFuoriCase(io, 0.35); const k = Math.exp(-dt * 6); SPINTA_IO.x *= k; SPINTA_IO.z *= k; }
}
/* ── Caro e Bimba appesi ai ganci (appesi.js): si preparano appena arrivano i modelli ── */
function appendiFigli() {
  if (!CASA.gruppo || !caro.mixer || !bimba.mixer) return;
  if (!BOSSO) preparaBoss();
  const A = creaAppesi(THREE, { ps1, ragdoll, passoRag, seguiRag, ossa, quota }), y0 = quota(CASA.x, CASA.z);
  CASA.macchie = { muro: [0, 1].map(() => A.macchia(3, 3.4, true)), terra: [0, 1].map(() => A.macchia(3, 2.8, false)) };
  for (const m of [...CASA.macchie.muro, ...CASA.macchie.terra]) { m.visible = false; scena.add(m); }
  for (const m of CASA.macchie.terra) m.rotation.x = -Math.PI / 2;
  const metti = (nome, p, o, x, y, nz, pezzi) => {
    const c = A.corpo(p, o), dentro = 0.42, z = nz > 0 ? -8 + dentro : 8 - dentro, perno = new THREE.Group();
    c.gruppo.rotation.y = nz > 0 ? 0 : Math.PI; perno.add(c.gruppo); perno.position.set(CASA.x + x, y0 + y, CASA.z + z); scena.add(perno); BOSSO.appendi(perno, c.lungo, nz);
    c.gruppo.updateMatrix(); Object.assign(BOSSO.APPESI[BOSSO.APPESI.length - 1], { nome, toccato: -1, bocca: c.bocca.applyMatrix4(c.gruppo.matrix), verso: c.verso.transformDirection(c.gruppo.matrix) });
    const g = A.gancio(dentro); g.position.copy(perno.position); g.rotation.y = nz > 0 ? 0 : Math.PI; scena.add(g);
    const m = A.macchia(2.9, 3.3, true); m.position.set(CASA.x + x, y0 + y - 0.95, CASA.z + (nz > 0 ? -7.985 : 7.985)); m.rotation.y = nz > 0 ? 0 : Math.PI; scena.add(m);
    const t = A.macchia(1.9, 1.5, false); t.position.set(CASA.x + x, y0 + PAVIMENTO + 0.012, CASA.z + z + nz * 0.25); t.rotation.x = -Math.PI / 2; scena.add(t);
    c.pezzi.forEach((h, i) => { const [px, pz, ry] = pezzi[i]; h.position.set(CASA.x + x + px, y0 + PAVIMENTO + 0.07, CASA.z + z + nz * pz); h.rotation.y = ry; scena.add(h); });
  };
  metti('Caro', caro, { appeso: 'Spine2', taglia: ['LeftForeArm', 'RightLeg'], squarci: [['Spine', 0.17, 0.1], ['Head', 0.1, 0.05]], testa: [0.45, 0, 0.12] }, -1.6, 2.75, 1, [[0.7, 0.75, 0.6], [-0.75, 0.5, 2.3]]);
  metti('Bimba', bimba, { appeso: 'LeftFoot', taglia: ['RightForeArm'], squarci: [['Spine1', 0.22, 0.12], ['Neck', 0.12, 0.03]], testa: null }, 1.6, 3.35, -1, [[-0.8, 0.8, 0.9]]);
}
/* ── il finale: apri la porta, c'è Guerrino e ti porta a farti un Fernet (finale.js) ── */
let FINALE = null;
const MANI_GIU = { ob: 0, k: 0 };
function preparaFinale() {
  if (FINALE) return;
  FINALE = creaFinale(THREE, {
    io, guerrino, papi, CASA, camera, ctx: ascolto.context, uscita: () => ascolto.getInput(), volume: () => mixG('morteIntera') * IMPOSTA.musica,
    carica: caricaCanzone, suolo: suoloIo, spingi: spingiFuoriCase, passo: () => suonoPasso(false), posa, recita, camminaSu, giraVerso, dici, zitto: () => !coda.length && !parlando,
    apriPorta: () => { suono('scricchiolio', 0.5, 0.6, 'papiVersi'); apriPorta(true); },
    scena: () => {   // comandi via, colonna via: resta la notte
      fase = 'finale'; storia = 'fine'; guarisci(); apriTelefono(false); coda.length = 0; parlando = null; staticoOb = 0; EV.attivo = null; EV.nebbia = 0; fermaPioggia();
      io.giu = false; io.alto = 0; io.torcia = true; io.batteria = 1; document.body.classList.add('finale');
      if (MUS.bus) MUS.bus.gain.setTargetAtTime(0, ascolto.context.currentTime, 0.6);
      if (document.pointerLockElement) document.exitPointerLock();
    },
    maniVia: () => { MANI_GIU.ob = 1; },   // telefono e roncola giù: davanti ci passano le Polaroid
    viaDaCasa: () => { viaPapi(true); papi.stato = 'assente'; },
    buio: (o, s) => { ui.buio.style.transition = s ? `opacity ${s}s` : 'none'; ui.buio.style.opacity = o; },
    fine: () => { document.body.classList.remove('finale'); mostra('touch', false); vittoria(); }
  });
  FINALE.prepara();
}
function iniziaFinale() { preparaFinale(); FINALE.inizia(); }
function aggiornaTitoli(dt, t) {
  io.batteria = 1; PONTE_SOTTO = null; MANI_GIU.k += (MANI_GIU.ob - MANI_GIU.k) * Math.min(1, dt * 2.5);
  aggiornaBuio(dt); aggiornaTorcia(dt, t); aggiornaFinale(dt, t); FINALE.aggiorna(dt); aggiornaDialogo(dt);
  if ((tFosso -= dt) < 0) { tFosso = 0.5; if (fosso) fosso.setVolume(Math.max(0, 1 - distFosso(io.x, io.z) / 45) * 0.6 * mixG('fosso')); }
}
// la fine: coi dieci fogli la porta si apre, e dentro c'è Papi
function aggiornaFinale(dt, t) {
  if (!CASA.aperta && storia !== 'casa' && Math.hypot(io.x - CASA.porta[0], io.z - CASA.porta[1]) < 4) {
    if (io.tuttiFogli) apriPorta();
  }
  if (storia === 'caccia' && CASA.aperta && dentroCasa()) entraCasa(t);
  const A = CASA.arredi, dC = Math.hypot(io.x - CASA.x, io.z - CASA.z); A.dentro.visible = dC < 60;
  if (dC < 60) A.aggiorna(dt, CASA.aperta, papi.g.visible && !papi.rag && !(BOSSO && BOSSO.inAria()) ? [[io.x, io.z, 1.7], [papi.x, papi.z, 4.9]] : [[io.x, io.z, 1.7]]);
  A.LAMP.centro(_v); CASA.lume.position.set(_v.x, Math.max(_v.y - 0.5, quota(CASA.x, CASA.z) + 1.2), _v.z); if (!A.LAMP.acceso()) CASA.lume.position.y += 1.6;   // la luce dondola col lampadario
  CASA.lume.intensity = Math.abs(io.x - CASA.x) < 40 && Math.abs(io.z - CASA.z) < 40 ? (A.LAMP.acceso() ? 1.5 : 0.8) * luceCasa(dt) * (5.2 + Math.sin(t * 11) * 0.4 + Math.sin(t * 3.7) * 0.3) : 0;
  if (BOSSO && Math.abs(io.x - CASA.x) < 30) BOSSO.muoviCose(dt);
  if (PULVISCOLO && PULVISCOLO.F.visible) BOSSO.APPESI.forEach((a, i) => {   // le bocche dondolano coi corpi, e mentre esce il corpo trema
    if (a.toccato >= 0 && (a.toccato += dt) < 2.4) BOSSO.dondola(a, Math.sin(a.toccato * 31) * 3 * dt, Math.cos(a.toccato * 27) * 2 * dt);
    a.g.updateMatrixWorld(true); PULVISCOLO.U.bocche.value[i].copy(a.bocca).applyMatrix4(a.g.matrixWorld); PULVISCOLO.U.versi.value[i].copy(a.verso).transformDirection(a.g.matrixWorld);
  });
}

/* ════════ IL GREPPO: SCALARLO, CASCARCI, SALVARSI (Leo, 23/12) ════════
   Contro la parete, tenendo premuto A (Spazio, SALTA), ti arrampichi; se lo lasci resti appeso, all'indietro scendi. Il fiato cala al doppio della corsa e una barra piena basta
   appena per la parete intera. Se finisce a metà, caschi. Quando caschi hai due secondi per premere A a raffica (Spazio, o la
   mano sul telefono): dal ciglio ti tiri su, dalla parete scivoli in piedi fino in fondo. Sennò sei morto. */
const PARETE = { su: false, base: 0, presa: 0, stacco: 0, h: 1.65, saldo: { x: 0, z: 0 } };
const CADUTA = { t: -1, stato: '', da: '', x: 0, y: 0, z: 0, vy: 0, dx: 0, dz: 0, yaw: 0, y0: 0, colpi: 0 };
const SCALATA = { sale: 5.3, pendio: 1.5, lato: 1.2 };           // m/s in verticale (in parete e sul pendio) e di fianco
const QTE = { da: 0.2, a: 2.1, colpi: 7 };                       // (Leo, 25/12) A a raffica: quanti colpi, e fra che secondi della caduta contano
const appeso = () => PARETE.su || CADUTA.t >= 0;
function staccati() { PARETE.su = false; CADUTA.t = -1; finitoQte(); }
/* il quick time (Leo, 29/12): il tasto batte su e giù da solo, da martellare; il vento sale, il cuore accelera, l'occhio si spalanca */
let ventoQte = null;
const suonoQte = (cosa, vol, rate) => suono('qte-' + cosa, vol, rate, 'salto');
function vibraQte(ms, forte, piano) {
  if (TOCCO) navigator.vibrate?.(ms);
  else if (pad.attivo) for (const p of navigator.getGamepads?.() || []) p?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: forte, weakMagnitude: piano })?.catch?.(() => {});
}
function finitoQte() { mostra('qte', false); mostra('vuoto', false); if (ventoQte?.isPlaying) ventoQte.stop(); ventoQte = null; }
// la direzione in cui il terreno sale, e quanto
function inSu(x, z) {
  const gx = (quota(x + 0.4, z) - quota(x - 0.4, z)) / 0.8, gz = (quota(x, z + 0.4) - quota(x, z - 0.4)) / 0.8, p = Math.hypot(gx, gz) || 1e-6;
  return { x: gx / p, z: gz / p, p };
}
// quanti metri di parete ho sotto (verso -1) o sopra (verso 1), seguendo la pendenza finché è ripida
function lungoParete(x, z, verso) {
  const q0 = quota(x, z);
  for (let i = 0; i < 60; i++) {
    const g = inSu(x, z); if (g.p < 1.25 && (verso < 0 || Math.abs(quota(x, z) - q0) > 2 || i > 6)) break;
    x += g.x * 0.25 * verso; z += g.z * 0.25 * verso;
  }
  return Math.abs(quota(x, z) - q0);
}
const vuotoSotto = (x, z) => lungoParete(x, z, -1);
function pareteGreppo(x, z) { const dx = x - GREPPO.x, dz = z - GREPPO.z; return Math.abs(dx) < 32 && dz > 1 && dz < 26; }
// (Leo, 25/12) ci si arrampica su tutto quello che è troppo ripido per camminarci, non solo sulla parete del Greppo: sotto i
// 54° è un pendio, si sale carponi, più piano e con meno fiato, e se ti fermi ti rialzi; sopra è parete, come prima
const RIPIDO = 0.85, PARETE_DA = 1.4;
const quantoParete = p => Math.max(0, Math.min(1, (p - 0.95) / 0.75));
function attaccati() {
  if (sulPonte(io.x, io.z) !== null) return false;
  const q0 = quota(io.x, io.z), g = inSu(io.x, io.z);
  if (quota(io.x + g.x * 1.2, io.z + g.z * 1.2) - q0 < 0.95) return false;   // un gradino non è una salita
  PARETE.h = Math.max(0.7, Math.min(1.8, camera.position.y - q0));
  if (io.giu) accovacciati(false);
  PARETE.su = true; PARETE.base = q0; PARETE.presa = 0; PARETE.stacco = 0; io.vel = 0; apriTelefono(false);
  return true;
}
function staccaMani() { PARETE.su = false; io.passi = 0; io.hGiu = Math.max(0, Math.min(1, (1.65 - PARETE.h) / 0.7)); }   // ti rialzi
// la salita ce l'ho davanti al naso?
function pareteDavanti() {
  const av = avanti();
  return [0.5, 1].some(d => (quota(io.x + av.x * d, io.z + av.z * d) - quota(io.x, io.z)) / d > RIPIDO);
}
function scala(ax, az, dt) {
  const s = Math.sin(io.yaw), c = Math.cos(io.yaw), mx = ax * c + az * s, mz = -ax * s + az * c;
  const g = inSu(io.x, io.z), indietro = Math.min(0, mx * g.x + mz * g.z), su = tieneA() ? 1 : indietro, lato = -mx * g.z + mz * g.x, kp = quantoParete(g.p);
  if (!tieneA() && g.p < PARETE_DA) { staccaMani(); return; }   // sul pendio si sta in piedi: molli A e ti rialzi
  io.fiato = Math.max(0, io.fiato - dt / 9 * (0.6 + 1.4 * kp) * (fiatoDoppio() ? 0.5 : 1));   // in parete il doppio della corsa, anche a stare fermi appesi
  io.recupera = false;
  if (io.fiato < 0.3 && !io.fiatoneFatto) { io.fiatoneFatto = true; suono('fiatone', 0.25, 0.95 + Math.random() * 0.1, 'fiatone'); }
  // si sale a bracciate: uno strappo, una presa
  const mossa = Math.min(1, Math.hypot(su, lato)), prima = Math.floor(PARETE.presa);
  PARETE.presa += dt * 2.4 * mossa;
  if (Math.floor(PARETE.presa) !== prima) { suonoPasso(true); if (Math.random() < 0.5) suono('frasche', 0.18, 1.1 + Math.random() * 0.3, 'salto'); }
  const sale = SCALATA.pendio + (SCALATA.sale - SCALATA.pendio) * kp;
  const strappo = 1 - 0.6 * Math.cos(PARETE.presa * Math.PI * 2), v = su * sale * strappo * dt / Math.max(1, g.p), l = lato * SCALATA.lato * dt;
  const q0 = quota(io.x, io.z), p = { x: io.x + g.x * v - g.z * l, z: io.z + g.z * v + g.x * l };
  tronchiVicini(p.x, p.z, 2, t => {
    const ddx = p.x - t.x, ddz = p.z - t.z, d = Math.hypot(ddx, ddz), m = t.r + 0.32;
    if (d < m && d > 0.0001) { p.x = t.x + ddx / d * m; p.z = t.z + ddz / d * m; }
  });
  spingiFuoriCase(p, 0.35);
  io.x = Math.max(-FERMO_BORDO, Math.min(FERMO_BORDO, p.x)); io.z = Math.max(-FERMO_BORDO, Math.min(FERMO_BORDO, p.z));
  const q = quota(io.x, io.z), qui = inSu(io.x, io.z).p;
  io.vel = Math.abs(q - q0) / Math.max(dt, 1e-4);
  if (qui <= PARETE_DA) { PARETE.saldo.x = io.x; PARETE.saldo.z = io.z; }
  const cima = Math.max(qui, ...[0.7, 1.2].map(d => (quota(io.x + g.x * d, io.z + g.z * d) - q) / d)) < RIPIDO - 0.07;
  if (cima || (su < 0 && q <= PARETE.base + 0.05)) { staccaMani(); io.sfinito = io.fiato <= 0; }
  else if (io.fiato <= 0) {
    io.sfinito = true;
    if (qui < PARETE_DA) staccaMani(); else { PARETE.su = false; if (vuotoSotto(io.x, io.z) > 4) cadi('parete'); else scivola(); return; }
  }
  const onda = Math.sin(PARETE.presa * Math.PI), kq = quantoParete(qui);
  // la testa sta un po' staccata dalla roccia, e ci si riavvicina arrivando in cima; sul pendio sei carponi
  PARETE.stacco += ((PARETE.su ? 0.8 * kq * Math.min(1, lungoParete(io.x, io.z, 1) / 3) : 0) - PARETE.stacco) * Math.min(1, dt * 8);
  if (PARETE.su) PARETE.h += (1.0 + 0.65 * kq - PARETE.h) * Math.min(1, dt * 6);
  const cx = io.x - g.x * PARETE.stacco, cz = io.z - g.z * PARETE.stacco;
  camera.position.set(cx, Math.max(q + PARETE.h, quota(cx, cz) + 0.6) + Math.abs(onda) * 0.05, cz);
  camera.rotation.set(io.pitch, io.yaw, onda * 0.045 * mossa, 'YXZ');
}
function cadi(da = 'ciglio') {
  if (fase !== 'gioco' || CADUTA.t >= 0) return;
  apriTelefono(false);
  const g = inSu(io.x, io.z), p = camera.position;
  Object.assign(CADUTA, { t: 0, stato: 'vuoto', colpi: 0, botta: 0, cuore: 0.12, da, x: p.x, y: p.y, z: p.z, vy: 0, dx: -g.x, dz: -g.z, yaw: io.yaw, pitch: io.pitch });
  io.alto = 0; io.vy = 0; io.vel = 0; io.botta = 0; PARETE.su = false; if (io.giu) { io.giu = false; $('t-giu')?.classList.remove('premuto'); }
  suono('frasche', 0.6, 0.7, 'salto'); ventoQte = suonoQte('vento', 0.8, 1);
}
function scivola() { CADUTA.t = 0; CADUTA.stato = 'scivola'; CADUTA.vy = 0; suono('frasche', 0.6, 0.8, 'salto'); }
// A a raffica: ogni colpo è una manata sulla roccia, all'ultimo ti tieni
function afferra() {
  if (fase !== 'gioco' || CADUTA.stato !== 'vuoto' || CADUTA.t < QTE.da || CADUTA.t > QTE.a) return;
  CADUTA.botta = 1;
  if (++CADUTA.colpi < QTE.colpi) {
    const b = $('qte'); b.classList.remove('colpo'); void b.offsetWidth; b.classList.add('colpo'); clearTimeout(afferra.via); afferra.via = setTimeout(() => b.classList.remove('colpo'), 280);
    suonoQte('mano', 0.75, 0.88 + CADUTA.colpi * 0.055); if (CADUTA.colpi % 2) suono('frasche', 0.22, 1 + CADUTA.colpi * 0.05, 'salto');
    vibraQte(35, 0.35, 0.8);
    return;
  }
  finitoQte();
  suonoQte('presa', 0.95, 1); suonoPasso(true); vibraQte(220, 1, 0.6);
  if (CADUTA.da === 'parete') { io.x = CADUTA.x; io.z = CADUTA.z; scivola(); return; }
  // dal ciglio: la mano prende il bordo, ti giri verso la roccia e ti tiri su
  const S = PARETE.saldo, g = inSu(S.x, S.z);
  Object.assign(CADUTA, { t: 0, stato: 'presa', x: camera.position.x, y: camera.position.y, z: camera.position.z, pitch: camera.rotation.x, rollio: camera.rotation.z, ax: S.x + g.x * 0.8, az: S.z + g.z * 0.8 });
  CADUTA.gira = Math.atan2(-g.x, -g.z);
}
/* ── l'occhio (Leo, 29/12): il campo si apre quando corri e quando ti è addosso, si stringe mentre la tensione sale, si spalanca nel vuoto ── */
const FOV = { base: 70, corsa: 8, caccia: 7, tensione: -7, vuoto: 32 };
const ADDOSSO = ['carica', 'salta', 'furia'], fermoOcchio = matchMedia('(prefers-reduced-motion: reduce)');
function aggiornaFov(dt) {
  let v = FOV.base, svelto = 3.5;
  if (fase === 'pausa') return;
  if (fase === 'gioco' || (fase === 'morto' && CADUTA.t >= 0)) {
    if (CADUTA.t >= 0 && (CADUTA.stato === 'vuoto' || CADUTA.stato === 'morto')) { v += FOV.vuoto * dolce(CADUTA.t / 0.9) - CADUTA.botta * 9; svelto = 14; }
    else if (CADUTA.t >= 0 && CADUTA.stato === 'presa') { v -= 9 * Math.exp(-CADUTA.t * 3); svelto = 16; }
    else {
      if (io.corre) v += FOV.corsa * Math.min(1, io.vel / 4);
      if (papi.g.visible && ADDOSSO.includes(papi.stato)) v += FOV.caccia;
      else if (papi.g.visible && papi.stato !== 'assente') v += FOV.tensione * dolce(REGIA.tensione);
    }
  }
  if (fermoOcchio.matches) v = FOV.base;
  const f = camera.fov + (v - camera.fov) * Math.min(1, dt * svelto);
  if (Math.abs(f - camera.fov) > 0.005) { camera.fov = f; camera.updateProjectionMatrix(); }
}
const dolce = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
function aggiornaCaduta(dt) {
  if (CADUTA.t < 0) return;
  const C = CADUTA, T = C.t += dt;
  if (C.stato === 'vuoto' || C.stato === 'morto') {
    // si casca staccandosi dalla roccia; finché ti puoi salvare il tempo pare più lento
    C.vy += (C.stato === 'vuoto' ? 1.9 : 16) * dt; C.y -= C.vy * dt;
    if (C.stato === 'vuoto' || C.y > quota(C.x, C.z) + 0.5) { const via = C.stato === 'vuoto' ? 1.3 : 2.4; C.x += C.dx * via * dt; C.z += C.dz * via * dt; }
    const terra = quota(C.x, C.z) + 0.4; if (C.y < terra) C.y = terra;
    const k = dolce(T / 0.7), giu = C.da === 'parete' ? 0.55 : -1.15;
    camera.position.set(C.x, C.y, C.z);
    C.botta = Math.max(0, C.botta - dt * 7);
    // ogni manata ti dà uno strattone, da una parte e dall'altra; e più il tempo stringe più tutto trema
    const lato = C.colpi % 2 ? 1 : -1, trema = C.stato === 'vuoto' ? 0.012 * dolce(T / QTE.a) : 0;
    camera.rotation.set(C.pitch + (giu - C.pitch) * k + C.botta * 0.05 + Math.sin(T * 47) * trema, C.yaw + Math.sin(T * 39) * trema, k * 0.3 + C.botta * 0.07 * lato, 'YXZ');
    if (C.stato === 'vuoto') {
      const vale = T >= QTE.da && T <= QTE.a;
      if (vale) { const b = $('qte'), n = tasto('salvati'); if (b.dataset.n !== n) { b.dataset.n = n; b.firstElementChild.textContent = n; } b.style.setProperty('--k', (C.colpi / QTE.colpi).toFixed(3)); b.style.setProperty('--ansia', ((T - QTE.da) / (QTE.a - QTE.da)).toFixed(3)); }
      mostra('qte', vale); mostra('vuoto', true); $('vuoto').style.setProperty('--v', dolce(T / 1.4).toFixed(3));
      if (T > C.cuore) { C.cuore = T + 0.62 - 0.3 * T / QTE.a; suonaBattito(0.5 + 0.5 * T / QTE.a); }
      if (T > QTE.a) { mostra('qte', false); C.stato = 'morto'; C.buio = C.fatto = false; fase = 'morto'; io.morti++; }
    } else {
      if (T > QTE.a + 0.45 && !C.buio) { C.buio = true; finitoQte(); suono('giuS', 0.9, 0.6, 'salto'); ui.buio.style.opacity = 1; }
      if (T > QTE.a + 1.1) { C.t = -1; mostraMorte('Sei cascato dal Vagno Scuro', pesca(BATTUTE.cascato)); }
    }
  } else if (C.stato === 'presa') {
    const gira = Math.atan2(Math.sin(C.gira - C.yaw), Math.cos(C.gira - C.yaw)), kg = dolce(T / 0.4);
    // due bracciate, poi sei sopra
    const k = 0.55 * dolce((T - 0.45) / 0.5) + 0.45 * dolce((T - 1.05) / 0.5), su = suoloIo(C.ax, C.az) + 1.65, scossa = Math.exp(-T * 7) * 0.12;
    // prima su, poi avanti: sennò si passa dentro alla roccia
    const kx = k * k * k, x = C.x + (C.ax - C.x) * kx, z = C.z + (C.az - C.z) * kx;
    if (T > 1.05 && !C.tira) { C.tira = true; suonoPasso(true); }
    io.yaw = C.yaw + gira * kg; io.pitch = C.pitch + (0.35 - C.pitch) * kg - 0.4 * dolce((T - 1.05) / 0.5);
    camera.position.set(x, Math.max(C.y + (su - C.y) * k, quota(x, z) + 0.45) - scossa, z);
    camera.rotation.set(io.pitch, io.yaw, C.rollio * (1 - kg) + Math.sin(T * 40) * scossa * 0.4, 'YXZ');
    if (T > 1.6) { C.t = -1; C.tira = false; io.x = C.ax; io.z = C.az; io.passi = 0; }
  } else if (C.stato === 'scivola') {
    const g = inSu(io.x, io.z); C.vy = Math.min(9, C.vy + 14 * dt);
    const v = C.vy * dt / Math.max(1, g.p); io.x -= g.x * v; io.z -= g.z * v;
    const y = quota(io.x, io.z) + 1.65; camera.position.x += (io.x - g.x * 0.4 - camera.position.x) * Math.min(1, dt * 10); camera.position.z += (io.z - g.z * 0.4 - camera.position.z) * Math.min(1, dt * 10);
    camera.position.y += (y - camera.position.y) * Math.min(1, dt * 12);
    camera.position.y = Math.max(camera.position.y, quota(camera.position.x, camera.position.z) + 0.5);
    camera.rotation.set(io.pitch, io.yaw, camera.rotation.z * (1 - Math.min(1, dt * 6)) + Math.sin(T * 30) * 0.008, 'YXZ');
    if (g.p < 1.2 || T > 4) { C.t = -1; io.botta = 1; io.passi = 0; suono('giuS', 0.55, 0.9, 'salto'); }
  }
}
// lo schermo della morte, per Papi, i figli e il Greppo; in Incubo si ricomincia da capo
function mostraMorte(titolo, frase, cattura = false) {
  $('morte-titolo').textContent = titolo;
  $('morte-frase').textContent = '«' + frase + '»';
  const pena = cattura && !regole().daCapo && CATTURA.pena;
  $('morte-pena').textContent = pena ? `+5 minuti al tempo (${mmss(Math.round(io.tempo))}).` : cattura && !regole().daCapo ? '+5 minuti al tempo.' : '';
  $('riprova').textContent = regole().daCapo ? 'Ricomincia da capo' : "Riprova dall'ultimo checkpoint";
  document.body.classList.add('fuori'); mostra('morte', true);
  if (document.pointerLockElement) document.exitPointerLock();
}

/* ── catturato (Leo, 16/12 e 22/12): chi ti prende, Papi, Caro o Bimba, ti rimanda all'ultimo checkpoint (l'ultima
   Polaroid presa) con cinque minuti in più sul tempo della classifica. (25/12) Torna tutto com'era in quel
   momento: batteria, power-up, carta scoperta, colpi dati a Papi. In Incubo si ricomincia da capo come prima ── */
const PENA_CATTURA = 300;
const CATTURA = { pena: false };
function catturato() {
  CATTURA.pena = false;
  if (regole().daCapo) return;
  io.tempo += PENA_CATTURA;
  // la foto del checkpoint non si tocca: cambiano solo i jumpscare già visti, che non si ripetono
  if (CHECK) { CHECK.spaventi = spaventiVisti(); scriviSalvataggio(); }
  else { const yaw0 = io.yaw, [x, z] = daFonte(0.9, 3.4); io.yaw = Math.atan2(-(x - FONTE.x), -(z - FONTE.z)); checkpoint(x, z); io.yaw = yaw0; }
  CATTURA.pena = true;
}

/* ════════ NORMALE / DIFFICILE / INCUBO (le regole in modi.js) ════════ */
// In Incubo chi muore ricomincia da zero. Ogni difficoltà ha la sua classifica
let MODO = 'normale';
try { MODO = modoValido(localStorage.getItem('residentcrevil.modo')); } catch (e) {}
function regole() { return MODI[MODO]; }
// quando parte la partita: in Incubo i power-up nel bosco non ci sono
function preparaModo() { if (!regole().power) for (const pu of POWER.splice(0)) pu.g.visible = false; }
function mostraModo() {
  const b = $('modo'); if (!b) return;
  b.innerHTML = `Difficoltà: <b>${regole().nome}</b>`;
  b.classList.toggle('difficile', MODO === 'difficile'); b.classList.toggle('incubo', MODO === 'incubo');
  disegnaClassifica($('classifica-menu'));
}
$('modo').addEventListener('click', () => {
  MODO = modoDopo(MODO);
  try { localStorage.setItem('residentcrevil.modo', MODO); } catch (e) {}
  mostraModo();
});
mostraModo();

/* ════════ EVENTI A CASO: NEBBIA FITTA, TEMPORALE, IL TELEFONO CHE SQUILLA ════════ */
// Uno alla volta, ogni due o quattro minuti, solo nel bosco (non nella casa di Papi)
const EV = { prossimo: Infinity, attivo: null, t: 0, fine: 0, nebbia: 0, lampo: 0, tLampo: 0, tuoni: [], pioggia: null, squillo: null, tSquillo: 0 };
function programmaEvento(t) { EV.prossimo = t + (VELOCE ? 25 : 110) + Math.random() * (VELOCE ? 20 : 130); }
function aggiornaEventi(dt, t) {
  if ((storia === 'solo' || storia === 'caccia') && EV.prossimo === Infinity) programmaEvento(t);
  if (!EV.attivo && t > EV.prossimo && (storia === 'solo' || storia === 'caccia') && fase === 'gioco') {
    const scelte = ['nebbia', 'temporale'];
    if (io.fogli >= 5 && !JUMP.telefonata && io.batteria > 0 && !tel.aperto) scelte.push('telefono', 'telefono');   // Papi chiama una volta sola, dopo la quinta Polaroid (Leo, 29/12)
    lanciaEvento(scelte[Math.random() * scelte.length | 0], t);
  }
  // nebbia: sale in otto secondi, resta, se ne va
  const vuoleNebbia = EV.attivo === 'nebbia' && t < EV.fine ? 1 : 0;
  EV.nebbia += (vuoleNebbia - EV.nebbia) * Math.min(1, dt / 6);
  if (EV.attivo === 'temporale') aggiornaTemporale(dt, t);
  if (EV.attivo === 'telefono') aggiornaSquillo(dt, t);
  // il lampo: un colpo di luce che si spegne in fretta
  EV.lampo = Math.max(0, EV.lampo - dt * 6);
  if (EV.attivo && t > EV.fine && EV.nebbia < 0.02 && (EV.attivo !== 'temporale' || !EV.tuoni.length)) { EV.attivo = null; fermaPioggia(); programmaEvento(t); }
}
function lanciaEvento(cosa, t) {
  EV.attivo = cosa; EV.t = t;
  if (cosa === 'nebbia') { EV.fine = t + 60 + Math.random() * 40; }
  if (cosa === 'temporale') { EV.fine = t + 70 + Math.random() * 40; EV.tLampo = t + 4; avviaPioggia(); }
  if (cosa === 'telefono') { JUMP.telefonata = true; EV.fine = t + 12; EV.tSquillo = 0; tel.tDis = 0; didascalia(`${tasto('telefono')} per rifiutare.`, 4500); }
}
// il temporale: la registrazione di Leo in loop (pioggia, vento, tuoni lontani) e lampi col tuono che arriva dopo.
// La scarico quando parte la partita; se non c'è ancora, pioggia finta (rumore filtrato)
function caricaTempesta() {
  for (const n of ['tempesta', 'tuono1', 'tuono2']) if (!buf[n]) caricaAudio.load('sfx/' + n + '.mp3', b => { buf[n] = b; }, undefined, () => {});
}
function avviaPioggia() {
  const ctx = ascolto.context;
  if (buf.tempesta) {
    const s = ctx.createBufferSource(); s.buffer = buf.tempesta; s.loop = true; s.loopStart = 0.06; s.loopEnd = buf.tempesta.duration - 0.06;
    const g = ctx.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(0.9 * mixG('temporale'), ctx.currentTime, 2.5);
    s.connect(g).connect(ascolto.getInput()); s.start(0, Math.random() * 120);
    EV.pioggia = { s, g, vol: 0.9 }; return;
  }
  const len = ctx.sampleRate * 3, b = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let u = 0; for (let i = 0; i < len; i++) { u = u * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = u; } }
  const s = ctx.createBufferSource(); s.buffer = b; s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2200; f.Q.value = 0.4;
  const g = ctx.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(0.32 * mixG('temporale'), ctx.currentTime, 2.5);
  s.connect(f).connect(g).connect(ascolto.getInput()); s.start();
  EV.pioggia = { s, g, vol: 0.32 };
}
function fermaPioggia() {
  if (!EV.pioggia) return;
  const { s, g } = EV.pioggia, ctx = ascolto.context;
  g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(0, ctx.currentTime, 2);
  setTimeout(() => { try { s.stop(); } catch (e) {} }, 9000);
  EV.pioggia = null;
}
function aggiornaTemporale(dt, t) {
  if (t > EV.fine && EV.pioggia) fermaPioggia();
  if (t < EV.fine && t > EV.tLampo) {
    EV.tLampo = t + 6 + Math.random() * 10;
    EV.lampo = 1; if (FETICCI && !alSicuro() && papi.stato === 'assente' && !fumoInGiro()) FETICCI.lampo(); setTimeout(() => { EV.lampo = Math.max(EV.lampo, 0.7); }, 140);
    EV.tuoni.push(t + 0.6 + Math.random() * 2.6);
  }
  EV.tuoni = EV.tuoni.filter(q => { if (t < q) return true; tuono(); return false; });
}
// vicino = il botto della sorpresa di Guerrino: addosso, più forte e più secco
function tuono(vicino = false) {
  const ctx = ascolto.context, vero = buf[Math.random() < 0.5 ? 'tuono1' : 'tuono2'];
  if (vero) {
    const s = ctx.createBufferSource(); s.buffer = vero; s.playbackRate.value = vicino ? 1.1 : 0.88 + Math.random() * 0.2;
    const g = ctx.createGain(); g.gain.value = (vicino ? 1.5 : 0.55 + Math.random() * 0.35) * mixG('tuoni');
    s.connect(g).connect(ascolto.getInput()); s.start(); return;
  }
  const n = ctx.sampleRate * 4, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  let u = 0;
  for (let i = 0; i < n; i++) {
    const tt = i / ctx.sampleRate, inv = Math.min(1, tt / 0.04) * Math.exp(-tt * 1.1) * (1 + 0.6 * Math.sin(tt * 7) * Math.sin(tt * 2.3));
    u += ((Math.random() * 2 - 1) - u) * 0.035; d[i] = u * 9 * inv;
  }
  const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = 0.8 + Math.random() * 0.3;
  const g = ctx.createGain(); g.gain.value = 0.9 * mixG('tuoni');
  s.connect(g).connect(ascolto.getInput()); s.start();
}
// il telefono squilla: si sente da lontano (Papi arriva prima); aprendolo lo zittisci
function aggiornaSquillo(dt, t) {
  if (t > EV.fine || tel.aperto || io.batteria <= 0) {
    EV.fine = Math.min(EV.fine, t); if (!tel.aperto) tel.tDis = 0; return;
  }
  if ((EV.tSquillo -= dt) <= 0) { EV.tSquillo = 2.2; squilla(); }
  if (storia === 'caccia' && papi.stato === 'assente') papi.prossimo = Math.min(papi.prossimo, t + 4);
}
function squilla() {
  const ctx = ascolto.context, ora = ctx.currentTime;
  for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) {
    const o = ctx.createOscillator(), g = ctx.createGain(), t0 = ora + k * 0.5 + i * 0.07;
    o.type = 'square'; o.frequency.value = i % 2 ? 1180 : 880;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.05 * mixG('squillo'), t0 + 0.005); g.gain.setValueAtTime(0.05 * mixG('squillo'), t0 + 0.06); g.gain.linearRampToValueAtTime(0, t0 + 0.068);
    o.connect(g).connect(ascolto.getInput()); o.start(t0); o.stop(t0 + 0.08);
  }
}

/* ════════ STATI DEL GIOCO ════════ */
const PRESA = { t: -1, luce: new THREE.PointLight(0xc8d8b0, 0, 4, 1.6) };
PRESA.luce.position.set(0, -0.15, -0.05); camera.add(PRESA.luce);
function preso() {
  if (fase !== 'gioco' || CADUTA.t >= 0) return;
  esciNascosto(); nomeBoss(false);
  staccati();
  fase = 'morto'; io.morti++; apriTelefono(false); catturato();
  // dove sta lui: se sei di spalle (o di lato) la visuale ti viene girata a forza
  const a = Math.atan2(-(papi.x - io.x), -(papi.z - io.z));
  let dy = a - io.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  Object.assign(PRESA, { t: 0, yaw0: io.yaw, dy, pitch0: io.pitch, dietro: Math.abs(dy) > 1.1, fatto: false, guarda: 0, mira: 0, x0: papi.x, z0: papi.z, y0: papi.g.position.y });
  PRESA.giro = PRESA.dietro ? 0.34 : 0.18; PRESA.luce.position.set(0, -0.15, -0.05);
  papi.g.visible = true; papi.pres = papi.presV = 1; papi.vel = 5; papi.stato = 'preso'; papi.nervoso = 0; papi.buio = false;
  if (RONCOLA.g) RONCOLA.g.visible = false; if (BRACCIA.dx) BRACCIA.dx.g.visible = false; $('hud').style.opacity = 0;   // restate solo tu e lui
  recita(papi, 'avanza', false, 0.22);   // dalla corsa, le braccia avanti: ti afferra
  PRESA.neb0 = scena.fog.density; PRESA.torcia0 = torcia.intensity;
  suono('espiro', 1, 1, 'jumpscare');   // niente cigolio (Leo, 23/12)
}
/* ════════ PAPI CHE SI DISGREGA (Leo, 16/12) ════════
   Quando non ti sta dando la caccia (se ne va, o si è arreso) e tu lo segui o gli vai troppo vicino, non scappa
   e non si teletrasporta: si sfalda in una nube di polvere scura che il vento si porta via. Poi torna, ma lontano
   e fuori vista, come sempre. La stessa cosa nel jumpscare della prima Polaroid: te lo trovi alle spalle e,
   appena lo vedi, si disfa. */
const DISGREGA = { prog: { value: 0 }, base: { value: new THREE.Vector3() }, vento: { value: new THREE.Vector3(1, 0, 0) }, alto: { value: 5 },
  t: -1, tPolvere: 0, DURATA: 2.1, CODA: 3.4, punti: null, semi: 1500, grani: 8, sbuffi: 260, dopo: null };
// quando parte ogni granello: dal lato da cui tira il vento e dalla testa in giù, come lo shader (shaderSfalda)
function chiaveDisgrega(x, y, z) {
  const b = DISGREGA.base.value, w = DISGREGA.vento.value;
  const k = Math.min(1, Math.max(0, 0.5 - ((x - b.x) * w.x + (z - b.z) * w.z) * 0.25)) * 0.5 + Math.min(1, Math.max(0, (y - b.y) / DISGREGA.alto.value)) * 0.5;
  return k * 0.62 + Math.random() * 0.38;
}
// fumo e cenere (Leo, 22/12: prima erano quadratoni): migliaia di granelli da un pixel e qualche sbuffo morbido,
// mossi tutti nello shader da un vento a vortici. Qui si scrive solo da dove partono
function preparaPolvere() {
  const D = DISGREGA, n = D.semi * D.grani + D.sbuffi, g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  // seme: quando parte (s), quanto vive (s), caso, grandezza dello sbuffo in metri (0 = granello)
  g.setAttribute('seme', new THREE.BufferAttribute(new Float32Array(n * 4), 4));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { t: { value: 0 }, vento: D.vento, base: D.base, forza: { value: 1 }, scala: { value: 300 }, nebbiaC: { value: NEBBIA }, nebbiaD: { value: 0.03 }, luce: { value: 0 } },
    vertexShader: `attribute vec4 seme; varying float vA, vT, vF, vS; uniform float t, scala, nebbiaD, forza; uniform vec3 vento, base;
      vec3 vortici(vec3 q, float s) { return vec3(sin(q.y * 1.7 + s) + sin(q.z * 2.9 - s * 1.3), 0.6 * sin(q.x * 2.1 + s * 0.8) + 0.4 * sin(q.z * 3.7 + s), sin(q.x * 1.9 - s * 0.9) + sin(q.y * 3.1 + s * 1.1)); }
      void main() {
        float e = t - seme.x, k = e / seme.y; vT = seme.z; vS = seme.w;
        if (e < 0.0 || k >= 1.0) { vA = 0.0; gl_PointSize = 0.0; gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        // si stacca piano, poi il vento se lo prende
        float corsa = (0.35 * e + 0.55 * e * e) * (0.7 + 0.6 * seme.z) * forza;
        vec3 q = position - base;
        vec3 p = position + vento * corsa + vec3(0.0, 0.18 * e + 0.1 * e * e, 0.0) + vortici(q + vento * corsa * 0.6, t * 1.4) * (0.05 + 0.2 * min(e, 2.0)) * min(1.0, e * 1.5);
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        bool fumo = seme.w > 0.0;
        gl_PointSize = fumo ? seme.w * (1.0 + 1.3 * e) * scala / -mv.z : clamp(0.007 * scala / -mv.z, 1.0, 1.7);
        vA = min(1.0, e * (fumo ? 1.8 : 7.0)) * (1.0 - k) * (1.0 - k * 0.5) * (fumo ? 0.2 * smoothstep(0.6, 2.0, -mv.z) : 0.55);
        float fd = nebbiaD * -mv.z; vF = 1.0 - exp(-fd * fd); }`,
    fragmentShader: `varying float vA, vT, vF, vS; uniform vec3 nebbiaC; uniform float luce, t;
      float caso(vec2 q) { return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        float a = vA; vec3 c = vec3(0.035 + vT * 0.06) * (1.0 + luce * 2.2);
        if (vS > 0.0) {   // lo sbuffo: tondo, sfilacciato e con la grana
          vec2 q = gl_PointCoord - 0.5; float r = length(q) * 2.0, ang = atan(q.y, q.x);
          r += 0.16 * sin(ang * 3.0 + vT * 40.0) + 0.1 * sin(ang * 5.0 - vT * 70.0 + t);
          a *= smoothstep(1.0, 0.1, r) * (0.55 + 0.45 * caso(floor(gl_FragCoord.xy) + floor(t * 12.0)));
          c = vec3(0.05 + vT * 0.03) * (1.0 + luce * 1.6);
        }
        if (a <= 0.004) discard;
        gl_FragColor = vec4(mix(c, nebbiaC, vF * 0.6), a); }`
  });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.visible = false; p.renderOrder = 2; scena.add(p);   // il fumo sempre davanti al corpo che si sfalda
  D.punti = p;
}
// il vento della notte: da ovest-sud-ovest, un po' più forte col temporale; mai dritto in faccia a te
function ventoDisgrega() {
  const w = new THREE.Vector3(0.93, 0, -0.37);
  const dx = io.x - papi.x, dz = io.z - papi.z, l = Math.hypot(dx, dz) || 1;
  if ((w.x * dx + w.z * dz) / l > 0.6) w.set(-dz / l, 0, dx / l).multiplyScalar(Math.sign(w.x * -dz + w.z * dx) || 1).add(new THREE.Vector3(-dx / l * 0.4, 0, -dz / l * 0.4)).normalize();
  return w;
}
function disgregaPapi(t, dopo = null) {
  if (!papi.corpo || papi.stato === 'disgrega') return;
  if (!DISGREGA.punti) preparaPolvere();
  papi.stato = 'disgrega'; papi.vel = 0; papi.nervoso = 0; papi.tronco = null;
  DISGREGA.t = 0; DISGREGA.dopo = dopo; DISGREGA.prog.value = 0.001;
  DISGREGA.base.value.set(papi.x, quota(papi.x, papi.z), papi.z);
  DISGREGA.vento.value.copy(ventoDisgrega());
  DISGREGA.alto.value = papi.testa ? Math.max(1.5, papi.testa.getWorldPosition(_vl).y - quota(papi.x, papi.z) + 0.5) : 5;
  spargiPolvere();
  // il suono: un soffio di frasche basso e lungo, come una folata
  suono('frasche', 0.55, 0.45, 'papiVersi');
}
// la polvere nasce dalla pelle di Papi, nella posa in cui l'hai beccato
function spargiPolvere() {
  const D = DISGREGA;
  let pelle = null; papi.corpo.traverse(o => { if (o.isSkinnedMesh && (!pelle || o.geometry.attributes.position.count > pelle.geometry.attributes.position.count)) pelle = o; });
  papi.g.updateMatrixWorld(true);
  const G = D.punti.geometry, P = G.attributes.position.array, S = G.attributes.seme.array, v = new THREE.Vector3(), nv = pelle ? pelle.geometry.attributes.position.count : 0;
  let k = 0;
  const metti = (x, y, z, vita, grande) => {
    P.set([x, y, z], k * 3); S.set([(1 - chiaveDisgrega(x, y, z)) * D.DURATA, vita, Math.random(), grande], k * 4); k++;
  };
  for (let i = 0; i < D.semi; i++) {
    if (pelle) { pelle.getVertexPosition(Math.random() * nv | 0, v); v.applyMatrix4(pelle.matrixWorld); }
    else v.set(papi.x + (Math.random() - 0.5), quota(papi.x, papi.z) + Math.random() * 5, papi.z + (Math.random() - 0.5));
    for (let j = 0; j < D.grani; j++) metti(v.x + (Math.random() - 0.5) * 0.14, v.y + (Math.random() - 0.5) * 0.14, v.z + (Math.random() - 0.5) * 0.14, 1 + Math.random() * Math.random() * 2.4, 0);
    if (i < D.sbuffi) metti(v.x, v.y, v.z, 1.6 + Math.random() * 1.6, 0.3 + Math.random() * 0.5);
  }
  G.attributes.position.needsUpdate = G.attributes.seme.needsUpdate = true;
  D.tPolvere = 0; D.punti.visible = true;
}
function aggiornaDisgrega(dt) {
  const D = DISGREGA;
  if (papiAllaTorcia()) dt *= 2;   // allo sfarfallio dura la metà (Leo, 23/12)
  const T = papi.mat, tr = DISGREGA.prog.value > 0;
  if (T.length && T[0].transparent !== tr) for (const m of T) m.transparent = tr;
  if (!D.punti || !D.punti.visible) return;
  if (D.t >= 0 && papi.stato !== 'disgrega') { D.t = -1; D.prog.value = 0; D.dopo = null; }   // l'ha interrotto qualcos'altro (presa, morte, boss)
  if (D.t >= 0) {
    D.t += dt;
    D.prog.value = Math.min(1.05, D.t / D.DURATA);
    if (D.prog.value >= 1.05) {
      D.t = -1; D.prog.value = 0;
      viaPapi(true); papi.stato = 'assente'; papi.tronco = null;
      if (D.dopo) D.dopo(); D.dopo = null;
    }
  }
  D.tPolvere += dt;
  if (D.tPolvere > D.DURATA + D.CODA) { D.punti.visible = false; return; }
  const u = D.punti.material.uniforms;
  u.t.value = D.tPolvere; u.forza.value = EV.attivo === 'temporale' ? 1.6 : 1;
  u.scala.value = renderer.getDrawingBufferSize(_v2d).y / (2 * Math.tan(camera.fov * Math.PI / 360));
  u.nebbiaD.value = scena.fog.density || 0.03;
  u.luce.value = io.torcia && !papi.buio && !papiOmbra() ? Math.max(0, Math.min(1, (12 - Math.hypot(io.x - papi.x, io.z - papi.z)) / 8)) : 0;
}
const _v2d = new THREE.Vector2();

// Lo vedo DAVVERO? (Leo, 16/12) Nell'inquadratura e senza niente in mezzo: terreno, case, ponti, tronchi, pietre e cespugli.
// Basta un pezzo di lui scoperto (testa, petto o gambe). Serve alla disgregazione e ai jumpscare.
const _vl = new THREE.Vector3();
function lineaLibera(x, y, z) {
  const ox = io.x, oz = io.z, oy = suoloIo(io.x, io.z) + 1.65 - io.hGiu * 0.7;
  const dx = x - ox, dz = z - oz, d = Math.hypot(dx, dz) || 1;
  const passi = Math.ceil(d / 1.5);
  for (let i = 1; i < passi; i++) {
    const k = i / passi, px = ox + dx * k, pz = oz + dz * k, h = oy + (y - oy) * k;
    if (quota(px, pz) > h - 0.05 || sulPonte(px, pz) > h || dentroCase(px, pz)) return false;
  }
  let libera = true;
  const visti = new Set();
  for (let i = 0; i <= Math.ceil(d / 6) && libera; i++) {
    const k = Math.min(1, i * 6 / d);
    tronchiVicini(ox + dx * k, oz + dz * k, 4, tr => {
      if (!libera || visti.has(tr)) return; visti.add(tr);
      const s = ((tr.x - ox) * dx + (tr.z - oz) * dz) / (d * d);
      if (s <= 0.01 || s >= 1 - 0.3 / d) return;
      const cx = ox + dx * s, cz = oz + dz * s, off = Math.hypot(tr.x - cx, tr.z - cz);
      if (tr.basso) { if (off < tr.r && oy + (y - oy) * s - quota(cx, cz) < tr.r * 0.9) libera = false; }
      else if (off < tr.r * 1.3 + 0.05) libera = false;   // il tronco disegnato è più largo di quello che urta
    });
  }
  if (!libera) return false;
  // i cespugli: alti più o meno quanto la loro scala; coprono Papi accovacciato, non in piedi
  const mx = Math.min(ox, x) - 2, Mx = Math.max(ox, x) + 2, mz = Math.min(oz, z) - 2, Mz = Math.max(oz, z) + 2;
  for (const c of CESPUGLI) {
    if (c[0] < mx || c[0] > Mx || c[1] < mz || c[1] > Mz) continue;
    const s = ((c[0] - ox) * dx + (c[1] - oz) * dz) / (d * d);
    if (s <= 0.02 || s >= 0.98) continue;
    const cx = ox + dx * s, cz = oz + dz * s;
    if (Math.hypot(c[0] - cx, c[1] - cz) < 0.9 * c[2] && oy + (y - oy) * s - quota(cx, cz) < 1.1 * c[2]) return false;
  }
  return true;
}
function vedoPapi() {
  if (!papi.g.visible || papi.pres < 0.05 || papi.stato === 'assente' || !papi.testa) return 0;
  const d = Math.hypot(papi.x - io.x, papi.z - io.z);
  if (d > 45) return 0;
  papi.testa.getWorldPosition(_vl);
  const suolo = quota(papi.x, papi.z), alto = Math.max(0.8, _vl.y - suolo);
  let meglio = 0;
  for (const f of [1, 0.6, 0.25]) {
    const y = suolo + alto * f;
    _v.set(papi.x + (_vl.x - papi.x) * f, y, papi.z + (_vl.z - papi.z) * f).project(camera);
    if (_v.z > 1 || Math.abs(_v.x) > 0.97 || Math.abs(_v.y) > 0.97) continue;
    const q = 1 - Math.abs(_v.x) * 0.5;
    if (q > meglio && lineaLibera(papi.x + (_vl.x - papi.x) * f, y, papi.z + (_vl.z - papi.z) * f)) meglio = q;
  }
  return meglio;
}
// Il verde degli occhi sullo schermo (Leo, 23/12): lo conta la scheda video mentre li disegna (occlusion query), quindi
// tronchi, fronde, nebbia e la sua stessa testa contano come si vedono. La risposta arriva qualche fotogramma dopo
function contaVerde(s) {
  const gl = renderer.getContext(), U = s.userData; let q = null, corre = false;
  U.verde = false; U.disegnato = -9;
  s.onBeforeRender = () => {
    const f = renderer.info.render.frame;
    if (f - U.disegnato > 3) { U.verde = false; if (q) { gl.deleteQuery(q); q = null; } }   // era fuori campo: riparto da capo
    U.disegnato = f;
    if (q && gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) { U.verde = !!gl.getQueryParameter(q, gl.QUERY_RESULT); gl.deleteQuery(q); q = null; }
    if (!q) { q = gl.createQuery(); corre = true; gl.beginQuery(gl.ANY_SAMPLES_PASSED, q); }
  };
  s.onAfterRender = () => {
    if (corre) { gl.endQuery(gl.ANY_SAMPLES_PASSED); corre = false; }
  };
}
// Ma un puntino disegnato non è un puntino che si vede: annegato nella nebbia, mangiato dal retino a 15 bit o coperto dal
// telefono la scheda lo conta lo stesso, e il fischio partiva a vuoto. Quindi dopo aver disegnato il fotogramma rileggo i
// pixel attorno agli occhi e cerco il verde che stacca dallo sfondo. La lettura è asincrona: arriva un paio di fotogrammi dopo
const VERDE = { visto: false, quanto: 0, d: 50, stacco: 20, attesa: null, box: null, tela: null };
const _pv = [new THREE.Vector3(), new THREE.Vector3()], LATO_V = 96, _pixV = new Uint8Array(LATO_V * LATO_V * 4), _pixT = new Uint8Array(8);
const verdeVisto = () => VERDE.visto;
// dove cadono i due occhi sullo schermo (o sull'acqua, nel riflesso) e quanto sono grandi, in pixel della tela
function puntiVerdi(W, H) {
  const acqua = RIFLESSO.t >= 0 && RIFLESSO.forza.value > 0.02, occhi = papi.occhi || [], f = renderer.info.render.frame;
  if (!acqua && !occhi.some(s => s.visible && f - s.userData.disegnato <= 1)) return null;
  const punti = [];
  for (let i = 0; i < 2; i++) {
    const p = _pv[i];
    if (acqua) { pupilla(i ? 1 : -1, p); p.y = 2 * FONTE.yAcqua - p.y; } else p.copy(occhi[i].position);
    const d = Math.max(0.1, p.distanceTo(camera.position)); p.project(camera);
    if (p.z > 1 || Math.abs(p.x) > 1.02 || Math.abs(p.y) > 1.02) continue;
    const x = (p.x * 0.5 + 0.5) * W, y = (p.y * 0.5 + 0.5) * H;
    if (copertoDallaCarta(p)) continue;
    punti.push({ occhio: acqua ? null : occhi[i], x, y, nx: p.x, ny: p.y, d, r: acqua ? 3.5 : Math.min(24, occhi[i].scale.x * 0.5 / d / Math.tan(camera.fov * Math.PI / 360) * H / 2 + 1) });
  }
  return punti.length ? punti : null;
}
// la Polaroid appena presa, in grande davanti a tutto
function copertoDallaCarta(p) {
  const c = PRESINA.carta; if (!c?.visible) return false;
  const l = camera.worldToLocal(_vl.set(p.x, p.y, 0.5).unproject(camera)), k = c.position.z / l.z;
  return Math.abs(l.x * k - c.position.x) < PRESINA.w * c.scale.x / 2 && Math.abs(l.y * k - c.position.y) < PRESINA.h * c.scale.x / 2;
}
function contaPixelVerdi(b) {
  const verde = k => _pixV[k + 1] - Math.max(_pixV[k], _pixV[k + 2]);
  let fondo = 0, n = 0;
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) if (!x || !y || x === b.w - 1 || y === b.h - 1) { fondo += verde((y * b.w + x) * 4); n++; }
  fondo = Math.max(0, fondo / n);
  let max = 0;
  b.punti.forEach((p, i) => {
    if (p.occhio && !p.occhio.userData.verde) return;      // dietro a un tronco: se lì c'è del verde, è erba
    if (b.tel && _pixT[i * 4 + 3] > 100) return;   // dietro alla mano col telefono
    for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) if (Math.hypot(b.x + x + 0.5 - p.x, b.y + y + 0.5 - p.y) <= p.r) max = Math.max(max, verde((y * b.w + x) * 4) - fondo);
  });
  return max;
}
// subito dopo aver disegnato il fotogramma, finché i pixel sono ancora lì
function misuraVerde() {
  const V = VERDE, gl = renderer.getContext(), gT = rendTel.getContext(), W = canvas.width, H = canvas.height;
  if (V.attesa) {
    const st = gl.clientWaitSync(V.attesa, 0, 0);
    if (st === gl.TIMEOUT_EXPIRED) return;
    gl.deleteSync(V.attesa); V.attesa = null;
    const b = V.box;
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, V.pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, _pixV, 0, b.w * b.h * 4); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    if (b.tel) { gT.bindBuffer(gT.PIXEL_PACK_BUFFER, V.pboT); gT.getBufferSubData(gT.PIXEL_PACK_BUFFER, 0, _pixT); gT.bindBuffer(gT.PIXEL_PACK_BUFFER, null); }
    const max = contaPixelVerdi(b);
    V.max = max; V.visto = max >= V.stacco; V.quanto = Math.max(0, Math.min(1, (max - V.stacco) / (85 - V.stacco))); V.d = b.punti[0].d;
  }
  const punti = fase === 'gioco' || fase === 'steso' || fase === 'scena' || (fase === 'morto' && PRESA.t >= 0 && !PRESA.fatto) ? puntiVerdi(W, H) : null;
  if (!punti) { V.visto = false; V.quanto = 0; return; }
  const mx = punti.reduce((a, p) => a + p.x, 0) / punti.length, my = punti.reduce((a, p) => a + p.y, 0) / punti.length;
  const mezzo = Math.min(LATO_V / 2, Math.ceil(Math.max(...punti.map(p => Math.max(Math.abs(p.x - mx), Math.abs(p.y - my)) + p.r)) + 3));
  const x = Math.max(0, Math.floor(mx - mezzo)), y = Math.max(0, Math.floor(my - mezzo)), w = Math.min(W, Math.floor(mx + mezzo)) - x, h = Math.min(H, Math.floor(my + mezzo)) - y;
  if (w < 3 || h < 3) { V.visto = false; V.quanto = 0; return; }
  const tela = (g, chi, byte) => { V[chi] = V[chi] || g.createBuffer(); g.bindBuffer(g.PIXEL_PACK_BUFFER, V[chi]); g.bufferData(g.PIXEL_PACK_BUFFER, byte, g.STREAM_READ); };   // memoria nuova a ogni lettura: la scheda non aspetta
  tela(gl, 'pbo', _pixV.length); gl.readPixels(x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  const tel3d = TEL3D.g.visible;
  if (tel3d) {
    const cT = rendTel.domElement; tela(gT, 'pboT', 8);
    punti.forEach((p, i) => gT.readPixels(Math.min(cT.width - 1, Math.max(0, (p.nx * 0.5 + 0.5) * cT.width | 0)), Math.min(cT.height - 1, Math.max(0, (p.ny * 0.5 + 0.5) * cT.height | 0)), 1, 1, gT.RGBA, gT.UNSIGNED_BYTE, i * 4));
    gT.bindBuffer(gT.PIXEL_PACK_BUFFER, null); gT.flush();
  }
  V.box = { x, y, w, h, punti, tel: tel3d };
  V.attesa = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
}
function aggiornaVistaPapi(dt) {
  if ((papi.tVL = (papi.tVL || 0) - dt) > 0) return;
  papi.tVL = 0.1;
  const via = (papi.stato === 'disgrega' && DISGREGA.prog.value > 0.5) || papi.stato === 'riflesso';
  papi.visLibera = via ? 0 : vedoPapi();
}

// se non ti caccia e lo segui (o gli vai sotto), si disfa. Chiamata dalla caccia ogni fotogramma
function seguiPapi(dt, t, d, pausa) {
  const tranquillo = papi.stato === 'fugge' || (papi.stato === 'arrende' && papi.tArr > 0.9);
  const px = papi.ioPrima || [io.x, io.z]; papi.ioPrima = [io.x, io.z];
  if (!tranquillo || !(papi.visLibera > 0)) { papi.tSegui = Math.max(0, (papi.tSegui || 0) - dt); return false; }
  const ux = (papi.x - io.x) / (d || 1), uz = (papi.z - io.z) / (d || 1);
  const verso = ((io.x - px[0]) * ux + (io.z - px[1]) * uz) / Math.max(dt, 1e-4);   // quanto vai verso di lui (m/s)
  papi.tSegui = verso > 1.2 ? (papi.tSegui || 0) + dt : Math.max(0, (papi.tSegui || 0) - dt * 0.5);
  if (d < 12 || papi.tSegui > 2.5) {
    disgregaPapi(t, () => { sparisce(t, Math.max(pausa, 35)); papi.tSegui = 0; });
    return true;
  }
  return false;
}

/* ════════ I JUMPSCARE (Leo, 16-17/12) ════════
   Ognuno succede una volta sola per partita (JUMP finisce nel salvataggio):
   - spalle:   alla prima Polaroid te lo trovi alle spalle; appena lo vedi si disfa.
   - albero:   la Polaroid infestata (POLAROID_INFESTATA, su un albero): nella foto c'è lui sullo sfondo, e quando la
               foto sparisce è là davvero, oltre il tronco.
   - torcia:   dopo la 3ª Polaroid, a caso con la torcia accesa: tre sfarfallii, fra il secondo e il terzo lui arriva nel buio.
   - riflesso: la prima volta che ti affacci sulla vasca della Fonticella, nell'acqua c'è il suo riflesso chino su di te.
   - guerrino: la seconda volta che torni alla Fonticella c'è Papi di spalle al posto di Guerrino; ti avvicini e diventa lui. */
const JUMP = { torcia: false, quandoTorcia: -1, riflesso: false, guerrino: false, ritorni: 0, lontano: false, albero: false, telefonata: false };
const SPETTRO = { attesa: -1, tipo: '', tVisto: 0, tFermo: 0, posto: null, foto: -1 };
const POLAROID_INFESTATA = { n: -1 };   // la Polaroid nel bosco (la 7ª casella, quella del ragazzo fra le frasche) se è su un albero
function sceltaInfestata() {
  if (POLAROID_INFESTATA.n >= 0) return POLAROID_INFESTATA.n;
  for (const n of [6, 5, 2, 1]) { const f = FOGLI.find(f => f.n === n); if (f && f.albero) return POLAROID_INFESTATA.n = n; }
  return POLAROID_INFESTATA.n = -2;
}
function preparaApparizione(tipo = 'spalle', posto = null) {
  if (papi.stato !== 'assente' || !papi.corpo || SCONTRO.chi || alSicuro()) return false;
  SPETTRO.attesa = tipo === 'albero' ? 2.3 : 0.6; SPETTRO.tipo = tipo; SPETTRO.posto = posto;
  return true;
}
function postoLibero(x, z) {
  if (dentroCase(x, z) || distFosso(x, z) < 1.5 || alSicuro(x, z) || Math.abs(x) > LIMITE - 3 || Math.abs(z) > LIMITE - 3) return false;
  let urta = false; tronchiVicini(x, z, 2, tr => { if (Math.hypot(tr.x - x, tr.z - z) < tr.r + 0.7) urta = true; });
  return !urta;
}
function postoAlleSpalle() {
  const av = avanti(), base = Math.atan2(av.x, av.z) + Math.PI;
  // lontano (Leo, 22/12: da vicino, tutto intero, non fa paura); solo se è tutto fitto si avvicina
  let meglio = null, meno = 9;
  for (let k = 0; k < 90; k++) {
    const a = base + (Math.random() - 0.5) * (k < 45 ? 0.7 : 1.6), d = (k < 60 ? 9.5 : 7) + Math.random() * 4;
    const x = io.x + Math.sin(a) * d, z = io.z + Math.cos(a) * d;
    if (!inVista(x, z, 2) && postoLibero(x, z) && lineaLibera(x, quota(x, z) + 3.8, z) && lineaLibera(x, quota(x, z) + 1.6, z)) { const n = coperture(x, z); if (!n) return { x, z }; if (n < meno) { meno = n; meglio = { x, z }; } }
  }
  return meglio;
}
// davanti a te, a un paio di metri (lo sfarfallio della torcia)
function postoAUnPasso() {
  const av = avanti(), base = Math.atan2(av.x, av.z);
  for (let k = 0; k < 20; k++) {
    const a = base + (Math.random() - 0.5) * 0.5, d = 2.5 + Math.random() * 0.4;
    const x = io.x + Math.sin(a) * d, z = io.z + Math.cos(a) * d;
    if (postoLibero(x, z) && lineaLibera(x, quota(x, z) + 3.5, z)) return { x, z };
  }
  return null;
}
// niente fronde in mezzo: qualche raggio vero contro il bosco disegnato, alla testa, al petto e ai fianchi
const _raggio = new THREE.Raycaster(), _rg = new THREE.Vector3();
function coperture(x, z) {
  let coperti = 0;
  const d = Math.hypot(x - io.x, z - io.z) || 1, lx = -(z - io.z) / d * 0.5, lz = (x - io.x) / d * 0.5, y = quota(x, z);
  const vicini = BLOCCHI.filter(b => Math.hypot(b.userData.cx - (x + io.x) / 2, b.userData.cz - (z + io.z) / 2) < 45);
  _v.set(io.x, suoloIo(io.x, io.z) + 1.65 - io.hGiu * 0.7, io.z);
  for (const [k, h] of [[0, 4], [0, 2.8], [1, 3], [-1, 3]]) {
    _rg.set(x + lx * k, y + h, z + lz * k).sub(_v); const l = _rg.length();
    _raggio.set(_v, _rg.normalize()); _raggio.near = 0.3; _raggio.far = l - 0.3;
    if (_raggio.intersectObjects(vicini, true).length) coperti += h === 4 ? 3 : 1;
  }
  return coperti;
}
/* la Polaroid infestata (Leo, 22 e 29/12): la figura nella foto è Papi vero, stessa posa, disegnato dal gioco (strumenti:
   vedi REWORK.md). Appena prendi la foto si sceglie dove sta lui nel bosco, fuori dallo schermo; la scena è in PRESINA */
const _of = new THREE.Vector3();
function postoFoto() {
  const av = avanti(), base = Math.atan2(av.x, av.z);
  // fuori dal cerchio della torcia ma dentro lo schermo (Leo, 22/12); a destra o a sinistra, tanto ti giri
  // (Leo, 29/12) sta nel mondo come tutto il resto: quindi lo metto dove non lo coprono nemmeno le fronde
  let meglio = null, meno = 9, prove = 0;
  const da = 0.6, a1 = 2.6;
  for (let k = 0; k < 240; k++) {
    // abbastanza lontano da starci tutto; nessun tronco davanti, né alla testa né ai fianchi
    const a = base + (k % 160 < 110 ? -1 : 1) * (da + Math.random() * (a1 - da)), d = (k < 160 ? 9 : 7) + Math.random() * 3.5;
    const x = io.x + Math.sin(a) * d, z = io.z + Math.cos(a) * d, y = quota(x, z), lx = Math.cos(a) * 0.6, lz = -Math.sin(a) * 0.6;
    if (!postoLibero(x, z) || Math.abs(y - quota(io.x, io.z)) > 1.6) continue;
    if (lineaLibera(x, y + 3.8, z) && lineaLibera(x, y + 1.2, z) && lineaLibera(x + lx, y + 2, z + lz) && lineaLibera(x - lx, y + 2, z - lz)) {
      const n = coperture(x, z); if (!n) return { x, z };
      if (n < meno) { meno = n; meglio = { x, z }; }
      if (++prove > 50) break;
    }
  }
  return meno < 3 ? meglio : null;
}
function escePapiDallaFoto() {
  if (papi.stato !== 'assente' || !papi.corpo || SCONTRO.chi || alSicuro()) return false;
  const p = postoFoto(); if (!p) return false;
  PRESINA.verso = Math.atan2(io.x - p.x, io.z - p.z);
  SPETTRO.tipo = 'albero'; compareFermo(p);
  papi.g.visible = false; SPETTRO.foto = 0;
  return true;
}
function compareFermo(posto) {
  posa(papi, posto.x, posto.z, 0); papi.rot = guardaVerso(io.x, io.z, papi); disegna(papi);
  papi.g.visible = true; papi.pres = papi.presV = 1; papi.andatura = ''; papi.nervoso = 0;
  // la torcia: chino su di te, la faccia all'altezza della tua. Gli altri: in piedi, una sagoma nera con gli occhi accesi
  papi.buio = SPETTRO.tipo !== 'torcia';
  if (papi.buio) papiInPiedi(0.01); else papiGiu(0.01);
  papi.mixer.update(0.02); testaVerso(papi.buio ? 0.06 : 0.22);
  FETICCI?.pulisci();   // mai due Papi insieme
  papi.stato = 'apparizione'; SPETTRO.colpo = false; SPETTRO.tVisto = 0; SPETTRO.tFermo = 0;
  aspettoPapi(0);   // annerito e con gli occhi già dal primo fotogramma
}
// [il colpo, quando si sfalda]: secondi da quando lo vedi
const TEMPI_APPARIZIONE = { spalle: [0.05, 1.3], torcia: [0, 0.275], albero: [0.5, 1.9] };
function finitoSpavento(t) { if (storia === 'caccia') papi.prossimo = Math.max(papi.prossimo, t + 30); }
function aggiornaApparizione(dt, t) {
  aggiornaSfarfallio(dt, t);
  // uscito dalla foto è un'ombra: un chiarore appena dietro di lui, sul bosco, la stacca dal buio
  const dallaFoto = SPETTRO.tipo === 'albero' && papi.g.visible && (papi.stato === 'apparizione' || (papi.stato === 'disgrega' && !!DISGREGA.dopo));
  if (PRESA.t < 0) {
    PRESA.luce.intensity = dallaFoto ? 13 : 0;
    if (dallaFoto) {
      const l = Math.hypot(io.x - papi.x, io.z - papi.z) || 1;
      PRESA.luce.position.copy(camera.worldToLocal(_vl.set(papi.x - (io.x - papi.x) / l * 1.5, papi.g.position.y + 2.6, papi.z - (io.z - papi.z) / l * 1.5)));
    }
  }
  aggiornaRiflesso(dt, t);
  aggiornaGuerrinoFinto(dt, t);
  if (SPETTRO.attesa >= 0) {
    if ((SPETTRO.attesa -= dt) > 0) return;
    SPETTRO.attesa = -1;
    if (papi.stato !== 'assente') return;
    const posto = postoAlleSpalle();
    if (posto) compareFermo(posto);
    return;
  }
  if (papi.stato !== 'apparizione') return;
  SPETTRO.tFermo += dt;
  const d = Math.hypot(io.x - papi.x, io.z - papi.z);
  giraVerso(guardaVerso(io.x, io.z, papi), dt, 3, papi); disegna(papi);
  // alle spalle: se te ne vai senza girarti, ti viene dietro senza che tu lo veda
  if (SPETTRO.tipo === 'spalle' && d > 24 && !inVista(papi.x, papi.z, 2)) { const p = postoAlleSpalle(); if (p) { posa(papi, p.x, p.z, papi.rot); disegna(papi); } }
  // il tempo parte da quando lo vedi davvero: non al buio dello sfarfallio, non dietro la foto della Polaroid
  const [colpo, via] = TEMPI_APPARIZIONE[SPETTRO.tipo] || TEMPI_APPARIZIONE.spalle;
  if (papi.visLibera > 0 && SFARFALLA.t < 0) SPETTRO.tVisto += dt;
  if (SPETTRO.tVisto > colpo && !SPETTRO.colpo) {
    SPETTRO.colpo = true;
    if (SPETTRO.tipo === 'torcia') suono('espiro', 1, 1, 'jumpscare');   // un espiro rauco in faccia, niente cigolio (Leo, 23/12)
    else { suono('timpano', 1, 1, 'jumpscare'); versoPapi('frasche', 1, 0.5); }
  }
  if (SPETTRO.tVisto > via && SPETTRO.foto < 0) {
    disgregaPapi(t, () => finitoSpavento(t));
  } else if (SPETTRO.tFermo > 40 && !inVista(papi.x, papi.z, 2)) { viaPapi(true); papi.stato = 'assente'; }   // non ti sei mai girato: peccato
}

// ── la torcia: tre sfarfallii; fra il secondo e il terzo lui arriva nel buio ──
const SFARFALLA = { t: -1, fattore: 1, messo: false };
const TEMPI_SFARFALLA = [[0, 0.1, 0], [0.1, 0.3, 1], [0.3, 0.44, 0], [0.44, 0.62, 1], [0.62, 1.3, 0]];   // [da, a, accesa]
function aggiornaSfarfallio(dt, t) {
  if (SFARFALLA.t < 0) {
    SFARFALLA.fattore = 1;
    if (JUMP.torcia || io.fogli < 3 || fase !== 'gioco' || (storia !== 'solo' && storia !== 'caccia')) return;
    if (JUMP.quandoTorcia < 0) { JUMP.quandoTorcia = t + (VELOCE ? 8 : 40 + Math.random() * 150); return; }
    if (t < JUMP.quandoTorcia || !io.torcia || papi.stato !== 'assente' || SCONTRO.chi || alSicuro() || SPETTRO.attesa >= 0) return;
    SFARFALLA.t = 0; SFARFALLA.messo = false;
    return;
  }
  SFARFALLA.t += dt;
  const f = TEMPI_SFARFALLA.find(([a, b]) => SFARFALLA.t >= a && SFARFALLA.t < b);
  SFARFALLA.fattore = f ? f[2] : 1;
  // la luce torna e lui è lì, nello stesso fotogramma (Leo, 22/12): prima, al buio, non c'è niente
  if (SFARFALLA.t >= 1.3) {
    SFARFALLA.t = -1; SFARFALLA.fattore = 1;
    const p = papi.stato === 'assente' ? postoAUnPasso() : null;
    if (p) { SPETTRO.tipo = 'torcia'; compareFermo(p); JUMP.torcia = true; }
    else JUMP.quandoTorcia = t + 30;   // niente spazio davanti: ci riprova più tardi
    aggiornaTorcia(0, t);
  }
}

// ── il riflesso nella vasca della Fonticella ──
// Papi lo disegno solo in una tela vista da sotto l'acqua (la camera specchiata sul pelo dell'acqua), e la tela
// la stendo sull'acqua come un'ombra: nel bosco non c'è, nell'acqua sì.
const RIFLESSO = { t: -1, forza: { value: 0 }, rt: null, cam: null, velo: null, R: new THREE.Matrix4() };
function preparaRiflesso() {
  if (RIFLESSO.velo || !FONTE.velo) return;
  RIFLESSO.cam = new THREE.PerspectiveCamera(); RIFLESSO.cam.matrixAutoUpdate = false; RIFLESSO.cam.matrixWorldAutoUpdate = false;
  RIFLESSO.rt = new THREE.WebGLRenderTarget(16, 16);
  RIFLESSO.velo = FONTE.velo;
  RIFLESSO.velo.material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { tela: { value: RIFLESSO.rt.texture }, ris: { value: new THREE.Vector2(1, 1) }, forza: RIFLESSO.forza, tempo: { value: 0 },
      occhioA: { value: new THREE.Vector2(-99, -99) }, occhioB: { value: new THREE.Vector2(-99, -99) }, cielo: { value: new THREE.Color(0.2, 0.23, 0.26) } },
    vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    // l'acqua riflette il cielo grigio della nebbia, e lui ci sta in mezzo come una sagoma nera con due puntini verdi
    fragmentShader: `uniform sampler2D tela; uniform vec2 ris, occhioA, occhioB; uniform float forza, tempo; uniform vec3 cielo;
      void main() { vec2 onda = vec2(sin(gl_FragCoord.y * 0.6 + tempo * 2.5) * 1.2, 0.0); vec2 uv = (gl_FragCoord.xy + onda) / ris;
        float a = texture2D(tela, uv).a;
        vec3 c = mix(cielo, vec3(0.008, 0.01, 0.009), a);
        float o = max(0.0, 1.0 - min(length(gl_FragCoord.xy + onda - occhioA), length(gl_FragCoord.xy + onda - occhioB)) / 1.8);
        c = mix(c, vec3(0.45, 1.0, 0.4), o);
        gl_FragColor = vec4(c, forza * (0.55 + 0.45 * a) + o * forza); }`
  });
  RIFLESSO.velo.visible = false;
}
// quanto sei lontano dal bordo della vasca (2,2 × 1 m), e il punto d'acqua più vicino a te
function inVasca() {
  const c = Math.cos(FONTE.rot), s = Math.sin(FONTE.rot), dx = io.x - FONTE.x, dz = io.z - FONTE.z;
  return [dx * c - dz * s, dx * s + dz * c];
}
function dallaVasca() { const [lx, lz] = inVasca(); return Math.hypot(Math.max(0, Math.abs(lx) - 1.1), Math.max(0, Math.abs(lz) - 0.5)); }
function acquaVicina() {
  const [lx, lz] = inVasca(), [x, z] = daFonte(Math.max(-0.95, Math.min(0.95, lx)), Math.max(-0.35, Math.min(0.35, lz)));
  return [x, z];
}
function aggiornaRiflesso(dt, t) {
  if (RIFLESSO.t < 0) {
    if (JUMP.riflesso || fase !== 'gioco' || !FONTE.velo || (storia !== 'fonte' && storia !== 'solo' && storia !== 'caccia')) return;
    // da qualunque lato della vasca (Leo, 22/12): conta quanto sei vicino al bordo, non al centro
    if (dallaVasca() > 1.05 || io.pitch > -0.5 || papi.stato !== 'assente' || !papi.corpo) return;
    const [ax, az] = acquaVicina(); _vl.set(ax, FONTE.yAcqua, az).project(camera);
    if (_vl.z > 1 || Math.abs(_vl.x) > 0.6 || Math.abs(_vl.y) > 0.8) return;
    // ti sei affacciato: lui è chino sulla vasca dall'altra parte, e lo vedi solo nell'acqua
    preparaRiflesso();
    JUMP.riflesso = true; RIFLESSO.t = 0;
    const dx = FONTE.x - io.x, dz = FONTE.z - io.z, l = Math.hypot(dx, dz) || 1;
    // in piedi oltre la vasca, alla distanza giusta perché la sua faccia cada in mezzo all'acqua
    const e = suoloIo(io.x, io.z) + 1.65 - io.hGiu * 0.7 - FONTE.yAcqua, oltre = Math.max(2, Math.min(7, (4.2 - (FONTE.yAcqua - quota(FONTE.x, FONTE.z))) * l / Math.max(0.3, e) - l + 1.2));
    posa(papi, FONTE.x + dx / l * oltre, FONTE.z + dz / l * oltre, 0); papi.rot = guardaVerso(io.x, io.z, papi); disegna(papi);
    papi.pres = papi.presV = 1; papi.andatura = ''; papi.stato = 'riflesso';
    papiInPiedi(0.01); papi.mixer.update(0); papi.g.visible = false;
    RIFLESSO.velo.visible = true;
    return;
  }
  RIFLESSO.t += dt;
  if (papi.stato !== 'riflesso') { RIFLESSO.t = -1; RIFLESSO.velo.visible = false; RIFLESSO.forza.value = 0; return; }
  // resta finché lo guardi (Leo, 22/12): se ne va solo quando i suoi occhi, nell'acqua, ti escono dallo schermo
  pupilla(-1, _vl).add(pupilla(1, _of)).multiplyScalar(0.5); _vl.y = 2 * FONTE.yAcqua - _vl.y; _vl.project(camera);
  const fuori = _vl.z > 1 || Math.abs(_vl.x) > 0.98 || Math.abs(_vl.y) > 0.94, via = fuori || dallaVasca() > 1.8;
  RIFLESSO.forza.value = fuori ? 0 : via ? Math.max(0, RIFLESSO.forza.value - dt * 4) : Math.min(0.85, RIFLESSO.t / 1.0 * 0.85);
  if (via && RIFLESSO.forza.value <= 0) {
    RIFLESSO.t = -1; RIFLESSO.velo.visible = false; papi.g.visible = false; papi.stato = 'assente'; papi.pres = papi.presV = 0;
    finitoSpavento(t);
  }
}
// chiamata subito prima di disegnare il bosco: la tela del riflesso con la camera specchiata
function disegnaRiflesso() {
  if (RIFLESSO.t < 0 || !RIFLESSO.rt) return;
  const sz = renderer.getDrawingBufferSize(_v2d);
  if (RIFLESSO.rt.width !== sz.x || RIFLESSO.rt.height !== sz.y) RIFLESSO.rt.setSize(sz.x, sz.y);
  RIFLESSO.velo.material.uniforms.ris.value.copy(sz); RIFLESSO.velo.material.uniforms.tempo.value = tGioco;
  const w = FONTE.yAcqua, c = RIFLESSO.cam;
  RIFLESSO.R.set(1, 0, 0, 0, 0, -1, 0, 2 * w, 0, 0, 1, 0, 0, 0, 0, 1);
  camera.updateMatrixWorld();
  c.matrixWorld.multiplyMatrices(RIFLESSO.R, camera.matrixWorld); c.matrixWorldInverse.copy(c.matrixWorld).invert();
  c.projectionMatrix.copy(camera.projectionMatrix); c.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
  const prima = renderer.getRenderTarget(), alfa = renderer.getClearAlpha(); renderer.getClearColor(_cRif);
  // gli occhi, specchiati sul pelo dell'acqua, in pixel della tela
  const U = RIFLESSO.velo.material.uniforms;
  [U.occhioA, U.occhioB].forEach((u, i) => {
    pupilla(i ? 1 : -1, _vl); _vl.y = 2 * w - _vl.y; _vl.project(camera);
    u.value.set((_vl.x * 0.5 + 0.5) * sz.x, (_vl.y * 0.5 + 0.5) * sz.y);
  });
  papi.g.visible = true;
  renderer.setRenderTarget(RIFLESSO.rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(papi.g, c);
  renderer.setRenderTarget(prima); renderer.setClearColor(_cRif, alfa);
  papi.g.visible = false;
}
const _cRif = new THREE.Color();

// ── Papi al posto di Guerrino (la seconda volta che torni alla Fonticella) ──
const MATERIALIZZA = { prog: { value: 1 }, base: { value: new THREE.Vector3() }, vento: { value: new THREE.Vector3(1, 0, 0) }, alto: { value: 1.8 } };
const FINTO = { fase: '', t: 0 };
function aggiornaGuerrinoFinto(dt, t) {
  const dF = Math.hypot(io.x - FONTE.x, io.z - FONTE.z);
  if (storia === 'solo' || storia === 'caccia') {
    if (dF > 60) JUMP.lontano = true;
    else if (JUMP.lontano && dF < 30) { JUMP.lontano = false; JUMP.ritorni++; }
  }
  if (!FINTO.fase) {
    if (JUMP.guerrino || JUMP.ritorni < 2 || !guerrino.mixer || dF < 22 || dF > 30 || papi.stato !== 'assente' || SCONTRO.chi || coda.length || parlando) return;
    // Papi prende il posto di Guerrino: seduto sulla vasca come lui, grande come lui, con la sua stessa seduta
    // (Leo, 22/12). Guerrino sparisce (e smette di menare: non si deve sentire)
    JUMP.guerrino = true; FINTO.fase = 'papi'; FINTO.t = 0; FINTO.mena = guerrino.mena;
    guerrino.nascosto = true; guerrino.mena = false;
    posa(papi, SEDILE[0], SEDILE[1], 0); papi.rot = FONTE.rot; disegna(papi);
    papi.g.visible = true; papi.pres = papi.presV = 1; papi.andatura = ''; papi.stato = 'finto';
    if (papi.az.seduto) { papi.corpo.scale.setScalar(guerrino.scala); recita(papi, 'seduto', false, 0.01); papi.g.position.y = quota(FONTE.x, FONTE.z); }
    else papiGiu(0.01);
    return;
  }
  FINTO.t += dt;
  if (FINTO.fase === 'papi' && papi.stato !== 'finto') { FINTO.fase = ''; papi.corpo.scale.setScalar(papi.scala); guerrino.nascosto = false; guerrino.mena = FINTO.mena; return; }   // interrotto (morte, presa)
  const d = Math.hypot(io.x - papi.x, io.z - papi.z);
  if (FINTO.fase === 'papi') {
    if ((d < 6 && papi.visLibera > 0) || FINTO.t > 90) {
      // ti avvicini: Papi si sfalda e dalla stessa polvere viene su Guerrino
      FINTO.fase = 'morph'; FINTO.t = 0;
      guerrino.x = papi.x; guerrino.z = papi.z; guerrino.rot = papi.rot; disegna(guerrino);
      MATERIALIZZA.base.value.set(guerrino.x, quota(guerrino.x, guerrino.z), guerrino.z); MATERIALIZZA.prog.value = 0;
      guerrino.nascosto = false;
      // anche lui seduto sulla vasca, dov'era Papi
      if (papi.az.seduto) { recita(guerrino, 'stanco', false, 0.01); guerrino.rot = FONTE.rot; disegna(guerrino); guerrino.g.position.y = quota(FONTE.x, FONTE.z); }
      disgregaPapi(t, () => { papi.corpo.scale.setScalar(papi.scala); finitoSpavento(t); });
      DISGREGA.vento.value.set(0, 1, 0);   // qui la polvere sale, non va via di lato
    }
  } else if (FINTO.fase === 'morph') {
    MATERIALIZZA.prog.value = Math.min(1, Math.max(0, (FINTO.t - 0.5) / 1.6));
    guerrino.corpo.traverse(o => { if (o.isMesh) o.material.transparent = MATERIALIZZA.prog.value < 1; });
    if (FINTO.t > 2.3) { FINTO.fase = 'parla'; FINTO.t = 0; MATERIALIZZA.prog.value = 1; dici('Hai gli occhi strani, gli occhi di chi ha accettato la morte.', 5200); }
  } else if (FINTO.fase === 'parla') {
    if (!papi.az.seduto) { giraVerso(guardaVerso(io.x, io.z), dt, 3); disegna(guerrino); }
    if (FINTO.t > 6) { FINTO.fase = ''; guerrino.mena = FINTO.mena; guerrino.prossimo = t + 1; if (papi.az.seduto) recita(guerrino, 'cammina', false, 0.6); }
  }
}
// il codice della disgregazione (lo stesso per Papi che si disfa e per Guerrino che si rifà, al contrario)
function shaderSfalda(sh, U, inverso) {
  sh.uniforms.disProg = U.prog; sh.uniforms.disBase = U.base; sh.uniforms.disVento = U.vento; sh.uniforms.disAlto = U.alto;
  sh.vertexShader = 'varying vec3 disW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n\tdisW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  sh.fragmentShader = `float caso3(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float fumo(vec3 p) {
	vec3 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f);
	return mix(mix(mix(caso3(i), caso3(i + vec3(1, 0, 0)), f.x), mix(caso3(i + vec3(0, 1, 0)), caso3(i + vec3(1, 1, 0)), f.x), f.y),
		mix(mix(caso3(i + vec3(0, 0, 1)), caso3(i + vec3(1, 0, 1)), f.x), mix(caso3(i + vec3(0, 1, 1)), caso3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
` + 'float disA = 1.0;\nuniform float disProg, disAlto;\nuniform vec3 disBase, disVento;\nvarying vec3 disW;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
	if (${inverso ? 'disProg < 1.0' : 'disProg > 0.0'}) {
		vec3 dq = disW - disBase;
		float dk = clamp(0.5 - dot(dq.xz, disVento.xz) * 0.25, 0.0, 1.0) * 0.5 + clamp(dq.y / disAlto, 0.0, 1.0) * 0.5;
		// si assottiglia come fumo: rumore morbido a due grane, stirato in su, e sopra appena un po' di polvere
		float dn = fumo(dq * vec3(2.6, 1.7, 2.6)) * 0.62 + fumo(dq * vec3(9.0, 6.0, 9.0) + 17.0) * 0.38;
		dn = smoothstep(0.2, 0.8, dn) + (caso3(floor(dq * 90.0)) - 0.5) * 0.24;
		disA = ${inverso ? 'disProg * 1.25' : '(1.0 - disProg) * 1.25'} - (dk * 0.62 + clamp(dn, 0.0, 1.0) * 0.38);
		if (disA <= 0.0) discard;
	}`).replace('#include <opaque_fragment>', `#include <opaque_fragment>
	// prima diventa cenere, poi trasparente: niente buchi netti (il materiale è trasparente solo mentre si sfalda)
	gl_FragColor.rgb = mix(min(gl_FragColor.rgb, vec3(0.05)), gl_FragColor.rgb, smoothstep(0.08, 0.34, disA));
	gl_FragColor.a = smoothstep(0.0, 0.25, disA);`);
}

// la bocca (Leo, 22/12: niente vermi, niente spirale): la mascella si stacca e scende, molto più di quanto dovrebbe, e in
// mezzo resta il buio. Si lavora in coordinate di vista, attorno alla bocca vera (animaPresa la tiene davanti a te)
const BOCCA = { apre: { value: 0 }, centro: { value: new THREE.Vector3(0, 0, -1) } };
function shaderPapi(sh) {
  ps1Shader(sh);
  sh.uniforms.apre = BOCCA.apre; sh.uniforms.boccaC = BOCCA.centro;
  // la disgregazione (Leo, 16/12): il corpo si sfalda dal lato da cui tira il vento e dalla testa in giù
  shaderSfalda(sh, DISGREGA, false);
  sh.vertexShader = 'uniform float apre;\nuniform vec3 boccaC;\nvarying vec3 boccaP;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
	boccaP = vec3(9.0);
	if (apre > 0.0) {
		vec3 bd = mvPosition.xyz - boccaC;
		// tutto quello che sta sotto le labbra, fino al collo, scende; ai lati la pelle si tira
		float giu = smoothstep(0.012, -0.03, bd.y) * smoothstep(-0.42, -0.24, bd.y) * smoothstep(0.34, 0.1, abs(bd.x));
		bd.y -= giu * apre * 0.46;
		bd.x *= 1.0 - giu * apre * 0.22;
		boccaP = bd;
		mvPosition.xyz = boccaC + bd;
		gl_Position = projectionMatrix * mvPosition;
	}`);
  sh.fragmentShader = 'uniform float apre;\nvarying vec3 boccaP;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>
	if (apre > 0.0) {
		float bh = 0.25 * apre + 0.004, bl = 0.075 + 0.035 * apre;
		vec2 be = vec2(boccaP.x / bl, (boccaP.y + bh * 0.92) / bh);
		float br = length(be * vec2(1.0, 1.0)) + 0.05 * sin(boccaP.x * 90.0) * sin(boccaP.y * 60.0);
		// dentro è nero; sull'orlo la carne, scura
		gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.55, 0.10, 0.08) * gl_FragColor.rgb * 0.5, smoothstep(1.34, 1.0, br));
		gl_FragColor.rgb *= smoothstep(0.86, 1.04, br);
	}`);
}
// spezza in 4 (livelli volte) i triangoli vicini al centro; restituisce una geometria non indicizzata
function suddividiViso(geo, M, c, R, livelli) {
  const g = geo.index ? geo.toNonIndexed() : geo, A = g.attributes;
  const P = A.position, N = A.normal, U = A.uv, out = { p: [], n: [], u: [] };
  const vt = k => ({ p: [P.getX(k), P.getY(k), P.getZ(k)], n: N ? [N.getX(k), N.getY(k), N.getZ(k)] : [0, 0, 1], u: U ? [U.getX(k), U.getY(k)] : [0, 0] });
  const mez = (a, b) => ({ p: a.p.map((x, j) => (x + b.p[j]) / 2), n: a.n.map((x, j) => (x + b.n[j]) / 2), u: a.u.map((x, j) => (x + b.u[j]) / 2) });
  const _v = new THREE.Vector3(), lontano = q => _v.fromArray(q.p).applyMatrix4(M).distanceTo(c);
  const metti = (...v) => { for (const q of v) { out.p.push(...q.p); out.n.push(...q.n); out.u.push(...q.u); } };
  const taglia = (a, b, d, l) => {
    if (!l) { metti(a, b, d); return; }
    const ab = mez(a, b), bd = mez(b, d), da = mez(d, a);
    taglia(a, ab, da, l - 1); taglia(ab, b, bd, l - 1); taglia(da, bd, d, l - 1); taglia(ab, bd, da, l - 1);
  };
  for (let k = 0; k < P.count; k += 3) {
    const a = vt(k), b = vt(k + 1), d = vt(k + 2);
    const vicino = [a, b, d].some(q => lontano(q) < R);
    taglia(a, b, d, vicino ? livelli : 0);
  }
  const r = new THREE.BufferGeometry();
  r.setAttribute('position', new THREE.Float32BufferAttribute(out.p, 3));
  r.setAttribute('normal', new THREE.Float32BufferAttribute(out.n, 3));
  r.setAttribute('uv', new THREE.Float32BufferAttribute(out.u, 2));
  console.log('viso suddiviso', P.count / 3, '->', out.p.length / 9);
  return r;
}
const _testa = new THREE.Vector3(), _nero = new THREE.Color(0);
// la presa (Leo, 22/12): un movimento solo. Dalla corsa ti arriva in faccia senza stacchi, resta lì un attimo con la
// mascella che si apre, e la bocca ti si chiude addosso. Un secondo in tutto, poi il buio
const TEMPI_PRESA = { arriva: 0.34, apre: 0.42, morde: 0.24, buio: 0.5 };
function animaPresa(dt) {
  if (PRESA.t < 0) return;
  const K = TEMPI_PRESA, T = PRESA.t += dt, liscio = x => x * x * (3 - 2 * x), c01 = x => Math.max(0, Math.min(1, x));
  const u = T - PRESA.giro * 0.55, kA = c01(u / K.arriva), kB = c01((u - K.arriva * 0.8) / K.apre), kM = c01((u - K.arriva - K.apre) / K.morde);
  // la testa girata a forza: svelta, con uno strattone; poi trema con lui addosso
  const kG = liscio(c01(T / PRESA.giro)), trema = 0.006 * kA + 0.012 * kB + 0.03 * kM;
  io.yaw = PRESA.yaw0 + PRESA.dy * kG;
  io.pitch = PRESA.pitch0 * (1 - kG) + PRESA.mira * kG * (1 - liscio(kB));   // lo sguardo resta sulla sua faccia mentre ti scende addosso
  camera.rotation.set(io.pitch + Math.sin(T * 71) * trema, io.yaw + Math.sin(T * 53 + 1) * trema * 0.6, Math.sin(T * 43) * trema, 'YXZ');
  // il bosco resta finché arriva, poi si spegne dietro di lui
  const kN = liscio(c01((u - K.arriva * 0.35) / 0.28));
  scena.fog.color.copy(NEBBIA).lerp(_nero, kN); scena.background = scena.fog.color;
  scena.fog.density = PRESA.neb0 + (0.45 - PRESA.neb0) * kN;
  torcia.intensity = PRESA.torcia0 * (1 - 0.94 * liscio(c01(u / 0.12))); alone.intensity = 0.1 * (1 - kN);
  if (camera.near !== 0.01) { camera.near = 0.01; camera.updateProjectionMatrix(); }

  const fx = -Math.sin(PRESA.yaw0 + PRESA.dy), fz = -Math.cos(PRESA.yaw0 + PRESA.dy);
  PRESA.guarda = c01(kA * 1.6);
  papi.rot = Math.atan2(-fx, -fz);
  papi.g.rotation.set(0, papi.rot, 0);
  papi.g.position.set(PRESA.x0, PRESA.y0, PRESA.z0);
  papi.g.updateMatrixWorld(true);
  if (papi.testa) {
    // dove deve finire: la faccia a mezzo metro; nel morso la bocca aperta ti viene addosso
    const mira = liscio(kB), dist = 0.6 - 0.1 * kB - 0.42 * kM * kM;
    papi.testa.localToWorld(_testa.set(VOLTO.mezzo, OCCHI[1] - 0.03 + (VOLTO.bocca + 0.03) * mira, OCCHI[2]));
    const e = kA * kA * (1.6 - 0.6 * kA);   // arriva accelerando, senza frenare
    papi.g.position.x += (camera.position.x + fx * dist - _testa.x) * e;
    papi.g.position.z += (camera.position.z + fz * dist - _testa.z) * e;
    papi.g.position.y += (camera.position.y + 0.02 + (0.17 * mira) * (1 - kM * 0.2) - _testa.y) * e;
    papi.g.updateMatrixWorld(true);
  }
  if (papi.testa) { papi.testa.localToWorld(_testa.set(VOLTO.mezzo, OCCHI[1] + VOLTO.bocca, OCCHI[2])); PRESA.mira = Math.max(-0.2, Math.min(0.8, Math.atan2(_testa.y - camera.position.y, Math.hypot(_testa.x - camera.position.x, _testa.z - camera.position.z)))); }
  papi.x = papi.g.position.x; papi.z = papi.g.position.z;
  PRESA.luce.intensity = 4.2 * liscio(c01((u - K.arriva * 0.7) / 0.2))   /* arriva nero, con gli occhi accesi; la faccia esce dal buio solo quando ti è addosso */
    * (1 - 0.6 * kM) * (0.85 + 0.15 * Math.sin(T * 60));
  camera.updateMatrixWorld();
  if (papi.testa) { papi.testa.localToWorld(_testa.set(VOLTO.mezzo, OCCHI[1] + VOLTO.bocca, OCCHI[2] + 0.01)); BOCCA.centro.value.copy(_testa.applyMatrix4(camera.matrixWorldInverse)); }
  BOCCA.apre.value = kA < 1 && kB <= 0 ? 0 : 0.001 + liscio(kB) + 0.5 * kM;
  if (papi.testaHD) papi.testaHD.visible = u > 0;
  if (!PRESA.fatto) { ui.buio.style.transition = 'none'; ui.buio.style.opacity = c01((kM - 0.72) / 0.28); }
  if (kM >= 1 && !PRESA.fatto) {
    PRESA.fatto = true;
    ui.buio.style.opacity = 1; void ui.buio.offsetWidth; ui.buio.style.transition = '';
    scena.background = NEBBIA;
    suono('gore-carne', 0.9, 0.7, 'jumpscare');
    setTimeout(() => { PRESA.t = -1; PRESA.luce.intensity = 0; BOCCA.apre.value = 0; camera.near = 0.08; camera.updateProjectionMatrix(); if (papi.testaHD) papi.testaHD.visible = false; mostraMorte("Papi t'ha preso", pesca(BATTUTE.preso), true); }, K.buio * 1000);
  }
}
function riprova() {
  staccati();
  if (regole().daCapo) { cancellaSalvataggio(); ui.buio.style.opacity = 1; location.reload(); return; }   // Incubo: da capo
  mostra('morte', false); document.body.classList.remove('fuori'); guarisci();
  // si riparte dall'ultimo checkpoint (l'ultima Polaroid)
  if (CHECK) ripristina(CHECK, tGioco);
  else { io.x = io.check.x; io.z = io.check.z; }
  io.fiato = 1; io.sfinito = false; io.pitch = -0.05;
  viaPapi(true); papi.stato = 'assente';   // lo statico se ne va da solo, in dissolvenza
  papi.prossimo = tGioco + 60;   // un minuto senza mostro
  if (storia === 'casa') { io.x = CASA.fuori[0]; io.z = CASA.fuori[1]; io.yaw = -Math.PI / 2; BOSS.stato = 'fermo'; CASA.arredi.LAMP.rimetti(); apriPorta(); }
  if (storia !== 'caccia' && storia !== 'solo') { storia = 'caccia'; tCaccia = 0; }
  scriviSalvataggio();
  ui.buio.style.opacity = 0; $('hud').style.opacity = '';
  fase = 'gioco';
  if (CATTURA.pena) { CATTURA.pena = false; didascalia(`Tempo: ${mmss(Math.round(io.tempo))}, cinque minuti persi.`, 5000); }
  if (!TOCCO) catturaMouse();
}
function vittoria() {
  fase = 'vinto'; storia = 'fine'; apriTelefono(false);
  cancellaSalvataggio();   // la run è finita
  viaPapi(false); papi.stato = 'assente';
  const s = Math.round(io.tempo);
  setTimeout(() => {
    ui.buio.style.opacity = 1;
    setTimeout(() => {
      $('vittoria-testo').textContent = `Tempo: ${mmss(s)}${io.morti ? ` · prese: ${io.morti}` : ''}.`;
      document.body.classList.add('fuori'); mostra('vittoria', true);
      if (document.pointerLockElement) document.exitPointerLock();
      preparaSalvataggio(s);
      if (!DEMO && window.GoGoldBar && GoGoldBar.trofeo) try { GoGoldBar.trofeo('rc_fogli'); } catch (e) {}
    }, 800);
  }, 200);
}
function mmss(s) { return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

function pausa(si) {
  if (fase !== 'gioco' && fase !== 'pausa') return;
  fase = si ? 'pausa' : 'gioco';
  mostra('pausa', si); document.body.classList.toggle('fuori', si);
  // in pausa la notte resta (l'ambiente, il fosso, la pioggia); si zittiscono la colonna e lo statico
  if (MUS.bus) MUS.bus.gain.setTargetAtTime(si ? 0 : mixG('musica') * IMPOSTA.musica, ascolto.context.currentTime, 0.15);
  if (si && rumore) rumore.setVolume(0);
  if (si) { if (document.pointerLockElement) document.exitPointerLock(); if (pad.attivo) fuocoPad(vociMenu()[0]); }
  else { mostra('pannello', false); ascolto.context.resume?.(); if (!TOCCO) catturaMouse(); }
}
$('pausa-btn').addEventListener('click', () => pausa(true));
$('riprendi').addEventListener('click', () => pausa(false));
$('riprova').addEventListener('click', riprova);
$('ancora').addEventListener('click', () => location.reload());
document.addEventListener('visibilitychange', () => {
  if (document.hidden && fase === 'gioco') pausa(true);
  // scheda nascosta: zitto tutto; tornando, in pausa riparte l'ambiente
  if (document.hidden) ascolto.context.suspend?.(); else if (fase !== 'menu') ascolto.context.resume?.();
});
addEventListener('keydown', e => {
  if (e.code !== 'Escape') return;
  if (!$('pannello').classList.contains('nascosto')) chiudiPannello();
  else if (fase === 'pausa') pausa(false);
});

/* ── i pannelli del menu: controlli, impostazioni, crediti ── */
let pannelloDa = 'menu';
function apriPannello(nome) {
  pannelloDa = fase === 'pausa' ? 'pausa' : 'menu';
  for (const pg of document.querySelectorAll('#pannello .pagina')) pg.classList.toggle('su', pg.id === 'p-' + nome);
  $('pannello-titolo').textContent = { controlli: 'Controlli', impostazioni: 'Impostazioni', crediti: 'Crediti', achievement: 'Achievement' }[nome];
  if (nome === 'achievement') TROFEI.disegna();
  mostra(pannelloDa, false); mostra('pannello', true);
  if (pad.attivo) fuocoPad(vociMenu()[0]);
}
function chiudiPannello() {
  mostra('pannello', false); mostra(pannelloDa, true);
  if (pad.attivo) fuocoPad(vociMenu()[0]);
}
for (const b of document.querySelectorAll('[data-pannello]')) b.addEventListener('click', () => apriPannello(b.dataset.pannello));
$('pannello-chiudi').addEventListener('click', chiudiPannello);
{
  const iSens = $('i-sens'), iVol = $('i-volume'), iMus = $('i-musica'), iInv = $('i-inverti');
  iSens.value = IMPOSTA.sens; iVol.value = IMPOSTA.volume; iMus.value = IMPOSTA.musica; iInv.checked = IMPOSTA.invertiY;
  const leggi = () => {
    IMPOSTA.sens = +iSens.value; IMPOSTA.volume = +iVol.value; IMPOSTA.musica = +iMus.value; IMPOSTA.invertiY = iInv.checked;
    salvaImpostazioni(); applicaMix();
  };
  for (const el of [iSens, iVol, iMus, iInv]) { el.addEventListener('input', leggi); el.addEventListener('change', leggi); }
}

/* ── controller (Xbox 360 e simili, mappatura standard) ──
   A salta (e tenuto premuto scala il Greppo), B accovacciati, X (o RT) prendi, Y (o Back) telefono, RB zoom, LB torcia, LT o levetta premuta
   corri, Start pausa. Nei menu: croce o levetta per scegliere, A conferma, B indietro. */
pad.tieni = -1;
const asse = v => { const a = Math.abs(v); return a < 0.2 ? 0 : Math.sign(v) * (a - 0.2) / 0.8; };
function vociMenu() {
  const s = [...document.querySelectorAll('.schermo:not(.nascosto)')].filter(e => e.id !== 'caricamento' && e.id !== 'ruota').pop();
  return s ? [...s.querySelectorAll('button, a.voce, input')].filter(e => e.offsetParent !== null && !e.disabled) : [];
}
function fuocoPad(el) {
  for (const e of document.querySelectorAll('.fuoco')) e.classList.remove('fuoco');
  if (!el) return;
  el.classList.add('fuoco'); el.focus({ preventScroll: false });
}
function leggiPad(dt) {
  const gp = navigator.getGamepads ? [...navigator.getGamepads()].find(g => g && g.connected && g.buttons.length >= 10) : null;
  if (!gp) { pad.x = pad.y = 0; pad.corri = pad.a = false; return; }
  const giu = gp.buttons.map(b => b.pressed || b.value > 0.5);
  const nuovo = i => giu[i] && !pad.prima[i];
  const lx = asse(gp.axes[0] || 0), ly = asse(gp.axes[1] || 0), rx = asse(gp.axes[2] || 0), ry = asse(gp.axes[3] || 0);
  if (!pad.attivo && (giu.some(Boolean) || lx || ly || rx || ry)) pad.attivo = true;
  if (giu.some(Boolean) || lx || ly || rx || ry) usaIngresso('pad');
  try {
    if (fase === 'gioco') {
      pad.x = lx; pad.y = ly; pad.a = giu[0];
      if (nuovo(10)) pad.l3 = true;
      if (Math.hypot(lx, ly) < 0.3) pad.l3 = false;
      pad.corri = giu[6] || !!pad.l3;
      const k = IMPOSTA.sens * dt;
      io.yaw -= Math.sign(rx) * rx * rx * 2.8 * k;
      io.pitch -= Math.sign(ry) * ry * ry * 2.0 * k * (IMPOSTA.invertiY ? -1 : 1);
      io.pitch = Math.max(-1.3, Math.min(1.3, io.pitch));
      if (nuovo(0)) apriTu() || salta();
      if (nuovo(1) && !nasconditi()) accovacciati();   // vicino a un nascondiglio, con Papi in giro, B ti nasconde
      if (nuovo(2) && tel.aperto) scansiona();
      else if (nuovo(2)) provaPrendere(false);   // X prende e basta: si mena solo con RT (Leo, 22/12)
      if (nuovo(7)) provaPrendere();
      if (nuovo(3) || nuovo(8)) apriTelefono();
      if (nuovo(5) && tel.aperto) zoomTelefono();   // RB zoom e LB torcia (Leo, 27/12)
      if (nuovo(4)) cambiaTorcia();
      if (nuovo(9)) pausa(true);
      return;
    }
    pad.x = pad.y = 0; pad.corri = pad.a = false;
    const voci = vociMenu(); if (!voci.length) return;
    const qui = voci.indexOf(document.activeElement);
    const vy = ly || (giu[12] ? -1 : giu[13] ? 1 : 0), vx = lx || (giu[14] ? -1 : giu[15] ? 1 : 0);
    const spinta = Math.abs(vy) > 0.5 ? ['y', Math.sign(vy)] : Math.abs(vx) > 0.5 ? ['x', Math.sign(vx)] : null;
    let muovi = false;
    if (!spinta) pad.tieni = -1;
    else if (pad.tieni < 0) { pad.tieni = 0.35; muovi = true; }
    else if ((pad.tieni -= dt) <= 0) { pad.tieni = 0.12; muovi = true; }
    if (!$('pannello').classList.contains('nascosto')) $('pannello').querySelector('.cornice').scrollTop += vy * dt * 700;   // gli elenchi lunghi scorrono con la levetta
    if (muovi) {
      const el = voci[qui];
      if (spinta[0] === 'x' && el && el.type === 'range') {
        el.value = +el.value + spinta[1] * (el.max - el.min) / 20; el.dispatchEvent(new Event('input'));
      } else if (spinta[0] === 'y') fuocoPad(qui < 0 ? voci[0] : voci[(qui + spinta[1] + voci.length) % voci.length]);
    }
    if (nuovo(0)) { const el = voci[qui]; if (!el) fuocoPad(voci[0]); else if (el.type !== 'range') el.click(); }
    if (nuovo(1) && COMANDI.aperta) COMANDI.chiudi();
    else if (nuovo(1)) { if (!$('pannello').classList.contains('nascosto')) chiudiPannello(); else if (fase === 'pausa') pausa(false); }
    if (nuovo(9)) { if (fase === 'finale') FINALE.finisci(); else if (fase === 'pausa') pausa(false); else if (fase === 'menu' && !$('menu').classList.contains('nascosto')) ($('continua').classList.contains('nascosto') ? $('gioca') : $('continua')).click(); }
  } finally { pad.prima = giu; }
}

/* ── lo sfondo del menu: le montagne della mappa viste da alto, di profilo ──
   Un raggio per colonna come nei vecchi simulatori di volo: le creste più lontane sbiadiscono nella
   nebbia, il bosco fa la cresta seghettata. Il disegno si fa una volta; si muove solo la foschia. */
const SFONDO = { base: null, foschia: null };
function preparaSfondo(bosco, o = {}) {
  const W = 480, H = 270, c = SFONDO.base || document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), img = g.createImageData(W, H), d = img.data;
  SFONDO.bosco = bosco;
  let qmin = 1e9, qmax = -1e9; for (let i = 0; i < Q.length; i++) { qmin = Math.min(qmin, Q[i]); qmax = Math.max(qmax, Q[i]); }
  // fuori dalla mappa le montagne continuano a specchio, e la nebbia se le mangia
  const spec = v => { const L = HALF * 2; let u = ((v + HALF) % (2 * L) + 2 * L) % (2 * L); if (u > L) u = 2 * L - u; return u - HALF; };
  const E = o.E ?? 2.2, alt = o.alt ?? 30, dist = o.dist ?? 40, oriz = H * (o.oriz ?? 0.42), scala = H * (o.scala ?? 1.4), fov = o.fov ?? 1.1;
  const lato = o.lato ?? 2, yaw = [Math.PI, 0, Math.PI / 2, -Math.PI / 2][lato] + (o.yaw ?? 0.3);
  const cx = [0, 0, -1, 1][lato] * (HALF + dist), cz = [1, -1, 0, 0][lato] * (HALF + dist);
  const ch = (qmax - qmin) * E + alt;
  const dens = (x, z) => { const i = Math.floor((x + HALF) / (2 * HALF) * bosco.w), j = Math.floor((z + HALF) / (2 * HALF) * bosco.h); return i < 0 || j < 0 || i >= bosco.w || j >= bosco.h ? 0 : bosco.d[(j * bosco.w + i) * 4] / 255; };
  const nebbia = [46, 53, 59], cresta = [5, 6, 7], fondo = o.fondo ?? 650;
  // il cielo: dal buio in alto alla nebbia sull'orizzonte, e la luna
  const lx = W * 0.84, ly = H * 0.16;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = Math.min(1, Math.max(0, y / oriz)), o4 = (y * W + x) * 4, dl = Math.hypot(x - lx, y - ly);
    const alone = Math.max(0, 1 - dl / 80) ** 2 * 24 + (dl < 8 ? 150 : dl < 9.5 ? 70 : 0);
    for (let c3 = 0; c3 < 3; c3++) d[o4 + c3] = [5, 7, 10][c3] + (nebbia[c3] - [5, 7, 10][c3]) * k * k + alone;
    d[o4 + 3] = 255;
  }
  for (let x = 0; x < W; x++) {
    const a = yaw + (x / W - 0.5) * fov, dx = Math.sin(a), dz = Math.cos(a);
    let ymin = H, dietro = true;
    for (let z = 4; z < 2200; z += 0.6 + z * 0.006) {
      const px = spec(cx + dx * z), pz = spec(cz + dz * z);
      const cella = Math.sin(Math.floor(px / 2.5) * 12.9898 + Math.floor(pz / 2.5) * 78.233) * 43758.5;
      const h = (quota(px, pz) - qmin) * E + dens(px, pz) * (8 + (cella - Math.floor(cella)) * 8);
      const y = Math.floor(oriz + (ch - h) / z * scala);
      if (y >= ymin) { dietro = true; continue; }
      const f = 1 - Math.exp(-z / fondo), filo = dietro && ymin - y > 4;
      dietro = false;
      for (let yy = Math.max(0, y); yy < ymin; yy++) {
        const bordo = !filo ? 1 : yy - y < 1 ? 1.8 : yy - y < 2 ? 1.3 : 1;   // la luna sul filo delle creste
        const o4 = (yy * W + x) * 4;
        for (let c3 = 0; c3 < 3; c3++) d[o4 + c3] = (cresta[c3] + (nebbia[c3] - cresta[c3]) * f) * bordo;
      }
      ymin = Math.max(0, y);
      if (ymin === 0) break;
    }
  }
  g.putImageData(img, 0, 0);
  SFONDO.base = c; SFONDO.oriz = oriz;
  if (SFONDO.foschia) return;
  // la foschia: macchie morbide che scorrono piano fra le creste
  const f = document.createElement('canvas'); f.width = W * 2; f.height = 120;
  const gf = f.getContext('2d'), r = rand(77);
  for (let i = 0; i < 70; i++) {
    const x = r() * W, y = 45 + r() * 30, rr = 16 + r() * 28;
    for (const ox of [0, W]) { const gr = gf.createRadialGradient(x + ox, y, 0, x + ox, y, rr); gr.addColorStop(0, 'rgba(70,78,84,.2)'); gr.addColorStop(1, 'rgba(70,78,84,0)'); gf.fillStyle = gr; gf.fillRect(x + ox - rr, y - rr, rr * 2, rr * 2); }
  }
  SFONDO.foschia = f;
}
function disegnaSfondo(t) {
  if (!SFONDO.base) return;
  const g = $('sfondo').getContext('2d'), W = 480;
  g.drawImage(SFONDO.base, 0, 0);
  for (let i = 0; i < 3; i++) {
    const o = ((t * (3 + i * 2.5) + i * 150) % W);
    g.globalAlpha = 0.9 - i * 0.2;
    g.drawImage(SFONDO.foschia, -o, SFONDO.oriz - 40 + i * 30);
  }
  g.globalAlpha = 1;
}

function controllaOrizzontale() {
  mostra('ruota', TOCCO && innerHeight > innerWidth && (fase === 'gioco'));
}

/* ════════ CLASSIFICA ════════ */
function nomeAccount() { const A = window.GoGoAccount, s = A && A.stato && A.stato(); return s && s.account ? s.account.nome : ''; }
function disegnaClassifica(el) {
  const C = window.ResidentCrevilClassifica;
  if (!C || !C.attiva) { el.innerHTML = ''; return; }
  const modo = MODO, titolo = regole().titolo;
  C.carica(8, modo).then(righe => {
    if (modo !== MODO) return;   // intanto hai cambiato difficoltà
    if (!righe.length) { el.innerHTML = `<h3>${titolo}</h3><p class="piccolo">Ancora nessuno.</p>`; return; }
    el.innerHTML = `<h3>${titolo}</h3><ol>` + righe.map(r => `<li><span>${r.nome.replace(/</g, '&lt;')}</span><span>${mmss(r.punti)}</span></li>`).join('') + '</ol>';
  });
}
function preparaSalvataggio(sec) {
  const C = window.ResidentCrevilClassifica, box = $('salva-box'), inp = $('nome'), esito = $('salva-esito');
  disegnaClassifica($('classifica-fine'));
  if (DEMO || !C || !C.attiva) { box.classList.add('nascosto'); return; }
  const acc = nomeAccount();
  if (acc) { inp.value = acc; inp.disabled = true; } else inp.value = localStorage.getItem('residentcrevil.nome') || '';
  $('salva').onclick = () => {
    const nome = inp.value.trim().slice(0, 20); if (!nome) { inp.focus(); return; }
    try { localStorage.setItem('residentcrevil.nome', nome); } catch (e) {}
    esito.textContent = 'Salvo...';
    C.salva(nome, sec, MODO).then(() => { esito.textContent = 'Fatto.'; disegnaClassifica($('classifica-fine')); }, e => { esito.textContent = e.message; });
  };
}

/* ════════ COSTRUZIONE E CICLO ════════ */
const orologio = new THREE.Clock();
let tGioco = 0;
function costruisci(bin, bosco, colori, osm, modello, roncola, modelloPapi, texAlberi) {
  const u16 = new Uint16Array(bin);
  Q = new Float32Array(N * N);
  for (let i = 0; i < Q.length; i++) Q[i] = (1000 + u16[i] / 20) * SCALA;
  // osm.json è in metri veri: lo porto in metri di gioco
  for (const poligono of [...osm.case, ...osm.fossi, ...osm.strade.map(s => s[1])]) for (const p of poligono) { p[0] *= SCALA; p[1] *= SCALA; }
  FOSSI = osm.fossi;
  // il sentiero viola di Leo (16/11): dal Greppo di prima, su fino al Greppo in quota (già in metri di gioco)
  osm.strade.push(['p', SENTIERO_GREPPO]);
  // il letto dei fossi: scavo mezzo metro di terreno lungo l'acqua
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const d = distFosso(i * CELLA - HALF, j * CELLA - HALF);
    if (d < 3.4) { const k = Math.min(1, (3.4 - d) / 2.4); Q[j * N + i] -= 0.5 * k * k * (3 - 2 * k); }
  }
  preparaFossiEPonti(osm);
  spianaSentiero(SENTIERO_GREPPO);
  raccordaPonti();
  scavaGreppo();
  // lo spiazzo della casa di Papi: terreno in piano sotto la casa, raccordato intorno
  {
    const h0 = quota(CASA.x - 15, CASA.z);   // alla quota di chi arriva da ponente: la casa si incassa nel pendio, a monte
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = i * CELLA - HALF, z = j * CELLA - HALF, d = Math.max(Math.abs(x - CASA.x) / 1.2, Math.abs(z - CASA.z));
      if (d < 22) { const k = d < 12 ? 1 : 1 - (d - 12) / 10, s = k * k * (3 - 2 * k); Q[j * N + i] += (h0 - Q[j * N + i]) * s; }
    }
  }
  RIVE = creaRive({ quota, N, HALF, CELLA, PROFILI, PONTI, LIMITE });
  creaTerreno(colori, bosco, osm);
  creaBosco(bosco, osm, FOGLI_POS, texAlberi);
  creaPaese(osm);
  creaFonte();
  creaCasa();
  creaSottobosco(bosco);
  creaAcqua();
  creaPonti();
  ARREDO = creaArredo(THREE, { scena, quota, ps1, texPs1, TEX, rand, bosco, HALF, LIMITE, strade: osm.strade, suSentiero, suStrada, distFosso, pendenza, PROFILI, PONTI, CASE, tronchiVicini, aggiungiTronco, bloccoDi, libero, vicinoCasa, FONTE, daFonte, CASA, FOGLI_ANCORE, POWER_POS, PERCORSO, FRONDE_MAT, mergeGeometries });
  creaRecinto(THREE, { quota, ps1, bloccoDi, rand, L: LIMITE + 0.4, carica: f => promessa(caricaTex, f) });
  creaCinghiale();
  creaFogli();
  creaPowerUp();
  creaMappaTelefono(bosco, osm);
  preparaNebbiaMappa();
  preparaSfondo(bosco);
  creaGuerrino(modello, roncola);
  const STATUA = creaStatua(THREE, { scena, ps1, quota, guerrino, aggiungiTronco, texPietra: TEX.ciottoli });
  recita(guerrino, 'cammina', false, 0.01);
  const GRAFFITO = creaGraffito(THREE, { scena, ps1, p: PONTI.at(-1), arco: arcoP(PONTI.at(-1)), quota });
  creaPapi(modelloPapi);
  FETICCI = creaFeticci(THREE, { scala: () => renderer.getDrawingBufferSize(_v2d).y / (2 * Math.tan(camera.fov * Math.PI / 360)), ossa, puntaOsso, scena, papi, recita, quota, ps1, posto: postoFeticcio, nebbia: d => (1 - Math.exp(-Math.pow(scena.fog.density * d, 2))) * 0.4 });
  recita(papi, 'gattona');
  preparaAudio();
  posaGuerrino(-69.5, 191.5, 0);
  guerrino.rot = guardaVerso(io.x, io.z); disegna(guerrino); animaGuerrino(0);
  camera.position.set(io.x, quota(io.x, io.z) + 1.65, io.z);
  camera.rotation.set(io.pitch, io.yaw, 0, 'YXZ');
  // primo render per compilare gli shader mentre c'è ancora il caricamento
  renderer.compile(scena, camera);
  renderer.render(scena, camera);
  mostra('caricamento', false); mostra('menu', true);
  document.body.classList.remove('carica'); document.body.classList.add('fuori', 'lobby');
  disegnaClassifica($('classifica-menu'));
  window.__crevil = { PRESINA, escePapi: escePapiDallaFoto, sorpresaGuerrino, BRACCIA, LUCE_MANI, PRESE, eventi: () => aggiornaEventi(0.016, tGioco), GRIDA, TUNNEL, fumoUrla, colpoAndato, ARREDO, regole, SEGNALE, durata, perSempre, interesse, tempoRabbia, VOCE: () => VOCE, FINALE: () => FINALE, ISPEZIONE, PULVISCOLO: () => PULVISCOLO, toccaFiglio, davantiAlFiglio, iniziaFinale, ragdoll, BOSSO: () => BOSSO, roncolaBoss, apriPorta, guarisci, MANI, QTE, RIPIDO, inSu, tieneA, prendiPowerUp, checkpoint, FURIA, infuria, NASC, nasconditi, FETICCI: () => FETICCI, FISCHIO, VERDE, fiumeTra, coperture, INTRO, RADIO, REGIA, quiete, sottoPonte: () => PONTE_SOTTO && PONTI.indexOf(PONTE_SOTTO), JUMP, SFARFALLA, RIFLESSO, verdeVisto, LUCE_OMBRA, FINTO, sceltaInfestata, prendi: i => { foglioVicino = FOGLI[i]; provaPrendere(); }, papiVede, disgregaPapi: () => disgregaPapi(tGioco), preparaApparizione, vedoPapi, lineaLibera, DISGREGA, SPETTRO, VOLTO, zitto: () => { coda.length = 0; parlando = null; }, nascostoQui, cambiaVolo, buf, CESPUGLI, preso, caro, bimba, stendimi: () => stendimi(tGioco), ferisci: (p = caro) => ferisci(tGioco, p), FERITA, SCONTRO, corrente: (x, z) => corrente(x, z), OCCHI, PRESA, PROVA, quota, EV, caricaPapi: () => caricaPapi(tGioco), escePapiDallaFoto, compareFermo, posto: postoFeticcio, lanciaEvento: c => lanciaEvento(c, tGioco), GREPPO, cadi, PARETE, CADUTA, SCALATA, afferra, pendenza, suoloIo, MODO: () => MODO, PONTI, FOGLI_ANCORE, PROFILI, sulPonte, RONCOLA, guarda: (x, z) => { io.yaw = Math.atan2(-(x - io.x), -(z - io.z)); }, info: () => renderer.info.render, io, guerrino, papi, recita, posa, disegna, scena, camera, renderer, salta: s => { storia = s; tStoria = 0; }, caccia: () => { iniziaCaccia(tGioco); papi.prossimo = 0; }, tel, apriTelefono, scansiona, RETE, NEBBIA_MAPPA, TEL3D, CASA, BOSS, POWER, cambiaTorcia, colpisci, entraCasa: (_, subito) => entraCasa(tGioco, subito), dammiRoncola, BUIO, pad, apriPannello, chiudiPannello, toccaSchermo, disegnaSfondo, MIX, sfondo: o => { preparaSfondo(SFONDO.bosco, o); return SFONDO.base.toDataURL(); }, FONTE, FOGLI, MUS, cinghiale, tronchiVicini, statico: v => { staticoOb = v; }, lanciaCinghiale: () => lanciaCinghiale(tGioco), papiInPiedi, mostraPapi, PAPI_FERMO, suSentiero, distFosso, alSicuro, FOSSI, stato: () => ({ storia, scontro: SCONTRO.chi?.nome, caro: caro.stato + ' ' + caro.vita, bimba: bimba.stato + ' ' + bimba.vita, boss: BOSS.stato, vita: BOSS.vita, roncola: !!io.roncola, fase, attesa, livello, staticoV, faseG: guerrino.fase, az: guerrino.nomeAz, papi: papi.stato, vis: papi.vis, pres: papi.pres, visto: papi.visto, dPapi: Math.round(Math.hypot(io.x - papi.x, io.z - papi.z)), mus: Object.fromEntries(Object.entries(MUS.pezzi).map(([n, z]) => [n, z.pronto ? +z.ob.toFixed(2) : 'carico'])) }), vaiSotto: i => PONTE_SOTTO = PONTI.at(i), STATUA, GRAFFITO, CORTE, suono, FOV, LIMITE };
  Object.assign(window.__crevil, { didascalia, caroSubito: () => { caro.prossimo = 0; if (caro.stato === 'assente' && !caro.morto) { const q = postoNascosto(10, 14) || { x: io.x - Math.sin(io.yaw) * 10, z: io.z - Math.cos(io.yaw) * 10 }; nasceFiglio(caro, q, tGioco); avanzaCaro(tGioco); } }, BIMBA, RAMO, provaBimba: () => provaBimba(tGioco), illuminata: () => illuminata(bimba), nasceSullAlbero, alberoPerCaro, ruggisce: () => ruggisce(bimba, tGioco), feriscoFiglio: p => feriscoFiglio(p, tGioco), CATTURA, gore, provaGore, tGioco: () => tGioco, riprova });
  Object.assign(window.__crevil, { TROFEI, RONCOLA, tGioco: () => tGioco, nasceFiglio, feriscoFiglio: p => feriscoFiglio(p, tGioco) });
}
pronto.catch(e => { console.error(e); $('prog-testo').textContent = 'Il bosco non si carica: ricarica la pagina.'; });

/* ── la lobby: la mappa vista dall'alto a 45°, con la camera che va piano (Leo, 17/11).
   Quando premi Gioca la camera cade in picchiata dentro la mappa, fino agli occhi di Crivo, e sfuma a nero. */
const LOBBY = { vicino: 0, tuffo: -1, fine: null, da: null, q: new THREE.Quaternion(), m: new THREE.Matrix4(), su: new THREE.Vector3(0, 1, 0), p1: new THREE.Vector3(), mira: new THREE.Vector3(), cx: 0, cz: 0 };
function posaLobby(t, dt) {
  // coi comandi davanti si avvicina, piano; tornando al menu risale
  LOBBY.vicino += ((COMANDI.aperta ? 1 : 0) - LOBBY.vicino) * (1 - Math.exp(-dt * 1.7));
  // il punto guardato gira lento sulla mappa, e la camera gli gira intorno, sempre a 45°
  const cx = Math.sin(t * 0.021) * 110 - 10, cz = Math.sin(t * 0.013 + 1.3) * 120 + 10, yaw = t * 0.03 + 0.6, D = 185 - 80 * LOBBY.vicino;
  const ty = quota(cx, cz);
  camLobby.position.set(cx + Math.sin(yaw) * D * Math.SQRT1_2, ty + D * Math.SQRT1_2, cz + Math.cos(yaw) * D * Math.SQRT1_2);
  camLobby.lookAt(cx, ty, cz);
  LOBBY.cx = cx; LOBBY.cz = cz;
}
function tuffo(fine) {
  LOBBY.tuffo = 0; LOBBY.fine = fine; LOBBY.da = { p: camLobby.position.clone(), q: camLobby.quaternion.clone() };
  ui.buio.style.transition = 'none';
}
function animaTuffo(dt) {
  const T = (LOBBY.tuffo += dt), k = Math.min(1, T / 2.1), e = k * k * k;   // in picchiata: sempre più svelto
  LOBBY.p1.set(io.x, suoloIo(io.x, io.z) + 1.65, io.z);
  camLobby.position.lerpVectors(LOBBY.da.p, LOBBY.p1, e);
  // si gira a guardare giù, verso il punto dove cade
  LOBBY.mira.set(io.x, LOBBY.p1.y - 3, io.z);
  LOBBY.m.lookAt(camLobby.position, LOBBY.mira, LOBBY.su); LOBBY.q.setFromRotationMatrix(LOBBY.m);
  camLobby.quaternion.slerpQuaternions(LOBBY.da.q, LOBBY.q, Math.min(1, k * 1.8));
  LOBBY.cx = io.x; LOBBY.cz = io.z;
  ui.buio.style.opacity = Math.max(0, Math.min(1, (k - 0.55) / 0.35)).toFixed(3);
  if (k >= 1 && LOBBY.fine) { const f = LOBBY.fine; LOBBY.fine = null; LOBBY.tuffo = -1; f(); }
}
function disegnaLobby(dt, t) {
  scena.fog.color.copy(BUIO.chiaro); scena.fog.density = LOBBY.tuffo >= 0 ? 0.0042 + Math.pow(Math.min(1, LOBBY.tuffo / 2.1), 3) * 0.03 : 0.0042;
  cielo.intensity = 1.8; luna.intensity = 0.55; torcia.intensity = 0; alone.intensity = 0;   // dall'alto un filo più chiaro
  if (LOBBY.tuffo >= 0) animaTuffo(dt); else posaLobby(t, dt);
  const LB = HALF / NB, R = (LOBBY.tuffo >= 0 ? 160 : 190) * (TOCCO ? 0.75 : 1);   // sul telefono un po' meno bosco
  for (const p of PEZZI_RIVE) p.visible = true;
  for (const b of BLOCCHI) b.visible = Math.hypot(Math.max(0, Math.abs(b.userData.cx - LOBBY.cx) - LB), Math.max(0, Math.abs(b.userData.cz - LOBBY.cz) - LB)) < R;
  if (FONTE.acqua) FONTE.acqua.offset.y = -t * 0.12;
  if (acquaFossi) acquaFossi.offset.y = -t * 0.55;
  animaGuerrino(dt);
  renderer.render(scena, camLobby);
}

// Gioca (da capo) o Continua (dal checkpoint salvato)
function avviaPartita(salvato) {
  if (LOBBY.tuffo >= 0 || fase !== 'menu') return;
  mostra('menu', false); mostra('pannello', false); fuocoPad(null);
  staccaIntro();
  ascolto.context.resume?.(); if (!ambiente || !ambiente.isPlaying) sfumaDentro(); avviaLoop(); caricaTempesta();
  if (salvato) { ripristina(salvato, tGioco); io.tempo = salvato.tempo || 0; io.morti = salvato.morti || 0; mostraModo(); }
  else { cancellaSalvataggio(); preparaModo(); }
  // schermo intero e mouse vanno chiesti subito, dentro al clic
  if (TOCCO) document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {});
  else catturaMouse();
  tuffo(() => {
    document.body.classList.remove('fuori', 'lobby');
    fase = 'gioco'; tStoria = 0;
    avviaMusica();
    if (TOCCO) mostra('touch', true);
    if (!salvato) setTimeout(() => { if (!io.torcia && fase === 'gioco') didascalia(INGRESSO === 'tocco' ? 'Il tasto 🔦 accende la torcia.' : `Premi ${tasto('torcia')} per accendere la torcia.`, 6000); }, 9000);
    controllaOrizzontale();
    ui.buio.style.transition = 'opacity .9s'; requestAnimationFrame(() => { ui.buio.style.opacity = 0; setTimeout(() => { ui.buio.style.transition = ''; }, 1000); });
  });
}
// a ogni nuovo gioco, prima di partire: i comandi (comandi.js)
const COMANDI = creaComandi({
  via: () => { mostra('comandi', false); avviaPartita(null); },
  indietro: () => { mostra('comandi', false); mostra('menu', true); if (pad.attivo) fuocoPad($('gioca')); },
});
$('gioca').addEventListener('click', () => {
  if (LOBBY.tuffo >= 0 || fase !== 'menu') return;
  if (DEMO) { avviaPartita(null); return; }
  mostra('menu', false); mostra('comandi', true); COMANDI.apri();
  if (pad.attivo) fuocoPad($('comandi-via'));
});
$('continua').addEventListener('click', () => avviaPartita(leggiSalvataggio()));
pronto.then(() => {
  const s = leggiSalvataggio();
  if (s) { mostra('continua', true); $('gioca').textContent = 'Nuovo gioco'; $('continua').innerHTML = `Continua <small>${mmss(Math.round(s.tempo || 0))} · ${s.fogli}/10</small>`; }
});

// schermo intero (dove il browser lo lascia fare: non sull'iPhone)
function aggiornaSchermoIntero() {
  for (const b of document.querySelectorAll('.schermo-intero')) {
    b.hidden = !document.fullscreenEnabled;
    b.textContent = document.fullscreenElement ? 'Esci dallo schermo intero' : 'Schermo intero';
  }
}
for (const b of document.querySelectorAll('.schermo-intero')) b.addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  else document.documentElement.requestFullscreen?.().catch(() => {});
});
document.addEventListener('fullscreenchange', aggiornaSchermoIntero);
aggiornaSchermoIntero();

let tFosso = 0, tSalva = 5;
function ciclo() {
  requestAnimationFrame(ciclo);
  const vero = Math.min(0.05, orologio.getDelta()) * PROVA.tempo, dt = vero * (RONCOLA ? RONCOLA.tempo(vero) : 1), t = (tGioco += dt);   // sulla botta della roncola il mondo si pianta un attimo
  if (!Q) return;
  leggiPad(vero / PROVA.tempo);
  if (document.body.classList.contains('lobby')) { disegnaLobby(dt, t); return; }   // nel menu: la mappa dall'alto
  if (fase === 'gioco') {
    aggiornaBuio(dt);
    if (storia === 'solo' || storia === 'caccia' || (storia === 'casa' && BOSS.stato !== 'morto')) io.tempo += dt;   // il tempo della run parte quando Guerrino se ne va
    if (CHECK && (tSalva -= dt) < 0) { tSalva = 5; scriviSalvataggio(); }   // il tempo corre anche se chiudi
    if (io.volo) vola(dt); else if (CADUTA.t < 0) muoviGiocatore(dt);
    aggiornaTorcia(dt, t);
    aggiornaRete(dt, t);
    // PROVA.scena (le demo): succede solo la scena scelta, niente Papi, eventi o altri figli, e la torcia non si scarica
    if (PROVA.scena) { io.batteria = 1; io.morto = false; if (PROVA.scena === 'bimba') aggiornaBimba(dt, t); if (PROVA.scena === 'caro') aggiornaCaro(dt, t); if (PROVA.scena === 'roncola') provaRoncola(dt, t); if (PROVA.scena === 'gore' && bimba.stato === 'stordita' && t - bimba.tS > 0.8) { passa(bimba, 'prova', t); recita(bimba, 'fermo', false, 0.3); } }
    else if (!PROVA.congela) { aggiornaStoria(dt, t); aggiornaProgressione(t); aggiornaCaro(dt, t); aggiornaBimba(dt, t); }
    if (!PROVA.scena) { aggiornaCinghiale(dt, t); if (storia !== 'casa') aggiornaEventi(dt, t); }
    aggiornaDialogo(dt);
    cercaFoglio();
    if ((tFosso -= dt) < 0) { tFosso = 0.5; if (fosso) fosso.setVolume(Math.max(0, 1 - distFosso(io.x, io.z) / 45) * 0.6 * mixG('fosso')); }
  }
  if (FONTE.acqua) FONTE.acqua.offset.y = -t * 0.12;
  if (fase === 'finale') aggiornaTitoli(dt, t);
  if (fase === 'gioco' || fase === 'finale') { animaPowerUp(t); animaRoncola(dt, vero); aggiornaEffetti(dt); }
  if (acquaFossi) acquaFossi.offset.y = -t * 0.55;
  if (fase === 'gioco' || fase === 'morto') aggiornaCaduta(dt);
  aggiornaFerita(dt);
  if (fase === 'steso') { animaSteso(dt); if (storia === 'casa' && BOSSO) BOSSO.muoviCose(dt); }
  aggiornaPresina(dt); if (fase === 'scena') aggiornaDialogo(dt);
  if (fase === 'gioco' || fase === 'morto' || fase === 'steso' || fase === 'scena' || fase === 'finale') { disegnaStatico(dt); animaGuerrino(dt); if (fase === 'scena') papi.gelo = 0.3; animaPapi(dt); if (fase !== 'scena') animaFigli(dt); if (fase === 'morto') animaPresa(dt); aspettoPapi(dt); aggiornaVistaPapi(dt); if (fase === 'gioco' && !PROVA.scena) aggiornaApparizione(dt, tGioco); aggiornaDisgrega(dt); aggiornaScossi(dt); }
  TROFEI.guarda(dt);
  aggiornaGrida(dt); aggiornaFuria(dt); VOCE?.aggiorna(dt);
  if (FETICCI && fase !== 'pausa') FETICCI.aggiorna(dt, { io, occhio: camera.position, luce: EV.lampo, solo: papi.stato === 'assente' && SPETTRO.attesa < 0 && SFARFALLA.t < 0, fitta: (storia === 'solo' || storia === 'caccia') && !alSicuro() ? EV.nebbia : 0 });
  if (fase !== 'menu') { aggiornaMusica(dt); aggiornaRadioCaro(); }
  animaTelefono(dt);
  // accendi solo i pezzi di bosco vicini
  // oltre gli 80 m la nebbia copre tutto: conta il punto del blocco più vicino a me
  const LB = HALF / NB;
  for (const p of PEZZI_RIVE) { const u = p.userData; p.visible = io.volo || Math.hypot(Math.max(0, Math.abs(u.cx - io.x) - u.mezzo), Math.max(0, Math.abs(u.cz - io.z) - u.mezzo)) < 95; }
  for (const b of BLOCCHI) b.visible = Math.hypot(Math.max(0, Math.abs(b.userData.cx - io.x) - LB), Math.max(0, Math.abs(b.userData.cz - io.z) - LB)) < (TOCCO ? 70 : 80);
  aggiornaFov(dt); disegnaRiflesso();
  renderer.render(scena, camera);
  if (TEL3D.g.visible) { rendTel.render(scenaTel, camTel); telDisegnato = true; }
  else if (telDisegnato) { rendTel.clear(); telDisegnato = false; }
  misuraVerde();
}
ciclo();
