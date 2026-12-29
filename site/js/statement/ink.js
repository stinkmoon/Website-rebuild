// Braille that turns into print the way ink spreads through paper. Each letter
// grows out of its own dots: they run together along the strokes, and draw
// back into dots afterwards. Greg chose five lines in print at a time.
import { cellsOf } from './cells.js';
import { screenPlane } from './plane.js';
import { edt } from './vendor/edt.js';

const FRAMES = 24, OPEN = 520, CLOSE = 700, SWEEP = 170, STRAY = 130;
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const ss = t => t * t * (3 - 2 * t);
// Rounded union and intersection of two distances, k wide.
function smin(a, b, k) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k / 4;
}
const smax = (a, b, k) => -smin(-a, -b, k);

// Draw only the dots. A cutout in the paper reveals the original word.
function makeSheet(host, { text, lineH, ink, paper, em }) {
  const margin = em * .2;
  const x = Math.floor(text.x0 - margin), y = Math.floor(text.y0 - lineH / 2);
  const w = Math.ceil(text.x1 + margin - x), h = Math.ceil(text.y1 + lineH / 2 - y);
  let scale = Math.min(devicePixelRatio, 3);
  while (Math.ceil(w * scale) * Math.ceil(h * scale) > 12e6) scale *= .95;
  const el = document.createElement('canvas');
  el.className = 'focus-dots';
  el.setAttribute('aria-hidden', 'true');
  el.width = Math.ceil(w * scale);
  el.height = Math.ceil(h * scale);
  Object.assign(el.style, {
    left: x + 'px', top: y + 'px', width: el.width / scale + 'px', height: el.height / scale + 'px'
  });
  const g = el.getContext('2d');
  const background = 'rgb(' + paper + ')';
  g.fillStyle = background;
  g.fillRect(0, 0, el.width, el.height);
  host.append(el);
  return { el, g, x, y, scale, background, color: 'rgb(' + ink + ')' };
}

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

// Every letter's growth is drawn once, as a strip of frames. After that an
// animation frame only copies pictures. All sizes are in canvas pixels.
function createStrips({ em, font, ink }, scale) {
  const E = em * scale, D = .155 * E;
  const w = 2 * Math.ceil(.62 * E), up = Math.ceil(.86 * E), h = up + Math.ceil(.32 * E);
  const strips = new Map(), pen = makeCanvas(w, h).getContext('2d', { willReadFrequently: true });
  pen.setTransform(scale, 0, 0, scale, 0, 0);
  pen.font = font;

  // Signed distance to the printed letter: below zero inside its strokes.
  function glyph(c, advance) {
    const outer = new Float64Array(w * h).fill(1e20), inner = new Float64Array(w * h);
    if (c) {
      pen.clearRect(0, 0, w / scale, h / scale);
      pen.fillText(c, (w - advance) / 2 / scale, up / scale);
      const { data } = pen.getImageData(0, 0, w, h);
      for (let i = 0; i < outer.length; i++) {
        const a = data[4 * i + 3] / 255;
        if (!a) continue;
        const d = .5 - a;
        outer[i] = a === 1 ? 0 : Math.max(0, d) ** 2;
        inner[i] = a === 1 ? 1e20 : Math.max(0, -d) ** 2;
      }
      const n = Math.max(w, h), f = new Float64Array(n), z = new Float64Array(n + 1), v = new Uint16Array(n);
      edt(outer, 0, 0, w, h, w, f, v, z);
      edt(inner, 0, 0, w, h, w, f, v, z);
    }
    return outer.map((d, i) => Math.sqrt(d) - Math.sqrt(inner[i]));
  }

  function bake(c, dots, advance, rise) {
    const shape = glyph(c, advance), reach = new Float32Array(w * h), strip = makeCanvas(w * FRAMES, h);
    const g = strip.getContext('2d');
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      let d = 1e9;
      for (const n of dots) d = Math.min(d, Math.hypot(x + .5 - w / 2 - (n > 3 ? .5 : -.5) * D,
        y + .5 - up + rise - ((n - 1) % 3 - 1) * D));
      reach[i] = d;
    }
    const image = g.createImageData(w, h), px = image.data;
    for (let i = 0; i < px.length; i += 4) { px[i] = ink[0]; px[i + 1] = ink[1]; px[i + 2] = ink[2]; }
    for (let f = 0; f < FRAMES; f++) {
      const t = f / (FRAMES - 1);
      const front = (.02 + .98 * t ** 1.15) * E;                        // how far the ink has run
      const dot = .35 * D * (1 - ss(clamp(t * 1.5 - .3, 0, 1)) * 1.6);     // what is left of the dots
      const thin = .022 * E * (1 - t), k = .12 * E * Math.sin(Math.PI * Math.min(1, t * 1.1)) + .01;
      for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
        // Paper is uneven, so the front of the ink is too.
        const u = x / E, v = y / E;
        const uneven = .032 * E * (Math.sin(17 * u + 9 * v) + Math.sin(13 * v - 21 * u + 2)) * (1 - t);
        let d = smax(shape[i] + thin, reach[i] - front + uneven, .04 * E);
        if (t === 1) d = shape[i];
        else if (dot > 0) d = smin(d, reach[i] - dot, k);
        px[4 * i + 3] = 255 * clamp(.5 - d, 0, 1);
      }
      g.putImageData(image, f * w, 0);
    }
    return strip;
  }

  const key = (c, dots) => c + dots;
  return {
    get({ c, dots, advance, rise }) {
      const k = key(c, dots);
      if (!strips.has(k)) strips.set(k, bake(c, dots, advance, rise));
      return strips.get(k);
    },
    draw(g, letter, s, x, base) {
      const f = Math.round(s * (FRAMES - 1));
      g.drawImage(this.get(letter), f * w, 0, w, h, x - w / 2, base - up, w, h);
    },
    clear() { for (const s of strips.values()) s.width = 0; strips.clear(); }
  };
}

function measureRow(line, { chars, em, lineH, xHeight }, { scale, x, y }) {
  const letters = [], total = [];
  for (let i = line.c0; i < line.c1; i++) {
    const cells = chars[i].c.trim() ? cellsOf(chars[i].c) : [null];
    cells.forEach((dots, n) => total.push(dots && { ch: chars[i], dots, first: !n }));
  }
  const pitch = (line.x1 - line.x0) / total.length;
  const base = Math.round((line.base - y) * scale), rise = xHeight / 2 * scale;
  total.forEach((cell, i) => {
    if (!cell) return;
    const { ch, dots, first } = cell, from = (line.x0 + (i + .5) * pitch - x) * scale;
    const stray = Math.sin((line.c0 + i) * 78.233) * 43758.5453;
    letters.push({
      c: first ? ch.c : '', dots, advance: ch.w * scale, rise, x: from,
      to: first ? (ch.x + ch.w / 2 - x) * scale : from,
      delay: SWEEP * i / total.length + STRAY * (stray - Math.floor(stray)), from: 0, s: 0
    });
  });
  const top = Math.round((line.cy - lineH / 2 - y) * scale);
  return { cy: line.cy, top, height: Math.round((line.cy + lineH / 2 - y) * scale) - top,
    base, rise, D: .155 * em * scale, letters, on: false, begin: 0, cut: 0 };
}

function drawRow({ g, el, background, color }, strips, { top, height, base, rise, D, letters, cut }) {
  g.fillStyle = background;
  g.fillRect(0, top, el.width, height);
  if (cut < 1) {
    g.fillStyle = color;
    g.beginPath();
    for (const { s, x, dots } of letters) {
      if (s) continue;
      for (const n of dots) {
        const dx = x + (n > 3 ? .5 : -.5) * D, dy = base - rise + ((n - 1) % 3 - 1) * D;
        g.moveTo(dx + .35 * D, dy);
        g.arc(dx, dy, .35 * D, 0, 2 * Math.PI);
      }
    }
    g.fill();
    for (const letter of letters) {
      if (letter.s) strips.draw(g, letter, letter.s, letter.x + (letter.to - letter.x) * ss(letter.s), base);
    }
  }
  if (!cut) return;
  // The page's own words take over once every letter of the line is whole.
  g.globalCompositeOperation = 'destination-out';
  g.globalAlpha = ss(cut);
  g.fillRect(0, top, el.width, height);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
}

export function createInk(band) {
  let ctx, sheet, rows, strips, plain, lineAt, previous, preload;

  function frame(now, first = false) {
    const dt = previous === undefined ? 0 : clamp(now - previous, 0, 50);
    previous = now;
    // At either end of the statement the band stops, so it stays whole.
    const spoken = ctx.spoken?.();
    if (spoken !== undefined) lineAt.hold(ctx.layout.lines[spoken]);
    const line = (spoken ?? lineAt(now).i) - (band - 1) / 2;
    const top = clamp(line, 0, rows.length - band);
    const offset = ctx.host.getBoundingClientRect().top;
    let moving = false;
    for (const [i, row] of rows.entries()) {
      const on = plain || (i >= top && i < top + band);
      const y = offset + row.cy, seen = y > -40 && y < innerHeight + 40;
      let changed = first;
      if (on !== row.on) {
        row.on = on;
        row.begin = now + (row.cut ? 60 : 0);
        for (const l of row.letters) l.from = l.s;
      }
      const goal = Number(on);
      if (row.cut === goal && row.letters.every(l => l.s === goal) && !changed) continue;
      if (first || !seen || ctx.calm()) {
        for (const l of row.letters) l.s = goal;
        row.cut = goal;
      } else {
        let whole = true;
        for (const l of row.letters) {
          const t = Math.max(0, now - row.begin - l.delay);
          l.s = on ? Math.min(1, l.from + t / OPEN) : Math.max(0, l.from - t / CLOSE);
          if (l.s < 1) whole = false;
        }
        if (!on) row.cut = Math.max(0, row.cut - dt / 60);
        else if (whole) row.cut = Math.min(1, row.cut + dt / 120);
        if (row.cut !== goal || row.letters.some(l => l.s !== goal)) moving = true;
      }
      drawRow(sheet, strips, row);
    }
    sheet.el.hidden = plain && !moving;
    if (!moving) previous = undefined;
    return moving;
  }

  // Draw the strips between other work, a few milliseconds at a time.
  function prepare(queue) {
    const begin = performance.now();
    while (queue.length && performance.now() - begin < 8) strips.get(queue.pop());
    if (queue.length) preload = setTimeout(prepare, 0, queue);
  }

  return {
    start(context) {
      ctx = context;
      plain = ctx.plain;
      previous = undefined;
      sheet = makeSheet(ctx.host, ctx.layout);
      strips = createStrips(ctx.layout, sheet.scale);
      rows = ctx.layout.lines.map(line => measureRow(line, ctx.layout, sheet));
      lineAt = screenPlane(ctx);
      frame(performance.now(), true);
      if (!ctx.calm()) preload = setTimeout(prepare, 0, rows.flatMap(r => r.letters).reverse());
    },
    frame(now) { return frame(now); },
    pause() { previous = undefined; },
    setPlain(on) {
      plain = on;
      if (ctx.calm()) frame(performance.now());
      else ctx.request();
    },
    stop() {
      clearTimeout(preload);
      strips?.clear();
      if (sheet) {
        sheet.el.remove();
        sheet.el.width = 0;
      }
      ctx = sheet = rows = strips = lineAt = null;
    }
  };
}
