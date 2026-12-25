# Two players tap at random, leave, reload and lose their signal; a third counts what everyone should have.
#   python3 tools/soak.py SEED SECONDS roulette,race,keno,blackjack,bingo   (needs the site and the tables on :8799)
import time,random,sys
from playwright.sync_api import sync_playwright
U='http://localhost:8799/'; T=str(int(time.time()))[-5:]; SEED=int(sys.argv[1]); random.seed(SEED); SECS=int(sys.argv[2]); GAMES=sys.argv[3].split(',')
with sync_playwright() as p:
    b=p.chromium.launch(); errs=[]
    def dev(n):
        g=b.new_context(viewport={'width':390,'height':690},has_touch=True,is_mobile=True).new_page(); g.on('pageerror',lambda e:errs.append(n+': '+str(e)[:300])); g.goto(U); g.wait_for_timeout(700)
        g.evaluate("BANK.wallet=100000;BANK.earned=100000;bankSave();syncBar()"); g.fill('#netname',n+T); g.fill('#netpass','longenough1'); g.click('#hello .main'); g.wait_for_selector('#hello .netcode',timeout=20000); g.click('text=I have it'); g.wait_for_timeout(300); return g
    A,B,O=dev('Ann'),dev('Bob'),dev('Obs'); ids={}
    for game in GAMES:
        code=O.evaluate("g=>netCall('POST','live/new',{game:g,open:false}).then(r=>r.code)",game)
        O.evaluate("""c=>{window.tally={};window.nm={};window.rounds=0;const w=window.W=new WebSocket(location.origin.replace('http','ws')+'/api/live/ws?code='+c);w.onmessage=e=>{const m=JSON.parse(e.data);if(m.t==='state')w.send('{"t":"watch"}');if(m.t==='end'){rounds++;for(const r of m.res){tally[r.name]=(tally[r.name]||0)+r.win-r.cost;}}}}""",code)
        O.wait_for_timeout(500); start={}
        for n,g in (('Ann',A),('Bob',B)): start[n]=g.evaluate("BANK.wallet+rouStaked()"); g.evaluate("c=>lvSit(c)",code)
        end=time.time()+SECS; ops={}
        while time.time()<end:
            for n,g in (('Ann',A),('Bob',B)):
                r=random.random(); op='play'
                try:
                    if r<.03: op='reload'; g.reload(); g.wait_for_timeout(700); g.evaluate("c=>lvSit(c)",code)
                    elif r<.07: op='drop'; g.evaluate("lv&&lv.ws&&lv.ws.close()")
                    elif r<.11: op='looks'; g.evaluate("showScreen('people');showScreen('looks')"); g.wait_for_timeout(random.choice([50,900])); g.evaluate("goBack()")
                    elif r<.13: op='floor'; g.evaluate("showScreen('floor')"); g.wait_for_timeout(random.choice([50,1500])); g.evaluate("c=>lvSit(c)",code)
                    else:
                        g.evaluate("""r=>{if(!lv||lv.over)return;const R=n=>Math.floor(Math.random()*n),hit=s=>{const q=[...document.querySelectorAll(s)].filter(e=>!e.disabled&&e.offsetWidth);if(q.length)q[R(q.length)].click()};
                          if(lv.cab==='rou'){if(Math.random()<.6){const e=[...document.querySelectorAll('#roufelt button')].filter(e=>e.offsetWidth);const x=e[R(e.length)];if(x)x.click()}else if(Math.random()<.15)hit('#rouundo');else hit('#rouspin')}
                          else if(lv.cab==='race'){hit('#rcpicks button');if(Math.random()<.5)hit('#rcmain')}
                          else if(lv.cab==='keno'){if(ken.picks.length<3)hit('#kenquick');if(Math.random()<.5)hit('#kenmain')}
                          else if(screenNow==='table'){const q=[...document.querySelectorAll('#lvrow button')].filter(e=>!e.disabled&&!/tables|Watch/.test(e.textContent));if(q.length)q[R(q.length)].click()}}""",r)
                except Exception as e: errs.append(n+' '+op+' '+str(e)[:150])
                ops[op]=ops.get(op,0)+1
            A.wait_for_timeout(200)
        # stop: everything still out is played or handed back
        for n,g in (('Ann',A),('Bob',B)): g.evaluate("c=>lvSit(c)",code)
        for _ in range(45):
            A.wait_for_timeout(1000)
            for g in (A,B): g.evaluate("""()=>{if(!lv)return;if(lv.phase==='open'&&lvMe().in)lvSend({t:'watch'});const me=lvMe();if(lv.phase==='play'&&me.hands)lvSend({t:'act',a:'S'});else if(lv.phase==='open'&&!me.in&&!me.watch)lvSend({t:'watch'})}""")
            if all(g.evaluate("lvOwing.length===0&&!!lv&&lv.phase==='open'&&!rou&&!lv.aside") for g in (A,B)): break
        tal=O.evaluate("[tally,rounds]")
        for n,g in (('Ann',A),('Bob',B)):
            got=g.evaluate("BANK.wallet+rouStaked()")-start[n]; want=tal[0].get(n+T,0); print(game,n,'rounds',tal[1],'wallet moved',got,'the table says',want,'OK' if got==want else '*** WRONG ***','owed',g.evaluate("lvOwing.length"))
        print('  did',ops); O.evaluate("W.close()")
        for g in (A,B): g.evaluate("showScreen('floor')")
    print('page errors',list(dict.fromkeys(errs))[:8]); b.close()
