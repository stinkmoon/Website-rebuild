// One point for pointer, touch and keyboard. Positions are in statement pixels.
import { OneEuroFilter } from './vendor/OneEuroFilter.js';

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const centre = w => w.x + w.w / 2;

function wordAt({ lines, words }, x, y) {
  let line = lines[0];
  for (const l of lines) if (Math.abs(l.cy - y) < Math.abs(line.cy - y)) line = l;
  for (let i = line.w0; i < line.w1 - 1; i++) {
    const w = words[i];
    if (x < (w.x + w.w + words[i + 1].x) / 2) return i;
  }
  return line.w1 - 1;
}

export function createPoint(host, getLayout, { liftTouch, liftMouse = 0, engage = 'now', calm }) {
  const active = () => host.classList.contains('focus-on');
  const fx = new OneEuroFilter(60, 1.5, .01, 1), fy = new OneEuroFilter(60, 1.5, .01, 1);
  const events = new AbortController(), { signal } = events;
  let finger, hold, goalX;
  let mouseX, mouseY, keyScroll = -Infinity;
  let gx = 0, gy = 0, jumped = 0, filteredX = 0, filteredY = 0, sampled = 0;
  const p = {
    x: 0, y: 0, tx: 0, ty: 0, clientX: 0, clientY: 0,
    pressing: false, touching: false, lastMove: -Infinity, keyUntil: 0,
    source: 'set', serial: 0, onchange: null,
    // Rapid keystrokes advance from the destination even during a glide.
    get word() {
      return p.source === 'key' ? wordAt(getLayout(), p.tx, p.lineY ?? p.ty) :
        wordAt(getLayout(), p.x, p.lineY ?? p.y);
    },
    set(x, y, jump = true) {
      release();
      target(x, y, 'set', performance.now(), true, !jump);
    },
    tick, destroy() { events.abort(); clearTimeout(hold); p.onchange = null; }
  };

  function sample(time) {
    sampled = time;
    filteredX = fx.filter(p.tx, time / 1000);
    filteredY = fy.filter(p.ty, time / 1000);
  }

  function target(x, y, source, time, jump, instant = false) {
    const now = performance.now();
    if (source !== 'set') p.serial++;
    if (source !== 'key') goalX = undefined;
    p.keyUntil = source === 'key' ? now + 1200 : 0;
    p.source = source;
    p.lineY = undefined;
    p.tx = x;
    p.ty = y;
    if (jump || calm()) {
      fx.reset();
      fy.reset();
      if (instant || calm()) { p.x = x; p.y = y; }
      gx = p.x - x;
      gy = p.y - y;
      jumped = now;
    }
    sample(time);
    p.onchange?.();
  }

  function tick(now) {
    // A stationary pointer emits no more samples. Keep feeding the final
    // position until even a quick flick has settled on the word it left.
    if (now - sampled >= 16 && (filteredX !== p.tx || filteredY !== p.ty)) sample(now);
    const k = Math.exp(-Math.max(0, now - jumped) / 45);
    const moving = !calm() && (Math.hypot(gx, gy) * k > .25 ||
      Math.hypot(filteredX - p.tx, filteredY - p.ty) > .25);
    p.x = moving ? filteredX + gx * k : p.tx;
    p.y = moving ? filteredY + gy * k : p.ty;
    if (!moving) gx = gy = 0;
    return moving;
  }

  function release() {
    clearTimeout(hold);
    finger = null;
    const changed = p.pressing;
    p.pressing = p.touching = false;
    if (changed) p.onchange?.();
  }

  function mouse(e, scroll = false) {
    const box = host.getBoundingClientRect(), { text, em } = getLayout();
    const { clientX, clientY } = e;
    if (clientY < box.top - 3 * em || clientY > box.bottom + 3 * em) return release();
    const jump = !p.pressing;
    p.pressing = true;
    p.clientX = clientX;
    p.clientY = clientY;
    // Scrolling moves the page under the mouse but doesn't interrupt the
    // blind spot's drift back to the middle of the screen.
    if (!scroll) p.lastMove = performance.now();
    target(clamp(clientX - box.left, text.x0, text.x1), clientY - box.top - liftMouse,
      'mouse', scroll ? performance.now() : e.timeStamp, jump);
  }

  function touch(time, tap = false) {
    clearTimeout(hold);
    if (!active()) return release();
    const box = host.getBoundingClientRect(), { text } = getLayout();
    const jump = !p.touching || tap;
    p.pressing = p.touching = !tap;
    p.clientX = finger.x;
    p.clientY = finger.y;
    p.lastMove = performance.now();
    target(clamp(finger.x - box.left, text.x0, text.x1),
      finger.y - box.top - (tap ? 0 : liftTouch), 'touch', time, jump);
  }

  function down(e) {
    if (!active() || e.pointerType !== 'touch' || finger || e.target.closest('button,a')) return;
    release();
    finger = { id: e.pointerId, start: e.timeStamp, x0: e.clientX, y0: e.clientY,
      x: e.clientX, y: e.clientY, moved: false };
    if (engage === 'intent') hold = setTimeout(() => touch(performance.now()), 250);
    else touch(e.timeStamp);
  }

  function move(e) {
    if (!active()) return;
    if (e.pointerType !== 'touch') {
      // WebKit can send a stationary mouse move when content scrolls
      // under the cursor. It must not restart the blind spot's clock.
      const stationary = e.clientX === mouseX && e.clientY === mouseY;
      const unsampled = mouseX === undefined && e.isTrusted && !e.movementX && !e.movementY &&
        p.source === 'key' && performance.now() - keyScroll < 700;
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (stationary || unsampled) return;
      if (!finger) mouse(e);
      return;
    }
    if (!finger || finger.id !== e.pointerId) return;
    finger.x = e.clientX;
    finger.y = e.clientY;
    const dx = finger.x - finger.x0, dy = finger.y - finger.y0;
    if (Math.hypot(dx, dy) >= 8) finger.moved = true;
    if (!p.touching) {
      if (!finger.moved) return;
      clearTimeout(hold);
      // The first vertical move can arrive just before pointercancel.
      // Leave the plane where it is until a sideways drag takes over.
      if (Math.abs(dx) < Math.abs(dy)) return;
    }
    touch(e.timeStamp);
  }

  function up(e) {
    if (!finger || e.pointerId !== finger.id || e.pointerType !== 'touch') return;
    if (e.type === 'pointerup' && !finger.moved && e.timeStamp - finger.start < 300 &&
        Math.hypot(e.clientX - finger.x0, e.clientY - finger.y0) < 8) {
      finger.x = e.clientX;
      finger.y = e.clientY;
      touch(e.timeStamp, true);
    }
    release();
  }

  function key(e) {
    if (!active() || document.activeElement !== host || e.target !== host ||
        e.altKey || e.metaKey || e.ctrlKey) return;
    const { words, lines } = getLayout();
    let i = p.word;
    const current = words[i], line = lines[current.line];
    switch (e.key) {
      case 'ArrowLeft': i = Math.max(0, i - 1); break;
      case 'ArrowRight': i = Math.min(words.length - 1, i + 1); break;
      case 'Home': i = line.w0; break;
      case 'End': i = line.w1 - 1; break;
      case 'ArrowUp':
      case 'ArrowDown': {
        const next = lines[current.line + (e.key === 'ArrowUp' ? -1 : 1)];
        goalX ??= centre(current);
        if (!next) break;
        i = next.w0;
        for (let j = i + 1; j < next.w1; j++)
          if (Math.abs(centre(words[j]) - goalX) < Math.abs(centre(words[i]) - goalX)) i = j;
        break;
      }
      default: return;
    }
    e.preventDefault();
    release();
    const w = words[i], x = centre(w);
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') goalX = x;
    p.lastMove = performance.now();
    target(x, w.y + w.h / 2, 'key', e.timeStamp, true);
    const top = host.getBoundingClientRect().top + w.y;
    const delta = top - clamp(top, 96, window.innerHeight - 96 - w.h);
    if (delta) {
      keyScroll = performance.now();
      window.scrollBy({ top: delta, behavior: calm() ? 'auto' : 'smooth' });
    }
  }

  // Native pan-y and pinch-zoom stay enabled. A touch pointer is implicitly
  // captured by its target until the browser takes it over or it ends.
  const passive = { passive: true, signal };
  host.addEventListener('pointerdown', down, passive);
  host.addEventListener('keydown', key, { signal });
  window.addEventListener('pointermove', move, passive);
  window.addEventListener('pointerup', up, passive);
  window.addEventListener('pointercancel', up, passive);
  window.addEventListener('pointerout', e => {
    if (!e.relatedTarget && e.pointerType !== 'touch' && !finger) {
      mouseX = mouseY = undefined;
      release();
    }
  }, passive);
  window.addEventListener('blur', release, { signal });
  window.addEventListener('scroll', () => {
    if (active() && p.pressing && p.source === 'mouse') mouse(p, true);
  }, passive);
  return p;
}
