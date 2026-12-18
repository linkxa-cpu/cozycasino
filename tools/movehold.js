// Both holds failed because a rescued board dies again fast -- about 10 moves.
// So the hold has to be measured in MOVES, short enough that paying it off is
// a real possibility and long enough that it can fail. Sweep it.
require('./_stubs.js');
const fs = require('fs');
const FILES = fs.readFileSync('index.html','utf8')
  .match(/<script src="([^"]+)"><\/script>/g).map(x => x.match(/"([^"]+)"/)[1]);
let CLOCK = 0;
global.performance = { now: () => CLOCK };
eval(FILES.map(f => fs.readFileSync(f, 'utf8')).join('\n;\n') + `
;global.__g = { frame, tryMove, findMoves, hasVisibleMove, newRun, closeOver, setPhase,
  cashValue, upDeathKeep, rescueCost, BANK, CFG,
  get phase(){return phase}, get level(){return level},
  get pot(){return pot}, set pot(v){pot=v},
  get rescues(){return rescues}, set rescues(v){rescues=v},
  get gameOver(){return gameOver}, set gameOver(v){gameOver=v} };`);
const G = global.__g;
const settle = () => { let n=0; while (G.phase!=='idle' && G.phase!=='over' && n++<4000) { CLOCK+=50; G.frame(CLOCK); } };
const KEEP = lv => G.upDeathKeep(lv);

function run(holdMoves) {        // null = walk away at the first stuck board
  G.newRun(); G.gameOver = false; settle();
  let moves = 0, owed = 0, paid = 0;
  while (moves < 3000) {
    if (G.phase === 'over') { if (G.gameOver) break;
      if (G.hasVisibleMove()) { G.closeOver(); G.setPhase('idle'); continue; } }
    const all = G.findMoves(true, true);
    if (!all.length || (G.phase==='over' && !G.hasVisibleMove())) {
      if (holdMoves === null || paid >= 1 || G.rescueCost() >= G.pot)
        return { banked: G.pot * KEEP(G.level), paidOff: false, took: paid > 0 };
      G.pot = Math.max(0, G.pot - G.rescueCost());
      G.rescues++; paid++; owed = holdMoves;
      G.closeOver(); G.setPhase('idle'); settle();
      continue;
    }
    if (paid > 0 && owed === 0)
      return { banked: G.cashValue(), paidOff: true, took: true };
    const m = all[(Math.random()*all.length)|0];
    G.tryMove(m[0], m[1]); moves++; if (owed > 0) owed--; settle();
  }
  return { banked: G.pot * KEEP(G.level), paidOff: false, took: paid > 0 };
}
const mean = a => a.reduce((x,y)=>x+y,0)/a.length;
const R = +process.argv[2] || 300;
const walk = []; for (let i=0;i<R;i++) walk.push(run(null).banked);
const base = mean(walk);
console.log('\nA HOLD MEASURED IN MOVES  (' + R + ' runs each)\n');
console.log('  walk away always:  $' + Math.round(base).toLocaleString() + '\n');
console.log('  ' + 'hold'.padEnd(16) + 'survived it'.padStart(13) + 'banked'.padStart(12) + 'vs walking'.padStart(12));
for (const h of [3, 6, 10, 15, 25]) {
  const r = []; for (let i=0;i<R;i++) r.push(run(h));
  const took = r.filter(x=>x.took).length, off = r.filter(x=>x.paidOff).length;
  const m = mean(r.map(x=>x.banked));
  console.log('  ' + (h + ' more moves').padEnd(16) +
    ((off/Math.max(1,took)*100).toFixed(0)+'%').padStart(13) +
    ('$'+Math.round(m).toLocaleString()).padStart(12) +
    ((m/base).toFixed(2)+'x').padStart(12));
}
console.log('\n  wanted: survival meaningfully between 0 and 100%, so the answer depends');
console.log('  on the board in front of you rather than being fixed in advance.');
