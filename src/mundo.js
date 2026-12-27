/* ============ 6. CENA E ILHA (mundo aberto) ============ */
await RAPIER.init();
const $ = id => document.getElementById(id), cv = $('view'), hud = $('ov'), hx = hud.getContext('2d');
const store = { get() { try { return JSON.parse(localStorage.getItem('sussurro') || '{}'); } catch { return {}; } }, set(o) { try { localStorage.setItem('sussurro', JSON.stringify(o)); } catch { } } };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const cfg = Object.assign({ sens: 1, fov: 78, vol: .7, bob: calm ? 0 : 1, skin: 0, hero: 0, grama: 1 }, store.get());
const ren = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = .86; ren.autoClear = false;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(cfg.fov, 1, .06, 1400), vs = new T.Scene(), vcam = new T.PerspectiveCamera(50, 1, .01, 5);
cam.rotation.order = 'YXZ'; scene.add(cam); scene.fog = new T.Fog(0xffffff, 90, 620);
const txt = (g, c, w, px, t, x, y, m) => { g.fillStyle = c; g.font = `${w} ${px}px ${FONT}`; g.fillText(t, x, y, m); };

/* --- relevo --- */
const LADO = 460, NC = 210, CEL = LADO / NC, MAR = 0;
const hsh = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = smooth(x - i), v = smooth(z - j); return lerp(lerp(hsh(i, j), hsh(i + 1, j), u), lerp(hsh(i, j + 1), hsh(i + 1, j + 1), u), v); };
const fbm = (x, z) => vn(x, z) * .55 + vn(x * 2.1 + 7, z * 2.1 + 3) * .28 + vn(x * 4.3 + 1, z * 4.3 + 9) * .17;
const PRACA = [0, 0, 36, 6], PISC = [-80, 38, 25, 17, 5], LAGO = [-46, -66, 25], TORRE = [70, -62, 17, 8], CAD = [-160, -34, 13, 7], PORTAS = [14, 158, 9, 21], RX = 126, RZ = 110;
const estradaY = a => 5.2 + 2.2 * Math.sin(a * 2 + .6) + 1.2 * Math.sin(a * 3);
function estrada(x, z) { const a = Math.atan2(z / RZ, x / RX), k = Math.hypot(x / RX, z / RZ), r = Math.hypot(RX * Math.cos(a), RZ * Math.sin(a)); return { d: Math.abs(k - 1) * r * .97, a }; }
const quad = (x, z, cx, cz, hx0, hz0) => Math.max(Math.abs(x - cx) - hx0, Math.abs(z - cz) - hz0);
function H0(x, z) {
  const r = Math.hypot(x, z), an = Math.atan2(z, x), borda = 196 + 16 * Math.sin(an * 3 + 1) + 10 * Math.sin(an * 7) + 34 * Math.exp(-(((an - 1.48) / .34) ** 2));
  let h = 3 + fbm(x * .013 + 4, z * .013 + 8) * 15; h += 24 * Math.exp(-(((x + 30) / 95) ** 2 + ((z + 172) / 26) ** 2)); h += 13 * Math.exp(-(((x - PORTAS[0]) / 34) ** 2 + ((z - PORTAS[1]) / 24) ** 2)); h += 9 * Math.exp(-(((x - 84) / 30) ** 2 + ((z - 50) / 26) ** 2));
  const bl = (d, y, w) => { h = lerp(y, h, smooth(clamp(d / w, 0, 1))); };
  bl(Math.hypot(x - LAGO[0], z - LAGO[1]) - LAGO[2] * .55 - 4 * Math.sin(Math.atan2(z - LAGO[1], x - LAGO[0]) * 3), -3.4, 20);
  const e = estrada(x, z); bl(e.d - 5.4, estradaY(e.a), 13);
  bl(quad(x, z, PRACA[0], PRACA[1], PRACA[2], PRACA[2]), PRACA[3], 16); bl(Math.hypot(x - TORRE[0], z - TORRE[1]) - TORRE[2], TORRE[3], 13); bl(Math.hypot(x - CAD[0], z - CAD[1]) - CAD[2], CAD[3], 12); bl(Math.hypot(x - PORTAS[0], z - PORTAS[1]) - PORTAS[2], PORTAS[3], 10);
  bl(quad(x, z, PISC[0], PISC[1], PISC[2] + 2, PISC[3] + 2), PISC[4] - .06, 12); if (quad(x, z, PISC[0], PISC[1], PISC[2] - 2.5, PISC[3] - 2.5) < 0) h = 1.2;
  return lerp(h, -9, smooth(clamp((r - borda + 26) / 44, 0, 1)));
}
const HT = new Float32Array((NC + 1) ** 2); for (let j = 0; j <= NC; j++) for (let i = 0; i <= NC; i++) HT[i + j * (NC + 1)] = H0(i * CEL - LADO / 2, j * CEL - LADO / 2);
function chao(x, z) { // altura exata do triângulo sob o ponto
  const fx = clamp((x + LADO / 2) / CEL, 0, NC - 1e-4), fz = clamp((z + LADO / 2) / CEL, 0, NC - 1e-4), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, o = i + j * (NC + 1), a = HT[o], b = HT[o + 1], c = HT[o + NC + 1], d = HT[o + NC + 2];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
const chaoN = (x, z, o = V3()) => o.set(chao(x - 1, z) - chao(x + 1, z), 2, chao(x, z - 1) - chao(x, z + 1)).normalize();
function pele(x, z) { // 0 a 1: quanto de grama cresce ali
  const h = chao(x, z), e = estrada(x, z); let g = smooth((h - 1.3) / 1.1); g *= smooth((e.d - 4.4) / 1.4); g *= smooth(quad(x, z, 0, 0, PRACA[2] - .5, PRACA[2] - .5) / 1.5); g *= smooth(quad(x, z, PISC[0], PISC[1], PISC[2] - .5, PISC[3] - .5) / 1.5); g *= smooth((Math.hypot(x - TORRE[0], z - TORRE[1]) - 12.5) / 2);
  g *= smooth((Math.abs(x - trilha(z)) - (z > 38 && z < 158 ? .9 : -9)) / .8); return g;
}
function trilha(z) { return 14 * smooth((z - 36) / 120) + Math.sin(z * .07) * 5 * smooth((z - 36) / 20) * smooth((158 - z) / 20); }

/* --- física --- */
const G1 = 1, G2 = 2, G3 = 4, grp = (m, f) => (m << 16 | f) >>> 0, fis = new RAPIER.World({ x: 0, y: -13, z: 0 }); fis.timestep = 1 / 60;
const FIXO = fis.createRigidBody(RAPIER.RigidBodyDesc.fixed()), colFixo = (d, x, y, z, q) => { d.setTranslation(x, y, z).setCollisionGroups(grp(G1, 0xffff)).setFriction(.8); if (q) d.setRotation(q); return fis.createCollider(d, FIXO); };
const hitN = V3(), _ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }); let hitCol = null;
function rayBoxes(o, d, max, menos) { // raio contra terreno, construções e objetos
  _ray.origin.x = o.x; _ray.origin.y = o.y; _ray.origin.z = o.z; _ray.dir.x = d.x; _ray.dir.y = d.y; _ray.dir.z = d.z; const h = fis.castRayAndGetNormal(_ray, max, true, undefined, grp(0xffff, G1 | G2), undefined, menos || undefined); if (!h) { hitCol = null; return Infinity; }
  hitCol = h.collider; hitN.set(h.normal.x, h.normal.y, h.normal.z); return h.timeOfImpact ?? h.toi;
}
const los = (a, b) => { const d = b.clone().sub(a), L = d.length(); d.divideScalar(L || 1); return rayBoxes(a, d, L - .05) === Infinity; };
const piso = (x, y, z) => { const t = rayBoxes({ x, y, z }, { x: 0, y: -1, z: 0 }, 90); return t === Infinity ? chao(x, z) : y - t; };

/* --- terreno --- */
const vento = { t: { value: 0 }, c: { value: new T.Vector2() }, f: { value: 1 } };
const RUIDO = `float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}`;
const mapaT = (() => { const n = NC + 1, a = new Uint16Array(n * n * 4), f = T.DataUtils.toHalfFloat; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = i + j * n, x = i * CEL - LADO / 2, z = j * CEL - LADO / 2; a[o * 4] = f(HT[o]); a[o * 4 + 1] = f(pele(x, z)); a[o * 4 + 2] = f(fbm(x * .03, z * .03)); a[o * 4 + 3] = f(1); } const t = new T.DataTexture(a, n, n, T.RGBAFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; })();
{
  const n = NC + 1, pos = new Float32Array(n * n * 3), nor = new Float32Array(n * n * 3), idx = new Uint32Array(NC * NC * 6), q = V3(); let k = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = i + j * n, x = i * CEL - LADO / 2, z = j * CEL - LADO / 2; pos.set([x, HT[o], z], o * 3); chaoN(x, z, q); nor.set([q.x, q.y, q.z], o * 3); }
  for (let j = 0; j < NC; j++) for (let i = 0; i < NC; i++) { const o = i + j * n; idx.set([o, o + n, o + 1, o + 1, o + n, o + n + 1], k); k += 6; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setIndex(new T.BufferAttribute(idx, 1));
  const m = new T.MeshStandardMaterial({ roughness: .95 }); m.customProgramCacheKey = () => 'solo';
  m.onBeforeCompile = s => {
    s.uniforms.uM = { value: mapaT }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform sampler2D uM;${RUIDO}`).replace('#include <color_fragment>', `
      vec2 w=vW.xz;float g=texture2D(uM,(w/${LADO.toFixed(1)}+.5)*${(NC / (NC + 1)).toFixed(6)}+${(.5 / (NC + 1)).toFixed(6)}).g;float a=vn(w*.06),b=vn(w*.5),c=vn(w*3.);
      vec3 ve=mix(vec3(.045,.15,.075),vec3(.105,.225,.07),a);ve=mix(ve,vec3(.21,.23,.06),smoothstep(.62,.95,vn(w*.021+9.))*.6);ve*=.84+.22*b+.12*c;
      vec3 ar=vec3(.62,.50,.33)*(.9+.12*b+.08*c);ar=mix(ar*.62,ar,smoothstep(-.4,.9,vW.y));
      float an=atan(w.y/${RZ.toFixed(1)},w.x/${RX.toFixed(1)}),kk=length(w/vec2(${RX.toFixed(1)},${RZ.toFixed(1)})),rr=length(vec2(${RX.toFixed(1)}*cos(an),${RZ.toFixed(1)}*sin(an))),de=(kk-1.)*rr*.97;
      vec3 co=ar;float as=1.-smoothstep(4.1,4.35,abs(de));vec3 pi=vec3(.085,.115,.135)*(.92+.16*c);float fx=smoothstep(.06,.09,abs(abs(de)-3.75))<.5?1.:0.;fx=max(fx,(abs(de)<.08&&fract(an*52.)<.5)?1.:0.);pi=mix(pi,vec3(.78,.47,.12),fx*.9);
      co=mix(co,ve,smoothstep(.12,.6,g+(b-.5)*.25));co=mix(co,pi,as*step(.9,vW.y));diffuseColor.rgb=co;`);
  };
  const o = new T.Mesh(g, m); o.receiveShadow = true; scene.add(o); fis.createCollider(RAPIER.ColliderDesc.trimesh(pos, idx).setCollisionGroups(grp(G1, 0xffff)).setFriction(.9), FIXO);
}

/* --- grama: um só desenho que acompanha a câmera --- */
const gramas = [[70000, 14.5, 1], [50000, 46, 1.9]].map(([N0, R, esc]) => {
  const g = new T.InstancedBufferGeometry(), a = new Float32Array(N0 * 4); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -.8, .4, 0, .8, .4, 0, -.5, .75, 0, .5, .75, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6]);
  for (let i = 0; i < N0; i++) a.set([Math.random() * R * 2, Math.random() * R * 2, Math.random(), Math.random() * 6.283], i * 4); g.setAttribute('aO', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = N0;
  const m = new T.MeshLambertMaterial({ side: T.DoubleSide }); m.customProgramCacheKey = () => 'grama' + R;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uM: { value: mapaT }, uT: vento.t, uC: vento.c, uF: vento.f });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aO;uniform sampler2D uM;uniform float uT,uF;uniform vec2 uC;varying vec3 vG;${RUIDO}`).replace('#include <beginnormal_vertex>', `
      vec2 w=uC+mod(aO.xy-uC,${(R * 2).toFixed(1)})-${R.toFixed(1)};vec4 mp=texture2D(uM,(w/${LADO.toFixed(1)}+.5)*${(NC / (NC + 1)).toFixed(6)}+${(.5 / (NC + 1)).toFixed(6)});
      float ds=length(w-uC),vi=step(aO.z*.9+.06,mp.g)*(1.-smoothstep(${(R * .62).toFixed(1)},${R.toFixed(1)},ds))${esc > 1 ? '*smoothstep(7.,12.5,ds)' : ''},tf=vn(w*.35),al=vi*(.13+.2*aO.z+.3*tf*tf),lg=(.0085+.008*fract(aO.z*17.))*${esc.toFixed(1)};
      float rj=sin(uT*1.5+w.x*.22+w.y*.16)*.5+sin(uT*3.1+w.x*.7-w.y*.4)*.22;vec2 dv=vec2(cos(aO.w),sin(aO.w));vec3 objectNormal=normalize(vec3(dv.y*.35,1.,-dv.x*.35));`).replace('#include <begin_vertex>', `
      float t=position.y;vec2 cu=(vec2(-dv.y,dv.x)*(.16+.2*fract(aO.z*7.))+vec2(.5,.3)*rj*uF*.34)*t*t*al*1.6;vec3 transformed=vec3(w.x+dv.x*position.x*lg*(1.+ds*.05)+cu.x,mp.r-.03+t*al,w.y+dv.y*position.x*lg*(1.+ds*.05)+cu.y);
      vec3 b1=mix(vec3(.045,.15,.075),vec3(.105,.225,.07),vn(w*.06));b1=mix(b1,vec3(.21,.23,.06),smoothstep(.62,.95,vn(w*.021+9.))*.6);vG=mix(b1*.62,b1*1.9+vec3(.02,.035,.0),t)*(.86+.28*fract(aO.z*31.));`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <color_fragment>', 'diffuseColor.rgb=vG;').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');
  };
  const o = new T.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; o.N0 = N0; scene.add(o); return o;
});

/* --- água --- */
const aguaM = new T.MeshStandardMaterial({ color: 0x2f8fa0, roughness: .12, metalness: .1, transparent: true, opacity: .86 }); aguaM.customProgramCacheKey = () => 'agua';
aguaM.onBeforeCompile = s => {
  s.uniforms.uT = vento.t; s.uniforms.uM = { value: mapaT }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform float uT;uniform sampler2D uM;${RUIDO}`).replace('#include <color_fragment>', `vec2 w=vW.xz;float pr=9.;vec2 uv=w/${LADO.toFixed(1)}+.5;if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.)pr=vW.y-texture2D(uM,uv).r;
    float f=clamp(pr/5.,0.,1.);diffuseColor.rgb=mix(vec3(.16,.62,.60),vec3(.02,.22,.36),f);float es=smoothstep(.55,.0,pr-.35*vn(w*.9+uT*.25)-.12*sin(uT*.9+w.x*.05))*step(vW.y,.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.93,.90),es*.75);diffuseColor.a=mix(.62,.93,f)+es*.2;`)
    .replace('#include <normal_fragment_maps>', `vec2 p=vW.xz;float e=.12;vec2 q1=p*.55+vec2(uT*.35,uT*.2),q2=p*1.6-vec2(uT*.3,uT*.45);float n0=vn(q1)+.45*vn(q2),nx=vn(q1+vec2(e,0))+.45*vn(q2+vec2(e,0)),nz=vn(q1+vec2(0,e))+.45*vn(q2+vec2(0,e));float at=1./(1.+length(vViewPosition)*.012);normal=normalize(normal+(viewMatrix*vec4((n0-nx)*1.3*at,0.,(n0-nz)*1.3*at,0.)).xyz);`);
};
const mar = new T.Mesh(new T.CircleGeometry(1300, 64).rotateX(-Math.PI / 2), aguaM); mar.position.y = MAR; mar.receiveShadow = true; scene.add(mar); const aguas = []; // {x0,x1,z0,z1,y}
const nivelAgua = (x, z) => { for (const a of aguas) if (x > a.x0 && x < a.x1 && z > a.z0 && z < a.z1) return a.y; return MAR; };

/* --- céu, sol-ovo e hora do dia --- */
const HORAS = { dia: { topo: 0x1f78b4, meio: 0x73bfd6, hor: 0xd3e8dc, sol: 0xfff0d2, kS: 3, hs: 0xcfe6f0, hc: 0x6c8a62, kH: 1.25, dir: [-.5, .72, .3], nuv: 0xffffff, sb: 0x9fc3d8, est: 0, gema: 0xffa21e, clara: 0xfff6e6, exp: .86 }, tarde: { topo: 0x43549c, meio: 0xd98a86, hor: 0xffcf94, sol: 0xffa868, kS: 2.9, hs: 0xd7b3c8, hc: 0x75705c, kH: 1.05, dir: [-.78, .3, .32], nuv: 0xffd9bd, sb: 0xb0789a, est: .12, gema: 0xff8a1c, clara: 0xffe6cf, exp: .88 }, noite: { topo: 0x070f2a, meio: 0x17305c, hor: 0x3d6d8c, sol: 0xa9c6ff, kS: 1.05, hs: 0x7195cc, hc: 0x33485a, kH: 1.25, dir: [-.42, .66, .42], nuv: 0x5f7da8, sb: 0x1d2f55, est: 1, gema: 0xe8c078, clara: 0xb9cbe6, exp: .95 } };
const ceuU = { topo: { value: new T.Color() }, meio: { value: new T.Color() }, hor: { value: new T.Color() }, est: { value: 0 }, uT: vento.t };
const ceu = new T.Mesh(new T.SphereGeometry(1000, 32, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: ceuU, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform vec3 topo,meio,hor;uniform float est,uT;float h3(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5);}void main(){vec3 n=normalize(d);float y=n.y;vec3 c=mix(hor,meio,smoothstep(-.02,.24,y));c=mix(c,topo,smoothstep(.16,.8,y));vec3 g=floor(n*170.);float s=step(.9965,h3(g))*smoothstep(.05,.3,y);c+=est*s*(.5+.5*sin(uT*2.+h3(g+3.)*40.));gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); ceu.renderOrder = -9; ceu.frustumCulled = false; scene.add(ceu);
const hemi = new T.HemisphereLight(0xffffff, 0xffffff, 1); scene.add(hemi); const sun = new T.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 1, far: 260 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .05; scene.add(sun, sun.target); const SUN = V3(0, 1, 0);
const vHemi = new T.HemisphereLight(0xb9d2da, 0x5a5566, 1.3), vSun = new T.DirectionalLight(0xffe8d0, 2.5), vFlash = new T.PointLight(0xffb060, 0, 3); vs.add(vHemi, vSun, vFlash); vFlash.position.set(.1, -.05, -.7);
const wFlash = new T.PointLight(0xffb060, 0, 14); scene.add(wFlash); const LUZ = Array.from({ length: 4 }, () => { const l = new T.PointLight(0xffd9a0, 0, 16, 1.6); scene.add(l); return l; });
const ovo = new T.Group(); { const s = new T.Shape(), n = 90; for (let i = 0; i <= n; i++) { const a = i / n * 6.283, q = 62 + Math.sin(a * 3 + 1) * 6.5 + Math.sin(a * 5) * 3.2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } const b = o => new T.MeshBasicMaterial({ fog: false, toneMapped: false, depthWrite: false, ...o }), cl = new T.Mesh(new T.ShapeGeometry(s), b({})), gm = new T.Mesh(new T.CircleGeometry(27, 48), b({})), br = new T.Mesh(new T.CircleGeometry(6, 24), b({ color: 0xffffff, transparent: true, opacity: .55 })); br.scale.set(1.5, .8, 1); br.rotation.z = .7; br.position.set(-10, 12, .4); gm.position.z = .2; [cl, gm, br].forEach((m, i) => { m.renderOrder = -8 + i; ovo.add(m); }); ovo.cl = cl; ovo.gm = gm; scene.add(ovo); }
/* nuvens: bolhas gordas e lentas */
const nuvU = { a: { value: new T.Color() }, b: { value: new T.Color() }, f: { value: new T.Color() } }; const nuvens = new T.Group(); {
  const m = new T.ShaderMaterial({ fog: false, uniforms: nuvU, vertexShader: 'varying float y;varying vec3 n;varying float z;void main(){vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;n=normalize(mat3(instanceMatrix)*normal);\n#else\nn=normal;\n#endif\nvec4 w=modelMatrix*p;y=p.y;z=length(w.xyz-cameraPosition);gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'varying float y;varying vec3 n;varying float z;uniform vec3 a,b,f;void main(){float k=clamp(n.y*.5+.5,0.,1.)*.75+clamp(y/22.,0.,1.)*.25;vec3 c=mix(b,a,smoothstep(.2,.85,k));c=mix(c,f,clamp((z-300.)/900.,0.,.65));gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const M4 = new T.Matrix4(), g = new T.IcosahedronGeometry(1, 3); for (let i = 0; i < 15; i++) { const n = 9, o = new T.InstancedMesh(g, m, n), a = i / 15 * 6.283 + hsh(i, 1), R = 300 + hsh(i, 2) * 430, k = .8 + hsh(i, 3) * 1.1; for (let j = 0; j < n; j++) { const u = j / (n - 1) * 2 - 1, r = (17 - Math.abs(u) * 11) * (.8 + hsh(i, j + 5) * .4); o.setMatrixAt(j, M4.makeScale(r, r * .8, r * .85).setPosition(u * 46, r * .55 + hsh(j, i) * 3, (hsh(i + 9, j) - .5) * 15)); } o.position.set(Math.cos(a) * R, 105 + hsh(i, 4) * 100, Math.sin(a) * R); o.rotation.y = hsh(i, 6) * 6; o.scale.setScalar(k); o.frustumCulled = false; nuvens.add(o); } scene.add(nuvens);
}
let horaAtual = ''; function hora(h) {
  const q = HORAS[h] || HORAS.dia; horaAtual = h; ceuU.topo.value.set(q.topo); ceuU.meio.value.set(q.meio); ceuU.hor.value.set(q.hor); ceuU.est.value = q.est; hemi.color.set(q.hs); hemi.groundColor.set(q.hc); hemi.intensity = q.kH; sun.color.set(q.sol); sun.intensity = q.kS; SUN.set(...q.dir).normalize(); scene.fog.color.set(q.hor).lerp(cc0.set(q.meio), .35); nuvU.a.value.set(q.nuv); nuvU.b.value.set(q.sb); nuvU.f.value.set(q.meio); ovo.gm.material.color.set(q.gema); ovo.cl.material.color.set(q.clara); ren.toneMappingExposure = q.exp; vSun.color.set(q.sol); vSun.intensity = Math.max(.9, q.kS * .85); vHemi.color.set(q.hs); vHemi.intensity = Math.max(.8, q.kH);
  const es = new T.Scene(), m = ceu.material.clone(); m.uniforms = { ...ceuU }; es.add(new T.Mesh(new T.SphereGeometry(50, 24, 24), m)); const add = (x, y, z, w, h1, c, k) => { const p = new T.Mesh(new T.PlaneGeometry(w, h1), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); es.add(p); }, k = q.kS / 3; add(SUN.x * 30, SUN.y * 30, SUN.z * 30, 9, 9, q.sol, 14 * k); add(14, 24, -6, 16, 5, 0xffffff, 2.4 * k); const ch = new T.Mesh(new T.CircleGeometry(48, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color(0x3f6b45).multiplyScalar(k) })); ch.position.y = -7; es.add(ch);
  const pm = new T.PMREMGenerator(ren), e = pm.fromScene(es, .02).texture; pm.dispose(); scene.environment?.dispose(); scene.environment = vs.environment = e; for (const f of luzNoite) f.material.color.set(h === 'noite' ? f.on : f.off);
}
const cc0 = new T.Color(), luzNoite = []; // janelas e lâmpadas que acendem à noite

/* --- lugares --- */
const cena = new T.Group(); scene.add(cena); const PI = Math.PI, luzes = [], giram = [], portas = [];
const azul = (N, base, junta, n, l = 3) => canvasTex(N, N, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = `rgba(${Math.random() < .5 ? 0 : 255},255,255,${Math.random() * .05})`; g.fillRect(i * w / n, j * h / n, w / n, h / n); } g.fillStyle = junta; for (let i = 0; i < n; i++) { g.fillRect(i * w / n, 0, l, h); g.fillRect(0, i * h / n, w, l); } });
const TXA = azul(512, '#ffffff', 'rgba(10,60,70,.34)', 8, 3), TXC = azul(512, '#ffffff', 'rgba(8,16,22,.36)', 1, 3), TXM = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(40,20,10,${Math.random() * .12})`; g.fillRect(0, Math.random() * h, w, 1 + Math.random() * 3); } g.fillStyle = 'rgba(30,14,8,.5)'; for (let i = 0; i < 4; i++) g.fillRect(0, i * 64, w, 3); });
const fosco = (c, map, esc = 4, r = .78) => { const m = new T.MeshStandardMaterial({ color: c, roughness: r, map: map || null }); m.esc = map ? esc : 0; return m; };
const MT = { ard: fosco(0x4d6572, TXC, 4), pet: fosco(0x2f5560, TXC, 3), ame: fosco(0x5b4560, TXC, 3), con: fosco(0x8b989a, TXC, 3.6), mos: fosco(0xd9982b), cor: fosco(0xd9736a), mal: fosco(0x7f76a6), azu: fosco(0x54b5b0, TXA, 2, .25), azc: fosco(0xa5d6cc, TXA, 2, .3), mad: fosco(0xb27a48, TXM, 2), ter: fosco(0x7a5238), gra: fosco(0x3d7a3c), esc: fosco(0x23323b), cla: fosco(0xd5d8cc) };
function bl(x, y, z, w, h, d, m, ry = 0, rx = 0, rz = 0, fis1 = true) { // y é a base
  const g = new T.BoxGeometry(w, h, d); if (m.esc) { const uv = g.attributes.uv, e = m.esc; for (let f = 0; f < 6; f++) { const [a, b] = f < 2 ? [d, h] : f < 4 ? [w, d] : [w, h]; for (let i = 0; i < 4; i++) uv.setXY(f * 4 + i, uv.getX(f * 4 + i) * a / e, uv.getY(f * 4 + i) * b / e); } }
  const o = new T.Mesh(g, m); o.position.set(x, y + h / 2, z); o.rotation.set(rx, ry, rz, 'YXZ'); cena.add(o); if (fis1) colFixo(RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2), x, y + h / 2, z, o.quaternion); return o;
}
const cil = (x, y, z, r1, r2, h, m, seg = 20, f = true) => { const o = new T.Mesh(new T.CylinderGeometry(r1, r2, h, seg), m); o.position.set(x, y + h / 2, z); cena.add(o); if (f) colFixo(RAPIER.ColliderDesc.cylinder(h / 2, Math.max(r1, r2)), x, y + h / 2, z); return o; };
function escada(x, y, z, w, alt, comp, m, ry = 0) { // degraus visíveis, rampa na física; sobe para -Z local
  const n = Math.round(alt / .3), g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; for (let i = 0; i < n; i++) { const o = new T.Mesh(new T.BoxGeometry(w, alt / n * (i + 1), comp / n), m); o.position.set(0, alt / n * (i + 1) / 2, -comp / n * (i + .5)); g.add(o); } cena.add(g);
  const L = Math.hypot(comp, alt), a = Math.atan2(alt, comp), q = new T.Quaternion().setFromEuler(new T.Euler(a, ry, 0, 'YXZ')), c = V3(0, alt / 2, -comp / 2).add(V3(0, -.1, 0).applyEuler(new T.Euler(a, 0, 0))).applyAxisAngle(V3(0, 1, 0), ry); colFixo(RAPIER.ColliderDesc.cuboid(w / 2, .1, L / 2), x + c.x, y + c.y, z + c.z, q);
}
function placaTxt(x, y, z, ry, w, h, t, cor = '#e9efe6') { const tx = canvasTex(w * 90 | 0, h * 90 | 0, (g, W2, H2) => { g.fillStyle = COR.gema; g.beginPath(); g.arc(H2 * .3, H2 * .55, H2 * .13, 0, 7); g.fill(); txt(g, cor, 300, H2 * .74, t, H2 * .55, H2 * .76, W2 - H2 * .6); }), m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: tx, transparent: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -3 })); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); }
const lampM = (on, off) => { const f = { on: new T.Color(on).multiplyScalar(1.6), off: new T.Color(off), material: new T.MeshBasicMaterial({ color: off }) }; luzNoite.push(f); return f.material; }, LP = lampM(0xffd9a0, 0xe9ddc0), LJ = lampM(0xffb86a, 0x34505a);
{ /* praça de construção */
  const Y = 6, h = PRACA[2]; bl(0, Y - .6, 0, h * 2, .64, h * 2, MT.ard); for (const s of [-1, 1]) { bl(0, Y - .55, s * h, h * 2 + .8, .66, .4, MT.mos); bl(s * h, Y - .55, 0, .4, .66, h * 2 + .8, MT.mos); }
  const y = Y + .04; bl(-22, y, -28, 16, 5, .4, MT.pet); bl(-29.8, y, -23.6, .4, 5, 8.4, MT.pet); bl(-14.2, y, -23.6, .4, 5, 8.4, MT.pet); bl(-22, y + 5, -23.8, 16.6, .35, 9, MT.mos); for (const q of [-26, -22, -18]) bl(q, y + 4.86, -23.6, 1.6, .1, .3, LP, 0, 0, 0, false); luzes.push([-22, y + 4.4, -23.6]);
  bl(24, y, -26, 14, 3, 11, MT.ame); escada(24, y, -16.4, 4, 3, 4.1, MT.mal, 0); bl(18.2, y + 3, -26, 2.4, 3.2, 11, MT.ame); bl(33.4, y, -4, 1.4, 7, 14, MT.con); bl(33.4, y, 12, 1.4, 4, 8, MT.con); placaTxt(32.68, y + 3.4, -4, -PI / 2, 11, 2.2, 'silêncio');
  bl(-31, y, 8, 5, 1.4, 5, MT.cor); bl(-31, y, 14.5, 5, 2.8, 5, MT.mos); bl(-31, y, 21, 5, 4.2, 5, MT.mal); const rp = bl(8, y + .86, 24, 6, .3, 10, MT.cor, PI / 2, -.24); rp.castShadow = true;
}
{ /* piscinas */
  const [X, Z, a, b, y] = PISC, ix = 20, iz = 12; for (const s of [-1, 1]) { bl(X, 0, Z + s * (iz + (b - iz) / 2), a * 2, y, b - iz, MT.azc); bl(X + s * (ix + (a - ix) / 2), 0, Z, a - ix, y, iz * 2, MT.azc); } bl(X, 0, Z, ix * 2, 2.1, iz * 2, MT.azu); bl(X - 14, 2.1, Z, 12, 2, iz * 2, MT.azu); for (let i = 0; i < 4; i++) bl(X - 7.6 + i * .8, 2.1, Z, .8, 1.6 - i * .4, iz * 2, MT.azu);
  aguas.push({ x0: X - ix, x1: X + ix, z0: Z - iz, z1: Z + iz, y: 4.55 }); const ag = new T.Mesh(new T.PlaneGeometry(ix * 2, iz * 2).rotateX(-PI / 2), new T.MeshStandardMaterial({ color: 0x3fbdb8, transparent: true, opacity: .5, roughness: .06, metalness: .1, depthWrite: false })); ag.position.set(X, 4.55, Z); ag.receiveShadow = true; scene.add(ag);
  for (let i = 0; i < 6; i++) { const x = X - 20 + i * 8; bl(x, y, Z - b + 1.4, 1, 5.5, 1, MT.azc); if (i < 5) bl(x + 4, y + 4.4, Z - b + 1.4, 7, 1.1, .8, MT.azc); } bl(X, y + 5.5, Z - b + 1.4, 42, .5, 1.6, MT.azu); for (const q of [-1, 1]) bl(X + 8 * q, y, Z + b - 1.6, .8, 4.2, .8, MT.azc); bl(X, y + 4.2, Z + b - 1.6, 17.6, .8, .8, MT.azu);
  const n = 22; let px, py, pz; for (let i = 0; i <= n; i++) { const t = i / n, an = 2.2 + t * 6.6, r = 5.2, x = X + 21 + Math.cos(an) * r - t * 5, z = Z + Math.sin(an) * r, yy = y + 7.6 - t * 7.6; if (i) { const dx = x - px, dz = z - pz, L = Math.hypot(dx, dz), ry = Math.atan2(-dx, -dz), rx = Math.atan2(yy - py, L); const q = Math.hypot(L, yy - py) + .25, e = new T.Euler(rx, ry, 0, 'YXZ'), cx = (x + px) / 2, cy = (yy + py) / 2, cz = (z + pz) / 2; for (const [ox, oy, w, h] of [[0, 0, 1.7, .14], [-.85, .3, .14, .7], [.85, .3, .14, .7]]) { const o = V3(ox, oy, 0).applyEuler(e), k = bl(cx + o.x, cy + o.y - h / 2, cz + o.z, w, h, q, MT.cor, ry, rx); k.castShadow = true; } if (i % 5 === 1) cil(cx, y - 1, cz, .14, .14, cy - y + .8, MT.cla, 10); } px = x; py = yy; pz = z; }
  { const x = X + 21 + Math.cos(2.2) * 5.2, z = Z + Math.sin(2.2) * 5.2; bl(x - .2, y + 7.3, z + 1.8, 2.6, .25, 3, MT.mos); escada(x - .2 + 0, y, z + 13.2, 1.6, 7.5, 9.9, MT.mos, 0); }
  luzes.push([X, y + 4, Z - 14], [X, y + 4, Z + 14]);
}
{ /* torre: seis lajes abertas, escada em ziguezague */
  const [X, Z, , y] = TORRE, w = 18, d = 14, F = 3.6; bl(X, y - .5, Z, w + 3, .55, d + 3, MT.ard); for (let k = 0; k <= 6; k++) { const Y = y + k * F; if (k) { bl(X + 2.1, Y - .3, Z, w - 4.2, .36, d, MT.con); bl(X - 6.9, Y - .3, Z - d / 2 + .9, 4.2, .36, 1.8, MT.con); bl(X - 6.9, Y - .3, Z + d / 2 - .9, 4.2, .36, 1.8, MT.con); }
    if (k < 6) { for (const [cx, cz] of [[-8.5, -6.5], [8.5, -6.5], [-8.5, 6.5], [8.5, 6.5], [0, 6.5], [0, -6.5]]) bl(X + cx, Y, Z + cz, .8, F - .3, .8, MT.con); escada(X - 7.9, Y + .05, Z + 5.2, 1.9, F / 2, 5, MT.pet, 0); bl(X - 6.9, Y + F / 2 - .25, Z - .7, 4.2, .3, 1.9, MT.con); escada(X - 5.9, Y + F / 2 + .05, Z + .25, 1.9, F / 2 - .05, 5, MT.pet, PI); }
    if (k) { const p = k === 6 ? 1 : .9; bl(X + 8.85, Y, Z, .25, p, d, k === 6 ? MT.mos : MT.ame); bl(X + 2.1, Y, Z - d / 2 + .12, w - 4.2, p, .25, k === 6 ? MT.mos : MT.ame); bl(X + 2.1, Y, Z + d / 2 - .12, w - 4.2, p, .25, k === 6 ? MT.mos : MT.ame); bl(X - 8.9, Y, Z, .2, p, d, k === 6 ? MT.mos : MT.ame); }
    if (k < 6) { bl(X + 4, Y, Z + (k % 2 ? -1 : 1) * 2, 7, F - .3, .25, [MT.cor, MT.mal, MT.azu][k % 3]); bl(X + 3, Y + F - .36, Z, 5, .06, .25, LJ, 0, 0, 0, false); } }
  const T0 = y + 6 * F; cil(X + 6, T0, Z - 4, .12, .12, 7, MT.esc, 8); cil(X + 6, T0 + 7, Z - 4, .3, .3, .5, LJ, 12, false); placaTxt(X + 9.03, y + 5 * F + .4, Z, PI / 2, 10, 2, 'sussurro'); luzes.push([X + 3, y + 3, Z], [X + 3, T0 + 2, Z]);
}
{ /* cadeira de gigante e livros para subir */
  const [X, Z, , y] = CAD, m = MT.cor; for (const [a, b] of [[-3.5, -3.5], [3.5, -3.5]]) bl(X + a, y - 1, Z + b, 1, 17, 1, m); for (const [a, b] of [[-3.5, 3.5], [3.5, 3.5]]) bl(X + a, y - 1, Z + b, 1, 8, 1, m); bl(X, y + 7, Z, 9, .8, 9, m); bl(X, y + 14, Z - 3.5, 8, 2, .7, m); bl(X, y + 10.6, Z - 3.5, 8, 1.1, .6, m);
  [[7.4, 1.4, 6, MT.mal], [7.6, 1.2, 5.4, MT.mos], [7.2, 1.5, 4.8, MT.azu], [7.5, 1.3, 4.2, MT.ame], [7.1, 1.3, 3.4, MT.cor]].reduce((h, [a, b, c, mm], i) => { bl(X + 8.4, y + h, Z + 1.4 + i * .35, c, b, 6.6 - i * .8, mm, i * .16 - .3); return h + b; }, 0);
}
{ /* moinhos de vento na serra */
  for (const [x, z, k] of [[-84, -166, 1], [-44, -174, 1.15], [-4, -172, 1.05], [36, -166, .95]]) { const y = chao(x, z), h = 24 * k; cil(x, y - 1, z, .45, .95, h + 1, MT.cla, 18); const g = new T.Group(); g.position.set(x, y + h + .3, z + 1.5); const cu = new T.Mesh(new T.SphereGeometry(.95, 18, 12), MT.mos); g.add(cu); for (let i = 0; i < 3; i++) { const p = new T.Group(), s = new T.Mesh(new T.CylinderGeometry(.12, .5, 11 * k, 10).scale(1, 1, .22), MT.cla); s.position.y = 5.9 * k; s.castShadow = true; p.add(s); p.rotation.z = i * 2.094; g.add(p); } scene.add(g); giram.push([g, .7 + hsh(x, z) * .4]); const nb = new T.Mesh(new T.CapsuleGeometry(.75, 1.8, 6, 14).rotateX(PI / 2), MT.cla); nb.position.set(x, y + h + .3, z); cena.add(nb); }
}
{ /* píer */
  const x0 = 176; for (let i = 0; i < 11; i++) bl(x0 + i * 4, 1.1, 8, 3.9, .25, 5, MT.mad); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) cil(x0 + i * 8, -7, 8 + s * 2.3, .2, .2, 8.9, MT.ter, 8); bl(x0 - 5.5, 1.1, 8, 9, .25, 5, MT.mad, 0, 0, .0); bl(x0 + 46, 1.1, 8, 10, .25, 14, MT.mad); luzes.push([x0 + 46, 4, 8]);
}
const FLUT = [[104, 34, 128, 13], [132, 46, 150, 9], [92, 55, 164, 11]]; for (const [x, y, z, s] of FLUT) { bl(x, y - 1.2, z, s, 1.2, s, MT.gra); bl(x, y - 3.4, z, s - .02, 2.2, s - .02, MT.ter); bl(x, y - 5.4, z, s * .72, 2, s * .72, MT.ter); bl(x, y - 6.8, z, s * .4, 1.4, s * .4, MT.ame); }
{ /* postes na estrada */
  for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI + .1, x = Math.cos(a) * (RX + 6.2), z = Math.sin(a) * (RZ + 6.2), y = chao(x, z); if (y < .6) continue; cil(x, y - .4, z, .07, .1, 5.4, MT.esc, 8); const b = bl(x - Math.cos(a) * .8, y + 4.86, z - Math.sin(a) * .8, 1.9, .1, .24, MT.esc, -a, 0, 0, false); const l = bl(x - Math.cos(a) * 1.4, y + 4.8, z - Math.sin(a) * 1.4, .8, .07, .2, LP, -a, 0, 0, false); luzes.push([x - Math.cos(a) * 1.4, y + 4.4, z - Math.sin(a) * 1.4]); }
}
/* portas soltas: cada uma leva à sua gêmea */
const corP = [MT.cor, MT.mos, MT.azu, MT.mal, MT.ame, MT.pet], vaoM = new T.MeshBasicMaterial({ color: 0x0d171d, side: T.DoubleSide });
function porta(x, y, z, ry, m) { const e = V3(Math.cos(ry), 0, -Math.sin(ry)), P1 = (k, dy, w, h, d, mt = m) => bl(x + e.x * k, y + dy, z + e.z * k, w, h, d, mt, ry); P1(-.75, 0, .16, 2.5, .34); P1(.75, 0, .16, 2.5, .34); P1(0, 2.5, 1.66, .16, .34); const v = new T.Mesh(new T.PlaneGeometry(1.36, 2.5), vaoM); v.position.set(x, y + 1.25, z); v.rotation.y = ry; scene.add(v); const f = new T.Mesh(new T.BoxGeometry(1.3, 2.4, .07), m); const n = V3(Math.sin(ry), 0, Math.cos(ry)); f.position.set(x - e.x * 1.0 + n.x * .72, y + 1.22, z - e.z * 1.0 + n.z * .72); f.rotation.y = ry + 1.15 + PI; cena.add(f); portas.push({ x, y, z, ry, n, i: portas.length }); }
{ const [X, Z, , Y] = PORTAS; for (let i = 0; i < 6; i++) { const a = PI + (i + .5) / 6 * PI; porta(X + Math.cos(a) * -6.4, Y + .02, Z + Math.sin(a) * -5.4 - 0, Math.atan2(Math.cos(a) * 6.4, Math.sin(a) * 5.4), corP[i]); }
  porta(-6, 6.06, -33, 0, corP[0]); porta(PISC[0] - 23.2, 5.02, PISC[1], PI / 2, corP[1]); porta(TORRE[0] + 5, TORRE[3] + 21.7, TORRE[1] + 3, 0, corP[2]); porta(CAD[0], CAD[3] + 7.82, CAD[1] - 2, 0, corP[3]); porta(FLUT[2][0], FLUT[2][1] + .02, FLUT[2][2] - 3, 0, corP[4]); porta(222, 1.37, 3.4, 0, corP[5]); }
function atravessa() { // passou pelo vão: sai pela gêmea
  if (P.porta > 0) { P.porta -= 1 / 60; return; } for (const d of portas) { const dx = P.p.x - d.x, dz = P.p.z - d.z; if (Math.abs(dx) > 1.6 || Math.abs(dz) > 1.6 || Math.abs(P.p.y - d.y) > 1.4) continue; const f = dx * d.n.x + dz * d.n.z, l = dx * Math.cos(d.ry) - dz * Math.sin(d.ry); if (Math.abs(l) < .62 && Math.abs(f) < .16) { const o = portas[(d.i + 6) % 12]; P.p.set(o.x + o.n.x * .75, o.y + .1, o.z + o.n.z * .75); P.pp.copy(P.p); const s = Math.hypot(P.v.x, P.v.z); P.yaw = o.ry + PI; P.v.set(o.n.x * s, 0, o.n.z * s); P.porta = .6; P.caps.setTranslation({ x: P.p.x, y: P.p.y + .9, z: P.p.z }, true); Snd.play('boost', null, .5); return; } }
}
fuse(cena); cena.children.forEach(o => { o.castShadow = o.receiveShadow = true; });

/* --- plantas e pedras --- */
{
  const M4 = new T.Matrix4(), q = new T.Quaternion(), c = new T.Color(), livre = (x, z) => pele(x, z) > .92 && estrada(x, z).d > 8 && Math.hypot(x - PORTAS[0], z - PORTAS[1]) > 14 && Math.hypot(x - CAD[0], z - CAD[1]) > 16 && Math.hypot(x - 84, z - 50) > 24 && Math.abs(x - trilha(z)) > 4;
  const A = []; for (let i = 0, k = 0; i < 6000 && A.length < 230; i++) { const x = (hsh(i, 11) - .5) * 400, z = (hsh(i, 23) - .5) * 400; if (!livre(x, z) || vn(x * .025 + 50, z * .025) < .53 || A.some(a => Math.hypot(a[0] - x, a[1] - z) < 4.6)) continue; A.push([x, z, .8 + hsh(i, 5) * .75, hsh(i, 8) < .24]); }
  for (const [x, y, z, s] of FLUT) A.push([x + s * .24, z + s * .2, .75, false, y]);
  const copa = new T.SphereGeometry(1, 19, 13); { const p = copa.attributes.position, v = V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const r = 1 + .13 * Math.sin(v.x * 5 + v.y * 3) * Math.sin(v.z * 5 + 1) + .07 * Math.sin(v.y * 9 + v.x * 4); v.multiplyScalar(r); p.setXYZ(i, v.x, v.y, v.z); } copa.computeVertexNormals(); const n = copa.attributes.normal; for (let i = 0; i < n.count; i++) { v.fromBufferAttribute(n, i).lerp(V3(p.getX(i), p.getY(i), p.getZ(i)).normalize(), .45).normalize(); n.setXYZ(i, v.x, v.y, v.z); } }
  const cm = new T.MeshLambertMaterial(); cm.customProgramCacheKey = () => 'copa'; cm.onBeforeCompile = s => { s.uniforms.uT = vento.t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;uniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;transformed.x+=sin(uT*1.3+instanceMatrix[3].x)*.035*(position.y+1.);'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO;${RUIDO}`).replace('#include <color_fragment>', '#include <color_fragment>\nfloat fo=vn(vO.xy*13.+vO.z*9.)*.6+vn(vO.zy*24.+vO.x*17.)*.4;diffuseColor.rgb*=mix(.6,1.3,smoothstep(-.9,.9,vO.y))*mix(.62,1.32,smoothstep(.25,.75,fo));'); };
  const bolas = []; for (const [x, z, s, al, y0] of A) { const y = y0 ?? chao(x, z), h = al ? 1.6 * s : 2.7 * s; if (al) bolas.push([x, y + h + 3.4 * s, z, 1.35 * s, 4 * s, x]); else for (const [a, b, e, r] of [[0, 1.7, 0, 2.1], [1.25, .9, .5, 1.35], [-1.1, 1.1, -.6, 1.5]]) bolas.push([x + a * s, y + h + b * s, z + e * s, r * s, r * s * .88, x]); }
  const cp = new T.InstancedMesh(copa, cm, bolas.length), tr1 = new T.InstancedMesh(new T.CylinderGeometry(.16, .3, 1, 8).translate(0, .5, 0), MT.ter, A.length); bolas.forEach(([x, y, z, r, ry, s], i) => { cp.setMatrixAt(i, M4.compose(V3(x, y, z), q.setFromAxisAngle(V3(0, 1, 0), i * 1.7), V3(r, ry, r))); const t = vn(s * .3, 4); cp.setColorAt(i, c.set(t > .62 ? 0x6f9a3e : t > .4 ? 0x3c7d47 : 0x357a58).offsetHSL((hsh(i, 2) - .5) * .02, 0, (hsh(i, 7) - .5) * .05)); });
  A.forEach(([x, z, s, al, y0], i) => { const y = (y0 ?? chao(x, z)) - .2, h = (al ? 2.2 : 3.4) * s + .2; tr1.setMatrixAt(i, M4.compose(V3(x, y, z), q.identity(), V3(s, h, s))); colFixo(RAPIER.ColliderDesc.cylinder(h / 2, .27 * s), x, y + h / 2, z); }); for (const o of [cp, tr1]) { o.castShadow = o.receiveShadow = true; o.computeBoundingSphere(); scene.add(o); }
  /* tulipas em faixas */
  const F = []; for (let i = -15; i <= 15; i++) for (let j = -30; j <= 30; j++) { const x = 84 + i * 1.25 + (hsh(i, j) - .5) * .3, z = 50 + j * .62 + (hsh(j, i) - .5) * .22; if (((i + 15) % 4) === 3 || Math.hypot((x - 84) / 20, (z - 50) / 19) > 1) continue; F.push([x, z, (i + 15) >> 2, .8 + hsh(i + 3, j) * .4]); }
  const ha = new T.InstancedMesh(new T.CylinderGeometry(.018, .022, .5, 5).translate(0, .25, 0), new T.MeshLambertMaterial({ color: 0x3f8a48 }), F.length), fl = new T.InstancedMesh(new T.SphereGeometry(.115, 9, 7).scale(1, 1.35, 1).translate(0, .6, 0), new T.MeshLambertMaterial(), F.length), CR = [0xd9574f, 0xe8a02c, 0x8a78c0, 0xe58a86, 0x7a3f6b, 0xe8c45a, 0xd9574f, 0x8a78c0]; F.forEach(([x, z, k, s], i) => { M4.compose(V3(x, chao(x, z) - .03, z), q.identity(), V3(s, s, s)); ha.setMatrixAt(i, M4); fl.setMatrixAt(i, M4); fl.setColorAt(i, c.set(CR[k]).offsetHSL(0, 0, (hsh(i, 1) - .5) * .08)); }); fl.castShadow = true; for (const o of [ha, fl]) { o.receiveShadow = true; o.computeBoundingSphere(); scene.add(o); }
  /* florzinhas soltas e pedras */
  const S = []; for (let i = 0; i < 9000 && S.length < 1500; i++) { const x = (hsh(i, 41) - .5) * 380, z = (hsh(i, 43) - .5) * 380; if (pele(x, z) > .9 && vn(x * .06, z * .06 + 30) > .6) S.push([x, z]); } const mi1 = new T.InstancedMesh(new T.SphereGeometry(.06, 7, 5).scale(1, .6, 1), new T.MeshLambertMaterial(), S.length); S.forEach(([x, z], i) => { mi1.setMatrixAt(i, M4.makeTranslation(x, chao(x, z) + .28 + hsh(i, 3) * .14, z)); mi1.setColorAt(i, c.set([0xe8c45a, 0xe79a97, 0xb7a8e0][i % 3])); }); mi1.computeBoundingSphere(); scene.add(mi1);
  const Rk = []; for (let i = 0; i < 4000 && Rk.length < 46; i++) { const x = (hsh(i, 61) - .5) * 410, z = (hsh(i, 67) - .5) * 410, y = chao(x, z); if (y > -.6 && y < 2.2 || (y > 14 && livre(x, z) && hsh(i, 3) < .1)) if (quad(x, z, PISC[0], PISC[1], 30, 22) > 0 && estrada(x, z).d > 9 && Math.hypot(x - 200, z - 8) > 26) Rk.push([x, y, z, .6 + hsh(i, 9) * 1.7]); } const pg = new T.IcosahedronGeometry(1, 1); { const p = pg.attributes.position; for (let i = 0; i < p.count; i++) { const k = .82 + hsh(Math.round(p.getX(i) * 9), Math.round(p.getY(i) * 9) + Math.round(p.getZ(i) * 9) * 3) * .34; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .72, p.getZ(i) * k); } pg.computeVertexNormals(); }
  const pd = new T.InstancedMesh(pg, new T.MeshStandardMaterial({ color: 0x7d8290, roughness: .9 }), Rk.length); Rk.forEach(([x, y, z, s], i) => { pd.setMatrixAt(i, M4.compose(V3(x, y + s * .15, z), q.setFromAxisAngle(V3(0, 1, 0), i), V3(s, s, s))); colFixo(RAPIER.ColliderDesc.ball(s * .78), x, y + s * .05, z); }); pd.castShadow = pd.receiveShadow = true; pd.computeBoundingSphere(); scene.add(pd);
}
fis.step(); hora('dia');
const noiteLuz = []; function respira(dt) { // tudo que se mexe sozinho no mundo
  vento.t.value = G.time; vento.c.value.set(cam.position.x, cam.position.z); ceu.position.copy(cam.position); ovo.position.copy(cam.position).addScaledVector(SUN, 760); ovo.lookAt(cam.position); nuvens.rotation.y = G.time * .0016; nuvens.position.set(cam.position.x * .6, 0, cam.position.z * .6);
  for (const [g, v] of giram) g.rotation.z += v * dt; const f = V3(0, 0, -1).applyQuaternion(cam.quaternion), k = 92 / 2048 * 4, x = Math.round((cam.position.x + f.x * 24) / k) * k, z = Math.round((cam.position.z + f.z * 24) / k) * k, y = chao(x, z); sun.target.position.set(x, y, z); sun.position.copy(sun.target.position).addScaledVector(SUN, 130);
  G.lz = (G.lz || 0) - dt; if (G.lz <= 0) { G.lz = .3; const c = cam.position, L = [...(typeof coisas === 'undefined' ? [] : [...coisas.values()].filter(q => q.t.luz && q.on).map(q => [q.g.position.x, q.g.position.y + q.t.luz * q.s, q.g.position.z, 1])), ...(horaAtual === 'noite' ? luzes : [])].map(q => [q, Math.hypot(q[0] - c.x, q[1] - c.y, q[2] - c.z)]).filter(q => q[1] < 60).sort((a, b) => a[1] - b[1]); LUZ.forEach((l, i) => { const q = L[i]; l.intensity = q ? (horaAtual === 'dia' ? 8 : 34) : 0; if (q) l.position.set(q[0][0], q[0][1], q[0][2]); }); }
}
