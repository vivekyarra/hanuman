// Painted UI primitives: buttons, toggles, badges.
import { flameSvg } from './art';
import { h } from './dom';
import { press } from './fx';
import { sfx } from './sound';

export type BtnKind = 'primary' | 'indigo' | 'paper' | 'gold' | 'link' | 'icon';

export const btn = (
  label: string | Node,
  onClick: (e: MouseEvent, el: HTMLButtonElement) => void,
  opts: { kind?: BtnKind; icon?: string; cls?: string; aria?: string; size?: 'xl' | 'lg' | 'md' | 'sm' } = {},
): HTMLButtonElement => {
  const kind = opts.kind ?? 'primary';
  const b = h(
    'button',
    { type: 'button', class: `btn btn-${kind} btn-${opts.size ?? 'md'} ${opts.cls ?? ''}`, 'aria-label': opts.aria },
    opts.icon ? h('span', { class: 'btn-ico', html: opts.icon }) : null,
    typeof label === 'string' ? (label ? h('span', { class: 'btn-label' }, label) : null) : label,
  );
  b.addEventListener('click', (e) => {
    if (b.disabled) return;
    sfx.unlock();
    sfx.play(kind === 'link' ? 'tick' : 'tap');
    press(b);
    onClick(e, b);
  });
  return b;
};

export const toggle = (label: string, hint: string, value: boolean, onChange: (v: boolean) => void) => {
  const id = `t${Math.random().toString(36).slice(2, 8)}`;
  const input = h('input', { type: 'checkbox', id, role: 'switch', class: 'tg-input' });
  input.checked = value;
  input.addEventListener('change', () => {
    sfx.play('tick');
    onChange(input.checked);
  });
  return h(
    'label',
    { class: 'tg', for: id },
    h('span', { class: 'tg-text' }, h('span', { class: 'tg-label' }, label), h('span', { class: 'tg-hint' }, hint)),
    input,
    h('span', { class: 'tg-track', 'aria-hidden': 'true' }, h('span', { class: 'tg-knob' })),
  );
};

export const streakBadge = (n: number) =>
  h(
    'span',
    { class: `streak ${n > 0 ? 'lit' : 'unlit'}`, title: `${n}-day streak` },
    h('span', { class: 'streak-flame', html: flameSvg(22) }),
    h('b', null, String(n)),
    h('span', { class: 'sr' }, ' day streak'),
  );

export const rankBadge = (title: string) => h('span', { class: 'rank-badge' }, h('span', { class: 'rank-star', 'aria-hidden': 'true' }, '✦'), title);
