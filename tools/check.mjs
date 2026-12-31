// Checks the site without a browser. Needs Node 18 or newer, nothing to install.
//   node tools/check.mjs                              the site in this repository
//   node tools/check.mjs path/to/another/site         a copy of the site somewhere else
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync, mkdtempSync, cpSync, rmSync, realpathSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname, resolve, relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TOP = resolve(dirname(fileURLToPath(import.meta.url)), '..'), SITE = resolve(process.argv[2] || join(TOP, 'site'));
if (!existsSync(join(SITE, 'index.html'))) { console.error(`There is no index.html in ${SITE}.`); process.exit(1); }
console.log(`Checking ${SITE}`);
const problems = [], bad = m => problems.push(m);
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.name === '.git' || e.name === 'node_modules' ? [] : e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]);
const files = [...new Set([...walk(TOP), ...walk(SITE)])], text = files.filter(f => !/\.(webp|jpe?g|png|gif|avif|ico)$/i.test(f) && !readFileSync(f).subarray(0, 8000).includes(0)), scripts = text.filter(f => f.startsWith(SITE + sep) && f.endsWith('.js')), name = f => relative(process.cwd(), f);
const need = (path, by) => existsSync(path) || bad(`missing file ${name(path)}, used by ${by}`);

// The site's scripts run here from a copy, beside a file that tells Node they are modules. Without it, versions before 22 refuse them.
const COPY = mkdtempSync(join(tmpdir(), 'site-check-')); process.on('exit', () => rmSync(COPY, { recursive: true, force: true }));
writeFileSync(join(COPY, 'package.json'), '{"type":"module"}'); for (const f of scripts) cpSync(f, join(COPY, relative(SITE, f)));
const load = f => import(pathToFileURL(join(COPY, 'js', f)));

// 1. Scripts can be read, and what they import exists.
for (const f of scripts) {
  const src = readFileSync(f, 'utf8');
  try { execFileSync(process.execPath, ['--check', join(COPY, relative(SITE, f))], { stdio: 'pipe' }); } catch (e) { bad(`${name(f)} has a mistake in the code: ${String(e.stderr).split('\n').find(l => /Error/.test(l))}`); }
  for (const m of src.matchAll(/from ['"](\.[^'"]+)['"]/g)) need(resolve(dirname(f), m[1]), name(f));
}
// 2. Files named in the page and the styles exist.
const page = readFileSync(join(SITE, 'index.html'), 'utf8');
for (const m of page.matchAll(/ (?:src|href|srcset)="([^"#]+)"/g)) for (const u of m[1].split(/,\s*/).map(s => s.split(' ')[0])) if (u && !/^[a-z]+:/i.test(u)) need(resolve(SITE, u), 'index.html');
for (const f of text.filter(f => f.startsWith(SITE) && f.endsWith('.css'))) for (const m of readFileSync(f, 'utf8').matchAll(/url\(["']?([^"')]+)/g)) if (!/^(data:|[a-z]+:|#)/i.test(m[1])) need(resolve(dirname(f), m[1]), name(f));

// 3. Every size of every picture exists, and lies inside its file. Uses the site's own code, with stand-ins for the parts only a browser has.
function sizeOf(path) {      // width and height, from the first bytes of a WebP or JPEG file
  const b = readFileSync(path);
  if (b.toString('latin1', 8, 12) === 'WEBP') switch (b.toString('latin1', 12, 16)) {
    case 'VP8 ': return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    case 'VP8L': { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, (n >> 14 & 0x3fff) + 1]; }
    case 'VP8X': return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  }
  if (b[0] === 0xff && b[1] === 0xd8) for (let i = 2; i < b.length - 9; i += 2 + b.readUInt16BE(i + 2)) if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(b[i + 1])) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
  return null;
}
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} }); globalThis.window ??= globalThis;
let total = 0;
if (!problems.length) try {
  const { ORDER, nameOf, itemsOf, SHARED } = await load('layout.js'), { sourcesFor } = await load('tiles.js'), sizes = new Map(), told = new Set();
  const size = u => { if (!sizes.has(u)) { const p = join(SITE, u); let s = null; if (need(p, 'a picture') === true) { s = sizeOf(p); if (!s) bad(`${name(p)} is not a WebP or JPEG picture`); } sizes.set(u, s); } return sizes.get(u); };
  if (ORDER[0] !== 'ten-years') bad('10 Years must stay first in ORDER (js/layout.js)');
  if (new Set(ORDER).size !== ORDER.length) bad('a series stands twice in ORDER (js/layout.js)');
  for (const slug of ORDER) {
    const { name: title, count } = nameOf(slug); total += count; console.log(String(count).padStart(6), title);
    for (let i = 0; i < count; i++) for (const s of sourcesFor(slug, i)) {
      const z = size(s.url); if (z && !told.has(s.url) && (s.sx + s.sw > z[0] + .5 || s.sy + s.sh > z[1] + .5)) { told.add(s.url); bad(`${s.url} is ${z.join(' by ')}, too small to hold picture ${i + 1} of ${title}. Was that file made again?`); }
    }
    for (const it of itemsOf(slug) || []) { const z = size(it.src); if (z && (z[0] !== it.w || z[1] !== it.h)) bad(`${it.src} is ${z.join(' by ')}, but the scripts say ${it.w} by ${it.h}`); }
  }
  total -= Object.keys(SHARED.pairs).length; console.log(String(total).padStart(6), 'pictures in all, counting those shared by two series once');
  for (const u of sizes.keys()) if (/still-lifes-(06|07|13|14)\./.test(u)) bad(`${u} is one half of a set of two. Dorsal Simultanagnosia and Huggie always show both parts together`);
  // The scripts fit together. main.js can't run here, but a name that one script asks for and another doesn't have shows up first.
  await load('main.js').catch(e => { if (e instanceof SyntaxError || e.code === 'ERR_MODULE_NOT_FOUND') bad(`the scripts don't fit together: ${e.message}`); });
} catch (e) { bad(`the site's own code failed: ${e.stack.split('\n').slice(0, 3).join(' ')}`); }

// 4. The list in index.html (for the Index, and for browsers without scripts) says the same as js/data.js.
if (!problems.length) {
  const { singles, daily } = await load('data.js'), { ORDER, SHARED, itemsOf, nameOf } = await load('layout.js'), ten = daily['ten-years'].dates.length;
  const plain = s => s.replace(/<[^>]+>/g, '').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').trim(), listed = new Map();
  for (const m of page.matchAll(/<tr data-in="([^"]+)" data-year="([^"]*)">(.*?)<\/tr>/gs)) for (const at of m[1].split(' ')) listed.set(at, { year: m[2], title: plain(/<td class="t">(.*?)<\/td>/s.exec(m[3])[1]), place: plain(/<td class="p">(.*?)<\/td>/s.exec(m[3])[1]), shown: plain(/<td class="y">(.*?)<\/td>/s.exec(m[3])[1]), src: /href="([^"]+)"/.exec(m[3])[1] });
  for (const s of singles) for (const it of s.items) {
    const at = `${s.slug}:${it.n}`, row = listed.get(at), what = `${s.name} ${it.n}`; listed.delete(at);
    if (!row) { bad(`${what} is in js/data.js but not in the list in index.html`); continue; }
    for (const k of ['title', 'year', 'place', 'src']) if (row[k] !== (it[k] || '')) bad(`${what}: ${k} is "${it[k] || ''}" in js/data.js and "${row[k]}" in index.html`);
    if (row.shown !== row.year) bad(`${what}: the list in index.html shows the year "${row.shown}", but its row says data-year="${row.year}"`);
    if (it.year && ![it.title, ...it.lines].some(l => l.includes(it.year))) bad(`${what}: the year is ${it.year} in js/data.js, but its caption there says ${JSON.stringify(it.lines)}`);
  }
  for (const at of listed.keys()) bad(`${at} is in the list in index.html but not in js/data.js`);
  for (const [a, b] of Object.entries(SHARED.pairs)) { const x = itemsOf(SHARED.in)[a - 1], y = itemsOf(SHARED.at)[b - 1]; for (const k of ['title', 'lines', 'year', 'place', 'alt', 'src']) if (JSON.stringify(x[k]) !== JSON.stringify(y[k])) bad(`${x.title}: ${k} is not the same in its two places in js/data.js`); }
  for (const m of page.matchAll(/([\d,]+) pictures/g)) { const n = +m[1].replace(/,/g, ''); if (n > 500 && n !== total && n !== ten) bad(`index.html says "${m[0]}"; the site has ${total}`); }
  // The words for Google at the top of index.html say the same as the series pages.
  const { span } = await load('layout.js'), { words } = await load('words.js'), given = /window\.gdSeries = (\{.*?\n\});/s.exec(page)?.[1];
  let google = {}; try { google = JSON.parse(given); } catch { bad('gdSeries in index.html can\'t be read. It has to stay in the form it has: double quotes, and no comma after the last line'); }
  if (Object.keys(google).join() !== ORDER.join()) bad('gdSeries in index.html does not list the series of ORDER (js/layout.js), in that order');
  for (const [slug, g] of Object.entries(google).filter(([s]) => ORDER.includes(s))) {
    const { name: title } = nameOf(slug), all = words[slug + '-statement'], line = words[slug === 'ten-years' ? 'ten-years-law-of-averages' : slug + '-line'], text = [...(line ? [line] : []), ...(all ? all.split('\n\n') : [])], own = readFileSync(join(SITE, 'js/pages.js'), 'utf8');
    if (g.name !== title) bad(`gdSeries in index.html calls ${title} "${g.name}"`);
    if (!g.title || !g.about) bad(`gdSeries in index.html has no title or no description for ${title}`);
    if (g.text.join('\n\n') !== text.join('\n\n') && (text.length || g.text.join() !== 'Statement coming soon.')) bad(`the text of ${title} in gdSeries (index.html) is not the one in js/words.js`);
    for (const f of g.facts) if (/\d{4}/.test(f) ? !f.endsWith(span(slug)) : !own.includes(`'${f}'`)) bad(`gdSeries in index.html says "${f}" for ${title}; its page does not`);
  }
  if (new Set(Object.values(google).flatMap(g => [g.title, g.about])).size !== 2 * Object.keys(google).length) bad('two series in gdSeries (index.html) share a title or a description');
  // The liveBooks footer block looks for these pieces by their exact text: see docs/HOW-IT-RUNS.md.
  for (const piece of ['<meta name="robots"', '<p>Brooklyn, New York</p>', '<link rel="canonical" href="https://www.gregorydiamondphotography.com/"']) if (!page.includes(piece)) bad(`index.html no longer has ${piece} , which the liveBooks footer block looks for`);
  for (const m of page.matchAll(/\s(?:src|href|srcset)\s*=(?!")\s*\S{0,30}/g)) bad(`index.html: ${m[0].trim()} is not in double quotes, so the liveBooks footer block does not find it`);
  if (page.split(/<section\b/).length !== page.split('</section>').length) bad('index.html: not every <section> has its </section>');
  const long = [...page.matchAll(/<section class="long"[^>]*data-series="([^"]+)"/g)].map(m => m[1]), as = ORDER.filter(s => long.includes(s));
  if (long.join() !== as.join()) bad(`index.html lists ${long.join(', ')} at the foot of the Index; in ORDER (js/layout.js) they come as ${as.join(', ')}`);
  // Rows set by hand must have a place for every picture of their series.
  const written = /const ROWS = \{(.*?)\n\};/s.exec(readFileSync(join(SITE, 'js/pages.js'), 'utf8'))?.[1] || '', rows = [...written.matchAll(/(?:'([\w-]+)'|\[TREES\]): (?:\[([\d, ]+)\]|Array\((\d+)\)\.fill\((\d+)\)),/g)];
  if (!rows.length || rows.length !== written.trim().split('\n').length) bad('ROWS in js/pages.js looks different now, so this check cannot read all of it. Bring tools/check.mjs in step');
  for (const m of rows) { const { name: title, count } = nameOf(m[1] || 'good-trees'), places = m[2] ? m[2].split(',').reduce((n, v) => n + +v, 0) : m[3] * m[4]; if (places !== count) bad(`ROWS in js/pages.js has ${places} places for ${title}, which has ${count} pictures`); }
}
// 5. Nothing private: email addresses, phone links, phone numbers, keys.
for (const f of text) {
  const src = readFileSync(f, 'utf8');
  for (const [what, re] of [['an email address', /[\w.+-]+@[a-z0-9-]+\.[a-z]{2,}/i], ['a phone link', /tel:\+?\d/], ['a key', /ghp_\w{20}|github_pat_\w{20}|sk-[\w-]{20}|AKIA[A-Z0-9]{16}|BEGIN [A-Z ]*PRIVATE KEY/],
    ['a phone number', /(?<![\w.#-]|\d )(?:\+?1[ .-]?)?(?:\([2-9]\d\d\) ?|[2-9]\d\d[ .-])\d{3}[ .-]?\d{4}(?! ?\d)|(?<![\w.#-])(?!214748|429496)(?:\+?1)?[2-9]\d\d[2-9]\d{6}(?![\w.])/]])
    if (re.test(src)) bad(`${name(f)} seems to hold ${what}`);
}
// 6. Links between the guides work.
for (const f of text.filter(f => f.startsWith(TOP) && f.endsWith('.md'))) for (const m of readFileSync(f, 'utf8').matchAll(/\]\(([^)#]+)[^)]*\)/g)) if (!/^[a-z]+:/i.test(m[1])) need(resolve(dirname(f), m[1]), name(f));
// 7. Size. GitHub Pages stops at 1 GB.
const gb = walk(SITE).reduce((n, f) => n + statSync(f).size, 0) / 1e9; console.log(`site/ is ${gb.toFixed(2)} GB`);
if (gb > .85) bad('site/ is close to the 1 GB limit of GitHub Pages');

// 8. Commits that are not on main yet carry a no-reply address. Once they are pushed, the address in them is public for good.
let note = '';
try {
  const git = (...a) => execFileSync('git', ['-C', TOP, ...a], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(), fine = a => /no-?reply/i.test(a);
  if (git('rev-parse', '--show-toplevel') === realpathSync(TOP).split(sep).join('/')) {
    for (const line of git('log', '--format=%h %ae %ce', 'origin/main..HEAD').split('\n').filter(Boolean)) { const [commit, by, put] = line.split(' '); if (!fine(by) || !fine(put)) bad(`commit ${commit} carries an address that is not a no-reply one, and pushing it makes that address public for good. Set your tool's own with "git config user.email", then make the commit again: git commit --amend --reset-author`); }
    let me = ''; try { me = git('config', 'user.email'); } catch {}
    if (!fine(me)) note = '\nBefore you commit here: git would sign with an address that is not a no-reply one. Set your tool\'s own first, in this folder: git config user.email';
  }
} catch {}      // no git, or a copy without its history: nothing to look at

if (problems.length) { console.error(`\n${problems.length} problem(s):\n- ` + problems.slice(0, 40).join('\n- ')); process.exit(1); }
console.log(`${note}\nAll checks passed. This does not replace looking at the site in a browser.`); process.exit(0);
