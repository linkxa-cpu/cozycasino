// IS TAKING A RESCUE EVER CORRECT? The game puts a priced decision in front of
// the player at their worst moment and nothing has ever checked the answer.
//
// At a stuck board the two branches are:
//   walk away        pot x the tapered keep at that level, multiplied, run over
//   rescue then cash (pot - cost) x potMult(level), because closeOver() clears
//                    `stuck` and the cash-out button never consulted it
//
// The second needs no simulating: it is exact from the stuck state. Spin
// winnings are ignored, so every figure for rescuing here is a LOWER bound.
require('./_stubs.js');
const fs = require('fs');
const FILES = fs.readFileSync('index.html','utf8')
  .match(/<script src="([^"]+)"><\/script>/g).map(x => x.match(/"([^"]+)"/)[1]);
let CLOCK = 0;
global.performance = { now: () => CLOCK };
eval(FILES.map(f => fs.readFileSync(f, 'utf8')).join('\n;\n') + `
;global.__g = { frame, tryMove, findMoves, hasVisibleMove, newRun, closeOver, setPhase,
  potMult, rescueCost, rescueShare, canRescue, upDeathKeep, BANK, CFG,
  get phase(){return phase}, get level(){return level}, get pot(){return pot},
  get rescues(){return rescues}, set rescues(v){rescues=v},
  get gameOver(){return gameOver}, set gameOver(v){gameOver=v} };`);
const G = global.__g;
const settle = () => { let n = 0; while (G.phase !== 'idle' && G.phase !== 'over' && n++ < 4000) { CLOCK += 50; G.frame(CLOCK); } };

// play to the first genuinely stuck board and report the state there
function toStuck() {
  G.newRun(); G.gameOver = false; settle();
  let moves = 0;
  while (moves < 3000) {
    if (G.phase === 'over') {
      if (G.gameOver) return null;
      if (G.hasVisibleMove()) { G.closeOver(); G.setPhase('idle'); continue; }
      return { pot: G.pot, level: G.level, can: G.canRescue(),
               cost: G.rescueCost(), share: G.rescueShare() };
    }
    const all = G.findMoves(true, true);
    if (!all.length) return { pot: G.pot, level: G.level, can: G.canRescue(),
                              cost: G.rescueCost(), share: G.rescueShare() };
    const m = all[(Math.random() * all.length) | 0];
    G.tryMove(m[0], m[1]); moves++; settle();
  }
  return null;
}

const KEEP = lv => G.upDeathKeep(lv);
const mean = a => a.reduce((x,y)=>x+y,0)/a.length;
const R = +process.argv[2] || 500;
const hits = [];
for (let i = 0; i < R; i++) { const s = toStuck(); if (s && s.pot > 0) hits.push(s); }

// walking away now keeps the multiplier too
const walk   = hits.map(s => s.pot * KEEP(s.level) * G.potMult(s.level));
const rescue = hits.map(s => (s.pot - s.cost) * G.potMult(s.level));
let better = 0; for (let i = 0; i < hits.length; i++) if (rescue[i] > walk[i]) better++;

console.log('\nAT A STUCK BOARD: WALK, OR PAY?  (' + hits.length + ' stuck boards)\n');
console.log('  mean pot at the stuck board   $' + Math.round(mean(hits.map(s=>s.pot))).toLocaleString());
console.log('  mean level                     ' + mean(hits.map(s=>s.level)).toFixed(1));
console.log('  a rescue was affordable in     ' + (hits.filter(s=>s.can).length/hits.length*100).toFixed(0) + '% of them\n');
console.log('  walk away                     $' + Math.round(mean(walk)).toLocaleString());
console.log('  rescue, then cash out at once $' + Math.round(mean(rescue)).toLocaleString() +
            '   (' + (mean(rescue)/mean(walk)).toFixed(1) + 'x)');
console.log('\n  rescuing beat walking in ' + (better/hits.length*100).toFixed(1) + '% of stuck boards.');

console.log('\n  and at each price the game charges, by the level you are on:');
console.log('  ' + 'level'.padEnd(8) + 'x1 (25%)'.padStart(10) + 'x2 (50%)'.padStart(10) + 'x3 (75%)'.padStart(10));
for (const L of [2, 5, 10, 14, 18]) {
  const m = G.potMult(L);
  // With the multiplier on BOTH sides it cancels: the ratio is (1-share)/keep.
  // The keep now tapers, so this row is quoted at the level the taper ends.
  // at every level, so the escalating price finally bites the way it was
  // designed to. The third rescue lands on exactly 1.0x -- break-even.
  const row = CFG_SHARES().map(sh => ((1 - sh) / KEEP(G.CFG.DEATH_KEEP_TO)).toFixed(1) + 'x');
  console.log('  ' + ('L' + L).padEnd(8) + row[0].padStart(10) + row[1].padStart(10) + row[2].padStart(10));
}
function CFG_SHARES() { return G.CFG.RESCUE_STEPS; }
console.log('\n  (how many times better than walking away, ignoring anything the spin pays)');
