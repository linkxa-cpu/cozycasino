from playwright.sync_api import sync_playwright
import pathlib, sys
U='file://'+str(pathlib.Path('index.html').resolve())
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':500,'height':400})
    pg.goto(U); pg.wait_for_timeout(800)
    res = pg.evaluate("""() => {
      const S=200, c=document.createElement('canvas'); c.width=c.height=S;
      const g=c.getContext('2d'); const out=[];
      for (const set of Object.keys(SYMBOLSETS)) {
        theme.symbols=set;
        for (let s=0;s<CFG.SYMS;s++){
          g.clearRect(0,0,S,S);
          drawSymbol(g,s,S/2,S/2,S*0.78);
          const d=g.getImageData(0,0,S,S).data;
          let x0=S,x1=-1,y0=S,y1=-1;
          for(let y=0;y<S;y++) for(let x=0;x<S;x++){
            if(d[(y*S+x)*4+3]>40){ if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; }
          }
          out.push({set,s,name:symName(s),w:x1-x0+1,h:y1-y0+1});
        }
      }
      theme.symbols='classic';
      return out;
    }""")
    b.close()
    # derive the set list rather than hardcode it: a fifth set was silently
    # left unmeasured, the same way the contrast sweep missed the fifth palette
    for setname in sorted({r['set'] for r in res}):
        rows=[r for r in res if r['set']==setname]
        avgw = sum(r['w'] for r in rows)/len(rows)
        print(setname)
        for r in rows:
            flag = '  <-- widest' if r['w']==max(x['w'] for x in rows) else ''
            print('   %-14s %3dw x %3dh   (%.0f%% of this set\'s average width)%s' % (r['name'], r['w'], r['h'], 100*r['w']/avgw, flag))
