// TRIALS OF LANKA screens: the hub (Hot / New / Top / Undefeated / From the people
// you beat), a Trial's card, its result card, My Trials, and the "Defend!" banner.
// The Forge editor itself is lazy-loaded from ui/forge.ts.
import type { DefendAlert, FallsResponse, ForgerProfile, LbEntry, MyTrial, TrialCard, TrialInfo, TrialSubmitOk, TrialTab } from '../../shared/api';
import { formatTime } from '../../shared/sim/engine';
import { THEME_NAMES, FORGER_TIERS, type PieceKind } from '../../shared/trial';
import type { Level, Theme } from '../../shared/types';
import { backSvg, lotusCrest, mandala, swordsSvg } from './art';
import { h, sleep, uName } from './dom';
import { fallMapSvg } from './fallmap';
import { countUp, isReduced, petalBurst } from './fx';
import { btn } from './kit';
import { sfx } from './sound';
import './trials.css';

const msToTicks = (ms: number) => Math.round((ms * 60) / 1000);
export const fmtMs = (ms: number | null | undefined) => (ms === null || ms === undefined ? '—' : formatTime(msToTicks(ms)));
const secs = (ms: number) => `${(Math.abs(ms) / 1000).toFixed(1)} s`;

/** Prasad: a boondi laddoo, Hanuman's favourite offering. */
export const laddooSvg = (size = 20) => `<svg viewBox='0 0 24 24' width='${size}' height='${size}' aria-hidden='true' class='laddoo'>
  <circle cx='12' cy='13' r='9' fill='#F29A1E' stroke='#2B1A12' stroke-width='1.6'/>
  <g fill='#FFD27A'><circle cx='8.5' cy='10' r='1.3'/><circle cx='13' cy='8.6' r='1.2'/><circle cx='15.8' cy='12.4' r='1.3'/><circle cx='10.6' cy='14' r='1.2'/><circle cx='14' cy='16.6' r='1.2'/><circle cx='8' cy='16' r='1'/></g>
  <path d='M6 5.5Q12 2.5 18 5.5' fill='none' stroke='#3E7D3A' stroke-width='1.8' stroke-linecap='round'/>
</svg>`;

const THEME_SWATCH: Record<Theme, [string, string]> = {
  sky: ['#F7C873', '#6FA8DC'],
  storm: ['#4A5578', '#1C2340'],
  wind: ['#B9D8E8', '#5B86A8'],
  forest: ['#6FA35A', '#244A2A'],
  rock: ['#B58E68', '#5A3E2A'],
  shore: ['#F2D29B', '#3A8DA8'],
  ocean: ['#3FA0C8', '#123A6B'],
  lanka: ['#F2B33D', '#7A1F12'],
  himalaya: ['#E8F0FA', '#5D7FA8'],
};
export const themeSwatch = (t: Theme) => `background: linear-gradient(160deg, ${THEME_SWATCH[t][0]}, ${THEME_SWATCH[t][1]})`;

export const prasadPill = (prasad: number, rank: string) =>
  h('div', { class: 'tr-prasad', title: 'Prasad and forger rank' }, h('span', { html: laddooSvg(20) }), h('b', null, String(prasad)), ' Prasad · ', h('span', { class: 'tr-rank' }, rank));

const badges = (c: TrialCard) =>
  h(
    'span',
    { class: 'tr-badges' },
    c.featured ? h('span', { class: 'tr-badge feat' }, '★ Featured') : null,
    c.undefeated ? h('span', { class: 'tr-badge undef' }, 'Undefeated') : null,
  );

const statLine = (c: TrialCard) =>
  h('span', { class: 'tr-stats' }, `⚔ ${c.attempts} ${c.attempts === 1 ? 'try' : 'tries'} · ✓ ${c.clears} ${c.clears === 1 ? 'clear' : 'clears'} · best ${fmtMs(c.bestMs)}`);

export const trialRow = (c: TrialCard, onOpen: (c: TrialCard) => void, extra?: Node | null) => {
  const row = h(
    'button',
    { type: 'button', class: 'tr-row', 'aria-label': `${c.title} by ${uName(c.creator)}` },
    h('span', { class: 'tr-swatch', style: themeSwatch(c.theme), 'aria-hidden': 'true' }, h('span', { html: swordsSvg(18) })),
    h('span', { class: 'tr-row-text' }, h('b', { class: 'tr-row-title' }, c.title), h('span', { class: 'tr-row-by' }, `by ${uName(c.creator)}`, badges(c)), statLine(c), extra ?? null),
    h('span', { class: 'tr-chev', 'aria-hidden': 'true' }, '›'),
  );
  row.addEventListener('click', () => {
    sfx.play('tap');
    onOpen(c);
  });
  return row;
};

// ================================================================ hub

export type HubOpts = {
  prasad: number;
  rank: string;
  loggedIn: boolean;
  tab: TrialTab;
  load(tab: TrialTab): Promise<TrialCard[] | null>;
  onOpen(c: TrialCard): void;
  onForge(): void;
  onMine(): void;
  onBack(): void;
};

const TABS: [TrialTab, string, string][] = [
  ['hot', 'Hot', 'Hot Trials'],
  ['new', 'New', 'Newest Trials'],
  ['top', 'Top', 'Most played Trials'],
  ['undefeated', 'Undefeated', 'Trials nobody has cleared'],
  ['rivals', 'Rivals', 'From the people you beat'],
];

export const renderHub = (o: HubOpts): { el: HTMLElement; defendSlot: HTMLElement } => {
  let tab = o.tab;
  const list = h('div', { class: 'tr-list', role: 'tabpanel', 'aria-live': 'polite' });
  const tabBtns = TABS.map(([t, label, aria]) => {
    const b = h('button', { type: 'button', role: 'tab', class: `tr-tab ${t === tab ? 'on' : ''}`, 'aria-selected': t === tab ? 'true' : 'false', 'aria-label': aria, 'data-tab': t }, label);
    b.addEventListener('click', () => {
      if (t === tab) return;
      sfx.play('tap');
      tab = t;
      for (const x of tabBtns) {
        x.classList.toggle('on', x.dataset.tab === t);
        x.setAttribute('aria-selected', x.dataset.tab === t ? 'true' : 'false');
      }
      void fill();
    });
    return b;
  });
  const blurb = h('p', { class: 'tr-tab-blurb' });
  const fill = async () => {
    const want = tab;
    blurb.textContent = TABS.find((x) => x[0] === want)?.[2] ?? '';
    list.replaceChildren(h('p', { class: 'tr-wait' }, 'Gathering the Trials…'));
    const cards = await o.load(want);
    if (want !== tab) return;
    if (cards === null) {
      list.replaceChildren(h('p', { class: 'tr-empty' }, 'The Trials need a connection.'));
      return;
    }
    if (cards.length === 0) {
      list.replaceChildren(
        h('p', { class: 'tr-empty' }, want === 'rivals' ? 'Clear someone’s Trial and their other Trials appear here.' : want === 'undefeated' ? 'Every Trial has fallen. Forge a harder one!' : 'No Trials yet. Be the first to forge one!'),
      );
      return;
    }
    list.replaceChildren(...cards.map((c) => trialRow(c, o.onOpen)));
  };
  const defendSlot = h('div', { class: 'tr-defend-slot' });
  const el = h(
    'section',
    { class: 'screen trials', 'aria-label': 'Trials of Lanka' },
    btn('', () => o.onBack(), { kind: 'icon', icon: backSvg(), cls: 'tr-back', aria: 'Back' }),
    h(
      'div',
      { class: 'tr-card framed indigo' },
      h('div', { class: 'crest', html: lotusCrest(96) }),
      h('p', { class: 'tr-kicker' }, 'Forged by the vanara army'),
      h('h2', { class: 'tr-title' }, 'Trials of Lanka'),
      h('div', { class: 'tr-prof-row' }, prasadPill(o.prasad, o.rank), o.loggedIn ? btn('My Trials', () => o.onMine(), { kind: 'link', cls: 'tr-mine' }) : null),
      defendSlot,
      btn(h('span', { class: 'btn-label' }, '⚒ Forge a Trial'), () => o.onForge(), { kind: 'primary', size: 'lg', cls: 'tr-forge' }),
      h('div', { class: 'tr-tabs', role: 'tablist' }, ...tabBtns),
      blurb,
      list,
    ),
  );
  void fill();
  return { el, defendSlot };
};

// ================================================================ one Trial (its post's card)

export type TrialCardOpts = {
  trial: TrialInfo;
  playable: boolean;
  onPlay(): void;
  onHub(): void;
  onForge(): void;
  onBack(): void;
};

const lbRows = (top: LbEntry[]) =>
  top.length
    ? h(
        'ol',
        { class: 'lb tr-lb' },
        ...top.map((e, i) =>
          h(
            'li',
            { class: `lb-row ${e.me ? 'me' : ''}` },
            h('span', { class: 'lb-medal' }, ['👑', '🥈', '🥉'][i] ?? `#${e.rank}`),
            h('span', { class: 'lb-name' }, e.me ? 'You' : uName(e.name), e.invaded ? h('span', { class: 'lb-sword', title: 'Cleared while defended' }, ' ⚔') : null),
            h('span', { class: 'lb-time' }, fmtMs(e.ms)),
          ),
        ),
      )
    : h('p', { class: 'tr-none' }, 'No vanara has conquered it yet.');

const stat = (label: string, value: string, cls = '') => h('div', { class: `tr-stat ${cls}` }, h('b', null, value), h('span', null, label));

export const renderTrialCard = (o: TrialCardOpts): HTMLElement => {
  const t = o.trial;
  const mine = t.mine;
  const body = h(
    'div',
    { class: 'tr-card framed indigo tr-one' },
    h('div', { class: 'crest', html: lotusCrest(96) }),
    h('div', { class: 'tr-hero', style: themeSwatch(t.theme) }, h('div', { class: 'tr-hero-mandala', html: mandala(200) }), h('div', { class: 'tr-hero-ico', html: swordsSvg(54) })),
    t.undefeated ? h('div', { class: 'tr-ribbon' }, 'UNDEFEATED') : null,
    h('p', { class: 'tr-kicker' }, `⚔ Trial of Lanka · ${THEME_NAMES[t.theme]}`),
    h('h2', { class: 'tr-title tr-title-one' }, t.title),
    h('p', { class: 'tr-by' }, 'forged by ', h('b', null, uName(t.creator))),
    t.taunt ? h('p', { class: 'tr-taunt' }, `“${t.taunt}”`) : null,
    h(
      'div',
      { class: 'tr-statgrid' },
      stat('tries', String(t.attempts)),
      stat('clears', String(t.clears)),
      stat('best', fmtMs(t.bestMs)),
      stat("forger's mark", fmtMs(t.forgerMs), 'mark'),
    ),
    t.removed ? h('p', { class: 'tr-removed' }, 'This Trial was removed by the moderators.') : null,
    t.isCreator ? h('p', { class: 'tr-own' }, 'Your Trial. Your plays never count: watch for challengers and defend it!') : null,
    mine ? h('p', { class: 'tr-mine-line' }, `Your best ${fmtMs(mine.ms)} · #${mine.rank} of ${mine.of}${mine.beatMark ? " · beat the Forger's mark ✦" : ''}`) : null,
    o.playable && !t.removed
      ? btn(h('span', { class: 'leap-label' }, mine ? 'PLAY AGAIN' : 'PLAY'), () => o.onPlay(), { kind: 'primary', size: 'xl', cls: 'leap-btn tr-play', aria: `Play the Trial ${t.title}` })
      : null,
    h('div', { class: 'rc-sec-title tr-sec' }, 'Conquerors'),
    lbRows(t.top),
    h('div', { class: 'tr-links' }, btn('All Trials', () => o.onHub(), { kind: 'link' }), btn('⚒ Forge your own', () => o.onForge(), { kind: 'link' })),
  );
  return h('section', { class: 'screen trials', 'aria-label': `Trial: ${t.title}` }, btn('', () => o.onBack(), { kind: 'icon', icon: backSvg(), cls: 'tr-back', aria: 'Back' }), body);
};

// ================================================================ result

export type TrialResultData = {
  trial: TrialInfo;
  level: Level;
  ticks: number;
  falls: number;
  motes: number;
  fallYs: number[];
  server: TrialSubmitOk | null;
  status: 'ok' | 'offline' | 'rejected';
  defender: string | null;
};

export type TrialResultActions = {
  loadFalls(): Promise<FallsResponse | null>;
  onRetry(): void;
  onHub(): void;
  onForge(): void;
};

export const renderTrialResult = (d: TrialResultData, a: TrialResultActions): { el: HTMLElement; play(): Promise<void> } => {
  const s = d.server;
  const t = d.trial;
  const ms = s?.ms ?? Math.round((d.ticks * 1000) / 60);
  const timeVal = h('div', { class: 'rc-time-val' }, '0:00.00');
  const beat = s ? s.beatMark : ms < t.forgerMs;
  const markLine = s?.isCreator
    ? h('p', { class: 'tr-markline' }, 'Your own run: the Forger’s mark stays ', h('b', null, fmtMs(t.forgerMs)))
    : beat
      ? h('p', { class: 'tr-markline win' }, '✦ You beat the Forger’s mark (', h('b', null, fmtMs(t.forgerMs)), ') by ', secs(t.forgerMs - ms), '!')
      : ms === t.forgerMs
        ? h('p', { class: 'tr-markline' }, 'You matched the Forger’s mark ', h('b', null, fmtMs(t.forgerMs)), '. Beat it by a hair?')
        : h('p', { class: 'tr-markline' }, 'Beat the Forger’s mark? ', h('b', null, fmtMs(t.forgerMs)), ` · ${secs(ms - t.forgerMs)} to go`);
  const prasadEl = h('b', null, '+0');
  const earned =
    s && s.prasad > 0
      ? h('div', { class: 'tr-earned' }, h('span', { html: laddooSvg(26) }), prasadEl, ' Prasad', h('span', { class: 'tr-earned-total' }, ` · ${s.prasadTotal} total`))
      : null;
  const honours = h(
    'div',
    { class: 'tr-honours' },
    s?.conqueror ? h('span', { class: 'tr-badge conq' }, '👑 First to conquer this Trial!') : null,
    s && s.firstClear && !s.conqueror ? h('span', { class: 'tr-badge' }, 'First clear') : null,
    s?.newBest && !s.firstClear ? h('span', { class: 'tr-badge' }, 'New best') : null,
    d.defender ? h('span', { class: 'tr-badge def', html: `${swordsSvg(14)} Survived the forger ${uName(d.defender)}` }) : null,
  );
  let rankBox: HTMLElement;
  if (s && s.rank !== null) {
    rankBox = h(
      'div',
      { class: 'rc-rankcol' },
      h('div', { class: 'rc-rank' }, h('b', { class: 'rk-num' }, `#${s.rank}`), h('span', { class: 'rk-of' }, `of ${s.of} on this Trial`)),
      h('div', { class: 'rc-pct' }, h('span', { class: 'pct-bar' }, h('span', { class: 'pct-fill', style: `width:${Math.round(s.percentile)}%` })), `faster than ${Math.round(s.percentile)}%`),
      h('div', { class: 'rc-sec-title' }, 'Conquerors'),
      lbRows(s.top3),
    );
  } else {
    rankBox = h(
      'div',
      { class: 'rc-rankcol rc-offline' },
      h('p', { class: 'rc-offline-title' }, s?.isCreator ? 'Forger’s practice run' : d.status === 'rejected' ? 'This run could not be verified' : 'Could not reach the server'),
      h('p', { class: 'rc-offline-sub' }, s?.isCreator ? 'Your own runs never rank or earn. Challengers do!' : 'Every Trial time is re-checked by the server. Try again!'),
    );
  }
  const mapBox = h('div', { class: 'fallmap-box' });
  const drawMap = (f: FallsResponse | null) => {
    const r = mapBox.getBoundingClientRect();
    mapBox.innerHTML = fallMapSvg(d.level, Math.max(56, Math.round(r.width || 86)), Math.max(110, Math.round(r.height || 190)), f?.buckets ?? [], f?.bucket ?? 2, d.fallYs);
  };
  const card = h(
    'article',
    { class: 'rc tr-rc paper framed' },
    h(
      'header',
      { class: 'tr-rc-head', style: themeSwatch(t.theme) },
      h('div', { class: 'tr-rc-k' }, '⚔ Trial cleared'),
      h('h2', { class: 'tr-rc-title' }, t.title),
      h('div', { class: 'tr-rc-by' }, `forged by ${uName(t.creator)}`),
    ),
    h(
      'div',
      { class: 'rc-col rc-a' },
      h('div', { class: 'tr-rc-time' }, timeVal, h('div', { class: 'rc-sub' }, h('span', { class: 'chip chip-falls' }, h('b', null, String(d.falls)), d.falls === 1 ? ' fall' : ' falls'), h('span', { class: 'chip chip-motes' }, h('b', null, String(d.motes)), ' motes'))),
      markLine,
      earned,
      honours,
    ),
    h(
      'div',
      { class: 'rc-col rc-b' },
      h('section', { class: 'rc-army' }, rankBox, h('figure', { class: 'rc-fallmap' }, mapBox, h('figcaption', null, 'Where challengers fell'))),
      h(
        'div',
        { class: 'rc-actions two' },
        btn('↻ Retry', () => a.onRetry(), { kind: 'primary', cls: 'rc-share' }),
        btn('Trials', () => a.onHub(), { kind: 'paper' }),
      ),
      h('nav', { class: 'rc-links' }, btn('⚒ Think you can build harder? Forge a Trial', () => a.onForge(), { kind: 'link', cls: 'tr-forge-cta' })),
    ),
  );
  const el = h('section', { class: 'screen result', 'aria-label': 'Trial result' }, h('div', { class: 'rc-glow', 'aria-hidden': 'true' }), card);
  const play = async () => {
    drawMap(null);
    void a.loadFalls().then((f) => drawMap(f));
    card.classList.add('in');
    await sleep(isReduced() ? 0 : 260);
    await countUp(timeVal, d.ticks, (n) => formatTime(Math.round(n)), 900);
    timeVal.classList.add('done');
    if (s && s.prasad > 0) {
      sfx.play('mote');
      void countUp(prasadEl, s.prasad, (n) => `+${Math.round(n)}`, 700);
    }
    if (beat || s?.conqueror) {
      const r = timeVal.getBoundingClientRect();
      petalBurst(r.left + r.width / 2, r.top + r.height / 2, 48);
      sfx.play('finish');
    }
  };
  return { el, play };
};

// ================================================================ My Trials

export type MyTrialsOpts = {
  profile: ForgerProfile;
  trials: MyTrial[];
  onOpen(c: TrialCard): void;
  onForge(): void;
  onHub(): void;
  onBack(): void;
};

const KIND_NAMES: Partial<Record<PieceKind, string>> = { ice: 'ice ledges', thorn: 'thorns', rakshasa: 'rakshasas', fire: 'fire', boss: 'a champion', bird: 'storm crows' };

export const renderMyTrials = (o: MyTrialsOpts): { el: HTMLElement; defendSlot: HTMLElement } => {
  const p = o.profile;
  const next = FORGER_TIERS.find((t) => t.name === p.nextTier);
  const cur = FORGER_TIERS.find((t) => t.name === p.tier) ?? FORGER_TIERS[0]!;
  const pct = next ? Math.max(0, Math.min(100, Math.round(((p.prasad - cur.min) / Math.max(1, next.min - cur.min)) * 100))) : 100;
  const unlocks = next ? next.kinds.filter((k) => !cur.kinds.includes(k)).map((k) => KIND_NAMES[k] ?? k) : [];
  const totalEarned = o.trials.reduce((a, t) => a + t.earned, 0);
  const defendSlot = h('div', { class: 'tr-defend-slot' });
  const rows = o.trials.length
    ? o.trials.map((t) =>
        trialRow(
          t,
          o.onOpen,
          h(
            'span',
            { class: 'tr-earn-line' },
            h('span', { html: laddooSvg(15) }),
            h('b', null, `+${t.earned}`),
            ` earned · ${t.todayAttempts} today`,
            t.removed ? h('span', { class: 'tr-badge removed' }, 'Removed') : null,
          ),
        ),
      )
    : [h('p', { class: 'tr-empty' }, 'You have not forged a Trial yet. Build one, clear it, and challenge the subreddit!')];
  const el = h(
    'section',
    { class: 'screen trials', 'aria-label': 'My Trials' },
    btn('', () => o.onBack(), { kind: 'icon', icon: backSvg(), cls: 'tr-back', aria: 'Back' }),
    h(
      'div',
      { class: 'tr-card framed indigo' },
      h('div', { class: 'crest', html: lotusCrest(96) }),
      h('p', { class: 'tr-kicker' }, 'Your forge'),
      h('h2', { class: 'tr-title' }, 'My Trials'),
      h(
        'div',
        { class: 'tr-profile' },
        h('div', { class: 'tr-prof-big' }, h('span', { html: laddooSvg(34) }), h('b', null, String(p.prasad)), h('span', null, 'Prasad')),
        h(
          'div',
          { class: 'tr-prof-rank' },
          h('span', { class: 'tr-rank-name' }, `Forger rank: ${p.tier}`),
          h('span', { class: 'pct-bar tr-rank-bar' }, h('span', { class: 'pct-fill', style: `width:${pct}%` })),
          h(
            'span',
            { class: 'tr-rank-next' },
            next ? `${next.min - p.prasad} to ${next.name}: ${next.maxPieces} pieces, ${next.maxFoes} foes${unlocks.length ? `, ${unlocks.join(', ')}` : ''}` : 'Highest rank: every piece unlocked',
          ),
        ),
      ),
      h('p', { class: 'tr-sum' }, `${o.trials.length} ${o.trials.length === 1 ? 'Trial' : 'Trials'} · `, h('b', null, `+${totalEarned}`), ' Prasad earned from challengers · ', `${p.publishedToday}/${p.publishLimit} published today`),
      defendSlot,
      h('div', { class: 'tr-list' }, ...rows),
      h('div', { class: 'tr-links' }, btn('⚒ Forge a Trial', () => o.onForge(), { kind: 'primary', size: 'sm' }), btn('All Trials', () => o.onHub(), { kind: 'link' })),
    ),
  );
  return { el, defendSlot };
};

// ================================================================ "Defend!" banner

export const renderDefend = (alert: DefendAlert, onDefend: () => void, onDismiss: () => void): HTMLElement => {
  const el = h(
    'div',
    { class: 'tr-defend', role: 'alert' },
    h('span', { class: 'tr-defend-bolt', 'aria-hidden': 'true' }, '⚡'),
    h('span', { class: 'tr-defend-text' }, h('b', null, uName(alert.challenger)), ' is attempting your Trial ', h('i', null, `“${alert.title}”`), ': Defend!'),
    btn('Defend', () => onDefend(), { kind: 'gold', size: 'sm', cls: 'tr-defend-go', aria: `Defend your Trial against ${uName(alert.challenger)}` }),
    btn('×', () => onDismiss(), { kind: 'link', cls: 'tr-defend-x', aria: 'Dismiss' }),
  );
  return el;
};
