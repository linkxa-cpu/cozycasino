from playwright.sync_api import sync_playwright
import pathlib, json
U='file://'+str(pathlib.Path('index.html').resolve())
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':500,'height':400})
    pg.goto(U); pg.wait_for_timeout(800)
    res = pg.evaluate("""() => {
      // read from PALETTES rather than a hardcoded list: a fifth palette used to
      // mean this sweep silently kept testing only the first four
      const BG = Object.fromEntries(Object.entries(PALETTES).map(([k,v]) => [k, v.table]));
      const hex = h => [1,3,5].map(i => parseInt(h.substr(i,2),16));
      const lum = c => { const v=c.map(x=>{x/=255; return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4);});
                         return .2126*v[0]+.7152*v[1]+.0722*v[2]; };
      const ratio=(a,b)=>{const l1=lum(a),l2=lum(b),hi=Math.max(l1,l2),lo=Math.min(l1,l2);return (hi+.05)/(lo+.05);};
      const S=88, c=document.createElement('canvas'); c.width=c.height=S;
      const g=c.getContext('2d');
      const out=[];
      for (const set of Object.keys(SYMBOLSETS)) {
        theme.symbols=set;
        for (let s=0;s<CFG.SYMS;s++) {
          for (const [pal,bg] of Object.entries(BG)) {
            const bgc=hex(bg);
            g.fillStyle=bg; g.fillRect(0,0,S,S);
            drawSymbol(g,s,S/2,S/2,S*0.78);
            const d=g.getImageData(0,0,S,S).data;
            let best=1, lit=0;
            for(let i=0;i<d.length;i+=4){
              const px=[d[i],d[i+1],d[i+2]];
              if (px[0]===bgc[0]&&px[1]===bgc[1]&&px[2]===bgc[2]) continue;
              const r=ratio(px,bgc);
              if(r>=3) lit++;
              if(r>best) best=r;
            }
            out.push({set, s, pal, best:+best.toFixed(2), lit});
          }
        }
      }
      theme.symbols='classic';
      return out;
    }""")
    b.close()
# A symbol is legible if some meaningful area of it clears 3:1 against the
# TABLE -- the playfield it is drawn on. Not the felt: the felt is the room
# behind the table, and no symbol is ever drawn on it. This said 'felt' for
# a long time and sent one palette fix to the wrong colour.
bad = [r for r in res if r['best'] < 3.0 or r['lit'] < 120]
print('symbol/palette pairs measured:', len(res))
print('WCAG 1.4.11 non-text contrast, best pixel vs the TABLE, and px clearing 3:1')
print('failures (best < 3.0 or fewer than 120 px clearing 3:1):', len(bad))
for r in bad: print('   ', r)
worst = sorted(res, key=lambda r: r['best'])[:6]
print('\nsix tightest:')
for r in worst: print('   %-8s idx %d  on %-9s best %5.2f:1   %4d px clear 3:1' % (r['set'],r['s'],r['pal'],r['best'],r['lit']))
