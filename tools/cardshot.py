from playwright.sync_api import sync_playwright
import pathlib
U='file://'+str(pathlib.Path('index.html').resolve())
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1000,'height':900})
    pg.goto(U); pg.wait_for_timeout(800)
    pg.evaluate("""() => {
      const sets = Object.keys(SYMBOLSETS);
      const CW=64, CH=92, GAP=8, PAD=18;
      const c = document.createElement('canvas');
      c.width = PAD*2 + 7*(CW+GAP); c.height = PAD*2 + sets.length*(CH+GAP) + 20;
      const g = c.getContext('2d');
      g.fillStyle = PALETTES[theme.palette].felt; g.fillRect(0,0,c.width,c.height);
      sets.forEach((s,i) => {
        theme.symbols = s;
        const y = PAD + i*(CH+GAP);
        // A, 7, 10, J, Q, K across, then a face-down
        [[0,0],[6,1],[9,2],[10,3],[11,4],[12,5]].forEach(([r,su],k) => {
          paintCard(g, {r:r, s:su}, PAD + k*(CW+GAP), y, CW, CH, true);
        });
        paintCard(g, {r:0,s:0}, PAD + 6*(CW+GAP), y, CW, CH, false);
      });
      document.body.innerHTML=''; document.body.appendChild(c);
      c.style.cssText='position:absolute;left:0;top:0';
    }""")
    pg.wait_for_timeout(500)
    pg.locator('canvas').screenshot(path='cards.png')
    b.close()
print('ok')
