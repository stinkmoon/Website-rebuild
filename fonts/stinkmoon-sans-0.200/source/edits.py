"""The changes that make the font Greg's, applied to both masters.

    import ufoLib2, edits
    for w in (400, 700):
        f = ufoLib2.Font.open(f'src-{w}.ufo'); edits.apply(f, w); f.save(f'own-{w}.ufo', overwrite=True)

apply(font, weight) changes the font in place. weight is 400 or 700 (the two masters).
Everything is done the same way on both masters, so the outlines stay compatible: same contours, same number
of points, same order. No step leaves overlapping contours inside a changed glyph.

One idea: the same every time.
  1. One set of heights in every weight  (heights)
  2. Every digit in the same box, in every weight  (digits)
  3. Every dot the same round dot  (dots, comma and quotes)
  4. Letters stay whole: nothing touches at the site's title tracking  (dashes, kerning)
"""
import math
import unicodedata
from ufoLib2.objects import Contour, Point, Component

# ---------------------------------------------------------------- numbers

POSITIONS = {400: 0.0, 500: 0.5, 700: 1.0}   # where each weight lies between the two masters

XH, CAP, ASC, DESC = 524, 724, 729, -218     # x-height, cap height, ascender, descender: the same in every weight
OV_LOW, OV_CAP = 15, 18                      # overshoot of round lowercase letters, of round capitals
FIG, OV_FIG = 709, 15                        # height of flat-topped digits; round digits reach 724 and -15
FIG_W = 556                                  # every digit's box
ONE_PNUM_W = {400: 404, 700: 452}            # the narrow 1 behind the pnum feature

DOT = {400: 120, 700: 166}                   # the one dot (diameter)
DOT_2 = {400: 100, 700: 138}                 # the two dots of the dieresis
DOT_OV = {400: 8, 700: 10}                   # how far a dot on the baseline hangs below it, and rises above the x-height
I_GAP = {400: 70, 700: 60}                   # from the x-height to the underside of the dot on i and j
CASE_DOT_Y = {400: 850, 700: 856}            # centre of a dot over a capital
QUOTE_TOP = {400: 733, 700: 735}             # top of the curly quotes
QUOTE_GAP = {400: 44, 700: 52}               # between the two marks of a double quote
TAIL = {                                     # the comma's tail, measured from the centre of its dot
    400: dict(tx=-34, ty=-150, tw=38, phi=-118, k1=92, k2=44, k3=34, k4=30, ang=232),
    700: dict(tx=-52, ty=-190, tw=54, phi=-118, k1=118, k2=56, k3=42, k4=38, ang=232),
}
DASH_SIDE = {400: 46, 700: 40}               # white at each end of the em dash and en dash

KAPPA = 0.5522847498
DIGITS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']

# What the font ships. CORE is everything the site uses; EXT is the rest (Latin-1, Latin Extended-A, Windows-1252's
# extras, euro, minus, trade mark, arrows, fraction slash). Two web files per weight, split by unicode-range.
CORE = list(range(0x20, 0x7F)) + [0xA0, 0xA9, 0xB7, 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026]
EXT = [u for u in range(0xA1, 0x180) if u not in (0xA9, 0xAD, 0xB7)] + [      # no soft hyphen: fonts should not carry one
    0x0192, 0x02C6, 0x02C7, 0x02D8, 0x02D9, 0x02DA, 0x02DB, 0x02DC, 0x02DD, 0x2010, 0x2011, 0x201A, 0x201E, 0x2020, 0x2021,
    0x2030, 0x2039, 0x203A, 0x2044, 0x20AC, 0x2122, 0x2190, 0x2191, 0x2192, 0x2193, 0x2212]
EXTRA_GLYPHS = ['.notdef', 'one.pnum']       # shipped without a code point of their own
FEATURES = """languagesystem DFLT dflt;
languagesystem latn dflt;
feature pnum { sub one by one.pnum; } pnum;
feature tnum { sub one.pnum by one; } tnum;
"""                                          # kern is written from the kerning by the build; nothing else

# ---------------------------------------------------------------- helpers


def P(x, y, t=None, smooth=False):
    return Point(round(x), round(y), t, smooth)


def new_contour(points):
    c = Contour(); c.points = [P(*p) for p in points]
    return c


def circle(cx, cy, d):
    """A round dot: one contour, 12 points, counter-clockwise like the source's outer contours, starting at the bottom."""
    r = d / 2.0; k = r * KAPPA
    return new_contour([
        (cx, cy - r, 'curve', True), (cx + k, cy - r), (cx + r, cy - k),
        (cx + r, cy, 'curve', True), (cx + r, cy + k), (cx + k, cy + r),
        (cx, cy + r, 'curve', True), (cx - k, cy + r), (cx - r, cy + k),
        (cx - r, cy, 'curve', True), (cx - r, cy - k), (cx - k, cy - r),
    ])


def bounds(c):
    xs = [p.x for p in c]; ys = [p.y for p in c]
    return min(xs), min(ys), max(xs), max(ys)


def glyph_bounds(g):
    bs = [bounds(c) for c in g]
    return min(b[0] for b in bs), min(b[1] for b in bs), max(b[2] for b in bs), max(b[3] for b in bs)


def moved(c, dx, dy):
    out = Contour(); out.points = [P(p.x + dx, p.y + dy, p.type, p.smooth) for p in c]
    return out


def turned(c, ox, oy):
    """Half a turn about (ox, oy). The direction of the contour stays the same."""
    out = Contour(); out.points = [P(2 * ox - p.x, 2 * oy - p.y, p.type, p.smooth) for p in c]
    return out


def set_contours(g, contours):
    g.clearContours(); g.clearComponents()
    for c in contours:
        g.appendContour(c)


def is_box(c, lo=60, hi=200):
    """A dot drawn as four corners."""
    if len(c) != 4 or any(p.type != 'line' for p in c):
        return False
    if len({p.x for p in c}) != 2 or len({p.y for p in c}) != 2:
        return False
    x0, y0, x1, y1 = bounds(c)
    return lo <= x1 - x0 <= hi and lo <= y1 - y0 <= hi


def ymap(y, knots):
    """Piecewise linear through (from, to) knots; beyond the last knot at either end it keeps that knot's shift."""
    if y <= knots[0][0]:
        return y + knots[0][1] - knots[0][0]
    if y >= knots[-1][0]:
        return y + knots[-1][1] - knots[-1][0]
    for (a, A), (b, B) in zip(knots, knots[1:]):
        if a <= y <= b:
            return A + (y - a) * (B - A) / float(b - a)
    return y


def map_y(g, knots):
    for c in g:
        for p in c:
            p.y = round(ymap(p.y, knots))
    for a in g.anchors:
        a.y = round(ymap(a.y, knots))


def category(g):
    for u in g.unicodes:
        return unicodedata.category(chr(u))
    return ''


def skip(name):
    """Glyphs the font does not ship (small capitals, old-style digits): left alone."""
    return any(s in name for s in ('.sc', '.osf', '.tosf'))

# ---------------------------------------------------------------- 0. masters that fit each other


def compat(F, w):
    """Three glyphs the character set needs did not match between the source masters."""
    if w == 700:
        for n in ('onequarter', 'threequarters'):      # same contours, two of them in the other order
            g = F[n]; cs = list(g.contours)
            g.clearContours()
            for c in (cs[0], cs[1], cs[3], cs[2]):
                g.appendContour(c)
    else:
        c = F['eng'][0]                                # the 700 master has a curve where this one has a straight line
        i = [k for k, p in enumerate(c) if (p.x, p.y, p.type) == (316, -144, 'line')]
        assert len(i) == 1
        pts = list(c.points)
        pts[i[0]:i[0] + 1] = [P(329, -145), P(323, -144), P(316, -144, 'curve', False)]
        c.points = pts

# ---------------------------------------------------------------- 0. the middle weight


# Two smooth points whose sides had different proportions in the two masters, which made a kink at 500.
# Each is moved along its own straight side in the 700 master, so its shape there does not change. (source position -> new)
MID_FIX_700 = {'y': ((210, -26), (210, -63)), 'oe': ((920, 250), (920, 303))}


def mid_fixes(F, w):
    if w != 700:
        return
    for n, (old, new) in MID_FIX_700.items():
        hit = [p for c in F[n] for p in c if (p.x, p.y) == old and p.type is not None]
        assert len(hit) == 1, (n, old)
        hit[0].x, hit[0].y = new

# ---------------------------------------------------------------- 1. heights


ASCENDER_LETTERS = set('b d f h k l t germandbls thorn eth lslash dcroat hbar longs florin fi fl f_f f_f_i f_f_l f_k ldot'.split())
MARK_NAMES = set('grave acute circumflex caron breve ring tilde macron hungarumlaut dieresis dotaccent hookabove dblgrave breveinverted'.split())
# The 700 master: x-height 540 -> 524, round letters 549 -> 539 and -9 -> -15, capitals 736 -> 742 and -12 -> -18.
LOW_700 = [(DESC, DESC), (-9, -OV_LOW), (0, 0), (540, XH), (549, XH + OV_LOW), (580, 564)]          # then 16 lower all the way up (accents)
LOW_ASC_700 = [(DESC, DESC), (-9, -OV_LOW), (0, 0), (540, XH), (549, XH + OV_LOW), (ASC, ASC)]       # ascenders stay at 729
CAP_700 = [(-250, -250), (-12, -OV_CAP), (0, 0), (CAP, CAP), (736, CAP + OV_CAP), (760, 760)]            # accents over capitals stay
FIG_700 = [(-9, -OV_FIG), (0, 0)]
FIG_400_SCALE = (FIG + OV_FIG + OV_FIG) / 724.0   # 0 2 3 5 6 7 8 9 grow from 694/709 to 709/724, about y = -15


def is_low_mark(name):
    """An accent drawn for lowercase letters: gravecomb, grave, macron.alt ... but not the .case ones for capitals."""
    parts = name.split('.')
    base = parts[0][:-4] if parts[0].endswith('comb') else parts[0]
    return base in MARK_NAMES and 'case' not in parts


STRAIGHT_QUOTES_UP_400 = 20      # ' and " stood 20 lower in the 400 master than in the 700 master


def heights(F, w):
    if w == 400:
        for n in ('quotesingle', 'quotedbl'):
            for c in F[n]:
                for p in c:
                    p.y += STRAIGHT_QUOTES_UP_400
        for d in DIGITS:
            if d in ('one', 'four'):          # already 709 high
                continue
            for suf in ('.tf', '.lf'):
                for c in F[d + suf]:
                    for p in c:
                        p.y = round(-OV_FIG + (p.y + OV_FIG) * FIG_400_SCALE)
        return
    for g in F:
        n = g.name
        if skip(n):
            continue
        base = n.split('.')[0]
        if not len(g):                         # composites follow their parts; only their anchors move
            if category(g) == 'Ll':
                for a in g.anchors:
                    a.y = round(ymap(a.y, LOW_700))
            continue
        if base in DIGITS and n.endswith(('.tf', '.lf')):
            map_y(g, FIG_700)
        elif n in ASCENDER_LETTERS:
            map_y(g, LOW_ASC_700)
        elif category(g) == 'Ll' or n in ('idotless', 'jdotless'):
            map_y(g, LOW_700)
        elif category(g) == 'Lu':
            map_y(g, CAP_700)
        elif is_low_mark(n):                   # accents over lowercase letters come down with the x-height
            for c in g:
                for p in c:
                    p.y -= 540 - XH
            for a in g.anchors:
                a.y -= 540 - XH
    F.info.xHeight = XH

# ---------------------------------------------------------------- 2. digits


def digits(F, w):
    """The plain digits are the tabular ones, 556 wide in every weight, and are never kerned."""
    for d in DIGITS:
        g = F[d]; s = F[d + '.tf']
        set_contours(g, [moved(c, 0, 0) for c in s])
        g.width = FIG_W
    # pnum: only the 1 changes, it loses the white beside it
    one = F['one']; x0, _, x1, _ = glyph_bounds(one)
    if 'one.pnum' not in F:
        F.newGlyph('one.pnum')
    g = F['one.pnum']; side = (ONE_PNUM_W[w] - (x1 - x0)) / 2.0
    set_contours(g, [moved(c, round(side - x0) - 8, 0) for c in one])
    g.width = ONE_PNUM_W[w]
    for pair in list(F.kerning):
        if pair[0] in DIGITS or pair[1] in DIGITS:
            del F.kerning[pair]

# ---------------------------------------------------------------- 3. dots


def comma_contour(cx, cy, w):
    """A dot with a tail: 16 points. The tail leaves the right side of the dot and ends in a short straight cut."""
    r = DOT[w] / 2.0; k = r * KAPPA; t = TAIL[w]
    a = math.radians(t['ang']); ux, uy = math.cos(a), math.sin(a)        # the way the tail points at its tip
    Ta = (cx + t['tx'], cy + t['ty'])                                    # outer corner of the tip
    Tb = (Ta[0] + uy * t['tw'], Ta[1] - ux * t['tw'])                    # inner corner
    ph = math.radians(t['phi']); J = (cx + r * math.cos(ph), cy + r * math.sin(ph))   # where the tail's inner edge meets the dot
    span = ph + 2 * math.pi - math.pi                                    # the arc from the left of the dot (180 degrees) to J
    kk = 4.0 / 3.0 * math.tan(span / 4.0) * r
    return new_contour([
        (cx, cy + r, 'curve', True), (cx - k, cy + r), (cx - r, cy + k),
        (cx - r, cy, 'curve', True), (cx - r, cy - kk), (J[0] + kk * math.sin(ph), J[1] - kk * math.cos(ph)),
        (J[0], J[1], 'curve', False),
        (J[0] + 6, J[1] - t['k4']), (Tb[0] - ux * t['k3'], Tb[1] - uy * t['k3']),
        (Tb[0], Tb[1], 'curve', False),
        (Ta[0], Ta[1], 'line', False),
        (Ta[0] - ux * t['k2'], Ta[1] - uy * t['k2']), (cx + r, cy - t['k1']),
        (cx + r, cy, 'curve', True), (cx + r, cy + k), (cx + k, cy + r),
    ])


NOT_DOTS = ('macron.alt', 'macron.case.alt', 'baht')     # four-cornered parts that are not dots (none of them is shipped)


def dots(F, w):
    """Every dot drawn as four corners becomes the one round dot; then the comma and the curly quotes are rebuilt from it."""
    D, d2, ov = DOT[w], DOT_2[w], DOT_OV[w]
    on_base = D / 2.0 - ov                     # centre of a dot standing on the baseline
    at_xh = XH + ov - D / 2.0                  # centre of the upper dot of the colon
    over_i = XH + I_GAP[w] + D / 2.0           # centre of the dot of i and j, and of dots over lowercase letters
    for g in F:
        n = g.name
        if skip(n):
            continue
        if n in NOT_DOTS:
            continue
        for i, c in enumerate(list(g)):
            if not is_box(c):
                continue
            x0, y0, x1, y1 = bounds(c); cx = (x0 + x1) / 2.0; cy = (y0 + y1) / 2.0
            d = d2 if 'dieresis' in n else D
            if y0 == 0:                        # period, colon, ellipsis, exclam, question
                ny = on_base
            elif n in ('colon', 'semicolon', 'exclamdown'):
                ny = at_xh
            elif cy > 760:                     # over a capital
                ny = CASE_DOT_Y[w]
            elif cy > 560:                     # over a lowercase letter
                ny = over_i
            else:                              # the middle dot of Ldot and ldot, the dot below
                ny = cy
            g.contours[i] = circle(cx, ny, d)
    # colon and semicolon: the same dot twice, or the dot over the comma, centred like the period and as wide as the
    # period in every weight (the 700 master had them 333 wide), so a time such as 3:07 keeps its length like a date
    pw = F['period'].width; pc = pw / 2.0
    set_contours(F['colon'], [circle(pc, at_xh, D), circle(pc, on_base, D)]); F['colon'].width = pw
    g = F['semicolon']; set_contours(g, [circle(pc, at_xh, D)]); g.components.append(Component('comma')); g.width = pw
    # the middle dot was round already; it takes the size of the one dot
    g = F['periodcentered']; x0, y0, x1, y1 = glyph_bounds(g)
    set_contours(g, [circle((x0 + x1) / 2.0, (y0 + y1) / 2.0, D)])
    # comma, and everything made from it
    set_contours(F['comma'], [comma_contour(F['comma'].width / 2.0, on_base, w)])
    cm = F['comma'][0]; x0, y0, x1, y1 = bounds(cm)
    up = moved(cm, 0, QUOTE_TOP[w] - y1)                                   # the comma hung from the ascender line
    b = bounds(up); down = turned(up, (b[0] + b[2]) / 2.0, (b[1] + b[3]) / 2.0)   # the opening quote: the same, turned
    singles = {'quoteright': up, 'quoteleft': down, 'quotesinglbase': cm}
    for n, s in singles.items():
        g = F[n]; bx0, _, bx1, _ = bounds(s)
        set_contours(g, [moved(s, round((g.width - (bx1 - bx0)) / 2.0 - bx0), 0)])
    for n, one in (('quotedblright', 'quoteright'), ('quotedblleft', 'quoteleft'), ('quotedblbase', 'quotesinglbase')):
        g = F[n]; s = F[one][0]; bx0, _, bx1, _ = bounds(s); ww = bx1 - bx0
        lsb = round(F[one].width / 2.0 - ww / 2.0)
        g.width = round(2 * ww + QUOTE_GAP[w] + 2 * lsb)
        set_contours(g, [moved(s, lsb - bx0, 0), moved(s, lsb - bx0 + ww + QUOTE_GAP[w], 0)])

# ---------------------------------------------------------------- 4. whole letters


def dashes(F, w):
    """The em dash and the en dash touched the letters beside them. They keep their widths and lose a little at each end."""
    s = DASH_SIDE[w]
    for n in ('emdash', 'endash'):
        g = F[n]; x0, _, x1, _ = glyph_bounds(g)
        for c in g:
            for p in c:
                if p.x == x0: p.x = s
                elif p.x == x1: p.x = g.width - s


# ---------------------------------------------------------------- 5. the rest of Latin Extended-A

BAR = {400: dict(T=(141, 474, 322, 394), t=(30, 232, 236, 296)),      # x0, x1, y0, y1 of the stroke through T and t
       700: dict(T=(105, 515, 300, 410), t=(14, 301, 216, 300))}
EXTRA = {  # new glyph: (unicode, base letter) for the letters with a comma below
    'Gcommaaccent': (0x0122, 'G'), 'Kcommaaccent': (0x0136, 'K'), 'kcommaaccent': (0x0137, 'k'),
    'Lcommaaccent': (0x013B, 'L'), 'lcommaaccent': (0x013C, 'l'), 'Ncommaaccent': (0x0145, 'N'),
    'ncommaaccent': (0x0146, 'n'), 'Rcommaaccent': (0x0156, 'R'), 'rcommaaccent': (0x0157, 'r'),
}


def _new(F, name, uni):
    if name in F:
        del F[name]
    g = F.newGlyph(name); g.unicodes = [uni]
    return g


def extra_glyphs(F, w):
    """Fourteen letters the source lacks. Call after heights() and dots()."""
    D = DOT[w]
    # the comma below: the comma at four fifths, hanging 60 below the baseline, centred on x = 0 + its old middle
    cm = F['comma'][0]; x0, y0, x1, y1 = bounds(cm); k = 0.8
    g = F['commaaccentcomb']; mid = [a for a in g.anchors if a.name == '_bottom'][0].x
    small = Contour(); small.points = [P(mid + (p.x - 139) * k, -60 + (p.y - y1) * k, p.type, p.smooth) for p in cm]
    set_contours(g, [small])
    for a in g.anchors:
        if a.name == 'bottom': a.y = round(-60 - (y1 - y0) * k)
    def anchor(name, a):
        return [x for x in F[name].anchors if x.name == a][0]
    for name, (uni, base) in EXTRA.items():
        g = _new(F, name, uni); g.width = F[base].width
        g.components.append(Component(base))
        g.components.append(Component('commaaccentcomb', (1, 0, 0, 1, anchor(base, 'bottom').x - mid, 0)))
    # g with the comma turned and set above it
    g = _new(F, 'gcommaaccent', 0x0123); g.width = F['g'].width
    sx0, sy0, sx1, sy1 = bounds(small)
    g.components.append(Component('g'))
    g.components.append(Component('commaaccentcomb', (-1, 0, 0, -1, anchor('g', 'top').x + mid, XH + I_GAP[w] + sy1)))
    # kra: the small capital k at x-height
    g = _new(F, 'kgreenlandic', 0x0138); src = F['k.sc']; g.width = src.width
    for c in src:
        n = moved(c, 0, 0)
        if w == 700:
            for p in n: p.y = round(ymap(p.y, LOW_700))
        g.appendContour(n)
    # n with an apostrophe before it
    g = _new(F, 'napostrophe', 0x0149); q = F['quoteright']; qx1 = glyph_bounds(q)[2]
    dx = round(qx1 + 24 - glyph_bounds(F['n'])[0])
    g.components.append(Component('quoteright')); g.components.append(Component('n', (1, 0, 0, 1, dx, 0)))
    g.width = dx + F['n'].width
    # T and t with a stroke: the letter and one bar, which the build joins when it removes overlaps
    for name, uni, base in (('Tbar', 0x0166, 'T'), ('tbar', 0x0167, 't')):
        g = _new(F, name, uni); g.width = F[base].width
        for c in F[base]:
            g.appendContour(moved(c, 0, 0))
        bx0, bx1, by0, by1 = BAR[w][base]
        g.appendContour(new_contour([(bx0, by0, 'line'), (bx1, by0, 'line'), (bx1, by1, 'line'), (bx0, by1, 'line')]))


# Pairs that touched or came closer than 12 units at the title tracking (-0.044em = -44 units), measured on these
# masters with tools/kernlab.py (the measure is the Gap class in check.py). 'ab': [add at 400, add at 700], added to the
# source's kerning. Accented letters take
# the value of their base letter. KERN_DIGITS: one value for all ten digits against a mark ('D' stands for the digit),
# the same in both masters (what the 500 weight needs), so that a number keeps its length whatever its digits and weight.
KERN_ADD = {
    'ax': [0, 8], 'az': [0, 3], 'bJ': [4, 0], 'cd': [5, 0], 'cq': [6, 0], 'cJ': [14, 0], 'fv': [26, 22],
    'fw': [30, 31], 'fx': [9, 16], 'fy': [16, 27], 'fT': [15, 17], 'fV': [6, 7], 'fW': [14, 18], 'fY': [23, 4],
    'jj': [5, 0], 'kb': [4, 0], 'kf': [8, 21], 'kp': [3, 0], 'kt': [12, 21], 'kv': [16, 21], 'kw': [20, 30],
    'kx': [41, 32], 'ky': [6, 26], 'kz': [27, 27], 'kA': [43, 22], 'kX': [36, 26], 'kZ': [30, 18], 'pJ': [4, 0],
    'qj': [13, 0], 'rf': [1, 3], 'rt': [0, 3], 'rv': [4, 3], 'rw': [8, 7], 'ry': [0, 3], 'rG': [4, 0], 'rO': [4, 0],
    'rQ': [4, 0], 'tf': [14, 10], 'tt': [18, 10], 'tv': [22, 10], 'tw': [26, 19], 'tx': [15, 8], 'ty': [12, 15],
    'tz': [1, 3], 'tA': [17, 0], 'tX': [10, 2], 'tZ': [4, 0], 'vf': [24, 22], 'vt': [28, 22], 'vv': [32, 22],
    'vw': [36, 31], 'vx': [15, 16], 'vy': [22, 27], 'wf': [24, 30], 'wt': [28, 30], 'wv': [32, 30], 'ww': [36, 39],
    'wx': [15, 24], 'wy': [22, 35], 'wz': [0, 5], 'xf': [6, 17], 'xt': [10, 17], 'xv': [14, 17], 'xw': [18, 26],
    'xx': [12, 19], 'xy': [4, 22], 'xz': [0, 14], 'xA': [14, 9], 'xX': [7, 13], 'xZ': [1, 5], 'yf': [16, 24],
    'yt': [20, 24], 'yv': [24, 24], 'yw': [28, 33], 'yx': [7, 18], 'yy': [14, 29], 'zw': [0, 10], 'zx': [0, 8],
    'zy': [0, 6], 'zz': [0, 3], 'Ax': [24, 21], 'Az': [10, 16], 'AA': [26, 11], 'AX': [19, 15], 'AZ': [13, 7],
    'Cw': [0, 10], 'Cy': [0, 6], 'FT': [3, 17], 'FV': [0, 7], 'FW': [2, 18], 'FY': [11, 4], 'Kx': [30, 35],
    'Kz': [16, 30], 'KA': [32, 25], 'KT': [3, 0], 'KV': [14, 0], 'KW': [22, 7], 'KX': [25, 29], 'KY': [31, 0],
    'KZ': [19, 21], 'Lx': [16, 8], 'Lz': [2, 3], 'LA': [3, 0], 'LJ': [6, 0], 'LX': [11, 2], 'LZ': [5, 0],
    'Of': [0, 4], 'Ot': [1, 4], 'Pf': [0, 8], 'Pt': [0, 8], 'Pv': [0, 8], 'Pw': [0, 17], 'Py': [0, 13], 'Qf': [0, 4],
    'Qt': [1, 4], 'Qx': [0, 3], 'TT': [17, 29], 'TW': [1, 5], 'TX': [0, 13], 'TY': [5, 1], 'TZ': [0, 13],
    'VV': [4, 12], 'VW': [12, 23], 'VX': [0, 6], 'VY': [21, 9], 'VZ': [0, 6], 'WT': [0, 5], 'WV': [11, 20],
    'WW': [19, 31], 'WX': [3, 14], 'WY': [28, 17], 'WZ': [0, 14], 'Xx': [21, 26], 'Xz': [7, 21], 'XA': [23, 16],
    'XT': [5, 19], 'XV': [0, 9], 'XW': [4, 20], 'XX': [16, 20], 'XY': [13, 6], 'XZ': [10, 12], 'YT': [4, 5],
    'YV': [20, 15], 'YW': [28, 26], 'YX': [12, 9], 'YY': [37, 12], 'YZ': [0, 9], 'Zx': [11, 7], 'ZA': [13, 0],
    'ZT': [5, 9], 'ZW': [4, 10], 'ZX': [6, 1], 'ZY': [13, 0], 'a/': [12, 36], 'd/': [3, 2], 'f)': [0, 9],
    'f]': [13, 13], 'f*': [0, 6], 'k/': [66, 60], 'm/': [0, 3], 'n/': [0, 3], 'q/': [3, 1], 'r:': [0, 6],
    'r;': [0, 6], 't/': [40, 36], 'v;': [0, 6], 'w:': [0, 5], 'w;': [0, 10], 'x/': [37, 47], 'y:': [0, 3],
    'y;': [0, 8], 'z/': [21, 36], 'A/': [49, 49], 'E/': [10, 25], 'F)': [0, 9], 'F]': [1, 13], 'F*': [0, 8],
    'I/': [0, 5], 'K)': [6, 0], 'K]': [21, 2], 'K/': [55, 63], 'L/': [41, 36], 'M/': [0, 11], 'N/': [0, 7],
    'Q/': [19, 29], 'R/': [21, 23], 'T)': [0, 21], 'T]': [15, 25], 'T*': [0, 20], 'V)': [0, 14], 'V]': [11, 18],
    'W)': [3, 22], 'W]': [18, 26], 'X)': [0, 11], 'X]': [3, 15], 'X/': [46, 54], 'Y)': [12, 17], 'Y]': [27, 21],
    'Z]': [3, 5], 'Z/': [36, 35], '‘Y': [3, 0], '(j': [32, 22], '(T': [0, 12], '(W': [0, 13], '[j': [46, 27],
    '[T': [7, 17], '[V': [0, 7], '[W': [6, 18], '[Y': [15, 4], '-J': [0, 6], '/b': [8, 10], '/f': [0, 6],
    '/i': [0, 13], '/j': [1, 13], '/k': [4, 10], '/t': [0, 6], '/v': [0, 11], '/w': [2, 20], '/x': [0, 5],
    '/y': [0, 16], '/I': [0, 6], '/M': [0, 3], '/T': [41, 55], '/V': [32, 45], '/W': [40, 56], '/X': [24, 39],
    '/Y': [49, 42], '/Z': [6, 39],
}
KERN_DIGITS = {
    'D]': 5, '-D': 4, 'D/': 19, '/D': 28, 'D#': 14, '#D': 15, '%D': 4, 'D€': 19, '€D': 8,
}


def _name_of(F):
    m = {}
    for g in F:
        if skip(g.name) or '.' in g.name:
            continue
        for u in g.unicodes:
            m.setdefault(chr(u), g.name)
    return m


def _family(F):
    """base letter -> every glyph that is that letter with accents (itself included)."""
    fam = {}
    for g in F:
        if skip(g.name) or '.' in g.name or not g.unicodes:
            continue
        ch = chr(g.unicodes[0]); d = unicodedata.normalize('NFD', ch)
        if d[0].isalpha() and d[0].isascii():
            fam.setdefault(d[0], []).append(g.name)
    return fam


def kerning(F, w):
    i = 0 if w == 400 else 1
    name = _name_of(F); fam = _family(F)
    def add(l, r, v):
        if not v or l not in F or r not in F:
            return
        nv = F.kerning.get((l, r), 0) + v
        if nv: F.kerning[(l, r)] = nv
        elif (l, r) in F.kerning: del F.kerning[(l, r)]
    for pair, vals in KERN_ADD.items():
        a, b = pair[0], pair[1]
        if a not in name or b not in name:
            continue
        for l in fam.get(a, [name[a]]):
            for r in fam.get(b, [name[b]]):
                add(l, r, vals[i])
    for pair, v in KERN_DIGITS.items():          # the same in both masters
        for d in DIGITS:
            if pair[0] == 'D' and pair[1] in name: add(d, name[pair[1]], v)
            elif pair[1] == 'D' and pair[0] in name: add(name[pair[0]], d, v)


def apply(F, w, kern=True):
    assert w in (400, 700)
    compat(F, w)
    mid_fixes(F, w)
    heights(F, w)
    digits(F, w)
    dots(F, w)
    dashes(F, w)
    extra_glyphs(F, w)
    if kern:
        kerning(F, w)
    return F
