const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));

// The plane stands at one height on the screen, and the text scrolls through
// it. Answers the line in it now.
export function screenPlane(ctx) {
  const { host, layout: { lines }, point } = ctx;
  const top = () => host.getBoundingClientRect().top;
  const width = innerWidth;
  let serial = point.serial, anchor = top() + point.ty;
  if (!ctx.restoring) anchor = clamp(anchor, innerHeight * .25, innerHeight * .45);
  let height = innerHeight;
  const at = now => {
    const offset = top();
    if (height !== innerHeight) {
      anchor = clamp(anchor, 96, innerHeight - 96);
      height = innerHeight;
    }
    if (point.serial !== serial || (point.source === 'key' && now < point.keyUntil)) {
      serial = point.serial;
      anchor = offset + point.ty;
    }
    const distance = l => Math.abs(l.cy - (anchor - offset));
    const line = lines.reduce((a, b) => distance(a) <= distance(b) ? a : b);
    // Scrolling can change the active line without a pointer event.
    // Start the next key movement or rebuild from the line being read.
    if (width === innerWidth && !host.classList.contains('focus-stale')) point.lineY = line.cy;
    return line;
  };
  // Move the plane to a line without a pointer, as reading aloud does.
  at.hold = line => {
    serial = point.serial;
    anchor = clamp(top() + line.cy, 96, innerHeight - 96);
    point.lineY = line.cy;
  };
  return at;
}
