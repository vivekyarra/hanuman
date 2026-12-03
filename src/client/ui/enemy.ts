// "Become the Enemy" lobby (live invasion list or async ambush) and the
// invader's small result card (SPEC §7.6).
import type { OpenClimb } from '../../shared/api';
import { chapter } from '../../shared/story';
import { backSvg, lotusCrest, mandala, roleIconSvg, swordsSvg } from './art';
import { h, uName } from './dom';
import { btn } from './kit';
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

export const renderLobby = (o: LobbyOpts): HTMLElement => {
  const role = roleFor(o.day);
  const ch = chapter(o.day);
  const list = h('div', { class: 'lobby-list', 'aria-live': 'polite' });
  if (o.climbs === null) list.append(h('p', { class: 'lobby-wait' }, 'Listening for climbers…'));
  else if (!o.climbs.length) {
    list.append(
      h('p', { class: 'lobby-none' }, 'No vanara is climbing right now.'),
      h('p', { class: 'lobby-none-sub' }, `Set an ambush instead — up to 3 traps on Day ${o.day}. You earn Asura points whenever a climber falls to one.`),
    );
  } else {
    for (const c of o.climbs.slice(0, 4)) {
      list.append(
        h(
          'div',
          { class: 'lobby-climb' },
          h('span', { class: 'lc-live', 'aria-hidden': 'true' }),
          h('div', { class: 'lc-text' }, h('b', null, uName(c.name)), h('span', null, `climbing for ${ago(c.startedAt)}`)),
          btn('Invade ⚡', () => o.onInvade(c), { kind: 'primary', size: 'sm', cls: 'lc-go', aria: `Become ${role.name} in ${uName(c.name)}'s climb` }),
        ),
      );
    }
  }
  return h(
    'section',
    { class: 'screen lobby', 'aria-label': `Become ${role.name}` },
    btn('', () => o.onBack(), { kind: 'icon', icon: backSvg(), cls: 'lobby-back', aria: 'Back' }),
    h(
      'div',
      { class: 'lobby-card framed indigo' },
      h('div', { class: 'crest', html: lotusCrest(96) }),
      h('div', { class: 'lobby-hero' }, h('div', { class: 'lobby-mandala', html: mandala(180) }), h('div', { class: 'lobby-icon', html: roleIconSvg(role.icon, 84) })),
      h('p', { class: 'lobby-kicker' }, `Day ${o.day} · ${ch.title}`),
      h('h2', { class: 'lobby-title' }, `Become ${role.name}`),
      h('p', { class: 'lobby-verb' }, role.verb, ' Every strike glows 0.8 s before it lands — be fierce, be fair.'),
      list,
      h(
        'div',
        { class: 'lobby-actions' },
        o.canAmbush ? btn('Set an Ambush', () => o.onAmbush(), { kind: o.climbs && o.climbs.length ? 'paper' : 'primary', size: 'lg' }) : null,
        btn('↻ Look again', () => o.onRefresh(), { kind: 'link' }),
      ),
      h('p', { class: 'lobby-points' }, 'Your Asura points: ', h('b', null, String(o.asuraPoints))),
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
  if (o.trial) {
    const held = o.reason === 'left';
    return h(
      'section',
      { class: 'screen lobby', 'aria-label': 'Defence result' },
      h(
        'div',
        { class: 'lobby-card framed indigo inv-result' },
        h('div', { class: 'crest', html: lotusCrest(96) }),
        h('div', { class: 'lobby-hero' }, h('div', { class: 'lobby-mandala', html: mandala(180) }), h('div', { class: 'lobby-icon', html: swordsSvg(84) })),
        h('p', { class: 'lobby-kicker' }, held ? `${uName(o.climber)} gave up on “${o.trial.title}”` : `${uName(o.climber)} conquered “${o.trial.title}”`),
        h('h2', { class: 'lobby-title' }, held ? 'Your Trial held!' : o.falls ? `You caused ${o.falls} ${o.falls === 1 ? 'fall' : 'falls'}` : 'They slipped past you'),
        h('p', { class: 'inv-points' }, 'Prasad ', h('b', null, `+${o.trial.prasad}`), held ? '' : ' (falls are paid when the run is verified)'),
        h('div', { class: 'lobby-actions' }, btn('Done', () => o.onDone(), { kind: 'primary', size: 'lg' }), btn('My Trials', () => o.onAgain(), { kind: 'link' })),
      ),
    );
  }
  return h(
    'section',
    { class: 'screen lobby', 'aria-label': 'Invasion result' },
    h(
      'div',
      { class: 'lobby-card framed indigo inv-result' },
      h('div', { class: 'crest', html: lotusCrest(96) }),
      h('div', { class: 'lobby-hero' }, h('div', { class: 'lobby-mandala', html: mandala(180) }), h('div', { class: 'lobby-icon', html: roleIconSvg(role.icon, 84) })),
      h('p', { class: 'lobby-kicker' }, o.reason === 'left' ? 'Hanuman left the battle' : `${uName(o.climber)} reached the top`),
      h('h2', { class: 'lobby-title' }, o.falls ? `You caused ${o.falls} ${o.falls === 1 ? 'fall' : 'falls'}` : 'Hanuman stood firm'),
      h('p', { class: 'inv-points' }, 'Asura points ', h('b', null, `+${pts}`)),
      h('div', { class: 'lobby-actions' }, btn('Done', () => o.onDone(), { kind: 'primary', size: 'lg' }), btn('Find another climber', () => o.onAgain(), { kind: 'link' })),
    ),
  );
};
