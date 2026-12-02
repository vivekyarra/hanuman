// Procedural Pattachitra art for the DOM shell: every ornament, medal, emblem
// and vignette is an inline SVG string drawn here. No image files.
import type { Medal } from '../../shared/api';
import type { Chapter } from '../../shared/story';

export const C = {
  vermilion: '#C8341E',
  vermDeep: '#8E1F12',
  turmeric: '#E8A317',
  indigo: '#1F3A6B',
  indigoDeep: '#142849',
  leaf: '#3E7D3A',
  cream: '#F3E3C3',
  creamDeep: '#E4C994',
  ink: '#2B1A12',
  gold: '#D9A93B',
  goldLight: '#F7DC86',
  goldDeep: '#9C6A12',
  night: '#0E1A33',
  rose: '#E7807A',
  sky: '#7FB6D9',
} as const;

let uid = 0;
const nid = (p: string) => `${p}${++uid}`;

const pt = (n: number) => Math.round(n * 100) / 100;
const polar = (cx: number, cy: number, r: number, a: number): [number, number] => [pt(cx + r * Math.cos(a)), pt(cy + r * Math.sin(a))];

const svgUrl = (s: string) => `url("data:image/svg+xml,${encodeURIComponent(s.replace(/\s+/g, ' '))}")`;

// ------------------------------------------------------------------ textures

/** Fine paper grain + long fibres (tileable). */
export const grainUrl = () =>
  svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'>
  <filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/>
  <feColorMatrix values='0 0 0 0 .17  0 0 0 0 .1  0 0 0 0 .07  0 0 0 .55 -.18'/></filter>
  <filter id='f'><feTurbulence type='fractalNoise' baseFrequency='.012 .35' numOctaves='2' seed='4' stitchTiles='stitch'/>
  <feColorMatrix values='0 0 0 0 .45  0 0 0 0 .28  0 0 0 0 .12  0 0 0 .5 -.2'/></filter>
  <rect width='100%' height='100%' filter='url(#n)' opacity='.55'/>
  <rect width='100%' height='100%' filter='url(#f)' opacity='.5'/></svg>`);

/** Big soft watercolour blotches for paper surfaces. */
export const washUrl = () =>
  svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='600' height='600'>
  <filter id='w'><feTurbulence type='fractalNoise' baseFrequency='.006' numOctaves='3' seed='9' stitchTiles='stitch'/>
  <feColorMatrix values='0 0 0 0 .62  0 0 0 0 .42  0 0 0 0 .2  0 0 0 .9 -.38'/></filter>
  <rect width='100%' height='100%' filter='url(#w)'/></svg>`);

/** Ornamental frame for CSS border-image (slice 20): vermilion band, gold rules,
 *  turmeric lozenges with cream pearls, indigo corner squares with gold rosettes. */
export const frameUrl = (band: string = C.vermilion, corner: string = C.indigo) => {
  const lozenge = (cx: number, cy: number, vertical: boolean) => {
    const [a, b] = vertical ? [3.2, 6] : [6, 3.2];
    const pearls = vertical
      ? `<circle cx='${cx}' cy='${cy - 7.6}' r='1.25' fill='${C.cream}'/><circle cx='${cx}' cy='${cy + 7.6}' r='1.25' fill='${C.cream}'/>`
      : `<circle cx='${cx - 7.6}' cy='${cy}' r='1.25' fill='${C.cream}'/><circle cx='${cx + 7.6}' cy='${cy}' r='1.25' fill='${C.cream}'/>`;
    return `<path d='M${cx} ${cy - b}L${cx + a} ${cy}L${cx} ${cy + b}L${cx - a} ${cy}Z' fill='${C.turmeric}' stroke='${C.ink}' stroke-width='1'/>
      <circle cx='${cx}' cy='${cy}' r='1.1' fill='${C.ink}'/>${pearls}`;
  };
  const rosette = (cx: number, cy: number) => {
    let petals = '';
    for (let i = 0; i < 8; i++) {
      const [x, y] = polar(cx, cy, 3.6, (i * Math.PI) / 4);
      petals += `<circle cx='${x}' cy='${y}' r='1.9' fill='${C.goldLight}' stroke='${C.ink}' stroke-width='.6'/>`;
    }
    return `<rect x='${cx - 9}' y='${cy - 9}' width='18' height='18' fill='${corner}' stroke='${C.ink}' stroke-width='1'/>${petals}<circle cx='${cx}' cy='${cy}' r='2.4' fill='${C.vermilion}' stroke='${C.ink}' stroke-width='.7'/>`;
  };
  return svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='60' height='60'>
  <path fill-rule='evenodd' fill='${C.ink}' d='M0 0H60V60H0ZM20 20V40H40V20Z'/>
  <path fill-rule='evenodd' fill='${C.gold}' d='M1.6 1.6H58.4V58.4H1.6ZM18.4 18.4V41.6H41.6V18.4Z'/>
  <path fill-rule='evenodd' fill='${band}' d='M3.6 3.6H56.4V56.4H3.6ZM16.4 16.4V43.6H43.6V16.4Z'/>
  ${lozenge(30, 10, false)}${lozenge(30, 50, false)}${lozenge(10, 30, true)}${lozenge(50, 30, true)}
  ${rosette(10, 10)}${rosette(50, 10)}${rosette(10, 50)}${rosette(50, 50)}</svg>`);
};

/** Thin gold double rule frame (slice 12) for secondary cards. */
export const ruleFrameUrl = () =>
  svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='36' height='36'>
  <path fill-rule='evenodd' fill='${C.ink}' d='M0 0H36V36H0ZM12 12V24H24V12Z'/>
  <path fill-rule='evenodd' fill='${C.gold}' d='M1.5 1.5H34.5V34.5H1.5ZM10.5 10.5V25.5H25.5V10.5Z'/>
  <path fill-rule='evenodd' fill='${C.cream}' d='M3.5 3.5H32.5V32.5H3.5ZM8.5 8.5V27.5H27.5V8.5Z'/>
  <path fill-rule='evenodd' fill='${C.vermilion}' d='M5 5H31V31H5ZM7 7V29H29V7Z'/>
  <circle cx='6' cy='6' r='2.6' fill='${C.gold}' stroke='${C.ink}' stroke-width='.8'/><circle cx='30' cy='6' r='2.6' fill='${C.gold}' stroke='${C.ink}' stroke-width='.8'/>
  <circle cx='6' cy='30' r='2.6' fill='${C.gold}' stroke='${C.ink}' stroke-width='.8'/><circle cx='30' cy='30' r='2.6' fill='${C.gold}' stroke='${C.ink}' stroke-width='.8'/></svg>`);

/** Scalloped lotus-petal edging strip (horizontal, tileable 24 px). */
export const scallopUrl = (fill: string = C.vermilion) =>
  svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='24' height='14'>
  <path d='M0 0H24V4Q18 14 12 4Q6 14 0 4Z' fill='${fill}' stroke='${C.ink}' stroke-width='1.2'/>
  <circle cx='12' cy='2.2' r='1.3' fill='${C.goldLight}'/></svg>`);

/** Install the texture URLs as CSS custom properties once at boot. */
export const installArtVars = (root: HTMLElement) => {
  root.style.setProperty('--grain', grainUrl());
  root.style.setProperty('--wash', washUrl());
  root.style.setProperty('--frame', frameUrl());
  root.style.setProperty('--frame-indigo', frameUrl(C.indigo, C.vermilion));
  root.style.setProperty('--rule-frame', ruleFrameUrl());
  root.style.setProperty('--scallop', scallopUrl());
  root.style.setProperty('--scallop-gold', scallopUrl(C.gold));
};

// ------------------------------------------------------------------ ornaments

/** Rotating sun-mandala used behind titles and medals: fine rays, a lotus
 *  ring, pearl ring and dotted inner rings — drawn like temple-ceiling paint. */
export const mandala = (size = 300, color: string = C.gold) => {
  const c = 150;
  const gid = nid('md');
  let rays = '';
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const long = i % 2 === 0;
    const [x1, y1] = polar(c, c, 112, a - 0.028);
    const [x2, y2] = polar(c, c, long ? 149 : 134, a);
    const [x3, y3] = polar(c, c, 112, a + 0.028);
    rays += `<path d='M${x1} ${y1}L${x2} ${y2}L${x3} ${y3}Z'/>`;
  }
  const petal = (r1: number, r2: number, w: number, a: number) => {
    const [bx, by] = polar(c, c, r1, a);
    const [tx, ty] = polar(c, c, r2, a);
    const [lx, ly] = polar(c, c, (r1 + r2) / 2, a - w);
    const [rx, ry] = polar(c, c, (r1 + r2) / 2, a + w);
    return `<path d='M${bx} ${by}Q${lx} ${ly} ${tx} ${ty}Q${rx} ${ry} ${bx} ${by}Z'/>`;
  };
  let outer = '';
  let inner = '';
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    outer += petal(70, 108, 0.2, a);
    inner += petal(72, 96, 0.1, a);
  }
  let pearls = '';
  for (let i = 0; i < 40; i++) {
    const [x, y] = polar(c, c, 113, (i / 40) * Math.PI * 2);
    pearls += `<circle cx='${x}' cy='${y}' r='2'/>`;
  }
  let small = '';
  for (let i = 0; i < 12; i++) small += petal(36, 60, 0.26, (i / 12) * Math.PI * 2 + 0.26);
  return `<svg viewBox='0 0 300 300' width='${size}' height='${size}' aria-hidden='true' class='mandala'>
  <defs><radialGradient id='${gid}'><stop offset='.3' stop-color='${color}' stop-opacity='.0'/><stop offset='.75' stop-color='${color}' stop-opacity='.55'/><stop offset='1' stop-color='${color}' stop-opacity='0'/></radialGradient></defs>
  <g fill='url(#${gid})'>${rays}</g>
  <g fill='${color}' fill-opacity='.14' stroke='${color}' stroke-opacity='.7' stroke-width='1.4'>${outer}</g>
  <g fill='none' stroke='${color}' stroke-opacity='.5' stroke-width='1'>${inner}</g>
  <g fill='${color}' opacity='.65'>${pearls}</g>
  <circle cx='150' cy='150' r='118' fill='none' stroke='${color}' stroke-opacity='.45' stroke-width='1.2'/>
  <circle cx='150' cy='150' r='66' fill='none' stroke='${color}' stroke-opacity='.6' stroke-width='1.2' stroke-dasharray='2 4'/>
  <g fill='${color}' fill-opacity='.12' stroke='${color}' stroke-opacity='.55' stroke-width='1'>${small}</g></svg>`;
};

/** Lotus crest (sits on top of cards). */
export const lotusCrest = (w = 120) => `<svg viewBox='0 0 120 54' width='${w}' height='${pt((w * 54) / 120)}' aria-hidden='true'>
  <path d='M8 50Q60 36 112 50' fill='none' stroke='${C.ink}' stroke-width='3' stroke-linecap='round'/>
  <path d='M60 6Q74 24 60 46Q46 24 60 6Z' fill='${C.vermilion}' stroke='${C.ink}' stroke-width='2.5' stroke-linejoin='round'/>
  <path d='M60 16Q66 28 60 40Q54 28 60 16Z' fill='${C.rose}'/>
  <path d='M60 46Q38 40 30 20Q48 22 60 46Z' fill='${C.turmeric}' stroke='${C.ink}' stroke-width='2.5' stroke-linejoin='round'/>
  <path d='M60 46Q82 40 90 20Q72 22 60 46Z' fill='${C.turmeric}' stroke='${C.ink}' stroke-width='2.5' stroke-linejoin='round'/>
  <path d='M58 47Q30 48 14 34Q38 30 58 47Z' fill='${C.gold}' stroke='${C.ink}' stroke-width='2.5' stroke-linejoin='round'/>
  <path d='M62 47Q90 48 106 34Q82 30 62 47Z' fill='${C.gold}' stroke='${C.ink}' stroke-width='2.5' stroke-linejoin='round'/>
  <circle cx='60' cy='4' r='3' fill='${C.goldLight}' stroke='${C.ink}' stroke-width='1.5'/></svg>`;

/** Horizontal divider: ink line with a central lotus bud + dots. */
export const divider = (w = 220) => `<svg viewBox='0 0 220 16' width='${w}' height='16' aria-hidden='true' class='divider'>
  <path d='M6 8H92M128 8H214' stroke='${C.ink}' stroke-width='1.6' stroke-linecap='round' opacity='.75'/>
  <circle cx='100' cy='8' r='2' fill='${C.vermilion}'/><circle cx='120' cy='8' r='2' fill='${C.vermilion}'/>
  <path d='M110 1Q117 8 110 15Q103 8 110 1Z' fill='${C.gold}' stroke='${C.ink}' stroke-width='1.4'/>
  <circle cx='4' cy='8' r='2.2' fill='${C.ink}' opacity='.75'/><circle cx='216' cy='8' r='2.2' fill='${C.ink}' opacity='.75'/></svg>`;

// ------------------------------------------------------------------ medal

const METAL: Record<Medal, [string, string, string, string]> = {
  gold: ['#FFF1B8', '#F2C04A', '#B9801C', '#6E4708'],
  silver: ['#FFFFFF', '#D7DCE3', '#8F98A6', '#3F4652'],
  bronze: ['#FFD6B0', '#D08A4E', '#8F4F22', '#4F2A10'],
};

/** A painted medallion with sunburst rim, bead ring, gada emblem and ribbon. */
export const medalSvg = (medal: Medal, size = 120) => {
  const [hi, mid, lo, deep] = METAL[medal];
  const g = nid('mg');
  const clip = nid('mc');
  let burst = '';
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 - Math.PI / 2;
    const [x1, y1] = polar(60, 58, 38, a - 0.16);
    const [x2, y2] = polar(60, 58, 50, a);
    const [x3, y3] = polar(60, 58, 38, a + 0.16);
    burst += `<path d='M${x1} ${y1}L${x2} ${y2}L${x3} ${y3}Z'/>`;
  }
  let beads = '';
  for (let i = 0; i < 24; i++) {
    const [x, y] = polar(60, 58, 33.5, (i / 24) * Math.PI * 2);
    beads += `<circle cx='${x}' cy='${y}' r='1.7'/>`;
  }
  // gada (Hanuman's mace) as the medal emblem
  const gada = `<g transform='translate(60 58) rotate(-28)' stroke='${C.ink}' stroke-width='2' stroke-linejoin='round'>
    <rect x='-2.6' y='-2' width='5.2' height='26' rx='2' fill='${deep}'/>
    <rect x='-4.5' y='20' width='9' height='4' rx='1.5' fill='${mid}'/>
    <ellipse cx='0' cy='-11' rx='11' ry='13' fill='${mid}'/>
    <path d='M-11 -11H11M-8 -19H8M-8 -3H8' stroke='${deep}' stroke-width='1.6'/>
    <path d='M0 -24V-29' stroke-width='3' stroke-linecap='round'/>
    <ellipse cx='-4' cy='-15' rx='3' ry='4.5' fill='${hi}' stroke='none' opacity='.8'/></g>`;
  return `<svg viewBox='0 0 120 136' width='${size}' height='${pt((size * 136) / 120)}' class='medal medal-${medal}' role='img' aria-label='${medal} medal'>
  <defs>
    <radialGradient id='${g}' cx='.38' cy='.32' r='.75'><stop offset='0' stop-color='${hi}'/><stop offset='.45' stop-color='${mid}'/><stop offset='1' stop-color='${lo}'/></radialGradient>
    <clipPath id='${clip}'><circle cx='60' cy='58' r='38'/></clipPath>
  </defs>
  <path d='M36 86L22 132L40 122L50 136L60 92Z' fill='${C.vermilion}' stroke='${C.ink}' stroke-width='3' stroke-linejoin='round'/>
  <path d='M84 86L98 132L80 122L70 136L60 92Z' fill='${C.indigo}' stroke='${C.ink}' stroke-width='3' stroke-linejoin='round'/>
  <path d='M40 95L32 124M80 95L88 124' stroke='${C.goldLight}' stroke-width='2' stroke-dasharray='2 4' opacity='.9'/>
  <g fill='${mid}' stroke='${C.ink}' stroke-width='2' stroke-linejoin='round'>${burst}</g>
  <circle cx='60' cy='58' r='38' fill='url(#${g})' stroke='${C.ink}' stroke-width='3.5'/>
  <g fill='${deep}' opacity='.75'>${beads}</g>
  <circle cx='60' cy='58' r='29' fill='none' stroke='${deep}' stroke-width='1.6' opacity='.7'/>
  ${gada}
  <g clip-path='url(#${clip})'><rect class='medal-shine' x='-30' y='0' width='22' height='130' fill='#fff' opacity='.55' transform='skewX(-20)'/></g>
  </svg>`;
};

// ------------------------------------------------------------------ small icons

export const flameSvg = (size = 40) => `<svg viewBox='0 0 40 48' width='${size}' height='${pt(size * 1.2)}' class='flame' aria-hidden='true'>
  <path class='flame-outer' d='M20 2C24 12 34 18 34 30C34 40 27 46 20 46C13 46 6 40 6 30C6 22 11 18 13 10C15 16 17 18 19 18C19 12 18 8 20 2Z' fill='${C.vermilion}' stroke='${C.ink}' stroke-width='2.5' stroke-linejoin='round'/>
  <path class='flame-mid' d='M20 16C23 23 28 27 28 33C28 39 24 43 20 43C16 43 12 39 12 34C12 29 15 27 16 23C17 26 18 27 19 27C19 23 19 20 20 16Z' fill='${C.turmeric}'/>
  <path class='flame-in' d='M20 28C22 32 24 34 24 37C24 40 22 42 20 42C18 42 16 40 16 37C16 34 19 32 20 28Z' fill='${C.cream}'/></svg>`;

/** Conch (shankha) — the Jai meter's emblem. */
export const conchSvg = (size = 44) => `<svg viewBox='0 0 48 48' width='${size}' height='${size}' class='conch' aria-hidden='true'>
  <path d='M8 30C6 18 16 6 30 6C38 6 44 12 42 20C40 28 30 30 26 36C23 41 18 44 13 42C10 40 9 36 8 30Z' fill='${C.cream}' stroke='${C.ink}' stroke-width='2.6' stroke-linejoin='round'/>
  <path d='M30 6C34 10 34 16 30 20C26 24 20 24 18 20' fill='none' stroke='${C.ink}' stroke-width='2' stroke-linecap='round'/>
  <path d='M14 24Q18 30 26 30M12 32Q16 36 22 35' fill='none' stroke='${C.vermilion}' stroke-width='2' stroke-linecap='round'/>
  <path d='M13 42L8 46L6 40' fill='${C.gold}' stroke='${C.ink}' stroke-width='2' stroke-linejoin='round'/>
  <circle cx='31' cy='13' r='2.4' fill='${C.vermilion}'/></svg>`;

/** Saffron pennant (Hanuman's flag) riding on the Jai meter. */
export const flagSvg = (size = 30) => `<svg viewBox='0 0 30 40' width='${size}' height='${pt(size * 1.33)}' class='flag' aria-hidden='true'>
  <path d='M5 2V38' stroke='${C.ink}' stroke-width='3' stroke-linecap='round'/>
  <path class='flag-cloth' d='M6 4C14 2 18 8 28 6L22 13L28 20C18 22 14 16 6 18Z' fill='${C.turmeric}' stroke='${C.ink}' stroke-width='2.2' stroke-linejoin='round'/>
  <circle cx='5' cy='3' r='2.5' fill='${C.gold}' stroke='${C.ink}' stroke-width='1.5'/></svg>`;

export const lockSvg = (size = 22) => `<svg viewBox='0 0 24 24' width='${size}' height='${size}' aria-hidden='true'>
  <path d='M7 11V8a5 5 0 0110 0v3' fill='none' stroke='${C.ink}' stroke-width='2.6'/>
  <rect x='4.5' y='10.5' width='15' height='11' rx='2.5' fill='${C.gold}' stroke='${C.ink}' stroke-width='2.2'/>
  <circle cx='12' cy='16' r='1.8' fill='${C.ink}'/></svg>`;

export const brushSvg = (size = 22) => `<svg viewBox='0 0 24 24' width='${size}' height='${size}' aria-hidden='true'>
  <path d='M20 3L11 13' stroke='${C.ink}' stroke-width='3' stroke-linecap='round'/>
  <path d='M11 13C7 12 5 15 5 17C5 19 3 20 2 21C6 22 12 21 12 16Z' fill='${C.vermilion}' stroke='${C.ink}' stroke-width='1.8' stroke-linejoin='round'/></svg>`;

export const soundSvg = (on: boolean, size = 26) => `<svg viewBox='0 0 26 26' width='${size}' height='${size}' aria-hidden='true'>
  <path d='M4 10H8L14 5V21L8 16H4Z' fill='${C.cream}' stroke='${C.ink}' stroke-width='2.2' stroke-linejoin='round'/>
  ${on ? `<path d='M17 9Q20 13 17 17M20 6Q25 13 20 20' fill='none' stroke='${C.cream}' stroke-width='2.2' stroke-linecap='round'/>` : `<path d='M17 9L23 17M23 9L17 17' stroke='${C.cream}' stroke-width='2.4' stroke-linecap='round'/>`}</svg>`;

export const gearSvg = (size = 26) => {
  let teeth = '';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 360;
    teeth += `<rect x='11' y='1.5' width='4' height='5' rx='1' transform='rotate(${a} 13 13)'/>`;
  }
  return `<svg viewBox='0 0 26 26' width='${size}' height='${size}' aria-hidden='true'><g fill='${C.cream}' stroke='${C.ink}' stroke-width='1.6'>${teeth}<circle cx='13' cy='13' r='8'/></g><circle cx='13' cy='13' r='3.2' fill='${C.ink}'/></svg>`;
};

export const backSvg = (size = 24) => `<svg viewBox='0 0 24 24' width='${size}' height='${size}' aria-hidden='true'><path d='M15 4L7 12L15 20' fill='none' stroke='${C.cream}' stroke-width='3.2' stroke-linecap='round' stroke-linejoin='round'/></svg>`;
export const closeSvg = (size = 22) => `<svg viewBox='0 0 24 24' width='${size}' height='${size}' aria-hidden='true'><path d='M6 6L18 18M18 6L6 18' stroke='currentColor' stroke-width='3.2' stroke-linecap='round'/></svg>`;
export const mapSvg = (size = 24) => `<svg viewBox='0 0 26 26' width='${size}' height='${size}' aria-hidden='true'>
  <rect x='3' y='5' width='20' height='16' rx='1.5' fill='${C.cream}' stroke='${C.ink}' stroke-width='2'/>
  <rect x='1' y='4' width='4' height='18' rx='2' fill='${C.goldDeep}' stroke='${C.ink}' stroke-width='1.6'/><rect x='21' y='4' width='4' height='18' rx='2' fill='${C.goldDeep}' stroke='${C.ink}' stroke-width='1.6'/>
  <path d='M7 16Q10 9 13 13T19 9' fill='none' stroke='${C.vermilion}' stroke-width='1.8' stroke-dasharray='2 2'/><circle cx='19' cy='9' r='2' fill='${C.vermilion}'/></svg>`;
export const shareSvg = (size = 22) => `<svg viewBox='0 0 24 24' width='${size}' height='${size}' aria-hidden='true'>
  <path d='M4 5H20V16H11L6 20V16H4Z' fill='${C.cream}' stroke='${C.ink}' stroke-width='2' stroke-linejoin='round'/><path d='M8 9H16M8 12.5H13' stroke='${C.vermilion}' stroke-width='2' stroke-linecap='round'/></svg>`;
export const joinSvg = (size = 22) => `<svg viewBox='0 0 24 24' width='${size}' height='${size}' aria-hidden='true'>
  <circle cx='12' cy='12' r='9' fill='${C.cream}' stroke='${C.ink}' stroke-width='2'/><path d='M12 7V17M7 12H17' stroke='${C.leaf}' stroke-width='3' stroke-linecap='round'/></svg>`;
export const swordsSvg = (size = 22) => `<svg viewBox='0 0 24 24' width='${size}' height='${size}' aria-hidden='true'>
  <path d='M4 4L16 16M20 4L8 16' stroke='${C.cream}' stroke-width='2.6' stroke-linecap='round'/><path d='M14 18L18 14M10 18L6 14' stroke='${C.gold}' stroke-width='3' stroke-linecap='round'/></svg>`;

/** Marigold petal — confetti for gold medals and new bests. */
export const petalSvg = (hue: number) => {
  const fill = [C.turmeric, '#F08A1C', C.vermilion][hue % 3] ?? C.turmeric;
  return `<svg viewBox='0 0 20 26' width='20' height='26' aria-hidden='true'><path d='M10 1C15 6 18 13 15 20C13 24 7 24 5 20C2 13 5 6 10 1Z' fill='${fill}' stroke='${C.ink}' stroke-width='1.4'/><path d='M10 5V20' stroke='${C.ink}' stroke-width='.8' opacity='.5'/></svg>`;
};

// ------------------------------------------------------------------ emblems

const E = (body: string) => `<g stroke='${C.ink}' stroke-width='2.6' stroke-linejoin='round' stroke-linecap='round'>${body}</g>`;

const sunRays = (cx: number, cy: number, r1: number, r2: number, n: number, fill: string) => {
  let s = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const [x1, y1] = polar(cx, cy, r1, a - Math.PI / n / 1.4);
    const [x2, y2] = polar(cx, cy, r2, a);
    const [x3, y3] = polar(cx, cy, r1, a + Math.PI / n / 1.4);
    s += `<path d='M${x1} ${y1}L${x2} ${y2}L${x3} ${y3}Z' fill='${fill}'/>`;
  }
  return s;
};

const EMBLEMS: Record<Chapter['emblem'], string> = {
  sun: E(`${sunRays(32, 32, 15, 27, 12, C.vermilion)}<circle cx='32' cy='32' r='15' fill='${C.turmeric}'/>
    <path d='M25 29Q27 27 29 29M35 29Q37 27 39 29' fill='none' stroke-width='2'/><path d='M26 36Q32 41 38 36' fill='none' stroke-width='2'/>`),
  bolt: E(`<path d='M14 22Q12 12 22 12Q26 4 36 8Q46 6 48 14Q56 16 52 24Z' fill='${C.cream}'/>
    <path d='M34 20L22 38H31L25 58L44 32H34L40 20Z' fill='${C.turmeric}'/>`),
  lotus: E(`<path d='M32 12Q42 26 32 46Q22 26 32 12Z' fill='${C.rose}'/><path d='M32 46Q14 42 10 24Q26 26 32 46Z' fill='${C.vermilion}'/>
    <path d='M32 46Q50 42 54 24Q38 26 32 46Z' fill='${C.vermilion}'/><path d='M8 50Q32 40 56 50' fill='none' stroke='${C.leaf}' stroke-width='4'/>`),
  leaf: E(`<path d='M12 52Q8 20 50 10Q56 46 12 52Z' fill='${C.leaf}'/><path d='M12 52Q30 34 46 16M24 40L22 28M30 34L38 34M36 26L34 18' fill='none' stroke='${C.cream}' stroke-width='2'/>`),
  hill: E(`<circle cx='46' cy='18' r='7' fill='${C.turmeric}'/><path d='M4 54L24 18L36 38L42 30L60 54Z' fill='${C.leaf}'/><path d='M24 18L19 27L24 25L28 29Z' fill='${C.cream}' stroke-width='1.6'/>`),
  bow: E(`<path d='M18 8Q50 32 18 56' fill='none' stroke='${C.goldDeep}' stroke-width='5'/><path d='M18 8V56' stroke-width='1.6'/>
    <path d='M10 32H54' stroke-width='2.6'/><path d='M54 32L46 27V37Z' fill='${C.vermilion}'/><path d='M10 32L6 28M10 32L6 36' stroke-width='2'/>`),
  princes: E(`<circle cx='22' cy='20' r='9' fill='none' stroke='${C.gold}' stroke-width='3'/><circle cx='42' cy='20' r='9' fill='none' stroke='${C.gold}' stroke-width='3'/>
    <circle cx='22' cy='20' r='5.5' fill='${C.indigo}'/><circle cx='42' cy='20' r='5.5' fill='${C.leaf}'/>
    <path d='M14 56L18 28H26L30 56Z' fill='${C.indigo}'/><path d='M34 56L38 28H46L50 56Z' fill='${C.leaf}'/>`),
  fire: E(`<path d='M32 6C38 18 48 24 48 38C48 50 40 56 32 56C24 56 16 50 16 38C16 30 22 26 24 18C26 24 28 26 30 26C30 18 30 12 32 6Z' fill='${C.vermilion}'/>
    <path d='M32 26C36 34 40 38 40 44C40 50 36 52 32 52C28 52 24 50 24 44C24 38 30 34 32 26Z' fill='${C.turmeric}' stroke-width='1.6'/><path d='M14 58H50' stroke-width='4'/>`),
  fort: E(`<path d='M6 56V24H14V30H20V24H28V30H36V24H44V30H50V24H58V56Z' fill='${C.creamDeep}'/><path d='M24 56V44Q32 34 40 44V56Z' fill='${C.ink}'/>`),
  rain: E(`<path d='M12 30Q8 18 20 16Q24 6 36 10Q48 8 50 18Q58 22 52 30Z' fill='${C.indigo}'/>
    <path d='M18 38L14 48M30 38L26 50M42 38L38 48M24 50L22 56M48 46L46 52' stroke='${C.sky}' stroke-width='3'/>`),
  path: E(`<path d='M10 58Q36 46 24 34T40 6' fill='none' stroke='${C.creamDeep}' stroke-width='8'/><path d='M10 58Q36 46 24 34T40 6' fill='none' stroke-dasharray='3 5' stroke-width='2'/>
    <path d='M48 40L54 52H42Z' fill='${C.leaf}'/><path d='M12 18L18 30H6Z' fill='${C.leaf}'/>`),
  dune: E(`<circle cx='44' cy='18' r='9' fill='${C.vermilion}'/><path d='M2 46Q20 30 38 44T62 40V58H2Z' fill='${C.turmeric}'/><path d='M2 54Q24 44 42 54' fill='none' stroke-width='2'/>`),
  cave: E(`<path d='M4 58Q6 10 32 8Q58 10 60 58Z' fill='${C.goldDeep}'/><path d='M18 58Q18 26 32 24Q46 26 46 58Z' fill='${C.ink}'/>
    <circle cx='32' cy='46' r='6' fill='${C.goldLight}' stroke='none'/>`),
  hourglass: E(`<path d='M16 8H48M16 56H48' stroke-width='4'/><path d='M20 8Q20 26 32 32Q20 38 20 56H44Q44 38 32 32Q44 26 44 8Z' fill='${C.cream}'/>
    <path d='M24 52Q32 44 40 52Z' fill='${C.turmeric}' stroke-width='1.6'/><path d='M32 32V44' stroke='${C.turmeric}' stroke-width='2'/>`),
  shore: E(`<path d='M2 18H22L30 30L40 34V58H2Z' fill='${C.goldDeep}'/><path d='M30 46Q38 40 46 46T62 46V58H30Z' fill='${C.indigo}'/>
    <path d='M34 52Q40 48 46 52' fill='none' stroke='${C.cream}' stroke-width='2'/><circle cx='50' cy='16' r='5' fill='${C.cream}'/>`),
  vulture: E(`<path d='M32 30Q16 14 2 22Q14 26 18 34Q26 30 32 34Q38 30 46 34Q50 26 62 22Q48 14 32 30Z' fill='${C.goldDeep}'/>
    <circle cx='32' cy='26' r='5' fill='${C.cream}'/><path d='M34 28L38 30L34 31Z' fill='${C.turmeric}'/><path d='M28 34L26 46H38L36 34Z' fill='${C.goldDeep}'/>`),
  wave: E(`<path d='M2 46Q12 18 34 18Q52 18 52 32Q52 42 42 42Q34 42 34 34Q34 28 40 28' fill='${C.indigo}'/>
    <path d='M2 46Q20 38 34 46T62 46V58H2Z' fill='${C.indigo}'/><path d='M8 52Q20 46 30 52T54 52' fill='none' stroke='${C.cream}' stroke-width='2'/>`),
  mountain: E(`<path d='M2 58L26 12L38 32L44 24L62 58Z' fill='${C.indigo}'/><path d='M26 12L19 26L26 22L31 26ZM44 24L40 31L45 30Z' fill='${C.cream}' stroke-width='1.6'/>
    ${sunRays(26, 12, 6, 10, 8, C.turmeric)}`),
  leap: E(`<path d='M6 54Q26 4 58 22' fill='none' stroke-dasharray='4 5' stroke-width='3'/><path d='M50 14L60 22L48 26Z' fill='${C.vermilion}'/>
    <path d='M2 58Q16 52 30 58T62 58' fill='none' stroke='${C.indigo}' stroke-width='3'/>`),
  gold: E(`<path d='M4 56L30 14L44 34L50 26L62 56Z' fill='${C.gold}'/><path d='M30 14L24 28L30 24L35 30Z' fill='${C.goldLight}' stroke-width='1.6'/>
    <path d='M2 58Q16 52 30 58T62 58' fill='none' stroke='${C.indigo}' stroke-width='3'/>`),
  serpent: E(`<path d='M14 58Q4 46 20 40T34 26Q36 18 30 14' fill='none' stroke='${C.leaf}' stroke-width='9'/>
    <path d='M22 14Q30 2 42 10Q46 18 36 22Q28 24 22 14Z' fill='${C.leaf}'/><circle cx='36' cy='13' r='2' fill='${C.turmeric}' stroke-width='1'/><path d='M42 16L50 18M50 18L54 15M50 18L53 22' stroke='${C.vermilion}' stroke-width='2'/>`),
  shadow: E(`<path d='M8 58Q10 40 22 36L24 20Q26 14 30 20L30 34L32 12Q34 6 38 12L38 34L42 18Q46 14 46 22L44 40Q52 46 54 58Z' fill='${C.indigoDeep}'/>
    <circle cx='26' cy='44' r='2' fill='${C.vermilion}' stroke='none'/><circle cx='36' cy='44' r='2' fill='${C.vermilion}' stroke='none'/>`),
  gate: E(`<path d='M6 58V22H58V58Z' fill='${C.gold}'/><path d='M20 58V38Q32 22 44 38V58Z' fill='${C.ink}'/>
    <path d='M6 22Q12 8 18 22M26 22Q32 4 38 22M46 22Q52 8 58 22' fill='${C.goldLight}'/>`),
  moon: E(`<path d='M40 8A22 22 0 1 0 54 44A18 18 0 1 1 40 8Z' fill='${C.cream}'/><path d='M14 14L16 18L14 22L12 18Z M50 54L52 57L50 60L48 57Z' fill='${C.goldLight}' stroke-width='1.4'/>`),
  ring: E(`<circle cx='32' cy='38' r='16' fill='none' stroke='${C.gold}' stroke-width='7'/><circle cx='32' cy='38' r='16' fill='none' stroke-width='1.4'/>
    <path d='M32 8L40 18L32 26L24 18Z' fill='${C.vermilion}'/><path d='M27 15L32 12' stroke='${C.cream}' stroke-width='2'/>`),
  rope: E(`<path d='M10 20Q32 6 54 20Q32 34 10 20ZM10 32Q32 18 54 32Q32 46 10 32ZM10 44Q32 30 54 44Q32 58 10 44Z' fill='none' stroke='${C.goldDeep}' stroke-width='5'/>`),
  flame: E(`<path d='M4 58V40L16 30L28 40V58Z' fill='${C.gold}'/><path d='M34 58V36L46 26L58 36V58Z' fill='${C.gold}'/>
    <path d='M16 30C18 22 14 16 18 8C22 16 26 18 24 30Z' fill='${C.vermilion}'/><path d='M46 26C48 18 44 12 48 4C52 12 56 14 54 26Z' fill='${C.vermilion}'/>`),
  arrow: E(`<path d='M8 56L50 14' stroke-width='4'/><path d='M50 14L54 6L58 10L50 14L46 18L50 14Z' fill='${C.vermilion}'/><path d='M44 10L56 8L54 20Z' fill='${C.vermilion}'/>
    <path d='M8 56L4 50M8 56L14 60M12 52L8 46M12 52L18 56' stroke='${C.leaf}' stroke-width='2.6'/>`),
  herb: E(`<path d='M32 58V20' stroke='${C.leaf}' stroke-width='4'/><path d='M32 40Q16 40 12 26Q28 26 32 40ZM32 32Q48 32 52 18Q36 18 32 32ZM32 22Q24 12 32 4Q40 12 32 22Z' fill='${C.leaf}'/>
    <circle cx='20' cy='30' r='2.5' fill='${C.goldLight}' stroke='none'/><circle cx='44' cy='22' r='2.5' fill='${C.goldLight}' stroke='none'/><circle cx='32' cy='10' r='2.5' fill='${C.goldLight}' stroke='none'/>`),
  dawn: E(`${sunRays(32, 44, 16, 28, 11, C.turmeric)}<path d='M16 44A16 16 0 0 1 48 44Z' fill='${C.vermilion}'/><path d='M2 46H62' stroke-width='3.5'/><path d='M10 54H54' stroke-width='2.4' opacity='.7'/>`),
};

export const emblemSvg = (emblem: Chapter['emblem'], size = 44) =>
  `<svg viewBox='0 0 64 64' width='${size}' height='${size}' aria-hidden='true' class='emblem'>${EMBLEMS[emblem]}</svg>`;

// ------------------------------------------------------------------ enemy role icons

export type RoleIcon = 'crow' | 'bolt' | 'wind' | 'spirit' | 'boulder' | 'spear' | 'djinn' | 'serpent' | 'shadow' | 'gate' | 'mask' | 'arrow' | 'moon';

const ROLE_ICONS: Record<RoleIcon, string> = {
  crow: E(`<path d='M6 30Q20 14 32 28Q44 14 58 30Q46 28 40 36Q32 34 24 36Q18 28 6 30Z' fill='${C.ink}'/><circle cx='32' cy='30' r='6' fill='${C.ink}'/>
    <path d='M37 30L44 32L37 34Z' fill='${C.turmeric}' stroke-width='1.2'/><circle cx='34' cy='28' r='1.6' fill='${C.vermilion}' stroke='none'/>`),
  bolt: EMBLEMS.bolt,
  wind: E(`<path d='M6 22H40Q50 22 50 14Q50 8 44 8Q38 8 38 14M6 34H50Q58 34 58 42Q58 50 50 50Q44 50 44 44M6 46H30' fill='none' stroke='${C.sky}' stroke-width='5'/>
    <path d='M6 22H40Q50 22 50 14Q50 8 44 8Q38 8 38 14M6 34H50Q58 34 58 42Q58 50 50 50Q44 50 44 44M6 46H30' fill='none' stroke-width='1.4'/>`),
  spirit: E(`<path d='M32 6Q52 10 52 32Q52 50 32 58Q12 50 12 32Q12 10 32 6Z' fill='${C.leaf}'/><path d='M20 30Q24 26 28 30M36 30Q40 26 44 30' fill='none' stroke='${C.turmeric}' stroke-width='3'/><path d='M26 44Q32 40 38 44' fill='none' stroke='${C.cream}'/>`),
  boulder: E(`<path d='M10 44Q6 26 22 16Q36 8 50 20Q60 32 52 46Q40 58 24 54Q12 52 10 44Z' fill='${C.goldDeep}'/><path d='M22 26L30 32M38 22L42 30M28 42L36 40' stroke-width='2'/>`),
  spear: E(`<path d='M14 58L50 10' stroke-width='4'/><path d='M50 10L56 4L54 16Z' fill='${C.cream}'/><path d='M46 14L56 4L44 8Z' fill='${C.cream}'/><path d='M22 48L28 52' stroke='${C.vermilion}' stroke-width='5'/>`),
  djinn: E(`<path d='M32 58Q18 54 26 46Q36 40 24 32Q14 24 24 14Q32 6 42 12Q52 20 44 30' fill='none' stroke='${C.turmeric}' stroke-width='7'/><circle cx='30' cy='20' r='2.5' fill='${C.vermilion}'/><circle cx='38' cy='20' r='2.5' fill='${C.vermilion}'/>`),
  serpent: EMBLEMS.serpent,
  shadow: EMBLEMS.shadow,
  gate: EMBLEMS.gate,
  mask: E(`<path d='M10 16Q32 4 54 16Q56 40 32 58Q8 40 10 16Z' fill='${C.vermilion}'/><path d='M18 28L28 32M46 28L36 32' stroke-width='3.5'/>
    <path d='M22 44Q32 38 42 44Q32 50 22 44Z' fill='${C.cream}'/><path d='M14 14L8 4L20 10M50 14L56 4L44 10' fill='${C.gold}'/>`),
  arrow: EMBLEMS.arrow,
  moon: EMBLEMS.moon,
};

export const roleIconSvg = (icon: RoleIcon, size = 56) =>
  `<svg viewBox='0 0 64 64' width='${size}' height='${size}' aria-hidden='true'>${ROLE_ICONS[icon]}</svg>`;

// ------------------------------------------------------------------ map vignettes

/** Painted vignettes scattered along the Story Map scroll (drawn as ink washes). */
export const VIGNETTES = {
  sun: (w = 150) => `<svg viewBox='0 0 150 150' width='${w}' height='${w}' aria-hidden='true'>${E(`${sunRays(75, 75, 36, 66, 16, C.vermilion)}<circle cx='75' cy='75' r='36' fill='${C.turmeric}'/>
    <path d='M58 70Q63 64 68 70M82 70Q87 64 92 70' fill='none' stroke-width='3'/><path d='M60 86Q75 98 90 86' fill='none' stroke-width='3'/><circle cx='62' cy='80' r='4' fill='${C.rose}' stroke='none'/><circle cx='88' cy='80' r='4' fill='${C.rose}' stroke='none'/>`)}</svg>`,
  elephant: (w = 170) => `<svg viewBox='0 0 170 120' width='${w}' height='${pt((w * 120) / 170)}' aria-hidden='true'>${E(`
    <path d='M30 92Q14 92 18 70Q24 36 70 32Q120 28 132 56Q140 76 128 92L126 112H112L110 96H64L62 112H48L46 96Q36 98 30 92Z' fill='${C.cream}'/>
    <path d='M132 56Q152 60 150 82Q148 98 156 108' fill='none' stroke-width='9'/><path d='M132 56Q152 60 150 82Q148 98 156 108' fill='none' stroke='${C.cream}' stroke-width='4'/>
    <path d='M108 44Q96 58 108 72Q122 66 118 50Z' fill='${C.creamDeep}'/><circle cx='128' cy='52' r='3' fill='${C.ink}'/>
    <path d='M60 34Q74 16 96 32Z' fill='${C.vermilion}'/><path d='M56 40H104L100 56H60Z' fill='${C.vermilion}'/><path d='M62 48H98' stroke='${C.gold}' stroke-width='3'/>
    <path d='M140 74L156 70' stroke='${C.cream}' stroke-width='4'/>`)}</svg>`,
  cloud: (w = 120) => `<svg viewBox='0 0 120 60' width='${w}' height='${w / 2}' aria-hidden='true'>${E(`<path d='M10 48Q2 34 18 30Q18 12 38 16Q48 2 66 12Q86 4 92 22Q114 22 110 42Q108 50 96 50Z' fill='${C.cream}'/>
    <path d='M28 40Q34 34 40 40M60 32Q66 26 72 32' fill='none' stroke-width='2'/>`)}</svg>`,
  forest: (w = 190) => {
    let trees = '';
    const xs = [16, 46, 78, 112, 146, 174];
    xs.forEach((x, i) => {
      const hgt = 50 + ((i * 37) % 30);
      const top = 110 - hgt;
      trees += `<path d='M${x} 110V${top + 30}' stroke-width='4'/><path d='M${x} ${top}Q${x + 22} ${top + 18} ${x + 14} ${top + 40}Q${x} ${top + 50} ${x - 14} ${top + 40}Q${x - 22} ${top + 18} ${x} ${top}Z' fill='${i % 2 ? C.leaf : '#2F6A2C'}'/>
        <path d='M${x} ${top + 10}V${top + 40}M${x} ${top + 22}L${x + 8} ${top + 16}M${x} ${top + 30}L${x - 8} ${top + 24}' fill='none' stroke='${C.cream}' stroke-width='1.6'/>`;
    });
    return `<svg viewBox='0 0 190 116' width='${w}' height='${pt((w * 116) / 190)}' aria-hidden='true'>${E(trees + `<path d='M2 112H188' stroke-width='3'/>`)}</svg>`;
  },
  hills: (w = 200) => `<svg viewBox='0 0 200 100' width='${w}' height='${w / 2}' aria-hidden='true'>${E(`<path d='M2 96L50 30L80 64L110 20L150 70L170 50L198 96Z' fill='${C.goldDeep}' opacity='.9'/>
    <path d='M50 30L42 46L52 42L58 48ZM110 20L102 36L112 32L118 38Z' fill='${C.cream}' stroke-width='1.6'/><path d='M20 96Q60 80 100 96T190 92' fill='none' stroke-width='2'/>`)}</svg>`,
  dunes: (w = 200) => `<svg viewBox='0 0 200 90' width='${w}' height='${pt(w * 0.45)}' aria-hidden='true'>${E(`<circle cx='150' cy='24' r='16' fill='${C.vermilion}'/>
    <path d='M2 70Q50 30 100 62T198 52V88H2Z' fill='${C.turmeric}'/><path d='M20 80Q60 60 110 80' fill='none' stroke-width='2'/>`)}</svg>`,
  vulture: (w = 130) => `<svg viewBox='0 0 64 64' width='${w}' height='${w}' aria-hidden='true'>${EMBLEMS.vulture}</svg>`,
  ocean: (w = 240) => {
    let curls = '';
    for (let i = 0; i < 5; i++) {
      const x = 10 + i * 46;
      curls += `<path d='M${x} 60Q${x + 4} 34 ${x + 24} 34Q${x + 36} 34 ${x + 36} 46Q${x + 36} 54 ${x + 28} 54Q${x + 22} 54 ${x + 22} 48' fill='${C.indigo}'/>`;
    }
    return `<svg viewBox='0 0 240 90' width='${w}' height='${pt(w * 0.375)}' aria-hidden='true'>${E(`${curls}<path d='M2 60Q30 50 60 60T120 60T180 60T238 60V88H2Z' fill='${C.indigo}'/>
      <path d='M14 72Q30 66 46 72M80 76Q96 70 112 76M150 72Q166 66 182 72' fill='none' stroke='${C.cream}' stroke-width='2'/>`)}</svg>`;
  },
  lanka: (w = 230) => {
    const dome = (x: number, base: number, r: number) =>
      `<path d='M${x - r} ${base}Q${x - r} ${base - r * 1.4} ${x} ${base - r * 1.9}Q${x + r} ${base - r * 1.4} ${x + r} ${base}Z' fill='${C.gold}'/>
       <path d='M${x} ${base - r * 1.9}V${base - r * 2.4}' stroke-width='2'/><circle cx='${x}' cy='${base - r * 2.5}' r='2.5' fill='${C.vermilion}'/>
       <rect x='${x - r}' y='${base}' width='${r * 2}' height='${110 - base}' fill='${C.goldDeep}'/>
       <path d='M${x - r / 3} ${110}V${base + 14}Q${x} ${base + 6} ${x + r / 3} ${base + 14}V110Z' fill='${C.ink}'/>`;
    return `<svg viewBox='0 0 230 112' width='${w}' height='${pt((w * 112) / 230)}' aria-hidden='true'>${E(`${dome(40, 64, 18)}${dome(115, 46, 28)}${dome(190, 66, 17)}${dome(78, 76, 12)}${dome(154, 78, 12)}<path d='M2 110H228' stroke-width='3'/>`)}</svg>`;
  },
  himalaya: (w = 240) => `<svg viewBox='0 0 240 110' width='${w}' height='${pt((w * 110) / 240)}' aria-hidden='true'>${E(`<path d='M2 108L60 26L90 62L130 8L168 58L196 36L238 108Z' fill='${C.indigo}'/>
    <path d='M60 26L48 46L60 40L68 48ZM130 8L116 32L130 26L140 34ZM196 36L188 50L198 46L204 52Z' fill='${C.cream}' stroke-width='1.8'/>
    ${sunRays(130, 8, 0, 0, 0, C.gold)}<circle cx='34' cy='30' r='10' fill='${C.turmeric}'/>`)}</svg>`,
  mountainLift: (w = 150) => `<svg viewBox='0 0 150 130' width='${w}' height='${pt((w * 130) / 150)}' aria-hidden='true'>${E(`
    <path d='M20 70L60 12L86 44L100 30L130 70Z' fill='${C.leaf}'/><path d='M20 70Q75 86 130 70' fill='${C.goldDeep}'/>
    <circle cx='50' cy='48' r='3' fill='${C.goldLight}' stroke='none'/><circle cx='72' cy='38' r='3' fill='${C.goldLight}' stroke='none'/><circle cx='96' cy='54' r='3' fill='${C.goldLight}' stroke='none'/>
    <path d='M75 80V118' stroke='${C.vermilion}' stroke-width='10'/><path d='M75 80V118' stroke-width='2'/>`)}</svg>`,
};
