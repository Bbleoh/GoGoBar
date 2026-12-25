/* I feticci (Leo, 25/12): copie di Papi ferme e innocue. Si vedono solo nella luce di un lampo o, sbiadite, dentro la
   nebbia fitta. Non hanno gli occhi verdi: quelli (e il fischio) sono solo di Papi vero.
   La posa si congela una volta sola dal modello di Papi, poi sono mesh normali: niente scheletri da animare. */
export function creaFeticci(THREE, { scena, papi, recita, posto, quota, nebbia, ps1 }) {
  const POSE = [['salto', 0], ['avanza', 0.35], ['urlo', 0.6]];
  const v = new THREE.Vector3(), pose = POSE.map(congela).filter(Boolean), tutti = [];
  function congela([nome, k]) {
    const a = recita(papi, nome, true, 0); if (!a) return null;
    const g = papi.g, p0 = g.position.clone(), r0 = g.rotation.clone();
    for (const n in papi.az) if (papi.az[n] !== a) papi.az[n].stop();
    a.time = a.getClip().duration * k; a.paused = true; papi.mixer.update(0);
    g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true);
    const pos = [];
    papi.corpo.traverse(o => {
      if (!o.isSkinnedMesh) return;
      o.skeleton.update();
      const ix = o.geometry.index, n = ix ? ix.count : o.geometry.attributes.position.count;
      for (let i = 0; i < n; i++) { o.getVertexPosition(ix ? ix.getX(i) : i, v).applyMatrix4(o.matrixWorld); pos.push(v.x, v.y, v.z); }
    });
    g.position.copy(p0); g.rotation.copy(r0); g.updateMatrixWorld(true);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeBoundingSphere();
    return geo;
  }
  if (pose.length) for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(pose[0], ps1(new THREE.MeshBasicMaterial({ color: 0, fog: false, transparent: true, opacity: 0 })));
    m.visible = false; scena.add(m); tutti.push({ m, t: -1, dura: 0, lampo: false });
  }
  const nero = new THREE.Color(0x020303);
  let prossimo = 0;
  function metti(dmin, dmax, apertura, dura, lampo) {
    const f = tutti.find(o => o.t < 0), q = f && posto(dmin, dmax, apertura); if (!q) return;
    f.m.geometry = pose[Math.random() * pose.length | 0];
    f.m.position.set(q.x, quota(q.x, q.z), q.z); f.m.rotation.y = Math.atan2(q.io.x - q.x, q.io.z - q.z) + (Math.random() - 0.5) * 0.5;
    f.t = 0; f.dura = dura; f.lampo = lampo;
  }
  return {
    tutti,
    // un lampo: da uno a tre, sparsi davanti a te; durano quanto la luce
    lampo() { const n = Math.random() < 0.25 ? 0 : 1 + (Math.random() * 2.4 | 0); for (let i = 0; i < n; i++) metti(11, 27, 0.6, 0.45, true); },
    pulisci() { for (const f of tutti) { f.t = -1; f.m.visible = false; } },
    aggiorna(dt, { io, luce, fitta }) {
      if (fitta > 0.55 && (prossimo -= dt) <= 0) { prossimo = 7 + Math.random() * 9; metti(9, 15, 0.7, 3 + Math.random() * 2.5, false); }
      for (const f of tutti) {
        if (f.t < 0) continue;
        f.t += dt;
        const d = Math.hypot(f.m.position.x - io.x, f.m.position.z - io.z);
        if (!f.lampo && (d < 6 || fitta < 0.4)) f.dura = Math.min(f.dura, f.t + 0.7);   // gli vai incontro: non c'è più
        const k = f.lampo ? (luce > 0.12 ? 1 : 0) : Math.max(0, Math.min(1, f.t / 1.4, (f.dura - f.t) / 0.7));
        if (f.t >= f.dura) { f.t = -1; f.m.visible = false; continue; }
        f.m.visible = k > 0; if (!k) continue;
        const M = f.m.material;
        M.opacity = k; M.color.copy(nero).lerp(scena.fog.color, nebbia(d));
      }
    },
  };
}
