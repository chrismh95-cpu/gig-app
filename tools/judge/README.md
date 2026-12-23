# The test phone

Blind testers each play one person doing one job, seeing only the screen. The phone counts; they only look and tap.

1. Build each version at its own number (`VERSION` in `src/app/base.js` and `public/sw.js`), copy its `dist/`, and list the copies: `{ "K": { "dist": "/abs/path/dist", "v": "v100.91" } }`. The number must match the build. New letters can be added while the service runs.
2. Start: `node tools/judge/server.mjs --port 4777 --runs <dir> --copies <copies.json>` (also `--max 70`, `--minutes 12`, `--jobs <file>`). It uses `jobs.mjs` if it's there, else `jobs.sample.mjs`. Restart it after changing a job.
3. A session: `node tools/judge/open.mjs K B5 --json` prints `{ session, prompt }`. Give `prompt` (TESTER.md, filled in) to a fresh tester and nothing else. They use `node tools/judge/remote.mjs <session> look`, `tap 4`, and so on (`JUDGE_PORT` if not 4777).
4. Each session leaves `<runs>/<session>.result.json`, `.jsonl` (every command) and a folder of screenshots. Score: `node tools/judge/score.mjs <runs> [--json]`.
5. Pictures for a critic: `node tools/judge/shots.mjs --dist <dist> --v v100.91 --person D --out <dir> [--dark]`.

How it counts. **Taps** = tap, swipe, set. **Commands** = everything but say, answer, done, giveup. **Screens** = different tab, page or pop-up seen. **Words** = each line on a screen once, however often it's seen. **Finished** is only true after "done"; giving up or running out isn't, whatever the check says. `finished: null` = the check couldn't tell: read the log against the pair's `criterion`.

For jobs: anything `start` must remember for `check` goes in `h.keep` (sessions run side by side). `h.outbox()` = what was handed to the phone's apps: `{ kind: "sms" | "mail" | "call" | "maps" | "share" | "copy" | "file" | "link" | "print", to, text, subject }`.

What it can't show: how a gesture feels, the real keyboard's height, the colors of dots and the height of chart bars (they're in the screenshot, not in the words).
