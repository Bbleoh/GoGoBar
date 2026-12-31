/*
 * La testa di Crivo: ricostruita dai suoi video con uno splat gaussiano e mossa come un pupazzo. La usa risorse/js/crivo.js.
 *   const t = await crea(canvas, urlBase, versione);
 *   t.modo(true|false)   fuori tutta la testa / solo la cima
 *   t.bocca(0..1)        apertura della mascella
 *   t.guarda(x, y)       dove guardare, da -1 a 1 (x destra, y su), rispetto alla testa
 *   t.parla(true|false)  mentre parla la testa va a scatti
 *   t.smorfia(nome)      cupo, ghigno, sgranato, perplesso, disgusto, beato, furbo, minaccia, sorpreso; senza nome una a caso
 *   t.finitura(nome)     adesivo (di partenza) o foto
 *   t.colpo()            un sobbalzo
 *   t.fumo(0..5, giu)    quante canne ha in corpo: palpebre, occhi rossi, ciondolio; giu = crollato, dorme a testa bassa
 *   t.canna(q, tira)     la canna fra le labbra: quanto ne resta (0 niente, 1 intera), e se ci sta tirando adesso; spenta quando è crollato
 *   t.punti()            { bocca, brace } nel riquadro, in pixel CSS: da lì esce il fumo
 *   t.dopo = fn          chiamata dopo ogni posa disegnata
 *   t.ferma() / t.riparti()
 * volto.bin: 31 byte a gaussiana (posizione, peso mascella, palpebra, scala, opacità, rotazione, colore, occhio, triangolo del viso che segue, quanta pelle prende dal video), dalla più importante.
 * muscoli.bin: le smorfie vere di Crivo, prese da un video: il movimento di 468 punti del viso, 20 quadri al secondo.
 * faccia.webp: la pelle, gli occhi e le rughe degli stessi fotogrammi, 10 al secondo, stesi tutti sulla stessa sagoma.
 */
import * as T from '../../giochi/resident-crevil/lib/three.module.min.js';

const PASSO = 1 / 20;                                      // la posa cambia 20 volte al secondo: movimento a scatti, da pupazzo

export async function crea(canvas, base, versione) {
  const url = n => new URL(n + (versione || ''), base).href;
  const immagine = new T.TextureLoader().loadAsync(url('faccia.webp'));
  const [buf, bufM] = await Promise.all(['volto.bin', 'muscoli.bin'].map(n => fetch(url(n)).then(r => { if (!r.ok) throw new Error(n + ' ' + r.status); return r.arrayBuffer(); })));
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scena = new T.Scene(), camera = new T.PerspectiveCamera(32.2, .667, 1, 60);
  camera.position.set(0, 3.5, 18.5); camera.lookAt(0, .14, 0);

  // ── lo splat: dati in texture, un quadrato per gaussiana, ordinate da dietro in avanti a ogni posa ──
  const lh = new Uint32Array(buf, 0, 1)[0], H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, lh))), N = H.n;
  const LT = 512, HT = Math.ceil(N / LT), tA = new Float32Array(LT * HT * 4), tB = new Float32Array(LT * HT * 4), tC = new Float32Array(LT * HT * 4), tD = new Uint8Array(LT * HT * 4), tE = new Float32Array(LT * HT * 4), tG = new Float32Array(LT * HT * 4), px = new Float32Array(N * 3);
  (function () {
    const d = new DataView(buf, 4 + lh), e = new T.Matrix4(), q = new T.Quaternion();
    for (let i = 0; i < N; i++) {
      const o = i * 31, j = i * 4, s = [0, 1, 2].map(k => Math.exp(H.sl + d.getUint8(o + 8 + k) / 255 * (H.sh - H.sl)) ** 2);
      for (let k = 0; k < 3; k++) tA[j + k] = px[i * 3 + k] = H.lo[k] + d.getUint16(o + k * 2, true) / 65535 * (H.hi[k] - H.lo[k]);
      tA[j + 3] = d.getUint8(o + 6) / 255;
      q.set(d.getInt8(o + 12), d.getInt8(o + 13), d.getInt8(o + 14), d.getInt8(o + 15)).normalize(); const m = e.makeRotationFromQuaternion(q).elements;
      const c = (a, b) => m[a] * m[b] * s[0] + m[4 + a] * m[4 + b] * s[1] + m[8 + a] * m[8 + b] * s[2];
      tB[j] = c(0, 0); tB[j + 1] = c(0, 1); tB[j + 2] = c(0, 2); tB[j + 3] = c(1, 1); tC[j] = c(1, 2); tC[j + 1] = c(2, 2);
      tC[j + 2] = d.getUint8(o + 7) / 255 * H.lid; tC[j + 3] = d.getUint8(o + 19) / 255;
      tD[j] = d.getUint8(o + 16); tD[j + 1] = d.getUint8(o + 17); tD[j + 2] = d.getUint8(o + 18); tD[j + 3] = d.getUint8(o + 11);
      tE[j] = d.getUint16(o + 20, true) + d.getUint8(o + 26) / 256; tE[j + 1] = d.getUint16(o + 22, true) + d.getUint8(o + 27) / 256; tE[j + 2] = d.getUint16(o + 24, true) + (d.getUint8(o + 29) > 127 ? .5 : 0); tE[j + 3] = d.getUint8(o + 28) / 255; tG[j + 2] = d.getUint8(o + 30) / 255;
      if (tC[j + 3] > .5) px[i * 3 + 2] -= .05;                 // l'occhio si disegna sempre prima delle palpebre
    }
  })();
  const tex = (a, tipo) => { const t = new T.DataTexture(a, LT, HT, T.RGBAFormat, tipo); t.needsUpdate = true; return t; };
  const geo = new T.InstancedBufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
  const ordine = new T.InstancedBufferAttribute(new Float32Array(N), 1); ordine.setUsage(T.DynamicDrawUsage); geo.setAttribute('chi', ordine); geo.instanceCount = N;
  // ── muscoli: 468 punti del viso, spostati a ogni posa ──
  const lm = new Uint32Array(bufM, 0, 1)[0], M = JSON.parse(new TextDecoder().decode(new Uint8Array(bufM, 4, lm))), NP = 468, KM = M.k;
  const crudi = new Int16Array(bufM, 4 + lm), baseM = crudi.subarray(0, KM * NP * 3), coefM = crudi.subarray(KM * NP * 3, KM * NP * 3 + M.n * KM), altroM = crudi.subarray(KM * NP * 3 + M.n * KM);
  // dove cade ogni gaussiana sulla sagoma stesa del viso
  const V = M.faccia; for (let i = 0; i < N; i++) { const j = i * 4, a = Math.floor(tE[j]), b = Math.floor(tE[j + 1]), c = Math.floor(tE[j + 2]), p = tE[j] - a, q = tE[j + 1] - b, s = 1 - p - q; for (let k = 0; k < 2; k++) tG[j + k] = V.uv[a * 2 + k] * p + V.uv[b * 2 + k] * q + V.uv[c * 2 + k] * s; }
  const faccia = await immagine; faccia.flipY = false; faccia.generateMipmaps = false; faccia.minFilter = faccia.magFilter = T.LinearFilter; faccia.colorSpace = T.NoColorSpace;
  const tP = new Float32Array(NP * 4); for (let i = 0; i < NP; i++) { tP[i * 4] = V.p[i * 3]; tP[i * 4 + 1] = V.p[i * 3 + 1]; tP[i * 4 + 2] = V.p[i * 3 + 2]; }
  const tU = new Float32Array(NP * 4); for (let i = 0; i < NP; i++) { tU[i * 4] = V.uv[i * 2]; tU[i * 4 + 1] = V.uv[i * 2 + 1]; }
  const punti = a => { const t = new T.DataTexture(a, NP, 1, T.RGBAFormat, T.FloatType); t.needsUpdate = true; return t; };
  const uOra = { value: new T.Vector3() }, uPrima = { value: new T.Vector3() };    // quadro prima, quadro dopo+miscela, quanta
  const tM = new Float32Array(NP * 4), texM = new T.DataTexture(tM, NP, 1, T.RGBAFormat, T.FloatType);
  function tira(q, forza) {                                // quadro (anche a metà fra due) -> spostamento dei punti
    const a = Math.min(M.n - 1, Math.floor(q)), b = Math.min(M.n - 1, a + 1), u = q - a; tM.fill(0);
    if (forza > .002) for (let k = 0; k < KM; k++) {
      const c = (coefM[a * KM + k] * (1 - u) + coefM[b * KM + k] * u) / 32767 * M.sc[k] * M.sb / 32767 * forza;
      for (let i = 0, j = k * NP * 3; i < NP; i++, j += 3) { tM[i * 4] += c * baseM[j]; tM[i * 4 + 1] += c * baseM[j + 1]; tM[i * 4 + 2] += c * baseM[j + 2]; }
    }
    texM.needsUpdate = true; const x = i => (altroM[a * 4 + i] * (1 - u) + altroM[b * 4 + i] * u) / 32767 * forza; return [x(0) * .4, x(1), x(2), x(3)];
  }
  // ── pietra del collo: colore e grana calcolati nello spazio dell'oggetto ──
  const uApri = { value: 0 }, uCern = { value: new T.Vector3(...H.cerniera) };
  const matPietra = new T.MeshStandardMaterial({ vertexColors: true, roughness: .8 });
  matPietra.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 riposo; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = riposo;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vP;
        float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
        float ru(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
          return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
                     mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float gr = ru(vP*2.2)*.5 + ru(vP*6.)*.3 + ru(vP*17.)*.2;
        diffuseColor.rgb *= .80 + .38*gr; diffuseColor.rgb *= 1. - .34*smoothstep(.80,.95,ru(vP*46.));`);
  };
  const uAperta = { value: 0 }, uPalp = { value: 0 }, uRossi = { value: 0 }, uVista = { value: new T.Vector2(1, 1) }, uLab = { value: new T.Vector3((H.bocca.a[0] + H.bocca.b[0]) / 2, H.bocca.m[1], (H.bocca.b[0] - H.bocca.a[0]) / 2) };
  const matSplat = new T.ShaderMaterial({
    uniforms: { A: { value: tex(tA, T.FloatType) }, B: { value: tex(tB, T.FloatType) }, C: { value: tex(tC, T.FloatType) }, D: { value: tex(tD, T.UnsignedByteType) }, E: { value: tex(tE, T.FloatType) }, F: { value: texM }, G: { value: tex(tG, T.FloatType) }, V: { value: faccia }, P: { value: punti(tP) }, U: { value: punti(tU) }, uOra, uPrima, uAperta, uApri, uCern, uPalp, uVista, uLab },
    vertexShader: `precision highp sampler2D; uniform sampler2D A, B, C, D, E, F, G, P, U; uniform vec3 uOra, uPrima; varying vec3 vG;
     uniform float uAperta; uniform float uApri, uPalp; uniform vec3 uCern; uniform vec2 uVista; uniform vec3 uLab; attribute float chi; varying vec2 vQ; varying vec4 vC;
      void main() {
        int n = int(chi + .5); ivec2 k = ivec2(n % ${LT}, n / ${LT}); vec4 a = texelFetch(A, k, 0), b = texelFetch(B, k, 0), c = texelFetch(C, k, 0); vC = texelFetch(D, k, 0);
        mat3 S = mat3(b.x, b.y, b.z, b.y, b.w, c.x, b.z, c.x, c.y); vec3 p = a.xyz;
        vec4 mu = texelFetch(E, k, 0); vec3 q0 = vec3(fract(mu.x), fract(mu.y), 0.); q0.z = 1. - q0.x - q0.y;      // segue il suo triangolo del viso
        vec3 mos = mu.w * (texelFetch(F, ivec2(int(mu.x), 0), 0).xyz * q0.x + texelFetch(F, ivec2(int(mu.y), 0), 0).xyz * q0.y + texelFetch(F, ivec2(int(mu.z), 0), 0).xyz * q0.z); p += mos; S *= 1. + min(1.6, dot(mos, mos) * 55.);   // la pelle tirata si allarga per non bucarsi
        vec4 g4 = texelFetch(G, k, 0); vG = vec3(g4.xy, 0.);
        if (c.z > 0.) { float g = 1. + uPalp * .9; mat3 G = mat3(1.,0.,0., 0.,g,0., 0.,0.,1.); S = G * S * G; p.y -= c.z * uPalp; p.z += .03 * uPalp; }   // la palpebra scende e si stira
        if (fract(mu.z) > .25) vC.a *= 1. - uAperta;                // il filo scuro fra le labbra
        vC.a *= 1. - c.w * smoothstep(.55, .95, uPalp);
        vec2 lb = (p.xy - vec2(uLab.x, uLab.y + .05)) / vec2(uLab.z * .62, .17); if (p.z > .9) S *= 1. + .9 * max(uOra.y, uPrima.y) * exp(-dot(lb, lb) * .35); if (p.z > .9) p.y += (1. - a.w) * uApri * .22 * exp(-dot(lb, lb));   // il labbro sopra si alza appena
        float r = uApri * a.w, co = cos(r), si = sin(r); mat3 J = mat3(1.,0.,0., 0.,co,si, 0.,-si,co); p = J * (p - uCern) + uCern;
        mat3 W = mat3(modelViewMatrix) * J; S = W * S * transpose(W);
        vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v;
        vec2 f = vec2(projectionMatrix[0][0], projectionMatrix[1][1]) * uVista * .5; float z = -v.z;             // pixel per unità
        mat3x2 Q = mat3x2(f.x / z, 0., 0., f.y / z, f.x * v.x / (z*z), f.y * v.y / (z*z)); mat2 E = Q * S * transpose(Q);
        float xx = E[0][0] + .25, yy = E[1][1] + .25, xy = E[0][1], m = (xx + yy) * .5, l = length(vec2((xx - yy) * .5, xy)), l1 = m + l, l2 = max(m - l, .08);
        vec2 d = abs(xy) < 1e-6 ? (xx >= yy ? vec2(1.,0.) : vec2(0.,1.)) : normalize(vec2(xy, l1 - xx));
        vQ = position.xy * 2.6; vec2 o = (d * vQ.x * sqrt(l1) + vec2(-d.y, d.x) * vQ.y * sqrt(l2)); gl_Position.xy += o / uVista * 2. * gl_Position.w;
        if (g4.z > .01 && uOra.y + uPrima.y > .002) {                // come la sagoma stesa cade sullo schermo: così ogni pixel legge il suo punto di pelle
          vG.z = g4.z; int i0 = int(mu.x), i1 = int(mu.y), i2 = int(mu.z); mat3 L = mat3(modelViewMatrix) * J;
          vec3 a0 = texelFetch(P, ivec2(i0, 0), 0).xyz + texelFetch(F, ivec2(i0, 0), 0).xyz, a1 = texelFetch(P, ivec2(i1, 0), 0).xyz + texelFetch(F, ivec2(i1, 0), 0).xyz - a0, a2 = texelFetch(P, ivec2(i2, 0), 0).xyz + texelFetch(F, ivec2(i2, 0), 0).xyz - a0;
          vec2 u0 = texelFetch(U, ivec2(i0, 0), 0).xy, s1 = (L * a1).xy * f / z, s2 = (L * a2).xy * f / z; mat2 X = mat2(s1, s2), Y = mat2(texelFetch(U, ivec2(i1, 0), 0).xy - u0, texelFetch(U, ivec2(i2, 0), 0).xy - u0);
          float de = s1.x * s2.y - s1.y * s2.x; if (abs(de) > .12 * length(s1) * length(s2)) { mat2 M2 = Y * inverse(X); vec2 d2 = M2 * o; vG.xy += d2 * min(1., 9. / (length(d2) + .001)); }
        }
      }`,
    fragmentShader: `precision highp float; precision highp sampler2D; varying vec2 vQ; varying vec4 vC; varying vec3 vG; uniform sampler2D V; uniform vec3 uOra, uPrima;
      vec3 cella(float n, vec2 u) { float c = float(${V.col}); return textureLod(V, (vec2(mod(n, c), floor(n / c)) * vec2(${V.l}., ${V.a}.) + u + .5) / vec2(${V.l * V.col}., ${V.a * V.righe}.), 0.).rgb; }
      vec3 pelle(float q, vec2 u) { float n = floor(q); return mix(cella(n, u), cella(min(n + 1., ${V.n - 1}.), u), q - n); }
      void main() {
        float q = dot(vQ, vQ); if (q > 6.8) discard; float a = vC.a * exp(-.5 * q); vec3 c = vC.rgb;
        if (vG.z > .01) { vec3 fc = c; vec2 u = clamp(vG.xy, vec2(1.), vec2(${V.l - 2}., ${V.a - 2}.)); if (uPrima.y > .002) fc = mix(fc, pelle(uPrima.x, u), uPrima.y); if (uOra.y > .002) fc = mix(fc, pelle(uOra.x, u), uOra.y); c = mix(c, fc, vG.z); }   // la pelle del fotogramma, con le sue rughe e i suoi occhi
        gl_FragColor = vec4(c * a, a);
      }`,
    transparent: true, depthWrite: false, depthTest: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor, toneMapped: false
  });
  const testa = new T.Group(); scena.add(testa);           // origine = perno della mascella
  const pelle = new T.Mesh(geo, matSplat); pelle.frustumCulled = false; pelle.renderOrder = 5; testa.add(pelle);
  const conta = new Uint32Array(4097), cella = new Uint16Array(N), mv = new T.Matrix4();
  let prima = [9, 9, 9];
  function ordina() {                                      // ordinamento a secchielli sulla distanza dalla camera
    const e = mv.multiplyMatrices(camera.matrixWorldInverse, testa.matrixWorld).elements, a = e[2], b = e[6], c = e[10], o = ordine.array;
    if (Math.abs(a - prima[0]) + Math.abs(b - prima[1]) + Math.abs(c - prima[2]) < .012) return;   // girata troppo poco per cambiare l'ordine
    prima = [a, b, c]; conta.fill(0);
    for (let i = 0, j = 0; i < N; i++, j += 3) { const k = Math.max(0, Math.min(4095, ((px[j] * a + px[j + 1] * b + px[j + 2] * c) + 4.5) * 455)) | 0; cella[i] = k; conta[k + 1]++; }
    for (let k = 0; k < 4096; k++) conta[k + 1] += conta[k];
    for (let i = 0; i < N; i++) o[conta[cella[i]]++] = i;
    ordine.needsUpdate = true;
  }
  // sagoma invisibile che fa ombra sul collo
  const ombra = new T.Mesh(new T.SphereGeometry(1, 20, 14), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); ombra.scale.set(1.15, 1.6, 1.3); ombra.position.set(0, .3, .35); ombra.castShadow = true; testa.add(ombra);

  // ── dentro la bocca: gola, denti sopra (fermi) e sotto (con la mascella), lingua. Colori già pronti per lo schermo, come lo splat ──
  const mb = H.bocca, lb = mb.b[0] - mb.a[0], cb = new T.Vector3((mb.a[0] + mb.b[0]) / 2, (mb.a[1] + mb.b[1]) / 2, mb.m[2]);
  const crudo = (frag, altro) => new T.ShaderMaterial(Object.assign({ vertexShader: 'varying vec2 vUv; varying vec3 vN, vL; void main() { vUv = uv; vL = position; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vUv; varying vec3 vN, vL;\n' + frag }, altro));
  const gola = new T.Mesh(new T.SphereGeometry(1, 24, 16), crudo('void main() { gl_FragColor = vec4(mix(vec3(.035, .012, .01), vec3(.24, .085, .07), smoothstep(-.7, .75, vL.z)), 1.); }', { side: T.BackSide }));
  gola.scale.set(lb * .56, .62, .62); gola.position.set(cb.x, cb.y - .12, cb.z - .78); testa.add(gola);
  const perno = new T.Group(); perno.position.set(...H.cerniera); testa.add(perno);
  // denti modellati sui suoi: due incisivi grandi, i laterali più corti, i canini a punta
  const denti = [], matDente = tinta => crudo(`void main() {
      vec3 n = normalize(vN); float l = .42 + .58 * max(0., dot(n, normalize(vec3(-.15, .35, 1.)))), t = vL.y;          // t: -1 punta, 1 gengiva
      vec3 c = mix(vec3(.86, .82, .74), vec3(.80, .71, .57), smoothstep(-.3, .9, t)); c = mix(c, vec3(.74, .76, .77), .35 * smoothstep(-.55, -1., t)); c *= ${(tinta * .88).toFixed(3)} * l * (1. - .38 * smoothstep(-.2, 1., t));
      c += .20 * pow(max(0., dot(n, normalize(vec3(-.25, .30, 1.)))), 40.); gl_FragColor = vec4(c, 1.); }`);
  function dente(w, h, punta, tinta) {
    const g = new T.SphereGeometry(1, 18, 14), p = g.attributes.position, P = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const rr = Math.hypot(x, z) || 1, t = P(y, .62), giro = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 5)), .42);
      x = P(x / rr, .62) * giro; z = P(z / rr, .8) * giro;
      x *= 1 - .20 * Math.max(0, t) - punta * .55 * Math.max(0, -t - .1); z *= .55 + .45 * (t * .5 + .5);
      p.setXYZ(i, x, t, z);
    }
    g.computeVertexNormals(); const m = new T.Mesh(g, matDente(tinta)); m.scale.set(w / 2, h / 2, .055); return m;
  }
  const matGengiva = crudo('void main() { float l = .35 + .65 * max(0., dot(normalize(vN), normalize(vec3(-.1, .5, 1.)))); gl_FragColor = vec4(vec3(.56, .27, .26) * l, 1.); }');
  function arcata(dove, verso, taglio, RX, RZ, misure, ox) {    // verso 1: sopra (la punta guarda giù); taglio: altezza del bordo
    const g = new T.Group(); g.position.set(cb.x - ox.x, cb.y + taglio - ox.y, cb.z - .31 - RZ - ox.z); dove.add(g); denti.push(g);
    [-1, 1].forEach(s => { let a = 0; misure.forEach(([w, h, punta, su], i) => {
      const da = w / 2 / Math.hypot(RX * Math.cos(a), RZ * Math.sin(a)); a += da; const buio = (verso > 0 ? 1 : .68) * (1 - .10 * i - .02 * i * i) * (.97 + .03 * ((i * 7 + (s > 0 ? 3 : 0)) % 3));
      const d = dente(w * .985, h, punta, Math.max(.25, buio)); d.position.set(s * Math.sin(a) * RX, verso * (h / 2 + su), Math.cos(a) * RZ); d.rotation.set(verso > 0 ? -.06 : .10, s * Math.atan2(RZ * Math.sin(a), RX * Math.cos(a)), 0); if (verso < 0) { d.rotation.z = Math.PI; } g.add(d); a += da;
    }); });
    const giro = []; for (let i = -10; i <= 10; i++) { const a = i / 10 * 1.35; giro.push(new T.Vector3(Math.sin(a) * RX, 0, Math.cos(a) * RZ)); }
    const gg = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(giro), 40, .06, 10), matGengiva); gg.scale.y = 1.5; gg.position.set(0, verso * (misure[0][1] + .015), -.012); g.add(gg);
  }
  arcata(testa, 1, -.045, lb * .47, .44, [[.150, .195, 0, 0], [.112, .165, .08, .022], [.118, .180, .75, .006], [.105, .150, .45, .022], [.105, .135, .3, .032]], new T.Vector3());
  arcata(perno, -1, -.050, lb * .42, .39, [[.088, .150, 0, 0], [.096, .150, .05, .002], [.106, .160, .65, -.008], [.108, .140, .4, .008], [.115, .125, .3, .016]], perno.position);
  const lingua = new T.Mesh(new T.SphereGeometry(1, 24, 16), crudo('void main() { float l = clamp(vN.y * .55 + vN.z * .35 + .18, .08, 1.); gl_FragColor = vec4(vec3(.60, .27, .25) * l * (1. - .30 * exp(-vL.x * vL.x * 90.)) * smoothstep(-.9, .8, vL.z), 1.); }'));
  lingua.scale.set(lb * .30, .085, .34); lingua.position.set(cb.x - perno.position.x, cb.y - .20 - perno.position.y, cb.z - .74 - perno.position.z); perno.add(lingua);

  // ── collo: la pelle finisce in una molla unica, larga come il collo, che si stringe e diventa di pietra scendendo ──
  const GIRI = 19, PASSI = 36, LATI = 8, NA = GIRI * PASSI + 1, COLLO = { x: -.14, y: H.collo, z: -.40, rx: 1.0, rz: 1.34 };
  const mollaG = new T.BufferGeometry(), mP = new Float32Array(NA * LATI * 3), mN = new Float32Array(NA * LATI * 3);
  (function () {
    const riposo = new Float32Array(NA * LATI * 3), col = new Float32Array(NA * LATI * 3), idx = [], pelleC = new T.Color(0x97827a), osso = new T.Color(0xaaa198), c = new T.Color();
    for (let i = 0; i < NA; i++) for (let j = 0; j < LATI; j++) {
      const k = (i * LATI + j) * 3, f = i / PASSI, a = f * Math.PI * 2, b = j / LATI * Math.PI * 2;
      riposo.set([Math.cos(a) * (1 + .18 * Math.cos(b)), f * .5 + .18 * Math.sin(b), Math.sin(a) * (1 + .18 * Math.cos(b))], k);
      c.copy(pelleC).lerp(osso, T.MathUtils.smoothstep(f, .8, 7)); col.set([c.r, c.g, c.b], k);
      if (i < NA - 1) { const q = i * LATI + j, w = i * LATI + (j + 1) % LATI; idx.push(q, w, q + LATI, w, w + LATI, q + LATI); }
    }
    mollaG.setAttribute('position', new T.BufferAttribute(mP, 3).setUsage(T.DynamicDrawUsage)); mollaG.setAttribute('normal', new T.BufferAttribute(mN, 3).setUsage(T.DynamicDrawUsage));
    mollaG.setAttribute('riposo', new T.BufferAttribute(riposo, 3)); mollaG.setAttribute('color', new T.BufferAttribute(col, 3)); mollaG.setIndex(idx);
  })();
  matPietra.side = T.DoubleSide;
  const spira = new T.Mesh(mollaG, matPietra); spira.castShadow = spira.receiveShadow = true; spira.frustumCulled = false; scena.add(spira);
  const tappo = new T.Mesh(new T.CircleGeometry(1, 32), new T.MeshBasicMaterial({ color: 0x1a0f0b, side: T.DoubleSide })); tappo.rotation.x = Math.PI / 2; tappo.scale.set(COLLO.rx * .97, COLLO.rz * .97, 1); tappo.position.set(COLLO.x, COLLO.y + .05, COLLO.z); testa.add(tappo);
  const vX = new T.Vector3(), vZ = new T.Vector3(), vR = new T.Vector3(), vC = new T.Vector3(), tX = new T.Vector3();
  function tendi(c) {                                      // stende la molla lungo la curva c (t = 0 in basso, 1 sotto la testa)
    tX.set(1, 0, 0).transformDirection(testa.matrixWorld);
    for (let i = 0; i < NA; i++) {
      const f = i / PASSI, q = f * f / (f + 1) / GIRI, t = 1 - (.45 * q * q + .55 * q), s = T.MathUtils.smoothstep(f, 0, 4.5), a = f * Math.PI * 2 + 1.2;
      c.getPoint(t, vC); c.getTangent(t, tg); vX.set(1, 0, 0).lerp(tX, Math.max(0, 1 - q * 2)); vX.addScaledVector(tg, -vX.dot(tg)).normalize(); vZ.crossVectors(vX, tg);
      const rx = COLLO.rx + (.84 - COLLO.rx) * s, rz = COLLO.rz + (.80 - COLLO.rz) * s, r = .165 + .02 * s;
      vR.copy(vX).multiplyScalar(Math.cos(a) * rx).addScaledVector(vZ, Math.sin(a) * rz); vC.add(vR); vR.normalize();
      for (let j = 0; j < LATI; j++) {
        const b = j / LATI * Math.PI * 2, u = Math.cos(b), v = Math.sin(b), k = (i * LATI + j) * 3;
        const nx = vR.x * u + tg.x * v, ny = vR.y * u + tg.y * v, nz = vR.z * u + tg.z * v;
        mN[k] = nx; mN[k + 1] = ny; mN[k + 2] = nz; mP[k] = vC.x + nx * r; mP[k + 1] = vC.y + ny * r; mP[k + 2] = vC.z + nz * r;
      }
    }
    mollaG.attributes.position.needsUpdate = mollaG.attributes.normal.needsUpdate = true;
  }

  // ── la canna: quella di Corri Marf, raddrizzata e avvolta su un cono vero. Il filtro sta dentro la bocca, le labbra le passano davanti ──
  const LC = 2.35, CX = 40, CG = 14, PUNTA = .17;           // lunghezza intera, anelli, lati, quanta parte è brace
  const cannaT = new T.Group(); cannaT.visible = false; testa.add(cannaT);
  const uBrace = { value: 0 }; let cannaR = null, cannaG = null, restaV = 0, restaM = 0, tirando = false;
  new T.ImageLoader().loadAsync(new URL('../../giochi/corri-marf/ogg/canna.webp', base).href).then(im => {
    const W = 256, A = 64, c = document.createElement('canvas'); c.width = W; c.height = A; const g = c.getContext('2d', { willReadFrequently: true });
    g.translate(4, A / 2); g.rotate(Math.atan2(136, 206)); g.drawImage(im, -4, -149);
    const d = g.getImageData(0, 0, W, A), raggi = [];
    for (let x = 0; x < W; x++) {                          // il profilo vero, colonna per colonna; fuori dal bordo si ripete il colore vicino
      let a = -1, b = -1; for (let y = 0; y < A; y++) if (d.data[(y * W + x) * 4 + 3] > 128) { if (a < 0) a = y; b = y; }
      if (a < 0) { raggi.push(raggi.length ? raggi[raggi.length - 1] : [A / 2, 5]); continue; }
      raggi.push([(a + b + 1) / 2, (b - a + 1) / 2]);
      for (let y = 0; y < A; y++) { const o = (Math.max(a + 2, Math.min(b - 2, y)) * W + x) * 4, q = (y * W + x) * 4; for (let k = 0; k < 3; k++) d.data[q + k] = d.data[o + k]; d.data[q + 3] = 255; }
    }
    // colori in codice, che la testa non ha: la stampa riconosce la carta (azzurra) e l'erba (verde) e dà a ognuna la sua scala. Il filtro resta com'è
    for (let q = 0; q < d.data.length; q += 4) {
      const [R, V, B] = d.data.subarray(q, q + 3), l = R * .3 + V * .59 + B * .11; if (q / 4 % W < W * .13) continue;
      const [r, v, b] = V > R * .91 && V > B * 1.2 ? [.22, 1.25, .12] : [.25, .5, 1.12]; d.data[q] = l * r; d.data[q + 1] = l * v; d.data[q + 2] = l * b;
    }
    g.putImageData(d, 0, 0);
    const mappa = new T.CanvasTexture(c); mappa.colorSpace = T.SRGBColorSpace; mappa.flipY = false; mappa.generateMipmaps = false; mappa.minFilter = T.LinearFilter;
    cannaR = u => { const q = raggi[Math.max(3, Math.min(W - 14, Math.round(u * (W - 1))))]; return [q[0] / A, q[1] / A, q[1] / W * LC * 1.15]; };
    cannaG = new T.BufferGeometry(); const n = (CX + 1) * (CG + 1), idx = [];
    cannaG.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); cannaG.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2)); cannaG.setAttribute('arde', new T.BufferAttribute(new Float32Array(n), 1));
    for (let i = 0; i < CX; i++) for (let j = 0; j < CG; j++) { const o = i * (CG + 1) + j; idx.push(o, o + CG + 1, o + 1, o + 1, o + CG + 1, o + CG + 2); }
    cannaG.setIndex(idx);
    const mat = new T.MeshStandardMaterial({ map: mappa, color: 0xffffff, roughness: .95, side: T.DoubleSide });
    mat.onBeforeCompile = s => {
      s.uniforms.uBrace = uBrace; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float arde; varying float vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = arde;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vA; uniform float uBrace;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float calda = smoothstep(.02, .30, vA) * (1. - smoothstep(.62, .95, vA)); totalEmissiveRadiance += vec3(.62, .10, .01) * calda * (1. + 1.6 * smoothstep(.22, .4, vA) * (1. - smoothstep(.45, .6, vA))) * uBrace; diffuseColor.rgb *= 1. - .75 * calda;`);
    };
    const m = new T.Mesh(cannaG, mat); m.castShadow = true; m.frustumCulled = false; cannaT.add(m);
  }).catch(e => console.warn('[crivo]', e));
  function accorcia(q) {                                   // la parte bruciata sparisce: il filtro resta, la brace arretra
    const P = cannaG.attributes.position, U = cannaG.attributes.uv, D = cannaG.attributes.arde, corpo = CX - 12, fine = q * (1 - PUNTA);
    for (let i = 0; i <= CX; i++) {
      const b = i <= corpo ? 0 : (i - corpo) / 12, x = i <= corpo ? fine * i / corpo : fine + PUNTA * b, u = i <= corpo ? x : 1 - PUNTA + PUNTA * b, R = cannaR(u);
      const tondo = b > .6 ? Math.sqrt(Math.max(0, 1 - ((b - .6) / .4) ** 2)) : 1, r = (i <= corpo ? R[2] : cannaR(fine)[2] * (1 - .12 * b)) * tondo;
      for (let j = 0; j <= CG; j++) {
        const o = i * (CG + 1) + j, t = j / CG * Math.PI * 2, gr = b ? 1 + Math.sin(j % CG * 5.3 + i * 2.1) * .10 * b : 1;
        P.setXYZ(o, x * LC, Math.cos(t) * r * gr, Math.sin(t) * r * gr); U.setXY(o, u, R[0] - Math.cos(t) * R[1] * .84); D.setX(o, b);
      }
    }
    P.needsUpdate = U.needsUpdate = D.needsUpdate = true; cannaG.computeVertexNormals();
  }
  const verso = new T.Vector3(-.74, -.24, .63).normalize(), assex = new T.Vector3(1, 0, 0), bl = H.bocca;
  // trasuda: quattro gocce che si gonfiano sotto la carta e poi cadono
  const gocce = [0, 1, 2, 3].map(i => { const m = new T.Mesh(new T.SphereGeometry(.075, 8, 6), new T.MeshStandardMaterial({ color: 0x2fc01c, emissive: 0x0c4a06, roughness: .2 })); m.visible = false; scena.add(m); return { m, t: -i * .9, v: 0, u: .5 }; });
  function fuma(dt) {
    restaV += (restaM - restaV) * Math.min(1, dt * (restaM > restaV ? 9 : 1.6)); if (restaM === 0) restaV = 0;
    const c = cannaT.visible = !!cannaG && restaV > .02 && (fuori || S.y.v > CIMA + 1); uBrace.value += ((crollato ? 0 : tirando ? 1.7 : .75 + .2 * Math.sin(tempo * 3)) - uBrace.value) * .35;
    if (c) {
      const a = uApri.value; accorcia(.30 + .70 * restaV);
      const lab = k => (tM[13 * 4 + k] + tM[14 * 4 + k]) * .28 + tM[61 * 4 + k] * .44;         // segue le labbra nelle smorfie
      cannaT.position.set(bl.m[0] - .20 + lab(0), bl.m[1] + .06 - a * .55 + lab(1), bl.m[2] - .42 + lab(2));   // il filtro è già dentro
      cannaT.quaternion.setFromUnitVectors(assex, verso); cannaT.rotateZ(-a * .5 + Math.sin(tempo * 1.7) * .02 + (tirando ? .10 : 0) - (crollato ? .25 : 0));
      cannaT.updateMatrixWorld(true);
    }
    for (const g of gocce) {
      if (!c || crollato || calmo.matches) { g.m.visible = false; g.t = -Math.random() * 2; continue; }
      g.t += dt; if (g.t < 0) continue;
      if (g.t < .9) { const x = (.30 + .70 * restaV) * (1 - PUNTA) * g.u; g.m.position.set(x * LC, -cannaR(x)[2], 0).applyMatrix4(cannaT.matrixWorld); g.m.position.y -= .05; g.m.scale.setScalar(.35 + .65 * g.t / .9); g.v = 0; }
      else { g.v += 14 * dt; g.m.position.y -= g.v * dt; g.m.scale.set(.8, 1.35, .8); }
      g.m.visible = true; if (g.m.position.y < -8) { g.m.visible = false; g.t = -.5 - Math.random() * 2.5; g.u = .45 + Math.random() * .5; }
    }
  }

  // ── luci: calda da sinistra in alto, fredda di taglio da destra ──
  scena.add(new T.HemisphereLight(0xf6eee6, 0x2a2320, 1.1));
  const sole = new T.DirectionalLight(0xfff0e2, 2.6); sole.position.set(-6, 8, 9); sole.castShadow = true; sole.shadow.mapSize.set(1024, 1024);
  Object.assign(sole.shadow.camera, { left: -5, right: 5, top: 5, bottom: -6, near: 1, far: 30 }); sole.shadow.bias = -.0015; sole.shadow.normalBias = .03; scena.add(sole);
  const taglio = new T.DirectionalLight(0x7fa6c9, 1.5); taglio.position.set(8, 3, -4); scena.add(taglio);

  // ── marionetta: ogni grado di libertà è una molla poco smorzata, tirata a strattoni ──
  const molla = (v, k, c) => ({ v, m: v, d: 0, k, c, passo(dt) { this.d += ((this.m - this.v) * this.k - this.d * this.c) * dt; this.v += this.d * dt; } });
  const S = { x: molla(0, 46, 3.4), y: molla(-9, 60, 6.5), rx: molla(0, 70, 5), ry: molla(0, 60, 5.4), rz: molla(0, 42, 2.9), apri: molla(0, 900, 42) };
  let canne = 0, crollato = false, fuori = false, parlando = false, sguardo = { x: 0, y: 0 }, strattone = 0, tic = { x: 0, rx: 0, ry: 0, rz: 0 }, palp = 0, prossimoBattito = 1.5, tempo = 0;
  const CIMA = -7.25, SU = .1;                             // altezza della testa: solo la cima, tutta
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  const caso = q => calmo.matches ? 0 : (Math.random() * 2 - 1) * q;
  function pensa(dt) {
    tempo += dt; strattone -= dt;
    if (strattone <= 0) {                                  // il burattinaio tira un filo
      strattone = parlando ? .16 + Math.random() * .34 : 1.1 + Math.random() * 2.2;
      const f = parlando ? 1 : fuori ? .45 : .25;
      tic = { x: caso(.42) * f, rx: caso(.20) * f, ry: caso(.30) * f, rz: caso(.30) * f };
      if (parlando) { S.y.d += 1.2 + Math.random() * 1.6; S.rz.d += caso(2.2); }
    }
    S.x.m = tic.x + sguardo.x * .35 + Math.sin(tempo * 1.3) * .05; S.y.m = (fuori ? SU : CIMA) + (fuori ? Math.sin(tempo * 1.9) * .05 : 0);
    S.rx.m = -sguardo.y * .34 + tic.rx + .04; S.ry.m = sguardo.x * .62 + tic.ry; S.rz.m = -sguardo.x * .10 + tic.rz;
    if (canne && !calmo.matches) { const q = canne * .2; S.rz.m += Math.sin(tempo * .75) * .20 * q; S.rx.m += (.5 + .5 * Math.sin(tempo * .53)) * .16 * q; S.x.m += Math.sin(tempo * .6 + 1) * .16 * q; }
    if (crollato) { S.x.m = 0; S.y.m = (fuori ? -1.1 : CIMA) + Math.sin(tempo * 1.1) * .09; S.rx.m = .62; S.ry.m = .12; S.rz.m = .30; }   // dorme: respira e basta
    for (let i = 0; i < 4; i++) for (const q in S) if (q !== 'apri') S[q].passo(dt / 4);
    prossimoBattito -= dt; if (prossimoBattito <= 0) { palp = 1; prossimoBattito = 1.6 + Math.random() * 3.4; } else palp = Math.max(0, palp - dt * 9);
  }
  // ── recitazione: i pezzi del video come li ha fatti lui, stessa forza e stessa velocità; di nostro c'è solo la dissolvenza fra uno e l'altro ──
  let atto = null, forza = 0, colpoMuscoli = [0, 0, 0, 0], prossima = 2.5;
  function smorfia(n) {
    if (crollato) return;
    if (canne > 1 && !n && Math.random() < .7) n = ['beato', 'perplesso', 'cupo'][Math.floor(Math.random() * 3)];
    const nomi = Object.keys(M.pezzi); if (!M.pezzi[n] && !(atto && atto.n === 'ghigno') && Math.random() < .75) n = 'ghigno';   // la sua faccia di casa
    if (!M.pezzi[n]) do n = nomi[Math.floor(Math.random() * nomi.length)]; while (atto && atto.n === n);
    partenza.set(tM); uPrima.value.set(uOra.value.x, uOra.value.y, 0); testaPrima = colpoMuscoli.slice(); scia = 1;
    const [a, b] = M.pezzi[n]; atto = { n, b, q: a }; forza = 1;
  }
  function recita(dt) {
    prossima -= dt; if (fuori && !crollato && !atto && prossima <= 0) smorfia();
    if (atto) { atto.q += dt * 20; if (atto.q >= atto.b) { atto.q = atto.b; if (parlando && fuori) smorfia(); else atto.via = true; } if (!fuori || crollato) atto.via = true; }
    if (atto && atto.via) { forza = Math.max(0, forza - dt * 3.5); if (!forza) { atto = null; prossima = 3 + Math.random() * 4; } }
    const f = forza * forza * (3 - 2 * forza); colpoMuscoli = tira(atto ? atto.q : 0, atto ? f : 0);
    scia = Math.max(0, scia - dt * 4); const s = scia * scia * (3 - 2 * scia);
    if (s) { for (let i = 0; i < tM.length; i++) tM[i] = tM[i] * (1 - s) + partenza[i] * s; colpoMuscoli = colpoMuscoli.map((v, i) => v * (1 - s) + testaPrima[i] * s); } else uPrima.value.y = 0;
    uOra.value.set(Math.min(V.n - 1, (atto ? atto.q : 0) / 2), atto ? f * (1 - s) : 0, 0);
    if (atto) palp = 0;                                    // le palpebre le muove il video
  }
  let testaPrima = [0, 0, 0, 0];
  let scia = 0; const partenza = new Float32Array(NP * 4);
  const giu = new T.Vector3(), alto = new T.Vector3(), dir = new T.Vector3(), tg = new T.Vector3(), pt = new T.Vector3();
  function posa() {
    testa.position.set(S.x.v, S.y.v, 0); testa.rotation.set(S.rx.v + colpoMuscoli[2], S.ry.v + colpoMuscoli[1], S.rz.v + colpoMuscoli[3], 'YXZ'); testa.updateMatrixWorld();
    const a = Math.min(.36, Math.max(0, S.apri.v) * .30 + colpoMuscoli[0]); uApri.value = a; perno.rotation.x = a; { const g = tM[13 * 4 + 1] - tM[14 * 4 + 1] + a * 1.9, v = g > .03; uAperta.value = T.MathUtils.smoothstep(g, .02, .07); denti.forEach(d => { d.visible = v; }); } uPalp.value = crollato ? 1 : Math.min(1, Math.max(palp * 1.3, [0, .34, .44, .54, .62, .70][canne])); uRossi.value += ((crollato ? 0 : [0, 0, .4, .7, 1, 1][canne]) - uRossi.value) * .1;
    // il collo parte fermo in basso e arriva sotto la testa, con la sua inclinazione
    alto.set(COLLO.x, COLLO.y + .10, COLLO.z).applyMatrix4(testa.matrixWorld); dir.set(0, -1, 0).transformDirection(testa.matrixWorld);
    giu.set(0, S.y.v - 11, -.4);
    const L = alto.distanceTo(giu); tendi(new T.CubicBezierCurve3(giu, pt.set(-S.x.v * .9, giu.y + L * .45, -.4), alto.clone().addScaledVector(dir, L * .36), alto));
  }
  // ── finitura: la figura già disegnata si ricopia in una texture e si ristampa con lo stile scelto ──
  const FINITURE = { foto: 0, adesivo: 1 }, GRANA = { adesivo: 2 };                                   // pixel grandi quanti pixel CSS
  let finitura = 'adesivo', copia = null;
  const matFin = new T.ShaderMaterial({
    uniforms: { uF: { value: 0 }, uT: { value: null }, uMis: { value: new T.Vector2(1, 1) }, uDpr: { value: 1 }, uTempo: { value: 0 }, uRossi, uOcchi: { value: [new T.Vector4(), new T.Vector4()] } }, depthTest: false, depthWrite: false, blending: T.NoBlending, transparent: true, toneMapped: false,
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform int uF; uniform sampler2D uT; uniform vec2 uMis; uniform float uDpr, uTempo, uRossi; uniform vec4 uOcchi[2];
      vec4 leggi(vec2 p) { vec4 c = texture2D(uT, p / uMis); return vec4(c.a > .003 ? c.rgb / c.a : vec3(0.), c.a); }
      float lum(vec3 c) { return dot(c, vec3(.299, .587, .114)); }
      float bayer(vec2 p) { ivec2 q = ivec2(mod(p, 8.)); int x = q.x ^ q.y, y = q.y, v = 0; for (int i = 0; i < 3; i++) { v = (v << 2) | (((x >> i) & 1) << 1) | ((y >> i) & 1); } return (float(v) + .5) / 64.; }
      float caso(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float tono(vec3 c) { return smoothstep(.04, .80, lum(c)); }
      void main() {
        vec2 p = gl_FragCoord.xy, q = p / uDpr; vec4 c = leggi(p); float a = c.a; vec3 o = c.rgb;
        if (uF == 1) {                                     // i colori del sito, sfumati a puntini
          float b = bayer(p), rosso = smoothstep(.115, .20, (o.r - (o.g + o.b) * .5) - .10 * lum(o)), l = pow(tono(o), .9);
          vec3 N = vec3(.059, .051, .039), R = vec3(.824, .271, .184), S = vec3(.42, .10, .075), G = vec3(.894, .702, .235), C = vec3(.949, .918, .839); a = step(.5, a);
          bool erba = o.g > .03 && o.g > o.r * 1.5 && o.g > o.b * 1.4, carta = o.b > .03 && o.b > o.r * 1.5 && o.b > o.g * 1.15, molla = c.b < c.r * .46 && c.r > .10; vec3 G2 = vec3(.965, .843, .478);
            float n = l * 4. + b - .5; o = n < .55 ? N : n < 1.35 ? S : n < 2.15 ? R : n < 3.05 ? G : C;          // la pelle: nero, bordeaux, rosso, oro, avorio
            if (a > .5 && erba) { float w = o.g * 5.4 + b - .5; o = w < .5 ? N : w < 1.3 ? vec3(.235, .29, .09) : w < 2.3 ? vec3(.47, .58, .16) : vec3(.76, .82, .36); }
            else if (a > .5 && carta) { float w = o.b * 8.2 + b - .5; o = w < .5 ? N : w < 1.2 ? vec3(.36, .29, .18) : w < 2.0 ? vec3(.74, .64, .42) : C; }
            else if (molla) { float w = tono(c.rgb / max(c.a, .01)) * 3.4 + b - .5; o = w < .45 ? N : w < 1.05 ? S : w < 1.7 ? R : w < 2.7 ? G : G2; }
            else if (rosso > .35 + .4 * b && l < .60) o = l * 3. + b < 1.0 ? S : R;                                // labbra e orecchie accese
          if (uRossi > .1) for (int i = 0; i < 2; i++) {     // occhi iniettati di sangue: resta scura solo la pupilla
            vec2 v = p - uOcchi[i].xy; vec2 u = uOcchi[i].zw; float x = dot(v, u) / dot(u, u), y = dot(v, vec2(-u.y, u.x)) / dot(u, u);
            float e = x * x + y * y * 7.; if (a > .5 && e < 1.) o = x * x + y * y * 3. < .09 ? N : e < .3 + .7 * uRossi ? R : o;
          }
          if (a < .5) {                         // adesivo: bordo avorio e ombra rossa netta, come i tasti
            float f = 0., d = 0.; for (int i = 0; i < 12; i++) { float w = float(i) * .5236; vec2 v = vec2(cos(w), sin(w)); f = max(f, max(leggi(p + v * 3.).a, leggi(p + v * 1.6).a)); d = max(d, leggi(p + v * 3. + vec2(-5., 5.)).a); }
            if (f > .5) { o = C; a = 1.; } else if (d > .5) { o = R; a = 1.; }
          }
        }
        o = clamp(o, 0., 1.); gl_FragColor = vec4(o * a, a);
      }`
  });
  const scenaFin = new T.Scene(), camFin = new T.Camera(), telo = new T.Mesh(new T.PlaneGeometry(2, 2), matFin); telo.frustumCulled = false; scenaFin.add(telo);
  const pO = new T.Vector3(), pB = new T.Vector3();
  function disegna() {
    matPietra.color.set(finitura === 'adesivo' ? 0xffb52e : 0xffffff);   // la molla d'oro
    renderer.autoClear = true; renderer.render(scena, camera); if (finitura === 'foto') return;
    const w = canvas.width, h = canvas.height;
    if (!copia || copia.image.width !== w || copia.image.height !== h) { if (copia) copia.dispose(); copia = new T.FramebufferTexture(w, h); copia.minFilter = copia.magFilter = GRANA[finitura] ? T.NearestFilter : T.LinearFilter; }
    renderer.copyFramebufferToTexture(copia);
    const u = matFin.uniforms; u.uF.value = FINITURE[finitura]; u.uT.value = copia; u.uMis.value.set(w, h); u.uDpr.value = renderer.getPixelRatio(); u.uTempo.value = tempo;
    H.occhi.forEach((o, i) => { pO.set(o[0], o[1] - .02, o[2]).applyMatrix4(testa.matrixWorld).project(camera); pB.set(o[0] + .27, o[1] - .02, o[2]).applyMatrix4(testa.matrixWorld).project(camera); u.uOcchi.value[i].set((pO.x + 1) / 2 * w, (pO.y + 1) / 2 * h, (pB.x - pO.x) / 2 * w, (pB.y - pO.y) / 2 * h); });
    renderer.autoClear = false; renderer.render(scenaFin, camFin);
  }
  function misura(w, h) {                                  // la vista è alta una volta e mezza la larghezza; il resto continua sotto, col collo
    renderer.setPixelRatio(GRANA[finitura] ? 1 / GRANA[finitura] : Math.min(devicePixelRatio || 1, 2)); canvas.style.imageRendering = GRANA[finitura] ? 'pixelated' : '';
    renderer.setSize(w, h, false); camera.aspect = 1 / 1.5; const posto = canvas.parentElement.clientWidth || w; camera.setViewOffset(posto, posto * 1.5, canvas.offsetLeft, canvas.offsetTop, w, h);   // la tela può sbordare dal posto: la testa resta grande e ferma dov'è
  }
  let vecchio = 0, accumulo = 0, rAF = 0, l0 = 0, h0 = 0;
  function quadro(ora) {
    rAF = requestAnimationFrame(quadro);
    const dt = Math.min(.1, (ora - vecchio) / 1000 || 0); vecchio = ora; accumulo += dt;
    if (accumulo < (fuori || S.y.v > CIMA + .3 ? PASSO : PASSO * 2)) return;   // da fermo basta la metà
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    if (w !== l0 || h !== h0) { l0 = w; h0 = h; misura(w, h); }
    S.apri.v += (S.apri.m - S.apri.v) * .75; uVista.value.set(canvas.width, canvas.height);
    const quanto = accumulo; pensa(quanto); recita(quanto); accumulo = 0; posa(); fuma(quanto); ordina(); disegna(); if (api.dopo) api.dopo();
  }
  const pL = new T.Vector3(), pF = new T.Vector3();
  const api = {
    dopo: null,
    modo(v) { fuori = v; if (v) { S.y.d = 26; S.rz.d = caso(5); S.rx.d = -3; } else { S.y.d = -6; sguardo = { x: 0, y: 0 }; } },
    bocca(v) { S.apri.m = v; }, parla(v) { parlando = v; strattone = 0; if (v && !atto) prossima = 0; if (!v) S.apri.m = 0; },
    smorfia(n) { smorfia(n); },
    guarda(x, y) { sguardo = { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)) }; },
    finitura(n) { if (n in FINITURE) { finitura = n; l0 = 0; if (copia) { copia.dispose(); copia = null; } } return Object.keys(FINITURE); },
    colpo() { S.y.d += 7; S.rz.d += caso(4); },
    fumo(n, giu) { canne = Math.max(0, Math.min(5, n)); crollato = !!giu; },
    canna(q, tira) { restaM = q; tirando = !!tira; },
    punti() {
      const w = canvas.clientWidth, h = canvas.clientHeight, su = v => { v.applyMatrix4(testa.matrixWorld).project(camera); return { x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h }; };
      cannaT.updateMatrix(); return { bocca: su(pL.set(bl.m[0], bl.m[1] - uApri.value * .6, bl.m[2] + .02)), brace: su(pF.set((.30 + .70 * restaV) * (1 - PUNTA) * LC + PUNTA * LC, 0, 0).applyMatrix4(cannaT.matrix)) };
    },
    // le posizioni sono in unità della scena, non in pixel
    ferma() { cancelAnimationFrame(rAF); rAF = 0; }, riparti() { if (!rAF) { vecchio = performance.now(); rAF = requestAnimationFrame(quadro); } }
  };
  api.riparti();
  return api;
}
