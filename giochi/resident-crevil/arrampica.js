/* Papi che si arrampica (Leo, 26/12: "gattonare sulle pareti", colonne, lampadario).
   Il corpo sta in un centro `c` con un suo alto `n` (via dalla superficie) e un suo avanti `f`, in qualunque verso; mani e
   piedi si piantano sulla superficie e fanno un passo alla volta, a coppie in diagonale, piegando gomiti e ginocchia da soli.
   La testa resta girata verso di te, qualunque cosa faccia il corpo. Dove andare lo decide boss.js. */
export const ALTO = 0.91;   // quanto sta il corpo sopra la superficie

export function creaRagno(THREE, { papi, ossa, puntaOsso, testaVerso, tocco }) {
  const V = () => new THREE.Vector3(), v = V(), w = V(), r = V(), dir = V(), perp = V(), polo = V(), casa = V(), pa = V(), pb = V(), pc = V(), m4 = new THREE.Matrix4(), qv = new THREE.Quaternion();
  // [osso alto, basso, punta, dita, lato, quanto avanti, quanto di lato, coppia]
  const ARTI = [
    ['LeftArm', 'LeftForeArm', 'LeftHand', 'LeftHandMiddle1', 1, 0.69, 0.55, 0], ['RightArm', 'RightForeArm', 'RightHand', 'RightHandMiddle1', -1, 0.69, 0.55, 1],
    ['LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 1, -0.22, 1.05, 1], ['RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase', -1, -0.22, 1.05, 0]
  ].map(([alto, basso, punta, dita, lato, av, la, coppia]) => ({ alto, basso, punta, dita, lato, av, la, coppia, p: V(), da: V(), a: V(), n: V(), t: -1, dura: 0.15, piantato: false }));
  const R = { c: V(), n: new THREE.Vector3(0, 1, 0), f: new THREE.Vector3(0, 0, 1), q: new THREE.Quaternion(), vel: V(), prima: V(), su: null, fuori: null, passo: 0.55, attivo: false, testa: 0, k: 0 };

  function base(n, f, q) { r.crossVectors(n, f).normalize(); w.crossVectors(r, n); return q.setFromRotationMatrix(m4.makeBasis(r, n, w)); }
  function mezzo(out) { const O = ossa(papi); O.Hips.getWorldPosition(out); O.Spine2.getWorldPosition(w); return out.add(w).multiplyScalar(0.5); }
  // si stacca da dov'è: il centro parte dal corpo com'è adesso
  function prendi() {
    papi.g.updateMatrixWorld(true); mezzo(R.c); R.prima.copy(R.c); R.vel.set(0, 0, 0); R.q.copy(papi.g.quaternion);
    R.n.set(0, 1, 0).applyQuaternion(R.q); R.f.set(0, 0, 1).applyQuaternion(R.q); R.attivo = true; R.su = null; R.testa = 0; R.k = 0;
    const O = ossa(papi); for (const a of ARTI) { O[a.punta].getWorldPosition(a.p); a.t = -1; a.piantato = true; }
  }
  // gomito e ginocchio: due ossa, un bersaglio e da che parte si piegano
  function piega(A, B, C, meta, verso) {
    A.getWorldPosition(pa); B.getWorldPosition(pb); C.getWorldPosition(pc);
    const la = pa.distanceTo(pb), lb = pb.distanceTo(pc); dir.subVectors(meta, pa); const d = Math.max(Math.abs(la - lb) * 1.1 + 0.05, Math.min(dir.length(), (la + lb) * 0.995)); dir.normalize();
    perp.copy(verso).addScaledVector(dir, -verso.dot(dir)); if (perp.lengthSq() < 1e-4) perp.copy(R.n); perp.normalize();
    const co = Math.max(-1, Math.min(1, (la * la + d * d - lb * lb) / (2 * la * d))), si = Math.sqrt(1 - co * co);
    for (let k = 0; k < 4; k++) {   // il gomito dentro a qualcosa? gira attorno alla linea spalla-mano finché ne esce
      pb.copy(pa).addScaledVector(dir, la * co).addScaledVector(perp, la * si);
      if (!R.fuori || !R.fuori(pb, 0.2, w)) break;
      perp.multiplyScalar(Math.max(0.05, la * si)).addScaledVector(w, 1.6); perp.addScaledVector(dir, -perp.dot(dir)); if (perp.lengthSq() < 1e-5) perp.copy(R.n); perp.normalize();
    }
    puntaOsso(A, B, v.copy(dir).multiplyScalar(co).addScaledVector(perp, si));
    B.getWorldPosition(pb); puntaOsso(B, C, v.copy(pa).addScaledVector(dir, d).sub(pb));
  }
  /* su(casa, arto, out p, out n): dove tocca un arto che vorrebbe stare in `casa`; null = in volo, gli arti stanno aperti.
     fissi: gli arti seguono il punto (il lampadario che dondola) invece di fare i passi */
  function aggiorna(dt) {
    const g = papi.g, O = ossa(papi); dt = Math.max(dt, 1e-4);
    R.vel.subVectors(R.c, R.prima).divideScalar(dt); if (R.vel.length() > 25) R.vel.set(0, 0, 0); R.prima.copy(R.c);
    base(R.n, R.f, qv); R.q.slerp(qv, 1 - Math.exp(-dt * (R.su ? 12 : 9)));
    g.quaternion.copy(R.q); g.position.set(0, 0, 0); g.updateMatrixWorld(true);
    mezzo(casa); g.position.copy(R.c).sub(casa); g.updateMatrixWorld(true);
    const n = R.nv || (R.nv = V()), f = R.fv || (R.fv = V()), l = R.lv || (R.lv = V());
    n.set(0, 1, 0).applyQuaternion(R.q); f.set(0, 0, 1).applyQuaternion(R.q); l.set(1, 0, 0).applyQuaternion(R.q);
    R.k = Math.min(1, R.k + dt * 7);
    const vel = R.vel.length();
    for (const a of ARTI) {
      if (!O[a.alto] || !O[a.punta]) continue;
      O[a.alto].getWorldPosition(casa); casa.addScaledVector(f, a.av).addScaledVector(l, a.la * a.lato);
      if (!R.su) {   // in volo: braccia avanti e gambe raccolte, sotto di sé
        casa.addScaledVector(n, -0.38); a.p.lerp(casa, 1 - Math.exp(-dt * 16)); if (R.fuori && R.fuori(a.p, 0.24, w)) a.p.add(w); a.piantato = false; a.n.copy(n); a.t = -1;
      } else {
        R.su(casa, a, v, a.n);
        if (R.fissi) { a.p.lerp(v, a.piantato ? 1 : 1 - Math.exp(-dt * 22)); if (a.p.distanceTo(v) < 0.1) a.piantato = true; }
        else if (a.t < 0) {
          const lontano = a.p.distanceTo(v), libero = !ARTI.some(b => b !== a && b.t >= 0 && b.coppia !== a.coppia);
          if (!a.piantato || lontano > 1.5 || (lontano > R.passo && libero)) { a.t = 0; a.da.copy(a.p); a.dura = a.piantato ? Math.max(0.08, Math.min(0.2, 0.75 / Math.max(1, vel))) : 0.09; }
        }
        if (a.t >= 0) {   // il passo: verso dove sarà la sua casa quando tocca
          a.t += dt; const k = Math.min(1, a.t / a.dura), e = k * k * (3 - 2 * k);
          a.a.copy(v).addScaledVector(R.vel, Math.min(0.1, a.dura * 0.6)); R.su(a.a, a, a.a, a.n);
          a.p.lerpVectors(a.da, a.a, e).addScaledVector(n, Math.sin(Math.PI * k) * 0.28);
          if (k >= 1) { a.t = -1; a.piantato = true; a.p.copy(a.a); tocco(a.p, vel); }
        }
      }
      const gamba = a.av < 0;
      polo.copy(n).multiplyScalar(gamba ? 0.9 : 1).addScaledVector(l, a.lato * (gamba ? 0.9 : 0.55)).addScaledVector(f, gamba ? 0.5 : -0.25);
      casa.copy(a.p); if (R.k < 1) { O[a.punta].getWorldPosition(w); casa.lerpVectors(w, a.p, R.k); }
      piega(O[a.alto], O[a.basso], O[a.punta], casa, polo);
      const dita = O[a.dita] || O[a.punta].children.find(c => c.isBone);
      if (dita && R.su) puntaOsso(O[a.punta], dita, v.copy(f).multiplyScalar(gamba ? 0.5 : 0.8).addScaledVector(l, a.lato * 0.45).addScaledVector(a.n, gamba ? 0.1 : 0.05), 0.9);
    }
    R.testa = Math.min(0.92, R.testa + dt * 2.5); testaVerso(0.12, R.testa);
    g.updateMatrixWorld(true);
  }
  return Object.assign(R, { prendi, aggiorna, base, ARTI, azzera() { R.k = 0; for (const a of ARTI) a.piantato = false; } });
}
