"use strict";

/* ============================ everybody's coin pusher ============================
   The same cabinet as your own, with the casino's deck in it instead of yours.
   The server runs the real one (live/big.js); this keeps a copy moving between
   the pictures it sends, and pays you what it says you won. */
const BP_KEY = () => SAVE_KEY + '.big';
let bp = null;
const bpName = u => { const s = bp.seats.find(x => x.u === u); return s ? s.name : 'Somebody'; };
const bpMine = () => !!bp && !!bp.turn && bp.turn.u === bp.you;
const bpTier = () => bp.gift > 0 ? 1 : 0;

function bpGo() {
  if (!NET_ON || !net) { showScreen('pusher'); pcabSay('Sign in to play the shared pusher. This one is yours.'); return; }
  showScreen('pusher'); pcabSave();
  bp = { keep: [pcab, pcabHand, pcabToday, pcabDay], seats: [], turn: null, line: [], gift: 0, you: 0, won: 0, tries: 0, off: null };
  pcab = null; pcabFloat = []; pcabNext = null; pcabSay(''); document.getElementById('pusherScreen').classList.add('big'); bpJoin(); bpSync();
}
function bpClose() {
  const me = bp; bp = null; clearTimeout(me.again); clearInterval(me.beat); try { me.ws.close(1000); } catch (e) { /* ignore */ }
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
    const d = pusherUnpack(m.d, 1); bp.still = !!m.still; if (d) { d.posts = m.posts; pcab = d; pusherRun(pcab, Math.min(1.5, Math.max(0, (lag - bp.off) / 1000))); pcab.out.length = 0; }
  }
  else if (m.t === 'drop') { bp.still = false; if (pcab) { pusherDrop(pcab, m.x, m.tier); if (m.u === bp.you) SFX.uncover(); else SFX.tick(); } }
  else if (m.t === 'paid') bpPaid(m.rid, m.win);
  else if (m.t === 'full') { SFX.refuse(); pcabSay('The deck is full. Give the pushers a moment.'); }
  if (m.t === 'deck' || m.t === 'turn') { const was = bpMine(); bp.turn = m.turn; bp.line = m.line; bp.gift = m.gift; if (!was && bpMine()) { SFX.level(); pcabSay('Your turn!'); } }
  bpSync();
}
// each win has a number, so one that is told twice is still paid once
function bpPaid(rid, win) {
  let had = []; try { had = JSON.parse(localStorage.getItem(BP_KEY()) || '[]'); } catch (e) { had = []; } if (!Array.isArray(had)) had = [];
  if (had.indexOf(rid) < 0) { had.push(rid); try { localStorage.setItem(BP_KEY(), JSON.stringify(had.slice(-60))); } catch (e) { /* ignore */ } bankEarn(win); bp.won += win; if (win >= 50) SFX.coins(2); }
  if (bp.ws && bp.ws.readyState === 1) bp.ws.send(JSON.stringify({ t: 'got', ids: [rid] }));
}
function bpFire() {
  if (!bp.ws || bp.ws.readyState !== 1 || !pcab) return; if (bpMine() && (!bp.turn.left || pcabCool > 0)) return;
  if (bp.line.indexOf(bp.you) >= 0) { bp.ws.send('{"t":"unline"}'); return; }
  pcabCool = CFG.PUSHER_GAP_MS / 1000; bp.ws.send(JSON.stringify({ t: 'drop', x: pcabAimX }));
}
function bpSync() {
  const E = id => document.getElementById(id), t = bp.turn, at = bp.line.indexOf(bp.you), coin = pcoinSet().n;
  E('pnet').textContent = !pcab ? 'Finding the deck\u2026' : bpMine() ? 'Your turn' : t ? bpName(t.u) + '\u2019s turn' : 'Anybody\u2019s turn';
  E('pdet').textContent = (pcab ? 'The deck holds Ƶ' + Math.round(pcabWorth()).toLocaleString() : '') + (bp.won ? '  \u00b7  you won Ƶ' + bp.won.toLocaleString() : '');
  E('pdrop').textContent = bpMine() ? (t.left ? 'Drop ' + coin[bpTier()] + ' \u00b7 ' + t.left + ' left' : 'Last ones falling\u2026') : at >= 0 ? (at ? 'You\u2019re number ' + (at + 1) + ' in line' : 'You\u2019re next') : t ? 'Get in line' : 'Take a turn';
  if (screenNow !== 'pusher') return; let bar = E('lcbar'); if (!bar) { bar = scNode('div'); bar.id = 'lcbar'; const f = scNode('div'); f.id = 'lcfaces'; bar.append(f); E('pusherScreen').prepend(bar); }
  const key = JSON.stringify([bp.seats.map(s => [s.u, s.here]), t, bp.line]); if (bar.dataset.key === key) return; bar.dataset.key = key;
  E('lcfaces').replaceChildren(...bp.seats.filter(s => s.here).map(s => { const d = scNode('div', 'lcface' + (s.u === bp.you ? ' me' : '')), k = bp.line.indexOf(s.u), on = t && t.u === s.u; if (on) d.classList.add('on'); d.append(scFace(s), scNode('i', on ? 'ok' : '', on ? t.left + ' left' : k >= 0 ? '#' + (k + 1) : s.u === bp.you ? 'You' : s.name)); return d; }));
}
