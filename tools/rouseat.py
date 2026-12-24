# Does the roulette ball come to rest in the pocket that is paid, and does it
# move without a jump on the way there? Steps real spins at 60 frames a second.
from playwright.sync_api import sync_playwright
import pathlib
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); pg.goto('file://' + str(pathlib.Path('index.html').resolve())); pg.wait_for_timeout(400)
    r = pg.evaluate("""() => { bankEarn(1e6); showScreen('rou'); const T = Math.PI * 2, per = T / 37, m = x => ((x % T) + T) % T; let wrong = 0, jump = 0, rj = 0, seen = new Set();
      for (let n = 0; n < 300; n++) { rouPlace(ROU_OUTSIDE()[0]); rouSpinStart(); const want = rou.pocket; let a = rouBallA, q = rouBallR, g = 0;
        while (rou && g++ < 2000) { rouStep(16); jump = Math.max(jump, Math.abs(rouBallA - a)); rj = Math.max(rj, Math.abs(rouBallR - q)); a = rouBallA; q = rouBallR; }
        const got = ROU_WHEEL[Math.floor(m(rouBallA - rouAngle) / per)]; seen.add(got); if (got !== want || rouLast !== want) wrong++; }
      return { wrong, jump, rj, pockets: seen.size }; }""")
    print('300 spins, %d in the wrong pocket, %d pockets seen; biggest step %.2f rad, %.3f of the radius' % (r['wrong'], r['pockets'], r['jump'], r['rj'])); b.close()
