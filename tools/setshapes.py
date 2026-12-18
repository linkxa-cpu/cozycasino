# Does a set still read by SILHOUETTE? Every set here is meant to be told
# apart by outline first, colour second. This fills each LIVE painter at the
# size a cell gets on a phone, throws the colour away, centres the masks and
# compares them -- so only the shape counts. gertest.py did this for the
# German prototypes before they were drawn; this does it for what shipped.
from playwright.sync_api import sync_playwright
import pathlib, itertools, sys
U='file://'+str(pathlib.Path('index.html').resolve())
setname = sys.argv[1] if len(sys.argv) > 1 else 'german'
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':400,'height':300})
    pg.goto(U); pg.wait_for_timeout(700)
    masks = pg.evaluate("""(setname) => {
      theme.symbols = setname;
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
      return { S: S, masks: out, names: SYMBOLSETS[setname].names };
    }""", setname)
    b.close()
S, M, names = masks['S'], masks['masks'], masks['names']
def iou(a, b):
    inter = sum(1 for x, y in zip(a, b) if x and y)
    uni = sum(1 for x, y in zip(a, b) if x or y)
    return inter / uni if uni else 1.0
rows = []
for i, j in itertools.combinations(range(6), 2):
    v = iou(M[i], M[j])
    rows.append((v, names[i], names[j]))
rows.sort(reverse=True)
print('\n%s -- how alike the live silhouettes are, at a 44px cell\n' % setname)
print('  %-26s %9s' % ('pair', 'overlap'))
for v, a, c in rows[:8]:
    flag = '   <- too alike' if v > 0.78 else ('   watch' if v > 0.70 else '')
    print('  %-26s %8.1f%%%s' % (a + ' / ' + c, v*100, flag))
print('\n  closest pair: %.1f%%  (lower is better; over 78%% is a problem)\n' % (rows[0][0]*100))
