require('./_stubs.js');
const fs = require('fs');
const FILES = fs.readFileSync('index.html','utf8')
  .match(/<script src="([^"]+)"><\/script>/g).map(x => x.match(/"([^"]+)"/)[1]);
let CLOCK = 0;
global.performance = { now: () => CLOCK };
eval(FILES.map(f => fs.readFileSync(f, 'utf8')).join('\n;\n') + `
;global.__g = { frame, tryMove, findMoves, hasVisibleMove, newRun, closeOver, setPhase,
  rescueCost, canRescue, beginSpin, BANK, CFG,
  get phase(){return phase}, get level(){return level}, get levelReq(){return levelReq},
  get score(){return score}, get levelFloor(){return levelFloor},
  get pot(){return pot}, set pot(v){pot=v},
  get rescues(){return rescues}, set rescues(v){rescues=v},
  get rescueHold(){return rescueHold}, set rescueHold(v){rescueHold=v},
  get gameOver(){return gameOver}, set gameOver(v){gameOver=v} };`);
const G = global.__g;
const settle = () => { let n=0; while (G.phase!=='idle' && G.phase!=='over' && n++<4000) { CLOCK+=50; G.frame(CLOCK); } };

let movesAfter = [], gapAtStuck = [], spun = 0;
for (let r = 0; r < 60; r++) {
  G.newRun(); G.gameOver = false; settle();
  let moves = 0;
  while (moves < 3000) {
    if (G.phase === 'over') { if (G.gameOver) break;
      if (G.hasVisibleMove()) { G.closeOver(); G.setPhase('idle'); continue; } }
    const all = G.findMoves(true, true);
    if (!all.length || (G.phase==='over' && !G.hasVisibleMove())) {
      gapAtStuck.push((G.levelReq - (G.score - G.levelFloor)) / G.levelReq);
      // do exactly what the rescue button does
      G.pot = Math.max(0, G.pot - G.rescueCost());
      G.rescues++; G.closeOver(); G.setPhase('idle');
      G.beginSpin('Rescue spin'); spun++;
      settle();
      movesAfter.push(G.findMoves(true, true).length);
      break;
    }
    const m = all[(Math.random()*all.length)|0];
    G.tryMove(m[0], m[1]); moves++; settle();
  }
}
const mean = a => a.length ? a.reduce((x,y)=>x+y,0)/a.length : 0;
console.log('\nWHAT A RESCUE ACTUALLY LEAVES YOU  (' + spun + ' rescues)');
console.log('  moves available right after the spin   mean ' + mean(movesAfter).toFixed(1));
console.log('  rescues leaving a DEAD board           ' + movesAfter.filter(x=>x===0).length + ' of ' + movesAfter.length);
console.log('  share of the level still to score when stuck   ' + (mean(gapAtStuck)*100).toFixed(0) + '%');
