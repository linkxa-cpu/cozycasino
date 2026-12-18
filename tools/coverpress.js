// Does the cover-pressure rule actually put covers on the board, and do they
// stay there? A rule that asks for nine and places two is not the rule you
// published.
require('./_stubs.js');
const fs = require('fs');
const FILES = fs.readFileSync('index.html','utf8')
  .match(/<script src="([^"]+)"><\/script>/g).map(x => x.match(/"([^"]+)"/)[1]);
let CLOCK = 0;
global.performance = { now: () => CLOCK };
eval(FILES.map(f => fs.readFileSync(f, 'utf8')).join('\n;\n') + `
;global.__g = { frame, tryMove, findMoves, hasVisibleMove, newRun, closeOver, setPhase,
  coversPerLevel, addCovers, cashValue, CFG, covers, BANK,
  get phase(){return phase}, get level(){return level}, get pot(){return pot},
  get covers(){return covers}, get gameOver(){return gameOver}, set gameOver(v){gameOver=v} };`);
const G = global.__g;
const settle = () => { let n=0; while (G.phase!=='idle'&&G.phase!=='over'&&n++<4000){CLOCK+=50;G.frame(CLOCK);} };
const occ = () => G.covers.reduce((a,b)=>a+(b>0?1:0),0);

const byLevel = {};                       // level -> {want, placed, before, n}
const realAdd = G.addCovers;
const R = +process.argv[2] || 300;
for (let r = 0; r < R; r++) {
  G.newRun(); G.gameOver = false; settle();
  let lvl = G.level, moves = 0;
  while (moves < 3000) {
    if (G.phase === 'over') { if (G.gameOver) break;
      if (G.hasVisibleMove()) { G.closeOver(); G.setPhase('idle'); continue; } break; }
    const all = G.findMoves(true, true);
    if (!all.length) break;
    const before = occ();
    const m = all[(Math.random()*all.length)|0];
    G.tryMove(m[0], m[1]); moves++; settle();
    if (G.level !== lvl) {                 // a level change just happened
      lvl = G.level;
      const row = byLevel[lvl] || (byLevel[lvl] = {want:0, got:0, before:0, after:0, n:0});
      row.want += G.coversPerLevel(); row.before += before; row.after += occ(); row.n++;
    }
  }
}
console.log('\nCOVER PRESSURE  (' + R + ' runs)   cap ' + G.CFG.COVER_CAP +
            ', pressure from $' + G.CFG.COVER_PRESSURE_AT.toLocaleString() +
            ', up to +' + G.CFG.COVER_PRESSURE_MAX);
console.log('  ' + 'level'.padEnd(8) + 'times'.padStart(7) + 'rule asks'.padStart(11) +
            'on board before'.padStart(17) + 'after'.padStart(8));
for (const k of Object.keys(byLevel).map(Number).sort((a,b)=>a-b)) {
  const r = byLevel[k]; if (r.n < 8) continue;
  console.log('  ' + String(k).padEnd(8) + String(r.n).padStart(7) +
    (r.want/r.n).toFixed(2).padStart(11) + (r.before/r.n).toFixed(2).padStart(17) +
    (r.after/r.n).toFixed(2).padStart(8));
}
