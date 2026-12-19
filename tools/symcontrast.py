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
      // THE SIZE MATTERS. This drew at S=88/0.78 (~69px) for a long time while the
      // board draws 44*0.92 (~40.5px). Everything measured here was half again too
      // large, and an absolute pixel floor scales with the SQUARE of that, so the
      // sweep was ~2.9x too lenient and reported real failures clean.
      const S=44, DRAW=S*0.92, c=document.createElement('canvas'); c.width=c.height=S;
      const g=c.getContext('2d');
      const out=[];
      for (const set of Object.keys(SYMBOLSETS)) {
        theme.symbols=set;
        for (let s=0;s<CFG.SYMS;s++) {
          for (const [pal,bg] of Object.entries(BG)) {
            const bgc=hex(bg);
            g.fillStyle=bg; g.fillRect(0,0,S,S);
            drawSymbol(g,s,S/2,S/2,DRAW);
            const d=g.getImageData(0,0,S,S).data;
            let best=1, lit=0, ink=0;
            for(let i=0;i<d.length;i+=4){
              const px=[d[i],d[i+1],d[i+2]];
              if (px[0]===bgc[0]&&px[1]===bgc[1]&&px[2]===bgc[2]) continue;
              ink++;
              const r=ratio(px,bgc);
              if(r>=3) lit++;
              if(r>best) best=r;
            }
            out.push({set, s, pal, name:SYMBOLSETS[set].names[s],
                      best:+best.toFixed(2), lit, ink,
                      share: ink ? +(100*lit/ink).toFixed(1) : 0});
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
#
# THERE IS NO PIXEL FLOOR HERE ANY MORE, and that is deliberate. There was one
# ('at least 120 px clearing 3:1'). It was an absolute count taken at the wrong
# size, and rescaling it to the real cell would have kept a deeper problem: the
# count does not separate the pattern we approve from the one we reject. A dark
# symbol with a bright rim -- the house rule -- has very little bright area by
# design. Card Room's spade reads fine at 1.8% of its own ink; Goth's raven is
# the hardest symbol in the game at 8.5%. Any floor that passes the spade passes
# the raven. A rim metric was tried too and ranked the raven BEST of its set,
# because it has a traced outline; it is still a dark blob at size.
#
# So this tool now checks the one thing it can honestly check -- that every
# symbol has some real contrast against every table (WCAG 1.4.11, earned) --
# and REPORTS the share for a person to read. Ranking legibility is done by
# looking at a rendered board, which has corrected this measurement three times.
bad = [r for r in res if r['best'] < 3.0]
print('symbol/palette pairs measured:', len(res), 'at the real 44px cell')
print('WCAG 1.4.11 non-text contrast, best pixel vs the TABLE')
print('failures (best < 3.0):', len(bad))
for r in bad: print('   ', r)
thin = sorted((r for r in res if r['share'] < 10), key=lambda r: r['share'])
if thin:
    print('\nthinnest bright area (not failures -- look at these on a board):')
    for r in thin[:12]:
        print(f"    {r['share']:5.1f}%  ({r['lit']:4d}/{r['ink']:4d} px)  best {r['best']:5.2f}:1"
              f"   {r['set']} {r['name']} on {r['pal']}")
