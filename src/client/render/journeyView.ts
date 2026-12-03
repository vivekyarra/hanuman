// The journey's own visuals: the land under runs and fights (pits show as chasms), speed
// streaks while running, rushing air while diving, a banner as each stretch begins, and a
// thin journey strip along the bottom of the screen (stretch kinds, Hanuman's place on it).
import * as Phaser from 'phaser';
import { heroJ, modeOf, VIEW_H, VIEW_W, type Compiled, type SimState } from '../../shared/sim/engine';
import type { SegKind, Theme } from '../../shared/types';
import { FONT_UI } from './paint';
import type { Stage } from './stage';

/** Land colours per theme: body, lip (the top edge), deep shade. */
const LAND: Record<Theme, [number, number, number]> = {
  sky: [0xe8eefc, 0xffffff, 0xb8c6ea],
  storm: [0x5a6488, 0x8a94b8, 0x2e3452],
  wind: [0xcfd9ee, 0xf2f6ff, 0x9aa8c8],
  forest: [0x4a3a26, 0x5e8a3a, 0x2a2016],
  rock: [0x7a6650, 0x9a8468, 0x4a3c2e],
  shore: [0xc8a878, 0xe6cc98, 0x8a7050],
  ocean: [0x6a5a48, 0x8a7a60, 0x3a3028],
  lanka: [0x5a3a2a, 0xc89048, 0x2e1c14],
  himalaya: [0x8a96a8, 0xf2f6ff, 0x4e5868],
};

const BANNER: Record<SegKind, string> = { run: 'Run!', climb: 'Climb!', dive: 'Dive!', arena: 'Fight!' };
const STRIP: Record<SegKind, number> = { run: 0xffc048, climb: 0x8ad0ff, dive: 0x4a7aff, arena: 0xff5a4a };

type Streak = { x: number; y: number; len: number; t: number; life: number; v: number; vert: boolean };

export class JourneyView {
  private st: Stage;
  private c: Compiled;
  private land: Phaser.GameObjects.Graphics;
  private fx: Phaser.GameObjects.Graphics;
  private strip: Phaser.GameObjects.Graphics;
  private banner: Phaser.GameObjects.Text;
  private bannerT = -1;
  private streaks: Streak[] = [];
  private rnd = 1;
  private total: number;

  constructor(scene: Phaser.Scene, st: Stage, c: Compiled) {
    this.st = st;
    this.c = c;
    this.total = c.segs[c.segs.length - 1]?.j1 ?? 1;
    this.land = scene.add.graphics();
    st.world.add(this.land);
    this.fx = scene.add.graphics();
    st.world.add(this.fx);
    this.strip = scene.add.graphics();
    st.ui.add(this.strip);
    this.banner = scene.add
      .text(0, 0, '', { fontFamily: FONT_UI, fontSize: '40px', color: '#FFF4D6', stroke: '#3A1A08', strokeThickness: 8 })
      .setOrigin(0.5)
      .setAlpha(0);
    st.ui.add(this.banner);
    this.drawLand(c.level.theme);
  }

  /** Only journeys (levels with segments) get this layer. */
  static wanted(c: Compiled) {
    return !c.legacy;
  }

  /** The ground mass under every run and fight, down past the deepest dive. */
  private drawLand(theme: Theme) {
    const U = this.st.U;
    const g = this.land;
    const [body, lip, deep] = LAND[theme];
    const floor = Math.min(...this.c.segs.map((q) => q.y0)) - 6;
    for (const s of this.c.segs) {
      if (s.k !== 'run' && s.k !== 'arena') continue;
      for (const p of this.c.plats) {
        if (p.move || Math.abs(p.y - s.y0) > 0.01 || p.x >= s.x1 || p.x + p.w <= s.x0) continue;
        const x0 = Math.max(p.x, s.x0);
        const x1 = Math.min(p.x + p.w, s.x1);
        const h = s.y0 - floor;
        g.fillStyle(body, 1).fillRect(x0 * U, -s.y0 * U, (x1 - x0) * U, h * U);
        // strata: darker bands going down
        for (let k = 1; k < 6; k++) g.fillStyle(deep, 0.12 * k).fillRect(x0 * U, -(s.y0 - k * 1.6) * U, (x1 - x0) * U, Math.max(0, h - k * 1.6) * U);
        // the lip and a shadow under it
        g.fillStyle(lip, 1).fillRect(x0 * U, -s.y0 * U - U * 0.06, (x1 - x0) * U, U * 0.22);
        g.fillStyle(deep, 0.5).fillRect(x0 * U, -(s.y0 - 0.16) * U, (x1 - x0) * U, U * 0.12);
        // chasm edges: a darker rim where the ground breaks
        g.fillStyle(deep, 0.7).fillRect(x0 * U, -s.y0 * U, U * 0.12, h * U).fillRect((x1 - 0.12) * U, -s.y0 * U, U * 0.12, h * U);
      }
    }
  }

  private rand() {
    this.rnd = (this.rnd * 16807) % 2147483647;
    return this.rnd / 2147483647;
  }

  onEvents(s: SimState, ev: readonly string[]) {
    if (ev.includes('segment')) {
      const g = this.c.segs[s.seg];
      // (a fight announces itself when it starts)
      if (g && g.k !== 'arena') {
        this.banner.setText(BANNER[g.k]);
        this.bannerT = 0;
      }
    }
  }

  update(dt: number, s: SimState, rm: boolean) {
    const U = this.st.U;
    const L = this.st.L;
    const mode = modeOf(this.c, s);
    // --- streaks: wind past a runner, rushing air up past a diver
    const live = s.dead === 0 && !s.done && !s.walking;
    if (!rm && live && (mode === 'run' || (mode === 'dive' && !s.grounded))) {
      const want = mode === 'run' ? 10 : 14;
      if (this.streaks.length < want && this.rand() < dt * 30) {
        if (mode === 'run') {
          this.streaks.push({ x: this.st.cx + VIEW_W / 2 + 0.5, y: s.y + 0.2 + this.rand() * 3.4, len: 0.8 + this.rand() * 1.6, t: 0, life: 0.5, v: -24 - this.rand() * 10, vert: false });
        } else {
          this.streaks.push({ x: this.st.cx - VIEW_W / 2 + this.rand() * VIEW_W, y: this.st.cy - VIEW_H / 2, len: 1 + this.rand() * 2.4, t: 0, life: 0.6, v: 30 + this.rand() * 12, vert: true });
        }
      }
    }
    const f = this.fx;
    f.clear();
    this.streaks = this.streaks.filter((q) => {
      q.t += dt;
      if (q.vert) q.y += q.v * dt;
      else q.x += q.v * dt;
      if (q.t > q.life) return false;
      const a = Math.sin((q.t / q.life) * Math.PI) * 0.45;
      f.lineStyle(Math.max(1, U * 0.05), 0xffffff, a);
      if (q.vert) f.lineBetween(q.x * U, -q.y * U, q.x * U, -(q.y + q.len) * U);
      else f.lineBetween(q.x * U, -q.y * U, (q.x + q.len) * U, -q.y * U);
      return true;
    });
    // --- banner as a stretch begins
    if (this.bannerT >= 0) {
      this.bannerT += dt;
      const k = this.bannerT;
      const a = k < 0.15 ? k / 0.15 : k > 1.1 ? Math.max(0, 1 - (k - 1.1) / 0.3) : 1;
      const sc = rm ? 1 : 1 + Math.max(0, 0.25 - k) * 1.6;
      this.banner
        .setPosition(L.W / 2, L.H * 0.3)
        .setFontSize(Math.round(Math.min(L.colW, L.H * 0.6) * 0.11))
        .setAlpha(a)
        .setScale(sc);
      if (k > 1.4) this.bannerT = -1;
    }
    // --- the journey strip: each stretch in its colour, Hanuman's place on it
    const sg = this.strip;
    sg.clear();
    const w = L.colW * 0.6;
    const x0 = L.colX + (L.colW - w) / 2;
    const y = L.H - Math.max(10, L.H * 0.022);
    const h = Math.max(4, L.H * 0.007);
    for (const q of this.c.segs) {
      const a = x0 + (q.j0 / this.total) * w;
      const b = x0 + (q.j1 / this.total) * w;
      sg.fillStyle(0x000000, 0.35).fillRect(a, y - 1, b - a, h + 2);
      sg.fillStyle(STRIP[q.k], 0.85).fillRect(a + 1, y, Math.max(1, b - a - 2), h);
    }
    const hx = x0 + (Math.min(this.total, heroJ(this.c, s)) / this.total) * w;
    sg.fillStyle(0xffffff, 1).fillCircle(hx, y + h / 2, h * 1.3);
    sg.lineStyle(2, 0x3a1a08, 1).strokeCircle(hx, y + h / 2, h * 1.3);
  }

  /** 0..1 along the whole journey. */
  progress(s: SimState) {
    return Math.max(0, Math.min(1, heroJ(this.c, s) / this.total));
  }
}
