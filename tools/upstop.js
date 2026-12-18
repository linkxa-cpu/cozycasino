// The upgrade audit, redone against a player who STOPS.
//
// The old ranking was measured on a bot that always died, and Deep pockets won
// it by a mile -- it raises what a dead board keeps. The prediction is that it
// is worth nothing at all to someone who stops on purpose, and the ranking
// inverts. This checks that.
//
// Three of the eight only change the PAYOUT FORMULA, not the play, so they are
// exact arithmetic over the baseline trajectories -- no soak each. Two change
// how the board behaves and need their own runs. Three were already measured
// as having no effect on survival at all.
require('./_stubs.js');
const fs = require('fs');
const FILES = fs.readFileSync('index.html','utf8')
  .match(/<script src="([^"]+)"><\/script>/g).map(x => x.match(/"([^"]+)"/)[1]);
let CLOCK = 0;
global.performance = { now: () => CLOCK };
eval(FILES.map(f => fs.readFileSync(f, 'utf8')).join('\n;\n') + `
;global.__g = { frame, tryMove, findMoves, hasVisibleMove, newRun, closeOver, setPhase,
  BANK, CFG, upgradeById,
  get phase(){return phase}, get level(){return level}, get pot(){return pot},
  get gameOver(){return gameOver}, set gameOver(v){gameOver=v} };`);
const G = global.__g, CFG = G.CFG;
const settle = () => { let n = 0; while (G.phase !== 'idle' && G.phase !== 'over' && n++ < 4000) { CLOCK += 50; G.frame(CLOCK); } };

function trace() {
  G.newRun(); G.gameOver = false; settle();
  const at = { [G.level]: G.pot };
  let moves = 0;
  while (moves < 3000) {
    if (G.phase === 'over') {
      if (G.gameOver) break;
      if (G.hasVisibleMove()) { G.closeOver(); G.setPhase('idle'); continue; }
      break;
    }
    const all = G.findMoves(true, true);
    if (!all.length) break;
    const m = all[(Math.random() * all.length) | 0];
    G.tryMove(m[0], m[1]); moves++; settle();
    if (at[G.level] === undefined) at[G.level] = G.pot;
  }
  return { at, diedPot: G.pot };
}
function soak(load, R) {
  G.BANK.owned = load; G.BANK.loadout = load;
  const out = []; for (let i = 0; i < R; i++) out.push(trace());
  return out;
}
const mean = a => a.reduce((x,y)=>x+y,0)/a.length;
const mult = (n, step, lead) => 1 + (n - 1 + lead) * step;
// best stopping level, and what it banks, for a given payout rule
function best(runs, step, lead, keep) {
  let b = { n: 0, v: mean(runs.map(r => r.diedPot * keep)) };
  for (let n = 2; n <= 24; n++) {
    if (!runs.some(r => r.at[n] !== undefined)) break;
    const v = mean(runs.map(r => r.at[n] !== undefined
      ? r.at[n] * mult(n, step, lead) : r.diedPot * keep));
    if (v > b.v) b = { n, v };
  }
  return b;
}

const R = +process.argv[2] || 600;
const S = CFG.POT_MULT_STEP, K = CFG.DEATH_KEEP;
const base = soak([], R);
const b0 = best(base, S, 0, K);

const rows = [];
// payout-only: exact over the same trajectories
rows.push(['Deep pockets',  4, best(base, S,   0, .45)]);
rows.push(['Steady climb',  5, best(base, .35, 0, K)]);
rows.push(['Head start',    4, best(base, S,   1, K)]);
// play-changing: their own runs
for (const [id, name, cost] of [['third','Third rescue',100000], ['slowburn','Slow burn',125000]])
  rows.push([name, cost, best(soak([id], R), S, 0, K)]);

console.log('\nTHE UPGRADES, AGAINST A PLAYER WHO STOPS  (' + R + ' runs each)\n');
console.log('  baseline: stop at level ' + b0.n + ', banking $' + Math.round(b0.v).toLocaleString() + '\n');
console.log('  ' + 'upgrade'.padEnd(15) + 'cost'.padStart(10) + 'best stop'.padStart(11) +
            'banked'.padStart(12) + 'gain'.padStart(8) + 'per $10k'.padStart(10));
for (const [name, cost, b] of rows) {
  const g = (b.v / b0.v - 1) * 100;
  console.log('  ' + name.padEnd(15) + ('$'+cost.toLocaleString()).padStart(10) + ('L' + b.n).padStart(11) +
    ('$' + Math.round(b.v).toLocaleString()).padStart(12) +
    ((g >= 0 ? '+' : '') + g.toFixed(0) + '%').padStart(8) +
    ((g / (cost/10000) >= 0 ? '+' : '') + (g / (cost/10000)).toFixed(1) + '%').padStart(10));
}
console.log('\n  (Light start, Thin covers and Lucky opener were already measured as having');
console.log('   no detectable effect on how deep a run goes, so they cannot help a stopper either.)');
