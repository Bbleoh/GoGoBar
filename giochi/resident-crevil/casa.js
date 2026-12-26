/* La casa di Papi, dentro (Leo, 26/12: "il portone ad arco, di legno", "texture più precise", "catene in giro", "un lampadario").
   Le texture sono dipinte qui a pixel (128x128, si ripetono): pietra a corsi, lastre, assi, ferro, vetro piombato, tappeto.
   Il portone sta sui cardini: si apre piano e si chiude sbattendo, poi cade la stanga. Catene e lampadario dondolano. */
export function tele(THREE) {
  let seme = 90125; const c0 = (a = 0, b = 1) => a + ((seme = (seme * 16807) % 2147483647) / 2147483647) * (b - a), int = (a, b) => Math.floor(c0(a, b));
  const tela = (w, h, disegna) => { const c = document.createElement('canvas'); c.width = w; c.height = h; disegna(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
  const tinta = (r, g, b, k) => `rgb(${r * k | 0},${g * k | 0},${b * k | 0})`;
  const grana = (x, w, h, n, a) => { for (let i = 0; i < n; i++) { x.fillStyle = c0() < 0.5 ? `rgba(0,0,0,${c0(0, a)})` : `rgba(255,240,210,${c0(0, a * 0.5)})`; x.fillRect(int(0, w), int(0, h), int(1, 3), 1); } };
  // un blocco che gira dall'altra parte del bordo, così la texture si ripete senza riga
  const giro = (x, w, px, py, l, h, f) => { f(px, py, l, h); if (px + l > w) f(px - w, py, l, h); };
  const pietra = tela(128, 128, (x, w, h) => {
    x.fillStyle = '#17140f'; x.fillRect(0, 0, w, h);
    for (const [y, a] of [[0, 18], [18, 14], [32, 20], [52, 15], [67, 19], [86, 14], [100, 28]]) {
      let px = int(0, 20); const fine = px + w;
      while (px < fine) {
        let l = int(15, 38); if (fine - px - l < 13) l = fine - px; const k = c0(0.62, 1.05), cal = c0(-8, 8);
        giro(x, w, px % w, y, l, a, (X, Y, L, A) => {
          x.fillStyle = tinta(128 + cal, 119, 104 - cal, k); x.fillRect(X + 1, Y + 1, L - 2, A - 2);
          x.fillStyle = tinta(158, 148, 128, k); x.fillRect(X + 2, Y + 1, L - 5, 1); x.fillRect(X + 1, Y + 2, 1, A - 5);
          x.fillStyle = tinta(70, 62, 52, k); x.fillRect(X + 2, Y + A - 3, L - 4, 2); x.fillRect(X + L - 3, Y + 3, 1, A - 5);
        });
        if (c0() < 0.3) { let cx = (px % w) + int(3, Math.max(4, l - 3)), cy = y + 2; x.fillStyle = 'rgba(12,9,7,.75)'; while (cy < y + a - 2) { x.fillRect(cx % w, cy, 1, 1); cy++; if (c0() < 0.5) cx += c0() < 0.5 ? 1 : -1; } }
        px += l;
      }
    }
    for (let i = 0; i < 9; i++) { const cx = int(0, w), cy = int(0, h), r = int(5, 13), v = c0() < 0.45; for (let k = 0; k < r * 6; k++) { const an = c0(0, 6.28), d = c0() * r; x.fillStyle = v ? 'rgba(52,62,30,.4)' : 'rgba(18,12,9,.38)'; x.fillRect((cx + Math.cos(an) * d + w) % w | 0, (cy + Math.sin(an) * d * 1.6 + h) % h | 0, 2, 2); } }
    grana(x, w, h, 900, 0.22);
  });
  const lastre = tela(128, 128, (x, w, h) => {
    x.fillStyle = '#100d0b'; x.fillRect(0, 0, w, h);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
      const l = [46, 38, 44][c], px = ([0, 46, 84][c] + r * 23) % w, k = c0(0.55, 0.95);
      giro(x, w, px, r * 32, l, 32, (X, Y, L, A) => { x.fillStyle = tinta(108, 98, 88, k); x.fillRect(X + 1, Y + 1, L - 2, A - 2); x.fillStyle = tinta(134, 122, 108, k); x.fillRect(X + 1, Y + 1, L - 3, 1); x.fillStyle = tinta(62, 54, 48, k); x.fillRect(X + 1, Y + A - 2, L - 2, 1); });
    }
    for (let i = 0; i < 7; i++) { const cx = int(0, w), cy = int(0, h), r = int(6, 16); for (let k = 0; k < r * 7; k++) { const an = c0(0, 6.28), d = c0() * r; x.fillStyle = i < 3 ? 'rgba(48,6,6,.3)' : 'rgba(8,6,5,.35)'; x.fillRect((cx + Math.cos(an) * d + w) % w | 0, (cy + Math.sin(an) * d + h) % h | 0, 2, 2); } }
    grana(x, w, h, 900, 0.25);
  });
  const legno = tela(128, 128, (x, w, h) => {
    for (let i = 0; i < 8; i++) {
      const px = i * 16, k = c0(0.7, 1.05); x.fillStyle = tinta(74, 48, 29, k); x.fillRect(px, 0, 16, h);
      for (let v = 1; v < 15; v += int(1, 3)) { let X = px + v; const s = c0() < 0.6; x.fillStyle = s ? `rgba(20,11,6,${c0(0.2, 0.6)})` : `rgba(140,98,60,${c0(0.08, 0.28)})`; for (let y = 0; y < h; y++) { x.fillRect(X, y, 1, 1); if (c0() < 0.04) X = Math.max(px + 1, Math.min(px + 14, X + (c0() < 0.5 ? 1 : -1))); } }
      if (c0() < 0.7) { const cy = int(12, h - 12); x.fillStyle = '#1c0f08'; x.beginPath(); x.ellipse(px + 8, cy, 3, 5, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(120,80,48,.55)'; x.beginPath(); x.ellipse(px + 8, cy, 4.5, 7, 0, 0, 7); x.stroke(); }
      x.fillStyle = '#0a0503'; x.fillRect(px, 0, 1, h); x.fillStyle = 'rgba(150,105,66,.28)'; x.fillRect(px + 1, 0, 1, h);
    }
    for (let i = 0; i < 12; i++) { x.fillStyle = 'rgba(8,4,2,.6)'; const X = int(0, w), Y = int(0, h), l = int(6, 20); for (let k = 0; k < l; k++) x.fillRect((X + k * 0.35) | 0, (Y + k) % h, 1, 1); }   // graffi
    grana(x, w, h, 600, 0.2);
  });
  const ferro = tela(32, 32, (x, w, h) => { x.fillStyle = '#35322f'; x.fillRect(0, 0, w, h); for (let i = 0; i < 150; i++) { x.fillStyle = ['rgba(92,46,22,.45)', 'rgba(14,12,12,.5)', 'rgba(120,116,110,.25)'][int(0, 3)]; x.fillRect(int(0, w), int(0, h), int(1, 4), int(1, 3)); } });
  // vetri a losanghe col piombo: qualcuno è rotto
  const vetro = tela(48, 96, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2c0a06'); g.addColorStop(0.65, '#7a2610'); g.addColorStop(1, '#52160a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let r = -1; r < 9; r++) for (let c = -1; c < 5; c++) { const cx = c * 12 + (r % 2 ? 6 : 0), cy = r * 12, k = c0(); x.fillStyle = k < 0.12 ? 'rgba(4,3,4,.92)' : k < 0.4 ? 'rgba(0,0,0,.3)' : k > 0.88 ? 'rgba(255,150,60,.25)' : 'rgba(0,0,0,0)'; x.beginPath(); x.moveTo(cx, cy - 12); x.lineTo(cx + 6, cy); x.lineTo(cx, cy + 12); x.lineTo(cx - 6, cy); x.fill(); }
    x.strokeStyle = '#0b0605'; x.lineWidth = 1.4; for (let i = -10; i < 14; i++) { x.beginPath(); x.moveTo(i * 12, 0); x.lineTo(i * 12 + 48, 96); x.moveTo(i * 12, 0); x.lineTo(i * 12 - 48, 96); x.stroke(); }
    x.lineWidth = 3; x.strokeRect(0, 0, w, h);
  });
  const tappeto = tela(128, 48, (x, w, h) => {
    x.fillStyle = '#3c0c0b'; x.fillRect(0, 0, w, h); x.strokeStyle = '#6b4a1e'; x.strokeRect(3.5, 3.5, w - 7, h - 7); x.strokeStyle = '#220605'; x.strokeRect(6.5, 6.5, w - 13, h - 13);
    for (let i = 0; i < 8; i++) { const cx = 16 + i * 13.7, cy = h / 2; x.fillStyle = i % 2 ? '#5a3a18' : '#250706'; x.beginPath(); x.moveTo(cx, cy - 9); x.lineTo(cx + 5, cy); x.lineTo(cx, cy + 9); x.lineTo(cx - 5, cy); x.fill(); x.fillStyle = '#3c0c0b'; x.fillRect(cx - 1, cy - 2, 2, 4); }
    for (let i = 0; i < 6; i++) { const cx = int(8, w - 8), cy = int(6, h - 6), r = int(4, 11); for (let k = 0; k < r * 9; k++) { const an = c0(0, 6.28), d = c0() * r; x.fillStyle = 'rgba(14,2,2,.5)'; x.fillRect(cx + Math.cos(an) * d | 0, cy + Math.sin(an) * d | 0, 2, 1); } }
    grana(x, w, h, 500, 0.3); for (let y = 0; y < h; y += 2) { x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(0, y, w, 1); }
  });
  // i disegni dei "fiji": pastello su carta, sempre lui e loro due
  const disegno = n => tela(48, 60, (x, w, h) => {
    x.fillStyle = ['#a39a80', '#988c70', '#aaa28c', '#8f8468'][n % 4]; x.fillRect(0, 0, w, h); grana(x, w, h, 90, 0.16); x.lineCap = 'round';
    const tratto = (c, l, ...p) => { x.strokeStyle = c; x.lineWidth = l; x.beginPath(); for (let i = 0; i < p.length; i += 2) { const X = p[i] + c0(-0.8, 0.8), Y = p[i + 1] + c0(-0.8, 0.8); i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.stroke(); };
    const omino = (X, Y, a, c, occhi) => { tratto(c, 1.6, X, Y - a * 0.72, X, Y - a * 0.3); tratto(c, 1.4, X, Y - a * 0.3, X - a * 0.13, Y); tratto(c, 1.4, X, Y - a * 0.3, X + a * 0.13, Y); tratto(c, 1.3, X - a * 0.24, Y - a * 0.42, X, Y - a * 0.62, X + a * 0.24, Y - a * 0.42); x.strokeStyle = c; x.lineWidth = 1.4; x.beginPath(); x.arc(X, Y - a * 0.84, a * 0.12, 0, 7); x.stroke(); if (occhi) { x.fillStyle = occhi; x.fillRect(X - a * 0.07, Y - a * 0.87, 2, 2); x.fillRect(X + a * 0.03, Y - a * 0.87, 2, 2); } };
    if (n % 4 === 0) { omino(25, 55, 50, '#15100e', '#3f9a35'); omino(10, 56, 17, '#7a1c1c'); omino(39, 56, 19, '#2a3c70'); }
    else if (n % 4 === 1) { tratto('#4a2c18', 3, 8, 56, 9, 6); tratto('#4a2c18', 3, 40, 57, 39, 8); for (const [X, Y] of [[8, 8], [40, 10]]) { x.fillStyle = '#2f4a22'; x.beginPath(); x.arc(X, Y, 9, 0, 7); x.fill(); } omino(24, 55, 34, '#15100e', '#3f9a35'); }
    else if (n % 4 === 2) { x.fillStyle = '#15100e'; x.beginPath(); x.ellipse(24, 28, 17, 21, 0, 0, 7); x.fill(); x.fillStyle = '#3f9a35'; x.fillRect(15, 22, 6, 5); x.fillRect(28, 22, 6, 5); for (let i = 0; i < 9; i++) tratto('#a39a80', 1.2, 14 + i * 2.4, 36, 15 + i * 2.4, 42); }
    else { for (let i = 0; i < 24; i++) tratto('#5a0d0d', 2, c0(6, 42), c0(6, 54), c0(6, 42), c0(6, 54)); omino(24, 52, 26, '#15100e'); }
  });
  // i giorni contati sul muro
  const tacche = tela(96, 64, (x, w, h) => { x.clearRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) { if (r === 3 && k > 2) break; const X = 4 + k * 18, Y = 4 + r * 15; x.strokeStyle = c0() < 0.25 ? '#6b1210' : '#b8ab94'; x.lineWidth = 1.2; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(X + i * 3 + c0(-0.6, 0.6), Y); x.lineTo(X + i * 3 + c0(-0.8, 0.8), Y + 11); x.stroke(); } x.beginPath(); x.moveTo(X - 2, Y + 9); x.lineTo(X + 12, Y + 2); x.stroke(); } });
  return { pietra, lastre, legno, ferro, vetro, tappeto, disegno, tacche };
}
// la texture in metri, non a faccia: le pietre sono grandi uguali su muri e colonne (m = metri per ripetizione)
export function uvMetri(THREE, mesh, m = 2) {
  const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry, p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), o = mesh.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + o.x, y = p.getY(i) + o.y, z = p.getZ(i) + o.z, ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); uv[i * 2] = (ay > ax && ay > az ? x : ax > az ? z : x) / m; uv[i * 2 + 1] = (ay > ax && ay > az ? z : y) / m; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); mesh.geometry = g; return mesh;
}

export function arreda(THREE, { g, ps1, T, H, X, Y, Z, scena, G }) {
  const V = () => new THREE.Vector3(), lam = (map, color = 0xffffff, o = {}) => ps1(new THREE.MeshLambertMaterial({ map, color, ...o }));
  const legno = lam(T.legno, 0xa8937f), legnoScuro = lam(T.legno, 0x8a7a6c), ferro = lam(T.ferro, 0xffffff), pietra = lam(T.pietra, 0xd8d0c4), cera = ps1(new THREE.MeshLambertMaterial({ color: 0xd8d0b8, emissive: 0x2a2418 })), fiamma = new THREE.MeshBasicMaterial({ color: 0xffa040 });
  const dentro = new THREE.Group(); g.add(dentro); let casa = g;   // la roba di dentro si spegne quando sei lontano
  const mesh = (geo, m, x = 0, y = 0, z = 0, dove = casa) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); dove.add(o); return o; };
  const box = (w, h, d, m, x, y, z, dove = casa) => uvMetri(THREE, mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, dove), 1.6);

  /* ── il portone: arco a sesto acuto, due ante di assi, bandelle di ferro, borchie e anelli ── */
  const L = 1.2, S = 2.5, CIMA = 4.05, P0 = 0.18;
  const curva = (s, da, a) => { s.quadraticCurveTo(da, 3.5, a, CIMA); };
  { // il muro sopra l'arco e la cornice di pietra attorno
    const s = new THREE.Shape(); s.moveTo(-L, S); s.quadraticCurveTo(-L, 3.5, 0, CIMA); s.quadraticCurveTo(L, 3.5, L, S); s.lineTo(L, H); s.lineTo(-L, H); s.closePath();
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: false, curveSegments: 7 }).rotateY(Math.PI / 2), pietra); m.position.set(-6.4, 0, 0); g.add(uvMetri(THREE, m));
    const c = new THREE.Shape(); const E = 0.3; c.moveTo(-L - E, P0); c.lineTo(-L - E, S); c.quadraticCurveTo(-L - E, 3.75, 0, CIMA + 0.42); c.quadraticCurveTo(L + E, 3.75, L + E, S); c.lineTo(L + E, P0); c.lineTo(L, P0); c.lineTo(L, S); c.quadraticCurveTo(L, 3.5, 0, CIMA); c.quadraticCurveTo(-L, 3.5, -L, S); c.lineTo(-L, P0); c.closePath();
    const geo = new THREE.ExtrudeGeometry(c, { depth: 0.56, bevelEnabled: false, curveSegments: 7 }).rotateY(Math.PI / 2), k = new THREE.Mesh(geo, lam(T.pietra, 0x9a9286)); k.position.set(-6.48, 0, 0); g.add(uvMetri(THREE, k, 1.1));
  }
  const borchie = new THREE.SphereGeometry(0.035, 6, 4), ante = [];
  for (const lato of [-1, 1]) {
    const perno = new THREE.Group(); perno.position.set(-6.2, 0, lato * L); g.add(perno); ante.push(perno);
    // z' = distanza dal cardine verso il centro
    const s = new THREE.Shape(); s.moveTo(0.01, P0); s.lineTo(L, P0); s.lineTo(L, CIMA - 0.03); s.quadraticCurveTo(0.03, 3.48, 0.01, S); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false, curveSegments: 7 }).translate(0, 0, -0.08).rotateY(Math.PI / 2); if (lato < 0) geo.scale(1, 1, -1);   // il centro sta verso z = 0
    if (lato < 0) { const ix = geo.index, p = geo.attributes; if (ix) { for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 2)); ix.setX(i + 2, a); } } else for (const n of ['position', 'normal', 'uv']) { const A = p[n], k = A.itemSize; for (let i = 0; i < A.count; i += 3) for (let j = 0; j < k; j++) { const a = A.array[i * k + j]; A.array[i * k + j] = A.array[(i + 2) * k + j]; A.array[(i + 2) * k + j] = a; } } geo.computeVertexNormals(); }
    const d = -lato, anta = new THREE.Mesh(geo, legno); perno.add(uvMetri(THREE, anta, 1.3));
    for (const [y, l] of [[0.62, 1.08], [1.75, 1.08], [2.72, 0.98]]) {
      box(0.2, 0.13, l, ferro, 0, y, d * (l / 2 + 0.02), perno);
      for (let k = 0; k < 4; k++) for (const x of [-0.105, 0.105]) mesh(borchie, ferro, x, y, d * (0.16 + k * 0.26), perno);
    }
    for (const x of [-0.13, 0.13]) { const a = mesh(new THREE.TorusGeometry(0.12, 0.022, 5, 12), ferro, x, 1.25, d * 0.92, perno); a.rotation.y = Math.PI / 2; }
  }
  casa = dentro;
  // la stanga: sta alzata contro il muro, e cade nelle staffe quando la porta s'è chiusa
  const stanga = new THREE.Group(); stanga.position.set(-5.86, 1.42, -1.62); dentro.add(stanga); box(0.16, 0.24, 3.3, legnoScuro, 0, 0, 1.65, stanga); for (const z of [0.12, 3.15]) box(0.19, 0.27, 0.1, ferro, 0, 0, z, stanga);
  for (const z of [-1.5, 1.5]) { box(0.3, 0.1, 0.12, ferro, -5.88, 1.24, z); box(0.06, 0.32, 0.12, ferro, -5.74, 1.35, z); }
  const PORTA = { k: 0, v: 0, stanga: 1, vs: 0, fase: '' };   // k: 0 chiusa, 1 aperta

  /* ── le catene ── */
  const anello = new THREE.TorusGeometry(0.062, 0.016, 5, 8).scale(0.72, 1.15, 1), catene = [], _m = new THREE.Matrix4(), _r = new THREE.Matrix4();
  function catena(lungo, dove) { const n = Math.max(2, Math.round(lungo / 0.112)), c = new THREE.InstancedMesh(anello, ferro, n); for (let i = 0; i < n; i++) { _m.makeTranslation(0, -0.06 - i * 0.112, 0); if (i % 2) _m.multiply(_r.makeRotationY(Math.PI / 2)); c.setMatrixAt(i, _m); } c.frustumCulled = false; dove.add(c); return c; }
  const uncino = (dove, y, r = 0.1) => { const u = mesh(new THREE.TorusGeometry(r, 0.02, 5, 10, Math.PI * 1.4), ferro, 0, y - r, 0, dove); u.rotation.z = -Math.PI * 0.95; };
  const ceppo = (dove, y) => { const u = mesh(new THREE.TorusGeometry(0.1, 0.026, 5, 10), ferro, 0, y - 0.1, 0, dove); u.rotation.x = 1.2; };
  function appesa(x, y, z, lungo, cosa, muro = 0) { const p = new THREE.Group(); p.position.set(x, y, z); dentro.add(p); catena(lungo, p); cosa(p, -lungo); catene.push({ g: p, lungo, ax: 0, az: 0, vx: 0, vz: 0, muro, t: Math.random() * 9 }); }
  // travi da muro a muro, sopra le colonne
  for (const x of [-2.5, 1.5]) box(0.34, 0.4, 16, legnoScuro, x, H - 0.2, 0);
  for (const z of [-3.6, 3.6]) box(12, 0.3, 0.3, legnoScuro, 0, H + 0.12, z);
  for (const [x, z, l, u] of [[-2.5, -1.7, 1.5, 1], [-2.5, 1.9, 2.3, 1], [-2.5, -6, 2.7, 0], [-2.5, 5.6, 1.9, 1], [1.5, -1.9, 2.1, 0], [1.5, 1.6, 1.3, 1], [1.5, 6.1, 2.6, 1], [1.5, -5.8, 1.8, 1], [-4.3, -3.6, 2.4, 1], [3.6, 3.6, 2.2, 0], [4.2, -3.6, 2.7, 1]]) appesa(x, H - 0.4, z, l, u ? (p, y) => uncino(p, y) : (p, y) => ceppo(p, y));
  // i ceppi sui muri, sopra ai lettini
  for (const z of [-6, -3.6, 3.6, 6]) for (const s of [-0.3, 0.3]) { box(0.05, 0.14, 0.14, ferro, 5.97, 1.75, z + s); appesa(5.9, 1.75, z + s, 0.55 + (s > 0 ? 0.16 : 0), ceppo, 1); }

  /* ── il lampadario: una ruota di ferro appesa al colmo del tetto ── */
  const RAGGIO = 1.2, LX = -0.5, SU = 12.2, GIU = 5.35, lungo = SU - GIU, lamp = new THREE.Group(), ruota = new THREE.Group(); lamp.position.set(LX, SU, 0); dentro.add(lamp); const cat = catena(lungo - 0.9, lamp); lamp.add(ruota); ruota.position.y = -lungo;
  { const t = mesh(new THREE.TorusGeometry(RAGGIO, 0.055, 6, 20), ferro, 0, 0, 0, ruota); t.rotation.x = Math.PI / 2; const t2 = mesh(new THREE.TorusGeometry(RAGGIO * 0.42, 0.035, 5, 14), ferro, 0, 0.02, 0, ruota); t2.rotation.x = Math.PI / 2;
    for (let k = 0; k < 2; k++) { const b = mesh(new THREE.BoxGeometry(RAGGIO * 2, 0.06, 0.07), ferro, 0, 0, 0, ruota); b.rotation.y = k * Math.PI / 2; }
    for (let k = 0; k < 4; k++) { const an = k * Math.PI / 2, b = mesh(new THREE.CylinderGeometry(0.014, 0.014, Math.hypot(RAGGIO, 0.9), 5), ferro, Math.cos(an) * RAGGIO / 2, 0.45, Math.sin(an) * RAGGIO / 2, ruota); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-Math.cos(an) * RAGGIO, 0.9, -Math.sin(an) * RAGGIO).normalize()); } }
  const fuochi = []; for (let k = 0; k < 8; k++) { const an = (k + 0.5) * Math.PI / 4, x = Math.cos(an) * RAGGIO, z = Math.sin(an) * RAGGIO; mesh(new THREE.CylinderGeometry(0.075, 0.05, 0.05, 7), ferro, x, 0.075, z, ruota); mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.2, 6), cera, x, 0.19, z, ruota); fuochi.push(mesh(new THREE.ConeGeometry(0.03, 0.1, 5), fiamma, x, 0.34, z, ruota)); }
  for (const an of [0.4, 2.3, 4.4]) { const p = new THREE.Group(); p.position.set(Math.cos(an) * RAGGIO, 0, Math.sin(an) * RAGGIO); ruota.add(p); catena(0.6, p); uncino(p, -0.6, 0.08); }
  const _q = new THREE.Quaternion(), M = { raggio: RAGGIO, x: LX, ax: 0, az: 0, vx: 0, vz: 0, stato: 'su', y: GIU, vy: 0, px: 0, pz: 0, vpx: 0, vpz: 0, gira: 0, vg: 0, inclina: 0, rimbalzi: 0,
    su: () => M.stato === 'su', acceso: () => M.stato !== 'giu',
    // un punto della ruota (rispetto al suo centro) nel mondo
    punto(p, out) { ruota.updateWorldMatrix(true, false); return out.copy(p).applyMatrix4(ruota.matrixWorld); },
    spingi(x, z) { M.vx += x; M.vz += z; },
    pompa(dt, max) { const E = Math.abs(M.az) + Math.abs(M.vz); if (E < 0.42) M.vz += Math.sign(M.vz || 1) * max * 0.32 * dt; },
    stacca() { if (M.stato !== 'su') return; M.stato = 'cade'; ruota.updateWorldMatrix(true, false); const p = V().setFromMatrixPosition(ruota.matrixWorld); M.px = p.x - X; M.y = p.y - Y; M.pz = p.z - Z; M.vy = 0; M.vpx = M.vx * 2; M.vpz = M.vz * 4; M.rimbalzi = 0; dentro.add(ruota); },
    rimetti() { M.stato = 'su'; M.ax = M.az = M.vx = M.vz = M.gira = M.vg = M.inclina = 0; lamp.add(ruota); ruota.position.set(0, -lungo, 0); ruota.rotation.set(0, 0, 0); cat.count = cat.instanceMatrix.count; for (const f of fuochi) f.visible = true; },
    centro(out) { ruota.updateWorldMatrix(true, false); return out.setFromMatrixPosition(ruota.matrixWorld); } };

  /* ── roba loro: disegni attaccati al muro, giorni contati, una culla che va da sola ── */
  const carta = [0, 1, 2, 3].map(n => lam(T.disegno(n), 0xffffff, { side: THREE.DoubleSide })), foglio = new THREE.PlaneGeometry(0.34, 0.42);
  for (const [z, y, n, r] of [[-5.1, 1.2, 0, 0.08], [-4.62, 1.5, 1, -0.12], [-5, 1.72, 2, -0.05], [-2.2, 1.3, 3, 0.1], [-1.75, 1.05, 0, -0.16], [-1.6, 1.62, 1, 0.05], [1.7, 1.2, 2, 0.12], [2.25, 1.5, 0, -0.06], [4.75, 1.3, 1, -0.1], [5.1, 1.72, 3, 0.07], [0.55, 1.75, 2, -0.09], [-0.4, 1.5, 0, 0.03]]) { const m = mesh(foglio, carta[n], 5.985, y, z); m.rotation.set(0, -Math.PI / 2, 0); m.rotateZ(r); }
  const tac = ps1(new THREE.MeshLambertMaterial({ map: T.tacche, transparent: true, alphaTest: 0.35 })); for (const [x, z, ry] of [[4.2, -7.985, 0], [4.1, 7.985, Math.PI], [-4.6, -7.985, 0]]) { const m = mesh(new THREE.PlaneGeometry(1.2, 0.8), tac, x, 1.15, z); m.rotation.y = ry; }
  const culla = new THREE.Group(); culla.position.set(5.1, P0, 0); dentro.add(culla); box(0.06, 0.4, 0.95, legnoScuro, -0.28, 0.42, 0, culla); box(0.06, 0.4, 0.95, legnoScuro, 0.28, 0.42, 0, culla); box(0.56, 0.05, 0.95, legnoScuro, 0, 0.25, 0, culla); box(0.62, 0.62, 0.05, legnoScuro, 0, 0.52, -0.48, culla); box(0.62, 0.48, 0.05, legnoScuro, 0, 0.46, 0.48, culla); box(0.48, 0.08, 0.8, ps1(new THREE.MeshLambertMaterial({ color: 0x6b5f50 })), 0, 0.33, 0, culla);
  for (const z of [-0.4, 0.4]) { const a = mesh(new THREE.TorusGeometry(0.62, 0.03, 5, 10, 1.15), legnoScuro, 0, 0.64, z, culla); a.rotation.z = -Math.PI / 2 - 0.575; }

  let T0 = 0;
  function impulso(x, z, raggio, forza) { for (const c of catene) { const dx = X + c.g.position.x - x, dz = Z + c.g.position.z - z, d = Math.hypot(dx, dz) || 1; if (d < raggio) { const k = forza * (1 - d / raggio) / Math.max(0.8, c.lungo); c.vx += dx / d * k; c.vz += dz / d * k; } } if (M.stato === 'su') { const d = Math.hypot(X + LX - x, Z - z) || 1; if (d < raggio * 1.5) { M.vx += (X + LX - x) / d * forza * 0.03; M.vz += (Z - z) / d * forza * 0.03; } } }
  // aperta: dove deve stare la porta; chi: [x, z, alto] di chi passa in mezzo alle catene
  function aggiorna(dt, aperta, chi) {
    T0 += dt;
    // il portone: si apre piano, si chiude di botto
    if (aperta) { if (PORTA.fase !== 'apre') { PORTA.fase = 'apre'; PORTA.v = 0; } PORTA.vs = 0; PORTA.stanga = Math.min(1, PORTA.stanga + dt * 2.4); if (PORTA.stanga > 0.75) PORTA.k += (1 - PORTA.k) * Math.min(1, dt * 2.6); }
    else {
      if (PORTA.fase === 'apre') { PORTA.fase = 'sbatte'; PORTA.v = 0; }
      if (PORTA.fase === 'sbatte') { PORTA.v += (3 + (1 - PORTA.k) * 26) * dt; PORTA.k -= PORTA.v * dt; if (PORTA.k <= 0) { PORTA.k = 0; PORTA.fase = 'chiusa'; PORTA.t = 0; PORTA.vs = 0; G.sbatte(); impulso(X - 6, Z, 16, 2.4); } }
      else if (PORTA.fase === 'chiusa') { PORTA.t += dt; PORTA.k = Math.max(0, Math.sin(PORTA.t * 34) * 0.02 * Math.exp(-PORTA.t * 9)); if (PORTA.t > 0.62 && PORTA.stanga > 0) { PORTA.vs += 9 * dt; PORTA.stanga -= PORTA.vs * dt; if (PORTA.stanga <= 0) { if (PORTA.vs > 1.2) { PORTA.stanga = 0.001; if (!PORTA.caduta) G.stanga(); PORTA.caduta = true; PORTA.vs *= -0.22; } else { PORTA.stanga = 0; PORTA.caduta = false; } } } }
    }
    ante[0].rotation.y = PORTA.k * 1.72; ante[1].rotation.y = -PORTA.k * 1.72; stanga.rotation.x = -PORTA.stanga * 1.42;
    for (const c of catene) {
      c.t += dt; const k = 9.8 / c.lungo; c.vx += (-k * c.ax - 0.5 * c.vx + Math.sin(c.t * 0.7) * 0.035) * dt; c.vz += (-k * c.az - 0.5 * c.vz + Math.sin(c.t * 0.9 + 2) * 0.035) * dt;
      for (const [x, z, alto] of chi) { const dx = X + c.g.position.x - x, dz = Z + c.g.position.z - z, d = Math.hypot(dx, dz); if (d < 1 && c.g.position.y - c.lungo < alto) { c.vx += dx / (d || 1) * 9 * dt; c.vz += dz / (d || 1) * 9 * dt; } }
      c.ax = Math.max(-1.1, Math.min(1.1, c.ax + c.vx * dt)); c.az = Math.max(-1.1, Math.min(1.1, c.az + c.vz * dt)); if (c.muro && c.ax > 0.03) { c.ax = 0.03; c.vx *= -0.3; }
      c.g.rotation.set(-c.az, 0, c.ax);
    }
    if (M.stato === 'su') {
      const k = 9.8 / lungo; M.vx += (-k * M.ax - 0.16 * M.vx) * dt; M.vz += (-k * M.az - 0.16 * M.vz) * dt; M.ax = Math.max(-0.3, Math.min(0.3, M.ax + M.vx * dt)); M.az = Math.max(-0.34, Math.min(0.34, M.az + M.vz * dt)); M.gira += Math.sin(T0 * 0.21) * 0.02 * dt;
      lamp.rotation.set(-M.az, M.gira, M.ax);
    } else if (M.stato === 'cade') {   // si è rotta la catena: cade, sbatte, s'inclina e si spegne
      M.vy -= 9.8 * dt; M.y += M.vy * dt; M.px = Math.max(-4.4, Math.min(3.2, M.px + M.vpx * dt)); M.pz = Math.max(-6, Math.min(6, M.pz + M.vpz * dt)); M.inclina += dt * 0.3; M.vg += dt;
      if (M.y < P0 + 0.09) { M.y = P0 + 0.09; if (!M.rimbalzi++) { for (const f of fuochi) f.visible = false; G.lampadarioGiu(X + M.px, Z + M.pz); impulso(X + M.px, Z + M.pz, 9, 4); } if (M.vy < -1.5) { M.vy *= -0.24; M.vpx *= 0.4; M.vpz *= 0.4; } else M.stato = 'giu'; }
      ruota.position.set(M.px, M.y, M.pz); ruota.rotation.set(M.stato === 'giu' ? 0 : Math.sin(M.vg * 9) * 0.1, M.vg * 0.8, 0);
    }
    for (const f of fuochi) f.scale.setScalar(0.85 + Math.random() * 0.35);
    culla.rotation.z = Math.sin(T0 * 1.5) * 0.11 * (0.55 + 0.45 * Math.sin(T0 * 0.31));
  }
  return { dentro, ante, PORTA, LAMP: M, catene, impulso, aggiorna, fiamme: fuochi };
}
