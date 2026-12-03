// Lightweight feed-card painting for the splash (no scene library, no
// panels): a chapter-tinted sky, the pulsing folk sun (or moon), drifting
// clouds, striped mountains and Hanuman poised on a cliff.
import { C, Defs, n, rng } from './art/core';
import { vanara, type PoseName } from './art/figures';
import { cliff, mountains } from './art/land';
import { cloud, moon, sky, stars, sun, type SkyName } from './art/sky';
import { grain } from './art/frame';
import { ocean } from './art/water';

type Tint = { sky: SkyName; orb: 'sun' | 'red' | 'moon' | 'pale'; peaks: string; peaks2: string; stripe: string; extra?: 'ocean' | 'snow'; cloudFill?: string; cloudShade?: string };

const DAWN: Tint = { sky: 'dawn', orb: 'sun', peaks: '#5A3460', peaks2: '#4A2C58', stripe: '#8A4A72' };
const tintFor = (day: number): Tint => {
  if (day === 2 || day === 21) return { sky: 'storm', orb: 'red', peaks: '#25365E', peaks2: '#1F2E50', stripe: '#4D5C80', cloudFill: '#3A4E78', cloudShade: '#1F2E50' };
  if (day === 3 || day === 18) return { sky: 'heaven', orb: 'sun', peaks: '#4A5A8A', peaks2: '#3A4A7A', stripe: '#7A8AB8', extra: 'snow' };
  if (day === 4 || day === 6 || day === 11) return { sky: 'forest', orb: 'sun', peaks: '#3E6E54', peaks2: '#2E5E44', stripe: '#6E9E74' };
  if (day === 12) return { sky: 'desert', orb: 'red', peaks: '#C8822E', peaks2: '#B8722E', stripe: '#E9B65C' };
  if (day === 13) return { sky: 'gold', orb: 'pale', peaks: '#5A3A16', peaks2: '#4A2A10', stripe: '#A8741E' };
  if (day === 14 || day === 15) return { sky: 'dusk', orb: 'sun', peaks: '#4A2C58', peaks2: '#3A2448', stripe: '#6A3A6A', extra: day === 15 ? 'ocean' : undefined } as Tint;
  if (day >= 16 && day <= 20) return { sky: day === 17 || day === 20 ? 'morning' : 'sunrise', orb: 'sun', peaks: '#3A5E94', peaks2: '#2A4E84', stripe: '#6A8EC4', extra: 'ocean' };
  if (day === 22 || (day >= 23 && day <= 26) || day === 28) return { sky: 'night', orb: 'moon', peaks: '#1F2E50', peaks2: '#16223E', stripe: '#3A4E78', extra: day === 22 ? 'ocean' : undefined } as Tint;
  if (day === 27) return { sky: 'fire', orb: 'red', peaks: '#5A1A1A', peaks2: '#4A1414', stripe: '#B8331C' };
  if (day === 29) return { sky: 'predawn', orb: 'moon', peaks: '#3A4E78', peaks2: '#2A3E68', stripe: '#6A7EA8', extra: 'snow' };
  if (day === 30) return { sky: 'sunrise', orb: 'sun', peaks: '#7A4A3A', peaks2: '#6A3A2A', stripe: '#B8452E' };
  if (day >= 5 && day <= 10) return { sky: day === 8 ? 'night' : day === 10 ? 'monsoon' : 'day', orb: day === 8 ? 'moon' : 'sun', peaks: '#7A93A8', peaks2: '#6A8398', stripe: '#9AB3C8' };
  return DAWN;
};

export type SplashLayout = { wide: boolean; /** free band (px) between title and card */ bandTop: number; bandBottom: number };

/** painting sized to the card (pw × ph px), composed around the free band */
export const paintSplash = (day: number, pw: number, ph: number, lay: SplashLayout) => {
  const t = tintFor(day);
  const d = new Defs();
  const W = 400;
  const k = W / Math.max(1, pw); // px → viewBox units
  const H = Math.max(240, Math.round(ph * k));
  const r = rng(day * 7 + 3);
  const gy = H;
  const bTop = lay.bandTop * k;
  const bBot = Math.max(bTop + 60, lay.bandBottom * k);
  const band = bBot - bTop;
  const night = t.orb === 'moon' || t.sky === 'night' || t.sky === 'gold' || t.sky === 'fire';
  const wide = lay.wide;
  const R = Math.max(24, Math.min(wide ? 36 : 40, band * (wide ? 0.16 : 0.3)));
  const cx = wide ? 346 : 292;
  const cy = wide ? bTop + band * 0.26 : bTop + band * 0.42;
  let s = sky(d, t.sky, 0, H, gy - 40);
  if (night || t.sky === 'dawn' || t.sky === 'predawn') s += stars(day, Math.round(H / 7), 0, 0, W, H * 0.6);
  const cf = t.cloudFill ?? (night ? '#3A4E78' : '#FCE8C8');
  const cs = t.cloudShade ?? (night ? '#1F2E50' : '#EDB878');
  s += cloud(d, r, -40, bTop + band * 0.2, 110, 30, { fill: cf, shade: cs, drift: 26 });
  s += cloud(d, r, wide ? 236 : 170, bTop + band * (wide ? 0.5 : 0.08), 90, 26, { fill: cf, shade: cs, drift: 34, dir: -1 });
  // mountains low on the horizon
  s += mountains(d, day, bBot + 30, [
    { x: 40, h: band * 0.4, w: 190 },
    { x: 380, h: band * 0.5, w: 200 },
    { x: 210, h: band * 0.3, w: 180 },
  ], { fill: t.peaks, fill2: t.peaks2, stripe: t.stripe, w: 2.2, ...(t.extra === 'snow' ? { snow: C.cream } : {}) });
  if (t.extra === 'ocean') s += ocean(d, day, bBot + 20, { rows: 2 });
  if (t.orb === 'moon') s += moon(d, cx, cy, R * 0.66);
  else s += sun(d, cx, cy, R, { mango: day === 1, tone: t.orb === 'red' ? 'red' : t.orb === 'pale' ? 'pale' : 'gold', halo: 1.3 });
  // a cloud tucked under the sun (never over its face)
  s += cloud(d, r, cx - R * 2.1, cy + R * 1.75, R * 2.4, R * 0.7, { fill: cf, shade: cs, drift: 22 });
  // cliff and the vanara poised on its edge, gazing at the sun
  const kind = day <= 4 ? 'child' : 'hanuman';
  const fig = kind === 'child' ? Math.min(wide ? 0.8 : 1.1, band / 110) : Math.min(0.75, band / 175);
  const ct = wide ? bBot - band * 0.22 : bBot - 4;
  const x0 = wide ? 250 : -20;
  const edge = wide ? 300 : 128;
  s += cliff(d, day + 40, [[x0 - 30, ct + 18], [x0 + 20, ct + 2], [edge - 40, ct - 4], [edge + 10, ct + 4], [edge + 28, ct + 40], [edge + 34, gy + 20]], gy + 40, { fill: night ? '#4A3A44' : '#7A5A4A', lump: night ? '#5A4A54' : '#94705A' });
  // the story's arc on the feed card: child → the forgotten years → Veera Hanuman
  const pose: PoseName = day >= 18 ? 'veera' : 'gaze';
  const looks =
    kind === 'child'
      ? { jaw: day >= 3 ? ('marked' as const) : ('child' as const), face: 'wonder' as const }
      : day <= 16
        ? { dull: true }
        : day === 17
          ? { build: 'lean' as const, aura: true }
          : { aura: true, mace: true, maceAngle: -34, face: 'fierce' as const, tailFire: day === 27 };
  s += `<g class="sp-hero">${vanara(d, kind, { x: edge - 14, y: ct - 1, s: fig, pose, ...looks })}</g>`;
  s += grain(d, 0, 0, W, H, 0.45);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${n(H)}" preserveAspectRatio="xMidYMin slice" class="hl-art" aria-hidden="true">${d.render()}${s}</svg>`;
};
