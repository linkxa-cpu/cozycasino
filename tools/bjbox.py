# The box must not change height between hands: a growing box pushes the
# buttons down the screen between one tap and the next. Measures every
# message the cabinet can show, at the narrowest phone width.
import asyncio, json
from playwright.async_api import async_playwright

MSGS = [
  ("Blackjack pays 3 to 2.", "Dealer stands on soft 17. No insurance."),
  ("Your move.", "Hint marks the best play \u2014 free, any time."),
  ("Your move.", "The marked button is the best play."),
  ("\u2212$5,000", "bust"),
  ("+$7,500", "Blackjack \u2014 paid 3 to 2."),
  ("Push", "Both on 20."),
  ("\u2212$500", "dealer 21 \u00b7 you 19 \u00b7 hand two pushed on 18"),
  ("+$12,500", " \u00b7 ".join(["both blackjack \u2014 push"]*2)),
  ("\u2212$20,000", " \u00b7 ".join(["dealer blackjack"]*2)),
  ("+$2,500", " \u00b7 ".join(["blackjack, paid 3:2"]*2)),
]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={"width":374,"height":812})
        await pg.goto("file:///home/claude/repo/index.html")
        await pg.wait_for_timeout(500)
        await pg.evaluate("document.getElementById('bjScreen').classList.add('on')")
        box = await pg.evaluate("getComputedStyle(document.getElementById('bjres')).height")
        print("box height:", box)
        worst = 0
        for net, det in MSGS:
            h = await pg.evaluate("""([n,d])=>{
              document.getElementById('bjnet').textContent=n;
              document.getElementById('bjdet').textContent=d;
              const e=document.getElementById('bjres');
              return e.scrollHeight;}""", [net, det])
            worst = max(worst, h)
            flag = "  OVERFLOWS" if h > float(box[:-2]) else ""
            print(f"  {h:4d}px  {net[:14]:<15} {det[:60]}{flag}")
        print("tallest content:", worst, "px   box:", box)
        await b.close()
asyncio.run(main())
