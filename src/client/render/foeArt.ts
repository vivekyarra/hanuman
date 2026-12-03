// Realistic painted foes for gada combat: human-proportioned warriors (≈7.5 heads tall)
// with modelled skin (cylindrical gradients, rim light, sculpted muscle), metal armour with
// specular bands, folded cloth, and menacing 3/4-view faces; plus a naturalistic crocodile.
// Pure canvas-2D; every texture is painted once at SS× the world texel density.
import { mix, rgba, rng, shade, type Ctx } from './paint';

export type Pose = 'a' | 'b' | 'w' | 's' | 'd';
export const POSES: Pose[] = ['a', 'b', 'w', 's', 'd'];
/** supersampling: foe textures are painted at SS× the world texel density and drawn at 1/SS */
export const SS = 2;
/**
 * Visual scale: k is world units per figure unit (a figure is ~1.85 units tall incl. headgear).
 * Hanuman stands ≈2 wu, so ordinary foes (k 1.3) are ≈1.2× him, the named champions (k 1.95)
 * ≈1.8× and Lankini (k 2.55) ≈2.35×. Hitboxes live in the sim and are unaffected.
 */
export const FIG_H = 1.85;
/** per-look supersampling: big figures are painted at lower density to cap texture memory */
export const ssOf = (L: { k: number }) => Math.min(SS, 2.8 / L.k);

type P = [number, number];
type Crown = 'horns' | 'crown' | 'tiara' | 'helm' | 'warhelm' | 'jata' | 'flames';
type Weapon = 'mace' | 'club' | 'sword' | 'trident' | 'staff' | 'spear' | 'bow';
type Chest = 'plate' | 'scale' | 'harness' | 'robe' | 'bare';

export type LookDef = {
  /** world units per figure unit (figure is ~1.8 units tall) */
  k: number;
  skin: string;
  hair: string;
  eye: string;
  cloth: string;
  trim: string;
  /** main metal colour (also tints the armour debris) */
  armour: string;
  chest: Chest;
  crown: Crown;
  weapon: Weapon;
  shield?: string;
  cape?: string;
  female?: boolean;
  /** beard colour (none when absent) */
  beard?: string;
  moustache?: boolean;
  fangs?: boolean;
  tiger?: boolean;
  /** ankle-length skirt / robe instead of a knee dhoti */
  long?: boolean;
  bulk: number;
  /** spot colour of glows / telegraph for this foe */
  aura: number;
  /** HUD name colour */
  title?: string;
};

export const LOOKS: Record<string, LookDef> = {
  rakshasa: { k: 1.3, skin: '#6E5646', hair: '#17110D', eye: '#F2C230', cloth: '#5A2320', trim: '#B8892E', armour: '#8A6A3A', chest: 'harness', crown: 'horns', weapon: 'club', fangs: true, moustache: true, bulk: 1.2, aura: 0xff7a3a },
  guard: { k: 1.3, skin: '#8A5E40', hair: '#1A1410', eye: '#D8A030', cloth: '#6E1E22', trim: '#C89A3A', armour: '#7D828C', chest: 'scale', crown: 'helm', weapon: 'spear', moustache: true, bulk: 1.08, aura: 0xff7a3a },
  jambumali: { k: 1.95, skin: '#7A4A34', hair: '#120D0A', beard: '#140E0B', eye: '#F0B020', cloth: '#3A2418', trim: '#C8962E', armour: '#5E636E', chest: 'plate', crown: 'warhelm', weapon: 'club', shield: '#6A1A1E', fangs: true, bulk: 1.28, aura: 0xff5a2a, title: '#FFB080' },
  lankini: { k: 2.55, skin: '#5E3E2E', hair: '#0E0A08', eye: '#FF6A22', cloth: '#8E1C22', trim: '#D9A93B', armour: '#C9952E', chest: 'plate', crown: 'tiara', weapon: 'mace', female: true, long: true, fangs: true, bulk: 1.08, aura: 0xff6a2a, title: '#FFD27A' },
  akshaya: { k: 1.95, skin: '#A06A48', hair: '#14100C', eye: '#E8B040', cloth: '#C8641E', trim: '#F1DFA8', armour: '#C9952E', chest: 'plate', crown: 'crown', weapon: 'sword', shield: '#8E2418', moustache: true, bulk: 1.06, aura: 0xffd060, title: '#FFE2A0' },
  kalanemi: { k: 1.95, skin: '#4C4A56', hair: '#1A0E0A', beard: '#1A0E0A', eye: '#FF4A1A', cloth: '#C8842A', trim: '#2A1A10', armour: '#6A1A1E', chest: 'bare', crown: 'flames', weapon: 'trident', tiger: true, fangs: true, bulk: 1.25, aura: 0xb050ff, title: '#E0B0FF' },
  kalanemiSage: { k: 1.95, skin: '#B07A52', hair: '#5E5044', beard: '#DAD4C6', eye: '#B08A3A', cloth: '#D9781E', trim: '#F1DFA8', armour: '#6A3A22', chest: 'robe', crown: 'jata', weapon: 'staff', long: true, bulk: 1.04, aura: 0xffc060 },
  indrajit: { k: 1.6, skin: '#8E5C40', hair: '#120E0A', eye: '#F0C040', cloth: '#1E2A4A', trim: '#D9A93B', armour: '#2E3A58', chest: 'plate', crown: 'crown', weapon: 'bow', cape: '#5A1420', moustache: true, bulk: 1.06, aura: 0xffd060 },
};

/** canvas size (wu) for a look */
export const dims = (L: LookDef) => ({ w: 3 * L.k, h: 2.5 * L.k, feet: 0.12 * L.k });

// ---------------------------------------------------------------- helpers

const get = (a: P[], i: number): P => a[Math.max(0, Math.min(a.length - 1, i))] ?? [0, 0];
const lerpP = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** closed smooth path through points (quadratic through midpoints) */
const smooth = (g: Ctx, pts: P[]) => {
  const n = pts.length;
  g.beginPath();
  const m0 = lerpP(get(pts, n - 1), get(pts, 0), 0.5);
  g.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) {
    const p = get(pts, i);
    const m = lerpP(p, i + 1 < n ? get(pts, i + 1) : get(pts, 0), 0.5);
    g.quadraticCurveTo(p[0], p[1], m[0], m[1]);
  }
  g.closePath();
};

/** open smooth polyline */
const smoothOpen = (g: Ctx, pts: P[]) => {
  const n = pts.length;
  g.beginPath();
  const p0 = get(pts, 0);
  g.moveTo(p0[0], p0[1]);
  for (let i = 1; i < n - 1; i++) {
    const p = get(pts, i);
    const m = lerpP(p, get(pts, i + 1), 0.5);
    g.quadraticCurveTo(p[0], p[1], m[0], m[1]);
  }
  const pl = get(pts, n - 1);
  g.lineTo(pl[0], pl[1]);
};

const stroke = (g: Ctx, w: number, c: string) => {
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.lineWidth = Math.max(0.6, w);
  g.strokeStyle = c;
  g.stroke();
};

const line = (g: Ctx, pts: P[], w: number, c: string) => {
  smoothOpen(g, pts);
  stroke(g, w, c);
};

/** soft radial light / shadow spot */
const spot = (g: Ctx, x: number, y: number, r: number, c: string, a: number) => {
  const gr = g.createRadialGradient(x, y, 0, x, y, Math.max(0.5, r));
  gr.addColorStop(0, rgba(c, a));
  gr.addColorStop(1, rgba(c, 0));
  g.fillStyle = gr;
  g.beginPath();
  g.arc(x, y, Math.max(0.5, r), 0, Math.PI * 2);
  g.fill();
};

/** across-the-form gradient: rim light → highlight → midtone → core shadow → reflected */
const formGrad = (g: Ctx, a: P, b: P, base: string, k = 1) => {
  const gr = g.createLinearGradient(a[0], a[1], b[0], b[1]);
  gr.addColorStop(0, shade(base, 0.12 * k));
  gr.addColorStop(0.12, shade(base, 0.3 * k));
  gr.addColorStop(0.38, shade(base, 0.08 * k));
  gr.addColorStop(0.72, shade(base, -0.32 * k));
  gr.addColorStop(0.9, shade(base, -0.5 * k));
  gr.addColorStop(1, shade(base, -0.38 * k));
  return gr;
};

/** polished metal: dark edges, bright specular band */
const metalGrad = (g: Ctx, a: P, b: P, base: string) => {
  const gr = g.createLinearGradient(a[0], a[1], b[0], b[1]);
  gr.addColorStop(0, shade(base, -0.55));
  gr.addColorStop(0.2, shade(base, 0.05));
  gr.addColorStop(0.32, shade(base, 0.65));
  gr.addColorStop(0.42, shade(base, 0.15));
  gr.addColorStop(0.7, shade(base, -0.25));
  gr.addColorStop(0.86, shade(base, -0.55));
  gr.addColorStop(1, shade(base, -0.2));
  return gr;
};

const OUT = 'rgba(14,8,6,0.72)';

/** A tapered, shaded muscular form along a bone path. */
const musc = (g: Ctx, pts: P[], ws: number[], base: string, s: number, lit = 1) => {
  const n = pts.length;
  const A: P[] = [];
  const B: P[] = [];
  for (let i = 0; i < n; i++) {
    const p = get(pts, i);
    const a = get(pts, i - 1);
    const b = get(pts, i + 1);
    let dx = b[0] - a[0];
    let dy = b[1] - a[1];
    const d = Math.hypot(dx, dy) || 1;
    dx /= d;
    dy /= d;
    const w = ((ws[i] ?? ws[0] ?? 0.05) * s) / 2;
    A.push([p[0] - dy * w, p[1] + dx * w]);
    B.push([p[0] + dy * w, p[1] - dx * w]);
  }
  // rounded caps
  const p0 = get(pts, 0);
  const p1 = get(pts, 1);
  const pn = get(pts, n - 1);
  const pm = get(pts, n - 2);
  const cap = (p: P, q: P, w: number): P => {
    const d = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
    return [p[0] + ((p[0] - q[0]) / d) * w * 0.5, p[1] + ((p[1] - q[1]) / d) * w * 0.5];
  };
  const outline: P[] = [cap(p0, p1, (ws[0] ?? 0.05) * s), ...A, cap(pn, pm, (ws[n - 1] ?? 0.05) * s), ...B.reverse()];
  // lit side = the side whose normal faces up-left
  const mi = Math.floor(n / 2);
  const mid = get(pts, mi);
  const ma = get(A, mi);
  const mb = get(B, n - 1 - mi);
  const aLit = ma[0] + ma[1] < mb[0] + mb[1];
  const wmax = (Math.max(...ws) * s) / 2;
  const nx = (aLit ? ma[0] - mid[0] : mb[0] - mid[0]) || 0.001;
  const ny = aLit ? ma[1] - mid[1] : mb[1] - mid[1];
  const nl = Math.hypot(nx, ny) || 1;
  const L: P = [mid[0] + (nx / nl) * wmax * 1.05, mid[1] + (ny / nl) * wmax * 1.05];
  const D: P = [mid[0] - (nx / nl) * wmax * 1.05, mid[1] - (ny / nl) * wmax * 1.05];
  smooth(g, outline);
  g.fillStyle = formGrad(g, L, D, base, lit);
  g.fill();
  stroke(g, s * 0.011, OUT);
  // rim highlight along the lit edge
  const edge = (aLit ? A : B.slice().reverse()).map((p, i): P => lerpP(p, get(pts, i), 0.3));
  line(g, edge, wmax * 0.28, 'rgba(255,226,196,0.22)');
};

// ---------------------------------------------------------------- rig

type Rig = {
  lean: number;
  hipY: number;
  /** [back, front] */
  el: [P, P];
  ha: [P, P];
  kn: [P, P];
  an: [P, P];
  head: P;
  tilt: number;
  ang: number;
  open: number;
};

const rigFor = (pose: Pose, L: LookDef): Rig => {
  const long = L.weapon === 'staff' || L.weapon === 'spear' || L.weapon === 'trident';
  const bow = L.weapon === 'bow';
  let r: Rig = {
    lean: 0,
    hipY: -0.9,
    el: [[-0.26, -1.2], [0.28, -1.19]],
    ha: [[-0.3, -0.98], [0.36, -1.0]],
    kn: [[-0.11, -0.47], [0.12, -0.48]],
    an: [[-0.17, -0.06], [0.17, -0.06]],
    head: [0.02, -1.64],
    tilt: 0,
    ang: long ? -1.45 : -1.12,
    open: 0.25,
  };
  switch (pose) {
    case 'b':
      r = { ...r, hipY: -0.895, el: [[-0.25, -1.19], [0.29, -1.18]], ha: [[-0.29, -0.97], [0.37, -0.99]], head: [0.025, -1.635], kn: [[-0.12, -0.47], [0.13, -0.48]], ang: r.ang + 0.05, open: 0.3 };
      break;
    case 'w':
      r = { ...r, lean: -0.13, el: [[-0.3, -1.28], [0.24, -1.72]], ha: [[-0.42, -1.12], [0.03, -1.9]], kn: [[-0.2, -0.46], [0.2, -0.5]], an: [[-0.3, -0.06], [0.29, -0.06]], ang: -2.55, open: 0.75, head: [0.0, -1.65] };
      break;
    case 's':
      r = { ...r, lean: 0.2, hipY: -0.83, el: [[-0.3, -1.3], [0.42, -1.3]], ha: [[-0.46, -1.36], [0.62, -1.1]], kn: [[-0.22, -0.42], [0.3, -0.48]], an: [[-0.42, -0.05], [0.38, -0.06]], ang: 0.55, open: 1, head: [0.05, -1.62] };
      break;
    case 'd':
      r = { ...r, lean: -0.08, hipY: -0.86, el: [[-0.24, -1.12], [0.26, -1.12]], ha: [[-0.26, -0.88], [0.33, -0.86]], kn: [[-0.08, -0.45], [0.15, -0.46]], an: [[-0.16, -0.06], [0.15, -0.06]], ang: 1.25, head: [0.05, -1.6], tilt: 0.35, open: 0.55 };
      break;
    default:
      break;
  }
  if (bow) {
    if (pose === 'w') r = { ...r, el: [[-0.02, -1.4], [0.42, -1.42]], ha: [[0.12, -1.47], [0.64, -1.43]] };
    else if (pose === 's') r = { ...r, lean: 0.08, el: [[-0.24, -1.42], [0.42, -1.42]], ha: [[-0.42, -1.44], [0.64, -1.43]] };
  }
  return r;
};

// ---------------------------------------------------------------- parts

const sc = (p: P, s: number, b: number): P => [p[0] * s * b, p[1] * s];

const weaponArt = (g: Ctx, s: number, L: LookDef, hand: P, a: number, drawHand: P, drawn: boolean) => {
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  const nx = -dy;
  const ny = dx;
  const at = (d: number, o = 0): P => [hand[0] + dx * d * s * 0.88 + nx * o * s, hand[1] + dy * d * s * 0.88 + ny * o * s];
  const shaft = (d0: number, d1: number, w: number, col: string) => {
    const pts: P[] = [at(d0, w / 2), at(d1, w / 2), at(d1, -w / 2), at(d0, -w / 2)];
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.closePath();
    g.fillStyle = formGrad(g, at(0.3, w / 2), at(0.3, -w / 2), col);
    g.fill();
    stroke(g, s * 0.008, OUT);
  };
  switch (L.weapon) {
    case 'mace': {
      shaft(-0.22, 0.62, 0.055, '#7A5022');
      for (const d of [-0.1, 0.1, 0.5]) {
        g.beginPath();
        g.moveTo(...at(d, 0.034));
        g.lineTo(...at(d, -0.034));
        stroke(g, s * 0.03, '#C9952E');
      }
      const c = at(0.78);
      const R = 0.2 * s;
      const gr = g.createRadialGradient(c[0] - R * 0.35, c[1] - R * 0.4, R * 0.05, c[0], c[1], R);
      gr.addColorStop(0, '#FFF4C8');
      gr.addColorStop(0.25, '#E8B848');
      gr.addColorStop(0.7, '#8A5A12');
      gr.addColorStop(1, '#3A2408');
      g.beginPath();
      g.arc(c[0], c[1], R, 0, Math.PI * 2);
      g.fillStyle = gr;
      g.fill();
      stroke(g, s * 0.01, OUT);
      // flutes
      for (let i = -2; i <= 2; i++) {
        g.beginPath();
        g.ellipse(c[0], c[1], R * Math.abs(Math.cos((i / 5) * Math.PI)) + 0.001, R, a, -Math.PI / 2, Math.PI / 2, i < 0);
        stroke(g, s * 0.008, 'rgba(60,30,5,0.45)');
      }
      const tip = at(1.0);
      g.beginPath();
      g.moveTo(...at(0.95, 0.04));
      g.lineTo(tip[0], tip[1]);
      g.lineTo(...at(0.95, -0.04));
      g.fillStyle = '#D9A93B';
      g.fill();
      break;
    }
    case 'club': {
      // tapered iron-bound wooden club with spikes
      const pts: P[] = [at(-0.2, 0.03), at(0.95, 0.075), at(1.02, 0), at(0.95, -0.075), at(-0.2, -0.03)];
      smooth(g, pts);
      g.fillStyle = formGrad(g, at(0.5, 0.08), at(0.5, -0.08), '#5A3A22');
      g.fill();
      stroke(g, s * 0.01, OUT);
      for (const d of [0.45, 0.7, 0.92]) {
        g.beginPath();
        g.moveTo(...at(d, 0.06 + d * 0.02));
        g.lineTo(...at(d, -0.06 - d * 0.02));
        stroke(g, s * 0.035, '#3E424A');
        stroke(g, s * 0.012, '#9AA0AA');
      }
      for (const d of [0.55, 0.8]) {
        for (const o of [-1, 1]) {
          const b = at(d, o * 0.075);
          const t = at(d + 0.02, o * 0.14);
          g.beginPath();
          g.moveTo(...at(d - 0.03, o * 0.07));
          g.lineTo(t[0], t[1]);
          g.lineTo(...at(d + 0.05, o * 0.07));
          g.fillStyle = '#B8BEC8';
          g.fill();
          stroke(g, s * 0.005, OUT);
          void b;
        }
      }
      break;
    }
    case 'sword': {
      // curved talwar
      const b0 = at(0.06);
      const pts: P[] = [at(0.06, 0.035), at(0.5, 0.06), at(0.88, -0.02), at(0.98, -0.12), at(0.8, -0.05), at(0.45, -0.025), at(0.06, -0.03)];
      smooth(g, pts);
      g.fillStyle = metalGrad(g, at(0.5, 0.07), at(0.5, -0.06), '#B8C0CC');
      g.fill();
      stroke(g, s * 0.008, OUT);
      line(g, [at(0.1, 0.012), at(0.5, 0.025), at(0.84, -0.04)], s * 0.008, 'rgba(255,255,255,0.7)');
      shaft(-0.16, 0.04, 0.05, '#6A1A1E');
      g.beginPath();
      g.moveTo(...at(0.05, 0.11));
      g.lineTo(...at(0.05, -0.11));
      stroke(g, s * 0.035, '#8A5A12');
      stroke(g, s * 0.015, '#E8C060');
      g.beginPath();
      g.arc(...at(-0.17), s * 0.035, 0, Math.PI * 2);
      g.fillStyle = '#D9A93B';
      g.fill();
      void b0;
      break;
    }
    case 'spear':
    case 'trident':
    case 'staff': {
      const len = L.weapon === 'staff' ? 1.15 : 1.2;
      shaft(-0.5, len, L.weapon === 'staff' ? 0.05 : 0.04, L.weapon === 'staff' ? '#7A5A3A' : '#4A3020');
      if (L.weapon === 'staff') {
        for (let i = 0; i < 4; i++) {
          g.beginPath();
          g.arc(...at(-0.3 + i * 0.4, (i % 2 ? 1 : -1) * 0.015), s * 0.02, 0, Math.PI * 2);
          g.fillStyle = 'rgba(40,24,10,0.5)';
          g.fill();
        }
        const t = at(len + 0.02);
        const gr = g.createRadialGradient(t[0] - s * 0.015, t[1] - s * 0.015, 0, t[0], t[1], s * 0.05);
        gr.addColorStop(0, '#FFF0C0');
        gr.addColorStop(0.5, '#C9952E');
        gr.addColorStop(1, '#5A3A0A');
        g.beginPath();
        g.arc(t[0], t[1], s * 0.05, 0, Math.PI * 2);
        g.fillStyle = gr;
        g.fill();
        break;
      }
      const blade = (o: number, len2: number, w: number) => {
        const pts: P[] = [at(len - 0.02, o + w), at(len + len2 * 0.45, o + w * 1.4), at(len + len2, o), at(len + len2 * 0.45, o - w * 1.4), at(len - 0.02, o - w)];
        smooth(g, pts);
        g.fillStyle = metalGrad(g, at(len + len2 * 0.4, o + w * 1.5), at(len + len2 * 0.4, o - w * 1.5), '#B8C0CC');
        g.fill();
        stroke(g, s * 0.007, OUT);
      };
      if (L.weapon === 'trident') {
        for (const o of [-1, 1]) {
          line(g, [at(len, 0), at(len + 0.05, o * 0.12), at(len + 0.22, o * 0.14)], s * 0.035, '#4A4E58');
          line(g, [at(len, 0), at(len + 0.05, o * 0.12), at(len + 0.22, o * 0.14)], s * 0.016, '#C8CED8');
          blade(o * 0.14, 0.16, 0.02);
        }
        blade(0, 0.32, 0.035);
      } else {
        blade(0, 0.3, 0.04);
        // red tassel
        for (let i = -2; i <= 2; i++) line(g, [at(len - 0.04, 0), at(len - 0.14, i * 0.025), at(len - 0.22, i * 0.035)], s * 0.014, i % 2 ? '#8E1C22' : '#C8341E');
      }
      break;
    }
    case 'bow': {
      // recurve bow held vertical at the hand; string to the draw hand
      const up: P = [hand[0] + s * 0.02, hand[1] - s * 0.55];
      const dn: P = [hand[0] + s * 0.02, hand[1] + s * 0.55];
      const tipU: P = [up[0] + s * 0.06, up[1] - s * 0.05];
      const tipD: P = [dn[0] + s * 0.06, dn[1] + s * 0.05];
      g.beginPath();
      g.moveTo(...tipU);
      g.quadraticCurveTo(hand[0] - s * 0.05, up[1], hand[0] + s * 0.08, hand[1] - s * 0.18);
      g.quadraticCurveTo(hand[0] + s * 0.1, hand[1], hand[0] + s * 0.08, hand[1] + s * 0.18);
      g.quadraticCurveTo(hand[0] - s * 0.05, dn[1], tipD[0], tipD[1]);
      stroke(g, s * 0.05, '#1A120C');
      stroke(g, s * 0.03, '#5A3420');
      stroke(g, s * 0.008, 'rgba(255,220,170,0.4)');
      for (const t of [tipU, tipD]) {
        g.beginPath();
        g.arc(t[0], t[1], s * 0.022, 0, Math.PI * 2);
        g.fillStyle = '#E8C060';
        g.fill();
      }
      g.beginPath();
      g.moveTo(tipU[0] - s * 0.005, tipU[1]);
      if (drawn) g.lineTo(drawHand[0], drawHand[1]);
      g.lineTo(tipD[0] - s * 0.005, tipD[1]);
      stroke(g, s * 0.008, 'rgba(240,230,210,0.9)');
      // nocked arrow when drawn
      if (drawn) {
        g.beginPath();
        g.moveTo(drawHand[0], drawHand[1]);
        g.lineTo(hand[0] + s * 0.32, hand[1]);
        stroke(g, s * 0.014, '#6A4A2A');
        g.beginPath();
        g.moveTo(hand[0] + s * 0.4, hand[1]);
        g.lineTo(hand[0] + s * 0.3, hand[1] - s * 0.03);
        g.lineTo(hand[0] + s * 0.3, hand[1] + s * 0.03);
        g.closePath();
        g.fillStyle = '#FFE08A';
        g.fill();
        spot(g, hand[0] + s * 0.36, hand[1], s * 0.14, '#FFE08A', 0.6);
      }
      break;
    }
  }
};

const fist = (g: Ctx, wr: P, el: P, s: number, skin: string, k = 1) => {
  const a = Math.atan2(wr[1] - el[1], wr[0] - el[0]);
  const c: P = [wr[0] + Math.cos(a) * s * 0.04 * k, wr[1] + Math.sin(a) * s * 0.04 * k];
  g.beginPath();
  g.ellipse(c[0], c[1], s * 0.058 * k, s * 0.047 * k, a, 0, Math.PI * 2);
  const gr = g.createRadialGradient(c[0] - s * 0.02, c[1] - s * 0.025, 0, c[0], c[1], s * 0.065 * k);
  gr.addColorStop(0, shade(skin, 0.25));
  gr.addColorStop(0.6, skin);
  gr.addColorStop(1, shade(skin, -0.45));
  g.fillStyle = gr;
  g.fill();
  stroke(g, s * 0.009, OUT);
  // knuckles
  for (let i = -1; i <= 1; i++) {
    const kx = c[0] + Math.cos(a) * s * 0.035 * k + Math.cos(a + Math.PI / 2) * i * s * 0.018;
    const ky = c[1] + Math.sin(a) * s * 0.035 * k + Math.sin(a + Math.PI / 2) * i * s * 0.018;
    g.beginPath();
    g.arc(kx, ky, s * 0.009, 0, Math.PI * 2);
    g.fillStyle = 'rgba(30,14,8,0.35)';
    g.fill();
  }
};

/** shoulder → elbow → wrist arm, with armlet and bracer */
const arm = (g: Ctx, s: number, L: LookDef, sh: P, el: P, wr: P, back: boolean) => {
  const fem = L.female ? 0.82 : 1;
  const k = L.bulk * fem;
  const skin = back ? shade(L.skin, -0.2) : L.skin;
  const pts: P[] = [sh, lerpP(sh, el, 0.45), el, lerpP(el, wr, 0.42), wr];
  musc(g, pts, [0.15 * k, 0.13 * k, 0.085 * k, 0.1 * k, 0.062 * k], skin, s, back ? 0.7 : 1);
  if (!back && !L.female) {
    // biceps / forearm definition
    line(g, [lerpP(sh, el, 0.25), lerpP(sh, el, 0.55), lerpP(sh, el, 0.8)], s * 0.008, 'rgba(25,12,6,0.25)');
  }
  // gold armlet
  const ap = lerpP(sh, el, 0.38);
  const ad = Math.atan2(el[1] - sh[1], el[0] - sh[0]) + Math.PI / 2;
  const aw = 0.06 * k * s;
  g.beginPath();
  g.moveTo(ap[0] + Math.cos(ad) * aw, ap[1] + Math.sin(ad) * aw);
  g.lineTo(ap[0] - Math.cos(ad) * aw, ap[1] - Math.sin(ad) * aw);
  stroke(g, s * 0.03, '#6A4A10');
  stroke(g, s * 0.018, back ? '#A8802A' : '#E8C060');
  // bracer
  if (L.chest !== 'robe' && L.chest !== 'bare') {
    const b0 = lerpP(el, wr, 0.4);
    const b1 = lerpP(el, wr, 0.95);
    const bd = ad - Math.PI / 2 + Math.PI / 2;
    const bw0 = 0.05 * k * s;
    const bw1 = 0.04 * k * s;
    g.beginPath();
    g.moveTo(b0[0] + Math.cos(bd) * bw0, b0[1] + Math.sin(bd) * bw0);
    g.lineTo(b1[0] + Math.cos(bd) * bw1, b1[1] + Math.sin(bd) * bw1);
    g.lineTo(b1[0] - Math.cos(bd) * bw1, b1[1] - Math.sin(bd) * bw1);
    g.lineTo(b0[0] - Math.cos(bd) * bw0, b0[1] - Math.sin(bd) * bw0);
    g.closePath();
    const m = back ? shade(L.armour, -0.25) : L.armour;
    g.fillStyle = metalGrad(g, [b0[0] - Math.cos(bd) * bw0, b0[1] - Math.sin(bd) * bw0], [b0[0] + Math.cos(bd) * bw0, b0[1] + Math.sin(bd) * bw0], m);
    g.fill();
    stroke(g, s * 0.008, OUT);
  }
  fist(g, wr, el, s, skin, fem);
};

const leg = (g: Ctx, s: number, L: LookDef, hip: P, kn: P, an: P, back: boolean) => {
  const k = L.bulk * (L.female ? 0.88 : 1);
  const skin = back ? shade(L.skin, -0.22) : L.skin;
  const pts: P[] = [hip, lerpP(hip, kn, 0.5), kn, lerpP(kn, an, 0.38), an];
  musc(g, pts, [0.2 * k, 0.17 * k, 0.105 * k, 0.125 * k, 0.068 * k], skin, s, back ? 0.7 : 1);
  if (!back) line(g, [lerpP(kn, an, 0.15), lerpP(kn, an, 0.4), lerpP(kn, an, 0.7)], s * 0.008, 'rgba(25,12,6,0.25)');
  // foot (sandalled)
  const f: P[] = [
    [an[0] - 0.045 * s, an[1] - 0.01 * s],
    [an[0] + 0.03 * s, an[1] - 0.015 * s],
    [an[0] + 0.12 * s, an[1] + 0.035 * s],
    [an[0] + 0.125 * s, an[1] + 0.06 * s],
    [an[0] - 0.05 * s, an[1] + 0.06 * s],
  ];
  smooth(g, f);
  g.fillStyle = formGrad(g, [an[0], an[1] - 0.02 * s], [an[0], an[1] + 0.07 * s], skin);
  g.fill();
  stroke(g, s * 0.009, OUT);
  g.beginPath();
  g.moveTo(an[0] - 0.05 * s, an[1] + 0.058 * s);
  g.lineTo(an[0] + 0.125 * s, an[1] + 0.058 * s);
  stroke(g, s * 0.016, '#3A2414');
  line(g, [[an[0] - 0.01 * s, an[1] + 0.005 * s], [an[0] + 0.06 * s, an[1] + 0.03 * s]], s * 0.012, '#5A3A20');
  // anklet
  g.beginPath();
  g.ellipse(an[0], an[1] - 0.02 * s, 0.04 * s * k, 0.014 * s, 0, 0, Math.PI * 2);
  stroke(g, s * 0.014, back ? '#8A6A20' : '#D9A93B');
};

/** lower garment hanging from the hips: knee dhoti, tiger skin, or ankle-length skirt/robe */
const garment = (g: Ctx, s: number, L: LookDef, R: Rig) => {
  const b = L.bulk;
  const hy = R.hipY * s;
  const [knB, knF] = [sc(R.kn[0], s, b), sc(R.kn[1], s, b)];
  const [anB, anF] = [sc(R.an[0], s, b), sc(R.an[1], s, b)];
  const wL: P = [-0.16 * s * b, hy - 0.04 * s];
  const wR: P = [0.16 * s * b, hy - 0.04 * s];
  let pts: P[];
  let hem: P[];
  if (L.long) {
    const hB: P = [Math.min(anB[0], knB[0]) - 0.14 * s, -0.1 * s];
    const hF: P = [Math.max(anF[0], knF[0]) + 0.14 * s, -0.1 * s];
    hem = [hB, [(hB[0] + hF[0]) / 2, -0.06 * s], hF];
    pts = [wL, [-0.2 * s * b, hy + 0.2 * s], [hB[0] + 0.03 * s, hB[1] - 0.25 * s], hB, [(hB[0] + hF[0]) / 2, -0.06 * s], hF, [hF[0] - 0.03 * s, hF[1] - 0.25 * s], [0.2 * s * b, hy + 0.2 * s], wR];
  } else {
    const kbo: P = [knB[0] - 0.1 * s * b, knB[1] + 0.06 * s];
    const kbi: P = [knB[0] + 0.07 * s * b, knB[1] + 0.08 * s];
    const kfi: P = [knF[0] - 0.07 * s * b, knF[1] + 0.08 * s];
    const kfo: P = [knF[0] + 0.1 * s * b, knF[1] + 0.06 * s];
    const crotch: P = [(knB[0] + knF[0]) / 2, hy + 0.26 * s];
    hem = [kbo, kbi];
    pts = [wL, lerpP(wL, kbo, 0.5), kbo, kbi, crotch, kfi, kfo, lerpP(wR, kfo, 0.5), wR];
    hem.push(kfi, kfo);
  }
  const fill = (path: () => void) => {
    path();
    g.fillStyle = formGrad(g, [-0.28 * s, hy], [0.3 * s, hy + 0.1 * s], L.cloth);
    g.fill();
    stroke(g, s * 0.011, OUT);
  };
  fill(() => smooth(g, pts));
  g.save();
  smooth(g, pts);
  g.clip();
  if (L.tiger) {
    const r = rng(9);
    for (let i = 0; i < 14; i++) {
      const x = (-0.3 + r() * 0.6) * s;
      const y = hy + r() * (L.long ? 0.8 : 0.42) * s;
      g.beginPath();
      g.moveTo(x - 0.05 * s, y);
      g.quadraticCurveTo(x, y + 0.03 * s, x + 0.06 * s, y - 0.02 * s);
      stroke(g, s * (0.014 + r() * 0.012), 'rgba(20,10,6,0.85)');
    }
  }
  // folds
  const folds = L.long ? 7 : 5;
  for (let i = 0; i < folds; i++) {
    const t = (i + 0.5) / folds;
    const top: P = [lerpP(wL, wR, t)[0], hy];
    const bot: P = L.long ? [lerpP(get(hem, 0), get(hem, 2), t)[0], -0.1 * s] : lerpP(t < 0.5 ? get(hem, 0) : get(hem, 2), t < 0.5 ? get(hem, 1) : get(hem, 3), (t * 2) % 1);
    const mid = lerpP(top, bot, 0.5);
    line(g, [top, [mid[0] + 0.02 * s, mid[1]], bot], s * 0.018, 'rgba(10,4,2,0.28)');
    line(g, [[top[0] - 0.015 * s, top[1]], [mid[0], mid[1]], [bot[0] - 0.02 * s, bot[1]]], s * 0.008, rgba(shade(L.cloth, 0.6), 0.35));
  }
  g.restore();
  // ornamented hem
  if (L.long) line(g, hem, s * 0.03, L.trim);
  else {
    line(g, [get(hem, 0), get(hem, 1)], s * 0.026, L.trim);
    line(g, [get(hem, 2), get(hem, 3)], s * 0.026, L.trim);
  }
  // front pleat
  const p0: P = [0.04 * s, hy - 0.02 * s];
  const pp: P[] = [p0, [0.1 * s, hy], [0.09 * s, hy + (L.long ? 0.55 : 0.34) * s], [0.02 * s, hy + (L.long ? 0.58 : 0.37) * s]];
  smooth(g, pp);
  g.fillStyle = formGrad(g, [0.0, hy], [0.12 * s, hy], shade(L.cloth, 0.08));
  g.fill();
  stroke(g, s * 0.008, OUT);
  line(g, [get(pp, 2), get(pp, 3)], s * 0.02, L.trim);
};

const torsoPts = (s: number, L: LookDef): P[] => {
  const b = L.bulk;
  const f = L.female;
  const sw = (f ? 0.17 : 0.2) * b;
  const ww = (f ? 0.11 : 0.13) * b;
  const hw = (f ? 0.16 : 0.145) * b;
  return [
    [-0.06 * s, -1.5 * s],
    [-sw * 0.95 * s, -1.47 * s],
    [-(sw + 0.03) * s, -1.4 * s],
    [-(sw - 0.02) * s, -1.3 * s],
    [-ww * s, -1.08 * s],
    [-hw * s, -0.9 * s],
    [hw * s, -0.9 * s],
    [(ww + 0.005) * s, -1.08 * s],
    [(sw - 0.01) * s, -1.3 * s],
    [(sw + 0.035) * s, -1.4 * s],
    [sw * 0.95 * s, -1.47 * s],
    [0.06 * s, -1.5 * s],
  ];
};

const torso = (g: Ctx, s: number, L: LookDef) => {
  const b = L.bulk;
  const pts = torsoPts(s, L);
  // neck
  smooth(g, [[-0.05 * s, -1.6 * s], [0.06 * s, -1.6 * s], [0.075 * s, -1.47 * s], [-0.07 * s, -1.47 * s]]);
  g.fillStyle = formGrad(g, [-0.08 * s, -1.55 * s], [0.08 * s, -1.55 * s], shade(L.skin, -0.08));
  g.fill();
  stroke(g, s * 0.01, OUT);
  line(g, [[0.035 * s, -1.59 * s], [0.0, -1.49 * s]], s * 0.008, 'rgba(25,12,6,0.3)');
  // skin torso
  smooth(g, pts);
  g.fillStyle = formGrad(g, [-0.24 * s * b, -1.2 * s], [0.25 * s * b, -1.15 * s], L.skin);
  g.fill();
  stroke(g, s * 0.011, OUT);
  // musculature (bare / harness / robe)
  g.save();
  smooth(g, pts);
  g.clip();
  spot(g, -0.04 * s, -1.33 * s, 0.14 * s, '#FFE8D0', 0.16);
  if (L.female) {
    line(g, [[-0.12 * s * b, -1.27 * s], [-0.04 * s, -1.24 * s], [0.0, -1.29 * s]], s * 0.016, 'rgba(20,8,4,0.3)');
  } else {
    // pectorals
    line(g, [[-0.17 * s * b, -1.3 * s], [-0.07 * s, -1.24 * s], [-0.005 * s, -1.3 * s]], s * 0.022, 'rgba(20,8,4,0.34)');
    line(g, [[0.005 * s, -1.3 * s], [0.08 * s, -1.24 * s], [0.18 * s * b, -1.3 * s]], s * 0.022, 'rgba(20,8,4,0.42)');
    line(g, [[-0.15 * s * b, -1.33 * s], [-0.07 * s, -1.28 * s]], s * 0.012, 'rgba(255,230,205,0.22)');
    // sternum / linea alba
    line(g, [[0, -1.42 * s], [0, -1.26 * s], [0.004 * s, -0.96 * s]], s * 0.01, 'rgba(20,8,4,0.25)');
    // abs
    for (const y of [-1.2, -1.13, -1.06]) {
      for (const sx of [-1, 1]) line(g, [[sx * 0.015 * s, y * s], [sx * 0.065 * s, (y + 0.008) * s]], s * 0.012, sx < 0 ? 'rgba(20,8,4,0.22)' : 'rgba(20,8,4,0.32)');
    }
    for (const sx of [-1, 1]) line(g, [[sx * 0.115 * s * b, -1.2 * s], [sx * 0.1 * s * b, -1.02 * s], [sx * 0.07 * s, -0.93 * s]], s * 0.012, 'rgba(20,8,4,0.3)');
    g.beginPath();
    g.ellipse(0.004 * s, -0.98 * s, 0.008 * s, 0.012 * s, 0, 0, Math.PI * 2);
    g.fillStyle = 'rgba(20,8,4,0.45)';
    g.fill();
  }
  g.restore();
  const trimEdge = (path: () => void, w = 0.016) => {
    path();
    stroke(g, s * (w + 0.012), OUT);
    path();
    stroke(g, s * w, L.trim);
  };
  switch (L.chest) {
    case 'plate': {
      // muscled cuirass (or a jewelled bodice for Lankini)
      const top = L.female ? -1.36 : -1.45;
      const cp: P[] = L.female
        ? [[-0.15 * s * b, top * s], [0, -1.33 * s], [0.16 * s * b, top * s], [0.13 * s * b, -1.2 * s], [0.12 * s * b, -1.1 * s], [-0.11 * s * b, -1.1 * s], [-0.13 * s * b, -1.2 * s]]
        : [[-0.18 * s * b, top * s], [-0.06 * s, -1.47 * s], [0.07 * s, -1.47 * s], [0.19 * s * b, top * s], [0.17 * s * b, -1.28 * s], [0.13 * s * b, -1.06 * s], [0.14 * s * b, -0.95 * s], [-0.135 * s * b, -0.95 * s], [-0.125 * s * b, -1.06 * s], [-0.16 * s * b, -1.28 * s]];
      smooth(g, cp);
      g.fillStyle = metalGrad(g, [-0.2 * s * b, -1.25 * s], [0.21 * s * b, -1.2 * s], L.armour);
      g.fill();
      g.save();
      smooth(g, cp);
      g.clip();
      if (L.female) {
        for (const sx of [-1, 1]) {
          g.beginPath();
          g.ellipse(sx * 0.065 * s * b, -1.28 * s, 0.065 * s, 0.055 * s, 0, 0, Math.PI * 2);
          stroke(g, s * 0.014, rgba(shade(L.armour, -0.5), 0.6));
          spot(g, sx * 0.065 * s * b - 0.02 * s, -1.3 * s, 0.04 * s, '#FFFFFF', 0.35);
        }
      } else {
        line(g, [[-0.16 * s * b, -1.3 * s], [-0.07 * s, -1.23 * s], [0, -1.29 * s]], s * 0.018, rgba(shade(L.armour, -0.6), 0.55));
        line(g, [[0, -1.29 * s], [0.08 * s, -1.23 * s], [0.17 * s * b, -1.3 * s]], s * 0.018, rgba(shade(L.armour, -0.6), 0.65));
        line(g, [[-0.14 * s * b, -1.33 * s], [-0.07 * s, -1.27 * s]], s * 0.01, 'rgba(255,255,255,0.5)');
        for (const y of [-1.18, -1.11, -1.04]) line(g, [[-0.07 * s, y * s], [0, (y + 0.012) * s], [0.075 * s, y * s]], s * 0.01, rgba(shade(L.armour, -0.55), 0.5));
        line(g, [[0, -1.44 * s], [0, -0.96 * s]], s * 0.008, rgba(shade(L.armour, -0.5), 0.45));
      }
      g.restore();
      trimEdge(() => smooth(g, cp));
      // jewel medallion
      const my = L.female ? -1.24 : -1.38;
      const gr = g.createRadialGradient(-0.008 * s, (my - 0.01) * s, 0, 0, my * s, 0.035 * s);
      gr.addColorStop(0, '#FFB0A0');
      gr.addColorStop(0.4, '#C8141E');
      gr.addColorStop(1, '#4A0408');
      g.beginPath();
      g.arc(0, my * s, 0.033 * s, 0, Math.PI * 2);
      g.fillStyle = gr;
      g.fill();
      stroke(g, s * 0.012, L.trim);
      if (!L.female) {
        // pteruges (hanging leather strips) below the cuirass
        for (let i = -3; i <= 3; i++) {
          const x = i * 0.042 * s * b;
          smooth(g, [[x - 0.018 * s, -0.95 * s], [x + 0.018 * s, -0.95 * s], [x + 0.017 * s, -0.82 * s], [x - 0.017 * s, -0.82 * s]]);
          g.fillStyle = formGrad(g, [x - 0.02 * s, 0], [x + 0.02 * s, 0], i % 2 ? shade(L.cloth, -0.2) : '#5A3A22');
          g.fill();
          stroke(g, s * 0.006, OUT);
          line(g, [[x - 0.015 * s, -0.835 * s], [x + 0.015 * s, -0.835 * s]], s * 0.01, L.trim);
        }
      }
      break;
    }
    case 'scale': {
      const cp: P[] = [[-0.19 * s * b, -1.44 * s], [0.2 * s * b, -1.44 * s], [0.15 * s * b, -1.08 * s], [0.155 * s * b, -0.94 * s], [-0.15 * s * b, -0.94 * s], [-0.145 * s * b, -1.08 * s]];
      smooth(g, cp);
      g.fillStyle = metalGrad(g, [-0.2 * s * b, -1.2 * s], [0.21 * s * b, -1.2 * s], shade(L.armour, -0.2));
      g.fill();
      g.save();
      smooth(g, cp);
      g.clip();
      for (let row = 0; row < 12; row++) {
        const y = (-1.44 + row * 0.042) * s;
        for (let i = -6; i <= 6; i++) {
          const x = (i * 0.034 + (row % 2) * 0.017) * s;
          const lit = 0.45 - (x / (0.2 * s)) * 0.35;
          g.beginPath();
          g.moveTo(x - 0.017 * s, y);
          g.lineTo(x - 0.017 * s, y + 0.026 * s);
          g.quadraticCurveTo(x, y + 0.05 * s, x + 0.017 * s, y + 0.026 * s);
          g.lineTo(x + 0.017 * s, y);
          g.fillStyle = shade(L.armour, Math.max(-0.5, Math.min(0.5, lit - 0.3)));
          g.fill();
          stroke(g, s * 0.005, 'rgba(15,10,8,0.7)');
          g.beginPath();
          g.arc(x - 0.006 * s, y + 0.02 * s, 0.005 * s, 0, Math.PI * 2);
          g.fillStyle = `rgba(255,255,255,${Math.max(0.05, lit * 0.6)})`;
          g.fill();
        }
      }
      g.restore();
      trimEdge(() => smooth(g, cp), 0.014);
      break;
    }
    case 'harness': {
      for (const sx of [-1, 1]) {
        g.beginPath();
        g.moveTo(sx * 0.17 * s * b, -1.46 * s);
        g.lineTo(-sx * 0.15 * s * b, -0.94 * s);
        stroke(g, s * 0.05, '#1E120A');
        stroke(g, s * 0.036, '#5A3820');
        for (let t = 0.15; t < 0.95; t += 0.2) {
          const x = sx * 0.17 * s * b + (-sx * 0.32 * s * b) * t;
          const y = -1.46 * s + 0.52 * s * t;
          g.beginPath();
          g.arc(x, y, s * 0.009, 0, Math.PI * 2);
          g.fillStyle = '#D9B870';
          g.fill();
        }
      }
      const gr = g.createRadialGradient(-0.015 * s, -1.24 * s, 0, 0, -1.22 * s, 0.06 * s);
      gr.addColorStop(0, '#FFE6A8');
      gr.addColorStop(0.4, L.armour);
      gr.addColorStop(1, shade(L.armour, -0.6));
      g.beginPath();
      g.arc(0, -1.22 * s, 0.055 * s, 0, Math.PI * 2);
      g.fillStyle = gr;
      g.fill();
      stroke(g, s * 0.01, OUT);
      // bronze pauldron strap over the far shoulder
      break;
    }
    case 'robe': {
      // saffron uttariya over the back shoulder, across to the front hip
      const rp: P[] = [[-0.2 * s * b, -1.48 * s], [-0.05 * s, -1.5 * s], [0.18 * s * b, -1.0 * s], [0.16 * s * b, -0.9 * s], [-0.15 * s * b, -0.9 * s], [-0.2 * s * b, -1.3 * s]];
      smooth(g, rp);
      g.fillStyle = formGrad(g, [-0.22 * s, -1.2 * s], [0.2 * s, -1.1 * s], L.cloth);
      g.fill();
      stroke(g, s * 0.01, OUT);
      for (let i = 0; i < 4; i++) line(g, [[(-0.16 + i * 0.05) * s, -1.42 * s], [(-0.08 + i * 0.07) * s, -1.18 * s], [(-0.05 + i * 0.07) * s, -0.95 * s]], s * 0.012, 'rgba(60,20,0,0.3)');
      line(g, [[-0.05 * s, -1.5 * s], [0.18 * s * b, -1.0 * s]], s * 0.02, L.trim);
      break;
    }
    case 'bare':
    default:
      break;
  }
  // belt / sash
  const by = -0.92 * s;
  smooth(g, [[-0.16 * s * b, by - 0.025 * s], [0.165 * s * b, by - 0.025 * s], [0.165 * s * b, by + 0.03 * s], [-0.16 * s * b, by + 0.03 * s]]);
  g.fillStyle = L.chest === 'robe' || L.chest === 'bare' ? formGrad(g, [0, by - 0.03 * s], [0, by + 0.03 * s], shade(L.cloth, -0.25)) : metalGrad(g, [0, by - 0.03 * s], [0, by + 0.035 * s], L.chest === 'plate' ? '#C9952E' : '#8A6A3A');
  g.fill();
  stroke(g, s * 0.009, OUT);
  if (L.chest !== 'robe') {
    const gr = g.createRadialGradient(0.02 * s, by - 0.005 * s, 0, 0.025 * s, by, 0.035 * s);
    gr.addColorStop(0, '#FFF2C0');
    gr.addColorStop(0.5, '#C9952E');
    gr.addColorStop(1, '#4A300A');
    g.beginPath();
    g.ellipse(0.025 * s, by + 0.003 * s, 0.034 * s, 0.03 * s, 0, 0, Math.PI * 2);
    g.fillStyle = gr;
    g.fill();
    stroke(g, s * 0.007, OUT);
  }
  // necklace: gold torque, or rudraksha beads for the sage, skull-beads for the demon
  if (L.chest === 'robe' || L.tiger) {
    const n = 15;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const x = (-0.09 + t * 0.18) * s;
      const y = (-1.5 + Math.sin(t * Math.PI) * (L.tiger ? 0.2 : 0.3)) * s;
      const r = (L.tiger && i % 3 === 1 ? 0.017 : 0.011) * s;
      const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
      gr.addColorStop(0, L.tiger && i % 3 === 1 ? '#F4EEDC' : '#B86A3A');
      gr.addColorStop(1, L.tiger && i % 3 === 1 ? '#8A8270' : '#3A1A0A');
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fillStyle = gr;
      g.fill();
    }
  } else {
    g.beginPath();
    g.ellipse(0, -1.49 * s, 0.085 * s, 0.05 * s, 0, 0.1, Math.PI - 0.1);
    stroke(g, s * 0.026, '#5A3A08');
    g.beginPath();
    g.ellipse(0, -1.49 * s, 0.085 * s, 0.05 * s, 0, 0.1, Math.PI - 0.1);
    stroke(g, s * 0.016, '#E8C060');
  }
};

const pauldron = (g: Ctx, s: number, L: LookDef, sh: P, back: boolean) => {
  if (L.chest !== 'plate' && L.chest !== 'scale' && L.chest !== 'harness') return;
  const m = back ? shade(L.armour, -0.3) : L.armour;
  const sz = (L.female ? 0.062 : 0.075) * L.bulk * s;
  for (let i = 2; i >= 0; i--) {
    const cy = sh[1] - sz * 0.25 + i * sz * 0.38;
    g.beginPath();
    g.ellipse(sh[0], cy, sz * (1 - i * 0.08), sz * 0.55, 0, Math.PI, Math.PI * 2);
    g.lineTo(sh[0] + sz * (1 - i * 0.08), cy + sz * 0.18);
    g.quadraticCurveTo(sh[0], cy + sz * 0.42, sh[0] - sz * (1 - i * 0.08), cy + sz * 0.18);
    g.closePath();
    g.fillStyle = metalGrad(g, [sh[0] - sz, cy], [sh[0] + sz, cy], m);
    g.fill();
    stroke(g, s * 0.008, OUT);
    g.beginPath();
    g.moveTo(sh[0] - sz * (1 - i * 0.08), cy + sz * 0.18);
    g.quadraticCurveTo(sh[0], cy + sz * 0.42, sh[0] + sz * (1 - i * 0.08), cy + sz * 0.18);
    stroke(g, s * 0.01, back ? shade(L.trim, -0.3) : L.trim);
  }
};

// ---------------------------------------------------------------- the head

const head = (g: Ctx, s: number, L: LookDef, pose: Pose, open: number) => {
  const r = 0.142 * s;
  const fem = !!L.female;
  const X = (x: number) => x * r;
  const p = (x: number, y: number): P => [x * r, y * r];
  const dazed = pose === 'd';
  // long hair behind (Lankini; the demon's wild mane)
  if (fem || L.crown === 'flames') {
    const hp: P[] = fem
      ? [p(-0.2, -1.0), p(0.5, -0.95), p(0.2, -0.3), p(-0.3, 0.6), p(-0.2, 2.6), p(-0.8, 3.6), p(-1.6, 3.2), p(-1.5, 1.6), p(-1.1, 0.2), p(-0.95, -0.7)]
      : [p(-0.3, -1.1), p(0.5, -1.0), p(0.2, -0.4), p(-0.4, 0.8), p(-0.9, 1.6), p(-1.6, 1.4), p(-1.5, 0.2), p(-1.1, -0.8)];
    smooth(g, hp);
    g.fillStyle = formGrad(g, p(-1.4, 0), p(0.3, 0), L.hair);
    g.fill();
    stroke(g, s * 0.01, OUT);
    const rr = rng(fem ? 3 : 5);
    g.save();
    smooth(g, hp);
    g.clip();
    for (let i = 0; i < 16; i++) {
      const x0 = -0.2 - rr() * 0.8;
      line(g, [p(x0, -0.6 + rr() * 0.4), p(x0 - 0.3 - rr() * 0.3, 0.8 + rr()), p(x0 - 0.5 - rr() * 0.4, (fem ? 2.2 : 1.1) + rr() * 0.8)], s * 0.006, i % 3 ? 'rgba(255,240,220,0.12)' : 'rgba(0,0,0,0.35)');
    }
    g.restore();
  }
  // ear (behind the face silhouette)
  // face / skull silhouette, 3/4 view facing right
  const face: P[] = fem
    ? [p(-0.05, -1.0), p(0.45, -0.92), p(0.68, -0.55), p(0.74, -0.3), p(0.72, -0.15), p(0.84, 0.1), p(0.74, 0.2), p(0.76, 0.34), p(0.7, 0.44), p(0.72, 0.52), p(0.6, 0.75), p(0.4, 0.86), p(0.05, 0.68), p(-0.4, 0.35), p(-0.58, 0.0), p(-0.62, -0.45), p(-0.42, -0.85)]
    : [p(-0.05, -1.0), p(0.45, -0.92), p(0.72, -0.55), p(0.82, -0.3), p(0.76, -0.17), p(0.94, 0.12), p(0.8, 0.22), p(0.82, 0.36), p(0.76, 0.45), p(0.8, 0.53), p(0.7, 0.82), p(0.46, 0.96), p(0.0, 0.78), p(-0.45, 0.42), p(-0.62, 0.0), p(-0.66, -0.45), p(-0.45, -0.86)];
  smooth(g, face);
  const sg = g.createRadialGradient(X(0.05), X(-0.4), X(0.08), X(0.1), X(0.0), X(1.25));
  sg.addColorStop(0, shade(L.skin, 0.28));
  sg.addColorStop(0.4, shade(L.skin, 0.05));
  sg.addColorStop(0.78, shade(L.skin, -0.32));
  sg.addColorStop(1, shade(L.skin, -0.55));
  g.fillStyle = sg;
  g.fill();
  stroke(g, s * 0.01, OUT);
  g.save();
  smooth(g, face);
  g.clip();
  // planes: shadowed far cheek / jaw, lit forehead & cheekbone
  spot(g, X(-0.45), X(0.35), X(0.55), '#000000', 0.32);
  spot(g, X(0.45), X(0.06), X(0.22), '#FFE6D0', 0.2);
  spot(g, X(0.2), X(-0.65), X(0.35), '#FFE6D0', 0.16);
  // eye sockets: deep, menacing shadow under a heavy brow
  spot(g, X(0.42), X(-0.16), X(0.26), '#1A0804', dazed ? 0.35 : 0.55);
  spot(g, X(0.74), X(-0.16), X(0.14), '#1A0804', 0.45);
  // nasolabial fold, jaw shadow
  line(g, [p(0.66, 0.12), p(0.6, 0.3), p(0.58, 0.46)], s * 0.009, 'rgba(25,10,4,0.4)');
  line(g, [p(-0.35, 0.45), p(0.1, 0.78), p(0.5, 0.92)], s * 0.02, 'rgba(10,4,2,0.25)');
  g.restore();
  // ear
  g.beginPath();
  g.ellipse(X(-0.25), X(-0.02), X(0.11), X(0.18), 0.15, 0, Math.PI * 2);
  g.fillStyle = formGrad(g, p(-0.36, -0.1), p(-0.14, 0.05), shade(L.skin, -0.12));
  g.fill();
  stroke(g, s * 0.008, OUT);
  line(g, [p(-0.22, -0.12), p(-0.29, 0.0), p(-0.22, 0.1)], s * 0.006, 'rgba(20,8,4,0.5)');
  // gold earring
  g.beginPath();
  g.arc(X(-0.24), X(0.24), X(fem ? 0.12 : 0.08), 0, Math.PI * 2);
  stroke(g, s * 0.014, '#5A3A08');
  stroke(g, s * 0.008, '#F0C860');
  // eyes
  const eyes: [number, number, number][] = [
    [0.43, -0.15, 0.22],
    [0.74, -0.16, 0.11],
  ];
  for (const [ex, ey, w] of eyes) {
    const hgt = dazed ? 0.035 : fem ? 0.075 : 0.065;
    g.beginPath();
    g.moveTo(X(ex - w / 2), X(ey + 0.01));
    g.quadraticCurveTo(X(ex), X(ey - hgt * (fem ? 1.3 : 0.9)), X(ex + w / 2), X(ey - 0.025));
    g.quadraticCurveTo(X(ex), X(ey + hgt), X(ex - w / 2), X(ey + 0.01));
    g.closePath();
    g.fillStyle = dazed ? '#C8B8A0' : L.fangs ? '#E8D0A8' : '#EADFCC';
    g.fill();
    if (!dazed) {
      g.save();
      g.clip();
      const ix = X(ex + w * 0.12);
      const iy = X(ey - 0.01);
      const ir = X(0.048);
      const ig = g.createRadialGradient(ix, iy, 0, ix, iy, ir);
      ig.addColorStop(0, shade(L.eye, 0.55));
      ig.addColorStop(0.55, L.eye);
      ig.addColorStop(1, shade(L.eye, -0.55));
      g.beginPath();
      g.arc(ix, iy, ir, 0, Math.PI * 2);
      g.fillStyle = ig;
      g.fill();
      g.beginPath();
      if (L.fangs) g.ellipse(ix, iy, X(0.012), X(0.035), 0, 0, Math.PI * 2);
      else g.arc(ix, iy, X(0.02), 0, Math.PI * 2);
      g.fillStyle = '#0A0404';
      g.fill();
      g.beginPath();
      g.arc(ix - X(0.015), iy - X(0.018), X(0.01), 0, Math.PI * 2);
      g.fillStyle = 'rgba(255,255,255,0.9)';
      g.fill();
      g.restore();
      if (L.fangs) spot(g, ix, iy, X(0.12), L.eye, 0.28);
    }
    // heavy upper lid / lash line
    g.beginPath();
    g.moveTo(X(ex - w / 2), X(ey + 0.01));
    g.quadraticCurveTo(X(ex), X(ey - hgt * (fem ? 1.3 : 0.9)), X(ex + w / 2), X(ey - 0.025));
    stroke(g, s * (fem ? 0.012 : 0.01), '#120604');
  }
  // brows: thick, scowling down toward the nose (raised in a daze)
  const by = dazed ? -0.38 : -0.3;
  const brow: P[] = fem
    ? [p(0.24, by - 0.05), p(0.44, by - 0.1), p(0.64, by - 0.02), p(0.62, by + 0.02), p(0.44, by - 0.05), p(0.26, by - 0.01)]
    : [p(0.2, by - 0.08), p(0.42, by - 0.06), p(0.66, by + 0.06), p(0.64, by + 0.11), p(0.42, by + 0.03), p(0.22, by + 0.0)];
  smooth(g, brow);
  g.fillStyle = L.beard && L.chest === 'robe' ? shade(L.beard, -0.2) : L.hair;
  g.fill();
  if (!fem) {
    smooth(g, [p(0.71, by + 0.02), p(0.82, by + 0.04), p(0.8, by + 0.09), p(0.72, by + 0.07)]);
    g.fill();
    line(g, [p(0.66, by - 0.06), p(0.68, by + 0.04)], s * 0.006, 'rgba(20,8,4,0.5)');
  }
  // nose
  line(g, [p(0.76, -0.12), p(0.84, 0.04), p(0.88, 0.1)], s * 0.009, 'rgba(255,232,210,0.4)');
  line(g, [p(0.7, 0.12), p(0.76, 0.18), p(0.84, 0.17)], s * 0.01, 'rgba(20,8,4,0.55)');
  line(g, [p(0.62, 0.23), p(0.8, 0.23)], s * 0.009, 'rgba(20,8,4,0.35)');
  // mouth: a snarl that opens with aggression
  const m0: P = p(0.52, 0.42);
  const m1: P = p(0.8, 0.38);
  const gap = (dazed ? 0.1 : 0.03 + open * 0.13) * r;
  g.beginPath();
  g.moveTo(m0[0], m0[1]);
  g.quadraticCurveTo(X(0.66), X(0.34), m1[0], m1[1]);
  g.quadraticCurveTo(X(0.68), X(0.42) + gap * 1.6, m0[0], m0[1]);
  g.closePath();
  g.fillStyle = '#2A0A08';
  g.fill();
  if (gap > 0.04 * r) {
    g.save();
    g.clip();
    // upper teeth + fangs
    g.fillStyle = '#EDE4CC';
    g.fillRect(X(0.5), X(0.34), X(0.32), X(0.06));
    if (L.fangs) {
      for (const fx of [0.6, 0.75]) {
        g.beginPath();
        g.moveTo(X(fx - 0.03), X(0.36));
        g.lineTo(X(fx), X(0.36) + gap * 1.3);
        g.lineTo(X(fx + 0.03), X(0.36));
        g.fillStyle = '#F4EEDC';
        g.fill();
      }
    }
    g.restore();
  }
  g.beginPath();
  g.moveTo(m0[0], m0[1]);
  g.quadraticCurveTo(X(0.66), X(0.34), m1[0], m1[1]);
  stroke(g, s * 0.008, fem ? '#5A1410' : 'rgba(30,8,4,0.8)');
  if (fem) {
    g.beginPath();
    g.moveTo(m0[0], m0[1]);
    g.quadraticCurveTo(X(0.68), X(0.42) + gap * 1.6 + X(0.04), m1[0], m1[1]);
    stroke(g, s * 0.012, '#7A2018');
  }
  // moustache
  if (L.moustache || L.beard) {
    const mc = L.beard ?? L.hair;
    const ms: P[] = [p(0.82, 0.27), p(0.6, 0.3), p(0.42, 0.42), p(0.3, 0.32), p(0.33, 0.24), p(0.45, 0.31), p(0.62, 0.24), p(0.8, 0.22)];
    smooth(g, ms);
    g.fillStyle = mc;
    g.fill();
    line(g, [p(0.75, 0.25), p(0.55, 0.29), p(0.4, 0.35)], s * 0.005, 'rgba(255,255,255,0.18)');
  }
  // beard
  if (L.beard) {
    const long = L.chest === 'robe';
    const bp: P[] = long
      ? [p(-0.3, 0.1), p(-0.15, 0.5), p(0.45, 0.46), p(0.84, 0.45), p(0.85, 0.9), p(0.6, 1.8), p(0.25, 2.5), p(0.05, 1.9), p(-0.25, 1.0)]
      : [p(-0.35, 0.05), p(-0.2, 0.5), p(0.45, 0.5), p(0.82, 0.5), p(0.82, 0.85), p(0.62, 1.25), p(0.35, 1.32), p(0.0, 1.05), p(-0.3, 0.6)];
    smooth(g, bp);
    g.fillStyle = formGrad(g, p(-0.3, 0.6), p(0.9, 0.9), L.beard);
    g.fill();
    stroke(g, s * 0.008, OUT);
    const rr = rng(11);
    for (let i = 0; i < (long ? 22 : 14); i++) {
      const x = -0.15 + rr() * 0.9;
      line(g, [p(x, 0.55 + rr() * 0.2), p(x + 0.05, long ? 1.2 + rr() * 0.6 : 0.9 + rr() * 0.2), p(x + 0.12 - rr() * 0.1, long ? 1.8 + rr() * 0.5 : 1.15)], s * 0.005, i % 2 ? 'rgba(255,250,240,0.25)' : 'rgba(0,0,0,0.3)');
    }
    // mouth shows through as a dark slit
    g.beginPath();
    g.moveTo(m0[0], m0[1] + X(0.04));
    g.quadraticCurveTo(X(0.68), X(0.46) + gap, m1[0], m1[1] + X(0.04));
    stroke(g, s * 0.012, '#2A0A08');
  }
  // hair cap over the skull (where no full helmet hides it)
  if (L.crown !== 'helm' && L.crown !== 'warhelm') {
    const hc: P[] = [p(0.6, -0.62), p(0.42, -0.98), p(-0.1, -1.08), p(-0.6, -0.8), p(-0.7, -0.3), p(-0.55, 0.05), p(-0.42, -0.2), p(-0.2, -0.55), p(0.2, -0.65)];
    smooth(g, hc);
    g.fillStyle = formGrad(g, p(-0.2, -1.1), p(0.2, -0.3), L.hair, 0.8);
    g.fill();
    stroke(g, s * 0.008, OUT);
    g.save();
    smooth(g, hc);
    g.clip();
    for (let i = 0; i < 6; i++) line(g, [p(0.5 - i * 0.18, -0.75 + i * 0.02), p(0.1 - i * 0.18, -0.95 + i * 0.05), p(-0.3 - i * 0.12, -0.6 + i * 0.1)], s * 0.005, 'rgba(255,240,220,0.15)');
    g.restore();
  }
  // headgear
  switch (L.crown) {
    case 'horns': {
      for (const [hx, hy, sx] of [[0.22, -0.82, 1], [-0.28, -0.78, -0.7]] as const) {
        const hp: P[] = [p(hx - 0.1, hy + 0.05), p(hx + 0.1, hy + 0.02), p(hx + 0.18 * sx, hy - 0.4), p(hx - 0.05 + 0.35 * sx * 0.2, hy - 0.75), p(hx - 0.25 + 0.1 * sx, hy - 0.62), p(hx - 0.05 * sx, hy - 0.35)];
        smooth(g, hp);
        const hg = g.createLinearGradient(X(hx), X(hy), X(hx - 0.15), X(hy - 0.72));
        hg.addColorStop(0, sx > 0 ? '#D8CBB0' : '#8A7E68');
        hg.addColorStop(0.6, sx > 0 ? '#9A8A6A' : '#5A4E3E');
        hg.addColorStop(1, '#1E1812');
        g.fillStyle = hg;
        g.fill();
        stroke(g, s * 0.008, OUT);
        for (let i = 1; i <= 3; i++) line(g, [p(hx - 0.08 + i * 0.03 * sx, hy - i * 0.15), p(hx + 0.1 * sx, hy - i * 0.17)], s * 0.005, 'rgba(20,10,4,0.45)');
      }
      break;
    }
    case 'crown':
    case 'tiara': {
      const tall = L.crown === 'crown' ? 1.85 : 1.35;
      const cp: P[] =
        L.crown === 'crown'
          ? [p(-0.62, -0.5), p(-0.58, -0.95), p(-0.3, -1.3), p(0.05, -tall), p(0.38, -1.3), p(0.66, -0.95), p(0.7, -0.52), p(0.05, -0.62)]
          : [p(-0.5, -0.62), p(-0.35, -0.98), p(-0.12, -1.0), p(0.05, -tall), p(0.24, -1.0), p(0.5, -0.98), p(0.64, -0.62), p(0.05, -0.72)];
      smooth(g, cp);
      g.fillStyle = metalGrad(g, p(-0.65, -1.0), p(0.7, -0.9), '#C9952E');
      g.fill();
      stroke(g, s * 0.01, OUT);
      // tiers & jewels
      g.save();
      smooth(g, cp);
      g.clip();
      for (const ty of L.crown === 'crown' ? [-0.75, -1.0, -1.28] : [-0.82]) line(g, [p(-0.7, ty + 0.06), p(0.05, ty - 0.04), p(0.75, ty + 0.06)], s * 0.012, 'rgba(70,40,5,0.6)');
      g.restore();
      const jewels: [number, number, string][] =
        L.crown === 'crown'
          ? [[0.05, -0.7, '#C8141E'], [-0.3, -0.66, '#1E7A3A'], [0.4, -0.66, '#1E7A3A'], [0.05, -1.12, '#C8141E'], [0.05, -1.5, '#E8E0FF']]
          : [[0.05, -0.85, '#C8141E'], [-0.25, -0.75, '#1E7A3A'], [0.35, -0.75, '#1E7A3A']];
      for (const [jx, jy, c] of jewels) {
        const jg = g.createRadialGradient(X(jx - 0.02), X(jy - 0.02), 0, X(jx), X(jy), X(0.07));
        jg.addColorStop(0, '#FFFFFF');
        jg.addColorStop(0.35, c);
        jg.addColorStop(1, shade(c, -0.6));
        g.beginPath();
        g.arc(X(jx), X(jy), X(0.065), 0, Math.PI * 2);
        g.fillStyle = jg;
        g.fill();
      }
      // finial
      g.beginPath();
      g.arc(X(0.05), X(-tall - 0.08), X(0.08), 0, Math.PI * 2);
      g.fillStyle = metalGrad(g, p(-0.05, -tall), p(0.15, -tall), '#E8B848');
      g.fill();
      break;
    }
    case 'helm':
    case 'warhelm': {
      const war = L.crown === 'warhelm';
      if (war) {
        // horsehair crest sweeping back
        const cr: P[] = [p(0.15, -1.25), p(-0.2, -1.5), p(-0.9, -1.4), p(-1.4, -0.6), p(-1.2, -0.5), p(-0.7, -1.05), p(-0.1, -1.2)];
        smooth(g, cr);
        g.fillStyle = formGrad(g, p(-0.6, -1.5), p(-0.6, -0.6), '#8E1C22');
        g.fill();
        stroke(g, s * 0.008, OUT);
        const rr = rng(4);
        for (let i = 0; i < 9; i++) line(g, [p(0 - i * 0.08, -1.3 + i * 0.02), p(-0.6 - i * 0.05, -1.25 + i * 0.05), p(-1.0 - rr() * 0.3, -0.8 + i * 0.03)], s * 0.005, 'rgba(255,180,160,0.3)');
      }
      // mail aventail at the back of the neck
      if (!war) {
        const av: P[] = [p(-0.66, -0.4), p(-0.2, -0.45), p(-0.05, 0.2), p(-0.2, 0.75), p(-0.7, 0.7)];
        smooth(g, av);
        g.fillStyle = metalGrad(g, p(-0.7, 0), p(0, 0), '#6A6E78');
        g.fill();
        stroke(g, s * 0.007, OUT);
        g.save();
        smooth(g, av);
        g.clip();
        for (let yy = -0.4; yy < 0.8; yy += 0.08) for (let xx = -0.7; xx < 0; xx += 0.07) {
          g.beginPath();
          g.arc(X(xx + ((yy * 12) % 2 > 1 ? 0.035 : 0)), X(yy), X(0.025), 0, Math.PI);
          stroke(g, s * 0.003, 'rgba(10,10,12,0.6)');
        }
        g.restore();
      }
      const hp: P[] = war
        ? [p(-0.72, -0.2), p(-0.75, -0.85), p(-0.2, -1.25), p(0.45, -1.1), p(0.82, -0.6), p(0.8, -0.38), p(0.55, -0.38), p(0.5, 0.1), p(0.25, 0.2), p(0.3, -0.35), p(-0.3, -0.35), p(-0.45, 0.25)]
        : [p(-0.7, -0.4), p(-0.55, -0.95), p(0.0, -1.55), p(0.5, -0.98), p(0.76, -0.45), p(0.05, -0.5)];
      smooth(g, hp);
      g.fillStyle = metalGrad(g, p(-0.75, -0.9), p(0.8, -0.7), war ? L.armour : '#8A8F9A');
      g.fill();
      stroke(g, s * 0.01, OUT);
      // brim band with gold
      line(g, [p(-0.7, -0.42), p(0.05, -0.5), p(0.78, -0.46)], s * 0.03, OUT);
      line(g, [p(-0.7, -0.42), p(0.05, -0.5), p(0.78, -0.46)], s * 0.02, '#C9952E');
      if (!war) {
        // nasal guard
        smooth(g, [p(0.7, -0.5), p(0.78, -0.5), p(0.8, -0.05), p(0.74, -0.05)]);
        g.fillStyle = metalGrad(g, p(0.68, 0), p(0.82, 0), '#8A8F9A');
        g.fill();
        stroke(g, s * 0.006, OUT);
      }
      break;
    }
    case 'jata': {
      // matted locks piled high, bound with rudraksha
      const jp: P[] = [p(-0.45, -0.8), p(-0.5, -1.35), p(-0.15, -1.75), p(0.3, -1.6), p(0.45, -1.15), p(0.35, -0.85)];
      smooth(g, jp);
      g.fillStyle = formGrad(g, p(-0.5, -1.3), p(0.5, -1.2), L.hair);
      g.fill();
      stroke(g, s * 0.009, OUT);
      const rr = rng(8);
      for (let i = 0; i < 10; i++) line(g, [p(-0.4 + rr() * 0.8, -0.85), p(-0.35 + rr() * 0.7, -1.3), p(-0.2 + rr() * 0.4, -1.65)], s * 0.007, i % 2 ? 'rgba(255,240,220,0.18)' : 'rgba(0,0,0,0.35)');
      for (let i = 0; i < 7; i++) {
        const t = i / 6;
        const bx = X(-0.45 + t * 0.88);
        const byy = X(-1.08 - Math.sin(t * Math.PI) * 0.08);
        g.beginPath();
        g.arc(bx, byy, X(0.05), 0, Math.PI * 2);
        g.fillStyle = '#6A2A10';
        g.fill();
      }
      // a few hanging locks
      for (const lx of [-0.55, -0.4]) line(g, [p(lx, -0.6), p(lx - 0.15, 0.4), p(lx - 0.05, 1.3)], s * 0.03, shade(L.hair, -0.2));
      // ash tripundra on the forehead
      for (let i = 0; i < 3; i++) line(g, [p(0.18, -0.58 + i * 0.07), p(0.66, -0.55 + i * 0.07)], s * 0.008, 'rgba(240,236,226,0.85)');
      g.beginPath();
      g.arc(X(0.47), X(-0.5), X(0.035), 0, Math.PI * 2);
      g.fillStyle = '#C8141E';
      g.fill();
      break;
    }
    case 'flames': {
      // wild mane blazing upward: dark roots, ember tips
      const rr = rng(21);
      for (let i = 0; i < 13; i++) {
        const bx = -0.6 + i * 0.1;
        const tall = 0.9 + rr() * 0.9 - Math.abs(i - 6) * 0.06;
        const tip: P = p(bx - 0.25 - rr() * 0.3, -0.8 - tall);
        const fp: P[] = [p(bx - 0.1, -0.7), p(bx - 0.08 - rr() * 0.2, -0.7 - tall * 0.55), tip, p(bx + 0.12 - rr() * 0.15, -0.7 - tall * 0.5), p(bx + 0.12, -0.72)];
        smooth(g, fp);
        const fg = g.createLinearGradient(X(bx), X(-0.7), tip[0], tip[1]);
        fg.addColorStop(0, L.hair);
        fg.addColorStop(0.45, '#5A1408');
        fg.addColorStop(0.75, '#D8401A');
        fg.addColorStop(1, '#FFC050');
        g.fillStyle = fg;
        g.fill();
      }
      spot(g, X(-0.1), X(-1.4), X(0.9), '#FF6A20', 0.25);
      // third-eye mark, glowing
      spot(g, X(0.45), X(-0.52), X(0.12), '#FF4A1A', 0.8);
      line(g, [p(0.45, -0.62), p(0.45, -0.44)], s * 0.01, '#FFD080');
      break;
    }
  }
};

// ---------------------------------------------------------------- the figure

/** One painted warrior, feet at (0,0), facing right. `T` = texture px per world unit. */
export const warrior = (g: Ctx, T: number, L: LookDef, pose: Pose) => {
  const s = T * L.k;
  const b = L.bulk;
  const R = rigFor(pose, L);
  const hip: P = [0, R.hipY * s];
  const hipB: P = [-0.09 * s * b, R.hipY * s];
  const hipF: P = [0.09 * s * b, R.hipY * s];
  const sw = (L.female ? 0.17 : 0.2) * b;
  const shB: P = [-(sw - 0.02) * s, -1.42 * s];
  const shF: P = [(sw - 0.01) * s, -1.42 * s];
  const lean = (fn: () => void) => {
    g.save();
    g.translate(hip[0], hip[1]);
    g.rotate(R.lean);
    g.translate(-hip[0], -hip[1] + (R.hipY + 0.9) * s);
    fn();
    g.restore();
  };
  // ground contact shadow
  const cs = g.createRadialGradient(0, 0, 0, 0, 0, 0.45 * s);
  cs.addColorStop(0, 'rgba(0,0,0,0.35)');
  cs.addColorStop(1, 'rgba(0,0,0,0)');
  g.save();
  g.scale(1, 0.2);
  g.fillStyle = cs;
  g.beginPath();
  g.arc(0, 0, 0.45 * s, 0, Math.PI * 2);
  g.fill();
  g.restore();
  // cape behind everything
  if (L.cape) {
    lean(() => {
      const cp: P[] = [[shB[0] - 0.02 * s, shB[1] - 0.02 * s], [shF[0], shF[1] - 0.03 * s], [0.05 * s, -1.0 * s], [-0.25 * s, -0.25 * s], [-0.55 * s, -0.2 * s], [-0.45 * s, -0.9 * s]];
      smooth(g, cp);
      g.fillStyle = formGrad(g, [-0.5 * s, -0.8 * s], [0.1 * s, -0.8 * s], L.cape ?? '#5A1420');
      g.fill();
      stroke(g, s * 0.01, OUT);
      for (let i = 0; i < 4; i++) line(g, [[(-0.1 - i * 0.06) * s, -1.35 * s], [(-0.2 - i * 0.08) * s, -0.8 * s], [(-0.28 - i * 0.07) * s, -0.25 * s]], s * 0.012, 'rgba(0,0,0,0.3)');
      line(g, [[-0.25 * s, -0.25 * s], [-0.55 * s, -0.2 * s]], s * 0.02, L.trim);
    });
  }
  // back arm (+ shield) — behind the torso
  const drawHand: P = sc(R.ha[0], s, b);
  lean(() => {
    const el = sc(R.el[0], s, b);
    const ha = sc(R.ha[0], s, b);
    if (L.weapon === 'bow' && pose === 'w') {
      // the drawing hand is painted in front of the chest later
    } else {
      arm(g, s, L, shB, el, ha, true);
      pauldron(g, s, L, shB, true);
    }
    if (L.shield) {
      const c: P = [ha[0] - 0.02 * s, ha[1] - 0.04 * s];
      const Rr = 0.28 * s * b;
      const sg = g.createRadialGradient(c[0] - Rr * 0.35, c[1] - Rr * 0.4, Rr * 0.1, c[0], c[1], Rr);
      sg.addColorStop(0, shade(L.shield ?? '#6A1A1E', 0.35));
      sg.addColorStop(0.6, L.shield ?? '#6A1A1E');
      sg.addColorStop(1, shade(L.shield ?? '#6A1A1E', -0.6));
      g.beginPath();
      g.arc(c[0], c[1], Rr, 0, Math.PI * 2);
      g.fillStyle = sg;
      g.fill();
      stroke(g, s * 0.012, OUT);
      g.beginPath();
      g.arc(c[0], c[1], Rr * 0.94, 0, Math.PI * 2);
      stroke(g, s * 0.03, '#8A5A12');
      g.beginPath();
      g.arc(c[0], c[1], Rr * 0.94, Math.PI * 1.05, Math.PI * 1.6);
      stroke(g, s * 0.012, '#FFE6A0');
      for (let i = 0; i < 4; i++) {
        const t = (i / 4) * Math.PI * 2 + 0.5;
        const bx = c[0] + Math.cos(t) * Rr * 0.55;
        const by = c[1] + Math.sin(t) * Rr * 0.55;
        const bg = g.createRadialGradient(bx - s * 0.01, by - s * 0.01, 0, bx, by, s * 0.035);
        bg.addColorStop(0, '#FFF4C8');
        bg.addColorStop(0.5, '#C9952E');
        bg.addColorStop(1, '#3A2408');
        g.beginPath();
        g.arc(bx, by, s * 0.035, 0, Math.PI * 2);
        g.fillStyle = bg;
        g.fill();
      }
      const bg = g.createRadialGradient(c[0] - s * 0.025, c[1] - s * 0.03, 0, c[0], c[1], s * 0.08);
      bg.addColorStop(0, '#FFF4C8');
      bg.addColorStop(0.45, '#C9952E');
      bg.addColorStop(1, '#3A2408');
      g.beginPath();
      g.arc(c[0], c[1], s * 0.075, 0, Math.PI * 2);
      g.fillStyle = bg;
      g.fill();
      stroke(g, s * 0.008, OUT);
    }
  });
  // legs
  leg(g, s, L, hipB, sc(R.kn[0], s, b), sc(R.an[0], s, b), true);
  leg(g, s, L, hipF, sc(R.kn[1], s, b), sc(R.an[1], s, b), false);
  garment(g, s, L, R);
  // upper body
  lean(() => {
    torso(g, s, L);
    g.save();
    g.translate(R.head[0] * s, R.head[1] * s);
    g.rotate(R.tilt);
    head(g, s, L, pose, R.open);
    g.restore();
    // front arm + weapon
    const el = sc(R.el[1], s, b);
    const ha = sc(R.ha[1], s, b);
    if (L.weapon !== 'bow') weaponArt(g, s, L, ha, R.ang, drawHand, false);
    arm(g, s, L, shF, el, ha, false);
    pauldron(g, s, L, shF, false);
    if (L.weapon === 'bow') {
      weaponArt(g, s, L, ha, R.ang, drawHand, pose === 'w');
      fist(g, ha, el, s, L.skin);
      // the drawing arm (only crosses the chest while drawing; otherwise it hangs behind)
      if (pose === 'w') arm(g, s, L, shB, sc(R.el[0], s, b), drawHand, false);
    }
  });
};

/**
 * One cracked-armour decal (painted once, ~1x1 wu, centred). Combat stamps a copy on the
 * foe's chest for every hit point lost, at varied offsets/rotations, so damage accumulates.
 */
export const crackDecal = (g: Ctx, T: number) => {
  const r = rng(77);
  const s = T;
  // scorched dent
  spot(g, 0, 0, s * 0.32, '#140806', 0.5);
  spot(g, -s * 0.04, -s * 0.04, s * 0.12, '#FFD8A0', 0.18);
  for (let n = 0; n < 6; n++) {
    const a0 = (n / 6) * Math.PI * 2 + r() * 0.5;
    let x = Math.cos(a0) * s * 0.04;
    let y = Math.sin(a0) * s * 0.04;
    const pts: P[] = [[x, y]];
    for (let k = 0; k < 4; k++) {
      const a = a0 + (r() - 0.5) * 0.9;
      const d = s * (0.06 + r() * 0.06) * (1 - k * 0.12);
      x += Math.cos(a) * d;
      y += Math.sin(a) * d;
      pts.push([x, y]);
    }
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    stroke(g, Math.max(1.4, s * 0.03 * (n % 2 ? 0.7 : 1)), 'rgba(12,6,4,0.92)');
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0] - s * 0.008, p[1] - s * 0.008) : g.moveTo(p[0] - s * 0.008, p[1] - s * 0.008)));
    stroke(g, Math.max(0.7, s * 0.009), 'rgba(255,226,180,0.7)');
  }
  // glowing heat in the deepest fissure
  spot(g, 0, 0, s * 0.07, '#FF5A1A', 0.55);
};

/** A naturalistic mugger crocodile, jaws closed or gaping. Feet at (0,0), facing right. */
export const croc = (g: Ctx, T: number, open: boolean) => {
  const s = T;
  const back = '#3A3824';
  const flank = '#605A3A';
  const belly = '#BDB085';
  const bodyGrad = (y0: number, y1: number) => {
    const gr = g.createLinearGradient(0, y0 * s, 0, y1 * s);
    gr.addColorStop(0, shade(back, -0.25));
    gr.addColorStop(0.35, back);
    gr.addColorStop(0.62, flank);
    gr.addColorStop(0.85, mix(flank, belly, 0.6));
    gr.addColorStop(1, belly);
    return gr;
  };
  // far legs
  const legF = (x: number, front: boolean, far: boolean) => {
    const c = far ? shade(flank, -0.35) : flank;
    const pts: P[] = front
      ? [[x * s, -0.16 * s], [(x + 0.08) * s, -0.06 * s], [(x + 0.04) * s, 0.02 * s]]
      : [[x * s, -0.15 * s], [(x - 0.1) * s, -0.06 * s], [(x - 0.02) * s, 0.02 * s]];
    musc(g, pts, [0.11, 0.075, 0.05], c, s, far ? 0.6 : 1);
    for (let i = 0; i < 4; i++) line(g, [[(get(pts, 2)[0] + (i - 1.5) * 0.02 * s), 0.02 * s], [(get(pts, 2)[0] + (i - 1.2) * 0.03 * s), 0.045 * s]], s * 0.008, '#1A1A10');
  };
  legF(0.3, true, true);
  legF(-0.28, false, true);
  // tail with a saw-tooth crest
  const tail: P[] = [[-0.3 * s, -0.34 * s], [-0.75 * s, -0.3 * s], [-1.05 * s, -0.36 * s], [-1.22 * s, -0.42 * s], [-1.0 * s, -0.24 * s], [-0.7 * s, -0.08 * s], [-0.3 * s, -0.02 * s]];
  smooth(g, tail);
  g.fillStyle = bodyGrad(-0.45, -0.02);
  g.fill();
  stroke(g, s * 0.01, OUT);
  for (let i = 0; i < 10; i++) {
    const t = i / 10;
    const x = (-0.32 - t * 0.85) * s;
    const y = (-0.33 - t * 0.04 - Math.sin(t * Math.PI) * 0.01) * s;
    const h = (0.05 - t * 0.03) * s;
    g.beginPath();
    g.moveTo(x - 0.03 * s, y + 0.005 * s);
    g.lineTo(x, y - h);
    g.lineTo(x + 0.03 * s, y + 0.005 * s);
    g.fillStyle = shade(back, -0.3);
    g.fill();
    stroke(g, s * 0.004, OUT);
  }
  // body
  const body: P[] = [[-0.42 * s, -0.33 * s], [-0.05 * s, -0.4 * s], [0.38 * s, -0.36 * s], [0.5 * s, -0.24 * s], [0.42 * s, -0.06 * s], [0.0, -0.02 * s], [-0.42 * s, -0.04 * s]];
  smooth(g, body);
  g.fillStyle = bodyGrad(-0.42, -0.02);
  g.fill();
  stroke(g, s * 0.011, OUT);
  // osteoderm rows (raised scutes along the back)
  g.save();
  smooth(g, body);
  g.clip();
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 9; i++) {
      const x = (-0.36 + i * 0.09 + (row % 2) * 0.045) * s;
      const y = (-0.38 + row * 0.05) * s;
      const sg = g.createRadialGradient(x - 0.01 * s, y - 0.012 * s, 0, x, y, 0.035 * s);
      sg.addColorStop(0, shade(back, 0.35));
      sg.addColorStop(0.6, back);
      sg.addColorStop(1, shade(back, -0.5));
      g.beginPath();
      g.ellipse(x, y, 0.035 * s, 0.022 * s, 0, 0, Math.PI * 2);
      g.fillStyle = sg;
      g.fill();
    }
  }
  // flank scale grid + mottling
  const rr = rng(5);
  for (let i = 0; i < 40; i++) {
    g.beginPath();
    g.ellipse((-0.42 + rr() * 0.9) * s, (-0.26 + rr() * 0.18) * s, (0.01 + rr() * 0.02) * s, 0.008 * s, 0, 0, Math.PI * 2);
    g.fillStyle = `rgba(20,22,10,${0.2 + rr() * 0.25})`;
    g.fill();
  }
  for (let x = -0.4; x < 0.45; x += 0.045) line(g, [[x * s, -0.14 * s], [(x + 0.01) * s, -0.04 * s]], s * 0.004, 'rgba(60,50,30,0.35)');
  g.restore();
  // near legs
  legF(0.2, true, false);
  legF(-0.36, false, false);
  // head & jaws
  const jaw = open ? 0.5 : 0.04;
  g.save();
  g.translate(0.42 * s, -0.24 * s);
  // lower jaw
  const lj: P[] = [[0, 0.02 * s], [0.4 * s, 0.05 * s + jaw * 0.12 * s], [0.7 * s, 0.06 * s + jaw * 0.26 * s], [0.68 * s, 0.11 * s + jaw * 0.26 * s], [0.3 * s, 0.15 * s], [0, 0.16 * s]];
  smooth(g, lj);
  const lg = g.createLinearGradient(0, 0, 0, 0.16 * s);
  lg.addColorStop(0, flank);
  lg.addColorStop(1, belly);
  g.fillStyle = lg;
  g.fill();
  stroke(g, s * 0.01, OUT);
  if (open) {
    // mouth interior
    smooth(g, [[0.02 * s, 0.02 * s], [0.66 * s, 0.07 * s + jaw * 0.24 * s], [0.62 * s, -0.25 * s], [0.04 * s, -0.04 * s]]);
    const mg = g.createLinearGradient(0, -0.2 * s, 0, 0.15 * s);
    mg.addColorStop(0, '#C89A70');
    mg.addColorStop(1, '#8A4A3A');
    g.fillStyle = mg;
    g.fill();
    // lower teeth
    for (let i = 1; i <= 8; i++) {
      const x = i * 0.075 * s;
      const y = 0.03 * s + (x / (0.7 * s)) * jaw * 0.26 * s;
      g.beginPath();
      g.moveTo(x - 0.012 * s, y);
      g.lineTo(x, y - (0.035 + (i % 3) * 0.01) * s);
      g.lineTo(x + 0.012 * s, y);
      g.fillStyle = '#EDE2C0';
      g.fill();
    }
  }
  // upper jaw / snout
  g.save();
  g.rotate(-jaw);
  const uj: P[] = [[-0.02 * s, -0.17 * s], [0.12 * s, -0.22 * s], [0.22 * s, -0.16 * s], [0.5 * s, -0.11 * s], [0.68 * s, -0.08 * s], [0.74 * s, -0.04 * s], [0.72 * s, 0.03 * s], [0.4 * s, 0.035 * s], [0, 0.04 * s]];
  smooth(g, uj);
  const ug = g.createLinearGradient(0, -0.22 * s, 0, 0.04 * s);
  ug.addColorStop(0, shade(back, -0.2));
  ug.addColorStop(0.5, back);
  ug.addColorStop(1, flank);
  g.fillStyle = ug;
  g.fill();
  stroke(g, s * 0.01, OUT);
  // bumpy snout texture
  const r2 = rng(13);
  for (let i = 0; i < 16; i++) {
    g.beginPath();
    g.arc((0.2 + r2() * 0.5) * s, (-0.12 + r2() * 0.12) * s, (0.006 + r2() * 0.008) * s, 0, Math.PI * 2);
    g.fillStyle = r2() < 0.5 ? 'rgba(10,12,4,0.35)' : 'rgba(220,220,170,0.18)';
    g.fill();
  }
  // nostril knob
  g.beginPath();
  g.ellipse(0.69 * s, -0.08 * s, 0.03 * s, 0.018 * s, 0, 0, Math.PI * 2);
  g.fillStyle = shade(back, -0.15);
  g.fill();
  g.beginPath();
  g.arc(0.7 * s, -0.085 * s, 0.007 * s, 0, Math.PI * 2);
  g.fillStyle = '#0A0A06';
  g.fill();
  // interlocking upper teeth showing along the jawline
  for (let i = 1; i <= 9; i++) {
    const x = i * 0.072 * s;
    g.beginPath();
    g.moveTo(x - 0.01 * s, 0.03 * s);
    g.lineTo(x + 0.002 * s, (0.07 + (i % 3) * 0.012) * s);
    g.lineTo(x + 0.012 * s, 0.03 * s);
    g.fillStyle = '#E8DDB8';
    g.fill();
    stroke(g, s * 0.003, 'rgba(40,30,10,0.6)');
  }
  // eye: raised turret, golden iris, slit pupil
  g.beginPath();
  g.ellipse(0.12 * s, -0.2 * s, 0.065 * s, 0.045 * s, 0, Math.PI, Math.PI * 2);
  g.fillStyle = shade(back, -0.1);
  g.fill();
  const ex = 0.13 * s;
  const ey = -0.2 * s;
  const ig = g.createRadialGradient(ex - 0.008 * s, ey - 0.008 * s, 0, ex, ey, 0.03 * s);
  ig.addColorStop(0, '#F4E88A');
  ig.addColorStop(0.6, '#B8A030');
  ig.addColorStop(1, '#4A3A08');
  g.beginPath();
  g.ellipse(ex, ey, 0.03 * s, 0.022 * s, 0, 0, Math.PI * 2);
  g.fillStyle = ig;
  g.fill();
  stroke(g, s * 0.005, OUT);
  g.beginPath();
  g.ellipse(ex + 0.003 * s, ey, 0.005 * s, 0.019 * s, 0, 0, Math.PI * 2);
  g.fillStyle = '#060402';
  g.fill();
  g.beginPath();
  g.arc(ex - 0.01 * s, ey - 0.008 * s, 0.005 * s, 0, Math.PI * 2);
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.fill();
  g.restore();
  g.restore();
  // waterline sheen on the back
  line(g, [[-0.4 * s, -0.37 * s], [0.0, -0.41 * s], [0.38 * s, -0.37 * s]], s * 0.01, 'rgba(220,240,230,0.25)');
};
