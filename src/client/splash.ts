// Inline feed card (spec §8.1). Must stay tiny: no Phaser, no panels —
// only @devvit/web/client, shared/story and the light splash painting.
import { requestExpandedMode } from '@devvit/web/client';
import type { InitResponse, TodayStats, TrialCard } from '../shared/api';
import { chapter, dayFor, DEFAULT_SEASON_START, SEASON_DAYS, unlockDate } from '../shared/story';
import { paintSplash } from './ui/story/splash-art';

const $ = (id: string) => document.getElementById(id);
const root = $('sp');
const artEl = $('sp-art');

let day = dayFor(Date.now(), DEFAULT_SEASON_START);
let seasonStart = DEFAULT_SEASON_START;

const isWide = () => window.innerWidth >= 560 && window.innerWidth / Math.max(1, window.innerHeight) > 1.05;

const paint = () => {
  if (!artEl) return;
  const w = artEl.clientWidth || window.innerWidth;
  const h = artEl.clientHeight || window.innerHeight;
  const wide = isWide();
  const head = document.querySelector('.sp-head')?.getBoundingClientRect();
  const card = document.querySelector('.sp-card')?.getBoundingClientRect();
  const bandTop = wide ? h * 0.12 : (head?.bottom ?? h * 0.3);
  const bandBottom = wide ? h - 20 : (card?.top ?? h * 0.55);
  artEl.innerHTML = paintSplash(day, w, h, { wide, bandTop, bandBottom });
};

const setText = (id: string, text: string) => {
  const e = $(id);
  if (e) e.textContent = text;
};

const fmtDate = (d: number, start: string) => {
  try {
    return new Date(unlockDate(d, start)).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });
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

const showChapter = (d: number) => {
  day = Math.max(1, Math.min(SEASON_DAYS, d));
  const ch = chapter(day);
  setText('sp-chapter', `Day ${day} of ${SEASON_DAYS} — ${ch.title}`);
  setText('sp-date', fmtDate(day, seasonStart));
  setText('sp-teaser', ch.teaser);
  root?.style.setProperty('--sp-act', String(ch.act));
  paint();
};

const showStats = (s: TodayStats) => {
  const pct = Math.max(0, Math.min(100, Math.round(s.jaiPct)));
  setText('sp-livenow', fmtNum(Math.max(0, s.liveNow)));
  setText('sp-players', fmtNum(Math.max(0, s.players)));
  setText('sp-pct', `${pct}%`);
  const m = $('sp-meter');
  if (m) m.style.width = `${Math.max(4, pct)}%`;
  root?.classList.toggle('jai-full', pct >= 100);
};

const fallbackStats = () => {
  const st = $('sp-stats');
  if (st) st.classList.add('sp-stats-off');
  setText('sp-live', 'The vanara army gathers — be among the first.');
  const live = $('sp-live');
  if (live) live.hidden = false;
};

// Trial posts paint the chapter art of a matching world.
const THEME_DAY: Record<string, number> = { sky: 1, storm: 2, wind: 3, forest: 4, rock: 5, shore: 17, ocean: 19, lanka: 24, himalaya: 18 };
let trialId: string | null = null;

/** A player-forged Trial post: title, forger, tries / clears / best, PLAY. */
const showTrial = (t: TrialCard) => {
  trialId = t.id;
  root?.classList.add('sp-trial');
  day = THEME_DAY[t.theme] ?? 24;
  setText('sp-chapter', `⚔ Trial of Lanka · forged by u/${t.creator}`);
  setText('sp-date', t.title);
  setText('sp-teaser', t.taunt ? `“${t.taunt}”` : "A climb forged by one of the vanara army. Beat the Forger's mark!");
  const st = $('sp-stats');
  if (st) {
    st.classList.remove('sp-stats-off');
    st.replaceChildren();
    const stat = (v: string, label: string) => {
      const span = document.createElement('span');
      span.className = 'sp-stat';
      const b = document.createElement('b');
      b.className = 'sp-tv';
      b.textContent = v;
      span.append(b, ` ${label}`);
      return span;
    };
    const sep = () => {
      const x = document.createElement('span');
      x.className = 'sp-sep';
      x.textContent = '·';
      return x;
    };
    st.append(stat(fmtNum(t.attempts), t.attempts === 1 ? 'attempt' : 'attempts'), sep(), stat(fmtNum(t.clears), t.clears === 1 ? 'clear' : 'clears'), sep(), stat(t.bestMs === null ? '—' : fmtTime(t.bestMs), 'best'));
  }
  const live = $('sp-live');
  if (live) {
    live.textContent = t.undefeated ? 'UNDEFEATED' : `Forger's mark ${fmtTime(t.forgerMs)}`;
    live.classList.toggle('sp-undef', t.undefeated);
    live.hidden = false;
  }
  const leapLabel = $('sp-leap')?.firstElementChild;
  if (leapLabel) leapLabel.textContent = 'Play';
  const done = $('sp-done');
  const actions = $('sp-actions');
  if (done) done.hidden = true;
  if (actions) actions.hidden = false;
  paint();
};

const apply = (init: InitResponse) => {
  if (init.postTrial) return showTrial(init.postTrial);
  seasonStart = init.seasonStart || DEFAULT_SEASON_START;
  showChapter(init.postDay || init.todayDay || day);
  showStats(init.postDay && init.postDay !== init.todayDay ? init.postStats : init.today);
  const live = $('sp-live');
  const climber = init.openClimbs.find((c) => c.name && c.name !== init.user.name);
  if (live) {
    if (climber) {
      live.textContent = `⚡ u/${climber.name} is climbing now`;
      live.hidden = false;
    } else if (init.postDay < init.todayDay) {
      live.textContent = `Today is Day ${init.todayDay} — this chapter stays open to climb.`;
      live.hidden = false;
    }
  }
  if (init.climbed) {
    setText('sp-done-line', `✓ You climbed today · ${fmtTime(init.climbed.ms)} · rank #${init.climbed.rank}`);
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
    paint();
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

let resizeRaf = 0;
window.addEventListener('resize', () => {
  cancelAnimationFrame(resizeRaf);
  resizeRaf = requestAnimationFrame(paint);
});

showChapter(day);
void load();
