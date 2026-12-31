/* ════════════════════════════════════════════════════════════════
   GOGOME 3D: i gogome di avatar.js come giocattoli di vinile (three.js). Modulo ES, da caricare con import() solo dove servono.
   Catalogo, id, prezzi e colori restano in avatar.js. Qui: la forma.
     foto(av, { vista, lato })  → Promise<canvas>: una foto ferma. vista: 'intero' | 'busto' | 'faccia' | 'corpo' | 'collo' | 'mano' | 'compagnia'. In coda, una per fotogramma
     palco(dove)                → { metti(av), vista(v), via() }: il personaggio dal vivo dentro l'elemento, si gira col dito o con le frecce
     pronto                     → Promise: il carattere dei numeri di maglia è arrivato
     FATTE                      → le categorie già in 3D
   Un WebGL solo per tutta la pagina: disegna fuori dallo schermo e si copia su canvas normali. Mai pointer lock.
════════════════════════════════════════════════════════════════ */
import { T, sm, mix, mescola, memo, mat, metti, uovo, plastilina, P, smax, tela, testa, pelleTesta, pulizia } from './gogome3d-attrezzi.js?v=1';
import { capelli, rasato, SOPR, OCCHI, NASO, BOCCA, BARBA } from './gogome3d-faccia.js?v=1';
import { montaCorpo } from './gogome3d-corpo.js?v=1';
import { SEGNI, TESTA, COPRE, OCCHIALI, SPALLA, EFFETTO, prepara } from './gogome3d-cose.js?v=1';

// le scritte sulle maglie: da aspettare prima di disegnare
export const pronto = document.fonts ? document.fonts.load('400 40px Anton', '10').catch(() => {}) : Promise.resolve();
export const FATTE = ['viso', 'corpo', 'capelli', 'sopr', 'occhi', 'naso', 'bocca', 'barba', 'vestito', 'segni', 'collo', 'testa', 'occhiali', 'mano', 'spalla', 'effetto'];
const PI = Math.PI, id = s => (s || '').split('.')[1];

/* ── lo studio: luci morbide da fotografia di giocattoli ── */
let R, tela0, scena, cam, sole;
function studio() {
  if (R) return R;
  tela0 = document.createElement('canvas');
  R = new T.WebGLRenderer({ canvas: tela0, antialias: true, alpha: true });
  R.setSize(640, 800, false); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = .86; R.setClearAlpha(0);
  scena = new T.Scene();
  const e = new T.Scene(), luce = (x, y, z, w, h, c, f) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(f), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
  e.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.MeshBasicMaterial({ color: '#a8a2a8', side: 1 })));
  luce(-7, 7, 6, 7, 6, '#fff3e2', 7); luce(8, 3, 4, 3, 8, '#dfe9ff', 3); luce(0, 11, -2, 10, 5, '#ffffff', 3); luce(0, -9, 0, 16, 16, '#ffd9c0', 2); luce(6, 5, -9, 6, 6, '#cfe0ff', 5);
  scena.environment = new T.PMREMGenerator(R).fromScene(e, .03).texture; scena.environmentIntensity = .7;
  sole = new T.DirectionalLight('#fff0dc', 2.05); sole.position.set(-3.4, 6, 5.6); sole.castShadow = true; sole.shadow.mapSize.set(2048, 2048); Object.assign(sole.shadow.camera, { left: -3.7, right: 3.7, top: 3.7, bottom: -3.7, near: 1, far: 18 }); sole.shadow.radius = 5; sole.shadow.bias = -.0008; sole.shadow.normalBias = .025; scena.add(sole);
  const dietro = new T.DirectionalLight('#bcd2ff', 1.05); dietro.position.set(4, 3, -4.5); scena.add(dietro);
  // a terra: l'ombra vera e quella morbida sotto i piedi
  const terra = new T.Mesh(new T.PlaneGeometry(14, 14), new T.ShadowMaterial({ opacity: .2, color: '#2a0c18' })); terra.rotation.x = -PI / 2; terra.position.y = -2.65; terra.receiveShadow = true; scena.add(terra);
  const macchia = new T.Mesh(new T.PlaneGeometry(3.2, 2.3), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, map: tela(256, 256, x => { const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(42,12,24,.55)'); g.addColorStop(.45, 'rgba(42,12,24,.25)'); g.addColorStop(1, 'rgba(42,12,24,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }) })); macchia.rotation.x = -PI / 2; macchia.position.set(0, -2.645, .05); scena.add(macchia);
  cam = new T.PerspectiveCamera(20, 1, .5, 60);
  return R;
}

/* ── la pelle della testa: guance, barba di tre giorni, capelli rasati ── */
function pittura(av, H, q0) {
  const ra = rasato(id(av.capelli)), om = id(av.barba) === 'ombra', c = tela(1024, 512, x => {
    const p = (az, al) => [512 + az / PI * 512, 256 - al / PI * 512], alone = (az, al, r, col, a) => { const [u, v] = p(az, al), g = x.createRadialGradient(u, v, 0, u, v, r); g.addColorStop(0, col + Math.round(a * 255).toString(16).padStart(2, '0')); g.addColorStop(1, col + '00'); x.fillStyle = g; x.fillRect(u - r, v - r, 2 * r, 2 * r); };
    x.fillStyle = av.pelle; x.fillRect(0, 0, 1024, 512);
    const ro = mescola(av.pelle, '#e2402c', .62); [-1, 1].forEach(s => { alone(s * .66, -.27, 44, ro, .62); alone(s * 1.55, -.1, 60, ro, .3); }); alone(0, -.14, 40, ro, .3);
    if (ra || om) { const n = x.getImageData(0, 0, 1024, 512), d = n.data, k = new T.Color(mescola(av.colcap, av.pelle, .12)).getHex(T.SRGBColorSpace), K = [k >> 16, k >> 8 & 255, k & 255];
      for (let j = 0; j < 512; j++) for (let i = 0; i < 1024; i++) { const az = (i - 512) / 512 * PI, al = (256 - j) / 512 * PI, f = Math.abs(az); let q = 0;
        if (ra) { const l = f < 1.7 ? mix(.5, .2, sm(.95, 1.35, f)) : mix(.2, -.5, sm(1.75, 2.15, f)); q = ra * sm(l - .02, l + .05, al); }
        if (om) { const l = f < .5 ? -.24 : mix(-.24, .1, sm(.5, 1.25, f)); q = Math.max(q, .42 * sm(l + .05, l - .12, al) * sm(1.6, 1.4, f) * sm(.7, 1.15, Math.hypot(az / .27, (al - H.bocca) / .1))); }
        if (q) { q *= .86 + .28 * (Math.sin(i * 127.1 + j * 311.7) * 43758.5 % 1 + 1) / 2; const o = (j * 1024 + i) * 4; for (let z = 0; z < 3; z++) d[o + z] = mix(d[o + z], K[z], Math.min(1, q)); } }
      x.putImageData(n, 0, 0); }
  });
  // il segno: disegnato sopra al doppio della grandezza, in angoli
  const se = SEGNI[id(av.segni)]; if (!se) { c.wrapS = T.RepeatWrapping; return c; }
  const d = tela(2048, 1024, x => { x.drawImage(c.image, 0, 0, 2048, 1024); x.setTransform(1024 / PI, 0, 0, -1024 / PI, 1024, 512); se(x, q0); });
  c.dispose(); d.wrapS = T.RepeatWrapping; return d;
}
const orecchio = () => memo('orecchio', () => plastilina([P.uovo([0, 0, 0], [.13, .22, .19])], { h: .025, da: [-.25, -.35, -.35], a: [.35, .35, .35], dopo: (x, y, z, d) => smax(d, -(Math.hypot((x - .13) / .09, (y - .02) / .13, (z - .03) / .1) - 1) * .09, .05) }));

export function monta(av) {
  const G = new T.Group(), H = testa(id(av.viso)), { su, mani, vita, regge } = montaCorpo(av, G);
  const Te = new T.Group(); Te.position.y = .53 + (H.h - 1) * .93; su.add(Te);
  const q = { H, G: Te, pelle: av.pelle, col: av.colcap, vest: av.colvest }, cap = id(av.testa), copre = COPRE.has(cap) ? (cap === 'casco' ? -.8 : cap === 'maneki' ? 0 : .42) : undefined;
  if (cap === 'maneki') { TESTA.maneki(q); return fine(); }
  const m = mat('#ffffff', 'pelle', { map: pittura(av, H, q) }); m.userData.mia = 1; metti(pelleTesta(H), m, null, Te);
  const co = mat(av.pelle, 'pelle'); [-1, 1].forEach(s => { const p = H.punto(s * 1.62, -.08, -.03), o = metti(orecchio(), co, p.toArray(), Te); o.scale.x = s; o.rotation.y = s * -.32; });
  const fa = (T2, k, col) => { const f = T2[id(av[k])]; return f ? f({ ...q, col }) : null; };
  G.updateMatrixWorld(true); if (av.capelli) capelli(id(av.capelli), q, copre);
  G.updateMatrixWorld(true); q.alto = new T.Box3().setFromObject(Te).max.y - Te.getWorldPosition(new T.Vector3()).y;
  const occhi = fa(OCCHI, 'occhi', av.colocc) || []; fa(SOPR, 'sopr', av.colcap); fa(NASO, 'naso', av.colcap); fa(BOCCA, 'bocca', av.colcap); fa(BARBA, 'barba', av.colcap); fa(OCCHIALI, 'occhiali'); const ct = fa(TESTA, 'testa'); if (ct) vita.push(ct);
  return fine(occhi);

  function fine(occhi = []) {
    G.updateMatrixWorld(true); const alto = new T.Box3().setFromObject(su).max.y, sp = SPALLA[id(av.spalla)], ef = EFFETTO[id(av.effetto)], P0 = new T.Group();
    P0.position.y = -2.65; G.add(P0);
    // gli altri gogome piccoli: mini(pezzi, x, z, quanto, girato)
    const f = sp && sp(P0, (a, x, z, s, ry) => { const o = monta({ pelle: '#f3c6a0', colcap: '#3a2a22', colocc: '#3d2b20', colvest: '#4a90c0', viso: 'viso.tondo', corpo: 'corpo.medio', occhi: 'occhi.puntini', naso: 'naso.punto', bocca: 'bocca.sorriso', sopr: 'sopr.dritte', vestito: 'vestito.maglietta', ...a }); o.scale.setScalar(s); o.position.set(x, 2.65 * s, z); o.rotation.y = ry; P0.add(o); });
    if (f) vita.push(f);
    const E = new T.Group(); E.position.y = Te.position.y + su.position.y; G.add(E); const e = ef && ef(E); if (e) vita.push(e);
    G.userData = { testa: Te, su, mani, occhi, vita, regge, base: su.position.y, alto: Math.max(alto, id(av.spalla) === 'papi' ? 2.0 : 0), alta: ALTE.has(id(av.mano)) };
    if (ef) G.userData.alto = Math.max(G.userData.alto, Math.min(3, new T.Box3().setFromObject(E).max.y));
    return G;
  }
}
function smonta(G) { G.removeFromParent(); G.traverse(o => { if (!o.isMesh) return; if (o.userData.mia) o.geometry.dispose(); const m = o.material; if (m.userData.mia) { if (m.map && !m.bumpMap) m.map.dispose(); m.dispose(); } }); }

/* ── inquadrature: [centro y, altezza inquadrata] ── */
const VISTE = { intero: [-.27, 6], busto: [.3, 3.9], faccia: [.6, 3.05], corpo: [-1.25, 3.3], collo: [-.35, 2.3], mano: [-.1, 2.9, 1.05], compagnia: [-.55, 5.4] };
// il busto si alza per far entrare i cappelli alti
const ALTE = new Set(['ombrello', 'palloncino', 'giallorossa', 'bianconera', 'chitarra', 'martello', 'neon', 'spada']), taglio = (n, G) => n === 'mano' && G.userData.alta ? [.45, 3.8, .85] : n === 'busto' && G.userData.alto > 2.2 ? [(G.userData.alto - 1.45) / 2, G.userData.alto + 1.85] : VISTE[n];
// chi è molto alto (o ha i capelli altissimi) si guarda da un po' più lontano
const intera = G => { const a = Math.max(6, (G.userData.alto + 2.75) * 1.14); return [-2.95 + a * .4467 + (a - 6) * .04, a]; };
function inquadra(cy, alto, asp, cx = 0) { const f = Math.max(alto, alto * .82 / asp); cam.aspect = asp; cam.updateProjectionMatrix(); const d = f / 2 / Math.tan(cam.fov * PI / 360); cam.position.set(cx, cy + d * .045, d); cam.lookAt(cx, cy, 0); }
function scatta(ctx, w, h) {
  if (tela0.width < w || tela0.height < h) R.setSize(Math.max(tela0.width, w), Math.max(tela0.height, h), false);
  R.setViewport(0, 0, w, h); R.setScissor(0, 0, w, h); R.setScissorTest(true); R.render(scena, cam);
  ctx.clearRect(0, 0, w, h); ctx.drawImage(tela0, 0, tela0.height - h, w, h, 0, 0, w, h);
}

/* ── foto ── */
const coda = [], album = new Map(); let gira = 0;
export function foto(av, { vista = 'intero', lato = 240, serve, yaw } = {}) {
  const k = JSON.stringify([av, vista, lato, yaw]), att = prepara(av); if (att) return att.then(() => foto(av, { vista, lato, serve, yaw }));
  if (album.has(k)) return Promise.resolve(album.get(k));
  return new Promise(ok => { coda.push({ av, vista, lato, k, ok, serve, yaw }); if (!gira) gira = requestAnimationFrame(sviluppa); });
}
function sviluppa() {
  const t0 = performance.now();
  while (coda.length && performance.now() - t0 < 14) {
    const c = coda.shift(); if (c.serve && !c.serve()) { c.ok(null); continue; }
    studio(); const vivi = scena.children.filter(o => o.userData.gogome); vivi.forEach(o => o.visible = false);
    const G = monta(c.av), v = c.vista === 'intero' ? intera(G) : taglio(c.vista, G), x = document.createElement('canvas'); x.width = x.height = c.lato; G.rotation.y = c.yaw ?? (c.vista === 'mano' ? -.1 : -.38); scena.add(G);
    inquadra(v[0] + (c.vista === 'intero' ? 0 : G.userData.base * .9), v[1], 1, v[2]); scatta(x.getContext('2d'), c.lato, c.lato); smonta(G); vivi.forEach(o => o.visible = true);
    album.set(c.k, x); if (album.size > 260) album.delete(album.keys().next().value); c.ok(x);
  }
  gira = coda.length ? requestAnimationFrame(sviluppa) : 0; if (!gira) pulizia();
}

/* ── palco ── */
export function palco(dove) {
  studio();
  const x = document.createElement('canvas'), ctx = x.getContext('2d'), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  x.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab'; x.tabIndex = 0; x.setAttribute('role', 'img'); dove.append(x);
  let G = null, giro = -.32, vel = 0, presa = null, v = VISTE.intero.slice(), nome = 'intero', prima = 1, meta = v, molla = 1, ultimo = 0, vivo = true, vede = true, sveglio = 1, batti = 2, su = 0, ora;
  const ro = new ResizeObserver(() => { const r = dove.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); x.width = Math.max(2, Math.round(r.width * d)); x.height = Math.max(2, Math.round(r.height * d)); sveglio = 1; }); ro.observe(dove);
  const io = new IntersectionObserver(l => { vede = l[0].isIntersecting; sveglio = 1; }); io.observe(dove);
  x.addEventListener('pointerdown', e => { presa = { x: e.clientX, t: performance.now() }; vel = 0; x.setPointerCapture(e.pointerId); x.style.cursor = 'grabbing'; });
  x.addEventListener('pointermove', e => { if (!presa) return; const d = (e.clientX - presa.x) / Math.max(160, dove.clientWidth) * PI * 1.5; giro += d; vel = mix(vel, d * 60, .5); presa.x = e.clientX; presa.t = performance.now(); sveglio = 1; });
  const lascia = () => { if (presa && performance.now() - presa.t > 90) vel = 0; presa = null; x.style.cursor = 'grab'; }; x.addEventListener('pointerup', lascia); x.addEventListener('pointercancel', lascia);
  x.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { vel += d * 3.2; e.preventDefault(); } });
  function passo(t) {
    if (!vivo) return; requestAnimationFrame(passo);
    if (G) meta = nome === 'intero' ? intera(G) : taglio(nome, G);
    const fermo = !presa && Math.abs(vel) < .02 && molla > .999 && Math.abs(v[1] - meta[1]) < .004; if (!G || !vede || document.hidden || fermo && !sveglio && (quieto || t - ultimo < 32)) return;
    const dt = Math.min(.05, (t - ultimo) / 1000 || .016); ultimo = t; sveglio = 0;
    if (!presa) { giro += vel * dt; vel *= Math.exp(-dt * 2.6); }
    const k = quieto || prima ? 1 : 1 - Math.exp(-dt * 7); prima = 0; su = mix(su, nome === 'intero' ? 0 : G.userData.base * .9, k); v = [mix(v[0], meta[0], k), mix(v[1], meta[1], k)];
    molla = Math.min(1, molla + dt / .5); const b = quieto ? 0 : Math.sin(molla * PI * 3) * Math.exp(-molla * 4.5) * (1 - molla) * .16, s = t / 1000, u = G.userData;
    G.rotation.y = giro; G.scale.set(1 - b * .6, 1 + b, 1 - b * .6); G.position.y = 2.65 * b;
    if (!quieto) {
      u.su.position.y = u.base + Math.sin(s * 1.9) * .012; u.testa.rotation.z = Math.sin(s * .8) * .022; u.testa.rotation.x = Math.sin(s * 1.9 + .6) * .012; u.vita.forEach(f => f(s)); u.mani.forEach((m, i) => { if (i && u.regge) return; m.rotation.z = (i ? 1 : -1) * (Math.sin(s * 1.9 + .3) * .03 + .01); });
      if (s > batti + .16) batti = s + 1.6 + Math.random() * 3; const c = s > batti ? Math.abs((s - batti) / .16 * 2 - 1) : 1; u.occhi.forEach(o => { o.scale.y = Math.max(.08, c); });
    }
    inquadra(v[0] + su, v[1], x.width / x.height); coda.length || (G.visible = true); scatta(ctx, x.width, x.height);
  }
  requestAnimationFrame(passo);
  return {
    metti(av) { ora = av; const att = prepara(av); if (att) { att.then(() => ora === av && vivo && this.metti(av)); return; } const n = monta(av); if (G) smonta(G); molla = G ? 0 : 1; G = n; G.userData.gogome = 1; scena.add(G); sveglio = 1; if (!coda.length) pulizia(); },
    vista(n) { nome = VISTE[n] ? n : 'intero'; sveglio = 1; }, gira(a) { giro = a; vel = 0; sveglio = 1; }, slancio(a) { if (!quieto) vel += a; },
    via() { vivo = false; ro.disconnect(); io.disconnect(); if (G) smonta(G); x.remove(); }
  };
}
