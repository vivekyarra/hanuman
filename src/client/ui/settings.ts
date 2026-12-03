// Settings modal: sound, "Climb in peace" (no invasions), calm motion.
import { button, modal } from './ds';
import { h } from './dom';
import { toggle } from './kit';
import { prefs } from './prefs';

export const openSettings = (host: HTMLElement, o: { onMute(m: boolean): void; onCalm(c: boolean): void }) => {
  const m = modal(
    host,
    { title: 'Settings', label: 'Settings', cls: 'settings' },
    h('div', { class: 'ds-rule' }),
    toggle('Sound', 'Music, narration and effects', !prefs.muted, (v) => {
      prefs.muted = !v;
      o.onMute(!v);
    }),
    toggle('Climb in peace', 'No one can become your enemy mid-climb', prefs.peace, (v) => {
      prefs.peace = v;
    }),
    toggle('Calm motion', 'Fewer flashes, no shaking, no particles', prefs.reducedMotion, (v) => {
      prefs.reducedMotion = v;
      o.onCalm(v);
    }),
    h('p', { class: 'set-credit' }, "Based on Valmiki's Ramayana. Retold with devotion."),
    button('Done', () => m.close(), { kind: 'primary', block: true, cls: 'set-done' }),
  );
};
