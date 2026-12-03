// DOM in-game HUD (crisp at any DPR, styled by the design system).
// Owned by render/hud.ts, which feeds it from the Phaser scene each frame.
// Everything is pointer-transparent except the pause button and the pause menu.
//
//   top-left   Shakti (vitality) meter + active power chip
//   top-centre timer · motes · falls
//   top-right  pause
//   right edge chapter progress rail (hero marker → goal)
//   below top  cinematic boss bar: name plate, HP with phase notches, ghost, hint
//   overlays   damage flash · low-health/danger vignette · combo · banners · tap hints
import { h } from '../dom';
import { icon } from '../ds/icons';

export type HudMenuAction = 'resume' | 'restart' | 'map' | 'sound';

export type BossBar = { name: string; frac: number; ghost: number; maxHp: number; open: boolean; down: boolean; hint: string; shown: number; boss: boolean; shake: number };

const fmt = (n: number) => String(Math.max(0, Math.round(n)));

export class HudView {
  readonly root: HTMLElement;
  private col: HTMLElement;
  private shFill: HTMLElement;
  private shWrap: HTMLElement;
  private power: HTMLElement;
  private powerRing: SVGCircleElement | null = null;
  private powerLabel: HTMLElement;
  private timer: HTMLElement;
  private motes: HTMLElement;
  private motesN: HTMLElement;
  private falls: HTMLElement;
  private fallsN: HTMLElement;
  private pauseBtn: HTMLButtonElement;
  private rail: HTMLElement;
  private railHero: HTMLElement;
  private railFill: HTMLElement;
  private boss: HTMLElement;
  private bossName: HTMLElement;
  private bossFill: HTMLElement;
  private bossGhost: HTMLElement;
  private bossNotches: HTMLElement;
  private bossHint: HTMLElement;
  private bossMax = -1;
  private danger: HTMLElement;
  private hit: HTMLElement;
  private combo: HTMLElement;
  private comboN: HTMLElement;
  private comboT = 0;
  private comboCount = 0;
  private gather: HTMLElement;
  private hints: HTMLElement;
  private ribbon: HTMLElement;
  private menu: HTMLElement | null = null;
  private last = { timer: '', motes: '', falls: -1, sh: -1, prog: -1, danger: -1 };
  muted = false;
  onPause: () => void = () => undefined;
  onMenu: (a: HudMenuAction) => void = () => undefined;
  title = '';

  constructor(host: HTMLElement | null, opts: { day: number; title: string; motesTotal: number; showShakti: boolean }) {
    this.title = opts.title;
    const root = host ?? document.body.appendChild(h('div', { id: 'hud' }));
    root.replaceChildren();
    root.className = 'hud';
    root.setAttribute('aria-hidden', 'false');
    this.root = root;

    this.shFill = h('span', { class: 'hud-sh-fill' });
    this.shWrap = h(
      'div',
      { class: `hud-shakti ${opts.showShakti ? '' : 'is-off'}`, role: 'meter', 'aria-label': 'Shakti', 'aria-valuemin': '0', 'aria-valuemax': '100' },
      h('span', { class: 'hud-sh-emblem', html: icon('flame', 18) }),
      h('span', { class: 'hud-sh-body' }, h('span', { class: 'hud-sh-label' }, 'Shakti'), h('span', { class: 'hud-sh-track' }, this.shFill)),
    );
    this.powerLabel = h('span', { class: 'hud-pw-label' });
    this.power = h(
      'div',
      { class: 'hud-power', 'aria-live': 'polite' },
      h('span', {
        class: 'hud-pw-ring',
        html: `<svg viewBox='0 0 36 36' width='30' height='30' aria-hidden='true'><circle cx='18' cy='18' r='15' class='bg'/><circle cx='18' cy='18' r='15' class='fg' pathLength='100'/></svg>`,
      }),
      this.powerLabel,
    );
    this.powerRing = this.power.querySelector('circle.fg');

    this.timer = h('span', { class: 'hud-timer ds-num', role: 'timer', 'aria-label': 'Time' }, '0:00.00');
    this.motesN = h('b', null, '0');
    this.motes = h('span', { class: 'hud-stat hud-motes' }, h('span', { html: icon('mote', 13) }), this.motesN, opts.motesTotal > 0 ? h('span', { class: 'hud-of' }, `/${opts.motesTotal}`) : null);
    this.fallsN = h('b', null, '0');
    this.falls = h('span', { class: 'hud-stat hud-falls is-zero' }, h('span', { html: icon('fall', 13) }), this.fallsN);
    const center = h('div', { class: 'hud-center' }, h('div', { class: 'hud-timer-cap' }, this.timer), h('div', { class: 'hud-stats' }, this.motes, this.falls));

    this.pauseBtn = h('button', { type: 'button', class: 'hud-pause ds-icon-btn', 'aria-label': 'Pause', html: icon('pause', 20) });
    this.pauseBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.pauseBtn.addEventListener('click', () => this.onPause());

    this.railFill = h('span', { class: 'hud-rail-fill' });
    this.railHero = h('span', { class: 'hud-rail-hero' });
    this.rail = h('div', { class: 'hud-rail', 'aria-hidden': 'true' }, h('span', { class: 'hud-rail-goal', html: icon('sun', 14) }), h('span', { class: 'hud-rail-track' }, this.railFill), this.railHero);

    this.bossName = h('span', { class: 'hud-boss-name' });
    this.bossFill = h('span', { class: 'hud-boss-fill' });
    this.bossGhost = h('span', { class: 'hud-boss-ghost' });
    this.bossNotches = h('span', { class: 'hud-boss-notches' });
    this.bossHint = h('span', { class: 'hud-boss-hint' });
    this.boss = h(
      'div',
      { class: 'hud-boss', role: 'group', 'aria-label': 'Boss' },
      h('div', { class: 'hud-boss-plate' }, h('i', { class: 'hud-boss-orn' }), this.bossName, h('i', { class: 'hud-boss-orn r' })),
      h('div', { class: 'hud-boss-bar' }, h('span', { class: 'hud-boss-track' }, this.bossGhost, this.bossFill, this.bossNotches), h('span', { class: 'hud-boss-cap l' }), h('span', { class: 'hud-boss-cap r' })),
      h('div', { class: 'hud-boss-foot' }, h('span', { class: 'hud-boss-open' }, h('span', { html: icon('bolt', 12) }), 'Strike now'), this.bossHint),
    );

    this.comboN = h('b', { class: 'ds-num' });
    this.combo = h('div', { class: 'hud-combo' }, h('span', { class: 'hud-combo-x' }, '×'), this.comboN, h('span', { class: 'hud-combo-l' }, 'Combo'));

    this.danger = h('div', { class: 'hud-danger' });
    this.hit = h('div', { class: 'hud-hit' });
    this.gather = h('div', { class: 'hud-gather' }, h('span', { class: 'hud-gather-t' }, 'Hanuman gathers his strength'), h('span', { class: 'hud-gather-dots' }, h('i'), h('i'), h('i')));
    this.hints = h(
      'div',
      { class: 'hud-hints' },
      h('div', { class: 'hud-hint l' }, h('span', { class: 'hud-hint-ring' }, h('span', { html: icon('hand', 26) })), h('span', { class: 'hud-hint-t' }, 'Tap left'), h('span', { class: 'hud-hint-s' }, 'leap left')),
      h('div', { class: 'hud-hint r' }, h('span', { class: 'hud-hint-ring' }, h('span', { html: icon('hand', 26) })), h('span', { class: 'hud-hint-t' }, 'Tap right'), h('span', { class: 'hud-hint-s' }, 'leap right')),
    );
    this.ribbon = h('div', { class: 'hud-ribbon' });

    this.col = h(
      'div',
      { class: 'hud-col' },
      this.danger,
      this.hit,
      h('div', { class: 'hud-top' }, h('div', { class: 'hud-left' }, this.shWrap, this.power), center, this.pauseBtn),
      this.boss,
      this.rail,
      this.combo,
      this.gather,
      this.hints,
      this.ribbon,
    );
    root.append(this.col);
  }

  // ---------------------------------------------------------------- layout
  layout(colX: number, colW: number) {
    this.col.style.left = `${colX}px`;
    this.col.style.width = `${colW}px`;
  }

  setHidden(hidden: boolean) {
    this.root.classList.toggle('is-hidden', hidden);
  }

  // ---------------------------------------------------------------- values
  setTimer(t: string) {
    if (t !== this.last.timer) {
      this.last.timer = t;
      this.timer.textContent = t;
    }
  }

  setMotes(n: number) {
    const s = fmt(n);
    if (s !== this.last.motes) {
      const bump = this.last.motes !== '';
      this.last.motes = s;
      this.motesN.textContent = s;
      if (bump) this.pulse(this.motes);
    }
  }

  setFalls(n: number) {
    if (n !== this.last.falls) {
      const bump = this.last.falls >= 0 && n > this.last.falls;
      this.last.falls = n;
      this.fallsN.textContent = fmt(n);
      this.falls.classList.toggle('is-zero', n === 0);
      if (bump) this.pulse(this.falls);
    }
  }

  setShakti(v: number) {
    const p = Math.round(Math.max(0, Math.min(1, v)) * 1000) / 10;
    if (p === this.last.sh) return;
    this.last.sh = p;
    this.shFill.style.width = `${p}%`;
    this.shWrap.setAttribute('aria-valuenow', String(Math.round(p)));
    this.shWrap.classList.toggle('is-low', p < 22);
    this.shWrap.classList.toggle('is-full', p >= 99);
  }

  shaktiEvent(kind: 'drain' | 'fill' | 'flicker' | 'boon') {
    const cls = kind === 'drain' ? 'fx-drain' : kind === 'flicker' ? 'fx-flicker' : 'fx-fill';
    this.shWrap.classList.remove('fx-drain', 'fx-flicker', 'fx-fill');
    void this.shWrap.offsetWidth;
    this.shWrap.classList.add(cls);
  }

  setPower(kind: 'none' | 'grow' | 'shrink', frac: number) {
    const on = kind !== 'none';
    this.power.classList.toggle('is-on', on);
    this.power.classList.toggle('is-grow', kind === 'grow');
    this.power.classList.toggle('is-shrink', kind === 'shrink');
    if (on) {
      const label = kind === 'grow' ? 'Mighty' : 'Tiny';
      if (this.powerLabel.textContent !== label) this.powerLabel.textContent = label;
      this.powerRing?.setAttribute('stroke-dasharray', `${Math.max(0, Math.min(100, frac * 100)).toFixed(1)} 100`);
    }
  }

  setProgress(frac: number) {
    const p = Math.round(Math.max(0, Math.min(1, frac)) * 400) / 4;
    if (p === this.last.prog) return;
    this.last.prog = p;
    this.railFill.style.height = `${p}%`;
    this.railHero.style.bottom = `${p}%`;
  }

  /** 0..1 — pulsing red edges (low strength / the rising doom / a boss bearing down). */
  setDanger(v: number) {
    const q = Math.round(Math.max(0, Math.min(1, v)) * 20) / 20;
    if (q === this.last.danger) return;
    this.last.danger = q;
    this.danger.style.opacity = String(q);
    this.danger.classList.toggle('is-high', q >= 0.6);
  }

  /** A hit lands on Hanuman (or he falls). */
  damage(strong = false) {
    this.hit.classList.remove('go', 'strong');
    void this.hit.offsetWidth;
    this.hit.classList.add('go');
    if (strong) this.hit.classList.add('strong');
  }

  /** Count chained hits; shows ×N from the second. */
  comboHit() {
    const now = performance.now();
    this.comboCount = now - this.comboT < 1800 ? this.comboCount + 1 : 1;
    this.comboT = now;
    if (this.comboCount < 2) return;
    this.comboN.textContent = String(this.comboCount);
    this.combo.classList.remove('go');
    void this.combo.offsetWidth;
    this.combo.classList.add('go');
  }

  setBoss(b: BossBar | null) {
    const show = !!b && b.shown > 0.02;
    this.boss.classList.toggle('is-on', show);
    if (!b) return;
    this.boss.style.opacity = String(Math.min(1, b.shown * 1.4));
    if (this.bossName.textContent !== b.name) this.bossName.textContent = b.name;
    if (this.bossHint.textContent !== b.hint) this.bossHint.textContent = b.hint;
    this.bossFill.style.width = `${(b.frac * 100).toFixed(1)}%`;
    this.bossGhost.style.width = `${(b.ghost * 100).toFixed(1)}%`;
    this.boss.classList.toggle('is-open', b.open && !b.down);
    this.boss.classList.toggle('is-down', b.down);
    this.boss.classList.toggle('is-elite', !b.boss);
    this.boss.classList.toggle('is-shake', b.shake > 0.3);
    if (b.maxHp !== this.bossMax) {
      this.bossMax = b.maxHp;
      this.bossNotches.replaceChildren();
      for (let i = 1; i < b.maxHp; i++) {
        const major = b.maxHp >= 6 && (i === Math.round(b.maxHp / 3) || i === Math.round((b.maxHp * 2) / 3));
        this.bossNotches.append(h('i', { class: major ? 'major' : '', style: `left:${((i / b.maxHp) * 100).toFixed(2)}%` }));
      }
    }
  }

  showGather(v: boolean) {
    this.gather.classList.toggle('is-on', v);
  }

  showHints(v: boolean) {
    this.hints.classList.toggle('is-on', v);
  }

  banner(text: string, dur = 2.5, tone: 'blood' | 'gold' = 'blood') {
    const b = h('div', { class: `hud-banner ${tone}` }, h('span', { class: 'hud-banner-ico', html: icon(tone === 'blood' ? 'bolt' : 'sparkle', 18) }), h('span', null, text));
    this.col.append(b);
    requestAnimationFrame(() => b.classList.add('in'));
    setTimeout(() => {
      b.classList.remove('in');
      b.classList.add('out');
      setTimeout(() => b.remove(), 400);
    }, dur * 1000);
  }

  toast(text: string) {
    const t = h('div', { class: 'hud-toast' }, text);
    this.col.append(t);
    setTimeout(() => t.remove(), 2600);
  }

  setRibbon(text: string | null) {
    this.ribbon.textContent = text ?? '';
    this.ribbon.classList.toggle('is-on', !!text);
    if (text) this.ribbon.prepend(h('span', { class: 'hud-rib-ico', html: icon('eye', 15) }));
  }

  setPauseVisible(v: boolean) {
    this.pauseBtn.hidden = !v;
  }

  /** where the mote counter sits (CSS px), for the flying-mote effect */
  moteTarget(): { x: number; y: number } {
    const r = this.motes.getBoundingClientRect();
    return { x: r.left + 10, y: r.top + r.height / 2 };
  }

  private pulse(el: HTMLElement) {
    el.classList.remove('bump');
    void el.offsetWidth;
    el.classList.add('bump');
  }

  // ---------------------------------------------------------------- pause menu
  /** label of the pause menu's exit action */
  exitLabel = 'Chapters';

  get menuOpen() {
    return !!this.menu;
  }

  openMenu() {
    if (this.menu) return;
    const item = (a: HudMenuAction, label: string, ico: string, kind: string) => {
      const b = h('button', { type: 'button', class: `ds-btn ds-btn--${kind} ds-btn--block ${kind === 'primary' ? 'ds-btn--lg' : ''} pm-${a}` }, h('span', { class: 'ds-btn__ico', html: icon(ico) }), h('span', { class: 'ds-btn__label' }, label));
      b.addEventListener('click', () => this.onMenu(a));
      return b;
    };
    const sound = item('sound', this.muted ? 'Sound: off' : 'Sound: on', this.muted ? 'soundOff' : 'soundOn', 'ghost');
    const panelEl = h(
      'div',
      { class: 'hud-menu-panel ds-panel ds-panel--gilt ds-panel--ornate', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Paused', tabindex: '-1' },
      h('p', { class: 'ds-eyebrow' }, this.title),
      h('h2', { class: 'hud-menu-title' }, 'Paused'),
      h('p', { class: 'hud-menu-time ds-num' }, this.last.timer || '0:00.00'),
      h('div', { class: 'ds-rule' }),
      item('resume', 'Resume', 'play', 'primary'),
      item('restart', 'Restart', 'retry', 'secondary'),
      item('map', this.exitLabel, 'map', 'secondary'),
      sound,
    );
    const m = h('div', { class: 'hud-menu' }, h('div', { class: 'hud-menu-scrim' }), panelEl);
    m.firstElementChild?.addEventListener('click', () => this.onMenu('resume'));
    m.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.root.append(m);
    this.menu = m;
    requestAnimationFrame(() => {
      m.classList.add('is-open');
      panelEl.focus({ preventScroll: true });
    });
  }

  closeMenu() {
    const m = this.menu;
    if (!m) return;
    this.menu = null;
    m.classList.remove('is-open');
    setTimeout(() => m.remove(), 220);
  }

  setMuted(m: boolean) {
    this.muted = m;
    const b = this.menu?.querySelector('.pm-sound');
    if (b) {
      const l = b.querySelector('.ds-btn__label');
      if (l) l.textContent = m ? 'Sound: off' : 'Sound: on';
      const i = b.querySelector('.ds-btn__ico');
      if (i) i.innerHTML = icon(m ? 'soundOff' : 'soundOn');
    }
  }

  destroy() {
    this.root.replaceChildren();
    this.root.className = '';
    this.root.setAttribute('aria-hidden', 'true');
  }
}
