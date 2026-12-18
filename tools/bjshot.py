from playwright.sync_api import sync_playwright
import pathlib
U='file://'+str(pathlib.Path('index.html').resolve())
with sync_playwright() as p:
    b=p.chromium.launch()
    pg=b.new_page(viewport={'width':390,'height':840},device_scale_factor=2)
    pg.goto(U); pg.wait_for_timeout(800)
    pg.evaluate("""() => {
      BANK.cash = 500000; BANK.wallet = 500000; bankSave();
      showScreen('blackjack'); bjBuild();
      // a stacked deal: player 8,8 against a dealer ten -- the marked play is split
      bjPhase='idle';
      bjShoe=[{r:6,s:3},{r:3,s:1},{r:11,s:0},{r:5,s:2},{r:9,s:4},{r:2,s:5},{r:8,s:1},{r:6,s:2},{r:1,s:3},{r:0,s:4}];
      bjPos=0; bjStake=500; bjDeal();
    }""")
    pg.wait_for_timeout(500); pg.screenshot(path='bj-1.png')
    pg.evaluate("() => { bjHit(); bjHit(); }")
    pg.wait_for_timeout(400); pg.screenshot(path='bj-2.png')
    b.close()
print('ok')
