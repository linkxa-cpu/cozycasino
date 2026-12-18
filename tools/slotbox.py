import asyncio
from playwright.async_api import async_playwright
MSGS=[("Place a stake and spin.","Stake is per spin. The lines you light split it between them."),
      ("\u2212$5,000","Staked $5,000 across 5 lines \u2014 $1,000 a line."),
      ("+$2,500","Two lines paid. Cherries on the middle row, and a bar pair below it."),
      ("\u2212$4,100","Returned $900 of a $5,000 stake \u2014 that is a loss, not a win."),
      ("+$250,000","777 on a lit line \u2014 the jackpot, paid at 500 times the line stake.")]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={"width":374,"height":844})
        await pg.goto("file:///home/claude/repo/index.html"); await pg.wait_for_timeout(500)
        await pg.evaluate("document.getElementById('slotScreen').classList.add('on')")
        box=await pg.evaluate("getComputedStyle(document.getElementById('slotres')).height")
        print("box:",box)
        for n,d in MSGS:
            h=await pg.evaluate("""([n,d])=>{document.getElementById('slotnet').textContent=n;
              document.getElementById('slotdet').textContent=d;
              return document.getElementById('slotres').scrollHeight;}""",[n,d])
            print(f"  {h:4d}px  {n[:12]:<13} {d[:52]}" + ("  OVERFLOWS" if h>float(box[:-2]) else ""))
        print("lines row rows:", await pg.evaluate("""()=>{const bs=[...document.getElementById('slotlines').children];
          return [...new Set(bs.map(b=>Math.round(b.getBoundingClientRect().top)))].length;}"""))
        await b.close()
asyncio.run(main())
