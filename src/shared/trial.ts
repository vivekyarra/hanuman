// TRIALS OF LANKA — player-forged challenges.
//
// A Trial is the trial Ravana's forces set for the vanara army: a short climb a
// Redditor forges from the game's own pieces, proves by clearing it, and publishes
// as its own Reddit post. Its layout is a strict subset of the existing level
// schema (`Tile`), so `trialLevel()` turns it into an ordinary `Level` and the
// deterministic sim, renderer and server re-simulation are all reused as-is.
//
// This file is shared: the Forge (client) and the server run the SAME validator,
// so whatever the editor allows the server accepts, and nothing else.
import type { Level, Theme } from './types';

/** Trial format version. Bump (and branch in `validateLayout`) when the format grows. */
export const TRIAL_V = 1;

export const TRIAL_THEMES: readonly Theme[] = ['sky', 'storm', 'wind', 'forest', 'rock', 'shore', 'ocean', 'lanka', 'himalaya'];
export const THEME_NAMES: Record<Theme, string> = {
  sky: 'Dawn Sky',
  storm: "Indra's Storm",
  wind: 'Wind Peaks',
  forest: 'Kishkindha Forest',
  rock: 'Rishyamukha Rocks',
  shore: 'Southern Shore',
  ocean: 'The Ocean',
  lanka: 'Golden Lanka',
  himalaya: 'Himalaya',
};

// ---------------------------------------------------------------- geometry & limits
export const TRIAL_W = 9;
/** every coordinate snaps to this grid (world units) */
export const GRID = 0.5;
/** the editor's length choices */
export const TRIAL_HEIGHTS = [36, 60, 90, 120] as const;
export const MIN_HEIGHT = 36;
export const MAX_HEIGHT = 120;
/** fair start: no hazard or foe may sit below this height */
export const START_SAFE_Y = 5;
/** the goal must be at least this high (no 3-second trials) */
export const GOAL_MIN_Y = 12;
export const GOAL_W = 4;
export const GOAL_H = 3;
export const MAX_MOTES = 30;
export const MAX_SHRINES = 1;
export const MIN_PLATS = 3;
/** hard cap on the serialized layout (bytes of JSON) */
export const MAX_LAYOUT_JSON = 16_000;
export const PLAT_WIDTHS: readonly number[] = [1.5, 2, 2.5, 3, 4];
export const HAZARD_WIDTHS: readonly number[] = [1, 1.5, 2, 3];
export const HAZARD_H = 0.5;
export const MOVE_PERIODS: readonly number[] = [180, 240, 300];
export const MOVE_MAX_DX = 5;
export const FOE_PERIODS: readonly number[] = [200, 260, 320];
export const FOE_MAX_SPAN = 5;

export const TITLE_MIN = 3;
export const TITLE_MAX = 40;
export const TAUNT_MAX = 80;

// ---------------------------------------------------------------- pieces
export type TrialPlatKind = 'solid' | 'moving' | 'crumble' | 'ice';
export type TrialHazardKind = 'spike' | 'thorn' | 'fire';
export type TrialFoeKind = 'guard' | 'rakshasa' | 'boss' | 'bird';

/** Subset of `Tile` a Trial may contain (structurally assignable to Tile). */
export type TrialTile =
  | { k: 'plat'; x: number; y: number; w: number; type: TrialPlatKind; move?: { dx: number; dy: number; period: number } }
  | { k: 'hazard'; x: number; y: number; w: number; h: number; type: TrialHazardKind }
  | { k: 'enemy'; x: number; y: number; type: TrialFoeKind; path: number[]; period: number }
  | { k: 'mote'; x: number; y: number }
  | { k: 'shrine'; x: number; y: number }
  | { k: 'goal'; x: number; y: number; w: number; h: number };

/** The forged level itself (what is proved, stored and re-simulated). */
export type TrialLayout = { v: 1; theme: Theme; height: number; tiles: TrialTile[] };

/** Palette keys: one per placeable piece. */
export type PieceKind = TrialPlatKind | TrialHazardKind | TrialFoeKind | 'mote' | 'shrine' | 'goal';

export const pieceKind = (t: TrialTile): PieceKind => (t.k === 'plat' || t.k === 'hazard' || t.k === 'enemy' ? t.type : t.k);

export const isFoe = (k: PieceKind) => k === 'guard' || k === 'rakshasa' || k === 'boss' || k === 'bird';

// ---------------------------------------------------------------- forger ranks (progression)
export type ForgerTier = {
  name: string;
  /** lifetime Prasad needed */
  min: number;
  maxPieces: number;
  maxFoes: number;
  maxHeight: number;
  kinds: readonly PieceKind[];
};

const BASE_KINDS: PieceKind[] = ['solid', 'moving', 'crumble', 'spike', 'guard', 'mote', 'shrine', 'goal'];

export const FORGER_TIERS: readonly ForgerTier[] = [
  { name: 'Vanara', min: 0, maxPieces: 50, maxFoes: 3, maxHeight: 60, kinds: BASE_KINDS },
  { name: 'Yodha', min: 60, maxPieces: 70, maxFoes: 5, maxHeight: 90, kinds: [...BASE_KINDS, 'ice', 'thorn', 'rakshasa'] },
  { name: 'Senapati', min: 250, maxPieces: 90, maxFoes: 7, maxHeight: 120, kinds: [...BASE_KINDS, 'ice', 'thorn', 'rakshasa', 'fire', 'boss'] },
  { name: 'Maharathi', min: 800, maxPieces: 120, maxFoes: 9, maxHeight: 120, kinds: [...BASE_KINDS, 'ice', 'thorn', 'rakshasa', 'fire', 'boss', 'bird'] },
];

export const tierFor = (prasad: number): ForgerTier => {
  let t = FORGER_TIERS[0]!;
  for (const x of FORGER_TIERS) if (prasad >= x.min) t = x;
  return t;
};

export const nextTier = (prasad: number): ForgerTier | null => FORGER_TIERS.find((t) => t.min > prasad) ?? null;

// ---------------------------------------------------------------- rewards (Prasad)
export const PRASAD = {
  /** creator: per unique player attempt (one per player per Trial per UTC day) */
  creatorPerAttempt: 1,
  /** creator: a single player can earn the creator at most this many attempt rewards per Trial */
  creatorAttemptCapPerPlayer: 3,
  /** creator: per player's first clear */
  creatorPerClear: 3,
  /** creator: per full day the Trial stays undefeated (once it has been tried by a few players) */
  creatorUndefeatedPerDay: 5,
  undefeatedMaxDays: 7,
  undefeatedMinPlayers: 3,
  /** player: first clear of a Trial */
  playerFirstClear: 5,
  /** player: the first vanara ever to clear the Trial */
  playerConqueror: 10,
  /** player: first time beating the Forger's mark */
  playerBeatMark: 5,
  /** player: repeat clears, once per Trial per day */
  playerRepeatClear: 1,
  /** player: cleared while the forger was defending */
  playerSurvivedGuardian: 3,
  /** defender: per fall the challenger takes while defended */
  defenderPerFall: 2,
  /** defender: the challenger gave up while defended */
  defenderHeld: 5,
  /** daily caps per role */
  creatorDailyCap: 150,
  playerDailyCap: 100,
  defenderDailyCap: 40,
  /** publishing rate limit */
  publishPerDay: 3,
} as const;

// ---------------------------------------------------------------- validation
export type LayoutCheck = { ok: true; layout: TrialLayout } | { ok: false; reason: string };

const isRec = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const fin = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const onGrid = (v: unknown): v is number => fin(v) && Math.abs(v / GRID - Math.round(v / GRID)) < 1e-9;
const keysOk = (o: Record<string, unknown>, allowed: readonly string[]) => Object.keys(o).every((k) => allowed.includes(k));
const r2 = (v: number) => Math.round(v * 100) / 100;

/**
 * Strictly validate an untrusted Trial layout against a forger tier.
 * Returns a normalized copy (fresh objects, no extra keys) or a reason.
 */
export const validateLayout = (raw: unknown, tier: ForgerTier = FORGER_TIERS[FORGER_TIERS.length - 1]!): LayoutCheck => {
  const bad = (reason: string): LayoutCheck => ({ ok: false, reason });
  if (!isRec(raw)) return bad('bad trial');
  let size: number;
  try {
    size = JSON.stringify(raw).length;
  } catch {
    return bad('bad trial');
  }
  if (size > MAX_LAYOUT_JSON) return bad('Trial is too large');
  if (!keysOk(raw, ['v', 'theme', 'height', 'tiles'])) return bad('unknown trial field');
  if (raw.v !== TRIAL_V) return bad('unsupported trial version');
  const theme = raw.theme;
  if (typeof theme !== 'string' || !TRIAL_THEMES.includes(theme as Theme)) return bad('unknown world');
  const height = raw.height;
  if (!fin(height) || !Number.isInteger(height) || height < MIN_HEIGHT || height > MAX_HEIGHT) return bad('bad length');
  if (height > tier.maxHeight) return bad(`Your forger rank allows Trials up to ${tier.maxHeight} tall`);
  if (!Array.isArray(raw.tiles)) return bad('bad pieces');
  if (raw.tiles.length > tier.maxPieces) return bad(`Too many pieces (max ${tier.maxPieces})`);

  const tiles: TrialTile[] = [];
  const seen = new Set<string>();
  let plats = 0;
  let foes = 0;
  let bosses = 0;
  let motes = 0;
  let shrines = 0;
  let goals = 0;
  const inX = (x: number, lo = 0.5, hi = TRIAL_W - 0.5) => x >= lo && x <= hi;
  const inY = (y: number, lo: number) => y >= lo && y <= height;

  for (const t of raw.tiles) {
    if (!isRec(t) || typeof t.k !== 'string') return bad('bad piece');
    const { x, y } = t;
    if (!onGrid(x) || !onGrid(y)) return bad('piece off the grid');
    const key = `${t.k}:${x}:${y}`;
    if (seen.has(key)) return bad('two pieces in one spot');
    seen.add(key);
    switch (t.k) {
      case 'plat': {
        if (!keysOk(t, ['k', 'x', 'y', 'w', 'type', 'move'])) return bad('bad platform');
        const type = t.type;
        if (type !== 'solid' && type !== 'moving' && type !== 'crumble' && type !== 'ice') return bad('bad platform kind');
        if (!tier.kinds.includes(type)) return bad(`Unlock ${type} ledges at a higher forger rank`);
        const w = t.w;
        if (!fin(w) || !PLAT_WIDTHS.includes(w)) return bad('bad platform width');
        if (x < 0 || x + w > TRIAL_W || !inY(y, 1)) return bad('platform out of bounds');
        const tile: TrialTile = { k: 'plat', x, y, w, type };
        if (type === 'moving') {
          const m = t.move;
          if (!isRec(m) || !keysOk(m, ['dx', 'dy', 'period'])) return bad('moving ledge needs a path');
          const { dx, dy, period } = m;
          if (!onGrid(dx) || dx === 0 || Math.abs(dx) > MOVE_MAX_DX || dy !== 0) return bad('bad ledge path');
          if (!fin(period) || !MOVE_PERIODS.includes(period)) return bad('bad ledge speed');
          if (x + dx < 0 || x + dx + w > TRIAL_W) return bad('ledge path out of bounds');
          tile.move = { dx, dy: 0, period };
        } else if (t.move !== undefined) return bad('only moving ledges move');
        tiles.push(tile);
        plats++;
        break;
      }
      case 'hazard': {
        if (!keysOk(t, ['k', 'x', 'y', 'w', 'h', 'type'])) return bad('bad hazard');
        const type = t.type;
        if (type !== 'spike' && type !== 'thorn' && type !== 'fire') return bad('bad hazard kind');
        if (!tier.kinds.includes(type)) return bad(`Unlock ${type} at a higher forger rank`);
        const w = t.w;
        if (!fin(w) || !HAZARD_WIDTHS.includes(w) || t.h !== HAZARD_H) return bad('bad hazard size');
        if (x < 0 || x + w > TRIAL_W || !inY(y, START_SAFE_Y)) return bad('hazard out of bounds (keep the start area fair)');
        tiles.push({ k: 'hazard', x, y, w, h: HAZARD_H, type });
        break;
      }
      case 'enemy': {
        if (!keysOk(t, ['k', 'x', 'y', 'type', 'path', 'period'])) return bad('bad foe');
        const type = t.type;
        if (type !== 'guard' && type !== 'rakshasa' && type !== 'boss' && type !== 'bird') return bad('bad foe kind');
        if (!tier.kinds.includes(type)) return bad(`Unlock the ${type} at a higher forger rank`);
        if (!inX(x) || !inY(y, START_SAFE_Y) || y > height - 1) return bad('foe out of bounds (keep the start area fair)');
        const p = t.path;
        if (!Array.isArray(p) || p.length !== 2 || !onGrid(p[0]) || !onGrid(p[1])) return bad('bad foe patrol');
        const [a, b] = [p[0] as number, p[1] as number];
        const span = type === 'boss' ? TRIAL_W - 1 : FOE_MAX_SPAN;
        if (!inX(a) || !inX(b) || b < a || b - a > span || x < a || x > b) return bad('foe patrol out of bounds');
        const period = t.period;
        if (!fin(period) || !FOE_PERIODS.includes(period)) return bad('bad foe speed');
        if (type === 'boss' && ++bosses > 1) return bad('Only one champion per Trial');
        tiles.push({ k: 'enemy', x, y, type, path: [a, b], period });
        foes++;
        break;
      }
      case 'mote':
        if (!keysOk(t, ['k', 'x', 'y'])) return bad('bad mote');
        if (!inX(x) || !inY(y, 1)) return bad('mote out of bounds');
        if (++motes > MAX_MOTES) return bad(`At most ${MAX_MOTES} motes`);
        tiles.push({ k: 'mote', x, y });
        break;
      case 'shrine':
        if (!keysOk(t, ['k', 'x', 'y'])) return bad('bad shrine');
        if (!inX(x) || !inY(y, 6) || y > height - 4) return bad('shrine out of bounds');
        if (++shrines > MAX_SHRINES) return bad('Only one shrine per Trial');
        tiles.push({ k: 'shrine', x, y });
        break;
      case 'goal':
        if (!keysOk(t, ['k', 'x', 'y', 'w', 'h'])) return bad('bad goal');
        if (t.w !== GOAL_W || t.h !== GOAL_H) return bad('bad goal size');
        if (x < 0 || x + GOAL_W > TRIAL_W || y < GOAL_MIN_Y || y > height - 2) return bad('goal out of bounds');
        if (++goals > 1) return bad('Only one goal per Trial');
        tiles.push({ k: 'goal', x, y, w: GOAL_W, h: GOAL_H });
        break;
      default:
        return bad('that piece is not allowed in a Trial');
    }
  }
  if (goals !== 1) return bad('Place the goal');
  if (plats < MIN_PLATS) return bad(`Place at least ${MIN_PLATS} ledges`);
  if (foes > tier.maxFoes) return bad(`Too many foes (max ${tier.maxFoes})`);
  return { ok: true, layout: { v: TRIAL_V, theme: theme as Theme, height, tiles } };
};

/** Count of each piece kind (editor budget bar). */
export const budgetOf = (layout: TrialLayout) => {
  let foes = 0;
  for (const t of layout.tiles) if (isFoe(pieceKind(t))) foes++;
  return { pieces: layout.tiles.length, foes };
};

// ---------------------------------------------------------------- Trial → Level
const MOTE_FOR: Partial<Record<Theme, Level['moteKind']>> = { forest: 'herb', ocean: 'lotus', shore: 'lotus', lanka: 'ember', himalaya: 'herb' };

/**
 * Compile a validated layout to an ordinary Level. Hanuman is in his battle form
 * with the gada (Lanka's trials are fought, not only climbed). `day: 0` marks a
 * non-story level; the sim seed is fixed, so runs are exactly reproducible.
 */
export const trialLevel = (layout: TrialLayout, title = 'Trial of Lanka'): Level => {
  const boss = layout.tiles.some((t) => t.k === 'enemy' && t.type === 'boss');
  const tiles = layout.tiles.map((t) =>
    t.k === 'enemy' && t.type === 'boss' ? { ...t, name: "Ravana's Champion", look: 'jambumali' as const } : { ...t },
  );
  return {
    day: 0,
    title,
    width: 9,
    height: layout.height,
    theme: layout.theme,
    start: { x: 4.5, y: 0 },
    tiles,
    parTimeSec: Math.max(20, Math.round(layout.height * 1.1)),
    shakti: 'empty',
    gada: true,
    heroForm: 'mace',
    mood: boss ? 'boss' : layout.theme === 'sky' ? 'rise' : 'tension',
    moteKind: MOTE_FOR[layout.theme] ?? 'sun',
    pre: [],
    post: [],
  };
};

// ---------------------------------------------------------------- titles & taunts
// Small, conservative filter: normalized leetspeak, word-level for short words
// (avoids the Scunthorpe problem), substring for long unambiguous ones.
const BAD_WORDS = [
  'fuck', 'shit', 'cunt', 'bitch', 'slut', 'whore', 'nigger', 'nigga', 'faggot', 'fag', 'retard', 'rape', 'rapist',
  'dick', 'cock', 'pussy', 'penis', 'vagina', 'porn', 'nazi', 'hitler', 'kike', 'spic', 'chink', 'tranny', 'wank',
  'bastard', 'asshole', 'motherfucker', 'chutiya', 'madarchod', 'bhenchod', 'behenchod', 'randi', 'gandu', 'bsdk',
];
const SUBSTRING_BAD = BAD_WORDS.filter((w) => w.length >= 5);
const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's', '!': 'i', '|': 'i' };
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[013457@$!|]/g, (c) => LEET[c] ?? c)
    .replace(/(.)\1{2,}/g, '$1$1');

export const isProfane = (s: string): boolean => {
  const n = norm(s);
  const words = n.split(/[^a-z]+/).filter(Boolean);
  if (words.some((w) => BAD_WORDS.includes(w) || BAD_WORDS.includes(w.replace(/(.)\1+/g, '$1')))) return true;
  const squashed = n.replace(/[^a-z]/g, '');
  return SUBSTRING_BAD.some((b) => squashed.includes(b));
};

/** Drop control, zero-width, bidi and other invisible code points. */
const stripInvisible = (s: string): string => {
  let out = '';
  for (const ch of s) {
    const c = ch.codePointAt(0) ?? 0;
    const invisible = c < 0x20 || (c >= 0x7f && c <= 0x9f) || (c >= 0x200b && c <= 0x200f) || (c >= 0x2028 && c <= 0x202e) || (c >= 0x2060 && c <= 0x206f) || c === 0xfeff;
    if (!invisible) out += ch;
  }
  return out;
};

export type TextCheck = { ok: true; text: string } | { ok: false; reason: string };

/** Title/taunt sanitizer: printable text only, no links or mentions, length + profanity filtered. */
export const cleanText = (raw: unknown, min: number, max: number, what: string): TextCheck => {
  if (raw === undefined || raw === null) raw = '';
  if (typeof raw !== 'string') return { ok: false, reason: `bad ${what}` };
  const text = stripInvisible(raw.normalize('NFKC')).replace(/\s+/g, ' ').trim();
  if (text.length < min) return { ok: false, reason: min > 0 ? `${what} is too short` : `bad ${what}` };
  if (text.length > max) return { ok: false, reason: `${what} is too long (max ${max})` };
  if (/https?:|www\.|\.(com|net|org|io|gg|ly)\b|\b[ur]\/\w/i.test(text)) return { ok: false, reason: `No links or mentions in the ${what}` };
  if (!/^[\p{L}\p{N}\p{M} '’!?.,:;&()\-–—"#*+~♦⚔🔥🐒]*$/u.test(text)) return { ok: false, reason: `Use letters, numbers and simple punctuation in the ${what}` };
  if (isProfane(text)) return { ok: false, reason: `Please choose a kinder ${what}` };
  return { ok: true, text };
};

export const cleanTitle = (raw: unknown) => cleanText(raw, TITLE_MIN, TITLE_MAX, 'title');
export const cleanTaunt = (raw: unknown) => cleanText(raw, 0, TAUNT_MAX, 'taunt');

// ---------------------------------------------------------------- misc
export const TRIAL_ID_RE = /^t\d{1,9}$/;
export const trialPostTitle = (title: string, creator: string) => `⚔ Trial: ${title} by u/${creator}`;
export const roundCoord = r2;
