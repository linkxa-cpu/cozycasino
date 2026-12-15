// RTP for both new cabinets, run through the SHIPPED code rather than a copy.
require('./_stubs.js');
const fs = require('fs');
const FILES = ['cfg.js','board.js','audio.js','art.js','loop.js','input.js',
               'floor.js','slot.js','roulette.js','dice.js','bingo.js','boot.js'];
eval(fs.readFileSync.length && FILES.map(f => fs.readFileSync(f,'utf8')).join('\n;\n') +
  ';global.__g = { CFG, bingoCard, BINGO_LINES, bingoPayMult, bIdx, diceScore, diceTotal, dicePayMult, DICE_CATS, rnd };');
const G = global.__g;

// ---- bingo ----
const N = 200000; let tot = 0, any = 0;
const tally = {};
for (let k = 0; k < N; k++) {
  const cells = G.bingoCard();
  const pool = []; for (let n = 1; n <= 75; n++) pool.push(n);
  for (let i = pool.length-1; i > 0; i--) { const j = G.rnd(i+1); const t = pool[i]; pool[i]=pool[j]; pool[j]=t; }
  const drawn = new Set(pool.slice(0, G.CFG.BINGO_BALLS));
  const daub = cells.map(v => v === 0 || drawn.has(v));
  let lines = 0;
  for (const L of G.BINGO_LINES) if (L.every(i => daub[i])) lines++;
  const m = G.bingoPayMult(lines);
  tally[lines] = (tally[lines]||0)+1;
  tot += m; if (m) any++;
}
console.log(`BINGO  ${N} cards, ${G.CFG.BINGO_BALLS} balls`);
for (const k of Object.keys(tally).sort((a,b)=>a-b))
  console.log(`   ${k} lines  ${(100*tally[k]/N).toFixed(2)}%  pays ${G.bingoPayMult(+k)}x`);
console.log(`   measured RTP ${(100*tot/N).toFixed(1)}%   displayed ${G.CFG.BINGO_RTP}%   ` +
            (Math.abs(100*tot/N - G.CFG.BINGO_RTP) < 1.5 ? 'MATCH' : 'MISMATCH'));
console.log(`   pays at all  ${(100*any/N).toFixed(1)}% of cards`);
