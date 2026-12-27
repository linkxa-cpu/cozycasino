"use strict";

/* ============================ everybody's coin pusher ============================
   There is one coin pusher (J's call: she did not want two of the same). Signed in,
   it has the casino's deck in it, shared by everybody. Signed out, or with no
   signal, it has a deck of your own, on this phone.
   The server runs the real one (live/big.js); this keeps a copy moving between
   the pictures it sends, and pays you what it says you won. */
const BP_KEY = () => SAVE_KEY + '.big';
let bp = null;
const bpName = u => { const s = bp.seats.find(x => x.u === u); return s ? s.name : 'Somebody'; };
const bpMine = () => !!bp && !!bp.turn && bp.turn.u === bp.you;
const bpTier = () => bp.gift > CFG.PUSHER_HAND ? 2 : bp.gift > 0 ? 1 : 0;      // the day's gold, the day's silvers, then bronze

function bpGo() {
  document.getElementById('pjoin').hidden = !NET_ON || !!net;
  if (!NET_ON || !net) { showScreen('pusher'); return; }
  showScreen('pusher'); const home = bpMoveIn(); pcabSave();
  bp = { keep: [pcab, pcabHand, pcabToday, pcabDay], seats: [], turn: null, line: [], gift: 0, you: 0, won: 0, tries: 0, off: null, sent: [], old: 0 };
  pcab = null; pcabFloat = []; pcabNext = null; pcabSay(home ? 'Everybody shares one deck now. Yours paid \u01b5' + home.toLocaleString() + ' into your wallet.' : '', 12000); document.getElementById('pusherScreen').classList.add('big'); bpJoin(); bpSync();
  const me = bp; me.wait = setTimeout(() => { if (bp === me && !pcab) bpAlone(); }, 9000);
}
// no way through to the shared deck: play the one on this phone
function bpAlone() { bpClose(); pcabOpen(); pcabSay('No signal, so this is a deck of your own.', 8000); }
/* The deck you used to have to yourself, the first time you sit down at the shared
   one: everything on it is paid to you, once, and it is put away. */
function bpMoveIn() {
  if (pcabGone || !pcab) return 0;
  let kept = null; try { kept = localStorage.getItem(PCAB_KEY()); } catch (e) { /* ignore */ }
  const pay = kept && pcabDay ? pcabWorth() : 0;
  pcab = pusherMake((Date.now() ^ (Math.random() * 0x7fffffff)) >>> 0); pcabDay = todayKey(); pcabHand = [0, 0]; pcabGone = true;
  pcabSave(); bankEarn(pay); return pay;                       // the deck first, then the wallet
}
function bpClose() {
  const me = bp; bp = null; clearTimeout(me.again); clearTimeout(me.wait); clearInterval(me.beat); try { me.ws.close(1000); } catch (e) { /* ignore */ }
  [pcab, pcabHand, pcabToday, pcabDay] = me.keep; pcabFloat = []; document.getElementById('pusherScreen').classList.remove('big'); const b = document.getElementById('lcbar'); if (b) b.remove();
}
function bpJoin() {
  const me = bp; if (!me) return; clearTimeout(me.again); clearInterval(me.beat); const ws = me.ws = new WebSocket(location.origin.replace(/^http/, 'ws') + '/api/live/ws?code=push'); me.heard = performance.now();
  ws.onmessage = e => { if (bp !== me || me.ws !== ws) return; me.heard = performance.now(); if (e.data === 'pong') return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } me.tries = 0; bpHear(m); };
  ws.onclose = e => { if (bp !== me || me.ws !== ws) return; clearInterval(me.beat); if (e.code === 4001) { pcabSay('You are playing this on another device.'); return; } if (e.code === 4003) return; me.again = setTimeout(bpJoin, Math.min(8000, 700 * 2 ** me.tries++)); };
  me.beat = setInterval(() => { if (ws.readyState === 1) ws.send('ping'); if (performance.now() - me.heard > 15000) { try { ws.close(); } catch (e) { /* ignore */ } } }, 5000);
}
function bpHear(m) {
  if (m.t === 'state') { bp.you = m.you; bp.seats = m.seats; for (const r in m.owed) bpPaid(r, m.owed[r]); }
  else if (m.t === 'seats') bp.seats = m.seats;
  else if (m.t === 'deck') {
    // the least the trip has ever taken is the trip: anything over it is time the deck has already moved
    const lag = Date.now() - m.at; if (bp.off === null || lag < bp.off) bp.off = lag;
    // one that got badly held up on the way is older than what is on the screen: wait for the next
    if (pcab && lag - bp.off > 1200 && ++bp.old < 3) return; if (bp.old >= 3) bp.off = lag; bp.old = 0;
    const d = pusherUnpack(m.d, 1); bp.still = !!m.still && !bp.sent.length; if (d) { d.posts = m.posts; pusherRun(d, Math.min(1.5, Math.max(PUSHERCFG.DT * 1.01, (lag - bp.off) / 1000))); d.out.length = 0; bpTake(d); }
  }
  else if (m.t === 'drop') { bp.still = false; if (m.u === bp.you && bp.sent.length) bp.sent.shift(); else if (pcab) { pusherDrop(pcab, m.x, m.tier); SFX.tick(); } }
  else if (m.t === 'paid') bpPaid(m.rid, m.win);
  else if (m.t === 'full') { const s = bp.sent.pop(); if (s && pcab) pcab.coins = pcab.coins.filter(c => c !== s.coin); SFX.refuse(); pcabSay('The deck is full. Give the pushers a moment.'); }
  if (m.t === 'deck' || m.t === 'turn') { const was = bpMine(); bp.turn = m.turn; bp.line = m.line; bp.gift = m.gift; if (bpMine()) { bp.turn.left = Math.max(0, bp.turn.left - bp.sent.length); bp.gift = Math.max(0, bp.gift - bp.sent.length); } if (!was && bpMine()) { SFX.level(); pcabSay('Your turn!'); } }
  bpSync();
}
// The deck as the server has it, over the one on the screen. A coin that is a
// little out slides to its place instead of jumping there.
function bpTake(d) {
  const now = performance.now(), was = pcab ? pcab.coins.slice() : []; bp.sent = bp.sent.filter(s => now - s.at < 4000);
  const mine = bp.sent.map(s => s.coin);                       // dropped here, and not heard of there yet
  for (const c of d.coins) {
    let k = -1, best = c.y < 40 ? 130 : 45;
    was.forEach((o, i) => { if (!o || o.tier !== c.tier || mine.includes(o)) return; const r = Math.hypot(o.x - c.x, o.y - c.y); if (r < best) { best = r; k = i; } });
    if (k >= 0) { const o = was[k]; was[k] = null; c.ox = o.x + (o.ox || 0) - c.x; c.oy = o.y + (o.oy || 0) - c.y; c.flip = o.flip; }
  }
  d.coins.push(...mine.filter(c => was.includes(c))); pcab = d;
}
function bpEase(dt) { const k = Math.exp(-dt * 6); for (const c of pcab.coins) if (c.ox || c.oy) { c.ox *= k; c.oy *= k; if (Math.abs(c.ox) + Math.abs(c.oy) < .2) c.ox = c.oy = 0; } }
// each win has a number, so one that is told twice is still paid once
function bpPaid(rid, win) {
  let had = []; try { had = JSON.parse(localStorage.getItem(BP_KEY()) || '[]'); } catch (e) { had = []; } if (!Array.isArray(had)) had = [];
  if (had.indexOf(rid) < 0) { had.push(rid); try { localStorage.setItem(BP_KEY(), JSON.stringify(had.slice(-60))); } catch (e) { /* ignore */ } bankEarn(win); bp.won += win; if (win >= 50) { SFX.coins(2); if (screenNow === 'pusher') houseCheer(); } }
  if (bp.ws && bp.ws.readyState === 1) bp.ws.send(JSON.stringify({ t: 'got', ids: [rid] }));
}
function bpFire() {
  if (!bp.ws || bp.ws.readyState !== 1 || !pcab) return;
  if (bpMine() && !bp.turn.left && !bp.line.length) bp.turn.left = 10;      // nobody is waiting: carry on
  if (bpMine() && (!bp.turn.left || pcabCool > 0)) return;
  if (bp.line.indexOf(bp.you) >= 0) { bp.ws.send('{"t":"unline"}'); return; }
  // your coin falls when you tap, not when the server has heard about it
  if (bpMine() || (!bp.turn && !bp.line.length)) {
    if (pcabCool > 0) return; if (!bp.turn) bp.turn = { u: bp.you, left: 10 }; const tier = bpTier();
    if (!pusherDrop(pcab, Math.round(pcabAimX), tier)) { SFX.refuse(); pcabSay('The deck is full. Give the pushers a moment.'); return; }
    bp.sent.push({ at: performance.now(), coin: pcab.coins[pcab.coins.length - 1] }); bp.turn.left--; if (tier) bp.gift--; bp.still = false; SFX.uncover(); setTimeout(bpSync, 0);
  }
  pcabCool = CFG.PUSHER_GAP_MS / 1000; bp.ws.send(JSON.stringify({ t: 'drop', x: Math.round(pcabAimX) }));
}
function bpSync() {
  const E = id => document.getElementById(id), t = bp.turn, at = bp.line.indexOf(bp.you), coin = pcoinSet().n;
  const alone = !bp.line.length && bp.seats.filter(s => s.here).length < 2, holds = pcab ? 'The deck holds \u01b5' + Math.round(pcabWorth()).toLocaleString() : '';
  E('pnet').textContent = !pcab ? 'Finding the deck\u2026' : alone ? holds : bpMine() ? 'Your turn' : t ? bpName(t.u) + '\u2019s turn' : 'Anybody\u2019s turn';
  E('pdet').textContent = [alone ? '' : holds, pcab && bp.gift ? bp.gift + (bp.gift === 1 ? ' good coin' : ' good coins') + ' left' : '', bp.won ? 'won \u01b5' + bp.won.toLocaleString() : ''].filter(Boolean).join('  \u00b7  ');
  E('pdrop').textContent = bpMine() ? (!bp.line.length ? 'Drop ' + coin[bpTier()] : t.left ? 'Drop ' + coin[bpTier()] + ' \u00b7 ' + t.left + ' left' : 'Last ones falling\u2026') : at >= 0 ? (at ? 'You\u2019re number ' + (at + 1) + ' in line' : 'You\u2019re next') : t ? 'Get in line' : 'Drop ' + coin[bpTier()];
  if (screenNow !== 'pusher') return; let bar = E('lcbar'); if (!bar) { bar = scNode('div'); bar.id = 'lcbar'; const f = scNode('div'); f.id = 'lcfaces'; bar.append(f); E('pusherScreen').prepend(bar); }
  const key = JSON.stringify([bp.seats.map(s => [s.u, s.here]), t, bp.line]); if (bar.dataset.key === key) return; bar.dataset.key = key;
  E('lcfaces').replaceChildren(...bp.seats.filter(s => s.here).map(s => { const d = scNode('div', 'lcface' + (s.u === bp.you ? ' me' : '')), k = bp.line.indexOf(s.u), on = t && t.u === s.u; if (on) d.classList.add('on'); d.append(scFace(s), scNode('i', on ? 'ok' : '', on ? (bp.line.length ? t.left + ' left' : 'Playing') : k >= 0 ? '#' + (k + 1) : s.u === bp.you ? 'You' : s.name)); return d; }));
}
