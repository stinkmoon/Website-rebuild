// Reads the statement aloud, only after a press, and only until it is stopped.
// Nothing is remembered and no sound is fetched before that. The recording
// was made beforehand with Kokoro-82M (github.com/hexgrad/kokoro, Apache 2.0),
// voice am_michael.
// The .json file holds, for each spoken word, the letters before it and its second.
// If the statement ever changes, both files must be made again.
const base = new URL('../../a/statement/for-the-eye', import.meta.url).href;
const SILENCE = 'data:audio/wav;base64,UklGRnQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YVAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';

export function createAloud(host, { getLayout, getPoint, plain, calm, onchange, onplace }) {
  const button = Object.assign(document.createElement('button'), {
    className: 'plain focus-toggle focus-aloud', type: 'button'
  });
  const events = new AbortController(), { signal } = events;
  let file, audio, times, on = false, pending = false, known, before, shown, moved = -Infinity, turn = 0;

  function label(text) {
    const short = innerWidth < 350;
    button.textContent = text || (on ? (short ? 'Stop' : 'Stop reading') : (short ? 'Aloud' : 'Read aloud'));
    button.setAttribute('aria-label', text || (on ? 'Stop reading' : 'Read aloud, by an AI voice'));
    onplace();
  }

  // Letters up to every character, whatever the line breaks are now.
  function letters() {
    const layout = getLayout();
    if (known !== layout) {
      known = layout;
      before = [0];
      for (const { c } of layout.chars) before.push(before.at(-1) + (c.trim() ? c.length : 0));
    }
    return before;
  }

  function lineNow() {
    const { lines } = getLayout(), count = letters(), marks = times.marks;
    const now = audio.currentTime + .15;
    let lo = 0, hi = marks.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (marks[mid][1] <= now) lo = mid; else hi = mid - 1;
    }
    const i = lines.findIndex(l => count[l.c1] > marks[lo][0]);
    return i < 0 ? lines.length - 1 : i;
  }

  const secondOf = count => (times.marks.find(m => m[0] >= count) || times.marks.at(-1))[1];
  function seekLine(i) {
    audio.currentTime = i ? Math.max(0, secondOf(letters()[getLayout().lines[i].c0]) - .06) : 0;
    shown = undefined;
    onchange();
  }

  function follow() {
    if (!on || !times || audio.paused) return;
    const i = lineNow();
    if (i !== shown) {
      shown = i;
      const y = host.getBoundingClientRect().top + getLayout().lines[i].cy;
      // Leave the page alone while the visitor is moving it.
      if (performance.now() - moved > 3000 && (y < innerHeight * .2 || y > innerHeight * .6))
        window.scrollBy({ top: y - innerHeight * .4, behavior: calm() ? 'auto' : 'smooth' });
    }
    onchange();
  }

  function stop(text) {
    turn++;
    pending = false;
    const was = on;
    on = false;
    audio?.pause();
    shown = undefined;
    if (was || text) { label(text); onchange(); }
  }

  async function fetchOk(kind) {
    const r = await fetch(base + kind);
    if (!r.ok) throw new Error('The recording did not load.');
    return r;
  }

  async function play() {
    const mine = ++turn;
    on = pending = true;
    label();
    try {
      if (!audio) {
        audio = new Audio();
        audio.addEventListener('timeupdate', follow);
        audio.addEventListener('ended', () => { if (!pending) stop(); });
        // Headphones, a call or the lock screen can pause it too.
        audio.addEventListener('pause', () => { if (on && !pending && !audio.ended) stop(); });
      }
      // Phones let a sound start only inside the press, so play a moment of
      // silence now. The recording is then loaded whole, to be able to skip.
      audio.src = SILENCE;
      audio.play().catch(() => {});
      times ||= await (await fetchOk('.json')).json();
      if (letters().at(-1) !== times.letters) throw new Error('The recording is of another text.');
      file ||= URL.createObjectURL(await (await fetchOk('.mp3')).blob());
      if (mine !== turn) return;
      audio.src = file;
      await new Promise((ready, no) => {
        audio.addEventListener('loadedmetadata', ready, { once: true });
        audio.addEventListener('error', () => no(audio.error || new Error('No sound.')), { once: true });
        audio.load();
      });
      if (mine !== turn) return;
      here();
      await audio.play();
      if (mine !== turn) return;
      pending = false;
      follow();
    } catch (error) {
      if (mine !== turn) return;
      pending = false;
      console.warn('Reading aloud did not start.', error);
      stop('Could not play');
    }
  }

  // Begin at the top, unless the visitor has already read further down.
  function here() {
    const { words } = getLayout(), i = words[getPoint().word].line;
    seekLine(i > 2 ? i : 0);
  }

  button.addEventListener('click', () => on ? stop() : play(), { signal });
  host.addEventListener('click', e => {
    if (!on || !times || pending || plain() || e.target.closest('button')) return;
    const y = e.clientY - host.getBoundingClientRect().top;
    const { lines } = getLayout();
    seekLine(lines.reduce((a, l, i) => Math.abs(l.cy - y) < Math.abs(lines[a].cy - y) ? i : a, 0));
  }, { signal });
  host.addEventListener('keydown', e => {
    if (!on) return;
    if (e.key === 'Escape') return stop();
    if (e.target !== host || !times || pending || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    setTimeout(() => { if (on && !pending) seekLine(getLayout().words[getPoint().word].line); });
  }, { signal });
  for (const type of ['wheel', 'touchmove'])
    window.addEventListener(type, () => { moved = performance.now(); }, { passive: true, signal });

  label();
  return {
    button, stop, label,
    // The line being spoken, or undefined when the visitor is in charge.
    line: () => on && times && !pending ? lineNow() : undefined,
    destroy() {
      stop();
      events.abort();
      button.remove();
      if (file) URL.revokeObjectURL(file);
    }
  };
}
