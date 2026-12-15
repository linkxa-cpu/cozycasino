from playwright.sync_api import sync_playwright
import pathlib
U='file://'+str(pathlib.Path('index.html').resolve())
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1000,'height':800}, device_scale_factor=2)
    pg.on('pageerror', lambda e: errs.append(str(e)[:140]))
    pg.goto(U); pg.wait_for_timeout(900)
    pg.evaluate("""() => {
      const sets=Object.keys(SYMBOLSETS), kinds=['bar1','bar2','bar3','bomb','seven','triple7'];
      const c=document.createElement('canvas'); c.id='sheet';
      const CW=150, RH=150;
      c.width=200+kinds.length*CW; c.height=70+sets.length*RH;
      c.style.cssText='position:fixed;left:0;top:0;z-index:9999';
      document.body.appendChild(c);
      const g=c.getContext('2d');
      g.fillStyle='#0d1412'; g.fillRect(0,0,c.width,c.height);
      g.font='700 19px system-ui'; g.fillStyle='#eef3f1'; g.textAlign='center';
      kinds.forEach((k,i)=>g.fillText(k, 200+i*CW+CW/2, 40));
      sets.forEach((s,r)=>{
        theme.symbols=s;
        g.textAlign='right'; g.fillStyle='#c9a44c'; g.font='700 18px system-ui';
        g.fillText(SYMBOLSETS[s].name, 180, 70+r*RH+RH/2);
        g.fillStyle='#92a8a4'; g.font='400 13px system-ui';
        g.fillText(SPECIALMAT[s].font.split(',')[0], 180, 70+r*RH+RH/2+22);
        kinds.forEach((k,i)=>{
          const x=200+i*CW+CW/2, y=70+r*RH+RH/2;
          g.save(); g.fillStyle='#143a3c';
          g.fillRect(x-62,y-62,124,124); g.restore();
          drawSpecial(g,k,x,y,100);
        });
      });
      theme.symbols='classic';
    }""")
    pg.wait_for_timeout(400)
    pg.locator('#sheet').screenshot(path='spec-sheet.png')
    b.close()
print('errors:', errs or 'none')
