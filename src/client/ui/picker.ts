// "Choose chapter": every one of the 30 chapters in one sheet. Today's chapter
// is the ranked daily climb; any other plays as Practice (or Replay once
// beaten), verified by the server and kept as a personal best.
import type { InitResponse, MyBest } from '../../shared/api';
import { formatTime } from '../../shared/sim/engine';
import { CHAPTERS } from '../../shared/story';
import { emblemSvg } from './art';
import { button, iconButton, medalStars, stars } from './ds';
import { h } from './dom';
import { roman } from './start';
import { sfx } from './sound';

export type PickerOpts = {
  init: InitResponse;
  bests: Record<number, MyBest>;
  practice: Record<number, MyBest>;
  /** today's ranked chapter */
  today: number;
  onPick(day: number): void;
  onMap(): void;
  onClose(): void;
  /** 'story': the sheet picks a chapter's story to watch instead of a climb */
  mode?: 'play' | 'story';
};

const ticks = (ms: number) => Math.round((ms * 60) / 1000);

/** the better of an official and a practice best */
export const bestOf = (a: MyBest | undefined, b: MyBest | undefined): MyBest | undefined => (!a ? b : !b ? a : b.ms < a.ms ? b : a);

export const renderPicker = (o: PickerOpts): HTMLElement => {
  const built = Math.max(1, o.init.builtDays);
  let first: HTMLButtonElement | null = null;
  const tiles = CHAPTERS.map((ch) => {
    const best = bestOf(o.bests[ch.day], o.practice[ch.day]);
    const isToday = ch.day === o.today;
    const open = ch.day <= built;
    const story = o.mode === 'story';
    const tag = !open ? 'Being painted' : story ? 'Watch story' : isToday ? 'Today · ranked' : best ? 'Replay' : 'Practice';
    const b = h(
      'button',
      {
        type: 'button',
        class: `pk-tile ${isToday ? 'is-today' : ''} ${best ? 'is-done' : ''}`,
        'aria-label': `Day ${ch.day}: ${ch.title}. ${tag}${best ? `, best ${formatTime(ticks(best.ms))}` : ''}`,
        ...(open ? {} : { disabled: '' }),
      },
      h('span', { class: 'pk-em', html: emblemSvg(ch.emblem, 34) }),
      h('span', { class: 'pk-num' }, String(ch.day)),
      h('span', { class: 'pk-title' }, ch.title),
      h('span', { class: 'pk-tag' }, tag),
      best ? h('span', { class: 'pk-best' }, stars(medalStars(best.medal), 11, 'pk-stars'), h('span', { class: 'ds-num' }, formatTime(ticks(best.ms)))) : null,
    );
    b.addEventListener('click', () => {
      sfx.play('tap');
      o.onPick(ch.day);
    });
    if (isToday) first = b;
    return { act: ch.act, el: b };
  });

  const grid = h('div', { class: 'pk-grid' });
  let act = 0;
  for (const t of tiles) {
    if (t.act !== act) {
      act = t.act;
      grid.append(h('div', { class: 'pk-act' }, `Act ${roman(act)}`));
    }
    grid.append(t.el);
  }

  const close = () => {
    sheet.classList.add('out');
    window.removeEventListener('keydown', onKey);
    setTimeout(() => o.onClose(), 180);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  };
  window.addEventListener('keydown', onKey);

  const card = h(
    'div',
    { class: 'pk-card ds-panel ds-panel--glass ds-panel--ornate', role: 'dialog', 'aria-modal': 'true', 'aria-label': o.mode === 'story' ? 'Watch a story' : 'Choose a chapter' },
    h(
      'header',
      { class: 'pk-head' },
      h('p', { class: 'ds-eyebrow pk-eyebrow' }, 'Thirty chapters'),
      h('h2', { class: 'pk-h' }, o.mode === 'story' ? 'Watch a story' : 'Choose a chapter'),
      h(
        'p',
        { class: 'pk-sub' },
        o.mode === 'story'
          ? 'Pick any day to watch its story: the opening, then how it ends.'
          : `Day ${o.today} is today's ranked climb. Every other chapter is Practice: verified and kept as your best, but not ranked.`,
      ),
      iconButton('close', 'Close', () => close(), 'pk-close'),
    ),
    grid,
    h('footer', { class: 'pk-foot' }, button('Journey map', () => o.onMap(), { kind: 'secondary', size: 'sm', icon: 'map', aria: 'Open the journey map' })),
  );
  const sheet = h('div', { class: 'picker' }, card);
  sheet.addEventListener('click', (e) => {
    if (e.target === sheet) close();
  });
  requestAnimationFrame(() => {
    sheet.classList.add('in');
    const f = first as HTMLButtonElement | null;
    f?.scrollIntoView({ block: 'center' });
    f?.focus({ preventScroll: true });
  });
  return sheet;
};
