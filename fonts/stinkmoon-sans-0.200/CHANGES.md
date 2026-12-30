# StinkMoon Sans 0.200 changes

StinkMoon Sans 0.200 is a changed version of Remus Variable 0.200. The authors of the earlier fonts do not support this version.

## What is different from Remus Variable 0.200, in every version of StinkMoon Sans

- Three static fonts, Regular (400), Medium (500) and Bold (700), made from the two upright masters. Medium lies halfway between them. So that the masters fit each other, the contours of the one quarter and three quarters signs were reordered, the letter eng was given one curve point, and one point of the letter oe was moved in the bold master.
- One set of heights in every weight: x-height 524, capitals 724, ascender 729, descender -218, digits 709 and 724.
- Every digit is 556 units wide in every weight. The pnum feature swaps in a narrow 1. Digits are kerned only against / # € ] - %, by one value for all ten digits, the same in every weight.
- Every dot is the same round dot: period, colon, the dots of i and j, the dieresis and the rest. The comma, the curly quotes and the comma below letters are that dot with a tail. Colon and semicolon are 278 units wide in every weight.
- The em dash and the en dash keep their widths and have white at both ends.
- Fourteen Latin Extended-A letters that the source lacks were added. The character set was cut down to 352 characters.
- 228 kerning pairs were opened so that no two letters touch at a letter-spacing of -0.044em. Accented letters follow their base letters.
- Natural-stem hinting with ttfautohint. The features are kern, pnum and tnum, and nothing else.
- New names: the family is StinkMoon Sans. The desktop files are `StinkMoonSans-Regular.ttf`, `StinkMoonSans-Medium.ttf` and `StinkMoonSans-Bold.ttf`. The web files have the same names ending in .core.woff2 and .ext.woff2.

## 0.200, December 30, 2026: an audit of 0.100

- **y.** The inner edge of the tail is the source's own curve again in the bold, and a smooth blend of the two masters in the medium. 0.100 had flattened it into a short upright piece. The regular did not change.
- **Hyphen.** In the medium and the bold it is now the dashes' stroke, 88 and 104 units thick (it was 103 and 135), at the dashes' height, with the dashes' white at its ends. The regular already was. Its advance width did not change.
- **Slash and backslash.** They are as thick across as the upright bar: 68, 84 and 100 units. The slash was 52, 73 and 93. Same advance width. The slash keeps its outer corners; the backslash is now its mirror image.
- **Comma, semicolon, curly quotes, comma below letters.** The outer edge of the tail now leaves the dot along the dot's own curve, so the head is the same round dot as the period. Same boxes, same advance widths.
- **Masculine ordinal (U+00BA).** 0.100 showed an ordinary letter o there. It is now the raised o over a bar of TeX Gyre Heros 2.004, 365 units wide (it was 546, 579 and 612). This is the only advance width that changed.
- **Line metrics.** Ascender 975, descender -217, line gap 0 (they were 950, -250, 0). Text sits 0.029 em lower in its line than in 0.100. `SOURCE.md` says where the numbers come from.
- **Font information.** The PANOSE classification is filled in. The version is 0.200 in every record. The copyright record carries the notice of Remus Variable 0.200 word for word.
- No kerning value changed. No line of text changes its length against 0.100, unless it holds the character º.
- **Papers.** `SOURCE.md` is corrected: in 0.100 it still used the working name and described a source folder that was not in the release. `MANIFEST.txt` is new. The notices of the earlier fonts are their own files, unchanged. The folder source/ holds everything needed to build the fonts again.

## The name

Named StinkMoon Sans by Greg on December 28, 2026. It was called Ownfont Draft before; only the name changed.
