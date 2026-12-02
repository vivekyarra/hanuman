// "Become the Enemy" role names per chapter (SPEC §7.6).
import type { RoleIcon } from './art';

type Role = { name: string; icon: RoleIcon; verb: string };

const ROLES: [number, number, Role][] = [
  [1, 1, { name: 'Storm Crows', icon: 'crow', verb: 'Tap a lane — a crow swoops through it.' }],
  [2, 2, { name: 'Indra', icon: 'bolt', verb: 'Tap a lane — your thunderbolt strikes there.' }],
  [3, 3, { name: 'Storm Wind', icon: 'wind', verb: 'Tap a side — a gust shoves the climber.' }],
  [4, 4, { name: 'Forest Spirits', icon: 'spirit', verb: 'Tap a branch — it shakes loose.' }],
  [5, 5, { name: 'Rockfall', icon: 'boulder', verb: 'Tap a column — a boulder rolls down.' }],
  [6, 10, { name: "Vali's Scouts", icon: 'spear', verb: 'Tap a ledge — it crumbles after a warning.' }],
  [11, 16, { name: 'Desert Djinn', icon: 'djinn', verb: 'Tap a lane — a sand-devil whirls up.' }],
  [17, 17, { name: 'Sea Squall', icon: 'wind', verb: 'Tap a lane — salt spray lashes the cliff.' }],
  [18, 18, { name: 'Mahendra Storm', icon: 'bolt', verb: 'Tap a lane — the mountain storm strikes.' }],
  [19, 19, { name: 'Ocean Tempest', icon: 'wind', verb: 'Tap a lane — a wave rears up.' }],
  [20, 20, { name: "Mainaka's Lure", icon: 'boulder', verb: 'Tap a lane — a golden peak rises.' }],
  [21, 21, { name: 'Surasa', icon: 'serpent', verb: 'Tap a lane — the serpent mother snaps.' }],
  [22, 22, { name: 'Simhika', icon: 'shadow', verb: 'Tap a lane — grab the shadow below.' }],
  [23, 23, { name: 'Lankini', icon: 'gate', verb: 'Tap a lane — the gate-guardian strikes.' }],
  [24, 24, { name: 'Lanka Guards', icon: 'spear', verb: 'Tap a lane — a lamp-bearer turns.' }],
  [25, 25, { name: 'Rakshasa Guards', icon: 'mask', verb: 'Tap a lane — a guard lunges.' }],
  [26, 26, { name: 'Indrajit', icon: 'arrow', verb: 'Tap a lane — loose a binding arrow.' }],
  [27, 27, { name: "Ravana's Soldiers", icon: 'spear', verb: 'Tap a lane — a spear flies up.' }],
  [28, 29, { name: 'Kalanemi', icon: 'mask', verb: 'Tap a lane — the false sage strikes.' }],
  [30, 30, { name: 'Night', icon: 'moon', verb: 'Tap a lane — darkness falls there.' }],
];

export const roleFor = (day: number): Role => {
  for (const [a, b, r] of ROLES) if (day >= a && day <= b) return r;
  return { name: 'Indra', icon: 'bolt', verb: 'Tap a lane to strike.' };
};
