/* ════════════════════════════════════════════════════════════════
   POST: l'immagine finale della "Borsa dei Pani". La scena si disegna in una tela HDR con la profondità, poi:
   chiarori (bloom a due misure) → sfondo sfocato e mosso come chi segue il cane con la macchina → colore, grana, bordi.
   STILI[nome] = i numeri del passaggio finale. crea(ren) → { disegna(scena, cam, fuocoM, moto, t), misura, stile }
════════════════════════════════════════════════════════════════ */
import * as THREE from '../../resident-crevil/lib/three.module.min.js';
export const STILI = {
  diretta: { nome: 'Diretta TV', chiarore: .30, soglia: 1.0, sfoca: .35, mosso: .55, espo: 1.02, sat: 1.0, contr: 1.02, ombre: [0, .004, .012], luci: [1.02, 1, .98], vign: .22, grana: .018, cromo: .0006, pittura: 0, righe: 0, striscia: 0 },
  cinema:  { nome: 'Cinema', chiarore: .55, soglia: .85, sfoca: 1, mosso: 1, espo: .96, sat: 1.05, contr: 1.16, ombre: [-.012, .010, .030], luci: [1.09, 1.0, .88], vign: .55, grana: .035, cromo: .0014, pittura: 0, righe: 0, striscia: .55 },
  rai:     { nome: "Anni '70", chiarore: .75, soglia: .7, sfoca: .5, mosso: .6, espo: 1.04, sat: .78, contr: .92, ombre: [.055, .030, .012], luci: [1.07, .99, .80], vign: .62, grana: .105, cromo: .0030, pittura: 0, righe: 1, striscia: 0 },
  pittura: { nome: 'Dipinto', chiarore: .35, soglia: .9, sfoca: .3, mosso: .35, espo: 1.02, sat: 1.28, contr: 1.10, ombre: [.012, .004, .020], luci: [1.05, 1.0, .93], vign: .30, grana: .012, cromo: 0, pittura: 1, righe: 0, striscia: 0 },
};
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export function crea(ren) {
  const F = THREE.HalfFloatType, fb = o => new THREE.WebGLRenderTarget(4, 4, Object.assign({ type: F, depthBuffer: false }, o));
  const A = fb({ samples: 4, depthBuffer: true }), B = fb(), a1 = fb(), a2 = fb(), b1 = fb(), b2 = fb(); A.depthTexture = new THREE.DepthTexture(4, 4); A.depthTexture.type = THREE.UnsignedIntType;
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), c2 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); q.frustumCulled = false; const sc = new THREE.Scene(); sc.add(q);
  const mat = (u, f, x) => new THREE.ShaderMaterial(Object.assign({ uniforms: u, vertexShader: VS, fragmentShader: f, depthTest: false, depthWrite: false }, x));
  const V = v => ({ value: v });
  const estrai = mat({ t: V(null), s: V(1), d: V(new THREE.Vector2()) }, 'varying vec2 v;uniform sampler2D t;uniform float s;uniform vec2 d;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec3 k=min(texture2D(t,v+d*(vec2(float(i-(i/2)*2),float(i/2))*2.-1.)).rgb,vec3(6.));float l=max(k.r,max(k.g,k.b));c+=k*max(0.,l-s)/max(l,.001);}gl_FragColor=vec4(c*.25,1.);}');
  const sfuma = mat({ t: V(null), d: V(new THREE.Vector2()) }, 'varying vec2 v;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.1964;c+=(texture2D(t,v+d*1.411).rgb+texture2D(t,v-d*1.411).rgb)*.2969;c+=(texture2D(t,v+d*3.294).rgb+texture2D(t,v-d*3.294).rgb)*.0945;c+=(texture2D(t,v+d*5.176).rgb+texture2D(t,v-d*5.176).rgb)*.0104;gl_FragColor=vec4(c,1.);}');
  // sfondo: disco di fuoco più scia orizzontale; chi è a fuoco non sbava su chi non lo è
  const fuoco = mat({ t: V(null), z: V(null), n: V(.1), f: V(600), m: V(5), sf: V(1), mo: V(new THREE.Vector2()), asp: V(2) }, 'varying vec2 v;uniform sampler2D t,z;uniform float n,f,m,sf,asp;uniform vec2 mo;float D(vec2 p){float d=texture2D(z,p).x;return n*f/(f-d*(f-n));}float K(float d){return smoothstep(m*1.2+3.2,m*2.6+11.,d)+.5*(1.-smoothstep(m*.18,m*.42,d));}void main(){float k=K(D(v));vec3 c=texture2D(t,v).rgb;if(k<.015){gl_FragColor=vec4(c,1.);return;}float w=1.;float g=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));for(int i=0;i<18;i++){float a=float(i)*2.39996+g*6.283,r=sqrt((float(i)+.5)/18.);vec2 o=vec2(cos(a)/asp,sin(a))*r*.0085*sf*k+mo*k*((float(i)+g)/18.-.5);vec2 p=v+o;float kk=K(D(p));float x=max(.02,smoothstep(0.,.35,kk));c+=min(texture2D(t,p).rgb,vec3(5.))*x;w+=x;}gl_FragColor=vec4(c/w,1.);}');
  const FIN = p => `varying vec2 v;uniform sampler2D t,b,c;uniform vec2 px;uniform float ch,es,sa,co,vi,gr,cr,ri,st,T;uniform vec3 om,lu;
  float R(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+T)*43758.5453);}
  vec3 L(vec2 p){${p ? `vec3 m[4];vec3 s[4];for(int k=0;k<4;k++){m[k]=vec3(0.);s[k]=vec3(0.);}for(int j=0;j<=3;j++)for(int i=0;i<=3;i++){vec2 o=vec2(float(i),float(j));for(int k=0;k<4;k++){vec2 q=o*vec2(k==0||k==2?1.:-1.,k<2?1.:-1.);vec3 x=min(texture2D(t,p+q*px*1.35).rgb,vec3(3.));m[k]+=x;s[k]+=x*x;}}float W=0.;vec3 o=vec3(0.);for(int k=0;k<4;k++){m[k]/=16.;vec3 y=abs(s[k]/16.-m[k]*m[k]);float w=1./(1.+pow(900.*(y.r+y.g+y.b),4.));w=max(w,1e-5);o+=m[k]*w;W+=w;}return o/W;` : 'return texture2D(t,p).rgb;'}}
  void main(){vec2 p=v,d=p-.5;if(ri>0.){p.x+=(R(vec2(floor(p.y*240.),1.))-.5)*.0011;}
   vec3 x=L(p);if(cr>0.){vec2 o=d*dot(d,d)*cr*14.;x.r=texture2D(t,p+o).r;x.b=texture2D(t,p-o).b;}
   vec3 B1=texture2D(b,p).rgb,B2=texture2D(c,p).rgb;x+=(B1*.6+B2*.8)*ch;
   if(st>0.){vec3 s=vec3(0.);for(int i=-7;i<=7;i++)s+=texture2D(c,p+vec2(float(i)*.028,0.)).rgb*(1.-abs(float(i))/8.);x+=s*vec3(1.,.72,.42)*st*.07;}
   gl_FragColor=vec4(x*es,1.);
   #include <tonemapping_fragment>
   x=gl_FragColor.rgb;x=pow(max(x,0.),vec3(1./2.2));
   float l=dot(x,vec3(.299,.587,.114));x=mix(vec3(l),x,sa);x=(x-.5)*co+.5;x=x*mix(vec3(1.),lu,smoothstep(.25,.9,l))+om*(1.-smoothstep(0.,.55,l));
   x*=1.-vi*smoothstep(.16,.62,dot(d,d)*1.35);
   if(ri>0.){x*=.965+.035*sin(p.y*px.y*0.+gl_FragCoord.y*3.14159*.66);x*=.985+.015*sin(T*31.);}
   x+=(R(gl_FragCoord.xy)-.5)*gr*(1.15-l*.6);gl_FragColor=vec4(clamp(x,0.,1.),1.);}`;
  const fine = [0, 1].map(p => mat({ t: V(null), b: V(null), c: V(null), px: V(new THREE.Vector2()), ch: V(0), es: V(1), sa: V(1), co: V(1), vi: V(0), gr: V(0), cr: V(0), ri: V(0), st: V(0), T: V(0), om: V(new THREE.Vector3()), lu: V(new THREE.Vector3(1, 1, 1)) }, FIN(p), { toneMapped: true }));
  let S = STILI.cinema, w = 4, h = 4;
  const passa = (m, dove) => { q.material = m; ren.setRenderTarget(dove); ren.render(sc, c2); };
  const nebbia = (da, x, y) => { sfuma.uniforms.t.value = da.texture; sfuma.uniforms.d.value.set(1 / x.width, 0); passa(sfuma, x); sfuma.uniforms.t.value = x.texture; sfuma.uniforms.d.value.set(0, 1 / x.height); passa(sfuma, y); };
  return {
    stile(n) { S = STILI[n] || S; },
    misura(W, H) { w = Math.max(4, W | 0); h = Math.max(4, H | 0); A.setSize(w, h); B.setSize(w, h); [a1, a2].forEach(r => r.setSize(w >> 2, h >> 2)); [b1, b2].forEach(r => r.setSize(w >> 4, h >> 4)); },
    // fuocoM = metri dalla camera al cane; moto = scia dello sfondo in frazioni di schermo
    disegna(scena, cam, fuocoM, mx, my, t) {
      ren.setRenderTarget(A); ren.render(scena, cam);
      const u = fuoco.uniforms; u.t.value = A.texture; u.z.value = A.depthTexture; u.n.value = cam.near; u.f.value = cam.far; u.m.value = fuocoM; u.sf.value = S.sfoca; u.asp.value = w / h; u.mo.value.set(mx * S.mosso, my * S.mosso); passa(fuoco, B);
      estrai.uniforms.t.value = B.texture; estrai.uniforms.s.value = S.soglia; estrai.uniforms.d.value.set(1 / w, 1 / h); passa(estrai, a1); nebbia(a1, a2, a1); nebbia(a1, b1, b2); nebbia(b2, b1, b2);
      const m = fine[S.pittura], f = m.uniforms; f.t.value = B.texture; f.b.value = a1.texture; f.c.value = b2.texture; f.px.value.set(1 / w, 1 / h); f.ch.value = S.chiarore; f.es.value = S.espo; f.sa.value = S.sat; f.co.value = S.contr; f.vi.value = S.vign; f.gr.value = S.grana; f.cr.value = S.cromo; f.ri.value = S.righe; f.st.value = S.striscia; f.T.value = t % 97; f.om.value.set(...S.ombre); f.lu.value.set(...S.luci); passa(m, null);
    },
  };
}
