// The slot splits the stake between the lit lines and rounds each line's win.
// So the published 93.34% is only exact when the stake divides by the lines.
// Every stake and line count, at today's scale and at a tenth, over all
// 1,728 reel combinations -- the same enumeration the published figure uses.
require('./_stubs.js');
const fs = require('fs');
const FILES = fs.readFileSync('index.html','utf8')
  .match(/<script src="([^"]+)"><\/script>/g).map(x => x.match(/"([^"]+)"/)[1]);
global.performance = { now: () => 0 };
eval(FILES.map(f => fs.readFileSync(f,'utf8')).join('\n;\n') +
  ';global.__g={CFG,slotEval,slotStops:(typeof STOPS!=="undefined"?STOPS:null)};');
const G = global.__g, C = G.CFG;

// every combination of the three reels
function rtp(stake, lines) {
  let staked = 0, won = 0, n = 0;
  const S = 12;
  for (let a = 0; a < S; a++) for (let b = 0; b < S; b++) for (let c = 0; c < S; c++) {
    const r = G.slotEval([a, b, c], lines, stake);
    staked += (r.staked !== undefined ? r.staked : stake); won += r.win; n++;
  }
  return { rtp: 100 * won / staked, n: n };
}

console.log('\nTHE SLOT AT BOTH SCALES  (all 1,728 reel combinations each)\n');
console.log('  ' + 'stake'.padStart(8) + 'lines'.padStart(7) + 'per line'.padStart(11) +
            'return'.padStart(10) + '   |' + 'stake'.padStart(8) + 'per line'.padStart(11) + 'return'.padStart(10) + '  drift');
let worst = 0;
for (const stake of C.SLOT_STAKES) {
  for (const lines of [1, 2, 3, 4, 5]) {
    const a = rtp(stake, lines), b = rtp(stake / 10, lines);
    const d = b.rtp - a.rtp;
    if (Math.abs(d) > Math.abs(worst)) worst = d;
    console.log('  ' + String(stake).padStart(8) + String(lines).padStart(7) +
      (stake / lines).toFixed(2).padStart(11) + a.rtp.toFixed(2).padStart(9) + '%   |' +
      String(stake / 10).padStart(8) + (stake / lines / 10).toFixed(2).padStart(11) +
      b.rtp.toFixed(2).padStart(9) + '%' + (d >= 0 ? '  +' : '  ') + d.toFixed(2));
  }
}
console.log('\n  published: ' + C.SLOT_RTP.toFixed(2) + '%');
console.log('  worst drift a tenth introduces: ' + worst.toFixed(2) + ' points\n');
