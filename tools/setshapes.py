# Does a set still read by SILHOUETTE? Every set here is meant to be told
# apart by outline first, colour second. This fills each LIVE painter at the
# size a cell gets on a phone, throws the colour away, and compares the masks.
# gertest.py did this for the German prototypes before they were drawn; this
# does it for what shipped.
#
# IT DOES NOT CENTRE THE MASKS, though this header claimed it did for a long
# time, and a note in the design doc repeated that claim as the reason a lean
# could not move a number. Masks are compared WHERE THEY ARE DRAWN, which is
# the truer test of confusability -- two symbols sitting in different parts of
# the cell are genuinely easier to tell apart -- but it does mean a tilt or a
# nudge moves these figures. Pass --centred to discount position and compare
# shape alone; the difference between the two runs is how much of a set's
# separation is coming from placement rather than from outline.
#
# The HALO is excluded. A set may ask for a bright rim, and the rim is wider
# than the shape; counting it measured a fatter silhouette than the painter
# draws (Goth read 67.0% haloed against 62.5% bare, and named a different
# closest pair). The rim is a legibility device, not part of the outline.
from playwright.sync_api import sync_playwright
import pathlib, itertools, sys
U='file://'+str(pathlib.Path('index.html').resolve())
args = [a for a in sys.argv[1:] if a != '--centred']
CENTRED = '--centred' in sys.argv
setname = args[0] if args else 'german'
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':400,'height':300})
    pg.goto(U); pg.wait_for_timeout(700)
    masks = pg.evaluate("""(setname) => {
      theme.symbols = setname;
      // measure the shape the painter draws, not the glow around it
      const halo = SYMBOLSETS[setname].halo;
      delete SYMBOLSETS[setname].halo;
      const S = 44;                       // a cell on a 390px phone
      const out = [];
      for (let i = 0; i < 6; i++) {
        const c = document.createElement('canvas'); c.width = c.height = S;
        const g = c.getContext('2d');
        drawSymbol(g, i, S/2, S/2, S*0.92);
        const d = g.getImageData(0,0,S,S).data, m = [];
        for (let k = 0; k < S*S; k++) m.push(d[k*4+3] > 60 ? 1 : 0);
        out.push(m);
      }
      if (halo) SYMBOLSETS[setname].halo = halo;
      return { S: S, masks: out, names: SYMBOLSETS[setname].names };
    }""", setname)
    b.close()
S, M, names = masks['S'], masks['masks'], masks['names']
if CENTRED:
    def recentre(m):
        pts = [(k % S, k // S) for k, v in enumerate(m) if v]
        if not pts: return m
        cx = sum(x for x, _ in pts) / len(pts); cy = sum(y for _, y in pts) / len(pts)
        dx, dy = round(S/2 - cx), round(S/2 - cy)
        out = [0]*(S*S)
        for x, y in pts:
            nx, ny = x + dx, y + dy
            if 0 <= nx < S and 0 <= ny < S: out[ny*S + nx] = 1
        return out
    M = [recentre(m) for m in M]
def iou(a, b):
    inter = sum(1 for x, y in zip(a, b) if x and y)
    uni = sum(1 for x, y in zip(a, b) if x or y)
    return inter / uni if uni else 1.0
rows = []
for i, j in itertools.combinations(range(6), 2):
    v = iou(M[i], M[j])
    rows.append((v, names[i], names[j]))
rows.sort(reverse=True)
print('\n%s -- how alike the live silhouettes are, at a 44px cell%s\n'
      % (setname, '  [centred: position discounted]' if CENTRED else '  [as drawn, position included]'))
print('  %-26s %9s' % ('pair', 'overlap'))
for v, a, c in rows[:8]:
    flag = '   <- too alike' if v > 0.78 else ('   watch' if v > 0.70 else '')
    print('  %-26s %8.1f%%%s' % (a + ' / ' + c, v*100, flag))
print('\n  closest pair: %.1f%%  (lower is better; over 78%% is a problem)\n' % (rows[0][0]*100))
