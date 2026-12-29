/* Le mani quando ti arrampichi o caschi dal Greppo (Leo, 25/12): il telefono resta nella sinistra a faccia in giù (vedi
   il dorso della mano), la roncola nella destra a faccia in giù, e si sale a gomitate: una mano si allunga e si pianta,
   il corpo le passa accanto e l'avambraccio si mette di traverso.
   Tutto è nello spazio della camera: n = fuori dalla roccia, u = in su lungo la roccia. Qui c'è solo il gesto. */
const dolce = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const LONTANO = 0.44, LARGO = 0.17, CORSA = 0.17, ALLUNGA = 0.3;   // metri; ALLUNGA = parte del giro in cui la mano è per aria

export function creaManiGreppo(THREE, camera) {
  const V = () => new THREE.Vector3();
  const n = V(), u = V(), lat = V(), d = V(), p = V(), e = V(), x = V(), y = V(), z = V(), b = V(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), qi = new THREE.Quaternion();
  const M = { k: 0, presa: 0, stato: '', T: 0, gx: 0, gz: -1, p: 3 };
  // cosa sta succedendo: stato '' (niente), 'parete', 'vuoto', 'presa'
  M.aggiorna = (dt, stato, o = {}) => {
    if (stato) { M.stato = stato; Object.assign(M, o); }
    if (M.stato === 'parete' || M.stato === 'scivola') {
      const l = Math.hypot(M.p, 1); qi.copy(camera.quaternion).invert();
      n.set(-M.gx * M.p / l, 1 / l, -M.gz * M.p / l).applyQuaternion(qi); u.set(M.gx / l, M.p / l, M.gz / l).applyQuaternion(qi);
      // un po' girate verso l'occhio: se guardi di sbieco si vedono di dorso lo stesso, non di taglio
      if (n.z > -0.2) { n.z += 0.8; n.normalize(); u.addScaledVector(n, -u.dot(n)); u.x *= 0.5; u.addScaledVector(n, -u.dot(n)).normalize(); }
    } else { n.set(0, 0.3, 0.954); u.set(0, 0.954, -0.3); }
    d.set(0, -0.2, -0.98); M.vede = -d.dot(n);
    const ob = stato && M.vede > 0.12 ? 1 : 0;
    M.k += (ob - M.k) * Math.min(1, dt * (ob ? 11 : 7)); if (!ob && M.k < 0.01) { M.k = 0; if (!stato) M.stato = ''; }
    lat.crossVectors(u, n);
  };
  // dove sta la mano s (-1 sinistra, 1 destra): p, dita verso e
  function mano(s) {
    let h, alza = 0, gom;
    if (M.stato === 'presa') {   // il bordo è lì: ci piombano sopra insieme, poi ti tiri su di gomiti
      const giu = dolce((M.T - 0.4 - (s > 0 ? 0.12 : 0)) / 0.9);
      h = 0.2 * dolce(M.T / 0.16) - 0.36 * giu; alza = 0.1 * (1 - dolce(M.T / 0.2)); gom = giu;
    } else {
      let f = M.presa / 2 + (s > 0 ? 0.5 : 0); f -= Math.floor(f);
      const su = f < ALLUNGA, k = su ? dolce(f / ALLUNGA) : (f - ALLUNGA) / (1 - ALLUNGA);
      h = su ? -CORSA + 2 * CORSA * k : CORSA - 2 * CORSA * k; alza = su ? Math.sin(Math.PI * f / ALLUNGA) * 0.09 : 0; gom = su ? 1 - k : dolce(k);
      if (M.stato === 'vuoto') { alza += 0.03; gom *= 0.3; h *= 1.3; }
    }
    const t = Math.min(0.62, LONTANO / Math.max(0.35, M.vede));
    p.copy(d).multiplyScalar(t).addScaledVector(lat, s * (LARGO - 0.035 * gom)).addScaledVector(u, h).addScaledVector(n, alza);
    const a = gom * 0.75;
    e.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(lat, -s * Math.sin(a));
    return gom;
  }
  const metti = g => { m4.makeBasis(x, y, z); q.setFromRotationMatrix(m4); g.position.lerp(p, M.k); g.quaternion.slerp(q, M.k); };
  // dopo che animaTelefono ha messo il telefono al suo posto
  M.telefono = g => { if (!M.k) return; mano(-1); z.copy(n).negate(); y.copy(e); x.crossVectors(y, z); metti(g); };
  // idem per la roncola: il manico di traverso, il filo verso la roccia
  M.roncola = g => {
    if (!M.k) return; mano(1);
    z.copy(n); b.crossVectors(e, n); x.copy(e).multiplyScalar(0.72).addScaledVector(b, 0.69).normalize(); y.crossVectors(z, x); metti(g);
  };
  return M;
}
