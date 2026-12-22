/* Le pose fatte a mano di Caro (Leo, 22/12): il koala sull'albero e il salto giù.
   Caro ha solo le clip di ballo (balla1-3, windmill, girati, guardaDietro): sull'albero e nel salto le ossa
   le mette questo file, sopra la clip ferma, dopo che il mixer ha fatto il suo. Le usa il gioco (gioco.js) e la
   pagina di prova (demo-caro/), così quello che Leo vede nella prova è quello che succede nel bosco.

   Tutte le direzioni sono nel mondo, coi tre assi del personaggio: F = avanti (verso il tronco, sull'albero),
   SX = la sua sinistra, SU = in alto. */

// i tempi del salto giù, in secondi da quando si stacca
export const SALTO = {
  carica: 0.32,    // si raccoglie contro il tronco e ti guarda
  stacco: 0.46,    // spinge col piedi sul tronco e lascia le braccia
  atterra: 1.08,   // tocca terra (fra stacco e atterra è in volo)
  su: 1.75         // finito di rialzarsi: da qui balla
};
// dove sta nel volo: f = quanta strada ha fatto (0-1), y = l'altezza sopra il terreno, partendo da y0
export function voloCaro(k, y0) {
  if (k <= SALTO.stacco) return { f: 0, y: y0, volo: false };
  if (k >= SALTO.atterra) return { f: 1, y: 0, volo: false };
  const f = (k - SALTO.stacco) / (SALTO.atterra - SALTO.stacco);
  return { f, y: y0 * (1 - f * f * 0.6 - f * 0.4) + Math.sin(f * Math.PI) * 0.7, volo: true };
}

const liscia = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

export function creaPoseCaro(THREE) {
  const _va = new THREE.Vector3(), _vb = new THREE.Vector3(), _vc = new THREE.Vector3(), _vd = new THREE.Vector3();
  const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qI = new THREE.Quaternion();
  function quatMondo(o, q) { o.parent.getWorldQuaternion(_qb); o.quaternion.copy(_qb.invert().multiply(q)); o.updateMatrixWorld(true); }
  // gira l'osso perché il figlio stia nella direzione dir; w = quanto (0-1)
  function punta(o, figlio, dir, w = 1) {
    if (!o || !figlio || w <= 0) return;
    o.getWorldPosition(_va); figlio.getWorldPosition(_vb);
    _vc.subVectors(_vb, _va).normalize(); _vd.copy(dir).normalize();
    _qa.setFromUnitVectors(_vc, _vd); if (w < 1) _qa.slerpQuaternions(_qI, _qa, w);
    o.getWorldQuaternion(_qb); quatMondo(o, _qa.multiply(_qb));
  }
  function ruota(o, asse, ang) {
    if (!o || !ang) return;
    _qa.setFromAxisAngle(asse, ang); o.getWorldQuaternion(_qb); quatMondo(o, _qa.multiply(_qb));
  }
  // abbassa le anche di m metri nel mondo (accovacciato all'atterraggio)
  function abbassa(O, m) {
    if (!m) return;
    const h = O.Hips; h.getWorldPosition(_va); _va.y -= m; h.parent.worldToLocal(_va); h.position.copy(_va); h.updateMatrixWorld(true);
  }

  // una posa = un elenco di direzioni per osso, in F/SX/SU; ± = lato (sinistra +, destra -)
  const v = (F, SX, SU, a, b, c) => new THREE.Vector3().addScaledVector(F, a).addScaledVector(SX, b).addScaledVector(SU, c);
  const ARTI = [['Arm', 'ForeArm'], ['ForeArm', 'Hand'], ['Hand', 'HandMiddle1'], ['UpLeg', 'Leg'], ['Leg', 'Foot'], ['Foot', 'ToeBase']];
  // P = { Arm: [f, sx, su], ... } col lato sinistro; il destro è lo specchio (sx cambia segno)
  function posa(O, A, P, w) {
    for (const [o, f] of ARTI) {
      const d = P[o]; if (!d) continue;
      for (const [lato, s] of [['Left', 1], ['Right', -1]]) {
        const dd = d[lato] || d;
        punta(O[lato + o], O[lato + f], v(A.F, A.SX, A.SU, dd[0], dd[1] * s, dd[2]), w);
      }
    }
  }
  // schiena: [anche, spine, spine1, spine2] in avanti (+) o all'indietro (-), in assoluto (non dipende dalla clip sotto)
  function schiena(O, A, k, w) {
    const su = (a) => v(A.F, A.SX, A.SU, Math.sin(a), 0, Math.cos(a));
    punta(O.Hips, O.Spine, su(k[0]), w); punta(O.Spine, O.Spine1, su(k[0] + k[1]), w);
    punta(O.Spine1, O.Spine2, su(k[0] + k[1] + k[2]), w); punta(O.Spine2, O.Neck, su(k[0] + k[1] + k[2] + k[3]), w);
    punta(O.Neck, O.Head, su((k[0] + k[1] + k[2] + k[3]) * 0.5), w);
  }
  // abbracciato al tronco come un koala: braccia e gambe larghe che lo stringono
  const KOALA = {
    Arm: [0.5, 0.84, 0.14], ForeArm: [0.88, -0.3, 0.08], Hand: [0.75, -0.6, 0.05],
    UpLeg: [0.45, 0.88, -0.1], Leg: [0.3, 0.12, -0.95], Foot: [0.75, -0.35, -0.3]
  };
  // raccolto contro il tronco, pronto a spingere
  const CARICA = {
    Arm: [0.45, 0.7, 0.55], ForeArm: [0.75, -0.55, 0.2], Hand: [0.5, -0.8, 0],
    UpLeg: [0.65, 0.5, 0.45], Leg: [0.55, -0.25, -0.8], Foot: [0.8, -0.3, -0.2]
  };
  // la spinta: gambe tese contro il tronco, braccia che lasciano e si aprono all'indietro
  const SPINTA = {
    Arm: [-0.35, 0.85, 0.3], ForeArm: [-0.2, 0.8, 0.5], Hand: [-0.2, 0.9, 0.3],
    UpLeg: [0.55, 0.2, -0.6], Leg: [0.7, 0.1, -0.7], Foot: [0.9, 0, 0.2]
  };
  // in volo (girato verso di te): ginocchia su, braccia larghe per stare in equilibrio
  const VOLO = {
    Arm: [0.1, 0.85, 0.5], ForeArm: [0.2, 0.75, 0.6], Hand: [0.2, 0.8, 0.5],
    UpLeg: [0.8, 0.25, 0.3], Leg: [-0.1, 0.05, -1], Foot: [0.85, 0, -0.3]
  };
  // atterrato accovacciato: una mano per terra davanti, l'altra larga
  const GIU = {
    Arm: { Left: [0.55, 0.3, -0.75], Right: [-0.1, 0.9, -0.2] }, ForeArm: { Left: [0.35, 0.05, -0.95], Right: [0.2, 0.9, 0.1] },
    Hand: { Left: [0.9, 0, -0.3], Right: [0.2, 0.9, 0] },
    UpLeg: [0.9, 0.35, 0.05], Leg: [-0.4, 0.05, -0.9], Foot: [0.95, 0.1, -0.1]
  };
  function mescola(a, b, k) {
    if (k <= 0) return a; if (k >= 1) return b;
    const n = {};
    for (const o in a) {
      const x = a[o], y = b[o];
      if (Array.isArray(x) && Array.isArray(y)) n[o] = x.map((q, i) => q + (y[i] - q) * k);
      else n[o] = { Left: mescola({ o: x.Left || x }, { o: y.Left || y }, k).o, Right: mescola({ o: x.Right || x }, { o: y.Right || y }, k).o };
    }
    return n;
  }

  // la testa che ti segue, piano: st tiene dove guarda adesso. w = quanto
  function guarda(O, A, st, bersaglio, dt, w, svelto = 2.2) {
    const h = O.Head; if (!h || !bersaglio || w <= 0) return;
    h.getWorldPosition(_va); _vb.subVectors(bersaglio, _va);
    const a = Math.atan2(_vb.dot(A.SX), _vb.dot(A.F)), oriz = Math.hypot(_vb.dot(A.SX), _vb.dot(A.F));
    const lim = 1.95;   // quasi da gufo: è il bello
    const ya = Math.max(-lim, Math.min(lim, a)), pa = Math.max(-0.9, Math.min(0.6, Math.atan2(_vb.y, oriz)));
    const k = Math.min(1, dt * svelto);
    st.yaw = (st.yaw ?? 0) + (ya - (st.yaw ?? 0)) * k; st.pitch = (st.pitch ?? 0) + (pa - (st.pitch ?? 0)) * k;
    const y = st.yaw * w, p = st.pitch * w;
    ruota(O.Spine2, A.SU, y * 0.18); ruota(O.Neck, A.SU, y * 0.37); ruota(O.Head, A.SU, y * 0.45);
    // giù verso di te: attorno alla sinistra dello sguardo
    const sg = _vc.copy(A.F).applyAxisAngle(A.SU, y), sin = _vd.set(sg.z, 0, -sg.x).normalize();
    ruota(O.Neck, sin, -p * 0.4); ruota(O.Head, sin, -p * 0.6);
    // ogni tanto piega la testa di lato, a scatti
    if (st.inclina) ruota(O.Head, sg, st.inclina * w);
  }
  function scattiTesta(st, t, dt) {
    if (!st.prossimoScatto || t > st.prossimoScatto) { st.prossimoScatto = t + 1.5 + Math.random() * 3; st.vuole = Math.random() < 0.5 ? 0 : (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.25); }
    st.inclina = (st.inclina || 0) + ((st.vuole || 0) - (st.inclina || 0)) * Math.min(1, dt * 14);
  }

  // il mixer riscrive un osso solo se la clip gli dà un valore diverso dal fotogramma prima: con la clip ferma
  // i ritocchi si sommerebbero. Quindi prima di ritoccare salvo com'era, e prima del mixer lo rimetto (ripristina)
  function salva(O, st) {
    const s = st.salvo || (st.salvo = {});
    for (const k in O) (s[k] || (s[k] = [new THREE.Quaternion(), new THREE.Vector3()]))[0].copy(O[k].quaternion), s[k][1].copy(O[k].position);
    st.daRimettere = true;
  }

  return {
    // da chiamare prima di mixer.update
    ripristina(O, st) {
      if (!st.daRimettere) return;
      for (const k in st.salvo) { O[k].quaternion.copy(st.salvo[k][0]); O[k].position.copy(st.salvo[k][1]); }
      st.daRimettere = false;
    },
    // sull'albero: t = secondi da quando c'è, st = stato della testa, bersaglio = i tuoi occhi (Vector3)
    koala(O, A, t, dt, st, bersaglio) {
      salva(O, st);
      const r = Math.sin(t * 1.7);   // respira, e stringe un po' il tronco
      schiena(O, A, [0.2, 0.06 + r * 0.03, 0.04 + r * 0.03, 0.02], 1);
      scattiTesta(st, t, dt);
      guarda(O, A, st, bersaglio, dt, liscia(t / 1.2));
      posa(O, A, KOALA, 1);
      // ogni tanto si risistema: una mano scivola e riafferra
      const s = (t % 7.3) / 7.3;
      if (s > 0.86) punta(O.LeftForeArm, O.LeftHand, v(A.F, A.SX, A.SU, 0.6, -0.4, 0.55), Math.sin((s - 0.86) / 0.14 * Math.PI));
    },
    // il salto giù: k = secondi dallo stacco (vedi SALTO). Dopo SALTO.su non fa più niente: balla la clip
    salta(O, A, k, dt, st, bersaglio) {
      const S = SALTO;
      if (k >= S.su) return;
      salva(O, st);
      let P, sch, w = 1, giu = 0;
      if (k < S.carica) {
        const q = liscia(k / S.carica); P = mescola(KOALA, CARICA, q); sch = [0.12 + q * 0.1, 0.08 + q * 0.12, 0.06 + q * 0.1, 0.04];
      } else if (k < S.stacco) {
        const q = liscia((k - S.carica) / (S.stacco - S.carica)); P = mescola(CARICA, SPINTA, q); sch = [0.22 - q * 0.4, 0.2 - q * 0.35, 0.16 - q * 0.3, 0.04 - q * 0.1];
      } else if (k < S.atterra) {
        const q = liscia((k - S.stacco) / Math.min(0.3, S.atterra - S.stacco));
        const fine = liscia((k - S.atterra + 0.14) / 0.14);   // prima di toccare allunga le gambe sotto
        P = mescola(mescola(SPINTA, VOLO, q), GIU, fine * 0.4); sch = [-0.18 + q * 0.3, -0.15 + q * 0.25, -0.14 + q * 0.2, -0.06 + q * 0.1];
      } else {
        const q = liscia((k - S.atterra) / 0.12), su = liscia((k - S.atterra - 0.3) / (S.su - S.atterra - 0.3));
        P = GIU; w = 1 - su; giu = 0.42 * q * (1 - su);
        sch = [0.3 * q, 0.2 * q, 0.15 * q, 0.05 * q];
      }
      abbassa(O, giu);
      schiena(O, A, sch, w);
      // la testa ti tiene d'occhio tutto il tempo, anche girandosi in aria
      guarda(O, A, st, bersaglio, dt, w * (k < S.atterra ? 1 : 0.6), 6);
      posa(O, A, P, w);
    },
    guarda, scattiTesta
  };
}
