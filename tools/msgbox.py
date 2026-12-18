# THE BOX MUST NOT CHANGE HEIGHT.
#
# The lists below are written by hand and can drift from what the code really
# says -- that has happened once already, and this harness passed while the
# live string still overflowed. clip.py drives the actual app and is the
# backstop; when the two disagree, clip.py is right. A message box that grows with its copy
# shifts every control below it between one tap and the next -- the button
# moves out from under your thumb. Both boxes are fixed height now; this
# walks every message each cabinet can show and fails if one would overflow.
import asyncio, sys
from playwright.async_api import async_playwright

BJ = [("Blackjack pays 3 to 2.", "Dealer stands on soft 17. No insurance."),
      ("Your move.", "Hint marks the best play \u2014 free, any time."),
      ("Your move.", "The marked button is the best play."),
      ("\u2212$5,000", "bust"), ("Push", "push on 20"),
      ("+$12,500", "blackjack, paid 3:2"),
      # two hands is the maximum: bjCanSplit requires bjHands.length === 1
      ("+$12,500", " \u00b7 ".join(["both blackjack \u2014 push"] * 2)),
      ("\u2212$10,000", " \u00b7 ".join(["dealer blackjack"] * 2)),
      ("+$5,000", " \u00b7 ".join(["dealer bust"] * 2)),
      ("\u2212$2,500", "21 beats 20 \u00b7 push on 18")]
SLOT = [("Place a stake.", "Stake is per spin. The lines you light split it between them."),
        ("Stake too large.", "$5,000 is more than the wallet holds. The board is always free."),
        ("Machine rebuilt.", "It returns 93.34% and pays on 31.2% of spins."),
        ("Standard strip.", "Returns 93.34% as it shipped."),
        ("\u2212$5,000", "Staked $5,000 across 5 lines \u2014 $1,000 a line."),
        ("+$250,000", "777 on a lit line \u2014 the jackpot, paid at 500 times the line stake."),
        ("\u2212$4,100", "Returned $900 of a $5,000 stake \u2014 that is a loss, not a win.")]

async def check(pg, screen, box, net, det, msgs):
    await pg.evaluate("s=>document.getElementById(s).classList.add('on')", screen)
    h0 = float((await pg.evaluate("b=>getComputedStyle(document.getElementById(b)).height", box))[:-2])
    bad = 0
    for n, d in msgs:
        h = await pg.evaluate("""([b,nn,dd,n,d])=>{document.getElementById(nn).textContent=n;
          document.getElementById(dd).textContent=d;
          return document.getElementById(b).scrollHeight;}""", [box, net, det, n, d])
        if h > h0:
            bad += 1; print(f"  OVERFLOW {box} {h}px > {h0}px: {n} / {d}")
    print(f"  {box}: {len(msgs)} messages, box {h0:.0f}px, {bad} overflow")
    return bad

SC = [("Ready when you are.", "Scratch card, $500 a card."),
      ("Ready when you are.", "44 of today\u2019s 50 tabs left, $100 each. What is in the box is listed below."),
      ("Ready when you are.", "Today\u2019s box is empty. A new one tomorrow."),
      ("Today\u2019s box is empty.", "A fresh box of 50 tomorrow. The match board is free in the meantime."),
      ("Card bought. Scratch it.", "Drag the panels, or use Uncover it all. What it says was fixed when you bought it."),
      ("Wallet is short.", "A tab is $100. The match board is free."),
      ("No match on this one.", "Only three of a kind pays. Nine squares and six symbols cannot avoid pairs."),
      ("No match on this one.", "A blank tab. Everything listed below is still in the box."),
      ("$2,500 \u2014 three of a kind.", "That is $2,400 more than the tab cost."),
      ("$500 back \u2014 three of a kind.", "Exactly what the card cost \u2014 a wash, not a win, and paid in grey for that reason."),
      
      ("Tab 7 of 50.", "Drag each strip right, or use Uncover it all. Fixed when the day began.")]

BG = [("One card, forty balls.", "Buy a card to start."),
      ("3 cards. 40 balls.", "Numbers daub themselves \u2014 nothing to keep up with."),
      ("No line this time.", "Anything you were called stayed daubable to the end, so nothing was missed."),
      ("4 lines across 3 cards \u2014 $9,000", "Up $6,000 on the buy-in."),
      ("3 cards, one draw.", "Each is a separate $1,000 buy-in, paid on its own."),
      ("Wallet is short.", "3 cards are $3,000. The match board is free.")]

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={"width": 374, "height": 844})
        await pg.goto("file:///home/claude/repo/index.html"); await pg.wait_for_timeout(500)
        bad  = await check(pg, 'bjScreen',   'bjres',   'bjnet',   'bjdet',   BJ)
        bad += await check(pg, 'slotScreen', 'slotres', 'slotnet', 'slotdet', SLOT)
        bad += await check(pg, 'scScreen',   'scres',   'scnet',   'scdet',   SC)
        bad += await check(pg, 'bingoScreen','bingores','bingonet','bingodet', BG)
        await b.close()
    print("MESSAGE BOXES:", "all fixed, nothing overflows" if not bad else f"{bad} OVERFLOW")
    sys.exit(1 if bad else 0)
asyncio.run(main())
