require('./_stubs.js');
const fs=require('fs');
const FILES=fs.readFileSync('index.html','utf8').match(/<script src="([^"]+)"><\/script>/g).map(x=>x.match(/"([^"]+)"/)[1]);
let CLOCK=0; global.performance={now:()=>CLOCK};
eval(FILES.map(f=>fs.readFileSync(f,'utf8')).join('\n;\n')+`
;global.__g={frame,tryMove,findMoves,hasVisibleMove,newRun,closeOver,setPhase,
  pressureSteps,cashValue,newSym,CFG,
  get phase(){return phase},get level(){return level},get pot(){return pot},
  get board(){return board},get gameOver(){return gameOver},set gameOver(v){gameOver=v}};`);
const G=global.__g;
const settle=()=>{let n=0;while(G.phase!=='idle'&&G.phase!=='over'&&n++<4000){CLOCK+=50;G.frame(CLOCK);}};
G.newRun(); G.gameOver=false; settle();
let moves=0, reported={};
while(moves<3000){
  if(G.phase==='over'){ if(G.gameOver)break;
    if(G.hasVisibleMove()){G.closeOver();G.setPhase('idle');continue;} break; }
  const all=G.findMoves(true,true); if(!all.length)break;
  const m=all[(Math.random()*all.length)|0]; G.tryMove(m[0],m[1]); moves++; settle();
  if(G.level>=6 && !reported[G.level]){
    reported[G.level]=1;
    const c={}; for(const p of G.board) if(p&&p.kind==='sym') c[p.sym]=(c[p.sym]||0)+1;
    console.log('level '+String(G.level).padStart(2)+
      '  cash $'+Math.round(G.cashValue()).toLocaleString().padStart(9)+
      '  steps '+G.pressureSteps()+
      '  board syms '+JSON.stringify(c));
  }
}
console.log('\nCFG.SYMS='+G.CFG.SYMS+'  PRESSURE_ODDS='+G.CFG.PRESSURE_ODDS+
            '  PRESSURE_AT=$'+G.CFG.COVER_PRESSURE_AT.toLocaleString());
let n7=0; for(let i=0;i<20000;i++) if(G.newSym().sym>=G.CFG.SYMS) n7++;
console.log('with the run as it ended, 20,000 fresh symbols: '+(n7/200).toFixed(1)+'% were the extra type');
