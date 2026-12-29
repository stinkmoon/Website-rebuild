// The About page while it is scrolled. The page is photographed as it moves, at 1/40 s, with the flash at the end of the exposure: the words stand sharp and
// white at the front, and behind them runs the light they left on their way. At reading speed there is nothing, and when the page stands still the trail is gone.
// One line does not go along. "But I'm not built for reality." stands in a room of its own, a touch askew, and stays where it is on the screen while the page
// streaks past it, quite sharp. Then it gives in, slowly, each word on a spring of its own, and draws a trail like the others; in the end it stands where it always stood.
//
// Nothing here counts on one font: the line breaks, the places of the words and the size of the type are measured as this device draws them.
// With Reduce Motion on, in high contrast, on paper and without scripts the page is the plain text it is in index.html.
const LINE = 2;                               // which sentence stays: the third
const OWN = [.25, -.28, .14, -.2, .28, -.14]; // how far each of its words is turned for itself, in degrees
const OPEN = 25;                              // ms the shutter is open, 1/40 s: a trail is as long as the way the words go in that time
const TOE = [.25, .6];                        // px per ms: up to the first no light shows, from the second on all of it
const LONGEST = .45;                          // the longest trail, in heights of the type. From .48 on it would light the next line
const APART = .055;                           // how far apart, at most, the copies are that draw it, in the same heights: the thinnest strokes still overlap
const LIGHT = .45;                            // how white it is right behind a long stem. From .55 on heavy letters clot
const OVER = 60;                              // ms over which a speed is read

const root = document.documentElement, off = ['(prefers-reduced-motion: reduce)', '(forced-colors: active)'].map(q => matchMedia(q));
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, soft = t => t * t * (3 - 2 * t), part = (v, a, b) => clamp((v - a) / (b - a));
const within = (v, most) => v / (1 + (v / most) ** 4) ** .25;      // v as it is while it is small, and never more than most: no jolt at the limit
const scrolled = () => Math.max(0, scrollY);  // Safari goes below 0 when the page is pulled down
const span = (name, ...inside) => { const s = document.createElement('span'); if (name) s.className = name; s.append(...inside); return s; };

// The trail for a speed, as a text-shadow: copies of the words, step px apart. Even light for a good third of the way, then a soft end. Each is written once.
const made = {};
function trail(speed, em, step) {
  const v = Math.abs(speed), most = LONGEST * em, n = Math.round(most * Math.tanh(v * OPEN / most) / step), lit = Math.round(10 * soft(part(v, ...TOE))) / 10, way = speed < 0 ? -step : step;
  if (!n || !lit) return '';
  const write = () => { const share = Array.from({ length: n }, (_, i) => 1 - soft(part((i + 1) / n, .38, 1.16))), all = -Math.log(1 - LIGHT) * lit / share.reduce((a, b) => a + b); return share.map((a, i) => `0 ${((i + 1) * way).toFixed(3)}px rgb(255 255 255 / ${(1 - Math.exp(-a * all)).toFixed(4)})`).join(', '); };
  return made[`${n} ${lit} ${way}`] ??= write();
}
// A light meter: how fast something goes, read over the last few pictures, like a needle, so that a flutter doesn't move it.
const meter = () => ({ seen: [], speed: 0 }), reset = m => { m.seen = []; m.speed = 0; };
function read(m, now, at) {
  m.seen.push([now, at]); while (m.seen.length > 1 && now - m.seen[1][0] >= OVER) m.seen.shift();
  const v = (at - m.seen[0][1]) / Math.max(OVER, now - m.seen[0][0]); if (Math.abs(v - m.speed) > .08 * Math.abs(m.speed)) m.speed = v;
}

function run(page) {
  const line = page.querySelectorAll('.endgame p')[LINE], text = line.textContent, blocks = [...page.querySelectorAll('.endgame p, .life, .facts section, .blue, .copy')].map(e => ({ e, trail: '' })), all = meter();
  // As tall as the screen while Safari's toolbar shows. Safari changes innerHeight each time its toolbar comes and goes; this changes only with the window.
  const probe = span(''); probe.setAttribute('aria-hidden', 'true'); probe.style.cssText = 'position:absolute;inset:0 0 auto;height:100vh;height:100svh;visibility:hidden;pointer-events:none;z-index:-1'; document.body.append(probe);
  const tall = () => probe.offsetHeight || innerHeight;
  let R = 0, em = 0, aside = 0, words = [], at = 0, jump = true;      // R: half the room. at: where the page was scrolled to a frame ago
  let lit = false, still = 0, high = 0, frame = 0, last = 0;

  const plain = () => { line.removeAttribute('class'); line.removeAttribute('style'); line.replaceChildren(text); words = []; };
  const type = b => { const dots = devicePixelRatio || 1; b.em = parseFloat(getComputedStyle(b.e).fontSize); b.step = Math.max(1, Math.round(dots * Math.min(1.4, b.em * APART))) / dots; };      // a whole number of screen dots, so the copies stay even
  const light = (b, t) => { if (t !== b.trail) b.e.style.textShadow = b.trail = t; };

  // Only the untouched line can say where this browser, in this font, breaks it and where each word stands. So it is measured first, and then taken apart.
  function size() {
    for (const b of blocks) light(b, ''); lit = false; plain(); reset(all);
    const bare = root.scrollHeight - tall(); R = bare < 120 ? 0 : Math.round(clamp(tall() * .15, 84, 180)); if (!R) return;      // a page that can barely scroll stays as it is
    line.style.cssText = `--room: ${R}px; margin-top: calc(.42em + ${2 * R}px)`;
    const spot = document.createRange(), loose = span('loose'); let row = null, top = -Infinity; em = parseFloat(getComputedStyle(line).fontSize);
    for (const m of text.matchAll(/\S+/g)) {
      spot.setStart(line.firstChild, m.index); spot.setEnd(line.firstChild, m.index + m[0].length);
      const r = spot.getBoundingClientRect(), e = span('', m[0]);
      if (r.top > top + em / 2) { if (row) loose.append(' '); loose.append(row = span('')); } else row.append(' ');
      row.append(e); top = r.top; words.push({ e, row, left: r.left, y: 0, v: 0, d: 0, trail: '', ...meter() });
    }
    loose.setAttribute('aria-hidden', 'true'); line.replaceChildren(span('whole', text), loose); line.classList.add('adrift');
    const box = line.getBoundingClientRect(), rect = w => w.e.getBoundingClientRect(), slip = words.some(w => w.left % 1) ? .2 : 1.2; let widest = 0;      // Safari gives w.left in whole pixels
    words.forEach((w, i) => {
      const o = w.left - rect(w).left; if (Math.abs(o) > slip) w.e.style.marginLeft = `${o.toFixed(2)}px`;      // only where a font or a browser sets a word on its own otherwise than in the line
      const r = rect(w), beside = q => q?.row === w.row ? q : w; type(w);
      w.x = r.left + r.width / 2 - box.left; w.h = r.top + r.height / 2 - box.top - box.height / 2; widest = Math.max(widest, r.right - box.left);
      w.a = beside(words[i - 1]); w.b = beside(words[i + 1]); w.own = OWN[i % OWN.length]; w.r = mix(8, 5.5, i / Math.max(1, words.length - 1));      // r: how soon its spring brings it home. "But" first, "reality." last
    });
    aside = clamp(box.width - widest - .3 * em, 0, .9 * em); jump = true; drift(0);
  }

  // Where the line is. Its place is -R * (1 - u)², u being how much of the room has been scrolled through: quite still at first, exactly as fast as the page where it joins the others.
  function drift(dt) {
    const y = scrolled(), moved = y - at; at = y; if (!R) return false;
    if (Math.abs(moved) > tall() / 2) jump = true;      // a leap to another place is no movement
    const u = clamp(y / (2 * R)), goal = -R * (1 - u) ** 2, a = 1 - soft(u), set = jump || u === 1; let calm = set || !moved; jump = false;
    const most = set ? 0 : within(-.8 * goal, .6 * em), far = 1.2 * most;      // how far a word may stray from the way of the line: less and less towards the end
    for (const w of words) {
      if (set) { w.y = goal; w.v = w.d = 0; continue; }
      w.y = clamp(w.y + moved, goal - far, goal + far); w.v = clamp(w.v, -w.r * far, w.r * far);      // the page has moved, the word has not
      for (let left = dt / 1000; left > 1e-6; left -= 1 / 120) { const t = Math.min(left, 1 / 120); w.v += w.r * (w.r * (goal - w.y) - 2 * w.v) * t; w.y += w.v * t; }      // a spring that never swings past
      w.d = within(w.y - goal, most); if (Math.abs(w.y - goal) > .05 || Math.abs(w.v) > .5) calm = false;
    }
    if (calm) for (const w of words) { w.y = goal; w.v = w.d = 0; }
    line.classList.toggle('moving', !calm); line.style.transform = u < 1 ? `translateY(${goal.toFixed(2)}px)` : '';
    const turn = -.7 * a * Math.PI / 180, cos = Math.cos(turn), sin = Math.sin(turn);      // the whole line, about its left end
    for (const w of words) {
      const X = aside * a + w.x * (cos - 1) - w.h * sin, Y = w.d + w.x * sin + w.h * (cos - 1), bend = Math.atan2(w.b.d - w.a.d, w.b.x - w.a.x || 1);      // bend: the words lean as the line runs
      w.e.style.transform = u < 1 ? `translate(${X.toFixed(2)}px, ${Y.toFixed(2)}px) rotate(${((turn + bend) * 180 / Math.PI + w.own * a).toFixed(3)}deg)` : '';
    }
    return !calm;
  }

  // The light. The flash photographs what moves on the screen: the page by its scroll, each word of the line by its own way over the screen.
  function expose(now) {
    const y = scrollY, before = all.seen.at(-1), rest = before?.[1] === y, places = words.map(w => w.e.getBoundingClientRect()), was = lit; let calm = true;
    if (before && Math.abs(y - before[1]) > 10 * (now - before[0])) { reset(all); words.forEach(reset); }      // a leap, by a link or the Home key: nobody saw it travel
    still = rest ? still + 1 : 0; if (!rest) read(all, now, y); else if (still > 1 && now - before[0] >= 30) all.speed = 0;      // the page stands: sharp at once. (One still picture alone doesn't count: Safari can give the same place twice.)
    words.forEach((w, i) => { const top = -places[i].top, p = w.seen.at(-1); if (p && Math.abs(top - p[1]) > .05) calm = false; read(w, now, top); });
    const over = rest && still > 1 && !all.speed && calm; if (over) { reset(all); words.forEach(reset); still = 0; }
    lit = Math.abs(all.speed) > TOE[0];
    if (lit && !was) { high = tall() + 120; for (const b of blocks) { const r = b.e.getBoundingClientRect(); b.top = r.top + y; b.foot = r.bottom + y; type(b); } }      // 120: Safari's toolbar may be away
    if (lit || was) for (const b of blocks) light(b, !lit || b.foot < y || b.top > y + high || R && b.e === line ? '' : trail(all.speed, b.em, b.step));      // only words on the screen
    words.forEach((w, i) => light(w, places[i].bottom > 0 && places[i].top < innerHeight && w.speed * all.speed >= 0 ? trail(w.speed, w.em, w.step) : ''));      // straightening up, a word can move a little against the page: that is no travelling, and it stays sharp
    return !over;
  }

  // Runs only while something moves. dt is never 0 (some browsers round their clock) and never more than 50.
  const step = now => { const dt = last ? clamp(now - last, 1, 50) : 16; last = now; frame = 0; const a = drift(dt), b = expose(now); if (a || b) wake(); else last = 0; };
  const wake = () => { frame ||= requestAnimationFrame(step); };
  let w = probe.offsetWidth, h = probe.offsetHeight; const watch = new ResizeObserver(() => { if (probe.offsetWidth === w && probe.offsetHeight === h) return; w = probe.offsetWidth; h = probe.offsetHeight; size(); }); watch.observe(probe);
  size(); addEventListener('scroll', wake, { passive: true });
  return {
    place(y) { scrollTo(0, y); jump = true; drift(0); },
    stop() { removeEventListener('scroll', wake); cancelAnimationFrame(frame); watch.disconnect(); probe.remove(); for (const b of blocks) light(b, ''); blocks.forEach(b => b.e.getAttribute('style') || b.e.removeAttribute('style')); plain(); },
  };
}

// The page comes, scrolled to y (0, or where it was left). It goes: everything is as it stands in index.html.
let page = null, on = null, paper = false;
const again = () => { on?.stop(); on = null; if (page && !paper && !off.some(q => q.matches)) on = run(page); };
export function enter(view, y) { page = view; again(); on?.place(y); }
export function leave() { page = null; again(); }
off.forEach(q => q.addEventListener?.('change', again));
addEventListener('beforeprint', () => { paper = true; again(); }); addEventListener('afterprint', () => { paper = false; again(); });
