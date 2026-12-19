# One theme's row off the art sheet, so a change is looked at the way the
# sheet shows it rather than through a one-off harness.
from playwright.sync_api import sync_playwright
import pathlib, sys
U='file://'+str(pathlib.Path('artsheet.html').resolve())
want = sys.argv[1:] or ['german']
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':760,'height':900},device_scale_factor=2)
    pg.set_default_timeout(20000)
    errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(U); pg.wait_for_timeout(1600)
    for sid in want:
        box = pg.evaluate("""(sid) => {
          const h = document.getElementById(sid); if (!h) return null;
          let n = h, bot = h.getBoundingClientRect().bottom;
          while ((n = n.nextElementSibling) && n.tagName !== 'H2') {
            const r = n.getBoundingClientRect();
            if (n.querySelector('.dice') || n.className === 'row') continue;
            bot = Math.max(bot, r.bottom);
          }
          const t = h.getBoundingClientRect().top + window.scrollY;
          return { y: t - 10, h: bot + window.scrollY - t + 20 };
        }""", sid)
        if not box: print('no section', sid); continue
        pg.set_viewport_size({'width':760,'height':int(min(box['h'],1400))})
        pg.evaluate("(y)=>window.scrollTo(0,y)", box['y'])
        pg.wait_for_timeout(250)
        pg.screenshot(path='shot-%s.png' % sid)
        print('shot-%s.png' % sid)
    print('errors:', errs or 'none')
    b.close()
