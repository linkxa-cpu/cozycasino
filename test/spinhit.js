// Per-SPIN truth for the reels, enumerated over every reel-stop combination.
// The panel has been quoting slotHitOf(), which is a PER-LINE figure: with
// five lines in play a player sees a win far more often than that, and also
// loses money on plenty of the spins that light up.
const fs=require('fs'); require('./_stubs.js');
const FILES=fs.readFileSync('index.html','utf8').match(/<script src="([^"]+)"><\/script>/g).map(x=>x.match(/"([^"]+)"/)[1]);
eval(FILES.map(f=>fs.readFileSync(f,'utf8')).join('\n;\n')+';global.G={slotEval,slotHitOf,CFG};');
const G=global.G, N=G.CFG.SLOT_STOPS || G.CFG.SLOT_STRIP.length;
const dens={}; for(const x of G.CFG.SLOT_STRIP) dens[x]=(dens[x]||0)+1;
console.log('strip stops: '+N+'   per-line hit (what the panel says now): '+
  G.slotHitOf(dens).toFixed(2)+'%  = 1 in '+(100/G.slotHitOf(dens)).toFixed(1));
for (const lines of [1,3,5]) {
  const stake=100*lines, per=100;
  let tot=0, any=0, under=0, even=0, over=0, n=0;
  for(let a=0;a<N;a++)for(let b=0;b<N;b++)for(let c=0;c<N;c++){
    const r=G.slotEval([a,b,c],lines,stake); n++; tot+=r.win;
    if(r.win>0)any++;
    if(r.win<stake)under++; else if(r.win===stake)even++; else over++;
  }
  console.log(`${lines} line(s), $${stake} staked: return ${(tot/n/stake*100).toFixed(2)}%  |  ` +
    `pays anything on ${(any/n*100).toFixed(1)}% of spins (1 in ${(n/any).toFixed(1)})  |  ` +
    `below stake ${(under/n*100).toFixed(1)}%, exactly even ${(even/n*100).toFixed(1)}%, ahead ${(over/n*100).toFixed(1)}%`);
}
