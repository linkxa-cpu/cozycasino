# The real contrast of the numeral against what is actually behind it, measured
# from rendered pixels rather than from the gradient's extremes -- the glyph
# sits in the disc's light centre, so comparing it to the dark outer edge
# overstates the problem. This renders the 7, finds the numeral pixels, and
# compares each to the disc colour immediately around it.
from playwright.sync_api import sync_playwright
import pathlib
U='file://'+str(pathlib.Path('index.html').resolve())
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':600,'height':400})
    pg.goto(U); pg.wait_for_timeout(800)
    res = pg.evaluate("""() => {
      const lum=c=>{const v=c.map(x=>{x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4);});
                    return .2126*v[0]+.7152*v[1]+.0722*v[2];};
      const ratio=(a,b)=>{const l1=lum(a),l2=lum(b);return (Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);};
      const S=220, c=document.createElement('canvas'); c.width=c.height=S;
      const g=c.getContext('2d'); const out=[];
      for (const set of Object.keys(SYMBOLSETS)) {
        theme.symbols=set;
        for (const kind of ['seven','triple7']) {
          g.clearRect(0,0,S,S);
          drawSpecial(g,kind,S/2,S/2,S*0.8);
          const d=g.getImageData(0,0,S,S).data;
          const num=SPECIALMAT[set].numeral;
          const nrgb=[1,3,5].map(i=>parseInt(num.substr(i,2),16));
          // numeral pixels: those close to the numeral colour
          let worst=99, n=0;
          for(let y=2;y<S-2;y++) for(let x=2;x<S-2;x++){
            const i=(y*S+x)*4; if(d[i+3]<200) continue;
            const px=[d[i],d[i+1],d[i+2]];
            const near=Math.abs(px[0]-nrgb[0])+Math.abs(px[1]-nrgb[1])+Math.abs(px[2]-nrgb[2]);
            if(near>40) continue;
            n++;
            // the disc colour a short way out from this pixel, in four directions
            for(const [dx,dy] of [[7,0],[-7,0],[0,7],[0,-7]]){
              const j=((y+dy)*S+(x+dx))*4; if(d[j+3]<200) continue;
              const bg=[d[j],d[j+1],d[j+2]];
              const nb=Math.abs(bg[0]-nrgb[0])+Math.abs(bg[1]-nrgb[1])+Math.abs(bg[2]-nrgb[2]);
              if(nb<=40) continue;                      // still numeral, not background
              const r=ratio(px,bg); if(r<worst) worst=r;
            }
          }
          out.push({set,kind,px:n,worst:+worst.toFixed(2)});
        }
      }
      theme.symbols='classic';
      return out;
    }""")
    b.close()
print('%-16s %-9s %8s  %s' % ('set','glyph','pixels','worst contrast vs the disc behind it'))
for r in res:
    flag = 'OK' if r['worst']>=4.5 else ('thin' if r['worst']>=3 else 'FAILS')
    print('%-16s %-9s %8d  %5.2f:1  %s' % (r['set'],r['kind'],r['px'],r['worst'],flag))
