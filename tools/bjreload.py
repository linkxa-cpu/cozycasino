from playwright.sync_api import sync_playwright
import pathlib, json
U='file://'+str(pathlib.Path('index.html').resolve())
def state(pg):
    return pg.evaluate("""()=>JSON.stringify({
      phase:bjPhase, wallet:Math.round(BANK.wallet),
      hands:bjHands.map(h=>({n:h.cards.length,bet:h.bet,t:bjTotal(h.cards).total})),
      dealer:bjDealer.length, hole:bjHole, pos:bjPos, shoe:bjShoe.length, net:bjNet})""")
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':390,'height':844})
    errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(U); pg.wait_for_timeout(800)
    pg.evaluate("()=>{BANK.cash=100000;BANK.wallet=100000;bankSave();showScreen('blackjack');}")
    pg.wait_for_timeout(300)

    # 1. a hand in progress must survive
    pg.evaluate("()=>{bjStake=500; let g=0; do { bjDeal(); } while(bjPhase!=='play' && g++<40);}")
    pg.wait_for_timeout(200)
    a=state(pg); print('mid-hand      ', a)
    pg.reload(); pg.wait_for_timeout(900)
    pg.evaluate("()=>showScreen('blackjack')"); pg.wait_for_timeout(200)
    c=state(pg); print('after reload  ', c)
    print('  SAME:', 'YES' if json.loads(a)==json.loads(c) else 'NO  <-- hand lost')

    # 2. finish it and reload again: must not pay twice
    pg.evaluate("()=>{let g=0; while(bjPhase==='play' && g++<12) bjStand();}")
    pg.wait_for_timeout(200)
    w1=pg.evaluate("()=>Math.round(BANK.wallet)"); d=state(pg)
    print('settled       ', d)
    pg.reload(); pg.wait_for_timeout(900)
    w2=pg.evaluate("()=>Math.round(BANK.wallet)")
    print('wallet settled %d -> after reload %d  %s' % (w1,w2,'OK' if w1==w2 else 'PAID TWICE'))
    # and settling again by hand must be refused
    pg.evaluate("()=>{ if (typeof bjSettle==='function') bjSettle(); }")
    w3=pg.evaluate("()=>Math.round(BANK.wallet)")
    print('forced re-settle -> %d  %s' % (w3,'refused, OK' if w3==w2 else 'PAID TWICE'))

    # 3. a split hand, the most state there is
    pg.evaluate("""()=>{ let g=0;
      do { if(bjPhase!=='play') bjDeal();
           else if (bjCanSplit(bjHands[0])) { bjSplit(); break; }
           else bjStand(); } while(g++<4000); }""")
    pg.wait_for_timeout(200)
    e=state(pg); print('split         ', e)
    pg.reload(); pg.wait_for_timeout(900)
    f=state(pg); print('after reload  ', f)
    print('  SAME:', 'YES' if json.loads(e)==json.loads(f) else 'NO  <-- split lost')
    print('errors:', errs or 'none')
    b.close()
