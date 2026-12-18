// Did holding the cash-out turn the rescue into a real decision?
//
// Before, rescuing and cashing out at once beat walking in 100% of stuck
// boards by 12.8x. Now a rescue must be paid off by CLEARING THE LEVEL before
// stopping is allowed, so its worth depends on something nobody knows: how
// often a shaken-loose board actually finishes the level you were stuck on.
//
// Two policies, same game, measured head to head.
require('./_stubs.js');
const fs = require('fs');
const FILES = fs.readFileSync('index.html','utf8')
  .match(/<script src="([^"]+)"><\/script>/g).map(x => x.match(/"([^"]+)"/)[1]);
let CLOCK = 0;
global.performance = { now: () => CLOCK };
eval(FILES.map(f => fs.readFileSync(f, 'utf8')).join('\n;\n') + `
;global.__g = { frame, tryMove, findMoves, hasVisibleMove, newRun, closeOver, setPhase,
  potMult, rescueCost, canRescue, upDeathKeep, cashValue, beginSpin, BANK, CFG,
  get phase(){return phase}, get level(){return level},
  get pot(){return pot}, set pot(v){pot=v},
  get rescues(){return rescues}, set rescues(v){rescues=v},
  rescueHeld, rescueLeft,
  get rescueOwed(){return rescueOwed}, set rescueOwed(v){rescueOwed=v},
  get gameOver(){return gameOver}, set gameOver(v){gameOver=v} };`);
const G = global.__g;
const settle = () => { let n = 0; while (G.phase !== 'idle' && G.phase !== 'over' && n++ < 4000) { CLOCK += 50; G.frame(CLOCK); } };
const KEEP = lv => G.upDeathKeep(lv);

// Play on until either the level is cleared (cash allowed) or stuck again.
// `maxRescues` is how many times this policy is willing to pay.
function run(policy) {
  G.newRun(); G.gameOver = false; settle();
  let moves = 0, paid = 0, cleared = 0;
  while (moves < 3000) {
    if (G.phase === 'over') {
      if (G.gameOver) break;
      if (G.hasVisibleMove()) { G.closeOver(); G.setPhase('idle'); continue; }
    }
    const all = G.findMoves(true, true);
    const stuckNow = !all.length || (G.phase === 'over' && !G.hasVisibleMove());
    if (stuckNow) {
      // the decision
      if (policy === 'walk' || !G.canRescue() || paid >= 2)
        return { banked: G.pot * KEEP(G.level), how: 'walked', paid, cleared };
      const cost = G.rescueCost();
      G.rescueOwed = G.pot;                 // play it off
      G.pot = Math.max(0, G.pot - cost);
      G.rescues++; paid++;
      G.closeOver(); G.setPhase('idle');
      G.beginSpin('Rescue spin');     // what the button actually does
      settle();
      continue;
    }
    // once the level is cleared the hold lifts -- this policy banks at once
    if (policy === 'rescue' && paid > 0 && !G.rescueHeld()) {
      cleared++;
      return { banked: G.cashValue(), how: 'paid it off and cashed', paid, cleared };
    }
    const m = all[(Math.random() * all.length) | 0];
    G.tryMove(m[0], m[1]); moves++; settle();
  }
  return { banked: G.pot * KEEP(G.level), how: 'ran out', paid, cleared };
}

const mean = a => a.reduce((x,y)=>x+y,0)/a.length;
const R = +process.argv[2] || 500;
const out = {};
for (const p of ['walk', 'rescue']) {
  const r = []; for (let i = 0; i < R; i++) r.push(run(p));
  out[p] = r;
}
const w = out.walk.map(x=>x.banked), v = out.rescue.map(x=>x.banked);
const cl = out.rescue.filter(x => x.how === 'paid it off and cashed').length;
const paidAny = out.rescue.filter(x => x.paid > 0).length;

console.log('\nIS THE RESCUE A DECISION NOW?  (' + R + ' runs each policy)\n');
console.log('  walk away at the first stuck board    $' + Math.round(mean(w)).toLocaleString());
console.log('  pay, clear the level, then cash       $' + Math.round(mean(v)).toLocaleString() +
            '   (' + (mean(v)/mean(w)).toFixed(2) + 'x)');
console.log('\n  of the runs that paid for a rescue (' + paidAny + '):');
console.log('    earned it back and banked           ' + (cl/Math.max(1,paidAny)*100).toFixed(0) + '%');
console.log('    died owing it, took the quarter      ' + (100 - cl/Math.max(1,paidAny)*100).toFixed(0) + '%');
console.log('\n  (earlier runs of this harness omitted the rescue spin, so the board stayed');
console.log('   dead and nothing ever paid off. Those numbers were wrong.)');
