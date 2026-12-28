// How a robin behaves, separate from how it is drawn. The one on the headline and every helper run this.
// A spot is { at: () => [x, y], land?: strength => void }, in page coordinates, so a perch may move while a bird is on its way.
class Bird {
  constructor(heading = .62) {
    const s = (x, r, d) => new Spring(x, r, d);
    this.X = this.Y = 0; this.spot = null; this.fly = null; this.t = Math.random() * 9; this.lookT = .4; this.look = [0, 0, 0]; this.mood = null; this.moodT = 1 + Math.random(); this.blinkT = 1 + Math.random() * 2; this.singing = 0; this.sit = 0; this.lid = 0; this.peek = 0; this.stretch = 0; this.shake = 0; this.yawn = 0; this.dust = 0; this.rest = 0;
    this.hd = s(heading, .42); this.hy = s(0, .17); this.hp = s(0, .17); this.hr = s(0, .22); this.pit = s(.1, .36, .7); this.cr = s(0, .26, .42); this.open = s(0, .17); this.fan = s(0, .22); this.tail = s(0, .16, .5); this.droop = s(0, .14, .6); this.puff = s(.02, .8); this.air = s(0, .14); this.slp = s(0, .9); this.roll = s(0, .3); this.low = s(0, .5);
    this.all = [this.hd, this.hy, this.hp, this.hr, this.pit, this.cr, this.open, this.fan, this.tail, this.droop, this.puff, this.air, this.slp, this.roll, this.low];
  }
  put(spot) { this.spot = spot; [this.X, this.Y] = spot.at(); this.fly = null; }
  // through: pass the spot at speed instead of landing on it
  go(spot, { through = false, done, quick = 1, lift = 1 } = {}) {
    const [x, y] = spot.at(), dx = x - this.X, d = Math.hypot(dx, y - this.Y), short = !through && d < 105, moving = !!this.fly?.through;
    this.fly = { spot, through, done, short, t: moving ? 0 : short ? -.10 : -.16, d: (short ? .30 : through ? clamp(d / 620, .3, 1.5) : clamp(.42 + d / 900, .5, 1.45)) / quick, x: this.X, y: this.Y, s: Math.sign(dx) || 1, h: (short ? 24 : through ? 18 : 34 + Math.min(70, d * .10)) * lift, beat: Math.random() * 6 };
    if (!moving) { this.cr.to = short ? .16 : .26; this.pit.to = short ? .2 : .34; } this.hd.to = this.fly.s * (short ? .95 : 1.25); this.mood = null; this.spot = null;
  }
  step(dt, { gaze = null, nap = 0, still = false } = {}) {
    this.t += dt; const t = this.t; let flap = 0, flex = 0; this.slp.to = nap; const z = this.slp.x;
    if (this.fly) {
      const f = this.fly; f.t += dt; const [bx, by] = f.spot.at();
      if (f.t >= 0) {
        const k = Math.min(1, f.t / f.d), e = f.short || f.through ? k : k < .5 ? 2 * k * k * .9 + k * .1 : 1 - (2 * (1 - k) * (1 - k) * .9 + (1 - k) * .1);
        this.X = lerp(f.x, bx, e); this.Y = lerp(f.y, by, f.short || f.through ? k : smooth(k)) - 4 * k * (1 - k) * f.h; this.cr.to = 0; this.air.to = f.through || k < .80 ? 1 : 0;
        if (f.short) { this.open.to = k < .55 ? .30 : 0; flap = .25; this.tail.to = -.2; } else {
          f.beat += dt * lerp(11.5, 9, k) * 6.2832; const sn = Math.sin(f.beat), late = !f.through; flap = .18 + .95 * sn * (late && k > .84 ? .75 : 1); flex = Math.cos(f.beat) > 0 ? 1 : -.6; this.open.to = late && k > .93 ? 0 : 1;
          this.pit.to = k < .18 && late ? .34 : k < .68 || f.through ? -.22 : .58; this.fan.to = late && k > .62 ? 1 : .15; this.tail.to = late && k > .66 ? .5 : -.1; this.roll.to = -f.s * .10 * Math.sin(k * Math.PI); }
        if (k >= 1) {
          this.X = bx; this.Y = by; const done = f.done; this.fly = f.through ? { ...f, t: 0, d: 9e9, x: bx, y: by, spot: { at: () => [bx, by] }, hang: 1 } : null;
          if (!f.through) { this.spot = f.spot; this.sit = 0; this.cr.v = f.short ? 2.6 : 4.4; this.open.to = this.fan.to = this.tail.to = this.roll.to = this.air.to = 0; this.pit.to = .10; f.spot.land?.(f.short ? 130 : 230); this.lookT = .28; if (!f.short) { this.mood = 'flick'; this.moodT = .16; } this.hd.to = f.spot.face ?? clamp((Math.random() - .5) * 1.6, -.95, .95); }
          done?.();
        }
      }
    } else if (this.spot) { [this.X, this.Y] = this.spot.at(); this.sit += dt; }
    // Small habits: the quick bob, a wing and tail flick, a preen, a turn on the spot
    this.moodT -= dt; if (!this.fly && this.moodT < 0) {
      if (this.mood) { this.mood = null; this.droop.to = 0; this.moodT = .8 + Math.random() * 1.6; }
      else if (!nap && this.singing <= 0) { const r = still ? Math.random() * .42 : Math.random(); if (r < .42) { this.cr.v = still ? 1.4 : 3.4; this.tail.v = still ? 3 : 9; this.moodT = 1.2 + Math.random() * 2; } else if (r < .66) { this.mood = 'flick'; this.droop.to = 1; this.droop.v = 10; this.tail.v = -12; this.fan.v = 6; this.moodT = .13; } else if (r < .78 && !gaze) { this.mood = 'preen'; this.moodT = 1.9; } else { this.hd.to = clamp(-this.hd.to + (Math.random() - .5) * .6, -1, 1); this.cr.v = 2; this.moodT = 1.6 + Math.random() * 2; } } }
    // Birds move their heads in quick, separate glances, so gaze is a series of targets and not a smooth follow
    this.lookT -= dt; if (this.lookT < 0) { if (gaze) { this.look = [clamp((gaze[0] - this.X) / 300, -1.35, 1.35), clamp((this.Y - (this.sc || 40) * 2.7 - gaze[1]) / 380, -.55, .5), Math.random() < .16 ? (Math.random() - .5) * .9 : this.look[2] * .6]; this.lookT = .11 + Math.random() * .17; } else { this.look = [(Math.random() - .5) * 2.4, (Math.random() - .4) * .5, Math.random() < .4 ? (Math.random() - .5) * .8 : 0]; this.lookT = .55 + Math.random() * 1.5; } }
    if (this.singing > 0) this.singing = Math.max(0, this.singing - dt); const sg = this.singing > .1 ? 1 : 0;
    let yaw = this.look[0] - this.hd.x, pt = this.look[1], rl = this.look[2];
    if (this.fly) { yaw = 0; pt = .05; rl = 0; } if (this.mood === 'preen') { yaw = -1.7 * Math.sign(this.hd.x || 1); pt = -.5 + .10 * Math.sin(t * 34); rl = .3; } if (sg) { yaw *= .4; pt = .48 + .05 * Math.sin(t * 30); rl = 0; } if (this.peck) { yaw = 0; pt = -.95; rl = 0; }
    if (this.haul) { yaw *= .3; pt = this.haul > 0 ? .30 : -.55; rl = 0; }
    if (this.yawn > 0) { this.yawn -= dt; yaw *= .3; pt = .42; rl = .06; }
    this.hy.to = lerp(clamp(yaw, -1.75, 1.75), .22 * Math.sign(this.hd.x || 1), z); this.hp.to = lerp(pt, -.42, z); this.hr.to = lerp(rl, .16, z); this.puff.to = .03 + z * .42 + (this.mood === 'preen' ? .16 : 0) + (sg ? .10 : 0) + (this.fluff || 0) + this.rest; if (!this.fly) this.pit.to = this.peck ? -.42 : this.haul ? this.haul : sg ? .26 : z > .5 ? .04 : .10;
    this.all.forEach(s => s.step(dt)); this.blinkT -= dt; if (this.blinkT < 0) this.blinkT = 1.2 + Math.random() * 3.4;
    // Awake lids can be heavy. Asleep, the eye nearer you can open on its own.
    this.peek = Math.max(0, this.peek - dt); const nod = Math.max(smooth(z * 1.4 - .3), this.lid * (.86 + .14 * Math.sin(t * .9)), this.yawn > 0 ? .85 : 0, this.blinkT < .12 ? Math.sin(this.blinkT / .12 * Math.PI) : 0), peep = z > .5 ? clamp(this.peek * 5, 0, 1) * .88 : 0, near = this.hd.x >= 0 ? 0 : 1, blink = [near ? nod : nod - peep, near ? nod - peep : nod], wide = this.yawn > 0 ? Math.sin(clamp(1 - this.yawn / 1.15, 0, 1) * Math.PI) : 0;
    if (this.stretch > 0) this.stretch -= dt; const reach = this.stretch > 0 ? smooth(Math.sin(clamp(1 - this.stretch / 1.9, 0, 1) * Math.PI) * 1.5) : 0; if (this.shake > 0) this.shake -= dt; const wob = this.shake > 0 ? Math.sin(clamp(1 - this.shake / .62, 0, 1) * Math.PI) : 0;
    const breath = Math.sin(t * (z > .5 ? 1.7 : 3.4));
    return { s: this.sc, heading: this.hd.x, pitch: this.pit.x, roll: this.roll.x + wob * .15 * Math.sin(t * 46), wing: reach * (near ? -1 : 1), dust: this.dust, crouch: this.cr.x + z * .08 + this.low.x - breath * .004, open: clamp(this.open.x, 0, 1), flap, flex, fan: clamp(this.fan.x, 0, 1.1), tail: this.tail.x, droop: clamp(this.droop.x, 0, 1.2), puff: Math.max(0, wob * .34 + this.puff.x + breath * .014), beak: wide > .02 ? wide * 1.25 : sg ? .25 + .75 * Math.abs(Math.sin(this.singing * 21)) : this.carry || this.holds ? .14 : 0, blink, air: clamp(this.air.x, 0, 1), tuck: z * .8, carry: this.carry || 0, tint: this.tint, head: { yaw: this.hy.x, pitch: this.hp.x, roll: this.hr.x - wob * .5 * Math.sin(t * 46 + .9) } };
  }
}

/* ---- Sound. Nothing plays until someone presses a button, and one switch mutes it all ---- */
const Sound = {
  on: true, soft: 1, ac: null,
  start() { try { this.ac ||= new (window.AudioContext || window.webkitAudioContext)(); this.ac.resume(); if (!this.out) { this.out = this.ac.createGain(); this.out.connect(this.ac.destination); } this.out.gain.value = this.on ? this.soft : 0; } catch {} },
  mute(m) { this.on = !m; if (this.out) this.out.gain.setTargetAtTime(m ? 0 : this.soft, this.ac.currentTime, .02); },
  note(f0, f1, d, v = .06, at = 0, trill = 0) { if (!this.out) return; const t = this.ac.currentTime + .01 + at, o = this.ac.createOscillator(), g = this.ac.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); if (trill) { const m = this.ac.createOscillator(), a = this.ac.createGain(); m.frequency.value = trill; a.gain.value = 420; m.connect(a).connect(o.frequency); m.start(t); m.stop(t + d); } g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.015, d / 3)); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g).connect(this.out); o.start(t); o.stop(t + d + .02); },
  song() { let t = 0; for (const [a, b, d, gap, tr] of [[4200, 5600, .11, .05, 0], [5400, 3600, .16, .04, 0], [3900, 4300, .22, .07, 34], [5900, 4700, .09, .03, 0], [4700, 6100, .12, .02, 0], [5200, 3300, .24, 0, 22]]) { this.note(a, b, d, .085, t, tr); t += d + gap; } },
  chirp(v = .035) { const f = 3600 + Math.random() * 1900; this.note(f, f * (Math.random() < .5 ? 1.25 : .8), .05 + Math.random() * .05, v); },
  whistle() { this.note(2600, 5200, .18, .12); this.note(5200, 5200, .42, .12, .18, 18); },
  // A twig dropping into place: a short woody knock that climbs as the nest grows
  knock(k) { this.note(300 + k * 520, 150 + k * 260, .045, .09); this.noise(.03, 2600, .05); },
  noise(d, f, v, at = 0) { if (!this.out) return; const n = Math.ceil(this.ac.sampleRate * d), b = this.ac.createBuffer(1, n, this.ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = this.ac.createBufferSource(), q = this.ac.createBiquadFilter(), g = this.ac.createGain(); q.type = 'bandpass'; q.frequency.value = f; q.Q.value = .8; g.gain.value = v; s.buffer = b; s.connect(q).connect(g).connect(this.out); s.start(this.ac.currentTime + at); },
  wings(v = .05, n = 6) { for (let i = 0; i < n; i++) this.noise(.045, 700 + Math.random() * 500, v * (1 - i / n * .6), i * .055); },
};
