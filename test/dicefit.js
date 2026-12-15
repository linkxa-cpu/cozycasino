// Two standards of play, measured through the shipped scoring, then a band
// table fitted so the BETTER one lands just under 100%. A fixed paytable
// cannot pay the same to everybody: a good player's scores stochastically
// dominate a casual one's, so any table that rises with score pays them more.
// The only dial is how steeply it rises, and a flatter table narrows the gap
// at the cost of rewarding skill less.
const fs = require('fs');
require('./_stubs.js');
const FILES = fs.readFileSync('index.html','utf8')
  .match(/<script src="([^"]+)"><\/script>/g).map(x => x.match(/"([^"]+)"/)[1]);
eval(FILES.map(f => fs.readFileSync(f,'utf8')).join('\n;\n') +
     ';global.G={diceScore,diceTotal,DICE_CATS,CFG};');
const G = global.G, CATS = G.DICE_CATS.map(c => c.k);

let s = 0x2545f491;
const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0;
  let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const r6 = () => 1 + (rnd() * 6 | 0);
const cnt = d => { const c = [0,0,0,0,0,0,0]; for (const x of d) c[x]++; return c; };
const PAR = {ones:2,twos:4,threes:8,fours:11,fives:14,sixes:18,three:22,four:13,
             full:15,small:22,large:11,five:9,chance:22};

function keep(d, open) {
  const c = cnt(d);
  let bf = 1; for (let f = 2; f <= 6; f++) if (c[f] > c[bf] || (c[f] === c[bf] && f > bf)) bf = f;
  if (c[bf] <= 2 && (open.has('small') || open.has('large'))) {
    for (const st of [1,2,3]) { let h = 0; for (let f = st; f < st+4; f++) if (c[f]) h++;
      if (h === 4) { const o = [], u = new Set();
        for (const x of d) if (x >= st && x < st+4 && !u.has(x)) { o.push(x); u.add(x); } return o; } }
  }
  return d.filter(x => x === bf);
}
function game(rolls, smart) {
  const open = new Set(CATS); let up = 0, tot = 0;
  for (let rd = 0; rd < 13; rd++) {
    let d = [0,0,0,0,0].map(r6);
    for (let i = 0; i < rolls - 1; i++) { const k = keep(d, open); d = k.concat(Array(5-k.length).fill(0).map(r6)); }
    let b = null, bv = -1e9;
    for (const c of open) {
      const v = G.diceScore(c, d);
      let s2 = smart ? v - PAR[c] : v;
      if (smart) { const i = CATS.indexOf(c); if (i < 6 && v >= (i+1)*3) s2 += 4; }
      if (s2 > bv) { bv = s2; b = c; }
    }
    const got = G.diceScore(b, d);
    open.delete(b); tot += got; if (CATS.indexOf(b) < 6) up += got;
  }
  return tot + (up >= 63 ? 35 : 0);
}
const N = 150000;
const dist = (rolls, smart) => { const o = []; for (let i = 0; i < N; i++) o.push(game(rolls, smart)); return o.sort((a,b)=>a-b); };

// a table of [threshold, multiplier]; multipliers scaled by f and rounded to .1
const ret = (out, bands, f) => {
  let tot = 0;
  for (const sc of out) { for (const [a, m] of bands) if (sc >= a) { tot += Math.max(.1, Math.round(m*f*10)/10); break; } }
  return tot / out.length * 100;
};
function fitTo(out, bands, target) {
  let lo = .01, hi = 60;
  for (let i = 0; i < 90; i++) { const mid = (lo+hi)/2; if (ret(out, bands, mid) < target) lo = mid; else hi = mid; }
  return bands.map(([a,m]) => [a, Math.max(.1, Math.round(m*lo*10)/10)]);
}
const mean = a => a.reduce((x,y)=>x+y,0)/a.length;

for (const rolls of [3, 4]) {
  const casual = dist(rolls, false), good = dist(rolls, true);
  console.log(`\n== ${rolls} rolls ==  casual mean ${mean(casual).toFixed(0)}, good mean ${mean(good).toFixed(0)}`);
  // steep (what ships today) vs gentle, both fitted so GOOD play lands at 97%
  // four rolls scores about 25 points higher, so its thresholds move up with
  // it rather than its payouts moving down: "higher targets" reads better
  // than "smaller prizes" for what is supposed to be the easier mode
  const sh = rolls === 4 ? 25 : 0;
  const SHAPES = {
    'gentle': [[300+sh,2.6],[275+sh,2.2],[250+sh,1.8],[225+sh,1.5],[200+sh,1.2],[175+sh,1],[150+sh,.7]]
  };
  // fit so the PLAIN standard lands near 90: the cabinet is meant to reward
  // skill, so the question is how wide the gap is, not whether there is one
  for (const [name, shape] of Object.entries(SHAPES)) {
    const bands = fitTo(casual, shape, 90);
    console.log(`  ${name.padEnd(22)} plain ${ret(casual,bands,1).toFixed(0)}%  well ${ret(good,bands,1).toFixed(0)}%  ` +
                `| ${JSON.stringify(bands)}`);
  }
}
