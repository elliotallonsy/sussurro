/* ============ 6. BASE DO MUNDO: cena, física, céu e peças de construção ============ */
await RAPIER.init();
const $ = id => document.getElementById(id), cv = $('view'), hud = $('ov'), hx = hud.getContext('2d');
const store = { get() { try { return JSON.parse(localStorage.getItem('sussurro') || '{}'); } catch { return {}; } }, set(o) { try { localStorage.setItem('sussurro', JSON.stringify(o)); } catch { } } };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const cfg = Object.assign({ sens: 1, fov: 66, vol: .7, bob: calm ? 0 : 1, skin: 0, hero: 0, cores: null, charm: 1 }, store.get()); if (!cfg.v5) { cfg.v5 = 1; if (cfg.fov === 78) cfg.fov = 66; } // 78 era o padrão antigo, aberto demais
const ren = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = .86; ren.autoClear = false;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(cfg.fov, 1, .06, 1400), vs = new T.Scene(), vcam = new T.PerspectiveCamera(50, 1, .01, 5);
cam.rotation.order = 'YXZ'; scene.add(cam); scene.fog = new T.Fog(0xffffff, 90, 620);
const txt = (g, c, w, px, t, x, y, m) => { g.fillStyle = c; g.font = `${w} ${px}px ${FONT}`; g.fillText(t, x, y, m); };

const hsh = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
const vn = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = smooth(x - i), v = smooth(z - j); return lerp(lerp(hsh(i, j), hsh(i + 1, j), u), lerp(hsh(i, j + 1), hsh(i + 1, j + 1), u), v); };
const fbm = (x, z) => vn(x, z) * .55 + vn(x * 2.1 + 7, z * 2.1 + 3) * .28 + vn(x * 4.3 + 1, z * 4.3 + 9) * .17;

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

const vento = { t: { value: 0 }, c: { value: new T.Vector2() }, f: { value: 1 } };
const RUIDO = `float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}`;
const aguas = []; // {x0,x1,z0,z1,y}
const nivelAgua = (x, z) => { for (const a of aguas) if (x > a.x0 && x < a.x1 && z > a.z0 && z < a.z1) return a.y; return MAR; };

/* --- céu, sol-ovo e hora do dia --- */
const HORAS = { dia: { topo: 0x1f78b4, meio: 0x73bfd6, hor: 0xcfe4d6, sol: 0xfff0d2, kS: 3, hs: 0xcfe6f0, hc: 0x6c8a62, kH: 1.25, dir: [-.5, .72, .3], nuv: 0xffffff, sb: 0x9fc3d8, est: 0, gema: 0xffa21e, clara: 0xfff6e6, exp: .86 }, tarde: { topo: 0x43549c, meio: 0xd98a86, hor: 0xffcf94, sol: 0xffa868, kS: 2.9, hs: 0xd7b3c8, hc: 0x75705c, kH: 1.05, dir: [-.78, .3, .32], nuv: 0xffd9bd, sb: 0xb0789a, est: .12, gema: 0xff8a1c, clara: 0xffe6cf, exp: .88 }, noite: { topo: 0x070f2a, meio: 0x17305c, hor: 0x3d6d8c, sol: 0xa9c6ff, kS: 1.05, hs: 0x7195cc, hc: 0x33485a, kH: 1.25, dir: [-.42, .66, .42], nuv: 0x5f7da8, sb: 0x1d2f55, est: 1, gema: 0xe8c078, clara: 0xb9cbe6, exp: .95 } };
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
const cc0 = new T.Color(); let horaAtual = '', escuro = 0, luzQ = null; const ESCURO = { dia: 0, tarde: .4, noite: 1 }, ccA = new T.Color(), ccB = new T.Color();
const misturaH = (a, b, t) => { const q = {}; for (const k in a) q[k] = Array.isArray(a[k]) ? a[k].map((v, i) => lerp(v, b[k][i], t)) : ['kS', 'kH', 'est', 'exp'].includes(k) ? lerp(a[k], b[k], t) : ccA.set(a[k]).lerp(ccB.set(b[k]), t).getHex(); return q; };
function pintaLuz(q) { luzQ = q; ceuU.topo.value.set(q.topo); ceuU.meio.value.set(q.meio); ceuU.hor.value.set(q.hor); ceuU.est.value = q.est; hemi.color.set(q.hs); hemi.groundColor.set(q.hc); hemi.intensity = q.kH; sun.color.set(q.sol); sun.intensity = q.kS; SUN.set(...q.dir).normalize(); scene.fog.color.set(q.hor).lerp(cc0.set(q.meio), .35); nuvU.a.value.set(q.nuv); nuvU.b.value.set(q.sb); nuvU.f.value.set(q.meio); ovo.gm.material.color.set(q.gema); ovo.cl.material.color.set(q.clara); ren.toneMappingExposure = q.exp; vSun.color.set(q.sol); vSun.intensity = Math.max(.9, q.kS * .85); vHemi.color.set(q.hs); vHemi.intensity = Math.max(.8, q.kH); for (const f of luzNoite) f.material.color.set(escuro > .5 ? f.on : f.off); }
function reflexo(q) { // reflexos do céu nos materiais
  const es = new T.Scene(), m = ceu.material.clone(); m.uniforms = { ...ceuU }; const esf = new T.SphereGeometry(50, 24, 24); es.add(new T.Mesh(esf, m)); const add = (x, y, z, w, h1, c, k) => { const p = new T.Mesh(new T.PlaneGeometry(w, h1), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); es.add(p); }, k = q.kS / 3; add(SUN.x * 30, SUN.y * 30, SUN.z * 30, 9, 9, q.sol, 14 * k); add(14, 24, -6, 16, 5, 0xffffff, 2.4 * k); const ch = new T.Mesh(new T.CircleGeometry(48, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: new T.Color(HORAS.env ?? 0x3f6b45).multiplyScalar(k) })); ch.position.y = -7; es.add(ch);
  const pm = new T.PMREMGenerator(ren), e = pm.fromScene(es, .02); pm.dispose(); const velho = scene.environment; scene.environment = vs.environment = e.texture; reflexo.rt?.dispose(); reflexo.rt = e; es.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
}
/* ciclo: um dia inteiro em 12 minutos; o relógio é o mesmo para todo mundo na sala */
const CICLO = { t0: Date.now(), dur: 720, fases: [[0, 'dia', 'dia'], [.4, 'dia', 'tarde'], [.5, 'tarde', 'tarde'], [.58, 'tarde', 'noite'], [.67, 'noite', 'noite'], [.91, 'noite', 'dia'], [1]], k: -1, tr: 0 };
function hora(h, t0) { horaAtual = h; if (h === 'ciclo') { if (t0) CICLO.t0 = t0; CICLO.k = -1; giraCiclo(0); return; } escuro = ESCURO[h] ?? 0; pintaLuz(HORAS[h] || HORAS.dia); reflexo(luzQ); }
function giraCiclo(dt) { if (horaAtual !== 'ciclo') return; const f = (((Date.now() - CICLO.t0) / 1000 / CICLO.dur) % 1 + 1) % 1, F = CICLO.fases; let k = 0; while (F[k + 1][0] <= f) k++; const [a, A, B1] = F[k], parado = A === B1; if (parado && k === CICLO.k) return; const u = smooth((f - a) / (F[k + 1][0] - a)); escuro = lerp(ESCURO[A], ESCURO[B1], u); pintaLuz(parado ? HORAS[A] : misturaH(HORAS[A], HORAS[B1], u)); CICLO.tr -= dt; if (k !== CICLO.k || CICLO.tr <= 0) { CICLO.tr = 4; reflexo(luzQ); } CICLO.k = k; }
const luzNoite = []; // janelas e lâmpadas que acendem à noite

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
const noiteLuz = []; function respira(dt) { // tudo que se mexe sozinho no mundo
  giraCiclo(dt);
  vento.t.value = G.time; vento.c.value.set(cam.position.x, cam.position.z); ceu.position.copy(cam.position); ovo.position.copy(cam.position).addScaledVector(SUN, 760); ovo.lookAt(cam.position); nuvens.rotation.y = G.time * .0016; nuvens.position.set(cam.position.x * .6, 0, cam.position.z * .6);
  for (const [g, v] of giram) g.rotation.z += v * dt; const f = V3(0, 0, -1).applyQuaternion(cam.quaternion), k = 92 / 2048 * 4, x = Math.round((cam.position.x + f.x * 24) / k) * k, z = Math.round((cam.position.z + f.z * 24) / k) * k, y = CH; sun.target.position.set(x, y, z); sun.position.copy(sun.target.position).addScaledVector(SUN, 130);
  G.lz = (G.lz || 0) - dt; if (G.lz <= 0) { G.lz = .3; const c = cam.position, L = [...(typeof coisas === 'undefined' ? [] : [...coisas.values()].filter(q => q.t.luz && q.on).map(q => [q.g.position.x, q.g.position.y + q.t.luz * q.s, q.g.position.z, 1])), ...(escuro > .15 ? luzes : luzes.filter(l => l[3]))].map(q => [q, Math.hypot(q[0] - c.x, q[1] - c.y, q[2] - c.z)]).filter(q => q[1] < 60).sort((a, b) => a[1] - b[1]); LUZ.forEach((l, i) => { const q = L[i]; l.intensity = q ? lerp(8, 30, escuro) : 0; if (q) l.position.set(q[0][0], q[0][1], q[0][2]); }); }
}
