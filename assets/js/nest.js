// "Build it": one robin fetches a twig and asks three friends to help. They bring twigs, and half of a developer's desk.
// It is the Source Wars post acted out: send helpers to explore, throw out what doesn't belong, keep one result.
const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;

class Nest {
  constructor(R) { this.set(R); }
  set(rad) {
    this.R = rad; const r = rng(4021), T = this.twigs = [], cols = ['#6b4f34', '#7d6143', '#594029', '#8b7150', '#4c3826', '#97805d'].map(lin), moss = ['#454b2a', '#555a33'].map(lin), straw = ['#a8905f', '#b9a273'].map(lin), H = this.H = rad * .60, tilt = .40, c = Math.cos(tilt), s = Math.sin(tilt), N = 250;
    for (let i = 0; i < N; i++) {
      const lining = i > N * .86, h = lining ? .55 + r() * .4 : Math.pow(i / (N * .86), .85) * .94 + r() * .06, a = r() * 6.2832, wall = lining ? .60 + r() * .10 : (.70 + .30 * Math.sqrt(h)) * (.86 + r() * .16), span = (lining ? .9 : .55 + r() * .75) * (r() < .5 ? -1 : 1), stray = !lining && r() < .14 ? .16 + r() * .16 : 0, rise = (r() - .5) * .34, kind = r();
      const col = lining ? straw[i % 2] : kind < .10 ? moss[i % 2] : kind < .2 ? straw[i % 2] : cols[Math.floor(r() * cols.length)], w = (lining ? .012 : kind < .10 ? .030 : .017 + r() * .016) * rad, pts = [];
      for (let j = 0; j < 4; j++) { const k = j / 3 - .5, an = a + span * k, rr = rad * (wall + stray * Math.max(0, k) * 2 + .05 * k * k), y = H * (h + rise * k) + (j === 3 ? stray * rad * .4 : 0), x = Math.cos(an) * rr, z = Math.sin(an) * rr * .92; pts.push([x, y * c - z * s + rad * s * .62, y * s + z * c]); }
      T.push({ pts, col, w, back: pts[1][2] + pts[2][2] < rad * .10, mid: pts[1] });
    }
    this.count = 0;
  }
  push(R, q, layer, ox = 0, oy = 0) { const o = [ox, oy, 0]; for (let i = 0; i < Math.min(this.count, this.twigs.length); i++) { const t = this.twigs[i]; if (layer && (layer === 'back') !== t.back) continue; for (let j = 0; j < 3; j++) R.push(q, V3.add(t.pts[j], o), t.w * (j === 0 ? .7 : 1), V3.add(t.pts[j + 1], o), t.w * (j === 2 ? .5 : 1), t.col, .04); } }
}

const ROT = r => M4.chain(M4.rz(r[2]), M4.ry(r[1]), M4.rx(r[0]));
class Story {
  /* w: { root, bird, nest, nestSpot, inNest, home(), rim(side), seats(), say, night, wood, depth(), snapNest, done } */
  constructor(w) {
    this.w = w; this.t = 0; this.wait = 0; this.freeze = 0; this.over = this.inside = false; this.flock = []; this.items = []; this.fall = []; this.bits = []; this.landed = 0; this.small = innerWidth < 640;
    this.late = w.late(); this.jobs = this.late ? ['twig', 'cable', 'twig', 'keycap', 'duck', 'mug', 'camera'] : ['twig', 'cable', 'twig', 'keycap', 'twig', 'duck', 'mug', 'twig', 'camera']; this.trips = this.jobs.filter(j => j === 'twig').length;
    this.cv = document.createElement('canvas'); this.cv.className = 'flock'; this.cv.setAttribute('aria-hidden', 'true'); w.root.append(this.cv); this.gen = this.tale();
  }
  edge(side, up = 0) { const W = this.w.root.clientWidth, y = this.w.nestSpot.at()[1]; return { at: () => [side > 0 ? W + 150 : -150, y - 60 - up] }; }
  warm() { // Set up the second canvas while the first robin is off the page, so nobody sees the hitch
    if (this.R || !MODELS.robinlo) return; const R = this.R = new Renderer(this.cv); R.eye = [0, 0, 4000]; this.A = new RobinActor(R, { model: 'robinlo', birds: 3, tubes: 260, lite: true }); this.B = new RobinActor(R); this.nq = R.tubes(800); this.P = R.props(); this.egg = eggMesh(R); }
  *tale() {
    const { w } = this, b = w.bird, nest = w.nest, N = nest.twigs.length;
    if (this.late) { w.say(`It’s ${Sky.clock}. Fine.`); yield .5; b.yawn = 1.15; yield 1.5; }
    w.say('Sending one robin out.'); b.go(this.edge(1, 20), { quick: 1.3 }); Sound.wings(); yield () => !b.fly; loadModel('robinlo'); yield .15; yield () => MODELS.robinlo; this.warm(); yield .1;
    [b.X, b.Y] = this.edge(-1, 60).at(); b.carry = 1; b.go(w.rim(-1), { quick: 1.15 }); yield () => !b.fly; yield .25; b.peck = 1; yield .22; b.carry = 0; this.drop(b.X + 30, b.Y - 6, 12); b.peck = 0; w.say('It came back with one twig.'); yield 1.0;
    b.go(w.home()); yield () => !b.fly; b.hd.to = .1; yield .35; w.say(this.late ? 'Waking two friends.' : 'Asking three friends to help.'); b.singing = .7; Sound.note(4200, 5600, .11, .08); Sound.note(5400, 3900, .16, .08, .16); yield .7;
    for (let i = 0; i < (this.late ? 2 : 3); i++) { const h = new Bird(); h.lid = this.late ? .34 : 0; h.sc = b.sc * [.80, .70, .75][i]; h.tint = [[1, 1, 1], [1.1, 1.05, 1.08], [.92, .9, .92]][i]; h.idle = -.45 * i; [h.X, h.Y] = this.edge(i % 2 ? 1 : -1, 30 * i).at(); this.flock.push(h); }
    // Each friend makes a few trips. The camera needs two of them.
    while (this.jobs.length || this.flock.some(h => h.cargo || h.busy) || this.items.some(o => o.fall) || this.fall.length) {
      for (const h of this.flock) { if (!(h.idle > .12) || !this.jobs.length) continue; if (this.jobs[0] !== 'camera') this.send(h, this.jobs.shift()); else { const two = this.flock.filter(q => q.idle > .12); if (two.length > 1) this.send(two[0], this.jobs.shift(), two[1]); } }
      if (this.landed > 2) b.fluff = .12; yield 0; }
    yield .8; this.freeze = 1; b.fluff = 0; b.hd.to = -.25; b.singing = .9; Sound.whistle(); w.say(this.late ? 'Shh. That’s enough.' : 'OK, that’s enough.'); yield 1.2;
    this.leave(); for (let i = 0; i < 5; i++) this.feather(); yield .9; yield () => !this.flock.length;
    // Clear the desk out of the nest, one thing at a time, from whichever side is nearer
    w.say('Nice, but it’s a nest.'); this.inside = true; let side = 0;
    for (const k of ['cable', 'duck', 'keycap', 'mug', 'camera']) { const o = this.items.find(o => o.k === k); if (!o) continue;
      const sd = o.p[0] < 0 ? -1 : 1, heavy = o.k === 'camera'; if (sd !== side) { side = sd; b.go(w.lip(sd)); yield () => !b.fly; yield .22; }
      b.hd.to = -sd * 1.05; yield .10; b.peck = 1; yield .20; o.by = b; o.grab = 0; Sound.chirp(.03); b.peck = 0;
      if (heavy) { b.haul = -.30; yield .22; b.haul = .12; yield .28; b.haul = -.30; yield .2; } // it takes two goes
      b.haul = .34; yield heavy ? .30 : .20; b.hd.to = sd * 1.1; b.open.v = heavy ? 9 : 3; yield heavy ? .20 : .14; this.toss(o, sd, heavy ? .8 : 1); b.haul = 0; Sound.wings(.02, 2); yield .32;
    }
    yield .15; b.go(w.inNest); yield () => !b.fly; w.say('Making it fit.');
    while (nest.count < N) { nest.count = Math.min(N, nest.count + 14); Sound.knock(nest.count / N); b.cr.v = 3; b.hd.to = -b.hd.to; yield .13; }
    b.low.to = .34; b.fluff = .30; yield .5; b.hd.to = .35; yield 1.5; b.low.to = 0; b.fluff = 0; yield .2; this.finish(true);
  }
  leave() { this.freeze = 2; this.flock.forEach((h, i) => { h.last = 1; h.go2 = .05 + i * .16; }); Sound.wings(.08, 9); Sound.wings(.06, 9); }
  // One trip: in with something, let go over the nest, then sit on a letter for a moment or go straight back out
  send(h, job, mate) {
    const { w } = this, [nx, ny] = w.nestSpot.at(), R = w.nest.R, side = h.X < nx ? -1 : 1, item = PROPS[job]; h.idle = undefined; h.cargo = job; h.busy = 1; [h.X, h.Y] = this.edge(side, 20 + Math.random() * 90).at(); let o = null;
    if (item) { o = { k: job, by: h, by2: mate, p: [0, 0, 0], r: [...item.hang], sw: new Spring(0, .55, .25), vx: 0, s: item.size * R / 78 * (this.small ? 1.18 : 1) }; this.items.push(o); } else h.carry = 1.25;
    const over = [nx + (o ? item.slot[0][0] * R * .8 : (Math.random() - .5) * R * .6), ny - R * (o ? this.small ? 2.3 : 1.95 : 1.45)], slow = job === 'camera' ? .80 : 1.1;
    const after = q => () => { if (q === h) { if (o) { o.by = o.by2 = null; o.fall = { t: 0, p: [...o.p], r: [o.r[0], o.r[1], o.r[2]] }; } else { h.carry = 0; for (let i = 0; i < 3; i++) this.drop(h.X + (i - 1) * 9, h.Y - h.sc, Math.ceil((w.nest.twigs.length * .80 - 12) / this.trips / 3), i * .09); } } q.cargo = null; this.rest(q); };
    if (mate) { const dx = 104 * side * (this.small ? .74 : 1) * -1; mate.idle = undefined; mate.cargo = job; mate.busy = 1; mate.X = h.X - dx; mate.Y = h.Y; const t2 = [over[0] - dx / 2, over[1]], t1 = [over[0] + dx / 2, over[1]]; h.go({ at: () => t1 }, { through: true, quick: slow, done: after(h) }); mate.go({ at: () => t2 }, { through: true, quick: slow, done: after(mate) }); mate.fly.d = h.fly.d; mate.fly.beat = h.fly.beat + 2; }
    else h.go({ at: () => over }, { through: true, quick: slow, done: after(h) });
    if (Math.random() < .5) Sound.chirp(.02); Sound.wings(.02, 3);
  }
  rest(h) { const more = this.jobs.length > 0, free = this.freeze || more && Math.random() < .7 ? [] : this.w.seats().filter(s => !this.flock.some(o => o.seat === s.id)); if (free.length) { const s = free[Math.floor(Math.random() * free.length)]; h.seat = s.id; h.go(s, { quick: 1.1 }); h.stay = more ? .45 + Math.random() * .5 : 1e9; h.busy = more ? 0 : 1; if (!more) h.busy = 0; } else this.away(h); }
  away(h) { const sd = h.X < this.w.nestSpot.at()[0] ? -1 : 1; h.seat = null; h.busy = 0; h.go(this.edge(h.last || Math.random() < .3 ? -sd : sd, 40 + Math.random() * 110), { through: true, quick: 1.35, done: () => { h.idle = 0; if (h.last) h.dead = true; } }); }
  drop(x, y, n, wait = 0) { const { nest } = this.w, [nx, ny] = this.w.nestSpot.at(), T = nest.twigs, i = Math.min(nest.count + this.fall.length * n, T.length - 1), m = T[i].mid; this.fall.push({ t: -wait / .30, x, y, a: Math.random() * 3, va: (Math.random() - .5) * 9, tx: nx + m[0], ty: ny - m[1], n }); }
  toss(o, side, k = 1) { o.by = o.by2 = null; o.fall = null; o.v = [side * (150 + Math.random() * 120) * k, (400 + Math.random() * 110) * k, 60]; o.va = [(Math.random() - .5) * 6, (Math.random() - .5) * 5, -side * (3 + Math.random() * 4)]; }
  feather() { const [, y] = this.w.nestSpot.at(), W = this.w.root.clientWidth; this.bits.push({ x: lerp(W * .15, W * .85, Math.random()), y: y - 120 * Math.random(), p: Math.random() * 6, t: 0, s: 9 + Math.random() * 8, c: Math.random() < .4 ? lin('#b8501f') : lin('#6a5c47') }); }
  land(o) { // each thing sounds like itself
    const S = Sound, f = { cable: () => S.noise(.06, 900, .10), keycap: () => { S.note(1500, 900, .02, .10); S.noise(.03, 3200, .10); }, duck: () => { S.note(620, 1250, .09, .10); S.note(1250, 640, .13, .09, .10); }, mug: () => { S.note(2350, 2300, .34, .05); S.note(3720, 3650, .20, .03); S.noise(.03, 1500, .08); }, camera: () => { S.note(170, 80, .10, .16); S.noise(.02, 3600, .12, .16); S.noise(.03, 2300, .10, .23); } }[o.k]; f?.(); this.landed++; this.w.say(PROPS[o.k].note); this.w.nudge(o.k === 'camera' ? 190 : 80); }
  finish(full) {
    if (this.over) return; const { w } = this, b = w.bird; this.over = true; this.gen = null; this.jobs = []; b.carry = b.peck = b.fluff = b.haul = 0; b.low.to = 0; b.singing = 0; this.fall = []; this.leave(); if (full) this.freeze = 2;
    this.items.forEach(o => { if (!o.v) this.toss(o, o.p[0] < 0 ? -1 : 1); }); w.nest.count = w.nest.twigs.length; w.done();
  }
  step(dt) {
    this.t += dt; const { w } = this, b = w.bird, [nx, ny] = w.nestSpot.at(), W = w.root.clientWidth;
    if (this.gen && (typeof this.wait === 'function' ? this.wait() : (this.wait -= dt) <= 0)) { const r = this.gen.next(); this.wait = r.done ? 0 : r.value; if (r.done) this.gen = null; }
    this.fall = this.fall.filter(f => { f.t += dt / .30; if (f.t < 1) return true; w.nest.count = Math.min(Math.floor(w.nest.twigs.length * .84), w.nest.count + f.n); Sound.knock(w.nest.count / w.nest.twigs.length); return false; });
    for (const h of this.flock) {
      if (h.idle !== undefined) { h.idle += dt; if (h.last) h.dead = true; }
      else if (h.go2 !== undefined) { if ((h.go2 -= dt) < 0) { h.go2 = undefined; const o = this.items.find(o => o.by === h || o.by2 === h); if (o) this.toss(o, 1, .5); h.carry = 0; h.cargo = null; this.away(h); } }
      else if (h.seat != null && !h.fly && !this.freeze && h.sit > h.stay) this.away(h);
      if (h.idle === undefined) h.pose = h.step(dt, { gaze: this.freeze === 1 ? [b.X, b.Y - 60] : null, still: this.freeze === 1 }); }
    this.flock = this.flock.filter(h => !h.dead);
    for (const o of this.items) {
      if (o.fall) { const f = o.fall, [sp, sr] = PROPS[o.k].slot, R = w.nest.R; f.t += dt / .40; const k = Math.min(1, f.t); o.p = [lerp(f.p[0], sp[0] * R, k), lerp(f.p[1], sp[1] * R, k * k), lerp(f.p[2], sp[2] * R, k)]; o.r = f.r.map((r, i) => lerp(r, sr[i], k)); if (k >= 1) { o.fall = null; this.land(o); } }
      else if (o.v) {
        const y0 = o.p[1]; o.v[1] -= 1900 * dt; o.p = V3.add(o.p, o.v, dt); o.r = o.r.map((r, i) => r + o.va[i] * dt); const px = nx + o.p[0], s = w.wood.surface(px);
        if (s !== null && !o.hit && o.v[1] < 0) { const by = ny - s + o.s * .25; if (y0 >= by && o.p[1] < by) { o.hit = 1; o.p[1] = by; o.v[1] *= -.36; o.v[0] *= .75; w.wood.knock(px, 150); Sound.knock(.1); } } // off the branch on the way down
        if (ny - o.p[1] > w.depth() + 90 || Math.abs(px - W / 2) > W / 2 + 160) o.dead = 1; } }
    this.items = this.items.filter(o => !o.dead);
    return !this.shut;
  }
  // Drawn after every bird has moved. From the clear-out on, the main robin is drawn here too, so it can stand among the things in the nest.
  paint(dt, main) {
    if (this.shut) return; const { w } = this, b = w.bird, [nx, ny] = w.nestSpot.at();
    if (this.over && !this.flock.length && !this.items.length && !this.bits.length && !b.fly) return this.close();
    const R = this.R; if (!R) { if (this.over) this.close(); return; }
    const A = this.A, B = this.B, W = w.root.clientWidth, H = w.depth(), rad = w.nest.R; if (this.cv._h !== H || this.cv._w !== W) { this.cv.style.width = W + 'px'; this.cv.style.height = H + 'px'; this.cv._h = H; this.cv._w = W; }
    A.begin(); B.begin(); const posed = new Map(), birds = []; for (const h of this.flock) if (h.pose && h.X > -190 && h.X < W + 190) { const q = A.pose({ ...h.pose, x: h.X - nx, y: ny - h.Y }); posed.set(h, q); birds.push(q); }
    let me = null; if (this.inside) { me = B.pose({ ...main, x: b.X - nx, y: ny - b.Y }); posed.set(b, me); }
    const strap = lin('#c9a06a');
    for (const o of this.items) {
      const d = PROPS[o.k]; if (o.by) {
        const a = posed.get(o.by), c = o.by2 && posed.get(o.by2); if (a) {
          const grip = c ? V3.mix(a.tip, c.tip, .5) : a.tip, v = o.last ? clamp((grip[0] - o.last[0]) / Math.max(dt, .008), -900, 900) : 0; o.last = grip; o.sw.to = clamp(-v * .0011, -.6, .6) * (d.two ? .3 : 1); o.sw.step(dt); if (o.grab !== undefined) o.grab = Math.min(1, o.grab + dt / .16);
          const drop = d.two ? o.s * (c ? .85 : .38) : 0, want = [d.hang[0], d.hang[1], d.hang[2] + o.sw.x], g = M4.dir(ROT(want), V3.mul(d.grab, o.s)), P = V3.add(V3.sub(grip, g), [Math.sin(o.sw.x) * drop, -drop, 6]); const k = o.grab === undefined ? 1 : smooth(o.grab); o.r = o.r.map((r, i) => lerp(r, want[i], o.grab === undefined ? 1 : k * .5)); o.p = k < 1 ? V3.mix(o.p, P, k) : P; } }
      o.M = M4.chain(M4.t(...o.p), ROT(o.r), M4.s(o.s));
      if (d.two) { // the strap: taut to whoever holds it, slack otherwise
        const L = M4.pt(o.M, [-.545, .2, 0]), Q = M4.pt(o.M, [.545, .2, 0]), a = o.by && posed.get(o.by), c = o.by2 && posed.get(o.by2), [l, r] = a && c ? (a.tip[0] < c.tip[0] ? [a.tip, c.tip] : [c.tip, a.tip]) : a ? [a.tip, a.tip] : [null, null];
        const line = l ? (l === r ? [L, l, Q] : [L, l, V3.add(V3.mix(l, r, .5), [0, -o.s * .16, 0]), r, Q]) : curve([L, V3.add(L, [-o.s * .20, o.s * .08, o.s * .16]), V3.add(M4.pt(o.M, [-.10, -.10, .55]), [0, 0, 4]), V3.add(Q, [o.s * .16, -o.s * .22, o.s * .16]), Q], 14); for (let i = 0; i < line.length - 1; i++) R.push(A.tube, line[i], o.s * .020, line[i + 1], o.s * .020, strap, .08); } }
    for (const f of this.fall) if (f.t > 0) { const k = f.t; A.twig([lerp(f.x, f.tx, k) - nx, ny - lerp(f.y, f.ty, k * k), 10], [Math.cos(f.a + f.va * k), Math.sin(f.a + f.va * k), .2], b.sc * .8, [0, 0, 0]); }
    this.bits = this.bits.filter(f => { f.t += dt; f.y += dt * (34 + 12 * Math.sin(f.t * 2 + f.p)); const x = f.x + Math.sin(f.t * 1.7 + f.p) * 26, r = Math.sin(f.t * 1.7 + f.p + 1.2) * .9, k = clamp(f.t * 5, 0, 1) * clamp((4.2 - f.t) * 1.5, 0, 1); if (k > 0) R.push(A.f, [x - nx, ny - f.y, 20], f.s * k, [Math.cos(r), Math.sin(r) * .7, .3], f.s * .32, [-Math.sin(r) * .4, .5, .8], .16, f.c, 1, V3.mul(f.c, 1.5), .4); return f.t < 4.3; });
    this.nq.count = 0; w.nest.push(R, this.nq); const near = this.inside && !birds.length;
    R.frame({ origin: [nx, ny], radius: near ? b.sc * 5.4 : Math.max(W * .54, 330), center: near ? [0, b.sc * 1.6, 0] : [W / 2 - nx, 60, 0], night: w.night(), env: w.env({ uDust: 0 }), dt }, () => {
      R.layers = 7; A.paint(birds, () => { R.drawInst(this.nq); for (const o of this.items) R.drawProp(this.P[o.k], o.M); if (this.over) drawEgg(R, this.egg, rad); }); if (me) { R.layers = 16; B.paint([me]); } });
  }
  close() { if (this.shut) return; this.shut = 1; if (this.over) this.w.snapNest(); this.R?.free(); this.cv.remove(); }
}
const eggMesh = R => R.rigid((u, v) => { const a = u * 6.2832, b = v * Math.PI, k = Math.sin(b) * .76 * (1 - .12 * Math.cos(b)); return [k * Math.cos(a), Math.cos(b), k * Math.sin(a)]; }, 28, 20);
const drawEgg = (R, m, r) => R.drawRigid(m, { uM: M4.chain(M4.t(r * .04, r * .60, r * .02), M4.rz(-1.12), M4.rx(.3), M4.s(r * .25)), uCol: lin('#a9ab98'), uGloss: 40, uSpec: .10, uSpeck: 1 });
