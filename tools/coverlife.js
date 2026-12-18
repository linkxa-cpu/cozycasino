// Does a cover ever actually survive a level? If not, thickening is a rule
// that never fires -- the difficulty soak showed no change at all, which is
// either "well balanced" or "does nothing", and those look identical from
// the outside.
require('./_stubs.js');
const fs = require('fs');
const FILES = fs.readFileSync('index.html','utf8')
  .match(/<script src="([^"]+)"><\/script>/g).map(x => x.match(/"([^"]+)"/)[1]);
let CLOCK = 0;
global.performance = { now: () => CLOCK };
let src = FILES.map(f => fs.readFileSync(f, 'utf8')).join('\n;\n');
global.THICK = {}; global.LEVELS = 0;
const A = "  for (let i = 0; i < NCELL; i++)\n    if (covers[i] > 0) covers[i] = Math.min(CFG.COVER_MAX, covers[i] + 1);";
if (!src.includes(A)) throw new Error('anchor moved');
src = src.replace(A, A + "\n  LEVELS++;\n  for (let i = 0; i < NCELL; i++) if (covers[i] > 0) THICK[covers[i]] = (THICK[covers[i]]||0)+1;");
eval(src + `
;global.__g = { frame, tryMove, findMoves, hasVisibleMove, newRun, closeOver, setPhase, CFG,
  get covers(){return covers}, get phase(){return phase}, get level(){return level},
  get gameOver(){return gameOver}, set gameOver(v){gameOver=v} };`);
const G = global.__g;
const settle = () => { let n=0; while (G.phase!=='idle' && G.phase!=='over' && n++<4000) { CLOCK+=50; G.frame(CLOCK); } };
let covered = 0, idles = 0;
for (let r = 0; r < 300; r++) {
  G.newRun(); G.gameOver = false; settle();
  let moves = 0;
  while (moves < 3000) {
    if (G.phase === 'over') { if (G.gameOver) break;
      if (G.hasVisibleMove()) { G.closeOver(); G.setPhase('idle'); continue; } }
    idles++;
    for (const c of G.covers) if (c > 0) covered++;
    const all = G.findMoves(true, true);
    if (!all.length) break;
    const m = all[(Math.random()*all.length)|0];
    G.tryMove(m[0], m[1]); moves++; settle();
  }
}
const tot = Object.values(THICK).reduce((a,b)=>a+b,0);
console.log('\nDO COVERS EVER SURVIVE A LEVEL?  (300 runs, ' + LEVELS + ' level changes)\n');
console.log('  covers on the board at a level change: ' + tot + '  (' + (tot/LEVELS).toFixed(2) + ' per change)');
console.log('  covers on the board at any moment:     ' + (covered/idles).toFixed(2) + ' average\n');
for (const k of Object.keys(THICK).sort())
  console.log('    thickness ' + k + ': ' + THICK[k] + '  (' + (THICK[k]/tot*100).toFixed(1) + '% of them)');
if (!tot) console.log('    none, ever \u2014 the rule cannot fire');
