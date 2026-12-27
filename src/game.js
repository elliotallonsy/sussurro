/* ============ 6. CENA E PÁTIO (cenário simples de propósito) ============ */
const $ = id => document.getElementById(id), cv = $('view'), hud = $('ov'), hx = hud.getContext('2d');
const store = { get() { try { return JSON.parse(localStorage.getItem('sussurro') || '{}'); } catch { return {}; } }, set(o) { try { localStorage.setItem('sussurro', JSON.stringify(o)); } catch { } } };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const cfg = Object.assign({ sens: 1, fov: 78, vol: .7, bob: calm ? 0 : 1, best: 0, skin: 0, hero: 0 }, store.get());
const ren = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = .86; ren.autoClear = false;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(cfg.fov, 1, .04, 220), vs = new T.Scene(), vcam = new T.PerspectiveCamera(50, 1, .01, 5);
cam.rotation.order = 'YXZ'; scene.add(cam);
const SUN = V3(-.5, .72, .3).normalize(), FOG = 0xa9b9bc; scene.fog = new T.Fog(FOG, 34, 150);
const skyG = canvasTex(8, 512, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); [[0, '#4e7f8e'], [.28, '#7fa1aa'], [.42, '#a5bbbd'], [.495, '#e0c6b8'], [.52, '#8fa3a8'], [1, '#5a6a70']].forEach(q => l.addColorStop(...q)); g.fillStyle = l; g.fillRect(0, 0, w, h); });
const sky = new T.Mesh(new T.SphereGeometry(180, 24, 24), new T.MeshBasicMaterial({ map: skyG, side: T.BackSide, fog: false, depthWrite: false })); scene.add(sky);
{ // ambiente refletido no metal
  const es = new T.Scene(); es.add(new T.Mesh(new T.SphereGeometry(50, 24, 24), new T.MeshBasicMaterial({ map: skyG, side: T.BackSide })));
  const add = (x, y, z, w, h, c, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m); };
  add(-22, 21, 17, 9, 9, 0xfffbe0, 15); add(14, 24, -6, 16, 5, 0xffffff, 3); add(20, 4, 10, 5, 14, 0xffd9c8, 1.4);
  const pm = new T.PMREMGenerator(ren), e = pm.fromScene(es, .02).texture; scene.environment = vs.environment = e;
}
const HEMI = [0xb9d2da, 0x5a5566, 1.35]; scene.add(new T.HemisphereLight(...HEMI));
const sun = new T.DirectionalLight(0xffe2c4, 3.1); sun.position.copy(SUN).multiplyScalar(70); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 10, far: 140 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; scene.add(sun);
const vHemi = new T.HemisphereLight(HEMI[0], HEMI[1], 1.3), vSun = new T.DirectionalLight(0xffe8d0, 2.5), vFlash = new T.PointLight(0xffb060, 0, 3); vs.add(vHemi, vSun, vSun.target, vFlash);
const wFlash = new T.PointLight(0xffb060, 0, 14); scene.add(wFlash);

const noiseTex = (base, dots, lines) => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5000; i++) { const v = Math.random() < .5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${Math.random() * dots})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  if (lines) for (let x = 0; x < w; x += 32) { const l = g.createLinearGradient(x, 0, x + 32, 0); l.addColorStop(0, 'rgba(0,0,0,.34)'); l.addColorStop(.25, 'rgba(255,255,255,.12)'); l.addColorStop(.6, 'rgba(255,255,255,.05)'); l.addColorStop(1, 'rgba(0,0,0,.34)'); g.fillStyle = l; g.fillRect(x, 0, 32, h); }
  else { g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h); }
});
// poucas superfícies, grandes e lisas: a junta entre as placas é o único desenho
const placa = (N, base, junta, cols, rows) => canvasTex(N, N, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { const x = Math.random() * w, y = Math.random() * h, R = 80 + Math.random() * 200, q = g.createRadialGradient(x, y, 0, x, y, R), v = Math.random() < .5 ? '255,255,255' : '80,100,108'; q.addColorStop(0, `rgba(${v},.05)`); q.addColorStop(1, `rgba(${v},0)`); g.fillStyle = q; g.fillRect(0, 0, w, h); } g.fillStyle = junta; for (let i = 0; i < cols; i++) g.fillRect(i * w / cols, 0, 2, h); for (let i = 0; i < rows; i++) g.fillRect(0, i * h / rows, w, 2); });
const degr = canvasTex(8, 256, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#ffffff'); l.addColorStop(1, '#dcdcdc'); g.fillStyle = l; g.fillRect(0, 0, w, h); });
const TX = { wall: canvasTex(512, 512, (g, w, h) => { g.drawImage(degr.image, 0, 0, w, h); g.fillStyle = 'rgba(10,22,28,.3)'; g.fillRect(0, 0, 2, h); g.fillRect(0, h * .5, w, 2); }), tile: degr, liso: degr, piso: canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(60,85,95,.34)'; for (const k of [0, .5]) { g.fillRect(0, k * h, w, 2); g.fillRect(k * w, 0, 2, h); } }) };
const txt = (g, c, w, px, t, x, y, m) => { g.fillStyle = c; g.font = `${w} ${px}px ${FONT}`; g.fillText(t, x, y, m); };
const OC0 = 0xffffff, PK0 = 0xffffff, mats = {}, solids = [], cells = {};
function B(x, z, w, d, h, c, t = 'conc', y = 0) { // caixa sólida: centro x,z; base y
  const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv, S = { wall: 4.6 }[t] || 0;
  if (S) for (let f = 0; f < 6; f++) { const [a, b] = f < 2 ? [d, h] : f < 4 ? [w, d] : [w, h]; for (let i = 0; i < 4; i++) uv.setXY(f * 4 + i, uv.getX(f * 4 + i) * a / S, uv.getY(f * 4 + i) * b / S); }
  const m = mats[c + t] ||= new T.MeshStandardMaterial({ color: c, map: TX[t] || TX.tile, roughness: .72, metalness: 0 });
  const o = new T.Mesh(g, m); o.position.set(x, y + h / 2, z); o.castShadow = o.receiveShadow = true; scene.add(o);
  solids.push({ x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + h, z0: z - d / 2, z1: z + d / 2 });
}
const HALF = 23;
function sign(x, y, z, ry, w, h, draw, k = 100) { const t = canvasTex(w * k | 0, h * k | 0, g => draw(g, w * k, h * k)), m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: .8 })); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; scene.add(m); return m; }
{ const g = new T.Mesh(new T.PlaneGeometry(260, 260), new T.MeshStandardMaterial({ color: 0x9db2b6, map: (() => { const t = TX.piso.clone(); t.repeat.set(43, 43); return t; })(), roughness: .82, metalness: 0 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; scene.add(g);
  /* zonas: garganta (oeste, petróleo), estômago (norte, ameixa), espera (centro, ardósia), sobremesa (sudeste, malva e mostarda) */
  const W = 0x3e5c68, PT = 0x2c4a52, PT2 = 0x3a5f66, VC = 0x5f8f8c, AM = 0x4a3a50, AR = 0x5c7683, MV = 0x5e5a78, MO = 0xd9a032;
  const chapa = (x, z, w, d, y, c, h = .1) => { const m = mesh(new T.BoxGeometry(w, h, d), new T.MeshStandardMaterial({ color: c, roughness: .7 }), x, y + h / 2, z); m.receiveShadow = m.castShadow = true; scene.add(m); };
  B(0, -HALF - .5, 48, 1, 4.6, W, 'wall'); B(0, HALF + .5, 48, 1, 4.6, W, 'wall'); B(-HALF - .5, 0, 1, 46, 4.6, W, 'wall'); B(HALF + .5, 0, 1, 46, 4.6, W, 'wall');
  chapa(0, -HALF - .48, 48, 1.08, 4.3, 0x8fa6ab, .42); chapa(0, HALF + .48, 48, 1.08, 4.3, 0x8fa6ab, .42); chapa(-HALF - .48, 0, 1.08, 46, 4.3, 0x8fa6ab, .42); chapa(HALF + .48, 0, 1.08, 46, 4.3, 0x8fa6ab, .42);
  B(-14, 12, 2.5, 7, 2.6, PT2, 'liso'); B(-16.2, 18.6, 2.5, 7, 2.6, PT, 'liso'); B(-7, 5, 6.5, 2.5, 2.6, AR, 'liso'); B(-15.5, -2, 2.5, 7, 2.6, PT, 'liso'); B(-15.5, -2, 2.5, 7, 2.6, VC, 'liso', 2.6); B(8, 13, 7, 2.5, 2.6, MV, 'liso'); chapa(8, 13, 7.12, 2.62, 2.36, MO, .28); B(17, 6, 2.5, 7, 2.6, MV, 'liso'); B(-5, -15, 7, 2.5, 2.6, AM, 'liso'); B(18.5, -17, 2.5, 7, 2.6, PT, 'liso');
  B(7, -7, 9, 7, 2.4, AM); chapa(7, -7, 8.7, 6.7, 2.4, 0x7d7088, .012); chapa(7, -3.52, 9.1, .14, 2.28, MO, .14); chapa(2.52, -9.3, .14, 2.3, 2.28, MO, .14); chapa(2.52, -4.7, .14, 2.3, 2.28, MO, .14); for (let i = 0; i < 8; i++) { B(1.8 - i * .4, -7, .4, 2.4, 2.4 - (i + 1) * .27, 0x6b5a72); chapa(1.62 - i * .4, -7, .05, 2.4, 2.4 - (i + 1) * .27, 0xb9a8bd, .012); }
  B(11.2, -7, .25, 7, .9, 0x5b4862, 'conc', 2.4); B(7, -10.4, 8.6, .25, .9, 0x5b4862, 'conc', 2.4);
  B(-2, -4, .8, .8, 5, AM); B(-2, -10, .8, .8, 5, AM); B(2, 3, .8, .8, 5, W); B(13, 2, .8, .8, 5, MV); chapa(13, 2, .86, .86, 3.9, MO, .16);
  const zona = (x, z) => x < -12 ? 0x4a7178 : z < -1 ? 0x65516d : x < 4 ? 0x7290a0 : 0x777296;
  for (const [x, z, s, y] of [[0, 14, 1.1], [1.1, 14.2, 1.1], [.5, 14.1, 1.1, 1.1], [-9, -8, 1.1], [-9, -9.2, 1.1], [3, 8, 1.1], [13, -14, 1.1], [14.1, -14, 1.1], [13.5, -14, 1.1, 1.1], [-19, 6, 1.1], [-12, 20.5, 1.1], [12, 18, 1.1], [20, 15, 1.1], [-11, -19, 1.1], [5, -18, 1.1], [-2, 9, .75], [10, 7, .75], [-12, 1.6, .75]]) if (s > 1) { B(x, z, s, s, s, zona(x, z), 'liso', y || 0); if ((x === .5) || (x === 20) || (x === -9 && z === -8)) chapa(x, z, s + .02, s + .02, (y || 0) + s - .1, MO, .115); } else { // tambor liso
    solids.push({ x0: x - .38, x1: x + .38, y0: 0, y1: .95, z0: z - .38, z1: z + .38 }); const m = new T.MeshStandardMaterial({ color: 0x33414a, roughness: .5 }), d = mesh(new T.CylinderGeometry(.4, .4, .95, 24), m, x, .475, z); d.castShadow = d.receiveShadow = true; scene.add(d); scene.add(mesh(new T.CylinderGeometry(.404, .404, .07, 28), M.limeS, x, .78, z)); }
}
const vivo = { t: { value: 0 }, bob: [], ovo: null };
const carneMat = o => new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .42, clearcoat: .35, ...o });
{
  const HP = Math.PI / 2;
  /* horizonte de cidade desfocado: volumes lisos que somem na névoa, uma fresta acesa em cada */
  const vol = new T.MeshStandardMaterial({ color: 0x7d959c, roughness: 1 }), fr = new T.MeshBasicMaterial({ color: 0xffe2bd });
  for (let i = 0; i < 17; i++) { const a = i / 17 * 6.283 + .2, R = 50 + i * 37 % 44, h = 18 + i * 53 % 50, w = 9 + i * 7 % 10; if (Math.abs(Math.cos(a) - .22) < .42 && Math.sin(a) < 0) continue; const b = new T.Group(); b.add(mesh(new T.BoxGeometry(w, h, 9), vol, 0, h / 2, 0), mesh(new T.BoxGeometry(.5, h * .5, .1), fr, w * .22, h * .56, 4.55)); b.position.set(Math.cos(a) * R, 0, Math.sin(a) * R); b.lookAt(0, 0, 0); scene.add(b); }
  /* o sol é um ovo que olha */
  { const s = new T.Shape(), n = 80; for (let i = 0; i <= n; i++) { const a = i / n * 6.283, q = 25 + Math.sin(a * 3 + 1) * 2.6 + Math.sin(a * 5) * 1.3; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
    const g = new T.Group(), bas = o => new T.MeshBasicMaterial({ fog: false, toneMapped: false, depthWrite: false, transparent: true, ...o }), cl = mesh(new T.ShapeGeometry(s), bas({ color: 0xffffff, opacity: .92 })), gm = mesh(new T.CircleGeometry(11, 64), bas({ color: 0xff9d1c }), 0, 1, .4); [cl, gm].forEach((o, i) => { o.renderOrder = -5 + i; }); g.add(cl, gm); g.position.set(34, 62, -140); g.lookAt(0, 2, 0); scene.add(g); sky.renderOrder = -9;  }
  /* dois tentáculos enormes, e só */
  { const ps = [], q = t => [Math.sin(t * 4.2) * 4 * t + t * t * 5, t * 30, Math.cos(t * 3) * 1.6 * t], n = 24; for (let i = 0; i < n; i++) ps.push(cap(q(i / n), q((i + 1) / n), 2.7 * Math.pow(1 - i / n, .8) + .2, 2.7 * Math.pow(1 - (i + 1) / n, .8) + .2, 0xb99a9c, .8));
    const g = organic(ps, .62), m = carneMat(); m.customProgramCacheKey = () => 'tent'; m.onBeforeCompile = c => { c.uniforms.uT = vivo.t; c.vertexShader = c.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat k=position.y*position.y*.0052;float f=uT*.45+modelMatrix[3][0]*.7;transformed.x+=sin(f+position.y*.1)*k;transformed.z+=cos(f*.8+position.y*.13)*k;'); };
    for (const [x, z, ry, k] of [[-33, -16, 0, 1.15], [33, 10, 3.3, .9]]) { const o = new T.Mesh(g, m); o.position.set(x, -2, z); o.rotation.y = ry; o.scale.setScalar(k); o.frustumCulled = false; scene.add(o); } }
  /* um pilar abraçado */
  { const ps = [], f = t => { const a = t * 9.5, sq = .5 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)), .74); return [Math.cos(a) * sq, t * 4.6, Math.sin(a) * sq]; }; for (let i = 0; i < 40; i++) ps.push(cap(f(i / 40), f((i + 1) / 40), .2 * (1 - i / 40) + .035, .2 * (1 - (i + 1) / 40) + .035, 0xa48ca6, .06)); const o = new T.Mesh(organic(ps, .075), carneMat()); o.position.set(-2, 0, -4); o.castShadow = o.receiveShadow = true; scene.add(o); }
  /* sinalização de metrô: uma palavra por parede, faixa fina no chão */
  /* nicho aceso, marquise, espelho d'água, pórtico e canteiro */
  const cx = (x, y, z, w, h, d, c, o) => { const m = mesh(new T.BoxGeometry(w, h, d), o || new T.MeshStandardMaterial({ color: c, roughness: .75 }), x, y, z); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  cx(-19.4, 1.8, -22.97, 2.7, 3.4, .05, 0, new T.MeshBasicMaterial({ color: 0xf0c98a })); for (const q of [-1, 1]) cx(-19.4 + q * 1.5, 1.85, -22.8, .3, 3.7, .45, 0x2c4a52); cx(-19.4, 3.75, -22.8, 3.3, .3, .45, 0x2c4a52); { const l = new T.PointLight(0xffd39a, 22, 13, 1.7); l.position.set(-19.4, 2, -21.4); scene.add(l); }
  cx(-20.2, 5.8, -12, 5.5, .4, 14, 0x2c4a52); cx(-17.43, 5.62, -12, .05, .06, 14, 0, new T.MeshBasicMaterial({ color: 0xffe2c4 }));
  { const a = mesh(new T.PlaneGeometry(8, 6), new T.MeshStandardMaterial({ color: 0x4f7280, roughness: .06, metalness: .55 }), -5, .022, 12.5); a.rotation.x = -HP; a.receiveShadow = true; scene.add(a); for (const [x, z, w, d] of [[-5, 9.45, 8.2, .1], [-5, 15.55, 8.2, .1], [-9.05, 12.5, .1, 6.2], [-.95, 12.5, .1, 6.2]]) cx(x, .02, z, w, .04, d, 0x7f979d); }
  cx(-2, 5.25, -7, 1.1, .5, 7.2, 0x4a3a50);
  { cx(22.4, .16, 16, 1.1, .32, 9, 0x5e5a78); const fo = new T.InstancedMesh(new T.ConeGeometry(.055, 1, 5).translate(0, .5, 0), new T.MeshStandardMaterial({ roughness: .8 }), 260), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), k = new T.Color(); for (let i = 0; i < 260; i++) { const h = .28 + (i * 37 % 50) / 120; e.set(Math.sin(i * 2.1) * .35, i, Math.cos(i * 1.7) * .35); m.compose(V3(22.05 + (i * 61 % 100) / 140, .3, 11.7 + (i * 43 % 260) / 260 * 8.6), q.setFromEuler(e), V3(1, h, 1)); fo.setMatrixAt(i, m); fo.setColorAt(i, k.set(i % 4 ? 0x4e6f5f : 0x7a5a80)); } fo.castShadow = true; scene.add(fo); }
  const palavra = (x, z, ry, t, w = 9, cor = '#d5ddda') => sign(x, 2.35, z, ry, w, 1.7, (g, W2, H2) => { g.fillStyle = C.gema; g.beginPath(); g.arc(H2 * .22, H2 * .56, H2 * .13, 0, 7); g.fill(); txt(g, cor, 500, H2 * .78, t, H2 * .5, H2 * .82, W2 - H2 * .6); }, 90);
  palavra(-HALF + .02, 12, HP, 'silêncio'); palavra(9, -HALF + .02, 0, 'fome'); palavra(HALF - .02, 8, -HP, 'sobremesa', 10); palavra(-8, HALF - .02, Math.PI, 'sem saída', 9);
  const faixa = (x, z, w, d) => { const m = mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ color: 0xd9a032, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 }), x, .004, z); m.rotation.x = -HP; m.receiveShadow = true; scene.add(m); }; faixa(-19.4, 0, .16, 44); faixa(1.8, -1, 42.3, .16);
  const maq = (x, z, cor, name) => { B(x, z, 1.3, .9, 2.3, 0x4a7178, 'liso'); const p = sign(x, 1.25, z + .456, 0, 1.02, 1.9, (g, w, h) => { g.fillStyle = cor; g.beginPath(); g.roundRect(0, 0, w, h * .8, 22); g.fill(); txt(g, '#e6ecea', 600, h * .1, name, 2, h * .94, w); g.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(w * (.22 + i % 3 * .28), h * (.16 + (i / 3 | 0) * .24), w * .085, 0, 7); g.fill(); } }, 160); p.material.emissive = new T.Color(0xffffff); p.material.emissiveMap = p.material.map; p.material.emissiveIntensity = .35; };
  maq(-21.8, 7, C.gema, 'zumbido'); maq(20.4, -5, '#8f84b5', 'split');
}
function respira() { vivo.t.value = G.time; }
/* raio contra caixas (laje) — usado por tiros, visão e câmera */
const hitN = V3();
function rayBoxes(o, d, max) {
  let best = max, hit = false;
  for (const b of solids) {
    let t0 = 0, t1 = best, ax = 0, sg = 0;
    const T3 = (o1, d1, a, c, k) => { if (Math.abs(d1) < 1e-8) { if (o1 < a || o1 > c) t1 = -1; return; } let p = (a - o1) / d1, q = (c - o1) / d1, s = -1; if (p > q) { const r = p; p = q; q = r; s = 1; } if (p > t0) { t0 = p; ax = k; sg = s; } if (q < t1) t1 = q; };
    T3(o.x, d.x, b.x0, b.x1, 0); if (t1 < t0) continue; T3(o.y, d.y, b.y0, b.y1, 1); if (t1 < t0) continue; T3(o.z, d.z, b.z0, b.z1, 2); if (t1 < t0 || t0 <= 0) continue;
    best = t0; hit = true; hitN.set(ax === 0 ? sg : 0, ax === 1 ? sg : 0, ax === 2 ? sg : 0);
  }
  if (d.y < 0) { const t = -o.y / d.y; if (t < best) { best = t; hit = true; hitN.set(0, 1, 0); } }
  return hit ? best : Infinity;
}
const los = (a, b) => { _d.copy(b).sub(a); const L = _d.length(); _d.divideScalar(L); return rayBoxes(a, _d.clone(), L - .05) === Infinity; };

/* ============ 7. SOM (tudo sintetizado) ============ */
let ac, master, nb;
const Snd = {
  init() { if (ac) { ac.resume?.(); return; } try { ac = new (window.AudioContext || webkitAudioContext)(); } catch { return; } const c = ac.createDynamicsCompressor(); master = ac.createGain(); master.gain.value = cfg.vol; master.connect(c).connect(ac.destination); nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; },
  out(at, vol) { const g = ac.createGain(); g.gain.value = vol; if (at) { const v = _a.copy(at).applyMatrix4(cam.matrixWorldInverse), D = v.length(); g.gain.value = vol / (1 + D * .16); const p = ac.createStereoPanner(); p.pan.value = clamp(v.x / (D + .5), -.85, .85); g.connect(p).connect(master); } else g.connect(master); return g; },
  n(o, t, dur, f0, f1, type = 'bandpass', q = 1, v = 1) { const s = ac.createBufferSource(); s.buffer = nb; const f = ac.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(f).connect(g).connect(o); s.start(t, Math.random() * .5, dur + .02); },
  o(o, t, dur, f0, f1, type = 'sine', v = 1) { const s = ac.createOscillator(); s.type = type; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(f1, t + dur); const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(g).connect(o); s.start(t); s.stop(t + dur + .02); },
  play(k, at, vol = 1) {
    if (!ac || !cfg.vol) return; const t = ac.currentTime + .001, o = this.out(at, vol), r = .94 + Math.random() * .12;
    if (k === 'supp') { this.n(o, t, .13, 1500 * r, 260, 'lowpass', 1.2, 1.1); this.o(o, t, .09, 210 * r, 62, 'sine', .8); this.n(o, t, .035, 4200, 2600, 'bandpass', .8, .35); this.n(o, t + .045, .03, 3100 * r, 2500, 'bandpass', 5, .8); this.n(o, t + .085, .035, 2300 * r, 1900, 'bandpass', 6, .7); }
    else if (k === 'loud') { this.n(o, t, .5, 5200, 180, 'lowpass', .7, 2.2); this.o(o, t, .16, 260, 42, 'triangle', 1.6); this.n(o, t + .06, .9, 900, 120, 'lowpass', .5, .5); }
    else if (k === 'enemy') { this.n(o, t, .22, 3000 * r, 300, 'lowpass', 1, 1.3); this.o(o, t, .1, 420, 90, 'square', .3); }
    else if (k === 'click') { this.n(o, t, .025, 2600 * r, 2200, 'bandpass', 7, 1.2); }
    else if (k === 'clack') { this.n(o, t, .04, 1700 * r, 1300, 'bandpass', 5, 1.8); this.n(o, t + .03, .04, 3200, 2600, 'bandpass', 7, 1); this.o(o, t, .05, 170, 90, 'sine', .4); }
    else if (k === 'slide') { this.n(o, t, .05, 2100, 1500, 'bandpass', 4, 2); this.o(o, t, .06, 240, 100, 'triangle', .5); }
    else if (k === 'screw') this.n(o, t, .13, 1500 * r, 2300, 'bandpass', 9, .7);
    else if (k === 'cloth') this.n(o, t, .16, 700 * r, 420, 'bandpass', .8, .35);
    else if (k === 'step') { this.n(o, t, .09, 420 * r, 140, 'lowpass', 1, .9); this.n(o, t + .02, .05, 1900 * r, 1200, 'bandpass', 1, .12); }
    else if (k === 'land') { this.n(o, t, .16, 420, 90, 'lowpass', 1, 1.6); this.o(o, t, .1, 100, 45, 'sine', .7); }
    else if (k === 'slideMove') this.n(o, t, .6, 900, 300, 'bandpass', .7, .5);
    else if (k === 'casing') for (let i = 0; i < 3; i++) this.o(o, t + i * (.07 - i * .012), .07, 4300 * r + i * 350, 4100 * r, 'sine', .16 / (i + 1));
    else if (k === 'hit') { this.n(o, t, .06, 1300 * r, 700, 'bandpass', 2, 1.4); this.o(o, t, .07, 620 * r, 300, 'square', .16); }
    else if (k === 'crit') { this.o(o, t, .12, 1250, 1180, 'triangle', .5); this.o(o, t + .05, .16, 1870, 1800, 'triangle', .4); this.n(o, t, .06, 1500, 700, 'bandpass', 2, 1.4); }
    else if (k === 'wall') this.n(o, t, .08, 2400 * r, 600, 'bandpass', 1.5, .8);
    else if (k === 'alert') { this.o(o, t, .1, 620, 640, 'square', .2); this.o(o, t + .12, .18, 930, 940, 'square', .2); }
    else if (k === 'huh') { this.o(o, t, .16, 380, 520, 'triangle', .4); }
    else if (k === 'down') { this.o(o, t, .5, 420, 45, 'sawtooth', .28); this.n(o, t + .35, .16, 500, 100, 'lowpass', 1, 1.4); }
    else if (k === 'hurt') { this.n(o, t, .14, 500, 120, 'lowpass', 1, 2); this.o(o, t, .16, 130, 55, 'sine', 1); }
    else if (k === 'fizz') { this.n(o, t, .05, 3000, 1800, 'bandpass', 3, 1.8); this.n(o, t + .03, .75, 7500, 5200, 'highpass', .6, .5); }
    else if (k === 'gulp') { this.o(o, t, .1, 190 * r, 420, 'sine', .8); this.n(o, t, .08, 500, 260, 'bandpass', 2, .5); }
    else if (k === 'nom') { this.n(o, t, .07, 900 * r, 400, 'bandpass', 2, 1.1); this.n(o, t + .11, .09, 700 * r, 300, 'bandpass', 2, .9); this.o(o, t + .05, .09, 240, 170, 'sine', .3); }
    else if (k === 'boost') { this.o(o, t, .45, 130, 880, 'sawtooth', .18); this.o(o, t + .1, .5, 260, 1320, 'triangle', .3); }
    else if (k === 'yum') [523, 659, 784, 1047].forEach((f, i) => this.o(o, t + i * .07, .3, f, f, 'triangle', .3));
    else if (k === 'spin') { this.n(o, t, .45, 700, 2600, 'bandpass', 2, .35); this.n(o, t + .42, .04, 2400, 2000, 'bandpass', 7, 1.2); }
    else if (k === 'win') [392, 494, 587, 784].forEach((f, i) => this.o(o, t + i * .11, .5, f, f, 'triangle', .3));
  }
};

/* ============ 8. MONTAGEM: ARMA NA MÃO E HERÓI ============ */
setSkin(cfg.skin); const gun = buildGun(), hands = buildHands(), cup = buildCup(), spoon = buildSpoon(hands), feitos = [];
let hero = null;
function setHero(i) { if (hero) { hero.root.visible = false; hero.root.removeFromParent(); hero.rib.forEach(r => r.mesh.removeFromParent()); } hero = feitos[i] ||= buildHero(gun, hands, cup, spoon, HEROIS[i]); scene.add(hero.root, ...hero.rib.map(r => r.mesh)); hero.rib.forEach(r => { r.p = null; }); luvas.forEach(m => m.color.set(HEROIS[i].luva)); hero.face.key = ''; }
setHero(cfg.hero); setSkin(cfg.skin); const MX = () => hero.V.hp;
const vm = new T.Group(); vm.scale.setScalar(.01); vs.add(vm); vm.add(gun.root, hands.right, hands.left, hands.hold); const vl = new T.Group(); vl.scale.setScalar(.01); vl.add(cup.g); vl.visible = false; const vr = new T.Group(); vr.scale.setScalar(.009); vr.add(spoon); vr.visible = false; vs.add(vl, vr);
class Spring { constructor(k, c) { this.k = k; this.c = c; this.x = V3(); this.v = V3(); this.t = V3(); } step(dt) { const n = Math.ceil(dt / .006), h = dt / n; for (let i = 0; i < n; i++) for (const a of ['x', 'y', 'z']) { this.v[a] += ((this.t[a] - this.x[a]) * this.k - this.v[a] * this.c) * h; this.x[a] += this.v[a] * h; } } }
let sp = { kickP: new Spring(330, 24), kickR: new Spring(300, 20), sway: new Spring(130, 17), move: new Spring(90, 14), land: new Spring(150, 15), cam: new Spring(190, 21), acc: new Spring(70, 11), charm: new Spring(60, 3.2) };

/* ============ 9. ESTADO DO JOGADOR ============ */
let P = { p: V3(-20.5, 0, 20.5), pp: V3(), v: V3(), h: 1.8, eye: 1.66, yaw: -Math.PI / 4, pitch: 0, ground: true, coy: 0, jb: 0, crouch: false, slide: 0, slideCd: 0, sprint: false, lean: 0, stepOff: 0, stride: 0, hp: 100, hurtT: 9, ads: 0, third: false, dead: false, spd: 0, boost: 0, dj: false, vault: null, can: 1, split: 1, cd: 0, ab: 0 };
let W = { mag: 13, res: 60, cd: 0, buf: 0, slideT: 0, lock: false, supp: true, act: null, t: 0, dur: 0, ev: 0, empty: false, heat: 0, noise: 0, noiseT: 9, shots: 0, hits: 0, trig: 0 };
const G = { state: 'menu', time: 0, level: 1, stealth: 0, kills: 0, seen: false, touch: matchMedia('(pointer:coarse)').matches, lock: false, free: false, slow: 1 };
const keys = {}, mouse = { dx: 0, dy: 0, ads: false, nx: 0, ny: 0 }, joy = { x: 0, y: 0 };
const R0 = .32;
const overlaps = (x, y, z, h) => { let top = -1; for (const b of solids) if (x + R0 > b.x0 && x - R0 < b.x1 && z + R0 > b.z0 && z - R0 < b.z1 && y + h > b.y0 + .001 && y < b.y1 - .001) top = Math.max(top, b.y1); return top; };
const floorAt = (x, z, y) => { let f = 0; for (const b of solids) if (x + R0 > b.x0 && x - R0 < b.x1 && z + R0 > b.z0 && z - R0 < b.z1 && b.y1 <= y + .001) f = Math.max(f, b.y1); return f; };
function axisMove(a, d) {
  const p = P.p, old = p[a]; p[a] += d; const top = overlaps(p.x, p.y, p.z, P.h); if (top < 0) return;
  const up = top - p.y; if (P.ground && up <= .45 && overlaps(p.x, top + .002, p.z, P.h) < 0) { P.stepOff -= up; p.y = P.pp.y = top; return; }
  p[a] = old; P.v[a] = 0;
}
function tryVault() { // agarra a borda de qualquer coisa até 1,7 m à frente
  const s = Math.sin(P.yaw), c = Math.cos(P.yaw), dx = -s, dz = -c; let top = -1; for (const d of [.45, .7]) top = Math.max(top, overlaps(P.p.x + dx * d, P.p.y + .03, P.p.z + dz * d, 1.7)); const up = top - P.p.y; if (top < 0 || up < (P.ground ? .46 : .06) || up > 1.72) return false;
  const to = V3(P.p.x + dx * .85, top, P.p.z + dz * .85); if (overlaps(to.x, top + .01, to.z, 1.1) >= 0 || overlaps(P.p.x, top + .01, P.p.z, 1.1) >= 0) return false;
  P.vault = { t: 0, dur: .26 + up * .13, a: P.p.clone(), b: to, sp: Math.max(4.2, P.spd), dx, dz }; P.jb = 0; P.slide = 0; Snd.play('cloth'); Snd.play('land', null, .35); sp.kickR.v.add(V3(-2.6, 0, 1.6)); return true;
}
function physics(dt) {
  P.pp.copy(P.p); P.boost = Math.max(0, P.boost - dt);
  if (P.vault) { const v = P.vault; v.t += dt / v.dur; const u = Math.min(1, v.t), k = smooth((u - .3) / .7); P.p.set(lerp(v.a.x, v.b.x, k), lerp(v.a.y, v.b.y, 1 - (1 - Math.min(1, u * 1.45)) ** 3), lerp(v.a.z, v.b.z, k)); P.h = Math.max(1.1, P.h - 5 * dt); P.eye = damp(P.eye, P.h - .14, 12, dt); P.ground = false; if (u >= 1) { P.vault = null; P.v.set(v.dx * v.sp, 0, v.dz * v.sp); P.ground = true; P.dj = false; sp.land.v.y -= .8; } P.spd = v.sp * .5; return; }
  let ix = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy.x, iz = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0) + joy.y; const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; }
  const s = Math.sin(P.yaw), c = Math.cos(P.yaw), wx = ix * c + iz * s, wz = -ix * s + iz * c, go = il > .1;
  P.sprint = go && iz < -.4 && (keys.ShiftLeft || keys.ShiftRight || (G.touch && il > .97)) && !P.crouch && P.ads < .5 && !P.slide && !snacking();
  const max = P.crouch ? 2.2 : P.ads > .5 ? 2.7 : P.sprint ? 6.9 : 4.4, BM = (P.boost > 0 ? 1.24 : 1) * hero.V.vel;
  if (P.slide > 0) { // deslizamento: impulso que se dissipa, com leve direção
    P.slide -= dt; const sp0 = Math.hypot(P.v.x, P.v.z), f = Math.max(0, sp0 - (P.ground ? 5.2 : .5) * dt) / (sp0 || 1); P.v.x = P.v.x * f + wx * 2 * dt; P.v.z = P.v.z * f + wz * 2 * dt; if (sp0 < 2.6 || P.slide <= 0) P.slide = 0;
  } else if (P.ground) { const k = 1 - Math.exp(-(go ? 11 : 13) * dt); P.v.x += (wx * max * BM - P.v.x) * k; P.v.z += (wz * max * BM - P.v.z) * k; }
  else if (P.ab > 0 && hero.V.id === 'fio') { /* arranque: sem atrito */ } else if (go) { const k = 1 - Math.exp(-2.6 * dt), m = Math.max(max, Math.hypot(P.v.x, P.v.z)); P.v.x += (wx * m - P.v.x) * k; P.v.z += (wz * m - P.v.z) * k; }
  P.slideCd -= dt; P.coy = P.ground ? .1 : P.coy - dt; P.jb -= dt;
  if (P.ground) P.dj = false;
  if (go && iz < -.3 && !snacking() && ((P.jb > 0 && P.ground) || (!P.ground && P.v.y < 2.5)) && tryVault()) return;
  if (P.jb > 0 && !P.ground && P.coy <= 0 && (P.boost > 0 || hero.V.pulo) && !P.dj) { P.dj = true; P.jb = 0; P.v.y = 6.4; sp.land.v.y += .9; Snd.play('boost', null, .35); puff(V3(P.p.x, P.p.y + .1, P.p.z), V3(0, -1, 0), 8); }
  if (P.jb > 0 && P.coy > 0) { if (P.crouch && overlaps(P.p.x, P.p.y, P.p.z, 1.8) < 0) P.crouch = false; P.v.y = 6.3; P.ground = false; P.coy = P.jb = 0; P.slide = 0; sp.land.v.y += .5; Snd.play('cloth'); }
  const wantH = P.crouch || P.slide ? 1.1 : 1.8; if (wantH > P.h) { const n = Math.min(wantH, P.h + 5 * dt); if (overlaps(P.p.x, P.p.y, P.p.z, n) < 0) P.h = n; } else P.h = Math.max(wantH, P.h - 6 * dt);
  P.eye = damp(P.eye, (P.slide ? .82 : P.h - .14), 14, dt);
  axisMove('x', P.v.x * dt); axisMove('z', P.v.z * dt);
  const was = P.ground, vy = P.v.y; if (!P.ground || P.v.y > 0) P.v.y -= 19 * dt;
  let ny = P.p.y + P.v.y * dt; const fl = floorAt(P.p.x, P.p.z, P.p.y + .02);
  if (P.v.y <= 0 && ny <= fl + .001) { ny = fl; if (!was && vy < -2) { sp.land.v.y -= Math.min(2.2, -vy * .22); Snd.play('land', null, Math.min(1, -vy / 9)); noise(P.p, vy < -7 ? 9 : 5); } P.v.y = 0; P.ground = true; }
  else if (was && P.v.y <= 0 && P.p.y - fl < .46) { P.stepOff += P.p.y - fl; ny = P.pp.y = fl; P.v.y = 0; P.ground = true; }
  else { P.ground = false; if (P.v.y > 0 && overlaps(P.p.x, ny, P.p.z, P.h) >= 0) { P.v.y = 0; ny = P.p.y; } }
  P.p.y = ny; P.stepOff = damp(P.stepOff, 0, 13, dt);
  P.spd = Math.hypot(P.v.x, P.v.z);
  if (P.ground && !P.slide && P.spd > .5) { const o = P.stride; P.stride += P.spd * dt / (P.sprint ? 1.36 : P.crouch ? .8 : .95) * Math.PI; if (Math.floor(o / Math.PI) !== Math.floor(P.stride / Math.PI)) { Snd.play('step', null, P.sprint ? .8 : P.crouch ? .12 : .4); if (P.sprint) noise(P.p, 9); else if (!P.crouch && P.spd > 3) noise(P.p, 3.5); } }
}
function habilidade() { // uma por personagem, tecla G
  if (P.dead || P.vault || P.cd > 0) { if (P.cd > 0) Snd.play('click'); return; } const V = hero.V; P.cd = V.rec; P.ab = V.dur; feed(V.hab, V.txt);
  if (V.id === 'fio') { const ix = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy.x, iz = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0) + joy.y, L = Math.hypot(ix, iz), a = L > .1 ? ix / L : 0, b = L > .1 ? iz / L : -1, s = Math.sin(P.yaw), c = Math.cos(P.yaw); P.v.x = (a * c + b * s) * 17; P.v.z = (-a * s + b * c) * 17; P.v.y = Math.max(P.v.y, 1.2); P.ground = false; Snd.play('spin'); sp.land.v.y -= .3; sp.sway.v.z += a * 2; }
  else Snd.play(V.id === 'eco' ? 'huh' : V.id === 'casca' ? 'slide' : 'cloth'); if (V.id === 'eco') Snd.play('boost', null, .3);
}
function toggleCrouch() { if (P.sprint && P.ground && P.slideCd <= 0 && P.spd > 5) { const k = 9.4 / P.spd; P.v.x *= k; P.v.z *= k; P.slide = 1.15; P.slideCd = .9; P.crouch = true; Snd.play('slideMove'); noise(P.p, 6); } else if (P.slide) { P.slide = 0; P.crouch = true; } else P.crouch = !P.crouch; }

/* ============ 10. ARMA ============ */
const snacking = () => W.act === 'can' || W.act === 'split';
const muzzleZ = () => W.supp ? -30.6 : -14;
const toWorld = (v, out) => { // ponto do espaço da arma -> mundo, corrigindo a diferença de campo de visão
  if (P.third) return hero.gun.localToWorld(out.copy(v)); vm.updateMatrixWorld(); vm.localToWorld(out.copy(v)); const k = Math.tan(cam.fov * Math.PI / 360) / Math.tan(vcam.fov * Math.PI / 360); out.x *= k; out.y *= k; return cam.localToWorld(out);
};
const dirV = V3(), orV = V3();
function fire() {
  if (W.act === 'inspect') W.act = null;
  if (W.act || P.dead) return; if (P.sprint) { keys.ShiftLeft = false; P.sprint = false; }
  if (W.mag <= 0) { Snd.play('click'); W.cd = .2; W.trig = 1; if (W.res > 0) reload(); return; }
  W.mag--; W.shots++; W.cd = .17; W.trig = 1; W.slideT = 1; if (!W.mag) W.lock = true;
  const L = !W.supp; Snd.play(L ? 'loud' : 'supp', null, L ? .9 : .75); noise(P.p, L ? 48 : 8.5);
  const a = P.ads, k = (L ? 1.45 : 1) * (P.crouch ? .82 : 1);
  sp.kickP.v.add(V3((Math.random() - .5) * .25, .22 * k, (1.5 - a * .4) * k)); sp.kickR.v.add(V3((3.4 - a * 1.5) * k, (Math.random() - .5) * 1.1, (Math.random() - .5) * 2.2));
  sp.cam.v.add(V3(.34 * k, (Math.random() - .5) * .2 * k, (Math.random() - .5) * .1)); P.pitch += .0052 * k; P.yaw += (Math.random() - .5) * .004 * k;
  W.heat = Math.min(1, W.heat + .11);
  const spread = a > .8 ? .0012 : .006 + P.spd * .0022 + (P.ground ? 0 : .03) - (P.crouch ? .002 : 0);
  cam.updateMatrixWorld(); dirV.set((Math.random() - .5) * 2 * spread, (Math.random() - .5) * 2 * spread, -1).normalize().transformDirection(cam.matrixWorld);
  orV.setFromMatrixPosition(cam.matrixWorld); if (P.third) orV.addScaledVector(dirV, 2);
  shoot(orV, dirV);
  const mz = toWorld(V3(0, 0, muzzleZ()), V3()); puff(mz, dirV, L ? 9 : 5); if (L) { wFlash.position.copy(mz); wFlash.intensity = 60; vFlash.intensity = 2.5; } else { vFlash.intensity = .35; }
  flash.visible = true; flash.material.rotation = Math.random() * 6; flash.scale.setScalar(L ? 15 : 3.2); flash.position.set(0, 0, muzzleZ() - (L ? 3 : .6)); flash.material.opacity = L ? 1 : .55;
  tracer(mz, hitP, 0xffb45a, .5); env('b', r2(mz.x), r2(mz.y), r2(mz.z), r2(hitP.x), r2(hitP.y), r2(hitP.z), W.imp ? 1 : 0, ...(W.imp || [])); ejectCase();
}
const hitP = V3();
function shoot(o, d) {
  let best = rayBoxes(o, d, 120), n = hitN.clone(), en = null, zone = '';
  for (const e of foes) if (!e.dead) { const h = e.ray(o, d, best); if (h) { best = h.t; en = e; zone = h.zone; } }
  let jog = null; if (N.on && N.modo === 'duelo') for (const r of outros()) if (!r.P.dead) { const h = Foe.prototype.ray.call({ p: V3(r.P.p.x, r.P.p.y - (1.8 - r.P.h), r.P.p.z), yaw: r.P.yaw }, o, d, best); if (h) { best = h.t; jog = r; en = null; zone = h.zone; } }
  if (best === Infinity) best = 120; hitP.copy(o).addScaledVector(d, best);
  if (jog) { W.hits++; env('h', jog.peer, zone === 'head' ? 90 : zone === 'body' ? 34 : 22); hitMark = { t: 1, k: false }; Snd.play(zone === 'head' ? 'crit' : 'hit', null, .55); sparks(hitP, d.clone().negate(), 9, 0); W.imp = 0; return; }
  W.imp = !en && best < 120 ? [r2(n.x), r2(n.y), r2(n.z)] : 0;
  if (en) { W.hits++; en.damage(zone === 'head' ? 150 : zone === 'body' ? 42 : 28, d, zone); sparks(hitP, d.clone().negate(), 9, 0); }
  else if (best < 120) { decal(hitP, n); sparks(hitP, n, 6, 0xffffff); Snd.play('wall', hitP, .7); noise(hitP, 5, true); }
}
function startAct(a, dur) { W.act = a; W.t = 0; W.dur = dur; W.ev = 0; mouse.ads = false; $('bAds')?.classList.remove('on'); }
function eat(k) { if (P.dead || P.vault || (W.act && W.act !== 'inspect')) return; if (!P[k]) { Snd.play('click'); feed(k === 'can' ? 'Sem Zumbido' : 'Sem banana split', 'procure pelo andar'); return; } startAct(k, k === 'can' ? 2.05 : 4.5); cup.can.visible = k === 'can'; cup.split.visible = k === 'split'; cup.can.open.visible = false; cup.can.tab.rotation.x = 0; cup.split.balls.forEach(b => { b.visible = true; b.scale.setScalar(1); }); spoon.bite.visible = false; cup.split.top.visible = true; }
function reload() { if ((W.act && W.act !== 'inspect') || W.mag >= 13 || W.res <= 0 || P.dead) return; W.empty = W.lock; startAct('reload', W.empty ? 2.25 : 1.95); }
const inspect = () => { if (!W.act) startAct('inspect', 5.1); };
const kf = (t, K) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const u = smooth((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); return K[i][1].map((v, j) => lerp(K[i - 1][1][j], v, u)); } return K[K.length - 1][1]; };
const O3 = [0, 0, 0], AWAY = [-7, -26, 10], HA = [-6, -27, 9];
let act = { gp: O3, gr: O3 };
const ev = (t, i, f) => { if (W.t >= t && W.ev === i) { W.ev++; f(); } };
function weaponAnim(dt) {
  if (P.boost > 0 && W.act === 'reload') W.t += dt * .3; W.cd -= dt; W.buf -= dt; if (W.buf > 0 && W.cd <= 0) { W.buf = 0; fire(); }
  W.slideT = Math.max(0, W.slideT - dt / .095); W.trig = Math.max(0, W.trig - dt * 7); W.heat = Math.max(0, W.heat - dt * .09);
  let sl = W.slideT > 0 ? Math.sin(Math.min(1, (1 - W.slideT) * 1.15) * Math.PI) : 0; if (W.lock) sl = W.slideT > .55 ? sl : .92; gun.slide.position.z = Math.max(0, sl) * 4.3;
  gun.trigger.rotation.x = -W.trig * .28; hands.index.rotation.y = -W.trig * .09;
  let gp = O3, gr = O3, lh = O3; const H = hands; H.gripL.visible = true; H.hold.visible = false; gun.mag.visible = true; gun.mag.position.copy(MAG0); gun.supp.visible = W.supp; gun.supp.position.set(0, 0, -12.5); gun.supp.rotation.z = 0;
  gun.root.position.set(0, 0, 0); gun.root.rotation.set(0, 0, 0); let sn = null; W.spn = null;
  if (W.act) {
    W.t += dt; const t = W.t;
    if (snacking()) {
      const E = W.dur, can = W.act === 'can', DN = [7, -24, 9]; gp = kf(t, [[0, O3], [.32, DN], [E - .36, DN], [E, O3]]); gr = kf(t, [[0, O3], [.32, [-.5, .3, .3]], [E - .36, [-.6, .4, .4]], [E, O3]]); lh = kf(t, [[0, O3], [.25, AWAY], [E - .3, AWAY], [E, O3]]);
      const A = [-.2, -.42, -.25, .5, .4, 0], H0 = can ? [-.055, -.105, -.33, .12, .15, .06] : [-.045, -.15, -.37, .3, .25, 0];
      if (can) { const MO = [-.012, -.062, -.2, 1.25, .1, .1], g = Math.sin(t * 21) * .012; sn = kf(t, [[.12, A], [.45, H0], [.78, H0], [1.0, MO], [1.52, [MO[0], MO[1] + .012, MO[2], 1.55, .1, .1]], [1.68, H0], [1.86, [-.22, -.05, -.42, -.6, .4, .9]]]).slice(); if (t > 1 && t < 1.5) sn[1] += g;
        ev(.58, 0, () => { Snd.play('fizz'); cup.can.open.visible = true; sp.sway.v.x += .6; spray(); }); cup.can.tab.rotation.x = -smooth((t - .5) / .1) * .9 + smooth((t - .66) / .12) * .8; [1.02, 1.2, 1.38].forEach((q, i) => ev(q, i + 1, () => Snd.play('gulp'))); ev(1.62, 4, () => { P.can--; P.boost = 14; Snd.play('boost'); feed('Zumbido!', 'mais rápido e com pulo duplo'); sp.cam.v.x -= .5; }); ev(1.84, 5, tossCan); if (t > 1.84) sn = null; }
      else { // colherada: enche na bola, sobe até a boca, volta
        const BW = [-.035, -.165, -.36, .3, .12, 0]; sn = kf(t, [[.12, A], [.5, BW], [3.95, BW], [4.3, A]]); if (t > 4.3) sn = null;
        const R0 = [.05, -.1, -.33, 1, .06], S = [[-.035, -.072, -.36], [-.075, -.09, -.355], [.005, -.09, -.355]], K1 = [[.35, [.16, -.3, -.3, 1, .2]], [.66, R0]]; for (let i = 0; i < 3; i++) { const b = .72 + i * 1.04, c = S[i]; K1.push([b + .1, [c[0] + .012, c[1] + .03, c[2] + .012, 1, -.32]], [b + .28, [c[0], c[1] - .006, c[2], 1, -.36]], [b + .38, [c[0] - .004, c[1] + .004, c[2], 1.02, -.2]], [b + .5, [c[0], c[1] + .034, c[2] + .02, 1.08, .03]], [b + .76, [-.004, -.05, -.15, 1.5, .02]], [b + .86, [-.004, -.047, -.125, 1.62, .1]], [b + 1.02, [.03, -.085, -.3, 1.05, .04]]); } K1.push([3.95, R0], [4.25, [.16, -.32, -.3, 1, .2]]);
        W.spn = t > .35 && t < 4.25 ? kf(t, K1) : null;
        for (let i = 0; i < 3; i++) { const b = .72 + i * 1.04; ev(b + .36, i * 2, () => { const B2 = [1, 0, 2][i]; if (!i) cup.split.top.visible = false; cup.split.balls[B2].scale.setScalar(.62); spoon.bite.visible = true; spoon.ch.visible = !i; spoon.bite.children[0].material.color.set([0xfff3da, 0xff8fb3, 0x6b3a20][i]); Snd.play('cloth', null, .5); }); ev(b + .86, i * 2 + 1, () => { spoon.bite.visible = false; Snd.play('nom'); P.hp = Math.min(MX() + 50, P.hp + 50); }); }
        ev(3.9, 6, () => { P.split--; Snd.play('yum'); W.sweet = 3; feed('Banana split', 'vida cheia e mais um pouco'); }); }
    } else
    if (W.act === 'reload') {
      const E = W.dur; gp = kf(t, [[0, O3], [.3, [-3, 9.5, 1]], [.95, [-3, 10, 1]], [1.04, [-3, 11, .6]], [1.2, [-3, 9.5, 1]], [E - .42, [-2, 4, 1.5]], [E, O3]]); gr = kf(t, [[0, O3], [.3, [.34, .42, -.72]], [.95, [.36, .44, -.76]], [1.04, [.42, .44, -.74]], [1.2, [.34, .4, -.7]], [E - .42, [.14, .12, -.2]], [E, O3]]);
      ev(.2, 0, () => { Snd.play('click'); dropMag(); }); ev(.5, 1, () => Snd.play('cloth', null, .7)); ev(1.0, 2, () => { Snd.play('clack'); const n = Math.min(12 + (W.empty ? 0 : W.mag > 0 ? 1 : 0) - W.mag, W.res); W.mag += n; W.res -= n; }); ev(E - .42, 3, () => { if (W.lock) { W.lock = false; W.slideT = .5; Snd.play('slide'); sp.kickP.v.z -= .5; sp.kickR.v.x -= 1.2; } });
      if (t < .4) lh = kf(t, [[.05, O3], [.38, AWAY]]); else if (t < 1.52) { H.gripL.visible = false; H.hold.visible = true; const o = kf(t, [[.42, HA], [.82, [-.5, -11, 2.8]], [1.0, O3], [1.14, O3], [1.5, HA]]); H.hold.position.copy(MAG0).add(_a.set(...o)); H.hold.rotation.set(MAG_TILT, 0, 0); if (t < 1.0) gun.mag.position.copy(H.hold.position); } else lh = kf(t, [[1.52, AWAY], [E - .06, O3]]);
      gun.mag.visible = t < .2 || t > .42;
    } else if (W.act === 'inspect') {
      gp = kf(t, [[0, O3], [.6, [-6, 5, -2]], [2, [-5, 5.5, -2]], [2.55, [-13, 5, -3]], [3.2, [-12, 5, -3]], [3.5, [-3, 5, -4]], [4.2, [-3, 5, -4]], [4.45, [-1, 1.5, 0]], [5.1, O3]]); gr = kf(t, [[0, O3], [.6, [.16, -1.02, -.16]], [2, [.05, -1.18, -.32]], [2.55, [.2, 1.02, .3]], [3.2, [.3, .9, .4]], [3.5, [.1, -.5, -.1]], [4.2, [.1, -.55, -.1]], [4.45, [-.08, 0, 0]], [5.1, O3]]);
      ev(.05, 0, () => Snd.play('cloth')); ev(2.1, 1, () => Snd.play('cloth')); lh = kf(t, [[0, O3], [.4, AWAY], [4.55, AWAY], [5.05, O3]]); const u = clamp((t - 3.55) / .62, 0, 1), sa = smooth(u) * 12.566; ev(3.5, 2, () => Snd.play('spin')); if (u > 0 && u < 1) { gun.root.rotation.x = sa; gun.root.position.set(0, -4.2 - (-4.2 * Math.cos(sa) + 2.6 * Math.sin(sa)), -2.6 - (-4.2 * Math.sin(sa) - 2.6 * Math.cos(sa))); }
    }
    else if (W.act === 'draw') { gp = kf(t, [[0, [4, -26, 8]], [.38, [0, 1, -1]], [.62, [0, 0, .4]], [.95, O3]]); gr = kf(t, [[0, [-1.2, .7, .9]], [.38, [.2, -.1, -.12]], [.95, O3]]); ev(.02, 0, () => Snd.play('cloth')); ev(.44, 1, () => { W.slideT = 1; Snd.play('clack'); sp.kickR.v.x += 1.6; }); }
    if (W.t >= W.dur) W.act = null;
  }
  if (snacking()) { H.gripL.visible = W.t < .25 || W.t > W.dur - .3; } W.sweet = Math.max(0, (W.sweet || 0) - dt); W.snk = sn; vl.visible = !!sn; hero.snack.visible = !!sn; hero.can.visible = cup.can.visible; hero.split.visible = cup.split.visible;
  H.left.position.set(...lh); act.gp = gp; act.gr = gr;
  gun.muzzle.position.z = muzzleZ(); M.heat.emissiveIntensity = Math.max(0, W.heat - .15) * 2.2;
}
const amt0 = () => vb.amt || 0;
let vb = { sprint: 0, crouch: 0, air: 0 };
function viewmodel(dt, ldx, ldy) {
  const idle = G.time, a = smooth(P.ads), free = 1 - a * .86;
  vb.sprint = damp(vb.sprint, P.sprint && !W.act && W.cd < -.1 ? 1 : 0, 9, dt); vb.crouch = damp(vb.crouch, P.crouch ? 1 : 0, 8, dt); vb.air = damp(vb.air, P.ground ? 0 : clamp(P.v.y * .1, -1, 1), 8, dt);
  sp.sway.t.set(clamp(-ldy * .9, -.12, .12), clamp(-ldx * .9, -.16, .16), clamp(-ldx * 1.1, -.2, .2)); const s = Math.sin(P.yaw), c = Math.cos(P.yaw), lx = P.v.x * c - P.v.z * s, lz = P.v.x * s + P.v.z * c;
  const ax = (lx - (vb.lx || 0)) / dt, az = (lz - (vb.lz || 0)) / dt; vb.lx = lx; vb.lz = lz; sp.acc.t.set(clamp(az * .0016, -.07, .07), clamp(ax * .0012, -.05, .05), clamp(-ax * .0026, -.11, .11));
  sp.charm.t.set(-vm.rotation.x, 0, -vm.rotation.z); sp.charm.v.x += (ldy * 9 + sp.kickP.v.z * .5 + az * .012) * dt * 12; sp.charm.v.z += (ldx * 11 + ax * .012 + Math.sin(P.stride) * amt0() * .6) * dt * 12;
  sp.move.t.set(-lx * .0026, -Math.abs(lz) * .0008, lz * .0024); for (const k in sp) sp[k].step(dt);
  const amt = clamp(P.spd / 4.4, 0, 1.6) * (P.ground && !P.slide ? 1 : 0); vb.amt = damp(vb.amt || 0, amt, 9, dt); const f = P.stride, A = vb.amt * free * (.4 + cfg.bob * .6);
  const S = smooth(vb.sprint), bx0 = Math.sin(f) * (.0085 + S * .012) * A, by0 = Math.cos(f * 2) * -(.0052 + S * .006) * A, hp = [.078, -.101, -.35], ad = [0, -SIGHT * .01, -.31], pz = t => lerp(hp[t], ad[t], a);
  const br = Math.sin(idle * 1.5) * .0016 * free, sl = P.slide ? 1 : 0; vb.sl = damp(vb.sl || 0, sl, 10, dt);
  vm.position.set(pz(0) + bx0 + br * .6 + sp.move.x.x * free + sp.kickP.x.x * .02 + act.gp[0] * .01 - S * .02 + P.lean * .012, pz(1) + by0 + br + sp.move.x.y * free + sp.land.x.y * .05 * free + sp.kickP.x.y * .09 * (1 - a * .6) + act.gp[1] * .01 - S * .035 - vb.air * .02 * free - vb.crouch * .004, pz(2) + sp.move.x.z * free + sp.kickP.x.z * .42 + act.gp[2] * .01 + S * .02);
  vm.rotation.set(sp.sway.x.x * free + sp.kickR.x.x * (.62 - a * .38) + act.gr[0] - S * .42 + sp.land.x.y * .1 + sp.acc.x.x * free + Math.cos(f * 2 + .6) * (.008 + S * .02) * A + vb.air * .09 * free, sp.sway.x.y * free + sp.kickR.x.y * .35 + act.gr[1] + S * .55 + sp.acc.x.y * free + Math.sin(f + .4) * (.012 + S * .05) * A, sp.sway.x.z * free + sp.kickR.x.z * .3 + act.gr[2] + S * .2 + sp.acc.x.z * free + lx * -.011 * free + bx0 * 2 - vb.crouch * .06 * free - vb.sl * .3, 'YXZ');
  { const e = gun.dot; vm.updateMatrixWorld(true); _a.set(0, 0, 0); gun.root.worldToLocal(_a); e.position.x = _a.x; e.position.y = _a.y - gun.slide.position.y; e.visible = Math.abs(_a.x) < 1.45 && _a.y > 2.75 && _a.y < 4.85; gun.charm.rotation.set(sp.charm.x.x, 0, sp.charm.x.z); }
  if (W.snk) { const q = W.snk; vl.position.set(q[0] + bx0 * .6 + sp.move.x.x, q[1] + by0 * .6 + br + sp.land.x.y * .04, q[2]); vl.rotation.set(q[3] + sp.sway.x.x * .6, q[4] + sp.sway.x.y * .6, q[5] + sp.sway.x.z * .5); }
  vr.visible = !!W.spn; if (W.spn) { const q = W.spn; poseSpoon(vr.quaternion, q[3], q[4]); _a.set(0, .063, 0).applyQuaternion(vr.quaternion); vr.position.set(q[0] - _a.x + bx0 * .4, q[1] - _a.y + br, q[2] - _a.z); }
  if (P.vault) { const k = Math.sin(Math.min(1, P.vault.t) * Math.PI); vm.position.y -= k * .05; vm.rotation.x += k * .3; vm.rotation.z += k * .35; }
  const inv = cam.quaternion.clone().invert(); vSun.position.copy(SUN).applyQuaternion(inv); vHemi.position.set(0, 1, 0).applyQuaternion(inv);
  vb.lit = damp(vb.lit ?? 1, rayBoxes(cam.position, SUN, 60) === Infinity ? 1 : 0, 10, dt); vSun.intensity = .25 + vb.lit * 3; vHemi.intensity = .9 + vb.lit * .45;
}
/* corpo do herói: passada, agachamento, deslize e mira */
const N = { on: false, rem: new Map(), host: true, modo: 'coop', run: 0, sc: 0, seq: 0, ev: [], acc: 0, o: 0 }, HV0 = { amt: 0, sl: 0, dx: 0, dz: -1, hy: 0, feet: 0, turn: 0, air: 0, run: 0, pit: 0, leanX: 0, leanZ: 0, vx: 0, vz: 0, blink: 2, vault: 0 };
let hv = { ...HV0 };
const wrap = a => { a = (a + Math.PI) % 6.283185; return (a < 0 ? a + 6.283185 : a) - Math.PI; };
function animHero(dt, menu) {
  const s = Math.sin(P.yaw), c = Math.cos(P.yaw), lx = P.v.x * c - P.v.z * s, lz = P.v.x * s + P.v.z * c, v = Math.hypot(lx, lz), T0 = G.time;
  hv.sl = damp(hv.sl, P.slide ? 1 : 0, 11, dt); hv.vault = damp(hv.vault, P.vault ? 1 : 0, 14, dt); hv.air = damp(hv.air, P.ground || P.vault ? 0 : 1, 10, dt); hv.amt = damp(hv.amt, P.ground && !P.slide ? Math.min(v / 4.4, 1.6) : 0, 9, dt); hv.run = damp(hv.run, P.sprint ? 1 : 0, 7, dt);
  // inclina o corpo conforme a aceleração, com inércia
  const ax = (lx - hv.vx) / dt, az = (lz - hv.vz) / dt; hv.vx = lx; hv.vz = lz; hv.leanX = damp(hv.leanX, clamp(lz * .024 + az * .006, -.3, .24), 7, dt); hv.leanZ = damp(hv.leanZ, clamp(-lx * .02 - ax * .005, -.2, .2), 7, dt);
  // quadril segue a direção do passo; parado, os pés só giram quando o tronco passa de 45 graus
  if (v > .5) { let a = Math.atan2(-lx, -lz); if (Math.abs(a) > 1.75) a = wrap(a + Math.PI); hv.hy = damp(hv.hy, clamp(a, -1, 1), 9, dt); hv.feet = P.yaw + hv.hy; hv.turn = 0; const k = 1 - Math.exp(-11 * dt); hv.dx += (lx / v - hv.dx) * k; hv.dz += (lz / v - hv.dz) * k; }
  else { let d = wrap(hv.feet - P.yaw); if (Math.abs(d) > .8 && hv.turn <= 0) hv.turn = 1; if (hv.turn > 0) { hv.turn -= dt * 2.6; hv.feet -= d * (1 - Math.exp(-9 * dt)); d = wrap(hv.feet - P.yaw); } hv.hy = damp(hv.hy, clamp(d, -1.1, 1.1), 20, dt); }
  const hy = menu ? .32 : hv.hy, ch = Math.cos(hy), sh = Math.sin(hy), crouch = clamp((1.8 - P.h) / .7, 0, 1), am = Math.min(1, hv.amt), st = P.stride, V = hero.V, br = Math.sin(T0 * V.resp), quique = V.id === 'fio' ? Math.pow(Math.abs(Math.sin(T0 * 5.2)), 3) * 1.6 * (1 - am) : 0;
  const bob = (Math.cos(st * 2 + .5) * (1.8 + hv.run * 2.2)) * am; hero.hip.position.set(Math.sin(st) * -1.6 * am + (menu ? 3.2 + Math.sin(T0 * .55) * 1.2 : 0), lerp(lerp(89 - am * 2 - hv.run * 3, 56, crouch * (1 - hv.sl)), 36, hv.sl) + bob + sp.land.x.y * 90 * (P.third || menu ? 1 : 0) + br * .25, 0);
  hero.hip.position.y += quique; const HY = hero.hip.position.y; hero.hip.position.y *= V.ll;
  hero.hip.rotation.set(hv.leanX * .5 - crouch * .1 + hv.sl * .55, hy + Math.sin(st) * -.16 * am, hv.leanZ * .5 + Math.sin(st) * .055 * am + (menu ? .06 : 0) - P.lean * .1, 'YXZ');
  hero.legs.forEach((g, i) => {
    const ph = st + (i ? Math.PI : 0), S = Math.sin(ph), sw = -Math.cos(ph), fwd = -Math.sign(hv.dz * ch + hv.dx * sh || -1), len = (25 + hv.run * 13) * hv.amt / Math.max(1, hv.amt * .82), up = Math.max(0, S);
    const X = hv.dx * ch - hv.dz * sh, Z = hv.dx * sh + hv.dz * ch; // direção do passo no referencial do quadril
    let lift = up * (8 + hv.run * 15) * am + Math.max(0, Math.sin(ph + .55)) * up * hv.run * 14, fx = X * sw * len + g.s * (3 + crouch * 6), fz = Z * sw * len + (i ? -9 : 9) * (1 - am) * (1 + crouch * 1.3) + (S > 0 ? hv.run * 9 * up * am * fwd : 0), fy = 9.4 + lift;
    let toe = am * (S > 0 ? (sw < 0 ? -.75 - hv.run * .5 : .38) * up * fwd : -.12 * Math.max(0, -sw) * fwd) + (S < 0 && sw * fwd < -.4 ? -.35 * am * (-sw * fwd - .4) : 0);
    if (hv.turn > 0) fy += Math.max(0, Math.sin((hv.turn + (i ? .5 : 0)) * 6.283)) * 7;
    fx += g.s * (V.base - 1) * 4 * (1 - am * .6); if (menu) { fx = (i ? 11 : -7) * (V.base > 1 ? 1.5 : V.base < 1 ? .72 : 1); fz = V.id === 'eco' ? (i ? -2 : 2) : V.id === 'casca' ? (i ? -7 : 3) : i ? -13 : 8; fy = 9.4 + (V.id === 'fio' && !i ? 5 : 0); toe = V.id === 'fio' && !i ? -.55 : 0; }
    const A = hv.air * (1 - hv.vault), tuck = clamp(P.v.y * .12, -.6, 1); fy = lerp(fy, i ? 36 + tuck * 8 : 20 - tuck * 4, A * .8); fz = lerp(fz, i ? -20 : 22, A); toe = lerp(toe, i ? -.15 : -.7, A);
    fy = lerp(fy, i ? 52 : 30, hv.vault * .85); fz = lerp(fz, i ? -24 : 16, hv.vault); fx = lerp(fx, g.s * 8, hv.sl); fz = lerp(fz, i ? -78 : -70, hv.sl); fy = lerp(fy, i ? 13 : 9, hv.sl); toe = lerp(toe, .55, hv.sl);
    legIK(g, fx, fy - (HY - 4), fz, toe - hero.hip.rotation.x * .8);
  });
  hero.tick(T0, P.ab, dt);
  // tronco contra-gira e estabiliza a cabeça
  hv.pit = damp(hv.pit, menu ? .03 : P.pitch, 26, dt); const pit = hv.pit, sn = W.snk, tw = Math.sin(st - .35) * (.1 + hv.run * .12) * am, low = menu ? .42 + br * .012 : damp(hv.low || 0, vb.sprint * (P.third ? .62 : 0) + (sn ? .8 : 0), 10, dt); hv.low = menu ? 0 : low;
  hero.upper.rotation.set(V.inc + (menu && V.id === 'fio' ? -.04 : 0) + hv.leanX * .6 - crouch * .2 + pit * .32 - hv.sl * .4 - hv.run * .1 + sp.kickR.x.x * .06, -hero.hip.rotation.y + tw * .5 + (menu ? .1 : 0), -hero.hip.rotation.z * 1.25 + hv.leanZ * .3 - P.lean * .16, 'YXZ');
  hero.head.rotation.set(pit * .5 - hero.upper.rotation.x * .45 - hv.leanX * .4, (menu ? (V.id === 'eco' ? Math.round(Math.sin(T0 * .4) * 2.5) * .16 : V.id === 'fio' ? Math.sin(T0 * 1.7) * .3 : V.id === 'casca' ? Math.sin(T0 * .3) * .15 : Math.sin(T0 * .5) * .22) + .1 : 0) - tw * .5 + sp.sway.x.y * .8, -hero.upper.rotation.z * .5 + (menu ? -.05 : 0) + (V.id === 'eco' ? .19 : 0), 'YXZ'); if (sn && !menu) hero.head.rotation.x += clamp((sn[3] - .4) * .5, 0, .5); hero.ant.rotation.set(sp.acc.x.x * 4 + Math.sin(T0 * 7) * .02, 0, -.12 + sp.acc.x.z * 3 + Math.sin(st * 2) * .06 * am);
  const pp = pit * .68 - low + crouch * .16, sw2 = Math.sin(st) * am * (1 + hv.run * 2.5);
  hero.gun.position.set((menu ? 1 : 3.5 - a01() * 2) + sw2 * .8 + sp.kickP.x.x * 20, 40 * V.th + br * .35 + Math.sin(pp) * 38 - (menu ? 5 : 1) + a01() * 9 + Math.cos(st * 2) * am * .9, -Math.cos(pp) * (menu ? 35 : 43) + sp.kickP.x.z * 45);
  hero.gun.rotation.set(pp + sp.kickR.x.x * .55 + (snacking() ? 0 : act.gr[0]), (snacking() ? 0 : act.gr[1] * .6) + (menu ? .5 : 0) + hv.run * .25 * (P.third ? 1 : 0) - tw * .4, (snacking() ? 0 : act.gr[2] * .6) + (menu ? .12 : 0), 'YXZ');
  if (sn) { const m = clamp((sn[3] - .3) / .9, 0, 1); hero.snack.position.set(lerp(-9, -1.5, m), lerp(38, 57, m), lerp(-33, -19, m)); hero.snack.rotation.set(sn[3], .2, .1); if (hero.split.visible) hero.snack.position.y -= 6; }
  hero.spn.visible = !!W.spn; if (W.spn) { const q = W.spn, m = smooth((q[2] + .34) / .2); poseSpoon(hero.spn.quaternion, 1, .2 + m * .3); _a.set(0, 7, 0).applyQuaternion(hero.spn.quaternion); hero.spn.position.set(lerp(-8, 0, m), lerp(44, 60, m) + (V.th - 1) * 41, lerp(-33, -13, m)).sub(_a); hero.spn.children.at(-1).visible = spoon.bite.visible; }
  if (!hero.rem) hero.pairs.forEach(([o, t]) => { t.position.copy(o.position); t.quaternion.copy(o.quaternion); t.visible = o.visible; });
  hero.root.updateMatrixWorld(true); const wr = sn ? hero.wr[3] : !hero.rem && hands.hold.visible ? hero.wr[2] : hero.wr[0];
  armIK(hero.arms[0], hero.upper.worldToLocal(wr.getWorldPosition(V3()))); armIK(hero.arms[1], hero.upper.worldToLocal(hero.wr[W.spn ? 4 : 1].getWorldPosition(V3())));
  if (P.third || menu) { ribbons(dt, T0); hv.blink -= dt; if (hv.blink < -.12) hv.blink = 1.6 + Math.random() * 3.5; drawFace(W.sweet > 0 || (sn && hero.split.visible) ? 'doce' : P.boost > 0 ? 'turbo' : foes.some(f => !f.dead && f.st === 'fight' && !menu) ? 'alerta' : 'calmo', T0, hero.V.id, P.ab, hero.face); }
}
const a01 = () => smooth(P.ads);

/* ============ 11. EFEITOS ============ */
const soft = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.4, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const starT = canvasTex(128, 128, g => { g.translate(64, 64); const r = g.createRadialGradient(0, 0, 0, 0, 0, 34); r.addColorStop(0, '#fff'); r.addColorStop(.4, 'rgba(255,190,90,.9)'); r.addColorStop(1, 'rgba(255,110,20,0)'); g.fillStyle = r; g.fillRect(-64, -64, 128, 128); g.fillStyle = 'rgba(255,205,120,.85)'; for (let i = 0; i < 5; i++) { g.rotate(6.283 / 5); g.beginPath(); g.moveTo(-6, 0); g.lineTo(0, -62); g.lineTo(6, 0); g.fill(); } });
const flash = new T.Sprite(new T.SpriteMaterial({ map: starT, blending: T.AdditiveBlending, depthWrite: false, transparent: true })); flash.visible = false; vm.add(flash);
const smoke = Array.from({ length: 36 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: soft, color: 0xf2f8fa, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; s.v = V3(); scene.add(s); return s; }); let si = 0;
function puff(p, d, n) { for (let i = 0; i < n; i++) { const s = smoke[si++ % 36]; s.visible = true; s.life = s.max = .35 + Math.random() * .5; s.position.copy(p).addScaledVector(d, .05); s.v.copy(d).multiplyScalar(1.3 * Math.random() + .15).add(V3((Math.random() - .5) * .3, .12 + Math.random() * .25, (Math.random() - .5) * .3)); s.sz = .03 + Math.random() * .04; s.o = .2; } }
const sparkM = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial(), 160), sk = Array.from({ length: 160 }, () => ({ l: 0, p: V3(), v: V3(), s: 0 })); sparkM.frustumCulled = false; scene.add(sparkM); let ki = 0; const mt = new T.Matrix4(), sc = V3(), cc = new T.Color(); for (let i = 0; i < 160; i++) { sparkM.setMatrixAt(i, mt.makeScale(0, 0, 0)); sparkM.setColorAt(i, cc.set(0xffffff)); }
function sparks(p, n, k, col) { for (let i = 0; i < k; i++) { const j = ki++ % 160, s = sk[j]; s.l = .25 + Math.random() * .4; s.p.copy(p); s.v.copy(n).multiplyScalar(1 + Math.random() * 3).add(V3((Math.random() - .5) * 4, Math.random() * 3, (Math.random() - .5) * 4)); s.s = .012 + Math.random() * .025; sparkM.setColorAt(j, cc.set(col || [0xff9d1c, 0xffffff, 0xe79a97][i % 5])); } sparkM.instanceColor.needsUpdate = true; }
const holeT = canvasTex(64, 64, g => { let r = g.createRadialGradient(32, 32, 3, 32, 32, 30); r.addColorStop(0, 'rgba(20,14,10,1)'); r.addColorStop(.25, 'rgba(30,22,16,.95)'); r.addColorStop(.4, 'rgba(230,215,190,.5)'); r.addColorStop(1, 'rgba(230,215,190,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const decals = Array.from({ length: 48 }, () => { const m = new T.Mesh(new T.PlaneGeometry(.13, .13), new T.MeshBasicMaterial({ map: holeT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); m.visible = false; scene.add(m); return m; }); let di = 0;
function decal(p, n) { const m = decals[di++ % 48]; m.visible = true; m.position.copy(p).addScaledVector(n, .006); m.lookAt(_a.copy(p).add(n)); m.rotateZ(Math.random() * 6); }
const tr = Array.from({ length: 16 }, () => { const m = new T.Mesh(new T.CylinderGeometry(.007, .007, 1, 5).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false })); m.visible = false; scene.add(m); return m; }); let ti = 0;
function tracer(a, b, col, o) { const m = tr[ti++ % 16]; m.a = a.clone(); m.b = b.clone(); m.d = a.distanceTo(b); m.t = 0; m.o = o; m.material.color.set(col); m.visible = m.d > 1; }
const cg = new T.CylinderGeometry(.0058, .0058, .021, 10), cases = Array.from({ length: 22 }, () => { const m = new T.Mesh(cg, M.brass); m.visible = false; m.castShadow = true; m.v = V3(); m.w = V3(); scene.add(m); return m; }); let ci = 0;
function ejectCase() { const m = cases[ci++ % 22]; m.visible = true; m.rest = false; toWorld(V3(1.6, 1, -2.6), m.position); cam.updateMatrixWorld(); m.v.set(1.7 + Math.random() * .7, 1.6 + Math.random() * .6, .3 + Math.random() * .3).transformDirection(cam.matrixWorld).multiplyScalar(2.5).add(_a.set(P.v.x, 0, P.v.z)); m.w.set(Math.random() * 30, Math.random() * 30, Math.random() * 30); m.b = 0; }
const mags = Array.from({ length: 4 }, () => { const g = new T.Group(); buildMag(g); fuse(g); g.scale.setScalar(.01); g.visible = false; g.traverse(o => o.castShadow = true); g.v = V3(); g.w = V3(); scene.add(g); return g; }); let mi = 0;
function dropMag() { const m = mags[mi++ % 4]; m.visible = true; m.rest = false; m.b = 0; toWorld(MAG0, m.position); m.quaternion.copy(cam.quaternion); m.v.set(P.v.x * .8, -.6, P.v.z * .8); m.w.set(2.5, .5, 1.5); }
const canW = new T.Group(); { const c = cup.can.clone(); canW.add(c); canW.scale.setScalar(.01); canW.v = V3(); canW.w = V3(); canW.visible = false; scene.add(canW); }
function tossCan() { canW.visible = true; canW.rest = false; canW.b = 0; cam.updateMatrixWorld(); canW.position.copy(cam.localToWorld(V3(-.28, -.08, -.5))); canW.v.set(-2.4, 1.6, -2.6).transformDirection(cam.matrixWorld).multiplyScalar(4).add(_a.set(P.v.x, 0, P.v.z)); canW.w.set(9, 3, 12); }
function spray() { cam.updateMatrixWorld(); for (let i = 0; i < 3; i++) puff(cam.localToWorld(V3(-.1, -.06, -.5)), V3(0, 1, 0), 3); }
/* itens espalhados: giram, flutuam e entram no bolso ao encostar */
const picks = [['can', -21.6, 9], ['can', 1.2, 11.5], ['can', 15.6, 1], ['split', 19, -3], ['split', -9.5, -11], ['split', 9, -8, 2.4]].map(([k, x, z, y = 0]) => { const g = new T.Group(), o = (k === 'can' ? cup.can : cup.split).clone(); o.visible = true; o.position.set(0, 0, 0); o.scale.setScalar(k === 'can' ? .022 : .024); o.traverse(m => { if (m.isMesh) m.castShadow = true; }); g.add(o); const rg = mesh(new T.RingGeometry(.36, .44, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: k === 'can' ? 0xff9d1c : 0xe79a97, transparent: true, opacity: .9, depthWrite: false }), 0, .02, 0); scene.add(rg); rg.position.set(x, y + .02, z); g.position.set(x, y, z); scene.add(g); return { k, g, o, rg, y, on: true }; });
function pickups(dt) { for (const q of picks) { q.g.visible = q.rg.visible = q.on; if (!q.on) continue; q.o.rotation.y += dt * 1.6; q.o.position.y = .62 + Math.sin(G.time * 2.2 + q.g.position.x) * .06; if (G.state === 'play' && P[q.k] < 3 && Math.hypot(P.p.x - q.g.position.x, P.p.z - q.g.position.z) < .85 && Math.abs(P.p.y - q.y) < 1) { q.on = false; env('k', picks.indexOf(q)); P[q.k]++; Snd.play('yum', null, .4); feed(q.k === 'can' ? '+1 Zumbido' : '+1 banana split', q.k === 'can' ? 'tecla 1 para beber' : 'tecla 2 para comer'); } } }
let ak = ''; function ammoScreen() { const k = W.mag + '|' + cfg.skin + (P.boost > 0); if (k === ak) return; ak = k; const g = ammoCv.getContext('2d'); g.fillStyle = '#0c1a20'; g.fillRect(0, 0, 192, 128); const c = W.mag < 4 ? '#ff5a3c' : '#eef2f1'; g.fillStyle = c; g.font = `700 112px ${FONT}`; g.textAlign = 'center'; g.fillText(String(W.mag).padStart(2, '0'), 96, 92, 170); for (let i = 0; i < 13; i++) { g.globalAlpha = i < W.mag ? 1 : .22; g.fillRect(14 + i * 12.8, 106, 9, 12); } g.globalAlpha = 1; ammoTex.needsUpdate = true; }
function effects(dt) {
  respira(dt);
  pickups(dt); ammoScreen();
  vFlash.intensity *= Math.exp(-28 * dt); wFlash.intensity *= Math.exp(-28 * dt); if (flash.visible) { flash.material.opacity -= dt * 17; if (flash.material.opacity <= 0) flash.visible = false; }
  if (W.heat > .35 && W.supp && Math.random() < dt * 9 * W.heat && G.state === 'play') puff(toWorld(V3(0, 0, -30.4), V3()), V3(0, .15, 0), 1);
  for (const s of smoke) if (s.visible) { s.life -= dt; if (s.life <= 0) { s.visible = false; continue; } const u = s.life / s.max; s.position.addScaledVector(s.v, dt); s.v.multiplyScalar(Math.exp(-3 * dt)); s.scale.setScalar(s.sz + (1 - u) * .2); s.material.opacity = u * s.o; }
  for (let i = 0; i < 160; i++) { const s = sk[i]; if (s.l <= 0) continue; s.l -= dt; s.v.y -= 11 * dt; s.p.addScaledVector(s.v, dt); if (s.p.y < .01) { s.p.y = .01; s.v.multiplyScalar(.4); } const k = s.l > 0 ? s.s * Math.min(1, s.l * 5) : 0; sparkM.setMatrixAt(i, mt.makeScale(k, k, k).setPosition(s.p)); } sparkM.instanceMatrix.needsUpdate = true;
  for (const m of tr) if (m.visible) { m.t += dt * 190; const L = Math.min(5, m.d * .5); if (m.t > m.d) { m.visible = false; continue; } const p0 = Math.min(m.t + L, m.d); m.position.lerpVectors(m.a, m.b, (m.t + p0) / 2 / m.d); m.scale.z = Math.max(.01, p0 - m.t); m.lookAt(m.b); m.material.opacity = m.o; }
  for (const m of [...cases, ...mags, canW]) if (m.visible && !m.rest) { m.v.y -= 9.8 * dt; m.position.addScaledVector(m.v, dt); m.rotation.x += m.w.x * dt; m.rotation.y += m.w.y * dt; m.rotation.z += m.w.z * dt; let f = 0; for (const b of solids) if (m.position.x > b.x0 && m.position.x < b.x1 && m.position.z > b.z0 && m.position.z < b.z1 && b.y1 < m.position.y + .12) f = Math.max(f, b.y1); const r = m.isMesh ? .006 : m === canW ? .027 : .012; if (m.position.y < f + r) { m.position.y = f + r; if (m.v.y < -.5 && m.b < 3) { Snd.play(m.isMesh ? 'casing' : 'clack', m.position, m.isMesh ? .5 : .4 / (m.b + 1)); m.b++; m.v.y *= -.35; m.v.x *= .5; m.v.z *= .5; m.w.multiplyScalar(.5); } else { m.rest = true; m.rotation.x = Math.PI / 2; m.rotation.y = 0; if (!m.isMesh) m.rotation.set(0, m.rotation.y, Math.PI / 2); } } }
}

/* ============ 12. SENTINELAS (inimigos simples) ============ */
const eg = { body: new T.BoxGeometry(.5, .62, .28), head: new T.BoxGeometry(.27, .3, .28), vis: new T.BoxGeometry(.22, .07, .02), leg: new T.BoxGeometry(.18, .78, .2).translate(0, -.39, 0), arm: new T.BoxGeometry(.13, .5, .15).translate(0, -.22, 0), gun: new T.BoxGeometry(.07, .1, .55) };
eg.arm = organic([...Array(7)].map((_, i) => { const f = t => [Math.sin(t * 5) * 2.5 * t, -t * 52, -Math.sin(t * 3) * 5 * t]; return cap(f(i / 7), f((i + 1) / 7), 7 * (1 - i / 8), 7 * (1 - (i + 1) / 8), 0xe79a97, 1); }), 2).scale(.01, .01, .01); eg.body = new T.CylinderGeometry(.2, .27, .66, 20).scale(1.05, 1, .78); eg.head = organic([box([0, 0, 0], [18, 16.5, 14.5], 5, 0xffffff)], 1.5).scale(.01, .01, .01); eg.head.deleteAttribute('color'); eg.leg = new T.CylinderGeometry(.06, .035, .78, 10).translate(0, -.39, 0);
const em = { a: new T.MeshStandardMaterial({ color: 0xd8574f, roughness: .5 }), b: new T.MeshStandardMaterial({ color: 0x222c32, roughness: .5 }), s: new T.MeshStandardMaterial({ color: 0xf4f6f5, roughness: .4 }), t: carneMat() };
const tela = f => { const t = canvasTex(192, 160, (g, w, h) => { f(g, w, h); }); return new T.MeshBasicMaterial({ map: t, toneMapped: false }); };
const TELA = { patrol: tela((g, w, h) => { g.fillStyle = '#1b262c'; g.fillRect(0, 0, w, h); g.fillStyle = '#dff3ee'; for (let i = 0; i < 3; i++) g.fillRect(48 + i * 36, h / 2 - 10, 22, 20); }), seek: tela((g, w, h) => { g.fillStyle = C.gema; g.fillRect(0, 0, w, h); g.textAlign = 'center'; txt(g, '#1b262c', 700, 120, '?', w / 2, 122); }), fight: tela((g, w, h) => { g.fillStyle = '#ff4a35'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.fillRect(32, h / 2 - 9, w - 64, 18); }), off: tela((g, w, h) => { g.fillStyle = '#1b262c'; g.fillRect(0, 0, w, h); }) };
const SC = { patrol: 0xdff3ee, seek: 0xff9d1c, fight: 0xff4a35 }, foes = [], NG = 46, grid = new Uint8Array(NG * NG);
for (let z = 0; z < NG; z++) for (let x = 0; x < NG; x++) { const X = x - HALF + .5, Z = z - HALF + .5; if (solids.some(b => X + .42 > b.x0 && X - .42 < b.x1 && Z + .42 > b.z0 && Z - .42 < b.z1 && b.y0 < 1.7)) grid[x + z * NG] = 1; }
const cellOf = p => clamp(Math.floor(p.x + HALF), 0, NG - 1) + clamp(Math.floor(p.z + HALF), 0, NG - 1) * NG;
function nearFree(i) { if (!grid[i]) return i; const x = i % NG, z = i / NG | 0; for (let r = 1; r < 9; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { const X = x + dx, Z = z + dz; if (X >= 0 && Z >= 0 && X < NG && Z < NG && !grid[X + Z * NG]) return X + Z * NG; } return i; }
function path(a, b) { // busca em largura na malha de 1 m
  const s = nearFree(cellOf(a)), e = nearFree(cellOf(b)), from = new Int32Array(NG * NG).fill(-1), q = [s]; from[s] = s;
  for (let h = 0; h < q.length; h++) { const i = q[h]; if (i === e) break; const x = i % NG, z = i / NG | 0; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const X = x + dx, Z = z + dz, j = X + Z * NG; if (X < 0 || Z < 0 || X >= NG || Z >= NG || grid[j] || from[j] >= 0 || (dx && dz && (grid[x + dx + z * NG] || grid[x + (z + dz) * NG]))) continue; from[j] = i; q.push(j); } }
  if (from[e] < 0) return []; const r = []; for (let i = e; i !== s; i = from[i]) r.unshift(V3(i % NG - HALF + .5, 0, (i / NG | 0) - HALF + .5)); return r;
}
const eyeP = () => V3(P.p.x, P.p.y + P.eye, P.p.z);
class Foe {
  constructor(pts, post) {
    this.pts = pts; this.i = 0; this.post = post; this.p = V3(pts[0][0], post ? 2.4 : 0, pts[0][1]); this.yaw = this.base = Math.random() * 6; this.hp = 100; this.st = 'patrol'; this.det = 0; this.wait = Math.random() * 2; this.way = []; this.ph = 0; this.cd = 1; this.burst = 0; this.lost = 0; this.rec = 0; this.spd = 0; this.flash = 0;
    const g = this.g = new T.Group(), m = (k, mt, x, y, z, par = g) => { const o = mesh(eg[k], mt, x, y, z); o.castShadow = o.receiveShadow = true; par.add(o); return o; };
    this.up = new T.Group(); this.up.position.y = .8; g.add(this.up); m('body', em.a, 0, .36, 0, this.up); this.head = m('head', em.s, 0, .87, 0, this.up); this.vm = new T.MeshBasicMaterial({ color: SC.patrol }); this.tl = mesh(new T.PlaneGeometry(.3, .25).rotateY(Math.PI), TELA.patrol, 0, 0, -.151); this.head.add(this.tl); this.up.add(mesh(new T.SphereGeometry(.05, 12, 8), this.vm, 0, .56, -.17));
    this.lg = [m('leg', em.b, -.13, .8, 0), m('leg', em.b, .13, .8, 0)]; this.ar = [m('arm', em.t, -.24, .6, 0, this.up), m('arm', em.t, .24, .6, 0, this.up)]; this.wp = m('gun', em.b, .16, .34, -.4, this.up); scene.add(g); this.sync();
  }
  tela(k) { this.tl.material = TELA[k]; this.vm.color.set(SC[k]); }
  sync() { this.g.position.copy(this.p); this.g.rotation.y = this.yaw; }
  ray(o, d, max) {
    const s = Math.sin(-this.yaw), c = Math.cos(-this.yaw), x = o.x - this.p.x, z = o.z - this.p.z, O = [x * c + z * s, o.y - this.p.y, -x * s + z * c], D = [d.x * c + d.z * s, d.y, -d.x * s + d.z * c]; let r = null;
    for (const [zone, lo, hi] of [['head', [-.17, 1.5, -.18], [.17, 1.84, .18]], ['body', [-.38, .78, -.2], [.38, 1.5, .2]], ['legs', [-.24, 0, -.2], [.24, .78, .2]]]) { let a = 0, b = r ? r.t : max; for (let i = 0; i < 3; i++) { if (Math.abs(D[i]) < 1e-7) { if (O[i] < lo[i] || O[i] > hi[i]) b = -1; continue; } let p = (lo[i] - O[i]) / D[i], q = (hi[i] - O[i]) / D[i]; if (p > q) [p, q] = [q, p]; a = Math.max(a, p); b = Math.min(b, q); } if (a < b && a > 0) r = { t: a, zone }; }
    return r;
  }
  damage(n, d, zone, de) { // de: jogador remoto que acertou, ou nada se fui eu
    if (!de) { hitMark = { t: 1, k: false }; Snd.play(zone === 'head' ? 'crit' : 'hit', null, .55); }
    if (N.on && !N.host) { this.fd = V3(d.x, 0, d.z).normalize(); this.flash = 1; env('f', foes.indexOf(this), n, zone, r2(d.x), r2(d.z)); return; }
    const quiet = this.st === 'patrol'; if (quiet) n *= 2.6; this.hp -= n; this.flash = 1; if (this.hp > 0) { this.alert(de?.P.p); return; }
    this.furt = quiet || this.st === 'seek'; this.zn = zone; this.fd = V3(d.x, 0, d.z).normalize(); this.quem = de ? de.peer : N.me || ''; this.apaga(this.quem, !de);
    for (const f of foes) if (!f.dead && f.st === 'patrol' && f.p.distanceTo(this.p) < 14 && f.sees(V3(this.p.x, .8, this.p.z), 14)) f.hear(this.p.clone());
    if (foes.every(f => f.dead)) setTimeout(() => { if (N.on) N.o = 1; finish(true); }, 1100);
  }
  apaga(quem, eu = quem === N.me) { this.dead = true; this.fall = 0; this.fd ||= V3(0, 0, 1); this.quem = quem; this.tl.material = TELA.off; this.vm.color.set(0x222222); Snd.play('down', this.p, .8); if (eu) { hitMark = { t: 1, k: true }; G.kills++; W.res += 5; if (this.furt ?? this.st !== 'fight') G.stealth++; feed(this.zn === 'head' ? 'Tiro na cabeça' : 'Vigia desligado', '+5 balas'); } else feed('Vigia desligado', `por ${N.rem.get(quem)?.nome || 'alguém'}`); uiObj(); }
  eye() { return V3(this.p.x, this.p.y + 1.66, this.p.z); }
  sees(t, R, cone = .5) { const e = this.eye(), dx = t.x - e.x, dz = t.z - e.z, L = Math.hypot(dx, dz); if (L > R) return false; if ((dx * -Math.sin(this.yaw) + dz * -Math.cos(this.yaw)) / (L || 1) < cone && L > 1.3) return false; return los(e, t); }
  alert(p = P.p) { if (this.st !== 'fight') { this.st = 'fight'; this.tela('fight'); this.cd = .65; this.call = 1.4; G.seen = true; Snd.play('alert', this.p, .9); } this.det = 1; this.last = p.clone(); this.lost = 0; }
  hear(p) { if (this.st === 'fight') { this.last = p.clone(); return; } if (this.st === 'patrol') Snd.play('huh', this.p, .8); this.st = 'seek'; this.tela('seek'); this.det = Math.max(this.det, .3); this.goal = p.clone(); this.way = this.post ? [] : path(this.p, p); this.wait = 0; this.look = 4; this.react = .45; }
  walk(sp, dt) { if (this.post || !this.way.length) { this.spd = damp(this.spd, 0, 9, dt); return false; } const w = this.way[0], dx = w.x - this.p.x, dz = w.z - this.p.z, L = Math.hypot(dx, dz); if (L < .18) { this.way.shift(); return this.way.length > 0; } this.spd = damp(this.spd, sp, 6, dt); const k = Math.min(L, this.spd * dt) / L; this.p.x += dx * k; this.p.z += dz * k; if (!this.aim) this.turn(Math.atan2(-dx, -dz), 6, dt); return true; }
  turn(y, k, dt) { let d = (y - this.yaw) % 6.283185; if (d > Math.PI) d -= 6.283185; if (d < -Math.PI) d += 6.283185; this.yaw += d * (1 - Math.exp(-k * dt)); }
  tick(dt) {
    this.flash = Math.max(0, this.flash - dt * 6);
    if (this.dead) { if (this.fall < 1) { this.fall = Math.min(1, this.fall + dt * 1.9); const b = this.fall ** 2 * (this.fall > .97 ? 1 : 1.02), ax = V3(this.fd.z, 0, -this.fd.x); this.g.quaternion.setFromAxisAngle(V3(0, 1, 0), this.yaw).premultiply(_q.setFromAxisAngle(ax, b * 1.52)); this.g.position.y = this.p.y + .12 * b; this.lg[0].rotation.x = b * .5; this.ar[0].rotation.x = this.ar[1].rotation.x = -b * 1.6; } return; }
    if (N.on && !N.host) { this.segue(dt); this.anima(dt); return; }
    let A = null, bd = 1e9, see = false; for (const a of alvos()) { if (a.dead) continue; const d = this.p.distanceTo(a.p), q = a.eye(); q.y -= .12; const v = this.sees(q, this.st === 'fight' ? 32 : 23, this.st === 'fight' ? .1 : .56), c = d + (v ? 0 : 1e3); if (c < bd) { bd = c; A = a; see = v; } } A ||= alvos()[0]; const D = this.p.distanceTo(A.p); this.see = see && A.me; this.alvo = A; this.aim = false;
    if (see) { const r = (2.6 - 2 * clamp(D / 23, 0, 1)) * (A.crouch ? .55 : 1) * (A.sprint ? 1.4 : 1) * (this.st === 'seek' ? 1.6 : 1) * (.72 + G.level * .12) * (A.veu ? .1 : 1); this.det += r * dt * .46; if (this.det >= 1) this.alert(A.p); else if (this.det > .55 && this.st === 'patrol') this.hear(A.p); } else if (this.st !== 'fight') this.det = Math.max(this.st === 'seek' ? .2 : 0, this.det - dt * .28);
    if (this.st === 'patrol') {
      if (this.post) { this.turn(this.base + Math.sin(G.time * .45 + this.base) * 1.5, 3, dt); this.spd = 0; }
      else if (this.wait > 0) { this.wait -= dt; this.spd = damp(this.spd, 0, 8, dt); this.yaw += Math.sin(G.time * 1.3 + this.base) * .5 * dt; } else if (!this.way.length) { this.i = (this.i + 1) % this.pts.length; this.way = path(this.p, V3(this.pts[this.i][0], 0, this.pts[this.i][1])); if (!this.way.length) this.wait = 1; } else if (!this.walk(1.55, dt)) this.wait = 1.2 + Math.random() * 1.8;
    } else if (this.st === 'seek') {
      if (this.react > 0) { this.react -= dt; this.turn(Math.atan2(this.p.x - this.goal.x, this.p.z - this.goal.z), 5, dt); } else if (this.way.length) this.walk(2.5, dt); else { this.spd = damp(this.spd, 0, 9, dt); this.look -= dt; this.turn(Math.atan2(this.p.x - this.goal.x, this.p.z - this.goal.z) + Math.sin(this.look * 1.8) * 1.4, 4, dt); if (this.look <= 0) { this.st = 'patrol'; this.tela('patrol'); this.way = []; this.wait = .4; } }
    } else {
      if (see) { this.last = A.p.clone(); this.lost = 0; this.aim = true; this.turn(Math.atan2(this.p.x - A.p.x, this.p.z - A.p.z), 9, dt); } else this.lost += dt;
      this.call -= dt; if (this.call < 0 && this.call > -1) { this.call = -2; for (const f of foes) if (f !== this && !f.dead && f.st !== 'fight' && f.p.distanceTo(this.p) < 13) f.hear(this.last); }
      this.rep = (this.rep || 0) - dt; if (this.rep <= 0) { this.rep = .8; this.way = (!see || D > 11) ? path(this.p, this.last) : D < 5 ? [] : path(this.p, V3(this.p.x + (Math.random() - .5) * 7, 0, this.p.z + (Math.random() - .5) * 7)); }
      this.walk(see ? 1.9 : 3.3, dt); this.cd -= dt;
      if (see && this.cd <= 0) { if (this.burst <= 0) this.burst = 3; this.burst--; this.cd = this.burst > 0 ? .15 : 1.25 - G.level * .1 + Math.random() * .6; this.shot(D); }
      if (this.lost > 7) { this.st = 'seek'; this.tela('seek'); this.goal = this.last; this.look = 5; this.react = 0; this.det = .4; this.way = []; }
    }
    this.anima(dt);
  }
  segue(dt) { const n = this.net; if (!n || n[3] === 3) return; const k = 1 - Math.exp(-11 * dt); this.p.x += (n[0] - this.p.x) * k; this.p.z += (n[1] - this.p.z) * k; this.yaw += wrap(n[2] - this.yaw) * k; this.spd = damp(this.spd, n[4], 9, dt); const st = ['patrol', 'seek', 'fight'][n[3]]; if (st !== this.st) { this.st = st; this.tela(st); if (st === 'fight') { Snd.play('alert', this.p, .9); G.seen = true; } else if (st === 'seek') Snd.play('huh', this.p, .8); } this.det = st === 'fight' ? 1 : st === 'seek' ? .5 : 0; this.see = false; }
  anima(dt) {
    this.ph += this.spd * dt * 4.2; const s = Math.sin(this.ph) * Math.min(.7, this.spd * .3); this.lg[0].rotation.x = s; this.lg[1].rotation.x = -s; this.rec = damp(this.rec, 0, 12, dt); const arm = this.st === 'fight' ? 1.45 : this.st === 'seek' ? 1 : .75; this.ar[0].rotation.set(arm, 0, .35); this.ar[1].rotation.x = arm + this.rec * .3; this.wp.position.y = this.st === 'fight' ? .56 : .34; this.wp.position.z = -.4 + this.rec * .09; this.wp.rotation.x = this.st === 'fight' ? 0 : -.35; this.up.rotation.x = this.flash * .22; this.sync();
  }
  shot(D) {
    this.rec = 1; const o = V3(.16, 1.36, -.7).applyAxisAngle(V3(0, 1, 0), this.yaw).add(this.p); Snd.play('enemy', o, 1.3); sparks(o, V3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)), 2, 0xffc060);
    const A = this.alvo, pr = clamp(.62 - D * .014 - A.spd * .045 - (A.slide ? .2 : 0) - (A.crouch ? .06 : 0) + G.level * .03, .07, .7), hit = Math.random() < pr, t = A.eye(); t.y -= .35; if (!hit) t.add(V3((Math.random() - .5) * 1.8, Math.random() * .9, (Math.random() - .5) * 1.8)); const d = t.clone().sub(o).normalize(), w = rayBoxes(o, d, 60); if (hit && w > o.distanceTo(t) - .3) { tracer(o, t, 0xff9a5a, .8); env('t', r2(o.x), r2(o.y), r2(o.z), r2(t.x), r2(t.y), r2(t.z)); const n = 8 + Math.random() * 5; if (A.me) hurt(n, this.p); else env('d', A.peer, r2(n), foes.indexOf(this)); } else { const e = o.clone().addScaledVector(d, Math.min(w, 60)); if (w < 60) { decal(e, hitN); sparks(e, hitN, 3, 0xffffff); } tracer(o, e, 0xff9a5a, .8); env('t', r2(o.x), r2(o.y), r2(o.z), r2(e.x), r2(e.y), r2(e.z)); }
  }
}
function alvos() { const L = [{ me: true, p: P.p, dead: P.dead || G.state !== 'play', crouch: P.crouch, sprint: P.sprint, slide: P.slide, spd: P.spd, veu: P.ab > 0 && hero.V.id === 'nevoa', eye: eyeP }]; if (N.on) for (const r of N.rem.values()) if (r.f & 256 && r.vivo) L.push({ me: false, peer: r.peer, p: r.P.p, dead: r.P.dead, crouch: r.P.crouch, sprint: r.P.sprint, slide: r.P.slide, spd: r.P.spd, veu: !!(r.f & 128), eye: () => V3(r.P.p.x, r.P.p.y + r.P.eye, r.P.p.z) }); return L; }
function noise(p, r, lure) { if (G.state !== 'play') return; if (!lure) { W.noise = r; W.noiseT = 0; } if (N.on && !N.host) { env('n', r2(p.x), r2(p.z), r); return; } for (const f of foes) if (!f.dead && f.p.distanceTo(p) < r) f.hear(p.clone()); }
let hitMark = { t: 0 }, hurtDir = [];
function hurt(n, from) { if (P.dead) return; if (P.ab > 0 && hero.V.id === 'casca') n *= .2; P.hp -= n; P.hurtT = 0; hurtDir.push({ p: from.clone(), t: 1 }); Snd.play('hurt', null, .7); sp.cam.v.add(V3(.3, (Math.random() - .5) * .5, (Math.random() - .5) * .6)); if (P.hp <= 0) { P.hp = 0; P.dead = true; if (N.on) morri(); else setTimeout(() => finish(false), 1300); } }
const ROUTES = [[[-7, 15], [-7, 9], [-10.5, 9], [-11, 18]], [[4, 5], [4, 11], [12, 10], [13.5, 5]], [[-11, -5], [-11, -13], [-4, -11.7], [-6, 0]], [[14, -2], [14, -11], [20, -10], [20, 0]], [[2, -13], [2, -20], [-12, -16.5], [9, -14]], [[9, 20], [20, 19], [16, 13], [2, 18]], [[-20, -8], [-20, -20], [-14, -12]], [[21, 10], [14, 11], [10, 3]], [[-18, 2], [-11, 9], [-20, 12]], [[-3, 1], [0, 6], [6, 1], [0, -2]]];

/* ============ 13. FLUXO, HUD E ENTRADAS ============ */
function reset() {
  foes.splice(0).forEach(f => { scene.remove(f.g); f.vm.dispose(); }); const n = N.on && N.modo === 'duelo' ? -1 : N.on && G.nf ? G.nf - 1 : Math.min(10, 5 + G.level + (N.on ? outros().length : 0));
  for (let i = 0; i < n; i++) foes.push(new Foe(ROUTES[i])); if (n >= 0) foes.push(new Foe([[8.5, -8]], true));
  P.p.set(-20.5, 0, 20.5); P.pp.copy(P.p); P.v.set(0, 0, 0); P.yaw = 0; P.pitch = 0; P.hp = MX(); P.cd = P.ab = 0; P.dead = false; P.crouch = false; P.slide = 0; P.h = 1.8; P.eye = 1.66; P.ads = 0; P.stepOff = 0; P.third = false; P.boost = 0; P.vault = null; P.can = P.split = 1; picks.forEach(q => q.on = true); canW.visible = false; W.sweet = 0; Object.assign(W, { mag: 13, res: 60, lock: false, act: null, supp: true, heat: 0, shots: 0, hits: 0, cd: 0, slideT: 0, buf: 0 }); Object.assign(G, { stealth: 0, kills: 0, seen: false, run: 0 }); hurtDir = []; if (N.on) { const o = [...N.rem.keys(), N.me].sort().indexOf(N.me); if (N.modo === 'duelo') { const b = NASC[o % NASC.length]; P.p.set(b[0], 0, b[1]); P.yaw = Math.atan2(b[0], b[1]); } else P.p.set(-20.5 + o % 2 * 1.3, 0, 20.5 - (o >> 1) * 1.5); P.pp.copy(P.p); } decals.forEach(d => d.visible = false); cases.forEach(d => d.visible = false); mags.forEach(d => d.visible = false); uiObj();
}
const show = id => document.querySelectorAll('.panel').forEach(p => p.hidden = p.id !== id);
function begin(fresh) { Snd.init(); G.over = false; N.painel = false; $('rst').hidden = N.on; if (fresh) { reset(); startAct('draw', .95); } G.state = 'play'; show(''); document.body.dataset.s = 'play'; grab(); }
function grab() { if (G.touch) return; G.free = false; try { const r = cv.requestPointerLock(); r?.catch?.(() => { G.free = true; hintFree(); }); } catch { G.free = true; hintFree(); } setTimeout(() => { if (G.state === 'play' && document.pointerLockElement !== cv) { G.free = true; hintFree(); } }, 500); }
const hintFree = () => { if (!G.hf) { G.hf = 1; feed('Mouse livre', 'leve o cursor até a borda para girar'); } };
function pause() { if (G.state !== 'play') return; if (N.on) { G.over = true; for (const k in keys) keys[k] = false; mouse.ads = false; document.body.dataset.s = 'menu'; show('pause'); document.exitPointerLock?.(); return; } G.state = 'pause'; document.body.dataset.s = 'menu'; for (const k in keys) keys[k] = false; mouse.ads = false; show('pause'); document.exitPointerLock?.(); }
function analisar(on) { G.insp = on; if (on) { G.ia = .35; G.ip = .02; G.iz = 1; G.vista = 'corpo'; } show(on ? 'insp' : 'menu'); if (on) fichar(); }
function fichar() { const V = HEROIS[cfg.hero]; $('iN').textContent = V.nome; $('iP').textContent = `${V.papel}, ${V.trio}.`; $('iH').textContent = V.hist; $('iA').textContent = V.hab; $('iT').textContent = `${V.txt}. Recarga de ${String(V.rec).replace('.', ',')} s.`; $('iV').style.width = V.hp / 160 * 100 + '%'; $('iS').style.width = V.vel / 1.12 * 100 + '%'; $('iVn').textContent = V.hp; $('iSn').textContent = Math.round(V.vel * 100) + '%'; }
function toMenu() { if (N.on) { sair(); return; } document.exitPointerLock?.(); G.over = false; G.insp = false; G.state = 'menu'; document.body.dataset.s = 'menu'; reset(); foes.forEach(f => f.g.visible = false); show('menu'); }
function finish(win) {
  if (G.state !== 'play' && G.state !== 'pause') return; G.state = 'end'; document.body.dataset.s = 'menu'; document.exitPointerLock?.(); const acc = W.shots ? Math.round(W.hits / W.shots * 100) : 0, m = G.run / 60 | 0, s = String(G.run % 60 | 0).padStart(2, '0');
  $('eT').textContent = win ? (G.seen ? 'Andar silenciado' : 'Ninguém ouviu nada') : 'O prédio te mastigou'; $('eS').textContent = win ? `Você desceu um andar. O ${G.level + 1}º tem mais vigias e olhos mais rápidos.` : `Restavam ${foes.filter(f => !f.dead).length} vigias. Eles giram em rotas fixas: espere as costas.`;
  $('eD').innerHTML = [['Tempo', `${m}:${s}`], ['Precisão', acc + '%'], ['Sem ser visto', `${G.stealth} de ${G.kills}`]].map(r => `<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join(''); $('eB').textContent = win ? 'Descer mais um andar' : 'Tentar de novo'; if (win) { Snd.play('win'); G.level++; cfg.best = Math.max(cfg.best, G.level - 1); store.set(cfg); }
  $('eB').disabled = N.on && !N.host; if (N.on) { if (!N.host) $('eB').textContent = 'Esperando o anfitrião'; if (N.modo === 'duelo') { if (win) { G.level--; } $('eT').textContent = win ? 'Você venceu o duelo' : 'Fim do duelo'; const pl = [[N.nome, N.sc], ...[...N.rem.values()].map(r => [r.nome, r.sc])].sort((a, b) => b[1] - a[1]); $('eS').textContent = pl.map(([a, b]) => `${a}: ${b}`).join('  ·  '); $('eD').replaceChildren(); if (N.host) $('eB').textContent = 'Novo duelo'; } }
  show('end');
}
function feed(a, b) { const d = document.createElement('p'), s = document.createElement('span'); d.textContent = a; s.textContent = b; d.append(s); $('feed').append(d); setTimeout(() => d.remove(), 2600); }
const uiObj = () => { const d = N.on && N.modo === 'duelo'; $('obj').textContent = d ? N.sc : foes.filter(f => !f.dead).length; $('oq').textContent = d ? 'de 10' : 'vigias'; };
let uc = '';
function ui(dt) {
  const k = [W.mag, W.res, Math.ceil(P.hp), W.supp, W.act, P.can, P.split].join(); if (k !== uc) { uc = k; $('mag').textContent = W.mag; $('res').textContent = W.res; $('hpb').style.width = Math.min(100, P.hp / MX() * 100) + '%'; $('hpx').style.width = clamp((P.hp - MX()) * 2, 0, 100) + '%'; $('hpn').textContent = Math.ceil(P.hp); $('nc').textContent = P.can; $('ns').textContent = P.split; $('iCan').classList.toggle('no', !P.can); $('iSpl').classList.toggle('no', !P.split); $('pips').innerHTML = Array.from({ length: 13 }, (_, i) => `<i class="${i < W.mag ? 'f' : ''}"></i>`).join(''); }
  if (N.on && N.modo === 'duelo') uiObj();
  $('hurt').style.opacity = clamp((1 - Math.min(1, P.hp / MX())) * .75 + Math.max(0, .5 - P.hurtT), 0, 1); W.noiseT += dt;
  { const A = W.noiseT < 1.4 ? clamp(W.noise / 14, .25, 1) * (1 - W.noiseT / 1.4) : .06; for (let i = 0; i < 5; i++) $('nb' + i).style.height = 3 + 17 * A * Math.abs(Math.sin(G.time * 11 + i * 1.3)) + 'px'; }
  $('bst').style.width = P.boost / 14 * 100 + '%'; $('iCan').classList.toggle('on', P.boost > 0);
  $('abn').textContent = hero.V.hab; $('abb').style.width = (P.ab > 0 ? P.ab / hero.V.dur : 1 - P.cd / hero.V.rec) * 100 + '%'; $('iAb').classList.toggle('on', P.ab > 0); $('iAb').classList.toggle('no', P.cd > 0 && P.ab <= 0);
  const w = hud.width = hud.clientWidth, h = hud.height = hud.clientHeight, X = w / 2, Y = h / 2; hx.lineCap = 'butt';
  if (P.boost > 0 && !calm) { const f = Math.min(1, P.boost, (14 - P.boost) * 3) * clamp(P.spd / 7, .25, 1); hx.fillStyle = `rgba(255,255,255,${.5 * f})`; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + Math.floor(G.time * 14 + i * 3.3) * 1.7, r0 = Math.hypot(X, Y) * (.72 + (i * 7 % 5) * .05), r1 = r0 + 90 + i % 4 * 50, d = .006; hx.beginPath(); hx.moveTo(X + Math.cos(a) * r0, Y + Math.sin(a) * r0); hx.lineTo(X + Math.cos(a - d) * r1, Y + Math.sin(a - d) * r1); hx.lineTo(X + Math.cos(a + d) * r1, Y + Math.sin(a + d) * r1); hx.fill(); } }
  const gap = 5 + (P.spd * 1.5 + (P.ground ? 0 : 14) + sp.kickP.x.z * 260) * (P.crouch ? .7 : 1), ca = P.third ? 1 : 1 - a01() * 1.4; if (ca > 0 && !(P.sprint && !P.third) && !W.act) { hx.strokeStyle = `rgba(255,255,255,${ca})`; hx.shadowColor = 'rgba(0,0,0,.7)'; hx.shadowBlur = 3; hx.lineWidth = 2; hx.beginPath(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { hx.moveTo(X + a * gap, Y + b * gap); hx.lineTo(X + a * (gap + 7), Y + b * (gap + 7)); } hx.stroke(); hx.shadowBlur = 0; }
  if (hitMark.t > 0) { hitMark.t -= dt * 4; hx.strokeStyle = hitMark.k ? `rgba(255,70,40,${hitMark.t})` : `rgba(255,255,255,${hitMark.t})`; hx.lineWidth = 2.5; const r = 7 + (1 - hitMark.t) * 5; hx.beginPath(); for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { hx.moveTo(X + a * r, Y + b * r); hx.lineTo(X + a * (r + 7), Y + b * (r + 7)); } hx.stroke(); }
  const ang = p => { const dx = p.x - P.p.x, dz = p.z - P.p.z, s = Math.sin(P.yaw), c = Math.cos(P.yaw); return Math.atan2(dx * s + dz * c, dx * c - dz * s); }, Rr = Math.min(w, h) * .2;
  for (const f of foes) if (!f.dead && f.det > .02 && (f.see || f.st !== 'patrol') && f.p.distanceTo(P.p) < 34) { const a = ang(f.p), q = .2; hx.lineWidth = 6; hx.strokeStyle = 'rgba(20,14,10,.35)'; hx.beginPath(); hx.arc(X, Y, Rr, a - q, a + q); hx.stroke(); hx.strokeStyle = f.st === 'fight' ? '#ff4a2e' : f.st === 'seek' ? '#ffd21f' : '#ffffff'; const e = q * Math.min(1, f.det); hx.beginPath(); hx.arc(X, Y, Rr, a - e, a + e); hx.stroke(); }
  if (P.ab > 0 && hero.V.id === 'eco') for (const f of foes) if (!f.dead) { const v = V3(f.p.x, f.p.y + 1.1, f.p.z).project(cam); if (v.z > 1) continue; const x = (v.x * .5 + .5) * w, y = (.5 - v.y * .5) * h, q = clamp(260 / f.p.distanceTo(P.p), 9, 60), o = Math.min(1, P.ab); hx.strokeStyle = `rgba(255,157,28,${o})`; hx.lineWidth = 2.5; hx.beginPath(); hx.roundRect(x - q * .55, y - q * 1.5, q * 1.1, q * 3, q * .5); hx.stroke(); hx.fillStyle = `rgba(255,157,28,${o * .22})`; hx.fill(); }
  placas(w, h);
  hurtDir = hurtDir.filter(d => { d.t -= dt * .9; if (d.t <= 0) return false; const a = ang(d.p); hx.fillStyle = `rgba(200,20,10,${d.t * .8})`; hx.beginPath(); hx.arc(X, Y, Rr + 34, a - .3, a + .3); hx.arc(X, Y, Rr + 16, a + .3, a - .3, true); hx.fill(); return true; });
  $('nv').textContent = W.noiseT < 1.4 ? `${Math.round(W.noise)} m` : 'silêncio';
}
let wt = 0; function watch(dt) { wt -= dt; if (wt > 0) return; wt = .25; const g = watchCv.getContext('2d'); g.fillStyle = '#0c1a20'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#eef2f1'; g.textAlign = 'center'; g.font = '800 40px ' + FONT; const r = G.run || 0; g.fillText(`${r / 60 | 0}:${String(r % 60 | 0).padStart(2, '0')}`, 64, 66); g.font = '700 20px ' + FONT; g.fillText(`${foes.filter(f => !f.dead).length} alvos`, 64, 94); g.strokeStyle = '#ff5a30'; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 57, -1.57, -1.57 + 6.28 * Math.min(1, P.hp / MX())); g.stroke(); watchTex.needsUpdate = true; }

addEventListener('keydown', e => { if (G.state !== 'play' || G.over) return; if (e.code === 'Escape' || e.code === 'KeyP') { pause(); return; } if (/^(Space|Arrow|Tab|Key|Shift|Alt)/.test(e.code) && !e.metaKey && !e.ctrlKey) e.preventDefault(); if (e.repeat) return; keys[e.code] = true; if (P.dead) return;
  ({ Space: () => P.jb = .13, KeyC: toggleCrouch, KeyR: reload, KeyT: inspect, KeyG: habilidade, Digit1: () => eat('can'), Digit2: () => eat('split'), KeyV: () => P.third = !P.third, KeyX: () => pickSkin((cfg.skin + 1) % 4) })[e.code]?.(); });
addEventListener('keyup', e => keys[e.code] = false); addEventListener('blur', () => { if (!G.test) pause(); });
document.addEventListener('pointerlockchange', () => { G.lock = document.pointerLockElement === cv; if (G.lock && G.state !== 'play') document.exitPointerLock(); else if (G.lock) G.free = false; else if (!G.free && !G.touch && !G.over) pause(); });
const press = () => { if (W.cd <= 0) fire(); else W.buf = .13; };
addEventListener('mousedown', e => { if (G.state !== 'play' || G.over || G.touch || e.target.closest?.('button')) return; if (G.free && e.button === 0) { try { cv.requestPointerLock()?.catch?.(() => { }); } catch { } } if (e.button === 0) press(); if (e.button === 2 && !(W.act && W.act !== 'inspect')) { if (W.act) W.act = null; mouse.ads = true; } });
addEventListener('mouseup', e => { if (e.button === 2) mouse.ads = false; }); addEventListener('contextmenu', e => { if (G.state === 'play') e.preventDefault(); });
addEventListener('mousemove', e => { if (G.state !== 'play' || G.over || G.touch) return; if (Math.abs(e.movementX) > 350 || Math.abs(e.movementY) > 350) return; mouse.dx += e.movementX; mouse.dy += e.movementY; mouse.nx = e.clientX / innerWidth * 2 - 1; mouse.ny = e.clientY / innerHeight * 2 - 1; });
{ // toque: polegar esquerdo anda, direito olha
  let L = null, Rr = null; const st = $('stick');
  cv.addEventListener('touchstart', e => { G.touch = true; document.body.classList.add('touch'); if (G.state !== 'play') return; e.preventDefault(); for (const t of e.changedTouches) if (t.clientX < innerWidth * .42 && !L) { L = { id: t.identifier, x: t.clientX, y: t.clientY }; st.style.cssText = `display:block;left:${t.clientX - 55}px;top:${t.clientY - 55}px`; } else if (!Rr) Rr = { id: t.identifier, x: t.clientX, y: t.clientY }; }, { passive: false });
  addEventListener('touchmove', e => { for (const t of e.changedTouches) { if (L?.id === t.identifier) { const x = (t.clientX - L.x) / 50, y = (t.clientY - L.y) / 50, l = Math.max(1, Math.hypot(x, y)); joy.x = x / l; joy.y = y / l; st.firstElementChild.style.transform = `translate(${joy.x * 34}px,${joy.y * 34}px)`; } if (Rr?.id === t.identifier) { mouse.dx += (t.clientX - Rr.x) * 2.4; mouse.dy += (t.clientY - Rr.y) * 2.4; Rr.x = t.clientX; Rr.y = t.clientY; } } });
  const end = e => { for (const t of e.changedTouches) { if (L?.id === t.identifier) { L = null; joy.x = joy.y = 0; st.style.display = 'none'; } if (Rr?.id === t.identifier) Rr = null; } }; addEventListener('touchend', end); addEventListener('touchcancel', end);
  for (const [id, f] of [['bFire', press], ['bAds', () => { mouse.ads = !mouse.ads; $('bAds').classList.toggle('on', mouse.ads); }], ['bJump', () => P.jb = .13], ['bDown', toggleCrouch], ['bRel', reload], ['bSup', inspect], ['bPau', pause], ['iAb', () => G.touch && habilidade()], ['iCan', () => G.touch && eat('can')], ['iSpl', () => G.touch && eat('split')]]) $(id).addEventListener('pointerdown', e => { e.preventDefault(); if (G.state === 'play') f(); });
  if (G.touch) document.body.classList.add('touch');
}
const skinB = SKINS.map((k, i) => { const b = document.createElement('button'); b.id = 'skin' + i; b.style.cssText = `--a:#${k[1].toString(16).padStart(6, '0')};--b:#${k[2].toString(16).padStart(6, '0')};--c:#${k[3].toString(16).padStart(6, '0')}`; b.innerHTML = `<i></i>${k[0]}`; b.onclick = () => pickSkin(i); $('skins').append(b); return b; });
function pickSkin(i) { cfg.skin = i; setSkin(i); store.set(cfg); skinB.forEach((b, j) => b.setAttribute('aria-pressed', j === i)); } pickSkin(cfg.skin);
const heroB = HEROIS.map((V, i) => { const b = document.createElement('button'), n = document.createElement('b'), t = document.createElement('span'); b.id = 'h_' + V.id; n.textContent = V.nome; t.textContent = V.papel; b.append(n, t); b.onclick = () => pickHero(i); $('herois').append(b); return b; });
function pickHero(i) { if (i !== cfg.hero) { setHero(i); cfg.hero = i; store.set(cfg); } const V = HEROIS[i]; $('hinfo').textContent = `${V.hab}: ${V.txt.toLowerCase()}. Vida ${V.hp}.`; heroB.forEach((b, j) => b.setAttribute('aria-pressed', j === i)); } pickHero(cfg.hero);
$('ana').onclick = () => analisar(true); $('iX').onclick = () => analisar(false); $('iAnt').onclick = () => { pickHero((cfg.hero + 3) % 4); fichar(); }; $('iPro').onclick = () => { pickHero((cfg.hero + 1) % 4); fichar(); };
for (const [id, a, z, v] of [['iFr', .35, 1, 'corpo'], ['iCo', 3.4, 1, 'corpo'], ['iRo', .3, .42, 'rosto']]) $(id).onclick = () => { G.ia = a; G.iz = z; G.ip = .02; G.vista = v; };
{ let d = null; const pn = $('insp'); pn.addEventListener('pointerdown', e => { if (e.target !== pn) return; d = [e.clientX, e.clientY]; pn.setPointerCapture(e.pointerId); }); pn.addEventListener('pointermove', e => { if (!d) return; G.ia -= (e.clientX - d[0]) * .009; G.ip = clamp(G.ip + (e.clientY - d[1]) * .004, -.35, .8); d = [e.clientX, e.clientY]; }); const f = () => { d = null; }; pn.addEventListener('pointerup', f); pn.addEventListener('pointercancel', f); pn.addEventListener('wheel', e => { G.iz = clamp(G.iz * (1 + Math.sign(e.deltaY) * .09), .32, 1.3); }, { passive: true }); pn.addEventListener('keydown', e => { const k = { ArrowLeft: -.2, ArrowRight: .2 }[e.key]; if (k) G.ia += k; if (e.key === 'Escape') analisar(false); }); }
$('go').onclick = () => begin(true); $('res1').onclick = () => begin(false); $('rst').onclick = () => begin(true); $('quit').onclick = toMenu; $('eB').onclick = () => { if (N.on) { if (N.host) novaPartida(); } else begin(true); }; $('eQ').onclick = toMenu;
for (const k of ['sens', 'fov', 'vol', 'bob']) document.querySelectorAll(`[data-c=${k}]`).forEach(i => { i.value = cfg[k]; const o = i.nextElementSibling, f = () => o.textContent = k === 'fov' ? cfg.fov + '°' : k === 'sens' ? (+cfg.sens).toFixed(2) : Math.round(cfg[k] * 100) + '%'; f(); i.oninput = () => { cfg[k] = +i.value; f(); store.set(cfg); if (k === 'vol' && master) master.gain.value = cfg.vol; }; });

/* ============ 13b. MULTIJOGADOR (sala ao vivo: cada um transmite o próprio estado; o anfitrião comanda os vigias) ============ */
const num = (v, a, b, d = 0) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d, r2 = v => Math.round(v * 100) / 100, apelido = v => (typeof v === 'string' ? v : '').replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 14) || 'Alguém';
const NASC = [[-20.5, 20.5], [20.5, 20.5], [21.3, -21], [-20.5, -20], [0, 20.5], [21, 1.5], [-9.5, -21], [9.5, -20.5], [-11, 9], [4, 0]];
function env(...e) { if (!N.on) return; N.ev.push([++N.seq, ...e]); if (N.ev.length > 16) N.ev.shift(); }
const euRaw = () => { const f = (P.ground ? 1 : 0) | (P.crouch ? 2 : 0) | (P.sprint ? 4 : 0) | (P.slide ? 8 : 0) | (P.dead ? 16 : 0) | (P.boost > 0 ? 32 : 0) | (P.vault ? 64 : 0) | (P.ab > 0 && hero.V.id === 'nevoa' ? 128 : 0) | (G.state === 'play' ? 256 : 0) | (W.act === 'can' ? 512 : 0) | (W.act === 'split' ? 1024 : 0) | (W.act === 'reload' ? 2048 : 0); return [r2(P.p.x), r2(P.p.y), r2(P.p.z), r2(wrap(P.yaw)), r2(P.pitch), r2(P.v.x), r2(P.v.z), f, r2(P.h), r2(P.ads), r2(P.lean), Math.round(P.hp / MX() * 100), r2(P.ab)]; };
function novoRem(peer, hi) {
  const h = buildHero(gun, hands, cup, spoon, HEROIS[hi]); h.rem = true; const tint = luvas.map((m, i) => { const q = i ? fabric(14, .06, .55, .5) : fabric(26, .12, .62, .5); q.color.set(HEROIS[hi].luva); return q; });
  h.root.traverse(o => { const i = luvas.indexOf(o.material); if (i >= 0) o.material = tint[i]; }); h.pairs.forEach(([o, t], i) => { t.position.set(0, 0, 0); t.rotation.set(0, 0, 0); t.visible = o !== hands.hold; if (o === gun.mag) { t.position.copy(MAG0); t.rotation.x = MAG_TILT; } if (o === gun.supp) t.position.z = -12.5; if (o === gun.trigger) t.position.set(0, -2.9, -2.6); if (o === gun.charm) t.position.set(-.9, -4.95, -8.4); });
  h.setGhost(false); scene.add(h.root, ...h.rib.map(r => r.mesh)); const S = {}; for (const k in sp) S[k] = new Spring(sp[k].k, sp[k].c);
  return { peer, hi, hero: h, S, hv: { ...HV0 }, vb: { sprint: 0, crouch: 0, air: 0, amt: 0 }, act: { gp: O3, gr: O3 }, W: { act: null, snk: null, spn: null, sweet: 0, trig: 0 }, P: { ...P, p: V3(0, -9, 0), v: V3(), third: true, dead: true, vault: null, boost: 0, ab: 0, stride: 0, hp: 100 }, tg: null, seen: -1, nome: '', sc: 0, vivo: 0, f: 0, kick: 0 };
}
function tirarRem(r) { r.hero.root.removeFromParent(); r.hero.rib.forEach(q => q.mesh.removeFromParent()); N.rem.delete(r.peer); }
function comRem(r, fn) { const a = [P, W, hv, sp, act, vb, hero]; P = r.P; W = r.W; hv = r.hv; sp = r.S; act = r.act; vb = r.vb; hero = r.hero; try { fn(); } finally { [P, W, hv, sp, act, vb, hero] = a; } }
function lerPar(p) { // tudo que chega é conferido antes de usar
  const d = p.presence, q = d.q; if (!Array.isArray(q) || q.length < 13) return; const hi = num(d.h, 0, 3) | 0; let r = N.rem.get(p.peer); if (r && r.hi !== hi) { tirarRem(r); r = null; } const novo = !r; if (!r) { if (N.rem.size >= 7) return; r = novoRem(p.peer, hi); N.rem.set(p.peer, r); }
  r.nome = apelido(d.n); r.sc = num(d.sc, 0, 999) | 0; r.t0 = num(d.t, 0, 9e15, 9e15); r.vis = d.v !== 0; r.f = num(q[7], 0, 4095) | 0; r.tg = { x: num(q[0], -23, 23), y: num(q[1], 0, 12), z: num(q[2], -23, 23), yaw: num(q[3], -7, 7), pitch: num(q[4], -1.6, 1.6), vx: num(q[5], -20, 20), vz: num(q[6], -20, 20), h: num(q[8], .4, 1.8, 1.8), ads: num(q[9], 0, 1), lean: num(q[10], -1, 1), hp: num(q[11], 0, 200), ab: num(q[12], 0, 6) };
  const ev = Array.isArray(d.e) ? d.e.filter(e => Array.isArray(e) && typeof e[0] === 'number') : []; if (novo) r.seen = Math.max(-1, ...ev.map(e => e[0])); else for (const e of ev) if (e[0] > r.seen) { r.seen = e[0]; try { evento(r, e); } catch { } }
  r.w = d.w && typeof d.w === 'object' ? d.w : null;
}
function evento(r, e) {
  const n = i => num(e[i], -130, 130); if (G.state !== 'play') return;
  if (e[1] === 'b') { const a = V3(n(2), n(3), n(4)), b = V3(n(5), n(6), n(7)); tracer(a, b, 0xffb45a, .5); Snd.play('supp', a, 1.1); puff(a, b.clone().sub(a).normalize(), 3); if (e[8]) decal(b, V3(num(e[9], -1, 1), num(e[10], -1, 1), num(e[11], -1, 1))); r.kick = 1; r.S.kickR.v.x += 3.4; r.S.kickP.v.z += 1.4; }
  else if (e[1] === 't' && r.peer === N.hostId) { const a = V3(n(2), n(3), n(4)); tracer(a, V3(n(5), n(6), n(7)), 0xff9a5a, .8); Snd.play('enemy', a, 1.3); }
  else if (e[1] === 'n' && N.host) noise(V3(n(2), 0, n(3)), num(e[4], 0, 20), true);
  else if (e[1] === 'f' && N.host && N.modo === 'coop') { const f = foes[num(e[2], 0, 20) | 0]; if (f && !f.dead) f.damage(num(e[3], 0, 150), V3(num(e[5], -1, 1), 0, num(e[6], -1, 1, 1)), e[4] === 'head' ? 'head' : 'body', r); }
  else if (e[1] === 'd' && e[2] === N.me && r.peer === N.hostId) { const f = foes[num(e[4], 0, 20) | 0]; hurt(num(e[3], 0, 15), f ? f.p : P.p); }
  else if (e[1] === 'h' && e[2] === N.me && N.modo === 'duelo' && !P.dead) { N.quem = r; hurt(num(e[3], 0, 150), r.P.p); }
  else if (e[1] === 'm') { if (e[2] === N.me) { N.sc++; G.kills++; W.res += 13; feed(`Você derrubou ${r.nome}`, `${N.sc} de 10`); } else { const k = N.rem.get(e[2]); feed(`${r.nome} caiu`, k ? `por ${k.nome}` : ''); } }
  else if (e[1] === 'k') { const q = picks[num(e[2], 0, 20) | 0]; if (q) q.on = false; }
}
function anfitriao() { // o mais antigo com a aba visível comanda; se sair, o próximo assume
  let id = N.me, t = document.hidden ? 8e15 + N.t0 / 1e3 : N.t0; for (const r of N.rem.values()) { const q = r.vis ? r.t0 : 8e15 + r.t0 / 1e3; if (q < t || (q === t && r.peer < id)) { t = q; id = r.peer; } } N.hostId = id; const era = N.host; N.host = id === N.me; if (N.host && !era) { N.o = N.oW || 0; foes.forEach(f => { f.way = []; f.wait = .5; f.goal ||= f.p.clone(); f.last ||= f.p.clone(); f.look = 3; f.react = 0; f.lost = 0; f.rep = 0; }); if (N.on && G.state === 'play' && N.modo === 'coop') feed('Você comanda os vigias', 'o anfitrião saiu'); }
}
const outros = () => [...N.rem.values()].filter(r => r.f & 256);
function mundo() { let k = 0; picks.forEach((q, i) => { if (!q.on) k |= 1 << i; }); return { a: N.run ? 1 : 0, r: N.run, l: G.level, m: N.modo, o: N.o, k, f: foes.map(f => [r2(f.p.x), r2(f.p.z), r2(wrap(f.yaw)), f.dead ? 3 : f.st === 'fight' ? 2 : f.st === 'seek' ? 1 : 0, f.dead ? (f.quem || 0) : r2(f.spd)]) }; }
function seguir(w) { // aplica o mundo do anfitrião
  const run = num(w.r, 0, 9e15); N.modo = w.m === 'duelo' ? 'duelo' : 'coop'; N.oW = num(w.o, 0, 2) | 0; const F = Array.isArray(w.f) ? w.f.slice(0, 12) : [];
  if (w.a && run && run !== N.run) { if (N.painel && !N.entrou) { N.vivoAi = true; return; } N.run = run; N.sc = 0; G.level = num(w.l, 1, 99, 1) | 0; G.nf = F.length; begin(true); const k = num(w.k, 0, 4095) | 0; picks.forEach((q, i) => { q.on = !(k >> i & 1); }); }
  if (run !== N.run) return; F.forEach((a, i) => { const f = foes[i]; if (!f || !Array.isArray(a)) return; f.net = [num(a[0], -23, 23), num(a[1], -23, 23), num(a[2], -7, 7), num(a[3], 0, 3) | 0, num(a[4], 0, 6)]; if (f.net[3] === 3 && !f.dead) f.apaga(typeof a[4] === 'string' ? a[4] : ''); });
  if (N.oW && G.state === 'play') finish(N.modo === 'duelo' ? N.sc >= 10 : N.oW === 1);
}
function novaPartida() { N.run = Date.now(); N.o = 0; N.sc = 0; N.entrou = true; G.nf = null; begin(true); }
function renascer() { const L = outros().filter(r => !r.P.dead); let b = NASC[0], bd = -1; if (N.modo === 'duelo') for (const s of NASC) { const d = Math.min(99, ...L.map(r => Math.hypot(r.P.p.x - s[0], r.P.p.z - s[1]))) + Math.random() * 3; if (d > bd) { bd = d; b = s; } } else if (L[0]) b = [NASC[0][0] + Math.random(), NASC[0][1] - Math.random() * 2]; P.p.set(b[0], 0, b[1]); P.pp.copy(P.p); P.v.set(0, 0, 0); P.yaw = Math.atan2(b[0], b[1]); P.pitch = 0; P.hp = MX(); P.dead = false; P.crouch = false; P.h = 1.8; P.vault = null; P.slide = 0; W.mag = 13; W.lock = false; W.res = Math.max(W.res, 26); startAct('draw', .95); }
function morri() { N.resp = N.modo === 'duelo' ? 3 : 7; if (N.modo === 'duelo') { env('m', N.quem ? N.quem.peer : ''); feed('Você caiu', N.quem ? `por ${N.quem.nome}` : ''); N.quem = null; } else feed('Você caiu', 'volta em 7 segundos se alguém ficar de pé'); }
function rede(dt) { // chamado a cada quadro
  if (!N.on) return; anfitriao(); const h = N.rem.get(N.hostId); if (h?.w) seguir(h.w);
  for (const r of N.rem.values()) {
    const p = r.P, t = r.tg, on = r.f & 256 && !(r.f & 16); if (!t) continue; const longe = Math.hypot(p.p.x - t.x, p.p.z - t.z) > 4 || !r.vivo; r.vivo = 1; for (const k of ['x', 'y', 'z']) p.p[k] = longe ? t[k] : damp(p.p[k], t[k] + (k === 'x' ? t.vx : k === 'z' ? t.vz : 0) * .05, 16, dt); p.yaw += wrap(t.yaw - p.yaw) * (longe ? 1 : 1 - Math.exp(-18 * dt)); p.pitch = damp(p.pitch, t.pitch, 16, dt); p.v.set(t.vx, 0, t.vz); p.spd = Math.hypot(t.vx, t.vz); p.h = damp(p.h, t.h, 12, dt); p.ads = damp(p.ads, t.ads, 12, dt); p.lean = damp(p.lean, t.lean, 10, dt); p.eye = p.h - .14; p.ab = t.ab;
    p.ground = !!(r.f & 1); p.crouch = !!(r.f & 2); p.sprint = !!(r.f & 4); p.slide = r.f & 8 ? 1 : 0; p.boost = r.f & 32 ? 5 : 0; p.vault = r.f & 64 ? { t: .5 } : null; r.vb.sprint = damp(r.vb.sprint, p.sprint ? 1 : 0, 9, dt); r.vb.amt = Math.min(1, p.spd / 4.4); const caiu = !on && !p.dead; p.dead = !on; if (caiu && r.f & 256) { Snd.play('down', p.p, .8); sparks(V3(p.p.x, p.p.y + 1, p.p.z), V3(0, 1, 0), 14, 0); }
    if (p.ground && !p.slide && p.spd > .5) { const o = p.stride; p.stride += p.spd * dt / (p.sprint ? 1.36 : p.crouch ? .8 : .95) * Math.PI; if (on && Math.floor(o / Math.PI) !== Math.floor(p.stride / Math.PI)) Snd.play('step', p.p, p.sprint ? .8 : p.crouch ? .1 : .4); }
    const can = !!(r.f & 512), spl = !!(r.f & 1024); r.W.act = can ? 'can' : spl ? 'split' : null; r.W.snk = can || spl ? [0, 0, 0, .55 + .5 * Math.max(0, Math.sin(G.time * 4)), 0, 0] : null;
    r.hero.root.visible = on && G.state !== 'menu'; r.hero.rib.forEach(q => { q.mesh.visible = r.hero.root.visible; }); if (!r.hero.root.visible) continue;
    r.hero.snack.visible = can || spl; r.hero.can.visible = can; r.hero.split.visible = spl; r.hero.root.position.copy(p.p); r.hero.root.rotation.y = p.yaw; for (const k in r.S) r.S[k].step(dt); comRem(r, () => animHero(dt, false)); const veu = r.f & 128 && N.modo === 'duelo'; r.hero.root.visible = !veu || Math.sin(G.time * 31) > .82;
  }
  if (G.state === 'play' && P.dead) { N.resp -= dt; if (N.modo === 'coop' && N.host && !outros().some(r => !r.P.dead) && N.resp < 5.5 && !N.o) { N.o = 2; finish(false); } else if (N.resp <= 0) renascer(); }
  if (G.state === 'play' && N.modo === 'duelo') { const max = Math.max(N.sc, ...[...N.rem.values()].map(r => r.sc)); if (max >= 10) { N.o = 1; finish(N.sc >= 10); } }
  N.acc += dt; if (N.acc >= .05) { N.acc = 0; N.wac = (N.wac || 0) + 1; const d = { q: euRaw(), e: N.ev.slice(), h: cfg.hero, n: N.nome, sc: N.sc, t: N.t0, v: document.hidden ? 0 : 1 }; if (N.host) { if (N.wac % 2 === 0) d.w = mundo(); } else if (N.wac % 20 === 1) d.w = null; N.r.presence(d).catch(() => { }); if (N.painel) sala(); }
}
function placas(w, h) { // nome e vida dos outros jogadores
  if (!N.on) return; hx.textAlign = 'center'; for (const r of outros()) { if (r.P.dead) continue; const D = r.P.p.distanceTo(P.p), o = V3(r.P.p.x, r.P.p.y + r.P.h + .32, r.P.p.z); if (N.modo === 'duelo' && (D > 16 || r.f & 128 || !los(cam.position, o))) continue; const v = o.project(cam); if (v.z > 1 || Math.abs(v.x) > 1.1) continue; const x = (v.x * .5 + .5) * w, y = (.5 - v.y * .5) * h; hx.font = `600 14px ${FONT}`; hx.fillStyle = '#fff'; hx.shadowColor = 'rgba(20,34,42,.8)'; hx.shadowBlur = 4; hx.fillText(r.nome, x, y - 6); hx.shadowBlur = 0; hx.fillStyle = 'rgba(255,255,255,.35)'; hx.fillRect(x - 22, y, 44, 3); hx.fillStyle = '#ff9d1c'; hx.fillRect(x - 22, y, 44 * Math.min(1, r.tg.hp / 100), 3); } hx.textAlign = 'left';
  if (P.dead) { hx.textAlign = 'center'; hx.fillStyle = '#fff'; hx.shadowColor = 'rgba(20,34,42,.8)'; hx.shadowBlur = 6; hx.font = `300 54px ${FONT}`; hx.fillText(Math.max(1, Math.ceil(N.resp)), w / 2, h / 2); hx.shadowBlur = 0; hx.textAlign = 'left'; }
}
/* painel */
const nota = t => { $('mNota').textContent = t; };
function abrirMulti() { show('multi'); N.painel = true; $('mNick').value = cfg.nick || ''; desenhaMulti(); if (!N.lobby) ligar(); }
async function ligar() {
  if (N.tent) return; N.tent = true; nota('Procurando a conexão…'); let R = null; try { R = await window.claude?.use?.('room'); } catch { }
  if (!R) { N.tent = false; nota('Sem conexão nesta tela. Abra o jogo pelo link do artefato com sua conta conectada; quem for jogar com você precisa ser convidado em Compartilhar.'); return; }
  N.lobby = R; nota(''); R.onPeers(c => { N.sal = c.peers.filter(p => !p.sameTab && p.kind === 'viewer' && typeof p.presence.sala === 'string' && /^[A-Z]{4}$/.test(p.presence.sala)); if (N.painel) desenhaMulti(); }, () => { N.lobby = null; N.tent = false; if (N.on) sair(); nota('A conexão caiu. Feche e abra o jogo para tentar de novo.'); }); desenhaMulti();
}
async function entrar(cod, modo) {
  if (!N.lobby || N.on || N.indo) return; N.indo = true; nota('Entrando…'); N.nome = apelido($('mNick').value || HEROIS[cfg.hero].nome); cfg.nick = $('mNick').value.slice(0, 14); store.set(cfg);
  try { const r = await N.lobby.join('sussurro-' + cod.toLowerCase()); N.r = r; } catch (e) { N.indo = false; nota('Não consegui entrar nessa sala. Tente de novo em alguns segundos.'); return; }
  N.indo = false; N.on = true; N.cod = cod; N.dono = !!modo; N.modo = modo || 'coop'; N.t0 = Date.now(); N.run = 0; N.o = N.oW = 0; N.sc = 0; N.seq = 0; N.ev = []; N.host = !!modo; N.entrou = !!modo; N.vivoAi = false; N.me = N.lobby.peers().find(p => p.sameTab)?.peer || ''; nota('');
  N.off = N.r.onPeers(c => { for (const p of c.peers) if (p.sameTab) N.me = p.peer; for (const p of c.left) { const r = N.rem.get(p.peer); if (r) { if (G.state === 'play') feed(`${r.nome} saiu`, ''); tirarRem(r); } } for (const p of [...c.joined, ...c.updated]) if (!p.sameTab && p.kind === 'viewer') lerPar(p); }, () => sair());
  N.lobby.presence({ sala: cod, modo: N.modo }).catch(() => { }); desenhaMulti();
}
function sair() { if (!N.on) return; N.on = false; N.off?.(); N.r?.leave().catch(() => { }); N.lobby?.presence({ sala: null, modo: null }).catch(() => { }); [...N.rem.values()].forEach(tirarRem); N.run = 0; N.host = true; G.nf = null; G.over = false; $('rst').hidden = false; if (G.state !== 'menu') toMenu(); desenhaMulti(); }
const el = (t, x, f) => { const e = document.createElement(t); if (x != null) e.textContent = x; if (f) e.onclick = f; return e; };
let mk0 = '';
function desenhaMulti() { mk0 = ''; sala(); }
function sala() {
  const dentro = N.on, S = {}; (N.sal || []).forEach(p => { const c = p.presence.sala; (S[c] ||= { n: 0, m: p.presence.modo }).n++; }); const rs = [...N.rem.values()], k = [dentro, !!N.lobby, N.cod, N.modo, N.host, N.vivoAi, JSON.stringify(S), rs.map(r => r.nome + r.hi).join()].join('|'); if (k === mk0) return; mk0 = k;
  $('mFora').hidden = dentro; $('mDentro').hidden = !dentro; $('mCriar').disabled = $('mDuelo').disabled = $('mEnt').disabled = !N.lobby;
  const L = $('mSalas'); L.replaceChildren(); const cs = Object.keys(S); if (!cs.length) L.append(el('p', N.lobby ? 'Nenhuma sala aberta agora.' : '')); cs.forEach((c, i) => { const b = el('button', `${c}, ${S[c].m === 'duelo' ? 'duelo' : 'juntos'}, ${S[c].n} ${S[c].n > 1 ? 'pessoas' : 'pessoa'}`, () => entrar(c)); b.id = 'sala' + i; L.append(b); });
  if (dentro) { $('mCod').textContent = N.cod; $('mModo').textContent = N.modo === 'duelo' ? 'Duelo: cada um por si, até 10' : 'Juntos: silenciem o andar em equipe'; const G2 = $('mGente'); G2.replaceChildren(el('li', `${N.nome}, ${HEROIS[cfg.hero].nome} (você)`), ...rs.map(r => el('li', `${r.nome}, ${HEROIS[r.hi].nome}`))); const b = $('mIr'); b.disabled = !N.host && !N.vivoAi; b.textContent = N.host ? 'Começar partida' : N.vivoAi ? 'Entrar na partida' : 'Esperando o anfitrião'; }
}
$('mul').onclick = abrirMulti; $('mVol').onclick = () => { sair(); N.painel = false; show('menu'); }; $('mCriar').onclick = () => entrar(Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.random() * 24 | 0]).join(''), 'coop'); $('mDuelo').onclick = () => entrar(Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.random() * 24 | 0]).join(''), 'duelo');
$('mEnt').onclick = () => { const c = $('mCodIn').value.toUpperCase().replace(/[^A-Z]/g, ''); if (c.length === 4) entrar(c); else nota('O código tem 4 letras.'); }; $('mSai').onclick = () => { sair(); show('multi'); N.painel = true; desenhaMulti(); };
$('mIr').onclick = () => { if (N.host) novaPartida(); else { N.entrou = true; N.vivoAi = false; const h = N.rem.get(N.hostId); if (h?.w) seguir(h.w); } };
document.addEventListener('visibilitychange', () => { if (N.on) { N.r.presence({ v: document.hidden ? 0 : 1 }).catch(() => { }); } });

/* ============ 14. LAÇO PRINCIPAL ============ */
let pr = Math.min(devicePixelRatio || 1, 1.75), slowN = 0, acc = 0, last = 0; const STEP = 1 / 120;
function size() { ren.setPixelRatio(pr); ren.setSize(innerWidth, innerHeight, false); cam.aspect = vcam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); vcam.updateProjectionMatrix(); } addEventListener('resize', size); size();
function update(dt) {
  G.time += dt; let ldx = 0, ldy = 0;
  if (G.state === 'play') {
    G.run += dt; if (G.free && !G.touch && !G.over) { const e = v => Math.sign(v) * Math.max(0, Math.abs(v) - .72) / .28; mouse.dx += e(mouse.nx) * 1500 * dt; }
    const k = .0021 * cfg.sens * lerp(1, .62, a01()); ldx = mouse.dx * k; ldy = mouse.dy * k; if (!P.dead) { P.yaw -= ldx; P.pitch = clamp(P.pitch - ldy, -1.5, 1.5); }
    if (!P.dead) { acc = Math.min(acc + dt, .1); while (acc >= STEP) { physics(STEP); acc -= STEP; } } else { P.h = .5; P.eye = damp(P.eye, .25, 5, dt); }
    P.ads = clamp(P.ads + (mouse.ads && !W.act && !P.sprint ? dt / .16 : -dt / .14), 0, 1);
    const wl = ((keys.KeyE ? 1 : 0) - (keys.KeyQ ? 1 : 0)) * (P.sprint || P.slide ? 0 : 1); let L = damp(P.lean, wl, 10, dt); { const c = Math.cos(P.yaw), s = Math.sin(P.yaw), o = V3(P.p.x, P.p.y + P.eye, P.p.z), d = V3(c, 0, -s).multiplyScalar(Math.sign(L) || 1), r = rayBoxes(o, d, 1); if (r < Infinity) L = Math.sign(L) * Math.min(Math.abs(L), Math.max(0, (r - .16) / .5)); } P.lean = L;
    P.hurtT += dt; if (P.hurtT > 4 && !P.dead) P.hp < MX() && (P.hp = Math.min(MX(), P.hp + 16 * dt)); P.cd = Math.max(0, P.cd - dt); P.ab = Math.max(0, P.ab - dt); if (W.mag + W.res === 0 && !W.act) W.res = 12;
    weaponAnim(dt); for (const f of foes) f.tick(dt);
  } else if (G.state === 'menu') { P.spd = 0; weaponAnim(dt); }
  mouse.dx = mouse.dy = 0; rede(dt);
  const menu = G.state === 'menu'; hero.root.visible = !P.dead;
  if (menu) {
    P.v.set(0, 0, 0); P.p.set(-8.5, 0, -2.6); P.pp.copy(P.p); P.yaw = 0; P.h = 1.8; vb.sprint = 0; for (const k in sp) sp[k].step(dt);
    hero.root.position.copy(P.p); hero.root.rotation.y = 0; hero.setGhost(false); const w = innerWidth > 820, a = Math.PI + .42 + Math.sin(G.time * .2) * .5, r = w ? 3.15 : 4.3, tgt = V3(P.p.x, w ? 1.0 : .55, P.p.z); cam.position.set(P.p.x + Math.sin(a) * r, w ? 1.12 : 1.3, P.p.z + Math.cos(a) * r); cam.lookAt(tgt); if (w) cam.translateX(-.62); cam.fov = 40; if (G.insp) { G.iaS = damp(G.iaS ?? G.ia, G.ia, 9, dt); G.izS = damp(G.izS ?? G.iz, G.iz, 9, dt); G.ipS = damp(G.ipS ?? G.ip, G.ip, 9, dt); const R1 = (w ? 3.5 : 4.6) * G.izS, ya = lerp(hero.head.getWorldPosition(_b).y + .1, 1, clamp((G.izS - .42) / .5, 0, 1)), b = Math.PI + G.iaS; cam.position.set(P.p.x + Math.sin(b) * R1 * Math.cos(G.ipS), ya + Math.sin(G.ipS) * R1 + .05, P.p.z + Math.cos(b) * R1 * Math.cos(G.ipS)); cam.lookAt(P.p.x, ya - (w ? 0 : .5 * G.izS), P.p.z); if (w) cam.translateX(-.42 * G.izS); } cam.updateProjectionMatrix(); vs.visible = false; animHero(dt, true);
  } else {
    const al = acc / STEP, px = lerp(P.pp.x, P.p.x, al), py = lerp(P.pp.y, P.p.y, al) + P.stepOff, pz = lerp(P.pp.z, P.p.z, al), s = Math.sin(P.yaw), c = Math.cos(P.yaw); viewmodel(dt, ldx, ldy);
    const b = cfg.bob * vb.amt * (1 - a01() * .7), f = P.stride, lx = P.v.x * c - P.v.z * s, ox = P.lean * .46 + Math.sin(f) * .016 * b, oy = Math.cos(f * 2) * -.015 * b + sp.land.x.y * .9 * (.3 + cfg.bob * .7) - Math.abs(P.lean) * .06;
    vb.roll = damp(vb.roll || 0, -lx * .0038 - vb.sl * .05, 8, dt);
    cam.position.set(px + c * ox, py + P.eye + oy, pz - s * ox); cam.rotation.set(P.pitch + sp.cam.x.x * .35 - (P.vault ? Math.sin(Math.min(1, P.vault.t) * Math.PI) * .09 * cfg.bob : 0) + sp.land.x.y * .12 + Math.cos(f * 2) * .0016 * b, P.yaw + sp.cam.x.y * .3, vb.roll + (P.vault ? Math.sin(Math.min(1, P.vault.t) * Math.PI) * .06 * cfg.bob : 0) - P.lean * .13 + sp.cam.x.z * .3 + Math.sin(f) * .0025 * b + (P.dead ? .7 : 0));
    const fov = lerp(cfg.fov + smooth(vb.sprint) * 5 * cfg.bob + (P.boost > 0 ? 4 * cfg.bob : 0) + vb.sl * 7 * cfg.bob, cfg.fov * .74, a01()); if (Math.abs(fov - cam.fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); } vcam.fov = lerp(50, 40, a01()); vcam.updateProjectionMatrix();
    hero.root.rotation.y = P.yaw; const bk = P.third ? 0 : .2 + clamp(-P.pitch, 0, 1) * .06; hero.root.position.set(px + s * bk, py, pz + c * bk); hero.setGhost(!P.third); vs.visible = !P.third && !P.dead; animHero(dt, false);
    if (P.third) { cam.updateMatrixWorld(); vb.back = damp(vb.back || 1, lerp(2.2 + smooth(vb.sprint) * .35, 1.25, a01()), 9, dt); const d = V3(.55, .1, vb.back).applyQuaternion(cam.quaternion), L = d.length(); d.divideScalar(L); const r = rayBoxes(cam.position, d, L + .2); cam.position.addScaledVector(d, Math.min(L, r - .2)); if (cam.position.y < .15) cam.position.y = .15; }
  }
  cam.updateMatrixWorld(); effects(dt); watch(dt); if (G.state === 'play') ui(dt);
}
function draw() { ren.clear(); ren.render(scene, cam); if (vs.visible) { ren.clearDepth(); ren.render(vs, vcam); } }
function frame(t) {
  requestAnimationFrame(frame); const raw = (t - last) / 1000; last = t; if (G.test) return; const dt = clamp(raw, .001, .05);
  if (raw > .024 && raw < .3 && pr > .65) { if (++slowN > 50) { slowN = 0; pr = Math.max(.65, pr * .84); if (pr < 1.1 && sun.shadow.mapSize.x > 1024) { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; } size(); } } else slowN = Math.max(0, slowN - .5);
  if (G.state !== 'pause' || !G.drawn) update(G.state === 'pause' ? 0.0001 : dt); G.drawn = G.state === 'pause'; draw();
}
window.sussurro = { N, entrar, abrirMulti, novaPartida, rede, sair, get hero() { return hero; }, HEROIS, pickHero, analisar, habilidade, spoon, vr, eat, cup, vl, picks, sp, ribbons, canW, G, P, W, keys, mouse, foes, gun, hands, vm, cam, vcam, vs, ren, update, draw, fire, reload, inspect, begin, act, Foe, solids };
toMenu(); if (cfg.best) $('go').textContent = `Entrar no andar ${G.level = cfg.best + 1}`; $('load').remove(); requestAnimationFrame(frame);
