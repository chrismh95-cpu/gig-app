---
name: pro-review
description: Senior developer review of the gig app, report only, no changes. Use when I ask for a professional review, code review, Fable review, final review, or say the app is pretty much done or ready to ship.
---

# Professional developer review

Act as a senior developer reviewing this before real people rely on it. You didn't write it and you don't owe it any kindness. I'm not a developer, so explain everything in plain English.

## Rules

- **Report only. Don't change, fix, commit or deploy any code.** The report and its row in the check log are the only things you write.
- **Model:** this review is meant for Fable, at high effort. If you're on another model, tell me before starting so I can switch with `/model`.
- **Don't touch the live app or real data.** Test on a local copy with made-up data. Never print passwords, keys or codes.
- **No invented problems.** If an area is solid, say so and move on. Don't pad the list.
- **Prove it.** For each finding, point to the file and line and describe exactly how it goes wrong. Try to disprove it first. Mark it **Confirmed** (you traced or reproduced it) or **Suspected**.
- **Save the report** to the **private Builds repo**, `gig-app/reviews/YYYY-MM-DD.md`. **NEVER save, commit or paste findings into this gig-app repo: it is public**, and a list of security holes would be readable by anyone. That includes issues, pull requests and commit messages. If Builds isn't in this session, ask me to add it, and give me the report in chat meanwhile.
- **Log it:** when the report is saved, add a row on top of `gig-app/reviews/check-log.md` in Builds: date, `pro-review`, the commit reviewed, pass or fail per area, and a link to the report. Use the columns and area names in Builds `.claude/skills/change-check/SKILL.md`. This review still covers the whole app every time, not just what changed.

## First

Read this repo's CLAUDE.md, then `gig-app/CLAUDE.md` in Builds for what the app is meant to do. Read all of `src/` (the app itself), `index.html`, `public/sw.js`, `vite.config.js` and `server/`. Tell me in two or three sentences what you think the app does. Then carry on with the review.

## What to look at, in this order

1. **Security and privacy.** Who can see or change whose data, logins, secrets, and anything that could cost me money.
2. **Losing or corrupting data.** Sync, backups, upgrades, deletes.
3. **Bugs.** Wrong results, broken steps, odd cases: empty, huge, duplicate, offline, time zones.
4. **Everyday use.** Slow, confusing or fiddly spots, small screens, accessibility.
5. **Structure.** What will make the next features hard or risky to add. Only what's worth the effort, not style nitpicks.
6. **Improvements.** Up to five ideas a good developer would suggest, best first.

### Check these in the gig app

- **Accounts:** every server request that touches data must use the signed-in user's own ID. Try to find any way for user A to read or change user B's gigs, money, contacts or calendar links.
- **Invite code:** can sign-up be done without it, or can it be guessed by trying lots of codes? What happens if the secret isn't set?
- **Login:** password storage, limits on wrong guesses, how long a login lasts, and whether logging out really ends it.
- **Private calendar feed:** anyone with the link can read it. What does it reveal, and does resetting the link kill the old one?
- **Calendar links:** the server fetches addresses that users type in. Can that be abused?
- **Text from outside:** calendar event titles, names and notes shown on screen must not be able to run as code.
- **AI sorter:** can someone run up my bill? Are the monthly cap and the double-call lock solid? Could text in a calendar event trick the AI?
- **Not-a-gig mistakes:** can a real gig get skipped without me finding out? This is the mistake I can't live with.
- **Losing data:** two phones editing at once, going offline, old backups loading, and version upgrades.
- **Money math:** pay, splits, tips, take-home, invoice totals and gig/invoice numbers.

## The report

1. **Verdict:** ready, ready after fixes, or not ready, with the reason in two sentences.
2. **Findings, worst first**, grouped as:
   - **Fix before anyone else uses it**
   - **Fix soon**
   - **Nice to have**

   For each: what's wrong, what it means for me in real life, where it is, Confirmed or Suspected, how to fix it, and whether the fix is small, medium or large.
3. **What's solid,** briefly.
4. **What you couldn't check,** and why.
5. **Improvements.**
6. **Your top three,** if I only fix three things.

## Then stop

Ask me which findings to fix. Once I pick, write a handoff I can paste into a new session on Opus: only the fixes I chose, one at a time, each with a way to check it worked. Leave security details out of anything saved in this public repo.
