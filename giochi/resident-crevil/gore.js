/* Il gore di Resident Crevil (Leo, 22/12: "un po' più incisivo", con la botta grossa quando uccidi).
   Colpo = uno schizzo e qualche goccia in faccia. Morte = la vampata, i brandelli che rimbalzano, la ferita che
   zampilla a battiti mentre il corpo cade, la striscia dove scivola, la pozza che si allarga, i tronchi vicini
   macchiati che colano e lo schermo sporco. Tutto a cubetti, come il resto: un InstancedMesh solo.
   Il gioco gli passa il terreno e i tronchi; i suoni li fa gioco.js. */
const N = 900;                       // cubetti in tutto: i nuovi prendono il posto dei più vecchi
const SANGUE = 0x5c0507, VENE = 0x3d0305, CARNE = 0x74211c, OSSO = 0x9a8f78;
const GOCCIA = 0, BRANDELLO = 1;     // il brandello rimbalza e perde gocce

export function creaGore(THREE, { scena, suolo, tronchi, ps1 }) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.045, 0.045, 0.045), ps1(new THREE.MeshLambertMaterial({ color: 0xffffff })), N);
  mesh.frustumCulled = false; mesh.count = 0;
  mesh.setColorAt(0, new THREE.Color(SANGUE));   // il colore è di ogni cubetto
  scena.add(mesh);
  const matPozza = ps1(new THREE.MeshLambertMaterial({ color: 0x260103, polygonOffset: true, polygonOffsetFactor: -2 }));
  const parti = [], pozze = [], zampilli = [], _o = new THREE.Object3D(), _c = new THREE.Color(), _v = new THREE.Vector3(), _z = new THREE.Vector3(0, 0, 1);
  let indice = 0, vicini = [];
  const caso = (a, b) => a + Math.random() * (b - a);

  function nuovo(q, colore) {
    const i = indice++ % N;
    q.t = 0; q.stato = 'vola'; q.i = i; parti[i] = q;
    mesh.setColorAt(i, _c.set(colore)); mesh.instanceColor.needsUpdate = true;
    mesh.count = Math.min(N, indice);
    return q;
  }
  // n cubetti da (x, y, z) verso (dx, dz); colore e grana servono anche per le schegge di legno
  function schizza(x, y, z, dx, dz, n, forza, colore = SANGUE, grana = 1, largo = 1.6) {
    const a0 = Math.atan2(dx, dz);
    for (let k = 0; k < n; k++) {
      const a = a0 + (Math.random() - 0.5) * largo, v = forza * caso(0.3, 1.25);
      nuovo({ x, y, z, vx: Math.sin(a) * v, vy: 0.6 + Math.random() * 0.95 * forza, vz: Math.cos(a) * v, s: caso(0.5, 1.7) * grana, tipo: GOCCIA, scheggia: colore !== SANGUE },
        colore === SANGUE && Math.random() < 0.35 ? VENE : colore);
    }
  }
  function brandelli(x, y, z, dx, dz, n, forza) {
    const a0 = Math.atan2(dx, dz);
    for (let k = 0; k < n; k++) {
      const a = a0 + (Math.random() - 0.5) * 2.2, v = forza * caso(0.35, 1);
      nuovo({ x, y, z, vx: Math.sin(a) * v, vy: caso(1.6, 4), vz: Math.cos(a) * v, s: caso(1.3, 3), lungo: caso(0.5, 1.5), tipo: BRANDELLO, perde: 0, salti: 0 },
        Math.random() < 0.22 ? OSSO : Math.random() < 0.5 ? CARNE : SANGUE);
    }
  }
  // una macchia già per terra (la striscia del corpo che scivola)
  function macchia(x, z, s) {
    const q = nuovo({ x, y: suolo(x, z) + 0.012, z, vx: 0, vy: 0, vz: 0, s, tipo: GOCCIA }, Math.random() < 0.5 ? VENE : SANGUE);
    posaGiu(q);
  }
  function posaGiu(q) {
    q.stato = 'giu';
    if (q.tipo === GOCCIA && !q.scheggia) { mesh.setColorAt(q.i, _c.set(Math.random() < 0.5 ? 0x420406 : 0x2a0203)); mesh.instanceColor.needsUpdate = true; }   // per terra scurisce
    _o.position.set(q.x, q.y, q.z); _o.rotation.set(0, q.s * 5 + q.x, 0);
    if (q.tipo === BRANDELLO) _o.scale.set(q.s, q.s * 0.55, q.s * q.lungo);
    else _o.scale.set(q.s * (q.scheggia ? 1 : 1.1), 0.12, q.s * (q.scheggia ? 3 : caso(0.8, 2.2)));
    _o.updateMatrix(); mesh.setMatrixAt(q.i, _o.matrix);
  }
  // sul tronco: una macchia piatta sulla corteccia, che poi cola
  function appiccica(q, tr, dx, dz, d, r) {
    q.stato = 'cola'; q.t = 0; q.nx = dx / d; q.nz = dz / d; q.x = tr.x + q.nx * r; q.z = tr.z + q.nz * r;
    q.fine = Math.random() < 0.4 ? caso(3, 9) : 0; q.vuole = q.fine ? caso(3, 9) : caso(1, 2); q.lungo = 1;
  }
  function pozza(x, z, r) {
    const n = 18, raggi = Array.from({ length: n }, () => r * caso(0.68, 1.15)), geo = new THREE.BufferGeometry(), idx = [];
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 1) * 3), 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((n + 1) * 3).map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    for (let i = 0; i < n; i++) idx.push(0, 1 + i, 1 + (i + 1) % n);
    geo.setIndex(idx);
    const m = new THREE.Mesh(geo, matPozza); m.frustumCulled = false; scena.add(m);
    pozze.push({ m, x, z, raggi, t: 0 });
    if (pozze.length > 5) { const v = pozze.shift(); scena.remove(v.m); v.m.geometry.dispose(); }
  }
  // si allarga seguendo il terreno: un cerchio piatto sul pendio finirebbe mezzo sottoterra
  function allarga(p) {
    const a = p.m.geometry.attributes.position, k = Math.sqrt(Math.min(1, p.t / 9)), n = p.raggi.length;
    a.setXYZ(0, p.x, suolo(p.x, p.z) + 0.035, p.z);
    for (let i = 0; i < n; i++) {
      const an = i / n * Math.PI * 2, x = p.x + Math.sin(an) * p.raggi[i] * k, z = p.z + Math.cos(an) * p.raggi[i] * k;
      a.setXYZ(i + 1, x, suolo(x, z) + 0.03, z);
    }
    a.needsUpdate = true;
  }
  // la ferita che zampilla: dove() dà il punto (Vector3) finché il corpo c'è, null quando sparisce
  function zampilla(dove, dx, dz, dura = 3.2) { zampilli.push({ dove, a: Math.atan2(dx, dz), t: 0, dura, resto: 0, ux: null, uz: null }); }

  /* ── addosso: il sangue inzuppa il modello attorno alla ferita, tingendo i vertici (così segue le ossa) ── */
  const pelli = g => { const l = []; g.traverse(o => { if (o.isSkinnedMesh) l.push(o); }); return l; };
  // da pulito: va chiamato quando nasce, così lo shader coi colori è pronto prima della botta
  function pulisciCorpo(g) {
    for (const m of pelli(g)) {
      const geo = m.geometry, c = geo.attributes.color;
      if (c) { c.array.fill(1); c.needsUpdate = true; }
      else { geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(1), 3)); m.material.vertexColors = true; m.material.needsUpdate = true; }
    }
  }
  function inzuppa(g, v, raggio) {
    for (const m of pelli(g)) {
      const c = m.geometry.attributes.color; if (!c) continue;
      for (let i = 0; i < c.count; i++) {
        const d = m.getVertexPosition(i, _v).applyMatrix4(m.matrixWorld).distanceTo(v);
        // a chiazze: il bordo è frastagliato e le colate vanno in giù
        const orlo = raggio * (0.7 + 0.3 * Math.sin(_v.x * 31 + _v.y * 17) * Math.sin(_v.z * 29 - _v.y * 11)) * (_v.y < v.y ? 1.35 : 0.9);
        if (d < orlo) { const k = 0.55 + 0.45 * (d / orlo); c.setXYZ(i, 0.34 * k, 0.02, 0.025); }
      }
      c.needsUpdate = true;
    }
  }

  /* ── lo schermo: macchie grosse che colano, disegnate piccole e ingrandite coi pixel in vista ── */
  const tela = document.createElement('canvas'), W = tela.width = 240, H = tela.height = 135, g = tela.getContext('2d');
  tela.id = 'sangue'; document.getElementById('sangue')?.replaceWith(tela);
  let gocce = [], tSchermo = 0, duraSchermo = 1;
  function schermo(n, dura) {
    if (tSchermo >= duraSchermo) gocce = [];
    for (let k = 0; k < n; k++) {
      // più sui bordi che in mezzo: devi poter vedere
      const an = Math.random() * 6.28, l = caso(0.52, 1.05), r = Math.random() < 0.25 ? caso(5, 11) : caso(1, 4);
      const pezzi = Array.from({ length: r > 4 ? 7 : 2 }, () => [caso(-1, 1) * r * 1.3, caso(-1, 1) * r * 1.3, r * caso(0.15, 0.45)]);
      gocce.push({ x: W / 2 + Math.cos(an) * l * W / 2, y: H / 2 + Math.sin(an) * l * H / 2, r, pezzi, giu: 0, v: r > 3 ? caso(3, 13) : 0 });
    }
    if (gocce.length > 60) gocce.splice(0, gocce.length - 60);
    tSchermo = 0; duraSchermo = dura;
  }
  function disegnaSchermo(dt) {
    if (tSchermo >= duraSchermo) return;
    tSchermo += dt; g.clearRect(0, 0, W, H);
    if (tSchermo >= duraSchermo) { tela.style.opacity = 0; return; }
    tela.style.opacity = Math.min(1, (duraSchermo - tSchermo) / (duraSchermo * 0.55)) * 0.92;
    for (const q of gocce) {
      q.giu += q.v * dt * Math.max(0, 1 - tSchermo / duraSchermo);
      g.fillStyle = '#4c0406'; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.fill();
      for (const [x, y, r] of q.pezzi) { g.beginPath(); g.arc(q.x + x, q.y + y, r, 0, 7); g.fill(); }
      if (q.giu > 1) { const w = Math.max(1, q.r * 0.35); g.fillRect(q.x - w / 2, q.y, w, q.r + q.giu); g.beginPath(); g.arc(q.x, q.y + q.r + q.giu, w * 0.8, 0, 7); g.fill(); }
    }
  }

  // la lama entra ma non basta
  function colpo(v, dx, dz, d) {
    schizza(v.x, v.y, v.z, dx, dz, 55, 3.4);
    schizza(v.x, v.y, v.z, -dx, -dz, 14, 1.6);
    brandelli(v.x, v.y, v.z, dx, dz, 3, 2.4);
    if (d < 3.2) schermo(9, 2.4);
  }
  // la kill
  function morte(v, dx, dz, d, dove) {
    vicini = []; tronchi(v.x, v.z, 6, tr => { if (!tr.basso && tr.mesh && Math.hypot(tr.x - v.x, tr.z - v.z) < 7) vicini.push(tr); });
    schizza(v.x, v.y, v.z, dx, dz, 190, 5.2);                          // il getto nel verso della lama
    schizza(v.x, v.y, v.z, dx, dz, 60, 2.2, SANGUE, 1.3, 6.28);        // e la vampata tutt'intorno
    schizza(v.x, v.y, v.z, -dx, -dz, 34, 2.4);                         // un po' addosso a te
    brandelli(v.x, v.y, v.z, dx, dz, 17, 4.2);
    zampilla(dove, dx, dz);
    if (d < 4) schermo(26, 5.5);
  }

  function vola(q, dt) {
    q.vy -= 9.8 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
    if (!q.scheggia) for (const tr of vicini) {
      const dx = q.x - tr.x, dz = q.z - tr.z, r = tr.r - 0.05;
      if (dx * dx + dz * dz > r * r) continue;
      if (q.tipo === GOCCIA) { appiccica(q, tr, dx, dz, Math.hypot(dx, dz) || 1, r + 0.02); return; }
      const d = Math.hypot(dx, dz) || 1; q.x = tr.x + dx / d * r; q.z = tr.z + dz / d * r; q.vx = dx / d * 0.6; q.vz = dz / d * 0.6;   // il brandello ci sbatte e cade
    }
    const s = suolo(q.x, q.z) + (q.tipo === BRANDELLO ? q.s * 0.013 : 0.012);
    if (q.y < s) {
      q.y = s;
      if (q.tipo === BRANDELLO && q.salti < 2 && q.vy < -1) { q.salti++; q.vy *= -0.32; q.vx *= 0.5; q.vz *= 0.5; macchia(q.x, q.z, q.s * 0.7); }
      else { posaGiu(q); return; }
    }
    if (q.tipo === BRANDELLO && (q.perde += dt) > 0.05) { q.perde = 0; nuovo({ x: q.x, y: q.y, z: q.z, vx: q.vx * 0.3, vy: 0, vz: q.vz * 0.3, s: caso(0.4, 0.9), tipo: GOCCIA }, SANGUE); }
    _o.position.set(q.x, q.y, q.z);
    if (q.tipo === BRANDELLO) { _o.rotation.set(q.t * 9, q.t * 7, 0); _o.scale.set(q.s, q.s * 0.7, q.s * q.lungo); }
    else {   // la goccia si allunga nel verso in cui vola
      const vv = Math.hypot(q.vx, q.vy, q.vz) || 1;
      _o.quaternion.setFromUnitVectors(_z, _v.set(q.vx / vv, q.vy / vv, q.vz / vv)); _o.scale.set(q.s * 0.7, q.s * 0.7, q.s * (1 + vv * 0.45));
    }
    _o.updateMatrix(); mesh.setMatrixAt(q.i, _o.matrix);
  }
  function cola(q, dt) {
    if (q.fine) q.lungo += (q.vuole - q.lungo) * Math.min(1, dt / q.fine * 2);
    _o.position.set(q.x, q.y - (q.lungo - 1) * q.s * 0.0225, q.z); _o.rotation.set(0, Math.atan2(q.nx, q.nz), 0);
    _o.scale.set(q.s * (q.fine ? 0.8 : 2), q.s * q.lungo, 0.3); _o.updateMatrix(); mesh.setMatrixAt(q.i, _o.matrix);
    if (q.t > (q.fine || 0) + 0.1) q.stato = 'giu';
  }
  function aggiorna(dt) {
    disegnaSchermo(dt);
    for (let i = zampilli.length - 1; i >= 0; i--) {
      const z = zampilli[i], p = z.dove(); z.t += dt;
      if (!p || z.t > z.dura) { zampilli.splice(i, 1); continue; }
      const forza = 1 - z.t / z.dura, battito = Math.pow(0.5 + 0.5 * Math.sin(z.t * 11), 3);
      z.resto += dt * 170 * battito * forza;
      const n = z.resto | 0; z.resto -= n;
      for (let k = 0; k < n; k++) {
        const a = z.a + caso(-0.3, 0.3), v = caso(0.7, 1.9) * (0.4 + forza);
        nuovo({ x: p.x, y: p.y, z: p.z, vx: Math.sin(a) * v, vy: caso(1.4, 3) * (0.35 + 0.65 * forza), vz: Math.cos(a) * v, s: caso(0.5, 1.3), tipo: GOCCIA }, SANGUE);
      }
      // il corpo striscia: lascia la scia
      if (p.y - suolo(p.x, p.z) < 0.4 && (z.ux === null || Math.hypot(p.x - z.ux, p.z - z.uz) > 0.07)) {
        z.ux = p.x; z.uz = p.z; for (let k = 0; k < 3; k++) macchia(p.x + caso(-0.13, 0.13), p.z + caso(-0.13, 0.13), caso(1, 2.4));
      }
    }
    let mosso = false;
    for (const q of parti) {
      if (!q || q.stato === 'giu') continue;
      q.t += dt; mosso = true; if (q.stato === 'vola') vola(q, dt); else cola(q, dt);
    }
    if (mosso || zampilli.length) mesh.instanceMatrix.needsUpdate = true;
    for (const p of pozze) if (p.t < 9) { p.t += dt; allarga(p); }
  }
  function pulisci() {
    indice = 0; mesh.count = 0; parti.length = 0; zampilli.length = 0; tSchermo = duraSchermo; tela.style.opacity = 0;
    for (const p of pozze.splice(0)) { scena.remove(p.m); p.m.geometry.dispose(); }
  }
  return { mesh, parti, pozze, schermo, pulisciCorpo, inzuppa, schizza, brandelli, pozza, colpo, morte, aggiorna, pulisci };
}
