// Figures: a forward-kinematics rig shared by Hanuman (child/adult), the
// vanaras, Jambavan, sages and the haloed nobles. Bodies are human anatomy
// (tapered, muscled limbs drawn as one inked silhouette with form shading and
// a warm rim light); vanaras carry their nature in the face and the tail —
// the way temple painting and Pattachitra show them.
import { anim, beads, C, Defs, glow, ink, n, smooth, type Pt } from './core';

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
  veera: { torso: 2, head: -4, fa: [-4, 74], ba: [-16, 20], fl: [10, -2], bl: [-12, 4], tail: [-170, 28] },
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
  hero: { torso: 37, neck: 5, ua: 21, fa: 19, th: 33, sh: 32, headR: 9.9, arm: 10, leg: 12.4, torsoW: 37, tail: 9, tailSeg: 15 },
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

/** ink silhouette + fill + shading for a set of overlapping segments */
const fleshGroup = (segs: readonly Seg[], extra: string, sk: Skin, fill: string, ow: number, opts: { shade?: boolean; rim?: string | null } = {}) => {
  const body = segs.map((s) => capsule(s.a, s.b, s.prof)).join('') + extra;
  let out = `<path d="${body}" fill="none" stroke="${C.ink}" stroke-width="${n(ow * 2)}" stroke-linejoin="round"/>`;
  out += `<path d="${body}" fill="${fill}"/>`;
  if (opts.shade !== false) out += `<path d="${segs.map((s) => shadeBand(s.a, s.b, s.prof)).join('')}" fill="${sk.shade}" opacity="0.5"/>`;
  if (opts.rim) out += `<path d="${segs.map((s) => rimLine(s.a, s.b, s.prof)).join('')}" fill="none" stroke="${opts.rim}" stroke-width="1.1" stroke-linecap="round" opacity="0.75"/>`;
  return out;
};

/** arm segments: deltoid + bicep swell, elbow, forearm swell, wrist */
const armSegs = (s: Pt, e: Pt, h: Pt, w: number, child: boolean): Seg[] => [
  { a: s, b: e, prof: child ? [[0, w * 1.05], [0.4, w * 1.02], [1, w * 0.82]] : [[0, w * 1.12], [0.22, w * 1.08], [0.5, w * 0.98], [0.8, w * 0.8], [1, w * 0.72]] },
  { a: e, b: h, prof: child ? [[0, w * 0.82], [0.4, w * 0.86], [1, w * 0.66]] : [[0, w * 0.72], [0.25, w * 0.84], [0.7, w * 0.62], [1, w * 0.52]] },
];
const legSegs = (hp: Pt, k: Pt, f: Pt, w: number, child: boolean): Seg[] => [
  { a: hp, b: k, prof: child ? [[0, w * 1.2], [0.45, w * 1.08], [1, w * 0.84]] : [[0, w * 1.25], [0.3, w * 1.12], [0.75, w * 0.86], [1, w * 0.7]] },
  { a: k, b: f, prof: child ? [[0, w * 0.84], [0.35, w * 0.86], [1, w * 0.56]] : [[0, w * 0.7], [0.28, w * 0.82], [0.7, w * 0.54], [1, w * 0.44]] },
];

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
  return `<path d="${d}" stroke="${C.ink}" stroke-width="${n(thick + 2)}" stroke-linecap="round"/><path d="${d}" stroke="${color}" stroke-width="${n(thick)}" stroke-linecap="round"/>`;
};

// ---------------------------------------------------------------------------
// Faces

export type Face = 'calm' | 'joy' | 'bite' | 'hurt' | 'closed' | 'sad' | 'fierce' | 'wonder' | 'smile' | 'snarl';
export type Jaw = 'child' | 'marked' | 'bruise';

type HeadKind = 'hanuman' | 'simian' | 'bear' | 'human';
type Crown = 'topknot' | 'mukut' | 'band' | 'circlet' | 'none' | 'shikha';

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
};

export type VanaraKind = 'child' | 'hanuman' | 'sugriva' | 'angada' | 'vanara' | 'jambavan' | 'scholar';

const HN_SKIN: Skin = { base: '#E8742A', shade: '#A9481B', rim: '#FFC98A', back: '#CC5E20' };
const DULL_SKIN: Skin = { base: '#C67646', shade: '#8E5232', rim: '#D9A884', back: '#A9623A' };

const STYLES: Record<VanaraKind, Style> = {
  child: { bones: BONES.child, skin: { base: '#EE7E30', shade: '#B4541E', rim: '#FFD39A', back: '#D06626' }, muzzle: '#F8DCBC', muzzleShade: '#E7B88E', hair: '#2A1A14', cloth: C.turm, cloth2: C.verm, sash: C.verm, head: 'hanuman', crown: 'topknot', child: true, thread: true, tailC: '#C9581C', tuft: '#9E3E14' },
  hanuman: { bones: BONES.adult, skin: HN_SKIN, muzzle: '#F7D8B2', muzzleShade: '#E2B184', hair: '#24160F', cloth: C.verm, cloth2: C.gold, sash: C.turm, head: 'hanuman', crown: 'mukut', thread: true, necklace: true, tailC: '#C6561C', tuft: '#8E3412' },
  sugriva: { bones: BONES.adult, skin: { base: '#C28A3E', shade: '#86581E', rim: '#F4D08E', back: '#A6722E' }, muzzle: '#E9C690', muzzleShade: '#C99C62', hair: '#3A2616', cloth: C.indigo, cloth2: C.gold, sash: C.gold, head: 'simian', crown: 'band', ruff: '#D9AE62', thread: true, necklace: true, tailC: '#9E6A2A', tuft: '#6E4618' },
  angada: { bones: BONES.adult, skin: { base: '#CE9A58', shade: '#946630', rim: '#F8DCA6', back: '#B4823E' }, muzzle: '#F0D2A0', muzzleShade: '#D2A874', hair: '#3A2616', cloth: C.leaf, cloth2: C.gold, sash: C.verm, head: 'simian', crown: 'circlet', ruff: '#E6C080', thread: true, necklace: true, tailC: '#A8743A', tuft: '#7A5226' },
  vanara: { bones: BONES.adult, skin: { base: '#A4703E', shade: '#6E4622', rim: '#DDB27E', back: '#8C5C32' }, muzzle: '#E2BE8E', muzzleShade: '#BE945E', hair: '#2E1E14', cloth: '#9E3A22', cloth2: C.turm, sash: C.turm, head: 'simian', crown: 'none', ruff: '#C49660', tailC: '#7E5228', tuft: '#5A3618' },
  jambavan: { bones: BONES.elder, skin: { base: '#4E3A2E', shade: '#2A1C16', rim: '#B0927A', back: '#3E2C22' }, muzzle: '#B8946E', muzzleShade: '#8E6E50', hair: '#E8E0D0', cloth: C.verm, cloth2: C.gold, sash: C.gold, head: 'bear', crown: 'band', fur: '#3A2A22', thread: true, necklace: true },
  scholar: { bones: BONES.human, skin: { base: '#D9955A', shade: '#A86A3A', rim: '#F4C894', back: '#C07E48' }, muzzle: '#D9955A', muzzleShade: '#B87A48', hair: '#2A1A14', cloth: C.cream, cloth2: C.verm, sash: C.verm, head: 'human', crown: 'shikha', shawl: '#EBD6A8', thread: true },
};

/** Pattachitra almond eye (frontal eye in a profile face) */
const eye = (R: number, face: Face, ex: number, ey: number, ew: number) => {
  const eh = ew * 0.42;
  const wing = `M${n(ex - ew)} ${n(ey)}q${n(-ew * 0.35)} ${n(-eh * 0.15)} ${n(-ew * 0.62)} ${n(-eh * 0.6)}`;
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
    `<path d="${shape}" fill="#FBF3E2"/>` +
    `<circle cx="${n(ix)}" cy="${n(iy)}" r="${n(ir)}" fill="#3A2416"/><circle cx="${n(ix)}" cy="${n(iy)}" r="${n(ir * 0.55)}" fill="${C.ink}"/>` +
    `<circle cx="${n(ix - ir * 0.3)}" cy="${n(iy - ir * 0.35)}" r="${n(ir * 0.28)}" fill="#FFFFFF"/>` +
    `<path d="${shape}" fill="none" ${ink(R * 0.05)}/>` +
    // kohl: heavy upper lid sweeping back into the winged line
    `<path d="M${n(ex + ew)} ${n(ey + eh * 0.05)}C${n(ex + ew * 0.45)} ${n(top)} ${n(ex - ew * 0.5)} ${n(top)} ${n(ex - ew)} ${n(ey)}" fill="none" ${ink(R * 0.1)}/>` +
    `<path d="${wing}" fill="none" ${ink(R * 0.08)}/>`
  );
};

/** strong brow; angle by expression */
const brow = (R: number, face: Face, ex: number, ey: number, ew: number, color: string = C.ink) => {
  const lift = face === 'wonder' || face === 'bite' ? -R * 0.12 : face === 'sad' ? R * 0.02 : 0;
  const inner = face === 'fierce' || face === 'snarl' || face === 'hurt' ? R * 0.18 : face === 'sad' ? -R * 0.12 : 0;
  const y0 = ey - R * 0.3 + lift;
  return `<path d="M${n(ex - ew * 1.15)} ${n(y0 + R * 0.08)}Q${n(ex - ew * 0.1)} ${n(y0 - R * 0.2 + inner * 0.2)} ${n(ex + ew * 1.05)} ${n(y0 + R * 0.02 + inner)}" fill="none" stroke="${color}" stroke-width="${n(R * 0.16)}" stroke-linecap="round"/>`;
};

/** the vermilion U-shaped tilak */
const tilak = (x: number, y: number, R: number) =>
  `<path d="M${n(x - R * 0.12)} ${n(y - R * 0.3)}Q${n(x - R * 0.12)} ${n(y)} ${n(x)} ${n(y)}Q${n(x + R * 0.12)} ${n(y)} ${n(x + R * 0.12)} ${n(y - R * 0.3)}" fill="none" stroke="${C.cream}" stroke-width="${n(R * 0.07)}" stroke-linecap="round"/>` +
  `<path d="M${n(x)} ${n(y - R * 0.04)}V${n(y - R * 0.32)}" stroke="${C.verm}" stroke-width="${n(R * 0.1)}" stroke-linecap="round"/>`;

/** small human ear with a gold kundala hoop */
const ear = (R: number, skin: Skin, x = -R * 0.08, y = -R * 0.02, gold: string = C.gold) =>
  `<path d="M${n(x + R * 0.04)} ${n(y - R * 0.3)}C${n(x - R * 0.38)} ${n(y - R * 0.38)} ${n(x - R * 0.42)} ${n(y + R * 0.3)} ${n(x)} ${n(y + R * 0.26)}" fill="${skin.base}" ${ink(R * 0.08)}/>` +
  `<path d="M${n(x - R * 0.06)} ${n(y - R * 0.16)}q${n(-R * 0.16)} ${n(R * 0.12)} ${n(-R * 0.02)} ${n(R * 0.26)}" fill="none" stroke="${skin.shade}" stroke-width="${n(R * 0.06)}"/>` +
  `<circle cx="${n(x - R * 0.08)}" cy="${n(y + R * 0.5)}" r="${n(R * 0.22)}" fill="none" stroke="${C.ink}" stroke-width="${n(R * 0.15)}"/>` +
  `<circle cx="${n(x - R * 0.08)}" cy="${n(y + R * 0.5)}" r="${n(R * 0.22)}" fill="none" stroke="${gold}" stroke-width="${n(R * 0.08)}"/>` +
  `<circle cx="${n(x - R * 0.08)}" cy="${n(y + R * 0.76)}" r="${n(R * 0.06)}" fill="${C.verm}"/>`;

/** tall golden kirita-mukuta with jewels and side fans; `plain` for the forgotten years */
const mukut = (d: Defs, R: number, plain: boolean) => {
  const gold = plain ? '#BE9A4C' : d.lgrad([[0, '#FFE6A0'], [0.45, '#E2B347'], [1, '#A8741E']], 0, 0, 1, 0.2);
  const top = plain ? -R * 1.9 : -R * 2.55;
  const tw = R * 0.95;
  let h =
    // side fan (karna) behind the ear
    `<path d="M${n(-R * 0.3)} ${n(-R * 0.55)}C${n(-R * 1.0)} ${n(-R * 1.05)} ${n(-R * 1.35)} ${n(-R * 0.45)} ${n(-R * 1.05)} ${n(-R * 0.05)}C${n(-R * 0.8)} ${n(-R * 0.25)} ${n(-R * 0.55)} ${n(-R * 0.3)} ${n(-R * 0.3)} ${n(-R * 0.55)}Z" fill="${gold}" ${ink(R * 0.08)}/>` +
    `<path d="M${n(-R * 0.45)} ${n(-R * 0.5)}L${n(-R * 1.1)} ${n(-R * 0.55)}M${n(-R * 0.45)} ${n(-R * 0.45)}L${n(-R * 1.0)} ${n(-R * 0.2)}" stroke="${C.ink}" stroke-width="${n(R * 0.04)}" opacity="0.6"/>` +
    // tower
    `<path d="M${n(-tw * 0.82)} ${n(-R * 0.86)}C${n(-tw * 0.82)} ${n(-R * 1.5)} ${n(-tw * 0.3)} ${n(top + R * 0.5)} ${n(R * 0.02)} ${n(top)}C${n(tw * 0.34)} ${n(top + R * 0.5)} ${n(tw * 0.78)} ${n(-R * 1.5)} ${n(tw * 0.74)} ${n(-R * 0.94)}Z" fill="${gold}" ${ink(R * 0.09)}/>` +
    // circlet band across the forehead
    `<path d="M${n(-R * 0.92)} ${n(-R * 0.42)}C${n(-R * 0.5)} ${n(-R * 0.98)} ${n(R * 0.4)} ${n(-R * 1.12)} ${n(R * 0.86)} ${n(-R * 0.66)}L${n(R * 0.8)} ${n(-R * 0.46)}C${n(R * 0.3)} ${n(-R * 0.86)} ${n(-R * 0.45)} ${n(-R * 0.76)} ${n(-R * 0.86)} ${n(-R * 0.22)}Z" fill="${gold}" ${ink(R * 0.08)}/>`;
  if (!plain) {
    h +=
      `<path d="M${n(-tw * 0.62)} ${n(-R * 1.35)}Q${n(0)} ${n(-R * 1.5)} ${n(tw * 0.6)} ${n(-R * 1.38)}M${n(-tw * 0.42)} ${n(-R * 1.8)}Q${n(0)} ${n(-R * 1.92)} ${n(tw * 0.42)} ${n(-R * 1.82)}" fill="none" stroke="${C.ink}" stroke-width="${n(R * 0.05)}" opacity="0.7"/>` +
      `<path d="M${n(-R * 0.02)} ${n(-R * 1.0)}l${n(R * 0.2)} ${n(-R * 0.3)}l${n(-R * 0.2)} ${n(-R * 0.3)}l${n(-R * 0.2)} ${n(R * 0.3)}z" fill="${C.verm}" ${ink(R * 0.05)}/>` +
      `<circle cx="${n(-R * 0.02)}" cy="${n(-R * 1.62)}" r="${n(R * 0.1)}" fill="#3E8E5A" ${ink(R * 0.04)}/>` +
      // lotus-bud finial
      `<path d="M${n(-R * 0.16)} ${n(top + R * 0.06)}Q${n(R * 0.02)} ${n(top - R * 0.5)} ${n(R * 0.2)} ${n(top + R * 0.06)}Z" fill="${C.verm}" ${ink(R * 0.06)}/>` +
      `<path d="M${n(-R * 0.4)} ${n(-R * 1.0)}Q${n(-R * 0.1)} ${n(-R * 2.0)} ${n(-R * 0.05)} ${n(top + R * 0.3)}" fill="none" stroke="#FFF4C8" stroke-width="${n(R * 0.07)}" opacity="0.7" stroke-linecap="round"/>` +
      beads([[-R * 0.72, -R * 0.5], [R * 0.7, -R * 0.68]], R * 0.24, R * 0.06, C.cream);
  }
  return h;
};

/** head facing +x; origin = centre of the cranium */
const head = (d: Defs, st: Style, R: number, face: Face, jaw: Jaw, dull: boolean) => {
  const sk = st.skin;
  const gold = dull ? '#BE9A4C' : C.gold;
  if (st.head === 'bear') return bearHead(d, st, R, face);
  let h = '';
  const human = st.head === 'human';
  const simian = st.head === 'simian';
  // hair behind: flowing locks (adults) / child's hair cap
  if (st.crown === 'mukut' || st.crown === 'band' || st.crown === 'circlet')
    h += `<path d="M${n(-R * 0.5)} ${n(-R * 0.75)}C${n(-R * 1.25)} ${n(-R * 0.4)} ${n(-R * 1.05)} ${n(R * 0.6)} ${n(-R * 1.25)} ${n(R * 1.5)}C${n(-R * 0.9)} ${n(R * 1.3)} ${n(-R * 0.6)} ${n(R * 1.05)} ${n(-R * 0.35)} ${n(R * 0.7)}Z" fill="${st.hair}" ${ink(R * 0.07)}/>`;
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
  h += `<path d="${smooth(skull, true, 0.95)}" fill="${headFill}" ${ink(R * 0.1)}/>`;
  if (!human) {
    // muzzle: lighter, rounded; upper lip and jaw push forward
    const big = simian ? 1.12 : jaw === 'child' ? 0.88 : 1;
    const ox = R * 0.4;
    const sx = (x: number) => ox + (x - ox) * big;
    const bite = face === 'bite';
    const drop = bite ? R * 0.32 : 0;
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
    h += `<path d="${smooth(mz, true, 0.95)}" fill="${st.muzzle}" ${ink(R * 0.09)}/>`;
    // under-jaw shade
    h += `<path d="M${n(sx(R * 0.5))} ${n(R * 0.92 + drop * 0.6)}Q${n(sx(R * 0.85))} ${n(R * 1.0 + drop)} ${n(sx(R * chinX) - R * 0.04)} ${n(R * 0.82 + drop)}" fill="none" stroke="${st.muzzleShade}" stroke-width="${n(R * 0.16)}" stroke-linecap="round" opacity="0.8"/>`;
    // cheeks: chubby on the child, bulging when he bites the sun
    if (bite) {
      h += `<circle cx="${n(R * 0.58)}" cy="${n(R * 0.42)}" r="${n(R * 0.48)}" fill="${st.muzzle}" ${ink(R * 0.08)}/>` + `<circle cx="${n(R * 0.48)}" cy="${n(R * 0.3)}" r="${n(R * 0.16)}" fill="#FFF6E6" opacity="0.8"/>` + `<circle cx="${n(R * 0.6)}" cy="${n(R * 0.5)}" r="${n(R * 0.3)}" fill="#F08A7A" opacity="0.35"/>`;
    } else {
      h += `<circle cx="${n(R * 0.56)}" cy="${n(R * 0.42)}" r="${n(R * (st.child ? 0.24 : 0.18))}" fill="#F08A7A" opacity="${st.child ? 0.45 : 0.25}"/>`;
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
      const curve = face === 'joy' || face === 'smile' ? -R * 0.12 : face === 'sad' || face === 'hurt' ? R * 0.1 : face === 'wonder' ? 0 : -R * 0.04;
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
  }
  // eye + brow
  const ex = R * 0.5;
  const ey = -R * 0.2;
  const ew = R * 0.36;
  h += eye(R, face, ex, ey, ew) + brow(R, face, ex, ey, ew, human ? C.ink : st.child ? '#3A2214' : C.ink);
  if (simian) h += `<path d="M${n(R * 0.1)} ${n(-R * 0.62)}q${n(R * 0.4)} ${n(-R * 0.2)} ${n(R * 0.8)} ${n(-R * 0.05)}" fill="none" stroke="${st.skin.shade}" stroke-width="${n(R * 0.06)}" opacity="0.7"/>`;
  // ear + kundala
  h += ear(R, sk, -R * 0.1, -R * 0.02, gold);
  // hair, crown, tilak
  if (st.crown === 'topknot') {
    h +=
      `<path d="M${n(R * 0.62)} ${n(-R * 0.72)}C${n(R * 0.3)} ${n(-R * 1.25)} ${n(-R * 0.9)} ${n(-R * 1.1)} ${n(-R * 0.98)} ${n(-R * 0.1)}C${n(-R * 0.96)} ${n(R * 0.25)} ${n(-R * 0.8)} ${n(R * 0.45)} ${n(-R * 0.6)} ${n(R * 0.6)}C${n(-R * 0.6)} ${n(R * 0.2)} ${n(-R * 0.4)} ${n(-R * 0.3)} ${n(-R * 0.1)} ${n(-R * 0.42)}C${n(R * 0.15)} ${n(-R * 0.55)} ${n(R * 0.4)} ${n(-R * 0.55)} ${n(R * 0.62)} ${n(-R * 0.72)}Z" fill="${st.hair}" ${ink(R * 0.07)}/>` +
      `<path d="M${n(-R * 0.5)} ${n(-R * 0.7)}q${n(R * 0.4)} ${n(-R * 0.25)} ${n(R * 0.85)} ${n(-R * 0.15)}" fill="none" stroke="#6A4A36" stroke-width="${n(R * 0.07)}" stroke-linecap="round"/>` +
      // the topknot, tied with a gold band and a little flower
      `<circle cx="${n(-R * 0.12)}" cy="${n(-R * 1.22)}" r="${n(R * 0.36)}" fill="${st.hair}" ${ink(R * 0.07)}/>` +
      `<path d="M${n(-R * 0.4)} ${n(-R * 0.98)}Q${n(-R * 0.12)} ${n(-R * 0.86)} ${n(R * 0.16)} ${n(-R * 1.0)}" fill="none" stroke="${C.ink}" stroke-width="${n(R * 0.2)}"/><path d="M${n(-R * 0.4)} ${n(-R * 0.98)}Q${n(-R * 0.12)} ${n(-R * 0.86)} ${n(R * 0.16)} ${n(-R * 1.0)}" fill="none" stroke="${C.gold}" stroke-width="${n(R * 0.11)}"/>` +
      `<circle cx="${n(R * 0.16)}" cy="${n(-R * 1.42)}" r="${n(R * 0.13)}" fill="${C.verm}" ${ink(R * 0.04)}/>` +
      tilak(R * 0.64, -R * 0.44, R);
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
};

/** Hanuman and the vanaras (and the bear-elder Jambavan) */
export const vanara = (d: Defs, kind: VanaraKind, o: FigOpts) => {
  const base = STYLES[kind];
  let st: Style = o.dull && kind === 'hanuman' ? { ...base, skin: DULL_SKIN, muzzle: '#E8CBAA', cloth: '#A8442A', sash: '#C89A4A', tailC: '#A85E34', tuft: '#7A4024' } : base;
  if (kind === 'hanuman') st = { ...st, bones: BONES[o.build ?? (o.dull ? 'lean' : 'hero')] };
  const hero = kind === 'hanuman' && st.bones === BONES.hero;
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

  // tail: long S-curve, tapering, with a darker tuft
  if (j.tail.length > 2 && st.tailC) {
    const tw0 = b.arm * 0.72;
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
  }

  // sash streaming from the back of the waist
  const sashAt = add(j.hip, unit(sub(j.neck, j.hip)), L * 0.12);
  const sashDir: Pt = air ? [-1, 0.25] : [-0.75, 1];
  const sl = L * (child ? 0.9 : 1.0);
  const s1 = add(sashAt, sashDir, sl * 0.5);
  const s2 = add(sashAt, sashDir, sl);
  const s3 = add(s2, sashDir, sl * 0.12);
  out += `<g ${anim('hl-sway', 2.6)}><path d="M${n(sashAt[0])} ${n(sashAt[1])}C${n(s1[0] - 6)} ${n(s1[1] - 5)} ${n(s1[0] + 4)} ${n(s1[1] + 4)} ${n(s2[0])} ${n(s2[1])}L${n(s3[0] - 2)} ${n(s3[1] + 1)}L${n(s2[0] + 2.4)} ${n(s2[1] + 2.4)}C${n(s1[0] + 6)} ${n(s1[1] + 6)} ${n(s1[0] - 2)} ${n(s1[1] - 1)} ${n(sashAt[0] + 2.4)} ${n(sashAt[1] + 1.4)}Z" fill="${st.sash}" ${ink(ow * 0.8)}/></g>`;

  // back arm, back leg (shadowed — they recede)
  const backSk: Skin = { ...sk, base: sk.back };
  const ba = armSegs(j.bs, j.be, j.bh, b.arm * 0.94, child);
  out += fleshGroup(ba, handPath(j.be, j.bh, b.arm * 0.94, fist && pose === POSES.lift), backSk, sk.back, ow, { rim: null });
  out += band(mix(j.bs, j.be, 0.32), sub(j.be, j.bs), b.arm * 1.05, 1.6, gold) + band(mix(j.be, j.bh, 0.9), sub(j.bh, j.be), b.arm * 0.6, 1.4, gold);
  const bl = legSegs(j.bhip, j.bk, j.bf, b.leg * 0.95, child);
  out += fleshGroup(bl, footPath(j.bk, j.bf, b.leg * 0.95, air), backSk, sk.back, ow, { rim: null });
  out += band(mix(j.bk, j.bf, 0.93), sub(j.bf, j.bk), b.leg * 0.5, 1.6, gold);
  out += clothSleeve(d, st, j.bhip, j.bk, b.leg * 0.95, ow, child, true);

  // torso
  out += rotT(torso(d, st, L, tw, ow, rim, hero));
  // front leg
  const fl = legSegs(j.fhip, j.fk, j.ff, b.leg, child);
  out += fleshGroup(fl, footPath(j.fk, j.ff, b.leg, air), sk, sk.base, ow, { rim });
  out += band(mix(j.fk, j.ff, 0.93), sub(j.ff, j.fk), b.leg * 0.5, 1.7, gold);
  out += clothSleeve(d, st, j.fhip, j.fk, b.leg, ow, child, false);
  // waist wrap + pleats over both hips
  out += rotT(waist(d, st, L, tw, ow, child, gold));
  // neck
  const nb = add(j.head, unit(sub(j.neck, j.head)), R * 0.7);
  out += fleshGroup([{ a: j.neck, b: nb, prof: [[0, R * (child ? 0.9 : 1.15)], [1, R * (child ? 0.75 : 0.95)]] }], '', sk, sk.base, ow, { rim: null });
  // head
  const face: Face = o.face ?? (child ? 'joy' : o.dull ? 'calm' : 'calm');
  const jaw: Jaw = o.jaw ?? (child ? 'child' : 'marked');
  // front arm, armlet, bangles
  const fa = armSegs(j.fs, j.fe, j.fh, b.arm, child);
  out += fleshGroup(fa, handPath(j.fe, j.fh, b.arm, fist), sk, sk.base, ow, { rim });
  if (!child) out += band(mix(j.fs, j.fe, 0.32), sub(j.fe, j.fs), b.arm * 1.08, 1.8, gold) + `<circle cx="${n(mix(j.fs, j.fe, 0.32)[0])}" cy="${n(mix(j.fs, j.fe, 0.32)[1])}" r="1.4" fill="${C.verm}" ${ink(0.6)}/>`;
  out += band(mix(j.fe, j.fh, 0.9), sub(j.fh, j.fe), b.arm * 0.62, 1.5, gold) + band(mix(j.fe, j.fh, 0.78), sub(j.fh, j.fe), b.arm * 0.66, 1.1, gold);
  // gada resting over the shoulder sits behind the head
  const shoulderMace = o.mace && o.maceAngle !== undefined && o.maceAngle < -30 && pose !== POSES.lift;
  if (shoulderMace) out += mace(j.fh, o.maceAngle ?? 0, R * 1.3);
  // head last, so raised arms never hide the face
  out += `<g transform="translate(${n(j.head[0])} ${n(j.head[1])}) rotate(${n(j.headDeg * 0.6)})">${head(d, st, R, face, jaw, !!o.dull)}</g>`;
  if (o.mace && !shoulderMace) out += pose === POSES.lift ? mace(j.bh, 150, R * 1.25) : mace(j.fh, o.maceAngle ?? (pose === POSES.fly ? -10 : 20), R * 1.3);
  const s = o.s ?? 1;
  const f = o.facing ?? 1;
  const minY = air ? 0 : Math.max(j.ff[1], j.bf[1]) + b.leg * 0.4;
  const glowS = o.glow ? glow(d, o.x, o.y - (air ? 0 : b.torso * s), (b.torso + R * 3) * s * 1.6, o.glow, 0.55) : '';
  const body = `<g transform="translate(${n(o.x)} ${n(o.y)}) rotate(${n(o.rot ?? 0)}) scale(${n(s * f)} ${n(s)}) translate(0 ${n(-minY)})">${out}${o.extra ?? ''}</g>`;
  return glowS + (o.bob ? `<g ${anim('hl-bob', o.bob)}>${body}</g>` : body);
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
  const fill = back ? d.dots(shadeOf(st.cloth), st.cloth2, 6, 0.7, 0.5) : d.dots(st.cloth, st.cloth2, 6, 0.7, 0.7);
  return (
    `<path d="${p}" fill="${fill}" ${ink(ow)}/>` +
    `<path d="${fold(0.35)}${fold(-0.25)}" stroke="${C.ink}" stroke-width="0.7" opacity="0.45"/>` +
    `<path d="M${n(h0[0])} ${n(h0[1])}L${n(h1[0])} ${n(h1[1])}" stroke="${C.ink}" stroke-width="3.2" stroke-linecap="round"/><path d="M${n(h0[0])} ${n(h0[1])}L${n(h1[0])} ${n(h1[1])}" stroke="${st.cloth2}" stroke-width="1.8" stroke-linecap="round"/>`
  );
};

const SHADES: Record<string, string> = { [C.verm]: '#9A2A16', [C.turm]: '#B87C12', [C.indigo]: '#152A50', [C.leaf]: '#2A5A28', [C.cream]: '#C9B48E', '#9E3A22': '#702816', '#A8442A': '#7A3020' };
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
  const line = (p: string, op = 0.5, w = 0.8) => `<path d="${p}" fill="none" stroke="${sk.shade}" stroke-width="${w}" stroke-linecap="round" opacity="${op}"/>`;
  if (st.child) {
    t += line(`M${n(tw * 0.05)} ${n(-L * 0.62)}Q${n(tw * 0.4)} ${n(-L * 0.5)} ${n(tw * 0.48)} ${n(-L * 0.62)}`, 0.5);
    t += `<circle cx="${n(tw * 0.28)}" cy="${n(-L * 0.24)}" r="0.9" fill="${sk.shade}"/>`;
  } else {
    // pectorals, sternum, abdomen, serratus — believable, not bodybuilder
    t += line(`M${n(-tw * 0.05)} ${n(-L * 0.62)}Q${n(tw * 0.25)} ${n(-L * 0.56)} ${n(tw * 0.5)} ${n(-L * 0.66)}`, hero ? 0.95 : 0.7, hero ? 1.8 : 1.1);
    if (hero) {
      // mighty pectorals and trapezius: shadowed mass under the chest line
      t += `<path d="M${n(-tw * 0.02)} ${n(-L * 0.6)}Q${n(tw * 0.25)} ${n(-L * 0.52)} ${n(tw * 0.5)} ${n(-L * 0.64)}Q${n(tw * 0.3)} ${n(-L * 0.5)} ${n(tw * 0.02)} ${n(-L * 0.54)}Z" fill="${sk.shade}" opacity="0.45"/>`;
      t += line(`M${n(-tw * 0.3)} ${n(-L * 0.98)}Q${n(-tw * 0.2)} ${n(-L * 1.1)} ${n(-tw * 0.08)} ${n(-L * 1.06)}`, 0.6, 1);
      t += line(`M${n(tw * 0.3)} ${n(-L * 0.5)}q${n(-tw * 0.02)} ${n(L * 0.1)} ${n(0)} ${n(L * 0.22)}`, 0.45, 0.9);
    }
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
  if (st.thread) t += `<path d="M${n(tw * 0.36)} ${n(-L * 0.98)}Q${n(tw * 0.02)} ${n(-L * 0.5)} ${n(-tw * 0.3)} ${n(-L * 0.12)}" fill="none" stroke="${C.ink}" stroke-width="1.7" opacity="0.5"/><path d="M${n(tw * 0.36)} ${n(-L * 0.98)}Q${n(tw * 0.02)} ${n(-L * 0.5)} ${n(-tw * 0.3)} ${n(-L * 0.12)}" fill="none" stroke="#FFF6E0" stroke-width="0.9"/>`;
  // necklace: gold collar + bead strand with a pendant
  if (st.necklace) {
    t +=
      `<path d="M${n(-tw * 0.16)} ${n(-L * 1.0)}Q${n(tw * 0.12)} ${n(-L * 0.8)} ${n(tw * 0.4)} ${n(-L * 0.96)}" fill="none" stroke="${C.ink}" stroke-width="3"/><path d="M${n(-tw * 0.16)} ${n(-L * 1.0)}Q${n(tw * 0.12)} ${n(-L * 0.8)} ${n(tw * 0.4)} ${n(-L * 0.96)}" fill="none" stroke="${C.gold}" stroke-width="1.8"/>` +
      beads([[-tw * 0.24, -L * 0.96], [tw * 0.1, -L * 0.7], [tw * 0.46, -L * 0.9]], 2.6, 0.9, C.gold) +
      `<path d="M${n(tw * 0.1)} ${n(-L * 0.72)}l2 3l-2 3l-2 -3z" fill="${C.verm}" ${ink(0.6)}/>`;
  } else if (st.child) {
    // a child's amulet thread
    t += `<path d="M${n(-tw * 0.18)} ${n(-L * 0.98)}Q${n(tw * 0.12)} ${n(-L * 0.8)} ${n(tw * 0.38)} ${n(-L * 0.94)}" fill="none" stroke="${C.verm}" stroke-width="1"/><circle cx="${n(tw * 0.12)}" cy="${n(-L * 0.82)}" r="1.5" fill="${C.gold}" ${ink(0.6)}/>`;
  }
  return t;
};

/** waist wrap with gold border, knot and front pleats */
const waist = (d: Defs, st: Style, L: number, tw: number, ow: number, child: boolean, gold: string) => {
  const top = -L * (child ? 0.2 : 0.22);
  const fill = d.dots(st.cloth, st.cloth2, 6, 0.7, 0.7);
  const w0 = tw * 0.36;
  const w1 = tw * 0.5;
  let t = `<path d="M${n(-w0)} ${n(top)}Q${n(0)} ${n(top - 2)} ${n(w0 + 1)} ${n(top)}L${n(w1 * 0.9)} ${n(L * 0.12)}Q${n(0)} ${n(L * 0.2)} ${n(-w1 * 0.85)} ${n(L * 0.1)}Z" fill="${fill}" ${ink(ow)}/>`;
  // front pleats (kachha) falling between the legs
  t += `<path d="M${n(tw * 0.12)} ${n(top + 2)}L${n(tw * 0.34)} ${n(L * (child ? 0.42 : 0.6))}L${n(tw * 0.18)} ${n(L * (child ? 0.48 : 0.68))}L${n(tw * 0.04)} ${n(L * (child ? 0.42 : 0.62))}Z" fill="${fill}" ${ink(ow * 0.9)}/>`;
  t += `<path d="M${n(tw * 0.18)} ${n(top + 4)}L${n(tw * 0.22)} ${n(L * (child ? 0.4 : 0.58))}M${n(tw * 0.26)} ${n(top + 4)}L${n(tw * 0.28)} ${n(L * (child ? 0.4 : 0.56))}" stroke="${C.ink}" stroke-width="0.6" opacity="0.5"/>`;
  // gold waistband with a knot
  t += `<path d="M${n(-w0 - 1)} ${n(top)}Q${n(0)} ${n(top - 2.5)} ${n(w0 + 2)} ${n(top)}" fill="none" stroke="${C.ink}" stroke-width="4.4"/><path d="M${n(-w0 - 1)} ${n(top)}Q${n(0)} ${n(top - 2.5)} ${n(w0 + 2)} ${n(top)}" fill="none" stroke="${gold}" stroke-width="2.6"/>`;
  t += `<circle cx="${n(tw * 0.2)}" cy="${n(top)}" r="${child ? 1.8 : 2.2}" fill="${st.sash}" ${ink(0.8)}/>`;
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
type NobleStyle = { fill: string; rim: string; cloth: string; hair: 'jata' | 'crown' | 'bun' | 'helmet'; halo?: string; beard?: boolean; bow?: boolean; face?: string; scarf?: string; fangs?: boolean; belly?: boolean; heads?: number };

const NOBLES: Record<NobleKind, NobleStyle> = {
  rama: { fill: '#22406F', rim: C.gold, cloth: '#5A4A2A', hair: 'jata', halo: '#FFD77A', bow: true },
  lakshmana: { fill: '#3A2E2A', rim: C.gold, cloth: '#5A4A2A', hair: 'jata', halo: '#FFE3A0', bow: true },
  bharata: { fill: '#2A2A3E', rim: C.gold, cloth: '#5A4A2A', hair: 'jata', bow: true },
  sage: { fill: '#E9B07A', rim: C.ink, cloth: '#E89A3A', hair: 'jata', beard: true, face: '#E9B07A', halo: '#FFF0C0' },
  god: { fill: '#5D6FA8', rim: C.gold, cloth: C.verm, hair: 'crown', halo: '#FFE6A0', face: '#5D6FA8' },
  indra: { fill: '#E7B44E', rim: C.ink, cloth: C.verm, hair: 'crown', halo: '#FFF2C0', face: '#E7B44E' },
  vayu: { fill: '#8EA9C9', rim: C.ink, cloth: C.indigo, hair: 'crown', face: '#9FB8D6', scarf: C.cream },
  guard: { fill: '#3B2A3A', rim: C.ink, cloth: C.verm, hair: 'helmet' },
  kubera: { fill: '#E2AE5A', rim: C.ink, cloth: '#3E8E5A', hair: 'crown', halo: '#FFF2C0', face: '#E2AE5A', belly: true },
  rakshasa: { fill: '#4A5E3A', rim: C.ink, cloth: '#6A1E2A', hair: 'helmet', face: '#5E7448', fangs: true },
  rakshasi: { fill: '#5A3A5E', rim: C.ink, cloth: C.verm, hair: 'crown', face: '#6E4A72', fangs: true, belly: true },
  ravana: { fill: '#3A3A5A', rim: C.gold, cloth: '#7A1A1A', hair: 'crown', face: '#4A4A6E', fangs: true, heads: 5 },
  indrajit: { fill: '#2E2A4A', rim: C.ink, cloth: '#5A1A3A', hair: 'crown', face: '#3E3A5E', bow: true },
  kalanemi: { fill: '#B88A5A', rim: C.ink, cloth: '#C8682A', hair: 'jata', beard: true, face: '#9AA07A', fangs: true },
  sushena: { fill: '#B8824A', rim: C.ink, cloth: '#E8D2A0', hair: 'jata', beard: true, face: '#B8824A' },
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
  const st = NOBLES[kind];
  const b = BONES.human;
  const pose: Pose = typeof o.pose === 'string' ? POSES[o.pose] : (o.pose ?? POSES.archer);
  const j = solve(b, pose);
  const silhouette = !st.face;
  const fill = st.fill;
  const R = b.headR;
  const sk: Skin = { base: fill, shade: darker(fill), rim: silhouette ? st.rim : '#FFF0D0', back: darker(fill) };
  const ow = 1.15;
  let out = '';
  // halo (behind)
  if (st.halo) out += halo(d, j.head[0], j.head[1] - 2, R * 2.3, st.halo);
  // quiver on the back
  if (st.bow) {
    const q0 = j.bs;
    out += `<g transform="translate(${n(q0[0])} ${n(q0[1])}) rotate(${n(pose.torso - 28)})"><rect x="-4" y="-6" width="8" height="30" rx="2" fill="#5A3A22" ${ink(2)}/><path d="M-2 -6l-2 -8M1 -6l0 -9M3 -6l3 -8" ${ink(1.6, C.gold)}/></g>`;
  }
  const air = pose.root === 'hip';
  out += fleshGroup(armSegs(j.bs, j.be, j.bh, b.arm * 0.92, false), handPath(j.be, j.bh, b.arm * 0.92, false), sk, sk.back, ow, { rim: null });
  out += fleshGroup(legSegs(j.bhip, j.bk, j.bf, b.leg * 0.92, false), footPath(j.bk, j.bf, b.leg * 0.92, air), sk, sk.back, ow, { rim: null });
  // torso
  const L = Math.hypot(j.neck[0] - j.hip[0], j.neck[1] - j.hip[1]);
  const tw = b.torsoW;
  const tdeg = (Math.atan2(j.neck[1] - j.hip[1], j.neck[0] - j.hip[0]) * 180) / Math.PI + 90;
  let torsoS = `<path d="${smooth(
    [
      [-tw * 0.3, 2],
      [-tw * 0.3, -L * 0.4],
      [-tw * 0.46, -L * 0.82],
      [-tw * 0.3, -L * 0.98],
      [0, -L - 2],
      [tw * 0.42, -L * 0.98],
      [tw * 0.56, -L * 0.82],
      [tw * 0.4, -L * 0.45],
      [tw * 0.32, 2],
    ],
    true,
  )}" fill="${silhouette ? fill : d.lgrad([[0, sk.shade], [0.4, fill], [1, fill]], 0, 0, 1, 0)}" ${ink(2.2)}/>`;
  // garment: bark cloth for the exiles; robe for sages; silk for gods
  const hem = (kind === 'rama' || kind === 'lakshmana' || kind === 'bharata') && pose !== POSES.lie;
  const clothFill = hem ? d.hatch(st.cloth, '#3E3220', 4, 1.2, 90) : d.flowers(st.cloth, C.gold, C.cream, 10);
  const skirtLen = kind === 'sage' || kind === 'god' || kind === 'indra' || kind === 'vayu' ? L * 0.95 : L * 0.7;
  torsoS += `<path d="M${n(-tw * 0.42)} ${n(-L * 0.22)}L${n(tw * 0.42)} ${n(-L * 0.22)}L${n(tw * 0.55)} ${n(skirtLen * 0.8)}${hem ? `l${n(-tw * 0.18)} ${n(-4)}l${n(-tw * 0.18)} 5l${n(-tw * 0.2)} -4l${n(-tw * 0.2)} 5l${n(-tw * 0.2)} -5` : `Q0 ${n(skirtLen * 0.9)} ${n(-tw * 0.55)} ${n(skirtLen * 0.8)}`}L${n(-tw * 0.55)} ${n(skirtLen * 0.8)}Z" fill="${clothFill}" ${ink(2.2)}/>`;
  torsoS += `<path d="M${n(-tw * 0.44)} ${n(-L * 0.22)}H${n(tw * 0.44)}" stroke="${st.rim === C.ink ? C.gold : st.rim}" stroke-width="3"/>`;
  if (silhouette) torsoS += `<path d="M${n(tw * 0.5)} ${n(-L * 0.86)}Q${n(tw * 0.42)} ${n(-L * 0.5)} ${n(tw * 0.3)} ${n(-L * 0.3)}" fill="none" stroke="${st.rim}" stroke-width="1.4" opacity="0.8"/>`;
  if (st.belly) torsoS += `<ellipse cx="${n(tw * 0.2)}" cy="${n(-L * 0.38)}" rx="${n(tw * 0.5)}" ry="${n(L * 0.3)}" fill="${st.face ?? fill}" ${ink(2)}/><path d="M${n(tw * 0.0)} ${n(-L * 0.3)}q${n(tw * 0.3)} ${n(L * 0.12)} ${n(tw * 0.6)} 0" fill="none" stroke="${darker(st.face ?? fill)}" stroke-width="1"/>` + beads([[-tw * 0.3, -L * 0.94], [tw * 0.2, -L * 0.66], [tw * 0.6, -L * 0.9]], 3, 1.6, C.gold);
  if (kind === 'sage') torsoS += beads([[-tw * 0.3, -L * 0.92], [tw * 0.05, -L * 0.55], [tw * 0.4, -L * 0.86]], 3, 1.4, '#7A3A1A');
  if (kind === 'god' || kind === 'indra' || kind === 'vayu') torsoS += beads([[-tw * 0.4, -L * 0.92], [tw * 0.05, -L * 0.7], [tw * 0.48, -L * 0.88]], 3, 1.5, C.gold);
  out += `<g transform="rotate(${n(tdeg)})">${torsoS}</g>`;
  out += fleshGroup(legSegs(j.fhip, j.fk, j.ff, b.leg, false), footPath(j.fk, j.ff, b.leg, air), sk, fill, ow, { rim: silhouette ? st.rim : null, shade: !silhouette });
  // head
  let hd = '';
  if (st.hair === 'jata') hd += `<path d="M${n(-R * 0.7)} ${n(-R * 0.6)}Q${n(-R * 0.6)} ${n(-R * 2.1)} ${n(R * 0.05)} ${n(-R * 2.2)}Q${n(R * 0.6)} ${n(-R * 2.1)} ${n(R * 0.5)} ${n(-R * 0.8)}Z" fill="${silhouette ? fill : '#3A2A22'}" ${ink(2)}/><path d="M${n(-R * 0.45)} ${n(-R * 1.5)}h${n(R * 0.9)}" stroke="${C.gold}" stroke-width="1.6"/>`;
  if (st.hair === 'crown')
    hd += `<path d="M${n(-R * 0.85)} ${n(-R * 0.5)}L${n(-R * 0.75)} ${n(-R * 1.6)}Q${n(0)} ${n(-R * 3.2)} ${n(R * 0.75)} ${n(-R * 1.6)}L${n(R * 0.85)} ${n(-R * 0.5)}Z" fill="${C.gold}" ${ink(2)}/><circle cy="${n(-R * 1.25)}" r="${n(R * 0.24)}" fill="${C.verm}" ${ink(1.2)}/><circle cy="${n(-R * 2.75)}" r="${n(R * 0.18)}" fill="${C.verm}"/>`;
  if (st.hair === 'helmet') hd += `<path d="M${n(-R)} ${n(-R * 0.2)}Q${n(-R)} ${n(-R * 1.6)} 0 ${n(-R * 1.9)}Q${n(R)} ${n(-R * 1.6)} ${n(R)} ${n(-R * 0.2)}Z" fill="${C.gold}" ${ink(2)}/>`;
  // head shape: profile with a straight nose and chin
  hd += `<path d="${smooth([[-R * 0.4, R * 0.95], [-R * 0.92, R * 0.3], [-R * 0.95, -R * 0.3], [-R * 0.55, -R * 0.88], [R * 0.1, -R * 1.0], [R * 0.7, -R * 0.7], [R * 0.95, -R * 0.2], [R * 1.22, R * 0.22], [R * 0.98, R * 0.36], [R * 0.98, R * 0.62], [R * 0.7, R * 0.98], [R * 0.2, R * 1.0]], true, 0.95)}" fill="${st.face ?? fill}" ${ink(2)}/>`;
  if (st.face) {
    hd +=
      `<path d="M${n(R * 0.22)} ${n(-R * 0.18)}q${n(R * 0.24)} ${n(-R * 0.18)} ${n(R * 0.5)} 0q${n(-R * 0.24)} ${n(R * 0.14)} ${n(-R * 0.5)} 0z" fill="${C.cream}" ${ink(1)}/><circle cx="${n(R * 0.52)}" cy="${n(-R * 0.18)}" r="${n(R * 0.09)}" fill="${C.ink}"/><path d="M${n(R * 0.22)} ${n(-R * 0.18)}l${n(-R * 0.2)} ${n(-R * 0.08)}" ${ink(1)}/>` +
      `<path d="M${n(R * 0.18)} ${n(-R * 0.44)}q${n(R * 0.32)} ${n(-R * 0.18)} ${n(R * 0.62)} 0" fill="none" ${ink(1.3)}/>` +
      `<path d="M${n(R * 0.95)} ${n(R * 0.55)}q${n(-R * 0.14)} ${n(R * 0.06)} ${n(-R * 0.26)} ${n(-R * 0.02)}" fill="none" ${ink(1)}/>` +
      `<circle cx="${n(R * 0.72)}" cy="${n(-R * 0.62)}" r="${n(R * 0.1)}" fill="${C.verm}"/>`;
  }
  if (st.fangs) hd += `<path d="M${n(R * 0.92)} ${n(R * 0.5)}l${n(-R * 0.06)} ${n(R * 0.34)}l${n(-R * 0.1)} ${n(-R * 0.3)}M${n(R * 0.72)} ${n(R * 0.52)}l${n(-R * 0.04)} ${n(R * 0.28)}l${n(-R * 0.1)} ${n(-R * 0.26)}" fill="#FFFBF0" ${ink(0.8)}/><path d="M${n(R * 0.2)} ${n(-R * 0.4)}l${n(R * 0.6)} ${n(R * 0.14)}" ${ink(R * 0.14)}/><circle cx="${n(R * 0.52)}" cy="${n(-R * 0.18)}" r="${n(R * 0.1)}" fill="#E8A020"/>`;
  if (st.beard) hd += `<path d="M${n(-R * 0.3)} ${n(R * 0.3)}Q${n(R * 0.2)} ${n(R * 2.4)} ${n(R * 0.5)} ${n(R * 2.3)}Q${n(R * 1.1)} ${n(R * 1.3)} ${n(R * 0.95)} ${n(R * 0.5)}Q${n(R * 0.3)} ${n(R * 0.75)} ${n(-R * 0.3)} ${n(R * 0.3)}Z" fill="${C.cream}" ${ink(1.6)}/>`;
  if (silhouette) hd += `<path d="M${n(R * 0.6)} ${n(-R * 0.75)}A${n(R)} ${n(R)} 0 0 1 ${n(R * 0.95)} ${n(R * 0.25)}" fill="none" stroke="${st.rim}" stroke-width="1.4"/>`;
  // neck under the head
  out += fleshGroup([{ a: j.neck, b: add(j.head, unit(sub(j.neck, j.head)), R * 0.6), prof: [[0, R * 0.95], [1, R * 0.8]] }], '', sk, fill, ow, { shade: false });
  const hg = `<g transform="translate(${n(j.head[0])} ${n(j.head[1])}) rotate(${n(j.headDeg * 0.5)})">${hd}</g>`;
  // Ravana: ten heads — the visible ones fan out behind the first
  if (st.heads) for (let i = st.heads - 1; i > 0; i--) out += `<g transform="translate(${n(-i * R * 1.55 * (i % 2 ? 1 : -0.7))} ${n(i * 1.5)}) scale(0.92)"><g transform="translate(${n(j.head[0])} ${n(j.head[1])})">${hd}</g></g>`;
  out += hg;
  // flowing scarf for the Wind God
  if (st.scarf) {
    const s0 = j.bs;
    out += `<path d="M${n(s0[0])} ${n(s0[1])}C${n(s0[0] - 30)} ${n(s0[1] - 30)} ${n(s0[0] - 60)} ${n(s0[1] + 10)} ${n(s0[0] - 90)} ${n(s0[1] - 18)}C${n(s0[0] - 70)} ${n(s0[1] + 20)} ${n(s0[0] - 40)} ${n(s0[1] + 4)} ${n(s0[0] - 8)} ${n(s0[1] + 16)}Z" fill="${st.scarf}" ${ink(2)} ${anim('hl-sway', 4)}/>`;
  }
  out += fleshGroup(armSegs(j.fs, j.fe, j.fh, b.arm, false), handPath(j.fe, j.fh, b.arm, false), sk, fill, ow, { rim: silhouette ? st.rim : null, shade: !silhouette });
  if (!silhouette || st.rim === C.gold) out += band(mix(j.fe, j.fh, 0.88), sub(j.fh, j.fe), b.arm * 0.6, 1.3, C.gold);
  if (st.bow && pose === POSES.archer) out += bow(j.fh, 0, 1);
  const s = o.s ?? 1;
  const f = o.facing ?? 1;
  const minY = pose.root === 'hip' ? 0 : Math.max(j.ff[1], j.bf[1]) + b.leg * 0.4;
  return `<g transform="translate(${n(o.x)} ${n(o.y)}) rotate(${n(o.rot ?? 0)}) scale(${n(s * f)} ${n(s)}) translate(0 ${n(-minY)})">${out}${o.extra ?? ''}</g>`;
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
