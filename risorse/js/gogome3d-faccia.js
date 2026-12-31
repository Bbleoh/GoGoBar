/* GOGOME 3D, la faccia: capelli, sopracciglia, occhi, naso, bocca, barba. Gli id sono quelli di avatar.js (senza la categoria).
   Ogni pezzo riceve q = { H: la testa (vedi attrezzi), G: il gruppo dove mettersi, pelle, col: il colore scelto } */
import { T, sm, mix, v3, mescola, scuro, chiaro, memo, mat, ORO, oro, metti, uovo, anello, cilindro, P, smax, plastilina, tubo, tela, appoggia, linea, C, bolla, toppa } from './gogome3d-attrezzi.js?v=2';

const PI = Math.PI, specchio = f => { f(-1); f(1); };
const serie = (n, f) => Array.from({ length: n }, (_, i) => f(i, n > 1 ? i / (n - 1) : 0));

/* ════ CAPELLI ════ */
// attaccatura: a che altezza (angolo) comincia il capello, girando attorno alla testa. fronte, tempia, sopra l'orecchio, nuca
const att = (fr = .5, or = .2, nu = -.5) => a => { const f = Math.abs(a); return f < 1.7 ? mix(fr, or, sm(.95, 1.35, f)) : mix(or, nu, sm(1.75, 2.15, f)); };
const calotta = (H, sp, f, k = .1) => (x, y, z) => smax(H.dist(x, y, z) - sp, (f(Math.atan2(x, z)) - Math.asin(y / (Math.hypot(x, y, z) || 1))) * .9, k);
// ciocca appoggiata sulla testa, da una direzione all'altra. r = grossezza, r1 = punta, alza = quanto si gonfia a metà, sp = quanto sta fuori, onda = piega di lato
function ciocca(H, da, a, { r = .16, r1 = .05, r0 = r * .7, alza = .05, sp = .08, onda = 0, poi = [] } = {}) {
  const A = H.dir(...da), B = H.dir(...a), an = A.angleTo(B), L = A.clone().cross(B).normalize(), pts = [];
  for (let i = 0; i <= 6; i++) { const t = i / 6, d = A.clone().multiplyScalar(Math.sin((1 - t) * an)).addScaledVector(B, Math.sin(t * an)).divideScalar(Math.sin(an) || 1).addScaledVector(L, onda * Math.sin(PI * t)).normalize(); pts.push(H.su(d, mix(sp + .02, sp - (poi.length ? 0 : .02), t) + alza * Math.sin(PI * t))); }
  poi.forEach(p => pts.push(v3(...p)));
  return P.filo(pts, t => t < .55 ? mix(r0, r, sm(0, .5, t)) : mix(r, r1, sm(.55, 1, t)), 9 + poi.length * 2);
}
const raggiera = (H, cr, punte, o) => punte.map(([a, e, x]) => ciocca(H, cr, [a, e], { ...o, ...x }));
// il giro dietro e di lato, uguale per molti tagli corti
const nuca = (e = -.42, lato = .12) => [[1.3, .1 + lato * .2], [1.66, lato + .1], [2.02, -.2], [2.42, e], [2.9, e - .06], [-2.9, e - .06], [-2.42, e], [-2.02, -.2], [-1.66, lato + .1], [-1.3, .1 + lato * .2]];
const CH = [2.6, 1.15];   // la chierica
const corto = (H, o = {}) => [calotta(H, .1, att()), ...raggiera(H, CH, nuca(), { r: .21, r1: .07, sp: .07, ...o })];
const pl = (f, o) => ({ f, ...o });
const OCRA = new T.Color('#ffd23a'), ARA = new T.Color('#ff7a1a'), ROS = new T.Color('#d8281c');
const lunghe = (H, y, z, r, n = 9, onda = .05) => serie(n, (i, t) => { const a = mix(1.45, 2 * PI - 1.45, t), s = Math.sin(a), c = Math.cos(a); return P.filo([H.su(H.dir(a, .5), .08), H.su(H.dir(a, .05), .12), [s * 1.16, -.55, c * .95 - .06], [s * (1.12 + onda * (i % 2 ? 1 : -1)), mix(-.55, y, .55), c * .9 + z], [s * 1.02, y - (i % 2) * .08, c * .82 + z]], q => r * (1 - .55 * sm(.6, 1, q)), 11); });
const cordone = (pts, r) => P.filo(pts, () => r, 12);

const CAPELLI = {
  corti: H => pl([...corto(H), ...raggiera(H, CH, [[-1.0, .34], [-.58, .4], [-.12, .4], [.34, .43], [.74, .44], [1.06, .32]], { r: .25, r1: .07, sp: .1, onda: .2, alza: .08 })]),
  riga: H => pl([calotta(H, .1, att(.55)), ...raggiera(H, [-.75, .95], [...nuca(), [-1.05, .4]], { r: .17, r1: .07, sp: .07 }), ...raggiera(H, [-.72, .8], [[-.5, .56], [-.22, .5], [.06, .46], [.36, .43], [.68, .4], [1.0, .3], [1.25, .16]], { r: .19, r1: .07, sp: .1, onda: -.16, alza: .07 })]),
  caschetto: H => pl([calotta(H, .15, a => { const f = Math.abs(a); return f < .95 ? .36 : mix(.36, -.62, sm(.95, 1.2, f)); }, .12), ...raggiera(H, [0, 1.5], serie(9, (i, t) => [mix(-.82, .82, t), .3]), { r: .16, r1: .11, sp: .12, alza: .06 }), ...raggiera(H, [PI, 1.4], serie(13, (i, t) => [mix(1.12, 2 * PI - 1.12, t), -.6]), { r: .2, r1: .14, sp: .15, alza: .06 })], { k: .05 }),
  lunghi: H => pl([calotta(H, .12, att(.55, .1)), ...lunghe(H, -1.25, -.1, .24), ...raggiera(H, [0, 1.35], [[-1.25, -.1, { r1: .12 }], [-.95, .3], [-.6, .52], [.6, .52], [.95, .3], [1.25, -.1, { r1: .12 }], [-.25, .66], [.25, .66]], { r: .2, r1: .09, sp: .1, alza: .08 })]),
  rasati: () => ({ rasato: .6 }),
  frangia: H => pl([...corto(H), ...raggiera(H, [PI, 1.35], serie(8, (i, t) => [mix(-.98, .98, t), .28 + (i % 2) * .03]), { r: .18, r1: .1, sp: .1, alza: .08 })], { k: .045 }),
  scodella: H => pl([calotta(H, .19, a => .27 - .12 * sm(1, 2.4, Math.abs(a)), .16), ...raggiera(H, [0, 1.56], serie(22, (i, t) => [t * 2 * PI * 21 / 22 - PI, .3 - .1 * sm(1, 2.4, Math.abs(t * 2 * PI - PI))]), { r: .15, r1: .1, sp: .13, alza: .03 })], { k: .1 }),
  ciuffo: H => pl([...corto(H), ...serie(6, (i, t) => { const a = mix(-.75, .75, t), s = Math.sin(a); return P.filo([H.su(H.dir(a, .55), .02), [s * 1.0, 1.12 - s * .06, .82 - Math.abs(s) * .25], [s * .92 + .1, 1.52 - s * s * .5 + s * .1, .5], [s * .7 + .12, 1.4 - s * s * .4, -.15], [s * .6, 1.02, -.6]], q => .22 * (1 - .5 * sm(.6, 1, q)), 10); })], { k: .05 }),
  emo: H => pl([...corto(H), ...raggiera(H, [-1.0, .95], [[-.78, .48], [-.5, .4], [-.22, .3], [.06, .18], [.34, .04], [.62, -.12], [.9, -.26], [1.18, -.34]], { r: .17, r1: .03, sp: .11, onda: -.2, alza: .08 })], { k: .035 }),
  coda: H => pl([calotta(H, .09, att(.52, .22, -.45)), ...raggiera(H, [PI, .55], [[-1.2, .3], [-.8, .48], [-.4, .52], [0, .54], [.4, .52], [.8, .48], [1.2, .3], [1.9, -.1], [2.4, -.4], [-1.9, -.1], [-2.4, -.4]], { r: .15, r1: .07, sp: .05, alza: .03 }), ...serie(3, i => P.filo([[0, .55, -1.08], [(i - 1) * .12, .72, -1.5], [(i - 1) * .22, .1, -1.72], [(i - 1) * .16, -.6, -1.55], [(i - 1) * .05, -1, -1.38]], q => .23 * Math.sin(PI * (.2 + .76 * q)) + .02, 12))], { a: [1.5, 1.6, 1.4], da: [-1.5, -1.3, -2.1], piu: [G => { const o = anello(.17, .06, mat('#d2452f', 'vinile'), [0, .57, -1.12], G); o.rotation.x = .4; }] }),
  codini: H => pl([calotta(H, .09, att(.52, .2, -.45)), ...raggiera(H, [0, 1.5], serie(16, (i, t) => { const a = t * 2 * PI * 15 / 16 - PI; return [a, att(.5, .24, -.42)(a)]; }), { r: .15, r1: .07, sp: .06 }), ...[-1, 1].flatMap(s => serie(3, i => P.filo([[s * 1.05, .45, -.15], [s * 1.5, .42, -.1 + (i - 1) * .1], [s * 1.68, -.1, (i - 1) * .16], [s * 1.5, -.72, (i - 1) * .06]], q => .24 * Math.sin(PI * (.2 + .76 * q)) + .02, 11)))], { a: [2.1, 1.6, 1.5], da: [-2.1, -1.3, -1.5], piu: [G => specchio(s => { const o = anello(.16, .06, mat('#d2452f', 'vinile'), [s * 1.16, .46, -.14], G); o.rotation.y = PI / 2; })] }),
  cipolla: H => pl([calotta(H, .09, att(.52, .22, -.45)), ...raggiera(H, [PI, 1.3], serie(17, (i, t) => { const a = t * 2 * PI * 16 / 17 - PI; return [a, att(.5, .26, -.42)(a)]; }), { r: .15, r1: .07, sp: .05, alza: .02 }), P.uovo([0, 1.42, -.2], [.4, .36, .4]), ...serie(4, i => P.filo(serie(5, (j, t) => { const a = i * PI / 2 + t * 2; return [Math.cos(a) * .36 * Math.sin(.5 + t * 2), 1.16 + t * .5, -.2 + Math.sin(a) * .36 * Math.sin(.5 + t * 2)]; }), () => .12, 8))], { a: [1.5, 2, 1.5], piu: [G => { const o = anello(.27, .06, mat('#d2452f', 'vinile'), [0, 1.12, -.19], G); o.rotation.x = PI / 2; }] }),
  fraticello: H => pl([calotta(H, .1, a => Math.abs(a) < 1.35 ? 1.5 : mix(1.5, -.45, sm(1.35, 1.6, Math.abs(a)))), ...raggiera(H, [PI, .3], [[1.35, .12], [1.4, .3], [1.6, .38], [2, .4], [2.5, .42], [PI, .44], [-2.5, .42], [-2, .4], [-1.6, .38], [-1.4, .3], [-1.35, .12]], { r: .2, r1: .12, sp: .06 }), ...raggiera(H, [PI, -.1], [[2, -.3], [2.5, -.45], [PI, -.5], [-2.5, -.45], [-2, -.3]], { r: .2, r1: .12, sp: .06 })].map((f, i) => i ? f : (x, y, z) => smax(f(x, y, z), y - .42, .15)), { piu: [(G, q) => [[.05, .3, .5], [-.12, -.2, -.45], [.2, .55, .85]].forEach(([a, b, c], i) => tubo([H.punto(a, 1.3), H.punto(b, 1.15, .26), H.punto(c, .92, .24 - i * .04)], t => .024 * (1 - t * .6), mat(q.col, 'capelli'), G))] }),
  mullet: H => pl([...corto(H), ...raggiera(H, CH, [[-.98, .36], [-.6, .46], [-.2, .42], [.2, .46], [.6, .42], [.98, .36]], { r: .2, r1: .07, sp: .1, onda: .1 }), ...serie(7, (i, t) => { const a = mix(1.95, 2 * PI - 1.95, t), s = Math.sin(a), c = Math.cos(a); return P.filo([H.su(H.dir(a, .1), .08), [s * 1.02, -.6, c * .95], [s * .98, -.95, c * .92 - .05], [s * 1.08, -1.25 - (i % 2) * .08, c * 1.02 - .12]], q => .23 * (1 - .75 * sm(.5, 1, q)), 10); })], { k: .045 }),
  cresta: H => pl(serie(8, (i, t) => { const al = mix(.62, 2.75, t), d = v3(0, Math.sin(al), Math.cos(al)), l = .62 * Math.sin(PI * mix(.28, .82, t)); return P.filo([H.su(d, -.05), H.su(d, l * .5), H.su(v3(0, Math.sin(al + .1), Math.cos(al + .1)), l)], q => .2 * (1 - .85 * q), 6); }), { rasato: .5, a: [.6, 2.1, 1.5], da: [-.6, -.2, -1.8] }),
  punte: H => pl([calotta(H, .1, att(.5, .1)), ...[[-.9, .55], [-.45, .72], [0, .62], [.45, .74], [.9, .55]].map(([a, e]) => ciocca(H, [a * .8, 1.1], [a, .22 + e * .12], { r: .2, r1: .015, sp: .1, alza: .1 })),
    ...[[0, 1.45, .75], [.9, 1.1, .7], [-.9, 1.1, .7], [1.5, .55, .7], [-1.5, .55, .7], [2.2, .9, .8], [-2.2, .9, .8], [PI, .5, .8], [2.3, .15, .7], [-2.3, .15, .7], [1.75, .02, .5], [-1.75, .02, .5], [2.8, -.3, .55], [-2.8, -.3, .55]].map(([a, e, l]) => { const d = H.dir(a, e); return P.cap(H.su(d, -.1).toArray(), H.su(d, l).toArray(), .36, .015); })], { a: [1.95, 2, 1.7], da: [-1.95, -1.3, -2], k: .08 }),
  dread: H => pl([calotta(H, .1, att(.55, .15)), ...serie(17, (i, t) => { const a = mix(1.02, 2 * PI - 1.02, t), s = Math.sin(a), c = Math.cos(a), y = -.95 - (i % 3) * .16; return P.filo([H.su(H.dir(a + .15, 1.1), .06), H.su(H.dir(a, .5), .12), [s * 1.26, -.1, c * 1.14], [s * 1.24, -.55, c * 1.08], [s * 1.14, y, c * .98]], q => .115 + .012 * Math.sin(q * 40), 13); }), ...raggiera(H, [PI, 1.2], serie(6, (i, t) => [mix(-.85, .85, t), .5]), { r: .12, r1: .09, sp: .1, alza: .02 })], { k: .03, h: .04 }),
  trecce: H => pl([calotta(H, .09, att(.55, .2, -.45)), ...[-1, 1].flatMap(s => raggiera(H, [s * .06, 1.5], [[s * .35, .56], [s * .75, .46], [s * 1.12, .3], [s * 1.5, .22], [s * 2, -.05], [s * 2.5, -.3], [s * 2.95, -.4]], { r: .16, r1: .08, sp: .05 })), ...[-1, 1].flatMap(s => serie(12, i => { const r = .15 - i * .004; return P.uovo([s * (1.14 + (i % 2 ? .06 : -.04)), -.28 - i * .1, .22 + i * .015 + (i % 2 ? .03 : 0)], [r, r * .85, r]); })), ...[-1, 1].map(s => P.cap([s * 1.15, -1.5, .4], [s * 1.18, -1.68, .42], .1, .05))], { k: .035, h: .04, da: [-1.6, -1.85, -1.5], piu: [G => specchio(s => { const o = anello(.09, .045, mat('#d2452f', 'vinile'), [s * 1.15, -1.45, .4], G); o.rotation.x = PI / 2; })] }),
  afro: H => pl([P.uovo([0, .38, -.18], [1.42, 1.3, 1.22]), calotta(H, .14, att(.5, .1, -.7)), ...serie(120, i => { const y = 1 - 2 * (i + .5) / 120, f = i * 2.39996, r = Math.sqrt(1 - y * y); return P.uovo([Math.cos(f) * r * 1.4, .38 + y * 1.28, -.18 + Math.sin(f) * r * 1.2], [.16, .16, .16]); })], { k: .06, a: [1.7, 2, 1.4], da: [-1.7, -1.2, -1.7], faccia: 1 }),
  marf: H => pl([calotta(H, .1, att(.55, .15)), ...serie(95, i => { const y = 1 - 1.75 * (i + .5) / 95, f = i * 2.39996, a = Math.atan2(Math.sin(f), Math.cos(f)), e = Math.asin(y); if (e < att(.5, .2, -.42)(a) + .02) return null; const p = H.punto(a, e, .12 + .03 * Math.sin(i * 7)); return P.uovo(p.toArray(), serie(3, () => .185 + .035 * Math.sin(i * 3.7))); }).filter(Boolean)], { k: .04, h: .04 }),
  madelucata: H => pl([calotta(H, .16, att(.58, .1)), ...lunghe(H, -1.35, -.12, .3, 9, .12), ...raggiera(H, [-.5, 1.2], [[-1.3, -.2, { r1: .14 }], [-1, .28], [-.62, .56], [-.1, .6], [.35, .52], [.75, .4], [1.05, .15], [1.32, -.2, { r1: .14 }]], { r: .27, r1: .1, sp: .14, onda: -.14, alza: .14 })], { a: [1.75, 1.8, 1.5], da: [-1.75, -1.8, -1.7] }),
  fiamme: H => pl([calotta(H, .1, att(.5, .1)), ...serie(26, i => { const y = 1 - 1.15 * (i + .5) / 26, f = i * 2.39996, a = Math.atan2(Math.sin(f), Math.cos(f)), e = Math.max(Math.asin(y), att(.45, .1, -.2)(a)), d = H.dir(a, e), l = .45 + .35 * y + .12 * Math.sin(i * 5), p = H.su(d, .05); return P.filo([p, p.clone().addScaledVector(d, l * .4).add(v3(0, l * .3, 0)), p.clone().addScaledVector(d, l * .35).add(v3(Math.sin(i * 2) * .12, l * .95, 0)), p.clone().addScaledVector(d, l * .5).add(v3(0, l * 1.4, 0))], q => .24 * (1 - sm(.1, 1, q)) + .012, 8); })], { a: [1.7, 2.4, 1.6], k: .1, tipo: 'vinile', colore: (x, y) => { const t = sm(-.2, 1.8, y); return ROS.clone().lerp(ARA, sm(0, .5, t)).lerp(OCRA, sm(.45, 1, t)); } }),
  oro: H => pl([calotta(H, .11, a => .42 + .1 * Math.cos(a * 9) - .55 * sm(1.7, 2.2, Math.abs(a)), .14), ...[[-.95, .02, .1], [-.62, .22, .08], [-.28, .12, .1], [.1, .3, .08], [.42, .16, .09], [.8, -.12, .11], [1.25, .05, .09], [-1.3, -.2, .1], [2, -.55, .11], [2.6, -.4, .1], [-2, -.5, .1], [-2.6, -.6, .11], [PI, -.7, .1]].flatMap(([a, e, r]) => [P.filo([H.punto(a, e + .5, .05), H.punto(a, e + .2, .05), H.punto(a, e, .05)], () => r * .8), P.uovo(H.punto(a, e, .06).toArray(), [r * 1.15, r * 1.35, r])])], { tipo: 'metallo', fisso: ORO, k: .12 }),
  samurai: H => pl([calotta(H, .08, att(.5, .24, -.45)), ...raggiera(H, [PI, 1.05], serie(17, (i, t) => { const a = t * 2 * PI * 16 / 17 - PI; return [a, att(.5, .28, -.42)(a)]; }), { r: .15, r1: .07, sp: .04, alza: .02 }), P.filo([[0, 1, -.42], [0, 1.3, -.52], [0, 1.52, -.3]], () => .15), P.uovo([0, 1.56, -.24], [.2, .17, .24])], { a: [1.5, 2, 1.5], piu: [G => { const o = anello(.15, .05, mat('#d2452f', 'vinile'), [0, 1.24, -.5], G); o.rotation.x = PI / 2 - .3; }] }),
  boccoli: H => pl([calotta(H, .13, att(.55, .1)), ...raggiera(H, [.05, 1.4], [[-1.05, .3], [-.7, .5], [-.3, .58], [.3, .58], [.7, .5], [1.05, .3]], { r: .2, r1: .1, sp: .1, alza: .08 }), ...serie(9, (i, t) => { const a = mix(1.35, 2 * PI - 1.35, t), s = Math.sin(a), c = Math.cos(a), X = s * 1.22, Z = c * 1.08 - .05; return P.filo(serie(17, (j, q) => [X + Math.cos(q * 20 + i) * .12, mix(.3, -1.15, q), Z + Math.sin(q * 20 + i) * .12]), q => .125 * (1 - .4 * sm(.8, 1, q)), 34); })], { k: .03, h: .04, a: [1.6, 1.6, 1.4] }),
  scossa: H => pl([calotta(H, .08, att(.5, .1)), ...serie(44, i => { const y = 1 - 1.3 * (i + .5) / 44, f = i * 2.39996, a = Math.atan2(Math.sin(f), Math.cos(f)), e = Math.asin(y); if (e < att(.42, .1, -.35)(a)) return null; const d = H.dir(a, e), l = .55 + .16 * Math.sin(i * 4.3); return P.cap(H.su(d, -.04).toArray(), H.su(d, l).toArray(), .17, .012); }).filter(Boolean)], { a: [1.95, 2, 1.8], da: [-1.95, -1.1, -1.9], k: .05, h: .04 }),
  undercut: H => pl(raggiera(H, [-.5, 1.1], [[-.3, .56], [.05, .5], [.4, .36], [.72, .1], [1.05, -.12], [1.4, -.2], [1.8, -.2], [2.2, -.25], [2.6, .1]], { r: .25, r1: .08, sp: .12, onda: -.16, alza: .1 }).concat([calotta(H, .1, a => a > -.5 && a < 2.7 ? att(.55, .2, 0)(a) : 1.05)]), { rasato: .5 }),
  arcobaleno: H => pl([calotta(H, .12, att(.55, .1)), ...lunghe(H, -1.15, -.1, .24, 11), ...raggiera(H, [0, 1.45], [[-1.25, -.05], [-.95, .28], [-.6, .46], [-.2, .5], [.2, .5], [.6, .46], [.95, .28], [1.25, -.05]], { r: .2, r1: .09, sp: .1, alza: .08 })], { k: .045, colore: (x, y, z) => new T.Color().setHSL(((Math.atan2(x, z) / PI / 2 + .5) * 2 % 1 + 1) % 1, .85, .55) })
};
// sotto un cappello i capelli si schiacciano: sotto = da che altezza in su
export function capelli(id, q, sotto) {
  const f = CAPELLI[id] || CAPELLI.corti, G = q.G, d = memo('cap' + id + q.H.nome + (sotto ?? ''), () => {
    const r = f(q.H);
    return { ...r, geo: r.f && plastilina(r.f, { ...r, dopo: r.faccia || sotto != null ? (x, y, z, e) => { if (r.faccia) e = smax(e, -(Math.hypot(x / .98, (y + .3) / 1.02, (z - 1) / .95) - 1) * .8, .12); return sotto == null || y < sotto - .3 ? e : smax(e, q.H.dist(x, y, z) - mix(.6, .055, sm(sotto - .3, sotto, y)), .05); } : undefined }) };
  });
  if (d.geo) metti(d.geo, d.colore ? mat('#fff', d.tipo || 'capelli', { vertexColors: true }) : mat(d.fisso || q.col, d.tipo || 'capelli'), null, G);
  const n = G.children.length; (d.piu || []).forEach(x => x(G, q));
  // fiocchi, spilloni e fiori che starebbero dentro al cappello
  if (sotto != null) G.children.slice(n).forEach(o => { const b = new T.Box3().setFromObject(o); if (b.max.y - G.getWorldPosition(v3(0, 0, 0)).y > sotto + .15) { o.removeFromParent(); } });
}
export const rasato = id => ({ rasati: .6, cresta: .5, undercut: .5 })[id] || 0;

/* ════ SOPRACCIGLIA: punti [verso fuori, in alto] attorno al centro dell'occhio ════ */
const AZ = .36, AL = -.03;
const sopra = (pts, r, o = {}) => q => { const m = o.oro ? oro() : mat(o.col || scuro(q.col, .15), 'capelli'); specchio(s => linea(q.H, pts(s).map(([x, y]) => [s * (AZ + x), .27 + y]), typeof r === 'function' ? r : t => r * (.55 + .45 * Math.sin(PI * Math.min(1, .25 + t * .85))), m, q.G, .02)); };
const f3 = (a, b, c) => () => [[-.13, a], [0, b], [.14, c]];
export const SOPR = {
  dritte: sopra(f3(0, .02, 0), .04), arco: sopra(f3(-.02, .05, -.03), .038), fini: sopra(f3(-.01, .045, -.02), .02), folte: sopra(f3(-.01, .03, -.02), .07),
  toste: sopra(f3(-.09, -.02, .06), .055), tristi: sopra(f3(.07, .03, -.06), .04), corte: sopra(() => [[-.04, .02], [0, .03], [.04, .02]], .055), onda: sopra(() => [[-.15, 0], [-.07, .045], [0, 0], [.07, .045], [.15, -.01]], .034),
  alte: sopra(f3(.07, .15, .08), .038), scettica: sopra(s => s > 0 ? [[-.13, .06], [0, .15], [.14, .1]] : [[-.13, -.06], [0, -.04], [.14, -.03]], .045),
  taglio: q => { SOPR.folte(q); specchio(s => s > 0 && linea(q.H, [[AZ + .02, .2], [AZ + .08, .4]], .02, mat(chiaro(q.pelle, .2), 'pelle'), q.G, .075)); },
  mono: q => linea(q.H, [[-.5, .24], [-.3, .3], [0, .25], [.3, .3], [.5, .24]], .065, mat(scuro(q.col, .15), 'capelli'), q.G, .02),
  fulmini: q => specchio(s => { const p = [[-.17, -.02], [.02, .07], [-.01, 0], [.18, .1]].map(([x, y]) => [s * (AZ + x), .27 + y]); for (let i = 0; i < 3; i++) linea(q.H, [p[i], p[i + 1]], .034, mat('#ffd23a', 'luce', { emissiveIntensity: .35 }), q.G, .03, 6); }),
  fiamme: q => specchio(s => [[-.12, .1], [-.04, .15], [.05, .2], [.13, .14]].forEach(([x, l], i) => tubo([q.H.punto(s * (AZ + x), .25, .02), q.H.punto(s * (AZ + x + .02), .27 + l * .5, .06), q.H.punto(s * (AZ + x + .05), .27 + l, .05)], t => .055 * (1 - t) + .006, mat(i % 2 ? '#ff8a1f' : '#e8401c', 'luce', { emissiveIntensity: .3 }), q.G))),
  oro: sopra(f3(-.02, .04, -.02), .05, { oro: 1 })
};

/* ════ OCCHI ════ */
const NERO = '#17100e';
// il disegno di un occhio: x a destra, y in alto, nelle stesse misure del contorno
function smalto(a, b, disegna, m = {}) { const w = 256, h = Math.round(256 * b / a), t = tela(w, h, x => { x.translate(w / 2, h / 2); x.scale(w / 2 / a, -h / 2 / b); disegna(x); }), r = mat('#ffffff', 'lucido', { map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .16, ...m }); r.userData.mia = 1; return r; }
const tondo = (x, a, b, r, c, ry) => { x.fillStyle = c; x.beginPath(); x.ellipse(a, b, r, ry || r, 0, 0, 7); x.fill(); };
function iride(x, a, b, r, col, pupilla = .5) {
  tondo(x, a, b, r, scuro(col, .55)); tondo(x, a, b, r * .88, col);
  const g = x.createRadialGradient(a, b - r * .5, 0, a, b - r * .4, r); g.addColorStop(0, chiaro(col, .3)); g.addColorStop(1, 'rgba(255,255,255,0)'); tondo(x, a, b, r * .86, g);
  tondo(x, a, b, r * pupilla, '#120b0a');
}
const lustro = (x, r, a = -.35, b = .4) => { tondo(x, a * r, b * r, r * .24, '#fff'); tondo(x, -a * r * .9, -b * r * .9, r * .11, 'rgba(255,255,255,.85)'); };
const bianco = (x, a, b, c = '#fffdf8') => { x.fillStyle = c; x.fillRect(-a, -b, 2 * a, 2 * b); const g = x.createLinearGradient(0, b, 0, b * .2); g.addColorStop(0, 'rgba(120,70,80,.4)'); g.addColorStop(1, 'rgba(120,70,80,0)'); x.fillStyle = g; x.fillRect(-a, 0, 2 * a, b); };
// una coppia di occhi: f(gruppo, s) con s = -1 a sinistra di chi guarda. Il gruppo è già appoggiato alla faccia (e sbatte le palpebre)
const coppia = (f, fermi, az = AZ, al = AL) => q => { const l = []; specchio(s => { const o = appoggia(q.H, s * az, al, -.012, q.G); f(o, s, q); l.push(o); }); return fermi ? [] : l; };
// palpebra: calotta di pelle che copre da sopra. quanto 0..1, piega = inclinazione
function palpebra(o, a, b, alto, quanto, col, piega = 0, ciglio = true) {
  const g = new T.Group(); g.rotation.z = piega; o.add(g);
  const y = 1 - 2 * quanto, L = 40, pos = [], idx = [];   // guscio appena più grande dell'occhio, tagliato dritto in basso
  for (let j = 0; j <= 14; j++) for (let i = 0; i <= L; i++) { const yy = mix(y, 1, Math.sin(j / 14 * PI / 2)), r = Math.sqrt(Math.max(0, 1 - yy * yy)), u = i / L * PI; pos.push(-Math.cos(u) * r * a * 1.1, yy * b * 1.1, Math.sin(u) * r * alto * 1.35 + .004); if (j && i) { const k = j * (L + 1) + i; idx.push(k - L - 2, k - L - 1, k, k - L - 2, k, k - 1); } }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G.setIndex(idx); G.computeVertexNormals();
  const x = metti(G, mat(col, 'pelle', { side: 2 }), null, g); x.userData.mia = 1;
  if (ciglio) { const r = Math.sqrt(1 - y * y); tubo(serie(9, (i, t) => { const u = t * PI; return [-Math.cos(u) * r * a * 1.1, y * b * 1.1, Math.sin(u) * r * alto * 1.35 + .004]; }), .016, mat(NERO, 'vinile'), g, 20); }
}
const ciglia = (o, s, a, b, n = 3, l = .1) => serie(n, i => { const u = mix(.95, .25, n > 1 ? i / (n - 1) : 0), c = Math.cos(u), z = Math.sin(u); tubo([[s * c * a, z * b, .02], [s * c * (a + l * .6), z * (b + l * .6), .05], [s * c * (a + l), z * (b + l) + .03, .05]], t => .018 * (1 - t) + .004, mat(NERO, 'vinile'), o, 8); });
const uo = (a, b, alto, dis, o, e) => bolla(C.ellisse(a, b, e), alto, smalto(a, b, dis), o);
const arco = (o, w, h, r, col = NERO) => tubo([-1, -.5, 0, .5, 1].map(t => [t * w, h * (1 - t * t) - h / 2, .02 - t * t * .012]), r, mat(col, 'lucido'), o);
const vetro = col => mat(col, 'lucido');
export const OCCHI = {
  puntini: coppia(o => { bolla(C.ellisse(.095, .14), .045, vetro(NERO), o); uovo([.028, .032, .012], mat('#fff', 'luce'), [-.032, .055, .041], o); uovo([.014, .016, .008], mat('#fff', 'luce'), [.03, -.05, .039], o); }),
  tondi: coppia((o, s, q) => uo(.18, .19, .07, x => { bianco(x, .18, .19); iride(x, -s * .02, 0, .115, q.col); lustro(x, .13); }, o)),
  mandorla: coppia((o, s, q) => { const c = C.mandorla(.21, .14), f = t => { const [a, b] = c(t); return [a, b * 1 + s * a * .16]; }; bolla(f, .055, smalto(.21, .16, x => { bianco(x, .21, .16); iride(x, 0, 0, .11, q.col); lustro(x, .12); }), o); tubo(serie(9, (i, t) => { const [a, b] = f(.5 - t * .5); return [a * 1.02, b * 1.04, .012]; }), .02, mat(NERO, 'vinile'), o); }),
  felici: coppia(o => arco(o, .13, .15, .032), 1), chiusi: coppia(o => arco(o, .13, -.09, .028), 1),
  sonno: coppia((o, s, q) => { uo(.17, .175, .065, x => { bianco(x, .17, .175); iride(x, 0, -.05, .105, q.col); lustro(x, .1, -.35, -.1); }, o); palpebra(o, .17, .175, .065, .55, q.pelle, -s * .1); }),
  sospetto: coppia((o, s, q) => { uo(.18, .16, .06, x => { bianco(x, .18, .16); iride(x, .07, -.01, .1, q.col); lustro(x, .09, .4, .1); }, o); palpebra(o, .18, .16, .06, .4, q.pelle); const g = new T.Group(); g.rotation.z = PI; o.add(g); palpebra(g, .18, .16, .06, .28, q.pelle, 0, false); }),
  grandi: coppia((o, s, q) => uo(.23, .25, .085, x => { bianco(x, .23, .25); iride(x, -s * .015, -.01, .175, q.col, .58); lustro(x, .2); }, o)),
  ciglia: coppia((o, s, q) => { uo(.18, .2, .07, x => { bianco(x, .18, .2); iride(x, -s * .015, 0, .135, q.col); lustro(x, .15); }, o); tubo(serie(9, (i, t) => { const u = mix(.1, PI - .1, t); return [Math.cos(u) * .185, Math.sin(u) * .205, .014]; }), .022, mat(NERO, 'vinile'), o); ciglia(o, s, .18, .2, 3, .1); }),
  furbi: coppia((o, s, q) => { uo(.18, .17, .065, x => { bianco(x, .18, .17); iride(x, -s * .03, -.02, .11, q.col); lustro(x, .11); }, o); palpebra(o, .18, .17, .065, .38, q.pelle, s * .28); }),
  occhiaie: coppia((o, s, q) => { uo(.17, .17, .06, x => { bianco(x, .17, .17, '#fbeee6'); x.strokeStyle = '#d2574c'; x.lineWidth = .007; [[-.16, .03, -.1, .01], [-.15, -.06, -.1, -.04], [.16, 0, .1, .02], [.14, -.08, .09, -.04]].forEach(l => { x.beginPath(); x.moveTo(l[0], l[1]); x.lineTo(l[2], l[3]); x.stroke(); }); iride(x, 0, -.02, .08, q.col); lustro(x, .08); }, o); palpebra(o, .17, .17, .06, .4, q.pelle); [.2, .25].forEach((y, i) => tubo([-1, 0, 1].map(t => [t * (.14 - i * .03), -y + t * t * .04, .012]), .014, mat(mescola(q.pelle, '#6a3a6a', .55), 'pelle'), o)); }),
  manga: coppia((o, s, q) => { uo(.2, .27, .08, x => { bianco(x, .2, .27); const g = x.createLinearGradient(0, .22, 0, -.24); g.addColorStop(0, scuro(q.col, .75)); g.addColorStop(.55, q.col); g.addColorStop(1, chiaro(q.col, .6)); tondo(x, -s * .01, -.01, .155, scuro(q.col, .7), .225); tondo(x, -s * .01, -.01, .14, g, .21); tondo(x, -s * .01, .02, .06, '#120b0a', .1); tondo(x, -.06, .1, .055, '#fff', .07); tondo(x, .06, -.11, .03, '#fff'); }, o); tubo(serie(9, (i, t) => { const u = mix(.05, PI - .05, t); return [Math.cos(u) * .205, Math.sin(u) * .275, .014]; }), t => .034 * (.5 + .5 * Math.sin(PI * t)), mat(NERO, 'vinile'), o); }),
  rossi: coppia((o, s, q) => { uo(.18, .18, .065, x => { bianco(x, .18, .18, '#f6a39a'); x.strokeStyle = '#c22a22'; x.lineWidth = .009; serie(9, i => { const a = i * .7, c = Math.cos(a), z = Math.sin(a); x.beginPath(); x.moveTo(c * .18, z * .18); x.lineTo(c * .13 + .01, z * .14); x.lineTo(c * .1, z * .1 + .01); x.stroke(); }); iride(x, 0, -.02, .085, q.col, .7); lustro(x, .09); }, o); palpebra(o, .18, .18, .065, .36, mescola(q.pelle, '#c8322a', .2)); }),
  morti: coppia(o => [-1, 1].forEach(k => tubo([[-.1, -.1 * k, .018], [.1, .1 * k, .018]], .032, vetro(NERO), o)), 1),
  cuori: coppia(o => { bolla(C.cuore(.19), .08, vetro('#e8263a'), o); uovo([.035, .025, .012], mat('#fff', 'luce'), [-.09, .09, .062], o).rotation.z = .6; }),
  spirale: coppia((o, s) => uo(.2, .2, .07, x => { bianco(x, .2, .2); x.strokeStyle = '#2a1c50'; x.lineWidth = .024; x.lineCap = 'round'; x.beginPath(); for (let i = 0; i < 90; i++) { const a = i * .19 * s, r = i / 90 * .18; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.stroke(); }, o)),
  stelle: coppia(o => { bolla(C.stella(.21, .52), .075, vetro('#ffc21f'), o); uovo([.022, .016, .01], mat('#fff', 'luce'), [-.045, .06, .062], o); }),
  neko: coppia((o, s) => { uo(.18, .2, .07, x => { x.fillStyle = '#f4c62c'; x.fillRect(-1, -1, 2, 2); const g = x.createRadialGradient(0, -.05, 0, 0, 0, .22); g.addColorStop(0, '#fff2a8'); g.addColorStop(1, 'rgba(210,130,20,.6)'); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); tondo(x, 0, 0, .045, '#120b0a', .16); lustro(x, .15); }, o); tubo(serie(9, (i, t) => { const u = mix(-.1, PI + .1, t); return [Math.cos(u) * .185, Math.sin(u) * .205, .012]; }), .024, mat(NERO, 'vinile'), o); }),
  papi: coppia(o => { bolla(C.ellisse(.17, .2), .02, vetro('#0a0608'), o); uovo([.04, .045, .02], mat('#ff2412', 'neon'), [0, 0, .03], o); }),
  ggb: coppia((o, s) => { const m = bolla(C.ellisse(.19, .19), .035, oro(), o); anello(.165, .02, oro(), [0, 0, .02], o); bolla(C.gatto(.1), .03, mat('#fff0b0', 'metallo'), o, .026); return m; }),
  laser: q => coppia((o, s) => { bolla(C.ellisse(.15, .15), .06, mat('#ff2a12', 'neon'), o); const g = new T.Group(); g.quaternion.copy(o.quaternion).invert(); o.add(g); const r = tubo([[0, 0, .04], [s * .02, -.02, 1.6]], t => .055 + .02 * t, mat('#ff3018', 'neon'), g, 6); r.castShadow = false; r.userData.lunga = 1; }, 1)(q),
  lacrimoni: coppia((o, s, q) => { uo(.21, .23, .08, x => { bianco(x, .21, .23); iride(x, 0, .01, .16, q.col, .6); lustro(x, .19); const g = x.createLinearGradient(0, -.23, 0, -.08); g.addColorStop(0, 'rgba(120,200,255,.95)'); g.addColorStop(1, 'rgba(160,220,255,.25)'); x.fillStyle = g; x.fillRect(-1, -1, 2, .92); }, o); uovo([.05, .075, .04], vetro('#7fccff'), [s * .13, -.25, .03], o); }),
  girati: coppia(o => uo(.18, .19, .07, x => { bianco(x, .18, .19); tondo(x, 0, .19, .09, '#4a3020'); x.strokeStyle = 'rgba(210,87,76,.7)'; x.lineWidth = .007; [[-.1, -.14, -.05, -.05], [.09, -.15, .05, -.04], [0, -.17, .01, -.08]].forEach(l => { x.beginPath(); x.moveTo(l[0], l[1]); x.lineTo(l[2], l[3]); x.stroke(); }); }, o)),
  pixel: coppia((o, s, q) => { const b = (x, y, c, z = .05) => metti(memo('geopix', () => new T.BoxGeometry(.066, .066, .05)), vetro(c), [x * .066, y * .066, z - .03], o); for (let y = -2; y <= 2; y++) for (let x = -1; x <= 1; x++) b(x, y, x === -1 && y > 0 ? '#ffffff' : y < 0 ? q.col : NERO); }),
  fuoco: coppia((o, s) => { bolla(C.ellisse(.16, .17), .06, mat('#ffb01f', 'luce', { emissiveIntensity: .7 }), o); uovo([.05, .11, .02], vetro('#7a1206'), [0, 0, .052], o); [[-.12, .22], [0, .34], [.12, .24]].forEach(([x, l], i) => tubo([[x, .1, .03], [x + s * .02, .1 + l * .5, .07], [x + s * .07, .1 + l, .04]], t => .065 * (1 - t) + .006, mat(i === 1 ? '#ff5a1a' : '#ff8a1f', 'luce', { emissiveIntensity: .5 }), o)); }, 1),
  galassia: coppia((o, s) => uo(.21, .22, .08, x => { const g = x.createRadialGradient(-.05, .05, 0, 0, 0, .24); g.addColorStop(0, '#ff9ade'); g.addColorStop(.35, '#7a3ad0'); g.addColorStop(1, '#0d0830'); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); serie(26, i => tondo(x, Math.sin(i * 12.9 + s) * .19, Math.cos(i * 7.3) * .2, .004 + (i % 4) * .003, '#fff')); }, o))
};

/* ════ NASO ════ */
const NA = H => -.14 - (H.h - 1) * .1;
const naso = (f, tinta) => q => { const o = appoggia(q.H, 0, NA(q.H), 0, q.G); f(o, tinta || mat(mescola(q.pelle, '#e0604a', .12), 'pelle'), q); };
const argilla = (k, f, o) => memo('naso' + k, () => plastilina(f(), { h: .022, k: .08, da: [-.45, -.4, -.2], a: [.45, .5, .8], ...o }));
const buco = (o, x, y, z, r = .035) => uovo([r, r * .8, r * .5], mat('#3a1510', 'opaco'), [x, y, z], o);
export const NASO = {
  punto: naso((o, m) => uovo([.12, .095, .09], m, [0, 0, .01], o)),
  elle: naso((o, m) => metti(argilla('elle', () => [P.filo([[0, .3, -.03], [.01, .12, .06], [.02, -.02, .15]], t => .045 + .05 * t), P.uovo([.02, -.05, .1], [.11, .07, .11])]), m, null, o)),
  patata: naso((o, m) => metti(argilla('patata', () => [P.uovo([0, 0, .08], [.19, .16, .17]), P.uovo([-.15, -.04, .03], [.1, .09, .1]), P.uovo([.15, -.04, .03], [.1, .09, .1])]), m, null, o)),
  narici: naso((o, m) => { metti(argilla('narici', () => [P.uovo([0, .02, .06], [.12, .11, .12]), P.uovo([-.11, -.03, .03], [.09, .075, .09]), P.uovo([.11, -.03, .03], [.09, .075, .09])]), m, null, o); [-1, 1].forEach(s => buco(o, s * .085, -.075, .085)); }),
  aquilino: naso((o, m) => metti(argilla('aquilino', () => [P.filo([[0, .36, -.03], [0, .2, .14], [0, .04, .22], [0, -.1, .17]], t => .055 + .04 * t), P.uovo([-.07, -.06, .06], [.07, .06, .09]), P.uovo([.07, -.06, .06], [.07, .06, .09])]), m, null, o)),
  lungo: naso((o, m) => metti(argilla('lungo', () => [P.filo([[0, .1, 0], [0, .04, .28], [0, -.02, .52]], t => .1 + .035 * t), P.uovo([-.09, -.02, .05], [.08, .07, .1]), P.uovo([.09, -.02, .05], [.08, .07, .1])]), m, null, o)),
  rosso: naso((o, m, q) => { const c = mat(mescola(q.pelle, '#e0281c', .7), 'pelle'); uovo([.16, .14, .14], c, [0, 0, .05], o); }),
  maiale: naso((o, m, q) => { const c = mat(mescola(q.pelle, '#f58a9a', .7), 'pelle'); metti(argilla('maiale', () => [(x, y, z) => { const r = Math.hypot(x, y * 1.2) - .16, h = Math.abs(z - .05) - .09; return Math.min(Math.max(r, h), 0) + Math.hypot(Math.max(r, 0), Math.max(h, 0)) - .035; }]), c, null, o); [-1, 1].forEach(s => uovo([.03, .05, .015], mat('#8a2f3c', 'opaco'), [s * .065, 0, .172], o)); }),
  clown: naso(o => uovo(.19, mat('#e8251c', 'lucido'), [0, 0, .12], o)),
  anello: naso((o, m) => { NASO_BASE(o, m); const r = anello(.075, .016, oro(), [0, -.1, .1], o); r.rotation.x = -.25; }),
  cane: naso((o, m, q) => { metti(argilla('muso', () => [P.uovo([-.12, -.12, .04], [.17, .14, .14]), P.uovo([.12, -.12, .04], [.17, .14, .14]), P.uovo([0, .04, .05], [.12, .1, .12])]), mat(chiaro(q.pelle, .45), 'pelle'), null, o); const n = bolla(t => { const [a, b] = C.ellisse(.12, .085, 2.4)(t); return [a * (1 + b * 2.4), b]; }, .08, vetro(NERO), o, .13); n.position.y = .05; }),
  carota: naso(o => { tubo([[0, 0, -.02], [.01, .01, .35], [0, .04, .72]], t => .11 * (1 - t) ** .8 + .012, mat('#f07a1c', 'vinile'), o); [.16, .3, .46].forEach((z, i) => tubo([-.7, 0, .7].map(a => [Math.sin(a) * (.088 - i * .017), Math.cos(a) * (.088 - i * .017) + .005, z]), .008, mat('#b8500e', 'vinile'), o, 8)); })
};
function NASO_BASE(o, m) { uovo([.13, .1, .1], m, [0, 0, .02], o); }

/* ════ BOCCA ════ */
const lab = q => mat(mescola(q.pelle, '#5a1410', .62), 'pelle');
const riga = (pts, r = .026) => q => linea(q.H, pts.map(([a, b]) => [a, q.H.bocca + b]), r, lab(q), q.G);
// bocca aperta: dentro scuro dipinto, bordo morbido. dentro(x, a, b) disegna denti e lingua
function aperta(q, cont, dentro, { y = 0, bordo = .02, x: ax = 0 } = {}) {
  const M = Array.from({ length: 49 }, (_, i) => cont(i / 48)), a = Math.max(...M.map(p => Math.abs(p[0]))), b = Math.max(...M.map(p => Math.abs(p[1])));
  toppa(q.H, ax, q.H.bocca + y, cont, .006, smalto(a, b, x => { const g = x.createLinearGradient(0, b, 0, -b); g.addColorStop(0, '#2a0608'); g.addColorStop(1, '#7a1a1c'); x.fillStyle = g; x.fillRect(-a, -b, 2 * a, 2 * b); dentro && dentro(x, a, b); }, { roughness: .35 }), q.G);
  const pts = M.slice(0, 48).map(p => q.H.punto(ax + p[0], q.H.bocca + y + p[1], .004)), cu = new T.CatmullRomCurve3(pts, true);
  const o = metti(new T.TubeGeometry(cu, 96, bordo, 10, true), lab(q), null, q.G); o.userData.mia = 1; o.castShadow = false;
}
const dentiSu = (x, a, y, h, c = '#fffaf0', n = 0) => { x.fillStyle = c; x.fillRect(-a, y - h, 2 * a, h * 2); if (n) { x.strokeStyle = 'rgba(120,90,80,.45)'; x.lineWidth = .008; for (let i = 1; i < n; i++) { x.beginPath(); x.moveTo(-a + 2 * a * i / n, y - h); x.lineTo(-a + 2 * a * i / n, y + h); x.stroke(); } } };
const lingua = (x, y, r) => { tondo(x, 0, y, r, '#ee6a62', r * .6); x.strokeStyle = 'rgba(150,30,40,.35)'; x.lineWidth = .012; x.beginPath(); x.moveTo(0, y - r * .5); x.lineTo(0, y + r * .3); x.stroke(); };
const sulla = (q, a, b, ex = 0) => appoggia(q.H, a, q.H.bocca + b, ex, q.G);
export const BOCCA = {
  sorriso: riga([[-.2, .05], [-.1, -.015], [0, -.035], [.1, -.015], [.2, .05]]), dritta: riga([[-.15, 0], [0, 0], [.15, 0]]), broncio: riga([[-.18, -.05], [-.08, .015], [0, .03], [.08, .015], [.18, -.05]]),
  smorfia: riga([[-.14, -.02], [0, -.025], [.12, .015], [.21, .09]]), zigzag: riga([[-.2, 0], [-.13, .04], [-.06, -.03], [.01, .04], [.08, -.03], [.15, .04], [.21, 0]], .024),
  gatto: riga([[-.2, .03], [-.12, -.045], [-.03, -.02], [0, .04], [.03, -.02], [.12, -.045], [.2, .03]]),
  risata: q => aperta(q, C.riso(.25, .05, .21), (x, a, b) => { lingua(x, -.17, .13); dentiSu(x, a, .06, .055); }),
  oh: q => aperta(q, C.ellisse(.075, .1), (x) => lingua(x, -.09, .06), { bordo: .026 }),
  labbra: q => { const m = mat('#cf2440', 'lucido'); const p = (x, y) => q.H.punto(x, q.H.bocca + y, .015); tubo([p(-.17, .01), p(-.07, .055), p(0, .03), p(.07, .055), p(.17, .01)], t => .045 * Math.sin(PI * mix(.08, .92, t)) + .006, m, q.G); tubo([p(-.16, 0), p(-.07, -.045), p(0, -.055), p(.07, -.045), p(.16, 0)], t => .055 * Math.sin(PI * mix(.08, .92, t)) + .006, m, q.G); },
  lingua: q => { aperta(q, C.riso(.2, .04, .1), null); const o = sulla(q, .03, -.1, 0); metti(memo('lingua', () => plastilina([P.filo([[0, .06, -.02], [0, 0, .07], [0, -.14, .1], [0, -.2, .08]], t => .06 + .04 * t)], { h: .02, da: [-.2, -.4, -.15], a: [.2, .2, .3], dopo: (x, y, z, d) => smax(d, -(Math.hypot(x, z - .23) - .035), .05) })), mat('#ee6a62', 'vinile'), null, o).scale.x = 1.25; },
  denti: q => aperta(q, C.ellisse(.24, .1, 3), (x, a, b) => { dentiSu(x, a, 0, b, '#fffaf0', 7); x.strokeStyle = 'rgba(110,70,60,.7)'; x.lineWidth = .012; x.beginPath(); x.moveTo(-a, 0); x.lineTo(a, 0); x.stroke(); }),
  sbadiglio: q => aperta(q, C.ellisse(.17, .22, 2.3), (x, a) => { lingua(x, -.17, .12); dentiSu(x, a * .8, .2, .035); }, { y: -.05, bordo: .026 }),
  oro: q => { aperta(q, C.riso(.24, .05, .15), (x, a) => { lingua(x, -.13, .11); dentiSu(x, a, .055, .05, '#fffaf0', 7); }); const o = sulla(q, .07, .015, .004); bolla(C.ellisse(.034, .042, 4), .02, oro(), o); },
  sangue: q => { aperta(q, C.riso(.24, .05, .16), (x, a) => { dentiSu(x, a, .055, .05, '#f7e6dc', 7); x.fillStyle = 'rgba(170,10,16,.75)'; x.fillRect(-a, -.02, 2 * a, .05); }); const m = mat('#a80c14', 'lucido'); [[-.16, .16], [-.05, .1], [.1, .24], [.17, .1]].forEach(([a, l]) => { linea(q.H, [[a, q.H.bocca - .06], [a, q.H.bocca - .06 - l * .5], [a, q.H.bocca - .06 - l]], t => .02 + .016 * t * t, m, q.G, .012); }); },
  griglia: q => { aperta(q, C.ellisse(.23, .1, 3), null); for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const o = sulla(q, (i - 2.5) * .066, r ? -.04 : .04, .002); bolla(C.ellisse(.031, .036, 5), .025, oro(), o); if (!r && i % 5 === 2) uovo(.014, mat('#dff4ff', 'lucido'), [0, 0, .026], o); } },
  fischio: q => { aperta(q, C.ellisse(.04, .045), null, { bordo: .032 }); },
  gomma: q => { aperta(q, C.ellisse(.05, .05), null, { bordo: .026 }); const o = sulla(q, 0, 0, 0); uovo([.25, .25, .25], mat('#ff7fb0', 'lucido'), [0, 0, .24], o); },
  rosa: q => { BOCCA.dritta(q); const o = sulla(q, 0, 0, .05); tubo([[-.34, .02, -.02], [0, 0, .03], [.36, .04, -.03]], .018, mat('#3f7d3a', 'vinile'), o); const f = new T.Group(); f.position.set(.42, .06, .0); o.add(f); uovo(.075, mat('#c4122a', 'vinile'), [0, 0, 0], f); for (let i = 0; i < 5; i++) { const a = i * 1.257; const p = uovo([.075, .075, .035], mat(i % 2 ? '#d61c36' : '#b80f26', 'vinile'), [Math.cos(a) * .05, Math.sin(a) * .05, .045], f); p.rotation.set(Math.sin(a) * -.7, Math.cos(a) * .7, 0); } const l = uovo([.07, .035, .015], mat('#3f7d3a', 'vinile'), [-.2, .06, .02], o); l.rotation.z = .6; },
  bava: q => { aperta(q, C.riso(.17, .03, .1), x => lingua(x, -.08, .09)); const m = mat('#a8dcf5', 'lucido'); linea(q.H, [[.1, q.H.bocca - .06], [.11, q.H.bocca - .17], [.11, q.H.bocca - .28]], t => .018 + .032 * t * t, m, q.G, .014); },
  zanne: q => { BOCCA.broncio(q); const m = mat('#fffaf0', 'lucido'); specchio(s => { const p = (a, b, e) => q.H.punto(s * a, q.H.bocca + b, e); tubo([p(.12, -.02, .0), p(.125, .07, .045), p(.11, .17, .04)], t => .05 * (1 - t) + .005, m, q.G); }); },
  canna: q => { BOCCA.smorfia(q); const o = sulla(q, .13, .01, 0), d = [.42, .1, .62]; tubo([[0, 0, 0], [d[0] * .5, d[1] * .5, d[2] * .5], d], t => .022 + .024 * t, mat('#f6efdf', 'opaco'), o); tubo([[0, 0, 0], [d[0] * .2, d[1] * .2, d[2] * .2]], .025, mat('#d2a35a', 'opaco'), o, 6); uovo([.047, .047, .04], mat('#ff5a1a', 'neon'), [d[0] * 1.02, d[1] * 1.02, d[2] * 1.02], o); }
};

/* ════ BARBA ════ */
const baffo = (q, pts, r, m) => specchio(s => tubo(pts.map(([a, b, e]) => q.H.punto(s * a, NA(q.H) - .12 + b, e == null ? .03 : e)), r, m, q.G));
const pelo = (q, k = .08) => mat(scuro(q.col, k), 'capelli');
const barbona = (H, extra = () => [], o = {}) => memo('barba' + (o.k0 || 'piena') + H.nome, () => plastilina([
  (x, y, z) => { const l = Math.hypot(x, y, z) || 1, a = Math.abs(Math.atan2(x, z)), e = Math.asin(y / l), su = a < .5 ? NA(H) - .08 : mix(NA(H) - .08, .16, sm(.5, 1.2, a)); return smax(smax(H.dist(x, y, z) - (.12 + .08 * sm(-.3, -1, e)), (e - su) * .9, .09), (a - 1.5) * .9 * Math.cos(e), .09); },
  ...serie(9, (i, t) => { const a = mix(-1.15, 1.15, t); return ciocca(H, [a * 1.05, -.12 - .1 * Math.cos(a)], [a * .72, -.98], { r: .17, r1: .07, sp: .12, alza: .05 }); }), ...extra()
], { k: .06, da: [-1.6, -2.3, -1], a: [1.6, .6, 1.5], dopo: (x, y, z, d) => { const l = Math.hypot(x, y, z) || 1, a = Math.atan2(x, z), e = Math.asin(y / l) - H.bocca; return smax(d, -(Math.hypot(a / .27, (e + .03) / .15) - 1) * .16, .06); }, ...o }));
export const BARBA = {
  baffetti: q => baffo(q, [[.02, .02], [.12, .015], [.23, -.03]], t => .04 * (1 - t * .7), pelo(q)),
  baffoni: q => baffo(q, [[.01, .03, .04], [.14, .02, .07], [.3, -.05, .06], [.42, -.1, .03]], t => .1 * Math.sin(PI * mix(.3, .97, t)) + .008, pelo(q)),
  manubrio: q => baffo(q, [[.01, .02, .04], [.16, -.02, .07], [.34, -.04, .08], [.47, .08, .12], [.4, .17, .12]], t => .075 * (1 - t) + .014, pelo(q)),
  oro: q => baffo(q, [[.01, .02, .04], [.16, -.02, .07], [.34, -.04, .08], [.47, .08, .12], [.4, .17, .12]], t => .08 * (1 - t) + .018, oro()),
  mosca: q => { const o = sulla(q, 0, -.17, 0); uovo([.055, .085, .045], pelo(q), [0, 0, .01], o); },
  pizzetto: q => { BARBA.baffetti(q); const H = q.H; metti(memo('pizz' + H.nome, () => plastilina(serie(5, (i, t) => { const a = mix(-1, 1, t); return P.filo([H.punto(a * .26, H.bocca - .13 + .05 * a * a, .0), H.punto(a * .2, H.bocca - .3, .07), H.punto(a * .1, H.bocca - .5, .13), [a * .03, -H.h - .12, .74]], u => .085 * (1 - .75 * u)); }), { h: .035, k: .06, da: [-.6, -1.9, -.2], a: [.6, 0, 1.4] })), pelo(q), null, q.G); },
  piena: q => metti(barbona(q.H), pelo(q), null, q.G),
  basettoni: q => metti(memo('baset' + q.H.nome, () => { const H = q.H; return plastilina([-1, 1].flatMap(s => serie(4, i => ciocca(H, [s * (1.28 - i * .02), .3], [s * (1.25 - i * .17), -.28 - i * .1], { r: .15, r1: .06, sp: .06, alza: .05 }))), { da: [-1.6, -1.2, -.6], a: [1.6, .7, 1.4] }); }), pelo(q), null, q.G),
  mago: q => { metti(barbona(q.H, () => serie(7, (i, t) => { const a = mix(-.75, .75, t); return P.filo([q.H.punto(a, -.75, .1), [a * .6, -q.H.h - .15, .75], [a * .42, -q.H.h - .65, .85], [a * .12, -q.H.h - 1.15 + Math.abs(a) * .3, .8]], u => .2 * (1 - .8 * sm(.4, 1, u)), 9); }), { k0: 'mago' }), pelo(q), null, q.G); BARBA.baffoni(q); },
  vichinga: q => { metti(barbona(q.H, () => [-1, 1].flatMap(s => serie(8, i => P.uovo([s * (.2 + (i % 2 ? .035 : -.025)), -q.H.h - .05 - i * .09, .72 + .02 * (i % 2)], [.115 - i * .003, .1, .11]))), { k0: 'vich', k: .035 }), pelo(q), null, q.G); specchio(s => { const a = anello(.085, .035, oro(), [s * .2, -q.H.h - .74, .74], q.G); a.rotation.x = PI / 2; uovo([.08, .11, .08], pelo(q), [s * .2, -q.H.h - .86, .74], q.G); }); },
  glitter: q => { metti(barbona(q.H), mat(mescola(q.col, '#e64fa8', .55), 'capelli'), null, q.G); const c = ['#ffd75a', '#ff8ad0', '#8ae0ff', '#ffffff']; serie(60, i => { const a = Math.sin(i * 12.9) * 1.25, e = mix(-.45, -1.15, (i * .618) % 1); if (Math.abs(a) < .34 && e > q.H.bocca - .22) return; const o = appoggia(q.H, a, e, .3 + .04 * sm(-.4, -1, e), q.G); bolla(C.stella(.055, .5), .025, mat(c[i % 4], 'metallo'), o).rotation.z = i; }); },
  ombra: () => {}
};
