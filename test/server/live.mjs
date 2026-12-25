// the live tables, against a local copy: see the top of api.mjs
import { lines, card, LINES, bingo } from '../../live/bingo.js';
const U = 'http://localhost:8799'; let n = 0, bad = 0; const t = (w, a, b) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.log('FAIL', w, 'got', JSON.stringify(a), 'want', JSON.stringify(b)); } };
const nap = ms => new Promise(r => setTimeout(r, ms)), rid = () => [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join('');
class P {
  constructor(name) { this.name = name; this.log = []; }
  async go(m, p, b) { const r = await (async f => { try { return await f(); } catch (e) { return f(); } })(() => fetch(U + '/api/' + p, { method: m, headers: { ...(b ? { 'content-type': 'application/json' } : {}), ...(this.ck ? { cookie: this.ck } : {}) }, body: b ? JSON.stringify(b) : undefined })); const s = r.headers.get('set-cookie'); if (s) this.ck = s.split(';')[0]; return { s: r.status, b: await r.json() }; }
  async join() { const r = await this.go('POST', 'join', { name: this.name, auth: 'ab'.repeat(32) }); if (r.s !== 200) throw r.b.say; return this; }
  sit(code, origin = U) { this.shut = 0; this.ws = new WebSocket(U.replace('http', 'ws') + '/api/live/ws?code=' + code, { headers: { cookie: this.ck, origin } }); this.ws.onmessage = e => { if (e.data !== 'pong') this.log.push(JSON.parse(e.data)); }; this.ws.onclose = e => { this.shut = e.code; }; this.ws.onerror = () => { this.shut = this.shut || 1; }; return nap(250); }
  say(o) { this.ws.send(JSON.stringify(o)); return nap(120); }
  last(k) { return this.log.filter(x => x.t === k).pop(); }
}
const id = Math.random().toString(36).slice(2, 7), A = await new P('A ' + id).join(), B = await new P('B ' + id).join(), C = await new P('C ' + id).join();
t('five to a column, one free', (() => { for (let k = 0; k < 500; k++) { const c = card(); if (c[12] !== 0 || new Set(c).size !== 25 || c.some((v, i) => i !== 12 && Math.floor((v - 1) / 15) !== Math.floor(i / 5))) return false; } return LINES.length; })(), 12);
{ let got = 0, hit = 0; const N = 60000; for (let k = 0; k < N; k++) { const w = bingo.pay([card()], bingo.order()); got += w; if (w) hit++; } const r = got / N; t('it pays what the cabinet pays, ' + r.toFixed(1) + '%', Math.abs(r - 94.76) < 6, true); }
const code = (await A.go('POST', 'live/new', { game: 'bingo', open: true })).b.code, hid = (await B.go('POST', 'live/new', { game: 'bingo', open: false })).b.code;
await A.sit(code); t('sat down', [A.last('state').phase, A.last('state').seats.length], ['open', 1]); await B.sit(code);
t('listed', (await C.go('GET', 'live/list')).b.tables.filter(x => x.code === code).map(x => [x.n, x.game]), [[2, 'bingo']]);
await C.sit(code, 'https://evil.example'); t('no other site can sit you down', C.shut > 0 && !C.last('state'), true); await C.sit('ZZZZZZ'); t('no such table', C.shut, 4004);
await A.say({ t: 'say', m: '  hello\u202e <b>all</b> ' }); t('chat', B.last('say').m, 'hello  <b>all</b>'.replace('  ', ' ') === B.last('say').m ? B.last('say').m : 'hello  <b>all</b>');
for (let i = 0; i < 8; i++) A.ws.send(JSON.stringify({ t: 'say', m: 'x' + i })); await nap(200); t('no flooding', !!A.last('slow') && B.log.filter(x => x.t === 'say').length <= 5, true);
const ra = rid(), rb = rid(); await A.say({ t: 'in', n: 2, rid: ra }); t('waits for B', [A.last('seats').phase, A.last('mine').cards.length], ['open', 2]); t('B cannot see the cards', B.log.some(x => x.cards || x.seats && x.seats.some(s => s.cards)), false);
await A.say({ t: 'go' }); t('and is not hurried', A.last('seats').phase, 'open'); await A.say({ t: 'in', n: 1, rid: rid() }); t('one stake each', !!A.last('no'), true);
await A.say({ t: 'watch' }); t('a stake taken back', A.last('no').rid, ra); const ra2 = rid(); await A.say({ t: 'in', n: 1, rid: ra2 }); await B.say({ t: 'in', n: 3, rid: rb }); await nap(100); t('everyone in, so it starts', A.last('start').round, 1);
await C.sit(code); await C.say({ t: 'in', n: 1, rid: rid() }); t('too late for this one', !!C.last('no'), true); t('but may watch', C.last('state').phase, 'play');
await nap(9000); t('the same calls', JSON.stringify(A.log.filter(x => x.t === 'ball').map(x => x.n)) === JSON.stringify(B.log.filter(x => x.t === 'ball').map(x => x.n)) && A.last('ball').at >= 3, true);
B.ws.close(); await nap(300); t('B keeps the seat', A.last('seats').seats.find(s => s.name === B.name).here, false); t('still being played', (await B.go('POST', 'live/settle', { code, ids: [rb, 'ff'.repeat(8)] })).b.ids, { [rb]: 'live', ['ff'.repeat(8)]: null });
await B.sit(code); t('back where it was', [B.last('state').mine.cards.length, B.last('state').called.length >= 3], [3, true]);
const first = A.ws; await A.sit(code); await nap(200); t('one seat, not two', [first.readyState > 1, A.last('state').seats.length], [true, 3]);
B.ws.close(); console.log('  (playing the round out)'); for (let i = 0; i < 100 && !A.last('end'); i++) await nap(1000);
const called = A.log.filter(x => x.t === 'ball').map(x => x.n); const E = A.last('end').res; t('two results', E.length, 2); const st = B.last('state').mine.cards, seenB = [...new Set([...B.last('state').called, ...B.log.filter(x => x.t === 'ball').map(x => x.n), ...called])]; t('forty calls', seenB.length, 40);
t('the pay is right', E.find(r => r.name === B.name).win, bingo.pay(st, seenB)); const w = await B.go('POST', 'live/settle', { code, ids: [rb] }); t('still owed to B, who left', w.b.ids[rb], bingo.pay(st, seenB));
t('nobody else can take it', (await C.go('POST', 'live/settle', { code, ids: [rb], got: [rb] })).b.ids[rb], null); await B.go('POST', 'live/settle', { code, got: [rb] }); t('and paid once', (await B.go('POST', 'live/settle', { code, ids: [rb] })).b.ids[rb], null); t('A was told', A.last('won').rid, ra2);
t('ready for another', A.last('seats').phase, 'open');
const H = { key: 'correct horse battery' }, u = (await C.go('POST', 'host', { ...H, find: C.name })).b.list[0].id; await A.go('POST', 'host', { ...H, act: 'block', id: u }); await nap(400); t('blocked, and out at once', C.shut, 4003);
A.ws.close(); await nap(400); t('empty tables are not listed', (await A.go('GET', 'live/list')).b.tables.filter(x => x.code === code).length, 0); t('nor private ones', (await B.sit(hid), await A.go('GET', 'live/list')).b.tables.filter(x => x.code === hid).length, 0);
console.log(n + ' checks, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
