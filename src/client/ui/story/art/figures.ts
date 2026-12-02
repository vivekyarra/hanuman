// Figures: a forward-kinematics rig shared by Hanuman (child/adult), the
// vanaras, sages and the haloed noble silhouettes. Limbs are drawn as ink
// strokes under colored strokes — the bold outlined look of Pattachitra.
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
  gaze: { torso: -6, head: -26, fa: [140, 168], ba: [-18, -6], fl: [8, 0], bl: [-10, 2], tail: [-110, 38] },
  crouch: { torso: 32, head: -30, fa: [60, 20], ba: [40, 10], fl: [95, -10], bl: [70, -30], tail: [-120, 40] },
  leap: { torso: 38, head: -22, fa: [158, 172], ba: [128, 150], fl: [-24, -62], bl: [-52, -92], tail: [-112, -30], root: 'hip' },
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
} as const satisfies Record<string, Pose>;
export type PoseName = keyof typeof POSES;

type Bones = { torso: number; neck: number; ua: number; fa: number; th: number; sh: number; headR: number; arm: number; leg: number; torsoW: number; tail: number; tailSeg: number };

const BONES = {
  child: { torso: 15, neck: 3, ua: 9, fa: 8, th: 9, sh: 9, headR: 13, arm: 7, leg: 9, torsoW: 22, tail: 6, tailSeg: 9 },
  adult: { torso: 30, neck: 4, ua: 17, fa: 16, th: 19, sh: 19, headR: 13, arm: 10, leg: 12, torsoW: 28, tail: 6, tailSeg: 12 },
  human: { torso: 34, neck: 5, ua: 19, fa: 18, th: 25, sh: 25, headR: 8.5, arm: 7, leg: 9, torsoW: 20, tail: 0, tailSeg: 0 },
} as const satisfies Record<string, Bones>;

const rad = (deg: number) => (deg * Math.PI) / 180;
const dir = (deg: number): Pt => [Math.sin(rad(deg)), Math.cos(rad(deg))];
const add = (p: Pt, v: Pt, k: number): Pt => [p[0] + v[0] * k, p[1] + v[1] * k];

type Joints = { hip: Pt; neck: Pt; head: Pt; headDeg: number; torsoDeg: number; fs: Pt; fe: Pt; fh: Pt; bs: Pt; be: Pt; bh: Pt; fk: Pt; ff: Pt; bk: Pt; bf: Pt; fhip: Pt; bhip: Pt; tail: Pt[] };

const solve = (b: Bones, p: Pose): Joints => {
  const hip: Pt = [0, 0];
  const up: Pt = [Math.sin(rad(p.torso)), -Math.cos(rad(p.torso))];
  const neck = add(hip, up, b.torso);
  const headDeg = p.torso + (p.head ?? 0);
  const hu: Pt = [Math.sin(rad(headDeg)), -Math.cos(rad(headDeg))];
  const head = add(neck, hu, b.neck + b.headR * 0.8);
  const sh = add(hip, up, b.torso * 0.88);
  const side: Pt = [up[1] * -1, up[0]]; // perpendicular (towards front)
  const fs = add(sh, side, b.torsoW * 0.12);
  const bs = add(sh, side, -b.torsoW * 0.18);
  const fe = add(fs, dir(p.fa[0]), b.ua);
  const fh = add(fe, dir(p.fa[1]), b.fa);
  const be = add(bs, dir(p.ba[0]), b.ua);
  const bh = add(be, dir(p.ba[1]), b.fa);
  const fhip = add(hip, side, b.torsoW * 0.12);
  const bhip = add(hip, side, -b.torsoW * 0.12);
  const fk = add(fhip, dir(p.fl[0]), b.th);
  const ff = add(fk, dir(p.fl[1]), b.sh);
  const bk = add(bhip, dir(p.bl[0]), b.th);
  const bf = add(bk, dir(p.bl[1]), b.sh);
  const tail: Pt[] = [];
  if (b.tail && p.tail) {
    let a = p.tail[0];
    let cur = add(hip, side, -b.torsoW * 0.3);
    tail.push(cur);
    for (let i = 0; i < b.tail; i++) {
      cur = add(cur, dir(a), b.tailSeg * (1 - i * 0.08));
      tail.push(cur);
      a += p.tail[1] * (0.4 + i * 0.25);
    }
  }
  return { hip, neck, head, headDeg, torsoDeg: p.torso, fs, fe, fh, bs, be, bh, fk, ff, bk, bf, fhip, bhip, tail };
};

const limb = (pts: readonly Pt[], w: number, color: string, outline = 2.6) => {
  const d = smooth(pts, false, 0.8);
  return `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="${n(w + outline * 2)}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${color}" stroke-width="${n(w)}" stroke-linecap="round" stroke-linejoin="round"/>`;
};

const foot = (k: Pt, f: Pt, w: number, color: string) => {
  const ang = Math.atan2(f[1] - k[1], f[0] - k[0]) - Math.PI / 2;
  const deg = (ang * 180) / Math.PI;
  return `<ellipse cx="${n(f[0] + Math.cos(ang) * w * 0.35)}" cy="${n(f[1] + Math.sin(ang) * w * 0.35)}" rx="${n(w * 0.75)}" ry="${n(w * 0.42)}" transform="rotate(${n(deg)} ${n(f[0])} ${n(f[1])})" fill="${color}" ${ink(2.2)}/>`;
};

export type VanaraKind = 'child' | 'hanuman' | 'sugriva' | 'angada' | 'vanara' | 'jambavan' | 'scholar';

type Style = { bones: Bones; body: string; limb: string; face: string; cloth: string; cloth2: string; crown: 'tuft' | 'mukut' | 'band' | 'none' | 'shikha'; bear?: boolean; beard?: boolean; shawl?: string };

const STYLES: Record<VanaraKind, Style> = {
  child: { bones: BONES.child, body: C.saffron, limb: '#C45A1E', face: C.peach, cloth: C.turm, cloth2: C.verm, crown: 'tuft' },
  hanuman: { bones: BONES.adult, body: '#D9532A', limb: '#AE3E1C', face: C.peach, cloth: C.turm, cloth2: C.verm, crown: 'mukut' },
  sugriva: { bones: BONES.adult, body: '#B8772E', limb: '#8E5A22', face: '#EBC79A', cloth: C.indigo, cloth2: C.gold, crown: 'band' },
  angada: { bones: BONES.adult, body: '#C98A3A', limb: '#9E6A2A', face: '#F0CFA0', cloth: C.leaf, cloth2: C.gold, crown: 'mukut' },
  vanara: { bones: BONES.adult, body: '#A86A32', limb: '#7E4E24', face: '#E8C49A', cloth: C.verm, cloth2: C.turm, crown: 'none' },
  jambavan: { bones: BONES.adult, body: '#3A2A22', limb: '#2A1C16', face: '#8A6A52', cloth: C.verm, cloth2: C.gold, crown: 'band', bear: true, beard: true },
  scholar: { bones: BONES.human, body: '#D98A4A', limb: '#B86E36', face: C.peach, cloth: C.cream, cloth2: C.verm, crown: 'shikha', shawl: '#EBD6A8' },
};

/** profile head facing +x; R = radius */
const vanaraHead = (st: Style, R: number) => {
  const face = st.face;
  let h = '';
  if (st.bear) {
    // round bear ears, long muzzle, white old-age brows
    h +=
      `<circle cx="${n(-R * 0.45)}" cy="${n(-R * 0.82)}" r="${n(R * 0.32)}" fill="${st.body}" ${ink(2.2)}/>` +
      `<circle r="${n(R)}" fill="${st.body}" ${ink(2.6)}/>` +
      `<path d="M${n(R * 0.2)} ${n(-R * 0.2)}Q${n(R * 1.5)} ${n(-R * 0.25)} ${n(R * 1.55)} ${n(R * 0.2)}Q${n(R * 1.3)} ${n(R * 0.7)} ${n(R * 0.3)} ${n(R * 0.6)}Z" fill="${face}" ${ink(2.4)}/>` +
      `<ellipse cx="${n(R * 1.5)}" cy="${n(R * 0.02)}" rx="${n(R * 0.2)}" ry="${n(R * 0.14)}" fill="${C.ink}"/>` +
      `<path d="M${n(R * 0.9)} ${n(R * 0.42)}q${n(R * 0.3)} ${n(R * 0.1)} ${n(R * 0.5)} ${n(-R * 0.05)}" fill="none" ${ink(1.6)}/>` +
      `<circle cx="${n(R * 0.42)}" cy="${n(-R * 0.3)}" r="${n(R * 0.13)}" fill="${C.cream}" ${ink(1.4)}/><circle cx="${n(R * 0.46)}" cy="${n(-R * 0.3)}" r="${n(R * 0.06)}" fill="${C.ink}"/>` +
      `<path d="M${n(R * 0.1)} ${n(-R * 0.48)}q${n(R * 0.35)} ${n(-R * 0.3)} ${n(R * 0.7)} ${n(-R * 0.05)}" fill="none" stroke="${C.cream}" stroke-width="${n(R * 0.16)}" stroke-linecap="round"/>` +
      `<path d="M${n(R * 0.2)} ${n(R * 0.55)}q${n(R * 0.2)} ${n(R * 0.9)} ${n(-R * 0.3)} ${n(R * 1.1)}q${n(R * 0.5)} ${n(-R * 0.1)} ${n(R * 0.9)} ${n(-R * 0.9)}Z" fill="${C.cream}" ${ink(1.6)}/>`;
    return h;
  }
  if (st.crown === 'shikha') {
    // human scholar's head (Hanuman in disguise): shaven, tuft, gentle smile
    h +=
      `<circle r="${n(R)}" fill="${face}" ${ink(2.2)}/>` +
      `<path d="M${n(-R * 0.3)} ${n(-R * 0.95)}q${n(-R * 0.6)} ${n(-R * 0.6)} ${n(-R * 1.1)} ${n(-R * 0.1)}" fill="none" ${ink(R * 0.28)}/>` +
      `<path d="M${n(R * 0.95)} ${n(-R * 0.1)}l${n(R * 0.25)} ${n(R * 0.32)}l${n(-R * 0.25)} ${n(R * 0.08)}" fill="${face}" ${ink(1.6)}/>` +
      `<path d="M${n(R * 0.3)} ${n(-R * 0.2)}q${n(R * 0.18)} ${n(-R * 0.14)} ${n(R * 0.36)} 0" fill="none" ${ink(1.6)}/>` +
      `<path d="M${n(R * 0.45)} ${n(R * 0.55)}q${n(R * 0.18)} ${n(R * 0.08)} ${n(R * 0.3)} ${n(-R * 0.05)}" fill="none" ${ink(1.4)}/>` +
      `<path d="M${n(R * 0.6)} ${n(-R * 0.9)}v${n(R * 0.42)}M${n(R * 0.48)} ${n(-R * 0.9)}v${n(R * 0.42)}" stroke="${C.cream}" stroke-width="1.2"/>` +
      `<circle cx="${n(R * 0.54)}" cy="${n(-R * 0.6)}" r="${n(R * 0.1)}" fill="${C.verm}"/>`;
    return h;
  }
  // ear
  h += `<circle cx="${n(-R * 0.62)}" cy="${n(-R * 0.08)}" r="${n(R * 0.34)}" fill="${st.body}" ${ink(2.2)}/><circle cx="${n(-R * 0.6)}" cy="${n(-R * 0.06)}" r="${n(R * 0.17)}" fill="${face}"/>`;
  // cranium
  h += `<circle r="${n(R)}" fill="${st.body}" ${ink(2.6)}/>`;
  // face mask (heart-shaped, lighter)
  h += `<path d="M${n(-R * 0.08)} ${n(-R * 0.5)}Q${n(R * 0.35)} ${n(-R * 0.98)} ${n(R * 0.92)} ${n(-R * 0.42)}Q${n(R * 1.15)} ${n(R * 0.1)} ${n(R * 0.92)} ${n(R * 0.62)}Q${n(R * 0.3)} ${n(R * 0.95)} ${n(-R * 0.12)} ${n(R * 0.5)}Q${n(-R * 0.3)} ${n(0)} ${n(-R * 0.08)} ${n(-R * 0.5)}Z" fill="${face}" ${ink(1.8)}/>`;
  // the swollen jaw (hanu) / muzzle
  h += `<ellipse cx="${n(R * 0.78)}" cy="${n(R * 0.48)}" rx="${n(R * 0.48)}" ry="${n(R * 0.34)}" fill="${face}" ${ink(2.2)}/>`;
  h += `<path d="M${n(R * 0.5)} ${n(R * 0.56)}Q${n(R * 0.86)} ${n(R * 0.74)} ${n(R * 1.2)} ${n(R * 0.48)}" fill="none" ${ink(1.6)}/>`;
  h += `<ellipse cx="${n(R * 1.06)}" cy="${n(R * 0.2)}" rx="${n(R * 0.11)}" ry="${n(R * 0.08)}" fill="${C.ink}"/>`;
  // almond eye with kohl wing
  const ex = R * 0.46;
  const ey = -R * 0.16;
  const ew = R * 0.26;
  h +=
    `<path d="M${n(ex - ew)} ${n(ey)}Q${n(ex)} ${n(ey - ew * 0.85)} ${n(ex + ew)} ${n(ey)}Q${n(ex)} ${n(ey + ew * 0.6)} ${n(ex - ew)} ${n(ey)}Z" fill="${C.cream}" ${ink(1.5)}/>` +
    `<circle cx="${n(ex + ew * 0.2)}" cy="${n(ey - ew * 0.05)}" r="${n(ew * 0.42)}" fill="${C.ink}"/>` +
    `<circle cx="${n(ex + ew * 0.08)}" cy="${n(ey - ew * 0.2)}" r="${n(ew * 0.12)}" fill="${C.cream}"/>` +
    `<path d="M${n(ex - ew)} ${n(ey)}l${n(-ew * 0.45)} ${n(-ew * 0.2)}" fill="none" ${ink(1.5)}/>` +
    `<path d="M${n(ex - ew * 1.1)} ${n(ey - ew * 0.9)}Q${n(ex)} ${n(ey - ew * 1.8)} ${n(ex + ew * 1.15)} ${n(ey - ew * 0.85)}" fill="none" ${ink(R * 0.11)}/>`;
  // vermilion tilak
  h += `<path d="M${n(R * 0.66)} ${n(-R * 0.98)}q${n(R * 0.1)} ${n(R * 0.18)} ${n(R * 0.02)} ${n(R * 0.36)}q${n(-R * 0.1)} ${n(-R * 0.16)} ${n(-R * 0.02)} ${n(-R * 0.36)}Z" fill="${C.verm}" ${ink(1)}/>`;
  if (st.crown === 'tuft') {
    h += `<path d="M${n(-R * 0.1)} ${n(-R * 0.98)}q${n(-R * 0.1)} ${n(-R * 0.55)} ${n(R * 0.35)} ${n(-R * 0.6)}q${n(R * 0.35)} ${n(0)} ${n(R * 0.22)} ${n(R * 0.3)}q${n(-R * 0.15)} ${n(R * 0.2)} ${n(-R * 0.25)} ${n(-R * 0.05)}" fill="none" ${ink(R * 0.16)}/>`;
    h += `<path d="M${n(-R * 0.2)} ${n(R * 0.85)}q${n(R * 0.6)} ${n(R * 0.4)} ${n(R * 1.1)} ${n(R * 0.25)}" fill="none" stroke="${C.gold}" stroke-width="${n(R * 0.14)}" stroke-dasharray="${n(R * 0.12)} ${n(R * 0.1)}"/>`;
  } else if (st.crown === 'mukut') {
    // tall golden crown (kirita) with jewels and a lotus finial
    h +=
      `<path d="M${n(-R * 0.82)} ${n(-R * 0.45)}L${n(-R * 0.72)} ${n(-R * 1.3)}Q${n(-R * 0.1)} ${n(-R * 1.5)} ${n(R * 0.62)} ${n(-R * 1.22)}L${n(R * 0.78)} ${n(-R * 0.52)}Q${n(0)} ${n(-R * 0.82)} ${n(-R * 0.82)} ${n(-R * 0.45)}Z" fill="${C.gold}" ${ink(2.2)}/>` +
      `<path d="M${n(-R * 0.56)} ${n(-R * 1.36)}Q${n(-R * 0.4)} ${n(-R * 2.35)} ${n(-R * 0.02)} ${n(-R * 2.6)}Q${n(R * 0.36)} ${n(-R * 2.3)} ${n(R * 0.44)} ${n(-R * 1.3)}Z" fill="${C.gold}" ${ink(2.2)}/>` +
      `<path d="M${n(-R * 0.38)} ${n(-R * 1.55)}Q${n(0)} ${n(-R * 1.66)} ${n(R * 0.3)} ${n(-R * 1.5)}M${n(-R * 0.3)} ${n(-R * 1.9)}Q${n(0)} ${n(-R * 2)} ${n(R * 0.24)} ${n(-R * 1.88)}" fill="none" ${ink(1.3)}/>` +
      `<circle cx="${n(-R * 0.02)}" cy="${n(-R * 2.68)}" r="${n(R * 0.16)}" fill="${C.verm}" ${ink(1.4)}/>` +
      `<circle cx="${n(-R * 0.05)}" cy="${n(-R * 0.98)}" r="${n(R * 0.16)}" fill="${C.verm}" ${ink(1.4)}/>` +
      beads(
        [
          [-R * 0.72, -R * 0.62],
          [R * 0.68, -R * 0.66],
        ],
        R * 0.22,
        R * 0.06,
        C.cream,
      ) +
      // kundala earring
      `<circle cx="${n(-R * 0.62)}" cy="${n(R * 0.38)}" r="${n(R * 0.2)}" fill="none" stroke="${C.gold}" stroke-width="${n(R * 0.1)}"/>`;
  } else if (st.crown === 'band') {
    h += `<path d="M${n(-R * 0.86)} ${n(-R * 0.4)}Q${n(0)} ${n(-R * 0.95)} ${n(R * 0.82)} ${n(-R * 0.55)}L${n(R * 0.72)} ${n(-R * 0.78)}Q${n(0)} ${n(-R * 1.2)} ${n(-R * 0.86)} ${n(-R * 0.62)}Z" fill="${C.gold}" ${ink(1.8)}/><circle cx="${n(R * 0.02)}" cy="${n(-R * 0.92)}" r="${n(R * 0.13)}" fill="${C.verm}" ${ink(1.2)}/>`;
  }
  return h;
};

export type FigOpts = { x: number; y: number; s?: number; pose?: PoseName | Pose; facing?: 1 | -1; rot?: number; mace?: boolean; glow?: string; extra?: string; bob?: number };

/** Hanuman and the vanaras (and the bear-elder Jambavan) */
export const vanara = (d: Defs, kind: VanaraKind, o: FigOpts) => {
  const st = STYLES[kind];
  const b = st.bones;
  const pose: Pose = typeof o.pose === 'string' ? POSES[o.pose] : (o.pose ?? POSES.stand);
  const j = solve(b, pose);
  let out = '';
  // back arm, back leg (darker, recedes)
  out += limb([j.bs, j.be, j.bh], b.arm * 0.92, st.limb);
  out += limb([j.bhip, j.bk, j.bf], b.leg * 0.95, st.limb);
  out += foot(j.bk, j.bf, b.leg * 0.95, st.limb);
  // tail
  if (j.tail.length > 2) {
    const td = smooth(j.tail, false, 1);
    const tw = b.arm * 0.55;
    out += `<path d="${td}" fill="none" stroke="${C.ink}" stroke-width="${n(tw + 5)}" stroke-linecap="round"/><path d="${td}" fill="none" stroke="${st.body}" stroke-width="${n(tw)}" stroke-linecap="round"/>`;
    const tip = j.tail[j.tail.length - 1]!;
    out += `<circle cx="${n(tip[0])}" cy="${n(tip[1])}" r="${n(tw * 0.75)}" fill="${st.body}" ${ink(2)}/>`;
  }
  // torso in its own frame (hip at origin, neck straight up)
  const L = Math.hypot(j.neck[0] - j.hip[0], j.neck[1] - j.hip[1]);
  const tw = b.torsoW;
  const torsoPts: Pt[] =
    kind === 'child'
      ? [
          [-tw * 0.42, 2],
          [-tw * 0.5, -L * 0.45],
          [-tw * 0.34, -L * 0.92],
          [0, -L - 3],
          [tw * 0.36, -L * 0.9],
          [tw * 0.62, -L * 0.32],
          [tw * 0.44, 3],
        ]
      : [
          [-tw * 0.4, 3],
          [-tw * 0.42, -L * 0.5],
          [-tw * 0.5, -L * 0.88],
          [0, -L - 2],
          [tw * 0.55, -L * 0.86],
          [tw * 0.46, -L * 0.44],
          [tw * 0.36, 3],
        ];
  let torso = `<path d="${smooth(torsoPts, true)}" fill="${st.body}" ${ink(2.6)}/>`;
  if (st.bear) torso += `<path d="M${n(-tw * 0.1)} ${n(-L * 0.86)}Q${n(tw * 0.5)} ${n(-L * 0.6)} ${n(tw * 0.1)} ${n(-L * 0.36)}Q${n(tw * 0.28)} ${n(-L * 0.62)} ${n(-tw * 0.1)} ${n(-L * 0.86)}Z" fill="${C.cream}" ${ink(1.4)}/>`;
  if (st.shawl) {
    torso += `<path d="M${n(-tw * 0.45)} ${n(-L * 0.9)}Q${n(tw * 0.2)} ${n(-L * 1.05)} ${n(tw * 0.5)} ${n(-L * 0.8)}L${n(tw * 0.46)} ${n(-L * 0.1)}Q${n(0)} ${n(L * 0.05)} ${n(-tw * 0.42)} ${n(-L * 0.18)}Z" fill="${st.shawl}" ${ink(2)}/><path d="M${n(-tw * 0.38)} ${n(-L * 0.25)}Q${n(0)} ${n(-L * 0.05)} ${n(tw * 0.42)} ${n(-L * 0.18)}" fill="none" stroke="${C.verm}" stroke-width="2.4"/>`;
  } else if (kind !== 'child') {
    // sacred thread + necklace
    torso += `<path d="M${n(tw * 0.32)} ${n(-L * 0.86)}Q${n(-tw * 0.05)} ${n(-L * 0.4)} ${n(-tw * 0.32)} ${n(-L * 0.08)}" fill="none" stroke="${C.cream}" stroke-width="1.6"/>`;
    torso += beads(
      [
        [-tw * 0.3, -L * 0.94],
        [tw * 0.05, -L * 0.76],
        [tw * 0.42, -L * 0.86],
      ],
      3.2,
      1.3,
      C.gold,
    );
  } else {
    torso += `<path d="M${n(-tw * 0.15)} ${n(-L * 0.55)}q${n(tw * 0.3)} ${n(L * 0.25)} ${n(tw * 0.45)} ${n(-L * 0.05)}" fill="none" stroke="${C.ink}" stroke-width="1" opacity="0.5"/>`;
  }
  // dhoti / langot with patterned cloth and gold waistband
  const clothTop = -L * 0.24;
  torso +=
    `<path d="M${n(-tw * 0.5)} ${n(clothTop)}Q${n(0)} ${n(clothTop - 3)} ${n(tw * 0.58)} ${n(clothTop)}L${n(tw * 0.6)} ${n(L * 0.28)}Q${n(tw * 0.1)} ${n(L * 0.16)} ${n(-tw * 0.52)} ${n(L * 0.3)}Z" fill="${d.flowers(st.cloth, st.cloth2, C.cream, 9)}" ${ink(2.2)}/>` +
    `<path d="M${n(-tw * 0.5)} ${n(clothTop)}Q${n(0)} ${n(clothTop - 3)} ${n(tw * 0.58)} ${n(clothTop)}" fill="none" stroke="${C.ink}" stroke-width="${n(b.arm * 0.6 + 2)}"/>` +
    `<path d="M${n(-tw * 0.5)} ${n(clothTop)}Q${n(0)} ${n(clothTop - 3)} ${n(tw * 0.58)} ${n(clothTop)}" fill="none" stroke="${C.gold}" stroke-width="${n(b.arm * 0.6)}"/>` +
    `<path d="M${n(-tw * 0.44)} ${n(clothTop + 2)}q${n(-tw * 0.3)} ${n(L * 0.3)} ${n(-tw * 0.1)} ${n(L * 0.55)}" fill="none" stroke="${C.ink}" stroke-width="${n(b.arm * 0.5 + 2)}" stroke-linecap="round"/>` +
    `<path d="M${n(-tw * 0.44)} ${n(clothTop + 2)}q${n(-tw * 0.3)} ${n(L * 0.3)} ${n(-tw * 0.1)} ${n(L * 0.55)}" fill="none" stroke="${st.cloth2}" stroke-width="${n(b.arm * 0.5)}" stroke-linecap="round"/>`;
  const tdeg = (Math.atan2(j.neck[1] - j.hip[1], j.neck[0] - j.hip[0]) * 180) / Math.PI + 90;
  out += `<g transform="rotate(${n(tdeg)})">${torso}</g>`;
  // front leg
  out += limb([j.fhip, j.fk, j.ff], b.leg, st.body);
  out += foot(j.fk, j.ff, b.leg, st.body);
  // anklets
  out += `<circle cx="${n(j.ff[0])}" cy="${n(j.ff[1])}" r="${n(b.leg * 0.55)}" fill="none" stroke="${C.gold}" stroke-width="2" opacity="0.9"/>`;
  // head
  out += `<g transform="translate(${n(j.head[0])} ${n(j.head[1])}) rotate(${n(j.headDeg * 0.6)})">${vanaraHead(st, b.headR)}</g>`;
  // front arm + armlet + mace
  out += limb([j.fs, j.fe, j.fh], b.arm, st.body);
  out += `<circle cx="${n(j.fh[0])}" cy="${n(j.fh[1])}" r="${n(b.arm * 0.66)}" fill="${st.body}" ${ink(2)}/>`;
  if (kind !== 'child') {
    const ax = (j.fs[0] + j.fe[0]) / 2;
    const ay = (j.fs[1] + j.fe[1]) / 2;
    out += `<circle cx="${n(ax)}" cy="${n(ay)}" r="${n(b.arm * 0.48)}" fill="none" stroke="${C.gold}" stroke-width="2.4"/>`;
  }
  if (o.mace) out += mace(j.fh, pose === POSES.fly ? -10 : pose === POSES.lift ? 200 : 20, b.headR * 1.1);
  const s = o.s ?? 1;
  const f = o.facing ?? 1;
  const minY = pose.root === 'hip' ? 0 : Math.max(j.ff[1], j.bf[1]) + b.leg * 0.4;
  const glowS = o.glow ? glow(d, o.x, o.y - (pose.root === 'hip' ? 0 : b.torso * s), (b.torso + b.headR * 3) * s * 1.6, o.glow, 0.55) : '';
  const body = `<g transform="translate(${n(o.x)} ${n(o.y)}) rotate(${n(o.rot ?? 0)}) scale(${n(s * f)} ${n(s)}) translate(0 ${n(-minY)})">${out}${o.extra ?? ''}</g>`;
  return glowS + (o.bob ? `<g ${anim('hl-bob', o.bob)}>${body}</g>` : body);
};

/** the gada — Hanuman's mace. (at) = grip, angle in deg (0 = head pointing up) */
export const mace = (at: Pt, angle: number, size: number) =>
  `<g transform="translate(${n(at[0])} ${n(at[1])}) rotate(${n(angle)})">` +
  `<path d="M0 ${n(size * 0.6)}V${n(-size * 2)}" ${ink(size * 0.34 + 4)}/><path d="M0 ${n(size * 0.6)}V${n(-size * 2)}" stroke="${C.gold}" stroke-width="${n(size * 0.34)}" stroke-linecap="round"/>` +
  `<ellipse cy="${n(-size * 2.75)}" rx="${n(size * 0.8)}" ry="${n(size * 0.95)}" fill="${C.gold}" ${ink(2.4)}/>` +
  `<path d="M${n(-size * 0.8)} ${n(-size * 2.75)}Q0 ${n(-size * 2.45)} ${n(size * 0.8)} ${n(-size * 2.75)}M${n(-size * 0.5)} ${n(-size * 3.4)}Q0 ${n(-size * 3.2)} ${n(size * 0.5)} ${n(-size * 3.4)}M0 ${n(-size * 3.7)}V${n(-size * 1.8)}" fill="none" ${ink(1.4)}/>` +
  `<circle cy="${n(-size * 3.85)}" r="${n(size * 0.18)}" fill="${C.verm}" ${ink(1.2)}/>` +
  `<circle cy="${n(-size * 2.75)}" r="${n(size * 0.16)}" fill="${C.verm}"/></g>`;

// ---------------------------------------------------------------------------
// Noble figures: silhouettes with halos (Rama, Lakshmana, Sita), sages, gods

export type NobleKind = 'rama' | 'lakshmana' | 'sage' | 'god' | 'indra' | 'vayu' | 'bharata' | 'guard';
type NobleStyle = { fill: string; rim: string; cloth: string; hair: 'jata' | 'crown' | 'bun' | 'helmet'; halo?: string; beard?: boolean; bow?: boolean; face?: string; scarf?: string };

const NOBLES: Record<NobleKind, NobleStyle> = {
  rama: { fill: '#22406F', rim: C.gold, cloth: '#5A4A2A', hair: 'jata', halo: '#FFD77A', bow: true },
  lakshmana: { fill: '#3A2E2A', rim: C.gold, cloth: '#5A4A2A', hair: 'jata', halo: '#FFE3A0', bow: true },
  bharata: { fill: '#2A2A3E', rim: C.gold, cloth: '#5A4A2A', hair: 'jata', bow: true },
  sage: { fill: '#E9B07A', rim: C.ink, cloth: '#E89A3A', hair: 'jata', beard: true, face: '#E9B07A', halo: '#FFF0C0' },
  god: { fill: '#5D6FA8', rim: C.gold, cloth: C.verm, hair: 'crown', halo: '#FFE6A0', face: '#5D6FA8' },
  indra: { fill: '#E7B44E', rim: C.ink, cloth: C.verm, hair: 'crown', halo: '#FFF2C0', face: '#E7B44E' },
  vayu: { fill: '#8EA9C9', rim: C.ink, cloth: C.indigo, hair: 'crown', face: '#9FB8D6', scarf: C.cream },
  guard: { fill: '#3B2A3A', rim: C.ink, cloth: C.verm, hair: 'helmet' },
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

export const noble = (d: Defs, kind: NobleKind, o: FigOpts) => {
  const st = NOBLES[kind];
  const b = BONES.human;
  const pose: Pose = typeof o.pose === 'string' ? POSES[o.pose] : (o.pose ?? POSES.archer);
  const j = solve(b, pose);
  const silhouette = !st.face;
  const fill = st.fill;
  const R = b.headR;
  let out = '';
  // halo (behind)
  if (st.halo) out += halo(d, j.head[0], j.head[1] - 2, R * 2.3, st.halo);
  // quiver on the back
  if (st.bow) {
    const q0 = j.bs;
    out += `<g transform="translate(${n(q0[0])} ${n(q0[1])}) rotate(${n(pose.torso - 28)})"><rect x="-4" y="-6" width="8" height="30" rx="2" fill="#5A3A22" ${ink(2)}/><path d="M-2 -6l-2 -8M1 -6l0 -9M3 -6l3 -8" ${ink(1.6, C.gold)}/></g>`;
  }
  out += limb([j.bs, j.be, j.bh], b.arm * 0.92, fill, 2.2);
  out += limb([j.bhip, j.bk, j.bf], b.leg * 0.92, fill, 2.2);
  out += foot(j.bk, j.bf, b.leg * 0.9, fill);
  // torso
  const L = Math.hypot(j.neck[0] - j.hip[0], j.neck[1] - j.hip[1]);
  const tw = b.torsoW;
  const tdeg = (Math.atan2(j.neck[1] - j.hip[1], j.neck[0] - j.hip[0]) * 180) / Math.PI + 90;
  let torso = `<path d="${smooth(
    [
      [-tw * 0.34, 2],
      [-tw * 0.4, -L * 0.5],
      [-tw * 0.58, -L * 0.9],
      [0, -L - 2],
      [tw * 0.58, -L * 0.88],
      [tw * 0.36, -L * 0.45],
      [tw * 0.32, 2],
    ],
    true,
  )}" fill="${fill}" ${ink(2.4)}/>`;
  // garment: bark cloth for the exiles; robe for sages; silk for gods
  const hem = (kind === 'rama' || kind === 'lakshmana' || kind === 'bharata') && pose !== POSES.lie;
  const clothFill = hem ? d.hatch(st.cloth, '#3E3220', 4, 1.2, 90) : d.flowers(st.cloth, C.gold, C.cream, 10);
  const skirtLen = kind === 'sage' || kind === 'god' || kind === 'indra' || kind === 'vayu' ? L * 0.95 : L * 0.7;
  torso += `<path d="M${n(-tw * 0.42)} ${n(-L * 0.22)}L${n(tw * 0.42)} ${n(-L * 0.22)}L${n(tw * 0.55)} ${n(skirtLen * 0.8)}${hem ? `l${n(-tw * 0.18)} ${n(-4)}l${n(-tw * 0.18)} 5l${n(-tw * 0.2)} -4l${n(-tw * 0.2)} 5l${n(-tw * 0.2)} -5` : `Q0 ${n(skirtLen * 0.9)} ${n(-tw * 0.55)} ${n(skirtLen * 0.8)}`}L${n(-tw * 0.55)} ${n(skirtLen * 0.8)}Z" fill="${clothFill}" ${ink(2.2)}/>`;
  torso += `<path d="M${n(-tw * 0.44)} ${n(-L * 0.22)}H${n(tw * 0.44)}" stroke="${st.rim === C.ink ? C.gold : st.rim}" stroke-width="3"/>`;
  if (silhouette) torso += `<path d="M${n(tw * 0.5)} ${n(-L * 0.86)}Q${n(tw * 0.42)} ${n(-L * 0.5)} ${n(tw * 0.3)} ${n(-L * 0.3)}" fill="none" stroke="${st.rim}" stroke-width="1.4" opacity="0.8"/>`;
  if (kind === 'sage') torso += beads([[-tw * 0.3, -L * 0.92], [tw * 0.05, -L * 0.55], [tw * 0.4, -L * 0.86]], 3, 1.4, '#7A3A1A');
  if (kind === 'god' || kind === 'indra' || kind === 'vayu') torso += beads([[-tw * 0.4, -L * 0.92], [tw * 0.05, -L * 0.7], [tw * 0.48, -L * 0.88]], 3, 1.5, C.gold);
  out += `<g transform="rotate(${n(tdeg)})">${torso}</g>`;
  out += limb([j.fhip, j.fk, j.ff], b.leg, fill, 2.2);
  out += foot(j.fk, j.ff, b.leg, fill);
  // head
  let head = '';
  if (st.hair === 'jata') head += `<path d="M${n(-R * 0.7)} ${n(-R * 0.6)}Q${n(-R * 0.6)} ${n(-R * 2.1)} ${n(R * 0.05)} ${n(-R * 2.2)}Q${n(R * 0.6)} ${n(-R * 2.1)} ${n(R * 0.5)} ${n(-R * 0.8)}Z" fill="${silhouette ? fill : '#3A2A22'}" ${ink(2)}/><path d="M${n(-R * 0.45)} ${n(-R * 1.5)}h${n(R * 0.9)}" stroke="${C.gold}" stroke-width="1.6"/>`;
  if (st.hair === 'crown')
    head += `<path d="M${n(-R * 0.85)} ${n(-R * 0.5)}L${n(-R * 0.75)} ${n(-R * 1.6)}Q${n(0)} ${n(-R * 3.2)} ${n(R * 0.75)} ${n(-R * 1.6)}L${n(R * 0.85)} ${n(-R * 0.5)}Z" fill="${C.gold}" ${ink(2)}/><circle cy="${n(-R * 1.25)}" r="${n(R * 0.24)}" fill="${C.verm}" ${ink(1.2)}/><circle cy="${n(-R * 2.75)}" r="${n(R * 0.18)}" fill="${C.verm}"/>`;
  if (st.hair === 'helmet') head += `<path d="M${n(-R)} ${n(-R * 0.2)}Q${n(-R)} ${n(-R * 1.6)} 0 ${n(-R * 1.9)}Q${n(R)} ${n(-R * 1.6)} ${n(R)} ${n(-R * 0.2)}Z" fill="${C.gold}" ${ink(2)}/>`;
  head += `<circle r="${n(R)}" fill="${st.face ?? fill}" ${ink(2.2)}/>`;
  if (st.face) {
    head +=
      `<path d="M${n(R * 0.95)} ${n(-R * 0.15)}l${n(R * 0.3)} ${n(R * 0.36)}l${n(-R * 0.3)} ${n(R * 0.1)}" fill="${st.face}" ${ink(1.5)}/>` +
      `<path d="M${n(R * 0.25)} ${n(-R * 0.15)}q${n(R * 0.2)} ${n(-R * 0.15)} ${n(R * 0.42)} 0q${n(-R * 0.2)} ${n(R * 0.12)} ${n(-R * 0.42)} 0z" fill="${C.cream}" ${ink(1.1)}/><circle cx="${n(R * 0.5)}" cy="${n(-R * 0.16)}" r="${n(R * 0.09)}" fill="${C.ink}"/>` +
      `<path d="M${n(R * 0.2)} ${n(-R * 0.42)}q${n(R * 0.3)} ${n(-R * 0.18)} ${n(R * 0.6)} 0" fill="none" ${ink(1.3)}/>` +
      `<circle cx="${n(R * 0.7)}" cy="${n(-R * 0.62)}" r="${n(R * 0.1)}" fill="${C.verm}"/>`;
  }
  if (st.beard) head += `<path d="M${n(-R * 0.3)} ${n(R * 0.3)}Q${n(R * 0.2)} ${n(R * 2.4)} ${n(R * 0.5)} ${n(R * 2.3)}Q${n(R * 1.1)} ${n(R * 1.3)} ${n(R * 0.95)} ${n(R * 0.5)}Q${n(R * 0.3)} ${n(R * 0.75)} ${n(-R * 0.3)} ${n(R * 0.3)}Z" fill="${C.cream}" ${ink(1.6)}/>`;
  if (silhouette) head += `<path d="M${n(R * 0.6)} ${n(-R * 0.75)}A${n(R)} ${n(R)} 0 0 1 ${n(R * 0.95)} ${n(R * 0.25)}" fill="none" stroke="${st.rim}" stroke-width="1.4"/>`;
  out += `<g transform="translate(${n(j.head[0])} ${n(j.head[1])}) rotate(${n(j.headDeg * 0.5)})">${head}</g>`;
  // flowing scarf for the Wind God
  if (st.scarf) {
    const s0 = j.bs;
    out += `<path d="M${n(s0[0])} ${n(s0[1])}C${n(s0[0] - 30)} ${n(s0[1] - 30)} ${n(s0[0] - 60)} ${n(s0[1] + 10)} ${n(s0[0] - 90)} ${n(s0[1] - 18)}C${n(s0[0] - 70)} ${n(s0[1] + 20)} ${n(s0[0] - 40)} ${n(s0[1] + 4)} ${n(s0[0] - 8)} ${n(s0[1] + 16)}Z" fill="${st.scarf}" ${ink(2)} ${anim('hl-sway', 4)}/>`;
  }
  out += limb([j.fs, j.fe, j.fh], b.arm, fill, 2.2);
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
