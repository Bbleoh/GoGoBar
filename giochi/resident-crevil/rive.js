/* Gli argini dei fossi (Leo, 26/12: "ci sono dei punti in cui sono spigolosi, spinosi").
   Il terreno è una griglia di 2,5 m, più larga dell'acqua: la riva veniva a denti di sega. Qui le celle lungo i fossi
   si dividono in 4x4 e la sponda segue il corso: letto a conca, bordo che scende morbido nell'acqua, larghezza che varia.
   È il terreno vero (lo usa quota()), quindi si cammina su quello che si vede. Vicino ai ponti e oltre FUORI metri
   dal fosso resta il terreno di prima. */
export const SUB = 4, FUORI = 5.8;
const sfuma = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

export function creaRive({ quota, N, HALF, CELLA, PROFILI, PONTI, LIMITE }) {
  const LATO = SUB + 1, cella = new Int32Array(N * N).fill(-1);
  // i punti dei fossi, in una griglia di 5 m
  const G = 5, griglia = new Map(), ch = (i, j) => i * 1000 + j;
  PROFILI.forEach((f, n) => f.pts.forEach(([x, z], k) => {
    const c = ch(Math.floor((x + HALF) / G), Math.floor((z + HALF) / G)); let l = griglia.get(c); if (!l) griglia.set(c, l = []); l.push([n, k]);
  }));
  // per ogni fosso qui vicino: quanto è lontano, il livello dell'acqua e quanto è larga lì
  function fossiVicini(x, z) {
    const ci = Math.floor((x + HALF) / G), cj = Math.floor((z + HALF) / G), best = [];
    for (let i = ci - 2; i <= ci + 2; i++) for (let j = cj - 2; j <= cj + 2; j++) for (const [n, k] of griglia.get(ch(i, j)) || []) {
      const { pts, liv } = PROFILI[n]; if (k + 1 >= pts.length) continue;
      const [ax, az] = pts[k], [bx, bz] = pts[k + 1], ex = bx - ax, ez = bz - az, L = ex * ex + ez * ez || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L)), d = Math.hypot(x - ax - ex * t, z - az - ez * t);
      if (!best[n] || d < best[n].d) best[n] = { d, acqua: liv[k] + (liv[k + 1] - liv[k]) * t + 0.14, s: k + t, lato: Math.sign(ex * (z - az) - ez * (x - ax)) };
    }
    return best.filter(Boolean);
  }
  // mezza larghezza dell'acqua: cambia piano lungo il corso, diversa sulle due sponde
  const larga = b => 1.85 + 0.17 * Math.sin(b.s * 0.31 + b.lato) + 0.12 * Math.sin(b.s * 0.83 + b.lato * 2.1);
  const ponte = (x, z) => { let k = 1; for (const p of PONTI) k = Math.min(k, sfuma(p.L / 2 + 2, p.L / 2 + 7, Math.hypot(x - p.x, z - p.z))); return k; };
  function altezza(x, z) {
    const vero = quota(x, z), vicini = fossiVicini(x, z).filter(b => b.d < FUORI);
    if (!vicini.length) return vero;
    let y = Infinity, med = null;
    for (const b of vicini) {
      const W = larga(b);
      let h;
      if (b.d <= W) h = b.acqua - 0.26 * (1 - (b.d / W) ** 2);
      else {
        if (med === null) { med = vero * 2; for (const [i, j] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) med += quota(x + i, z + j); med /= 6; }   // il terreno intorno, senza le punte della griglia
        const riva = b.acqua + (b.d - W) * 0.42, terra = med + (vero - med) * sfuma(3.6, FUORI, b.d);
        h = riva + (terra - riva) * sfuma(W, W + 3.3, b.d);
        if (b.d < 2.9) h = Math.max(h, b.acqua + (b.d - W) * 0.2);   // l'acqua non esce mai dalla sponda
      }
      y = Math.min(y, vero + (h - vero) * (1 - sfuma(FUORI - 0.8, FUORI, b.d)));
    }
    return vero + (y - vero) * ponte(x, z);
  }
  const alt = [];
  let n = 0;
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) {
    const x0 = i * CELLA - HALF, z0 = j * CELLA - HALF;
    if (!fossiVicini(x0 + CELLA / 2, z0 + CELLA / 2).some(b => b.d < FUORI + CELLA * 0.71)) continue;
    cella[j * N + i] = n++;
    for (let b = 0; b < LATO; b++) for (let a = 0; a < LATO; a++) alt.push(altezza(x0 + a * CELLA / SUB, z0 + b * CELLA / SUB));
  }
  const H = new Float32Array(alt);
  return {
    cella, H, n,
    // u, v: dove sei nella cella (0-1). Stessi triangoli della griglia grande, in piccolo
    quota(c, u, v) {
      let fu = u * SUB, fv = v * SUB; const a = Math.min(SUB - 1, fu | 0), b = Math.min(SUB - 1, fv | 0), k = c * LATO * LATO + b * LATO + a;
      fu -= a; fv -= b;
      if (fu + fv < 1) return H[k] + (H[k + 1] - H[k]) * fu + (H[k + LATO] - H[k]) * fv;
      return H[k + LATO + 1] + (H[k + LATO] - H[k + LATO + 1]) * (1 - fu) + (H[k + 1] - H[k + LATO + 1]) * (1 - fv);
    },
  };
}

// la parte visibile: toglie dal terreno grande le celle dei fossi e ci mette quelle fini, a pezzi (li accende chi disegna)
export function maglieRive(THREE, { RIVE, geo, mat, quota, N, HALF, CELLA }) {
  const LATO = SUB + 1, ind = geo.index.array, nn = geo.attributes.normal, tieni = [];
  for (let c = 0; c < (N - 1) * (N - 1); c++) {   // PlaneGeometry: sei indici per cella, riga per riga
    const j = c / (N - 1) | 0, i = c % (N - 1); if (RIVE.cella[j * N + i] >= 0) continue;
    for (let k = 0; k < 6; k++) tieni.push(ind[c * 6 + k]);
  }
  geo.setIndex(tieni);
  const PEZZO = 26, pezzi = new Map(), v = new THREE.Vector3(), w = new THREE.Vector3();
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) {
    const c = RIVE.cella[j * N + i]; if (c < 0) continue;
    const kp = (j / PEZZO | 0) * 100 + (i / PEZZO | 0); let p = pezzi.get(kp); if (!p) pezzi.set(kp, p = { pos: [], nor: [], uv: [], idx: [] });
    const base = p.pos.length / 3;
    // sul confine con la griglia grande i vertici in mezzo al lato si appoggiano agli angoli: coi vertici che scattano
    // sui pixel, un lato intero contro uno spezzato lasciava una fila di buchini
    const k1 = j * N + i, O = RIVE.cella[k1 - 1] < 0, E = RIVE.cella[k1 + 1] < 0, S0 = RIVE.cella[k1 - N] < 0, S1 = RIVE.cella[k1 + N] < 0, tondo = q => q < SUB / 2 ? 0 : SUB;
    const ind1 = (a, b) => { if ((a === 0 && O) || (a === SUB && E)) b = tondo(b); if ((b === 0 && S0) || (b === SUB && S1)) a = tondo(a); return base + b * LATO + a; };
    for (let b = 0; b < LATO; b++) for (let a = 0; a < LATO; a++) {
      const x = (i + a / SUB) * CELLA - HALF, z = (j + b / SUB) * CELLA - HALF, y = RIVE.H[c * LATO * LATO + b * LATO + a];
      // dove il terreno è quello di prima, la normale della griglia grande: niente righe di luce fra i pezzi
      const e = 0.35; v.set(quota(x - e, z) - quota(x + e, z), 2 * e, quota(x, z - e) - quota(x, z + e)).normalize();
      const u = a / SUB, t = b / SUB, k0 = j * N + i; w.set(0, 0, 0);
      for (const [k, q] of [[k0, (1 - u) * (1 - t)], [k0 + 1, u * (1 - t)], [k0 + N, (1 - u) * t], [k0 + N + 1, u * t]]) { w.x += nn.getX(k) * q; w.y += nn.getY(k) * q; w.z += nn.getZ(k) * q; }
      const bordo = (a === 0 && RIVE.cella[k0 - 1] < 0) || (a === SUB && RIVE.cella[k0 + 1] < 0) || (b === 0 && RIVE.cella[k0 - N] < 0) || (b === SUB && RIVE.cella[k0 + N] < 0);
      if (bordo) v.copy(w); else v.lerp(w, 0.35);
      v.normalize();
      p.pos.push(x, y, z); p.nor.push(v.x, v.y, v.z); p.uv.push((x + HALF) / (HALF * 2), 1 - (z + HALF) / (HALF * 2));
      if (a < SUB && b < SUB) for (const t of [[a, b, a, b + 1, a + 1, b], [a, b + 1, a + 1, b + 1, a + 1, b]]) { const x1 = ind1(t[0], t[1]), x2 = ind1(t[2], t[3]), x3 = ind1(t[4], t[5]); if (x1 !== x2 && x2 !== x3 && x1 !== x3) p.idx.push(x1, x2, x3); }
    }
  }
  return [...pezzi.entries()].map(([kp, p]) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(p.uv, 2)); g.setIndex(p.idx);
    const m = new THREE.Mesh(g, mat), L = PEZZO * CELLA; m.matrixAutoUpdate = false;
    m.userData = { cx: (kp % 100 + 0.5) * L - HALF, cz: ((kp / 100 | 0) + 0.5) * L - HALF, mezzo: L / 2 };
    return m;
  });
}
