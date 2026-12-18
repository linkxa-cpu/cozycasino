// Nine soaks was the wrong tool. Five of the eight board upgrades are
// deterministic multipliers on the pot -- their value can be computed exactly
// from one baseline run of the game, with no simulation per upgrade at all.
// One baseline soak, then arithmetic.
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
function run() {
  G.newRun(); G.gameOver = false; settle();
  let moves = 0;
  while (moves < 3000) {
    if (G.phase === 'over') {
      if (G.gameOver) break;
      if (G.hasVisibleMove()) { G.closeOver(); G.setPhase('idle'); continue; }
      break;
    }
    const all = G.findMoves(true, true);
    if (!all.length) break;
    const m = all[Math.floor(Math.random() * all.length)];
    G.tryMove(m[0], m[1]); moves++; settle();
  }
  return { level: G.level, pot: G.pot };
}
const N = +process.argv[2] || 500;
const runs = [];
for (let i = 0; i < N; i++) runs.push(run());
const mean = a => a.reduce((x,y)=>x+y,0)/a.length;

const mult = (n, step, lead) => 1 + (n - 1 + lead) * step;
const S = CFG.POT_MULT_STEP, K = CFG.DEATH_KEEP;
// value on a DEAD board (what the bot always reaches) and on a deliberate
// cash-out (what a careful player does instead)
const died  = r => r.pot * mult(r.level, S, 0) * K;
const cashed= r => r.pot * mult(r.level, S, 0);
const baseD = mean(runs.map(died)), baseC = mean(runs.map(cashed));

const CASES = [
  ['pockets',   100000, r => r.pot * mult(r.level, S, 0) * .45,      r => r.pot * mult(r.level, S, 0)],
  ['steady',    125000, r => r.pot * mult(r.level, .35, 0) * K,      r => r.pot * mult(r.level, .35, 0)],
  ['headstart', 100000, r => r.pot * mult(r.level, S, 1) * K,        r => r.pot * mult(r.level, S, 1)],
];
console.log('\nWHAT THE PAYOUT UPGRADES ARE WORTH  (exact, over ' + N + ' baseline runs)');
console.log('  mean level ' + mean(runs.map(r=>r.level)).toFixed(2) + '\n');
console.log('  ' + 'upgrade'.padEnd(12) + 'cost'.padStart(10) + '   if the board kills you' + '   if you cash out');
console.log('  ' + '(nothing)'.padEnd(12) + '—'.padStart(10) + ('$'+Math.round(baseD).toLocaleString()).padStart(23) + ('$'+Math.round(baseC).toLocaleString()).padStart(18));
for (const [id, cost, fd, fc] of CASES) {
  const d = mean(runs.map(fd)), c = mean(runs.map(fc));
  console.log('  ' + id.padEnd(12) + ('$'+cost.toLocaleString()).padStart(10) +
    (('$'+Math.round(d).toLocaleString()) + '  ' + (d>=baseD?'+':'') + ((d/baseD-1)*100).toFixed(0) + '%').padStart(23) +
    (('$'+Math.round(c).toLocaleString()) + '  ' + (c>=baseC?'+':'') + ((c/baseC-1)*100).toFixed(0) + '%').padStart(18));
}
console.log('\n  per $10,000 spent, on a dead board:');
for (const [id, cost, fd] of CASES)
  console.log('    ' + id.padEnd(12) + '+' + (((mean(runs.map(fd))/baseD-1)*100)/(cost/10000)).toFixed(1) + '% per $10k');
