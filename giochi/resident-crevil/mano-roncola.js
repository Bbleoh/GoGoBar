/* La mano destra che tiene la roncola (Leo, 22/12): è la mano del telefono (modelli/mano-telefono.glb, senza specchio è
   una destra), con le stesse facce e gli stessi colori, richiusa sul manico. Dita e pollice sono tubi ad anelli:
   tengo gli anelli com'erano e li faccio scorrere su una linea nuova. Il palmo è ad anelli anche lui, e dal polso in
   giù segue l'avambraccio.
   Spazio della mano (unità del modello): x = lungo il manico verso la lama, y = dalle nocche in su, z = dal palmo al manico. */
const DITA = ['HAND_finger_index', 'HAND_finger_middle', 'HAND_finger_ring', 'HAND_finger_pinky'];
const SCALA = 0.047;
// il manico: centro (y, z) e mezze misure, in unità della mano
const MANICO = { y: 0.36, z: 0.15, a: 0.46, b: 0.32 };
// dito chiuso sul manico: (y, z) dalla nocca alla punta, attorno al manico
const CHIUSO = [[0.62, -0.46], [0.92, -0.36], [1.05, 0.02], [0.98, 0.5], [0.6, 0.74], [0.18, 0.7], [-0.06, 0.44]];
const MORBIDO = [[0.62, -0.46], [0.95, -0.36], [1.1, 0.04], [1.06, 0.54], [0.72, 0.82], [0.3, 0.84], [0.0, 0.68]];

export const PRESE = {
  // pugno pieno, pollice sopra le dita
  pugno: { inclina: 0, dita: [CHIUSO, CHIUSO, CHIUSO, CHIUSO], pollice: [[0.4, -0.85, -0.42], [0.72, -0.5, -0.16], [0.88, -0.14, 0.32], [0.66, 0.1, 0.84], [0.16, 0.2, 0.98]] },
  // pollice disteso sul dorso del manico, verso la lama
  pollice: { inclina: 0.12, dita: [CHIUSO, CHIUSO, CHIUSO, CHIUSO], pollice: [[0.45, -0.85, -0.42], [0.8, -0.58, -0.16], [1.12, -0.42, 0.1], [1.55, -0.33, 0.22], [2.0, -0.28, 0.24]] },
  // il manico in diagonale nel palmo, dita più morbide
  diagonale: { inclina: 0.5, dita: [MORBIDO, CHIUSO, CHIUSO, CHIUSO], pollice: [[0.45, -0.85, -0.42], [0.86, -0.42, -0.14], [1.1, 0.02, 0.36], [0.98, 0.42, 0.78], [0.62, 0.7, 1.02]] },
  // indice disteso lungo il manico
  indice: { inclina: 0.25, dita: [null, CHIUSO, CHIUSO, CHIUSO], indice: [[0.5, 0.62, -0.46], [0.66, 0.9, -0.28], [0.98, 1.02, 0.1], [1.45, 0.92, 0.42], [1.95, 0.8, 0.5]], pollice: [[0.45, -0.85, -0.42], [0.84, -0.5, -0.12], [1.0, -0.16, 0.4], [0.86, 0.1, 0.8], [0.4, 0.22, 0.95]] }
};

// facce piatte illuminate come la mano del telefono, ma senza prendere la torcia (a un palmo verrebbe bianca)
function shaderPelle(sh) {
  sh.vertexShader = 'varying vec3 vManoP;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n\tvManoP = mvPosition.xyz;');
  sh.fragmentShader = 'varying vec3 vManoP;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
	{
		vec3 n = normalize(cross(dFdx(vManoP), dFdy(vManoP)));
		vec3 cielo = mix(vec3(0.08, 0.06, 0.045), vec3(1.0), n.y * 0.5 + 0.5) * 0.32;
		diffuseColor.rgb *= cielo + 0.29 * max(0.0, dot(n, normalize(vec3(0.4, 1.0, 0.8))));
	}`);
}

export function creaMano(THREE, modello, nome, ps1Shader) {
  const P = PRESE[nome], V = a => new THREE.Vector3(...a), pezzi = {};
  modello.traverse(o => { if (o.isMesh && /^HAND/.test(o.name)) pezzi[o.name] = o.geometry; });
  const pelle = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  pelle.onBeforeCompile = sh => { shaderPelle(sh); ps1Shader?.(sh); };
  const mano = new THREE.Group();
  const mesh = g => { const m = new THREE.Mesh(g, pelle); m.frustumCulled = false; mano.add(m); return m; };

  // un tubo del modello (anelli da `lati` vertici, più le due punte) steso sulla linea nuova
  function tubo(geo, lati, linea, grosso = 1) {
    const g = geo.clone(), p = g.attributes.position, n = Math.floor((p.count - 2) / lati), pos = new Float32Array(p.count * 3);
    const c = new THREE.CatmullRomCurve3(linea, false, 'centripetal'), v = new THREE.Vector3(), o = new THREE.Vector3(), centri = [];
    for (let i = 0; i < n; i++) { const m = new THREE.Vector3(); for (let k = 0; k < lati; k++) m.add(v.fromBufferAttribute(p, i * lati + k)); centri.push(m.divideScalar(lati)); }
    const lunghi = [0]; for (let i = 1; i < n; i++) lunghi.push(lunghi[i - 1] + centri[i].distanceTo(centri[i - 1]));
    // telaio che scorre senza attorcigliarsi, sia sulla linea vecchia sia sulla nuova
    const telaio = (dove, tang) => { let u = null; return tang.map((t, i) => { if (!u) u = Math.abs(t.x) < 0.8 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0); u = u.clone().addScaledVector(t, -u.dot(t)).normalize(); return { c: dove[i], t, u, w: new THREE.Vector3().crossVectors(t, u) }; }); };
    const tv = centri.map((_, i) => centri[Math.min(n - 1, i + 1)].clone().sub(centri[Math.max(0, i - 1)]).normalize());
    const nuovi = lunghi.map(l => c.getPointAt(l / lunghi[n - 1])), tn = lunghi.map(l => c.getTangentAt(l / lunghi[n - 1]));
    const A = telaio(centri, tv), B = telaio(nuovi, tn);
    const metti = (i, j) => {
      const a = A[j], b = B[j]; v.fromBufferAttribute(p, i).sub(a.c);
      o.copy(b.c).addScaledVector(b.u, v.dot(a.u) * grosso).addScaledVector(b.w, v.dot(a.w) * grosso).addScaledVector(b.t, v.dot(a.t));
      o.toArray(pos, i * 3);
    };
    for (let i = 0; i < n * lati; i++) metti(i, Math.floor(i / lati));
    for (let i = n * lati; i < p.count; i++) { v.fromBufferAttribute(p, i); metti(i, v.distanceTo(centri[0]) < v.distanceTo(centri[n - 1]) ? 0 : n - 1); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return mesh(g);
  }
  const tg = Math.tan(P.inclina);
  DITA.forEach((d, i) => {
    const x = 0.56 - i * 0.375, giu = i === 3 ? 0.9 : 1;
    // col manico in diagonale ogni dito lo trova più su o più giù
    const linea = P.dita[i] ? P.dita[i].map(([y, z], k) => new THREE.Vector3(x + (k > 1 ? (y - MANICO.y) * tg * 0.25 : 0), (k < 1 ? y : y * giu + x * tg * Math.min(1, k / 2)), z)) : P.indice.map(V);
    tubo(pezzi[d], 9, linea, i === 3 ? 0.88 : 1);
  });
  tubo(pezzi.HAND_thumb, 11, P.pollice.map(V), 0.92);

  // il palmo: gli stessi anelli, ma squadrato sotto le nocche; dal polso in giù si piega con l'avambraccio
  const gp = pezzi.HAND_palm_and_wrist.clone(), pp = gp.attributes.position, base = [], LATI = 12, nA = Math.floor((pp.count - 2) / LATI);
  const ps = (a, b, t) => { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < pp.count; i++) {
    const r = Math.min(nA - 1, Math.floor(i / LATI)), v = new THREE.Vector3().fromBufferAttribute(pp, i);
    let cx = 0, lx = 0; for (let k = 0; k < LATI; k++) { const x = pp.getX(r * LATI + k); cx += x / LATI; } for (let k = 0; k < LATI; k++) lx = Math.max(lx, Math.abs(pp.getX(r * LATI + k) - cx));
    if (i >= nA * LATI) { const alto = v.y > -1; const q = alto ? nA - 1 : 0; cx = 0; for (let k = 0; k < LATI; k++) cx += pp.getX(q * LATI + k) / LATI; lx = 1; }
    const su = ps(-2.1, -0.9, v.y), largo = (0.36 + 0.42 * su) * (1 - 0.1 * ps(0.6, 1, v.y));
    v.x = (lx > 0.01 ? (v.x - cx) / lx : 0) * largo + 0.0;
    v.y = v.y > 0 ? v.y * 0.7 : v.y;
    base.push(v);
  }
  // l'avambraccio: l'ultimo anello del polso tirato fin fuori dallo schermo
  const LUNGO = 13, vicini = base.slice(0, LATI), col = gp.attributes.color, nc = col.itemSize;
  const gb = new THREE.BufferGeometry(), bb = [], bi = [], bc = [];
  for (const [y, k] of [[-2.3, 0.97], [-4.5, 1.35], [-8, 1.75], [-LUNGO, 1.95]]) for (let i = 0; i < LATI; i++) {
    const v = vicini[i]; bb.push(new THREE.Vector3(v.x * k, y, (v.z + 0.53) * k * 1.12 - 0.53));
    bc.push(col.getX(i), col.getY(i), col.getZ(i));
  }
  for (let r = 0; r < 3; r++) for (let i = 0; i < LATI; i++) { const a = r * LATI + i, b = r * LATI + (i + 1) % LATI; bi.push(a, a + LATI, b, b, a + LATI, b + LATI); }
  gb.setIndex(bi); gb.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bb.length * 3), 3)); gb.setAttribute('color', new THREE.BufferAttribute(new Float32Array(bc), 3));
  gp.setAttribute('position', new THREE.BufferAttribute(new Float32Array(base.length * 3), 3));
  mesh(gp); mesh(gb);

  // dalla mano al manico: x della mano = verso la lama, y = verso il filo, e l'inclinazione del manico nel palmo
  mano.scale.setScalar(SCALA);
  const giraM = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -P.inclina);
  const base4 = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1));
  mano.quaternion.setFromRotationMatrix(base4).multiply(giraM);
  const centro = new THREE.Vector3(0, MANICO.y, MANICO.z).multiplyScalar(SCALA).applyQuaternion(mano.quaternion);
  mano.position.set(-0.02, 0.012, 0).sub(centro);

  const POLSO = new THREE.Vector3(0, -1.75, -0.49), GIU = new THREE.Vector3(0, -1, 0), qi = new THREE.Quaternion(), q = new THREE.Quaternion(), qk = new THREE.Quaternion(), ID = new THREE.Quaternion(), d = new THREE.Vector3(), t = new THREE.Vector3();
  function piega(g, punti) {
    const a = g.attributes.position;
    punti.forEach((v, i) => {
      const k = ps(-1.2, -2.35, v.y);
      if (k <= 0) { a.setXYZ(i, v.x, v.y, v.z); return; }
      t.copy(v).sub(POLSO).applyQuaternion(qk.slerpQuaternions(ID, q, k)).add(POLSO); a.setXYZ(i, t.x, t.y, t.z);
    });
    a.needsUpdate = true;
  }
  return {
    g: mano, pelle,
    // verso: dove va l'avambraccio, nello spazio della roncola
    braccio(verso) { d.copy(verso).applyQuaternion(qi.copy(mano.quaternion).invert()).normalize(); q.setFromUnitVectors(GIU, d); piega(gp, base); piega(gb, bb); }
  };
}
