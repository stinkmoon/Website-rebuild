// Read the browser's actual wraps, including text-wrap: pretty, without splitting
// any text nodes. All coordinates are relative to the statement. End indices
// (c1 and w1) are exclusive, like Array.slice.
const rgb = value => value.match(/[\d.]+/g).slice(0, 3).map(Number);

function metrics(font, style) {
  // Measure the line box's baseline. Canvas fontBoundingBoxAscent can differ
  // from it by half a pixel even with the very same font and point size.
  const probe = document.createElement('div');
  Object.assign(probe.style, {
    position: 'absolute', left: '0', top: '0', visibility: 'hidden', whiteSpace: 'nowrap', width: '0.9999px',
    font, letterSpacing: style.letterSpacing, lineHeight: style.lineHeight,
    color: getComputedStyle(document.documentElement).getPropertyValue('--paper')
  });
  const mark = document.createElement('span');
  mark.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
  probe.append('H', mark);
  document.body.append(probe);
  try {
    const range = document.createRange();
    range.selectNodeContents(probe.firstChild);
    const ascent = mark.getBoundingClientRect().bottom - range.getBoundingClientRect().top;
    const paper = rgb(getComputedStyle(probe).color);
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.font = font;
    // Blink stores 64 layout units per painted pixel. In a scaled
    // viewport the raster grid can still be 1x even when the screen is 2x.
    const baselineScale = probe.getBoundingClientRect().width === 63 / 64 ? 1 : devicePixelRatio;
    return { ascent, paper, baselineScale, xHeight: ctx.measureText('x').actualBoundingBoxAscent };
  } finally {
    probe.remove();
  }
}

export function measure(host) {
  const paragraphs = host.querySelectorAll('p');
  const bounds = host.getBoundingClientRect();
  const style = getComputedStyle(paragraphs[0]);
  const em = parseFloat(style.fontSize), lineH = parseFloat(style.lineHeight);
  const font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const ink = rgb(style.color);
  const { paper, ascent, baselineScale, xHeight } = metrics(font, style);
  const range = document.createRange(), chars = [], words = [], lines = [];
  let line, word;
  paragraphs.forEach(({ firstChild: node }, p) => {
    for (let i = 0; i < node.length; i++) {
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const r = range.getBoundingClientRect();
      const x = r.left - bounds.left, y = r.top - bounds.top, w = r.width, h = r.height;
      const c = node.data[i], index = chars.length;
      const ch = { c, p, x, y, w, h, line: -1, word: -1 };
      chars.push(ch);
      if (!c.trim()) {
        word = null;
        if (w > 0 && line && line.p === p) ch.line = line.i;
        continue;
      }
      if (!line || line.p !== p || Math.abs(y - line.y) > h / 2) {
        line = { i: lines.length, p, x0: x, x1: x + w, y, h,
          cy: y + h / 2, base: y + ascent, c0: index, w0: words.length };
        lines.push(line);
        word = null;
      }
      if (!word) {
        word = { i: words.length, line: line.i, x, y, w, h, text: '', c0: index };
        words.push(word);
      }
      ch.line = line.i;
      ch.word = word.i;
      word.text += c;
      word.w = x + w - word.x;
      line.x1 = x + w;
      line.c1 = word.c1 = index + 1;
      line.w1 = words.length;
    }
  });
  const text = {
    x0: Math.min(...lines.map(l => l.x0)), x1: Math.max(...lines.map(l => l.x1)),
    y0: lines[0].y, y1: lines.at(-1).y + lines.at(-1).h
  };
  // A web font can finish loading without changing the computed family,
  // number of lines or last baseline. Track the line ends too.
  const key = [bounds.width, em, devicePixelRatio, font, lines.length, lines.at(-1).y,
    ascent, ...lines.map(l => l.x1)].join('|');
  return { em, lineH, font, ink, paper, ascent, baselineScale, xHeight, chars, words, lines, text, key };
}
