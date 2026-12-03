import type { Level, Tile } from '../types';

/**
 * One fighting ground set into a climb.
 *  ledge: y of the ledge Hanuman leaps up from; the arena floor is 2.4 above it.
 *  h:     floor-to-ceiling height (4.5 for foot soldiers, 6.5 for a boss).
 *  foes:  the combatants (their y is set to the floor).
 *  drop:  [y0, y1]: tiles in this band of the old route are removed first (an old duel ledge).
 *  extra: tiles placed relative to the floor (y = offset above it), e.g. a hint or a bubble.
 */
export type ArenaSpec = {
  ledge: number;
  h?: number;
  foes: Extract<Tile, { k: 'enemy' }>[];
  drop?: [number, number];
  extra?: Tile[];
};

const yOf = (t: Tile): number | null => ('y' in t ? t.y : null);

/** Lift a tile and everything that depends on its height by `d`. */
const lift = (t: Tile, d: number): Tile => ('y' in t ? { ...t, y: t.y + d } : t);

/**
 * Set arenas into a level: everything above each arena's ledge is lifted so the climb resumes
 * one comfortable leap above the arena's top landing (y + h + 0.5). Specs are in the original
 * level's coordinates.
 */
export const withArenas = (level: Level, specs: ArenaSpec[]): Level => {
  let tiles = level.tiles.slice();
  let lvl: Level = { ...level };
  const order = specs.slice().sort((a, b) => b.ledge - a.ledge);
  for (const sp of order) {
    const h = sp.h ?? 4.5;
    const F = sp.ledge + 2.4;
    const cut = sp.ledge + 0.05;
    if (sp.drop) {
      const [d0, d1] = sp.drop;
      tiles = tiles.filter((t) => {
        const y = yOf(t);
        return y === null || y < d0 || y > d1;
      });
    }
    // the first ledge above the cut lands one leap above the arena's top
    let next = Infinity;
    for (const t of tiles) if (t.k === 'plat' && t.y > cut && t.y < next) next = t.y;
    const top = F + h + 0.5;
    const B = next === Infinity ? h + 2.9 : top + 2.3 - next;
    for (const t of tiles) {
      const y = yOf(t);
      if (y === null || y > cut) continue;
      // nothing of the old route may reach into the fighting ground
      const y1 = t.k === 'block' || t.k === 'hazard' || t.k === 'wind' ? y + t.h : y;
      const span = (t.k === 'plat' || t.k === 'hazard') && t.move ? Math.abs(t.move.dy) : 0;
      if (y1 + span > F - 0.3 && t.k !== 'trigger' && t.k !== 'bubble' && t.k !== 'hint' && t.k !== 'deco') {
        throw new Error(`day ${level.day}: ${t.k} at y ${y} reaches into the arena at ${F}`);
      }
    }
    tiles = tiles.map((t) => {
      const y = yOf(t);
      return y !== null && y > cut ? lift(t, B) : t;
    });
    for (const t of tiles) {
      // falling stone must not drop through the fighting ground
      if (t.k === 'enemy' && t.type === 'boulder' && t.y > top && t.y - (t.path?.[0] ?? 8) < top) {
        throw new Error(`day ${level.day}: boulder at ${t.y} falls into the arena at ${F}`);
      }
    }
    tiles.push({ k: 'arena', y: F, h });
    for (const e of sp.foes) tiles.push({ ...e, y: F });
    for (const t of sp.extra ?? []) tiles.push(lift(t, F));
    const sh = (y: number) => (y > cut ? y + B : y);
    lvl = { ...lvl, height: lvl.height + B };
    if (lvl.boss) lvl.boss = { ...lvl.boss, startY: sh(lvl.boss.startY), endY: sh(lvl.boss.endY) };
    if (lvl.bind) lvl.bind = { ...lvl.bind, startY: sh(lvl.bind.startY), endY: sh(lvl.bind.endY) };
  }
  return { ...lvl, tiles };
};
