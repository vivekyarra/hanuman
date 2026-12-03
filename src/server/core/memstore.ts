// In-memory Store with Redis-like semantics (sorted sets ordered by score then
// member, expirations driven by an injectable clock). Used by tests and the dev server.
import type { SetOpts, Store, ZMember, ZRangeOpts } from './types';

type ZEntry = [score: number, member: string];

class ZSet {
  scores = new Map<string, number>();
  sorted: ZEntry[] = [];

  private cmp(a: ZEntry, score: number, member: string): number {
    if (a[0] !== score) return a[0] < score ? -1 : 1;
    return a[1] === member ? 0 : a[1] < member ? -1 : 1;
  }
  /** index of first entry >= (score, member) */
  private lower(score: number, member: string): number {
    let lo = 0;
    let hi = this.sorted.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      const e = this.sorted[mid];
      if (e && this.cmp(e, score, member) < 0) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }
  add(member: string, score: number): boolean {
    const old = this.scores.get(member);
    if (old !== undefined) {
      if (old === score) return false;
      this.sorted.splice(this.lower(old, member), 1);
    }
    this.scores.set(member, score);
    this.sorted.splice(this.lower(score, member), 0, [score, member]);
    return old === undefined;
  }
  remove(member: string): boolean {
    const old = this.scores.get(member);
    if (old === undefined) return false;
    this.sorted.splice(this.lower(old, member), 1);
    this.scores.delete(member);
    return true;
  }
  rank(member: string): number | undefined {
    const s = this.scores.get(member);
    return s === undefined ? undefined : this.lower(s, member);
  }
}

type Entry =
  | { t: 'str'; v: string; exp?: number }
  | { t: 'hash'; v: Map<string, string>; exp?: number }
  | { t: 'zset'; v: ZSet; exp?: number };

const parseBound = (b: number | string): { v: number; excl: boolean } => {
  if (typeof b === 'number') return { v: b, excl: false };
  if (b === '-inf') return { v: -Infinity, excl: false };
  if (b === '+inf' || b === 'inf') return { v: Infinity, excl: false };
  if (b.startsWith('(')) return { v: Number(b.slice(1)), excl: true };
  return { v: Number(b), excl: false };
};

export class MemStore implements Store {
  private data = new Map<string, Entry>();
  constructor(private clock: () => number = Date.now) {}

  /** Test helper (not part of Store): every live key with a stable string form of its value. */
  snapshot(): Map<string, string> {
    const out = new Map<string, string>();
    for (const k of [...this.data.keys()].sort()) {
      const e = this.live(k);
      if (!e) continue;
      const v = e.t === 'str' ? e.v : e.t === 'hash' ? JSON.stringify([...e.v.entries()].sort()) : JSON.stringify(e.v.sorted);
      out.set(k, v);
    }
    return out;
  }

  private live(key: string): Entry | undefined {
    const e = this.data.get(key);
    if (!e) return undefined;
    if (e.exp !== undefined && e.exp <= this.clock()) {
      this.data.delete(key);
      return undefined;
    }
    return e;
  }
  private zs(key: string, create: boolean): ZSet | undefined {
    const e = this.live(key);
    if (e) {
      if (e.t !== 'zset') throw new Error('WRONGTYPE');
      return e.v;
    }
    if (!create) return undefined;
    const z = new ZSet();
    this.data.set(key, { t: 'zset', v: z });
    return z;
  }
  private hs(key: string, create: boolean): Map<string, string> | undefined {
    const e = this.live(key);
    if (e) {
      if (e.t !== 'hash') throw new Error('WRONGTYPE');
      return e.v;
    }
    if (!create) return undefined;
    const h = new Map<string, string>();
    this.data.set(key, { t: 'hash', v: h });
    return h;
  }
  private cleanZ(key: string, z: ZSet) {
    if (z.sorted.length === 0) this.data.delete(key);
  }

  // ---- strings
  async get(key: string) {
    const e = this.live(key);
    if (!e) return undefined;
    if (e.t !== 'str') throw new Error('WRONGTYPE');
    return e.v;
  }
  async set(key: string, value: string, options?: SetOpts) {
    const exists = this.live(key) !== undefined;
    if (options?.nx && exists) return '';
    if (options?.xx && !exists) return '';
    const entry: Entry = { t: 'str', v: value };
    if (options?.expiration) entry.exp = options.expiration.getTime();
    this.data.set(key, entry);
    return 'OK';
  }
  async del(...keys: string[]) {
    for (const k of keys) this.data.delete(k);
  }
  async exists(...keys: string[]) {
    return keys.filter((k) => this.live(k) !== undefined).length;
  }
  async incrBy(key: string, value: number) {
    // no awaits: must be atomic like Redis INCRBY
    const e = this.live(key);
    if (e && e.t !== 'str') throw new Error('WRONGTYPE');
    const n = (e ? Number(e.v) : 0) + value;
    const entry: Entry = { t: 'str', v: String(n) };
    if (e?.exp !== undefined) entry.exp = e.exp;
    this.data.set(key, entry);
    return n;
  }
  async expire(key: string, seconds: number) {
    const e = this.live(key);
    if (e) e.exp = this.clock() + seconds * 1000;
  }

  // ---- hashes
  async hGet(key: string, field: string) {
    return this.hs(key, false)?.get(field);
  }
  async hSet(key: string, fieldValues: { [field: string]: string }) {
    const h = this.hs(key, true);
    if (!h) return 0;
    let added = 0;
    for (const [f, v] of Object.entries(fieldValues)) {
      if (!h.has(f)) added++;
      h.set(f, v);
    }
    return added;
  }
  async hGetAll(key: string) {
    const h = this.hs(key, false);
    return h ? Object.fromEntries(h) : {};
  }
  async hIncrBy(key: string, field: string, value: number) {
    const h = this.hs(key, true);
    const n = Number(h?.get(field) ?? '0') + value;
    h?.set(field, String(n));
    return n;
  }
  async hDel(key: string, fields: string[]) {
    const h = this.hs(key, false);
    if (!h) return 0;
    let n = 0;
    for (const f of fields) if (h.delete(f)) n++;
    if (h.size === 0) this.data.delete(key);
    return n;
  }

  // ---- sorted sets
  async zAdd(key: string, ...members: ZMember[]) {
    const z = this.zs(key, true);
    if (!z) return 0;
    let added = 0;
    for (const m of members) if (z.add(m.member, m.score)) added++;
    return added;
  }
  async zScore(key: string, member: string) {
    return this.zs(key, false)?.scores.get(member);
  }
  async zRank(key: string, member: string) {
    return this.zs(key, false)?.rank(member);
  }
  async zCard(key: string) {
    return this.zs(key, false)?.sorted.length ?? 0;
  }
  async zIncrBy(key: string, member: string, value: number) {
    const z = this.zs(key, true);
    const n = (z?.scores.get(member) ?? 0) + value;
    z?.add(member, n);
    return n;
  }
  async zRem(key: string, members: string[]) {
    const z = this.zs(key, false);
    if (!z) return 0;
    let n = 0;
    for (const m of members) if (z.remove(m)) n++;
    this.cleanZ(key, z);
    return n;
  }
  async zRemRangeByRank(key: string, start: number, stop: number) {
    const z = this.zs(key, false);
    if (!z) return 0;
    const len = z.sorted.length;
    const s = Math.max(0, start < 0 ? len + start : start);
    const e = Math.min(len - 1, stop < 0 ? len + stop : stop);
    if (s > e) return 0;
    const removed = z.sorted.splice(s, e - s + 1);
    for (const [, m] of removed) z.scores.delete(m);
    this.cleanZ(key, z);
    return removed.length;
  }
  async zRemRangeByScore(key: string, min: number, max: number) {
    const z = this.zs(key, false);
    if (!z) return 0;
    const keep: ZEntry[] = [];
    let n = 0;
    for (const e of z.sorted) {
      if (e[0] >= min && e[0] <= max) {
        z.scores.delete(e[1]);
        n++;
      } else keep.push(e);
    }
    z.sorted = keep;
    this.cleanZ(key, z);
    return n;
  }
  async zRange(key: string, start: number | string, stop: number | string, options?: ZRangeOpts) {
    const z = this.zs(key, false);
    if (!z) return [];
    const by = options?.by ?? 'rank';
    const rev = options?.reverse === true;
    let list: ZEntry[];
    if (by === 'rank') {
      const len = z.sorted.length;
      const src = rev ? z.sorted.slice().reverse() : z.sorted;
      const s0 = Number(start);
      const e0 = Number(stop);
      const s = Math.max(0, s0 < 0 ? len + s0 : s0);
      const e = Math.min(len - 1, e0 < 0 ? len + e0 : e0);
      list = s > e ? [] : src.slice(s, e + 1);
    } else if (by === 'score') {
      // Redis BYSCORE REV takes (max, min)
      const lo = parseBound(rev ? stop : start);
      const hi = parseBound(rev ? start : stop);
      list = z.sorted.filter((e) => (lo.excl ? e[0] > lo.v : e[0] >= lo.v) && (hi.excl ? e[0] < hi.v : e[0] <= hi.v));
      if (rev) list.reverse();
    } else {
      list = z.sorted.slice();
      if (rev) list.reverse();
    }
    if (options?.limit) list = list.slice(options.limit.offset, options.limit.offset + options.limit.count);
    return list.map(([score, member]) => ({ member, score }));
  }
}
