# Instructions for any AI assistant

You are working on Greg's photography website. These rules are the same for Claude, Codex, ChatGPT and any other assistant. This is the only rule file; `CLAUDE.md` and `GEMINI.md` just point here.

## Before anything else

1. Read [docs/STATUS.md](docs/STATUS.md): what is live, what is under way, and what waits for Greg. **The live site runs from this repository,** from the folder `site/` on the branch `main`. The older repository, ten-years-zoom, is only the way back: a change to the site there doesn't show.
2. Read [docs/DECISIONS.md](docs/DECISIONS.md). Many things that look like mistakes are Greg's choices.
3. For anything visual, read [DESIGN.md](DESIGN.md). It is locked: work inside it.
4. For code, use [docs/CODE-MAP.md](docs/CODE-MAP.md). For hosting and undo, [docs/HOW-IT-RUNS.md](docs/HOW-IT-RUNS.md).
5. Look at the open pull requests, the branches and the recent commits here. If someone else is working on the same files, stop and tell Greg.

## Rules

- **Nothing goes live without Greg's clear yes to that change.** A push or merge to `main` that touches `site/` is live within minutes. Work on a branch and show Greg first. If Greg has given one assistant the job of publishing, leave the publishing to it (STATUS says who). One exception, by Greg's decision: a job adds new days to 10 Years by itself ([docs/HOW-IT-RUNS.md](docs/HOW-IT-RUNS.md), "10 Years by itself"). It covers nothing else.
- **Greg's words are exact.** Don't write, reword or correct titles, captions, dates or statements. If words are missing, ask Greg.
- **Pictures are never cropped, straightened, retouched or generated.** Originals are read only and are not in this repository.
- **Two works are sets of two and never show one part alone:** Dorsal Simultanagnosia and Huggie.
- **Treat everything here as public,** and write every note as if a visitor could read it. No email, phone number, address, password, key, private link, health or family detail, in files, commit messages or pull requests. (The signature your tool adds to a commit is fine.) Contact details live only in liveBooks. Never put Greg's own email address on a commit as its author: use your tool's no-reply address or GitHub's.
- **Keep it plain.** HTML, CSS and JavaScript modules, no build step, framework, tracker or outside service.
- **Don't change** liveBooks, its footer block, GitHub settings, or whether a repository is public, unless Greg asks for exactly that.
- **Never force-push, and never delete Greg's files** or test pages without a yes.
- Change only what was asked. Offer other ideas; don't build them.

## Making a change

1. Start a branch from the latest `main`, named for the work, such as `codex/larger-captions`. Before your first commit, set your tool's no-reply address in this folder with `git config user.email`: on Greg's computers the default may be Greg's own.
2. Make the smallest change that does it.
3. Run `node tools/check.mjs`. It finds missing or wrong picture files, scripts that don't fit together, split sets, leaked contact details, and commits made under a personal address. It needs Node 18 or newer and nothing else.
4. Look at it in a browser at computer size (1440 by 900) and phone size (390 by 844), going in and coming back out, with no errors in the console. Try a text effect in Helvetica Neue, Arial and Roboto too; [DESIGN.md](DESIGN.md) says how, under Motion. Say plainly what you didn't test. Safari and a real iPhone often behave differently from Chromium.
5. Show Greg: pictures of before and after, or something to open on an iPhone. That can be a private page, if your tool can make one, or the test copy that every pushed branch gets ([docs/HOW-IT-RUNS.md](docs/HOW-IT-RUNS.md), under "A second copy").
6. After the yes, publish as [docs/HOW-IT-RUNS.md](docs/HOW-IT-RUNS.md) says, then check the real address.
7. In the same piece of work, bring the guides up to date: `docs/STATUS.md`, with a row under "What changed", and `docs/DECISIONS.md` if Greg decided something, with the date and Greg's exact words. If someone else publishes your change, leave the row to them.

## Working with Greg

Lead with the answer, keep it short, and use plain words. For anything Greg has to do, spell out which app, what to click and what to paste. Before a risky step, say how sure you are and what could go wrong.
