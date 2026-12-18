// Does a nudge a level change what a run is worth? The bot cannot use it
// cleverly -- it has no plan -- so this measures the CLUELESS case: one
// forced swap a level, on a random pair that would otherwise bounce. That is
// a floor, not a ceiling, and the ceiling is a skilled player this bot cannot
// imitate. If even random use moves the economy, the ability is too strong.
require('./_stubs.js');
const fs = require('fs');
const FILES = fs.readFileSync('index.html','utf8')
  .match(/<script src="([^"]+)"><\/script>/g).map(x => x.match(/"([^"]+)"/)[1]);
let CLOCK = 0;
global.performance = { now: () => CLOCK };
eval(FILES.map(f => fs.readFileSync(f, 'utf8')).join('\n;\n') + `
;global.__g = { frame, tryMove, findMoves, hasVisibleMove, newRun, closeOver, setPhase,
  cashValue, upDeathKeep, swapLegal, colOf, rowOf, idx, hasCharge, spendCharge, BANK, CFG,
  get phase(){return phase}, get level(){return level}, get pot(){return pot}, get gameOver(){return gameOver},
  set gameOver(v){gameOver=v}, get board(){return board} };`);
const G = global.__g, { COLS, ROWS } = G.CFG, N = COLS * ROWS;
const settle = () => { let n = 0; while (G.phase !== 'idle' && G.phase !== 'over' && n++ < 4000) { CLOCK += 50; G.frame(CLOCK); } };

function aNudge() {                       // a random pair that would NOT normally swap
  const pairs = [];
  for (let i = 0; i < N; i++) {
    if (G.colOf(i) + 1 < COLS) pairs.push([i, i + 1]);
    if (G.rowOf(i) + 1 < ROWS) pairs.push([i, i + COLS]);
  }
  for (let k = 0; k < 40; k++) {
    const p = pairs[(Math.random() * pairs.length) | 0];
    if (!G.swapLegal(p[0], p[1], true)) return p;
  }
  return null;
}

function run(useNudge) {
  G.newRun(); G.gameOver = false; settle();
  let moves = 0, lastLevel = -1;
  while (moves < 3000) {
    if (G.phase === 'over') {
      if (G.gameOver) break;
      if (G.hasVisibleMove()) { G.closeOver(); G.setPhase('idle'); continue; }
      break;
    }
    if (useNudge && G.level !== lastLevel && G.hasCharge('nudge')) {
      lastLevel = G.level;
      const p = aNudge();
      if (p) { G.spendCharge('nudge'); G.tryMove(p[0], p[1], true); settle(); continue; }
    }
    const all = G.findMoves(true, true);
    if (!all.length) break;
    const m = all[(Math.random() * all.length) | 0];
    G.tryMove(m[0], m[1]); moves++; settle();
  }
  // banked for real: this bot dies, and a dead board pays the flat share
  return { level: G.level, cash: Math.round(G.pot * G.upDeathKeep(G.level)) };
}

const med = a => { const s = [...a].sort((x,y)=>x-y); return s[Math.floor(s.length/2)]; };
const mean = a => a.reduce((x,y)=>x+y,0)/a.length;
const R = +process.argv[2] || 600;
const out = {};
for (const [label, on, load] of [['baseline', false, []], ['a nudge a level', true, ['nudge']]]) {
  G.BANK.owned = load; G.BANK.loadout = load;
  const r = [];
  for (let i = 0; i < R; i++) r.push(run(on));
  out[label] = { lv: mean(r.map(x=>x.level)), mlv: med(r.map(x=>x.level)),
                 cash: mean(r.map(x=>x.cash)) };
}
const b = out['baseline'], n = out['a nudge a level'];
const se = 4.2 / Math.sqrt(R);
console.log('\nNUDGE, USED WITHOUT A PLAN  (' + R + ' runs each)\n');
for (const [k, v] of Object.entries(out))
  console.log('  ' + k.padEnd(18) + 'median ' + v.mlv + '   mean ' + v.lv.toFixed(2) +
              '   cash $' + Math.round(v.cash).toLocaleString());
console.log('\n  depth  ' + ((n.lv - b.lv) >= 0 ? '+' : '') + (n.lv - b.lv).toFixed(2) +
            ' levels   (noise floor \u00b1' + (2*se).toFixed(2) + ')');
console.log('  cash   ' + ((n.cash/b.cash - 1) >= 0 ? '+' : '') + ((n.cash/b.cash - 1)*100).toFixed(1) + '%');
