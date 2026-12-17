from playwright.sync_api import sync_playwright
import pathlib
U='file://'+str(pathlib.Path('index.html').resolve())
with sync_playwright() as p:
    b=p.chromium.launch()
    pg=b.new_page(viewport={'width':390,'height':800},device_scale_factor=2)
    pg.goto(U); pg.wait_for_timeout(700)
    pg.evaluate("""() => {
      BANK.cash = 250000; BANK.chips = 6;
      BANK.owned = ['nudge','steady']; BANK.loadout = ['nudge','steady'];
      bankSave(); showScreen('board'); newRun(); syncAbilities();
    }""")
    pg.wait_for_timeout(700); pg.screenshot(path='ab-1.png')
    pg.evaluate("() => document.querySelector('#abil button').click()")
    pg.wait_for_timeout(400); pg.screenshot(path='ab-2.png')
    pg.evaluate("() => { spendCharge('nudge'); armed=null; syncAbilities(); }")
    pg.wait_for_timeout(300); pg.screenshot(path='ab-3.png')
    b.close()
print('ok')
