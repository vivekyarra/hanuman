// "Where the army fell": a tall, thin painted silhouette of the level with soft
// red dots (everyone's falls today) and gold dots (your falls).
import type { Level, Tile } from '../../shared/types';
import { C } from './art';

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
  for (const t of level.tiles) {
    if (t.k === 'plat') {
      plats.push(t);
      const x0 = t.x + (t.move ? t.move.dx / 2 : 0);
      const y0 = t.y + (t.move ? t.move.dy / 2 : 0);
      const col = t.type === 'dissolve' || t.type === 'crumble' ? C.creamDeep : t.type === 'moving' ? C.sky : C.cream;
      const dash = t.type === 'dissolve' || t.type === 'crumble' ? " stroke-dasharray='2 2.2'" : '';
      body += `<path d='M${r1(sx(x0))} ${r1(sy(y0))}H${r1(sx(x0 + t.w))}' stroke='${col}' stroke-width='2.6' stroke-linecap='round'${dash}/>`;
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
      body += `<path d='M${x - 3.5} ${y}V${y - 4}L${x} ${y - 8}L${x + 3.5} ${y - 4}V${y}Z' fill='${C.turmeric}' stroke='${C.ink}' stroke-width='.9'/>`;
    } else if (t.k === 'goal') {
      const x = r1(sx(t.x + t.w / 2));
      const y = r1(sy(t.y + t.h / 2));
      body += `<circle cx='${x}' cy='${y}' r='9' fill='${C.turmeric}' opacity='.35'/><circle cx='${x}' cy='${y}' r='5.5' fill='${C.turmeric}' stroke='${C.ink}' stroke-width='1.2'/>`;
    } else if (t.k === 'hazard') {
      body += `<path d='M${r1(sx(t.x))} ${r1(sy(t.y))}h${r1((t.w / 9) * (w - padX * 2))}' stroke='${C.vermilion}' stroke-width='1.4' stroke-dasharray='1.5 1.5' opacity='.8'/>`;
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
      <linearGradient id='fmSky' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#2A4A82'/><stop offset='.6' stop-color='${C.indigo}'/><stop offset='1' stop-color='${C.night}'/></linearGradient>
      <filter id='fmSoft' x='-50%' y='-50%' width='200%' height='200%'><feGaussianBlur stdDeviation='1.1'/></filter>
    </defs>
    <rect x='1' y='1' width='${w - 2}' height='${hgt - 2}' rx='6' fill='url(#fmSky)'/>
    <g>${body}</g>
    <g fill='${C.vermilion}' opacity='.78' filter='url(#fmSoft)'>${army}</g>
    <g fill='${C.goldLight}' stroke='${C.ink}' stroke-width='1.1'>${mine}</g>
    <rect x='1' y='1' width='${w - 2}' height='${hgt - 2}' rx='6' fill='none' stroke='${C.ink}' stroke-width='2'/>
  </svg>`;
};
