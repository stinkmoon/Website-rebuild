"""StinkMoon Sans 0.200: the polish, applied to both masters after the design's own edits.

    import ufoLib2, edits, polish
    for w in (400, 700):
        f = ufoLib2.Font.open(f'src-{w}.ufo', lazy=False)
        edits.apply(f, w); polish.apply(f, w)

apply(font, weight) changes the font in place; weight is 400 or 700 (the two masters). It needs edits.py beside it
(the design, unchanged) and must run after edits.apply. Everything is done on both masters, so the outlines stay
compatible. Coordinates are whole units. No letter changes character: see AUDIT.md for what each step repairs.
"""
from ufoLib2.objects import Contour, Point

import edits

VERSION = '0.200'

# ---------------------------------------------------------------- helpers


def P(x, y, t=None, smooth=False):
    return Point(round(x), round(y), t, smooth)


def lerp(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


def split_cubic(p0, p1, p2, p3, t):
    """De Casteljau: the two halves of a cubic cut at t. Returns (p0, a, b, s), (s, c, d, p3).
    Not called by apply(); it is here so that Y_TAIL[700] can be derived again (see below)."""
    q0, q1, q2 = lerp(p0, p1, t), lerp(p1, p2, t), lerp(p2, p3, t)
    r0, r1 = lerp(q0, q1, t), lerp(q1, q2, t)
    s = lerp(r0, r1, t)
    return (p0, q0, r0, s), (s, r1, q2, p3)


# ---------------------------------------------------------------- 1. the tail of y

# 0.100 stretched a 3-unit upright piece of the 700 master's y to 38 units so that the 500 weight would not kink.
# That left a flat heel in the bold y (8 units off the source's curve) and a facet in the medium.
# Here the inner edge of the tail is one curve in both masters, from the corner where the left arm ends:
#   400: the old straight line (197, -2) to (165, -85), now written as a curve with its two handles on that line.
#        The shape does not change (the handles are within 0.2 units of the line).
#   700: the source's own curve (210, -29) (210, -97) (152, -133) (86, -113), cut in two at t = 0.3055 with
#        split_cubic and set on whole units so that the handles at the new point stay in line.
# The cut is placed so that the handles on the two sides of the new point have the same proportion in both masters
# (about 0.44 to 1), which keeps the point smooth in every weight between them.
# In each master: the on-curve point that 0.100 had there, and the three points that replace it. y has 19 points now (17).
Y_TAIL = {400: ((165, -85), [(186, -30), (176, -57), (165, -85, 'curve', True)]),
          700: ((210, -67), [(210, -50), (205, -67), (195, -82, 'curve', True)])}
Y_AFTER_700 = [(174, -114), (132, -127)]      # the two handles after the new point, in place of (210, -97), (152, -133)
Y_CORNER = {400: (197, -2), 700: (210, -29)}


def y_tail(F, w):
    c = F['y'][0]; pts = list(c.points)
    old, new = Y_TAIL[w]
    i = [k for k, p in enumerate(pts) if (p.x, p.y, p.type) == (old[0], old[1], 'line')]
    assert len(F['y']) == 1 and len(pts) == 17 and len(i) == 1 and (pts[i[0] - 1].x, pts[i[0] - 1].y) == Y_CORNER[w], 'y is not the outline this was drawn for'
    k = i[0]
    if w == 700:
        assert [(p.x, p.y) for p in pts[k + 1:k + 4]] == [(210, -97), (152, -133), (86, -113)]
        pts[k:k + 3] = [P(*q) for q in new] + [P(*q) for q in Y_AFTER_700]
    else:
        assert [(p.x, p.y) for p in pts[k + 1:k + 4]] == [(141, -148), (97, -140), (54, -130)]
        pts[k:k + 1] = [P(*q) for q in new]
    c.points = pts

# ---------------------------------------------------------------- 2. the hyphen

# In the 400 master the hyphen already is the dashes' stroke (72 thick, 240 to 312) with the dashes' white beside it (46).
# In the 700 master it was 135 thick against the dashes' 104, sat higher, and had 26 of white against their 40.
# It takes the dashes' height and white there too; its advance width does not change.
HYPHEN_700 = {'hyphen': (40, 284), 'hyphentwo': (45, 289), 'nonbreakinghyphen': (45, 289)}     # ink from, to


def hyphen(F, w):
    y0, y1 = edits.glyph_bounds(F['endash'])[1], edits.glyph_bounds(F['endash'])[3]
    if w == 400:
        for n in HYPHEN_700:
            b = edits.glyph_bounds(F[n])
            assert (b[1], b[3]) == (y0, y1) == (240, 312), n
        assert edits.glyph_bounds(F['hyphen'])[0] == edits.DASH_SIDE[400]
        return
    assert (y0, y1) == (207, 311)
    for n, (x0, x1) in HYPHEN_700.items():
        g = F[n]
        assert len(g) == 1 and len(g[0]) == 4 and edits.glyph_bounds(g)[1::2] == (207, 342), n
        edits.set_contours(g, [edits.new_contour([(x0, y0, 'line'), (x1, y0, 'line'), (x1, y1, 'line'), (x0, y1, 'line')])])
    assert F['hyphen'].width - HYPHEN_700['hyphen'][1] == HYPHEN_700['hyphen'][0] == edits.DASH_SIDE[700]

# ---------------------------------------------------------------- 3. the slash

# The slash was a hairline next to the digits of a date: 52 units across its stroke in the 400 master, where the upright
# bar, plus and equals are 68; 93 against 100 in the 700 master. It takes the bar's stroke (68 and 100, measured across).
# Its four outer corners stay where they were, so it stands a little steeper, keeps its advance width (278) and comes
# no closer to its neighbours at the corners the kerning was set by.
SLASH = {400: [(-8, -20), (63, -20), (284, 729), (213, 729)],            # bottom left, bottom right, top right, top left
         700: [(-12, -14), (92, -14), (291, 714), (187, 714)]}
SLASH_WAS = {400: [(-8, -20), (47, -20), (284, 729), (229, 729)],
             700: [(-12, -14), (85, -14), (291, 714), (194, 714)]}
# The backslash: the same stroke leaning the other way. In the 400 master its outer corners stay where they were
# (two units off a true mirror image, as in the source); in the 700 master the source's backslash leaned further
# than its slash (ink from -26 to 305), and becomes the slash's mirror image about the middle of the advance.
BACKSLASH = {400: [(213, -20), (284, -20), (63, 729), (-8, 729)],
             700: [(186, -14), (290, -14), (91, 714), (-13, 714)]}
BACKSLASH_WAS = {400: [(229, -20), (284, -20), (47, 729), (-8, 729)],
                 700: [(208, -14), (305, -14), (71, 714), (-26, 714)]}


def slash(F, w):
    for n, new, was in (('slash', SLASH, SLASH_WAS), ('backslash', BACKSLASH, BACKSLASH_WAS)):
        g = F[n]
        assert len(g) == 1 and [(p.x, p.y) for p in g[0]] == was[w] and g.width == 278, n
        edits.set_contours(g, [edits.new_contour([(x, y, 'line') for x, y in new[w]])])

# ---------------------------------------------------------------- 4. the comma and the curly quotes

# The comma is the round dot with a tail. In 0.100 the right side of the dot ran straight on down into the tail, so the
# head was not the same round dot as the period (curvature jumped 3.1 and 2.4 times at the dot's right-hand point).
# Only the two handles of the tail's outer edge move: the edge now leaves the dot as the dot's own circle would.
# Same 16 points, same box, same advance widths. The quotes, the semicolon and the comma below letters follow.
COMMA_FLANK = {400: ((136, -59), (199, 2)), 700: ((133, -58), (222, 3))}
COMMA_FLANK_WAS = {400: ((132, -63), (199, -40)), 700: ((121, -73), (222, -45))}


def comma(F, w):
    g = F['comma']; c = g[0]
    assert len(g) == 1 and len(c) == 16 and ((c[11].x, c[11].y), (c[12].x, c[12].y)) == COMMA_FLANK_WAS[w]
    box = edits.bounds(c)
    (c[11].x, c[11].y), (c[12].x, c[12].y) = COMMA_FLANK[w]
    assert edits.bounds(c) == box
    widths = {n: F[n].width for n in ('quoteright', 'quoteleft', 'quotesinglbase', 'quotedblright', 'quotedblleft', 'quotedblbase')}
    # everything made from the comma, exactly as edits.dots() and edits.extra_glyphs() make it
    cm = c; x0, y0, x1, y1 = edits.bounds(cm)
    up = edits.moved(cm, 0, edits.QUOTE_TOP[w] - y1)
    b = edits.bounds(up); down = edits.turned(up, (b[0] + b[2]) / 2.0, (b[1] + b[3]) / 2.0)
    for n, s in (('quoteright', up), ('quoteleft', down), ('quotesinglbase', cm)):
        q = F[n]; bx0, _, bx1, _ = edits.bounds(s)
        edits.set_contours(q, [edits.moved(s, round((q.width - (bx1 - bx0)) / 2.0 - bx0), 0)])
    for n, one in (('quotedblright', 'quoteright'), ('quotedblleft', 'quoteleft'), ('quotedblbase', 'quotesinglbase')):
        q = F[n]; s = F[one][0]; bx0, _, bx1, _ = edits.bounds(s); ww = bx1 - bx0
        lsb = round(F[one].width / 2.0 - ww / 2.0)
        edits.set_contours(q, [edits.moved(s, lsb - bx0, 0), edits.moved(s, lsb - bx0 + ww + edits.QUOTE_GAP[w], 0)])
    assert widths == {n: F[n].width for n in widths}
    q = F['commaaccentcomb']; k = 0.8
    mid = [a for a in q.anchors if a.name == '_bottom'][0].x
    small = Contour(); small.points = [P(mid + (p.x - 139) * k, -60 + (p.y - y1) * k, p.type, p.smooth) for p in cm]
    edits.set_contours(q, [small])

# ---------------------------------------------------------------- 5. the masculine ordinal

# U+00BA was an ordinary full-size o: the source keeps only a stand-in there (a part pointing at o, marked "do not
# export"). This is the real sign: a raised small o over a bar, the partner of the feminine ordinal the font already
# has. The outline is the one in TeX Gyre Heros 2.004 (regular and bold), the font the source was made from and
# which the copyright line already names; same license. Advance 365 in both masters (it was 546 and 612).
ORDMASCULINE = {
    400: [[(314, 303, 'line'), (314, 354, 'line'), (51, 354, 'line'), (51, 303, 'line')],
          [(324, 568, 'curve', True), (324, 680), (273, 742), (182, 742, 'curve', True), (92, 742), (40, 679), (40, 571, 'curve', True),
           (40, 462), (92, 399), (182, 399, 'curve', True), (271, 399), (324, 462)],
          [(266, 569, 'curve', True), (266, 496), (234, 451), (182, 451, 'curve', True), (130, 451), (98, 496), (98, 571, 'curve', True),
           (98, 645), (130, 690), (182, 690, 'curve', True), (235, 690), (266, 645)]],
    700: [[(334, 262, 'line'), (334, 340, 'line'), (33, 340, 'line'), (33, 262, 'line')],
          [(343, 555, 'curve', True), (343, 665), (284, 729), (183, 729, 'curve', True), (84, 729), (23, 664), (23, 557, 'curve', True),
           (23, 451), (84, 386), (183, 386, 'curve', True), (281, 386), (343, 451)],
          [(259, 556, 'curve', True), (259, 496), (228, 454), (183, 454, 'curve', True), (138, 454), (107, 496), (107, 558, 'curve', True),
           (107, 619), (138, 661), (183, 661, 'curve', True), (229, 661), (259, 619)]],
}
ORDMASCULINE_W = 365


def ordmasculine(F, w):
    g = F['ordmasculine']
    assert not len(g) and [c.baseGlyph for c in g.components] == ['o']
    edits.set_contours(g, [edits.new_contour(c) for c in ORDMASCULINE[w]])
    g.width = ORDMASCULINE_W
    g.anchors = []


def apply(F, w):
    assert w in (400, 700)
    y_tail(F, w)
    hyphen(F, w)
    slash(F, w)
    comma(F, w)
    ordmasculine(F, w)
    return F
