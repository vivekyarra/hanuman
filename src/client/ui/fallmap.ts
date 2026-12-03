// "Where the army fell": a tall, thin painted silhouette of the level with soft
// red dots (everyone's falls today) and gold dots (your falls).
// A journey is unrolled into one tall strip: up is the distance along the way. A climb or a
// dive keeps its lanes; a run or a fight is stood on end (the road runs up the strip, its
// height above the ground goes across).
import { compile, segAt, segJ } from '../../shared/sim/engine';
import type { Level, Tile } from '../../shared/types';
// film-graded palette (design system: teal night, gold, blood)
const C = { plat: '#C9D6D2', platDeep: '#6E8A88', moving: '#7FC4D0', gold: '#F2C26B', goldLight: '#FFE3A3', ink: '#05090A', blood: '#E0452E', cream: '#C9D6D2', creamDeep: '#6E8A88', sky: '#7FC4D0', vermilion: '#E0452E' };

type Plat = Extract<Tile, { k: 'plat' }>;

const r1 = (n: number) => Math.round(n * 10) / 10;

export const fallMapSvg = (
  level: Level,
  w: number,
  hgt: number,
  buckets: [number, number][],
  bucketSize: number,
  myFallYs: number[],
): string => {
  const padX = 7;
  const padY = 12;
  const H = Math.max(10, level.height);
  const sx = (x: number) => padX + (x / 9) * (w - padX * 2);
  const sy = (y: number) => padY + (1 - y / H) * (hgt - padY * 2);
  const plats: Plat[] = [];
  let body = '';
  // journeys: (world x, y) → (lane, distance along the way)
  const c = level.segments ? compile(level) : null;
  const P = (x: number, y: number) => {
    if (!c) return { x, y };
    const g = segAt(c, x, y);
    const j = segJ(g, x, y);
    return g.k === 'climb' || g.k === 'dive' ? { x: x - g.x0, y: j } : { x: Math.max(0.3, Math.min(8.7, 1.2 + (y - g.y0) * 1.1)), y: j };
  };
  const sideways = (x: number, y: number) => {
    if (!c) return false;
    const k = segAt(c, x, y).k;
    return k === 'run' || k === 'arena';
  };
  for (const t0 of level.tiles) {
    const t = c && 'x' in t0 && t0.x !== undefined && t0.k !== 'plat' && t0.k !== 'arena' && t0.k !== 'block' ? ({ ...t0, ...P(t0.x, t0.y) } as Tile) : t0;
    if (t.k === 'plat') {
      const col = t.type === 'dissolve' || t.type === 'crumble' ? C.creamDeep : t.type === 'moving' ? C.sky : C.cream;
      const dash = t.type === 'dissolve' || t.type === 'crumble' ? " stroke-dasharray='2 2.2'" : '';
      const x0 = t.x + (t.move ? t.move.dx / 2 : 0);
      const y0 = t.y + (t.move ? t.move.dy / 2 : 0);
      if (sideways(t.x, t.y)) {
        // a stretch of road: up the strip
        const a = P(x0, y0);
        const b = P(Math.min(x0 + t.w, segAt(c!, x0, y0).x1), y0);
        plats.push({ k: 'plat', x: a.x - 0.3, y: a.y, w: 0.6 });
        body += `<path d='M${r1(sx(a.x))} ${r1(sy(a.y))}V${r1(sy(b.y))}' stroke='${col}' stroke-width='2.6' stroke-linecap='round'${dash}/>`;
        continue;
      }
      const a = P(x0, y0);
      plats.push({ ...t, x: a.x, y: a.y });
      body += `<path d='M${r1(sx(a.x))} ${r1(sy(a.y))}H${r1(sx(a.x + t.w))}' stroke='${col}' stroke-width='2.6' stroke-linecap='round'${dash}/>`;
    } else if (t.k === 'block' && c) {
      const a = P(t.x, t.y);
      const b = P(t.x + t.w, t.y + t.h);
      const x = Math.min(a.x, b.x);
      const y = Math.max(a.y, b.y);
      body += `<rect x='${r1(sx(x))}' y='${r1(sy(y))}' width='${r1(Math.max(2, (Math.abs(b.x - a.x) / 9) * (w - padX * 2)))}' height='${r1(Math.max(2, (Math.abs(b.y - a.y) / H) * (hgt - padY * 2)))}' fill='${C.creamDeep}' opacity='.65'/>`;
    } else if (t.k === 'arena' && c) {
      const a = P(t.x ?? 0, t.y);
      body += `<path d='M${r1(sx(a.x))} ${r1(sy(a.y))}V${r1(sy(a.y + 9))}' stroke='${C.vermilion}' stroke-width='3' stroke-linecap='round'/>`;
    } else if (t.k === 'block') {
      body += `<rect x='${r1(sx(t.x))}' y='${r1(sy(t.y + t.h))}' width='${r1((t.w / 9) * (w - padX * 2))}' height='${r1(Math.max(2, (t.h / H) * (hgt - padY * 2)))}' fill='${C.creamDeep}' opacity='.65'/>`;
    } else if (t.k === 'arena') {
      // a fighting ground: a full-width floor and its ceiling
      plats.push({ k: 'plat', x: 0, y: t.y, w: 9 });
      body += `<path d='M${r1(sx(0))} ${r1(sy(t.y))}H${r1(sx(9))}' stroke='${C.vermilion}' stroke-width='3' stroke-linecap='round'/>`;
      body += `<path d='M${r1(sx(0))} ${r1(sy(t.y + t.h))}H${r1(sx(9 - 2.2))}' stroke='${C.creamDeep}' stroke-width='2' opacity='.65'/>`;
    } else if (t.k === 'shrine') {
      const x = r1(sx(t.x));
      const y = r1(sy(t.y));
      body += `<path d='M${x - 3.5} ${y}V${y - 4}L${x} ${y - 8}L${x + 3.5} ${y - 4}V${y}Z' fill='${C.gold}' stroke='${C.ink}' stroke-width='.9'/>`;
    } else if (t.k === 'goal') {
      const x = r1(sx(t.x + t.w / 2));
      const y = r1(sy(t.y + t.h / 2));
      body += `<circle cx='${x}' cy='${y}' r='9' fill='${C.gold}' opacity='.3'/><circle cx='${x}' cy='${y}' r='5.5' fill='${C.goldLight}' stroke='${C.ink}' stroke-width='1.2'/>`;
    } else if (t.k === 'hazard') {
      body += `<path d='M${r1(sx(t.x))} ${r1(sy(t.y))}h${r1((t.w / 9) * (w - padX * 2))}' stroke='${C.blood}' stroke-width='1.4' stroke-dasharray='1.5 1.5' opacity='.8'/>`;
    }
  }
  // place a fall near the ledge it most likely came from (nearest platform below)
  const xFor = (y: number, salt: number) => {
    let best: Plat | null = null;
    for (const p of plats) if (p.y <= y + 0.5 && (!best || p.y > best.y)) best = p;
    const cx = best ? best.x + best.w / 2 : 4.5;
    const jitter = (((salt * 9301 + 49297) % 233280) / 233280 - 0.5) * 1.6;
    return sx(Math.max(0.4, Math.min(8.6, cx + jitter)));
  };
  const max = buckets.reduce((m, b) => Math.max(m, b[1]), 1);
  let army = '';
  buckets.forEach(([y0, n], i) => {
    const y = y0 + bucketSize / 2;
    const r = 2.2 + 5.5 * Math.sqrt(n / max);
    army += `<circle cx='${r1(xFor(y, i + 3))}' cy='${r1(sy(y))}' r='${r1(r)}'/>`;
  });
  let mine = '';
  myFallYs.slice(0, 40).forEach((y, i) => {
    mine += `<circle cx='${r1(xFor(y, i * 7 + 11))}' cy='${r1(sy(y))}' r='3.1'/>`;
  });
  return `<svg viewBox='0 0 ${w} ${hgt}' width='${w}' height='${hgt}' class='fallmap-svg' role='img' aria-label='Map of where players fell today'>
    <defs>
      <linearGradient id='fmSky' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#1C4A50'/><stop offset='.6' stop-color='#0C2326'/><stop offset='1' stop-color='#05090A'/></linearGradient>
      <filter id='fmSoft' x='-50%' y='-50%' width='200%' height='200%'><feGaussianBlur stdDeviation='1.1'/></filter>
    </defs>
    <rect x='1' y='1' width='${w - 2}' height='${hgt - 2}' rx='6' fill='url(#fmSky)'/>
    <g>${body}</g>
    <g fill='${C.blood}' opacity='.7' filter='url(#fmSoft)'>${army}</g>
    <g fill='${C.goldLight}' stroke='${C.ink}' stroke-width='1.1'>${mine}</g>
    <rect x='1' y='1' width='${w - 2}' height='${hgt - 2}' rx='6' fill='none' stroke='rgba(242,194,107,.45)' stroke-width='1.2'/>
  </svg>`;
};
