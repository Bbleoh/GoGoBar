/* Le braccia in prima persona: braccio intero (dalla spalla alle dita) con le ossa, da modelli/braccio.glb (MakeHuman, CC0).
   La spalla sta dietro l'occhio: gomito e avambraccio li trova la cinematica inversa, così l'attacco del braccio
   non entra mai nell'inquadratura. Il modello è un braccio destro; la sinistra è la stessa, specchiata.
   Le ossa non hanno rotazioni proprie: ogni giro si scrive negli assi del modello.
   La luce (LUCE) è quella del posto dove sei, con la stessa formula degli alberi: cielo, luna, torcia, schermo. */
const DITA = ['indice', 'medio', 'anulare', 'mignolo'];

export function creaLuce(THREE) {
  const C = () => ({ value: new THREE.Color(0) }), V = (x, y, z) => ({ value: new THREE.Vector3(x, y, z) });
  // tutto nello spazio della camera: su = l'alto del mondo, luna = da dove viene
  return { cielo: C(), terra: C(), lunaC: C(), torciaC: C(), schermoC: C(), su: V(0, 1, 0), luna: V(0, 1, 0), schermo: V(-0.15, -0.1, -0.2) };
}
function shaderLuce(L, specchio) {
  return sh => {
    for (const k in L) sh.uniforms['m_' + k] = L[k];
    sh.vertexShader = 'varying vec3 vMP, vMN;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_SKINNING\n#else\n\tvMN = normalMatrix * normal;\n#endif')
      .replace('#include <skinning_vertex>', `#include <skinning_vertex>
	#ifdef USE_SKINNING
	{ mat4 sm = skinWeight.x * boneMatX + skinWeight.y * boneMatY + skinWeight.z * boneMatZ + skinWeight.w * boneMatW; vMN = normalMatrix * (bindMatrixInverse * sm * bindMatrix * vec4(normal, 0.0)).xyz; }
	#endif`)
      .replace('#include <project_vertex>', '#include <project_vertex>\n\tvMP = mvPosition.xyz;');
    sh.fragmentShader = 'varying vec3 vMP, vMN; uniform vec3 m_cielo, m_terra, m_lunaC, m_torciaC, m_schermoC, m_su, m_luna, m_schermo;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
	{
		vec3 n = normalize(vMN)${specchio ? '' : ''}; if (dot(n, vMP) > 0.0) n = -n;
		vec3 luce = mix(m_terra, m_cielo, dot(n, m_su) * 0.5 + 0.5) + m_lunaC * max(0.0, dot(n, m_luna));
		// la torcia non illumina la mano: è il bosco davanti che rimanda la luce, da davanti e un po' da sotto
		luce += m_torciaC * (0.25 + 0.75 * max(0.0, dot(n, normalize(vec3(0.0, -0.25, -0.9))))) * smoothstep(0.05, 0.5, -vMP.z);
		vec3 d = m_schermo - vMP; float q = dot(d, d);
		luce += m_schermoC * max(0.0, dot(n, d / sqrt(q)) * 0.8 + 0.2) / (1.0 + q * 60.0);
		diffuseColor.rgb *= luce * 0.3183;
	}`);
  };
}
// pelle, stoffa o ferro sotto la luce del posto; ps1 = lo shader dei pixel della tela dove sta
export function materiale(THREE, LUCE, ps1, o = {}) {
  const m = new THREE.MeshBasicMaterial({ fog: false, side: THREE.DoubleSide, ...o }), l = shaderLuce(LUCE);
  m.onBeforeCompile = sh => { l(sh); ps1?.(sh); }; m.customProgramCacheKey = () => 'mani' + (ps1?.name || '') + !!o.vertexColors;
  return m;
}

function tela(THREE, w, h, f) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; let s = 11; f(c.getContext('2d'), w, h, () => (s = (s * 16807) % 2147483647) / 2147483647);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

export function creaBraccio(THREE, modello, LUCE, ps1) {
  let pelle0 = null; modello.traverse(o => { if (o.isSkinnedMesh) pelle0 = o; });
  const sk = pelle0.skeleton, nomi = sk.bones.map(b => b.name), bind = {}; sk.boneInverses.forEach((m, i) => { bind[nomi[i]] = new THREE.Vector3().setFromMatrixPosition(m).negate(); });
  // copia tutta mia: il modello caricato serve per tutt'e due le braccia
  const ossa = {}; sk.bones.forEach(b => { const o = ossa[b.name] = new THREE.Bone(); o.name = b.name; o.position.copy(b.position); });
  sk.bones.forEach(b => { if (ossa[b.parent?.name]) ossa[b.parent.name].add(ossa[b.name]); });
  const scheletro = new THREE.Skeleton(nomi.map(n => ossa[n]), sk.boneInverses.map(m => m.clone()));
  const g = new THREE.Group(); g.add(ossa.spalla);
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
  const aggiungi = (geo, mat) => { const m = new THREE.SkinnedMesh(geo, mat); m.frustumCulled = false; m.bind(scheletro, new THREE.Matrix4()); g.add(m); return m; };

  /* gli assi della mano: f = verso le dita, k = dall'indice al mignolo, n = fuori dal palmo */
  const f = bind.medio1.clone().sub(bind.polso).normalize(), k = bind.mignolo1.clone().sub(bind.indice1); k.addScaledVector(f, -k.dot(f)).normalize();
  const n = V().crossVectors(f, k); { const c = bind.medio3.clone().sub(bind.medio1); if (n.dot(c) < 0) n.negate(); }
  const ASSI = { f, k, n };
  // ogni dito si piega attorno al suo asse
  const asse = {}; for (const d of DITA) { const v = bind[d + '2'].clone().sub(bind[d + '1']).normalize(); asse[d] = V().crossVectors(v, n).normalize(); }
  const vp = bind.pollice3.clone().sub(bind.pollice2).normalize();
  asse.pollice = V().crossVectors(vp, n.clone().addScaledVector(k, 0.9).normalize()).normalize(); asse.opponi = f.clone(); asse.allarga = n.clone();

  /* i pezzi: pelle nuda, manica (l'avambraccio gonfiato di un dito), guanto */
  const geo = pelle0.geometry, P = geo.attributes.position, N = geo.attributes.normal, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight, I = geo.index.array;
  const polsoN = nomi.indexOf('polso'), peso = i => { let s = 0; for (let c = 0; c < 4; c++) if (SI.getComponent(i, c) >= polsoN) s += SW.getComponent(i, c); return s; };
  const asseB = bind.polso.clone().sub(bind.gomito).normalize(), lungo = i => V().fromBufferAttribute(P, i).sub(bind.polso).dot(asseB);   // metri oltre il polso (meno = verso il gomito)
  function pezzo(tieni, gonfia, metri) {
    const ind = []; for (let i = 0; i < I.length; i += 3) if (tieni(I[i]) && tieni(I[i + 1]) && tieni(I[i + 2])) ind.push(I[i], I[i + 1], I[i + 2]);
    const q = geo.clone(); q.setIndex(ind);
    if (gonfia) { const p = q.attributes.position = P.clone(), v = V(), m = V(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).addScaledVector(m.fromBufferAttribute(N, i), gonfia(i)); p.setXYZ(i, v.x, v.y, v.z); } }
    if (metri) {   // la stoffa: cilindro attorno all'avambraccio
      const uv = new Float32Array(P.count * 2), u = n.clone(), w = V().crossVectors(asseB, u).normalize(), v = V();
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).sub(bind.polso); uv[i * 2] = Math.atan2(v.dot(u), v.dot(w)) / 6.2832 * 2; uv[i * 2 + 1] = v.dot(asseB) * metri; }
      q.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
    return q;
  }
  const mat = o => materiale(THREE, LUCE, ps1, o);
  const mappa = pelle0.material.map; mappa.magFilter = mappa.minFilter = THREE.NearestFilter; mappa.generateMipmaps = false;
  const stoffa = tela(THREE, 64, 64, (c, w, h, r) => { c.fillStyle = '#4a5140'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = 0.75 + 0.25 * ((x + y) % 4 < 2) + (r() - 0.5) * 0.25; c.fillStyle = `rgb(${74 * v | 0},${81 * v | 0},${62 * v | 0})`; c.fillRect(x, y, 1, 1); } for (let i = 0; i < 7; i++) { c.fillStyle = 'rgba(20,20,12,.35)'; c.fillRect(r() * w, r() * h, 12 + r() * 20, 2); } });
  const cuoio = tela(THREE, 64, 64, (c, w, h, r) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = 0.8 + r() * 0.35; c.fillStyle = `rgb(${128 * v | 0},${98 * v | 0},${62 * v | 0})`; c.fillRect(x, y, 1, 1); } for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(40,24,12,.4)'; c.fillRect(r() * w, r() * h, 2 + r() * 7, 1 + r() * 4); } });
  const VESTI = {
    nuda: [[geo, mat({ map: mappa })]],
    manica: [[pezzo(i => lungo(i) > -0.075), mat({ map: mappa })],
      [pezzo(i => lungo(i) < -0.028, i => 0.009 + 0.0035 * Math.sin(lungo(i) * 95) + (lungo(i) > -0.055 ? 0.003 : 0), 6), mat({ map: stoffa })]],
    guanti: [[pezzo(i => lungo(i) > -0.06, i => 0.0022 + (peso(i) < 0.7 ? 0.004 : 0), 9), mat({ map: cuoio })],
      [pezzo(i => lungo(i) < -0.035, i => 0.0085 + 0.003 * Math.sin(lungo(i) * 95), 6), mat({ map: stoffa })]]
  };
  const pezzi = {}; for (const v in VESTI) pezzi[v] = VESTI[v].map(([q, m]) => { const x = aggiungi(q, m); x.visible = v === 'manica'; return x; });

  /* mettere il braccio: spalla, polso e gomito in un colpo */
  const AB = bind.gomito.clone().sub(bind.spalla), BC = bind.polso.clone().sub(bind.gomito), a = AB.length(), b = BC.length(), cerniera = V().crossVectors(AB, BC).normalize();
  const M = new THREE.Matrix4(), t1 = V(), t2 = V(), t3 = V(), base = (d, h, q) => { t1.copy(d).normalize(); t2.copy(h).addScaledVector(t1, -h.dot(t1)).normalize(); t3.crossVectors(t1, t2); return q.setFromRotationMatrix(M.makeBasis(t1, t2, t3)); };
  const qA0 = base(AB, cerniera, Q()).invert(), qB0 = base(BC, cerniera, Q()).invert(), assB = BC.clone().normalize();
  const S = V(), E = V(), D = V(), H = V(), qs = Q(), qg = Q(), qt = Q(), qx = Q(), r = V();
  const B = { g, ossa, ASSI, bind, pezzi, veste(v) { for (const x in pezzi) for (const m of pezzi[x]) m.visible = x === v; } };
  // spalla, polso: punti; mano: come è girata (dagli assi del modello); gomito: da che parte sta
  B.metti = (spalla, polso, mano, gomito) => {
    S.copy(spalla); D.copy(polso).sub(S); let l = D.length();
    if (l > a + b - 0.004) { S.addScaledVector(D, (l - (a + b - 0.004)) / l); S.z = Math.max(S.z, 0.03); D.copy(polso).sub(S); l = Math.min(D.length(), a + b - 0.004); }
    D.normalize(); l = Math.max(l, 0.12);
    const c = (a * a + l * l - b * b) / (2 * l), h = Math.sqrt(Math.max(0, a * a - c * c));
    H.copy(gomito).addScaledVector(D, -gomito.dot(D)).normalize(); E.copy(S).addScaledVector(D, c).addScaledVector(H, h);
    r.crossVectors(H, D).negate(); t3.copy(E).sub(S); const ab = t3.clone(), bc = V().copy(polso).sub(E), cer = V().crossVectors(ab, bc); if (cer.lengthSq() < 1e-9) cer.copy(r); cer.normalize();
    base(ab, cer, qs).multiply(qA0); base(bc, cer, qg).multiply(qB0);
    // quanto gira il polso attorno all'avambraccio: metà lo fa l'avambraccio, come un braccio vero
    qx.copy(qg).invert().multiply(mano); const p = qx.x * assB.x + qx.y * assB.y + qx.z * assB.z; let ang = 2 * Math.atan2(p, qx.w); if (ang > Math.PI) ang -= 2 * Math.PI; if (ang < -Math.PI) ang += 2 * Math.PI;
    qt.setFromAxisAngle(assB, ang * 0.55);
    ossa.spalla.position.copy(S); ossa.spalla.quaternion.copy(qs);
    ossa.gomito.quaternion.copy(qs).invert().multiply(qg); ossa.torsione.quaternion.copy(qt);
    qx.copy(qg).multiply(qt).invert(); ossa.polso.quaternion.copy(qx).multiply(mano);
  };
  // dita: { indice: [nocca, mezzo, punta], ..., pollice: [opponi, allarga, piega1, piega2, piega3] } in radianti
  B.dita = o => {
    for (const d of DITA) if (o[d]) for (let i = 0; i < 3; i++) ossa[d + (i + 1)].quaternion.setFromAxisAngle(asse[d], o[d][i]);
    const p = o.pollice; if (p) { ossa.pollice1.quaternion.setFromAxisAngle(asse.opponi, p[0]).multiply(qx.setFromAxisAngle(asse.allarga, p[1])).multiply(qt.setFromAxisAngle(asse.pollice, p[2])); ossa.pollice2.quaternion.setFromAxisAngle(asse.pollice, p[3]); ossa.pollice3.quaternion.setFromAxisAngle(asse.pollice, p[4]); }
  };
  /* tenere una cosa: dove sta e come è girata nella mano (negli assi f, k, n dal polso) */
  B.presa = ({ centro, x, y }) => {
    const v = c => V().addScaledVector(f, c[0]).addScaledVector(k, c[1]).addScaledVector(n, c[2]);
    const Y = v(y).normalize(), X = v(x); X.addScaledVector(Y, -X.dot(Y)).normalize();
    const q = Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, V().crossVectors(X, Y))).invert(), c = v(centro);
    return { q, c };
  };
  const P0 = V(), QM = Q();
  // la cosa è in `pos`, girata `quat`: il polso va dove serve per tenerla
  B.tieni = (presa, pos, quat, spalla, gomito) => { QM.copy(quat).multiply(presa.q); P0.copy(presa.c).applyQuaternion(QM); P0.subVectors(pos, P0); B.metti(spalla, P0, QM, gomito); };
  return B;
}

const RONCOLA = { centro: [0.086, 0.008, 0.029], y: [0.35, -1, 0.05], x: [1, 0.3, 0.15],
  dita: { indice: [1.0, 1.25, 0.7], medio: [1.15, 1.35, 0.8], anulare: [1.2, 1.4, 0.8], mignolo: [1.25, 1.4, 0.8], pollice: [0.3, 0, 1.0, 0.9, 0.9] } };
const TELEFONO = { centro: [0.095, -0.006, 0.03], y: [0.68, -0.73, 0], x: [-0.73, -0.68, 0],
  dita: { indice: [-0.14, 0.15, 0.15], medio: [0.1, 1.0, 0.95], anulare: [0.14, 1.05, 0.95], mignolo: [0.18, 1.0, 0.95], pollice: [0.35, -0.05, 0.05, 0.15, 0.35] } };
// un foglio fra pollice e dita, preso dall'angolo in basso a destra: le dita dietro, il pollice davanti
const POLAROID = { centro: [0.17, 0.018, 0.03], y: [0.8, -0.6, 0], x: [-0.6, -0.8, 0],
  dita: { indice: [-0.4, 0.05, 0.05], medio: [-0.4, 0.03, 0.03], anulare: [-0.4, 0.05, 0.05], mignolo: [-0.35, 0.1, 0.1], pollice: [-0.5, 0.9, 0, 0, 0] } };
export const PRESE = { roncola: RONCOLA, telefono: TELEFONO, polaroid: POLAROID };
