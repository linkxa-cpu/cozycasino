# SUPERSEDED by tools/setshapes.py -- run that instead.
#
# This measured PROTOTYPE shapes while the rainbow set was being designed,
# and it still names shapes that were never built or have since been
# redrawn, so its numbers describe art that is not in the game. Kept
# only for the record of what was tried.
#
#   python3 tools/setshapes.py rainbow
#
import sys
print(__doc__ or "", end="")
# How alike are two symbols with the colour taken away? Every set in this game
# is meant to be told apart by silhouette first, and the rainbow set is the one
# whose premise fights that -- so the shapes have to carry it alone. This fills
# each candidate at the size a cell actually gets on a phone, then compares the
# masks: intersection over union, after centring, so only the OUTLINE counts.
from playwright.sync_api import sync_playwright
import pathlib, itertools, json
U='file://'+str(pathlib.Path('index.html').resolve())

SHAPES = """
const S = {
  circle:  (g,r)=>{g.arc(0,0,r,0,7);},
  oval:    (g,r)=>{g.ellipse(0,0,r,r*0.62,0,0,7);},
  square:  (g,r)=>{g.rect(-r*0.86,-r*0.86,r*1.72,r*1.72);},
  diamond: (g,r)=>{g.moveTo(0,-r);g.lineTo(r,0);g.lineTo(0,r);g.lineTo(-r,0);g.closePath();},
  triangle:(g,r)=>{g.moveTo(0,-r);g.lineTo(r*0.93,r*0.72);g.lineTo(-r*0.93,r*0.72);g.closePath();},
  cross:   (g,r)=>{const a=r*0.34,b=r*0.98;
            g.moveTo(-a,-b);g.lineTo(a,-b);g.lineTo(a,-a);g.lineTo(b,-a);g.lineTo(b,a);
            g.lineTo(a,a);g.lineTo(a,b);g.lineTo(-a,b);g.lineTo(-a,a);g.lineTo(-b,a);
            g.lineTo(-b,-a);g.lineTo(-a,-a);g.closePath();},
  star:    (g,r)=>{for(let k=0;k<10;k++){const t=-Math.PI/2+k*Math.PI/5,q=(k%2?r*0.45:r);
            k?g.lineTo(Math.cos(t)*q,Math.sin(t)*q):g.moveTo(Math.cos(t)*q,Math.sin(t)*q);}g.closePath();},
  ring:    (g,r)=>{g.arc(0,0,r,0,7);g.arc(0,0,r*0.52,0,7,true);},
  hexagon: (g,r)=>{for(let k=0;k<6;k++){const t=-Math.PI/2+k*Math.PI/3;
            k?g.lineTo(Math.cos(t)*r,Math.sin(t)*r):g.moveTo(Math.cos(t)*r,Math.sin(t)*r);}g.closePath();},
};
"""
JS = SHAPES + """
(names) => {
  // Compare OUTLINES, not fills. Filled-area overlap says a circle and a
  // square are 83% alike, which is true of their areas and false of how they
  // look -- a solid blob is mostly like any other solid blob of the same size.
  // What the eye reads is the boundary, so this measures the average distance
  // from each point on one outline to the nearest point on the other
  // (symmetric chamfer distance, in pixels at the size a cell really gets).
  const N = 44, out = {};
  const edge = n => {
    const c = document.createElement('canvas'); c.width=c.height=N;
    const g = c.getContext('2d');
    g.translate(N/2, N/2); g.fillStyle='#fff'; g.beginPath();
    S[n](g, N*0.46); g.fill('evenodd');
    const d = g.getImageData(0,0,N,N).data;
    const on = (x,y) => x>=0 && y>=0 && x<N && y<N && d[(y*N+x)*4+3] > 110;
    const pts = [];
    for (let y=0;y<N;y++) for (let x=0;x<N;x++)
      if (on(x,y) && !(on(x-1,y)&&on(x+1,y)&&on(x,y-1)&&on(x,y+1))) pts.push([x,y]);
    return pts;
  };
  const E = {}; for (const n of names) E[n] = edge(n);
  const oneWay = (A,B) => {
    let sum = 0;
    for (const [ax,ay] of A) {
      let best = 1e9;
      for (const [bx,by] of B) { const dx=ax-bx, dy=ay-by, q=dx*dx+dy*dy; if (q<best) best=q; }
      sum += Math.sqrt(best);
    }
    return sum / A.length;
  };
  for (const a of names) for (const b of names) {
    if (a >= b) continue;
    out[a+' / '+b] = (oneWay(E[a],E[b]) + oneWay(E[b],E[a])) / 2;
  }
  return out;
}
"""
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page()
    pg.goto(U); pg.wait_for_timeout(600)
    names = ['circle','oval','square','diamond','triangle','cross','star','ring','hexagon']
    res = pg.evaluate(JS, names)
    b.close()

pairs = sorted(res.items(), key=lambda kv: kv[1])
print('Outline distance at 44px, colour removed. Lower = harder to tell apart.')
print('(average pixels between the two outlines, both directions)\n')
print('  closest pairs among everything tested:')
for k,v in pairs[:8]:
    flag = '  <-- too close' if v < 1.6 else ('  <-- watch' if v < 2.1 else '')
    print('   %-22s %4.2f px%s' % (k, v, flag))
six = ['circle','square','triangle','diamond','cross','oval']
print("\n  J's six, every pair:")
got = sorted(((' / '.join(sorted([a,c])), res[' / '.join(sorted([a,c]))])
              for a,c in itertools.combinations(six,2)), key=lambda kv: kv[1])
for k,v in got:
    flag = '  <-- too close' if v < 1.6 else ('  <-- watch' if v < 2.1 else '  ok')
    print('   %-22s %4.2f px%s' % (k, v, flag))
print('\n  if oval is swapped out, the set\'s closest pair becomes:')
for alt in ['star','ring','hexagon','oval']:
    s2 = [x for x in six if x!='oval'] + [alt]
    w = min((res[' / '.join(sorted([a,c]))], ' / '.join(sorted([a,c])))
            for a,c in itertools.combinations(s2,2))
    print('   %-8s %4.2f px  (%s)' % (alt, w[0], w[1]))
