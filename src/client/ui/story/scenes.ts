// Scene lookup: (day, phase, index) → painted scene, plus chapter signature art.
import { ACT1 } from './art/scenes1';
import { ACT2 } from './art/scenes2';
import { LATER, LATER_LINES } from './art/scenes3';
import { MORE_LINES } from './art/scenes4';
import { fitStage, renderScene, STAGE_H, STAGE_W, type SceneFn } from './art/stage';

export type Phase = 'pre' | 'post';

const PER_LINE: Record<string, SceneFn> = {
  ...ACT1,
  ...ACT2,
  ...LATER_LINES,
  ...MORE_LINES,
  // Days 8–10: the chapter paintings keep their own lines
  '8pre1': ACT2['8']!,
  '9pre0': ACT2['9']!,
  '10pre1': ACT2['10']!,
};

/** the chapter's signature moment (used by result card / story map) */
const SIGNATURE: Record<number, string> = { 1: '1pre1', 2: '2pre1', 3: '3post0', 4: '4pre1', 5: '5pre0', 6: '6pre0', 7: '7pre0' };

const clampDay = (day: number) => Math.max(1, Math.min(30, Math.round(day) || 1));

/** resolve a scene + its variant for a panel line */
export const sceneFor = (day: number, phase: Phase, index: number): { fn: SceneFn; v: number; cam: number } => {
  const d = clampDay(day);
  const max = phase === 'pre' ? 2 : 1;
  for (let i = Math.min(Math.max(0, index), max); i >= 0; i--) {
    const fn = PER_LINE[`${d}${phase}${i}`];
    if (fn) return { fn, v: d <= 7 ? index : phase === 'pre' ? 0 : index + 1, cam: 0 };
  }
  const sig = signatureFn(d);
  return { fn: sig, v: phase === 'pre' ? 0 : index + 1, cam: d <= 7 ? 0 : phase === 'pre' ? index : index + 1 };
};

const signatureFn = (day: number): SceneFn => {
  const d = clampDay(day);
  const key = SIGNATURE[d];
  return (key ? PER_LINE[key] : undefined) ?? ACT2[String(d)] ?? LATER[d] ?? ACT1['1pre1']!;
};

const seedOf = (day: number, phase: Phase, index: number) => day * 31 + (phase === 'pre' ? 0 : 17) + index * 7;

type View = { x: number; top: number; w: number; h: number };

/** signature chapters: later lines get a closer "camera" on the same painting */
const camera = (f: View, v: number): View => {
  if (v <= 0) return f;
  const z = v % 2 ? 1.32 : 1.18;
  const w = f.w / z;
  const h = f.h / z;
  const fx = v % 2 ? 0.5 : 0.3;
  return { x: f.x + (f.w - w) * fx, top: f.top + (f.h - h) * 0.72, w, h };
};

/** panel art sized for a screen (pw × ph px); `anchor` = where the stage floor sits */
export const paintPanelFor = (day: number, phase: Phase, index: number, pw: number, ph: number, anchor = 0.72) => {
  const { fn, v, cam } = sceneFor(day, phase, index);
  return renderScene(fn, { ...camera(fitStage(pw, ph, anchor), cam), layered: true, grainOp: 0.45, seed: seedOf(day, phase, index), v, focusAnchor: anchor });
};

/** 400×240 painted panel (no frame) */
export const paintPanel = (day: number, phase: Phase, index: number) => {
  const { fn, v, cam } = sceneFor(day, phase, index);
  const f = camera({ x: 0, top: 0, w: STAGE_W, h: STAGE_H }, cam);
  return renderScene(fn, { ...f, grainOp: 0.45, seed: seedOf(day, phase, index), v });
};

/** framed 400×240 signature painting for a chapter */
export const paintChapterArt = (day: number) =>
  renderScene(signatureFn(day), { x: 0, top: 0, w: STAGE_W, h: STAGE_H, framed: true, seed: clampDay(day) * 13, v: 0 }).replace(
    'preserveAspectRatio="xMidYMid slice"',
    'preserveAspectRatio="xMidYMid meet"',
  );
