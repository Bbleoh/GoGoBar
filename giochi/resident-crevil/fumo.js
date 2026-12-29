/* Papi di fumo, nella nebbia (Leo, 26/12: "si compone, arriva a essere quasi così e poi si scompone nel vento").
   Granelli da un pixel e sbuffi morbidi, come quando si disgrega: arrivano da sopravento, si posano sulla sua sagoma e poi
   il vento se li riporta via. Una parte non si posa mai: la sagoma non si chiude del tutto. Si muove tutto nello shader.
   Se lo becchi con la torcia (Leo, 29/12) resta di particelle nere: la faccia si squarcia in un urlo mentre il corpo, dalle
   gambe in su, è già un vortice, e ti viene addosso tutto insieme finché la bocca ti ingoia. `urla` = secondi dall'inizio. */
export const URLO = 1.75;
export const COMPONE = 4.2, RESTA = 1.4, SCOMPONE = 3, CODA = 3.2;

export function creaFumo(THREE, { scena, forma, scala }) {
  const GRANI = 2800, SBUFFI = 170, FACCIA = 6500, n = GRANI + SBUFFI + FACCIA, COLLO = 4.32, p = forma.attributes.position, tri = p.count / 3, aree = new Float32Array(tri);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), ab = new THREE.Vector3(), ac = new THREE.Vector3();
  const testa = []; let tot = 0, alto = 0, totT = 0;
  for (let i = 0; i < tri; i++) { a.fromBufferAttribute(p, i * 3); b.fromBufferAttribute(p, i * 3 + 1); c.fromBufferAttribute(p, i * 3 + 2); tot += ab.subVectors(b, a).cross(ac.subVectors(c, a)).length(); const A = tot - (i ? aree[i - 1] || 0 : 0); aree[i] = tot; alto = Math.max(alto, a.y); if ((a.y + b.y + c.y) / 3 > COLLO) testa.push([i, totT += A]); }
  const pos = new Float32Array(n * 3), seme = new Float32Array(n * 4);
  for (let k = 0; k < n; k++) {   // un punto a caso sulla pelle, i triangoli grandi ne prendono di più
    const viso = k >= GRANI + SBUFFI && testa.length, r = Math.random() * (viso ? totT : tot); let lo = 0, hi = (viso ? testa.length : tri) - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if ((viso ? testa[m][1] : aree[m]) < r) lo = m + 1; else hi = m; }
    if (viso) lo = testa[lo][0];
    a.fromBufferAttribute(p, lo * 3); b.fromBufferAttribute(p, lo * 3 + 1); c.fromBufferAttribute(p, lo * 3 + 2);
    let u = Math.random(), w = Math.random(); if (u + w > 1) { u = 1 - u; w = 1 - w; }
    a.addScaledVector(ab.subVectors(b, a), u).addScaledVector(ac.subVectors(c, a.clone().addScaledVector(ab, -u)), w);
    pos.set([a.x, a.y, a.z], k * 3); seme.set([Math.random(), Math.random(), Math.random(), k < GRANI ? 0 : k < GRANI + SBUFFI ? 0.35 + Math.random() * 0.5 : -1], k * 4);   // w: 0 granello, > 0 sbuffo, -1 faccia (solo per l'urlo)
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seme', new THREE.BufferAttribute(seme, 4));
  const U = { t: { value: 0 }, via: { value: 1e3 }, vento: { value: new THREE.Vector3(1, 0, 0) }, scala: { value: 300 }, alto: { value: alto }, colore: { value: new THREE.Color() }, urla: { value: -1 }, mira: { value: new THREE.Vector3() } };
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: U,
    vertexShader: `attribute vec4 seme; varying float vA, vT, vF; uniform float t, via, scala, alto, urla; uniform vec3 vento, mira;
      const vec3 TESTA = vec3(0.17, 4.7, -0.08);
      vec3 vortici(vec3 q, float s) { return vec3(sin(q.y * 1.7 + s) + sin(q.z * 2.9 - s * 1.3), 0.6 * sin(q.x * 2.1 + s * 0.8) + 0.4 * sin(q.z * 3.7 + s), sin(q.x * 1.9 - s * 0.9) + sin(q.y * 3.1 + s * 1.1)); }
      // la faccia che si squarcia: cresce, la mandibola cola giù, bocca e occhi si aprono in buchi con qualche brandello in mezzo
      vec2 buco(vec2 q, vec2 c, vec2 r) { vec2 d = (q - c) / max(r, vec2(0.001)); float l = length(d); return l < 1.0 ? c + d / max(l, 0.02) * r * (1.0 + 0.12 * seme.y) : q; }
      vec3 squarcio(vec3 r, float o) {
        vec2 q = r.xy / vec2(0.3, 0.38); q.y *= 1.0 + o * (q.y < -0.1 ? 1.3 : 0.2);
        q.x += o * 0.1 * sin(q.y * 7.0 + t * 31.0);
        if (seme.x < 0.985) { q = buco(q, vec2(0.0, -1.05), vec2(0.62, 0.95) * o); q = buco(q, vec2(-0.45, 0.5), vec2(0.4, 0.42) * o); q = buco(q, vec2(0.45, 0.5), vec2(0.4, 0.42) * o); }
        else q.x = mix(q.x, floor(q.x * 4.0 + 0.5) / 4.0, o);
        if (seme.y > 0.9) q.y -= o * seme.x * 1.6;   // brandelli che pendono
        return vec3(q * vec2(0.3, 0.38), r.z) * (1.0 + 1.8 * o);
      }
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
        bool viso = seme.w < 0.0; float sf = 0.0;
        if (urla >= 0.0) {
          float o = smoothstep(0.0, 0.42, urla), c = max(0.0, urla - 0.22) / 1.35, s = min(1.12, pow(c, 1.55)), tr = 1.0 + sin(urla * 90.0) * 0.012;
          vec3 capo = (modelMatrix * vec4(TESTA, 1.0)).xyz, fine = mira + vec3(0.0, 1.0, 0.0), asse = normalize(fine - capo), lato = normalize(cross(asse, vec3(0.0, 1.0, 0.0))), su = cross(lato, asse);
          bool testa = position.y > ${COLLO.toFixed(2)};
          if (viso || testa) {
            // un terzo resta indietro e fila via nel vortice
            float coda = seme.z > 0.7 ? (seme.z - 0.7) * 1.1 * smoothstep(0.1, 0.7, urla) : 0.0, sv = max(0.0, s - coda), g = seme.x * 6.283 + urla * 8.0;
            vec3 f = squarcio(position - TESTA, o) * tr; f.z *= 1.0 - 0.5 * s;
            vec3 pf = mix(capo, fine, sv) + mat3(modelMatrix) * f + (lato * cos(g) + su * sin(g)) * (1.7 + coda * 2.0) * smoothstep(0.0, 0.12, coda);
            q = mix(q, pf, smoothstep(0.0, 0.12, urla));
          } else {
            float b = smoothstep(h * 0.4, h * 0.4 + 0.5, urla), sv = max(0.0, s - (0.05 + 0.4 * (1.0 - h) + 0.2 * seme.x) * min(1.0, s * 3.0));
            float g = floor(seme.z * 3.0) * 2.094 + seme.z * 1.6 + h * 5.0 + urla * 9.0, ra = (1.9 + 1.5 * seme.y * seme.y) * (1.0 - 0.25 * sv);
            q = mix(q, mix(capo - vec3(0.0, 0.5, 0.0), fine, sv) - asse * 0.4 + (lato * cos(g) + su * sin(g)) * ra, b);
          }
          sf = smoothstep(${(1.75 - 0.18).toFixed(2)}, 1.95, urla);
        }
        vec4 mv = viewMatrix * vec4(q, 1.0); gl_Position = projectionMatrix * mv;
        bool fumo = seme.w > 0.0; vT = seme.z; vF = fumo ? 1.0 : 0.0;
        gl_PointSize = fumo ? seme.w * (1.0 + 1.4 * manca + 1.1 * v) * scala / -mv.z : clamp((viso ? 0.036 : 0.032) * (urla > 0.0 ? 1.3 : 1.0) * scala / -mv.z, 1.0, 26.0);
        vA = smoothstep(0.0, 0.55, e) * max(0.0, 1.0 - v / vita) * (1.0 - ribelle * smoothstep(0.35, 0.65, abs(giro - 0.15)) * (urla >= 0.0 ? 0.0 : 1.0)) * (fumo ? 0.2 : 0.46);
        if (urla >= 0.0) vA = mix(viso ? 0.0 : vA, fumo ? 0.34 * smoothstep(0.3, 1.4, -mv.z) : 0.95, smoothstep(0.0, 0.14, urla)) * (1.0 - sf) * step(0.03, -mv.z); else if (viso) vA = 0.0; }`,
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
  const NERO = new THREE.Color(0x020303), F = new THREE.Points(g, m); F.frustumCulled = false; F.visible = false; scena.add(F);
  return Object.assign(F, {
    U, t: -1,
    parti(x, y, z, rot, vx, vz) { F.position.set(x, y, z); F.rotation.y = rot; F.updateMatrixWorld(true); U.vento.value.set(vx, 0, vz); U.via.value = COMPONE + RESTA; U.urla.value = -1; F.t = 0; F.visible = true; },
    urla() { U.urla.value = 0; },
    sciogli() { if (F.t >= 0 && U.urla.value < 0) U.via.value = Math.min(U.via.value, F.t); },
    ferma() { F.t = -1; F.visible = false; },
    aggiorna(dt, colore, occhio) {
      if (F.t < 0) return; F.t += dt;
      if (U.urla.value >= 0) { U.urla.value += dt; U.via.value += dt; if (U.urla.value > URLO + 0.3) { F.ferma(); return; } U.mira.value.copy(occhio); colore.lerp(NERO, Math.min(1, U.urla.value / 0.3)); }
      if (F.t > U.via.value + SCOMPONE + CODA) { F.ferma(); return; } U.t.value = F.t; U.scala.value = scala(); U.colore.value.copy(colore); }
  });
}
