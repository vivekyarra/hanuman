// Start screen (expanded view): title lockup over the Phaser backdrop, today's
// chapter, live stats, one big LEAP. Optional live-invasion offer.
import type { InitResponse, OpenClimb } from '../../shared/api';
import { formatTime } from '../../shared/sim/engine';
import { chapter, unlockDate } from '../../shared/story';
import { emblemSvg, gearSvg, lotusCrest, mandala, mapSvg, roleIconSvg, soundSvg } from './art';
import { h, uName } from './dom';
import { btn, rankBadge, streakBadge } from './kit';
import { roleFor } from './roles';
import { laddooSvg } from './trials';

export type StartOpts = {
  init: InitResponse;
  day: number;
  /** today's playable chapter if this post is older */
  todayPlayable: number | null;
  playable: boolean;
  muted: boolean;
  onLeap(day: number): void;
  onMap(): void;
  /** open the 30-chapter picker */
  onChoose(): void;
  /** this chapter is not today's: it plays as practice */
  practice: boolean;
  onEnemy(): void;
  onInvade(c: OpenClimb): void;
  /** Trials of Lanka hub */
  onTrials(): void;
  onSettings(): void;
  onMute(muted: boolean): void;
};

const chaptersSvg =
  '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>';

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const chapterDate = (day: number, seasonStart: string) => {
  const d = new Date(unlockDate(day, seasonStart));
  return `${DOW[d.getUTCDay()]}, ${MON[d.getUTCMonth()]} ${d.getUTCDate()}`;
};

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
export const roman = (n: number) => ROMAN[n] ?? String(n);

export const renderStart = (o: StartOpts): HTMLElement => {
  const { init, day } = o;
  const ch = chapter(day);
  const stats = day === init.todayDay ? init.today : init.postStats;
  const role = roleFor(day);
  const jai = Math.max(0, Math.min(100, Math.round(stats.jaiPct)));

  let muted = o.muted;
  const soundBtn = btn('', () => {
    muted = !muted;
    const ico = soundBtn.querySelector('.btn-ico');
    if (ico) ico.innerHTML = soundSvg(!muted);
    soundBtn.setAttribute('aria-label', muted ? 'Sound off' : 'Sound on');
    o.onMute(muted);
  }, { kind: 'icon', icon: soundSvg(!muted), aria: muted ? 'Sound off' : 'Sound on' });

  const top = h(
    'div',
    { class: 'start-top' },
    h('div', { class: 'start-badges' }, rankBadge(init.rankTitle), streakBadge(init.streak)),
    h('div', { class: 'start-icons' }, soundBtn, btn('', () => o.onSettings(), { kind: 'icon', icon: gearSvg(), aria: 'Settings' })),
  );

  const lockup = h(
    'div',
    { class: 'lockup' },
    h('div', { class: 'lockup-mandala', html: mandala(340) }),
    h('div', { class: 'lockup-kicker' }, `Day ${day} of 30 · ${chapterDate(day, init.seasonStart)}`),
    h('h1', { class: 'lockup-title' }, h('span', { class: 'lt-han' }, 'HANUMAN'), h('span', { class: 'lt-leap' }, h('i', null, '❖'), 'THE LEAP', h('i', null, '❖'))),
  );

  const statsLine = h(
    'p',
    { class: 'stats-line' },
    h('span', { class: 'live-dot', 'aria-hidden': 'true' }),
    h('b', null, String(stats.liveNow)),
    ' climbing now · ',
    h('b', null, String(stats.players)),
    ' climbed today · Jai ',
    h('b', null, `${jai}%`),
  );

  const climbed = init.climbed && day === init.postDay
    ? h('p', { class: 'climbed-line' }, '✓ You climbed today · ', h('b', null, formatTime(Math.round((init.climbed.ms * 60) / 1000))), ` · rank #${init.climbed.rank}`)
    : null;

  const leap = btn(h('span', { class: 'leap-label' }, o.playable ? (o.practice ? 'PRACTICE' : init.climbed && day === init.postDay ? 'LEAP AGAIN' : 'LEAP') : 'STORY MAP'), () => (o.playable ? o.onLeap(day) : o.onMap()), {
    kind: 'primary',
    size: 'xl',
    cls: 'leap-btn',
    aria: o.playable ? `Leap — play Day ${day}` : 'Open the story map',
  });

  const invasion = init.openClimbs.find((c) => c.day === day && c.name !== init.user.name);
  const invadeBox = invasion
    ? h(
        'div',
        { class: 'invade-offer' },
        h('p', { class: 'invade-text' }, h('span', { class: 'bolt', 'aria-hidden': 'true' }, '⚡'), h('b', null, uName(invasion.name)), ' is climbing now'),
        btn(`Become ${role.name}`, () => o.onInvade(invasion), { kind: 'gold', size: 'sm', icon: roleIconSvg(role.icon, 24), cls: 'invade-go' }),
      )
    : null;

  const practiceNote = o.practice
    ? h('p', { class: 'practice-line' }, `Practice — only today's chapter (Day ${o.todayPlayable ?? 1}) counts for the daily ranks.`)
    : null;

  const choose = btn('Choose chapter', () => o.onChoose(), { kind: 'gold', size: 'sm', icon: chaptersSvg, cls: 'choose-btn', aria: 'Choose any of the 30 chapters to play' });

  const row = h(
    'div',
    { class: 'start-row' },
    btn('Story Map', () => o.onMap(), { kind: 'paper', size: 'sm', icon: mapSvg(22) }),
    invadeBox ? null : btn(`Become ${role.name}`, () => o.onEnemy(), { kind: 'indigo', size: 'sm', icon: roleIconSvg(role.icon, 24), cls: 'become' }),
  );

  const trials = h(
    'button',
    { type: 'button', class: 'start-trials', 'aria-label': `Trials of Lanka. You have ${init.prasad} Prasad, forger rank ${init.forgerRank}` },
    h('span', { class: 'st-k' }, '⚔ Trials of Lanka'),
    h('span', { class: 'st-v' }, h('span', { html: laddooSvg(18) }), h('b', null, String(init.prasad)), ` Prasad · ${init.forgerRank}`),
  );
  trials.addEventListener('click', () => o.onTrials());

  const todayLink =
    o.todayPlayable !== null && o.todayPlayable !== day
      ? btn(`Play today's chapter · Day ${o.todayPlayable} →`, () => o.onLeap(o.todayPlayable ?? day), { kind: 'link', cls: 'today-link' })
      : null;

  const card = h(
    'div',
    { class: 'start-card paper framed' },
    h('div', { class: 'crest', html: lotusCrest(110) }),
    h('div', { class: 'chap-kicker' }, h('span', { class: 'chap-emblem', html: emblemSvg(ch.emblem, 26) }), `Chapter ${day} · Act ${roman(ch.act)}`),
    h('h2', { class: 'chap-title' }, ch.title),
    h('p', { class: 'chap-date' }, `Day ${day} of 30 · ${chapterDate(day, init.seasonStart)}`),
    h('p', { class: 'chap-teaser' }, ch.teaser),
    statsLine,
    climbed,
    leap,
    practiceNote,
    choose,
    invadeBox,
    row,
    trials,
    todayLink,
  );

  return h('section', { class: 'screen start', 'aria-label': 'Start' }, top, lockup, card);
};
