// One-shot story motion: a panel's actions are SVG groups with CSS keyframe
// animations that start when the panel is shown (each with its own delay),
// so every panel plays as a tiny timeline. The drawn pose is always the END
// state: with reduced motion the actions jump straight to it.
import { n } from './core';

/** k = action (keyframes in anim.css), t = start (s), d = duration (s),
 *  o = pivot in the group's own coordinates, v = parameters, e = easing */
export type Act = { k: ActKind; t?: number; d?: number; o?: readonly [number, number]; v?: Partial<Record<ActVar, number>>; e?: Ease };
export type ActKind = 'in' | 'out' | 'fl' | 'from' | 'to' | 'arc' | 'pulse' | 'hop' | 'shake';
type ActVar = 'dx' | 'dy' | 'hy' | 'dr' | 'ds' | 'o0' | 'o1';
type Ease = 'in' | 'out' | 'lin' | 'back';

const UNIT: Record<ActVar, string> = { dx: 'px', dy: 'px', hy: 'px', dr: 'deg', ds: '', o0: '', o1: '' };
const EASE: Record<Ease, string> = { in: 'cubic-bezier(.55,0,1,.45)', out: 'cubic-bezier(0,.55,.45,1)', lin: 'linear', back: 'cubic-bezier(.34,1.56,.64,1)' };

/** wrap `inner` in a one-shot animated group */
export const act = (inner: string, a: Act) => {
  let st = `animation-duration:${n(a.d ?? 1)}s;animation-delay:${n(a.t ?? 0)}s`;
  if (a.o) st += `;transform-origin:${n(a.o[0])}px ${n(a.o[1])}px`;
  if (a.e) st += `;animation-timing-function:${EASE[a.e]}`;
  for (const [key, val] of Object.entries(a.v ?? {})) st += `;--${key}:${n(val as number)}${UNIT[key as ActVar]}`;
  return `<g class="hl-act hl-a-${a.k}" style="${st}">${inner}</g>`;
};

/** several actions on one group (the first listed is innermost) */
export const acts = (inner: string, list: readonly Act[] = []) => list.reduce((s, a) => act(s, a), inner);

/** appears at t (fading in over d) and stays */
export const show = (inner: string, t: number, d = 0.4) => act(inner, { k: 'in', t, d });
/** visible until t, then fades out over d */
export const hide = (inner: string, t: number, d = 0.4) => act(inner, { k: 'out', t, d });
/** visible only between t0 and t1 */
export const during = (inner: string, t0: number, t1: number, f = 0.3) => hide(show(inner, t0, f), t1, f);

/** a spray of glowing droplets bursting from (x, y) at t */
export const burst = (x: number, y: number, t: number, count: number, reach: number, colors: readonly string[], seed = 1) => {
  let out = '';
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + r() * 0.5;
    const dist = reach * (0.5 + r() * 0.6);
    const rad = 1 + r() * 2.2;
    // drawn at the end of its flight; it starts at the source and fades
    const dot = `<circle cx="${n(x + Math.cos(a) * dist)}" cy="${n(y + Math.sin(a) * dist + dist * 0.25)}" r="${n(rad)}" fill="${colors[i % colors.length]}"/>`;
    out += act(act(dot, { k: 'from', t, d: 0.9, e: 'out', v: { dx: -Math.cos(a) * dist, dy: -Math.sin(a) * dist - dist * 0.25, ds: 0.3 } }), { k: 'fl', t, d: 1.1 });
  }
  return out;
};
