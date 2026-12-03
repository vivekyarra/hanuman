import { test } from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../../shared/sim/engine';
import {
  FORGER_TIERS,
  MAX_LAYOUT_JSON,
  cleanTaunt,
  cleanTitle,
  isProfane,
  tierFor,
  trialLevel,
  validateLayout,
} from '../../shared/trial';
import { sampleLayout } from './testkit';

const VANARA = FORGER_TIERS[0]!;
const MAHARATHI = FORGER_TIERS[FORGER_TIERS.length - 1]!;

const reason = (raw: unknown, tier = MAHARATHI) => {
  const r = validateLayout(raw, tier);
  return r.ok ? 'OK' : r.reason;
};

test('trial validation: a well-formed layout passes and is normalized into fresh objects', () => {
  const lay = sampleLayout();
  const r = validateLayout(lay, VANARA);
  assert.ok(r.ok);
  assert.deepEqual(r.layout, lay);
  assert.notEqual(r.layout.tiles[0], lay.tiles[0]);
  const lvl = trialLevel(r.layout, 'Test');
  assert.equal(lvl.day, 0);
  assert.equal(lvl.gada, true);
  assert.equal(lvl.width, 9);
  assert.equal(lvl.tiles.length, lay.tiles.length);
});

test('trial validation: malicious and malformed levels are rejected', () => {
  const lay = sampleLayout();
  const withTile = (t: unknown) => ({ ...lay, tiles: [...lay.tiles, t] });
  const bads: [string, unknown][] = [
    ['not an object', 'lol'],
    ['array', []],
    ['wrong version', { ...lay, v: 2 }],
    ['extra top-level field', { ...lay, boss: { kind: 'vajra' } }],
    ['unknown theme', { ...lay, theme: 'mars' }],
    ['height too big', { ...lay, height: 5000 }],
    ['height fractional', { ...lay, height: 40.5 }],
    ['tiles not array', { ...lay, tiles: {} }],
    ['NaN coordinate', withTile({ k: 'mote', x: NaN, y: 3 })],
    ['Infinity', withTile({ k: 'mote', x: 1, y: Infinity })],
    ['string coordinate', withTile({ k: 'mote', x: '1', y: 3 })],
    ['off grid', withTile({ k: 'mote', x: 1.3, y: 3 })],
    ['out of bounds x', withTile({ k: 'plat', x: 8, y: 9, w: 3, type: 'solid' })],
    ['negative x', withTile({ k: 'plat', x: -1, y: 9, w: 2, type: 'solid' })],
    ['above the level', withTile({ k: 'plat', x: 1, y: 99, w: 2, type: 'solid' })],
    ['odd width', withTile({ k: 'plat', x: 1, y: 9, w: 7, type: 'solid' })],
    ['disallowed tile kind (wind)', withTile({ k: 'wind', x: 0, y: 3, w: 9, h: 9, fx: 99, fy: 99 })],
    ['disallowed tile kind (trigger)', withTile({ k: 'trigger', y: 3, event: 'fillShakti' })],
    ['disallowed tile kind (gate)', withTile({ k: 'block', x: 0, y: 30, w: 9, h: 1, type: 'gate' })],
    ['disallowed plat type', withTile({ k: 'plat', x: 1, y: 9, w: 2, type: 'cloud' })],
    ['smuggled field on plat', withTile({ k: 'plat', x: 1, y: 9, w: 2, type: 'solid', move: { dx: 1, dy: 0, period: 240 } })],
    ['smuggled hp on foe', withTile({ k: 'enemy', x: 4, y: 20, type: 'rakshasa', path: [3, 5], period: 260, hp: 99 })],
    ['hazard in the start area', withTile({ k: 'hazard', x: 3, y: 1, w: 3, h: 0.5, type: 'spike' })],
    ['foe in the start area', withTile({ k: 'enemy', x: 4, y: 2, type: 'guard', path: [3, 5], period: 260 })],
    ['giant hazard', withTile({ k: 'hazard', x: 0, y: 20, w: 9, h: 0.5, type: 'spike' })],
    ['tall hazard', withTile({ k: 'hazard', x: 0, y: 20, w: 3, h: 30, type: 'spike' })],
    ['foe patrol outside', withTile({ k: 'enemy', x: 4, y: 20, type: 'guard', path: [-5, 50], period: 260 })],
    ['foe outside its patrol', withTile({ k: 'enemy', x: 8, y: 20, type: 'guard', path: [3, 5], period: 260 })],
    ['foe hyper speed', withTile({ k: 'enemy', x: 4, y: 20, type: 'guard', path: [3, 5], period: 1 })],
    ['moving ledge without path', withTile({ k: 'plat', x: 1, y: 9, w: 2, type: 'moving' })],
    ['moving ledge leaves the level', withTile({ k: 'plat', x: 5, y: 9, w: 3, type: 'moving', move: { dx: 4, dy: 0, period: 240 } })],
    ['vertical mover', withTile({ k: 'plat', x: 1, y: 9, w: 2, type: 'moving', move: { dx: 2, dy: 5, period: 240 } })],
    ['second goal', withTile({ k: 'goal', x: 0, y: 30, w: 4, h: 3 })],
    ['huge goal', { ...lay, tiles: [...lay.tiles.filter((t) => t.k !== 'goal'), { k: 'goal', x: 0, y: 0, w: 9, h: 40 }] }],
    ['goal at the start', { ...lay, tiles: [...lay.tiles.filter((t) => t.k !== 'goal'), { k: 'goal', x: 2, y: 1, w: 4, h: 3 }] }],
    ['no goal', { ...lay, tiles: lay.tiles.filter((t) => t.k !== 'goal') }],
    ['second shrine', withTile({ k: 'shrine', x: 6, y: 25 })],
    ['duplicate piece', withTile(lay.tiles[0])],
    ['null tile', withTile(null)],
    ['prototype pollution key', withTile(JSON.parse('{"k":"mote","x":1,"y":3,"__proto__":{"admin":true}}'))],
    ['too few ledges', { ...lay, tiles: [...lay.tiles.filter((t) => t.k !== 'plat'), { k: 'plat', x: 1, y: 3, w: 2, type: 'solid' }] }],
  ];
  for (const [name, raw] of bads) assert.notEqual(reason(raw), 'OK', `should reject: ${name}`);
});

test('trial validation: budgets and limits follow the forger rank', () => {
  const lay = sampleLayout();
  // two bosses never; one boss only from Senapati
  const boss = { k: 'enemy', x: 4.5, y: 20, type: 'boss', path: [1, 8], period: 260 } as const;
  assert.notEqual(reason({ ...lay, tiles: [...lay.tiles, boss] }, VANARA), 'OK');
  assert.equal(reason({ ...lay, tiles: [...lay.tiles, boss] }, tierFor(250)), 'OK');
  assert.match(reason({ ...lay, tiles: [...lay.tiles, boss, { ...boss, y: 25 }] }), /one champion/);
  // foe budget
  const foes = Array.from({ length: VANARA.maxFoes }, (_, i) => ({ k: 'enemy', x: 4, y: 20 + i, type: 'guard', path: [3, 5], period: 260 }));
  assert.match(reason({ ...lay, tiles: [...lay.tiles, ...foes] }, VANARA), /Too many foes/);
  // piece budget
  const motes = Array.from({ length: 60 }, (_, i) => ({ k: 'mote', x: 0.5 + (i % 16) * 0.5, y: 1 + Math.floor(i / 16) }));
  assert.match(reason({ ...lay, tiles: [...lay.tiles, ...motes] }, VANARA), /Too many pieces|At most/);
  // height cap
  assert.match(reason({ ...lay, height: 90 }, VANARA), /up to 60/);
  assert.equal(reason({ ...lay, height: 90 }, tierFor(60)), 'OK');
  // locked piece kinds
  const ice = { k: 'plat', x: 1, y: 33, w: 2, type: 'ice' };
  assert.match(reason({ ...lay, tiles: [...lay.tiles, ice] }, VANARA), /Unlock/);
  assert.equal(reason({ ...lay, tiles: [...lay.tiles, ice] }, tierFor(60)), 'OK');
  // JSON size cap
  const fat = { ...lay, tiles: [...lay.tiles.slice(0, 3), { k: 'mote', x: 1, y: 3, pad: 'x'.repeat(MAX_LAYOUT_JSON) }] };
  assert.match(reason(fat), /too large/);
});

test('trial level: compiled Trials are deterministic Levels the engine can finish', () => {
  const lvl = trialLevel(sampleLayout(), 'Test');
  const a = simulate(lvl, { inputs: [[3, 0], [38, 0], [62, 0]] });
  const b = simulate(lvl, { inputs: [[3, 0], [38, 0], [62, 0]] });
  assert.deepEqual([a.finishTick, a.falls, a.state.x, a.state.y], [b.finishTick, b.falls, b.state.x, b.state.y]);
});

test('titles and taunts: length, links, mentions, invisible chars and profanity are filtered', () => {
  assert.deepEqual(cleanTitle('  The   Burning Gate  '), { ok: true, text: 'The Burning Gate' });
  assert.equal(cleanTitle('ab').ok, false);
  assert.equal(cleanTitle('x'.repeat(41)).ok, false);
  assert.equal(cleanTitle('visit www.spam.com').ok, false);
  assert.equal(cleanTitle('ask u/someone').ok, false);
  assert.equal(cleanTitle('<script>alert(1)</script>').ok, false);
  assert.equal(cleanTitle(42).ok, false);
  assert.equal(cleanTitle('F U C K this').ok, true); // spaced letters are not words
  assert.equal(cleanTitle('fuck this').ok, false);
  assert.equal(cleanTitle('sh1t gate').ok, false);
  assert.equal(cleanTitle('Assassin of Lanka').ok, true); // no Scunthorpe
  const zw = String.fromCharCode(0x200b);
  const rlo = String.fromCharCode(0x202e);
  assert.deepEqual(cleanTitle(`Gate${zw} of${rlo} Lanka`), { ok: true, text: 'Gate of Lanka' });
  assert.deepEqual(cleanTaunt(undefined), { ok: true, text: '' });
  assert.equal(cleanTaunt('Only a true vanara survives the third ledge!').ok, true);
  assert.equal(isProfane('motherfucker'), true);
  assert.equal(isProfane('Hanuman'), false);
});
