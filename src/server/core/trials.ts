// TRIALS OF LANKA: forge → prove → publish as a Reddit post → play → reward → defend.
//
// Everything here lives in its own Redis namespaces (see TK in util.ts). Trial runs
// are verified by the same engine re-simulation as daily chapters, but they never
// touch daily boards, streaks, the Jai meter or presence.
import { climbChannel } from '../../shared/api';
import type {
  DefendAlert,
  FallsResponse,
  ForgeMeResponse,
  ForgerProfile,
  LbEntry,
  MyTrial,
  ProveResponse,
  PublishResponse,
  TrialCard,
  TrialInfo,
  TrialListResponse,
  TrialResponse,
  TrialStartResponse,
  TrialSubmitResponse,
  TrialTab,
} from '../../shared/api';
import { formatTime } from '../../shared/sim/engine';
import { SEASON_DAYS, parseDate, utcDayIndex } from '../../shared/story';
import { PRASAD, cleanTaunt, cleanTitle, nextTier, tierFor, trialLevel, trialPostTitle, validateLayout } from '../../shared/trial';
import { addFalls, boardEntries, fallsHeatAt, percentileOf, scoreOf, type BoardKeys } from './board';
import { CLIMB_TTL_S, isOpen, loadClimb, recordedStrikes, saveClimb, type ClimbRec } from './climb';
import { postUrl } from './posts';
import { grantPrasad, prasadOf } from './prasad';
import { accrueUndefeated, attemptsToday, cardOf, countAttempt, loadTrial, refreshTop, saveTrial, statsOf, type TrialRec } from './trialstore';
import type { Deps } from './types';
import { fail } from './types';
import { K, TK, currentName, hnum, isRecord, jparse, seasonStart } from './util';
import { parseSubmit, strikesWithinRecorded, verifyRun } from './validate';

export const DRAFT_TTL_S = 2 * 86400;
export const LIST_MAX = 30;
export const DEFEND_MAX = 5;
const DRAFT_ID_RE = /^f\d{1,9}$/;

export const trialBoard = (id: string): BoardKeys => ({ lb: TK.lb(id), best: (uid) => TK.best(id, uid), falls: TK.falls(id) });

// ================================================================ forge: prove + publish

type Draft = { layout: unknown; forgerMs: number; at: number };

/**
 * Prove it: the creator's winning input log for an (unpublished) layout. The server
 * validates the layout against the creator's forger rank, re-simulates the run with
 * the same engine and only then stores a verified draft that can be published.
 */
export const proveTrial = async (deps: Deps, body: unknown): Promise<ProveResponse> => {
  const uid = deps.ctx.userId;
  if (!uid) return fail('Log in to Reddit to forge a Trial.');
  if (!isRecord(body)) return fail('bad request');
  const tier = tierFor(await prasadOf(deps, uid));
  const lay = validateLayout(body.layout, tier);
  if (!lay.ok) return fail(lay.reason);
  if (body.strikes !== undefined || body.ambush !== undefined || body.climbId !== undefined) return fail('A proof run must be a clean solo clear.');
  const parsed = parseSubmit({ day: 0, inputs: body.inputs, claimedTick: body.claimedTick, falls: body.falls, motes: body.motes });
  if (typeof parsed === 'string') return fail(parsed);
  const v = verifyRun(trialLevel(lay.layout), parsed, deps.simulate);
  if (!v.ok) return fail(`Not proven: ${v.reason}`);
  const seq = await deps.redis.incrBy(K.seq('draft'), 1);
  const draftId = `f${seq}`;
  const draft: Draft = { layout: lay.layout, forgerMs: v.ms, at: deps.now() };
  await deps.redis.set(TK.draft(uid, draftId), JSON.stringify(draft), { expiration: new Date(deps.now() + DRAFT_TTL_S * 1000) });
  return { ok: true, draftId, forgerMs: v.ms };
};

const loadDraft = async (deps: Deps, uid: string, draftId: string): Promise<Draft | null> => {
  if (!DRAFT_ID_RE.test(draftId)) return null;
  const j = jparse(await deps.redis.get(TK.draft(uid, draftId)));
  if (!isRecord(j) || typeof j.forgerMs !== 'number' || typeof j.at !== 'number') return null;
  return { layout: j.layout, forgerMs: j.forgerMs, at: j.at };
};

/** Publish a proven draft as a new Trial + its own Reddit post. Rate-limited per user per day. */
export const publishTrial = async (deps: Deps, body: unknown): Promise<PublishResponse> => {
  const uid = deps.ctx.userId;
  if (!uid) return fail('Log in to Reddit to publish a Trial.');
  if (!isRecord(body) || typeof body.draftId !== 'string') return fail('bad request');
  const draft = await loadDraft(deps, uid, body.draftId);
  if (!draft) return fail('Clear your Trial first: only a proven Trial can be published.');
  const lay = validateLayout(draft.layout);
  if (!lay.ok) return fail(lay.reason);
  const title = cleanTitle(body.title);
  if (!title.ok) return fail(title.reason);
  const taunt = cleanTaunt(body.taunt);
  if (!taunt.ok) return fail(taunt.reason);
  const subredditName = deps.ctx.subredditName;
  if (!subredditName) return fail('Open the game inside its subreddit to publish.');

  const now = deps.now();
  const rateKey = TK.publishDay(uid, utcDayIndex(now));
  const n = await deps.redis.incrBy(rateKey, 1);
  await deps.redis.expire(rateKey, 2 * 86400);
  if (n > PRASAD.publishPerDay) {
    await deps.redis.incrBy(rateKey, -1);
    return fail(`You can publish ${PRASAD.publishPerDay} Trials a day. The forge cools until tomorrow.`);
  }
  // one draft → one Trial (consume it before the slow post call so a double-tap can't publish twice)
  const claimed = await deps.redis.incrBy(`${TK.draft(uid, body.draftId)}:claim`, 1);
  await deps.redis.expire(`${TK.draft(uid, body.draftId)}:claim`, DRAFT_TTL_S);
  if (claimed !== 1) {
    await deps.redis.incrBy(rateKey, -1);
    return fail('This Trial is already being published.');
  }

  const creator = await currentName(deps);
  const id = `t${await deps.redis.incrBy(K.seq('trial'), 1)}`;
  const rec: TrialRec = {
    id,
    v: 1,
    layout: lay.layout,
    title: title.text,
    taunt: taunt.text,
    creatorUid: uid,
    creator,
    createdAt: now,
    forgerMs: draft.forgerMs,
    postId: null,
    status: 'live',
    featured: false,
  };
  let postId: string;
  try {
    const post = await deps.reddit.submitCustomPost({
      title: trialPostTitle(rec.title, creator),
      subredditName,
      entry: 'default',
      postData: { kind: 'trial', trialId: id },
      textFallback: {
        text: `A Trial of Lanka forged by u/${creator}. ${rec.taunt ? `"${rec.taunt}" ` : ''}Forger's mark: ${formatTime(Math.round((rec.forgerMs * 60) / 1000))}. Play it in the Reddit app or on new Reddit.`,
      },
    });
    postId = post.id;
  } catch (e) {
    console.error('trial post failed', e);
    await deps.redis.incrBy(rateKey, -1);
    await deps.redis.del(`${TK.draft(uid, body.draftId)}:claim`);
    return fail('Reddit could not create the post right now. Your proven Trial is kept: try Publish again.');
  }
  rec.postId = postId;
  await saveTrial(deps, rec);
  await deps.redis.set(TK.postTrial(postId), id);
  await deps.redis.zAdd(TK.newest, { member: id, score: now });
  await deps.redis.zAdd(TK.undefeated, { member: id, score: now });
  await deps.redis.zAdd(TK.top, { member: id, score: 0 });
  await deps.redis.zAdd(TK.userTrials(uid), { member: id, score: now });
  await deps.redis.del(TK.draft(uid, body.draftId));
  try {
    const c = await deps.reddit.submitComment({
      id: postId,
      text: `⚔ u/${creator} forged this Trial and cleared it in ${formatTime(Math.round((rec.forgerMs * 60) / 1000))}: the Forger's mark. Can you beat it? Post your time below 👇`,
      runAs: 'APP',
    });
    if (c.distinguish) await c.distinguish(true).catch(() => undefined);
  } catch (e) {
    console.error('trial comment failed', e);
  }
  return { ok: true, trialId: id, postId, url: postUrl(deps, postId), message: 'Your Trial is live! The vanara army has been challenged.' };
};

// ================================================================ read

export const trialCard = async (deps: Deps, rec: TrialRec): Promise<TrialCard> => cardOf(rec, await statsOf(deps, rec.id));

/** The Trial a post was created for (or null for chapter posts). */
export const trialForPost = async (deps: Deps, postId: string | undefined): Promise<TrialCard | null> => {
  if (!postId) return null;
  const id = await deps.redis.get(TK.postTrial(postId));
  if (!id) return null;
  const rec = await loadTrial(deps, id);
  return rec ? trialCard(deps, rec) : null;
};

const myStanding = async (deps: Deps, id: string, uid: string): Promise<TrialInfo['mine']> => {
  const b = await deps.redis.hGetAll(TK.best(id, uid));
  if (b.ms === undefined) return null;
  const [r, of] = await Promise.all([deps.redis.zRank(TK.lb(id), uid), deps.redis.zCard(TK.lb(id))]);
  return { ms: hnum(b, 'ms'), rank: (r ?? 0) + 1, of, beatMark: b.beatMark === '1' };
};

export const getTrial = async (deps: Deps, id: string): Promise<TrialResponse> => {
  const rec = await loadTrial(deps, id);
  if (!rec) return fail('That Trial does not exist.');
  await accrueUndefeated(deps, rec);
  const uid = deps.ctx.userId;
  const card = await trialCard(deps, rec);
  const topRows = await deps.redis.zRange(TK.lb(id), 0, 4, { by: 'rank' });
  const top = await boardEntries(deps, trialBoard(id), topRows, 1);
  const trial: TrialInfo = {
    ...card,
    layout: rec.layout,
    isCreator: uid === rec.creatorUid,
    removed: rec.status === 'removed',
    mine: uid ? await myStanding(deps, id, uid) : null,
    top,
  };
  return { ok: true, trial };
};

export const trialFalls = async (deps: Deps, id: string): Promise<FallsResponse> => fallsHeatAt(deps, TK.falls(id));

const cardsFor = async (deps: Deps, ids: string[], max = LIST_MAX): Promise<TrialCard[]> => {
  const out: TrialCard[] = [];
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) continue;
    seen.add(id);
    const rec = await loadTrial(deps, id);
    if (!rec || rec.status !== 'live') continue;
    out.push(await trialCard(deps, rec));
    if (out.length >= max) break;
  }
  return out;
};

const ids = async (deps: Deps, key: string, n = 60) => (await deps.redis.zRange(key, 0, n - 1, { by: 'rank', reverse: true })).map((m) => m.member);

export const isTab = (t: unknown): t is TrialTab => t === 'hot' || t === 'new' || t === 'top' || t === 'undefeated' || t === 'rivals';

/** The Trials hub: Hot, New, Top, Undefeated and "From the people you beat". */
export const listTrials = async (deps: Deps, tab: TrialTab): Promise<TrialListResponse> => {
  const uid = deps.ctx.userId;
  let list: string[] = [];
  switch (tab) {
    case 'new':
      list = await ids(deps, TK.newest);
      break;
    case 'top':
      list = await ids(deps, TK.top);
      break;
    case 'undefeated':
      list = await ids(deps, TK.undefeated);
      break;
    case 'hot': {
      const day = utcDayIndex(deps.now());
      const score = new Map<string, number>();
      for (const [d, w] of [[day, 1], [day - 1, 0.5]] as const) {
        for (const m of await deps.redis.zRange(TK.hot(d), 0, 59, { by: 'rank', reverse: true })) score.set(m.member, (score.get(m.member) ?? 0) + m.score * w);
      }
      const hot = [...score.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
      // featured Trials first, then the busiest; quiet days fall back to the newest
      list = [...(await ids(deps, TK.featured, 5)), ...hot, ...(await ids(deps, TK.newest))];
      break;
    }
    case 'rivals': {
      if (!uid) break;
      const rivals = await ids(deps, TK.rivals(uid), 20);
      const mine = new Set(await ids(deps, TK.userTrials(uid), 100));
      const pool: { id: string; at: number }[] = [];
      for (const r of rivals) {
        for (const m of await deps.redis.zRange(TK.userTrials(r), 0, 2, { by: 'rank', reverse: true })) if (!mine.has(m.member)) pool.push({ id: m.member, at: m.score });
      }
      list = pool.sort((a, b) => b.at - a.at).map((p) => p.id);
      break;
    }
  }
  return { ok: true, tab, trials: await cardsFor(deps, list) };
};

// ================================================================ forger profile, My Trials, defend

export const forgerProfile = async (deps: Deps, uid: string | undefined): Promise<ForgerProfile> => {
  const prasad = uid ? await prasadOf(deps, uid) : 0;
  const tier = tierFor(prasad);
  const next = nextTier(prasad);
  const publishedToday = uid ? Number((await deps.redis.get(TK.publishDay(uid, utcDayIndex(deps.now())))) ?? '0') || 0 : 0;
  return {
    prasad,
    tier: tier.name,
    nextTier: next?.name ?? null,
    nextAt: next?.min ?? null,
    maxPieces: tier.maxPieces,
    maxFoes: tier.maxFoes,
    maxHeight: tier.maxHeight,
    kinds: [...tier.kinds],
    publishedToday,
    publishLimit: PRASAD.publishPerDay,
  };
};

/** Live attempts on my Trials that I can join as the guardian. */
export const defendAlerts = async (deps: Deps): Promise<DefendAlert[]> => {
  const uid = deps.ctx.userId;
  if (!uid) return [];
  const now = deps.now();
  const out: DefendAlert[] = [];
  for (const id of await ids(deps, TK.userTrials(uid), 20)) {
    await deps.redis.zRemRangeByScore(TK.climbs(id), 0, now - CLIMB_TTL_S * 1000);
    const rows = await deps.redis.zRange(TK.climbs(id), 0, 9, { by: 'rank', reverse: true });
    if (rows.length === 0) continue;
    const rec = await loadTrial(deps, id);
    if (!rec || rec.status !== 'live') continue;
    for (const row of rows) {
      const c = await loadClimb(deps, row.member);
      if (!c || c.trialId !== id || c.uid === uid || !isOpen(c, now)) continue;
      out.push({ climbId: c.id, trialId: id, title: rec.title, challenger: c.name, startedAt: c.startedAt });
      if (out.length >= DEFEND_MAX) return out;
    }
  }
  return out;
};

export const forgeMe = async (deps: Deps): Promise<ForgeMeResponse> => {
  const uid = deps.ctx.userId;
  const trials: MyTrial[] = [];
  if (uid) {
    for (const id of await ids(deps, TK.userTrials(uid), 20)) {
      const rec = await loadTrial(deps, id);
      if (!rec) continue;
      await accrueUndefeated(deps, rec);
      const st = await statsOf(deps, id);
      trials.push({ ...cardOf(rec, st), earned: st.earned, todayAttempts: await attemptsToday(deps, id), removed: rec.status === 'removed' });
    }
  }
  // the profile is read after accruals so the balance is current
  return { ok: true, profile: await forgerProfile(deps, uid), trials, defend: await defendAlerts(deps) };
};

// ================================================================ play

/** A challenger starts a run: opens it for the forger to defend (unless they climb in peace). */
export const startTrialClimb = async (deps: Deps, id: string, body: unknown): Promise<TrialStartResponse> => {
  const uid = deps.ctx.userId;
  if (!uid) return fail('Log in to Reddit to take the Trial.');
  const rec = await loadTrial(deps, id);
  if (!rec || rec.status !== 'live') return fail('That Trial is no longer open.');
  const peace = isRecord(body) && body.peace === true;
  const seq = await deps.redis.incrBy(K.seq('climb'), 1);
  const climbId = `${id}_${seq}`;
  const c: ClimbRec = { id: climbId, day: 0, uid, name: await currentName(deps), startedAt: deps.now(), peace, trialId: id };
  await saveClimb(deps, c);
  if (!peace && uid !== rec.creatorUid) {
    await deps.redis.zAdd(TK.climbs(id), { member: climbId, score: c.startedAt });
    await deps.redis.expire(TK.climbs(id), 3600);
  }
  return { ok: true, climbId, channel: climbChannel(climbId) };
};

/** A verified Trial run: its own board, counters, heat-map and Prasad, nothing daily. */
export const submitTrialRun = async (deps: Deps, id: string, body: unknown): Promise<TrialSubmitResponse> => {
  const uid = deps.ctx.userId;
  if (!uid) return fail('Log in to Reddit to save your time.');
  const trial = await loadTrial(deps, id);
  if (!trial) return fail('That Trial does not exist.');
  if (trial.status !== 'live') return fail('This Trial was removed by the moderators.');
  const parsed = parseSubmit(isRecord(body) ? { ...body, day: 0 } : body);
  if (typeof parsed === 'string') return fail(parsed);
  if (parsed.ambush.length > 0) return fail('Ambush traps do not exist in Trials.');

  // ---- live defender claims
  let climb: ClimbRec | null = parsed.climbId ? await loadClimb(deps, parsed.climbId) : null;
  if (climb && (climb.uid !== uid || climb.trialId !== id)) climb = null;
  const defender = climb?.invaderUid;
  if (parsed.strikes.length > 0) {
    if (!climb || !defender) return fail('Strikes require a live defender.');
    if (!strikesWithinRecorded(parsed.strikes, await recordedStrikes(deps, climb.id))) return fail('Run could not be verified (strikes).');
  }

  // ---- re-simulate (exactly like a daily chapter)
  const v = verifyRun(trialLevel(trial.layout, trial.title), parsed, deps.simulate);
  if (!v.ok) return fail(v.reason);
  const { result, ms } = v;
  const { falls, motes } = result;
  const keys = trialBoard(id);
  const isCreator = uid === trial.creatorUid;
  const now = deps.now();
  const day = utcDayIndex(now);

  if (isCreator) {
    // the forger's own runs never count, earn or rank
    const of = await deps.redis.zCard(keys.lb);
    const top3 = await boardEntries(deps, keys, await deps.redis.zRange(keys.lb, 0, 2, { by: 'rank' }), 1);
    return {
      ok: true, ms, falls, motes, rank: null, of, percentile: 0, newBest: false, bestMs: ms, forgerMs: trial.forgerMs,
      beatMark: false, firstClear: false, conqueror: false, isCreator: true, prasad: 0, prasadTotal: await prasadOf(deps, uid), top3, neighbors: [],
    };
  }

  await countAttempt(deps, trial, uid);
  await addFalls(deps, keys.falls, result.fallYs);
  const name = await currentName(deps);
  let prasad = 0;
  const give = async (pts: number) => {
    prasad += await grantPrasad(deps, uid, 'player', pts);
  };

  // ---- personal best / board
  const prev = await deps.redis.hGetAll(keys.best(uid));
  const firstClear = prev.ms === undefined;
  const score = scoreOf(ms, falls);
  const prevScore = firstClear ? Infinity : scoreOf(hnum(prev, 'ms'), hnum(prev, 'falls'));
  const newBest = score < prevScore;
  if (newBest) {
    await deps.redis.hSet(keys.best(uid), {
      ms: String(ms), falls: String(falls), motes: String(motes), tick: String(result.finishTick), at: String(now), name, invaded: defender ? '1' : '0',
    });
    await deps.redis.zAdd(keys.lb, { member: uid, score });
    await deps.redis.set(TK.run(id, uid), JSON.stringify({ name, inputs: parsed.inputs, strikes: parsed.strikes, ms, falls, motes }));
  }

  // ---- clears + rewards
  let conqueror = false;
  // one clear reward per player per Trial per day (the first clear's day included)
  const clearedToday = (await deps.redis.incrBy(TK.clearDay(id, uid, day), 1)) > 1;
  await deps.redis.expire(TK.clearDay(id, uid, day), 2 * 86400);
  if (firstClear) {
    await accrueUndefeated(deps, trial); // pay the undefeated days before the streak breaks
    const clears = await deps.redis.hIncrBy(TK.stats(id), 'clears', 1);
    await deps.redis.zAdd(TK.clearers(id), { member: uid, score: now });
    conqueror = clears === 1;
    if (conqueror) await deps.redis.zRem(TK.undefeated, [id]);
    await give(PRASAD.playerFirstClear + (conqueror ? PRASAD.playerConqueror : 0));
    const g = await grantPrasad(deps, trial.creatorUid, 'creator', PRASAD.creatorPerClear);
    if (g > 0) await deps.redis.hIncrBy(TK.stats(id), 'earned', g);
  } else if (!clearedToday) {
    await give(PRASAD.playerRepeatClear);
  }
  const beatMark = ms < trial.forgerMs;
  if (beatMark && prev.beatMark !== '1') {
    await deps.redis.hSet(keys.best(uid), { beatMark: '1' });
    await give(PRASAD.playerBeatMark);
  }
  if (defender) {
    await give(PRASAD.playerSurvivedGuardian);
    if (falls > 0 && defender === trial.creatorUid) await grantPrasad(deps, defender, 'defender', falls * PRASAD.defenderPerFall);
  }

  // ---- board stats + discovery
  const top0 = (await deps.redis.zRange(keys.lb, 0, 0, { by: 'rank' }))[0];
  if (top0 && top0.member === uid && newBest) await deps.redis.hSet(TK.stats(id), { bestMs: String(ms), bestName: name });
  await refreshTop(deps, id);
  const rank0 = (await deps.redis.zRank(keys.lb, uid)) ?? 0;
  const of = await deps.redis.zCard(keys.lb);
  const rank = rank0 + 1;
  const top3 = await boardEntries(deps, keys, await deps.redis.zRange(keys.lb, 0, 2, { by: 'rank' }), 1);
  const lo = Math.max(0, rank0 - 2);
  const near = await boardEntries(deps, keys, await deps.redis.zRange(keys.lb, lo, rank0 + 2, { by: 'rank' }), lo + 1);
  const neighbors: LbEntry[] = near.filter((e) => e.rank !== rank);
  // "From the people you beat": the forger, and whoever you just passed on this board
  await deps.redis.zAdd(TK.rivals(uid), { member: trial.creatorUid, score: now });
  for (const row of await deps.redis.zRange(keys.lb, rank0 + 1, rank0 + 2, { by: 'rank' })) await deps.redis.zAdd(TK.rivals(uid), { member: row.member, score: now });

  return {
    ok: true,
    ms,
    falls,
    motes,
    rank,
    of,
    percentile: percentileOf(rank, of),
    newBest,
    bestMs: newBest ? ms : hnum(prev, 'ms'),
    forgerMs: trial.forgerMs,
    beatMark,
    firstClear,
    conqueror,
    isCreator: false,
    prasad,
    prasadTotal: await prasadOf(deps, uid),
    top3,
    neighbors,
  };
};

// ================================================================ moderation + Trial of the Day

const trialOfPost = async (deps: Deps): Promise<TrialRec | null> => {
  const postId = deps.ctx.postId;
  if (!postId) return null;
  const id = await deps.redis.get(TK.postTrial(postId));
  return id ? loadTrial(deps, id) : null;
};

export const modRemoveTrial = async (deps: Deps): Promise<{ ok: boolean; message: string }> => {
  const rec = await trialOfPost(deps);
  if (!rec) return { ok: false, message: 'This post is not a Trial.' };
  await saveTrial(deps, { ...rec, status: 'removed', featured: false });
  for (const key of [TK.newest, TK.top, TK.undefeated, TK.featured]) await deps.redis.zRem(key, [rec.id]);
  try {
    if (deps.ctx.postId) await deps.reddit.removePost(deps.ctx.postId);
  } catch (e) {
    console.error('remove post failed', e);
  }
  return { ok: true, message: `Trial "${rec.title}" removed.` };
};

export const modFeatureTrial = async (deps: Deps): Promise<{ ok: boolean; message: string }> => {
  const rec = await trialOfPost(deps);
  if (!rec) return { ok: false, message: 'This post is not a Trial.' };
  if (rec.status !== 'live') return { ok: false, message: 'This Trial was removed.' };
  const featured = !rec.featured;
  await saveTrial(deps, { ...rec, featured });
  if (featured) await deps.redis.zAdd(TK.featured, { member: rec.id, score: deps.now() });
  else await deps.redis.zRem(TK.featured, [rec.id]);
  return { ok: true, message: featured ? `Trial "${rec.title}" is featured.` : `Trial "${rec.title}" is no longer featured.` };
};

/** Has the 30-day story season ended? */
export const seasonOver = async (deps: Deps): Promise<boolean> => {
  const start = parseDate(await seasonStart(deps));
  return utcDayIndex(deps.now()) - utcDayIndex(start) + 1 > SEASON_DAYS;
};

/**
 * After the season: one "Trial of the Day" post a day, the best new (or featured)
 * Trial not yet crowned. Keeps the subreddit alive once the story has ended.
 */
export const postTrialOfTheDay = async (deps: Deps, force = false): Promise<{ posted: boolean; trialId?: string; postId?: string; reason?: string }> => {
  if (!force && !(await seasonOver(deps))) return { posted: false, reason: 'season still running' };
  const day = utcDayIndex(deps.now());
  const already = await deps.redis.get(TK.totd(day));
  if (already) return { posted: false, reason: 'already posted today', trialId: already };
  const used = new Set((await deps.redis.zRange(TK.totdUsed, 0, -1, { by: 'rank' })).map((m) => m.member));
  const weekAgo = deps.now() - 7 * 86_400_000;
  const featured = await ids(deps, TK.featured, 10);
  const fresh = (await deps.redis.zRange(TK.newest, 0, 99, { by: 'rank', reverse: true })).filter((m) => m.score >= weekAgo).map((m) => m.member);
  let pick: TrialRec | null = null;
  let best = -1;
  for (const id of [...featured, ...fresh]) {
    if (used.has(id)) continue;
    const rec = await loadTrial(deps, id);
    if (!rec || rec.status !== 'live') continue;
    const st = await statsOf(deps, id);
    const score = (rec.featured ? 1e6 : 0) + st.clears * 3 + st.attempts;
    if (score > best) {
      best = score;
      pick = rec;
    }
  }
  if (!pick) return { posted: false, reason: 'no new Trials' };
  const subredditName = deps.ctx.subredditName;
  if (!subredditName) throw new Error('no subreddit in context');
  const lock = await deps.redis.incrBy(`${TK.totd(day)}:lock`, 1);
  await deps.redis.expire(`${TK.totd(day)}:lock`, 120);
  if (lock !== 1) return { posted: false, reason: 'already posting' };
  const post = await deps.reddit.submitCustomPost({
    title: `🏆 Trial of the Day: ${pick.title} by u/${pick.creator}`,
    subredditName,
    entry: 'default',
    postData: { kind: 'trial', trialId: pick.id },
    textFallback: { text: `Today's Trial of Lanka, forged by u/${pick.creator}. Play it in the Reddit app or on new Reddit.` },
  });
  await deps.redis.set(TK.postTrial(post.id), pick.id);
  await deps.redis.set(TK.totd(day), pick.id);
  await deps.redis.zAdd(TK.totdUsed, { member: pick.id, score: day });
  return { posted: true, trialId: pick.id, postId: post.id };
};

