/* The casino's own coin pusher: one deck, shared by everybody, and always the
   same one. It is the only coin pusher there is for anybody signed in. When others
   are waiting, people take turns of ten coins; alone, you just play. Whatever goes over the front belongs
   to whoever dropped last. The deck only moves while somebody is playing it, and nobody can lose anything at it.

   It runs here, on the same physics the phones have, and every phone is sent
   the deck every two seconds and each drop as it happens. The phones run it on
   between times, so it is smooth; what counts is what happened here. */
import { pusherMake, pusherPack, pusherUnpack, pusherTopUp, pusherDrop, pusherRun, PUSHERCFG } from './pusher.js';
export const PAYS = [1, 50, 500], TURN = 10, SILVER = 20, GIFT = SILVER + 1, TOPUP = 10;      // each day: a gold and twenty silvers of your own
const TICK = 2000, GAP = 60, IDLE = 30000, AFTER = 3000, REST = 60000;
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(Date.now() - 4 * 36e5);      // the day turns at 4 in the morning, like the match board's
const hex = () => [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join('');

function wake(T, now) {
  const S = T.s, seed = hash(String(Math.random()));
  if (!T.deck) { T.deck = S.deck && pusherUnpack(S.deck, seed) || pusherMake(seed); T.deckAt = now; S.line = S.line || []; S.gift = S.gift || {}; }
  const d = today(); if (S.day !== d) { S.day = d; S.gift = {}; pusherTopUp(T.deck, hash('cozy-casino/big/' + d), TOPUP); }
  T.deck.posts = hash('cozy-casino/bigposts/' + d) % PUSHERCFG.POSTS.length;
}
// bring the deck up to now. A long gap means nobody was here, and it stood still
function run(T, now) {
  const S = T.s, gap = now - T.deckAt; T.deckAt = now; if (gap > 0 && gap < 6000) pusherRun(T.deck, gap / 1000);
  let win = 0; for (const o of T.deck.out) win += PAYS[o.tier]; T.deck.out.length = 0; if (!win || !S.last) return null;
  const rid = hex(); S.owed[rid] = { u: S.last, win, at: now }; return { u: S.last, rid, win };
}
function next(T, now) { const S = T.s; S.turn = null; while (S.line.length && !S.turn) { const u = S.line.shift(); if (T.here(u)) S.turn = { u, left: TURN, since: now }; } }
function turns(T, now) {
  const S = T.s, t = S.turn; S.line = S.line.filter(u => T.here(u));
  if (!t ? S.line.length : !T.here(t.u) || (!t.left && now - t.since > AFTER) || (S.line.length && now - t.since > IDLE)) next(T, now);
}
// a minute after the last coin the deck rests, so a phone left open does not keep it running all day
const still = (T, now) => !T.s.line.length && now - (T.s.moved || 0) > REST;
const state = (T, u) => ({ turn: T.s.turn ? { u: T.s.turn.u, left: T.s.turn.left } : null, line: T.s.line, gift: Math.max(0, GIFT - (T.s.gift[u] || 0)) });
function show(T, deck) { const base = deck ? { t: 'deck', at: T.deckAt, d: pusherPack(T.deck), posts: T.deck.posts, still: still(T, Date.now()) } : { t: 'turn' }; for (const w of T.socks()) T.send(w, { ...base, ...state(T, w.deserializeAttachment().u) }); }
async function save(T, paid, now) {
  const S = T.s; for (const r in S.owed) if (now - S.owed[r].at > 5184e6) delete S.owed[r];
  S.deck = pusherPack(T.deck); await T.keep(); if (paid) T.tell(paid.u, { t: 'paid', rid: paid.rid, win: paid.win });      // written down first, then said
}
export async function tick(T) {
  const now = Date.now(); if (!T.s) return; wake(T, now); const paid = run(T, now); turns(T, now); await save(T, paid, now); show(T, true);
  T.going = T.socks().length > 0 && !still(T, now); if (T.going) await T.ctx.storage.setAlarm(now + TICK); else T.deck = null;
}
async function go(T, now) { if (!T.going) { T.going = true; await T.ctx.storage.setAlarm(now + TICK); } }
export async function say(T, w, u, m) {
  const S = T.s, now = Date.now(); wake(T, now);
  if (m.t === 'unline') { S.line = S.line.filter(x => x !== u); show(T, false); return; }
  if (m.t !== 'drop' || !Number.isFinite(m.x)) return;
  if (!S.turn && !S.line.length) S.turn = { u, left: TURN, since: now };
  if (!S.turn || S.turn.u !== u) { if (!S.line.includes(u)) S.line.push(u); turns(T, now); await go(T, now); show(T, false); return; }
  if (S.turn.left <= 0 && !S.line.length) S.turn.left = TURN;      // nobody is waiting: carry on
  if (S.turn.left <= 0 || now - (T.dropAt || 0) < GAP) return;
  const paid = run(T, now), had = S.gift[u] || 0, tier = !had ? 2 : had < GIFT ? 1 : 0, x = Math.round(m.x);
  if (!pusherDrop(T.deck, x, tier)) { T.send(w, { t: 'full' }); return; }
  T.dropAt = S.moved = now; S.last = u; S.turn.left--; S.turn.since = now; if (tier) S.gift[u] = (S.gift[u] || 0) + 1;
  if (paid) await save(T, paid, now);
  T.all({ t: 'drop', u, x, tier, at: now }); await go(T, now); show(T, false);
}
