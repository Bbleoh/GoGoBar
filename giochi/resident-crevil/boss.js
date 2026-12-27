/* La boss fight nella casa di Papi (Leo, 25/12: "entusiasmante e figa", e che niente passi attraverso niente).
   Tre pezzi: il CORPO (dove sbatte: muri, colonne, lettini, pavimento), la LOTTA (cosa fa Papi) e le COSE (candele e
   sassi che volano, Caro e Bimba appesi che dondolano). I suoni, il sangue e la tua fine li fa gioco.js, via `G`.
   Le misure sono in metri dal centro della sala: x verso i lettini, z di lato; il pavimento sta PAVIMENTO sopra la quota. */
import { creaRagno, ALTO } from './arrampica.js?v=3';
export const PAVIMENTO = 0.18;
const MURI = { x: 6, z: 8 };
const COLONNE = [-2.5, 1.5].flatMap(x => [-3.6, 3.6].map(z => ({ x, z, a: 0.35, b: 0.35, h: 9 })));
const LETTI = [-6, -3.6, 3.6, 6].map(z => ({ x: 4.9, z, a: 0.85, b: 0.45, h: 0.68 }));
const CULLA = { x: 5.1, z: 0, a: 0.32, b: 0.5, h: 0.75 };
const SOLIDI = [...COLONNE, ...LETTI, CULLA];
const K = 5 / 4.5;   // le misure del corpo qui sotto sono prese su Papi alto 4,5 m; adesso è 5 (Leo, 26/12)

// il corpo di Papi: una palla per osso [raggio, spostata verso il figlio]. Le braccia si piegano da sole, il resto sposta tutto lui
const BUSTO = { Head: [0.42, 0.3], Neck: [0.3, 0], Spine2: [0.55, 0], Spine: [0.5, 0], Hips: [0.5, 0], LeftUpLeg: [0.34, 0], RightUpLeg: [0.34, 0], LeftLeg: [0.27, 0], RightLeg: [0.27, 0], LeftFoot: [0.24, 0], RightFoot: [0.24, 0] };
const BRACCIA = [['LeftArm', 'LeftForeArm', 0.22], ['LeftArm', 'LeftHand', 0.42], ['RightArm', 'RightForeArm', 0.22], ['RightArm', 'RightHand', 0.42]];
// quanto sta su dal pavimento ogni osso
const SUOLA = { Head: 0.36, Neck: 0.25, Spine2: 0.42, Spine: 0.35, Hips: 0.35, LeftUpLeg: 0.25, RightUpLeg: 0.25, LeftLeg: 0.2, RightLeg: 0.2, LeftFoot: 0.1, RightFoot: 0.1, LeftToeBase: 0.07, RightToeBase: 0.07, LeftHand: 0.08, RightHand: 0.08, LeftForeArm: 0.12, RightForeArm: 0.12 };
export const RAGGI_RAG = { Hips: 0.5, Spine2: 0.6, Head: 0.46, LeftArm: 0.38, RightArm: 0.38, LeftForeArm: 0.2, RightForeArm: 0.2, LeftHand: 0.22, RightHand: 0.22, LeftUpLeg: 0.36, RightUpLeg: 0.36, LeftLeg: 0.33, RightLeg: 0.33, LeftFoot: 0.36, RightFoot: 0.36 };
for (const n in BUSTO) BUSTO[n] = BUSTO[n].map(m => m * K);
for (const b of BRACCIA) b[2] *= K;
for (const o of [SUOLA, RAGGI_RAG]) for (const n in o) o[n] *= K;

// di quanto una palla (x, z, raggio, alta y dal pavimento) entra nella roba: [dx, dz, colonna] per tirarla fuori
function esce(x, z, y, r) {
  let dx = 0, dz = 0, chi = null;
  if (x > MURI.x - r) { dx = MURI.x - r - x; chi = 'muro'; } else if (x < r - MURI.x) { dx = r - MURI.x - x; chi = 'muro'; }
  if (z > MURI.z - r) { dz = MURI.z - r - z; chi = 'muro'; } else if (z < r - MURI.z) { dz = r - MURI.z - z; chi = 'muro'; }
  for (const s of SOLIDI) {
    if (y - r > s.h) continue;
    const px = x - s.x, pz = z - s.z, qx = Math.max(-s.a, Math.min(s.a, px)), qz = Math.max(-s.b, Math.min(s.b, pz)), ox = px - qx, oz = pz - qz, d = Math.hypot(ox, oz);
    if (d >= r) continue;
    if (d > 1e-4) { dx += ox / d * (r - d); dz += oz / d * (r - d); }
    else if (s.a - Math.abs(px) < s.b - Math.abs(pz)) dx += (px < 0 ? -1 : 1) * (s.a - Math.abs(px) + r); else dz += (pz < 0 ? -1 : 1) * (s.b - Math.abs(pz) + r);
    chi = s.h > 2 ? s : chi || s;
  }
  return chi ? [dx, dz, chi] : null;
}

export function creaBoss(THREE, G) {
  const { papi, io, CASA, ossa, quatMondo, scena, quota } = G;
  const V = () => new THREE.Vector3(), v = V(), w = V(), a = V(), b = V(), asse = V(), q = new THREE.Quaternion(), qo = new THREE.Quaternion(), SU = new THREE.Vector3(0, 1, 0);
  const caso = (m, M) => m + Math.random() * (M - m), dolce = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  const y0 = () => quota(CASA.x, CASA.z) + PAVIMENTO;
  const B = { stato: 'fermo', t: 0, vx: 0, vz: 0, alto: 0, su: 0, dir: [0, 0], giro: 1, buio: 0, rosso: 0, dopo: 0, serie: 0, urto: null };
  const FORZE = [[0, 0, 0], [0, 0, 0]];   // la molla della schiena: [quanto è piegata, quanto svelta], x e z del mondo

  /* ── IL CORPO ── */
  // la botta gli piega la schiena nel verso (dx, dz)
  function frusta(dx, dz, forza) { FORZE[1][0] += dx * forza; FORZE[1][2] += dz * forza; }
  function molla(dt) {
    for (const i of [0, 2]) {
      const [p, s] = FORZE; s[i] += (-85 * p[i] - 8.5 * s[i]) * dt; p[i] = Math.max(-0.75, Math.min(0.75, p[i] + s[i] * dt));
    }
    const dx = FORZE[0][0], dz = FORZE[0][2], l = Math.hypot(dx, dz); if (l < 0.004) return;
    asse.set(dz / l, 0, -dx / l);
    const O = ossa(papi);
    for (const [n, k] of [['Spine', 0.35], ['Spine1', 0.35], ['Spine2', 0.3], ['Neck', 0.35], ['Head', 0.45], ['LeftArm', -0.5], ['RightArm', -0.5]]) if (O[n]) quatMondo(O[n], q.setFromAxisAngle(asse, l * k).multiply(O[n].getWorldQuaternion(qo)));
  }
  // dopo l'animazione: la schiena, poi fuori dai muri, poi le braccia, poi i piedi (e la faccia) sopra il pavimento
  function corpo(dt) {
    if (RG.attivo) { molla(dt); RG.aggiorna(dt); return; }
    const g = papi.g, O = ossa(papi), pav = y0();
    g.position.set(papi.x, pav + B.alto + B.su, papi.z); g.rotation.set(0, papi.rot, 0); g.updateMatrixWorld(true);
    molla(dt);
    B.urto = null;
    for (let giro = 0; giro < 4; giro++) {
      let xp = 0, xm = 0, zp = 0, zm = 0;
      for (const n in BUSTO) {
        const o = O[n]; if (!o) continue;
        o.getWorldPosition(v); if (BUSTO[n][1]) { w.set(0, 1, 0).applyQuaternion(o.getWorldQuaternion(qo)); v.addScaledVector(w, BUSTO[n][1]); }
        const e = esce(v.x - CASA.x, v.z - CASA.z, v.y - pav, BUSTO[n][0]); if (!e) continue;
        xp = Math.max(xp, e[0]); xm = Math.min(xm, e[0]); zp = Math.max(zp, e[1]); zm = Math.min(zm, e[1]);
        if (!B.urto || Math.hypot(e[0], e[1]) > B.urto.quanto) B.urto = { quanto: Math.hypot(e[0], e[1]), dx: e[0], dz: e[1], chi: e[2], x: v.x, y: v.y, z: v.z };
      }
      const mx = xp + xm, mz = zp + zm; if (!mx && !mz) break;
      papi.x += mx; papi.z += mz; g.position.x += mx; g.position.z += mz; g.updateMatrixWorld(true);
    }
    // le braccia: la mano resta di qua dal muro, e il braccio gira sulla spalla
    for (const [spalla, punta, r] of BRACCIA) {
      if (!O[spalla] || !O[punta]) continue;
      for (let k = 0; k < 2; k++) {
        O[punta].getWorldPosition(v); const e = esce(v.x - CASA.x, v.z - CASA.z, v.y - pav, r); if (!e) break;
        O[spalla].getWorldPosition(w); a.subVectors(v, w).normalize(); b.set(v.x + e[0], v.y, v.z + e[1]).sub(w).normalize();
        quatMondo(O[spalla], q.setFromUnitVectors(a, b).multiply(O[spalla].getWorldQuaternion(qo)));
      }
    }
    // il pavimento: si alza subito, riscende piano
    let sotto = -9;
    for (const n in SUOLA) if (O[n]) { O[n].getWorldPosition(v); sotto = Math.max(sotto, pav + SUOLA[n] - v.y); }
    sotto += B.su;   // di quanto andrebbe alzata l'animazione così com'è
    const vuole = B.alto > 0 ? 0 : Math.max(0, sotto), prima = B.su;
    B.su = vuole > B.su ? vuole : B.su + (vuole - B.su) * Math.min(1, dt * 5);
    g.position.y += B.su - prima; g.updateMatrixWorld(true);
  }

  /* ── ARRAMPICATO: parete, colonna, lampadario (il corpo lo muove arrampica.js) ── */
  const X = CASA.x, Z = CASA.z, LUME = G.lampadario;
  const RG = creaRagno(THREE, { papi, ossa, puntaOsso: G.puntaOsso, testaVerso: G.testaVerso, tocco: (p, vel) => { if (vel > 1.5) { G.zampata(p); if (Math.random() < 0.3) G.briciole(p); } } });
  const inAria = () => RG.attivo;
  // dove si appoggiano mani e piedi
  const suParete = (h, a, p, n) => {
    const x = h.x - X, z = h.z - Z, d = [MURI.x - x, MURI.x + x, MURI.z - z, MURI.z + z]; let i = 0; for (let k = 1; k < 4; k++) if (d[k] < d[i]) i = k;
    n.set(i === 0 ? -1 : i === 1 ? 1 : 0, 0, i === 2 ? -1 : i === 3 ? 1 : 0); p.copy(h); const s = 0.34;   // il polso sta staccato: a toccare sono dita e punte dei piedi
    if (i === 0) p.x = X + MURI.x - s; else if (i === 1) p.x = X - MURI.x + s; else if (i === 2) p.z = Z + MURI.z - s; else p.z = Z - MURI.z + s;
    p.x = Math.max(X - MURI.x + s, Math.min(X + MURI.x - s, p.x)); p.z = Math.max(Z - MURI.z + s, Math.min(Z + MURI.z - s, p.z)); p.y = Math.max(y0() + 0.1, p.y);
  };
  // la colonna la abbraccia: mani e piedi sui fianchi
  const suColonna = (h, a, p, n) => {
    const s = B.col, t = B.teta, nx = Math.sin(t), nz = Math.cos(t), lx = v.copy(RG.lv || SU).x, lz = (RG.lv || SU).z, la = Math.hypot(lx, lz) || 1, ox = lx / la * a.lato, oz = lz / la * a.lato, r = 0.6 / Math.max(Math.abs(ox), Math.abs(oz)) * 0.98;
    p.set(X + s.x + ox * r + nx * 0.08, Math.max(y0() + 0.1, h.y), Z + s.z + oz * r + nz * 0.08); n.set(ox, 0, oz);
  };
  // gomiti e ginocchia girano attorno alla colonna, non ci passano dentro
  RG.fuori = (p, r, out) => {
    for (const s of COLONNE) { const x = p.x - X - s.x, z = p.z - Z - s.z, dx = s.a + r - Math.abs(x), dz = s.b + r - Math.abs(z); if (dx > 0 && dz > 0) { out.set(0, 0, 0); if (dx < dz) out.x = (x < 0 ? -1 : 1) * dx; else out.z = (z < 0 ? -1 : 1) * dz; return true; } }
    return false;
  };
  const _an = V();
  const suLampadario = (h, a, p, n) => {   // appeso sotto al cerchio di ferro, a testa in giù
    const an = Math.atan2(RG.f.x, RG.f.z) + a.lato * (a.av > 0 ? 0.6 : 2.5) * -1; _an.set(Math.sin(an) * LUME.raggio, 0.04, Math.cos(an) * LUME.raggio); LUME.punto(_an, p); n.set(0, -1, 0);
  };
  // un balzo da dove sta a un altro appiglio: il corpo gira su sé stesso in aria
  function balza(c, n, f, T, alto, poi) { B.volo = { da: RG.c.clone(), a: c.clone(), n0: RG.n.clone(), f0: RG.f.clone(), n: n.clone(), f: f.clone(), T, alto, t: 0, poi }; RG.su = null; RG.fissi = false; RG.k = Math.max(RG.k, 0.4); }
  // in volo è lungo cinque metri: se una gamba o la testa sta per entrare in una colonna, tutto il corpo si scosta
  function scosta(o, k, dt) {
    const O = ossa(papi), s = o.scarto = o.scarto || [0, 0]; let ex = 0, ez = 0; papi.g.updateMatrixWorld(true);
    for (const n in BUSTO) { if (!O[n]) continue; O[n].getWorldPosition(v);
      for (const c of COLONNE) {
        if (k < 0.4 && Math.hypot(o.da.x - X - c.x, o.da.z - Z - c.z) < 1.6) continue;   // quella da cui si stacca
        const x = v.x - X - c.x, z = v.z - Z - c.z, a = c.a + 0.3 - Math.abs(x), b = c.b + 0.3 - Math.abs(z); if (a <= 0 || b <= 0) continue;
        // dalla parte dove sta il corpo, non dove sta l'osso
        const lx = Math.sign(RG.c.x - X - c.x) || 1, lz = Math.sign(RG.c.z - Z - c.z) || 1, px = lx * (c.a + 0.3) - x, pz = lz * (c.b + 0.3) - z;
        if (Math.abs(px) < Math.abs(pz)) { if (Math.abs(px) > Math.abs(ex)) ex = px; } else if (Math.abs(pz) > Math.abs(ez)) ez = pz;
      } }
    const q = Math.min(1, dt * 30); s[0] = Math.max(-1.2, Math.min(1.2, s[0] + ex * q)); s[1] = Math.max(-1.2, Math.min(1.2, s[1] + ez * q));
    RG.c.x += s[0]; RG.c.z += s[1];
  }
  function vola(dt) {
    const o = B.volo; o.t += dt; const k = Math.min(1, o.t / o.T);
    RG.c.lerpVectors(o.da, o.a, k); RG.c.y += Math.sin(Math.PI * k) * o.alto;
    if (o.gira) { const b = 2 * k * (1 - k); RG.c.x += o.gira[0] * b; RG.c.z += o.gira[1] * b; scosta(o, k, dt); }
    const e = dolce(k * 1.25); RG.n.copy(o.n0).lerp(o.n, e); if (RG.n.lengthSq() < 0.05) RG.n.addScaledVector(o.f, 0.4); RG.n.normalize(); RG.f.copy(o.f0).lerp(o.f, e); if (RG.f.lengthSq() < 0.05) RG.f.copy(o.f);
    if (k >= 1) { B.volo = null; o.poi(); }
  }
  // torna coi piedi per terra: da qui lo muove di nuovo corpo()
  function atterra() {
    const g = papi.g; papi.x = g.position.x; papi.z = g.position.z; papi.rot = Math.atan2(RG.f.x, RG.f.z); RG.attivo = false; RG.fissi = false; B.vx = B.vz = B.alto = 0; B.su = Math.max(0, g.position.y - y0());
  }
  const largo = (x, z) => { for (let k = 0; k < 3; k++) { const e = esce(x - X, z - Z, 0.5, 1.05); if (!e) break; x += e[0]; z += e[1]; } return [x, z]; };
  // da qui a te c'è una colonna di mezzo?
  const libera = () => { const ax = RG.c.x - X, az = RG.c.z - Z, bx = io.x - X - ax, bz = io.z - Z - az, l2 = bx * bx + bz * bz || 1; return !COLONNE.some(s => { const k = Math.max(0, Math.min(1, ((s.x - ax) * bx + (s.z - az) * bz) / l2)); return Math.hypot(ax + bx * k - s.x, az + bz * k - s.z) < 1.05; }); };
  /* da un appiglio a terra senza passare nelle colonne (Leo, 27/12): la strada fa una curva. Dice di quanto scostare il
     punto di mezzo, e quanto spazio resta */
  function curva(x0, z0, x1, z1) {
    const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1; let meglio = [0, 0], spazio = -1;
    for (const s of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6]) {
      const gx = -dz / l * s, gz = dx / l * s; let m = 9;
      for (let i = 1; i <= 24; i++) {
        const k = i / 24, b = 2 * k * (1 - k), x = x0 + dx * k + gx * b - X, z = z0 + dz * k + gz * b - Z;
        if (Math.abs(x) > MURI.x - 0.9 || Math.abs(z) > MURI.z - 0.85) m = Math.min(m, 0.2);
        for (const c of COLONNE) { const q = Math.hypot(Math.max(0, Math.abs(x - c.x) - c.a), Math.max(0, Math.abs(z - c.z) - c.b)), q0 = Math.hypot(Math.max(0, Math.abs(x0 - X - c.x) - c.a), Math.max(0, Math.abs(z0 - Z - c.z) - c.b)); m = Math.min(m, q0 < 1.15 && k < 0.45 && q >= q0 - 0.05 ? 9 : q); }   // la colonna da cui parte: basta che se ne allontani
      }
      if (m > spazio + 0.02) { spazio = m; meglio = [gx, gz]; } if (spazio > 1.4) break;
    }
    return [meglio, spazio];
  }
  // dove atterra: addosso a te se ci arriva, sennò il punto più vicino a te dove ci arriva
  function atterraggio() {
    let bene = null, bd = 1e9;
    for (const r of [0, 0.8, 1.6, 2.4, 3.2]) { for (let i = 0; i < (r ? 12 : 1); i++) {
      const an = i / 12 * 6.283, [x, z] = largo(B.meta[0] + Math.sin(an) * r, B.meta[1] + Math.cos(an) * r), [g, s] = curva(RG.c.x, RG.c.z, x, z), voto = Math.max(0, 1.4 - s) * 6 + Math.hypot(x - B.meta[0], z - B.meta[1]);
      if (voto < bd) { bd = voto; bene = [x, z, g]; } } if (bd < r + 0.4) break; }
    return bene;
  }
  // si butta giù su di te
  function piomba() {
    const [x, z, curvo] = atterraggio(), dx = x - RG.c.x, dz = z - RG.c.z, l = Math.hypot(dx, dz), f = l > 0.3 ? new THREE.Vector3(dx / l, 0, dz / l) : new THREE.Vector3(Math.sin(papi.rot), 0, Math.cos(papi.rot));
    B.dir = [f.x, f.z]; passa('piomba'); G.verso('salto');
    balza(new THREE.Vector3(x, y0() + ALTO, z), SU, f, Math.max(0.5, Math.min(0.72, 0.34 + l * 0.055)), 0.5, () => {
      atterra(); const ox = io.x - x, oz = io.z - z, d = Math.hypot(ox, oz) || 0.01;
      G.recita('guardia', false, 0.35); passa('scoperto', 1.75 - ferite() * 0.08); frusta(B.dir[0], B.dir[1], 4); G.schianto(1);
      for (let n = 0; n < 16; n++) { const an = n / 16 * 6.28; sasso(x + Math.sin(an) * 0.8, y0() + 0.1, z + Math.cos(an) * 0.8, Math.sin(an), Math.cos(an), 2.8); }
      G.polvere(x, y0() + 0.1, z, 0, 0); spinta(x, z, 5, 4);
      if (d < 0.95) G.prendi(); else if (d < 2.3) G.ferisci(ox / d, oz / d);
    });
    B.volo.gira = curvo;
  }
  // la mossa che comincia da terra: corre a quattro zampe verso l'appiglio
  function arrampica(m) {
    B.visto[m] = true; B.ultimo = B.mossa = m; papi.vel = 0;
    if (m === 'parete') {
      // la parete lunga più vicina, di fianco a chi ci sta appeso (davanti alle altre due ci sono i lettini e la porta)
      const lz = papi.z < Z ? -1 : 1, lx = lz < 0 ? Math.max(0.2, Math.min(3, papi.x - X)) : Math.max(-4, Math.min(-0.4, papi.x - X));
      B.presa = [X + lx, Z + lz * 5.7, 0, lz];
    } else {
      // la colonna più comoda, non quella dove stai tu
      B.col = [...COLONNE].sort((p, r) => { const c = s => Math.hypot(X + s.x - papi.x, Z + s.z - papi.z) + (Math.hypot(X + s.x - io.x, Z + s.z - io.z) < 2.2 ? 5 : 0); return c(p) - c(r); })[0];
      const dx = papi.x - X - B.col.x, dz = papi.z - Z - B.col.z; B.teta = Math.abs(dx) > Math.abs(dz) ? Math.sign(dx) * Math.PI / 2 : dz > 0 ? 0 : Math.PI;
      B.presa = [X + B.col.x + Math.sin(B.teta) * 1.7, Z + B.col.z + Math.cos(B.teta) * 1.7];
    }
    passa('rincorsa'); G.recita('gattona', false, 0.2); G.verso('grugnito');
  }
  const nCol = () => new THREE.Vector3(Math.sin(B.teta), 0, Math.cos(B.teta));
  const cCol = (y, out = V()) => out.set(X + B.col.x, y, Z + B.col.z).addScaledVector(nCol(), 0.35 + ALTO * 0.82);
  function aggrappa() {
    RG.prendi(); G.verso('salto'); B.punta = 0;
    if (B.mossa === 'parete') {
      const [, , wx, wz] = B.presa, n = new THREE.Vector3(-wx, 0, -wz); B.s = null;
      balza(new THREE.Vector3(wx ? X + MURI.x - ALTO : papi.x, y0() + 2.3, wz ? Z + wz * (MURI.z - ALTO) : papi.z), n, SU, 0.38, 0.3, () => {
        RG.su = suParete; RG.passo = 0.55; RG.azzera(); passa('parete', 4.6 + ferite() * 0.4); B.s = giroDa(RG.c.x - X, RG.c.z - Z); B.quota = 2.3; B.v = 0;
        const a = giroA(B.s + 1), b1 = giroA(B.s - 1), da = p => Math.hypot(p[0] + X - io.x, p[1] + Z - io.z); B.verso = da(a) > da(b1) ? 1 : -1;   // parte dalla parte dove non sei
      });
    } else balza(cCol(y0() + 2), nCol(), SU, 0.34, 0.25, () => { RG.su = suColonna; RG.passo = 0.3; RG.azzera(); passa('colonna'); B.quota = 2; B.capo = 0; });
  }
  // il giro delle pareti: un rettangolo con gli angoli tondi, a un braccio dal muro. s in metri → [x, z, nx, nz, tx, tz]
  const AX = MURI.x - ALTO, AZ = MURI.z - ALTO, RA = 1.1, LX = 2 * (AX - RA), LZ = 2 * (AZ - RA), LC = Math.PI / 2 * RA, GIRO = 2 * LX + 2 * LZ + 4 * LC;
  function giroA(s) {
    s = ((s % GIRO) + GIRO) % GIRO; const lati = [LX, LZ, LX, LZ];
    for (let i = 0; i < 4; i++) {
      const an = i * Math.PI / 2, tx = Math.cos(an), tz = Math.sin(an), nx = -tz, nz = tx, cx = (i === 0 || i === 3 ? -1 : 1) * (AX - RA), cz = (i < 2 ? -1 : 1) * (AZ - RA);
      if (s < lati[i]) return [cx + tx * s - nx * RA, cz + tz * s - nz * RA, nx, nz, tx, tz];
      s -= lati[i];
      if (s < LC) { const k = s / RA, n = [(i + 1) % 4 === 0 || (i + 1) % 4 === 3 ? -1 : 1, (i + 1) % 4 < 2 ? -1 : 1], c = Math.cos(an + k), d = Math.sin(an + k); return [n[0] * (AX - RA) + d * RA, n[1] * (AZ - RA) - c * RA, -d, c, c, d]; }
      s -= LC;
    }
    return giroA(0);
  }
  function giroDa(x, z) { let m = 0, bd = 1e9; for (let s = 0; s < GIRO; s += 0.25) { const p = giroA(s), d = Math.hypot(p[0] - x, p[1] - z); if (d < bd) { bd = d; m = s; } } return m; }
  // le mosse da lassù. Dice true se se n'è occupato lui
  function lassu(dt, d) {
    const s = B.stato, foga1 = foga(); papi.x = RG.c.x; papi.z = RG.c.z;
    if (B.volo) { vola(dt); if (RG.attivo) { papi.x = RG.c.x; papi.z = RG.c.z; } return; }
    const versoTe = w.set(io.x - RG.c.x, y0() + 1 - RG.c.y, io.z - RG.c.z).normalize();
    if (s === 'parete') {
      // corre e s'inchioda, corre e s'inchioda, come i ragni
      const fine = B.punta > 0 || (B.t > B.dopo && B.quota > 3.6 && d < 8.5 && libera()) || B.t > B.dopo + 6, passo = (B.t * 0.8) % 1, corre = !fine && passo < 0.74;
      B.v += ((corre ? 6 + ferite() * 0.35 : 0) - B.v) * Math.min(1, dt * (corre ? 9 : 22)); B.s += B.verso * B.v * dt; papi.vel = B.v;
      B.quota += (4.75 + Math.sin(B.t * 1.3) * 0.35 - B.quota) * Math.min(1, dt * 1.6) * (corre ? 1 : 0);
      const p = giroA(B.s); RG.c.set(X + p[0], y0() + B.quota, Z + p[1]); RG.n.set(p[2], 0, p[3]);
      if (!fine) { RG.f.set(p[4] * B.verso, B.quota < 4 ? 0.7 : Math.cos(B.t * 1.3) * 0.15, p[5] * B.verso).normalize(); B.punta = 0; }
      else {   // si ferma, si gira a testa in giù verso di te, urla e si butta
        if (!B.punta) G.verso('urlo'); B.punta += dt; const fv = versoTe.addScaledVector(RG.n, -versoTe.dot(RG.n)); if (fv.lengthSq() > 0.01) RG.f.lerp(fv.normalize(), 1 - Math.exp(-dt * 8)).normalize();
        if (B.punta < 0.62 / foga1) B.meta = [io.x, io.z]; else if (B.punta > 0.8 / foga1) piomba();
      }
      for (const a of APPESI) if (a.stato === 'appeso' && Math.hypot(a.g.position.x - RG.c.x, a.g.position.z - RG.c.z) < 1.5) dondola(a, p[4] * B.verso * 9 * dt, a.nz * 7 * dt);
    } else if (s === 'colonna') {
      const cima = B.mossa === 'lampadario' ? 4.8 : 5.1, su = B.quota < cima; papi.vel = su ? 3.6 : 0;
      if (su) B.quota += (3.4 + ferite() * 0.3) * dt;
      // salendo gira attorno alla colonna, fino a stare dalla tua parte (o da quella del lampadario)
      const mx = (B.mossa === 'lampadario' ? X + LUME.x : io.x) - X - B.col.x, mz = (B.mossa === 'lampadario' ? Z : io.z) - Z - B.col.z; let g = Math.atan2(mx, mz) - B.teta; g = Math.atan2(Math.sin(g), Math.cos(g));
      B.teta += Math.max(-2.6 * dt, Math.min(2.6 * dt, g)); cCol(y0() + B.quota, RG.c); RG.n.copy(nCol());
      if (su) { RG.f.set(0, 1, 0); B.t = 0; return; }
      if (B.mossa === 'lampadario') {
        if (B.t > 0.3) { const f = new THREE.Vector3(-RG.n.x, 0, -RG.n.z), c = LUME.punto(_an.set(0, -ALTO * 0.95, 0), V()); balza(c, new THREE.Vector3(0, -1, 0), f, 0.5, 0.6, () => { RG.su = suLampadario; RG.azzera(); RG.fissi = true; passa('lampadario', 2.6); LUME.spingi(RG.n.x * 0, f.z * 1.1); G.ferraglia(1); }); G.verso('salto'); }
        return;
      }
      // in cima si rovescia a testa in giù, piano, e ti guarda
      B.capo = Math.min(1, B.capo + dt * 1.9); const an = Math.PI * dolce(B.capo); v.crossVectors(SU, RG.n); RG.f.set(0, Math.cos(an), 0).addScaledVector(v, Math.sin(an)).normalize();
      if (B.capo >= 1 && !B.fatto) { B.fatto = true; G.verso('urlo'); B.punta = 0; }
      if (B.fatto) { B.punta += dt; if (B.punta < 0.5 / foga1) B.meta = [io.x, io.z]; else if (B.punta > 0.68 / foga1) piomba(); }
    } else if (s === 'lampadario') {
      // dondola appeso, sempre più forte, e gira per starti addosso
      LUME.pompa(dt, 1.5); LUME.punto(_an.set(0, -ALTO * 0.95, 0), RG.c); RG.n.set(0, -1, 0); papi.vel = 0;
      const an = Math.atan2(RG.f.x, RG.f.z); let g = Math.atan2(io.x - RG.c.x, io.z - RG.c.z) - an; g = Math.atan2(Math.sin(g), Math.cos(g)); const a1 = an + Math.max(-1.7 * dt, Math.min(1.7 * dt, g)); RG.f.set(Math.sin(a1), 0, Math.cos(a1));
      if (B.t > B.dopo && !B.fatto && !libera() && B.t < 5.5) B.dopo = B.t;   // aspetta di averti a tiro
      if (B.t > B.dopo && !B.fatto) { B.fatto = true; G.verso('urlo'); }
      if (B.t < B.dopo + 0.4) B.meta = [io.x, io.z];
      if (B.t > B.dopo + 0.58) { if (B.vita() <= 1) { LUME.stacca(); G.ferraglia(1.4); } else LUME.spingi(0, 0.7); piomba(); }
    }
  }

  /* ── LE COSE: candele, sassi, corpi appesi ── */
  const sassi = [], NS = 130, geoS = new THREE.BoxGeometry(1, 0.8, 0.9), matS = G.ps1(new THREE.MeshLambertMaterial({ color: 0xffffff })), SASSO = new THREE.Color(0x45413a), CARNI = [0x1c0405, 0x260607, 0x2a1010, 0x3e392e].map(c => new THREE.Color(c)), mS = new THREE.InstancedMesh(geoS, matS, NS), _o = new THREE.Object3D();
  for (let i = 0; i < NS; i++) mS.setColorAt(i, SASSO);
  mS.count = 0; mS.frustumCulled = false; scena.add(mS); let iS = 0;
  function sasso(x, y, z, dx, dz, forza, col = SASSO, grande = 1) {
    mS.setColorAt(iS, col); mS.instanceColor.needsUpdate = true;
    sassi[iS] = { x, y, z, vx: dx * forza + caso(-1.5, 1.5), vy: caso(0.5, 3.6), vz: dz * forza + caso(-1.5, 1.5), s: caso(0.05, 0.2) * grande, rx: caso(0, 6), ry: caso(0, 6), g: caso(-9, 9), fermo: false };
    iS = (iS + 1) % NS; mS.count = Math.max(mS.count, sassi.length);
  }
  function rompi(x, y, z, dx, dz, n = 16) { for (let k = 0; k < n; k++) sasso(x, y + caso(-0.9, 0.9), z, dx, dz, caso(0.6, 3)); G.polvere(x, y, z, dx, dz); }
  function cade(o, dt, r) {   // un oggetto che vola, rimbalza e si ferma
    o.vy -= 9.8 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
    const e = esce(o.x - CASA.x, o.z - CASA.z, o.y - y0(), r);
    if (e) { o.x += e[0]; o.z += e[1]; if (Math.abs(e[0]) > Math.abs(e[1])) o.vx *= -0.4; else o.vz *= -0.4; }
    const giu = y0() + r; if (o.y < giu) { o.y = giu; if (o.vy < -1.4) { o.vy *= -0.32; o.g *= 0.6; } else o.vy = 0; o.vx *= 0.72; o.vz *= 0.72; if (!o.vy && Math.hypot(o.vx, o.vz) < 0.08) o.fermo = true; }
  }
  const candele = G.candele;   // [{ cera, fiamma, x, z }]
  function butta(c, dx, dz, forza) {
    if (c.volo) return; c.accesa = false; c.fiamma.visible = false;
    c.volo = { x: CASA.x + c.x, y: y0() + 0.12, z: CASA.z + c.z, vx: dx * forza, vy: caso(1, 2.4), vz: dz * forza, g: caso(-10, 10), rx: 0, fermo: false };
  }
  function spinta(x, z, raggio, forza) {   // un colpo per terra: scuote candele, corpi e catene
    G.scuotiCatene(x, z, raggio, forza);
    for (const c of candele) { const dx = CASA.x + c.x - x, dz = CASA.z + c.z - z, d = Math.hypot(dx, dz) || 1; if (d < raggio) butta(c, dx / d, dz / d, forza * (1 - d / raggio) + 0.6); }
    for (const p of APPESI) { if (p.stato !== 'appeso') continue; const dx = p.g.position.x - x, dz = p.g.position.z - z, d = Math.hypot(dx, dz) || 1; if (d < raggio * 1.6) dondola(p, dx / d * forza * 0.5, dz / d * forza * 0.5); }
  }
  const APPESI = [];
  // g: gruppo col perno sul gancio; lungo: quanto pende; nz: verso dove guarda (fuori dal muro)
  function appendi(g, lungo, nz) { APPESI.push({ g, lungo, nz, stato: 'appeso', casa: g.position.clone(), c: V(), v: V(), asse: V(), q0: new THREE.Quaternion(), ang: 0, ax: 0, az: 0, vx: 0, vz: 0, goccia: caso(0, 2) }); }
  function dondola(p, fx, fz) { p.vx += fx / p.lungo; p.vz += fz / p.lungo; }
  /* il corpo strappato dal gancio (Leo, 25/12): prima gli pende dalle mani, poi vola girando su sé stesso e dove tocca
     esplode. In volo c è il centro del corpo; il perno (il gancio, o la mano) sta mezzo corpo più su */
  function inMano(p, dt) {
    const O = ossa(papi); if (!O.LeftHand || !O.RightHand) return;
    O.LeftHand.getWorldPosition(v); O.RightHand.getWorldPosition(w); v.add(w).multiplyScalar(0.5);
    a.copy(p.g.position); p.g.position.lerp(v, 1 - Math.exp(-dt * 13)); a.subVectors(p.g.position, a).divideScalar(Math.max(dt, 0.004));
    // pende e resta indietro rispetto alla mano
    const k = 9.8 / p.lungo; p.vx += (-k * p.ax - 2.2 * p.vx - a.x * 1.1) * dt; p.vz += (-k * p.az - 2.2 * p.vz - a.z * 1.1) * dt;
    p.ax = Math.max(-1.3, Math.min(1.3, p.ax + p.vx * dt)); p.az = Math.max(-1.3, Math.min(1.3, p.az + p.vz * dt)); p.g.rotation.set(-p.az, 0, p.ax);
    if ((p.goccia -= dt) < 0) { p.goccia = 0.05; G.goccia(p.g.position.x + caso(-0.2, 0.2), p.g.position.y - p.lungo * caso(0.4, 1), p.g.position.z + caso(-0.2, 0.2)); }
  }
  function lancia(p, x, z) {
    p.q0.copy(p.g.quaternion); p.c.set(0, -p.lungo / 2, 0).applyQuaternion(p.q0).add(p.g.position);
    const dx = x - p.c.x, dz = z - p.c.z, d = Math.hypot(dx, dz) || 1, T = Math.max(0.36, d / 15);
    p.v.set(dx / T, (y0() + 1.25 - p.c.y) / T + 4.9 * T, dz / T); p.asse.set(dz / d, 0, -dx / d); p.ang = 0; p.tVolo = 0; p.stato = 'volo'; p.goccia = 0;
  }
  function inVolo(p, dt) {
    p.tVolo += dt; p.v.y -= 9.8 * dt; p.c.addScaledVector(p.v, dt); p.ang += 8.5 * dt;
    p.g.quaternion.setFromAxisAngle(p.asse, p.ang).multiply(p.q0); v.set(0, -p.lungo / 2, 0).applyQuaternion(p.g.quaternion); p.g.position.copy(p.c).sub(v);
    if ((p.goccia -= dt) < 0) { p.goccia = 0.025; G.goccia(p.c.x, p.c.y, p.c.z); }
    // tutto il corpo, dalla testa ai piedi: se una parte ti tocca è finita
    for (const k of [-0.85, 0, 0.85]) { const x = p.c.x + v.x * k, y = p.c.y + v.y * k - y0(), z = p.c.z + v.z * k; if (y < 2.1 && Math.hypot(x - io.x, z - io.z) < 0.62) { esplode(p, null, true); return; } }
    if (p.tVolo < 0.08) return;
    const e = esce(p.c.x - CASA.x, p.c.z - CASA.z, p.c.y - y0(), 0.3);
    if (e) esplode(p, e); else if (p.c.y < y0() + 0.3) esplode(p, null);
  }
  function esplode(p, e, addosso = false) {
    p.stato = 'via'; p.g.visible = false; let nx = 0, nz = 0, muro = null;
    if (e) {   // la faccia del muro o della colonna dove si è spiaccicato
      const s = e[2]; if (Math.abs(e[0]) > Math.abs(e[1])) nx = Math.sign(e[0]); else nz = Math.sign(e[1]);
      if (s === 'muro') muro = { x: nx ? CASA.x - nx * MURI.x : p.c.x, z: nz ? CASA.z - nz * MURI.z : p.c.z, k: 1 };
      else if (s.h > 2) muro = { x: CASA.x + s.x + nx * s.a, z: CASA.z + s.z + nz * s.b, k: 0.23 };
    }
    for (let k = 0; k < 46; k++) { const an = caso(0, 6.28); sasso(p.c.x + nx * 0.2, p.c.y + caso(-0.4, 0.5), p.c.z + nz * 0.2, Math.sin(an) + nx * 0.8, Math.cos(an) + nz * 0.8, caso(0.8, 4.6), CARNI[Math.random() * 4 | 0], addosso ? 0.45 : 0.8); }
    spinta(p.c.x, p.c.z, 4, 3); G.esplode(p.c, nx, nz, muro, addosso);
  }
  function rimettiAppesi() { for (const p of APPESI) { p.stato = 'appeso'; p.g.visible = true; p.g.position.copy(p.casa); p.ax = p.az = p.vx = p.vz = 0; p.g.rotation.set(0, 0, 0); } G.pulisciMuri(); }
  function muoviCose(dt) {
    for (let i = 0; i < sassi.length; i++) { const s = sassi[i]; if (s.fermo) continue; cade(s, dt, s.s * 0.4); s.rx += s.g * dt * (s.vy ? 1 : 0.2); _o.position.set(s.x, s.y, s.z); _o.rotation.set(s.rx, s.ry, 0); _o.scale.setScalar(s.s); _o.updateMatrix(); mS.setMatrixAt(i, _o.matrix); mS.instanceMatrix.needsUpdate = true; }
    for (const c of candele) if (c.volo && !c.volo.fermo) {
      const o = c.volo; cade(o, dt, 0.04); o.rx += o.g * dt; if (o.fermo) o.rx = Math.PI / 2;
      c.cera.position.set(o.x - CASA.x, o.y - quota(CASA.x, CASA.z), o.z - CASA.z); c.cera.rotation.set(o.rx, 0, o.rx * 0.3);
    }
    for (const p of APPESI) {
      if (p.stato === 'mano') { inMano(p, dt); continue; }
      if (p.stato === 'volo') { for (let k = 0; k < 3 && p.stato === 'volo'; k++) inVolo(p, dt / 3); continue; }
      if (p.stato === 'via') continue;
      const k = 9.8 / p.lungo; p.vx += (-k * p.ax - 0.55 * p.vx) * dt; p.vz += (-k * p.az - 0.55 * p.vz) * dt; p.ax += p.vx * dt; p.az += p.vz * dt;
      // il muro: ci sbatte e rimbalza
      if (p.az * p.nz < -0.03) { p.az = -0.03 * p.nz; if (Math.abs(p.vz) > 0.7) G.tonfo(p.g.position); p.vz *= -0.35; }
      p.ax = Math.max(-1, Math.min(1, p.ax)); p.az = Math.max(-1.1, Math.min(1.1, p.az));
      p.g.rotation.set(-p.az, 0, p.ax, 'XYZ');
      if ((p.goccia -= dt) < 0 && Math.hypot(io.x - p.g.position.x, io.z - p.g.position.z) < 12) { p.goccia = caso(0.5, 2.6); G.goccia(p.g.position.x + p.ax * p.lungo + caso(-0.1, 0.1), p.g.position.y - p.lungo, p.g.position.z + p.az * p.lungo + p.nz * 0.12); }
      // Papi che ci passa addosso
      if (papi.stato === 'boss' && papi.g.visible && !inAria()) { const dx = p.g.position.x - papi.x, dz = p.g.position.z - papi.z, d = Math.hypot(dx, dz); if (d < 1.7 && Math.hypot(papi.vel, B.vx, B.vz) > 1) dondola(p, dx / (d || 1) * 7 * dt, dz / (d || 1) * 7 * dt); }
    }
    if (papi.stato === 'boss' && papi.g.visible && !papi.rag && !inAria()) for (const c of candele) if (!c.volo && Math.hypot(CASA.x + c.x - papi.x, CASA.z + c.z - papi.z) < 0.6) butta(c, B.dir[0], B.dir[1], 1.5 + papi.vel * 0.3);
  }

  /* ── LA LOTTA ──
     entra → gira → (prepara → carica | prepara → artiglia | prepara → salta) → scoperto o sbatte → gira ...
     Le roncolate contano quando è scoperto, quando ha sbattuto, o se lo prendi mentre alza il braccio. */
  const ferite = () => 5 - B.vita(), foga = () => 1 + ferite() * 0.14;
  const passa = (s, dopo = 0) => { B.stato = s; B.t = 0; B.dopo = dopo; B.fatto = false; };
  const gira = (verso, dt, vmax) => { let d = verso - papi.rot; d = Math.atan2(Math.sin(d), Math.cos(d)); papi.rot += Math.max(-vmax * dt, Math.min(vmax * dt, d)); };
  // la direzione, schivando le colonne che ha davanti
  function schiva(dx, dz) {
    const px = papi.x - CASA.x, pz = papi.z - CASA.z;
    for (const s of SOLIDI) {
      const ox = s.x - px, oz = s.z - pz, av = ox * dx + oz * dz, lat = ox * -dz + oz * dx;
      if (av > 0 && av < 2.6 && Math.abs(lat) < 1.35) { const k = (lat > 0 ? -1 : 1) * (1.35 - Math.abs(lat)) * 1.3; dx += -dz * k; dz += dx * k; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; }
    }
    return [dx, dz];
  }
  function entra() {
    passa('entra'); RG.attivo = false; B.volo = null; B.visto = {}; LUME.rimetti(); B.vx = B.vz = B.alto = B.su = B.buio = B.rosso = B.serie = B.tiri = 0; rimettiAppesi(); FORZE[0].fill(0); FORZE[1].fill(0); B.ultimo = '';
    for (const c of candele) { c.volo = null; c.accesa = true; c.fiamma.visible = true; c.cera.position.set(c.x, 0.29, c.z); c.cera.rotation.set(0, 0, 0); }
    sassi.length = 0; mS.count = 0; iS = 0;
  }
  // prima di lui: la sala è vuota e giri fra i corpi (gioco.js, aggiornaIspezione)
  function ispeziona() { entra(); passa('ispeziona'); }
  // il figlio in mano arriva fino a te, o c'è una colonna in mezzo?
  function tiroLibero() {
    const p = B.figlio.g.position, bx = io.x - p.x, bz = io.z - p.z, l2 = bx * bx + bz * bz || 1;
    return !COLONNE.some(c => { const k = Math.max(0, Math.min(1, ((X + c.x - p.x) * bx + (Z + c.z - p.z) * bz) / l2)); return Math.hypot(p.x + bx * k - X - c.x, p.z + bz * k - Z - c.z) < 1; });
  }
  function prendiLaMira() { passa('mira'); B.libero = B.graffio = 0; B.az = G.recita('urlo', true, 0.2); G.verso('carica'); }
  function scegli(d) {
    const f = ferite(); let m;
    // quelle già viste possono tornare, una volta ogni tanto
    const alte = ['colonna', 'parete', 'lampadario'].filter(n => B.visto[n] && n !== B.ultimo && puo(n)); if (alte.length && Math.random() < 0.24) { arrampica(alte[Math.random() * alte.length | 0]); return; }
    if (d < 3.3) m = f >= 2 && Math.random() < 0.3 ? 'salto' : 'artiglio';
    else m = f >= 2 && B.ultimo !== 'salto' && Math.random() < 0.45 ? 'salto' : 'carica';
    B.ultimo = B.mossa = m; passa('prepara');
    if (m === 'artiglio') { const c = G.recita('urlo', true, 0.1); if (c) c.timeScale = 1.5 * foga(); G.verso('grugnito'); }
    else if (m === 'carica') { G.recita('gattona', false, 0.18); G.verso('carica'); }
    else { G.recita('striscia', false, 0.2); G.verso('salto'); }
  }
  const puo = n => n !== 'lampadario' || LUME.su();
  // il colpo di roncola: 'danno', 'morte' o 'striscio'
  function colpito(dx, dz) {
    const scoperto = B.stato === 'scoperto' || B.stato === 'sbatte' || (B.stato === 'prepara' && B.mossa === 'artiglio') || (B.stato === 'artiglio' && !B.fatto);
    if (['morto', 'entra', 'ispeziona', 'compone'].includes(B.stato) || inAria()) return null;
    if (!scoperto) { frusta(dx, dz, 2.2); B.vx += dx * 1.4; B.vz += dz * 1.4; return 'striscio'; }
    if (B.togli() <= 0) { passa('morto'); return 'morte'; }
    frusta(dx, dz, 8.5); B.vx += dx * 7.5; B.vz += dz * 7.5; B.alto = 0; passa('colpito'); G.recita('guardia', false, 0.12);
    return 'danno';
  }
  function sbatti(u) {
    passa('sbatte', 2.3 - ferite() * 0.15); const l = Math.hypot(u.dx, u.dz) || 1, nx = u.dx / l, nz = u.dz / l;
    B.vx = nx * 3; B.vz = nz * 3; papi.vel = 0; frusta(-nx, -nz, 7);
    if (u.chi !== 'muro' && !(u.chi.h > 2)) rompi(u.x, y0() + 0.4, u.z, nx, nz, 5); else rompi(u.x - nx * 0.3, y0() + 1.7, u.z - nz * 0.3, nx, nz, 22);
    spinta(u.x, u.z, 4, 3); G.schianto(1); if (u.chi.h > 2) G.macerie(); const c = G.recita('urlo', true, 0.12); if (c) { c.time = 1.5; c.timeScale = 0.35; }
  }
  function aggiorna(dt) {
    B.t += dt;
    const dx = io.x - papi.x, dz = io.z - papi.z, d = Math.hypot(dx, dz) || 0.01, verso = Math.atan2(dx, dz), f = ferite();
    papi.vel = 0;
    // la spinta delle botte, che si smorza
    papi.x += B.vx * dt; papi.z += B.vz * dt; const fr = Math.exp(-dt * 4.2); B.vx *= fr; B.vz *= fr;
    B.buio = Math.max(0, B.buio - dt); const rosso = B.furie || B.stato === 'carica' ? 1 : 0; B.rosso += (rosso - B.rosso) * Math.min(1, dt * 5);
    const s = B.stato;
    if (inAria()) { lassu(dt, d); return; }
    if (s === 'rincorsa') {
      const tx = B.presa[0] - papi.x, tz = B.presa[1] - papi.z, l = Math.hypot(tx, tz) || 1, [mx, mz] = l > 1.2 ? schiva(tx / l, tz / l) : [tx / l, tz / l], vv = Math.min(6.4 + 0.4 * f, 1.5 + l * 6);
      papi.x += mx * vv * dt; papi.z += mz * vv * dt; papi.vel = vv; B.dir = [mx, mz];
      const g = l > 1.3 ? Math.atan2(mx, mz) : B.mossa === 'parete' ? Math.atan2(B.presa[2], B.presa[3]) : B.teta + Math.PI; gira(g, dt, 9); let m = g - papi.rot; m = Math.abs(Math.atan2(Math.sin(m), Math.cos(m)));
      if ((l < 0.45 && m < 0.7) || (l < 1.6 && B.t > 1.6) || B.t > 2.6) aggrappa();
    } else if (s === 'entra') { gira(verso, dt, 3); if (B.t > 3) { passa('gira', 1.4); G.recita('avanza', false, 0.35); } }
    else if (s === 'gira') {
      // ti gira intorno, a quattro metri e mezzo, e si avvicina quando sta per partire
      gira(verso, dt, 4.5 + f);
      if (B.t < 0.1 && Math.random() < 0.3) B.giro = -B.giro;
      const vuole = 4.4 - 1.2 * dolce(B.t / (B.dopo || 1)), ux = dx / d, uz = dz / d, k = Math.max(-1, Math.min(1, (d - vuole) * 0.9));
      let mx = ux * k - uz * B.giro * 0.8, mz = uz * k + ux * B.giro * 0.8; const l = Math.hypot(mx, mz) || 1; [mx, mz] = schiva(mx / l, mz / l);
      const vv = (1.9 + 0.35 * f) * (G.abbagliato() ? 0.6 : 1); papi.x += mx * vv * dt; papi.z += mz * vv * dt; papi.vel = vv; B.dir = [mx, mz];
      if (B.urto && B.urto.quanto > 0.02) { B.incastro = (B.incastro || 0) + dt; if (B.incastro > 0.35) { B.incastro = 0; B.giro = -B.giro; } }
      if (B.t > B.dopo) scegli(d);
    } else if (s === 'prepara') {
      const lungo = (B.mossa === 'carica' ? 0.95 : B.mossa === 'salto' ? 0.75 : 0.5) / foga();
      if (B.t < lungo - 0.22) gira(verso, dt, 7);      // poi la mira è presa: da lì si schiva
      else if (!B.fatto) { B.fatto = true; const k = B.mossa === 'salto' ? 1 : 0; B.dir = [dx / d, dz / d]; B.meta = [io.x + G.vel()[0] * 0.25 * k, io.z + G.vel()[1] * 0.25 * k]; }
      if (B.mossa === 'carica') { papi.x -= Math.sin(papi.rot) * 0.55 * dt; papi.z -= Math.cos(papi.rot) * 0.55 * dt; papi.vel = 0.5; }   // si carica all'indietro
      if (B.t > lungo) {
        if (B.mossa === 'carica') { passa('carica'); G.recita(f >= 2 ? 'scatto' : 'gattona', false, 0.1); papi.rot = Math.atan2(B.dir[0], B.dir[1]); }
        else if (B.mossa === 'salto') { passa('salta'); B.da = [papi.x, papi.z]; const c = G.recita('urlo', true, 0.08); if (c) c.timeScale = 2.2; }
        else { passa('artiglio'); G.verso('artiglio'); }
      }
    } else if (s === 'carica') {
      const v1 = (6.6 + 0.5 * f) * Math.min(1, 0.35 + B.t * 4); papi.vel = v1;
      // corregge appena la mira
      let g = verso - Math.atan2(B.dir[0], B.dir[1]); g = Math.atan2(Math.sin(g), Math.cos(g));
      if (Math.abs(g) < 1.2) { const an = Math.atan2(B.dir[0], B.dir[1]) + Math.max(-0.7 * dt, Math.min(0.7 * dt, g)); B.dir = [Math.sin(an), Math.cos(an)]; papi.rot = an; }
      papi.x += B.dir[0] * v1 * dt; papi.z += B.dir[1] * v1 * dt;
      if (d < 1.45) { G.prendi(); return; }
      const u = B.urto; if (B.t > 0.12 && u && u.quanto > 0.02 && (u.dx * B.dir[0] + u.dz * B.dir[1]) / u.quanto < -0.5) sbatti(u);
      else if (B.t > 1.5) { passa('scoperto', 0.9); B.vx = B.dir[0] * 4; B.vz = B.dir[1] * 4; G.recita('guardia', false, 0.25); }
    } else if (s === 'artiglio') {
      // il braccio scende: ti prende se gli stai davanti a meno di tre metri
      if (!B.fatto) { B.vx += B.dir[0] * 16 * dt; B.vz += B.dir[1] * 16 * dt; }
      if (B.t > 0.2 && !B.fatto) {
        B.fatto = true; frusta(B.dir[0], B.dir[1], 4);
        if (d < 2.7 && (dx * B.dir[0] + dz * B.dir[1]) / d > 0.35) G.ferisci(dx / d, dz / d);
      }
      if (B.t > 0.45) { passa('scoperto', 1.05 - f * 0.07); }
    } else if (s === 'salta') {
      const T = 0.72, k = Math.min(1, B.t / T); B.alto = Math.sin(Math.PI * k) * 1.5; papi.vel = 0;
      papi.x = B.da[0] + (B.meta[0] - B.da[0]) * k * 0.9; papi.z = B.da[1] + (B.meta[1] - B.da[1]) * k * 0.9;
      if (k >= 1) {
        B.alto = 0; passa('scoperto', 1.5 - f * 0.08); frusta(B.dir[0], B.dir[1], 5); G.schianto(0.8);
        for (let n = 0; n < 12; n++) { const an = n / 12 * 6.28; sasso(papi.x + Math.sin(an) * 0.8, y0() + 0.1, papi.z + Math.cos(an) * 0.8, Math.sin(an), Math.cos(an), 2.4); }
        G.polvere(papi.x, y0() + 0.1, papi.z, 0, 0); spinta(papi.x, papi.z, 4.5, 3.5);
        if (d < 2.3) G.ferisci(dx / d, dz / d);
      }
    } else if (s === 'scoperto' || s === 'sbatte') {
      if (s === 'scoperto' && B.t > 0.3) gira(verso, dt, 1.2);
      if (B.t > B.dopo) dopoColpo(d);
    } else if (s === 'colpito') {
      if (B.t > 0.75) {
        const v0 = B.vita();
        // a metà e alla fine si incazza: urla, le candele si spengono, restano gli occhi
        if ((v0 === 3 || v0 === 1) && B.furie !== v0) { B.furie = v0; passa('urla'); B.buio = 9; for (const c of candele) if (!c.volo) c.fiamma.visible = false; const c = G.recita('urlo', true, 0.15); if (c) c.timeScale = 1.4; G.verso('urlo'); spinta(papi.x, papi.z, 6, 1.5); }
        else dopoColpo(d);
      }
    } else if (s === 'urla') {
      gira(verso, dt, 4);
      if (B.t > 1.7) {   // incazzato: va a staccare uno dei figli. Due volte al massimo, una per corpo
        const li = APPESI.filter(p => p.stato === 'appeso').sort((p, r) => Math.hypot(p.casa.x - papi.x, p.casa.z - papi.z) - Math.hypot(r.casa.x - papi.x, r.casa.z - papi.z));
        if (li.length && B.tiri < 2) { B.tiri++; B.figlio = li[0]; passa('va'); G.recita('scatto', false, 0.2); } else dopoColpo(d);
      }
    } else if (s === 'va') {
      const p = B.figlio, tx = p.casa.x - papi.x, tz = p.casa.z + p.nz * 1.35 - papi.z, l = Math.hypot(tx, tz) || 1, [mx, mz] = l > 1.5 ? schiva(tx / l, tz / l) : [tx / l, tz / l], vv = Math.min(5.6, 1 + l * 4);
      papi.x += mx * vv * dt; papi.z += mz * vv * dt; papi.vel = vv; B.dir = [mx, mz]; gira(l > 1 ? Math.atan2(mx, mz) : p.nz > 0 ? Math.PI : 0, dt, 9);
      if (l < 0.25 || B.t > 4) { passa('strappa'); B.az = G.recita('urlo', true, 0.12); }
    } else if (s === 'strappa') {
      const p = B.figlio; gira(p.nz > 0 ? Math.PI : 0, dt, 10);
      if (B.t > 0.5 && !B.fatto) { B.fatto = true; p.stato = 'mano'; G.strappo(p.casa, p.nz); frusta(0, p.nz, 5); }
      if (B.az && B.az.time > 0.6) { B.az.time = 0.6; B.az.timeScale = 0; }   // resta con le braccia in alto
      if (B.t > 0.95) { if (tiroLibero()) prendiLaMira(); else { passa('cerca'); B.graffio = B.libero = 0; G.recita('avanza', false, 0.25); G.verso('grugnito'); } }
    } else if (s === 'cerca') {   // hai una colonna davanti: non lo spreca, ti viene addosso col figlio in mano finché non ti ha a tiro
      gira(verso, dt, 6); const [mx, mz] = schiva(dx / d, dz / d), fiata = B.t < (B.graffio || 0) - 1, vv = fiata ? 0 : Math.min(4.2, 2.2 + 0.35 * f + B.t * 0.25); papi.vel = vv; B.dir = [mx, mz];
      if (d > 1.3) { papi.x += mx * vv * dt; papi.z += mz * vv * dt; }
      B.libero = tiroLibero() ? (B.libero || 0) + dt : 0;
      if (d < 1.9 && B.t > (B.graffio || 0)) { B.graffio = B.t + 2.4; frusta(dx / d, dz / d, 4); G.verso('artiglio'); G.ferisci(dx / d, dz / d); return; }
      if (B.libero > 0.25 && d > 2.2) prendiLaMira();
    } else if (s === 'mira') {
      const lungo = 1.25 / foga(); if (B.az) { B.az.time = 0.6; B.az.timeScale = 0; }
      if (B.t < lungo - 0.15) { gira(verso, dt, 7); B.meta = [io.x, io.z]; B.dir = [dx / d, dz / d]; }
      if (B.t > lungo) { if (B.az) B.az.timeScale = 2.4; frusta(B.dir[0], B.dir[1], 6); G.verso('artiglio'); G.verso('urlo'); lancia(B.figlio, B.meta[0], B.meta[1]); passa('scoperto', 1.5); }
    }
    if (B.buio <= 0) for (const c of candele) if (!c.volo && !c.fiamma.visible) c.fiamma.visible = true;
  }
  // dopo una mossa: da ferito a volte ne fa subito un'altra
  function dopoColpo(d) {
    // ognuna si vede almeno una volta: la colonna dopo la prima roncolata, la parete dopo la terza, il lampadario alla fine
    const f = ferite(), n = f >= 4 && !B.visto.lampadario ? 'lampadario' : f >= 3 && !B.visto.parete ? 'parete' : f >= 1 && !B.visto.colonna ? 'colonna' : ''; if (n && puo(n)) { B.serie = 0; arrampica(n); return; }
    if (ferite() >= 3 && B.serie < 1 && Math.random() < 0.55) { B.serie++; scegli(d); return; }
    B.serie = 0; passa('gira', Math.max(0.7, 2.1 - ferite() * 0.33) * caso(0.8, 1.2)); G.recita('avanza', false, 0.3);
  }
  // un punto qualunque (il ragdoll): fuori dalla roba. Dice se ha toccato
  function fuori(p, r) { const e = esce(p.x - CASA.x, p.z - CASA.z, p.y - y0(), r); if (!e || Math.abs(p.x - CASA.x) > 9 || Math.abs(p.z - CASA.z) > 11) return false; p.x += e[0]; p.z += e[1]; return true; }
  // quanto entra ancora nella roba, per i test
  function dentro() {
    const O = ossa(papi), pav = y0(); let peggio = 0, giu = 0, chi = '';
    papi.g.updateMatrixWorld(true);
    for (const n of [...Object.keys(BUSTO), 'LeftHand', 'RightHand', 'LeftForeArm', 'RightForeArm']) { if (!O[n]) continue; O[n].getWorldPosition(v); const e = esce(v.x - CASA.x, v.z - CASA.z, v.y - pav, 0.1); if (e) { const l = Math.hypot(e[0], e[1]); if (l > peggio) { peggio = l; chi = n; } } giu = Math.max(giu, pav - v.y); }
    return { muri: +peggio.toFixed(2), chi, pavimento: +giu.toFixed(2) };
  }
  Object.assign(B, { visto: {}, inAria, arrampica, RG, entra, ispeziona, passa, aggiorna, corpo, muoviCose, colpito, fuori, dentro, appendi, rimettiAppesi, APPESI, dondola, spinta, frusta, candele, esce, COLONNE });
  return B;
}
