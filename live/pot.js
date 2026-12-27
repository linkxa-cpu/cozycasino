// The jackpot the whole casino shares. It lives with the chat, in the one room
// everybody signed in is already in.
//
// Every Ƶ bet has the same chance of winning it, so a bet ten times as big has
// ten times the chance and is never a better or a worse deal. The house puts one
// per cent of every bet in on top, out of nobody's prize. It is never "due": a
// bet is drawn on its own, and what is in the pot has no say in it.
import { rnd } from './bingo.js';
export const SEED = 2500, SHARE = .01, ONE_IN = 150000, MOST = 5000, KEEP = 10;
export const view = S => { const p = S.pot || (S.pot = { n: SEED, last: [] }); return { n: Math.floor(p.n), last: p.last, seed: SEED, one: ONE_IN, most: MOST, share: SHARE }; };
const lately = new WeakMap();
export async function bet(T, w, u, m, draw = rnd) {
  const S = T.s, now = Date.now(), n = Math.min(MOST, Math.floor(m.n)); if (!(n >= 1)) return; view(S);
  // nobody bets faster than this by hand
  const L = lately.get(T) || new Map(), mine = (L.get(u) || []).filter(t => now - t < 4000); if (mine.length >= 16) return; mine.push(now); L.set(u, mine); lately.set(T, L);
  const p = S.pot; p.n += n * SHARE;
  if (draw(ONE_IN) >= n) { await T.keep(); const v = view(S); if (now - (T.potAt || 0) > 1500) { T.potAt = now; T.all({ t: 'pot', pot: v }); } else T.send(w, { t: 'pot', pot: v }); return; }
  // won: written down first, then said. The table goes on owing it until the phone has it
  const win = Math.floor(p.n), rid = [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join(''), name = S.seats[u].name, icon = S.seats[u].icon;
  S.owed[rid] = { u, win, at: now }; p.n = SEED; p.last = [{ u, name, icon, win, at: now }, ...p.last].slice(0, KEEP);
  const c = { u: 0, name: 'Jackpot', m: name + ' won Ƶ' + win.toLocaleString('en-US') + '!' }; S.chat.push(c); S.chat = S.chat.slice(-50);
  await T.keep(); T.potAt = now; T.all({ t: 'jack', u, name, icon, win, pot: view(S) }); T.all({ t: 'say', ...c }); T.tell(u, { t: 'jackwon', rid, win });
}
