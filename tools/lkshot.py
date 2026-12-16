from playwright.sync_api import sync_playwright
import pathlib
U='file://'+str(pathlib.Path('index.html').resolve())
with sync_playwright() as p:
    b=p.chromium.launch()
    pg=b.new_page(viewport={'width':390,'height':780},device_scale_factor=2)
    pg.goto(U); pg.wait_for_timeout(700)
    pg.evaluate("() => { BANK.cash = 250000; BANK.chips = 4; bankSave(); showScreen('lucky'); }")
    pg.wait_for_timeout(400)
    pg.screenshot(path='lucky-1.png')
    # pick one, so the result state is visible too
    pg.evaluate("() => { const d = luckyDrawn(luckyDay()); luckyPick(d); }")
    pg.wait_for_timeout(400)
    pg.screenshot(path='lucky-2.png')
    # and the common case: a miss
    pg.evaluate("() => { localStorage.removeItem(LUCKY_KEY()); lucky=null; luckyRender();"
                "  const d = luckyDrawn(luckyDay()); luckyPick(d > 10 ? d - 6 : d + 6); }")
    pg.wait_for_timeout(400)
    pg.screenshot(path='lucky-3.png')
    b.close()
print('ok')
