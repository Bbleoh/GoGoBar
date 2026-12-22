/* Animazioni fatte apposta per lo scheletro di Papi (Leo, 22/12).
   Le clip del modello (gattona, corsa, urlo, ...) restano, ma i passaggi fra stare a terra, accovacciato e
   in piedi li fanno queste: si alza piano, prima le gambe, poi la schiena, la testa per ultima; e da fermo
   respira, ondeggia, gira la testa, invece di restare congelato su un fotogramma.
   Sono costruite all'avvio, posa per posa, partendo da pose prese dalle sue stesse clip (così stanno
   sullo scheletro giusto) e ritoccate osso per osso.

   Tre livelli: 0 = a terra (gattona, striscia), 1 = accovacciato, 2 = in piedi (cammina, corsa, ...).
   La regia sta fra il gioco e il mixer: quando il gioco chiede un'animazione di un altro livello, prima
   fa la transizione (un livello alla volta), poi parte quella chiesta. E un cambio di livello non si
   rifà prima di TENUTA secondi, così da lontano non lo vedi più chinarsi, rialzarsi e richinarsi. */

// in che livello sta ogni clip
const LIVELLO = { gattona: 0, striscia: 0, appostato: 0, acquattato: 1, fermo: 2, cammina: 2, avanza: 2, corsa: 2, scatto: 2, guardia: 2 };
// quelle che si recitano una volta: partono subito, e dove finiscono
const FINE = { salto: 0, crollo: 0, urlo: 2 };
// la posa ferma di ogni livello
const FERMO = ['appostato', 'acquattato', 'fermo'];
// la transizione da un livello a quello accanto
const PASSO = { '0>1': 'terraSu', '1>2': 'bassoSu', '2>1': 'bassoGiu', '1>0': 'terraGiu' };
// la clip 'corsa' (quella curva) non la vuole (Leo, 22/12): al suo posto lo scatto.
// La progressione man mano che si agita: gattona, cammina, avanza, scatto
const SCAMBIO = { corsa: 'scatto' };
const TENUTA = 3.5;            // secondi minimi in un livello prima di cambiarlo di nuovo (se non ha fretta)
const SVELTO = 2.2;            // le transizioni quando ha fretta (carica, fuga)
// stati in cui va tutto com'era: scene, boss, presa
const DIRETTI = ['boss', 'preso', 'apparizione', 'finto', 'riflesso', 'disgrega'];
const DI_FRETTA = ['carica', 'riprova', 'salta'];

/* ── pose ── */
// ordine di partenza delle ossa: prima le anche e le gambe, ultima la testa
function ordine(nome) {
  if (/Hand(Thumb|Index|Middle|Ring|Pinky)/.test(nome)) return 6;
  const n = nome.replace(/^(Left|Right)/, '');
  return { Hips: 0, UpLeg: 0, Leg: 0, Foot: 0, ToeBase: 0, Spine: 1, Spine1: 2, Spine2: 3, Shoulder: 3, Arm: 4, ForeArm: 5, Hand: 6, Neck: 7, Head: 8 }[n] ?? 4;
}

export function creaClipPapi(THREE, radice, clips) {
  const ossa = [];
  radice.traverse(o => { if (o.isBone) ossa.push(o); });
  const anca = ossa.find(o => o.name === 'Hips');
  if (!anca) return [];
  const prendi = n => clips.find(c => c.name === n);

  // una posa presa da una clip, a una frazione della sua durata. Le anche restano dove il gioco le terrà
  // (senza lo spostamento avanti/di lato dell'animazione: x e z del primo fotogramma)
  const mixer = new THREE.AnimationMixer(radice);
  function campiona(nome, fr) {
    const clip = prendi(nome);
    if (!clip) return null;
    const a = mixer.clipAction(clip); a.play(); mixer.setTime(clip.duration * fr);
    const posa = { q: {}, p: anca.position.clone() };
    for (const o of ossa) posa.q[o.name] = o.quaternion.clone();
    const tr = clip.tracks.find(t => /Hips\.position$/.test(t.name));
    if (tr) { posa.p.x = tr.values[0]; posa.p.z = tr.values[2]; }
    a.stop(); mixer.uncacheClip(clip);
    return posa;
  }
  const e = new THREE.Euler(), dq = new THREE.Quaternion();
  // ritocca una posa: per ogni osso una rotazione [x, y, z] in radianti nel suo spazio
  // (x positivo = si piega in avanti per schiena e testa)
  function ritocca(posa, mod, dy = 0) {
    const n = { q: {}, p: posa.p.clone() };
    for (const k in posa.q) n.q[k] = posa.q[k].clone();
    for (const k in mod) if (n.q[k]) n.q[k].multiply(dq.setFromEuler(e.set(...mod[k])));
    n.p.y += dy;
    return n;
  }
  function mescola(a, b, k) {
    const n = { q: {}, p: a.p.clone().lerp(b.p, k) };
    for (const o in a.q) n.q[o] = a.q[o].clone().slerp(b.q[o], k);
    return n;
  }

  // le pose base, dalle sue clip
  const piedi0 = campiona('salto', 0), basso0 = campiona('urlo', 0.5), terra0 = campiona('gattona', 0.3);
  const mezzo0 = campiona('urlo', 0.66);
  if (!piedi0 || !basso0 || !terra0 || !mezzo0) return [];
  // in piedi: curvo, la testa bassa che ti guarda da sotto, le braccia molli
  const PIEDI = ritocca(piedi0, { Spine: [0.1, 0, 0], Spine1: [0.12, 0, 0], Spine2: [0.08, 0, 0], Neck: [0.05, 0, 0], Head: [0.12, 0, 0] });
  // accovacciato: le braccia giù verso terra, la testa su a guardare
  const BASSO = ritocca(basso0, { Neck: [-0.15, 0, 0], Head: [-0.2, 0, 0] });
  // a terra, fermo: a quattro zampe, la testa alzata
  const TERRA = ritocca(terra0, { Neck: [-0.25, 0, 0], Head: [-0.3, 0, 0] });
  // a metà della salita: le ginocchia ancora piegate, la schiena curva, la testa ancora giù
  const MEZZO = ritocca(mezzo0, { Spine1: [0.12, 0, 0], Neck: [0.15, 0, 0], Head: [0.25, 0, 0] });
  // fra terra e accovacciato: le mani ancora a terra, il bacino che torna sui talloni
  const APPOGGIO = mescola(terra0, basso0, 0.55);

  const nomi = ossa.map(o => o.name);
  const FPS = 30;
  const morbido = s => s * s * (3 - 2 * s);   // parte e arriva piano

  // una transizione: chiavi = [[frazione, posa], ...]. Le ossa partono sfalsate (su: gambe prima, testa
  // per ultima; giù: il contrario), così non si muove tutto insieme come un pupazzo
  function transizione(nome, durata, chiavi, su) {
    const sfasa = 0.035, max = 8 * sfasa;
    const n = Math.round(durata * FPS), tempi = [], q = {}, p = [];
    for (const b of nomi) q[b] = [];
    const tq = new THREE.Quaternion(), tp = new THREE.Vector3();
    const a = (u, b, out, isP) => {
      const d = (su ? ordine(b) : 8 - ordine(b)) * sfasa;
      const s = morbido(Math.min(1, Math.max(0, (u - d) / (1 - max))));
      let i = 0; while (i < chiavi.length - 2 && s > chiavi[i + 1][0]) i++;
      const [f0, p0] = chiavi[i], [f1, p1] = chiavi[i + 1];
      const k = Math.min(1, Math.max(0, (s - f0) / (f1 - f0 || 1)));
      return isP ? out.copy(p0.p).lerp(p1.p, k) : out.copy(p0.q[b]).slerp(p1.q[b], k);
    };
    for (let f = 0; f <= n; f++) {
      const u = f / n; tempi.push(u * durata);
      for (const b of nomi) q[b].push(...a(u, b, tq).toArray());
      p.push(...a(u, 'Hips', tp, true).toArray());
    }
    const tracce = nomi.map(b => new THREE.QuaternionKeyframeTrack(b + '.quaternion', tempi, q[b]));
    tracce.push(new THREE.VectorKeyframeTrack('Hips.position', tempi, p));
    return new THREE.AnimationClip(nome, durata, tracce);
  }

  // un'attesa che gira in tondo: la posa più tante oscillazioni lente, ognuna con un numero intero di giri
  // nella durata, così il giro si chiude senza scatti. onde: [osso, asse 0/1/2, ampiezza, giri, fase]
  function attesa(nome, durata, posa, onde, ondaY = 0) {
    const n = Math.round(durata * 15), tempi = [], q = {}, p = [];
    for (const b of nomi) q[b] = [];
    const t1 = new THREE.Quaternion();
    for (let f = 0; f <= n; f++) {
      const u = f / n; tempi.push(u * durata);
      const mod = {};
      for (const [b, ax, amp, giri, fase] of onde) {
        mod[b] = mod[b] || [0, 0, 0];
        mod[b][ax] += amp * Math.sin((u * giri + fase) * Math.PI * 2);
      }
      for (const b of nomi) {
        t1.copy(posa.q[b]);
        if (mod[b]) t1.multiply(dq.setFromEuler(e.set(...mod[b])));
        q[b].push(...t1.toArray());
      }
      p.push(posa.p.x, posa.p.y + ondaY * Math.sin(u * 2 * Math.PI * 2), posa.p.z);
    }
    const tracce = nomi.map(b => new THREE.QuaternionKeyframeTrack(b + '.quaternion', tempi, q[b]));
    tracce.push(new THREE.VectorKeyframeTrack('Hips.position', tempi, p));
    return new THREE.AnimationClip(nome, durata, tracce);
  }

  // respiro lento (due respiri in 9 s), il peso che passa da un piede all'altro, la testa che si inclina
  const fermo = attesa('fermo', 9, PIEDI, [
    ['Spine1', 0, -0.025, 2, 0], ['Spine2', 0, -0.03, 2, 0.05], ['Neck', 0, 0.02, 2, 0.1],
    ['LeftShoulder', 2, 0.015, 2, 0], ['RightShoulder', 2, -0.015, 2, 0],
    ['Hips', 2, 0.025, 1, 0], ['Spine', 2, -0.02, 1, 0.05], ['Head', 2, 0.09, 1, 0.3], ['Head', 1, 0.12, 1, 0.55],
    ['LeftArm', 0, 0.04, 1, 0.2], ['RightArm', 0, -0.04, 1, 0.7], ['LeftForeArm', 0, 0.05, 2, 0.4], ['RightForeArm', 0, 0.05, 2, 0.9]
  ], 0.004);
  const acquattato = attesa('acquattato', 8, BASSO, [
    ['Spine1', 0, -0.035, 2, 0], ['Spine2', 0, -0.035, 2, 0.05], ['Hips', 0, 0.02, 2, 0.5],
    ['Head', 1, 0.22, 1, 0.25], ['Head', 2, 0.1, 1, 0], ['Neck', 1, 0.08, 1, 0.2],
    ['LeftArm', 0, 0.05, 1, 0], ['RightArm', 0, 0.05, 1, 0.5]
  ], 0.01);
  const appostato = attesa('appostato', 8, TERRA, [
    ['Spine1', 0, -0.04, 2, 0], ['Spine2', 0, -0.04, 2, 0.05],
    ['Head', 1, 0.25, 1, 0.25], ['Head', 2, 0.12, 1, 0], ['Neck', 1, 0.1, 1, 0.2], ['Neck', 0, -0.06, 2, 0.6]
  ], 0.008);

  return [
    fermo, acquattato, appostato,
    // da terra ad accovacciato: si tira indietro sui talloni, le mani lasciano terra per ultime
    transizione('terraSu', 3.2, [[0, TERRA], [0.55, APPOGGIO], [1, BASSO]], true),
    // da accovacciato in piedi: si spinge su con le gambe, la schiena resta curva, la testa si alza alla fine
    transizione('bassoSu', 3.6, [[0, BASSO], [0.3, MEZZO], [1, PIEDI]], true),
    transizione('bassoGiu', 2.6, [[0, PIEDI], [0.7, MEZZO], [1, BASSO]], false),
    transizione('terraGiu', 2.4, [[0, BASSO], [0.45, APPOGGIO], [1, TERRA]], false)
  ];
}

/* ── la regia ── */
// recita(p, nome, una, fade) è quella del gioco: la regia la chiama quando tocca davvero
export function creaRegia(THREE, papi, recita) {
  const R = { livello: 0, tLivello: 99, passo: null, verso: 0, indietro: false, coda: null, codaFade: 0.45 };
  const urgente = () => DI_FRETTA.includes(papi.stato) || (papi.stato === 'fugge' && !papi.lento);
  function avvia(nome, una, fade) {
    R.passo = null; R.coda = null;
    if (nome in FINE) R.livello = FINE[nome], R.tLivello = 0;
    else if (nome in LIVELLO && LIVELLO[nome] !== R.livello) { R.livello = LIVELLO[nome]; R.tLivello = 0; }
    return recita(papi, nome, una, fade);
  }
  function passo() {
    const verso = Math.sign(LIVELLO[R.coda] - R.livello);
    const nome = PASSO[R.livello + '>' + (R.livello + verso)];
    R.passo = nome; R.verso = verso; R.indietro = false;
    const a = recita(papi, nome, true, 0.4);
    if (a) a.timeScale = urgente() ? SVELTO : 1;
    return a;
  }
  return {
    get livello() { return R.livello; },
    get inTransizione() { return !!R.passo; },
    // il gioco chiede un'animazione. 'fermo' = la posa ferma del livello in cui sta
    recita(nome, una = false, fade = 0.25) {
      if (DIRETTI.includes(papi.stato) || fade <= 0.05) {
        return avvia(nome, una, fade);
      }
      if (nome === 'fermo') nome = FERMO[R.livello];
      nome = SCAMBIO[nome] || nome;
      if (nome in FINE || !(nome in LIVELLO)) return avvia(nome, una, fade);
      const L = LIVELLO[nome];
      if (R.passo) {
        // la transizione finisce, poi tocca a questa. Se adesso vuole tornare da dove veniva, la fa all'indietro
        // da dov'è arrivata (non finisce di chinarsi per poi rialzarsi)
        R.coda = nome; R.codaFade = fade;
        const torna = Math.sign(L - R.livello) !== R.verso;
        if (torna !== R.indietro && papi.corrente && papi.nomeAz === R.passo) {
          R.indietro = torna; papi.corrente.paused = false;
          papi.corrente.timeScale = Math.abs(papi.corrente.timeScale) * (torna ? -1 : 1);
        }
        return papi.corrente;
      }
      if (L === R.livello) { R.coda = null; return recita(papi, nome, una, fade); }
      R.coda = nome; R.codaFade = fade;
      if (urgente() || R.tLivello > TENUTA) return passo();
      return papi.corrente;   // ha appena cambiato livello: per ora resta com'è
    },
    aggiorna(dt) {
      R.tLivello += dt;
      papi.frena = 1;
      if (R.passo) {
        const a = papi.corrente;
        if (a && urgente()) a.timeScale = SVELTO * (R.indietro ? -1 : 1);
        papi.frena = urgente() ? 0.5 : 0.15;   // mentre si alza o si china non scivola avanti
        const fatta = !a || papi.nomeAz !== R.passo || (R.indietro ? a.time <= 0.02 : a.time >= a.getClip().duration - 0.02);
        if (fatta) {
          if (!R.indietro) { R.livello += R.verso; R.tLivello = 0; }
          R.passo = null;
          if (R.coda && LIVELLO[R.coda] !== R.livello) passo();
          else if (R.coda) { const c = R.coda; R.coda = null; recita(papi, c, false, Math.max(0.35, R.codaFade)); }
          else recita(papi, FERMO[R.livello], false, 0.4);
        }
      } else if (R.coda && (urgente() || R.tLivello > TENUTA)) {
        if (LIVELLO[R.coda] !== R.livello) passo(); else { const c = R.coda; R.coda = null; recita(papi, c, false, 0.4); }
      }
    }
  };
}

/* ── una clip di un altro personaggio sullo scheletro di Papi (Leo, 22/12: Papi seduto sulla vasca con la
   seduta di Guerrino). Gli scheletri di Rodin hanno gli stessi nomi ma pose di riposo diverse: per ogni osso
   prendo di quanto ruota nel mondo rispetto al suo riposo e applico la stessa rotazione al riposo di Papi ── */
export function ritargetta(THREE, sorgente, clip, destinazione, nome) {
  const pelle = r => { let s = null; r.traverse(o => { if (o.isSkinnedMesh && !s) s = o; }); return s; };
  const ps = pelle(sorgente), pd = pelle(destinazione);
  if (!ps || !pd) return null;
  // la rotazione di riposo di ogni osso, nello spazio della mesh (dalle bind inverse)
  const riposo = sk => {
    const m = {}, M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
    sk.bones.forEach((b, i) => { M.copy(sk.boneInverses[i]).invert().decompose(p, q, s); m[b.name] = q.clone(); });
    return m;
  };
  const Rs = riposo(ps.skeleton), Rd = riposo(pd.skeleton);
  const ossaD = pd.skeleton.bones.filter(b => Rs[b.name]);
  const ossoS = {}; for (const b of ps.skeleton.bones) ossoS[b.name] = b;
  const ancaS = ossoS.Hips, ancaD = ossaD.find(b => b.name === 'Hips');
  const hS = ancaS.position.y, hD = ancaD ? ancaD.position.y : hS;
  const mixer = new THREE.AnimationMixer(sorgente), az = mixer.clipAction(clip); az.play();
  const FPS = 20, n = Math.max(2, Math.round(clip.duration * FPS)), tempi = [], valori = {}, anca = [];
  for (const b of ossaD) valori[b.name] = [];
  const inv = new THREE.Matrix4(), M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const mondoD = {}, d = new THREE.Quaternion(), qp = new THREE.Quaternion();
  for (let f = 0; f <= n; f++) {
    const t = f / n * clip.duration; tempi.push(t);
    mixer.setTime(t); sorgente.updateMatrixWorld(true);
    inv.copy(ps.matrixWorld).invert();
    for (const b of ossaD) {
      // quanto ruota l'osso della sorgente rispetto al riposo, nello spazio della mesh
      M.multiplyMatrices(inv, ossoS[b.name].matrixWorld).decompose(p, q, s);
      d.copy(q).multiply(qp.copy(Rs[b.name]).invert());
      mondoD[b.name] = d.clone().multiply(Rd[b.name]);
    }
    for (const b of ossaD) {
      // e da mondo a locale, rispetto al padre (anche lui già girato)
      const padre = b.parent && mondoD[b.parent.name];
      const loc = padre ? qp.copy(padre).invert().multiply(mondoD[b.name]) : mondoD[b.name].clone();
      if (!padre && b.parent) {   // il padre non è un osso (l'Armature): la sua rotazione resta quella del file
        const qa = new THREE.Quaternion(); b.parent.getWorldQuaternion(qa);
        const qm = new THREE.Quaternion(); pd.getWorldQuaternion(qm);
        loc.premultiply(qa.invert().multiply(qm));
      }
      valori[b.name].push(...loc.toArray());
    }
    const ps0 = ancaS.position;
    anca.push(ps0.x * hD / hS, ps0.y * hD / hS, ps0.z * hD / hS);
  }
  az.stop(); mixer.uncacheRoot(sorgente);
  const tracce = ossaD.map(b => new THREE.QuaternionKeyframeTrack(b.name + '.quaternion', tempi, valori[b.name]));
  if (ancaD) tracce.push(new THREE.VectorKeyframeTrack('Hips.position', tempi, anca));
  return new THREE.AnimationClip(nome || clip.name, clip.duration, tracce);
}
