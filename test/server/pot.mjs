// the jackpot: does it come as often as it says, pay what is in it, and pay it once?
import { bet, view, SEED, ONE_IN, SHARE, MOST } from '../../live/pot.js';
let n = 0, bad = 0; const t = (w, a, b) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.log('FAIL', w, 'got', JSON.stringify(a), 'want', JSON.stringify(b)); } };
let now = 1e12, kept = null; Date.now = () => now; const out = [];
const T = { s: { seats: { 7: { name: 'Ann', icon: null } }, owed: {}, chat: [] }, async keep() { kept = structuredClone(this.s); }, all: o => out.push(['all', o]), send: (w, o) => out.push(['one', o]), tell: (u, o) => { if (o.t === 'jackwon' && kept.owed[o.rid]) t('written down before it is said', kept.owed[o.rid].win, o.win); out.push([u, o]); } };
const play = (a, d) => { now += 5000; return bet(T, {}, 7, { t: 'bet', n: a }, d); };
await play(500, () => ONE_IN - 1); t('a bet adds one per cent', T.s.pot.n, SEED + 5); t('and nobody won', Object.keys(T.s.owed).length, 0);
await play(50, () => 50); t('Ƶ50 has fifty chances and no more', T.s.pot.last.length, 0);
await play(50, () => 49); t('and the fiftieth wins', [T.s.pot.last[0].win, T.s.pot.n, Object.values(T.s.owed)[0].win], [SEED + 6, SEED, SEED + 6]);
t('the winner alone is given the number', out.filter(o => o[1].rid).map(o => o[0]), [7]); t('everybody is told', out.some(o => o[0] === 'all' && o[1].t === 'jack' && o[1].name === 'Ann'), true); t('and it is in the chat', T.s.chat.length, 1);
for (const x of [0, -50, 'x', NaN, null]) await play(x, () => 0); t('no bet, no chance', T.s.pot.last.length, 1);
await play(1e6, a => { t('there is a most', a, ONE_IN); return MOST; }); t('a huge bet counts as the most', T.s.pot.n, SEED + MOST * SHARE);
{ now += 5000; let k = 0; for (let i = 0; i < 60; i++) await bet(T, {}, 7, { n: 10 }, () => { k++; return ONE_IN - 1; }); t('a machine gun is not sixty bets', k, 16); }
{ T.s.owed = {}; let staked = 0, won = 0; T.keep = async () => {}; const N = 400000; for (let i = 0; i < N; i++) { now += 5000; await bet(T, {}, 7, { n: 500 }); staked += 500; } won = Object.values(T.s.owed).reduce((a, o) => a + o.win, 0); const r = won / staked * 100, says = (SHARE + SEED / ONE_IN) * 100; t('it gives back about ' + says.toFixed(2) + '%: ' + r.toFixed(2), Math.abs(r - says) < .35, true); t('about one bet of Ƶ500 in ' + ONE_IN / 500, Math.abs(N / Object.keys(T.s.owed).length - ONE_IN / 500) < 40, true); }
console.log(n + ' checks, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
