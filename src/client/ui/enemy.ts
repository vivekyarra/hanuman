// "Become the Enemy" lobby (live invasion list or async ambush) and the
// invader's result card (SPEC §7.6) — the crimson side of the design system.
import type { OpenClimb } from '../../shared/api';
import { chapter } from '../../shared/story';
import { roleIconSvg } from './art';
import { button, chip, icon, iconButton, keyArt, panel, skeleton } from './ds';
import { h, uName } from './dom';
import { roleFor } from './roles';

export type LobbyOpts = {
  day: number;
  climbs: OpenClimb[] | null;
  asuraPoints: number;
  canAmbush: boolean;
  onInvade(c: OpenClimb): void;
  onAmbush(): void;
  onRefresh(): void;
  onBack(): void;
};

const ago = (startedAt: number) => {
  const s = Math.max(0, Math.round((Date.now() - startedAt) / 1000));
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
};

const sigil = (role: ReturnType<typeof roleFor>) => h('div', { class: 'foe-sigil', 'aria-hidden': 'true' }, h('span', { class: 'foe-sigil-ring' }), h('span', { class: 'foe-sigil-ico', html: roleIconSvg(role.icon, 64) }));

export const renderLobby = (o: LobbyOpts): HTMLElement => {
  const role = roleFor(o.day);
  const ch = chapter(o.day);
  const list = h('div', { class: 'lobby-list', 'aria-live': 'polite' });
  if (o.climbs === null) {
    list.setAttribute('aria-busy', 'true');
    list.append(
      h('p', { class: 'lobby-wait' }, 'Listening for climbers…'),
      ...[0, 1].map(() => h('div', { class: 'lobby-climb is-skel' }, skeleton('10px', '10px', 'round'), skeleton('60%', '16px'), skeleton('84px', '40px'))),
    );
  } else if (!o.climbs.length) {
    list.append(
      h(
        'div',
        { class: 'lobby-none-box' },
        h('span', { html: icon('eye', 22) }),
        h('div', null, h('p', { class: 'lobby-none' }, 'No vanara is climbing right now.'), h('p', { class: 'lobby-none-sub' }, `Set an ambush instead — up to 3 traps on Day ${o.day}. You earn Asura points whenever a climber falls to one.`)),
      ),
    );
  } else {
    for (const c of o.climbs.slice(0, 4)) {
      list.append(
        h(
          'div',
          { class: 'lobby-climb' },
          h('span', { class: 'ds-live-dot', 'aria-hidden': 'true' }),
          h('div', { class: 'lc-text' }, h('b', null, uName(c.name)), h('span', null, `climbing for ${ago(c.startedAt)}`)),
          button('Invade', () => o.onInvade(c), { kind: 'danger', size: 'sm', icon: 'bolt', cls: 'lc-go', aria: `Become ${role.name} in ${uName(c.name)}'s climb` }),
        ),
      );
    }
  }
  const live = !!(o.climbs && o.climbs.length);
  return h(
    'section',
    { class: 'screen lobby foe', 'aria-label': `Become ${role.name}` },
    keyArt('vigil', { embers: 10, rays: false, cls: 'foe-art' }),
    h('header', { class: 'foe-head' }, iconButton('back', 'Back', () => o.onBack(), 'lobby-back'), chip(['Asura points ', h('b', { class: 'ds-num' }, String(o.asuraPoints))], { icon: 'bolt', tone: 'blood', cls: 'lobby-points' })),
    h(
      'div',
      { class: 'foe-main' },
      sigil(role),
      h('p', { class: 'ds-eyebrow foe-kicker' }, `Day ${o.day} · ${ch.title}`),
      h('h2', { class: 'foe-title' }, 'Become ', h('span', null, role.name)),
      h('p', { class: 'foe-verb' }, role.verb, ' Every strike glows 0.8 s before it lands — be fierce, be fair.'),
    ),
    panel(
      { variant: ['glass', 'ornate'], class: 'foe-card' },
      h('div', { class: 'foe-card-head' }, h('span', { class: 'ds-eyebrow' }, live ? 'Live climbs' : 'Climbers'), button('Look again', () => o.onRefresh(), { kind: 'ghost', size: 'sm', icon: 'retry' })),
      list,
      o.canAmbush ? button('Set an ambush', () => o.onAmbush(), { kind: live ? 'secondary' : 'danger', size: 'lg', icon: 'swords', block: true, cls: 'foe-ambush' }) : null,
    ),
  );
};

export const renderInvaderResult = (o: {
  day: number;
  climber: string;
  falls: number;
  reason: 'finished' | 'left';
  /** set when the forger defended their own Trial (rewards are Prasad) */
  trial?: { title: string; prasad: number };
  onDone(): void;
  onAgain(): void;
}) => {
  const role = roleFor(o.day);
  const pts = o.falls * 10;
  const tr = o.trial;
  const held = !!tr && o.reason === 'left';
  const won = tr ? held || o.falls > 0 : o.falls > 0;
  return h(
    'section',
    { class: `screen lobby foe inv-result ${won ? 'is-win' : 'is-loss'}`, 'aria-label': tr ? 'Defence result' : 'Invasion result' },
    keyArt('vigil', { embers: won ? 16 : 4, rays: false, cls: 'foe-art' }),
    h(
      'div',
      { class: 'foe-main inv-main' },
      sigil(role),
      h('p', { class: 'ds-eyebrow foe-kicker' }, tr ? (held ? `${uName(o.climber)} gave up on “${tr.title}”` : `${uName(o.climber)} conquered “${tr.title}”`) : o.reason === 'left' ? 'Hanuman left the battle' : `${uName(o.climber)} reached the top`),
      h('h2', { class: 'foe-title inv-title' }, tr && held ? 'Your Trial held!' : o.falls ? `${o.falls} ${o.falls === 1 ? 'fall' : 'falls'} caused` : tr ? 'They slipped past you' : 'Hanuman stood firm'),
      h('div', { class: 'inv-points' }, h('span', { class: 'ds-eyebrow' }, tr ? 'Prasad' : 'Asura points'), h('b', { class: 'ds-num' }, `+${tr ? tr.prasad : pts}`)),
      tr && !held ? h('p', { class: 'foe-verb' }, 'Falls are paid when the run is verified.') : null,
    ),
    h(
      'div',
      { class: 'inv-actions' },
      button('Done', () => o.onDone(), { kind: 'primary', size: 'lg', block: true }),
      button(tr ? 'My Trials' : 'Find another climber', () => o.onAgain(), { kind: 'ghost', icon: tr ? 'swords' : 'retry' }),
    ),
  );
};
