// Inline feed card (spec §8.1). Must stay tiny: no Phaser, no panels — only
// @devvit/web/client and shared/story. The key art is a small webp served
// from public/ (an asset, not part of the bundle).
import { requestExpandedMode } from '@devvit/web/client';
import type { InitResponse, TodayStats, TrialCard } from '../shared/api';
import { chapter, dayFor, DEFAULT_SEASON_START, SEASON_DAYS, unlockDate } from '../shared/story';

const $ = (id: string) => document.getElementById(id);
const root = $('sp');

let day = dayFor(Date.now(), DEFAULT_SEASON_START);
let seasonStart = DEFAULT_SEASON_START;

const setText = (id: string, text: string) => {
  const e = $(id);
  if (e) e.textContent = text;
};

const fmtDate = (d: number, start: string) => {
  try {
    return new Date(unlockDate(d, start)).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
  } catch {
    return '';
  }
};

const fmtTime = (ms: number) => {
  const cs = Math.max(0, Math.round(ms / 10));
  const m = Math.floor(cs / 6000);
  const s = Math.floor((cs % 6000) / 100);
  return `${m}:${String(s).padStart(2, '0')}.${String(cs % 100).padStart(2, '0')}`;
};

const fmtNum = (v: number) => (v >= 10000 ? `${(v / 1000).toFixed(v >= 100000 ? 0 : 1)}k` : v.toLocaleString('en-US'));

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

const showChapter = (d: number) => {
  day = Math.max(1, Math.min(SEASON_DAYS, d));
  const ch = chapter(day);
  const date = fmtDate(day, seasonStart);
  setText('sp-day', `Day ${day} of ${SEASON_DAYS}${date ? ` · ${date}` : ''}`);
  setText('sp-kicker', `Chapter ${day} · Act ${ROMAN[ch.act] ?? ch.act}`);
  setText('sp-chapter', ch.title);
  setText('sp-teaser', ch.teaser);
  const leap = $('sp-leap');
  if (leap) leap.setAttribute('aria-label', `Play Day ${day}: ${ch.title}`);
};

const showStats = (s: TodayStats) => {
  const pct = Math.max(0, Math.min(100, Math.round(s.jaiPct)));
  setText('sp-livenow', fmtNum(Math.max(0, s.liveNow)));
  setText('sp-players', fmtNum(Math.max(0, s.players)));
  setText('sp-pct', `${pct}%`);
  const m = $('sp-meter');
  if (m) m.style.width = `${Math.max(3, pct)}%`;
  root?.classList.toggle('jai-full', pct >= 100);
};

const fallbackStats = () => {
  root?.classList.add('is-offline');
  const live = $('sp-live');
  if (live) {
    live.textContent = 'The vanara army gathers';
    live.hidden = false;
  }
};

let trialId: string | null = null;

const chipEl = (cls: string, ...parts: (string | Node)[]) => {
  const c = document.createElement('span');
  c.className = `ds-chip ${cls}`;
  c.append(...parts);
  return c;
};
const bold = (t: string) => {
  const b = document.createElement('b');
  b.textContent = t;
  return b;
};

/** A player-forged Trial post: title, forger, tries / clears / best, PLAY. */
const showTrial = (t: TrialCard) => {
  trialId = t.id;
  root?.classList.add('sp-trial');
  setText('sp-day', 'Trials of Lanka');
  setText('sp-kicker', `Forged by u/${t.creator}`);
  setText('sp-chapter', t.title);
  setText('sp-teaser', t.taunt ? `“${t.taunt}”` : "A climb forged by one of the vanara army. Beat the Forger's mark!");
  const st = $('sp-stats');
  if (st) {
    st.replaceChildren(
      chipEl('', bold(fmtNum(t.attempts)), t.attempts === 1 ? ' attempt' : ' attempts'),
      chipEl('', bold(fmtNum(t.clears)), t.clears === 1 ? ' clear' : ' clears'),
      chipEl('ds-chip--gold', bold(t.bestMs === null ? '—' : fmtTime(t.bestMs)), ' best'),
    );
  }
  const jai = document.querySelector('.sp-jai');
  if (jai instanceof HTMLElement) jai.hidden = true;
  const live = $('sp-live');
  if (live) {
    live.textContent = t.undefeated ? 'Undefeated' : `Forger's mark ${fmtTime(t.forgerMs)}`;
    live.classList.toggle('sp-undef', t.undefeated);
    live.hidden = false;
  }
  const leap = $('sp-leap');
  if (leap) leap.setAttribute('aria-label', `Play the Trial ${t.title}`);
  const done = $('sp-done');
  const actions = $('sp-actions');
  if (done) done.hidden = true;
  if (actions) actions.hidden = false;
};

const apply = (init: InitResponse) => {
  if (init.postTrial) return showTrial(init.postTrial);
  seasonStart = init.seasonStart || DEFAULT_SEASON_START;
  showChapter(init.postDay || init.todayDay || day);
  showStats(init.postDay && init.postDay !== init.todayDay ? init.postStats : init.today);
  if (init.streak > 0) {
    setText('sp-streak', String(init.streak));
    const c = $('sp-streak-chip');
    if (c) c.hidden = false;
  }
  const live = $('sp-live');
  const climber = init.openClimbs.find((c) => c.name && c.name !== init.user.name);
  if (live) {
    if (climber) {
      live.textContent = `u/${climber.name} is climbing now`;
      live.hidden = false;
    } else if (init.postDay < init.todayDay) {
      live.textContent = `Today is Day ${init.todayDay}`;
      live.hidden = false;
    }
  }
  if (init.climbed) {
    setText('sp-done-line', `Cleared · ${fmtTime(init.climbed.ms)} · Rank #${init.climbed.rank}`);
    const done = $('sp-done');
    const actions = $('sp-actions');
    if (done) done.hidden = false;
    if (actions) actions.hidden = true;
  }
};

const load = async () => {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 4000);
  try {
    const res = await fetch('/api/init', { signal: ctrl.signal, headers: { accept: 'application/json' } });
    if (!res.ok) throw new Error(String(res.status));
    const json = (await res.json()) as InitResponse;
    if (!json || json.ok !== true) throw new Error('bad init');
    apply(json);
  } catch {
    fallbackStats();
  } finally {
    clearTimeout(t);
    root?.classList.remove('is-loading');
  }
};

/** Tell the expanded game what the player tapped (read once, valid 60 s). */
const leaveIntent = (mode: 'play' | 'map') => {
  try {
    localStorage.setItem('hl:intent', JSON.stringify(trialId ? { mode: 'trial', trial: trialId, at: Date.now() } : { mode, at: Date.now() }));
  } catch {
    /* storage blocked: the game falls back to its start screen */
  }
};

const openGame = (e: MouseEvent, mode: 'play' | 'map') => {
  leaveIntent(mode);
  try {
    if (typeof navigator.vibrate === 'function') navigator.vibrate(10);
  } catch {
    /* no haptics in this frame */
  }
  try {
    requestExpandedMode(e, 'game');
    return;
  } catch {
    /* outside Reddit: fall through to a plain link */
  }
  const a = document.createElement('a');
  a.href = 'game.html';
  a.click();
};

$('sp-leap')?.addEventListener('click', (e) => openGame(e, 'play'));
$('sp-replay')?.addEventListener('click', (e) => openGame(e, 'play'));
$('sp-map')?.addEventListener('click', (e) => openGame(e, 'map'));

// key art fades in once decoded (no blank flash: the graded sky shows first)
const img = $('sp-img');
const art = $('sp-art');
if (img instanceof HTMLImageElement && art) {
  const on = () => art.classList.add('is-loaded');
  if (img.complete && img.naturalWidth) on();
  else img.addEventListener('load', on, { once: true });
}
// drifting embers
const embers = $('sp-embers');
if (embers && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  let seed = 11;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 12; i++) {
    const e = document.createElement('i');
    e.style.cssText = `left:${Math.round(rnd() * 100)}%;--d:${(7 + rnd() * 7).toFixed(1)}s;--delay:${(-rnd() * 10).toFixed(1)}s;--dx:${Math.round((rnd() - 0.3) * 90)}px;--s:${(0.5 + rnd()).toFixed(2)}`;
    embers.append(e);
  }
}

showChapter(day);
void load();
