// The home page: the robin on the headline, the nest it builds, and the branch below. The markup comes from layouts/index.html.
const MODEL_URL = { ...document.currentScript.dataset }; // set by layouts/partials/robin.html
const jobs = {};
const loadModel = id => jobs[id] ||= new Promise((ok, no) => { if (MODELS[id]) return ok(); const s = document.createElement('script'); s.src = MODEL_URL[id]; s.onload = ok; s.onerror = no; document.head.append(s); });
const inkCtx = document.createElement('canvas').getContext('2d');
// Where a letter's ink is, in the coordinates of `box`
function letter(node, i, box, dy = 0) {
  const cs = getComputedStyle(node.parentElement), r = document.createRange(); r.setStart(node, i); r.setEnd(node, i + 1); const b = r.getBoundingClientRect(), o = box.getBoundingClientRect();
  inkCtx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; const f = inkCtx.measureText('Hg'), m = inkCtx.measureText(node.data[i]), base = b.top + (b.height - f.fontBoundingBoxAscent - f.fontBoundingBoxDescent) / 2 + f.fontBoundingBoxAscent - dy - o.top;
  return { font: inkCtx.font, x: b.left - o.left + b.width / 2, l: b.left - o.left, w: b.width, y: base - m.actualBoundingBoxAscent, base, line: b.top - o.top - dy };
}

function mountHome(root) {
  const $ = q => root.querySelector(q), act = $('.act'), status = $('[role=status]'), h1 = $('h1'), main = $('main');
  const add = cls => { const c = document.createElement('canvas'); c.className = cls; c.setAttribute('aria-hidden', 'true'); root.append(c); return c; };
  const wood = new Branches(root); wood.layout();
  const mail = $('[data-mail]'); mail?.addEventListener('click', () => { navigator.clipboard?.writeText(mail.dataset.mail).catch(() => {}); const s = mail.querySelector('[data-sub]'); s.textContent = 'Copied'; clearTimeout(mail._t); mail._t = setTimeout(() => s.textContent = 'Copy my email', 1600); });
  let dead = false, off = null, early = null; const wait = e => { early = e.target.closest('[data-build],[data-sing]') || early; }; act.addEventListener('click', wait); // pressed before the robin has loaded
  Promise.all([loadModel('robin'), document.fonts.ready]).then(() => { if (dead) return; const back = add('nest'), cv = add('bird'), front = add('nest front'); let R; try { R = new Renderer(cv); } catch (e) { console.warn(e.message); [back, cv, front].forEach(c => c.remove()); root.dataset.flat = ''; return; } act.removeEventListener('click', wait); off = live(R, cv, back, front); cv.dataset.ready = ''; early?.click(); }).catch(() => { root.dataset.flat = ''; });
  return () => { dead = true; off?.(); };

  function live(R, cv, back, front) {
    R.eye = [0, 0, 4000]; const actor = new RobinActor(R), bird = new Bird(), words = [...h1.querySelectorAll('.w')].map(el => ({ el, node: el.firstChild, y: new Spring(0, .5, .38) })), night = () => isDark() ? 1 : 0;
    let W, small, sc, CW, CH, letters = [], all = [], nest, anchor = [0, 0], built = false, story = null, egg = null, t = 0, next = 3.2, still = 0, dirty = true, clearing = ''; const OY = .74, snow = new Snow(root), env = (u = {}) => { const l = Sky.light(night()); return { key: l.key, u: { ...l.u, ...u } }; };
    const spotOf = L => ({ id: L.id, w: L.w, at: () => [L.x, L.y + words[L.w].y.x], land: v => { words[L.w].y.v = v; snow.knock(L.x, L.y, sc * (v > 200 ? .85 : .6), v > 200 ? 16 : 8); } });
    const measure = () => {
      W = root.clientWidth; small = W < 640; sc = bird.sc = clamp(main.clientWidth * .052, 35, 47); CW = Math.round(sc * 9.2); CH = Math.round(sc * 8); cv.style.width = CW + 'px'; cv.style.height = CH + 'px';
      letters = words.flatMap((w, i) => [...w.node.data].map((ch, k) => ({ ...letter(w.node, k, root, w.y.x), w: i, k, ch, id: i + '-' + k }))); all = letters; const line = letters[0].line; letters = letters.filter(l => Math.abs(l.line - line) < 8);
      const px = parseFloat(getComputedStyle(h1).fontSize), rad = Math.round(clamp(px * .78, 44, 78)), a = letters.filter(l => l.w === 0 && l.k > 1); anchor = [a.reduce((s, l) => s + l.x, 0) / a.length, Math.min(...a.map(l => l.y))];
      const n = nest?.count; if (!nest || nest.R !== rad) { nest = new Nest(rad); nest.count = n || 0; } wood.layout(); snow.fit(words, all, px); clearing = ''; if (bird.spot && !bird.fly) { const s = perches().find(p => p.id === bird.spot.id); if (s) bird.spot = s; } dirty = true; link.style.cssText = `left:${anchor[0] - rad}px;top:${anchor[1] - rad * 1.2}px;width:${rad * 2}px;height:${rad * 1.3}px`;
    };
    const free = l => Math.abs(l.x - anchor[0]) > nest.R * (built || story ? (small ? 1 : 1.12) : 0) + (built || story ? sc * (small ? .45 : .7) : 0);
    // Letters with a good flat top, then the branch
    const perches = () => [...letters.filter(l => (l.w === 0 ? 'Bl' : l.w === 1 ? 't' : l.w === 2 ? 'W' : l.w === 3 ? 't' : 'w').includes(l.ch) && free(l)).map(spotOf), ...wood.spots(small)];
    const nestSpot = { id: 'nest', at: () => [anchor[0], anchor[1] + words[0].y.x] }, inNest = { id: 'in', face: .4, at: () => [anchor[0], anchor[1] + words[0].y.x - nest.R * .34], land: v => words[0].y.v = v };
    const link = document.createElement('a'); link.className = 'nestlink'; link.href = $('.act .end a')?.href || '/posts/'; link.setAttribute('aria-label', 'What the nest holds: read the latest post'); link.hidden = true; root.append(link);
    measure(); bird.put(perches().find(p => p.w === (small ? 1 : 2)) || perches()[0]); const ro = new ResizeObserver(() => { if (root.clientWidth !== W || root.scrollHeight !== measure._h) { measure._h = root.scrollHeight; measure(); } }); ro.observe(root);
    root.addEventListener('themechange', () => dirty = true);

    const snapNest = () => {
      const r = nest.R, w = Math.round(r * 2.9), h = Math.round(r * 2), oy = h - r * .32, keep = R.eye; R.eye = [0, 0, 4000]; const q = snapNest.q ||= R.tubes(800);
      egg ||= eggMesh(R);
      for (const [c, layer] of [[back, 'back'], [front, 'front']]) { q.count = 0; nest.push(R, q, layer); R.snap(c, w, h, { origin: [w / 2, oy], radius: r * 1.6, center: [0, r * .4, 0], night: night(), env: env() }, () => { if (q.count) R.drawInst(q); if (built && layer === 'back') drawEgg(R, egg, r); }); c._o = [w / 2, oy]; }
      R.eye = keep;
    };

    /* ---- The story ---- */
    let line = ''; const say = s => { line = s; status.textContent = typeof s === 'function' ? s() : s; };
    const state = s => { act.dataset.state = s; [...act.children].forEach(c => c.inert = !c.classList.contains(s)); }; state('idle');
    const w = { root, bird, wood, nudge: v => words[0].y.v += v, lip: sd => ({ id: 'lip' + sd, face: -sd * 1.05, at: () => [anchor[0] + sd * nest.R * 1.02, anchor[1] + words[0].y.x - nest.R * .66], land: v => words[0].y.v = v * .7 }), nestSpot, inNest, night, env, late: () => Sky.phase === 'late' && !!night(), snapNest, say, get nest() { return nest; }, depth: () => Math.ceil(wood.bottom + 30), home: () => { const p = perches(); return p.find(s => s.w === 1) || p[0]; }, rim: sd => ({ id: 'rim', face: .9, at: () => [anchor[0] + sd * nest.R * .62, anchor[1] + words[0].y.x], land: v => { words[0].y.v = v; snow.knock(anchor[0] + sd * nest.R * .62, anchor[1], sc * .8); } }),
      seats: () => { let x = -99; const home = w.home().at()[0]; return [...letters.filter(l => { if (!free(l) || Math.abs(l.x - home) < sc * 1.3 || !/[A-Zbdhiklt]/.test(l.ch) || l.x - x < sc * 1.15) return false; x = l.x; return true; }).map(spotOf), ...(small ? [] : wood.spots(small).filter(s => s.x > W / 2 + 200))]; },
      done: () => { built = true; if (!story) snapNest(); link.hidden = false; state('end'); if (REDUCED.matches) bird.put(w.home()); else bird.go(w.home()); next = 6; Sound.chirp(.04); if (act.contains(document.activeElement) || document.activeElement === document.body) act.querySelector('.end .solid').focus({ preventScroll: true }); } };
    const build = () => {
      if (story && !story.over) return; story?.close(); Sound.start(); built = false; link.hidden = true; nest.count = 0; snapNest(); still = 0; hand = null;
      if (REDUCED.matches) { nest.count = nest.twigs.length; w.done(); return; }
      plan = null; hand = null; if (asleep) rouse(9); state('busy'); story = new Story(w); act.querySelector('[data-skip]').focus({ preventScroll: true });
    };
    root.querySelectorAll('[data-build]').forEach(b => b.addEventListener('click', build)); $('[data-skip]').addEventListener('click', () => story?.finish(false));
    $('[data-mute]').addEventListener('click', e => { const m = Sound.on; Sound.mute(m); e.currentTarget.setAttribute('aria-pressed', m); e.currentTarget.setAttribute('aria-label', m ? 'Unmute' : 'Mute'); });

    /* ---- The hour: asleep at night, slow in the evening, stretching at dawn ---- */
    let awake = 0, late = false, lamp = false, asleep = false, plan = null, hush = 0; const label = $('[data-sing]');
    const lateNow = () => Sky.phase === 'late' && !!night(), rouse = s => { awake = Math.max(awake, s); if (asleep) { asleep = false; bird.slp.v = -6; if (bird.dust > .1 || late) shakeOff(); } };
    const shakeOff = () => { bird.shake = .62; if (bird.dust > .1) snow.burst(bird.X, bird.Y - sc * 1.9, sc * .8, Math.round(26 * bird.dust), 90); bird.dust = 0; Sound.wings(.03, 5); };
    // A short list of things to do, run by the page clock so it stops when the page does
    function* wakeUp() { yield .7; bird.mood = null; bird.stretch = 1.9; yield 2.1; shakeOff(); yield .9; bird.singing = 1.45; Sound.song(); yield 1.6; }
    function* lampOn() { bird.lid = .7; bird.cr.v = 5; Sound.chirp(.03); yield .55; shakeOff(); yield .8; const p = perches().find(p => p.w === (small ? 0 : 2) && p.id !== bird.spot?.id); if (p && !bird.fly) { bird.go(p); yield () => !bird.fly; } bird.lid = .12; yield .5; bird.singing = 1.45; Sound.song(); yield 1.6; }
    function* bedtime() { const p = home(); if (bird.spot?.id !== p.id) { yield () => !bird.fly; bird.go(p); yield () => !bird.fly; } yield .7; bird.yawn = 1.15; yield 1.9; awake = 0; }
    const home = () => { if (late && built) return inNest; /* once there is a nest, it sleeps in it, on the egg */ const p = perches(); return p.find(s => s.w === (small ? 1 : 2)) || p[0]; };
    const sky = first => {
      const was = late, wasLamp = lamp; if (sky.p !== Sky.phase) { plan = null; bird.stretch = bird.yawn = 0; } late = lateNow(); lamp = Sky.phase === 'late' && !night(); hush = Sky.phase === 'evening' ? .10 : late || lamp ? .12 : 0; Sound.soft = late ? .45 : 1; Sound.mute(!Sound.on); dirty = true;
      if (Sky.snow !== snow.on) { if (Sky.snow) snow.start(REDUCED.matches); else { snow.stop(); bird.dust = 0; } } else snow.redraw();
      bird.lid = late ? .42 : Sky.phase === 'evening' ? .16 : 0; const calm = !(story && !story.over);
      if (REDUCED.matches) { awake = 0; if (late && !bird.fly) bird.put(home()); return; }
      if (late && !was) { if (first) { bird.put(home()); bird.slp.jump(1); awake = 0; } else { awake = 9; if (calm) { hand = null; plan = bedtime(); planT = 0; } } }
      else if (!late && was) { awake = 0; asleep = false; }
      if (lamp && !wasLamp && was) { plan = lampOn(); planT = 0; } else if (Sky.phase === 'dawn' && sky.p !== 'dawn' && calm) { plan = wakeUp(); planT = 0; } else if (!late && was && !lamp) { plan = null; shakeOff(); } sky.p = Sky.phase; next = Math.max(next, 6); still = 0;
    }; let planT = 0;
    const onSky = () => sky(false); addEventListener('skychange', onSky); root.addEventListener('themechange', onSky);
    const live2 = (dt, busy) => {
      if (busy) { plan = null; awake = 7; asleep = false; } else if (plan && (typeof planT === 'function' ? planT() : (planT -= dt) <= 0)) { const r = plan.next(); if (r.done) plan = null; else planT = r.value; }
      if (late && !busy && !plan && !bird.fly && !hand && bird.singing <= 0 && !asleep) { awake -= dt; if (awake <= 0) { if (bird.spot && bird.spot.id === home().id || REDUCED.matches) asleep = true; else { awake = 9; plan = bedtime(); planT = 0; } } }
      bird.low.to = busy ? bird.low.to : asleep && bird.spot?.id === 'in' ? .30 : 0; bird.rest += (hush + (snow.on ? .10 : 0) + (asleep ? .08 : 0) - bird.rest) * Math.min(1, dt * 2); const s = late && asleep ? 'Wake the robin' : 'Hear a robin'; if (label.textContent !== s) label.textContent = s;
      if (snow.on) { if (REDUCED.matches && asleep) bird.dust = .7; else if (snow.falling && !bird.fly) bird.dust = Math.min(asleep ? .75 : .4, bird.dust + dt * .13); else if (!asleep && bird.dust > .2 && !bird.fly && !busy) shakeOff(); if (bird.fly && bird.dust > 0) { if (bird.dust > .1) snow.burst(bird.X, bird.Y - sc, sc * .7, 12, 60); bird.dust = 0; } }
      // Whoever stands on a letter keeps the snow off it
      const seat = !bird.fly && bird.spot?.w !== undefined ? bird.spot.id : '', key = seat + (nest.count > 40 ? 'n' : ''); if (snow.on && key !== clearing) { clearing = key; snow.keep([...(seat ? [[bird.X, sc * .62]] : []), ...(nest.count > 40 ? [[anchor[0], nest.R * 1.02]] : [])]); }
    };

    const sing = () => { if (story && !story.over) return; plan = null; Sound.start(); still = 0; next = Math.max(next, 4); if (asleep) { rouse(7); plan = (function* () { yield .85; bird.mood = null; bird.singing = 1.45; Sound.song(); yield 1.6; })(); planT = 0; return; } awake = Math.max(awake, 6); bird.singing = 1.45; bird.mood = null; Sound.song(); };
    $('[data-sing]').addEventListener('click', sing);
    const local = e => { const o = root.getBoundingClientRect(); return [e.clientX - o.left, e.clientY - o.top]; }, hit = p => Math.abs(p[0] - bird.X) < sc * 1.6 && p[1] - bird.Y < 4 && p[1] - bird.Y > -sc * 3.6;
    root.addEventListener('click', e => { if (!e.target.closest('a,button') && hit(local(e))) sing(); });
    words.forEach((q, i) => q.el.addEventListener('click', e => { if (story && !story.over || hit(local(e))) return; const p = perches().find(p => p.w === i); if (p && p.id !== bird.spot?.id && !bird.fly && !REDUCED.matches) { hand = null; plan = null; rouse(5); bird.go(p); Sound.wings(.02, 3); next = 9; } }));

    /* ---- Hold still, and it comes to you ---- */
    let raw = null, quiet = 0, speed = 0, hand = null, touch = false, ptr = null, last = null, shy = 0;
    const track = e => { raw = [e.clientX, e.clientY]; touch = e.pointerType === 'touch'; still = 0; };
    root.addEventListener('pointermove', track); root.addEventListener('pointerdown', track); root.addEventListener('pointerleave', () => raw = null); for (const n of ['pointerup', 'pointercancel']) root.addEventListener(n, e => { if (e.pointerType === 'touch') raw = null; });
    h1.parentElement.addEventListener('contextmenu', e => { if (touch) e.preventDefault(); });
    const tip = { id: 'hand', hand: 1, face: .5, at: () => tip.p || [bird.X, bird.Y] };
    const flyHome = () => { hand = null; shy = 2.5; const p = perches().filter(s => s.w !== undefined); bird.go(p.sort((a, b) => Math.abs(b.at()[0] - bird.X) - Math.abs(a.at()[0] - bird.X))[0], { quick: 1.25 }); Sound.chirp(.03); next = 5; };
    function holding(dt) {
      const o = root.getBoundingClientRect(); ptr = raw && [raw[0] - o.left, raw[1] - o.top]; if (!ptr) { quiet = 0; last = null; if (hand) flyHome(); return; }
      const v = last ? Math.hypot(ptr[0] - last[0], ptr[1] - last[1]) / Math.max(dt, .008) : 0; last = ptr; speed = lerp(speed, v, .25); quiet = v < 25 ? quiet + dt : v > 60 ? 0 : quiet; shy = Math.max(0, shy - dt);
      const p = tip.p = [ptr[0] + (touch ? 0 : 1), ptr[1] - (touch ? 46 : 1)];
      if (hand) { if (speed > (bird.fly ? 260 : 520)) flyHome(); return; }
      if (asleep || plan) { quiet = 0; return; }
      const zone = ptr[1] > sc * 4.2 && ptr[1] < h1.getBoundingClientRect().bottom - o.top + 16, over = document.elementFromPoint(raw[0], raw[1])?.closest('a,button'); if (!zone || over || shy > 0 || bird.fly || bird.singing > 0 || REDUCED.matches) return;
      const a = touch ? .7 : 1.7, b = touch ? 1.1 : 3.4; if (quiet > a) { next = Math.max(next, 1.5); bird.hd.to = clamp((ptr[0] - bird.X) / 260, -1.1, 1.1); }
      if (quiet > b) { hand = 1; bird.go(tip, { quick: .9 }); return; }
      if (quiet > lerp(a, b, .45) && quiet < b - .5) { const near = perches().filter(s => s.w !== undefined).sort((q, r) => Math.abs(q.at()[0] - p[0]) - Math.abs(r.at()[0] - p[0]))[0]; if (near && near.id !== bird.spot?.id && Math.abs(near.at()[0] - p[0]) < Math.abs(bird.X - p[0]) - 60) bird.go(near); }
    }

    let tick = false, laid = 0, peeked = 0; sky(true);
    const run = loop(dt => {
      t += dt; still += dt; const busy = story && !story.over, o = root.getBoundingClientRect(), vy = y => y + o.top;
      if (dirty) { dirty = false; wood.paint(R, night(), env({ uSnow: laid = snow.level })); if (!story) snapNest(); }
      if (typeof line === 'function' && busy) { const s = line(); if (s !== status.textContent) status.textContent = s; }
      live2(dt, busy); if (Math.abs(snow.level - laid) > .16 || snow.level === 1 && laid < 1) dirty = true;
      if (!busy) {
        holding(dt);
        if (asleep && ptr && speed > 60 && Math.hypot(ptr[0] - bird.X, ptr[1] - bird.Y + sc * 2) < 420 && t > peeked) { bird.peek = 1.5; peeked = t + 5 + Math.random() * 3; }
        // Follow the reader: leave a perch that scrolls away, and come back when it returns
        if (!bird.fly && !hand && !asleep && !plan) { const y = vy(bird.Y); if (y < 40 || y > innerHeight - 8) { const pool = perches().filter(s => { const q = vy(s.at()[1]); return q > 140 && q < innerHeight - 50; }); if (pool.length) { const s = pool[Math.floor(Math.random() * pool.length)], [bx, by] = s.at(); if (Math.abs(by - bird.Y) > innerHeight * .9 || REDUCED.matches) { if (REDUCED.matches) bird.put(s); else { bird.X = bx + (bx > W / 2 ? -260 : 260); bird.Y = by - 190; } } if (!REDUCED.matches) bird.go(s); } } }
        if (!bird.fly && !hand && !late && !plan && still < 16 && !REDUCED.matches) { next -= dt * (Sky.phase === 'evening' ? .45 : 1); if (next < 0) { next = 4.5 + Math.random() * 4.5; const id = bird.spot?.id, pool = perches().filter(s => s.id !== id && vy(s.at()[1]) > 130 && vy(s.at()[1]) < innerHeight - 30 && (!s.wood || !small && Math.random() < (Sky.phase === 'evening' ? .8 : .35))); if (pool.length) bird.go(pool[Math.floor(Math.random() * pool.length)]); } }
      }
      if (story && !story.step(dt)) story = null;
      words.forEach(q => { if (q.y.v || q.y.x) { q.y.step(dt); q.el.style.transform = `translateY(${q.y.x.toFixed(2)}px)`; } }); wood.step(dt); snow.step(dt, wood.bottom + 260);
      for (const c of [back, front]) if (c._o) c.style.transform = `translate(${(anchor[0] - c._o[0]).toFixed(2)}px,${(anchor[1] - c._o[1] + words[0].y.x).toFixed(2)}px)`;
      const nap = asleep || still > 16 && !late && !lamp && !plan && !busy && !bird.fly && bird.singing <= 0 ? 1 : 0, pose = bird.step(dt, { nap, gaze: busy && story ? (story.flock[0] ? [story.flock[0].X, story.flock[0].Y] : null) : hand && !bird.fly ? [bird.X + 60, bird.Y - sc * 2] : ptr && still < 4 ? ptr : quiet > 1.5 ? ptr : null });
      const there = !!story?.inside && !story.shut; story?.paint(dt, pose); cv.style.visibility = there ? 'hidden' : ''; if (there || asleep && bird.slp.x > .99 && !bird.peek && !R.used && (tick = !tick)) return; const b = cv.getBoundingClientRect(); if (b.bottom < -80 && !bird.fly) return;
      actor.draw({ ...pose, x: 0, y: 0 }, { origin: [CW / 2, CH * OY], radius: sc * 4.1, center: [0, sc * 1.6, 0], night: night(), env: env({ uDust: bird.dust }), dt }); R.used = false; cv.style.transform = `translate(${(bird.X - CW / 2).toFixed(2)}px,${(bird.Y - CH * OY).toFixed(2)}px)`;
    });
    window.__robin = { bird, snow, R, get asleep() { return asleep; }, get story() { return story; }, wood }; // for the test rig
    return () => { run(); ro.disconnect(); removeEventListener('skychange', onSky); Sound.soft = 1; story?.close(); R.free(); };
  }
}
