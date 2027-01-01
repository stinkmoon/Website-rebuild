// The Index, like the index at the back of a book: look a picture up by day, year, place, title or number, across all the series at once.
// A word that is pressed goes into Find, and Find shows what fits, series by series in their one order (find.js says what it looks through).
// Everything comes from the picture list and the small sheets the wall uses. The plain list in index.html is for visitors without scripts.
import { daily } from './data.js';
import { sourcesFor, itemOf } from './tiles.js';
import { isDaily, monthName, dayAddress, spoken, starred, MANY } from './days.js';
import { ORDER, seriesName, seriesCount, span } from './pages.js';
import { SHARED, PLACES, years } from './layout.js';
import { STAIRS } from './stairs.js';
import { TREES } from './trees.js';
import { asked, find, dateOf } from './find.js';
import { at } from './where.js';
import { url } from './address.js';

// A picture whose title is blank in data.js stands with the ones that Greg called Untitled. Its own page shows no title.
const UNTITLED = 'Untitled';

const FACES = 'counter-portraits', NUMBERED = [STAIRS, FACES, TREES];
const num = n => n.toLocaleString('en-US'), phone = () => innerWidth < 760;
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const all = slug => Array.from({ length: seriesCount(slug) }, (_, i) => i);
const list = l => l.join(', ').replace(/, ([^,]*)$/, ' and $1');

// ---------- one small picture, whole, cut out of the sheets the wall uses ----------
const WIDE = [[/ten\/small/, 1088], [/ten\/medium/, 2128], [/ten\/mid\//, 1076], [/check\/small/, 572], [/check\/medium/, 1628], [/check\/mid\//, 2220], [/portraits\/small/, 768], [/portraits\/medium/, 1776], [/portraits\/mid-/, 2000], [/steps\/small/, 500], [/steps\/medium/, 1620], [/trees\/small/, 300], [/trees\/medium/, 972], [/trees\/mid/, 2412], [/still\/far/, 1400], [/still\/mid-/, 2040], [/still\/set/, 602], [/still\/huggie-set/, 635]];
const shape = (slug, i) => { const it = itemOf(slug, i), s = it || sourcesFor(slug, i).at(-1); return it ? it.w / it.h : s.sw / s.sh; };
function pic(slug, i, w) {
  const want = w * Math.min(2, devicePixelRatio || 1), srcs = sourcesFor(slug, i).filter(s => !/\/(near|day)[-/]/.test(s.url)), s = srcs.find(x => x.res * 1.15 >= want) || srcs.at(-1), k = (w + 1) / s.sw, h = Math.floor(w * s.sh / s.sw), sheet = WIDE.find(([r]) => r.test(s.url))?.[1] || s.sw;
  const p = el('i', 'ix-pic'); p.style.cssText = `width:${w}px;height:${h}px;--u:url("${at(s.url)}");background-size:${(sheet * k).toFixed(3)}px auto;background-position:${(-s.sx * k - .5).toFixed(3)}px ${(-s.sy * k - (s.sh * k - h) / 2).toFixed(3)}px`; return p;
}
const address = (slug, i) => isDaily(slug) ? dayAddress(daily[slug], i) : `#${slug}-${i + 1}`;
function label(slug, i) { if (isDaily(slug)) return spoken(daily[slug], i); const it = itemOf(slug, i); return `${it?.title || `${seriesName(slug)} ${i + 1}`}${!it?.title && it?.alt ? ': ' + it.alt : ''}`; }
function link(slug, i, w, words) { const a = el('a', 'ix-a'); a.href = address(slug, i); a.append(pic(slug, i, w)); a.setAttribute('aria-label', label(slug, i)); if (words != null) a.append(words.nodeType ? words : el('span', 'ix-n', words)); return a; }

// The files of a block are asked for when it comes near the screen. Its size is known from the start, so nothing moves.
const near = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('near'); near.unobserve(e.target); } }), { rootMargin: '700px 0px' });
const block = (cls, ...inside) => { const b = el('div', 'ix-block ' + cls); b.append(...inside); near.observe(b); return b; };

// ---------- the forms ----------
const chosen = {};                            // the year last chosen in each day by day series
function dates(slug, hits, room) {
  const s = daily[slug], only = hits.length < s.dates.length, has = [...new Set(hits.map(i => s.dates[i].slice(0, 4)))], box = el('div'), bar = el('div', 'day-years'), months = el('div'); bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', `Year, ${seriesName(slug)}`);
  const across = phone() ? 7 : 0, w = across ? Math.floor((room - (across - 1) * 6) / across) : 40;
  const show = y => {
    bar.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.value === y)); months.replaceChildren();
    for (let m = 1; m <= 12; m++) {
      const own = hits.filter(i => s.dates[i].startsWith(y) && +s.dates[i].slice(5, 7) === m); if (!own.length) continue; const days = el('div', 'ix-days');
      days.append(...own.map(i => link(slug, i, w, +s.dates[i].slice(8) + (s.times[i] ? '*' : '')))); months.append(block('ix-month', el('h3', '', monthName(m)), days));
    }
  };
  for (const y of has) { const b = el('button', '', y); b.type = 'button'; b.value = y; b.addEventListener('click', () => { if (!only) chosen[slug] = y; show(y); }); bar.append(b); }
  box.append(bar, months); show(has.includes(chosen[slug]) ? chosen[slug] : has.at(-1)); if (Object.keys(s.times).length) box.append(el('p', 'many-note', MANY)); return box;
}
// A few days out of several years ("June 14"): all of them at once, each with its full date.
function someDays(slug, hits) {
  const s = daily[slug], w = phone() ? 84 : 112; return block('ix-titled', ...hits.map(i => { const c = el('span', 'ix-c'); c.append(el('span', 'ix-t', starred(s, i))); const a = link(slug, i, w, c); a.style.width = w + 'px'; return a; }));
}
const scattered = (slug, hits) => isDaily(slug) && hits.length <= 62 && hits.length < seriesCount(slug) && new Set(hits.map(i => daily[slug].dates[i].slice(0, 4))).size > 1;
function plain(slug, hits, room) {
  const small = phone(), n = small ? (slug === FACES ? 4 : 5) : 0, w = i => n ? Math.floor((room - (n - 1) * 6) / n) : slug === FACES ? 96 : slug === TREES ? Math.round(110 * shape(slug, i)) : 88;
  const b = block('ix-plain', ...hits.map(i => link(slug, i, n && slug === TREES ? Math.floor(w(i) * Math.min(1, shape(slug, i))) : w(i), i + 1))); return b;
}
function titled(slug, hits, room, h = phone() ? 92 : 150) {
  return block('ix-titled', ...hits.map(i => {
    const it = itemOf(slug, i), most = Math.min(room, h * 2.1), w = Math.min(most, h * shape(slug, i)), c = el('span', 'ix-c'), t = el('span', 'ix-t', it.title || UNTITLED); c.append(t); if (it.year && !it.title.endsWith(it.year)) c.append(el('span', 'ix-y', it.year));
    const a = link(slug, i, Math.floor(w), c); a.style.width = Math.max(Math.floor(w), phone() ? 84 : 112) + 'px'; return a;
  }));
}
// What names the pictures of a series decides its form: dates, the picture alone with its number, or picture and title.
const form = (slug, hits, room) => scattered(slug, hits) ? someDays(slug, hits) : (isDaily(slug) ? dates : NUMBERED.includes(slug) ? plain : titled)(slug, hits, room);
// As many pictures as fit in one line, spread over all of them, never one cut in two. Each opens its own picture. With the keyboard
// a strip is one stop: the arrow keys go along it. own: [series, number] of each picture.
function strip(own, room, h, name) {
  const s = el('div', 'ix-strip'), gap = 5, w = ([slug, i]) => Math.max(24, Math.floor(h * shape(slug, i))), pick = n => Array.from({ length: n }, (_, k) => own[n < 2 ? 0 : Math.round(k * (own.length - 1) / (n - 1))]);
  s.setAttribute('role', 'group'); s.setAttribute('aria-label', name); let n = Math.min(own.length, Math.floor((room + gap) / (24 + gap))); while (n > 1 && pick(n).reduce((x, p) => x + w(p) + gap, -gap) > room) n--;
  const as = pick(n).map(p => { const a = link(...p, w(p)); a.tabIndex = -1; return a; }); if (as[0]) as[0].tabIndex = 0; s.append(...as);
  s.addEventListener('keydown', e => { const k = as.indexOf(e.target), to = { ArrowRight: k + 1, ArrowLeft: k - 1, Home: 0, End: as.length - 1 }[e.key]; if (k < 0 || !as[to]) return; e.preventDefault(); as[k].tabIndex = -1; as[to].tabIndex = 0; as[to].focus(); });
  near.observe(s); return s;
}
const of = (slug, hits) => hits.map(i => [slug, i]);
// Pictures that hang in two series stand once, under For the Eye, as on the wall.
function once(shown, hits) { const two = shown.includes(SHARED.at) ? new Set(hits(SHARED.at)) : new Set(); return shown.flatMap(s => of(s, s === SHARED.in ? hits(s).filter(i => !two.has(SHARED.pairs[i + 1] - 1)) : hits(s))); }
const dated = (slug, i) => isDaily(slug) ? daily[slug].dates[i] : slug === FACES || slug === TREES ? '' : slug === STAIRS ? String(years(STAIRS)[0]) : dateOf(itemOf(slug, i)) || itemOf(slug, i).year;
const way = slug => { const a = el('a', '', 'Series page'); a.href = url('#page-' + slug); a.setAttribute('aria-label', `Series page, ${seriesName(slug)}`); return a; };

export class Index {
  constructor(root) {
    this.root = root; const $ = s => root.querySelector(s); this.word = $('.by-word'); this.found = $('.found'); this.open = new Set();
    this.host = el('div', 'ix'); $('.index-body').before(this.host); $('.index-body').hidden = true; $('.finder').addEventListener('submit', e => e.preventDefault());
    const p = el('p', 'ix-tries', 'Try: '); for (const t of ['Cactus', 'June 14', 'Dog in the leaves']) { const b = el('button', '', t); b.type = 'button'; b.addEventListener('click', () => this.ask(t)); p.append(b, ' '); } $('.finder').append(p);
    this.word.addEventListener('input', () => { clearTimeout(this.late); this.late = setTimeout(() => { this.keep(); this.draw(); }, 120); });
    addEventListener('popstate', () => this.recall());
    addEventListener('scroll', () => { this.next ||= requestAnimationFrame(() => { this.next = 0; this.run(); }); }, { passive: true });
    addEventListener('resize', () => { clearTimeout(this.slow); this.slow = setTimeout(() => { if (root.clientWidth && this.width !== root.clientWidth) this.draw(); }, 200); });
  }
  // The letter of the highest row of titles below the bar at the top. The last rows can't get that far up when the page ends below them, so on
  // the way down the line that counts moves down too, just enough that the last letter has its turn at the foot of the page.
  run() {
    const { big, rows } = this.letter || {}; if (!big?.offsetParent) return; const line = 120, left = document.documentElement.scrollHeight - innerHeight - scrollY, done = Math.max(0, line - rows[0].getBoundingClientRect().top);
    const last = rows.at(-1).getBoundingClientRect().top - left, y = line + Math.max(0, last + 1 - line) * (done ? done / (done + Math.max(0, left)) : 0), now = rows.findLast(r => r.getBoundingClientRect().top <= y) || rows[0];
    if (big.textContent !== now.dataset.letter) big.textContent = now.dataset.letter;
  }
  // Each time the Index comes up. The width is known only then.
  start() { if (history.state?.ixq == null) this.keep(); this.recall(); if (this.width !== this.root.clientWidth) this.draw(); }
  // What is asked is a step in the browser's history, so Back returns to the whole index.
  keep(how = 'replaceState') { try { history[how]({ ...history.state, ixq: this.word.value }, ''); } catch { /* Safari refuses more than 100 changes in 30 seconds; Find still works */ } }
  recall() { const q = history.state?.ixq; if (q == null || q === this.word.value) return; this.word.value = q; this.draw(); }
  ask(t) { const was = this.word.value; this.word.value = t; if (t !== was) this.keep('pushState'); this.draw(); const h = this.host.querySelector('.ix-asked h2') || this.word; h.focus({ preventScroll: true }); if (this.host.getBoundingClientRect().top < 0) this.root.querySelector('.index-head').scrollIntoView({ block: 'start' }); }
  draw() {
    const w = asked(this.word.value), got = w ? find(this.word.value) : null; this.width = this.root.clientWidth; this.room = this.host.clientWidth || innerWidth - (phone() ? 32 : 56);
    this.host.replaceChildren(...(w ? this.results(got) : this.whole()));
    // A series that fits only as a whole (by what its page says, or by its years when its pictures have none) is named after the count.
    const n = new Set(w ? got.groups.flatMap(({ found }) => once([...found.keys()].filter(s => !found.get(s).whole), s => found.get(s).hits).map(String)) : once(ORDER, all).map(String)).size;
    const whole = w ? ORDER.filter(s => got.groups.some(g => g.found.get(s)?.whole)) : [], part = got?.groups.length > 1 && !got.either ? ' with some of these words' : '';
    this.found.textContent = w ? [n || !whole.length ? `${num(n)} ${n === 1 ? 'picture' : 'pictures'}${part}` : '', list(whole.map(s => `${seriesName(s)} (${span(s)})`))].filter(Boolean).join(', then ') : `${num(n)} pictures in ${ORDER.length} series`;
  }

  // One line of a series: the line opens it in place, a picture in its strip opens that picture.
  line(slug, own, on, keep, room = this.room) {
    const line = el('section', 'ix-line'), head = el('div', 'ix-head'), h2 = el('h2'), b = el('button', 'ix-open'), body = el('div', 'ix-in'), word = el('span', 'ix-word'), id = `ix-in-${this.lines = (this.lines || 0) + 1}`; line.dataset.series = slug;
    const name = el('span', 'ix-name', seriesName(slug)); name.append(el('span', 'ix-count', '\u00a0' + num(own.length)), el('span', 'sr', own.length === 1 ? ' picture' : ' pictures'));
    b.type = 'button'; b.setAttribute('aria-controls', id); body.id = id; b.append(name, ' ', el('span', 'ix-when', own.length < seriesCount(slug) ? '' : span(slug)), ' ', word); h2.append(b);
    head.append(h2, strip(of(slug, own), phone() ? room : Math.floor(room * .47), phone() ? 52 : 48, `Pictures from ${seriesName(slug)}`)); line.append(head, body);
    const set = on => { b.setAttribute('aria-expanded', on); word.textContent = on ? 'Close' : 'Open'; line.classList.toggle('on', on); body.hidden = !on; if (on && !body.firstChild) { const top = el('p', 'ix-top'); top.append(way(slug)); body.append(top, form(slug, own, room)); } };
    b.addEventListener('click', () => { const on = body.hidden; if (keep) on ? this.open.add(slug) : this.open.delete(slug); set(on); }); set(on); return line;
  }
  part(slug, own) {
    const part = el('section', 'ix-part'), h = el('h2', '', seriesName(slug)); h.tabIndex = -1; h.append(' ', el('span', '', num(own.length) + (own.length < seriesCount(slug) ? '' : `, ${span(slug)}`))); const top = el('div', 'ix-part-head'); top.append(h, way(slug)); part.append(top, form(slug, own, this.room)); return part;
  }
  results({ groups, either, without, changed }) {
    const top = el('div', 'ix-asked'), h = el('h2', '', this.word.value.trim()), b = el('button', '', 'Back to the whole index'), quote = w => `\u201c${w}\u201d`; h.tabIndex = -1; b.type = 'button'; b.addEventListener('click', () => this.ask('')); top.append(h, b);
    // What Find changed, what it found nothing for, and whether the words fit together: said, so that nobody has to guess.
    const notes = [...changed.map(([a, b]) => `Showing ${quote(b)} for ${quote(a)}.`), without.length && groups.length ? `Nothing for ${list(without.map(quote))}.` : '', groups.length > 1 && !either ? 'No picture fits all of these words together, so here they are in groups.' : '', groups.length ? '' : 'No picture matches. Try a title, a place, a year, or something you might see in a picture.'].filter(Boolean);
    const out = groups.flatMap(({ words, found }) => { const slugs = [...found.keys()], whole = s => found.get(s).whole, hits = s => found.get(s).hits, own = slugs.filter(s => !whole(s)), rest = slugs.filter(whole);
      return [...(groups.length > 1 ? [el('h2', 'ix-words', words.join(', '))] : []), ...own.map(s => this.part(s, hits(s))),
        ...(rest.length ? [el('p', 'ix-notes', `${own.length ? 'Also ' : ''}${rest.length > 1 ? 'these whole series' : 'this whole series'}, by what the series page says or by its years:`.replace(/^t/, 'T')), ...rest.map(s => this.line(s, hits(s), false))] : [])]; });
    return [top, ...(notes.length ? [el('p', groups.length ? 'ix-notes' : 'none', notes.join(' '))] : []), ...out];
  }
  whole() {
    const every = once(ORDER, all), parts = [['Days', this.days(every)], ['Years', this.ages(every)], ['Places', this.places(every)], ['Titles', this.titles(every)], ['Numbers', NUMBERED.map(s => this.line(s, all(s), this.open.has(s), true, this.side))]];
    const jump = el('nav', 'ix-jump'); jump.setAttribute('aria-label', 'Parts of the Index');
    const out = parts.map(([name, inside]) => { const s = el('section', 'ix-part ix-book'), side = el('div', 'ix-side'), h = el('h2', '', name), d = el('div'); h.tabIndex = -1; d.append(...inside); side.append(h, ...d.querySelectorAll('.ix-letter')); s.append(side, d); const b = el('button', '', name); b.type = 'button'; b.addEventListener('click', () => { s.scrollIntoView({ block: 'start' }); h.focus({ preventScroll: true }); }); jump.append(b); return s; });
    return [jump, ...out];
  }
  get side() { return this.room - (phone() ? 0 : innerWidth <= 1080 ? 128 : 170); }
  // One day of the year, in every year that has it. Opens on today, or the last day before it that has a picture.
  days(every) {
    const by = new Map(); for (const p of every) { const d = dated(...p); if (d.length > 4) { const k = d.slice(5); if (!by.has(k)) by.set(k, []); by.get(k).push(p); } } for (const l of by.values()) l.sort((a, b) => dated(...a).localeCompare(dated(...b)));
    const two = n => String(n).padStart(2, '0'), now = new Date(); if (!this.day) { const d = new Date(now); for (let n = 0; n < 366; n++, d.setDate(d.getDate() - 1)) { this.day = `${two(d.getMonth() + 1)}-${two(d.getDate())}`; if (by.has(this.day)) break; } }
    const form = el('p', 'ix-day'), month = el('select'), date = el('select'), box = el('div', 'ix-dayrow'); month.setAttribute('aria-label', 'Month'); date.setAttribute('aria-label', 'Day');
    for (let m = 1; m <= 12; m++) month.append(new Option(monthName(m), two(m)));
    const fill = () => { const n = new Date(2024, +month.value, 0).getDate(), was = Math.min(+date.value || 1, n); date.replaceChildren(...Array.from({ length: n }, (_, i) => new Option(i + 1, two(i + 1)))); date.value = two(was); };
    const show = () => { const l = by.get(this.day) || [], h = phone() ? 78 : 116; box.replaceChildren(l.length ? block('ix-titled', ...l.map(([s, i]) => { const c = el('span', 'ix-n', dated(s, i).slice(0, 4)); return link(s, i, Math.floor(h * shape(s, i)), c); })) : el('p', 'soft', 'No picture on that day.')); };
    month.value = this.day.slice(0, 2); fill(); date.value = this.day.slice(3); const pick = () => { this.day = `${month.value}-${date.value}`; show(); }; month.addEventListener('change', () => { fill(); pick(); }); date.addEventListener('change', pick);
    form.append(el('span', '', 'The same day in every year'), ' ', month, ' ', date); show(); return [form, box];
  }
  // Every year with a picture, each under one of its pictures: a single picture where there is one, before the daily ones.
  ages(every) {
    const by = new Map(); for (const p of every) { const y = dated(...p).slice(0, 4); if (!y) continue; if (!by.has(y)) by.set(y, []); by.get(y).push(p); }
    const h = phone() ? 62 : 76, top = phone() ? 78 : 100, grid = block('ix-ages', ...[...by].sort(([a], [b]) => a - b).map(([y, l]) => {
      const p = l.find(([s]) => !isDaily(s)) || l[l.length >> 1], b = el('button'); b.type = 'button'; b.append(pic(...p, Math.floor(Math.min(top, h * shape(...p)))), el('span', 'ix-t', y), ' ', el('span', 'soft', num(l.length)), el('span', 'sr', l.length === 1 ? ' picture' : ' pictures')); b.addEventListener('click', () => this.ask(y)); return b;
    }));
    return [grid, el('p', 'ix-note soft', `${list([FACES, TREES].map(s => `${seriesName(s)} (${span(s)})`))} have no year for each picture. They stand under Numbers.`)];
  }
  // An entry: a word that shows all its pictures, and beside it as many of them as fit.
  entry(name, own, ask = name) { const d = el('div', 'ix-entry'), b = el('button', '', name); b.type = 'button'; b.append(el('span', 'ix-count', '\u00a0' + num(own.length)), el('span', 'sr', own.length === 1 ? ' picture' : ' pictures')); b.addEventListener('click', () => this.ask(ask)); const h3 = el('h3'); h3.append(b); d.append(h3, strip(own, phone() ? this.room : this.side - (innerWidth <= 1080 ? 220 : 300), phone() ? 52 : 48, `Pictures from ${name}`)); return d; }
  places(every) {
    const by = new Map(); for (const p of every) { const t = itemOf(...p)?.place || PLACES[p[0]]; if (!t) continue; if (!by.has(t)) by.set(t, []); by.get(t).push(p); }
    return [...by].sort(([a], [b]) => a.localeCompare(b, 'en')).map(([t, l]) => this.entry(t, l));
  }
  // Every title, A to Z, a new row for each letter. Titles that are dates stand under Days and Years. Pictures that share a title share
  // an entry. One large letter stands by the name of the part and says where you are, like the letter at the top of a dictionary's page.
  titles(every) {
    const by = new Map(), letters = new Map(), h = phone() ? 40 : 46, first = t => /[a-z0-9]/i.exec(t.normalize('NFD'))[0].toUpperCase().replace(/\d/, '0');
    for (const p of every) { const it = itemOf(...p); if (!it || p[0] === TREES || /^\d\d\//.test(it.title)) continue; const t = it.title || UNTITLED; if (!by.has(t)) by.set(t, []); by.get(t).push(p); }
    for (const [t, l] of [...by].sort(([a], [b]) => first(a).localeCompare(first(b)) || a.localeCompare(b, 'en', { numeric: true }))) { const k = first(t); if (!letters.has(k)) letters.set(k, []); letters.get(k).push([t, l]); }
    const big = el('span', 'ix-letter', [...letters.keys()][0]); big.setAttribute('aria-hidden', 'true');
    const rows = [...letters].map(([k, own]) => { const row = block('ix-az', ...own.map(([t, l]) => {
      const years = [...new Set(l.map(p => dated(...p).slice(0, 4)))].sort().join(', '), words = el('span', 'ix-c'); words.append(el('span', 'ix-t', t), ' ', el('span', 'ix-y', years)); const d = el('div', 'ix-title');
      if (l.length === 1) { const a = link(...l[0], Math.floor(Math.min(phone() ? 52 : 68, h * shape(...l[0]))), words); a.removeAttribute('aria-label'); d.append(a); } else d.append(words, strip(l, 1e5, h, t === UNTITLED ? 'Pictures without a title' : `Pictures called ${t}`)); return d;
    })); row.dataset.letter = k; return row; });
    this.letter = { big, rows };
    return [big, ...rows];
  }
}
