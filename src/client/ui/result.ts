// Result screen (SPEC §8.2 #6 + §7.1), cinematic edition: a title card slams
// in over the leap key art, stars stamp one by one, the time and rank count
// up, then the army panel rises — leaderboard snippet, streak flame, Jai, the
// "where the army fell" map — and the actions: Share · Try again · Next.
// A rejected / offline run plays the sombre variant instead.
import type { FallsResponse, LbEntry, Medal, SubmitOk } from '../../shared/api';
import type { Level } from '../../shared/types';
import { formatTime } from '../../shared/sim/engine';
import { chapter } from '../../shared/story';
import { button, chip, haptic, icon, keyArt, medalStars, panel, progress, stars } from './ds';
import { h, sleep, uName } from './dom';
import { fallMapSvg } from './fallmap';
import { countUp, flyText, isReduced, petalBurst } from './fx';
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
  /** next chapter, when it can be played */
  onNext?: () => void;
};

const MEDAL_LABEL: Record<Medal, string> = { gold: 'Gold', silver: 'Silver', bronze: 'Bronze' };
const msToTicks = (ms: number) => Math.round((ms * 60) / 1000);
const secs = (ms: number) => `${(Math.abs(ms) / 1000).toFixed(2)}s`;

const lbRow = (e: LbEntry) =>
  h(
    'li',
    { class: `lb-row ${e.me ? 'me' : ''} r${e.rank}` },
    h('span', { class: 'lb-rank ds-num' }, e.rank <= 3 ? h('span', { class: 'lb-crown', html: icon(e.rank === 1 ? 'crown' : 'star', 14) }) : null, String(e.rank)),
    h('span', { class: 'lb-name' }, e.me ? 'You' : uName(e.name), e.invaded ? h('span', { class: 'lb-sword', title: 'Survived an invader', html: icon('swords', 13) }) : null),
    h('span', { class: 'lb-time ds-num' }, formatTime(msToTicks(e.ms))),
  );

export const renderResult = (d: ResultData, a: ResultActions): { el: HTMLElement; play(): Promise<void> } => {
  const ch = chapter(d.day);
  const s = d.server;
  const role = roleFor(d.day);
  const sombre = d.status === 'rejected';
  const nStars = sombre ? 0 : medalStars(d.medal);

  // ---------------- title card
  const titleCard = h(
    'header',
    { class: 'rs-titlecard' },
    h('p', { class: 'ds-eyebrow rs-kicker' }, `Day ${d.day} · ${sombre ? 'Climb not verified' : d.practice ? 'Practice complete' : 'Chapter complete'}`),
    h('h1', { class: 'rs-title' }, ch.title),
    h('div', { class: 'rs-flare', 'aria-hidden': 'true' }),
  );

  // ---------------- stars + medal
  const starEl = stars(nStars, 40, 'rs-stars');
  const medalTag = sombre ? null : h('span', { class: `rs-medal m-${d.medal}` }, `${MEDAL_LABEL[d.medal]} medal`);
  const ribbon = d.newBest && !sombre ? h('span', { class: 'rs-newbest' }, h('span', { html: icon('sparkle', 14) }), 'New best') : null;

  // ---------------- time
  const timeVal = h('div', { class: 'rc-time-val rs-time ds-num', 'aria-live': 'polite' }, '0:00.00');
  const fallsVal = h('b', null, '0');
  const motesVal = h('b', null, '0');
  const subStats = h(
    'div',
    { class: 'rs-chips' },
    chip([fallsVal, d.falls === 1 ? ' fall' : ' falls'], { icon: 'fall' }),
    chip([motesVal, ' motes'], { icon: 'mote', tone: 'gold' }),
    d.invader ? chip(['Survived ', h('b', null, uName(d.invader))], { icon: 'swords', tone: 'blood', title: `Invaded by ${uName(d.invader)}` }) : null,
  );
  const hero = h(
    'section',
    { class: 'rs-hero', 'aria-label': 'Your climb' },
    h('div', { class: 'rs-stars-row' }, starEl),
    h('div', { class: 'rs-tags' }, medalTag, ribbon),
    h('p', { class: 'rs-time-label ds-eyebrow' }, 'Time'),
    timeVal,
    subStats,
  );

  // ---------------- rank + streak
  const flame = h(
    'div',
    { class: `rs-streak ${d.streak > 0 ? 'lit' : ''}`, 'aria-label': `${d.streak} day streak` },
    h('span', { class: 'rs-flame', html: icon('flame', 30) }),
    h('b', { class: 'ds-num' }, String(d.streak)),
    h('span', null, 'day streak'),
  );
  let rankNum: HTMLElement | null = null;
  let rankBlock: HTMLElement;
  if (d.practice && d.status === 'practice') {
    const p = d.practice;
    rankBlock = h(
      'div',
      { class: 'rs-rank rs-practice' },
      h('span', { class: 'ds-eyebrow' }, d.day === p.today ? 'Practice' : 'Practice · Replay'),
      h('div', { class: 'rs-rank-line' }, h('b', { class: 'rs-pr-best ds-num' }, formatTime(msToTicks(p.bestMs)))),
      h('span', { class: 'rs-pct' }, 'Your best on this chapter'),
      h('p', { class: 'rs-off-sub' }, p.verified ? 'Verified by the server. ' : 'Saved on this device. ', `Only today's chapter (Day ${p.today}) counts for ranks and your streak.`),
    );
  } else if (s) {
    rankNum = h('b', { class: 'rs-rank-num ds-num' }, `#${s.of}`);
    rankBlock = h(
      'div',
      { class: 'rs-rank' },
      h('span', { class: 'ds-eyebrow' }, 'Rank today'),
      h('div', { class: 'rs-rank-line' }, rankNum, h('span', { class: 'rs-of ds-num' }, `of ${s.of}`)),
      h('span', { class: 'rs-pct' }, `Faster than ${Math.round(s.percentile)}%`),
    );
  } else {
    rankBlock = h(
      'div',
      { class: 'rs-rank rs-offline' },
      h('span', { class: 'rs-off-ico', html: icon(sombre ? 'shield' : 'cloud', 26) }),
      h(
        'div',
        null,
        h('p', { class: 'rs-off-title' }, sombre ? 'This climb could not be verified' : 'Saved on this device — will sync'),
        h('p', { class: 'rs-off-sub' }, sombre ? 'Every time on the board is re-checked by the server. Try again to join the ranks.' : 'Your rank appears once you are back online.'),
      ),
    );
  }
  const rankRow = h('div', { class: 'rs-rankrow' }, rankBlock, flame);

  // ---------------- leaderboard snippet
  let board: HTMLElement | null = null;
  if (s) {
    const rows = s.top3.slice(0, 3).map(lbRow);
    const me = s.top3.some((e) => e.me) ? null : s.neighbors.find((e) => e.me);
    const above = s.neighbors.filter((n) => n.ms < s.ms && !n.me).sort((x, y) => y.ms - x.ms)[0];
    const near = me ? [above && above.rank > 3 ? lbRow(above) : null, lbRow(me)] : [];
    let note: HTMLElement | null = null;
    if (s.rank === 1) note = h('p', { class: 'rs-note gold' }, h('span', { html: icon('crown', 15) }), 'Fastest vanara today');
    else if (above) note = h('p', { class: 'rs-note' }, h('b', null, uName(above.name)), ` is ${secs(s.ms - above.ms)} ahead`);
    board = h(
      'div',
      { class: 'rs-board' },
      h('p', { class: 'ds-eyebrow rs-sec' }, "Today's top vanaras"),
      h('ol', { class: 'lb' }, ...rows, near.length ? h('li', { class: 'lb-gap', 'aria-hidden': 'true' }, '···') : null, ...near),
      note,
    );
  }

  // ---------------- Jai meter
  const jaiBar = progress(Math.min(d.jaiBefore, d.jaiAfter) / 100, { label: 'Community Jai meter' });
  const pctEl = h('b', { class: 'ds-num' }, `${Math.round(Math.min(d.jaiBefore, d.jaiAfter))}%`);
  const jaiTarget = h('span', { class: 'rs-jai-ico', html: icon('sparkle', 18) });
  const jai = h(
    'div',
    { class: 'rs-jai rc-jai', role: 'group', 'aria-label': `Community Jai meter ${Math.round(d.jaiAfter)} percent` },
    h('div', { class: 'rs-jai-top' }, jaiTarget, h('span', null, h('b', { class: 'ds-num' }, d.players.toLocaleString('en-US')), ' vanaras today'), h('span', { class: 'rs-jai-pct' }, 'Jai ', pctEl)),
    jaiBar.el,
  );

  // ---------------- where the army fell
  const mapBox = h('div', { class: 'fallmap-box' });
  const drawMap = (f: FallsResponse | null) => {
    const r = mapBox.getBoundingClientRect();
    const w = Math.max(56, Math.round(r.width || 86));
    const hh = Math.max(110, Math.round(r.height || 170));
    mapBox.innerHTML = fallMapSvg(d.level, w, hh, f?.buckets ?? [], f?.bucket ?? 2, d.fallYs);
  };
  const fallFig = h(
    'figure',
    { class: 'rc-fallmap rs-fallmap' },
    mapBox,
    h('figcaption', null, 'Where the army fell', h('span', { class: 'fm-legend' }, h('i', { class: 'dot red' }), 'all ', h('i', { class: 'dot gold' }), 'you')),
  );

  const blessing = d.blessing ? h('div', { class: 'rs-blessing' }, h('span', { html: icon('sparkle', 16) }), d.blessing) : null;

  const army = panel(
    { variant: ['glass', 'ornate'], class: 'rs-panel', 'aria-label': "Today's vanaras" },
    rankRow,
    blessing,
    h('div', { class: 'rs-split' }, h('div', { class: 'rs-split-main' }, board, d.practice ? null : jai), fallFig),
  );

  // ---------------- actions
  const shareBtn = button('Share to comments', (_e, b) => a.onShare(b), { kind: 'primary', size: 'lg', icon: 'share', block: true, sheen: !sombre, cls: 'rc-share' });
  const retry = button('Try again', () => a.onReplay(), { kind: 'secondary', icon: 'retry', cls: 'rs-retry', aria: 'Try this chapter again' });
  const next = a.onNext ? button('Next chapter', () => a.onNext?.(), { kind: 'secondary', icon: 'next', cls: 'rs-next' }) : button('Chapters', () => a.onChoose(), { kind: 'secondary', icon: 'map' });
  const links = h(
    'nav',
    { class: 'rs-links rc-links', 'aria-label': 'More' },
    button('Chapters', () => a.onChoose(), { kind: 'ghost', size: 'sm', icon: 'map', aria: 'Choose a chapter' }),
    d.practice ? null : button("Today's best", () => a.onWatchBest(), { kind: 'ghost', size: 'sm', icon: 'eye', aria: "Watch today's best climb" }),
    d.practice ? null : button(`Become ${role.name}`, () => a.onEnemy(), { kind: 'ghost', size: 'sm', icon: 'swords' }),
    button('Trials', () => a.onTrials(), { kind: 'ghost', size: 'sm', icon: 'swords', aria: 'Trials of Lanka' }),
    d.isSubscribed ? null : button(`Join r/${d.subredditName}`, (_e, b) => a.onJoin(b), { kind: 'ghost', size: 'sm', icon: 'join', cls: 'rc-join' }),
  );
  const forgeCta = button(h('span', null, 'Think you can build harder? ', h('b', null, 'Forge a Trial')), () => a.onForge(), {
    kind: 'ghost',
    size: 'sm',
    icon: 'bolt',
    cls: 'rc-forge-cta',
    aria: 'Think you can build harder? Forge a Trial',
  });
  const actions = h('div', { class: 'rs-actions' }, sombre || d.practice ? null : shareBtn, h('div', { class: 'rs-pair' }, retry, next), links, forgeCta);

  const content = h('div', { class: 'rs-content' }, titleCard, hero, army, actions);
  const el = h(
    'section',
    { class: `screen result rs ${sombre ? 'is-sombre' : `is-victory medal-${d.medal}`}`, 'aria-label': 'Result' },
    keyArt(sombre ? 'vigil' : 'leap', { embers: sombre ? 0 : 18, cls: 'rs-art' }),
    h('div', { class: 'rs-glow', 'aria-hidden': 'true' }),
    content,
  );

  const play = async () => {
    drawMap(null);
    void a.loadFalls().then((f) => drawMap(f));
    const fast = isReduced() || el.classList.contains('instant');
    const wait = (ms: number) => sleep(fast ? 0 : ms);
    el.classList.add('in');
    await wait(120);
    titleCard.classList.add('in');
    if (!fast) sfx.play(sombre ? 'sealDull' : 'shrine');
    await wait(420);
    hero.classList.add('in');
    // stars stamp in one at a time
    const starEls = Array.from(starEl.querySelectorAll('.ds-star'));
    for (let i = 0; i < starEls.length; i++) {
      await wait(i ? 200 : 120);
      starEls[i]?.classList.add('stamp');
      if (i < nStars && !fast) {
        sfx.play(i === 2 ? 'medal' : 'land');
        haptic(i === 2 ? 'medium' : 'light');
      }
    }
    await wait(80);
    const t = countUp(timeVal, d.ticks, (n) => formatTime(Math.round(n)), 1000);
    void countUp(fallsVal, d.falls, (n) => String(Math.round(n)), 700);
    void countUp(motesVal, d.motes, (n) => String(Math.round(n)), 800);
    await t;
    timeVal.classList.add('done');
    if (!sombre && (d.medal === 'gold' || d.newBest)) {
      const r = timeVal.getBoundingClientRect();
      petalBurst(r.left + r.width / 2, r.top + r.height / 2, d.medal === 'gold' && d.newBest ? 60 : 40);
      sfx.play('finish');
      haptic('success');
    }
    army.classList.add('in');
    actions.classList.add('in');
    await wait(260);
    flame.classList.add('pop');
    if (s && rankNum) {
      const rn = rankNum;
      void countUp(rn, s.rank, (n) => `#${Math.round(n)}`, 900, Math.max(s.rank, s.of));
    }
    if (d.jaiAdded > 0) {
      void flyText(`+${d.jaiAdded} Jai`, timeVal, jaiTarget);
      await wait(700);
      sfx.play('mote');
    }
    jaiBar.set(d.jaiAfter / 100);
    void countUp(pctEl, d.jaiAfter, (n) => `${Math.round(n)}%`, 800, Math.min(d.jaiBefore, d.jaiAfter));
  };

  return { el, play };
};
