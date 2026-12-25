from playwright.sync_api import sync_playwright
import pathlib
U='file://'+str(pathlib.Path('index.html').resolve())
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':440,'height':880})
    errs=[]; pg.on('pageerror',lambda e:errs.append('PAGE: '+str(e)))
    pg.on('console', lambda m: m.type=='error' and errs.append('CONSOLE: '+m.text))
    pg.goto(U); pg.wait_for_timeout(900)
    if pg.evaluate("helloOn"): pg.click("#hellono")
    pg.evaluate("""() => { theme.owned.palette=['classic','midnight','sunset'];
      theme.owned.symbols=['classic','dreamy','desert','casino'];
      theme.owned.palette=['classic','midnight','sunset','cardroom']; saveTheme(); }""")
    shots=[]
    for pal,sym,name in [('classic','classic','a-fruit'),('midnight','dreamy','b-dreamy'),
                         ('sunset','desert','c-desert'),('cardroom','casino','d-casino')]:
        pg.evaluate(f"() => {{ theme.palette='{pal}'; theme.symbols='{sym}'; applyPalette(); saveTheme(); showScreen('board'); }}")
        pg.wait_for_timeout(700)
        f=f'smoke-{name}.png'; pg.screenshot(path=f); shots.append(f)
    # the two cabinets and the floor, once each
    for sc in ['floor','slot','rou']:
        pg.evaluate("s => showScreen(s)", sc); pg.wait_for_timeout(500)
        f=f'smoke-{sc}.png'; pg.screenshot(path=f); shots.append(f)
    b.close()
    print('shots:', shots)
    print('ERRORS:', errs if errs else 'none')
