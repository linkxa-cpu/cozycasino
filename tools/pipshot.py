from playwright.sync_api import sync_playwright
import pathlib, sys
SET = sys.argv[1] if len(sys.argv)>1 else 'casino'
PAL = sys.argv[2] if len(sys.argv)>2 else 'classic'
U='file://'+str(pathlib.Path('index.html').resolve())
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1100,'height':700})
    pg.goto(U); pg.wait_for_timeout(800)
    pg.evaluate("""([SET,PAL]) => {
      theme.symbols=SET; theme.palette=PAL;
      const CW=86, CH=122, GAP=9, PAD=16;
      const c=document.createElement('canvas');
      c.width=PAD*2+7*(CW+GAP); c.height=PAD*2+2*(CH+GAP);
      const g=c.getContext('2d');
      g.fillStyle=PALETTES[theme.palette].felt; g.fillRect(0,0,c.width,c.height);
      // A..7 on the top row, 8,9,10,J,Q,K and a back on the second
      [0,1,2,3,4,5,6].forEach((r,k)=>paintCard(g,{r:r,s:k%6},PAD+k*(CW+GAP),PAD,CW,CH,true));
      [7,8,9,10,11,12].forEach((r,k)=>paintCard(g,{r:r,s:k%6},PAD+k*(CW+GAP),PAD+CH+GAP,CW,CH,true));
      paintCard(g,{r:0,s:0},PAD+6*(CW+GAP),PAD+CH+GAP,CW,CH,false);
      document.body.innerHTML=''; document.body.appendChild(c);
      c.style.cssText='position:absolute;left:0;top:0';
    }""", [SET,PAL])
    pg.wait_for_timeout(400); pg.locator('canvas').screenshot(path='pips-'+SET+'.png')
    b.close()
print('ok')
