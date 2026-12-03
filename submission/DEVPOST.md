# Hanuman: The Leap

**A daily, one-thumb vertical leaping game where you ARE Hanuman: from the child who leapt for the sun, through the curse that made him forget his powers, to the night he lifted a mountain to save Lakshmana. 30 chapters, one per day. The whole subreddit climbs beside you as a living vanara army.**

- App listing: `<developers.reddit.com/apps/hanuman-leap>`
- Subreddit: `<r/HanumanLeap>`
- Demo post: `<link to today's chapter post>`; Day 1 post: `<link>`
- Video (60 s): `<link>`

| Feed card | Story | Climb | Result | Saga scroll |
|---|---|---|---|---|
| ![](screenshots/1-splash.jpg) | ![](screenshots/2-story.jpg) | ![](screenshots/3-climb.jpg) | ![](screenshots/4-result.jpg) | ![](screenshots/5-story-map.jpg) |

## Inspiration

Hanuman's story is a story about *forgetting what you are capable of*. As a child he leapt for the sun. A curse made him forget his powers, and he lived for years as an ordinary vanara until Jambavan reminded him, on a beach with an ocean in front of him, who he was. Then he leapt.

That arc fits a daily game perfectly. You start strong, lose your powers, struggle through the middle of the month and get them back. Every day is one chapter, so the story itself is the reason to come back tomorrow.

## What it does

- **One gesture, zero learning.** Tap the left half to leap left and the right half to leap right. Powers (Grow and Shrink) aren't buttons: they're *places*, glowing seals you leap through.
- **30 hand-built chapters in 7 acts.** These follow the Valmiki Ramayana: Kishkindha, Sundara Kanda and the Sanjeevani night. The big days have bosses, including Indra's thunderbolt, the sea serpent, Simhika's shadow and Lankini at the gate. Other days have chases: a rising dark, the burning roofs of Lanka, and the race for the herb before dawn. A new chapter unlocks every day at 00:00 UTC.
- **Painted story panels** before and after each climb, in a Pattachitra folk-art style drawn entirely in code, with Ken-Burns drift and ink-wash transitions. They're always skippable.
- **Competition after the climb, never during it.** One result card shows:
  - your time and medal
  - your rank among today's climbers, with the players just above and below you
  - **"Where the army fell"**, a heat-map of everyone's falls on today's tower
  - your streak and a share-to-comments button
- **The Jai meter** is a community goal. Every finished climb adds to it, and the whole subreddit fills it together.
- **Become the Enemy.** After your climb you can join another player's *live* climb as a Storm Crow and drop strikes on their path in real time over Devvit Realtime. You can also leave ambush traps that trigger on later climbers. Each one is signed with your name.
- **Story Map**: the 30-day saga at a glance, with medals earned and what's coming next.

## How we built it

- **Devvit Web.** A tiny Phaser-free `splash.html` keeps the feed card fast. Tapping LEAP opens `game.html` in expanded mode, where Phaser 4 runs the climb.
- **Deterministic shared simulation.** A fixed 60 Hz engine uses only + − × ÷ and an integer RNG, and it runs identically on the client and the server. A run is submitted as its input log (tap ticks), and the server **re-simulates it**. The verified time is what's ranked, so forged times are impossible by construction.
- **Every level is proven solvable.** A best-first solver plays each chapter and stores a fall-free reference run. CI replays all 30 on every change.
- **Art and audio are 100% procedural.** That includes Hanuman, the clouds, the sun's face, the burning roofs, the folk-art borders and the medals. Music and SFX are synthesized with WebAudio. Nothing is fetched from outside Reddit.
- **Redis** holds the sorted-set leaderboards, streaks, the Jai counters and the fall buckets. **Realtime** carries invasions, with heartbeats so the climber's screen knows when an invader leaves. The **Scheduler** posts the daily chapter.

## Challenges

- **Floating-point determinism across devices.** We banned `Math.sin`, wrote smoothstep oscillators and made every random draw integer-only. A 1000-run determinism test and a mid-run clone test guard this.
- **Fairness with a live invader.** Strikes are telegraphed, rate-limited and recorded into the run log, so the server can replay *exactly* what the climber faced.
- **Keeping the feed card light.** The splash is under 60 KB gzipped, and the whole game is under 1.5 MB. CI enforces both budgets.

## Accomplishments we're proud of

- Thirty complete chapters, each verified solvable and re-simulated server-side.
- Stress testing:
  - 400 concurrent mixed API requests: p99 338 ms with zero 5xx.
  - All valid runs accepted and all forged runs rejected.
  - Validation of the worst real run takes 10 ms.
- A full browser pipeline test on **all 30 days**: real UI taps → server verification (an exact time match) → ranked result card, with zero console errors.
- A "human hands" playability check in CI. Every chapter must be clearable when each tap fires up to 150 ms late. It caught a frame-perfect gale on Day 28 before any player did.

## What's next

- A recorded narrator voice for every chapter line (the hooks are already in place).
- Seasonal re-runs with Ravana's Traps, where community-authored ambush layouts become new daily towers.
