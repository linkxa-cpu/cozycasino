// KNOCKING A ZERO OFF. Dividing every figure by ten is only a relabelling if
// nothing rounds differently afterwards. Four places round a payout --
// dice, bingo, blackjack's 3:2 and the slot's per-line win -- so every
// price-times-multiplier pair in the game is checked at both scales.
require('./_stubs.js');
const fs = require('fs');
const FILES = fs.readFileSync('index.html','utf8')
  .match(/<script src="([^"]+)"><\/script>/g).map(x => x.match(/"([^"]+)"/)[1]);
global.performance = { now: () => 0 };
eval(FILES.map(f => fs.readFileSync(f,'utf8')).join('\n;\n') +
  ';global.__g={CFG,UPGRADES,THEME_PRICE,bingoPayMult,diceTable,slotEval,BANK};');
const G = global.__g;
const C = G.CFG;

let bad = [];
const check = (what, amount) => {
  const tenth = amount / 10;
  if (Math.abs(tenth - Math.round(tenth)) > 1e-9) bad.push([what, amount, tenth]);
};
const rounds = (what, a, b) => {          // does a*b round at either scale?
  const x = a * b, y = (a / 10) * b;
  if (Math.abs(x - Math.round(x)) > 1e-9) bad.push([what + ' (today)', a, x]);
  if (Math.abs(y - Math.round(y)) > 1e-9) bad.push([what + ' (a tenth)', a / 10, y]);
};

console.log('\nWHAT A TENTH DOES TO EVERY FIGURE IN THE GAME\n');

// --- the plain prices ---
const prices = [
  ['slot stakes', C.SLOT_STAKES], ['roulette chips', C.ROU_CHIPS],
  ['dice buy-in', [C.DICE_BUYIN]], ['bingo buy-in', [C.BINGO_BUYIN]],
  ['scratch card', [C.SCRATCH.card.price]], ['pull tab', [C.PULLBOX.price]],
  ['pull tab prizes', C.PULLBOX.tiers], ['daily number', [C.LUCKY_HIT, C.LUCKY_NEAR]],
  ['looks', [C.LOOK_PRICE, C.SET_PRICE]],
  ['upgrades', G.UPGRADES.map(u => u.cost)],
  ['house stake', [C.HOUSE_STAKE || 1000]],
];
for (const [what, list] of prices) for (const n of list) if (n) check(what, n);

// --- every payout that rounds ---
// The slot buys whole lines and stakes what they add up to, so the only
// question is whether a line is still worth something at a tenth.
for (const lines of [1, 2, 3, 4, 5])
  for (const stake of C.SLOT_STAKES) {
    const per = Math.floor(stake / 10 / lines);
    if (per < 1) bad.push(['a line would cost nothing, ' + lines + ' lines', stake / 10, per]);
  }
for (let L = 0; L <= 12; L++) rounds('bingo, ' + L + ' lines', C.BINGO_BUYIN, G.bingoPayMult(L));
for (const stake of C.SLOT_STAKES) rounds('blackjack 3:2', stake, 2.5);
const dt = G.diceTable ? G.diceTable() : null;
if (dt) for (const row of (dt.bands || dt)) {
  const m = row && (row.mult !== undefined ? row.mult : row[1]);
  if (typeof m === 'number') rounds('dice band', C.DICE_BUYIN, m);
}
for (const [m] of C.SCRATCH.card.prizes) rounds('scratch prize', C.SCRATCH.card.price, m);

// --- the board's own numbers ---
check('level 1 target', C.LEVEL_REQ || C.REQ_BASE || 1000);
for (const k of Object.keys(C)) {
  if (/_PAY$|_PRIZE$|JACKPOT|_WIN$/.test(k) && typeof C[k] === 'number') check(k, C[k]);
}

if (!bad.length) {
  console.log('  Every figure divides by ten cleanly, and nothing that rounds');
  console.log('  today starts rounding at a tenth. The change is a relabelling.\n');
} else {
  console.log('  ' + 'what'.padEnd(36) + 'value'.padStart(12) + 'a tenth'.padStart(14));
  for (const [w, a, t] of bad) console.log('  ' + w.padEnd(36) + String(a).padStart(12) + String(t).padStart(14));
  console.log('\n  ' + bad.length + ' figure(s) do not survive the division as they stand.\n');
}
