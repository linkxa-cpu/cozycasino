// Both holds failed the same way, so the hold is probably not the problem.
// The rescue costs a share of the POT. What you can earn by playing on is
// about a LEVEL's target. If the first is much bigger than the second, no
// hold can ever be paid off and the mechanic cannot be fixed by holding.
require('./_stubs.js');
const fs = require('fs');
const FILES = fs.readFileSync('index.html','utf8')
  .match(/<script src="([^"]+)"><\/script>/g).map(x => x.match(/"([^"]+)"/)[1]);
let CLOCK = 0;
global.performance = { now: () => CLOCK };
eval(FILES.map(f => fs.readFileSync(f, 'utf8')).join('\n;\n') + `
;global.__g = { frame, tryMove, findMoves, hasVisibleMove, newRun, closeOver, setPhase,
  rescueCost, levelReqFor, BANK, CFG,
  get phase(){return phase}, get level(){return level}, get levelReq(){return levelReq},
  get score(){return score}, get levelFloor(){return levelFloor}, get pot(){return pot},
  get gameOver(){return gameOver}, set gameOver(v){gameOver=v} };`);
const G = global.__g;
const settle = () => { let n=0; while (G.phase!=='idle' && G.phase!=='over' && n++<4000) { CLOCK+=50; G.frame(CLOCK); } };
const rows = [];
for (let r = 0; r < 300; r++) {
  G.newRun(); G.gameOver = false; settle();
  let moves = 0;
  while (moves < 3000) {
    if (G.phase === 'over') { if (G.gameOver) break;
      if (G.hasVisibleMove()) { G.closeOver(); G.setPhase('idle'); continue; } }
    const all = G.findMoves(true, true);
    if (!all.length || (G.phase==='over' && !G.hasVisibleMove())) {
      rows.push({ lv: G.level, pot: G.pot, cost: G.rescueCost(),
                  req: G.levelReq, left: G.levelReq - (G.score - G.levelFloor) });
      break;
    }
    const m = all[(Math.random()*all.length)|0];
    G.tryMove(m[0], m[1]); moves++; settle();
  }
}
const mean = a => a.reduce((x,y)=>x+y,0)/a.length;
console.log('\nWHAT A RESCUE COSTS, AGAINST WHAT PLAYING ON CAN EARN  (' + rows.length + ' stuck boards)\n');
console.log('  mean level when stuck                 ' + mean(rows.map(r=>r.lv)).toFixed(1));
console.log('  mean pot                             $' + Math.round(mean(rows.map(r=>r.pot))).toLocaleString());
console.log('  mean rescue cost (25% of the pot)    $' + Math.round(mean(rows.map(r=>r.cost))).toLocaleString());
console.log('  mean WHOLE level target              $' + Math.round(mean(rows.map(r=>r.req))).toLocaleString());
console.log('  mean still to score on this level    $' + Math.round(mean(rows.map(r=>r.left))).toLocaleString());
console.log('\n  the first rescue costs ' + (mean(rows.map(r=>r.cost))/mean(rows.map(r=>r.req))).toFixed(1) +
            'x a whole level\u2019s target.');
console.log('  so playing it off means scoring ' + (mean(rows.map(r=>r.cost))/mean(rows.map(r=>r.req))).toFixed(1) +
            ' levels\u2019 worth, on a board that just died.');
const by = {};
for (const r of rows) { const k = Math.min(16, r.lv); (by[k] = by[k] || []).push(r.cost / r.req); }
console.log('\n  ' + 'level'.padEnd(8) + 'cost / level target'.padStart(20));
for (const k of Object.keys(by).sort((a,b)=>a-b))
  if (by[k].length >= 5) console.log('  ' + ('L'+k).padEnd(8) + (mean(by[k]).toFixed(1)+'x').padStart(20));
