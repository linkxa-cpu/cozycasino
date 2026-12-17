from playwright.sync_api import sync_playwright
import pathlib
U='file://'+str(pathlib.Path('index.html').resolve())
with sync_playwright() as p:
    b=p.chromium.launch()
    pg=b.new_page(viewport={'width':390,'height':800},device_scale_factor=2)
    pg.goto(U); pg.wait_for_timeout(700)
    pg.evaluate("""() => {
      BANK.cash = 250000; BANK.chips = 8;
      BANK.owned = ['pocket','nudge']; BANK.loadout = ['pocket','nudge'];
      bankSave(); showScreen('board'); newRun(); syncAbilities();
    }""")
    pg.wait_for_timeout(700); pg.screenshot(path='pk-1.png')
    pg.evaluate("""() => {
      for (let i=0;i<COLS*ROWS;i++) if (covers[i]===0) { board[i]=newSpec('bar2'); break; }
      armed='pocket';
      for (let i=0;i<COLS*ROWS;i++) if (board[i].kind==='bar2'&&covers[i]===0) { pocketTap(i); break; }
    }""")
    pg.wait_for_timeout(400); pg.screenshot(path='pk-2.png')
    b.close()
print('ok')
