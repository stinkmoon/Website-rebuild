// The whole statement on the For the Eye page stands in braille, and five lines at a time turn into print where you
// read. The page's own text is never split or changed: a canvas with the dots lies over it and opens where the print
// shows, so screen readers, search and copying always have the words. If anything fails, the plain text is there.
import { measure } from './lines.js';
import { createPoint } from './point.js';
import { createInk } from './ink.js';
import { createAloud } from './aloud.js';

const LINES = 5;
const HINT = 'On screen this statement stands in braille dots with five lines in print. Scrolling, pointing or the arrow keys choose the lines. The button Read in print shows the whole statement.';
const matches = q => matchMedia(q);
let last = null;

export function statement(host) {
  last?.();
  const reduced = matches('(prefers-reduced-motion: reduce)'), contrast = matches('(prefers-contrast: more)'), forced = matches('(forced-colors: active)');
  const calm = () => reduced.matches, events = new AbortController(), { signal } = events;
  const heading = host.querySelector('h2');
  const toggle = Object.assign(document.createElement('button'), { className: 'plain focus-toggle', type: 'button' });
  const hint = Object.assign(document.createElement('span'), { id: 'focus-hint', className: 'sr', textContent: HINT });
  // Two fonts can wrap into the same number of lines. Observe a short
  // independent run as well, in case the paragraph boxes do not resize.
  const gauge = Object.assign(document.createElement('span'), { className: 'focus-gauge' });
  gauge.setAttribute('aria-hidden', 'true');
  const ink = createInk(LINES), shown = () => host.getClientRects().length > 0;
  let plain = contrast.matches, aloud, layout, point, running = false, observer, density, resizeTimer, raf = 0, over = false;

  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
    if (running) ink.stop();
    point?.destroy();
    running = false;
    point = undefined;
  }

  // Back to the plain statement, as the page made it.
  function detach() {
    stop();
    clearTimeout(resizeTimer);
    aloud?.stop();
    aloud?.button.remove();
    host.classList.remove('focus-on', 'focus-stale', 'focus-host');
    host.removeAttribute('tabindex');
    host.removeAttribute('aria-describedby');
    for (const key of ['em', 'toggle-x', 'toggle-y', 'aloud-x']) host.style.removeProperty('--focus-' + key);
    for (const el of [toggle, gauge, hint, ...host.querySelectorAll('.focus-dots')]) el.remove();
    layout = undefined;
  }

  function destroy() {
    if (over) return;
    over = true;
    events.abort();
    observer?.disconnect();
    detach();
    aloud?.destroy();
    if (last === destroy) last = null;
  }

  function guard(fn) {
    return (...args) => {
      if (over) return;
      try { return fn(...args); } catch (error) {
        destroy();
        console.warn('Statement shown in plain text.', error);
      }
    };
  }

  function place() {
    const r = document.createRange();
    r.selectNodeContents(heading);
    host.style.setProperty('--focus-em', layout.em + 'px');
    host.style.setProperty('--focus-toggle-x', r.getBoundingClientRect().width + 22 + 'px');
    host.style.setProperty('--focus-toggle-y', heading.offsetTop + (heading.offsetHeight - 44) / 2 + 'px');
    placeAloud();
  }
  function placeAloud() {
    if (aloud?.button.isConnected) host.style.setProperty('--focus-aloud-x', toggle.offsetLeft + toggle.offsetWidth + 10 + 'px');
  }

  function control() {
    toggle.textContent = plain ? 'Back to dots' : 'Read in print';
    host.classList.toggle('focus-on', !plain);
    if (plain) {
      host.removeAttribute('tabindex');
      host.removeAttribute('aria-describedby');
      hint.remove();
    } else {
      host.tabIndex = 0;
      toggle.after(hint);
      host.setAttribute('aria-describedby', hint.id);
    }
    if (!aloud.button.isConnected) toggle.after(aloud.button);
    aloud.label();
  }

  const render = guard(now => {
    raf = 0;
    if (!running || document.hidden || !shown()) return;
    const moving = point.tick(now), again = ink.frame(now);
    if (again || moving) request();
  });
  function request() {
    if (!raf && running && !document.hidden) raf = requestAnimationFrame(render);
  }

  function mount(char) {
    stop();
    clearTimeout(resizeTimer);
    if (forced.matches) return detach();
    host.classList.add('focus-host');
    if (!toggle.isConnected) heading.after(toggle);
    if (!gauge.isConnected) host.append(gauge);
    layout = measure(host);
    control();
    place();
    const { em, lines, text, words } = layout;
    point = createPoint(host, () => layout, { liftTouch: em * 2.4, engage: 'intent', calm });
    // Use the character index, since a line may split a word at a dash.
    const word = char !== undefined && words.find(w => w.c0 <= char && w.c1 > char);
    if (word) point.set(word.x + word.w / 2, word.y + word.h / 2, false);
    else point.set(text.x0 + 1.5 * em, lines[0].cy, false);
    point.onchange = request;
    running = true;
    ink.start({ host, layout, point, calm, request, plain, restoring: !!word, spoken: aloud.line });
    if (ink.frame(performance.now())) request();
    host.classList.remove('focus-stale');
  }

  function setPlain(on) {
    plain = on;
    if (!running) return;
    control();
    ink.setPlain(on);
    if (calm()) ink.frame(performance.now());
    request();
  }

  const rebuild = guard(() => {
    if (!running || !shown()) return;
    const { c0 } = layout.words[point.word];
    host.classList.add('focus-stale');
    mount(c0);
  });
  // The wall hides this page, and another series replaces it. Neither may go on talking.
  const changed = guard(() => {
    if (!host.isConnected) return destroy();
    if (!shown()) return aloud.stop();
    if (!running) return;
    if (measure(host).key === layout.key) {
      host.classList.remove('focus-stale');
      clearTimeout(resizeTimer);
      place();
      return request();
    }
    if (!plain) host.classList.add('focus-stale');
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(rebuild, 150);
  });
  function watchDensity() {
    density = matchMedia('(resolution: ' + devicePixelRatio + 'dppx)');
    density.addEventListener('change', () => { watchDensity(); changed(); }, { once: true, signal });
  }

  last = destroy;
  guard(() => {
    aloud = createAloud(host, { getLayout: () => layout, getPoint: () => point, plain: () => plain, calm, onchange: request, onplace: placeAloud });
    toggle.addEventListener('click', guard(() => setPlain(!plain)), { signal });
    window.addEventListener('scroll', request, { passive: true, signal });
    window.addEventListener('resize', request, { passive: true, signal });
    document.addEventListener('visibilitychange', () => {
      if (running) ink.pause();
      if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else request();
    }, { signal });
    forced.addEventListener('change', guard(() => mount()), { signal });
    contrast.addEventListener('change', guard(() => setPlain(contrast.matches)), { signal });
    reduced.addEventListener('change', request, { signal });
    watchDensity();
    mount();
    observer = new ResizeObserver(changed);
    for (const el of [host, gauge, ...host.querySelectorAll('p')]) observer.observe(el);
    document.fonts.addEventListener('loadingdone', changed, { signal });
  })();
}
