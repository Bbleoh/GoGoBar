/* GOGOME 3D, il corpo: corporature, braccia, gambe, scarpe e vestiti. Gli id sono quelli di avatar.js (senza la categoria). */
import { T, sm, mix, v3, mescola, scuro, chiaro, memo, mat, ORO, oro, metti, uovo, anello, cilindro, P, smax, plastilina, tubo, tela, C, bolla } from './gogome3d-attrezzi.js?v=1';
import { COLLO, MANO, PALMO } from './gogome3d-cose.js?v=1';

const PI = Math.PI, specchio = f => { f(-1); f(1); };
const NERO = '#1f1f24', PANNA = '#f7f3e8', PORPORA = '#8e1f2f', GIALLO = '#f0bc42';

/* l = larghezza, p = pancia, sp = spalle, su = gambe più lunghe, pr = profondità */
const CORPI = {
  medio: { l: 1, p: 0, sp: 0, su: 0, pr: .82 }, smilzo: { l: .8, p: -.03, sp: -.02, su: .06, pr: .8 }, tondo: { l: 1.12, p: .22, sp: 0, su: -.08, pr: .9 },
  armadio: { l: 1.12, p: -.12, sp: .2, su: .14, pr: .78 }, tappo: { l: 1.12, p: .06, sp: .02, su: -.3, pr: .88 }, lungagnone: { l: .86, p: -.02, sp: .02, su: .42, pr: .8 }
};
const PROF = [[-.42, .16], [-.455, .31], [-.52, .42], [-.62, .49], [-.78, .54], [-1, .6], [-1.25, .65], [-1.45, .665], [-1.58, .62], [-1.64, .5], [-1.66, .3]];
const raggio = y => { for (let i = 1; i < PROF.length; i++) if (y >= PROF[i][0]) { const [a, ra] = PROF[i - 1], [b, rb] = PROF[i]; return mix(ra, rb, (y - a) / (b - a)); } return PROF.at(-1)[1]; };
export function corpo(nome) {
  return memo('corpo' + nome, () => {
    const c = CORPI[nome] || CORPI.medio;
    const pos = (a, y, ex = 0) => {
      const r = raggio(y) * c.l + c.sp * sm(-1.3, -.72, y) * sm(-.44, -.6, y) + c.p * (c.p > 0 ? Math.sin(PI * sm(-.55, -1.85, y)) ** .8 * 1.05 : sm(-.75, -1.25, y) * sm(-1.72, -1.5, y) * .8), s = Math.sin(a), k = Math.cos(a);
      return v3(s * (r + ex), y, k * (r * c.pr + ex) + (c.p > 0 ? c.p * .45 * Math.sin(PI * sm(-.6, -1.75, y)) * Math.max(0, k) : 0));
    };
    const N = 96, M = 56, p = [], uv = [], idx = [];
    for (let j = 0; j <= M; j++) { const t = j / M, y = t < .16 ? mix(-.42, -.52, t / .16) : t > .84 ? mix(-1.52, -1.66, (t - .84) / .16) : mix(-.52, -1.52, (t - .16) / .68); for (let i = 0; i <= N; i++) { const q = pos((i / N - .5) * 2 * PI, y); p.push(q.x, q.y, q.z); uv.push(i / N, 1 - (sy(y) - 152) / 88); if (i && j) { const o = j * (N + 1) + i; idx.push(o - N - 2, o - 1, o - N - 1, o - 1, o, o - N - 1); } } }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); G.setIndex(idx); G.computeVertexNormals();
    const n = G.attributes.normal; for (let j = 0; j <= M; j++) { const a = j * (N + 1), q = v3().fromBufferAttribute(n, a).add(v3().fromBufferAttribute(n, a + N)).normalize(); n.setXYZ(a, q.x, q.y, q.z); n.setXYZ(a + N, q.x, q.y, q.z); }
    return { ...c, nome, pos, geo: G };
  });
}
/* i disegni dei vestiti usano le misure di avatar.js: x 120 = il centro del petto (24..216 = tutto il giro), y 154 = collo, 238 = fondo */
const sy = y => 154 + (-.44 - y) / 1.22 * 84, yy = s => -.44 - (s - 154) / 84 * 1.22, ang = x => (x - 120) / 96 * PI;

/* ── stampa: colore e rilievo disegnati insieme ── */
function stampa(chiave, base, disegna) {
  return memo('stampa' + chiave, () => {
    const W = 1024, H = 512, u = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.lineCap = x.lineJoin = 'round'; x.scale(W / 192, H / 88); x.translate(-24, -152); return [c, x]; }), [a, b] = u.map(q => q[1]);
    a.fillStyle = base; a.fillRect(0, 0, 240, 260); b.fillStyle = '#808080'; b.fillRect(0, 0, 240, 260);
    const gr = al => { const v = Math.round(128 + 50 * al); return `rgb(${v},${v},${v})`; }, s = {
      f(d, col, al = 1) { const q = new Path2D(d); a.fillStyle = col; a.fill(q); b.fillStyle = gr(al); b.fill(q); return s; },
      t(d, col, w, al = 1) { const q = new Path2D(d); if (col) { a.strokeStyle = col; a.lineWidth = w; a.stroke(q); } b.strokeStyle = gr(al); b.lineWidth = w; b.stroke(q); return s; },
      c(x, y, r, col, al = 1) { return s.f(`M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`, col, al); },
      giro(y0, y1, col, al = 1) { return s.f(`M0 ${y0}H240V${y1}H0Z`, col, al); },
      piega(d) { return s.t(d, 0, 1.1, -2); },   // cucitura: solo nel rilievo
      testo(x, y, l, t, col) { a.fillStyle = col; a.font = `400 ${l}px Anton, Impact, sans-serif`; a.textAlign = 'center'; a.fillText(t, x, y); return s; },
      fiore(x, y, r, p, c) { for (let i = 0; i < 5; i++) s.c(x + Math.cos(i * 1.257) * r, y + Math.sin(i * 1.257) * r, r * .74, p, .4); return s.c(x, y, r * .55, c, .8); }
    };
    disegna(s);
    // sotto il mento un po' d'ombra
    const g = a.createLinearGradient(0, 152, 0, 172); g.addColorStop(0, 'rgba(40,14,26,.34)'); g.addColorStop(1, 'rgba(40,14,26,0)'); a.fillStyle = g; a.fillRect(0, 150, 240, 24);
    const [m, r] = u.map(([c], i) => { const t = new T.CanvasTexture(c); if (!i) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.wrapS = T.RepeatWrapping; return t; });
    return { map: m, bumpMap: r, dispose() { m.dispose(); r.dispose(); } };
  });
}
const ripeti = (l, f) => l.map(f), serie = (n, f) => Array.from({ length: n }, (_, i) => f(i, n > 1 ? i / (n - 1) : 0));

/* ════ VESTITI: k = colore scelto, a = il gogome.
   b base, m maniche, lun lunghe, nuda braccia nude, polso, g pantaloni, corti, riga, s scarpe, guanti, tipo di materiale, t(stampa), giu(attrezzi del corpo) ════ */
const st = c => mat(c, 'stoffa'), vi = c => mat(c, 'vinile'), JEANS = '#4a6284';
const risvolti = (col, basso = 204, largo = 26) => s => s.f(`M104 150 L120 ${basso} L${120 - largo * .82} ${basso - 22} L${120 - largo} 172 L98 150Z M136 150 L120 ${basso} L${120 + largo * .82} ${basso - 22} L${120 + largo} 172 L142 150Z`, col, 2);
const VESTITI = {
  maglietta: k => ({ b: k, m: k, g: JEANS, t: s => s.piega('M0 231H240'), giu: b => b.girocollo(scuro(k, .1)) }),
  felpa: k => ({ b: k, m: k, lun: 1, g: '#34343c', polso: scuro(k, .14), t: s => s.giro(229, 245, scuro(k, .14), -.5).f('M97 205 H143 L151 226 H89Z', scuro(k, .06), 2.4), giu: b => { b.cappuccio(k); specchio(s => { b.filo([[120 + s * 7, 160], [120 + s * 9, 172], [120 + s * 8, 186]], .02, st(PANNA)); b.bottone(120 + s * 8, 188, .034, vi(PANNA)); }); } }),
  righe: k => ({ b: PANNA, m: PANNA, lun: 1, polso: k, g: JEANS, righe: k, t: s => ripeti([172, 188, 204, 220], y => s.giro(y, y + 7, k, .3)), giu: b => b.girocollo(k) }),
  salopette: k => ({ b: k, m: k, g: '#4d73a8', t: s => s.f('M97 186 H143 V212 H97Z', '#4d73a8', 2).giro(206, 260, '#4d73a8', 2).t('M99 188.5 H141', '#e8c98a', .8, 2).f('M108 193 h24 v14 q-12 6 -24 0Z', '#42659a', 3), giu: b => { b.girocollo(scuro(k, .1)); specchio(s => { b.nastro([[120 + s * 19, 188], [120 + s * 21, 170], [120 + s * 21, 157]], .062, .022, st('#4d73a8')); b.bottone(120 + s * 19, 190, .05, oro()); }); } }),
  canotta: (k, a) => ({ b: PANNA, m: a.pelle, nuda: 1, g: '#7d7a68', t: s => { s.f('M101 150 Q103 178 120 179 Q137 178 139 150Z', a.pelle, -1).f('M88 150 Q90 176 70 186 L0 186 V150Z M152 150 Q150 176 170 186 L240 186 V150Z', a.pelle, -1); serie(24, i => s.piega(`M${28 + i * 8} 188V240`)); s.t('M101 150 Q103 178 120 179 Q137 178 139 150', '#fff', 2.4, 2); } }),
  hawaii: k => ({ b: k, m: k, g: '#e3cf9f', t: s => { serie(24, i => s.fiore(32 + (i % 8) * 24 + (i >> 3 & 1 ? 12 : 0), 174 + (i >> 3) * 24, 5, '#fff6df', '#f2b233')); s.t('M120 172 V240', scuro(k, .3), 1.4, 3); }, giu: b => { b.colletto(chiaro(k, .12)); [184, 200, 216, 230].forEach(y => b.bottone(124, y, .03, vi('#fff6df'))); } }),
  cravatta: k => ({ b: '#2c3040', m: '#2c3040', lun: 1, g: '#2c3040', s: '#17130f', polsino: '#fff', t: s => { s.f('M100 150 L120 210 L140 150Z', '#fff', 0); risvolti('#3b4056', 208)(s); s.piega('M120 208V240').f('M136 184h12v3h-12Z', '#fff', 2); }, giu: b => { b.cravatta(k); b.colletto('#fff', .7); b.bottone(120, 216, .036, vi('#12141c')); } }),
  pelle: k => ({ b: k, m: '#24211f', lun: 1, g: '#2b2b32', s: '#17130f', lucida: 1, t: s => { s.f('M0 150 H106 L114 186 L116 240 H0Z M240 150 H134 L126 186 L124 240 H240Z', '#24211f', 2); risvolti('#37322f', 190, 30)(s); s.piega('M94 206 l14 4 M146 206 l-14 4 M0 226H114 M126 226H240'); }, giu: b => { b.filo([[113, 190], [115, 214], [116, 238]], .016, mat('#d8d4cc', 'metallo')); b.filo([[127, 190], [125, 214], [124, 238]], .016, mat('#d8d4cc', 'metallo')); specchio(s => { b.bottone(120 + s * 25, 172, .026, mat('#d8d4cc', 'metallo')); b.bottone(120 + s * 26, 160, .026, mat('#d8d4cc', 'metallo')); }); b.fascia(-1.47, .1, .035, vi('#1a1716')); b.fibbia(mat('#d8d4cc', 'metallo'), -1.47); } }),
  polo: (k, a) => ({ b: '#ecc540', m: '#ecc540', g: '#8b8474', s: '#5a4530', t: s => s.f('M113 150 L120 178 L127 150Z', a.pelle, -1).t('M120 178 V188', '#c39a1c', 6, 2).f('M88 216 q10 -7 14 3 q-4 10 -13 6Z M140 224 q9 -9 14 -1 q-1 9 -11 6Z M52 190 q8 -6 12 2 q-6 8 -12 -2Z', 'rgba(110,70,30,.55)', 0), giu: b => { b.colletto('#f7d868'); b.bottone(120, 183, .026, vi('#fff6df')); } }),
  marf: () => ({ b: '#8d97a8', m: '#2a2f3c', lun: 1, g: '#4c5d78', s: '#1f1f24', t: s => { s.f('M0 150 H102 Q95 200 103 240 H0Z M240 150 H138 Q145 200 137 240 H240Z', '#2a2f3c', 2.2).f('M110 192 h20 v22 h-20Z', '#e6e9ee', .6).f('M112 211 v-9 l4 -4 v13Z M118 211 v-16 h4 v16Z M124 211 v-11 h4 v11Z', '#2a2f3c', .6); }, giu: b => { b.cappuccio('#727d90'); specchio(s => b.filo([[120 + s * 7, 160], [120 + s * 8, 178], [120 + s * 7, 188]], .02, st('#eef1f5'))); } }),
  crivo: () => ({ b: '#24565a', m: '#1f8560', lun: 1, g: '#6485b4', s: '#8a5832', polso: '#1a6a4b', t: s => { s.f('M0 150 H106 L111 240 H0Z M240 150 H134 L129 240 H240Z', '#1f8560', 2.4).f('M106 150 H98 L103 206 L111 220Z M134 150 H142 L137 206 L129 220Z', '#8a4fc0', 3).f('M100 172 l5 6 -4 6Z M140 172 l-5 6 4 6Z', '#3ddbe2', 3); s.f('M80 206h18v15h-18Z M142 206h18v15h-18Z', '#1a7050', 3.4).giro(231, 245, '#1a6a4b', -.6); }, giu: b => b.sciarpone('#1d6570') }),
  tromba: () => ({ b: '#fbfaf5', m: '#fbfaf5', lun: 1, polso: '#fff', g: '#1c1812', s: '#0f0d0a', t: s => { s.f('M0 150 H100 L120 200 L140 150 H240 V240 H128 L120 230 L112 240 H0Z', '#30291a', 2.2); serie(20, i => { const x = 29 + i * 9.6; if (Math.abs(x - 120) > 14) s.t(`M${x} ${Math.abs(x - 120) < 22 ? 186 : 150}V240`, '#6b5a2a', .9, 2.4); }); s.t('M100 150 L120 200 L140 150', ORO, 2.2, 3); }, giu: b => { b.colletto('#fff', .7); b.papillon('#15120d'); [207, 218].forEach(y => b.bottone(120, y, .034, oro())); b.filo([[122, 212], [134, 222], [147, 206]], .014, oro()); } }),
  carabiniere: () => ({ b: '#20232f', m: '#20232f', lun: 1, polso: '#c7352b', g: '#20232f', riga: '#c7352b', s: '#0f0d0a', t: s => s.piega('M120 170 V240').f('M90 178h16v12h-16Z M134 178h16v12h-16Z', '#262a38', 2.6), giu: b => { b.colletto('#c7352b', .8); b.nastro([[96, 157], [120, 188], [146, 218]], .075, .02, vi(PANNA)); b.fascia(-1.38, .13, .035, vi(PANNA)); b.fibbia(oro(), -1.38); [180, 194, 208].forEach(y => b.bottone(122, y, .03, mat('#dfe3e8', 'metallo'))); specchio(s => b.spallina(s, '#dfe3e8')); } }),
  neko: () => ({ b: PANNA, m: PANNA, lun: 1, zampe: 1, g: PANNA, s: PANNA, tipo: 'vinile', t: s => s.f('M70 240 q4 -30 22 -22 q14 8 8 22Z M170 240 q-4 -30 -22 -22 q-14 8 -8 22Z', '#d2452f', .3), giu: b => { b.fascia(-.6, .1, .05, vi('#d2452f'), .1); b.medaglia(-1.02, .27); uovo(.085, oro(), b.pos(0, -.68, .06).toArray(), b.G); } }),
  oro: () => ({ b: ORO, m: ORO, lun: 1, g: ORO, s: ORO, guanti: ORO, tipo: 'metallo', t: s => s.f('M84 164 Q104 158 118 170 V198 Q98 206 84 192Z M156 164 Q136 158 122 170 V198 Q142 206 156 192Z', '#ffd56a', 4).t('M96 208 Q120 214 144 208 M96 219 Q120 225 144 219 M120 200V240', '#a86f14', 1.6, -2.4), giu: b => { b.fascia(-.58, .12, .05, oro()); b.fascia(-1.5, .14, .06, oro()); specchio(s => { [0, 1].forEach(i => { const o = uovo([.27 - i * .03, .2, .26 - i * .03], oro(), [s * (b.spalla + .04 + i * .07), -.72 - i * .11, 0], b.G); o.rotation.z = -s * .5; }); }); bolla(C.stella(.1, .5), .05, mat('#d2322d', 'lucido'), b.a(120, 226)); } }),
  papi: () => ({ b: '#121017', m: '#121017', lun: 1, g: '#0d0b11', s: '#08070a', guanti: '#d8d2cc', t: s => s.f('M104 150 L120 196 L136 150Z', '#221e2c', -1).piega('M120 196V240'), giu: b => { b.falda(-2.32, 1.16, st('#121017'), { strappi: 1, apri: .12 }); b.bavero('#1b1824'); } }),
  celeste: () => calcio('#8cc9ee', s => s.f('M78 150 H92 L84 240 H64Z M162 150 H148 L156 240 H176Z', '#fff', .2), '#fff', PANNA),
  bianconera: () => calcio(PANNA, s => serie(10, i => s.f(`M${19 + i * 19.2 + 4.8} 150h9.6v90h-9.6Z`, NERO, .2)), NERO, NERO),
  giallorossa: () => calcio(PORPORA, s => s.f('M76 150 H90 L80 240 H60Z M164 150 H150 L160 240 H180Z', GIALLO, .2).testo(120, 216, 38, '10', GIALLO).testo(24, 212, 34, '10', GIALLO).testo(216, 212, 34, '10', GIALLO), GIALLO, PANNA),
  vito: () => ({ b: '#73757c', m: '#73757c', g: '#e0d1ae', corti: 1, s: '#3c3d44', t: s => s.f('M92 210 q8 -6 12 2 q2 12 -8 10Z M138 200 q10 -4 11 6 q-8 8 -13 2Z', '#5c5e66', 0).piega('M0 231H240'), giu: b => b.girocollo('#5f6168') }),
  dado: () => ({ b: '#fffaf0', m: '#fffaf0', lun: 1, g: '#d2452f', s: '#d2452f', tipo: 'vinile', giu: b => { const L = .74, y0 = -1.06; metti(memo('dado', () => plastilina([(x, y, z) => { const a = Math.abs(x) - L + .16, c = Math.abs(y - y0) - .6 + .16, d = Math.abs(z) - .66 + .16; return Math.min(Math.max(a, c, d), 0) + Math.hypot(Math.max(a, 0), Math.max(c, 0), Math.max(d, 0)) - .16; }], { da: [-.95, -1.85, -.9], a: [.95, -.3, .9], h: .04 })), vi('#fffaf0'), null, b.G); const p = (x, y, z, r) => { const o = new T.Group(); o.position.set(x, y, z); o.rotation.y = r; b.G.add(o); uovo([.095, .095, .03], mat('#17100e', 'lucido'), [0, 0, 0], o); }; [[-.4, .34], [.4, .34], [0, 0], [-.4, -.34], [.4, -.34]].forEach(([x, y]) => p(x, y0 + y, .66, 0)); [[-.35, .32], [0, 0], [.35, -.32]].forEach(([z, y]) => specchio(s => p(s * L, y0 + y, z, PI / 2))); [[-.38, .32], [.38, -.32]].forEach(([x, y]) => p(x, y0 + y, -.66, 0)); }, fuori: .24 }),
  impermeabile: () => ({ b: '#f0cb35', m: '#f0cb35', lun: 1, g: JEANS, s: '#3f8a4f', stivali: 1, tipo: 'vinile', polso: '#dcb520', t: s => s.t('M120 160 V240', '#c99e14', 1.6, 3).f('M84 206h20v4h-20Z M136 206h20v4h-20Z', '#dcb520', 3), giu: b => { b.falda(-1.95, 1.12, vi('#f0cb35'), { apri: .03 }); b.cappuccio('#f0cb35', 'vinile'); [180, 198, 216].forEach(y => { b.filo([[114, y], [126, y]], .02, st('#6b520c')); b.bottone(114, y, .036, vi('#6b520c')); }); } }),
  accappatoio: (k, a) => ({ b: k, m: k, lun: 1, polso: chiaro(k, .35), g: a.pelle, s: PANNA, tipo: 'opaco', t: s => s.f('M106 150 L120 192 L134 150Z', a.pelle, -1), giu: b => { b.falda(-2.1, 1.1, mat(k, 'opaco'), { apri: .16 }); specchio(s => b.nastro([[120 + s * 17, 156], [120 + s * 11, 176], [120 - s * 2, 200]], .1, .035, mat(chiaro(k, .35), 'opaco'))); b.fascia(-1.24, .12, .04, mat(chiaro(k, .35), 'opaco')); b.fiocco(-1.24, chiaro(k, .35)); } }),
  pigiama: () => ({ b: '#93c4e2', m: '#93c4e2', lun: 1, polso: '#fff', g: '#93c4e2', s: '#f08fb4', pantofole: 1, t: s => { serie(24, i => { const x = 32 + (i % 8) * 24 + (i >> 3 & 1 ? 12 : 0), y = 176 + (i >> 3) * 22; if (Math.abs(x - 120) < 5) return; i % 2 ? s.f(stellina(x, y, 5.5), '#fff3c4', .5) : s.f(`M${x} ${y - 6}a6 6 0 1 0 6 8a6 6 0 0 1 -6 -8Z`, '#fff3c4', .5); }); s.t('M120 172 V240', '#6fa6c8', 1.4, 3); }, giu: b => { b.colletto('#fff'); [184, 202, 220].forEach(y => b.bottone(122.5, y, .034, vi('#fff'))); } }),
  smoking: () => ({ b: PANNA, m: PANNA, lun: 1, polsino: '#fff', g: NERO, s: '#0f0d0a', t: s => { s.f('M102 150 L120 206 L138 150Z', '#fff', 0); risvolti('#1f1f24', 206)(s); s.piega('M120 206V240'); }, giu: b => { b.colletto('#fff', .7); b.papillon('#15151a'); b.bottone(120, 214, .036, vi('#15151a')); const o = b.a(147, 184); uovo([.05, .05, .035], vi('#d2322d'), [0, 0, .02], o); uovo([.035, .06, .02], vi('#3f7d3a'), [.03, -.06, .01], o); } }),
  toga: (k, a) => ({ b: '#f6f1e4', m: a.pelle, nuda: 1, g: a.pelle, s: '#9a6232', t: s => { s.f('M0 150 H120 L74 200 L0 186Z', a.pelle, -1); serie(7, i => s.piega(`M${132 + i * 9} 150 L${84 + i * 14} 240`)); }, giu: b => { b.falda(-2.3, 1.08, st('#f6f1e4'), { onde: 1 }); b.nastro([[131, 153], [108, 172], [80, 198], [60, 206]], .09, .035, st('#8e1f2f')); b.bottone(131, 158, .075, oro()); } }),
  kimono: k => ({ b: k, m: k, lun: 1, ampie: 1, g: k, s: '#5c3a1e', t: s => { ripeti([[50, 184], [84, 222], [156, 226], [186, 186], [150, 176]], ([x, y]) => s.fiore(x, y, 4.4, chiaro(k, .6), '#f2b233')); }, giu: b => { b.falda(-2.28, .98, st(k), { apri: .04 }); b.nastro([[139, 155], [126, 178], [110, 200]], .1, .03, st('#fbf6ea')); b.nastro([[101, 155], [114, 178], [130, 200]], .1, .05, st('#fbf6ea')); b.fascia(-1.24, .32, .04, st(NERO)); b.fascia(-1.24, .07, .055, st(ORO)); const o = b.a(24, yy2(-1.2), .08); specchio(s => { const x = uovo([.2, .15, .07], st(NERO), [s * .18, .02, 0], o); x.rotation.z = s * .25; }); uovo(.08, st(ORO), [0, 0, .03], o); } }),
  pane: () => ({ b: '#d2452f', m: '#d2452f', g: PANNA, s: NERO, t: s => s.f('M92 168 H148 V224 H92Z', PANNA, 2.6).testo(120, 217, 46, '1', NERO), giu: b => { b.girocollo('#a83322'); specchio(s => { b.filo([[120 + s * 27, 180], [120 + s * 50, 180], [120 + s * 95, 180]], .022, st(PANNA)); b.filo([[120 + s * 27, 214], [120 + s * 50, 214], [120 + s * 95, 214]], .022, st(PANNA)); }); } }),
  mariachi: () => ({ b: NERO, m: NERO, lun: 1, polso: ORO, g: NERO, riga: ORO, s: '#17130f', t: s => { s.f('M104 150 L120 206 L136 150Z', '#fff', -1).t('M103 150 Q108 190 96 240 M137 150 Q132 190 144 240', ORO, 2.6, 3); ripeti([[82, 180], [158, 180], [80, 214], [160, 214]], ([x, y]) => s.t(`M${x - 5} ${y}q5 -8 5 0 q0 8 5 0`, ORO, 1.5, 3)); }, giu: b => { b.colletto('#fff', .7); b.papillon('#d2322d', 1.45); [186, 202, 218].forEach(y => specchio(s => b.bottone(120 + s * 12, y, .032, oro()))); } }),
  scheletro: () => ({ b: '#17151b', m: '#17151b', lun: 1, g: '#17151b', s: '#17151b', guanti: PANNA, riga: PANNA, davanti: 1, t: s => { s.t('M120 164 V226', PANNA, 5, 1); [[172, 24, 5], [183, 25, 6], [194, 23, 6], [205, 18, 5]].forEach(([y, l, q]) => s.t(`M${120 - l} ${y} Q120 ${y + q * 2} ${120 + l} ${y}`, PANNA, 4.4, 1)); s.f('M98 217 Q120 230 142 217 L136 238 Q120 226 104 238Z', PANNA, 1); } }),
  astronauta: () => ({ b: '#f1f3f5', m: '#f1f3f5', lun: 1, polso: '#3a78b8', g: '#f1f3f5', s: '#8c8f9a', stivali: 1, guanti: '#c9ced4', t: s => s.t('M88 160 L99 178 M152 160 L141 178', '#3a78b8', 4.4, 1).piega('M0 222H240 M0 200H84 M156 200H240'), giu: b => { b.fascia(-.56, .13, .07, mat('#c9ced4', 'metallo')); const o = b.a(120, 194, .02); const s = metti(memo('pannello', () => plastilina([(x, y, z) => { const a = Math.abs(x) - .24, c = Math.abs(y) - .17, d = Math.abs(z) - .02; return Math.min(Math.max(a, c, d), 0) + Math.hypot(Math.max(a, 0), Math.max(c, 0), Math.max(d, 0)) - .045; }], { da: [-.36, -.3, -.15], a: [.36, .3, .15], h: .02 })), vi('#d9dee3'), null, o); bolla(C.ellisse(.09, .055, 5), .015, mat('#1d3850', 'lucido'), o, .06).position.x = -.11; uovo([.04, .04, .025], vi('#d2452f'), [.07, .04, .07], o); uovo([.032, .032, .025], vi('#e4b33c'), [.16, .04, .07], o); [-.05, -.1].forEach(y => tubo([[-.18, y, .065], [.18, y, .065]], .012, vi('#7d8490'), o, 4)); metti(memo('zaino', () => plastilina([(x, y, z) => { const a = Math.abs(x) - .36, c = Math.abs(y + .98) - .3, d = Math.abs(z + .68) - .1; return Math.min(Math.max(a, c, d), 0) + Math.hypot(Math.max(a, 0), Math.max(c, 0), Math.max(d, 0)) - .13; }], { da: [-.6, -1.55, -1.05], a: [.6, -.45, -.3], h: .04 })), vi('#dfe4e8'), null, b.G); specchio(s => tubo([[s * .3, -.72, -.75], [s * .56, -.62, -.3], [s * .4, -.78, .36], b.pos(s * .42, -1.02, .03).toArray()], .04, vi('#8c929e'), b.G)); } }),
  coccodrillo: () => ({ b: '#56a45c', m: '#56a45c', lun: 1, g: '#56a45c', s: '#3b7d43', guanti: '#56a45c', t: s => { s.f('M97 150 Q88 200 98 240 H142 Q152 200 143 150Z', '#efe6ab', 1); ripeti([172, 188, 204, 220], y => s.t(`M94 ${y} Q120 ${y + 5} 146 ${y}`, '#cbbd72', 1.4, -1)); }, giu: b => { const v = vi('#56a45c'), g = vi('#efe6ab'); tubo([[0, -1.45, -.35], [.1, -1.75, -.85], [.35, -2.05, -1.1], [.75, -2.2, -1.05]], t => .27 * (1 - t) + .03, v, b.G); [[0, -.62, -.42, 1], [0, -.86, -.53, 1.1], [0, -1.12, -.6, 1.2], [0, -1.38, -.64, 1.1], [.07, -1.52, -.86, .9], [.22, -1.74, -1.04, .7]].forEach(([x, y, z, s]) => { const o = metti(memo('spina', () => new T.ConeGeometry(.1, .22, 20)), g, [x, y, z], b.G); o.rotation.x = -PI / 2 - (y < -1.4 ? -.8 : 0); o.scale.set(.6 * s, s, s); }); b.cappuccio('#56a45c', 'vinile'); specchio(s => { const p = [s * .2, -.44, -.62]; uovo([.1, .12, .1], v, p, b.G); uovo([.055, .06, .03], mat('#fff', 'lucido'), [p[0], p[1] + .02, p[2] - .085], b.G); }); } }),
  jackpot: () => ({ b: '#d2322d', m: '#d2322d', lun: 1, polso: ORO, g: '#1c1812', s: ORO, brilla: 1, t: s => { serie(16, r => serie(48, i => { const v = Math.abs(Math.sin(i * 127.1 + r * 311.7) * 43758.5) % 1; s.c(26 + i * 4 + (r % 2) * 2, 154 + r * 5.6, 1.9, v > .86 ? '#ffd9b0' : mescola('#a01a1c', '#f0523c', v), 1 + v * 2); })); s.f('M104 150 L120 206 L136 150Z', '#1c1812', -1); risvolti(ORO, 206)(s); }, giu: b => { b.papillon(ORO, 1.2, 'metallo'); b.bottone(120, 214, .045, oro()); } })
};
const yy2 = y => sy(y);
function stellina(x, y, r) { return 'M' + serie(10, i => { const a = -PI / 2 + i * PI / 5, q = i % 2 ? r * .48 : r; return (x + Math.cos(a) * q).toFixed(1) + ' ' + (y + Math.sin(a) * q).toFixed(1); }).join('L') + 'Z'; }
function calcio(b, t, col, g) { return { b, m: b, g, corti: 1, calze: b, s: NERO, polso: col, t: s => { t(s); s.piega('M0 231H240'); }, giu: x => x.girocollo(col, .05) }; }

/* ── attrezzi per i vestiti: tutto si appoggia alla superficie del corpo, qualunque corporatura abbia ── */
function sarta(B, G, spalla) {
  const p = (x, y, ex = 0) => B.pos(ang(x), yy(y), ex);
  // una linea disegnata sul petto, con abbastanza punti da seguire la curva
  const segui = (l, ex, n = 22) => { const c = new T.CatmullRomCurve3(l.map(q => v3(q[0], q[1], 0))); return serie(n + 1, i => { const q = c.getPoint(i / n); return p(q.x, q.y, ex); }); };
  // striscia piatta e bombata lungo una linea
  const striscia = (pts, h, sp, m, chiusa) => {
    const cu = new T.CatmullRomCurve3(pts.map(q => q.p), !!chiusa), n = chiusa ? 96 : 40, L = 12, pos = [], idx = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, c = cu.getPoint(t), d = cu.getTangent(t), f = v3(c.x, 0, c.z / B.pr).normalize(), l = d.clone().cross(f).normalize(), nn = l.clone().cross(d).normalize(), fine = chiusa ? 1 : Math.min(1, sm(-.03, .03, Math.min(t, 1 - t)));
      for (let k = 0; k <= L; k++) { const a = k / L * 2 * PI, u = Math.cos(a), w = Math.sin(a), q = c.clone().addScaledVector(l, Math.sign(u) * Math.abs(u) ** .5 * h / 2 * fine).addScaledVector(nn, Math.sign(w) * Math.abs(w) ** .8 * sp * fine); pos.push(q.x, q.y, q.z); if (i && k) { const o = i * (L + 1) + k; idx.push(o - L - 2, o - L - 1, o - 1, o - 1, o - L - 1, o); } }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const x = metti(g, m.side === 2 ? m : Object.assign(m.clone(), { side: 2, userData: { mia: 1 } }), null, G); x.userData.mia = 1; return x;
  };
  const s = {
    G, spalla, pos: B.pos,
    a(x, y, ex = 0) { const o = new T.Group(), q = p(x, y, ex), n = p(x + 2, y).sub(p(x - 2, y)).cross(p(x, y - 2).sub(p(x, y + 2))).normalize(), l = v3(0, 1, 0).cross(n).normalize(); o.position.copy(q); o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(l, n.clone().cross(l), n)); G.add(o); return o; },
    filo: (l, r, m) => tubo(segui(l, r * .5), r, m, G, 40),
    nastro: (l, h, sp, m) => striscia(segui(l, sp * .4).map(q => ({ p: q })), h, sp, m),
    fascia: (y, h, sp, m) => striscia(serie(32, i => ({ p: B.pos(-PI + i / 32 * 2 * PI, y, sp * .3) })), h, sp, m, 1),
    bottone(x, y, r, m) { const o = s.a(x, y); uovo([r, r, r * .5], m, [0, 0, r * .15], o); return o; },
    fibbia(m, y) { const o = s.a(120, sy(y), .035); bolla(C.ellisse(.085, .075, 5), .035, m, o); },
    girocollo: (c, r = .04) => tubo(serie(33, i => { const a = -PI + i / 32 * 2 * PI; return B.pos(a, -.5 - .035 * Math.cos(a), .012); }), r, st(c), G, 60),
    // colletto da camicia: due ali
    colletto(c, g = 1) { const m = mat(c, 'stoffa', { side: 2 }); specchio(q => { const pos = [], idx = [], n = 18; for (let i = 0; i <= n; i++) { const a = q * mix(.06, 2.9, i / n), l = mix(.2, .1, sm(0, .5, i / n)) * g, pu = Math.max(0, 1 - i / 5) * .07 * g; for (let j = 0; j <= 4; j++) { const t = j / 4, w = B.pos(a + q * pu * t, -.475 - l * t, .02 + .055 * Math.sin(t * PI * .8)); pos.push(w.x, w.y, w.z); if (i && j) { const o = i * 5 + j; idx.push(o - 6, o - 5, o - 1, o - 1, o - 5, o); } } } const G2 = new T.BufferGeometry(); G2.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G2.setIndex(idx); G2.computeVertexNormals(); metti(G2, m, null, G).userData.mia = 1; }); },
    cravatta(c) { const m = st(c), o = s.a(120, 164, .03); bolla(t => { const [x, y] = C.ellisse(.075, .07, 5)(t); return [x * (1 + y * 3), y]; }, .06, m, o); s.lingua([[120, 168, .05], [120, 186, .075], [120, 202, .095], [120, 211, .02]], m); },
    lingua(l, m) { const cu = new T.CatmullRomCurve3(l.map(q => p(q[0], q[1], .03))), n = 24, pos = [], idx = []; for (let i = 0; i <= n; i++) { const c = cu.getPoint(i / n), f = i / n * (l.length - 1), k = Math.min(l.length - 2, Math.floor(f)), w = mix(l[k][2], l[k + 1][2], f - k); [-1, -.5, 0, .5, 1].forEach((u, j) => { pos.push(c.x + u * w, c.y, c.z + .03 * (1 - u * u)); if (i && j) { const o = i * 5 + j; idx.push(o - 6, o - 1, o - 5, o - 1, o, o - 5); } }); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); metti(g, m, null, G).userData.mia = 1; },
    papillon(c, l = 1, tipo = 'vinile') { const o = s.a(120, 162, .09), m = mat(c, tipo); specchio(q => { const w = bolla(t => { const [x, y] = C.ellisse(.1, .1, 4)(t); return [(x + .1) * 1.05, y * (.45 + (x + .1) * 3.6)]; }, .055, m, o); w.scale.set(q * l, l, 1); w.position.x = q * .015; const r = w.clone(); r.scale.z = -.4; o.add(r); }); uovo([.045 * l, .055 * l, .05], m, [0, 0, .025], o); },
    // cappuccio abbassato sulle spalle
    cappuccio(c, tipo = 'stoffa') { metti(memo('capp' + B.nome, () => plastilina([P.filo(serie(13, i => { const a = mix(.32, 2 * PI - .32, i / 12); return B.pos(a, -.53 - .03 * Math.cos(a), .04 + .05 * Math.max(0, -Math.cos(a))); }), t => .085 + .075 * Math.sin(PI * t), 22), P.uovo([0, -.66, -.52 * B.l], [.36, .24, .17])], { k: .12, h: .04, da: [-1.1, -1.1, -1], a: [1.1, -.2, .8] })), mat(c, tipo), null, G); },
    sciarpone(c) { metti(memo('sciar' + B.nome, () => plastilina([0, 1].map(k => P.filo(serie(17, i => { const a = i / 16 * 2 * PI; return B.pos(a, -.5 - k * .13 + .02 * Math.sin(a * 3 + k), .07 + k * .04); }), () => .1, 30)), { k: .05, h: .04, da: [-1.1, -1.1, -1], a: [1.1, -.2, 1] })), st(c), null, G); },
    spallina(q, c) { const o = uovo([.16, .05, .13], mat(c, 'metallo'), [q * (spalla + .03), -.56, 0], G); o.rotation.z = -q * .5; },
    medaglia(y, r) { const o = new T.Group(), q = B.pos(0, y, .07); o.position.copy(q); o.rotation.x = -.12; G.add(o); const c = cilindro(r, r, .07, oro(), [0, 0, 0], o); c.rotation.x = PI / 2; anello(r * .88, .025, oro(), [0, 0, .035], o); bolla(C.gatto(r * .5), .05, mat('#fff0b0', 'metallo'), o, .03); },
    fiocco(y, c) { const o = s.a(118, sy(y), .05), m = mat(c, 'opaco'); specchio(q => { const u = uovo([.12, .06, .045], m, [q * .1, .02, .02], o); u.rotation.z = q * .3; tubo([[q * .02, 0, .03], [q * .07, -.16, .05], [q * .09, -.34, .03]], .032, m, o, 8); }); uovo([.05, .05, .05], m, [0, 0, .04], o); },
    // bavero alzato dietro la testa
    bavero(c) { const m = mat(c, 'stoffa', { side: 2 }), pos = [], idx = [], n = 40; for (let i = 0; i <= n; i++) { const a = mix(.28, 2 * PI - .28, i / n), k = Math.sin(PI * i / n); for (let j = 0; j <= 6; j++) { const t = j / 6, w = B.pos(a, -.5, .05 + t * .42 * (.55 + .45 * k)); pos.push(w.x, w.y - .12 * (1 - t) + t * (.1 + .3 * k), w.z); if (i && j) { const o = i * 7 + j; idx.push(o - 8, o - 7, o - 1, o - 1, o - 7, o); } } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); metti(g, m, null, G).userData.mia = 1; },
    // la parte del vestito che scende sotto la vita
    falda(giu, largo, m, { apri = 0, strappi, onde } = {}) {
      const n = 120, M = 16, pos = [], idx = [], F = giu - s.su;
      for (let i = 0; i <= n; i++) { const a = apri + (2 * PI - 2 * apri) * i / n, q = B.pos(a, -1.35, .03), fondo = F + (strappi ? .16 * Math.abs(Math.sin(i * 1.9) * Math.cos(i * .53)) : 0); for (let j = 0; j <= M; j++) { const t = j / M, f = mix(1, largo, sm(0, 1, t)) + (onde ? .035 : .018) * Math.sin(a * (onde ? 14 : 9)) * t; pos.push(q.x * f + (apri ? Math.sin(a) * t * apri * .4 : 0), mix(-1.3, fondo, t), q.z * f); if (i && j) { const o = i * (M + 1) + j; idx.push(o - M - 2, o - M - 1, o - 1, o - 1, o - M - 1, o); } } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      const c = m.clone(); c.side = 2; c.userData.mia = 1; metti(g, c, null, G).userData.mia = 1;
    }
  };
  return s;
}

/* ── mani e scarpe di plastilina ── */
const manoGeo = () => memo('mano', () => plastilina([P.uovo([0, -.06, 0], [.17, .19, .13]), P.filo([[-.08, .0, .05], [-.15, -.07, .13], [-.13, -.15, .17]], () => .062)], { k: .05, h: .025, da: [-.35, -.4, -.3], a: [.35, .3, .35], dopo: (x, y, z, d) => { [-.055, .015, .085].forEach(q => { d = smax(d, -(Math.hypot(x - q, y + .27) - .018), .05); }); return d; } }));
const scarpaGeo = (alta, sotto) => memo('scarpa' + alta + sotto, () => plastilina(sotto ? [P.uovo([0, 0, .17], [.275, .3, .3]), P.uovo([0, 0, -.1], [.245, .3, .25])] : [P.uovo([0, .02, .18], [.25, .21, .26]), P.uovo([0, .05, -.1], [.22, .24, .22]), P.cap([0, .1, -.06], [0, alta ? .42 : .2, -.07], alta ? .25 : .21, alta ? .275 : .2)], { k: .1, h: .03, da: [-.4, -.25, -.5], a: [.4, .8, .6], dopo: (x, y, z, d) => sotto ? smax(d, Math.abs(y + .1) - .045, .04) : smax(smax(d, -.1 - y, .02), y - (alta ? .46 : .24), .05) }));

// la mano che regge: pugno attorno a un manico (in 0,0,0, lungo y) o palmo in su
const DITA = [.095, .032, -.032, -.095], pugnoGeo = () => memo('pugno', () => plastilina([P.uovo([0, 0, -.01], [.15, .165, .13]), ...DITA.map(y => P.filo([[.12, y, -.02], [.1, y, .11], [0, y, .15], [-.08, y, .11]], () => .042)), P.filo([[-.12, .06, 0], [-.12, .12, .1], [-.02, .12, .17]], () => .05)], { k: .03, h: .024, da: [-.3, -.3, -.3], a: [.3, .3, .3] }));
const palmoGeo = () => memo('palmo', () => plastilina([P.uovo([0, -.03, 0], [.2, .085, .18]), ...[-.1, -.03, .045, .115].map(z => P.filo([[.1, -.03, z * .9], [.22, .01, z], [.27, .08, z]], () => .045)), P.filo([[-.06, -.02, .12], [-.02, .03, .22], [.06, .09, .24]], () => .05)], { k: .04, h: .026, da: [-.35, -.25, -.35], a: [.4, .25, .35] }));
export function montaCorpo(av, G) {
  const B = corpo((av.corpo || '').split('.')[1]), id = (av.vestito || 'vestito.maglietta').split('.')[1], f = VESTITI[id] || VESTITI.maglietta, v = f(av.colvest, av);
  const su = new T.Group(); su.position.y = B.su; G.add(su);
  const spalla = B.pos(PI / 2, -.72).x * .8, b = sarta(B, su, spalla); b.su = B.su;
  const st = v.t || v.b ? stampa(id + av.colvest + av.pelle, v.b, v.t || (() => {})) : null;
  const tipo = v.tipo || (v.brilla ? 'capelli' : 'stoffa'), mb = mat('#ffffff', tipo, { map: st.map, bumpMap: st.bumpMap, bumpScale: 2.2, ...(v.brilla ? { roughness: .25, metalness: .35 } : v.lucida ? { roughness: .38, clearcoat: .5 } : {}) }); mb.userData.mia = 1;
  metti(B.geo, mb, null, su);
  // braccia
  const pelle = mat(av.pelle, 'pelle'), mt = v.lucida ? 'capelli' : tipo, mm = v.brilla ? mat(v.m, 'vinile', { roughness: .25, metalness: .3 }) : mat(v.m, mt), lar = Math.max(0, B.p) * .9 + (v.fuori || 0);
  const mani = [], vita = [], mo = (av.mano || '').split('.')[1], regge = MANO[mo], palmo = PALMO.has(mo);
  specchio(q => {
    const br = new T.Group(); br.position.set(q * spalla, -.7, 0); su.add(br);
    const A = v3(0, 0, 0), M = v3(q * (.27 + lar), -.36, .05), C2 = v3(q * (.36 + lar), -.76, .14), su2 = regge && q > 0, l = su2 ? [A, v3(.2 + lar * .7, -.24, .02), v3(.4 + lar, -.43, .1), v3(.62 + lar, -.36, .28), v3(.69 + lar, -.24, .4)] : [A, v3(q * (.16 + lar * .6), -.15, .015), M, C2];
    if (v.lun) {
      tubo(l, t => v.ampie ? mix(.18, .26, t) : mix(.185, .165, t), mm, br);
      if (v.righe) [.4, .58, .76].forEach(t => { const cu = new T.CatmullRomCurve3(l); tubo([cu.getPoint(t - .04), cu.getPoint(t), cu.getPoint(t + .04)], u => mix(.185, .165, t) + .012 * Math.sin(PI * mix(.12, .88, u)), mat(v.righe, tipo), br, 10, false); });
      const cu = new T.CatmullRomCurve3(l), o = anello(v.ampie ? .24 : .155, .045, mat(v.polsino || v.polso || v.m, v.polso === ORO ? 'metallo' : mt), cu.getPoint(.98).toArray(), br); o.quaternion.setFromUnitVectors(v3(0, 0, 1), cu.getTangent(1));
    } else {
      tubo(l, t => mix(.15, .135, t), pelle, br);
      if (!v.nuda) { const cu = new T.CatmullRomCurve3(l), c = serie(5, (i, t) => cu.getPoint(t * .5)); tubo(c, t => mix(.19, .215, t), mm, br); const o = anello(.19, .045, v.polso ? mat(v.polso, tipo) : mm, cu.getPoint(.52).toArray(), br); o.quaternion.setFromUnitVectors(v3(0, 0, 1), cu.getTangent(.52)); }
    }
    const h = metti(su2 ? palmo ? palmoGeo() : pugnoGeo() : manoGeo(), v.guanti ? mat(v.guanti, v.guanti === ORO ? 'metallo' : 'vinile') : v.zampe ? mat(PANNA, 'vinile') : pelle, [q * (.385 + lar), -.86, .17], br); h.rotation.set(-.25, q > 0 ? -.35 : .35, q * .18); h.scale.x = q;
    if (su2) { h.position.set(.72 + lar, -.12, .47); h.rotation.set(palmo ? .1 : .16, palmo ? .25 : 0, palmo ? -.05 : -.13); const o = new T.Group(); o.position.copy(h.position); if (palmo) o.position.y += .02; o.rotation.set(palmo ? 0 : .16, 0, palmo ? 0 : -.13); br.add(o); const f = regge(o); if (f) vita.push(f); }
    if (v.zampe && !su2) [[0, -.08, .13, .06], [-.07, -.17, .1, .03], [0, -.2, .1, .03], [.07, -.17, .1, .03]].forEach(([x, y, z, r]) => uovo([r, r, .02], mat('#f08fa4', 'vinile'), [x, y, z], h));
    mani.push(br);
  });
  // gambe: l'anca segue la corporatura, i piedi restano a terra
  const mg = v.g === ORO ? oro() : mat(v.g, v.g === av.pelle ? 'pelle' : tipo === 'vinile' ? 'vinile' : 'stoffa'), px = .29 * Math.min(1.12, B.l + Math.max(0, B.p) * .4), alto = -1.52 + B.su;
  specchio(q => {
    const x = q * px, piede = x + q * .03;
    if (v.corti) { const m = mix(alto, -2.35, .55); tubo([[x, alto, 0], [x, m, 0]], t => mix(.24, .265, t), mg, G, 8); tubo([[x, m + .1, 0], [piede, -2.38, 0]], .155, pelle, G, 8); if (v.calze) { const c = mat(v.calze, 'stoffa'); tubo([[piede, mix(m, -2.38, .45), 0], [piede, -2.38, 0]], .172, c, G, 8); } }
    else { tubo([[x, alto, 0], [x, mix(alto, -2.3, .5), 0], [piede, -2.3, 0]], t => mix(.25, .225, t), mg, G, 12); if (v.riga) { const z = v.davanti ? .235 : .02, k = v.davanti ? 0 : q * .238; tubo([[x + k, alto, z], [piede + k * .95, -2.24, z * .95]], .022, v.riga === ORO ? oro() : mat(v.riga, 'stoffa'), G, 8); } }
    const c = v.s || '#f4eee0', o = new T.Group(); o.position.set(piede, -2.5, .06); o.rotation.y = q * .12; G.add(o);
    metti(scarpaGeo(v.stivali ? 1 : 0, 0), c === ORO ? oro() : mat(c, c === av.pelle ? 'pelle' : 'vinile'), null, o);
    metti(scarpaGeo(0, 1), mat(v.s === '#0f0d0a' || v.s === '#08070a' || v.s === '#17130f' ? '#2a2420' : v.pantofole ? '#fff' : mescola(c, '#ffffff', .8), 'vinile'), null, o);
    if (!v.stivali && !v.pantofole && !v.zampe && c !== ORO) [0, 1].forEach(i => tubo([[-.09, .16 - i * .035, .21 + i * .07], [0, .2 - i * .035, .22 + i * .07], [.09, .16 - i * .035, .21 + i * .07]], .017, mat(new T.Color(c).getHSL({}).l > .6 ? scuro(c, .22) : '#f4eee0', 'stoffa'), o, 8));
    if (v.pantofole) { uovo(.09, mat('#fff', 'opaco'), [0, .2, .3], o); }
  });
  if (v.giu) v.giu(b);
  const k = COLLO[(av.collo || '').split('.')[1]]; if (k) { G.updateMatrixWorld(true); k(b); }
  return { su, mani, B, vita, regge: !!regge };
}
