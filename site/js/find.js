// What Find in the Index looks through, and how it reads what is typed. Any number of words, in any order, with words like "the" or
// "photo of" left aside. Everything here is worked out on the visitor's own computer, from words the site already has.
//
// A word fits a picture by its title, place, series, date, number, caption, or the description for people who can't see it. Or it fits
// by what the page of its series says about the series as a whole ("iPhone"): such a series comes back marked "whole".
// Not where some of its own pictures show the thing: then only those fit.
// 1. Pictures that fit every word. 2. If there are none, the pictures that fit the most words together, in groups, each with its words.
// A word that fits nothing is tried again by its stem ("leaning"), then as a typing mistake ("cactsu"). What was changed or left out is told.
import { daily, singles, portraits } from './data.js';
import { ORDER, seriesName, seriesCount } from './pages.js';
import { years, PLACES } from './layout.js';
import { monthName } from './days.js';
import { STAIRS } from './stairs.js';
import { TREES, treeItems } from './trees.js';

const FACES = portraits.slug, STATES = { ca: 'california', ny: 'new york', pa: 'pennsylvania' };
const LEFT = new Set('a an am the of in on at with and or to from for by as is are was were be been it its this that these those there here my me i im you your his her their he she they we us our who what when where which whose how why can could do does did have has had get got give show find see look looking search want wanted need like something someone somebody anything thing things some any just very really also all every each picture pictures photo photos photograph photographs photographed photography image images pic pics shot shots snapshot taken took made please about into than then not no near los gregory diamond'.split(' '));
// Words people may use, and the words that stand in the titles and descriptions. Each line: what is typed, then what it also looks for.
const ALSO = {}; for (const line of `dog puppy pup doggy pet canine hound: dog kobe
animal creature: animal dog crab snake bird dinosaur
pill medicine medication drug pharmacy prescription tablet capsule meds: pill capsule tablet meds vial dose prescription perscription adderall
candy sweet sugar: candy pez smartie
food snack dessert eat eating: cake doughnut donut egg blueberries candy chocolate twinkie
fruit berry: blueberries berries
blueberry: blueberries blueberreyes
doughnut donut: donut doughnut
flame burning burn blaze: fire
pants trousers denim: jeans
smoking cigarette cigar tobacco: smoke smoker
weed marijuana cannabis: buds
gun ammo ammunition: bullet
bandage bandaid plaster: bandage
dentist denture tooth mouth: teeth dental
person people human man woman men women face portrait: person people portrait face
finger glove: hand glove
plane aeroplane aircraft jet: airplane
lamp streetlight lamppost: light lamp
phone: telephone iphone
wire cable electricity electric: wires power
sea ocean lake river: water sea
rope cord string: rope leash
scarf kerchief: bandana
toy plush stuffed: toy plush
dino: dinosaur
sun: sun sunset sunlit
plant: plant cactus tumbleweed branch palm tree
desert: cactus tumbleweed salton
forest woods: tree trees trunk
sundown dusk twilight evening: sunset
storm: cloud
building architecture: building roof chimney museum
rollercoaster carnival: coaster
mattress: bed
cassette tape: tape cassette
negative analog: film negative analog
blind blindness: blind braille blindness
heart love: heart love loves lover
nyc: nyc manhattan
store shop: store shop counter
stair staircase: steps
angeles: venice playa
gray grey: grey gray
color colour: color colour
center centre: center centre`.split('\n')) { const [a, b] = line.split(': '); for (const w of a.split(' ')) ALSO[w] = b.split(' '); }
const ODD = { leaves: 'leaf', teeth: 'tooth', people: 'person', cacti: 'cactus', feet: 'foot' }, NUMBERS = 'zero one two three four five six seven eight nine ten eleven twelve'.split(' ');
// No colour at all, measured in the picture files: three whole series, and single pictures by number.
const GREY = { [STAIRS]: 1, [FACES]: 1, [TREES]: 1, 'still-lifes': [2, 4], 'for-the-eye': [4, 8], kobe: [1], 'removed-vantage-point': [5, 6, 7, 8, 21, 22, 23] };

const plainText = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['\u2018\u2019]/g, '');
const cut = t => plainText(t).split(/[^a-z0-9]+/).filter(Boolean);
export const asked = q => cut(q).length > 0;
const MONTHS = Array.from({ length: 12 }, (_, i) => monthName(i + 1).toLowerCase()), WEEK = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const monthOf = w => w.length > 2 ? MONTHS.findIndex(m => m.startsWith(w) || w === m.slice(0, 3) + 't') + 1 : 0, M = '(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*', two = n => String(n).padStart(2, '0');
// The full date of a single picture, from a title that is a date or from its own lines; '' where there is none.
export function dateOf(it) {
  let m = /^(\d\d)\/(\d\d)\/(\d{4})$/.exec(it.title); if (m) return `${m[3]}-${m[1]}-${m[2]}`;
  for (const l of it.lines || []) { m = new RegExp(`\\b(${M}) (\\d{1,2}), (\\d{4})`, 'i').exec(l); if (m) return `${m[4]}-${two(monthOf(m[1].toLowerCase()))}-${two(m[3])}`; } return '';
}

// ---------- every picture, with its words ----------
let all = null, vocabulary = null;
function pictures() {
  if (all) return all; all = []; const said = globalThis.window?.gdSeries || {}; vocabulary = new Set(MONTHS);
  for (const slug of ORDER) {
    const day = daily[slug], own = slug === TREES ? treeItems : singles.find(s => s.slug === slug)?.items, name = cut(seriesName(slug)), span = years(slug), g = said[slug] || {}, grey = GREY[slug];
    const series = new Set(cut([g.about, ...(g.facts || []), ...(g.text || [])].join(' ').replace('Statement coming soon.', ''))); name.forEach(w => vocabulary.add(w));
    for (let i = 0, n = seriesCount(slug); i < n; i++) {
      const it = own?.[i], date = day ? day.dates[i] : it ? dateOf(it) : '', title = it && slug !== TREES && !/^\d\d\//.test(it.title) ? cut(it.title || 'Untitled') : [], place = cut(it?.place || PLACES[slug] || '');
      const strong = [...name, ...title, ...title.slice(1).map((w, k) => title[k] + w), ...place, ...place.flatMap(p => cut(STATES[p] || ''))], seen = it ? cut([it.alt, ...(it.lines || [])].join(' ')) : slug === FACES ? ['person', 'camera'] : [];
      if (it || !i) [...strong, ...seen].forEach(w => vocabulary.add(w));
      if (!i) series.forEach(w => { if (w.length > 5) vocabulary.add(w); });
      all.push({ slug, i, day: !!day, strong, seen, series, place, date, y: date ? +date.slice(0, 4) : it?.year ? +it.year : span[0] === span[1] ? span[0] : 0, span, m: +date.slice(5, 7), d: +date.slice(8), w: date ? new Date(date + 'T12:00').getDay() : -1, grey: grey === 1 || !!grey?.includes(i + 1) });
    }
  }
  return all;
}

// ---------- what was typed, as a list of things that a picture has to fit ----------
// Each has the words to show and a test: 2 the picture itself, 1 what is said of its series, 3 the years of its series, when its own is not known, 0 not at all.
const inYears = (a, b) => p => p.y ? (p.y >= a && p.y <= b ? 2 : 0) : p.span[0] <= b && p.span[1] >= a ? 3 : 0;
const on = (m, d) => p => p.m === m && p.d === d ? 2 : 0;
const DAYS = { 'christmas eve': [12, 24], christmas: [12, 25], 'new years eve': [12, 31], 'new years day': [1, 1], 'new years': [1, 1], halloween: [10, 31], 'valentines day': [2, 14], valentines: [2, 14], 'fourth of july': [7, 4], '4th of july': [7, 4], 'independence day': [7, 4], 'st patricks day': [3, 17] };
const SEASONS = { spring: [3, 4, 5], summer: [6, 7, 8], autumn: [9, 10, 11], fall: [9, 10, 11], winter: [12, 1, 2] };
function forms(t) {
  const one = ODD[t] || (/ies$/.test(t) && t.length > 4 ? t.slice(0, -3) + 'y' : /(s|x|ch|sh)es$/.test(t) ? t.slice(0, -2) : /[^s]s$/.test(t) && t.length > 3 ? t.slice(0, -1) : t);
  return [...new Set([t, one, ...(/[^aeiou]y$/.test(one) ? [one.slice(0, -1) + 'ies'] : []), ...(ALSO[t] || ALSO[one] || [])])];
}
// A whole word first, also in the plural. A longer word may also begin or stand inside another one; a short one only if it is no word here by itself ("cac").
const own = (p, f) => p.strong.some(f) || p.seen.some(f);
function byWord(list) {
  const some = new Set(), same = w => list.some(t => w === t || w === t + 's' || w === t + 'es'), part = ts => p => p.strong.some(w => ts.some(t => w.startsWith(t) || t.length > 4 && w.includes(t))) || p.seen.some(w => ts.some(t => t.length > 2 && w.startsWith(t)));
  const whole = p => own(p, same) ? 2 : list.some(t => t.length > 2 && (p.series.has(t) || p.series.has(t + 's'))) ? 1 : 0, long = list.filter(t => t.length > 4), known = pictures().some(p => whole(p)), open = part(known ? long : list);
  const self = p => own(p, same) || open(p); for (const p of pictures()) if (!some.has(p.slug) && self(p)) some.add(p.slug);
  return p => self(p) ? 2 : some.has(p.slug) ? 0 : whole(p);
}
function read(q) {
  let s = ` ${plainText(q).replace(/[\u2013\u2014]/g, '-').replace(/\bnew york city\b/g, 'new york').replace(/\bband[ -]aid/g, 'bandaid')} `; const terms = []; // kind: two years, two days, two months or two weekdays can't both fit one picture, so either of them will do.
  const add = (show, test, word, kind) => { const t = kind && terms.find(t => t.kind === kind); if (terms.some(t => t.show.split(', ').includes(show))) return true; if (t) { const was = t.test; t.show += ', ' + show; t.test = p => Math.max(was(p) % 3, test(p) % 3) || was(p) || test(p); } else terms.push({ show, test, word, kind }); return true; }, take = (re, f) => { s = s.replace(re, (...m) => f(...m) ? ' ' : m[0]); };
  const year = y => +y < 100 ? 2000 + +y : +y, aDay = (m, d) => m > 0 && m < 13 && d > 0 && d < 32 && add(`${monthName(m)} ${d}`, on(m, d), '', 'date'), aYear = y => add(String(year(y)), inYears(year(y), year(y)), '', 'year');
  take(/\b(?:black (?:(?:and|&|n) )?white|b ?[&/] ?w|bw|monochrome|gr[ae]yscale)\b/g, () => add('black and white', p => p.grey ? 2 : 0));
  take(/\b(?:no|without|blank) (?:a )?titles?\b/g, () => add('untitled', p => p.strong.includes('untitled') ? 2 : 0));
  take(/\b(\d{4})-(\d\d?)-(\d\d?)\b/g, (_, y, m, d) => aDay(+m, +d) && aYear(y));
  take(/\b(\d\d?)[/.-](\d\d?)[/.-](\d{4}|\d\d)\b/g, (_, m, d, y) => aDay(+m, +d) && aYear(y));
  take(/\b(\d\d?)\/(\d\d?)\b/g, (_, m, d) => aDay(+m, +d));
  take(/\b(?:(between|from) )?(20\d\d) ?(-|to|through|until|till|and) ?(20\d\d)\b/g, (_, how, a, by, b) => (by !== 'and' || how) && add(`${Math.min(a, b)} to ${Math.max(a, b)}`, inYears(Math.min(a, b), Math.max(a, b)), '', 'year'));
  take(/\b(20\d)0s\b/g, (_, a) => add(`${a}0s`, inYears(a * 10, a * 10 + 9), '', 'year'));
  for (const k in DAYS) take(new RegExp(`\\b${k}\\b`, 'g'), () => add(k, on(...DAYS[k]), '', 'date'));
  take(new RegExp(`\\b(${M})\\.? (?:the )?(\\d\\d?)(?:st|nd|rd|th)?\\b`, 'g'), (_, w, __, d) => aDay(monthOf(w), +d));
  take(new RegExp(`\\b(\\d\\d?)(?:st|nd|rd|th)? (?:of )?(${M})\\b`, 'g'), (_, d, w) => aDay(monthOf(w), +d));
  take(/\b(\d\d?)(?:st|nd|rd|th)\b/g, (t, d) => add(t, p => p.d === +d ? 2 : 0));
  const words = cut(s), kept = [...new Set(words)].filter(w => !LEFT.has(w)), month = kept.some(monthOf), more = kept.length > 1;
  for (const w of kept.length || terms.length ? kept : words) {
    const before = terms.length;
    const m = monthOf(w), day = /^(mon|tues?|weds?|thu(rs?)?|fri|sat)$/.test(w) ? WEEK.findIndex(d => d.startsWith(w.slice(0, 3))) : WEEK.indexOf(w.replace(/s$/, ''));
    if (STATES[w]) add(w.toUpperCase(), p => p.place.includes(w) ? 2 : 0);
    else if (/^20\d\d$/.test(w)) aYear(w);
    else if (/^\d+$/.test(w)) { const say = NUMBERS[+w]; add(w, p => w.length === 3 && String(p.y).startsWith(w) || p.strong.includes(w) || say && own(p, x => x === say) || (p.day || month && p.date ? month && p.d === +w : p.i + 1 === +w && (more || !p.seen.length || p.slug === FACES || p.slug === TREES)) ? 2 : 0); }
    else if (day >= 0) add(w, p => p.w === day ? 2 : 0, '', 'weekday');
    else if (/^weekends?$/.test(w)) add(w, p => p.w === 0 || p.w === 6 ? 2 : 0, '', 'weekday');
    else { const text = byWord(forms(w)), months = m ? [m] : SEASONS[w]; add(w, months ? p => months.includes(p.m) || text(p) === 2 ? 2 : 0 : text, months ? '' : w, months ? 'month' : ''); }
    if (terms.length > before) terms.at(-1).place = words.indexOf(w);
  }
  return terms;
}

// ---------- typing mistakes ----------
// How many slips lie between two words: a letter too many, too few, changed, or two that changed places.
function slips(a, b, most) {
  if (Math.abs(a.length - b.length) > most) return 9; let was = [], row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) { next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], was[j - 2] + 1); } was = row; row = next; }
  return row[b.length];
}
// The same first letter, and in a short word no changed letter: "snow" is a word of its own and not a slip for "show".
function nearest(w) {
  if (w.length < 4) return ''; const most = w.length > 7 ? 2 : 1, mixed = t => [...t].sort().join(''); let best = '', low = most + 1;
  for (const v of [...vocabulary, ...Object.keys(ALSO), ...WEEK]) { if (v[0] !== w[0] || v.length < 4 || w.length < 6 && v.length === w.length && mixed(v) !== mixed(w)) continue; const n = slips(w, v, most); if (n < low) { low = n; best = v; } }
  return best;
}

// ---------- find ----------
// Series in their one order, each with the pictures found, counted from 0. whole: only the series as a whole fits.
function bySeries(fits) {
  const out = new Map(); for (const slug of ORDER) { const of = fits.filter(x => x.p.slug === slug), itself = of.filter(x => !x.whole); if (of.length) out.set(slug, { hits: (itself.length ? itself : of).map(x => x.p.i), whole: !itself.length }); } return out;
}
// { groups: [{ words, found }], either: asked with "or", without: words that fit nothing, changed: [typed, used] }
export function find(q) {
  const sides = q.split(/\s+or\s+|[;|]/i).filter(asked); if (sides.length > 1) { const got = sides.map(find); return { groups: got.flatMap(g => g.groups), either: true, without: got.flatMap(g => g.without), changed: got.flatMap(g => g.changed) }; }
  const pics = pictures(), without = [], changed = [], used = [];
  for (const t of read(q)) {
    let hit = pics.map(t.test); const some = () => hit.some(Boolean);
    if (!some() && t.word) {
      const stem = t.word.replace(/(ing|ed|ly)$/, ''); if (stem !== t.word && stem.length > 3) hit = pics.map(byWord(forms(stem)));
      if (!some()) { const v = nearest(t.word); if (v) { hit = pics.map(read(v)[0].test); if (some()) { changed.push([t.word, v]); t.show = v; } } }
    }
    if (some()) used.push({ show: t.show, hit, place: t.place }); else without.push(t.show);
  }
  const marks = pics.map((p, k) => { const fit = used.map(t => t.hit[k]); return { p, key: fit.map(f => f ? 1 : 0).join(''), n: fit.filter(Boolean).length, whole: fit.includes(3) || !fit.includes(2) }; }).filter(x => x.n);
  const full = marks.filter(x => x.n === used.length), fitting = own => used.filter((_, i) => own[0].key[i] === '1');
  // Words that were typed side by side stand side by side: "yellow bandana, santa barbara".
  const group = own => ({ n: own[0].n, size: own.length, terms: fitting(own), words: fitting(own).reduce((l, t, i, all) => { if (i && t.place === all[i - 1].place + 1) l.push(l.pop() + ' ' + t.show); else l.push(t.show); return l; }, []), found: bySeries(own) });
  if (full.length) return { groups: [group(full)], without, changed };
  // No picture fits all: the ones that fit the most words first, then others as long as they bring in a word that has no picture yet.
  const groups = [], shown = new Set(); for (const g of [...new Set(marks.map(x => x.key))].map(k => group(marks.filter(x => x.key === k))).sort((a, b) => b.n - a.n || a.size - b.size)) {
    if (groups.length && (g.n < groups[0].n || groups.length > 5) && g.terms.every(t => shown.has(t))) continue; groups.push(g); g.terms.forEach(t => shown.add(t));
  }
  return { groups, without, changed };
}
