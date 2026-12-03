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

**Day 1 is 2026-12-09, the first judging day.** No action is needed.

- Until Dec 9, the demo post shows Day 1, so you can post it any time before the deadline.
- During judging (Dec 9–16), the days unlock as Days 1–8, one per day at 00:00 UTC.
- Earlier chapters stay playable from the Story Map.

To change this, use the mod menu **"Hanuman: set season start"**. Only do this *before* posting, because a day's post is created once.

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
