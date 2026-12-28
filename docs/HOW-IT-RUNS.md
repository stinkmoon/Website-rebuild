# How the site runs

## The path from code to visitor

1. **liveBooks** is Greg's web host and owns the address. A block of code in its site-wide footer shows on every page.
2. That block fetches `site/index.html` from GitHub Pages and shows it in place of the old liveBooks page. The line `var HOME = ...` in the block decides which repository that is. Today: `https://stinkmoon.github.io/ten-years-zoom/site/`.
3. GitHub Pages serves what is on `main`. **A push to `site/` there is live in one or two minutes**; browsers may keep old files up to 10 minutes. There is no other step.
4. If GitHub can't be reached within 8 seconds, the old liveBooks page shows.

[livebooks-footer-block-WITHOUT-CONTACT.txt](livebooks-footer-block-WITHOUT-CONTACT.txt) is a copy of the block for reading only. Greg's contact lines are taken out, so never paste it into liveBooks.

The block also:
- adds Greg's contact lines to the About page
- gives some series an address of their own, such as `/photographs/kobe` (its `PAGES` list; a new one also needs a page made in liveBooks)
- removes the "don't list this" line meant for search engines, which is there because the GitHub copy shouldn't be listed

**It finds three pieces of `site/index.html` by their exact text:** the `<meta name="robots"` line, `<p>Brooklyn, New York</p>` (the contact lines go in front of it) and the `<link rel="canonical"` line. Every `src`, `href` and `srcset` in that file must be in double quotes. Change one of these and the contact lines can vanish from the real site while a local copy looks right.

On a local copy or on GitHub, series addresses look like `#page-kobe` instead.

## Undo

- **One change:** find its commit in the table in [STATUS.md](STATUS.md). On a new branch from the live `main`, run `git revert` with that commit, check it, show Greg, and publish it like any other change. The newest change reverts cleanly; older ones often conflict with what came after. Then run `git revert --abort`, and tell Greg what else is involved.
- **A change from before the switch, once this repository is live:** its commit is in ten-years-zoom, so `git revert` doesn't know it here. From the top folder here, use `git -C path/to/ten-years-zoom diff --binary COMMIT~1 COMMIT -- site | git apply -R`. If git says the patch doesn't apply, later changes are in the way: tell Greg.
- **The whole new site:** in liveBooks, open Content, then Footer. Copy the HTML block somewhere safe first, because it holds the contact lines. Delete it and click Publish. The old pages come back. Publish also sends out any other unpublished liveBooks edits.

## Limits

GitHub Pages allows a published site of up to 1 GB, recommends a repository under 1 GB, and has a soft limit of 100 GB of traffic a month. `site/` is about 0.2 GB. GitHub's free plan serves Pages only from public repositories. ([GitHub's limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits))

Never rename the live repository or make it private: its address stops working, and visitors get the old liveBooks pages without a word.

## Switching the live site to this repository

Greg chose "Yes, move it and make it public" on December 27, 2026. It is under way. Where a step needs Greg's own click, give Greg the app, each click and the text to paste.

1. Before anything is merged here: on GitHub, click the profile picture, Settings, Emails, and turn on "Keep my email addresses private". Without it, every merge made with GitHub's button puts Greg's own address into the history, and that can't be changed later.
2. Look for unfinished website work in ten-years-zoom: open pull requests, and the branches STATUS names. Finish it there first, or bring it here right after the switch.
3. Here, run `sh tools/copy-from-live.sh` and `node tools/check.mjs`. Put the result on `main`, and make `main` the default branch.
4. Look at what the check doesn't read. `git log --all --format='%ae%n%ce' | sort -u` should show only no-reply addresses. Read the pull requests here too: their titles and comments become public with the repository. If anything private is in there, stop and tell Greg. Once public, it can't be taken back.
5. GitHub, this repository: Settings, General, at the bottom "Change visibility", public. From then on anyone can read these guides too. (With a paid GitHub plan it can stay private.)
6. GitHub, this repository: Settings, Pages, "Deploy from a branch", `main`, `/ (root)`, Save.
7. After a minute or two, open https://stinkmoon.github.io/Website-rebuild/site/ and go through every series at computer and phone size. The capital W matters: GitHub answers "not found" to a small one.
8. Prepare the changes of step 11, without putting them in place.
9. Run `git ls-remote https://github.com/stinkmoon/ten-years-zoom.git main`. If it doesn't print the commit in LIVE-COMMIT.txt, something changed meanwhile: start again at step 3. Then, in liveBooks, open Content, then Footer, and copy the whole HTML block into a note, as the way back. In liveBooks itself, replace only the line that starts with `var HOME`. Paste this, don't type it:

   `var HOME = 'https://stinkmoon.github.io/Website-rebuild/site/';`

   Look at it with Preview. **If the page stays white, don't publish:** put the old line back. The usual cause is curly quotes (‘ ’) instead of straight ones, and then every page would be white, because the 8 seconds only help when GitHub is slow. If Preview looks right, click Publish.
10. Check the real address: every series, and the contact lines on About. **To go back,** put the old `var HOME` line back and click Publish.
11. Right away, put in place what you prepared. Here, in one commit: delete `tools/copy-from-live.sh` and `docs/LIVE-COMMIT.txt`; change README, AGENTS ("Until the switch"), STATUS (what is live, and a new table under "What changed" for commits here), this page, and the `HOME` line in the copy of the block. In ten-years-zoom, a line in the README that points here. And new instructions for Codex, whose old ones name ten-years-zoom: a change published there after the switch would not show.

Leave ten-years-zoom online and public: it is the way back, and old test pages still use its files.
