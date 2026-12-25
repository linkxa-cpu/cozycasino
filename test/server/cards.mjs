// blackjack at a live table: the rules on their own, then two people playing it
import { blackjack as B, total, pay, STAKES } from '../../live/blackjack.js';
import fs from 'fs';
let n = 0, bad = 0; const t = (w, a, b) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.log('FAIL', w, 'got', JSON.stringify(a), 'want', JSON.stringify(b)); } };
const C = (...r) => r.map(x => ({ r: x, s: 0 })), H = (r, bet = 10, more = {}) => ({ cards: C(...r), bet, done: true, split: false, ...more });
t('totals', [total(C(0, 12)), total(C(0, 0)), total(C(0, 5, 9)), total(C(9, 12, 1))], [21, 12, 17, 22]);
t('3 to 2', pay(H([0, 12]), C(9, 9)), 25); t('both', pay(H([0, 9]), C(0, 9)), 10); t('beaten by it', pay(H([6, 6, 6]), C(0, 9)), 0); t('after a split it is just 21', pay(H([0, 9], 10, { split: true }), C(9, 9)), 20);
t('push, win, lose, bust', [pay(H([9, 9]), C(9, 12)), pay(H([9, 9]), C(9, 7)), pay(H([9, 6]), C(9, 7)), pay(H([9, 9, 9]), C(9, 5, 9))], [10, 20, 0, 0]);
const strat = eval(fs.readFileSync(new URL('../../bjstrategy.js', import.meta.url), 'utf8') + ';BJ_STRATEGY'), up = c => c.r === 0 ? 0 : c.r >= 9 ? 9 : c.r;
const best = (S, s) => { const h = s.cards.find(x => !x.done), two = h.cards.length === 2, T = total(h.cards), hard = h.cards.reduce((a, c) => a + (c.r === 0 ? 1 : c.r >= 9 ? 10 : c.r + 1), 0), soft = T !== hard, can = two && s.cards.length === 1 && h.cards[0].r === h.cards[1].r; const r0 = h.cards[0].r;
  const row = can ? strat.pair[r0 === 0 ? 1 : r0 >= 9 ? 10 : r0 + 1] : soft && T - 11 >= 2 && T - 11 <= 9 ? strat.soft[T - 11] : strat.hard[Math.min(21, T)] || strat.hard[5]; let a = row[up(S.dealer[0])]; if (a === 'D' && !two) a = soft ? 'S' : 'H'; return a; };
let bet = 0, got = 0; for (let k = 0; k < 400000; k++) { const S = {}, seats = Array.from({ length: 1 + k % 6 }, () => ({ cards: B.buy(10) })); B.begin(S, seats); while (!B.over(seats)) for (const s of seats) if (s.cards.some(h => !h.done)) { const a = best(S, s); if (!B.act(S, s, a, a === 'D' || a === 'P')) throw 'refused ' + a; } B.dealer(S, seats); for (const s of seats) { bet += 10; got += B.win(s.cards, S) - B.cost(s.cards); } }
const R = 100 + got / bet * 100; t('returns what the cabinet does, ' + R.toFixed(2) + '%', Math.abs(R - 99.808) < .45, true); t('stakes', STAKES, [10, 50, 250, 500]);
if (process.argv[2] !== 'rules') {
  const U = 'http://localhost:8799', nap = ms => new Promise(r => setTimeout(r, ms)), rid = () => [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join('');
  class P { constructor(x) { this.name = x; this.log = []; }
    async go(m, p, b) { const r = await fetch(U + '/api/' + p, { method: m, headers: { ...(b ? { 'content-type': 'application/json' } : {}), ...(this.ck ? { cookie: this.ck } : {}) }, body: b ? JSON.stringify(b) : undefined }); const s = r.headers.get('set-cookie'); if (s) this.ck = s.split(';')[0]; return { s: r.status, b: await r.json() }; }
    async join() { const r = await this.go('POST', 'join', { name: this.name, auth: 'ab'.repeat(32) }); if (r.s !== 200) throw r.b.say; return this; }
    sit(code) { this.ws = new WebSocket(U.replace('http', 'ws') + '/api/live/ws?code=' + code, { headers: { cookie: this.ck, origin: U } }); this.ws.onmessage = e => this.log.push(JSON.parse(e.data)); return nap(250); }
    say(o) { this.ws.send(JSON.stringify(o)); return nap(90); } last(k) { return this.log.filter(x => x.t === k).pop(); } me() { return this.last('seats').seats.find(s => s.name === this.name); } }
  const id = Math.random().toString(36).slice(2, 7), A = await new P('A ' + id).join(), Z = await new P('B ' + id).join(), code = (await A.go('POST', 'live/new', { game: 'blackjack', open: true })).b.code; await A.sit(code); await Z.sit(code);
  let dbl = 0, spl = 0, left = 0;
  for (let k = 0; k < 14; k++) {
    const ra = rid(), rb = rid(), more = []; A.log = A.log.slice(-1); await A.say({ t: 'in', n: 50, rid: ra }); await Z.say({ t: 'in', n: 10, rid: rb }); await nap(60);
    if (A.last('seats').phase === 'play') t('one card up, one down', A.last('seats').dealer.length, 1);
    for (const [p, stk] of [[A, 50], [Z, 10]]) for (let g = 0; g < 12 && p.last('seats').phase === 'play' && p.me().hands.some(h => !h.done); g++) {
      const hs = p.me().hands, h = hs.find(x => !x.done), a = p === A && h.cards.length === 2 && g < 2 ? (hs.length === 1 && h.cards[0].r === h.cards[1].r ? 'P' : total(h.cards) < 12 ? 'D' : total(h.cards) < 16 ? 'H' : 'S') : total(h.cards) < 16 ? 'H' : 'S';
      if (a === 'P' || a === 'D') { const r = rid(); more.push(r); a === 'P' ? spl++ : dbl++; await p.say({ t: 'act', a, rid: r }); } else await p.say({ t: 'act', a });
    }
    for (let i = 0; i < 120 && !A.last('won'); i++) await nap(100);
    const pay1 = [...A.log].reverse().find(x => x.t === 'seats' && x.phase === 'pay'), mine = pay1.seats.find(s => s.name === A.name).hands, W = A.last('won');
    t('paid right', [W.win, W.rid, W.more.length], [mine.reduce((n, h) => n + pay(h, pay1.dealer), 0), ra, more.length]); await A.say({ t: 'got', ids: [ra, ...more] });
    t('nothing left owing', Object.values((await A.go('POST', 'live/settle', { code, ids: [ra, ...more] })).b.ids).every(x => x === null), true);
  }
  const r2 = rid(); await A.say({ t: 'act', a: 'D', rid: r2 }); t('no doubling between rounds', A.last('no').rid, r2);
  console.log('  doubled ' + dbl + ', split ' + spl); A.ws.close(); Z.ws.close();
}
console.log(n + ' checks, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
