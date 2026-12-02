// Deterministic 32-bit PRNG (mulberry32). Uses only integer ops, so results
// are bit-identical across every JS engine (V8 on the server, JSC on iOS).
export type Rng = { s: number };

export const makeRng = (seed: number): Rng => ({ s: seed >>> 0 });

export const nextU32 = (r: Rng): number => {
  r.s = (r.s + 0x6d2b79f5) >>> 0;
  let t = r.s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return (t ^ (t >>> 14)) >>> 0;
};

/** Integer in [0, n). */
export const nextInt = (r: Rng, n: number): number => nextU32(r) % n;
