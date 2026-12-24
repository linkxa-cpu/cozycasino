/* Weeks of the free coin pusher, headless, through the shipped physics.

   Coins are conserved, so there is no return to find. What is worth measuring
   is everything conservation does not promise:
     - does a day's money actually come OUT in a day, or sit there?
     - can a permanent deck ever clog, so that a top-up or a hand is refused?
     - does firing bronze ever cost the player silver?
     - what does unlimited bronze pay an hour?

   Usage: node tools/pushersoak.js [days] [players]                          */
const fs = require('fs'), path = require('path');
const P = require('../pusher.js');
const src = fs.readFileSync(path.join(__dirname, '../cfg.js'), 'utf8');
const CFG = new Function(src + ';return CFG;')();
const PAY = CFG.PUSHER_PAYS, DAYS = +process.argv[2] || 42, WHO = +process.argv[3] || 6;
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;

function play(who, bronze, gap, linger) {
  let s = P.pusherMake(9000 + who);
  const start = s.coins.length;
  const r = { cash: [], bronze: 0, silver: 0, gold: 0, refused: 0, short: 0, max: 0, worth: 0 };
  const take = () => { let c = 0; for (const o of s.out) { c += PAY[o.tier]; r[['bronze', 'silver', 'gold'][o.tier]]++; } s.out.length = 0; return c; };
  let added = 0;
  for (let d = 0; d < DAYS; d++) {
    const seed = 1e6 + d * 7919;
    s.posts = process.env.POSTS ? +process.env.POSTS : d % P.PUSHERCFG.POSTS.length;
    const n0 = s.coins.length;
    const hg = P.pusherTopUp(s, seed, CFG.PUSHER_TOPUP);
    const laid = s.coins.length - n0; added += laid;
    if (laid !== CFG.PUSHER_TOPUP + 1) r.short++;
    let cash = 0;
    const hand = [].concat(hg ? [2] : [], new Array(CFG.PUSHER_HAND).fill(1), new Array(bronze).fill(0));
    for (const tier of hand) {
      if (P.pusherDrop(s, 300 + (s.rnd() - .5) * 500, tier)) added++; else r.refused++;
      P.pusherRun(s, gap); cash += take(); r.max = Math.max(r.max, s.coins.length);
    }
    P.pusherRun(s, linger); cash += take(); r.cash.push(cash);
    // every night goes through the save file
    s = Object.assign(P.pusherUnpack(JSON.parse(JSON.stringify(P.pusherPack(s))), 5 + d), { banked: s.banked });
  }
  r.worth = s.coins.reduce((t, c) => t + PAY[c.tier], 0);
  if (start + added !== s.banked + s.coins.length) throw new Error('coins were not conserved');
  r.end = s.coins.length;
  return r;
}
console.log(DAYS + ' days, ' + WHO + ' players each, saved and reloaded every night\n');
console.log('  how they play                    paid/day   day 1   silver/day  gold/day  bronze/day  most on deck  end deck  refused  short top-ups');
for (const [name, b, gap, linger] of [
  ['hand only, leaves at once', 0, 1.2, 2], ['hand only, waits a minute', 0, 1.2, 60],
  ['hand fast, leaves at once', 0, .45, 0], ['hand + 40 bronze', 40, 1.2, 10],
  ['hand + 150 bronze', 150, 1.2, 10], ['hand + 300 bronze, flat out', 300, .45, 0]]) {
  const rs = []; for (let k = 0; k < WHO; k++) rs.push(play(k, b, gap, linger));
  const f = (g, n, d) => g(rs).toFixed(d || 0).padStart(n);
  console.log('  ' + name.padEnd(31) + f(x => mean(x.map(r => mean(r.cash))), 10) + f(x => mean(x.map(r => r.cash[0])), 8)
    + f(x => mean(x.map(r => r.silver / DAYS)), 13, 1) + f(x => mean(x.map(r => r.gold / DAYS)), 10, 2) + f(x => mean(x.map(r => r.bronze / DAYS)), 12, 1)
    + f(x => Math.max(...x.map(r => r.max)), 14) + f(x => mean(x.map(r => r.end)), 10) + f(x => x.reduce((t, r) => t + r.refused, 0), 9) + f(x => x.reduce((t, r) => t + r.short, 0), 15));
}
console.log('\n  bronze alone, an hour of it:');
for (const [n, gap] of [['steady, one every 1.6s', 1.6], ['as fast as the slot takes', CFG.PUSHER_GAP_MS / 1000]]) {
  const s = P.pusherMake(3); let ok = 0;
  for (let t = 0; t < 3600; t += gap) { if (P.pusherDrop(s, 300 + (s.rnd() - .5) * 500, 0)) ok++; P.pusherRun(s, gap); }
  console.log('    ' + n.padEnd(28) + '$' + (s.banked * PAY[0]).toLocaleString());
}
