// Cinematic video beats: when a chapter's beat has a motion video
// (public/cine/dayNN_{pre|post}.mp4, narration + music baked in), the story
// player shows it full-screen with timed subtitles. Anything that goes wrong
// (or reduced motion / data saver) falls back to the photo panels: the same
// film's keyframe stills with a gentle Ken Burns drift.
import './cine.css';
import { chapter } from '../../../shared/story';
import { CINE_CUES, STILLS } from './cine-data';

const beat = (day: number, phase: 'pre' | 'post') => `day${String(day).padStart(2, '0')}_${phase}`;

/** Videos that actually ship in public/cine/ (unlisted beats are never requested). */
export const CINE_FILES: ReadonlySet<string> = new Set<string>(Object.keys(CINE_CUES).map((k) => `${k}.mp4`));

export { CINE_CUES };

/** the beat's keyframe stills (photo panels), in film order; empty when it has none */
export const stillsFor = (day: number, phase: 'pre' | 'post'): string[] => {
  const name = beat(day, phase);
  const n = STILLS[name] ?? 0;
  return Array.from({ length: n }, (_, k) => `/cine/stills/${name}_${k}.jpg`);
};

export type CineOpts = { day: number; phase: 'pre' | 'post'; lines: string[]; muted: boolean };
export type CineAsset = { video: string; poster: string; cues: readonly (readonly [number, string])[] };

/** the chapter beat's video, or null when it has none */
export const cineFor = (day: number, phase: 'pre' | 'post'): CineAsset | null => {
  const name = beat(day, phase);
  if (!CINE_FILES.has(`${name}.mp4`)) return null;
  return { video: `/cine/${name}.mp4`, poster: `/cine/${name}.jpg`, cues: CINE_CUES[name] ?? [] };
};

/** reduced motion or a data-saver connection: keep to the painted panels */
export const cineAllowed = (reducedMotion: boolean): boolean => {
  if (reducedMotion) return false;
  try {
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (nav.connection?.saveData) return false;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    if (matchMedia('(prefers-reduced-data: reduce)').matches) return false;
  } catch {
    /* no matchMedia: allow */
  }
  return typeof document.createElement('video').canPlayType === 'function';
};

/** evenly spaced cues from the story lines when a video has no table */
const autoCues = (lines: string[], dur: number): (readonly [number, string])[] => {
  const ls = lines.filter((l) => l.trim());
  const span = Number.isFinite(dur) && dur > 0 ? dur : 12;
  return ls.map((l, i) => [0.3 + (i * (span - 1)) / Math.max(1, ls.length), l] as const);
};

const mk = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent?: HTMLElement) => {
  const e = document.createElement(tag);
  e.className = cls;
  if (parent) parent.appendChild(e);
  return e;
};

/**
 * Play a beat's video over `root`. Resolves 'done' when it ends or is skipped,
 * 'failed' when it could not start (or broke) so the caller can show the panels.
 */
export function playCine(root: HTMLElement, asset: CineAsset, opts: CineOpts): Promise<'done' | 'failed'> {
  return new Promise((resolve) => {
    if (getComputedStyle(root).position === 'static') root.style.position = 'relative';
    const ov = mk('div', 'hc-cine', root);
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-label', 'Story video');
    // a blurred still behind the frame fills the letterbox on wide screens
    const back = mk('div', 'hc-back', ov);
    back.style.backgroundImage = `url("${asset.poster}")`;
    const v = mk('video', 'hc-video', ov);
    v.setAttribute('playsinline', '');
    v.setAttribute('webkit-playsinline', '');
    v.playsInline = true;
    v.preload = 'metadata';
    v.poster = asset.poster;
    v.disablePictureInPicture = true;
    v.setAttribute('disableremoteplayback', '');
    v.controls = false;
    const shade = mk('div', 'hc-shade', ov);
    shade.setAttribute('aria-hidden', 'true');
    const label = mk('div', 'hc-label', ov);
    label.textContent = `Day ${opts.day} · ${chapter(opts.day).title}`;
    const subs = mk('div', 'hc-subs', ov);
    subs.setAttribute('aria-live', 'polite');
    const skip = mk('button', 'hs-skip hc-skip', ov);
    skip.type = 'button';
    skip.innerHTML = 'Skip <span aria-hidden="true">›</span>';
    skip.setAttribute('aria-label', 'Skip story');
    const chip = mk('button', 'hc-sound', ov);
    chip.type = 'button';
    chip.innerHTML = '<span aria-hidden="true">🔊</span> Tap for sound';
    chip.hidden = true;

    let done = false;
    let started = false;
    let cue = -1;
    let cues = asset.cues.length ? asset.cues : autoCues(opts.lines, NaN);
    // a film that has not started within 7 s gives way to the painted panels
    const watchdog = setTimeout(() => end('failed'), 7000);
    let stall: ReturnType<typeof setTimeout> | undefined;

    const end = (how: 'done' | 'failed') => {
      if (done) return;
      done = true;
      clearTimeout(watchdog);
      if (stall) clearTimeout(stall);
      window.removeEventListener('keydown', onKey);
      try {
        v.pause();
        v.removeAttribute('src');
        v.load();
      } catch {
        /* ignore */
      }
      ov.classList.add('hc-out');
      setTimeout(() => {
        ov.remove();
        resolve(how);
      }, how === 'failed' ? 0 : 360);
    };

    const showCue = (i: number) => {
      if (i === cue) return;
      cue = i;
      for (const old of Array.from(subs.children)) {
        old.classList.remove('on');
        setTimeout(() => old.remove(), 700);
      }
      const text = cues[i]?.[1];
      if (!text) return;
      const p = mk('p', 'hc-sub', subs);
      p.textContent = text;
      requestAnimationFrame(() => requestAnimationFrame(() => p.classList.add('on')));
    };
    const tick = () => {
      if (done) return;
      const t = v.currentTime;
      let i = -1;
      for (let k = 0; k < cues.length; k++) if (t >= cues[k]![0]) i = k;
      showCue(i);
      if (!v.paused) requestAnimationFrame(tick);
    };

    const setMuted = (m: boolean) => {
      v.muted = m;
      v.defaultMuted = m;
      if (m) v.setAttribute('muted', '');
      else v.removeAttribute('muted');
      chip.hidden = !m;
    };
    const unmute = () => {
      setMuted(false);
      void v.play().catch(() => setMuted(true));
    };

    // start with sound when the player tapped LEAP (a user gesture) and has
    // sound on; browsers that refuse get a muted start and a "Tap for sound" chip
    const start = async () => {
      setMuted(opts.muted);
      try {
        await v.play();
      } catch {
        if (done) return;
        setMuted(true);
        try {
          await v.play();
        } catch {
          end('failed');
        }
      }
    };

    v.addEventListener('loadedmetadata', () => {
      if (!asset.cues.length) cues = autoCues(opts.lines, v.duration);
    });
    v.addEventListener('playing', () => {
      started = true;
      clearTimeout(watchdog);
      if (stall) clearTimeout(stall);
      ov.classList.add('hc-in');
      requestAnimationFrame(tick);
    });
    v.addEventListener('waiting', () => {
      if (stall) clearTimeout(stall);
      stall = setTimeout(() => end(started ? 'done' : 'failed'), 9000);
    });
    v.addEventListener('ended', () => end('done'));
    v.addEventListener('error', () => end(started && v.currentTime > v.duration - 1.5 ? 'done' : 'failed'));

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        end('done');
      }
    };
    window.addEventListener('keydown', onKey);
    skip.addEventListener('click', (e) => {
      e.stopPropagation();
      end('done');
    });
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      unmute();
    });
    // any tap on the film turns the sound on (iOS needs a gesture for audio)
    ov.addEventListener('click', () => {
      if (v.muted) unmute();
    });

    v.src = asset.video;
    // the first frame shows while it buffers (poster), then the film fades up
    requestAnimationFrame(() => ov.classList.add('hc-show'));
    void start();
  });
}
