"use strict";

/* ============================ live tables ============================
   A table shared with real people, and nobody else: an empty seat is an empty
   seat. The table itself runs on the server (live/table.js); this is the window
   onto it.

   The stake leaves the wallet here and a receipt is kept with the casino. The
   receipt goes when the table says what it won, or that it never had it. So a
   lost signal can put a win off, and can never lose it or pay it twice. */
const LV_KEY = () => SAVE_KEY + '.live', LV_GAMES = { bingo: 'Bingo' };
let lv = null, lvOwing = [], lvWant = '', lvListT = 0, lvPick = 1, lvTalkOpen = false, lvUnread = 0;

const lvEl = id => document.getElementById(id);
function lvKeep() { try { if (lvOwing.length) localStorage.setItem(LV_KEY(), JSON.stringify(lvOwing)); else localStorage.removeItem(LV_KEY()); } catch (e) { /* ignore */ } }
function lvLoad() {
  try { const a = JSON.parse(localStorage.getItem(LV_KEY()) || '[]'); lvOwing = Array.isArray(a) ? a.filter(r => r && /^[A-Z0-9]{6}$/.test(r.code) && /^[0-9a-f]{16,40}$/.test(r.rid) && r.cost > 0 && r.cost < 1e6) : []; } catch (e) { lvOwing = []; }
}
// one receipt, settled: `win` is what it won, or null when the table never had it
function lvSettle(rid, win) {
  const i = lvOwing.findIndex(r => r.rid === rid); if (i < 0) return false;
  const r = lvOwing.splice(i, 1)[0];
  if (win === null) { BANK.wallet += r.cost; syncBar(); bankSave(); } else if (win > 0) bankEarn(win);
  lvKeep(); return true;
}
// receipts for tables we are not sitting at: ask, and put things right
async function lvChase() {
  if (!net || !lvOwing.length) return 0; let back = 0;
  for (const code of new Set(lvOwing.map(r => r.code))) {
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
    if (NET_ON) host.append(scBtn('Sign in or join', () => showScreen('scores'), 'main')); return;
  }
  const box = scNode('div', 'netbox'), err = scNode('p', 'neterr'); err.id = 'lverr'; err.setAttribute('role', 'alert');
  box.append(scNode('h3', '', 'OPEN A BINGO TABLE'), scNode('p', '', 'Everyone hears the same calls on their own cards. Each card pays the same as at the bingo cabinet.'), err,
    scBtn('Open to everyone', b => lvOpen(true, b), 'main'), scBtn('Only people I invite', b => lvOpen(false, b)));
  const h = scNode('h3', 'lvh', 'TABLES WITH PEOPLE AT THEM'), list = scNode('div'); list.id = 'lvlist'; list.append(scNode('p', 'scsay', 'Looking\u2026'));
  host.append(h, list, box); lvLook();
  lvChase().then(n => { if (n > 0 && screenNow === 'tables') lvEl('lvlist').before(scNode('p', 'scsay', 'Ƶ' + n.toLocaleString() + ' from your last table is in your wallet.')); });
}
async function lvLook() {
  clearTimeout(lvListT); if (screenNow !== 'tables' || !net || !lvEl('lvlist')) return;
  try {
    const { tables } = await netCall('GET', 'live/list'), list = lvEl('lvlist'); if (!list || screenNow !== 'tables') return;
    list.replaceChildren(...(tables.length ? tables.map(t => {
      const b = scNode('button', 'lvtable'), w = scNode('span', 'scwho'); w.append(scNode('b', '', (LV_GAMES[t.game] || 'Table') + (t.playing ? ', playing now' : '')), scNode('i', '', t.names.join(', ') + (t.n > t.names.length ? ' and ' + (t.n - t.names.length) + ' more' : '')));
      b.append(w, scNode('span', 'lvsit', t.n >= t.max ? 'Full' : 'Sit down')); b.disabled = t.n >= t.max; b.addEventListener('click', () => { initAudio(); lvSit(t.code); }); return b;
    }) : [scNode('p', 'scsay', 'Nobody is at a table just now. Open one and send somebody the link.')]));
  } catch (e) { netTrouble(e); const l = lvEl('lvlist'); if (l) l.replaceChildren(scNode('p', 'scsay', e.say)); }
  lvListT = setTimeout(lvLook, 8000);
}
async function lvOpen(open, b) {
  b.disabled = true; try { const r = await netCall('POST', 'live/new', { game: 'bingo', open }); lvSit(r.code); } catch (e) { netTrouble(e); if (lvEl('lverr')) lvEl('lverr').textContent = e.say; b.disabled = false; }
}
/* Tap a game and sit down: with whoever is there, or at a table of your own that
   anybody may join. Nobody signed in, or no signal, and it is the cabinet, which
   needs neither. */
let lvGoing = false;
async function lvQuick(game, solo) {
  if (!NET_ON || !net) { lvEl('bingojoin').hidden = !NET_ON; showScreen(solo); return; }
  if (lvGoing) return; lvGoing = true;
  try {
    const { tables } = await netCall('GET', 'live/list'), t = tables.find(x => x.game === game && x.n < x.max);
    lvSit(t ? t.code : (await netCall('POST', 'live/new', { game, open: true })).code);
  } catch (e) { netTrouble(e); lvEl('bingojoin').hidden = true; showScreen(solo); }
  lvGoing = false; lvChase();
}
const lvUrl = () => location.origin + '/#table=' + lv.code;
async function lvInvite() {
  const url = lvUrl();
  try { if (navigator.share && matchMedia('(pointer:coarse)').matches) { await navigator.share({ title: 'Cozy Casino', text: 'Come and play bingo with me', url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); lvSay('Link copied', 'Paste it into a message to whoever you want at the table.'); } catch (e) { lvSay('The link', url); }
}

/* ---------- sitting down, and staying sat down ---------- */
function lvSit(code) { lvLeave(); lv = { code, tries: 0, st: null, mine: null, called: [], seats: [], chat: [], wait: -1, waitAt: 0, res: null }; lvTalkOpen = false; lvUnread = 0; showScreen('table'); lvJoin(); }
function lvJoin() {
  const me = lv; if (!me) return; clearTimeout(me.again); clearInterval(me.beat);
  const ws = me.ws = new WebSocket(location.origin.replace(/^http/, 'ws') + '/api/live/ws?code=' + me.code); me.heard = performance.now();
  if (!me.st) lvSay('Finding your seat\u2026', '');
  ws.onmessage = e => { if (lv !== me || me.ws !== ws) return; me.heard = performance.now(); if (e.data === 'pong') return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } me.tries = 0; lvHear(m); };
  ws.onclose = e => {
    if (lv !== me || me.ws !== ws) return; clearInterval(me.beat);
    const end = { 4001: ['You sat down somewhere else', 'This table is open on another of your devices.'], 4003: ['You have been blocked', 'You can still play every cabinet on the floor.'], 4004: ['This table has closed', 'Open a new one, or see who else is playing.'], 4005: ['This table is full', 'Ten can sit at a table. Try another.'] }[e.code];
    if (end || me.tries > 7) { me.over = true; lvSay(...(end || ['The table can\u2019t be reached', 'Check your connection. If you had cards in play, whatever they win will find you.'])); lvDraw(); return; }
    if (me.st) lvSay('Reconnecting\u2026', 'Your cards play on without you, and nothing is lost.');
    me.again = setTimeout(lvJoin, Math.min(8000, 700 * 2 ** me.tries++));
  };
  me.beat = setInterval(() => { if (performance.now() - me.heard > 50000) { try { ws.close(); } catch (e) { /* ignore */ } return; } if (ws.readyState === 1) ws.send('ping'); lvDock(); }, 20000);
}
function lvLeave() { if (!lv) return; const me = lv; lv = null; clearTimeout(me.again); clearInterval(me.beat); clearInterval(me.tick); try { me.ws.close(1000); } catch (e) { /* ignore */ } }
function lvSend(o) { if (lv && lv.ws && lv.ws.readyState === 1) { lv.ws.send(JSON.stringify(o)); return true; } return false; }
const lvMe = () => lv.seats.find(s => s.u === lv.you) || {};
const lvName = u => { const s = lv.seats.find(x => x.u === u); return u === lv.you ? 'You' : s ? s.name : 'Somebody'; };

function lvHear(m) {
  const here = screenNow === 'table';
  if (m.t === 'state') {
    lv.you = m.you; lv.st = m; lv.phase = m.phase; lv.called = m.called; lv.seats = m.seats; lv.chat = m.chat; lv.mine = m.mine; lvWaits(m.wait); lv.over = false;
    // anything left over from this table: won, refused, or still going
    const got = []; let back = 0;
    for (const r of lvOwing.filter(x => x.code === lv.code)) { if (m.mine && m.mine.rid === r.rid) continue; const w = r.rid in m.owed ? m.owed[r.rid] : null; lvSettle(r.rid, w); if (w === null) back += r.cost; else { got.push(r.rid); back += w; } }
    if (got.length) lvSend({ t: 'got', ids: got });
    if (back) lvSay('Ƶ' + back.toLocaleString() + ' came back to you', 'It was waiting from the last round.'); else lvStatus();
  } else if (m.t === 'seats') { lv.seats = m.seats; if (m.phase) lv.phase = m.phase; lvWaits(m.wait); if (lv.phase === 'open' && !lv.res) lvStatus(); }
  else if (m.t === 'mine') { lv.mine = { rid: m.rid, cards: m.cards }; lv.called = []; lv.res = null; lvStatus(); if (here) SFX.swap(); }
  else if (m.t === 'no') { const had = lvSettle(m.rid, null); if (lv.mine && lv.mine.rid === m.rid) lv.mine = null; if (had) lvStatus(); }
  else if (m.t === 'start') { lv.phase = 'play'; lv.called = []; lv.res = null; lvWaits(-1); if (here) SFX.level(); lvSay('Eyes down!', lv.mine ? 'The first ball is on its way.' : 'You are watching this one.'); }
  else if (m.t === 'ball') { lvBall(m, here); }
  else if (m.t === 'won') { const r = lvOwing.find(x => x.rid === m.rid); if (lvSettle(m.rid, m.win)) lvSend({ t: 'got', ids: [m.rid] }); lvWon(m.win, r ? r.cost : 0, here); }
  else if (m.t === 'end') { lv.phase = 'open'; lv.res = m.res; lv.last = lv.mine; if (!lv.mine) lvSay('That\u2019s the last ball', lvBest(m.res)); lv.mine = null; }
  else if (m.t === 'say') { lv.chat.push(m); lv.chat = lv.chat.slice(-30); if (!lvTalkOpen) lvUnread++; if (here && m.u !== lv.you) SFX.tick(); lvTalk(); return; }
  else if (m.t === 'slow') { lvEl('lvtype').placeholder = 'Slow down a little'; setTimeout(() => { lvEl('lvtype').placeholder = 'Say something'; }, 4000); return; }
  lvDraw();
}
function lvWaits(ms) { lv.wait = ms; lv.waitAt = performance.now(); clearInterval(lv.tick); if (ms >= 0) { const me = lv; me.tick = setInterval(() => { if (lv === me) lvDock(); }, 1000); } }
const lvWaited = () => lv.wait >= 0 && performance.now() - lv.waitAt >= lv.wait;
const lvAdd = (a, one, many) => a + ' ' + (a === 1 ? one : many);
function lvBall(m, here) {
  const cards = lv.mine ? lv.mine.cards : [], had = lvLines(cards, lv.called); lv.called.push(m.n); const now = lvLines(cards, lv.called);
  if (here) { SFX.ball(); const hits = cards.filter(c => c.indexOf(m.n) >= 0).length; if (hits) SFX.stamp(hits); if (now > had) setTimeout(() => { if (lv && screenNow === 'table') SFX.line(had); }, 520); }
  for (const x of m.made) { const s = lv.seats.find(y => y.u === x.u); if (s) s.lines = x.lines; }
  if (now > had) lvSay(now - had > 1 ? now - had + ' lines at once!' : 'A line!', lvAdd(now, 'line', 'lines') + ' so far. Every card is paid when the draw ends.');
  else if (lv.called.length > 1 && !m.made.length) lvSay(lv.mine ? (now ? lvAdd(now, 'line', 'lines') + ' so far' : 'Eyes down') : 'Watching', 'Ball ' + lv.called.length + ' of ' + (lv.st ? lv.st.steps : 40) + '.');
  else if (m.made.length) lvSay(m.made.map(x => lvName(x.u)).join(' and ') + (m.made.length > 1 ? ' have lines!' : ' has ' + (m.made[0].lines === 1 ? 'a line!' : m.made[0].lines + ' lines!')), lv.mine ? (now ? lvAdd(now, 'line', 'lines') + ' of your own so far.' : 'Yours could be next.') : '');
}
const lvDaub = (c, called) => c.map(n => n === 0 || called.indexOf(n) >= 0);
const lvLines = (cards, called) => cards.reduce((n, c) => n + bingoLinesDone({ daub: lvDaub(c, called) }), 0);
function lvBest(res) { const w = res.filter(r => r.win > 0).sort((a, b) => b.win - a.win); return w.length ? w.slice(0, 3).map(r => r.name + ' won Ƶ' + r.win.toLocaleString()).join(', ') + '.' : 'Nobody had a line this time.'; }
function lvWon(win, cost, here) {
  const net = win - cost; if (here) { if (win > 0) SFX.coins(2); else SFX.wear(); }
  const others = (lv.res || []).filter(r => r.u !== lv.you), t = win ? (net > 0 ? 'Up Ƶ' + net.toLocaleString() + '.' : 'Back Ƶ' + win.toLocaleString() + ' of your Ƶ' + cost.toLocaleString() + '.') : 'No line this time.';
  lvSay(win ? 'You won Ƶ' + win.toLocaleString() : 'That\u2019s the last ball', t + (others.length ? ' ' + (others.some(r => r.win > 0) ? lvBest(others) : 'Nobody else had one either.'.replace(' either', win ? '' : ' either')) : ''), net > 0);
}

/* ---------- the screen ---------- */
function lvSay(a, b, up) { const n = lvEl('lvnet'); n.textContent = a; n.className = up ? 'up' : ''; lvEl('lvdet').textContent = b || ''; }
function lvStatus() {
  if (!lv || !lv.st || lv.over) return; const me = lvMe(), here = lv.seats.filter(s => s.here), on = here.filter(s => !s.in && !s.watch && s.u !== lv.you);
  if (lv.phase !== 'open') { lvSay(lv.mine ? 'You\u2019re in' : 'A round is being played', lv.mine ? 'Numbers stamp themselves.' : 'Watch this one, and join the next.'); return; }
  if (me.in) lvSay('You\u2019re in', on.length ? 'Waiting for ' + on.slice(0, 3).map(s => s.name).join(', ') + (on.length > 3 ? ' and ' + (on.length - 3) + ' more' : '') + '.' : 'Starting\u2026');
  else lvSay(here.length < 2 ? 'You have the table' : lvAdd(here.length, 'person', 'people') + ' at the table', here.length < 2 ? 'Invite somebody, or start on your own.' : 'It starts when everyone has chosen.');
}
function lvDraw() {
  if (!lv || screenNow !== 'table') return;
  const strip = lvEl('lvseats');
  strip.replaceChildren(...lv.seats.map(s => {
    const d = scNode('div', 'lvseat' + (s.here ? '' : ' away') + (s.u === lv.you ? ' me' : '')), f = scFace(s), tag = lv.phase === 'open' ? (s.in ? '\u2713' : s.watch ? 'watching' : '') : s.in ? (s.lines ? lvAdd(s.lines, 'line', 'lines') : '') : 'watching';
    d.append(f, scNode('b', '', s.name)); if (tag) d.append(scNode('i', tag === '\u2713' ? 'ok' : /line/.test(tag) ? 'ln' : '', tag));
    d.setAttribute('aria-label', s.name + (tag === '\u2713' ? ', ready' : tag ? ', ' + tag : lv.phase === 'open' ? ', choosing' : '') + (s.here ? '' : ', away')); return d;
  }));
  // the ball, and the ones before it
  const C = lv.called, last = C.length ? C[C.length - 1] : null, ball = lvEl('lvball');
  ball.style.display = last === null ? 'none' : '';
  if (last !== null && lv.shown !== C.length) {
    ball.innerHTML = '<span><small>' + BINGO_COLS[bingoCol(last)] + '</small>' + last + '</span>'; ball.style.setProperty('--ink-b', BINGO_INK[bingoCol(last)]); ball.setAttribute('aria-label', BINGO_COLS[bingoCol(last)] + ' ' + last);
    ball.classList.remove('drop'); void ball.offsetWidth; ball.classList.add('drop');
  }
  lv.shown = C.length;
  lvCards(); lvDock(); lvTalk();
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
  if (!lv || screenNow !== 'table') return; const row = lvEl('lvrow'), me = lvMe(), open = lv.phase === 'open' && !lv.over && lv.st;
  const key = [lv.over, open, me.in, me.watch, lvPick, open && me.in && lvWaited(), BANK.wallet >= CFG.BINGO_BUYIN * lvPick].join(); if (row.dataset.key === key) return; row.dataset.key = key; row.innerHTML = '';
  if (lv.over) { row.append(scBtn('See the tables', () => showScreen('tables'), 'main')); return; }
  if (!open) return;
  if (me.in) { row.append(scBtn('Take it back', () => lvSend({ t: 'watch' }), 'side')); if (lvWaited()) row.append(scBtn('Start without them', () => lvSend({ t: 'go' }), 'main')); return; }
  const pick = scNode('span', 'lvpick'); pick.setAttribute('role', 'group'); pick.setAttribute('aria-label', 'How many cards');
  for (let n = 1; n <= CFG.BINGO_CARDS_MAX; n++) { const b = scBtn(String(n), () => { lvPick = n; SFX.tick(); lvDock(); }, ''); b.setAttribute('aria-pressed', String(n === lvPick)); b.setAttribute('aria-label', lvAdd(n, 'card', 'cards')); pick.append(b); }
  row.append(pick, scBtn('I\u2019m in \u2014 Ƶ' + (CFG.BINGO_BUYIN * lvPick).toLocaleString(), lvBuy, 'main'));
  if (!me.watch && lv.seats.filter(s => s.here).length > 1) row.append(scBtn('Watch', () => lvSend({ t: 'watch' }), 'side'));
}
function lvBuy() {
  if (!lv || lv.phase !== 'open' || lvMe().in || lvOwing.some(r => r.code === lv.code)) return; const cost = CFG.BINGO_BUYIN * lvPick;
  if (!lv.ws || lv.ws.readyState !== 1) return;
  houseStake(cost); if (!bankSpend(cost)) { lvSay('Wallet is short', 'The match board is free.'); SFX.refuse(); return; }
  const rid = [...crypto.getRandomValues(new Uint8Array(12))].map(x => x.toString(16).padStart(2, '0')).join('');
  lvOwing.push({ code: lv.code, rid, cost }); lvKeep(); lvSend({ t: 'in', n: lvPick, rid });       // the receipt first, then the stake
}
function lvTalk() {
  if (!lv || screenNow !== 'table') return; const box = lvEl('lvtalk'), show = lvTalkOpen ? lv.chat : lv.chat.slice(lv.phase === 'open' ? -2 : -1);
  box.classList.toggle('open', lvTalkOpen); box.replaceChildren(...show.map(c => { const p = scNode('p'); p.append(scNode('b', c.u === lv.you ? 'me' : '', c.name), document.createTextNode(' ' + c.m)); return p; }));
  if (!lv.chat.length) box.append(scNode('p', 'lvhush', 'Only people at this table see the chat.'));
  const b = lvEl('lvmore'); b.textContent = lvTalkOpen ? 'Close' : 'Chat' + (lvUnread ? ' ' + Math.min(99, lvUnread) : ''); b.setAttribute('aria-expanded', String(lvTalkOpen)); box.scrollTop = box.scrollHeight;
}
function lvTableOpen() { if (!lv) { showScreen('tables'); return; } lv.shown = 0; lvEl('lvrow').dataset.key = ''; lvEl('lvgrid').dataset.key = '-'; lvStatus(); lvDraw(); }

function lvStart() {
  lvLoad();
  lvEl('lvform').addEventListener('submit', e => { e.preventDefault(); initAudio(); const i = lvEl('lvtype'), m = i.value.trim(); if (m && lvSend({ t: 'say', m })) i.value = ''; });
  lvEl('lvmore').addEventListener('click', () => { lvTalkOpen = !lvTalkOpen; lvUnread = 0; lvTalk(); });
  const menu = on => { lvEl('lvmenu').classList.toggle('on', on); lvEl('lvmenub').setAttribute('aria-expanded', String(on)); };
  lvEl('lvmenub').addEventListener('click', () => { initAudio(); menu(!lvEl('lvmenu').classList.contains('on')); });
  document.addEventListener('pointerdown', e => { if (e.target.closest && !e.target.closest('#lvmenu,#lvmenub')) menu(false); });
  lvEl('lvinvite').addEventListener('click', () => { menu(false); if (lv) lvInvite(); });
  lvEl('lvother').addEventListener('click', () => { menu(false); showScreen('tables'); });
  document.querySelectorAll('[data-live]').forEach(b => b.addEventListener('click', () => { initAudio(); lvQuick(b.dataset.live, b.dataset.solo); }));
  lvEl('bingojoin').addEventListener('click', () => showScreen('scores'));
  if (!NET_ON) return;
  const go = () => { const m = /^#table=([A-Z0-9]{6})$/.exec(location.hash || ''); if (!m) return; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ } lvWant = m[1]; lvWanted(); };
  window.addEventListener('hashchange', go); go(); setTimeout(lvChase, 1500);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && lv && !lv.over && (!lv.ws || lv.ws.readyState > 1)) { lv.tries = 0; lvJoin(); } });
}
// followed an invitation: straight to the table, or by way of the front door
function lvWanted() {
  if (!lvWant) return; if (!net) { netNote = 'You have been invited to a table. Make an account, or sign in, and you will be taken to it.'; showScreen('scores'); return; }
  if (netCode) return; const c = lvWant; lvWant = ''; lvSit(c);
}
