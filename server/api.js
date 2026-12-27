/* ============================ the casino's server ============================
   Accounts, saved casinos and scoreboards, on Cloudflare Pages with a D1
   database bound as DB and a secret called HOST_KEY.

   What it keeps about a person: a username, a scrambled password, an icon, a
   casino and their daily scores. No email, no real name, no address, no log.

   - The password never arrives. The browser scrambles it, slowly, and sends the
     result; that is salted and hashed again here. So a stolen database is still
     as slow to guess at as the browser made it.
   - A score never arrives either. The swaps do, and they are played again here.
   - The wallet is not ranked, because it is kept on the phone and could be
     edited there. */
import { play, dayNo, RULES } from './rules.js';
import { score as score2, SWAPS as SWAPS2 } from './rules2.js';
const FIRST = 20813;                                               // 26 December 2026: the match board and the daily board became one
const STEP = 40;                                                   // swaps played back in one request: quick enough for the free plan

const enc = new TextEncoder(), DAY = 864e5, YEAR = 366 * DAY;
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const some = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const same = (a, b) => { if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
// no letters or numbers that look like one another, because it is copied by hand
const CODE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => [...crypto.getRandomValues(new Uint8Array(16))].map((x, i) => (i && i % 4 === 0 ? '-' : '') + CODE[x % CODE.length]).join('');
const codeKey = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

class No extends Error { constructor(status, say, more) { super(say); this.status = status; this.more = more; } }
const reply = (o, status = 200, head = {}) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...head } });
const cookie = (t, age) => ({ 'set-cookie': `cozy=${t}; Path=/api; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax` });

const TABLES = [
  `CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, key TEXT NOT NULL UNIQUE, salt TEXT NOT NULL, auth TEXT NOT NULL, code TEXT NOT NULL, icon TEXT, made INTEGER NOT NULL, blocked INTEGER NOT NULL DEFAULT 0, grp TEXT NOT NULL DEFAULT '')`,
  `CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, user INTEGER NOT NULL, made INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS sessions_user ON sessions (user)`,
  `CREATE TABLE IF NOT EXISTS saves (user INTEGER PRIMARY KEY, rev INTEGER NOT NULL, data TEXT NOT NULL, at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS spares (user INTEGER NOT NULL, rev INTEGER NOT NULL, data TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (user, rev))`,
  `CREATE TABLE IF NOT EXISTS scores (user INTEGER NOT NULL, day INTEGER NOT NULL, pts INTEGER NOT NULL, swaps TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (day, user))`,
  // a day's board while it is being played: the board as it stands, and what it is worth
  `CREATE TABLE IF NOT EXISTS plays (user INTEGER NOT NULL, day INTEGER NOT NULL, n INTEGER NOT NULL, pts INTEGER NOT NULL, state TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (day, user))`,
  `CREATE TABLE IF NOT EXISTS slow (key TEXT PRIMARY KEY, n INTEGER NOT NULL, until INTEGER NOT NULL)`];
let ready = null;

/* So many goes in so long. A whole office can share one internet address, so
   the limit on signing up has to let a group of coworkers in on one morning. */
async function slow(db, key, most, ms) {
  const now = Date.now(), k = (await sha('slow/' + key)).slice(0, 32);       // the address itself is not written down
  const r = await db.prepare('INSERT INTO slow (key, n, until) VALUES (?1, 1, ?2) ON CONFLICT(key) DO UPDATE SET n = CASE WHEN until < ?3 THEN 1 ELSE n + 1 END, until = CASE WHEN until < ?3 THEN ?2 ELSE until END RETURNING n').bind(k, now + ms, now).first();
  if (r.n > most) throw new No(429, 'Too many tries. Wait a few minutes and try again.');
}
const slowClear = async (db, key) => db.prepare('DELETE FROM slow WHERE key = ?').bind((await sha('slow/' + key)).slice(0, 32)).run();

const RESERVED = /^(host|admin|administrator|moderator|mod|cozycasino|thehouse|house|dealer)$/;
function nameOf(v) {
  const n = String(v || '').trim().replace(/\s+/g, ' ');
  if (!/^[A-Za-z0-9][A-Za-z0-9 _.-]{1,12}[A-Za-z0-9]$/.test(n)) throw new No(400, 'A username is 3 to 14 letters and numbers. Spaces are fine in the middle.');
  if (RESERVED.test(n.toLowerCase().replace(/[^a-z]/g, ''))) throw new No(400, 'That name is kept for the house. Pick another.');
  return n;
}
const keyOf = v => String(v || '').trim().replace(/\s+/g, ' ').toLowerCase();
function authOf(v) { if (!/^[0-9a-f]{64}$/.test(v || '')) throw new No(400, 'Something went wrong with that password. Try again.'); return v; }
function iconOf(v) { const s = v && typeof v === 'object' && !Array.isArray(v) ? JSON.stringify(v) : null; return s && s.length <= 1500 ? s : null; }
function saveOf(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new No(400, 'That casino could not be read.');
  for (const k in v) if (!/^slotmatch\.[\w.]{1,40}$/.test(k) || typeof v[k] !== 'string') throw new No(400, 'That casino could not be read.');
  const s = JSON.stringify(v); if (s.length > 4e5) throw new No(413, 'That casino is too big to save.');
  try { const b = JSON.parse(v['slotmatch.save.v4']); if (!(b.wallet >= 0) || !(b.earned >= 0)) throw 0; } catch (e) { throw new No(400, 'That casino could not be read.'); }
  return s;
}

async function start(db, user) {
  const t = some(32); await db.prepare('INSERT INTO sessions (hash, user, made) VALUES (?, ?, ?)').bind(await sha(t), user, Date.now()).run();
  return cookie(t, YEAR / 1000);
}
async function who(req, db) {
  const m = /(?:^|;\s*)cozy=([0-9a-f]{64})/.exec(req.headers.get('cookie') || ''); if (!m) return null;
  const hash = await sha(m[1]);
  const u = await db.prepare('SELECT u.*, s.hash AS session FROM sessions s JOIN users u ON u.id = s.user WHERE s.hash = ? AND s.made > ?').bind(hash, Date.now() - YEAR).first();
  return u || null;
}
const erase = (db, id) => db.batch(['sessions', 'saves', 'spares', 'scores', 'plays'].map(t => db.prepare(`DELETE FROM ${t} WHERE user = ?`).bind(id)).concat(db.prepare('DELETE FROM users WHERE id = ?').bind(id)));

/* ---------- the boards ---------- */
const weekOf = d => d - (d + 3) % 7;                              // Monday
const monthOf = d => { const t = new Date(d * DAY); return Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), 1) / DAY; };
const monthEnd = d => { const t = new Date(d * DAY); return Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 1) / DAY - 1; };
async function board(db, me, from, to) {
  const rows = (await db.prepare('SELECT u.id, u.name, u.icon, SUM(s.pts) AS pts, COUNT(*) AS days FROM scores s JOIN users u ON u.id = s.user WHERE s.day BETWEEN ? AND ? AND u.blocked = 0 AND u.grp = ? GROUP BY u.id ORDER BY pts DESC, u.name LIMIT 500').bind(from, to, me.grp).all()).results;
  let place = 0; rows.forEach((r, i) => { r.place = i && r.pts === rows[i - 1].pts ? place : (place = i + 1); });      // ties share one
  const out = r => ({ place: r.place, name: r.name, icon: r.icon ? JSON.parse(r.icon) : null, pts: r.pts, days: r.days, me: r.id === me.id });
  const top = rows.slice(0, 20).map(out), mine = rows.find(r => r.id === me.id);
  if (mine && rows.indexOf(mine) >= 20) top.push(out(mine));
  return { from, to, players: rows.length, rows: top };
}

/* ---------- what can be asked ---------- */
const ASK = {
  async 'POST join'({ req, db, body, ip }) {
    const name = nameOf(body.name), key = keyOf(name), auth = authOf(body.auth);
    if (await db.prepare('SELECT 1 FROM users WHERE key = ?').bind(key).first()) throw new No(409, 'Someone already has that username.');
    await slow(db, 'join/' + ip, 40, 36e5);
    const salt = some(16), code = newCode();
    const r = await db.prepare('INSERT INTO users (name, key, salt, auth, code, icon, made) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(key) DO NOTHING RETURNING id').bind(name, key, salt, await sha(salt + auth), await sha(salt + codeKey(code)), iconOf(body.icon), Date.now()).first();
    if (!r) throw new No(409, 'Someone already has that username.');
    return [{ name, code, rev: 0 }, await start(db, r.id)];
  },
  async 'POST in'({ db, body, ip }) {
    const key = keyOf(body.name), auth = authOf(body.auth);
    await slow(db, 'in/' + key, 10, 6e5); await slow(db, 'from/' + ip, 100, 6e5);
    const u = await db.prepare('SELECT * FROM users WHERE key = ?').bind(key).first();
    // the same words either way, so nobody can fish for usernames here
    if (!u || !same(u.auth, await sha(u.salt + auth))) throw new No(401, 'That username and password do not match.');
    if (u.blocked) throw new No(403, 'This account is blocked. You can still play without signing in.');
    await slowClear(db, 'in/' + key);
    const s = await db.prepare('SELECT rev FROM saves WHERE user = ?').bind(u.id).first();
    return [{ name: u.name, rev: s ? s.rev : 0 }, await start(db, u.id)];
  },
  async 'POST recover'({ db, body, ip }) {
    const key = keyOf(body.name), auth = authOf(body.auth);
    await slow(db, 'code/' + key, 10, 36e5); await slow(db, 'from/' + ip, 100, 6e5);
    const u = await db.prepare('SELECT * FROM users WHERE key = ?').bind(key).first();
    if (!u || !same(u.code, await sha(u.salt + codeKey(body.code)))) throw new No(401, 'That username and recovery code do not match.');
    if (u.blocked) throw new No(403, 'This account is blocked. You can still play without signing in.');
    const code = newCode(), salt = some(16);
    await db.batch([db.prepare('UPDATE users SET salt = ?, auth = ?, code = ? WHERE id = ?').bind(salt, await sha(salt + auth), await sha(salt + codeKey(code)), u.id), db.prepare('DELETE FROM sessions WHERE user = ?').bind(u.id)]);
    await slowClear(db, 'code/' + key); await slowClear(db, 'in/' + key);
    const s = await db.prepare('SELECT rev FROM saves WHERE user = ?').bind(u.id).first();
    return [{ name: u.name, code, rev: s ? s.rev : 0 }, await start(db, u.id)];
  },
  async 'POST out'({ db, me }) { if (me) await db.prepare('DELETE FROM sessions WHERE hash = ?').bind(me.session).run(); return [{ ok: true }, cookie('', 0)]; },
  async 'GET me'({ db, me }) {
    need(me); const s = await db.prepare('SELECT rev, at FROM saves WHERE user = ?').bind(me.id).first();
    return { name: me.name, rev: s ? s.rev : 0, at: s ? s.at : 0 };
  },
  async 'GET save'({ db, me }) {
    need(me); const s = await db.prepare('SELECT rev, data, at FROM saves WHERE user = ?').bind(me.id).first();
    return s ? { rev: s.rev, at: s.at, data: JSON.parse(s.data) } : { rev: 0, at: 0, data: null };
  },
  /* `rev` is the one this device last had. If somebody has saved since, this
     one is not laid over the top of it: both are shown and the player picks. */
  async 'POST save'({ db, me, body }) {
    need(me); const data = saveOf(body.data), now = Date.now(), rev = body.rev | 0;
    const s = await db.prepare('SELECT rev, data, at FROM saves WHERE user = ?').bind(me.id).first(), have = s ? s.rev : 0;
    if (have !== rev) throw new No(409, 'Played somewhere else since.', { rev: have, at: s ? s.at : 0, data: s ? JSON.parse(s.data) : null });
    if (body.instead && s) await db.batch([db.prepare('INSERT OR REPLACE INTO spares (user, rev, data, at) VALUES (?, ?, ?, ?)').bind(me.id, s.rev, s.data, now), db.prepare('DELETE FROM spares WHERE user = ?1 AND (at < ?2 OR rev NOT IN (SELECT rev FROM spares WHERE user = ?1 ORDER BY rev DESC LIMIT 5))').bind(me.id, now - 30 * DAY)]);
    const r = await db.prepare('INSERT INTO saves (user, rev, data, at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(user) DO UPDATE SET rev = ?2, data = ?3, at = ?4 WHERE rev = ?5 RETURNING rev').bind(me.id, rev + 1, data, now, rev).first();
    if (!r) throw new No(409, 'Played somewhere else since.', await ASK['GET save']({ db, me }));
    return { rev: r.rev, at: now };
  },
  // the casino that was not picked is kept a month, in case that was a mistake
  async 'POST spare'({ db, me, body }) {
    need(me); const data = saveOf(body.data), now = Date.now();
    await db.prepare('INSERT OR REPLACE INTO spares (user, rev, data, at) VALUES (?, ?, ?, ?)').bind(me.id, -(now % 1e12), data, now).run();
    await db.prepare('DELETE FROM spares WHERE user = ?1 AND (at < ?2 OR at NOT IN (SELECT at FROM spares WHERE user = ?1 ORDER BY at DESC LIMIT 5))').bind(me.id, now - 30 * DAY).run();
    return { ok: true };
  },
  async 'POST icon'({ db, me, body }) { need(me); await db.prepare('UPDATE users SET icon = ? WHERE id = ?').bind(iconOf(body.icon), me.id).run(); return { ok: true }; },
  /* The swaps of the day's own board, a few at a time, played on from where the
     last lot left it. `from` is how many came before these. The first board
     that is finished counts. */
  async 'POST score'({ db, me, body }) {
    need(me); const day = body.day, m = body.m, today = dayNo(new Date()), now = Date.now();
    // a day's grace for a phone whose clock is fast, and a week for somebody who was offline
    if (!Number.isInteger(day) || day > today + 1 || day < today - 7) throw new No(400, 'That day is not open.');
    const was = await db.prepare('SELECT pts FROM scores WHERE day = ? AND user = ?').bind(day, me.id).first();
    const put = pts => db.prepare('INSERT OR REPLACE INTO scores (user, day, pts, swaps, at) VALUES (?, ?, ?, ?, ?)').bind(me.id, day, pts, '', now);
    if (body.v === undefined) {                                    // the old fifty-swap board
      if (day > FIRST || typeof m !== 'string' || !/^([0-9a-f]{2})+$/.test(m) || m.length > SWAPS2 * 2) throw new No(400, 'Those swaps could not be read.');
      if (was) return { pts: was.pts, first: false };
      const pts = score2(day, m); if (pts === null) throw new No(400, 'Those swaps do not play.');
      await put(pts).run(); return { pts, first: true };
    }
    if (body.v !== RULES || day < FIRST || typeof m !== 'string' || !/^([0-9a-f]{2})*$/.test(m) || m.length > STEP * 2 || !Number.isInteger(body.from) || body.from < 0) throw new No(400, 'Those swaps could not be read.');
    let row = await db.prepare('SELECT n, pts, state FROM plays WHERE day = ? AND user = ?').bind(day, me.id).first();
    // one the clock closed keeps its place in `plays`, and may still be caught up
    if (was && !row) return { pts: was.pts, done: true, first: false };
    if (body.anew && body.from === 0) row = null;
    if ((row ? row.n : 0) !== body.from) return { n: row ? row.n : 0 };
    let r = row; if (m) { r = play(day, row && row.state, m); if (!r) throw new No(400, 'Those swaps do not play.'); }
    if (!r) throw new No(400, 'Nothing has been played yet.');
    if (body.end) { await db.batch([put(r.pts), db.prepare('DELETE FROM plays WHERE day = ? AND user = ?').bind(day, me.id)]); return { pts: r.pts, done: true, first: true }; }
    if (m) await db.prepare('INSERT OR REPLACE INTO plays (user, day, n, pts, state, at) VALUES (?, ?, ?, ?, ?, ?)').bind(me.id, day, r.n, r.pts, r.state, now).run();
    if (m && was) await put(r.pts).run();
    return { n: r.n };
  },
  async 'GET board'({ db, me, url }) {
    need(me); const today = dayNo(new Date()), d = Number(url.searchParams.get('day')), now = Number(url.searchParams.get('now'));
    if (!Number.isInteger(d) || !Number.isInteger(now) || Math.abs(now - today) > 1 || d > now || d < 20000) throw new No(400, 'That day is not open.');
    // boards still out when the day turned over count for what they were worth
    await db.batch([db.prepare("INSERT OR IGNORE INTO scores (user, day, pts, swaps, at) SELECT user, day, pts, '', at FROM plays WHERE day < ?").bind(today), db.prepare('DELETE FROM plays WHERE day < ?').bind(today - 8)]);
    const kind = url.searchParams.get('kind');
    if (kind === 'week') return board(db, me, weekOf(d), Math.min(now, weekOf(d) + 6));
    if (kind === 'month') return board(db, me, monthOf(d), Math.min(now, monthEnd(d)));
    // nobody plays today against a number: the others show once yours is in
    if (d === now && !await db.prepare('SELECT 1 FROM scores WHERE day = ? AND user = ?').bind(d, me.id).first())
      return { from: d, to: d, wait: true, players: (await db.prepare('SELECT COUNT(*) AS n FROM scores s JOIN users u ON u.id = s.user WHERE s.day = ? AND u.blocked = 0 AND u.grp = ?').bind(d, me.grp).first()).n, rows: [] };
    return board(db, me, d, d);
  },
  async 'POST password'({ db, me, body }) {
    need(me); await slow(db, 'in/' + me.key, 10, 6e5);
    if (!same(me.auth, await sha(me.salt + authOf(body.old)))) throw new No(401, 'That is not your password now.');
    await db.batch([db.prepare('UPDATE users SET auth = ? WHERE id = ?').bind(await sha(me.salt + authOf(body.auth)), me.id), db.prepare('DELETE FROM sessions WHERE user = ? AND hash <> ?').bind(me.id, me.session)]);
    return { ok: true };
  },
  async 'POST delete'({ db, me, body }) {
    need(me); await slow(db, 'in/' + me.key, 10, 6e5);
    if (!same(me.auth, await sha(me.salt + authOf(body.auth)))) throw new No(401, 'That is not your password.');
    await erase(db, me.id); return [{ ok: true }, cookie('', 0)];
  },
  /* ---------- live tables: a door to live/table.js, which does the work ---------- */
  async 'POST live/new'({ db, env, me, body }) {
    need(me); await slow(db, 'table/' + me.id, 30, 36e5); if (!['bingo', 'blackjack', 'poker', 'roulette', 'race', 'keno'].includes(body.game)) throw new No(400, 'There is no table for that yet.');
    const code = [...crypto.getRandomValues(new Uint8Array(6))].map(x => CODE[x % CODE.length]).join('');
    await table(env, code, '/init', { code, game: body.game, open: !!body.open }); return { code };
  },
  async 'GET live/list'({ env, me }) { need(me); return { tables: await table(env, '~lobby', '/list', {}) }; },
  async 'GET live/ws'({ req, env, me, url }) {
    need(me); const from = req.headers.get('origin'); if (!from || new URL(from).host !== url.host) throw new No(403, 'Not from here.');
    const q = url.searchParams.get('code'), one = q === 'house' || q === 'push', code = one ? '~' + q : codeOf(q); if (one) await table(env, code, '/init', { code, game: q, open: false });
    return tables(env, code).fetch(new Request('https://table/ws', { headers: { upgrade: 'websocket', 'x-uid': String(me.id), 'x-name': encodeURIComponent(me.name), 'x-icon': encodeURIComponent(me.icon || 'null') } }));
  },
  // what is in the jackpot, for somebody who has not signed in
  async 'GET pot'({ env }) { return table(env, '~house', '/pot', {}); },
  async 'POST live/settle'({ env, me, body }) { need(me); return { ids: await table(env, codeOf(body.code), '/settle', { u: me.id, ids: body.ids, got: body.got }) }; },
  /* ---------- the host ---------- */
  async 'POST host'({ db, env, body, ip }) {
    if (!env.HOST_KEY || env.HOST_KEY.length < 12) throw new No(503, 'Set HOST_KEY in Cloudflare first, 12 characters or more.');
    if (!same(await sha('h' + (body.key || '')), await sha('h' + env.HOST_KEY))) { await slow(db, 'host/' + ip, 10, 6e5); throw new No(401, 'That is not the host password.'); }
    const one = async () => { const u = await db.prepare('SELECT * FROM users WHERE id = ?').bind(body.id | 0).first(); if (!u) throw new No(404, 'That player is gone.'); return u; };
    if (body.act === 'block' || body.act === 'unblock') {
      const u = await one(), b = body.act === 'block' ? 1 : 0; await db.prepare('UPDATE users SET blocked = ? WHERE id = ?').bind(b, u.id).run();
      if (b) { await db.prepare('DELETE FROM sessions WHERE user = ?').bind(u.id).run(); await showOut(env, u.id); }
    } else if (body.act === 'rename') {
      const u = await one(), n = nameOf(body.name), k = keyOf(n), taken = await db.prepare('SELECT id FROM users WHERE key = ?').bind(k).first();
      if (taken && taken.id !== u.id) throw new No(409, 'Someone already has that username.');
      // the password was scrambled with the old name, so it stops working: hand out a code
      const code = newCode(); await db.batch([db.prepare('UPDATE users SET name = ?, key = ?, code = ? WHERE id = ?').bind(n, k, await sha(u.salt + codeKey(code)), u.id)]);
      return { code: k === u.key ? null : code };
    } else if (body.act === 'reset') {
      const u = await one(), code = newCode(); await db.prepare('UPDATE users SET code = ? WHERE id = ?').bind(await sha(u.salt + codeKey(code)), u.id).run(); return { code };
    } else if (body.act === 'remove') { const u = await one(); await erase(db, u.id); await showOut(env, u.id); }
    else if (body.act === 'copy') {
      const out = {}; for (const t of ['users', 'saves', 'scores']) out[t] = (await db.prepare(`SELECT * FROM ${t}`).all()).results; return out;
    }
    const q = '%' + String(body.find || '').toLowerCase().replace(/[%_]/g, '') + '%';
    const list = (await db.prepare('SELECT u.id, u.name, u.made, u.blocked, s.at, (SELECT COUNT(*) FROM scores c WHERE c.user = u.id) AS days FROM users u LEFT JOIN saves s ON s.user = u.id WHERE u.key LIKE ? ORDER BY COALESCE(s.at, u.made) DESC LIMIT 100').bind(q).all()).results;
    return { list, players: (await db.prepare('SELECT COUNT(*) AS n FROM users').first()).n };
  }
};
function need(me) { if (!me) throw new No(401, 'Sign in first.'); if (me.blocked) throw new No(403, 'This account is blocked. You can still play without signing in.'); }

const codeOf = c => { if (!/^[A-Z0-9]{6}$/.test(c || '')) throw new No(404, 'That table is not there.'); return c; };
function tables(env, name) { if (!env.TABLES) throw new No(503, 'Live tables are not switched on yet.'); return env.TABLES.get(env.TABLES.idFromName(name)); }
async function table(env, name, path, body) { return (await tables(env, name).fetch('https://table' + path, { method: 'POST', body: JSON.stringify(body) })).json(); }
const showOut = async (env, u) => { if (env.TABLES) try { await table(env, '~lobby', '/kickall', { u }); } catch (e) { /* they cannot come back in */ } };

export async function api(req, env, path) {
  try {
    const url = new URL(req.url), db = env.DB;
    if (!db) throw new No(503, 'Accounts are not switched on yet.');
    const run = ASK[req.method + ' ' + path.join('/')]; if (!run) throw new No(404, 'Nothing here.');
    let body = {};
    if (req.method === 'POST') {
      // only this site's own pages may ask for anything to change
      const from = req.headers.get('origin'); if (from && new URL(from).host !== url.host) throw new No(403, 'Not from here.');
      if (!/^application\/json/.test(req.headers.get('content-type') || '')) throw new No(415, 'Not from here.');
      if (Number(req.headers.get('content-length')) > 6e5) throw new No(413, 'Too big.');
      try { body = await req.json(); } catch (e) { throw new No(400, 'That could not be read.'); }
      if (!body || typeof body !== 'object') throw new No(400, 'That could not be read.');
    }
    if (!ready) ready = db.batch(TABLES.map(t => db.prepare(t))).catch(e => { ready = null; throw e; });
    await ready;
    const out = await run({ req, env, db, url, body, me: await who(req, db), ip: req.headers.get('cf-connecting-ip') || 'here' });
    if (out instanceof Response) return out;
    return Array.isArray(out) ? reply(out[0], 200, out[1]) : reply(out);
  } catch (e) {
    if (e instanceof No) return reply({ say: e.message, ...(e.more ? { theirs: e.more } : {}) }, e.status);
    console.error(e && e.stack || e); return reply({ say: 'The server had a problem. Try again in a minute.' }, 500);
  }
}
