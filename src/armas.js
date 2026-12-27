
/* ============ 11b. ARMAS DE MÃO (faca em pega invertida; espanador e picareta nas skins) ============
   Cabo no eixo Y, polegar para +Y, fio para -Z, antebraço para +Z; cm */
const EF = 5.2, MF = { // materiais comuns a todas
  aco: S1(0x4d5a63, .72, .46), fio: S1(0xe3eaec, .9, .24), dorso: S1(0x39444c, .75, .42), fundo: S1(0x141a1f, .4, .6), guarda: S1(0x8d999f, .85, .34),
  cabo: S1(0xffffff, .05, .78, { map: null }), paraf: S1(0xb9c3c7, .9, .3) };
{ const t = canvasTex(64, 64, g => { g.fillStyle = '#262e34'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#151a1e'; g.lineWidth = 5; for (let i = -64; i <= 128; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64, 64); g.moveTo(i + 64, 0); g.lineTo(i, 64); g.stroke(); } }); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(.5, .5); MF.cabo.map = t; }
function facetas(F, m) { // cada face é uma lista de pontos convexa, no sentido anti-horário visto de fora
  const p = []; for (const f of F) for (let i = 2; i < f.length; i++) p.push(...f[0], ...f[i - 1], ...f[i]); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.computeVertexNormals(); return mesh(g, m);
}
function lamina() { // ponta angulada do Tanto, dorso rebaixado e guarda da Bowie, linhas retas da Utilitária
  const g = new T.Group(), h = .23, D = [[0, 1.75], [12.4, 1.75], [15.2, 1.15], [19, -.55]], R = [[0, -.5], [12.4, -.5], [15.2, -.5], [19, -.55]], E = [[1.1, -1.75], [15.7, -1.75], [19, -.55]], Q = [[1.1, -.5], [15, -.5], [19, -.55]], pt = ([l, z], x) => [x, -l, z], a = [], f = [], d = [];
  for (const s of [1, -1]) { const face = (L, q) => L.push(s > 0 ? q : q.slice().reverse()), e = i => i === 3 ? .02 : h; for (let i = 0; i < 3; i++) face(a, [pt(D[i], s * e(i)), pt(D[i + 1], s * e(i + 1)), pt(R[i + 1], s * e(i + 1)), pt(R[i], s * e(i))]); face(a, [pt([0, -.5], s * h), pt([1.1, -.5], s * h), pt([.75, -1.2], s * h), pt([0, -1.2], s * h)]);
    for (let i = 0; i < 2; i++) face(f, [pt(Q[i], s * h), pt(Q[i + 1], s * (i ? .02 : h)), pt(E[i + 1], 0), pt(E[i], 0)]); }
  for (let i = 0; i < 3; i++) { const e = i === 2 ? .02 : h; d.push([pt(D[i], -h), pt(D[i + 1], -e), pt(D[i + 1], e), pt(D[i], h)]); } d.push([pt([1.1, -.5], h), pt([1.1, -.5], -h), pt([1.1, -1.75], 0)], [pt([.75, -1.2], h), pt([.75, -1.2], -h), pt([1.1, -.5], -h), pt([1.1, -.5], h)], [pt([0, -1.2], h), pt([0, -1.2], -h), pt([.75, -1.2], -h), pt([.75, -1.2], h)]);
  g.add(facetas(a, MF.aco), facetas(f, MF.fio), facetas(d, MF.dorso)); return g;
}
const tintaF = new Map(), tintaM = (c, m = .05, r = .4) => { const k = c + '/' + m + '/' + r; if (!tintaF.has(k)) tintaF.set(k, S1(c, m, r)); return tintaF.get(k); };
function faca(cor, luz) {
  const g = new T.Group(), c = tintaM(cor), l = tintaM(luz, .1, .35), L = lamina(); L.position.y = -EF - .4; g.add(L);
  for (const s of [-1, 1]) { g.add(bx(.03, 7.4, .46, MF.fundo, s * .235, -EF - 6.9, .86), bx(.03, 7, .1, l, s * .245, -EF - 6.9, .86)); const q = facetas([[[0, -.85, .5], [0, -.85, 1.22], [0, -2.1, 1.22], [0, -2.5, .5]]].map(f => s > 0 ? f.reverse() : f), MF.fundo); q.position.set(s * .238, -EF, 0); g.add(q); } // canaleta com a linha de cor e o recorte
  for (let i = 0; i < 5; i++) g.add(bx(.5, .16, .22, MF.fundo, 0, -EF - 1 - i * .42, 1.72));
  g.add(rb(1.9, .95, 5.3, .42, MF.guarda, 0, -EF, -.1), rb(1.7, .2, 4.5, .1, l, 0, -EF + .56, -.05));
  g.add(new T.Mesh(side([[-1.55, -4.5], [-1.4, -2.6], [-1.75, -.9], [-1.4, .9], [-1.7, 2.6], [-1.35, 4.6], [1.45, 4.6], [1.7, 2], [1.5, -1], [1.65, -4.5]], 2.25, .5), MF.cabo));
  for (const y of [-3.6, 3.7]) { const p = cyl2(.34, .34, 2.34, MF.paraf, 0, y, .1); p.rotation.z = Math.PI / 2; g.add(p); const q = cyl2(.15, .15, 2.4, MF.fundo, 0, y, .1); q.rotation.z = Math.PI / 2; g.add(q); }
  g.add(rb(2.5, 1.7, 3.5, .6, c, 0, 5.5, .05), rb(2.56, .24, 2.3, .1, l, 0, 5.75, .05)); return g;
}
function espanador() { // penas soltas de um punho com laço
  const g = new T.Group(), ma = S1(0x8a5a36, 0, .55), la = tintaM(0xff9d1c), br = tintaM(0xf1f2ee, 0, .6), pe = [0x36424f, 0x465563, 0x5a6b79].map(c => new T.MeshStandardMaterial({ color: c, roughness: .85, side: T.DoubleSide }));
  g.add(cyl2(1.35, 1.45, 14, ma, 0, 0, 0), es2(1.75, ma, 0, -7.2, 0), cyl2(1.65, 1.65, .5, la, 0, -5.9, 0), cyl2(2, 1.5, 2.2, br, 0, 6.6, 0), cyl2(2.05, 2.05, .5, la, 0, 7.4, 0)); for (const s of [-1, 1]) { const a = es2(1.05, la, s * 1.7, 7.4, -1.9, 1.25, .8, .35); a.rotation.z = s * .4; g.add(a); } g.add(es2(.5, la, 0, 7.4, -2.1));
  const pena = (R, w) => { const p = [], ix = [], n = 12; for (let i = 0; i <= n; i++) { const u = i / n, q = w * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, u * .88 + .12))), .75) * (1 + (i % 2) * .1); for (const s of [-1, -.5, 0, .5, 1]) p.push(s * q, u * R - Math.abs(s) * R * .035, -u * u * R * .22 + s * s * q * .3); if (i) for (let k = 0; k < 4; k++) { const a = i * 5 + k, b = a - 5; ix.push(b, b + 1, a + 1, b, a + 1, a); } } const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); G.setAttribute('uv', new T.BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); G.setIndex(ix); G.computeVertexNormals(); return G; };
  for (let k = 0; k < 3; k++) { const n = [7, 11, 14][k], G = pena([15, 13.5, 11][k], [1.5, 1.6, 1.6][k]); for (let i = 0; i < n; i++) { const e = new T.Group(), m = mesh(G, pe[(i + k) % 3]); m.rotation.x = -[.12, .42, .78][k] - (i * 7 % 5) * .035; e.rotation.y = i / n * 6.283 + k * .4; e.position.y = 7.4; m.position.z = -.5; m.scale.y = .9 + (i * 13 % 7) * .035; e.add(m); g.add(e); } }
  return g;
}
function picareta() { // bico de um lado, pá do outro, runa no meio
  const g = new T.Group(), ma = S1(AN.CO, 0, .62), co = tintaM(0xb9713a, .8, .38), ac = S1(0x7d8a92, .85, .36), es = S1(AN.F2, .5, .5), lu = new T.MeshBasicMaterial({ color: AN.LU, toneMapped: false });
  g.add(cyl2(1.35, 1.5, 21, ma, 0, 3.6, 0), cyl2(1.65, 1.65, .7, co, 0, -5.6, 0), cyl2(1.8, 1.6, 1.1, es, 0, -7, 0), cyl2(1.55, 1.55, .5, co, 0, 9.6, 0));
  g.add(rb(3.5, 4.4, 4.4, .7, es, 0, 13.4, 0), rb(3.62, .7, 4.5, .2, co, 0, 11.9, 0), rb(3.62, .5, 4.5, .2, co, 0, 15.1, 0));
  const arco = (P, w0, w1) => { const F = [], n = P.length - 1, S = P.map(([z, y, r], i) => { const w = lerp(w0, w1, i / n); return [[-w, y, z], [0, y + r, z], [w, y, z], [0, y - r, z]]; }); for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; F.push([S[i][k], S[i][j], S[i + 1][j], S[i + 1][k]]); } F.push([...S[0]].reverse(), S[n]); return F; };
  const bico = [[-1.8, 13.7, 1.6], [-5, 14, 1.45], [-8.5, 13.4, 1.15], [-11.6, 12, .75], [-14, 10.2, .1]]; g.add(facetas(arco(bico, 1.15, .06), ac)); const pa = [[1.8, 13.7, 1.6], [4.6, 13.8, 1.3], [7.4, 13.3, .8], [9.8, 12.4, .12]]; g.add(facetas(arco(pa, 1.1, 2).map(f => f.slice().reverse()), ac));
  for (const s of [-1, 1]) { const q = mesh(new T.TorusGeometry(.72, .13, 4, 4), lu, s * 1.8, 13.5, 0); q.rotation.y = Math.PI / 2; g.add(q); } return g;
}
const PUL = [1.6, -.4, 10.4], COT = [13, -19, 40]; // pulso e cotovelo
const PF = [[[2.75, 2.75, 1.6], [2.2, 2.6, -1.95], [-.6, 2.55, -2.65], [-2.35, 2.5, -1]], [[3, .95, 1.45], [2.35, .8, -2.3], [-.65, .7, -2.8], [-2.5, .65, -.9]], [[2.85, -.9, 1.8], [2.25, -1.05, -1.95], [-.6, -1.15, -2.65], [-2.45, -1.2, -.8]], [[2.5, -2.65, 2.3], [2.05, -2.8, -1], [-.35, -2.9, -2.4], [-2.1, -2.9, -1]]], MCf = PF.map(q => q[0]); // o polegar fecha por cima do indicador
const punhoG = () => organic([...palmOf(MCf, PUL, K.glove), cap([1.7, 0, 4], [1.7, -.2, 8], 2, 2.1, K.palm, 1), cap([.9, .2, 7.4], [-1.5, 2.4, 4], 1.75, 1.2, K.palm, .8), cap([-1.5, 2.4, 4], [-2.5, 4.2, .6], 1.12, 1, K.glove, .3), cap([-2.5, 4.2, .6], [-1.3, 4.4, -2.5], .98, .84, K.palm, .3), ...PF.flatMap((q, i) => finger(q, [.96, 1, .95, .82][i])), ...knuckles(MCf, [.4, .1, -.25])], .26);
const bracoG = () => organic(forearm(PUL, COT), .42);
const MELC = new Map(), tipoMao = V => V.mod === 'maid' ? 'espanador' : V.mod === 'anao' ? 'picareta' : 'faca', NOMEM = { faca: 'Faca', espanador: 'Espanador', picareta: 'Picareta' };
function armaMao(V) { const t = tipoMao(V), k = t + (t === 'faca' ? V.id : ''); if (!MELC.has(k)) { const c = V.c, g = t === 'faca' ? faca(c.shell, c.lime) : t === 'espanador' ? espanador() : picareta(); fuse(g); MELC.set(k, g); } return MELC.get(k).clone(); }
/* primeira pessoa: o cotovelo fica parado e o antebraço aponta para ele */
const MAO = { g: new T.Group(), braco: new T.Group(), tipo: '' }; MAO.g.visible = false; MAO.g.rotation.order = 'YXZ';
function vesteMao(V) { if (!MAO.g.children.length) { const f = new T.Mesh(punhoG(), luvas[0]), b = new T.Mesh(bracoG(), luvas[1]); b.position.set(-PUL[0], -PUL[1], -PUL[2]); MAO.braco.add(b); MAO.braco.position.set(...PUL); MAO.g.add(f, MAO.braco); } MAO.arma?.removeFromParent(); MAO.g.add(MAO.arma = armaMao(V)); MAO.tipo = tipoMao(V); }
/* terceira pessoa */
function poeMao(h) {
  const d = new T.Group(), e = new T.Group(), f = () => new T.Mesh(punhoG(), luvas[0]); d.add(armaMao(h.V), f()); e.add(f()); e.scale.x = -1; const wd = new T.Object3D(), we = new T.Object3D(); wd.position.set(...PUL); we.position.set(...PUL); d.add(wd); e.add(we); h.gun.add(d); h.upper.add(e); e.rotation.order = 'YXZ';
  for (const g of [d, e]) g.traverse(m => { if (m.isMesh) { m.castShadow = true; h.ghosts?.push([m, m.material]); if (h.gh) m.material = h.fant; } }); return { d, e, wd, we, tipo: tipoMao(h.V) };
}
/* poses: x, y, z, giro x, y, z. Os golpes partem do descanso e voltam para ele */
const GOL = [{ d: .46, h: .13, cd: .4 }, { d: .46, h: .13, cd: .4 }, { d: .98, h: .36, cd: .95 }]; // corte, corte de volta, estocada
const POSE = {
  faca: { p: [5, .2, -5, .7, .2, -1.12], g: [
    [[0, 0], [.07, [8, 5, 5, .5, -.35, -1.35]], [.17, [-12, 1, -9, .2, 1.05, -1.5]], [.26, [-15, -1, -5, .1, 1.3, -1.45]], [.46, 0]],
    [[0, 0], [.07, [-12, 1, 1, .4, 1.15, -.5]], [.17, [8, 3, -10, .5, -.2, -1.2]], [.26, [12, 2, -5, .6, -.55, -1.3]], [.46, 0]],
    [[0, 0], [.24, [2, 7, -9, -.1, .3, -.65]], [.31, [2, 7.5, -8.5, -.14, .3, -.65]], [.4, [-5, 1.5, -20, .95, .45, -.45]], [.56, [-5, 0, -19, 1.05, .45, -.45]], [.98, 0]]] },
  cabo: { p: [6, -4.5, -3, -.42, .25, -.02], g: [
    [[0, 0], [.07, [9, 3, 6, .1, -.35, -.35]], [.17, [-10, -1, -9, -.7, .8, 1.15]], [.26, [-13, -3, -5, -.7, 1, 1.3]], [.46, 0]],
    [[0, 0], [.07, [-11, 1, 2, -.1, .9, 1]], [.17, [7, 0, -10, -.75, -.1, -.65]], [.26, [11, -2, -5, -.7, -.35, -.85]], [.46, 0]],
    [[0, 0], [.24, [3, 7, -3, .55, .15, -.1]], [.31, [3, 7.5, -2.5, .62, .15, -.1]], [.4, [-3, -1, -15, -1.35, .15, .1]], [.56, [-3, -2, -14, -1.45, .15, .1]], [.98, 0]]] } };
const poseGolpe = (T1, G1) => { const q = POSE[T1 === 'faca' ? 'faca' : 'cabo']; if (!G1) return q.p; return kf(G1.t, q.g[G1.k].map(([t, v]) => [t, v || q.p])); };
const EXA = { faca: [[0, 0], [.4, [-1, 5, -4, 1, .1, -1.5]], [1.15, [-1, 5.4, -4, 1.12, .02, -1.56]], [1.65, [-2, -4, -5, .12, 1.15, -2.95]], [2.25, [-2, -3.7, -5, .1, 1.35, -3.02]], [2.75, 0]], cabo: [[0, 0], [.4, [-1, -2, -7, -.1, .9, .1]], [1.05, [-1, -1.7, -7, -.1, 1.1, .1]], [1.6, [-1, -1.6, -7, -.05, -1.6, -.1]], [2.2, [-1, -1.4, -7, -.05, -1.8, -.1]], [2.75, 0]] };
const _ma = V3(), _mb = V3(), _mq = new T.Quaternion(), COT0 = V3(COT[0] - PUL[0], COT[1] - PUL[1], COT[2] - PUL[2]).normalize();
function posaMao() { // chamado depois de mover a mira da arma
  const c = MAO.tipo === 'faca' ? 'faca' : 'cabo', q = W.act === 'examina' ? kf(W.t, EXA[c].map(([t, v]) => [t, v || POSE[c].p])) : poseGolpe(MAO.tipo, W.gol); MAO.g.position.set(q[0], q[1], q[2]); MAO.g.rotation.set(q[3], q[4], q[5]); MAO.g.updateMatrix();
  _ma.set(...PUL).applyMatrix4(MAO.g.matrix); _mb.set(17 + q[0] * .25, -26, 44).sub(_ma).normalize().applyQuaternion(_mq.copy(MAO.g.quaternion).invert()); MAO.braco.quaternion.setFromUnitVectors(COT0, _mb);
}
/* golpe: um leque curto procura alguém ao alcance; se não há ninguém, vale o centro da mira */
function golpear(k) {
  if (P.dead || P.carro || W.act === 'draw' || snacking()) return; if (W.gol) { if (W.gol.t > GOL[W.gol.k].h) W.quer = [k, .22]; return; } if (W.act) W.act = null; if (P.sprint) { keys.ShiftLeft = false; P.sprint = false; }
  if (!k) { W.lado = G.time - (W.ultG || 0) < 1.1 ? 1 - (W.lado || 0) : 0; } W.gol = { k: k ? 2 : W.lado, t: 0, f: false }; W.cd = GOL[W.gol.k].cd; W.ultG = G.time; Snd.play(k ? 'forte' : 'corte', null, 1); env('g', W.gol.k); sp.kickR.v.y += k ? 0 : W.lado ? -1.2 : 1.2;
}
function acertaMao() {
  const k = W.gol.k === 2, mx = k ? 2.5 : 2.3; cam.updateMatrixWorld(); orV.setFromMatrixPosition(cam.matrixWorld); const base = V3(0, 0, -1).transformDirection(cam.matrixWorld); if (P.third) orV.addScaledVector(base, vb.back || 2); let dir = null;
  for (const a of k ? [0, .1, -.1] : [0, .13, -.13, .27, -.27, .4, -.4]) { const d = V3(-Math.sin(a), 0, -Math.cos(a)).transformDirection(cam.matrixWorld), m = Math.min(mx, rayBoxes(orV, d, mx)); if (foes.some(e => !e.dead && e.ray(orV, d, m)) || (N.on && outros().some(r => (!r.P.dead && (MU.pvp || r.lk?.[0]) && (r.lk?.[0]?.[0] === 'd' ? rayDisf(r, orV, d, m) : Foe.prototype.ray.call({ p: V3(r.P.p.x, r.P.p.y - (1.8 - r.P.h), r.P.p.z), yaw: r.P.yaw }, orV, d, m))) || (r.iscaR?.on && Foe.prototype.ray.call({ p: r.iscaR.P.p, yaw: r.iscaR.P.yaw }, orV, d, m))))) { dir = d; break; } }
  sp.cam.v.add(k ? V3(-.42, 0, .06) : V3(-.05, W.lado ? -.16 : .16, W.lado ? .1 : -.1)); shoot(orV, dir || base, mx, k ? 2 : 1); env('w', W.pegou ? 1 : 0, r2(hitP.x), r2(hitP.y), r2(hitP.z)); if (W.pegou) { sp.kickP.v.z += k ? .9 : .4; }
}
const costas = (yaw, d) => (-Math.sin(yaw) * d.x - Math.cos(yaw) * d.z) / (Math.hypot(d.x, d.z) || 1) > .5;
function tickMao(dt) { if (W.quer && (W.quer[1] -= dt) <= 0) W.quer = null; const g = W.gol; if (!g) { if (W.quer && P.arma === 3) { const k = W.quer[0]; W.quer = null; golpear(k); } return; } g.t += dt; if (!g.f && g.t >= GOL[g.k].h) { g.f = true; if (P.arma === 3 && !P.dead) acertaMao(); } if (g.t >= GOL[g.k].d - (W.quer ? .1 : 0)) W.gol = null; }
/* corpo inteiro: mão da faca à frente, a outra de guarda */
const CORPOM = { faca: { p: [13, 37, -27, .35, .3, -.45], g: [[[0, 0], [.07, [25, 40, -14, .3, -.7, -1.2]], [.17, [-6, 38, -40, .1, .9, -1.4]], [.26, [-13, 36, -30, .1, 1.4, -1.4]], [.46, 0]], [[0, 0], [.07, [-10, 38, -26, .2, 1.3, -.9]], [.17, [14, 40, -42, .3, 0, -1.2]], [.26, [25, 40, -26, .3, -.7, -1.2]], [.46, 0]], [[0, 0], [.24, [17, 66, -10, -.5, .2, -.2]], [.31, [17, 67, -8, -.55, .2, -.2]], [.4, [5, 38, -45, 1.15, .1, -.1]], [.56, [5, 35, -43, 1.25, .1, -.1]], [.98, 0]]] },
  cabo: { p: [15, 30, -28, -.45, .2, .2], g: [[[0, 0], [.07, [26, 42, -12, .2, -.6, -.6]], [.17, [-4, 36, -41, -.9, .5, .9]], [.26, [-12, 32, -30, -.9, 1, 1.2]], [.46, 0]], [[0, 0], [.07, [-10, 38, -26, -.4, 1, 1]], [.17, [13, 36, -42, -.9, 0, -.5]], [.26, [24, 34, -26, -.8, -.6, -.9]], [.46, 0]], [[0, 0], [.24, [17, 64, -8, .8, .1, 0]], [.31, [17, 65, -6, .9, .1, 0]], [.4, [5, 34, -45, -1.3, .1, 0]], [.56, [5, 30, -43, -1.4, .1, 0]], [.98, 0]]] } };
function corpoMao(pp, am, st, br) {
  const m = hero.mel, c = CORPOM[m.tipo === 'faca' ? 'faca' : 'cabo'], g = W.gol, q = g ? kf(g.t, c.g[g.k].map(([t, v]) => [t, v || c.p])) : c.p, th = hero.V.th, bal = Math.sin(st) * am * (1 + hv.run * 5), s = Math.sin(pp), co = Math.cos(pp), z = q[2];
  hero.gun.position.set(q[0] + sp.kickP.x.x * 10, q[1] * th + s * -z * .9 + br * .3 + Math.cos(st * 2) * am, z * co - bal * 1.6); hero.gun.rotation.set(q[3] + pp * .9, q[4], q[5], 'YXZ');
  m.e.position.set(-13 + (g ? 2 : 0), 34 * th + s * 18 + br * .3, -24 * co + bal * 1.6 + (g ? 5 : 0)); m.e.rotation.set(.35 + pp * .6, -.45, .25);
}
/* silhuetas da coluna de armas */
const SILH = { pistola: ['0 0 92 26', 'M2 6h32v8H2zM36 3h50q3 0 3 3v8h-4l4 10H73l-3-9H60q0 5-5 5h-6v-6H36z'], faca: ['0 0 92 26', 'M1 9q0-2 2-2h25v2l3-1V4h4v18h-4v-4l-3 1H3q-2 0-2-2zM37 8h40l13 8-9 3H40l-3-2z'], espanador: ['0 0 92 26', 'M1 11h42v5H1zM45 7h5v12h-5zM52 8Q66-2 88 1 80 5 72 7 84 6 91 10q-8 3-18 3 10 1 16 5-9 3-19 0 7 3 9 7-16 1-27-8z'], picareta: ['0 0 92 26', 'M1 11h64v5H1zM67 7h11v12H67zM69 5Q68 2 62 0h12q6 2 6 5zM80 20q-1 4-6 6h-5q3-3 1-6z'] };
