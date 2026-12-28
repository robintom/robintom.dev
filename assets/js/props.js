// Things a robin might take from a developer's desk. Built from simple solids in code, so there is no model file to download.
// Units: about 1 across. Each vertex: position, normal, colour, gloss, metal.
const PROP_KEYS = ['cable', 'keycap', 'duck', 'mug', 'camera'];
class Solid {
  constructor() { this.v = []; this.i = []; this.M = M4.id(); }
  at(...m) { this.M = M4.chain(...m); return this; }
  mat(hex, gloss = .3, metal = 0) { this.c = [...lin(hex), gloss, metal]; return this; }
  vert(p, n) { this.v.push(...M4.pt(this.M, p), ...V3.norm(M4.dir(this.M, n)), ...this.c); return this.v.length / 11 - 1; }
  sheet(nu, nv, f) { const o = this.v.length / 11; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) this.vert(...f(i / nu, j / nv)); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = o + j * (nu + 1) + i; this.i.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1); } return this; }
  // Box with rounded edges. taper narrows it towards the top.
  box(w, h, d, r, taper = 0) {
    const H = [w / 2, h / 2, d / 2], ax = H.map(a => [-a, -a + r * .3, -a + r * .65, -a + r, 0, a - r, a - r * .65, a - r * .3, a]);
    for (let a = 0; a < 3; a++) for (const s of [-1, 1]) { const b = (a + 1) % 3, c = (a + 2) % 3; this.sheet(8, 8, (u, v) => { const p = []; p[a] = s * H[a]; p[b] = ax[b][Math.round(u * 8)]; p[c] = ax[c][Math.round(v * 8)]; const q = p.map((x, i) => clamp(x, -(H[i] - r), H[i] - r)), n = V3.norm(V3.sub(p, q)), o = V3.add(q, n, r), k = 1 - taper * (o[1] / h + .5); return [[o[0] * k, o[1], o[2] * k], [n[0], n[1] + (Math.abs(n[1]) < .5 ? taper * .6 : 0), n[2]]]; }); } return this; }
  // Solid of revolution about y. Corners sharper than about 35 degrees stay crisp.
  lathe(P, seg = 30) {
    const N = P.slice(1).map((p, i) => V3.norm([p[1] - P[i][1], -(p[0] - P[i][0]), 0]));
    N.forEach((n, i) => { const soft = m => m && V3.dot(m, n) > .8 ? V3.norm(V3.add(m, n)) : n, a = soft(N[i - 1]), b = soft(N[i + 1]); this.sheet(seg, 1, (u, v) => { const t = u * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), p = P[i + Math.round(v)], m = v < .5 ? a : b; return [[p[0] * c, p[1], p[0] * s], [m[0] * c, m[1], m[0] * s]]; }); }); return this; }
  ball(rx, ry = rx, rz = rx, f) { return this.sheet(22, 14, (u, v) => { const a = u * Math.PI * 2, b = v * Math.PI, d = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)], p = [d[0] * rx, d[1] * ry, d[2] * rz]; return [f ? f(p) : p, [d[0] / rx, d[1] / ry, d[2] / rz]]; }); }
  tube(P, r, seg = 9, closed = false) {
    const n = P.length; let U = [0, 0, 1]; const F = P.map((p, i) => { const T = V3.norm(V3.sub(P[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], P[closed ? (i + n - 1) % n : Math.max(0, i - 1)])); U = V3.norm(V3.add(U, T, -V3.dot(U, T) + 1e-4)); return [p, U, V3.cross(T, U)]; });
    this.sheet(seg, n - 1, (u, v) => { const [p, a, b] = F[Math.round(v * (n - 1))], t = u * Math.PI * 2, d = V3.add(V3.mul(a, Math.cos(t)), b, Math.sin(t)); return [V3.add(p, d, r), d]; }); if (!closed) for (const e of [0, n - 1]) { const M = this.M; this.M = M4.mul(M, M4.t(...P[e])); this.ball(r); this.M = M; } return this; }
}
const curve = (P, n) => { const o = [], N = P.length - 1; for (let i = 0; i <= n; i++) { const t = i / n * N, k = Math.min(N - 1, Math.floor(t)), f = t - k, a = P[Math.max(0, k - 1)], b = P[k], c = P[k + 1], d = P[Math.min(N, k + 2)]; o.push([0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * f * f + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * f * f * f))); } return o; };
const T = M4.t, RX = M4.rx, RY = M4.ry, RZ = M4.rz;
const PROPS = {
  // grab: where a bill holds it; hang: how it sits while held; size: px on a full-size nest; slot: resting place [x,y,z] in nest radii and [rx,ry,rz]
  cable: { size: 58, grab: [0, .50, 0], hang: [0, .5, 0], slot: [[-.60, .70, .40], [-.95, .2, .35]], note: 'That is a USB-C cable.',
    make(s) { s.mat('#e2dfd8', .35); const P = []; for (let i = 0; i <= 74; i++) { const t = i / 74 * Math.PI * 2 * 2.6 - 1.2, r = .40 + .045 * Math.sin(t * .8) + .02 * Math.cos(t * 2.3); P.push([Math.cos(t) * r, Math.sin(t) * r * .96, .075 * Math.sin(t * .47 + 1) + (i / 74 - .5) * .10]); } const e = P[P.length - 1], b = P[0]; const dir = (p, q) => V3.norm(V3.sub(p, q)), da = dir(b, P[2]), dz = dir(e, P[P.length - 3]), A = [V3.add(V3.add(b, da, .30), [.10, -.07, .05]), V3.add(b, da, .14)], Z = [V3.add(e, dz, .14), V3.add(V3.add(e, dz, .30), [-.08, -.08, .04])]; const Q = curve([...A, ...P, ...Z], 190); s.at(T(0, 0, 0)).tube(Q, .030, 9);
      for (const [p, q] of [[Q[0], Q[5]], [Q[190], Q[185]]]) { const d = V3.norm(V3.sub(p, q)), R = M4.arc([0, 1, 0], d); s.mat('#f0eee9', .5).at(T(...V3.add(p, d, .10)), R).box(.135, .22, .075, .034); s.mat('#8f9296', .3).at(T(...V3.add(p, d, -.02)), R).lathe([[.030, -.07], [.044, 0], [.050, .05]], 16); s.mat('#c9ccd0', .9, 1).at(T(...V3.add(p, d, .265)), R).box(.098, .12, .038, .018); s.mat('#17181a', .2).at(T(...V3.add(p, d, .3262)), R).box(.066, .004, .016, .0019); } } },
  keycap: { size: 40, grab: [-.36, .22, .3], hang: [.75, .45, .25], slot: [[.08, .60, .56], [.62, -.30, -.12]], note: 'There goes the Esc key.',
    make(s) { s.mat('#3b3e43', .5).at(M4.id()).box(1, .60, 1, .09, .24); // darker underside, and the legend as raised strokes
      s.mat('#17181a', .1).at(T(0, -.302, 0)).box(.84, .012, .84, .005);
      const arc = (cx, a0, a1, rx, rz, cz = 0) => { const o = []; for (let i = 0; i <= 14; i++) { const a = lerp(a0, a1, i / 14); o.push([cx + Math.cos(a) * rx, 0, cz - Math.sin(a) * rz]); } return o; }; s.mat('#ffffff', .3).at(T(0, .303, .01), M4.s(1, .5, 1)); const w = .021;
      s.tube([[-.265, 0, 0], ...arc(-.175, 0, Math.PI * 1.72, .088, .088)].slice(0), w, 6); s.tube([...arc(0, .35, Math.PI * 1.05, .066, .046, -.043), ...arc(0, Math.PI * .5, -Math.PI * .86, .070, .048, .043)], w, 6); s.tube(arc(.180, .85, Math.PI * 1.73, .088, .088), w, 6); } },
  duck: { size: 56, grab: [.10, .60, 0], hang: [0, .55, -.1], slot: [[-.40, .98, .02], [.05, .55, .10]], note: 'Someone brought a rubber duck.',
    make(s) { s.mat('#ee9f0c', .62).at(T(-.04, -.20, 0)).ball(.46, .33, .36, p => { const k = Math.max(0, -p[0] - .12); return [p[0] - k * .12, p[1] + k * k * 1.5 + (p[1] < -.2 ? (-.2 - p[1]) * .6 : 0), p[2] * (1 - k * .75)]; }); s.at(T(.20, .22, 0)).ball(.265, .26, .25); s.at(T(.14, .02, 0)).ball(.20, .13, .19);
      for (const z of [1, -1]) { s.mat('#de8d08', .6).at(T(-.10, -.13, .315 * z), RZ(.28), RY(-.12 * z)).ball(.25, .15, .075, p => [p[0], p[1] + Math.max(0, -p[0]) * .22, p[2]]); s.mat('#15110d', .95).at(T(.345, .285, .155 * z)).ball(.044, .054, .040); s.mat('#ffffff', .2).at(T(.374, .305, .178 * z)).ball(.013); }
      s.mat('#e2611a', .6).at(T(.47, .205, 0), RZ(.12)).ball(.125, .036, .125, p => [p[0], p[1] + p[0] * p[0] * 1.4, p[2] * (1 - Math.max(0, p[0]) * 1.4)]); s.at(T(.455, .165, 0), RZ(-.10)).ball(.10, .028, .10); } },
  mug: { size: 52, grab: [.52, .14, 0], hang: [0, 0, .5], slot: [[.68, .84, .16], [.12, .5, -.34]], note: 'And a mug, with the coffee in it.',
    make(s) { s.mat('#ece7dd', .75).at(M4.id()).lathe([[0, -.42], [.27, -.42], [.31, -.38], [.335, -.25], [.335, .40], [.328, .425], [.308, .425], [.300, .40], [.300, .22]], 36); s.mat('#c4400a', .7).lathe([[.3365, -.10], [.3375, -.095], [.3375, .055], [.3365, .06]], 36); s.mat('#2a1409', .92).lathe([[.301, .285], [.29, .280], [0, .280]], 30); s.mat('#7a4a25', .6).lathe([[.301, .287], [.283, .2815]], 30); s.mat('#ece7dd', .75).tube(curve([[.30, .27, 0], [.44, .27, 0], [.54, .15, 0], [.53, -.04, 0], [.42, -.17, 0], [.30, -.19, 0]], 22), .046, 10); } },
  camera: { size: 78, grab: [0, .34, 0], hang: [.10, .30, 0], two: true, slot: [[.14, 1.10, -.42], [-.10, -.12, .07]], note: 'That took two of them.',
    make(s) { const I = M4.id(); s.mat('#26272a', .22).at(T(0, -.06, 0)).box(1.06, .46, .28, .055); s.mat('#c3c5c8', .62, .75).at(T(0, .205, 0)).box(1.06, .15, .27, .045); s.at(T(0, -.305, 0)).box(1.05, .07, .27, .03); // two-tone body
      s.mat('#2b2c30', .2).at(T(-.43, -.05, .13)).box(.17, .42, .12, .055); s.mat('#c3c5c8', .62, .75).at(T(.02, .305, -.01)).box(.32, .14, .22, .05); s.mat('#0c0d10', .95).at(T(.02, .305, .102)).box(.20, .072, .02, .008); // grip and finder
      const L = [T(.09, -.035, .13), RX(Math.PI / 2)]; s.mat('#b9bbbf', .75, .9).at(...L).lathe([[.265, 0], [.265, .045], [.25, .055]], 36); s.mat('#1b1c1f', .35).lathe([[.235, .05], [.235, .13], [.228, .137]], 36); s.mat('#3a3b40', .25); for (let k = 0; k < 4; k++) s.lathe([[.228, .145 + k * .028], [.236, .150 + k * .028], [.236, .164 + k * .028], [.228, .169 + k * .028]], 36); s.mat('#c4400a', .5).lathe([[.229, .262], [.2295, .275]], 36); s.mat('#1b1c1f', .4).lathe([[.229, .255], [.225, .32], [.205, .325], [.17, .27]], 36); s.mat('#16102e', 1).lathe([[.172, .272], [.13, .292], [.07, .304], [0, .308]], 32);
      s.mat('#d4d6d9', .8, .9).at(T(-.36, .30, .02)).lathe([[.062, -.03], [.062, .022], [.052, .032], [0, .032]], 24); s.mat('#c4400a', .6).at(T(-.36, .335, .02)).lathe([[.028, -.01], [.028, .01], [0, .013]], 16); s.mat('#9b9da1', .7, .9).at(T(.36, .30, .0)).lathe([[.088, -.03], [.088, .035], [.080, .044], [0, .044]], 26); s.mat('#8f9195', .7, .9).at(T(.21, .295, .03)).lathe([[.045, -.03], [.045, .015], [0, .018]], 18);
      s.mat('#e9ecf0', .9).at(T(-.24, .215, .136)).box(.13, .055, .012, .005); for (const x of [-1, 1]) s.mat('#a9abaf', .8, .9).at(T(.545 * x, .20, 0), RY(Math.PI / 2)).tube(Array.from({ length: 13 }, (_, i) => [Math.cos(i / 12 * 6.2832) * .035, Math.sin(i / 12 * 6.2832) * .035, 0]), .010, 6); void I; } },
};
// Shared shading: a soft window of light, a dim side strip, and a little of the room
Renderer.prototype.props = function () {
  const gl = this.gl; this.prog('prop', `
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 c; layout(location=3) in vec2 g; uniform mat4 uM; out vec3 vW,vN,vC; out vec2 vG; void main(){vec4 w=uM*vec4(p,1.);vW=w.xyz;vN=mat3(uM)*n;vC=c;vG=g;gl_Position=(uDepth>.5?uLP:uVP)*w;}`, `
in vec3 vN,vC; in vec2 vG; void main(){if(uDepth>.5){o=vec4(1);return;} vec3 n=normalize(vN),v=normalize(uEye-vW); if(dot(n,v)<0.)n=-n; float sh=shadow(n),g=vG.x,m=vG.y; vec3 R=reflect(-v,n); float w=mix(.34,.05,g);
 float a=smoothstep(.90-w,.90+w*.5,dot(R,normalize(vec3(-.48,.68,.55)))),b=smoothstep(.93-w,.95+w*.4,dot(R,normalize(vec3(.86,.10,.42)))); vec3 env=uKeyC*(a*.95*mix(.35,1.,sh)+b*.22)+mix(uGround,uSky,R.y*.5+.5)*mix(.35,.9,m); float f=.04+.96*pow(1.-max(dot(n,v),0.),5.); vec3 F=mix(vec3(f*g+.03*g),vC*1.05+.25*f,m);
 o=tone(light(n,v,vC*(1.-m*.85),.9,sh,.18,30.,0.)+env*F);}`);
  const S = [3, 3, 3, 2], out = {}; for (const k of PROP_KEYS) { const s = new Solid(); PROPS[k].make(s); let o = 0; const at = S.map((n, i) => { const a = [i, n, gl.FLOAT, false, 44, o]; o += n * 4; return a; }); out[k] = { vao: this.vao([[this.buf(new Float32Array(s.v)), at]], this.buf(new Uint16Array(s.i), gl.ELEMENT_ARRAY_BUFFER)), n: s.i.length }; } return out;
};
Renderer.prototype.drawProp = function (q, M) { this.use('prop', { uM: M }); this.gl.bindVertexArray(q.vao); this.gl.drawElements(this.gl.TRIANGLES, q.n, this.gl.UNSIGNED_SHORT, 0); };
