// The title of one series turns to film on the way from the Series list to its gallery, and again on the way back.
// Both titles are built from left to right, out of film that slides in from the left. The gallery's comes apart from right to left.
// Nothing here can hold up a visit: the site goes on by itself, and this only plays over it. If the film is late, fails or is interrupted, the site is simply there.
const SLUG = 'nobody-shoots-film-this-way';
const clamp = t => Math.max(0, Math.min(1, t)), number = v => parseFloat(v) || 0;
let serial = 0;

// Where every letter stands, in the visitor's own font, with its spacing and its line breaks. A new line begins where a letter's box drops by more than half its height.
const ruler = document.createElement('canvas').getContext('2d');
function measure(tag, text) {
  const node = tag.firstChild, style = getComputedStyle(tag), box = (tag.closest('a') || tag).getBoundingClientRect(), own = tag.getBoundingClientRect(), size = number(style.fontSize), spacing = number(style.letterSpacing);
  if (node?.nodeType !== Node.TEXT_NODE || !node.data.startsWith(text) || !own.width || !size) throw new Error('The title cannot be measured');
  const range = document.createRange(), rects = [...text].map((_, i) => { range.setStart(node, i); range.setEnd(node, i + 1); return range.getBoundingClientRect(); });
  let row = 0, y = rects[0].top + rects[0].height / 2; const chars = rects.map(r => { const m = r.top + r.height / 2; if (m - y > r.height / 2) { row++; y = m; } return { x: r.left, y, row, w: r.width }; });
  // Safari tells the place of a letter in whole pixels. There, where the type itself agrees to within a pixel or so, it is the finer ruler.
  ruler.font = `${style.fontWeight} ${size}px ${style.fontFamily}`; const wide = t => ruler.measureText(t).width;
  if (rects.every(r => !r.height || Math.abs(r.left - rects[0].left - Math.round(r.left - rects[0].left)) < .01)) for (let a = 0, z; a < chars.length; a = z) { for (z = a; z < chars.length && chars[z].row === chars[a].row;) z++; const x = chars.slice(a, z).map((_, i) => chars[a].x + wide(text.slice(a, a + i + 1)) - wide(text[a + i]) + i * spacing); if (x.every((v, i) => !rects[a + i].height || Math.abs(v - chars[a + i].x) < 1.3)) x.forEach((v, i) => { chars[a + i].x = v; }); }
  chars.forEach((c, i) => { const n = chars[i + 1]; if (n && n.row === c.row && n.x >= c.x) c.w = n.x - c.x; });
  if (chars.some(c => !Number.isFinite(c.x + c.y + c.w))) throw new Error('The title has no place');
  return { text, box: { x: box.left, y: box.top }, family: style.fontFamily, size, weight: style.fontWeight, chars, color: () => getComputedStyle(tag).color };
}
// The same for a copy, with all that is needed to draw the same letters in the same place. Fonts differ, so a mark is stood on the line for a moment to find the baseline. It is as wide as the type is large, for browsers that enlarge text without saying so, and takes its type from the title alone: site.css sets the count, a span as well, smaller.
function measureCopy(copy, text) {
  const p = measure(copy, text), range = document.createRange(), mark = document.createElement('i'); range.setStart(copy.firstChild, 0); range.setEnd(copy.firstChild, 1); const r = range.getBoundingClientRect();
  mark.style.cssText = 'display:inline-block;width:1em;height:0;font:inherit'; copy.prepend(mark); const m = mark.getBoundingClientRect(); mark.remove(); if (m.width > p.size * 1.02) p.size = m.width;
  p.drop = m.bottom - r.top - r.height / 2; if (!(p.drop > p.size * .2 && p.drop < p.size * .5)) p.drop = p.size * .346;
  // How far the ink itself reaches, letter by letter, and above and below the line.
  ruler.font = `${p.weight} ${p.size}px ${p.family}`; const all = ruler.measureText(text); p.up = all.actualBoundingBoxAscent || p.size; p.down = all.actualBoundingBoxDescent || p.size * .3; p.chars.forEach((c, i) => { c.r = c.x + (ruler.measureText(text[i]).actualBoundingBoxRight || c.w); });
  // Letters drawn at another size than the page's own would be worse than no film.
  const z = p.chars.findLastIndex((c, i) => c.row === 0 && text[i].trim()), wide = p.chars[z].x - p.chars[0].x, drawn = ruler.measureText(text.slice(0, z)).width + z * number(getComputedStyle(copy).letterSpacing); if (Math.abs(drawn / wide - 1) > .05) throw new Error('The letters would not match'); return p;
}

export function createFilmTransition({ wall, menu, calm, isWall }) {
  const k = wall.blocks.findIndex(b => b.slug === SLUG), title = wall.tags[k], text = wall.blocks[k]?.name, scene = wall.stage.closest('.view-wall'); if (!title || !scene) return { start() {}, returnToList() {}, at() {}, route() {} };
  let film = null, loading = null, tries = 0, retry = 0, playing = null, soon = 0;

  // The film loads when someone reaches for the list, or stands in this gallery, never before. Browsers remember a file that failed, so another try asks under another name.
  function preload() {
    if (calm.matches || film || loading || performance.now() < retry) return;
    loading = import('./film.js' + (tries ? '?again=' + tries : '')).then(m => { film = m; m.prepare(); }).catch(() => { tries++; retry = performance.now() + 1500; }).finally(() => { loading = null; });
  }
  for (const type of ['pointerover', 'pointerdown', 'focusin']) document.addEventListener(type, e => { if (e.target.closest?.('.menu-button, #menu .menu-list')) preload(); }, { passive: true });
  document.querySelector('.menu-button').addEventListener('click', preload, true);
  // In this gallery the list is one press away, and on a phone nothing announces that press: the film is made ready as soon as the wall has come to rest.
  const here = () => isWall() && wall.S.lv === 'field' && wall.S.b === k, still = () => { const { g, page } = wall.S; return !wall.T && page === k && Math.abs(g.k - 1) < .01 && Math.abs(g.x) < 1 && Math.abs(g.y) < 1; };
  function ready(n = 0) { clearTimeout(soon); if (!film && !calm.matches && n < 40) soon = setTimeout(() => { if (here()) still() && (wall.quietAt || n > 8) ? preload() : ready(n + 1); }, 250); }
  calm.addEventListener?.('change', () => { if (calm.matches) stop(); });

  // Where the heading will stand in the gallery, or stands now: a copy is put there, measured and taken away.
  function heading() {
    const p = wall.tagAt(wall.state('field', SLUG), k), copy = title.cloneNode(true); copy.hidden = false; copy.removeAttribute('href'); copy.setAttribute('aria-hidden', 'true'); copy.classList.toggle('big', p.z > wall.tagSize * 1.3);
    Object.assign(copy.style, { fontSize: p.z.toFixed(2) + 'px', maxWidth: Math.floor(p.room) + 'px', transform: `translate(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px) translateY(-100%)`, visibility: 'hidden', pointerEvents: 'none' }); wall.tagHost.append(copy);
    try { const p = measureCopy(copy, text); p.color = () => getComputedStyle(title).color; return p; } finally { copy.remove(); }
  }
  const name = (list = menu) => [...list.querySelectorAll('.m-name')].find(n => n.textContent === text);

  // A still copy of the list, scrolled as the real one was. It takes no clicks, no focus and no part in what a screen reader hears.
  function sheet(host, reverse) {
    const copy = menu.cloneNode(true), hovered = matchMedia('(hover: hover)').matches && menu.querySelector('.menu-list').matches(':hover'); copy.removeAttribute('id'); copy.inert = true;
    Object.assign(copy.style, { position: 'absolute', inset: '0 auto 0 0', width: (menu.clientWidth || innerWidth) + 'px', height: 'auto', zIndex: 'auto', animation: 'none', pointerEvents: 'none', overflow: 'hidden' });
    for (const n of copy.querySelectorAll('.menu-list a, .menu-list span')) n.style.transition = 'none'; for (const a of copy.querySelectorAll('a')) a.tabIndex = -1;
    host.append(copy); copy.scrollTop = menu.scrollTop;
    const row = name(copy), link = row.closest('a'), items = [...copy.querySelectorAll('.menu-list li')], facts = [...link.children].filter(n => n !== row), others = [...items.filter(n => !n.contains(row)), ...[...copy.children].filter(n => !n.matches('.menu-list'))]; for (const li of items) li.style.animation = 'none';
    // Under a mouse the other titles are grey already (see .menu-list:hover in site.css), so they have less far to go to the same pale tone.
    const pale = others.map(n => { if (!hovered || !n.matches('li')) return .31; for (const q of n.querySelectorAll('a, .m-n, .m-when')) q.style.color = '#a4a7ad'; return .79; });
    return { row, link, draw(t, leave) {
      const q = clamp((t - leave + .12) / .45); copy.style.opacity = String(1 - q * q * (3 - 2 * q)); for (const n of facts) n.style.opacity = String(clamp(1 - t / (reverse ? .13 : .29)));
      others.forEach((n, i) => { n.style.opacity = String((1 - (1 - pale[i]) * clamp(t / .36)) * clamp((leave - .08 - t) / .55)); });
    } };
  }
  // The letters that are whole and at rest are the page's own text. This hides all others, each line in a band of its own that holds all the ink of that line, and leaves the count beside the title and the year under it alone.
  function hide(p, rest) {
    if (rest === (p.lying ? text.length : 0)) return 'none'; const { chars } = p, last = chars[chars.length - 1], bare = [], px = v => v.toFixed(2) + 'px'; let top = -999;
    for (let row = 0; row <= last.row; row++) {
      const a = chars.findIndex(c => c.row === row), z = chars.findLastIndex(c => c.row === row), foot = chars[a].y + p.drop + p.down, below = chars[z + 1]; let x = -999, e = below ? 9999 : last.r + 1.5; const y = below ? (foot + below.y + p.drop - p.up) / 2 : p.alone ? 9999 : foot + 2;
      if (rest != null) { if (p.lying) { if (z < rest) x = e; else if (a < rest) x = Math.max(chars[rest].x, chars[rest - 1].r + .3); } else if (a >= rest) e = x; else if (z >= rest) e = chars[rest].x - .15; }
      if (e > x) bare.push([x - p.box.x, top - p.box.y, e - p.box.x, y - p.box.y]); top = y;
    }
    return `polygon(evenodd, -1999px -1999px, 19999px -1999px, 19999px 19999px, -1999px 19999px, -1999px -1999px${bare.map(([x, y, e, z]) => `, ${px(x)} ${px(y)}, ${px(e)} ${px(y)}, ${px(e)} ${px(z)}, ${px(x)} ${px(z)}, ${px(x)} ${px(y)}, -1999px -1999px`).join('')})`;
  }

  function stop() {
    const p = playing; if (!p) return; playing = null; cancelAnimationFrame(p.raf); clearTimeout(p.timer); for (const off of p.listeners) off();
    try { p.art?.destroy(); } catch { /* the page comes back all the same */ }
    for (const restore of p.restore.reverse()) restore(); p.style.remove(); p.host.remove();
  }
  function play(event, reverse) {
    if (menu.hidden || calm.matches || document.hidden || window.visualViewport?.scale > 1.01 || !film) { preload(); return; }
    stop(); const host = document.createElement('div'), style = document.createElement('style'), p = playing = { reverse, arrived: reverse, host, style, restore: [], listeners: [], raf: 0, timer: 0, art: null }, id = 'film-' + ++serial;
    const mark = (n, attr) => { n.setAttribute(attr, id); p.restore.push(() => n.removeAttribute(attr)); }, set = (n, v) => scene.style.setProperty(n, v), listen = (n, type, f, o) => { n.addEventListener(type, f, o); p.listeners.push(() => n.removeEventListener(type, f, o)); };
    try {
      // Absolute, as every layer over the wall is (see docs/DECISIONS.md). A page that was scrolled is still scrolled until the wall has taken its place.
      host.dataset.filmActive = '';      // so that a test can see that it plays
      host.setAttribute('aria-hidden', 'true'); let top = scrollY; const began = top, wide = innerWidth, fit = () => { host.style.top = top + 'px'; host.style.height = innerHeight + 'px'; };
      Object.assign(host.style, { position: 'absolute', left: '0', width: document.documentElement.clientWidth + 'px', zIndex: '12', overflow: 'hidden', pointerEvents: 'none' }); fit(); document.body.append(host);
      const list = sheet(host, reverse), listed = Object.assign(measureCopy(list.row, text), { lying: reverse, wide: 7.8 }), headed = heading(); Object.assign(headed, { lying: true, wide: Math.min(10.4, Math.max(7.8, headed.size * .27)), alone: true }); const art = p.art = film.createFilm(host, reverse ? { from: headed, to: listed } : { from: listed, to: headed }), { duration, send, receive } = art;
      if (reverse) { mark(menu, 'data-film-return'); p.restore.push(() => menu.style.removeProperty('pointer-events')); }           // the real list comes in underneath, unseen, so that it is already at rest when it shows
      p.restore.push(() => { for (const n of ['--film-year', '--film-count', '--film-title']) scene.style.removeProperty(n); }); mark(title, 'data-film-title'); mark(title.querySelector('span'), 'data-film-count'); mark(scene.querySelector('.facts-line'), 'data-film-year');
      style.textContent = `[data-film-return="${id}"]{opacity:0!important}[data-film-year="${id}"]{transition:none!important;opacity:var(--film-year)!important}[data-film-count="${id}"]{opacity:var(--film-count)}[data-film-title="${id}"]{clip-path:var(--film-title)}`; document.head.append(style);
      // Any touch, key or scroll is the visitor going on: the film ends there and then. The one scroll that isn't theirs is the wall's own, when it takes over from a scrolled page.
      const over = e => {
        if (e === event || e.repeat || ['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
        if (e.type === 'scroll' && (!p.arrived || host.contains(e.target) || began && e.target === document && !scrollY)) return;
        // On the way in the list is only a picture of itself. A press on it ends the film, and does nothing to the gallery that is already there underneath.
        if (e.type === 'pointerdown' && host.contains(e.target)) { const swallow = c => { c.preventDefault(); c.stopPropagation(); }, enough = () => document.removeEventListener('click', swallow, true); document.addEventListener('click', swallow, { capture: true, once: true }); setTimeout(enough, 700); setTimeout(() => document.addEventListener('pointerdown', enough, { capture: true, once: true })); }
        stop();
      };
      for (const type of ['pointerdown', 'click', 'keydown', 'wheel', 'touchstart', 'scroll']) listen(document, type, over, { capture: true, passive: true }); for (const type of ['orientationchange', 'pagehide']) listen(window, type, stop); listen(document, 'visibilitychange', () => { if (document.hidden) stop(); });
      // Safari's toolbar changes the height while it folds away. That isn't a new size: go on, unless the words have moved.
      let resized = false; listen(window, 'resize', () => { resized = true; }); if (window.visualViewport) listen(visualViewport, 'resize', () => { resized = true; });
      const same = (a, b) => a.chars.every((c, i) => Math.abs(c.x - b.chars[i].x) < .6 && Math.abs(c.y - b.chars[i].y) < .6), still = () => !(window.visualViewport?.scale > 1.01) && same(heading(), headed) && (!reverse || same(measure(name(), text), listed));
      const show = t => {
        const { side, rest } = art.draw(t), menuSide = (side === 'to') === reverse, near = reverse ? t : duration - t;      // near: how long since the gallery was at rest, or until it is
        if (reverse) { list.draw(duration - t, duration - receive); menu.style.pointerEvents = menuSide ? '' : 'none'; } else { list.draw(t, send); host.style.pointerEvents = menuSide ? 'auto' : 'none'; }      // a press lands on what is seen
        list.link.style.clipPath = hide(listed, menuSide ? rest : null); set('--film-title', hide(headed, menuSide ? null : rest)); set('--film-year', clamp((.46 - near) / .38).toFixed(4)); set('--film-count', clamp((.12 - near) / .11).toFixed(4));
      };
      let clock = 0, late = 0, room = wall.W, tall = wall.H, before = performance.now();
      const frame = now => {
        if (playing !== p) return;
        try {
          if (p.arrived) {
            if (!isWall() || menu.hidden === reverse || calm.matches || document.hidden || wall.S.lv !== 'field' || wall.S.b !== k) return stop();
            if (scrollY) scrollTo(0, 0); if (top) { top = 0; fit(); } if (innerWidth !== wide) return stop(); if (wall.W !== room || wall.H !== tall) { room = wall.W; tall = wall.H; resized = true; } if (resized && (!reverse || clock > 900)) { resized = false; if (!still()) return stop(); fit(); }
            const gap = Math.max(0, now - before), wait = Math.min(Math.max(0, gap - 50), Math.min(450, 4900 - duration * 1000) - late); late += wait; clock += gap - wait; if (clock >= duration * 1000) return stop(); show(clock / 1000);      // a frame that comes late makes the film wait, not jump, for as long as it can still end within five seconds
          }
          before = now; p.raf = requestAnimationFrame(frame);
        } catch { stop(); }
      };
      show(0); p.raf = requestAnimationFrame(frame); p.timer = setTimeout(stop, 4950);
    } catch { stop(); }
  }
  return {
    // A link was followed. It counts only when it is this title, in the list.
    start(a, h, event) { if (h === '#' + SLUG && menu.contains(a)) play(event, false); },
    // The list was opened. It counts in this gallery, however the visitor came to it, with its title in its place.
    returnToList(event) { if (here() && still()) play(event, true); },
    // The wall went somewhere by itself.
    at() { ready(); },
    route(r) { ready(); if (!playing) return; if (playing.reverse || r.view !== 'wall' || r.slug !== SLUG || r.lv !== 'field') stop(); else playing.arrived = true; },
  };
}
