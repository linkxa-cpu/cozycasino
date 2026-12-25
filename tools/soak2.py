# The same for the Big Pusher and poker. python3 tools/soak2.py
import time,random,json
from playwright.sync_api import sync_playwright
U='http://localhost:8799/'; T=str(int(time.time()))[-5:]; random.seed(7)
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]; paid={'Ann':{},'Bob':{}}
    def dev(n):
        g=b.new_context(viewport={'width':390,'height':690},has_touch=True,is_mobile=True).new_page(); g.on('pageerror',lambda e:errs.append(n+': '+str(e)[:300]))
        def fr(f):
            try: m=json.loads(f)
            except Exception: return
            if m.get('t')=='paid': paid[n][m['rid']]=m['win']
            if m.get('t')=='state' and m.get('game')=='push':
                for r,w in m['owed'].items(): paid[n][r]=w
        g.on('websocket',lambda w:w.on('framereceived',fr)); g.goto(U); g.wait_for_timeout(700)
        g.evaluate("BANK.wallet=100000;BANK.earned=100000;bankSave();syncBar()"); g.fill('#netname',n+T); g.fill('#netpass','longenough1'); g.click('#hello .main'); g.wait_for_selector('#hello .netcode',timeout=20000); g.click('text=I have it'); g.wait_for_timeout(300); return g
    A,B=dev('Ann'),dev('Bob')
    for g in (A,B): g.click('#bigpush'); g.wait_for_timeout(600)
    end=time.time()+110; ops={}
    while time.time()<end:
        for g in (A,B):
            r=random.random(); op='tap'
            if r<.02: op='reload'; g.reload(); g.wait_for_timeout(700); g.evaluate("bpGo()")
            elif r<.05: op='drop'; g.evaluate("bp&&bp.ws.close()")
            elif r<.08: op='looks'; g.evaluate("showScreen('looks')"); g.wait_for_timeout(random.choice([60,900])); g.evaluate("goBack()")
            elif r<.6: g.evaluate("r=>{if(bp&&pcab&&(bpMine()||bp.line.indexOf(bp.you)<0)){pcabAimX=60+r*480;bpFire()}}",random.random())
            ops[op]=ops.get(op,0)+1
        A.wait_for_timeout(230)
    A.wait_for_timeout(6000)
    for g in (A,B): g.evaluate("showScreen('floor')"); g.wait_for_timeout(300); g.evaluate("bpGo()"); g.wait_for_timeout(1500)
    for n,g in (('Ann',A),('Bob',B)): got=g.evaluate("BANK.wallet")-100000; want=sum(paid[n].values()); print('Big Pusher',n,'wallet +',got,'told',want,len(paid[n]),'wins','OK' if got==want else '*** WRONG ***')
    print('  decks',[g.evaluate("[pcab.coins.length,bp.turn&&bp.turn.left,bp.line.length]") for g in (A,B)],ops)
    # poker: chips on the table and in both wallets always come to the same
    code=A.evaluate("netCall('POST','live/new',{game:'poker',open:false}).then(r=>r.code)"); w0=[g.evaluate("BANK.wallet") for g in (A,B)]
    for g in (A,B): g.evaluate("c=>lvSit(c)",code); g.wait_for_timeout(500)
    end=time.time()+130; ops={}
    while time.time()<end:
        for g in (A,B):
            r=random.random(); op='play'
            if r<.015: op='reload'; g.reload(); g.wait_for_timeout(700); g.evaluate("c=>lvSit(c)",code)
            elif r<.035: op='drop'; g.evaluate("lv&&lv.ws&&lv.ws.close()")
            elif r<.045: op='looks'; g.evaluate("showScreen('looks')"); g.wait_for_timeout(600); g.evaluate("goBack()")
            else: g.evaluate("()=>{if(!lv||screenNow!=='table')return;const q=[...document.querySelectorAll('#lvrow button')].filter(e=>!e.disabled&&!(/Leave|Sit out/.test(e.textContent)&&Math.random()<.93));if(q.length)q[Math.floor(Math.random()*q.length)].click()}")
            ops[op]=ops.get(op,0)+1
        A.wait_for_timeout(200)
    for _ in range(100):
        A.wait_for_timeout(1000)
        for g in (A,B): g.evaluate("()=>{if(!lv)return;if(pkIn()){const h=pkV().hand;if(h&&h.may)lvSend({t:'act',a:'F'})}else if(pkMine())lvSend({t:'out'})}")
        if all(g.evaluate("lvOwing.length===0&&!pkMine()") for g in (A,B)): break
    d=[g.evaluate("BANK.wallet")-w for g,w in zip((A,B),w0)]; print('poker moved',d,'dealer',-(sum(d)),ops,'owed',[g.evaluate("lvOwing.length") for g in (A,B)])
    print('page errors',list(dict.fromkeys(errs))[:8]); b.close()
