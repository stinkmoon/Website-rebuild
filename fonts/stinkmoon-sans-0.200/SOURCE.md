# StinkMoon Sans 0.200 source

StinkMoon Sans 0.200 is a changed version of Remus Variable 0.200 at revision ba0761f. Remus Variable is based on TeX Gyre Heros 2.004, which is based on URW Nimbus Sans L. The authors of the earlier fonts do not support this version.

## Where the unchanged originals are

- Remus Variable 0.200, revision ba0761f: https://github.com/jensschnitzler/Remus-Variable/tree/ba0761f (the font's own notice names https://github.com/EPI-Type/remus)
- TeX Gyre Heros 2.004: https://www.gust.org.pl/projects/e-foundry/tex-gyre/heros

## What is in source/, and how to build the fonts again

| File | What it is |
|---|---|
| `source/masters-ufo.tar.gz` | The regular and the bold upright master of Remus Variable 0.200 as UFO, unchanged, as `source/masters.py` wrote them from the original's Glyphs file |
| `source/edits.py` | The design: every change that makes the font StinkMoon Sans. Unchanged since 0.100 |
| `source/polish.py` | The corrections of 0.200, applied after `source/edits.py` |
| `source/build.py` | The compiler: masters, edits, polish, three weights, hinting, web files, css, manifest |
| `source/check.py` | The acceptance checks |
| `source/requirements.txt` | The Python packages and versions the release was built with |

    python3 -m venv v && . v/bin/activate && pip install -r source/requirements.txt
    python3 source/build.py --output rebuilt

`source/build.py` checks the SHA-256 of its three inputs before it starts. With the packages of `source/requirements.txt` it wrote the same nine font files and the same css, byte for byte, on the machine it was made on; it has not been tried on another.

## What comes from elsewhere

- The masculine ordinal (U+00BA) is the outline of TeX Gyre Heros 2.004, regular and bold, written out in `source/polish.py`. Same license.
- Nothing is taken from the files of Helvetica Neue or Arial: no outline, no width of a letter, no kerning.
- The line metrics (ascender 975, descender -217) are the published line metrics of Helvetica Neue Medium and Bold (Capsize metrics collection 4.5.0, MIT license), so that titles sit in their lines where they sit today on a Mac and an iPhone, wherever the page sets its own line height, as the site does. Confirm them on a real Mac before the font is used on the site.
- The fallback faces in `stinkmoon-sans.css`: Arial's numbers were measured on Arimo, which has Arial's widths, and Roboto's on Roboto. Helvetica Neue's are estimates from its published average widths (same collection). They are the least sure numbers here, the Medium most of all. Measure them on a Mac before use.

## License

The terms are in `GUST-FONT-LICENSE.txt`, with the full text of the LPPL 1.3c in `LPPL-1.3c.tex`. The notices of the earlier fonts are their own files, unchanged: `AUTHORS.txt`, `CONTRIBUTORS.txt`, `README-Remus-Variable.txt`, `MANIFEST-Remus-Variable.txt`, `README-TeX-Gyre-Heros.txt`, `MANIFEST-TeX-Gyre-Heros.txt`. `MANIFEST.txt` lists the files of this font, and `CHANGES.md` the changes.
