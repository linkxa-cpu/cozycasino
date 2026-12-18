// The pocket exists because two detonating specials are adjacent in 0.13% of
// idle moments and a player has no way to change that. So the test is not
// "does it help" but "does it close THAT gap". A bot that plays the pocket the
// way someone chasing a combo would: hold the first special it sees, then put
// it beside the next one that turns up.
require('./_stubs.js');
const fs = require('fs');
const FILES = fs.readFileSync('index.html','utf8')
  .match(/<script src="([^"]+)"><\/script>/g).map(x => x.match(/"([^"]+)"/)[1]);
let CLOCK = 0;
global.performance = { now: () => CLOCK };
global.PAIRS = {};
let src = FILES.map(f => fs.readFileSync(f, 'utf8')).join('\n;\n');
const A = `  if (specials.length) {
    const cells = new Set();`;
if (!src.includes(A)) throw new Error('anchor moved');
src = src.replace(A, `  if (specials.length === 2) {
    const k = [specials[0].piece.kind, specials[1].piece.kind].sort().join(' + ');
    PAIRS[k] = (PAIRS[k]||0)+1;
  }
` + A);
eval(src + `
;global.__g = { frame, tryMove, findMoves, hasVisibleMove, newRun, closeOver, setPhase,
  pocketTap, canLift, canPlace, colOf, rowOf, idx, upDeathKeep, BANK, CFG,
  get board(){return board}, get covers(){return covers}, get pot(){return pot},
  get pocket(){return pocket}, set pocket(v){pocket=v},
  get armed(){return armed}, set armed(v){armed=v},
  get phase(){return phase}, get level(){return level},
  get gameOver(){return gameOver}, set gameOver(v){gameOver=v} };`);
const G = global.__g, { COLS, ROWS } = G.CFG, N = COLS * ROWS;
const settle = () => { let n = 0; while (G.phase !== 'idle' && G.phase !== 'over' && n++ < 4000) { CLOCK += 50; G.frame(CLOCK); } };
const det = p => p && p.kind !== 'sym' && p.kind !== 'bar1';

let idles = 0, adjacent = 0;
function countAdjacency() {
  idles++;
  const on = [];
  for (let i = 0; i < N; i++) if (G.covers[i] === 0 && det(G.board[i])) on.push(i);
  for (const a of on) for (const b of on) {
    if (a >= b) continue;
    if (Math.abs(G.colOf(a)-G.colOf(b)) + Math.abs(G.rowOf(a)-G.rowOf(b)) === 1) { adjacent++; return; }
  }
}

// hold the first special seen; place it beside the next one that appears
function playPocket() {
  const on = [];
  for (let i = 0; i < N; i++) if (G.covers[i] === 0 && det(G.board[i])) on.push(i);
  if (G.pocket === null) {
    if (!G.canLift() || !on.length) return false;
    G.armed = 'pocket'; G.pocketTap(on[0]); return true;
  }
  if (!on.length) return false;
  for (const s of on) {                       // an empty tile beside a special
    for (const d of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const c = G.colOf(s)+d[0], r = G.rowOf(s)+d[1];
      if (c < 0 || c >= COLS || r < 0 || r >= ROWS) continue;
      const j = G.idx(c, r);
      if (G.covers[j] === 0 && G.board[j] && G.board[j].kind === 'sym') {
        G.armed = 'pocket'; G.pocketTap(j); return true;
      }
    }
  }
  return false;
}

function run(usePocket) {
  G.newRun(); G.gameOver = false; settle();
  let moves = 0;
  while (moves < 3000) {
    if (G.phase === 'over') {
      if (G.gameOver) break;
      if (G.hasVisibleMove()) { G.closeOver(); G.setPhase('idle'); continue; }
      break;
    }
    countAdjacency();
    if (usePocket && playPocket()) { settle(); continue; }
    const all = G.findMoves(true, true);
    if (!all.length) break;
    const m = all[(Math.random() * all.length) | 0];
    G.tryMove(m[0], m[1]); moves++; settle();
  }
  return { level: G.level, banked: G.pot * G.upDeathKeep(G.level) };
}

const mean = a => a.reduce((x,y)=>x+y,0)/a.length;
const med = a => { const s=[...a].sort((x,y)=>x-y); return s[Math.floor(s.length/2)]; };
const R = +process.argv[2] || 400;
const res = {};
for (const [label, on] of [['without a pocket', false], ['with a pocket', true]]) {
  idles = 0; adjacent = 0; for (const k in PAIRS) delete PAIRS[k];
  G.BANK.owned = on ? ['pocket'] : []; G.BANK.loadout = on ? ['pocket'] : [];
  const r = [];
  for (let i = 0; i < R; i++) r.push(run(on));
  res[label] = { adj: adjacent/idles*100, idles,
                 pairs: Object.values(PAIRS).reduce((a,b)=>a+b,0),
                 lv: mean(r.map(x=>x.level)), mlv: med(r.map(x=>x.level)),
                 bank: mean(r.map(x=>x.banked)) };
}
console.log('\nDOES THE POCKET CLOSE THE COMBO GAP?  (' + R + ' runs each)\n');
for (const [k, v] of Object.entries(res))
  console.log('  ' + k.padEnd(18) +
    'two specials adjacent in ' + v.adj.toFixed(2) + '% of moments   ' +
    (v.pairs/R).toFixed(2) + ' combos a run');
const a = res['without a pocket'], b = res['with a pocket'];
console.log('\n  combos per run: ' + (a.pairs/R).toFixed(3) + '  ->  ' + (b.pairs/R).toFixed(3) +
            '   (' + (b.pairs / Math.max(1, a.pairs)).toFixed(1) + 'x)');
console.log('\n  and the cost, which must stay small:');
console.log('    depth   ' + a.lv.toFixed(2) + ' -> ' + b.lv.toFixed(2) + ' levels');
console.log('    banked  $' + Math.round(a.bank).toLocaleString() + ' -> $' + Math.round(b.bank).toLocaleString() +
            '   ' + ((b.bank/a.bank-1)*100).toFixed(1) + '%');
