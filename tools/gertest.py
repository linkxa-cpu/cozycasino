# SUPERSEDED by tools/setshapes.py -- run that instead.
#
# This measured PROTOTYPE shapes while the german set was being designed,
# and it still names shapes that were never built or have since been
# redrawn, so its numbers describe art that is not in the game. Kept
# only for the record of what was tried.
#
#   python3 tools/setshapes.py german
#
import sys
print(__doc__ or "", end="")
# The German/Swiss suits, measured before any detail is drawn. This is the set
# the plan said could not be checked in advance; it can, by testing the bare
# silhouettes first and only then deciding what to draw.
from playwright.sync_api import sync_playwright
import pathlib, itertools
U='file://'+str(pathlib.Path('index.html').resolve())
SHAPES = """
const S = {
  leaf:    (g,r)=>{g.moveTo(0,-r);g.bezierCurveTo(r*.62,-r*.25,r*.5,r*.5,0,r*.9);
            g.bezierCurveTo(-r*.5,r*.5,-r*.62,-r*.25,0,-r);},
  acorn:   (g,r)=>{g.moveTo(-r*.52,-r*.34);g.lineTo(r*.52,-r*.34);
            g.bezierCurveTo(r*.58,r*.45,r*.2,r*.95,0,r*.95);
            g.bezierCurveTo(-r*.2,r*.95,-r*.58,r*.45,-r*.52,-r*.34);g.closePath();
            g.moveTo(-r*.62,-r*.34);g.bezierCurveTo(-r*.62,-r*.86,r*.62,-r*.86,r*.62,-r*.34);g.closePath();},
  rose:    (g,r)=>{for(let k=0;k<6;k++){const t=-Math.PI/2+k*Math.PI/3;
            g.moveTo(0,0);g.arc(Math.cos(t)*r*.5,Math.sin(t)*r*.5,r*.42,0,7);}},
  heart:   (g,r)=>{g.moveTo(0,r*.92);g.bezierCurveTo(-r*1.15,r*.1,-r*.62,-r*.92,0,-r*.3);
            g.bezierCurveTo(r*.62,-r*.92,r*1.15,r*.1,0,r*.92);},
  bell:    (g,r)=>{g.moveTo(-r*.82,r*.52);g.bezierCurveTo(-r*.68,-r*.4,-r*.34,-r*.82,0,-r*.82);
            g.bezierCurveTo(r*.34,-r*.82,r*.68,-r*.4,r*.82,r*.52);g.closePath();
            g.moveTo(0,r*.52);g.arc(0,r*.66,r*.2,0,7);},
  shield:  (g,r)=>{g.moveTo(-r*.72,-r*.8);g.lineTo(r*.72,-r*.8);g.lineTo(r*.72,r*.05);
            g.bezierCurveTo(r*.72,r*.62,r*.3,r*.88,0,r*.95);
            g.bezierCurveTo(-r*.3,r*.88,-r*.72,r*.62,-r*.72,r*.05);g.closePath();},
  bellflat:(g,r)=>{g.arc(0,r*.05,r*.72,0,7);g.moveTo(-r*.2,-r*.66);
            g.rect(-r*.2,-r*.9,r*.4,r*.28);},
  rosette: (g,r)=>{for(let k=0;k<8;k++){const t=k*Math.PI/4;
            g.moveTo(0,0);g.ellipse(Math.cos(t)*r*.48,Math.sin(t)*r*.48,r*.34,r*.2,t,0,7);}},
};
"""
JS = SHAPES + """
(names) => {
  const N=44,out={};
  const edge=n=>{const c=document.createElement('canvas');c.width=c.height=N;
    const g=c.getContext('2d');g.translate(N/2,N/2);g.fillStyle='#fff';
    g.beginPath();S[n](g,N*0.46);g.fill('evenodd');
    const d=g.getImageData(0,0,N,N).data;
    const on=(x,y)=>x>=0&&y>=0&&x<N&&y<N&&d[(y*N+x)*4+3]>110;
    const p=[];for(let y=0;y<N;y++)for(let x=0;x<N;x++)
      if(on(x,y)&&!(on(x-1,y)&&on(x+1,y)&&on(x,y-1)&&on(x,y+1)))p.push([x,y]);return p;};
  const E={};for(const n of names)E[n]=edge(n);
  const one=(A,B)=>{let s=0;for(const[ax,ay]of A){let b=1e9;
    for(const[bx,by]of B){const dx=ax-bx,dy=ay-by,q=dx*dx+dy*dy;if(q<b)b=q;}s+=Math.sqrt(b);}return s/A.length;};
  for(const a of names)for(const b of names){if(a>=b)continue;
    out[a+' / '+b]=(one(E[a],E[b])+one(E[b],E[a]))/2;}
  return out;
}
"""
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page();pg.goto(U);pg.wait_for_timeout(600)
    names=['leaf','acorn','rose','heart','bell','shield','bellflat','rosette']
    res=pg.evaluate(JS,names);b.close()

def report(title, picks):
    print('\n'+title)
    got=sorted(((' / '.join(sorted([a,c])),res[' / '.join(sorted([a,c]))])
                for a,c in itertools.combinations(picks,2)),key=lambda kv:kv[1])
    for k,v in got[:5]:
        f='  <-- too close' if v<1.6 else ('  <-- watch' if v<2.1 else '  ok')
        print('   %-22s %4.2f px%s'%(k,v,f))
    print('   set floor: %.2f px'%got[0][1])

print('GERMAN / SWISS — outline distance at 44px')
report('the traditional six:', ['leaf','acorn','rose','heart','bell','shield'])
report('a flatter, rounder bell:', ['leaf','acorn','rose','heart','bellflat','shield'])
report('a wider rosette for the rose:', ['leaf','acorn','rosette','heart','bell','shield'])
