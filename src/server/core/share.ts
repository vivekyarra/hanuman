import { formatTime } from '../../shared/sim/engine';
import { chapter } from '../../shared/story';
import type { Medal, SimpleResponse } from '../../shared/api';
import type { Deps } from './types';
import { fail } from './types';
import { myBestFor, profileOf } from './board';
import { K, isInt, isRecord, levelFor } from './util';

const MEDAL_EMOJI: Record<Medal, string> = { gold: '🥇', silver: '🥈', bronze: '🥉' };

/** The spoiler-free share line (spec 7.5). `ms` is milliseconds as produced by ticksToMs. */
export const shareLine = (day: number, ms: number, falls: number, motes: number, streak: number, medal: Medal): string => {
  const time = formatTime(Math.round((ms * 60) / 1000));
  const parts = [
    `🐒 Day ${day} · ${chapter(day).title} — ${time} ${MEDAL_EMOJI[medal]}`,
    `${falls} fall${falls === 1 ? '' : 's'}`,
    `${motes} mote${motes === 1 ? '' : 's'}`,
  ];
  if (streak >= 2) parts.push(`🔥 streak ${streak}`);
  parts.push('#HanumanLeap');
  return parts.join(' · ');
};

export const share = async (deps: Deps, body: unknown): Promise<SimpleResponse> => {
  const uid = deps.ctx.userId;
  if (!uid) return fail('Log in to Reddit to share.');
  const postId = deps.ctx.postId;
  if (!postId) return fail('Open a Hanuman post to share your time.');
  if (!isRecord(body) || !isInt(body.day) || !levelFor(body.day)) return fail('bad request');
  // never trust client-supplied numbers: the line is built from the verified best
  const best = await myBestFor(deps, uid, body.day);
  if (!best) return fail('Finish the chapter first, then share.');
  const prof = await profileOf(deps, uid);
  const text = shareLine(body.day, best.ms, best.falls, best.motes, prof.streak, best.medal);
  try {
    await deps.reddit.submitComment({ id: postId, text, runAs: 'USER' });
    return { ok: true, message: 'Shared to the comments!' };
  } catch (e) {
    console.error('share failed', e);
    return fail('Could not post your comment right now. You can paste it yourself:\n' + text);
  }
};

export const subscribe = async (deps: Deps): Promise<SimpleResponse> => {
  const uid = deps.ctx.userId;
  if (!uid) return fail('Log in to Reddit to join the community.');
  try {
    await deps.reddit.subscribeToCurrentSubreddit();
    await deps.redis.set(K.subscribed(uid), '1');
    return { ok: true, message: 'Welcome to the army!' };
  } catch (e) {
    console.error('subscribe failed', e);
    return fail('Could not subscribe right now. Please try again.');
  }
};

