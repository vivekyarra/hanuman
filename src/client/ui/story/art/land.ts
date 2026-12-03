// Land primitives: painted mountains, rocky outcrops, hills, trees,
// grass, lotus and ground bands.
import { anim, C, Defs, ink, lerp, n, rng, smooth, type Pt, type RNG } from './core';

export type Peak = { x: number; h: number; w: number };
type MtnOpts = { fill: string; fill2?: string; line?: string; stripe?: string; snow?: string; dots?: string; w?: number; ext?: number };

const peakPts = (r: RNG, p: Peak, base: number): Pt[] => {
  const { x, h, w } = p;
  const j = () => (r() - 0.5) * w * 0.04;
  return [
    [x - w / 2, base],
    [x - w * 0.3 + j(), base - h * 0.42],
    [x - w * 0.12 + j(), base - h * 0.82],
    [x - w * 0.02, base - h],
    [x + w * 0.06, base - h * 0.97],
    [x + w * 0.16 + j(), base - h * 0.74],
    [x + w * 0.32 + j(), base - h * 0.36],
    [x + w / 2, base],
  ];
};

/** painted mountains, drawn back to front in the given order: lit from the
 *  left, a shadowed flank, gullies running down from the ridges, snowcaps */
export const mountains = (d: Defs, seed: number, base: number, peaks: readonly Peak[], o: MtnOpts) => {
  const r = rng(seed);
  const ext = o.ext ?? 700;
  const light = d.lgrad([[0, '#FFFFFF', 0.2], [0.42, '#FFFFFF', 0], [0.55, '#000000', 0.12], [1, '#000000', 0.32]], 0, 0, 1, 0);
  const foot = d.vgrad([[0, '#000000', 0], [1, '#000000', 0.35]], base - 120, base + 20);
  let out = '';
  peaks.forEach((p, i) => {
    const pts = peakPts(r, p, base);
    const body = smooth(pts, false, 0.9);
    const shape = `${body}L${n(p.x + p.w / 2)} ${n(base + ext)}L${n(p.x - p.w / 2)} ${n(base + ext)}Z`;
    const fill = i % 2 && o.fill2 ? o.fill2 : o.fill;
    out += `<path d="${shape}" fill="${fill}"/><path d="${shape}" fill="${light}"/>`;
    // the shadowed flank: from the summit down a ridge to the far foot
    const t = pts[3]!;
    out += `<path d="M${n(t[0])} ${n(t[1])}${smooth(pts.slice(3), false, 0.9).replace(/^M[^A-Za-z]*/, '')}L${n(p.x + p.w * 0.1)} ${n(base)}Q${n(p.x + p.w * 0.02)} ${n(base - p.h * 0.5)} ${n(t[0])} ${n(t[1])}Z" fill="#000000" opacity="0.22" filter="${d.blur(Math.max(0.6, p.w * 0.008))}"/>`;
    // gullies and ridges falling from the crest
    let gul = '';
    for (let k = 0; k < 7; k++) {
      const u = 0.15 + r() * 0.7;
      const sx = lerp(p.x - p.w * 0.36, p.x + p.w * 0.36, u);
      const sy = base - p.h * (1 - Math.abs(u - 0.47) * 1.7) * (0.85 + r() * 0.1);
      const len = p.h * (0.25 + r() * 0.35);
      gul += `M${n(sx)} ${n(sy)}q${n((r() - 0.5) * p.w * 0.06)} ${n(len * 0.5)} ${n((u - 0.5) * p.w * 0.12)} ${n(len)}`;
    }
    out += `<path d="${gul}" fill="none" stroke="#000000" stroke-width="${n(Math.max(0.8, p.w * 0.008))}" opacity="0.25" stroke-linecap="round" filter="${d.blur(0.6)}"/>`;
    if (o.stripe) out += `<path d="${gul}" fill="none" stroke="${o.stripe}" stroke-width="${n(Math.max(0.5, p.w * 0.004))}" opacity="0.35" stroke-linecap="round" transform="translate(-1.2 0)"/>`;
    out += `<path d="${shape}" fill="${foot}"/>`;
    out += `<path d="${body}" fill="none" stroke="${o.line ?? C.ink}" stroke-width="${n((o.w ?? 2.6) * 0.45)}" stroke-opacity="0.45"/>`;
    if (o.snow) {
      const sw = p.w * 0.12;
      out += `<path d="M${n(t[0] - sw)} ${n(t[1] + p.h * 0.16)}Q${n(t[0] - sw * 0.6)} ${n(t[1] + p.h * 0.05)} ${n(t[0])} ${n(t[1])}Q${n(t[0] + sw * 0.6)} ${n(t[1] + p.h * 0.06)} ${n(t[0] + sw * 1.1)} ${n(t[1] + p.h * 0.17)}L${n(t[0] + sw * 0.5)} ${n(t[1] + p.h * 0.12)}L${n(t[0] + sw * 0.1)} ${n(t[1] + p.h * 0.2)}L${n(t[0] - sw * 0.4)} ${n(t[1] + p.h * 0.12)}Z" fill="${d.lgrad([[0, '#FFFFFF'], [0.5, o.snow], [1, '#9AA8C0']], 0, 0, 1, 0.4)}" filter="${d.blur(0.4)}"/>`;
    }
    void o.dots;
  });
  return out;
};

/** soft rolling hills: lit along the crest, darkening into the valley */
export const hills = (d: Defs, seed: number, base: number, amp: number, fill: string, o: { line?: string; w?: number; ext?: number; lumps?: number } = {}) => {
  const r = rng(seed);
  const count = o.lumps ?? 5;
  const pts: Pt[] = [[-70, base]];
  for (let i = 0; i <= count * 2; i++) {
    const x = -70 + (540 / (count * 2)) * i;
    const y = base - (i % 2 ? amp * (0.6 + r() * 0.4) : amp * 0.15 * r());
    pts.push([x, y]);
  }
  const ext = o.ext ?? 700;
  const shape = `${smooth(pts, false, 1)}L470 ${n(base + ext)}L-70 ${n(base + ext)}Z`;
  return (
    `<path d="${shape}" fill="${fill}"/>` +
    `<path d="${shape}" fill="${d.vgrad([[0, '#FFFFFF', 0.14], [0.3, '#FFFFFF', 0], [1, '#000000', 0.4]], base - amp, base + 40)}"/>` +
    `<path d="${smooth(pts, false, 1)}" fill="none" stroke="${o.line ?? C.ink}" stroke-width="${n((o.w ?? 2.4) * 0.45)}" stroke-opacity="0.45"/>`
  );
};

/** ground band with a gently wavy top edge */
export const ground = (top: number, fill: string, seed = 1, amp = 3, line: string = C.ink, w = 2.6) => {
  const r = rng(seed);
  const pts: Pt[] = [];
  for (let x = -70; x <= 470; x += 40) pts.push([x, top + (r() - 0.5) * amp * 2]);
  return `<path d="${smooth(pts)}L470 ${n(top + 900)}L-70 ${n(top + 900)}Z" fill="${fill}" ${ink(w, line)}/>`;
};

/**
 * A rocky outcrop: a silhouette (top contour left→right, closed down to
 * `bottom`) painted as fractured stone — broad planes lit from the upper left,
 * shadowed faces, cracks, a lit rim and tufts of grass along the top.
 */
export const cliff = (d: Defs, seed: number, top: readonly Pt[], bottom: number, o: { fill?: string; lump?: string; line?: string; size?: number } = {}) => {
  const r = rng(seed);
  const fill = o.fill ?? C.stone;
  const lit = o.lump ?? '#A07E58';
  const first = top[0]!;
  const last = top[top.length - 1]!;
  const sil = `${smooth(top, false, 0.6)}L${n(last[0])} ${n(bottom)}L${n(first[0])} ${n(bottom)}Z`;
  const clipId = d.id(`clip${seed}${sil.length}`, (id) => `<clipPath id="${id}"><path d="${sil}"/></clipPath>`);
  const size = (o.size ?? 26) * 1.5;
  const minY = Math.min(...top.map((p) => p[1]));
  // fractured planes: tilted facets, those facing the light catch it
  let planes = '';
  let cracks = '';
  for (let y = minY - size * 0.3; y < bottom; y += size * (0.55 + r() * 0.3)) {
    for (let x = first[0] - size; x < last[0] + size; x += size * (0.7 + r() * 0.6)) {
      const w = size * (0.8 + r() * 0.7);
      const h = size * (0.45 + r() * 0.4);
      const sk = (r() - 0.5) * size * 0.5;
      const q: Pt[] = [
        [x + sk, y],
        [x + w * (0.55 + r() * 0.2), y - h * (0.1 + r() * 0.2)],
        [x + w + sk * 0.5, y + h * (0.3 + r() * 0.3)],
        [x + w * (0.4 + r() * 0.2), y + h],
        [x - w * 0.05, y + h * (0.6 + r() * 0.2)],
      ];
      const tone = r();
      const c = tone < 0.4 ? lit : tone < 0.75 ? fill : '#000000';
      const op = tone < 0.4 ? 0.55 + r() * 0.3 : tone < 0.75 ? 0.4 : 0.22 + r() * 0.15;
      planes += `<path d="M${q.map((p) => `${n(p[0])} ${n(p[1])}`).join('L')}Z" fill="${c}" opacity="${n(op)}"/>`;
      // the lit upper edge of a ledge and the dark crack beneath it
      if (r() < 0.55) planes += `<path d="M${n(q[0]![0])} ${n(q[0]![1])}L${n(q[1]![0])} ${n(q[1]![1])}" stroke="#FFE2B0" stroke-width="1.1" opacity="0.4" stroke-linecap="round"/>`;
      if (r() < 0.5) {
        let cx = x + w * r();
        let cy = y + h * 0.6;
        let cp = `M${n(cx)} ${n(cy)}`;
        for (let k = 0; k < 3; k++) {
          cx += (r() - 0.5) * size * 0.4;
          cy += size * (0.15 + r() * 0.2);
          cp += `L${n(cx)} ${n(cy)}`;
        }
        cracks += cp;
      }
    }
  }
  const base = d.lgrad([[0, lit], [0.35, fill], [1, '#1A120E']], 0, 0, 0.7, 1);
  const shadeDown = d.vgrad([[0, '#000000', 0], [1, '#000000', 0.5]], minY, bottom);
  // grass tufts along the lip of the rock
  let grass = '';
  for (let i = 0; i < top.length - 1; i++) {
    const p0 = top[i]!;
    const p1 = top[i + 1]!;
    if (Math.abs(p1[1] - p0[1]) > Math.abs(p1[0] - p0[0]) * 1.2) continue;
    for (let t = r() * 0.3; t < 1; t += 0.25 + r() * 0.35) {
      const gx = lerp(p0[0], p1[0], t);
      const gy = lerp(p0[1], p1[1], t) + 1.5;
      let blades = '';
      const nb = 4 + Math.floor(r() * 4);
      for (let k = 0; k < nb; k++) {
        const hh = 4 + r() * 6;
        const lean = (r() - 0.5) * 6;
        blades += `M${n(gx + (k - nb / 2) * 1.2)} ${n(gy)}q${n(lean * 0.3)} ${n(-hh * 0.6)} ${n(lean)} ${n(-hh)}`;
      }
      grass += blades;
    }
  }
  return (
    `<path d="${sil}" fill="${base}"/>` +
    `<g clip-path="url(#${clipId})"><g filter="${d.blur(0.5)}">${planes}</g>` +
    `<path d="${cracks}" fill="none" stroke="#120A06" stroke-width="1.2" opacity="0.6" stroke-linejoin="round"/>` +
    `<path d="${sil}" fill="${shadeDown}"/></g>` +
    // the sunlit rim along the top, a soft dark contour below it
    `<path d="${smooth(top, false, 0.6)}" fill="none" stroke="#FFD8A0" stroke-width="2" opacity="0.5" transform="translate(0 1.2)" filter="${d.blur(0.6)}"/>` +
    `<path d="${sil}" fill="none" stroke="#140C08" stroke-width="1.2" stroke-opacity="0.55"/>` +
    `<path d="${grass}" fill="none" stroke="#3E5A22" stroke-width="1.3" stroke-linecap="round"/>` +
    `<path d="${grass}" fill="none" stroke="#9AB84A" stroke-width="0.5" stroke-linecap="round" opacity="0.7" transform="translate(-0.4 -0.4)"/>`
  );
};

/** scalloped closed crown (tree canopy, bush) */
export const scallop = (r: RNG, cx: number, cy: number, rx: number, ry: number, bumps: number) => {
  const pts: Pt[] = [];
  for (let i = 0; i < bumps; i++) {
    const a = Math.PI + (i / bumps) * Math.PI * 2;
    const k = 1 + (r() - 0.5) * 0.12;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  let p = `M${n(pts[0]![0])} ${n(pts[0]![1])}`;
  for (let i = 1; i <= bumps; i++) {
    const a = pts[i - 1]!;
    const b = pts[i % bumps]!;
    const rr = (Math.hypot(b[0] - a[0], b[1] - a[1]) / 2) * 1.08;
    p += `A${n(rr)} ${n(rr)} 0 0 1 ${n(b[0])} ${n(b[1])}`;
  }
  return p + 'Z';
};

export type TreeKind = 'mango' | 'ashoka' | 'palm' | 'pine' | 'banyan' | 'bare' | 'kadamba';

/** folk tree; (x, y) = foot of the trunk; s = scale (1 ≈ 90 px tall) */
export const tree = (d: Defs, seed: number, x: number, y: number, s: number, kind: TreeKind, o: { sway?: boolean; fruit?: string; dark?: boolean } = {}) => {
  const r = rng(seed);
  const trunkFill = '#6B4226';
  let out = '';
  if (kind === 'palm') {
    const top: Pt = [x + 18 * s, y - 92 * s];
    const trunk = smooth([
      [x - 4 * s, y],
      [x + 2 * s, y - 40 * s],
      [x + 12 * s, y - 75 * s],
      top,
    ]);
    out += `<path d="${trunk}" fill="none" ${ink(9 * s + 3)}/><path d="${trunk}" fill="none" stroke="#8A5A32" stroke-width="${n(9 * s)}" stroke-linecap="round"/>`;
    let rings = '';
    for (let i = 1; i < 9; i++) {
      const t = i / 9;
      const px = lerp(x - 2 * s, top[0], t * t * 0.9 + t * 0.1);
      const py = lerp(y, top[1], t);
      rings += `M${n(px - 4 * s)} ${n(py)}q${n(4 * s)} ${n(2 * s)} ${n(8 * s)} 0`;
    }
    out += `<path d="${rings}" fill="none" ${ink(1.3)}/>`;
    let fronds = '';
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI + (i / 8) * Math.PI + (r() - 0.5) * 0.2;
      const len = (38 + r() * 14) * s;
      const ex = top[0] + Math.cos(a) * len;
      const ey = top[1] + Math.sin(a) * len * 0.55 + len * 0.35;
      const mx = top[0] + Math.cos(a) * len * 0.5;
      const my = top[1] + Math.sin(a) * len * 0.5 - 6 * s;
      fronds += `<path d="M${n(top[0])} ${n(top[1])}Q${n(mx)} ${n(my - 6 * s)} ${n(ex)} ${n(ey)}Q${n(mx)} ${n(my + 6 * s)} ${n(top[0])} ${n(top[1])}Z" fill="${i % 2 ? C.leaf : C.deepLeaf}" ${ink(1.8)}/>`;
      fronds += `<path d="M${n(top[0])} ${n(top[1])}Q${n(mx)} ${n(my)} ${n(ex)} ${n(ey)}" fill="none" stroke="${C.moss}" stroke-width="1"/>`;
    }
    out += fronds + `<circle cx="${n(top[0])}" cy="${n(top[1] + 4 * s)}" r="${n(4 * s)}" fill="#8A5A32" ${ink(1.5)}/>`;
  } else if (kind === 'pine') {
    out += `<path d="M${n(x - 3 * s)} ${n(y)}L${n(x - 2 * s)} ${n(y - 20 * s)}L${n(x + 2 * s)} ${n(y - 20 * s)}L${n(x + 3 * s)} ${n(y)}Z" fill="${trunkFill}" ${ink(2)}/>`;
    for (let i = 0; i < 4; i++) {
      const ty = y - 14 * s - i * 18 * s;
      const w = (30 - i * 6) * s;
      out += `<path d="M${n(x - w)} ${n(ty)}Q${n(x - w * 0.3)} ${n(ty - 8 * s)} ${n(x)} ${n(ty - 26 * s)}Q${n(x + w * 0.3)} ${n(ty - 8 * s)} ${n(x + w)} ${n(ty)}Q${n(x)} ${n(ty - 5 * s)} ${n(x - w)} ${n(ty)}Z" fill="${o.dark ? '#1B3A22' : C.deepLeaf}" ${ink(2)}/>`;
      out += `<path d="M${n(x - w * 0.6)} ${n(ty - 3 * s)}Q${n(x)} ${n(ty - 7 * s)} ${n(x + w * 0.6)} ${n(ty - 3 * s)}" fill="none" stroke="${C.cream}" stroke-width="1.2" opacity="0.6"/>`;
    }
  } else if (kind === 'bare') {
    const br = (x0: number, y0: number, a: number, len: number, depth: number): string => {
      const x1 = x0 + Math.cos(a) * len;
      const y1 = y0 + Math.sin(a) * len;
      let p = `M${n(x0)} ${n(y0)}L${n(x1)} ${n(y1)}`;
      if (depth > 0) {
        p += br(x1, y1, a - 0.45 - r() * 0.2, len * 0.68, depth - 1);
        p += br(x1, y1, a + 0.4 + r() * 0.2, len * 0.62, depth - 1);
      }
      return p;
    };
    const p = br(x, y, -Math.PI / 2, 34 * s, 3);
    out += `<path d="${p}" fill="none" ${ink(5 * s + 2.4)}/><path d="${p}" fill="none" stroke="#6B4A32" stroke-width="${n(5 * s)}" stroke-linecap="round"/>`;
  } else {
    // broad-leaf trees: trunk with forked branches + scalloped crown
    const tall = kind === 'ashoka';
    const ch = (tall ? 70 : 52) * s;
    const trunk = `M${n(x - 7 * s)} ${n(y)}Q${n(x - 3 * s)} ${n(y - 18 * s)} ${n(x - 4 * s)} ${n(y - ch * 0.62)}L${n(x - 16 * s)} ${n(y - ch * 0.9)}L${n(x - 11 * s)} ${n(y - ch * 0.93)}L${n(x)} ${n(y - ch * 0.72)}L${n(x + 12 * s)} ${n(y - ch * 0.95)}L${n(x + 16 * s)} ${n(y - ch * 0.9)}L${n(x + 5 * s)} ${n(y - ch * 0.6)}Q${n(x + 4 * s)} ${n(y - 18 * s)} ${n(x + 8 * s)} ${n(y)}Z`;
    out += `<path d="${trunk}" fill="${d.lgrad([[0, '#2A1A10'], [0.45, '#6A4630'], [0.7, '#8A6446'], [1, '#3A2414']], 0, 0, 1, 0)}" ${ink(1.6)}/>`;
    out += `<path d="M${n(x - 1 * s)} ${n(y - 6 * s)}q${n(1.5 * s)} ${n(-12 * s)} 0 ${n(-24 * s)}" fill="none" stroke="#3F2414" stroke-width="1.4"/>`;
    const cx = x;
    const cy = y - ch - (tall ? 26 : 16) * s;
    const rx = (tall ? 30 : 46) * s;
    const ry = (tall ? 52 : 34) * s;
    // the crown: overlapping leaf clusters, each lit from above-left, the
    // inner ones in shade; a soft dark mass behind them for depth
    const dark = o.dark ?? false;
    const [c0, c1, c2] = dark ? ['#0C1E14', '#1E3E26', '#4A7A44'] : ['#173A1C', '#3A6E30', '#9AC456'];
    const cluster = d.rgrad([[0, c2], [0.45, c1], [1, c0]], 0.36, 0.3, 0.78);
    out += `<ellipse cx="${n(cx)}" cy="${n(cy + ry * 0.08)}" rx="${n(rx * 0.95)}" ry="${n(ry * 0.9)}" fill="${c0}" filter="${d.blur(Math.max(0.6, 2.4 * s))}"/>`;
    const blobs: [number, number, number][] = [];
    const count = tall ? 16 : 15;
    for (let i = 0; i < count; i++) {
      const a = r() * Math.PI * 2;
      const k = Math.sqrt(r()) * 0.72;
      blobs.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k, (0.3 + r() * 0.16) * Math.min(rx, ry * 0.9)]);
    }
    blobs.sort((p1, p2) => p1[1] - p2[1]);
    let leaves = '';
    for (const [bx, by, br] of blobs) {
      leaves += `<path d="${scallop(r, bx, by, br, br * 0.86, 8)}" fill="${cluster}" stroke="${c0}" stroke-width="${n(0.5 + s * 0.4)}" stroke-opacity="0.6"/>`;
      leaves += `<path d="M${n(bx - br * 0.5)} ${n(by - br * 0.2)}q${n(br * 0.2)} ${n(-br * 0.3)} ${n(br * 0.5)} ${n(-br * 0.35)}" fill="none" stroke="${c2}" stroke-width="${n(0.6 + s * 0.5)}" opacity="0.5" stroke-linecap="round"/>`;
    }
    out += leaves;
    // shade pooled in the lower crown
    out += `<ellipse cx="${n(cx + rx * 0.1)}" cy="${n(cy + ry * 0.55)}" rx="${n(rx * 0.8)}" ry="${n(ry * 0.35)}" fill="${c0}" opacity="0.45" filter="${d.blur(Math.max(0.6, 3 * s))}"/>`;
    const fruitColor = o.fruit ?? (kind === 'mango' ? C.turm : kind === 'ashoka' ? C.verm : kind === 'kadamba' ? '#F1C14A' : '');
    if (fruitColor) {
      let fr = '';
      const count = kind === 'ashoka' ? 11 : 7;
      for (let i = 0; i < count; i++) {
        const a = r() * Math.PI * 2;
        const k = Math.sqrt(r()) * 0.75;
        const fx = cx + Math.cos(a) * rx * k;
        const fy = cy + Math.sin(a) * ry * k;
        if (kind === 'ashoka') {
          // ashoka blossom: a cluster of small orange-red flowers
          fr += `<g transform="translate(${n(fx)} ${n(fy)})"><circle r="${n(2.6 * s + 0.8)}" fill="#E8501E" opacity="0.5" filter="${d.blur(0.8 * s + 0.3)}"/>${[0, 1, 2, 3].map((q) => `<circle cx="${n(Math.cos(q * 1.6) * 1.6 * s)}" cy="${n(Math.sin(q * 1.6) * 1.6 * s)}" r="${n(1.1 * s + 0.3)}" fill="${q % 2 ? '#F07A1E' : '#D8341E'}"/>`).join('')}<circle r="${n(0.7 * s + 0.2)}" fill="#FFD24A"/></g>`;
        } else if (kind === 'kadamba') {
          fr += `<circle cx="${n(fx)}" cy="${n(fy)}" r="${n(4 * s + 1)}" fill="${fruitColor}" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="0.81" stroke-dasharray="1.5 1.5"/>`;
        } else {
          fr += `<path d="M${n(fx)} ${n(fy - 4 * s)}q${n(5 * s)} ${n(1 * s)} ${n(4 * s)} ${n(7 * s)}q${n(-1 * s)} ${n(4 * s)} ${n(-5 * s)} ${n(2 * s)}q${n(-3 * s)} ${n(-3 * s)} ${n(1 * s)} ${n(-9 * s)}Z" fill="${fruitColor}" ${ink(1.3)}/><path d="M${n(fx - 1 * s)} ${n(fy - 1.5 * s)}l${n(1 * s)} ${n(-1.5 * s)}" stroke="${C.cream}" stroke-width="1"/>`;
        }
      }
      out += fr;
    }
  }
  return o.sway === false ? `<g>${out}</g>` : `<g ${anim('hl-sway', 5 + r() * 3, r() * 5)}>${out}</g>`;
};

/** grass tufts along a line */
export const grass = (seed: number, x0: number, x1: number, y: number, color: string = C.deepLeaf, h = 10, step = 14) => {
  const r = rng(seed);
  let p = '';
  for (let x = x0; x < x1; x += step * (0.6 + r() * 0.8)) {
    const hh = h * (0.6 + r() * 0.6);
    p += `M${n(x - 3)} ${n(y)}q${n(-1)} ${n(-hh * 0.6)} ${n(-4)} ${n(-hh)}M${n(x)} ${n(y)}q${n(1)} ${n(-hh * 0.7)} ${n(0)} ${n(-hh * 1.2)}M${n(x + 3)} ${n(y)}q${n(1)} ${n(-hh * 0.6)} ${n(4)} ${n(-hh)}`;
  }
  return `<path d="${p}" fill="none" ${ink(1.8, color)}/>`;
};

/** lotus blossom with pad. (x, y) = water line */
export const lotus = (x: number, y: number, s: number, petal: string = '#E7837A', open = 1) => {
  let pet = '';
  const angles = [-60, -30, 0, 30, 60];
  for (const a of angles) {
    const k = Math.abs(a) / 60;
    const len = (16 - k * 3) * s * (0.8 + open * 0.2);
    pet += `<path d="M0 0Q${n(-6 * s)} ${n(-len * 0.55)} 0 ${n(-len)}Q${n(6 * s)} ${n(-len * 0.55)} 0 0Z" transform="rotate(${a * (0.6 + open * 0.4)})" fill="${k > 0.6 ? petal : '#F6C0B2'}" ${ink(1.6)}/>`;
  }
  return (
    `<g transform="translate(${n(x)} ${n(y)})">` +
    `<ellipse cx="${n(-10 * s)}" cy="${n(2 * s)}" rx="${n(14 * s)}" ry="${n(4 * s)}" fill="${C.leaf}" ${ink(1.6)}/>` +
    pet +
    `<circle cy="${n(-3 * s)}" r="${n(2.6 * s)}" fill="${C.turm}" ${ink(1.2)}/></g>`
  );
};

/** sacred rock seat / ledge (flat-topped boulder) */
export const ledge = (x: number, y: number, w: number, h: number, fill: string = C.stone) =>
  `<path d="M${n(x)} ${n(y + h)}Q${n(x - 4)} ${n(y + 2)} ${n(x + 8)} ${n(y)}L${n(x + w - 8)} ${n(y)}Q${n(x + w + 4)} ${n(y + 2)} ${n(x + w)} ${n(y + h)}Z" fill="${fill}" ${ink(2.6)}/>` +
  `<path d="M${n(x + 10)} ${n(y + 5)}H${n(x + w - 10)}" stroke="${C.cream}" stroke-width="1.3" opacity="0.5"/>`;
