/* Papi di fumo, nella nebbia (Leo, 26/12: "si compone, arriva a essere quasi così e poi si scompone nel vento").
   Granelli da un pixel e sbuffi morbidi, come quando si disgrega: arrivano da sopravento, si posano sulla sua sagoma e poi
   il vento se li riporta via. Una parte non si posa mai: la sagoma non si chiude del tutto. Si muove tutto nello shader. */
export const COMPONE = 4.2, RESTA = 1.4, SCOMPONE = 3, CODA = 3.2;

export function creaFumo(THREE, { scena, forma, scala }) {
  const GRANI = 2800, SBUFFI = 170, n = GRANI + SBUFFI, p = forma.attributes.position, tri = p.count / 3, aree = new Float32Array(tri);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), ab = new THREE.Vector3(), ac = new THREE.Vector3();
  let tot = 0, alto = 0;
  for (let i = 0; i < tri; i++) { a.fromBufferAttribute(p, i * 3); b.fromBufferAttribute(p, i * 3 + 1); c.fromBufferAttribute(p, i * 3 + 2); tot += ab.subVectors(b, a).cross(ac.subVectors(c, a)).length(); aree[i] = tot; alto = Math.max(alto, a.y); }
  const pos = new Float32Array(n * 3), seme = new Float32Array(n * 4);
  for (let k = 0; k < n; k++) {   // un punto a caso sulla pelle, i triangoli grandi ne prendono di più
    const r = Math.random() * tot; let lo = 0, hi = tri - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (aree[m] < r) lo = m + 1; else hi = m; }
    a.fromBufferAttribute(p, lo * 3); b.fromBufferAttribute(p, lo * 3 + 1); c.fromBufferAttribute(p, lo * 3 + 2);
    let u = Math.random(), w = Math.random(); if (u + w > 1) { u = 1 - u; w = 1 - w; }
    a.addScaledVector(ab.subVectors(b, a), u).addScaledVector(ac.subVectors(c, a.clone().addScaledVector(ab, -u)), w);
    pos.set([a.x, a.y, a.z], k * 3); seme.set([Math.random(), Math.random(), Math.random(), k < GRANI ? 0 : 0.35 + Math.random() * 0.5], k * 4);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seme', new THREE.BufferAttribute(seme, 4));
  const U = { t: { value: 0 }, via: { value: 1e3 }, vento: { value: new THREE.Vector3(1, 0, 0) }, scala: { value: 300 }, alto: { value: alto }, colore: { value: new THREE.Color() } };
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: U,
    vertexShader: `attribute vec4 seme; varying float vA, vT, vF; uniform float t, via, scala, alto; uniform vec3 vento;
      vec3 vortici(vec3 q, float s) { return vec3(sin(q.y * 1.7 + s) + sin(q.z * 2.9 - s * 1.3), 0.6 * sin(q.x * 2.1 + s * 0.8) + 0.4 * sin(q.z * 3.7 + s), sin(q.x * 1.9 - s * 0.9) + sin(q.y * 3.1 + s * 1.1)); }
      void main() {
        vec3 casa = (modelMatrix * vec4(position, 1.0)).xyz, rel = casa - modelMatrix[3].xyz;
        float h = clamp(position.y / alto, 0.0, 1.0), sopra = clamp(0.5 - dot(rel, vento) * 0.35, 0.0, 1.0);   // 1 = dal lato da cui tira il vento
        // si posa: prima le gambe, per ultima la testa
        float da = (h * 0.5 + seme.x * 0.5) * ${(COMPONE - 1.6).toFixed(1)}, e = clamp((t - da) / (1.3 + 0.9 * seme.y), 0.0, 1.0), manca = pow(1.0 - e, 2.0);
        // e se ne va: dalla testa e da sopravento
        float v = max(0.0, t - via - (1.0 - (h * 0.45 + sopra * 0.55)) * ${(SCOMPONE * 0.62).toFixed(2)} - seme.y * ${(SCOMPONE * 0.38).toFixed(2)}), vita = 1.0 + 2.0 * seme.x;
        float corsa = (0.4 * v + 0.6 * v * v) * (0.7 + 0.6 * seme.z);
        // uno su quattro non si ferma: gli scorre intorno di continuo
        float ribelle = step(0.74, seme.z), giro = fract(t * 0.33 + seme.x) - 0.35;
        vec3 q = casa - vento * manca * (2.2 + 2.5 * seme.z) + vento * corsa + vento * ribelle * giro * 2.4 + vec3(0.0, 0.12 * v + 0.08 * v * v - manca * 0.5 * seme.y, 0.0);
        q += vortici(casa * 0.9 + vento * (corsa - manca), t * 1.1) * (0.085 + 0.05 * h + 0.4 * manca + 0.22 * min(v, 2.0) + 0.12 * ribelle);
        vec4 mv = viewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * mv;
        bool fumo = seme.w > 0.0; vT = seme.z; vF = fumo ? 1.0 : 0.0;
        gl_PointSize = fumo ? seme.w * (1.0 + 1.4 * manca + 1.1 * v) * scala / -mv.z : max(1.0, 0.03 * scala / -mv.z);
        vA = smoothstep(0.0, 0.55, e) * max(0.0, 1.0 - v / vita) * (1.0 - ribelle * smoothstep(0.35, 0.65, abs(giro - 0.15))) * (fumo ? 0.2 : 0.46); }`,
    fragmentShader: `varying float vA, vT, vF; uniform vec3 colore; uniform float t;
      float caso(vec2 q) { return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        float a = vA;
        if (vF > 0.5) { vec2 q = gl_PointCoord - 0.5; float r = length(q) * 2.0, an = atan(q.y, q.x); r += 0.16 * sin(an * 3.0 + vT * 40.0) + 0.1 * sin(an * 5.0 - vT * 70.0 + t); a *= smoothstep(1.0, 0.1, r) * (0.6 + 0.4 * caso(floor(gl_FragCoord.xy) + floor(t * 10.0))); }
        if (a <= 0.004) discard;
        gl_FragColor = vec4(colore, a);
        #include <colorspace_fragment>
      }`
  });
  const F = new THREE.Points(g, m); F.frustumCulled = false; F.visible = false; scena.add(F);
  return Object.assign(F, {
    U, t: -1,
    parti(x, y, z, rot, vx, vz) { F.position.set(x, y, z); F.rotation.y = rot; F.updateMatrixWorld(true); U.vento.value.set(vx, 0, vz); U.via.value = COMPONE + RESTA; F.t = 0; F.visible = true; },
    sciogli() { if (F.t >= 0) U.via.value = Math.min(U.via.value, F.t); },
    ferma() { F.t = -1; F.visible = false; },
    aggiorna(dt, colore) { if (F.t < 0) return; F.t += dt; if (F.t > U.via.value + SCOMPONE + CODA) { F.ferma(); return; } U.t.value = F.t; U.scala.value = scala(); U.colore.value.copy(colore); }
  });
}
