// Narrator voice lines that actually ship in public/voice/. Record a real human
// voice (SPEC §4.0 #2), drop `dayNN_{pre|post}K.mp3` into public/voice/, and
// list the file name here. Unlisted lines are never requested (no 404 noise).
export const VOICE_FILES: ReadonlySet<string> = new Set<string>([]);

export const voiceFile = (day: number, phase: 'pre' | 'post', line: number): string | null => {
  const name = `day${String(day).padStart(2, '0')}_${phase}${line}.mp3`;
  return VOICE_FILES.has(name) ? `/voice/${name}` : null;
};
