// Animated "How to play": a modal of pages, each a short looping scene built
// from the game's own board markup and CSS, plus a few lines of text.
// Shared by the siwi.li games (copied, not imported) – keep the copies in sync.
//
// createTutorial({ pages, button }) → { open(i), close(), isOpen() }
//   pages: [{ title, text (HTML), scene(stage) → frame(t) | undefined }]
//   scene builds DOM into `stage` and may return a frame callback that gets
//   the seconds since the page was shown on every animation frame.
// The `?` key opens it; while open it swallows all keys (game shortcuts stay
// quiet), ←/→ turn pages, Esc closes.
import { t } from './i18n.js';

export const el = (tag, cls = '', parent = null, html = '') => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  if (parent) parent.append(e);
  return e;
};

// Steps of a looping script: durations in seconds; render(i) runs whenever the
// step changes (also after wrapping), so it must set the whole scene for step i.
// With { ptr, tap }: tap(i) names the element whose tap *produces* step i (an
// element, or [element, { long, right }], or null). The pointer glides there
// `lead` seconds before step i starts and taps exactly when the board changes.
export function steps(durations, render, { ptr = null, tap = null, lead = 0.45 } = {}) {
  const total = durations.reduce((a, b) => a + b, 0);
  const n = durations.length;
  const target = i => {
    const v = tap?.(i);
    return Array.isArray(v) ? v : v ? [v, {}] : null;
  };
  let last = -1;
  let aimed = -1;
  return t => {
    let k = t % total;
    let i = 0;
    while (i < n - 1 && k >= durations[i]) k -= durations[i++];
    if (i !== last) {
      last = i;
      render(i);
      if (ptr) {
        const now = target(i);
        if (now) ptr.to(now[0], { press: true, ...now[1] });
        else if (!target((i + 1) % n)) ptr.hide();
      }
    }
    // Move ahead to the next tap so the finger arrives before the change.
    const next = (i + 1) % n;
    const left = durations[i] - k;
    if (ptr && aimed !== next && left <= Math.max(lead, 0) && last === i) {
      aimed = next;
      const nt = target(next);
      if (nt) ptr.to(nt[0]);
    }
    if (aimed === i) aimed = -1;
  };
}

// A fingertip that glides to elements in the stage and taps them.
export function pointer(stage) {
  const p = el('div', 'tut-pointer', stage);
  p.hidden = true;
  return {
    to(target, { press = false, long = false, right = false } = {}) {
      if (!target) { p.hidden = true; return; }
      const s = stage.getBoundingClientRect();
      const r = target.getBoundingClientRect();
      p.hidden = false;
      p.style.left = `${r.left - s.left + r.width / 2}px`;
      p.style.top = `${r.top - s.top + r.height / 2}px`;
      p.classList.remove('press', 'long', 'right');
      if (press || long || right) {
        void p.offsetWidth; // restart the tap animation
        p.classList.add('press');
        if (long) p.classList.add('long');
        if (right) p.classList.add('right');
      }
    },
    hide() { p.hidden = true; },
    el: p,
  };
}

export function caption(stage, text = '') {
  const c = el('div', 'tut-caption', stage);
  c.textContent = text;
  return { set(t) { c.textContent = t; }, el: c };
}

// A row of pills (game modes, options); set(i) highlights one, set(-1) none.
export function chips(stage, labels, cls = '') {
  const row = el('div', `tut-chips ${cls}`.trim(), stage);
  const items = labels.map(l => el('span', 'tut-chip', row, l));
  return { set(i) { items.forEach((c, k) => c.classList.toggle('on', k === i)); }, items, el: row };
}

// A keycap that pops when a key is "pressed": press('Enter').
export function keycap(stage) {
  const k = el('kbd', 'tut-key', stage);
  k.hidden = true;
  return {
    press(label) {
      if (!label) { k.classList.add('idle'); return; }
      k.hidden = false;
      k.classList.remove('idle');
      k.textContent = label;
      k.classList.remove('pop');
      void k.offsetWidth;
      k.classList.add('pop');
    },
    el: k,
  };
}

const typing = t => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

export function createTutorial({ pages, button = null, onOpen = null, onClose = null }) {
  const overlay = el('div', 'tut-overlay');
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="tut-box" role="dialog" aria-modal="true" aria-labelledby="tutTitle">
      <button type="button" class="tut-close" aria-label="${t('Close')}" title="${t('Close (Esc)')}">&times;</button>
      <div class="tut-kicker">${t('How to play')} <span class="tut-step"></span></div>
      <div class="tut-stage" aria-hidden="true"></div>
      <div class="tut-title" id="tutTitle"></div>
      <div class="tut-text"></div>
      <div class="tut-dots"></div>
      <div class="tut-actions">
        <button type="button" class="tut-prev">${t('Back')}</button>
        <button type="button" class="btn-accent tut-next">${t('Next')}</button>
      </div>
    </div>`;
  document.body.append(overlay);
  const q = s => overlay.querySelector(s);
  const stage = q('.tut-stage');
  const prev = q('.tut-prev');
  const next = q('.tut-next');
  let page = 0;
  let frame = null;
  let start = 0;
  let raf = 0;
  let lastFocus = null;

  function show(i) {
    page = Math.max(0, Math.min(pages.length - 1, i));
    const p = pages[page];
    stage.replaceChildren();
    stage.className = `tut-stage${p.stageClass ? ` ${p.stageClass}` : ''}`;
    frame = null;
    q('.tut-title').textContent = p.title;
    q('.tut-text').innerHTML = p.text;
    q('.tut-step').textContent = `${page + 1} / ${pages.length}`;
    prev.disabled = page === 0;
    next.textContent = page === pages.length - 1 ? t('Got it') : t('Next');
    const dots = q('.tut-dots');
    dots.replaceChildren();
    pages.forEach((pg, k) => {
      const d = el('button', `tut-dot${k === page ? ' on' : ''}`, dots);
      d.type = 'button';
      d.title = pg.title;
      d.setAttribute('aria-label', pg.title);
      d.addEventListener('click', () => show(k));
    });
    // Build after layout so pointer positions are measurable.
    requestAnimationFrame(() => {
      if (overlay.hidden || pages[page] !== p) return;
      frame = p.scene?.(stage) || null;
      start = performance.now();
    });
  }

  function tick(now) {
    if (overlay.hidden) return;
    try { frame?.((now - start) / 1000); } catch (err) { frame = null; console.error(err); }
    raf = requestAnimationFrame(tick);
  }

  function open(i = 0) {
    if (!overlay.hidden) return;
    lastFocus = document.activeElement;
    overlay.hidden = false;
    show(i);
    next.focus();
    raf = requestAnimationFrame(tick);
    onOpen?.();
  }

  function close() {
    if (overlay.hidden) return;
    overlay.hidden = true;
    cancelAnimationFrame(raf);
    stage.replaceChildren();
    frame = null;
    lastFocus?.focus?.();
    onClose?.();
  }

  prev.addEventListener('click', () => show(page - 1));
  next.addEventListener('click', () => (page === pages.length - 1 ? close() : show(page + 1)));
  q('.tut-close').addEventListener('click', close);
  overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
  if (button) button.addEventListener('click', e => { e.currentTarget.blur(); open(); });

  window.addEventListener('keydown', e => {
    if (overlay.hidden) {
      if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey && !typing(e.target)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        open();
      }
      return;
    }
    e.stopImmediatePropagation();
    if (e.key === 'ArrowRight') { e.preventDefault(); show(page + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); show(page - 1); }
    else if (e.key === 'Escape' || e.key === '?') { e.preventDefault(); close(); }
    else if (e.key === 'Tab') {
      // keep focus inside the dialog
      const f = [...overlay.querySelectorAll('button:not(:disabled)')];
      const i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length]?.focus();
    }
  }, true);

  return { open, close, isOpen: () => !overlay.hidden };
}
