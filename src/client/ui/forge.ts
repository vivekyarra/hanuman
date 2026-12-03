// THE FORGE: a mobile-first, one-hand Trial editor (lazy-loaded; see app.ts).
//
// The level is drawn as an SVG on a 0.5-unit snap grid that scrolls vertically.
// Pick a piece from the palette at the bottom (thumb reach), tap the grid to drop
// it, tap a piece to select it, drag to move it, and fine-tune it from the
// inspector strip. Every edit is checked with the SAME validator the server runs
// (shared/trial.ts), so "Ready to prove" here means the server will accept it.
import type { ForgerProfile } from '../../shared/api';
import { formatTime } from '../../shared/sim/engine';
import {
  FOE_PERIODS,
  FORGER_TIERS,
  GOAL_H,
  GOAL_MIN_Y,
  GOAL_W,
  GRID,
  HAZARD_H,
  HAZARD_WIDTHS,
  MOVE_MAX_DX,
  MOVE_PERIODS,
  PLAT_WIDTHS,
  START_SAFE_Y,
  THEME_NAMES,
  TITLE_MAX,
  TAUNT_MAX,
  TRIAL_HEIGHTS,
  TRIAL_THEMES,
  TRIAL_W,
  budgetOf,
  cleanTaunt,
  cleanTitle,
  isFoe,
  pieceKind,
  trialPostTitle,
  validateLayout,
  type ForgerTier,
  type PieceKind,
  type TrialLayout,
  type TrialTile,
} from '../../shared/trial';
import type { Theme } from '../../shared/types';
import { backSvg, lotusCrest, swordsSvg } from './art';
import { h, uName } from './dom';
import { petalBurst } from './fx';
import { btn } from './kit';
import { sfx } from './sound';
import { laddooSvg, themeSwatch } from './trials';
import './forge.css';

// ================================================================ pieces

type Piece = { kind: PieceKind; label: string; hint: string };

const PIECES: Piece[] = [
  { kind: 'solid', label: 'Ledge', hint: 'A solid stone ledge' },
  { kind: 'moving', label: 'Moving', hint: 'Slides from side to side' },
  { kind: 'crumble', label: 'Crumble', hint: 'Breaks soon after you land' },
  { kind: 'ice', label: 'Ice', hint: 'Slippery: hard to stop on' },
  { kind: 'spike', label: 'Spikes', hint: 'Touch them and you fall' },
  { kind: 'thorn', label: 'Thorns', hint: 'Thorny vines' },
  { kind: 'fire', label: 'Fire', hint: "Lanka's flames" },
  { kind: 'guard', label: 'Guard', hint: 'A patrolling guard: smash with the gada' },
  { kind: 'rakshasa', label: 'Rakshasa', hint: 'A tougher demon' },
  { kind: 'boss', label: 'Champion', hint: "Ravana's champion: locks the goal until beaten (one per Trial)" },
  { kind: 'bird', label: 'Crow', hint: 'A storm crow that swoops across' },
  { kind: 'mote', label: 'Mote', hint: 'A glowing mote to collect' },
  { kind: 'shrine', label: 'Shrine', hint: 'A checkpoint (one per Trial)' },
  { kind: 'goal', label: 'Goal', hint: 'Where the Trial ends (exactly one)' },
];

const COLORS: Record<PieceKind, string> = {
  solid: '#B58E68',
  moving: '#4F8FD1',
  crumble: '#C9A26B',
  ice: '#BFE6F5',
  spike: '#C8D0DA',
  thorn: '#4E8A3A',
  fire: '#F06A1E',
  guard: '#C0392B',
  rakshasa: '#7A1F5C',
  boss: '#3A0E0E',
  bird: '#2B2F4A',
  mote: '#F7D35A',
  shrine: '#E8A317',
  goal: '#F2B33D',
};

/** small chip icon for a piece */
const pieceIcon = (k: PieceKind, size = 26): string => {
  const c = COLORS[k];
  const s = `width='${size}' height='${size}' viewBox='0 0 26 26' aria-hidden='true'`;
  const ink = '#2B1A12';
  switch (k) {
    case 'solid':
    case 'crumble':
    case 'ice':
      return `<svg ${s}><rect x='2' y='9' width='22' height='8' rx='2.5' fill='${c}' stroke='${ink}' stroke-width='1.6'/>${k === 'crumble' ? `<path d='M9 9l2 4-2 4M17 9l-2 4 2 4' stroke='${ink}' stroke-width='1.2' fill='none'/>` : ''}${k === 'ice' ? `<path d='M6 11l4 4M14 11l4 4' stroke='#fff' stroke-width='1.4'/>` : ''}</svg>`;
    case 'moving':
      return `<svg ${s}><rect x='5' y='11' width='16' height='7' rx='2.5' fill='${c}' stroke='${ink}' stroke-width='1.6'/><path d='M2 7h22M2 7l3-2.5M2 7l3 2.5M24 7l-3-2.5M24 7l-3 2.5' stroke='${ink}' stroke-width='1.5' fill='none' stroke-linecap='round'/></svg>`;
    case 'spike':
    case 'thorn':
    case 'fire':
      return `<svg ${s}><path d='M2 20l4-10 4 10 4-10 4 10 4-10 2 10z' fill='${c}' stroke='${ink}' stroke-width='1.5' stroke-linejoin='round'/></svg>`;
    case 'guard':
    case 'rakshasa':
    case 'boss':
      return `<svg ${s}><circle cx='13' cy='14' r='${k === 'boss' ? 10 : 8.5}' fill='${c}' stroke='${ink}' stroke-width='1.6'/><path d='M8 7l2 4M18 7l-2 4' stroke='${ink}' stroke-width='2' stroke-linecap='round'/><circle cx='10' cy='14' r='1.6' fill='#FFE9A8'/><circle cx='16' cy='14' r='1.6' fill='#FFE9A8'/>${k === 'boss' ? `<path d='M7 5l3 3 3-4 3 4 3-3' fill='none' stroke='#F7DC86' stroke-width='1.6'/>` : ''}</svg>`;
    case 'bird':
      return `<svg ${s}><path d='M2 12q6-6 11 1q5-7 11-1q-6 0-11 6q-5-6-11-6z' fill='${c}' stroke='${ink}' stroke-width='1.4'/></svg>`;
    case 'mote':
      return `<svg ${s}><circle cx='13' cy='13' r='6' fill='${c}' stroke='${ink}' stroke-width='1.5'/><circle cx='11' cy='11' r='2' fill='#fff8d8'/></svg>`;
    case 'shrine':
      return `<svg ${s}><path d='M5 22h16M7 22V12h12v10M5 12l8-7 8 7z' fill='${c}' stroke='${ink}' stroke-width='1.5' stroke-linejoin='round'/></svg>`;
    case 'goal':
      return `<svg ${s}><path d='M7 23V3' stroke='${ink}' stroke-width='2'/><path d='M8 4h13l-3 4 3 4H8z' fill='${c}' stroke='${ink}' stroke-width='1.4'/></svg>`;
  }
};

// ================================================================ layout helpers

const snap = (v: number) => Math.round(v / GRID) * GRID;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const clone = (l: TrialLayout): TrialLayout => JSON.parse(JSON.stringify(l)) as TrialLayout;

/** A climbable starting layout: zig-zag ledges and a goal (proven solvable). */
export const scaffold = (theme: Theme = 'lanka', height = 36): TrialLayout => {
  const tiles: TrialTile[] = [];
  let left = true;
  let top = 0;
  for (let y = 2.5; y < height - 4; y += 2.5) {
    tiles.push({ k: 'plat', x: left ? 1 : 5, y, w: 3, type: 'solid' });
    left = !left;
    top = y;
  }
  tiles.push({ k: 'goal', x: 2.5, y: top + 2, w: GOAL_W, h: GOAL_H });
  return { v: 1, theme, height, tiles };
};

const DRAFT_KEY = 'hl:forge';

export const loadDraft = (): TrialLayout => {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (raw) {
      const chk = validateLayout(JSON.parse(raw));
      if (chk.ok) return chk.layout;
      const parsed: unknown = JSON.parse(raw);
      // keep work-in-progress drafts that are merely incomplete
      if (parsed && typeof parsed === 'object' && Array.isArray((parsed as TrialLayout).tiles)) {
        const p = parsed as TrialLayout;
        if (TRIAL_THEMES.includes(p.theme) && (TRIAL_HEIGHTS as readonly number[]).includes(p.height)) return { v: 1, theme: p.theme, height: p.height, tiles: p.tiles.slice(0, 120) };
      }
    }
  } catch {
    /* private mode / corrupt */
  }
  return scaffold();
};

export const saveDraft = (l: TrialLayout) => {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(l));
  } catch {
    /* ignore */
  }
};

export const tierOf = (p: ForgerProfile | null): ForgerTier =>
  p ? { name: p.tier, min: 0, maxPieces: p.maxPieces, maxFoes: p.maxFoes, maxHeight: p.maxHeight, kinds: p.kinds } : FORGER_TIERS[0]!;

/** A new piece of `kind` dropped at world (wx, wy), clamped into bounds. */
const makeTile = (kind: PieceKind, wx: number, wy: number, height: number): TrialTile => {
  const y = (lo: number, hi = height) => clamp(snap(wy), lo, hi);
  switch (kind) {
    case 'solid':
    case 'crumble':
    case 'ice': {
      const w = 2.5;
      return { k: 'plat', x: clamp(snap(wx - w / 2), 0, TRIAL_W - w), y: y(1), w, type: kind };
    }
    case 'moving': {
      const w = 2;
      const x = clamp(snap(wx - w / 2), 0, TRIAL_W - w);
      const dx = x + w + 3 <= TRIAL_W ? 3 : -3;
      return { k: 'plat', x, y: y(1), w, type: 'moving', move: { dx: x + dx < 0 ? -x : dx, dy: 0, period: 240 } };
    }
    case 'spike':
    case 'thorn':
    case 'fire': {
      const w = 1.5;
      return { k: 'hazard', x: clamp(snap(wx - w / 2), 0, TRIAL_W - w), y: y(START_SAFE_Y), w, h: HAZARD_H, type: kind };
    }
    case 'guard':
    case 'rakshasa':
    case 'bird':
    case 'boss': {
      const x = clamp(snap(wx), 0.5, TRIAL_W - 0.5);
      const span = kind === 'boss' ? 3 : 1.5;
      const a = clamp(snap(x - span), 0.5, TRIAL_W - 0.5);
      const b = clamp(snap(x + span), 0.5, TRIAL_W - 0.5);
      return { k: 'enemy', x, y: y(START_SAFE_Y, height - 1), type: kind, path: [a, b], period: kind === 'boss' ? 320 : 260 };
    }
    case 'mote':
      return { k: 'mote', x: clamp(snap(wx), 0.5, TRIAL_W - 0.5), y: y(1) };
    case 'shrine':
      return { k: 'shrine', x: clamp(snap(wx), 0.5, TRIAL_W - 0.5), y: y(6, height - 4) };
    case 'goal':
      return { k: 'goal', x: clamp(snap(wx - GOAL_W / 2), 0, TRIAL_W - GOAL_W), y: y(GOAL_MIN_Y, height - 2), w: GOAL_W, h: GOAL_H };
  }
};

/** Bounding box (world units, y up) for hit-testing and drawing selection. */
const boxOf = (t: TrialTile): { x: number; y: number; w: number; h: number } => {
  switch (t.k) {
    case 'plat':
      return { x: t.x, y: t.y - 0.5, w: t.w, h: 0.9 };
    case 'hazard':
      return { x: t.x, y: t.y - 0.2, w: t.w, h: 0.9 };
    case 'enemy':
      return { x: t.x - 0.6, y: t.y, w: 1.2, h: t.type === 'boss' ? 1.8 : 1.3 };
    case 'mote':
      return { x: t.x - 0.45, y: t.y - 0.45, w: 0.9, h: 0.9 };
    case 'shrine':
      return { x: t.x - 0.6, y: t.y, w: 1.2, h: 1.4 };
    case 'goal':
      return { x: t.x, y: t.y, w: t.w, h: t.h };
  }
};

/** Move a tile so its anchor sits at (x, y), keeping it in bounds. */
const moveTile = (t: TrialTile, x: number, y: number, height: number): TrialTile => {
  const sy = (lo: number, hi = height) => clamp(snap(y), lo, hi);
  switch (t.k) {
    case 'plat': {
      const nx = clamp(snap(x), 0, TRIAL_W - t.w);
      const n: TrialTile = { ...t, x: nx, y: sy(1) };
      if (t.move) {
        let dx = t.move.dx;
        if (nx + dx < 0) dx = -nx;
        if (nx + dx + t.w > TRIAL_W) dx = TRIAL_W - t.w - nx;
        n.move = { ...t.move, dx: dx === 0 ? (nx > 0 ? -GRID : GRID) : dx };
      }
      return n;
    }
    case 'hazard':
      return { ...t, x: clamp(snap(x), 0, TRIAL_W - t.w), y: sy(START_SAFE_Y) };
    case 'enemy': {
      const nx = clamp(snap(x), 0.5, TRIAL_W - 0.5);
      const shift = nx - t.x;
      let [a, b] = [t.path[0]! + shift, t.path[1]! + shift];
      if (a < 0.5) [a, b] = [0.5, b + (0.5 - a)];
      if (b > TRIAL_W - 0.5) [a, b] = [a - (b - (TRIAL_W - 0.5)), TRIAL_W - 0.5];
      return { ...t, x: nx, y: sy(START_SAFE_Y, height - 1), path: [clamp(a, 0.5, nx), clamp(b, nx, TRIAL_W - 0.5)] };
    }
    case 'mote':
      return { ...t, x: clamp(snap(x), 0.5, TRIAL_W - 0.5), y: sy(1) };
    case 'shrine':
      return { ...t, x: clamp(snap(x), 0.5, TRIAL_W - 0.5), y: sy(6, height - 4) };
    case 'goal':
      return { ...t, x: clamp(snap(x), 0, TRIAL_W - GOAL_W), y: sy(GOAL_MIN_Y, height - 2) };
  }
};

/** the anchor point used when dragging */
const anchorOf = (t: TrialTile) => ({ x: t.x, y: t.y });

// ================================================================ editor

export type ForgeOpts = {
  profile: ForgerProfile | null;
  loggedIn: boolean;
  layout: TrialLayout;
  onTest(layout: TrialLayout): void;
  onBack(): void;
  onMine(): void;
};

const NS = 'http://www.w3.org/2000/svg';
const sv = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, ...kids: SVGElement[]): SVGElementTagNameMap[K] => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  for (const c of kids) el.append(c);
  return el;
};

export const renderForge = (o: ForgeOpts): { el: HTMLElement; mount(): void; destroy(): void } => {
  const tier = tierOf(o.profile);
  let layout = clone(o.layout);
  if (layout.height > tier.maxHeight) layout = scaffold(layout.theme, 36);
  let tool: PieceKind | null = null;
  let sel = -1;
  const undo: string[] = [];
  const pushUndo = () => {
    undo.push(JSON.stringify(layout));
    if (undo.length > 60) undo.shift();
    undoBtn.disabled = false;
  };

  // ---------------------------------------------------------------- chrome
  const themeSel = h('select', { class: 'fg-select', 'aria-label': 'World' }) as HTMLSelectElement;
  for (const t of TRIAL_THEMES) themeSel.append(h('option', { value: t }, THEME_NAMES[t]));
  themeSel.value = layout.theme;
  themeSel.addEventListener('change', () => {
    pushUndo();
    layout.theme = themeSel.value as Theme;
    changed();
  });
  const lenSel = h('select', { class: 'fg-select fg-len', 'aria-label': 'Length' }) as HTMLSelectElement;
  for (const n of TRIAL_HEIGHTS) {
    const opt = h('option', { value: String(n) }, `${n} m${n > tier.maxHeight ? ' 🔒' : ''}`);
    if (n > tier.maxHeight) opt.disabled = true;
    lenSel.append(opt);
  }
  lenSel.value = String(layout.height);
  lenSel.addEventListener('change', () => {
    const nh = Number(lenSel.value);
    if (nh === layout.height) return;
    pushUndo();
    layout.height = nh;
    layout.tiles = layout.tiles
      .map((t) => (t.k === 'goal' ? moveTile(t, t.x, Math.min(t.y, nh - 4), nh) : t))
      .filter((t) => t.k === 'goal' || t.y <= nh - (t.k === 'enemy' ? 1 : t.k === 'shrine' ? 4 : 0));
    sel = -1;
    changed();
  });

  const budget = h('div', { class: 'fg-budget', 'aria-live': 'polite' });
  const status = h('div', { class: 'fg-status', role: 'status' });
  const undoBtn = btn('↶ Undo', () => {
    const prev = undo.pop();
    if (!prev) return;
    layout = JSON.parse(prev) as TrialLayout;
    themeSel.value = layout.theme;
    lenSel.value = String(layout.height);
    sel = -1;
    undoBtn.disabled = undo.length === 0;
    changed();
  }, { kind: 'paper', size: 'sm', cls: 'fg-undo', aria: 'Undo' });
  undoBtn.disabled = true;
  const resetBtn = btn('New', () => {
    pushUndo();
    layout = scaffold(layout.theme, Math.min(layout.height, tier.maxHeight));
    sel = -1;
    changed();
  }, { kind: 'link', size: 'sm', cls: 'fg-new', aria: 'Start over from the starter layout' });

  // ---------------------------------------------------------------- canvas
  const stage = h('div', { class: 'fg-stage' });
  const svg = sv('svg', { class: 'fg-svg', role: 'img', 'aria-label': 'Trial layout' });
  stage.append(svg);
  let S = 40; // px per world unit

  const draw = () => {
    const H = layout.height;
    const top = H + 1.5;
    svg.setAttribute('viewBox', `0 0 ${TRIAL_W} ${top}`);
    svg.setAttribute('width', String(Math.round(TRIAL_W * S)));
    svg.setAttribute('height', String(Math.round(top * S)));
    svg.style.background = '';
    svg.replaceChildren();
    const Y = (y: number) => top - y;
    // backdrop
    const [c1, c2] = themeSwatch(layout.theme).match(/#[0-9A-Fa-f]{6}/g) ?? ['#333', '#111'];
    const grad = sv('linearGradient', { id: 'fgsky', x1: 0, y1: 0, x2: 0, y2: 1 }, sv('stop', { offset: 0, 'stop-color': c2! }), sv('stop', { offset: 1, 'stop-color': c1! }));
    svg.append(sv('defs', {}, grad));
    svg.append(sv('rect', { x: 0, y: 0, width: TRIAL_W, height: top, fill: 'url(#fgsky)' }));
    // fair start zone
    svg.append(sv('rect', { x: 0, y: Y(START_SAFE_Y), width: TRIAL_W, height: START_SAFE_Y, fill: 'rgba(120,200,120,0.16)' }));
    // grid
    const g = sv('g', { class: 'fg-grid' });
    for (let x = 0; x <= TRIAL_W; x += GRID) g.append(sv('line', { x1: x, y1: 0, x2: x, y2: top, 'stroke-width': x % 1 === 0 ? 0.03 : 0.012 }));
    for (let y = 0; y <= H; y += GRID) g.append(sv('line', { x1: 0, y1: Y(y), x2: TRIAL_W, y2: Y(y), 'stroke-width': y % 5 === 0 ? 0.045 : y % 1 === 0 ? 0.02 : 0.01 }));
    svg.append(g);
    for (let y = 5; y <= H; y += 5) {
      const t = sv('text', { x: 0.12, y: Y(y) - 0.12, class: 'fg-ruler' });
      t.textContent = `${y}`;
      svg.append(t);
    }
    // the top bound and the floor
    svg.append(sv('line', { x1: 0, y1: Y(H), x2: TRIAL_W, y2: Y(H), class: 'fg-bound' }));
    svg.append(sv('rect', { x: 0, y: Y(0), width: TRIAL_W, height: 0.6, fill: '#2B1A12', opacity: 0.85 }));
    const safe = sv('text', { x: TRIAL_W - 0.15, y: Y(START_SAFE_Y) + 0.55, class: 'fg-safe', 'text-anchor': 'end' });
    safe.textContent = 'fair start: no hazards or foes';
    svg.append(safe);
    // hero start
    const hero = sv('g', { class: 'fg-hero' }, sv('circle', { cx: 4.5, cy: Y(0.55), r: 0.45, fill: '#E8742A', stroke: '#2B1A12', 'stroke-width': 0.08 }), sv('path', { d: `M4.15 ${Y(0.9)}q0.35 -0.6 0.7 0`, stroke: '#FFE9A8', 'stroke-width': 0.08, fill: 'none' }));
    svg.append(hero);

    layout.tiles.forEach((t, i) => {
      const k = pieceKind(t);
      const c = COLORS[k];
      const grp = sv('g', { class: `fg-piece ${i === sel ? 'sel' : ''}`, 'data-i': i });
      switch (t.k) {
        case 'plat': {
          if (t.move) {
            grp.append(sv('rect', { x: t.x + Math.min(0, t.move.dx), y: Y(t.y) + 0.05, width: t.w + Math.abs(t.move.dx), height: 0.3, rx: 0.15, fill: 'rgba(79,143,209,0.25)', stroke: 'rgba(255,255,255,0.5)', 'stroke-width': 0.04, 'stroke-dasharray': '0.15 0.12' }));
            grp.append(sv('rect', { x: t.x + t.move.dx, y: Y(t.y), width: t.w, height: 0.4, rx: 0.15, fill: c, opacity: 0.35 }));
          }
          grp.append(sv('rect', { x: t.x, y: Y(t.y), width: t.w, height: 0.42, rx: 0.15, fill: c, stroke: '#2B1A12', 'stroke-width': 0.07 }));
          if (t.type === 'crumble') grp.append(sv('path', { d: `M${t.x + t.w * 0.33} ${Y(t.y)}l0.12 0.2-0.12 0.22M${t.x + t.w * 0.66} ${Y(t.y)}l-0.12 0.2 0.12 0.22`, stroke: '#2B1A12', 'stroke-width': 0.05, fill: 'none' }));
          break;
        }
        case 'hazard': {
          let d = `M${t.x} ${Y(t.y)}`;
          const n = Math.max(2, Math.round(t.w * 2));
          for (let j = 0; j < n; j++) d += `L${t.x + ((j + 0.5) * t.w) / n} ${Y(t.y + t.h)}L${t.x + ((j + 1) * t.w) / n} ${Y(t.y)}`;
          grp.append(sv('path', { d: `${d}Z`, fill: c, stroke: '#2B1A12', 'stroke-width': 0.06, 'stroke-linejoin': 'round' }));
          break;
        }
        case 'enemy': {
          const [a, b] = t.path;
          grp.append(sv('line', { x1: a!, y1: Y(t.y) - 0.1, x2: b!, y2: Y(t.y) - 0.1, stroke: c, 'stroke-width': 0.12, 'stroke-dasharray': '0.2 0.12', opacity: 0.85 }));
          grp.append(sv('line', { x1: a!, y1: Y(t.y) - 0.3, x2: a!, y2: Y(t.y) + 0.1, stroke: c, 'stroke-width': 0.08 }));
          grp.append(sv('line', { x1: b!, y1: Y(t.y) - 0.3, x2: b!, y2: Y(t.y) + 0.1, stroke: c, 'stroke-width': 0.08 }));
          const r = t.type === 'boss' ? 0.85 : 0.6;
          grp.append(sv('circle', { cx: t.x, cy: Y(t.y + r), r, fill: c, stroke: '#2B1A12', 'stroke-width': 0.07 }));
          grp.append(sv('circle', { cx: t.x - r * 0.35, cy: Y(t.y + r * 1.05), r: r * 0.16, fill: '#FFE9A8' }));
          grp.append(sv('circle', { cx: t.x + r * 0.35, cy: Y(t.y + r * 1.05), r: r * 0.16, fill: '#FFE9A8' }));
          if (t.type === 'boss') grp.append(sv('path', { d: `M${t.x - 0.5} ${Y(t.y + 1.75)}l0.25 0.3 0.25-0.4 0.25 0.4 0.25-0.3`, stroke: '#F7DC86', 'stroke-width': 0.08, fill: 'none' }));
          break;
        }
        case 'mote':
          grp.append(sv('circle', { cx: t.x, cy: Y(t.y), r: 0.3, fill: c, stroke: '#2B1A12', 'stroke-width': 0.05 }));
          break;
        case 'shrine':
          grp.append(sv('path', { d: `M${t.x - 0.55} ${Y(t.y)}h1.1v-0.9l-0.55-0.5-0.55 0.5z`, fill: c, stroke: '#2B1A12', 'stroke-width': 0.06 }));
          break;
        case 'goal':
          grp.append(sv('rect', { x: t.x, y: Y(t.y + t.h), width: t.w, height: t.h, fill: 'rgba(242,179,61,0.28)', stroke: c, 'stroke-width': 0.08, 'stroke-dasharray': '0.25 0.15', rx: 0.2 }));
          grp.append(sv('path', { d: `M${t.x + t.w / 2} ${Y(t.y + 0.1)}V${Y(t.y + t.h - 0.3)}`, stroke: '#2B1A12', 'stroke-width': 0.1 }));
          grp.append(sv('path', { d: `M${t.x + t.w / 2 + 0.05} ${Y(t.y + t.h - 0.3)}h1l-0.25 0.35 0.25 0.35h-1z`, fill: c, stroke: '#2B1A12', 'stroke-width': 0.05 }));
          break;
      }
      if (i === sel) {
        const bx = boxOf(t);
        grp.append(sv('rect', { x: bx.x - 0.12, y: Y(bx.y + bx.h) - 0.12, width: bx.w + 0.24, height: bx.h + 0.24, rx: 0.15, class: 'fg-selbox' }));
      }
      svg.append(grp);
    });
  };

  // ---------------------------------------------------------------- inspector
  const inspector = h('div', { class: 'fg-insp' });
  const step = (arr: readonly number[], v: number, d: number) => arr[clamp(arr.indexOf(v) + d, 0, arr.length - 1)] ?? v;
  const mut = (fn: (t: TrialTile) => TrialTile | null) => {
    const t = layout.tiles[sel];
    if (!t) return;
    const n = fn(t);
    if (n && JSON.stringify(n) === JSON.stringify(t)) return;
    pushUndo();
    if (n) layout.tiles[sel] = n;
    else {
      layout.tiles.splice(sel, 1);
      sel = -1;
    }
    sfx.play('tap');
    changed();
  };
  const iBtn = (label: string, aria: string, fn: (t: TrialTile) => TrialTile | null) => {
    const b = h('button', { type: 'button', class: 'fg-ib', 'aria-label': aria }, label);
    b.addEventListener('click', () => mut(fn));
    return b;
  };
  const renderInspector = () => {
    const t = layout.tiles[sel];
    if (!t) {
      inspector.replaceChildren(h('span', { class: 'fg-hint' }, tool ? `Tap the grid to place: ${PIECES.find((p) => p.kind === tool)?.hint ?? ''}` : 'Pick a piece below, then tap the grid. Tap a piece to edit it; drag to move.'));
      return;
    }
    const k = pieceKind(t);
    const kids: (HTMLElement | null)[] = [h('span', { class: 'fg-iname', html: pieceIcon(k, 20) }, PIECES.find((p) => p.kind === k)?.label ?? k)];
    if (t.k === 'plat' || t.k === 'hazard') {
      const widths = t.k === 'plat' ? PLAT_WIDTHS : HAZARD_WIDTHS;
      kids.push(
        h('span', { class: 'fg-igrp' }, 'Width', iBtn('−', 'Narrower', (x) => resize(x, step(widths, (x as { w: number }).w, -1))), h('b', null, String(t.w)), iBtn('+', 'Wider', (x) => resize(x, step(widths, (x as { w: number }).w, 1)))),
      );
    }
    if (t.k === 'plat' && t.move) {
      const m = t.move;
      kids.push(
        h(
          'span',
          { class: 'fg-igrp' },
          'Slide',
          iBtn('−', 'Shorter slide', (x) => slide(x, -1)),
          h('b', null, `${m.dx > 0 ? '→' : '←'}${Math.abs(m.dx)}`),
          iBtn('+', 'Longer slide', (x) => slide(x, 1)),
          iBtn('⇄', 'Flip direction', (x) => slide(x, 0, true)),
        ),
        iBtn(`⏱ ${speedName(MOVE_PERIODS, m.period)}`, 'Change speed', (x) => (x.k === 'plat' && x.move ? { ...x, move: { ...x.move, period: cycle(MOVE_PERIODS, x.move.period) } } : x)),
      );
    }
    if (t.k === 'enemy') {
      kids.push(
        h('span', { class: 'fg-igrp' }, 'Patrol', iBtn('−', 'Shorter patrol', (x) => patrol(x, -0.5)), h('b', null, String(t.path[1]! - t.path[0]!)), iBtn('+', 'Longer patrol', (x) => patrol(x, 0.5))),
        iBtn(`⏱ ${speedName(FOE_PERIODS, t.period)}`, 'Change speed', (x) => (x.k === 'enemy' ? { ...x, period: cycle(FOE_PERIODS, x.period) } : x)),
      );
    }
    kids.push(iBtn('🗑', 'Delete piece', () => null));
    const done = h('button', { type: 'button', class: 'fg-ib fg-done', 'aria-label': 'Done editing' }, '✓');
    done.addEventListener('click', () => {
      sel = -1;
      changed();
    });
    kids.push(done);
    inspector.replaceChildren(...kids.filter((x): x is HTMLElement => !!x));
  };
  const speedName = (arr: readonly number[], p: number) => (['fast', 'med', 'slow'][arr.indexOf(p)] ?? 'med');
  const cycle = (arr: readonly number[], v: number) => arr[(arr.indexOf(v) + 1) % arr.length] ?? arr[0]!;
  const resize = (t: TrialTile, w: number): TrialTile => {
    if (t.k !== 'plat' && t.k !== 'hazard') return t;
    const n = { ...t, w, x: clamp(t.x, 0, TRIAL_W - w) };
    return t.k === 'plat' ? moveTile(n, n.x, n.y, layout.height) : n;
  };
  const slide = (t: TrialTile, d: number, flip = false): TrialTile => {
    if (t.k !== 'plat' || !t.move) return t;
    const sign = Math.sign(t.move.dx) * (flip ? -1 : 1);
    let mag = clamp(Math.abs(t.move.dx) + d, 1, MOVE_MAX_DX);
    const room = sign > 0 ? TRIAL_W - t.w - t.x : t.x;
    mag = Math.min(mag, room);
    if (mag < GRID) return t;
    return { ...t, move: { ...t.move, dx: sign * mag } };
  };
  const patrol = (t: TrialTile, d: number): TrialTile => {
    if (t.k !== 'enemy') return t;
    const maxSpan = t.type === 'boss' ? TRIAL_W - 1 : 5;
    let [a, b] = [t.path[0]! - d, t.path[1]! + d];
    a = clamp(a, 0.5, t.x);
    b = clamp(b, t.x, TRIAL_W - 0.5);
    if (b - a > maxSpan) return t;
    return { ...t, path: [a, b] };
  };

  // ---------------------------------------------------------------- palette
  const palette = h('div', { class: 'fg-palette', role: 'toolbar', 'aria-label': 'Pieces' });
  const chips = PIECES.map((p) => {
    const locked = !tier.kinds.includes(p.kind);
    const need = FORGER_TIERS.find((t) => t.kinds.includes(p.kind))?.name ?? '';
    const chip = h(
      'button',
      { type: 'button', class: `fg-chip ${locked ? 'locked' : ''}`, 'data-kind': p.kind, 'aria-label': locked ? `${p.label}: unlocks at ${need}` : p.label, 'aria-pressed': 'false', title: p.hint },
      h('span', { class: 'fg-chip-ico', html: pieceIcon(p.kind) }),
      h('span', { class: 'fg-chip-l' }, locked ? `🔒 ${need}` : p.label),
    );
    chip.addEventListener('click', () => {
      if (locked) {
        flash(`${p.label} unlocks at forger rank ${need}. Earn Prasad when vanaras play your Trials!`);
        return;
      }
      sfx.play('tap');
      tool = tool === p.kind ? null : p.kind;
      sel = -1;
      syncChips();
      changed();
    });
    return chip;
  });
  palette.append(...chips);
  const syncChips = () => {
    for (const c of chips) {
      const on = c.dataset.kind === tool;
      c.classList.toggle('on', on);
      c.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  };

  // ---------------------------------------------------------------- status
  let flashUntil = 0;
  const flash = (msg: string) => {
    flashUntil = Date.now() + 2600;
    status.textContent = msg;
    status.className = 'fg-status warn';
  };
  let ready = false;
  const proveBtn = btn(h('span', { class: 'btn-label' }, '▶ Test & Prove'), () => {
    const chk = validateLayout(layout, tier);
    if (!chk.ok) {
      flash(chk.reason);
      sfx.play('fall');
      return;
    }
    saveDraft(chk.layout);
    o.onTest(chk.layout);
  }, { kind: 'primary', size: 'lg', cls: 'fg-prove', aria: 'Test and prove your Trial' });

  const changed = () => {
    draw();
    renderInspector();
    saveDraft(layout);
    const b = budgetOf(layout);
    budget.replaceChildren(
      h('span', { class: b.pieces > tier.maxPieces ? 'over' : '' }, h('b', null, String(b.pieces)), `/${tier.maxPieces} pieces`),
      ' · ',
      h('span', { class: b.foes > tier.maxFoes ? 'over' : '' }, h('b', null, String(b.foes)), `/${tier.maxFoes} foes`),
    );
    const chk = validateLayout(layout, tier);
    ready = chk.ok;
    proveBtn.classList.toggle('ready', ready);
    if (Date.now() < flashUntil) return;
    status.className = `fg-status ${ready ? 'ok' : ''}`;
    status.textContent = chk.ok ? 'Ready: clear it yourself to prove it is fair.' : chk.reason;
  };

  // ---------------------------------------------------------------- pointer
  const world = (e: PointerEvent) => {
    const r = svg.getBoundingClientRect();
    const top = layout.height + 1.5;
    return { x: ((e.clientX - r.left) / r.width) * TRIAL_W, y: top - ((e.clientY - r.top) / r.height) * top };
  };
  const hit = (wx: number, wy: number): number => {
    const pad = 0.25;
    for (let i = layout.tiles.length - 1; i >= 0; i--) {
      const bx = boxOf(layout.tiles[i]!);
      if (wx >= bx.x - pad && wx <= bx.x + bx.w + pad && wy >= bx.y - pad && wy <= bx.y + bx.h + pad) return i;
    }
    return -1;
  };
  type Drag = { i: number; ox: number; oy: number; sx: number; sy: number; moved: boolean; before: string; id: number };
  let drag: Drag | null = null;
  let tapStart: { x: number; y: number; id: number } | null = null;

  svg.addEventListener('pointerdown', (e) => {
    const w = world(e);
    const i = hit(w.x, w.y);
    // with a piece picked, taps place it (foes stand ON ledges); a tap on a piece
    // of the same kind selects/drags it instead
    if (i >= 0 && (tool === null || pieceKind(layout.tiles[i]!) === tool)) {
      const t = layout.tiles[i]!;
      const a = anchorOf(t);
      drag = { i, ox: w.x - a.x, oy: w.y - a.y, sx: e.clientX, sy: e.clientY, moved: false, before: JSON.stringify(layout), id: e.pointerId };
      try {
        svg.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      e.preventDefault();
      return;
    }
    tapStart = { x: e.clientX, y: e.clientY, id: e.pointerId };
  });
  svg.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6) return;
    drag.moved = true;
    const w = world(e);
    const t = layout.tiles[drag.i];
    if (!t) return;
    const n = moveTile(t, w.x - drag.ox, w.y - drag.oy, layout.height);
    if (n.x !== t.x || n.y !== t.y) {
      layout.tiles[drag.i] = n;
      sel = drag.i;
      draw();
    }
    // keep the dragged piece in view
    const r = stage.getBoundingClientRect();
    if (e.clientY < r.top + 40) stage.scrollTop -= 12;
    else if (e.clientY > r.bottom - 40) stage.scrollTop += 12;
  });
  const endDrag = (e: PointerEvent) => {
    if (drag && e.pointerId === drag.id) {
      const d = drag;
      drag = null;
      if (d.moved) {
        if (JSON.stringify(layout) !== d.before) {
          undo.push(d.before);
          undoBtn.disabled = false;
        }
        sel = d.i;
      } else {
        sel = sel === d.i ? -1 : d.i;
        tool = null;
        syncChips();
        sfx.play('tap');
      }
      changed();
      return;
    }
    if (tapStart && e.pointerId === tapStart.id && e.type === 'pointerup') {
      const moved = Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y) > 8;
      tapStart = null;
      if (moved) return;
      if (sel >= 0 && tool === null) {
        sel = -1;
        changed();
        return;
      }
      if (!tool) return;
      place(tool, world(e));
    }
    tapStart = null;
  };
  svg.addEventListener('pointerup', endDrag);
  svg.addEventListener('pointercancel', (e) => {
    if (drag && e.pointerId === drag.id) {
      layout = JSON.parse(drag.before) as TrialLayout;
      drag = null;
      changed();
    }
    tapStart = null;
  });

  const place = (kind: PieceKind, w: { x: number; y: number }) => {
    const b = budgetOf(layout);
    if (b.pieces >= tier.maxPieces) return flash(`Piece budget reached (${tier.maxPieces}). Rank up for more!`);
    if (isFoe(kind) && b.foes >= tier.maxFoes) return flash(`Foe budget reached (${tier.maxFoes}).`);
    if ((kind === 'spike' || kind === 'thorn' || kind === 'fire' || isFoe(kind)) && w.y < START_SAFE_Y - 0.25) return flash('Keep the start fair: no hazards or foes in the green zone.');
    if (kind === 'boss' && layout.tiles.some((t) => t.k === 'enemy' && t.type === 'boss')) return flash('Only one champion per Trial.');
    if (kind === 'shrine' && layout.tiles.some((t) => t.k === 'shrine')) return flash('Only one shrine per Trial. Drag it to move it.');
    if (kind === 'goal' && w.y < GOAL_MIN_Y - 1) return flash(`The goal must be at least ${GOAL_MIN_Y} m up.`);
    const t = makeTile(kind, w.x, w.y, layout.height);
    const key = `${t.k}:${t.x}:${t.y}`;
    if (layout.tiles.some((x) => `${x.k}:${x.x}:${x.y}` === key)) return flash('Something is already there.');
    pushUndo();
    if (kind === 'goal') {
      // exactly one goal: placing moves it
      const gi = layout.tiles.findIndex((x) => x.k === 'goal');
      if (gi >= 0) layout.tiles.splice(gi, 1);
    }
    layout.tiles.push(t);
    sel = layout.tiles.length - 1;
    if (kind === 'goal' || kind === 'shrine' || kind === 'boss') {
      tool = null;
      syncChips();
    }
    sfx.play('mote');
    changed();
  };

  // ---------------------------------------------------------------- frame
  const el = h(
    'section',
    { class: 'screen forge', 'aria-label': 'The Forge: build a Trial' },
    h(
      'header',
      { class: 'fg-top' },
      btn('', () => o.onBack(), { kind: 'icon', icon: backSvg(), cls: 'fg-back', aria: 'Leave the Forge' }),
      h('div', { class: 'fg-titlebox' }, h('h2', { class: 'fg-title' }, '⚒ The Forge'), budget),
      undoBtn,
    ),
    h('div', { class: 'fg-opts' }, themeSel, lenSel, resetBtn, o.loggedIn ? btn('My Trials', () => o.onMine(), { kind: 'link', size: 'sm', cls: 'fg-mine' }) : null),
    stage,
    h('div', { class: 'fg-dock' }, status, inspector, palette, proveBtn),
  );

  const fit = () => {
    const w = stage.clientWidth || 358;
    S = Math.max(28, Math.min(56, (w - 2) / TRIAL_W));
    draw();
  };
  let ro: ResizeObserver | null = null;
  return {
    el,
    mount() {
      fit();
      changed();
      stage.scrollTop = stage.scrollHeight;
      try {
        ro = new ResizeObserver(() => fit());
        ro.observe(stage);
      } catch {
        /* old browsers */
      }
    },
    destroy() {
      ro?.disconnect();
    },
  };
};

// ================================================================ proving / publish / published

export const renderProving = (text = 'The judges of Lanka re-run your climb…'): HTMLElement =>
  h(
    'section',
    { class: 'screen trials fg-proving', 'aria-label': 'Proving' },
    h('div', { class: 'tr-card framed indigo' }, h('div', { class: 'crest', html: lotusCrest(96) }), h('h2', { class: 'tr-title' }, 'Proving'), h('p', { class: 'fg-wait' }, text), h('div', { class: 'fg-spinner', 'aria-hidden': 'true' })),
  );

export type PublishOpts = {
  layout: TrialLayout;
  forgerMs: number;
  falls: number;
  creator: string | null;
  profile: ForgerProfile | null;
  subreddit: string;
  onPublish(title: string, taunt: string): Promise<string | null>;
  onRetest(): void;
  onEdit(): void;
};

const msFmt = (ms: number) => formatTime(Math.round((ms * 60) / 1000));

export const renderPublish = (o: PublishOpts): HTMLElement => {
  const left = o.profile ? Math.max(0, o.profile.publishLimit - o.profile.publishedToday) : 3;
  const title = h('input', { type: 'text', class: 'fg-input', maxlength: String(TITLE_MAX), placeholder: 'e.g. The Burning Stair', 'aria-label': 'Trial title', autocomplete: 'off', enterkeyhint: 'next' }) as HTMLInputElement;
  const taunt = h('input', { type: 'text', class: 'fg-input', maxlength: String(TAUNT_MAX), placeholder: 'Optional taunt: "Even Angada fell here."', 'aria-label': 'Taunt (optional)', autocomplete: 'off', enterkeyhint: 'done' }) as HTMLInputElement;
  const preview = h('p', { class: 'fg-preview' });
  const err = h('p', { class: 'fg-err', role: 'alert' });
  const b = budgetOf(o.layout);
  const check = () => {
    const t = cleanTitle(title.value);
    const tt = cleanTaunt(taunt.value);
    preview.textContent = trialPostTitle(t.ok ? t.text : title.value.trim() || '…', o.creator ?? 'you');
    err.textContent = title.value.trim() && !t.ok ? t.reason : taunt.value.trim() && !tt.ok ? tt.reason : '';
    pub.disabled = !t.ok || !tt.ok || left === 0;
  };
  const pub = btn(h('span', { class: 'btn-label' }, `Publish to r/${o.subreddit}`), async (_e, el) => {
    const t = cleanTitle(title.value);
    const tt = cleanTaunt(taunt.value);
    if (!t.ok || !tt.ok) return check();
    el.disabled = true;
    el.classList.add('busy');
    const reason = await o.onPublish(t.text, tt.ok ? tt.text : '');
    el.classList.remove('busy');
    if (reason) {
      err.textContent = reason;
      el.disabled = false;
    }
  }, { kind: 'primary', size: 'lg', cls: 'fg-pub' });
  title.addEventListener('input', check);
  taunt.addEventListener('input', check);
  check();
  const card = h(
    'div',
    { class: 'tr-card framed indigo fg-pubcard' },
    h('div', { class: 'crest', html: lotusCrest(96) }),
    h('p', { class: 'tr-kicker' }, 'Proven ✓'),
    h('h2', { class: 'tr-title' }, 'Publish your Trial'),
    h(
      'div',
      { class: 'fg-mark', style: themeSwatch(o.layout.theme) },
      h('span', { html: swordsSvg(28) }),
      h('div', null, h('span', { class: 'fg-mark-k' }, "Forger's mark"), h('b', { class: 'fg-mark-v' }, msFmt(o.forgerMs))),
      h('span', { class: 'fg-mark-sub' }, `${THEME_NAMES[o.layout.theme]} · ${o.layout.height} m · ${b.pieces} pieces · ${b.foes} foes`),
    ),
    h('label', { class: 'fg-label' }, 'Title', title),
    h('label', { class: 'fg-label' }, 'Taunt', taunt),
    h('div', { class: 'fg-post' }, h('span', { class: 'fg-post-k' }, 'Your post'), preview),
    err,
    pub,
    h('p', { class: 'fg-left' }, left === 0 ? 'You have published 3 Trials today. Come back tomorrow!' : `${left} of ${o.profile?.publishLimit ?? 3} publishes left today. Challengers earn you Prasad.`),
    h('div', { class: 'tr-links' }, btn('↻ Prove again', () => o.onRetest(), { kind: 'link' }), btn('✎ Back to the Forge', () => o.onEdit(), { kind: 'link' })),
  );
  return h('section', { class: 'screen trials', 'aria-label': 'Publish your Trial' }, btn('', () => o.onEdit(), { kind: 'icon', icon: backSvg(), cls: 'tr-back', aria: 'Back to the Forge' }), card);
};

export type PublishedOpts = { title: string; creator: string | null; prasad: number; onOpen(): void; onMine(): void; onHub(): void };

export const renderPublished = (o: PublishedOpts): { el: HTMLElement; play(): void } => {
  const card = h(
    'div',
    { class: 'tr-card framed indigo fg-done' },
    h('div', { class: 'crest', html: lotusCrest(96) }),
    h('p', { class: 'tr-kicker' }, 'The army is challenged'),
    h('h2', { class: 'tr-title' }, 'Your Trial is live!'),
    h('p', { class: 'fg-live-title' }, `⚔ ${o.title}`),
    h('p', { class: 'tr-by' }, `by ${uName(o.creator)}`),
    h('p', { class: 'fg-earn', html: `${laddooSvg(22)} You earn <b>Prasad</b> for every vanara who tries it, more when they clear it, and a bonus for each day it stays undefeated.` }),
    btn(h('span', { class: 'btn-label' }, 'Open the Trial post'), () => o.onOpen(), { kind: 'primary', size: 'lg' }),
    h('div', { class: 'tr-links' }, btn('My Trials', () => o.onMine(), { kind: 'link' }), btn('All Trials', () => o.onHub(), { kind: 'link' })),
  );
  const el = h('section', { class: 'screen trials', 'aria-label': 'Trial published' }, card);
  return {
    el,
    play() {
      const r = card.getBoundingClientRect();
      petalBurst(r.left + r.width / 2, r.top + 120, 60);
      sfx.play('finish');
    },
  };
};
