// App shell flow controller: init → start / story → climb → post-story (+Day 6
// choice) → submit → Result Card; Story Map; Become the Enemy (live + ambush).
import type * as Phaser from 'phaser';
import { context } from '@devvit/web/client';
import type { InitResponse, MyBest, OpenClimb, SubmitOk, SubmitRequest } from '../shared/api';
import { LEVELS } from '../shared/levels/index';
import { ticksToMs } from '../shared/sim/engine';
import { chapter, medalFor } from '../shared/story';
import type { Level } from '../shared/types';
import type { AmbushController, ClimbController, ClimbFinish, InvadeController } from './bridge';
import { api, flushPending, offlineInit, savePending, type PracticeOk } from './net/api';
import { subscribeClimb, type ClimbSub } from './net/realtime';
import { showBackdrop, startAmbushEditor, startClimb, startInvade, whenReady } from './scenes/index';
import { installArtVars } from './ui/art';
import { runStory } from './ui/chapter';
import { BLESSING, renderChoice, type ChoiceResult } from './ui/choice';
import { h } from './ui/dom';
import { renderInvaderResult, renderLobby } from './ui/enemy';
import { setReducedMotion, toast, transition, type Wipe } from './ui/fx';
import { renderLeaderboard } from './ui/leaderboard';
import { renderMap } from './ui/map';
import { prefs } from './ui/prefs';
import { renderResult, type ResultData } from './ui/result';
import { roleFor } from './ui/roles';
import { openSettings } from './ui/settings';
import { sfx } from './ui/sound';
import { renderPicker } from './ui/picker';
import { renderStart } from './ui/start';

type Mode = 'start' | 'play' | 'map' | 'enemy' | 'best';

type Live = {
  sub: ClimbSub | null;
  climbId: string | null;
  timers: number[];
  /** invader currently controlling the enemy */
  invader: string | null;
  /** anyone who invaded during this climb (for the ⚔ badge) */
  everInvader: string | null;
  lastInv: number;
  ended: boolean;
};

export class App {
  private init!: InitResponse;
  private online = true;
  private bests: Record<number, MyBest> = {};
  /** personal bests from practice / replay runs (never ranked) */
  private practice: Record<number, MyBest> = {};
  private cleanup: (() => void) | null = null;
  private climb: ClimbController | null = null;
  private invade: InvadeController | null = null;
  private ambushEd: AmbushController | null = null;
  private live: Live | null = null;
  private lastResult: ResultData | null = null;
  private busy = false;
  private invasionClose: (() => void) | null = null;

  constructor(
    private readonly game: Phaser.Game,
    private readonly ui: HTMLElement,
  ) {}

  // ================================================================ boot

  async start(): Promise<void> {
    installArtVars(document.documentElement);
    setReducedMotion(prefs.reducedMotion);
    window.addEventListener('pointerdown', () => sfx.unlock(), { once: true, capture: true });

    const want = this.readMode();
    const ready = whenReady(this.game).catch(() => undefined);
    const res = await api.init();
    this.online = !!res;
    this.init = res ?? offlineInit();
    this.bests = { ...prefs.localBests(), ...this.init.myBests };
    if (this.online && this.init.user.loggedIn)
      void api.practiceBests().then((p) => {
        if (p) this.practice = { ...p.bests, ...this.practice };
      });
    void flushPending().then((n) => {
      if (n > 0) toast(n === 1 ? 'Your saved climb has synced ✦' : `${n} saved climbs synced ✦`);
    });
    await Promise.race([ready, new Promise((r) => setTimeout(r, 2500))]);

    const day = want.day !== null && this.playable(want.day) ? want.day : this.init.postDay;
    this.backdrop(day);
    document.getElementById('boot')?.classList.add('gone');
    setTimeout(() => document.getElementById('boot')?.remove(), 500);

    switch (want.mode) {
      case 'play':
        if (this.playable(day)) return this.playDay(day);
        return this.openStart(day, 'fade');
      case 'map':
        return this.openMap(day, 'fade');
      case 'enemy':
        return this.openLobby(day, 'fade');
      case 'best':
        return this.watchBest(day);
      default:
        return this.openStart(day, 'fade');
    }
  }

  /** `?mode=` (dev / deep link), postData.mode, or the splash card's intent. */
  private readMode(): { mode: Mode; day: number | null } {
    const norm = (m: unknown): Mode | null =>
      m === 'play' || m === 'map' || m === 'enemy' || m === 'best' || m === 'start' ? m : m === 'replay' ? 'best' : null;
    let mode: Mode | null = null;
    let day: number | null = null;
    try {
      const q = new URL(document.URL).searchParams;
      mode = norm(q.get('mode'));
      const d = Number(q.get('day'));
      if (Number.isInteger(d) && d > 0) day = d;
    } catch {
      /* ignore */
    }
    const intent = prefs.takeIntent();
    if (!mode && intent) {
      mode = norm(intent.mode);
      if (intent.day !== undefined) day = intent.day;
    }
    if (!mode) {
      try {
        const pd = context?.postData;
        if (pd && typeof pd === 'object' && !Array.isArray(pd)) mode = norm(pd.mode);
      } catch {
        /* not in Reddit */
      }
    }
    return { mode: mode ?? 'start', day };
  }

  // ================================================================ helpers

  /** any built chapter can be played: today's counts, the rest are practice */
  private playable(day: number) {
    return day >= 1 && !!LEVELS[day];
  }

  /** chapters open for ranked play / invasions (today and earlier) */
  private ranked(day: number) {
    return day >= 1 && day <= this.init.todayDay && !!LEVELS[day];
  }

  /** only today's chapter counts for the daily board, Jai and the streak */
  private isPractice(day: number) {
    return day !== this.todayPlayable();
  }

  private todayPlayable(): number {
    for (let d = Math.min(30, this.init.todayDay); d >= 1; d--) if (LEVELS[d]) return d;
    return 1;
  }

  private backdrop(day: number) {
    try {
      showBackdrop(this.game, LEVELS[day]?.theme ?? 'sky');
    } catch {
      /* Phaser not ready — the CSS sky shows through */
    }
  }

  private firstTime() {
    return !prefs.seen && Object.keys(this.bests).length === 0;
  }

  /** Swap the overlay content with a painted wipe. */
  private async show(el: HTMLElement | null, wipe: Wipe = 'ink', mounted?: () => void) {
    await transition(wipe, () => {
      this.cleanup?.();
      this.cleanup = null;
      this.ui.replaceChildren();
      if (el) this.ui.append(el);
      this.ui.classList.toggle('active', !!el);
      mounted?.();
    });
  }

  private guard(fn: () => Promise<void>) {
    if (this.busy) return;
    this.busy = true;
    void fn().finally(() => (this.busy = false));
  }

  private settings() {
    openSettings(this.ui, {
      onMute: (m) => sfx.setMuted(m),
      onCalm: (c) => setReducedMotion(c),
    });
  }

  // ================================================================ screens

  private async openStart(day: number, wipe: Wipe = 'ink') {
    this.backdrop(day);
    const tp = this.todayPlayable();
    const el = renderStart({
      init: this.init,
      day,
      todayPlayable: tp,
      playable: this.playable(day),
      muted: sfx.muted,
      onLeap: (d) => this.guard(() => this.playDay(d)),
      onMap: () => this.guard(() => this.openMap(day)),
      onChoose: () => this.openPicker(),
      practice: this.isPractice(day),
      onEnemy: () => this.guard(() => this.openLobby(day)),
      onInvade: (c) => this.guard(() => this.joinInvasion(c)),
      onSettings: () => this.settings(),
      onMute: (m) => sfx.setMuted(m),
      onLeaderboard: () => this.guard(() => this.openLeaderboard(day)),
      onStory: () => this.guard(() => this.openStory(day)),
    });
    await this.show(el, wipe);
  }

  private async openLeaderboard(day: number, back?: () => Promise<void>) {
    const d = this.ranked(day) ? day : this.todayPlayable();
    const el = renderLeaderboard({
      day: d,
      minDay: 1,
      maxDay: this.todayPlayable(),
      todayDay: this.todayPlayable(),
      load: (n) => (this.online ? api.leaderboard(n) : Promise.resolve(null)),
      onBack: () => this.guard(back ?? (() => this.openStart(this.init.postDay, 'curtain'))),
      onPlay: (n) => this.guard(() => this.playDay(n)),
    });
    await this.show(el, 'curtain');
  }

  /** Replay a chapter's opening story panels, then return home. */
  private async openStory(day: number) {
    const level = LEVELS[day];
    if (!level) return;
    const host = h('section', { class: 'screen story-host', 'aria-label': 'Story' });
    await this.show(host, 'ink');
    await runStory(host, { day, phase: 'pre', lines: level.pre.slice(0, 3), muted: sfx.muted, reducedMotion: prefs.reducedMotion });
    await this.openStart(day, 'ink');
  }

  /** "Choose chapter": all 30 chapters in one sheet */
  private openPicker() {
    const sheet = renderPicker({
      init: this.init,
      bests: this.bests,
      practice: this.practice,
      today: this.todayPlayable(),
      onPick: (d) => {
        sheet.remove();
        this.guard(() => this.playDay(d));
      },
      onMap: () => {
        sheet.remove();
        this.guard(() => this.openMap(this.todayPlayable()));
      },
      onClose: () => sheet.remove(),
    });
    this.ui.append(sheet);
  }

  private async openMap(focusDay: number, wipe: Wipe = 'curtain', back?: () => Promise<void>) {
    const m = renderMap({
      init: this.init,
      bests: this.bests,
      practice: this.practice,
      today: this.todayPlayable(),
      focusDay: Math.max(1, Math.min(30, focusDay)),
      backLabel: this.lastResult ? 'Back to result' : 'Back',
      isPlayable: (d) => this.playable(d),
      onPlay: (d) => this.guard(() => this.playDay(d)),
      onBack: () => this.guard(back ?? (() => (this.lastResult ? this.reshowResult() : this.openStart(this.init.postDay, 'curtain')))),
    });
    await this.show(m.el, wipe, () => {
      m.mount();
      this.cleanup = () => m.destroy();
    });
  }

  // ================================================================ play

  private async playDay(day: number, skipStory = false) {
    const level = LEVELS[day];
    if (!level || !this.playable(day)) {
      toast('That chapter is still being painted.');
      return this.openMap(day);
    }
    sfx.unlock();
    this.lastResult = null;
    this.backdrop(day);
    if (!skipStory) {
      const host = h('section', { class: 'screen story-host', 'aria-label': 'Story' });
      await this.show(host, 'ink');
      const prev = day > 1 && this.bests[day - 1] ? chapter(day - 1).recap : undefined;
      await runStory(host, {
        day,
        phase: 'pre',
        lines: level.pre.slice(0, 3),
        ...(prev && !this.firstTime() ? { recap: prev } : {}),
        muted: sfx.muted,
        reducedMotion: prefs.reducedMotion,
      });
    }
    await this.beginClimb(level);
  }

  private async beginClimb(level: Level) {
    await this.show(null, 'curtain');
    this.destroyGame();
    const practice = this.isPractice(level.day);
    const ambush = !practice && level.day === this.init.todayDay ? this.init.ambush : [];
    this.climb = startClimb(
      this.game,
      { level, ambush, goldenTail: this.init.goldenTail, showHints: this.firstTime(), muted: sfx.muted, reducedMotion: prefs.reducedMotion },
      {
        onFinish: (f) => this.guard(() => this.onFinish(level, f)),
        onExit: (a) => this.guard(() => this.onExit(level, a)),
        onMuteChange: (m) => sfx.setMuted(m),
      },
    );
    // practice is a solo climb: no presence, no invaders
    if (!practice) this.beginLive(level.day);
  }

  private destroyGame() {
    for (const c of [this.climb, this.invade, this.ambushEd]) {
      try {
        c?.destroy();
      } catch {
        /* ignore */
      }
    }
    this.climb = null;
    this.invade = null;
    this.ambushEd = null;
  }

  private async onExit(level: Level, a: 'map' | 'restart') {
    this.endLive(false);
    this.destroyGame();
    if (a === 'restart') return this.beginClimb(level);
    this.backdrop(level.day);
    return this.openMap(level.day);
  }

  // ---------------------------------------------------------------- live (climber side)

  private beginLive(day: number) {
    const live: Live = { sub: null, climbId: null, timers: [], invader: null, everInvader: null, lastInv: 0, ended: false };
    this.live = live;
    void api.presence(day);
    live.timers.push(window.setInterval(() => void api.presence(day), 30_000));
    const peace = prefs.peace;
    if (!this.online) return;
    void api.climbStart(peace ? { day, peace: true } : { day }).then((r) => {
      if (!r || live.ended || peace) return;
      live.climbId = r.climbId;
      const role = roleFor(day).name;
      live.sub = subscribeClimb(r.climbId, (m) => {
        const c = this.climb;
        if (!c || live.ended) return;
        try {
          if (m.t === 'join') {
            live.invader = live.everInvader = m.invader;
            live.lastInv = Date.now();
            c.invaderJoined(m.invader, role);
          } else if (m.t === 'strike') {
            if (!live.invader) {
              live.invader = live.everInvader = m.invader || live.everInvader || 'an invader';
              c.invaderJoined(live.invader, role);
            }
            live.lastInv = Date.now();
            c.queueStrike(m.x);
          } else if (m.t === 'hb') {
            live.lastInv = Date.now();
            if (!live.invader) {
              // back from a quiet spell: the human retakes the enemy
              live.invader = live.everInvader = m.invader;
              c.invaderJoined(m.invader, role);
            }
          } else if (m.t === 'leave') {
            if (live.invader) c.invaderLeft();
            live.invader = null;
          }
        } catch (e) {
          console.warn('invasion message failed', e);
        }
      });
      let lastSent = 0;
      live.timers.push(
        window.setInterval(() => {
          const c = this.climb;
          if (!c || live.ended || !live.climbId) return;
          const now = Date.now();
          // invader silent for 5 s → scripted enemies resume
          if (live.invader && now - live.lastInv > 5000) {
            live.invader = null;
            try {
              c.invaderLeft();
            } catch {
              /* ignore */
            }
          }
          // stream position: every 300 ms while invaded, a 2 s keep-alive otherwise
          if (!live.invader && now - lastSent < 2000) return;
          lastSent = now;
          const s = c.snapshot();
          void api.climbPos({ climbId: live.climbId, x: s.x, y: s.y, tick: s.tick, falls: s.falls, ...(s.done ? { done: true } : {}) });
        }, 300),
      );
    });
  }

  private endLive(finished: boolean) {
    const live = this.live;
    if (!live || live.ended) return live?.everInvader ?? null;
    live.ended = true;
    for (const t of live.timers) clearInterval(t);
    if (live.climbId && this.climb) {
      try {
        const s = this.climb.snapshot();
        void api.climbPos({ climbId: live.climbId, x: s.x, y: s.y, tick: s.tick, falls: s.falls, done: true });
      } catch {
        /* ignore */
      }
    } else if (live.climbId && !finished) {
      void api.climbPos({ climbId: live.climbId, x: 0, y: 0, tick: 0, falls: 0, done: true });
    }
    live.sub?.close();
    return live.everInvader;
  }

  // ---------------------------------------------------------------- finish

  private async onFinish(level: Level, f: ClimbFinish) {
    if (f.replay) {
      this.destroyGame();
      this.backdrop(level.day);
      if (this.lastResult) return this.reshowResult();
      return this.openStart(level.day);
    }
    const everInvader = this.isPractice(level.day) ? null : this.endLive(true);
    const climbId = this.isPractice(level.day) ? null : (this.live?.climbId ?? null);
    const invader = f.invader ?? everInvader ?? null;
    prefs.markSeen();

    // Day 6: the speech choice, then the closing panels
    let choice: ChoiceResult | null = null;
    if (level.choice) {
      choice = await new Promise<ChoiceResult>((resolve) => {
        void this.show(renderChoice(level, resolve), 'ink');
      });
    }
    const host = h('section', { class: 'screen story-host', 'aria-label': 'Story' });
    await this.show(host, choice ? 'fade' : 'ink');
    this.destroyGame();
    this.backdrop(level.day);
    const submitting = this.submit(level, f, climbId, invader, choice ? choice.picked : null);
    await runStory(host, { day: level.day, phase: 'post', lines: level.post.slice(0, 2), muted: sfx.muted, reducedMotion: prefs.reducedMotion });
    const data = await submitting;
    if (choice?.correct) data.blessing = BLESSING;
    await this.showResult(data);
  }

  private async submit(level: Level, f: ClimbFinish, climbId: string | null, invader: string | null, choice: number | null): Promise<ResultData> {
    if (this.isPractice(level.day)) return this.submitPractice(level, f, choice);
    const req: SubmitRequest = {
      day: level.day,
      inputs: f.inputs,
      claimedTick: f.finishTick,
      falls: f.falls,
      motes: f.motes,
      ...(f.strikes.length ? { strikes: f.strikes } : {}),
      ...(f.ambush.length ? { ambush: f.ambush } : {}),
      ...(climbId ? { climbId } : {}),
      ...(invader ? { invader } : {}),
      ...(choice !== null ? { choice } : {}),
    };
    const stats = level.day === this.init.todayDay ? this.init.today : this.init.postStats;
    const jaiBefore = Math.min(100, stats.jaiPct);
    const res = this.online ? await api.submit(req) : null;
    const ms = ticksToMs(f.ticks);
    const prevBest = this.bests[level.day];
    let server: SubmitOk | null = null;
    if (res === null) {
      savePending(req);
    } else if (res.ok) {
      server = res;
      this.init.streak = res.streak;
      this.init.rankTitle = res.rankTitle;
      if (level.day === this.init.todayDay) this.init.today = { ...this.init.today, jaiPct: res.jaiPct, players: res.players };
    } else {
      toast(res.reason || 'This climb could not be verified.');
    }
    const medal = server?.medal ?? medalFor(ms, f.falls, level.parTimeSec);
    const newBest = server ? server.newBest : res === null && (!prevBest || ms < prevBest.ms);
    const best: MyBest = { ms: server?.bestMs ?? ms, falls: f.falls, motes: f.motes, medal };
    const rejected = res !== null && !res.ok;
    if (!rejected && (newBest || !prevBest)) {
      this.bests[level.day] = best;
      prefs.saveLocalBest(level.day, best);
    }
    if (level.day === this.init.postDay && server) this.init.climbed = { ms: server.bestMs, rank: server.rank, of: server.of };
    const jaiAdded = server?.jaiAdded ?? 0;
    return {
      day: level.day,
      level,
      ticks: f.ticks,
      falls: f.falls,
      motes: f.motes,
      medal,
      newBest,
      streak: server?.streak ?? this.init.streak,
      server,
      status: server ? 'ok' : res === null ? 'offline' : 'rejected',
      jaiBefore,
      jaiAfter: server ? Math.min(100, server.jaiPct) : jaiBefore,
      jaiAdded,
      players: server?.players ?? stats.players,
      invader,
      fallYs: f.fallYs,
      isSubscribed: this.init.isSubscribed || !this.init.user.loggedIn,
      subredditName: this.init.subredditName,
      blessing: null,
    };
  }

  /** a practice / replay run: verified by the server, a personal best per chapter, no ranking */
  private async submitPractice(level: Level, f: ClimbFinish, choice: number | null): Promise<ResultData> {
    const ms = ticksToMs(f.ticks);
    const res =
      this.online && this.init.user.loggedIn
        ? await api.practice({
            day: level.day,
            inputs: f.inputs,
            claimedTick: f.finishTick,
            falls: f.falls,
            motes: f.motes,
            practice: true,
            ...(choice !== null ? { choice } : {}),
          })
        : null;
    let server: PracticeOk | null = null;
    if (res?.ok) server = res;
    else if (res) toast(res.reason || 'This climb could not be verified.');
    const prev = this.practice[level.day];
    const official = this.bests[level.day];
    const medal = server?.medal ?? medalFor(ms, f.falls, level.parTimeSec);
    const newBest = server ? server.newBest : !prev || ms < prev.ms;
    if ((res === null || server) && newBest) this.practice[level.day] = { ms, falls: f.falls, motes: f.motes, medal };
    const bestMs = server?.bestMs ?? Math.min(ms, prev?.ms ?? Infinity, official?.ms ?? Infinity);
    const stats = this.init.postStats;
    return {
      day: level.day,
      level,
      ticks: f.ticks,
      falls: f.falls,
      motes: f.motes,
      medal,
      newBest,
      streak: this.init.streak,
      server: null,
      status: res !== null && !res.ok ? 'rejected' : 'practice',
      practice: { bestMs, verified: !!server, today: this.todayPlayable() },
      jaiBefore: Math.min(100, stats.jaiPct),
      jaiAfter: Math.min(100, stats.jaiPct),
      jaiAdded: 0,
      players: stats.players,
      invader: null,
      fallYs: f.fallYs,
      isSubscribed: this.init.isSubscribed || !this.init.user.loggedIn,
      subredditName: this.init.subredditName,
      blessing: null,
    };
  }

  // ---------------------------------------------------------------- result

  private async showResult(data: ResultData, animate = true) {
    this.lastResult = data;
    const r = renderResult(data, {
      loadFalls: () => (this.online ? api.falls(data.day) : Promise.resolve(null)),
      onShare: (b) => this.guard(() => this.share(data, b)),
      onJoin: (b) => this.guard(() => this.join(b)),
      onMap: () => this.guard(() => this.openMap(data.day)),
      onChoose: () => this.openPicker(),
      onReplay: () => this.guard(() => this.playDay(data.day, true)),
      onWatchBest: () => this.guard(() => this.watchBest(data.day)),
      onEnemy: () => this.guard(() => this.openLobby(data.day, 'ink', () => this.reshowResult())),
      ...(this.playable(data.day + 1) ? { onNext: () => this.guard(() => this.playDay(data.day + 1)) } : {}),
    });
    await this.show(r.el, 'curtain');
    if (animate) await r.play();
    else {
      r.el.classList.add('instant');
      await r.play();
    }
  }

  private reshowResult() {
    const d = this.lastResult;
    if (!d) return this.openStart(this.init.postDay);
    this.backdrop(d.day);
    return this.showResult({ ...d, jaiBefore: d.jaiAfter, jaiAdded: 0 }, false);
  }

  private async share(d: ResultData, b: HTMLButtonElement) {
    if (!this.init.user.loggedIn) {
      toast('Log in to Reddit to share your time.');
      return;
    }
    b.disabled = true;
    const res = await api.share({ day: d.day, ms: d.server?.ms ?? ticksToMs(d.ticks), falls: d.falls, motes: d.motes, streak: d.streak, medal: d.medal });
    if (res?.ok) {
      toast(res.message ?? 'Shared to the comments — Jai Hanuman!');
      b.classList.add('done');
      const lbl = b.querySelector('.btn-label');
      if (lbl) lbl.textContent = 'Shared ✓';
    } else {
      b.disabled = false;
      toast(res && !res.ok ? res.reason : 'Could not share right now — try again.');
    }
  }

  private async join(b: HTMLButtonElement) {
    b.disabled = true;
    const res = await api.subscribe();
    if (res?.ok) {
      this.init.isSubscribed = true;
      if (this.lastResult) this.lastResult.isSubscribed = true;
      toast(`Welcome to r/${this.init.subredditName}! A new chapter every day.`);
      b.classList.add('done');
      const lbl = b.querySelector('.btn-label');
      if (lbl) lbl.textContent = 'Joined ✓';
    } else {
      b.disabled = false;
      toast(res && !res.ok ? res.reason : 'Could not join right now — try again.');
    }
  }

  private async watchBest(day: number) {
    const level = LEVELS[day];
    if (!level) return;
    const res = this.online ? await api.best(day) : null;
    if (!res?.run) {
      toast(res ? 'No climbs yet today — be the first!' : 'The best climb needs a connection.');
      if (!this.ui.classList.contains('active')) return this.openStart(day);
      return;
    }
    const run = res.run;
    toast(`Watching ${run.name ? `u/${run.name}` : "today's best"} climb…`);
    await this.show(null, 'curtain');
    this.destroyGame();
    this.climb = startClimb(
      this.game,
      {
        level,
        ambush: run.ambush,
        replay: { name: run.name, inputs: run.inputs, strikes: run.strikes, ambush: run.ambush },
        goldenTail: false,
        showHints: false,
        muted: sfx.muted,
        reducedMotion: prefs.reducedMotion,
      },
      {
        onFinish: (f) => this.guard(() => this.onFinish(level, { ...f, replay: true })),
        onExit: () =>
          this.guard(async () => {
            this.destroyGame();
            this.backdrop(day);
            if (this.lastResult) return this.reshowResult();
            return this.openStart(day);
          }),
        onMuteChange: (m) => sfx.setMuted(m),
      },
    );
  }

  // ================================================================ become the enemy

  private async openLobby(day: number, wipe: Wipe = 'ink', back?: () => Promise<void>) {
    const d = this.ranked(day) ? day : this.todayPlayable();
    const goBack = back ?? (() => this.openStart(this.init.postDay));
    const render = (climbs: OpenClimb[] | null) =>
      renderLobby({
        day: d,
        climbs,
        asuraPoints: this.init.asuraPoints,
        canAmbush: !!LEVELS[d],
        onInvade: (c) => this.guard(() => this.joinInvasion(c)),
        onAmbush: () => this.guard(() => this.openAmbush(d, () => this.openLobby(d, 'ink', back))),
        onRefresh: () => this.guard(() => this.openLobby(d, 'fade', back)),
        onBack: () => this.guard(goBack),
      });
    const pre = this.init.openClimbs.filter((c) => c.day === d);
    await this.show(render(pre.length ? pre : null), wipe);
    const fresh = this.online ? await api.openClimbs(d) : [];
    const list = (fresh ?? pre).filter((c) => !this.init.user.name || c.name !== this.init.user.name);
    if (this.ui.querySelector('.lobby')) this.ui.replaceChildren(render(list));
  }

  private async openAmbush(day: number, back: () => Promise<void>) {
    const level = LEVELS[day];
    if (!level) return back();
    if (!this.init.user.loggedIn) {
      toast('Log in to Reddit to set an ambush.');
      return;
    }
    await this.show(null, 'curtain');
    this.destroyGame();
    const role = roleFor(day).name;
    this.ambushEd = startAmbushEditor(
      this.game,
      { level, existing: day === this.init.todayDay ? this.init.ambush : [], role },
      {
        onDone: (traps) =>
          this.guard(async () => {
            this.destroyGame();
            this.backdrop(day);
            const res = traps.length ? await api.ambush({ day, traps }) : null;
            if (res?.ok) toast(res.message ?? `Ambush set! ${traps.length} ${traps.length === 1 ? 'trap waits' : 'traps wait'} for the next vanaras.`);
            else if (traps.length) toast(res && !res.ok ? res.reason : 'Could not set the ambush — try again.');
            await back();
          }),
        onCancel: () =>
          this.guard(async () => {
            this.destroyGame();
            this.backdrop(day);
            await back();
          }),
      },
    );
  }

  private async joinInvasion(c: OpenClimb) {
    const level = LEVELS[c.day];
    if (!level) return;
    if (!this.init.user.loggedIn) {
      toast('Log in to Reddit to become the enemy.');
      return;
    }
    const res = await api.climbJoin(c.climbId);
    if (!res || !res.ok) {
      toast(res && !res.ok ? res.reason : 'That climb just ended — try another.');
      return this.openLobby(c.day, 'fade');
    }
    const role = roleFor(res.day).name;
    await this.show(null, 'curtain');
    this.destroyGame();
    let falls = 0;
    let lastPos = Date.now();
    let cooldownUntil = 0;
    let done = false;
    const finish = (reason: 'finished' | 'left') => {
      if (done) return;
      done = true;
      clearInterval(watchdog);
      clearInterval(ping);
      sub.close();
      this.invasionClose = null;
      try {
        this.invade?.end(reason, falls);
      } catch {
        /* ignore */
      }
      this.guard(async () => {
        await new Promise((r) => setTimeout(r, 1200));
        this.destroyGame();
        this.backdrop(res.day);
        await this.show(
          renderInvaderResult({
            day: res.day,
            climber: res.climber,
            falls,
            reason,
            onDone: () => this.guard(() => this.openStart(this.init.postDay)),
            onAgain: () => this.guard(() => this.openLobby(res.day)),
          }),
          'curtain',
        );
      });
    };
    const sub = subscribeClimb(res.climbId, (m) => {
      if (done) return;
      if (m.t === 'pos') {
        lastPos = Date.now();
        falls = m.falls;
        this.invade?.pushPos(m.x, m.y, m.tick, m.falls);
      } else if (m.t === 'end') {
        falls = m.falls;
        finish(m.reason);
      }
    });
    const watchdog = window.setInterval(() => {
      if (Date.now() - lastPos > 8000) finish('left');
    }, 1000);
    // keep-alive so the climber's 5 s silence rule only fires if we really left
    const ping = window.setInterval(() => void api.climbPing({ climbId: res.climbId }), 2000);
    this.invasionClose = () => finish('left');
    this.invade = startInvade(
      this.game,
      { level, climber: res.climber, role, muted: sfx.muted, reducedMotion: prefs.reducedMotion },
      {
        onStrike: (x) => {
          const now = Date.now();
          if (now < cooldownUntil || done) return false;
          cooldownUntil = now + 1500;
          void api.climbStrike({ climbId: res.climbId, x }).then((r) => {
            if (r && !r.ok) toast(r.reason);
          });
          return true;
        },
        onExit: () => {
          this.invasionClose?.();
        },
      },
    );
  }
}
