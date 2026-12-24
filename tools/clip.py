# Any element whose content is taller than the box drawn around it. Raising the
# text to the 18px floor pushed several boxes past heights that were set when
# the text was smaller, and a flex column lets them shrink under their content.
from playwright.sync_api import sync_playwright
import pathlib
U='file://'+str(pathlib.Path('index.html').resolve())
JS = """() => {
  const out = [];
  document.querySelectorAll('div, p, button, td, section').forEach(el => {
    const r = el.getBoundingClientRect();
    if (r.height < 4 || getComputedStyle(el).display === 'none') return;
    const over = el.scrollHeight - el.clientHeight;
    const wide = el.scrollWidth - el.clientWidth;
    if (over > 2 || wide > 2) {
      const cs = getComputedStyle(el);
      if (cs.overflowY === 'auto' || cs.overflowY === 'scroll') return;   // meant to scroll
      out.push({ id: el.id || el.className || el.tagName, over, wide,
                 h: Math.round(r.height), content: el.scrollHeight,
                 txt: (el.textContent||'').trim().slice(0,30) });
    }
  });
  return out;
}"""
SET = [('floor',"()=>showScreen('floor')"),
       ('board',"()=>{showScreen('board');}"),
       ('slot', "()=>{showScreen('slot');}"),
       ('rou',  "()=>{showScreen('rou');}"),
       ('dice', "()=>{showScreen('dice');diceNew();diceRoll();}"),
       ('bingo',"()=>{showScreen('bingo');bingoNew();for(let k=0;k<22;k++)bingoStep(CFG.BINGO_BALL_MS+1);bingoRender();}"),
       ('scratch',"()=>{showScreen('scratch');scBuy();scRevealAll();}"),
       ('lucky',"()=>{showScreen('lucky');luckyLoad();luckyBuildPanel();luckyRender();luckyPick(7);}"),
       ('pusher',"()=>{showScreen('pusher');}"),
       ('looks',"()=>{BANK.chips=4;showScreen('looks');}"),
       ('upgrades',"()=>{BANK.chips=9;showScreen('upgrades');}"),
       ('keno',"()=>{showScreen('keno');kenQuick();}"),
       ('race',"()=>{showScreen('race');rcPick(2);}"),
       ('plinko',"()=>{showScreen('plinko');}"),
       ('solitaire',"()=>{showScreen('solitaire');}"),
       ('vpoker',"()=>{showScreen('vpoker');vp=null;vpDeal();vpHint();}"),
       ('blackjack',"()=>{showScreen('blackjack');bjBuild();BANK.wallet=5e5;bjPhase='idle';bjShoe=[{r:7,s:3},{r:7,s:1},{r:11,s:0},{r:5,s:2},{r:9,s:4},{r:2,s:5}];bjPos=0;bjDeal();bjSplit();}")]
with sync_playwright() as p:
    # a screen the game has but this list does not is a screen nobody measures
    import json as _j
    b=p.chromium.launch()
    for w,h in [(390,844),(430,932)]:
        pg=b.new_page(viewport={'width':w,'height':h})
        pg.goto(U); pg.wait_for_timeout(800)
        pg.evaluate("()=>{BANK.wallet=900000;BANK.owned=['third','pockets','fourth','builder','draw'];syncBar();}")
        missing = set(pg.evaluate('() => Object.keys(SCREENS)')) - {n for n,_ in SET}
        if missing: print('  !! screens not covered by this check:', sorted(missing))
        print('=== %dx%d ===' % (w,h))
        any_bad = False
        for name, js in SET:
            pg.evaluate(js); pg.wait_for_timeout(350)
            for x in pg.evaluate(JS):
                any_bad = True
                print('  %-6s %-22s box %dpx, content %dpx (over %d)  %r'
                      % (name, str(x['id'])[:22], x['h'], x['content'], x['over'], x['txt']))
        if not any_bad: print('  nothing clipped')
        pg.close()
    b.close()
