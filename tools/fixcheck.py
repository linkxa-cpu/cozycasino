# Exercise the actual fixes in a real browser, not just the unit harness.
from playwright.sync_api import sync_playwright
import pathlib
U='file://'+str(pathlib.Path('index.html').resolve())
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':390,'height':844})
    pg.on('console', lambda m: m.type=='error' and errs.append(m.text))
    pg.on('pageerror', lambda e: errs.append('uncaught: '+str(e)))
    pg.goto(U); pg.wait_for_timeout(900)

    print('1. the debug panel is not on the shipped page')
    print('   Debug button visible:', pg.evaluate("() => !document.getElementById('dbgt').hidden"))

    print('2. cashing out empties the pot and a reload cannot pay again')
    r = pg.evaluate("""() => {
      BANK.wallet = 0; syncBar(); newRun(); gameOver = false; addScore(50000); level = 5;
      const before = BANK.wallet; cashOut();
      const after = BANK.wallet;
      const saved = JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.endsWith('.run'))) || 'null');
      return { paid: after - before, pot: pot, savedDone: saved && saved.done, restores: runRestore() };
    }""")
    print('  ', r)

    print('3. a dead board offers no cash-out')
    r = pg.evaluate("""() => {
      newRun(); gameOver = false; addScore(9000); level = 3; rescues = 0; offerRescue();
      return { cashoutShown: getComputedStyle(document.getElementById('cashout')).display,
               rescueShown: getComputedStyle(document.getElementById('rescue')).display,
               floorBtnDisabled: document.getElementById('cashside') ? document.getElementById('cashside').disabled : 'n/a' };
    }""")
    print('  ', r)

    print('4. the house tops the wallet up instead of overwriting it')
    r = pg.evaluate("""() => {
      BANK.wallet = 2000; BANK.earned = 0; closeOver();
      const gave = houseStake(CFG.DICE_BUYIN);
      return { wallet: BANK.wallet, earned: BANK.earned, gave: gave };
    }""")
    print('  ', r)

    print('5. three rescues are offered when the upgrade is carried')
    r = pg.evaluate("""() => {
      BANK.owned = ['third']; newRun(); gameOver = false; loadout = ['third']; addScore(20000);
      const out = [];
      for (let i=0;i<4;i++){ out.push({n:i+1, cost:rescueCost(), offered:canRescue()});
        if(canRescue()){ pot -= rescueCost(); rescues++; } else break; }
      return out;
    }""")
    for x in r: print('   ', x)

    print('6. a four-roll card can hold after its first roll')
    r = pg.evaluate("""() => {
      BANK.wallet = 100000; BANK.owned = ['fourth']; BANK.rolls = 4; syncBar();
      showScreen('dice'); diceNew(); diceRoll();
      const dis = [...document.querySelectorAll('#dicerow button')].map(b => b.disabled);
      return { per: dice.per, rollsLeft: dice.rolls, holdsDisabled: dis };
    }""")
    print('  ', r)

    print('7. abandoning a card takes two taps')
    r = pg.evaluate("""() => {
      const before = BANK.wallet, card = dice;
      document.getElementById('dicenew').click();
      const mid = { label: document.getElementById('dicenew').textContent, same: dice === card, wallet: BANK.wallet };
      document.getElementById('dicenew').click();
      return { afterOneTap: mid, cardReplaced: dice !== card, spent: before - BANK.wallet };
    }""")
    print('  ', r)

    print('8. a break-even spin does not flash as a win')
    r = pg.evaluate("""() => {
      showScreen('slot'); const out = [];
      for (const [win, stake] of [[500,500],[400,500],[900,500]]) {
        slot = { stake: stake, lines: 5, stops:[0,0,0], res:{ win: win, hits: [] } };
        slotSettle();
        out.push({ win: win, stake: stake, flashedAsWin: slotNetUp });
      }
      return out;
    }""")
    for x in r: print('   ', x)

    print('9. a spin interrupted by a reload still pays')
    r = pg.evaluate("""() => {
      BANK.wallet = 100000; BANK.lines = 5; BANK.stake = 100; syncBar();
      slotSpinStart();
      const saved = JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.endsWith('.cab'))) || 'null');
      return { savedSpin: !!(saved && saved.slot), stops: saved && saved.slot && saved.slot.stops };
    }""")
    print('  ', r)
    pg.wait_for_timeout(400)
    b.close()
print('\nERRORS:', errs or 'none')
