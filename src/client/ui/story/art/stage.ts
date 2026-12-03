// Scene contract + renderer. Every scene is painted on a 400×240 "stage";
// taller canvases extend the sky upward (negative y) and the ground downward,
// so one composition serves the 400×240 chapter art and full-screen panels.
import { C, Defs, n, rng, type RNG } from './core';
import { frame, grain, vignette } from './frame';
import { act } from './motion';
import { cloud, stars } from './sky';

/** `focus` = the subject's box [x0, y0, x1, y1] in stage units: portrait panels
 *  frame it closer, so the subject fills the upper-middle of the screen */
export type Layers = {
  sky: string;
  far?: string;
  mid?: string;
  near?: string;
  fx?: string;
  focus?: readonly [number, number, number, number];
  /** an animated panel: how long (ms) the player holds it before moving on */
  hold?: number;
  /** times (s) of a camera shake and of a white screen flash */
  shake?: readonly number[];
  flash?: readonly number[];
};
export type Kit = { d: Defs; r: RNG; top: number; bot: number; v: number; seed: number };
export type SceneFn = (k: Kit) => Layers;

export const STAGE_W = 400;
export const STAGE_H = 240;

/** decor for the extra sky above the stage on tall canvases */
export const upperClouds = (k: Kit, fill: string = C.cream, shade = '#E4CFA4', line: string = C.ink) => {
  if (k.top > -30) return '';
  let out = '';
  const r = rng(k.seed + 99);
  for (let y = -40; y > k.top - 20; y -= 90) {
    const x = r() * 260 - 20;
    out += cloud(k.d, r, x, y, 90 + r() * 70, 30 + r() * 12, { fill, shade, line, drift: 20 + r() * 14 });
  }
  return out;
};
export const upperStars = (k: Kit, color: string = C.cream) => (k.top > -20 ? '' : stars(k.seed + 7, Math.round(-k.top / 8), 0, k.top, 400, 0, color));

export type RenderOpts = {
  /** visible viewBox */
  x: number;
  top: number;
  w: number;
  h: number;
  /** add painted ornate border (chapter art) */
  framed?: boolean;
  /** wrap layers in parallax groups (panels) */
  layered?: boolean;
  grainOp?: number;
  seed?: number;
  v?: number;
  /** portrait panels: frame the scene's `focus` box, floor at this fraction of the height */
  focusAnchor?: number;
};

type View = { x: number; top: number; w: number; h: number };

/** a closer camera on a portrait screen: the focus box sits between the
 *  header (top ~13%) and the caption strip, never leaving the painted area */
export const reframe = (v: View, f: readonly [number, number, number, number], anchor: number): View => {
  const aspect = v.h / v.w;
  if (aspect < 1.25) return v;
  const [x0, y0, x1, y1] = f;
  const usable = Math.max(0.3, anchor - 0.15);
  // the box may lose a little at the sides so the subject can fill the height
  let w = Math.max((x1 - x0) / 1.1, (y1 - y0) / (usable * aspect));
  w = Math.min(v.w, Math.max(v.w / 2.4, w));
  const h = w * aspect;
  const boxH = (y1 - y0) / h;
  // feet near the floor line; a short subject is lifted into the upper middle
  // (the ground runs on beneath it)
  const bottomAt = Math.min(anchor, Math.max(0.3 + boxH, anchor - 0.3));
  const clamp = (a: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, a));
  const top = clamp(y1 - bottomAt * h, v.top, v.top + v.h - h);
  const x = clamp((x0 + x1) / 2 - w / 2, v.x, v.x + v.w - w);
  return { x, top, w, h };
};

export const renderScene = (fn: SceneFn, o: RenderOpts) => {
  const d = new Defs();
  const seed = o.seed ?? 1;
  const k: Kit = { d, r: rng(seed), top: o.top, bot: o.top + o.h, v: o.v ?? 0, seed };
  const L = fn(k);
  const v = o.focusAnchor && L.focus ? reframe(o, L.focus, o.focusAnchor) : o;
  const wrap = (cls: string, s: string | undefined) => (s ? (o.layered ? `<g class="hl-L hl-L-${cls}">${s}</g>` : s) : '');
  let body = wrap('sky', L.sky) + wrap('far', L.far) + wrap('mid', L.mid) + wrap('near', L.near) + wrap('fx', L.fx);
  // impacts shake the camera; the shake group is padded so no edge shows
  for (const t of L.shake ?? []) body = act(body, { k: 'shake', t, d: 0.55, v: { dx: 4 } });
  for (const t of L.flash ?? [])
    body += act(`<rect x="${n(v.x - 10)}" y="${n(v.top - 10)}" width="${n(v.w + 20)}" height="${n(v.h + 20)}" fill="#FFF8E8"/>`, { k: 'fl', t, d: 0.7 });
  if (o.framed) {
    body += vignette(d, 0, 0, STAGE_W, STAGE_H, 0.35);
    if (o.grainOp !== 0) body += grain(d, 0, 0, STAGE_W, STAGE_H, o.grainOp ?? 0.5);
    body += frame(d, STAGE_W, STAGE_H);
  } else {
    // cinematic grade: a lifted, warm sky; deepened foreground; dark corners
    body += `<rect x="${n(v.x)}" y="${n(v.top)}" width="${n(v.w)}" height="${n(v.h)}" fill="${d.vgrad([[0, '#FFE6C0', 0.16], [0.55, '#FFE6C0', 0], [1, '#140806', 0.3]], v.top, v.top + v.h)}" style="mix-blend-mode:soft-light" pointer-events="none"/>`;
    body += vignette(d, v.x, v.top, v.w, v.h, 0.42);
    if (o.grainOp) body += grain(d, v.x, v.top, v.w, v.h, o.grainOp * 0.6);
    // the painting sinks into shadow just above the caption strip
    if (o.focusAnchor) {
      const y0 = v.top + (o.focusAnchor - 0.16) * v.h;
      const hh = v.top + v.h - y0;
      const k = Math.min(0.95, (0.16 * v.h) / hh);
      body += `<rect x="${n(v.x)}" y="${n(y0)}" width="${n(v.w)}" height="${n(hh)}" fill="${d.vgrad([[0, '#140806', 0], [k * 0.55, '#140806', 0.35], [k, '#140806', 0.8], [1, '#140806', 0.9]], y0, y0 + hh)}" pointer-events="none"/>`;
    }
  }
  const vb = `${n(v.x)} ${n(v.top)} ${n(v.w)} ${n(v.h)}`;
  const hold = L.hold ? ` data-hold="${Math.round(L.hold)}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" preserveAspectRatio="xMidYMid slice" class="hl-art" role="img" aria-hidden="true"${hold}>${d.render()}${body}</svg>`;
};

/**
 * Pick a viewBox for a screen of pixel size (pw × ph) so the stage fills it:
 * landscape crops the stage, portrait narrows it and adds sky above.
 * `anchor` = fraction of the screen height where the stage bottom sits.
 */
export const fitStage = (pw: number, ph: number, anchor = 0.74) => {
  const aspect = ph / Math.max(1, pw);
  if (aspect <= 1.1) {
    // landscape: a slightly wider view; crop a little sky so the stage floor
    // sits close to the caption strip
    const w = Math.max(STAGE_W, Math.min(440, STAGE_H / anchor / aspect));
    const h = w * aspect;
    return { x: (STAGE_W - w) / 2, top: Math.max(0, Math.min(50, STAGE_H - anchor * h)), w, h };
  }
  const w = Math.max(320, STAGE_W - (aspect - 1.1) * 80);
  const h = w * aspect;
  if (h <= STAGE_H) return { x: (STAGE_W - w) / 2, top: (STAGE_H - h) * 0.45, w, h };
  const top = Math.min(0, STAGE_H - anchor * h);
  return { x: (STAGE_W - w) / 2, top, w, h };
};
