// Is the 11-to-10 difference drift, or just small samples? The earlier figures
// were 60 and 150 runs. A median sitting on a boundary needs more than that to
// place, so before correcting anything, find out how often 60 runs would have
// said 11 when the truth is 10.
require('./_stubs.js');
const fs = require('fs');
const FILES = fs.readFileSync('index.html','utf8')
  .match(/<script src="([^"]+)"><\/script>/g).map(x => x.match(/"([^"]+)"/)[1]);
let CLOCK = 0;
global.performance = { now: () => CLOCK };
eval(fs.readFileSync.length && FILES.map(f => fs.readFileSync(f, 'utf8')).join('\n;\n') + `
;global.__g = { frame, tryMove, findMoves, hasVisibleMove, newRun, closeOver, setPhase,
  get phase(){return phase}, get level(){return level},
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
  return G.level;
}
const N = +process.argv[2] || 1200;
const pool = [];
for (let i = 0; i < N; i++) pool.push(run());
const med = a => { const s = [...a].sort((x,y)=>x-y); return s[Math.floor(s.length/2)]; };
const mean = a => a.reduce((x,y)=>x+y,0)/a.length;
console.log('\npool of ' + N + ' runs:  median ' + med(pool) + '   mean ' + mean(pool).toFixed(2));
// bootstrap: what would a batch of n runs have reported?
for (const n of [60, 150, 400, 1000]) {
  const tally = {};
  for (let k = 0; k < 4000; k++) {
    const s = [];
    for (let j = 0; j < n; j++) s.push(pool[(Math.random()*N)|0]);
    const m = med(s); tally[m] = (tally[m]||0)+1;
  }
  const rows = Object.entries(tally).sort((a,b)=>b[1]-a[1])
    .map(([k,v]) => k + ' (' + (v/40).toFixed(0) + '%)').join(', ');
  console.log('  a batch of ' + String(n).padStart(4) + ' runs would report median: ' + rows);
}
