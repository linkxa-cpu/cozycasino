// Blackjack at a shared table. Everybody plays their own hand at the same time
// against one dealer, so nobody waits for a turn. The rules are the cabinet's:
// 3:2, the dealer stands on soft 17 and peeks, double on any two and after a
// split, one split, one card to split aces, no insurance. The shoe is the
// cabinet's too, 78 cards, shuffled fresh for every round.
import { mix } from './bingo.js';
export const STAKES = [10, 50, 250, 500];
const value = r => r === 0 ? 1 : r >= 9 ? 10 : r + 1;
export const total = c => { const h = c.reduce((n, x) => n + value(x.r), 0); return c.some(x => x.r === 0) && h + 10 <= 21 ? h + 10 : h; };
export const shoe = () => mix(Array.from({ length: 78 }, (_, i) => ({ r: i % 13, s: i / 13 | 0 })));
const natural = h => h.cards.length === 2 && !h.split && total(h.cards) === 21;
const draw = S => { if (!S.shoe.length) S.shoe = shoe(); return S.shoe.pop(); };
const settled = h => { if (total(h.cards) >= 21) h.done = true; };
export function pay(h, dealer) {
  const t = total(h.cards), d = total(dealer), dn = d === 21 && dealer.length === 2, n = natural(h);
  if (n) return dn ? h.bet : Math.round(h.bet * 2.5);
  if (dn || t > 21) return 0;
  return d > 21 || t > d ? h.bet * 2 : t === d ? h.bet : 0;
}
export const blackjack = {
  hands: true, seats: 6, steps: 0,
  buy: n => STAKES.includes(n) ? [{ cards: [], bet: n, done: false, split: false }] : null,
  cost: hands => hands.reduce((n, h) => n + h.bet, 0),
  count: () => 0,
  begin(S, seats) {
    S.shoe = shoe(); S.dealer = [];
    for (let k = 0; k < 2; k++) { for (const s of seats) s.cards[0].cards.push(draw(S)); S.dealer.push(draw(S)); }
    const peek = total(S.dealer) === 21; for (const s of seats) if (peek || natural(s.cards[0])) s.cards[0].done = true;
  },
  // false when it is not allowed; `paid` says a second stake came with it
  act(S, s, a, paid) {
    const h = s.cards.find(x => !x.done); if (!h) return false; const two = h.cards.length === 2;
    if (a === 'H' && !paid) { h.cards.push(draw(S)); settled(h); return true; }
    if (a === 'S' && !paid) { h.done = true; return true; }
    if (a === 'D' && paid && two) { h.bet *= 2; h.cards.push(draw(S)); h.done = true; return true; }
    if (a === 'P' && paid && two && s.cards.length === 1 && h.cards[0].r === h.cards[1].r) {
      const b = { cards: [h.cards.pop()], bet: h.bet, done: false, split: true }, ace = h.cards[0].r === 0; h.split = true; s.cards.push(b);
      for (const x of s.cards) { x.cards.push(draw(S)); if (ace) x.done = true; else settled(x); } return true;
    }
    return false;
  },
  over: seats => seats.every(s => s.cards.every(h => h.done)),
  stand: s => { for (const h of s.cards) h.done = true; },
  dealer(S, seats) { if (total(S.dealer) === 21) return; if (seats.some(s => s.cards.some(h => total(h.cards) <= 21 && !natural(h)))) while (total(S.dealer) < 17) S.dealer.push(draw(S)); },
  win: (hands, S) => hands.reduce((n, h) => n + pay(h, S.dealer), 0)
};
