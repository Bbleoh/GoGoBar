// Il bordo della mappa: un recinto tutt'intorno, a pannelli di 3 m che seguono il terreno.
// Quattro stili da scegliere (Leo, 29/12). Ogni pannello ha tre versioni (sana, storta, rotta) mescolate a caso.
export const STILI = ['saldata', 'rete', 'ringhiera', 'grata'];
const FILE = ['ruggine', 'cemento', 'muretto', 'palo', 'rete-saldata', 'rete', 'rete-rotta'];
const METRI = { ruggine: 0.5, cemento: 1, muretto: 1.6, palo: 0.6, 'rete-saldata': 0.4, rete: 1.9, 'rete-rotta': 2.4 };   // quanto misura una tessera

export function creaRecinto(THREE, C) {
  const { quota, ps1, bloccoDi, rand, L, carica } = C, lati = Math.round(2 * L / 3), P = 2 * L / lati, H = P / 2;
  const TEX = {}, MAT = {}, fatti = {};
  let stile = null;

  // un secchio di triangoli per materiale; le uv vengono dai metri, così ogni pezzo ha la grana giusta
  function secchi() {
    const S = {};
    const s = n => S[n] || (S[n] = { p: [], u: [] });
    const quad = (n, a, b, c, d, su) => {
      const k = METRI[n], V = (i, j) => Math.hypot(i[0] - j[0], i[1] - j[1], i[2] - j[2]), w = V(a, b) / k, h = V(b, c) / k, o = su || [a[0] / k + a[2] / k, a[1] / k];
      s(n).p.push(...a, ...b, ...c, ...a, ...c, ...d);
      s(n).u.push(o[0], o[1], o[0] + w, o[1], o[0] + w, o[1] + h, o[0], o[1], o[0] + w, o[1] + h, o[0], o[1] + h);
    };
    // un'asta fra due punti, a sezione di n lati (r in basso, r1 in cima)
    const asta = (n, a, b, r, lati = 4, r1 = r, tappo = true) => {
      const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), x = new THREE.Vector3(0, 0, 1);
      if (Math.abs(d.z) > 0.9) x.set(0, 1, 0);
      const y = new THREE.Vector3().crossVectors(d, x).normalize(); x.crossVectors(y, d);
      const pt = (o, q, i) => { const t = (i + 0.5) / lati * Math.PI * 2, c = Math.cos(t) * q, e = Math.sin(t) * q; return [o[0] + x.x * c + y.x * e, o[1] + x.y * c + y.y * e, o[2] + x.z * c + y.z * e]; };
      for (let i = 0; i < lati; i++) quad(n, pt(a, r, i), pt(a, r, i + 1), pt(b, r1, i + 1), pt(b, r1, i), [i * r * 2, a[1]]);
      if (tappo && r1 > 0.004) for (let i = 1; i < lati - 1; i++) { const q = [pt(b, r1, 0), pt(b, r1, i), pt(b, r1, i + 1)]; s(n).p.push(...q.flat()); s(n).u.push(0, 0, 0.1, 0, 0.1, 0.1); }
    };
    const scatola = (n, x0, y0, z0, x1, y1, z1) => {
      quad(n, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); quad(n, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
      quad(n, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
      quad(n, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]); quad(n, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
    };
    // un telo di rete che si può imbarcare: forma(u, v) → [x, y, z], u e v in metri
    const telo = (n, w, h, forma, nu = 6, nv = 5) => {
      const k = METRI[n], v = (i, j) => { const a = i / nu * w, b = j / nv * h; return [forma(a, b), a / k, b / k]; };
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const A = v(i, j), B = v(i + 1, j), Q = v(i + 1, j + 1), D = v(i, j + 1);
        for (const z of [A, B, Q, A, Q, D]) { s(n).p.push(...z[0]); s(n).u.push(z[1], z[2]); }
      }
    };
    return { S, asta, scatola, telo };
  }
  const liscio = t => t * t * (3 - 2 * t);

  const PANNELLI = {
    // la rete da getto arrugginita legata a pali di castagno, come negli orti
    saldata(k, r) {
      const o = secchi(), h = [2.25, 2.4, 2.1][k];
      o.asta('palo', [-H, -0.5, -0.06], [-H + 0.05 * (k - 1), h, -0.06 + 0.07 * k], 0.062, 6, 0.045);
      if (k === 1) o.asta('palo', [-H + 0.95, -0.4, -0.75], [-H + 0.04, 1.5, -0.04], 0.04, 5, 0.034);   // il puntello
      const cade = k === 2 ? (u, v) => liscio(Math.min(1, u / P)) * liscio(Math.min(1, v / 2)) : () => 0;
      o.telo('rete-saldata', P + 0.16, 2, (u, v) => [-H - 0.08 + u, -0.06 + v - cade(u, v) * 0.42, 0.02 + (k === 1 ? 0.13 : 0.05) * Math.sin(u / P * Math.PI) * Math.sin(v / 2 * 2.4) + cade(u, v) * 0.55], 8, 6);
      // il filo di ferro che lo tiene
      for (const y of [0.35, 1.05, 1.75]) o.asta('ruggine', [-H - 0.07, y, 0.035], [-H + 0.07, y + 0.02, 0.035], 0.008, 3, 0.008, false);
      if (k === 0 && r() < 2) o.asta('ruggine', [-H, 1.93, 0], [H, 1.93, 0], 0.009, 3, 0.009, false);
      return o.S;
    },
    // pali di cemento, maglia sciolta e tre fili di spinato
    rete(k) {
      const o = secchi(), h = 2.15;
      o.scatola('cemento', -H - 0.065, -0.5, -0.13, -H + 0.065, h, 0);
      o.asta('cemento', [-H, h - 0.04, -0.065], [-H, h + 0.42, 0.29], 0.08, 4, 0.06);
      const n = k === 2 ? 'rete-rotta' : 'rete';
      o.telo(n, P, 2.05, (u, v) => [-H + u, -0.05 + v - (k ? 0.09 : 0.03) * Math.sin(u / P * Math.PI) * v / 2, 0.02 + (k === 1 ? 0.2 : 0.05) * Math.sin(u / P * Math.PI) * Math.sin(Math.min(1, v / 1.6) * Math.PI)], 6, 5);
      for (const y of [0.15, 1.05, 1.98]) o.asta('ruggine', [-H, y, 0.01], [H, y - (y > 1.9 ? 0.02 : 0), 0.01], 0.007, 3, 0.007, false);
      for (let f = 0; f < 3; f++) {
        if (k === 2 && f === 1) continue;   // uno è saltato
        const y = h + 0.1 + f * 0.14, z = 0.03 + f * 0.11, giu = 0.05 + 0.04 * ((f + k) % 3), q = u => [-H + u, y - Math.sin(u / P * Math.PI) * giu, z];
        for (let i = 0; i < 6; i++) o.asta('ruggine', q(i / 6 * P), q((i + 1) / 6 * P), 0.007, 3, 0.007, false);
        for (let i = 0; i < 14; i++) { const c = q((i + 0.5) / 14 * P), a = i * 1.3; for (const s of [0, Math.PI / 2]) { const ca = Math.cos(a + s) * 0.032, sa = Math.sin(a + s) * 0.032; o.asta('ruggine', [c[0] - 0.012, c[1] - ca, c[2] - sa], [c[0] + 0.012, c[1] + ca, c[2] + sa], 0.005, 3, 0.002, false); } }
      }
      return o.S;
    },
    // ringhiera di ferro battuto sul muretto a secco, tipo camposanto
    ringhiera(k) {
      const o = secchi(), m = 0.62, piega = k === 1 ? 0.16 : 0, z = -0.02;
      o.scatola('muretto', -H, -0.6, -0.24, H, m, 0.2);
      o.scatola('cemento', -H, m, -0.28, H, m + 0.07, 0.24);
      o.scatola('ruggine', -H - 0.045, m, z - 0.045, -H + 0.045, 2.15, z + 0.045);
      const punta = (x, y, zz, s) => { o.asta('ruggine', [x, y, zz], [x, y + 0.05 * s, zz], 0.018 * s, 5, 0.036 * s, false); o.asta('ruggine', [x, y + 0.05 * s, zz], [x, y + 0.24 * s, zz], 0.036 * s, 5, 0.003, false); };
      punta(-H, 2.15, z, 1.6);
      const fz = x => z + piega * Math.sin((x + H) / P * Math.PI);
      for (const y of [0.84, 1.78, 1.94]) for (let i = 0; i < 4; i++) { const a = -H + i / 4 * P, b = -H + (i + 1) / 4 * P; o.asta('ruggine', [a, y, fz(a)], [b, y, fz(b)], 0.024, 4, 0.024, false); }
      for (let i = 1; i < 20; i++) {
        const x = -H + i / 20 * P;
        if (k === 2 && (i === 12 || i === 13)) continue;   // due bacchette in meno
        const st = k === 2 && i === 11 ? 0.1 : 0;
        o.asta('ruggine', [x, m + 0.05, fz(x)], [x + st, i % 2 ? 2.12 : 1.94, fz(x) + st], 0.013, 4, 0.013, false);
        if (i % 2) punta(x + st, 2.12, fz(x) + st, 1);
      }
      return o.S;
    },
    // grata alta di ferro pieno, con le punte piegate in dentro
    grata(k) {
      const o = secchi(), h = 2.75;
      o.scatola('cemento', -H, -0.6, -0.2, H, 0.22, 0.16);
      o.scatola('ruggine', -H - 0.07, 0, -0.09, -H + 0.07, h + 0.12, 0.05);
      for (const y of [0.42, 1.5, 2.6]) o.scatola('ruggine', -H, y - 0.045, -0.035, H, y + 0.045, -0.015);
      for (let i = 1; i < 22; i++) {
        const x = -H + i / 22 * P, sb = k === 1 && i > 7 && i < 14 ? (i - 10.5) * 0.028 : 0, m = [x + sb, 1.0, 0.015];
        if (k === 2 && i === 15) { o.asta('ruggine', [x, 1.5, 0.01], [x, h, 0.01], 0.02, 4); continue; }   // una segata a mezzo
        o.asta('ruggine', [x, 0.2, 0.01], m, 0.02, 4, 0.02, false); o.asta('ruggine', m, [x, 1.5, 0.01], 0.02, 4, 0.02, false); o.asta('ruggine', [x, 1.5, 0.01], [x, h, 0.01], 0.02, 4, 0.02, false);
        o.asta('ruggine', [x, h, 0.01], [x, h + 0.28, 0.2], 0.02, 4, 0.003, false);
      }
      return o.S;
    }
  };

  // dove sta ogni pannello: [matrice, versione, x, z], uguale per tutti gli stili
  const POSTI = [];
  {
    const r = rand(77), X = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3();
    for (const [zx, zz] of [[0, -1], [-1, 0], [0, 1], [1, 0]]) for (let i = 0; i < lati; i++) {
      Z.set(zx, 0, zz); X.crossVectors(Y, Z);
      const a = -L + i * P, b = a + P, A = [-zx * L + X.x * a, -zz * L + X.z * a], B = [-zx * L + X.x * b, -zz * L + X.z * b];
      const qa = quota(...A), qb = quota(...B), x = (A[0] + B[0]) / 2, z = (A[1] + B[1]) / 2, q = r();
      X.y = (qb - qa) / P;   // il pannello si inclina col terreno, i pali restano dritti
      const m = new THREE.Matrix4().makeBasis(X, Y, Z); m.setPosition(x, (qa + qb) / 2, z);
      POSTI.push([m, q < 0.62 ? 0 : q < 0.84 ? 1 : 2, x, z]);
    }
  }
  function materiale(n) {
    if (MAT[n]) return MAT[n];
    const velo = n.startsWith('rete');
    return MAT[n] = ps1(new THREE.MeshLambertMaterial({ map: TEX[n], color: { cemento: 0x8f8d86, muretto: 0xa8a49a, rete: 0x9a9088, 'rete-rotta': 0x9a9088, 'rete-saldata': 0xffe2cc }[n] || 0xffffff, flatShading: true, side: velo ? THREE.DoubleSide : THREE.FrontSide, transparent: velo, alphaTest: velo ? 0.04 : 0, depthWrite: !velo }));
  }
  function costruisci(nome) {
    const r = rand(9), pezzi = [], per = new Map();
    for (const p of POSTI) { const g = bloccoDi(p[2], p[3]); if (!per.has(g)) per.set(g, [[], [], []]); per.get(g)[p[1]].push(p[0]); }
    for (let k = 0; k < 3; k++) for (const [n, s] of Object.entries(PANNELLI[nome](k, r))) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(s.p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(s.u, 2)); geo.computeVertexNormals();
      for (const [g, l] of per) {
        if (!l[k].length) continue;
        const im = new THREE.InstancedMesh(geo, materiale(n), l[k].length); l[k].forEach((m, i) => im.setMatrixAt(i, m)); im.computeBoundingSphere();
        g.add(im); pezzi.push(im);
      }
    }
    return pezzi;
  }
  const pronto = Promise.all(FILE.map(n => carica('texture/recinto/' + n + '.png').then(t => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = n.startsWith('rete') ? THREE.LinearMipmapLinearFilter : THREE.NearestMipmapLinearFilter; t.anisotropy = 8; TEX[n] = t;
  })));
  const R = {
    pronto, POSTI,
    get stile() { return stile; },
    metti(nome) { return pronto.then(() => { stile = nome; if (!fatti[nome]) fatti[nome] = costruisci(nome); for (const n in fatti) for (const m of fatti[n]) m.visible = n === nome; }); }
  };
  return R;
}
