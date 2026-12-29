/* Le cose nascoste (Leo, 29/12): il maneki neko dipinto sotto l'arco di un ponte dove non ci sono Polaroid, e la statua
   d'oro di Guerrino nella corte chiusa fra le case di Capricchia. */
import { mergeGeometries } from './lib/addons/utils/BufferGeometryUtils.js';

// la corte in mezzo alle case, e la fessura fra i muri che ci porta: lì ti fai stretto
export const CORTE = { x: -143.95, z: 204.75, da: [-153.2, 208.5], a: [-145.3, 203.9] };
export function fessura(x, z) {
  const [ax, az] = CORTE.da, [bx, bz] = CORTE.a, dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - t * dx, z - az - t * dz) < 0.8;
}

/* p = il ponte, arco = arcoP(p). La parete dell'arco è curva: il disegno è una striscia che la segue */
export function creaGraffito(THREE, { scena, ps1, p, arco, quota }) {
  const { R, cy } = arco, S = 1, L = 2, ALTO = L * 560 / 480, NU = 8, NV = 10, B = 0;
  const punto = (ang, b, d) => { const a = p.aQ + S * Math.cos(ang) * (R - d); return [p.x + p.rx * a - p.rz * b, cy + Math.sin(ang) * (R - d), p.z + p.rz * a + p.rx * b]; };
  // si parte appena sopra il fango della sponda
  let base = 0; for (let h = 0.3; h < 3; h += 0.03) { base = Math.asin(Math.min(1, (p.acqua + h - cy) / R)); const [x, y, z] = punto(base, B, 0.1); if (y > quota(x, z) + 0.25) break; }
  const pos = [], uv = [], ind = [];
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
    const b = B + (i / NU - 0.5) * L; pos.push(...punto(base + j / NV * ALTO / R, b, 0.025)); uv.push(S > 0 ? i / NU : 1 - i / NU, j / NV);
    if (i < NU && j < NV) { const q = j * (NU + 1) + i; ind.push(q, q + 1, q + NU + 1, q + 1, q + NU + 2, q + NU + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ind); g.computeVertexNormals();
  const t = new THREE.TextureLoader().load('texture/ps1/graffito.png'); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  const m = new THREE.Mesh(g, ps1(new THREE.MeshLambertMaterial({ map: t, color: 0xa8a49c, transparent: true, alphaTest: 0.1, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide }))); scena.add(m);
  const c = punto(base + ALTO / R / 2, B, 0); return { m, x: c[0], y: c[1], z: c[2] };
}

/* Guerrino vero, messo in posa (la roncola al cielo) e colato in oro: una maglia ferma, senza ossa */
export function creaStatua(THREE, { scena, ps1, quota, guerrino, aggiungiTronco, texPietra }) {
  const c = guerrino.corpo, osso = n => c.getObjectByName(n), prima = [], V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
  c.traverse(o => { if (o.isBone) prima.push([o, o.quaternion.clone(), o.position.clone()]); });
  const g0 = guerrino.g, pg = [g0.position.clone(), g0.rotation.clone()]; g0.position.set(0, 0, 0); g0.rotation.set(0, 0, 0);
  guerrino.az.cammina.reset().play(); guerrino.mixer.setTime(guerrino.tFermo || 0); g0.updateMatrixWorld(true);
  // gira l'osso finché quello dopo sta nella direzione voluta (assi: x a sinistra sua, y su, z davanti)
  const punta = (n, figlio, x, y, z) => {
    const o = osso(n), a = o.getWorldPosition(V()), b = osso(figlio).getWorldPosition(V()).sub(a).normalize(), q = Q().setFromUnitVectors(b, V().set(x, y, z).normalize());
    const w = o.getWorldQuaternion(Q()).premultiply(q), pa = o.parent.getWorldQuaternion(Q()).invert(); o.quaternion.copy(pa.multiply(w)); o.updateMatrixWorld(true);
  };
  punta('Spine1', 'Spine2', 0, 1, -0.1); punta('Neck', 'Head', -0.05, 1, 0.02);
  // il giro del braccio attorno a sé stesso, un po' per osso come fa un braccio vero: il palmo finisce verso la testa
  const torci = (n, figlio, ang) => {
    const o = osso(n), asse = osso(figlio).getWorldPosition(V()).sub(o.getWorldPosition(V())).normalize(), w = o.getWorldQuaternion(Q()).premultiply(Q().setFromAxisAngle(asse, ang));
    o.quaternion.copy(o.parent.getWorldQuaternion(Q()).invert().multiply(w)); o.updateMatrixWorld(true);
  };
  punta('RightArm', 'RightForeArm', -0.55, 1, 0.1); torci('RightArm', 'RightForeArm', 0.9); punta('RightForeArm', 'RightHand', -0.05, 1, 0.12); torci('RightForeArm', 'RightHand', 1.3); punta('RightHand', 'RightHandMiddle1', 0.1, 1, 0.1); torci('RightHand', 'RightHandMiddle1', 0.75);
  punta('LeftArm', 'LeftForeArm', 0.75, -0.75, -0.25); punta('LeftForeArm', 'LeftHand', -0.75, -0.35, 0.45);   // la sinistra sul fianco
  punta('LeftUpLeg', 'LeftLeg', 0.16, -1, 0.22); punta('LeftLeg', 'LeftFoot', 0.04, -1, 0); punta('RightUpLeg', 'RightLeg', -0.2, -1, -0.1); punta('RightLeg', 'RightFoot', -0.06, -1, -0.12);
  for (const n of ['Left', 'Right']) punta(n + 'Foot', n + 'ToeBase', n === 'Left' ? 0.15 : -0.25, -0.35, 1);
  const pezzi = [], v = V();
  // la lama esce dalla parte del pollice (Leo, 29/12): col braccio alzato guarda indietro, col filo in su pronto a calare
  const ferro = guerrino.roncola, r0 = ferro && [ferro.quaternion.clone(), ferro.visible];
  if (ferro) { ferro.visible = true; ferro.rotation.z += 0.12; ferro.rotateY(Math.PI); }
  c.updateMatrixWorld(true);
  c.traverse(o => {
    if (!o.isMesh) return;
    const g = o.geometry, P = g.attributes.position, out = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); if (o.isSkinnedMesh) o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld); out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z; }
    const n = new THREE.BufferGeometry(); n.setAttribute('position', new THREE.BufferAttribute(out, 3)); if (g.index) n.setIndex(g.index.clone()); pezzi.push(n.index ? n.toNonIndexed() : n);
  });
  for (const [o, q, p] of prima) { o.quaternion.copy(q); o.position.copy(p); }
  if (ferro) { ferro.quaternion.copy(r0[0]); ferro.visible = r0[1]; }
  guerrino.mixer.stopAllAction(); g0.position.copy(pg[0]); g0.rotation.copy(pg[1]);
  const figura = mergeGeometries(pezzi); figura.computeVertexNormals(); figura.computeBoundingBox();
  const terra = quota(CORTE.x, CORTE.z), st = new THREE.Group(); figura.translate(0, -figura.boundingBox.min.y, 0);
  // oro: Phong, che alla torcia brilla
  const oro = ps1(new THREE.MeshPhongMaterial({ color: 0x8f5f12, specular: 0x8a6a30, shininess: 34, emissive: 0x1e1202, flatShading: true }));
  const H = 0.78, LATO = 0.86, corpo = new THREE.Mesh(figura, oro); corpo.position.y = H; st.add(corpo);
  const pietra = ps1(new THREE.MeshLambertMaterial({ map: texPietra, color: 0x9a948a }));
  const blocco = (l, h, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(l, h, l), pietra); m.position.y = y + h / 2; st.add(m); };
  blocco(LATO + 0.16, 1.2, -1.08); blocco(LATO, H - 0.2, 0.12); blocco(LATO + 0.1, 0.08, H - 0.08);
  // la lapide
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160; const k = cv.getContext('2d');
  k.fillStyle = '#8f8878'; k.fillRect(0, 0, 256, 160); for (let i = 0; i < 900; i++) { k.fillStyle = `rgba(${i % 2 ? '60,54,44' : '240,236,224'},.12)`; k.fillRect(Math.random() * 256, Math.random() * 160, 3, 2); }
  k.strokeStyle = '#5b5344'; k.lineWidth = 3; k.strokeRect(7, 7, 242, 146); k.fillStyle = '#17130c'; k.textAlign = 'center'; k.font = 'bold 23px Georgia, "Times New Roman", serif';
  ['Un grande eroe', 'di Capricchia', 'ci ha salvati', "dall'altra bestia"].forEach((r, i) => k.fillText(r, 128, 45 + i * 31));
  const tl = new THREE.CanvasTexture(cv); tl.colorSpace = THREE.SRGBColorSpace; tl.magFilter = THREE.NearestFilter; tl.minFilter = THREE.LinearFilter; tl.generateMipmaps = false;
  const lapide = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.475), ps1(new THREE.MeshLambertMaterial({ map: tl }))); lapide.position.set(0, 0.41, LATO / 2 + 0.012); st.add(lapide);
  st.position.set(CORTE.x, terra, CORTE.z); st.rotation.y = Math.atan2(-2.6, -0.75); scena.add(st);
  aggiungiTronco({ x: CORTE.x, z: CORTE.z, r: 0.4, basso: true });
  return st;
}
