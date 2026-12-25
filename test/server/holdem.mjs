// the poker table's own rules: ranking, betting, side pots, going away, and how the dealer plays
import * as H from '../../live/holdem.js';
let n = 0, bad = 0; const t = (w, a, b) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.log('FAIL', w, 'got', JSON.stringify(a), 'want', JSON.stringify(b)); } };
const C = s => s.split(' ').map(x => ({ r: 'A23456789TJQK'.indexOf(x[0]), s: 'cdhs'.indexOf(x[1]) })), K = s => H.hdKind(H.hdScore(C(s)));
t('kinds', ['Ac Kd 9h 5s 3c 2d 7h', 'Ac Ad 9h 5s 3c 2d 7h', 'Ac Ad 9h 9s 3c 3d 7h', 'Ac Ad Ah 5s 3c 2d 7h', 'Ac 2d 3h 4s 5c Kd Kh', 'Ac Kc 9c 5c 3c 2d 7h', 'Ac Ad Ah 5s 5c 2d 2h', 'Ac Ad Ah As 5c 5d 5h', '9c 8c 7c 6c 5c Ad Ah', 'Ac Kc Qc Jc Tc 9c 8c'].map(K), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
const S = s => H.hdScore(C(s)); t('kickers', [S('Ac Ad Kh 5s 3c') > S('Ah As Qh 5d 3d'), S('Ac 2d 3h 4s 5c') < S('2d 3h 4s 5c 6d'), S('Kc Kd 2h 2s Ac') === S('Kh Ks 2c 2d Ad'), S('Ac Ad Kc Kd Qc Qd 2h') === S('Ac Ad Kc Kd Qc 3d 2h')], [true, true, true, true]);
// every five-card hand, against the known counts
const cnt = new Array(10).fill(0), D = Array.from({ length: 52 }, (_, i) => ({ r: i % 13, s: i / 13 | 0 }));
for (let a = 0; a < 48; a++) for (let b = a + 1; b < 49; b++) for (let c = b + 1; c < 50; c++) for (let d = c + 1; d < 51; d++) for (let e = d + 1; e < 52; e++) cnt[H.hdKind(H.hdScore([D[a], D[b], D[c], D[d], D[e]]))]++;
t('all 2,598,960 hands', cnt, [1302540, 1098240, 123552, 54912, 10200, 5108, 3744, 624, 36, 4]);
// side pots, by hand: 100 all in with the best, 300 second best, 500 worst
{ const T = H.hdNew(); T.buy = 500; T.who = ['1', '2', '3']; for (const [u, c] of [['1', 0], ['2', 0], ['3', 0]]) T.seats[u] = { chips: c, out: false, gone: 0, quit: false };
  const st = (c, put) => ({ cards: C(c), bet: 0, put, folded: false, allin: true, acted: true }); T.hand = { ids: ['1', '2', '3'], board: C('2c 7d 9h Js 3c'), deck: [], street: 3, st: { 1: st('Ac Ad', 100), 2: st('Kc Kd', 300), 3: st('Qc Qd', 500) } };
  H.hdEnd(T, 0); t('side pots', T.hand.res.map(r => r.win), [300, 400, 200]); t('and all of it went back', T.paid.length + '/' + T.who.reduce((n, u) => n + T.seats[u].chips, 0), '0/900'); }
// thousands of hands of people doing anything at all, coming and going: no chip is ever made or lost
let hands = 0, now = 1; const R = k => Math.floor(Math.random() * k);
for (let g = 0; g < 400; g++) {
  const T = H.hdNew(), buy = H.HD_BUYS[R(3)]; let into = 0, back = 0, next = 1, live = null; const count = () => T.who.reduce((n, u) => n + T.seats[u].chips, 0) + (H.hdLive(T) ? T.hand.ids.reduce((n, u) => n + T.hand.st[u].put, 0) : 0);
  for (let k = 0; k < 400; k++) {
    now += R(5000); if ((T.who.length < 2 || R(60) === 0) && H.hdSit(T, String(next), buy, now)) { next++; into += buy; }
    if (T.who.length < 2) { H.hdSit(T, String(next++), buy, now) && (into += buy); }
    if (R(80) === 0 && T.who.length > 2) H.hdLeave(T, T.who[R(T.who.length)], now); if (R(50) === 0 && T.who.length) H.hdAway(T, T.who[R(T.who.length)], R(2), now); if (R(60) === 0) H.hdSkip(T, T.who[0], now);
    if (hdSolo(T)) { T.who.slice().forEach(u => H.hdLeave(T, u, now)); }
    H.hdTick(T, now); if (T.hand && T.hand !== live) { live = T.hand; hands++; }
    const u = H.hdLive(T) && T.hand.turn; if (u && u !== 'd') { const m = H.hdMay(T, u), x = R(10); if (x < 1) H.hdAct(T, u, 'F', 0, now); else if (x < 7 || !m.raise) { if (!H.hdAct(T, u, 'C', 0, now)) throw 'call refused'; } else if (!H.hdAct(T, u, 'R', x === 9 ? m.hi : Math.min(m.hi, m.lo + R(20)), now)) throw 'raise refused'; }
    while (T.paid.length) back += T.paid.pop().chips; if (T.seats.d) break;
    if (count() + back !== into) { t('chips add up', [count() + back, T.hand], into); g = 1e9; break; }
  }
}
function hdSolo(T) { return !H.hdLive(T) && T.who.length === 1; }
t('chips add up over ' + hands + ' hands', hands > 5000, true);
// nobody can see what they should not
{ const T = H.hdNew(); H.hdSit(T, '7', 100, 0); H.hdTick(T, 0); const v = H.hdView(T, '7', 0); t('his cards are not in it', [v.hand.st.find(x => x.u === 'd').cards, v.hand.st.find(x => x.u === '7').cards.length, 'deck' in v.hand], [null, 2, false]);
  t('a stranger sees none', H.hdView(T, '9', 0).hand.st.every(x => !x.cards), true); t('out of turn', H.hdAct(T, T.hand.turn === 'd' ? '7' : 'd', 'C', 0, 0), false); t('a raise too small', H.hdAct(T, T.hand.turn, 'R', 3, 0), false);
  H.hdSit(T, '8', 100, 0); t('a second price is refused', H.hdSit(T, '9', 500, 0), false); H.hdLeave(T, '7', 10); H.hdSit(T, '7', 100, 20); H.hdTick(T, 9e6); t('two people, and the dealer has gone', [T.hand.ids.sort().join(), !!T.seats.d], ['7,8', false]);
  H.hdAway(T, T.hand.turn, true, 9e6); const u = T.hand.turn; H.hdTick(T, 9e6 + 59000); t('a minute to come back', T.hand.turn, u); H.hdTick(T, 9e6 + 61000); t('then it folds', T.hand.st[u].folded, true); H.hdTick(T, 9e6 + 121000); t('and the chips go home', T.paid.pop().u, u); }
// how he does against people who play in simple ways: chips won from him per 100 hands, in big blinds
const play = { 'calls everything': () => ['C', 0], 'all in every hand': (T, m) => m.raise ? ['R', m.hi] : ['C', 0], 'folds to any bet': (T, m) => m.call ? ['F', 0] : ['C', 0],
  'plays good cards': (T, m) => { const e = H.hdOdds(T.hand.st['1'].cards, T.hand.board, 60); return m.call ? (e > .5 ? ['C', 0] : ['F', 0]) : m.raise && e > .65 ? ['R', m.lo] : ['C', 0]; }, 'plays as he does': T => H.hdMind(T, '1') };
for (const w in play) { let net = 0, k = 0, now = 1; const N = w[0] === 'p' ? 6000 : 12000, T = H.hdNew(); while (k < N) { if (!T.seats['1']) { H.hdSit(T, '1', 100, now); net -= 100; } H.hdDeal(T, '1'); delete T.seats.d; H.hdTick(T, now); k++;
  while (H.hdLive(T)) { now += 5000; if (T.hand.turn === '1') { const a = play[w](T, H.hdMay(T, '1')); if (!H.hdAct(T, '1', a[0], a[1], now)) throw w; } else H.hdTick(T, now); } if (T.seats['1']) H.hdLeave(T, '1', now); while (T.paid.length) net += T.paid.pop().chips; now += 9000; }
  console.log('  ' + w.padEnd(20), (net / 2 / N * 100).toFixed(1) + ' big blinds a hundred hands'); }
console.log(n + ' checks, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
