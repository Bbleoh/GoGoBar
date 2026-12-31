/* ════════════════════════════════════════════════════════════════
   IPPODROMO: la scena 3D di "Borsa dei Pani" (three.js, copia in giochi/resident-crevil/lib).
   Modulo ES caricato da borsa.js solo quando si entra al tavolo.
   Qui non si decide niente: l'ordine d'arrivo arriva già estratto (e pagato) da borsa.js,
   questa è solo la regia. Tutto è fatto dal codice, niente modelli esterni:
   - i levrieri sono tubi (loft) ricalcolati a ogni fotogramma: schiena che si piega,
     zampe con cinematica inversa, galoppo a due sospensioni come quello vero;
   - la pista è un ovale (rettilinei A, curve R): pista(s, lat) dà il punto a s metri dal via;
   - posizioneCane() dà i metri di ogni cane al tempo t: andatura comune + carattere − distacco finale;
   - gli imprevisti (EVENTI) frenano o spingono un cane a metà corsa: tabella() ricalcola i suoi metri e lo
     riporta al distacco estratto prima dell'arrivo, quindi non cambiano mai il risultato.
   I cani hanno pelo, occhi e costume in costumi.js; l'immagine finale (sfocato, chiarori, colore) è in post.js.
   crea(canvas) → { presenta, guarda, corri, salta, podio, attivo, misura }
════════════════════════════════════════════════════════════════ */
import * as THREE from '../../resident-crevil/lib/three.module.min.js';
import { vesti, muovi, dipingi, setole, ATLANTE } from './costumi.js?v=1';
import * as Finale from './post.js?v=1';

const TAU = Math.PI * 2;
const lim = (x, a, b) => Math.max(a, Math.min(b, x));
const mix = (a, b, k) => a + (b - a) * k;
const liscio = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function seme(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ── pista ─────────────────────────────────────────────────────── */
const A = 56, R = 24, LARGA = 7.4, GIRO = A * 2 + TAU * R;
const S_VIA = 6, S_ARRIVO = GIRO + 46, LUNGA = S_ARRIVO - S_VIA;
const X_ARRIVO = -A / 2 + 46 + 1.33;   // il traguardo si taglia col naso, non col centro del cane
function pista(s, lat, out) {
  let u = ((s % GIRO) + GIRO) % GIRO; const r = R + lat, C = Math.PI * R;
  out = out || {};
  if (u < A) { out.x = -A / 2 + u; out.z = r; out.a = 0; }
  else if (u < A + C) { const k = (u - A) / R; out.x = A / 2 + Math.sin(k) * r; out.z = Math.cos(k) * r; out.a = k; }
  else if (u < 2 * A + C) { out.x = A / 2 - (u - A - C); out.z = -r; out.a = Math.PI; }
  else { const k = (u - 2 * A - C) / R; out.x = -A / 2 - Math.sin(k) * r; out.z = -Math.cos(k) * r; out.a = Math.PI + k; }
  return out;   // a = direzione di corsa (rotazione attorno a y)
}

/* ── andatura ──────────────────────────────────────────────────── */
const T0 = 16.5;                      // secondi del vincitore
const ACC = .55, VEL = LUNGA / (T0 - ACC * (1 - Math.exp(-T0 / ACC)));
function comune(t) {
  if (t <= 0) return 0;
  if (t <= T0) return VEL * (t - ACC * (1 - Math.exp(-t / ACC)));
  const d = t - T0, piena = 1.1, tau = 1.25;
  return LUNGA + VEL * Math.min(d, piena) + (d > piena ? VEL * tau * (1 - Math.exp(-(d - piena) / tau)) : 0);
}
const gobba = (u, a, b, c) => liscio(a, b, u) * (1 - liscio(b, c, u));
const CARATTERI = {
  razzo:   u => 5.6 * gobba(u, 0, .3, .93),
  bomba:   u => -5.8 * gobba(u, 0, .5, .985),
  costante:u => .8 * Math.sin(u * 9) * gobba(u, 0, .5, .97),
  matto:   u => (3.6 * Math.sin(u * 17) + 2.2 * Math.sin(u * 29 + 1)) * gobba(u, 0, .35, .97),
  tardi:   u => -4.6 * gobba(u, -.02, .07, .8),
  scia:    u => (-2.2 + 1.2 * Math.sin(u * 11)) * gobba(u, 0, .25, .96),
};
// quanto va il cane rispetto al solito, d secondi dopo l'inizio dell'imprevisto (0 = fermo)
const spinta = k => d => 1 + k * liscio(0, .4, d) * (1 - liscio(1.9, 2.5, d));
const EVENTI = {
  ruzzola:     d => 1 - liscio(0, .7, d) * (1 - liscio(1.15, 1.8, d)),
  banana:      d => 1 - liscio(.1, .8, d) * (1 - liscio(1.2, 1.9, d)),
  filone:      d => 1 - liscio(-.4, 0, d) * (1 - liscio(1.0, 1.6, d)),
  pallina:     d => 1 - .8 * liscio(.15, .6, d) * (1 - liscio(1.3, 2, d)),
  peperoncino: spinta(.27), calabrone: spinta(.23), skate: spinta(.25),
};
const BUONI = { peperoncino: 1, calabrone: 1, skate: 1 }, PASSO = 1 / 60;
function tabella(c) {
  const n = Math.ceil(T0 / PASSO), T = new Float32Array(n + 1), e = c.ev, nudo = Object.assign({}, c, { ev: null, tab: null }), w = EVENTI[e.tipo];
  let p = 0; for (let i = 0; i < n; i++) { T[i] = p; p += Math.max(0, posizioneCane(nudo, (i + 1) * PASSO) - posizioneCane(nudo, i * PASSO)) * w(i * PASSO - e.t); } T[n] = p;
  const manca = posizioneCane(nudo, T0) - p; for (let i = 0; i <= n; i++) T[i] += manca * liscio(e.t + 2.3, T0 * .965, i * PASSO);
  return T;
}
function posizioneCane(c, t) {
  if (c.tab && t > 0 && t < T0) { const x = t / PASSO, i = Math.min(c.tab.length - 2, Math.floor(x)); return mix(c.tab[i], c.tab[i + 1], x - i); }
  const f = tt => {
    const u = lim(tt / T0, 0, 1);
    return comune(tt) + (CARATTERI[c.car] || CARATTERI.costante)(u) * c.foga + Math.sin(u * 13 + c.fase) * .7 * gobba(u, 0, .5, .97) - c.dist * Math.pow(u, 2.6);
  };
  if (!c.scena || t < c.scena.t) return Math.max(0, f(t));
  const v = (f(c.scena.t) - f(c.scena.t - .05)) / .05, tau = c.scena.tipo === 'ruzzola' ? .45 : .8;
  return f(c.scena.t) + v * tau * (1 - Math.exp(-(t - c.scena.t) / tau));
}

/* ── levriero ──────────────────────────────────────────────────── */
// giro di chiavi [fase, x, y, angolo] interpolato in tondo
function ciclo(K, f) {
  f = ((f % 1) + 1) % 1; const n = K.length; let i = n - 1;
  for (let j = 0; j < n; j++) if (K[j][0] <= f) i = j;
  const p0 = K[(i + n - 1) % n], p1 = K[i], p2 = K[(i + 1) % n], p3 = K[(i + 2) % n];
  const lung = ((p2[0] - p1[0]) + 1) % 1 || 1, t = (((f - p1[0]) + 1) % 1) / lung, t2 = t * t, t3 = t2 * t;
  const o = [0, 0, 0];
  for (let k = 1; k < 4; k++) o[k - 1] = .5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3);
  return o;
}
const gr = Math.PI / 180;
const ANT = [[0, .50, .24, 65], [.12, .36, .02, 28], [.25, .02, 0, 0], [.38, -.33, .02, -38], [.5, -.40, .18, -100], [.65, -.16, .31, -125], [.8, .13, .35, -75], [.92, .42, .32, 15]].map(k => [k[0], k[1], k[2], k[3] * gr]);
const POST = [[0, -.60, .28, -85], [.13, -.46, .37, -108], [.28, -.08, .26, -70], [.41, .34, .15, 5], [.52, .48, .04, 32], [.63, .33, 0, 18], [.77, -.02, 0, -12], [.9, -.42, .03, -48]].map(k => [k[0], k[1], k[2], k[3] * gr]);

const GIRI_T = 26, LATI_T = 14, LATI_Z = 8;
const TORSO = [ // x, y, raggio alto-basso, raggio di fianco
  [-.49, .625, .012, .012], [-.46, .62, .062, .05], [-.39, .605, .108, .088], [-.29, .60, .122, .102], [-.18, .625, .098, .086], [-.07, .638, .082, .076],
  [.04, .618, .102, .088], [.15, .585, .138, .102], [.26, .572, .152, .104], [.35, .59, .135, .092], [.42, .625, .098, .07], [.47, .655, .05, .042], [.49, .665, .01, .01]];
function profilo(x) {
  let i = 0; while (i < TORSO.length - 2 && TORSO[i + 1][0] < x) i++;
  const a = TORSO[i], b = TORSO[i + 1], k = lim((x - a[0]) / (b[0] - a[0]), 0, 1), s = k * k * (3 - 2 * k), m = mix(k, s, .5);
  return [mix(a[1], b[1], m), mix(a[2], b[2], m), mix(a[3], b[3], m)];
}
const PEZZI = [['torso', GIRI_T, LATI_T], ['collo', 7, 10], ['testa', 12, 10], ['mandibola', 6, 6], ['lingua', 4, 5], ['orD', 5, 6], ['orS', 5, 6], ['ocD', 4, 6], ['ocS', 4, 6],
  ['coda', 9, 6], ['aD', 10, LATI_Z], ['aS', 10, LATI_Z], ['pD', 10, LATI_Z], ['pS', 10, LATI_Z]];

const MANTI = {
  nero:     { b: '#1b1a1d', p: '#3a3536', z: '#1b1a1d', m: 0 },
  focato:   { b: '#1d1a1b', p: '#a3602a', z: '#a3602a', m: 0 },
  fulvo:    { b: '#b9733a', p: '#e6bf8d', z: '#c98a52', m: 0 },
  sabbia:   { b: '#d9b382', p: '#f2dfc0', z: '#e0c094', m: 0 },
  tigrato:  { b: '#8a5a30', p: '#b98a56', z: '#80522b', m: 1, s: '#2a1a10' },
  scuro:    { b: '#4a3220', p: '#7a5636', z: '#40291a', m: 1, s: '#140d08' },
  blu:      { b: '#5d6874', p: '#8d98a3', z: '#55606b', m: 0 },
  bianco:   { b: '#efe9df', p: '#ffffff', z: '#f3eee6', m: 0 },
  pezzato:  { b: '#efe9df', p: '#fbf7f0', z: '#f3eee6', m: 2, s: '#7c4a26' },
  mucca:    { b: '#efe9df', p: '#fbf7f0', z: '#f3eee6', m: 2, s: '#1c1a1c' },
  rosso:    { b: '#8c3f1f', p: '#c98457', z: '#9a4a26', m: 0 },
};
export const CASACCHE = [
  { f: '#d8232a', n: '#fff' }, { f: '#1f5fc4', n: '#fff' }, { f: '#f6f4ee', n: '#161616' },
  { f: '#1c1c1f', n: '#ffd45c' }, { f: '#f08a1c', n: '#161616' }, { f: 'righe', n: '#d8232a' }];

function texCasacca(i) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d'), k = CASACCHE[i];
  if (k.f === 'righe') { for (let y = 0; y < 512; y += 64) { g.fillStyle = (y / 64) % 2 ? '#17171a' : '#f4f2ec'; g.fillRect(0, y, 256, 64); } }
  else { g.fillStyle = k.f; g.fillRect(0, 0, 256, 512); }
  g.fillStyle = 'rgba(255,255,255,.85)'; if (k.f === '#f6f4ee') g.fillStyle = 'rgba(0,0,0,.75)';
  g.fillRect(0, 0, 9, 512); g.fillRect(247, 0, 9, 512);
  const num = () => { if (k.f === 'righe') { g.fillStyle = '#f4f2ec'; g.beginPath(); g.arc(0, 0, 66, 0, 7); g.fill(); } g.fillStyle = k.n; g.font = "900 132px Rubik, Arial Black, Arial, sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), 0, 8); };
  g.save(); g.translate(128, 390); num(); g.restore();
  g.save(); g.translate(128, 122); g.rotate(Math.PI); num(); g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

class Levriero {
  constructor(i) {
    let nv = 0, ni = 0; this.off = {};
    PEZZI.forEach(([n, g, l]) => { this.off[n] = nv; nv += g * (l + 1); ni += (g - 1) * l * 6; });
    const geo = this.geo = new THREE.BufferGeometry();
    this.P = new Float32Array(nv * 3); this.N = new Float32Array(nv * 3); const UV = new Float32Array(nv * 2); PEZZI.forEach(([n, g, l]) => { const R = ATLANTE[n], o = this.off[n], ox = 1.5 / 768, oy = 1.5 / 384; for (let a = 0; a < g; a++) for (let b = 0; b <= l; b++) { const v = (o + a * (l + 1) + b) * 2; UV[v] = R[0] + ox + (R[2] - ox * 2) * a / (g - 1); UV[v + 1] = 1 - (R[1] + oy + (R[3] - oy * 2) * b / l); } });
    const idx = new Uint16Array(ni); let q = 0;
    PEZZI.forEach(([n, g, l]) => { const o = this.off[n]; for (let a = 0; a < g - 1; a++) for (let b = 0; b < l; b++) { const v = o + a * (l + 1) + b, w = v + l + 1; idx[q++] = v; idx[q++] = v + 1; idx[q++] = w; idx[q++] = v + 1; idx[q++] = w + 1; idx[q++] = w; } });
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(this.N, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(UV, 2));
    this.nodi = {}; this.perni = []; this.pancia = 1; this.taglia = 1; this.fase0 = i * .173; this.costume = null; this.panno = null;
    this.tela = document.createElement('canvas'); this.tela.width = 768; this.tela.height = 384; this.tex = new THREE.CanvasTexture(this.tela); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    const mat = new THREE.MeshStandardMaterial({ map: this.tex, bumpMap: setole(), bumpScale: 1.1, roughness: .7, metalness: 0, side: THREE.DoubleSide });
    this.g = new THREE.Group(); this.corpo = new THREE.Mesh(geo, mat);
    // casacca
    const GC = this.GC = 12, LC = this.LC = 14, cg = this.cgeo = new THREE.BufferGeometry();
    this.cP = new Float32Array(GC * (LC + 1) * 3); this.cN = new Float32Array(GC * (LC + 1) * 3); const uv = new Float32Array(GC * (LC + 1) * 2), ci = [];
    for (let a = 0; a < GC; a++) for (let b = 0; b <= LC; b++) { const v = a * (LC + 1) + b; uv[v * 2] = a / (GC - 1); uv[v * 2 + 1] = 1 - b / LC; if (a < GC - 1 && b < LC) { const w = v + LC + 1; ci.push(v, v + 1, w, v + 1, w + 1, w); } }
    cg.setIndex(ci); cg.setAttribute('position', new THREE.BufferAttribute(this.cP, 3)); cg.setAttribute('normal', new THREE.BufferAttribute(this.cN, 3)); cg.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    this.casacca = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ map: texCasacca(i), roughness: .55, side: THREE.DoubleSide }));
    [this.corpo, this.casacca].forEach(m => { m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; this.g.add(m); });
    this.dorso = new Float32Array(8);
    this.freccia = null; this.g.scale.setScalar(1.35);
    this.zampe = { aD: [0, 0], aS: [0, 0], pD: [0, 0], pS: [0, 0] };
    this.fase = i * .173; this.manto('fulvo', 1);
  }
  manto(nome, sm, chi) {
    const mt = MANTI[nome] || MANTI.fulvo; dipingi(this, mt, chi, sm); this.tex.needsUpdate = true;
    if (chi) vesti(this, chi, mt.b);
  }
  // panno attorno al corpo da x0 a x1 (il pannolino)
  fascia(x0, x1, d, m) {
    const n = 9, l = 16, g = new THREE.BufferGeometry(), I = []; for (let a = 0; a < n - 1; a++) for (let b = 0; b < l; b++) { const v = a * (l + 1) + b, w = v + l + 1; I.push(v, v + 1, w, v + 1, w + 1, w); }
    g.setIndex(I); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * (l + 1) * 3), 3)); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.castShadow = true; this.g.add(o); this.panno = { m: o, x0, x1, d, n, l };
  }
  gonfio(x) { return 1 + (this.pancia - 1) * liscio(-.42, -.12, x) * (1 - liscio(.12, .4, x)); }
  // tubo lungo i punti pts [x, y, raggioN, raggioZ, z]; giro = rotazione della testa attorno a y
  tubo(nome, pts, giro) {
    const [, g, l] = PEZZI.find(p => p[0] === nome), P = this.P, N = this.N; let i = this.off[nome] * 3;
    const cg = giro ? Math.cos(giro.a) : 1, sg = giro ? Math.sin(giro.a) : 0;
    for (let a = 0; a < g; a++) {
      const p = pts[a], q0 = pts[Math.max(0, a - 1)], q1 = pts[Math.min(g - 1, a + 1)];
      let tx = q1[0] - q0[0], ty = q1[1] - q0[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      const nx = -ty, ny = tx;
      for (let b = 0; b <= l; b++) {
        const th = b / l * TAU, c = Math.cos(th), s = Math.sin(th);
        let x = p[0] + nx * p[2] * c, y = p[1] + ny * p[2] * c, z = p[4] + p[3] * s;
        let mx = nx * c / (p[2] + .004), my = ny * c / (p[2] + .004), mz = s / (p[3] + .004); const ml = Math.hypot(mx, my, mz) || 1; mx /= ml; my /= ml; mz /= ml;
        if (giro) { const k = giro.k ? giro.k(a / (g - 1)) : 1, ca = k === 1 ? cg : Math.cos(giro.a * k), sa = k === 1 ? sg : Math.sin(giro.a * k), dx = x - giro.x, zz = z; x = giro.x + dx * ca + zz * sa; z = -dx * sa + zz * ca; const ox = mx; mx = ox * ca + mz * sa; mz = -ox * sa + mz * ca; }
        P[i] = x; P[i + 1] = y; P[i + 2] = z; N[i] = mx; N[i + 1] = my; N[i + 2] = mz; i += 3;
      }
    }
  }
  /* o: { fase, foga (0 fermo … 1 galoppo), t, testaGiro, giu (0-1 testa bassa), scod, posa: ''|piscia|cacca|dorme, kp } */
  posa(o) {
    const G = o.foga, F = o.fase, W = 1 - G, t = o.t, e = Math.cos(TAU * F), sF = Math.sin(TAU * F);
    const kp = o.kp || 0, dorme = o.posa === 'dorme' ? kp : 0, pis = o.posa === 'piscia' ? kp : 0, cac = o.posa === 'cacca' ? kp : 0;
    const resp = Math.sin(t * 5 + this.fase * 9) * .004 * W;
    const spx = .055 * e * G, hpx = -.075 * e * G;
    let base = (.035 * Math.cos(2 * TAU * F + .5) - .02) * G - dorme * .40;
    const spy = (.035 * sF) * G + base, hpy = (-.045 * sF - .02 * (1 - e) * .5) * G + base - cac * .20 + pis * .015;
    const arco = (-.055 * e + .015) * G + cac * .05;
    const spina = x => { const k = lim((x + .30) / .57, -.35, 1.35); return [x + mix(hpx, spx, k), mix(hpy, spy, k) + arco * Math.sin(lim(k, 0, 1) * Math.PI)]; };
    this.spina = spina;
    // torso
    const T = []; for (let a = 0; a < GIRI_T; a++) { const x = mix(-.49, .49, a / (GIRI_T - 1)), pr = profilo(x), s = spina(x), gf = this.gonfio(x); T.push([s[0], pr[0] + s[1] - pr[1] * (gf - 1) * .6, pr[1] * gf + resp, pr[2] * gf + resp, 0]); }
    this.tubo('torso', T);
    // casacca, un filo sopra il pelo
    { let i = 0; const B = 2.05, d = .009; const Q = []; for (let a = 0; a < this.GC; a++) { const x = mix(-.14, .335, a / (this.GC - 1)), pr = profilo(x), s = spina(x), gf = this.gonfio(x); Q.push([s[0], pr[0] + s[1] - pr[1] * (gf - 1) * .6, pr[1] * gf + d + resp, pr[2] * gf + d + resp]); }
      for (let a = 0; a < this.GC; a++) { const p = Q[a], q0 = Q[Math.max(0, a - 1)], q1 = Q[Math.min(this.GC - 1, a + 1)]; let tx = q1[0] - q0[0], ty = q1[1] - q0[1]; const tl = Math.hypot(tx, ty); tx /= tl; ty /= tl;
        for (let b = 0; b <= this.LC; b++) { const th = mix(-B, B, b / this.LC), c = Math.cos(th), s = Math.sin(th); this.cP[i] = p[0] - ty * p[2] * c; this.cP[i + 1] = p[1] + tx * p[2] * c; this.cP[i + 2] = p[3] * s;
          const l = Math.hypot(c / p[2], s / p[3]); this.cN[i] = -ty * c / p[2] / l; this.cN[i + 1] = tx * c / p[2] / l; this.cN[i + 2] = s / p[3] / l; i += 3; } }
      this.cgeo.attributes.position.needsUpdate = true; this.cgeo.attributes.normal.needsUpdate = true; }
    if (this.panno) { const { m, x0, x1, d, n, l } = this.panno, p = m.geometry.attributes.position; for (let a = 0; a < n; a++) { const x = mix(x0, x1, a / (n - 1)), pr = profilo(x), s = spina(x), gn = d * (.4 + 1.5 * Math.sin((a + .6) / n * Math.PI)); for (let b = 0; b <= l; b++) { const th = b / l * TAU, pi = 1 + .05 * Math.sin(th * 8 + a); p.setXYZ(a * (l + 1) + b, s[0], pr[0] + s[1] + Math.cos(th) * (pr[1] + gn) * pi, Math.sin(th) * (pr[2] + gn) * pi); } } p.needsUpdate = true; m.geometry.computeVertexNormals(); }
    // collo e testa
    const giu = Math.max(o.giu || 0, dorme), cb = spina(.37), cx = cb[0], cy = .665 + cb[1];
    const hx = mix(mix(.60, .70, G), .74, giu), hy = mix(mix(.945, .83, G) + .018 * Math.sin(TAU * F + 1) * G + resp * 2, .34 + dorme * .1, giu) + (giu && !dorme ? 0 : base * .6);
    const giro = { a: (o.testaGiro || 0), x: cx, k: u => u * u }; const giroT = { a: o.testaGiro || 0, x: cx };
    const col = []; for (let a = 0; a < 7; a++) { const u = a / 6, x = mix(cx - .02, hx, u), y = mix(cy, hy, u) + Math.sin(u * Math.PI) * .025; col.push([x, y, mix(.105, .05, Math.pow(u, .62)), mix(.078, .042, Math.pow(u, .62)), 0]); }
    this.tubo('collo', col, giro);
    const pit = mix(mix(-.32, -.10, G) + .05 * Math.sin(TAU * F) * G, -1.0 + dorme * .85, giu), dx = Math.cos(pit), dy = Math.sin(pit), tx = -dy, ty = dx;
    const H = (d, su) => [hx - .035 + dx * d + tx * su, hy + .012 + dy * d + ty * su];
    const RT = [[-.05, .008, .008, .004], [-.035, .038, .034, .004], [0, .058, .050, .006], [.04, .064, .054, .006], [.08, .058, .049, .002], [.115, .047, .038, -.006], [.15, .036, .029, -.012], [.19, .031, .025, -.015], [.23, .028, .022, -.017], [.262, .025, .020, -.018], [.282, .019, .016, -.015], [.292, .004, .004, -.015]];
    { const a = giro.a, x0 = hx - .035 - cx, u = .45, nx = mix(cx - .02, hx, u) - cx, ak = a * u * u, sd = spina(0), d1 = spina(.15), d0 = spina(-.15), sc = spina(-.38), c1 = spina(-.28);
      this.perni = [[cx + x0 * Math.cos(a), hy + .012, -x0 * Math.sin(a), pit, a], [cx + nx * Math.cos(ak), mix(cy, hy, u) + .025, -nx * Math.sin(ak), Math.atan2(hy - cy, hx - cx), ak], [sd[0], .71 + sd[1] + (this.pancia - 1) * .04, 0, Math.atan2(d1[1] - d0[1], d1[0] - d0[0]), 0], [sc[0], .705 + sc[1], 0, Math.atan2(c1[1] - sc[1], c1[0] - sc[0]), 0]]; }
    this.muso = H(.185, -.04);
    this.tubo('testa', RT.map(r => { const p = H(r[0], r[3]); return [p[0], p[1], r[1], r[2], 0]; }), giroT);
    const apre = .20 * G + (Math.sin(t * 13 + this.fase * 20) * .05 + .08) * (1 - dorme), mx = [[.06, .02], [.10, .024], [.15, .019], [.20, .016], [.245, .012], [.262, .002]];
    this.tubo('mandibola', mx.map(r => { const p = H(r[0], -.034 - (r[0] - .05) * apre); return [p[0], p[1], r[1] * .62, r[1], 0]; }), giroT);
    const lg = G * .9 + .3; this.tubo('lingua', [[.12, 0], [.2, -.006], [.245, -.022 - .03 * lg], [.25, -.05 - .05 * lg]].map((r, k) => { const p = H(r[0], -.028 + r[1] - (r[0] - .05) * apre * .7); return [p[0], p[1], k === 3 ? .003 : .006, k === 3 ? .008 : .016, k > 1 ? .014 : .004]; }), giroT);
    [['orD', 1], ['orS', -1]].forEach(([n, z]) => { const su = mix(.05, .03, G), ind = mix(-.085, -.125, G), tr = Math.sin(t * 1.7 + z + this.fase * 30) > .96 ? .02 : 0;
      this.tubo(n, [0, .25, .5, .75, 1].map(u => { const p = H(.0 + ind * u, .042 + su * Math.sin(u * 1.7) + tr * u); return [p[0], p[1], mix(.02, .003, u * u), mix(.008, .003, u), z * (.036 + .018 * u)]; }), giroT); });
    [['ocD', 1], ['ocS', -1]].forEach(([n, z]) => { const chi = dorme > .7 ? .002 : .0115; this.tubo(n, [-1, -.4, .4, 1].map(k => { const p = H(.085 + k * .011, .024), r = Math.sqrt(Math.max(.02, 1 - k * k)); return [p[0], p[1], chi * r, .008 * r, z * .038]; }), giroT); });
    // coda
    { const b = spina(-.47), wag = (o.scod || 0) * Math.sin(t * 11 + this.fase * 7), C = []; for (let a = 0; a < 9; a++) { const u = a / 8; const x = b[0] - mix(.16 * Math.sin(u * 1.7), .44 * u, G), y = .635 + b[1] + mix(-.44 * u * u + (cac + pis) * .5 * u, .02 * u - .11 * u + .18 * u * u + .03 * Math.sin(TAU * F - u * 3), G); C.push([x, Math.max(.03, y), mix(.026, .006, u), mix(.024, .006, u), wag * u * .16]); } this.tubo('coda', C); const c7 = C[7], c8 = C[8]; this.fineCoda = [c8[0], c8[1], 0, 0, c8[4], Math.atan2(c8[1] - c7[1], c8[0] - c7[0])]; }
    // zampe
    const zampa = (n, ant, lato, sfas) => {
      const K = ciclo(ant ? ANT : POST, F + sfas), at = ant ? spina(.27) : spina(-.30), ax = at[0] - (ant ? 0 : .01), ay = (ant ? .575 : .615) + at[1];
      const fermoX = ant ? .015 : -.09, fermoA = ant ? 6 * gr : -8 * gr;
      let px = mix(fermoX + (lato > 0 ? .015 : -.02), K[0], G) + (ant ? .27 : -.30), py = Math.max(0, K[1]) * G, an = mix(fermoA, K[2], G);
      if (dorme) { px = mix(px, (ant ? .27 : -.30) + (ant ? .42 : .22), dorme); an = mix(an, 80 * gr, dorme); py = mix(py, .02, dorme); }
      if (cac && !ant) { px += cac * .16; an += cac * .25; }
      let zz = (ant ? .058 : .066) * lato, zp = zz * mix(1, .55, G) + dorme * .06 * lato;
      if (pis && !ant && lato < 0) { px = mix(px, -.36, pis); py = mix(py, .40, pis); zp -= .24 * pis; an = mix(an, -.9, pis); }
      const L3 = ant ? .165 : .225, wx = px - Math.sin(an) * L3, wy = py + .03 + Math.cos(an) * L3;
      const l1 = ant ? .20 : .245, l2 = ant ? .235 : .265; let ddx = wx - ax, ddy = wy - ay, d = Math.hypot(ddx, ddy) || .001; const dm = Math.min(d, (l1 + l2) * .995); 
      const ca = lim((l1 * l1 + dm * dm - l2 * l2) / (2 * l1 * dm), -1, 1), b = Math.atan2(ddy, ddx) + Math.acos(ca) * (ant ? -1 : 1);
      const jx = ax + Math.cos(b) * l1, jy = Math.max(.03, ay + Math.sin(b) * l1);
      const z = u => mix(zz, zp, u), cor = this.lame && !ant ? .12 : 1, R1 = ant ? [.03, .078, .046, .032, .0235, .019, .0175, .021, .019, .006] : [.04, .118, .068, .042, .028, .0215, .018, .021, .019, .006];
      const m = (a, b, k) => mix(a, b, k), pts = [[ax, ay + (ant ? .09 : .07)], [m(ax, jx, .22), m(ay, jy, .22)], [jx, jy], [m(jx, wx, .35), m(jy, wy, .35)], [m(jx, wx, .72), m(jy, wy, .72)], [wx, wy], [m(wx, px, .55), m(wy, py + .03, .55)], [px, py + .024], [px + .038 * Math.cos(an * .6), py + .017 + .03 * Math.sin(an * .6)], [px + .062 * Math.cos(an * .6), py + .012 + .045 * Math.sin(an * .6)]];
      this.tubo(n, this.nodi[n] = pts.map((p, i) => [p[0], p[1], R1[i] * (i > 5 ? cor : 1), R1[i] * (i > 5 ? cor : 1) * (i < 3 ? .5 : .92), z(i / 9) * (i < 2 ? .72 : 1)]));
      const Zp = this.zampe[n]; Zp[0] = px; Zp[1] = py; };
    zampa('aD', 1, 1, 0); zampa('aS', 1, -1, .09); zampa('pD', 0, 1, 0); zampa('pS', 0, -1, .07);
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.normal.needsUpdate = true;
    muovi(this, t, G, dorme);
  }
}

/* ── disegni ───────────────────────────────────────────────────── */
function tela(w, h, fn, rip) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rip) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } return t; }
const FONT = "Bungee, Rubik, 'Arial Black', sans-serif";

function ambiente(scena, r) {
  // cielo: tramonto romano dipinto, sole basso dietro l'acquedotto
  const cielo = tela(2048, 1024, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h * .56); [[0, '#2f6fb0'], [.38, '#6fa8d3'], [.66, '#c9cdc4'], [.86, '#f6cf9c'], [1, '#ffdca8']].forEach(s => gr.addColorStop(s[0], s[1])); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const sx = w * .37, sy = h * .455, so = g.createRadialGradient(sx, sy, 0, sx, sy, 420); so.addColorStop(0, 'rgba(255,250,225,1)'); so.addColorStop(.07, 'rgba(255,240,190,.95)'); so.addColorStop(.2, 'rgba(255,205,130,.5)'); so.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = so; g.fillRect(0, 0, w, h);
    for (let n = 0; n < 34; n++) { const x = r() * w, y = h * (.12 + r() * .3), sc = .5 + r() * 1.4; for (let k = 0; k < 16; k++) { const px = x + (r() - .5) * 260 * sc, py = y + (r() - .5) * 20 * sc, ra = (14 + r() * 30) * sc; [px, px - w, px + w].forEach(X => { const c = g.createRadialGradient(X, py, 0, X, py, ra); c.addColorStop(0, 'rgba(255,236,214,.17)'); c.addColorStop(1, 'rgba(255,214,180,0)'); g.fillStyle = c; g.beginPath(); g.ellipse(X, py, ra * 1.7, ra * .55, 0, 0, 7); g.fill(); }); } }
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 20), new THREE.MeshBasicMaterial({ map: cielo, side: THREE.BackSide, fog: false, toneMapped: false })); sky.position.y = -8; scena.add(sky);
  scena.fog = new THREE.Fog('#f2c594', 70, 330);

  // prato a strisce
  const prato = tela(512, 512, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#5f9440' : '#6fa64a'; g.fillRect(i * 64, 0, 64, h); } for (let i = 0; i < 9000; i++) { g.fillStyle = r() < .5 ? 'rgba(30,60,15,.13)' : 'rgba(220,235,130,.11)'; g.fillRect(r() * w, r() * h, 2, 3); } }, true); prato.repeat.set(20, 20);
  const terra = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshLambertMaterial({ map: prato, bumpMap: prato, bumpScale: 4 })); terra.rotation.x = -Math.PI / 2; terra.position.y = -.03; terra.receiveShadow = true; scena.add(terra);

  // sabbia della pista
  const sabbia = tela(512, 512, (g, w, h) => { g.fillStyle = '#c99e6b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { g.strokeStyle = i % 2 ? 'rgba(110,74,38,.16)' : 'rgba(255,232,190,.16)'; g.lineWidth = 3 + r() * 5; const y = i / 26 * h; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } for (let i = 0; i < 12000; i++) { g.fillStyle = r() < .5 ? 'rgba(90,58,28,.2)' : 'rgba(255,238,205,.2)'; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
    for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h, a = (r() - .5) * .5, k = 3 + r() * 1.6; g.save(); g.translate(x, y); g.rotate(a); [['rgba(255,236,204,.5)', 1], ['rgba(84,52,24,.55)', 0]].forEach(([c, o]) => { g.fillStyle = c; [[0, 0, 1], [1.5, -.95, .5], [1.9, -.3, .5], [1.9, .35, .5], [1.5, 1, .5]].forEach(p => { g.beginPath(); g.arc(p[0] * k + o, p[1] * k + o, p[2] * k, 0, 7); g.fill(); }); }); g.restore(); }   // orme
    for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, k = 1 + r() * 2.2; g.fillStyle = 'rgba(70,46,26,.6)'; g.beginPath(); g.arc(x + 1, y + 1, k, 0, 7); g.fill(); g.fillStyle = r() < .5 ? '#b7a184' : '#e2cba4'; g.beginPath(); g.arc(x, y, k, 0, 7); g.fill(); } }, true);
  const intonaco = (c, n) => { const t = tela(256, 256, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.fillStyle = r() < .5 ? 'rgba(40,26,14,.10)' : 'rgba(255,246,224,.12)'; g.fillRect(r() * w, r() * h, 1 + r() * 4, 1 + r() * 3); } for (let i = 0; i < 16; i++) { const x = r() * w, l = 40 + r() * 160, q = g.createLinearGradient(0, 0, 0, l); q.addColorStop(0, 'rgba(50,34,20,.22)'); q.addColorStop(1, 'rgba(50,34,20,0)'); g.fillStyle = q; g.fillRect(x, 0, 4 + r() * 14, l); } }, true); t.repeat.set(n, 1); return t; };
  const anello = (l0, l1, y, mat, passo, uv) => { const n = Math.round(GIRO / passo), P = [], U = [], I = [], a = {}, b = {}; for (let i = 0; i <= n; i++) { const s = i / n * GIRO; pista(s, l0, a); pista(s, l1, b); P.push(a.x, y, a.z, b.x, y, b.z); U.push(s / uv, 0, s / uv, 1); if (i < n) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scena.add(m); return m; };
  anello(-LARGA / 2, LARGA / 2, 0, new THREE.MeshLambertMaterial({ map: sabbia, bumpMap: sabbia, bumpScale: 5, side: THREE.DoubleSide }), 1.6, 9);
  anello(LARGA / 2, LARGA / 2 + 4.6, -.005, new THREE.MeshLambertMaterial({ color: '#8f8578', side: THREE.DoubleSide }), 1.6, 5);

  // staccionate bianche
  const bianco = new THREE.MeshStandardMaterial({ color: '#f7f3ea', roughness: .5 }), pali = [], q = {};
  const corrimano = (lat, h) => { const pts = []; for (let i = 0; i < 180; i++) { pista(i / 180 * GIRO, lat, q); pts.push(new THREE.Vector3(q.x, h, q.z)); } const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 300, .045, 6, true), bianco); m.castShadow = true; scena.add(m); };
  [[-LARGA / 2 - .25, .72], [LARGA / 2 + .25, .95]].forEach(([lat, h]) => { corrimano(lat, h); if (h > .8) corrimano(lat, h * .55); for (let s = 0; s < GIRO; s += 2.6) { pista(s, lat, q); pali.push([q.x, h / 2, q.z, h]); } });
  const ip = new THREE.InstancedMesh(new THREE.CylinderGeometry(.04, .04, 1, 6), bianco, pali.length), M = new THREE.Matrix4(); pali.forEach((p, i) => { M.makeScale(1, p[3], 1); M.setPosition(p[0], p[1], p[2]); ip.setMatrixAt(i, M); }); ip.castShadow = true; scena.add(ip);

  // cartelloni lungo le staccionate
  const spons = [['GOGOBAR', '#e4b33c', '#1a1206'], ['CRIVO SHOP', '#1d6a49', '#fff3c4'], ['M.I.A.O.', '#c2361f', '#fff'], ['OFFICINA DI VITO', '#21508c', '#fff'], ['CORRI MARF!', '#101418', '#ffd45c'], ['LA BISCA DER TROMBA', '#0f4630', '#ffd45c']];
  const cart = spons.map(([t, f, n]) => new THREE.MeshLambertMaterial({ map: tela(1024, 160, (g, w, h) => { g.fillStyle = f; g.fillRect(0, 0, w, h); g.strokeStyle = n; g.lineWidth = 6; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = n; let d = 104; g.textAlign = 'center'; g.textBaseline = 'middle'; do { g.font = '400 ' + d + 'px ' + FONT; d -= 4; } while (g.measureText(t).width > w - 70); g.fillText(t, w / 2, h / 2 + 6); }), side: THREE.FrontSide }));
  const retro = new THREE.MeshLambertMaterial({ color: '#e9e2d2' }), pg = new THREE.PlaneGeometry(5.6, .85);
  const cartello = (x, z, ry, k) => { const m = new THREE.Mesh(pg, cart[k % cart.length]); m.position.set(x, .47, z); m.rotation.y = ry; scena.add(m); const b = new THREE.Mesh(pg, retro); b.position.copy(m.position); b.rotation.y = ry + Math.PI; scena.add(b); };
  for (let i = 0; i < 9; i++) { const x = -A / 2 + 3.4 + i * 6.1; cartello(x, R + LARGA / 2 + .42, Math.PI, i); cartello(x, -R - LARGA / 2 - .42, 0, i + 2); }
  for (let i = 0; i < 10; i++) { [0, 1].forEach(l => { pista((l ? 2 * A + Math.PI * R : A) + 4 + i * 7.4, LARGA / 2 + .42, q); cartello(q.x, q.z, q.a + Math.PI, i + l); }); }

  // ciuffi d'erba lungo gli steccati
  { const fe = tela(128, 64, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 46; i++) { const x = 6 + r() * (w - 12), k = 18 + r() * 42, d = (r() - .5) * 22; g.strokeStyle = ['#4c7a2c', '#6c9a3c', '#8fb04c', '#3d6424'][i % 4]; g.lineWidth = 2 + r() * 1.6; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x, h - k * .6, x + d, h - k); g.stroke(); } }), N = 1900, gg = new THREE.PlaneGeometry(.62, .27); gg.translate(0, .125, 0); const nn = gg.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0);
    const er = new THREE.InstancedMesh(gg, new THREE.MeshBasicMaterial({ map: fe, alphaTest: .4, side: THREE.DoubleSide, color: '#dccfa6' }), N), O = new THREE.Object3D(), c = new THREE.Color(); er.receiveShadow = true;
    for (let i = 0; i < N; i++) { const l = i % 5 < 3 ? -LARGA / 2 - .1 - Math.pow(r(), 1.6) * 4.6 : LARGA / 2 + .15 + r() * .35; pista(r() * GIRO, l, q); O.position.set(q.x, -.03, q.z); O.rotation.set(0, r() * 6.3, 0); O.scale.setScalar(.6 + r() * .75); O.updateMatrix(); er.setMatrixAt(i, O.matrix); er.setColorAt(i, c.setHSL(.24 + r() * .05, .35, .68 + r() * .3)); } scena.add(er); }

  // tribuna col pubblico
  const cem = new THREE.MeshLambertMaterial({ map: intonaco('#cfc4b2', 14) }), verde = new THREE.MeshLambertMaterial({ color: '#1f5b3f' }), FILE = 9, LT = 74, z0 = R + LARGA / 2 + 6;
  for (let f = 0; f < FILE; f++) { const b = new THREE.Mesh(new THREE.BoxGeometry(LT, .55 * (f + 1) + .6, 1.15), cem); b.position.set(2, (.55 * (f + 1) + .6) / 2, z0 + f * 1.15); b.receiveShadow = true; scena.add(b); const pa = new THREE.Mesh(new THREE.BoxGeometry(LT, .55, .08), f % 2 ? verde : new THREE.MeshLambertMaterial({ color: '#ece4d3' })); pa.position.set(2, .55 * (f + 1) + .6 + .27, z0 + f * 1.15 - .54); scena.add(pa); }
  const tetto = new THREE.Mesh(new THREE.BoxGeometry(LT + 4, .28, 14), verde); tetto.position.set(2, 10.4, z0 + 5.5); tetto.rotation.x = -.12; tetto.castShadow = true; scena.add(tetto);
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(LT + 4, 1.3, .2), new THREE.MeshLambertMaterial({ map: (() => { const t = tela(2048, 64, (g, w, h) => { g.fillStyle = '#17432f'; g.fillRect(0, 0, w, h); g.font = '400 34px ' + FONT; g.fillStyle = '#ffd45c'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 3; i++) g.fillText('IPPODROMO DER TROMBA', 341 + i * 682, 35); }); return t; })() })); fascia.position.set(2, 9.75, z0 - 1.5); fascia.rotation.y = 0; scena.add(fascia);
  const fb = fascia.clone(); fb.rotation.y = Math.PI; scena.add(fb); fascia.visible = false;
  for (let i = 0; i < 8; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, 10.4, 8), bianco); c.position.set(-33 + i * 10, 5.2, z0 + 10.6); scena.add(c); }
  const muro = new THREE.Mesh(new THREE.BoxGeometry(LT, 11, .4), new THREE.MeshLambertMaterial({ color: '#b98f6a' })); muro.position.set(2, 5.5, z0 + 11.2); scena.add(muro);
  const uT = { value: 0 }, uE = { value: .12 }, gente = [];
  for (let f = 0; f < FILE; f++) for (let k = 0; k < 118; k++) if (r() < .85) gente.push([2 - LT / 2 + .6 + k * .62 + (r() - .5) * .25, .55 * (f + 1) + .6, z0 + f * 1.15 - .1 + r() * .3]);
  for (let k = 0; k < 90; k++) gente.push([-34 + r() * 72, 0, R + LARGA / 2 + 1.3 + r() * 2.6]);
  const salta = m => { m.onBeforeCompile = s => { s.uniforms.uT = uT; s.uniforms.uE = uE; s.vertexShader = 'uniform float uT;uniform float uE;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float fz=fract(sin(instanceMatrix[3].x*12.98+instanceMatrix[3].z*78.2)*437.5);\n transformed.y+=abs(sin(uT*(5.+fz*4.)+fz*30.))*uE*(.15+.5*fz);\n transformed.x+=sin(uT*2.+fz*40.)*.03;'); }; return m; };
  const veste = new THREE.InstancedMesh(new THREE.CylinderGeometry(.17, .2, .86, 7), salta(new THREE.MeshLambertMaterial()), gente.length), teste = new THREE.InstancedMesh(new THREE.SphereGeometry(.125, 8, 6), salta(new THREE.MeshLambertMaterial()), gente.length), bracc = new THREE.InstancedMesh(new THREE.BoxGeometry(.56, .075, .075), salta(new THREE.MeshLambertMaterial()), gente.length);
  const abiti = ['#a8483f', '#3f6288', '#e4ddd0', '#c9a24f', '#4d7a5c', '#5e4f70', '#2c3036', '#b87447', '#9db4c0', '#8a5f6d', '#d9cdb8', '#6e7a80'].map(c => new THREE.Color(c)), pelli = ['#f0c6a2', '#dba67c', '#a9744d', '#6e4630', '#f5d3b5'].map(c => new THREE.Color(c));
  gente.forEach((p, i) => { const al = .92 + r() * .16, ab = abiti[Math.floor(r() * abiti.length)]; M.makeScale(1, al, 1); M.setPosition(p[0], p[1] + .72 * al, p[2]); veste.setMatrixAt(i, M); veste.setColorAt(i, ab); M.makeTranslation(p[0], p[1] + 1.27 * al, p[2]); teste.setMatrixAt(i, M); teste.setColorAt(i, pelli[Math.floor(r() * pelli.length)]); M.makeRotationZ((r() - .5) * .8); M.setPosition(p[0], p[1] + (.98 + (r() < .22 ? .5 : 0)) * al, p[2] - .12); bracc.setMatrixAt(i, M); bracc.setColorAt(i, ab); });
  [veste, teste, bracc].forEach(m => { m.frustumCulled = false; scena.add(m); });

  // bandiere sul tetto
  const band = []; ['#e4b33c', '#c2361f', '#f7f3ea', '#1f5b3f'].forEach((c, j) => { for (let i = 0; i < 3; i++) { const x = -32 + (i * 4 + j) * 6.2, p = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 4, 5), bianco); p.position.set(x, 12.2, z0); scena.add(p); const g = new THREE.PlaneGeometry(2.2, 1.2, 8, 1), f = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide })); f.position.set(x + 1.1, 13.5, z0); scena.add(f); band.push(f); } });

  // pini romani, cipressi, acquedotto e palazzi in fondo
  const tronco = new THREE.MeshLambertMaterial({ color: '#6d4a33' }), chioma = new THREE.MeshLambertMaterial({ color: '#8fae78', flatShading: true }), pini = [];
  for (let i = 0; i < 46; i++) { const a = r() * TAU, d = 62 + r() * 60, x = Math.cos(a) * d * 1.25, z = Math.sin(a) * d; if (z > R + 4 && Math.abs(x) < 52 && z < 60) continue; pini.push([x, z, 7 + r() * 5]); }
  for (let i = 0; i < 9; i++) pini.push([-44 + i * 11 + r() * 5, -R - 16 - r() * 9, 7 + r() * 4]);
  for (let i = 0; i < 5; i++) pini.push([-16 + i * 9 + r() * 3, (r() - .5) * 13, 5 + r() * 2.4]);
  const it = new THREE.InstancedMesh(new THREE.CylinderGeometry(.16, .3, 1, 6), tronco, pini.length), ic = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), chioma, pini.length * 4), v = new THREE.Vector3(), qq = new THREE.Quaternion(), sc = new THREE.Vector3(), cc = new THREE.Color();
  pini.forEach((p, i) => { M.compose(v.set(p[0], p[2] / 2, p[1]), qq.identity(), sc.set(1, p[2], 1)); it.setMatrixAt(i, M); for (let k = 0; k < 4; k++) { const a = k * 2.1 + i, d = k ? p[2] * .2 : 0; qq.setFromAxisAngle(v.set(0, 1, 0), a); M.compose(v.set(p[0] + Math.cos(a) * d, p[2] + (k ? -.1 : .5), p[1] + Math.sin(a) * d), qq, sc.set(p[2] * .27, p[2] * .115, p[2] * .27)); ic.setMatrixAt(i * 4 + k, M); ic.setColorAt(i * 4 + k, cc.setHSL(.25 + r() * .05, .4 + r() * .15, .55 + r() * .2)); } });
  it.castShadow = ic.castShadow = true; scena.add(it, ic);
  const arco = new THREE.Shape(); arco.moveTo(0, 0); arco.lineTo(1.5, 0); arco.lineTo(1.5, 8); arco.absarc(4.25, 8, 2.75, Math.PI, 0, true); arco.lineTo(7, 0); arco.lineTo(8.5, 0); arco.lineTo(8.5, 14); arco.lineTo(0, 14); arco.closePath();
  const ag = new THREE.ExtrudeGeometry(arco, { depth: 2.6, bevelEnabled: false, curveSegments: 8 }), im = new THREE.InstancedMesh(ag, new THREE.MeshLambertMaterial({ map: (() => { const t = tela(256, 256, (g, w, h) => { g.fillStyle = '#94683f'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { const q = 170 + r() * 50; g.fillStyle = `rgb(${q | 0},${q * .7 | 0},${q * .47 | 0})`; g.fillRect(x * 58 + (y % 2) * 28 + 2, y * 32 + 2, 54, 28); } for (let i = 0; i < 2200; i++) { g.fillStyle = r() < .55 ? 'rgba(60,34,16,.16)' : 'rgba(255,230,190,.13)'; g.fillRect(r() * w, r() * h, 1 + r() * 4, 1 + r() * 4); } }, true); t.repeat.set(.17, .17); return t; })() }), 26); let na = 0;
  for (let i = 0; i < 28; i++) { if (i === 17 || i === 6) continue; M.makeScale(1, i === 16 || i === 7 ? .62 : 1, 1); M.setPosition(-120 + i * 8.5, 0, -88 - i * .5); im.setMatrixAt(na++, M); } im.count = na; scena.add(im);
  const fin = tela(128, 256, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 256); for (let y = 0; y < 8; y++) for (let x = 0; x < 5; x++) { g.fillStyle = r() < .3 ? '#ffdf9a' : '#6b5a50'; g.fillRect(10 + x * 23, 14 + y * 30, 13, 18); } });
  for (let i = 0; i < 26; i++) { const h = 12 + r() * 16, b = new THREE.Mesh(new THREE.BoxGeometry(12 + r() * 12, h, 10), new THREE.MeshLambertMaterial({ map: fin, color: ['#c98f68', '#d9b48a', '#b97b5a', '#c9a98a'][i % 4] })), a = i / 26 * TAU; b.position.set(Math.cos(a) * 215, h / 2, Math.sin(a) * 185); b.rotation.y = -a + Math.PI / 2; scena.add(b); }

  // traguardo
  const scacchi = tela(256, 64, (g) => { for (let x = 0; x < 16; x++) for (let y = 0; y < 4; y++) { g.fillStyle = (x + y) % 2 ? '#111' : '#fff'; g.fillRect(x * 16, y * 16, 16, 16); } });
  const lin = new THREE.Mesh(new THREE.PlaneGeometry(LARGA, 1.1), new THREE.MeshLambertMaterial({ map: scacchi })); lin.rotation.set(-Math.PI / 2, 0, Math.PI / 2); lin.position.set(X_ARRIVO + .55, .012, R); lin.receiveShadow = true; scena.add(lin);
  [R - LARGA / 2 - .5, R + LARGA / 2 + .5].forEach(z => { const p = new THREE.Mesh(new THREE.CylinderGeometry(z < R ? .04 : .11, z < R ? .04 : .13, 5.4, 10), new THREE.MeshLambertMaterial({ color: '#c2361f' })); p.position.set(X_ARRIVO, 2.7, z); p.castShadow = true; scena.add(p); const s = new THREE.Mesh(new THREE.SphereGeometry(.24, 12, 10), new THREE.MeshStandardMaterial({ color: '#e4b33c', metalness: .6, roughness: .3 })); s.position.set(X_ARRIVO, 5.5, z); scena.add(s); });
  const str = tela(1024, 160, (g, w, h) => { g.fillStyle = '#c2361f'; g.fillRect(0, 0, w, h); for (let x = 0; x < 32; x++) for (let y = 0; y < 2; y++) { g.fillStyle = (x + y) % 2 ? '#111' : '#fff'; g.fillRect(x * 32, y * 16, 32, 16); g.fillRect(x * 32, h - 32 + y * 16, 32, 16); } g.fillStyle = '#fff'; g.font = '400 84px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ARRIVO', w / 2, h / 2 + 5); });
  [Math.PI / 2, -Math.PI / 2].forEach(a => { const b = new THREE.Mesh(new THREE.PlaneGeometry(LARGA + 1, 1.3), new THREE.MeshLambertMaterial({ map: str })); b.position.set(X_ARRIVO, 4.6, R); b.rotation.y = a; scena.add(b); });

  // tabellone in mezzo al prato
  const tc = document.createElement('canvas'); tc.width = 768; tc.height = 320; const tt = new THREE.CanvasTexture(tc); tt.colorSpace = THREE.SRGBColorSpace;
  const tab = new THREE.Mesh(new THREE.BoxGeometry(12, 5, .5), [0, 1, 2, 3].map(() => verde).concat([new THREE.MeshBasicMaterial({ map: tt }), new THREE.MeshBasicMaterial({ map: tt })])); tab.position.set(8, 4.6, 2); tab.castShadow = true; scena.add(tab);
  [-4, 4].forEach(x => { const p = new THREE.Mesh(new THREE.BoxGeometry(.35, 2.4, .35), verde); p.position.set(8 + x, 1.1, 2); scena.add(p); });
  const tabellone = ord => { const g = tc.getContext('2d'); g.fillStyle = '#0b0d0c'; g.fillRect(0, 0, 768, 320); g.font = '400 44px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffd45c'; g.fillText('BORSA DEI PANI', 384, 52); ord.forEach((n, i) => { const x = 74 + i * 124, k = CASACCHE[n]; g.fillStyle = k.f === 'righe' ? '#f4f2ec' : k.f; g.fillRect(x - 52, 120, 104, 130); if (k.f === '#1c1c1f') { g.strokeStyle = '#ffd45c'; g.lineWidth = 3; g.strokeRect(x - 51, 121, 102, 128); } g.fillStyle = k.n; g.font = '400 92px ' + FONT; g.fillText(n + 1, x, 192); }); tt.needsUpdate = true; };
  tabellone([0, 1, 2, 3, 4, 5]);
  return { uT, uE, band, tabellone, sky };
}

function borsaPane() {
  const g = new THREE.Group(), carta = tela(256, 300, (c, w, h) => { c.fillStyle = '#c99a62'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(90,55,20,.18)'; c.fillRect(0, 0, 22, h); c.fillRect(w - 14, 0, 14, h); c.fillStyle = '#7a1f12'; c.textAlign = 'center'; c.font = '400 58px ' + FONT; c.fillText('PANE', w / 2, 150); c.font = '400 26px ' + FONT; c.fillText('GOGOBAR', w / 2, 196); });
  const b = new THREE.Mesh(new THREE.BoxGeometry(.62, .72, .4), new THREE.MeshLambertMaterial({ map: carta })); b.position.y = .36; b.castShadow = true; g.add(b);
  const crosta = tela(64, 128, (c) => { c.fillStyle = '#c67f34'; c.fillRect(0, 0, 64, 128); c.strokeStyle = '#f0cf95'; c.lineWidth = 7; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(4, 14 + i * 22); c.lineTo(58, 2 + i * 22); c.stroke(); } }), pm = new THREE.MeshStandardMaterial({ map: crosta, roughness: .7 });
  [[-.19, .06, .16, .95], [-.04, -.07, -.05, 1.1], [.12, .07, -.14, .9], [.22, -.05, -.28, 1.0]].forEach(p => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(.075, p[3] - .15, 5, 9), pm); m.position.set(p[0], .74, p[1]); m.rotation.z = p[2]; m.castShadow = true; g.add(m); });
  const ro = new THREE.Mesh(new THREE.SphereGeometry(.15, 12, 9), pm); ro.scale.y = .7; ro.position.set(.02, .8, .1); g.add(ro);
  g.scale.setScalar(1.25); return g;
}

function gabbie() {
  const g = new THREE.Group(), v = new THREE.MeshLambertMaterial({ color: '#1f5b3f' }), fl = [], ferro = new THREE.MeshStandardMaterial({ color: '#d9d5ca', metalness: .5, roughness: .4 });
  const B = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m || v); b.position.set(x, y, z); b.castShadow = true; g.add(b); return b; };
  const L = 6 * 1.08; B(2.4, .12, L + .2, 0, 1.72, 0); 
  for (let i = 0; i <= 6; i++) B(2.4, 1.7, .07, 0, .87, -L / 2 + i * 1.08);
  for (let i = 0; i < 6; i++) { const z = (i - 2.5) * 1.08, k = CASACCHE[i], p = new THREE.Mesh(new THREE.PlaneGeometry(.8, .5), new THREE.MeshLambertMaterial({ map: tela(128, 80, c => { c.fillStyle = k.f === 'righe' ? '#f4f2ec' : k.f; c.fillRect(0, 0, 128, 80); c.fillStyle = k.n; c.font = '400 64px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(i + 1, 64, 44); }) })); p.position.set(1.235, 1.98, z); p.rotation.y = Math.PI / 2; g.add(p);
    const pv = new THREE.Group(); pv.position.set(1.2, 1.66, z); for (let b = 0; b < 6; b++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, 1.55, 5), ferro); s.position.set(0, -.78, -.42 + b * .168); pv.add(s); } [-.05, -1.5].forEach(y => { const s = new THREE.Mesh(new THREE.BoxGeometry(.05, .05, .96), ferro); s.position.y = y; pv.add(s); }); g.add(pv); fl.push(pv); }
  B(.1, .6, L + .1, 1.18, 1.98, 0); g.userData.fl = fl; return g;
}

/* oggetti degli imprevisti: uno per tipo, si riusano */
function oggetti(scena) {
  const mat = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .55 }, o)), O = {};
  const pezzo = (g, geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = true; g.add(o); return o; };
  const tubo = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 14, r, 8);
  { // buccia di banana, spalancata per terra
    const g = O.banana = new THREE.Group(), gi = mat('#ffd21f', { side: THREE.DoubleSide }), den = mat('#fff3b8');
    for (let i = 0; i < 4; i++) { const p = new THREE.Group(), l = pezzo(p, tubo([[0, .2, 0], [.09, .2, 0], [.2, .1, 0], [.33, .02, 0], [.42, .05, 0]], .05), gi); l.scale.z = 1.5; const d = pezzo(p, tubo([[.02, .16, 0], [.1, .16, 0], [.2, .065, 0]], .035), den); d.scale.z = 1.2; p.rotation.y = i * TAU / 4 + .4; g.add(p); }
    pezzo(g, new THREE.CylinderGeometry(.028, .06, .16, 7), gi, 0, .29, 0); pezzo(g, new THREE.CylinderGeometry(.03, .03, .03, 7), mat('#4a3313'), 0, .38, 0);
  }
  { // filone
    const g = O.filone = new THREE.Group(), cr = tela(64, 256, c => { c.fillStyle = '#c67f34'; c.fillRect(0, 0, 64, 256); c.strokeStyle = '#f3d6a0'; c.lineWidth = 9; for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(4, 26 + i * 32); c.lineTo(60, 8 + i * 32); c.stroke(); } });
    const f = pezzo(g, new THREE.CapsuleGeometry(.075, .62, 6, 10), mat('#fff', { map: cr, roughness: .7 })); f.rotation.x = Math.PI / 2;
  }
  O.pallina = new THREE.Group(); pezzo(O.pallina, new THREE.SphereGeometry(.1, 16, 12), mat('#d6f02a', { roughness: .8 })); { const a = pezzo(O.pallina, new THREE.TorusGeometry(.098, .007, 6, 24), mat('#fff')); a.rotation.x = .7; }
  { // peperoncino
    const g = O.peperoncino = new THREE.Group(); [[-.2, .07, .062], [-.05, .02, .07], [.09, .02, .055], [.2, .07, .036], [.28, .15, .014]].reduce((a, b) => { const n = Math.hypot(b[0] - a[0], b[1] - a[1]), m = pezzo(g, new THREE.CylinderGeometry(b[2], a[2], n * 1.08, 10), mat('#e3170c', { roughness: .22 }), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0); m.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2; return b; });
    pezzo(g, new THREE.SphereGeometry(.066, 10, 8), mat('#2f8a2c'), -.215, .075, 0); pezzo(g, tubo([[-.23, .08, 0], [-.3, .13, 0], [-.33, .2, 0]], .018), mat('#2f8a2c'));
  }
  { // calabrone
    const g = O.calabrone = new THREE.Group(), gi = mat('#ffc61a'), ne = mat('#17130f'), al = new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .6, side: THREE.DoubleSide, depthWrite: false });
    [[-.17, .05, ne], [-.11, .085, gi], [-.045, .1, ne], [.02, .1, gi], [.08, .085, ne], [.16, .075, gi]].forEach(p => { const m = pezzo(g, new THREE.SphereGeometry(p[1], 12, 9), p[2], p[0], 0, 0); m.scale.x = .75; });
    const pu = pezzo(g, new THREE.ConeGeometry(.018, .11, 6), ne, -.25, 0, 0); pu.rotation.z = Math.PI / 2; [-1, 1].forEach(z => pezzo(g, new THREE.SphereGeometry(.03, 8, 6), ne, .2, .025, z * .045));
    g.userData.ali = [-1, 1].map(z => { const p = new THREE.Group(), m = new THREE.Mesh(new THREE.CircleGeometry(.13, 12), al); m.scale.x = .55; m.rotation.x = Math.PI / 2; m.position.z = z * .13; p.position.y = .08; p.add(m); g.add(p); return p; });
  }
  { // skateboard
    const g = O.skate = new THREE.Group(), ta = mat('#c2361f'), ru = mat('#f6f1dc'), as = mat('#9aa0a6', { metalness: .6 });
    pezzo(g, new THREE.BoxGeometry(1.25, .035, .34), ta, 0, .17, 0); [-1, 1].forEach(k => { const c = pezzo(g, new THREE.BoxGeometry(.26, .035, .34), ta, k * .73, .205, 0); c.rotation.z = k * .32; pezzo(g, new THREE.BoxGeometry(.1, .05, .26), as, k * .45, .125, 0); [-1, 1].forEach(z => { const r = pezzo(g, new THREE.CylinderGeometry(.075, .075, .07, 14), ru, k * .45, .075, z * .15); r.rotation.x = Math.PI / 2; }); });
  }
  Object.values(O).forEach(o => { o.visible = false; scena.add(o); });
  return O;
}

/* ════ la scena ════ */
export function crea(canvas, su) {
  const r = seme(20261231), scena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 2, .1, 600);
  const ren = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.12; ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
  const post = Finale.crea(ren), prima = new THREE.Vector3(), adesso = new THREE.Vector3(); let taglio = '';
  let dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  scena.add(new THREE.HemisphereLight('#cfe3ff', '#a8855a', 1.35));
  const sole = new THREE.DirectionalLight('#ffd2a0', 3.3), DS = new THREE.Vector3(-.55, .52, -.62).normalize(); sole.castShadow = true; sole.shadow.mapSize.set(2048, 2048); const sc = sole.shadow.camera; sc.left = sc.bottom = -13; sc.right = sc.top = 13; sc.near = 1; sc.far = 90; sole.shadow.bias = -.0006; sole.shadow.normalBias = .02; scena.add(sole, sole.target);
  const amb = ambiente(scena, r), cani = Array.from({ length: 6 }, (_, i) => new Levriero(i)); cani.forEach(c => scena.add(c.g));
  const esca = borsaPane(); scena.add(esca); const carrello = new THREE.Mesh(new THREE.BoxGeometry(1, .14, .3), new THREE.MeshLambertMaterial({ color: '#333' })); scena.add(carrello);
  const gab = gabbie(); { const p = pista(S_VIA, 0); gab.position.set(p.x + .1, 0, p.z); } scena.add(gab);
  // frecce d'oro sui cani puntati
  const fg = new THREE.ConeGeometry(.13, .26, 4), fm = new THREE.MeshBasicMaterial({ color: '#ffd45c', toneMapped: false }); cani.forEach(c => { const f = new THREE.Mesh(fg, fm); f.rotation.x = Math.PI; f.visible = false; scena.add(f); c.freccia = f; });
  // podio e coriandoli
  const pod = new THREE.Group(), PX = -6, PZ = R - 11; [[0, 1.0, '#e4b33c', '1'], [-2.3, .65, '#d5d8dc', '2'], [2.3, .4, '#c0804a', '3']].forEach(p => { const m = new THREE.Mesh(new THREE.BoxGeometry(2.2, p[1], 1.5), [0, 1, 2, 3, 4, 5].map(k => k === 4 || k === 5 ? new THREE.MeshLambertMaterial({ map: tela(256, 128, c => { c.fillStyle = p[2]; c.fillRect(0, 0, 256, 128); c.fillStyle = 'rgba(0,0,0,.75)'; c.font = '400 92px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p[3], 128, 70); }) }) : new THREE.MeshLambertMaterial({ color: p[2] }))); m.position.set(p[0], p[1] / 2, 0); m.castShadow = m.receiveShadow = true; pod.add(m); }); pod.position.set(PX, 0, PZ); pod.visible = false; scena.add(pod);
  const NC = 260, cor = new THREE.InstancedMesh(new THREE.PlaneGeometry(.11, .16), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), NC), corD = Array.from({ length: NC }, () => ({ x: 0, y: -9, z: 0, v: 0, a: r() * 9, w: 2 + r() * 6 })); { const c = new THREE.Color(); corD.forEach((d, i) => cor.setColorAt(i, c.set(['#e4b33c', '#c2361f', '#fff', '#2f8f5b', '#2f6fb5'][i % 5]))); } cor.visible = false; cor.frustumCulled = false; scena.add(cor);
  // polvere
  const NP = 420, pP = new Float32Array(NP * 3).fill(-99), pD = new Float32Array(NP * 2), pK = new Float32Array(NP), pV = Array.from({ length: NP }, () => [0, 0, 0, 1, 1]); let pn = 0; const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pP, 3)); pg.setAttribute('d', new THREE.BufferAttribute(pD, 2)); pg.setAttribute('k', new THREE.BufferAttribute(pK, 1));
  const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: { value: 400 } }, vertexShader: 'attribute vec2 d;attribute float k;varying float a;varying float f;uniform float h;void main(){a=d.y;f=k;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(d.x*h/max(.4,-p.z),h*.5);}', fragmentShader: 'varying float a;varying float f;void main(){vec2 q=gl_PointCoord-.5;float r=dot(q,q)*4.;if(r>1.)discard;vec3 c=mix(vec3(.86,.70,.49),mix(vec3(1.,.10,.01),vec3(1.,.72,.12),smoothstep(.45,1.05,a*(1.15-r))),f);gl_FragColor=vec4(c,a*(1.-r)*(1.-r));\n#include <colorspace_fragment>\n}' });
  const polv = new THREE.Points(pg, pm); polv.frustumCulled = false; scena.add(polv);
  function sbuffo(x, y, z, vx, vz, g, a, fuoco) { const i = pn++ % NP; pK[i] = fuoco ? 1 : 0; pP[i * 3] = x; pP[i * 3 + 1] = y; pP[i * 3 + 2] = z; pV[i] = [vx, .5 + Math.random() * .9, vz, 1, g]; pD[i * 2 + 1] = a; pV[i][5] = a; }
  // pipì e ricordino
  const pipi = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(.022, 6, 5), new THREE.MeshBasicMaterial({ color: '#ffe26a' })); m.visible = false; scena.add(m); return m; });
  const cacca = new THREE.Group(); [[.09, .05], [.065, .13], [.04, .19]].forEach(p => { const m = new THREE.Mesh(new THREE.SphereGeometry(p[0], 9, 7), new THREE.MeshStandardMaterial({ color: '#5a3517', roughness: .5 })); m.scale.y = .7; m.position.y = p[1]; m.castShadow = true; cacca.add(m); }); cacca.visible = false; scena.add(cacca);

  const ogg = oggetti(scena), via = () => Object.values(ogg).forEach(o => { o.visible = false; scena.add(o); });
  // mette l'oggetto in pista a s metri dal via
  function posa(o, s, lat, y, giro) { if (o.parent !== scena) scena.add(o); pista(S_VIA + s, lat, q2); o.visible = true; o.scale.setScalar(1); o.position.set(q2.x, y, q2.z); o.rotation.set(0, q2.a + (giro || 0), 0); }
  function inBocca(o, m) { if (o.parent !== m.g) m.g.add(o); o.visible = true; o.position.set(m.muso[0], m.muso[1], 0); o.rotation.set(0, 0, 0); o.scale.setScalar(.72); }

  let modo = 'sfilata', lista = [], gara = null, tG = 0, clock = 0, acceso = false, raf = 0, ultimo = 0, foto = null, fuoco = null, fuocoT = 0, podOrd = [];
  const V = new THREE.Vector3(), camP = new THREE.Vector3(0, 3, 12), camL = new THREE.Vector3(), camS = { p: new THREE.Vector3(), l: new THREE.Vector3(), f: 40 }; let scatto = '', q = {}, q2 = {}, larg = 0, alt = 0;

  function inq(id, px, py, pz, lx, ly, lz, fov, dt, molla) {   // inquadratura: taglio secco se cambia id, altrimenti segue morbida
    const asp = larg / alt; if (asp < 1.3) fov = Math.min(74, 2 * Math.atan(Math.tan(fov * gr / 2) * 1.3 / asp) / gr);   // schermo stretto: si allarga per tenere dentro il gruppo
    if (id !== scatto) { scatto = id; camS.p.set(px, py, pz); camS.l.set(lx, ly, lz); camS.f = fov; }
    else { const k = 1 - Math.exp(-dt * (molla || 9)); camS.p.lerp(V.set(px, py, pz), k); camS.l.lerp(V.set(lx, ly, lz), k); camS.f += (fov - camS.f) * k; }
  }
  function applicaCam(mano) {
    camP.copy(camS.p); camL.copy(camS.l); const n = mano || 0; camP.x += Math.sin(clock * 7.3) * n; camP.y += Math.sin(clock * 9.1 + 1) * n; camL.y += Math.sin(clock * 11.7) * n * .8; camL.x += Math.sin(clock * 8.3 + 2) * n * .8;
    cam.position.copy(camP); cam.lookAt(camL); if (cam.fov !== camS.f) { cam.fov = camS.f; cam.updateProjectionMatrix(); }
  }
  function luce(x, z) { sole.target.position.set(x, 0, z); sole.position.set(x, 0, z).addScaledVector(DS, 45); }

  /* sfilata: i sei fermi davanti alla tribuna, la camera li passa in rassegna */
  const SX = i => -7.5 + i * 2.5, SZ = R - .4;
  function sfilata(dt) {
    cani.forEach((c, i) => { c.g.visible = true; c.g.position.set(SX(i), 0, SZ); c.g.rotation.set(0, .12, 0); const gu = Math.sin(clock * .5 + i * 2.1), su = i === fuoco ? 1 : 0; c.posa({ fase: 0, foga: 0, t: clock + i * 3, testaGiro: su ? 1.0 : (gu > .3 ? .9 : gu < -.6 ? -.5 : 0) * liscio(0, .3, Math.abs(gu)), giu: !su && Math.sin(clock * .37 + i * 1.7) > .82 ? liscio(.82, .97, Math.sin(clock * .37 + i * 1.7)) : 0, scod: .4 + .6 * su }); });
    esca.visible = carrello.visible = false; gab.visible = false; pod.visible = false; luce(0, R);
    if (fuoco != null) { fuocoT += dt; const x = SX(fuoco); inq('zoom', x + .95, 1.3, SZ - 2.75, x + .3, 1.0, SZ, 31, dt, 6); }
    else { const p = (clock * .085) % 2, k = p < 1 ? p : 2 - p, x = mix(-7.5, 5, liscio(0, 1, k)); inq('carrello', x - 1.1, 1.35, SZ - 5.2, x + .3, .85, SZ, 42, dt, 5); }
    applicaCam(.004);
  }

  /* gara */
  function corsa(dt) {
    let lento = 1; const G = gara;
    const vs = posizioneCane(G.c[G.ord[0]], tG), man = LUNGA - vs;
    if (tG > 0 && !G.arrivato && G.foto && man < 7) lento = mix(.13, 1, liscio(.8, 7, man));
    else if (G.arrivato && G.foto) lento = tG < G.tArr + .25 ? .13 : 1;
    else if (!G.arrivato && man < 4 && tG > 1) lento = .5;
    else if (G.arrivato && tG < G.tArr + .5) lento = .5;
    const bot = G.c.find(c => c.ev && (c.ev.tipo === 'ruzzola' || c.ev.tipo === 'banana') && tG > c.ev.t && tG < c.ev.t + .45); if (bot) lento = Math.min(lento, .5);
    if (G.fermo > 0) { G.fermo -= dt; lento = 0; }
    dt *= lento; clock += dt; tG += dt;
    const pos = G.c.map(c => posizioneCane(c, tG));
    // gabbie, esca
    const ap = liscio(-.05, .16, tG); gab.visible = tG < 6; gab.userData.fl.forEach(f => { f.rotation.z = ap * 1.75; });
    const testa = Math.max(...pos); let se = tG < 0 ? mix(-34, 9, liscio(-2.2, 0, tG)) + tG * 0 : 9 + comune(tG) - 1.2 * liscio(0, 3, tG) + (tG > T0 ? (tG - T0) * 9 : 0);
    if (tG > 1) se = Math.max(se, testa + 6);   // nessuno prende il pane, neanche col fuoco dietro
    pista(S_VIA + se, -LARGA / 2 - .05, q); esca.visible = carrello.visible = true; const os = Math.sin(clock * 17) * .05; esca.position.set(q.x, .42 + Math.abs(os), q.z); esca.rotation.set(0, q.a, -.16 + os); carrello.position.set(q.x, .3, q.z); carrello.rotation.y = q.a;
    // corsie: si parte larghi, poi tutti cercano lo steccato senza salirsi addosso
    const chi = [0, 1, 2, 3, 4, 5].sort((a, b) => pos[b] - pos[a]);
    chi.forEach((i, k) => { const c = G.c[i]; if (c.scena && tG >= c.scena.t) return;
      if (c.ev && tG > c.ev.t - 1.4 && tG < c.ev.t + 1.7) { if (c.ev.lat == null) c.ev.lat = G.lat[i]; if (c.ev.tipo === 'pallina') G.lat[i] = mix(c.ev.lat, LARGA / 2 - .7, liscio(.1, .95, tG - c.ev.t)); return; }
      let l = mix((i - 2.5) * 1.08, -LARGA / 2 + 1.0 + (c.fase % 1) * .5, liscio(1.0, 3.6, tG)); if (tG > T0 * .84) l = mix(l, (i - 2.5) * 1.0, liscio(T0 * .84, T0 * .95, tG)); for (let j = 0; j < k; j++) { const o = chi[j]; if (pos[o] - pos[i] < (G.vel[o] < 9 && tG > 2 ? 14 : 2.5) && Math.abs(G.lat[o] - l) < .82) l = G.lat[o] + (tG > T0 * .84 ? Math.sign(l - G.lat[o] || 1) : 1) * .82; } l = lim(l, -LARGA / 2 + .55, LARGA / 2 - .5); G.lat[i] += lim(l - G.lat[i], -2.6 * dt, 2.6 * dt); });
    cani.forEach((m, i) => {
      const c = G.c[i], v = dt > 0 ? (pos[i] - G.pre[i]) / dt : G.vel[i]; if (dt > 0) { G.vel[i] = v; G.pre[i] = pos[i]; }
      let foga = liscio(.4, 7, v), sc = null; m.fase += (dt * v) / mix(1.6, 5.1, foga);
      pista(S_VIA + pos[i], G.lat[i], q); let x = q.x, z = q.z, a = q.a, y = 0, rz = 0, rx = 0, posaC = '', kp = 0, scod = .3 + (1 - foga) * .7;
      const curva = (q.a % Math.PI) > .001 ? 1 : 0; c.piega = mix(c.piega || 0, curva * .16 * foga, 1 - Math.exp(-dt * 5)); rx = -c.piega;
      if (c.scena && tG > c.scena.t) { const d = tG - c.scena.t; sc = c.scena.tipo;
        if (sc === 'fuga') { const g = liscio(.5, 1.5, d), via = Math.max(0, d - 1.1); foga = Math.max(foga * (1 - g), liscio(1.2, 2, d)); const u = q.a - Math.PI * .5 * g; a = u; const sv = 13 * (via - .5 * (1 - Math.exp(-via / .5))); x += Math.cos(u) * sv; z -= Math.sin(u) * sv; m.fase += dt * 13 / 5 * liscio(1.2, 2, d); const dl = sv - (LARGA / 2 - G.lat[i]); y = 1.25 * Math.max(0, 1 - Math.pow((dl - .4) / 2.4, 2)); }
        else if (sc === 'ruzzola') { const g = lim(d / .95, 0, 1); rz = -TAU * (1 - (1 - g) * (1 - g)); y = Math.sin(g * Math.PI) * .75; posaC = 'dorme'; kp = liscio(.1, .5, d) * (1 - liscio(2.2, 2.9, d)); if (d < .9 && Math.random() < .7) sbuffo(x, .2, z, (Math.random() - .5) * 4, (Math.random() - .5) * 4, .7, .5); }
        else { posaC = sc; kp = liscio(1.5, 2.1, d); if (sc !== 'dorme') a = q.a + .0; if (sc === 'cacca' && d > 2.7) { cacca.visible = true; cacca.position.set(x - Math.cos(a) * .72, 0, z + Math.sin(a) * .72); } } }
      let giu = tG < 0 ? .12 : 0, testa = null; const E = c.ev, d = E ? tG - E.t : -9;
      if (E && d > -1.4) { const T = E.tipo, o = ogg[T], qui = posizioneCane(c, E.t), k = lim(d / .8, 0, 1);
        if (T === 'ruzzola' && d > 0) { rz = -TAU * (1 - (1 - k) * (1 - k)); y = Math.sin(k * Math.PI) * .55; posaC = 'dorme'; kp = liscio(.1, .4, d) * (1 - liscio(1.15, 1.6, d)); if (d < .9 && dt > 0 && Math.random() < .7) sbuffo(x, .2, z, (Math.random() - .5) * 4, (Math.random() - .5) * 4, .7, .5); testa = .7 * Math.sin(d * 26) * gobba(d, 1.1, 1.4, 2); }
        if (T === 'banana') { if (d < 0) posa(o, qui + .3, E.lat, 0); else { const u = 1 - Math.pow(1 - lim(d / 1.25, 0, 1), 2), v = Math.min(d, 1.3); a += TAU * 2 * u; y = Math.sin(lim(d / .5, 0, 1) * Math.PI) * .35; posaC = 'dorme'; kp = liscio(0, .2, d) * (1 - liscio(1.2, 1.7, d)); testa = .8 * Math.sin(d * 9) * gobba(d, 1.2, 1.6, 2.3); posa(o, qui - 2.4 * v, E.lat + .5 * v, Math.max(0, 4.6 * v - 4.9 * v * v)); o.rotation.z = v < .94 ? v * 11 : 0; if (d < 1 && dt > 0 && Math.random() < .5) sbuffo(x, .1, z, (Math.random() - .5) * 3, (Math.random() - .5) * 3, .6, .4); } }
        if (T === 'filone') { const f = lim((d + 1.3) / 1.05, 0, 1); if (d < 1.25) { posa(o, qui + .98 - (1 - f) * 2, mix(9.5, E.lat, f), .08 + 3.4 * (1 - f) + Math.sin(f * Math.PI) * 2.2); if (f < 1) o.rotation.z = f * 14; else if (d > .2) o.position.y += Math.abs(Math.sin(d * 13)) * .05; } giu = liscio(-.15, .2, d) * (1 - liscio(1.15, 1.5, d)); if (d > .2 && d < 1.2) giu -= Math.abs(Math.sin(d * 13)) * .12; scod = 1.2; }
        if (T === 'pallina') { const u = lim((d + .35) / 1.25, 0, 1), sp = posizioneCane(c, E.t + .95) + .9; if (d < 1.05) { if (d > -.35) { posa(o, mix(qui + 1.2, sp, u), mix(-LARGA / 2 + .3, LARGA / 2 - .35, u), .1 + Math.abs(Math.sin(u * 8.5)) * .75 * (1 - u)); o.rotation.x = d * 15; } } const g = liscio(.1, .4, d) * (1 - liscio(1.05, 1.6, d)); a -= 1.25 * g; foga = Math.max(foga, .85 * g); m.fase += dt * 2 * g; giu = .8 * gobba(d, .8, 1.02, 1.3); scod = 1; }
        if (T === 'peperoncino') { if (d < -.03) { posa(o, qui + .95, E.lat, .95 + Math.sin(clock * 5) * .06, clock * 2.5); o.scale.setScalar(1.25); } else { o.visible = false; const f = liscio(.12, .4, d) * (1 - liscio(2, 2.6, d)); if (dt > 0 && f > 0) for (let n = 0; n < 8; n++) if (Math.random() < f) { const w = Math.random() * .035 * v, l = -.72 - Math.random() * .25; sbuffo(x + Math.cos(a) * (l - w), .82 + Math.random() * .16, z - Math.sin(a) * (l - w), Math.cos(a) * v * .45, -Math.sin(a) * v * .45, .42 + Math.random() * .34, .95, true); } } }
        if (T === 'calabrone') { const via2 = Math.max(0, d - 2.3), arr = 1 - liscio(-1.4, -.1, d), p = 1 - liscio(-.1, .15, d) + .35 + .3 * Math.abs(Math.sin(d * 9)); posa(o, pos[i] - .95 - p * .5 - arr * 5, G.lat[i] + Math.sin(clock * 12) * .16 + arr * 3, 1.0 + Math.sin(clock * 17) * .1 + arr * 2 + via2 * 4); o.scale.setScalar(1.7); o.userData.ali.forEach((w, n) => { w.rotation.x = (n ? 1 : -1) * Math.sin(clock * 95) * .9; }); if (d > 3.4) o.visible = false; if (d > 0 && d < 2.2) { y = Math.abs(Math.sin(d * 9)) * .12; testa = .5 * gobba(d, 0, .2, .7); } }
        if (T === 'skate') { const su2 = gobba(d, -.02, .12, 2.35); if (d < 0) { posa(o, qui, E.lat, 0); if (d > -.3) y = Math.sin((d + .3) / .3 * Math.PI) * .5; } else if (d < 2.2) { posa(o, pos[i], G.lat[i], 0); o.rotation.z = .02 * Math.sin(clock * 30); y = .19 * 1.35 * liscio(-.02, .1, d); foga *= 1 - liscio(-.05, .12, d); testa = .75 * gobba(d, .5, .8, 1.7); scod = .9; } else { if (E.molla == null) E.molla = pos[i]; posa(o, E.molla + 9 * (1 - Math.exp(-(d - 2.2) * 1.4)), G.lat[i] * 0 + mix(E.lat, LARGA / 2 - .3, liscio(2.2, 4, d)), 0); y = Math.sin(lim((d - 2.2) / .35, 0, 1) * Math.PI) * .4; if (d > 6) o.visible = false; } o.scale.setScalar(1.35); rx *= 1 - .6 * su2; }
      }
      m.g.visible = !(sc === 'fuga' && tG - c.scena.t > 6); m.g.position.set(x, y, z); m.g.rotation.set(0, a, 0); m.g.rotateX(rx); if (rz) { m.g.translateY(.55); m.g.rotateZ(rz); m.g.translateY(-.55); }
      const at = tG < 0 ? Math.sin(clock * 24 + i * 2) * .012 : 0; m.g.position.x += at;
      m.posa({ fase: m.fase, foga, t: clock + i, testaGiro: testa != null ? testa : posaC ? Math.sin(clock * 1.3) * .6 : foga < .3 ? Math.sin(clock * 1.9 + i) * .5 : 0, giu, scod, posa: posaC, kp });
      if (E && (E.tipo === 'filone' && d >= 1.25 || E.tipo === 'pallina' && d >= 1.05)) inBocca(ogg[E.tipo], m);
      if (sc === 'piscia') pipi.forEach((p, k) => { const u = ((clock * 1.9 + k / pipi.length) % 1); p.visible = kp > .9 && tG - c.scena.t < 7; V.set(-.36 - .06 * u, .60 - .62 * u * u, -.12 - .42 * u).applyMatrix4(m.g.matrixWorld); p.position.copy(V); });
      // polvere dalle zampe a terra
      if (foga > .5 && !sc && dt > 0) { ['pD', 'pS', 'aD'].forEach(n => { const z0 = m.zampe[n]; if (z0[1] < .03 && Math.random() < dt * 34) { V.set(z0[0], .05, 0).applyMatrix4(m.g.matrixWorld); sbuffo(V.x, .07, V.z, -Math.cos(a) * v * .16 + (Math.random() - .5) * 1.3, Math.sin(a) * v * .16 + (Math.random() - .5) * 1.3, .26 + Math.random() * .3, .30); } }); }
      m.freccia.visible = !!G.puntati[i] && m.g.visible; m.freccia.position.set(x, y + 1.95 + Math.sin(clock * 5) * .06, z); m.freccia.rotation.y = clock * 3;
    });
    // classifica
    const vivi = chi.slice().sort((a, b) => (tG >= T0 ? G.ord.indexOf(a) - G.ord.indexOf(b) : pos[b] - pos[a]));
    if (G.agg <= 0) { G.agg = .22; amb.tabellone(vivi); if (su.classifica) su.classifica(vivi, lim(pos[vivi[0]] / LUNGA, 0, 1), tG); } G.agg -= Math.max(dt, .004);
    regia(dt, pos, vivi, testa, man);
    const cl = G.c.reduce((k, c) => c.ev ? Math.max(k, .8 * gobba(tG - c.ev.t, 0, .4, 2.6)) : k, 0);
    amb.uE.value = mix(.15, 1, Math.max(cl, liscio(-.4, .2, tG) * (1 - liscio(2, 4, tG)), liscio(T0 * .78, T0 * .93, tG)));
    if (su.volume) su.volume(tG < 0 ? 0 : G.arrivato ? 1 - liscio(G.tArr + 1.2, G.tArr + 3, tG) : 1, lento, amb.uE.value);
    if (!G.via && tG >= 0) { G.via = true; if (su.via) su.via(); }
    if (!G.arrivato && vs >= LUNGA) { G.arrivato = true; G.tArr = tG; G.scattaFoto = G.foto; if (su.arrivo) su.arrivo(G.ord[0], G.foto); }
    if (G.arrivato && tG > G.tArr + 3.6 && !G.finito) { G.finito = true; fine(); }
  }
  function regia(dt, pos, vivi, testa, man) {
    const G = gara, m = vivi.slice(0, 4).reduce((s, i) => s + pos[i], 0) / 4, S = S_VIA + mix(m, testa, larg / alt < 1.3 ? .92 : .4)   /* schermo stretto: sempre sul primo, se no si inquadra il vuoto in mezzo */, ST = S_VIA + testa, C = Math.PI * R;
    pista(S, G.lat[vivi[1]] * .75, q); const cx = q.x, cz = q.z; luce(cx, cz); let mano = .015;
    if (tG < -1.15) { const k = liscio(-3.2, -1.15, tG); pista(S_VIA + 5.2 - k * 1.2, 2.9, q2); inq('gab', q2.x, .75, q2.z, gab.position.x + 1, .85, R - .6, 40, dt); mano = .006; }
    else if (tG < .95) { pista(S_VIA + 4.2 + Math.max(0, tG) * 9, -1.4, q2); inq('muso', q2.x, .42, q2.z, gab.position.x + 1.2 + Math.max(0, tG) * 5, .8, R + .1, 58, dt, 12); mano = .02; }
    else if (ST < A - 7) { pista(S + 1.5, -LARGA / 2 - 4.6, q2); inq('fianco1', q2.x, 2.0, q2.z, cx + .8, .78, cz, 29, dt); }
    else if (S < A + C * .62) { pista(S - 8.5, 1.2, q2); inq('dietro', q2.x, 2.5, q2.z, cx, .6, cz, 40, dt, 6); mano = .03; }
    else if (S < A + C + 9) { pista(S + 2, 13, q2); inq('gru1', q2.x, 10, q2.z, cx, .4, cz, 27, dt, 5); }
    else if (S < A * 1.62 + C) { pista(ST + 5.4, -.5, q2); inq('davanti', q2.x, .7, q2.z, cx + Math.cos(q.a) * 2, .85, cz, 44, dt, 14); mano = .03; }
    else if (S < 2 * A + C + 6) { pista(S + 1, -LARGA / 2 - 5.5, q2); inq('fianco2', q2.x, 1.85, q2.z, cx - .5, .82, cz, 30, dt); }
    else if (S < 2 * A + 1.72 * C) { pista(S + 3, -LARGA / 2 - 10, q2); inq('curva2', q2.x, 3.6, q2.z, cx, .5, cz, 27, dt, 6); }
    else if (S < GIRO + 13) { pista(S - 7, 1.6, q2); inq('dietro2', q2.x, 1.7, q2.z, cx + Math.cos(q.a) * 3, .8, cz - Math.sin(q.a) * 3, 52, dt, 7); mano = .035; }
    else if (!G.arrivato && man > (G.foto ? 6 : 8)) { pista(ST + 1.2, -LARGA / 2 - 5.2, q2); inq('finale', q2.x, 1.05, q2.z, q.x + 2, .85, R, 38, dt, 10); mano = .02; }
    else if (!G.arrivato || tG < G.tArr + (G.foto ? .3 : .9)) { inq('traguardo', X_ARRIVO + (G.foto ? 0 : 2.8), G.foto ? 1.0 : 1.6, R - LARGA / 2 - (G.foto ? 5.8 : 6.4), X_ARRIVO + (G.foto ? -.1 : -.6), .85, R, G.foto ? 30 : 42, dt); mano = .004; }
    else { const v = G.ord[0]; pista(S_VIA + pos[v], G.lat[v], q); pista(S_VIA + pos[v] + 3.4 - (tG - G.tArr) * .5, -LARGA / 2 - 2.6, q2); inq('vinc', q2.x, 1.75, q2.z, q.x + .4, .85, q.z, 32, dt, 8); luce(q.x, q.z); }
    // l'imprevisto: stacco sul cane, poi si torna al gruppo
    const im = G.c.find(c => c.ev && tG > c.ev.t - .6 && tG < c.ev.t + (BUONI[c.ev.tipo] ? 1.8 : 1.95));
    if (im) {
      const i = im.i, T = im.ev.tipo, b = BUONI[T], g = cani[i].g.position, d = tG - im.ev.t, qui = posizioneCane(im, im.ev.t), fisso = d < 0 && ogg[T] && T !== 'calabrone' && T !== 'pallina';   // prima si vede l'oggetto, poi arriva il cane
      pista(S_VIA + (fisso ? qui : pos[i]) + (b ? 2.8 : 1.6), -LARGA / 2 - (b ? 2.8 : 3), q2); let x = g.x, z = g.z; if (fisso) { pista(S_VIA + qui - 1, G.lat[i], q); x = q.x; z = q.z; }
      inq('imprevisto' + i, q2.x, 2.15, q2.z, x, .75, z, T === 'pallina' ? mix(33, 21, liscio(.3, .9, d)) : fisso ? 38 : 32, dt, 14); luce(x, z); mano = .012;
    }
    // la scenetta di chi si ferma: uno sguardo, se in quel momento non succede altro
    const f = G.c.find(c => c.scena); if (f && tG > f.scena.t + (f.scena.tipo === 'ruzzola' ? .02 : .9) && tG < f.scena.t + (f.scena.tipo === 'ruzzola' ? 1.9 : 3.3)) { const i = f.i; pista(S_VIA + pos[i], G.lat[i], q); pista(S_VIA + pos[i] + 1.8, -LARGA / 2 - 3.4, q2); const g = cani[i].g.position; q.x = g.x; q.z = g.z; inq('scena', q2.x, 1.9, q2.z, q.x, .75, q.z, f.scena.tipo === 'fuga' ? 34 : 29, dt, 9); luce(q.x, q.z); mano = .008; }
    applicaCam(mano);
  }
  function fine() { const o = gara; via(); modo = 'podio'; podOrd = o.ord; scatto = ''; cacca.visible = false; pipi.forEach(p => { p.visible = false; }); cani.forEach(c => { c.freccia.visible = false; }); corD.forEach(d => { d.x = PX + (r() - .5) * 13; d.y = 2 + r() * 8; d.z = PZ + (r() - .5) * 6; d.v = .7 + r() * .9; }); amb.tabellone(podOrd); if (o.fine) o.fine(); }
  function podioF(dt) {
    pod.visible = cor.visible = true; gab.visible = false; carrello.visible = false; luce(PX, PZ); amb.uE.value = mix(amb.uE.value, .35, dt * .4); if (su.volume) su.volume(0, 1, amb.uE.value);
    const px = [0, -2.3, 2.3], py = [1.0, .65, .4]; cani.forEach((c, i) => { const k = podOrd.indexOf(i); c.g.visible = k < 3; if (k > 2) return; c.g.position.set(PX + px[k] - .1, py[k], PZ); c.g.rotation.set(0, k === 1 ? -.15 : .15, 0); c.posa({ fase: 0, foga: 0, t: clock + i, testaGiro: k ? (k === 1 ? .25 : 2.4) : .9 + Math.sin(clock * 1.3) * .3, scod: k ? .15 : 1.2, giu: 0 }); });
    esca.visible = true; esca.position.set(PX - .1, 0, PZ - 1.55); esca.rotation.set(0, Math.PI, 0);
    const a = -Math.PI / 2 + Math.sin(clock * .22) * .5; inq('podio', PX + Math.cos(a) * 7.4, 2.1, PZ + Math.sin(a) * 7.4, PX, 1.2, PZ, 40, dt, 4); applicaCam(.004);
    const M = new THREE.Matrix4(), e = new THREE.Euler(); corD.forEach((d, i) => { d.y -= d.v * dt; if (d.y < 0) d.y = 8 + r() * 2; d.a += d.w * dt; M.makeRotationFromEuler(e.set(d.a, d.a * .6, 0)); M.setPosition(d.x + Math.sin(d.a * .4) * .3, d.y, d.z); cor.setMatrixAt(i, M); }); cor.instanceMatrix.needsUpdate = true;
  }

  let lentoN = 0;
  function passoScena(dt) {
    if (modo === 'gara') corsa(dt); else { clock += dt; if (modo === 'podio') podioF(dt); else sfilata(dt); }
    if (modo !== 'podio') cor.visible = pod.visible = false;
    amb.uT.value = clock; amb.band.forEach((f, i) => { const p = f.geometry.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin(p.getX(k) * 2.6 - clock * 6 + i) * .16 * (p.getX(k) + 1.1) / 2.2); p.needsUpdate = true; });
    const vivo = modo === 'gara' && gara.fermo > 0 ? 0 : dt * (modo === 'gara' && gara.foto && (gara.arrivato ? tG < gara.tArr + .3 : tG > T0 - .4) ? .15 : 1);
    for (let i = 0; i < NP; i++) { const v = pV[i]; if (v[3] <= 0 || pP[i * 3 + 1] < -50) continue; v[3] -= vivo * 1.25; pP[i * 3] += v[0] * vivo; pP[i * 3 + 1] += v[1] * vivo; pP[i * 3 + 2] += v[2] * vivo; v[1] -= vivo * .7; pD[i * 2] = v[4] * (1 + (1 - v[3]) * 2.6); pD[i * 2 + 1] = Math.max(0, v[3]) * (v[5] || .4); if (v[3] <= 0) pP[i * 3 + 1] = -99; }
    pg.attributes.position.needsUpdate = pg.attributes.d.needsUpdate = pg.attributes.k.needsUpdate = true;
    // scia dello sfondo: quanto si è spostato sullo schermo un punto lontano dietro al soggetto
    cam.updateMatrixWorld(); const fu = camP.distanceTo(camL), lon = V.copy(camL).sub(camP).normalize().multiplyScalar(fu + 28).add(camP); let mx = 0, my = 0;
    if (taglio === scatto && dt > 0) { adesso.copy(prima).project(cam); mx = lim(adesso.x * .5 / (dt * 60) * 2.4, -.06, .06); my = lim(adesso.y * .5 / (dt * 60) * 2.4, -.02, .02); } prima.copy(lon); taglio = scatto;
    post.disegna(scena, cam, fu, mx, my, clock);
    if (modo === 'gara' && gara.scattaFoto) { gara.scattaFoto = false; gara.fermo = 1.9; let u = ''; try { u = canvas.toDataURL('image/jpeg', .85); } catch (e) {} if (su.foto) su.foto(u); }
  }
  function giro(ora) {
    if (!acceso) return; raf = requestAnimationFrame(giro);
    const dt = (ora - ultimo) / 1000; if (modo === 'sfilata' && dt < .028) return; ultimo = ora;
    // telefono in affanno: si abbassa la risoluzione, mai la fluidità
    if (modo === 'gara' && dt > .03 && dt < .2) { if (++lentoN > 40 && dpr > .8) { dpr = Math.max(.8, dpr * .8); lentoN = 0; misura(); } } else lentoN = Math.max(0, lentoN - 1);
    passoScena(Math.min(dt, .05));
  }
  function misura() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; larg = w; alt = h; ren.setPixelRatio(dpr); ren.setSize(w, h, false); post.misura(w * dpr, h * dpr); cam.aspect = w / h; cam.updateProjectionMatrix(); pm.uniforms.h.value = h * dpr; }
  const ro = new ResizeObserver(misura); ro.observe(canvas);

  return {
    presenta(l) { lista = l; modo = 'sfilata'; fuoco = null; scatto = ''; gara = null; l.forEach((c, i) => cani[i].manto(c.manto, c.seme, c.nome)); cani.forEach(c => { c.freccia.visible = false; }); via(); cacca.visible = false; pipi.forEach(p => { p.visible = false; }); amb.tabellone([0, 1, 2, 3, 4, 5]); amb.uE.value = .12; },
    guarda(i) { if (i !== fuoco) { fuoco = i; fuocoT = 0; } },
    /* g = { ord: [indici in ordine d'arrivo], dist: [metri di distacco per cane], foto, scena: {i, tipo, t}|null, eventi: [{i, tipo, t}] (t = secondi dal via), puntati: {i: true}, fine } */
    corri(g) {
      const c = lista.map((d, i) => ({ i, car: d.car, foga: .8 + Math.random() * .4, fase: Math.random() * 6, dist: g.dist[i], scena: g.scena && g.scena.i === i ? { tipo: g.scena.tipo, t: g.scena.t } : null }));
      (g.eventi || []).forEach(e => { const k = c[e.i]; k.ev = { tipo: e.tipo, t: e.t, lat: null }; k.tab = tabella(k); });
      gara = { c, ord: g.ord, foto: g.foto, puntati: g.puntati || {}, fine: g.fine, lat: c.map((_, i) => (i - 2.5) * 1.08), pre: c.map(() => 0), vel: c.map(() => 0), agg: 0, fermo: 0 }; tG = -3.2; modo = 'gara'; scatto = ''; if (su.gabbia) su.gabbia();
    },
    salta() { if (modo !== 'gara' || gara.finito) return; gara.finito = true; fine(); },
    attivo(si) { if (si === acceso) return; acceso = si; if (si) { ultimo = performance.now(); misura(); raf = requestAnimationFrame(giro); } else cancelAnimationFrame(raf); },
    misura, stile(n) { post.stile(n); }, STILI: Finale.STILI,
    prova: { passo(dt, n) { for (let i = 0; i < (n || 1); i++) passoScena(dt); return tG; }, vai(t) { let k = 0; while (modo === 'gara' && tG < t && k++ < 4000) corsa(1 / 60); passoScena(1 / 60); return tG; }, metri: t => gara.c.map(c => posizioneCane(c, t)), get modo() { return modo; }, info: () => ren.info.render },
  };
}
