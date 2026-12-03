// Figures: a forward-kinematics rig shared by Hanuman (child/adult), the
// vanaras, Jambavan, sages and the haloed nobles. Bodies are human anatomy
// (tapered, muscled limbs drawn as one inked silhouette with form shading and
// a warm rim light); vanaras carry their nature in the face and the tail —
// the way temple painting and Pattachitra show them.
import { anim, beads, C, Defs, glow, ink, n, smooth, type Pt } from './core';
import { acts, type Act } from './motion';

/** angles in degrees: 0 = hanging down, 90 = pointing forward, 180 = up, −90 = back */
export type Pose = {
  torso: number;
  head?: number;
  fa: readonly [number, number];
  ba: readonly [number, number];
  fl: readonly [number, number];
  bl: readonly [number, number];
  /** tail start angle, bend per segment */
  tail?: readonly [number, number];
  /** 'feet' = (x,y) is the ground point; 'hip' = (x,y) is the hip */
  root?: 'feet' | 'hip';
};

export const POSES = {
  stand: { torso: 3, head: 0, fa: [14, 22], ba: [-12, -4], fl: [6, -2], bl: [-6, 2], tail: [-100, 34] },
  gaze: { torso: -6, head: -24, fa: [118, 138], ba: [-18, -6], fl: [8, 0], bl: [-10, 2], tail: [-110, 38] },
  crouch: { torso: 32, head: -30, fa: [60, 20], ba: [40, 10], fl: [95, -10], bl: [70, -30], tail: [-120, 40] },
  leap: { torso: 52, head: -34, fa: [140, 150], ba: [118, 132], fl: [-50, -70], bl: [-78, -100], tail: [-120, -34], root: 'hip' },
  soar: { torso: 18, head: -14, fa: [170, 178], ba: [150, 170], fl: [-6, -30], bl: [-24, -50], tail: [-140, -40], root: 'hip' },
  fall: { torso: 150, head: 30, fa: [212, 250], ba: [150, 110], fl: [168, 130], bl: [-168, -130], tail: [30, 50], root: 'hip' },
  sit: { torso: 2, head: 0, fa: [20, 70], ba: [10, 60], fl: [84, 4], bl: [78, 10], tail: [-90, 40] },
  meditate: { torso: 0, head: 4, fa: [28, 82], ba: [20, 80], fl: [86, -84], bl: [82, -96], tail: [-90, 30] },
  namaste: { torso: 8, head: 6, fa: [34, 152], ba: [26, 150], fl: [6, -2], bl: [-6, 2], tail: [-100, 34] },
  bow: { torso: 26, head: 16, fa: [40, 150], ba: [34, 146], fl: [4, -4], bl: [-10, 0], tail: [-110, 30] },
  walk: { torso: 6, head: 0, fa: [-20, -6], ba: [24, 40], fl: [22, -4], bl: [-24, -36], tail: [-96, 36] },
  kneel: { torso: 6, head: 10, fa: [40, 70], ba: [30, 64], fl: [84, 2], bl: [-4, -88], tail: [-100, 30] },
  carry: { torso: 4, head: -6, fa: [154, 70], ba: [150, 64], fl: [18, -4], bl: [-18, -26], tail: [-110, 36] },
  climb: { torso: 18, head: -24, fa: [160, 150], ba: [120, 175], fl: [70, -20], bl: [-10, -30], tail: [-120, 40] },
  fly: { torso: 74, head: -54, fa: [116, 112], ba: [-14, 28], fl: [-76, -96], bl: [-64, -84], tail: [-150, 70], root: 'hip' },
  lift: { torso: 26, head: -20, fa: [176, 186], ba: [40, 96], fl: [-22, -64], bl: [-46, -86], tail: [-120, 60], root: 'hip' },
  bound: { torso: 0, head: -8, fa: [-26, 14], ba: [-30, 10], fl: [5, -1], bl: [-5, 2], tail: [-90, 26] },
  raise: { torso: -4, head: -12, fa: [150, 172], ba: [138, 160], fl: [6, -2], bl: [-6, 2], tail: [-100, 34] },
  bless: { torso: 2, head: 4, fa: [70, 160], ba: [10, 20], fl: [84, -84], bl: [80, -96], tail: [-90, 30] },
  cradle: { torso: 14, head: 22, fa: [46, 104], ba: [40, 98], fl: [84, 2], bl: [-4, -88], tail: [-100, 30] },
  archer: { torso: 0, head: 0, fa: [22, 12], ba: [-8, -2], fl: [8, -2], bl: [-8, 2] },
  kneelGrieve: { torso: 30, head: 30, fa: [70, 40], ba: [60, 30], fl: [84, 2], bl: [-4, -88] },
  lie: { torso: 90, head: 0, fa: [-80, -88], ba: [-86, -90], fl: [-90, -90], bl: [-92, -92], root: 'hip' },
  /** Veera Hanuman: gada resting over the shoulder, tail raised high */
  veera: { torso: 2, head: -4, fa: [16, 150], ba: [-22, 10], fl: [12, -2], bl: [-14, 4], tail: [-170, 28] },
  /** striking down with the gada */
  strike: { torso: 30, head: -10, fa: [120, 100], ba: [-60, -30], fl: [50, -10], bl: [-40, -10], tail: [-160, 40] },
  /** thrown back by a blow */
  struck: { torso: -50, head: -20, fa: [-150, -120], ba: [160, 200], fl: [70, 30], bl: [100, 60], tail: [40, 40], root: 'hip' },
  /** reaching for the sun with both hands, body stretched */
  reach: { torso: 40, head: -30, fa: [150, 140], ba: [130, 120], fl: [-30, -50], bl: [-60, -80], tail: [-130, -30], root: 'hip' },
  /** grown vast, one arm on the hip, chest out */
  vast: { torso: -2, head: -10, fa: [150, 176], ba: [-40, 60], fl: [14, 4], bl: [-14, 0], tail: [-110, 40] },
  /** embracing (arms forward and around) */
  embrace: { torso: 10, head: 4, fa: [96, 150], ba: [84, 140], fl: [8, -2], bl: [-10, 2], tail: [-100, 34] },
  /** speaking, open hand forward */
  speak: { torso: 4, head: 2, fa: [64, 110], ba: [-10, 10], fl: [6, -2], bl: [-6, 2], tail: [-100, 34] },
} as const satisfies Record<string, Pose>;
export type PoseName = keyof typeof POSES;

type Bones = { torso: number; neck: number; ua: number; fa: number; th: number; sh: number; headR: number; arm: number; leg: number; torsoW: number; tail: number; tailSeg: number };

// Proportions: child ≈ 4.6 heads, adult vanara ≈ 7 heads, humans ≈ 7 heads.
const BONES = {
  child: { torso: 25, neck: 3, ua: 13, fa: 12, th: 17, sh: 16, headR: 8.6, arm: 6.2, leg: 8.6, torsoW: 21, tail: 8, tailSeg: 10 },
  adult: { torso: 36, neck: 5, ua: 21, fa: 19, th: 33, sh: 32, headR: 9.2, arm: 7.8, leg: 10.6, torsoW: 31, tail: 9, tailSeg: 14 },
  /** the forgotten years: a lean, humbled young man */
  lean: { torso: 35, neck: 5, ua: 21, fa: 19, th: 33, sh: 32, headR: 9.2, arm: 6.6, leg: 9.4, torsoW: 27, tail: 9, tailSeg: 14 },
  /** Veera Hanuman: mighty chest and shoulders, thick arms */
  hero: { torso: 38, neck: 5, ua: 21, fa: 19, th: 33, sh: 32, headR: 9.6, arm: 12.6, leg: 14.4, torsoW: 48, tail: 9, tailSeg: 15 },
  elder: { torso: 35, neck: 4, ua: 20, fa: 18, th: 30, sh: 29, headR: 10.5, arm: 8.6, leg: 11.4, torsoW: 34, tail: 0, tailSeg: 0 },
  human: { torso: 34, neck: 5, ua: 19, fa: 18, th: 30, sh: 29, headR: 8.5, arm: 6.6, leg: 8.8, torsoW: 24, tail: 0, tailSeg: 0 },
} as const satisfies Record<string, Bones>;

const rad = (deg: number) => (deg * Math.PI) / 180;
const dir = (deg: number): Pt => [Math.sin(rad(deg)), Math.cos(rad(deg))];
const add = (p: Pt, v: Pt, k: number): Pt => [p[0] + v[0] * k, p[1] + v[1] * k];
const unit = (v: Pt): Pt => {
  const l = Math.hypot(v[0], v[1]) || 1;
  return [v[0] / l, v[1] / l];
};
const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** key light from the front and above (figure-local space) */
const LIGHT = unit([0.55, -0.8]);

type Joints = { hip: Pt; neck: Pt; head: Pt; headDeg: number; torsoDeg: number; fs: Pt; fe: Pt; fh: Pt; bs: Pt; be: Pt; bh: Pt; fk: Pt; ff: Pt; bk: Pt; bf: Pt; fhip: Pt; bhip: Pt; tail: Pt[] };

const solve = (b: Bones, p: Pose): Joints => {
  const hip: Pt = [0, 0];
  const up: Pt = [Math.sin(rad(p.torso)), -Math.cos(rad(p.torso))];
  const neck = add(hip, up, b.torso);
  const headDeg = p.torso + (p.head ?? 0);
  const hu: Pt = [Math.sin(rad(headDeg)), -Math.cos(rad(headDeg))];
  const head = add(neck, hu, b.neck + b.headR * 0.86);
  const sh = add(hip, up, b.torso * 0.86);
  const side: Pt = [up[1] * -1, up[0]]; // perpendicular (towards front)
  // three-quarter view: the near shoulder sits forward, the far one behind
  const fs = add(sh, side, b.torsoW * 0.28);
  const bs = add(sh, side, -b.torsoW * 0.26);
  const fe = add(fs, dir(p.fa[0]), b.ua);
  const fh = add(fe, dir(p.fa[1]), b.fa);
  const be = add(bs, dir(p.ba[0]), b.ua);
  const bh = add(be, dir(p.ba[1]), b.fa);
  const fhip = add(hip, side, b.torsoW * 0.15);
  const bhip = add(hip, side, -b.torsoW * 0.13);
  const fk = add(fhip, dir(p.fl[0]), b.th);
  const ff = add(fk, dir(p.fl[1]), b.sh);
  const bk = add(bhip, dir(p.bl[0]), b.th);
  const bf = add(bk, dir(p.bl[1]), b.sh);
  const tail: Pt[] = [];
  if (b.tail && p.tail) {
    let a = p.tail[0];
    let cur = add(add(hip, side, -b.torsoW * 0.3), up, 3);
    tail.push(cur);
    for (let i = 0; i < b.tail; i++) {
      cur = add(cur, dir(a), b.tailSeg * (1 - i * 0.06));
      tail.push(cur);
      // S-curve: bend one way, then back near the tip
      a += p.tail[1] * (i < b.tail * 0.55 ? 0.42 + i * 0.12 : -0.35);
    }
  }
  return { hip, neck, head, headDeg, torsoDeg: p.torso, fs, fe, fh, bs, be, bh, fk, ff, bk, bf, fhip, bhip, tail };
};

// ---------------------------------------------------------------------------
// Flesh: tapered capsules, drawn as one silhouette (ink pass, then fill pass)

type Skin = { base: string; shade: string; rim: string; back: string };
type Prof = readonly (readonly [number, number])[];

/** closed spindle along a→b with widths from a profile [[t, w], …] */
const capsule = (a: Pt, b: Pt, prof: Prof) => {
  const t = unit(sub(b, a));
  const nn: Pt = [-t[1], t[0]];
  const L: Pt[] = [];
  const R: Pt[] = [];
  for (const [k, w] of prof) {
    const p = mix(a, b, k);
    L.push(add(p, nn, w / 2));
    R.push(add(p, nn, -w / 2));
  }
  const w0 = prof[0]![1];
  const w1 = prof[prof.length - 1]![1];
  const pts: Pt[] = [...L, add(b, t, w1 * 0.42), ...R.reverse(), add(a, t, -w0 * 0.42)];
  return smooth(pts, true, 0.95);
};

/** a band of form-shadow on the side of a segment turned away from the light */
const shadeBand = (a: Pt, b: Pt, prof: Prof, back = false) => {
  const t = unit(sub(b, a));
  let nn: Pt = [-t[1], t[0]];
  const lit = nn[0] * LIGHT[0] + nn[1] * LIGHT[1] > 0;
  if (lit !== back) nn = [-nn[0], -nn[1]];
  const outer: Pt[] = [];
  const inner: Pt[] = [];
  for (const [k, w] of prof) {
    const p = mix(a, b, k);
    outer.push(add(p, nn, w * 0.46));
    inner.push(add(p, nn, w * (k > 0.05 && k < 0.95 ? 0.02 : 0.3)));
  }
  return smooth([...outer, ...inner.reverse()], true, 0.9);
};

/** rim-light line along the lit edge */
const rimLine = (a: Pt, b: Pt, prof: Prof) => {
  const t = unit(sub(b, a));
  let nn: Pt = [-t[1], t[0]];
  if (nn[0] * LIGHT[0] + nn[1] * LIGHT[1] < 0) nn = [-nn[0], -nn[1]];
  const pts = prof.slice(1, -1).map(([k, w]) => add(mix(a, b, k), nn, w * 0.33));
  return pts.length > 1 ? smooth(pts, false, 1) : '';
};

type Seg = { a: Pt; b: Pt; prof: Prof };

/** the Defs of the figure being painted (for soft-shadow filters) */
let curD: Defs | null = null;
const soft = (sd: number) => (curD ? ` filter="${curD.blur(sd)}"` : '');

/** painted flesh: a fine contour, base colour, blurred form shadow, a soft
 *  reflected-light core and a warm rim light on the lit edge */
const fleshGroup = (segs: readonly Seg[], extra: string, sk: Skin, fill: string, ow: number, opts: { shade?: boolean; rim?: string | null } = {}) => {
  const body = segs.map((s) => capsule(s.a, s.b, s.prof)).join('') + extra;
  let out = `<path d="${body}" fill="none" stroke="${darker(sk.shade)}" stroke-width="${n(ow * 1.3)}" stroke-opacity="0.85" stroke-linejoin="round"/>`;
  out += `<path d="${body}" fill="${fill}"/>`;
  if (opts.shade !== false) {
    const sh = segs.map((s) => shadeBand(s.a, s.b, s.prof)).join('');
    out += `<path d="${sh}" fill="${sk.shade}" opacity="0.62"${soft(1.1)}/>`;
    out += `<path d="${segs.map((s) => shadeBand(s.a, s.b, s.prof, true)).join('')}" fill="${sk.rim}" opacity="0.22"${soft(1.4)}/>`;
  }
  if (opts.rim) out += `<path d="${segs.map((s) => rimLine(s.a, s.b, s.prof)).join('')}" fill="none" stroke="${opts.rim}" stroke-width="1.6" stroke-linecap="round" opacity="0.8"${soft(0.5)}/>`;
  return out;
};

/** arm segments: deltoid + bicep swell, elbow, forearm swell, wrist; `hero`
 *  adds a capped deltoid and heavy biceps / forearms */
const armSegs = (s: Pt, e: Pt, h: Pt, w: number, child: boolean, hero = false): Seg[] =>
  hero
    ? [
        { a: add(s, unit(sub(e, s)), -w * 0.32), b: mix(s, e, 0.46), prof: [[0, w * 1.0], [0.36, w * 1.42], [1, w * 0.96]] },
        { a: s, b: e, prof: [[0, w * 1.2], [0.3, w * 1.22], [0.55, w * 1.1], [0.84, w * 0.8], [1, w * 0.7]] },
        { a: e, b: h, prof: [[0, w * 0.74], [0.24, w * 0.98], [0.55, w * 0.76], [1, w * 0.52]] },
      ]
    : [
        { a: s, b: e, prof: child ? [[0, w * 1.05], [0.4, w * 1.02], [1, w * 0.82]] : [[0, w * 1.12], [0.22, w * 1.08], [0.5, w * 0.98], [0.8, w * 0.8], [1, w * 0.72]] },
        { a: e, b: h, prof: child ? [[0, w * 0.82], [0.4, w * 0.86], [1, w * 0.66]] : [[0, w * 0.72], [0.25, w * 0.84], [0.7, w * 0.62], [1, w * 0.52]] },
      ];
const legSegs = (hp: Pt, k: Pt, f: Pt, w: number, child: boolean, hero = false): Seg[] => [
  { a: hp, b: k, prof: child ? [[0, w * 1.2], [0.45, w * 1.08], [1, w * 0.84]] : [[0, w * 1.25], [0.3, w * 1.12], [0.75, w * 0.86], [1, w * 0.7]] },
  { a: k, b: f, prof: child ? [[0, w * 0.84], [0.35, w * 0.86], [1, w * 0.56]] : hero ? [[0, w * 0.68], [0.22, w * 0.96], [0.42, w * 0.88], [0.76, w * 0.52], [1, w * 0.42]] : [[0, w * 0.7], [0.28, w * 0.82], [0.7, w * 0.54], [1, w * 0.44]] },
];

/** muscle separations drawn over a heroic arm / calf */
const armLines = (s: Pt, e: Pt, h: Pt, w: number, color: string) => {
  const t = unit(sub(e, s));
  let nn: Pt = [-t[1], t[0]];
  if (nn[0] * LIGHT[0] + nn[1] * LIGHT[1] < 0) nn = [-nn[0], -nn[1]];
  const t2 = unit(sub(h, e));
  let n2: Pt = [-t2[1], t2[0]];
  if (n2[0] * LIGHT[0] + n2[1] * LIGHT[1] < 0) n2 = [-n2[0], -n2[1]];
  const P = (p: Pt) => `${n(p[0])} ${n(p[1])}`;
  const delt = `M${P(add(add(s, nn, w * 0.62), t, w * 0.05))}Q${P(add(mix(s, e, 0.3), nn, w * 0.25))} ${P(add(mix(s, e, 0.48), nn, -w * 0.38))}`;
  const bic = `M${P(add(mix(s, e, 0.52), nn, w * 0.42))}Q${P(add(mix(s, e, 0.76), nn, w * 0.5))} ${P(add(mix(s, e, 0.96), nn, w * 0.16))}`;
  const fore = `M${P(add(e, n2, w * 0.3))}Q${P(add(mix(e, h, 0.3), n2, w * 0.46))} ${P(add(mix(e, h, 0.66), n2, w * 0.06))}`;
  return `<path d="${delt}${bic}${fore}" fill="none" stroke="${color}" stroke-width="${n(w * 0.1)}" stroke-linecap="round" opacity="0.75"/>` + `<path d="M${P(add(mix(s, e, 0.6), nn, w * 0.18))}Q${P(add(mix(s, e, 0.72), nn, w * 0.3))} ${P(add(mix(s, e, 0.84), nn, w * 0.2))}" fill="none" stroke="#FFE0B0" stroke-width="${n(w * 0.12)}" stroke-linecap="round" opacity="0.55"/>`;
};
const calfLine = (k: Pt, f: Pt, w: number, color: string) => {
  const t = unit(sub(f, k));
  const nn: Pt = [-t[1], t[0]];
  const a = add(mix(k, f, 0.12), nn, -w * 0.36);
  const c = add(mix(k, f, 0.36), nn, -w * 0.05);
  const b = add(mix(k, f, 0.62), nn, -w * 0.22);
  return `<path d="M${n(a[0])} ${n(a[1])}Q${n(c[0])} ${n(c[1])} ${n(b[0])} ${n(b[1])}" fill="none" stroke="${color}" stroke-width="${n(w * 0.09)}" stroke-linecap="round" opacity="0.7"/>`;
};

/** hand at the wrist, along the forearm; fist for gripping */
const handPath = (e: Pt, h: Pt, w: number, fist: boolean) => {
  const t = unit(sub(h, e));
  const nn: Pt = [-t[1], t[0]];
  const c = add(h, t, w * (fist ? 0.36 : 0.46));
  const len = w * (fist ? 0.46 : 0.62);
  const wid = w * (fist ? 0.5 : 0.4);
  const pts: Pt[] = [add(add(c, t, -len), nn, wid * 0.8), add(add(c, t, len * 0.2), nn, wid * 1.05), add(c, t, len), add(add(c, t, len * 0.2), nn, -wid * 0.95), add(add(c, t, -len), nn, -wid * 0.8)];
  const thumb = smooth([add(add(c, t, -len * 0.5), nn, wid * 0.6), add(add(c, t, len * 0.15), nn, wid * 1.45), add(add(c, t, len * 0.05), nn, wid * 0.6)], true, 1);
  return smooth(pts, true, 1) + thumb;
};

/** human foot: heel at the ankle, toes forward; pointed when airborne */
const footPath = (k: Pt, f: Pt, w: number, air: boolean) => {
  const sd = unit(sub(f, k));
  let fw: Pt = [sd[1], -sd[0]];
  if (air) fw = unit(add(fw, sd, 1.1));
  const up: Pt = [-sd[0], -sd[1]];
  const L = w * 1.5;
  const pts: Pt[] = [
    add(add(f, fw, -w * 0.42), up, w * 0.1),
    add(add(f, fw, -w * 0.48), up, -w * 0.32),
    add(add(f, fw, L * 0.55), up, -w * 0.36),
    add(add(f, fw, L), up, -w * 0.22),
    add(add(f, fw, L * 0.95), up, -w * 0.02),
    add(add(f, fw, L * 0.4), up, w * 0.18),
    add(f, up, w * 0.36),
  ];
  return smooth(pts, true, 0.9);
};

/** a gold band (armlet / bangle / anklet) across a limb at point p */
const band = (p: Pt, along: Pt, w: number, thick: number, color: string = C.gold) => {
  const t = unit(along);
  const nn: Pt = [-t[1], t[0]];
  const a = add(p, nn, w / 2);
  const b = add(p, nn, -w / 2);
  const d = `M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}`;
  return `<path d="${d}" stroke="#4A2E10" stroke-width="${n(thick + 1)}" stroke-linecap="round" stroke-opacity="0.8"/><path d="${d}" stroke="${color}" stroke-width="${n(thick)}" stroke-linecap="round"/><path d="${d}" stroke="#FFF2C0" stroke-width="${n(thick * 0.3)}" stroke-linecap="round" opacity="0.7" transform="translate(0 ${n(-thick * 0.2)})"/>`;
};

// ---------------------------------------------------------------------------
// Faces

export type Face = 'calm' | 'joy' | 'bite' | 'hurt' | 'closed' | 'sad' | 'fierce' | 'wonder' | 'smile' | 'snarl' | 'puff';
export type Jaw = 'child' | 'marked' | 'bruise';

type HeadKind = 'hanuman' | 'simian' | 'bear' | 'human';
type Crown = 'topknot' | 'wild' | 'mukut' | 'band' | 'circlet' | 'none' | 'shikha' | 'jata' | 'helmet';

type Style = {
  bones: Bones;
  skin: Skin;
  muzzle: string;
  muzzleShade: string;
  hair: string;
  cloth: string;
  cloth2: string;
  sash: string;
  head: HeadKind;
  crown: Crown;
  ruff?: string;
  child?: boolean;
  thread?: boolean;
  necklace?: boolean;
  tailC?: string;
  tuft?: string;
  shawl?: string;
  fur?: string;
  /** marigold garland */
  garland?: boolean;
  /** beard and sideburns colour */
  beard?: string;
  fangs?: boolean;
  /** Hanuman wears no ornaments: no crown, earrings, necklace, armbands or gold belt */
  bare?: boolean;
};

export type VanaraKind = 'child' | 'hanuman' | 'sugriva' | 'angada' | 'vanara' | 'jambavan' | 'scholar';

// Season 1: Hanuman has warm bronze human skin (the grey-furred form is Season 2)
const HN_SKIN: Skin = { base: '#B4703E', shade: '#5C2E16', rim: '#FFC890', back: '#8C5330' };
const DULL_SKIN: Skin = { base: '#9E6C4A', shade: '#553624', rim: '#C9A282', back: '#7E553A' };

const STYLES: Record<VanaraKind, Style> = {
  child: { bones: BONES.child, skin: { base: '#C68250', shade: '#64341A', rim: '#FFD6A6', back: '#9A5E36' }, muzzle: '#D9A274', muzzleShade: '#A8704A', hair: '#2A1A14', cloth: C.turm, cloth2: '#9A5A12', sash: C.verm, head: 'hanuman', crown: 'topknot', child: true, bare: true, tailC: '#C9581C', tuft: '#9E3E14' },
  hanuman: { bones: BONES.adult, skin: HN_SKIN, muzzle: '#C8946A', muzzleShade: '#8E5A38', hair: '#22150D', cloth: '#B8441E', cloth2: '#6E2410', sash: '#D98A2A', head: 'hanuman', crown: 'wild', bare: true, beard: '#2A1A10', tailC: '#9A5A30', tuft: '#4A2A16' },
  sugriva: { bones: BONES.adult, skin: { base: '#A8723E', shade: '#5A3216', rim: '#F4C88E', back: '#86562E' }, muzzle: '#C49064', muzzleShade: '#8A5A36', hair: '#3A2616', cloth: C.indigo, cloth2: C.gold, sash: C.gold, head: 'hanuman', crown: 'mukut', beard: '#3A2616', thread: true, necklace: true, tailC: '#9E6A2A', tuft: '#6E4618' },
  angada: { bones: BONES.adult, skin: { base: '#BC8450', shade: '#6A3E1E', rim: '#FAD4A0', back: '#9A6A3E' }, muzzle: '#D2A274', muzzleShade: '#9A6A44', hair: '#3A2616', cloth: C.leaf, cloth2: C.gold, sash: C.verm, head: 'hanuman', crown: 'circlet', thread: true, necklace: true, tailC: '#A8743A', tuft: '#7A5226' },
  vanara: { bones: BONES.adult, skin: { base: '#A4703E', shade: '#6E4622', rim: '#DDB27E', back: '#8C5C32' }, muzzle: '#C08E62', muzzleShade: '#82583A', hair: '#2E1E14', cloth: '#9E3A22', cloth2: C.turm, sash: C.turm, head: 'hanuman', crown: 'none', beard: '#2A1A10', tailC: '#7E5228', tuft: '#5A3618' },
  jambavan: { bones: BONES.elder, skin: { base: '#4E3A2E', shade: '#2A1C16', rim: '#B0927A', back: '#3E2C22' }, muzzle: '#B8946E', muzzleShade: '#8E6E50', hair: '#E8E0D0', cloth: C.verm, cloth2: C.gold, sash: C.gold, head: 'bear', crown: 'band', fur: '#3A2A22', thread: true, necklace: true },
  scholar: { bones: BONES.human, skin: { base: '#D9955A', shade: '#A86A3A', rim: '#F4C894', back: '#C07E48' }, muzzle: '#D9955A', muzzleShade: '#B87A48', hair: '#2A1A14', cloth: C.cream, cloth2: C.verm, sash: C.verm, head: 'human', crown: 'shikha', shawl: '#EBD6A8', thread: true },
};

/** a human eye in a three-quarter profile: whites, a brown iris, lids */
const eye = (R: number, face: Face, ex: number, ey: number, ew: number, burn = false) => {
  const eh = ew * 0.5;
  const wing = `M${n(ex - ew)} ${n(ey)}q${n(-ew * 0.15)} ${n(-eh * 0.05)} ${n(-ew * 0.26)} ${n(-eh * 0.25)}`;
  if (face === 'closed' || face === 'hurt') {
    const lid = face === 'hurt' ? `M${n(ex - ew)} ${n(ey - eh * 0.1)}Q${n(ex)} ${n(ey + eh * 0.9)} ${n(ex + ew * 0.95)} ${n(ey - eh * 0.4)}` : `M${n(ex - ew)} ${n(ey)}Q${n(ex)} ${n(ey + eh * 0.9)} ${n(ex + ew)} ${n(ey)}`;
    return `<path d="${lid}${wing}" fill="none" ${ink(R * 0.1)}/>` + (face === 'hurt' ? `<path d="M${n(ex + ew * 0.95)} ${n(ey - eh * 0.4)}l${n(-ew * 0.4)} ${n(eh * 0.2)}" fill="none" ${ink(R * 0.08)}/>` : '');
  }
  const open = face === 'wonder' || face === 'bite' ? 1.25 : face === 'fierce' || face === 'snarl' ? 0.72 : face === 'joy' ? 0.82 : 1;
  const top = ey - eh * 1.15 * open;
  const bot = face === 'joy' || face === 'smile' ? ey + eh * 0.25 : ey + eh * 0.75 * open;
  const shape = `M${n(ex - ew)} ${n(ey)}C${n(ex - ew * 0.5)} ${n(top)} ${n(ex + ew * 0.45)} ${n(top)} ${n(ex + ew)} ${n(ey + eh * 0.05)}C${n(ex + ew * 0.4)} ${n(bot)} ${n(ex - ew * 0.5)} ${n(bot)} ${n(ex - ew)} ${n(ey)}Z`;
  const look = face === 'sad' ? eh * 0.35 : face === 'wonder' || face === 'bite' ? -eh * 0.1 : 0;
  const ir = eh * (face === 'fierce' || face === 'snarl' ? 0.78 : 0.9);
  const ix = ex + ew * 0.22;
  const iy = ey + look - eh * 0.08;
  return (
    `<path d="${shape}" fill="#EFE6DA"/>` +
    `<path d="M${n(ex - ew)} ${n(ey)}C${n(ex - ew * 0.5)} ${n(top)} ${n(ex + ew * 0.45)} ${n(top)} ${n(ex + ew)} ${n(ey + eh * 0.05)}" fill="none" stroke="#9A8270" stroke-width="${n(eh * 0.5)}" opacity="0.5"/>` +
    (burn
      ? `<circle cx="${n(ix)}" cy="${n(iy)}" r="${n(ir)}" fill="#FFB020"/><circle cx="${n(ix)}" cy="${n(iy)}" r="${n(ir * 0.62)}" fill="#FFF0B0"/><circle cx="${n(ix)}" cy="${n(iy)}" r="${n(ir * 0.28)}" fill="${C.ink}"/>`
      : `<circle cx="${n(ix)}" cy="${n(iy)}" r="${n(ir)}" fill="#6A3A18"/><circle cx="${n(ix)}" cy="${n(iy)}" r="${n(ir)}" fill="none" stroke="#2A1408" stroke-width="${n(ir * 0.22)}"/><circle cx="${n(ix)}" cy="${n(iy)}" r="${n(ir * 0.45)}" fill="#120A06"/>`) +
    `<circle cx="${n(ix - ir * 0.3)}" cy="${n(iy - ir * 0.35)}" r="${n(ir * 0.24)}" fill="#FFFFFF" opacity="0.9"/>` +
    // lids: a strong upper lash line, a faint lower lid
    `<path d="M${n(ex + ew)} ${n(ey + eh * 0.05)}C${n(ex + ew * 0.45)} ${n(top)} ${n(ex - ew * 0.5)} ${n(top)} ${n(ex - ew)} ${n(ey)}" fill="none" stroke="#1A0E08" stroke-width="${n(R * 0.075)}" stroke-linecap="round"/>` +
    `<path d="M${n(ex + ew * 0.9)} ${n(ey + eh * 0.2)}C${n(ex + ew * 0.4)} ${n(bot + eh * 0.12)} ${n(ex - ew * 0.5)} ${n(bot + eh * 0.12)} ${n(ex - ew)} ${n(ey)}" fill="none" stroke="#5A3420" stroke-width="${n(R * 0.03)}" opacity="0.7"/>` +
    `<path d="M${n(ex + ew * 0.8)} ${n(top - eh * 0.35)}C${n(ex + ew * 0.3)} ${n(top - eh * 0.75)} ${n(ex - ew * 0.5)} ${n(top - eh * 0.6)} ${n(ex - ew * 0.9)} ${n(ey - eh * 0.4)}" fill="none" stroke="#3A2010" stroke-width="${n(R * 0.03)}" opacity="0.5"/>` +
    `<path d="${wing}" fill="none" stroke="#1A0E08" stroke-width="${n(R * 0.05)}" stroke-linecap="round"/>`
  );
};

/** strong brow; angle by expression */
const brow = (R: number, face: Face, ex: number, ey: number, ew: number, color: string = C.ink) => {
  const lift = face === 'wonder' ? -R * 0.12 : face === 'sad' ? R * 0.02 : 0;
  const war = face === 'fierce' || face === 'snarl' || face === 'bite';
  const inner = face === 'snarl' ? R * 0.28 : war || face === 'hurt' ? R * 0.2 : face === 'sad' ? -R * 0.12 : 0;
  const y0 = ey - R * 0.3 + lift;
  return `<path d="M${n(ex - ew * 1.15)} ${n(y0 + R * 0.08 - (war ? R * 0.06 : 0))}Q${n(ex - ew * 0.1)} ${n(y0 - R * 0.2 + inner * 0.2)} ${n(ex + ew * 1.05)} ${n(y0 + R * 0.02 + inner)}" fill="none" stroke="${color}" stroke-width="${n(R * (war ? 0.22 : 0.16))}" stroke-linecap="round"/>`;
};

/** the vermilion U-shaped tilak */
const tilak = (x: number, y: number, R: number) =>
  `<path d="M${n(x - R * 0.12)} ${n(y - R * 0.3)}Q${n(x - R * 0.12)} ${n(y)} ${n(x)} ${n(y)}Q${n(x + R * 0.12)} ${n(y)} ${n(x + R * 0.12)} ${n(y - R * 0.3)}" fill="none" stroke="${C.cream}" stroke-width="${n(R * 0.07)}" stroke-linecap="round"/>` +
  `<path d="M${n(x)} ${n(y - R * 0.04)}V${n(y - R * 0.32)}" stroke="${C.verm}" stroke-width="${n(R * 0.1)}" stroke-linecap="round"/>`;

/** small human ear with a gold kundala hoop */
const ear = (R: number, skin: Skin, x = -R * 0.08, y = -R * 0.02, gold: string = C.gold, hoop = true) =>
  `<path d="M${n(x + R * 0.04)} ${n(y - R * 0.3)}C${n(x - R * 0.38)} ${n(y - R * 0.38)} ${n(x - R * 0.42)} ${n(y + R * 0.3)} ${n(x)} ${n(y + R * 0.26)}" fill="${skin.base}" ${ink(R * 0.08)}/>` +
  `<path d="M${n(x - R * 0.06)} ${n(y - R * 0.16)}q${n(-R * 0.16)} ${n(R * 0.12)} ${n(-R * 0.02)} ${n(R * 0.26)}" fill="none" stroke="${skin.shade}" stroke-width="${n(R * 0.06)}"/>` +
    (!hoop ? '' :
  `<circle cx="${n(x - R * 0.08)}" cy="${n(y + R * 0.5)}" r="${n(R * 0.22)}" fill="none" stroke="${C.ink}" stroke-width="${n(R * 0.15)}"/>` +
  `<circle cx="${n(x - R * 0.08)}" cy="${n(y + R * 0.5)}" r="${n(R * 0.22)}" fill="none" stroke="${gold}" stroke-width="${n(R * 0.08)}"/>` +
  `<circle cx="${n(x - R * 0.08)}" cy="${n(y + R * 0.76)}" r="${n(R * 0.06)}" fill="${C.verm}"/>`);

/** broad, low kirita-mukuta: tiered gold with filigree, jewels and side fans;
 *  `plain` (the forgotten years) is a dull, simpler band */
const mukut = (d: Defs, R: number, plain: boolean) => {
  const gold = plain ? '#BE9A4C' : d.lgrad([[0, '#FFEFB8'], [0.3, '#F0C458'], [0.7, '#C8922E'], [1, '#7A5018']], 0, 0, 1, 0.25);
  const deep = plain ? '#8A6A30' : '#8A5A16';
  const top = plain ? -R * 1.55 : -R * 1.95;
  const L = -R * 1.08; // left base
  const Rt = R * 1.02; // right base
  // the crown's outline: a broad dome rising to three lotus points
  const crest = `M${n(L)} ${n(-R * 0.62)}C${n(L - R * 0.05)} ${n(-R * 1.3)} ${n(-R * 0.75)} ${n(-R * 1.55)} ${n(-R * 0.55)} ${n(top + R * 0.2)}Q${n(-R * 0.35)} ${n(-R * 1.6)} ${n(-R * 0.18)} ${n(-R * 1.72)}L${n(R * 0.02)} ${n(top)}L${n(R * 0.22)} ${n(-R * 1.72)}Q${n(R * 0.38)} ${n(-R * 1.6)} ${n(R * 0.56)} ${n(top + R * 0.22)}C${n(R * 0.78)} ${n(-R * 1.5)} ${n(Rt + R * 0.04)} ${n(-R * 1.25)} ${n(Rt)} ${n(-R * 0.7)}Z`;
  let h =
    // side fans (karna-phul) behind the ear
    `<path d="M${n(-R * 0.3)} ${n(-R * 0.5)}C${n(-R * 1.15)} ${n(-R * 1.1)} ${n(-R * 1.55)} ${n(-R * 0.4)} ${n(-R * 1.15)} ${n(R * 0.05)}C${n(-R * 0.85)} ${n(-R * 0.2)} ${n(-R * 0.55)} ${n(-R * 0.25)} ${n(-R * 0.3)} ${n(-R * 0.5)}Z" fill="${gold}" ${ink(R * 0.08)}/>` +
    `<path d="M${n(-R * 0.45)} ${n(-R * 0.48)}L${n(-R * 1.25)} ${n(-R * 0.6)}M${n(-R * 0.45)} ${n(-R * 0.42)}L${n(-R * 1.2)} ${n(-R * 0.15)}M${n(-R * 0.45)} ${n(-R * 0.45)}L${n(-R * 1.35)} ${n(-R * 0.38)}" stroke="${deep}" stroke-width="${n(R * 0.05)}" opacity="0.8"/>` +
    `<path d="${crest}" fill="${gold}" ${ink(R * 0.09)}/>` +
    // forehead band
    `<path d="M${n(-R * 0.98)} ${n(-R * 0.4)}C${n(-R * 0.55)} ${n(-R * 0.95)} ${n(R * 0.45)} ${n(-R * 1.1)} ${n(R * 0.92)} ${n(-R * 0.66)}L${n(R * 0.86)} ${n(-R * 0.42)}C${n(R * 0.35)} ${n(-R * 0.84)} ${n(-R * 0.5)} ${n(-R * 0.72)} ${n(-R * 0.92)} ${n(-R * 0.18)}Z" fill="${gold}" ${ink(R * 0.08)}/>`;
  if (plain) return h;
  // tiers of filigree: scalloped arcs and granulation
  let scallops = '';
  for (let i = 0; i < 7; i++) {
    const x = -R * 0.82 + i * R * 0.27;
    const y = -R * 1.0 - Math.sin((i / 6) * Math.PI) * R * 0.22;
    scallops += `M${n(x)} ${n(y)}q${n(R * 0.135)} ${n(-R * 0.22)} ${n(R * 0.27)} 0`;
  }
  let dots = '';
  for (let i = 0; i < 9; i++) {
    const x = -R * 0.8 + i * R * 0.2;
    const y = -R * 0.68 - Math.sin((i / 8) * Math.PI) * R * 0.3;
    dots += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(R * 0.045)}" fill="#FFF4C8"/>`;
  }
  h +=
    `<path d="${scallops}" fill="none" stroke="${deep}" stroke-width="${n(R * 0.055)}"/>` +
    `<path d="M${n(-R * 0.78)} ${n(-R * 1.36)}Q${n(0)} ${n(-R * 1.62)} ${n(R * 0.74)} ${n(-R * 1.36)}" fill="none" stroke="${deep}" stroke-width="${n(R * 0.06)}"/>` +
    dots +
    // vine filigree on the upper tier
    `<path d="M${n(-R * 0.5)} ${n(-R * 1.42)}c${n(R * 0.1)} ${n(-R * 0.16)} ${n(R * 0.22)} ${n(-R * 0.02)} ${n(R * 0.14)} ${n(R * 0.08)}M${n(R * 0.36)} ${n(-R * 1.44)}c${n(-R * 0.1)} ${n(-R * 0.16)} ${n(-R * 0.22)} ${n(-R * 0.02)} ${n(-R * 0.14)} ${n(R * 0.08)}" fill="none" stroke="${deep}" stroke-width="${n(R * 0.045)}"/>` +
    // jewels: a ruby at the centre, emeralds either side, a pearl crest
    `<path d="M${n(R * 0.02)} ${n(-R * 0.98)}l${n(R * 0.2)} ${n(-R * 0.26)}l${n(-R * 0.2)} ${n(-R * 0.26)}l${n(-R * 0.2)} ${n(R * 0.26)}z" fill="${d.rgrad([[0, '#FF8A7A'], [0.5, '#C81E1E'], [1, '#6A0A0A']])}" ${ink(R * 0.05)}/>` +
    `<circle cx="${n(-R * 0.52)}" cy="${n(-R * 1.08)}" r="${n(R * 0.11)}" fill="#2E8E5A" ${ink(R * 0.04)}/><circle cx="${n(R * 0.55)}" cy="${n(-R * 1.1)}" r="${n(R * 0.11)}" fill="#2E8E5A" ${ink(R * 0.04)}/>` +
    `<circle cx="${n(R * 0.02)}" cy="${n(top + R * 0.12)}" r="${n(R * 0.12)}" fill="#FFF8E8" ${ink(R * 0.04)}/>` +
    `<circle cx="${n(-R * 0.55)}" cy="${n(top + R * 0.32)}" r="${n(R * 0.08)}" fill="${C.verm}"/><circle cx="${n(R * 0.56)}" cy="${n(top + R * 0.34)}" r="${n(R * 0.08)}" fill="${C.verm}"/>` +
    // specular sheen
    `<path d="M${n(-R * 0.6)} ${n(-R * 0.86)}Q${n(-R * 0.45)} ${n(-R * 1.5)} ${n(-R * 0.25)} ${n(-R * 1.68)}" fill="none" stroke="#FFFBE0" stroke-width="${n(R * 0.08)}" opacity="0.7" stroke-linecap="round"/>` +
    beads([[-R * 0.9, -R * 0.42], [-R * 0.3, -R * 0.82], [R * 0.4, -R * 0.86], [R * 0.86, -R * 0.62]], R * 0.17, R * 0.055, C.cream);
  return h;
};

/** long, wild hair streaming back on the wind: a strong silhouette */
const wildLocks = (d: Defs, hair: string, R: number) => {
  const tips: Pt[] = [[-R * 2.5, -R * 1.05], [-R * 2.95, -R * 0.35], [-R * 2.8, R * 0.45], [-R * 2.2, R * 1.2], [-R * 1.35, R * 1.75]];
  let p = `M${n(R * 0.3)} ${n(-R * 1.0)}C${n(-R * 0.6)} ${n(-R * 1.5)} ${n(-R * 1.6)} ${n(-R * 1.4)} ${n(tips[0]![0])} ${n(tips[0]![1])}`;
  for (let i = 1; i < tips.length; i++) {
    const a = tips[i - 1]!;
    const b = tips[i]!;
    // each lock dips back toward the head before flaring out to its tip
    p += `Q${n((a[0] + b[0]) / 2 + R * 0.75)} ${n((a[1] + b[1]) / 2)} ${n(b[0])} ${n(b[1])}`;
  }
  p += `C${n(-R * 0.9)} ${n(R * 1.4)} ${n(-R * 0.6)} ${n(R * 1.0)} ${n(-R * 0.4)} ${n(R * 0.7)}C${n(-R * 0.8)} ${n(R * 0.2)} ${n(-R * 0.6)} ${n(-R * 0.7)} ${n(R * 0.3)} ${n(-R * 1.0)}Z`;
  let strands = '';
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    const y0 = -R * 0.9 + t * R * 1.5;
    const tip = tips[Math.min(tips.length - 1, Math.round(t * (tips.length - 1)))]!;
    strands += `M${n(-R * 0.5)} ${n(y0)}Q${n(-R * 1.4)} ${n(y0 - R * 0.25)} ${n(tip[0] + R * 0.35)} ${n(tip[1] + R * 0.05)}`;
  }
  return (
    `<g ${anim('hl-sway', 3.2)}>` +
    `<path d="${p}" fill="${d.lgrad([[0, '#4A3222'], [0.45, hair], [1, '#0A0604']], 1, 0, 0, 0.3)}" stroke="#0A0604" stroke-width="${n(R * 0.05)}" stroke-opacity="0.75"/>` +
    `<path d="${strands}" fill="none" stroke="#7A5A42" stroke-width="${n(R * 0.045)}" stroke-linecap="round" opacity="0.65"/>` +
    `<path d="${strands}" fill="none" stroke="#C8A888" stroke-width="${n(R * 0.02)}" stroke-linecap="round" opacity="0.4" transform="translate(${n(R * 0.05)} ${n(-R * 0.08)})"/>` +
    `</g>`
  );
};

/** head facing +x; origin = centre of the cranium */
const head = (d: Defs, st: Style, R: number, face: Face, jaw: Jaw, dull: boolean, burn = false) => {
  const sk = st.skin;
  const gold = dull ? '#BE9A4C' : C.gold;
  if (st.head === 'bear') return bearHead(d, st, R, face);
  let h = '';
  const human = st.head === 'human';
  const simian = st.head === 'simian';
  // hair behind: flowing locks (adults) / child's hair cap
  if (st.crown === 'mukut' || st.crown === 'band' || st.crown === 'circlet' || st.crown === 'jata' || st.crown === 'helmet')
    h += `<path d="M${n(-R * 0.5)} ${n(-R * 0.75)}C${n(-R * 1.25)} ${n(-R * 0.4)} ${n(-R * 1.05)} ${n(R * 0.6)} ${n(-R * 1.25)} ${n(R * 1.5)}C${n(-R * 0.9)} ${n(R * 1.3)} ${n(-R * 0.6)} ${n(R * 1.05)} ${n(-R * 0.35)} ${n(R * 0.7)}Z" fill="${st.hair}" ${ink(R * 0.07)}/>`;
  if (st.crown === 'wild') h += wildLocks(d, st.hair, R);
  // fur ruff framing a vanara's face
  if (st.ruff) {
    const pts: Pt[] = [];
    for (let i = 0; i <= 14; i++) {
      const a = rad(-60 + i * 21);
      const rr = R * (i % 2 ? 1.08 : 1.32);
      pts.push([Math.sin(a) * rr * 0.95 + R * 0.05, -Math.cos(a) * rr * 0.92 + R * 0.12]);
    }
    h += `<path d="${smooth(pts, true, 0.5)}" fill="${st.ruff}" ${ink(R * 0.07)}/>`;
  }
  // skull + jaw silhouette
  const jx = jaw === 'child' ? 0.9 : 1;
  const skull: Pt[] = [
    [-R * 0.4, R * 0.98],
    [-R * 0.9, R * 0.35],
    [-R * 0.96, -R * 0.25],
    [-R * 0.62, -R * 0.86],
    [0, -R * 1.02],
    [R * 0.6, -R * 0.84],
    [R * 0.9, -R * 0.42],
    [R * 0.98, -R * 0.14],
    [R * 0.92, R * 0.1],
    [R * 0.96, R * 0.42],
    [R * 0.86 * jx, R * 0.86],
    [R * 0.4, R * 1.02],
    [0, R * 0.95],
  ];
  const headFill = d.lgrad([[0, sk.shade], [0.38, sk.base], [0.85, sk.base], [1, sk.rim]], 0, 0, 1, 0);
  h += `<path d="${smooth(skull, true, 0.95)}" fill="${headFill}" ${st.child ? `stroke="${sk.shade}" stroke-width="${n(R * 0.06)}" stroke-opacity="0.8"` : ink(R * 0.1)}/>`;
  // soft form shadow at the back of the skull and the eye socket
  h += `<path d="M${n(-R * 0.9)} ${n(-R * 0.2)}Q${n(-R * 0.7)} ${n(R * 0.7)} ${n(-R * 0.2)} ${n(R * 0.95)}L${n(-R * 0.5)} ${n(R * 0.2)}Z" fill="${sk.shade}" opacity="0.5"${soft(R * 0.12)}/>`;
  h += `<ellipse cx="${n(R * 0.5)}" cy="${n(-R * 0.22)}" rx="${n(R * 0.36)}" ry="${n(R * 0.22)}" fill="${sk.shade}" opacity="0.45"${soft(R * 0.08)}/>`;
  // beard and sideburns framing the jaw
  if (st.beard) {
    const bd: Pt[] = [
      [-R * 0.18, -R * 0.1],
      [-R * 0.42, R * 0.55],
      [-R * 0.12, R * 1.12],
      [R * 0.42, R * 1.42],
      [R * 0.92, R * 1.4],
      [R * 1.16, R * 1.08],
      [R * 0.72, R * 1.02],
      [R * 0.22, R * 0.72],
      [R * 0.02, R * 0.12],
    ];
    h += `<path d="${smooth(bd, true, 0.9)}" fill="${d.lgrad([[0, st.beard], [0.6, st.beard], [1, '#5A3A22']], 0, 0, 1, 1)}" stroke="${C.ink}" stroke-width="${n(R * 0.05)}" stroke-opacity="0.6"/>`;
    let strands = '';
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      const x0 = -R * 0.3 + t * R * 1.2;
      strands += `M${n(x0)} ${n(R * 0.5 + t * R * 0.3)}q${n(R * 0.08)} ${n(R * 0.36)} ${n(R * 0.18)} ${n(R * 0.56)}`;
    }
    h += `<path d="${strands}" fill="none" stroke="#6A4A30" stroke-width="${n(R * 0.05)}" stroke-linecap="round" opacity="0.7"/>`;
  }
  if (!human) {
    // muzzle: lighter, rounded; upper lip and jaw push forward
    // a human face with a slight vanara muzzle
    const big = simian ? 1.0 : jaw === 'child' ? 0.86 : 0.84;
    const ox = R * 0.4;
    const sx = (x: number) => ox + (x - ox) * big;
    const bite = face === 'bite';
    // 'puff': the sun swallowed, cheeks ballooning, mouth shut tight in delight
    const puffed = face === 'puff';
    const drop = bite ? R * 0.5 : puffed ? R * 0.12 : 0;
    const chinX = jaw === 'marked' ? 1.2 : jaw === 'bruise' ? 1.18 : jaw === 'child' ? 1.06 : 1.12;
    const mz: Pt[] = [
      [sx(R * 0.42), R * 0.02],
      [sx(R * 0.86), -R * 0.04],
      [sx(R * 1.2), R * 0.1],
      [sx(R * 1.36), R * 0.32],
      [sx(R * 1.3), R * 0.5 + drop * 0.2],
      [sx(R * 1.14), R * 0.62 + drop],
      [sx(R * chinX), R * 0.84 + drop],
      [sx(R * 0.92), R * 1.04 + drop],
      [sx(R * 0.5), R * 1.0 + drop * 0.6],
      [sx(R * 0.28), R * 0.6],
    ];
    h += st.child
      ? `<path d="${smooth(mz, true, 0.95)}" fill="${d.rgrad([[0, '#F2C8A0'], [0.5, st.muzzle], [1, sk.base]], 0.62, 0.35, 0.75)}" stroke="${sk.shade}" stroke-width="${n(R * 0.05)}" stroke-opacity="0.55"/>`
      : `<path d="${smooth(mz, true, 0.95)}" fill="${st.muzzle}" ${ink(R * 0.09)}/>`;
    // under-jaw shade
    h += `<path d="M${n(sx(R * 0.5))} ${n(R * 0.92 + drop * 0.6)}Q${n(sx(R * 0.85))} ${n(R * 1.0 + drop)} ${n(sx(R * chinX) - R * 0.04)} ${n(R * 0.82 + drop)}" fill="none" stroke="${st.muzzleShade}" stroke-width="${n(R * 0.16)}" stroke-linecap="round" opacity="0.8"/>`;
    // cheeks: chubby on the child, bulging when he bites the sun
    if (bite || puffed) {
      // puffed hamster cheeks, ballooning out past the jaw
      const puff = d.rgrad([[0, '#FFF0DC'], [0.35, st.muzzle], [1, st.muzzleShade]], 0.4, 0.32, 0.7);
      h +=
        `<ellipse cx="${n(R * 0.4)}" cy="${n(R * 0.52)}" rx="${n(R * 0.74)}" ry="${n(R * 0.64)}" fill="${puff}" stroke="${sk.shade}" stroke-width="${n(R * 0.06)}" stroke-opacity="0.7"/>` +
        `<path d="M${n(-R * 0.2)} ${n(R * 0.72)}Q${n(R * 0.3)} ${n(R * 1.22)} ${n(R * 0.98)} ${n(R * 0.84)}" fill="none" stroke="${sk.shade}" stroke-width="${n(R * 0.14)}" opacity="0.45"${soft(R * 0.08)}/>` +
        (st.child ? '' : `<ellipse cx="${n(R * 0.86)}" cy="${n(R * 0.1)}" rx="${n(R * 0.36)}" ry="${n(R * 0.28)}" fill="${puff}" ${ink(R * 0.06)}/>`) +
        `<circle cx="${n(R * 0.36)}" cy="${n(R * 0.58)}" r="${n(R * 0.34)}" fill="#F07A6A" opacity="0.4"${soft(R * 0.08)}/>` +
        `<ellipse cx="${n(R * 0.18)}" cy="${n(R * 0.3)}" rx="${n(R * 0.18)}" ry="${n(R * 0.12)}" fill="#FFFFFF" opacity="0.7"${soft(R * 0.04)}/>`;
    } else {
      h += `<circle cx="${n(R * 0.56)}" cy="${n(R * 0.42)}" r="${n(R * (st.child ? 0.26 : 0.18))}" fill="#E87A6A" opacity="${st.child ? 0.32 : 0.25}"${soft(R * 0.08)}/>`;
      h += `<path d="M${n(sx(R * 0.34))} ${n(R * 0.18)}Q${n(sx(R * 0.24))} ${n(R * 0.5)} ${n(sx(R * 0.4))} ${n(R * 0.78)}" fill="none" stroke="${st.muzzleShade}" stroke-width="${n(R * 0.06)}" opacity="0.9"/>`;
    }
    // broad, flattish nose
    h += `<path d="M${n(sx(R * 0.94))} ${n(-R * 0.06)}Q${n(sx(R * 1.12))} ${n(R * 0.02)} ${n(sx(R * 1.26))} ${n(R * 0.18)}" fill="none" stroke="${st.muzzleShade}" stroke-width="${n(R * 0.08)}" stroke-linecap="round"/>`;
    h += `<path d="M${n(sx(R * 1.08))} ${n(R * 0.22)}q${n(R * 0.12)} ${n(-R * 0.08)} ${n(R * 0.2)} ${n(R * 0.02)}q${n(-R * 0.08)} ${n(R * 0.1)} ${n(-R * 0.2)} ${n(-R * 0.02)}z" fill="${C.ink}"/>`;
    // mouth
    if (face === 'snarl') {
      // bared teeth: the war-cry of Veera Hanuman
      h += `<path d="M${n(sx(R * 1.34))} ${n(R * 0.4)}Q${n(sx(R * 1.08))} ${n(R * 0.36)} ${n(sx(R * 0.86))} ${n(R * 0.48)}Q${n(sx(R * 1.06))} ${n(R * 0.82)} ${n(sx(R * 1.28))} ${n(R * 0.7)}Z" fill="#6A1A12" ${ink(R * 0.07)}/>` +
        `<path d="M${n(sx(R * 1.3))} ${n(R * 0.43)}Q${n(sx(R * 1.08))} ${n(R * 0.42)} ${n(sx(R * 0.92))} ${n(R * 0.5)}L${n(sx(R * 0.96))} ${n(R * 0.56)}Q${n(sx(R * 1.1))} ${n(R * 0.5)} ${n(sx(R * 1.28))} ${n(R * 0.52)}Z" fill="#FFFBF0"/>` +
        `<path d="M${n(sx(R * 1.22))} ${n(R * 0.68)}Q${n(sx(R * 1.08))} ${n(R * 0.72)} ${n(sx(R * 0.98))} ${n(R * 0.62)}L${n(sx(R * 1.0))} ${n(R * 0.58)}Q${n(sx(R * 1.1))} ${n(R * 0.64)} ${n(sx(R * 1.22))} ${n(R * 0.6)}Z" fill="#FFFBF0"/>` +
        `<path d="M${n(sx(R * 1.12))} ${n(R * 0.43)}v${n(R * 0.1)}M${n(sx(R * 1.02))} ${n(R * 0.46)}v${n(R * 0.09)}" stroke="${C.ink}" stroke-width="${n(R * 0.03)}"/>` +
        `<path d="M${n(sx(R * 0.9))} ${n(-R * 0.02)}q${n(R * 0.1)} ${n(R * 0.1)} ${n(R * 0.22)} ${n(R * 0.04)}M${n(sx(R * 0.8))} ${n(R * 0.3)}q${n(R * 0.04)} ${n(R * 0.14)} ${n(R * 0.0)} ${n(R * 0.26)}" fill="none" stroke="${st.muzzleShade}" stroke-width="${n(R * 0.05)}"/>`;
    } else if (bite) {
      h += `<path d="M${n(sx(R * 1.32))} ${n(R * 0.42)}Q${n(sx(R * 1.1))} ${n(R * 0.52)} ${n(sx(R * 0.9))} ${n(R * 0.56)}Q${n(sx(R * 1.0))} ${n(R * 0.5 + drop * 1.3)} ${n(sx(R * 1.24))} ${n(R * 0.56 + drop)}Z" fill="#7A1E16" ${ink(R * 0.07)}/>` + `<path d="M${n(sx(R * 1.0))} ${n(R * 0.64 + drop * 0.7)}q${n(R * 0.12)} ${n(-R * 0.1)} ${n(R * 0.22)} ${n(0)}" fill="none" stroke="#E8707A" stroke-width="${n(R * 0.1)}" stroke-linecap="round"/>` + `<path d="M${n(sx(R * 1.08))} ${n(R * 0.47)}l${n(R * 0.04)} ${n(R * 0.08)}l${n(R * 0.05)} ${n(-R * 0.09)}" fill="#FFFFFF"/>`;
    } else {
      const curve = face === 'joy' || face === 'smile' || puffed ? -R * 0.12 : face === 'sad' || face === 'hurt' ? R * 0.1 : face === 'wonder' ? 0 : -R * 0.04;
      h += `<path d="M${n(sx(R * 1.3))} ${n(R * 0.48)}Q${n(sx(R * 1.1))} ${n(R * 0.56)} ${n(sx(R * 0.88))} ${n(R * 0.54 + curve)}" fill="none" ${ink(R * 0.07)}/>`;
      if (face === 'joy') h += `<path d="M${n(sx(R * 1.24))} ${n(R * 0.52)}Q${n(sx(R * 1.06))} ${n(R * 0.72)} ${n(sx(R * 0.92))} ${n(R * 0.5)}Z" fill="#8A2A1E"/>`;
      if (face === 'wonder') h += `<ellipse cx="${n(sx(R * 1.14))}" cy="${n(R * 0.58)}" rx="${n(R * 0.09)}" ry="${n(R * 0.07)}" fill="#7A1E16"/>`;
    }
    // the swollen, bruised jaw (Indra's vajra)
    if (jaw === 'bruise') {
      h +=
        `<ellipse cx="${n(R * 0.78)}" cy="${n(R * 0.86)}" rx="${n(R * 0.56)}" ry="${n(R * 0.42)}" fill="${st.muzzle}" ${ink(R * 0.08)}/>` +
        `<ellipse cx="${n(R * 0.8)}" cy="${n(R * 0.88)}" rx="${n(R * 0.44)}" ry="${n(R * 0.3)}" fill="${d.rgrad([[0, '#6A3A8A', 0.85], [0.6, '#9A5A8A', 0.5], [1, '#C88A8A', 0]])}"/>` +
        `<path d="M${n(R * 0.56)} ${n(R * 0.74)}q${n(R * 0.1)} ${n(R * 0.06)} ${n(R * 0.2)} ${n(0)}M${n(R * 0.7)} ${n(R * 0.98)}q${n(R * 0.12)} ${n(R * 0.05)} ${n(R * 0.22)} ${n(-R * 0.04)}" fill="none" stroke="#4A2A5A" stroke-width="${n(R * 0.05)}" opacity="0.7"/>`;
    }
  } else {
    // human face: straight nose, lips, chin
    h += `<path d="M${n(R * 0.95)} ${n(-R * 0.12)}l${n(R * 0.26)} ${n(R * 0.36)}l${n(-R * 0.24)} ${n(R * 0.1)}" fill="${sk.base}" ${ink(R * 0.08)}/>`;
    h += `<path d="M${n(R * 0.92)} ${n(R * 0.52)}q${n(-R * 0.14)} ${n(R * 0.06)} ${n(-R * 0.26)} ${n(-R * 0.02)}" fill="none" ${ink(R * 0.07)}/>`;
    h += `<circle cx="${n(R * 0.55)}" cy="${n(R * 0.3)}" r="${n(R * 0.18)}" fill="#F08A7A" opacity="0.25"/>`;
    if (st.fangs && face === 'snarl') {
      // a roaring mouth: dark, lined with teeth, long fangs
      h +=
        `<path d="M${n(R * 0.98)} ${n(R * 0.46)}Q${n(R * 0.78)} ${n(R * 0.4)} ${n(R * 0.56)} ${n(R * 0.5)}Q${n(R * 0.7)} ${n(R * 0.98)} ${n(R * 0.96)} ${n(R * 0.86)}Z" fill="#4A0A0E" ${ink(R * 0.06)}/>` +
        `<path d="M${n(R * 0.68)} ${n(R * 0.82)}q${n(R * 0.12)} ${n(-R * 0.12)} ${n(R * 0.24)} ${n(-R * 0.04)}" fill="none" stroke="#C83A4A" stroke-width="${n(R * 0.1)}" stroke-linecap="round"/>` +
        `<path d="M${n(R * 0.94)} ${n(R * 0.48)}l${n(-R * 0.03)} ${n(R * 0.32)}l${n(-R * 0.08)} ${n(-R * 0.3)}ZM${n(R * 0.66)} ${n(R * 0.5)}l${n(-R * 0.01)} ${n(R * 0.26)}l${n(-R * 0.08)} ${n(-R * 0.24)}ZM${n(R * 0.9)} ${n(R * 0.86)}l${n(-R * 0.02)} ${n(-R * 0.22)}l${n(-R * 0.07)} ${n(R * 0.2)}Z" fill="#FFF6E0" stroke="${C.ink}" stroke-width="0.4"/>` +
        `<path d="M${n(R * 0.6)} ${n(R * 0.1)}q${n(R * 0.1)} ${n(R * 0.16)} ${n(R * 0.0)} ${n(R * 0.36)}" fill="none" stroke="${sk.shade}" stroke-width="${n(R * 0.06)}" opacity="0.8"/>`;
    } else if (st.fangs) h += `<path d="M${n(R * 0.86)} ${n(R * 0.52)}l${n(-R * 0.03)} ${n(R * 0.26)}l${n(-R * 0.08)} ${n(-R * 0.24)}ZM${n(R * 0.7)} ${n(R * 0.52)}l${n(-R * 0.02)} ${n(R * 0.2)}l${n(-R * 0.08)} ${n(-R * 0.2)}Z" fill="#FFFBF0" stroke="${C.ink}" stroke-width="0.4"/>`;
  }
  // eye + brow
  const ex = R * 0.52;
  const ey = -R * 0.2;
  const ew = R * 0.3;
  if (burn) h += glow(d, ex + ew * 0.2, ey, R * 0.75, '#FFC23A', 0.9);
  const ef: Face = face === 'puff' ? 'joy' : face;
  h += eye(R, ef, ex, ey, ew, burn);
  if (face !== 'closed' && face !== 'hurt' && !burn) {
    const eh = ew * 0.5;
    const t = ey - eh * 1.5;
    const b2 = ey + eh * 0.95;
    h += `<path class="hl-blink" style="transform-origin:${n(ex)}px ${n(t)}px;animation-delay:-${n((R * 1.7) % 4.6)}s" d="M${n(ex - ew * 1.08)} ${n(ey)}C${n(ex - ew * 0.6)} ${n(t)} ${n(ex + ew * 0.5)} ${n(t)} ${n(ex + ew * 1.08)} ${n(ey)}C${n(ex + ew * 0.5)} ${n(b2)} ${n(ex - ew * 0.5)} ${n(b2)} ${n(ex - ew * 1.08)} ${n(ey)}Z" fill="${st.skin.base}" stroke="#1A0E08" stroke-width="${n(R * 0.05)}" opacity="0"/>`;
  }
  h += brow(R, ef, ex, ey, ew, human ? C.ink : st.child ? '#3A2214' : C.ink);
  // the war-frown: a knot of muscle between the brows
  if (face === 'snarl' || face === 'fierce') h += `<path d="M${n(ex + ew * 1.15)} ${n(ey - R * 0.5)}q${n(R * 0.12)} ${n(R * 0.1)} ${n(R * 0.06)} ${n(R * 0.26)}M${n(ex + ew * 0.7)} ${n(ey - R * 0.56)}q${n(R * 0.1)} ${n(R * 0.04)} ${n(R * 0.14)} ${n(R * 0.14)}" fill="none" stroke="${C.ink}" stroke-width="${n(R * 0.055)}" stroke-linecap="round" opacity="0.8"/>`;
  if (simian) h += `<path d="M${n(R * 0.1)} ${n(-R * 0.62)}q${n(R * 0.4)} ${n(-R * 0.2)} ${n(R * 0.8)} ${n(-R * 0.05)}" fill="none" stroke="${st.skin.shade}" stroke-width="${n(R * 0.06)}" opacity="0.7"/>`;
  // ear + kundala
  h += ear(R, sk, -R * 0.1, -R * 0.02, gold, !st.bare);
  // hair, crown, tilak
  if (st.crown === 'topknot') {
    h +=
      `<path d="M${n(R * 0.62)} ${n(-R * 0.72)}C${n(R * 0.3)} ${n(-R * 1.25)} ${n(-R * 0.9)} ${n(-R * 1.1)} ${n(-R * 0.98)} ${n(-R * 0.1)}C${n(-R * 0.96)} ${n(R * 0.25)} ${n(-R * 0.8)} ${n(R * 0.45)} ${n(-R * 0.6)} ${n(R * 0.6)}C${n(-R * 0.6)} ${n(R * 0.2)} ${n(-R * 0.4)} ${n(-R * 0.3)} ${n(-R * 0.1)} ${n(-R * 0.42)}C${n(R * 0.15)} ${n(-R * 0.55)} ${n(R * 0.4)} ${n(-R * 0.55)} ${n(R * 0.62)} ${n(-R * 0.72)}Z" fill="${d.lgrad([[0, '#140A06'], [0.5, st.hair], [1, '#4A3020']], 0, 0, 1, 0.4)}" stroke="#120A06" stroke-width="${n(R * 0.05)}" stroke-opacity="0.8"/>` +
      `<path d="M${n(-R * 0.5)} ${n(-R * 0.7)}q${n(R * 0.4)} ${n(-R * 0.25)} ${n(R * 0.85)} ${n(-R * 0.15)}M${n(-R * 0.7)} ${n(-R * 0.45)}q${n(R * 0.3)} ${n(-R * 0.45)} ${n(R * 0.95)} ${n(-R * 0.45)}M${n(-R * 0.85)} ${n(-R * 0.05)}q${n(R * 0.05)} ${n(-R * 0.5)} ${n(R * 0.5)} ${n(-R * 0.7)}M${n(-R * 0.75)} ${n(R * 0.3)}q${n(-R * 0.1)} ${n(-R * 0.4)} ${n(R * 0.1)} ${n(-R * 0.7)}" fill="none" stroke="#7A5A44" stroke-width="${n(R * 0.045)}" stroke-linecap="round" opacity="0.75"/>` +
      `<path d="M${n(-R * 0.35)} ${n(-R * 0.85)}q${n(R * 0.3)} ${n(-R * 0.15)} ${n(R * 0.6)} ${n(-R * 0.1)}" fill="none" stroke="#B89478" stroke-width="${n(R * 0.035)}" stroke-linecap="round" opacity="0.6"/>` +
      // the topknot, tied with a gold band and a little flower
      `<circle cx="${n(-R * 0.12)}" cy="${n(-R * 1.22)}" r="${n(R * 0.36)}" fill="${d.rgrad([[0, '#5A3E2C'], [0.5, st.hair], [1, '#120A06']], 0.38, 0.3, 0.7)}" ${ink(R * 0.05)}/>` +
      `<path d="M${n(-R * 0.36)} ${n(-R * 1.3)}q${n(R * 0.2)} ${n(-R * 0.25)} ${n(R * 0.46)} ${n(-R * 0.12)}M${n(-R * 0.4)} ${n(-R * 1.12)}q${n(R * 0.24)} ${n(-R * 0.2)} ${n(R * 0.56)} ${n(-R * 0.04)}" fill="none" stroke="#9A7A60" stroke-width="${n(R * 0.035)}" stroke-linecap="round" opacity="0.7"/>` +
      `<path d="M${n(-R * 0.4)} ${n(-R * 0.98)}Q${n(-R * 0.12)} ${n(-R * 0.86)} ${n(R * 0.16)} ${n(-R * 1.0)}" fill="none" stroke="${C.ink}" stroke-width="${n(R * 0.2)}"/><path d="M${n(-R * 0.4)} ${n(-R * 0.98)}Q${n(-R * 0.12)} ${n(-R * 0.86)} ${n(R * 0.16)} ${n(-R * 1.0)}" fill="none" stroke="${st.bare ? '#8A2E16' : C.gold}" stroke-width="${n(R * 0.11)}"/>` +
      (st.bare ? '' : `<circle cx="${n(R * 0.16)}" cy="${n(-R * 1.42)}" r="${n(R * 0.13)}" fill="${C.verm}" ${ink(R * 0.04)}/>`) +
      tilak(R * 0.64, -R * 0.44, R);
  } else if (st.crown === 'wild') {
    const cap = `M${n(R * 0.78)} ${n(-R * 0.5)}C${n(R * 0.55)} ${n(-R * 1.1)} ${n(-R * 0.2)} ${n(-R * 1.32)} ${n(-R * 0.82)} ${n(-R * 0.95)}C${n(-R * 1.1)} ${n(-R * 0.6)} ${n(-R * 1.05)} ${n(-R * 0.05)} ${n(-R * 0.75)} ${n(R * 0.45)}C${n(-R * 0.55)} ${n(R * 0.05)} ${n(-R * 0.4)} ${n(-R * 0.42)} ${n(-R * 0.05)} ${n(-R * 0.55)}C${n(R * 0.25)} ${n(-R * 0.62)} ${n(R * 0.5)} ${n(-R * 0.5)} ${n(R * 0.78)} ${n(-R * 0.5)}Z`;
    h +=
      `<path d="${cap}" fill="${d.lgrad([[0, '#0E0806'], [0.55, st.hair], [1, '#4A3222']], 0, 0, 1, 0.5)}" stroke="#0A0604" stroke-width="${n(R * 0.05)}" stroke-opacity="0.8"/>` +
      // strands swept back from the brow
      `<path d="M${n(R * 0.6)} ${n(-R * 0.62)}C${n(R * 0.2)} ${n(-R * 1.0)} ${n(-R * 0.4)} ${n(-R * 1.05)} ${n(-R * 0.9)} ${n(-R * 0.7)}M${n(R * 0.5)} ${n(-R * 0.82)}C${n(R * 0.1)} ${n(-R * 1.15)} ${n(-R * 0.5)} ${n(-R * 1.15)} ${n(-R * 0.95)} ${n(-R * 0.45)}M${n(R * 0.2)} ${n(-R * 0.6)}C${n(-R * 0.2)} ${n(-R * 0.75)} ${n(-R * 0.55)} ${n(-R * 0.6)} ${n(-R * 0.8)} ${n(-R * 0.1)}" fill="none" stroke="#8A6A50" stroke-width="${n(R * 0.04)}" stroke-linecap="round" opacity="0.7"/>` +
      `<path d="M${n(R * 0.3)} ${n(-R * 0.98)}C${n(-R * 0.1)} ${n(-R * 1.18)} ${n(-R * 0.5)} ${n(-R * 1.1)} ${n(-R * 0.75)} ${n(-R * 0.9)}" fill="none" stroke="#C8A888" stroke-width="${n(R * 0.03)}" stroke-linecap="round" opacity="0.55"/>` +
      // a loose lock falling over the brow, lifted by the wind
      `<path d="M${n(R * 0.7)} ${n(-R * 0.55)}q${n(R * 0.2)} ${n(R * 0.05)} ${n(R * 0.3)} ${n(R * 0.3)}q${n(-R * 0.12)} ${n(-R * 0.12)} ${n(-R * 0.36)} ${n(-R * 0.18)}Z" fill="${st.hair}"/>` +
      tilak(R * 0.66, -R * 0.42, R);
  } else if (st.crown === 'mukut') {
    h += mukut(d, R, dull) + tilak(R * 0.66, -R * 0.42, R);
  } else if (st.crown === 'band' || st.crown === 'circlet') {
    const tall = st.crown === 'band' ? R * 0.55 : R * 0.25;
    h +=
      `<path d="M${n(-R * 0.92)} ${n(-R * 0.38)}C${n(-R * 0.6)} ${n(-R * 0.9 - tall)} ${n(R * 0.4)} ${n(-R * 1.1 - tall)} ${n(R * 0.86)} ${n(-R * 0.64)}L${n(R * 0.8)} ${n(-R * 0.44)}C${n(R * 0.3)} ${n(-R * 0.84)} ${n(-R * 0.45)} ${n(-R * 0.76)} ${n(-R * 0.86)} ${n(-R * 0.2)}Z" fill="${gold}" ${ink(R * 0.08)}/>` +
      `<circle cx="${n(R * 0.1)}" cy="${n(-R * 0.86 - tall * 0.5)}" r="${n(R * 0.14)}" fill="${C.verm}" ${ink(R * 0.04)}/>` +
      tilak(R * 0.66, -R * 0.4, R);
  } else if (st.crown === 'none') {
    h += `<path d="M${n(-R * 0.94)} ${n(-R * 0.3)}Q${n(-R * 0.1)} ${n(-R * 1.0)} ${n(R * 0.84)} ${n(-R * 0.6)}" fill="none" stroke="${C.ink}" stroke-width="${n(R * 0.22)}"/><path d="M${n(-R * 0.94)} ${n(-R * 0.3)}Q${n(-R * 0.1)} ${n(-R * 1.0)} ${n(R * 0.84)} ${n(-R * 0.6)}" fill="none" stroke="${st.cloth}" stroke-width="${n(R * 0.13)}"/>`;
  } else if (st.crown === 'jata') {
    // matted hair piled high and bound with gold: the ascetic's crown
    h +=
      `<path d="M${n(-R * 0.86)} ${n(-R * 0.3)}C${n(-R * 0.9)} ${n(-R * 1.1)} ${n(-R * 0.2)} ${n(-R * 1.15)} ${n(R * 0.78)} ${n(-R * 0.6)}C${n(R * 0.3)} ${n(-R * 0.84)} ${n(-R * 0.4)} ${n(-R * 0.8)} ${n(-R * 0.6)} ${n(-R * 0.1)}Z" fill="${st.hair}" ${ink(R * 0.06)}/>` +
      `<path d="M${n(-R * 0.62)} ${n(-R * 0.78)}C${n(-R * 0.7)} ${n(-R * 2.1)} ${n(R * 0.5)} ${n(-R * 2.3)} ${n(R * 0.42)} ${n(-R * 0.84)}Z" fill="${d.lgrad([[0, st.hair], [0.6, st.hair], [1, '#5A4636']], 0, 0, 1, 0)}" ${ink(R * 0.07)}/>` +
      `<path d="M${n(-R * 0.3)} ${n(-R * 1.0)}q${n(R * 0.2)} ${n(-R * 0.6)} ${n(R * 0.1)} ${n(-R * 1.0)}M${n(R * 0.1)} ${n(-R * 0.95)}q${n(R * 0.1)} ${n(-R * 0.5)} ${n(-R * 0.05)} ${n(-R * 0.9)}" fill="none" stroke="#6A5646" stroke-width="${n(R * 0.05)}" opacity="0.7"/>` +
      `<path d="M${n(-R * 0.56)} ${n(-R * 1.3)}Q${n(-R * 0.05)} ${n(-R * 1.42)} ${n(R * 0.46)} ${n(-R * 1.3)}" fill="none" stroke="${C.gold}" stroke-width="${n(R * 0.14)}"/>` +
      `<circle cx="${n(R * 0.62)}" cy="${n(-R * 0.4)}" r="${n(R * 0.08)}" fill="${C.verm}"/>`;
  } else if (st.crown === 'helmet') {
    h += `<path d="M${n(-R * 1.0)} ${n(-R * 0.1)}Q${n(-R * 1.05)} ${n(-R * 1.3)} 0 ${n(-R * 1.5)}Q${n(R * 1.0)} ${n(-R * 1.3)} ${n(R * 0.92)} ${n(-R * 0.4)}L${n(R * 0.5)} ${n(-R * 0.5)}Q${n(-R * 0.2)} ${n(-R * 0.7)} ${n(-R * 0.55)} ${n(R * 0.1)}Z" fill="${d.lgrad([[0, '#6A4A1A'], [0.5, '#D9A93B'], [1, '#FFE6A0']], 0, 0, 1, 0)}" ${ink(R * 0.07)}/><path d="M0 ${n(-R * 1.5)}l${n(-R * 0.2)} ${n(-R * 0.5)}l${n(R * 0.4)} ${n(R * 0.1)}z" fill="${C.verm}" ${ink(R * 0.05)}/>`;
  } else if (st.crown === 'shikha') {
    h +=
      `<path d="M${n(-R * 0.3)} ${n(-R * 0.95)}q${n(-R * 0.6)} ${n(-R * 0.6)} ${n(-R * 1.1)} ${n(-R * 0.1)}" fill="none" ${ink(R * 0.28)}/>` +
      `<path d="M${n(R * 0.6)} ${n(-R * 0.9)}v${n(R * 0.42)}M${n(R * 0.48)} ${n(-R * 0.9)}v${n(R * 0.42)}" stroke="${C.cream}" stroke-width="1.2"/>` +
      `<circle cx="${n(R * 0.54)}" cy="${n(-R * 0.6)}" r="${n(R * 0.1)}" fill="${C.verm}"/>`;
  }
  return h;
};

/** Jambavan: an old bear's head — long snout, white brows and beard */
const bearHead = (d: Defs, st: Style, R: number, face: Face) => {
  const fur = st.fur ?? st.skin.base;
  const pts: Pt[] = [];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const rr = R * (i % 2 ? 1.02 : 1.14);
    pts.push([Math.cos(a) * rr, Math.sin(a) * rr * 0.96]);
  }
  return (
    `<circle cx="${n(-R * 0.42)}" cy="${n(-R * 0.86)}" r="${n(R * 0.3)}" fill="${fur}" ${ink(R * 0.08)}/><circle cx="${n(-R * 0.4)}" cy="${n(-R * 0.84)}" r="${n(R * 0.14)}" fill="${st.muzzleShade}"/>` +
    `<path d="${smooth(pts, true, 0.6)}" fill="${d.lgrad([[0, '#22160F'], [0.5, fur], [1, '#6A5040']], 0, 0, 1, 0)}" ${ink(R * 0.08)}/>` +
    // long snout
    `<path d="M${n(R * 0.2)} ${n(-R * 0.2)}Q${n(R * 1.4)} ${n(-R * 0.3)} ${n(R * 1.62)} ${n(R * 0.18)}Q${n(R * 1.5)} ${n(R * 0.64)} ${n(R * 0.3)} ${n(R * 0.6)}Z" fill="${st.muzzle}" ${ink(R * 0.08)}/>` +
    `<path d="M${n(R * 0.5)} ${n(R * 0.5)}Q${n(R * 1.1)} ${n(R * 0.58)} ${n(R * 1.5)} ${n(R * 0.4)}" fill="none" stroke="${st.muzzleShade}" stroke-width="${n(R * 0.1)}" opacity="0.8"/>` +
    `<ellipse cx="${n(R * 1.55)}" cy="${n(R * 0.04)}" rx="${n(R * 0.2)}" ry="${n(R * 0.15)}" fill="${C.ink}"/><circle cx="${n(R * 1.5)}" cy="${n(-R * 0.02)}" r="${n(R * 0.05)}" fill="#8A7A70"/>` +
    `<path d="M${n(R * 1.0)} ${n(R * 0.4)}q${n(R * 0.25)} ${n(R * 0.1)} ${n(R * 0.45)} ${n(-R * 0.04)}" fill="none" ${ink(R * 0.06)}/>` +
    // white beard of an elder
    `<path d="M${n(R * 0.1)} ${n(R * 0.5)}Q${n(R * 0.3)} ${n(R * 1.6)} ${n(-R * 0.1)} ${n(R * 1.9)}Q${n(R * 0.5)} ${n(R * 1.7)} ${n(R * 0.7)} ${n(R * 1.3)}Q${n(R * 1.0)} ${n(R * 0.9)} ${n(R * 1.1)} ${n(R * 0.58)}Z" fill="${st.hair}" ${ink(R * 0.07)}/>` +
    `<path d="M${n(R * 0.4)} ${n(R * 0.9)}q${n(R * 0.04)} ${n(R * 0.4)} ${n(-R * 0.1)} ${n(R * 0.7)}M${n(R * 0.7)} ${n(R * 0.9)}q${n(R * 0.02)} ${n(R * 0.3)} ${n(-R * 0.08)} ${n(R * 0.5)}" fill="none" stroke="#B8AE9A" stroke-width="${n(R * 0.05)}"/>` +
    eye(R * 0.8, face === 'calm' ? 'smile' : face, R * 0.45, -R * 0.26, R * 0.2) +
    `<path d="M${n(R * 0.1)} ${n(-R * 0.5)}q${n(R * 0.4)} ${n(-R * 0.32)} ${n(R * 0.72)} ${n(-R * 0.06)}" fill="none" stroke="${st.hair}" stroke-width="${n(R * 0.2)}" stroke-linecap="round"/>` +
    `<path d="M${n(-R * 0.86)} ${n(-R * 0.4)}C${n(-R * 0.5)} ${n(-R * 1.15)} ${n(R * 0.4)} ${n(-R * 1.22)} ${n(R * 0.7)} ${n(-R * 0.72)}L${n(R * 0.6)} ${n(-R * 0.54)}C${n(R * 0.2)} ${n(-R * 0.9)} ${n(-R * 0.45)} ${n(-R * 0.82)} ${n(-R * 0.8)} ${n(-R * 0.22)}Z" fill="${C.gold}" ${ink(R * 0.07)}/>` +
    `<circle cx="${n(0)}" cy="${n(-R * 0.98)}" r="${n(R * 0.11)}" fill="${C.verm}"/>`
  );
};

// ---------------------------------------------------------------------------
// Tail, fire, aura

const tailShape = (pts: readonly Pt[], w0: number, w1: number) => {
  const L: Pt[] = [];
  const R: Pt[] = [];
  const m = pts.length;
  for (let i = 0; i < m; i++) {
    const a = pts[Math.max(0, i - 1)]!;
    const b = pts[Math.min(m - 1, i + 1)]!;
    const t = unit(sub(b, a));
    const nn: Pt = [-t[1], t[0]];
    const w = w0 + (w1 - w0) * (i / (m - 1));
    L.push(add(pts[i]!, nn, w / 2));
    R.push(add(pts[i]!, nn, -w / 2));
  }
  return smooth([...L, ...R.reverse()], true, 0.9);
};

/** a tongue of fire (layered red → yellow) rising from (x, y) */
export const fireTongue = (x: number, y: number, s: number, seed = 0) =>
  `<g transform="translate(${n(x)} ${n(y)}) scale(${n(s)})"><g ${anim('hl-flicker', 0.5 + (seed % 5) * 0.07, seed * 0.13)}>` +
  `<path d="M-9 0C-12 -10 -6 -16 -4 -24C-2 -18 2 -20 0 -30C6 -22 12 -14 9 0Z" fill="#D8341A" ${ink(1.6)}/>` +
  `<path d="M-6 0C-7 -8 -3 -12 -1 -18C1 -12 5 -10 6 0Z" fill="#F7931E"/>` +
  `<path d="M-3 0C-3 -5 -1 -7 0 -11C2 -7 3 -4 3 0Z" fill="#FFE27A"/></g></g>`;

/** prabhamandala — the radiant aura of the awakened Hanuman */
const aura = (d: Defs, hd: Pt, cx: number, cy: number, size: number, R: number, strong: boolean) => {
  let rays = '';
  const rr = R * 2.1;
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const r1 = rr * 1.1;
    const r2 = rr * (i % 2 ? 1.4 : 1.62);
    rays += `M${n(hd[0] + Math.cos(a) * r1)} ${n(hd[1] + Math.sin(a) * r1)}L${n(hd[0] + Math.cos(a) * r2)} ${n(hd[1] + Math.sin(a) * r2)}`;
  }
  return (
    glow(d, cx, cy, size * (strong ? 1.35 : 1.0), '#FFD56A', strong ? 0.6 : 0.42, anim('hl-breathe', 4)) +
    glow(d, hd[0], hd[1], rr * 2.2, '#FFF2C0', 0.7) +
    `<circle cx="${n(hd[0])}" cy="${n(hd[1])}" r="${n(rr)}" fill="#FFE9A8" opacity="0.4"/>` +
    `<circle cx="${n(hd[0])}" cy="${n(hd[1])}" r="${n(rr)}" fill="none" stroke="${C.gold}" stroke-width="1.6"/>` +
    `<g ${anim('hl-pulse', 3)}><path d="${rays}" stroke="${C.gold}" stroke-width="1.3" stroke-linecap="round" opacity="0.85"/></g>`
  );
};

// ---------------------------------------------------------------------------
// Vanara figure

export type FigOpts = {
  x: number;
  y: number;
  s?: number;
  pose?: PoseName | Pose;
  facing?: 1 | -1;
  rot?: number;
  mace?: boolean;
  glow?: string;
  extra?: string;
  /** a glowing keepsake in the front hand */
  holds?: 'ring' | 'jewel';
  bob?: number;
  /** facial expression */
  face?: Face;
  /** jaw state: child (round), marked (from Day 3), bruise (the vajra) */
  jaw?: Jaw;
  /** the radiant aura (Act 4 onward); 'strong' for the awakening */
  aura?: boolean | 'strong';
  /** the forgotten years: duller skin, plain crown, no glow */
  dull?: boolean;
  /** tail set alight (Lanka) */
  tailFire?: boolean;
  /** rim-light colour from the scene's key light (fire, moon…) */
  rim?: string;
  /** adult Hanuman's build: lean (Days 5–17) or hero (Day 18+) */
  build?: 'lean' | 'hero';
  /** mace angle override (deg; e.g. −50 = resting over the shoulder) */
  maceAngle?: number;
  /** eyes blazing with battle-fire (default: on when snarling) */
  eyesGlow?: boolean;
  /** the gada appears in a burst of light */
  maceBurst?: boolean;
  /** 0-1: the fiery aura of the Lanka battles, hotter each chapter */
  fury?: number;
  /** one-shot actions on the whole figure (pivot defaults to its feet) */
  acts?: readonly Act[];
};

/** where a vanara's mouth (or its head, or what its front hand holds) lands on the stage */
export const mouthAt = (kind: VanaraKind, o: FigOpts, at: 'mouth' | 'head' | 'hand' = 'mouth'): Pt => {
  const st = STYLES[kind];
  const b = kind === 'hanuman' ? BONES[o.build ?? (o.dull ? 'lean' : 'hero')] : st.bones;
  const pose: Pose = typeof o.pose === 'string' ? POSES[o.pose] : (o.pose ?? POSES.stand);
  const j = solve(b, pose);
  const R = b.headR;
  const minY = pose.root === 'hip' ? 0 : Math.max(j.ff[1], j.bf[1]) + b.leg * 0.4;
  const ha = rad(j.headDeg * 0.6);
  const m: Pt = at === 'head' ? [0, 0] : [R * 1.12, R * 0.56];
  const hand = add(j.fh, unit(sub(j.fh, j.fe)), R * 0.35);
  const p: Pt = at === 'hand' ? [hand[0], hand[1] - minY] : [j.head[0] + m[0] * Math.cos(ha) - m[1] * Math.sin(ha), j.head[1] + m[0] * Math.sin(ha) + m[1] * Math.cos(ha) - minY];
  const s = o.s ?? 1;
  const q: Pt = [p[0] * s * (o.facing ?? 1), p[1] * s];
  const r = rad(o.rot ?? 0);
  return [o.x + q[0] * Math.cos(r) - q[1] * Math.sin(r), o.y + q[0] * Math.sin(r) + q[1] * Math.cos(r)];
};

/** Hanuman and the vanaras (and the bear-elder Jambavan) */
export const vanara = (d: Defs, kind: VanaraKind, o: FigOpts) => paint(d, STYLES[kind], o, kind === 'hanuman', {});

type Extras = {
  under?: (j: Joints, R: number) => string;
  over?: (j: Joints, R: number) => string;
  robe?: boolean;
  heads?: number;
  belly?: boolean;
  noSash?: boolean;
};

/** paint one figure on the shared rig */
const paint = (d: Defs, base: Style, o: FigOpts, hn: boolean, x: Extras) => {
  curD = d;
  let st: Style = o.dull && hn ? { ...base, skin: DULL_SKIN, muzzle: '#B48A6A', cloth: '#8E4A30', sash: '#A88A5A', tailC: '#7E5638', tuft: '#4A3020', garland: false } : base;
  if (hn) st = { ...st, bones: BONES[o.build ?? (o.dull ? 'lean' : 'hero')] };
  const hero = hn && st.bones === BONES.hero;
  const b = st.bones;
  const child = !!st.child;
  const sk = st.skin;
  const pose: Pose = typeof o.pose === 'string' ? POSES[o.pose] : (o.pose ?? POSES.stand);
  const j = solve(b, pose);
  const air = pose.root === 'hip';
  const R = b.headR;
  const rim = o.dull ? null : (o.rim ?? sk.rim);
  const ow = child ? 1.15 : 1.25;
  const L = Math.hypot(j.neck[0] - j.hip[0], j.neck[1] - j.hip[1]);
  const tw = b.torsoW;
  const tdeg = (Math.atan2(j.neck[1] - j.hip[1], j.neck[0] - j.hip[0]) * 180) / Math.PI + 90;
  const rotT = (s: string) => `<g transform="rotate(${n(tdeg)})">${s}</g>`;
  const gold = o.dull ? '#BE9A4C' : C.gold;
  const fist = !!o.mace;
  let out = '';

  // aura (behind everything)
  if (o.aura && !o.dull) {
    const c = mix(j.hip, j.neck, 0.4);
    out += aura(d, j.head, c[0], c[1], (b.torso + b.th + b.sh) * 0.95, R, o.aura === 'strong');
  }
  // fiery battle aura: it burns hotter chapter by chapter
  if (o.fury && !o.dull) out += furyAura(d, j, b, o.fury);
  if (x.under) out += x.under(j, R);
  const shoulderMace = o.mace && o.maceAngle !== undefined && o.maceAngle < -30 && pose !== POSES.lift;

  // tail: long S-curve, tapering, with a darker tuft
  if (j.tail.length > 2 && st.tailC) {
    const tw0 = b.arm * 0.72;
    const t0 = j.tail[0]!;
    out += `<g class="hl-tail" style="transform-origin:${n(t0[0])}px ${n(t0[1])}px;animation-delay:-${n((R * 2.3) % 2.8)}s">`;
    out += `<path d="${tailShape(j.tail, tw0, tw0 * 0.45)}" fill="${st.tailC}" ${ink(ow)}/>`;
    out += `<path d="${smooth(j.tail.slice(1, -1), false, 1)}" fill="none" stroke="${o.dull ? '#C08060' : '#F09A50'}" stroke-width="${n(tw0 * 0.18)}" stroke-linecap="round" opacity="0.6" transform="translate(0 ${n(-tw0 * 0.18)})"/>`;
    const tip = j.tail[j.tail.length - 1]!;
    const pre = j.tail[j.tail.length - 2]!;
    const td = unit(sub(tip, pre));
    const ang = (Math.atan2(td[1], td[0]) * 180) / Math.PI;
    const tl = tw0 * 2.2;
    out += `<g transform="translate(${n(tip[0])} ${n(tip[1])}) rotate(${n(ang)})"><path d="M${n(-tl * 0.2)} ${n(-tw0 * 0.35)}C${n(tl * 0.4)} ${n(-tw0 * 1.1)} ${n(tl * 0.9)} ${n(-tw0 * 0.6)} ${n(tl * 1.1)} 0C${n(tl * 0.9)} ${n(tw0 * 0.6)} ${n(tl * 0.4)} ${n(tw0 * 1.1)} ${n(-tl * 0.2)} ${n(tw0 * 0.35)}Z" fill="${st.tuft}" ${ink(ow * 0.9)}/><path d="M0 0H${n(tl * 0.8)}M${n(tl * 0.1)} ${n(-tw0 * 0.4)}L${n(tl * 0.7)} ${n(-tw0 * 0.2)}M${n(tl * 0.1)} ${n(tw0 * 0.4)}L${n(tl * 0.7)} ${n(tw0 * 0.2)}" stroke="${st.tailC}" stroke-width="0.8" opacity="0.8"/></g>`;
    if (o.tailFire) {
      let fire = glow(d, tip[0], tip[1], tl * 5, '#FF8A2A', 0.7, anim('hl-breathe', 0.8));
      const pts = j.tail.slice(-4);
      pts.forEach((p, i) => {
        fire += fireTongue(p[0], p[1] + 2, 0.5 + i * 0.22, i + 3);
      });
      fire += fireTongue(tip[0], tip[1] + 3, 1.25, 9);
      out += fire;
    }
    out += '</g>';
  }

  // Veera Hanuman keeps the gada slung across his back until he fights:
  // head up behind the far shoulder, handle toward the near hip
  const slung = hero && !o.dull && !(o.mace && !shoulderMace);
  if (slung) {
    const grip: Pt = [j.fhip[0] - R * 0.5, j.fhip[1] + R * 0.2];
    const top: Pt = [j.bs[0] - R * 0.8, j.bs[1] - R * 1.6];
    const v = sub(top, grip);
    const len = Math.hypot(v[0], v[1]);
    out += mace(grip, (Math.atan2(v[0], -v[1]) * 180) / Math.PI, Math.max(R * 1.1, Math.min(R * 1.7, len / 2.75)));
  }
  // sash streaming from the back of the waist
  const sashAt = add(j.hip, unit(sub(j.neck, j.hip)), L * 0.12);
  const sashDir: Pt = air ? [-1, 0.25] : [-0.75, 1];
  const sl = L * (child ? 0.9 : 1.0);
  const s1 = add(sashAt, sashDir, sl * 0.5);
  const s2 = add(sashAt, sashDir, sl);
  const s3 = add(s2, sashDir, sl * 0.12);
  if (!x.noSash) out += `<g ${anim('hl-sway', 2.6)}><path d="M${n(sashAt[0])} ${n(sashAt[1])}C${n(s1[0] - 6)} ${n(s1[1] - 5)} ${n(s1[0] + 4)} ${n(s1[1] + 4)} ${n(s2[0])} ${n(s2[1])}L${n(s3[0] - 2)} ${n(s3[1] + 1)}L${n(s2[0] + 2.4)} ${n(s2[1] + 2.4)}C${n(s1[0] + 6)} ${n(s1[1] + 6)} ${n(s1[0] - 2)} ${n(s1[1] - 1)} ${n(sashAt[0] + 2.4)} ${n(sashAt[1] + 1.4)}Z" fill="${st.sash}" ${ink(ow * 0.8)}/></g>`;

  // back arm, back leg (shadowed — they recede)
  const backSk: Skin = { ...sk, base: sk.back };
  const hw = hero ? 0.78 : 1; // hands and feet stay human-sized on the heroic build
  const ba = armSegs(j.bs, j.be, j.bh, b.arm * 0.94, child, hero);
  out += fleshGroup(ba, handPath(j.be, j.bh, b.arm * 0.94 * hw, fist && pose === POSES.lift), backSk, sk.back, ow, { rim: null });
  if (hero) out += armLines(j.bs, j.be, j.bh, b.arm * 0.94, sk.shade);
  const orn = !st.bare;
  if (orn) out += band(mix(j.bs, j.be, 0.32), sub(j.be, j.bs), b.arm * (hero ? 1.2 : 1.05), 1.6, gold) + band(mix(j.be, j.bh, 0.9), sub(j.bh, j.be), b.arm * 0.6, 1.4, gold);
  const bl = legSegs(j.bhip, j.bk, j.bf, b.leg * 0.95, child, hero);
  out += fleshGroup(bl, footPath(j.bk, j.bf, b.leg * 0.95 * hw, air), backSk, sk.back, ow, { rim: null });
  if (hero) out += calfLine(j.bk, j.bf, b.leg * 0.95, sk.shade);
  if (orn) out += band(mix(j.bk, j.bf, 0.93), sub(j.bf, j.bk), b.leg * 0.5, 1.6, gold);
  out += clothSleeve(d, st, j.bhip, j.bk, b.leg * 0.95, ow, child, true);
  if (x.robe) out += robeShin(d, st, j.bk, j.bf, b.leg * 0.95, true);

  // torso
  out += rotT(torso(d, st, L, tw, ow, rim, hero));
  if (slung) {
    // the sling: a plain leather strap from the near shoulder across the chest
    const a = mix(j.neck, j.fs, 0.6);
    const b2 = mix(j.bhip, j.hip, 0.3);
    const c = add(mix(a, b2, 0.5), unit(sub(j.fs, j.bs)), R * 0.7);
    const sp = `M${n(a[0])} ${n(a[1])}Q${n(c[0])} ${n(c[1])} ${n(b2[0])} ${n(b2[1])}`;
    out += `<path d="${sp}" fill="none" stroke="#1E1008" stroke-width="${n(R * 0.36)}" stroke-linecap="round"/><path d="${sp}" fill="none" stroke="#5A3820" stroke-width="${n(R * 0.24)}" stroke-linecap="round"/><path d="${sp}" fill="none" stroke="#8A5E3A" stroke-width="${n(R * 0.05)}" opacity="0.7" transform="translate(${n(-R * 0.05)} ${n(-R * 0.07)})"/>`;
  }
  if (child) out += rotT(`<ellipse cx="${n(tw * 0.1)}" cy="${n(-L * 0.42)}" rx="${n(tw * 0.5)}" ry="${n(L * 0.46)}" fill="${d.rgrad([[0, sk.rim, 0.5], [0.45, sk.base, 0], [1, sk.shade, 0.45]], 0.66, 0.32, 0.72)}"${soft(1.2)}/><path d="M${n(tw * 0.25)} ${n(-L * 0.2)}q${n(tw * 0.12)} ${n(L * 0.06)} ${n(tw * 0.2)} 0" fill="none" stroke="${sk.shade}" stroke-width="0.7" opacity="0.6"/>`);
  if (x.belly) out += rotT(`<ellipse cx="${n(tw * 0.18)}" cy="${n(-L * 0.36)}" rx="${n(tw * 0.55)}" ry="${n(L * 0.32)}" fill="${d.rgrad([[0, sk.rim], [0.45, sk.base], [1, sk.shade]], 0.62, 0.35, 0.7)}" stroke="${darker(sk.shade)}" stroke-width="1"/><circle cx="${n(tw * 0.3)}" cy="${n(-L * 0.3)}" r="0.9" fill="${sk.shade}"/>`);
  // front leg
  const fl = legSegs(j.fhip, j.fk, j.ff, b.leg, child, hero);
  out += fleshGroup(fl, footPath(j.fk, j.ff, b.leg * hw, air), sk, sk.base, ow, { rim });
  if (hero) out += calfLine(j.fk, j.ff, b.leg, sk.shade);
  if (orn) out += band(mix(j.fk, j.ff, 0.93), sub(j.ff, j.fk), b.leg * 0.5, 1.7, gold);
  out += clothSleeve(d, st, j.fhip, j.fk, b.leg, ow, child, false);
  if (x.robe) out += robeShin(d, st, j.fk, j.ff, b.leg, false);
  // waist wrap + pleats over both hips
  out += rotT(waist(d, st, L, tw, ow, child, gold));
  // neck
  const nb = add(j.head, unit(sub(j.neck, j.head)), R * 0.7);
  out += fleshGroup([{ a: j.neck, b: nb, prof: [[0, R * (child ? 0.9 : hero ? 1.75 : 1.15)], [1, R * (child ? 0.75 : hero ? 1.2 : 0.95)]] }], '', sk, sk.base, ow, { rim: null });
  if (hero) {
    // the thick neck of a wrestler: sternocleidomastoid shadow
    const nm = mix(j.neck, nb, 0.5);
    out += `<path d="M${n(nm[0] + R * 0.5)} ${n(nm[1] - R * 0.5)}L${n(j.neck[0] + R * 0.1)} ${n(j.neck[1] + R * 0.1)}" stroke="${sk.shade}" stroke-width="${n(R * 0.12)}" stroke-linecap="round" opacity="0.6"/>`;
  }
  // head
  const face: Face = o.face ?? (child ? 'joy' : o.dull ? 'calm' : 'calm');
  const jaw: Jaw = o.jaw ?? (child ? 'child' : 'marked');
  // front arm, armlet, bangles
  const fa = armSegs(j.fs, j.fe, j.fh, b.arm, child, hero);
  out += fleshGroup(fa, handPath(j.fe, j.fh, b.arm * hw, fist), sk, sk.base, ow, { rim });
  if (hero) out += armLines(j.fs, j.fe, j.fh, b.arm, sk.shade);
  if (!child && orn) out += band(mix(j.fs, j.fe, 0.32), sub(j.fe, j.fs), b.arm * (hero ? 1.24 : 1.08), 1.8, gold) + `<circle cx="${n(mix(j.fs, j.fe, 0.32)[0])}" cy="${n(mix(j.fs, j.fe, 0.32)[1])}" r="1.4" fill="${C.verm}" ${ink(0.6)}/>`;
  if (orn) out += band(mix(j.fe, j.fh, 0.9), sub(j.fh, j.fe), b.arm * 0.62, 1.5, gold) + band(mix(j.fe, j.fh, 0.78), sub(j.fh, j.fe), b.arm * 0.66, 1.1, gold);
  const burst = (grip: Pt, angle: number, size: number) => {
    if (!o.maceBurst) return '';
    const a = rad(angle);
    const c: Pt = [grip[0] + Math.sin(a) * size * 2.75, grip[1] - Math.cos(a) * size * 2.75];
    let rays = '';
    for (let i = 0; i < 16; i++) {
      const t = (i / 16) * Math.PI * 2;
      const r1 = size * (i % 2 ? 2.2 : 3.6);
      rays += `M${n(c[0] + Math.cos(t + 0.09) * size * 0.9)} ${n(c[1] + Math.sin(t + 0.09) * size * 0.9)}L${n(c[0] + Math.cos(t) * r1)} ${n(c[1] + Math.sin(t) * r1)}L${n(c[0] + Math.cos(t - 0.09) * size * 0.9)} ${n(c[1] + Math.sin(t - 0.09) * size * 0.9)}Z`;
    }
    return glow(d, c[0], c[1], size * 7, '#FFF6D0', 0.95, anim('hl-pulse', 1.6)) + `<path d="${rays}" fill="#FFF6D0" opacity="0.9"/>` + `<circle cx="${n(c[0])}" cy="${n(c[1])}" r="${n(size * 1.6)}" fill="#FFFFFF" opacity="0.85"/>`;
  };
  if (shoulderMace) out += burst(j.fh, o.maceAngle ?? 0, R * 1.3);
  if (x.over) out += x.over(j, R);
  // Ravana: the other heads fan out behind the first
  if (x.heads) {
    const hs = head(d, st, R, face, jaw, false, false);
    for (let i = x.heads - 1; i > 0; i--) out += `<g transform="translate(${n(j.head[0] - i * R * 1.5 * (i % 2 ? 1 : -0.7))} ${n(j.head[1] + i * 1.5)}) scale(0.9)">${hs}</g>`;
  }
  // head last, so raised arms never hide the face
  out += `<g transform="translate(${n(j.head[0])} ${n(j.head[1])}) rotate(${n(j.headDeg * 0.6)})">${head(d, st, R, face, jaw, !!o.dull, !o.dull && (o.eyesGlow ?? face === 'snarl'))}</g>`;
  if (o.mace && !shoulderMace) {
    const ang = o.maceAngle ?? (pose === POSES.fly ? -10 : 20);
    out += pose === POSES.lift ? mace(j.bh, 150, R * 1.25) : burst(j.fh, ang, R * 1.3) + mace(j.fh, ang, R * 1.3);
  }
  // a glowing keepsake held up in the front hand: Rama's ring or Sita's jewel
  if (o.holds) {
    const [hx, hy] = add(j.fh, unit(sub(j.fh, j.fe)), R * 0.35);
    out +=
      glow(d, hx, hy, R * 2.4, o.holds === 'ring' ? '#FFE7A0' : '#BFF0FF', 0.95, anim('hl-pulse', 2)) +
      (o.holds === 'ring'
        ? `<circle cx="${n(hx)}" cy="${n(hy)}" r="${n(R * 0.34)}" fill="none" stroke="${C.gold}" stroke-width="${n(R * 0.14)}"/><circle cx="${n(hx)}" cy="${n(hy - R * 0.36)}" r="${n(R * 0.14)}" fill="${C.verm}"/>`
        : `<path d="M${n(hx)} ${n(hy - R * 0.5)}l${n(R * 0.36)} ${n(R * 0.5)}l${n(-R * 0.36)} ${n(R * 0.5)}l${n(-R * 0.36)} ${n(-R * 0.5)}z" fill="#E8FAFF" ${ink(R * 0.06)}/><circle cx="${n(hx)}" cy="${n(hy)}" r="${n(R * 0.14)}" fill="${C.verm}"/>`);
  }
  const s = o.s ?? 1;
  const f = o.facing ?? 1;
  const minY = air ? 0 : Math.max(j.ff[1], j.bf[1]) + b.leg * 0.4;
  const glowS = o.glow ? glow(d, o.x, o.y - (air ? 0 : b.torso * s), (b.torso + R * 3) * s * 1.6, o.glow, 0.55) : '';
  // breathing: a slow swell of the whole figure from the feet
  const breath = `<g class="hl-breath" style="transform-origin:${n(j.hip[0])}px ${n(minY)}px;animation-delay:-${n((o.x * 0.37) % 3.4)}s">${out}</g>`;
  const body = `<g transform="translate(${n(o.x)} ${n(o.y)}) rotate(${n(o.rot ?? 0)}) scale(${n(s * f)} ${n(s)}) translate(0 ${n(-minY)})">${breath}${o.extra ?? ''}</g>`;
  const fig = glowS + (o.bob ? `<g ${anim('hl-bob', o.bob)}>${body}</g>` : body);
  return o.acts ? acts(fig, o.acts.map((a) => ({ o: [o.x, o.y] as const, ...a }))) : fig;
};

/** long robe falling over the shin (sages, gods, kings) */
const robeShin = (d: Defs, st: Style, k: Pt, f: Pt, w: number, back: boolean) => {
  const p = capsule(mix(k, f, -0.12), mix(k, f, 0.9), [[0, w * 1.5], [0.5, w * 1.5], [1, w * 1.7]]);
  return `<path d="${p}" fill="${silk(d, back ? shadeOf(st.cloth) : st.cloth)}" ${ink(1.2)}/>`;
};

/** a ring of fire around the body; `fury` 0-1 sets its size and heat */
const furyAura = (d: Defs, j: Joints, b: Bones, fury: number) => {
  const c = mix(j.hip, j.neck, 0.45);
  const h = (b.torso + b.th + b.sh) * (0.75 + fury * 0.35);
  const out = glow(d, c[0], c[1], h * 1.25, '#FF5A1A', 0.35 + fury * 0.3, anim('hl-breathe', 1.2)) + glow(d, c[0], c[1] - h * 0.2, h * 0.8, '#FFC040', 0.25 + fury * 0.25);
  const count = 7 + Math.round(fury * 9);
  let flames = '';
  for (let i = 0; i < count; i++) {
    const a = Math.PI * (0.05 + (0.9 * i) / (count - 1)) + Math.PI;
    const x = c[0] + Math.cos(a) * h * 0.5;
    const y = c[1] + Math.sin(a) * h * 0.66 + h * 0.2;
    flames += fireTongue(x, y, (0.45 + fury * 0.6) * (0.8 + (i % 3) * 0.15), i + 11);
  }
  // soft, translucent heat rather than cut-out flames
  return out + `<g opacity="${n(0.45 + fury * 0.3)}" filter="${d.blur(0.9)}">${flames}</g>`;
};

/** dhoti cloth over the thigh, with a gold hem */
const clothSleeve = (d: Defs, st: Style, hp: Pt, k: Pt, w: number, ow: number, child: boolean, back: boolean) => {
  const end = mix(hp, k, child ? 0.55 : 0.74);
  const prof: Prof = [[0, w * 1.55], [0.6, w * 1.42], [1, w * 1.38]];
  const p = capsule(hp, end, prof);
  const t = unit(sub(k, hp));
  const nn: Pt = [-t[1], t[0]];
  const h0 = add(add(end, nn, w * 0.7), t, -w * 0.1);
  const h1 = add(add(end, nn, -w * 0.7), t, -w * 0.1);
  const fold = (k1: number) => {
    const a = add(mix(hp, end, 0.25), nn, w * k1);
    const b2 = add(mix(hp, end, 0.85), nn, w * k1 * 0.6);
    return `M${n(a[0])} ${n(a[1])}L${n(b2[0])} ${n(b2[1])}`;
  };
  const fill = silk(d, back ? shadeOf(st.cloth) : st.cloth);
  return (
    `<path d="${p}" fill="${fill}" ${ink(ow)}/>` +
    `<path d="${fold(0.35)}${fold(-0.25)}${fold(0.05)}" stroke="${darker(shadeOf(st.cloth))}" stroke-width="1.6" stroke-linecap="round" opacity="0.55"${soft(0.6)}/>` +
    `<path d="${fold(0.5)}${fold(-0.05)}" stroke="#FFE0B0" stroke-width="0.9" stroke-linecap="round" opacity="0.35"${soft(0.4)}/>` +
    `<path d="M${n(h0[0])} ${n(h0[1])}L${n(h1[0])} ${n(h1[1])}" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.91" stroke-linecap="round"/><path d="M${n(h0[0])} ${n(h0[1])}L${n(h1[0])} ${n(h1[1])}" stroke="${st.cloth2}" stroke-width="1.8" stroke-linecap="round"/>`
  );
};

/** silk with a sheen: a soft fold gradient rather than a printed pattern */
const silk = (d: Defs, c: string) => d.lgrad([[0, shadeOf(c)], [0.35, c], [0.62, lighter(c)], [0.8, c], [1, shadeOf(c)]], 0, 0, 1, 0.25);
const lighter = (c: string) => {
  const m = /^#([0-9a-f]{6})$/i.exec(c);
  if (!m) return c;
  const v = parseInt(m[1]!, 16);
  const f = (x: number) => Math.min(255, Math.round(x + (255 - x) * 0.32));
  return '#' + ((f(v >> 16) << 16) | (f((v >> 8) & 255) << 8) | f(v & 255)).toString(16).padStart(6, '0');
};

const SHADES: Record<string, string> = { [C.verm]: '#9A2A16', [C.turm]: '#B87C12', [C.indigo]: '#152A50', [C.leaf]: '#2A5A28', [C.cream]: '#C9B48E', '#9E3A22': '#702816', '#A8442A': '#7A3020', '#B8441E': '#6E2410', '#8E4A30': '#5A2A18' };
const shadeOf = (c: string) => SHADES[c] ?? c;

/** torso in its own frame: hip at origin, neck at (0, −L) */
const torso = (d: Defs, st: Style, L: number, tw: number, ow: number, rim: string | null, hero = false) => {
  const sk = st.skin;
  const pts: Pt[] = st.child
    ? [
        [-tw * 0.36, 3],
        [-tw * 0.42, -L * 0.36],
        [-tw * 0.44, -L * 0.76],
        [-tw * 0.3, -L * 0.98],
        [-tw * 0.1, -L * 1.04],
        [tw * 0.16, -L * 1.04],
        [tw * 0.38, -L * 0.96],
        [tw * 0.46, -L * 0.72],
        [tw * 0.54, -L * 0.4],
        [tw * 0.46, -L * 0.1],
        [tw * 0.36, 3],
      ]
    : hero
      ? [
          // V-taper: narrow waist, flaring lats, huge shoulders and traps
          [-tw * 0.26, 3],
          [-tw * 0.25, -L * 0.3],
          [-tw * 0.4, -L * 0.6],
          [-tw * 0.56, -L * 0.84],
          [-tw * 0.48, -L * 1.0],
          [-tw * 0.22, -L * 1.12],
          [tw * 0.16, -L * 1.13],
          [tw * 0.5, -L * 1.03],
          [tw * 0.62, -L * 0.86],
          [tw * 0.6, -L * 0.66],
          [tw * 0.44, -L * 0.5],
          [tw * 0.32, -L * 0.3],
          [tw * 0.3, 3],
        ]
      : [
        [-tw * 0.32, 3],
        [-tw * 0.28, -L * 0.32],
        [-tw * 0.4, -L * 0.64],
        [-tw * 0.5, -L * 0.86],
        [-tw * 0.36, -L * 0.98],
        [-tw * 0.12, -L * 1.04],
        [tw * 0.16, -L * 1.04],
        [tw * 0.44, -L * 0.98],
        [tw * 0.56, -L * 0.84],
        [tw * 0.52, -L * 0.64],
        [tw * 0.36, -L * 0.46],
        [tw * 0.3, -L * 0.28],
        [tw * 0.34, 3],
      ];
  const fill = d.lgrad([[0, sk.shade], [0.35, sk.base], [0.82, sk.base], [1, rim ?? sk.base]], 0, 0, 1, 0);
  let t = `<path d="${smooth(pts, true, 0.95)}" fill="${fill}" ${ink(ow)}/>`;
  const line = (p: string, op = 0.5, w = 0.8) => `<path d="${p}" fill="none" stroke="${sk.shade}" stroke-width="${n(w * 1.6)}" stroke-linecap="round" opacity="${op}"${soft(0.45)}/>`;
  // soft core shadow down the far side of the torso and a lit plane in front
  t += `<path d="M${n(-tw * 0.3)} 0Q${n(-tw * 0.36)} ${n(-L * 0.6)} ${n(-tw * 0.3)} ${n(-L * 0.98)}L${n(-tw * 0.05)} ${n(-L * 0.9)}Q${n(-tw * 0.12)} ${n(-L * 0.5)} ${n(-tw * 0.06)} 0Z" fill="${sk.shade}" opacity="0.45"${soft(2)}/>`;
  t += `<ellipse cx="${n(tw * 0.28)}" cy="${n(-L * 0.62)}" rx="${n(tw * 0.18)}" ry="${n(L * 0.24)}" fill="${sk.rim}" opacity="0.18"${soft(2)}/>`;
  if (st.child) {
    t += line(`M${n(tw * 0.05)} ${n(-L * 0.62)}Q${n(tw * 0.4)} ${n(-L * 0.5)} ${n(tw * 0.48)} ${n(-L * 0.62)}`, 0.5);
    t += `<circle cx="${n(tw * 0.28)}" cy="${n(-L * 0.24)}" r="0.9" fill="${sk.shade}"/>`;
  } else if (hero) {
    // Veera Hanuman: slabs of pectoral, a carved abdomen, lats and traps
    const pec = `M${n(tw * 0.04)} ${n(-L * 0.94)}C${n(tw * 0.3)} ${n(-L * 0.98)} ${n(tw * 0.58)} ${n(-L * 0.94)} ${n(tw * 0.62)} ${n(-L * 0.8)}C${n(tw * 0.62)} ${n(-L * 0.66)} ${n(tw * 0.5)} ${n(-L * 0.58)} ${n(tw * 0.3)} ${n(-L * 0.58)}C${n(tw * 0.16)} ${n(-L * 0.58)} ${n(tw * 0.06)} ${n(-L * 0.62)} ${n(tw * 0.04)} ${n(-L * 0.66)}Z`;
    t += `<path d="${pec}" fill="${sk.rim}" opacity="0.18"/>`;
    // under-pec shadow (the shelf of the chest)
    t += `<path d="M${n(tw * 0.04)} ${n(-L * 0.66)}C${n(tw * 0.1)} ${n(-L * 0.56)} ${n(tw * 0.34)} ${n(-L * 0.52)} ${n(tw * 0.62)} ${n(-L * 0.74)}C${n(tw * 0.52)} ${n(-L * 0.6)} ${n(tw * 0.34)} ${n(-L * 0.6)} ${n(tw * 0.16)} ${n(-L * 0.6)}Z" fill="${sk.shade}" opacity="0.7"/>`;
    t += line(`M${n(tw * 0.04)} ${n(-L * 0.66)}C${n(tw * 0.16)} ${n(-L * 0.56)} ${n(tw * 0.4)} ${n(-L * 0.56)} ${n(tw * 0.6)} ${n(-L * 0.72)}`, 0.95, 1.6);
    // far pec, in shadow
    t += `<path d="M${n(tw * 0.02)} ${n(-L * 0.66)}C${n(-tw * 0.1)} ${n(-L * 0.58)} ${n(-tw * 0.3)} ${n(-L * 0.62)} ${n(-tw * 0.42)} ${n(-L * 0.74)}L${n(-tw * 0.46)} ${n(-L * 0.9)}C${n(-tw * 0.3)} ${n(-L * 0.96)} ${n(-tw * 0.1)} ${n(-L * 0.96)} ${n(tw * 0.02)} ${n(-L * 0.92)}Z" fill="${sk.shade}" opacity="0.35"/>`;
    // sternum, traps, clavicles
    t += line(`M${n(tw * 0.04)} ${n(-L * 1.04)}L${n(tw * 0.04)} ${n(-L * 0.66)}`, 0.7, 1.2);
    t += line(`M${n(-tw * 0.2)} ${n(-L * 1.0)}Q${n(tw * 0.06)} ${n(-L * 0.96)} ${n(tw * 0.44)} ${n(-L * 1.0)}`, 0.55, 1.1);
    t += line(`M${n(-tw * 0.44)} ${n(-L * 0.98)}Q${n(-tw * 0.3)} ${n(-L * 1.1)} ${n(-tw * 0.14)} ${n(-L * 1.1)}`, 0.6, 1.2);
    // abdomen: three rows of a carved six-pack + linea alba
    t += line(`M${n(tw * 0.1)} ${n(-L * 0.56)}V${n(-L * 0.12)}`, 0.7, 1.2);
    for (const [y, w] of [[0.48, 0.24], [0.36, 0.23], [0.24, 0.2]] as const) {
      t += `<path d="M${n(tw * 0.12)} ${n(-L * y)}q${n(tw * w * 0.5)} ${n(L * 0.03)} ${n(tw * w)} ${n(-L * 0.01)}" fill="none" stroke="${sk.shade}" stroke-width="1.3" stroke-linecap="round" opacity="0.75"/>`;
      t += `<path d="M${n(tw * 0.08)} ${n(-L * y)}q${n(-tw * 0.08)} ${n(L * 0.02)} ${n(-tw * 0.14)} ${n(-L * 0.01)}" fill="none" stroke="${sk.shade}" stroke-width="1.1" stroke-linecap="round" opacity="0.55"/>`;
    }
    // obliques and serratus teeth along the lit flank
    t += line(`M${n(tw * 0.44)} ${n(-L * 0.52)}Q${n(tw * 0.34)} ${n(-L * 0.36)} ${n(tw * 0.3)} ${n(-L * 0.14)}`, 0.75, 1.3);
    t += line(`M${n(tw * 0.52)} ${n(-L * 0.6)}l${n(-tw * 0.08)} ${n(L * 0.03)}M${n(tw * 0.5)} ${n(-L * 0.53)}l${n(-tw * 0.08)} ${n(L * 0.03)}`, 0.7, 1.1);
    // lat flare in shadow on the far side
    t += `<path d="M${n(-tw * 0.26)} ${n(-L * 0.3)}Q${n(-tw * 0.4)} ${n(-L * 0.6)} ${n(-tw * 0.56)} ${n(-L * 0.84)}L${n(-tw * 0.42)} ${n(-L * 0.76)}Q${n(-tw * 0.3)} ${n(-L * 0.56)} ${n(-tw * 0.2)} ${n(-L * 0.3)}Z" fill="${sk.shade}" opacity="0.5"/>`;
    t += `<circle cx="${n(tw * 0.2)}" cy="${n(-L * 0.1)}" r="1" fill="${sk.shade}"/>`;
  } else {
    // pectorals, sternum, abdomen, serratus — believable, not bodybuilder
    t += line(`M${n(-tw * 0.05)} ${n(-L * 0.62)}Q${n(tw * 0.25)} ${n(-L * 0.56)} ${n(tw * 0.5)} ${n(-L * 0.66)}`, 0.7, 1.1);
    t += line(`M${n(tw * 0.08)} ${n(-L * 0.92)}L${n(tw * 0.08)} ${n(-L * 0.62)}`, 0.45);
    t += line(`M${n(tw * 0.1)} ${n(-L * 0.5)}V${n(-L * 0.2)}M${n(tw * 0.12)} ${n(-L * 0.46)}h${n(tw * 0.18)}M${n(tw * 0.12)} ${n(-L * 0.34)}h${n(tw * 0.16)}`, 0.35);
    t += line(`M${n(-tw * 0.32)} ${n(-L * 0.6)}q${n(tw * 0.06)} ${n(L * 0.06)} ${n(tw * 0.02)} ${n(L * 0.14)}`, 0.35);
    t += line(`M${n(-tw * 0.16)} ${n(-L * 0.95)}Q${n(tw * 0.15)} ${n(-L * 0.9)} ${n(tw * 0.42)} ${n(-L * 0.95)}`, 0.4);
    t += `<circle cx="${n(tw * 0.2)}" cy="${n(-L * 0.18)}" r="0.9" fill="${sk.shade}"/>`;
  }
  // Jambavan's shaggy mantle
  if (st.fur) t += `<path d="M${n(-tw * 0.55)} ${n(-L * 0.5)}L${n(-tw * 0.6)} ${n(-L * 0.9)}Q${n(-tw * 0.2)} ${n(-L * 1.2)} ${n(tw * 0.3)} ${n(-L * 1.02)}L${n(tw * 0.1)} ${n(-L * 0.86)}L${n(-tw * 0.05)} ${n(-L * 0.74)}L${n(-tw * 0.2)} ${n(-L * 0.66)}L${n(-tw * 0.34)} ${n(-L * 0.56)}Z" fill="${st.fur}" ${ink(ow)}/><path d="M${n(tw * 0.0)} ${n(-L * 0.9)}Q${n(tw * 0.3)} ${n(-L * 0.7)} ${n(tw * 0.1)} ${n(-L * 0.45)}Q${n(tw * 0.25)} ${n(-L * 0.7)} ${n(0)} ${n(-L * 0.9)}Z" fill="#D8CDB6" opacity="0.8"/>`;
  if (st.shawl) {
    t += `<path d="M${n(-tw * 0.45)} ${n(-L * 0.9)}Q${n(tw * 0.2)} ${n(-L * 1.05)} ${n(tw * 0.5)} ${n(-L * 0.8)}L${n(tw * 0.46)} ${n(-L * 0.1)}Q${n(0)} ${n(L * 0.05)} ${n(-tw * 0.42)} ${n(-L * 0.18)}Z" fill="${st.shawl}" ${ink(ow)}/><path d="M${n(-tw * 0.38)} ${n(-L * 0.25)}Q${n(0)} ${n(-L * 0.05)} ${n(tw * 0.42)} ${n(-L * 0.18)}" fill="none" stroke="${C.verm}" stroke-width="2.4"/>`;
  }
  // sacred thread (yajnopavita) from the near shoulder across the chest
  if (st.thread) t += `<path d="M${n(tw * 0.36)} ${n(-L * 0.98)}Q${n(tw * 0.02)} ${n(-L * 0.5)} ${n(-tw * 0.3)} ${n(-L * 0.12)}" fill="none" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.08" opacity="0.5"/><path d="M${n(tw * 0.36)} ${n(-L * 0.98)}Q${n(tw * 0.02)} ${n(-L * 0.5)} ${n(-tw * 0.3)} ${n(-L * 0.12)}" fill="none" stroke="#FFF6E0" stroke-width="0.9"/>`;
  // necklace: gold collar + bead strand with a pendant
  if (st.necklace) {
    t +=
      `<path d="M${n(-tw * 0.16)} ${n(-L * 1.0)}Q${n(tw * 0.12)} ${n(-L * 0.8)} ${n(tw * 0.4)} ${n(-L * 0.96)}" fill="none" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.8"/><path d="M${n(-tw * 0.16)} ${n(-L * 1.0)}Q${n(tw * 0.12)} ${n(-L * 0.8)} ${n(tw * 0.4)} ${n(-L * 0.96)}" fill="none" stroke="${C.gold}" stroke-width="1.8"/>` +
      beads([[-tw * 0.24, -L * 0.96], [tw * 0.1, -L * 0.7], [tw * 0.46, -L * 0.9]], 2.6, 0.9, C.gold) +
      `<path d="M${n(tw * 0.1)} ${n(-L * 0.72)}l2 3l-2 3l-2 -3z" fill="${C.verm}" ${ink(0.6)}/>`;
    if (st.garland) {
      // a marigold garland, heavy and fragrant, swinging over the chest
      const gp: Pt[] = [];
      for (let i = 0; i <= 22; i++) {
        const u = i / 22;
        gp.push([-tw * 0.3 + u * tw * 0.78, -L * 1.0 + Math.sin(u * Math.PI) * L * 0.62]);
      }
      let gl = '';
      gp.forEach(([x, y], i) => {
        const c = i % 3 === 0 ? '#F2A01E' : i % 3 === 1 ? '#E8661A' : '#F7C83A';
        gl += `<circle cx="${n(x)}" cy="${n(y)}" r="2.3" fill="${c}" stroke="#7A3A0A" stroke-width="0.5"/>`;
        if (i % 4 === 2) gl += `<path d="M${n(x)} ${n(y + 1.5)}q2 2.6 -0.6 4.6q-1.6 -2.4 0.6 -4.6z" fill="#4E7A2E"/>`;
      });
      t += `<g opacity="0.95">${gl}</g>`;
    }
  } else if (st.child && !st.bare) {
    // a child's amulet thread
    t += `<path d="M${n(-tw * 0.18)} ${n(-L * 0.98)}Q${n(tw * 0.12)} ${n(-L * 0.8)} ${n(tw * 0.38)} ${n(-L * 0.94)}" fill="none" stroke="${C.verm}" stroke-width="1"/><circle cx="${n(tw * 0.12)}" cy="${n(-L * 0.82)}" r="1.5" fill="${C.gold}" ${ink(0.6)}/>`;
  }
  return t;
};

/** waist wrap with gold border, knot and front pleats */
const waist = (d: Defs, st: Style, L: number, tw: number, ow: number, child: boolean, gold: string) => {
  const top = -L * (child ? 0.2 : 0.22);
  const fill = silk(d, st.cloth);
  const w0 = tw * 0.36;
  const w1 = tw * 0.5;
  let t = `<path d="M${n(-w0)} ${n(top)}Q${n(0)} ${n(top - 2)} ${n(w0 + 1)} ${n(top)}L${n(w1 * 0.9)} ${n(L * 0.12)}Q${n(0)} ${n(L * 0.2)} ${n(-w1 * 0.85)} ${n(L * 0.1)}Z" fill="${fill}" ${ink(ow)}/>`;
  // front pleats (kachha) falling between the legs
  t += `<path d="M${n(tw * 0.12)} ${n(top + 2)}L${n(tw * 0.34)} ${n(L * (child ? 0.42 : 0.6))}L${n(tw * 0.18)} ${n(L * (child ? 0.48 : 0.68))}L${n(tw * 0.04)} ${n(L * (child ? 0.42 : 0.62))}Z" fill="${fill}" ${ink(ow * 0.9)}/>`;
  t += `<path d="M${n(tw * 0.18)} ${n(top + 4)}L${n(tw * 0.22)} ${n(L * (child ? 0.4 : 0.58))}M${n(tw * 0.26)} ${n(top + 4)}L${n(tw * 0.28)} ${n(L * (child ? 0.4 : 0.56))}M${n(-w0 * 0.6)} ${n(top + 3)}Q${n(-w0 * 0.2)} ${n(L * 0.06)} ${n(w0 * 0.2)} ${n(L * 0.1)}" fill="none" stroke="${darker(shadeOf(st.cloth))}" stroke-width="1.3" stroke-linecap="round" opacity="0.6"${soft(0.5)}/>`;
  // gold waistband with a knot
  t += `<path d="M${n(-w0 - 1)} ${n(top)}Q${n(0)} ${n(top - 2.5)} ${n(w0 + 2)} ${n(top)}" fill="none" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="2.57"/><path d="M${n(-w0 - 1)} ${n(top)}Q${n(0)} ${n(top - 2.5)} ${n(w0 + 2)} ${n(top)}" fill="none" stroke="${st.bare ? shadeOf(st.cloth) : gold}" stroke-width="2.6"/>`;
  // the knot: cloth, with its ends hanging
  t += st.bare
    ? `<path d="M${n(tw * 0.2)} ${n(top)}l${n(-1.2)} ${n(5)}l${n(1.6)} ${n(-0.4)}l${n(0.8)} ${n(4.6)}l${n(1.2)} ${n(-0.8)}Z" fill="${shadeOf(st.cloth)}" stroke="#2A0E06" stroke-width="0.5"/><ellipse cx="${n(tw * 0.2)}" cy="${n(top)}" rx="${child ? 1.8 : 2.2}" ry="${child ? 1.4 : 1.7}" fill="${shadeOf(st.cloth)}" stroke="#2A0E06" stroke-width="0.6"/>`
    : `<circle cx="${n(tw * 0.2)}" cy="${n(top)}" r="${child ? 1.8 : 2.2}" fill="${st.sash}" ${ink(0.8)}/>`;
  return t;
};

/** the gada — Hanuman's mace. (at) = grip, angle in deg (0 = head pointing up) */
export const mace = (at: Pt, angle: number, size: number) =>
  `<g transform="translate(${n(at[0])} ${n(at[1])}) rotate(${n(angle)})">` +
  `<path d="M0 ${n(size * 0.7)}V${n(-size * 2)}" ${ink(size * 0.3 + 2.6)}/><path d="M0 ${n(size * 0.7)}V${n(-size * 2)}" stroke="${C.gold}" stroke-width="${n(size * 0.3)}" stroke-linecap="round"/>` +
  `<path d="M${n(-size * 0.06)} ${n(size * 0.5)}V${n(-size * 1.9)}" stroke="#FFF2C0" stroke-width="${n(size * 0.08)}" opacity="0.7"/>` +
  `<circle cy="${n(size * 0.78)}" r="${n(size * 0.22)}" fill="${C.gold}" ${ink(1.2)}/>` +
  `<ellipse cy="${n(-size * 2.75)}" rx="${n(size * 0.82)}" ry="${n(size * 0.96)}" fill="${C.gold}" ${ink(1.8)}/>` +
  `<path d="M${n(-size * 0.82)} ${n(-size * 2.75)}Q0 ${n(-size * 2.45)} ${n(size * 0.82)} ${n(-size * 2.75)}M${n(-size * 0.5)} ${n(-size * 3.4)}Q0 ${n(-size * 3.2)} ${n(size * 0.5)} ${n(-size * 3.4)}M0 ${n(-size * 3.7)}V${n(-size * 1.8)}" fill="none" ${ink(1)}/>` +
  `<path d="M${n(-size * 0.45)} ${n(-size * 3.2)}Q${n(-size * 0.62)} ${n(-size * 2.8)} ${n(-size * 0.42)} ${n(-size * 2.3)}" fill="none" stroke="#FFF4C8" stroke-width="${n(size * 0.14)}" stroke-linecap="round" opacity="0.8"/>` +
  `<path d="M${n(-size * 0.5)} ${n(-size * 1.95)}H${n(size * 0.5)}" ${ink(size * 0.22 + 2)}/><path d="M${n(-size * 0.5)} ${n(-size * 1.95)}H${n(size * 0.5)}" stroke="${C.gold}" stroke-width="${n(size * 0.22)}"/>` +
  `<circle cy="${n(-size * 3.85)}" r="${n(size * 0.18)}" fill="${C.verm}" ${ink(1)}/>` +
  `<circle cy="${n(-size * 2.75)}" r="${n(size * 0.16)}" fill="${C.verm}"/></g>`;

// ---------------------------------------------------------------------------
// Noble figures: silhouettes with halos (Rama, Lakshmana, Sita), sages, gods

export type NobleKind = 'rama' | 'lakshmana' | 'sage' | 'god' | 'indra' | 'vayu' | 'bharata' | 'guard' | 'kubera' | 'rakshasa' | 'rakshasi' | 'ravana' | 'indrajit' | 'kalanemi' | 'sushena';

/** realistic people: real skin tones, silk and bark-cloth, jewellery */
type NobleStyle = {
  skin: Skin;
  cloth: string;
  hair: string;
  crown: Crown;
  halo?: string;
  beard?: string;
  bow?: boolean;
  scarf?: string;
  fangs?: boolean;
  belly?: boolean;
  heads?: number;
  robe?: boolean;
  necklace?: boolean;
  thread?: boolean;
};

const skin = (base: string, shade: string, rim: string): Skin => ({ base, shade, rim, back: shade });
const NOBLES: Record<NobleKind, NobleStyle> = {
  // Rama: dusky (shyama) skin, bark-cloth of the exile, matted hair
  rama: { skin: skin('#7A5C50', '#3A2420', '#FFD9A0'), cloth: '#B88A42', hair: '#16100E', crown: 'jata', halo: '#FFD77A', bow: true, thread: true, necklace: true },
  lakshmana: { skin: skin('#C08A5E', '#6A3E22', '#FFD9A8'), cloth: '#A8783A', hair: '#1E140E', crown: 'jata', halo: '#FFE3A0', bow: true, thread: true },
  bharata: { skin: skin('#86665A', '#3E2A24', '#FFD9A8'), cloth: '#C8B48A', hair: '#1E140E', crown: 'jata', bow: true, thread: true },
  sage: { skin: skin('#B07A52', '#5E3A22', '#FFD8A8'), cloth: '#D9822E', hair: '#E8E2D6', crown: 'jata', beard: '#E8E2D6', halo: '#FFF0C0', robe: true, thread: true },
  god: { skin: skin('#B88660', '#5E3A24', '#FFE0B0'), cloth: '#8A2A3A', hair: '#1E140E', crown: 'mukut', halo: '#FFE6A0', robe: true, necklace: true },
  indra: { skin: skin('#D2A062', '#7A5030', '#FFF0C0'), cloth: '#B8341E', hair: '#1E140E', crown: 'mukut', halo: '#FFF2C0', robe: true, necklace: true },
  vayu: { skin: skin('#B8906E', '#5E4434', '#E8F0FF'), cloth: '#2E4A7A', hair: '#2A2028', crown: 'mukut', scarf: '#E8EEF6', robe: true, necklace: true },
  guard: { skin: skin('#7A5440', '#3A2418', '#E8B890'), cloth: '#7A1E1A', hair: '#1A1210', crown: 'helmet' },
  kubera: { skin: skin('#C8945A', '#6E4826', '#FFE6B0'), cloth: '#2E7A4E', hair: '#1E140E', crown: 'mukut', halo: '#FFF2C0', belly: true, necklace: true },
  rakshasa: { skin: skin('#6A4E44', '#2E1E1A', '#E89A70'), cloth: '#5A1A22', hair: '#120C0A', crown: 'helmet', fangs: true, beard: '#1A100C' },
  rakshasi: { skin: skin('#6E4A44', '#341E1A', '#E8A080'), cloth: '#7A1A2A', hair: '#120C0A', crown: 'mukut', fangs: true },
  ravana: { skin: skin('#5E463C', '#2A1A14', '#FFC890'), cloth: '#6A1414', hair: '#100A08', crown: 'mukut', fangs: true, heads: 5, beard: '#120A08', necklace: true, robe: true },
  indrajit: { skin: skin('#5A4640', '#261814', '#B8D8FF'), cloth: '#3A1A3A', hair: '#100A08', crown: 'mukut', bow: true, necklace: true },
  kalanemi: { skin: skin('#8A6A50', '#40281A', '#E0C0A0'), cloth: '#C8682A', hair: '#3A3028', crown: 'jata', beard: '#4A3A30', fangs: true, robe: true },
  sushena: { skin: skin('#9A6E4A', '#4E3220', '#FFD8A8'), cloth: '#E0CCA0', hair: '#D8D0C0', crown: 'jata', beard: '#D8D0C0', robe: true, thread: true },
};

/** halo: soft glow + beaded ring + short rays */
export const halo = (d: Defs, cx: number, cy: number, r: number, color: string) => {
  let rays = '';
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    rays += `M${n(cx + Math.cos(a) * r * 1.08)} ${n(cy + Math.sin(a) * r * 1.08)}L${n(cx + Math.cos(a) * r * (i % 2 ? 1.28 : 1.42))} ${n(cy + Math.sin(a) * r * (i % 2 ? 1.28 : 1.42))}`;
  }
  return (
    glow(d, cx, cy, r * 2.6, color, 0.55, anim('hl-breathe', 6)) +
    `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${color}" opacity="0.35"/>` +
    `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="none" stroke="${C.gold}" stroke-width="2"/>` +
    `<path d="${rays}" stroke="${C.gold}" stroke-width="1.6" stroke-linecap="round" opacity="0.85"/>`
  );
};

const darker = (c: string) => {
  const m = /^#([0-9a-f]{6})$/i.exec(c);
  if (!m) return c;
  const v = parseInt(m[1]!, 16);
  const f = (x: number) => Math.round(x * 0.68);
  return '#' + ((f(v >> 16) << 16) | (f((v >> 8) & 255) << 8) | f(v & 255)).toString(16).padStart(6, '0');
};

export const noble = (d: Defs, kind: NobleKind, o: FigOpts) => {
  const ns = NOBLES[kind];
  const st: Style = {
    bones: BONES.human,
    skin: ns.skin,
    muzzle: ns.skin.base,
    muzzleShade: ns.skin.shade,
    hair: ns.hair,
    cloth: ns.cloth,
    cloth2: C.gold,
    sash: C.gold,
    head: 'human',
    crown: ns.crown,
    ...(ns.thread ? { thread: true } : {}),
    ...(ns.necklace ? { necklace: true } : {}),
    ...(ns.beard ? { beard: ns.beard } : {}),
    ...(ns.fangs ? { fangs: true } : {}),
  };
  const pose: Pose = typeof o.pose === 'string' ? POSES[o.pose] : (o.pose ?? POSES.archer);
  const x: Extras = {
    noSash: true,
    ...(ns.robe ? { robe: true } : {}),
    ...(ns.belly ? { belly: true } : {}),
    ...(ns.heads ? { heads: ns.heads } : {}),
    under: (j, R) => {
      let u = '';
      if (ns.halo) u += halo(d, j.head[0], j.head[1] - 2, R * 2.3, ns.halo);
      if (ns.bow) u += `<g transform="translate(${n(j.bs[0])} ${n(j.bs[1])}) rotate(${n(pose.torso - 28)})"><rect x="-4" y="-6" width="8" height="30" rx="2" fill="${d.lgrad([[0, '#3A2414'], [0.5, '#7A4A2A'], [1, '#3A2414']], 0, 0, 1, 0)}" ${ink(2)}/><path d="M-2 -6l-2 -8M1 -6l0 -9M3 -6l3 -8" ${ink(1.6, C.gold)}/></g>`;
      if (ns.scarf) u += `<path d="M${n(j.bs[0])} ${n(j.bs[1])}C${n(j.bs[0] - 30)} ${n(j.bs[1] - 30)} ${n(j.bs[0] - 60)} ${n(j.bs[1] + 10)} ${n(j.bs[0] - 90)} ${n(j.bs[1] - 18)}C${n(j.bs[0] - 70)} ${n(j.bs[1] + 20)} ${n(j.bs[0] - 40)} ${n(j.bs[1] + 4)} ${n(j.bs[0] - 8)} ${n(j.bs[1] + 16)}Z" fill="${silk(d, ns.scarf)}" ${ink(1.4)} ${anim('hl-sway', 4)}/>`;
      return u;
    },
    over: (j) => (ns.bow && pose === POSES.archer ? bow(j.fh, 0, 1) : ''),
  };
  return paint(d, st, { ...o, pose, face: o.face ?? (ns.fangs ? 'fierce' : 'calm') }, false, x);
};

/** tall bow held vertically at the grip */
export const bow = (at: Pt, angle: number, s: number) =>
  `<g transform="translate(${n(at[0])} ${n(at[1])}) rotate(${n(angle)}) scale(${n(s)})">` +
  `<path d="M2 -50Q22 0 2 50" fill="none" ${ink(6)}/><path d="M2 -50Q22 0 2 50" fill="none" stroke="${C.gold}" stroke-width="3" stroke-linecap="round"/>` +
  `<path d="M2 -50L2 50" stroke="${C.cream}" stroke-width="1" opacity="0.9"/><rect x="7" y="-5" width="6" height="10" rx="2" fill="${C.verm}" ${ink(1.4)}/></g>`;

/** Sita seated, seen from behind: draped sari over head, single braid, halo */
export const sitaSeated = (d: Defs, x: number, y: number, s: number, ring = false) => {
  const sari = '#D9A04A';
  return (
    `<g transform="translate(${n(x)} ${n(y)}) scale(${n(s)})">` +
    halo(d, 0, -62, 20, '#FFF0C0') +
    `<path d="M-34 0Q-36 -30 -16 -46Q-14 -66 0 -70Q14 -66 16 -46Q36 -30 34 0Z" fill="${d.dots(sari, C.verm, 7, 0.9, 0.6)}" ${ink(2.6)}/>` +
    `<path d="M-30 -2Q0 -8 30 -2" fill="none" stroke="${C.verm}" stroke-width="5"/><path d="M-30 -2Q0 -8 30 -2" fill="none" stroke="${C.gold}" stroke-width="1.6" stroke-dasharray="2 3"/>` +
    `<path d="M-15 -45Q-10 -36 -6 -20" fill="none" stroke="${C.verm}" stroke-width="4"/>` +
    `<circle cy="-60" r="11" fill="${sari}" ${ink(2.4)}/>` +
    `<path d="M-10 -64Q0 -74 10 -64" fill="none" stroke="${C.verm}" stroke-width="3"/>` +
    // the single braid of a waiting wife (ekaveni)
    `<path d="M2 -52Q4 -36 0 -18" fill="none" ${ink(5)}/><path d="M2 -52Q4 -36 0 -18" fill="none" stroke="#3A2A22" stroke-width="3" stroke-dasharray="3 2"/>` +
    (ring
      ? `<path d="M18 -36Q30 -44 38 -54" fill="none" ${ink(6)}/><path d="M18 -36Q30 -44 38 -54" fill="none" stroke="#E3B07A" stroke-width="3.6" stroke-linecap="round"/>` +
        glow(d, 42, -58, 16, '#FFE7A0', 0.9, anim('hl-pulse', 3)) +
        `<circle cx="42" cy="-58" r="4" fill="none" stroke="${C.gold}" stroke-width="2.4"/><circle cx="42" cy="-62" r="1.8" fill="${C.verm}"/>`
      : '') +
    `</g>`
  );
};

// ---------------------------------------------------------------------------
// Weapons

const steel = '#D8E0EC';
/** trishula: (at) = grip, angle 0 = prongs up */
export const trident = (at: Pt, angle: number, s: number) =>
  `<g transform="translate(${n(at[0])} ${n(at[1])}) rotate(${n(angle)})">` +
  `<path d="M0 ${n(s * 1.4)}V${n(-s * 3.4)}" ${ink(s * 0.24 + 2.4)}/><path d="M0 ${n(s * 1.4)}V${n(-s * 3.4)}" stroke="#7A4A2A" stroke-width="${n(s * 0.24)}" stroke-linecap="round"/>` +
  `<path d="M${n(-s * 0.9)} ${n(-s * 3.9)}Q${n(-s * 0.95)} ${n(-s * 3.2)} 0 ${n(-s * 3.25)}Q${n(s * 0.95)} ${n(-s * 3.2)} ${n(s * 0.9)} ${n(-s * 3.9)}L${n(s * 0.62)} ${n(-s * 3.5)}Q${n(s * 0.4)} ${n(-s * 3.42)} ${n(s * 0.16)} ${n(-s * 3.46)}L0 ${n(-s * 4.7)}L${n(-s * 0.16)} ${n(-s * 3.46)}Q${n(-s * 0.4)} ${n(-s * 3.42)} ${n(-s * 0.62)} ${n(-s * 3.5)}Z" fill="${steel}" ${ink(1.6)}/>` +
  `<path d="M${n(-s * 0.4)} ${n(-s * 3.2)}h${n(s * 0.8)}" ${ink(s * 0.2 + 1.6, C.gold)}/></g>`;
/** khadga: a broad, curving sword */
export const sword = (at: Pt, angle: number, s: number) =>
  `<g transform="translate(${n(at[0])} ${n(at[1])}) rotate(${n(angle)})">` +
  `<path d="M${n(-s * 0.2)} 0C${n(-s * 0.3)} ${n(-s * 1.4)} ${n(-s * 0.1)} ${n(-s * 2.6)} ${n(s * 0.5)} ${n(-s * 3.4)}C${n(s * 0.55)} ${n(-s * 2.4)} ${n(s * 0.45)} ${n(-s * 1.2)} ${n(s * 0.22)} 0Z" fill="${steel}" ${ink(1.6)}/>` +
  `<path d="M${n(-s * 0.05)} ${n(-s * 0.3)}C${n(-s * 0.1)} ${n(-s * 1.4)} ${n(s * 0.05)} ${n(-s * 2.4)} ${n(s * 0.42)} ${n(-s * 3.1)}" fill="none" stroke="#FFFFFF" stroke-width="${n(s * 0.08)}" opacity="0.8"/>` +
  `<path d="M${n(-s * 0.5)} 0h${n(s * 1.0)}" ${ink(s * 0.18 + 1.6, C.gold)}/><path d="M0 0v${n(s * 0.6)}" ${ink(s * 0.2 + 1.4, '#5A2A1A')}/></g>`;
export const shieldDisc = (at: Pt, s: number) =>
  `<circle cx="${n(at[0])}" cy="${n(at[1])}" r="${n(s * 1.2)}" fill="#8A2A1E" ${ink(2)}/><circle cx="${n(at[0])}" cy="${n(at[1])}" r="${n(s * 0.92)}" fill="none" stroke="${C.gold}" stroke-width="${n(s * 0.14)}"/>` +
  [0, 1, 2, 3].map((i) => `<circle cx="${n(at[0] + Math.cos(i * 1.57 + 0.6) * s * 0.55)}" cy="${n(at[1] + Math.sin(i * 1.57 + 0.6) * s * 0.55)}" r="${n(s * 0.14)}" fill="${C.gold}"/>`).join('') +
  `<circle cx="${n(at[0])}" cy="${n(at[1])}" r="${n(s * 0.24)}" fill="${C.gold}" ${ink(1)}/>`;

// ---------------------------------------------------------------------------
// Lankini — the four-armed guardian of Lanka's gate

export type GuardianOpts = { x: number; y: number; s?: number; facing?: 1 | -1; rot?: number; stagger?: boolean };

export const guardian = (d: Defs, o: GuardianOpts) => {
  curD = d;
  const b: Bones = { torso: 44, neck: 5, ua: 24, fa: 22, th: 38, sh: 36, headR: 10.6, arm: 10.4, leg: 13, torsoW: 38, tail: 0, tailSeg: 0 };
  const st = !!o.stagger;
  const pose: Pose = st
    ? { torso: -34, head: -34, fa: [150, 196], ba: [-140, -100], fl: [54, 4], bl: [-22, 8] }
    : { torso: 8, head: 6, fa: [74, 140], ba: [150, 172], fl: [28, 2], bl: [-32, -4] };
  const j = solve(b, pose);
  const sk: Skin = { base: '#6A4434', shade: '#2A1610', rim: '#F0A070', back: '#46281C' };
  const R = b.headR;
  const ow = 1.3;
  const L = Math.hypot(j.neck[0] - j.hip[0], j.neck[1] - j.hip[1]);
  const tw = b.torsoW;
  const tdeg = (Math.atan2(j.neck[1] - j.hip[1], j.neck[0] - j.hip[0]) * 180) / Math.PI + 90;
  // two extra arms rise from the same shoulders
  const xa = (sh: Pt, a1: number, a2: number): [Pt, Pt, Pt] => {
    const e = add(sh, dir(a1), b.ua * 0.95);
    return [sh, e, add(e, dir(a2), b.fa * 0.95)];
  };
  const xBack = st ? xa(j.bs, -100, -60) : xa(j.bs, -70, -10);
  const xFront = st ? xa(j.fs, 200, 230) : xa(j.fs, 34, 96);
  let out = '';
  // wild hair: a dark mane of flame-like locks behind the head
  let hair = '';
  for (let i = 0; i < 13; i++) {
    const a = rad(-150 + i * 22);
    const len = R * (i % 2 ? 2.1 : 2.9);
    const p0: Pt = [j.head[0] + Math.sin(a - 0.42) * R * 0.9, j.head[1] - Math.cos(a - 0.42) * R * 0.9];
    const p1: Pt = [j.head[0] + Math.sin(a) * len, j.head[1] - Math.cos(a) * len];
    const p2: Pt = [j.head[0] + Math.sin(a + 0.42) * R * 0.9, j.head[1] - Math.cos(a + 0.42) * R * 0.9];
    hair += `M${n(p0[0])} ${n(p0[1])}Q${n((p0[0] + p1[0]) / 2 - 3)} ${n((p0[1] + p1[1]) / 2)} ${n(p1[0])} ${n(p1[1])}Q${n((p2[0] + p1[0]) / 2 + 3)} ${n((p2[1] + p1[1]) / 2)} ${n(p2[0])} ${n(p2[1])}Z`;
  }
  out += `<path d="${hair}" fill="#1A1020" ${ink(ow)}/><path d="${hair}" fill="none" stroke="#8A2A3A" stroke-width="1" opacity="0.7"/>`;
  const backSk: Skin = { ...sk, base: sk.back };
  // far arms + far leg
  out += fleshGroup(armSegs(xBack[0], xBack[1], xBack[2], b.arm * 0.9, false), handPath(xBack[1], xBack[2], b.arm * 0.8, true), backSk, sk.back, ow, { rim: null });
  out += fleshGroup(armSegs(j.bs, j.be, j.bh, b.arm * 0.95, false), handPath(j.be, j.bh, b.arm * 0.85, true), backSk, sk.back, ow, { rim: null });
  out += band(mix(j.be, j.bh, 0.88), sub(j.bh, j.be), b.arm * 0.6, 1.6);
  out += fleshGroup(legSegs(j.bhip, j.bk, j.bf, b.leg * 0.95, false), footPath(j.bk, j.bf, b.leg * 0.85, false), backSk, sk.back, ow, { rim: null });
  out += band(mix(j.bk, j.bf, 0.92), sub(j.bf, j.bk), b.leg * 0.5, 1.8);
  // the raised trident in the far hand, a shield on the far lower arm
  if (!st) out += trident(j.bh, 6, 14) + shieldDisc(xBack[2], 11);
  // torso: armoured bodice, narrow waist, tiger-skin skirt
  const skinG = d.lgrad([[0, sk.shade], [0.4, sk.base], [0.85, sk.base], [1, sk.rim]], 0, 0, 1, 0);
  let t = `<path d="${smooth([[-tw * 0.3, 3], [-tw * 0.28, -L * 0.36], [-tw * 0.44, -L * 0.78], [-tw * 0.36, -L * 1.0], [0, -L * 1.06], [tw * 0.42, -L * 0.98], [tw * 0.52, -L * 0.78], [tw * 0.34, -L * 0.42], [tw * 0.3, 3]], true, 0.95)}" fill="${skinG}" ${ink(ow)}/>`;
  // muscled midriff: the abdominal plane, ribs and obliques in soft shade
  t +=
    `<path d="M${n(-tw * 0.2)} ${n(-L * 0.5)}Q${n(0)} ${n(-L * 0.56)} ${n(tw * 0.22)} ${n(-L * 0.5)}M${n(-tw * 0.18)} ${n(-L * 0.36)}Q${n(0)} ${n(-L * 0.4)} ${n(tw * 0.2)} ${n(-L * 0.36)}M${n(-tw * 0.16)} ${n(-L * 0.24)}Q${n(0)} ${n(-L * 0.27)} ${n(tw * 0.18)} ${n(-L * 0.24)}M${n(0)} ${n(-L * 0.56)}V${n(-L * 0.2)}" fill="none" stroke="${sk.shade}" stroke-width="1.6" opacity="0.6"${soft(0.8)}/>` +
    `<path d="M${n(-tw * 0.3)} ${n(-L * 0.6)}Q${n(-tw * 0.22)} ${n(-L * 0.35)} ${n(-tw * 0.26)} ${n(-L * 0.18)}M${n(tw * 0.34)} ${n(-L * 0.6)}Q${n(tw * 0.26)} ${n(-L * 0.35)} ${n(tw * 0.28)} ${n(-L * 0.18)}" fill="none" stroke="${sk.shade}" stroke-width="2.4" opacity="0.5"${soft(1.2)}/>` +
    `<ellipse cx="${n(tw * 0.2)}" cy="${n(-L * 0.38)}" rx="${n(tw * 0.1)}" ry="${n(L * 0.12)}" fill="${sk.rim}" opacity="0.35"${soft(1.2)}/>`;
  // gold breastplate: embossed, shaded, with a central boss and a rim of rivets
  const plate = d.lgrad([[0, '#5A3A10'], [0.35, '#C8922E'], [0.6, '#FFE08A'], [0.8, '#D9A93B'], [1, '#7A5018']], 0, 0, 1, 0.2);
  t +=
    `<path d="M${n(-tw * 0.44)} ${n(-L * 0.86)}Q${n(tw * 0.04)} ${n(-L * 0.98)} ${n(tw * 0.52)} ${n(-L * 0.84)}L${n(tw * 0.46)} ${n(-L * 0.58)}Q${n(tw * 0.04)} ${n(-L * 0.5)} ${n(-tw * 0.38)} ${n(-L * 0.6)}Z" fill="${plate}" ${ink(1.4)}/>` +
    `<path d="M${n(-tw * 0.36)} ${n(-L * 0.64)}Q${n(-tw * 0.18)} ${n(-L * 0.86)} ${n(tw * 0.02)} ${n(-L * 0.7)}Q${n(tw * 0.22)} ${n(-L * 0.88)} ${n(tw * 0.44)} ${n(-L * 0.64)}" fill="none" stroke="#5A3A10" stroke-width="1.2" opacity="0.8"/>` +
    `<circle cx="${n(tw * 0.04)}" cy="${n(-L * 0.62)}" r="3.2" fill="${d.rgrad([[0, '#FF8A7A'], [0.5, '#B8141A'], [1, '#4A0A0A']])}" ${ink(0.8)}/>` +
    [0, 1, 2, 3, 4, 5, 6].map((i) => `<circle cx="${n(-tw * 0.38 + i * tw * 0.14)}" cy="${n(-L * 0.6 + Math.sin((i / 6) * Math.PI) * L * 0.07)}" r="0.9" fill="#FFF4C8"/>`).join('') +
    `<path d="M${n(-tw * 0.3)} ${n(-L * 0.84)}Q${n(-tw * 0.1)} ${n(-L * 0.9)} ${n(tw * 0.06)} ${n(-L * 0.88)}" fill="none" stroke="#FFFBE0" stroke-width="1.6" opacity="0.7" stroke-linecap="round"/>`;
  // garland of skulls
  const skulls: Pt[] = [];
  for (let i = 0; i < 6; i++) skulls.push([-tw * 0.3 + i * tw * 0.15, -L * 0.98 + Math.sin((i / 5) * Math.PI) * L * 0.5]);
  t += `<path d="${smooth(skulls, false, 1)}" fill="none" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="0.92"/>` + skulls.map(([x, y]) => `<circle cx="${n(x)}" cy="${n(y)}" r="2.6" fill="#EDE2C8" ${ink(1)}/><circle cx="${n(x + 0.8)}" cy="${n(y - 0.3)}" r="0.7" fill="${C.ink}"/>`).join('');
  t += `<path d="M${n(-tw * 0.42)} ${n(-L * 0.16)}L${n(tw * 0.42)} ${n(-L * 0.16)}L${n(tw * 0.62)} ${n(L * 0.46)}L${n(tw * 0.3)} ${n(L * 0.38)}L${n(tw * 0.08)} ${n(L * 0.5)}L${n(-tw * 0.18)} ${n(L * 0.38)}L${n(-tw * 0.62)} ${n(L * 0.46)}Z" fill="#D9862A" ${ink(ow)}/>`;
  t += `<path d="M${n(-tw * 0.3)} ${n(-L * 0.06)}l${n(tw * 0.1)} ${n(L * 0.14)}M${n(-tw * 0.05)} ${n(-L * 0.08)}l${n(tw * 0.06)} ${n(L * 0.2)}M${n(tw * 0.2)} ${n(-L * 0.06)}l${n(tw * 0.08)} ${n(L * 0.16)}M${n(-tw * 0.45)} ${n(L * 0.2)}l${n(tw * 0.14)} ${n(L * 0.08)}M${n(tw * 0.38)} ${n(L * 0.18)}l${n(tw * 0.12)} ${n(L * 0.12)}" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.36" stroke-linecap="round"/>`;
  t += `<path d="M${n(-tw * 0.44)} ${n(-L * 0.16)}H${n(tw * 0.44)}" ${ink(5)}/><path d="M${n(-tw * 0.44)} ${n(-L * 0.16)}H${n(tw * 0.44)}" stroke="${C.gold}" stroke-width="3"/>`;
  out += `<g transform="rotate(${n(tdeg)})">${t}</g>`;
  // near leg
  out += fleshGroup(legSegs(j.fhip, j.fk, j.ff, b.leg, false), footPath(j.fk, j.ff, b.leg * 0.85, false), sk, sk.base, ow, { rim: sk.rim });
  out += band(mix(j.fk, j.ff, 0.92), sub(j.ff, j.fk), b.leg * 0.5, 1.8);
  // neck
  out += fleshGroup([{ a: j.neck, b: add(j.head, unit(sub(j.neck, j.head)), R * 0.6), prof: [[0, R * 1.1], [1, R * 0.9]] }], '', sk, sk.base, ow, { rim: null });
  // head: a fierce human face — burning eyes, a roaring fanged mouth — under a spiked crown
  const lst: Style = { bones: b, skin: sk, muzzle: sk.base, muzzleShade: sk.shade, hair: '#140A10', cloth: '#5A0E12', cloth2: C.gold, sash: C.gold, head: 'human', crown: 'none', fangs: true };
  const hd =
    head(d, lst, R, 'snarl', 'marked', false, true) +
    `<path d="M${n(-R * 0.86)} ${n(-R * 0.46)}L${n(-R * 0.96)} ${n(-R * 1.4)}L${n(-R * 0.56)} ${n(-R * 0.98)}L${n(-R * 0.32)} ${n(-R * 1.9)}L${n(0)} ${n(-R * 1.08)}L${n(R * 0.32)} ${n(-R * 1.9)}L${n(R * 0.48)} ${n(-R * 0.98)}L${n(R * 0.86)} ${n(-R * 1.4)}L${n(R * 0.86)} ${n(-R * 0.6)}Q${n(0)} ${n(-R * 1.0)} ${n(-R * 0.86)} ${n(-R * 0.46)}Z" fill="${d.lgrad([[0, '#7A5018'], [0.5, '#F0C458'], [1, '#8A5A16']], 0, 0, 1, 0)}" ${ink(1.2)}/>` +
    `<circle cx="${n(R * 0.0)}" cy="${n(-R * 0.82)}" r="${n(R * 0.16)}" fill="${C.verm}" ${ink(0.8)}/>` +
    `<path d="M${n(-R * 0.6)} ${n(-R * 0.62)}Q${n(-R * 0.1)} ${n(-R * 0.9)} ${n(R * 0.4)} ${n(-R * 0.88)}" fill="none" stroke="#FFFBE0" stroke-width="${n(R * 0.08)}" opacity="0.6"/>`;
  // near arms (drawn over the body) with the sword
  out += fleshGroup(armSegs(xFront[0], xFront[1], xFront[2], b.arm * 0.92, false), handPath(xFront[1], xFront[2], b.arm * 0.8, true), sk, sk.base, ow, { rim: sk.rim });
  out += band(mix(xFront[1], xFront[2], 0.88), sub(xFront[2], xFront[1]), b.arm * 0.6, 1.6);
  out += `<g transform="translate(${n(j.head[0])} ${n(j.head[1])}) rotate(${n(j.headDeg * 0.6)})">${hd}</g>`;
  out += fleshGroup(armSegs(j.fs, j.fe, j.fh, b.arm, false), handPath(j.fe, j.fh, b.arm * 0.85, true), sk, sk.base, ow, { rim: sk.rim });
  out += band(mix(j.fs, j.fe, 0.3), sub(j.fe, j.fs), b.arm * 1.1, 2) + band(mix(j.fe, j.fh, 0.88), sub(j.fh, j.fe), b.arm * 0.6, 1.6);
  out += `<ellipse cx="${n(j.fs[0])}" cy="${n(j.fs[1] + 2)}" rx="${n(b.arm * 0.95)}" ry="${n(b.arm * 0.7)}" fill="${d.lgrad([[0, '#5A3A10'], [0.5, '#F0C458'], [1, '#8A5A16']], 0, 0, 1, 0.4)}" ${ink(1.2)}/><path d="M${n(j.fs[0] - b.arm * 0.7)} ${n(j.fs[1] + 2)}q${n(b.arm * 0.7)} ${n(-b.arm * 0.6)} ${n(b.arm * 1.4)} 0" fill="none" stroke="#5A3A10" stroke-width="1"/>`;
  if (!st) out += sword(j.fh, 30, 14);
  const s = o.s ?? 1;
  const f = o.facing ?? 1;
  const minY = Math.max(j.ff[1], j.bf[1]) + b.leg * 0.4;
  return `<g transform="translate(${n(o.x)} ${n(o.y)}) rotate(${n(o.rot ?? 0)}) scale(${n(s * f)} ${n(s)}) translate(0 ${n(-minY)})">${out}</g>`;
};

// ---------------------------------------------------------------------------
// Sita — seated in the Ashoka grove: a realistic three-quarter face, long
// dark hair, a draped silk sari; sorrowing and dignified

export type SitaOpts = { x: number; y: number; s?: number; facing?: 1 | -1; gesture?: 'sorrow' | 'give' | 'ring' };

const SITA_SKIN: Skin = { base: '#C98E62', shade: '#7A4A2E', rim: '#FFDDB8', back: '#A87048' };

/** a woman's head in three-quarter view, turned toward +x; origin = centre of the cranium */
const womanHead = (d: Defs, R: number, sk: Skin, o: { tear: boolean; look: Face; sari: string; border: string }) => {
  const hairFill = d.lgrad([[0, '#0E0806'], [0.55, '#24160E'], [1, '#4A3020']], 0, 0, 1, 0.3);
  let h = '';
  // hair mass behind the head
  h += `<path d="${smooth([[R * 0.2, -R * 1.1], [-R * 0.9, -R * 0.8], [-R * 1.12, R * 0.3], [-R * 0.9, R * 1.25], [-R * 0.3, R * 1.1], [-R * 0.1, R * 0.2]], true, 0.9)}" fill="${hairFill}"/>`;
  // the face: an oval turned three-quarters, the far cheek on the right
  const face: Pt[] = [
    [-R * 0.58, R * 0.42],
    [-R * 0.74, -R * 0.3],
    [-R * 0.5, -R * 0.88],
    [R * 0.12, -R * 1.02],
    [R * 0.7, -R * 0.74],
    [R * 0.88, -R * 0.2],
    [R * 0.86, R * 0.24],
    [R * 0.72, R * 0.62],
    [R * 0.48, R * 0.94],
    [R * 0.24, R * 1.04],
    [-R * 0.08, R * 0.92],
  ];
  h += `<path d="${smooth(face, true, 0.95)}" fill="${d.lgrad([[0, sk.back], [0.45, sk.base], [0.8, sk.base], [1, sk.shade]], 0, 0, 1, 0)}" stroke="#3A2016" stroke-width="${n(R * 0.05)}" stroke-opacity="0.55"/>`;
  // modelling: the near cheek lit, the far side and under the jaw in shade
  h +=
    `<ellipse cx="${n(-R * 0.05)}" cy="${n(R * 0.28)}" rx="${n(R * 0.36)}" ry="${n(R * 0.26)}" fill="${sk.rim}" opacity="0.45"${soft(R * 0.12)}/>` +
    `<path d="M${n(R * 0.84)} ${n(-R * 0.5)}Q${n(R * 0.96)} ${n(R * 0.3)} ${n(R * 0.5)} ${n(R * 0.92)}L${n(R * 0.56)} ${n(R * 0.3)}Z" fill="${sk.shade}" opacity="0.4"${soft(R * 0.1)}/>` +
    `<path d="M${n(-R * 0.6)} ${n(R * 0.3)}Q${n(-R * 0.2)} ${n(R * 0.95)} ${n(R * 0.3)} ${n(R * 1.02)}L${n(R * 0.2)} ${n(R * 0.86)}Q${n(-R * 0.2)} ${n(R * 0.7)} ${n(-R * 0.5)} ${n(R * 0.2)}Z" fill="${sk.shade}" opacity="0.35"${soft(R * 0.08)}/>` +
    `<circle cx="${n(R * 0.0)}" cy="${n(R * 0.36)}" r="${n(R * 0.18)}" fill="#E07A6A" opacity="0.2"${soft(R * 0.08)}/>` +
    `<ellipse cx="${n(R * 0.32)}" cy="${n(-R * 0.16)}" rx="${n(R * 0.62)}" ry="${n(R * 0.18)}" fill="${sk.shade}" opacity="0.25"${soft(R * 0.08)}/>`;
  // eyes: the near one full, the far one foreshortened; fine arched brows
  const sad = o.look === 'sad';
  h += eye(R, o.look, R * 0.02, -R * 0.14, R * 0.24) + `<g opacity="0.95">${eye(R * 0.85, o.look, R * 0.62, -R * 0.15, R * 0.17)}</g>`;
  const browL = `M${n(-R * 0.26)} ${n(-R * 0.36)}Q${n(-R * 0.02)} ${n(-R * (sad ? 0.56 : 0.5))} ${n(R * 0.22)} ${n(-R * (sad ? 0.48 : 0.4))}`;
  const browR = `M${n(R * 0.48)} ${n(-R * (sad ? 0.48 : 0.42))}Q${n(R * 0.66)} ${n(-R * (sad ? 0.54 : 0.5))} ${n(R * 0.8)} ${n(-R * 0.36)}`;
  h += `<path d="${browL}${browR}" fill="none" stroke="#24140C" stroke-width="${n(R * 0.07)}" stroke-linecap="round"/>`;
  // nose: a shaded side plane, a lit bridge, nostrils
  h +=
    `<path d="M${n(R * 0.3)} ${n(-R * 0.08)}Q${n(R * 0.3)} ${n(R * 0.2)} ${n(R * 0.24)} ${n(R * 0.32)}" fill="none" stroke="${sk.shade}" stroke-width="${n(R * 0.07)}" opacity="0.55"${soft(R * 0.02)}/>` +
    `<path d="M${n(R * 0.38)} ${n(-R * 0.06)}L${n(R * 0.42)} ${n(R * 0.22)}" stroke="${sk.rim}" stroke-width="${n(R * 0.05)}" opacity="0.6" stroke-linecap="round"/>` +
    `<path d="M${n(R * 0.24)} ${n(R * 0.33)}q${n(R * 0.1)} ${n(R * 0.08)} ${n(R * 0.18)} ${n(R * 0.02)}q${n(R * 0.08)} ${n(R * 0.06)} ${n(R * 0.14)} ${n(-R * 0.02)}" fill="none" stroke="#4A2416" stroke-width="${n(R * 0.05)}" stroke-linecap="round"/>` +
    `<ellipse cx="${n(R * 0.38)}" cy="${n(R * 0.42)}" rx="${n(R * 0.14)}" ry="${n(R * 0.04)}" fill="${sk.shade}" opacity="0.45"${soft(R * 0.03)}/>`;
  // lips: shaped upper lip, fuller lower lip with a highlight; a downturned corner in sorrow
  const cy = R * 0.6;
  h +=
    `<path d="M${n(R * 0.18)} ${n(cy + (sad ? R * 0.03 : 0))}Q${n(R * 0.3)} ${n(cy - R * 0.08)} ${n(R * 0.38)} ${n(cy - R * 0.04)}Q${n(R * 0.46)} ${n(cy - R * 0.08)} ${n(R * 0.56)} ${n(cy + (sad ? R * 0.02 : 0))}Q${n(R * 0.38)} ${n(cy + R * 0.02)} ${n(R * 0.18)} ${n(cy + (sad ? R * 0.03 : 0))}Z" fill="#8A3A32"/>` +
    `<path d="M${n(R * 0.2)} ${n(cy + R * 0.02)}Q${n(R * 0.38)} ${n(cy + R * 0.2)} ${n(R * 0.54)} ${n(cy + R * 0.02)}Q${n(R * 0.38)} ${n(cy + R * 0.05)} ${n(R * 0.2)} ${n(cy + R * 0.02)}Z" fill="${d.lgrad([[0, '#BE6052'], [1, '#7A2E28']], 0, 0, 0, 1)}"/>` +
    `<path d="M${n(R * 0.32)} ${n(cy + R * 0.09)}q${n(R * 0.06)} ${n(R * 0.03)} ${n(R * 0.12)} 0" stroke="#FFD8C8" stroke-width="${n(R * 0.035)}" opacity="0.7"/>` +
    `<ellipse cx="${n(R * 0.36)}" cy="${n(R * 0.86)}" rx="${n(R * 0.14)}" ry="${n(R * 0.06)}" fill="${sk.rim}" opacity="0.4"${soft(R * 0.04)}/>`;
  if (o.tear) h += `<path d="M${n(R * 0.04)} ${n(R * 0.02)}q${n(R * 0.06)} ${n(R * 0.18)} 0 ${n(R * 0.26)}q${n(-R * 0.06)} ${n(-R * 0.08)} 0 ${n(-R * 0.26)}z" fill="#E8F6FF" opacity="0.85"/><circle cx="${n(R * 0.03)}" cy="${n(R * 0.22)}" r="${n(R * 0.03)}" fill="#FFFFFF"/>`;
  // ear (mostly behind the hair) with a jhumka
  h +=
    `<path d="M${n(-R * 0.6)} ${n(-R * 0.16)}C${n(-R * 0.84)} ${n(-R * 0.1)} ${n(-R * 0.82)} ${n(R * 0.3)} ${n(-R * 0.58)} ${n(R * 0.28)}" fill="${sk.back}"/>` +
    `<path d="M${n(-R * 0.66)} ${n(R * 0.3)}v${n(R * 0.14)}" stroke="${C.gold}" stroke-width="${n(R * 0.04)}"/><path d="M${n(-R * 0.78)} ${n(R * 0.58)}q${n(R * 0.12)} ${n(-R * 0.2)} ${n(R * 0.24)} 0z" fill="${C.gold}" stroke="#7A5018" stroke-width="${n(R * 0.02)}"/><circle cx="${n(-R * 0.66)}" cy="${n(R * 0.64)}" r="${n(R * 0.04)}" fill="${C.verm}"/>`;
  // hair parted at the centre, swept back over both temples, with strand light
  h += `<path d="${smooth([[R * 0.3, -R * 0.96], [R * 0.82, -R * 0.62], [R * 0.9, -R * 0.2], [R * 0.74, -R * 0.52], [R * 0.32, -R * 0.82], [-R * 0.2, -R * 0.7], [-R * 0.62, -R * 0.2], [-R * 0.66, R * 0.2], [-R * 0.92, -R * 0.2], [-R * 0.66, -R * 0.86]], true, 0.85)}" fill="${hairFill}"/>`;
  let strands = '';
  for (let i = 0; i < 5; i++) strands += `M${n(R * (0.22 - i * 0.04))} ${n(-R * (0.92 - i * 0.02))}Q${n(-R * (0.3 + i * 0.05))} ${n(-R * 0.86)} ${n(-R * (0.6 + i * 0.05))} ${n(-R * (0.2 - i * 0.08))}`;
  strands += `M${n(R * 0.4)} ${n(-R * 0.9)}Q${n(R * 0.72)} ${n(-R * 0.7)} ${n(R * 0.84)} ${n(-R * 0.36)}`;
  h += `<path d="${strands}" fill="none" stroke="#8A6A50" stroke-width="${n(R * 0.035)}" opacity="0.55"/>`;
  h += `<path d="M${n(R * 0.2)} ${n(-R * 0.98)}Q${n(-R * 0.3)} ${n(-R * 0.96)} ${n(-R * 0.62)} ${n(-R * 0.56)}" fill="none" stroke="#C8A888" stroke-width="${n(R * 0.06)}" opacity="0.4"${soft(R * 0.03)}/>`;
  // sindoor in the parting, bindi, nose ring
  h +=
    `<path d="M${n(R * 0.3)} ${n(-R * 0.84)}l${n(-R * 0.04)} ${n(-R * 0.18)}" stroke="${C.verm}" stroke-width="${n(R * 0.08)}" stroke-linecap="round"/>` +
    `<circle cx="${n(R * 0.32)}" cy="${n(-R * 0.44)}" r="${n(R * 0.065)}" fill="#B8141A"/>` +
    `<circle cx="${n(R * 0.2)}" cy="${n(R * 0.42)}" r="${n(R * 0.1)}" fill="none" stroke="${C.gold}" stroke-width="${n(R * 0.035)}"/>`;
  // the sari drawn over the back of her head
  h +=
    `<path d="M${n(R * 0.3)} ${n(-R * 1.04)}C${n(-R * 0.5)} ${n(-R * 1.3)} ${n(-R * 1.3)} ${n(-R * 0.7)} ${n(-R * 1.22)} ${n(R * 0.5)}C${n(-R * 1.14)} ${n(R * 1.0)} ${n(-R * 0.96)} ${n(R * 1.3)} ${n(-R * 0.66)} ${n(R * 1.5)}L${n(-R * 0.86)} ${n(R * 0.2)}C${n(-R * 0.96)} ${n(-R * 0.5)} ${n(-R * 0.3)} ${n(-R * 1.0)} ${n(R * 0.3)} ${n(-R * 1.04)}Z" fill="${silk(d, o.sari)}" stroke="#3A2016" stroke-width="${n(R * 0.05)}" stroke-opacity="0.5"/>` +
    `<path d="M${n(R * 0.3)} ${n(-R * 1.04)}C${n(-R * 0.3)} ${n(-R * 1.0)} ${n(-R * 0.96)} ${n(-R * 0.5)} ${n(-R * 0.86)} ${n(R * 0.2)}" fill="none" stroke="${o.border}" stroke-width="${n(R * 0.14)}"/>` +
    `<path d="M${n(R * 0.3)} ${n(-R * 1.04)}C${n(-R * 0.3)} ${n(-R * 1.0)} ${n(-R * 0.96)} ${n(-R * 0.5)} ${n(-R * 0.86)} ${n(R * 0.2)}" fill="none" stroke="${C.gold}" stroke-width="${n(R * 0.04)}" stroke-dasharray="${n(R * 0.08)} ${n(R * 0.06)}"/>`;
  return h;
};

export const sita = (d: Defs, o: SitaOpts) => {
  curD = d;
  const sk = SITA_SKIN;
  const sari = '#D9A64A';
  const border = '#9A1E1A';
  const gest = o.gesture ?? 'sorrow';
  const R = 8.4;
  const head: Pt = [9, -72];
  const bowDeg = gest === 'give' ? 4 : 16; // the head bows in sorrow
  const sariFill = silk(d, sari);
  const skinFill = d.lgrad([[0, sk.shade], [0.5, sk.base], [1, sk.rim]], 0, 0, 1, 0);
  const fold = (p: string, w = 1.6, c = '#6A3E12', op = 0.7) => `<path d="${p}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" opacity="${op}"${soft(0.6)}/>`;
  let out = glow(d, head[0] - 2, head[1] - 4, 30, '#FFF0C0', 0.35);
  // long hair falling down her back, loosely bound
  out +=
    `<path d="M-2 -80C-11 -74 -13 -58 -13 -42C-13 -30 -11 -20 -12 -10L-6 -12C-6 -26 -4 -42 -2 -56C0 -66 3 -74 -2 -80Z" fill="${d.lgrad([[0, '#0E0806'], [0.6, '#24160E'], [1, '#4A3020']], 0, 0, 1, 0)}"/>` +
    `<path d="M-8 -74C-14 -60 -14 -40 -13 -14M-5 -70C-10 -56 -10 -36 -10 -12" fill="none" stroke="#8A6A50" stroke-width="0.5" opacity="0.6"/>`;
  // the pallu falling from the shoulder behind her
  out += `<path d="M-2 -64C-12 -60 -20 -46 -22 -26C-23 -14 -20 -4 -18 0L-6 0C-10 -16 -8 -36 -2 -52Z" fill="${sariFill}" stroke="#3A2016" stroke-width="0.5" stroke-opacity="0.5"/>`;
  out += fold('M-8 -56C-14 -44 -16 -26 -14 -4') + fold('M-4 -52C-8 -38 -10 -20 -10 -2', 0.9);
  // lap and legs, folded to one side under the sari
  out += `<path d="${smooth([[-14, -34], [-17, -16], [-12, 0], [10, 1], [34, 1], [38, -6], [33, -16], [30, -27], [18, -32], [2, -35]], true, 0.9)}" fill="${sariFill}" stroke="#3A2016" stroke-width="0.6" stroke-opacity="0.5"/>`;
  out +=
    fold('M-6 -30Q10 -30 28 -24') + fold('M-10 -20Q8 -22 32 -12', 1.0) + fold('M-8 -10Q12 -10 34 -4', 0.9) + fold('M20 -30Q30 -20 30 0', 1.4, '#6A3E12', 0.4) +
    `<path d="M4 -33Q18 -32 28 -26" fill="none" stroke="#FFF0C0" stroke-width="1.4" opacity="0.5"${soft(0.8)}/>`;
  // hem: a red border with a gold line
  out += `<path d="M-12 0H36" stroke="${border}" stroke-width="3"/><path d="M-12 -1.4H36" stroke="${C.gold}" stroke-width="0.7"/>`;
  out += `<path d="M30 1q4 -3 9 -1q-2 2 -9 1z" fill="${skinFill}" stroke="#3A2016" stroke-width="0.4"/>`;
  // torso: blouse, bare midriff, the sari drawn across from hip to shoulder
  out += `<path d="M-8 -34C-10 -46 -9 -56 -5 -62L5 -63C9 -58 10 -48 8 -34Z" fill="${skinFill}" stroke="#3A2016" stroke-width="0.5" stroke-opacity="0.5"/>`;
  out += `<path d="M-7 -62C-3 -57 3 -55 8 -57L9 -47C4 -45 -3 -46 -8 -50Z" fill="${d.lgrad([[0, '#4A0E0E'], [0.6, border], [1, '#D8504A']], 0, 0, 1, 0)}"/>`;
  out += `<path d="M9 -34C5 -44 1 -56 -5 -66L-11 -60C-6 -50 -2 -42 3 -32Z" fill="${sariFill}" stroke="#3A2016" stroke-width="0.5" stroke-opacity="0.5"/>`;
  out +=
    fold('M4 -36C0 -46 -3 -54 -7 -62', 0.9) +
    fold('M7 -36C3 -46 0 -54 -4 -62', 0.7, '#6A3E12', 0.5) +
    `<path d="M0 -36C-2 -46 -5 -54 -9 -60" fill="none" stroke="#FFF0C0" stroke-width="1" opacity="0.45"${soft(0.5)}/>` +
    // the lap's shadow beneath the knee and the waist crease
    `<path d="M-14 -6Q10 -2 36 -2L36 1H-12Z" fill="#5A3010" opacity="0.4"${soft(1.4)}/>` +
    fold('M-10 -33Q4 -36 16 -33', 1.2, '#5A3010', 0.6) +
`<path d="M-1 -61q4 4 9 2" fill="none" stroke="${C.gold}" stroke-width="1.2"/>`;
  // arms by gesture: tapered, shaded, with gold bangles
  const arm = (pts: Pt[]) =>
    `<path d="${smooth(pts, false, 1)}" fill="none" stroke="#3A2016" stroke-width="5.2" stroke-linecap="round" opacity="0.5"/>` +
    `<path d="${smooth(pts, false, 1)}" fill="none" stroke="${sk.base}" stroke-width="4.2" stroke-linecap="round"/>` +
    `<path d="${smooth(pts, false, 1)}" fill="none" stroke="${sk.rim}" stroke-width="1.2" stroke-linecap="round" opacity="0.5" transform="translate(0.6 -0.8)"/>`;
  const bangle = (x: number, y: number) => `<ellipse cx="${x}" cy="${y}" rx="1.2" ry="2.4" fill="none" stroke="${C.gold}" stroke-width="1"/><ellipse cx="${x + 1.2}" cy="${y}" rx="1.2" ry="2.4" fill="none" stroke="${C.verm}" stroke-width="0.7"/>`;
  let hand: string;
  if (gest === 'give') {
    out += arm([[4, -57], [16, -46], [29, -50]]);
    hand = `<path d="M27 -52q6 -1 9 1q-2 3 -9 3z" fill="${sk.base}"/>` + bangle(25, -50) + glow(d, 34, -57, 16, '#BFF0FF', 0.95, anim('hl-pulse', 2)) + `<path d="M34 -62l4 5l-4 5l-4 -5z" fill="#E8FAFF" stroke="#3A5A6A" stroke-width="0.5"/><circle cx="34" cy="-57" r="1.5" fill="${C.verm}"/>`;
  } else if (gest === 'ring') {
    out += arm([[4, -57], [14, -45], [10, -53]]);
    hand = glow(d, 10, -53, 10, '#FFE7A0', 0.9, anim('hl-pulse', 3)) + `<circle cx="10" cy="-53" r="2.4" fill="none" stroke="${C.gold}" stroke-width="1.4"/>` + bangle(13, -48);
  } else {
    out += arm([[4, -57], [17, -39], [25, -31]]);
    hand = `<path d="M23 -33q5 0 7 2q-3 2 -7 1z" fill="${sk.base}"/>` + bangle(21, -35);
  }
  out += hand;
  // neck
  out += `<path d="M3 -61L6 -72" stroke="${sk.back}" stroke-width="5" stroke-linecap="round"/><path d="M4 -62L7 -71" stroke="${sk.rim}" stroke-width="1.2" opacity="0.5"/>`;
  out += `<g transform="translate(${n(head[0])} ${n(head[1])}) rotate(${n(bowDeg)})">${womanHead(d, R, sk, { tear: gest !== 'give', look: gest === 'give' ? 'calm' : 'sad', sari, border })}</g>`;
  const s = o.s ?? 1;
  const f = o.facing ?? 1;
  return `<g transform="translate(${n(o.x)} ${n(o.y)}) scale(${n(s * f)} ${n(s)})">${out}</g>`;
};
