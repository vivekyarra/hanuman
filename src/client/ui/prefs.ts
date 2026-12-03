// Every localStorage access goes through here (wrapped in try/catch — storage
// can be blocked inside some webviews).
import type { MyBest } from '../../shared/api';

const K = {
  muted: 'hl.muted', // shared with audio/engine.ts
  peace: 'hl:peace',
  calm: 'hl:calm',
  seen: 'hl:seen',
  bests: 'hl:bests',
  intent: 'hl:intent',
  pending: 'hl:pending',
} as const;

const read = (k: string): string | null => {
  try {
    return window.localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string | null) => {
  try {
    if (v === null) window.localStorage.removeItem(k);
    else window.localStorage.setItem(k, v);
  } catch {
    /* storage unavailable — prefs just won't persist */
  }
};
const readJson = (k: string): unknown => {
  const s = read(k);
  if (!s) return null;
  try {
    const v: unknown = JSON.parse(s);
    return v;
  } catch {
    return null;
  }
};

const systemReduced = (): boolean => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
};

export const prefs = {
  /** Sound starts muted until the first interaction; afterwards the stored choice wins. */
  get muted(): boolean {
    return read(K.muted) === '1';
  },
  set muted(v: boolean) {
    write(K.muted, v ? '1' : '0');
  },
  get peace(): boolean {
    return read(K.peace) === '1';
  },
  set peace(v: boolean) {
    write(K.peace, v ? '1' : '0');
  },
  /** Reduced motion: explicit override, else the OS preference. */
  get reducedMotion(): boolean {
    const v = read(K.calm);
    if (v === '1') return true;
    if (v === '0') return false;
    return systemReduced();
  },
  set reducedMotion(v: boolean) {
    write(K.calm, v ? '1' : '0');
  },
  get seen(): boolean {
    return read(K.seen) === '1';
  },
  markSeen() {
    write(K.seen, '1');
  },
  /** Local copy of personal bests (for offline map / result). */
  localBests(): Record<number, MyBest> {
    const v = readJson(K.bests);
    const out: Record<number, MyBest> = {};
    if (v && typeof v === 'object') {
      for (const [k, b] of Object.entries(v)) {
        if (b && typeof b === 'object' && 'ms' in b && 'falls' in b && 'motes' in b && 'medal' in b) {
          const ms = Number(b.ms);
          const falls = Number(b.falls);
          const motes = Number(b.motes);
          const medal = b.medal === 'gold' || b.medal === 'silver' ? b.medal : 'bronze';
          if (Number.isFinite(ms)) out[Number(k)] = { ms, falls, motes, medal };
        }
      }
    }
    return out;
  },
  saveLocalBest(day: number, b: MyBest) {
    const all = prefs.localBests();
    const cur = all[day];
    if (!cur || b.ms < cur.ms) all[day] = b;
    write(K.bests, JSON.stringify(all));
  },
  /** Intent left by the splash card right before requestExpandedMode. */
  takeIntent(): { mode: string; day?: number; trial?: string } | null {
    const v = readJson(K.intent);
    write(K.intent, null);
    if (!v || typeof v !== 'object' || !('mode' in v) || typeof v.mode !== 'string') return null;
    const at = 'at' in v ? Number(v.at) : 0;
    if (!Number.isFinite(at) || Date.now() - at > 60_000) return null;
    const day = 'day' in v ? Number(v.day) : NaN;
    const trial = 'trial' in v && typeof v.trial === 'string' && /^t\d{1,9}$/.test(v.trial) ? v.trial : undefined;
    return { mode: v.mode, ...(Number.isFinite(day) ? { day } : {}), ...(trial ? { trial } : {}) };
  },
  pendingRaw(): unknown[] {
    const v = readJson(K.pending);
    return Array.isArray(v) ? v : [];
  },
  setPendingRaw(list: unknown[]) {
    write(K.pending, list.length ? JSON.stringify(list.slice(-10)) : null);
  },
};
