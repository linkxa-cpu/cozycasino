// A 5x5 card, free centre, balls drawn from 75. Measures how many lines land
// inside a fixed draw, so the paytable is priced rather than guessed.
const BALLS = 40;
function card() {
  const c = [];
  for (let col = 0; col < 5; col++) {
    const pool = []; for (let n = col*15+1; n <= col*15+15; n++) pool.push(n);
    for (let i = pool.length-1; i > 0; i--) { const j = Math.random()*(i+1)|0; [pool[i],pool[j]]=[pool[j],pool[i]]; }
    c.push(pool.slice(0,5));
  }
  return c;   // c[col][row]
}
const LINES = (() => {
  const L = [];
  for (let r = 0; r < 5; r++) L.push([0,1,2,3,4].map(c => [c,r]));
  for (let c = 0; c < 5; c++) L.push([0,1,2,3,4].map(r => [c,r]));
  L.push([0,1,2,3,4].map(i => [i,i]));
  L.push([0,1,2,3,4].map(i => [i,4-i]));
  return L;
})();
function play() {
  const c = card();
  const pool = []; for (let n = 1; n <= 75; n++) pool.push(n);
  for (let i = pool.length-1; i > 0; i--) { const j = Math.random()*(i+1)|0; [pool[i],pool[j]]=[pool[j],pool[i]]; }
  const drawn = new Set(pool.slice(0, BALLS));
  const hit = (col,row) => (col === 2 && row === 2) || drawn.has(c[col][row]);
  let lines = 0, firstLineAt = null;
  for (const L of LINES) if (L.every(([a,b]) => hit(a,b))) lines++;
  let all = true;
  for (let col = 0; col < 5; col++) for (let row = 0; row < 5; row++) if (!hit(col,row)) all = false;
  // when the first line landed
  const seen = new Set();
  for (let k = 0; k < BALLS; k++) {
    seen.add(pool[k]);
    const h = (col,row) => (col===2&&row===2) || seen.has(c[col][row]);
    if (LINES.some(L => L.every(([a,b]) => h(a,b)))) { firstLineAt = k+1; break; }
  }
  return { lines, all, firstLineAt };
}
const N = 200000;
const res = []; for (let i = 0; i < N; i++) res.push(play());
const tally = {};
for (const r of res) tally[r.lines] = (tally[r.lines]||0)+1;
console.log(`cards ${N}, ${BALLS} balls drawn`);
console.log('lines completed:');
for (const k of Object.keys(tally).sort((a,b)=>a-b))
  console.log(`  ${String(k).padStart(2)} lines   ${(100*tally[k]/N).toFixed(2)}%`);
console.log(`blackout:  ${(100*res.filter(r=>r.all).length/N).toFixed(3)}%  (1 in ${(N/res.filter(r=>r.all).length).toFixed(0)})`);
const fl = res.filter(r=>r.firstLineAt).map(r=>r.firstLineAt).sort((a,b)=>a-b);
console.log(`first line: ${(100*fl.length/N).toFixed(1)}% of cards, median at ball ${fl[fl.length/2|0]}, earliest ${fl[0]}`);
