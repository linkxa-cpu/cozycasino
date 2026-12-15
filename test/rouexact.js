/* Every bet the roulette offers, enumerated over all 37 pockets through the
   shipped bet list and the shipped payouts. The floor advertises 97.3% for
   every bet and nothing has ever checked it: a payout one short, or a bet
   covering the wrong count of numbers, would be invisible otherwise. */
const fs = require('fs'); require('./_stubs.js');
const FILES = fs.readFileSync('index.html','utf8')
  .match(/<script src="([^"]+)"><\/script>/g).map(x => x.match(/"([^"]+)"/)[1]);
eval(FILES.map(f => fs.readFileSync(f,'utf8')).join('\n;\n') +
     ';global.G={rouBetsFor,ROU_OUTSIDE,ROU_PAYS,ROU_WHEEL,CFG};');
const G = global.G;
// every inside bet reachable by tapping a pocket, plus every outside bet
const bets = [], key = b => b.type + ':' + b.nums.slice().sort((x,y)=>x-y).join(',');
const have = new Set();
for (let n = 0; n <= 36; n++)
  for (const b of G.rouBetsFor(n)) if (!have.has(key(b))) { have.add(key(b)); bets.push(b); }
for (const b of G.ROU_OUTSIDE()) if (!have.has(key(b))) { have.add(key(b)); bets.push(b); }
console.log('the wheel has ' + G.ROU_WHEEL.length + ' pockets');
console.log(bets.length + ' distinct bets offered\n');
const seen = {}; let worst = null, best = null;
for (const b of bets) {
  const n = b.nums.length;
  // one unit staked; a win returns stake + pays*stake, so the return is
  // (pays+1) * (covered / 37)
  const ret = (b.pays + 1) * n / 37 * 100;
  const key = b.type;
  if (!seen[key]) seen[key] = { n: n, pays: b.pays, ret: ret, count: 0 };
  seen[key].count++;
  if (!worst || ret < worst.ret) worst = { label: b.label, ret: ret, type: b.type };
  if (!best  || ret > best.ret)  best  = { label: b.label, ret: ret, type: b.type };
  // a bet whose covered count does not match its type is a real fault
  const EXPECT = { straight:1, split:2, street:3, corner:4, sixline:6, column:12, dozen:12, even:18 };
  if (EXPECT[b.type] !== undefined && EXPECT[b.type] !== n)
    console.log('  MISMATCH: ' + b.label + ' is a ' + b.type + ' but covers ' + n + ' numbers, not ' + EXPECT[b.type]);
}
console.log('type       covers  pays   return    how many');
for (const k of Object.keys(seen)) {
  const s = seen[k];
  console.log('  ' + k.padEnd(9) + String(s.n).padStart(5) + String(s.pays).padStart(7) +
              '   ' + s.ret.toFixed(3) + '%' + String(s.count).padStart(9));
}
console.log('\nlowest  ' + worst.ret.toFixed(3) + '%  (' + worst.label + ')');
console.log('highest ' + best.ret.toFixed(3) + '%  (' + best.label + ')');
console.log('the floor advertises 97.3% for every bet');
console.log('true single-zero figure is 36/37 = ' + (36/37*100).toFixed(3) + '%');
