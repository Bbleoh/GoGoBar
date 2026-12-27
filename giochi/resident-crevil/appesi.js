/* Caro e Bimba in casa di Papi (Leo, 25/12): li ha trovati nel bosco, li ha portati a casa e li ha appesi ai ganci.
   Il corpo si lascia cadere una volta sola col ragdoll del gioco, tenuto per il gancio, poi si congela in una mesh
   normale (costa niente) che dondola tutta intera: la muove boss.js. */
const ROSSO = [0.15, 0.012, 0.014], CARNE = 0x2e0709, BUDELLA = 0x431a1a, OSSO = 0x6d6552;

export function creaAppesi(THREE, { ps1, ragdoll, passoRag, seguiRag, ossa, quota }) {
  const V = () => new THREE.Vector3(), v = V(), q = new THREE.Quaternion();
  const caso = (() => { let s = 4711; return (a, b) => a + ((s = (s * 16807) % 2147483647) / 2147483647) * (b - a); })();   // sempre uguali
  const lambert = (c, o = {}) => ps1(new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.1, ...o }));
  const carne = lambert(CARNE, { flatShading: true }), budella = lambert(BUDELLA, { flatShading: true }), osso = lambert(OSSO), ferro = lambert(0x3a3a3e);

  // appeso: da che osso; taglia: ossa staccate; squarci: dove il corpo è aperto [osso, raggio, avanti]
  function corpo(p, { appeso, taglia, squarci, testa }) {
    const g = p.g, prima = g.position.clone(), giro = g.rotation.clone(), y = quota(0, 0) + 60;
    p.mixer.stopAllAction(); g.position.set(0, y, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true);
    ragdoll(p, V());
    const R = p.rag, perno = R.punti[appeso], qui = perno.p.clone();
    for (let i = 0; i < 420; i++) { passoRag(R); perno.p.copy(qui); perno.v.copy(qui); for (const t of R.lista) t.v.lerp(t.p, 0.03); }
    seguiRag(p);
    const O = ossa(p);
    if (testa) for (const n of ['Neck', 'Head']) if (O[n]) { O[n].getWorldQuaternion(q); q.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...testa))); O[n].parent.getWorldQuaternion(R.qp = new THREE.Quaternion()); O[n].quaternion.copy(R.qp.invert().multiply(q)); O[n].updateMatrixWorld(true); }
    g.updateMatrixWorld(true);
    const dove = n => O[n].getWorldPosition(V()).sub(qui);
    const via = new Set(), figli = o => { via.add(o); o.children.forEach(c => c.isBone && figli(c)); };
    const tagli = taglia.map(n => ({ n, p: dove(n), verso: (() => { const f = O[n].children.find(c => c.isBone); return f ? f.getWorldPosition(V()).sub(qui).sub(dove(n)).normalize() : new THREE.Vector3(0, -1, 0); })() }));
    const aperti = squarci.map(([n, r, av]) => ({ r, p: dove(n).add(new THREE.Vector3(0, 0, av).applyQuaternion(O[n].getWorldQuaternion(new THREE.Quaternion()))) }));
    const muso = O.Head.getWorldQuaternion(new THREE.Quaternion()), alta = p.altezza / 1.4, verso = new THREE.Vector3(0, 0, 1).applyQuaternion(muso), bocca = dove('Head').addScaledVector(verso, 0.13 * alta).addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(muso), 0.04 * alta);
    const resto = { pos: [], uv: [], col: [] }, arti = taglia.map(() => ({ pos: [], uv: [], col: [] }));
    let mappa = null;
    p.corpo.traverse(o => {
      if (!o.isSkinnedMesh) return;
      mappa = mappa || o.material.map; o.skeleton.update();
      const G = o.geometry, ix = G.index, n = ix ? ix.count : G.attributes.position.count, B = o.skeleton.bones, uv = G.attributes.uv, SI = G.attributes.skinIndex, SW = G.attributes.skinWeight;
      const di = taglia.map(t => { via.clear(); figli(O[t]); return new Set(via); });
      const chi = i => { let b = 0, w = -1; for (let k = 0; k < 4; k++) { const x = SW.getComponent(i, k); if (x > w) { w = x; b = SI.getComponent(i, k); } } return di.findIndex(s => s.has(B[b])); };
      for (let t = 0; t < n; t += 3) {
        const I = [0, 1, 2].map(k => ix ? ix.getX(t + k) : t + k), c = I.map(chi), a = c[0] === c[1] || c[0] === c[2] ? c[0] : c[1], M = a < 0 ? resto : arti[a];
        for (const i of I) {
          o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld).sub(qui);
          // il sangue: pieno attorno agli squarci e ai tagli, poi cola giù a strisce
          let s = 0;
          for (const f of [...aperti, ...tagli.map(z => ({ p: z.p, r: 0.13 }))]) {
            const d = v.distanceTo(f.p); s = Math.max(s, 1.35 - d / f.r);
            const lato = Math.hypot(v.x - f.p.x, v.z - f.p.z); if (v.y < f.p.y && lato < f.r * 1.3) s = Math.max(s, 0.45 + 0.75 * Math.sin(v.x * 47 + v.z * 61) - (f.p.y - v.y) * 0.75);
          }
          s = Math.max(0, Math.min(1, s + 0.35 * Math.sin(v.x * 23 + v.y * 11) * Math.sin(v.z * 27 - v.y * 9))); const luce = 0.5;   // e morti, grigi
          M.pos.push(v.x, v.y, v.z); M.uv.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
          M.col.push(...ROSSO.map((r, k) => luce * [0.92, 1, 0.98][k] * (1 - s) + r * s));
        }
      }
    });
    const mat = ps1(new THREE.MeshLambertMaterial({ map: mappa, vertexColors: true, side: THREE.DoubleSide, emissive: 0x2c2620, emissiveMap: mappa, emissiveIntensity: 0.5 }));
    const mesh = M => { const G = new THREE.BufferGeometry(); for (const [n, k] of [['pos', 3], ['uv', 2], ['col', 3]]) G.setAttribute({ pos: 'position', uv: 'uv', col: 'color' }[n], new THREE.Float32BufferAttribute(M[n], k)); G.computeVertexNormals(); return new THREE.Mesh(G, mat); };
    const gruppo = new THREE.Group(), m = mesh(resto); gruppo.add(m);
    let giu = 0; for (let i = 1; i < resto.pos.length; i += 3) giu = Math.min(giu, resto.pos[i]);
    const grumo = (dove, r, mt = carne) => { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mt); const a = s.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const k = 0.75 + 0.45 * Math.abs(Math.sin(a.getX(i) * 91 + a.getY(i) * 57 + a.getZ(i) * 73)); a.setXYZ(i, a.getX(i) * k, a.getY(i) * k, a.getZ(i) * k); } s.geometry.computeVertexNormals(); s.position.copy(dove); gruppo.add(s); return s; };
    for (const t of tagli) {   // il moncone: carne, osso, brandelli che pendono
      grumo(t.p, 0.075); const o = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.16, 6), osso); o.position.copy(t.p).addScaledVector(t.verso, 0.07); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), t.verso); gruppo.add(o);
      for (let k = 0; k < 4; k++) { const l = caso(0.08, 0.24), b = new THREE.Mesh(new THREE.BoxGeometry(0.018, l, 0.012), carne); b.position.copy(t.p).add(v.set(caso(-0.05, 0.05), -l / 2, caso(-0.05, 0.05))); b.rotation.z = caso(-0.25, 0.25); gruppo.add(b); }
    }
    aperti.forEach((f, i) => {
      for (let k = 0; k < 6; k++) grumo(v.copy(f.p).add(new THREE.Vector3(caso(-1, 1), caso(-1, 1), caso(-0.2, 0.3)).multiplyScalar(f.r * 0.45)).clone(), f.r * caso(0.22, 0.4), k % 2 ? carne : budella);
      if (i) return;   // dal primo squarcio esce la roba
      for (let k = 0; k < 3; k++) {
        const L = caso(0.35, 0.8), pt = [f.p.clone()]; for (let j = 1; j < 8; j++) pt.push(new THREE.Vector3(f.p.x + Math.sin(j * 2.1 + k * 2) * 0.07 + caso(-0.03, 0.03), f.p.y - L * j / 7, f.p.z + 0.06 + Math.cos(j * 1.8 + k) * 0.05));
        gruppo.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pt), 26, caso(0.02, 0.032), 6), budella));
      }
      for (let k = 0; k < 4; k++) for (const s of [-1, 1]) {   // le costole aperte
        const c = new THREE.Mesh(new THREE.TorusGeometry(f.r * 0.75, 0.011, 5, 8, 1.5), osso); c.position.copy(f.p).add(v.set(0, f.r * (0.55 - k * 0.3), -0.02)); c.rotation.set(0.2, s > 0 ? -0.4 : 0.4 + Math.PI, s * 0.25); gruppo.add(c);
      }
    });
    p.rag = null; p.mixer.stopAllAction(); p.corrente = null; p.nomeAz = ''; g.position.copy(prima); g.rotation.copy(giro); g.updateMatrixWorld(true);
    // il pezzo staccato, col taglio all'origine
    const pezzi = arti.map((M, i) => { const z = mesh(M); z.geometry.translate(-tagli[i].p.x, -tagli[i].p.y, -tagli[i].p.z); const h = new THREE.Group(); h.add(z); z.quaternion.setFromUnitVectors(tagli[i].verso, new THREE.Vector3(1, 0, 0)); const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.065, 1), carne); h.add(s); return h; });
    return { gruppo, lungo: -giu, pezzi, bocca, verso };
  }

  // il gancio: piastra sul muro, braccio, catena e uncino. Sta fermo, il corpo ci pende sotto
  function gancio(dentro) {
    const g = new THREE.Group(), cil = (r, h, x, y, z, rx = 0) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 6), ferro); c.position.set(x, y, z); c.rotation.x = rx; g.add(c); };
    const pi = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.4, 0.06), ferro); pi.position.set(0, 0.34, -dentro + 0.03); g.add(pi);
    cil(0.028, dentro, 0, 0.4, -dentro / 2, Math.PI / 2);
    for (let k = 0; k < 4; k++) { const a = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.011, 5, 8), ferro); a.position.y = 0.36 - k * 0.058; a.rotation.y = k % 2 ? Math.PI / 2 : 0; g.add(a); }
    const u = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.018, 6, 12, Math.PI * 1.45), ferro); u.position.y = 0.05; u.rotation.set(0, Math.PI / 2, -0.4 * Math.PI); g.add(u);
    return g;
  }
  // lo schizzo sul muro e la pozza per terra: disegnati a pixel
  function macchia(w, h, muro) {
    const c = document.createElement('canvas'); c.width = 96; c.height = 112; const x = c.getContext('2d');
    const tondo = (a, b, r) => { x.beginPath(); x.ellipse(a, b, r, r * caso(0.7, 1.1), caso(0, 3), 0, 7); x.fill(); };
    for (const col of ['#2a0305', '#430508', '#560709']) {
      x.fillStyle = col;
      const n = muro ? 26 : 16; for (let i = 0; i < n; i++) { const a = caso(0, 6.28), d = caso(0, 1) ** 1.7 * (muro ? 40 : 30); tondo(48 + Math.cos(a) * d, (muro ? 40 : 56) + Math.sin(a) * d * 0.9, (muro ? 13 : 20) * (1 - d / 46) + 1.2); }
      if (muro) for (let i = 0; i < 9; i++) { const a = caso(24, 72), l = caso(14, 66); x.fillRect(a | 0, 44, caso(1, 3.4) | 0 || 1, l); tondo(a + 0.6, 44 + l, 1.8); }
    }
    if (muro) { x.fillStyle = '#4a0608'; for (const [a, b] of [[20, 78], [74, 70]]) { tondo(a, b, 4.5); for (let k = -2; k < 3; k++) { x.save(); x.translate(a, b); x.rotate(k * 0.32); x.fillRect(-0.9, -12, 1.9, 9); x.restore(); } x.fillRect(a - 3, b, 5, 16); } }   // due manate trascinate giù
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), ps1(new THREE.MeshLambertMaterial({ map: t, color: 0x5a5a5a, transparent: true, alphaTest: 0.4, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.08, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
  }
  return { corpo, gancio, macchia };
}
