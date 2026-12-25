// MADE BY tools/holdem.py FROM holdem.js. DO NOT EDIT.

/* ============================ a poker table ============================
   Texas Hold'em, no limit, two to six seats. Everything a table does is here
   and nothing else is: no screen, no wallet, no network. The live tables run it
   on the server (live/holdem.js is made from this file by tools/holdem.py) and
   a table with only the dealer at it can run it right here on the phone.

   Chips are Ƶ, one for one. A seat is bought for the table's one price, only
   that is ever at risk, the house takes nothing out of a pot, and whatever is
   in front of you when you get up is yours again.

   With one person at the table the dealer plays them. He never looks at a card
   he could not see from his chair, and he gets up when a second person sits.

   Nobody is hurried. There is no clock on a decision; a player who has gone
   away is given a minute, and then checks or folds. */
const HD_BUYS = [100, 500, 2000], HD_SEATS = 6, HD_WAIT = 45000, HD_AWAY = 60000, HD_GONE = 120000;
const HD_NAMES = ['High card', 'Pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush', 'Royal flush'];
const hdRnd = n => { const a = new Uint32Array(1), top = 4294967296 - 4294967296 % n; do crypto.getRandomValues(a); while (a[0] >= top); return a[0] % n; };
function hdDeck() {
  const d = Array.from({ length: 52 }, (_, i) => ({ r: i % 13, s: i / 13 | 0 }));
  for (let i = 51; i > 0; i--) { const j = hdRnd(i + 1), t = d[i]; d[i] = d[j]; d[j] = t; }
  return d;
}

/* ---------- what a hand is worth ---------- */
// the best five of up to seven, as one number: the kind of hand, then its cards in order
const HD_V = 13 ** 5;
function hdRun(m) { for (let hi = 12; hi >= 4; hi--) if ((m >> (hi - 4) & 31) === 31) return hi; return (m & 0x100F) === 0x100F ? 3 : -1; }
function hdScore(cards) {
  const n = new Array(13).fill(0), suit = [0, 0, 0, 0], many = [0, 0, 0, 0]; let all = 0;
  for (const c of cards) { const v = (c.r + 12) % 13; n[v]++; all |= 1 << v; suit[c.s] |= 1 << v; many[c.s]++; }
  const make = (cat, top) => { let x = cat; for (let i = 0; i < 5; i++) x = x * 13 + (top[i] || 0); return x; };
  const from = (m, k) => { const o = []; for (let v = 12; v >= 0 && o.length < k; v--) if (m >> v & 1) o.push(v); return o; };
  const fl = many.findIndex(x => x >= 5);
  if (fl >= 0) { const h = hdRun(suit[fl]); if (h >= 0) return make(h === 12 ? 9 : 8, [h]); }
  const by = k => { const o = []; for (let v = 12; v >= 0; v--) if (n[v] === k) o.push(v); return o; }, q = by(4), t = by(3), p = by(2), but = (...v) => v.reduce((m, x) => m & ~(1 << x), all);
  if (q.length) return make(7, [q[0], ...from(but(q[0]), 1)]);
  if (t.length && (t.length > 1 || p.length)) return make(6, [t[0], Math.max(t.length > 1 ? t[1] : -1, p.length ? p[0] : -1)]);
  if (fl >= 0) return make(5, from(suit[fl], 5));
  const s = hdRun(all); if (s >= 0) return make(4, [s]);
  if (t.length) return make(3, [t[0], ...from(but(t[0]), 2)]);
  if (p.length > 1) return make(2, [p[0], p[1], ...from(but(p[0], p[1]), 1)]);
  if (p.length) return make(1, [p[0], ...from(but(p[0]), 3)]);
  return make(0, from(all, 5));
}
const hdKind = x => Math.floor(x / HD_V);

/* ---------- a table ----------
   T.seats: who has chips here, by player. `d` is the dealer's.
   T.who:   the order they sit in.
   T.hand:  the hand being played, or the last one, left face up to be read.
   T.paid:  chips on their way back to somebody's wallet. */
const hdNew = () => ({ buy: 0, seats: {}, who: [], btn: '', hand: null, at: 0, since: 0, go: false, paid: [] });
const hdLive = T => !!T.hand && !T.hand.done;
const hdBig = T => T.buy / 50;
const hdReady = T => T.who.filter(u => { const s = T.seats[u]; return s.chips > 0 && !s.out && !s.gone && !s.quit; });
const hdIn = (T, u) => hdLive(T) && !!T.hand.st[u] && !T.hand.st[u].folded;

function hdSit(T, u, buy, now) {
  if (T.seats[u] || T.who.length >= HD_SEATS || HD_BUYS.indexOf(buy) < 0 || (T.who.length && buy !== T.buy)) return false;
  if (!T.who.length) { T.buy = buy; T.hand = null; delete T.seats.d; }
  T.seats[u] = { chips: buy, out: false, gone: 0, quit: false }; T.who.push(u);
  if (!hdLive(T)) { const n = hdReady(T).length; if (n === 1) T.go = true; else T.at = Math.max(T.at, now + 2500); }
  return true;
}
function hdPay(T, u) { T.paid.push({ u, chips: T.seats[u].chips }); delete T.seats[u]; T.who.splice(T.who.indexOf(u), 1); }
// getting up. In a hand that means folding it; all in, there is nothing left to decide and the seat waits for the end
function hdLeave(T, u, now) {
  const s = T.seats[u]; if (!s || u === 'd') return false;
  if (hdIn(T, u)) { if (T.hand.st[u].allin) { s.quit = true; return true; } hdFold(T, u, now); }
  hdPay(T, u); return true;
}
function hdOut(T, u, out, now) { const s = T.seats[u]; if (!s) return false; s.out = !!out; if (!out && !hdLive(T)) T.at = Math.max(T.at, now + 1500); return true; }
function hdAway(T, u, gone, now) { const s = T.seats[u]; if (s) s.gone = gone ? s.gone || now : 0; }
// with only the dealer, a hand starts when you say so
function hdDeal(T, u) { if (hdLive(T) || hdReady(T).length !== 1 || hdReady(T)[0] !== u) return false; T.go = true; T.at = 0; return true; }

function hdStart(T, now) {
  const ready = hdReady(T); T.go = false; if (!ready.length) return false;
  if (ready.length > 1) delete T.seats.d;
  else { if (!T.seats.d || !(T.seats.d.chips > 0)) T.seats.d = { chips: T.buy }; ready.push('d'); }
  // the button moves one along, and the first to act sits after it
  const ring = T.who.concat(T.seats.d ? ['d'] : []); let i = ring.indexOf(T.btn), b = '';
  for (let k = 1; k <= ring.length; k++) { b = ring[(i + k + ring.length) % ring.length]; if (ready.indexOf(b) >= 0) break; }
  T.btn = b; const at = ready.indexOf(b), ids = ready.slice(at + 1).concat(ready.slice(0, at + 1)), two = ids.length === 2, big = hdBig(T);
  const h = T.hand = { ids, st: {}, board: [], deck: hdDeck(), to: big, min: big, street: 0, turn: null, done: false, res: null, raises: 0 };
  for (const u of ids) h.st[u] = { cards: [h.deck.pop(), h.deck.pop()], bet: 0, put: 0, folded: false, allin: false, acted: false, did: '' };
  hdPut(T, two ? b : ids[0], big / 2); hdPut(T, two ? ids[0] : ids[1], big);
  hdNextTurn(T, two ? 0 : 1, now); return true;
}
function hdPut(T, u, n) { const s = T.seats[u], p = T.hand.st[u]; n = Math.min(n, s.chips); s.chips -= n; p.bet += n; p.put += n; if (!s.chips) p.allin = true; }
const hdPot = h => h.ids.reduce((n, u) => n + h.st[u].put, 0);
const hdLeft = h => h.ids.filter(u => !h.st[u].folded);

// whose turn it is after seat i, or the end of the round
function hdNextTurn(T, i, now) {
  const h = T.hand, n = h.ids.length, left = hdLeft(h); T.since = now;
  if (left.length < 2) { hdEnd(T, now); return; }
  const able = left.filter(u => !h.st[u].allin);
  for (let k = 1; k <= n; k++) {
    const u = h.ids[(i + k) % n], p = h.st[u]; if (p.folded || p.allin) continue;
    if (p.bet < h.to || (!p.acted && able.length > 1)) { h.turn = u; T.at = u === 'd' ? now + 1100 + hdRnd(700) : 0; return; }
  }
  h.turn = null; T.at = now + (h.street === 3 ? 700 : 1100);       // a breath, then the next card
}
function hdStreet(T, now) {
  const h = T.hand; if (h.street === 3) { hdEnd(T, now); return; }
  h.street++; h.to = 0; h.min = hdBig(T); h.raises = 0; for (const u of h.ids) { const p = h.st[u]; p.bet = 0; p.acted = false; if (!p.folded && !p.allin) p.did = ''; }
  for (let k = h.street === 1 ? 3 : 1; k > 0; k--) h.board.push(h.deck.pop());
  hdNextTurn(T, h.ids.length - 1, now);
}
function hdFold(T, u, now) { const h = T.hand, p = h.st[u]; p.folded = true; p.did = 'fold'; if (hdLeft(h).length < 2) hdEnd(T, now); else if (h.turn === u) hdNextTurn(T, h.ids.indexOf(u), now); }
// what the player whose turn it is may do: how much a call costs, and the range of a raise, as totals for this round
function hdMay(T, u) {
  const h = T.hand, p = h.st[u], s = T.seats[u], top = p.bet + s.chips, call = Math.min(s.chips, h.to - p.bet);
  const others = h.ids.some(x => x !== u && !h.st[x].folded && !h.st[x].allin);
  return { call, lo: Math.min(top, h.to + h.min), hi: top, raise: others && top > h.to };
}
function hdAct(T, u, a, n, now) {
  const h = T.hand; if (!hdLive(T) || h.turn !== u) return false; const p = h.st[u], m = hdMay(T, u);
  if (a === 'F') { hdFold(T, u, now); return true; }
  if (a === 'C') { hdPut(T, u, m.call); p.did = m.call ? 'call' : 'check'; }
  else if (a === 'R') {
    if (!m.raise || n % 1 !== 0 || !(n >= m.lo && n <= m.hi)) return false;
    p.did = h.to ? 'raise' : 'bet'; h.min = Math.max(h.min, n - h.to); hdPut(T, u, n - p.bet); h.to = n; h.raises++;
    for (const x of h.ids) if (x !== u) h.st[x].acted = false;
  } else return false;
  p.acted = true; if (p.allin) p.did = 'all in'; hdNextTurn(T, h.ids.indexOf(u), now); return true;
}
// nobody there to ask
function hdIdle(T, u, now) { const free = hdMay(T, u).call === 0; hdAct(T, u, free ? 'C' : 'F', 0, now); }

/* The end of a hand. Each pot goes to the best hand among those who paid into
   it, so nobody can win more from a player than they put in themselves. */
function hdEnd(T, now) {
  const h = T.hand, left = hdLeft(h), shown = left.length > 1, score = {}, win = {}, put = {};
  h.turn = null; h.done = true; h.shown = shown; h.ids.forEach(u => { win[u] = 0; put[u] = h.st[u].put; });
  if (shown) for (const u of left) score[u] = hdScore(h.st[u].cards.concat(h.board));
  let level = 0;
  for (const top of [...new Set(left.map(u => put[u]))].sort((a, b) => a - b)) {
    let pot = 0; for (const u of h.ids) pot += Math.max(0, Math.min(put[u], top) - level);
    const can = left.filter(u => put[u] >= top), best = shown ? Math.max(...can.map(u => score[u])) : 0, w = can.filter(u => !shown || score[u] === best);
    w.forEach((u, k) => { win[u] += Math.floor(pot / w.length) + (k < pot % w.length ? 1 : 0); }); level = top;
  }
  let extra = 0; for (const u of h.ids) extra += Math.max(0, put[u] - level); if (extra) win[left[0]] += extra;      // folded over a bigger bet than anybody left
  h.res = h.ids.map(u => ({ u, net: win[u] - put[u], win: win[u], kind: shown && !h.st[u].folded ? hdKind(score[u]) : -1 }));
  for (const u of h.ids) if (T.seats[u]) T.seats[u].chips += win[u];
  for (const u of h.ids) if (u !== 'd' && T.seats[u] && (T.seats[u].quit || !T.seats[u].chips)) hdPay(T, u);
  h.deck = []; T.at = now + (shown ? 7500 : 4000);
}

/* ---------- time ---------- */
// everything that is due by now
function hdTick(T, now) {
  for (let k = 0; k < 400; k++) {
    if (hdLive(T)) {
      const h = T.hand, u = h.turn;
      if (u === null) { if (now < T.at) return; hdStreet(T, now); continue; }
      if (u === 'd') { if (now < T.at) return; const m = hdMind(T, 'd'); if (!hdAct(T, 'd', m[0], m[1], now)) hdIdle(T, 'd', now); continue; }
      const s = T.seats[u]; if (s.gone && now >= Math.max(s.gone, T.since) + HD_AWAY) { hdIdle(T, u, now); continue; }
      return;
    }
    const off = T.who.find(u => T.seats[u].gone && now >= T.seats[u].gone + HD_GONE); if (off) { hdPay(T, off); continue; }
    const n = hdReady(T).length; if (now < T.at || !(n > 1 || (n === 1 && T.go)) || !hdStart(T, now)) return;
  }
}
// when to look again, or 0 for not until somebody does something
function hdNext(T) {
  const at = [];
  if (hdLive(T)) { const u = T.hand.turn; if (u === null || u === 'd') at.push(T.at); else if (T.seats[u].gone) at.push(Math.max(T.seats[u].gone, T.since) + HD_AWAY); }
  else { for (const u of T.who) if (T.seats[u].gone) at.push(T.seats[u].gone + HD_GONE); const n = hdReady(T).length; if (n > 1 || (n === 1 && T.go)) at.push(Math.max(1, T.at)); }
  return at.length ? Math.min(...at) : 0;
}
// somebody is there but not playing: after a while the others may move on
const hdStuck = (T, now) => hdLive(T) && T.hand.turn && T.hand.turn !== 'd' ? Math.max(0, T.since + HD_WAIT - now) : -1;
function hdSkip(T, by, now) { const u = hdLive(T) && T.hand.turn; if (!u || u === by || !T.hand.st[by] || hdStuck(T, now) !== 0) return false; hdIdle(T, u, now); if (T.seats[u]) T.seats[u].out = true; return true; }

/* What one person can see. Other people's cards are not in it until they are
   turned over, so there is nothing to find by looking. */
function hdView(T, u, now) {
  const h = T.hand, seat = x => { const s = T.seats[x]; return { u: x, chips: s ? s.chips : 0, out: !!(s && s.out), quit: !!(s && s.quit) }; };
  const v = { buy: T.buy, seats: T.who.concat(T.seats.d ? ['d'] : []).map(seat), stuck: hdStuck(T, now), next: hdLive(T) || !(hdReady(T).length > 1) ? -1 : Math.max(0, T.at - now), alone: hdReady(T).length === 1, hand: null };
  if (h) v.hand = { board: h.board, pot: hdPot(h), to: h.to, turn: h.turn, street: h.street, btn: h.ids[h.ids.length - 1], done: h.done, shown: !!h.shown, res: h.res, may: h.turn === u ? hdMay(T, u) : null,
    st: h.ids.map(x => { const p = h.st[x]; return { u: x, bet: p.bet, put: p.put, folded: p.folded, allin: p.allin, did: p.did, cards: x === u || (h.shown && !p.folded) ? p.cards : null }; }) };
  return v;
}

/* ---------- the dealer ----------
   He counts how often the cards he can see would win against a hand he knows
   nothing about, shades that by how hard he is being pushed, and weighs it
   against what it costs. Now and then he bluffs. */
function hdOdds(mine, board, tries) {
  const has = c => mine.concat(board).some(x => x.r === c.r && x.s === c.s), rest = hdDeck().filter(c => !has(c)); let w = 0;
  for (let k = 0; k < tries; k++) {
    const need = 7 - board.length; for (let i = 0; i < need; i++) { const j = i + Math.floor(Math.random() * (rest.length - i)), t = rest[i]; rest[i] = rest[j]; rest[j] = t; }
    const b = board.concat(rest.slice(2, need)), a = hdScore(mine.concat(b)), o = hdScore([rest[0], rest[1]].concat(b)); w += a > o ? 1 : a === o ? .5 : 0;
  }
  return w / tries;
}
function hdMind(T, u) {
  const h = T.hand, m = hdMay(T, u), pot = hdPot(h), p = h.st[u], eq = hdOdds(p.cards, h.board, 300), r = Math.random();
  const size = f => { const n = Math.round(Math.max(m.lo, Math.min(m.hi, h.to + f * (pot + m.call)))); return ['R', n > m.hi * .7 ? m.hi : n]; };
  if (!m.call) return m.raise && (eq > .6 ? r < .75 : r < .13) ? size(eq > .8 ? .75 : .5) : ['C', 0];
  const odds = m.call / (pot + m.call), push = Math.min(1, m.call / Math.max(1, pot - m.call)), need = odds + (h.street ? .03 + .09 * push : .02 + .08 * Math.min(1, m.call / T.buy * 3));
  if (m.raise && h.raises < 3 && (eq > .76 + .05 * h.raises ? r < .7 : h.street > 0 && r < .035)) return size(.8);
  return eq >= need ? ['C', 0] : ['F', 0];
}
export { HD_BUYS, HD_NAMES, hdRnd, hdDeck, HD_V, hdRun, hdScore, hdKind, hdNew, hdLive, hdBig, hdReady, hdIn, hdSit, hdPay, hdLeave, hdOut, hdAway, hdDeal, hdStart, hdPut, hdPot, hdLeft, hdNextTurn, hdStreet, hdFold, hdMay, hdAct, hdIdle, hdEnd, hdTick, hdNext, hdStuck, hdSkip, hdView, hdOdds, hdMind, HD_SEATS };
