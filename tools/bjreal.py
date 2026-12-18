from playwright.sync_api import sync_playwright
import pathlib
U='file://'+str(pathlib.Path('index.html').resolve())
with sync_playwright() as p:
    b=p.chromium.launch()
    pg=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2)
    pg.goto(U); pg.wait_for_timeout(800)
    pg.evaluate("""() => {
      BANK.cash=500000; BANK.wallet=500000; bankSave();
      showScreen('blackjack'); bjBuild(); bjStake=500;
      bjPhase='idle'; bjShoe=[]; bjPos=0;
      // deal a few hands so the shoe is visibly down
      for (let i=0;i<8;i++){ bjPhase = bjPhase==='play'?'play':'idle'; bjDeal();
        let g2=0; while(bjPhase==='play'&&g2++<8) bjStand(); }
      bjDeal();
      document.getElementById('bjhint').click();
    }""")
    pg.wait_for_timeout(500); pg.screenshot(path='bjreal.png', full_page=True)
    b.close()
print('ok')
