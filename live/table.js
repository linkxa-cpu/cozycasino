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
import { blackjack } from './blackjack.js';
import * as P from './holdem.js';
import { roulette, race, keno } from './luck.js';
import * as big from './big.js';
import * as pot from './pot.js';
// poker keeps its own time and its own seats; the table looks after who is here, and the money
const poker = { seats: P.HD_SEATS, steps: 0, own: true, count: () => 0 };
// not a table: the one chat the whole casino shares
const house = { seats: 500, steps: 0, count: () => 0 };
const push = house;                           // nor is the shared coin pusher: live/big.js runs it
const GAMES = { house, push, bingo, blackjack, poker, roulette, race, keno }, WAIT = 45000, HOUR = 36e5, DAY = 24 * HOUR, KEEP = 60 * DAY;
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
      if (!this.s) { this.s = { code: b.code, game: b.game, open: !!b.open, phase: 'open', round: 0, seats: {}, order: [], at: 0, chat: [], since: 0, owed: {}, ...(b.game === 'poker' ? { pk: P.hdNew() } : {}) }; if (GAMES[b.game].fresh) GAMES[b.game].fresh(this.s); await this.keep(); await this.sleepy(); }
      return json({ code: this.s.code });
    }
    if (path === '/pot') return json({ ...pot.view(this.s || {}), last: [] });      // who won is for people who are signed in
    if (path === '/settle') return json(await this.settle(b));
    if (path === '/kick') { for (const w of this.ctx.getWebSockets(String(b.u))) try { w.close(4003, 'blocked'); } catch (e) { /* gone */ } if (this.s && this.s.pot && this.s.pot.last.some(x => x.u === b.u)) { this.s.pot.last = this.s.pot.last.filter(x => x.u !== b.u); await this.keep(); } if (this.s && this.s.chat.some(c => c.u === b.u)) { this.s.chat = this.s.chat.filter(c => c.u !== b.u); await this.keep(); this.all({ t: 'gone', u: b.u }); } return json({}); }
    // the lobby's own three
    if (path === '/note') { if (b.n > 0) this.list[b.code] = { ...b, t: Date.now() }; else delete this.list[b.code]; await this.ctx.storage.put('list', this.list); return json({}); }
    if (path === '/list') { const now = Date.now(); return json(Object.values(this.list).filter(x => x.open && now - x.t < 12 * HOUR).sort((a, c) => c.n - a.n || c.t - a.t).slice(0, 30).map(({ code, game, n, names, playing, max, buy }) => ({ code, game, n, names, playing, max, buy }))); }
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
    if (!S.seats[who.u] && n >= GAMES[S.game].seats) return no(4005, 'full');
    for (const w of this.socks(who.u)) try { w.close(4001, 'elsewhere'); } catch (e) { /* gone */ }
    this.ctx.acceptWebSocket(theirs, [String(who.u)]); theirs.serializeAttachment({ u: who.u });
    const seat = S.seats[who.u] || (S.seats[who.u] = { cards: null, rid: '', watch: false });
    seat.name = who.name; seat.icon = who.icon;
    if (S.pk) P.hdAway(S.pk, String(who.u), false, Date.now());
    if (S.game === 'push') { this.send(theirs, this.whole(who.u)); this.seats(); await big.tick(this); await this.note(); return new Response(null, { status: 101, webSocket: mine }); }
    await this.keep(); this.send(theirs, this.whole(who.u)); this.seats(); await this.note(); if (S.pk) await this.pkRun();
    return new Response(null, { status: 101, webSocket: mine });
  }
  seen(u) { const s = this.s.seats[u], g = GAMES[this.s.game], on = this.socks(u)[0], at = on && on.deserializeAttachment().at; return { u: +u, name: s.name, icon: s.icon, here: this.here(u), ...(at ? { at } : {}), in: s.cards ? s.cards.length : 0, watch: s.watch, ...(g.hands && s.cards ? { hands: s.cards } : {}), ...(g.draw && s.cards ? { bets: s.cards } : {}), lines: s.cards && this.s.phase !== 'open' ? g.count(s.cards, this.s.order.slice(0, this.s.at)) : 0, won: s.won || 0 }; }
  // the dealer's second card is nobody's business until every hand is played
  dealt() { const S = this.s; return !S.dealer || S.phase === 'open' ? [] : S.phase === 'play' ? S.dealer.slice(0, 1) : S.dealer; }
  seatList() { return Object.keys(this.s.seats).map(u => this.seen(u)); }
  seats() { this.all({ t: 'seats', seats: this.seatList(), wait: this.waited(), phase: this.s.phase, dealer: this.dealt(), card: this.s.card }); }
  whole(u) {
    const S = this.s, me = S.seats[u], owed = {};
    for (const r in S.owed) if (S.owed[r].u === u) owed[r] = S.owed[r].win;
    return { t: 'state', you: u, code: S.code, game: S.game, open: S.open, phase: S.phase, round: S.round, steps: GAMES[S.game].steps, called: S.phase === 'open' ? [] : S.order.slice(0, S.at), seats: this.seatList(), mine: S.pk ? (me.rid ? { rid: me.rid, more: [], cards: [] } : null) : me.cards ? { rid: me.rid, more: me.more || [], cards: me.cards } : null, owed, dealer: this.dealt(), card: S.card, chat: S.chat, wait: this.waited(), ...(S.game === 'house' ? { pot: pot.view(S) } : {}) };
  }
  // how long until the ones who are in may start without the rest, or -1 if nobody is waiting
  waited() { return this.s.since && (this.s.phase === 'open' || this.s.phase === 'play') ? Math.max(0, this.s.since + WAIT - Date.now()) : -1; }
  async note() {
    const S = this.s; if (!S) return; const here = this.seatList().filter(x => x.here);
    try { await this.other('~lobby', '/note', { code: S.code, game: S.game, open: S.open, n: here.length, names: here.slice(0, 6).map(x => x.name), playing: S.pk ? P.hdLive(S.pk) : S.phase !== 'open', max: GAMES[S.game].seats, buy: S.pk && S.pk.who.length ? S.pk.buy : 0 }); } catch (e) { /* the list can be behind; the table cannot */ }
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
      const c = { u, name: me.name, m: say }; S.chat.push(c); S.chat = S.chat.slice(-50); this.all({ t: 'say', ...c }); await this.keep(); return;
    }
    if (m.t === 'got') { await this.settle({ u, ids: [], got: m.ids }); return; }
    // which game somebody has open, so the floor can show their face on it. Kept with the line, never written down
    if (S.game === 'house') {
      if (m.t === 'bet') { await pot.bet(this, w, u, m); return; }
      if (m.t !== 'at' || !/^[a-z]{0,12}$/.test(m.g)) return; const now = Date.now(), a = w.deserializeAttachment();
      if (a.at === m.g || now - (a.t || 0) < 300) return; w.serializeAttachment({ u, at: m.g, t: now }); this.seats(); return;
    }
    if (S.game === 'push') { await big.say(this, w, u, m); return; }
    if (S.pk) { await this.pkSay(w, u, me, m); return; }
    if (m.t === 'in') {
      const n = m.n | 0, rid = String(m.rid || '');
      if (!/^[0-9a-f]{16,40}$/.test(rid) || S.phase !== 'open' || me.cards || S.owed[rid] || !g.buy(n, m.b)) { if (me.rid !== rid) this.send(w, { t: 'no', rid }); return; }
      me.cards = g.buy(n, m.b); me.rid = rid; me.more = []; me.watch = false; me.won = 0; if (!S.since) S.since = Date.now();
      await this.keep(); this.tell(u, { t: 'mine', rid, more: [], cards: me.cards }); this.seats(); await this.ready(); return;
    }
    // changed their mind before the start: the stake goes back
    if (m.t === 'watch') {
      if (S.phase !== 'open') return; const rid = me.rid, had = !!me.cards; me.cards = null; me.rid = ''; me.watch = true;
      if (!Object.values(S.seats).some(s => s.cards)) S.since = 0;
      await this.keep(); if (had) this.tell(u, { t: 'no', rid }); this.seats(); await this.ready(); return;
    }
    if (m.t === 'go') {
      if (!me.cards || this.waited() !== 0) return;
      if (S.phase === 'open') await this.begin();
      else if (g.hands && me.cards.every(h => h.done)) { for (const k in S.seats) if (S.seats[k].cards) g.stand(S.seats[k]); await this.played(); }
      return;
    }
    if (m.t === 'act') {
      const rid = String(m.rid || ''), paid = !!rid, bad = paid && (!/^[0-9a-f]{16,40}$/.test(rid) || rid === me.rid || (me.more || []).includes(rid) || S.owed[rid]);
      if (bad) return;
      if (!g.hands || S.phase !== 'play' || !me.cards || !g.act(S, me, m.a, paid)) { if (paid) this.send(w, { t: 'no', rid }); return; }
      if (paid) me.more.push(rid); if (!S.since && me.cards.every(h => h.done)) S.since = Date.now();
      await this.played(); return;
    }
  }
  async webSocketClose(w, code) { try { w.close(code === 1005 || code === 1006 ? 1000 : code); } catch (e) { /* gone */ } await this.left(w); }
  async webSocketError(w) { await this.left(w); }
  async left(w) {
    const S = this.s, a = w.deserializeAttachment(); if (!S || !a || this.socks(a.u).some(x => x !== w)) return;
    if (S.game === 'house' || S.game === 'push') { delete S.seats[a.u]; await this.keep(); this.seats(); await this.note(); return; }
    if (S.pk) { const id = String(a.u), sat = !!S.pk.seats[id]; if (sat) P.hdAway(S.pk, id, true, Date.now()); else delete S.seats[a.u]; if (!this.socks().some(x => x !== w)) S.chat = []; this.seats(); await this.pkRun(); await this.note(); return; }
    const s = S.seats[a.u]; if (s && !s.cards) delete S.seats[a.u];              // a stake keeps its seat
    if (!this.socks().some(x => x !== w)) {
      S.chat = [];                                 // the last one out: bets on a round that never began go back
      if (S.phase === 'open') { for (const u in S.seats) if (S.seats[u].cards) delete S.seats[u]; S.since = 0; await this.sleepy(); }
    }
    // walked away from a hand: a minute to come back, then it stands
    if (S.phase === 'play' && GAMES[S.game].hands && s && s.cards && !s.cards.every(h => h.done)) await this.ctx.storage.setAlarm(Date.now() + 60000);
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
    const S = this.s, g = GAMES[S.game]; S.phase = 'play'; S.round++; S.since = 0; g.begin(S, this.playing());
    await this.keep(); this.all({ t: 'start', round: S.round, steps: g.steps, out: g.draw ? S.out : undefined });
    if (g.hands) { if (this.playing().some(s => s.cards.every(h => h.done))) S.since = Date.now(); await this.played(); if (S.phase === 'play' && Object.keys(S.seats).some(u => S.seats[u].cards && !this.here(u))) await this.ctx.storage.setAlarm(Date.now() + 60000); }
    else { this.seats(); await this.ctx.storage.setAlarm(Date.now() + (g.draw ? g.show(S) : 2600)); }
    await this.note();
  }
  playing() { return Object.values(this.s.seats).filter(s => s.cards); }
  // a card game after every move: carry on, or it is the dealer's turn
  async played() {
    const S = this.s, g = GAMES[S.game];
    if (g.over(this.playing())) { g.dealer(S, this.playing()); S.phase = 'pay'; S.since = 0; await this.ctx.storage.setAlarm(Date.now() + 1000 + 750 * (S.dealer.length - 1)); }
    await this.keep(); this.seats();
  }
  async alarm() {
    const S = this.s, now = Date.now(); if (!S) { await this.tidy(); return; } if (S.game === 'house') return; if (S.game === 'push') { await big.tick(this); return; }
    if (S.pk && (this.socks().length || S.pk.who.length)) { await this.pkRun(); return; }
    if (S.phase === 'pay') { await this.end(); return; }
    if (S.phase === 'play' && GAMES[S.game].hands) {
      let n = 0; for (const u in S.seats) { const s = S.seats[u]; if (s.cards && !this.here(u) && !s.cards.every(h => h.done)) { GAMES[S.game].stand(s); n++; } }
      if (n) await this.played(); return;
    }
    if (S.phase === 'play') {
      const g = GAMES[S.game]; if (g.draw || S.at >= g.steps) { await this.end(); return; }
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
      const s = S.seats[u]; if (!s.cards) continue; const win = g.win(s.cards, S), lines = g.count(s.cards, S.order), more = s.more || [];
      S.owed[s.rid] = { u: +u, win, at: now }; for (const r of more) S.owed[r] = { u: +u, win: 0, at: now };      // the first receipt carries it all
      res.push({ u: +u, name: s.name, rid: s.rid, more, lines, win, cost: g.cost(s.cards) });
      s.won = win; s.cards = null; s.rid = ''; s.more = []; if (!this.here(u)) delete S.seats[u];
    }
    for (const r in S.owed) if (now - S.owed[r].at > KEEP) delete S.owed[r];
    S.phase = 'open'; S.since = 0; if (g.fresh) g.fresh(S); await this.keep();      // written down first, then said
    this.all({ t: 'end', res: res.map(({ u, name, lines, win, cost }) => ({ u, name, lines, win, cost })) });
    for (const r of res) this.tell(r.u, { t: 'won', rid: r.rid, more: r.more, win: r.win });
    this.seats(); await this.note(); if (!this.socks().length) await this.sleepy();
  }
  /* ---------- poker ---------- */
  async pkSay(w, u, me, m) {
    const S = this.s, T = S.pk, id = String(u), now = Date.now();
    if (m.t === 'in') {
      const rid = String(m.rid || ''); if (me.rid === rid) return;
      if (!/^[0-9a-f]{16,40}$/.test(rid) || me.rid || S.owed[rid] || !P.hdSit(T, id, m.n | 0, now)) { this.send(w, { t: 'no', rid }); return; }
      me.rid = rid; await this.keep(); this.tell(u, { t: 'mine', rid, more: [], cards: [] }); await this.pkRun(); await this.note(); return;
    }
    if (m.t === 'out') { if (!P.hdLeave(T, id, now)) return; }
    else if (m.t === 'act') { if (!P.hdAct(T, id, m.a, Number(m.n) || 0, now)) { this.send(w, { t: 'pk', v: P.hdView(T, id, now) }); return; } }
    else if (m.t === 'deal') { if (!P.hdDeal(T, id)) return; }
    else if (m.t === 'rest') { if (!P.hdOut(T, id, !!m.on, now)) return; }
    else if (m.t === 'go') { if (!P.hdSkip(T, id, now)) return; }
    else return;
    await this.pkRun(); if (m.t === 'out') await this.note();
  }
  // bring it up to date, write down what is owed, then show everybody their own view of it
  async pkRun() {
    const S = this.s, T = S.pk, now = Date.now(), home = []; P.hdTick(T, now);
    for (const p of T.paid) { const s = S.seats[p.u]; if (!s || !s.rid) continue; S.owed[s.rid] = { u: +p.u, win: p.chips, at: now }; home.push({ u: +p.u, rid: s.rid, win: p.chips }); s.rid = ''; if (!this.here(p.u)) delete S.seats[p.u]; }
    T.paid = []; for (const r in S.owed) if (now - S.owed[r].at > KEEP) delete S.owed[r];
    await this.keep(); for (const h of home) this.tell(h.u, { t: 'won', rid: h.rid, more: [], win: h.win });
    for (const w of this.socks()) this.send(w, { t: 'pk', v: P.hdView(T, String(w.deserializeAttachment().u), now) });
    if (home.length) this.seats(); const next = P.hdNext(T);
    if (next) await this.ctx.storage.setAlarm(Math.max(now + 20, next)); else if (!this.socks().length && !T.who.length) await this.sleepy(); else await this.ctx.storage.deleteAlarm();
  }
  sleepy() { return this.ctx.storage.setAlarm(Date.now() + DAY); }
  async tidy() { const owed = await this.ctx.storage.get('owed'); if (owed) await this.ctx.storage.deleteAll(); }
  /* A phone asking about its receipts: still being played, won this much, or
     never heard of it, in which case the phone gives itself the stake back. */
  async settle({ u, ids, got }) {
    const S = this.s, owed = S ? S.owed : await this.ctx.storage.get('owed') || {}, out = {};
    for (const r of Array.isArray(ids) ? ids.slice(0, 50) : []) { const seat = S && S.seats[u]; out[r] = seat && (seat.rid === r || (seat.more || []).includes(r)) ? 'live' : owed[r] && owed[r].u === u ? owed[r].win : null; }
    let n = 0; for (const r of Array.isArray(got) ? got.slice(0, 50) : []) if (owed[r] && owed[r].u === u) { delete owed[r]; n++; }
    if (n) { if (S) await this.keep(); else await this.ctx.storage.put('owed', owed); }
    return out;
  }
}
export default { fetch: () => new Response('The live tables are open.') };
