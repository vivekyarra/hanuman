// Tiny DOM helpers for the app shell. User-provided strings always go in as
// text nodes (never innerHTML); `html` is reserved for our own SVG strings.

type Child = Node | string | number | null | undefined | false;
type Handler = (e: Event) => void;
export type Attrs = {
  class?: string | undefined;
  html?: string | undefined;
  style?: string | undefined;
  on?: Record<string, Handler>;
  [k: string]: unknown;
};

export const h = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs | null = null,
  ...children: Child[]
): HTMLElementTagNameMap[K] => {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') el.className = String(v);
      else if (k === 'html') el.innerHTML = String(v);
      else if (k === 'style') el.setAttribute('style', String(v));
      else if (k === 'on' && typeof v === 'object') {
        for (const [ev, fn] of Object.entries(v)) {
          if (typeof fn === 'function') el.addEventListener(ev, (e: Event) => fn(e));
        }
      } else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, String(v));
    }
  }
  append(el, ...children);
  return el;
};

export const append = (el: Element, ...children: Child[]) => {
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
};

/** Parse one of OUR svg strings into an element. */
export const svg = (markup: string, cls = ''): Element => {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  const el = t.content.firstElementChild ?? document.createElement('span');
  if (cls) el.setAttribute('class', `${el.getAttribute('class') ?? ''} ${cls}`.trim());
  return el;
};

export const clear = (el: Element) => {
  while (el.firstChild) el.removeChild(el.firstChild);
};

export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

/** Escape-proof u/name label. */
export const uName = (name: string | null | undefined) => (name ? `u/${name.replace(/^u\//, '')}` : 'a vanara');

/** Pointer "tap" that ignores the click when the pointer travelled (drag). */
export const onTap = (el: HTMLElement, fn: (e: MouseEvent) => void) => {
  el.addEventListener('click', (e) => {
    if (el.dataset.dragged === '1') return;
    fn(e);
  });
};
