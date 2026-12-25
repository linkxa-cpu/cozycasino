// The daily board: does playing it live give exactly what playing the swaps
// back gives, and how far apart do scores land?   node tools/daybot.js [days]
require('./_stubs.js');
const fs = require('fs');
let CLOCK = 0; global.performance = { now: () => CLOCK };
eval(MODULES.map(f => fs.readFileSync(f, 'utf8')).join('\n;\n') + `
;global.__g = { frame, tryMove, findMoves, dayDeal, dayReplay, dayLeft, counts, idx, colOf, rowOf, detectClusters,
  get dayGame(){return dayGame}, get board(){return board}, set board(v){board=v}, get phase(){return phase}, get score(){return score} };`);
const G = global.__g, N = +process.argv[2] || 300;
const settle = dt => { for (let n = 0; G.phase !== 'idle' && G.phase !== 'over' && n < 20000; n++) { CLOCK += dt; G.frame(CLOCK); } };
const kind = i => G.board[i].kind;
const worth = { triple7: 90, seven: 40, bar3: 30, bar2: 14, bomb: 12, bar1: 3, sym: 0 };
// what a person can see: the biggest thing this one swap makes or sets off
function look([a, b]) {
  let v = worth[kind(a)] + worth[kind(b)]; if (kind(a) !== 'sym' && kind(b) !== 'sym') v *= 2.5;
  const B = G.board, t = B[a]; B[a] = B[b]; B[b] = t;
  for (const cl of G.detectClusters(true, b)) v += cl.cells.length + (worth[cl.kind] || 0) * 1.4;
  B[b] = B[a]; B[a] = t; return v;
}
const PLAY = { 'any swap': all => all[Math.random() * all.length | 0],
               'looks for it': all => all.map(m => [look(m) + Math.random(), m]).sort((x, y) => y[0] - x[0])[0][1] };
const pick = (a, q) => a[Math.min(a.length - 1, Math.floor(a.length * q))];
let differ = 0, shuffles = 0, ms = 0, worst = 0, swaps = 0;
for (const who in PLAY) {
  const S = [];
  for (let d = 0; d < N; d++) {
    G.dayDeal(20000 + d); const dt = 5 + Math.random() * 45;
    while (G.phase !== 'over') { const m = PLAY[who](G.findMoves(true, true)); if (Math.random() < .5) m.reverse(); G.tryMove(m[0], m[1]); settle(dt); }
    const live = G.score, codes = G.dayGame.m, B = JSON.stringify(G.board.map(p => p.kind + p.sym)), t0 = process.hrtime.bigint();
    const again = G.dayReplay(20000 + d, codes), t = Number(process.hrtime.bigint() - t0) / 1e6; ms += t; worst = Math.max(worst, t);
    if (again !== live || JSON.stringify(G.board.map(p => p.kind + p.sym)) !== B || codes.length !== 100) differ++;
    S.push(live);
  }
  S.sort((a, b) => a - b);
  console.log(who.padEnd(14), 'low', S[0], ' 10%', pick(S, .1), ' middle', pick(S, .5), ' 90%', pick(S, .9), ' top', S[S.length - 1], ' average', Math.round(S.reduce((a, b) => a + b) / N));
}
// one day, many players: how much is the player and how much the day?
const by = []; for (let d = 0; d < 40; d++) { const s = []; for (let k = 0; k < 25; k++) { G.dayDeal(30000 + d); while (G.phase !== 'over') { const m = PLAY['looks for it'](G.findMoves(true, true)); G.tryMove(m[0], m[1]); settle(50); } s.push(G.score); } by.push(s.reduce((a, b) => a + b) / 25); }
by.sort((a, b) => a - b); console.log('the average player across 40 days: from', Math.round(by[0]), 'to', Math.round(by[39]));
console.log('played back differently:', differ, 'of', N * 2, '  time to play one back:', (ms / N / 2).toFixed(1) + 'ms, worst', worst.toFixed(1) + 'ms');
