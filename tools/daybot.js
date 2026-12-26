// The day's first match board: does playing it live, frame by frame, come to
// exactly what the server gets by playing the swaps back forty at a time? And
// how long does a lot of forty take, and how far apart do scores land?
//   node tools/daybot.js [days]
require('./_stubs.js');
const fs = require('fs');
let CLOCK = 0; global.performance = { now: () => CLOCK };
eval(MODULES.map(f => fs.readFileSync(f, 'utf8')).join('\n;\n') + `
;global.__g = { frame, tryMove, findMoves, dayDeal, dayPlay, dayPack, boardWorth, takeRescue, canRescue, tapReel, detectClusters,
  get stuck(){return stuck}, get level(){return level}, get dayGame(){return dayGame}, get board(){return board}, get phase(){return phase} };`);
const G = global.__g, N = +process.argv[2] || 40;
const settle = dt => { for (let n = 0; G.phase !== 'idle' && G.phase !== 'over' && n < 60000; n++) { CLOCK += dt; if (G.phase === 'spin' && Math.random() < .3) G.tapReel(Math.random() * 8 | 0); G.frame(CLOCK); } };
const worth = { triple7: 90, seven: 40, bar3: 30, bar2: 14, bomb: 12, bar1: 3, sym: 0 }, kind = i => G.board[i].kind;
// what a person can see: the biggest thing this one swap makes or sets off
function look([a, b]) {
  let v = worth[kind(a)] + worth[kind(b)]; if (kind(a) !== 'sym' && kind(b) !== 'sym') v *= 2.5;
  const B = G.board, t = B[a]; B[a] = B[b]; B[b] = t;
  for (const cl of G.detectClusters(true, b)) v += cl.cells.length + (worth[cl.kind] || 0) * 1.4;
  B[b] = B[a]; B[a] = t; return v;
}
const S = []; let differ = 0, worst = 0, ms = 0, lots = 0;
for (let d = 0; d < N; d++) {
  G.dayDeal(20900 + d); const dt = 8 + Math.random() * 40, most = 50 + Math.random() * 500;
  while (G.dayGame.n < most) {
    if (G.stuck) { if (!G.canRescue()) break; G.takeRescue(); settle(dt); continue; }
    const m = G.findMoves(true, true).map(x => [look(x) + Math.random(), x]).sort((x, y) => y[0] - x[0])[0][1]; if (Math.random() < .5) m.reverse(); G.tryMove(m[0], m[1]); settle(dt);
  }
  const live = G.boardWorth(), pack = G.dayPack(), m = G.dayGame.m; let r = null;
  for (let i = 0; i < m.length; i += 80) { const t0 = process.hrtime.bigint(); r = G.dayPlay(20900 + d, r && r.state, m.slice(i, i + 80)); const t = Number(process.hrtime.bigint() - t0) / 1e6; worst = Math.max(worst, t); ms += t; lots++; if (!r) break; }
  if (!r || r.pts !== live || r.state !== pack) differ++;
  S.push(live);
}
S.sort((a, b) => a - b); const q = f => S[Math.min(N - 1, Math.floor(N * f))];
console.log('worth: low', S[0], ' 10%', q(.1), ' middle', q(.5), ' 90%', q(.9), ' top', S[N - 1]);
console.log('played back differently:', differ, 'of', N, '  a lot of forty takes', (ms / lots).toFixed(1) + 'ms, worst', worst.toFixed(1) + 'ms');
