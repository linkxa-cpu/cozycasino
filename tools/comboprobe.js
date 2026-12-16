// What actually happens with specials today, before designing how they should
// interact. Two questions:
//   1. how often does a player deliberately swap two specials together, and
//      which pairs -- a combo nobody reaches is not worth designing
//   2. how often does a blast engulf a special and destroy it WITHOUT firing
//      it, which is what the code does now and is a straight loss to the player
require('./_stubs.js');
const fs = require('fs');
const FILES = fs.readFileSync('index.html','utf8')
  .match(/<script src="([^"]+)"><\/script>/g).map(x => x.match(/"([^"]+)"/)[1]);
let CLOCK = 0;
global.performance = { now: () => CLOCK };
let src = FILES.map(f => fs.readFileSync(f, 'utf8')).join('\n;\n');

global.PAIRS = {}; global.EATEN = {}; global.FIRED = {}; global.INIT = new Set();

// count the pair a player brings together, and remember which cells started it
const A1 = `  if (specials.length) {
    const cells = new Set();`;
if (!src.includes(A1)) throw new Error('anchor 1 moved');
src = src.replace(A1, `  for (const s of specials) FIRED[s.piece.kind] = (FIRED[s.piece.kind]||0)+1;
  if (specials.length === 2) {
    const k = [specials[0].piece.kind, specials[1].piece.kind].sort().join(' + ');
    PAIRS[k] = (PAIRS[k]||0)+1;
  }
  INIT = new Set(specials.map(s => s.at));
  if (specials.length) {
    const cells = new Set();`);

// count specials swallowed by a clear they did not start
const A2 = `  const real = cells.filter(i => board[i]);`;
if (!src.includes(A2)) throw new Error('anchor 2 moved');
src = src.replace(A2, `  for (const i of cells) {
    const p = board[i];
    if (!p || p.kind === 'sym' || p.kind === 'bar1' || INIT.has(i)) continue;
    EATEN[p.kind] = (EATEN[p.kind]||0)+1;
  }
  INIT = new Set();
` + A2);

eval(src + `
;global.__g = { frame, tryMove, findMoves, hasVisibleMove, newRun, cashValue, CFG, BANK,
  closeOver, setPhase, canRescue, counts,
  get phase(){return phase}, get level(){return level}, get pot(){return pot},
  get gameOver(){return gameOver}, set gameOver(v){gameOver=v},
  get rescues(){return rescues}, set rescues(v){rescues=v} };`);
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

const N = +process.argv[2] || 400;
let lv = [];
for (let i = 0; i < N; i++) lv.push(run());
lv.sort((a,b)=>a-b);
const made = {...G.counts};

console.log('\nSPECIALS OVER ' + N + ' RUNS (median level ' + lv[N>>1] + ')\n');
console.log('made on the board:');
for (const k of ['bar1','bomb','bar2','bar3','seven','triple7'])
  console.log('   %-10s %6d   %5.2f per run', k, made[k]||0, (made[k]||0)/N);

console.log('\nfired by a swap:');
const tf = Object.values(FIRED).reduce((a,b)=>a+b,0);
for (const [k,v] of Object.entries(FIRED).sort((a,b)=>b[1]-a[1]))
  console.log('   %-10s %6d   %5.2f per run', k, v, v/N);

console.log('\ntwo specials swapped together -- the combos a player can reach:');
const tp = Object.values(PAIRS).reduce((a,b)=>a+b,0);
if (!tp) console.log('   none at all');
for (const [k,v] of Object.entries(PAIRS).sort((a,b)=>b[1]-a[1]))
  console.log('   %-18s %5d   %5.2f per run   %4.1f%% of all firings', k, v, v/N, v/tf*100);
console.log('   TOTAL              %5d   %5.2f per run   %4.1f%% of all firings', tp, tp/N, tp/tf*100);

console.log('\nspecials destroyed by a blast WITHOUT firing (the silent loss):');
const te = Object.values(EATEN).reduce((a,b)=>a+b,0);
if (!te) console.log('   none');
for (const [k,v] of Object.entries(EATEN).sort((a,b)=>b[1]-a[1]))
  console.log('   %-10s %6d   %5.2f per run', k, v, v/N);
const detMade = ['bomb','bar2','bar3','seven','triple7'].reduce((s,k)=>s+(made[k]||0),0);
console.log('   TOTAL      %6d   %5.2f per run', te, te/N);
console.log('\n   %.1f%% of every detonating special ever made is destroyed without firing.', te/detMade*100);
