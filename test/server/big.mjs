// the shared coin pusher: turns, money, and a deck that is still there after everybody has gone
import { tick, say, PAYS } from '../../live/big.js';
import { pusherUnpack } from '../../live/pusher.js';
let n = 0, bad = 0; const t = (w, a, b) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.log('FAIL', w, 'got', JSON.stringify(a), 'want', JSON.stringify(b)); } };
let now = Date.UTC(2026, 11, 24, 18); Date.now = () => now;
let store = { s: { game: 'push', seats: {}, owed: {} } }, on = new Set(), alarm = 0, writes = 0, sent = [];
const table = () => ({ s: structuredClone(store.s), ctx: { storage: { setAlarm: async x => { alarm = x; writes++; } } }, here(u) { return on.has(u); }, socks: () => [...on].map(u => ({ u, deserializeAttachment: () => ({ u }) })), send: (w, m) => sent.push([w.u, m]), all: m => sent.push([0, m]), tell: (u, m) => sent.push([u, m]), async keep() { store.s = structuredClone(this.s); writes++; } });
let T = table(); const w = u => ({ u }), drop = (u, x = 300) => say(T, w(u), u, { t: 'drop', x });
const pass = async ms => { const end = now + ms; while (alarm && alarm <= end) { now = alarm; alarm = 0; await tick(T); } now = end; };
const count = () => pusherUnpack(store.s.deck, 1).coins.length, gold = () => pusherUnpack(store.s.deck, 1).coins.filter(c => c.tier === 2).length;
on.add(1); await tick(T); t('a deck is laid', count() > 60, true);
await drop(1); t('the first to drop has the turn', [T.s.turn.u, T.s.turn.left], [1, 9]); await drop(1); t('not two at once', T.s.turn.left, 9);
on.add(2); await tick(T); await drop(2); t('the second gets in line', [T.s.line, T.s.turn.left], [[2], 9]); await drop(2); t('once', T.s.line, [2]);
for (let i = 0; i < 12; i++) { await pass(500); if (T.s.turn.u === 1) await drop(1, 100 + i * 40); }
await pass(5000); t('ten coins and the turn moves on', [T.s.turn.u, T.s.turn.left, T.s.line], [2, 10, []]);
t('gold first, then silver', sent.filter(m => m[1].t === 'drop' && m[1].u === 1).map(m => m[1].tier), [2, 1, 1, 1, 1, 1, 1, 1, 1, 1]);
await say(T, w(2), 2, { t: 'drop', x: 'x' }); await say(T, w(2), 2, { t: 'drop' }); t('a drop with no place is no drop', T.s.turn.left, 10);
await drop(1); await pass(33000); t('a turn nobody uses moves on', T.s.turn.u, 1);
await drop(2); on.delete(1); await pass(2500); t('so does the turn of someone who left', T.s.turn.u, 2);
for (let k = 0; k < 400; k++) { await pass(500); await drop(2, 40 + (k * 137) % 520); }
t('alone, a turn does not run out', T.s.turn.u, 2); { const L = sent.filter(m => m[1].t === 'drop' && m[1].u === 2).map(m => m[1].tier); t('one gold, twenty silvers, then bronze', [L[0], L.slice(1, 21).every(x => x === 1), L.length > 100 && L.slice(21).every(x => x === 0)], [2, true, true]); }
const paid = sent.filter(m => m[1].t === 'paid').map(m => m[1]), owed = Object.values(store.s.owed).reduce((a, o) => a + o.win, 0);
t('every win is written down, once', [paid.reduce((a, m) => a + m.win, 0) === owed, new Set(paid.map(m => m.rid)).size === paid.length, owed > 0], [true, true, true]);
await pass(70000); const before = writes, still = JSON.stringify(store.s.deck); await pass(36e5); t('an open phone does not keep it running', [writes - before, alarm], [0, 0]);
await drop(2); await pass(2500); t('and it wakes for a coin', alarm > 0, true);
on.clear(); await pass(5000); const left = JSON.stringify(store.s.deck); now += 3 * 36e5; T = table(); on.add(3); await tick(T); t('the same deck when somebody comes back', JSON.stringify(store.s.deck) === left, true);
const g = gold(); on.clear(); now += 864e5; T = table(); on.add(3); await tick(T); t('a gold a day', gold() - g, 1); t('good coins are given again', T.s.gift, {});
const d0 = T.s.day; now = Date.UTC(2026, 11, 28, 8, 30); await tick(T); const d1 = T.s.day; now = Date.UTC(2026, 11, 28, 9, 30); await tick(T); t('the day turns at 4 in the morning', [d1, T.s.day], ['2026-12-27', '2026-12-28']);
console.log(n + ' checks, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
