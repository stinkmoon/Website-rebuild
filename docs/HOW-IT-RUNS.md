# How the site runs

## The path from code to visitor

1. **liveBooks** is Greg's web host and owns the address. A block of code in its site-wide footer shows on every page.
2. That block fetches `site/index.html` from this repository's GitHub Pages and shows it in place of the old liveBooks page. Its line `var HOME = 'https://stinkmoon.github.io/Website-rebuild/site/';` decides where the site comes from. The capital W matters: GitHub answers "not found" to a small one.
3. GitHub Pages serves what is on `main`. **A push to `site/` there is live in one or two minutes**; browsers may keep old files up to 10 minutes. There is no other step.
4. If GitHub can't be reached within 8 seconds, the old liveBooks page shows. If GitHub answers later than that, the new site still takes its place. Some networks block GitHub's address; visitors there always get the old page.

[livebooks-footer-block-WITHOUT-CONTACT.txt](livebooks-footer-block-WITHOUT-CONTACT.txt) is a copy of the block for reading only. Greg's contact lines are taken out, so never paste it into liveBooks.

The block also:
- adds Greg's contact lines to the About page
- gives some series an address of their own, such as `/photographs/kobe` (its `PAGES` list; a new one also needs a page made in liveBooks)
- removes the "don't list this" line meant for search engines, which is there because the GitHub copy shouldn't be listed

**It finds three pieces of `site/index.html` by their exact text:** the `<meta name="robots"` line, `<p>Brooklyn, New York</p>` (the contact lines go in front of it) and the `<link rel="canonical"` line. Every `src`, `href` and `srcset` in that file must be in double quotes. Change one of these and the contact lines can vanish from the real site while a local copy looks right.

On a local copy or on GitHub, series addresses look like `#page-kobe` instead.

## A second copy, not in use yet

For visitors on networks that block GitHub, Cloudflare Pages has kept a second copy of `site/` since December 28, 2026. No visitor gets it yet. Its own address can be blocked in the same way, so it first needs an address on Greg's domain, and only liveBooks can add that. After that the footer block has to be changed to use it, and that needs Greg's yes.

- It follows `main` by itself: a push updates both copies, and there is nothing extra to do. On GitHub each commit has a check named "Cloudflare Pages" that says whether it worked.
- Every branch you push gets a public web address there too, shown with that check as "Branch Preview URL". Greg can open it on an iPhone to see a change before it goes live; only the contact lines are missing there. Anyone else who has the address can open it too, so a branch here is never private.
- Please don't set up another copy or another workaround. [STATUS.md](STATUS.md) says how it stands.

## The pictures in shared links

When someone sends a link to a gallery, the message shows one of its pictures and its name. Message apps don't run the site's code, so both come from liveBooks:

- Each gallery page in liveBooks, and Home, has an HTML block with one line: `<meta property="og:image" content="https://stinkmoon.github.io/gallery-link-pictures/kobe.jpg">`, with that page's own file name.
- The name is the page's own title, or the Facebook title under SEO & Sharing.
- The repository [gallery-link-pictures](https://github.com/stinkmoon/gallery-link-pictures) picks a new random picture for each gallery once a day, from the live site's files. The front page keeps Blueberreyes. A picture named in its `leave-out.txt` is never picked.
- GitHub can start such a daily job late, or not at all. So it tries six times a day, from 3:23 AM to 1:23 PM New York time (an hour later in summer), and stops at once when that day's pictures are up. If no try starts, the last pictures stay.

A new series needs a page in liveBooks with such a block, a line in the `PAGES` list of the footer block, and a look at `list.mjs` in that repository. Never rename that repository or make it private: the links would lose their pictures. To undo, delete those HTML blocks in liveBooks and publish; that is Greg's to decide.

## 10 Years by itself

On December 28, 2026, Greg decided that new days in 10 Years go on the live site without a yes for each. For everything else the rule stays: nothing goes live without Greg's yes.

The job `.github/workflows/ten-years.yml` looks in Greg's shared Drive folder, where the picked pictures are kept, one per day, each named for its date. It only reads there. GitHub can start such a job hours late, or not at all, so it tries six times a day. When it finds a new day, it:

1. makes every size with `tools/pictures/ten_years.py` and brings the dates, the counts and [STATUS.md](STATUS.md) up to date
2. runs `node tools/check.mjs`, and publishes nothing if that finds a problem
3. puts it all on `main` as one commit named "10 Years: add ..."
4. asks GitHub Pages to build the site, because a push by a job doesn't do that, and waits until the live site shows the new days

**What waits for Greg.** The job never swaps or removes a picture. It leaves alone, and lists in an issue here named "10 Years: pictures that wait for Greg":
- a picture that was swapped, changed or removed in Drive after it went on the site
- a new picture that lies on its side, is very small, isn't 3 by 4 or can't be opened, and a raw file (`.dng`)
- two pictures for one day, a day still to come, and more than 31 new days at once

The 13 days Greg took out are skipped without a word.

**After Greg decides**, do it by hand like any other change. `TEN_YEARS_FOLDER=link python3 tools/pictures/ten_years_drive.py --seen 2026-12-23` then tells the job that this day is settled; publish the changed `tools/pictures/ten-years-seen.json` with it. That file holds a fingerprint of each picture's file in Drive, never a link.

**The link to the folder is private.** It is kept only as a secret named `TEN_YEARS_FOLDER` (Settings, Secrets and variables, Actions). Never write it in a file, a commit or an issue. The folder has to stay shared as "Anyone with the link". If Google changes its list page, the job stops and changes nothing.

**By hand:** on GitHub, Actions, "New days for 10 Years", Run workflow. With "Only look and report" ticked, nothing changes. **To stop it:** the same page, the three dots, Disable workflow. **To take a day back:** undo its commit as described under "Undo", then use `--seen` for that day, or the job adds it again.

## Publishing

After Greg's yes, on your own machine, with your branch already on GitHub:

1. `git config user.email` must print a no-reply address. If it prints anything else, or nothing, set your tool's own no-reply address first.
2. Put the change on `main` as one commit, so that it can be undone in one step:

   ```
   git fetch origin
   git switch main
   git merge --ff-only origin/main
   git merge --squash origin/YOUR-BRANCH
   git commit -m "What changed, in one plain sentence"
   node tools/check.mjs
   git push origin main
   ```

   If the check finds something, don't push.
3. Wait two minutes and check the real address.
4. Bring the guides up to date in a second commit: a row under "What changed" in [STATUS.md](STATUS.md) with the short hash of the commit you just pushed, and [DECISIONS.md](DECISIONS.md) if Greg decided something. Push that too.
5. Close the pull request, if there is one, and delete your branch on GitHub: `git push origin --delete YOUR-BRANCH`. If your tool can't delete it, say so in [STATUS.md](STATUS.md), so that nobody takes the branch for work still under way.

**Don't use GitHub's merge button** until Greg has turned on "Keep my email addresses private" (GitHub, profile picture, Settings, Emails). Without it, the button writes the address of Greg's GitHub account into the public history, and that can't be changed later.

## Undo

- **One change:** find its commit in the first table under "What changed" in [STATUS.md](STATUS.md). On a new branch from `main`, in the top folder, run `git diff --binary COMMIT~1 COMMIT -- site | git apply -R`. It takes back that change's part of the site and leaves the guides alone; a plain `git revert` often stops at a guide that was edited since. If git says the patch doesn't apply, nothing was changed and later changes are in the way: tell Greg what else is involved. If it applies, check it, show Greg, and publish it like any other change.
- **A change from before the move** (the second table there)**:** the same, but its commit is in ten-years-zoom, so the command is `git -C path/to/ten-years-zoom diff --binary COMMIT~1 COMMIT -- site | git apply -R`.
- **The move to this repository:** in the footer block, put back the line `var HOME = 'https://stinkmoon.github.io/ten-years-zoom/site/';`, as described under "Changing the footer block". The site then shows what ten-years-zoom holds, which is how it was on December 27, 2026, at 10:06 PM. Changes made here since then are gone from view.
- **The whole new site:** delete the footer block and click Publish. The old liveBooks pages come back. Copy the block somewhere safe first, because it holds the contact lines.

After undoing a change, correct the guides by hand: they still describe it. The undo gets a row of its own under "What changed".

## Changing the footer block

Only when Greg asks for it. In liveBooks, open Content, then Footer.

1. Copy the whole HTML block into a private note first. It is the way back.
2. Change only the line you came for. Paste it, don't type it: curly quotes (‘ ’) instead of straight ones turn every page white, and the 8 seconds don't help against that.
3. Click Save, then look at Preview. **If the page stays white, don't publish:** put the old block back.
4. Publish has no "are you sure", and it sends out every other unpublished liveBooks edit too. Then look at the real address: every series, and the contact lines on About.

## Limits

GitHub Pages allows a published site of up to 1 GB, recommends a repository under 1 GB, and has a soft limit of 100 GB of traffic a month. `site/` is about 0.2 GB. GitHub's free plan serves Pages only from public repositories. ([GitHub's limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits))

Never rename this repository or make it private: its address stops working, and visitors get the old liveBooks pages without a word.
