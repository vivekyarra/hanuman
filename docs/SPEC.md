# HANUMAN: THE LEAP — Complete Build Spec

> **For Claude Code:** This file is the single source of truth. Build the game described here as a **Devvit Web** app for Reddit's *Game of the Day Hackathon*. Work autonomously, milestone by milestone (Section 14). When something is ambiguous, choose the option that makes the **first 60 seconds of play feel great on a phone**. Never stop at a plan — ship working code after every milestone.

---

## 0. One-line pitch

**A daily, one-thumb vertical leaping game where you ARE Hanuman — from the child who leapt for the sun, through the curse that made him forget his powers, to the night he lifted a mountain to save Lakshmana. 30 chapters, one per day; the whole subreddit climbs beside you as a living vanara army.**

---

## 1. Hackathon facts (do not violate these)

| Item | Value |
|---|---|
| Event | Reddit's Game of the Day Hackathon (Devpost) — `redditgameofday2026.devpost.com` |
| Deadline | **Dec 8, 2026, 6:00 PM PST = Dec 9, 2026, 7:30 AM IST** |
| Judging | Dec 9–16. Winners Dec 17. |
| Target prize | **Best Daily Game — $15,000** (also eligible: 10× Honorable Mentions $1,000) |
| Platform | Must run on **Devvit Web** inside Reddit (interactive post). Not running on Reddit = cannot place. |
| Submit | (1) App listing link on developers.reddit.com, (2) link to subreddit + **public demo post** running the game. Judges score **from the demo post only** → it must be self-explanatory. (3) Optional: developer feedback survey. |
| Publishing | **Do NOT publish the app** (no `devvit publish`). Upload + playtest only; app may stay private. |
| Rules | Must comply with Devvit Rules. Don't use Snoo or Reddit trademarks as characters. |

### Judging criteria (design every decision against these)
1. **Delightful UX** — exciting layouts/themes; easy and fun to discover what the app offers.
2. **Polish** — as close to publishable as possible; judges understand everything by playing the demo post.
3. **Reddit-y** — community-minded, own identity, brings people together. *Not* "about Reddit".
4. **Daily Content** — recurring content, challenges, intrigue; smart use of fresh content.

### What judges explicitly say they reward
- **Intuitive onboarding:** meaningful play fast; contextual hints, never walls of text.
- **Visual craft:** clear identity, accessible contrast, legible text, uncluttered controls, responsive feedback. No unstyled generic components.
- **Calibrated daily content:** fresh, bite-sized, fair, solvable, a good difficulty curve.
- **Focused gameplay:** start screen = name, description, date, stats. No clutter during play.
- **Clear end state:** ONE result card with stats, streak, a place to comment, a subscribe prompt.

### What judges explicitly penalize
- **"AI slop"**: generic look, UI not fitting the viewport, no identity. → Our art must look hand-crafted and Indian-folk-art specific (Section 9).
- **On-the-nose Reddit theming** (karma, Snoo, subreddits as gameplay). → None.
- **Common ideas / clones** of popular games. → We borrow *proven ingredients* from the previous winner (Section 2) but the game, story, mechanics and art are ours.

---

## 2. Research: why the previous $15,000 winner won (and what we take from it)

**Soul Thieves** (by u/Mean-Lavishness-1648, "Levasho") won the **$15,000 grand prize** at an earlier Reddit hackathon (27 days of work, his first game, built with Phaser on Devvit):
- **Pixel-art platformer**: climb a dark, trap-filled **tower** as fast as possible.
- **Controls**: click/tap **right of the character → jump right**, **left → jump left**. Simple but deeply satisfying.
- **Hazards**: spike floors, crumbling platforms, electrified surfaces, traps that hide part of the screen (forces memorization).
- **Competitive**: other Redditors' characters visible climbing alongside you in real time.
- **Boss**: beat the tower owner's time → fight the **Core Warden** → chance to **steal Souls** or the **Flame Core**.
- **Ownership loop**: Flame Core lets you **build your own tower**; you earn Souls whenever players die in it; Souls upgrade the tower.
- Results: 1,100+ players, 770 towers built, 5,000+ players peak day. The dev "couldn't stop playing my own game".

**Other recent winners** (Reddit hackathons 2025–2026): BridgeDit (3D bridge puzzles + player levels), Sneakle, SerpenTiles, krawlings, Sketchy Solutions, Cattack! (card game, hand-drawn), Hearthvale (shared village per subreddit), Delta-V Racing (race other players' recorded runs), Gradient Descent, Myndrot, Chook (community feeds a chicken). **Common thread:** a crisp core verb, strong visual identity, polish, other players' presence, and a reason to return daily.

**Ingredients we keep (adapted):**
| Winner ingredient | Our version |
|---|---|
| Tap-left / tap-right jump | Tap left/right half of the screen = **leap** left/right. The ONLY control. |
| Trap-filled vertical climb | Each chapter = a vertical climb (sky, mountains, ocean, Lanka walls, Himalayas) |
| Other Redditors climbing beside you in real time | **Changed on purpose:** the climb is uninterrupted (just you and the story). Competition comes **after**: your rank among today's vanaras, today's top 3, a "where the army fell" map, and "watch today's best climb". |
| Boss | One boss per act (Indra's Vajra, Surasa, Simhika, Lankini, Indrajit…) |
| Steal / ownership loop | **Ravana's Traps** (Section 7.6): set a trap in tomorrow's climb, earn Lanka Gold when others fall to it |

**What Soul Thieves lacked and we add:** a true **daily structure** (30 dated chapters, same level for everyone each day), a **story with falls and rises**, **powers you trigger by leaping through seals (GROW / SHRINK) — still one tap**, and a **unique cultural art identity**.

---

## 3. The game in one minute (what a judge experiences)

1. In the feed they see a painted card: *"HANUMAN: THE LEAP — Day 1 of 30: The Fruit in the Sky"*, a sun, a small monkey child, and **[ LEAP ]**. A line under it: *"412 vanaras climbed today · Jai meter 63%"*.
2. Tap → expanded view → 3-second painted story panel ("A child sees the rising sun and thinks it is a ripe fruit…") → **gameplay starts immediately**. A pulsing hand shows "tap here ↗".
3. They leap cloud to cloud upward with **one tap left or right**, collect sun-motes, dodge birds and wind. ~60–120 s.
4. They reach the sun → painted finale panel → **one result card**: time, falls, motes, rank today, streak, "+X to the Jai meter", buttons: **Share to comments**, **Story Map**, **Join r/HanumanLeap**.
5. Story Map shows 30 chapters as a painted scroll; Days 1–7 playable, the rest locked with titles & dates → intrigue.

---

## 4. Story — 30 chapters in 7 acts (Valmiki Ramayana, Kishkindha & Sundara Kanda + Sanjeevani)

The story arc is **rise → fall → forgotten → despair → remembering → triumph → capture → comeback → darkest night → victory**. Each day = one playable chapter (a climb) + a short painted story panel before and after (2–3 lines each, max ~25 words per panel). **The player plays Hanuman.**

**Tone rule:** devotional, heroic, respectful. Rama, Sita, Hanuman are never comic, never shown dying, never used for jokes. Failing a level = "Hanuman gathers his strength…" + retry. Story defeats are cutscenes, not player failures.

### 4.0 How the story reaches the player (4 layers — text first, voice as a bonus)
Most people scroll Reddit on mobile **with sound off**, so the story must work silently; voice makes it richer for those with sound on.

1. **Painted story panels (always, mandatory).** Before the climb: max **3 panels**; after: max **2 panels**. Each panel = one painted scene + **one or two short lines (≤ 20 words total)** in large text (≥ 18 px) on a cream paper strip. Tap anywhere to continue; auto-advance after 4 s; **Skip** (top-right) always visible. Returning players see a 1-line recap first: *"Yesterday: the Vajra struck, and the child fell."*
2. **Narrator voice (if sound is on).** One warm human storyteller voice, like a grandparent telling the Ramayana at night, reads each panel line (8–15 s total per chapter). **Record a real human voice** (the developer or a friend), not robotic text-to-speech — an obviously AI voice reads as "AI slop" to judges. Bundle as small Opus/MP3 files (~24 kbps mono, ~30–60 KB per line) in `public/voice/dayNN_panelK.mp3`. Subtitles are the panel text itself. If a voice file is missing, the panel just shows text (never blocks). Hindi voice track = post-hackathon option.
3. **Show, don't tell — inside the level (no words).** The story continues while you play: on Day 1 the sun grows bigger and warmer as you climb; on Day 2 Indra's white elephant appears on the horizon and thunder rolls before the first strike; on Day 4 the Shakti flame shudders and drains with a low drum and the seals crack; on Day 18 every ledge makes Hanuman visibly bigger. A small number of **in-world speech bubbles** (max 4 per level, ≤ 6 words, e.g. Jambavan: *"Remember who you are."*) appear at key heights without stopping play.
4. **Music that follows the emotion.** Joyful dawn melody (Days 1, 3), drums and tension (bosses), near-silence with a single flute (Day 15, rock bottom), a big rising swell when powers return (Day 18).

Plus outside the game: each **daily Reddit post** carries the chapter's 2-line story as its title/text fallback, so even people who don't tap see the saga continuing in their feed.

### Powers bar (the visual spine of the arc)
A small painted **Shakti bar** (flame) at top-left. Its level follows the story:
- Days 1–2: half (child's natural strength) · Day 3: **FULL** (gods' boons) · Day 4: drains to **EMPTY** mid-level (the curse) · Days 5–6: empty · Day 7: one **flicker** · Days 8–17: empty (ordinary) · Day 18: **FULL forever**.
Seals (5.1b) only work when the bar allows; otherwise they appear cracked.

### ACT 1 — THE CHILD WHO LEAPT FOR THE SUN (Days 1–4) — joy, first fall, the curse
| Day | Title | Story (pre / post) | Level |
|---|---|---|---|
| 1 | **The Fruit in the Sky** | Pre: "Dawn. A hungry child of the wind sees the rising sun — a ripe, glowing fruit." Post: "The sky itself trembles. Who dares to reach the sun?" | Sky ascent. Clouds (solid, drifting, dissolving), birds (knock you sideways), wind gusts. Collect sun-motes. Finish = touch the sun. **Tutorial level, very forgiving.** |
| 2 | **Indra's Thunderbolt** | Pre: "Indra, king of the gods, rides out on his white elephant." Post (cutscene): "The Vajra strikes. The child falls from the sky." | Ascent with **boss: Indra's Vajra** — telegraphed lightning lanes (flash 0.8 s, then strike). At the top the scripted strike + painted fall cutscene. |
| 3 | **Gifts of the Gods** | Pre: "Grieving, the Wind God stops all breath in the world. The gods come to heal his son." Post: "Every god gives a boon. The child can grow as vast as a mountain, or small as a seed." | Wind-current level. Collect **3 boons** (glowing seals). After boon 1 the first **sun-seal** appears: leap through it → grow → smash a storm-cloud wall. After boon 2 the first **lotus-seal**: leap through → shrink → slip through a narrow gap. Still just taps. Shakti bar fills. |
| 4 | **The Sages' Curse** | Pre: "Full of power and play, the child tumbles through the forest of the sages." Post: "'You will forget your strength,' they say, 'until someone reminds you.'" | Forest treetop climb using seals playfully (shake fruit trees, scatter leaves — never harm). **Midway**: a painted moment, the Shakti bar drains; rest of climb with plain leaps only, harder. |

### ACT 2 — THE FORGOTTEN ONE (Days 5–10) — an ordinary vanara
| Day | Title | Level |
|---|---|---|
| 5 | **Rishyamukha** | Years later. Hanuman serves Sugriva, exiled on Rishyamukha hill. Plain rocky climb, rockfalls, crumbling ledges. No powers. Teaches "you are ordinary now". |
| 6 | **Two Strangers in Bark** | Two archers come through the forest. Hanuman goes down to meet them, disguised as a scholar. **Descent level** (reverse direction) → at the bottom a **speech choice** (3 options; the gracious, truthful greeting wins bonus; Rama praises Hanuman's speech — canon). |
| 7 | **Carrying the Princes** | Hanuman carries Rama and Lakshmana up to Sugriva. **Heavier jumps** (−20% height). At the last cliff the Shakti bar **flickers** — one sun-seal glows and works, letting him grow once. Emotional beat: first touch of the old strength. |
| 8 | Fire Witness | Alliance of Rama and Sugriva before a sacred fire. Climb with fire-ember hazards; collect the 5 dropped ornaments of Sita (canon). |
| 9 | Vali's Fortress | Kishkindha walls; Vali's guards patrol; timing level. |
| 10 | The Army Gathers | Monsoon ends; vanara hosts arrive. Rain-slick platforms (low friction). |

### ACT 3 — THE SEARCH (Days 11–16) — failure and despair
| Day | Title | Level |
|---|---|---|
| 11 | The Southern Party | Leave with Angada and Jambavan. Vindhya forest climb. |
| 12 | Thirsty Lands | Desert cliffs; heat shimmer hides platforms briefly (screen-hiding trap). |
| 13 | Swayamprabha's Cave | Enchanted golden cave — **dark level**, only a small circle of light around Hanuman. |
| 14 | The Deadline Passes | Sugriva's month is over. Every platform crumbles faster. Hardest pre-power level. |
| 15 | **Rock Bottom** | Angada wants to give up his life. Short, quiet, slow climb up a lonely shore cliff; ends in silence. (Low point.) |
| 16 | The Vulture's Word | Sampati, the old vulture, lives on the cliff top: "She is in Lanka." Climb to him. Hope returns. |

### ACT 4 — REMEMBERING (Days 17–19) — the great rise
| Day | Title | Level |
|---|---|---|
| 17 | Who Can Leap the Ocean? | Each vanara says how far he can leap. Hanuman stays silent, thinking he is ordinary. Mini challenge: shore cliff climb; the ocean at the top is impossibly far. |
| 18 | **Jambavan Reminds You** | "Son of the Wind, why are you silent? Remember who you are." **Shakti bar fills to FULL permanently.** Climb Mount Mahendra growing larger with each ledge. Big music swell. |
| 19 | **The Leap** | Horizontal-vertical flight across the ocean (auto-forward scroll, tap left/right = up/down lanes). **Community moment:** today's total community Jai adds speed/glow. |

### ACT 5 — THE OCEAN TRIALS (Days 20–22)
| 20 | Mainaka | A golden mountain rises and offers rest. **Temptation**: resting pads give a speed penalty; flying past them gives "Duty" bonus. |
| 21 | Surasa | Serpent mother blocks the sky; she grows if you grow. **Win by SHRINK**: leap through a lotus-seal, go tiny, fly in and out of her mouth through a timed gap. Boss. |
| 22 | Simhika | A demoness grabs your shadow (your shadow drags you down). Boss: move so your shadow avoids her grasp zones, then leap through the sun-seal to grow and break free. |

### ACT 6 — LANKA (Days 23–27) — triumph, capture, comeback
| 23 | Lankini | Guardian of the golden city's gate. Boss on the walls. |
| 24 | Lanka by Night | Stealth climb, lotus-seals **SHRINK** you to cat-size, avoid lamp-light cones. Twist: you find a sleeping queen — "Is this Sita?" No — it is Mandodari. (Choice; no penalty, a lesson.) |
| 25 | **Ashoka Grove** | Find Sita under the Ashoka tree; give Rama's ring; receive her hair-jewel. Emotional heart. Gentle level. |
| 26 | **Bound** | Fight in the grove; Indrajit's Brahmastra binds you. Level ends with a cutscene: dragged before Ravana and mocked. (Defeat.) |
| 27 | **Lanka Burns** | They set your tail on fire. **Comeback level**: leap rooftop to rooftop, every roof you touch catches fire. **Community map:** all players' fires light one shared map of Lanka. |

### ACT 7 — THE MOUNTAIN (Days 28–30) — darkest night, final victory
| 28 | Lakshmana Falls | Battle; Lakshmana is struck. Healer Sushena: "Only the Sanjeevani herb, before dawn." Race north. |
| 29 | **The Mountain** | Himalaya climb; you cannot tell which herb → a giant sun-seal makes you **GROW and lift the whole mountain**. On the way back Bharata, mistaking you for a demon, shoots you down — one last fall — you rise again. |
| 30 | **Before Dawn** | Final flight carrying the mountain, racing the sunrise. Lakshmana lives. Rama embraces Hanuman ("as dear to me as my brother Bharata"). Season card. **Community:** total season Jai decides how golden the final sunrise is. |

**Hackathon scope:** Days **1–7 fully built and polished**. Days 8–30 appear on the Story Map with title + date + one-line teaser, locked. (Build 8–10 if time remains.)

---

## 5. Controls — exact specification

### 5.0 Design principle — ONE gesture, zero learning
Think like an Apple product designer: **the entire game is played with one gesture — a tap.** No on-screen buttons during play, no holds, no swipes, no double-taps, no combos. A 6-year-old and a 70-year-old must both understand it in the first second. If any future feature needs a second gesture, **pivot the feature, not the controls.**

### 5.1 The only control
- **Tap the LEFT half of the screen → Hanuman leaps up-left.**
- **Tap the RIGHT half of the screen → Hanuman leaps up-right.**
- That's it. (Split at the screen's vertical center line, not at Hanuman's position — simpler to explain and to hit without looking.)
- Desktop: click left/right half, or **← / →** keys. **Esc** = pause (the only other key).
- The only on-screen UI during play: a small pause icon (top-right). Tapping it never triggers a leap.
- First-time hint: two soft painted hands pulse on the left and right halves with the word **"Tap"** for the first 2 leaps, then fade forever.
- Use Pointer Events on the canvas with `touch-action: none` on the game container only, so Reddit scrolling outside the game isn't broken. Ignore extra touches (only the first pointer-down per 80 ms counts).

### 5.1b Powers without extra controls (GROW / SHRINK are *places*, not buttons)
Hanuman's powers happen **automatically when he leaps through a glowing seal** — the player still only taps:
- **Golden sun-seal (Mahima) → GROW.** Leaping through it makes Hanuman giant for 2 s: smashes brittle walls/boulders, ignores small hazards. Spectacle + route choice.
- **Blue lotus-seal (Anima) → SHRINK.** Leaping through it makes Hanuman tiny for 3 s: fits narrow gaps, hides from lamp-light/guards.
- The skill is **choosing your route** (do I go through the seal or around it?) and **timing**, never remembering a control.
- When the story says powers are forgotten (Days 4–17), seals appear **dull and cracked** and do nothing — the player *sees* the loss.
- Each power's first appearance is in a safe spot with a 2-word hint painted in the world ("Leap through").

### 5.2 Leap physics (fixed timestep, deterministic — see 10.3)
All numbers in **world units (wu)**; level width = **9 wu**; 1 wu ≈ 1/9 of screen width.
| Param | Value |
|---|---|
| Simulation tick | 60 Hz fixed step, integer tick counter |
| Gravity | 38 wu/s² |
| Leap impulse | vy = +15.5 wu/s (up), vx = ±4.2 wu/s |
| Air control | none (commit to your leap — skill!) |
| Leap allowed | when grounded OR within 6 ticks of leaving ground (coyote) OR when touching a wall (wall-leap goes away from the wall) |
| Input buffer | a tap up to 6 ticks before landing is executed on landing |
| Max fall speed | 22 wu/s |
| Hanuman normal size | 0.8 × 0.9 wu hitbox |
| GROW (sun-seal) | triggered by touching a sun-seal; scale ×2.2 over 10 ticks; lasts 120 ticks; while big: breaks *brittle* blocks & boulders, immune to small hazards (birds, embers), leap vx ×0.8, gravity ×1.2; shrinks back over 10 ticks |
| SHRINK (lotus-seal) | triggered by touching a lotus-seal; scale ×0.4; lasts 180 ticks; fits 0.5 wu gaps, hidden from lamp/guard vision, leap impulse ×0.85 |
| Seals when powers are forgotten | rendered cracked/dull; no effect |
| Death | touching lethal hazard or falling below camera bottom by 2 wu → respawn at last **checkpoint shrine** after 0.6 s; +1 "fall" |

### 5.3 Camera
- Vertical follow with dead-zone: camera only rises (never scrolls down except in Descent levels); Hanuman kept at 40% from bottom.
- **Rising doom** in some levels (lava, flood, darkness) moving up at a set speed for tension.
- Screen shake 4 px on landing big, 10 px on boss hits. Respect `prefers-reduced-motion` (disable shake/flash).

---

## 6. Level content system

### 6.1 Level data format (`src/shared/levels/dayNN.ts`)
Hand-authored TypeScript objects (no external files, no fetch):
```ts
export type Tile =
  | { k: 'plat'; x: number; y: number; w: number; type?: 'solid'|'cloud'|'crumble'|'moving'|'ice'|'brittle' ; move?: {dx:number; dy:number; period:number} }
  | { k: 'hazard'; x: number; y: number; w: number; h: number; type: 'spike'|'thorn'|'fire'|'lightning'|'ember' }
  | { k: 'mote'; x: number; y: number }
  | { k: 'shrine'; x: number; y: number }          // checkpoint
  | { k: 'wind'; x: number; y: number; w: number; h: number; fx: number; fy: number }
  | { k: 'enemy'; x: number; y: number; type: 'bird'|'guard'|'boulder'|'rakshasa'; path?: number[] }
  | { k: 'gap'; x: number; y: number; w: number }   // shrink-only passage
  | { k: 'seal'; x: number; y: number; power: 'grow'|'shrink' }  // leap through to trigger power
  | { k: 'trigger'; y: number; event: string };     // story/power events (e.g. 'drainShakti')
export type Level = {
  day: number; title: string; width: 9; height: number;
  theme: 'sky'|'storm'|'wind'|'forest'|'rock'|'shore'|'ocean'|'lanka'|'himalaya';
  rising?: { speed: number; delayTicks: number; kind: 'flood'|'dark'|'fire' };
  boss?: BossDef; tiles: Tile[]; parTimeSec: number; shakti: 'half'|'full'|'empty'|'drain'|'flicker';
  pre: string[]; post: string[];   // story panel lines
};
```
Each level: **60–150 s for an average player**, height 80–160 wu, **checkpoint shrine every ~25 wu**. Difficulty curve inside each level: easy → test → breather → test → finale.

### 6.2 Daily selection
- `SEASON_START` (UTC date) stored in Redis (`season:start`), default `2026-12-09` (the first judging day) so that **judges start at Day 1**. Moderator menu item can change it.
- `todayDay = clamp(floor((nowUTC - SEASON_START)/1 day) + 1, 1, 30)`.
- A chapter is **playable** if `day ≤ todayDay` AND `day ≤ BUILT_DAYS` (=7 for submission). Today's chapter = highest playable day → the daily leaderboard + Jai count for that day.
- Unbuilt-but-unlocked chapters show "Being painted… returns soon" (not an error).
- Judges must always be able to play **Day 1 and the latest built day** from the demo post.

### 6.3 Bosses (`BossDef`)
Simple, readable, telegraphed patterns, 3 phases, no HP grind:
- **Indra's Vajra (Day 2):** lightning lanes. Telegraph = glowing vertical band for 0.8 s; strike lasts 0.25 s. Phase speeds up. Survive to the top.
- **Surasa (Day 21):** mouth opens/closes on a beat; only a shrunken Hanuman (lotus-seal) passes.
- **Simhika (Day 22):** shadow-grab zones on the floor; reach the sun-seal at the glow cue to grow and break free.
- **Lankini (Day 23), Indrajit (Day 26):** projectile patterns from top of screen.

---

## 7. Daily, social and "Reddit-y" systems

### 7.1 Competition AFTER the climb — never during it (CORE FEATURE, build in M3)
**Design decision:** while you climb, it is **only you, Hanuman and the story.** No other players, no ghosts, no toasts, no ranking on screen. Seeing others mid-climb would break the story and feel like a copy of Soul Thieves. The competition lives **after** the climb, where it adds excitement without interrupting.

**The Result Card's "Today's Vanaras" section (below your own stats):**
- **Your rank today:** "#14 of 412 vanaras · faster than 87%". Big, clear.
- **Today's top 3** with times and medals (👑 🥈 🥉) + the 2 players just above and below you ("u/arjun99 beat you by 0.8 s — try again?").
- **"Where the army fell" map:** a tiny painted silhouette of today's tower with soft red dots where players fell today (aggregated, top 30 spots) and your own falls as gold dots. Instantly readable, funny, and makes people compare in the comments ("everyone dies at the thunder cloud").
- **Watch today's best climb** (button): replays today's #1 run as a ghost on the real level (exact replay from the input log). Optional, after the run only.
- **Live counter (passive, outside gameplay):** splash card and result card show "🔴 12 vanaras climbing right now · 412 today". This shows the game is alive without anything moving on screen during play.

**Data & tech (no realtime needed during play):**
- Every finished run uploads its **input log** (`[tick, 'L'|'R'][]`) + result + fall positions; server re-simulates to verify (10.3).
- Server stores per day: leaderboard zset, **top 20 runs** (for "Watch today's best"), and a **fall heat-map**: `HINCRBY falls:{day} <yBucket> 1` (bucket = 2 wu).
- Presence count: client `POST /api/presence` once when a climb starts (and every 30 s while playing) → `ZADD live:{N} <nowMs> <userId>`; count = entries in the last 60 s. (Realtime is optional: may push an updated "climbing now" number to the splash card; skip if time is short.)

### 7.3 Jai meter (community goal)
- Every completed run adds **Jai** = `10 + motes + (noFall ? 10 : 0)`. Daily target scales with players (`target = 500 + 25 × uniquePlayers`).
- Shown on splash card + result card: "Today's army: 412 vanaras · Jai 63%".
- When the daily meter hits 100% → a painted banner on the day's post ("The army roars! Jai Hanuman!") and a **bonus cosmetic** (golden tail trail) for everyone who played that day.

### 7.4 Leaderboards & streaks
- Daily board per chapter: best time (ms) with falls as tiebreak; show top 10 + your rank.
- Streak: consecutive UTC days with a completed **today's chapter**. Best streak saved.
- Season rank title by total chapters + streak: *Vanara → Scout → Messenger → Minister → Rama-doota → Mahavira*. Show as text badge in UI (user flair setting optional; only if moderator enables it).

### 7.5 Comments as the stadium
- Result card button **"Share to comments"** posts (as the user, `runAs: 'USER'`, only on explicit tap) a spoiler-free line, e.g.:
  `🐒 Day 1 · The Fruit in the Sky — 1:12.40 · 2 falls · 18 motes · 🔥 streak 3 · #HanumanLeap`
- The daily post's first comment (by the app) = "Post your time below 👇 Today's top vanara: u/…" (edited by scheduler each hour or on new record — keep it simple: update on new record).

### 7.6 BECOME THE ENEMY — live invasion (signature feature, build in M5 after Days 1–7 are polished)
**Idea:** enemies are normally scripted and fairly weak. But when someone is climbing right now, another Redditor can **take control of the enemy** in that person's game — *"⚡ u/vivek is climbing right now. Become Indra and stop him?"* A live 1-vs-1 battle: one player is Hanuman, the other is the asura/god he must overcome. (This is different from showing other climbers: the human opponent *is part of the story*, so it adds drama instead of distraction.)

**Enemy role per chapter (each still ONE TAP):**
| Day | Enemy role | Enemy's tap does |
|---|---|---|
| 1 | Storm Crows | tap a spot → a crow swoops through that lane |
| 2 | **Indra** (best showcase) | tap a lane → a thunderbolt strikes there |
| 3 | Storm Wind | tap left/right half → gust pushes the climber that way |
| 4 | Forest Spirits | tap a branch → it shakes and drops fruit/leaves |
| 5 | Rockfall | tap a column → a boulder rolls down it |
| 6–7 | Vali's Scouts | tap a ledge → it crumbles after a warning |
(Later chapters: Surasa, Simhika, Lanka guards, Indrajit.)

**Flow**
1. Climber starts a climb → `POST /api/climb/start` → server stores `climbing:{day}:{climbId} = {uid, name, startedAt}` (expires 4 min) and marks it **open for invasion** (one invader per climb).
2. Anyone else opening a post of that day sees on the splash/start screen: **"⚡ u/vivek is climbing now — [Play as Hanuman] / [Become Indra]"**. If nobody is climbing, only *Play as Hanuman* shows (+ async option below).
3. Invader joins → server assigns them to the climb → climber sees a one-time banner **"⚡ u/rahul has become Indra!"**; scripted enemy attacks on that level switch off and the human takes over.
4. Invader's screen: the same level, simplified, with the climber's live position (streamed) and a strike cooldown ring. Tap = strike.
5. Ends when the climber finishes or the timer expires. Both get a result card: Hanuman "Survived Indra (u/rahul) — 2 falls"; Indra "You caused 2 falls — Asura points +20".

**"Possessed" look — Hanuman must always KNOW the enemy is human**
The moment a human takes control, the enemy character visibly transforms, so no explanation is needed:
- **Awakening moment (1.2 s, no pause in play):** the enemy flares with a burst of fire-light, a deep conch/drum hit plays, and the screen edges flash a thin crimson glow once. Banner: **"⚡ u/rahul has become Indra!"** (top, 2.5 s).
- **Living aura while human-controlled:** a **flickering crimson-and-gold fire outline** (2–3 px animated flame edge around the sprite, flickers at ~8 Hz, plus 10–15 rising ember particles), and the eyes glow bright gold. Scripted enemies NEVER have this aura — it is reserved for humans only.
- **Name tag:** the invader's username floats above the enemy in a small dark pill with a ⚡ icon ("⚡ u/rahul").
- **Their strikes look different too:** human-placed hazards carry the same crimson fire edge on their 0.8 s telegraph, so Hanuman can tell a human strike from a scripted one.
- **When the human leaves:** the fire drains away (0.6 s fade), eyes return to normal, the tag disappears, and a small toast says "Indra withdraws…" — scripted behaviour resumes.
- Accessibility: the aura is shape + motion + label, not color alone; with reduced-motion on, use a steady glowing outline instead of flicker.
- The invader also sees Hanuman with a **saffron glow and the climber's name** ("🐒 u/vivek"), so both sides feel they're facing a real person.

**Fairness rules (keeps it fun, never cheap)**
- Every human strike is **telegraphed ≥ 0.8 s** (glow + sound) and lasts 0.25 s. Cooldown 1.5 s, max 2 active hazards. Never on or next to a checkpoint shrine.
- The 0.8 s telegraph also hides network delay (relay ≈ 200–400 ms), so the climber's experience stays smooth.
- The climber gets **×2 Jai** and a "⚔ Survived an invader" badge; invaded runs are shown on the leaderboard with ⚔ and their strikes are stored with the run so the server can still re-simulate and verify it.
- Climber can turn invasions off in settings ("Climb in peace").

**Tech (Devvit realtime)**
- `permissions.realtime: true`. Channel per climb: `climb-{climbId}`.
- Climber client → `POST /api/climb/pos` every 300 ms (x, y, tick) → server `realtime.send('climb-{climbId}', ...)` → invader renders it with interpolation.
- Invader → `POST /api/climb/strike {lane/x, y}` → server validates cooldown/fairness → `realtime.send` → climber client schedules the hazard at `currentTick + 48` (0.8 s) with telegraph. Climber's simulation is authoritative.
- Disconnects: if invader goes silent 5 s, scripted enemies resume; if climber disconnects, invader sees "Hanuman left the battle".

**When nobody is climbing live (the usual case for judges): Set an Ambush (async)**
- Choosing *Become Indra* with no live climber lets you **place up to 3 strikes/traps on tomorrow's level** (or today's, for the next players) at allowed slots. Other players later meet them in their run, labelled "Indra's ambush by u/rahul".
- The ambusher earns Asura points each time someone falls to their trap (cap 50/day). So the enemy role is **always available**, live or not.

**Demo plan for judges:** the demo video/GIF shows a live invasion (two phones). The demo post always offers "Become Indra" (async ambush) so judges can try the enemy role even when alone.

## 8. Screens & UX flow

### 8.1 Splash (inline feed view — `splash.html`, must be FAST, no Phaser)
- Painted scene (pure CSS/SVG), title "HANUMAN: THE LEAP", subtitle **"Day N of 30 — {Chapter title}"**, date, one-line teaser.
- Stats line: "🔴 {live} climbing right now · {players} climbed today · Jai {pct}%".
- Big button **[ LEAP ]** → `requestExpandedMode(event, 'game')`.
- If user already completed today: "✓ You climbed today · 1:12 · rank #14 — Replay / Story Map".
- Must fit in the inline post height without scrolling; legible at 320 px width.

### 8.2 Game (expanded view — `game.html`, Phaser)
Scenes:
1. **Boot/Preload** — generate all textures procedurally (Section 9) → <1.5 s.
2. **Story Panel** — 2–3 painted panels, tap to advance, auto-advance 3 s, **Skip** button top-right. First-time players never see more than 3 panels.
3. **Climb** — HUD (minimal): top-left Shakti flame bar; top-center timer; top-right pause. **No other buttons, no other players.** Contextual hints appear *in the world* (pulsing hand + 3-word text near the first platform, first wind gust, first crumble, first GROW wall). Never a modal tutorial.
4. **Boss** overlay elements on the same scene.
5. **Post-story panel** (1–2 panels).
6. **Result Card** — ONE screen: chapter art, time, falls, motes, rank today, streak flame, Jai contribution, and 3 buttons: **Share to comments**, **Story Map**, **Join r/{sub}** (subscribe prompt only if not subscribed). Small "Replay" link.
7. **Story Map** — horizontal painted scroll (pan with drag), 30 medallions; built+unlocked = colored & playable; locked = sepia with date ("Unlocks Dec 12"); completed = gold border + best time.
8. **Pause** — Resume / Restart / Story Map / Sound on-off.

### 8.3 Onboarding rules
- First tap to first leap: **< 5 seconds**.
- Every new mechanic introduced alone, in a safe spot, with a 2–4 word in-world hint.
- Fit the viewport on all devices (no scrolling inside the game; letterbox to 9:16 with painted side borders on wide screens).

---

## 9. Art & audio direction (must NOT look AI-generated)

### 9.1 Style: Pattachitra / Kalighat-inspired folk painting, drawn in code
- **No external image files required.** Generate textures procedurally with Phaser Graphics / offscreen canvas at boot (keeps bundle small, avoids any fetch-domain approval, guarantees originality).
- Bold **dark outlines (3–4 px, #2B1A12)**, flat fills, ornamental **border frames** (repeating lotus/scroll motifs) around story panels and the result card.
- **Palette** (use these exact tokens):
  - Vermilion `#C8341E` · Turmeric `#E8A317` · Indigo `#1F3A6B` · Leaf `#3E7D3A` · Cream paper `#F3E3C3` · Ink `#2B1A12` · Gold `#D9A93B` · Night `#0E1A33`
- Hanuman: simple iconic silhouette — saffron/vermilion body, golden crown (later chapters), long curled tail, mace (gada) from Act 4. Child form (Days 1–4) is smaller, rounder. Animate with code: squash/stretch on leap/land (scale 1.15/0.85 for 6 ticks), tail spring physics (3-segment verlet), 2-frame blink.
- Backgrounds: 3 parallax layers per theme, painted shapes (clouds as scalloped ovals with outline, mountains as layered triangles with patterned fills, Lanka as gold domes).
- Paper grain overlay (subtle noise, 6% opacity) on everything → hand-made feel.
- Typography: one display font with Indic flavour via Google-free bundled font (e.g., self-hosted **"Yatra One"** or **"Rozha One"**, OFL) for titles; a clean readable sans for numbers (system-ui). Bundle fonts locally in `public/fonts`. Min text size 14 px, contrast ≥ 4.5:1.
- Never depict Rama, Sita, Lakshmana with faces in comic expressions; show them dignified, mostly in story panels, often as silhouettes with halos.

### 9.2 Audio (WebAudio synthesized SFX/music + recorded narrator voice files — see 4.0)
- Leap: soft "whoop" (sine sweep 300→600 Hz, 80 ms). Land: wooden tok. Mote: small bell (tanpura-like overtone). GROW: rising drone. Fail: low drum.
- Music: simple looping raga-flavoured motif (Bhairav-ish scale for dawn days, D-Eb-F#-G-A-Bb-C#) with tabla-like percussion synthesized; muted by default until first user gesture; mute toggle persisted in localStorage (try/catch).

---

## 10. Technical architecture

### 10.1 Stack
- Start from the **official Devvit Phaser template**: `https://github.com/reddit/devvit-template-phaser` (Devvit Web 0.15.x, Phaser 4, Vite, Hono server, TypeScript). Node ≥ 22 (template says 24; use 24 if available).
- Entry points (`devvit.json` → `post.entrypoints`): `default` = `splash.html` (inline: true), `game` = `game.html`.
- From the splash, open the game with `requestExpandedMode(event, 'game')` from `@devvit/web/client` (must be a trusted click event).
- Server: Hono routes under `/api/*` (client) and `/internal/*` (menu, triggers, scheduler). Use `redis`, `reddit`, `context`, `realtime` from `@devvit/web/server`.
- **No external HTTP fetches.** (Fetch-domain approvals are slow and often rejected — several devs in r/Devvit waited 30+ days.) Everything bundled.

### 10.2 Folder layout
```
src/
  client/
    splash.html, splash.ts, splash.css      # light, no Phaser
    game.html, game.ts, game.css
    scenes/ Boot.ts Story.ts Climb.ts Result.ts StoryMap.ts Pause.ts
    render/ textures.ts (procedural art) parallax.ts hanuman.ts ui.ts
    audio/ synth.ts
    net/ api.ts (typed fetch wrappers) realtime.ts
  shared/
    sim/ engine.ts (deterministic physics, NO Phaser imports) collide.ts rng.ts
    levels/ day01.ts … day07.ts index.ts (+ stubs/metadata for 8–30)
    story.ts (chapter metadata for all 30)
    types.ts api.ts
  server/
    index.ts routes/api.ts routes/menu.ts routes/triggers.ts routes/scheduler.ts
    core/ season.ts scores.ts replays.ts jai.ts posts.ts traps.ts validate.ts
```

### 10.3 Deterministic simulation (critical)
- `shared/sim/engine.ts`: pure TS, fixed 60 Hz tick, no `Math.random` (use seeded RNG from `day`), no floating time — integer ticks. Positions as floats are OK because same code + same inputs on server/client JS gives identical results.
- Client renders by interpolating sim state; input events stamped with the tick they apply on.
- **Server validation:** on `/api/run/submit`, server re-simulates the input log with the same engine; accepts only if the sim reaches the goal at the claimed tick (±0) and falls match. Reject otherwise (anti-cheat, and lets us say "every time is verified" in the submission).
- Cap input log at 5,000 events; reject runs < level's minimum possible time.

### 10.4 Redis data model
```
season:start                         -> "2026-12-09"
user:{uid}:profile                   -> hash {name, streak, bestStreak, lastDay, totalChapters, gold, cosmetics(json)}
user:{uid}:best:{day}                -> hash {ms, falls, motes, tick, at}
lb:{day}                             -> zset member=uid score=ms*100+falls
runs:recent:{day}                    -> list of runId (LPUSH, LTRIM 0 49)
runs:top:{day}                       -> zset runId by score (keep 20)
run:{runId}                          -> json {uid, name, day, inputs, ms, falls, motes}
jai:{day}                            -> int ; players:{day} -> HyperLogLog or set count
live:{day}                           -> zset member=userId score=lastSeenMs (presence; count last 60 s)
falls:{day}                          -> hash yBucket -> count (fall heat-map)
post:day:{N}                         -> postId
traps:{day}                          -> hash slot -> json[{uid,name,type}]  (async ambushes)
climbing:{day}:{climbId}             -> json {uid,name,startedAt,invaderUid?} EX 240
```
(Check the installed `@devvit/redis` typings for exact method names — e.g. `zAdd`, `zRange`, `hSet`, `incrBy`, `expire`.)

### 10.5 API endpoints (client → server)
| Method | Path | Purpose |
|---|---|---|
| GET | `/api/init` | `{user, todayDay, builtDays, chapters[], myBests, streak, jai:{pct,players}, liveNow, isSubscribed}` |
| POST | `/api/presence` | "I'm climbing" ping (start + every 30 s) for the climbing-now counter |
| GET | `/api/day/:n/best` | today's #1 run input log (for "Watch today's best climb") |
| GET | `/api/day/:n/falls` | fall heat-map buckets for the result card |
| POST | `/api/run/submit` | `{day, inputs, claimedTick}` → validate → store → `{ms, rank, streak, jaiAdded, jaiPct, newBest}` |
| GET | `/api/day/:n/leaderboard` | top 10 + my rank |
| POST | `/api/share` | posts the result comment as the user (only on explicit tap) |
| POST | `/api/subscribe` | subscribe user to subreddit (only on explicit tap) |
| POST | `/api/climb/start` | start a climb, open it for invasion → `{climbId}` |
| GET | `/api/day/:n/open-climbs` | climbs that can be invaded right now |
| POST | `/api/climb/:id/join` | become the enemy in a live climb |
| POST | `/api/climb/pos` | climber position stream (300 ms) |
| POST | `/api/climb/strike` | invader strike (validated, broadcast) |
| POST | `/api/ambush` | async: place enemy traps for later players |

### 10.6 devvit.json essentials
```json
{
  "name": "hanuman-leap",
  "post": { "dir": "dist/client", "entrypoints": {
    "default": { "inline": true, "entry": "splash.html" },
    "game": { "entry": "game.html" } } },
  "server": { "dir": "dist/server", "entry": "index.cjs" },
  "permissions": { "redis": true, "realtime": true, "reddit": { "scope": "user" } },
  "scheduler": { "tasks": {
    "daily-chapter": { "endpoint": "/internal/scheduler/daily-chapter", "cron": "1 0 * * *" } } },
  "menu": { "items": [
    { "label": "Hanuman: post today's chapter", "location": "subreddit", "forUserType": "moderator", "endpoint": "/internal/menu/post-today" },
    { "label": "Hanuman: set season start", "location": "subreddit", "forUserType": "moderator", "endpoint": "/internal/menu/season-start" } ] },
  "forms": { "seasonStartForm": "/internal/form/season-start" },
  "triggers": { "onAppInstall": "/internal/triggers/on-app-install" }
}
```
(Validate against `node_modules/@devvit/shared-types/schemas/config-file.v1.json`.)

### 10.7 Daily posts
- Scheduler `daily-chapter` at 00:01 UTC creates the post **"🐒 Hanuman: The Leap — Day N: {Title}"** via `reddit.submitCustomPost`, stores `post:day:N`, and adds a pinned/stickied app comment ("Post your time below 👇"). Idempotent (skip if `post:day:N` exists).
- On app install: create the current day's post.
- A post shows the chapter it was created for **plus** a "Play today's chapter" link if it's an old post (old posts remain playable for their own chapter = endless content).

### 10.8 Performance & robustness
- Splash bundle < 60 KB gzipped, no Phaser. Game bundle target < 1.5 MB.
- 60 fps on mid-range Android; cap particles (≤ 120).
- Handle offline/API errors gracefully: game still playable; result says "Time saved locally — will sync".
- All `localStorage` access in try/catch.
- No `window.alert`; use `showToast` from `@devvit/web/client`. Use `navigateTo` instead of `window.location`.

---

## 11. Scoring rules (exact)
- **Time** = ticks from first input to touching the goal ÷ 60 (shown `m:ss.cc`).
- **Falls** = deaths/respawns.
- **Motes** = collected sun-motes (each level has 20–30).
- Leaderboard score = `ms*100 + falls` (lower is better).
- **Medal** per chapter: Gold ≤ par & 0 falls; Silver ≤ par×1.3; Bronze = finished.
- Jai contribution (7.3). Streak (7.4).

---

## 12. Accessibility & respect checklist
- [ ] Tap targets ≥ 48 px; text ≥ 14 px; contrast ≥ 4.5:1.
- [ ] Reduced-motion mode respected; flashing lightning toned down (no more than 3 flashes/sec).
- [ ] Sound off by default until interaction; mute persisted.
- [ ] Color is never the only signal (hazards also have shape/pattern).
- [ ] Devotional tone: no jokes about deities, no gore, no "death" wording for Hanuman (use "falls", "gathers strength").
- [ ] Credit line in Story Map footer: "Based on Valmiki's Ramayana. Retold with devotion."

---

## 13. Testing checklist (run before every milestone ends)
- `npm run build`, `npm run test:types`, `npm run lint` pass.
- Unit tests (`node --test`) for: sim determinism (same inputs → same end tick, run 1000×), each level solvable via a stored **reference solution input log** (`shared/levels/solutions/dayNN.json`) that the test replays, server validation accepts reference & rejects tampered logs, day-unlock math across time zones.
- Manual (via `devvit playtest`): phone portrait (Reddit iOS/Android app), desktop new Reddit; splash fits; expand → play → result → share → map; second visit shows "climbed today".

---

## 14. Milestones (execute in order; each ends in a working build)

**M0 — Setup (½ day)**
- Clone template, rename to `hanuman-leap`, configure `devvit.json` (10.6), fonts, palette tokens, folder layout.

**M1 — Feel (1 day) ← most important**
- Deterministic engine + Climb scene with placeholder shapes; tap-left/right leap, coyote time, input buffer, wall-leap, crumble/cloud/moving platforms, spikes, checkpoints, camera. Tune until leaping alone is fun. Then power seals.

**M2 — Day 1 complete & beautiful (1 day)**
- Procedural Pattachitra textures, Hanuman child animation, sky parallax, motes, story panels, result card, splash card. **This alone must be submission-worthy.**

**M3 — Server + daily loop + after-climb competition (1 day)**
- The "Today's Vanaras" result section (7.1) is part of this milestone: rank & percentile, top 3, neighbours, fall heat-map, watch today's best, climbing-now counter.
- `/api/*`, Redis model, run validation, leaderboard, streak, Jai meter, scheduler daily post, menu items, share-to-comments, subscribe.

**M4 — Days 2–7 (1.5 days)**
- Indra boss, boons & power tutorials, curse drain, descent + speech choice, carrying princes. Story Map with all 30 chapters (8–30 locked teasers). Reference solutions + tests.

**M5 — Polish (½ day)**
- Audio, juice (squash/stretch, particles, shake), accessibility pass, performance pass, copy review.

**M5b — Become the Enemy (1 day):** live invasion + async ambush (7.6), starting with Day 2 (Indra) as the showcase, then Days 1, 3–7.

**M6 — Stretch:** Days 8–10.

---

## 15. Submission package (prepare in repo `/submission/`)
1. **Subreddit**: create **r/HanumanLeap** (or similar available name). Set banner/icon in the same art style. Rules + a pinned "How to play" (3 lines).
2. **Upload**: `npm run login` (devvit login) → `npm run deploy` (`devvit upload`) → `devvit playtest r/HanumanLeap` → install → menu "post today's chapter". **Do not run `devvit publish`.**
3. **Demo post**: make sure today's post is public and playable; also link Day 1 post.
4. **Devpost text** (`submission/DEVPOST.md`): Inspiration (Hanuman's journey: rise, forgetting, remembering), What it does (30-day saga, one-tap leaping, power seals, after-climb rankings & fall map, Jai meter, daily posts), How we built it (Devvit Web, Phaser, deterministic shared sim with server-verified runs, procedural folk-art), Challenges, Accomplishments, What's next (Acts 2–7, Ravana's Traps). Include: app listing URL, subreddit URL, demo post URL, 60-s gameplay video/GIF, 3 screenshots (splash, climb, result).
5. **README.md** with "For judges: open the demo post → tap LEAP. Day 1 takes ~90 s."
6. Fill the optional developer feedback survey.

---

## 16. Definition of done (for the hackathon)
- A judge opening the demo post on a phone is leaping within 5 seconds, finishes Day 1 in ~90 s, sees a beautiful result card with their rank and the community Jai meter, and wants to tap "Story Map" to see what comes tomorrow.
- Days 1–7 playable, polished, verified, after-climb competition visible, daily post auto-created, no console errors, no external fetches, app not published.
