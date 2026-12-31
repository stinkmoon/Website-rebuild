# Design: Gregory Diamond Photography

**This is the locked design system.** It records the live site as Greg approved it. Read it before touching anything visual, and change it only when Greg asks. If a design skill or plugin (Hallmark, Taste Skill, frontend design or another) disagrees with this page, this page wins.

## The idea

White, type, pictures. Everything Greg shows stands on one wall you can walk up to: from far away eleven equal fields, closer one series, closer still one picture. Nothing decorates. The pictures bring the color.

- The first screen is one picture, Blueberreyes, whole, on its own turquoise. Then the days of 10 Years come in from all four edges and close round it until only they are left. Blueberreyes itself hangs in Still lifes.
- Every field on the wall has the same size and only full rows, whether it holds 8 pictures or more than two thousand.
- Pictures are always whole. No crops, rounded corners, shadows, frames or text on top of them.
- Controls are plain words, not icons or buttons with boxes, and they step back while you look.

## Color

The values live in `:root` at the top of `site/css/site.css`. Use the names, not new values.

| Name | Value | Where |
|---|---|---|
| `--paper`, `--ground` | `#fff` | The page. Scripts change `--ground` to the color behind an opened picture |
| `--ink` | `#16181c` | Text |
| `--soft` | `#5a5e66` | Captions and small facts |
| `--count` | `#41454d` | Picture counts and years |
| `--line` | `#d9dbdf` | The thin lines in the Index |
| `--sky` | `#3f72c6` | The one accent: the About page, focus rings, the marker on the date line. It is the blue of the sky in 10 Years on June 26, 2019 |
| `--berry` | `#62e0cd` | The opening only, from Blueberreyes |

- Three light greys are written out in the CSS, for quiet lines and for titles that step back: `#c3c6cc`, `#a9adb4`, `#a4a7ad`.
- **Behind a dark picture** `--ink`, `--soft` and `--count` turn light (`html.dark` in the CSS).
- **The Venice sunsets** have a dark moving sky whose colors were measured in Greg's sunsets (`SKIES` in `site/js/dusk.js`). `WORDS` in the same file turns the words light and `--line` dark; `--sky` is `#9dbbf7` there. On iPhones and iPads the sky melts into its plain dark color at the top and the bottom, because Safari shows one plain color behind the clock and its toolbar.
- **Removed Vantage Point** has a light moving sky behind its series page and behind the gallery opened on the wall. Its colors were measured in the pictures of each row and then lightened (`AIR` in `site/js/open-sky.js`). Behind the seven pictures that stand on white the page stays pure white, always. `--soft` is as dark as `--count` there, so that small words can be read on the blue. On the wall each picture gives the air round it its own sky, and the seven keep it away from them. On phones and tablets it also comes out of white at the top edge, because Safari keeps the part behind the clock plain. The pictures hang there with the same spacing as in the other galleries: Greg chose that over more space.
- **Behind one opened picture** (`TONES` in `site/js/hang.js`): chosen by hand for each picture of the six smaller series, `#121212` for Counter Portraits, white for 10 Years, Check Ins and Good Trees.
- **The film** in the title of Nobody Shoots Film This Way has its own colors, a dark glossy face and a pale back, written out where it is drawn (`site/js/film.js`). Its letters keep the color of the title.

## Type

One family: `"Helvetica Neue", Helvetica, Arial, sans-serif`, from the visitor's own device. No web font. So the letters differ: Helvetica Neue on Macs and iPhones, Arial on Windows computers, Roboto on Android phones. Two weights: 400 to read, 500 to name things (700 only for the two small headings on About and the chosen year in the Index).

| Role | Size |
|---|---|
| Greg's name in the top bar | 22px, 500 |
| Titles in the Series list | 27 to 60px, 500; down to 21px where the list wouldn't fit (`fitMenu()` in `site/js/main.js`) |
| Series title on its page, and "Index" | `clamp(2.5rem, 5.8vw, 5.8rem)`, 500, tight |
| Greg's short line | `clamp(1.55rem, 2.9vw, 2.7rem)`, 500 |
| The words by David Lynch, under the pictures of Removed Vantage Point | The size of Greg's short line, with the name at 15px |
| A whole statement | `clamp(1.2rem, 1.9vw, 1.7rem)`, 500, under a small "Artist statement" at 15px in `--soft` |
| A text about one picture | 17px |
| The next series, at the foot of a page | `clamp(1.85rem, 4vw, 3.8rem)`, 500 |
| Title under an opened picture | 19px, 500 |
| A picture's title in its caption on a series page | 16px, 500 |
| Captions, and the facts under an opened gallery's name | 14px |
| Top bar, controls, and the facts beside a series title | 15px |
| About | `clamp(1.7rem, 3.7vw, 3.65rem)` and `clamp(1.3rem, 2.1vw, 2rem)`, 500; the facts 17px |

Phones go a step smaller in places; see "small screens" in the CSS. The site's own words are in sentence case; Greg's titles keep Greg's capitals. No labels in capitals, no italics. Numbers are set so that digits line up (`tabular-nums`).

## Layout

- Page edge 28px, on a phone 16px. Top bar 64px, on a phone 52px. The phone layout starts below 760px wide; smaller changes come at 1080, 859, 429 and 359px. A phone held sideways has its own rules (480px high or less).
- Whole wall: four columns, three on an upright tablet, two on a phone, six on a phone held sideways. The words take the place after the last field; on a phone held sideways they stand in one line under the wall.
- Series page: title, then Greg's short line or the statement, then the pictures. Five of the smaller series and Good Trees stand in rows set by hand (`ROWS` in `site/js/pages.js`); Good Trees is an even grid of three columns, edge to edge, and on a phone one large picture above two small ones; For the Eye shows one work after another with its text; the four other long series have a page of their own kind.
- The bottom row keeps its places in every view: the way out at the left, stepping in the middle, the rest at the right.

## Motion

Motion shows where something went, or what the words are about; it is never decoration. Going back runs the same way in reverse.

- A picture travels from the wall to its page and back, as one object.
- Three series move in their own way, because of what they are: Steps of the Post Office unrolls like a staircase into one line; Good Trees grows up and branches into a formal grid; the Venice sunsets turn the white site into night.
- Behind the pictures of Removed Vantage Point the white opens like cloud, and a sky drifts there slowly, without a horizon. Under the pictures it goes on through all the skies of the page, round and round, and their blues run through the words by David Lynch, which are about a story without an end. Only the color of the letters changes. When the visitor leaves, the cloud closes (`site/js/open-sky.js`).
- The title of Nobody Shoots Film This Way is a strip of film. Chosen in the Series list, it is pulled out letter by letter and leaves by the left edge; in its gallery the film slides in from the left and turns into the heading from the first letter to the last. Opening the list from that gallery turns the heading back into film from the last letter to the first, and builds the title in the list the same way. It plays nowhere else (`site/js/film-transition.js`).
- On the For the Eye page the messages stand in braille. "Translate the braille" turns the dots into the words, in colors from the picture; "Back to the braille" runs it backwards (`site/js/braille.js`).
- The whole statement on the For the Eye page stands in braille, and five lines at a time turn into print where the visitor reads. The dots spread like ink into each letter and draw back into dots. "Read in print" shows all of it. "Read aloud" speaks it with a recorded AI voice, only when pressed, and the five lines follow the voice. It starts at the top or, for a visitor who has read on, at the lines in print (`site/js/statement/`).
- On the About page the words leave short trails of light while the page is scrolled fast, as if photographed at 1/40 s with the flash at the end. "But I'm not built for reality." stands in a room of its own and stays still and sharp while the rest streaks past; then it gives in and goes with the others. At reading speed, and whenever the page stands still, there is no light. A page that fits its window has no such room (`site/js/about.js`).
- On the smaller series pages each picture fades in once, as it is first scrolled to. No other page does that.
- Small arrivals that belong to the design: the opening picture and its words fade in, the titles in the Series list rise 14px into place, a page fades in.
- **Every text effect works in Helvetica Neue, Arial and Roboto.** This is Greg's rule for the whole site. To keep it, an effect measures the letters as the visitor's device draws them, and never counts on the widths, the heights or the line breaks of one font, because some phones let people choose yet another. Before you show Greg, try it in all three, at both sizes. In a test you can switch the font with an `@font-face` named "Helvetica Neue" that loads Roboto, or Arimo, which has Arial's widths; both are free. Helvetica Neue itself is only on Macs and iPhones.
- With Reduce Motion on, everything arrives at once, About is plain text without light, and the sky of Removed Vantage Point stands still. Without WebGL its page and its wall are white.

## Always keep

- Everything works by keyboard, with a visible focus ring.
- Pictures are described for people who can't see them: each picture of the smaller series and Good Trees in its own words, Counter Portraits with one shared line, 10 Years and Check Ins by date. The 85 of Steps of the Post Office have only a number so far.
- With scripts off, the opening picture, the Index and About still show on the GitHub copy.
- Touch targets about 44px high where there is room.
- Text about Greg's work is Greg's own, in the first person.

## Using design skills here

Greg asked for three: Hallmark, Taste Skill and frontend design. Here they may **check** the site or help shape something new that Greg asked for, inside this page. None may redesign it. What a skill finds is something to tell Greg, not something to fix unasked.

- **Hallmark:** only its audit. No redesign, theme, stamp, or files such as `tokens.css`.
- **Taste Skill:** only its critique. No style scripts, fonts, menus or buttons from it.
- **Frontend design:** this page is the brief, and the brief wins.

**These are Greg's choices, not faults:** no headline or button on the first screen; few sections; long statements; pages as wide as the screen; the visitor's own Helvetica or Arial; near-black instead of black; thin lines and square corners; the greys written out in the CSS; the "Artist statement" line above a statement; the For the Eye statement standing in braille; the light behind the moving words on About; pictures that fade in on the smaller pages.
