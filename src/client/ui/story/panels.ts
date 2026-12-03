// Story panels (spec §4.0 #1–#2): the fallback when a beat's film cannot play
// (reduced motion, data saver, a failed load). A full-screen overlay plays the
// chapter's pre/post lines over the film's photoreal keyframe stills with a
// Ken Burns drift and crossfades, optional narrator voice, tap / auto-advance
// and an always-visible Skip. The painted Pattachitra scenes remain only as a
// last resort for a beat that ships no stills.
import { cineAllowed, cineFor, playCine, stillsFor } from './cine';
import { voiceFile } from './voice';
import '../tokens.css';
import './story.css';
import { chapter } from '../../../shared/story';
import { C, rng, smooth, type Pt } from './art/core';
import { borderStripUri } from './art/frame';
import { paintChapterArt, paintPanel, paintPanelFor, type Phase } from './scenes';

export { paintChapterArt, paintPanel };

export type StoryOpts = { day: number; phase: Phase; lines: string[]; recap?: string; muted: boolean; reducedMotion: boolean };

type Item = { kind: 'recap'; text: string } | { kind: 'line'; text: string; index: number };

const AUTO_MS = 4000;
const VOICE_CAP_MS = 12000;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent?: HTMLElement) => {
  const e = document.createElement(tag);
  e.className = cls;
  if (parent) parent.appendChild(e);
  return e;
};

/** ink-wash blot: an irregular splash with spatter drops */
const inkBlot = (seed: number) => {
  const r = rng(seed);
  const core: Pt[] = [];
  const halo: Pt[] = [];
  const count = 16;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const rad = 38 + r() * 10 + (i % 4 === 0 ? r() * 7 : 0);
    core.push([50 + Math.cos(a) * rad, 50 + Math.sin(a) * rad]);
    const hr = rad + 4 + r() * 6;
    halo.push([50 + Math.cos(a + 0.1) * hr, 50 + Math.sin(a + 0.1) * hr]);
  }
  let drops = '';
  for (let i = 0; i < 10; i++) {
    const a = r() * Math.PI * 2;
    const rad = 52 + r() * 14;
    drops += `<circle cx="${(50 + Math.cos(a) * rad).toFixed(1)}" cy="${(50 + Math.sin(a) * rad).toFixed(1)}" r="${(0.8 + r() * 2.6).toFixed(1)}"/>`;
  }
  return (
    `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">` +
    `<path d="${smooth(halo, true)}" fill="${C.indigo}" opacity="0.5"/>` +
    `<g fill="${C.ink}"><path d="${smooth(core, true)}"/>${drops}</g></svg>`
  );
};


/** A beat with a motion video plays it; otherwise (or if it fails) the painted panels. */
export async function playStory(root: HTMLElement, opts: StoryOpts): Promise<void> {
  const film = cineFor(opts.day, opts.phase);
  if (film && cineAllowed(opts.reducedMotion)) {
    const how = await playCine(root, film, { day: opts.day, phase: opts.phase, lines: opts.lines, muted: opts.muted });
    if (how === 'done') return;
  }
  return playPanels(root, opts);
}

function playPanels(root: HTMLElement, opts: StoryOpts): Promise<void> {
  const items: Item[] = [];
  if (opts.recap) items.push({ kind: 'recap', text: opts.recap });
  opts.lines.forEach((text, index) => {
    if (text.trim()) items.push({ kind: 'line', text, index });
  });
  if (!items.length) return Promise.resolve();

  return new Promise<void>((resolve) => {
    const reduced = opts.reducedMotion;
    const photos = stillsFor(opts.day, opts.phase);
    const recapPhotos = opts.recap ? stillsFor(Math.max(1, opts.day - 1), 'post') : [];
    const photo = photos.length > 0;
    const lineCount = Math.max(1, opts.lines.length);
    // the still for an item: lines map across the beat's stills in film order
    const photoFor = (it: Item): string | undefined =>
      it.kind === 'recap'
        ? (recapPhotos[recapPhotos.length - 1] ?? photos[0])
        : photos[Math.min(photos.length - 1, Math.floor((it.index * photos.length) / lineCount))];
    // warm the cache so each crossfade lands on a decoded frame
    for (const src of [...recapPhotos.slice(-1), ...photos]) {
      const im = new Image();
      im.decoding = 'async';
      im.src = src;
    }
    if (getComputedStyle(root).position === 'static') root.style.position = 'relative';
    const ov = el('div', `hs-story${photo ? ' hs-photos' : ''}${reduced ? ' hs-reduced hl-still' : ''}`, root);
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-label', 'Story');
    ov.style.setProperty('--hs-border', borderStripUri(12));
    const stage = el('div', 'hs-stage', ov);
    const wash = el('div', 'hs-wash', ov);
    const ch = chapter(opts.day);
    const label = el('div', 'hs-label', ov);
    label.textContent = `Day ${opts.day} · ${ch.title}`;
    const skip = el('button', 'hs-skip', ov);
    skip.type = 'button';
    skip.innerHTML = 'Skip <span aria-hidden="true">›</span>';
    skip.setAttribute('aria-label', 'Skip story');
    const strip = el('div', 'hs-strip', ov);
    const line = el('p', 'hs-line', strip);
    line.setAttribute('aria-live', 'polite');
    const foot = el('div', 'hs-foot', strip);
    const dots = el('div', 'hs-dots', foot);
    const hint = el('span', 'hs-hint', foot);
    hint.textContent = 'tap to continue';
    const dotEls = items.map(() => el('i', 'hs-dot', dots));

    let cur = -1;
    let done = false;
    let shownAt = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let capTimer: ReturnType<typeof setTimeout> | undefined;
    let audio: HTMLAudioElement | null = null;
    let voiceLive = false;

    const stopVoice = () => {
      voiceLive = false;
      if (!audio) return;
      try {
        audio.onended = null;
        audio.onerror = null;
        audio.pause();
      } catch {
        /* ignore */
      }
      audio = null;
    };

    const clearTimers = () => {
      if (timer) clearTimeout(timer);
      if (capTimer) clearTimeout(capTimer);
      timer = capTimer = undefined;
    };

    const finish = () => {
      if (done) return;
      done = true;
      clearTimers();
      stopVoice();
      window.removeEventListener('keydown', onKey);
      ov.classList.add('hs-out');
      setTimeout(
        () => {
          ov.remove();
          resolve();
        },
        reduced ? 120 : 380,
      );
    };

    // an animated panel asks to be held until its action has played
    let holdMs = AUTO_MS;
    const scheduleAuto = () => {
      clearTimers();
      timer = setTimeout(() => {
        if (voiceLive) {
          // let the narrator finish the line, but never hang
          capTimer = setTimeout(next, Math.max(0, VOICE_CAP_MS - holdMs));
          return;
        }
        next();
      }, holdMs);
    };

    const playVoice = (it: Item) => {
      stopVoice();
      if (opts.muted || it.kind !== 'line') return;
      const src = voiceFile(opts.day, opts.phase, it.index + 1);
      if (!src) return;
      try {
        const a = new Audio(src);
        a.preload = 'auto';
        audio = a;
        voiceLive = true;
        a.onended = () => {
          if (audio !== a) return;
          voiceLive = false;
          if (Date.now() - shownAt >= holdMs) {
            clearTimers();
            timer = setTimeout(next, 600);
          }
        };
        a.onerror = () => {
          if (audio === a) voiceLive = false;
        };
        const p = a.play();
        if (p && typeof p.catch === 'function')
          p.catch(() => {
            if (audio === a) voiceLive = false;
          });
      } catch {
        voiceLive = false;
      }
    };

    const paint = (it: Item) => {
      const w = Math.max(1, ov.clientWidth || root.clientWidth || window.innerWidth);
      const h = Math.max(1, ov.clientHeight || root.clientHeight || window.innerHeight);
      const stripH = strip.offsetHeight || h * 0.26;
      const anchor = Math.max(0.55, Math.min(0.86, 1 - (stripH / h) * 0.82));
      if (it.kind === 'recap') return paintPanelFor(Math.max(1, opts.day - 1), 'post', 9, w, h, anchor);
      return paintPanelFor(opts.day, opts.phase, it.index, w, h, anchor);
    };

    const show = (i: number) => {
      const it = items[i];
      if (!it) return finish();
      cur = i;
      shownAt = Date.now();
      const scene = el('div', `hs-scene kb${i % 3}${it.kind === 'recap' ? ' hs-sepia' : ''}`);
      const src = photo ? photoFor(it) : undefined;
      if (src) {
        const img = el('img', 'hs-photo', scene);
        img.alt = '';
        img.decoding = 'async';
        img.draggable = false;
        img.src = src;
        scene.style.setProperty('--hs-src', `url("${src}")`);
      } else {
        scene.innerHTML = paint(it);
      }
      const want = Number(scene.querySelector('svg')?.getAttribute('data-hold'));
      holdMs = !reduced && want > AUTO_MS ? Math.min(12000, want) : AUTO_MS;
      const prev = Array.from(stage.children);
      stage.appendChild(scene);
      // clean old scenes after the wash has covered them
      setTimeout(() => prev.forEach((p) => p.remove()), reduced ? 400 : 900);
      if (!reduced && i > 0) {
        scene.classList.add('hs-enter');
      }
      line.textContent = it.text;
      line.classList.toggle('hs-recap', it.kind === 'recap');
      line.classList.remove('hs-reveal');
      void line.offsetWidth;
      line.classList.add('hs-reveal');
      dotEls.forEach((d, k) => d.classList.toggle('on', k <= i));
      hint.classList.toggle('show', i === 0);
      playVoice(it);
      scheduleAuto();
    };

    const washTo = (i: number) => {
      // photos crossfade (hs-enter); the ink wash belongs to the painted scenes
      if (reduced || photo) return show(i);
      wash.innerHTML = inkBlot(i * 7 + opts.day);
      wash.classList.remove('go');
      void wash.offsetWidth;
      wash.classList.add('go');
      setTimeout(() => {
        if (!done) show(i);
      }, 360);
    };

    function next() {
      if (done) return;
      if (cur + 1 >= items.length) return finish();
      clearTimers();
      stopVoice();
      washTo(cur + 1);
    }

    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        finish();
      } else if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
        e.preventDefault();
        if (Date.now() - shownAt > 250) next();
      }
    }

    ov.addEventListener('pointerup', (e) => {
      if ((e.target as HTMLElement | null)?.closest('.hs-skip')) return;
      if (Date.now() - shownAt < 300) return;
      next();
    });
    skip.addEventListener('click', (e) => {
      e.stopPropagation();
      finish();
    });
    skip.addEventListener('pointerup', (e) => e.stopPropagation());
    window.addEventListener('keydown', onKey);

    // first paint after layout so the strip height is known
    requestAnimationFrame(() => {
      ov.classList.add('hs-in');
      show(0);
    });
  });
}
