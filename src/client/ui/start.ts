// Home screen (expanded view): film-graded key art, cinematic title lockup,
// today's chapter, one forged-gold PLAY, then the four doors — Chapters,
// Leaderboard, Story, Trials — and the live "Become the enemy" offer.
import type { InitResponse, OpenClimb } from '../../shared/api';
import { formatTime } from '../../shared/sim/engine';
import { chapter, unlockDate } from '../../shared/story';
import { roleIconSvg } from './art';
import { button, chip, icon, iconButton, keyArt, type IconName } from './ds';
import { h, uName } from './dom';
import { feedback } from './ds';
import { rankBadge, streakBadge } from './kit';
import { roleFor } from './roles';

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
  /** Trials of Lanka hub */
  onTrials(): void;
  /** optional doors: shown as "soon" when absent */
  onLeaderboard?: () => void;
  onStory?: () => void;
};

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const chapterDate = (day: number, seasonStart: string) => {
  const d = new Date(unlockDate(day, seasonStart));
  return `${DOW[d.getUTCDay()]}, ${MON[d.getUTCMonth()]} ${d.getUTCDate()}`;
};

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
export const roman = (n: number) => ROMAN[n] ?? String(n);

const fmtNum = (v: number) => (v >= 10000 ? `${(v / 1000).toFixed(v >= 100000 ? 0 : 1)}k` : v.toLocaleString('en-US'));

/** A square "door" tile on the home screen. */
export const doorTile = (ico: IconName, label: string, onTap: (() => void) | undefined, o: { soon?: string; badge?: string } = {}) => {
  const off = !onTap;
  const b = h(
    'button',
    { type: 'button', class: `door ${off ? 'is-soon' : ''}`, 'aria-label': off ? `${label} — ${o.soon ?? 'coming soon'}` : label, 'aria-disabled': off ? 'true' : undefined },
    h('span', { class: 'door-ico', html: icon(ico, 24) }),
    h('span', { class: 'door-label' }, label),
    off ? h('span', { class: 'door-soon' }, o.soon ?? 'Soon') : o.badge ? h('span', { class: 'door-badge' }, o.badge) : null,
  );
  b.addEventListener('click', () => {
    feedback(b);
    if (onTap) onTap();
    else b.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(0)' }], { duration: 240 });
  });
  return b;
};

export const renderStart = (o: StartOpts): HTMLElement => {
  const { init, day } = o;
  const ch = chapter(day);
  const stats = day === init.todayDay ? init.today : init.postStats;
  const role = roleFor(day);
  const jai = Math.max(0, Math.min(100, Math.round(stats.jaiPct)));
  const climbed = init.climbed && day === init.postDay ? init.climbed : null;

  let muted = o.muted;
  const soundBtn = iconButton(muted ? 'soundOff' : 'soundOn', muted ? 'Sound off' : 'Sound on', () => {
    muted = !muted;
    soundBtn.innerHTML = icon(muted ? 'soundOff' : 'soundOn');
    soundBtn.setAttribute('aria-label', muted ? 'Sound off' : 'Sound on');
    soundBtn.title = muted ? 'Sound off' : 'Sound on';
    o.onMute(muted);
  });

  const top = h(
    'header',
    { class: 'home-top' },
    h('div', { class: 'home-badges' }, rankBadge(init.rankTitle), streakBadge(init.streak)),
    h('div', { class: 'home-icons' }, soundBtn, iconButton('gear', 'Settings', () => o.onSettings())),
  );

  const lockup = h(
    'div',
    { class: 'lockup' },
    h('p', { class: 'lockup-kicker ds-eyebrow' }, 'A saga in 30 days'),
    h('h1', { class: 'lockup-title' }, h('span', { class: 'lt-main' }, 'Hanuman'), h('span', { class: 'lt-sub' }, h('i', { 'aria-hidden': 'true' }), 'The Leap', h('i', { 'aria-hidden': 'true' }))),
  );

  const statRow = h(
    'div',
    { class: 'home-stats' },
    chip([h('span', { class: 'ds-live-dot', 'aria-hidden': 'true' }), h('b', null, fmtNum(stats.liveNow)), ' live'], { cls: 'chip-live', title: 'Climbing right now' }),
    chip([h('b', null, fmtNum(stats.players)), ' today'], { icon: 'users', title: 'Climbed today' }),
    chip(['Jai ', h('b', null, `${jai}%`)], { tone: 'gold', icon: 'sparkle', title: 'Community Jai meter' }),
  );

  const cleared = climbed
    ? chip([h('b', null, formatTime(Math.round((climbed.ms * 60) / 1000))), ` · rank #${climbed.rank}`], { tone: 'jade', icon: 'check', cls: 'home-cleared climbed-line' })
    : null;

  const play = button(
    o.playable ? (o.practice ? (climbed ? 'Replay chapter' : 'Practice chapter') : climbed ? 'Play again' : "Play today's chapter") : 'Open chapters',
    () => (o.playable ? o.onLeap(day) : o.onMap()),
    { kind: 'primary', size: 'xl', icon: o.playable ? 'play' : 'map', block: true, sheen: true, cls: 'leap-btn home-play', aria: o.playable ? `Play Day ${day}: ${ch.title}` : 'Open the chapter map' },
  );

  const todayLink =
    o.todayPlayable !== null && o.todayPlayable !== day
      ? button(`Today is Day ${o.todayPlayable} — play it`, () => o.onLeap(o.todayPlayable ?? day), { kind: 'ghost', size: 'sm', icon: 'next', cls: 'today-link' })
      : null;

  const practiceNote = o.practice
    ? h('p', { class: 'practice-line' }, h('span', { html: icon('info', 14) }), `Practice run — only today's chapter (Day ${o.todayPlayable ?? 1}) is ranked.`)
    : null;

  const chapterBlock = h(
    'section',
    { class: 'home-chapter', 'aria-label': "Today's chapter" },
    h('p', { class: 'ds-eyebrow hc-kicker' }, `Chapter ${day} · Act ${roman(ch.act)} · ${chapterDate(day, init.seasonStart)}`),
    h('h2', { class: 'hc-title' }, ch.title),
    h('p', { class: 'hc-teaser' }, ch.teaser),
    h('div', { class: 'hc-meta' }, statRow, cleared),
  );

  const doors = h(
    'nav',
    { class: 'doors', 'aria-label': 'More' },
    doorTile('map', 'Chapters', () => o.onChoose(), { badge: `${Object.keys(init.myBests).length}/30` }),
    doorTile('trophy', 'Ranks', o.onLeaderboard),
    doorTile('book', 'Story', o.onStory),
    doorTile('swords', 'Trials', () => o.onTrials(), { badge: `${init.prasad} Prasad` }),
  );

  const invasion = init.openClimbs.find((c) => c.day === day && c.name !== init.user.name);
  const enemy = h(
    'button',
    {
      type: 'button',
      class: `enemy-row ${invasion ? 'is-live' : ''}`,
      'aria-label': invasion ? `${uName(invasion.name)} is climbing now. Become ${role.name}` : `Become ${role.name}`,
    },
    h('span', { class: 'er-ico', html: roleIconSvg(role.icon, 30) }),
    h(
      'span',
      { class: 'er-text' },
      h('span', { class: 'er-k' }, invasion ? h('span', { class: 'ds-live-dot' }) : null, invasion ? `${uName(invasion.name)} is climbing now` : 'Become the enemy'),
      h('span', { class: 'er-t' }, invasion ? `Invade as ${role.name}` : `Play as ${role.name}`),
    ),
    h('span', { class: 'er-go', html: icon('next', 20) }),
  );
  enemy.addEventListener('click', () => {
    feedback(enemy);
    if (invasion) o.onInvade(invasion);
    else o.onEnemy();
  });

  const bottom = h('div', { class: 'home-bottom' }, chapterBlock, play, practiceNote, todayLink, doors, enemy);

  return h(
    'section',
    { class: 'screen home start', 'aria-label': 'Home' },
    keyArt('hero', { embers: 16, cls: 'home-art' }),
    h('div', { class: 'home-content' }, top, lockup, bottom),
  );
};
