"""Build StinkMoon Sans 0.200 from the files beside this script.

    python3 build.py --output DIR              # the nine font files and stinkmoon-sans.css
    python3 build.py --output DIR --manifest   # DIR is a whole release folder: also (re)write its MANIFEST.txt

Needs, in the same folder: edits.py (the design), polish.py (the 0.200 corrections), masters-ufo.tar.gz (the two upright
masters of Remus Variable 0.200 as UFO). Their SHA-256 are checked first. Packages: requirements.txt.
Order and options are those of the 0.100 compiler, with: polish.apply after edits.apply, the StinkMoon Sans names,
version 0.200, the new line metrics, PANOSE, and the source's own copyright notice kept whole.

"""
import argparse, copy, hashlib, io, sys, tarfile
from pathlib import Path, PurePosixPath
from tempfile import TemporaryDirectory

sys.dont_write_bytecode = True                      # leave nothing behind in the release folder
HERE = Path(__file__).resolve().parent
PINS = {'edits.py': '22c823c6cdee1ae3fdc74bf80bda32409a04d65318499228132a86db85d2c717',
        'polish.py': '74fd19ea17887d4d213ad2e97c389d75ce0aa6a95e384adce4c8f5d592fca6e2',
        'masters-ufo.tar.gz': 'b643a2f464d7e08546ccba529641d1e05ea5b3e36bbb12d89a9c15467179f717'}
for _n, _pin in PINS.items():
    if hashlib.sha256((HERE / _n).read_bytes()).hexdigest() != _pin:
        raise SystemExit(f'{_n} is not the file this release was built from (SHA-256 differs)')
sys.path.insert(0, str(HERE))
import edits, polish
from fontTools import subset
from fontTools.ttLib import TTFont
from ttfautohint import ttfautohint
from ttfautohint.options import StemWidthMode
from ufo2ft import compileTTF
from ufo2ft.filters.decomposeTransformedComponents import DecomposeTransformedComponentsFilter
from ufoLib2 import Font

FAMILY = 'StinkMoon Sans'
STEM = 'StinkMoonSans'
VERSION = '0.200'
STYLES = {400: 'Regular', 500: 'Medium', 700: 'Bold'}
ASCENT, DESCENT, LINE_GAP = 975, -217, 0            # hhea and OS/2 typo, the same in all three files
WIN_ASCENT, WIN_DESCENT = 1000, 280
PANOSE = {400: (2, 11, 5, 4, 2, 2, 2, 2, 2, 4), 500: (2, 11, 6, 4, 2, 2, 2, 2, 2, 4), 700: (2, 11, 8, 4, 2, 2, 2, 2, 2, 4)}
MODIFIED = 3881520000                               # head.modified for 0.200: a fixed date, December 31, 2026, 00:00 UTC, in seconds since 1904
UPSTREAM_NOTICE = ('Copyright 2024 The Remus Variable Project Authors (https://github.com/EPI-Type/remus). Based on TeX Gyre Heros, '
                   'Copyright 2007-2009 B. Jackowski and J.M. Nowacki (on behalf of TeX Users Groups), which is based on URW Nimbus Sans L '
                   'by URW++ Design and Development Inc.; Vietnamese characters by Han The Thanh.')   # Remus Variable 0.200's own notice, word for word
COPYRIGHT = (f'{FAMILY} {VERSION}, 2026: a changed version of Remus Variable 0.200. The notice of Remus Variable 0.200 reads: '
             f'{UPSTREAM_NOTICE} The changes are listed in CHANGES.md, distributed with this font. '
             'The authors of the earlier fonts do not support this version.')
LICENSE = ('This Font Software is released under the GUST Font License, version 1.0, an instance of the LaTeX '
           'Project Public License (version 1.3c or later). See GUST-FONT-LICENSE.txt.')
LICENSE_URL = 'https://tug.org/fonts/licenses/GUST-FONT-LICENSE.txt'


def closure(font, encoded, extra):
    keep, pending = set(), [g.name for g in font if encoded.intersection(g.unicodes)] + list(extra)
    while pending:
        name = pending.pop()
        if name in keep:
            continue
        keep.add(name)
        pending.extend(c.baseGlyph for c in font[name].components)
    return keep


def lerp(a, b, t):
    return a + (b - a) * t


def instance(regular, bold, weight):
    t = edits.POSITIONS[weight]
    encoded = set(edits.CORE) | set(edits.EXT)
    keep = closure(regular, encoded, edits.EXTRA_GLYPHS)
    assert len(keep) == 381 and closure(bold, encoded, edits.EXTRA_GLYPHS) == keep
    font = copy.deepcopy(regular)
    for name in list(font.keys()):
        if name not in keep:
            del font[name]
            continue
        glyph, left, right = font[name], regular[name], bold[name]
        assert len(left) == len(right) and all(len(a) == len(b) for a, b in zip(left, right)), name
        assert [c.baseGlyph for c in left.components] == [c.baseGlyph for c in right.components], name
        glyph.width = round(lerp(left.width, right.width, t))
        for contour, a, b in zip(glyph, left, right):
            for point, start, end in zip(contour, a, b):
                point.x = round(lerp(start.x, end.x, t)); point.y = round(lerp(start.y, end.y, t))
        for component, a, b in zip(glyph.components, left.components, right.components):
            tr = [lerp(x, y, t) for x, y in zip(a.transformation, b.transformation)]
            component.transformation = (*tr[:4], *(round(x) for x in tr[4:]))
        glyph.anchors = []
        glyph.unicodes = [cp for cp in glyph.unicodes if cp in encoded]
    font.groups.clear(); font.kerning.clear()
    for pair in sorted(regular.kerning.keys() | bold.kerning.keys()):
        if not keep.issuperset(pair):
            continue
        value = round(lerp(regular.kerning.get(pair, 0), bold.kerning.get(pair, 0), t))
        if value:
            font.kerning[pair] = value
    font.features.text = edits.FEATURES
    order = font.lib['public.glyphOrder']
    font.lib['public.glyphOrder'] = [n for n in order if n in keep] + sorted(keep - set(order))
    for key in ('public.openTypeCategories', 'public.postscriptNames',
                'com.github.googlei18n.ufo2ft.featureWriters', 'com.github.googlei18n.ufo2ft.filters'):
        font.lib.pop(key, None)
    i = font.info
    i.familyName, i.styleName = FAMILY, STYLES[weight]
    i.styleMapFamilyName = FAMILY + ' Medium' if weight == 500 else FAMILY
    i.styleMapStyleName = 'bold' if weight == 700 else 'regular'
    i.unitsPerEm = 1000
    i.ascender, i.descender, i.xHeight, i.capHeight = 729, -218, 524, 724
    i.openTypeHheaAscender, i.openTypeHheaDescender, i.openTypeHheaLineGap = ASCENT, DESCENT, LINE_GAP
    i.openTypeOS2TypoAscender, i.openTypeOS2TypoDescender, i.openTypeOS2TypoLineGap = ASCENT, DESCENT, LINE_GAP
    i.openTypeOS2WinAscent, i.openTypeOS2WinDescent = WIN_ASCENT, WIN_DESCENT
    i.openTypeOS2Selection = [7]
    i.openTypeOS2Type = []
    i.openTypeOS2WidthClass, i.openTypeOS2WeightClass = 5, weight
    i.openTypeOS2VendorID = 'NONE'
    i.openTypeOS2Panose = list(PANOSE[weight])
    i.versionMajor, i.versionMinor = 0, 200
    i.italicAngle = 0
    i.postscriptUnderlinePosition, i.postscriptUnderlineThickness = -100, 60
    i.openTypeOS2StrikeoutPosition, i.openTypeOS2StrikeoutSize = 262, 60
    return font


def set_names(font, weight):
    style = STYLES[weight]; ps = f'{STEM}-{style}'
    names = {0: COPYRIGHT, 1: FAMILY + ' Medium' if weight == 500 else FAMILY, 2: 'Bold' if weight == 700 else 'Regular',
             3: f'{VERSION};NONE;{ps}', 4: f'{FAMILY} {style}', 5: f'Version {VERSION}', 6: ps,
             13: LICENSE, 14: LICENSE_URL, 16: FAMILY, 17: style}
    font['name'].names.clear()
    for number, value in names.items():
        font['name'].setName(value, number, 3, 1, 0x409)
    font['head'].fontRevision = float(VERSION)
    font['head'].macStyle = int(weight == 700)
    font['OS/2'].fsSelection = 0xA0 if weight == 700 else 0xC0
    font['OS/2'].fsType = 0
    font['post'].italicAngle = 0
    font['post'].underlinePosition = -100


def unpack_masters(directory):
    with tarfile.open(fileobj=io.BytesIO((HERE / 'masters-ufo.tar.gz').read_bytes()), mode='r:gz') as tar:
        for member in tar:
            path = PurePosixPath(member.name)
            if path.is_absolute() or '..' in path.parts or not path.parts or path.parts[0] not in ('src-400.ufo', 'src-700.ufo'):
                raise ValueError(f'Unexpected master path {path}')
            target = directory.joinpath(*path.parts)
            if member.isdir():
                target.mkdir(parents=True, exist_ok=True)
            elif member.isfile():
                target.parent.mkdir(parents=True, exist_ok=True); target.write_bytes(tar.extractfile(member).read())
            else:
                raise ValueError(f'Unexpected archive member {path}')


RANGES = {
    'core': 'U+0020-007E, U+00A0, U+00A9, U+00B7, U+2013-2014, U+2018-2019, U+201C-201D, U+2022, U+2026',
    'ext': ('U+00A1-00A8, U+00AA-00AC, U+00AE-00B6, U+00B8-017F, U+0192, U+02C6-02C7, U+02D8-02DD, U+2010-2011, U+201A, U+201E, '
            'U+2020-2021, U+2030, U+2039-203A, U+2044, U+20AC, U+2122, U+2190-2193, U+2212'),
}
# fallback faces: local() names, then size-adjust, ascent-override, descent-override in percent, for 400, 500, 700.
# ascent-override = 97.5 / size-adjust, descent-override = 21.7 / size-adjust. Arial and Roboto: design/tools/fallback.py on
# these fonts (Arimo stands in for Arial). HN: estimates from published average widths, see SOURCE.md.
LOCALS = {
    'HN': [('"Helvetica Neue"', 98.86, 98.62, 21.95),
           ('"Helvetica Neue Medium"), local("HelveticaNeue-Medium"', 99.56, 97.93, 21.80),
           ('"Helvetica Neue Bold"), local("HelveticaNeue-Bold"', 100.24, 97.26, 21.65)],
    'Arial': [('"Arial"', 99.79, 97.70, 21.74),
              ('"Arial"', 103.07, 94.59, 21.05),
              ('"Arial Bold"), local("Arial-BoldMT"', 100.25, 97.26, 21.65)],
    'Roboto': [('"Roboto"), local("Roboto-Regular"', 100.53, 96.99, 21.59),
               ('"Roboto Medium"), local("Roboto-Medium"', 102.78, 94.87, 21.11),
               ('"Roboto Bold"), local("Roboto-Bold"', 105.26, 92.63, 20.62)],
}
NOTES = {'HN': '/* Helvetica Neue (Mac, iPhone): estimates from published average widths, not measured. Measure on a Mac before use. */',
         'Arial': "/* Arial (Windows): measured on Arimo, which has Arial's widths. Windows has no medium Arial, so 500 uses the regular. */",
         'Roboto': '/* Roboto (Android): measured on Roboto. */'}


def write_css(target):
    blocks = [f'/* {FAMILY} {VERSION}. The web files, then fallback faces that keep the lines in place while the font loads.\n'
              '   Where the numbers come from: SOURCE.md. To use:\n'
              f'   font-family: "{FAMILY}", "{FAMILY} HN", "{FAMILY} Arial", "{FAMILY} Roboto", "Helvetica Neue", Helvetica, Arial, sans-serif; */']
    for weight, style in STYLES.items():
        for part, ranges in RANGES.items():
            blocks.append(f'@font-face {{ font-family: "{FAMILY}"; font-weight: {weight}; font-style: normal; font-display: swap;\n'
                          f'  src: url({STEM}-{style}.{part}.woff2) format("woff2");\n  unicode-range: {ranges}; }}')
    for family, metrics in LOCALS.items():
        blocks.append(NOTES[family])
        for weight, (local, size, ascent, descent) in zip(STYLES, metrics):
            blocks.append(f'@font-face {{ font-family: "{FAMILY} {family}"; font-weight: {weight}; src: local({local});\n'
                          f'  size-adjust: {size:.2f}%; ascent-override: {ascent:.2f}%; descent-override: {descent:.2f}%; line-gap-override: 0%; }}')
    (target / 'stinkmoon-sans.css').write_text('\n\n'.join(blocks) + '\n', encoding='utf-8')


def write_manifest(root):
    """MANIFEST.txt for a whole release folder: every file in it with its SHA-256."""
    files = sorted(p for p in root.rglob('*') if p.is_file() and '__pycache__' not in p.parts and p.name != 'MANIFEST.txt')
    lines = [f'% MANIFEST for {FAMILY} {VERSION}',
             '% A changed version of Remus Variable 0.200, released under the GUST Font License (GUST-FONT-LICENSE.txt).',
             '% The authors of the earlier fonts do not support this version. CHANGES.md lists the changes, SOURCE.md the sources.',
             '', '% Font names of this work (new names, as clause 1 of the GUST Font License requests):',
             f'{FAMILY} Regular', f'{FAMILY} Medium', f'{FAMILY} Bold',
             '', '% Every file of this work, with its SHA-256. The fonts, the css, CHANGES.md, SOURCE.md, MANIFEST.txt and source/ are',
             "% this work's own files under new names. The others are the license and the unchanged notices of the earlier fonts."]
    lines += [f'{hashlib.sha256(p.read_bytes()).hexdigest()}  {p.relative_to(root).as_posix()}' for p in files]
    (root / 'MANIFEST.txt').write_text('\n'.join(lines) + '\n', encoding='utf-8')


def run(out):
    out = Path(out); out.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(prefix='.stinkmoon-build-') as t:
        build(Path(t), out)
    write_css(out)
    return out


def build(tmp, out):
    unpack_masters(tmp)
    M = [Font.open(tmp / f'src-{w}.ufo', lazy=False) for w in (400, 700)]
    for w, m in zip((400, 700), M):
        edits.apply(m, w); polish.apply(m, w)
    for w in STYLES:
        ufo = instance(*M, w)
        with compileTTF(ufo, removeOverlaps=True, overlapsBackend='booleanOperations', flattenComponents=True,
                        filters=[DecomposeTransformedComponentsFilter(pre=True)]) as font:
            set_names(font, w); font.recalcTimestamp = False
            font.save(tmp / f'{w}.ttf')
    nat = StemWidthMode.NATURAL
    for w, style in STYLES.items():
        hinted = tmp / f'{style}-hinted.ttf'
        ttfautohint(in_file=str(tmp / f'{w}.ttf'), out_file=str(hinted), gray_stem_width_mode=nat, gdi_cleartype_stem_width_mode=nat,
                    dw_cleartype_stem_width_mode=nat, increase_x_height=0, hinting_range_min=8, hinting_range_max=50,
                    reference_file=str(tmp / '400.ttf'), no_info=True, windows_compatibility=False)
        ttf = out / f'{STEM}-{style}.ttf'
        with TTFont(hinted, recalcTimestamp=False) as font:
            font['head'].flags |= 8; font['head'].modified = MODIFIED
            font.save(ttf)
        for part, points in (('core', edits.CORE), ('ext', edits.EXT)):
            options = subset.Options(flavor='woff2', layout_features=['kern', 'pnum', 'tnum'], hinting=True, notdef_outline=True,
                                     name_IDs=['*'], glyph_names=False)
            with TTFont(ttf, recalcTimestamp=False) as original:
                s = subset.Subsetter(options=options); s.populate(unicodes=points); s.subset(original)
                original.flavor = 'woff2'; original.save(out / f'{STEM}-{style}.{part}.woff2')
    return out


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--output', required=True); ap.add_argument('--manifest', action='store_true')
    a = ap.parse_args()
    o = run(a.output)
    if a.manifest:
        write_manifest(o)
    for p in sorted(o.glob(STEM + '-*')):
        print(f'{p.stat().st_size:6d}  {p.name}')
    print(f'{FAMILY} {VERSION} in {o}')
