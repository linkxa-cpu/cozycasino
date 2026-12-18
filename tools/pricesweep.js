// The price is on the wrong scale. It is a share of the POT, which is
// cumulative, while playing on earns about a LEVEL, which is not -- so the
// cost is ~1.1x a level's target by L8 and no hold can ever be paid off.
//
// Price it on the scale of the benefit instead: a share of the LEVEL's target.
// Sweep the share and find where the rescue stops being always-right or
// always-wrong and becomes a decision.
require('./_stubs.js');
const fs = require('fs');
const FILES = fs.readFileSync('index.html','utf8')
  .match(/<script src="([^"]+)"><\/script>/g).map(x => x.match(/"([^"]+)"/)[1]);
let CLOCK = 0;
global.performance = { now: () => CLOCK };
eval(FILES.map(f => fs.readFileSync(f, 'utf8')).join('\n;\n') + `
;global.__g = { frame, tryMove, findMoves, hasVisibleMove, newRun, closeOver, setPhase,
  cashValue, upDeathKeep, rescueHeld, BANK, CFG,
  get phase(){return phase}, get level(){return level}, get levelReq(){return levelReq},
  get pot(){return pot}, set pot(v){pot=v},
  get rescues(){return rescues}, set rescues(v){rescues=v},
  get rescueOwed(){return rescueOwed}, set rescueOwed(v){rescueOwed=v},
  get gameOver(){return gameOver}, set gameOver(v){gameOver=v} };`);
const G = global.__g;
const settle = () => { let n=0; while (G.phase!=='idle' && G.phase!=='over' && n++<4000) { CLOCK+=50; G.frame(CLOCK); } };
const KEEP = lv => G.upDeathKeep(lv);

function run(share) {           // share===null means walk away instead
  G.newRun(); G.gameOver = false; settle();
  let moves = 0, paid = 0;
  while (moves < 3000) {
    if (G.phase === 'over') { if (G.gameOver) break;
      if (G.hasVisibleMove()) { G.closeOver(); G.setPhase('idle'); continue; } }
    const all = G.findMoves(true, true);
    if (!all.length || (G.phase==='over' && !G.hasVisibleMove())) {
      const cost = Math.ceil(G.levelReq * share);
      if (share === null || paid >= 1 || cost >= G.pot)
        return { banked: G.pot * KEEP(G.level), paidOff: false, paid };
      G.rescueOwed = G.pot;
      G.pot = Math.max(0, G.pot - cost);
      G.rescues++; paid++;
      G.closeOver(); G.setPhase('idle'); settle();
      continue;
    }
    if (paid > 0 && !G.rescueHeld())
      return { banked: G.cashValue(), paidOff: true, paid };
    const m = all[(Math.random()*all.length)|0];
    G.tryMove(m[0], m[1]); moves++; settle();
  }
  return { banked: G.pot * KEEP(G.level), paidOff: false, paid };
}

const mean = a => a.reduce((x,y)=>x+y,0)/a.length;
const R = +process.argv[2] || 300;
const walk = []; for (let i=0;i<R;i++) walk.push(run(null).banked);
const base = mean(walk);
console.log('\nPRICING THE RESCUE ON THE LEVEL, NOT THE POT  (' + R + ' runs each)\n');
console.log('  walk away always:  $' + Math.round(base).toLocaleString() + '\n');
console.log('  ' + 'price'.padEnd(22) + 'paid it off'.padStart(13) + 'banked'.padStart(12) + 'vs walking'.padStart(12));
for (const k of [0.25, 0.4, 0.6, 0.8, 1.2]) {
  const r = []; for (let i=0;i<R;i++) r.push(run(k));
  const off = r.filter(x=>x.paidOff).length, took = r.filter(x=>x.paid>0).length;
  const m = mean(r.map(x=>x.banked));
  console.log('  ' + ((k*100)+'% of the level').padEnd(22) +
    ((off/Math.max(1,took)*100).toFixed(0)+'%').padStart(13) +
    ('$'+Math.round(m).toLocaleString()).padStart(12) +
    ((m/base).toFixed(2)+'x').padStart(12));
}
console.log('\n  for comparison: a share of the POT gave 12.8x with no hold, 0.37x with one.');
console.log('  a real decision wants something near 1x, with the answer changing by situation.');
