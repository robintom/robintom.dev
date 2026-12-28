// Every page: the theme button, copy buttons, the section marks beside an article, and the topic filter.
const root = document.querySelector('.v');

/* Theme. The device decides, also when it changes at sunset, until someone presses the button. The first paint is handled in head.html. */
{
  const html = document.documentElement, device = matchMedia('(prefers-color-scheme: dark)'), saved = () => { try { return localStorage.getItem('theme'); } catch { return null; } };
  const paint = theme => { html.dataset.theme = theme; html.dataset.hour = Sky.phase; const bg = getComputedStyle(html).getPropertyValue('--bg').trim(); document.querySelectorAll('meta[name=theme-color]').forEach(m => m.content = bg); root.dispatchEvent(new Event('themechange')); };
  // The new theme opens out of the button that asked for it. Browsers without view transitions just switch.
  root.querySelector('[data-switch]').addEventListener('click', e => {
    const flip = () => { const t = isDark() ? 'light' : 'dark'; try { localStorage.setItem('theme', t); } catch {} paint(t); }; if (!document.startViewTransition || REDUCED.matches) return flip();
    const r = e.currentTarget.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(flip).ready.then(() => html.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] }, { duration: 480, easing: 'cubic-bezier(0.77,0,0.175,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
  });
  device.addEventListener('change', () => { if (!saved()) paint(device.matches ? 'dark' : 'light'); });
  addEventListener('skychange', () => paint(html.dataset.theme));
}

/* A list of posts: one highlight that slides between rows, and a filter once there is enough to filter */
function wireSheet(sheet) {
  const list = sheet.querySelector('.index'); if (!list) return; const rows = [...list.querySelectorAll('li')];
  if (HOVER.matches) {
    const hl = document.createElement('li'); hl.className = 'hl'; hl.setAttribute('aria-hidden', 'true'); list.append(hl); let on = false;
    list.addEventListener('pointerover', e => { const row = e.target.closest('li:not(.hl)'); if (!row) return; const a = list.getBoundingClientRect(), b = row.getBoundingClientRect(); if (!on) hl.style.transition = 'opacity 120ms ease'; hl.style.transform = `translateY(${b.top - a.top}px)`; hl.style.height = b.height + 'px'; hl.style.opacity = 1; if (!on) { hl.offsetWidth; hl.style.transition = ''; on = true; } });
    list.addEventListener('pointerleave', () => { hl.style.opacity = 0; on = false; });
  }
  const filter = sheet.querySelector('.filter'); if (!filter) return; filter.hidden = false;
  filter.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const tag = b.dataset.tag; let year = '', n = 0; filter.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    rows.forEach(li => { li.hidden = !!tag && !li.dataset.tags.split('|').includes(tag); if (li.hidden) return; n++; const y = li.querySelector('.year').textContent; li.classList.toggle('first', y !== year); year = y; }); sheet.querySelector('[role=status]').textContent = `${n} ${n === 1 ? 'entry' : 'entries'}`;
  });
}
document.querySelectorAll('.sheet').forEach(wireSheet);

/* Articles: a copy button on code, and marks that follow the section being read */
document.querySelectorAll('.text pre').forEach(p => {
  const box = p.closest('.highlight') || p, b = document.createElement('button'); if (box === p) return; b.className = 'copy press'; b.innerHTML = '<span>Copy</span><span aria-hidden="true">Copied</span>'; box.append(b);
  b.addEventListener('click', () => { navigator.clipboard?.writeText(p.textContent).catch(() => {}); b.classList.add('done'); clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('done'), 1600); });
});
{
  const marks = [...document.querySelectorAll('.ticks a')], heads = marks.map(a => document.getElementById(decodeURIComponent(a.hash.slice(1))));
  if (marks.length) { const mark = () => { let k = 0; heads.forEach((h, i) => { if (h && h.getBoundingClientRect().top < innerHeight * .4) k = i; }); if (scrollY + innerHeight > document.documentElement.scrollHeight - 30) k = marks.length - 1; marks.forEach((a, i) => a.toggleAttribute('data-on', i === k)); }; mark(); addEventListener('scroll', mark, { passive: true }); }
}
