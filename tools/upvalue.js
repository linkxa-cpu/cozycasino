// What is each board upgrade actually worth? All of them are pure upside on
// paper, so the loadout is only a real choice if they differ. Measured in one
// process so the baseline and every upgrade see the same build.
//
// Two yardsticks, because the eight split: the cover and rescue ones should
// show up as DEPTH, the multiplier and payout ones as CASH, and measuring
// either alone would call half of them worthless.
require('./_stubs.js');
const fs = require('fs');
const FILES = fs.readFileSync('index.html','utf8')
  .match(/<script src="([^"]+)"><\/script>/g).map(x => x.match(/"([^"]+)"/)[1]);
let CLOCK = 0;
global.performance = { now: () => CLOCK };
eval(FILES.map(f => fs.readFileSync(f, 'utf8')).join('\n;\n') + `
;global.__g = { frame, tryMove, findMoves, hasVisibleMove, newRun, closeOver, setPhase,
  cashValue, BANK, CFG, upgradeById,
  get phase(){return phase}, get level(){return level}, get pot(){return pot},
  get gameOver(){return gameOver}, set gameOver(v){gameOver=v} };`);
const G = global.__g;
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
  return { level: G.level, cash: G.cashValue() };
}

const med = a => { const s = [...a].sort((x,y)=>x-y); return s[Math.floor(s.length/2)]; };
const mean = a => a.reduce((x,y)=>x+y,0)/a.length;

const N = +process.argv[2] || 800;
const SETS = [null, 'light','thin','opener','third','pockets','headstart','steady','slowburn'];
const out = [];
for (const id of SETS) {
  G.BANK.owned = id ? [id] : [];
  G.BANK.loadout = id ? [id] : [];
  const r = [];
  for (let i = 0; i < N; i++) r.push(run());
  const lv = r.map(x => x.level), cash = r.map(x => x.cash);
  out.push({ id: id || '(nothing)', lv: mean(lv), mlv: med(lv), cash: mean(cash), mcash: med(cash),
             cost: id ? G.upgradeById(id).cost : 0 });
}
const base = out[0];
// SE of the mean level, so a difference can be read against the noise
const se = 4.2 / Math.sqrt(N);
console.log('\nWHAT EACH BOARD UPGRADE IS WORTH  (' + N + ' runs each, random play)\n');
console.log('  ' + 'upgrade'.padEnd(12) + 'cost'.padStart(9) + 'mean lvl'.padStart(10) +
            'vs base'.padStart(9) + 'mean cash'.padStart(12) + 'vs base'.padStart(10));
for (const o of out) {
  const dl = o.lv - base.lv, dc = (o.cash / base.cash - 1) * 100;
  const sig = Math.abs(dl) > 2 * se || Math.abs(dc) > 6;
  console.log('  ' + o.id.padEnd(12) + ('$'+o.cost.toLocaleString()).padStart(9) +
    o.lv.toFixed(2).padStart(10) +
    (o.id === '(nothing)' ? '—' : (dl >= 0 ? '+' : '') + dl.toFixed(2)).padStart(9) +
    ('$' + Math.round(o.cash).toLocaleString()).padStart(12) +
    (o.id === '(nothing)' ? '—' : (dc >= 0 ? '+' : '') + dc.toFixed(0) + '%').padStart(10) +
    (o.id === '(nothing)' ? '' : (sig ? '   <-- real' : '   noise')));
}
console.log('\n  noise floor: a difference under ' + (2*se).toFixed(2) +
            ' levels or 6% cash cannot be told from chance at this sample size.');
