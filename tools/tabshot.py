# Three tabs, each pulled on its own, and a reveal that waits for all three.
# The picture is the point, but the assertions below are what make it a check.
from playwright.sync_api import sync_playwright
import pathlib, sys, json
U='file://'+str(pathlib.Path('index.html').resolve())
bad=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    pg=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2)
    pg.goto(U); pg.wait_for_timeout(800)
    pg.evaluate("""() => {
      BANK.cash=500000; BANK.wallet=500000; bankSave();
      theme.symbols='casino'; theme.palette='cardroom';
      showScreen('scratch'); scSetKind('tab');
      scBuy();            // buys the box
      scBuy();            // opens one tab out of it
    }""")
    pg.wait_for_timeout(500); pg.screenshot(path='tab-1.png')
    rows=json.loads(pg.evaluate("() => JSON.stringify(scTabRows().map(b=>[Math.round(b.w),Math.round(b.h)]))"))
    print('rows:', rows)
    if len(rows)!=3: bad.append('expected three rows, got %d' % len(rows))
    for w,h in rows:
        if w <= h*2: bad.append('row %dx%d is not a long rectangle, so the roll runs the short way' % (w,h))
    # pull each row a different distance
    pg.evaluate("""() => { const r=scTabRows();
      scPeelTo(r[0].x + r[0].w*0.85, r[0].y + r[0].h/2);
      scPeelTo(r[1].x + r[1].w*0.45, r[1].y + r[1].h/2);
      scPeelTo(r[2].x + r[2].w*0.15, r[2].y + r[2].h/2); }""")
    pg.wait_for_timeout(300); pg.screenshot(path='tab-2.png')
    peel=json.loads(pg.evaluate("() => JSON.stringify(scPeel.map(p=>+p.toFixed(2)))"))
    print('peel:', peel)
    if peel!=[0.85,0.45,0.15]: bad.append('rows do not pull independently: %s' % peel)
    if pg.evaluate("() => !!(scratch && scratch.done)"):
        bad.append('revealed with two tabs still on the card')
    # a tab does not go back
    pg.evaluate("() => { const r=scTabRows(); scPeelTo(r[0].x + r[0].w*0.10, r[0].y + r[0].h/2); }")
    if pg.evaluate("() => scPeel[0]") < 0.85: bad.append('a tab un-peeled')
    pg.evaluate("() => { const r=scTabRows(); for(let i=0;i<3;i++) scPeelTo(r[i].x+r[i].w, r[i].y+r[i].h/2); }")
    pg.wait_for_timeout(600); pg.screenshot(path='tab-3.png')
    if not pg.evaluate("() => !!(scratch && scratch.done)"):
        bad.append('all three pulled and it still has not revealed')
    b.close()
for x in bad: print('  FAIL', x)
print('PULL TAB:', 'ok' if not bad else '%d failures' % len(bad))
sys.exit(1 if bad else 0)
