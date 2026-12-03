// Chapter metadata for the whole 30-day season (Valmiki Ramayana:
// Bala, Kishkindha, Sundara and Yuddha Kanda — the Sanjeevani episode).

export type Act = { n: number; title: string; mood: string; days: [number, number] };

export const ACTS: Act[] = [
  { n: 1, title: 'The Child Who Leapt for the Sun', mood: 'joy, first fall, the curse', days: [1, 4] },
  { n: 2, title: 'The Forgotten One', mood: 'an ordinary vanara', days: [5, 10] },
  { n: 3, title: 'The Search', mood: 'failure and despair', days: [11, 16] },
  { n: 4, title: 'Remembering', mood: 'the great rise', days: [17, 19] },
  { n: 5, title: 'The Ocean Trials', mood: 'tests on the way', days: [20, 22] },
  { n: 6, title: 'Lanka', mood: 'triumph, capture, comeback', days: [23, 27] },
  { n: 7, title: 'The Mountain', mood: 'darkest night, final victory', days: [28, 30] },
];

export type Chapter = {
  day: number;
  title: string;
  act: number;
  /** one line for the story map / locked medallion */
  teaser: string;
  /** "Yesterday: …" recap shown to returning players before the next chapter */
  recap: string;
  /** emblem drawn on the story-map medallion */
  emblem: 'sun' | 'bolt' | 'lotus' | 'leaf' | 'hill' | 'bow' | 'princes' | 'fire' | 'fort' | 'rain' | 'path' | 'dune' | 'cave' | 'hourglass' | 'shore' | 'vulture' | 'wave' | 'mountain' | 'leap' | 'gold' | 'serpent' | 'shadow' | 'gate' | 'moon' | 'ring' | 'rope' | 'flame' | 'arrow' | 'herb' | 'dawn';
};

export const CHAPTERS: Chapter[] = [
  { day: 1, title: 'The Fruit in the Sky', act: 1, emblem: 'sun', teaser: 'A hungry child mistakes the rising sun for a ripe fruit.', recap: 'Yesterday: the child of the wind leapt for the sun.' },
  { day: 2, title: "Indra's Thunderbolt", act: 1, emblem: 'bolt', teaser: 'The king of the gods rides out to stop him.', recap: 'Yesterday: the Vajra struck, and the child fell.' },
  { day: 3, title: 'Gifts of the Gods', act: 1, emblem: 'lotus', teaser: 'The Wind God grieves; every god brings a boon.', recap: 'Yesterday: the gods gave their gifts — to grow vast, or small as a seed.' },
  { day: 4, title: "The Sages' Curse", act: 1, emblem: 'leaf', teaser: 'Too much play in the forest of the sages.', recap: 'Yesterday: "You will forget your strength, until someone reminds you."' },
  { day: 5, title: 'Rishyamukha', act: 2, emblem: 'hill', teaser: 'Years later. An exiled king, a loyal minister, no powers.', recap: 'Yesterday: Hanuman, ordinary now, guarded Sugriva on the hill.' },
  { day: 6, title: 'Two Strangers in Bark', act: 2, emblem: 'bow', teaser: 'Two archers walk through the forest. Who are they?', recap: 'Yesterday: Hanuman met Rama and Lakshmana, and spoke with grace.' },
  { day: 7, title: 'Carrying the Princes', act: 2, emblem: 'princes', teaser: 'A heavy, holy climb — and a flicker of old strength.', recap: 'Yesterday: carrying the princes, Hanuman felt his strength stir — once.' },
  { day: 8, title: 'Fire Witness', act: 2, emblem: 'fire', teaser: 'An alliance sworn before a sacred fire.', recap: 'Yesterday: Rama and Sugriva became friends before the fire.' },
  { day: 9, title: "Vali's Fortress", act: 2, emblem: 'fort', teaser: 'The walls of Kishkindha, and the guards of Vali.', recap: 'Yesterday: Kishkindha changed its king.' },
  { day: 10, title: 'The Army Gathers', act: 2, emblem: 'rain', teaser: 'The monsoon ends. The vanara hosts arrive.', recap: 'Yesterday: the rains ended and the army gathered.' },
  { day: 11, title: 'The Southern Party', act: 3, emblem: 'path', teaser: 'With Angada and Jambavan, south into the Vindhyas.', recap: 'Yesterday: the southern party set out.' },
  { day: 12, title: 'Thirsty Lands', act: 3, emblem: 'dune', teaser: 'Heat shimmer hides the path.', recap: 'Yesterday: the desert nearly swallowed them.' },
  { day: 13, title: "Swayamprabha's Cave", act: 3, emblem: 'cave', teaser: 'A golden cave where only a little light reaches.', recap: 'Yesterday: an ascetic led them out of the golden cave.' },
  { day: 14, title: 'The Deadline Passes', act: 3, emblem: 'hourglass', teaser: "Sugriva's month is over. Everything crumbles.", recap: 'Yesterday: the month ran out.' },
  { day: 15, title: 'Rock Bottom', act: 3, emblem: 'shore', teaser: 'A lonely shore. Angada wants to give up.', recap: 'Yesterday: on the lonely shore, hope went quiet.' },
  { day: 16, title: "The Vulture's Word", act: 3, emblem: 'vulture', teaser: 'An old vulture on the cliff knows something.', recap: 'Yesterday: Sampati said, "She is in Lanka."' },
  { day: 17, title: 'Who Can Leap the Ocean?', act: 4, emblem: 'wave', teaser: 'Every vanara names his leap. Hanuman stays silent.', recap: 'Yesterday: no one could leap the ocean.' },
  { day: 18, title: 'Jambavan Reminds You', act: 4, emblem: 'mountain', teaser: '"Son of the Wind, remember who you are."', recap: 'Yesterday: Hanuman remembered.' },
  { day: 19, title: 'The Leap', act: 4, emblem: 'leap', teaser: 'One leap across the ocean, carried by the whole army.', recap: 'Yesterday: the leap began.' },
  { day: 20, title: 'Mainaka', act: 5, emblem: 'gold', teaser: 'A golden mountain offers rest. Duty says fly on.', recap: 'Yesterday: Hanuman refused to rest.' },
  { day: 21, title: 'Surasa', act: 5, emblem: 'serpent', teaser: 'The serpent mother grows as you grow.', recap: 'Yesterday: grown tiny, Hanuman passed through Surasa.' },
  { day: 22, title: 'Simhika', act: 5, emblem: 'shadow', teaser: 'Something grabs your shadow from below.', recap: 'Yesterday: Simhika let go of his shadow.' },
  { day: 23, title: 'Lankini', act: 6, emblem: 'gate', teaser: 'The guardian of the golden city.', recap: 'Yesterday: the gate of Lanka opened.' },
  { day: 24, title: 'Lanka by Night', act: 6, emblem: 'moon', teaser: 'Small as a cat, through lamp-lit palaces.', recap: 'Yesterday: not Sita — the search went on.' },
  { day: 25, title: 'Ashoka Grove', act: 6, emblem: 'ring', teaser: "Under the Ashoka tree, Rama's ring.", recap: 'Yesterday: Sita received the ring.' },
  { day: 26, title: 'Bound', act: 6, emblem: 'rope', teaser: "Indrajit's weapon. Dragged before Ravana.", recap: 'Yesterday: bound, and mocked in Ravana’s court.' },
  { day: 27, title: 'Lanka Burns', act: 6, emblem: 'flame', teaser: 'They set his tail on fire. A mistake.', recap: 'Yesterday: every roof he touched caught fire.' },
  { day: 28, title: 'Lakshmana Falls', act: 7, emblem: 'arrow', teaser: 'Only the Sanjeevani herb, before dawn.', recap: 'Yesterday: Lakshmana fell. The race north began.' },
  { day: 29, title: 'The Mountain', act: 7, emblem: 'herb', teaser: 'Which herb? Then lift the whole mountain.', recap: 'Yesterday: he lifted the mountain itself.' },
  { day: 30, title: 'Before Dawn', act: 7, emblem: 'dawn', teaser: 'Race the sunrise. Bring the mountain home.', recap: 'Yesterday: Lakshmana lived.' },
];

export const SEASON_DAYS = 30;
/** Day 1 = Dec 9 2026, the first judging day (Dec 9–16 → Days 1–8). Mods can move it from the subreddit menu. */
export const DEFAULT_SEASON_START = '2026-12-09';

export const chapter = (day: number): Chapter => CHAPTERS[Math.max(1, Math.min(30, day)) - 1] ?? CHAPTERS[0]!;

export const RANK_TITLES = ['Vanara', 'Scout', 'Messenger', 'Minister', 'Rama-doota', 'Mahavira'] as const;

/** Season rank from completed chapters + streak. */
export const rankTitle = (totalChapters: number, streak: number): string => {
  const score = totalChapters + streak;
  const i = score >= 40 ? 5 : score >= 24 ? 4 : score >= 14 ? 3 : score >= 7 ? 2 : score >= 3 ? 1 : 0;
  return RANK_TITLES[i] ?? 'Vanara';
};

const DAY_MS = 86400000;

export const parseDate = (iso: string): number => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return Date.UTC(2026, 11, 9);
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
};

/** Day number (1..30) for a given instant. Before the season → 1. */
export const dayFor = (nowMs: number, seasonStartIso: string): number => {
  const d = Math.floor((nowMs - parseDate(seasonStartIso)) / DAY_MS) + 1;
  return Math.max(1, Math.min(SEASON_DAYS, d));
};

/** UTC date (ms) on which `day` unlocks. */
export const unlockDate = (day: number, seasonStartIso: string): number => parseDate(seasonStartIso) + (day - 1) * DAY_MS;

export const formatUnlock = (day: number, seasonStartIso: string): string => {
  const d = new Date(unlockDate(day, seasonStartIso));
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[d.getUTCMonth()]} ${d.getUTCDate()}`;
};

/** UTC day index (days since epoch) — used for streaks. */
export const utcDayIndex = (nowMs: number) => Math.floor(nowMs / DAY_MS);

export const medalFor = (ms: number, falls: number, parSec: number): 'gold' | 'silver' | 'bronze' => {
  if (ms <= parSec * 1000 && falls === 0) return 'gold';
  if (ms <= parSec * 1300) return 'silver';
  return 'bronze';
};

export const jaiFor = (motes: number, falls: number, invaded: boolean) => (10 + motes + (falls === 0 ? 10 : 0)) * (invaded ? 2 : 1);
export const jaiTarget = (players: number) => 500 + 25 * players;
