// WHEN SHOULD YOU STOP? The central question of the board game, never computed.
//
// The old bot played to death and was then credited with the full multiplied
// cash-out it never took -- a player who neither pushes nor stops, which is
// both halves of the game. This one records the POT AT EVERY LEVEL BOUNDARY,
// which makes every stopping policy computable from the same runs: for "stop
// at level N", a run that reached N banks its pot there times the multiplier,
// and one that died first banks the death share, flat and unmultiplied.
//
// One soak, every threshold, exact. Twenty soaks would have been the obvious
// way and would have taken an hour to say less.
require('./_stubs.js');
const fs = require('fs');
const FILES = fs.readFileSync('index.html','utf8')
  .match(/<script src="([^"]+)"><\/script>/g).map(x => x.match(/"([^"]+)"/)[1]);
let CLOCK = 0;
global.performance = { now: () => CLOCK };
eval(FILES.map(f => fs.readFileSync(f, 'utf8')).join('\n;\n') + `
;global.__g = { frame, tryMove, findMoves, hasVisibleMove, newRun, closeOver, setPhase,
  potMult, BANK, CFG, upDeathKeep,
  get phase(){return phase}, get level(){return level}, get pot(){return pot},
  get gameOver(){return gameOver}, set gameOver(v){gameOver=v} };`);
const G = global.__g;
const settle = () => { let n = 0; while (G.phase !== 'idle' && G.phase !== 'over' && n++ < 4000) { CLOCK += 50; G.frame(CLOCK); } };

// one run -> the pot as each level was reached, plus the pot when it ended
function trace() {
  G.newRun(); G.gameOver = false; settle();
  const at = {};                      // level -> pot on arriving at it
  at[G.level] = G.pot;
  let moves = 0;
  while (moves < 3000) {
    if (G.phase === 'over') {
      if (G.gameOver) break;
      if (G.hasVisibleMove()) { G.closeOver(); G.setPhase('idle'); continue; }
      break;
    }
    const all = G.findMoves(true, true);
    if (!all.length) break;
    const m = all[(Math.random() * all.length) | 0];
    G.tryMove(m[0], m[1]); moves++; settle();
    if (at[G.level] === undefined) at[G.level] = G.pot;
  }
  return { at, diedAt: G.level, diedPot: G.pot };
}

const KEEP = lv => G.upDeathKeep(lv);
const mean = a => a.reduce((x,y)=>x+y,0)/a.length;
const med  = a => { const s=[...a].sort((x,y)=>x-y); return s[Math.floor(s.length/2)]; };

const R = +process.argv[2] || 900;
const runs = [];
for (let i = 0; i < R; i++) runs.push(trace());

// what policy "stop on reaching level N" actually banks
function policy(N) {
  return runs.map(r => r.at[N] !== undefined
    ? r.at[N] * G.potMult(N)              // got there, stopped, multiplied
    : r.diedPot * KEEP(r.diedAt) * G.potMult(r.diedAt));   // board got them: share at their multiplier
}
const never = runs.map(r => r.diedPot * KEEP(r.diedAt) * G.potMult(r.diedAt));

console.log('\nWHEN TO STOP  (' + R + ' runs, random play, every policy from the same runs)');
console.log('  a dead board banks ' + Math.round(KEEP(G.CFG.DEATH_KEEP_FROM)*100) + '% of the pot early and '
  + Math.round(KEEP(G.CFG.DEATH_KEEP_TO)*100) + '% from level ' + G.CFG.DEATH_KEEP_TO +
  '; stopping banks all of it \u2014 same multiplier either way.\n');
console.log('  ' + 'stop at'.padEnd(10) + 'reached it'.padStart(11) + 'mean banked'.padStart(14) + 'median'.padStart(12));
let best = { n: 0, v: mean(never) };
const rows = [];
for (let n = 2; n <= 20; n++) {
  const got = runs.filter(r => r.at[n] !== undefined).length;
  if (!got) break;
  const v = policy(n), m = mean(v);
  rows.push({ n, got, m, md: med(v) });
  if (m > best.v) best = { n, v: m };
}
for (const r of rows) {
  const star = r.n === best.n ? '   <-- best' : '';
  console.log('  ' + ('level ' + r.n).padEnd(10) + ((r.got/R*100).toFixed(0)+'%').padStart(11) +
    ('$'+Math.round(r.m).toLocaleString()).padStart(14) +
    ('$'+Math.round(r.md).toLocaleString()).padStart(12) + star);
}
console.log('  ' + 'never'.padEnd(10) + '—'.padStart(11) +
  ('$'+Math.round(mean(never)).toLocaleString()).padStart(14) +
  ('$'+Math.round(med(never)).toLocaleString()).padStart(12) + '   <-- what the old bot really earned');
console.log('\n  BEST POLICY: stop on reaching level ' + best.n +
            ', banking $' + Math.round(best.v).toLocaleString() + ' a run on average.');
console.log('  That is ' + (best.v/mean(never)).toFixed(1) + 'x what playing to the death earns.');

function __DUMP(){
  const med=a=>{const s=[...a].sort((x,y)=>x-y);return s[Math.floor(s.length/2)];};
  console.log('\nCASH VALUE OF THE POT ON ARRIVING AT EACH LEVEL');
  console.log('  lvl   n     p25        median       p75');
  for(let n=2;n<=16;n++){
    const v=runs.filter(r=>r.at[n]!==undefined).map(r=>r.at[n]*G.potMult(n));
    if(v.length<10)break;
    const s=v.sort((a,b)=>a-b);
    console.log('  '+String(n).padStart(3)+String(v.length).padStart(6)+
      ('$'+Math.round(s[Math.floor(s.length*.25)]).toLocaleString()).padStart(11)+
      ('$'+Math.round(med(v)).toLocaleString()).padStart(13)+
      ('$'+Math.round(s[Math.floor(s.length*.75)]).toLocaleString()).padStart(11));
  }
}

__DUMP();
