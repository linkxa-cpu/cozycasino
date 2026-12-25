// Bingo at a shared table: the same card, the same forty balls and the same pay
// as the cabinet. Nobody's win makes anybody else's smaller.
import { CFG } from '../server/rules.js';
const at = (col, row) => col * 5 + row, five = [0, 1, 2, 3, 4];
export const LINES = [...five.map(r => five.map(c => at(c, r))), ...five.map(c => five.map(r => at(c, r))), five.map(i => at(i, i)), five.map(i => at(i, 4 - i))];
const rnd = n => { const u = new Uint32Array(1), top = 4294967296 - 4294967296 % n; do crypto.getRandomValues(u); while (u[0] >= top); return u[0] % n; };
const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const card = () => { const c = five.flatMap(col => mix(Array.from({ length: 15 }, (_, i) => col * 15 + i + 1)).slice(0, 5)); c[12] = 0; return c; };
export const lines = (c, called) => LINES.filter(L => L.every(i => c[i] === 0 || called.includes(c[i]))).length;
const pays = CFG.BINGO_MODES[CFG.BINGO_BALLS].pays, most = Math.max(...Object.keys(pays).map(Number));
export const bingo = {
  price: CFG.BINGO_BUYIN, max: CFG.BINGO_CARDS_MAX, steps: CFG.BINGO_BALLS, pace: 1700,
  deal: n => Array.from({ length: n }, card),
  order: () => mix(Array.from({ length: 75 }, (_, i) => i + 1)).slice(0, CFG.BINGO_BALLS),
  count: (cards, called) => cards.reduce((n, c) => n + lines(c, called), 0),
  win: (cards, called) => cards.reduce((n, c) => n + Math.round(CFG.BINGO_BUYIN * (pays[Math.min(lines(c, called), most)] || 0)), 0)
};
