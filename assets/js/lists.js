// Posts, TIL and About: three real pages that share one heading row. The words are the navigation, and the robin stands on the one you are reading.
// Moving between them swaps only the sheet below the words, so the robin can hop across. Without JavaScript they are ordinary links.
const PERCH = { posts: 'Pt', til: 'TI', about: 'bt' };

function mountLists(root) {
  const $ = q => root.querySelector(q), links = [...root.querySelectorAll('[data-tab]')], pages = {}, from = document.referrer === location.origin + '/' ? 'home' : ''; let tab = $('[aria-current]')?.dataset.tab || 'posts', bird3d = null, turn = 0;
  const keep = doc => ({ title: doc.title, name: doc.querySelector('main h1').textContent, sheet: doc.querySelector('.sheet').innerHTML });
  const get = a => pages[a.dataset.tab] ||= fetch(a.href).then(r => { if (!r.ok) throw r; return r.text(); }).then(t => keep(new DOMParser().parseFromString(t, 'text/html')));
  pages[tab] = Promise.resolve(keep(document));
  const show = async a => { const mine = ++turn, k = a.dataset.tab; let p; try { p = await get(a); } catch { location.href = a.href; return; } if (mine !== turn) return; tab = k; document.title = p.title; $('main h1').textContent = p.name; links.forEach(b => b === a ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); const sheet = $('.sheet'); sheet.innerHTML = p.sheet; wireSheet(sheet); if (!REDUCED.matches) sheet.animate([{ opacity: 0, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(0.23,1,0.32,1)' }); bird3d?.visit(); };
  links.forEach(a => { a.addEventListener('pointerenter', () => get(a).catch(() => { delete pages[a.dataset.tab]; })); a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); if (a.dataset.tab === tab && a.pathname === location.pathname) return; history.pushState(null, '', a.href); show(a); }); });
  addEventListener('popstate', () => { const a = links.find(a => a.pathname === location.pathname); if (a && a.dataset.tab !== tab) show(a); });
  Promise.all([loadModel('robin'), document.fonts.ready]).then(() => { const cv = document.createElement('canvas'); cv.className = 'bird'; cv.setAttribute('aria-hidden', 'true'); root.append(cv); let R; try { R = new Renderer(cv); } catch { cv.remove(); root.dataset.flat = ''; return; } bird3d = live(R, cv); cv.dataset.ready = ''; }).catch(() => root.dataset.flat = '');

  function live(R, cv) {
    R.eye = [0, 0, 4000]; const actor = new RobinActor(R), bird = new Bird(), snow = new Snow(root), words = links.map(a => ({ el: a.firstChild, node: a.firstChild.firstChild, tab: a.dataset.tab, y: new Spring(0, .5, .38) })), night = () => isDark() ? 1 : 0, OY = .74;
    let W, sc, CW, CH, letters = [], t = 0, next = 5, still = 0, late = false, asleep = false, awake = 0, plan = null, planT = 0, ptr = null, moved = 0, peeked = 0, kept = '', tick = false;
    const measure = () => {
      W = root.clientWidth; const px = parseFloat(getComputedStyle(words[0].el).fontSize); sc = bird.sc = clamp(px * .56, 27, 40); CW = Math.round(sc * 9.2); CH = Math.round(sc * 8); cv.style.width = CW + 'px'; cv.style.height = CH + 'px';
      letters = words.flatMap((w, i) => [...w.node.data].map((ch, k) => ({ ...letter(w.node, k, root, w.y.x), w: i, k, ch, id: i + '-' + k }))); snow.fit(words, letters, px); kept = ''; if (bird.spot && !bird.fly) bird.spot = seats().find(s => s.id === bird.spot.id) || seats()[0];
    };
    const seats = () => { const i = words.findIndex(w => w.tab === tab); return letters.filter(l => l.w === i && PERCH[tab].includes(l.ch) && l.x > sc * 1.7).map(L => ({ id: L.id, w: i, at: () => [L.x, L.y + words[i].y.x], land: v => { words[i].y.v = v * .8; snow.knock(L.x, L.y, sc * .7, 10); } })); };
    const shake = () => { bird.shake = .62; if (bird.dust > .1) snow.burst(bird.X, bird.Y - sc * 1.9, sc * .8, 16, 80); bird.dust = 0; }, rouse = s => { awake = Math.max(awake, s); if (asleep) { asleep = false; bird.slp.v = -6; } };
    const sing = () => { Sound.start(); const was = asleep; rouse(6); still = 0; plan = (function* () { if (was) { shake(); yield .85; } bird.mood = null; bird.singing = 1.45; Sound.song(); yield 1.6; })(); planT = 0; };
    const visit = () => { const s = seats()[0]; still = 0; next = 6; if (REDUCED.matches) return bird.put(s); plan = null; rouse(4); bird.go(s); Sound.wings(.02, 3); };
    const sky = first => { late = Sky.phase === 'late' && !!night(); plan = null; Sound.soft = late ? .45 : 1; bird.lid = late ? .42 : Sky.phase === 'evening' ? .16 : 0; if (Sky.snow !== snow.on) { if (Sky.snow) snow.start(true); else { snow.stop(); bird.dust = 0; } } else snow.redraw(); if (!late) { if (asleep) { rouse(0); shake(); } } else awake = first ? 1.5 : 4; still = 0; };
    measure(); { const s = seats()[0]; bird.put(s); if (from === 'home' && !REDUCED.matches) { bird.X += W < 640 ? 170 : 420; bird.Y -= 130; bird.go(s); } } sky(true);
    const onSky = () => sky(false), ro = new ResizeObserver(() => { if (root.clientWidth !== W) measure(); }); ro.observe(root); addEventListener('skychange', onSky); root.addEventListener('themechange', onSky);
    const local = e => { const o = root.getBoundingClientRect(); return [e.clientX - o.left, e.clientY - o.top]; }, hit = p => Math.abs(p[0] - bird.X) < sc * 1.6 && p[1] < bird.Y - 4 && p[1] > bird.Y - sc * 3.6;
    root.addEventListener('pointermove', e => { ptr = local(e); moved = t; still = 0; }); root.addEventListener('pointerleave', () => ptr = null); root.addEventListener('click', e => { if (!e.target.closest('a,button') && hit(local(e))) sing(); });
    const stop = loop(dt => {
      t += dt; still += dt; if (plan && (planT -= dt) <= 0) { const r = plan.next(); if (r.done) plan = null; else planT = r.value; }
      if (late && !asleep && !plan && !bird.fly && bird.singing <= 0) { awake -= dt; if (REDUCED.matches) asleep = true; else if (awake < 0) { plan = (function* () { bird.yawn = 1.15; yield 1.7; asleep = true; })(); planT = 0; awake = 5; } }
      if (asleep && ptr && t - moved < .1 && Math.hypot(ptr[0] - bird.X, ptr[1] - bird.Y) < 300 && t > peeked) { bird.peek = 1.5; peeked = t + 6; }
      if (!late && !plan && !bird.fly && still < 16 && !REDUCED.matches && (next -= dt) < 0) { next = 6 + Math.random() * 6; const s = seats().find(s => s.id !== bird.spot?.id); if (s) bird.go(s); }
      bird.rest += ((Sky.phase === 'day' || Sky.phase === 'dawn' ? 0 : .11) + (snow.on ? .10 : 0) + (asleep ? .08 : 0) - bird.rest) * Math.min(1, dt * 2);
      const key = bird.fly ? '' : bird.spot?.id || ''; if (snow.on && key !== kept) { kept = key; snow.keep(key ? [[bird.X, sc * .62]] : []); }
      words.forEach(q => { if (q.y.v || q.y.x) { q.y.step(dt); q.el.style.transform = `translateY(${q.y.x.toFixed(2)}px)`; } }); snow.step(dt, 420);
      const nap = asleep || !late && still > 16 && !plan && !bird.fly && bird.singing <= 0 ? 1 : 0, pose = bird.step(dt, { nap, gaze: ptr && still < 4 ? ptr : null }); if (asleep && bird.slp.x > .99 && !bird.peek && (tick = !tick)) return; if (cv.getBoundingClientRect().bottom < -40 && !bird.fly) return;
      const l = Sky.light(night()); actor.draw({ ...pose, x: 0, y: 0 }, { origin: [CW / 2, CH * OY], radius: sc * 4.1, center: [0, sc * 1.6, 0], night: night(), env: { key: l.key, u: { ...l.u, uDust: bird.dust } }, dt }); cv.style.transform = `translate(${(bird.X - CW / 2).toFixed(2)}px,${(bird.Y - CH * OY).toFixed(2)}px)`;
    });
    window.__robin = { bird, snow, R, get asleep() { return asleep; } };
    return { visit, stop() { stop(); ro.disconnect(); removeEventListener('skychange', onSky); Sound.soft = 1; R.free(); } };
  }
}
