# SUPERSEDED by tools/setshapes.py -- run that instead.
#
# This measured PROTOTYPE shapes while the element set was being designed,
# and it still names shapes that were never built or have since been
# redrawn, so its numbers describe art that is not in the game. Kept
# only for the record of what was tried.
#
#   python3 tools/setshapes.py element
#
import sys
print(__doc__ or "", end="")
# The element set is the one with a real design problem: fire, water and air
# are all amorphous, and earth, metal and wood all want to be a solid lump. It
# was flagged weeks ago with nothing to check it against. Now there is.
from playwright.sync_api import sync_playwright
import pathlib, itertools
U='file://'+str(pathlib.Path('index.html').resolve())
SHAPES = """
const S = {
  flame:   (g,r)=>{g.moveTo(0,-r);g.bezierCurveTo(r*.75,-r*.3,r*.62,r*.5,0,r*.95);
            g.bezierCurveTo(-r*.62,r*.5,-r*.75,-r*.3,0,-r);},
  droplet: (g,r)=>{g.moveTo(0,-r);g.bezierCurveTo(r*.62,-r*.1,r*.78,r*.45,0,r*.92);
            g.bezierCurveTo(-r*.78,r*.45,-r*.62,-r*.1,0,-r);},
  swirl:   (g,r)=>{g.moveTo(-r,-r*.35);g.bezierCurveTo(-r*.2,-r,r*.95,-r*.75,r*.55,-r*.1);
            g.bezierCurveTo(r*.3,r*.3,-r*.3,r*.1,-r*.55,r*.35);
            g.bezierCurveTo(-r*.2,r*.95,r*.8,r*.8,r,r*.3);
            g.lineTo(r*.7,r*.62);g.bezierCurveTo(r*.1,r*1.0,-r*.95,r*.7,-r*.75,r*.1);
            g.bezierCurveTo(-r*.5,-r*.25,r*.1,-r*.05,r*.3,-r*.28);
            g.bezierCurveTo(r*.5,-r*.55,-r*.1,-r*.72,-r*.72,-r*.05);g.closePath();},
  cube:    (g,r)=>{g.moveTo(0,-r);g.lineTo(r*.88,-r*.5);g.lineTo(r*.88,r*.5);
            g.lineTo(0,r);g.lineTo(-r*.88,r*.5);g.lineTo(-r*.88,-r*.5);g.closePath();},
  crystal: (g,r)=>{g.moveTo(0,-r);g.lineTo(r*.55,-r*.35);g.lineTo(r*.42,r*.85);
            g.lineTo(-r*.42,r*.85);g.lineTo(-r*.55,-r*.35);g.closePath();},
  ingot:   (g,r)=>{g.moveTo(-r*.55,-r*.42);g.lineTo(r*.55,-r*.42);g.lineTo(r*.95,r*.42);
            g.lineTo(-r*.95,r*.42);g.closePath();},
  leaf:    (g,r)=>{g.moveTo(-r*.8,r*.55);g.bezierCurveTo(-r*.5,-r*.9,r*.5,-r*.9,r*.8,-r*.55);
            g.bezierCurveTo(r*.5,r*.9,-r*.5,r*.9,-r*.8,r*.55);g.closePath();},
  log:     (g,r)=>{g.ellipse(0,0,r*.95,r*.62,0,0,7);},
  wave:    (g,r)=>{g.moveTo(-r,-r*.1);g.bezierCurveTo(-r*.5,-r*.85,r*.5,r*.65,r,-r*.1);
            g.lineTo(r,r*.5);g.bezierCurveTo(r*.5,r*1.25,-r*.5,-r*.25,-r,r*.5);g.closePath();},
  mountain:(g,r)=>{g.moveTo(-r,r*.72);g.lineTo(-r*.3,-r*.35);g.lineTo(0,r*.05);
            g.lineTo(r*.45,-r*.85);g.lineTo(r,r*.72);g.closePath();},
};
"""
JS = SHAPES + """
(names) => {
  const N = 44, out = {};
  const edge = n => {
    const c = document.createElement('canvas'); c.width=c.height=N;
    const g = c.getContext('2d'); g.translate(N/2,N/2); g.fillStyle='#fff';
    g.beginPath(); S[n](g, N*0.46); g.fill('evenodd');
    const d = g.getImageData(0,0,N,N).data;
    const on=(x,y)=>x>=0&&y>=0&&x<N&&y<N&&d[(y*N+x)*4+3]>110;
    const pts=[]; for(let y=0;y<N;y++)for(let x=0;x<N;x++)
      if(on(x,y)&&!(on(x-1,y)&&on(x+1,y)&&on(x,y-1)&&on(x,y+1))) pts.push([x,y]);
    return pts;
  };
  const E={}; for(const n of names) E[n]=edge(n);
  const one=(A,B)=>{let s=0;for(const[ax,ay]of A){let b=1e9;
    for(const[bx,by]of B){const dx=ax-bx,dy=ay-by,q=dx*dx+dy*dy;if(q<b)b=q;}s+=Math.sqrt(b);}return s/A.length;};
  for(const a of names)for(const b of names){if(a>=b)continue;
    out[a+' / '+b]=(one(E[a],E[b])+one(E[b],E[a]))/2;}
  return out;
}
"""
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(); pg.goto(U); pg.wait_for_timeout(600)
    names=['flame','droplet','swirl','cube','crystal','ingot','leaf','log','wave','mountain']
    res=pg.evaluate(JS,names); b.close()

def report(title, picks):
    print('\n' + title)
    got = sorted(((' / '.join(sorted([a,c])), res[' / '.join(sorted([a,c]))])
                  for a,c in itertools.combinations(picks,2)), key=lambda kv: kv[1])
    for k,v in got[:4]:
        flag = '  <-- too close' if v < 1.6 else ('  <-- watch' if v < 2.1 else '  ok')
        print('   %-22s %4.2f px%s' % (k,v,flag))
    print('   set floor: %.2f px' % got[0][1])

print('ELEMENTS — outline distance at 44px, colour removed')
report('the obvious six (fire/water/air/earth/metal/wood):',
       ['flame','droplet','swirl','cube','ingot','leaf'])
report('swapping the droplet for a wave:',
       ['flame','wave','swirl','cube','ingot','leaf'])
report('and earth as a mountain instead of a cube:',
       ['flame','wave','swirl','mountain','ingot','leaf'])
report('crystal for earth, log-end for wood:',
       ['flame','wave','swirl','crystal','ingot','log'])
