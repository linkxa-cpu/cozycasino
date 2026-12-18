// Pushing should cost more when more is riding. Runs end ONE way -- no legal
// move -- and nothing done to the BOARD moved that (covers: no effect; a 7th
// symbol: a cliff). So the lever is not the board, it is the payout: let the
// dead-board share fall as the pot grows.
//
// No new soak. The stopping harness already records the pot at every level
// boundary, so every taper is computable from the same runs.
require('./_stubs.js');
const fs=require('fs');
const FILES=fs.readFileSync('index.html','utf8').match(/<script src="([^"]+)"><\/script>/g).map(x=>x.match(/"([^"]+)"/)[1]);
let CLOCK=0; global.performance={now:()=>CLOCK};
eval(FILES.map(f=>fs.readFileSync(f,'utf8')).join('\n;\n')+`
;global.__g={frame,tryMove,findMoves,hasVisibleMove,newRun,closeOver,setPhase,potMult,CFG,upDeathKeep,
  get phase(){return phase},get level(){return level},get pot(){return pot},
  get gameOver(){return gameOver},set gameOver(v){gameOver=v}};`);
const G=global.__g;
const settle=()=>{let n=0;while(G.phase!=='idle'&&G.phase!=='over'&&n++<4000){CLOCK+=50;G.frame(CLOCK);}};
function trace(){
  G.newRun(); G.gameOver=false; settle();
  const at={}; at[G.level]=G.pot; let moves=0;
  while(moves<3000){
    if(G.phase==='over'){ if(G.gameOver)break;
      if(G.hasVisibleMove()){G.closeOver();G.setPhase('idle');continue;} break; }
    const all=G.findMoves(true,true); if(!all.length)break;
    const m=all[(Math.random()*all.length)|0]; G.tryMove(m[0],m[1]); moves++; settle();
    if(at[G.level]===undefined) at[G.level]=G.pot;
  }
  return {at,diedAt:G.level,diedPot:G.pot};
}
const R=+process.argv[2]||600, runs=[];
for(let i=0;i<R;i++) runs.push(trace());
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
const med=a=>{const s=[...a].sort((x,y)=>x-y);return s[Math.floor(s.length/2)];};

// keep(level): the share a dead board hands back
function table(keep,label){
  const never=runs.map(r=>r.diedPot*keep(r.diedAt)*G.potMult(r.diedAt));
  let best={n:0,v:mean(never)};
  for(let n=2;n<=20;n++){
    const v=runs.map(r=>r.at[n]!==undefined ? r.at[n]*G.potMult(n)
      : r.diedPot*keep(r.diedAt)*G.potMult(r.diedAt));
    if(runs.filter(r=>r.at[n]!==undefined).length===0) break;
    const m=mean(v); if(m>best.v) best={n,v:m};
  }
  console.log('  '+label.padEnd(26)+('stop at '+best.n).padStart(11)+
    ('$'+Math.round(best.v).toLocaleString()).padStart(12)+
    ('$'+Math.round(mean(never)).toLocaleString()).padStart(12)+
    ((best.v/mean(never)).toFixed(1)+'x').padStart(8));
}
console.log('\nTAPERING THE DEAD-BOARD SHARE  ('+R+' runs, one soak, every taper)');
console.log('  '+'rule'.padEnd(26)+'best policy'.padStart(11)+'banks'.padStart(12)+
            'if never'.padStart(12)+'gap'.padStart(8));
const F=G.CFG.DEATH_KEEP;
table(()=>F, 'flat '+Math.round(F*100)+'% (today)');
for(const [lo,from,to] of [[.15,8,14],[.10,8,14],[.10,6,12],[.05,6,12]]){
  table(l=> l<=from ? F : l>=to ? lo : F+(lo-F)*(l-from)/(to-from),
        Math.round(F*100)+'% to '+Math.round(lo*100)+'% over L'+from+'-'+to);
}
