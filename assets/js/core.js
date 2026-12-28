// Small helpers shared by every page.
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const HOVER = matchMedia('(hover: hover) and (pointer: fine)');
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const easeOut = t => 1 - (1 - clamp(t, 0, 1)) ** 4;

// Critically damped spring by default. Retarget at any time; velocity carries over.
class Spring {
  constructor(x = 0, response = .4, damping = 1) { this.x = this.to = x; this.v = 0; this.w = Math.PI * 2 / response; this.z = damping; }
  step(dt) {
    const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n;
    for (let i = 0; i < n; i++) { this.v += (this.w * this.w * (this.to - this.x) - 2 * this.z * this.w * this.v) * h; this.x += this.v * h; }
    if (Math.abs(this.to - this.x) < .001 && Math.abs(this.v) < .001) { this.x = this.to; this.v = 0; }
    return this.x;
  }
  jump(x) { this.x = this.to = x; this.v = 0; }
}
const isDark = () => document.documentElement.dataset.theme === 'dark';

// One requestAnimationFrame loop with a clamped dt. Returns a stop function.
function loop(fn) {
  let id, last = performance.now();
  const tick = t => { const dt = Math.min(0.05, Math.max(0, (t - last) / 1000)); last = t; fn(dt, t); id = requestAnimationFrame(tick); };
  id = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(id);
}
