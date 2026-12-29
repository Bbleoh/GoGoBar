/* Le chicche della mappa (Leo, 26/12: "delle piccole chicchette di semplicemente di gusto che possono dare un po' di vita"):
   segnavia bianchi e rossi, cartelli da sentiero, cartelli di Capricchia, il verde della Fonticella e delle rive, porte,
   finestre accese, comignoli e legna in paese, le edicole, ceppi, tronchi caduti e funghi nel bosco.
   Solo contorno: niente che cambi il gioco. Quello che fa sbattere sta sempre fuori dai sentieri.
   Regola di Leo (25/12): entro 200 m dalla casa di Papi non c'è niente che la annunci. */
const CARTELLI = [   // dove, e per ogni freccia: scritta, distanza (metri veri, il doppio di quelli di gioco), verso dove punta
  { x: -61, z: 185.6, f: [['Fonticella Petri', '100 m', -37.5, 177]] },
  { x: -8, z: 163.8, f: [['Capricchia', '250 m', -25, 168.5], ['Vagno Scuro', '2,7 km', 28, 169]] },
  { x: 17, z: 80, f: [['Vagno Scuro', '1,9 km', 37, 68], ['Fonticella Petri', '750 m', -8, 95]] },
  { x: 44.4, z: -15, f: [['Fonticella Petri', '1 km', 44.4, 20], ['Vagno Scuro', '1,7 km', 42, -40]] },
  { x: -29, z: -99.6, f: [['Vagno Scuro', '1,5 km', -60, -86], ['Fonticella Petri', '1,2 km', -10, -94]] },
  { x: -242, z: -61, f: [['Vagno Scuro', '1 km', -256, -84], ['Fonticella Petri', '1,6 km', -200, -60]] },
  { x: -156, z: -266.5, f: [['Vagno Scuro', '550 m', -128, -285]] },
  { x: -209, z: 54, f: [['Capricchia', '550 m', -200, 72], ['Fonticella Petri', '700 m', -201, 68]] },
  { x: -191, z: 118, f: [['Fonticella Petri', '550 m', -184, 150]] },
];
const PAESE = [   // cartello di Capricchia: dove sta e da che parte arriva chi lo legge
  { x: -63.5, z: 194.2, da: [-40, 188] }, { x: -168.5, z: 243, da: [-185, 252] }, { x: -196.8, z: 124.5, da: [-205, 104] },
];
const EDICOLE = [{ x: -33.6, z: 171.4, verso: [-32, 174.6] }, { x: 21.5, z: 73.8, verso: [22, 77] }];

export function creaArredo(THREE, C) {
  const CASE = C.CASE.filter(c => c.alto);   // solo le case del paese: in CASE ci sono anche i muri di quella di Papi
  const { scena, quota, ps1, TEX, rand, bosco, HALF, LIMITE, strade, suSentiero, suStrada, distFosso, pendenza, PROFILI, PONTI, tronchiVicini, aggiungiTronco, bloccoDi, libero, vicinoCasa, FONTE, daFonte, CASA, FOGLI_ANCORE, POWER_POS, PERCORSO, FRONDE_MAT, mergeGeometries } = C;
  const lontanoDaPapi = (x, z) => Math.hypot(x - CASA.x, z - CASA.z) > 200;
  const alPonte = (x, z, m) => PONTI.some(p => Math.hypot(x - p.x, z - p.z) < p.L / 2 + m);
  const inCasa = (x, z, m) => CASE.some(c => x > c.minx - m && x < c.maxx + m && z > c.minz - m && z < c.maxz + m);
  const urta = (x, z, m) => { let si = false; tronchiVicini(x, z, 3, t => { if (Math.hypot(t.x - x, t.z - z) < t.r + m) si = true; }); return si; };
  const polaroid = (x, z, m) => FOGLI_ANCORE.some(f => Math.hypot(f.x - x, f.z - z) < m);
  const roba = (x, z, m) => polaroid(x, z, m) || Object.values(POWER_POS).some(l => l.some(p => Math.hypot(p[0] - x, p[1] - z) < m)) || PERCORSO.some(p => Math.hypot(p[0] - x, p[1] - z) < Math.min(m, 1.4));
  const dens = (x, z) => bosco.d[(Math.min(bosco.h - 1, Math.max(0, Math.round((z + HALF) / (HALF * 2) * (bosco.h - 1)))) * bosco.w + Math.min(bosco.w - 1, Math.max(0, Math.round((x + HALF) / (HALF * 2) * (bosco.w - 1))))) * 4] / 255;
  const tela = (w, h, fn, morbida) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter;
    if (morbida) { t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; } else { t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; }
    return t;
  };
  const lamb = (o) => ps1(new THREE.MeshLambertMaterial(o));
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  const matrice = ([x, y, z, s = 1, sy = s, ry = 0, rx = 0, rz = 0]) => { e.set(rx, ry, rz, 'YXZ'); qq.setFromEuler(e); v.set(x, y, z); sc.set(s, sy, s); return m4.compose(v, qq, sc); };
  // tante copie della stessa cosa: tutte insieme, o a blocchi se sono molte (così si accendono solo quelle vicine)
  const copie = (geo, mat, lista, aBlocchi) => {
    if (!lista.length) return;
    const gruppi = new Map(); for (const t of lista) { const g = aBlocchi ? bloccoDi(t[0], t[2]) : scena; let l = gruppi.get(g); if (!l) gruppi.set(g, l = []); l.push(t); }
    for (const [g, l] of gruppi) { const im = new THREE.InstancedMesh(geo, mat, l.length); l.forEach((t, i) => im.setMatrixAt(i, matrice(t))); im.computeBoundingSphere(); g.add(im); }
  };
  const unisci = l => { const g = mergeGeometries(l.map(x => x.index ? x.toNonIndexed() : x)); g.clearGroups(); return g; };
  // sposta le UV in un riquadro della texture
  const riquadro = (g, u0, v0, u1, v1) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0)); return g; };
  const scatola = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const legno = lamb({ map: TEX.corteccia, color: 0xa89a88 }), pietra = lamb({ map: TEX.ciottoli, color: 0x9a948a });

  /* ── segnavia: il palo con le fasce bianche e rosse, e la stessa fascia dipinta sui tronchi accanto al sentiero ── */
  const tSegno = tela(16, 64, g => {
    const r = rand(9);
    for (let y = 0; y < 64; y++) for (let x = 0; x < 16; x++) {   // sotto legno, in cima bianco rosso bianco rosso
      const k = 0.82 + r() * 0.18, c = y < 5 || (y >= 11 && y < 17) ? [226, 222, 208] : y < 23 ? [178, 30, 26] : [112, 90, 66];
      g.fillStyle = `rgb(${c.map(q => q * k | 0)})`; g.fillRect(x, y, 1, 1);
    }
  });
  const mSegno = lamb({ map: tSegno, emissive: 0x0c0a09 });
  const pali = [], segni = [], RAGGI = [[0.3, 0.17, 6.2], [0.24, 0.12, 9.5], [0.25, 0.04, 10]];
  const buono = (x, z) => Math.max(Math.abs(x), Math.abs(z)) < LIMITE - 3 && lontanoDaPapi(x, z) && !suSentiero(x, z) && !suStrada(x, z) && distFosso(x, z) > 3.6 && !alPonte(x, z, 2)
    && !inCasa(x, z, 0.8) && pendenza(x, z) < 0.9 && !urta(x, z, 0.3) && !roba(x, z, 1.2) && Math.hypot(x - FONTE.x, z - FONTE.z) > 5;
  for (const [tipo, s] of strade) {
    if (tipo !== 't' && tipo !== 'p') continue;
    let conta = 12, quale = 0;
    for (let i = 1; i < s.length; i++) {
      const [ax, az] = s[i - 1], [bx, bz] = s[i], l = Math.hypot(bx - ax, bz - az); if (!l) continue;
      const tx = (bx - ax) / l, tz = (bz - az) / l;
      for (let d = 0; d < l; d += 1) {
        if (--conta > 0) continue;
        const px = ax + tx * d, pz = az + tz * d;
        if (quale % 2) {   // un tronco vicino, dalla parte del sentiero
          let best = null, bd = 4.2;
          tronchiVicini(px, pz, 5, t => { const q = Math.hypot(t.x - px, t.z - pz); if (t.mesh && t.tipo < 2 && q < bd && !roba(t.x, t.z, 2) && lontanoDaPapi(t.x, t.z)) { bd = q; best = t; } });
          if (best && !best.segno) {
            best.segno = true; const [r0, r1, h] = RAGGI[best.tipo];
            segni.push([best.x, best.y + 1.75, best.z, (r0 - (r0 - r1) * 1.6 / h) * best.s + 0.012, 1, Math.atan2(px - best.x, pz - best.z)]); quale++; conta = 26; continue;
          }
        }
        for (const o of quale % 4 < 2 ? [2.1, -2.1, 2.7, -2.7] : [-2.1, 2.1, -2.7, 2.7]) {
          const x = px - tz * o, z = pz + tx * o; if (!buono(x, z) || pali.some(p => Math.hypot(p[0] - x, p[2] - z) < 18)) continue;
          pali.push([x, quota(x, z) - 0.25, z, 1, 1, o * 2 + d, (d % 3 - 1) * 0.05, (d % 5 - 2) * 0.025]);
          aggiungiTronco({ x, z, r: 0.07, mesh: null, basso: true }); quale++; conta = 26; break;
        }
      }
    }
  }
  copie(new THREE.CylinderGeometry(0.055, 0.065, 1.65, 6).translate(0, 0.825, 0), mSegno, pali);
  const fascia = new THREE.CylinderGeometry(1, 1.02, 0.3, 4, 1, true, -0.55, 1.1); riquadro(fascia, 0, 1 - 17 / 64, 1, 1);
  copie(fascia, mSegno, segni);

  /* ── cartelli da sentiero: rettangolo che finisce a punta. Sul retro la stessa scritta, con la punta dall'altra parte ── */
  const frecce = CARTELLI.flatMap(c => c.f), RIGHE = 16, HR = 64;
  const tFrecce = tela(1024, RIGHE * HR, g => {
    frecce.forEach(([nome, km], n) => {
      for (const giro of [0, 1]) {
        const x0 = giro * 512, y0 = n * HR, X = x => x0 + (giro ? 512 - x : x);
        g.fillStyle = '#e6e2d2'; g.fillRect(x0, y0, 512, HR);
        g.fillStyle = '#b3211c'; g.beginPath(); g.moveTo(X(440), y0); g.lineTo(X(512), y0); g.lineTo(X(512), y0 + HR); g.lineTo(X(440), y0 + HR); g.fill();
        g.fillStyle = '#17150f'; g.textBaseline = 'middle';
        let corpo = 50; const testo = nome + ' ' + km, largo = 416;
        g.font = `bold ${corpo}px Arial, sans-serif`; while (g.measureText(testo).width > largo && corpo > 20) g.font = `bold ${--corpo}px Arial, sans-serif`;
        g.save(); const w = g.measureText(testo).width, hh = Math.min(1.35, 50 / corpo);   // lettere strette e alte: da vicino si leggono anche a 270 righe
        g.translate(giro ? x0 + 512 - 10 - largo / 2 - w / 2 : x0 + 10 + largo / 2 - w / 2, y0 + HR / 2 + 2); g.scale(1, hh); g.fillText(testo, 0, 0); g.restore();
      }
    });
    const r = rand(17); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(70,60,40,${0.1 + r() * 0.25})`; g.fillRect(r() * 1024, r() * frecce.length * HR, 2 + r() * 10, 1 + r() * 3); }
  }, true);
  const mFrecce = lamb({ map: tFrecce, color: 0x9c9a92, emissive: 0x14130f });
  const LF = 1.5, HF = 0.3, PUNTA = 0.2, tavole = [], retri = [], palo = [];
  let nf = 0;
  for (const c of CARTELLI) {
    const y = quota(c.x, c.z); palo.push([c.x, y - 0.3, c.z]);
    aggiungiTronco({ x: c.x, z: c.z, r: 0.08, mesh: null, basso: true });
    c.f.forEach(([, , mx, mz], i) => {
      const forma = new THREE.Shape([[0.07, -HF / 2], [LF - PUNTA, -HF / 2], [LF, 0], [LF - PUNTA, HF / 2], [0.07, HF / 2]].map(p => new THREE.Vector2(...p)));
      const mat = new THREE.Matrix4().makeRotationY(Math.atan2(-(mz - c.z), mx - c.x)).setPosition(c.x, y + 1.95 - i * 0.38, c.z), v1 = 1 - nf / RIGHE, dv = 1 / RIGHE;
      for (const giro of [0, 1]) {
        const g = new THREE.ShapeGeometry(forma), p = g.attributes.position, uv = g.attributes.uv;
        for (let k = 0; k < p.count; k++) { const u = (p.getX(k) - 0.07) / (LF - 0.07); uv.setXY(k, giro ? 1 - u / 2 : u / 2, v1 - dv * (0.5 - p.getY(k) / HF)); }
        if (giro) { const ix = g.index.array; for (let k = 0; k < ix.length; k += 3) { const q = ix[k]; ix[k] = ix[k + 1]; ix[k + 1] = q; } for (let k = 0; k < p.count; k++) g.attributes.normal.setXYZ(k, 0, 0, -1); }
        g.translate(0, 0, giro ? 0.052 : 0.111); g.applyMatrix4(mat); tavole.push(g);
      }
      const bordo = scatola(LF - PUNTA - 0.03, HF - 0.02, 0.024, (LF - PUNTA) / 2 + 0.02, 0, 0.0815); bordo.applyMatrix4(mat); retri.push(bordo);
      nf++;
    });
  }
  const fermo = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.matrixAutoUpdate = false; scena.add(m); return m; };
  fermo(unisci(tavole), mFrecce); fermo(unisci(retri), legno);
  copie(new THREE.CylinderGeometry(0.06, 0.07, 2.6, 6).translate(0, 1.3, 0), legno, palo);

  /* ── i cartelli di Capricchia: bianchi, scritta nera e bordo nero; dietro, il nome sbarrato di quando esci dal paese ── */
  const tPaese = tela(1024, 256, g => {
    for (const giro of [0, 1]) {
      const x = giro * 512; g.fillStyle = '#e9e7de'; g.fillRect(x, 0, 512, 256);
      g.strokeStyle = '#12110f'; g.lineWidth = 14; g.beginPath(); g.roundRect(x + 14, 14, 484, 228, 26); g.stroke();
      g.fillStyle = '#12110f'; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (!giro) { g.font = 'bold 78px Arial, sans-serif'; g.fillText('Benvenuti a', x + 256, 80); g.font = 'bold 92px Arial, sans-serif'; g.fillText('Capricchia', x + 256, 172); }
      else { g.font = 'bold 86px Arial, sans-serif'; g.fillText('Capricchia', x + 256, 134); g.strokeStyle = '#b3211c'; g.lineWidth = 16; g.beginPath(); g.moveTo(x + 40, 218); g.lineTo(x + 472, 38); g.stroke(); }
    }
    const r = rand(5); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(96,60,30,${0.12 + r() * 0.25})`; const x = r() * 1024; g.fillRect(x, r() * 40, 3, 10 + r() * 50); }   // ruggine che cola
  }, true);
  const mPaese = lamb({ map: tPaese, color: 0x8e8d88, emissive: 0x16150f }), ferro = lamb({ color: 0x6d6f70 }), facce = [], ferri = [];
  for (const p of PAESE) {
    const ry = Math.atan2(p.da[0] - p.x, p.da[1] - p.z), y = Math.max(quota(p.x, p.z), quota(p.x + Math.cos(ry) * 0.7, p.z - Math.sin(ry) * 0.7), quota(p.x - Math.cos(ry) * 0.7, p.z + Math.sin(ry) * 0.7));
    const mat = new THREE.Matrix4().makeRotationY(ry).setPosition(p.x, y, p.z);
    const a = riquadro(new THREE.PlaneGeometry(1.9, 0.95), 0, 0, 0.5, 1).translate(0, 1.75, 0.06), b = riquadro(new THREE.PlaneGeometry(1.9, 0.95), 0.5, 0, 1, 1).rotateY(Math.PI).translate(0, 1.75, -0.03);
    facce.push(a.applyMatrix4(mat), b.applyMatrix4(mat));
    ferri.push(scatola(1.88, 0.93, 0.03, 0, 1.75, 0.015).applyMatrix4(mat));
    for (const s of [-0.7, 0.7]) {
      ferri.push(new THREE.CylinderGeometry(0.035, 0.035, 3, 5).translate(s, 0.7, -0.05).applyMatrix4(mat));
      aggiungiTronco({ x: p.x + Math.cos(ry) * s, z: p.z - Math.sin(ry) * s, r: 0.06, mesh: null, basso: true });
    }
  }
  fermo(unisci(facce), mPaese); fermo(unisci(ferri), ferro);

  /* ── il verde dell'acqua: felci, canne, edera e muschio, disegnati a 64 px come gli sterpi ── */
  const tVerde = tela(256, 64, g => {
    const r = rand(71), linea = (x0, y0, x1, y1, c, w = 1) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
    for (let i = 0; i < 9; i++) {   // 0: felce, fronde ad arco con le foglioline
      const a = -1.15 + i * 0.29 + (r() - 0.5) * 0.15, l = 40 + r() * 20, c = ['#3f6a2c', '#557f36', '#2f5324'][i % 3];
      let ox = 32, oy = 63;
      for (let k = 1; k <= 14; k++) {
        const q = k / 14, x = 32 + Math.sin(a * (0.5 + q * 0.75)) * l * q, y = 63 - Math.cos(a * (0.4 + q * 0.9)) * l * q; linea(ox, oy, x, y, c, 1.4);
        const f = (1 - q) * 7 + 2; if (k > 2) { linea(x, y, x + Math.cos(a) * f, y + Math.sin(a) * f - 1, c); linea(x, y, x - Math.cos(a) * f, y - Math.sin(a) * f + 2, c); }
        ox = x; oy = y;
      }
    }
    for (let i = 0; i < 20; i++) {   // 1: canne, con qualche pannocchia
      const x = 72 + r() * 48, h = 34 + r() * 28, p = (r() - 0.5) * 12; linea(x, 64, x + p, 64 - h, ['#5d6f36', '#7a7d43', '#46592c'][i % 3], r() < 0.5 ? 2 : 1);
      if (i % 4 === 0) { g.fillStyle = '#4c3018'; g.fillRect(x + p - 1.5, 64 - h, 3, 9); }
    }
    for (let i = 0; i < 150; i++) {   // 2: edera che pende
      const x = 129 + r() * 60, giu = 22 + 38 * Math.abs(Math.sin(x * 0.35)) * (0.6 + r() * 0.4), y = r() * giu;
      g.fillStyle = ['#2c4a22', '#3b5f2b', '#4c7434', '#223b1c'][i % 4]; const s = 3 + r() * 3; g.beginPath(); g.moveTo(x, y + s * 1.3); g.lineTo(x - s, y); g.lineTo(x, y - s * 0.6); g.lineTo(x + s, y); g.fill();
    }
    for (let i = 0; i < 520; i++) {   // 3: muschio, un cuscino coi bordi mangiati
      const a = r() * 6.28, d = Math.sqrt(r()) * (24 + 6 * Math.sin(a * 5)); g.fillStyle = ['#3c5a26', '#4d6e2e', '#2f4a20', '#668038'][i % 4]; g.fillRect(224 + Math.cos(a) * d | 0, 32 + Math.sin(a) * d | 0, 3, 3);
    }
    const im = g.getImageData(0, 0, 256, 64), d = im.data; for (let i = 3; i < d.length; i += 4) d[i] = d[i] > 90 ? 255 : 0; g.putImageData(im, 0, 0);
  });
  const mVerde = new THREE.MeshLambertMaterial({ map: tVerde, color: 0xb4b8a4, alphaTest: 0.5, side: THREE.DoubleSide }); mVerde.onBeforeCompile = FRONDE_MAT.onBeforeCompile;
  const ciuffo = (quale, w, h) => unisci([0, Math.PI / 2].map(ry => {
    const g = riquadro(new THREE.PlaneGeometry(w, h), quale / 4, 0, (quale + 1) / 4, 1).translate(0, h / 2, 0).rotateY(ry), p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { v.set(p.getX(i), 0.8, p.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z); } return g;
  }));
  const felce = ciuffo(0, 1.15, 0.85), canna = ciuffo(1, 0.9, 1.25);
  const felci = [], canne = [], sassi = [], rr = rand(2612);
  // le rive: canne e felci a macchie, sassi mezzi nell'acqua. Mai vicino ai ponti e ai sentieri
  for (const { pts, liv } of PROFILI) for (let k = 1; k < pts.length - 1; k++) for (const lato of [-1, 1]) {
    const a = rr(), b = rr(), c = rr(), s = rr(), [x0, z0] = pts[k], tx = pts[k + 1][0] - pts[k - 1][0], tz = pts[k + 1][1] - pts[k - 1][1], l = Math.hypot(tx, tz) || 1;
    const macchia = Math.sin(k * 0.19 + lato * 2) + Math.sin(k * 0.071 + lato), o = lato * (macchia > 0.5 ? 1.75 + b * 0.8 : 2 + b * 1.4), x = x0 - tz / l * o, z = z0 + tx / l * o;
    if (Math.max(Math.abs(x), Math.abs(z)) > LIMITE + 5 || alPonte(x, z, 2) || suSentiero(x, z) || distFosso(x, z) < 1.6 || vicinoCasa(x, z)) continue;
    const y = quota(x, z); if (y > liv[k] + 1.6) continue;
    if (macchia > 0.5 && a < 0.62) canne.push([x, y - 0.05, z, 0.7 + s * 0.6, 0.7 + c * 0.5, c * 6]);
    else if (a < 0.26 && y > liv[k] + 0.12) felci.push([x, y - 0.05, z, 0.6 + s * 0.6, 0.6 + c * 0.5, c * 6]);
    if (c > 0.72) sassi.push([x0 - tz / l * lato * (1.55 + a * 0.6), 0, z0 + tx / l * lato * (1.55 + a * 0.6), 0.12 + s * 0.2, 0.1 + s * 0.13, a * 6]);
  }
  for (const s of sassi) s[1] = quota(s[0], s[2]) + 0.02;
  // la Fonticella: felci e canne ai lati e dietro, davanti libero
  for (const [lx, lz, s, q] of [[-1.45, 0.35, 0.75, 0], [-1.5, -0.35, 1, 0], [-1.15, -0.95, 0.9, 1], [1.45, -0.5, 1, 0], [1.6, 0.25, 0.7, 0], [1.15, -1, 1.05, 1], [0.45, -1.15, 0.8, 0], [-0.4, -1.1, 0.95, 0], [2.3, 0.1, 0.85, 1], [2.1, -0.6, 0.9, 1], [-2.1, -0.5, 0.7, 1], [2.7, 0.9, 0.65, 0], [-2.3, 0.6, 0.6, 0], [1.75, 0.95, 0.45, 0]]) {
    const [x, z] = daFonte(lx, lz); if (suSentiero(x, z)) continue; (q ? canne : felci).push([x, quota(x, z) - 0.05, z, s, s, lx * 5]);
  }
  copie(felce, mVerde, felci, true); copie(canna, mVerde, canne, true);
  copie(new THREE.IcosahedronGeometry(1, 0), lamb({ map: TEX.roccia, color: 0x7f837c, flatShading: true }), sassi, true);
  {
    const l = [], pezzo = (quale, w, h, x, y, z, rx = 0, ry = 0) => { const g = riquadro(new THREE.PlaneGeometry(w, h), quale / 4, 0, (quale + 1) / 4, 1); g.rotateX(rx); g.rotateY(ry); g.translate(x, y, z); l.push(g.toNonIndexed()); };
    // l'edera scende dal muro (cima a 1,6 m, spesso 40 cm, dietro la vasca), il muschio sta sulla pietra bagnata
    pezzo(2, 0.8, 0.85, -0.42, 1.24, -0.385); pezzo(2, 0.55, 0.55, 0.5, 1.4, -0.38); pezzo(2, 1.4, 1.2, 0, 1.05, -0.82, 0, Math.PI);
    pezzo(2, 0.42, 1, -0.715, 1.15, -0.6, 0, -Math.PI / 2); pezzo(2, 0.42, 0.7, 0.715, 1.3, -0.6, 0, Math.PI / 2);
    pezzo(3, 1, 0.42, -0.3, 1.745, -0.6, -Math.PI / 2); pezzo(3, 0.7, 0.4, 0.5, 1.75, -0.6, -Math.PI / 2);
    pezzo(3, 0.75, 0.45, 0.75, 0.2, 0.506); pezzo(3, 0.6, 0.5, -0.8, 0.16, 0.507); pezzo(3, 0.5, 0.13, -0.6, 0.553, 0.43, -Math.PI / 2);
    pezzo(3, 0.8, 0.5, 1.106, 0.22, 0, 0, Math.PI / 2); pezzo(3, 0.8, 0.5, -1.106, 0.22, 0, 0, -Math.PI / 2);
    pezzo(3, 0.34, 0.5, 0.04, 0.82, -0.386);
    const f = new THREE.Group(), g = unisci(l); f.add(new THREE.Mesh(g, mVerde));
    f.add(new THREE.Mesh(scatola(1.56, 0.12, 0.54, 0, 1.67, -0.6), pietra));
    // il filo d'acqua che esce dal tubo (finisce a z = -0,1, a 1,1 m) e cade nella vasca
    const filo = []; for (const ry of [0, Math.PI / 2]) { const q = new THREE.PlaneGeometry(0.03, 0.64, 1, 4), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const giu = (0.32 - p.getY(i)) / 0.64; p.setX(i, p.getX(i) * (1 + giu * 0.5)); } q.rotateY(ry); const pp = q.attributes.position; for (let i = 0; i < pp.count; i++) { const giu = (0.32 - pp.getY(i)) / 0.64; pp.setXYZ(i, pp.getX(i), pp.getY(i) + 0.77, pp.getZ(i) - 0.09 + Math.sqrt(Math.max(0, giu)) * 0.14); } filo.push(q); }
    f.add(new THREE.Mesh(unisci(filo), lamb({ map: FONTE.acqua, color: 0x7f979e, emissive: 0x0a1214, side: THREE.DoubleSide })));
    f.position.set(FONTE.x, quota(FONTE.x, FONTE.z), FONTE.z); f.rotation.y = FONTE.rot; scena.add(f);
  }

  /* ── il paese: porte, comignoli, qualche finestra accesa, la legna contro i muri ── */
  const tPaesano = tela(192, 64, g => {
    const r = rand(23);
    g.fillStyle = '#3d2a1b'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 6; i++) { g.fillStyle = ['#5a3d26', '#4b3320', '#634530'][i % 3]; g.fillRect(3 + i * 10, 4, 8, 60); } g.fillStyle = '#241a12'; g.fillRect(0, 18, 64, 3); g.fillRect(0, 46, 64, 3); g.fillStyle = '#8d8a80'; g.fillRect(52, 33, 4, 5);   // porta di tavole
    g.fillStyle = '#2b2018'; g.fillRect(64, 0, 64, 64); g.fillStyle = '#ffb45a'; g.fillRect(69, 5, 54, 54); g.fillStyle = '#ffd68c'; g.fillRect(76, 26, 40, 26); g.fillStyle = '#2b2018'; g.fillRect(94, 0, 4, 64); g.fillRect(64, 28, 64, 4);   // finestra
    g.fillStyle = '#1b140e'; g.fillRect(128, 0, 64, 64); for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { const x = 133 + i * 11 + (j % 2) * 5, y = 6 + j * 11, q = 4.5 + r() * 1.4; g.fillStyle = ['#a5814f', '#8f6d42', '#b8935d'][(r() * 3) | 0]; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); g.fillStyle = '#6d5030'; g.fillRect(x - 1, y - 1, 2, 2); }   // catasta
  });
  const mPorte = lamb({ map: tPaesano, color: 0xc4beb4 }), mLuci = ps1(new THREE.MeshBasicMaterial({ map: tPaesano, color: 0x9a8264 }));
  const porte = [], luci = [], camini = [], legna = [], tAlone = tela(32, 32, g => { const q = g.createRadialGradient(16, 16, 1, 16, 16, 16); q.addColorStop(0, 'rgba(255,255,255,.8)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 32, 32); }, true);
  const alone = (x, y, z, colore, s, o) => { const a = new THREE.Sprite(new THREE.SpriteMaterial({ map: tAlone, color: colore, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: o })); a.scale.setScalar(s); a.position.set(x, y, z); scena.add(a); };
  const nelPoligono = (pts, x, z) => { let d = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) if ((pts[i][1] > z) !== (pts[j][1] > z) && x < (pts[j][0] - pts[i][0]) * (z - pts[i][1]) / (pts[j][1] - pts[i][1]) + pts[i][0]) d = !d; return d; };
  const rc = rand(1902);
  CASE.forEach((c, nc) => {
    const lati = [], cx = c.pts.reduce((a, p) => a + p[0], 0) / c.pts.length, cz = c.pts.reduce((a, p) => a + p[1], 0) / c.pts.length;
    c.pts.forEach(([ax, az], i) => {
      const [bx, bz] = c.pts[(i + 1) % c.pts.length], l = Math.hypot(bx - ax, bz - az); if (l < 2.4) return;
      let nx = -(bz - az) / l, nz = (bx - ax) / l; const mx = (ax + bx) / 2, mz = (az + bz) / 2; if (nelPoligono(c.pts, mx + nx * 0.2, mz + nz * 0.2)) { nx = -nx; nz = -nz; }
      if (CASE.some(o => o !== c && nelPoligono(o.pts, mx + nx * 0.8, mz + nz * 0.8))) return;   // muro contro muro
      let via = 9; for (let d = 0.5; d < 9; d += 0.5) if (suSentiero(mx + nx * d, mz + nz * d)) { via = d; break; }
      lati.push({ mx, mz, nx, nz, l, via, tx: (bx - ax) / l, tz: (bz - az) / l });
    });
    lati.sort((a, b) => a.via - b.via || b.l - a.l);
    const su = (L, k, alto, w, h, lista, quale, sporge = 0.04) => {
      const x = L.mx + L.tx * k, z = L.mz + L.tz * k; if (polaroid(x, z, 2.2)) return false;
      lista.push(riquadro(new THREE.PlaneGeometry(w, h), quale / 3, 0, (quale + 1) / 3, 1).rotateY(Math.atan2(L.nx, L.nz)).translate(x + L.nx * sporge, alto + h / 2, z + L.nz * sporge)); return [x, z];
    };
    const a = rc(), b = rc(), d = rc(), p = lati[0];
    if (p) {
      const k = (a - 0.5) * (p.l - 1.8), y = quota(p.mx + p.tx * k + p.nx * 0.4, p.mz + p.tz * k + p.nz * 0.4);
      if (su(p, k, y - 0.05, 1.05, 2.1, porte, 0)) camini.push(scatola(1.3, 0.16, 0.5).rotateY(Math.atan2(p.nx, p.nz)).translate(p.mx + p.tx * k + p.nx * 0.24, y + 0.02, p.mz + p.tz * k + p.nz * 0.24));   // lo scalino
      // una casa su nove ha la luce accesa: qualcuno in paese è sveglio
      if (nc % 9 === 4) { const f = lati[1] || p, q = su(f, f === p ? (k > 0 ? -1 : 1) * p.l * 0.3 : 0, quota(f.mx + f.nx * 0.5, f.mz + f.nz * 0.5) + 1.7, 0.75, 0.95, luci, 1, 0.05); if (q) alone(q[0] + f.nx * 0.25, quota(q[0] + f.nx * 0.5, q[1] + f.nz * 0.5) + 2.15, q[1] + f.nz * 0.25, 0xff9a40, 2.6, 0.16); }
    }
    if (b < 0.7 && c.pts.length < 9) { const q = c.pts[0], x = cx + (q[0] - cx) * 0.45, z = cz + (q[1] - cz) * 0.45; if (nelPoligono(c.pts, x, z)) { camini.push(scatola(0.55, 1.3, 0.55, x, c.alto + 0.45, z), scatola(0.75, 0.1, 0.75, x, c.alto + 1.12, z)); } }
    const w = lati.find(L => L !== p && L.l > 3 && L.via > 3);
    if (w && d < 0.45) {   // la catasta: solo dove davanti resta largo
      const x = w.mx + w.nx * 0.3, z = w.mz + w.nz * 0.3; if (!polaroid(x, z, 3) && !suStrada(x, z) && !CASE.some(o => o !== c && nelPoligono(o.pts, w.mx + w.nx * 2.6, w.mz + w.nz * 2.6))) {
        const g = riquadro(scatola(1.9, 1.1, 0.5), 2 / 3, 0, 1, 1); g.rotateY(Math.atan2(w.nx, w.nz)); g.translate(x, quota(x, z) + 0.45, z); legna.push(g);
        for (const s of [-0.65, 0, 0.65]) aggiungiTronco({ x: x + w.tx * s, z: z + w.tz * s, r: 0.32, mesh: null, basso: true });
      }
    }
  });
  if (porte.length) fermo(unisci([...porte, ...legna]), mPorte);
  if (luci.length) fermo(unisci(luci), mLuci);
  if (camini.length) fermo(unisci(camini), lamb({ map: TEX.roccia, color: 0x8f8b84 }));

  /* ── le edicole lungo la strada, col lumino acceso ── */
  const corpi = [], buie = [], rosse = [];
  for (const { x, z, verso } of EDICOLE) {
    const mat = new THREE.Matrix4().makeRotationY(Math.atan2(verso[0] - x, verso[1] - z)).setPosition(x, quota(x, z) - 0.1, z), qui = (l, g) => l.push(g.applyMatrix4(mat));
    qui(corpi, scatola(0.8, 1.1, 0.55, 0, 0.55, 0)); qui(corpi, scatola(0.14, 0.62, 0.55, -0.33, 1.41, 0)); qui(corpi, scatola(0.14, 0.62, 0.55, 0.33, 1.41, 0)); qui(corpi, scatola(0.6, 0.62, 0.1, 0, 1.41, -0.22));
    qui(corpi, new THREE.CylinderGeometry(0.08, 0.66, 0.36, 4).rotateY(Math.PI / 4).scale(1, 1, 0.75).translate(0, 1.9, 0));
    qui(buie, scatola(0.05, 0.34, 0.05, 0, 2.22, 0)); qui(buie, scatola(0.22, 0.05, 0.05, 0, 2.28, 0));
    qui(buie, new THREE.CylinderGeometry(0.03, 0.1, 0.36, 6).translate(0, 1.3, -0.08)); qui(buie, new THREE.IcosahedronGeometry(0.055, 0).toNonIndexed().translate(0, 1.52, -0.08));   // la statuina
    qui(rosse, new THREE.CylinderGeometry(0.035, 0.03, 0.1, 6).translate(0.15, 1.16, 0.1));
    v.set(0.15, 1.2, 0.14).applyMatrix4(mat); alone(v.x, v.y, v.z, 0xff3a18, 0.8, 0.35);
    aggiungiTronco({ x, z, r: 0.42, mesh: null, basso: true });
  }
  fermo(unisci(corpi), pietra); fermo(unisci(buie.map(g => g.index ? g.toNonIndexed() : g)), lamb({ color: 0x4a4642 })); fermo(unisci(rosse), ps1(new THREE.MeshBasicMaterial({ color: 0xb02a14 })));

  /* ── nel bosco: ceppi, tronchi caduti col muschio, funghi ── */
  const ceppi = [], caduti = [], muschi = [], funghi = [], rb = rand(88);
  const M = LIMITE - 6, nelBosco = (x, z, m) => dens(x, z) > 0.4 && !suSentiero(x, z) && !suStrada(x, z) && distFosso(x, z) > 5 && pendenza(x, z) < 0.4 && !vicinoCasa(x, z) && !inCasa(x, z, 2) && libero(x, z, m) && !urta(x, z, 0.5) && !roba(x, z, 4) && !alPonte(x, z, 4);
  const fungaia = (x, z, r, n) => { for (let i = 0; i < n; i++) { const a = rb() * 6.28, d = r + rb() * 0.25, fx = x + Math.sin(a) * d, fz = z + Math.cos(a) * d, s = 0.5 + rb() * 0.8; funghi.push([fx, quota(fx, fz) - 0.02, fz, s, s, a, (rb() - 0.5) * 0.3]); } };
  for (let k = 0; k < 420; k++) {
    const x = (rb() * 2 - 1) * M, z = (rb() * 2 - 1) * M, a = rb() * 3.14, q = rb(), s = rb();
    if (!nelBosco(x, z, 1)) continue;
    if (q < 0.5) { const r = 0.24 + s * 0.16; ceppi.push([x, quota(x, z) - 0.15, z, r, 0.4 + s * 0.35, a * 2]); aggiungiTronco({ x, z, r: r * 0.95, mesh: null, basso: true }); if (s > 0.4) fungaia(x, z, r + 0.08, 4); continue; }
    const L = 1.9, tx = Math.sin(a), tz = Math.cos(a), y0 = quota(x - tx * L, z - tz * L), y1 = quota(x + tx * L, z + tz * L), ym = quota(x, z);
    if ([-2.4, -1.2, 1.2, 2.4].some(o => suStrada(x + tx * o, z + tz * o) || urta(x + tx * o, z + tz * o, 0.35)) || Math.abs((y0 + y1) / 2 - ym) > 0.25) continue;
    const r = 0.2 + s * 0.1, y = Math.max(ym, (y0 + y1) / 2) + r * 0.6, su = -Math.atan2(y1 - y0, 2 * L);
    caduti.push([x, y, z, r / 0.25, 1, a, su]); muschi.push([x, y + r * 0.98, z, 1, 1, a, su]);
    for (const o of [-1.7, -1.15, -0.6, 0, 0.6, 1.15, 1.7]) aggiungiTronco({ x: x + tx * o, z: z + tz * o, r: r + 0.06, mesh: null, basso: true });
    if (s > 0.5) fungaia(x + tz * (r + 0.1), z - tx * (r + 0.1), 0.1, 5);
  }
  const tronco = new THREE.CylinderGeometry(0.2, 0.25, 3.9, 7).rotateX(Math.PI / 2);
  copie(new THREE.CylinderGeometry(0.88, 1.15, 1, 7).translate(0, 0.5, 0), legno, ceppi); copie(tronco, legno, caduti.map(t => { t[3] = Math.min(1.2, t[3]); return t; }));
  copie(riquadro(new THREE.PlaneGeometry(0.42, 2.6).rotateX(-Math.PI / 2), 0.75, 0, 1, 1), mVerde, muschi);
  const colora = (g, c) => { const n = g.attributes.position.count, k = new THREE.Color(c), l = new Float32Array(n * 3); for (let i = 0; i < n; i++) l.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(l, 3)); return g; };
  copie(unisci([colora(new THREE.CylinderGeometry(0.02, 0.03, 0.12, 5).translate(0, 0.06, 0), 0xcfc4a8), colora(new THREE.ConeGeometry(0.08, 0.07, 6).translate(0, 0.14, 0), 0x8a4a28)]), lamb({ vertexColors: true }), funghi);
  return { pali, segni, caduti, ceppi, porte: porte.length, luci: luci.map(g => { g.computeBoundingSphere(); return g.boundingSphere.center.toArray(); }), legna: legna.map(g => { g.computeBoundingSphere(); return g.boundingSphere.center.toArray(); }) };   // per le prove (__crevil.ARREDO)
}
