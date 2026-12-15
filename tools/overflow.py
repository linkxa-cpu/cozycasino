# Does anything a player must tap fall off the bottom of a small phone?
# The review found the STUCK and level-end cards pushing their buttons past the
# overlay on a 390x700 screen -- the smallest of the phones this is built for.
from playwright.sync_api import sync_playwright
import pathlib
U='file://'+str(pathlib.Path('index.html').resolve())

CHECK = """() => {
  const out = [];
  const vh = window.innerHeight;
  document.querySelectorAll('#over button, #over .ctl button').forEach(el => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return;
    const r = el.getBoundingClientRect();
    if (r.height === 0) return;
    out.push({ id: el.id || (el.textContent||'').trim().slice(0,24),
               top: Math.round(r.top), bottom: Math.round(r.bottom),
               off: Math.round(r.bottom - vh) });
  });
  const ov = document.getElementById('over');
  const r = ov.getBoundingClientRect();
  const inner = ov.querySelector('.card') || ov.firstElementChild;
  const ir = inner ? inner.getBoundingClientRect() : null;
  return { vh, out, overH: Math.round(r.height),
           cardTop: ir ? Math.round(ir.top) : null, cardBottom: ir ? Math.round(ir.bottom) : null,
           scrollable: ov.scrollHeight > ov.clientHeight + 1,
           scrollH: ov.scrollHeight, clientH: ov.clientHeight };
}"""

SETUPS = {
  'level end': "() => { newRun(); gameOver=false; addScore(4000); level=6; offerLevelEnd(); }",
  'dead board (rescue affordable)': "() => { newRun(); gameOver=false; addScore(9000); level=4; rescues=0; offerRescue(); }",
  'dead board (no rescue)':         "() => { newRun(); gameOver=false; addScore(60); level=1; rescues=2; offerRescue(); }",
  'cashed out':                     "() => { newRun(); gameOver=false; addScore(9000); level=5; cashOut(); }",
}

with sync_playwright() as p:
    b = p.chromium.launch()
    for w, h in [(390,700), (390,844), (430,932)]:
        pg = b.new_page(viewport={'width':w,'height':h})
        pg.goto(U); pg.wait_for_timeout(800)
        pg.evaluate("() => { BANK.wallet = 500000; syncBar(); showScreen('board'); }")
        print('=== %dx%d ===' % (w,h))
        for name, js in SETUPS.items():
            pg.evaluate(js); pg.wait_for_timeout(200)
            r = pg.evaluate(CHECK)
            bad = [x for x in r['out'] if x['off'] > 0]
            tag = 'OFF-SCREEN' if bad else ('scrolls' if r['scrollable'] else 'fits')
            print('  %-32s %-11s card %s..%s of %s   content %s/%s' %
                  (name, tag, r['cardTop'], r['cardBottom'], r['vh'], r['scrollH'], r['clientH']))
            for x in bad:
                print('       %-26s bottom %d, %dpx past the fold' % (x['id'][:26], x['bottom'], x['off']))
        pg.close()
    b.close()
