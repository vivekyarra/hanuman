// Creatures and sacred objects: Airavata, Sampati, Surasa, Simhika, the
// Vajra, the boon-seals, Rama's ring, serpent-arrows and the herb mountain.
import { anim, beads, C, Defs, glow, ink, n, rng, smooth, type Pt } from './core';
import { noble } from './figures';
import { mountains } from './land';

const thick = (dPath: string, w: number, color: string, outline = 2.6) =>
  `<path d="${dPath}" fill="none" stroke="${C.ink}" stroke-width="${n(w + outline * 2)}" stroke-linecap="round" stroke-linejoin="round"/><path d="${dPath}" fill="none" stroke="${color}" stroke-width="${n(w)}" stroke-linecap="round" stroke-linejoin="round"/>`;

/** Vajra — Indra's double-ended diamond thunderbolt. */
export const vajra = (d: Defs, x: number, y: number, s: number, rot = 0, glowOn = true) => {
  const end = (k: 1 | -1) => {
    const prongs = [-1, -0.5, 0, 0.5, 1]
      .map((t) => `M0 ${k * 6}C${n(t * 9)} ${k * 12} ${n(t * 9)} ${k * 20} ${n(t * 2)} ${k * 26}`)
      .join('');
    return `<path d="${prongs}" fill="none" ${ink(4.6)}/><path d="${prongs}" fill="none" stroke="${C.gold}" stroke-width="2.2" stroke-linecap="round"/>` + `<ellipse cy="${k * 6}" rx="6" ry="3" fill="${C.gold}" ${ink(1.6)}/>`;
  };
  return (
    `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(rot)}) scale(${n(s)})">` +
    (glowOn ? glow(d, 0, 0, 40, '#FFF0B0', 0.7, anim('hl-pulse', 2.4)) : '') +
    end(1) +
    end(-1) +
    `<circle r="4.6" fill="${C.verm}" ${ink(1.6)}/><path d="M0 -27v-4M0 27v4" ${ink(2, C.gold)}/></g>`
  );
};

/** Airavata, the white elephant of Indra; (x, y) = ground under its feet.
 *  Painted: pale hide lit from above, folds and wrinkles, a velvet caparison */
export const airavata = (d: Defs, x: number, y: number, s: number, o: { rider?: boolean; facing?: 1 | -1; vajraUp?: boolean } = {}) => {
  const hide = d.rgrad([[0, '#FFFDF6'], [0.45, '#EDE4D2'], [0.85, '#B8AA92'], [1, '#8A7C66']], 0.4, 0.25, 0.8);
  const hideBack = d.lgrad([[0, '#C8BCA6'], [1, '#8A7C66']], 0, 0, 0, 1);
  const edge = `stroke="#5A4E3E" stroke-width="1.1" stroke-opacity="0.7"`;
  const wr = (dd: string, op = 0.55) => `<path d="${dd}" fill="none" stroke="#7A6C58" stroke-width="0.9" stroke-linecap="round" opacity="${op}"/>`;
  const legShade = d.lgrad([[0, '#FFFBF0'], [0.4, '#DCD2BE'], [1, '#9A8C76']], 0, 0, 1, 0);
  let e = '';
  // back legs, in shadow
  e += `<path d="M-48 -34L-50 -2Q-42 2 -34 -2L-34 -34Z" fill="${hideBack}" ${edge}/><path d="M8 -34L8 -2Q16 2 24 -2L24 -34Z" fill="${hideBack}" ${edge}/>`;
  // tail
  e += `<path d="M-58 -58q-10 12 -6 30" fill="none" stroke="#8A7C66" stroke-width="2.2" stroke-linecap="round"/><path d="M-66 -30l2 8l4 -7z" fill="#3A2E22"/>`;
  // body
  const bodyPath = smooth([[-58, -36], [-62, -62], [-40, -86], [0, -90], [34, -84], [50, -66], [44, -36], [0, -30]], true);
  e += `<path d="${bodyPath}" fill="${hide}" ${edge}/>`;
  e += `<ellipse cx="-4" cy="-38" rx="50" ry="10" fill="#6A5C48" opacity="0.45" filter="${d.blur(4)}"/>`;
  e += wr('M-54 -50q4 8 2 14M-44 -40q8 4 16 2M38 -44q4 -4 4 -12');
  // caparison: crimson velvet with a gold embroidered border and tassels
  const velvet = d.lgrad([[0, '#E8463A'], [0.45, '#A8161E'], [1, '#5A0A10']], 0, 0, 0.3, 1);
  e += `<path d="M-46 -82Q-6 -96 34 -84L38 -48Q30 -42 22 -48Q14 -40 6 -48Q-2 -40 -10 -48Q-18 -40 -26 -48Q-34 -40 -42 -48Q-48 -44 -50 -50Z" fill="${velvet}" stroke="#3A0A0A" stroke-width="1" stroke-opacity="0.7"/>`;
  e += `<path d="M-30 -80Q-10 -64 -16 -52M6 -86Q14 -70 4 -52M24 -84Q32 -70 28 -54" fill="none" stroke="#3A060A" stroke-width="2" opacity="0.45" filter="${d.blur(1)}"/>`;
  e += `<path d="M-48 -54Q-6 -60 37 -54" fill="none" stroke="${d.lgrad([[0, '#FFE69A'], [0.5, '#C8922E'], [1, '#7A5018']], 0, 0, 1, 0)}" stroke-width="3.4"/><path d="M-48 -54Q-6 -60 37 -54" fill="none" stroke="#FFF4C8" stroke-width="0.6" stroke-dasharray="1.5 2.5" opacity="0.8"/>`;
  e += `<path d="M-20 -78q4 -6 8 0q-4 6 -8 0zM10 -80q4 -6 8 0q-4 6 -8 0z" fill="#E8B444" opacity="0.8"/>`;
  e += beads([[-42, -45], [-26, -45], [-10, -45], [6, -45], [22, -45]], 16, 2, '#E8B444');
  // front legs: columns with knee folds
  e += `<path d="M-30 -36L-30 -2Q-22 3 -14 -2L-14 -36Z" fill="${legShade}" ${edge}/><path d="M26 -40L28 -2Q36 3 44 -2L42 -44Z" fill="${legShade}" ${edge}/>`;
  e += wr('M-29 -22q7 2 14 0M-29 -18q7 2 14 0M27 -22q8 2 16 0M27 -18q8 2 16 0');
  e += `<path d="M-28 -4q3 -2 6 0M-22 -4q3 -2 6 0M30 -4q3 -2 6 0M36 -4q3 -2 6 0" fill="none" stroke="#7A6C58" stroke-width="0.9"/>`;
  e += `<path d="M-30 -12h16M28 -12h16" stroke="#C8922E" stroke-width="2.4"/>`;
  // head, ear, trunk, tusks
  e += `<path d="${smooth([[36, -80], [56, -94], [76, -86], [82, -64], [76, -46], [58, -40], [42, -48]], true)}" fill="${hide}" ${edge}/>`;
  const trunk = 'M76 -52C88 -36 90 -14 84 2C82 8 74 8 76 0';
  e += `<path d="${trunk}" fill="none" stroke="#6A5C48" stroke-width="11.4" stroke-linecap="round" opacity="0.7"/><path d="${trunk}" fill="none" stroke="${legShade}" stroke-width="10" stroke-linecap="round"/>`;
  e += wr('M78 -44q5 1 8 -1M81 -36q5 1 7 -1M84 -28q4 0 6 -2M86 -20q3 0 5 -2M86 -12q3 0 5 -2M85 -4q3 0 4 -2', 0.7);
  const tusk = d.lgrad([[0, '#FFFFFF'], [1, '#D8CCB0']], 0, 0, 0, 1);
  e += `<path d="M66 -46q16 4 26 -10q-10 16 -26 16z" fill="${tusk}" stroke="#7A6C58" stroke-width="0.8"/><path d="M60 -44q12 8 22 2q-10 10 -22 4z" fill="${tusk}" stroke="#7A6C58" stroke-width="0.8"/>`;
  e += `<path d="M44 -82Q24 -84 26 -62Q28 -44 46 -48Q40 -64 44 -82Z" fill="${d.rgrad([[0, '#F4ECDC'], [0.7, '#D8CCB4'], [1, '#A89A82']], 0.6, 0.4, 0.7)}" ${edge}/><path d="M40 -76Q30 -74 32 -62Q34 -54 42 -54" fill="none" stroke="#E2A08C" stroke-width="2.4" opacity="0.6"/>`;
  e += wr('M30 -70q4 2 6 8M33 -58q4 0 6 -4');
  // forehead jewel plate
  e += `<path d="M58 -92Q70 -90 76 -78L68 -70Q62 -80 54 -82Z" fill="${d.lgrad([[0, '#FFE69A'], [0.5, '#D8A040'], [1, '#7A5018']], 0, 0, 1, 1)}" stroke="#5A3A10" stroke-width="0.8"/><circle cx="66" cy="-80" r="2.4" fill="#C81E1E"/>`;
  // eye: small, wise, in a fold of skin
  e += `<path d="M63 -66q5 -4 10 0q-5 3 -10 0z" fill="#3A2A1E"/><circle cx="69" cy="-66.4" r="0.6" fill="#FFFFFF"/>`;
  e += wr('M61 -70q6 -5 13 -2M62 -62q5 2 10 0', 0.7);
  let rider = '';
  if (o.rider !== false) {
    rider += `<path d="M-30 -88Q-10 -98 14 -90L12 -84Q-10 -90 -28 -82Z" fill="${C.gold}" ${ink(2)}/>`; // howdah seat
    rider += noble(d, 'indra', { x: -8, y: -86, s: 0.62, pose: 'bless' });
    rider += o.vajraUp === false ? '' : vajra(d, 4, -142, 0.5, 20);
  }
  const f = o.facing ?? 1;
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${n(s * f)} ${n(s)})">${e}${rider}</g>`;
};

/** Sampati — the old vulture, wings singed long ago by the sun. Facing left. */
export const vulture = (d: Defs, x: number, y: number, s: number) => {
  let v = '';
  // tail feathers
  v += `<path d="M18 -14L44 6L36 8L40 14L28 10L24 16L14 -4Z" fill="#4A3224" ${ink(2.2)}/>`;
  // folded wing with layered scallop feathers and singed tips
  v += `<path d="${smooth(
    [
      [-14, -46],
      [10, -54],
      [32, -36],
      [40, -6],
      [26, 2],
      [0, -10],
      [-16, -26],
    ],
    true,
  )}" fill="${d.scales('#6B4A32', '#3E2A1C', 10, 1.4)}" ${ink(2.6)}/>`;
  v += `<path d="M14 -2l8 10l4 -9l8 8l2 -10l6 6" fill="none" ${ink(2.2, C.ember)}/>`;
  v += `<path d="M-8 -40Q14 -46 28 -30M-4 -28Q14 -32 30 -16" fill="none" stroke="${C.sand}" stroke-width="1.6" opacity="0.7"/>`;
  // breast
  v += `<path d="M-18 -40Q-30 -18 -10 0Q6 -6 4 -22Q0 -36 -18 -40Z" fill="#8A6244" ${ink(2.4)}/>`;
  v += `<path d="M-16 -30q4 2 8 0M-18 -22q4 2 8 0M-14 -14q4 2 8 0" fill="none" stroke="${C.sand}" stroke-width="1.3"/>`;
  // ruff of pale feathers
  v += `<path d="M-26 -44Q-20 -56 -6 -52Q4 -48 0 -40Q-6 -34 -14 -40Q-22 -34 -26 -44Z" fill="${C.cream}" ${ink(2)}/>`;
  // bare neck and head with hooked beak, wise old eye
  v += thick('M-16 -48C-20 -62 -30 -66 -36 -66', 7, '#D9A07A', 2.2);
  v += `<ellipse cx="-38" cy="-68" rx="9" ry="7.5" fill="#D9A07A" ${ink(2.2)}/>`;
  v += `<path d="M-45 -71Q-56 -70 -56 -60Q-52 -64 -46 -63Z" fill="${C.sand}" ${ink(1.8)}/>`;
  v += `<circle cx="-39" cy="-70" r="2.4" fill="${C.cream}" ${ink(1)}/><circle cx="-39.5" cy="-70" r="1.1" fill="${C.ink}"/>`;
  v += `<path d="M-44 -74q4 -3 9 -1" fill="none" stroke="${C.cream}" stroke-width="1.6"/>`;
  // talons on the rock
  v += `<path d="M-8 -2l-4 6M-4 -2l0 7M0 -2l4 6M8 -4l-2 8M12 -4l3 7" ${ink(2.2, C.sand)}/>`;
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${n(s)})">${v}</g>`;
};

/** Surasa — the serpent mother rising from the sea, hood spread, mouth open */
export const surasa = (d: Defs, x: number, y: number, s: number) => {
  const scale = d.scales('#3E7D3A', '#24502A', 9, 1.2);
  const body = 'M-80 40C-60 -10 -10 0 -10 -40C-10 -80 30 -90 30 -130';
  let v = '';
  v += `<path d="${body}" fill="none" stroke="${C.ink}" stroke-opacity="0.72" stroke-width="22.15" stroke-linecap="round"/><path d="${body}" fill="none" stroke="${scale}" stroke-width="34" stroke-linecap="round"/>`;
  v += `<path d="${body}" fill="none" stroke="${C.turm}" stroke-width="10" stroke-dasharray="4 6" opacity="0.85" transform="translate(6 0)"/>`;
  // hood
  v += `<path d="M30 -128C-30 -140 -40 -210 30 -232C100 -210 90 -140 30 -128Z" fill="${d.scales('#4E8E46', '#24502A', 10, 1.3)}" ${ink(3)}/>`;
  v += `<path d="M30 -140C-8 -150 -16 -200 30 -218C76 -200 68 -150 30 -140Z" fill="${C.turm}" opacity="0.9" ${ink(1.8)}/>`;
  v += `<path d="M14 -186q16 -12 32 0q-16 12 -32 0z" fill="${C.cream}" ${ink(1.8)}/><circle cx="30" cy="-186" r="5" fill="${C.ink}"/>`;
  v += beads([[0, -150], [-8, -175], [-4, -200], [12, -218]], 9, 2.2, C.verm);
  v += beads([[60, -150], [68, -175], [64, -200], [48, -218]], 9, 2.2, C.verm);
  // head and great open jaws
  v += `<path d="M6 -238Q30 -262 54 -238L60 -212Q30 -194 0 -212Z" fill="#4E8E46" ${ink(2.8)}/>`;
  v += `<path d="M8 -214Q30 -186 52 -214Q30 -204 8 -214Z" fill="${C.ember}" ${ink(2.4)}/>`;
  v += `<path d="M14 -212l4 8l3 -7M40 -210l3 7l4 -8" fill="${C.cream}" ${ink(1.2)}/>`;
  v += `<path d="M14 -232q6 -4 10 0q-5 3 -10 0zM36 -232q6 -4 10 0q-5 3 -10 0z" fill="${C.turm}" ${ink(1.4)}/>`;
  // crown of the naga mother
  v += `<path d="M10 -248L16 -266L24 -252L30 -272L36 -252L44 -266L50 -248Q30 -256 10 -248Z" fill="${C.gold}" ${ink(2)}/>`;
  v += `<circle cx="30" cy="-256" r="2.8" fill="${C.verm}"/>`;
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${n(s)})">${v}</g>`;
};

/** Simhika — a shadow rising from the deep, long arms grasping upward */
export const simhika = (d: Defs, x: number, y: number, s: number) => {
  const shadow = '#0A1024';
  let v = glow(d, 0, -60, 140, '#3A1E5A', 0.45, anim('hl-breathe', 5));
  // wild hair like dark flames
  let hair = '';
  for (let i = 0; i < 11; i++) {
    const a = -Math.PI + (i / 10) * Math.PI;
    const r0 = 46;
    const r1 = 80 + (i % 2) * 24;
    hair += `M${n(Math.cos(a - 0.1) * r0)} ${n(-50 + Math.sin(a - 0.1) * r0)}Q${n(Math.cos(a) * r1 * 0.9)} ${n(-50 + Math.sin(a) * r1 * 0.7)} ${n(Math.cos(a + 0.12) * r1)} ${n(-50 + Math.sin(a + 0.12) * r1)}Q${n(Math.cos(a + 0.2) * r0 * 1.2)} ${n(-50 + Math.sin(a + 0.2) * r0)} ${n(Math.cos(a + 0.24) * r0)} ${n(-50 + Math.sin(a + 0.24) * r0)}`;
  }
  v += `<path d="${hair}" fill="${shadow}" ${ink(2.4, '#3A2A5A')}/>`;
  v += `<path d="M-50 30Q-56 -40 0 -96Q56 -40 50 30Z" fill="${shadow}" ${ink(2.6, '#3A2A5A')}/>`;
  // eyes and brow — fierce but stylised
  v += glow(d, -16, -52, 16, '#FF6A3A', 0.7) + glow(d, 16, -52, 16, '#FF6A3A', 0.7);
  v += `<path d="M-26 -52q10 -9 20 0q-10 6 -20 0zM6 -52q10 -9 20 0q-10 6 -20 0z" fill="${C.turm}" ${ink(1.6, '#3A2A5A')}/>`;
  v += `<circle cx="-16" cy="-52" r="3" fill="${C.verm}"/><circle cx="16" cy="-52" r="3" fill="${C.verm}"/>`;
  v += `<path d="M-30 -64Q-16 -72 -4 -62M30 -64Q16 -72 4 -62" fill="none" ${ink(2.6, C.verm)}/>`;
  v += `<path d="M-6 -38q6 4 12 0" fill="none" ${ink(2, C.verm)}/>`;
  // arms reaching up from the waves
  const arm = (k: 1 | -1) =>
    thick(`M${k * 40} 10C${k * 90} -10 ${k * 96} -80 ${k * 76} -150`, 16, shadow, 2.4).replace(/#2B1A12/g, '#3A2A5A') +
    `<path d="M${k * 76} -150l${k * -12} -16M${k * 76} -150l${k * -2} -20M${k * 76} -150l${k * 8} -17M${k * 76} -150l${k * 16} -8" ${ink(5, shadow)}/>`;
  v += arm(-1) + arm(1);
  v += beads([[-40, 8], [0, 18], [40, 8]], 9, 3, C.gold);
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${n(s)})">${v}</g>`;
};

/** boon-seals: radiant mandalas the gods give (sun-seal = grow, lotus-seal = shrink) */
export const seal = (d: Defs, x: number, y: number, r: number, kind: 'sun' | 'lotus' | 'wind' | 'fire' | 'water') => {
  const main = kind === 'sun' ? C.turm : kind === 'lotus' ? '#E7837A' : kind === 'wind' ? '#BFD4F0' : kind === 'fire' ? C.verm : '#6FA3D0';
  let petals = '';
  const count = kind === 'lotus' ? 8 : 12;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * 360;
    petals +=
      kind === 'lotus'
        ? `<path d="M0 ${n(-r * 0.35)}Q${n(r * 0.3)} ${n(-r * 0.7)} 0 ${n(-r * 1.02)}Q${n(-r * 0.3)} ${n(-r * 0.7)} 0 ${n(-r * 0.35)}Z" transform="rotate(${a})"/>`
        : `<path d="M${n(-r * 0.14)} ${n(-r * 0.6)}L0 ${n(-r * 1.04)}L${n(r * 0.14)} ${n(-r * 0.6)}Z" transform="rotate(${a})"/>`;
  }
  return (
    `<g transform="translate(${n(x)} ${n(y)})">` +
    glow(d, 0, 0, r * 2.6, main, 0.7, anim('hl-pulse', 3.2)) +
    `<g ${anim('hl-spin', 30)}><g fill="${main}" ${ink(1.8)}>${petals}</g></g>` +
    `<circle r="${n(r * 0.62)}" fill="${C.cream}" ${ink(2.2)}/>` +
    `<circle r="${n(r * 0.5)}" fill="none" stroke="${main}" stroke-width="${n(r * 0.08)}"/>` +
    beads(
      Array.from({ length: 25 }, (_, i): Pt => [Math.cos((i / 24) * Math.PI * 2) * r * 0.5, Math.sin((i / 24) * Math.PI * 2) * r * 0.5]),
      (Math.PI * r) / 12,
      r * 0.035 + 0.4,
      C.ink,
    ) +
    (kind === 'sun'
      ? `<circle r="${n(r * 0.26)}" fill="${C.turm}" ${ink(1.6)}/><circle r="${n(r * 0.1)}" fill="${C.verm}"/>`
      : kind === 'lotus'
        ? `<path d="M0 ${n(r * 0.22)}Q${n(-r * 0.28)} 0 0 ${n(-r * 0.3)}Q${n(r * 0.28)} 0 0 ${n(r * 0.22)}Z" fill="#E7837A" ${ink(1.4)}/><path d="M0 ${n(r * 0.22)}Q${n(-r * 0.34)} ${n(r * 0.1)} ${n(-r * 0.32)} ${n(-r * 0.14)}M0 ${n(r * 0.22)}Q${n(r * 0.34)} ${n(r * 0.1)} ${n(r * 0.32)} ${n(-r * 0.14)}" fill="none" ${ink(1.4)}/>`
        : `<circle r="${n(r * 0.2)}" fill="${main}" ${ink(1.4)}/>`) +
    `</g>`
  );
};

/** Rama's signet ring, glowing */
export const ring = (d: Defs, x: number, y: number, s: number) =>
  `<g transform="translate(${n(x)} ${n(y)}) scale(${n(s)})">${glow(d, 0, 0, 30, '#FFE7A0', 0.9, anim('hl-pulse', 2.6))}` +
  `<circle r="9" fill="none" ${ink(7)}/><circle r="9" fill="none" stroke="${C.gold}" stroke-width="4"/>` +
  `<path d="M-5 -10L0 -18L5 -10Z" fill="${C.verm}" ${ink(1.6)}/><circle cy="-13" r="1.5" fill="${C.cream}"/></g>`;

/** an arrow in flight */
export const arrow = (x: number, y: number, len: number, angleDeg: number, color: string = C.gold) =>
  `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(angleDeg)})"><path d="M${n(-len)} 0H0" ${ink(4)}/><path d="M${n(-len)} 0H0" stroke="${color}" stroke-width="1.8"/>` +
  `<path d="M0 0l-8 -4v8z" fill="${C.cream}" ${ink(1.4)}/><path d="M${n(-len)} 0l-6 -5M${n(-len + 4)} 0l-6 -5M${n(-len)} 0l-6 5M${n(-len + 4)} 0l-6 5" ${ink(1.6, C.verm)}/></g>`;

/** serpent cord (naga-pasha) along a path, with a little hooded head at the end */
export const serpentCord = (pts: readonly Pt[], w = 6) => {
  const dd = smooth(pts, false, 1);
  const end = pts[pts.length - 1]!;
  return (
    `<path d="${dd}" fill="none" stroke="${C.ink}" stroke-width="${n(w + 4)}" stroke-linecap="round"/>` +
    `<path d="${dd}" fill="none" stroke="${C.leaf}" stroke-width="${n(w)}" stroke-linecap="round"/>` +
    `<path d="${dd}" fill="none" stroke="${C.turm}" stroke-width="${n(w * 0.35)}" stroke-dasharray="2 4"/>` +
    `<g transform="translate(${n(end[0])} ${n(end[1])})"><path d="M-6 0Q-8 -12 0 -14Q8 -12 6 0Z" fill="${C.leaf}" ${ink(1.8)}/><circle cx="-2" cy="-8" r="1.2" fill="${C.turm}"/><circle cx="2" cy="-8" r="1.2" fill="${C.turm}"/></g>`
  );
};

/** Dronagiri — the herb mountain, glowing with the Sanjeevani */
export const herbMountain = (d: Defs, x: number, y: number, s: number, seed = 5) => {
  const r = rng(seed);
  let herbs = '';
  for (let i = 0; i < 9; i++) {
    const hx = -34 + r() * 68;
    const hy = -10 - r() * 40;
    herbs += `<g ${anim('hl-twinkle', 2 + r() * 2, r() * 3)}>${glow(d, hx, hy, 8, '#B8F08A', 0.9)}<path d="M${n(hx)} ${n(hy + 3)}v-6M${n(hx - 3)} ${n(hy)}l3 -3l3 3" fill="none" ${ink(1.4, '#E8FFC0')}/></g>`;
  }
  return (
    `<g transform="translate(${n(x)} ${n(y)}) scale(${n(s)})">` +
    glow(d, 0, -30, 90, '#C8F08A', 0.35, anim('hl-breathe', 4)) +
    `<path d="M-60 0Q-62 12 -40 16Q0 24 40 16Q62 12 60 0Z" fill="#7A5A3A" ${ink(2.6)}/>` +
    mountains(d, seed, 4, [
      { x: -26, h: 52, w: 64 },
      { x: 20, h: 70, w: 70 },
      { x: -2, h: 40, w: 50 },
    ], { fill: '#3E6E44', fill2: '#2F5A36', stripe: '#6FA35A', snow: C.cream, ext: 10 }) +
    herbs +
    `</g>`
  );
};
