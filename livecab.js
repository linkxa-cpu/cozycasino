"use strict";

/* ============================ one draw for everybody ============================
   Roulette, the races and keno, with other people. The cabinet is the same one
   you play alone: this puts a strip of faces over it, sends your bet to the
   table instead of spinning here, and plays the table's draw when it comes.

   The rule is the live tables' own: it starts when everybody has bet or chosen
   to sit out, and after a while the ones who are in may start without the rest. */
const LC_SCREEN = { roulette: 'rou', race: 'race', keno: 'keno' };
const lcOn = game => !!lv && lv.cab === LC_SCREEN[game] && !lv.over;
const lcIn = () => !!lv && (!!lvMe().in || lvOwing.some(r => r.code === lv.code));
const lcBusy = () => !!lv && !!lv.cab && (lv.phase !== 'open' || lcIn());       // nothing on the table may move
const lcSay = (a, b, cls) => (lv.cab === 'rou' ? rouSay : lv.cab === 'race' ? rcSay : kenSay)(a, b || '', cls || '');
let lcOpen = false;

function lcEnter(game) {                         // the state has come: on to the cabinet itself
  lv.cab = LC_SCREEN[game]; lcOpen = false; showScreen(lv.cab);
  if (game === 'race') { lv.rcKeep = rc; lcCard(); } else if (game === 'keno') kenFresh();
  lcSync(); lcDraw(); if (lv.phase !== 'open') lcSay('A round is on', 'You\u2019re in the next one.');
}
function lcLeave(me) {                           // and off again: the cabinet goes back to how you left it
  document.getElementById('lcbar').remove(); document.getElementById('lcpanel').classList.remove('on');
  if (me.cab === 'rou') { if (me.held || rou) { rouSlip = []; rou = null; rollStop(); rouGrow(false); rouMark(null); } }
  else if (me.cab === 'race') { rcRun = null; rc = me.rcKeep; }
  else { clearTimeout(kenTimer); if (ken.phase !== 'card') { ken.phase = 'card'; ken.draw = null; kenAt = 0; } }
}
const lcSync = () => { if (lv.cab === 'rou') rouSyncCtl(); else if (lv.cab === 'race') rcSync(); else kenSync(); };
// the next race, as the table drew it
function lcCard() {
  const c = lv.card; if (!c || !rcRun || !lv.cab) { /* nothing running: safe to change */ }
  if (c) { rcRun = null; rc = { names: c.names.map(i => RC_NAMES[i]), pays: c.pays.slice(), pick: -1, bet: 0, phase: 'card', order: null, k: c.k }; }
}

/* ---------- the main button ---------- */
// what is bet, and what it costs. Roulette's chips have left the wallet already
function lcMain() {
  if (lcIn()) { if (lvWaited()) lvSend({ t: 'go' }); return; }
  if (lv.phase !== 'open') return; if (!lv.ws || lv.ws.readyState !== 1) { lcSay('Reconnecting\u2026'); return; }
  let cost, b, spent = false;
  if (lv.cab === 'rou') { if (!rouSlip.length) return; cost = rouStaked(); b = rouSlip.map(s => ({ n: s.bet.nums, a: s.amount })); spent = true; }
  else if (lv.cab === 'race') { if (rc.phase === 'done') { lcCard(); SFX.swap(); rcSync(); lcDraw(); return; } if (rc.pick < 0) return; cost = BANK.rcbet; b = { p: rc.pick }; }
  else { if (ken.phase === 'done') kenFresh(); if (ken.picks.length < 3) return; cost = BANK.kbet; b = { p: ken.picks.slice() }; }
  if (!spent) { houseStake(CFG.SLOT_STAKES[0]); if (!bankSpend(cost)) { lcSay('Wallet is short.', 'Pick a smaller bet.'); SFX.refuse(); return; } }
  const rid = lvRid(); lv.held = true; lvOwing.push({ code: lv.code, rid, cost }); lvKeep(); cabSave(); lvSend({ t: 'in', n: cost, b, rid }); SFX.swap(); lcSync(); lcDraw();
}
// taking it back before the start: the stake comes home when the table says so
function lcBack() { lvSend({ t: 'watch' }); }
function lcDock() {
  if (!lv || !lv.cab) return; const m = document.getElementById(lv.cab === 'rou' ? 'rouspin' : lv.cab === 'race' ? 'rcmain' : 'kenmain'), back = document.getElementById('lcback'), inn = lcIn(), open = lv.phase === 'open';
  const idle = lv.cab === 'rou' ? !rou : lv.cab === 'race' ? rc.phase !== 'run' : ken.phase !== 'draw';
  if (inn && open) { const go = lvWaited(); m.disabled = !go; m.textContent = go ? 'START NOW' : 'WAITING\u2026'; }
  else if (!open && idle) { m.disabled = true; m.textContent = 'IN PLAY'; }
  if (back) back.hidden = !(inn && open); if (lv.cab === 'rou') { const u = document.getElementById('rouundo'); if (inn && open) { u.disabled = false; u.textContent = 'Cancel'; } else u.textContent = 'Undo'; }
}

/* ---------- hearing ---------- */
function lcHear(m) {
  const here = screenNow === lv.cab;
  if (m.t === 'seats') { lv.seats = m.seats; if (m.phase) lv.phase = m.phase; if (m.card) lv.card = m.card; lvWaits(m.wait); lcSync(); lcFresh(); lcWord(); }
  else if (m.t === 'mine') lv.mine = { rid: m.rid };
  else if (m.t === 'no') { if (lvSettle(m.rid, null)) { lv.held = false; lv.mine = null; if (lv.cab === 'rou') { rouSlip = []; rouSay('Bets taken back', ''); } else lcSay('Bet taken back', ''); cabSave(); lcSync(); } }
  else if (m.t === 'start') { lv.phase = 'play'; lv.res = null; lvWaits(-1); lcStart(m.out); }
  else if (m.t === 'won') { if (lvSettle(m.rid, m.win)) lvSend({ t: 'got', ids: [m.rid] }); lv.held = false; lv.mine = null; cabSave(); }
  else if (m.t === 'end') { lv.phase = 'open'; lv.res = m.res; lv.held = false; }
  else if (m.t === 'say') { lv.chat.push(m); lv.chat = lv.chat.slice(-30); if (!lcOpen) lvUnread++; if (here && m.u !== lv.you) SFX.tick(); lcTalk(); }
  else if (m.t === 'slow') { const i = document.getElementById('lctype'); i.placeholder = 'Slow down a little'; setTimeout(() => { i.placeholder = 'Say something'; }, 4000); return; }
  lcDraw();
}
// a new card for the next race, unless the last one is still being looked at
function lcFresh() { if (lv.cab === 'race' && lv.card && rc.phase === 'card' && rc.k !== lv.card.k) { lcCard(); rcSync(); } }
function lcWord() {
  if (lv.phase !== 'open' || (lv.cab === 'rou' ? !!rou : lv.cab === 'race' ? rc.phase !== 'card' : ken.phase !== 'card')) return;
  const wait = lv.seats.filter(s => s.here && !s.in && !s.watch && s.u !== lv.you);
  if (lcIn()) lcSay('You\u2019re in', wait.length ? 'Waiting for ' + wait.slice(0, 2).map(s => s.name).join(' and ') + (wait.length > 2 ? ' and more' : '') + '.' : '');
}
function lcStart(out) {
  if (!out) return; const inn = lcIn();
  if (lv.cab === 'rou') { if (!inn) { lv.aside = rouSlip; rouSlip = []; } rouSpinGo(out.pocket); }
  else if (lv.cab === 'race') {
    if (!inn) { rc.pick = -1; rc.bet = 0; } else rc.bet = (lvOwing.find(r => r.code === lv.code) || {}).cost || 0;
    rc.pays = out.pays; rc.order = out.order; rc.phase = 'run'; rcRun = { t: 0, end: out.end, w: out.w }; SFX.level(); rcSync(); rcGo();
  } else { ken.bet = inn ? (lvOwing.find(r => r.code === lv.code) || {}).cost || 0 : 0; ken.draw = out.draw; ken.phase = 'draw'; kenAt = 0; SFX.level(); kenSync(); kenNext(CFG.KENO_FIRST_MS); }
}
// roulette, after the ball is down: bets you had laid but not sent go back on the felt
function lcLanded() { if (lv && lv.aside) { rouSlip = lv.aside; lv.aside = null; rouSyncCtl(); } }

/* ---------- the strip of faces ---------- */
function lcDraw() {
  if (!lv || !lv.cab || screenNow !== lv.cab) return; const scr = document.getElementById(SCREENS[lv.cab]); let bar = document.getElementById('lcbar');
  if (!bar) { bar = scNode('div'); bar.id = 'lcbar'; const f = scNode('div'); f.id = 'lcfaces'; const c = scBtn('Chat', () => { lcOpen = !lcOpen; lcTalk(); }, 'tbtn'); c.id = 'lcchat'; bar.append(f, c); }
  if (bar.parentNode !== scr) scr.prepend(bar);
  const quiet = lv.phase === 'open' && !(lv.cab === 'rou' ? rou : lv.cab === 'race' ? rc.phase === 'run' : ken.phase === 'draw');
  document.getElementById('lcfaces').replaceChildren(...lv.seats.map(s => {
    const d = scNode('div', 'lcface' + (s.here ? '' : ' away') + (s.u === lv.you ? ' me' : '')), r = quiet && !s.in && lv.res && lv.res.find(x => x.u === s.u), n = r ? r.win - r.cost : 0;
    d.append(scFace(s), scNode('i', s.in ? 'ok' : r ? (n > 0 ? 'up' : '') : '', s.in ? '\u2713' : r ? netSay(n).replace('Ƶ', '') : s.u === lv.you ? 'You' : s.name));
    d.setAttribute('aria-label', s.name + (s.in ? ', bet is in' : s.watch ? ', sitting out' : '') + (r ? ', ' + netSay(n) : '')); return d;
  }));
  lcTalk(); lcDock(); if (lv.cab === 'rou') rouChips();
}
function lcTalk() {
  const p = document.getElementById('lcpanel'), b = document.getElementById('lcchat'); if (!p || !b || !lv) return; if (lcOpen) lvUnread = 0;
  p.classList.toggle('on', lcOpen); b.textContent = lcOpen ? 'Close' : 'Chat' + (lvUnread ? ' ' + Math.min(99, lvUnread) : ''); b.setAttribute('aria-expanded', String(lcOpen));
  const t = document.getElementById('lctalk'); t.replaceChildren(...lv.chat.map(c => { const q = scNode('p'); q.append(scNode('b', c.u === lv.you ? 'me' : '', c.name), document.createTextNode(' ' + c.m)); return q; })); if (!lv.chat.length) t.append(scNode('p', 'lvhush', 'Nobody has said anything yet.')); t.scrollTop = 1e6;
  document.getElementById('lcout').hidden = lcIn() || lv.phase !== 'open' || !!lvMe().watch || lv.seats.filter(s => s.here).length < 2;
}
function lcStartUp() {
  const E = id => document.getElementById(id);
  E('lcform').addEventListener('submit', e => { e.preventDefault(); initAudio(); const i = E('lctype'), m = i.value.trim(); if (m && lv && lvSend({ t: 'say', m })) i.value = ''; });
  E('lctype').addEventListener('keydown', e => e.stopPropagation());
  E('lcinvite').addEventListener('click', () => { if (lv) lvInvite(); }); E('lcother').addEventListener('click', () => showScreen('tables'));
  E('lcout').addEventListener('click', () => { lvSend({ t: 'watch' }); lcOpen = false; lcTalk(); });
}
