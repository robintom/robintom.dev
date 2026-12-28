// What time it is where the visitor is, and whether it is snowing. The hour comes from their own clock; nothing is asked for or sent.
const Sky = {
  // Add ?time=night&snow=on to any address to see another hour. time: dawn, day, evening or night. snow: on or off.
  forced: (() => { const q = new URLSearchParams(location.search), t = { dawn: 'dawn', day: 'day', evening: 'evening', night: 'late' }[q.get('time')], s = q.get('snow'); return { ...(t && { phase: t }), ...(s && { snow: s === 'on' }) }; })(),
  hour(d = new Date()) { return d.getHours(); },
  get phase() { if (this.forced.phase) return this.forced.phase; const h = this.hour(); return h >= 22 || h < 5 ? 'late' : h < 7 ? 'dawn' : h >= 18 ? 'evening' : 'day'; },
  get snow() { if (this.forced.snow !== undefined) return this.forced.snow; const d = new Date(), m = d.getMonth(), k = d.getDate(); return m === 11 && k >= 15 || m === 0 && k <= 5; },
  // "1 am", for the robin to complain about
  get clock() { const h = this.hour(), late = h >= 22 || h < 5; return !late ? '1 am' : h === 0 ? 'midnight' : `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`; },
  set(v) { Object.assign(this.forced, v); dispatchEvent(new Event('skychange')); },
  // Light for the 3D scene. `dark` is the page theme: at night the light theme is a lamp, so it lights the bird from close by.
  light(dark) {
    const p = this.phase; if (p === 'late') return dark
      ? { key: [-.52, .62, .60], u: { uKeyC: [1.10, 1.32, 1.76], uSky: [.17, .23, .36], uGround: [.05, .06, .09], uRimC: [.07, .12, .24] } }
      : { key: [-.30, .80, .56], u: { uKeyC: [2.75, 2.1, 1.38], uSky: [.52, .47, .42], uGround: [.40, .34, .28], uRimC: [.5, .45, .4] } };
    if (p === 'evening') return { key: [-.74, .42, .55], u: dark ? { uKeyC: [2.35, 1.78, 1.22], uSky: [.28, .30, .42], uGround: [.10, .08, .08], uRimC: [.22, .20, .24] } : { uKeyC: [2.5, 2.0, 1.45] } };
    if (p === 'dawn') return { key: [.80, .30, .52], u: dark ? { uKeyC: [2.5, 1.85, 1.45], uSky: [.40, .36, .44], uGround: [.12, .09, .09], uRimC: [.6, .42, .38] } : { uKeyC: [2.55, 2.05, 1.6] } };
    return { u: {} };
  },
};
setInterval(() => { const k = Sky.phase + Sky.snow; if (Sky._k && Sky._k !== k) dispatchEvent(new Event('skychange')); Sky._k = k; }, 30000);
