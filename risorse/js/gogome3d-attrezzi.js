/* ════════════════════════════════════════════════════════════════
   GOGOME 3D, gli attrezzi: colori, materiali di vinile, plastilina, tubi, toppe che seguono la testa, stampe.
   Modulo ES, lo usa solo gogome3d.js.
   Misure: la testa ha raggio 1 e centro 0,0,0 (y in su, z verso chi guarda). Un punto della faccia è (az, al): angolo a destra e in alto.
════════════════════════════════════════════════════════════════ */
import * as T from '../../giochi/resident-crevil/lib/three.module.min.js';
export { T };

export const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const mix = (a, b, t) => a + (b - a) * t;
export const v3 = (x, y, z) => new T.Vector3(x, y, z);
export function mescola(a, b, q) { return '#' + new T.Color(a).lerp(new T.Color(b), q).getHexString(); }
export const scuro = (c, q = .25) => mescola(c, '#1a0c08', q);
export const chiaro = (c, q = .3) => mescola(c, '#fff6e0', q);

/* ── quello che costa si fa una volta sola: geometrie, materiali, stampe ── */
const tenuti = new Map();
export function memo(chiave, fai) {
  if (tenuti.has(chiave)) { const v = tenuti.get(chiave); tenuti.delete(chiave); tenuti.set(chiave, v); return v; }
  const v = fai(); tenuti.set(chiave, v);
  return v;
}
// da chiamare quando in scena non c'è niente di vecchio: butta le cose che non si usano da più tempo
export function pulizia(max = 420) {
  for (const [k, v] of tenuti) { if (tenuti.size <= max) break; tenuti.delete(k); if (v.map) v.map.dispose(); if (v.bumpMap) v.bumpMap.dispose(); if (v.dispose) v.dispose(); }
}

/* ── materiali: tutti con lo stesso programma (clearcoat sempre acceso, niente sheen), così la scheda video ne prepara pochi ── */
const TIPI = {
  pelle:   { roughness: .5, clearcoat: .18, clearcoatRoughness: .45 },
  vinile:  { roughness: .4, clearcoat: .4, clearcoatRoughness: .3 },
  capelli: { roughness: .5, clearcoat: .3, clearcoatRoughness: .4 },
  stoffa:  { roughness: .72, clearcoat: .06, clearcoatRoughness: .5 },
  lucido:  { roughness: .1, clearcoat: 1, clearcoatRoughness: .04 },
  opaco:   { roughness: .9, clearcoat: .001 },
  metallo: { roughness: .24, metalness: 1, clearcoat: .3 },
  luce:    { roughness: .4, clearcoat: .001, emissiveIntensity: .9 }
};
export function mat(col, tipo = 'vinile', altro) {
  const fai = () => {
    if (tipo === 'neon') return new T.MeshBasicMaterial({ color: col, toneMapped: false, ...altro });
    const o = { ...TIPI[tipo], color: col, ...altro };
    if (tipo === 'luce') o.emissive = col;
    if (altro && altro.vertexColors) o.color = '#fff';
    return new T.MeshPhysicalMaterial(o);
  };
  return altro && altro.map ? fai() : memo('mat' + col + tipo + JSON.stringify(altro || ''), fai);
}
export const ORO = '#eeb02c';
export const oro = () => mat(ORO, 'metallo');

export function metti(geo, m, dove, padre) {
  const x = new T.Mesh(geo, m); x.castShadow = x.receiveShadow = true;
  if (dove) x.position.set(dove[0], dove[1], dove[2]);
  if (padre) padre.add(x);
  return x;
}
const g = (k, f) => memo('geo' + k, f);
export const palla = () => g('palla', () => new T.SphereGeometry(1, 36, 26));
export const uovo = (r, m, dove, padre) => { const x = metti(palla(), m, dove, padre); Array.isArray(r) ? x.scale.set(...r) : x.scale.setScalar(r); return x; };
export const anello = (R, r, m, dove, padre) => metti(g('an' + (r / R).toFixed(3), () => new T.TorusGeometry(1, r / R, 16, 56)), m, dove, padre).scale.setScalar(R) && padre.children.at(-1);
export const cilindro = (r1, r2, h, m, dove, padre) => metti(g('cil' + [r1, r2, h], () => new T.CylinderGeometry(r1, r2, h, 40)), m, dove, padre);

/* ── plastilina: forme fuse tra loro e trasformate in una pelle sola (surface nets, solo vicino alla superficie) ── */
export const P = {
  uovo(c, r) { const m = Math.min(...r); return (x, y, z) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2]; const l = Math.sqrt(a * a + b * b + d * d), A = a / r[0], B = b / r[1], D = d / r[2], q = Math.sqrt(A * A + B * B + D * D); return l < 1e-4 ? -m : l * (l - 1) / q; }; },
  // salsicciotto da a a b col raggio che cambia
  cap(a, b, ra, rb) {
    const X = b[0] - a[0], Y = b[1] - a[1], Z = b[2] - a[2], L = X * X + Y * Y + Z * Z || 1e-9;
    return (x, y, z) => { x -= a[0]; y -= a[1]; z -= a[2]; let t = (x * X + y * Y + z * Z) / L; t = t < 0 ? 0 : t > 1 ? 1 : t; x -= X * t; y -= Y * t; z -= Z * t; return Math.sqrt(x * x + y * y + z * z) - ra - (rb - ra) * t; };
  },
  // una ciocca: linea morbida per i punti, raggio r(t). È una forma sola: dentro cerca il minimo
  filo(pts, r, n = 9) {
    const cu = new T.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : v3(...p))).getPoints(n);
    let cx = 0, cy = 0, cz = 0, R = 0;
    for (const q of cu) { cx += q.x / (n + 1); cy += q.y / (n + 1); cz += q.z / (n + 1); }
    for (let i = 0; i <= n; i++) R = Math.max(R, Math.hypot(cu[i].x - cx, cu[i].y - cy, cu[i].z - cz) + r(i / n));
    // i salsicciotti in fila, scritti in una tabella di numeri: è il conto più ripetuto di tutti
    const Q = new Float64Array(n * 9); for (let i = 0; i < n; i++) { const p = cu[i], q = cu[i + 1], X = q.x - p.x, Y = q.y - p.y, Z = q.z - p.z; Q.set([p.x, p.y, p.z, X, Y, Z, 1 / (X * X + Y * Y + Z * Z || 1e-9), r(i / n), r((i + 1) / n) - r(i / n)], i * 9); }
    return (x, y, z) => {
      const fx = x - cx, fy = y - cy, fz = z - cz, f = Math.sqrt(fx * fx + fy * fy + fz * fz) - R; if (f > .45) return f;
      let d = 1e9;
      for (let i = 0; i < Q.length; i += 9) {
        const a = x - Q[i], b = y - Q[i + 1], c = z - Q[i + 2], X = Q[i + 3], Y = Q[i + 4], Z = Q[i + 5]; let t = (a * X + b * Y + c * Z) * Q[i + 6]; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const u = a - X * t, v = b - Y * t, w = c - Z * t, e = Math.sqrt(u * u + v * v + w * w) - Q[i + 7] - Q[i + 8] * t; if (e < d) d = e;
      }
      return d;
    };
  }
};
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
// forme: lista di distanze; dopo(x,y,z,d) = tagli; colore(x,y,z) → T.Color
export function plastilina(forme, { k = .06, h = .038, da = [-1.7, -1.5, -1.6], a = [1.7, 2, 1.5], dopo, colore } = {}) {
  const B = 6, N = [0, 1, 2].map(i => Math.ceil((a[i] - da[i]) / h / B) * B), [nx, ny, nz] = N.map(q => q + 1), F = new Float32Array(nx * ny * nz).fill(9);
  const id = (i, j, l) => i + nx * (j + ny * l), mezza = B * h * .87, M = mezza * 1.35 + 2 * h, ds = new Float32Array(forme.length);
  for (let bz = 0; bz <= N[2]; bz += B) for (let by = 0; by <= N[1]; by += B) for (let bx = 0; bx <= N[0]; bx += B) {
    const cx = da[0] + (bx + B / 2) * h, cy = da[1] + (by + B / 2) * h, cz = da[2] + (bz + B / 2) * h;
    let d = 1e9; for (let q = 0; q < forme.length; q++) { ds[q] = forme[q](cx, cy, cz); d = Math.min(d, ds[q]); }
    let pieno = 0;
    if (d - k > M) continue;
    if (d < -M && !dopo) pieno = 1;
    const vic = pieno ? [] : forme.filter((_, q) => ds[q] < Math.max(d, -M) + 2 * M + k);
    for (let l = bz; l < Math.min(bz + B, nz); l++) for (let j = by; j < Math.min(by + B, ny); j++) for (let i = bx; i < Math.min(bx + B, nx); i++) {
      if (pieno) { F[id(i, j, l)] = -1; continue; }
      const x = da[0] + i * h, y = da[1] + j * h, z = da[2] + l * h; let e = 9;
      for (const f of vic) e = smin(e, f(x, y, z), k);
      F[id(i, j, l)] = dopo ? dopo(x, y, z, e) : e;
    }
  }
  const V = new Int32Array(F.length).fill(-1), pos = [], idx = [], sp = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]], c = new Float32Array(8);
  for (let l = 0; l < nz - 1; l++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let s = 0; for (let q = 0; q < 8; q++) { c[q] = F[id(i + (q & 1), j + (q >> 1 & 1), l + (q >> 2))]; if (c[q] < 0) s++; }
    if (!s || s === 8) continue;
    let x = 0, y = 0, z = 0, n = 0;
    for (const [p, q] of sp) if (c[p] < 0 !== c[q] < 0) { const t = c[p] / (c[p] - c[q]); x += mix(p & 1, q & 1, t); y += mix(p >> 1 & 1, q >> 1 & 1, t); z += mix(p >> 2, q >> 2, t); n++; }
    V[id(i, j, l)] = pos.length / 3; pos.push(da[0] + (i + x / n) * h, da[1] + (j + y / n) * h, da[2] + (l + z / n) * h);
  }
  const faccia = (p, q, r, s, su) => { if (Math.min(p, q, r, s) < 0) return; su ? idx.push(p, q, r, p, r, s) : idx.push(p, r, q, p, s, r); };
  for (let l = 1; l < nz - 1; l++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = F[id(i, j, l)] < 0;
    if (o !== F[id(i + 1, j, l)] < 0) faccia(V[id(i, j - 1, l - 1)], V[id(i, j, l - 1)], V[id(i, j, l)], V[id(i, j - 1, l)], o);
    if (o !== F[id(i, j + 1, l)] < 0) faccia(V[id(i - 1, j, l - 1)], V[id(i - 1, j, l)], V[id(i, j, l)], V[id(i, j, l - 1)], o);
    if (o !== F[id(i, j, l + 1)] < 0) faccia(V[id(i - 1, j - 1, l)], V[id(i, j - 1, l)], V[id(i, j, l)], V[id(i - 1, j, l)], o);
  }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G.setIndex(idx); G.computeVertexNormals();
  if (colore) { const cc = []; for (let i = 0; i < pos.length; i += 3) { const q = colore(pos[i], pos[i + 1], pos[i + 2]); cc.push(q.r, q.g, q.b); } G.setAttribute('color', new T.Float32BufferAttribute(cc, 3)); }
  return G;
}

/* ── tubo col raggio che cambia e le punte tonde ── */
export function tubo(pts, r, m, padre, n = 28, punte = true) {
  const raggio = typeof r === 'function' ? r : () => r, cu = new T.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : v3(...p))), fr = cu.computeFrenetFrames(n), pos = [], idx = [], L = 16, giri = [];
  const punta = (i, s) => { const p = cu.getPoint(i / n), t = fr.tangents[i], R = raggio(i / n), q = []; for (let k = 1; k <= 5; k++) { const a = k / 5 * Math.PI / 2; q.push([p.clone().addScaledVector(t, s * Math.sin(a) * R), i, Math.max(1e-4, Math.cos(a) * R)]); } return q; };
  if (punte) punta(0, -1).reverse().forEach(q => giri.push(q));
  for (let i = 0; i <= n; i++) giri.push([cu.getPoint(i / n), i, raggio(i / n)]);
  if (punte) punta(n, 1).forEach(q => giri.push(q));
  giri.forEach(([p, i, R], j) => { for (let k = 0; k <= L; k++) { const a = k / L * Math.PI * 2, q = p.clone().addScaledVector(fr.normals[i], Math.cos(a) * R).addScaledVector(fr.binormals[i], Math.sin(a) * R); pos.push(q.x, q.y, q.z); if (j && k) { const o = j * (L + 1) + k; idx.push(o - L - 2, o - L - 1, o - 1, o - 1, o - L - 1, o); } } });
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G.setIndex(idx); G.computeVertexNormals();
  // la cucitura del tubo: le due file di punti uguali hanno la stessa luce
  const N = G.attributes.normal; for (let j = 0; j < giri.length; j++) { const a = j * (L + 1), b = a + L, q = v3().fromBufferAttribute(N, a).add(v3().fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, q.x, q.y, q.z); N.setXYZ(b, q.x, q.y, q.z); }
  const x = metti(G, m, null, padre); x.userData.mia = 1; return x;
}

/* ── tele: nella pagina o nell'operaio ── */
export function lavagna(w, h) { if (typeof document === 'undefined') return new OffscreenCanvas(w, h); const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export function tela(w, h, disegna, dato) {
  const c = lavagna(w, h); disegna(c.getContext('2d'));
  const t = new T.CanvasTexture(c); if (!dato) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}

/* ── la testa: quanto è lontana la pelle in ogni direzione ── */
// g = guance, m = larghezza del mento, h = lunghezza sotto, e = quanto è squadrata
const VISI = {
  tondo:  { g: .06, m: 0, h: .97, e: 2.1 }, uovo: { g: -.02, m: -.1, h: 1.14, e: 2 }, quadro: { g: .04, m: .06, h: 1.03, e: 3.3 },
  punta:  { g: .03, m: -.3, h: 1.2, e: 1.75 }, pera: { g: .2, m: .12, h: .98, e: 2.3 }, lungo: { g: -.07, m: .02, h: 1.34, e: 2.7 }
};
export function testa(nome) {
  return memo('testa' + nome, () => {
    const c = VISI[nome] || VISI.tondo;
    const G = (x, y, z) => {
      x = Math.abs(x) / 1.1; z = Math.abs(z);
      const t = y > 0 ? y : y / c.h, b = sm(.42, -.55, y), w = 1 + c.g * b + c.m * sm(-.35, -1, t), zz = 1 + c.g * b * .45 + c.m * .5 * sm(-.35, -1, t), e = mix(2, c.e, sm(0, -.35, t));
      return Math.pow(Math.pow((x / w) ** 2 + (z / zz) ** 2, e / 2) + Math.pow(Math.abs(t), e), 2 / e);
    };
    const R = (x, y, z) => { let a = .5, b = 1.8; for (let i = 0; i < 18; i++) { const q = (a + b) / 2; G(x * q, y * q, z * q) < 1 ? a = q : b = q; } return (a + b) / 2; };
    const dir = (az, al) => v3(Math.sin(az) * Math.cos(al), Math.sin(al), Math.cos(az) * Math.cos(al));
    const su = (d, ex = 0) => d.clone().multiplyScalar(R(d.x, d.y, d.z) + ex);
    const punto = (az, al, ex = 0) => su(dir(az, al), ex);
    const normale = (az, al) => { const q = .02; return punto(az + q, al).sub(punto(az - q, al)).cross(punto(az, al + q).sub(punto(az, al - q))).normalize(); };
    // per la plastilina, che lo chiede milioni di volte: R già calcolato su una griglia di angoli (specchiata) e interpolato
    const NA = 96, NB = 128, tab = new Float32Array((NA + 1) * (NB + 1)); for (let j = 0; j <= NB; j++) for (let i = 0; i <= NA; i++) { const d = dir(i / NA * Math.PI, (j / NB - .5) * Math.PI); tab[j * (NA + 1) + i] = R(d.x, d.y, d.z); }
    const svelto = (x, y, z) => { const u = Math.abs(Math.atan2(x, z)) / Math.PI * NA, w = (Math.asin(y < -1 ? -1 : y > 1 ? 1 : y) / Math.PI + .5) * NB, i = Math.min(NA - 1, u | 0), j = Math.min(NB - 1, w | 0), f = u - i, g = w - j, o = j * (NA + 1) + i; return (tab[o] * (1 - f) + tab[o + 1] * f) * (1 - g) + (tab[o + NA + 1] * (1 - f) + tab[o + NA + 2] * f) * g; };
    return { ...c, nome, R, dir, su, punto, normale, bocca: -.39 - (c.h - 1) * .32,
      // distanza (quasi) dalla pelle, per la plastilina
      dist: (x, y, z) => { const l = Math.hypot(x, y, z) || 1e-6; return (l - svelto(x / l, y / l, z / l)) * .93; } };
  });
}
export function pelleTesta(H) {
  return memo('gtesta' + H.nome, () => {
    const G = new T.SphereGeometry(1, 128, 96), p = G.attributes.position, uv = G.attributes.uv, d = v3();
    for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i).normalize(); const q = H.R(d.x, d.y, d.z); p.setXYZ(i, d.x * q, d.y * q, d.z * q); }
    G.computeVertexNormals();
    // la cucitura di SphereGeometry sta a sinistra: si gira la u per averla dietro (davanti = .5)
    const n = G.attributes.normal; for (let j = 0; j <= 96; j++) { const a = j * 129, b = a + 128, q = v3().fromBufferAttribute(n, a).add(v3().fromBufferAttribute(n, b)).normalize(); n.setXYZ(a, q.x, q.y, q.z); n.setXYZ(b, q.x, q.y, q.z); }
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) + .25);
    return G;
  });
}
// un gruppo appoggiato sulla faccia: x a destra, y in alto, z in fuori
export function appoggia(H, az, al, ex, padre) {
  const o = new T.Group(), n = H.normale(az, al), x = v3(0, 1, 0).cross(n).normalize();
  o.position.copy(H.punto(az, al, ex)); o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, n.clone().cross(x), n)); padre.add(o); return o;
}
// linea sulla faccia da punti [az, al]
export const linea = (H, pts, r, m, padre, ex = .006, n) => tubo(pts.map(q => H.punto(q[0], q[1], ex)), r, m, padre, n);

/* ── contorni: funzioni t 0..1 → [x, y] ── */
export const C = {
  ellisse: (a, b, e = 2) => t => { const u = t * Math.PI * 2, c = Math.cos(u), s = Math.sin(u); return [a * Math.sign(c) * Math.abs(c) ** (2 / e), b * Math.sign(s) * Math.abs(s) ** (2 / e)]; },
  mandorla: (a, b) => t => { const u = t * Math.PI * 2, c = Math.cos(u), s = Math.sin(u); return [a * c, b * Math.sign(s) * Math.abs(s) ** 1.5 + .12 * b * c]; },
  cuore: r => t => { const u = t * Math.PI * 2; return [-r * Math.sin(u) ** 3, r * (13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) / 16 + r * .1]; },
  stella: (r, q = .5) => t => { const n = t * 10, i = Math.floor(n), f = n - i, a = i % 2 ? q : 1, b = i % 2 ? 1 : q, p = k => (k / 10) * Math.PI * 2 + Math.PI / 2; return [r * mix(a * Math.cos(p(i)), b * Math.cos(p(i + 1)), f), r * mix(a * Math.sin(p(i)), b * Math.sin(p(i + 1)), f)]; },
  // testa di gatto, quella delle monete
  gatto: r => t => { const u = t * Math.PI * 2, e = Math.max(0, 1 - Math.abs(Math.abs(u - Math.PI / 2) - .72) * 3.4), k = r * (1 + e * .55); return [k * Math.cos(u), k * .84 * Math.sin(u)]; },
  // sorriso aperto: sopra quasi dritto, sotto tondo
  riso: (a, su, giu) => t => { const u = t * Math.PI * 2, c = Math.cos(u), s = Math.sin(u); return [a * Math.sign(c) * Math.abs(c) ** .8, s > 0 ? su * s ** .6 : giu * -(Math.abs(s) ** .9)]; }
};
// bolla: rilievo bombato con un contorno qualsiasi e un disegno sopra (occhi, denti, bottoni)
export function bolla(cont, alto, m, padre, z = 0) {
  const n = 72, G = 12, pos = [], uv = [], idx = [], M = Array.from({ length: n + 1 }, (_, i) => cont(i / n)), lx = Math.max(...M.map(q => Math.abs(q[0]))), ly = Math.max(...M.map(q => Math.abs(q[1])));
  for (let j = 0; j <= G; j++) { const f = Math.sin(j / G * Math.PI / 2), hh = alto * Math.cos(j / G * Math.PI / 2); for (let i = 0; i <= n; i++) { pos.push(M[i][0] * f, M[i][1] * f, hh); uv.push(.5 + M[i][0] * f / lx / 2, .5 + M[i][1] * f / ly / 2); if (j && i) { const o = j * (n + 1) + i; idx.push(o - n - 2, o - 1, o, o - n - 2, o, o - n - 1); } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal; for (let j = 0; j <= G; j++) { const a = j * (n + 1), q = v3().fromBufferAttribute(N, a).add(v3().fromBufferAttribute(N, a + n)).normalize(); N.setXYZ(a, q.x, q.y, q.z); N.setXYZ(a + n, q.x, q.y, q.z); } for (let i = 0; i <= n; i++) N.setXYZ(i, 0, 0, 1);
  const x = metti(g, m, [0, 0, z], padre); x.userData.mia = 1; return x;
}
// toppa: una pezza che segue la curva della faccia (bocche aperte). cont in angoli attorno a (az, al)
export function toppa(H, az, al, cont, ex, m, padre) {
  const n = 72, G = 14, pos = [], uv = [], idx = [], M = Array.from({ length: n + 1 }, (_, i) => cont(i / n)), lx = Math.max(...M.map(q => Math.abs(q[0]))), ly = Math.max(...M.map(q => Math.abs(q[1])));
  for (let j = 0; j <= G; j++) for (let i = 0; i <= n; i++) { const f = j / G, q = H.punto(az + M[i][0] * f, al + M[i][1] * f, ex); pos.push(q.x, q.y, q.z); uv.push(.5 + M[i][0] * f / lx / 2, .5 + M[i][1] * f / ly / 2); if (j && i) { const o = j * (n + 1) + i; idx.push(o - n - 2, o - 1, o, o - n - 2, o, o - n - 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const x = metti(g, m, null, padre); x.userData.mia = 1; x.castShadow = false; return x;
}
