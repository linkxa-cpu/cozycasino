"use strict";

/* ============================ live tables ============================
   A table shared with real people, and nobody else: an empty seat is an empty
   seat. The table itself runs on the server (live/table.js); this is the window
   onto it.

   The stake leaves the wallet here and a receipt is kept with the casino. The
   receipt goes when the table says what it won, or that it never had it. So a
   lost signal can put a win off, and can never lose it or pay it twice. */
const LV_KEY = () => SAVE_KEY + '.live', LV_GAMES = { blackjack: 'Blackjack', poker: 'Poker', bingo: 'Bingo', roulette: 'Roulette', race: 'Races', keno: 'Keno' };
const lvBj = () => lv && lv.game === 'blackjack', lvPk = () => lv && lv.game === 'poker';
let lv = null, lvOwing = [], lvWant = '', lvListT = 0, lvPick = 1, lvGame = 'blackjack';

const lvEl = id => document.getElementById(id);
function lvKeep() { try { if (lvOwing.length) localStorage.setItem(LV_KEY(), JSON.stringify(lvOwing)); else localStorage.removeItem(LV_KEY()); } catch (e) { /* ignore */ } }
function lvLoad() {
  try { const a = JSON.parse(localStorage.getItem(LV_KEY()) || '[]'); lvOwing = Array.isArray(a) ? a.filter(r => r && /^[A-Z0-9]{6}$/.test(r.code) && /^[0-9a-f]{16,40}$/.test(r.rid) && r.cost > 0 && r.cost < 1e9) : []; } catch (e) { lvOwing = []; }
}
// one receipt, settled: `win` is what it won, or null when the table never had it
function lvSettle(rid, win) {
  const i = lvOwing.findIndex(r => r.rid === rid); if (i < 0) return false;
  const r = lvOwing.splice(i, 1)[0];
  if (win === null) { BANK.wallet += r.cost; syncBar(); bankSave(); } else if (win > 0) bankEarn(win);
  lvKeep(); return true;
}
// receipts for tables we are not sitting at: ask, and put things right
// and while any are still out, ask again now and then, so a win finds its own way home
let lvChaseT = 0;
async function lvChase() {
  clearTimeout(lvChaseT); if (!net || !lvOwing.length) return 0; let back = 0;
  if (lvOwing.some(r => r.code !== LV_SOLO)) lvChaseT = setTimeout(lvChase, 30000);
  for (const code of new Set(lvOwing.map(r => r.code))) {
    if (code === LV_SOLO) continue;                 // that table is on this phone
    if (lv && lv.code === code) continue; const mine = lvOwing.filter(r => r.code === code);
    try {
      const { ids } = await netCall('POST', 'live/settle', { code, ids: mine.map(r => r.rid) }), got = [];
      for (const r of mine) { const w = ids[r.rid]; if (w === 'live' || w === undefined) continue; if (lvSettle(r.rid, w)) back += w === null ? r.cost : w; if (w !== null) got.push(r.rid); }
      if (got.length) await netCall('POST', 'live/settle', { code, got });
    } catch (e) { return back; }
  }
  return back;
}

/* ---------- the list of tables ---------- */
function lvLobby() {
  const host = lvEl('tablesbody'); host.innerHTML = '';
  if (!NET_ON || !net) {
    host.append(scNode('p', 'scsay', NET_ON ? 'Play bingo with other people at the same table. You need an account to sit down, and it is free.' : 'Live tables are at casino.linkxa.net.'));
    if (NET_ON) host.append(scBtn('Sign in or join', () => { showScreen('people'); pplDoor('in'); }, 'main')); return;
  }
  const box = scNode('div', 'netbox'), err = scNode('p', 'neterr'); err.id = 'lverr'; err.setAttribute('role', 'alert');
  const which = scNode('div', 'sctabs'); which.setAttribute('role', 'group'); which.setAttribute('aria-label', 'Which game');
  for (const g in LV_GAMES) { const b = scBtn(LV_GAMES[g], () => { lvGame = g; SFX.tick(); which.childNodes.forEach(x => x.setAttribute('aria-pressed', String(x === b))); }, ''); b.setAttribute('aria-pressed', String(g === lvGame)); which.append(b); }
  box.append(scNode('h3', '', 'OPEN A TABLE'), which, err, scBtn('Open to everyone', b => lvOpen(true, b), 'main'), scBtn('Only people I invite', b => lvOpen(false, b)));
  const h = scNode('h3', 'lvh', 'TABLES WITH PEOPLE AT THEM'), list = scNode('div'); list.id = 'lvlist'; list.append(scNode('p', 'scsay', 'Looking\u2026'));
  host.append(h, list, box); lvLook();
  lvChase().then(n => { if (n > 0 && screenNow === 'tables') lvEl('lvlist').before(scNode('p', 'scsay', 'Ƶ' + n.toLocaleString() + ' from your last table is in your wallet.')); });
}
async function lvLook() {
  clearTimeout(lvListT); if (screenNow !== 'tables' || !net || !lvEl('lvlist')) return;
  try {
    const { tables } = await netCall('GET', 'live/list'), list = lvEl('lvlist'); if (!list || screenNow !== 'tables') return;
    list.replaceChildren(...(tables.length ? tables.map(t => {
      const b = scNode('button', 'lvtable'), w = scNode('span', 'scwho'); w.append(scNode('b', '', (LV_GAMES[t.game] || 'Table') + (t.buy ? ' \u00b7 Ƶ' + t.buy.toLocaleString() : '') + (t.playing ? ', playing now' : '')), scNode('i', '', t.names.join(', ') + (t.n > t.names.length ? ' and ' + (t.n - t.names.length) + ' more' : '')));
      b.append(w, scNode('span', 'lvsit', t.n >= t.max ? 'Full' : 'Sit down')); b.disabled = t.n >= t.max; b.addEventListener('click', () => { initAudio(); lvSit(t.code); }); return b;
    }) : [scNode('p', 'scsay', 'Nobody is at a table just now. Open one and send somebody the link.')]));
  } catch (e) { netTrouble(e); const l = lvEl('lvlist'); if (l) l.replaceChildren(scNode('p', 'scsay', e.say)); }
  lvListT = setTimeout(lvLook, 8000);
}
async function lvOpen(open, b) {
  b.disabled = true; try { const r = await netCall('POST', 'live/new', { game: lvGame, open }); lvSit(r.code); } catch (e) { netTrouble(e); if (lvEl('lverr')) lvEl('lverr').textContent = e.say; b.disabled = false; }
}
/* Tap a game and sit down: with whoever is there, or at a table of your own that
   anybody may join. Nobody signed in, or no signal, and it is the cabinet, which
   needs neither. */
let lvGoing = false;
async function lvQuick(game, solo) {
  if (game === 'pusher') { bpGo(); return; }
  if (game === 'poker' && (!NET_ON || !net || pkSoloLive())) { lvSoloSit(); return; }
  if (!NET_ON || !net) { lvEl('bingojoin').hidden = lvEl('bjjoin').hidden = !NET_ON; showScreen(solo); return; }
  if (lvGoing) return; lvGoing = true;
  try {
    const { tables } = await netCall('GET', 'live/list'), t = tables.find(x => x.game === game && x.n < x.max);
    lvSit(t ? t.code : (await netCall('POST', 'live/new', { game, open: true })).code);
  } catch (e) { netTrouble(e); if (game === 'poker') lvSoloSit(); else { lvEl('bingojoin').hidden = lvEl('bjjoin').hidden = true; showScreen(solo); } }
  lvGoing = false; lvChase();
}
const lvUrl = () => location.origin + '/#table=' + lv.code;
async function lvInvite() {
  const url = lvUrl();
  try { if (navigator.share && matchMedia('(pointer:coarse)').matches) { await navigator.share({ title: 'Cozy Casino', text: 'Come and play ' + LV_GAMES[lv.game || 'bingo'].toLowerCase() + ' with me', url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); lvSay('Link copied', 'Paste it into a message to whoever you want at the table.'); } catch (e) { lvSay('The link', url); }
}

/* ---------- sitting down, and staying sat down ---------- */
function lvSit(code) { lvLeave(); lv = { code, tries: 0, st: null, mine: null, called: [], seats: [], chat: [], wait: -1, waitAt: 0, res: null, dealer: [], up: 0 }; showScreen('table'); lvJoin(); }
function lvJoin() {
  const me = lv; if (!me) return; clearTimeout(me.again); clearInterval(me.beat);
  const ws = me.ws = new WebSocket(location.origin.replace(/^http/, 'ws') + '/api/live/ws?code=' + me.code); me.heard = performance.now();
  if (!me.st) lvSay('Finding your seat\u2026', '');
  ws.onmessage = e => { if (lv !== me || me.ws !== ws) return; me.heard = performance.now(); if (e.data === 'pong') return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } me.tries = 0; lvHear(m); };
  ws.onclose = e => {
    if (lv !== me || me.ws !== ws) return; clearInterval(me.beat);
    const end = { 4001: ['You sat down somewhere else', 'This table is open on another of your devices.'], 4003: ['You have been blocked', 'You can still play every cabinet on the floor.'], 4004: ['This table has closed', 'Open a new one, or see who else is playing.'], 4005: ['This table is full', 'Try another, or open one of your own.'] }[e.code];
    if (end || me.tries > 7) { me.over = true; lvSay(...(end || ['The table can\u2019t be reached', 'Check your connection. If you had cards in play, whatever they win will find you.'])); lvDraw(); return; }
    if (me.st) lvSay('Reconnecting\u2026', 'Your cards play on without you, and nothing is lost.');
    me.again = setTimeout(lvJoin, Math.min(8000, 700 * 2 ** me.tries++));
  };
  me.beat = setInterval(() => { if (performance.now() - me.heard > 50000) { try { ws.close(); } catch (e) { /* ignore */ } return; } if (ws.readyState === 1) ws.send('ping'); lvDock(); }, 20000);
}
function lvLeave() {
  if (!lv) return; const me = lv; if (lvPk()) pkLeaving(); lv = null; if (me.cab) lcLeave(me); if (lvOwing.some(r => r.code === me.code && r.code !== LV_SOLO) && me.game !== 'poker') setTimeout(lvChase, 2000); clearTimeout(me.solo); clearTimeout(me.again); clearInterval(me.beat); clearInterval(me.tick); try { me.ws.close(1000); } catch (e) { /* ignore */ } }
function lvSend(o) { if (lv && lv.local) { lvSoloSay(o); return true; } if (lv && lv.ws && lv.ws.readyState === 1) { lv.ws.send(JSON.stringify(o)); return true; } return false; }
const lvMe = () => lv.seats.find(s => s.u === lv.you) || {};
const lvName = u => { const s = lv.seats.find(x => x.u === u); return u === lv.you ? 'You' : s ? s.name : 'Somebody'; };

/* The table answers over the internet, which takes a moment. The button that was
   pressed lights up straight away and the rest go quiet until it has answered. */
function lvLight(b, what, extra) {
  if (!lv || !b) return; const me = lv; clearTimeout(lv.litT); lv.lit = what; lv.extra = extra === undefined ? -1 : extra; b.classList.add('lit');
  b.parentElement.querySelectorAll('button').forEach(x => { x.disabled = true; }); lv.litT = setTimeout(() => { if (lv === me && lv.lit) { lvDark(); lvDraw(); } }, 4000);
}
function lvDark() { if (!lv || !lv.lit) return; clearTimeout(lv.litT); lv.lit = ''; lv.extra = -1; const r = lvEl('lvrow'); if (r) r.dataset.key = ''; }
function lvHear(m) {
  if (lv.lit && (['state', 'pk', 'no', 'start', 'won'].indexOf(m.t) >= 0 || (m.t === 'seats' && !lvPk() && (lv.lit === 'act' || m.phase !== 'open')))) { if (!(m.t === 'start' && lvBj())) lvDark(); }
  const here = screenNow === 'table';
  if (lv.cab && m.t !== 'state') { lcHear(m); return; }
  if (m.t === 'pk') { pkHear(m.v, here); return; }
  if (lvPk() && m.t === 'won') { pkHome(m); return; }
  if (m.t === 'state') {
    lv.you = m.you; lv.st = m; lv.game = m.game; hcAt(); lvDealt(m.dealer || [], true); lv.phase = m.phase; lv.called = m.called; lv.card = m.card; lv.seats = m.seats; lv.chat = m.chat; lv.mine = m.mine; lvWaits(m.wait); lv.over = false;
    // anything left over from this table: won, refused, or still going
    const got = []; let back = 0;
    for (const r of lvOwing.filter(x => x.code === lv.code)) { if (m.mine && (m.mine.rid === r.rid || (m.mine.more || []).indexOf(r.rid) >= 0)) continue; const w = r.rid in m.owed ? m.owed[r.rid] : null; lvSettle(r.rid, w); if (w === null) back += r.cost; else { got.push(r.rid); back += w; } }
    if (lvPk()) back = 0;                          // it is said in the poker's own words
    if (got.length) lvSend({ t: 'got', ids: got });
    if (LC_SCREEN[m.game]) { if (lv.cab) { const sent = lv.held; lv.held = !!m.mine; if (sent && !m.mine && lv.cab === 'rou' && !rou) rouSlip = [];      // chips not sent yet are still yours
      lcFresh(); lcSync(); lcDraw(); if (back) lcSay('Ƶ' + back.toLocaleString() + ' came back to you', ''); } else lcEnter(m.game); return; }
    if (back) lvSay('Ƶ' + back.toLocaleString() + ' came back to you', 'It was waiting from the last round.'); else lvStatus();
  } else if (m.t === 'seats') {
    const was = lvBj() ? lvHands().length + lvHands().reduce((n, h) => n + h.cards.length, 0) : 0;
    // the cards stay on the table after a round, until the next bet
    if (lvBj() && m.phase === 'open' && lv.res) for (const s of m.seats) { const o = lv.seats.find(x => x.u === s.u); if (o && o.hands && !s.hands) { s.shown = o.hands; } }
    lv.seats = m.seats; if (m.phase) lv.phase = m.phase; lvWaits(m.wait);
    if (lvBj()) { if (m.phase !== 'open') lvDealt(m.dealer || []); if (here && lvHands().length && lvHands().length + lvHands().reduce((n, h) => n + h.cards.length, 0) > was) SFX.swap(); }
    if ((lv.phase === 'open' && !lv.res) || (lvBj() && lv.phase !== 'open')) lvStatus();
  }
  else if (m.t === 'mine') { lv.mine = { rid: m.rid, cards: m.cards }; lv.called = []; lv.res = null; if (lvBj()) lvDealt([], true); lvStatus(); if (here) SFX.swap(); }
  else if (m.t === 'no') { const had = lvSettle(m.rid, null); if (lv.mine && lv.mine.rid === m.rid) lv.mine = null; if (had) lvStatus(); }
  else if (m.t === 'start') { if (lv.mine) potBet(lvOwing.filter(r => r.code === lv.code).reduce((n, r) => n + r.cost, 0)); lv.phase = 'play'; lv.called = []; lv.res = null; lvWaits(-1); lvHint = false; if (lvBj()) { lvDealt([], true); return; } if (here) SFX.level(); lvSay('Eyes down!', lv.mine ? 'The first ball is on its way.' : 'You are watching this one.'); }
  else if (m.t === 'ball') { lvBall(m, here); }
  else if (m.t === 'won') { const r = lvOwing.find(x => x.rid === m.rid); const all = [m.rid].concat(m.more || []), cost = lvOwing.filter(x => all.indexOf(x.rid) >= 0).reduce((n, x) => n + x.cost, 0); if (lvSettle(m.rid, m.win)) { (m.more || []).forEach(x => lvSettle(x, 0)); lvSend({ t: 'got', ids: all }); } lvWon(m.win, r ? cost : 0, here); }
  else if (m.t === 'end') { lv.phase = 'open'; lv.res = m.res; lv.resAt = performance.now(); lv.last = lv.mine; if (!lv.mine) lvSay(lvBj() ? 'The round is over' : 'That\u2019s the last ball', lvBest(m.res)); lv.mine = null; }
  else if (m.t === 'say' || m.t === 'slow') return;
  lvDraw();
}
// a face in the strip jumps for joy, for as long as the news is new
function lvJoy(d, ahead, at) { const t = performance.now() - (at || -1e9); if (!ahead || t > 2000) return; d.classList.add('won'); d.firstChild.style.animationDelay = -Math.round(t) + 'ms'; }
function lvWaits(ms) { lv.wait = ms; lv.waitAt = performance.now(); clearInterval(lv.tick); if (ms >= 0) { const me = lv; me.tick = setInterval(() => { if (lv === me) lvDock(); }, 1000); } }
const lvWaited = () => lv.wait >= 0 && performance.now() - lv.waitAt >= lv.wait;
const lvAdd = (a, one, many) => a + ' ' + (a === 1 ? one : many);
function lvBall(m, here) {
  const cards = lv.mine ? lv.mine.cards : [], had = lvLines(cards, lv.called); lv.called.push(m.n); const now = lvLines(cards, lv.called);
  if (here) { SFX.ball(); const hits = cards.filter(c => c.indexOf(m.n) >= 0).length; if (hits) SFX.stamp(hits); if (now > had) setTimeout(() => { if (lv && screenNow === 'table') SFX.line(had); }, 520); }
  for (const x of m.made) { const s = lv.seats.find(y => y.u === x.u); if (s) s.lines = x.lines; }
  if (now > had) lvSay(now - had > 1 ? now - had + ' lines at once!' : 'A line!', lvAdd(now, 'line', 'lines') + ' so far.');
  else if (lv.called.length > 1 && !m.made.length) lvSay(lv.mine ? (now ? lvAdd(now, 'line', 'lines') + ' so far' : 'Eyes down') : 'Watching', 'Ball ' + lv.called.length + ' of ' + (lv.st ? lv.st.steps : 40) + '.');
  else if (m.made.length) lvSay(m.made.map(x => lvName(x.u)).join(' and ') + (m.made.length > 1 ? ' have lines!' : ' has ' + (m.made[0].lines === 1 ? 'a line!' : m.made[0].lines + ' lines!')), lv.mine ? (now ? lvAdd(now, 'line', 'lines') + ' of your own so far.' : 'Yours could be next.') : '');
}
const lvDaub = (c, called) => c.map(n => n === 0 || called.indexOf(n) >= 0);
const lvLines = (cards, called) => cards.reduce((n, c) => n + bingoLinesDone({ daub: lvDaub(c, called) }), 0);
function lvBest(res) { const w = res.filter(r => r.win > 0).sort((a, b) => b.win - a.win); const v = r => r.name + (r.win === r.cost ? ' got theirs back' : ' won Ƶ' + r.win.toLocaleString()); return w.length ? w.slice(0, 3).map(v).join(', ') + '.' : lvBj() ? 'The dealer took that one.' : 'Nobody had a line this time.'; }
function lvWon(win, cost, here) {
  const net = win - cost; if (here) { if (win > 0) SFX.coins(2); else SFX.wear(); }
  if (lvBj()) { lvSay(win ? wonSay(win) : 'Dealer wins', lvHow(), net > 0); return; }
  const others = (lv.res || []).filter(r => r.u !== lv.you && r.win > 0), n = ((lv.res || []).find(r => r.u === lv.you) || {}).lines || 0;
  lvSay(wonSay(win), (n ? lvAdd(n, 'line', 'lines') : 'No line') + '.' + (others.length ? ' ' + lvBest(others) : ''), net > 0);
}

/* ---------- the screen ---------- */
function lvSay(a, b, up) { if (lv && lv.cab) { lcSay(a, b, up ? 'up' : ''); return; } const n = lvEl('lvnet'); n.textContent = a; n.className = up ? 'up' : ''; lvEl('lvdet').textContent = b || ''; }
function lvStatus() {
  if (!lv || !lv.st || lv.over || (lv.lit === 'bet' && lvBj() && lvAlone())) return; if (lvPk()) { pkStatus(); return; } const me = lvMe(), here = lv.seats.filter(s => s.here), on = here.filter(s => !s.in && !s.watch && s.u !== lv.you);
  if (lvBj() && lv.phase !== 'open') {
    if (!me.in) { lvSay('A hand is being played', 'Watch this one, and join the next.'); return; }
    if (lv.phase === 'pay') { lvSay('Dealer\u2019s turn', ''); return; }
    const h = me.hands.find(x => !x.done), busy = lv.seats.filter(s => s.hands && s.hands.some(x => !x.done) && s.u !== lv.you);
    if (h) lvSay('Your move', lvHint ? 'The marked button is the best play.' : me.hands.length > 1 ? 'Hand ' + (me.hands.indexOf(h) + 1) + ' of 2.' : lv.seats.length > 1 ? 'Everyone plays at once.' : 'Take your time.');
    else lvSay('Waiting', busy.length ? 'For ' + busy.map(s => s.name).join(', ') + '.' : '');
    return;
  }
  if (lv.phase !== 'open') { lvSay(lv.mine ? 'You\u2019re in' : 'A round is being played', lv.mine ? 'Numbers stamp themselves.' : 'Watch this one, and join the next.'); return; }
  if (me.in) lvSay('You\u2019re in', on.length ? 'Waiting for ' + on.slice(0, 3).map(s => s.name).join(', ') + (on.length > 3 ? ' and ' + (on.length - 3) + ' more' : '') + '.' : 'Starting\u2026');
  else lvSay(here.length < 2 ? 'You have the table' : lvAdd(here.length, 'person', 'people') + ' at the table', here.length < 2 ? 'Invite somebody, or start on your own.' : 'It starts when everyone has chosen.');
}
const ball0 = () => { lvEl('lvball').style.display = 'none'; lvEl('lvminis').style.display = 'none'; const g = lvEl('lvgrid'); if (g.dataset.key) { g.dataset.key = ''; g.innerHTML = ''; } };
function lvDraw() {
  if (lv && lv.cab) { lcDraw(); return; }
  if (!lv || screenNow !== 'table') return;
  if (lvPk()) { pkDraw(); return; }
  const strip = lvEl('lvseats');
  strip.replaceChildren(...lv.seats.map(s => {
    const d = scNode('div', 'lvseat' + (s.here ? '' : ' away') + (s.u === lv.you ? ' me' : '')), f = scFace(s), tag = lvBj() && (s.hands || s.shown) ? (s.hands || s.shown).map(lvTotal).join(' + ') : lv.phase === 'open' ? (s.in ? '\u2713' : s.watch ? 'watching' : '') : s.in ? (s.lines ? lvAdd(s.lines, 'line', 'lines') : '') : 'watching';
    const w = scNode('span'); w.append(scNode('b', '', s.name)); if (tag) w.append(scNode('i', tag === '\u2713' ? 'ok' : /line/.test(tag) ? 'ln' : '', tag)); d.append(f, w);
    d.setAttribute('aria-label', s.name + (tag === '\u2713' ? ', ready' : tag ? ', ' + tag : lv.phase === 'open' ? ', choosing' : '') + (s.here ? '' : ', away')); const r = lv.phase === 'open' && lv.res && lv.res.find(x => x.u === s.u); lvJoy(d, r && r.win > r.cost, lv.resAt); return d;
  }));
  // the ball, and the ones before it
  lvEl('tableScreen').classList.toggle('bj', lvBj()); lvEl('lvfelt').style.display = lvBj() ? '' : 'none'; if (lvBj()) { ball0(); lvDock(); lvTalk(); lvFelt(); return; }
  const C = lv.called, last = C.length ? C[C.length - 1] : null, ball = lvEl('lvball');
  ball.style.display = last === null ? 'none' : '';
  if (last !== null && lv.shown !== C.length) {
    ball.innerHTML = '<span><small>' + BINGO_COLS[bingoCol(last)] + '</small>' + last + '</span>'; ball.style.setProperty('--ink-b', BINGO_INK[bingoCol(last)]); ball.setAttribute('aria-label', BINGO_COLS[bingoCol(last)] + ' ' + last);
    ball.classList.remove('drop'); void ball.offsetWidth; ball.classList.add('drop');
  }
  lv.shown = C.length;
  lvCards(); lvDock(); lvTalk(); lvFit();
}
// one whole card on the screen, whatever else is on it: the squares give up height first
function lvFit() {
  const scr = lvEl('tableScreen'), host = lvEl('lvgrid'), card = host.firstElementChild, cell = host.querySelector('.lvc'), dock = scr.querySelector('.dock'); if (!card || !cell || !scr.clientHeight) return;
  const room = scr.clientHeight - dock.offsetHeight - (host.offsetTop - scr.offsetTop) - (card.offsetHeight - 5 * cell.offsetHeight) - 10; host.style.setProperty('--ch', Math.max(34, Math.min(62, Math.floor(room / 5))) + 'px');
}
function lvCards() {
  const mini = lvEl('lvminis'), host = lvEl('lvgrid'), hold = lv.mine || (lv.phase === 'open' && lv.res && lv.last), cards = hold ? hold.cards : [], key = hold ? hold.rid : '';
  if (host.dataset.key !== key) {
    host.dataset.key = key; let h = '';
    cards.forEach((c, k) => {
      h += '<div class="bgrid' + (cards.length > 1 ? ' many" style="--cc:' + BINGO_TINT[k] : '') + '">' + (cards.length > 1 ? '<div class="bcap">Card ' + (k + 1) + '</div>' : '') + BINGO_COLS.map(x => '<div class="bh">' + x + '</div>').join('');
      for (let row = 0; row < 5; row++) for (let col = 0; col < 5; col++) h += '<div class="bc lvc" data-k="' + k + '" data-i="' + bIdx(col, row) + '"></div>'; h += '</div>';
    });
    host.innerHTML = h; mini.style.display = cards.length > 1 ? '' : 'none';
    mini.innerHTML = cards.length < 2 ? '' : cards.map((c, k) => '<button style="--cc:' + BINGO_TINT[k] + '" data-mini="' + k + '"><span class="dots" aria-hidden="true">' + Array.from({ length: 25 }, (_, j) => '<i data-m="' + bIdx(j % 5, j / 5 | 0) + '"></i>').join('') + '</span><span class="mt"></span></button>').join('');
    mini.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { const s = lvEl('tableScreen'), g = host.children[+b.dataset.mini]; s.scrollTo({ top: s.scrollTop + g.getBoundingClientRect().top - s.getBoundingClientRect().top - mini.offsetHeight - 2, behavior: 'smooth' }); }));
  }
  const last = lv.phase === 'play' && lv.called.length ? lv.called[lv.called.length - 1] : -1, D = cards.map(c => lvDaub(c, lv.called)), L = D.map(d => bingoLit({ daub: d }));
  mini.querySelectorAll('button').forEach((b, k) => { const n = bingoLinesDone({ daub: D[k] }); b.querySelectorAll('[data-m]').forEach(d => { const i = +d.dataset.m; d.className = i in L[k] ? 'ln' : D[k][i] ? 'on' : ''; }); b.lastChild.innerHTML = 'Card ' + (k + 1) + '<br>' + lvAdd(n, 'line', 'lines'); });
  host.querySelectorAll('.lvc').forEach(b => {
    const k = +b.dataset.k, i = +b.dataset.i, n = cards[k][i], on = D[k][i]; b.textContent = n ? n : 'FREE';
    b.className = 'bc lvc' + (on ? ' on' : '') + (n ? '' : ' free') + (on && n === last ? ' new' : '') + (i in L[k] ? ' ln' : ''); b.style.setProperty('--k', i in L[k] ? L[k][i] : 0);
    if (on) b.style.setProperty('--daub', stampMask(theme.symbols, bingoStamp(), (i + k * 3) % 8));
  });
}
// the row of buttons: choose cards, change your mind, or start without the ones who are away
function lvDock() {
  if (lv && lv.cab) { lcDock(); return; }
  if (!lv || screenNow !== 'table') return; if (lvPk() && !lv.over) { pkDock(); return; } const row = lvEl('lvrow'), me = lvMe(), open = lv.phase === 'open' && !lv.over && lv.st, others = lv.seats.some(s => s.here && !s.in && !s.watch && s.u !== lv.you);
  if (!open || !me.in || !others) lv.inAt = 0; else if (!lv.inAt) { lv.inAt = performance.now(); setTimeout(() => { if (lv) lvDock(); }, 1600); }
  const late = !!lv.inAt && performance.now() - lv.inAt > 1500;
  if (lv.lit && late) lvDark(); if (lv.lit) return;
  const key = [lv.over, open, me.in, me.watch, late, lvPick, open && me.in && me.in && lvWaited(), BANK.wallet >= CFG.BINGO_BUYIN * lvPick, lvBj() && [lv.phase, lvHint, BANK.wallet, JSON.stringify(me.hands || 0)].join()].join(); if (row.dataset.key === key) return; row.dataset.key = key; row.innerHTML = '';
  if (lv.over) { row.append(scBtn('See the tables', () => showScreen('tables'), 'main')); return; }
  if (lvPk()) return;
  if (lvBj() && lvBjDock(row, me)) return;
  if (!open) return;
  if (me.in) {
    // the deal follows the bet by a blink: a way out is only offered once it is somebody else being waited for
    if (!late) { const b = scBtn(lvBj() ? 'Dealing\u2026' : 'Starting\u2026', () => {}, 'main'); b.disabled = true; row.append(b); return; }
    row.append(scBtn(lvBj() ? 'Take back my bet' : 'Take it back', () => lvSend({ t: 'watch' }), 'side')); if (lvWaited()) row.append(scBtn('Start without them', () => lvSend({ t: 'go' }), 'main')); return; }
  const pick = scNode('span', 'lvpick'); pick.setAttribute('role', 'group'); pick.setAttribute('aria-label', 'How many cards');
  for (let n = 1; n <= CFG.BINGO_CARDS_MAX; n++) { const b = scBtn(String(n), () => { lvPick = n; SFX.tick(); lvDock(); }, ''); b.setAttribute('aria-pressed', String(n === lvPick)); b.setAttribute('aria-label', lvAdd(n, 'card', 'cards')); pick.append(b); }
  row.append(pick, scBtn('I\u2019m in \u2014 Ƶ' + (CFG.BINGO_BUYIN * lvPick).toLocaleString(), b => lvBuy(0, b), 'main'));
  if (!me.watch && lv.seats.filter(s => s.here).length > 1) row.append(scBtn('Watch', () => lvSend({ t: 'watch' }), 'side'));
}
function lvBuy(bet, b) {
  if (!lv || lv.phase !== 'open' || lvMe().in || lvOwing.some(r => r.code === lv.code)) return; const cost = lvBj() ? bet : CFG.BINGO_BUYIN * lvPick;
  if (!lv.ws || lv.ws.readyState !== 1) return;
  houseStake(cost); if (!bankSpend(cost)) { lvSay('Wallet is short', 'Match is free.'); SFX.refuse(); return; }
  const rid = lvRid();
  lvOwing.push({ code: lv.code, rid, cost }); lvKeep(); lvSend({ t: 'in', n: lvBj() ? bet : lvPick, rid });       // the receipt first, then the stake
  lvLight(b, 'bet'); SFX.chip();
  if (lvBj()) { delete lvMe().shown; lv.res = null; lvDealt([], true); if (lvAlone()) lvSay('Dealing\u2026', ''); lvDraw(); }
}
const lvAlone = () => !lv.seats.some(s => s.here && !s.in && !s.watch && s.u !== lv.you);      // nobody left to wait for
const lvRid = () => [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join('');

/* ---------- blackjack ---------- */
let lvHint = false;
const lvHands = () => { const s = lv && lvMe(); return s && (s.hands || s.shown) || []; };
const lvTotal = h => { const t = h.cards.length ? bjTotal(h.cards).total : 0; return !t ? '\u2713' : t > 21 ? 'bust' : String(t); };
// the dealer turns them over one at a time, though they all arrive together
function lvDealt(cards, now) {
  clearTimeout(lv.flip); const was = lv.dealer || []; lv.dealer = cards;
  if (now || !cards.length) lv.up = cards.length > 1 && lv.phase !== 'open' ? cards.length : Math.min(cards.length, 1);
  else if (was.length < cards.length && cards.length > 1) { const me = lv, turn = () => { if (lv !== me || me.up >= me.dealer.length) return; me.up++; if (screenNow === 'table') { SFX.tick(); lvFelt(); } me.flip = setTimeout(turn, 750); }; me.up = 1; me.flip = setTimeout(turn, 600); }
  else if (!lv.up) lv.up = 1;
}
function lvHow() {
  const d = bjTotal(lv.dealer).total, dn = lv.dealer.length === 2 && d === 21, all = d > 21 ? 'Dealer bust' : dn ? 'Dealer blackjack' : 'Dealer ' + d;
  return lvHands().map(h => { const t = bjTotal(h.cards).total; return h.cards.length === 2 && !h.split && t === 21 ? 'Blackjack, paid 3 to 2' : t > 21 ? 'Bust' : 'You ' + t; }).join(' and ') + '. ' + all + '.';
}
function lvFelt() {
  const cv = lvEl('lvfelt'), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return; const d = dpr2(), g = cv.getContext('2d'), P = pal();
  cv.width = Math.round(W * d); cv.height = Math.round(H * d); g.setTransform(d, 0, 0, d, 0, 0);
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, P.table); bg.addColorStop(1, P.felt); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const say = (t, x, y, px, lit, al) => { g.font = (px > 22 ? 800 : 700) + ' ' + px + 'px system-ui,sans-serif'; g.textAlign = al || 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = lit ? P.ink : P.dim; g.fillText(t, x, y); };
  const fan = (cards, x, y, cw, wide, up) => { const n = cards.length, st = Math.min(cw * .56, n > 1 ? (wide - cw) / (n - 1) : 0); cards.forEach((c, i) => paintCard(g, c, x + i * st, y, cw, cw * 1.42, up === undefined || i < up)); };
  const deal = lv.lit === 'bet' && lvAlone(), BACK = { r: 0, s: 0 }, fanMine = (h, i, x, y, cw, wide) => lv.extra === i ? fan(h.cards.concat(BACK), x, y, cw, wide, h.cards.length) : fan(h.cards, x, y, cw, wide);
  const mine = lvHands(), rest = lv.seats.filter(s => s.u !== lv.you && (s.hands || s.shown) && (s.hands || s.shown)[0].cards.length), left = 78;
  // their totals are over their faces; the cards themselves are shown where there is room
  const roomy = H > 330, mid = rest.length && roomy ? 72 : 0, big = Math.min(84, (H - mid - 26) / 2 / 1.42, (W - left) / 2.2), ch = big * 1.42, D = lv.dealer || [];
  say('Dealer', 10, 24, 18);
  if (D.length) { const seen = D.slice(0, lv.up), show = D.length === 1 ? D.concat([{ r: 0, s: 0 }]) : D.slice(0, Math.max(2, lv.up)); if (lv.up > 1) say(String(bjTotal(seen).total), 10, 56, 30, true); fan(show, left, 8, big, W - left - 10, lv.up); }
  else if (deal) fan([BACK, BACK], left, 8, big, W - left - 10, 0);
  else say('Blackjack pays 3 to 2.', W / 2 + 20, 24 + ch / 2, 18, false, 'center');
  // the others, small, in the middle of the table
  if (mid) { const w = (W - 16) / rest.length, y = 14 + ch; rest.forEach((s, k) => { const hs = s.hands || s.shown, x = 8 + k * w; g.save(); g.beginPath(); g.rect(x, y - 4, w - 4, mid); g.clip(); say(s.name, x, y + 12, 18); const each = (w - 8) / hs.length; hs.forEach((h, i) => fan(h.cards, x + i * each, y + 18, 32, each - 4)); g.restore(); }); }
  const y = 20 + ch + mid; if (!mine.length || !mine[0].cards.length) { if (deal) { say('You', 10, y + 16, 18); fan([BACK, BACK], left, y, big, W - left - 10, 0); } else if (lvMe().in || lv.lit === 'bet') say('Bet down. Waiting for the others.', W / 2, y + ch / 2, 18, false, 'center'); return; }
  const live = lv.phase === 'play' ? mine.findIndex(h => !h.done) : -1;
  if (mine.length === 1) { const t = bjTotal(mine[0].cards); say('You', 10, y + 16, 18, live === 0); say(String(t.total), 10, y + 48, 30, true); if (t.soft && t.total < 21) say('soft', 10, y + 70, 18); fanMine(mine[0], 0, left, y, big, W - left - 10); }
  else mine.forEach((h, i) => { const half = W / 2, x = 8 + i * half, sm = Math.min(big, half * .42); if (i === live) { g.fillStyle = 'rgba(232,191,90,.16)'; g.fillRect(x - 6, y - 4, half - 6, H - y + 2); } say(String(bjTotal(h.cards).total), x, y + 22, 26, i === live); fanMine(h, i, x + 44, y, sm, half - 62); });
}
function lvBjDock(row, me) {
  const h = lv.phase === 'play' && me.hands ? me.hands.find(x => !x.done) : null;
  if (h) {
    const two = h.cards.length === 2, rich = BANK.wallet >= h.bet, dbl = two && rich, spl = two && rich && me.hands.length === 1 && h.cards[0].r === h.cards[1].r, best = lvHint ? bjMarked(h.cards, lv.dealer[0], dbl, spl) : '';
    for (const [k, w, on] of [['H', 'Hit', true], ['S', 'Stand', true], ['D', 'Double', dbl], ['P', 'Split', spl]]) { const b = scBtn(w, b => lvAct(k, h.bet, b), 'lvact' + (best === k ? ' mark' : '')); b.disabled = !on; row.append(b); }
    const q = scBtn('Hint', () => { lvHint = true; SFX.tick(); lvStatus(); lvDock(); }, 'lvact'); row.append(q); return true;
  }
  if (lv.phase !== 'open') { if (me.in && lv.phase === 'play' && lvWaited()) { row.append(scBtn('Finish without them', () => lvSend({ t: 'go' }), 'main')); } return true; }
  if (me.in || lv.over) return false;
  for (const v of CFG.SLOT_STAKES) { const b = scBtn('', x => lvBuy(v, x), 'lvbet'); b.innerHTML = 'BET<b>Ƶ' + v.toLocaleString() + '</b>'; b.setAttribute('aria-label', 'Bet Ƶ' + v.toLocaleString()); row.append(b); }
  if (!me.watch && lv.seats.filter(s => s.here).length > 1) row.append(scBtn('Watch', () => lvSend({ t: 'watch' }), 'lvact')); return true;
}
let lvActAt = 0;
function lvAct(a, bet, b) {
  if (!lv || !lv.ws || lv.ws.readyState !== 1 || performance.now() - lvActAt < 250) return; lvActAt = performance.now(); lvHint = false;      // one tap, one card
  const i = lvHands().findIndex(h => !h.done), light = () => { lvLight(b, 'act', a === 'H' || a === 'D' ? i : -1); if (a !== 'S') { SFX.swap(); lvFelt(); } };      // the card is on its way, face down
  if (a === 'H' || a === 'S') { lvSend({ t: 'act', a }); light(); return; }
  if (!bankSpend(bet)) { SFX.refuse(); return; } const rid = lvRid(); potBet(bet); lvOwing.push({ code: lv.code, rid, cost: bet }); lvKeep(); lvSend({ t: 'act', a, rid }); light();
}

function lvTalk() { lvEl('lvmenub').style.display = lv && lv.local ? 'none' : ''; }
function lvTableOpen() { if (!lv) { showScreen('tables'); return; } lv.shown = 0; lv.dealer = lv.dealer || []; lvEl('lvrow').dataset.key = ''; lvEl('lvgrid').dataset.key = '-'; lvStatus(); lvDraw(); }

function lvStart() {
  lcStartUp(); lvLoad(); lvSoloHome(); const again = () => { if (screenNow === 'table' && lvBj()) lvFelt(); else if (screenNow === 'table' && lvPk()) pkFelt(); };
  // the table is drawn to the room it has, and the room changes when somebody says something
  if (typeof ResizeObserver === 'function') new ResizeObserver(again).observe(lvEl('lvfelt')); else window.addEventListener('resize', again);
  const menu = on => { lvEl('lvmenu').classList.toggle('on', on); lvEl('lvmenub').setAttribute('aria-expanded', String(on)); };
  lvEl('lvmenub').addEventListener('click', () => { initAudio(); menu(!lvEl('lvmenu').classList.contains('on')); });
  document.addEventListener('pointerdown', e => { if (e.target.closest && !e.target.closest('#lvmenu,#lvmenub')) menu(false); });
  lvEl('lvinvite').addEventListener('click', () => { menu(false); if (lv) lvInvite(); });
  lvEl('lvother').addEventListener('click', () => { menu(false); showScreen('tables'); });
  document.querySelectorAll('[data-live]').forEach(b => b.addEventListener('click', () => { initAudio(); lvQuick(b.dataset.live, b.dataset.solo); }));
  for (const id of ['bingojoin', 'bjjoin', 'pjoin']) lvEl(id).addEventListener('click', () => { showScreen('people'); pplDoor('in'); });
  if (!NET_ON) return;
  const go = () => { const m = /^#table=([A-Z0-9]{6})$/.exec(location.hash || ''); if (!m) return; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ } lvWant = m[1]; lvWanted(); };
  window.addEventListener('hashchange', go); go(); setTimeout(lvChase, 1500);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && lv && !lv.over && (!lv.ws || lv.ws.readyState > 1)) { lv.tries = 0; lvJoin(); } });
}
// followed an invitation: straight to the table, or by way of the front door
function lvWanted() {
  if (!lvWant) return; if (!net) { helloOpen('You have been invited to a table. Make a free account, or sign in, and you will be taken to it.'); return; }
  if (netCode) return; const c = lvWant; lvWant = ''; lvSit(c);
}
