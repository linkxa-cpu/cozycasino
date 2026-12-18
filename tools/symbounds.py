# Where each symbol actually sits in its square. A painter can be centred in
# its coordinates and still look off: what matters is the INK, so this reads
# the painted pixels back rather than trusting the path.
from playwright.sync_api import sync_playwright
import pathlib, sys, json
U='file://'+str(pathlib.Path('index.html').resolve())
setname = sys.argv[1] if len(sys.argv)>1 else 'german'
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':400,'height':300})
    pg.goto(U); pg.wait_for_timeout(700)
    rows = pg.evaluate("""(setname) => {
      theme.symbols = setname;
      const S = 200, c = document.createElement('canvas');
      c.width = c.height = S; const g = c.getContext('2d');
      const out = [];
      for (let i = 0; i < 6; i++) {
        g.clearRect(0,0,S,S);
        drawSymbol(g, i, S/2, S/2, S*0.92);
        const d = g.getImageData(0,0,S,S).data;
        let x0=S, y0=S, x1=-1, y1=-1;
        for (let y=0;y<S;y++) for (let x=0;x<S;x++) {
          if (d[(y*S+x)*4+3] > 24) { if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; }
        }
        out.push({ name: SYMBOLSETS[setname].names[i],
                   cx: +(((x0+x1)/2 - S/2)/S*100).toFixed(1),
                   cy: +(((y0+y1)/2 - S/2)/S*100).toFixed(1),
                   w: +(((x1-x0)/S)*100).toFixed(1), h: +(((y1-y0)/S)*100).toFixed(1) });
      }
      return out;
    }""", setname)
    b.close()
print('\n%s -- where the ink sits, as %% of the square\n' % setname)
print('  %-10s %8s %8s %8s %8s' % ('symbol','off-x','off-y','width','height'))
for r in rows:
    flag = ''
    if abs(r['cy']) > 1.5 or abs(r['cx']) > 1.5: flag = '   <- off centre'
    print('  %-10s %7.1f%% %7.1f%% %7.1f%% %7.1f%%%s' % (r['name'], r['cx'], r['cy'], r['w'], r['h'], flag))
print()
