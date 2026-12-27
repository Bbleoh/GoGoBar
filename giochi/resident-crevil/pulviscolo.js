/* Papi nasce dalle bocche dei figli (Leo, 27/12: "dalla bocca escono dei pulviscoli (i soliti) che si compongono in papi al
   centro della stanza"). Metà dei granelli esce da Caro e metà da Bimba, quando li tocchi: vanno a girare in mezzo alla sala e,
   quando ci sono tutti e due, si posano sulla forma di Papi dai piedi alla testa. Si muove tutto nello shader. */
export function creaPulviscolo(THREE, { scena, scala }) {
  const GRANI = 9000, SBUFFI = 320, n = GRANI + SBUFFI;
  const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), seme = new Float32Array(n * 4), chi = new Float32Array(n);
  for (let k = 0; k < n; k++) { seme.set([Math.random(), Math.random(), Math.random(), k < GRANI ? 0 : 0.25 + Math.random() * 0.45], k * 4); chi[k] = k % 2; }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seme', new THREE.BufferAttribute(seme, 4)); g.setAttribute('chi', new THREE.BufferAttribute(chi, 1));
  const U = { t: { value: 0 }, da: { value: new THREE.Vector2(1e6, 1e6) }, forma: { value: 1e6 }, bocche: { value: [new THREE.Vector3(), new THREE.Vector3()] }, versi: { value: [new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, -1)] }, centro: { value: new THREE.Vector3() }, giro: { value: 0 }, scala: { value: 300 }, luce: { value: 0 } };
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: U,
    vertexShader: `attribute vec4 seme; attribute float chi; varying float vA, vT, vF; uniform float t, forma, giro, scala; uniform vec2 da; uniform vec3 bocche[2], versi[2], centro;
      vec3 vortici(vec3 q, float s) { return vec3(sin(q.y * 1.7 + s) + sin(q.z * 2.9 - s * 1.3), 0.6 * sin(q.x * 2.1 + s * 0.8) + 0.4 * sin(q.z * 3.7 + s), sin(q.x * 1.9 - s * 0.9) + sin(q.y * 3.1 + s * 1.1)); }
      void main() {
        vec3 bocca = chi < 0.5 ? bocche[0] : bocche[1], fuori = chi < 0.5 ? versi[0] : versi[1];
        float e = t - (chi < 0.5 ? da.x : da.y) - seme.x * 2.2;   // esce un po' alla volta
        if (e < 0.0) { vA = 0.0; gl_PointSize = 0.0; gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        // un fiato dalla bocca, poi il centro della sala se lo tira
        float va = smoothstep(0.25, 2.0 + 0.9 * seme.y, e), an = seme.z * 6.283 + t * (0.7 + 0.8 * seme.y), r = 0.3 + 1.25 * seme.x;
        vec3 gira = centro + vec3(cos(an) * r, 0.25 + 2.3 * seme.y * seme.y + 0.2 * sin(t * 0.8 + seme.x * 9.0), sin(an) * r);
        vec3 q = mix(bocca + fuori * (0.5 * (1.0 - exp(-e * 2.0))) + vec3(0.0, -0.1 * e, 0.0), gira, va);
        q += vortici(q * 0.9, t * 1.2 + seme.z) * (0.02 + 0.13 * smoothstep(0.0, 0.8, e));
        // si posa: prima i piedi, per ultima la testa
        float h = clamp(position.y / 5.0, 0.0, 1.0), w = smoothstep(0.0, 1.0, (t - forma - (h * 0.55 + seme.x * 0.45) * 1.5) / (0.9 + 0.5 * seme.y));
        float c = cos(giro), s = sin(giro); vec3 qui = centro + vec3(position.x * c + position.z * s, position.y, position.z * c - position.x * s);
        q = mix(q, qui, w);
        vec4 mv = viewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * mv;
        bool fumo = seme.w > 0.0; vT = seme.z; vF = fumo ? 1.0 : 0.0;
        gl_PointSize = fumo ? seme.w * (0.35 + 0.65 * smoothstep(0.0, 1.2, e)) * scala / -mv.z : clamp(0.016 * scala / -mv.z, 1.0, 3.0);
        float via = 1.0 - smoothstep(2.9, 4.1, t - forma);   // sotto c'è ormai lui
        vA = min(1.0, e * 5.0) * via * (fumo ? 0.2 * smoothstep(0.5, 1.8, -mv.z) : 0.8); }`,
    fragmentShader: `varying float vA, vT, vF; uniform float t, luce;
      float caso(vec2 q) { return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        float a = vA; vec3 c = vec3(0.03 + vT * 0.07) * (1.0 + luce * 2.2);
        if (vF > 0.5) { vec2 q = gl_PointCoord - 0.5; float r = length(q) * 2.0, an = atan(q.y, q.x); r += 0.16 * sin(an * 3.0 + vT * 40.0) + 0.1 * sin(an * 5.0 - vT * 70.0 + t); a *= smoothstep(1.0, 0.1, r) * (0.55 + 0.45 * caso(floor(gl_FragCoord.xy) + floor(t * 12.0))); c = vec3(0.045 + vT * 0.03) * (1.0 + luce * 1.6); }
        if (a <= 0.004) discard;
        gl_FragColor = vec4(c, a); }`
  });
  const F = new THREE.Points(g, m); F.frustumCulled = false; F.visible = false; F.renderOrder = 2; scena.add(F);
  return {
    F, U,
    // la forma dove posarsi: la pelle di Papi, in metri dai suoi piedi, girato verso z
    prepara(pelle, da) {
      const v = new THREE.Vector3(), nv = pelle.geometry.attributes.position.count;
      for (let k = 0; k < n; k++) {
        if (k % 4 === 0 || k >= GRANI) pelle.getVertexPosition(Math.random() * nv | 0, v).applyMatrix4(pelle.matrixWorld).sub(da);
        const j = k < GRANI ? 0.1 : 0; pos.set([v.x + (Math.random() - 0.5) * j, v.y + (Math.random() - 0.5) * j, v.z + (Math.random() - 0.5) * j], k * 3);
      }
      g.attributes.position.needsUpdate = true;
    },
    pulisci() { F.visible = false; U.t.value = 0; U.da.value.set(1e6, 1e6); U.forma.value = 1e6; },
    esci(i) { F.visible = true; U.da.value.setComponent(i, U.t.value); },
    componi(giro) { U.giro.value = giro; U.forma.value = U.t.value; },
    aggiorna(dt, luce) { if (!F.visible) return; U.t.value += dt; U.scala.value = scala(); U.luce.value = luce; if (U.t.value > U.forma.value + 4.2) F.visible = false; }
  };
}
