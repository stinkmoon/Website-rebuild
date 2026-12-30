# StinkMoon Sans

Greg's own font, version 0.200. **It is only stored here. The website doesn't use it:** nothing in `site/` loads it, and [DESIGN.md](../DESIGN.md) still says "No web font". Putting it on the site needs Greg's yes.

Everything is in [stinkmoon-sans-0.200/](stinkmoon-sans-0.200): three desktop fonts (`.ttf`), six web fonts (`.woff2`) with their css, the license and notices, and the source.

## License

StinkMoon Sans is a changed version of Remus Variable 0.200, which is based on TeX Gyre Heros. It is under the [GUST Font License](stinkmoon-sans-0.200/GUST-FONT-LICENSE.txt), an instance of the LaTeX Project Public License 1.3c. The license and notices always travel with the font. The authors of the earlier fonts don't support this version.

[CHANGES.md](stinkmoon-sans-0.200/CHANGES.md) says what is different from the originals, and [SOURCE.md](stinkmoon-sans-0.200/SOURCE.md) where to get them unchanged.

## What differs from the original package

On December 30, 2026, before the font was stored here:

- `AUTHORS.txt` and `README-TeX-Gyre-Heros.txt` leave out one email address each, because this repository holds none. Names and all other words are as they were. These two files don't match the checksums in `MANIFEST.txt`.
- `source/check.py`, a test script, is left out. `SOURCE.md` and `MANIFEST.txt` still name it. The fonts can be built without it.
