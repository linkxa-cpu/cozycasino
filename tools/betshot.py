from playwright.sync_api import sync_playwright
import pathlib
U='file://'+str(pathlib.Path('index.html').resolve())
with sync_playwright() as p:
    b=p.chromium.launch()
    pg=b.new_page(viewport={'width':374,'height':844},device_scale_factor=2)
    pg.goto(U); pg.wait_for_timeout(700)
    pg.evaluate("() => { BANK.cash=500000; BANK.wallet=500000; bankSave(); showScreen('slot'); }")
    pg.wait_for_timeout(400); pg.screenshot(path='bet-slot.png')
    # does the slot stake row fit one line at the narrowest width?
    print('slot row:', pg.evaluate("""() => {
      const r=document.getElementById('slotstakes');
      const bs=[...r.children];
      return JSON.stringify({rowW:Math.round(r.clientWidth),
        tops:[...new Set(bs.map(b=>Math.round(b.getBoundingClientRect().top)))].length,
        h:Math.round(bs[0].getBoundingClientRect().height)});}"""))
    pg.evaluate("() => { showScreen('bingo'); }")
    pg.wait_for_timeout(300); pg.screenshot(path='bet-bingo.png')
    pg.evaluate("() => { showScreen('blackjack'); bjStake=500; bjDeal(); }")
    pg.wait_for_timeout(500); pg.screenshot(path='bet-bj.png')
    b.close()
print('ok')
