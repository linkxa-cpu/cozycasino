"use strict";

/* ============================ accounts and scoreboards ============================
   All of it is optional, and all of it is allowed to fail. The casino is kept on
   the phone first and always; an account is a second copy of it that other
   devices can open, and a name on the scoreboards. With no signal, or no
   server, nothing here does anything and nothing else notices.

   The password never leaves the browser. It is scrambled here, slowly, with the
   username mixed in, and what is sent is the result. */
const NET_ON = /^(casino\.linkxa\.net|localhost|127\.0\.0\.1)$/.test(location.hostname || '');
const NET_KEY = 'cozynet', NET_EVERY = 45000;
let net = null;                                  // { name, rev, sum, icon, sent } when signed in
let netLast = '', netBusy = false, netGone = false, netNote = '', netView = '', netCode = '';
let scKind = 'day', scDay = 0, scAsk = 0;

const SC_FIRST = 20811;                         // 24 December 2026, the first daily board there was
const netEl = id => document.getElementById(id);
const netKeep = () => { if (typeof hcSync === 'function' && !!hc !== !!net) setTimeout(hcSync, 0); try { if (net) localStorage.setItem(NET_KEY, JSON.stringify(net)); else localStorage.removeItem(NET_KEY); } catch (e) { /* ignore */ } };
async function netCall(method, path, body, last) {
  let r, o = null;
  try {
    const text = body === undefined ? undefined : JSON.stringify(body);
    // a page on its way out may still send a small parcel
    r = await fetch('/api/' + path, { method, credentials: 'same-origin', headers: text ? { 'content-type': 'application/json' } : {}, body: text, keepalive: !!last && !!text && text.length < 6e4 });
    o = await r.json();
  } catch (e) { throw { status: 0, say: 'No connection just now. Your casino is safe on this device.' }; }
  if (!r.ok) throw { status: r.status, say: o && o.say || 'The server had a problem. Try again in a minute.', theirs: o && o.theirs };
  return o;
}
const netName = s => String(s).trim().replace(/\s+/g, ' ');
async function netScramble(name, pass) {
  const e = new TextEncoder(), k = await crypto.subtle.importKey('raw', e.encode(pass), 'PBKDF2', false, ['deriveBits']);
  const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', iterations: 310000, salt: e.encode('cozycasino/1/' + netName(name).toLowerCase()) }, k, 256);
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}

/* ---------- one casino, on every device ---------- */
// has anything a person would mind losing changed? A new day or the last cabinet opened is not that
function netSum(o) {
  const s = moveSay(o); let d = '', t = {};
  try { const x = JSON.parse(o['slotmatch.save.v4.daily']); d = (x.now && x.now.m ? x.now.no + x.now.m : '') + '/' + Object.keys(x.past).length; } catch (e) { /* ignore */ }
  try { t = JSON.parse(o['slotmatch.theme']).owned || {}; } catch (e) { /* ignore */ }
  return [Math.round(s.earned), Math.round(s.wallet), s.looks, s.ups, s.icons, (t.palette || []).length, d].join('|');
}
function netOut(say) { net = null; netKeep(); netNote = say || ''; pplBar(); netShow(); }
// whichever of the two screens that show the account is up
function netShow() { if (helloOn) helloBuild(); if (screenNow === 'scores') scBuild(); else if (screenNow === 'people' && pplView !== 'make') pplBuild(); }
function netTrouble(e) {
  if (e.status === 401) netOut('You have been signed out on this device. Your casino is still here.');
  else if (e.status === 403) netOut(e.say);
}
// take the account's casino instead of the one here
function netTake(theirs) {
  try { localStorage.setItem(MOVE_IN, JSON.stringify(theirs.data)); } catch (e) { return; }
  net.rev = theirs.rev; net.sum = netSum(theirs.data); netKeep(); netGone = true; location.reload();
}
let netAt = -1e9;
// moving about the casino is a good moment to save, but not every few seconds
function netSoon() { if (net && performance.now() - netAt > 10000) netPush(); }
async function netPush(last, instead) {
  if (!net || netBusy || netGone) return;
  netScores();
  moveSave(); const all = moveAll(), text = JSON.stringify(all);
  if (text === netLast && !instead) return;
  if (netEl('movein').classList.contains('on')) return;            // a choice is waiting to be made
  netBusy = true; netAt = performance.now();
  try {
    const r = await netCall('POST', 'save', { rev: net.rev, data: all, instead: !!instead }, last);
    if (net) { net.rev = r.rev; net.sum = netSum(all); netLast = text; netKeep(); }
  } catch (e) {
    if (e.status === 409 && e.theirs && net) { if (e.theirs.data) netMeet(e.theirs, all); else { net.rev = e.theirs.rev; netKeep(); } } else netTrouble(e);
  } finally { netBusy = false; }
}
// the account has moved on since this device last looked
function netMeet(theirs, mine) {
  const sum = netSum(mine);
  if (sum === netSum(theirs.data)) { net.rev = theirs.rev; net.sum = sum; netKeep(); return; }
  // the other device was only opened, not played: nothing there to lose, so this one carries on
  if (netSum(theirs.data) === net.sum) { net.rev = theirs.rev; netKeep(); setTimeout(netPush, 0); return; }
  if (sum === net.sum || moveEmpty(moveSay(mine))) { netTake(theirs); return; }
  const when = theirs.at ? new Date(theirs.at).toLocaleString('en-US', { weekday: 'long', hour: 'numeric', minute: '2-digit' }) : '';
  moveAsk({ head: 'Two casinos', why: 'This device and your account have both been played. Keep one of them.' + (when ? ' Your account was last saved ' + when + '.' : ''),
    a: moveSay(mine), h: moveSay(theirs.data), cols: ['This device', 'Account'], yes: 'Keep this device\u2019s', no: 'Keep the account\u2019s',
    onYes: async () => { net.rev = theirs.rev; netKeep(); moveShut(); await netPush(false, true); },
    onNo: async () => { try { await netCall('POST', 'spare', { data: mine }); } catch (e) { if (e.status !== 0) netTrouble(e); if (!net || e.status === 0) { moveShut(); return; } } netTake(theirs); } });
}
async function netLook() {
  if (!net || netBusy || netGone || netEl('movein').classList.contains('on')) return;
  try {
    const m = await netCall('GET', 'me'); if (!net) return;
    if (m.rev > net.rev) { const t = await netCall('GET', 'save'); moveSave(); if (net && t.data) netMeet(t, moveAll()); }
    else { if (m.rev < net.rev) { net.rev = m.rev; netKeep(); } await netPush(); }
    netScores(); netIcon();
  } catch (e) { netTrouble(e); }
}
/* The day's board goes to the server as it is played, a few swaps at a time, and
   is played again there. So a board that nobody comes back to is still on the
   scoreboard after 4 in the morning, as far as it got. */
const NET_SWAPS = 40;
let netDaily = false;
async function netDay(no, m, end) {
  if (net.at.no !== no) net.at = { no, n: 0 };
  let n = Math.min(net.at.n, m.length / 2), again = false;
  for (let k = 0; k < 600 && net; k++) {
    if (n * 2 >= m.length && !end) return;
    const part = m.slice(n * 2, (n + NET_SWAPS) * 2), last = !!end && (n + NET_SWAPS) * 2 >= m.length; let r;
    try { r = await netCall('POST', 'score', { day: no, v: DAY_RULES, from: n, m: part, end: last, anew: again && n === 0 }); }
    catch (e) { if (e.status === 400 && n > 0 && !again && net) { again = true; n = 0; continue; } throw e; }      // another device had begun it differently
    if (!net) return; if (r.done) return;
    if (r.n !== n + part.length / 2 && !again && r.n * 2 > m.length) { again = true; n = 0; continue; }
    n = r.n; net.at = { no, n }; netKeep();
  }
}
async function netScores() {
  if (!net || netDaily || netGone) return; const no = dayNo(new Date()); netDaily = true;
  try {
    for (const k of Object.keys(dayS.past)) {
      const p = dayS.past[k]; if (net.sent[k] || +k < no - 6 || !p[1]) continue;
      try { if (p[2] === DAY_RULES) await netDay(+k, p[1], true); else await netCall('POST', 'score', { day: +k, m: p[1] }); if (!net) return; net.sent[k] = 1; }
      catch (e) { if (e.status === 400 && net) net.sent[k] = 2; else { netTrouble(e); return; } }
      for (const d of Object.keys(net.sent)) if (+d < no - 9) delete net.sent[d];
      netKeep(); if (screenNow === 'scores') scLoad();
    }
    if (dayS.now && !net.sent[dayS.now.no]) try { await netDay(dayS.now.no, dayS.now.m, false); } catch (e) { if (e.status !== 400) netTrouble(e); }
  } finally { netDaily = false; }
}
async function netIcon() {
  if (!net) return; const me = pplMe(), s = JSON.stringify(me ? Object.assign({}, me, { name: '' }) : null);
  if (s === net.icon) return;
  try { await netCall('POST', 'icon', { icon: JSON.parse(s) }); if (net) { net.icon = s; netKeep(); } } catch (e) { netTrouble(e); }
}

/* ---------- signing in and out ---------- */
async function netEnter(kind, name, pass, code) {
  const n = netName(name), me = pplMe();
  if (kind !== 'in' && pass.length < 8) throw { say: 'Use a password of 8 characters or more.' };
  if (!n || !pass) throw { say: 'Fill in both boxes.' };
  const auth = await netScramble(n, pass);
  const r = await netCall('POST', kind, kind === 'join' ? { name: n, auth, icon: me ? Object.assign({}, me, { name: '' }) : null } : kind === 'recover' ? { name: n, auth, code } : { name: n, auth });
  net = { name: r.name, rev: 0, sum: '', icon: '', sent: {}, at: {} }; netNote = ''; netLast = ''; netCode = r.code || ''; netView = '';
  if (r.rev > 0) {
    const t = await netCall('GET', 'save'); moveSave(); const mine = moveAll(), same = netSum(mine) === netSum(t.data);
    if (netCode) { try { sessionStorage.setItem('cozycode', netCode); } catch (e) { /* ignore */ } }      // it must outlive the reload
    if (same) net.rev = t.rev; else { netKeep(); netMeet(t, mine); }
  }
  netKeep(); if (netGone) return;
  await netPush(); netScores(); netIcon();
  if (lvWant && !netCode) setTimeout(lvWanted, 0);
}
async function netLeave() {
  await netPush(); if (!net) return;
  // never empty a device before its casino is somewhere else
  moveSave(); if (JSON.stringify(moveAll()) !== netLast) throw { say: 'Your casino could not be saved to your account just now, so you are still signed in. Try again when you have a connection.' };
  await netCall('POST', 'out', {});
  netGone = true; net = null; netKeep(); try { localStorage.setItem(MOVE_OUT, '1'); } catch (e) { /* ignore */ }
  location.reload();
}

/* ---------- the screen ---------- */
function scNode(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
function scBtn(text, f, cls) { const b = scNode('button', cls || 'tbtn', text); b.addEventListener('click', () => { initAudio(); f(b); }); return b; }
function scForm(host, title, text, fields, go, f, foot) {
  const box = scNode('form', 'netbox'), err = scNode('p', 'neterr'), b = scNode('button', 'main', go); err.setAttribute('role', 'alert'); b.type = 'submit';
  if (title) box.append(scNode('h3', '', title)); if (text) box.append(scNode('p', '', text));
  for (const [id, label, type, auto, max] of fields) {
    const l = scNode('label', '', label), i = scNode('input'); i.id = id; i.name = id; i.type = type; i.autocomplete = auto; i.maxLength = max || 100; i.required = true;
    if (type === 'text') { i.autocapitalize = 'off'; i.spellcheck = false; } l.append(i); box.append(l);
    if (type === 'password') { const s = scNode('button', 'netshow', 'Show'); s.type = 'button'; s.addEventListener('click', () => { const on = i.type === 'password'; i.type = on ? 'text' : 'password'; s.textContent = on ? 'Hide' : 'Show'; }); l.append(s); }
  }
  box.append(err, b); if (foot) box.append(...foot);
  box.addEventListener('submit', async ev => {
    ev.preventDefault(); initAudio(); if (b.disabled) return; b.disabled = true; b.textContent = 'One moment\u2026'; err.textContent = '';
    try { await f(id => box.querySelector('#' + id).value); if (!netGone) { pplBar(); netShow(); } }
    catch (e) { err.textContent = e && e.say || 'Something went wrong. Try again.'; SFX.refuse(); }
    b.disabled = false; b.textContent = go;
  });
  host.append(box); return box;
}
const NAME = ['netname', 'Username', 'text', 'username', 14], PASS = ['netpass', 'Password', 'password', 'current-password'], NEWP = ['netpass', 'Password, 8 or more characters', 'password', 'new-password'];
// shown once, and only here
function netCodeBox(host) {
  const box = scNode('div', 'netbox'); box.append(scNode('h3', '', 'WRITE THIS DOWN'), scNode('p', '', 'This recovery code is the only way back in if you forget your password. It will not be shown again.'));
  const c = scNode('p', 'netcode', netCode), note = scNode('p', 'neterr');
  box.append(c, note, scBtn('Copy it', async b => { try { await navigator.clipboard.writeText('Cozy Casino recovery code for ' + (net ? net.name : '') + ': ' + netCode); b.textContent = 'Copied'; } catch (e) { note.textContent = 'This browser would not copy it. Write it down instead.'; } }),
    scBtn('I have it', () => { netCode = ''; try { sessionStorage.removeItem('cozycode'); } catch (e) { /* ignore */ } netShow(); lvWanted(); }, 'main')); host.append(box);
}
function scBuild() {
  const host = netEl('scoresbody'); if (!host) return; host.innerHTML = '';
  if (!NET_ON) { scLocal(host); return; }
  if (netCode) { netCodeBox(host); return; }
  if (!net) { scDoor(host); return; }
  const tabs = scNode('div', 'sctabs'); tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'Which scoreboard');
  for (const [k, w] of [['day', 'Day'], ['week', 'Week'], ['month', 'Month'], ['jack', 'Jackpots']]) { const b = scBtn(w, () => { scKind = k; scDay = dayNo(new Date()); SFX.swap(); scBuild(); }, ''); b.setAttribute('aria-pressed', String(scKind === k)); tabs.append(b); }
  if (scKind === 'jack') { const l = scNode('div'); l.id = 'sclist'; host.append(tabs, l); scJack(); return; }
  const nav = scNode('div', 'scnav'), prev = scBtn('\u2039', () => scGo(-1), 'side'), next = scBtn('\u203a', () => scGo(1), 'side'); prev.setAttribute('aria-label', 'Earlier'); next.setAttribute('aria-label', 'Later'); next.id = 'scnext'; prev.id = 'scprev';
  const h = scNode('b'); h.id = 'sctitle'; nav.append(prev, h, next);
  const list = scNode('div'); list.id = 'sclist'; list.setAttribute('aria-live', 'polite');
  host.append(tabs, nav, list); host.append(scBtn('Your account', () => showScreen('people'))); scLoad();
}
// the last ten jackpots, newest first
function scJack() {
  const list = netEl('sclist'); if (!list || scKind !== 'jack') return; const L = jackpot ? jackpot.last : [];
  list.replaceChildren(scNode('p', 'scsay', (jackpot ? 'The jackpot is at Ƶ' + jackpot.n.toLocaleString() + ' now.' : 'Finding the jackpot\u2026') + (jackpot && !L.length ? ' Nobody has won it yet.' : '')), ...L.map(x => {
    const row = scNode('div', 'scrow' + (hc && x.u === hc.you ? ' me' : '')), who = scNode('span', 'scwho');
    who.append(scNode('b', '', x.name), scNode('i', '', new Date(x.at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })));
    row.append(scFace(x), who, scNode('span', 'scpts', 'Ƶ' + x.win.toLocaleString())); return row;
  }));
}
const scWeek = d => d - (d + 3) % 7;
function scGo(by) {
  const now = dayNo(new Date()); let d = scDay;
  if (scKind === 'day') d += by; else if (scKind === 'week') d = scWeek(d) + by * 7;
  else { const t = dayDate(d); d = Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + by, 1) / 864e5; }
  scDay = Math.min(now, Math.max(SC_FIRST, d)); SFX.tick(); scLoad();
}
async function scLoad() {
  const now = dayNo(new Date()), list = netEl('sclist'), ask = ++scAsk; if (!list || !net) return; if (!scDay || scDay > now) scDay = now;
  const cur = scKind === 'day' ? scDay === now : scKind === 'week' ? scWeek(scDay) === scWeek(now) : daySay(scDay, { month: 'long', year: 'numeric' }) === daySay(now, { month: 'long', year: 'numeric' });
  netEl('sctitle').textContent = scKind === 'day' ? (cur ? 'Today' : scDay === now - 1 ? 'Yesterday' : daySay(scDay, { weekday: 'short', month: 'short', day: 'numeric' }))
    : scKind === 'week' ? (cur ? 'This week' : 'Week of ' + daySay(scWeek(scDay), { month: 'short', day: 'numeric' })) : daySay(scDay, { month: 'long', year: 'numeric' });
  netEl('scnext').disabled = cur; netEl('scprev').disabled = (scKind === 'day' ? scDay : scKind === 'week' ? scWeek(scDay) : Date.UTC(dayDate(scDay).getUTCFullYear(), dayDate(scDay).getUTCMonth(), 1) / 864e5) <= SC_FIRST;
  let r; try { r = await netCall('GET', 'board?kind=' + scKind + '&day=' + scDay + '&now=' + now); } catch (e) { if (ask !== scAsk) return; netTrouble(e); if (netEl('sclist')) netEl('sclist').replaceChildren(scNode('p', 'scsay', e.say)); return; }
  if (ask !== scAsk || !netEl('sclist')) return;
  if (r.wait) {
    list.replaceChildren(scNode('p', 'scsay', r.players === 0 ? 'Nobody has finished today\u2019s board yet.' : (r.players === 1 ? 'One person has' : r.players + ' people have') + ' finished today\u2019s board. Their scores show once yours is in.'), scBtn('Play today\u2019s board', () => showScreen('board'), 'main')); return;
  }
  if (!r.rows.length) { list.replaceChildren(scNode('p', 'scsay', 'Nobody played then.')); return; }
  list.replaceChildren(...r.rows.map(x => {
    const row = scNode('div', 'scrow' + (x.me ? ' me' : '')), who = scNode('span', 'scwho'), nm = scNode('b', '', x.name); who.append(nm);
    if (scKind !== 'day') who.append(scNode('i', '', x.days + (x.days === 1 ? ' day' : ' days')));
    row.append(scNode('span', 'scplace', String(x.place)), scFace(x), who, scNode('span', 'scpts', x.pts.toLocaleString())); return row;
  }));
}
// drawn here from a short recipe: nobody can post a picture. Their outfits show, owned here or not
function scFace(x) {
  let c = null; if (x.icon) try { avShowAll = true; c = pplCanvas(avClean(x.icon), 46); } catch (e) { c = null; } finally { avShowAll = false; }
  if (!c) c = scNode('span', 'scface', x.name[0].toUpperCase()); c.setAttribute('aria-hidden', 'true'); return c;
}
function scDoor(host, hello) {
  if (netNote && !hello) host.append(scNode('p', 'scsay', netNote));
  if (netView === 'in') scForm(host, 'SIGN IN', '', [NAME, PASS], 'Sign in', v => netEnter('in', v('netname'), v('netpass')), [scBtn('Make an account instead', () => { netView = ''; netShow(); }), scBtn('I forgot my password', () => { netView = 'recover'; netShow(); })]);
  else if (netView === 'recover') scForm(host, 'FORGOT YOUR PASSWORD', 'Use the recovery code you wrote down, and pick a new password.', [NAME, ['netrec', 'Recovery code', 'text', 'off', 30], NEWP], 'Set new password', v => netEnter('recover', v('netname'), v('netpass'), v('netrec')), [scBtn('Back', () => { netView = 'in'; netShow(); })]);
  else if (hello) scForm(host, '', 'Everyone can see your username, icon and daily scores.', [NAME, NEWP], 'Make my account', v => netEnter('join', v('netname'), v('netpass')), [scBtn('I have an account', () => { netView = 'in'; netShow(); })]);
  else scForm(host, 'MAKE AN ACCOUNT', 'It is free, with no email. Your casino comes with you to every device you sign in on. Everyone can see your username, icon and daily scores.', [NAME, NEWP], 'Make an account', v => netEnter('join', v('netname'), v('netpass')), [scBtn('I have an account', () => { netView = 'in'; netShow(); })]);
}
function scAccount(host) {
  const box = scNode('div', 'netbox netacc');
  if (netView === 'password') { scForm(host, 'CHANGE PASSWORD', '', [['netold', 'Password now', 'password', 'current-password'], NEWP], 'Change it', async v => { if (v('netpass').length < 8) throw { say: 'Use a password of 8 characters or more.' }; await netCall('POST', 'password', { old: await netScramble(net.name, v('netold')), auth: await netScramble(net.name, v('netpass')) }); netView = ''; }, [scBtn('Back', () => { netView = ''; netShow(); })]); return; }
  if (netView === 'delete') { scForm(host, 'DELETE ACCOUNT', 'This removes your username, your scores and the saved copy of your casino, for good. The casino on this device stays.', [PASS], 'Delete it for good', async v => { await netCall('POST', 'delete', { auth: await netScramble(net.name, v('netpass')) }); netView = ''; netOut('Your account is gone. Your casino is still on this device.'); }, [scBtn('Keep my account', () => { netView = ''; netShow(); })]); return; }
  const err = scNode('p', 'neterr'); err.setAttribute('role', 'alert');
  if (netView === 'more') box.append(scNode('h3', '', 'YOUR ACCOUNT'), scBtn('Change password', () => { netView = 'password'; netShow(); }), scBtn('Delete account', () => { netView = 'delete'; netShow(); }), scBtn('Back', () => { netView = ''; netShow(); }));
  else {
    const row = scNode('div', 'pplrow');
    row.append(scBtn('Sign out', async b => { b.disabled = true; try { await netLeave(); } catch (e) { err.textContent = e.say; b.disabled = false; } }), scBtn('Account', () => { netView = 'more'; netShow(); }));
    box.append(scNode('b', 'pplname', net.name), scNode('p', '', 'Signed in. Your casino saves as you play.'), err, row);
  }
  host.append(box);
}
// a copy of the game with no server behind it: your own scores, and where the rest are
function scLocal(host) {
  const no = dayNo(new Date()), T = dayTotals(no), m = dayMine(no), box = scNode('div', 'netbox'), row = (a, b) => { const p = scNode('div', 'scrow'); p.append(scNode('span', 'scwho', a), scNode('span', 'scpts', b)); return p; };
  box.append(scNode('h3', '', 'YOUR SCORES'), row('Today', m ? m[0].toLocaleString() : '\u2013'), row('This week', T.week.pts.toLocaleString()), row('This month', T.month.pts.toLocaleString()), scNode('p', '', 'Scoreboards with everyone else are at casino.linkxa.net.')); host.append(box);
}
/* ---------- hello ----------
   Somebody new is asked once. If they would rather not, it does not come up by
   itself again: there is a line above the wallet on the floor instead. */
const HELLO_KEY = 'cozyhello';
let helloOn = false;
function helloOpen(why) {
  if (!NET_ON || (net && !netCode)) return; helloOn = true; netView = ''; netEl('hellowhy').textContent = why || 'Make a free account to keep your \u01b5 and play with other people. No email.';
  helloBuild(); netEl('hello').classList.add('on'); netEl('hello').scrollTop = 0;
}
function helloShut() { if (netCode) return; helloOn = false; netView = ''; netEl('hello').classList.remove('on'); netEl('hellobody').innerHTML = ''; helloSeen(); }
function helloSeen() { try { localStorage.setItem(HELLO_KEY, '1'); } catch (e) { /* ignore */ } }
function helloBuild() {
  if (net && !netCode) { helloShut(); return; }
  const host = netEl('hellobody'); host.innerHTML = ''; netEl('hellono').hidden = netEl('hellowhy').hidden = !!netCode;
  if (netCode) netCodeBox(host); else scDoor(host, true);
}
function helloStart() {
  netEl('hellono').addEventListener('click', () => { initAudio(); lvWant = ''; helloShut(); }); netEl('guestb').addEventListener('click', () => { initAudio(); helloOpen(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && helloOn && !netEl('movein').classList.contains('on')) helloShut(); });
  let seen = true; try { seen = !!localStorage.getItem(HELLO_KEY); } catch (e) { /* a browser that keeps nothing would ask every time */ }
  if (net) helloSeen(); else if (!seen && !netEl('movein').classList.contains('on')) helloOpen();
}
function scOpen() { scDay = dayNo(new Date()); scBuild(); }

function netStart() {
  if (!NET_ON) return;
  try { const o = JSON.parse(localStorage.getItem(NET_KEY) || 'null'); if (o && typeof o.name === 'string' && o.rev >= 0) net = { name: o.name, rev: o.rev | 0, sum: String(o.sum || ''), icon: String(o.icon || ''), sent: o.sent && typeof o.sent === 'object' ? o.sent : {}, at: o.at && o.at.n >= 0 ? o.at : {} }; } catch (e) { /* ignore */ }
  try { netCode = sessionStorage.getItem('cozycode') || ''; } catch (e) { /* ignore */ }
  pplBar();
  if (netCode && net) showScreen('scores');
  helloStart();
  netLook();
  setInterval(() => { if (!document.hidden) netPush(); }, NET_EVERY);
  document.addEventListener('visibilitychange', () => { if (document.hidden) netPush(true); else netLook(); });
}
