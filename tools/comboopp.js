// The bot swaps at random, so it under-counts what a DELIBERATE player would
// do. The honest question is not "does the bot combine specials" but "does the
// board ever offer the chance". Sampled at every idle moment: how many
// detonating specials are on the board, and are any two of them adjacent.
require('./_stubs.js');
const fs = require('fs');
const FILES = fs.readFileSync('index.html','utf8')
  .match(/<script src="([^"]+)"><\/script>/g).map(x => x.match(/"([^"]+)"/)[1]);
let CLOCK = 0;
global.performance = { now: () => CLOCK };
const src = FILES.map(f => fs.readFileSync(f, 'utf8')).join('\n;\n');
eval(src + `
;global.__g = { frame, tryMove, findMoves, hasVisibleMove, newRun, CFG, counts,
  closeOver, setPhase, idx, colOf, rowOf, barStripes,
  get board(){return board}, get covers(){return covers},
  get phase(){return phase}, get level(){return level},
  get gameOver(){return gameOver}, set gameOver(v){gameOver=v} };`);
const G = global.__g, { COLS, ROWS } = G.CFG, N = COLS * ROWS;
const settle = () => { let n = 0; while (G.phase !== 'idle' && G.phase !== 'over' && n++ < 4000) { CLOCK += 50; G.frame(CLOCK); } };
const det = p => p && p.kind !== 'sym' && p.kind !== 'bar1';

let idles = 0, withAny = 0, withTwo = 0, adjacent = 0, adjPairs = {}, maxOn = 0;
let bar1Idles = 0, bar1Adj = 0;

function look() {
  idles++;
  const on = [];
  for (let i = 0; i < N; i++) if (G.covers[i] === 0 && det(G.board[i])) on.push(i);
  if (on.length) withAny++;
  if (on.length >= 2) withTwo++;
  if (on.length > maxOn) maxOn = on.length;
  let found = null;
  for (const a of on) for (const b of on) {
    if (a >= b) continue;
    const dc = Math.abs(G.colOf(a) - G.colOf(b)), dr = Math.abs(G.rowOf(a) - G.rowOf(b));
    if (dc + dr === 1) found = [G.board[a].kind, G.board[b].kind].sort().join(' + ');
  }
  if (found) { adjacent++; adjPairs[found] = (adjPairs[found]||0)+1; }
  // for comparison: a Single BAR beside anything, which is the piece that IS
  // meant to be walked around and does get combined
  let b1 = 0;
  for (let i = 0; i < N; i++) if (G.covers[i] === 0 && G.board[i] && G.board[i].kind === 'bar1') b1++;
  if (b1) bar1Idles++;
}

function run() {
  G.newRun(); G.gameOver = false; settle();
  let moves = 0;
  while (moves < 3000) {
    if (G.phase === 'over') {
      if (G.gameOver) break;
      if (G.hasVisibleMove()) { G.closeOver(); G.setPhase('idle'); continue; }
      break;
    }
    look();
    const all = G.findMoves(true, true);
    if (!all.length) break;
    const m = all[Math.floor(Math.random() * all.length)];
    G.tryMove(m[0], m[1]); moves++; settle();
  }
  return G.level;
}

const R = +process.argv[2] || 400;
let lv = [];
for (let i = 0; i < R; i++) lv.push(run());
lv.sort((a,b)=>a-b);
const pc = (a,b) => (a/b*100).toFixed(2) + '%';
const row = (l, v) => console.log('   ' + String(l).padEnd(34) + v);

console.log('\nTHE CHANCE TO COMBINE, over ' + R + ' runs (median level ' + lv[R>>1] + ')');
console.log('   sampled at every idle moment: ' + idles.toLocaleString() + ' of them\n');
row('at least one detonating special', pc(withAny, idles));
row('two or more at once', pc(withTwo, idles));
row('two of them ADJACENT (combo legal)', pc(adjacent, idles));
row('most on the board at once', maxOn);
console.log('\n   which pairs were ever adjacent:');
if (!Object.keys(adjPairs).length) console.log('      none, in any moment of any run');
for (const [k,v] of Object.entries(adjPairs).sort((a,b)=>b[1]-a[1]))
  console.log('      ' + k.padEnd(20) + String(v).padStart(5) + '   ' + pc(v, idles) + ' of moments');
console.log('\n   for contrast, a Single BAR on the board: ' + pc(bar1Idles, idles) + ' of moments');
console.log('   (that is the piece meant to be walked around, and it stacks by itself)\n');
