# Status

Update this page in the same piece of work as any change. Dates are New York time.

## Which repository is live

**This one: the folder `site/` on the branch `main`,** since December 27, 2026, 10:06 PM New York time.

Before that the site ran from [stinkmoon/ten-years-zoom](https://github.com/stinkmoon/ten-years-zoom). That repository stays online and public: it is the way back, and old test pages use its files. A change to the site made there doesn't show.

## Who does what

- Greg decides. Nothing goes live without Greg's yes.
- Claude publishes. Codex and other assistants prepare a branch and a draft pull request, and don't merge.
- Codex keeps a work log in the shared folder Greg set up for Codex and Claude. If you can reach that folder, read the log before you start.

## Under way, not live

- **The site for networks that block GitHub.** Visitors there still get the old liveBooks pages. A second copy runs on Cloudflare Pages and waits for an address on Greg's domain, which liveBooks' support was asked to add on December 28, 2026. Please don't start another fix. [HOW-IT-RUNS.md](HOW-IT-RUNS.md) explains the copy.
- **The branches on GitHub** that start with `claude/` are left over, because Claude couldn't delete them. They were compared with `main` on December 28, 2026, 9 PM: all their work is live. A branch pushed after that may be new work, except eight: `claude/project-thread-bstemw`, the test of the 10 Years job, in which nothing is needed; `claude/project-thread-4rj6hd`, the front page words for Google, which are live; `claude/project-thread-o23w3x`, the longer Check Ins statement, which is live; `claude/removed-vantage-point-sky`, `claude/sky-behind-iphone-toolbar` and `claude/sky-under-iphone-clock`, the sky of Removed Vantage Point, which is live; `claude/venice-sky-iphone-edges`, the dark edges of the Venice sunsets, which are live; and `claude/project-thread-74p08x`, the words for Google on the series pages, which are live.

## The series, in the site's order

| Series | Pictures | Words on its page |
|---|---|---|
| 10 Years | 2,167 | A short line. Greg will write the statement |
| Steps of the Post Office | 85 | "Statement coming soon." |
| Nobody Shoots Film This Way | 8 | A short line |
| Counter Portraits | 410 | Statement, and a link to a 2017 article |
| It Was What It Was: Sunsets in Venice | 11 | "Statement coming soon." |
| Check Ins | 242 | Statement |
| Still lifes | 24, eight of them also in For the Eye | None |
| For the Eye | 8 | Statement, in braille that turns into print and can be read aloud, and a text for each picture except THIMK |
| Kobe | 15 | None |
| Removed Vantage Point | 24 | Statement, and under the pictures words by David Lynch |
| Good Trees | 33 | Statement |

3,019 pictures, counting the shared eight once. 10 Years runs from October 31, 2016 to December 30, 2026.

## Waiting for Greg

- A look at the real address in Safari and on a real iPhone, at everything that went live on December 27 and 28, 2026. Most of it was tested in Chromium only, and nothing on a real Android phone.
- Listening once to all of "Read aloud" on the For the Eye page, a little over two minutes, for words the AI voice says wrong. So far only a speech recognizer has checked it.
- Statements for 10 Years, Steps of the Post Office and Sunsets in Venice.
- The words by David Lynch on the page of Removed Vantage Point: Greg wrote them down, and they still need a check against the video (Lynch's MasterClass, chapter 3, at 2:37). They stand in `LYNCH` in `site/js/pages.js`.
- A look at the sky behind the gallery of Removed Vantage Point on the wall, on a real iPhone, and at that gallery and its page in Safari on a Mac and on an Android phone. Both were tested in Chrome on a Mac, on the real address too. On Greg's iPhone the white strip at the bottom of the page is confirmed gone (December 31, 2026). The one at the top of the gallery on the wall was fixed the same night, and still needs a look there.
- Greg's word on whether the white strips round the Venice sunsets are gone on a real iPhone: the gallery, a single sunset, the series page to its end, and white again after leaving. It was tested only in Chrome, with the iPhone's rules switched on by hand and the still sky.
- A look at the new Index in Safari, on a real iPhone and on an Android phone: Find, the month and day menus, and the names that hold still. It was tested in Chrome on a Mac only, at computer, tablet and phone size.
- Whether four pictures of Removed Vantage Point (15, 22, 23 and 24) should have titles. The Index lists them as Untitled, by Greg's choice; their own pages show no title.
- Exact years for Good Trees.
- Greg's word on the dates of six For the Eye pictures: Bubble Wrap Braille, Candy Button Braille, Nail Braille, Adderall Superman, Dorsal Simultanagnosia and Full Circle. Change none of them without it.
- Whether to take down the old public test pages in ten-years-zoom.
- On GitHub: profile picture, Settings, Emails, "Keep my email addresses private". Until it is on, don't use GitHub's merge button here. [HOW-IT-RUNS.md](HOW-IT-RUNS.md) says why.
- Whether to delete eight picture files nothing uses: the single halves of the two sets of two, named in [CODE-MAP.md](CODE-MAP.md).

## Known and left as is

Greg knows these from the audit of December 27, 2026 and hasn't asked for a change. Don't build them unasked.

- A wrong web address shows the opening picture without a word.
- With scripts turned off, the real site is a blank page.
- If GitHub is slow, the screen can stay white for up to 8 seconds.
- Links to the whole wall (`/photographs`) and to About show no picture in a message.
- On phones 320 wide the day controls sit a little left of center. The Series list scrolls by 2 pixels at 360 by 640.

Found since the audit: a wrong part after the `#` in an address shows the whole wall without a word.

## What changed

Newest first. Undo is in [HOW-IT-RUNS.md](HOW-IT-RUNS.md).

| Date | Change | Commit here |
|---|---|---|
| 2026-12-31 21:56 | Index: Check Ins stands under Places as Playa Vista, CA and the sunsets as Venice, CA, and Find knows both | `c0030f7` |
| 2026-12-31 21:54 | Index: the four pictures of Removed Vantage Point with a blank title stand under Untitled, with the five that had that title | `6e93223` |
| 2026-12-31 21:49 | Index: 10 Years, Steps of the Post Office and Counter Portraits stand under Places as Midtown Manhattan, NY, and Find knows it | `5278498` |
| 2026-12-31 21:38 | Index: the large letter beside the titles reaches the last one at the foot of the page. Greg saw it stop at P on a tall window | `a595cd1` |
| 2026-12-31 21:31 | Index: like the index of a book. Days, Years, Places, Titles and Numbers across all series, their names hold still while the pictures go by, and a large letter runs beside the titles. Find is larger and takes any number of words, in every series. 24 places got their state | `ae1662b` |
| 2026-12-31 16:26 | Each of the eleven series pages has its own title, description and text for Google, there before the scripts run. Visitors see only the new title of the browser tab | `4785607` |
| 2026-12-31 02:46 | Venice sunsets: on an iPhone the dark goes on behind the clock and Safari's toolbar, on the gallery, a single sunset and the series page, where Greg's iPhone showed white strips. To undo only this, reverse this commit, as [HOW-IT-RUNS.md](HOW-IT-RUNS.md) says | `dbeeaeb` |
| 2026-12-31 02:26 | Removed Vantage Point: on phones and tablets the sky on the wall comes out of the white behind the clock, where Greg's iPhone showed a white strip. To undo only this, reverse this commit, as [HOW-IT-RUNS.md](HOW-IT-RUNS.md) says | `20c0671` |
| 2026-12-31 02:00 | Removed Vantage Point: the sky drifts behind the gallery on the wall too, with white round the seven pictures that stand on white | `47a3f5b` |
| 2026-12-30 22:06 | Removed Vantage Point: on an iPhone the sky goes on behind Safari's address bar, where it left a white strip. Greg saw on an iPhone on December 31, 2026, 2:04 AM, that the strip is gone | `d1f5237` |
| 2026-12-30 15:48 | Removed Vantage Point: a sky drifts behind its page, in the blues of its pictures, and closes to white behind the seven that stand on white. The statement is longer, and words by David Lynch stand under the pictures | `65ee00a` |
| 2026-12-30 15:41 | Check Ins: a longer artist statement, three paragraphs, in the size of the other whole statements. It replaces the short text | `01b7bc6` |
| 2026-12-30 10:12 | The front page has its own title and description for Google. Every other page keeps the ones it had. Nothing in the pages themselves looks different | `c311a96` |
| 2026-12-30 10:09 | Greg's own font, StinkMoon Sans 0.200, is stored in [fonts/](../fonts/README.md). The site doesn't use it | None: outside `site/` |
| 2026-12-28 21:31 | 10 Years: December 23, 24 and 28 are up, the first days added by the new job. From now on it adds new days by itself, with a commit named "10 Years: add ..." and no row here | `dd6e49d` |
| 2026-12-28 20:59 | About: scrolled fast, the words leave trails of light, while "But I'm not built for reality." stays still and sharp, then goes with the others. No words changed | `1559e96` |
| 2026-12-28 19:37 | For the Eye: the whole statement stands in braille, and five lines at a time turn into print where the visitor reads. "Read in print" shows all of it. "Read aloud" speaks it in an AI voice, only when pressed | `4f13413` |
| 2026-12-28 12:49 | For the Eye: the translated words no longer hop by up to a pixel in Chrome when the motion ends. Both text effects were tried in Roboto; the film title needed no change | `4d54f42` |
| 2026-12-28 10:13 | Nobody Shoots Film This Way: its title turns to film on the way from the Series list into the gallery, and again from the gallery to the list | `b315e9d` |
| 2026-12-28 09:31 | The job that picks the pictures for shared links tries six times a day instead of once | None: `e49732a` in [gallery-link-pictures](https://github.com/stinkmoon/gallery-link-pictures) |
| 2026-12-27 22:51 | Links to a gallery show one of its pictures, a new random one each day, and the name of the series. The front page shows Blueberreyes. Good Trees and Steps of the Post Office have their own addresses | None: in liveBooks, and in [gallery-link-pictures](https://github.com/stinkmoon/gallery-link-pictures) |
| 2026-12-27 22:42 | A copied link to an opened gallery, a picture or a day carries the address of its series (`/photographs/kobe#kobe-3`). Old links still work | `3cc9146` |
| 2026-12-27 22:17 | Good Trees page: 11 rows of three, edge to edge, with even gaps | `3fde1a9` |
| 2026-12-27 22:06 | The live site moved to this repository. Pictures, words and code stayed the same | None: one line in liveBooks |

Before the move:

| Date | Change | Commit in ten-years-zoom |
|---|---|---|
| 2026-12-27 21:28 | For the Eye: the braille turns into words | `4d4f2bf` |
| 2026-12-27 19:28 | Good Trees: Greg's statement on the series page | `1c68724` |
| 2026-12-27 18:50 | For the Eye picture statements and the audit fixes, on the live site | `1b24108` |
| 2026-12-27 18:36 | Huggie: always both parts together | `7b0b96a` |
| 2026-12-27 18:34 | Dorsal Simultanagnosia: always both parts together | `03ee314` |
| 2026-12-27 14:02 | One order everywhere, and the years on the whole wall | `d995595` |
| 2026-12-27 13:53 | Add Good Trees, the eleventh series, with a motion that grows into a grid | `9613ee1` |
| 2026-12-27 13:41 | Hang the Venice sunsets in the dark, under a sky that moves | `557cbfa` |
| 2026-12-27 13:11 | Series list: years under each title, latest first | `18f078f` |
| 2026-12-27 10:12 | Keep pictures whole when the wall takes them over from a page | `7c35d5c` |
| 2026-12-27 01:32 | Say "Statement coming soon." on the Steps of the Post Office page | `f29761b` |
| 2026-12-27 01:20 | Add Steps of the Post Office, with its own staircase motion | `4b53abb` |
| 2026-12-25 11:21 | Quieter scrolling on the six smaller series pages | `8978052` |
| 2026-12-25 07:59 | Line up the columns of 10 Years and Counter Portraits, with a short last row | `442f209` |
| 2026-12-25 07:53 | Open Check Ins as equal rows, 22 by 11, so that its columns line up | `80f3ac0` |
| 2026-12-25 06:26 | Keep the photo count right after the last word of each series name in the menu | `a8a2802` |
| 2026-12-25 05:22 | Let Safari's toolbar on iPhone follow the page color instead of the opening layer | `eb5b195` |
| 2026-12-25 04:47 | Let each series and the About page keep its own web address | `cb0608a` |
| 2026-12-25 04:40 | Give the large 10 Years copies the same colors as the smaller ones (sRGB) | `8bdfbec` |
| 2026-12-25 04:37 | Show the day in hand in 10 Years larger, from 720 pixel copies | `02bf992` |
| 2026-12-25 04:31 | Add the year to the copyright line | `7efb3bd` |
| 2026-12-25 04:27 | Add the launch copy of the site | `95079ec` |
