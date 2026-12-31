// Removed Vantage Point hangs in the open air. Behind the pictures the white of the page opens like cloud, and the sky that shows is
// the sky of the pictures beside it. "No horizon lines. Inspired by dreams.": the air has no bands, no top and no bottom.
//
// Seven pictures stand on white and melt into the white page. Round them the cloud is closed: the page there is plain white, always.
// Two things see to it: the drawing itself ("amount" below is nothing there), and white blocks in the page that scroll with the pictures,
// for a phone that scrolls faster than it draws.
//
// The gallery opened on the wall hangs in the same air. There it is the pictures themselves that give the sky: each one the air round it, and white round
// the seven. The wall says how much of it there is (wall.js), so it comes and goes with every move, and it can be stopped and turned round with it.
// Between the wall and the page the cloud stays the same cloud. Only where it opens, and its colours, pass from the one to the other.
// If the rows of this series change (ROWS in pages.js), AIR below has to change with them.
//
// Under the pictures stand words by David Lynch: "... in a continuing story there could be theoretically no end." So here the sky does not
// stop at the last picture. It begins again with the first and goes through all the skies of the page, one after another, for as long as
// someone stays. The same round runs through the words, each in the deep colour of one of those skies: it leaves the last word and comes in
// again at the first. Only colour changes, never the place or the strength of a letter, so it is the same in every font.
//
// Without WebGL nothing happens, and the page is white as before. With Reduce Motion one still sky is drawn for the whole page, once.

export const OPEN_SKY = 'removed-vantage-point';
// The sky for each row: [lightness, colour, hue] in OKLCH, deep and light. Hue and colour were measured in the pictures of that row,
// then lifted to one daylight, so that dark words can be read on all of them.
const AIR = [
  [[.84, .062, 259], [.94, .02, 259]],        // 1, 2: Palm Springs
  [[.915, .016, 262], [.96, .007, 262]],        // 3, 4: Whitehall
  null,                                       // 5, 6, 7: on white, so no sky
  [[.935, .004, 262], [.97, .002, 262]],       // 8: black and white
  [[.84, .062, 255], [.94, .02, 255]],        // 9, 10: Santa Barbara
  null,                                       // 11 to 14: on white, so no sky
  [[.865, .042, 246], [.945, .014, 238]],        // 15: Salton Sea
  [[.855, .052, 254], [.945, .012, 254]],        // 16, 17: Philadelphia, Rochester
  [[.84, .062, 245], [.94, .02, 240]],        // 18, 19, 20: Rochester
  [[.94, .004, 250], [.97, .002, 250]],       // 21: black and white
  [[.93, .006, 250], [.97, .002, 250]],       // 22, 23: dark water
  [[.84, .064, 256], [.94, .02, 260]],        // 24: Rochester
];
// The same for each picture, on the wall: the seven on white, and the sky of every other one. ROWS: how many pictures stand in each row above.
const ROWS = [2, 2, 3, 1, 2, 4, 1, 2, 3, 1, 2, 1], EACH = ROWS.flatMap((n, r) => Array(n).fill(AIR[r])), ON_WHITE = EACH.flatMap((a, i) => a ? [] : [i]), IN_AIR = EACH.flatMap((a, i) => a ? [i] : []), M = IN_AIR.length;
const REACH = 1.7;                            // how far a picture on white keeps the sky away on the wall, in its own widths
const SKIES = AIR.filter(Boolean), N = SKIES.length, ROUND = 7000;      // how long each sky takes in the round under the pictures

const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)'), touch = matchMedia('(pointer: coarse)');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = t => t * t * (3 - 2 * t);
function rgb([l, c, h]) {                     // OKLCH to sRGB, 0 to 1
  const a = c * Math.cos(h * Math.PI / 180), b = c * Math.sin(h * Math.PI / 180);
  const L = (l + .3963377774 * a + .2158037573 * b) ** 3, M = (l - .1055613458 * a - .0638541728 * b) ** 3, S = (l - .0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * L - 3.3077115913 * M + .2309699292 * S, -1.2684380046 * L + 2.6097574011 * M - .3413193965 * S, -.0041960863 * L - .7034186147 * M + 1.707614701 * S].map(v => clamp(v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055, 0, 1));
}

const VS = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;

// psrdnoise() is by Stefan Gustavson and Ian McEwan, https://github.com/stegu/psrdnoise, file psrdnoise2.glsl, version 2021-12-02.
// Changed here: only the part for a pattern that never repeats is kept, so the argument "period" is gone.
//
// Copyright (c) 2021 Stefan Gustavson and Ian McEwan.
//
// Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the
// "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish,
// distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to
// the following conditions:
//
// The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
// MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY
// CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE
// SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
const NOISE = `
float psrdnoise(vec2 x, float alpha, out vec2 gradient) {
  vec2 uv = vec2(x.x + x.y * .5, x.y), i0 = floor(uv), f0 = fract(uv);
  float cmp = step(f0.y, f0.x); vec2 o1 = vec2(cmp, 1. - cmp), i1 = i0 + o1, i2 = i0 + vec2(1.);
  vec2 v0 = vec2(i0.x - i0.y * .5, i0.y), v1 = vec2(v0.x + o1.x - o1.y * .5, v0.y + o1.y), v2 = vec2(v0.x + .5, v0.y + 1.);
  vec2 x0 = x - v0, x1 = x - v1, x2 = x - v2;
  vec3 iu = vec3(i0.x, i1.x, i2.x), iv = vec3(i0.y, i1.y, i2.y);
  vec3 hash = mod(iu, 289.); hash = mod((hash * 51. + 2.) * hash + iv, 289.); hash = mod((hash * 34. + 10.) * hash, 289.);
  vec3 psi = hash * .07482 + alpha, gx = cos(psi), gy = sin(psi);
  vec2 g0 = vec2(gx.x, gy.x), g1 = vec2(gx.y, gy.y), g2 = vec2(gx.z, gy.z);
  vec3 w = max(.8 - vec3(dot(x0, x0), dot(x1, x1), dot(x2, x2)), 0.), w2 = w * w, w4 = w2 * w2;
  vec3 gdotx = vec3(dot(g0, x0), dot(g1, x1), dot(g2, x2)); float n = dot(w4, gdotx);
  vec3 w3 = w2 * w, dw = -8. * w3 * gdotx;
  gradient = 10.9 * (w4.x * g0 + dw.x * x0 + w4.y * g1 + dw.y * x1 + w4.z * g2 + dw.z * x2);
  return 10.9 * n;
}`;

const FS = `#version 300 es
precision highp float;
uniform vec2 V;                               // the size of what is drawn, in px of the page
uniform float k, t, y0, still, size, reach, bar, level;
uniform vec2 white[4];                        // from where to where the page has to be white
uniform float round, words;                   // the round under the pictures: how far it is, and where it starts on the page
uniform float at[${N}]; uniform vec3 deep[${N}], pale[${N}];      // the rows with a sky: where their middle is, and their two colours
uniform float wall, near, drift, clock; uniform vec4 box[${ON_WHITE.length}]; uniform vec2 spot[${M}]; uniform vec3 high[${M}], low[${M}];      // on the wall, 0 to 1: how far the sky reaches from a picture, the pictures on white, and the others with their two colours
out vec4 o;
${NOISE}
void main() {
  vec2 s = vec2(gl_FragCoord.x, k * V.y - gl_FragCoord.y) / k;      // px on the screen, from the top left
  float y = s.y + y0, d = 1e5, e = 1e5;                             // px down the page
  for (int i = 0; i < 4; i++) if (white[i].y > white[i].x) d = min(d, max(white[i].x - y, y - white[i].y));
  if (wall > 0.) for (int i = 0; i < ${ON_WHITE.length}; i++) e = min(e, length(max(max(box[i].xy - s, s - box[i].zw), 0.)));
  if (level <= 0. || (d <= 0. || wall >= 1.) && (e <= 0. || wall <= 0.)) { o = vec4(1.); return; }

  // Three layers of cloud, the smaller ones carried by the larger. The grid they are made on is turned, so that nothing lies level.
  vec2 p = mat2(.86, .51, -.51, .86) * (s + vec2(0., drift)) / size, g1, g2, g3;
  float a = psrdnoise(p + vec2(t * .010, t * .006), t * .045, g1);
  float b = psrdnoise(p * 1.6 + g1 * .05 + vec2(7.3 - t * .008, t * .011), 2. - t * .06, g2);
  float c = psrdnoise(p * 2.7 + g1 * .04 + g2 * .02 + vec2(t * .012, 3.1), t * .08, g3);
  float cloud = clamp(.5 + .38 * a + .16 * b + .04 * c, 0., 1.), depth = clamp(.5 + .30 * b - .24 * a + .05 * c, 0., 1.);

  // AMOUNT: how much sky there is, 0 to 1. Nothing at the white pictures, and more the further away from them.
  float open = smoothstep(0., .9, 1.75 * clamp(d / reach, 0., 1.) - cloud);
  float top = smoothstep(0., 60. + .36 * V.y * clamp(.5 + .6 * a, 0., 1.), s.y - bar - 24.);      // it comes out of the white of the top bar, or of the title that rests under it: here sooner, there later
  float amount = open * mix(1., .45, smoothstep(.45, .85, cloud)) * mix(top, 1., still) * level;

  amount *= mix(1., smoothstep(0., .35, e / near), min(1., wall * 4.));      // coming from the page, the white goes ahead to where the pictures are about to hang
  float air = smoothstep(0., .9, 1.75 * clamp(e / near, 0., 1.) - cloud) * mix(1., .45, smoothstep(.45, .85, cloud)) * level;      // the same on the wall
  air *= mix(1., smoothstep(0., 90. + 50. * a, s.y), clock);      // Safari on a phone keeps the part behind the clock plain white: the sky comes out of that white

  // The colour of the rows near the middle of the screen. The cloud bends this too, so no line runs across.
  float m = mix(y0 + V.y * .5, y, mix(.3, 1., still)) + (a * .6 + b * .4) * size * .45;
  vec3 hi = deep[0], lo = pale[0];
  for (int i = 1; i < ${N}; i++) { float u = smoothstep(at[i - 1], at[i], m); hi = mix(hi, deep[i], u); lo = mix(lo, pale[i], u); }
  vec3 rh = vec3(0.), rl = vec3(0.); float f = mod(round + (a * .6 + b * .4) * 1.1, float(${N}));
  for (int i = 0; i < ${N}; i++) { float u = abs(f - float(i)); u = max(0., 1. - min(u, float(${N}) - u)); rh += deep[i] * u; rl += pale[i] * u; }
  float on = smoothstep(words - .15 * V.y, words + .35 * V.y, m); hi = mix(hi, rh, on); lo = mix(lo, rl, on);
  float deeper = smoothstep(.12, .78, depth); vec3 sky = mix(vec3(1.), mix(lo, hi, deeper), amount);
  if (wall > 0.) {                            // each picture colours the air round it, and the cloud carries that on a little
    vec3 h = vec3(0.), l = vec3(0.); float sum = 0.; vec2 q = s + vec2(a * .6 + b * .4, b * .6 - a * .4) * near * .3;
    for (int i = 0; i < ${M}; i++) { vec2 v = (q - spot[i]) / near * 1.6; float w = .12 + dot(v, v); w = 1. / (w * w); sum += w; h += high[i] * w; l += low[i] * w; }
    sky = mix(sky, mix(vec3(1.), mix(l, h, deeper) / sum, air), wall); amount = mix(amount, air, wall);
  }
  float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));      // finer than one step of colour: no bands
  o = vec4(amount > 0. ? sky + (n - .5) / 255. : vec3(1.), 1.);
}`;

let hung = null, wall = 0;                    // on the wall: where the pictures are now; and how far the sky has passed from the page to the wall, 0 to 1
let page = null, room = null, canvas = null, gl = null, loc = {}, zones = [], raf = 0, before = 0, last = -1, clock = 0, level = 0, goal = 0, watch = null, W = 0, H = 0;
let story = null, spans = [], from = 1e9, round = N - 1, told = -1, rest = 64, left = 0, shift = 0;      // the words under the pictures; the round goes on from the sky of the last picture

function setup() {
  gl = null; const g = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' }); if (!g) return;
  const p = g.createProgram();
  for (const [type, src] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]]) { const s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s); g.attachShader(p, s); }
  g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) { console.warn('open-sky', g.getProgramInfoLog(p)); return; } g.useProgram(p);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); const l = g.getAttribLocation(p, 'p'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0);
  loc = Object.fromEntries(['V', 'k', 't', 'y0', 'still', 'size', 'reach', 'bar', 'level', 'white', 'at', 'deep', 'pale', 'round', 'words', 'wall', 'near', 'clock', 'drift', 'box', 'spot', 'high', 'low'].map(n => [n, g.getUniformLocation(p, n)]));
  g.uniform3fv(loc.deep, SKIES.flatMap(a => rgb(a[0]))); g.uniform3fv(loc.pale, SKIES.flatMap(a => rgb(a[1])));
  g.uniform3fv(loc.high, IN_AIR.flatMap(i => rgb(EACH[i][0]))); g.uniform3fv(loc.low, IN_AIR.flatMap(i => rgb(EACH[i][1]))); gl = g;
}

// Where everything stands: the white rows with their captions, and the middle of each row that has a sky.
function measure() {
  if (!page || !gl || !goal) return;
  const top0 = room.getBoundingClientRect().top, rows = [...page.querySelectorAll('.row')], at = []; zones = [];
  rows.forEach((r, i) => {
    const b = r.getBoundingClientRect(), top = b.top - top0, end = b.bottom - top0;
    if (AIR[i]) { at.push((top + end) / 2); return; }
    const gap = Math.min(top - (rows[i - 1]?.getBoundingClientRect().bottom - top0), (rows[i + 1]?.getBoundingClientRect().top - top0) - end), m = Math.min(36, gap * .6); zones.push([top - m, end + m, m]);
  });
  room.querySelectorAll('i').forEach(n => n.remove());
  for (const [a, b, m] of zones) { const v = document.createElement('i'); v.style.cssText = `top:${a}px;height:${b - a}px;--m:${m}px`; room.append(v); }
  from = story ? story.getBoundingClientRect().top - top0 : 1e9; gl.uniform1f(loc.words, from);
  under(at); gl.uniform1fv(loc.at, at); gl.uniform2fv(loc.white, [0, 1, 2, 3].flatMap(i => zones[i]?.slice(0, 2) || [0, 0]));
  last = -1; paint();
}
// Safari on iPhone shows the page behind its toolbar too, but 100lvh, as tall as the sky is drawn, ends above that toolbar. So the page itself carries
// the plain colour of the sky for every height, under the drawing: the same sums as in the shader, with the cloud at its middle. Past the end of the page
// Safari shows the colour of the page as a whole.
const css = c => `rgb(${c.map(v => Math.round(255 * v)).join(' ')})`, blend = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t), step = (a, b, v) => smooth(clamp((v - a) / (b - a), 0, 1));
const PLAIN = SKIES.map(a => blend(rgb(a[1]), rgb(a[0]), .61)), ROUNDS = PLAIN[0].map((_, k) => PLAIN.reduce((t, c) => t + c[k], 0) / N);
function under(at) {
  const view = innerHeight, high = room.clientHeight, reach = view * .62, stops = [];
  for (let y = 0; ; y = Math.min(high, y + view / 7)) {
    let d = 1e5, c = PLAIN[0]; for (const [a, b] of zones) d = Math.min(d, Math.max(a - y, y - b)); for (let i = 1; i < N; i++) c = blend(c, PLAIN[i], step(at[i - 1], at[i], y));
    c = blend(c, ROUNDS, step(from - .15 * view, from + .35 * view, y)); stops.push(css(blend([1, 1, 1], c, step(0, .9, 1.75 * clamp(d / reach, 0, 1) - .5) * step(0, 60 + .18 * view, y - 88))) + ` ${Math.round(y)}px`); if (y >= high) break;
  }
  room.style.background = `linear-gradient(${stops})`; ends();
}
function ends() { const low = hung ? css(blend([1, 1, 1], hung.foot, hung.air)) : !!goal && from < 1e9 && scrollY + innerHeight > from ? css(ROUNDS) : ''; if (root.style.backgroundColor !== low.replaceAll(' ', ', ')) root.style.backgroundColor = low; }

function paint() {
  if (!gl || !page && !hung) return; const still = calm.matches; room.classList.toggle('still', still);
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
  const k = Math.min(1, Math.sqrt(3.6e5 / (w * h))), cw = Math.round(w * k), ch = Math.round(h * k), view = innerHeight; if (cw !== W || ch !== H) { canvas.width = W = cw; canvas.height = H = ch; }
  gl.viewport(0, 0, cw, ch); gl.uniform2f(loc.V, w, h); gl.uniform1f(loc.k, ch / h); gl.uniform1f(loc.t, still ? 60 : clock / 1000 + 60);
  const y = goal && !hung ? scrollY : left;    // while it closes, and on the wall, it stays as it was, whatever page comes next
  gl.uniform1f(loc.wall, smooth(wall)); gl.uniform1f(loc.clock, +touch.matches); gl.uniform1f(loc.drift, still ? 0 : (y - shift) * .12);
  gl.uniform1f(loc.y0, still ? 0 : y); gl.uniform1f(loc.still, +still); gl.uniform1f(loc.level, smooth(level)); gl.uniform1f(loc.round, round);
  gl.uniform1f(loc.size, clamp(Math.sqrt(innerWidth * view) * .74, 300, 900)); gl.uniform1f(loc.reach, view * .62); gl.uniform1f(loc.bar, rest);
  gl.drawArrays(gl.TRIANGLES, 0, 3); last = scrollY;
}
// The words, each in the deep colour of the sky it stands for: from the first picture at the first word to the last at the last, and round again.
const INK = SKIES.map((_, i) => {             // each a little like its neighbours, so that the round is one slow wave and no word stands out
  const near = [-2, -1, 0, 1, 2].map(d => [SKIES[(i + d + N) % N][0], [1, 4, 6, 4, 1][d + 2] / 16]), sum = f => near.reduce((t, [a, w]) => t + f(a) * w, 0), x = sum(a => a[1] * Math.cos(a[2] * Math.PI / 180)), y = sum(a => a[1] * Math.sin(a[2] * Math.PI / 180));
  return rgb([.43, Math.hypot(x, y) * 2.1, Math.atan2(y, x) * 180 / Math.PI]);
});
function tint() {
  told = round; spans.forEach((s, i) => { const f = ((i / spans.length * N - round - 1) % N + N) % N, k = Math.floor(f), u = f - k, a = INK[k], b = INK[(k + 1) % N]; s.style.color = `rgb(${a.map((v, j) => Math.round(255 * (v + (b[j] - v) * u))).join(', ')})`; });
}
// How far down the page stays white: to the end of the top bar, and to the end of the title for as long as it rests there over the pictures.
function resting(dt) {
  const small = innerWidth < 760, bar = small ? 52 : 64, head = !hung && page?.querySelector(small ? '.arrival h1' : '.arrival .page-head'), goal = head && scrollY > 6 ? Math.max(bar, head.getBoundingClientRect().bottom - 24) : bar;
  rest = goal < rest ? Math.max(goal, rest - dt * 1.2) : rest + (goal - rest) * (1 - Math.exp(-dt / 120));
}
// About thirty times a second, which is plenty for something this slow, and at once when the page is scrolled.
function turn(t) {
  raf = requestAnimationFrame(turn); if (before && t - before < 30 && (hung || scrollY === last) && level === goal && wall === +!!hung) return;
  const dt = before ? Math.min(100, t - before) : 0; before = t; clock += dt; if (goal) resting(dt);
  if (level !== goal) level = goal ? Math.min(1, level + dt / 1400) : Math.max(0, level - dt / 700);
  if (!level && !goal) return end();
  if (goal && wall !== +!!hung) wall = hung ? Math.min(1, wall + dt / 900) : Math.max(0, wall - dt / 900);
  if (goal && story && scrollY + innerHeight > from) { round = (round + dt / ROUND) % N; if (Math.abs(round - told) > .015) tint(); }
  paint();
}
function start() {
  cancelAnimationFrame(raf); raf = 0; before = 0;
  if (calm.matches) { level = goal; wall = +!!hung; rest = 64; goal ? hung ? paint() : measure() : end(); } else { measure(); raf = requestAnimationFrame(turn); }
}
function end() { cancelAnimationFrame(raf); raf = 0; level = 0; root.classList.remove('open-sky'); page = hung = null; wall = shift = 0; room.style.background = root.style.backgroundColor = ''; canvas.width = canvas.height = W = H = 1; }

// The sky opens behind this page. close() lets the cloud close again, or takes the sky away at once: cut.
// main.js calls open() once the page stands, and close() before the next one does.
function build() {
  room = document.createElement('div'); room.className = 'sky-room'; room.setAttribute('aria-hidden', 'true'); canvas = document.createElement('canvas'); room.append(canvas); document.body.prepend(room);
  try { setup(); } catch { gl = null; }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; root.classList.remove('open-sky'); root.style.backgroundColor = ''; });
  canvas.addEventListener('webglcontextrestored', () => { setup(); if (gl && (page || hung)) { root.classList.add('open-sky'); W = H = 0; start(); } });
  calm.addEventListener('change', () => (page || hung) && start()); addEventListener('scroll', () => { root.classList.toggle('sunk', scrollY > 6); ends(); }, { passive: true });
}
export function open(el) {
  if (!room) build(); if (!gl) return; if (hung) { shift = scrollY - left + shift; hung = null; rest = innerWidth < 760 ? 52 : 64; } page = el; goal = 1; root.classList.add('open-sky'); root.classList.toggle('sunk', scrollY > 6);
  watch?.disconnect(); watch = new ResizeObserver(measure); watch.observe(el); story = el.querySelector('.lynch'); spans = [...el.querySelectorAll('.lynch [aria-hidden] span')]; tint(); start();
}
export function close(cut) {
  if (!page && !hung) return; goal = 0; if (hung) hung = { ...hung, air: 0 }; else loose(); room.style.background = ''; ends();
  if (cut || calm.matches) end();
}
function loose() { left = scrollY; watch?.disconnect(); watch = null; story = null; from = 1e9; room.querySelectorAll('i').forEach(n => n.remove()); }

// On the wall. air: how much of the sky shows there now, 0 to 1; D: where every picture is, from place o on (see wall.js). Says whether there is a sky at all.
// The wall lies over the sky and lets it through. The page gives the sky over to it as it is, and takes it back in the same way.
export function hang(air, D, o) {
  if (!(air > .002)) { if (hung || page) end(); return false; } if (!room) build(); if (!gl) return false;
  const fresh = !hung, at = i => (o + i) * 5; if (fresh && !page) { level = wall = 1; left = 0; } page = null; goal = 1; root.classList.add('open-sky');
  const wide = Math.max(...IN_AIR.map(i => D[at(i) + 2])), foot = Math.max(...IN_AIR.map(i => D[at(i) + 1])), last = IN_AIR.filter(i => D[at(i) + 1] > foot - wide * .4).map(i => PLAIN[SKIES.indexOf(EACH[i])]), m = Math.min(10, wide * .06);
  hung = { air, foot: last[0].map((_, k) => last.reduce((t, c) => t + c[k], 0) / last.length) };
  gl.uniform1f(loc.near, Math.max(60, wide * REACH)); gl.uniform4fv(loc.box, ON_WHITE.flatMap(i => [D[at(i)] - m, D[at(i) + 1] - m, D[at(i)] + D[at(i) + 2] + m, D[at(i) + 1] + D[at(i) + 3] + m])); gl.uniform2fv(loc.spot, IN_AIR.flatMap(i => [D[at(i)] + D[at(i) + 2] / 2, D[at(i) + 1] + D[at(i) + 3] / 2]));
  room.style.background = css(hung.foot); ends(); if (fresh) start(); else paint(); return true;
}
// The page hands the sky to the wall, before it goes itself: how much there is. taken: how much the wall let through when it is left for a page.
export function given() {
  if (!gl || !hung && !(page && goal)) return 0; if (!hung) { loose(); page = null; hung = { air: 1, foot: ROUNDS }; if (calm.matches) wall = 1; } return 1;
}
export function taken(air) { if (hung) level = Math.min(level, air); }
