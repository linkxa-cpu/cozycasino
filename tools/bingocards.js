// Buying more cards must not change what a CARD returns. Each one is a
// separate buy-in paid on its own ladder, so expected value is linear and
// only the spread of a session should move. Measured rather than asserted.
require('./_stubs.js');
const fs = require('fs');
const FILES = fs.readFileSync('index.html','utf8')
  .match(/<script src="([^"]+)"><\/script>/g).map(x => x.match(/"([^"]+)"/)[1]);
global.performance = { now: () => 0 };
eval(FILES.map(f => fs.readFileSync(f,'utf8')).join('\n;\n') +
  ';global.__g={bingoCard,bingoLinesDone,bingoPayMult,bIdx,BINGO_LINES,CFG,BANK};');
const G = global.__g;

function session(nCards, balls) {
  const pool = [];
  for (let n = 1; n <= 75; n++) pool.push(n);
  for (let i = pool.length - 1; i > 0; i--) { const j = (Math.random()*(i+1))|0;
    const t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
  const drawn = new Set(pool.slice(0, balls));
  let won = 0, lines = 0;
  for (let k = 0; k < nCards; k++) {
    const cells = G.bingoCard();
    const daub = new Array(25).fill(false);
    daub[G.bIdx(2,2)] = true;
    for (let i = 0; i < 25; i++) if (drawn.has(cells[i])) daub[i] = true;
    const L = G.bingoLinesDone({ daub: daub });
    lines += L;
    won += Math.round(G.CFG.BINGO_BUYIN * G.bingoPayMult(L));
  }
  return { won: won, staked: G.CFG.BINGO_BUYIN * nCards, lines: lines };
}

const R = +process.argv[2] || 400000;
console.log('\nDOES BUYING MORE CARDS CHANGE WHAT A CARD PAYS?  (' + R.toLocaleString() + ' sessions each)\n');
console.log('  ' + 'balls'.padEnd(7) + 'cards'.padStart(6) + 'return'.padStart(10) +
            'lines a card'.padStart(14) + 'sessions with nothing'.padStart(23));
// bingoPayMult reads its ladder off BANK.balls, not off any argument. Set the
// draw length on the BANK or every row below is paid on the 40-ball ladder --
// which is exactly the false alarm the first run of this produced.
G.BANK.owned = ['draw'];
for (const balls of G.CFG.BINGO_BALL_CHOICES || [40]) {
  G.BANK.balls = balls;
  for (const n of [1, 2, 3]) {
    let w = 0, s = 0, L = 0, dry = 0;
    for (let i = 0; i < R; i++) {
      const r = session(n, balls);
      w += r.won; s += r.staked; L += r.lines; if (!r.won) dry++;
    }
    console.log('  ' + String(balls).padEnd(7) + String(n).padStart(6) +
      (100*w/s).toFixed(2).padStart(9) + '%' + (L/R/n).toFixed(3).padStart(14) +
      ((100*dry/R).toFixed(1) + '%').padStart(23));
  }
}
console.log('\n  return is per DOLLAR STAKED, so it is comparable across the rows\n');
