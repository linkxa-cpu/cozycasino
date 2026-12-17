// "10.4 moves available" is not the same as "survives 10 more moves" -- each
// move changes the board. Measure the thing that actually matters: how many
// moves a rescued board lasts before it is stuck again.
require('./_stubs.js');
const fs = require('fs');
const FILES = fs.readFileSync('index.html','utf8')
  .match(/<script src="([^"]+)"><\/script>/g).map(x => x.match(/"([^"]+)"/)[1]);
let CLOCK = 0;
global.performance = { now: () => CLOCK };
eval(FILES.map(f => fs.readFileSync(f, 'utf8')).join('\n;\n') + `
;global.__g = { frame, tryMove, findMoves, hasVisibleMove, newRun, closeOver, setPhase,
  rescueCost, beginSpin, BANK, CFG,
  get phase(){return phase}, get level(){return level},
  get pot(){return pot}, set pot(v){pot=v},
  get rescues(){return rescues}, set rescues(v){rescues=v},
  get gameOver(){return gameOver}, set gameOver(v){gameOver=v} };`);
const G = global.__g;
const settle = () => { let n=0; while (G.phase!=='idle' && G.phase!=='over' && n++<4000) { CLOCK+=50; G.frame(CLOCK); } };
const lasted = [], levelled = [];
for (let r = 0; r < 120; r++) {
  G.newRun(); G.gameOver = false; settle();
  let moves = 0, done = false;
  while (moves < 3000 && !done) {
    if (G.phase === 'over') { if (G.gameOver) break;
      if (G.hasVisibleMove()) { G.closeOver(); G.setPhase('idle'); continue; } }
    let all = G.findMoves(true, true);
    if (!all.length || (G.phase==='over' && !G.hasVisibleMove())) {
      if (G.rescueCost() >= G.pot) break;
      const lv0 = G.level;
      G.pot = Math.max(0, G.pot - G.rescueCost()); G.rescues++;
      G.closeOver(); G.setPhase('idle'); G.beginSpin('r'); settle();
      // now count how long it lasts
      let after = 0;
      while (after < 500) {
        if (G.phase === 'over') { if (G.gameOver) break;
          if (G.hasVisibleMove()) { G.closeOver(); G.setPhase('idle'); continue; } }
        const a2 = G.findMoves(true, true);
        if (!a2.length || (G.phase==='over' && !G.hasVisibleMove())) break;
        const m = a2[(Math.random()*a2.length)|0];
        G.tryMove(m[0], m[1]); after++; settle();
      }
      lasted.push(after); levelled.push(G.level > lv0 ? 1 : 0);
      done = true; break;
    }
    const m = all[(Math.random()*all.length)|0];
    G.tryMove(m[0], m[1]); moves++; settle();
  }
}
const mean = a => a.reduce((x,y)=>x+y,0)/a.length;
const med = a => { const s=[...a].sort((x,y)=>x-y); return s[Math.floor(s.length/2)]; };
lasted.sort((a,b)=>a-b);
console.log('\nHOW LONG A RESCUED BOARD LASTS  (' + lasted.length + ' rescues)\n');
console.log('  moves before it is stuck again   mean ' + mean(lasted).toFixed(1) + '   median ' + med(lasted));
console.log('  shortest ' + lasted[0] + '   longest ' + lasted[lasted.length-1]);
for (const n of [1, 3, 6, 10, 20, 50])
  console.log('  lasted at least ' + String(n).padStart(2) + ' more moves   ' +
    (lasted.filter(x=>x>=n).length/lasted.length*100).toFixed(0) + '%');
console.log('\n  and it reached the next level ' + (mean(levelled)*100).toFixed(0) + '% of the time.');
