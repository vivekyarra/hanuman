// Leaderboard screen: today's fastest vanaras for any open chapter, with a
// chapter switcher, a podium for the top three, skeleton loading, an error
// state with retry, and your own row pinned at the bottom.
import type { LbEntry, LeaderboardResponse } from '../../shared/api';
import { formatTime } from '../../shared/sim/engine';
import { chapter } from '../../shared/story';
import { button, icon, iconButton, keyArt, skeleton, tabs } from './ds';
import { h, uName } from './dom';

export type LeaderboardOpts = {
  day: number;
  /** lowest / highest chapter that can be browsed */
  minDay: number;
  maxDay: number;
  todayDay: number;
  load(day: number): Promise<LeaderboardResponse | null>;
  onBack(): void;
  onPlay(day: number): void;
};

const msToTicks = (ms: number) => Math.round((ms * 60) / 1000);

const row = (e: LbEntry) =>
  h(
    'li',
    { class: `lbs-row ${e.me ? 'me' : ''}` },
    h('span', { class: 'lbs-rank ds-num' }, String(e.rank)),
    h('span', { class: 'lbs-name' }, e.me ? 'You' : uName(e.name), e.invaded ? h('span', { class: 'lb-sword', title: 'Survived an invader', html: icon('swords', 13) }) : null),
    e.falls ? h('span', { class: 'lbs-falls ds-num', title: `${e.falls} fall${e.falls === 1 ? '' : 's'}`, html: `${icon('fall', 12)}${e.falls}` }) : h('span', { class: 'lbs-falls' }),
    h('span', { class: 'lbs-time ds-num' }, formatTime(msToTicks(e.ms))),
  );

const podium = (top: LbEntry[]) => {
  const order = [top[1], top[0], top[2]];
  return h(
    'div',
    { class: 'podium', 'aria-label': 'Top three' },
    ...order.map((e, i) =>
      e
        ? h(
            'div',
            { class: `pod pod-${e.rank} ${e.me ? 'me' : ''}`, style: `--i:${i}` },
            h('span', { class: 'pod-crown', html: icon(e.rank === 1 ? 'crown' : 'star', e.rank === 1 ? 26 : 18) }),
            h('span', { class: 'pod-avatar' }, (e.me ? 'You' : e.name || '?').slice(0, 1).toUpperCase()),
            h('span', { class: 'pod-name' }, e.me ? 'You' : uName(e.name)),
            h('span', { class: 'pod-time ds-num' }, formatTime(msToTicks(e.ms))),
            h('span', { class: 'pod-base ds-num' }, String(e.rank)),
          )
        : h('div', { class: 'pod pod-empty' }),
    ),
  );
};

export const renderLeaderboard = (o: LeaderboardOpts): HTMLElement => {
  let day = o.day;
  const body = h('div', { class: 'lbs-body', 'aria-live': 'polite' });
  const dayTitle = h('h3', { class: 'lbs-day-title' });
  const dayKicker = h('p', { class: 'ds-eyebrow lbs-day-k' });
  const prev = iconButton('back', 'Previous chapter', () => go(day - 1), 'lbs-prev');
  const nextBtn = iconButton('next', 'Next chapter', () => go(day + 1), 'lbs-next');
  let req = 0;

  const loading = () => {
    body.replaceChildren(
      h('div', { class: 'podium is-skel', 'aria-hidden': 'true' }, skeleton('30%', '110px'), skeleton('30%', '140px'), skeleton('30%', '96px')),
      h('ul', { class: 'lbs-list' }, ...Array.from({ length: 6 }, () => h('li', { class: 'lbs-row is-skel' }, skeleton('100%', '18px')))),
    );
    body.setAttribute('aria-busy', 'true');
  };

  const render = (r: LeaderboardResponse | null) => {
    body.removeAttribute('aria-busy');
    if (!r) {
      body.replaceChildren(
        h(
          'div',
          { class: 'lbs-empty is-error' },
          h('span', { class: 'lbs-empty-ico', html: icon('cloud', 34) }),
          h('p', { class: 'lbs-empty-t' }, 'The scrolls could not be fetched'),
          h('p', { class: 'lbs-empty-s' }, 'Check your connection and try again.'),
          button('Retry', () => void go(day), { kind: 'secondary', icon: 'retry' }),
        ),
      );
      return;
    }
    if (!r.top.length) {
      body.replaceChildren(
        h(
          'div',
          { class: 'lbs-empty' },
          h('span', { class: 'lbs-empty-ico', html: icon('crown', 34) }),
          h('p', { class: 'lbs-empty-t' }, 'No one has climbed yet'),
          h('p', { class: 'lbs-empty-s' }, 'The first to the top claims the crown.'),
          button('Climb first', () => o.onPlay(day), { kind: 'primary', icon: 'play' }),
        ),
      );
      return;
    }
    const rest = r.top.slice(3, 25);
    const meIn = r.top.some((e) => e.me);
    const parts: (HTMLElement | null)[] = [
      podium(r.top.slice(0, 3)),
      h('p', { class: 'lbs-total ds-num' }, `${r.total.toLocaleString('en-US')} vanaras climbed`),
      rest.length ? h('ol', { class: 'lbs-list' }, ...rest.map(row)) : null,
      r.me && !meIn ? h('div', { class: 'lbs-me' }, h('p', { class: 'ds-eyebrow' }, 'Your best'), h('ol', { class: 'lbs-list' }, row(r.me))) : null,
      !r.me ? button('Climb this chapter', () => o.onPlay(day), { kind: 'primary', icon: 'play', block: true, cls: 'lbs-cta' }) : null,
    ];
    body.replaceChildren(...parts.filter((x): x is HTMLElement => !!x));
  };

  const go = async (d: number) => {
    day = Math.max(o.minDay, Math.min(o.maxDay, d));
    const ch = chapter(day);
    dayKicker.textContent = `Day ${day}${day === o.todayDay ? ' · Today' : ''}`;
    dayTitle.textContent = ch.title;
    prev.disabled = day <= o.minDay;
    nextBtn.disabled = day >= o.maxDay;
    const id = ++req;
    loading();
    const r = await o.load(day).catch(() => null);
    if (id === req) render(r);
  };

  const scopeTabs = tabs(
    [
      { id: 'today', label: 'Today' },
      { id: 'chapter', label: 'By chapter' },
    ],
    o.day === o.todayDay ? 'today' : 'chapter',
    (id) => {
      switcher.classList.toggle('is-open', id === 'chapter');
      if (id === 'today') void go(o.todayDay);
    },
  );
  const switcher = h('div', { class: `lbs-switch ${o.day === o.todayDay ? '' : 'is-open'}` }, prev, h('div', { class: 'lbs-day' }, dayKicker, dayTitle), nextBtn);

  const el = h(
    'section',
    { class: 'screen lbs', 'aria-label': 'Leaderboard' },
    keyArt('vigil', { embers: 6, rays: false, cls: 'lbs-art' }),
    h(
      'header',
      { class: 'lbs-head' },
      iconButton('back', 'Back', () => o.onBack(), 'lbs-back'),
      h('div', { class: 'lbs-heading' }, h('h2', { class: 'lbs-title' }, 'Leaderboard'), h('p', { class: 'lbs-sub' }, 'Fastest climbs · lower is better')),
    ),
    h('div', { class: 'lbs-card ds-panel ds-panel--glass ds-panel--ornate' }, scopeTabs, switcher, body),
  );
  void go(day);
  return el;
};
