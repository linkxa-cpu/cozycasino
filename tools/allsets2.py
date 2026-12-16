from playwright.sync_api import sync_playwright
import pathlib
U='file://'+str(pathlib.Path('index.html').resolve())
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1300,'height':900}, device_scale_factor=2)
    pg.on('pageerror', lambda e: errs.append(str(e)[:140]))
    pg.goto(U); pg.wait_for_timeout(900)
    pg.evaluate("""() => {
      const sets=['rainbow','element'];
      const c=document.createElement('canvas'); c.id='sheet';
      const CW=190, RH=250;
      c.width=170+6*CW; c.height=40+sets.length*RH;
      c.style.cssText='position:fixed;left:0;top:0;z-index:9999';
      document.body.appendChild(c);
      const g=c.getContext('2d');
      g.fillStyle='#303438'; g.fillRect(0,0,c.width,c.height);   // on the new greyscale room
      sets.forEach((s,r)=>{
        theme.symbols=s;
        const y=40+r*RH+RH/2;
        g.textAlign='right'; g.fillStyle='#f0d98a'; g.font='700 19px system-ui';
        g.fillText(SYMBOLSETS[s].name, 150, y-40);
        for(let i=0;i<6;i++){
          const x=170+i*CW+CW/2;
          drawSymbol(g,i,x,y-40,150);
          drawSymbol(g,i,x,y+70,44);
          g.textAlign='center'; g.fillStyle='#cfe3d8'; g.font='600 15px system-ui';
          g.fillText(SYMBOLSETS[s].names[i], x, y+115);
        }
      });
      theme.symbols='classic';
    }""")
    pg.wait_for_timeout(500)
    pg.locator('#sheet').screenshot(path='new-sets.png')
    b.close()
print('errors:', errs or 'none')
