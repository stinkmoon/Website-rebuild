// One strip of film that is the letters of a title. In the list it is pulled out of the type from the first letter on, and off the left edge.
// Everywhere else it lies along the title's line: it slides in from the left and turns into letters from the first to the last, or the letters turn back into it from the last to the first and it slides out.
// draw(t) gives the picture at a moment in seconds, and nothing depends on the moment before.
const { min, max, PI, sin, cos, sqrt, exp, hypot, atan2, ceil, floor } = Math;
const clamp = t => max(0, min(1, t)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, t) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
// A motor: it takes up speed, runs evenly and slows down.
const motor = t => { const u = clamp(t), c = .135; return (u < c ? .5 * u * u / c : u > 1 - c ? 1 - c - .5 * (1 - u) * (1 - u) / c : u - c * .5) / (1 - c); };
// In seconds. Pulled: the film leaves the list. Lying: it slides in, turns into letters, and the other way round.
const PEEK = .06, START = .235, WOUND = 1.87, BREATH = .03, WHIP = .285, SLIDE = .42, LAND = .53, LAY = 1.76, REST = .12;

// ---------- how the strip is folded into each letter ----------
// Down is measured in hundredths of the type size from the baseline, across in hundredths of the letter's own width: that fits Helvetica Neue and Arial alike. Only the film uses these. The type itself is the visitor's own.
const FOLDS = {
  N: '13 0 L13 -65 L87 -5 L87 -71', o: '11 -26 C11 -56 89 -56 89 -26 C89 4 11 4 11 -26', b: '16 -71 L16 0 M16 -26 C16 -54 90 -56 90 -26 C90 4 16 2 16 -26', d: '84 -26 C84 -56 10 -54 10 -26 C10 4 84 2 84 -26 M84 0 L84 -71', y: '7 -52 L49 -1 M91 -52 L49 -1 C34 16 30 16 12 15',
  S: '86 -53 C82 -73 15 -71 14 -52 C11 -29 89 -42 87 -21 C86 1 13 2 10 -19', h: '15 -71 L15 0 M15 -32 C19 -50 85 -55 85 -34 L85 0', t: '43 -67 L43 -12 C43 -5 53 -4 88 -5 M1 -47 L90 -47', s: '85 -38 C80 -51 16 -51 15 -37 C13 -23 86 -31 85 -16 C85 -1 13 0 10 -15',
  F: '16 0 L16 -66 L96 -66 M16 -36 L85 -36', i: '50 -71 L50 -61 M50 -52 L50 0', l: '50 -71 L50 0', m: '10 0 L10 -52 M10 -31 C10 -48 49 -56 49 -33 L49 0 M49 -31 C49 -48 90 -56 90 -33 L90 0', T: '0 -66 L100 -66 M50 -66 L50 0', W: '6 -71 L26 -5 L50 -64 L73 -5 L94 -71', a: '14 -39 C16 -50 83 -52 83 -37 L83 -6 L95 -5 M83 -32 C75 -25 12 -32 12 -14 C12 1 81 -3 83 -19',
};
// One path through every letter, first to last. Between two strokes the film runs behind the paper. Each point keeps its own length along the film for good.
function trace(text, layout, em, drop = em * .346) {
  const pts = []; let last = null, index = 0; const add = (x, y, visible) => pts.push(last = { x, y, s: 0, visible, index }), foot = drop - em * .004;
  for (index = 0; index < text.length; index++) {
    const fold = FOLDS[text[index]]; if (!fold) continue; const { x, y, w } = layout[index], ops = ('M' + fold).match(/[MLC]|-?\d+/g), X = () => x + w * ops.shift() / 100, Y = () => y + foot + em * ops.shift() / 100;
    while (ops.length) {
      const op = ops.shift(), a = X(), b = Y(), c = op === 'C' ? X() : a, d = op === 'C' ? Y() : b, u = op === 'C' ? X() : a, v = op === 'C' ? Y() : b; if (!last) { add(u, v, true); continue; }
      if (op === 'M') add(last.x, last.y, false); const { x: l, y: k } = last, n = max(3, ceil((hypot(l - a, k - b) + hypot(a - c, b - d) + hypot(c - u, d - v)) / 1.48));
      for (let j = 1; j <= n; j++) { const q = j / n, r = 1 - q; if (op === 'C') add(r * r * r * l + 3 * r * r * q * a + 3 * r * q * q * c + q * q * q * u, r * r * r * k + 3 * r * r * q * b + 3 * r * q * q * d + q * q * q * v, true); else add(l * r + q * u, k * r + q * v, op !== 'M'); }
      if (op === 'M') add(u, v, true);
    }
  }
  for (let pass = 0; pass < 2; pass++) for (let i = 1, a = pts[0]; i < pts.length - 1; i++) { const b = pts[i], c = pts[i + 1]; if (a.visible && b.visible && c.visible) pts[i] = { ...b, x: (a.x + b.x * 2 + c.x) / 4, y: (a.y + b.y * 2 + c.y) / 4 }; a = b; }      // a crease that is not quite sharp catches the light
  for (let i = 1; i < pts.length; i++) pts[i].s = pts[i - 1].s + hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); return pts;
}

// ---------- how the loose film moves ----------
// A short chain chases a travelling loop, 90 steps a second, and is always the same: so it is worked out once, a little at a time, before anyone needs it.
/*
The two constraints below, distance and angle, are from verlet-js by Sub Protocol
(github.com/subprotocol/verlet-js, 3293d409aafe3adfd56811849b9168cb84599c28, lib/constraint.js and lib/vec2.js), written out for this one chain.

Copyright 2013 Sub Protocol and other contributors
http://subprotocol.com/

Permission is hereby granted, free of charge, to any person obtaining
a copy of this software and associated documentation files (the
"Software"), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to
the following conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE
LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION
WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
*/
const N = 36, HZ = 90, STEPS = ceil((WOUND + BREATH + SLIDE + LAND + LAY + REST) * HZ) + 2, poses = [], at = [], was = [], aim = [];
function wanted(u, t) {
  const release = exp(-(((t - 2.12) / .28) ** 2)), b = (u - (.61 + .155 * cos(5.5 * t) - .18 * release)) / .22, loop = exp(-b * b), pulse = (.5 - .5 * cos(8.1 * t)) ** 2;
  return { x: u - .37 * b * loop * (.54 + pulse + release), y: (.108 * sin(2 * PI * u + t * 6) - .34 * loop * (.58 + pulse) + .19 * release * sin(6 * u - 3)) * sin(PI * u) };
}
const angle = (b, a, c) => { const x = a.x - b.x, y = a.y - b.y, u = c.x - b.x, v = c.y - b.y; return atan2(x * v - y * u, x * u + y * v); };
const turn = (p, o, q) => { const x = p.x - o.x, y = p.y - o.y, c = cos(q), s = sin(q); return { x: x * c - y * s + o.x, y: x * s + y * c + o.y }; };
function step() {
  const t = poses.length / HZ; if (!at.length) for (let i = 0; i <= N; i++) { at.push({ x: i / N, y: 0 }); was.push({ x: i / N, y: 0 }); }
  for (let i = 0; i <= N; i++) aim[i] = wanted(i / N, t);
  for (let i = 1; i < N; i++) { const p = at[i], vx = (p.x - was[i].x) * .82, vy = (p.y - was[i].y) * .82; was[i] = p; const x = p.x + vx, y = p.y + vy; at[i] = { x: x + (aim[i].x - x) * .102, y: y + (aim[i].y - y) * .102 }; }
  for (let k = 0; k < 5; k++) {
    for (let i = 2; i <= N; i++) { let q = angle(at[i - 1], at[i - 2], at[i]) - STRAIGHT; if (q <= -PI) q += 2 * PI; else if (q >= PI) q -= 2 * PI; q *= .18 * .26; at[i - 2] = turn(at[i - 2], at[i - 1], q); at[i] = turn(at[i], at[i - 1], -q); at[i - 1] = turn(at[i - 1], at[i - 2], q); at[i - 1] = turn(at[i - 1], at[i], -q); }
    for (let i = 1; i <= N; i++) { const a = at[i - 1], b = at[i], x = a.x - b.x, y = a.y - b.y, m = x * x + y * y; if (m < 1e-8) continue; const d = max(.58 / N, hypot(aim[i].x - aim[i - 1].x, aim[i].y - aim[i - 1].y) * .92 + .08 / N), q = (d * d - m) / m * .91 * .21; at[i - 1] = { x: a.x + x * q, y: a.y + y * q }; at[i] = { x: b.x - x * q, y: b.y - y * q }; }
    at[0] = { ...aim[0] }; at[N] = { ...aim[N] };
  }
  poses.push(at.slice());
}
const STRAIGHT = angle({ x: 1 / N, y: 0 }, { x: 0, y: 0 }, { x: 2 / N, y: 0 });
// The chain at a moment: a function from 0 to 1 along it, smooth through its knots.
function chain(t) {
  const n = max(0, t * HZ), k = floor(n), f = n - k; while (poses.length < k + 2) step(); const P = poses[k].map((p, i) => ({ x: mix(p.x, poses[k + 1][i].x, f), y: mix(p.y, poses[k + 1][i].y, f) }));
  return u => { const v = min(N - .00001, max(0, u * N)), i = floor(v), s = v - i, a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(N, i + 2)], go = (a, b, c, d) => b + s * .5 * (c - a + s * (2 * a - 5 * b + 4 * c - d + s * (3 * (b - c) + d - a))); return { x: go(a.x, b.x, c.x, d.x), y: go(a.y, b.y, c.y, d.y) }; };
}

// ---------- the strip itself ----------
// Two edges, a glossy face and a paler back, sprocket holes, and a soft shadow under it: drawn by the graphics card, twice, shadow first.
const VERTEX = `#version 300 es
layout(location=0) in vec4 point;
layout(location=1) in vec4 strip;
layout(location=2) in vec2 detail;
uniform vec2 view;
uniform float shadow;
out vec4 f;
out float lift;
out float pitch;
void main() {
  vec2 xy = point.xy + shadow * vec2(1.8,3.1) * detail.y;
  gl_Position = vec4(xy / view * vec2(2.,-2.) + vec2(-1.,1.), -.001*point.z, 1.);
  f = vec4(strip.xyz, detail.x);
  lift = detail.y;
  pitch = point.w;
}`, FRAGMENT = `#version 300 es
precision highp float;
in vec4 f;
in float lift;
in float pitch;
uniform float shadow;
out vec4 color;
float band(float a, float r) { return exp(-a*a / (r*r)); }
void main() {
  float v = f.x, edge = abs(v), theta = f.y, tilt = f.z, face = cos(theta);
  // Where the holes are too small to tell apart they turn into an even grey, so they never shimmer.
  float soft = clamp(.44*fwidth(pitch),.024,.49);
  vec2 hole = abs(vec2(fract(pitch+.5)-.5, (edge-.836)*3.1)) - vec2(.145,.184);
  float sdf = length(max(hole,0.)) + min(max(hole.x,hole.y),0.)-.073;
  float cut = (1.-smoothstep(-soft,soft,sdf))*smoothstep(.12,.56,abs(face));
  cut = mix(cut,.37*band(edge-.83,.11),smoothstep(.25,.75,soft));
  float a = 1.-cut*(1.-.45*f.w);
  if (a<.015) discard;
  if (shadow>0.) { color = vec4(.02,.012,.007,.104*lift)*a; return; }
  // A long softbox, a narrow strip light and the light that comes back from white paper.
  float t = sin(theta)*sign(face) + .38*tilt + v*(.035+tilt*.074), key = band(t-.29,.26), glint = band(t-.42,.058) + .45*band(t+.67,.043);
  vec3 glossy = vec3(.038,.035,.043) + vec3(.041,.047,.063)*(.6+.38*v+.44*tilt) + vec3(.11,.069,.045)*band(t+.33,.33) + vec3(.36,.378,.402)*(key*.7 + glint*1.09)*(.83-.27*v);
  vec3 matte = mix(vec3(.205,.132,.108),vec3(.92,.698,.58),.38+.34*cos(2.5*t)+.2*tilt) + vec3(.33,.291,.272)*(key*.8 + glint*.58);
  vec3 base = face<0. ? matte : glossy;
  base = mix(base,base*.73+.09,f.w*.35) + vec3(.18,.177,.17)*smoothstep(.943,1.,edge)*(.48+key) + .035*band(v+.69,.009);
  color = vec4(base*a,a);
}`, SIZE = 10;
let shared = null;
function surface() {
  if (shared && !shared.gl.isContextLost()) return shared; shared = null;
  const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', { alpha: true, antialias: true, depth: true, premultipliedAlpha: true }); if (!gl) throw new Error('The film needs WebGL 2'); canvas.width = canvas.height = 1;
  const program = gl.createProgram(); for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) { const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(program, s); gl.deleteShader(s); }
  gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('The film cannot be drawn here'); gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  for (const [i, n, from] of [[0, 4, 0], [1, 4, 4], [2, 2, 8]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, SIZE * 4, from * 4); }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  return shared = { canvas, gl, view: gl.getUniformLocation(program, 'view'), shadow: gl.getUniformLocation(program, 'shadow'), data: new Float32Array(SIZE * 2 * 4096) };
}
function strip(host, w, h, y0, dpr) {
  const S = surface(), { canvas, gl } = S; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); canvas.style.cssText = `position:absolute;left:0;top:${y0}px;width:${w}px;height:${h}px;pointer-events:none`; host.append(canvas); gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(S.view, w, h);
  return {
    // strips: each a row of points. flip: they were worked out in a mirror.
    render(strips, flip) {
      if (gl.isContextLost()) throw new Error('The film was lost'); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); strips = strips.filter(q => q.length > 1); if (!strips.length) return; const need = strips.reduce((n, q) => n + q.length, 0) * SIZE * 2; if (S.data.length < need) S.data = new Float32Array(need * 2);
      const D = S.data, parts = []; let k = 0;
      for (const points of strips) {
        let way = 0; parts.push([k / SIZE, points.length * 2]);
        for (let i = 0; i < points.length; i++) {
          const p = points[i], a = points[i - 1] || p, b = points[i + 1] || p, dx = b.x - a.x, dy = b.y - a.y, L = hypot(dx, dy); if (L > .0001) way = atan2(dy, dx);
          const X = cos(way), Y = sin(way), c = cos(p.roll), s = sin(p.roll), tilt = (b.z - a.z) / hypot(L, b.z - a.z, .001);
          for (let j = -1; j <= 1; j += 2) { const r = p.w * .5 * j, x = p.x + r * (-Y * c - X * s * tilt); D[k++] = flip ? w - x : x; D[k++] = p.y - y0 + r * (X * c - Y * s * tilt); D[k++] = p.z + r * s * sqrt(1 - tilt * tilt); D[k++] = p.holes; D[k++] = j; D[k++] = p.roll; D[k++] = tilt; D[k++] = 0; D[k++] = p.fine; D[k++] = p.lift; }
        }
      }
      gl.bufferData(gl.ARRAY_BUFFER, D.subarray(0, k), gl.STREAM_DRAW); for (const shade of [1, 0]) { if (!shade) gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform1f(S.shadow, shade); for (const [at, n] of parts) gl.drawArrays(gl.TRIANGLE_STRIP, at, n); }
    },
    destroy() { canvas.remove(); canvas.width = canvas.height = 1; },
  };
}
// Film does not hold a corner. Each point becomes the mean of the film for a length r on either side of it, twice over; r is nothing at the last stitch and grows as the film comes free.
function supple(line) {
  for (let pass = 0; pass < 2; pass++) {
    const n = line.length, L = [0], X = [0], Y = [0]; for (let i = 1; i < n; i++) { const a = line[i - 1], b = line[i], d = hypot(b.x - a.x, b.y - a.y); L[i] = L[i - 1] + d; X[i] = X[i - 1] + d * (a.x + b.x) / 2; Y[i] = Y[i - 1] + d * (a.y + b.y) / 2; }
    const sum = (l, A) => { let a = 0, z = n - 1; while (z - a > 1) { const m = a + z >> 1; if (L[m] <= l) a = m; else z = m; } const d = L[z] - L[a], u = d ? (l - L[a]) / d : 0, k = A === X ? 'x' : 'y', p = line[a][k], q = line[z][k]; return A[a] + u * d * (p + (q - p) * u / 2); };
    const out = line.map((p, i) => { const r = min(p.r, L[i], L[n - 1] - L[i]); return r < .05 ? null : [(sum(L[i] + r, X) - sum(L[i] - r, X)) / (2 * r), (sum(L[i] + r, Y) - sum(L[i] - r, Y)) / (2 * r)]; }); out.forEach((o, i) => { if (o) { line[i].x = o[0]; line[i].y = o[1]; } });
  }
}

// ---------- its temper ----------
// The pull is not even: the film sticks at the end of each word until the stitch gives, then it jumps. ends: how far along each word ends, from 0 to 1. Gives the way as a function of time, both from 0 to 1, and when each stitch gave.
// No two of them are alike.
const TUGS = [1, .55, 1.2, .7, 1];
function temper(ends, hold = 3.4, before = .02, after = .004) {
  const N = 480, late = q => ends.reduce((n, e, i) => n + hold * TUGS[i % TUGS.length] * (q < e ? before * exp((q - e) / before) : before + after * (1 - exp((e - q) / after))), 0), even = [], zero = late(0), all = 1 + late(1) - zero; for (let i = 0; i <= N; i++) even.push(motor(i / N));
  const T = []; for (let i = 0, k = 0; i <= N; i++) { const q = i / N; while (k < N - 1 && even[k + 1] < q) k++; const u = (k + clamp((q - even[k]) / max(1e-9, even[k + 1] - even[k]))) / N; T.push((u + late(q) - zero) / all); }
  const at = u => { if (u <= 0) return 0; if (u >= 1) return 1; let a = 0, z = N; while (z - a > 1) { const m = a + z >> 1; if (T[m] <= u) a = m; else z = m; } return (a + (u - T[a]) / max(1e-9, T[z] - T[a])) / N; };
  return { at, speed: u => (at(u + .012) - at(u - .012)) / .024, gave: ends.map(e => { const i = min(N - 1, floor(e * N)); return mix(T[i], T[i + 1], e * N - i); }) };
}
// What a jolt does to a strip: a bump runs out along it, comes back from the free end, where it is twice as high, and dies away. d: how far from the jolt, run: how long the strip is, both in ems; ago: seconds since.
function ripple(d, run, ago) { if (ago <= 0 || ago > 1) return 0; const bump = x => -2.3 * x * exp(-x * x), way = 34 * ago; return exp(-4.6 * ago) * smooth(0, .03, ago) * (bump((d - way) / 1.05) + bump((2 * run - d - way) / 1.05)); }
// A spring that was let go: 1 at first, then to and fro about 0.
const spring = (ago, beat, dies) => ago <= 0 ? 1 : exp(-dies * ago) * (cos(beat * ago) + dies / beat * sin(beat * ago));

// ---------- one play ----------
// Everything slow is done ahead: the graphics card reads its two little programs, and the chain is worked out in slices too short to notice.
export function prepare() {
  const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 400 }) : f => setTimeout(f, 30), slice = () => { for (let i = 0; i < 16 && poses.length < STEPS; i++) step(); if (poses.length < STEPS) idle(slice); };
  idle(() => { try { surface(); } catch { /* then there is no film, and the page simply opens */ } idle(slice); });
}
// from and to: each title as it stands, letter by letter (see measure in film-transition.js). lying: the film lies along its line, or along each of its lines. wide: the width of the film for it.
export function createFilm(host, { from, to }) {
  const { text } = from; if ([...text].some(c => c.trim() && !FOLDS[c])) throw new Error('A letter has no fold');
  const W = host.clientWidth, dpr = min(W < 760 ? 3 : 2, devicePixelRatio || 1), ys = [...from.chars.map(c => [c.y, from.size]), ...to.chars.map(c => [c.y, to.size])], y0 = floor(min(...ys.map(([y, z]) => y - z * 1.5)) - 8), H = ceil(max(...ys.map(([y, z]) => y + z * 1.3)) + 12) - y0;
  const field = strip(host, W, H, y0, dpr), layer = document.createElement('canvas'), ink = layer.getContext('2d'); layer.width = Math.round(W * dpr); layer.height = Math.round(H * dpr); layer.style.cssText = `position:absolute;left:0;top:${y0}px;width:${W}px;height:${H}px`; host.append(layer); ink.setTransform(dpr, 0, 0, dpr, 0, -y0 * dpr);
  // A run of letters as one path of film. A line that the film lies along is worked out in a mirror, so that there too the film leaves toward the left and the last stitch is the first to go.
  function compose(p, a = 0, z = text.length) {
    const flip = !!p.lying, chars = p.chars.slice(a, z), { x: x0, y } = chars[0], straight = chars.map(c => ({ x: c.x - x0, y: c.y - y, w: c.w })), right = max(...straight.map(c => c.x + c.w)), layout = flip ? straight.map(c => ({ ...c, x: right - c.x - c.w })) : straight; let path = trace(text.slice(a, z), straight, p.size, p.drop); const total = path[path.length - 1].s;
    // The film behind the paper always belongs to the letter it leads to.
    if (flip) { path = path.reverse().map(q => ({ ...q, x: right - q.x, s: total - q.s })); for (let i = path.length - 2; i >= 0; i--) if (!path[i].visible) path[i].index = path[i + 1].index; }
    const glyphs = []; for (const g of path) { let l = glyphs[glyphs.length - 1]; if (l?.k !== g.index) glyphs.push(l = { ...layout[g.index], k: g.index, i: a + g.index, points: [], first: g.s, last: g.s }); l.last = g.s; l.points.push(g); }
    for (const g of glyphs) g.seen = g.points.find(q => q.visible) || g.points[0];
    // Where on its line the pull has got to. Behind the paper, tension takes the film back to the margin before the next line lifts.
    const guide = s => { const k = max(0, glyphs.findIndex(g => s <= g.last)), g = s > total ? glyphs[glyphs.length - 1] : glyphs[k], o = glyphs[k - 1]; if (g.seen.s > s && o) { const v = smooth(o.last, g.seen.s, s); return { x: mix(o.x + o.w, g.x, v), y: mix(o.y, g.y, smooth(.7, 1, v)) }; } return { x: g.x + g.w * clamp((s - g.seen.s) / max(.01, g.last - g.seen.s)), y: g.y }; };
    const end = layout[flip ? 0 : layout.length - 1]; return { ...p, a, z, flip, x: flip ? W - x0 - right : x0, y, length: end.x + end.w, path, glyphs, total, guide, heavy: +p.weight >= 500 };
  }
  // The lines the film lies along, the last one first, since that is the first to come loose.
  const lines = p => { const out = []; for (let a = 0, z; a < text.length; a = z) { for (z = a; z < text.length && p.chars[z].row === p.chars[a].row;) z++; if (text.slice(a, z).trim()) out.unshift(compose(p, a, z)); } let before = 0; for (const l of out) { l.before = before; before += l.total; } out.total = before; return out; };
  const pulled = from.lying ? null : compose(from), first = from.lying ? lines(from) : null, second = lines(to), SEND = WOUND + (pulled ? WHIP : SLIDE), RECEIVE = SEND + BREATH, LAID = RECEIVE + LAND, END = LAID + LAY;
  // Where words end, as a share of the whole length.
  const ends = lines => { const all = lines.reduce((n, l) => n + l.total, 0), out = []; let before = 0; for (const l of lines) { l.glyphs.forEach((g, i) => { const n = l.glyphs[i + 1]; if (n ? Math.abs(n.i - g.i) > 1 : l !== lines[lines.length - 1]) out.push((before + g.last) / all); }); before += l.total; } return out; };
  const undone = temper([...ends(pulled ? [pulled] : first), .985]), done = temper([...ends(second).map(e => 1 - e).reverse(), .985]);
  // All the jolts of a play: when, and how hard.
  const jolts = [...undone.gave.map((u, i) => [START + u * (WOUND - START), i === undone.gave.length - 1 ? 1.5 : TUGS[i % TUGS.length]]), ...done.gave.slice(0, -1).map((u, i) => [LAID + u * LAY, .9 * TUGS[i % TUGS.length]])], landed = RECEIVE + LAND * .5;
  // A letter that is partly there: its own ink, cut to the strokes that are sewn down. Both sides of a crossing stay until the last pass is picked up. The cut is wide while the letter is nearly whole, so that no ink is lost or comes late, and otherwise close to the strokes.
  function held(p, g, s) {
    const r = p.size * (mix(.135, .09, smooth(0, .4, (s - g.first) / (g.last - g.first))) - (p.heavy ? 0 : .012)) + .55; ink.save(); ink.beginPath(); for (const q of g.points) { if (q.s < s || !q.visible) continue; const x = p.flip ? W - p.x - q.x : p.x + q.x; ink.moveTo(x + r, p.y + q.y); ink.arc(x, p.y + q.y, r, 0, PI * 2); } ink.clip(); letter(p, g); ink.restore();
  }
  const letter = (p, g) => ink.fillText(text[g.i], p.chars[g.i].x, p.chars[g.i].y + p.drop);
  // The type once a length s has come loose. Says which letters are whole, so that the page's own text can stand there: from rest on or, along a line the film lies on, all before rest. The letter after the one being pulled is drawn here too: its neighbour may lean over it.
  function type(p, s) {
    const none = p.flip ? p.a : p.z; if (s <= 0) return p.a + p.z - none; const k = p.glyphs.findIndex(g => g.last > s); if (k < 0) return none; const g = p.glyphs[k], next = p.glyphs[k + 1]; if (s > g.first) held(p, g, s); else letter(p, g); if (!next) return none; letter(p, next); return p.flip ? next.i : p.glyphs[k + 2]?.i ?? none;
  }
  // The film itself. s: the length that has come loose. tail: 1 while it is still sewn down, going to 0 as the last stitch lets go. slid: how far a lying strip has moved out to the left, in pixels, and lively how much it flutters.
  function loosened(p, t, s, tail, slid = 0, lively = 0, zest = 1, nose = 0) {
    const em = p.size, at = chain(t), guide = p.guide(s), wire = p.wide, gauge = em * (p.heavy ? .108 : .092), pitch = max(2.35, wire * .165), loose = em * 2.12, width = wire * smooth(0, em * .14, s), line = [];
    // Pulled: the free end comes straight out of the first stitch and is over the left edge before the pull is at full speed. Lying: it comes a little way out past the last letter, and settles just beyond it.
    const go = p.flip ? smooth(0, em * 2, s) : smooth(START, START + .27, t), A = p.flip ? p.x - 2 - em * go * .4 : mix(p.x - 2, -36, go), B = p.y + guide.y + em * .25 * (1 - go);
    const away = p.flip ? 0 : (1 - tail) * (p.x + p.length - A + loose * .28), pin = s + (1 - tail) * loose, stop = pin - loose, live = p.flip ? max(.5, tail) : tail;
    const tip = max(1, p.path.findIndex(g => g.s >= s)), cut = p.path[tip], prev = p.path[tip - 1], q = clamp((s - prev.s) / max(.0001, cut.s - prev.s)), end = { x: mix(prev.x, cut.x, q), y: mix(prev.y, cut.y, q), s, visible: cut.visible };
    const lead = p.x + guide.x - loose * .74 * (p.flip ? tail : 1) - away, run = max(0, lead - A), crest = smooth(38, 106, run), holes = (s - run) / pitch, n = max(3, ceil(run / .95)), anchor = mix(B, p.y + guide.y, smooth(0, em * 1.65, run)), soft = d => em * ROUND * smooth(.12, 1, d) * (1 - smooth(3.1, 4.6, d));
    // The stretch under tension: nearly flat, one slow twist that lets the pale back show, held square to the pull further on.
    const grip = p.flip ? smooth(em * .4, em * 1.3, run) : 0, curl = grip > 0 ? curled(min(run * .7, em * 1.75), nose * grip) : null;
    if (run > .01) for (let k = 0; k <= n; k++) {
      const u = k / n, v = at(u), w = sin(PI * u), leaf = 1 - min(.58, (104 + 34 * cos(t * 5)) / max(1, run)), far = (u - leaf) * max(run, 125), bend = smooth(-42, -7, far) * (1 - smooth(4, 27, far)), near = smooth(-236, -48, far), dx = run * u + min(run, 165) * .24 * (v.x - u);
      const far0 = (1 - u) * run / em, wave = jolts.reduce((n, [when, hard]) => n + hard * ripple(far0, run / em, t - when), 0) + (p.flip ? .9 * ripple(u * run / em, run / em, t - landed) : 0);
      const roll = mix(p.flip ? .8 : EDGE, mix(p.flip ? .78 : FAR, .26 + .43 * sin(7 * u - 7 * t) + bend * 2.12 * crest, near), smooth(0, min(.245, 36 / max(1, run)), u)), dy = ((4 + wire * .53) * crest * v.y + 2.1 * w * sin(5 * u + 7 * t) - bend * 2.4 * crest) * live * (.28 + .72 * near) * zest + lively * em * .16 * sin(6.5 * u + 24 * t) * (.35 + .65 * u) - em * .27 * wave * smooth(0, em * 2, run);
      // Film remembers the roll it came from: its free end curls up, and more so when nothing holds it.
      const c = curl && dx < curl.length ? curl.at(dx) : null;
      line.push({ x: A + (c ? c.x : dx), y: mix(B, anchor, smooth(0, 1, u)) + dy * (c ? mix(1, dx / curl.length, grip) : 1) - (c ? c.y : 0), z: 4 * w * sin(u * 5 - 4 * t) + (c ? c.y * .4 : 0), w: width, roll: roll + (c ? c.turn * .3 : 0) + wave * .15, holes: p.flip ? (A + dx) / pitch : holes + dx / pitch, lift: .24 + Math.abs(wave) * .5 + (c ? c.y / em * .5 : 0), fine: .04, r: soft(2.12 + (1 - u) * run / em) });
    }
    const root = line[line.length - 1] ?? { x: A, y: B, roll: p.flip ? .26 + .43 * sin(7 - 7 * t) : 1.46 }, flat = line.length; if (!flat && !p.flip) line.push({ ...root, z: 0, w: width, holes, lift: .18, fine: .04, r: 0 });
    // The stretch that has just come free: it is still the letter it was, and opens as the pull reaches it.
    for (let i = 0; i <= tip; i++) {
      const g = i === tip ? end : p.path[i]; if (g.s < stop) continue; const d = (pin - g.s) / em, straighten = smooth(.38, 2.12, d), flatten = smooth(1.06, 2.12, d), rise = sin(PI * clamp(d / 2.12)) * mix(.62, 1, zest), seam = g.visible ? 1 : smooth(.016, .27, d);
      line.push({ x: max(A, mix(p.x + g.x - away - em * (.48 * d + .095 * rise), mix(root.x, p.x + guide.x - away, 1 - d / 2.12), straighten)), y: mix(p.y + g.y, root.y, straighten) - em * .4 * rise, z: rise * em * .29, w: mix(gauge * seam, width, flatten), roll: mix(.14 * sin(d * 4), root.roll, flatten), holes: (g.s + loose) / pitch, lift: .12 + rise * .92, fine: 1 - flatten, r: soft(d) });
    }
    supple(line); if (p.flip) for (let i = max(1, flat); i < line.length; i++) line[i].holes = line[i - 1].holes + hypot(line[i].x - line[i - 1].x, line[i].y - line[i - 1].y) / pitch;      // a lying strip stays where it is, and so do its holes
    if (slid) for (const q of line) q.x += slid; return line;
  }
  // The free end as a spiral: turn is how far round it goes, in radians. At a: how far across and how high the film is there, a from its very end.
  function curled(length, turn) {
    const n = 26, X = [length], Y = [0]; for (let i = 1; i <= n; i++) { const q = turn * ((i - .5) / n) ** 1.5; X.push(X[i - 1] - cos(q) * length / n); Y.push(Y[i - 1] + sin(q) * length / n); }
    return { length, at(a) { const v = (1 - a / length) * n, i = min(n - 1, floor(v)), k = v - i; return { x: mix(X[i], X[i + 1], k), y: mix(Y[i], Y[i + 1], k), turn: turn * (v / n) ** 1.5 }; } };
  }
  // Before it lets go it tries: a little of the film comes out, and slips back.
  const peek = t => { const u = clamp((t - PEEK) / (START - PEEK)); return u > 0 && u < 1 ? sin(PI * u ** .8) ** 2 : 0; };
  // Draws a moment. side: which of the two titles it belongs to. rest: see type().
  function draw(t) {
    const back = t >= RECEIVE, p = back ? to : from; ink.clearRect(0, y0, W, H); ink.font = p.weight + ' ' + p.size + 'px ' + p.family; ink.fillStyle = p.color(); ink.fontKerning = 'none'; let rest;
    if (!back && pulled) { const u = (t - START) / (WOUND - START), s = max(pulled.total * undone.at(u), pulled.size * 1.15 * peek(t)), zest = clamp(.35 + .8 * undone.speed(u)), tail = 1 - smooth(WOUND, SEND, t); rest = type(pulled, s); field.render(s > 0 && tail > 0 ? [loosened(pulled, t, s, tail, 0, 0, zest)] : [], false); return { side: 'from', rest }; }
    // Lying film: h is 0 with every letter in place and 1 with none, and out is how much of its way to the left the strip has gone. Coming in it slows down, going out it gathers speed.
    const set = back ? second : first, u = back ? (t - LAID) / LAY : (t - START) / (WOUND - START), pace = back ? done : undone, zest = clamp(.35 + .8 * pace.speed(u)), h = back ? 1 - pace.at(u) : max(pace.at(u), peek(t) * set[0].size * .45 / set.total), since = t - landed;
    // It comes in fast, runs a little too far and springs back. Going out it leans back first.
    const v = clamp((t - WOUND - .06) / (SLIDE - .06)), out = back ? (since < 0 ? (1 - clamp((t - RECEIVE) / (landed - RECEIVE))) ** 1.4 : -.055 * sin(PI * clamp(since / (LAID - landed))) * (1 - clamp(since / (LAID - landed)))) : v ** 2.6 - .045 * sin(PI * clamp(v / .6));
    let kick = 0; for (const [when, hard] of jolts) if (t > when) kick += hard * (t - when < 1.2 ? exp(-5.5 * (t - when)) * sin(15 * (t - when)) : 0); const nose = max(0, back ? .55 + (since < 0 ? 1.2 : 1.2 * spring(since, 14, 4)) + .8 * kick : (.6 + .9 * kick) * (1 - .8 * smooth(0, .5, v))), last = back ? 1 - smooth(LAID - .21, LAID, t) : smooth(WOUND, WOUND + .16, t); rest = text.length;
    const strips = set.map((l, i) => {
      const loose = set.total * h - l.before, s = loose > l.total - .001 ? l.total : max(0, loose), final = i === set.length - 1, tail = final ? 1 - last : 1 - smooth(0, l.size * 4, set.total * h - l.before - l.total); const r = type(l, s); if (s > 0) rest = r;
      return s > 0 && out < 1 ? loosened(l, t, s, tail, out * (W - l.x + l.size * 2), max(0, out), zest, nose) : [];
    });
    field.render(strips, true); return { side: back ? 'to' : 'from', rest };
  }
  return { draw, send: SEND, receive: RECEIVE, duration: END + REST, destroy() { field.destroy(); layer.remove(); layer.width = layer.height = 1; } };
}
const ROUND = .3, FAR = 1, EDGE = 1.3;
