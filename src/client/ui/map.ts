// Story Map (SPEC §8.2 #7): a horizontal painted scroll between two wooden
// rollers; 30 medallions on a winding path; drag / swipe / wheel with momentum.
import type { InitResponse, MyBest } from '../../shared/api';
import { formatTime } from '../../shared/sim/engine';
import { ACTS, CHAPTERS, formatUnlock, type Chapter } from '../../shared/story';
import { C, VIGNETTES, backSvg, brushSvg, closeSvg, emblemSvg, medalSvg } from './art';
import { chapterArt, fillArt } from './chapter';
import { h } from './dom';
import { isReduced } from './fx';
import { btn, rankBadge, streakBadge } from './kit';
import { roman } from './start';
import { sfx } from './sound';

export type MapOpts = {
  init: InitResponse;
  bests: Record<number, MyBest>;
  /** personal bests from practice / replay runs */
  practice?: Record<number, MyBest>;
  /** today's ranked chapter */
  today?: number;
  focusDay: number;
  onPlay(day: number): void;
  onBack(): void;
  backLabel: string;
};

/** 'ahead': a future chapter — still playable as practice */
type State = 'playable' | 'done' | 'ahead' | 'painting';

const ACT_COLORS = [C.vermilion, C.vermilion, C.leaf, C.goldDeep, C.indigo, C.indigo, C.vermDeep, C.indigoDeep];

const stateOf = (day: number, init: InitResponse, bests: Record<number, MyBest>): State => {
  if (day > init.builtDays) return 'painting';
  if (bests[day]) return 'done';
  return day > init.todayDay ? 'ahead' : 'playable';
};

const msTicks = (ms: number) => Math.round((ms * 60) / 1000);

export const renderMap = (o: MapOpts): { el: HTMLElement; mount(): void; destroy(): void } => {
  const { init } = o;
  const today = o.today ?? Math.min(init.todayDay, Math.max(1, init.builtDays));
  // the better of the official and the practice best, per chapter
  const bests: Record<number, MyBest> = { ...o.bests };
  for (const [d, p] of Object.entries(o.practice ?? {})) {
    const k = Number(d);
    const b = bests[k];
    if (!b || p.ms < b.ms) bests[k] = p;
  }

  // ---- layout constants (px in scroll space)
  const SP = 136;
  const ACT_GAP = 96;
  const LEFT = 300;
  const xs: number[] = [];
  let x = LEFT;
  let prevAct = 1;
  for (const ch of CHAPTERS) {
    if (ch.act !== prevAct) {
      x += ACT_GAP;
      prevAct = ch.act;
    }
    xs.push(x);
    x += SP;
  }
  const contentW = x + 220;

  const viewport = h('div', { class: 'scroll-viewport', tabindex: '0', 'aria-label': 'Story map, drag to explore' });
  const content = h('div', { class: 'scroll-content', style: `width:${contentW}px` });
  viewport.append(content);

  const pathSvgHost = h('div', { class: 'scroll-path' });
  const vignHost = h('div', { class: 'scroll-vign', 'aria-hidden': 'true' });
  const nodesHost = h('div', { class: 'scroll-nodes' });
  const headsHost = h('div', { class: 'scroll-heads', 'aria-hidden': 'true' });
  content.append(vignHost, headsHost, pathSvgHost, nodesHost);

  // intro cartouche at the very start of the scroll
  content.append(
    h(
      'div',
      { class: 'scroll-intro' },
      h('div', { class: 'si-kicker' }, 'The Saga of'),
      h('div', { class: 'si-title' }, 'Hanuman'),
      h('div', { class: 'si-sub' }, '30 chapters · one each day'),
      h('div', { class: 'si-hint' }, 'drag the scroll →'),
    ),
  );

  const cards = h('div', { class: 'map-card-host' });

  // ---- nodes
  const nodes: HTMLButtonElement[] = [];
  CHAPTERS.forEach((ch, i) => {
    const st = stateOf(ch.day, init, bests);
    const b = bests[ch.day];
    let sub: Node | string = '';
    if (st === 'ahead') sub = h('span', { class: 'mn-sub ahead' }, 'Practice');
    else if (st === 'painting') sub = h('span', { class: 'mn-sub' }, h('span', { class: 'mn-lock', html: brushSvg(15) }), 'Being painted…');
    else if (st === 'done' && b) sub = h('span', { class: 'mn-sub best' }, formatTime(msTicks(b.ms)));
    else if (ch.day === today) sub = h('span', { class: 'mn-sub today' }, 'TODAY');
    const node = h(
      'button',
      {
        type: 'button',
        class: `mnode st-${st} ${ch.day === today ? 'is-today' : ''}`,
        style: `left:${xs[i]}px;--act:${ACT_COLORS[ch.act] ?? C.vermilion}`,
        'aria-label': `Day ${ch.day}: ${ch.title}. ${st === 'ahead' ? 'Practice' : st === 'painting' ? 'Being painted' : st === 'done' ? 'Completed, replay' : ch.day === today ? "Today's chapter" : 'Practice'}`,
      },
      h(
        'span',
        { class: 'mn-ring' },
        h('span', { class: 'mn-disc', html: emblemSvg(ch.emblem, 46) }),
        st === 'done' && b ? h('span', { class: 'mn-medal', html: medalSvg(b.medal, 26) }) : null,
        h('span', { class: 'mn-num' }, String(ch.day)),
      ),
      h('span', { class: 'mn-title' }, ch.title),
      sub,
    );
    node.addEventListener('click', () => {
      if (dragMoved) return;
      sfx.play('tap');
      centerOn(ch.day, 450);
      openCard(ch, st);
    });
    nodes.push(node);
    nodesHost.append(node);
  });

  // ---- act headers + dividers (headers stay readable while their act is on screen)
  const heads: { el: HTMLElement; lo: number; hi: number; mid: number }[] = [];
  for (const act of ACTS) {
    const x0 = xs[act.days[0] - 1] ?? 0;
    const x1 = xs[act.days[1] - 1] ?? x0;
    const el = h(
      'div',
      { class: 'act-head', style: `left:${(x0 + x1) / 2}px` },
      h('span', { class: 'act-num' }, `Act ${roman(act.n)}`),
      h('span', { class: 'act-title' }, act.title),
    );
    heads.push({ el, lo: x0 - SP / 2, hi: x1 + SP / 2, mid: (x0 + x1) / 2 });
    headsHost.append(el);
    if (act.n > 1) headsHost.append(h('div', { class: 'act-div', style: `left:${x0 - (SP + ACT_GAP) / 2}px` }));
  }

  const X = (i: number) => xs[i] ?? 0;
  // ---- vignettes (x, top|bottom, art)
  const V: [number, 'top' | 'bot', string, number][] = [
    [X(0) - 150, 'bot', VIGNETTES.cloud(110), 0.9],
    [X(0) + 70, 'top', VIGNETTES.sun(118), 0.95],
    [X(1) + 70, 'bot', VIGNETTES.elephant(150), 0.9],
    [X(3) - 20, 'top', VIGNETTES.cloud(100), 0.8],
    [X(3) + 60, 'bot', VIGNETTES.forest(170), 0.85],
    [X(5) + 60, 'top', VIGNETTES.hills(170), 0.8],
    [X(7) + 60, 'bot', VIGNETTES.forest(160), 0.8],
    [X(11) + 40, 'bot', VIGNETTES.dunes(180), 0.85],
    [X(13) + 60, 'top', VIGNETTES.hills(160), 0.7],
    [X(15) + 50, 'bot', VIGNETTES.vulture(110), 0.85],
    [X(17) + 20, 'top', VIGNETTES.himalaya(170), 0.7],
    [X(19) + 40, 'bot', VIGNETTES.ocean(230), 0.9],
    [X(21) - 40, 'top', VIGNETTES.ocean(180), 0.7],
    [X(23) + 50, 'bot', VIGNETTES.lanka(220), 0.95],
    [X(25) + 60, 'top', VIGNETTES.lanka(170), 0.7],
    [X(27) + 60, 'bot', VIGNETTES.himalaya(230), 0.9],
    [X(28) + 20, 'top', VIGNETTES.mountainLift(120), 0.9],
    [X(29) + 90, 'top', VIGNETTES.sun(110), 0.9],
  ];
  for (const [vx, pos, art, op] of V) vignHost.append(h('div', { class: `vign v-${pos}`, style: `left:${vx}px;opacity:${op}`, html: art }));

  // ---- vertical layout depends on the paper height → computed on mount/resize
  let ys: number[] = [];
  const layout = () => {
    const ph = content.clientHeight || 480;
    const mid = ph * 0.52;
    const amp = Math.min(ph * 0.18, 120);
    ys = CHAPTERS.map((_, i) => mid + Math.sin(i * 0.95 + 0.4) * amp);
    nodes.forEach((n, i) => (n.style.top = `${ys[i]}px`));
    // winding path: smooth cubic through medallion centres (horizontal tangents)
    let d = `M${LEFT - 160} ${mid}`;
    let px = LEFT - 160;
    let py = mid;
    let doneD = '';
    xs.forEach((nx, i) => {
      const ny = ys[i] ?? mid;
      const cx = (px + nx) / 2;
      const seg = ` C${cx} ${py} ${cx} ${ny} ${nx} ${ny}`;
      d += seg;
      if (i < today) doneD = d;
      px = nx;
      py = ny;
    });
    pathSvgHost.innerHTML = `<svg width='${contentW}' height='${ph}' viewBox='0 0 ${contentW} ${ph}' aria-hidden='true'>
      <path d='${d}' fill='none' stroke='${C.turmeric}' stroke-width='16' stroke-linecap='round' opacity='.18'/>
      <path d='${d}' fill='none' stroke='${C.ink}' stroke-width='3' stroke-linecap='round' stroke-dasharray='1 11' opacity='.55'/>
      <path d='${doneD}' fill='none' stroke='${C.vermilion}' stroke-width='3.6' stroke-linecap='round' stroke-dasharray='7 7'/>
    </svg>`;
  };

  // ---- pan with momentum
  let pos = 0;
  let minPos = 0;
  let vel = 0;
  let raf = 0;
  let dragMoved = false;
  // vertical lift so a tapped medallion stays visible above the info card
  let lift = 0;
  let liftRaf = 0;
  const clampPos = (p: number) => Math.max(minPos, Math.min(0, p));
  const apply = () => {
    content.style.transform = `translate3d(${pos}px,${lift}px,0)`;
    // parallax: vignettes drift a touch slower than the paper
    vignHost.style.transform = `translate3d(${-pos * 0.06}px,0,0)`;
    const vw = viewport.clientWidth;
    for (const hd of heads) {
      const half = hd.el.offsetWidth / 2 + 14;
      // keep the title inside both the visible paper and its own act's span
      const lo = Math.max(hd.lo + half, -pos + half);
      const hi = Math.min(hd.hi - half, -pos + vw - half);
      const x = lo <= hi ? Math.min(hi, Math.max(lo, hd.mid)) : hd.mid;
      hd.el.style.left = `${x}px`;
    }
  };
  const measure = () => {
    minPos = Math.min(0, viewport.clientWidth - contentW);
    pos = clampPos(pos);
    apply();
  };
  const stopAnim = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };
  const momentum = () => {
    stopAnim();
    const stepFn = () => {
      pos += vel;
      vel *= 0.94;
      if (pos > 0) {
        pos += (0 - pos) * 0.2;
        vel *= 0.6;
      } else if (pos < minPos) {
        pos += (minPos - pos) * 0.2;
        vel *= 0.6;
      }
      apply();
      if (Math.abs(vel) > 0.2 || pos > 0.5 || pos < minPos - 0.5) raf = requestAnimationFrame(stepFn);
      else {
        pos = clampPos(pos);
        apply();
        raf = 0;
      }
    };
    raf = requestAnimationFrame(stepFn);
  };
  const scrollTo = (target: number, ms = 900) => {
    stopAnim();
    const to = clampPos(target);
    if (isReduced() || ms <= 0) {
      pos = to;
      apply();
      return;
    }
    const from = pos;
    const t0 = performance.now();
    const stepFn = (now: number) => {
      const t = Math.min(1, (now - t0) / ms);
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      pos = from + (to - from) * e;
      apply();
      if (t < 1) raf = requestAnimationFrame(stepFn);
      else raf = 0;
    };
    raf = requestAnimationFrame(stepFn);
  };
  const centerOn = (day: number, ms?: number) => scrollTo(viewport.clientWidth / 2 - (xs[day - 1] ?? 0), ms);

  let startX = 0;
  let startPos = 0;
  let lastX = 0;
  let lastT = 0;
  let pid: number | null = null;
  viewport.addEventListener('pointerdown', (e) => {
    stopAnim();
    pid = e.pointerId;
    startX = lastX = e.clientX;
    startPos = pos;
    lastT = performance.now();
    vel = 0;
    dragMoved = false;
  });
  viewport.addEventListener('pointermove', (e) => {
    if (pid !== e.pointerId) return;
    const dx = e.clientX - startX;
    if (!dragMoved && Math.abs(dx) > 7) {
      dragMoved = true;
      viewport.classList.add('dragging');
      try {
        viewport.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }
    if (!dragMoved) return;
    let p = startPos + dx;
    if (p > 0) p = p * 0.35;
    if (p < minPos) p = minPos + (p - minPos) * 0.35;
    pos = p;
    apply();
    const now = performance.now();
    const dt = Math.max(1, now - lastT);
    vel = 0.75 * vel + 0.25 * (((e.clientX - lastX) / dt) * 16);
    lastX = e.clientX;
    lastT = now;
  });
  const end = (e: PointerEvent) => {
    if (pid !== e.pointerId) return;
    pid = null;
    viewport.classList.remove('dragging');
    if (dragMoved) {
      if (performance.now() - lastT > 90) vel = 0;
      momentum();
      // swallow the click that follows a drag
      setTimeout(() => (dragMoved = false), 50);
    }
  };
  viewport.addEventListener('pointerup', end);
  viewport.addEventListener('pointercancel', end);
  viewport.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      stopAnim();
      const dlt = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      pos = clampPos(pos - dlt);
      apply();
    },
    { passive: false },
  );
  viewport.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') scrollTo(pos - SP * 2, 300);
    else if (e.key === 'ArrowLeft') scrollTo(pos + SP * 2, 300);
  });

  // ---- info card
  const openCard = (ch: Chapter, st: State) => {
    cards.innerHTML = '';
    const b = bests[ch.day];
    const art = st === 'painting' ? emblemSvg(ch.emblem, 64) : chapterArt(ch.day);
    const ranked = ch.day === today;
    let status: Node;
    let action: Node | null = null;
    if (st === 'painting') {
      status = h('p', { class: 'mc-status painting' }, h('span', { html: brushSvg(18) }), 'Being painted… returns soon.');
    } else {
      status = b
        ? h('p', { class: 'mc-status best' }, h('span', { class: 'mc-medal', html: medalSvg(b.medal, 24) }), 'Your best ', h('b', null, formatTime(msTicks(b.ms))), ` · ${b.falls} ${b.falls === 1 ? 'fall' : 'falls'}`)
        : h('p', { class: 'mc-status new' }, ranked ? "✦ Today's chapter" : '✦ Not yet climbed');
      const note = ranked
        ? h('p', { class: 'mc-note' }, 'Ranked on the daily board')
        : h('p', { class: 'mc-note practice' }, st === 'ahead' ? `Practice · ranked on ${formatUnlock(ch.day, init.seasonStart)}` : "Practice · only today's chapter is ranked");
      const label = ranked ? (b ? 'LEAP AGAIN' : 'LEAP') : b ? 'REPLAY' : 'PRACTICE';
      action = h('div', { class: 'mc-act' }, btn(label, () => o.onPlay(ch.day), { kind: 'primary', size: 'lg', cls: 'mc-leap' }), note);
    }
    const artEl = h('div', { class: `mc-art ${st === 'painting' ? 'sepia' : ''}`, html: art });
    if (st !== 'painting') fillArt(artEl);
    const card = h(
      'div',
      { class: `map-card paper framed st-${st}`, role: 'dialog', 'aria-label': `Day ${ch.day}: ${ch.title}` },
      artEl,
      h(
        'div',
        { class: 'mc-text' },
        h('div', { class: 'mc-kicker' }, `Day ${ch.day} · Act ${roman(ch.act)}`),
        h('h3', { class: 'mc-title' }, ch.title),
        h('p', { class: 'mc-teaser' }, ch.teaser),
        status,
        action,
      ),
      btn('', () => closeCard(), { kind: 'icon', icon: closeSvg(), cls: 'mc-close', aria: 'Close' }),
    );
    cards.append(card);
    cards.classList.add('open');
    requestAnimationFrame(() => liftFor(ch.day));
  };
  const liftTo = (target: number) => {
    cancelAnimationFrame(liftRaf);
    const from = lift;
    if (isReduced() || Math.abs(target - from) < 1) {
      lift = target;
      apply();
      return;
    }
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / 360);
      lift = from + (target - from) * (1 - Math.pow(1 - k, 3));
      apply();
      if (k < 1) liftRaf = requestAnimationFrame(step);
    };
    liftRaf = requestAnimationFrame(step);
  };
  const liftFor = (day: number) => {
    const node = nodes[day - 1];
    if (!node) return;
    const n = node.getBoundingClientRect();
    const hostTop = cards.getBoundingClientRect().top + 8;
    const topLimit = top.getBoundingClientRect().bottom + 8;
    const baseTop = n.top - lift;
    const baseBottom = n.bottom - lift + 22;
    // only lift as much as needed, never past the header
    const need = Math.min(0, hostTop - baseBottom);
    liftTo(Math.max(need, Math.min(0, topLimit - baseTop)));
  };
  const closeCard = () => {
    cards.classList.remove('open');
    cards.innerHTML = '';
    liftTo(0);
  };

  const top = h(
    'header',
    { class: 'map-top' },
    btn('', () => o.onBack(), { kind: 'icon', icon: backSvg(), cls: 'map-back', aria: o.backLabel }),
    h('div', { class: 'map-heading' }, h('span', { class: 'mh-k' }, 'The Saga Scroll'), h('span', { class: 'mh-t' }, `Day ${init.todayDay} of 30`)),
    h('div', { class: 'map-badges' }, rankBadge(init.rankTitle), streakBadge(init.streak)),
  );

  const scroll = h(
    'div',
    { class: 'scroll' },
    h('div', { class: 'roller left', 'aria-hidden': 'true' }, h('i', { class: 'knob t' }), h('i', { class: 'knob b' })),
    h('div', { class: 'scroll-paper' }, viewport, h('div', { class: 'scroll-edge l' }), h('div', { class: 'scroll-edge r' })),
    h('div', { class: 'roller right', 'aria-hidden': 'true' }, h('i', { class: 'knob t' }), h('i', { class: 'knob b' })),
  );

  const el = h(
    'section',
    { class: 'screen storymap', 'aria-label': 'Story map' },
    top,
    scroll,
    h('footer', { class: 'map-foot' }, "Based on Valmiki's Ramayana. Retold with devotion."),
    cards,
  );

  const onResize = () => {
    layout();
    measure();
  };
  return {
    el,
    mount() {
      layout();
      measure();
      pos = 0;
      apply();
      centerOn(o.focusDay, isReduced() ? 0 : 1100);
      window.addEventListener('resize', onResize);
    },
    destroy() {
      stopAnim();
      cancelAnimationFrame(liftRaf);
      window.removeEventListener('resize', onResize);
    },
  };
};
