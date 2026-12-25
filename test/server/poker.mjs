// three people at a live poker table, over the wire: who sees what, and where the money goes
const U = 'http://localhost:8799', nap = ms => new Promise(r => setTimeout(r, ms)), rid = () => [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join('');
let n = 0, bad = 0; const t = (w, a, b) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; console.log('FAIL', w, 'got', JSON.stringify(a), 'want', JSON.stringify(b)); } };
class Q { constructor(x) { this.name = x; this.log = []; this.rid = ''; this.home = 0; this.into = 0; }
  async go(m, p, b) { const r = await fetch(U + '/api/' + p, { method: m, headers: { ...(b ? { 'content-type': 'application/json' } : {}), ...(this.ck ? { cookie: this.ck } : {}) }, body: b ? JSON.stringify(b) : undefined }); const s = r.headers.get('set-cookie'); if (s) this.ck = s.split(';')[0]; return { s: r.status, b: await r.json() }; }
  async join() { const r = await this.go('POST', 'join', { name: this.name, auth: 'ab'.repeat(32) }); if (r.s !== 200) throw r.b.say; return this; }
  sit(code) { this.code = code; this.ws = new WebSocket(U.replace('http', 'ws') + '/api/live/ws?code=' + code, { headers: { cookie: this.ck, origin: U } }); this.ws.onmessage = e => { const m = JSON.parse(e.data); this.log.push(m); if (m.t === 'state') this.id = String(m.you); if (m.t === 'pk') this.v = m.v; if (m.t === 'won' && m.rid === this.rid) { this.home += m.win; this.say({ t: 'got', ids: [m.rid] }); this.rid = ''; } if (m.t === 'no') this.no = m.rid; }; return nap(300); }
  say(o) { this.ws.send(JSON.stringify(o)); return nap(60); } buy(k) { this.rid = rid(); this.into += k; return this.say({ t: 'in', n: k, rid: this.rid }); }
  me() { return this.v.seats.find(s => s.u === this.id); } hole() { return this.v.hand.st.find(s => s.u === this.id); } }
const id = Math.random().toString(36).slice(2, 7), A = await new Q('A ' + id).join(), B = await new Q('B ' + id).join(), C = await new Q('C ' + id).join(), code = (await A.go('POST', 'live/new', { game: 'poker', open: true })).b.code;
await A.sit(code); await A.buy(100); await nap(200); t('alone, the dealer sits', A.v.seats.map(s => s.u === 'd'), [false, true]); t('his cards are his own', A.v.hand.st.find(s => s.u === 'd').cards, null);
const turn = async (P, a, k) => { await P.say({ t: 'act', a, n: k }); };
for (let k = 0; k < 160 && !A.v.hand.done; k++) { if (A.v.hand.turn === A.id) await turn(A, 'C'); await nap(150); } t('a hand to the end', A.v.hand.done, true);
if (!A.rid) await A.buy(100); await B.sit(code); await C.sit(code); const bad1 = rid(); await B.say({ t: 'in', n: 500, rid: bad1 }); t('one price to a table', B.no, bad1); await B.buy(100); await C.buy(100);
let hands = 0, last = null, saw = 0;
for (let k = 0; k < 900 && hands < 6; k++) {
  const v = A.v; if (v.hand && !v.hand.done && v.hand.st.length > 1 && !v.seats.some(s => s.u === 'd')) { for (const P of [A, B, C]) for (const s of P.v.hand.st) if (s.cards && s.u !== P.id && !P.v.hand.shown) saw++; }
  const w = v.hand && !v.hand.done && [A, B, C].find(P => P.id === v.hand.turn && P.v.hand && P.v.hand.may); if (w) { const m = w.v.hand.may, x = Math.random(); await turn(w, x < .15 ? 'F' : x < .75 || !m.raise ? 'C' : 'R', m.lo); }
  if (v.hand && v.hand.done && v.hand !== last && JSON.stringify(v.hand.res) !== last) { last = JSON.stringify(v.hand.res); hands++; for (const P of [A, B, C]) if (!P.rid) await P.buy(100); }
  await nap(60);
}
t('six hands dealt on their own', hands, 6); t('nobody saw a card they should not', saw, 0); t('no dealer with people there', A.v.seats.some(s => s.u === 'd'), false);
B.ws.close(); await nap(200); await B.sit(code); t('a dropped call keeps the seat', !!B.me() || !B.rid, true);
for (const P of [A, B, C]) await P.say({ t: 'out' }); await nap(500); const dealer = A.into + B.into + C.into - A.home - B.home - C.home; t('everybody has gone home', A.v.seats.filter(s => s.u !== 'd').length, 0);
t('only the hands with the dealer moved money', Math.abs(dealer) <= 100, true); t('nothing left owing', (await A.go('POST', 'live/settle', { code, ids: ['ab'.repeat(12)] })).b.ids['ab'.repeat(12)], null);
console.log(n + ' checks, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
