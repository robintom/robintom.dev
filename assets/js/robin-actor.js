// The robin: a sculpted, plumed body, about ninety separate feathers for wings and tail, IK legs, a two-part bill and wet eyes.
class RobinActor {
  constructor(R, { model = 'robin', birds = 1, tubes = 90, lite = false } = {}) {
    this.R = R; this.lite = lite; this.body = R.model(MODELS[model]); this.f = R.feathers(100 * birds + 24); this.tube = R.tubes(tubes); this.eye = R.eyes();
    const loft = (h, up) => (u, v) => { const a = u * Math.PI * 2, k = Math.pow(1 - v, .78), y = Math.sin(a) * h * k; return [v * .50, (up ? Math.max(y, -.004) : Math.min(y, .004)) - (up ? .055 * v * v * v : .0) + (up ? 0 : .012 * v), Math.cos(a) * .088 * k]; };
    this.upper = R.rigid(loft(.088, 1), 20, 18); this.lower = R.rigid(loft(.055, 0), 20, 18);
    const br = lin('#4d4333'), br2 = lin('#3b3326'), edge = lin('#6e6049'), buff = lin('#a08258'), dk = lin('#29231b'), F = this.wing = [];
    // Half-width of the body at a side-view point, so folded feathers lie along it
    const q = (x, y, cx, cy, rx, ry, a) => { const c = Math.cos(a), s = Math.sin(a), X = (x - cx) * c + (y - cy) * s, Y = -(x - cx) * s + (y - cy) * c; return Math.max(0, 1 - (X / rx) ** 2 - (Y / ry) ** 2); };
    const hw = (x, y) => Math.max(.30, Math.sqrt(q(x, y, -.05, -.14, 1.36, 1.08, .576)) * .97, Math.sqrt(q(x, y, .6, .28, .93, .95, 0)) * .87, Math.sqrt(q(x, y, -1.02, -.5, .95, .6, .66)) * .5);
    const S = this.S = [.30, .60, .56], E = [-.30, .04, .55], W = [.14, .08, 1.22], H = [.0, .06, 1.72];
    const add = (r2, t2, off, len2, ro, dO, lenO, w, kind, c, e, wO = w) => {
      const r = [r2[0], r2[1], hw(...r2) + off], t = [t2[0], t2[1], hw(...t2) + off * .9], d = V3.sub(t, r), L = V3.len(d), m = [(r2[0] + t2[0]) / 2, (r2[1] + t2[1]) / 2], g = .06;
      const n = V3.norm([-(hw(m[0] + g, m[1]) - hw(m[0] - g, m[1])) / g / 2, -(hw(m[0], m[1] + g) - hw(m[0], m[1] - g)) / g / 2, 1]);
      const mz = hw(...m) + off - (r[2] + t[2]) / 2; F.push({ r, d: V3.norm(d), L: len2 || L, n, bend: clamp(mz / L, -.02, .09), ro, dO: V3.norm(dO), lenO, w, wO, kind, c, e, s: Math.random() });
    };
    const lp = (a, b, t) => a + (b - a) * t;
    for (let i = 0; i < 9; i++) { const k = i / 8, tip = i < 2 ? [-1.70 - .13 * i, -.86 + .02 * i] : [lp(-1.96, -1.46, (i - 2) / 6), lp(-.80, -.42, (i - 2) / 6)], a = lp(.20, 1.36, Math.pow(k, .8)); add([-.12 - .02 * i, .10 + .035 * i], tip, .02 + .005 * i, 0, V3.mix(H, W, k), [-Math.sin(a), 0, Math.cos(a)], lp(1.42, 1.18, k) - (i === 0 ? .2 : 0), .10, 0, V3.mix(dk, br2, .3), edge, .155); }
    for (let i = 0; i < 6; i++) { const k = i / 5; add([-.16 - .05 * i, .28 + .07 * i], [lp(-1.44, -1.28, k), lp(-.40, -.12, k)], .065 + .006 * i, 0, V3.mix(W, E, k), [-1, 0, lp(.12, -.08, k)], 1.12, .125, 1, br2, edge, .19); }
    for (let i = 0; i < 3; i++) { const k = i / 2; add([-.40 - .02 * i, .58 + .1 * i], [lp(-1.28, -.86, k), lp(-.02, .34, k)], .09 + .01 * i, 0, V3.mix(E, [-.2, .02, .1], k), [-1, 0, -.12], .95, .165, 1, br, edge, .21); }
    for (let i = 0; i < 4; i++) add([.0 - .02 * i, .10 + .04 * i], [-.62 - .04 * i, -.24 + .05 * i], .07 + .008 * i, 0, V3.mix(H, W, i / 3), [-.8, 0, lp(.7, .2, i / 3)], .5, .085, .6, dk, edge, .13);
    const row = (n, a, b, dir, len, off, w, c, e, ox, lo, kind = 1) => { for (let i = 0; i < n; i++) { const k = i / (n - 1), r = [lp(a[0], b[0], k), lp(a[1], b[1], k)], on = k < .45 ? V3.mix(H, W, k / .45) : V3.mix(W, [-.12, .02, .15], (k - .45) / .55); add(r, [r[0] + dir[0] * len, r[1] + dir[1] * len], off + (i % 2) * .008, 0, [on[0] + ox, on[1] + .02 + off * .2, on[2]], [-1, 0, k < .45 ? .55 - k : .05], lo, w, kind, V3.mul(c, .92 + .16 * Math.random()), e, w * 1.55); } };
    row(10, [-.02, .16], [-.36, .86], [-.88, -.47], .66, .10, .135, br, buff, .03, .62);
    row(9, [.10, .24], [-.18, .93], [-.86, -.5], .44, .115, .125, br, edge, .10, .42);
    row(9, [.20, .32], [-.02, .97], [-.84, -.54], .33, .125, .115, V3.mix(br, edge, .12), V3.mix(br, edge, .5), .16, .32);
    row(8, [.30, .42], [.12, .98], [-.80, -.6], .28, .12, .11, V3.mix(br, edge, .2), V3.mix(br, edge, .5), .22, .26);
    this.tail = [...Array(12)].map((_, i) => { const k = i - 5.5, a = Math.abs(k); return { k, a, c: V3.mix(br2, dk, a / 9), s: Math.random() }; });
    this.stats = () => F.length * 2 + 12;
  }
  /* pose: x,y (feet, px) s (px per unit) head{yaw,pitch,roll} heading pitch crouch open flap fan tail puff beak blink air */
  begin() { this.f.count = 0; this.tube.count = 0; }
  draw(p, frame) { this.begin(); const b = this.pose(p); this.R.frame(frame, () => this.paint([b])); return b; }
  pose(p) {
    const R = this.R, H = 1.75, root = M4.chain(M4.t(p.x, p.y, 0), M4.rz(p.roll || 0), M4.s(p.s), M4.ry(p.heading - Math.PI / 2));
    const body = M4.chain(root, M4.t(0, H - p.crouch, 0), M4.at([-.12, -.55, 0], M4.rz(p.pitch)));
    const h = p.head, part = k => M4.chain(M4.ry(h.yaw * k), M4.rz(h.pitch * k), M4.rx(h.roll * k));
    const tuck = p.tuck || 0, neck = M4.chain(body, M4.t(-.10 * tuck, -.16 * tuck, 0), M4.at([.62, .52, 0], part(.38))), head = M4.chain(neck, M4.t(-.12 * tuck, -.12 * tuck, 0), M4.at([1.0, .84, 0], part(.62)));
    const bones = new Float32Array([...body, ...neck, ...head]);
    // wings and tail
    const f = this.f, B = body, both = smooth(p.open), S = this.S;
    for (const side of [1, -1]) {
      const one = (p.wing || 0) * side > 0 ? Math.abs(p.wing) : 0, o = Math.max(both, one * .92), fl = both > one ? p.flap * o : -.62 * one, m = side > 0 ? B : M4.mul(B, M4.s(1, 1, -1)), dro = p.droop || 0;
      for (const q of this.wing) { if (this.lite && q.w < .12 && q.L < .4) continue;
        const z = q.ro[2] / 1.7, an = fl * (.75 + .5 * z), c = Math.cos(an), s = Math.sin(an), rx = v => [v[0], v[1] * c + v[2] * s, -v[1] * s + v[2] * c];
        const roO = V3.add(S, rx([q.ro[0], q.ro[1], q.ro[2]])), dO = rx([q.dO[0], q.dO[1] + .10 * (p.flex || 0), q.dO[2]]), nO = rx([.12, 1, 0]);
        let r = V3.mix(q.r, roO, o), d = V3.norm(V3.mix(q.d, dO, o)), n = V3.norm(V3.mix(q.n, nO, o)); r[2] += Math.sin(o * Math.PI) * .16;
        if (dro) { const w = dro * (1 - o); d = V3.norm([d[0], d[1] - w * .55, d[2] + w * .12]); }
        r = M4.pt(m, r); R.push(f, r, lerp(q.L, q.lenO, o) * p.s, M4.dir(m, d), lerp(q.w, q.wO, o) * p.s, M4.dir(m, n), lerp(q.bend, .03, o), q.c, q.kind, q.e, q.s);
      }
    }
    const tm = M4.chain(B, M4.at([-1.2, -.62, 0], M4.rz(-p.tail))), e = lin('#5f5240');
    for (const t of this.tail) { const a = t.k * lerp(.016, .115, p.fan), d = V3.norm([-.80 * Math.cos(a), -.60 * Math.cos(a), Math.sin(a)]); R.push(f, M4.pt(tm, [-1.28, -.62 - t.a * .012, t.k * .018]), (1.40 - t.a * .012) * p.s, M4.dir(tm, d), .145 * p.s, M4.dir(tm, V3.norm([-.6, .8, 0])), -.015, t.c, .45, e, t.s); }
    // legs
    const T = this.tube, leg = lin('#5a3a2e'), claw = lin('#1d1512'), sc = p.s;
    for (const side of [1, -1]) {
      const air = p.air || 0, hip = M4.pt(body, [-.06, -.95, .34 * side]), foot = air > 0 ? V3.mix(M4.pt(root, [.16, .035, .33 * side]), M4.pt(body, [-.42, -1.32, .26 * side]), air) : M4.pt(root, [.16, .035, .33 * side]);
      const l1 = .42 * sc, l2 = .70 * sc, d = V3.sub(foot, hip), L = clamp(V3.len(d), .2 * sc, (l1 + l2) * .995), u = V3.norm(d), back = M4.dir(root, [-1, 0, 0]), pb = V3.norm(V3.add(back, u, -V3.dot(back, u) / sc)), a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), hh = Math.sqrt(Math.max(0, l1 * l1 - a * a));
      const kn = V3.add(V3.add(hip, u, a), pb, hh); R.push(T, hip, .10 * sc, kn, .042 * sc, leg, .25); R.push(T, kn, .042 * sc, foot, .033 * sc, leg, .35);
      const toe = (ang, len, cu) => { const tm2 = air > 0 ? M4.chain(M4.t(...foot), M4.ry(p.heading - Math.PI / 2), M4.rz(-air * 1.15), M4.s(sc)) : M4.chain(M4.t(...foot), M4.ry(p.heading - Math.PI / 2), M4.s(sc)), c = Math.cos(ang), s = Math.sin(ang), at = (r, y) => M4.pt(tm2, [c * r, y, s * r]); const m = at(len * .5, .035 - air * .03), e2 = at(len, 0 - air * .14), k = at(len + .10, -.045 - air * .12); R.push(T, foot, .034 * sc, m, .028 * sc, leg, .35); R.push(T, m, .028 * sc, e2, .024 * sc, leg, .35); R.push(T, e2, .022 * sc, k, .007 * sc, claw, .7); };
      toe(.0, .40); toe(.42, .32); toe(-.42, .32); toe(Math.PI, .24);
    }
    const eyes = [1, -1].map(s => { const z = V3.norm([.50, .10, s]), x = V3.norm(V3.cross([0, 1, 0], z)), y = V3.cross(z, x); return M4.chain(head, M4.axes(x, y, z, [1.372, 1.088, .392 * s]), M4.s(.128)); });
    const bill = M4.chain(head, M4.t(1.775, .905, 0), M4.rz(-.16)), up = M4.mul(bill, M4.rz(p.beak * .16)), low = M4.mul(bill, M4.rz(-p.beak * .42));
    const tip = M4.pt(bill, [.40, -.01, 0]), across = V3.norm(M4.dir(head, [0, 0, 1])), fwd = V3.norm(M4.dir(head, [1, 0, 0]));
    if (p.carry) this.twig(tip, across, p.s * (p.carry === 1 ? 1 : p.carry), fwd);
    return { bones, eyes, up, low, tip, beak: p.beak, blink: p.blink, puff: p.puff, tint: p.tint, heading: p.heading };
  }
  // A twig held crosswise in the bill
  twig(c, d, s, bend) { const R = this.R, col = lin('#7a5b3c'), a = V3.add(V3.add(c, d, -.78 * s), bend, -.10 * s), b = V3.add(V3.add(c, d, .92 * s), bend, -.06 * s); R.push(this.tube, a, .022 * s, c, .034 * s, col, .1); R.push(this.tube, c, .034 * s, b, .018 * s, col, .1); const j = V3.mix(c, b, .5); R.push(this.tube, j, .022 * s, V3.add(V3.add(j, d, .22 * s), [0, .2 * s, 0], 1), .010 * s, col, .1); }
  paint(birds, extra) {
    const R = this.R, bk = lin('#1e1a18'), bk2 = lin('#3a332f');
    for (const b of birds) R.drawModel(this.body, { uB: b.bones, uPuff: b.puff, uComb: 1.5, uDens: this.lite ? 26 : 34, uTint: b.tint || [1, 1, 1] });
    R.drawInst(this.f); R.drawInst(this.tube); extra?.();
    for (const b of birds) { R.drawRigid(this.upper, { uM: b.up, uCol: bk2, uCol2: bk, uFade: [0, .3], uGloss: 46, uSpec: .5, uSpeck: 0 }); R.drawRigid(this.lower, { uM: b.low, uCol: b.beak > .1 ? lin('#6b3a26') : bk2, uCol2: bk, uFade: [0, .25], uGloss: 46, uSpec: .3, uSpeck: 0 }); }
    for (const b of birds) { b.eyes.forEach((m, i) => { const k = b.blink[i] ?? b.blink, lid = 1.35 - 1.05 * k, dn = -1.35 + 1.69 * k; R.drawEye(this.eye, { uM: m, uIris: [.018, .010, .006], uIris2: [.03, .016, .01], uPupil: [.62, .62, 2, 0], uLidC: lin('#a8602c'), uLid: [lid, dn], uIrisR: 1.05 }); }); }
  }
}
