# What a palette has to do, measured.
#
# A palette is not a mood board; it is four jobs at once:
#   1  the TABLE must separate from the FELT, or the playfield dissolves into
#      the room and the board stops looking like a board
#   2  INK must be readable on the felt (4.5:1, text)
#   3  GOLD must carry as an accent on the felt (3:1, non-text)
#   4  DIM must still be readable (4.5:1) -- it is used for real sentences
# And across palettes: two that land in the same place are one palette sold
# twice.
from playwright.sync_api import sync_playwright
import pathlib, itertools
U='file://'+str(pathlib.Path('index.html').resolve())

def lin(c):
    c = c / 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
def lum(h):
    h = h.lstrip('#')
    r, g, b = (int(h[i:i+2], 16) for i in (0, 2, 4))
    return .2126 * lin(r) + .7152 * lin(g) + .0722 * lin(b)
def ratio(a, b):
    la, lb = lum(a), lum(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + .05) / (lo + .05)
def rgb(h):
    h = h.lstrip('#'); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))
def hsl(h):
    r, g, b = (c / 255 for c in rgb(h))
    mx, mn = max(r, g, b), min(r, g, b)
    l = (mx + mn) / 2
    if mx == mn: return (0.0, 0.0, l)
    d = mx - mn
    s = d / (2 - mx - mn) if l > .5 else d / (mx + mn)
    if mx == r:   hu = ((g - b) / d) % 6
    elif mx == g: hu = (b - r) / d + 2
    else:         hu = (r - g) / d + 4
    return (hu * 60, s, l)
def huegap(a, b):         # degrees apart on the colour wheel
    d = abs(hsl(a)[0] - hsl(b)[0]) % 360
    return min(d, 360 - d)
# Raw RGB distance was useless here and said every palette was a twin of
# every other: these are all DARK colours, and dark colours sit close
# together in RGB whatever their hue. Two palettes are near twins when the
# room and the table share a hue AND a lightness -- which is what the eye
# is actually comparing.
def twinness(A, B):
    out = []
    for k in ('felt', 'table'):
        hg = huegap(A[k], B[k])
        sa, sb = hsl(A[k])[1], hsl(B[k])[1]
        # a near-grey has no meaningful hue, so compare it on saturation
        if sa < .10 and sb < .10: hg = 0
        elif sa < .10 or sb < .10: hg = 180
        out.append((hg, abs(hsl(A[k])[2] - hsl(B[k])[2]) * 100))
    return out

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page()
    pg.goto(U); pg.wait_for_timeout(700)
    PAL = pg.evaluate("() => PALETTES")
    b.close()

# How far the table sits from the felt.
#
# Two home-made scores were tried and both disagreed with looking at the
# eleven palettes rendered as a room with a table in it. A luminance ratio
# alone called Dreamy Nights the worst, and it reads clearly -- its table
# shifts hue and saturation too. Adding hue and saturation with weights I
# picked still called Dreamy Nights the worst, because I was fitting a
# formula to my own intuition rather than measuring anything.
#
# So: CIELAB and delta-E, which is the standard answer to "can a person see
# that these two colours differ". Rules of thumb: under 2.3 is the just-
# noticeable difference, under about 5 is a shade rather than a change, and
# 10 and up reads as two colours. Large flat areas side by side are the
# easy case for the eye, so 8 is the line here.
def lab(h):
    r, g, b = (lin(c) for c in rgb(h))
    # sRGB -> XYZ (D65), then XYZ -> Lab
    x = (r * .4124 + g * .3576 + b * .1805) / .95047
    y = (r * .2126 + g * .7152 + b * .0722)
    z = (r * .0193 + g * .1192 + b * .9505) / 1.08883
    f = lambda t: t ** (1 / 3) if t > .008856 else (7.787 * t + 16 / 116)
    fx, fy, fz = f(x), f(y), f(z)
    return (116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz))
def deltaE(a, b):
    return sum((x - y) ** 2 for x, y in zip(lab(a), lab(b))) ** .5

print('\n%-16s %8s %6s %6s %6s' % ('palette', 'dE tbl', 'ink', 'gold', 'dim'))
print('%-16s %8s %6s %6s %6s' % ('', 'want 8', '4.5', '3.0', '4.5'))
bad, rows = [], []
for k, v in PAL.items():
    de = deltaE(v['table'], v['felt'])
    ik = ratio(v['ink'], v['felt'])
    gd = ratio(v['gold'], v['felt'])
    dm = ratio(v['dim'], v['felt'])
    flags = []
    if de < 8:   flags.append('table~felt')
    if ik < 4.5: flags.append('ink')
    if gd < 3.0: flags.append('gold')
    if dm < 4.5: flags.append('dim')
    if flags: bad.append((v['name'], flags))
    rows.append((de, v['name'], ik, gd, dm, flags))
for de, nm, ik, gd, dm, flags in sorted(rows):
    print('%-16s %8.1f %6.1f %6.1f %6.1f  %s' % (nm, de, ik, gd, dm, ', '.join(flags)))

# THIS GATE IS NOT CALIBRATED, unlike the delta-E 8 and the WCAG lines above,
# and it should be read as a prompt to look rather than a result. The numbers
# 25 degrees and 7 percent were invented in the same hour as the tool. Two
# pairs clear it only just: Fruit Machine against The Reading misses on table
# hue alone (28 against 25), and Card Room against Hanafuda on table lightness
# alone (9.6 against 7). 'No twins at all' is three degrees of slack, so the
# honest report is the margin, not the verdict.
near = []
print('\nnear twins -- room and table sharing a hue AND a lightness')
print('(threshold uncalibrated: the two closest misses are printed whatever it says)')
rows = []
for a, c in itertools.combinations(PAL.keys(), 2):
    (fh, fl), (th, tl) = twinness(PAL[a], PAL[c])
    near.append((max(fh/25, th/25, fl/7, tl/7), a, c, fh, th, fl, tl))
    if fh < 25 and th < 25 and fl < 7 and tl < 7:
        rows.append((fh + th, PAL[a]['name'], PAL[c]['name'], fh, th, fl, tl))
rows.sort()
if rows:
    for _, a, c, fh, th, fl, tl in rows:
        print('  %-32s felt %2.0f deg / %.0f%% L,  table %2.0f deg / %.0f%% L'
              % (a + ' / ' + c, fh, fl, th, tl))
else:
    print('  none under the threshold -- but see the margins below')
near.sort()
print('  closest two, as a fraction of the (uncalibrated) threshold:')
for m, a, c, fh, th, fl, tl in near[:2]:
    print('    %-32s %.2fx  (felt %2.0f deg / %.0f%% L, table %2.0f deg / %.0f%% L)'
          % (PAL[a]['name'] + ' / ' + PAL[c]['name'], m, fh, fl, th, tl))
print('\n%d palettes, %d with a failing job\n' % (len(PAL), len(bad)))
