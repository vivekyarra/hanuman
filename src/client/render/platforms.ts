// Platforms as real things in the world (per theme): carved temple cornices, mossy rock
// ledges, gnarled boughs, driftwood, sea-rock outcrops, tiled Lanka roofs, snow ledges,
// ice shelves and inked cumulus. The walking surface is always the crisp top edge at y0.
import { circle, ellipse, fillInk, GOLD, ink, INK, makeCanvas, mix, rgba, shade, VERM, type Ctx } from './paint';

export type PlatPaint = {
  g: Ctx;
  x0: number;
  y0: number;
  pw: number;
  /** body height in px */
  bh: number;
  T: number;
  lw: number;
  r: () => number;
  cloud: [string, string, string];
  stone: [string, string, string];
};

/** Vertical light: lit top → base colour → shadowed underside. */
const vgrad = (g: Ctx, y0: number, y1: number, top: string, mid: string, bot: string) => {
  const gr = g.createLinearGradient(0, y0, 0, y1);
  gr.addColorStop(0, top);
  gr.addColorStop(0.35, mid);
  gr.addColorStop(1, bot);
  return gr;
};

/** Slab with a flat walkable top and a weathered underside tapering to a keel. */
const slabPath = (p: PlatPaint, depth: number, jag: number, overhang = 0) => {
  const { g, x0, y0, pw, T, r } = p;
  const rr = T * 0.06;
  g.beginPath();
  g.moveTo(x0 - overhang, y0 + rr);
  g.quadraticCurveTo(x0 - overhang, y0, x0 - overhang + rr, y0);
  g.lineTo(x0 + pw + overhang - rr, y0);
  g.quadraticCurveTo(x0 + pw + overhang, y0, x0 + pw + overhang, y0 + rr);
  const n = Math.max(4, Math.round(pw / (T * 0.22)));
  for (let i = n; i >= 0; i--) {
    const t = i / n;
    const keel = Math.sin(Math.PI * Math.min(1, Math.max(0, t * 1.05 - 0.025)));
    const y = y0 + depth * (0.35 + 0.65 * keel) + (r() - 0.5) * jag;
    g.lineTo(x0 + pw * t + (r() - 0.5) * T * 0.05, y);
  }
  g.closePath();
};

/** The crisp readable walking lip along the top. */
const lip = (p: PlatPaint, col: string, overhang = 0, h = 0.09) => {
  const { g, x0, y0, pw, T, lw } = p;
  g.fillStyle = col;
  g.fillRect(x0 - overhang + T * 0.03, y0 + lw * 0.4, pw + overhang * 2 - T * 0.06, T * h);
  g.beginPath();
  g.moveTo(x0 - overhang + T * 0.04, y0 + T * h + lw * 0.4);
  g.lineTo(x0 + pw + overhang - T * 0.04, y0 + T * h + lw * 0.4);
  ink(g, lw * 0.45, rgba(INK, 0.6));
};

const strata = (p: PlatPaint, depth: number, col: string) => {
  const { g, x0, y0, pw, T, r } = p;
  for (let y = y0 + T * 0.2; y < y0 + depth; y += T * (0.09 + r() * 0.06)) {
    g.beginPath();
    g.moveTo(x0 - T * 0.1, y);
    for (let x = x0; x <= x0 + pw + T * 0.1; x += T * 0.25) g.lineTo(x, y + (r() - 0.5) * T * 0.04);
    ink(g, Math.max(1, p.lw * 0.35), col);
  }
};

const cracks = (p: PlatPaint, depth: number, n: number, col = INK) => {
  const { g, x0, y0, pw, T, r, lw } = p;
  for (let i = 0; i < n; i++) {
    let cx = x0 + T * 0.1 + r() * (pw - T * 0.2);
    let cy = y0 + T * 0.05;
    g.beginPath();
    g.moveTo(cx, cy);
    for (let k = 0; k < 3; k++) {
      cx += (r() - 0.5) * T * 0.16;
      cy += depth * (0.18 + r() * 0.12);
      g.lineTo(cx, cy);
    }
    ink(g, lw * 0.55, rgba(col, 0.75));
  }
};

const moss = (p: PlatPaint, col: string) => {
  const { g, x0, y0, pw, T, r, lw } = p;
  // a mossy cushion along the lip, dripping tufts over the front face
  g.beginPath();
  g.moveTo(x0 + T * 0.02, y0 + T * 0.03);
  for (let x = x0 + T * 0.02; x < x0 + pw - T * 0.05; x += T * 0.12) {
    const drip = r() < 0.35 ? T * (0.12 + r() * 0.14) : T * (0.04 + r() * 0.04);
    g.quadraticCurveTo(x + T * 0.06, y0 + drip, x + T * 0.12, y0 + T * 0.04);
  }
  g.lineTo(x0 + pw - T * 0.02, y0 + T * 0.02);
  g.lineTo(x0 + T * 0.02, y0 + T * 0.02);
  g.closePath();
  fillInk(g, col, lw * 0.45);
  // tiny grass blades on top
  for (let k = 0; k < Math.round(pw / (T * 0.3)); k++) {
    const gx = x0 + T * 0.1 + r() * (pw - T * 0.2);
    g.beginPath();
    g.moveTo(gx, y0 + T * 0.02);
    g.quadraticCurveTo(gx + T * 0.02, y0 - T * 0.06, gx + (r() - 0.3) * T * 0.08, y0 - T * 0.12);
    ink(g, lw * 0.45, shade(col, 0.15));
  }
};

/**
 * A dense cumulus platform: a soft volumetric body below, and a flat-topped cap of
 * tight puffs with a crisp sunlit edge at y0 (the walking line). Type cues stay loud:
 * moving = gilded belly + vermilion beads; dissolve = translucent with a dotted veil.
 */
const cumulus = (p: PlatPaint, kind: 'cloud' | 'moving' | 'dissolve') => {
  const { g, x0, y0, pw, bh, T, lw, r } = p;
  const [light, shadeC] = p.cloud;
  const under = kind === 'moving' ? mix(shadeC, '#E8A317', 0.55) : kind === 'dissolve' ? mix(shadeC, '#B8B4E0', 0.5) : shadeC;
  const alpha = kind === 'dissolve' ? 0.78 : 1;
  // body: lobes hanging under the cap, deepest mid-span, tapering to the ends
  const lobes: [number, number, number][] = [];
  const nl = Math.max(2, Math.round(pw / (T * 0.4)));
  for (let i = 0; i < nl; i++) {
    const t = (i + 0.5) / nl;
    const sag = Math.sin(Math.PI * t);
    const rad = T * (0.16 + sag * 0.14 + r() * 0.04);
    lobes.push([x0 + t * pw + (r() - 0.5) * T * 0.08, y0 + T * 0.2 + sag * (bh - T * 0.2) * 0.45, rad]);
  }
  const body = makeCanvas(Math.ceil(pw + T), Math.ceil(bh + T * 0.6));
  const bg = body.g;
  const ox = x0 - T / 2;
  const oy = y0 - T * 0.1;
  bg.beginPath();
  for (const [x, y, pr] of lobes) {
    bg.moveTo(x - ox + pr, y - oy);
    bg.arc(x - ox, y - oy, pr, 0, Math.PI * 2);
  }
  bg.rect(x0 - ox, y0 + T * 0.1 - oy, pw, T * 0.14);
  const bgr = bg.createLinearGradient(0, 0, 0, bh + T * 0.2);
  bgr.addColorStop(0, light);
  bgr.addColorStop(0.55, mix(light, under, 0.45));
  bgr.addColorStop(1, mix(under, '#20142C', 0.25));
  bg.fillStyle = bgr;
  bg.fill();
  // soft core shadows and bright lobe crowns, inside the silhouette
  bg.save();
  bg.globalCompositeOperation = 'source-atop';
  bg.filter = `blur(${(T * 0.05).toFixed(1)}px)`;
  for (const [x, y, pr] of lobes) {
    bg.fillStyle = rgba(mix(under, '#1A1028', 0.35), 0.45);
    bg.beginPath();
    bg.ellipse(x - ox + pr * 0.15, y - oy + pr * 0.55, pr * 0.9, pr * 0.45, 0, 0, Math.PI * 2);
    bg.fill();
    bg.fillStyle = 'rgba(255,255,255,0.55)';
    bg.beginPath();
    bg.ellipse(x - ox - pr * 0.2, y - oy - pr * 0.35, pr * 0.5, pr * 0.3, 0, 0, Math.PI * 2);
    bg.fill();
  }
  bg.filter = 'none';
  bg.restore();
  g.save();
  g.globalAlpha = alpha;
  // the underside feathers off softly (vapour), the cap stays crisp
  g.filter = `blur(${(T * 0.02).toFixed(1)}px)`;
  g.drawImage(body.c, ox, oy);
  g.filter = 'none';
  g.restore();
  // cap: tight even puffs whose tops sit on the walking line
  const n = Math.max(3, Math.round(pw / (T * 0.26)));
  const cap: [number, number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const pr = T * (0.15 + r() * 0.03);
    cap.push([x0 + (i / n) * pw, y0 + pr, pr]);
  }
  const capPath = () => {
    g.beginPath();
    for (const [x, y, pr] of cap) {
      g.moveTo(x + pr, y);
      g.arc(x, y, pr, 0, Math.PI * 2);
    }
  };
  g.save();
  g.globalAlpha = alpha;
  // a soft shadow line under the cap separates it from the body
  g.filter = `blur(${(T * 0.04).toFixed(1)}px)`;
  g.fillStyle = rgba(mix(under, '#1A1028', 0.4), 0.45);
  g.beginPath();
  g.ellipse(x0 + pw / 2, y0 + T * 0.3, pw * 0.5, T * 0.07, 0, 0, Math.PI * 2);
  g.fill();
  g.filter = 'none';
  capPath();
  const gr = g.createLinearGradient(0, y0, 0, y0 + T * 0.32);
  gr.addColorStop(0, '#FFFFFF');
  gr.addColorStop(0.4, light);
  gr.addColorStop(1, mix(light, under, 0.55));
  g.fillStyle = gr;
  g.fill();
  // crisp sunlit rim along the top of each puff
  g.strokeStyle = 'rgba(255,255,255,0.95)';
  g.lineWidth = Math.max(1.5, lw * 0.6);
  for (const [x, y, pr] of cap) {
    g.beginPath();
    g.arc(x, y, pr - g.lineWidth / 2, Math.PI * 1.08, Math.PI * 1.92);
    g.stroke();
  }
  // a faint silhouette so platform clouds never melt into the sky clouds
  capPath();
  g.strokeStyle = rgba(INK, 0.32);
  g.lineWidth = Math.max(1, lw * 0.5);
  g.globalCompositeOperation = 'destination-over';
  g.stroke();
  g.globalCompositeOperation = 'source-over';
  if (kind === 'dissolve') {
    g.setLineDash([T * 0.09, T * 0.07]);
    g.beginPath();
    g.moveTo(x0, y0 + T * 0.02);
    g.lineTo(x0 + pw, y0 + T * 0.02);
    g.strokeStyle = rgba('#5A66A8', 0.7);
    g.lineWidth = lw * 0.8;
    g.stroke();
    g.setLineDash([]);
    for (let yy = y0 + T * 0.2; yy < y0 + bh + T * 0.1; yy += T * 0.13) {
      for (let xx = x0 + ((yy / (T * 0.13)) % 2) * T * 0.08; xx < x0 + pw; xx += T * 0.16) {
        circle(g, xx, yy, T * 0.022);
        g.fillStyle = rgba('#5A66A8', 0.5);
        g.fill();
      }
    }
  }
  if (kind === 'moving') {
    for (let x = x0 + T * 0.08; x < x0 + pw; x += T * 0.18) {
      circle(g, x, y0 + bh * 0.72, T * 0.03);
      g.fillStyle = VERM;
      g.fill();
    }
  }
  g.restore();
};

/** A thick bark bough (forest), forked twig and leaf sprays. */
const bough = (p: PlatPaint, thick: number) => {
  const { g, x0, y0, pw, T, lw, r } = p;
  const th = T * thick;
  const bark = '#6E4A2C';
  g.beginPath();
  g.moveTo(x0 - T * 0.12, y0 + th * 0.1);
  g.quadraticCurveTo(x0 + pw * 0.5, y0 - T * 0.02, x0 + pw + T * 0.08, y0 + th * 0.12);
  g.quadraticCurveTo(x0 + pw + T * 0.16, y0 + th * 0.55, x0 + pw + T * 0.04, y0 + th * 0.8);
  g.quadraticCurveTo(x0 + pw * 0.55, y0 + th * 1.15, x0 + pw * 0.25, y0 + th * 0.92);
  g.quadraticCurveTo(x0 + T * 0.05, y0 + th * 1.05, x0 - T * 0.14, y0 + th * 0.75);
  g.closePath();
  g.save();
  g.fillStyle = vgrad(g, y0, y0 + th, '#A07850', bark, '#3A2414');
  g.fill();
  g.clip();
  // bark grain
  for (let k = 0; k < 4; k++) {
    const yy = y0 + th * (0.25 + k * 0.17);
    g.beginPath();
    g.moveTo(x0 - T * 0.1, yy);
    for (let x = x0; x <= x0 + pw + T * 0.15; x += T * 0.3) g.quadraticCurveTo(x - T * 0.15, yy + (r() - 0.5) * T * 0.08, x, yy + (r() - 0.5) * T * 0.04);
    ink(g, lw * 0.45, rgba('#2B1A12', 0.55));
  }
  // knots
  for (let k = 0; k < Math.max(1, Math.round(pw / (T * 1.2))); k++) {
    const kx = x0 + T * 0.3 + r() * (pw - T * 0.6);
    ellipse(g, kx, y0 + th * 0.55, T * 0.07, T * 0.045);
    fillInk(g, '#4A2E18', lw * 0.4);
    ellipse(g, kx, y0 + th * 0.55, T * 0.03, T * 0.018);
    g.fillStyle = '#A07850';
    g.fill();
  }
  g.restore();
  g.beginPath();
  g.moveTo(x0 - T * 0.12, y0 + th * 0.1);
  g.quadraticCurveTo(x0 + pw * 0.5, y0 - T * 0.02, x0 + pw + T * 0.08, y0 + th * 0.12);
  g.quadraticCurveTo(x0 + pw + T * 0.16, y0 + th * 0.55, x0 + pw + T * 0.04, y0 + th * 0.8);
  g.quadraticCurveTo(x0 + pw * 0.55, y0 + th * 1.15, x0 + pw * 0.25, y0 + th * 0.92);
  g.quadraticCurveTo(x0 + T * 0.05, y0 + th * 1.05, x0 - T * 0.14, y0 + th * 0.75);
  g.closePath();
  ink(g, lw);
  // sunlit bark lip
  g.beginPath();
  g.moveTo(x0, y0 + T * 0.04);
  g.quadraticCurveTo(x0 + pw * 0.5, y0 + T * 0.01, x0 + pw, y0 + T * 0.05);
  ink(g, lw * 0.8, rgba('#E8C890', 0.85));
  // a broken twig stub and hanging leaf sprays
  const tx = x0 + pw * (0.2 + r() * 0.6);
  g.beginPath();
  g.moveTo(tx, y0 + th * 0.8);
  g.quadraticCurveTo(tx + T * 0.1, y0 + th * 1.2, tx + T * 0.05, y0 + th * 1.5);
  ink(g, lw * 1.6);
  g.beginPath();
  g.moveTo(tx, y0 + th * 0.8);
  g.quadraticCurveTo(tx + T * 0.1, y0 + th * 1.2, tx + T * 0.05, y0 + th * 1.5);
  ink(g, lw * 0.8, bark);
  for (let k = 0; k < Math.max(2, Math.round(pw / (T * 0.35))); k++) {
    const lx = k === 0 ? tx + T * 0.05 : x0 + r() * pw;
    const ly = k === 0 ? y0 + th * 1.5 : y0 + th * (0.85 + r() * 0.2);
    g.save();
    g.translate(lx, ly);
    g.rotate(Math.PI / 2 + (r() - 0.5) * 1.1);
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(T * 0.12, -T * 0.08, T * 0.26, 0);
    g.quadraticCurveTo(T * 0.12, T * 0.08, 0, 0);
    fillInk(g, k % 3 ? '#3E7D3A' : '#6EAA4A', lw * 0.45);
    g.restore();
  }
};

export type PlatStyle = 'cornice' | 'ledge' | 'drift' | 'outcrop' | 'roof' | 'wood' | 'snow' | 'cloud' | 'moving' | 'dissolve' | 'crumble' | 'ice' | 'branch' | 'solid';

export const paintPlatform = (p: PlatPaint, style: PlatStyle) => {
  const { g, x0, y0, pw, bh, T, lw, r } = p;
  const [st, sb] = p.stone;
  switch (style) {
    case 'cloud':
    case 'moving':
    case 'dissolve':
      cumulus(p, style);
      return;
    case 'wood':
      bough(p, 0.42);
      return;
    case 'branch':
      bough(p, 0.3);
      return;
    case 'roof':
      // Lanka: carved sandstone cornice with gilt mouldings
      cornice(p, true);
      return;
    case 'ledge':
    case 'crumble':
    case 'snow': {
      const crumble = style === 'crumble';
      const snow = style === 'snow';
      const depth = bh * (crumble ? 0.95 : 1.05);
      const body = snow ? '#7C88A8' : crumble ? mix(sb, '#8A6A50', 0.4) : sb;
      slabPath(p, depth, T * 0.12);
      g.save();
      g.fillStyle = vgrad(g, y0, y0 + depth, snow ? '#B8C4DC' : shade(st, 0.1), body, shade(body, -0.45));
      g.fill();
      g.clip();
      strata(p, depth, rgba(INK, 0.28));
      // weathering: pits and pale lichen
      for (let k = 0; k < Math.round(pw / (T * 0.12)); k++) {
        circle(g, x0 + r() * pw, y0 + T * 0.15 + r() * depth * 0.6, T * (0.012 + r() * 0.02));
        g.fillStyle = r() < 0.5 ? rgba(INK, 0.35) : rgba('#E8E0C0', 0.4);
        g.fill();
      }
      cracks(p, depth, crumble ? Math.max(3, Math.round(pw / (T * 0.4))) : 1);
      g.restore();
      slabPath(p, depth, 0);
      g.beginPath();
      slabPath(p, depth, T * 0.12);
      ink(g, lw);
      if (snow) {
        // a soft snow pillow with blue shadowed underside and a few icicles
        g.beginPath();
        g.moveTo(x0 - T * 0.08, y0 + T * 0.1);
        g.quadraticCurveTo(x0 - T * 0.08, y0 - T * 0.08, x0 + T * 0.1, y0 - T * 0.06);
        g.lineTo(x0 + pw - T * 0.1, y0 - T * 0.06);
        g.quadraticCurveTo(x0 + pw + T * 0.08, y0 - T * 0.08, x0 + pw + T * 0.08, y0 + T * 0.1);
        for (let xx = x0 + pw; xx >= x0; xx -= T * 0.22) g.quadraticCurveTo(xx - T * 0.05, y0 + T * (0.2 + r() * 0.12), xx - T * 0.11, y0 + T * 0.1);
        g.closePath();
        g.fillStyle = vgrad(g, y0 - T * 0.08, y0 + T * 0.3, '#FFFFFF', '#F2F7FF', '#A8BCE0');
        g.fill();
        ink(g, lw * 0.7);
        for (let xx = x0 + T * 0.2; xx < x0 + pw - T * 0.1; xx += T * (0.35 + r() * 0.3)) {
          g.beginPath();
          g.moveTo(xx - T * 0.04, y0 + T * 0.22);
          g.lineTo(xx, y0 + T * (0.36 + r() * 0.1));
          g.lineTo(xx + T * 0.04, y0 + T * 0.22);
          fillInk(g, '#E4F2FF', lw * 0.4);
        }
      } else if (crumble) {
        lip(p, shade(st, -0.12));
        // loose pebbles about to go
        for (let k = 0; k < Math.round(pw / (T * 0.5)) + 1; k++) {
          ellipse(g, x0 + r() * pw, y0 + depth + T * (0.03 + r() * 0.06), T * 0.04, T * 0.03, r());
          fillInk(g, body, lw * 0.35);
        }
      } else {
        lip(p, shade(st, 0.12));
        moss(p, '#5E8A3A');
      }
      return;
    }
    case 'drift': {
      // bleached driftwood log, barnacles and a sprig of coral, weed hanging off
      const th = T * 0.4;
      g.beginPath();
      g.roundRect(x0 - T * 0.06, y0, pw + T * 0.12, th, th * 0.5);
      g.save();
      g.fillStyle = vgrad(g, y0, y0 + th, '#E8DCC4', '#B8A688', '#6A5A44');
      g.fill();
      g.clip();
      for (let k = 0; k < 4; k++) {
        const yy = y0 + th * (0.2 + k * 0.2);
        g.beginPath();
        g.moveTo(x0, yy);
        for (let x = x0; x <= x0 + pw; x += T * 0.35) g.quadraticCurveTo(x + T * 0.17, yy + (r() - 0.5) * T * 0.06, x + T * 0.35, yy);
        ink(g, lw * 0.4, rgba('#5A4A38', 0.6));
      }
      for (let k = 0; k < Math.round(pw / (T * 0.25)); k++) {
        circle(g, x0 + r() * pw, y0 + th * (0.55 + r() * 0.4), T * (0.02 + r() * 0.02));
        fillInk(g, '#F4F0E4', lw * 0.3);
      }
      g.restore();
      g.beginPath();
      g.roundRect(x0 - T * 0.06, y0, pw + T * 0.12, th, th * 0.5);
      ink(g, lw);
      // sawn end rings
      ellipse(g, x0 + pw - T * 0.02, y0 + th / 2, th * 0.28, th * 0.42);
      fillInk(g, '#D8C8A8', lw * 0.6);
      ellipse(g, x0 + pw - T * 0.02, y0 + th / 2, th * 0.12, th * 0.2);
      ink(g, lw * 0.4, rgba(INK, 0.6));
      // sea-weed drape
      for (let k = 0; k < Math.max(2, Math.round(pw / (T * 0.6))); k++) {
        const wx = x0 + T * 0.2 + r() * (pw - T * 0.4);
        g.beginPath();
        g.moveTo(wx, y0 + th * 0.85);
        g.quadraticCurveTo(wx + T * 0.08, y0 + th + T * 0.12, wx - T * 0.02, y0 + th + T * 0.24);
        ink(g, lw * 0.9, '#4A7A4A');
      }
      // coral sprig at the near end
      const cx = x0 + T * 0.12;
      for (const [a, l] of [[-0.6, 0.22], [-1.4, 0.28], [-2.2, 0.2]] as const) {
        g.beginPath();
        g.moveTo(cx, y0 + th * 0.4);
        g.quadraticCurveTo(cx + Math.cos(a) * T * l * 0.6, y0 + th * 0.4 + Math.sin(a) * T * l * 0.3, cx + Math.cos(a) * T * l, y0 + th * 0.4 + Math.sin(a) * T * l);
        ink(g, lw * 1.4);
        ink(g, lw * 0.7, '#E8604A');
      }
      lip(p, rgba('#FFF8E8', 0.6), 0, 0.05);
      return;
    }
    case 'outcrop': {
      // a wet sea rock with a lit crown, barnacles and a foam skirt
      const depth = bh * 1.0;
      slabPath(p, depth, T * 0.08, T * 0.04);
      g.save();
      g.fillStyle = vgrad(g, y0, y0 + depth, '#B8A890', '#6A6058', '#2A2A38');
      g.fill();
      g.clip();
      g.fillStyle = rgba('#FFFFFF', 0.18);
      for (let k = 0; k < Math.round(pw / (T * 0.3)); k++) {
        ellipse(g, x0 + r() * pw, y0 + depth * (0.3 + r() * 0.3), T * 0.06, T * 0.02);
        g.fill();
      }
      for (let k = 0; k < Math.round(pw / (T * 0.2)); k++) {
        circle(g, x0 + r() * pw, y0 + depth * (0.4 + r() * 0.3), T * 0.025);
        fillInk(g, '#E8E4D8', lw * 0.3);
      }
      g.restore();
      slabPath(p, depth, T * 0.08, T * 0.04);
      ink(g, lw);
      // foam skirt
      for (let xx = x0 - T * 0.05; xx < x0 + pw + T * 0.05; xx += T * 0.16) {
        circle(g, xx, y0 + depth * 0.82 + (r() - 0.5) * T * 0.05, T * (0.06 + r() * 0.03));
        fillInk(g, '#F4FAFF', lw * 0.4);
      }
      lip(p, '#D8CCB0', T * 0.04);
      moss(p, '#3E7A6A');
      return;
    }
    case 'ice': {
      const th = bh * 0.7;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x0 + pw, y0);
      g.lineTo(x0 + pw - T * 0.05, y0 + th * 0.6);
      for (let xx = x0 + pw; xx >= x0; xx -= T * 0.2) g.lineTo(xx - T * 0.1, y0 + th * (0.7 + r() * 0.5));
      g.lineTo(x0 + T * 0.04, y0 + th * 0.6);
      g.closePath();
      g.save();
      g.fillStyle = vgrad(g, y0, y0 + th * 1.2, '#F4FCFF', '#A8D8F0', '#4A88B8');
      g.fill();
      g.clip();
      for (let k = 0; k < Math.round(w2(pw, T) * 2); k++) {
        const gx = x0 + r() * pw;
        g.beginPath();
        g.moveTo(gx, y0 + th * 0.8);
        g.lineTo(gx + T * 0.25, y0 + T * 0.05);
        ink(g, lw * 0.9, 'rgba(255,255,255,0.85)');
      }
      g.restore();
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x0 + pw, y0);
      g.lineTo(x0 + pw - T * 0.05, y0 + th * 0.6);
      g.lineTo(x0 + T * 0.04, y0 + th * 0.6);
      g.closePath();
      ink(g, lw);
      lip(p, '#FFFFFF', 0, 0.07);
      for (let xx = x0 + T * 0.15; xx < x0 + pw - T * 0.1; xx += T * 0.3) {
        g.beginPath();
        g.moveTo(xx - T * 0.05, y0 + th * 0.62);
        g.lineTo(xx, y0 + th * 0.62 + T * (0.12 + r() * 0.12));
        g.lineTo(xx + T * 0.05, y0 + th * 0.62);
        fillInk(g, '#DDF2FF', lw * 0.45);
      }
      return;
    }
    default:
      cornice(p, false);
  }
};

/** Carved temple cornice: overhanging lit slab, lotus frieze, tapering corbels (gilt for Lanka). */
const cornice = (p: PlatPaint, gilt: boolean) => {
  const { g, x0, y0, pw, bh, T, lw, r } = p;
  const [st0, sb0, sc0] = p.stone;
  const st = gilt ? '#E8C890' : st0;
  const sb = gilt ? '#B88A5A' : sb0;
  const sc = gilt ? GOLD : sc0;
  const oh = T * 0.06;
  const slabH = T * 0.16;
  const depth = bh * 0.85;
  // corbels
  for (let xx = x0 + T * 0.08; xx < x0 + pw - T * 0.05; xx += T * 0.3) {
    g.beginPath();
    g.moveTo(xx, y0 + T * 0.36);
    g.lineTo(xx + T * 0.16, y0 + T * 0.36);
    g.lineTo(xx + T * 0.12, y0 + depth);
    g.lineTo(xx + T * 0.04, y0 + depth);
    g.closePath();
    g.fillStyle = vgrad(g, y0 + T * 0.36, y0 + depth, sb, shade(sb, -0.2), shade(sb, -0.5));
    g.fill();
    ink(g, lw * 0.6, rgba(INK, 0.7));
    if (gilt) {
      circle(g, xx + T * 0.08, y0 + depth - T * 0.02, T * 0.03);
      g.fillStyle = GOLD;
      g.fill();
    }
  }
  // frieze band
  g.beginPath();
  g.rect(x0, y0 + slabH, pw, T * 0.22);
  g.save();
  g.fillStyle = vgrad(g, y0 + slabH, y0 + slabH + T * 0.22, shade(sb, 0.1), sb, shade(sb, -0.3));
  g.fill();
  g.clip();
  const fr = T * 0.16;
  for (let xx = x0 + fr / 2; xx < x0 + pw; xx += fr) {
    g.beginPath();
    g.moveTo(xx - fr * 0.42, y0 + slabH + T * 0.22);
    g.quadraticCurveTo(xx, y0 + slabH - T * 0.02, xx + fr * 0.42, y0 + slabH + T * 0.22);
    g.fillStyle = gilt ? shade(GOLD, 0.1) : shade(sb, 0.22);
    g.fill();
    ink(g, lw * 0.45, gilt ? rgba('#6A4018', 0.7) : sc);
  }
  // grime in the recesses
  const gm = g.createLinearGradient(0, y0 + slabH, 0, y0 + slabH + T * 0.22);
  gm.addColorStop(0, 'rgba(20,10,10,0.25)');
  gm.addColorStop(1, 'rgba(20,10,10,0)');
  g.fillStyle = gm;
  g.fillRect(x0, y0 + slabH, pw, T * 0.22);
  g.restore();
  g.beginPath();
  g.rect(x0, y0 + slabH, pw, T * 0.22);
  ink(g, lw * 0.8, rgba(INK, 0.8));
  if (gilt) {
    // gilt bead moulding under the slab
    g.fillStyle = GOLD;
    g.fillRect(x0, y0 + slabH + T * 0.2, pw, T * 0.04);
    g.fillStyle = 'rgba(255,240,190,0.7)';
    g.fillRect(x0, y0 + slabH + T * 0.2, pw, T * 0.012);
  }
  // the overhanging top slab (walking surface)
  g.beginPath();
  g.rect(x0 - oh, y0, pw + oh * 2, slabH);
  g.fillStyle = vgrad(g, y0, y0 + slabH, shade(st, 0.3), st, shade(st, -0.2));
  g.fill();
  ink(g, lw);
  g.beginPath();
  g.moveTo(x0 - oh + T * 0.03, y0 + lw * 0.8);
  g.lineTo(x0 + pw + oh - T * 0.03, y0 + lw * 0.8);
  ink(g, lw * 0.6, gilt ? rgba('#FFE6A0', 0.95) : rgba('#FFF6DC', 0.85));
  // weathering stains and pitting
  g.globalAlpha = 0.25;
  for (let k = 0; k < Math.round(pw / (T * 0.5)); k++) {
    const sx = x0 + r() * pw;
    g.beginPath();
    g.moveTo(sx, y0 + slabH);
    g.lineTo(sx + (r() - 0.5) * T * 0.04, y0 + slabH + T * 0.22);
    ink(g, lw * 0.8, '#3A2A20');
  }
  g.globalAlpha = 1;
  for (let k = 0; k < Math.round(pw / (T * 0.15)); k++) {
    circle(g, x0 + r() * pw, y0 + T * 0.05 + r() * slabH * 0.7, T * (0.008 + r() * 0.012));
    g.fillStyle = r() < 0.5 ? 'rgba(40,20,16,0.3)' : 'rgba(255,246,226,0.35)';
    g.fill();
  }
  if (gilt) {
    for (const fx of [x0 + T * 0.02, x0 + pw - T * 0.02]) {
      circle(g, fx, y0 - T * 0.05, T * 0.05);
      fillInk(g, GOLD, lw * 0.4);
    }
  }
};

const w2 = (pw: number, T: number) => pw / T;
