"use strict";

/* ============================ poker hands ============================
   Pure ranking, no screen and no money, so a table with real people can use
   the same code later. Cards are { r, s }: r 0 is the ace, 10 to 12 are J Q K,
   s is the suit. Inside, a card is one number: rank * 4 + suit, ace high. */
const PK_NONE = 0, PK_JACKS = 1, PK_TWO = 2, PK_TRIPS = 3, PK_STRAIGHT = 4, PK_FLUSH = 5,
      PK_FULL = 6, PK_QUADS = 7, PK_SFLUSH = 8, PK_ROYAL = 9;
const pkInt = c => (c.r + 12) % 13 * 4 + c.s;
const pkBits = m => { let n = 0; while (m) { m &= m - 1; n++; } return n; };
// Counting ranks would be the obvious way. This runs a million times for one
// hint, so it reads the shape off two bitmasks: ranks present, ranks present
// an odd number of times.
function pkCat(a, b, c, d, e) {
  const A = 1 << (a >> 2), B = 1 << (b >> 2), C = 1 << (c >> 2), D = 1 << (d >> 2), E = 1 << (e >> 2);
  const m = A | B | C | D | E, x = A ^ B ^ C ^ D ^ E, n = pkBits(m);
  if (n === 5) {
    const flush = (a & 3) === (b & 3) && (a & 3) === (c & 3) && (a & 3) === (d & 3) && (a & 3) === (e & 3);
    const straight = m === (m & -m) * 31 || m === 0x100F;      // or ace to five
    if (flush && straight) return m === 0x1F00 ? PK_ROYAL : PK_SFLUSH;
    return flush ? PK_FLUSH : straight ? PK_STRAIGHT : PK_NONE;
  }
  if (n === 4) return (m & ~x) >= 1 << 9 ? PK_JACKS : PK_NONE;
  if (n === 3) return pkBits(x) === 1 ? PK_TWO : PK_TRIPS;
  const k = (A === B) + (A === C) + (A === D) + (A === E);
  return k === 0 || k === 3 ? PK_QUADS : PK_FULL;
}
const pkHand = cards => pkCat.apply(null, cards.map(pkInt));

/* The best cards to hold, worked out exactly: every way of holding, against
   every set of cards that could come. Returns { mask, ev } with ev in stakes. */
function pkBestHold(cards, pays) {
  const h = cards.map(pkInt), left = [];
  for (let i = 0; i < 52; i++) if (h.indexOf(i) < 0) left.push(i);
  const ev = mask => {
    const k = [];
    for (let i = 0; i < 5; i++) if (mask >> i & 1) k.push(h[i]);
    let sum = 0, n = 0;
    const go = (from, need) => {
      if (!need) { sum += pays[pkCat(k[0], k[1], k[2], k[3], k[4])]; n++; return; }
      for (let i = from; i <= 47 - need; i++) { k.push(left[i]); go(i + 1, need - 1); k.pop(); }
    };
    go(0, 5 - k.length);
    return sum / n;
  };
  let best = { mask: 0, ev: -1 };
  for (let mask = 31; mask > 0; mask--) {
    const v = ev(mask);
    if (v > best.ev + 1e-12) best = { mask: mask, ev: v };
  }
  // Throwing all five away is a million and a half draws to count, and it is
  // never worth more than .37. Only count it when it could win.
  if (best.ev < .37) { const v = ev(0); if (v > best.ev) best = { mask: 0, ev: v }; }
  return best;
}
