from playwright.sync_api import sync_playwright
import pathlib
U='file://'+str(pathlib.Path('index.html').resolve())
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':390,'height':844}, device_scale_factor=2)
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(U); pg.wait_for_timeout(900)
    # one of each shape, on each palette, held at full opacity
    for pal in ['classic','midnight','sunset','cardroom']:
        pg.evaluate("""pal => {
          theme.owned.palette = ['classic','midnight','sunset','cardroom'];
          theme.palette = pal; applyPalette(); bgCache = null;
          showScreen('board'); newRun(); gameOver = false;
          const now = performance.now();
          floaters = [
            { c:0, r:1, amount:120,  mult:1, kind:'',          born: now },
            { c:5, r:1, amount:450,  mult:3, kind:'',          born: now },
            { c:2, r:4, amount:2600, mult:1, kind:'777',       born: now },
            { c:7, r:6, amount:7000, mult:1, kind:'THREE 7s',  born: now }
          ];
          render();
        }""", pal)
        pg.wait_for_timeout(120)
        pg.evaluate("""() => { const n = performance.now();
          for (const f of floaters) f.born = n - CFG.FLOAT_MS * 0.35; render(); }""")
        pg.screenshot(path='f-'+pal+'.png')
    # and a real swap, to confirm it fires in play
    pg.evaluate("""() => {
      theme.palette='classic'; applyPalette(); bgCache=null; newRun(); gameOver=false; floaters=[];
      for (let i=0;i<NCELL;i++) board[i] = newSym(i % CFG.SYMS);
      board[idx(1,3)] = newSym(0); board[idx(2,3)] = newSym(0); board[idx(4,3)] = newSym(0);
      board[idx(3,2)] = newSym(0);
      tryMove(idx(3,2), idx(3,3));
    }""")
    pg.wait_for_timeout(500)
    pg.screenshot(path='f-play.png')
    print('floaters after a real swap:', pg.evaluate("() => floaters.length"))
    b.close()
print('errors:', errs or 'none')
