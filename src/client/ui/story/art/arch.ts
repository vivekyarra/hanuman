// Architecture & fire: Lanka's golden domes, the city gate, Kishkindha's
// walls, an ashram hut, the sacred fire, lamps, banners and camp tents.
import { anim, beads, C, Defs, glow, ink, n, rng } from './core';

/** layered flame with flicker; (x, y) = base centre */
export const flame = (d: Defs, x: number, y: number, s: number, o: { glowOn?: boolean; seed?: number } = {}) => {
  const r = rng(o.seed ?? Math.round(x * 7 + y));
  const lick = (k: number, fill: string) =>
    `<path d="M${n(-12 * k)} 0Q${n(-16 * k)} ${n(-14 * k)} ${n(-6 * k)} ${n(-24 * k)}Q${n(-8 * k)} ${n(-14 * k)} ${n(-1 * k)} ${n(-12 * k)}Q${n(-4 * k)} ${n(-28 * k)} ${n(4 * k)} ${n(-40 * k)}Q${n(4 * k)} ${n(-24 * k)} ${n(10 * k)} ${n(-20 * k)}Q${n(12 * k)} ${n(-28 * k)} ${n(10 * k)} ${n(-32 * k)}Q${n(20 * k)} ${n(-18 * k)} ${n(12 * k)} 0Z" fill="${fill}" ${ink(k > 0.7 ? 2.2 : 1.2, k > 0.7 ? C.ink : fill)}/>`;
  return (
    `<g transform="translate(${n(x)} ${n(y)}) scale(${n(s)})">` +
    (o.glowOn === false ? '' : glow(d, 0, -16, 60, '#FF9A3A', 0.55, anim('hl-pulse', 1.6 + r()))) +
    `<g ${anim('hl-flicker', 0.9 + r() * 0.6, r())}>${lick(1, C.verm)}${lick(0.72, C.turm)}${lick(0.42, '#FFF2C0')}</g></g>`
  );
};

/** clay diya lamp */
export const lamp = (d: Defs, x: number, y: number, s: number) =>
  `<g transform="translate(${n(x)} ${n(y)}) scale(${n(s)})">` +
  glow(d, 0, -12, 40, '#FFC060', 0.6, anim('hl-pulse', 2)) +
  `<path d="M-12 -4Q0 8 12 -4Q14 -8 8 -8H-8Q-14 -8 -12 -4Z" fill="#A0522D" ${ink(1.8)}/>` +
  `<g ${anim('hl-flicker', 0.8)}><path d="M0 -8Q-5 -14 0 -24Q5 -14 0 -8Z" fill="${C.turm}" ${ink(1.2)}/><path d="M0 -10Q-2 -13 0 -17Q2 -13 0 -10Z" fill="#FFF2C0"/></g></g>`;

/** yajna fire altar — stepped square kund with fire */
export const altar = (d: Defs, x: number, y: number, s: number) =>
  `<g transform="translate(${n(x)} ${n(y)}) scale(${n(s)})">` +
  glow(d, 0, -40, 120, '#FF8A2A', 0.5, anim('hl-pulse', 2.2)) +
  `<path d="M-40 0H40L34 -10H-34Z" fill="${C.verm}" ${ink(2.4)}/><path d="M-32 -10H32L27 -20H-27Z" fill="${C.cream}" ${ink(2.4)}/>` +
  `<path d="M-24 -20H24L20 -28H-20Z" fill="${C.verm}" ${ink(2.2)}/>` +
  beads([[-30, -15], [30, -15]], 6, 1.4, C.verm) +
  `<path d="M-14 -28l28 -6M-14 -34l28 6" ${ink(3, '#6B4226')}/>` +
  flame(d, 0, -28, 1.3, { glowOn: false, seed: 3 }) +
  `</g>`;

/** onion dome with finial */
const dome = (x: number, y: number, w: number, fill: string) => {
  const h = w * 1.15;
  return (
    `<path d="M${n(x - w / 2)} ${n(y)}C${n(x - w * 0.62)} ${n(y - h * 0.45)} ${n(x - w * 0.18)} ${n(y - h * 0.62)} ${n(x)} ${n(y - h)}C${n(x + w * 0.18)} ${n(y - h * 0.62)} ${n(x + w * 0.62)} ${n(y - h * 0.45)} ${n(x + w / 2)} ${n(y)}Z" fill="${fill}" ${ink(2.2)}/>` +
    `<path d="M${n(x - w * 0.22)} ${n(y - h * 0.12)}C${n(x - w * 0.26)} ${n(y - h * 0.45)} ${n(x - w * 0.08)} ${n(y - h * 0.62)} ${n(x)} ${n(y - h * 0.86)}" fill="none" stroke="#FFF2C0" stroke-width="1.4" opacity="0.6"/>` +
    `<path d="M${n(x)} ${n(y - h)}v${n(-w * 0.35)}" ${ink(1.8)}/><circle cx="${n(x)}" cy="${n(y - h - w * 0.38)}" r="${n(w * 0.08 + 1)}" fill="${C.gold}" ${ink(1.2)}/>`
  );
};

/** pennant waving */
const flag = (x: number, y: number, s: number, color: string) =>
  `<path d="M${n(x)} ${n(y)}v${n(-16 * s)}" ${ink(1.6)}/><path d="M${n(x)} ${n(y - 16 * s)}q${n(8 * s)} ${n(2 * s)} ${n(14 * s)} ${n(4 * s)}l${n(-6 * s)} ${n(2 * s)}l${n(6 * s)} ${n(2 * s)}q${n(-8 * s)} ${n(0)} ${n(-14 * s)} ${n(-1 * s)}Z" fill="${color}" ${ink(1.2)} ${anim('hl-sway', 1.4 + s)}/>`;

type LankaOpts = { night?: boolean; burning?: boolean; scale?: number; tone?: 'gold' | 'dark' };

/** Lanka's skyline of golden towers and domes; (baseY) = street line */
export const lanka = (d: Defs, seed: number, baseY: number, o: LankaOpts = {}) => {
  const r = rng(seed);
  const s = o.scale ?? 1;
  const night = !!o.night;
  const dark = o.tone === 'dark';
  const gold = d.lgrad([[0, '#FFE69A'], [0.35, '#E8B444'], [0.75, '#A8741E'], [1, '#5A3A10']], 0, 0, 1, 0.3);
  // stone walls lit from the left, darker toward the street
  const [w0, w1, w2] = night ? (dark ? ['#1E1410', '#4A3424', '#2A1C14'] : ['#2E2016', '#7A5A36', '#3E2C1C']) : ['#8A6232', '#E8C07A', '#A8783E'];
  const wall = d.lgrad([[0, w1], [0.55, w2], [1, w0]], 0, 0, 1, 0);
  const shadeUp = d.vgrad([[0, '#000000', 0], [1, '#000000', night ? 0.45 : 0.25]], baseY - 140 * s, baseY);
  let out = '';
  let lit = '';
  let x = -20;
  let minTop = baseY;
  while (x < 420) {
    const w = (34 + r() * 30) * s;
    const h = (50 + r() * 90) * s;
    const top = baseY - h;
    minTop = Math.min(minTop, top - w);
    out += `<path d="M${n(x)} ${n(baseY)}V${n(top)}H${n(x + w)}V${n(baseY)}Z" fill="${wall}" stroke="#140C08" stroke-width="${n(0.8 * s + 0.3)}" stroke-opacity="0.6"/>`;
    // storey ledges and a carved cornice
    for (let ly = top + 26 * s; ly < baseY - 6 * s; ly += 26 * s) out += `<path d="M${n(x)} ${n(ly - 2 * s)}H${n(x + w)}" stroke="${night ? '#1A100A' : '#7A5426'}" stroke-width="${n(1.2 * s)}" opacity="0.6"/><path d="M${n(x)} ${n(ly - 3.2 * s)}H${n(x + w * 0.55)}" stroke="${night ? '#9A7A4A' : '#FFE6B0'}" stroke-width="${n(0.6 * s)}" opacity="0.5"/>`;
    out += `<path d="M${n(x - 3 * s)} ${n(top)}H${n(x + w + 3 * s)}V${n(top + 6 * s)}H${n(x - 3 * s)}Z" fill="${d.lgrad([[0, '#E8503A'], [1, '#6A140E']], 0, 0, 0, 1)}"/>`;
    out += `<path d="M${n(x)} ${n(top)}V${n(baseY)}" stroke="${night ? '#C8A060' : '#FFF0C8'}" stroke-width="${n(1.2 * s)}" opacity="0.35"/>`;
    // arched windows, warm-lit from within at night
    const cols = Math.max(1, Math.floor(w / (12 * s)));
    for (let row = 0; row < Math.floor(h / (26 * s)); row++) {
      for (let c = 0; c < cols; c++) {
        const wx = x + (w / cols) * (c + 0.5);
        const wy = top + 14 * s + row * 26 * s;
        const on = night && r() < 0.6;
        const win = `M${n(wx - 3.2 * s)} ${n(wy + 10 * s)}V${n(wy + 3 * s)}Q${n(wx)} ${n(wy - 3 * s)} ${n(wx + 3.2 * s)} ${n(wy + 3 * s)}V${n(wy + 10 * s)}Z`;
        if (on) {
          out += `<path d="${win}" fill="${d.vgrad([[0, '#FFE6A0'], [1, '#E8841E']], wy - 3 * s, wy + 10 * s)}" ${anim('hl-breathe', 2 + r() * 3, r() * 3)}/>`;
          lit += `<path d="${win}" fill="#FFB040"/>`;
        } else out += `<path d="${win}" fill="${night ? '#120C14' : '#3A4A6A'}"/><path d="M${n(wx - 3.2 * s)} ${n(wy + 3 * s)}Q${n(wx)} ${n(wy - 3 * s)} ${n(wx + 3.2 * s)} ${n(wy + 3 * s)}" fill="none" stroke="${night ? '#7A5A36' : '#FFF0C8'}" stroke-width="${n(0.6 * s)}" opacity="0.6"/>`;
      }
    }
    out += `<path d="M${n(x)} ${n(baseY)}V${n(top + 6 * s)}H${n(x + w)}V${n(baseY)}Z" fill="${shadeUp}"/>`;
    // golden domes
    const dc = w > 50 * s ? 3 : 1;
    if (dc === 3) out += dome(x + w * 0.2, top, w * 0.26, gold) + dome(x + w * 0.8, top, w * 0.26, gold) + dome(x + w / 2, top, w * 0.48, gold);
    else out += dome(x + w / 2, top, w * 0.7, gold);
    if (r() < 0.5) out += flag(x + w / 2, top - w * 0.9, s, C.verm);
    if (o.burning && r() < 0.75) out += flame(d, x + w * (0.3 + r() * 0.4), top + 4, (0.9 + r() * 0.8) * s, { seed: Math.round(x) });
    x += w + (4 + r() * 10) * s;
  }
  // the light spilling from lit windows
  if (lit) out += `<g opacity="0.75" filter="${d.blur(3 * s + 1)}">${lit}</g>`;
  // the outer wall: dressed stone, crenellated, a vermilion string course
  let cren = `M-30 ${n(baseY)}`;
  for (let cx = -30; cx < 440; cx += 14) cren += `V${n(baseY - 10)}H${n(cx + 7)}V${n(baseY - 4)}H${n(cx + 14)}`;
  cren += `V${n(baseY + 900)}H-30Z`;
  out += `<path d="${cren}" fill="${d.vgrad([[0, night ? '#6A4A2A' : '#D8A85A'], [0.04, night ? '#3E2A18' : '#A8783E'], [0.2, night ? '#24180E' : '#7A5426']], baseY - 10, baseY + 200)}" stroke="#140C08" stroke-width="0.8" stroke-opacity="0.6"/>`;
  out += `<path d="M-30 ${n(baseY + 8)}H440" stroke="#9A2A1A" stroke-width="3"/>`;
  out += beads([[-30, baseY + 15], [440, baseY + 15]], 12, 1.4, night ? '#C8962E' : C.gold);
  // atmospheric perspective: a smaller (farther) city sinks into blue haze
  const far = Math.max(0, Math.min(0.6, (1.05 - s) * 1.1));
  if (far > 0.02) {
    const hz = night ? (dark ? '#3A1E2A' : '#2A3A6A') : '#B8C8E0';
    out += `<rect x="-40" y="${n(minTop - 10)}" width="480" height="${n(baseY - minTop + 40)}" fill="${d.vgrad([[0, hz, far * 0.6], [1, hz, far]], minTop - 10, baseY + 30)}"/>`;
  }
  return out;
};

/** the great gate of Lanka (torana) — (x, y) = ground centre */
export const gate = (d: Defs, x: number, y: number, s: number, open = false) =>
  `<g transform="translate(${n(x)} ${n(y)}) scale(${n(s)})">` +
  `<path d="M-90 0V-120H-60V-150H60V-120H90V0Z" fill="${d.lgrad([[0, '#6A4A1E'], [0.3, '#D9A93B'], [0.55, '#F0CC70'], [0.8, '#B8862A'], [1, '#4A3010']], 0, 0, 1, 0)}" ${ink(2)}/>` +
  `<path d="M-90 -20H90M-90 -60H90M-90 -100H90M-60 -138H60" stroke="#4A3010" stroke-width="1.2" opacity="0.5"/><path d="M-90 0V-120H-60V-150H60V-120H90V0Z" fill="${d.vgrad([[0, '#000000', 0], [1, '#000000', 0.45]], -150, 0)}"/>` +
  `<path d="M-50 0V-80Q-50 -126 0 -132Q50 -126 50 -80V0Z" fill="${open ? '#FFD27A' : '#3A1E12'}" ${ink(3)}/>` +
  (open ? glow(d, 0, -60, 90, '#FFE0A0', 0.6) : `<path d="M0 -132V0" ${ink(2)}/>${beads([[-36, -90], [-36, -10]], 12, 2.4, C.gold)}${beads([[36, -90], [36, -10]], 12, 2.4, C.gold)}`) +
  `<path d="M-96 -120H96" ${ink(6)}/><path d="M-96 -120H96" stroke="${C.verm}" stroke-width="3"/>` +
  `<path d="M-60 -150Q0 -196 60 -150Z" fill="${C.gold}" ${ink(2.6)}/>` +
  `<circle cy="-162" r="10" fill="${C.verm}" ${ink(2)}/><circle cy="-162" r="4" fill="${C.turm}"/>` +
  `<path d="M-90 -40H-50M50 -40H90M-90 -80H-56M56 -80H90" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="1.03" opacity="0.6"/>` +
  flag(-75, -150, 1.4, C.verm) +
  flag(75, -150, 1.4, C.verm) +
  `</g>`;

/** Kishkindha: stone walls cut into the hills, with watchtowers */
export const fort = (d: Defs, seed: number, baseY: number, h: number) => {
  const r = rng(seed);
  const stone = d.lgrad([
    [0, '#B89A72'],
    [1, '#8A6A4A'],
  ]);
  let out = `<path d="M-30 ${n(baseY)}V${n(baseY - h)}H440V${n(baseY)}V${n(baseY + 900)}H-30Z" fill="${stone}" ${ink(2.6)}/>`;
  // masonry courses
  let m = '';
  for (let y = baseY - h + 12; y < baseY; y += 12) {
    m += `M-30 ${n(y)}H440`;
    for (let x = -30 + (((y / 12) | 0) % 2) * 14; x < 440; x += 28) m += `M${n(x)} ${n(y)}v-12`;
  }
  out += `<path d="${m}" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="0.81" opacity="0.45"/>`;
  // towers
  for (const tx of [40, 200, 360]) {
    const th = h + 40 + r() * 20;
    out += `<path d="M${tx - 24} ${n(baseY)}V${n(baseY - th)}H${tx + 24}V${n(baseY)}Z" fill="${stone}" ${ink(2.6)}/>`;
    out += `<path d="M${tx - 30} ${n(baseY - th)}H${tx + 30}L${tx + 22} ${n(baseY - th - 10)}H${tx - 22}Z" fill="${C.verm}" ${ink(2)}/>`;
    out += `<path d="M${tx - 22} ${n(baseY - th - 10)}Q${tx} ${n(baseY - th - 40)} ${tx + 22} ${n(baseY - th - 10)}Z" fill="${C.gold}" ${ink(2)}/>`;
    out += `<path d="M${tx - 6} ${n(baseY - th + 30)}v-10q6 -8 12 0v10z" fill="${C.ink}"/>`;
    out += flag(tx, baseY - th - 36, 1.1, C.leaf);
  }
  let cren = '';
  for (let x = -30; x < 440; x += 16) cren += `M${x} ${n(baseY - h)}v-8h8v8`;
  out += `<path d="${cren}" fill="#A88A62" ${ink(2)}/>`;
  return out;
};

/** thatched ashram hut; (x, y) = ground centre */
export const hut = (d: Defs, x: number, y: number, s: number) =>
  `<g transform="translate(${n(x)} ${n(y)}) scale(${n(s)})">` +
  `<path d="M-30 0V-30H30V0Z" fill="${d.hatch('#D9B47A', '#B08A52', 5, 1.4, 90)}" ${ink(2.4)}/>` +
  `<path d="M-8 0V-20Q0 -26 8 -20V0Z" fill="${C.ink}"/>` +
  `<path d="M-42 -26Q0 -78 42 -26Q0 -36 -42 -26Z" fill="${d.hatch('#C8A050', '#8A6A30', 4, 1.4, 70)}" ${ink(2.6)}/>` +
  `<path d="M-38 -28Q0 -38 38 -28" fill="none" stroke="${C.verm}" stroke-width="2.4"/>` +
  `<path d="M0 -60v-8" ${ink(2.2)}/><circle cy="-70" r="3" fill="${C.verm}" ${ink(1.2)}/>` +
  `</g>`;

/** army camp tent with banner */
export const tent = (x: number, y: number, s: number, color: string = C.verm) =>
  `<g transform="translate(${n(x)} ${n(y)}) scale(${n(s)})">` +
  `<path d="M-24 0L0 -30L24 0Z" fill="${color}" ${ink(2.2)}/><path d="M0 -30L-6 0H6Z" fill="${C.ink}" opacity="0.7"/>` +
  `<path d="M-18 -6L0 -26L18 -6" fill="none" stroke="${C.cream}" stroke-width="1.4" stroke-dasharray="2 3"/>` +
  flag(0, -30, 1, C.turm) +
  `</g>`;
