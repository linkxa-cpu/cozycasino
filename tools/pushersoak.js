/* ===========================================================================
   What the coin pusher pays, measured.

   Every other cabinet in this game has a return that can be computed: the slot
   has a paytable and twelve stops, blackjack has a strategy chart, the wheel
   has 37 pockets. The pusher has none of that. Its return comes out of
   geometry and friction, so the only honest way to learn it is to run coins
   through the real physics and count what comes back.

   THIS PRODUCES A CURVE, NOT A NUMBER, and that is the point. The tray is
   seeded at the start of every visit -- it has to be, because a pusher with an
   empty tray pays nothing for the first several drops and a real one is always
   already loaded. That seed is free mass the player gets to shove, so a SHORT
   visit harvests it and pays enormously, while a long visit amortises it away
   and settles toward what the geometry actually pays per drop. One blended
   percentage would hide an assumption about how long a visit is, which is the
   opposite of what every other cabinet here does. The slot publishes per spin.
   The scratch card publishes per card. "Per visit" is not a real unit.

   So the cabinet publishes two numbers instead: the entry fee as a plain
   stated cost, and the per-drop return. This measures the second, across visit
   lengths, and works out where the entry has paid for itself.

   Usage: node tools/pushersoak.js [seedsPerLength]
   =========================================================================== */

const P = require('../pusher.js');

const SEEDS = parseInt(process.argv[2] || '60', 10);
const LENGTHS = [5, 10, 20, 40, 80, 160, 320, 640];
const GAP = 1.2;        // sim seconds between drops: a comfortable tapping pace
const SETTLE = 3.0;     // let the seeded tray come to rest before play
const PLAYOUT = 15.0;   // let the last drops finish falling

// One visit, from sitting down to walking away. The bed resets each visit, so
// every visit starts from a freshly seeded tray -- that is the cabinet's rule,
// not a convenience of the harness.
function visit(seed, drops) {
  const s = P.pusherMake(seed);
  P.pusherRun(s, SETTLE);
  for (let i = 0; i < drops; i++) {
    // scatter across the ramp mouth the way a player's taps would
    const x = P.PUSHERCFG.FIELD_W / 2 + (s.rnd() - 0.5) * 320;
    P.pusherDrop(s, x);
    P.pusherRun(s, GAP);
  }
  P.pusherRun(s, PLAYOUT);
  return { dropped: s.dropped, banked: s.banked, left: s.coins.length };
}

function mean(a) { return a.reduce((x, y) => x + y, 0) / a.length; }
function sd(a) { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) * (x - m)))); }

console.log(`coin pusher soak -- ${SEEDS} visits per length, seeded RNG, bed resets each visit\n`);
console.log('  drops   return/drop      sd      banked/visit   left on board');

const curve = [];
for (const L of LENGTHS) {
  const rets = [], banks = [], lefts = [];
  for (let k = 0; k < SEEDS; k++) {
    const r = visit(1000 + k, L);
    rets.push(100 * r.banked / r.dropped);
    banks.push(r.banked);
    lefts.push(r.left);
  }
  const m = mean(rets);
  curve.push({ L, ret: m, banked: mean(banks) });
  console.log(`  ${String(L).padStart(5)}   ${m.toFixed(1).padStart(8)}%  ${sd(rets).toFixed(1).padStart(6)}`
            + `   ${mean(banks).toFixed(1).padStart(12)}   ${mean(lefts).toFixed(1).padStart(13)}`);
}

// The asymptote is what the geometry pays once the seed no longer matters --
// the honest "per drop" figure to publish.
const tail = curve[curve.length - 1].ret;
console.log(`\n  per-drop return at the long end: ${tail.toFixed(2)}%`);

// The seed's worth, in coins: at any length, banked = seedValue + tail% * drops.
// Reading it off the longest two points keeps it out of the short-visit noise.
const a = curve[curve.length - 2], b = curve[curve.length - 1];
const slope = (b.banked - a.banked) / (b.L - a.L);
const seedWorth = b.banked - slope * b.L;
console.log(`  marginal return per drop:        ${(100 * slope).toFixed(2)}%`);
console.log(`  free coins from the seeded tray: ${seedWorth.toFixed(1)}`);

// What the player actually pays over a whole visit, fee included. The plan
// called for "the number of drops at which the entry has paid for itself",
// and that framing only works if a drop is +EV -- which it was, at 100.37%,
// before the gutters existed. With a real house edge every drop is -EV, so
// nothing ever "pays for itself" and there is no break-even to quote. What
// there IS, and what a player deserves to see, is that a SHORT visit is worse
// value, because the entry is spread over fewer drops. That is a table.
const perDrop = slope;
console.log('\n  total return over a visit, entry fee included (fee in coins):');
const fees = [5, 10, 20];
console.log('    drops ' + fees.map(f => ('fee ' + f).padStart(9)).join(''));
for (const L of [5, 10, 20, 40, 80, 160, 320]) {
  const banked = seedWorth + perDrop * L;
  const row = fees.map(f => (100 * banked / (f + L)).toFixed(1).padStart(8) + '%').join('');
  console.log('    ' + String(L).padStart(5) + row);
}
// The real exploit value is NOT the intercept of the long-run line: that
// understates it badly. Sit down, drop nothing, and let the pushers work the
// whole tray over a minute with nothing replacing it -- measured directly.
let harvest = 0;
for (let k = 0; k < 80; k++) {
  const h = P.pusherMake(40000 + k);
  P.pusherRun(h, 60);
  harvest += h.banked;
}
harvest /= 80;
console.log(`\n  sit down, drop nothing, wait a minute: ${harvest.toFixed(1)} coins come off the tray`);
console.log('  (the entry must exceed THIS, not the fitted intercept, or the visit farms itself)');
console.log('\n  sit-down-and-leave (seed harvested, no drops) nets:');
for (const f of fees) {
  const net = harvest - f;
  console.log(`    fee ${String(f).padStart(2)} coins: ${net >= 0 ? '+' : ''}${net.toFixed(1)} coins`
            + (net >= 0 ? '   <-- still free money, raise the fee' : '   priced out'));
}
