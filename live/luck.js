// Three games where everybody bets on the same draw: roulette, the races and
// keno. One draw to a round, made when everybody is in, sent to every phone at
// once, and each phone plays the same pictures over it. The prizes are the
// cabinets' own; test.js holds these numbers against cfg.js.
import { mix, rnd } from './bingo.js';
export const STAKES = [10, 50, 250, 500], RACE_PAYS = [3, 4, 5, 8, 15, 30], KENO = { 3: { 2: 2.5, 3: 37 }, 4: { 2: 1, 3: 6, 4: 135 }, 5: { 2: 1, 3: 2, 4: 15, 5: 450 }, 6: { 3: 2, 4: 8, 5: 80, 6: 1800 } };
const nums = (a, lo, hi, least, most) => Array.isArray(a) && a.length >= least && a.length <= most && new Set(a).size === a.length && a.every(n => Number.isInteger(n) && n >= lo && n <= hi);
const base = { draw: true, seats: 10, steps: 0, count: () => 0, cost: c => c.reduce((n, b) => n + b.a, 0) };
/* A roulette bet is the numbers it covers. What it pays depends only on how many
   there are, so any set of the right size is as fair as any other.
   One number a spin is gold: if the ball finds it, everything that won pays double. */
export const roulette = { ...base, show: () => 5300,
  buy(n, b) {
    if (!Array.isArray(b) || !b.length || b.length > 80) return null; const out = [];
    for (const x of b) { if (!x || !nums(x.n, 0, 36, 1, 18) || ![1, 2, 3, 4, 6, 12, 18].includes(x.n.length) || !Number.isInteger(x.a) || x.a < 10 || x.a % 10 || x.a > 1e6) return null; out.push({ n: x.n, a: x.a }); }
    return base.cost(out) === n ? out : null;
  },
  begin(S) { S.out = { pocket: rnd(37), gold: rnd(37) }; },
  win: (c, S) => c.reduce((n, b) => n + (b.n.includes(S.out.pocket) ? b.a * 36 / b.n.length : 0), 0) * (S.out.gold === S.out.pocket ? 2 : 1) };
// drawn one place at a time, each by its chance among those still running
function order(pays) {
  const left = [0, 1, 2, 3, 4, 5], out = [];
  while (left.length) { let r = rnd(4294967295) / 4294967295 * left.reduce((a, i) => a + 1 / pays[i], 0), k = 0; while (k < left.length - 1 && (r -= 1 / pays[left[k]]) >= 0) k++; out.push(left.splice(k, 1)[0]); }
  return out;
}
export const race = { ...base, show: S => Math.round(S.out.end[S.out.order[0]] * 1000) + 600,
  fresh(S) { S.card = { k: S.round + 1, names: mix(Array.from({ length: 28 }, (_, i) => i)).slice(0, 6), pays: mix(RACE_PAYS.slice()) }; },
  buy: (n, b) => STAKES.includes(n) && b && Number.isInteger(b.p) && b.p >= 0 && b.p < 6 ? [{ p: b.p, a: n }] : null,
  begin(S) {
    const o = order(S.card.pays), end = []; let at = 6 + Math.random() * .6; for (const i of o) { end[i] = +at.toFixed(3); at += .09 + Math.random() * .42; }
    S.out = { order: o, end, w: end.map(() => { const a = [0, 1, 2, 3].map(() => Math.random() * 2 - 1), m = a.reduce((x, y) => x + Math.abs(y), 0) || 1; return a.map(v => +(v / m * .72).toFixed(3)); }), pays: S.card.pays };
  },
  win: (c, S) => c.reduce((n, b) => n + (b.p === S.out.order[0] ? b.a * S.out.pays[b.p] : 0), 0) };
export const keno = { ...base, show: () => 7600,
  buy: (n, b) => STAKES.includes(n) && b && nums(b.p, 1, 40, 3, 6) ? [{ p: b.p, a: n }] : null,
  begin(S) { S.out = { draw: mix(Array.from({ length: 40 }, (_, i) => i + 1)).slice(0, 10) }; },
  win: (c, S) => c.reduce((n, b) => { const d = S.out.draw, hits = d.filter(x => b.p.includes(x)).length; return n + (KENO[b.p.length][hits] || 0) * (b.p.includes(d[9]) ? 2 : 1) * b.a; }, 0) };
