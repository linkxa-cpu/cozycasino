// Headless soak: the REAL state machine, driven by calling frame() with a clock
// we control. In a browser this is rAF-bound at 60fps and a single run takes
// minutes; here a run takes milliseconds, and the rules exercised are identical.
require('./_stubs.js');
const fs = require('fs');
// read off index.html, so this can never drift from what actually ships
const FILES = fs.readFileSync('index.html','utf8')
  .match(/<script src="([^"]+)"><\/script>/g).map(x => x.match(/"([^"]+)"/)[1]);
let CLOCK = 0;
global.performance = { now: () => CLOCK };
const src = FILES.map(f => fs.readFileSync(f, 'utf8')).join('\n;\n');
eval(src + `
;global.__g = { frame, tryMove, findMoves, hasVisibleMove, newRun, potMult, cashValue, CFG, BANK,
  closeOver, setPhase, rescueCost, canRescue,
  upDeathKeep, get phase(){return phase}, get level(){return level}, get pot(){return pot},
  get gameOver(){return gameOver}, set gameOver(v){gameOver=v},
  get rescues(){return rescues}, set rescues(v){rescues=v} };`);
const G = global.__g;

const settle = () => { let n = 0; while (G.phase !== 'idle' && G.phase !== 'over' && n++ < 4000) { CLOCK += 50; G.frame(CLOCK); } };

function run(useRescues) {
  G.newRun(); G.gameOver = false; settle();
  let moves = 0;
  while (moves < 3000) {
    if (G.phase === 'over') {
      if (G.gameOver) break;
      if (G.hasVisibleMove()) { G.closeOver(); G.setPhase('idle'); continue; }  // level-end: push on
      if (useRescues && G.canRescue()) { G.rescues++; G.closeOver(); G.setPhase('idle'); settle(); continue; }
      break;                                                                    // stuck for good
    }
    const all = G.findMoves(true, true);
    if (!all.length) break;
    const m = all[Math.floor(Math.random() * all.length)];
    G.tryMove(m[0], m[1]); moves++; settle();
  }
  // What the player ACTUALLY banks. This bot never stops voluntarily, so every
  // run here ends on a dead board -- which pays the death share, flat and with
  // no multiplier. Reporting cashValue() instead credited it with a cash-out it
  // never took, and overstated its earnings about sixteen-fold.
  return { level: G.level, pot: G.pot, moves,
           banked: Math.round(G.pot * G.upDeathKeep(G.level)),
           ifStopped: G.cashValue() };
}

if (process.env.CAP) G.CFG.COVER_CAP = +process.env.CAP;
if (process.env.PER) G.CFG.COVERS_PER_LEVEL = +process.env.PER;
if (process.env.LAYERS) G.CFG.COVER_LAYERS = +process.env.LAYERS;
if (process.env.GROWTH) G.CFG.REQ_GROWTH = +process.env.GROWTH;
if (process.env.LOAD) { G.BANK.owned = process.env.LOAD.split(','); G.BANK.loadout = G.BANK.owned.slice(0, G.CFG.LOADOUT_MAX); }
const N = +process.argv[2] || 200;
const out = [];
for (let i = 0; i < N; i++) out.push(run(false));
const lv = out.map(r => r.level).sort((a,b) => a-b);
const med = a => a[Math.floor(a.length/2)];
const mean = a => a.reduce((x,y)=>x+y,0)/a.length;
if (process.env.BRIEF) {
  console.log(`${(process.env.LOAD || 'nothing carried').padEnd(20)} ` +
    `| median L${med(lv)}  mean L${mean(lv).toFixed(1)}  p25 L${lv[(N/4)|0]}  p75 L${lv[(3*N/4)|0]}  max L${lv[N-1]}  ` +
    `| banked (died) $${med(out.map(r=>r.banked).sort((a,b)=>a-b)).toLocaleString()}  ` +
    `had it stopped there $${med(out.map(r=>r.ifStopped).sort((a,b)=>a-b)).toLocaleString()}`);
  process.exit(0);
}
console.log(`runs ${N}, random play, no rescues`);
console.log(`level reached   median ${med(lv)}   mean ${mean(lv).toFixed(1)}   p25 ${lv[(N/4)|0]}  p75 ${lv[(3*N/4)|0]}  max ${lv[N-1]}`);
console.log(`moves per run   mean ${mean(out.map(r=>r.moves)).toFixed(0)}`);
console.log('\nreached  died here  death rate on this level   cash if you stopped here');
let alive = N;
const died = {}; lv.forEach(v => died[v] = (died[v]||0)+1);
for (let L = 1; L <= lv[N-1] && alive > 0; L++) {
  const d = died[L] || 0;
  console.log(`L${String(L).padEnd(3)} ${String(alive).padStart(5)}  ${String(d).padStart(8)}   ${(100*d/alive).toFixed(0).padStart(5)}%` +
              `                    $${Math.round(L*G.CFG.LEVEL_REQ*G.potMult(L)).toLocaleString()}`);
  alive -= d;
}
