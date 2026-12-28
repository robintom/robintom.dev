/* ---- Snow: a short flurry behind the words, then it stops and lies where it landed ---- */
class Snow {
  constructor(root) { this.root = root; this.cv = document.createElement('canvas'); this.cv.className = 'flurry'; this.cv.setAttribute('aria-hidden', 'true'); root.prepend(this.cv); this.f = []; this.level = 0; this.left = 0; this.caps = []; this.tick = 0; this.on = false; }
  start(instant) { this.on = true; this.left = instant ? 0 : 6.5; if (instant) this.level = 1; this.redraw(); }
  stop() { this.on = false; this.left = 0; this.level = 0; this.redraw(); }
  get falling() { return this.on && this.left > 0; }
  // Read each word's own pixels and find every edge that faces up, so the snow fits any font at any size
  fit(words, letters, px) {
    this.caps.forEach(c => c.cv.remove()); const k = this.k = Math.min(2, devicePixelRatio || 1), pad = 16; this.caps = words.map((q, wi) => {
      const L = letters.filter(l => l.w === wi), w = q.el.offsetWidth + pad * 2, h = q.el.offsetHeight + pad * 2, o = this.root.getBoundingClientRect(), b = q.el.getBoundingClientRect(), left = b.left - o.left, top = b.top - o.top - q.y.x, W = Math.ceil(w * k), H = Math.ceil(h * k);
      const m = document.createElement('canvas'); m.width = W; m.height = H; const x = m.getContext('2d', { willReadFrequently: true }); x.scale(k, k); for (const l of L) { x.font = l.font; x.fillText(l.ch, l.l - left + pad, l.base - top + pad); }
      const A = x.getImageData(0, 0, W, H).data, at = (i, j) => A[(j * W + i) * 4 + 3], runs = [], open = [];
      for (let i = 0; i < W; i++) { const hits = []; let clear = 999; for (let j = 0; j < H; j++) { if (at(i, j) > 127) { if (clear > 98) { const a = j ? at(i, j - 1) : 0; if (clear > 98) hits.push([j - a / 255, 1]); } clear = 0; } else if (clear < 99) clear++; }
        for (const [y, s] of hits) { const r = open.find(r => r.x1 === i - 1 && Math.abs(r.y[r.y.length - 1] - y) <= 1.15); if (r) { r.x1 = i; r.y.push(y); r.s = Math.max(r.s, s); } else { const n = { x0: i, x1: i, y: [y], s }; runs.push(n); open.push(n); } } for (let n = open.length - 1; n >= 0; n--) if (open[n].x1 < i - 1) open.splice(n, 1); }
      // Trim the parts that turn too steep to hold snow
      const keep = []; for (const r of runs) { let a = 0, e = r.y.length - 1; const slope = i => { const p = Math.max(0, i - 3), n = Math.min(r.y.length - 1, i + 3); return Math.abs(r.y[n] - r.y[p]) / Math.max(1, n - p); }; while (a < e && slope(a) > .62) a++; while (e > a && slope(e) > .62) e--; if (e - a > 3.5 * k) keep.push({ x0: r.x0 + a, y: r.y.slice(a, e + 1), s: r.s }); }
      const cv = document.createElement('canvas'); cv.className = 'cap'; cv.width = W; cv.height = H; cv.style.cssText = `width:${w}px;height:${h}px;left:${-pad}px;top:${-pad}px`; cv.setAttribute('aria-hidden', 'true'); q.el.append(cv);
      return { cv, W, H, left: left - pad, runs: keep, f: new Float32Array(W).fill(1), hold: new Uint8Array(W), T: px * .082 * k, seed: wi * 31 };
    }); this.redraw(); }
  redraw(only) { for (const c of only ? [only] : this.caps) this.cap(c); }
  cap(c) {
    const g = c.cv.getContext('2d'); g.clearRect(0, 0, c.W, c.H); c.dirty = false; if (this.level < .02) return; const im = g.createImageData(c.W, c.H), D = im.data, late = Sky.phase === 'late' && isDark(), k = this.k, dark = isDark(), hi = late ? [196, 214, 243] : dark ? [252, 253, 255] : [222, 233, 249], lo = late ? [74, 96, 146] : dark ? [128, 156, 204] : [104, 132, 184], over = Math.round(1.6 * k);
    for (const r of c.runs) {
      const n = r.y.length, T = Math.min(c.T, n * .36) * r.s, th = i => { const e = clamp(Math.min(i + over, n - 1 - i + over) / (T * 1.05), 0, 1), q = clamp(i, 0, n - 1), x = r.x0 + q; return T * Math.sqrt(1 - (1 - e) ** 2) * (.80 + .13 * Math.sin((x + c.seed) * .11 / k) + .09 * Math.sin(x * .29 / k + c.seed)) * this.level * c.f[clamp(x, 0, c.W - 1)]; };
      for (let i = -over; i < n + over; i++) { const x = r.x0 + i; if (x < 0 || x >= c.W) continue; const q = clamp(i, 0, n - 1), t = th(i); if (t < .5) continue; const out = i < 0 || i >= n, y1 = r.y[q] + (out ? .2 * T : 1.2 * k), y0 = r.y[q] - t + (out ? t * .22 : 0), sl = (th(i + 2) - th(i - 2)) / 4;
        for (let y = Math.floor(y0); y <= y1; y++) { if (y < 0 || y >= c.H) continue; const a = clamp(y + 1 - y0, 0, 1) * clamp(y1 - y + 1, 0, 1), v = clamp((y - y0) / Math.max(1, r.y[q] - y0), 0, 1), L = clamp(1.02 - v * v * .62 - (v > .86 ? .34 : 0) + sl * .30, 0, 1), o = (y * c.W + x) * 4; if (a * 255 < D[o + 3]) continue; for (let m = 0; m < 3; m++) D[o + m] = lo[m] + (hi[m] - lo[m]) * L; D[o + 3] = a * 255; } } }
    g.putImageData(im, 0, 0);
  }
  // Something landed at page x: that stretch loses its snow, and the loose snow falls
  knock(x, y, wide, much = 14) { if (!this.on || this.level < .3) return; let hit = 0; for (const c of this.caps) { const m = (x - c.left) * this.k, w = wide * this.k; if (m < -w || m > c.W + w) continue; for (let i = Math.max(0, Math.floor(m - w)); i < Math.min(c.W, m + w); i++) { const d = Math.abs(i - m) / w, n = lerp(.04, 1, smooth((d - .55) / .45)); if (c.f[i] > n) { hit += c.f[i] - n; c.f[i] = n; } } c.dirty = true; } if (hit > 6) this.burst(x, y, wide, much); }
  // Places kept clear while something stands there: [[x, half width], ...]
  keep(list) { for (const c of this.caps) { c.hold.fill(0); for (const [x, wide] of list) { const m = (x - c.left) * this.k, w = wide * this.k; for (let i = Math.max(0, Math.floor(m - w)); i < Math.min(c.W, m + w); i++) { c.hold[i] = 1; c.f[i] = Math.min(c.f[i], lerp(.03, 1, smooth((Math.abs(i - m) / w - .6) / .4))); } } c.dirty = true; } }
  burst(x, y, wide, n = 14, up = 30) { if (REDUCED.matches) return; for (let i = 0; i < n; i++) { const a = (Math.random() - .5) * 2; this.f.push({ x: x + a * wide, y: y - Math.random() * 4, r: .8 + Math.random() * 1.9, vx: a * 34 + (Math.random() - .5) * 26, vy: -Math.random() * up, p: 0, w: 0, a: .95, burst: 1, t: 0 }); } }
  step(dt, bottom) {
    if (this.falling) { this.left -= dt; const W = this.root.clientWidth; this.tick += dt * W / (W < 640 ? 34 : 46); while (this.tick > 1) { this.tick--; const z = Math.random(); this.f.push({ x: Math.random() * (W + 80) - 40, y: -8, r: lerp(.9, 2.7, z * z), vx: 0, vy: lerp(62, 128, z), p: Math.random() * 6.3, w: lerp(8, 20, Math.random()), a: lerp(.35, .95, z), t: 0 }); } }
    let grown = false; if (this.on && this.level < 1) { this.level = Math.min(1, this.level + dt / 7.5); this.g = (this.g || 0) + dt; if (this.g > .14 || this.level === 1) { this.g = 0; grown = true; } }
    this.heal = (this.heal || 0) + dt; if (this.on && this.heal > .8) { for (const c of this.caps) { let m = 0; for (let i = 0; i < c.W; i++) if (!c.hold[i] && c.f[i] < 1) { c.f[i] = Math.min(1, c.f[i] + this.heal / 45); m = 1; } if (m) c.dirty = true; } this.heal = 0; }
    for (const c of this.caps) if (grown || c.dirty) this.cap(c);
    if (!this.f.length) { if (this.drawn) { this.drawn = 0; this.cv.width = 1; } return; }
    const W = this.root.clientWidth, H = Math.ceil(Math.min(bottom, innerHeight + scrollY + 40)), k = Math.min(1.5, devicePixelRatio || 1); if (this.cv.width !== Math.round(W * k) || this.cv.height !== Math.round(H * k)) { this.cv.width = Math.round(W * k); this.cv.height = Math.round(H * k); this.cv.style.width = W + 'px'; this.cv.style.height = H + 'px'; }
    const g = this.cv.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); g.fillStyle = isDark() ? '#e6eeff' : '#8ea6c4'; this.drawn = 1;
    this.f = this.f.filter(f => { f.t += dt; if (f.burst) { f.vy += 420 * dt; f.vx *= Math.exp(-dt * 1.2); } f.x += (f.vx + Math.sin(f.t * 1.4 + f.p) * f.w) * dt; f.y += f.vy * dt; const a = f.burst ? f.a * clamp(1.5 - f.t * 1.3, 0, 1) : f.a * clamp((H - f.y) / 120, 0, 1); if (a <= 0 || f.y > H + 6) return false; g.globalAlpha = a; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.2832); g.fill(); return true; }); g.globalAlpha = 1;
  }
}
