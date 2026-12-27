/* ============ 1. MALHAS ORGÂNICAS (campo de distância -> surface nets) ============ */
const V3 = (x, y, z) => new T.Vector3(x, y, z);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// c: cápsula de a até b, raio r1->r2 | b: caixa arredondada em p, meia-medida h
const cap = (a, b, r1, r2, c, k = .4, w = 0) => ({ a, b, r1, r2, c, k, w });
const box = (p, h, r, c, k = .15) => ({ p, h, r1: r, r2: r, c, k, w: 0 });

function primDist(p, x, y, z) {
  if (p.h) {
    let X = x - p.p[0], Y = y - p.p[1], Z = z - p.p[2], hx = p.h[0], hz = p.h[2]; const m = p.m; // chapa: girada, curva e afunilada
    if (m) { const a = X, b = Y; X = m[0] * a + m[1] * b + m[2] * Z; Y = m[3] * a + m[4] * b + m[5] * Z; Z = m[6] * a + m[7] * b + m[8] * Z; }
    if (p.cu) Z -= X * X / (2 * p.cu); if (p.cv) Z -= Y * Y / (2 * p.cv); if (p.ta) hx *= 1 + p.ta * clamp(Y / p.h[1], -1, 1); if (p.tz) hz *= 1 + p.tz * clamp(Y / p.h[1], -1, 1);
    const qx = Math.abs(X) - hx + p.r1, qy = Math.abs(Y) - p.h[1] + p.r1, qz = Math.abs(Z) - hz + p.r1;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - p.r1;
  }
  if (p.t) { const X = x - p.t[0], Y = y - p.t[1], Z = z - p.t[2], m = p.m, a = m[0] * X + m[1] * Y + m[2] * Z, b = m[3] * X + m[4] * Y + m[5] * Z, c = m[6] * X + m[7] * Y + m[8] * Z; return Math.hypot(Math.hypot(a, c) - p.R, b) - p.r1; }
  const [ax, ay, az] = p.a, bx = p.b[0] - ax, by = p.b[1] - ay, bz = p.b[2] - az;
  const px = x - ax, py = y - ay, pz = z - az, L = bx * bx + by * by + bz * bz;
  const t = L ? clamp((px * bx + py * by + pz * bz) / L, 0, 1) : 0;
  if (p.disco) { const l = Math.sqrt(L), u = (px * bx + py * by + pz * bz) / l, h = Math.sqrt(Math.max(0, px * px + py * py + pz * pz - u * u)), a = h - p.r1 + .3, b = Math.abs(u - l / 2) - l / 2 + .3; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - .3; }
  let r = lerp(p.r1, p.r2, t);
  if (p.w) { const l = t * Math.sqrt(L); r += p.w * (Math.sin(l * 1.25 + Math.sin(x * .7 + z * .6) * 1.4) * .6 + Math.sin(l * .55 + y * .5 + z * .35) * .5); }
  return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - r;
}
const smin = (a, b, k) => { if (a - b > k) return b; if (b - a > k) return a; const h = .5 + .5 * (b - a) / k; return lerp(b, a, h) - k * h * (1 - h); };
function field(ps, x, y, z) { let d = 1e3; for (const p of ps) d = p.neg ? -smin(-d, primDist(p, x, y, z), p.k) : smin(d, primDist(p, x, y, z), p.k); return d; }

const _geo = new Map(); // a mesma peça não é calculada duas vezes
function organic(ps, res) { const k = res + JSON.stringify(ps, (q, v) => q === 'lo' || q === 'hi' ? undefined : v); if (!_geo.has(k)) _geo.set(k, organico(ps, res)); return _geo.get(k); }
function organico(ps, res) {
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], m = res * 3;
  for (const p of ps) {
    p.lo = []; p.hi = [];
    for (let i = 0; i < 3; i++) {
      const R = Math.max(p.r1, p.r2) + p.w * 1.2;
      if (p.t || p.h && (p.m || p.cu || p.cv || p.ta || p.tz)) { const q = p.t || p.p, u = p.t ? p.R + p.r1 : Math.hypot(p.h[0] * (1 + Math.abs(p.ta || 0)), p.h[1], p.h[2] * (1 + Math.abs(p.tz || 0)) + (p.cu ? p.h[0] ** 2 / 2 / Math.abs(p.cu) : 0) + (p.cv ? p.h[1] ** 2 / 2 / Math.abs(p.cv) : 0)); p.lo[i] = q[i] - u; p.hi[i] = q[i] + u; if (!p.neg) { mn[i] = Math.min(mn[i], p.lo[i] - m); mx[i] = Math.max(mx[i], p.hi[i] + m); } continue; }
      p.lo[i] = p.h ? p.p[i] - p.h[i] : Math.min(p.a[i], p.b[i]) - R;
      p.hi[i] = p.h ? p.p[i] + p.h[i] : Math.max(p.a[i], p.b[i]) + R;
      mn[i] = Math.min(mn[i], p.lo[i] - m); mx[i] = Math.max(mx[i], p.hi[i] + m);
    }
  }
  const n = mn.map((v, i) => Math.ceil((mx[i] - v) / res) + 1), S = [1, n[0], n[0] * n[1]];
  const g = new Float32Array(n[0] * n[1] * n[2]).fill(1e3);
  for (const p of ps) {
    const e = res * 2 + p.k, lo = p.lo.map((v, i) => Math.max(0, Math.floor((v - e - mn[i]) / res))), hi = p.hi.map((v, i) => Math.min(n[i] - 1, Math.ceil((v + e - mn[i]) / res)));
    for (let z = lo[2]; z <= hi[2]; z++) for (let y = lo[1]; y <= hi[1]; y++) for (let x = lo[0], i = x + y * S[1] + z * S[2]; x <= hi[0]; x++, i++)
      { const d = primDist(p, mn[0] + x * res, mn[1] + y * res, mn[2] + z * res); g[i] = p.neg ? -smin(-g[i], d, p.k) : smin(g[i], d, p.k); }
  }
  const id = new Int32Array(g.length).fill(-1), pos = [], idx = [], c8 = new Float32Array(8);
  for (let z = 0; z < n[2] - 1; z++) for (let y = 0; y < n[1] - 1; y++) for (let x = 0; x < n[0] - 1; x++) {
    const o = x + y * S[1] + z * S[2]; let mask = 0;
    for (let j = 0; j < 8; j++) { c8[j] = g[o + (j & 1) + (j >> 1 & 1) * S[1] + (j >> 2) * S[2]]; if (c8[j] < 0) mask |= 1 << j; }
    if (!mask || mask === 255) continue;
    let vx = 0, vy = 0, vz = 0, k = 0;
    for (let j = 0; j < 8; j++) for (let b = 1; b < 8; b <<= 1) if (!(j & b)) {
      const A = c8[j], B = c8[j | b]; if (A < 0 === B < 0) continue;
      const t = A / (A - B); k++;
      vx += (j & 1) + (b === 1 ? t : 0); vy += (j >> 1 & 1) + (b === 2 ? t : 0); vz += (j >> 2) + (b === 4 ? t : 0);
    }
    id[o] = pos.length / 3; pos.push(mn[0] + (x + vx / k) * res, mn[1] + (y + vy / k) * res, mn[2] + (z + vz / k) * res);
  }
  for (let z = 1; z < n[2] - 1; z++) for (let y = 1; y < n[1] - 1; y++) for (let x = 1; x < n[0] - 1; x++) {
    const o = x + y * S[1] + z * S[2]; if (id[o] < 0) continue;
    const s = g[o] < 0;
    for (let i = 0; i < 3; i++) {
      if (s === g[o + S[i]] < 0) continue;
      const u = S[(i + 1) % 3], v = S[(i + 2) % 3], a = id[o], b = id[o - u], c = id[o - u - v], d = id[o - v];
      if (s) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c);
    }
  }
  const nv = pos.length / 3, nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), C = new T.Color(), e = res * .5;
  for (let i = 0; i < nv; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    const near = ps.filter(p => { for (let j = 0; j < 3; j++) { const q = pos[i * 3 + j]; if (q < p.lo[j] - 1.2 || q > p.hi[j] + 1.2) return false; } return true; });
    const f = near.length ? near : ps;
    let nx = field(f, x + e, y, z) - field(f, x - e, y, z), ny = field(f, x, y + e, z) - field(f, x, y - e, z), nz = field(f, x, y, z + e) - field(f, x, y, z - e);
    const l = Math.hypot(nx, ny, nz) || 1; nor[i * 3] = nx / l; nor[i * 3 + 1] = ny / l; nor[i * 3 + 2] = nz / l;
    let R = 0, G = 0, B = 0, W = 0;
    for (const p of f) { const pd = primDist(p, x, y, z) - (p.m || p.disco ? res * .4 : 0), w = p.neg ? (Math.abs(pd) < res * .8 ? 1e40 : 0) : Math.exp(-Math.max(-2, pd) * 14 / Math.max(res, .3)); C.set(p.c); R += C.r * w; G += C.g * w; B += C.b * w; W += w; }
    col[i * 3] = R / W; col[i * 3 + 1] = G / W; col[i * 3 + 2] = B / W;
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new T.BufferAttribute(nor, 3));
  geo.setAttribute('color', new T.BufferAttribute(col, 3));
  geo.setIndex(idx); return geo;
}

// Tecido: trama e variação de tom calculadas no shader, sem textura
function fabric(scale, amt, rough = .85, grain = 1) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: .02 });
  m.customProgramCacheKey = () => [scale, amt, grain].join();
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vO;
float h3(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb*=mix(1.,.72+.36*n3(vO*.9)+.2*n3(vO*4.),${grain.toFixed(2)});`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
vec3 q=vO*${scale.toFixed(1)};float fd=1.-smoothstep(.5,2.2,length(fwidth(q)));
normal=normalize(normal+${amt.toFixed(2)}*(fd*vec3(sin(q.x+q.y),sin(q.y+q.z),sin(q.z-q.x))+1.1*vec3(n3(vO*1.7)-.5,n3(vO*1.7+9.)-.5,n3(vO*1.7+21.)-.5)));`);
  };
  return m;
}

/* ============ 2. TEXTURAS E MATERIAIS ============ */
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
}
const wearTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#b4b4b4'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { const v = 130 + Math.random() * 110 | 0; g.fillStyle = `rgba(${v},${v},${v},.22)`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 14, 1); }
  for (let i = 0; i < 14; i++) { g.strokeStyle = 'rgba(80,80,80,.35)'; g.beginPath(); const x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); g.lineTo(x + 30 * Math.random(), y + 8 * Math.random()); g.stroke(); }
}, false); wearTex.repeat.set(.12, .12);
const stippleTex = canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = '#555'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const X = x * 16 + (y % 2) * 8 + 4, Y = y * 16 + 8, r = g.createRadialGradient(X, Y, 0, X, Y, 8); r.addColorStop(0, '#fff'); r.addColorStop(1, 'rgba(80,80,80,0)'); g.fillStyle = r; g.fillRect(X - 8, Y - 8, 16, 16);
  }
}, false); stippleTex.repeat.set(.6, .6);
const S1 = (color, metalness, roughness, o) => new T.MeshStandardMaterial({ color, metalness, roughness, ...o });
const M = {
  pri: S1(0xeef2f1, .05, .34), sec: S1(0x33414a, .5, .45, { roughnessMap: wearTex }), acc: S1(0xff9d1c, .05, .4), pop: S1(0xa9c7be, .05, .4),
  flesh: new T.MeshPhysicalMaterial({ color: 0xe79a97, roughness: .4, clearcoat: .8, clearcoatRoughness: .25 }), fleshD: new T.MeshPhysicalMaterial({ color: 0xdcb5b0, roughness: .5, clearcoat: .6 }), bone: S1(0xe6dac2, 0, .5),
  resin: S1(0x25323a, .1, .55), cromo: new T.MeshPhysicalMaterial({ color: 0xf2f4ff, metalness: 1, roughness: .06, iridescence: .35 }),
  limeS: S1(0xff9d1c, .1, .35), cobS: S1(0xa9c7be, .1, .4), steel: S1(0xb8bcc0, .95, .3, { roughnessMap: wearTex }),
  dark: S1(0x26323a, .7, .4), heat: S1(0x1a1b1e, .7, .5, { emissive: 0xff3a08, emissiveIntensity: 0 }), bronze: S1(0xc07a48, .92, .35), brass: S1(0xe0ab48, .95, .25), can: S1(0xdfe4e8, .95, .22),
  clear: S1(0xcfe6e0, .05, .12, { transparent: true, opacity: .42, depthWrite: false }), banana: S1(0xffd21f, 0, .45), stem: S1(0x5a4a1a, 0, .8), hole: new T.MeshBasicMaterial({ color: 0x050505 })
};

/* chaveiros: o elo fica na origem, a peça pende para -Y (cm) */
const lisa = (c, r = .4) => new T.MeshStandardMaterial({ color: c, roughness: r }), esf = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = mesh(new T.SphereGeometry(r, 20, 14), m, x, y, z); o.scale.set(sx, sy, sz); return o; }, recorte = (pts, d, m, b = .07) => { const s = new T.Shape(pts.map(p => new T.Vector2(...p))), g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 20 }); g.translate(0, 0, -d / 2); return mesh(g, m); };
const roda = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * 6.28319));
const CHAVEIROS = [['Nenhum'],
  ['Banana', g => { const b = banana(2.9, .52, M.banana); b.position.set(0, -.95, 0); b.rotation.set(0, .5, .35); g.add(b); }],
  ['Ovo frito', g => { const o = recorte(roda(40, a => { const q = 1.12 + Math.sin(a * 3 + 1) * .13 + Math.sin(a * 5) * .06; return [Math.cos(a) * q, Math.sin(a) * q - 1.2]; }), .16, lisa(0xf6f1e4)); g.add(o); for (const s of [-1, 1]) g.add(esf(.5, lisa(0xffa21e, .25), .08, -1.16, s * .12, 1, 1, .6)); }],
  ['Pato', g => { const a = lisa(0xffc42e), b = lisa(0xe8662a); g.add(esf(.82, a, 0, -1.7, .1, .86, .78, 1.05), esf(.52, a, 0, -.72, -.38), esf(.3, a, 0, -1.4, .92, .7, .8, .8), esf(.22, b, 0, -.8, -.86, 1.2, .5, 1.1)); for (const s of [-1, 1]) g.add(esf(.07, M.dark, s * .24, -.58, -.82), esf(.4, a, s * .62, -1.62, .2, .4, .7, 1.1)); }],
  ['Cereja', g => { const v = lisa(0xc7303c, .2), h = lisa(0x5f8a3a, .6); for (const [x, y] of [[-.52, -1.75], [.5, -2.05]]) { const c = new T.QuadraticBezierCurve3(V3(0, 0, 0), V3(x * .35, y * .45, 0), V3(x, y + .5, 0)); g.add(mesh(new T.TubeGeometry(c, 12, .055, 6), h), esf(.58, v, x, y, 0), esf(.12, lisa(0xffffff, .1), x - .2, y + .24, -.44)); } const f = esf(.42, h, .38, -.22, 0, 1.3, .5, .2); f.rotation.z = -.4; g.add(f); }],
  ['Dado', g => { const o = mesh(new T.BoxGeometry(1.35, 1.35, 1.35), lisa(0xeef2f1), 0, -1.35, 0), p = lisa(0x2b3a42), grp = new T.Group(); grp.position.copy(o.position); o.position.set(0, 0, 0); grp.add(o); const F = [[[0, 0]], [[-.32, -.32], [.32, .32]], [[-.34, -.34], [0, 0], [.34, .34]], [[-.32, -.32], [.32, .32], [-.32, .32], [.32, -.32]], [[-.34, -.34], [.34, .34], [-.34, .34], [.34, -.34], [0, 0]], [[-.32, -.36], [-.32, 0], [-.32, .36], [.32, -.36], [.32, 0], [.32, .36]]], D = [[0, 0], [0, 1.5708], [0, 3.1416], [0, -1.5708], [1.5708, 0], [-1.5708, 0]]; F.forEach((L, i) => { const q = new T.Group(); q.rotation.set(D[i][0], D[i][1], 0, 'YXZ'); L.forEach(([x, y]) => q.add(esf(.13, p, x, y, .67, 1, 1, .25))); grp.add(q); }); grp.rotation.set(.6, .5, .4); g.add(grp); }],
  ['Vigia', g => { const b = lisa(0xf4f6f5), c = lisa(0xd8574f), k = lisa(0x1b262c, .2); g.add(bx(1.5, 1.4, 1.2, b, 0, -.95, 0), bx(1.2, 1, .06, k, 0, -.95, -.62), cyl2(.42, .62, 1, c, 0, -2.15, 0)); for (const x of [-.3, 0, .3]) g.add(bx(.18, .2, .05, lisa(0xdff3ee, .2), x, -.95, -.66)); }],
  ['Zumbido', g => { g.add(cyl2(.6, .6, 1.7, lisa(0xff9d1c, .25), 0, -1.4, 0), cyl2(.48, .6, .16, M.can, 0, -.47, 0), cyl2(.6, .48, .16, M.can, 0, -2.33, 0), cyl2(.612, .612, .5, lisa(0xeef2f1, .3), 0, -1.4, 0), recorte([[-.05, .34], [.2, .34], [.06, .06], [.24, .06], [-.12, -.4], [0, -.04], [-.18, -.04]], .04, lisa(0x2b3a42), .01)); g.children.at(-1).position.set(0, -1.4, -.62); }],
  ['Estrela', g => { g.add(recorte(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 6.28319 + 1.5708, q = i % 2 ? .55 : 1.2; return [Math.cos(a) * q, Math.sin(a) * q - 1.3]; }), .3, lisa(0x62cfd6, .25), .12)); }],
  ['Raio', g => { g.add(recorte([[.15, 0], [.95, 0], [.3, -1.05], [.95, -1.05], [-.6, -2.9], [-.12, -1.5], [-.75, -1.5]], .3, lisa(0xf2cf5b, .3), .1)); }]];
const cyl2 = (a, b, h, m, x, y, z) => mesh(new T.CylinderGeometry(a, b, h, 24), m, x, y, z);
const penduraEm = (pai, i, ini = 1) => { pai.children.slice(-(CHAVEIROS.length - 1)).forEach((g, k) => { g.visible = k + 1 === i; }); pai.children.slice(0, -(CHAVEIROS.length - 1)).forEach(m => { m.visible = i > 0; }); };

/* ============ 3. PISTOLA (unidades em cm; cano no eixo -Z, origem no eixo do cano) ============ */
const FONT = '"Hanken Grotesk","Helvetica Neue",Arial,sans-serif', BRUSH = FONT;
const C = { osso: '#eef2f1', petro: '#2b3a42', gema: '#ff9d1c', carne: '#e79a97', agua: '#a9c7be', breu: '#1b262c', cinza: '#cfdbda' }, COR = C;
function iris(g, x, y, r, cor, slit) { // olho pintado, usado em estampas e telas
  g.fillStyle = cor; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = r * .05; for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; g.beginPath(); g.moveTo(x + Math.cos(a) * r * .4, y + Math.sin(a) * r * .4); g.lineTo(x + Math.cos(a) * r * .95, y + Math.sin(a) * r * .95); g.stroke(); }
  g.fillStyle = C.breu; g.beginPath(); slit ? g.ellipse(x, y, r * .2, r * .72, 0, 0, 7) : g.arc(x, y, r * .42, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(x - r * .32, y - r * .36, r * .14, 0, 7); g.fill(); }
const olhos = [], olhoTex = {}, tex0 = cor => olhoTex[cor] ||= canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#f4ead8'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(200,50,80,.5)'; for (let i = 0; i < 60; i++) { const a = Math.random() * 6.283; let x = 128 + Math.cos(a) * 125, y = 128 + Math.sin(a) * 110; g.lineWidth = .6 + Math.random() * 1.6; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (128 - x) * .13 + (Math.random() - .5) * 12; y += (128 - y) * .13 + (Math.random() - .5) * 12; g.lineTo(x, y); } g.stroke(); } iris(g, 128, 128, 52, cor, true); });
function olho(r, cor = C.gema, lid) { // globo que segue o olhar, com pálpebras; +Z é a frente
  const g = new T.Group(), ball = new T.Mesh(new T.SphereGeometry(r, 28, 20), new T.MeshPhysicalMaterial({ map: tex0(cor), roughness: .12, clearcoat: 1 })), dome = new T.SphereGeometry(r * 1.09, 24, 10, 0, 6.2832, 0, Math.PI / 2), up = new T.Group(), dn = new T.Group(), a = new T.Mesh(dome, lid || M.flesh), b = new T.Mesh(dome, lid || M.flesh); b.rotation.z = Math.PI; a.material = b.material = lid || M.fleshD; up.add(a); dn.add(b); g.add(ball, up, dn); const o = { g, ball, up, dn, t: Math.random() * 5, r }; o.set = k => { up.rotation.x = -k; dn.rotation.x = k * .8; }; o.set(.7); return o; }
function extr(pts, depth, bev, holes) {
  const P2 = p => new T.Vector2(p[0], p[1]), s = new T.Shape(pts.map(P2)); (holes || []).forEach(h => s.holes.push(new T.Path(h.map(P2))));
  const g = new T.ExtrudeGeometry(s, { depth: depth - 2 * bev, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 3, curveSegments: 6 });
  g.translate(0, 0, -(depth - 2 * bev) / 2); return g;
}
const side = (pts, w, bev, holes) => extr(pts, w, bev, holes).rotateY(Math.PI / 2);     // perfil lateral (frente, altura)
const cross = (pts, z0, z1, bev, holes) => extr(pts, z1 - z0, bev, holes).translate(0, 0, (z0 + z1) / 2); // perfil frontal
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); return o; };
const bx = (w, h, d, m, x, y, z) => mesh(new T.BoxGeometry(w, h, d), m, x, y, z);
const cyl = (r, l, m, x, y, z, s = 24, r2 = r) => { const o = mesh(new T.CylinderGeometry(r, r2, l, s), m, x, y, z); o.rotation.x = Math.PI / 2; return o; };
// Junta as peças imóveis que usam o mesmo material: menos chamadas de desenho
function fuse(root, keep = []) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), by = new Map(), gone = [];
  (function walk(o) { for (const c of [...o.children]) { if (keep.includes(c)) continue; if (c.isMesh && !c.isInstancedMesh && !c.children.length) { if (!by.has(c.material)) by.set(c.material, []); by.get(c.material).push(c); } walk(c); } })(root);
  for (const [mat, L] of by) { if (L.length < 2) continue; const P = [], N = [], U = []; for (const c of L) { const g = (c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone()).applyMatrix4(inv.clone().multiply(c.matrixWorld)), n = g.attributes.position.count; P.push(g.attributes.position.array); N.push(g.attributes.normal.array); U.push(g.attributes.uv ? g.attributes.uv.array : new Float32Array(n * 2)); gone.push(c); }
    const cat = (A, k) => { const a = new Float32Array(A.reduce((s, x) => s + x.length, 0)); let o = 0; for (const x of A) { a.set(x, o); o += x.length; } return new T.BufferAttribute(a, k); }, G = new T.BufferGeometry(); G.setAttribute('position', cat(P, 3)); G.setAttribute('normal', cat(N, 3)); G.setAttribute('uv', cat(U, 2)); root.add(new T.Mesh(G, mat)); }
  gone.forEach(c => c.removeFromParent()); return root;
}
// Grafismo impresso: w,h em cm; draw recebe o contexto já em escala de 100 px por cm
function print(w, h, draw, glow) {
  const t = canvasTex(Math.round(w * 100), Math.round(h * 100), g => draw(g, w * 100, h * 100));
  const o = { map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 };
  return new T.Mesh(new T.PlaneGeometry(w, h), glow ? new T.MeshBasicMaterial(o) : new T.MeshStandardMaterial({ ...o, roughness: .6 }));
}
const INKS = [];
const SKINS = [['Gelo', 0xeef2f1, 0xff9d1c, 0xa9c7be], ['Grafite', 0x35434b, 0xeef2f1, 0xff9d1c], ['Névoa', 0xa9c7be, 0x2b3a42, 0xeef2f1], ['Rosa', 0xe9aaa7, 0x2b3a42, 0xff9d1c], ['Casca', 0xd6962f, 0x2a3036, 0xefe8d8], ['Fio', 0xdb5a49, 0xf0ece0, 0x62cfd6], ['Eco', 0x9184c9, 0x74e6c4, 0xece6d6], ['Noite', 0x20262c, 0xdb5a49, 0x4a5661]];
const CORES = [0xeef2f1, 0xb9c2c4, 0x5a666d, 0x20262c, 0xdb5a49, 0xff9d1c, 0xf2cf5b, 0x4f8f62, 0x62cfd6, 0x3f6fb0, 0x9184c9, 0xe9aaa7];
const pintaArma = (c, m = M) => { m.pri.color.set(c[0]); m.acc.color.set(c[1]); m.pop.color.set(c[2]); if (m === M) { const k = new T.Color(c[0]), dark = k.r * .3 + k.g * .6 + k.b * .1 < .16; INKS.forEach(q => q.color.set(dark ? 0xeef2f1 : 0x2b3a42)); } };
const ammoCv = document.createElement('canvas'); ammoCv.width = 192; ammoCv.height = 128; const ammoTex = new T.CanvasTexture(ammoCv); ammoTex.colorSpace = T.SRGBColorSpace;

const MAG0 = V3(0, -7.55, 4.05), MAG_TILT = -.252, SIGHT = 3.75;
function buildGun() {
  const G = new T.Group(), P = { root: G }, S = P.slide = new T.Group(); G.add(S);
  /* ferrolho: duas placas claras com janelas vazadas; o cano colorido aparece por dentro */
  const furo = (u, v, q) => Array.from({ length: 20 }, (_, i) => [u + Math.cos(i / 20 * 6.283) * q, v + Math.sin(i / 20 * 6.283) * q]), wins = [furo(6.6, .35, .78), furo(8.7, .35, .68), furo(10.6, .35, .55)];
  S.add(mesh(side([[-6.2, -1.1], [12.1, -1.1], [13, -.3], [12.2, 1.45], [11.6, 1.85], [-5.3, 1.85], [-6.2, 1.1]], .42, .1, wins), M.pri, -1.32));
  S.add(mesh(side([[-6.2, -1.1], [12.1, -1.1], [13, -.3], [12.2, 1.45], [11.6, 1.85], [5.3, 1.85], [4.9, .15], [.7, .15], [.2, 1.85], [-5.3, 1.85], [-6.2, 1.1]], .42, .1, wins), M.pri, 1.32));
  S.add(bx(2.3, 2.9, 5.6, M.dark, 0, .35, 3.1), bx(2.3, .5, 5.4, M.dark, 0, -.86, -2.7), bx(.8, .5, 5.2, M.dark, -.75, 1.55, -2.7));
  S.add(mesh(cross([[-1.15, 1.3], [1.15, 1.3], [1.15, 1.95], [.75, 2.25], [-.75, 2.25], [-1.15, 1.95]], -12, -5.3, .1), M.dark), mesh(cross([[-1.15, 1.3], [1.15, 1.3], [1.15, 1.95], [.75, 2.25], [-.75, 2.25], [-1.15, 1.95]], -.2, 5.2, .1), M.dark));
  S.add(mesh(cross([[-1.3, -1.05], [1.3, -1.05], [1.3, 1.2], [.85, 1.8], [-.85, 1.8], [-1.3, 1.2]], -13.1, -12.2, .12), M.dark));
  for (const s of [-1, 1]) {
    S.add(mesh(side([[-5.9, -.9], [-2.2, -.9], [-1.9, -.5], [-1.9, 1.2], [-2.2, 1.6], [-5.2, 1.6], [-5.9, 1]], .14, .04), M.acc, s * 1.54));   // bloco de cor na pega traseira
    
  }
  /* mira holográfica e contador de munição na traseira */
  const W2 = 1.95, y0 = 2.2, y1 = 5.35; S.add(bx(2.7, .5, 3.4, M.dark, 0, 2.3, 3));
  S.add(mesh(cross([[-W2, y0], [W2, y0], [W2 + .15, 4.5], [W2 - .7, y1], [-W2 + .7, y1], [-W2 - .15, 4.5]], 2.2, 3.4, .12, [[[-1.72, 2.55], [1.72, 2.55], [1.86, 4.45], [1.18, 5.1], [-1.18, 5.1], [-1.86, 4.45]]]), M.dark));
  S.add(bx(.5, 1.1, 1.5, M.acc, -2.1, 3.1, 2.8), cyl(.42, .5, M.pop, 2.2, 3, 2.8, 16)); S.children.at(-1).rotation.set(0, 0, Math.PI / 2);
  const glass = mesh(new T.PlaneGeometry(3.4, 2.4), new T.MeshStandardMaterial({ color: 0xdfeeee, transparent: true, opacity: .1, roughness: .05, metalness: .9, side: T.DoubleSide, depthWrite: false }), 0, 3.78, 2.6); S.add(glass);
  P.dot = mesh(new T.PlaneGeometry(.62, .62), new T.MeshBasicMaterial({ map: canvasTex(128, 128, g => { g.fillStyle = '#fff6e2'; g.beginPath(); g.arc(64, 64, 30, 0, 7); g.fill(); g.fillStyle = '#e0002f'; g.beginPath(); g.arc(64, 64, 21, 0, 7); g.fill(); }), transparent: true, depthWrite: false, toneMapped: false }), 0, SIGHT, 2.55); S.add(P.dot);
  const scr = mesh(new T.PlaneGeometry(1.95, 1.3), new T.MeshBasicMaterial({ map: ammoTex, toneMapped: false }), 0, .55, 6.12); S.add(bx(2.25, 1.6, .3, M.dark, 0, .55, 5.93), scr);
  /* grafismos do ferrolho */
  const dl = print(4.4, 1, (g, w) => { g.fillStyle = '#ffffff'; g.font = `500 84px ${FONT}`; g.fillText('sussurro', 4, 74, w - 8); }); dl.position.set(-1.545, .35, -2.6); dl.rotation.y = -Math.PI / 2; S.add(dl); INKS.push(dl.material);
  const dr = print(4, 1.1, (g, w, h) => { g.fillStyle = '#ffffff'; g.font = `400 104px ${BRUSH}`; g.fillText('Sussurro', 4, 84, w - 8); }); dr.scale.setScalar(.8); dr.position.set(1.545, -.5, -2.7); dr.rotation.y = Math.PI / 2; S.add(dr); INKS.push(dr.material);
  /* cano */
  G.add(cyl(.82, 13, M.acc, 0, 0, -6.6), bx(1.6, 1.5, 4.3, M.steel, .1, .5, -2.8), bx(.5, .06, 3, M.dark, .5, 1.27, -2.8));
  const th = new T.Group(); for (let i = 0; i < 5; i++) th.add(mesh(new T.TorusGeometry(.8, .07, 6, 24), M.steel, 0, 0, -13.05 - i * .2)); th.add(cyl(.76, .9, M.steel, 0, 0, -13.45), cyl(.45, .05, M.hole, 0, 0, -13.92)); G.add(th);
  /* armação */
  G.add(mesh(side([[-6.3, -1.05], [12.2, -1.05], [12.7, -1.7], [11.9, -2.95], [5.2, -2.95], [4.7, -3.15], [-.6, -3.15], [-6.1, -3.8], [-8.1, -2.4], [-7.7, -1.6]], 2.7, .24), M.sec));
  G.add(mesh(side([[6.3, -2.8], [6.1, -5.3], [5.2, -6.15], [.2, -6.2], [-1.4, -5.5], [-1.6, -2.8]], 1.4, .2, [[[5.2, -3], [5.1, -4.95], [4.6, -5.45], [.2, -5.5], [-.3, -5], [-.3, -3]]]), M.sec));
  G.add(mesh(side([[6.35, -3.3], [6.2, -5.35], [5.3, -6.25], [4.1, -6.25], [4.3, -5.9], [5.1, -5.8], [5.75, -5.1], [5.85, -3.3]], 1.5, .08), M.acc));
  G.add(mesh(side([[-.6, -2.9], [-1, -5.4], [-1.9, -8.2], [-3, -12], [-8.3, -12.1], [-7.5, -8.4], [-6.75, -5.6], [-6.2, -3.2]], 2.85, .55), M.sec));
  G.add(mesh(side([[-1.7, -4.7], [-2.6, -8.4], [-3.5, -11.3], [-7.5, -11.4], [-6.9, -8.4], [-6.1, -4.7]], 3.2, .4), M.resin));
  G.add(mesh(side([[-2.4, -11.4], [-2.6, -12.7], [-9, -12.8], [-8.6, -11.3]], 3.5, .3), M.acc));                         // funil do carregador
  for (const s of [-1, 1]) { const pin = cyl(.32, .16, M.brass, s * 1.4, -1.98, -1.2, 18); pin.rotation.set(0, 0, Math.PI / 2); G.add(pin); }
  G.add(bx(.34, .5, 2.6, M.steel, -1.52, -1.75, -.2)); P.safety = bx(.34, .5, 1.5, M.acc, -1.55, -1.75, 4.4); G.add(P.safety);
  const mr = cyl(.5, .4, M.acc, -1.4, -4.1, 1.5, 6); mr.rotation.set(0, 0, Math.PI / 2); G.add(mr);
  /* módulo de luz sob o cano */
  G.add(mesh(side([[6.9, -2.9], [12.2, -2.9], [12.6, -3.5], [12.1, -5], [7.6, -5], [6.9, -4.2]], 2.3, .25), M.pop), cyl(.78, .5, M.dark, 0, -3.95, -12.45, 24), cyl(.55, .52, new T.MeshBasicMaterial({ color: 0xffe2a8 }), 0, -3.95, -12.5, 24));
  const tr = P.trigger = new T.Group(); tr.position.set(0, -2.9, -2.6); tr.add(mesh(side([[-.4, .2], [.45, .2], [.2, -1], [.42, -2.15], [-.05, -2.3], [-.5, -1.1]], .8, .12), M.acc)); G.add(tr);
  P.hammer = new T.Group(); G.add(P.hammer);
  const mg = P.mag = new T.Group(); mg.position.copy(MAG0); mg.rotation.x = MAG_TILT; G.add(mg); buildMag(mg);
  /* silenciador: uma garganta. anéis de cartilagem, lábios e dentes */
  const sp = P.supp = new T.Group(); G.add(sp); sp.position.z = -12.5;
  const tubo = mesh(new T.LatheGeometry([[.8, .6], [1.5, .6], [1.62, .8], [1.62, 15.6], [1.5, 16.4], [1.2, 16.9], [.8, 17]].map(p => new T.Vector2(p[0], p[1])), 48), M.pri); tubo.rotation.x = -Math.PI / 2; sp.add(tubo);
  sp.add(cyl(1.68, .5, M.acc, 0, 0, -1.6, 48), cyl(1.64, .12, M.dark, 0, 0, -13.4, 48), cyl(1.64, .12, M.dark, 0, 0, -14, 48), mesh(new T.TorusGeometry(.86, .2, 12, 36), M.flesh, 0, 0, -16.95), mesh(new T.TorusGeometry(.66, .08, 8, 30), M.heat, 0, 0, -17), mesh(new T.CircleGeometry(.68, 24).rotateY(Math.PI), M.hole, 0, 0, -17.03));
  /* chaveiro de banana, com pêndulo */
  const ch = P.charm = new T.Group(); ch.position.set(-.9, -4.95, -8.4); G.add(ch); ch.add(mesh(new T.TorusGeometry(.26, .06, 6, 16), M.steel, 0, -.2, 0)); for (let i = 0; i < 4; i++) { const l = mesh(new T.TorusGeometry(.17, .045, 6, 12), M.steel, 0, -.6 - i * .28, 0); l.rotation.y = i % 2 * 1.57; ch.add(l); } P.pend = CHAVEIROS.slice(1).map(k => { const g = new T.Group(); g.position.y = -1.75; k[1](g); fuse(g); g.visible = false; return g; }); fuse(ch); ch.add(...P.pend);
  P.muzzle = new T.Object3D(); G.add(P.muzzle);
  fuse(S, [P.dot]); fuse(sp); fuse(mg); fuse(G, [S, sp, ch, mg, tr]);
  return P;
}
function banana(L, r, m) { // corpo curvo e afinado, com cabinho
  const g = new T.Group(), n = 18, R = L * .95, pts = [], ring = 10, pos = [], ix = [];
  for (let i = 0; i <= n; i++) { const t = i / n, a = (t - .5) * 1.7, k = r * Math.pow(Math.sin(Math.PI * clamp(t * .92 + .04, 0, 1)), .42), c = V3(R - Math.cos(a) * R, Math.sin(a) * R, 0), nx = -Math.cos(a), ny = Math.sin(a); for (let j = 0; j < ring; j++) { const b = j / ring * 6.283, u = Math.cos(b) * k, v = Math.sin(b) * k; pos.push(c.x + nx * u, c.y + ny * u, v); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < ring; j++) { const a = i * ring + j, b = i * ring + (j + 1) % ring, c = a + ring, d = b + ring; ix.push(a, b, c, b, d, c); }
  const G2 = new T.BufferGeometry(); G2.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G2.setIndex(ix); G2.computeVertexNormals(); const mm = m.name === 'nua' ? m : m; mm.side = T.DoubleSide; g.add(new T.Mesh(G2, mm));
  if (m.name !== 'nua') for (const s of [-1, 1]) { const e = mesh(new T.CylinderGeometry(r * .28, r * .36, s > 0 ? L * .2 : L * .05, 8), M.stem, R - Math.cos(.86) * R, s * (Math.sin(.86) * R + (s > 0 ? L * .06 : 0)), 0); e.rotation.z = -s * .8; g.add(e); }
  return g;
}
function buildMag(g) {
  for (let i = 0; i < 9; i++) { const b = cyl(.5, 2.1, M.brass, 0, 5.1 - i * 1.08, .15 + (i % 2) * .1, 14); g.add(b); const t = mesh(new T.SphereGeometry(.5, 12, 8), M.bronze, 0, 5.1 - i * 1.08, -.95 + (i % 2) * .1); t.scale.z = 1.5; g.add(t); }
  g.add(mesh(side([[-1.75, -5.2], [1.75, -5.2], [1.75, 5.1], [.9, 5.5], [-1.75, 5.2]], 2.1, .12), M.clear));
  g.add(mesh(side([[-2.6, -6.3], [2.5, -6.5], [2.6, -5.2], [2.1, -4.8], [-2.3, -4.8], [-2.6, -5.1]], 3.05, .25), M.acc), bx(3.1, .3, 2, M.dark, 0, -5.7, 0));
}

/* ============ 3b. BANANA SPLIT E ZUMBIDO ============ */
function buildCan() {
  const g = new T.Group(), lab = canvasTex(1024, 768, (c, w, h) => {
    c.fillStyle = C.osso; c.fillRect(0, 0, w, h); c.fillStyle = C.gema; c.fillRect(0, 560, w, 208); for (let k = 0; k < 2; k++) { const x = k * 512 + 256; c.textAlign = 'center'; c.fillStyle = C.petro; c.font = `600 104px ${FONT}`; c.fillText('zumbido', x, 300, 440); c.font = `400 36px ${FONT}`; c.fillText('maracujá', x, 360); c.beginPath(); c.arc(x, 160, 20, 0, 7); c.fill(); c.fillStyle = C.osso; c.font = `400 34px ${FONT}`; c.fillText('energia sem barulho', x, 680); c.textAlign = 'left'; }
  });
  const R = 2.65, body = mesh(new T.CylinderGeometry(R, R, 11.6, 40, 1, true), new T.MeshStandardMaterial({ map: lab, metalness: .55, roughness: .28 }));
  g.add(body, mesh(new T.LatheGeometry([[0, 6.75], [2, 6.75], [2.08, 7], [2.2, 7], [2.25, 6.75], [2.65, 5.8]].map(p => new T.Vector2(...p)).reverse(), 40), M.can), mesh(new T.LatheGeometry([[2.65, -5.8], [2.2, -6.6], [2, -6.6], [1.7, -6.2], [0, -6]].map(p => new T.Vector2(...p)).reverse(), 40), M.can));
  g.tab = new T.Group(); g.tab.position.set(0, 6.85, 0); const t = mesh(new T.TorusGeometry(.5, .11, 8, 20).rotateX(Math.PI / 2), M.acc, 0, .04, .55); t.scale.z = 1.35; g.tab.add(t); g.add(g.tab); g.open = mesh(new T.CircleGeometry(.75, 20).rotateX(-Math.PI / 2), M.hole, 0, 6.77, -.95); g.open.visible = false; g.add(g.open);
  const dg = new T.SphereGeometry(.09, 6, 5), dm = new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .55, roughness: .02, metalness: .2 }), I = new T.InstancedMesh(dg, dm, 90), m = new T.Matrix4(); for (let i = 0; i < 90; i++) { const a = i * 2.399, s = .5 + (i * 37 % 10) / 8; m.makeScale(s, s * 1.3, s).setPosition(Math.cos(a) * (R + .01), -5.4 + (i * 61 % 100) / 100 * 11, Math.sin(a) * (R + .01)); I.setMatrixAt(i, m); } g.add(I);
  return g;
}
function buildSplit() {
  const g = new T.Group(), glass = new T.MeshPhysicalMaterial({ color: 0xd6ecff, transparent: true, opacity: .34, roughness: .04, clearcoat: 1, side: T.DoubleSide, depthWrite: false });
  const base = mesh(new T.LatheGeometry([[0, -6.4], [3, -6.4], [2.9, -5.9], [1, -5], [.75, -2], [1.2, 0]].map(p => new T.Vector2(...p)), 32), glass), bowl = mesh(new T.LatheGeometry([[0, 0], [3, .25], [4.6, 1.5], [5.3, 3], [5.5, 3.1], [5.4, 3.3]].map(p => new T.Vector2(...p)), 40), glass); bowl.scale.x = 1.65; g.add(base, bowl);
  const food = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .42, clearcoat: .5, clearcoatRoughness: .25 }), S = (ps, r = .3) => mesh(organic(ps, r), food);
  for (const s of [-1, 1]) { const b = banana(13.5, 1.35, new T.MeshStandardMaterial({ name: 'nua', color: 0xffe695, roughness: .45 })); b.scale.set(.42, 1, 1); b.rotation.set(0, 0, Math.PI / 2); b.position.set(0, 1.6, s * 2.9); g.add(b); }
  const ball = (x, c, sauce) => { const p = [cap([x, 3.7, 0], [x, 3.9, 0], 2.55, 2.55, c, .5, .1), cap([x - 1.2, 2.1, 0], [x + 1.2, 2.1, 0], 2.2, 2.2, c, .9, .12), cap([x, 5.4, 0], [x, 5.5, 0], 1.5, 1.4, sauce, .5)]; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + x, l = 2.9 - (i * 3 % 4) * .55; p.push(cap([x + Math.cos(a) * 1.7, 5.5, Math.sin(a) * 1.7], [x + Math.cos(a) * 2.72, l + 1.1, Math.sin(a) * 2.72], .68, .56, sauce, .45)); } return S(p); };
  g.balls = [ball(-4.5, 0xff8fb3, 0xc2123a), ball(0, 0xfff1cf, 0x4a2110), ball(4.5, 0x6b3a20, 0xf0a030)]; g.add(...g.balls);
  const top = g.top = new T.Group(); g.add(top); const cr = []; for (const [x, z] of [[0, 0], [-4.5, .1], [4.5, -.1]]) { const k = x ? .7 : 1; for (let i = 0; i < 16 * k; i++) { const a = i * .9, r = (1.5 - i * .085) * k; cr.push(cap([x + Math.cos(a) * r, 6.2 + i * .13, z + Math.sin(a) * r], [x + Math.cos(a + .9) * r, 6.33 + i * .13, z + Math.sin(a + .9) * r], .55 * k, .5 * k, 0xfffaf2, .2)); } }
  top.add(S(cr, .26), mesh(new T.SphereGeometry(.95, 20, 16), new T.MeshPhysicalMaterial({ color: 0xd3001f, roughness: .12, clearcoat: 1 }), 0, 9.1, 0)); const st = mesh(new T.TorusGeometry(1.6, .07, 6, 14, 1.3), M.stem, -1.5, 9.8, 0); top.add(st);
  const cs = [0x8fb8d8, 0xffb400, 0xe2557d, 0xffffff].map(color => new T.MeshStandardMaterial({ color, roughness: .4 })); for (let i = 0; i < 44; i++) { const a = i * 2.4, x = [-4.5, 0, 4.5][i % 3], q = .5 + (i * 29 % 10) / 7, o = mesh(new T.CapsuleGeometry(.09, .42, 3, 6), cs[i % 4], x + Math.cos(a) * q * 1.35, 6.35 - q * q * .42 + (i % 3 === 1 ? .3 : .1), Math.sin(a) * q * 1.35); o.rotation.set(a, a * 2, a * 3); top.add(o); }
  const wf = mesh(new T.CylinderGeometry(.42, .42, 8, 14), new T.MeshStandardMaterial({ map: canvasTex(64, 128, (c, w, h) => { c.fillStyle = '#d99a4e'; c.fillRect(0, 0, w, h); c.strokeStyle = '#8a4b1c'; c.lineWidth = 7; for (let i = -4; i < 12; i++) { c.beginPath(); c.moveTo(0, i * 18); c.lineTo(w, i * 18 + 40); c.stroke(); } }), roughness: .8 }), 2.6, 8, -1.6); wf.rotation.set(-.3, 0, -.5); top.add(wf); fuse(top);
  return g;
}

/* ============ 4. MÃOS, LUVAS E ANTEBRAÇOS ============ */
const K = { glove: 0xc9cfd0, palm: 0x8e999c, armor: 0xc9cfd0, seam: 0x6f7b7f, sleeve: 0xc9cfd0, cuff: 0x5d696e, wine: 0xffffff, suit: 0x33414a, rub: 0x222c32, shell: 0xeef2f1, lime: 0xff9d1c, cob: 0xa9c7be, coral: 0xe79a97 };
const luvas = []; // materiais tingidos conforme o personagem
const finger = (p, r) => { // três falanges, ponta em couro e placa na articulação
  const o = [cap(p[0], p[1], r * 1.08, r, K.glove, .3), cap(p[1], p[2], r, r * .94, K.glove, .3), cap(p[2], p[3], r * .94, r * .82, K.palm, .3)];
  const c = [0, 1, 2].map(i => lerp(p[0][i], p[1][i], .5)); o.push(cap(p[1].map((v, i) => lerp(v, p[0][i], .12)), p[1].map((v, i) => lerp(v, p[2][i], .12)), r * 1.06, r * 1.06, K.seam, .25));
  return o;
};
const palmOf = (mcps, wrist, col) => mcps.map(m => cap(m, wrist, 1.25, 2, col, 1));
const knuckles = (mcps, d) => mcps.map(m => cap(m.map((v, i) => v + d[i]), m.map((v, i) => v + d[i] * 1.0 + (i === 2 ? 1.1 : 0)), .7, .6, K.palm, .8));
function forearm(w, e, stripe) {
  const L = Math.hypot(...w.map((v, i) => e[i] - v)), at = d => w.map((v, i) => v + (e[i] - v) * d / L);
  return [cap(w, at(3.2), 2.35, 2.6, K.glove, .6), cap(at(2.2), at(3), 2.85, 2.85, K.seam, .15), cap(at(4), at(5.6), 3.1, 3.2, K.cuff, .2),
    cap(at(5.2), at(L), 3, 4.1, K.sleeve, .3, .08), cap(at(9.5).map((v, i) => v + (i === 1 ? .9 : 0)), at(L - 9).map((v, i) => v + (i === 1 ? .9 : 0)), 3.2, 3.85, K.armor, .06), cap(at(12), at(13), 3.8, 3.85, stripe ? K.wine : K.coral, .06), cap(at(14.2), at(14.7), 3.85, 3.9, K.cuff, .05)];
}
function buildHands() {
  const fab = fabric(26, .12, .62, .5), sl = fabric(14, .06, .55, .5), H = {}; luvas.push(fab, sl);
  const put = (ps, m, r = .27) => { const o = new T.Mesh(organic(ps, r), m); return o; };
  /* direita: empunhadura; indicador separado para o gatilho */
  const RM = [[2.9, -5.7, 5.2], [3, -7.5, 5.8], [2.8, -9.2, 6.3]], RW = [1.5, -7, 14];
  const right = [...palmOf([[2.8, -4.1, 5.4], ...RM], RW, K.glove), cap([2.4, -4.6, 6.6], [-.3, -4.3, 8.5], 1.3, 1.25, K.palm, .9), cap([-.3, -4.3, 8.5], [-2.1, -3.5, 5.6], 1.3, 1.05, K.palm, .6), cap([-2.1, -3.5, 5.6], [-2.5, -2.9, 2.6], 1, .92, K.glove, .3), cap([-2.5, -2.9, 2.6], [-2.35, -2.8, .3], .92, .78, K.palm, .3), cap([-.3, -5, 9], RW, 1.6, 2, K.palm, 1),
    ...finger([RM[0], [2.8, -6.8, .9], [.4, -7.15, .2], [-1.9, -7.1, 1.9]], .93), ...finger([RM[1], [2.8, -8.7, 1.5], [.4, -8.95, .8], [-1.9, -8.8, 2.5]], .92), ...finger([RM[2], [2.6, -10.4, 2.2], [.4, -10.65, 1.5], [-1.6, -10.4, 3]], .82),
    ...knuckles([[2.8, -4.1, 5.4], ...RM], [.4, 0, -.2])];
  H.right = new T.Group(); H.rightHand = put(right, fab); H.right.add(H.rightHand);
  H.index = new T.Group(); H.index.position.set(2.7, -3.7, .8);
  H.index.add(put([cap([.1, -.3, 4.4], [0, 0, 0], 1, .88, K.glove, .3), cap([0, 0, 0], [-.7, -.6, -3], .86, .8, K.glove, .3), cap([-.7, -.6, -3], [-2.6, -.75, -4.15], .78, .68, K.palm, .3), cap([.1, 0, .3], [-.05, -.05, -.3], .97, .97, K.seam, .1)], fab, .24)); H.right.add(H.index);
  H.rightArm = put(forearm(RW, [11, -17, 42]), sl, .42); H.right.add(H.rightArm);
  /* esquerda A: apoio sobre a direita */
  const LM = [[-3.9, -6.2, 2.2], [-4.2, -7.9, 3], [-4.1, -9.6, 3.9], [-3.8, -10.8, 4.8]], LW = [-4.8, -8.8, 12.5];
  const wrapF = (m, y, z, x, r) => finger([m, [-2.9, y, z], [.8, y - .3, z - .55], [3.7, y - .2, z + 1.3]], r);
  const gripL = [...palmOf(LM, LW, K.glove), cap([-3.4, -8.4, 5], [-3.6, -8.6, 10], 1.9, 2, K.palm, 1), cap([-4.2, -7, 9], [-3.9, -5, 4.6], 1.6, 1.2, K.palm, .8), cap([-3.9, -5, 4.6], [-3, -4.35, .4], 1.12, .96, K.glove, .3), cap([-3, -4.35, .4], [-2.2, -3.7, -2.7], .95, .78, K.palm, .3),
    ...wrapF(LM[0], -7.3, -1.1, 0, .92), ...wrapF(LM[1], -9.1, -.5, 0, .93), ...wrapF(LM[2], -10.8, .2, 0, .9), ...wrapF(LM[3], -11.7, .9, 0, .8), ...knuckles(LM, [-.4, 0, -.4])];
  H.left = new T.Group(); H.gripL = new T.Group(); H.left.add(H.gripL); H.gripHand = put(gripL, fab); H.gripL.add(H.gripHand);
  const LE = [-17, -22, 38]; H.gripArm = put(forearm(LW, LE, true), sl, .42); H.gripL.add(H.gripArm);
  /* esquerda B: segura carregador / silenciador (origem no centro do objeto) */
  const HM = [[-2.9, -2.4, -.6], [-3.1, -4.1, -.2], [-3, -5.8, .3], [-2.7, -7.3, .8]], HW = [-4.8, -10.5, 7.5];
  const holdF = (m, r) => finger([m, [-2.3, m[1] + .3, -3], [.5, m[1] + .3, -3.4], [2.2, m[1] + .2, -1.2]], r);
  const hold = [...palmOf(HM, HW, K.glove), cap([-2.9, -5, 1.5], [-3.6, -8, 5], 1.7, 1.9, K.palm, 1), cap([-3.4, -7, 4.6], [-2.2, -4, 3.5], 1.5, 1.15, K.palm, .8), cap([-2.2, -4, 3.5], [.2, -2.5, 3], 1.05, .92, K.glove, .3), cap([.2, -2.5, 3], [1.9, -1.4, 2.2], .9, .75, K.palm, .3), ...holdF(HM[0], .92), ...holdF(HM[1], .93), ...holdF(HM[2], .9), ...holdF(HM[3], .8), ...knuckles(HM, [-.4, 0, -.4])];
  H.hold = new T.Group(); H.holdHand = put(hold, fab); H.hold.add(H.holdHand, put(forearm(HW, [-15, -31, 28], true), sl, .42)); H.hold.visible = false;
  /* relógio no pulso esquerdo */
  const w = buildWatch(), d = V3(LE[0] - LW[0], LE[1] - LW[1], LE[2] - LW[2]).normalize();
  w.position.set(...LW).addScaledVector(d, 7.2); const up = V3(-.35, 1, .1).addScaledVector(d, -V3(-.35, 1, .1).dot(d)).normalize();
  w.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V3().crossVectors(up, d), up, d)); H.gripL.add(w); H.watch = w;
  return H;
}
const CUPW = [-6.2, -9.5, 7.5];
const SPW = [2.6, -15, -2.4]; // pulso da mão da colher
function buildSpoon() { // pinça de três dedos: polegar ao lado, indicador por cima, médio por baixo; concha em +Y, aberta para +Z
  const g = new T.Group(), D = [[[1.35, -7.2, .3], [1.75, -3.5, 1.95], [1.05, -1.3, 1.75], [.15, .6, 1]], [[2.75, -7.4, -1.2], [3.1, -3.6, -1.55], [1.5, -1.55, -1.75], [.1, -.15, -1.02]], [[3.75, -8.2, -2.6], [4, -4.9, -3.5], [2.1, -3.2, -3.75], [.45, -3.55, -2.55]], [[4.45, -9.2, -3.9], [4.6, -6.6, -4.9], [2.95, -5.4, -5.1], [1.5, -5.7, -4.1]]], MC = D.map(d => d[0]);
  const ps = [...MC.map(m => cap(m, [SPW[0], SPW[1] + 1.5, SPW[2]], 1.12, 1.75, K.glove, 1.1)), cap([.6, -11.2, -2.3], [1.6, -13.4, -2.4], 1.35, 1.7, K.palm, 1), cap([.6, -11.2, -2.3], [-1.45, -6.7, -1], 1.4, 1.08, K.palm, .7), cap([-1.45, -6.7, -1], [-1.95, -3.2, 0], 1.05, .95, K.glove, .35), cap([-1.95, -3.2, 0], [-1, -.7, .25], .95, .82, K.palm, .3), cap([.4, -9, -2.6], [2.6, -9.6, -3.2], 1.5, 1.5, K.palm, 1.2), ...D.flatMap((d, k) => finger(d, [.9, .92, .88, .76][k]))];
  g.add(new T.Mesh(organic(ps, .26), luvas[0]), new T.Mesh(organic(forearm(SPW, [SPW[0] + 3, SPW[1] - 29, SPW[2] - 6]), .42), luvas[1]));
  const aco = new T.MeshStandardMaterial({ color: 0xdfe6e8, metalness: 1, roughness: .16, side: T.DoubleSide }); g.add(new T.Mesh(organic([cap([0, -8.5, .35], [0, -2, 0], .42, .26, 0xffffff, .2), cap([0, -2, 0], [0, 6.2, .1], .26, .22, 0xffffff, .2)], .1), aco));
  const co = mesh(new T.SphereGeometry(1, 30, 14, 0, 6.2832, Math.PI / 2, Math.PI / 2).rotateX(Math.PI / 2), aco, 0, 8.5, .35); co.scale.set(1.7, 2.5, .95); g.add(co);
  g.bite = new T.Group(); g.bite.position.set(0, 8.5, .5); const bo = mesh(new T.SphereGeometry(1.25, 22, 16), new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: .5, clearcoat: .4 })); bo.scale.set(1, 1.3, .7); g.ch = mesh(new T.SphereGeometry(.62, 16, 12), new T.MeshPhysicalMaterial({ color: 0xd3001f, roughness: .15, clearcoat: 1 }), 0, .2, 1); g.bite.add(bo, g.ch); g.bite.visible = false; g.add(g.bite); return g;
}
const _x = V3(), _y = V3(), _z = V3(), _m4 = new T.Matrix4();
function poseSpoon(q, yaw, pit) { // cabo em -Y local; concha mantida para cima no mundo
  _y.set(-Math.sin(yaw) * Math.cos(pit), Math.sin(pit), -Math.cos(yaw) * Math.cos(pit)); _z.set(0, 1, 0).addScaledVector(_y, -_y.y).normalize(); _x.crossVectors(_y, _z); return q.setFromRotationMatrix(_m4.makeBasis(_x, _y, _z));
}
function buildCup() { // mão esquerda aberta em volta de um cilindro de 2,65 cm
  const D = 3.6, at = (deg, y, d = D) => [Math.cos(deg * Math.PI / 180) * d, y, Math.sin(deg * Math.PI / 180) * d], ys = [1.3, -.6, -2.5, -4.1], MC = ys.map((y, i) => at(188 - i * 3, y, 4));
  const ps = [...palmOf(MC, CUPW, K.glove), cap([-4.4, -3, 1.4], [-5.2, -7, 4.6], 1.9, 2, K.palm, 1), cap([-5, -6, 4.6], at(135, -2.4, 4.2), 1.6, 1.2, K.palm, .8), cap(at(135, -2.4, 4.2), at(100, -.6), 1.08, .96, K.glove, .3), cap(at(100, -.6), at(62, .7), .95, .8, K.seam, .3), ...ys.flatMap((y, i) => finger([MC[i], at(238, y + .1, 3.8), at(287, y + .1), at(332, y)], [.94, .95, .92, .82][i])), ...knuckles(MC, [-.4, 0, -.4])];
  const g = new T.Group(), hand = new T.Mesh(organic(ps, .28), luvas[0]); g.add(hand, new T.Mesh(organic(forearm(CUPW, [-17, -31, 27], true), .42), luvas[1]));
  const TF = [[[-3.5, 2.55, .8], [-2.15, 2.95, -2.2], [.6, 3.05, -1.95], [2, 2.9, -.15]], [[-3.75, .9, .6], [-2.35, 1.25, -2.6], [.55, 1.35, -1.95], [1.75, 1.2, -.05]], [[-3.7, -.8, .85], [-2.55, -.35, -2.45], [.35, -.25, -2.1], [1.75, -.2, -.35]], [[-3.45, -2.75, 1.35], [-2.7, -2.95, -1.55], [-.5, -3.2, -1.6], [1.1, -3.15, -.5]]], TM = TF.map(q => q[0]); // três dedos na haste, o mínimo por baixo do pé
  g.add(hand.mesh2 = new T.Mesh(organic([...palmOf(TM, CUPW, K.glove), cap([-4.1, -3, 1.9], [-5.2, -7, 4.9], 1.7, 1.95, K.palm, 1), cap([-5, -6, 4.8], [-3.2, -.9, 3.5], 1.55, 1.15, K.palm, .8), cap([-3.2, -.9, 3.5], [-1.35, 1.75, 2.25], 1.05, .92, K.glove, .3), cap([-1.35, 1.75, 2.25], [.95, 2.3, 1.5], .9, .78, K.palm, .3), ...TF.flatMap((q, i) => finger(q, [.9, .92, .88, .77][i])), ...knuckles(TM, [-.4, 0, -.35])], .26), luvas[0])); const maoT = hand.mesh2; maoT.visible = false;
  const can = buildCan(), split = buildSplit(); split.position.y = 4.2; g.add(can, split); return { g, hand, maoT, can, split };
}
const watchCv = document.createElement('canvas'); watchCv.width = watchCv.height = 128; const watchTex = new T.CanvasTexture(watchCv); watchTex.colorSpace = T.SRGBColorSpace;
function buildWatch() {
  const g = new T.Group(), b = mesh(new T.TorusGeometry(3.55, .55, 10, 40), M.dark); b.scale.z = 1.9; g.add(b);
  g.add(mesh(new T.CylinderGeometry(1.75, 1.95, .9, 32), M.dark, 0, 4, 0), mesh(new T.TorusGeometry(1.62, .16, 10, 36).rotateX(Math.PI / 2), M.bronze, 0, 4.45, 0));
  g.add(mesh(new T.CircleGeometry(1.5, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: watchTex }), 0, 4.47, 0)); return g;
}

/* ============ 5. NÉVOA, A PROTAGONISTA (casca sintética articulada, visor de LED, fitas) ============ */
const HEROIS = [
  { id: 'nevoa', nome: 'Névoa', papel: 'Furtiva', trio: 'calma, precisa, distante', hist: 'Ninguém a viu entrar. O prédio só percebeu quando começou a faltar barulho.', hp: 100, vel: 1, hab: 'Véu', dur: 5, rec: 14, txt: 'Quase invisível por 5 segundos', alt: 1, ll: 1, lw: 1, th: 1, sx: 16.5, al: 1, base: 1, resp: 1.7, inc: 0, luva: 0x4a5a63, c: { suit: 0x33414a, rub: 0x222c32, shell: 0xeef2f1, lime: 0xff9d1c, cob: 0xa9c7be, coral: 0xe79a97 } },
  { id: 'casca', nome: 'Casca', papel: 'Resistente', trio: 'teimoso, protetor, seco', hist: 'O prédio o engoliu e não conseguiu quebrá-lo. Voltou para tirar os outros de lá.', hp: 160, vel: .9, hab: 'Carapaça', dur: 5, rec: 16, txt: 'Fecha as placas e corta 80% do dano por 5 segundos', alt: 1.05, ll: .88, lw: 1.06, th: 1.06, sx: 23, al: 1.1, base: 2.4, resp: 1.25, inc: -.07, luva: 0x4a4644, c: { suit: 0x343840, rub: 0x1f242a, shell: 0xd6962f, lime: 0xefe8d8, cob: 0x7fb3b8, coral: 0xd8654f } },
  { id: 'fio', nome: 'Fio', papel: 'Veloz', trio: 'impaciente, exibido, elétrico', hist: 'Entregava recados pelos dutos antes de eles virarem garganta. Nunca parou o bastante para ser digerido.', hp: 80, vel: 1.12, pulo: true, hab: 'Arranque', dur: .2, rec: 3.5, txt: 'Avanço instantâneo; pulo duplo sempre', alt: 1, ll: 1.05, lw: .96, th: .97, sx: 15.6, al: 1, base: .8, resp: 3.2, inc: -.02, luva: 0x39404c, c: { suit: 0x2d323d, rub: 0x1b2028, shell: 0xdb5a49, lime: 0x62cfd6, cob: 0xf0ece0, coral: 0xffb53d } },
  { id: 'eco', nome: 'Eco', papel: 'Rastreador', trio: 'paciente, curioso, estranho', hist: 'Afinava as tubulações quando elas só faziam barulho. Foi quem notou que estavam respondendo.', hp: 100, vel: 1, hab: 'Pulso', dur: 6, rec: 13, txt: 'Mostra os vigias através das paredes', alt: 1.07, ll: 1.04, lw: .95, th: 1.03, sx: 15.4, al: 1.06, base: .5, resp: .9, inc: .02, luva: 0x5f568c, c: { suit: 0x243f49, rub: 0x15272f, shell: 0x9184c9, lime: 0x74e6c4, cob: 0xece6d6, coral: 0xe8a24a } }];
let faceKey = '';
function novoRosto() { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 160; const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; return { cv, tex, key: '' }; }
function drawFace(mood, t, id = 'nevoa', ab = 0, F = null) { // telas abstratas: luz, onda e colunas
  const k = (t * 15 | 0) + mood + id; if (k === F.key) return; F.key = k; const g = F.cv.getContext('2d'); g.globalAlpha = 1; g.fillStyle = '#0b1115'; g.fillRect(0, 0, 512, 160); const al = mood === 'alerta', c = al ? '#ff6a4a' : { nevoa: '#dff3ee', casca: '#ffd9a0', fio: '#62e2ea', eco: '#7ff0c8', raposa: '#ffb070', loki: '#8dffd0' }[id]; g.fillStyle = g.strokeStyle = c; g.lineCap = g.lineJoin = 'round';
  if (id === 'nevoa') { // dois olhinhos que piscam e mudam de humor
    const f = (t % 3.9) < .13 || ((t + .3) % 11.7) < .1, ol = Math.sin(t * .7) > .55 ? Math.sin(t * .7) * 16 - 8 : 0; g.shadowColor = c; g.shadowBlur = 14; g.globalAlpha = ab > 0 ? .35 + .15 * Math.sin(t * 9) : 1;
    for (const x0 of [192, 320]) { const x = x0 + ol; g.lineWidth = 16; g.beginPath(); if (f) { g.moveTo(x - 19, 88); g.lineTo(x + 19, 88); g.stroke(); } else if (mood === 'doce') { g.arc(x, 100, 23, Math.PI, 0); g.stroke(); } else if (mood === 'turbo') { const q = x0 < 256 ? 1 : -1; g.moveTo(x - 15 * q, 62); g.lineTo(x + 15 * q, 88); g.lineTo(x - 15 * q, 114); g.stroke(); } else { g.ellipse(x, 88, al ? 17 : 14, al ? 13 : 30, 0, 0, 7); g.fill(); } } g.shadowBlur = 0; g.globalAlpha = 1; }
  else if (id === 'casca') { if (ab > 0) { const w = 230 * Math.min(1, (5 - ab) * 4); g.fillRect(256 - w, 40, w * 2, 80); } else if (al) for (let i = 0; i < 3; i++) g.fillRect(76 + i * 130 + Math.sin(t * 14 + i) * 5, 60, 100, 40); else g.fillRect(76, 66, 360, mood === 'turbo' ? 40 : 28); }
  else if (id === 'fio') { // olhos em raio: inquietos, inclinados
    const f = (t % 2.3) < .1, o2 = Math.round(Math.sin(t * 1.9) * 1.4) * 13; g.shadowColor = c; g.shadowBlur = 12; g.lineWidth = 17; for (const q of [-1, 1]) { const x = 256 + q * 74 + o2, y = 86; g.beginPath(); if (f) { g.moveTo(x - 24, y); g.lineTo(x + 24, y); } else if (mood === 'doce') { g.moveTo(x - 24, y + 14); g.lineTo(x, y - 14); g.lineTo(x + 24, y + 14); } else if (ab > 0 || mood === 'turbo') { for (const k of [-16, 16]) { g.moveTo(x - 20 + k, y - 24); g.lineTo(x + 4 + k, y); g.lineTo(x - 20 + k, y + 24); } } else { const h = al ? 12 : 24; g.moveTo(x + q * 22, y - h); g.lineTo(x - q * 22, y - h * .1); g.lineTo(x + q * 14, y + h * .8); } g.stroke(); } g.shadowBlur = 0; }
  else if (CARAS[id]) CARAS[id](g, t, mood, ab, al);
  else { // equalizador: duas barras altas viram olhar
    const B = [22, 74, 30, 74, 22], f = (t % 5.3) < .16; g.shadowColor = c; g.shadowBlur = 10; for (let i = 0; i < 5; i++) { const h = ab > 0 ? 24 + 100 * Math.max(0, Math.sin(t * 9 - i * .9)) : al ? 34 + 80 * Math.abs(Math.sin(t * 7 + i * 1.7)) : f ? 14 : B[i] * (mood === 'turbo' ? 1.4 : 1) + 7 * Math.sin(t * 1.8 + i * 1.3); g.beginPath(); g.roundRect(118 + i * 62, 86 - h / 2, 28, h, 12); g.fill(); } g.shadowBlur = 0; }
  F.tex.needsUpdate = true;
}
function shellMat() { const m = fabric(6, .004, .34, .12); m.metalness = .06; return m; }
/* corpos próprios: cada um tem quadril, perna, tronco e braço diferentes */
const crista = (z, y, R, w, c) => [...Array(5)].map((_, i) => { const q = a => [0, y + Math.cos(a) * R, z + Math.sin(a) * R], a = -.62 + i * .3; return cap(q(a), q(a + .3), w, w, c, .1); }), par = f => [-1, 1].flatMap(q => f(q)), anelP = (y, r, h, c, z = 0) => cap([0, y, z], [0, y - h, z], r, r, c, .1);
const CORPO = {
  casca: { // tanque: placas grossas em dois tons, com juntas, grades e pistões à mostra
    quadril({ mk, cloth, shell, U, Q, H, L, O, hip }) {
      mk([cap([-7, 0, 0], [7, 0, 0], 12, 12, U, 2), cap([0, 3, 0], [0, 9, 0], 14, 15, U, 3)], cloth, 1.1, hip);
      mk([box([0, -6, -11.8], [6.2, 7.4, 2.4], 2, H, .1), box([0, -6, -14.2], [3, 4.4, .8], .7, Q, .05), ...par(q => [box([q * 17.2, -3, .4], [2.8, 9.6, 8], 2.4, H, .1), box([q * 20.2, -3, .4], [.8, 6.4, 4.6], .7, Q, .05), box([q * 20.8, -9.4, .4], [.6, 1, 4], .4, L, .05), box([q * 10.8, 5.6, -14.4], [3.4, 3.8, 2], 1, Q, .05), box([q * 10.8, 7.4, -16.2], [2.6, .8, .6], .3, L, .05)]), box([0, 6.8, 0], [16.4, 2, 14.4], 1.8, Q, .1), box([0, 6.8, -14.8], [3.6, 2.6, 1.2], .8, L, .05), box([0, 6.8, -16], [1.5, 1.2, .6], .4, O, .05), box([0, -1, 12], [9, 5, 2.4], 2, Q, .1)], shell, .8, hip);
    },
    perna({ mk, cloth, shell, U, Q, H, L, C, O }, s, th, sh, ft) {
      mk([cap([0, 0, 0], [0, -42, 0], 9.6, 8.4, U, 1)], cloth, 1, th);
      mk([box([s * .6, -19, -1.6], [9.4, 12.6, 9.4], 4.6, H, .1), box([s * .6, -21, -11], [5.8, 8.4, 1.4], 1.1, H, .05), box([s * .6, -13.6, -12.2], [4.2, .55, .6], .25, Q, .05), box([s * .6, -30.8, -1.4], [9.7, 1.3, 9.6], 1, Q, .05), box([s * 10.2, -19, -1.2], [1, 8.6, 5], .8, Q, .05), ...[-23, -19, -15].map(y => box([s * 11.3, y, -1.2], [.5, .7, 3.6], .3, L, .05))], shell, .7, th);
      mk([cap([0, 0, 0], [0, -38, 0], 8.2, 7, U, 1)], cloth, .95, sh);
      mk([box([0, -22, -.4], [9.6, 14.6, 9.6], 4.8, H, .1), box([0, -22, -10.2], [5.4, 11.4, 1.5], 1.1, L, .05), box([0, -13.4, -11.7], [3.4, .6, .6], .3, Q, .05), box([0, -30, -11.7], [3.4, .6, .6], .3, O, .05), cap([-6.6, 1, 0], [6.6, 1, 0], 5.4, 5.4, Q, .4), box([0, .6, -7.8], [5.4, 5.2, 2.4], 1.8, H, .1), box([0, .6, -10.2], [2.6, 2.4, .7], .5, Q, .05), ...par(q => [cap([q * 4.4, -5, 9.6], [q * 4.4, -18, 10.8], 1.9, 1.9, Q, .1), cap([q * 4.4, -18, 10.8], [q * 4.4, -31, 9.8], 1.1, 1.1, C, .1)]), box([0, -36.4, -.4], [10, 1.4, 10], 1, Q, .05)], shell, .65, sh);
      mk([cap([0, 3, 0], [0, -2, 0], 7.4, 7.6, Q, 1), box([0, -3.2, -2.6], [8.6, 5.4, 11.4], 3.8, H, .2), box([0, -4.6, -14], [7.8, 4, 3.4], 2.6, Q, .2), box([0, .8, -7.8], [8.9, 1.2, 2.2], .8, L, .05), box([0, -8.4, -3.6], [9.2, 1.6, 14], 1.3, Q, .1), box([0, -4, 9.4], [5, 3.4, 1.6], 1.2, L, .1)], shell, .65, ft);
    },
    tronco({ mk, cloth, shell, U, Q, H, L, C, O, R, up }) {
      mk([cap([-7, 4, 0], [-12, 36, 0], 12.6, 14.6, U, 4), cap([7, 4, 0], [12, 36, 0], 12.6, 14.6, U, 4), cap([-20, 44, 0], [20, 44, 0], 9, 9, U, 3)], cloth, 1.15, up);
      mk([...par(q => [box([q * 10.2, 32.6, -12.4], [9.2, 11, 6], 3.4, H, .05), cap([q * 24, 45, .4], [q * 27, 38.6, .4], 10.8, 10, H, .6), box([q * 27.4, 33.6, .4], [9.6, 1.2, 9.4], .9, Q, .05), box([q * 34.6, 43, .4], [2.4, 5.2, 5.6], 1.8, L, .05), box([q * 36.8, 43, .4], [.6, 3, 1], .4, Q, .05), box([q * 15.6, 21, -9], [2.4, 6.4, 6], 1.8, Q, .1), box([q * 20.4, 25, 3], [2, 9, 8], 1.8, Q, .1)]), box([0, 32, -14.8], [1.9, 11.4, 4], 1.2, Q, .05), box([0, 34, -18.9], [.6, 5.6, .5], .3, L, .05), box([0, 15.6, -12.8], [12.4, 3.6, 4], 2.2, H, .05), box([0, 8.6, -12.4], [10.6, 2.6, 3.6], 1.8, Q, .05), box([0, 15.6, -17], [2.6, 1.4, .6], .5, O, .05), ...[0, 1, 2].map(i => box([10.2, 26.4 + i * 2.6, -18.6], [5.2, .55, .6], .3, Q, .05)), box([12.6, 39, -18.5], [3.2, 1.2, .7], .5, C, .05), box([0, 51.4, 1], [16.2, 6.4, 14], 5.2, H, .6), box([0, 52.6, -12.8], [7.4, 2.6, 1.6], 1, Q, .05), box([0, 57.4, 1], [12.8, 1.5, 11.4], 1.2, Q, .1)], shell, .75, up);
      R.placas = [0, 1, 2].map(i => { const g = new T.Group(), w = 18.2 - i * 2; mk([box([0, 0, 0], [w, 7.8, 4.6], 3, H, .05), box([0, 0, 4.6], [w * .56, 4.2, 1], .8, i === 1 ? Q : L, .05), ...par(q => [box([q * w * .8, 0, 4.6], [1, 5, .8], .5, Q, .05)]), box([0, -8.6, .8], [w - 3, 1, 3.6], .7, Q, .05), ...(i === 1 ? [-1.8, 0, 1.8].map(y => box([0, y, 5.8], [w * .42, .45, .4], .2, O, .05)) : [])], shell, .75, g); up.add(g); return g; });
    },
    braco({ mk, cloth, shell, U, Q, H, L, C, O }, s, a, f) {
      mk([cap([0, 0, 0], [0, -29, 0], 8, 6.6, U, 1)], cloth, .85, a); mk([box([s * 1.4, -16, 0], [7.4, 7.4, 7.4], 4, H, .1), box([s * 9, -16, 0], [.8, 4.4, 3.6], .6, Q, .05), cap([-3, -29, 0], [3, -29, 0], 6.4, 6.4, Q, .4)], shell, .7, a);
      mk([cap([0, 0, 0], [0, -22, 0], 6.6, 3.8, U, 1)], cloth, .75, f); mk([cap([0, -4, .4], [0, -14.4, .4], 7, 5.6, H, .2), box([0, -17.2, .4], [5.8, 1.1, 5.8], .8, L, .05), box([0, -1.6, .4], [6.6, 1, 6.6], .8, Q, .05), ...(s < 0 ? [box([-7.6, -8.4, .6], [2.4, 11, 8.4], 2, H, .05), box([-10.2, -8.4, .6], [.8, 8, 5.6], .7, Q, .05), box([-11, -8.4, .6], [.5, 5.6, .8], .3, C, .05)] : [box([6.6, -9, .4], [1.4, 5, 3], 1, Q, .05), box([8.1, -9, .4], [.4, 3, .7], .3, O, .05)])], shell, .62, f);
    }
  },
  fio: { // corredor: jaqueta dura e curta, cintura fina, botas enormes de impulso
    quadril({ mk, cloth, shell, U, Q, H, L, C, O, hip }) { mk([cap([-5.6, 0, 0], [5.6, 0, 0], 9, 9, U, 2), cap([0, 2, 0], [0, 8, 0], 8.8, 7.8, U, 2)], cloth, .9, hip); mk([box([0, 5.4, 0], [11.6, 1.6, 9.6], 1.4, Q, .1), box([0, 5.4, -9.8], [2.4, 1.9, .9], .6, L, .05), box([-12.6, 1.6, .6], [2, 4.6, 5], 1.5, H, .1), box([-14.4, 1.6, .6], [.5, 1, 3], .3, C, .05), box([12.4, 2.6, 0], [1.8, 3.2, 3.6], 1.2, Q, .1), box([0, 2.4, 10], [5.6, 3.4, 1.8], 1.2, Q, .1), cap([9.6, 4, -6.4], [11.4, -7, -5.6], .75, .75, L, .2)], shell, .62, hip); },
    perna({ mk, cloth, shell, U, Q, H, L, C, O }, s, th, sh, ft) {
      mk([cap([0, 0, 0], [0, -42, 0], 8.4, 5.8, U, 1, .1)], cloth, .8, th); mk([box([s * 5.8, -15, -1.6], [2, 9.4, 5], 1.6, s > 0 ? H : C, .1), box([s * 7.8, -11, -1.6], [.5, 1, 3], .3, s > 0 ? C : H, .05), anelP(-28, 7.5, 1.6, Q), box([0, -28.8, -7.4], [1.8, 1.4, .7], .5, L, .05), box([s * 1, -36, -5.4], [3.4, 2.6, 1.4], 1, Q, .1)], shell, .58, th);
      mk([cap([0, 0, 0], [0, -20, 1], 5.7, 5.7, U, 1, .1), cap([0, -20, 1], [0, -36, 0], 5.7, 4.6, U, 1)], cloth, .72, sh);
      mk([box([0, -.4, -5.4], [4.4, 5, 2], 1.8, s > 0 ? C : H, .1), box([0, -.4, -7.5], [2, 2.2, .6], .5, Q, .05), box([0, -28, .6], [7, 9.6, 7.8], 3.8, H, .1), box([0, -17.6, .6], [7.3, 1.7, 8], 1.4, Q, .1), box([0, -28, -7.4], [3, 7, 1], .8, C, .05), ...[-32, -28, -24].map(y => box([0, y, -8.5], [2.4, .5, .5], .25, Q, .05)), box([s * 7.2, -28, .6], [.8, 5.6, 2.2], .6, L, .05), cap([0, -20, 9.4], [0, -34, 10], 1.9, 1.9, Q, .2), cap([0, -24, 10.6], [0, -30, 10.8], 1.2, 1.2, L, .1)], shell, .58, sh);
      mk([cap([0, 3, .4], [0, -2, .6], 5.8, 6, Q, 1), box([0, -3, -3.6], [6.4, 4.4, 9.6], 3.2, H, .3), box([0, -4.4, -13.6], [6, 3.2, 3.6], 2.4, C, .2), box([0, -.2, -7], [3.6, 1.2, 4.6], .9, Q, .1), ...[-4, -7, -10].map((z, i) => box([0, 1 - i * .5, z], [3.2, .5, .6], .3, C, .05)), box([0, -8, -4], [7, 1.8, 13.6], 1.5, C, .1), box([0, -8.2, -4], [7.3, .55, 13.9], .4, L, .05), box([0, -3, 7.6], [4.4, 4, 2.4], 1.6, C, .1), cap([0, -2.6, 9], [0, -2.6, 12], 2.7, 2.3, Q, .1)], shell, .55, ft);
    },
    tronco({ mk, cloth, shell, U, Q, H, L, C, O, R, up }) {
      mk([cap([-2.6, 2, 0], [-3.4, 17, 0], 7.4, 7.6, U, 3, .1), cap([2.6, 2, 0], [3.4, 17, 0], 7.4, 7.6, U, 3, .1), cap([-3.4, 17, 0], [-6, 34, 0], 7.8, 9.4, U, 3), cap([3.4, 17, 0], [6, 34, 0], 7.8, 9.4, U, 3), cap([-12, 41, .4], [12, 41, .4], 5.8, 5.8, U, 3), cap([0, 43, 0], [0, 54, 0], 5.4, 5, Q, 1.4), ...[8, 12, 16].map(y => box([0, y, -7], [5, 1.3, 1.6], 1, Q, .12))], cloth, .85, up);
      mk([...par(q => [cap([q * 7.4, 30, .4], [q * 9.4, 39, .4], 11.4, 11.2, H, 1.2), cap([q * 15.6, 43, .4], [q * 18, 39, .4], 7.8, 7.6, H, 1)]), box([0, 22.8, .4], [14.2, 1.9, 10.6], 1.6, Q, .2), ...par(q => [box([q * 2, 22.8, -10.6], [.5, 1.6, .5], .3, C, .05)]), box([0, 33, -11.6], [1.5, 9.6, 1.3], .9, Q, .1), box([0, 33, -13], [.5, 9, .5], .3, C, .05), box([0, 26.6, -13.6], [.9, 1.5, .5], .4, L, .05), box([-8.6, 36.4, -11.4], [4.6, 3.8, 1.3], 1, C, .05), box([8.8, 34.6, -11.2], [4.4, 5.4, 1.2], 1, Q, .05), box([8.8, 38, -12.5], [3.2, .55, .5], .3, L, .05), box([8.8, 34, -12.5], [3.2, .55, .5], .3, L, .05), ...[...Array(12)].map((_, i) => { const q = t => [Math.cos(t) * 9.2, 49 + Math.sin(t) * 1.8, Math.sin(t) * 8 + .8], a = i / 12 * 6.2832; return cap(q(a), q(a + .53), 2.5, 2.5, H, .5); }), box([0, 32, 11.6], [9.8, 10, 3], 2.6, Q, .1), box([0, 43.6, 12], [6.4, 1.4, 2.2], .9, L, .05), cap([-12, 26, 11], [-12, 38, 11], 2, 2, C, .1), cap([12, 26, 11], [12, 38, 11], 2, 2, C, .1), cap([12, 38, 11], [16, 44, 3], .8, .8, L, .2)], shell, .68, up);
      const c = R.carretel = new T.Group(); c.position.set(0, 32, 14.8); const mt = x => new T.MeshStandardMaterial({ color: x, roughness: .4 }); c.add(mesh(new T.TorusGeometry(7.4, .9, 12, 44), mt(C)), cyl(6.8, .8, mt(Q), 0, 0, -.4, 40), cyl(1.9, 1.8, mt(L), 0, 0, .6, 22)); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832, d = bx(4.6, 1.9, .4, mt(H), Math.cos(a) * 4.1, Math.sin(a) * 4.1, .5); d.rotation.set(.5, 0, a); c.add(d); } up.add(c);
    },
    braco({ mk, cloth, shell, U, Q, H, L, C, O }, s, a, f) {
      mk([cap([0, 0, 0], [0, -29, 0], 5.6, 4.4, U, 1)], cloth, .7, a); mk([cap([0, -3, 0], [0, -21, 0], 7.4, 6.4, H, .6), anelP(-24.6, 6.4, 1.2, Q), box([s * 6.8, -11, 0], [1, 5.6, 2.8], .8, s < 0 ? C : Q, .05), box([s * 7.9, -11, 0], [.4, 3.6, .7], .3, L, .05)], shell, .62, a);
      mk([cap([0, 0, 0], [0, -22, 0], 4.5, 3.2, U, 1, .1)], cloth, .65, f); mk([cap([0, -6, .4], [0, -15, .4], 5.6, 4.8, s < 0 ? C : H, .3), anelP(-17.4, 4.9, 1, Q, .4), box([s * 4.8, -10, .4], [1.2, 4.4, 2.6], .9, Q, .05), box([s * 6.1, -10, .4], [.4, 2.8, .7], .3, L, .05), cap([0, -20.8, 0], [0, -22.6, 0], 3.9, 3.8, Q, .1)], shell, .55, f);
    }
  },
  eco: { // rastreador: sobretudo rígido em painéis, alto-falante no peito, antenas
    quadril({ mk, cloth, shell, U, Q, H, L, C, O, hip }) { mk([cap([-5.6, 0, 0], [5.6, 0, 0], 9, 9, U, 2), cap([0, 2, 0], [0, 8, 0], 9, 8.4, U, 2)], cloth, .9, hip); mk([box([0, 6, 0], [12, 1.7, 9.8], 1.5, Q, .1), box([0, 6, -10], [3, 2.2, 1], .7, C, .05), box([0, 6, -11.1], [1.2, .9, .5], .3, L, .05), box([-9.4, 3.4, -8], [2.6, 3.6, 2], 1, Q, .05)], shell, .65, hip); },
    perna({ mk, cloth, shell, U, Q, H, L, C, O }, s, th, sh, ft) {
      mk([cap([0, 0, 0], [0, -42, 0], 8.2, 5.8, U, 1, .1)], cloth, .8, th); mk([box([s * .8, -24, -6], [4.2, 8, 1.8], 1.4, C, .1), box([s * .8, -18.6, -7.7], [2.6, .55, .5], .3, Q, .05), anelP(-34, 6.6, 1.4, Q)], shell, .58, th);
      mk([cap([0, 0, 0], [0, -38, 0], 5.7, 4.4, U, 1, .1)], cloth, .75, sh); mk([box([0, .2, -5.4], [4.2, 4.6, 1.9], 1.7, H, .1), box([0, .2, -7.3], [1.6, 1.8, .5], .4, L, .05), box([0, -24, -.2], [6, 12.6, 6.4], 3.6, C, .1), box([0, -24, -6.8], [2.8, 9.6, 1], .8, H, .05), ...[-29, -25.6, -22.2].map(y => box([0, y, -7.9], [1.8, .5, .4], .25, L, .05)), box([0, -11.4, -.2], [6.3, 1.3, 6.7], 1, Q, .05), box([0, -35.4, -.2], [6.4, 1.3, 6.8], 1, Q, .05)], shell, .58, sh);
      mk([cap([0, 2, .4], [0, -3, 1], 5.2, 5.4, Q, 1), box([0, -3.8, -5], [5, 3.6, 11], 2.8, C, .4), box([0, -4.6, -14], [4.6, 2.6, 2.6], 1.9, H, .2), box([0, .2, -5], [5.2, .8, 1.8], .5, Q, .05), box([0, -8.2, -4.6], [5.3, 1.4, 12.2], 1.1, Q, .1), box([0, -7, -4.6], [5.4, .4, 12.3], .3, L, .05)], shell, .55, ft);
    },
    tronco({ mk, cloth, shell, U, Q, H, L, C, O, R, up }) {
      mk([cap([-3, 2, 0], [-4, 20, 0], 8.2, 8.4, U, 3, .1), cap([3, 2, 0], [4, 20, 0], 8.2, 8.4, U, 3, .1), cap([-4, 20, 0], [-6.4, 35, 0], 8.6, 9.8, U, 3), cap([4, 20, 0], [6.4, 35, 0], 8.6, 9.8, U, 3), cap([-12, 41, .4], [12, 41, .4], 6, 6, U, 3), cap([0, 42, 0], [0, 57, 0], 5.6, 5, Q, 1.4)], cloth, .85, up);
      const sm = new T.MeshStandardMaterial({ color: H, roughness: .45, side: T.DoubleSide }), se = new T.MeshStandardMaterial({ color: Q, roughness: .5, side: T.DoubleSide }), sc = new T.MeshStandardMaterial({ color: C, roughness: .45, side: T.DoubleSide }), sino = (pts, a0, a1, m = sm, e = 1.1) => { const f = pts.map(p => new T.Vector2(...p)), b = [...pts].reverse().map(p => new T.Vector2(p[0] - e, p[1] - .2)); up.add(mesh(new T.LatheGeometry([...f, ...b, f[0]], 40, Math.PI + a0, a1 - a0), m)); };
      sino([[11.6, 57], [10.8, 52], [13.4, 47.6]], .62, 5.66); sino([[11.9, 57.6], [11.9, 56.4]], .62, 5.66, sc, 1.4); sino([[13.2, 48], [18.8, 43], [22.2, 36], [23.2, 30]], .56, 5.72); sino([[23.5, 30.4], [23.6, 28.6]], .56, 5.72, sc, 1.3);
      for (const [a0, a1, y1, r1] of [[.52, 1.72, -20, 23], [1.86, 2.98, -27, 25.4], [3.3, 4.42, -27, 25.4], [4.56, 5.76, -20, 23]]) { sino([[14.6, 26], [14.9, 14], [16.6, 2], [r1 - 3, (y1 + 2) / 2], [r1, y1]], a0, a1); sino([[r1 + .25, y1 + 3], [r1 + .55, y1 - .4]], a0, a1, sc, 1.4); sino([[14.95, 26.6], [15.2, 23.8]], a0, a1, se, 1.4); }
      mk([box([0, 32, -11], [8.4, 8.4, 2.4], 2.2, C, .1), box([0, 20.6, -9.6], [7, 1.7, 2], 1.3, Q, .1), box([0, 16.2, -9.2], [6.2, 1.6, 2], 1.3, Q, .1), cap([-10, 42, -8], [-7, 24, -10], 1.3, 1.3, Q, .1), cap([10, 42, -8], [7, 24, -10], 1.3, 1.3, Q, .1), ...par(q => [box([q * 24.4, 37, .4], [1.2, 3.6, 4], .9, C, .05), box([q * 25.7, 37, .4], [.4, 2, .8], .3, L, .05)]), box([0, 34, 21.6], [11, 7.4, 3.2], 2.2, Q, .1), box([0, 34, 25], [9.6, 1, .8], .6, L, .05)], shell, .62, up);
      const fa = new T.Group(); fa.position.set(0, 32, -13.5); fa.add(mesh(new T.TorusGeometry(5.6, .9, 12, 40), M.dark), mesh(new T.CircleGeometry(5.3, 36).rotateY(Math.PI), new T.MeshStandardMaterial({ color: Q, roughness: .7 }), 0, 0, .1)); R.cone = mesh(new T.TorusGeometry(3.5, .55, 10, 34), new T.MeshStandardMaterial({ color: L, emissive: L, emissiveIntensity: .4 }), 0, 0, -.3); fa.add(R.cone, mesh(new T.SphereGeometry(1.7, 18, 12).scale(1, 1, .6), new T.MeshStandardMaterial({ color: H, roughness: .4 }), 0, 0, -.2)); up.add(fa);
      R.tubos = [[-7.8, 13], [-2.6, 21], [2.6, 17], [7.8, 10]].map(([x, h]) => { const e = new T.MeshStandardMaterial({ color: 0x2a5a60, emissive: L, emissiveIntensity: 0 }), t = mesh(new T.CylinderGeometry(1.9, 1.9, h, 20), new T.MeshStandardMaterial({ color: C, roughness: .4 }), x, 38 + h / 2, 22), k = mesh(new T.CylinderGeometry(2.05, 2.05, 1.5, 20), e, x, 38 + h, 22), b = mesh(new T.CylinderGeometry(2.3, 2.3, 1.2, 20), M.dark, x, 41.6, 22); up.add(t, k, b); return e; });
    },
    braco({ mk, cloth, shell, U, Q, H, L, C, R }, s, a, f) {
      mk([cap([0, 0, 0], [0, -29, 0], 5.8, 4.5, U, 1, .1)], cloth, .7, a); mk([box([s * 4.2, -17, 0], [1.6, 6.4, 3.8], 1.3, C, .1), box([s * 5.9, -17, 0], [.4, 3.6, .8], .3, L, .05), anelP(-26, 5.2, 1.4, Q)], shell, .58, a);
      mk([cap([0, 0, 0], [0, -22, 0], 4.6, 3.2, U, 1, .1)], cloth, .65, f); mk([cap([0, -3, .4], [0, -16, .4], 5.4, 6.6, H, .3), anelP(-17.6, 7, 1, C, .4), box([s * 5, -9, .4], [1.2, 4.4, 2.8], .9, Q, .05), cap([0, -20.6, 0], [0, -22.4, 0], 3.9, 3.8, Q, .1)], shell, .58, f);
      if (s < 0) R.aneis = [0, 1, 2].map(i => { const m = new T.MeshStandardMaterial({ color: L, emissive: L, emissiveIntensity: .5, transparent: true }), o = mesh(new T.TorusGeometry(6.9, .42, 10, 36).rotateX(Math.PI / 2), m, 0, -5 - i * 3.6, .4); f.add(o); return o; });
    }
  }
};
function cabos(hd, Q, H, L) { // cabelo de cabos: saem de uma régua de conectores na nuca, presos por abraçadeiras
  const br = new T.MeshStandardMaterial({ color: H, roughness: .4 }), lj = new T.MeshStandardMaterial({ color: L, roughness: .4 }), G = [];
  [-6.4, -3.2, 0, 3.2, 6.4].forEach((x, i) => { // cinco cabos grossos, cada um balança sozinho
    const g = new T.Group(), m = [M.dark, br, M.dark, lj, M.dark][i], an = m === M.dark ? br : M.dark, rr = [1.75, 1.6, 1.95, 1.6, 1.75][i], L2 = [33, 39, 36, 41, 32][i]; g.position.set(x, 18.4 - Math.abs(x) * .25, 8.6); hd.add(g);
    const f = t => V3(x * t * .75 + Math.sin(t * 5 + i * 1.7) * 1.7 * t, Math.sin(Math.min(1, t * 3) * 3.1416) * 1.6 - t * t * L2 * .55 - t * L2 * .45, Math.sin(Math.min(1, t * 2.2) * 1.571) * (7 + i % 2 * 1.6) + Math.sin(t * 6 + i) * .8 * t - t * t * 1.5), c = new T.CatmullRomCurve3([0, .06, .14, .25, .37, .5, .64, .78, .9, 1].map(f));
    const anel = (t, r, h, mat) => { const o = mesh(new T.CylinderGeometry(r, r, h, 18), mat); o.position.copy(c.getPointAt(t)); o.quaternion.setFromUnitVectors(V3(0, 1, 0), c.getTangentAt(t)); g.add(o); };
    g.add(mesh(new T.TubeGeometry(c, 44, rr, 12), m)); anel(.012, rr + .75, 2.6, an); for (let k = 0; k < 4; k++) anel(.06 + k * .032, rr + .42 - k * .07, .75, M.dark); // conector e alívio de tensão sanfonado
    anel(.5 + i % 2 * .1, rr + .38, 1.7, an); anel(.955, rr + .3, 2.6, an); anel(1, rr + .55, 3.4, m === M.dark ? M.dark : br);
    const e = f(1), d = c.getTangentAt(1), pl = new T.Group(); pl.position.copy(e); pl.quaternion.setFromUnitVectors(V3(0, 1, 0), d); pl.add(mesh(new T.CylinderGeometry(rr * .62, rr * .62, 2.4, 14), M.steel, 0, 2.7, 0)); g.add(pl);
    fuse(g); G.push({ g, x: 0, z: 0, vx: 0, vz: 0 });
  });
  return (dt, ax, az) => { const h = Math.min(dt, .03); G.forEach((o, i) => { const k = 60 - i % 2 * 14; o.vx += (-(o.x - ax) * k - o.vx * 6) * h; o.vz += (-(o.z - az) * k - o.vz * 6) * h; o.x += o.vx * h; o.z += o.vz * h; o.g.rotation.set(clamp(o.x, -.9, .16), 0, clamp(o.z, -.5, .5)); }); };
}
/* de longe (ou em primeira pessoa) o corpo usa a malha leve; de perto ela é refinada aos poucos, sem travar o quadro */
function nitidez(h, alta, ms = 5) { if (!alta) { if (h.nit !== 0) { for (const o of h.lod) o.geometry = o.lo; h.nit = 0; } return; } if (h.nit === 1) return; const t = performance.now(); for (const o of h.lod) { if (o.hi && o.geometry === o.hi) continue; const novo = !o.hi; o.geometry = o.hi ||= o.alta(); if (novo && performance.now() - t > ms) { h.nit = .5; return; } } h.nit = 1; }
function esquece(h, vivos) { const usa = new Set(); for (const v of vivos) for (const o of v.lod) { usa.add(o.lo); if (o.hi) usa.add(o.hi); } for (const [k, g] of _geo) if (!usa.has(g) && h.lod.some(o => o.lo === g || o.hi === g)) { g.dispose(); _geo.delete(k); } h.root.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.userData.meu) { o.geometry.dispose(); o.material.map?.dispose(); o.material.emissiveMap !== h.face?.tex && o.material.emissiveMap?.dispose(); } }); h.face?.tex.dispose(); }
function buildHero(gun, hands, cup, spoon, V) {
  const cloth = fabric(12, .14, .78, .25), shell = shellMat(), R = { ghosts: [], lod: [] }, root = R.root = new T.Group(); root.scale.setScalar(.01);
  const B0 = 1, vid = V.mod || V.id, nv = vid === 'nevoa', X = CORPO[vid]; R.V = V; R.face = novoRosto(); root.scale.setScalar(.01 * V.alt);
  const mk = (ps, m, r, par, k = B0) => { if (k !== 1) for (const p of ps) { p.r1 *= k; p.r2 *= k; if (p.h) p.h = p.h.map(v => v * k); } const lo = organic(ps, r * 1.9), o = new T.Mesh(lo.index.count > 60 ? lo : organic(ps, r), m); o.lo = o.geometry; o.alta = () => organic(ps, r); R.lod.push(o); o.castShadow = o.receiveShadow = true; par.add(o); return o; };
  const { suit: U, rub: Q, shell: H, lime: L, cob: C, coral: O } = V.c, put = (d, par, x, y, z, ry = Math.PI, rx = 0) => { d.position.set(x, y, z); d.rotation.set(rx, ry, 0, 'YXZ'); par.add(d); return d; };
  const hip = R.hip = new T.Group(); hip.position.y = 91; root.add(hip); const mn = nv ? mk : () => { }, ctx = { mk, cloth, shell, U, Q, H, L, C, O, R, hip }; X?.quadril(ctx); R.legG = new T.Group(); R.legG.scale.set(V.lw, V.ll, V.lw); hip.add(R.legG);
  mn([cap([-5.6, 0, 0], [5.6, 0, 0], 9.4, 9.4, U, 2), cap([-7.6, -4, .8], [-8.4, -8, 0], 8.7, 8.2, U, 3), cap([7.6, -4, .8], [8.4, -8, 0], 8.7, 8.2, U, 3), cap([-5, 1, 4], [5, 1, 4], 8, 8, U, 3)], cloth, 1, hip);
  mn([box([0, 7.4, 0], [12.6, 1.7, 9.8], 1.6, Q, .1), box([0, 7.4, -9.7], [2.6, 2, 1], .5, L, .05), box([-13.6, .5, .4], [1.9, 6.4, 5.4], 1.7, H, .1), box([13.6, 1, .4], [1.9, 5.6, 5], 1.7, H, .1), box([-14.8, -1, .4], [.9, 1.1, 3.4], .3, C, .05), box([0, 3, 11], [6, 4, 2.2], 1.4, H, .1), box([0, 3, 12.8], [3.6, .8, .7], .3, O, .05)], shell, .75, hip);
  /* pernas: malha justa, caneleira dura e bota grande */
  R.legs = [-1, 1].map(s => {
    const th = new T.Group(), sh = new T.Group(), ft = new T.Group(); th.position.set(s * 8.6, -4, 0); R.legG.add(th); th.add(sh); sh.position.y = -42; sh.add(ft); ft.position.y = -40;
    mn([cap([0, 0, 0], [0, -20, -.6], 8.7, 7.6, U, 1, .12), cap([0, -20, -.6], [0, -42, 0], 7.6, 5.7, U, 1, .12)], cloth, .85, th);
    mn([box([s * 1.4, -17.5, -7.1], [4.6, 11, 1.9], 1.7, H, .1), box([s * 1.4, -9, -8.5], [3, .7, 1], .3, s < 0 ? C : L, .05), box([s * 7.4, -16, .2], [1.7, 9.5, 4], 1.5, s > 0 ? H : Q, .1), ...(s > 0 ? [box([10, -14, 1], [1.5, 8.5, 4.6], .9, Q, .05), box([11.4, -11, 1], [.6, 3, 2.6], .3, O, .05)] : [box([-8.9, -16, .2], [.6, 6, 1], .3, L, .05)])], shell, .62, th);
    mn([cap([0, 0, 0], [0, -14, 1.2], 5.8, 6.1, U, 1, .1), cap([0, -14, 1.2], [0, -36, .4], 6.1, 4, U, 1, .1), cap([0, -8, 6.6], [0, -33, 5], 1, .8, Q, .2)], cloth, .75, sh);
    mn([box([0, .5, -5.4], [4.5, 4.8, 2.2], 1.9, s < 0 ? C : H, .1), box([0, 1, -7.4], [2.2, 2.2, .7], .5, Q, .05), box([0, -19, -4.5], [4.3, 12.6, 2.4], 2.1, H, .1), box([0, -12, -6.8], [.8, 4, .6], .3, Q, .05), box([s * 2.2, -26, -6.6], [1.2, 1.6, .5], .3, L, .05), box([0, -32, 1], [5.3, 3.2, 5.6], 2, Q, .2)], shell, .6, sh);
    mn([cap([0, 1, .8], [0, -3, 2], 5, 5.2, Q, 1), box([0, -3.2, -6], [4.7, 3, 10], 2.7, H, .8), box([0, -1.4, -4], [3.2, 2.8, 5], 1.6, Q, .3), box([0, -7.4, -4.6], [5.3, 1.9, 13.4], 1.5, L, .1), box([0, -9, -4.6], [5, .7, 12.8], .5, Q, .05), box([0, -4.6, -15.4], [4, 1.8, 2.2], 1.5, H, .4), box([0, -3.6, 6.6], [3.4, 4.6, 1.4], 1.2, C, .1), ...[-1.5, -5, -8.5].map((z, i) => box([0, .9 - i * .95, z], [3.9, .5, .6], .3, U, .05))], shell, .55, ft);
    X?.perna(ctx, s, th, sh, ft); return { th, sh, ft, s };
  });
  /* tronco: malha + casca assimétrica, arnês e cilindro nas costas */
  const up = R.upper = new T.Group(); up.position.y = 6; hip.add(up);
  mn([cap([-3.4, 2, 0], [-4.6, 17, 0], 8.8, 9.2, U, 3, .1), cap([3.4, 2, 0], [4.6, 17, 0], 8.8, 9.2, U, 3, .1), cap([-4.6, 17, 0], [-7.2, 34, .3], 9.2, 10.4, U, 3), cap([4.6, 17, 0], [7.2, 34, .3], 9.2, 10.4, U, 3), cap([-13, 42, .6], [13, 42, .6], 6.4, 6.4, U, 3.5), cap([0, 44, 1], [0, 55, -.5], 6, 5.3, Q, 1.5), ...[9, 13, 17].map(y => box([0, y, -8.2], [5.6 + (y - 9) * .12, 1.55, 1.9], 1.2, Q, .15))], cloth, .95, up);
  mn([box([-6.3, 33.5, -10], [5.7, 7.4, 2.5], 2.2, H, .05), box([6.3, 33.5, -10], [5.7, 7.4, 2.5], 2.2, H, .05), box([0, 25.6, -9.6], [6.6, 2, 2.2], 1.5, H, .05), box([0, 33, -11.4], [.55, 6.4, .9], .3, L, .05), box([8.6, 37.6, -12.2], [2.3, 1.3, .7], .4, O, .05),
    cap([-9, 42, -8.5], [10.8, 21.5, -10], 1.15, 1.15, C, .05), box([1.4, 31.4, -12.8], [2.2, 2.2, .9], .6, Q, .05), box([-12.8, 24, -2], [2, 5.4, 5], 1.7, Q, .1), box([12.8, 24, -2], [2, 5.4, 5], 1.7, Q, .1),
    box([0, 31, 11.4], [10, 12, 3], 2.4, H, .1), box([-3.6, 31, 14.8], [5, 9, 1.6], 1.2, Q, .05), cap([6, 21, 15.6], [6, 38, 15.6], 2.9, 2.9, L, .05), box([6, 29.5, 15.6], [3.4, .9, 3.4], .5, Q, .05), box([6, 40.6, 15.6], [1.4, 1.6, 1.4], .5, Q, .05), cap([6, 42, 15.6], [9, 46, 6], .7, .7, C, .3),
    ...[...Array(10)].map((_, i) => { const a = -.9 + i * .56 + Math.PI / 2 + .9 - 1.6 + .5, q = t => [Math.cos(t) * 8.6, 49.5 + Math.sin(t) * 1.7, Math.sin(t) * 7.6 + .8]; return cap(q(a), q(a + .56), 1.9, 1.9, H, .4); })], shell, .72, up);
  ctx.up = up; X?.tronco(ctx); if (nv) mk([cap([-18.6, 43.5, .4], [-21, 38, .4], 7.6, 7.4, H, 1), box([-24, 37.5, .4], [5, 5.6, 6], 2.6, H, 1), box([-22, 31.4, .4], [6.4, 1, 6.2], .8, C, .05)], shell, .7, up);
  if (vid === 'nevoa') mk([cap([18.4, 43, .4], [20.4, 39.4, .4], 6.7, 6.4, Q, 1), box([23, 42, .4], [2.4, 3, 3.6], 1.4, L, .3)], shell, .7, up);
  if (nv) { const f = (g, w, h) => { g.fillStyle = V.id === 'eco' ? COR.osso : COR.petro; g.font = `600 150px ${FONT}`; g.fillText(V.nome.toLowerCase(), 6, 150, w - 12); }; put(print(6.4, 2, f), up, -6.3, 36, -10 - 2.56 * B0); put(print(7, 2.2, f), up, -3.6, 33, 14.8 + 1.68 * B0, 0); }
  /* cabeça: uma silhueta por personagem */
  const hd = R.head = new T.Group(); hd.position.set(0, 55 * V.th, -1); up.add(hd); R.ant = new T.Group(); hd.add(R.ant);
  const tela = () => new T.MeshPhysicalMaterial({ color: 0x050608, roughness: .1, clearcoat: 1, emissive: 0xffffff, emissiveMap: R.face.tex, emissiveIntensity: 1.3, side: T.DoubleSide }), PR = new T.MeshStandardMaterial({ color: 0x10171b, roughness: .4, side: T.DoubleSide }), corL = new T.MeshStandardMaterial({ color: L, roughness: .4 });
  const vis = (r, t0, t1, ph, m, y = 11.6, z = -.6) => { const a = Math.PI / 180, o = mesh(new T.SphereGeometry(r, 48, 16, (270 - ph) * a, ph * 2 * a, t0 * a, (t1 - t0) * a), m, 0, y, z); hd.add(o); return o; }, disco = (r, h, m, x, y, z) => { const e = cyl(r, h, m, x, y, z, 32); e.rotation.set(0, 0, Math.PI / 2); hd.add(e); return e; };
  const pesc = cap([0, 0, 1], [0, 4, 1], 5.4, 5.8, Q, 1);
  if (vid === 'nevoa') { // capacete redondo e cabelo de cabos
    mk([cap([0, 11.4, .8], [0, 13, .4], 9.7, 9.9, H, 1), box([0, 13, 5.6], [7.4, 7.6, 6.4], 4.5, H, 2), box([0, 3.6, -3.6], [6, 3.6, 6.6], 2.6, Q, .4), box([0, 1.9, -9.4], [3.2, 1.2, 1.5], .7, H, .1), pesc], shell, .5, hd, 1);
    vis(10.55, 60, 119, 76, PR); vis(10.95, 65, 111, 68, tela()); for (const q of [-1, 1]) disco(2.9, 1.5, q < 0 ? corL : M.dark, q * 10.2, 11, 1);
    const hl = new T.Group(); hl.position.set(0, 14, 4); hl.rotation.x = -.5; hl.add(mesh(new T.TorusGeometry(17, .32, 10, 90).rotateX(Math.PI / 2), M.cromo)); hd.add(hl); const bal = cabos(hd, Q, H, L); R.tick = (t, ab, dt) => { const up1 = R.upper.rotation, mv = Math.min(1.6, P.spd / 4.4); bal(dt, -.1 - mv * .3 - up1.x * .8 - R.head.rotation.x * .9 + Math.sin(P.stride * 2) * .07 * mv + Math.sin(t * 1.3) * .025, -hv.leanZ * 1.6 - R.head.rotation.y * .25 + Math.sin(P.stride) * .1 * mv + Math.sin(t * .9) * .03); hl.rotation.z = Math.sin(t * .8) * .08 + hv.leanZ; hl.position.y = 14 + Math.sin(t * 1.4) * .7; };
  } else if (vid === 'casca') { // cúpula baixa afundada na gola, fenda de lado a lado
    mk([cap([0, 5, .4], [0, 7.6, .4], 10.4, 10.3, H, 1), ...crista(.4, 7.6, 10.6, 1.5, L), box([0, 13.4, -7.6], [7.6, 1.5, 3], 1.2, H, .3), box([0, -1.4, -9], [5.6, 2.4, 2], 1.2, Q, .1), ...[-2.6, 0, 2.6].map(x => box([x, -1.4, -11], [.5, 1.6, .5], .3, L, .05)), box([0, 6, 9.6], [6, 5, 1.6], 1.2, Q, .1)], shell, .5, hd); vis(10.7, 62, 98, 96, PR, 6.4, .2); vis(10.95, 67, 92, 88, tela(), 6.4, .2); for (const q of [-1, 1]) { disco(3.8, 2, M.dark, q * 10.6, 6, 1.6); disco(2.5, 2.6, corL, q * 10.8, 6, 1.6); } hd.add(cyl(.45, 9, M.dark, 8.4, 17, 5, 10)); hd.children.at(-1).rotation.set(0, 0, -.12); put(print(8.6, 2.6, g => { g.fillStyle = COR.petro; g.font = `600 150px ${FONT}`; g.fillText('casca', 6, 150, 480); }), up, -10.2, 38.6, -18.55);
    let k = 0; R.tick = (t, ab, dt) => { k = damp(k, ab > 0 ? 1 : 0, 9, dt); const b = Math.sin(t * V.resp) * .9 + .9; R.placas.forEach((g, i) => { const A = [0, 43 - i * 13.5 - b * i * .3, 17.5 + b * (1 + i * .3) - i * 1.4, .1 - i * .12], B = [[0, 76, -4, -1.35], [0, 69, 12, -.75], [0, 54, 19.5, -.1]][i]; g.position.set(0, lerp(A[1], B[1], k), lerp(A[2], B[2], k)); g.rotation.x = lerp(A[3], B[3], k); }); };
  } else if (vid === 'fio') { // cunha inclinada para trás, tela em tira fora do centro
    mk([cap([0, 10.8, .6], [0, 12.8, 2], 9.5, 9.5, H, 1), cap([0, 13, 4.4], [0, 14, 8.6], 7.6, 5.4, H, 2.4), ...crista(1.4, 12.4, 9.9, 1.2, C), box([0, 3.4, -4], [5.8, 3.4, 6], 2.4, Q, .4), box([0, 2.4, -9.6], [3.8, 1.5, 1.3], .8, C, .1), pesc, ...par(q => [cap([q * 9.2, 14, 1.6], [q * 12.2, 25, 13], 2.7, .9, C, .4), cap([q * 9.6, 16, 3.4], [q * 11.8, 23, 11.4], 1.1, .5, L, .1)])], shell, .5, hd);
    vis(10.15, 58, 117, 84, PR, 11.2, -.2); vis(10.5, 63, 110, 76, tela(), 11.2, -.2); for (const q of [-1, 1]) { disco(3.3, 1.7, M.dark, q * 9.8, 11, 1.6); disco(1.9, 2.2, corL, q * 10, 11, 1.6); }
    R.tick = (t, ab, dt) => { R.carretel.rotation.z -= dt * (1.2 + P.spd * 1.6 + (ab > 0 ? 40 : 0)); };
  } else if (CABECA[vid]) CABECA[vid]({ mk, hd, up, vis, disco, tela, PR, corL, shell, cloth, U, Q, H, L, C, O, pesc, par, R, V });
  else { // diapasão: bloco liso, duas hastes, colunas no lugar da boca
    mk([box([0, 11.4, 1.2], [8.1, 9, 8.4], 5.6, C, .6), box([0, 20.4, 3], [4.8, 1.3, 5.2], 1.1, H, .2), box([0, 2.8, -3.6], [5.6, 2.6, 5.8], 1.8, Q, .3), box([0, 2.6, -9.4], [3, 1.3, .9], .6, H, .1), pesc, box([0, 11, 10.4], [5, 5.4, 1.4], 1.1, H, .1), ...par(q => [box([q * 9.2, 11.4, 1], [1.6, 5, 5], 1.3, Q, .1)])], shell, .5, hd);
    vis(10.5, 58, 120, 80, PR, 11.6, .4); vis(10.85, 63, 113, 72, tela(), 11.6, .4);
    for (const q of [-1, 1]) { const pr1 = mesh(new T.LatheGeometry([[0, 0], [2.4, .3], [4.8, 1.5], [6.6, 3.6], [7, 3.5], [5, .9], [2.4, -.5], [0, -.8]].map(p => new T.Vector2(...p)), 36), new T.MeshStandardMaterial({ color: H, roughness: .4, side: T.DoubleSide }), q * 11, 11.4, 1); pr1.rotation.z = -q * Math.PI / 2; hd.add(pr1); disco(1.3, 3.4, corL, q * 13, 11.4, 1); }
    const hs = [-1, 1].map(q => { const g = new T.Group(); g.position.set(q * 5.6, 20, 3); g.add(mesh(new T.CapsuleGeometry(.75, q < 0 ? 19 : 12, 6, 14), M.steel, 0, q < 0 ? 9.5 : 6, 0), mesh(new T.SphereGeometry(1.5, 16, 12), corL, 0, q < 0 ? 19.8 : 12.8, 0), mesh(new T.CylinderGeometry(1.6, 1.9, 2.2, 16), M.dark, 0, .6, 0)); hd.add(g); return g; });
    R.tick = (t, ab, dt) => { const on = ab > 0, u = 6 - ab; hs.forEach((g, i) => { g.rotation.z = Math.sin(t * (on ? 70 : 2.1) + i * 2) * (on ? .035 : .006); }); R.cone.scale.setScalar(1 + (on ? .16 * Math.sin(t * 40) : .05 * Math.sin(t * 2.6))); R.tubos.forEach((m, i) => { m.emissiveIntensity = on ? 1.6 * Math.max(0, Math.sin(u * 6 - i * .9)) : .15 + .12 * Math.sin(t * 1.3 + i); }); R.aneis.forEach((o, i) => { const k = on ? (u * .9 + i * .33) % 1 : 0; o.scale.setScalar(1 + k * 7); o.material.opacity = 1 - k; o.rotation.set(Math.sin(t * 1.1 + i) * .12, 0, Math.cos(t * .9 + i) * .12); }); };
  }
  R.tick ||= () => { };
  /* braços por cinemática inversa até os pulsos */
  R.arms = [-1, 1].map(s => { const a = new T.Group(), f = new T.Group(); up.add(a, f);
    mn([cap([0, 0, 0], [0, -29, 0], 5.9, 4.5, U, 1, .1)], cloth, .75, a); mn([box([s * 4.3, -15, 0], [1.7, 7, 3.6], 1.5, H, .1), box([s * 5.9, -13, 0], [.5, 2.6, 1.6], .3, s < 0 ? L : O, .05), cap([0, -26, 0], [0, -27.6, 0], 5.1, 5.1, Q, .1)], shell, .6, a);
    mn([cap([0, 0, 0], [0, -22, 0], 4.7, 3.2, U, 1, .1)], cloth, .7, f); mn([cap([0, -5, 1], [0, -17, .8], 4.9, 4.2, H, .5), box([0, 0, 1.6], [3, 3.4, 4], 1.8, Q, .2), cap([0, -18.6, .4], [0, -19.8, .4], 4.3, 4.2, C, .05), cap([0, -21.6, 0], [0, -23, 0], 3.8, 3.7, Q, .1)], shell, .6, f); X?.braco(ctx, s, a, f); a.scale.y = f.scale.y = V.al; return { a, f, s, k: V.al, sh: V3(s * V.sx, 41 * V.th, 0) }; });
  /* pistola + mãos: mesmas peças da visão em primeira pessoa */
  const gp = R.gun = new T.Group(); up.add(gp); R.pairs = [];
  gp.add(R.gunBody = gun.root.clone()); ['slide', 'trigger', 'mag', 'supp', 'charm'].forEach(k => R.pairs.push([gun[k], R.gunBody.children[gun.root.children.indexOf(gun[k])]]));
  R.gunBody.traverse(m => { if (m.isMesh) m.castShadow = true; }); R.charm = R.pairs.find(q => q[0] === gun.charm)[1];
  const rh = R.rh = new T.Group(); gp.add(rh); rh.add(hands.rightHand.clone(), hands.index.clone());
  const lh = new T.Group(); gp.add(lh); R.pairs.push([hands.left, lh]); const lg = new T.Group(); lh.add(lg); R.pairs.push([hands.gripL, lg]); lg.add(hands.gripHand.clone());
  const ho = new T.Group(); gp.add(ho); R.pairs.push([hands.hold, ho]); ho.add(hands.holdHand.clone());
  R.snack = new T.Group(); up.add(R.snack); R.snack.add(R.mLata = cup.hand.clone(), R.mTaca = cup.maoT.clone(), R.can = cup.can.clone(), R.split = cup.split.clone()); R.snack.visible = false;
  R.spn = spoon.clone(); R.spn.visible = false; up.add(R.spn);
  R.wr = [0, 1, 2, 3, 4].map(() => new T.Object3D()); R.wr[0].position.set(-4.8, -8.8, 12.5); lg.add(R.wr[0]); R.wr[1].position.set(1.5, -7, 14); rh.add(R.wr[1]); R.wr[2].position.set(-4.8, -10.5, 7.5); ho.add(R.wr[2]); R.wr[3].position.set(...CUPW); R.snack.add(R.wr[3]); R.wr[4].position.set(...SPW); R.spn.add(R.wr[4]);
  up.traverse(m => { if (m.isMesh || m.isInstancedMesh) { m.castShadow = true; R.ghosts.push([m, m.material]); } });
  const ghost = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); // na 1ª pessoa o tronco some, mas projeta sombra
  R.fant = ghost; R.setGhost = on => { if (R.gh === on) return; R.gh = on; R.ghosts.forEach(([m, mat]) => { m.material = on ? ghost : mat; }); R.rib.forEach(r => r.mesh.visible = !on); };
  /* fitas soltas nas costas (Verlet) */
    R.rib = (nv ? [[-5, .062, 11], [3.4, .04, 14]] : vid === 'fio' || vid === 'moletom' ? [[0, .014, 27]] : vid === 'maid' ? [[-3, .06, 10, 8, 14.6, .24], [3, .06, 9, 8, 14.6, .24]] : []).map(([x, wd, n, y, z, longe = .17], k) => { const geo = new T.BufferGeometry(), pos = new Float32Array(n * 6), uv = [], ix = []; for (let i = 0; i < n; i++) { uv.push(0, 1 - i / (n - 1), 1, 1 - i / (n - 1)); if (i < n - 1) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(ix); const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: vid === 'maid' ? 0xf1f2ee : nv && !k ? O : L, side: T.DoubleSide, roughness: .55 })); m.frustumCulled = false; m.castShadow = true; return { mesh: m, geo, pos, n, x, wd, y, z, longe, p: null, o: null }; });
  return R;
}
const _r = V3();
function ribbons(dt, t) {
  const naoF = P.sent && !P.sentD?.moto; for (const r of hero.rib) r.mesh.visible = !naoF; if (naoF) { for (const r of hero.rib) r.p = null; return; } // sentado em carro fechado a fita não cabe
  hero.root.getWorldQuaternion(_q); const right = V3(1, 0, 0).applyQuaternion(_q), back = V3(0, 0, 1).applyQuaternion(_q), h = Math.min(dt, .033);
  for (const r of hero.rib) {
    hero.upper.localToWorld(_r.set(r.x, r.y ?? (r.n > 20 ? 30 : 42), r.z ?? (r.n > 20 ? 19 : 14.4))); if (!r.p || r.p[0].distanceTo(_r) > 1.5) { r.p = Array.from({ length: r.n }, (_, i) => _r.clone().addScaledVector(back, i * .02).add(V3(0, -i * .05, 0))); r.o = r.p.map(v => v.clone()); }
    r.p[0].copy(_r); for (let i = 1; i < r.n; i++) { const p = r.p[i], o = r.o[i], w = Math.sin(t * 2.6 + i * .55 + r.x) * .9 + Math.sin(t * 5.1 + i * .9) * .4; const vx = (p.x - o.x) * .965, vy = (p.y - o.y) * .965, vz = (p.z - o.z) * .965; o.copy(p); p.x += vx + (back.x * 1.7 + right.x * w + .9) * h * h; p.y += vy + (-5.2 + w * .8) * h * h; p.z += vz + (back.z * 1.7 + right.z * w) * h * h; }
    for (let k = 0; k < 5; k++) for (let i = 1; i < r.n; i++) { const a = r.p[i - 1], b = r.p[i]; _r.copy(b).sub(a); const d = _r.length() || 1e-4, e = (d - .062) / d; if (i === 1) b.addScaledVector(_r, -e); else { a.addScaledVector(_r, e * .5); b.addScaledVector(_r, -e * .5); } const bd = _d.copy(b).sub(hero.root.position), z = bd.dot(back); if (z < r.longe && b.y > hero.root.position.y + .3) b.addScaledVector(back, r.longe - z); if (b.y < .02) b.y = .02; }
    for (let i = 0; i < r.n; i++) { const p = r.p[i], w = r.wd * (.5 + .1 * Math.sin(i)); r.pos.set([p.x - right.x * w, p.y, p.z - right.z * w, p.x + right.x * w, p.y, p.z + right.z * w], i * 6); }
    r.geo.attributes.position.needsUpdate = true; r.geo.computeVertexNormals();
  }
}
const _a = V3(), _b = V3(), _c = V3(), _d = V3(), _q = new T.Quaternion(), DOWN = V3(0, -1, 0);
function armIK(arm, target) { // ombro -> cotovelo -> pulso, em cm no espaço do tronco
  const L1 = 29 * arm.k, L2 = 24 * arm.k; _a.copy(target).sub(arm.sh); const d = clamp(_a.length(), 8, L1 + L2 - .5); _a.setLength(d);
  const x = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - x * x));
  _b.copy(_a).normalize(); _c.set(arm.s * .75, -1, .15); _c.addScaledVector(_b, -_c.dot(_b)).normalize();
  _d.copy(_b).multiplyScalar(x).addScaledVector(_c, h);
  arm.a.position.copy(arm.sh); arm.a.quaternion.setFromUnitVectors(DOWN, _c.copy(_d).normalize());
  arm.f.position.copy(arm.sh).add(_d); arm.f.quaternion.setFromUnitVectors(DOWN, _c.copy(_a).sub(_d).normalize());
}
function legIK(leg, x, y, z, toe) { // alvo do tornozelo relativo ao quadril
  const L1 = 42, L2 = 40, d = clamp(Math.hypot(y, z), 14, 81.8), a = Math.atan2(z, -y);
  const A = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), B = Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
  leg.th.rotation.set(-a + A, 0, Math.atan2(x, -y)); leg.sh.rotation.x = B - Math.PI; leg.ft.rotation.x = -(leg.th.rotation.x + leg.sh.rotation.x) + toe; leg.ft.rotation.z = -leg.th.rotation.z;
}
