/* ============================ a live table ============================
   One of these runs for each table, wherever its players are. It holds who is
   sitting, what has been said, the round, and what it owes.

   Money. The wallet is on the phone, so a stake leaves it there, with a receipt
   the phone keeps. The table keeps the other half. When the round is over it
   writes down what each receipt won BEFORE it says so, and goes on owing it
   until the phone says it has it. So a dropped call, a flat battery or a closed
   tab can delay a win but never lose one, and never pay it twice.

   Time. Nobody is hurried: there is no clock on a decision. When everyone else
   is in and has waited a while, they may start without whoever is away.

   One table is not a table: "~lobby" is the list of the open ones. */
import { DurableObject } from 'cloudflare:workers';
import { bingo } from './bingo.js';
const GAMES = { bingo }, SEATS = 10, WAIT = 45000, HOUR = 36e5, DAY = 24 * HOUR, KEEP = 60 * DAY;
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });

export class Table extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.said = new Map();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(async () => { this.s = await ctx.storage.get('s') || null; this.list = await ctx.storage.get('list') || {}; });
  }
  async fetch(req) {
    const path = new URL(req.url).pathname, h = req.headers;
    if (path === '/ws') return this.sit(req, { u: Number(h.get('x-uid')), name: decodeURIComponent(h.get('x-name')), icon: JSON.parse(decodeURIComponent(h.get('x-icon') || 'null')) });
    const b = await req.json();
    if (path === '/init') {
      if (!this.s) { this.s = { code: b.code, game: b.game, open: !!b.open, phase: 'open', round: 0, seats: {}, order: [], at: 0, chat: [], since: 0, owed: {} }; await this.keep(); await this.sleepy(); }
      return json({ code: this.s.code });
    }
    if (path === '/settle') return json(await this.settle(b));
    if (path === '/kick') { for (const w of this.ctx.getWebSockets(String(b.u))) try { w.close(4003, 'blocked'); } catch (e) { /* gone */ } return json({}); }
    // the lobby's own three
    if (path === '/note') { if (b.n > 0) this.list[b.code] = { ...b, t: Date.now() }; else delete this.list[b.code]; await this.ctx.storage.put('list', this.list); return json({}); }
    if (path === '/list') { const now = Date.now(); return json(Object.values(this.list).filter(x => x.open && now - x.t < 12 * HOUR).sort((a, c) => c.n - a.n || c.t - a.t).slice(0, 30).map(({ code, game, n, names, playing, max }) => ({ code, game, n, names, playing, max }))); }
    if (path === '/kickall') { await Promise.allSettled(Object.keys(this.list).map(c => this.other(c, '/kick', b))); return json({}); }
    return json({}, 404);
  }
  other(name, path, body) { return this.env.TABLES.get(this.env.TABLES.idFromName(name)).fetch('https://table' + path, { method: 'POST', body: JSON.stringify(body) }); }
  keep() { return this.ctx.storage.put('s', this.s); }

  /* ---------- who is here ---------- */
  socks(u) { return this.ctx.getWebSockets(u === undefined ? undefined : String(u)).filter(w => w.readyState === 1); }
  here(u) { return this.socks(u).length > 0; }
  send(w, o) { try { w.send(JSON.stringify(o)); } catch (e) { /* gone */ } }
  all(o) { const t = JSON.stringify(o); for (const w of this.socks()) try { w.send(t); } catch (e) { /* gone */ } }
  tell(u, o) { for (const w of this.socks(u)) this.send(w, o); }
  async sit(req, who) {
    if (req.headers.get('upgrade') !== 'websocket') return json({}, 426);
    const pair = new WebSocketPair(), [mine, theirs] = Object.values(pair), S = this.s;
    const no = (code, why) => { theirs.accept(); theirs.close(code, why); return new Response(null, { status: 101, webSocket: mine }); };
    if (!S) return no(4004, 'closed');
    const n = Object.keys(S.seats).filter(u => this.here(u)).length;
    if (!S.seats[who.u] && n >= SEATS) return no(4005, 'full');
    for (const w of this.socks(who.u)) try { w.close(4001, 'elsewhere'); } catch (e) { /* gone */ }
    this.ctx.acceptWebSocket(theirs, [String(who.u)]); theirs.serializeAttachment({ u: who.u });
    const seat = S.seats[who.u] || (S.seats[who.u] = { cards: null, rid: '', watch: false });
    seat.name = who.name; seat.icon = who.icon;
    await this.keep(); this.send(theirs, this.whole(who.u)); this.seats(); await this.note();
    return new Response(null, { status: 101, webSocket: mine });
  }
  seen(u) { const s = this.s.seats[u], g = GAMES[this.s.game]; return { u: +u, name: s.name, icon: s.icon, here: this.here(u), in: s.cards ? s.cards.length : 0, watch: s.watch, lines: s.cards && this.s.phase !== 'open' ? g.count(s.cards, this.s.order.slice(0, this.s.at)) : 0, won: s.won || 0 }; }
  seatList() { return Object.keys(this.s.seats).map(u => this.seen(u)); }
  seats() { this.all({ t: 'seats', seats: this.seatList(), wait: this.waited(), phase: this.s.phase }); }
  whole(u) {
    const S = this.s, me = S.seats[u], owed = {};
    for (const r in S.owed) if (S.owed[r].u === u) owed[r] = S.owed[r].win;
    return { t: 'state', you: u, code: S.code, game: S.game, open: S.open, phase: S.phase, round: S.round, steps: GAMES[S.game].steps, called: S.phase === 'open' ? [] : S.order.slice(0, S.at), seats: this.seatList(), mine: me.cards ? { rid: me.rid, cards: me.cards } : null, owed, chat: S.chat, wait: this.waited() };
  }
  // how long until the ones who are in may start without the rest, or -1 if nobody is waiting
  waited() { return this.s.phase === 'open' && this.s.since ? Math.max(0, this.s.since + WAIT - Date.now()) : -1; }
  async note() {
    const S = this.s; if (!S) return; const here = this.seatList().filter(x => x.here);
    try { await this.other('~lobby', '/note', { code: S.code, game: S.game, open: S.open, n: here.length, names: here.slice(0, 6).map(x => x.name), playing: S.phase !== 'open', max: SEATS }); } catch (e) { /* the list can be behind; the table cannot */ }
  }

  /* ---------- what a player can do ---------- */
  async webSocketMessage(w, text) {
    if (typeof text !== 'string' || text.length > 2000 || !this.s) return;
    let m; try { m = JSON.parse(text); } catch (e) { return; }
    const S = this.s, u = w.deserializeAttachment().u, me = S.seats[u], g = GAMES[S.game]; if (!me || !m) return;
    if (m.t === 'say') {
      const say = String(m.m || '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, 200), now = Date.now(); if (!say) return;
      const mine = (this.said.get(u) || []).filter(t => now - t < 8000); if (mine.length >= 5) { this.send(w, { t: 'slow' }); return; }
      mine.push(now); this.said.set(u, mine);
      const c = { u, name: me.name, m: say }; S.chat.push(c); S.chat = S.chat.slice(-30); this.all({ t: 'say', ...c }); await this.keep(); return;
    }
    if (m.t === 'in') {
      const n = m.n | 0, rid = String(m.rid || '');
      if (!/^[0-9a-f]{16,40}$/.test(rid) || n < 1 || n > g.max || S.phase !== 'open' || me.cards || S.owed[rid]) { if (me.rid !== rid) this.send(w, { t: 'no', rid }); return; }
      me.cards = g.deal(n); me.rid = rid; me.watch = false; me.won = 0; if (!S.since) S.since = Date.now();
      await this.keep(); this.tell(u, { t: 'mine', rid, cards: me.cards }); this.seats(); await this.ready(); return;
    }
    // changed their mind before the start: the stake goes back
    if (m.t === 'watch') {
      if (S.phase !== 'open') return; const rid = me.rid, had = !!me.cards; me.cards = null; me.rid = ''; me.watch = true;
      if (!Object.values(S.seats).some(s => s.cards)) S.since = 0;
      await this.keep(); if (had) this.tell(u, { t: 'no', rid }); this.seats(); await this.ready(); return;
    }
    if (m.t === 'go') { if (me.cards && this.waited() === 0) await this.begin(); return; }
    if (m.t === 'got') { await this.settle({ u, ids: [], got: m.ids }); }
  }
  async webSocketClose(w, code) { try { w.close(code === 1005 || code === 1006 ? 1000 : code); } catch (e) { /* gone */ } await this.left(w); }
  async webSocketError(w) { await this.left(w); }
  async left(w) {
    const S = this.s, a = w.deserializeAttachment(); if (!S || !a || this.socks(a.u).some(x => x !== w)) return;
    const s = S.seats[a.u]; if (s && !s.cards) delete S.seats[a.u];              // a stake keeps its seat
    if (!this.socks().some(x => x !== w)) { S.chat = []; if (S.phase === 'open') await this.sleepy(); }
    await this.keep(); this.seats(); await this.note(); if (S.phase === 'open') await this.ready();
  }

  /* ---------- the round ---------- */
  async ready() {
    const S = this.s; if (S.phase !== 'open') return; const L = Object.entries(S.seats);
    if (!L.some(([, s]) => s.cards)) return;
    if (L.some(([u, s]) => !s.cards && !s.watch && this.here(u))) return;       // somebody is still choosing
    if (!L.some(([u, s]) => s.cards && this.here(u))) return;                   // nobody who is in is here to see it
    await this.begin();
  }
  async begin() {
    const S = this.s; S.phase = 'play'; S.round++; S.order = GAMES[S.game].order(); S.at = 0; S.since = 0;
    await this.keep(); this.all({ t: 'start', round: S.round, steps: GAMES[S.game].steps }); this.seats(); await this.ctx.storage.setAlarm(Date.now() + 2600); await this.note();
  }
  async alarm() {
    const S = this.s, now = Date.now(); if (!S) { await this.tidy(); return; }
    if (S.phase === 'play') {
      const g = GAMES[S.game]; if (S.at >= g.steps) { await this.end(); return; }
      const was = S.order.slice(0, S.at), n = S.order[S.at++], is = S.order.slice(0, S.at), made = [];
      for (const u in S.seats) { const s = S.seats[u]; if (!s.cards) continue; const a = g.count(s.cards, was), b = g.count(s.cards, is); if (b > a) made.push({ u: +u, lines: b }); }
      await this.keep(); this.all({ t: 'ball', n, at: S.at, made });
      await this.ctx.storage.setAlarm(now + (S.at >= g.steps ? 2600 : g.pace)); return;
    }
    if (!this.socks().length) {                  // empty for a day: put it away, but not what it owes
      const owed = S.owed; this.s = null; await this.ctx.storage.delete('s'); if (Object.keys(owed).length) { await this.ctx.storage.put('owed', owed); await this.ctx.storage.setAlarm(now + KEEP); } else await this.ctx.storage.deleteAll();
    }
  }
  async end() {
    const S = this.s, g = GAMES[S.game], res = [], now = Date.now();
    for (const u in S.seats) {
      const s = S.seats[u]; if (!s.cards) continue; const win = g.win(s.cards, S.order), lines = g.count(s.cards, S.order);
      S.owed[s.rid] = { u: +u, win, at: now }; res.push({ u: +u, name: s.name, rid: s.rid, lines, win, cost: s.cards.length * g.price });
      s.won = win; s.cards = null; s.rid = ''; if (!this.here(u)) delete S.seats[u];
    }
    for (const r in S.owed) if (now - S.owed[r].at > KEEP) delete S.owed[r];
    S.phase = 'open'; S.since = 0; await this.keep();                            // written down first, then said
    this.all({ t: 'end', res: res.map(({ u, name, lines, win, cost }) => ({ u, name, lines, win, cost })) });
    for (const r of res) this.tell(r.u, { t: 'won', rid: r.rid, win: r.win });
    this.seats(); await this.note(); if (!this.socks().length) await this.sleepy();
  }
  sleepy() { return this.ctx.storage.setAlarm(Date.now() + DAY); }
  async tidy() { const owed = await this.ctx.storage.get('owed'); if (owed) await this.ctx.storage.deleteAll(); }
  /* A phone asking about its receipts: still being played, won this much, or
     never heard of it, in which case the phone gives itself the stake back. */
  async settle({ u, ids, got }) {
    const S = this.s, owed = S ? S.owed : await this.ctx.storage.get('owed') || {}, out = {};
    for (const r of Array.isArray(ids) ? ids.slice(0, 50) : []) { const seat = S && S.seats[u]; out[r] = seat && seat.rid === r ? 'live' : owed[r] && owed[r].u === u ? owed[r].win : null; }
    let n = 0; for (const r of Array.isArray(got) ? got.slice(0, 50) : []) if (owed[r] && owed[r].u === u) { delete owed[r]; n++; }
    if (n) { if (S) await this.keep(); else await this.ctx.storage.put('owed', owed); }
    return out;
  }
}
export default { fetch: () => new Response('The live tables are open.') };
