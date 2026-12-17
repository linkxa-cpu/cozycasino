# What colour should a card face be, for each set?
#
# Every contrast figure so far was measured against a dark felt table. A card
# face is a new surface, and the pale symbols -- the gold bell, the lit wand
# tips, the yellow triangle -- were chosen to glow against something dark.
#
# J's call is a face colour per set plus an outline to define the card against
# the table. So: sweep candidate faces per set, keep the ones where all SIX of
# that set's symbols clear 3:1, and prefer faces that read as a card.
from playwright.sync_api import sync_playwright
import pathlib
U='file://'+str(pathlib.Path('index.html').resolve())

# candidates, light to dark: parchment, bone, warm grey, slate, charcoal, ink
CANDS = ['#f4efe2','#ece7da','#dcd6c6','#c8c2b2','#9ea79f','#6f7a75',
         '#4a5250','#343b3a','#232827','#15191a']

with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':500,'height':400})
    pg.goto(U); pg.wait_for_timeout(800)
    res = pg.evaluate("""(CANDS) => {
      const hex = h => [1,3,5].map(i => parseInt(h.substr(i,2),16));
      const lum = c => { const v=c.map(x=>{x/=255; return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4);});
                         return .2126*v[0]+.7152*v[1]+.0722*v[2]; };
      const ratio=(a,b)=>{const l1=lum(a),l2=lum(b),hi=Math.max(l1,l2),lo=Math.min(l1,l2);return (hi+.05)/(lo+.05);};
      const S=88, c=document.createElement('canvas'); c.width=c.height=S;
      const g=c.getContext('2d');
      const out={};
      for (const set of Object.keys(SYMBOLSETS)) {
        theme.symbols=set;
        out[set]={};
        for (const face of CANDS) {
          const bgc=hex(face);
          let worst=99, worstSym=-1, worstArea=1e9;
          for (let s=0;s<CFG.SYMS;s++) {
            g.fillStyle=face; g.fillRect(0,0,S,S);
            drawSymbol(g,s,S/2,S/2,S*0.78);
            const d=g.getImageData(0,0,S,S).data;
            let best=1, lit=0;
            for(let i=0;i<d.length;i+=4){
              const px=[d[i],d[i+1],d[i+2]];
              if (px[0]===bgc[0]&&px[1]===bgc[1]&&px[2]===bgc[2]) continue;
              const r=ratio(px,bgc);
              if (r>=3) lit++;
              if (r>best) best=r;
            }
            if (best<worst) { worst=best; worstSym=s; }
            if (lit<worstArea) worstArea=lit;
          }
          out[set][face]={worst:worst, sym:worstSym, area:worstArea};
        }
      }
      return out;
    }""", CANDS)
    b.close()

print('\nCARD FACE PER SET  (worst of the set\u2019s six symbols, on an 88px swatch)')
print('  need 3:1 or better, and 120px of it clearing\n')
hdr = '  ' + 'set'.ljust(10)
for f in CANDS: hdr += f[1:4].rjust(7)
print(hdr)
best = {}
for s, row in res.items():
    line = '  ' + s.ljust(10)
    for f in CANDS:
        v = row[f]
        ok = v['worst'] >= 3 and v['area'] >= 120
        line += (('%.1f' % v['worst']) + ('' if ok else '!')).rjust(7)
        if ok and s not in best: best[s] = f
    print(line)
print('\n  ! = fails 3:1 or has too little of the symbol clearing it')
print('\n  lightest face that works for each set:')
for s in res:
    print('    ' + s.ljust(10) + (best.get(s) or 'NONE of the candidates'))
