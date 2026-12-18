from playwright.sync_api import sync_playwright
import pathlib
U='file://'+str(pathlib.Path('index.html').resolve())
with sync_playwright() as p:
    b=p.chromium.launch()
    pg=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2)
    pg.goto(U); pg.wait_for_timeout(800)
    pg.evaluate("""() => {
      BANK.cash=500000; BANK.wallet=500000; bankSave();
      theme.symbols='casino'; theme.palette='cardroom';
      showScreen('scratch'); scBuy();
    }""")
    pg.wait_for_timeout(600); pg.screenshot(path='sc-1.png')
    pg.evaluate("""() => {
      const f=document.getElementById('scfoil'); const r=f.getBoundingClientRect();
      for (let i=0;i<40;i++) scRub(r.width*(0.15+0.6*Math.random()), r.height*(0.1+0.3*Math.random()));
    }""")
    pg.wait_for_timeout(400); pg.screenshot(path='sc-2.png')
    b.close()
print('ok')
