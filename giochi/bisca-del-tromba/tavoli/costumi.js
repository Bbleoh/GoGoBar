/* ════════════════════════════════════════════════════════════════
   COSTUMI dei cani di "Borsa dei Pani": pelo dipinto, occhi e il segno che ogni cane porta dal suo nome.
   Usato da ippodromo.js. ASPETTO[nome] = {
     sguardo: tondo|cattivo|sonno|furbo|spavento, occhi: colore dell'iride, taglia, pancia (1 = normale),
     segni: disegni nel pelo (vedi dipingi), vesti: (k) => pezzi attaccati a k.testa, k.collo, k.dorso, k.culo, k.zampe }
   Assi: testa → x verso il naso, y in alto (naso a .28, cranio largo .055, orecchie a x 0);
         collo → x lungo il collo; dorso e culo → x in avanti, y dalla schiena in su.
════════════════════════════════════════════════════════════════ */
import * as THREE from '../../resident-crevil/lib/three.module.min.js';
const TAU = Math.PI * 2, lim = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k;
const liscio = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* ── attrezzi ── */
const mats = {};
const M = (c, r, m) => mats[c + r + m] || (mats[c + r + m] = new THREE.MeshStandardMaterial({ color: c, roughness: r == null ? .6 : r, metalness: m || 0, side: THREE.DoubleSide }));
const luce = c => mats['l' + c] || (mats['l' + c] = new THREE.MeshBasicMaterial({ color: c }));
const ORO = () => M('#f0b92e', .28, .75), FERRO = () => M('#a9adb3', .35, .8), NERO = () => M('#141318', .45);
function pz(g, geo, m, x, y, z, rx, ry, rz) { const o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); o.rotation.set(rx || 0, ry || 0, rz || 0); o.castShadow = true; g.add(o); return o; }
const palla = (r, a) => new THREE.SphereGeometry(r, a || 14, 10), cil = (a, b, h, n, aperto) => new THREE.CylinderGeometry(a, b, h, n || 14, 1, !!aperto), cassa = (x, y, z) => new THREE.BoxGeometry(x, y, z), anello = (r, s, arco) => new THREE.TorusGeometry(r, s, 8, 28, arco || TAU);
const tubo = (p, r, n) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(v => new THREE.Vector3(...v))), n || 18, r, 7);
function disegno(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const due = f => [-1, 1].forEach(f);
// pezzi che tornano su più cani
const collare = (k, m, s) => pz(k.collo, anello(.066, s || .014), m, 0, 0, 0, 0, Math.PI / 2, 0).scale.set(1, 1.24, 1);
function cappello(k, m, r, h, falda, fascia) { const g = new THREE.Group(); g.position.set(-.005, .058, 0); g.rotation.z = .12; k.testa.add(g); pz(g, cil(r, r * .96, h, 20), m, 0, h / 2, 0); pz(g, cil(falda, falda, .008, 24), m, 0, .002, 0); if (fascia) pz(g, cil(r * 1.02, r * 1.0, h * .24, 20), fascia, 0, h * .16, 0); return g; }
function occhiali(k, lente, mont, tondi) { due(z => { const l = pz(k.testa, tondi ? cil(.029, .029, .006, 18) : cassa(.05, .034, .006), lente, .088, .036, z * .058, tondi ? Math.PI / 2 : 0, z * .18, 0); if (tondi) pz(k.testa, anello(.029, .004), mont, .088, .036, z * .061, 0, z * .18, 0); pz(k.testa, tubo([[.066, .04, z * .062], [.03, .043, z * .064], [-.015, .05, z * .052]], .0035, 8), mont); return l; }); pz(k.testa, cil(.0035, .0035, .1, 6), mont, .11, .047, 0, Math.PI / 2); }
function mosche(k, g, x, y, n, c) { const l = Array.from({ length: n }, (_, i) => { const f = new THREE.Group(); pz(f, palla(.011, 7), M(c || '#15130f')); due(z => { const a = pz(f, new THREE.CircleGeometry(.013, 6), k.ala, -.004, .009, z * .01, -Math.PI / 2 + z * .4); a.castShadow = false; }); g.add(f); return f; }); k.anima.push(t => l.forEach((f, i) => { const a = t * (5 + i * .9) + i * 2.1; f.position.set(x + Math.cos(a) * (.10 + .03 * i), y + Math.sin(a * 1.7) * .07 + .03 * Math.sin(t * 23 + i), Math.sin(a * 1.1) * .15); f.rotation.y = -a; })); }
const gocce = (k, g, x, y, c) => { const l = Array.from({ length: 5 }, () => pz(g, palla(.011, 7), c)); k.anima.push(t => l.forEach((d, i) => { const u = (t * 1.5 + i / 5) % 1; d.position.set(x - u * .22, y + u * .18 - u * u * .34, (i % 2 ? 1 : -1) * (.045 + u * .1)); d.scale.setScalar(1.15 - u * .7); })); };
const baffi = (k, m) => due(z => pz(k.testa, tubo([[.255, -.004, z * .008], [.245, -.012, z * .05], [.225, -.002, z * .085], [.215, .02, z * .097]], .009, 12), m));
const palma = (k, m, n) => { for (let i = 0; i < n; i++) { const a = -.9 + i / (n - 1) * 1.5; pz(k.collo, new THREE.ConeGeometry(.022, .15, 6), m, a * .11, .075 + .03 * Math.cos(a), 0, 0, 0, .55 - a * .25); } };

/* ── chi è chi ── */
export const ASPETTO = {
  'Fetente': { sguardo: 'tondo', occhi: '#9fc23a', segni: { sporco: 1, verde: 1 }, vesti: k => {   // la scia si vede
    const m = new THREE.MeshBasicMaterial({ color: '#8fce2e', transparent: true, opacity: .7, side: THREE.DoubleSide }), l = [0, 1, 2].map(i => { const o = pz(k.culo, tubo([[0, 0, 0], [-.09, .06, 0], [-.18, 0, 0], [-.27, .06, 0], [-.36, .01, 0]], .015, 20), m, -.12, .04 + i * .08, (i - 1) * .06); o.castShadow = false; return o; });
    k.anima.push(t => l.forEach((o, i) => { const u = (t * .8 + i / 3) % 1; o.position.x = -.08 - u * .16; o.position.y = .04 + i * .06 + u * .1; o.scale.set(1, 1 + .4 * Math.sin(t * 6 + i), 1); })); mosche(k, k.culo, -.05, .16, 4); } },
  'Guazzabuglio': { sguardo: 'spavento', occhi: '#5cb8d8', segni: { toppe: ['#c5472c', '#e3b23b', '#3f7fa6', '#5d8f45', '#efe6d2', '#3a2b26'] }, vesti: k => {
    ['#c5472c', '#3f7fa6', '#e3b23b', '#5d8f45'].forEach((c, i) => pz(k.testa, new THREE.ConeGeometry(.018, .11, 6), M(c), -.03 + i * .012, .085, (i - 1.5) * .02, (i - 1.5) * .45, 0, .5 - i * .3)); } },
  'Argo': { sguardo: 'tondo', occhi: '#3aa0c9', segni: { argo: 1 }, vesti: k => {   // Argo dai cento occhi
    due(z => [[-.02, .05, .034], [.035, .062, .02], [-.045, .01, .05]].forEach(p => k.occhio(k.testa, p[0], p[1], z * p[2], .0135, '#3aa0c9'))); collare(k, ORO()); } },
  'Lucifero': { sguardo: 'cattivo', occhi: '#ff3512', brace: 1, segni: { brace: 1 }, vesti: k => {
    due(z => pz(k.testa, new THREE.LatheGeometry([[.024, 0], [.021, .04], [.015, .085], [.006, .125], [0, .14]].map(p => new THREE.Vector2(...p)), 10), M('#a3130d', .3), -.005, .05, z * .03, z * .42, 0, .3));
    const f = pz(k.culo, new THREE.ConeGeometry(.045, .09, 4), M('#a3130d', .35), 0, 0, 0); f.scale.z = .3; k.coda = f; collare(k, M('#a3130d', .4)); } },
  'Molock': { sguardo: 'cattivo', occhi: '#ff9a1f', brace: 1, taglia: 1.08, pancia: 1.1, segni: {}, vesti: k => {
    due(z => pz(k.testa, tubo([[-.01, .045, z * .035], [-.02, .075, z * .1], [.02, .12, z * .135], [.06, .175, z * .115]], .017, 16), M('#e9dcc0', .4))); pz(k.testa, anello(.024, .005), ORO(), .285, -.038, 0, 0, Math.PI / 2); collare(k, ORO(), .02); pz(k.petto, cassa(.012, .07, .05), ORO(), .008, -.04, 0); } },
  'Giuda': { sguardo: 'furbo', occhi: '#b98a2c', segni: {}, vesti: k => {   // trenta denari
    const s = new THREE.Group(); s.position.set(.0, -.065, 0); k.petto.add(s); pz(s, palla(.05), M('#7b5330', .85)).scale.set(.9, 1, .9); pz(s, cil(.03, .014, .03, 10), M('#7b5330', .85), 0, .055, 0); pz(s, anello(.018, .005), M('#d9c08a'), 0, .042, 0, Math.PI / 2); collare(k, M('#d9c08a', .8), .007);
    const l = [0, 1, 2, 3].map(i => pz(s, cil(.018, .018, .005, 12), FERRO())); k.anima.push(t => { l.forEach((c, i) => { const u = (t * .9 + i / 4) % 1; c.position.set(-.05 - u * .3, .03 - u * u * .45 + u * .16, (i % 2 ? 1 : -1) * .05 * (1 + u)); c.rotation.set(t * 9 + i, t * 7, 0); c.visible = k.corre > .3; }); s.rotation.x = Math.sin(t * 8) * .15 * k.corre; }); } },
  'Big Yahu': { sguardo: 'cattivo', occhi: '#7d8f9c', taglia: 1.14, pancia: 1.28, segni: {}, vesti: k => { for (let i = 0; i < 15; i++) { const a = i / 15 * TAU; pz(k.collo, anello(.019, .0062), ORO(), 0, Math.cos(a) * .09, Math.sin(a) * .074, a, i % 2 ? .9 : -.9, 0); } const t = pz(k.petto, cil(.05, .05, .014, 22), ORO(), .01, -.06, 0, 0, 0, Math.PI / 2); pz(t, cassa(.055, .016, .014), M('#6b4a0a', .5)); } },
  'Loris': { sguardo: 'sonno', occhi: '#8b6b3c', segni: {}, vesti: k => { occhiali(k, new THREE.MeshPhysicalMaterial({ color: '#cfe8f5', roughness: .08, transparent: true, opacity: .32 }), NERO(), true); pz(k.testa, cassa(.012, .02, .016), M('#f3efe4'), .1, .05, 0); [['#2d5fa8', 0], ['#efe7d6', .03], ['#2d5fa8', .06]].forEach(p => pz(k.collo, anello(.067, .017), M(p[0], .9), p[1] - .03, 0, 0, 0, Math.PI / 2, 0).scale.y = 1.22); pz(k.petto, cassa(.02, .17, .06), M('#2d5fa8', .9), .012, -.075, -.03, .1, 0, .06); pz(k.petto, cassa(.021, .03, .061), M('#efe7d6', .9), .015, -.13, -.036, .1, 0, .06); } },
  'Gennarino': { sguardo: 'furbo', occhi: '#6a4a22', segni: {}, vesti: k => {   // cornetto portafortuna e cappello di Pulcinella
    collare(k, ORO(), .006); pz(k.petto, tubo([[0, -.01, 0], [.014, -.045, 0], [.002, -.08, 0], [.018, -.12, 0]], .015, 14), M('#e01b14', .2)); pz(k.petto, cil(.018, .018, .014, 10), ORO(), 0, -.006, 0);
    const c = pz(k.testa, new THREE.LatheGeometry([[.056, 0], [.058, .06], [.05, .13], [.026, .165], [0, .17]].map(p => new THREE.Vector2(...p)), 18), M('#f7f4ea', .9), -.012, .045, 0, 0, 0, .3); c.scale.z = .9; } },
  'Buscetta': { sguardo: 'furbo', occhi: '#5b4630', segni: {}, vesti: k => { occhiali(k, M('#0c0c10', .12), NERO(), false); const c = pz(k.testa, palla(.072, 18), M('#4f4a42', .95), -.008, .052, 0, 0, 0, .1); c.scale.set(1.12, .42, .98); const v = pz(k.testa, cil(.05, .05, .009, 18), M('#3f3a33', .95), .05, .046, 0, 0, 0, -.18); v.scale.z = .95; } },
  'Pippa': { sguardo: 'tondo', occhi: '#5d86a8', taglia: .9, segni: { sporco: .5 }, vesti: k => { // cerotto e ciuccio
    due(z => pz(k.testa, cassa(.05, .014, .004), M('#e7b98d', .9), .02, .055, z * .047, z * -.55, 0, z * .7)); pz(k.testa, cil(.027, .027, .008, 18), M('#5fb7e8', .4), .298, -.032, 0, 0, 0, Math.PI / 2); pz(k.testa, anello(.019, .005), M('#f5f1e4', .4), .315, -.045, 0, 0, .3, 0);
    const f = pz(k.testa, new THREE.ConeGeometry(.04, .05, 4), M('#ff8ab8'), -.02, .075, .04, Math.PI / 2, 0, 0); f.scale.z = .5; const h = pz(k.testa, new THREE.ConeGeometry(.04, .05, 4), M('#ff8ab8'), -.02, .075, -.005, -Math.PI / 2, 0, 0); h.scale.z = .5; } },
  'Scarsone': { sguardo: 'spavento', occhi: '#7a6a3a', segni: {}, vesti: k => { const b = M('#f2ede0', .95); [-.012, .012].forEach((x, i) => pz(k.testa, anello(.058, .012), b, x, .008, 0, 0, Math.PI / 2 + (i ? .2 : -.2), 0).scale.y = 1.1); pz(k.testa, cassa(.05, .012, .02), b, -.03, .07, .03, .3, .4, .5); ['pD', 'aS'].forEach(z => k.zampa(z, 5, b)); } },
  'Colabrodo': { sguardo: 'tondo', occhi: '#5d86a8', segni: { buchi: 1 }, vesti: k => { // lo scolapasta in testa
    const g = new THREE.Group(); g.position.set(-.006, .03, 0); g.rotation.z = .1; k.testa.add(g); const mt = new THREE.MeshStandardMaterial({ metalness: .7, roughness: .3, side: THREE.DoubleSide, alphaTest: .5, map: disegno(256, 128, (c, w, h) => { c.fillStyle = '#c3c8cd'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'destination-out'; for (let y = 0; y < 5; y++) for (let x = 0; x < 16; x++) { c.beginPath(); c.arc(x * 16 + (y % 2) * 8 + 4, 22 + y * 18, 4.6, 0, 7); c.fill(); } }) }); pz(g, new THREE.SphereGeometry(.082, 26, 12, 0, TAU, 0, Math.PI / 2), mt); pz(g, anello(.084, .006), FERRO(), 0, 0, 0, Math.PI / 2); due(z => pz(g, anello(.024, .005, Math.PI), FERRO(), 0, 0, z * .086, Math.PI / 2 * z, 0, 0)); } },
  'Fellatio': { sguardo: 'furbo', occhi: '#6f8a4a', segni: {}, vesti: k => { // attore di Shakespeare: gorgiera e cappello con la piuma
    for (let i = 0; i < 30; i++) { const a = i / 30 * TAU, p = pz(k.collo, anello(.027, .0095), M('#fbf8ef', .85), .015, Math.cos(a) * .108, Math.sin(a) * .092, 0, 0, 0); p.rotation.order = 'XYZ'; p.rotation.set(a, 0, 0); p.scale.z = 1.7; } pz(k.collo, anello(.1, .012), M('#efe9da', .9), .015, 0, 0, 0, Math.PI / 2, 0).scale.y = 1.15;
    const c = pz(k.testa, palla(.07, 18), M('#6d1f3d', .95), -.02, .058, .012, .25, 0, .1); c.scale.set(1.1, .4, 1.1); pz(k.testa, tubo([[.0, .08, .05], [-.05, .15, .06], [-.13, .15, .05], [-.18, .1, .05]], .012, 14), M('#f1d27a', .9)).scale.z = .8; } },
  'Bastardo': { sguardo: 'cattivo', occhi: '#d09a2a', segni: { toppe: ['#4a3220', '#b9733a', '#d8c6a6'], cicatrici: 1 }, vesti: k => { collare(k, NERO(), .016); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; pz(k.collo, new THREE.ConeGeometry(.0115, .038, 7), FERRO(), 0, Math.cos(a) * .098, Math.sin(a) * .08, a, 0, 0); } pz(k.testa, anello(.012, .003), ORO(), -.07, .06, .05); } },
  'Infingardo': { sguardo: 'sonno', occhi: '#8794a0', pancia: 1.14, segni: {}, vesti: k => { // papalina da notte
    const t = disegno(64, 64, (c) => { for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#f4efe0' : '#4467b0'; c.fillRect(0, i * 16, 64, 16); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 2.5); const m = new THREE.MeshStandardMaterial({ map: t, roughness: .95 }); const P = [[0, .035, 0], [-.03, .1, 0], [-.09, .13, 0], [-.15, .09, 0], [-.18, .02, 0]], R = [.062, .052, .038, .024, .012]; for (let i = 0; i < 4; i++) { const a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); pz(k.testa, cil(R[i + 1], R[i], l * 1.1, 16), m, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, 0, 0, Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2); } pz(k.testa, palla(.026), M('#f4efe0', 1), -.185, 0, 0); pz(k.testa, anello(.06, .014), M('#f4efe0', 1), 0, .038, 0, Math.PI / 2); } },
  'Galeotto': { sguardo: 'furbo', occhi: '#5f6b52', segni: { strisce: 1 }, vesti: k => { // pigiama a righe, berretto e palla al piede
    const c = pz(k.testa, cil(.056, .058, .045, 20), new THREE.MeshStandardMaterial({ map: disegno(8, 48, c => { for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#f1ede2' : '#1b1b20'; c.fillRect(0, i * 12, 8, 12); } }), roughness: .9 }), -.008, .072, 0, 0, 0, .12); c.scale.z = .9; k.zampa('pD', 6, FERRO()); const cat = Array.from({ length: 6 }, () => pz(k.g, anello(.018, .005), FERRO())), b = pz(k.g, palla(.075, 18), NERO()); k.dopo.push((m, t) => { const z = m.zampe.pD, bx = -.95 - .05 * Math.sin(t * 9) * k.corre, by = .075 + Math.abs(Math.sin(t * 11)) * .08 * k.corre; b.position.set(bx, by, .1); b.rotation.z = t * 9 * k.corre; cat.forEach((c, i) => { const u = (i + .5) / 6; c.position.set(mix(z[0], bx, u), Math.max(.02, mix(z[1] + .06, by, u) - Math.sin(u * Math.PI) * .03), mix(.06, .1, u)); c.rotation.set(i % 2 ? 1.5 : 0, 0, 0); }); }); } },
  'Pisciasotto': { sguardo: 'spavento', occhi: '#7ab0d0', taglia: .92, segni: {}, vesti: k => { const m = M('#fdfbf4', .95); k.fascia(-.47, -.19, .02, m, 1); due(z => { pz(k.culo, cassa(.045, .03, .01), M('#6fc0ea', .5), .17, .03, z * .118); }); gocce(k, k.culo, .02, -.12, M('#ffe26a', .2)); } },
  'Cacato': { sguardo: 'tondo', occhi: '#7a5a30', segni: { sporco: 1.4, marrone: 1 }, vesti: k => { // la carta igienica se la porta dietro
    pz(k.culo, cil(.05, .05, .09, 20), M('#faf7ee', 1), .04, .045, 0, Math.PI / 2); pz(k.culo, cil(.02, .02, .092, 12), M('#b58d5e', 1), .04, .045, 0, Math.PI / 2); const g = new THREE.PlaneGeometry(.75, .085, 24, 1), o = pz(k.culo, g, M('#faf7ee', 1), 0, 0, 0, 0, 0, 0), p = g.attributes.position; k.anima.push(t => { for (let i = 0; i <= 24; i++) { const u = i / 24, x = -.02 - u * mix(.18, .78, k.corre), y = .085 - u * mix(.5, .02, k.corre) + Math.sin(u * 9 - t * 13) * .045 * u * (.2 + k.corre); [0, 1].forEach(j => p.setXYZ(i + j * 25, x, y, (j - .5) * .085)); } p.needsUpdate = true; g.computeVertexNormals(); }); mosche(k, k.culo, -.02, .2, 3); } },
  'Sburato': { sguardo: 'spavento', occhi: '#6a9a5a', segni: {}, vesti: k => { // occhialoni da aviatore e sciarpa
    const c = pz(k.testa, new THREE.SphereGeometry(.07, 18, 10, 0, TAU, 0, Math.PI * .56), M('#5b3a22', .7), -.012, .008, 0, 0, 0, .25); c.scale.set(1.05, 1, .92); due(z => { pz(k.testa, anello(.03, .008), ORO(), .068, .055, z * .034, 0, Math.PI / 2 - z * .6, .4); pz(k.testa, cil(.028, .028, .006, 16), M('#bfe3f0', .08, .2), .068, .055, z * .034, 0, -z * .6, Math.PI / 2); }); sciarpa(k, '#e8e0cc', .5); } },
  'Pistorius': { sguardo: 'tondo', occhi: '#4c7fa0', segni: {}, vesti: k => { ['pD', 'pS'].forEach(z => k.lama(z)); pz(k.testa, anello(.06, .012), M('#2f6fb5', .8), -.008, .012, 0, 0, Math.PI / 2, 0).scale.y = 1.08; } },
  'Mostro': { sguardo: 'cattivo', occhi: '#d8e04a', brace: 1, taglia: 1.1, segni: { cuciture: 1, verdastro: 1 }, vesti: k => { due(z => { pz(k.collo, cil(.014, .014, .06, 10), FERRO(), -.03, .01, z * .085, Math.PI / 2); pz(k.collo, cil(.024, .024, .016, 6), FERRO(), -.03, .01, z * .115, Math.PI / 2); }); pz(k.testa, cassa(.1, .035, .092), M('#17181a', .9), -.008, .065, 0, 0, 0, .1); for (let i = 0; i < 5; i++) pz(k.testa, new THREE.ConeGeometry(.012, .035, 4), M('#17181a', .9), .035, .046, (i - 2) * .019, 0, 0, -2.6); } },
  'China Delice': { sguardo: 'furbo', occhi: '#8a5a2a', segni: {}, vesti: k => { // la lanterna del ristorante, la scatola d'asporto
    collare(k, M('#d3231a', .5), .012); const l = new THREE.Group(); l.position.set(.02, -.065, 0); k.petto.add(l); pz(l, palla(.05, 12), M('#d3231a', .6)).scale.y = .82; [.04, -.04].forEach(y => pz(l, cil(.022, .022, .012, 12), ORO(), 0, y, 0)); pz(l, cil(.006, .012, .05, 8), ORO(), 0, -.07, 0); k.anima.push(t => { l.rotation.z = Math.sin(t * 9) * .3 * k.corre; });
    const s = new THREE.Group(); s.position.set(-.02, .005, 0); k.dorso.add(s); pz(s, new THREE.CylinderGeometry(.095, .068, .12, 4), M('#fbf7ee', .8), 0, .06, 0, 0, Math.PI / 4); pz(s, cil(.026, .026, .098, 12), M('#d3231a', .6), 0, .062, 0, Math.PI / 2); due(z => pz(s, cil(.0045, .0045, .24, 6), M('#a8683a', .7), .02, .17, z * .02, z * .1, 0, -.35)); } },
  'Latitante': { sguardo: 'furbo', occhi: '#4e4a40', segni: {}, vesti: k => { occhiali(k, new THREE.MeshPhysicalMaterial({ color: '#dfe8ee', roughness: .1, transparent: true, opacity: .3 }), NERO(), true); pz(k.testa, palla(.026), M('#eaa583', .6), .135, .03, 0).scale.set(1.5, 1, 1); due(z => pz(k.testa, cassa(.05, .018, .034), M('#2b1b12', 1), .165, .005, z * .024, 0, z * .3, -.1)); cappello(k, M('#8a7a5c', .95), .056, .075, .1, M('#3a3026', .9)); bavero(k, '#a08c66'); } },
  'Colluso': { sguardo: 'furbo', occhi: '#4e4a40', segni: {}, vesti: k => { cappello(k, M('#1a1a1f', .85), .055, .078, .1, M('#efe9da', .9)); collare(k, M('#f3efe4', .9), .02); pz(k.petto, cassa(.022, .03, .036), M('#a3130d', .5), .006, -.012, 0); pz(k.petto, cassa(.012, .17, .045), M('#a3130d', .5), .008, -.11, 0); const v = new THREE.Group(); v.position.set(-.02, .105, 0); k.dorso.add(v); pz(v, cassa(.2, .13, .045), M('#4a2c1a', .45), 0, -.04, 0); pz(v, anello(.028, .006, Math.PI), M('#4a2c1a', .45), 0, .026, 0); due(x => pz(v, cassa(.02, .018, .05), ORO(), x * .06, -.015, 0)); [[-.05, .3], [.02, -.2], [.07, .15]].forEach(p => pz(v, cassa(.05, .06, .002), M('#5f9a5a', .9), p[0], .035, .026, 0, 0, p[1])); } },
  'Ciarlatano': { sguardo: 'furbo', occhi: '#8a4fa8', segni: {}, vesti: k => { const c = cappello(k, M('#17151d', .35), .052, .135, .088, M('#8a2fb0', .5)); pz(c, cassa(.04, .055, .002), M('#fffdf5', .7), .01, .06, .055, .1, 0, .25); baffi(k, M('#17110d', .8)); const f = pz(k.collo, new THREE.ConeGeometry(.032, .05, 4), M('#8a2fb0', .5), .03, -.095, .026, Math.PI / 2); f.scale.z = .6; const h = pz(k.collo, new THREE.ConeGeometry(.032, .05, 4), M('#8a2fb0', .5), .03, -.095, -.026, -Math.PI / 2); h.scale.z = .6; collare(k, M('#fffdf5', .8), .012); } },
  'Bangkok': { sguardo: 'tondo', occhi: '#8a5a2a', segni: {}, vesti: k => { for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; pz(k.collo, palla(.023, 9), M(['#f59a1b', '#ffcf3a', '#f7f2e6', '#c3216a'][i % 4], .85), -.02 + Math.cos(a) * -.02, Math.cos(a) * .092, Math.sin(a) * .076); } for (let i = 0; i < 4; i++) pz(k.petto, palla(.02, 9), M(i % 2 ? '#c3216a' : '#f59a1b', .85), .004, -.03 - i * .033, 0); pz(k.testa, new THREE.LatheGeometry([[.05, 0], [.052, .014], [.036, .03], [.038, .042], [.022, .06], [.023, .07], [.009, .1], [0, .15]].map(p => new THREE.Vector2(...p)), 16), ORO(), -.012, .05, 0, 0, 0, .15); } },
  'Varenne': { sguardo: 'tondo', occhi: '#5a3818', taglia: 1.08, segni: { stella: 1 }, vesti: k => { // il Capitano: criniera, paraocchi e finimenti
    palma(k, M('#2a1408', .95), 9); const c = M('#1a1410', .5); pz(k.testa, anello(.048, .006), c, .15, -.002, 0, 0, Math.PI / 2).scale.set(.8, .9, 1); due(z => { const p = pz(k.testa, new THREE.SphereGeometry(.036, 12, 8, 0, Math.PI), c, .058, .03, z * .052, 0, z > 0 ? -.5 : Math.PI + .5, 0); p.scale.set(1, 1, .6); pz(k.testa, tubo([[-.01, .05, z * .05], [.07, .0, z * .058], [.15, -.004, z * .04]], .005, 10), c); }); pz(k.testa, new THREE.ConeGeometry(.02, .09, 7), M('#2a1408', .95), .025, .068, 0, 0, 0, -1.9); } },
  'Killer': { sguardo: 'cattivo', occhi: '#ff2a1a', brace: 1, segni: { cicatrici: 1 }, vesti: k => { const m = pz(k.testa, new THREE.SphereGeometry(.0665, 20, 12), M('#101014', .8), .035, .0, 0); m.scale.set(1.25, .98, .95); m.position.y = .001; const r = M('#c3161c', .75); pz(k.testa, anello(.066, .009), r, .012, .022, 0, 0, Math.PI / 2, 0).scale.y = .98; k.coperto = true; nastro(k, '#c3161c'); due(z => k.occhio(k.testa, .104, .03, z * .046, .0165, '#ff2a1a', 'cattivo')); } },
  'Sudone': { sguardo: 'sonno', occhi: '#7a5a3a', taglia: 1.02, pancia: 1.36, segni: { lucido: 1 }, vesti: k => { const m = M('#f7f3ea', 1); pz(k.testa, anello(.06, .015), m, -.004, .012, 0, 0, Math.PI / 2, 0).scale.y = 1.06; pz(k.testa, anello(.0615, .0155), M('#d8232a', 1), -.004, .012, 0, 0, Math.PI / 2, 0).scale.set(1, 1.06, .35); k.zampa('aD', 5, m); k.zampa('aS', 5, m); gocce(k, k.testa, .02, .06, M('#a8dcf5', .1)); } },
  'Brasiles': { sguardo: 'tondo', occhi: '#4a8a3a', segni: {}, vesti: k => { ['#18a046', '#ffd81f', '#18a046'].forEach((c, i) => pz(k.collo, anello(.069, .014), M(c, .8), (i - 1) * .024, 0, 0, 0, Math.PI / 2, 0).scale.y = 1.24); pz(k.petto, new THREE.ConeGeometry(.075, .13, 3), M('#ffd81f', .8), .012, -.055, 0, Math.PI, Math.PI / 2, 0).scale.z = .3; const c = ['#ffd81f', '#18a046', '#2a62c4', '#ff5fa2']; for (let i = 0; i < 9; i++) { const a = (i - 4) * .26, f = pz(k.testa, new THREE.SphereGeometry(.02, 8, 8), M(c[i % 4], .85), -.03, .062 + Math.cos(a) * .09, Math.sin(a) * .1, a); f.scale.set(.35, 3.6, .8); } pz(k.testa, anello(.052, .009), ORO(), -.008, .03, 0, 0, Math.PI / 2 - .2, 0); } },
  'Stabbio': { sguardo: 'sonno', occhi: '#6a5a30', segni: { sporco: 1.6, marrone: 1 }, vesti: k => { // paglia dappertutto
    const p = M('#e2c25a', .95); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; const c = cappello(k, p, .054, .05, .115, M('#7a2c1c', .9)); for (let i = 0; i < 14; i++) { const a = r() * TAU; pz(c, cil(.002, .003, .07, 4), p, Math.cos(a) * .115, .002, Math.sin(a) * .115, Math.sin(a) * 1.5, 0, -Math.cos(a) * 1.5); } for (let i = 0; i < 16; i++) pz(k.culo, cil(.003, .003, .13, 4), p, .02 + r() * .18, .0 + r() * .025, (r() - .5) * .15, r() * 3, r() * 3, r() * 3); mosche(k, k.culo, .05, .2, 3); } },
};
function bavero(k, c) { const g = new THREE.CylinderGeometry(.115, .082, .1, 18, 1, true, .5, TAU - 1); pz(k.collo, g, M(c, .95), -.03, 0, 0, 0, 0, -Math.PI / 2).scale.x = 1.15; }
function sciarpa(k, c, l) { pz(k.collo, anello(.07, .02), M(c, 1), -.02, 0, 0, 0, Math.PI / 2, 0).scale.y = 1.2; coda(k, k.collo, c, -.03, .07, .05, l, .07); }
function nastro(k, c) { coda(k, k.testa, c, -.05, .03, .02, .24, .022); coda(k, k.testa, c, -.05, .025, -.02, .2, .022); }
function coda(k, g, c, x, y, z, l, w) { const geo = new THREE.PlaneGeometry(l, w, 12, 1), p = geo.attributes.position; pz(g, geo, M(c, .95)); k.anima.push(t => { for (let i = 0; i <= 12; i++) { const u = i / 12, o = Math.sin(u * 7 - t * 15 + z * 40) * .035 * u; [0, 1].forEach(j => p.setXYZ(i + j * 13, x - u * l * mix(.35, 1, k.corre), y - u * mix(l * .8, l * .12, k.corre) + o + (j - .5) * w, z + o)); } p.needsUpdate = true; geo.computeVertexNormals(); }); }

/* ── occhi: bianco, iride, pupilla e palpebra che fa l'espressione ── */
const PALPEBRA = { tondo: [.35, 0], cattivo: [.95, .5], sonno: [1.35, 0], furbo: [1.0, -.12], spavento: [0, 0] };
function occhio(k, g, x, y, z, r, iride, sguardo) {
  const o = new THREE.Group(), s = Math.sign(z) || 1; o.position.set(x, y, z); o.rotation.y = -s * .95; g.add(o); o.scale.setScalar(sguardo === 'spavento' ? 1.22 : 1);
  pz(o, palla(r, 14), M('#fbf8f0', .15)).castShadow = false; pz(o, palla(r * .62, 12), k.brace ? luce(iride) : M(iride, .2), r * .52, 0, 0).castShadow = false; pz(o, palla(r * .36, 10), M('#050505', .1), r * .88, 0, 0).castShadow = false; pz(o, palla(r * .14, 6), luce('#ffffff'), r * 1.12, r * .3, r * .15).castShadow = false;
  const p = PALPEBRA[sguardo] || PALPEBRA.tondo, l = pz(o, new THREE.SphereGeometry(r * 1.14, 14, 8, 0, TAU, 0, Math.PI / 2), k.pelle); l.castShadow = false; k.palpebre.push([l, p, s]); l.rotation.set(s * p[1], 0, -p[0] + .35);
  return o;
}

/* ── vestizione ── */
const ala = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .5, side: THREE.DoubleSide, depthWrite: false });
export function vesti(lev, nome, colore) {
  const comuni = new Set(Object.values(mats));
  if (lev.costume) { lev.costume.gruppi.forEach(g => { lev.g.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); const m = o.material; if (m && m !== ala && !comuni.has(m)) { if (m.map) m.map.dispose(); m.dispose(); } }); }); }
  const A = ASPETTO[nome] || { sguardo: 'tondo', occhi: '#7a5a30', segni: {} }, G = () => { const g = new THREE.Group(); g.rotation.order = 'YZX'; lev.g.add(g); return g; };
  const k = { testa: G(), collo: G(), dorso: G(), culo: G(), g: G(), ala, anima: [], dopo: [], palpebre: [], corre: 0, brace: A.brace, pelle: new THREE.MeshStandardMaterial({ color: colore, roughness: .75 }) };
  k.petto = new THREE.Group(); k.petto.position.set(-.01, -.085, 0); k.collo.add(k.petto);
  k.gruppi = [k.testa, k.collo, k.dorso, k.culo, k.g];
  k.occhio = (g, x, y, z, r, c, s) => occhio(k, g, x, y, z, r, c, s || A.sguardo);
  // fascia attorno alla zampa z, al nodo n di quelli disegnati da Levriero.posa
  k.zampa = (z, n, m) => { const o = pz(k.g, cil(1, 1, .055, 12), m); k.dopo.push(lv => { const p = lv.nodi[z]; if (!p) return; const a = p[n], b = p[n + 1]; o.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[4]); o.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2; const r = a[2] * 1.45; o.scale.set(r, 1, r); }); };
  // lama in carbonio al posto della zampa di dietro
  k.lama = z => { lev.lame = true; const g = tubo([[0, .02, 0], [-.035, -.05, 0], [-.045, -.11, 0], [-.01, -.165, 0], [.05, -.182, 0], [.1, -.178, 0]], .012, 20), o = pz(k.g, g, M('#1c1f24', .22, .45)); o.scale.z = 2.4; const c = pz(k.g, cil(.036, .024, .1, 12), M('#2f6fb5', .4)); k.dopo.push(lv => { const p = lv.nodi[z]; if (!p) return; const a = p[5], b = p[7], an = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2; o.position.set(a[0], a[1], a[4]); o.rotation.z = an; c.position.set(a[0], a[1] + .03, a[4]); c.rotation.z = an; }); };
  k.fascia = (x0, x1, d, m) => { lev.fascia(x0, x1, d, m); };
  lev.lame = false; if (lev.panno) { lev.g.remove(lev.panno.m); lev.panno.m.geometry.dispose(); lev.panno = null; }
  if (A.vesti) A.vesti(k);
  if (!k.coperto) due(z => k.occhio(k.testa, .086, .03, z * .043, .0175, A.occhi));
  lev.costume = k; lev.taglia = A.taglia || 1; lev.pancia = A.pancia || 1; lev.g.scale.setScalar(1.35 * lev.taglia);
}
export function muovi(lev, t, foga, dorme) {
  const k = lev.costume; if (!k) return; k.corre = foga;
  const [T, C, D, B] = lev.perni; [[k.testa, T], [k.collo, C], [k.dorso, D], [k.culo, B]].forEach(([g, p]) => { g.position.set(p[0], p[1], p[2]); g.rotation.set(0, p[4], p[3]); });
  k.petto.rotation.z = -C[3] - foga * .55 + Math.sin(t * 10) * .12 * foga;
  const b = Math.sin(t * .9 + lev.fase0 * 9) > .985 || dorme > .7; k.palpebre.forEach(([l, p, s]) => { l.rotation.z = (b ? -1.75 : -p[0]) + .35; });
  k.anima.forEach(f => f(t)); k.dopo.forEach(f => f(lev, t));
  if (k.coda && lev.fineCoda) { const p = lev.fineCoda; k.coda.position.set(0, 0, 0); k.culo.updateMatrix(); k.coda.position.set(p[0], p[1], p[4]).applyMatrix4(new THREE.Matrix4().copy(k.culo.matrix).invert()); k.coda.rotation.z = p[5] - lev.perni[3][3] - Math.PI / 2; }
}

/* ── pelo: un disegno per cane (768x384), diviso in rettangoli per pezzo ── */
export const ATLANTE = { torso: [0, 0, 1, .42], collo: [0, .42, .3, .2], testa: [.3, .42, .36, .2], mandibola: [.66, .42, .16, .1], lingua: [.66, .52, .08, .1], ocD: [.74, .52, .04, .1], ocS: [.78, .52, .04, .1], orD: [.82, .42, .09, .2], orS: [.91, .42, .09, .2], coda: [0, .62, 1, .08], aD: [0, .7, .5, .15], aS: [.5, .7, .5, .15], pD: [0, .85, .5, .15], pS: [.5, .85, .5, .15] };
const NR = 256, RUM = new Float32Array(NR * NR); { let s = 12345; for (let i = 0; i < RUM.length; i++) { s = (s * 16807) % 2147483647; RUM[i] = s / 2147483647; } }
function rum(x, y) { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), I = i & 255, J = (j & 255) * NR, I1 = (i + 1) & 255, J1 = ((j + 1) & 255) * NR; return (RUM[J + I] * (1 - u) + RUM[J + I1] * u) * (1 - v) + (RUM[J1 + I] * (1 - u) + RUM[J1 + I1] * u) * v; }
const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
export function dipingi(lev, mt, nome, sm) {
  const W = 768, H = 384, S = (ASPETTO[nome] || {}).segni || {}, b = rgb(mt.b), p = rgb(mt.p), z = rgb(mt.z), s = mt.s ? rgb(mt.s) : null, naso = [16, 14, 16], rosa = [214, 104, 118];
  if (!lev.tela) { lev.tela = document.createElement('canvas'); lev.tela.width = W; lev.tela.height = H; }
  const g = lev.tela.getContext('2d'), im = g.createImageData(W, H), D = im.data, o = sm * 17.3, top = S.toppe ? S.toppe.map(rgb) : null, c = [0, 0, 0];
  const misto = (q, k) => { c[0] += (q[0] - c[0]) * k; c[1] += (q[1] - c[1]) * k; c[2] += (q[2] - c[2]) * k; };
  for (const n in ATLANTE) {
    const A = ATLANTE[n], x0 = Math.round(A[0] * W), y0 = Math.round(A[1] * H), w = Math.round(A[2] * W), h = Math.round(A[3] * H), lung = { torso: 1, collo: .3, testa: .34, coda: .45 }[n] || .55, zampa = /^[ap][DS]$/.test(n);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const u = i / (w - 1), v = j / (h - 1), th = v * TAU, su = Math.cos(th), sotto = liscio(.15, .95, -su), X = u * lung, N = rum(u * lung * 14 + o, su * 3 + Math.abs(Math.sin(th)) * 2 + o), F = rum(u * lung * 60 + o, v * 120), F2 = rum(u * lung * 150 + F * 2, v * 190 + 40);
      c[0] = b[0]; c[1] = b[1]; c[2] = b[2]; let pelo = 1;
      if (n === 'torso') misto(p, sotto); else if (n === 'collo') misto(p, sotto * .8); else if (zampa) misto(z, liscio(.2, .6, u));
      else if (n === 'testa') { misto(p, Math.max(sotto * .9, liscio(.6, .85, u) * .65)); } else if (n === 'mandibola') { misto(p, 1); }
      else if (n === 'lingua') { c[0] = rosa[0]; c[1] = rosa[1]; c[2] = rosa[2]; pelo = .3; } else if (n[0] === 'o' && n[1] === 'c') { c[0] = b[0]; pelo = 1; }
      const tronco = n === 'torso' || n === 'collo';
      if (s && mt.m === 1 && (tronco || (zampa && u < .55) || n === 'coda')) misto(s, .85 * liscio(.12, .5, Math.sin(X * 62 + N * 5 + Math.sin(th * 2) * .8) - sotto * .7));
      if (s && mt.m === 2 && (tronco || (zampa && u < .35) || n === 'coda' || n[0] === 'o' || n === 'testa')) { const m = n === 'testa' ? (u < .5 ? .75 - u * .3 : .2) + (N - .5) * .3 : n[0] === 'o' ? 1 : rum(X * 5.2 + o, su * 1.5 + (th > Math.PI ? 9 : 0) + o) + (F - .5) * .1; misto(s, liscio(.53, .58, m)); }
      if (top) { const cx = X * 7, q = rum(cx + o, su * 2 + (th > Math.PI ? 7 : 0) + o), q2 = rum(cx * .8 + 31, su * 1.7 + o + 5), t = top[Math.floor(lim(q * 1.7 + q2 * 1.3 - .8, 0, .999) * top.length)]; misto(t, n === 'testa' && u > .6 ? .4 : .92); }
      // segni dal nome
      if (S.argo && tronco && sotto < .7) { const q = [X * 13 % 1 - .5, ((v * 11 + (Math.floor(X * 13) % 2) * .5) % 1) - .5], r = Math.hypot(q[0], q[1]); if (r < .4) misto([244, 238, 220], 1); if (r < .27) misto([44, 132, 170], 1); if (r < .13) misto([10, 12, 18], 1); }
      if (S.brace && (tronco || zampa)) { const q = Math.abs(rum(X * 15 + o, su * 4 + 3) - .5); misto([255, 92, 14], (1 - liscio(.0, .035, q)) * .95); }
      if (S.buchi && tronco) { const q = Math.hypot((X * 17 + (Math.floor(v * 14) % 2) * .5) % 1 - .5, v * 14 % 1 - .5); if (q < .3) misto([22, 16, 14], .9); }
      if (S.strisce && (tronco || (zampa && u < .8) || n === 'coda')) { const q = (X * (n === 'torso' ? 13 : 11)) % 1; misto(q < .5 ? [236, 231, 218] : [24, 24, 30], .94); }
      if (S.verdastro) misto([96, 128, 84], .55);
      if (S.cuciture && tronco) [.24, .52, .8].forEach(q => { const d = u - q - Math.sin(th * 2 + q * 9) * .02; if (Math.abs(d) < .0035 || (Math.abs(d) < .017 && Math.sin(th * 14) > .72)) misto([20, 14, 14], .95); });
      if (S.cicatrici && (n === 'torso' || n === 'testa')) [[.2, 1.1], [.62, 5.1], [.4, .9]].forEach(q => { const d = (u - q[0]) + (th - q[1]) * .12; if (Math.abs(th - q[1]) < .55 && Math.abs(d) < .006) misto([216, 130, 118], .95); });
      if (S.stella && n === 'testa' && su > .35 && u < .75) misto([244, 238, 226], liscio(.6, .8, su - Math.abs(u - .4) * .6 + .2));
      if (S.sporco) { const q = rum(X * 9 + 3 + o, su * 3 + 11); misto(S.verde ? [86, 104, 34] : [66, 42, 20], lim(S.sporco * (liscio(.5, .72, q) * .65 + (zampa ? liscio(.35, .9, u) * .6 : sotto * .35)), 0, .9)); }
      if (n === 'testa' && u > .905) { c[0] = naso[0]; c[1] = naso[1]; c[2] = naso[2]; pelo = .2; }
      if (zampa && u > .93) misto([40, 32, 28], .55);
      const k = 1 + ((F - .5) * .34 + (F2 - .5) * .3 + (N - .5) * .22) * pelo, d = ((y0 + j) * W + x0 + i) * 4; D[d] = c[0] * k; D[d + 1] = c[1] * k; D[d + 2] = c[2] * k; D[d + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
}
let ciuffi; export function setole() { if (ciuffi) return ciuffi; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256); let s = 99; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 3800; i++) { const x = r() * 256, y = r() * 256, l = 8 + r() * 16, v = r() < .5 ? 40 + r() * 60 : 160 + r() * 80; g.strokeStyle = `rgba(${v},${v},${v},.45)`; g.lineWidth = .7 + r() * .8; [0, 256, -256].forEach(d => { g.beginPath(); g.moveTo(x + d, y); g.lineTo(x + d + l, y + (r() - .5) * 3); g.stroke(); }); } ciuffi = new THREE.CanvasTexture(c); ciuffi.wrapS = ciuffi.wrapT = THREE.RepeatWrapping; ciuffi.repeat.set(5, 4); return ciuffi; }
