// Bingo at a shared table: the same card, the same forty balls and the same pay
// as the cabinet. Nobody's win makes anybody else's smaller.
// The four figures are cfg.js's own; test/test.js fails if they ever differ.
export const PAYS = { 1: 1, 2: 3, 3: 8, 4: 21, 5: 56, 6: 152 }, PRICE = 100, MOST = 3, BALLS = 40;
const at = (col, row) => col * 5 + row, five = [0, 1, 2, 3, 4];
export const LINES = [...five.map(r => five.map(c => at(c, r))), ...five.map(c => five.map(r => at(c, r))), five.map(i => at(i, i)), five.map(i => at(i, 4 - i))];
export const rnd = n => { const u = new Uint32Array(1), top = 4294967296 - 4294967296 % n; do crypto.getRandomValues(u); while (u[0] >= top); return u[0] % n; };
export const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const card = () => { const c = five.flatMap(col => mix(Array.from({ length: 15 }, (_, i) => col * 15 + i + 1)).slice(0, 5)); c[12] = 0; return c; };
export const lines = (c, called) => LINES.filter(L => L.every(i => c[i] === 0 || called.includes(c[i]))).length;
const top = Math.max(...Object.keys(PAYS).map(Number));
export const bingo = {
  seats: 10, steps: BALLS, pace: 1700,
  buy: n => n >= 1 && n <= MOST ? Array.from({ length: n }, card) : null,
  cost: cards => cards.length * PRICE,
  begin(S) { S.order = bingo.order(); S.at = 0; },
  order: () => mix(Array.from({ length: 75 }, (_, i) => i + 1)).slice(0, BALLS),
  count: (cards, called) => cards.reduce((n, c) => n + lines(c, called), 0),
  win: (cards, S) => bingo.pay(cards, S.order),
  pay: (cards, called) => cards.reduce((n, c) => n + Math.round(PRICE * (PAYS[Math.min(lines(c, called), top)] || 0)), 0)
};
