# 🐒 Hanuman: The Leap

A daily, one-thumb vertical leaping game for Reddit (Devvit Web). You **are** Hanuman, from the child who leapt for the sun to the night he lifted a mountain. There are 30 chapters, one per day, and the whole subreddit climbs beside you as a living vanara army.

## For judges

1. Open the demo post and tap **LEAP**. There's no tutorial wall: tap the left half to leap left and the right half to leap right.
2. Today's chapter takes about 60–90 s. Afterwards you get **one result card** with your time, medal, rank among today's players, streak, the community **Jai meter**, and **"Where the army fell"** (a heat-map of everyone's falls).
3. Tap **Story Map** to see the 30-day saga and what unlocks tomorrow.
4. Tap **Become Storm Crows** on the result card to *invade* another player's live climb, or set traps that ambush later climbers.

Every submitted run is **re-simulated on the server** with the same deterministic engine, so leaderboard times can't be forged.

## Trials of Lanka (player-forged challenges)

Anyone can build a short climb in **the Forge** (from the start screen, the Trials hub or the daily result card's "Think you can build harder? Forge a Trial"):

- **Forge.** Pick a world and a length, then drop ledges (solid, moving, crumbling, ice), hazards, foes (guards, rakshasas, one champion), motes, one shrine and the goal on a 0.5-unit grid. Piece and foe budgets, a fair start zone and the bounds are checked live by the same validator the server runs (`src/shared/trial.ts`). A Trial is an ordinary `Level` (`trialLevel()`), versioned `v: 1`.
- **Prove it.** You have to clear your own Trial before you can publish it. The server re-simulates your input log, and your time becomes the **Forger's mark**.
- **Publish.** Each Trial is its own Reddit post (`postData: { kind: 'trial', trialId }`, titled "⚔ Trial: <title> by u/<you>"). Titles and taunts are length- and profanity-filtered and may not contain links. You can publish 3 a day. Mods get "remove" and "feature" menu items.
- **Play.** The post's card shows tries, clears, the best time and an *Undefeated* badge. PLAY opens straight into the Trial. Each Trial has its own server-verified board and fall map. Daily boards, streaks and Jai are never touched, and practice runs stay separate too.
- **Prasad.** Forgers earn Prasad for each unique attempt (capped per player), for each clear and for each day a Trial stays undefeated. Players earn it for clears, for being first to conquer a Trial and for beating the Forger's mark. Daily caps apply. Your own plays never count. Prasad raises your forger rank (Vanara → Yodha → Senapati → Maharathi), which unlocks pieces and bigger budgets.
- **Defend.** When someone attempts your Trial you see "u/x is attempting your Trial: Defend!". You join through the live-invasion channel as *the Guardian*, and you earn Prasad if they fall or give up.

## How it's built

| Layer | What |
|---|---|
| `src/shared/sim` | Deterministic 60 Hz simulation (integer RNG, no transcendental math). Client and server run the same code. |
| `src/shared/levels` | 30 hand-authored chapters, each proven solvable by `tools/solver.ts`. Reference runs live in `levels/solutions/`. |
| `src/client` | `splash.html` is a light inline feed card with no Phaser. `game.html` is the Phaser 4 climb, painted story panels, the result card and the story map. All art is drawn in code in a Pattachitra folk style, and all music and SFX are synthesized with WebAudio. |
| `src/server` | Hono on Devvit: run verification, leaderboards, streaks, the Jai meter, fall maps, realtime invasions, the daily-post scheduler and mod menu items. |

## Develop

```bash
npm install
npm test            # types + lint + unit/stress tests + build
npm run dev:local   # build + local dev server with seeded players (http://localhost:5178)
npm run check-levels
npm run dev         # devvit playtest (needs `npm run login` first)
```

**Try multiplayer locally.** With `npm run dev:local` running:

1. Open `http://localhost:5178/game.html?mode=play` in one browser and start climbing.
2. Open `http://localhost:5178/game.html?mode=enemy&as=friend` in a second browser (or a private window).
3. In the second browser, tap **Invade ⚡**, then tap a column to strike. The dev server relays realtime messages between the two browsers.

Design spec: [`docs/SPEC.md`](docs/SPEC.md). Submission material: [`submission/`](submission/).

## Install on a subreddit

```bash
npm run login
npm run deploy      # types + lint + devvit upload (never `devvit publish`)
npx devvit playtest r/HanumanLeap
```

Then, from the subreddit's mod menu, run **"Hanuman: post today's chapter"**. After that, a post is created automatically every day at 00:01 UTC. **"Hanuman: set season start"** moves Day 1.
