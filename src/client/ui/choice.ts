// Day 6 speech choice: three painted scroll buttons. The gracious, truthful
// greeting earns Rama's praise; any other choice gets a gentle lesson.
import type { Level } from '../../shared/types';
import { chapterArt, fillArt } from './chapter';
import { h, sleep } from './dom';
import { isReduced, petalBurst } from './fx';
import { button, icon } from './ds';
import { sfx } from './sound';

export type ChoiceResult = { picked: number; correct: boolean };

export const PRAISE = '“No one could speak like this without mastering the Vedas. Not one word was out of place.” — Rama';
export const BLESSING = "✦ Rama's praise · +10 Jai blessing";
const LESSON = 'Hanuman pauses. Strangers deserve grace and the truth. He bows, and begins again — gently.';

export const renderChoice = (level: Level, onDone: (r: ChoiceResult) => void): HTMLElement => {
  const c = level.choice;
  const prompt = c?.prompt ?? 'How does Hanuman greet the strangers?';
  const options = c?.options ?? [];
  const correct = c?.correct ?? 0;

  const feedback = h('div', { class: 'ch-feedback', 'aria-live': 'polite' });
  const opts = h('div', { class: 'ch-options', role: 'group', 'aria-label': prompt });
  let locked = false;
  options.forEach((text, i) => {
    const b = h(
      'button',
      { type: 'button', class: 'ch-opt' },
      h('span', { class: 'ch-num ds-num' }, String(i + 1)),
      h('span', { class: 'ch-text' }, text),
    );
    b.addEventListener('click', () => {
      if (locked) return;
      locked = true;
      sfx.unlock();
      const ok = i === correct;
      b.classList.add(ok ? 'right' : 'wrong');
      opts.classList.add('decided');
      sfx.play(ok ? 'medal' : 'sealDull');
      feedback.innerHTML = '';
      if (ok) {
        const r = b.getBoundingClientRect();
        petalBurst(r.left + r.width / 2, r.top, 36);
        feedback.append(h('p', { class: 'ch-praise' }, PRAISE), h('p', { class: 'ch-bonus' }, BLESSING));
      } else {
        feedback.append(h('p', { class: 'ch-lesson' }, LESSON));
        const right = opts.children[correct];
        if (right) right.classList.add('reveal');
      }
      feedback.append(
        button('Continue', () => onDone({ picked: i, correct: ok }), { kind: 'primary', size: 'lg', icon: 'next', block: true, cls: 'ch-continue' }),
      );
      void sleep(isReduced() ? 0 : 50).then(() => feedback.classList.add('in'));
    });
    opts.append(b);
  });

  const art = h('div', { class: 'ch-art', html: chapterArt(level.day) });
  fillArt(art);
  return h(
    'section',
    { class: 'screen choice', 'aria-label': 'Choose your words' },
    h(
      'div',
      { class: 'ch-card ds-panel ds-panel--glass ds-panel--ornate' },
      art,
      h('p', { class: 'ch-kicker ds-eyebrow' }, h('span', { html: icon('sparkle', 14) }), 'Choose your words'),
      h('h2', { class: 'ch-prompt' }, prompt),
      opts,
      feedback,
    ),
  );
};
