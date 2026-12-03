// Legacy UI-kit facade, now rendered by the design system (ui/ds). Existing
// screens keep calling btn()/toggle(); new code should import from './ds'.
import { button, chip, feedback, icon, type ButtonKind, type ButtonSize } from './ds';
import { h } from './dom';
import { sfx } from './sound';

export type BtnKind = 'primary' | 'indigo' | 'paper' | 'gold' | 'link' | 'icon';

const KIND: Record<Exclude<BtnKind, 'icon'>, ButtonKind> = { primary: 'primary', gold: 'primary', indigo: 'secondary', paper: 'secondary', link: 'ghost' };

export const btn = (
  label: string | Node,
  onClick: (e: MouseEvent, el: HTMLButtonElement) => void,
  opts: { kind?: BtnKind; icon?: string; cls?: string; aria?: string; size?: 'xl' | 'lg' | 'md' | 'sm' } = {},
): HTMLButtonElement => {
  const kind = opts.kind ?? 'primary';
  if (kind === 'icon') {
    const b = h('button', { type: 'button', class: `ds-icon-btn ${opts.cls ?? ''}`.trim(), 'aria-label': opts.aria, title: opts.aria, html: opts.icon ?? '' });
    b.addEventListener('click', (e) => {
      if (b.disabled) return;
      feedback(b);
      onClick(e, b);
    });
    return b;
  }
  const size: ButtonSize = opts.size ?? 'md';
  return button(label, onClick, { kind: KIND[kind], size, ...(opts.icon ? { iconSvg: opts.icon } : {}), ...(opts.cls ? { cls: opts.cls } : {}), ...(opts.aria ? { aria: opts.aria } : {}) });
};

export const toggle = (label: string, hint: string, value: boolean, onChange: (v: boolean) => void) => {
  const id = `t${Math.random().toString(36).slice(2, 8)}`;
  const input = h('input', { type: 'checkbox', id, role: 'switch', class: 'tg-input' });
  input.checked = value;
  input.addEventListener('change', () => {
    sfx.play('tap');
    onChange(input.checked);
  });
  return h(
    'label',
    { class: 'ds-toggle', for: id },
    h('span', { class: 'ds-toggle__text' }, h('span', { class: 'ds-toggle__label' }, label), h('span', { class: 'ds-toggle__hint' }, hint)),
    input,
    h('span', { class: 'ds-toggle__track', 'aria-hidden': 'true' }, h('span', { class: 'ds-toggle__knob' })),
  );
};

export const streakBadge = (n: number) =>
  chip([h('b', null, String(n)), h('span', { class: 'ds-sr' }, ' day streak')], { tone: n > 0 ? 'gold' : undefined, icon: 'flame', cls: `streak ${n > 0 ? 'lit' : 'unlit'}`, title: `${n}-day streak` });

export const rankBadge = (title: string) => chip([title], { icon: 'crown', cls: 'rank-badge', title: 'Your rank' });

export { icon };
