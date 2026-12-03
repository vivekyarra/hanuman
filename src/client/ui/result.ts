// THE result card (SPEC §8.2 #6 + §7.1): one screen, chapter art, medal, time,
// streak, Jai, rank, today's top 3 + neighbours, "where the army fell", actions.
import type { FallsResponse, LbEntry, Medal, SubmitOk } from '../../shared/api';
import type { Level } from '../../shared/types';
import { formatTime } from '../../shared/sim/engine';
import { chapter } from '../../shared/story';
import { conchSvg, flagSvg, flameSvg, joinSvg, mapSvg, medalSvg, shareSvg, swordsSvg } from './art';
import { chapterArt, fillArt } from './chapter';
import { h, sleep, uName } from './dom';
import { fallMapSvg } from './fallmap';
import { countUp, flyText, isReduced, petalBurst } from './fx';
import { btn } from './kit';
import { roleFor } from './roles';
import { sfx } from './sound';

export type ResultData = {
  day: number;
  level: Level;
  ticks: number;
  falls: number;
  motes: number;
  medal: Medal;
  newBest: boolean;
  streak: number;
  /** null when the run could not be uploaded (saved locally) or was rejected */
  server: SubmitOk | null;
  status: 'ok' | 'offline' | 'rejected' | 'practice';
  /** practice / replay of a chapter that is not today's: a personal best, no ranking */
  practice?: { bestMs: number; verified: boolean; today: number };
  /** jai % before this run (for the meter animation) */
  jaiBefore: number;
  jaiAfter: number;
  jaiAdded: number;
  players: number;
  invader: string | null;
  fallYs: number[];
  isSubscribed: boolean;
  subredditName: string;
  /** Day 6: the gracious greeting earned Rama's praise */
  blessing: string | null;
};

export type ResultActions = {
  onShare(btn: HTMLButtonElement): void;
  onMap(): void;
  onChoose(): void;
  onJoin(btn: HTMLButtonElement): void;
  onReplay(): void;
  onWatchBest(): void;
  onEnemy(): void;
  /** Trials of Lanka: "Think you can build harder? Forge a Trial" */
  onForge(): void;
  onTrials(): void;
  loadFalls(): Promise<FallsResponse | null>;
};

const MEDAL_LABEL: Record<Medal, string> = { gold: 'Gold', silver: 'Silver', bronze: 'Bronze' };
const MEDAL_ICON = ['👑', '🥈', '🥉'];
const msToTicks = (ms: number) => Math.round((ms * 60) / 1000);
const secs = (ms: number) => `${(Math.abs(ms) / 1000).toFixed(1)} s`;

const lbRow = (e: LbEntry, i: number) =>
  h(
    'li',
    { class: `lb-row ${e.me ? 'me' : ''}` },
    h('span', { class: 'lb-medal', 'aria-hidden': 'true' }, MEDAL_ICON[i] ?? `#${e.rank}`),
    h('span', { class: 'lb-name' }, e.me ? 'You' : uName(e.name), e.invaded ? h('span', { class: 'lb-sword', title: 'Survived an invader' }, ' ⚔') : null),
    h('span', { class: 'lb-time' }, formatTime(msToTicks(e.ms))),
  );

export const renderResult = (d: ResultData, a: ResultActions): { el: HTMLElement; play(): Promise<void> } => {
  const ch = chapter(d.day);
  const s = d.server;
  const role = roleFor(d.day);

  // ---------------- header: painted chapter art in a gold frame
  const ribbon = d.newBest ? h('div', { class: 'rc-ribbon', 'aria-label': 'New best' }, h('span', null, 'NEW BEST')) : null;
  const invBadge = d.invader
    ? h('div', { class: 'rc-invaded', title: `Invaded by ${uName(d.invader)}` }, h('span', { html: swordsSvg(18) }), 'Survived an invader')
    : null;
  const artEl = h('div', { class: 'rc-art', html: chapterArt(d.day) });
  fillArt(artEl);
  const head = h(
    'header',
    { class: 'rc-head' },
    artEl,
    h('div', { class: 'rc-art-shade' }),
    h('div', { class: 'rc-chapter' }, h('span', { class: 'rc-day' }, `Day ${d.day} · ${d.practice ? 'Practice complete' : 'Chapter complete'}`), h('h2', { class: 'rc-title' }, ch.title)),
    ribbon,
    invBadge,
  );

  // ---------------- hero: medal · time · streak
  const medalEl = h('div', { class: `rc-medal m-${d.medal}`, html: medalSvg(d.medal, 84) });
  const timeVal = h('div', { class: 'rc-time-val', 'aria-live': 'polite' }, '0:00.00');
  const fallsVal = h('b', null, '0');
  const motesVal = h('b', null, '0');
  const flame = h('div', { class: `rc-streak ${d.streak > 0 ? 'lit' : ''}` }, h('div', { class: 'rc-flame', html: flameSvg(34) }), h('b', { class: 'rc-streak-n' }, String(d.streak)), h('span', null, 'day streak'));
  const hero = h(
    'div',
    { class: 'rc-hero' },
    h('div', { class: 'rc-medal-wrap' }, medalEl, h('span', { class: `rc-medal-label ml-${d.medal}` }, MEDAL_LABEL[d.medal])),
    h(
      'div',
      { class: 'rc-time' },
      timeVal,
      h('div', { class: 'rc-sub' }, h('span', { class: 'chip chip-falls' }, fallsVal, d.falls === 1 ? ' fall' : ' falls'), h('span', { class: 'chip chip-motes' }, motesVal, ' motes')),
    ),
    flame,
  );

  // ---------------- Jai meter
  const fill = h('div', { class: 'jai-fill' });
  const flag = h('div', { class: 'jai-flag', html: flagSvg(24) });
  const pctEl = h('b', { class: 'jai-pct' }, `${Math.round(d.jaiBefore)}%`);
  const conch = h('div', { class: 'jai-conch', html: conchSvg(40) });
  const jai = h(
    'div',
    { class: 'rc-jai', role: 'group', 'aria-label': `Community Jai meter ${Math.round(d.jaiAfter)} percent` },
    conch,
    h(
      'div',
      { class: 'jai-body' },
      h('div', { class: 'jai-top' }, h('span', { class: 'jai-army' }, h('b', null, String(d.players)), ' vanaras today'), h('span', { class: 'jai-label' }, 'Jai ', pctEl)),
      h('div', { class: 'jai-track' }, fill, flag, h('div', { class: 'jai-ticks' })),
    ),
  );
  const setJai = (pct: number) => {
    const p = Math.max(0, Math.min(100, pct));
    fill.style.width = `${p}%`;
    flag.style.left = `${p}%`;
  };
  setJai(d.jaiBefore);

  // ---------------- army: rank / top 3 / neighbours + fall map
  let armyLeft: HTMLElement;
  let rankNum: HTMLElement | null = null;
  if (d.practice && d.status === 'practice') {
    const p = d.practice;
    armyLeft = h(
      'div',
      { class: 'rc-rankcol rc-practice' },
      h('div', { class: 'rc-pr-tag' }, d.day === p.today ? 'Practice' : 'Practice · Replay'),
      h('p', { class: 'rc-pr-best' }, 'Your best on this chapter ', h('b', null, formatTime(msToTicks(p.bestMs)))),
      h('p', { class: 'rc-pr-note' }, p.verified ? '✓ Verified by the server. ' : 'Saved on this device. ', `Only today's chapter (Day ${p.today}) counts for the daily ranks and your streak.`),
      btn(`Choose a chapter · today is Day ${p.today}`, () => a.onChoose(), { kind: 'link', cls: 'inline-link' }),
    );
  } else if (s) {
    rankNum = h('b', { class: 'rk-num' }, `#${s.of}`);
    const above = s.neighbors.filter((n) => n.ms < s.ms && !n.me).sort((x, y) => y.ms - x.ms)[0];
    const below = s.neighbors.filter((n) => n.ms > s.ms && !n.me).sort((x, y) => x.ms - y.ms)[0];
    const neigh = h('div', { class: 'rc-neigh' });
    if (above) neigh.append(h('p', null, h('b', null, uName(above.name)), ` beat you by ${secs(s.ms - above.ms)} — `, btn('try again?', () => a.onReplay(), { kind: 'link', cls: 'inline-link' })));
    if (below && !above && s.rank !== 1) neigh.append(h('p', null, 'You beat ', h('b', null, uName(below.name)), ` by ${secs(below.ms - s.ms)}`));
    if (!above && s.rank === 1) neigh.append(h('p', { class: 'rc-first' }, '👑 Fastest vanara today!'));
    armyLeft = h(
      'div',
      { class: 'rc-rankcol' },
      h('div', { class: 'rc-rank' }, rankNum, h('span', { class: 'rk-of' }, `of ${s.of} vanaras`)),
      h('div', { class: 'rc-pct' }, h('span', { class: 'pct-bar' }, h('span', { class: 'pct-fill', style: `width:${Math.round(s.percentile)}%` })), `faster than ${Math.round(s.percentile)}%`),
      h('div', { class: 'rc-sec-title' }, "Today's top vanaras"),
      h('ol', { class: 'lb' }, ...s.top3.slice(0, 3).map(lbRow)),
      neigh,
    );
  } else {
    armyLeft = h(
      'div',
      { class: 'rc-rankcol rc-offline' },
      h('div', { class: 'rc-offline-ico', 'aria-hidden': 'true' }, d.status === 'rejected' ? '✧' : '☁'),
      h('p', { class: 'rc-offline-title' }, d.status === 'rejected' ? 'This climb could not be verified' : 'Time saved locally — will sync'),
      h(
        'p',
        { class: 'rc-offline-sub' },
        d.status === 'rejected'
          ? 'Every time on the board is re-checked by the server. Leap again to join the ranks!'
          : 'Your climb is safe on this device. Rank and the army appear once you are back online.',
      ),
    );
  }
  const mapBox = h('div', { class: 'fallmap-box' });
  const drawMap = (f: FallsResponse | null) => {
    const r = mapBox.getBoundingClientRect();
    const w = Math.max(56, Math.round(r.width || 86));
    const hh = Math.max(110, Math.round(r.height || 190));
    mapBox.innerHTML = fallMapSvg(d.level, w, hh, f?.buckets ?? [], f?.bucket ?? 2, d.fallYs);
  };
  const fallFig = h(
    'figure',
    { class: 'rc-fallmap' },
    mapBox,
    h('figcaption', null, 'Where the army fell', h('span', { class: 'fm-legend' }, h('i', { class: 'dot red' }), 'all ', h('i', { class: 'dot gold' }), 'you')),
  );
  const army = h('section', { class: 'rc-army', 'aria-label': "Today's vanaras" }, armyLeft, fallFig);

  // ---------------- actions
  const lbl = (long: string, short: string) => h('span', { class: 'btn-label' }, h('span', { class: 'lg' }, long), h('span', { class: 'st' }, short));
  const shareBtn = btn(lbl('Share to comments', 'Share'), (_e, b) => a.onShare(b), { kind: 'primary', icon: shareSvg(), cls: 'rc-share' });
  const mapBtn = btn(lbl('Story Map', 'Map'), () => a.onMap(), { kind: 'paper', icon: mapSvg(22) });
  const joinBtn = d.isSubscribed ? null : btn(lbl(`Join r/${d.subredditName}`, 'Join'), (_e, b) => a.onJoin(b), { kind: 'indigo', icon: joinSvg(), cls: 'rc-join' });
  const actions = h('div', { class: `rc-actions ${joinBtn ? 'three' : 'two'}` }, shareBtn, mapBtn, joinBtn);
  const links = h(
    'nav',
    { class: 'rc-links', 'aria-label': 'More' },
    btn('↻ Replay', () => a.onReplay(), { kind: 'link', aria: 'Replay this chapter' }),
    btn('☰ Chapters', () => a.onChoose(), { kind: 'link', aria: 'Choose a chapter' }),
    d.practice ? null : btn("▶ Today's best", () => a.onWatchBest(), { kind: 'link', aria: "Watch today's best climb" }),
    d.practice ? null : btn(`Become ${role.name}`, () => a.onEnemy(), { kind: 'link' }),
    btn('⚔ Trials', () => a.onTrials(), { kind: 'link', aria: 'Trials of Lanka' }),
  );
  const forgeCta = btn(
    h('span', { class: 'btn-label' }, 'Think you can build harder? ', h('b', null, 'Forge a Trial ⚒')),
    () => a.onForge(),
    { kind: 'link', cls: 'rc-forge-cta', aria: 'Think you can build harder? Forge a Trial' },
  );

  const blessing = d.blessing ? h('div', { class: 'rc-blessing' }, d.blessing) : null;

  const card = h(
    'article',
    { class: `rc paper framed medal-${d.medal}` },
    head,
    h('div', { class: 'rc-col rc-a' }, hero, blessing, d.practice ? null : jai),
    h('div', { class: 'rc-col rc-b' }, army, actions, links, forgeCta),
  );
  const el = h('section', { class: 'screen result', 'aria-label': 'Result' }, h('div', { class: 'rc-glow', 'aria-hidden': 'true' }), card);

  const play = async () => {
    drawMap(null);
    void a.loadFalls().then((f) => drawMap(f));
    const fast = isReduced();
    card.classList.add('in');
    await sleep(fast ? 0 : 260);
    medalEl.classList.add('stamp');
    sfx.play(d.medal === 'gold' ? 'medal' : 'land');
    await sleep(fast ? 0 : 160);
    const t = countUp(timeVal, d.ticks, (n) => formatTime(Math.round(n)), 950);
    void countUp(fallsVal, d.falls, (n) => String(Math.round(n)), 700);
    void countUp(motesVal, d.motes, (n) => String(Math.round(n)), 800);
    await t;
    timeVal.classList.add('done');
    if (d.medal === 'gold' || d.newBest) {
      const r = medalEl.getBoundingClientRect();
      petalBurst(r.left + r.width / 2, r.top + r.height / 2, d.medal === 'gold' && d.newBest ? 64 : 44);
      sfx.play('finish');
    }
    ribbon?.classList.add('in');
    flame.classList.add('pop');
    if (d.jaiAdded > 0) {
      void flyText(`+${d.jaiAdded} Jai`, timeVal, conch);
      await sleep(fast ? 0 : 700);
      conch.classList.add('blow');
      sfx.play('mote');
    }
    setJai(d.jaiAfter);
    void countUp(pctEl, d.jaiAfter, (n) => `${Math.round(n)}%`, 800, d.jaiBefore);
    if (s && rankNum) {
      const rn = rankNum;
      void countUp(rn, s.rank, (n) => `#${Math.round(n)}`, 900, Math.max(s.rank, s.of));
    }
  };

  return { el, play };
};
