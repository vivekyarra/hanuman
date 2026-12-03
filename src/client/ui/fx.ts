// Juice: count-ups, marigold bursts, painted screen wipes and toasts.
import { context, showToast } from '@devvit/web/client';
import { h, sleep } from './dom';

let reduced = false;
export const setReducedMotion = (v: boolean) => {
  reduced = v;
  document.documentElement.classList.toggle('calm', v);
};
export const isReduced = () => reduced;

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/** Animate a number into `el` using `fmt`. Resolves when done. */
export const countUp = (el: Element, to: number, fmt: (n: number) => string, ms = 900, from = 0): Promise<void> => {
  if (reduced || ms <= 0) {
    el.textContent = fmt(to);
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / ms);
      el.textContent = fmt(from + (to - from) * easeOut(t));
      if (t < 1) requestAnimationFrame(tick);
      else resolve();
    };
    requestAnimationFrame(tick);
  });
};

/** Burst of marigold petals from a point (gold medals, new bests). */
export const petalBurst = (x: number, y: number, count = 46) => {
  if (reduced) return;
  const layer = h('div', { class: 'petal-layer', 'aria-hidden': 'true' });
  document.body.append(layer);
  const H = window.innerHeight;
  let alive = 0;
  for (let i = 0; i < Math.min(count, 70); i++) {
    // gold sparks and the odd marigold-ember streak (no petals: the cinematic grade)
    const p = h('div', { class: `petal ds-spark ${i % 5 === 0 ? 'ds-spark--streak' : ''}` });
    layer.append(p);
    const ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.25;
    const v = 260 + Math.random() * 420;
    const vx = Math.cos(ang) * v;
    const vy = Math.sin(ang) * v;
    const g = 900;
    const dur = 1500 + Math.random() * 1100;
    const spin = (Math.random() - 0.5) * 1400;
    const sway = 30 + Math.random() * 40;
    const s = 0.6 + Math.random() * 0.7;
    const frames: Keyframe[] = [];
    for (let k = 0; k <= 10; k++) {
      const t = (k / 10) * (dur / 1000);
      const px = x + vx * t * 0.8 + Math.sin(t * 6 + i) * sway * (k / 10);
      const py = Math.min(H + 40, y + vy * t + 0.5 * g * t * t * 0.55);
      frames.push({
        transform: `translate(${px - 10}px, ${py - 13}px) rotate(${spin * t}deg) scale(${s}) rotateX(${(t * 540) % 360}deg)`,
        opacity: k > 7 ? 1 - (k - 7) / 3 : 1,
      });
    }
    alive++;
    p.animate(frames, { duration: dur, easing: 'linear', fill: 'forwards', delay: Math.random() * 120 }).finished.then(
      () => {
        p.remove();
        if (--alive === 0) layer.remove();
      },
      () => layer.remove(),
    );
  }
};

/** A gold coin-style "+X" that flies from one element to another. */
export const flyText = async (text: string, from: Element, to: Element, cls = 'fly-jai') => {
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  const el = h('div', { class: cls, 'aria-hidden': 'true' }, text);
  document.body.append(el);
  const x0 = a.left + a.width / 2;
  const y0 = a.top + a.height / 2;
  const x1 = b.left + b.width / 2;
  const y1 = b.top + b.height / 2;
  if (reduced) {
    el.remove();
    return;
  }
  const mx = (x0 + x1) / 2;
  const my = Math.min(y0, y1) - 70;
  const frames: Keyframe[] = [];
  for (let k = 0; k <= 12; k++) {
    const t = k / 12;
    const px = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * mx + t * t * x1;
    const py = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * my + t * t * y1;
    frames.push({ transform: `translate(${px}px, ${py}px) translate(-50%, -50%) scale(${1.2 - t * 0.5})`, opacity: t > 0.85 ? (1 - t) * 6 : 1 });
  }
  await el.animate(frames, { duration: 850, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' }).finished.catch(() => undefined);
  el.remove();
};

// ------------------------------------------------------------------ screen wipes

export type Wipe = 'curtain' | 'ink' | 'fade' | 'none';

let wipeEl: HTMLElement | null = null;
const getWipe = () => {
  if (!wipeEl) {
    wipeEl = h(
      'div',
      { class: 'ds-wipe wipe', 'aria-hidden': 'true' },
      h('div', { class: 'ds-wipe__iris' }),
      h('div', { class: 'ds-wipe__bar ds-wipe__bar--t' }),
      h('div', { class: 'ds-wipe__bar ds-wipe__bar--b' }),
      h('div', { class: 'ds-wipe__flare' }),
    );
    document.body.append(wipeEl);
  }
  return wipeEl;
};

const run = (el: Element, frames: Keyframe[], opt: KeyframeAnimationOptions) => el.animate(frames, { fill: 'forwards', ...opt }).finished.catch(() => undefined);

/**
 * Cinematic screen change. 'curtain': letterbox bars close on a gold flare,
 * then part. 'ink': a dark iris swallows the frame. 'fade': dip to black.
 * Covers in <=220 ms, runs `swap`, reveals in <=300 ms.
 */
export const transition = async (kind: Wipe, swap: () => void | Promise<void>) => {
  if (kind === 'none') {
    await swap();
    return;
  }
  const w = getWipe();
  const [iris, top, bot, flare] = Array.from(w.children);
  if (!iris || !top || !bot || !flare) {
    await swap();
    return;
  }
  w.style.display = 'block';
  const k = reduced ? 'fade' : kind;
  if (k === 'curtain') {
    const close: KeyframeAnimationOptions = { duration: 220, easing: 'cubic-bezier(.7,0,.84,0)' };
    await Promise.all([
      run(top, [{ transform: 'translateY(-101%)' }, { transform: 'translateY(0)' }], close),
      run(bot, [{ transform: 'translateY(101%)' }, { transform: 'translateY(0)' }], close),
      run(flare, [{ opacity: 0, transform: 'scaleX(.1)' }, { opacity: 1, transform: 'scaleX(1)' }], { duration: 200, easing: 'cubic-bezier(.16,1,.3,1)', delay: 60 }),
    ]);
    await swap();
    await sleep(40);
    const open: KeyframeAnimationOptions = { duration: 300, easing: 'cubic-bezier(.16,1,.3,1)' };
    await Promise.all([
      run(top, [{ transform: 'translateY(0)' }, { transform: 'translateY(-101%)' }], open),
      run(bot, [{ transform: 'translateY(0)' }, { transform: 'translateY(101%)' }], open),
      run(flare, [{ opacity: 1, transform: 'scaleX(1)' }, { opacity: 0, transform: 'scaleX(1.4)' }], { duration: 220 }),
    ]);
  } else if (k === 'ink') {
    await run(
      iris,
      [
        { opacity: 1, clipPath: 'circle(0% at 50% 50%)' },
        { opacity: 1, clipPath: 'circle(76% at 50% 50%)' },
      ],
      { duration: 210, easing: 'cubic-bezier(.7,0,.84,0)' },
    );
    await swap();
    await sleep(30);
    await run(
      iris,
      [
        { opacity: 1, clipPath: 'circle(76% at 50% 50%)' },
        { opacity: 0, clipPath: 'circle(76% at 50% 50%)' },
      ],
      { duration: 260, easing: 'ease-out' },
    );
  } else {
    await run(iris, [{ opacity: 0, clipPath: 'none' }, { opacity: 1, clipPath: 'none' }], { duration: 120 });
    await swap();
    await run(iris, [{ opacity: 1, clipPath: 'none' }, { opacity: 0, clipPath: 'none' }], { duration: 160 });
  }
  w.style.display = 'none';
};

// ------------------------------------------------------------------ toasts

const inReddit = (): boolean => {
  try {
    return !!context && typeof context.postId === 'string';
  } catch {
    return false;
  }
};

/** Reddit toast inside Reddit; a painted DOM toast in the dev harness. */
export const toast = (text: string) => {
  if (inReddit()) {
    try {
      showToast(text);
      return;
    } catch {
      /* fall through */
    }
  }
  let host = document.querySelector('.ds-toast-host');
  if (!host) {
    host = h('div', { class: 'ds-toast-host', role: 'status', 'aria-live': 'polite' });
    document.body.append(host);
  }
  const bad = /could not|can't|cannot|fail|try again|log in|needs a connection/i.test(text);
  const el = h('div', { class: `ds-toast toast ${bad ? 'ds-toast--error' : ''}` }, h('span', { html: bad ? TOAST_BAD : TOAST_OK, style: 'display:inline-flex' }), h('span', null, text));
  host.append(el);
  void el
    .animate(
      [
        { transform: 'translateY(16px) scale(.98)', opacity: 0 },
        { transform: 'translateY(0) scale(1)', opacity: 1, offset: 0.08 },
        { transform: 'translateY(0) scale(1)', opacity: 1, offset: 0.9 },
        { transform: 'translateY(6px)', opacity: 0 },
      ],
      { duration: 3000, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' },
    )
    .finished.then(
      () => el.remove(),
      () => el.remove(),
    );
};

const TOAST_OK = "<svg viewBox='0 0 24 24' width='18' height='18' fill='none' stroke='currentColor' stroke-width='1.8' stroke-linejoin='round' aria-hidden='true'><path d='M12 3c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7z'/></svg>";
const TOAST_BAD = "<svg viewBox='0 0 24 24' width='18' height='18' fill='none' stroke='currentColor' stroke-width='1.8' stroke-linecap='round' aria-hidden='true'><circle cx='12' cy='12' r='8.5'/><path d='M12 7.5v5.5M12 16.5v.5'/></svg>";

/** Springy press feedback for any painted button. */
export const press = (el: HTMLElement) => {
  if (reduced) return;
  el.animate(
    [{ transform: 'scale(1)' }, { transform: 'scale(.92)', offset: 0.25 }, { transform: 'scale(1.06)', offset: 0.6 }, { transform: 'scale(1)' }],
    { duration: 380, easing: 'ease-out' },
  );
};
