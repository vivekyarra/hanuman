// Safe access to the story-panel painter (ui/story/panels.ts) with a painted
// fallback, so the shell never shows an empty frame.
import { chapter } from '../../shared/story';
import { C, emblemSvg, mandala } from './art';
import { cineFor } from './story/cine';
import { paintChapterArt, playStory } from './story/panels';

const fallbackArt = (day: number) => {
  const ch = chapter(day);
  return `<svg viewBox='0 0 400 220' preserveAspectRatio='xMidYMid slice' width='100%' height='100%' aria-hidden='true'>
    <defs><linearGradient id='fa${day}' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='${C.indigo}'/><stop offset='.7' stop-color='#C86A3A'/><stop offset='1' stop-color='${C.turmeric}'/></linearGradient></defs>
    <rect width='400' height='220' fill='url(#fa${day})'/>
    <g transform='translate(110 -30)'>${mandala(180, C.goldLight)}</g>
    <g transform='translate(160 50)'>${emblemSvg(ch.emblem, 80)}</g>
    <path d='M0 190Q100 160 200 186T400 176V220H0Z' fill='${C.ink}' opacity='.55'/></svg>`;
};

/** Make a painted SVG fill its frame (crop rather than letterbox). */
export const fillArt = (host: Element) => {
  const s = host.querySelector('svg');
  if (s) {
    s.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    s.setAttribute('width', '100%');
    s.setAttribute('height', '100%');
  }
};

const paintedArt = (day: number): string => {
  try {
    const s = paintChapterArt(day);
    if (typeof s === 'string' && s.length > 20) return s;
  } catch {
    /* fall back */
  }
  return fallbackArt(day);
};

/** The chapter's card art: its film's photoreal poster over the painted art (shown only if the photo fails). */
export const chapterArt = (day: number): string => {
  const film = cineFor(day, 'pre');
  if (!film) return paintedArt(day);
  return `<div class='ch-pic'>${paintedArt(day)}<img class='ch-photo' alt='' decoding='async' src='${film.poster}'></div>`;
};

export const runStory = async (
  root: HTMLElement,
  opts: { day: number; phase: 'pre' | 'post'; lines: string[]; recap?: string; muted: boolean; reducedMotion: boolean },
): Promise<void> => {
  if (!opts.lines.length && !opts.recap) return;
  try {
    await playStory(root, opts);
  } catch (e) {
    console.warn('story panels failed', e);
  }
};
