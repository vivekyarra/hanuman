// GET /api/init
import { LEVELS } from '../../shared/levels/index';
import { CHAPTERS, rankTitle, utcDayIndex } from '../../shared/story';
import type { InitResponse, MyBest, TodayStats } from '../../shared/api';
import type { Deps } from './types';
import { dayStats, myBestFor, profileOf, rankOf } from './board';
import { openClimbs } from './climb';
import { hasGoldenTail } from './submit';
import { trapsForPlay } from './traps';
import { tierFor } from '../../shared/trial';
import { prasadOf } from './prasad';
import { trialForPost } from './trials';
import { K, builtDays, currentName, isPlayable, playableToday, seasonStart, todayDay } from './util';

export const buildInit = async (deps: Deps): Promise<InitResponse> => {
  const uid = deps.ctx.userId;
  const [start, today] = await Promise.all([seasonStart(deps), todayDay(deps)]);
  const current = playableToday(today);

  let postDay = current;
  if (deps.ctx.postId) {
    const stored = Number(await deps.redis.get(K.postOf(deps.ctx.postId)));
    if (Number.isInteger(stored) && stored >= 1 && stored <= CHAPTERS.length) postDay = stored;
  }

  const todayStats = await dayStats(deps, current);
  const postStats: TodayStats = postDay === current ? todayStats : await dayStats(deps, postDay);

  const myBests: Record<number, MyBest> = {};
  let streak = 0;
  let bestStreak = 0;
  let totalChapters = 0;
  let climbed: InitResponse['climbed'] = null;
  let goldenTail = false;
  let isSubscribed = false;
  let asuraPoints = 0;
  let peaceMode = false;
  let name: string | null = null;

  if (uid) {
    name = await currentName(deps);
    const days = Object.keys(LEVELS).map(Number).filter((d) => d <= today);
    const [bests, prof, subscribed, asura, peace, tail] = await Promise.all([
      Promise.all(days.map(async (d) => [d, await myBestFor(deps, uid, d)] as const)),
      profileOf(deps, uid),
      deps.redis.get(K.subscribed(uid)).catch(() => undefined),
      deps.redis.get(K.asura(uid)).catch(() => undefined),
      deps.redis.get(K.peace(uid)).catch(() => undefined),
      hasGoldenTail(deps, uid, Math.min(today, builtDays())).catch(() => false),
    ]);
    for (const [d, b] of bests) if (b) myBests[d] = b;
    const idx = utcDayIndex(deps.now());
    // a streak is alive if you climbed today's chapter today or yesterday
    streak = prof.lastDay === idx || prof.lastDay === idx - 1 ? prof.streak : 0;
    bestStreak = Math.max(prof.bestStreak, streak);
    totalChapters = prof.totalChapters;
    goldenTail = tail;
    isSubscribed = subscribed === '1';
    asuraPoints = Number(asura ?? '0') || 0;
    peaceMode = peace === '1';
    const mine = myBests[postDay];
    if (mine) {
      const r = await rankOf(deps, postDay, uid);
      if (r) climbed = { ms: mine.ms, rank: r.rank, of: r.of };
    }
  }

  // Trials of Lanka: a Trial post, plus the viewer's Prasad and forger rank
  const postTrial = await trialForPost(deps, deps.ctx.postId).catch(() => null);
  const prasad = uid ? await prasadOf(deps, uid).catch(() => 0) : 0;

  const playablePost = isPlayable(postDay, today);
  const [open, ambush] = playablePost
    ? await Promise.all([openClimbs(deps, postDay), trapsForPlay(deps, postDay)])
    : [[], []];

  return {
    ok: true,
    user: { name, loggedIn: uid !== undefined },
    postDay,
    todayDay: today,
    builtDays: builtDays(),
    seasonStart: start,
    myBests,
    streak,
    bestStreak,
    totalChapters,
    rankTitle: rankTitle(totalChapters, streak),
    today: todayStats,
    postStats,
    climbed,
    isSubscribed,
    subredditName: deps.ctx.subredditName ?? '',
    goldenTail,
    openClimbs: open,
    ambush,
    asuraPoints,
    peaceMode,
    postTrial,
    prasad,
    forgerRank: tierFor(prasad).name,
  };
};
