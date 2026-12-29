/* L'attacco con la roncola in prima persona (Leo, 22/12: "uno swing molto ampio, molto forte, con un certo impatto").
   Qui c'è solo il gesto: dove va la lama, la scia, la testa che accompagna e la botta. Chi viene colpito, i suoni e il
   sangue stanno in gioco.js, che a CONTATTO dice cosa ha trovato la lama: null (aria), 'carne', 'morte' o 'legno'.
   Tutto è nello spazio della camera: x destra, y alto, -z avanti. */
const PULITA = 200;   // secondi per tornare pulita da zuppa (Leo, 26/12: "col tempo lentamente si pulisce")
const piano = k => k * k * (3 - 2 * k), esce = k => 1 - Math.pow(1 - k, 3), entra = k => k * k, dritto = k => k;
// una posa = dove sta la mano (m), dove punta la lama dal manico alla punta (a), dove guarda il filo (f), e la testa che
// accompagna (t): [imbardata (+ sinistra), beccheggio (+ su), rollio, in avanti in metri]
// s e g = spalla e gomito (dalla spalla): scelti perché il polso resti in asse con l'avambraccio, come chi mena davvero
// (al massimo 45 gradi avanti e indietro, 32 di lato, 70 di giro). Da fermo la punta è più vicina all'occhio della mano
// e la lama si vede quasi di taglio (Leo, 29/12). Se cambi una posa o la presa vanno ricalcolati
const RIPOSO = { m: [0.26, -0.22, -0.51], a: [-0.23, 0.89, 0.39], f: [0.11, 0.43, -0.9], s: [0.26, -0.34, 0.02], g: [0.12, -0.04, -0.23], t: [0, 0, 0, 0] };
// un colpo = [secondi, posa, come ci arriva]; `contatto` è quando la lama arriva, da `ancora` puoi rimenare
const ALTO = { contatto: 0.36, ancora: 0.66, fine: 0.98, scia: [0.29, 0.46], giri: [[0, RIPOSO],
  [0.25, { m: [0.31, 0.05, -0.33], a: [0.32, 0.69, 0.65], f: [0, 0.69, -0.73], s: [0.27, -0.32, 0.05], g: [0.08, 0.05, -0.24], t: [-0.05, 0.06, -0.04, -0.06] }, esce],
  [0.3, { m: [0.26, 0.08, -0.41], a: [0.25, 0.95, 0.19], f: [-0.05, 0.2, -0.98], s: [0.26, -0.31, 0.08], g: [0.04, 0.16, -0.24], t: [-0.03, 0.05, -0.02, 0] }, entra],
  [0.36, { m: [0.07, -0.1, -0.48], a: [0.37, 0.42, -0.83], f: [-0.36, -0.76, -0.55], s: [0.39, -0.21, 0.04], g: [-0.11, 0.04, -0.24], t: [0.02, -0.05, 0.02, 0.12] }, dritto],
  [0.42, { m: [-0.04, -0.26, -0.39], a: [0.02, -0.53, -0.85], f: [-0.89, -0.4, 0.23], s: [0.39, -0.27, 0.02], g: [-0.18, -0.02, -0.18], t: [0.05, -0.1, 0.04, 0.11] }, dritto],
  [0.56, { m: [-0.09, -0.42, -0.33], a: [-0.04, -0.86, -0.52], f: [-0.89, -0.21, 0.41], s: [0.38, -0.29, 0.02], g: [-0.2, -0.08, -0.14], t: [0.05, -0.1, 0.035, 0.06] }, esce],
  [0.76, { m: [0.18, -0.47, -0.45], a: [-0.29, 0.95, 0.11], f: [0.07, 0.14, -0.99], s: [0.21, -0.35, 0.05], g: [0.1, -0.16, -0.17], t: [0.01, -0.02, 0.01, 0] }, piano], [0.98, RIPOSO, piano]] };
const DRITTO = { contatto: 0.26, ancora: 0.46, fine: 0.86, scia: [0.19, 0.36], giri: [[0, RIPOSO],
  [0.17, { m: [0.38, -0.07, -0.33], a: [0.77, 0.53, 0.35], f: [0.24, 0.27, -0.93], s: [0.25, -0.35, 0.09], g: [0.08, -0.02, -0.25], t: [-0.09, 0.01, -0.03, -0.04] }, esce],
  [0.21, { m: [0.31, -0.06, -0.43], a: [0.87, 0.3, -0.4], f: [-0.43, 0.08, -0.9], s: [0.33, -0.39, 0.07], g: [-0.01, 0.11, -0.23], t: [-0.05, 0.01, -0.02, 0.02] }, entra],
  [0.26, { m: [0.1, -0.1, -0.47], a: [0.14, -0.27, -0.95], f: [-0.99, 0.02, -0.15], s: [0.35, -0.41, 0.01], g: [-0.11, 0.11, -0.19], t: [0.03, -0.01, 0.02, 0.1] }, dritto],
  [0.32, { m: [-0.13, -0.14, -0.37], a: [-0.67, -0.48, -0.57], f: [-0.73, 0.56, 0.39], s: [0.25, -0.45, 0.01], g: [-0.17, 0.13, -0.14], t: [0.09, -0.03, 0.04, 0.09] }, dritto],
  [0.44, { m: [-0.21, -0.17, -0.31], a: [-0.99, -0.16, 0.06], f: [-0.13, 0.92, 0.38], s: [0.13, -0.54, 0.01], g: [-0.13, 0.16, -0.14], t: [0.1, -0.03, 0.04, 0.05] }, esce],
  [0.66, { m: [0.11, -0.43, -0.46], a: [-0.19, 0.97, 0.13], f: [0.23, 0.17, -0.96], s: [0.18, -0.35, 0.08], g: [0, -0.15, -0.2], t: [0.02, -0.01, 0.01, 0] }, piano], [0.86, RIPOSO, piano]] };
const ROVESCIO = { contatto: 0.2, ancora: 0.44, fine: 0.84, scia: [0.13, 0.3], giri: [[0, DRITTO.giri[5][1]],
  [0.11, { m: [-0.21, -0.12, -0.35], a: [-0.77, 0.57, 0.28], f: [-0.09, 0.34, -0.94], s: [0.15, -0.34, 0.1], g: [-0.15, 0.1, -0.21], t: [0.1, 0, 0.03, -0.03] }, esce],
  [0.15, { m: [-0.13, -0.12, -0.43], a: [-0.82, 0.55, -0.17], f: [0.36, 0.26, -0.9], s: [0.05, -0.25, 0.15], g: [-0.08, 0.05, -0.26], t: [0.06, 0, 0.02, 0.02] }, entra],
  [0.2, { m: [0.18, -0.15, -0.49], a: [-0.24, 0.88, -0.41], f: [0.96, 0.14, -0.25], s: [0.05, -0.24, 0.1], g: [0.03, 0.02, -0.26], t: [-0.02, -0.01, -0.02, 0.1] }, dritto],
  [0.26, { m: [0.3, -0.21, -0.43], a: [0.65, 0.71, -0.27], f: [0.71, -0.69, -0.12], s: [0.1, -0.2, 0.12], g: [0.04, 0.01, -0.25], t: [-0.08, -0.02, -0.04, 0.08] }, dritto],
  [0.4, { m: [0.4, -0.24, -0.35], a: [0.54, 0.84, -0.09], f: [0.8, -0.48, 0.36], s: [-0.02, -0.21, 0.06], g: [0.14, -0.02, -0.21], t: [-0.08, -0.02, -0.03, 0.04] }, esce], [0.84, RIPOSO, piano]] };
// ogni colpo di seguito passa al prossimo: dritto, rovescio, dall'alto (Leo, 29/12)
const COMBO = [DRITTO, ROVESCIO, ALTO];
// nel legno la lama si pianta: resta lì, poi la strappi via
for (const c of COMBO) {
  const i = c.giri.findIndex(x => x[0] === c.contatto); c.piantata = [[c.contatto, c.giri[i][1]], [c.contatto + 0.13, c.giri[i][1], dritto], [c.contatto + 0.25, c.giri[i - 1][1], piano], [c.fine, RIPOSO, piano]];
}
// quanto dura il fermo del mondo sulla botta, quanto trema lo schermo e quanto ti strattona
const BOTTA = { carne: { fermo: 0.075, trema: 0.05, strappo: 1 }, morte: { fermo: 0.12, trema: 0.075, strappo: 1.5 }, legno: { fermo: 0.06, trema: 0.055, strappo: -0.8 } };

export function creaRoncola(THREE, modello, camera) {
  const V = a => new THREE.Vector3(...a);
  for (const c of COMBO) for (const [, p] of [...c.giri, ...c.piantata]) if (!p.q) {
    const y = V(p.a).normalize(), x = V(p.f); x.addScaledVector(y, -x.dot(y)).normalize(); const z = new THREE.Vector3().crossVectors(x, y);
    p.p = V(p.m); p.ps = V(p.s); p.pg = V(p.g); p.q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  }
  const SCALA = 0.22, LAMA = 1.6 * SCALA;
  modello.position.set(0, -1.65, 0);            // il punto del manico che sta nel palmo
  const giro = new THREE.Group(); giro.add(modello); giro.rotation.set(Math.PI, Math.PI / 2, 0); giro.scale.setScalar(SCALA);
  const g = new THREE.Group(); g.add(giro); g.visible = false; camera.add(g);

  // la scia: una striscia fra la punta e il collo della lama, che sbiadisce
  let piena = false;
  const N = 12, storia = [], pos = new Float32Array(N * 6), col = new Float32Array(N * 6), idx = [];
  for (let i = 0; i < N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx);
  const scia = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  scia.frustumCulled = false; scia.visible = false; camera.add(scia);

  const testa = [0, 0, 0, 0], m = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), qe = new THREE.Quaternion(), v = new THREE.Vector3();
  const R = { g, scia, ferro: giro, t: -1, trovato: null, fermo: 0, trema: 0, strappo: 0, orologio: 0, prenota: false, n: 0, colpo: DRITTO, spalla: V(RIPOSO.s), gomito: V(RIPOSO.g) };

  // la posa al secondo t
  function posa(t) {
    const giri = R.trovato === 'legno' && t >= R.colpo.contatto ? R.colpo.piantata : R.colpo.giri;
    let i = 1; while (i < giri.length - 1 && t > giri[i][0]) i++;
    const da = giri[i - 1], a = giri[i], k = (a[2] || dritto)(Math.max(0, Math.min(1, (t - da[0]) / (a[0] - da[0])))), A = i === 1 && R.da ? R.da : da[1], B = a[1];
    m.lerpVectors(A.p, B.p, k); q.slerpQuaternions(A.q, B.q, k); R.spalla.lerpVectors(A.ps, B.ps, k); R.gomito.lerpVectors(A.pg, B.pg, k);
    for (let n = 0; n < 4; n++) testa[n] = A.t[n] + (B.t[n] - A.t[n]) * k;
  }
  function segna(t) {
    storia.unshift({ p: v.set(0, LAMA, 0).applyQuaternion(q).add(m).clone(), c: v.set(0, LAMA * 0.55, 0).applyQuaternion(q).add(m).clone(), t });
    if (storia.length > N) storia.pop();
  }
  function disegnaScia(t) {
    while (storia.length && t - storia[storia.length - 1].t > 0.06) storia.pop();
    // sempre disegnata (vuota = nera, non si vede): così la scheda video la prepara quando ricevi la roncola, non a metà del primo colpo
    scia.visible = g.visible;
    if (storia.length < 2) { if (piena) { pos.fill(0); col.fill(0); geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true; piena = false; } return; }
    piena = true;
    for (let i = 0; i < N; i++) {
      const s = storia[Math.min(i, storia.length - 1)], l = 0.2 * Math.max(0, 1 - (t - s.t) / 0.06);
      s.p.toArray(pos, i * 6); s.c.toArray(pos, i * 6 + 3);
      col.fill(l, i * 6, i * 6 + 3); col.fill(l * 0.15, i * 6 + 3, i * 6 + 6);
    }
    geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
  }

  // mena; se sei quasi a fine colpo il prossimo parte appena può
  R.colpisci = () => {
    if (R.t >= 0 && R.t < R.colpo.ancora) { R.prenota = R.t > R.colpo.contatto; return false; }
    R.n = R.t >= 0 && R.trovato !== 'legno' ? (R.n + 1) % COMBO.length : 0; R.colpo = COMBO[R.n];   // di seguito: il colpo dopo
    R.da = { p: m.clone(), q: q.clone(), ps: R.spalla.clone(), pg: R.gomito.clone(), t: testa.slice() };   // si parte da dove sta la mano adesso
    R.t = 0; R.trovato = null; R.toccato = false; R.prenota = false; storia.length = 0; return true;
  };
  // la botta: chiamala quando la lama trova qualcosa
  R.botta = cosa => { const b = BOTTA[cosa]; if (!b) return; R.trovato = cosa; R.fermo = b.fermo; R.trema = b.trema; R.strappo = b.strappo; };
  R.azzera = () => { R.t = -1; R.fermo = R.trema = R.strappo = 0; R.prenota = false; storia.length = 0; };
  // quanto corre il mondo adesso: quasi fermo per qualche centesimo sulla botta
  R.tempo = vero => { if (R.fermo <= 0) return 1; R.fermo -= vero; return 0.04; };
  // dt = tempo del gioco, vero = tempo dell'orologio (il tremito non si ferma col mondo); contatto() → cosa ha trovato la lama
  R.aggiorna = (dt, vero, passo, contatto) => {
    if (R.t >= 0) {
      const prima = R.t; let dopo = prima + dt;
      if (!R.toccato && dopo >= R.colpo.contatto) dopo = R.colpo.contatto;   // la botta si vede sempre, anche a pochi fotogrammi
      for (let k = 1; k <= 4; k++) { const t = prima + (dopo - prima) * k / 4; posa(t); if (dt > 0 && t > R.colpo.scia[0] && t < R.colpo.scia[1]) segna(t); }
      R.t = dopo;
      if (!R.toccato && dopo >= R.colpo.contatto) { R.toccato = true; const cosa = contatto(); R.botta(cosa); if (cosa === 'carne') R.sporca(0.2); else if (cosa === 'morte') R.sporca(0.45); }
      disegnaScia(dopo);
      if (R.t >= R.colpo.fine) R.t = -1;
    } else { R.colpo = DRITTO; R.da = null; posa(0); storia.length = 0; disegnaScia(0); }
    asciuga(dt); R.orologio += vero;
    R.trema *= Math.exp(-vero * 8.5); if (R.trema < 0.0006) R.trema = 0;
    R.strappo *= Math.exp(-vero * 11);
    const T = R.orologio, s = R.trema;
    g.position.copy(m); g.position.y += passo;
    // la lama vibra nella mano
    qe.setFromEuler(e.set(Math.sin(T * 97) * s * 1.6, 0, Math.sin(T * 83 + 1) * s * 1.6)); g.quaternion.copy(q).multiply(qe);
  };
  // da chiamare dopo che il gioco ha messo la camera: ci somma la testa, lo strattone e il tremito
  R.scuoti = () => {
    const T = R.orologio, s = R.trema, b = R.strappo * 0.05;
    camera.rotation.x += testa[1] - Math.abs(b) * 0.55 + s * (Math.sin(T * 71) * 0.6 + Math.sin(T * 113 + 2) * 0.4);
    camera.rotation.y += testa[0] + b + s * (Math.sin(T * 63 + 1) * 0.6 + Math.sin(T * 101) * 0.4);
    camera.rotation.z += testa[2] + b * 0.9 + s * 0.8 * Math.sin(T * 57 + 3);
    camera.translateZ(-testa[3]); camera.translateY(s * 0.5 * Math.sin(T * 89));
  };
  // il sangue: un disegno sulla lama (non uno strato sopra), parte dal filo e dalla punta e copre sempre di più. Poi si asciuga e sbiadisce piano
  const sangue = { value: 0 }, fresco = { value: 0 }; R.sangue = 0;
  modello.traverse(o => {
    if (!o.isMesh) return; const M = o.material, prima = M.onBeforeCompile, QUANTI = o.getWorldScale(new THREE.Vector3()).x / SCALA; const scala9 = QUANTI.toFixed(9);   // il modello è compresso: riporto in metri
    M.onBeforeCompile = sh => {
      prima.call(M, sh);
      sh.uniforms.sangue = sangue; sh.uniforms.fresco = fresco;
      sh.vertexShader = 'varying vec3 vLama;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvLama = position * ' + scala9 + ';');
      sh.fragmentShader = `uniform float sangue, fresco; varying vec3 vLama;
float casoL(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float macchiaL(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(casoL(i), casoL(i + vec3(1,0,0)), f.x), mix(casoL(i + vec3(0,1,0)), casoL(i + vec3(1,1,0)), f.x), f.y), mix(mix(casoL(i + vec3(0,0,1)), casoL(i + vec3(1,0,1)), f.x), mix(casoL(i + vec3(0,1,1)), casoL(i + vec3(1,1,1)), f.x), f.y), f.z); }
` + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
	{
		vec3 p = floor(vLama * 70.0) / 70.0;
		float su = 1.0 - smoothstep(0.1, 1.45, p.y);   // la punta sta in basso, nel modello
		float n = macchiaL(p * vec3(1.0, 0.4, 1.0) * 9.0) * 0.62 + macchiaL(p * 24.0) * 0.38;   // colature lunghe più schizzi
		float quanto = pow(sangue, 0.6) * (0.12 + 0.72 * su);
		float k = smoothstep(0.0, 0.05, quanto - n * 0.95 + 0.06) * step(0.004, sangue);
		vec3 rosso = mix(vec3(0.034, 0.008, 0.005), vec3(0.125, 0.003, 0.003), fresco) * (0.45 + 0.9 * macchiaL(p * 19.0)) * (0.7 + 5.0 * dot(diffuseColor.rgb, vec3(0.33)));
		diffuseColor.rgb = mix(diffuseColor.rgb, rosso, k * 0.93);
	}`);
    };
    M.customProgramCacheKey = () => 'roncola-sangue'; M.needsUpdate = true;
  });
  R.sporca = k => { R.sangue = Math.min(1, R.sangue + k); fresco.value = 1; };
  R.pulita = () => { R.sangue = 0; };
  const asciuga = dt => { R.sangue = Math.max(0, R.sangue - dt / PULITA); fresco.value *= Math.exp(-dt / 25); sangue.value += (R.sangue - sangue.value) * Math.min(1, dt * 9); };
  R.asciuga = asciuga;
  posa(0);
  return R;
}
