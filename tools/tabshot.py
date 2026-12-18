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
      showScreen('scratch'); scSetKind('tab'); scBuy();
    }""")
    pg.wait_for_timeout(500); pg.screenshot(path='tab-1.png')
    pg.evaluate("() => { const b=scPanelBounds(); scPeelTo(b.x + b.w*0.46); }")
    pg.wait_for_timeout(300); pg.screenshot(path='tab-2.png')
    pg.evaluate("() => { const b=scPanelBounds(); scPeelTo(b.x + b.w*0.80); }")
    pg.wait_for_timeout(300); pg.screenshot(path='tab-3.png')
    b.close()
print('ok')
