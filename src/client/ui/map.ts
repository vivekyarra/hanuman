// Chapter map: a vertical journey through the seven acts. Each act is a
// region with its own light; chapters sit on a winding gold path as
// medallions (locked · available · cleared + stars + personal best).
// Tapping one opens a chapter sheet with PLAY.
//
// The component consumes a plain `MapData` (see buildMapData) so a richer
// chapter-select (e.g. "play any of the 30 days") only has to change the
// `isPlayable` rule or hand in its own nodes.
import type { InitResponse, MyBest } from '../../shared/api';
import { formatTime } from '../../shared/sim/engine';
import { ACTS, CHAPTERS, formatUnlock } from '../../shared/story';
import { chapterArt, fillArt } from './chapter';
import { button, chip, icon, iconButton, keyArt, medalStars, modal, progress, stars } from './ds';
import { h } from './dom';
import { isReduced } from './fx';
import { roman } from './start';
import { sfx } from './sound';

// ------------------------------------------------------------------ data interface

export type NodeState = 'locked' | 'available' | 'cleared' | 'soon';

export type MapNode = {
  day: number;
  title: string;
  teaser: string;
  act: number;
  state: NodeState;
  isToday: boolean;
  /** 0–3 */
  stars: number;
  best: MyBest | null;
  /** e.g. "Unlocks Thu, Dec 12" for locked nodes */
  note: string | null;
  /** playable, but not today's chapter: the run is practice (unranked) */
  practice: boolean;
};

export type MapAct = { n: number; title: string; days: [number, number] };

export type MapData = { nodes: MapNode[]; acts: MapAct[]; todayDay: number; focusDay: number };

/** Build map data from init + bests. `isPlayable` decides which days can be played. */
export const buildMapData = (
  init: InitResponse,
  official: Record<number, MyBest>,
  focusDay: number,
  isPlayable?: (day: number) => boolean,
  practiceBests?: Record<number, MyBest>,
  todayDay?: number,
): MapData => {
  const can = isPlayable ?? ((d: number) => d <= init.todayDay && d <= init.builtDays);
  const today = todayDay ?? Math.min(init.todayDay, Math.max(1, init.builtDays));
  // the better of the official and the practice best, per chapter
  const bests: Record<number, MyBest> = { ...official };
  for (const [d, p] of Object.entries(practiceBests ?? {})) {
    const k = Number(d);
    const b = bests[k];
    if (!b || p.ms < b.ms) bests[k] = p;
  }
  const nodes = CHAPTERS.map((ch): MapNode => {
    const b = bests[ch.day] ?? null;
    const playable = can(ch.day);
    const state: NodeState = b && playable ? 'cleared' : playable ? 'available' : ch.day <= init.todayDay ? 'soon' : 'locked';
    return {
      day: ch.day,
      title: ch.title,
      teaser: ch.teaser,
      act: ch.act,
      state,
      isToday: ch.day === today,
      stars: medalStars(b?.medal),
      best: b,
      note: state === 'locked' ? `Unlocks ${formatUnlock(ch.day, init.seasonStart)}` : state === 'soon' ? 'Being painted…' : null,
      practice: playable && ch.day !== today,
    };
  });
  return { nodes, acts: ACTS.map((a) => ({ n: a.n, title: a.title, days: a.days })), todayDay: today, focusDay };
};

// ------------------------------------------------------------------ view

export type MapOpts = {
  init: InitResponse;
  bests: Record<number, MyBest>;
  /** personal bests from practice / replay runs */
  practice?: Record<number, MyBest>;
  /** today's ranked chapter */
  today?: number;
  focusDay: number;
  onPlay(day: number): void;
  onBack(): void;
  backLabel: string;
  /** override which days are playable (chapter-select) */
  isPlayable?: (day: number) => boolean;
  /** or hand in fully built data */
  data?: MapData;
};

const msTicks = (ms: number) => Math.round((ms * 60) / 1000);
const STEP = 104;
const lane = (i: number) => 50 + Math.sin(i * 1.05 + 0.6) * 26;

export const renderMap = (o: MapOpts): { el: HTMLElement; mount(): void; destroy(): void } => {
  const data = o.data ?? buildMapData(o.init, o.bests, o.focusDay, o.isPlayable, o.practice, o.today);
  const cleared = data.nodes.filter((n) => n.state === 'cleared').length;
  const starSum = data.nodes.reduce((a, n) => a + n.stars, 0);
  const nodeEls = new Map<number, HTMLButtonElement>();

  const list = h('div', { class: 'jm-list' });
  for (const act of data.acts) {
    const nodes = data.nodes.filter((n) => n.day >= act.days[0] && n.day <= act.days[1]);
    if (!nodes.length) continue;
    const actCleared = nodes.filter((n) => n.state === 'cleared').length;
    const allLocked = nodes.every((n) => n.state === 'locked');
    const hgt = nodes.length * STEP + 24;
    // winding path through the medallions (viewBox: 100 × hgt; x in %)
    let d = '';
    let done = '';
    nodes.forEach((n, i) => {
      const x = lane(n.day - 1);
      const y = 12 + STEP / 2 + i * STEP;
      if (i === 0) d = `M${x} ${y - STEP / 2 - 12}L${x} ${y}`;
      else {
        const px = lane(n.day - 2);
        const py = y - STEP;
        d += ` C${px} ${py + STEP * 0.55} ${x} ${y - STEP * 0.55} ${x} ${y}`;
      }
      if (n.state === 'cleared' || n.state === 'available') done = d;
    });
    d += ` L${lane(nodes[nodes.length - 1]!.day - 1)} ${hgt}`;
    const path = h('div', {
      class: 'jm-path',
      'aria-hidden': 'true',
      html: `<svg viewBox='0 0 100 ${hgt}' preserveAspectRatio='none' width='100%' height='${hgt}'>
        <path d='${d}' class='jm-path-base' vector-effect='non-scaling-stroke'/>
        <path d='${done}' class='jm-path-done' vector-effect='non-scaling-stroke'/></svg>`,
    });
    const track = h('div', { class: 'jm-track', style: `height:${hgt}px` }, path);
    nodes.forEach((n, i) => {
      const x = lane(n.day - 1);
      const right = x < 50;
      const sub =
        n.state === 'cleared' && n.best
          ? h('span', { class: 'jn-sub' }, stars(n.stars, 13), h('span', { class: 'jn-time ds-num' }, formatTime(msTicks(n.best.ms))))
          : n.state === 'available'
            ? h('span', { class: 'jn-sub' }, stars(0, 13))
            : h('span', { class: 'jn-sub jn-note' }, n.note ?? '');
      const b = h(
        'button',
        {
          type: 'button',
          class: `jnode st-${n.state} ${n.isToday ? 'is-today' : ''} ${right ? 'lbl-r' : 'lbl-l'}`,
          style: `left:${x}%;top:${12 + STEP / 2 + i * STEP}px`,
          'aria-label': `Day ${n.day}: ${n.title}. ${n.state === 'cleared' ? `Cleared, ${n.stars} of 3 stars` : n.state === 'available' ? 'Available' : n.note ?? 'Locked'}`,
        },
        h(
          'span',
          { class: 'jn-medal' },
          h('span', { class: 'jn-num' }, String(n.day)),
          n.state === 'locked' || n.state === 'soon' ? h('span', { class: 'jn-lock', html: icon(n.state === 'soon' ? 'clock' : 'lock', 14) }) : null,
          n.state === 'cleared' ? h('span', { class: 'jn-check', html: icon('check', 12) }) : null,
        ),
        n.isToday ? h('span', { class: 'jn-today' }, 'Today') : null,
        h('span', { class: 'jn-label' }, h('span', { class: 'jn-title' }, n.title), sub),
      );
      b.addEventListener('click', () => openSheet(n));
      nodeEls.set(n.day, b);
      track.append(b);
    });
    list.append(
      h(
        'section',
        { class: `jm-act act-${act.n} ${allLocked ? 'is-locked' : ''}`, 'aria-label': `Act ${roman(act.n)}: ${act.title}` },
        h(
          'header',
          { class: 'jm-act-head' },
          h('span', { class: 'ds-eyebrow' }, `Act ${roman(act.n)} · Days ${act.days[0]}–${act.days[1]}`),
          h('h3', { class: 'jm-act-title' }, act.title),
          h('span', { class: 'jm-act-count ds-num' }, `${actCleared}/${nodes.length}`),
        ),
        track,
      ),
    );
  }
  list.append(h('footer', { class: 'jm-foot' }, h('div', { class: 'ds-rule' }), "Based on Valmiki's Ramayana. Retold with devotion."));

  // ---- chapter sheet
  let sheetHost: HTMLElement | null = null;
  const openSheet = (n: MapNode) => {
    sfx.play('tap');
    const canPlay = n.state === 'available' || n.state === 'cleared';
    const art = h('div', { class: `cs-art ${canPlay ? '' : 'is-locked'}`, html: chapterArt(n.day) });
    fillArt(art);
    const statsRow = n.best
      ? h(
          'div',
          { class: 'cs-best' },
          stars(n.stars, 18),
          chip([h('b', null, formatTime(msTicks(n.best.ms)))], { icon: 'clock', tone: 'gold' }),
          chip([h('b', null, String(n.best.falls)), n.best.falls === 1 ? ' fall' : ' falls'], { icon: 'fall' }),
        )
      : null;
    const label = n.practice ? (n.state === 'cleared' ? 'Replay' : 'Practice') : n.state === 'cleared' ? 'Play again' : 'Play chapter';
    const cta = canPlay
      ? h(
          'div',
          { class: 'cs-act' },
          button(label, () => {
            m.close();
            o.onPlay(n.day);
          }, { kind: 'primary', size: 'lg', icon: 'play', block: true, sheen: n.state === 'available' && !n.practice, cls: 'mc-leap' }),
          h(
            'p',
            { class: `cs-note ${n.practice ? 'practice' : ''}` },
            n.practice
              ? n.day > data.todayDay
                ? `Practice · ranked on ${formatUnlock(n.day, o.init.seasonStart)}`
                : "Practice · only today's chapter is ranked"
              : 'Ranked on the daily board',
          ),
        )
      : h('p', { class: 'cs-locked' }, h('span', { html: icon(n.state === 'soon' ? 'clock' : 'lock', 18) }), n.state === 'soon' ? 'This chapter is still being painted.' : `${n.note ?? 'Locked'} — come back then.`);
    const m = modal(
      sheetHost ?? document.body,
      { label: `Day ${n.day}: ${n.title}`, sheet: true, cls: 'chapter-sheet' },
      art,
      h('p', { class: 'ds-eyebrow cs-kicker' }, `Day ${n.day} · Act ${roman(n.act)}${n.isToday ? ' · Today' : ''}`),
      h('h3', { class: 'cs-title' }, n.title),
      h('p', { class: 'cs-teaser' }, n.teaser),
      statsRow,
      cta,
    );
  };

  const head = h(
    'header',
    { class: 'jm-head' },
    iconButton('back', o.backLabel, () => o.onBack(), 'jm-back map-back'),
    h('div', { class: 'jm-heading' }, h('h2', { class: 'jm-title' }, 'Chapters'), h('p', { class: 'jm-sub ds-num' }, `${cleared} of 30 cleared · `, h('span', { html: icon('star', 13), class: 'jm-star' }), ` ${starSum}/90`)),
    h('div', { class: 'jm-prog' }, progress(cleared / 30, { label: 'Saga progress' }).el),
  );

  const scroller = h('div', { class: 'jm-scroll', tabindex: '-1' }, list);
  const el = h('section', { class: 'screen journey storymap', 'aria-label': 'Chapter map' }, keyArt('vigil', { embers: 8, rays: false, cls: 'jm-art' }), head, scroller);
  sheetHost = el;

  return {
    el,
    mount() {
      const target = nodeEls.get(data.focusDay) ?? nodeEls.get(data.todayDay);
      if (!target) return;
      const sr = scroller.getBoundingClientRect();
      const tr = target.getBoundingClientRect();
      const y = scroller.scrollTop + tr.top - sr.top - sr.height / 2 + tr.height / 2;
      if (isReduced()) scroller.scrollTop = y;
      else {
        scroller.scrollTop = Math.max(0, y - 260);
        requestAnimationFrame(() => scroller.scrollTo({ top: y, behavior: 'smooth' }));
      }
      target.classList.add('is-focus');
    },
    destroy() {
      /* nothing global to release */
    },
  };
};
