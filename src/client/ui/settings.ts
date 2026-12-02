// Settings sheet: sound, "Climb in peace" (no invasions), calm motion.
import { closeSvg, divider } from './art';
import { h } from './dom';
import { btn, toggle } from './kit';
import { prefs } from './prefs';

export const openSettings = (host: HTMLElement, o: { onMute(m: boolean): void; onCalm(c: boolean): void }) => {
  const close = () => {
    sheet.classList.remove('open');
    setTimeout(() => sheet.remove(), 220);
  };
  const panel = h(
    'div',
    { class: 'settings paper framed', role: 'dialog', 'aria-label': 'Settings' },
    h('h2', { class: 'set-title' }, 'Settings'),
    h('div', { class: 'set-div', html: divider(180) }),
    toggle('Sound', 'Music, narration and effects', !prefs.muted, (v) => {
      prefs.muted = !v;
      o.onMute(!v);
    }),
    toggle('Climb in peace', 'No one can become your enemy mid-climb', prefs.peace, (v) => {
      prefs.peace = v;
    }),
    toggle('Calm motion', 'Fewer flashes, no shaking or confetti', prefs.reducedMotion, (v) => {
      prefs.reducedMotion = v;
      o.onCalm(v);
    }),
    btn('Done', close, { kind: 'primary', size: 'md', cls: 'set-done' }),
    btn('', close, { kind: 'icon', icon: closeSvg(), cls: 'set-close', aria: 'Close settings' }),
  );
  const sheet = h('div', { class: 'sheet' }, h('div', { class: 'sheet-scrim' }), panel);
  sheet.firstElementChild?.addEventListener('click', close);
  host.append(sheet);
  requestAnimationFrame(() => sheet.classList.add('open'));
};
