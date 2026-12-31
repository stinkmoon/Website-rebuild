# Code map

Plain HTML, CSS and JavaScript modules. No build step. The wall is drawn on a canvas; the series pages, Index and menus are ordinary HTML. Comments at the top of each file explain it in more depth.

## To change this, open that

Files are in `site/`.

| Change | Where |
|---|---|
| A title, caption or date of a picture | `js/data.js` **and** `index.html`. See "A title, caption or date" below |
| A statement for a whole series | `js/words.js`. See "A new statement" below |
| A text about a single For the Eye picture | `js/notes.js`. A braille message stands there twice: in words (`says`) and dot by dot (`dots`) |
| The order of the series | `ORDER` in `js/layout.js`, and for the five long series the Index as well. See "The order of the series" below |
| The years shown for a series | `years()` in `js/layout.js` for the Series list and the wall; `trees.years` in `js/trees.js`. Two stand once more for the series page: Counter Portraits in `facts()` in `js/pages.js`, Steps of the Post Office as `stairs.when` in `js/stairs.js` |
| The order inside a gallery on the wall, or the color behind an opened picture | `js/hang.js` |
| The rows on a series page | `ROWS` in `js/pages.js` |
| Colors, type, spacing | `css/site.css`, following [DESIGN.md](../DESIGN.md) |
| The small pictures in the Index | `css/thumbs.css`, written from the picture list |
| The opening, top bar, About | `index.html`. The liveBooks block depends on some of its exact text: see [HOW-IT-RUNS.md](HOW-IT-RUNS.md). How About moves is in `js/about.js`, which goes by the order of its sentences |
| The front page's title and description for Google | `FRONT` in `js/main.js`, **and** the same words on the Home page in liveBooks. The other titles are in `js/main.js` too; their one shared description is in `index.html` |
| New pictures in 10 Years | A job adds them: `.github/workflows/ten-years.yml` runs `tools/pictures/ten_years_drive.py`, which uses `ten_years.py`. See "10 Years by itself" in [HOW-IT-RUNS.md](HOW-IT-RUNS.md) |
| The order of Steps of the Post Office | `LINE` in `js/stairs.js` |
| The order of Good Trees | `GROVE` in `js/trees.js`, with `SIZE` and `ALT` in the same order, **and** the three sheets in `a/trees/` made again in that order with `tools/pictures/good_trees.py` (its `ORDER`; needs Greg's 33 scans). Old sheets with a new order show the wrong small pictures, and the check can't see it. Scans 394 and 375 stay side by side, in that order, in one row |

### A title, caption or date

- `js/data.js`: `title`, `lines` (the caption), `year` and `place`. The year usually stands in the caption too. The eight For the Eye pictures stand in this file twice.
- `index.html`: the picture's row in the list, which the Index reads. It has the title, the place, and the year twice (`data-year` and the `y` cell).
- The opening names Blueberreyes and its year once more, in `index.html`.
- Some For the Eye titles come up in Greg's sentences in `js/notes.js`. Don't reword those; ask Greg.

### The order of the series

`ORDER` in `js/layout.js` moves the wall, the Series list, the next-series links, the choice of series in the Index and the single pictures there. (The eight of For the Eye stay with Still lifes in the Index.) 10 Years stays first.

The five long series at the foot of the Index are placed by hand: the three sections in `index.html`, and `makeStairs()` and `makeTrees()` in `js/index-view.js`, which put Steps of the Post Office after the first section and Good Trees last. The check compares only the three sections, so look at the foot of the Index. Then change the table in STATUS.

### A new statement

Add one entry to `js/words.js`, named after the series, such as `"steps-of-the-post-office-statement"`, with Greg's exact words. `\n\n` starts a new paragraph. The page then shows it and drops "Statement coming soon." by itself.

The For the Eye statement also has braille dots and a recording. Before you change a word of it, read the row `statement/` under "All scripts".

Greg's single line breaks (`\n`) show only on Good Trees, through the `good-trees` rule for `.said-long p` in `css/site.css`. If another statement has them, add that series to the rule. "Do not edit" at the top of `words.js` means: never reword.

## All scripts

| File in `js/` | What it does |
|---|---|
| `first.js` | Shows the opening picture before the rest has loaded |
| `main.js` | Start-up, menu, words around pictures, moves between wall and pages |
| `address.js` | Web addresses, on the real site and on a local copy |
| `where.js` | Turns a short file name into its full address |
| `data.js`, `words.js`, `notes.js` | Content |
| `layout.js`, `hang.js` | Where every picture stands |
| `wall.js`, `gl.js`, `tiles.js` | The wall: movement, drawing, loading pictures |
| `pages.js`, `arrive.js` | Series pages, and the quiet fade on the smaller ones |
| `braille.js` | The braille that turns into words on the For the Eye page |
| `statement/` | The whole statement on the For the Eye page: braille that turns into print five lines at a time (`LINES` in `index.js`), and "Read aloud" (`aloud.js`). The recording and its word times are in `a/statement/`, asked for by name, which the check can't see. **If that statement ever changes, both must be made again,** or the button says "Could not play". The top of `aloud.js` says which voice it is and what the times mean; there is no script for making them here. `cells.js` has dots for the letters and for `, ; : . ’ —` only: a digit or any other sign gets none. The notices in `vendor/` stay word for word |
| `about.js` | The About page while it is scrolled: the trails of light, and the one line that stays. `LINE` says which sentence that is. If the sentences on About ever change, look there |
| `index-view.js`, `frame.js` | The Index and its small preview |
| `time.js`, `days.js` | Stepping through the days in 10 Years and Check Ins |
| `stairs.js`, `dusk.js`, `trees.js` | Own motions of Steps of the Post Office, Sunsets in Venice, Good Trees. `dusk.js` also gives the page and the body the plain dark color, which Safari on iPhone shows behind the clock and its toolbar |
| `open-sky.js` | The drifting sky behind the page of Removed Vantage Point and behind that gallery opened on the wall, and the color that runs through the words by David Lynch (`LYNCH` in `pages.js`). `AIR` has one sky for each row, or nothing for a row on white: if the rows of that series change (`ROWS` in `pages.js`), change `AIR` and the `ROWS` in this file with them. `wall.js` calls `hang()` each time it draws and says how much sky there is, so the sky comes and goes with every move; `given()` and `taken()` pass it between the page and the wall. `clock` keeps the top edge white on phones and tablets. `under()` gives the page the plain color of the sky, for the part behind Safari's toolbar that the drawing doesn't reach. The MIT notice in it stays word for word |
| `film-transition.js`, `film.js` | The title of Nobody Shoots Film This Way as a strip of film, between the Series list and its gallery. `FOLDS` in `film.js` has only this title's letters: a letter without a fold means no film. `film.js` is asked for by name, which the check can't see. The MIT notice in it stays word for word |

## Pictures

Each picture exists at several sizes. Small ones are packed together in sheets; `sourcesFor()` in `js/tiles.js` knows which file and which part of it to use. So **replacing or adding a picture means making sheets again too**, not just swapping one file.

| Folder | What is in it |
|---|---|
| `img/`, `img/big/` | Pictures of the six smaller series, normal and large |
| `a/still/` | Sheets for those six series |
| `a/ten/` | 10 Years. `day/` has one picture per date; all other sizes are made from it |
| `a/check/`, `a/portraits/`, `a/steps/`, `a/trees/` | Check Ins, Counter Portraits, Steps of the Post Office, Good Trees |
| `a/statement/` | No pictures: the recording of the For the Eye statement and the time of each word |

In both `img/` and `img/big/`, `still-lifes-06`, `07`, `13` and `14` are the old single halves of the two sets of two. Nothing uses them. Don't bring them back.

**10 Years by hand.** A job adds new days by itself. If it can't, put Greg's new pictures in one folder, one per day, each named for its date, such as `2026-12-23.jpg`. Then run:

`python3 tools/pictures/ten_years.py FOLDER path/to/site`

It makes every size and updates the dates, the counts and the list of grids. It refuses the days Greg took out and never crops. It needs Python 3.9 or newer with Pillow. Afterwards check the same folder: `node tools/check.mjs path/to/site`.

On the whole wall 10 Years shows its first 2,160 pictures (`DAYS` in `js/hang.js`); newer ones show once the series is opened. Changing that is a visual change to show Greg.

`tools/pictures/` also has the scripts for Good Trees and Steps of the Post Office. There are none yet for Counter Portraits, Check Ins or the sheets in `a/still/`.
