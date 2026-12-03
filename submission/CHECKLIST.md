# Submission checklist (owner steps)

These steps need your Reddit account. The code needs nothing more.

Deadline: **Dec 8, 2026, 6:00 PM PST** (Dec 9, 7:30 AM IST).

## 1. Upload (never `devvit publish`)

```bash
npm install
npm run login
npm run deploy
```

## 2. Subreddit

- Create **r/HanumanLeap**, or another available name. If you use a different name, change `subredditName` mentions in the docs.
- Install the app:

  ```bash
  npx devvit playtest r/HanumanLeap
  ```

  You can also install it from the app page on developers.reddit.com.
- Pin a three-line "How to play" post:
  > Tap the left or right side to leap. Climb to the shrine at the top.
  > A new chapter of Hanuman's story unlocks every day at 00:00 UTC.
  > Finish to see your rank and fill the Jai meter with everyone.

## 3. Season start

The default **Day 1 is 2026-12-02**, which puts judging (Dec 9–16) on Days 8–15, deep in Acts 2–3.

To give judges Day 1 instead, use the mod menu **"Hanuman: set season start"** and set it to the day you post the demo.

## 4. Demo post

- Use the mod menu **"Hanuman: post today's chapter"**. After that, the scheduler posts automatically every day at 00:01 UTC.
- Make sure the post is public. Play it once from a phone.

## 5. Devpost

- Fill the `<…>` links in `submission/DEVPOST.md`: app listing, subreddit, demo post, Day 1 post and video.
- Record about 60 s of gameplay on a phone: splash → LEAP → climb → result card → Story Map.
- Attach the screenshots in `submission/screenshots/`.
- Fill the optional developer feedback survey.

## Optional: narrator voice

To add narration, record lines as `public/voice/dayNN_preK.mp3` or `dayNN_postK.mp3` (for example `day01_pre1.mp3`). Then list each file in `VOICE_FILES` in `src/client/ui/story/voice.ts`. Unlisted files are never requested.
