/* I feticci (Leo, 25/12): copie di Papi ferme e innocue. Nella luce di un lampo è la
   sagoma netta, lontana; dentro la nebbia fitta si compone di fumo e si scompone nel vento (fumo.js). Non hanno gli occhi verdi: quelli (e il fischio) sono solo di Papi vero.
   La posa si congela una volta sola dal modello di Papi, poi sono mesh normali: niente scheletri da animare. */
import { creaFumo } from './fumo.js?v=2';
export function creaFeticci(THREE, { scena, papi, recita, posto, quota, nebbia, ps1, ossa, puntaOsso, scala }) {
  function raddrizza() {
    const O = ossa(papi), d = (x, y, z) => new THREE.Vector3(x, y, z);
    papi.g.updateMatrixWorld(true);
    puntaOsso(O.Hips, O.Spine, d(0, 1, 0)); puntaOsso(O.Spine, O.Neck, d(0, 1, 0)); puntaOsso(O.Neck, O.Head, d(0, 1, 0.12));
    for (const [n, s] of [['Left', 1], ['Right', -1]]) {
      puntaOsso(O[n + 'UpLeg'], O[n + 'Leg'], d(s * 0.07, -1, 0)); puntaOsso(O[n + 'Leg'], O[n + 'Foot'], d(s * 0.02, -1, 0)); puntaOsso(O[n + 'Foot'], O[n + 'ToeBase'], d(s * 0.15, -0.45, 1));
      puntaOsso(O[n + 'Arm'], O[n + 'ForeArm'], d(s * 0.16, -1, 0)); puntaOsso(O[n + 'ForeArm'], O[n + 'Hand'], d(s * 0.05, -1, 0.06));
    }
    papi.g.updateMatrixWorld(true);
    const y = Math.min(O.LeftFoot.getWorldPosition(v).y, O.RightFoot.getWorldPosition(v).y); papi.g.position.y -= y - 0.12; papi.g.updateMatrixWorld(true);
  }
  const v = new THREE.Vector3(), dritto = congela(), tutti = [];
  // dritto come un palo, gambe chiuse e braccia lungo i fianchi
  function congela() {
    const a = recita(papi, 'guardia', true, 0); if (!a) return null;
    const g = papi.g, p0 = g.position.clone(), r0 = g.rotation.clone();
    for (const n in papi.az) if (papi.az[n] !== a) papi.az[n].stop();
    a.time = 0; a.paused = true; papi.mixer.update(0);
    g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true);
    raddrizza();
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
  if (dritto) for (let i = 0; i < 2; i++) {
    const m = new THREE.Mesh(dritto, ps1(new THREE.MeshBasicMaterial({ color: 0, fog: false, transparent: true, opacity: 0 })));
    m.visible = false; scena.add(m); tutti.push({ m, t: -1, dura: 0 });
  }
  const nero = new THREE.Color(0x020303), colore = new THREE.Color(), fumo = dritto ? creaFumo(THREE, { scena, forma: dritto, scala }) : null;
  let prossimo = 12;
  const verso = q => Math.atan2(q.io.x - q.x, q.io.z - q.z);
  return {
    tutti, fumo,
    // un lampo: la sagoma netta, in piedi e lontana, che ti guarda; dura quanto la luce
    lampo() {
      if (!dritto || Math.random() < 0.6) return;   // di rado (Leo, 29/12)
      const f = tutti.find(o => o.t < 0), q = f && posto(18, 30, 0.6); if (!q) return;
      f.m.position.set(q.x, quota(q.x, q.z), q.z); f.m.rotation.y = verso(q); f.t = 0; f.dura = 0.45;
    },
    subito() { prossimo = 0; },   // per la pagina di prova
    pulisci() { for (const f of tutti) { f.t = -1; f.m.visible = false; } fumo?.ferma(); },
    aggiorna(dt, { io, occhio, luce, fitta, solo = true }) {   // solo = Papi vero non c'è: mai due insieme
      // nella nebbia: si compone di fumo, resta un attimo e il vento se lo porta
      if (fumo && fumo.t < 0 && solo && fitta > 0.55 && (prossimo -= dt) <= 0) {
        prossimo = 28 + Math.random() * 34; const q = posto(15, 22, 0.6);
        if (q) { const r = verso(q), s = Math.cos(r) * 0.93 + Math.sin(r) * 0.37 > 0 ? 1 : -1; fumo.parti(q.x, quota(q.x, q.z), q.z, r, Math.cos(r) * s, -Math.sin(r) * s); }   // il vento di traverso, dalla parte da cui tira stanotte
      }
      if (fumo && fumo.t >= 0) {
        const d = Math.hypot(fumo.position.x - io.x, fumo.position.z - io.z); if (d < 9 || fitta < 0.4 || !solo) fumo.sciogli();   // gli vai incontro: si disfa
        fumo.aggiorna(dt, colore.copy(nero).lerp(scena.fog.color, nebbia(d)), occhio);
      }
      for (const f of tutti) {
        if (f.t < 0) continue;
        f.t += dt; if (f.t >= f.dura) { f.t = -1; f.m.visible = false; continue; }
        f.m.visible = luce > 0.12; if (!f.m.visible) continue;
        const M = f.m.material; M.opacity = 1; M.color.copy(nero).lerp(scena.fog.color, nebbia(Math.hypot(f.m.position.x - io.x, f.m.position.z - io.z)));
      }
    },
  };
}
