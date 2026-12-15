// A competent-but-casual player, to get the score distribution the paytable
// has to be priced against. Keeps the biggest group, chases a straight when
// four of one are already there, and spends a dead roll on the cheapest box.
const r6 = () => 1 + (Math.random() * 6 | 0);
const counts = d => { const c = [0,0,0,0,0,0,0]; for (const x of d) c[x]++; return c; };
const sum = d => d.reduce((a,b) => a+b, 0);
const runLen = c => { let best = 0, run = 0;
  for (let f = 1; f <= 6; f++) { if (c[f]) { run++; best = Math.max(best, run); } else run = 0; } return best; };

const CATS = ['ones','twos','threes','fours','fives','sixes',
              'three','four','full','small','large','five','chance'];
function scoreIn(cat, d) {
  const c = counts(d), s = sum(d);
  const i = CATS.indexOf(cat);
  if (i < 6) return c[i+1] * (i+1);
  const mx = Math.max(...c.slice(1));
  switch (cat) {
    case 'three':  return mx >= 3 ? s : 0;
    case 'four':   return mx >= 4 ? s : 0;
    case 'full':   return (mx === 5 || (mx === 3 && c.slice(1).includes(2))) ? 25 : 0;
    case 'small':  return runLen(c) >= 4 ? 30 : 0;
    case 'large':  return runLen(c) >= 5 ? 40 : 0;
    case 'five':   return mx === 5 ? 50 : 0;
    case 'chance': return s;
  }
}
function keep(d, open) {
  const c = counts(d);
  let bf = 1; for (let f = 2; f <= 6; f++) if (c[f] > c[bf] || (c[f] === c[bf] && f > bf)) bf = f;
  // chase a straight only when four of one are already on the table and a
  // straight box is still open
  if (c[bf] <= 2 && (open.has('small') || open.has('large'))) {
    for (const start of [1,2,3]) {
      let have = 0; for (let f = start; f < start+4; f++) if (c[f]) have++;
      if (have === 4) { const out = []; const used = new Set();
        for (const x of d) if (x >= start && x < start+4 && !used.has(x)) { out.push(x); used.add(x); }
        return out; }
    }
  }
  return d.filter(x => x === bf);
}
function playGame() {
  const open = new Set(CATS);
  let upper = 0, total = 0;
  for (let round = 0; round < 13; round++) {
    let d = [0,0,0,0,0].map(r6);
    for (let roll = 0; roll < 2; roll++) {
      const k = keep(d, open);
      d = k.concat(Array(5 - k.length).fill(0).map(r6));
    }
    let best = null, bestV = -1;
    for (const cat of open) {
      const v = scoreIn(cat, d);
      if (v > bestV) { bestV = v; best = cat; }
    }
    if (bestV === 0) { for (const cat of ['ones','twos','three','four','five','full','large','small','threes','fours','fives','sixes','chance'])
                         if (open.has(cat)) { best = cat; break; } bestV = scoreIn(best, d); }
    open.delete(best);
    total += bestV;
    if (CATS.indexOf(best) < 6) upper += bestV;
  }
  if (upper >= 63) total += 35;
  return total;
}
const N = 200000, out = [];
for (let i = 0; i < N; i++) out.push(playGame());
out.sort((a,b) => a-b);
const pct = p => out[Math.floor(N*p)];
console.log(`games ${N}   mean ${(sum(out)/N).toFixed(1)}`);
console.log(`p5 ${pct(.05)}  p25 ${pct(.25)}  median ${pct(.5)}  p75 ${pct(.75)}  p95 ${pct(.95)}  p99 ${pct(.99)}  max ${out[N-1]}`);
console.log('\nshare of games reaching each threshold:');
for (const t of [100,150,175,200,225,250,275,300,350,400]) {
  const n = out.filter(x => x >= t).length;
  console.log(`  >= ${String(t).padStart(3)}   ${(100*n/N).toFixed(2)}%   (1 in ${(N/n).toFixed(1)})`);
}

// ---- price a table against the measured distribution ----
const TABLE = [[300, 6], [275, 4.1], [250, 3.1], [225, 2.3], [200, 1.6], [175, 1.0], [150, 0.5]];
const payFor = sc => { for (const [t, m] of TABLE) if (sc >= t) return m; return 0; };
const paid = out.map(payFor);
console.log('\n--- paytable, multiples of the buy-in ---');
for (const [t, m] of [...TABLE].reverse()) {
  const n = out.filter(x => payFor(x) === m).length;
  console.log(`  ${String(t).padStart(3)}+ ${String(m).padStart(5)}x   ${(100*n/N).toFixed(2)}% of games`);
}
console.log(`  under 150      0x   ${(100*out.filter(x=>x<150).length/N).toFixed(2)}% of games`);
console.log(`\nreturn to a competent player: ${(100*sum(paid)/N).toFixed(1)}%`);
console.log(`anything back at all:         ${(100*paid.filter(x=>x>0).length/N).toFixed(1)}% of games`);
// what a stronger player would see: shift the whole distribution up
for (const lift of [20, 40, 60, 75]) {
  const p = out.map(x => payFor(x + lift));
  console.log(`if they averaged ${(sum(out)/N + lift).toFixed(0)}: ${(100*sum(p)/N).toFixed(0)}%`);
}
