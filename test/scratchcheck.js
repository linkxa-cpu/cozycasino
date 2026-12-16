/* The scratchers, through the shipped code. Three things to establish: that
   the return matches the published figure, that every layout agrees with the
   prize it was drawn for, and -- the one that matters most -- that losing
   cards are not seeded with near misses. */
const fs = require('fs'); require('./_stubs.js');
const FILES = fs.readFileSync('index.html','utf8')
  .match(/<script src="([^"]+)"><\/script>/g).map(x => x.match(/"([^"]+)"/)[1]);
eval(FILES.map(f => fs.readFileSync(f,'utf8')).join('\n;\n') +
     ';global.G={scPickPrize,scLayout,CFG};');
const G = global.G, N = 400000;

for (const kind of ['card', 'tab']) {
  const spec = G.CFG.SCRATCH[kind], S = G.CFG.SYMS;
  const stated = spec.prizes.reduce((a, [m, p]) => a + m * p, 0) * 100;
  let paid = 0, wins = 0, ahead = 0, bad = 0;
  const topSym = spec.prizes.length - 1;
  let losers = 0, loserTopPairs = 0, loserAnyPair = 0;
  const seen = {};
  for (let i = 0; i < N; i++) {
    const mult = G.scPickPrize(kind);
    const cells = G.scLayout(kind, mult);
    paid += mult; if (mult) wins++; if (mult > 1) ahead++;
    seen[mult] = (seen[mult] || 0) + 1;
    const c = new Array(S).fill(0);
    for (const x of cells) c[x]++;
    const triples = c.filter(v => v >= 3).length;
    if (mult > 0) {
      const sym = Math.min(S - 1, spec.prizes.findIndex(p => p[0] === mult));
      if (triples !== 1 || c[sym] !== 3) bad++;          // the layout must agree with the prize
    } else {
      if (triples !== 0) bad++;                          // a loser must not contain a win
      losers++;
      if (c[topSym] === 2) loserTopPairs++;
      if (c.some(v => v === 2)) loserAnyPair++;
    }
  }
  console.log('\n=== ' + spec.name + ' ($' + spec.price.toLocaleString() + ') ===');
  console.log('  published        ' + stated.toFixed(2) + '%');
  console.log('  measured         ' + (paid / N * 100).toFixed(2) + '%   over ' + N.toLocaleString() + ' cards');
  console.log('  pays anything    ' + (wins / N * 100).toFixed(2) + '%   (panel says ' +
              (spec.prizes.reduce((a, [, p]) => a + p, 0) * 100).toFixed(1) + '%)');
  console.log('  comes out ahead  ' + (ahead / N * 100).toFixed(2) + '%');
  console.log('  layouts disagreeing with their prize: ' + bad);
  // the near-miss test: on a losing card, how often do two of the TOP symbol
  // show up? Engineered cards do this far more than chance would.
  const expected = (() => {           // chance, conditioned only on no triple
    let hit = 0, tot = 0;
    for (let i = 0; i < 200000; i++) {
      const c = new Array(S).fill(0);
      for (let k = 0; k < spec.cells; k++) c[(Math.random() * S) | 0]++;
      if (c.some(v => v >= 3)) continue;
      tot++; if (c[topSym] === 2) hit++;
    }
    return hit / tot * 100;
  })();
  console.log('  losing cards showing TWO of the top symbol: ' +
              (loserTopPairs / losers * 100).toFixed(2) + '%  (chance alone: ' + expected.toFixed(2) + '%)');
  console.log('  losing cards showing any pair at all: ' + (loserAnyPair / losers * 100).toFixed(1) + '%');
}
