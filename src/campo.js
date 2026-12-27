/* ============ 6c. MAPA: CAMPO PLANO ============ */
/* --- relevo --- */
const LADO = 460, NC = 210, CEL = LADO / NC, MAR = -999, CH = 6; // CH: altura do chão, igual no mapa todo
const PRACA = [0, 0, 36, CH], PISC = [-80, 38, 25, 17, CH], TORRE = [70, -62, 17, CH], CAD = [-160, -34, 13, CH], PORTAS = [14, 158, 9, CH], RX = 126, RZ = 110;
function estrada(x, z) { const a = Math.atan2(z / RZ, x / RX), k = Math.hypot(x / RX, z / RZ), r = Math.hypot(RX * Math.cos(a), RZ * Math.sin(a)); return { d: Math.abs(k - 1) * r * .97, a }; }
const quad = (x, z, cx, cz, hx0, hz0) => Math.max(Math.abs(x - cx) - hx0, Math.abs(z - cz) - hz0);
const H0 = (x, z) => quad(x, z, PISC[0], PISC[1], PISC[2] - 2.5, PISC[3] - 2.5) < 0 ? CH - 3.8 : CH; // só a piscina é cavada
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

/* --- terreno --- */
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
  const o = new T.Mesh(g, m); o.receiveShadow = true; scene.add(o); { const q = 1400, L = LADO / 2; for (const [x, z, w, d] of [[0, -(q + L) / 2, q * 2, q - L], [0, (q + L) / 2, q * 2, q - L], [-(q + L) / 2, 0, q - L, LADO], [(q + L) / 2, 0, q - L, LADO]]) { const k = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, CH, z), m); k.receiveShadow = true; scene.add(k); fis.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, 1, d / 2).setTranslation(x, CH - 1, z).setCollisionGroups(grp(G1, 0xffff)).setFriction(.9), FIXO); } }
  fis.createCollider(RAPIER.ColliderDesc.trimesh(pos, idx).setCollisionGroups(grp(G1, 0xffff)).setFriction(.9), FIXO);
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

{ /* praça de construção */
  const Y = 6, h = PRACA[2]; bl(0, Y - .6, 0, h * 2, .64, h * 2, MT.ard); for (const s of [-1, 1]) { bl(0, Y - .55, s * h, h * 2 + .8, .66, .4, MT.mos); bl(s * h, Y - .55, 0, .4, .66, h * 2 + .8, MT.mos); }
  const y = Y + .04; bl(-22, y, -28, 16, 5, .4, MT.pet); bl(-29.8, y, -23.6, .4, 5, 8.4, MT.pet); bl(-14.2, y, -23.6, .4, 5, 8.4, MT.pet); bl(-22, y + 5, -23.8, 16.6, .35, 9, MT.mos); for (const q of [-26, -22, -18]) bl(q, y + 4.86, -23.6, 1.6, .1, .3, LP, 0, 0, 0, false); luzes.push([-22, y + 4.4, -23.6]);
  bl(24, y, -26, 14, 3, 11, MT.ame); escada(24, y, -16.4, 4, 3, 4.1, MT.mal, 0); bl(18.2, y + 3, -26, 2.4, 3.2, 11, MT.ame); bl(33.4, y, -4, 1.4, 7, 14, MT.con); bl(33.4, y, 12, 1.4, 4, 8, MT.con); placaTxt(32.68, y + 3.4, -4, -PI / 2, 11, 2.2, 'silêncio');
  bl(-31, y, 8, 5, 1.4, 5, MT.cor); bl(-31, y, 14.5, 5, 2.8, 5, MT.mos); bl(-31, y, 21, 5, 4.2, 5, MT.mal); const rp = bl(8, y + .86, 24, 6, .3, 10, MT.cor, PI / 2, -.24); rp.castShadow = true;
}
{ /* piscinas */
  const [X, Z, a, b, y] = PISC, ix = 20, iz = 12; for (const s of [-1, 1]) { bl(X, 0, Z + s * (iz + (b - iz) / 2), a * 2, y + .05, b - iz, MT.azc); bl(X + s * (ix + (a - ix) / 2), 0, Z, a - ix, y + .05, iz * 2, MT.azc); } bl(X, 0, Z, ix * 2, y - 2.9, iz * 2, MT.azu); bl(X - 14, y - 2.9, Z, 12, 2, iz * 2, MT.azu); for (let i = 0; i < 4; i++) bl(X - 7.6 + i * .8, y - 2.9, Z, .8, 1.6 - i * .4, iz * 2, MT.azu);
  aguas.push({ x0: X - ix, x1: X + ix, z0: Z - iz, z1: Z + iz, y: y - .45 }); const ag = new T.Mesh(new T.PlaneGeometry(ix * 2, iz * 2).rotateX(-PI / 2), new T.MeshStandardMaterial({ color: 0x3fbdb8, transparent: true, opacity: .5, roughness: .06, metalness: .1, depthWrite: false })); ag.position.set(X, y - .45, Z); ag.receiveShadow = true; scene.add(ag);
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
{ /* postes na estrada */
  for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI + .1, x = Math.cos(a) * (RX + 6.2), z = Math.sin(a) * (RZ + 6.2), y = chao(x, z); if (y < .6) continue; cil(x, y - .4, z, .07, .1, 5.4, MT.esc, 8); const b = bl(x - Math.cos(a) * .8, y + 4.86, z - Math.sin(a) * .8, 1.9, .1, .24, MT.esc, -a, 0, 0, false); const l = bl(x - Math.cos(a) * 1.4, y + 4.8, z - Math.sin(a) * 1.4, .8, .07, .2, LP, -a, 0, 0, false); luzes.push([x - Math.cos(a) * 1.4, y + 4.4, z - Math.sin(a) * 1.4]); }
}
/* portas soltas: cada uma leva à sua gêmea */
const corP = [MT.cor, MT.mos, MT.azu, MT.mal, MT.ame, MT.pet], vaoM = new T.MeshBasicMaterial({ color: 0x0d171d, side: T.DoubleSide });
function porta(x, y, z, ry, m) { const e = V3(Math.cos(ry), 0, -Math.sin(ry)), P1 = (k, dy, w, h, d, mt = m) => bl(x + e.x * k, y + dy, z + e.z * k, w, h, d, mt, ry); P1(-.75, 0, .16, 2.5, .34); P1(.75, 0, .16, 2.5, .34); P1(0, 2.5, 1.66, .16, .34); const v = new T.Mesh(new T.PlaneGeometry(1.36, 2.5), vaoM); v.position.set(x, y + 1.25, z); v.rotation.y = ry; scene.add(v); const f = new T.Mesh(new T.BoxGeometry(1.3, 2.4, .07), m); const n = V3(Math.sin(ry), 0, Math.cos(ry)); f.position.set(x - e.x * 1.0 + n.x * .72, y + 1.22, z - e.z * 1.0 + n.z * .72); f.rotation.y = ry + 1.15 + PI; cena.add(f); portas.push({ x, y, z, ry, n, i: portas.length }); }
{ const [X, Z, , Y] = PORTAS; for (let i = 0; i < 4; i++) { const a = PI + (i + .5) / 4 * PI; porta(X + Math.cos(a) * -6.4, Y + .02, Z + Math.sin(a) * -5.4 - 0, Math.atan2(Math.cos(a) * 6.4, Math.sin(a) * 5.4), corP[i]); }
  porta(-6, 6.06, -33, 0, corP[0]); porta(PISC[0] - 23.2, CH + .02, PISC[1], PI / 2, corP[1]); porta(TORRE[0] + 5, TORRE[3] + 21.7, TORRE[1] + 3, 0, corP[2]); porta(CAD[0], CAD[3] + 7.82, CAD[1] - 2, 0, corP[3]); }
function atravessa() { // passou pelo vão: sai pela gêmea
  if (P.porta > 0) { P.porta -= 1 / 60; return; } for (const d of portas) { const dx = P.p.x - d.x, dz = P.p.z - d.z; if (Math.abs(dx) > 1.6 || Math.abs(dz) > 1.6 || Math.abs(P.p.y - d.y) > 1.4) continue; const f = dx * d.n.x + dz * d.n.z, l = dx * Math.cos(d.ry) - dz * Math.sin(d.ry); if (Math.abs(l) < .62 && Math.abs(f) < .16) { const o = portas[(d.i + 4) % 8]; P.p.set(o.x + o.n.x * .75, o.y + .1, o.z + o.n.z * .75); P.pp.copy(P.p); const s = Math.hypot(P.v.x, P.v.z); P.yaw = o.ry + PI; P.v.set(o.n.x * s, 0, o.n.z * s); P.porta = .6; P.caps.setTranslation({ x: P.p.x, y: P.p.y + .9, z: P.p.z }, true); Snd.play('boost', null, .5); return; } }
}
fuse(cena); cena.children.forEach(o => { o.castShadow = o.receiveShadow = true; });

/* --- plantas e pedras --- */
{
  const M4 = new T.Matrix4(), q = new T.Quaternion(), c = new T.Color(), livre = (x, z) => pele(x, z) > .92 && estrada(x, z).d > 8 && Math.hypot(x - PORTAS[0], z - PORTAS[1]) > 14 && Math.hypot(x - CAD[0], z - CAD[1]) > 16 && Math.hypot(x - 84, z - 50) > 24 && Math.abs(x - trilha(z)) > 4;
  const A = []; for (let i = 0, k = 0; i < 6000 && A.length < 230; i++) { const x = (hsh(i, 11) - .5) * 400, z = (hsh(i, 23) - .5) * 400; if (!livre(x, z) || vn(x * .025 + 50, z * .025) < .53 || A.some(a => Math.hypot(a[0] - x, a[1] - z) < 4.6)) continue; A.push([x, z, .8 + hsh(i, 5) * .75, hsh(i, 8) < .24]); }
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
  const Rk = []; for (let i = 0; i < 4000 && Rk.length < 16; i++) { const x = (hsh(i, 61) - .5) * 410, z = (hsh(i, 67) - .5) * 410, y = chao(x, z); if (livre(x, z) && hsh(i, 3) < .06) if (quad(x, z, PISC[0], PISC[1], 30, 22) > 0 && estrada(x, z).d > 9 ) Rk.push([x, y, z, .6 + hsh(i, 9) * 1.7]); } const pg = new T.IcosahedronGeometry(1, 1); { const p = pg.attributes.position; for (let i = 0; i < p.count; i++) { const k = .82 + hsh(Math.round(p.getX(i) * 9), Math.round(p.getY(i) * 9) + Math.round(p.getZ(i) * 9) * 3) * .34; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .72, p.getZ(i) * k); } pg.computeVertexNormals(); }
  const pd = new T.InstancedMesh(pg, new T.MeshStandardMaterial({ color: 0x7d8290, roughness: .9 }), Rk.length); Rk.forEach(([x, y, z, s], i) => { pd.setMatrixAt(i, M4.compose(V3(x, y + s * .15, z), q.setFromAxisAngle(V3(0, 1, 0), i), V3(s, s, s))); colFixo(RAPIER.ColliderDesc.ball(s * .78), x, y + s * .05, z); }); pd.castShadow = pd.receiveShadow = true; pd.computeBoundingSphere(); scene.add(pd);
}
fis.step(); hora('dia');
const MAPA = { nasce: [-3, 15], menu: [7, 47], abismo: -100, coisas: [['carrao', -22, 7.2, -23.6, Math.PI], ['kart', -3, 6.6, 28.6, -Math.PI / 2], ['pato', PISC[0] + 8, 6.4, PISC[1], .7], ['praia', PISC[0] + 3, 6.6, PISC[1] + 5, 0], ['praia', 6, 6.6, 6, 0], ['caixote', 12, 6.6, -12, 0], ['caixote', 13.1, 6.6, -12.1, .1], ['caixote', 12.5, 7.7, -12, .05], ['barril', 16, 6.7, -11, 0], ['trampolim', CAD[0] + 14, CAD[3] + .3, CAD[1] + 4, 0], ['jangada', PISC[0] + 12, 6.4, PISC[1] - 6, .2], ['sofa', -24, 6.6, -26, Math.PI], ['cubao', 20, 7.1, 8, .3], ['banana', 2, 6.4, -9, .6]] };
