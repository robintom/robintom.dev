// The writing hangs from a branch. Each row of the list gets its own branch, drawn once in 3D and then left alone.
// Everything else (strings, swinging, the give when a bird lands) is light enough to run on any phone.
class Branches {
  constructor(root) { this.root = root; this.list = root.querySelector('.tags'); this.tags = [...this.list.querySelectorAll('li')].map((li, i) => { const hang = li.querySelector('.hang'); const t = { li, hang, string: li.querySelector('.string'), a: new Spring(0, 1.5 + i * .13, .11), i }; li.addEventListener('pointerenter', e => { if (HOVER.matches) t.a.v += (e.offsetX > li.clientWidth / 2 ? -1 : 1) * .55; }); return t; }); this.rows = []; }
  layout() {
    const W = this.root.clientWidth, o = this.root.getBoundingClientRect(), L = this.list.getBoundingClientRect(); this.small = W < 640; const top = L.top - o.top; this.left = L.left - o.left; const by = []; this.tags.forEach(t => { const y = t.li.offsetTop; let r = by.find(r => Math.abs(r.y - y) < 4); if (!r) by.push(r = { y, tags: [] }); r.tags.push(t); });
    while (this.rows.length > by.length) this.rows.pop().cv.remove();
    by.forEach((r, k) => {
      const row = this.rows[k] ||= { cv: Object.assign(document.createElement('canvas'), { className: 'wood' }), dip: new Spring(0, .55, .3) }; if (!row.cv.isConnected) { row.cv.setAttribute('aria-hidden', 'true'); this.root.append(row.cv); }
      const from = k % 2 ? -1 : 1, xs = r.tags.map(t => this.left + t.li.offsetLeft + t.li.offsetWidth / 2), far = from > 0 ? Math.min(...xs) - (this.small ? 78 : 120) : Math.max(...xs) + (this.small ? 78 : 120), x0 = from > 0 ? W + 40 : -40, big = this.small ? 8.5 : 11.5, amp = this.small ? 5 : 9;
      Object.assign(row, { k, from, x0, x1: far, y0: top + r.y + 34, tags: r.tags }); const u = x => clamp((x - x0) / (far - x0), 0, 1);
      row.y = x => { const t = u(x); return row.y0 + amp * Math.sin(t * 5.2 + k * 2) * (1 - t * .4) + 4 * Math.sin(t * 13 + k) - 10 * t * t; }; row.r = x => lerp(big, 2.6, Math.pow(u(x), .8));
      r.tags.forEach((t, j) => { const x = xs[j], drop = (this.small ? [34, 40, 30, 46] : [46, 80, 58, 94])[t.i]; t.row = row; t.x = x; t.li.style.paddingTop = (row.y(x) + row.r(x) - 2 - top - r.y).toFixed(1) + 'px'; t.string.style.height = drop + 'px'; });
    });
  }
  paint(R, night, env) {
    const W = this.root.clientWidth; for (const row of this.rows) {
      const H = 120, oy = 60, paths = [], n = Math.ceil(Math.abs(row.x1 - row.x0) / 16), main = []; for (let i = 0; i <= n; i++) { const x = lerp(row.x0, row.x1, i / n); main.push([x - W / 2, row.y0 - row.y(x), 0, row.r(x)]); } paths.push(main);
      const r = rng(77 + row.k * 31), gaps = this.small ? 4 : 9; // short side twigs with buds, kept clear of the strings
      for (let i = 0; i < gaps; i++) { const x = lerp(row.x0, row.x1, .12 + .86 * (i + r() * .7) / gaps); if (row.tags.some(t => Math.abs(t.x - x) < 26)) continue; const up = r() < .78 ? 1 : -1, len = (this.small ? 16 : 24) + r() * (this.small ? 16 : 26), d = -row.from, a = .55 + r() * .5, b = [x - W / 2, row.y0 - row.y(x), 0], w = Math.max(1.5, row.r(x) * .34), z = (r() - .5) * 16; const P = [0, .34, .68, 1].map(k => [b[0] + d * Math.cos(a) * len * k * (1 + .2 * k), b[1] + up * Math.sin(a) * len * (k + .12 * Math.sin(k * 6)) * .8, z * k, w * (1 - .55 * k)]); paths.push(P); const e = P[3], g = P[2]; paths.push([[...e.slice(0, 3), w * .5], [e[0] + (e[0] - g[0]) * .22, e[1] + (e[1] - g[1]) * .22, e[2], w * .95], [e[0] + (e[0] - g[0]) * .62, e[1] + (e[1] - g[1]) * .62, e[2], .3]]); }
      const mesh = R.bark(paths), col = night ? ['#4a3b2e', '#75624e', '#7f8469'] : ['#5c4a39', '#89745d', '#8f9376']; R.snap(row.cv, W, H, { origin: [W / 2, oy], radius: W * .56, center: [0, 0, 0], night, env }, () => R.drawBark(mesh, { uB1: lin(col[0]), uB2: lin(col[1]), uB3: lin(col[2]) })); mesh.free(); row.cv.style.top = (row.y0 - oy) + 'px'; } }
  // Places a bird can stand: beside each string, not on it
  spots(small) { return this.rows.flatMap(row => row.tags.map(t => { const W = this.root.clientWidth; let x = t.x + (small ? 34 : 46) * row.from; if (small) x = row.from > 0 ? W - 48 : 48; else if (Math.abs(x - W / 2) < 250) x = W / 2 - 250; // keep clear of the buttons above
      return { id: 'tag' + t.i, tag: t.i, wood: 1, x, at: () => [x, row.y(x) - row.r(x) + row.dip.x + 1], land: v => this.hit(t, v, x) }; })); }
  // Height of the topmost branch under a point, for things that fall on it
  surface(x) { const r = this.rows[0]; return r && (x - r.x0) * (x - r.x1) < 0 ? r.y(x) - r.r(x) : null; }
  knock(x, v) { const r = this.rows[0]; this.hit(r.tags.reduce((a, t) => Math.abs(t.x - x) < Math.abs(a.x - x) ? t : a), v, x); }
  hit(t, v, x = t.x) { t.row.dip.v += v * .55; t.row.tags.forEach(q => { q.a.v += (q === t ? 1 : .4) * Math.sign(q.x - x || 1) * v * .0042; }); }
  step(dt) { for (const row of this.rows) { const d = row.dip; if (d.v || d.x) { d.step(dt); const y = `translateY(${d.x.toFixed(2)}px)`; row.cv.style.transform = y; row.moved = 1; } else row.moved = 0; row.tags.forEach(t => { if (t.a.v || t.a.x || row.moved) { t.a.step(dt); t.hang.style.transform = `translateY(${d.x.toFixed(2)}px) rotate(${t.a.x.toFixed(4)}rad)`; } }); } }
  get bottom() { const o = this.root.getBoundingClientRect(); return this.list.getBoundingClientRect().bottom - o.top; }
}
