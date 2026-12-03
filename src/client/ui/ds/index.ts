// Design-system primitives for every DOM screen (buttons, panels, chips,
// progress, tabs, modals, skeletons, key art, haptics). Styles: ds/*.css.
// New screens (Trials, chapter select, …) should build from these.
import { h, type Attrs } from '../dom';
import { isReduced } from '../fx';
import { sfx } from '../sound';
import { icon, type IconName } from './icons';

export { icon, type IconName } from './icons';

// ------------------------------------------------------------------ haptics

export type Haptic = 'light' | 'medium' | 'heavy' | 'success' | 'error';
const PATTERN: Record<Haptic, number | number[]> = { light: 8, medium: 16, heavy: 28, success: [10, 40, 18], error: [24, 50, 24] };

/** Vibration where the platform allows it; silent no-op elsewhere / in calm mode. */
export const haptic = (kind: Haptic = 'light') => {
  if (isReduced()) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(PATTERN[kind]);
  } catch {
    /* not allowed in this frame */
  }
};

/** The shared "press" feedback: tap sound + light haptic + a tiny release pop. */
export const feedback = (el: HTMLElement, sound: 'tap' | 'none' = 'tap') => {
  sfx.unlock();
  if (sound === 'tap') sfx.play('tap');
  haptic('light');
  if (isReduced()) return;
  try {
    el.animate([{ transform: 'scale(.96)' }, { transform: 'scale(1.03)', offset: 0.55 }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' });
  } catch {
    /* no WAAPI */
  }
};

// ------------------------------------------------------------------ buttons

export type ButtonKind = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'xl';
export type ButtonOpts = {
  kind?: ButtonKind;
  size?: ButtonSize;
  icon?: IconName | string;
  /** raw svg markup instead of a named icon */
  iconSvg?: string;
  sub?: string;
  cls?: string;
  aria?: string;
  block?: boolean;
  sheen?: boolean;
  disabled?: boolean;
  sound?: 'tap' | 'none';
};

export const button = (label: string | Node, onClick: (e: MouseEvent, el: HTMLButtonElement) => void, o: ButtonOpts = {}): HTMLButtonElement => {
  const cls = [
    'ds-btn',
    `ds-btn--${o.kind ?? 'secondary'}`,
    o.size && o.size !== 'md' ? `ds-btn--${o.size}` : '',
    o.block ? 'ds-btn--block' : '',
    o.sheen ? 'ds-btn--sheen' : '',
    o.cls ?? '',
  ]
    .filter(Boolean)
    .join(' ');
  const ico = o.iconSvg ?? (o.icon ? icon(o.icon) : null);
  const b = h(
    'button',
    { type: 'button', class: cls, 'aria-label': o.aria, disabled: o.disabled },
    ico ? h('span', { class: 'ds-btn__ico', html: ico }) : null,
    typeof label === 'string'
      ? label
        ? h('span', { class: 'ds-btn__label btn-label' }, label, o.sub ? h('span', { class: 'ds-btn__sub' }, o.sub) : null)
        : null
      : label,
  );
  b.addEventListener('click', (e) => {
    if (b.disabled) return;
    feedback(b, o.sound ?? 'tap');
    onClick(e, b);
  });
  return b;
};

export const iconButton = (name: IconName | string, aria: string, onClick: (e: MouseEvent, el: HTMLButtonElement) => void, cls = ''): HTMLButtonElement => {
  const b = h('button', { type: 'button', class: `ds-icon-btn ${cls}`.trim(), 'aria-label': aria, title: aria, html: icon(name) });
  b.addEventListener('click', (e) => {
    feedback(b);
    onClick(e, b);
  });
  return b;
};

/** Mark a button as finished (e.g. "Shared ✓"). */
export const setDone = (b: HTMLButtonElement, label: string) => {
  b.classList.add('is-done', 'done');
  b.disabled = true;
  const l = b.querySelector('.ds-btn__label, .btn-label');
  if (l) l.textContent = label;
  const i = b.querySelector('.ds-btn__ico');
  if (i) i.innerHTML = icon('check');
};

// ------------------------------------------------------------------ chips, progress, stars

export const chip = (content: (Node | string | null)[], o: { tone?: 'gold' | 'jade' | 'blood' | undefined; icon?: IconName | undefined; cls?: string | undefined; title?: string | undefined } = {}) =>
  h(
    'span',
    { class: `ds-chip ${o.tone ? `ds-chip--${o.tone}` : ''} ${o.cls ?? ''}`.trim(), title: o.title },
    o.icon ? h('span', { html: icon(o.icon, 15), style: 'display:inline-flex' }) : null,
    ...content,
  );

export const progress = (frac: number, o: { tone?: 'jade'; label?: string; cls?: string } = {}) => {
  const fill = h('span', { class: 'ds-progress__fill' });
  const el = h(
    'div',
    { class: `ds-progress ${o.tone ? `ds-progress--${o.tone}` : ''} ${o.cls ?? ''}`.trim(), role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-label': o.label },
    fill,
  );
  const set = (f: number) => {
    const p = Math.round(Math.max(0, Math.min(1, f)) * 100);
    fill.style.width = `${p}%`;
    el.setAttribute('aria-valuenow', String(p));
  };
  set(frac);
  return { el, set };
};

/** 0–3 stars (gold = 3, silver = 2, bronze = 1). */
export const stars = (n: number, size = 16, cls = '') =>
  h(
    'span',
    { class: `ds-stars ${cls}`.trim(), role: 'img', 'aria-label': `${n} of 3 stars` },
    ...[0, 1, 2].map((i) => h('span', { class: `ds-star ${i < n ? 'on' : ''}`, html: icon('star', size) })),
  );

export const medalStars = (m: 'gold' | 'silver' | 'bronze' | null | undefined) => (m === 'gold' ? 3 : m === 'silver' ? 2 : m === 'bronze' ? 1 : 0);

// ------------------------------------------------------------------ panels, tabs, skeletons

export const panel = (attrs: Attrs & { variant?: ('ornate' | 'glass' | 'gilt' | 'ink')[] }, ...children: (Node | string | null)[]) => {
  const { variant, class: c, ...rest } = attrs;
  const v = (variant ?? []).map((x) => `ds-panel--${x}`).join(' ');
  return h('div', { ...rest, class: `ds-panel ${v} ${typeof c === 'string' ? c : ''}`.trim() }, ...children);
};

export const tabs = (items: { id: string; label: string }[], active: string, onChange: (id: string) => void) => {
  const el = h('div', { class: 'ds-tabs', role: 'tablist' });
  const btns = items.map((it) => {
    const b = h('button', { type: 'button', class: 'ds-tab', role: 'tab', 'aria-selected': it.id === active ? 'true' : 'false', id: `tab-${it.id}` }, it.label);
    b.addEventListener('click', () => {
      for (const o of btns) o.setAttribute('aria-selected', o === b ? 'true' : 'false');
      feedback(b);
      onChange(it.id);
    });
    el.append(b);
    return b;
  });
  return el;
};

export const skeleton = (w: string, hgt: string, cls = '') => h('span', { class: `ds-skel ${cls}`.trim(), style: `width:${w};height:${hgt}`, 'aria-hidden': 'true' });

// ------------------------------------------------------------------ modal / sheet

export type ModalHandle = { el: HTMLElement; panel: HTMLElement; close(): void };

export const modal = (
  host: HTMLElement,
  o: { title?: string; label: string; sheet?: boolean; cls?: string; onClose?: () => void; dismissable?: boolean },
  ...children: (Node | string | null)[]
): ModalHandle => {
  const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const scrim = h('div', { class: 'ds-modal__scrim' });
  const pnl = panel(
    { variant: ['ornate', 'gilt'], class: `ds-modal__panel ${o.cls ?? ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': o.label, tabindex: '-1' },
    o.title ? h('h2', { class: 'ds-modal__title' }, o.title) : null,
    ...children,
  );
  const el = h('div', { class: `ds-modal ${o.sheet ? 'ds-modal--sheet' : ''}` }, scrim, pnl);
  let closed = false;
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      close();
    }
  };
  const close = () => {
    if (closed) return;
    closed = true;
    el.classList.remove('is-open');
    document.removeEventListener('keydown', onKey, true);
    setTimeout(() => el.remove(), isReduced() ? 0 : 320);
    prevFocus?.focus?.();
    o.onClose?.();
  };
  if (o.dismissable !== false) {
    scrim.addEventListener('click', close);
    pnl.append(iconButton('close', `Close ${o.label}`, close, 'ds-modal__close'));
  }
  document.addEventListener('keydown', onKey, true);
  host.append(el);
  requestAnimationFrame(() => {
    el.classList.add('is-open');
    pnl.focus({ preventScroll: true });
  });
  return { el, panel: pnl, close };
};

// ------------------------------------------------------------------ key art

export type KeyArt = 'hero' | 'leap' | 'vigil';
const ART: Record<KeyArt, string> = { hero: 'art/key-hero.webp', leap: 'art/key-leap.webp', vigil: 'art/key-vigil.webp' };

/** Absolute URL for a public/ asset (works on Reddit's webview and locally). */
export const assetUrl = (p: string) => {
  try {
    return new URL(p, document.baseURI).href;
  } catch {
    return `/${p}`;
  }
};

/** Full-bleed film-graded key art with god-rays and drifting embers. */
export const keyArt = (which: KeyArt, o: { embers?: number; rays?: boolean; position?: string; cls?: string } = {}) => {
  const img = h('img', { src: assetUrl(ART[which]), alt: '', decoding: 'async', draggable: 'false', style: o.position ? `object-position:${o.position}` : undefined });
  const el = h('div', { class: `ds-keyart ds-keyart--${which} ${o.cls ?? ''}`.trim(), 'aria-hidden': 'true' }, img);
  const done = () => el.classList.add('is-loaded');
  if (img.complete && img.naturalWidth) done();
  else {
    img.addEventListener('load', done, { once: true });
    img.addEventListener('error', () => el.classList.add('is-missing'), { once: true });
  }
  if (o.rays !== false) el.append(h('div', { class: 'ds-keyart__rays' }));
  const n = o.embers ?? 14;
  if (n > 0) el.append(embers(n));
  return el;
};

export const embers = (n: number) => {
  const host = h('div', { class: 'ds-embers' });
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < n; i++) {
    host.append(
      h('i', {
        style: `left:${Math.round(rnd() * 100)}%;--d:${(7 + rnd() * 8).toFixed(1)}s;--delay:${(-rnd() * 12).toFixed(1)}s;--dx:${Math.round((rnd() - 0.3) * 120)}px;--s:${(0.5 + rnd()).toFixed(2)}`,
      }),
    );
  }
  return host;
};
