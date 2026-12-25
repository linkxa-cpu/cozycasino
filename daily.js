"use strict";

/* ============================ the daily board ============================
   One match board a day, the same for everybody: fifty swaps, one try that
   counts, and then as many more as you like. No upgrades, no covers, no levels
   and nothing at risk. Every game pays its points, like the ordinary board, so
   nobody's evening is wasted on a high score. A place on a board pays nothing.

   Two rules make it fair, and they are the reason this file exists.
   1. The luck is fixed. Each column has its own line of symbols waiting above
      it, worked out from the date, so the same swaps always give the same
      board. Each reel stops when it is tapped, but always at the same place,
      because timing is not the same for everyone.
   2. A score is never taken on trust. What is kept is the SWAPS. Playing them
      again gives the score, here and later on the server, through the very
      functions the board itself plays by.

   What it deliberately is not: there is no streak, no reminder, no countdown
   to the next one, and nothing anywhere says that you missed a day. */
const DAY_SWAPS = 50, DAY_RULES = 2, DAY_REQ = 100, DAY_KEPT = 70;
const DAY_KEY = () => SAVE_KEY + '.daily';

let dayGame = null;                              // the daily board on the table, or null
let dayS = { now: null, past: {}, best: 0 };     // now: { no, v, m }   past: day -> [score, swaps, rules]
let dayHeld = null;                              // the ordinary run, put aside while the daily is out
let dayFun = null;                               // a for-fun game left half way, this visit only

/* ---------- the luck ---------- */
function dayRng(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  let a = h >>> 0;
  return n => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return Math.floor(((t ^ t >>> 14) >>> 0) / 4294967296 * n);
  };
}
function dayLuck(no) {
  const line = k => dayRng('cozy-daily/' + DAY_RULES + '/' + no + '/' + k), cols = [];
  for (let c = 0; c < COLS; c++) cols.push(line('col' + c));
  return { cols, reel: line('reel'), any: line('any') };
}
const dayAny = n => dayGame.luck.any(n);
const daySym = c => (c === undefined ? dayGame.luck.any : dayGame.luck.cols[c])(CFG.SYMS);

/* ---------- a swap, as two letters: which tile, and which way it went ---------- */
const DAY_DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const dayCode = (a, b) => (a * 4 + DAY_DIR.findIndex(d => colOf(a) + d[0] === colOf(b) && rowOf(a) + d[1] === rowOf(b))).toString(16).padStart(2, '0');
function dayPair(s) {
  const n = parseInt(s, 16), a = n >> 2, d = DAY_DIR[n & 3], c = colOf(a) + (d ? d[0] : 9), r = rowOf(a) + (d ? d[1] : 9);
  return n >= 0 && a < NCELL && c >= 0 && c < COLS && r >= 0 && r < ROWS ? [a, idx(c, r)] : null;
}
// today's score, or none; one played by older rules is a different game and does not count as today's
const dayMine = no => { const p = dayS.past[no]; return p && p[2] === DAY_RULES ? p : null; };
const dayLeft = () => DAY_SWAPS - dayGame.n;

/* ---------- the board, one step at a time and without waiting ----------
   What the frame loop does, less the moving pictures. */
function boardStep() {
  if (phase === 'swap') { if (swapRevert) setPhase('idle'); else afterSwap(); }
  else if (phase === 'clear') { for (const e of clearList) board[e.i] = null; clearList = []; applyGravity(); }
  else if (phase === 'fall') {
    for (const p of board) if (p) { p.dy = 0; p.vy = 0; }
    if (!autoStack()) { cascade++; stepResolve(false); }
  } else if (phase === 'banner') {
    cascade = 0;
    if (hasUp('spin') && !levelSpun) { levelSpun = true; beginSpin('Level ' + level + ' \u2014 tap each reel to stop it.'); }
    else endChain();
  } else if (phase === 'spin') {
    for (let c = 0; c < COLS; c++) { if (spin.cols[c].spinning) stopReel(c); if (spin.cols[c].snapping) finishReel(c); }
    spinDone();
  }
}
function boardRest() {
  const was = muted; muted = true;               // a whole cascade at once would be a bang
  try { for (let n = 0; n < 6000 && phase !== 'idle' && phase !== 'over'; n++) boardStep(); } finally { muted = was; }
  floaters = [];
}

/* ---------- laying it out, and playing it ---------- */
function dayDeal(no, fun) {
  dayGame = { no, fun: !!fun, m: '', n: 0, luck: dayLuck(no), quiet: false };
  loadout = []; pocket = null; armed = null; stuck = false; gameOver = false;
  covers = new Array(NCELL).fill(0); board = new Array(NCELL).fill(null);
  score = 0; pot = 0; rescues = 0; level = 1; levelFloor = 0; levelReq = DAY_REQ;
  cascade = 0; sel = null; pivot = null; spin = null; hint = null; nudge = null;
  floaters = []; clearList = []; swapA = swapB = null;
  settleLegal(fillFresh);
  setPhase('idle');
}
// what a finished game came to goes in the wallet, once
const dayPay = n => bankEarn(n);
// Every swap on the daily board comes through here. False refuses it.
function daySwap(a, b, legal) {
  if (dayLeft() <= 0) return false;
  if (!legal) return true;                       // it springs back, and costs nothing
  dayGame.m += dayCode(a, b); dayGame.n++;
  if (!dayGame.quiet) {
    if (dayGame.fun) dayFun = { no: dayGame.no, m: dayGame.m };
    else { dayS.now = { no: dayGame.no, v: DAY_RULES, m: dayGame.m }; daySave(); }
    syncHud();
  }
  return true;
}
/* Play a list of swaps from the start. The score, or null if any of them could
   not have been made. This is the whole of what the server has to do. */
function dayReplay(no, m, fun) {
  dayDeal(no, fun);
  if (typeof m !== 'string' || m.length % 2 || m.length > DAY_SWAPS * 2) return null;
  dayGame.quiet = true;
  let ok = true;
  for (let i = 0; ok && i < m.length; i += 2) {
    const p = dayPair(m.slice(i, i + 2));
    if (!p || !swapLegal(p[0], p[1], true)) { ok = false; break; }
    tryMove(p[0], p[1]); boardRest();
  }
  dayGame.quiet = false;
  return ok ? score : null;
}
// the board has come to rest: over, or carry on
function dayRest() {
  sel = null; pivot = null; cascade = 0;
  if (dayLeft() <= 0) { dayDone(); return; }
  if (!hasVisibleMove()) {
    if (!settleLegal(scramble)) settleLegal(fillFresh);
    say('No moves were left, so the board was shuffled. It cost you nothing.');
  }
  setPhase('idle'); syncHud();
}
function dayDone() {
  setPhase('over'); syncHud();
  if (dayGame.quiet) return;
  if (dayGame.fun) dayFun = null;
  else { dayBank(dayGame.no, score, dayGame.m); dayS.now = null; daySave(); }
  dayPay(score);
  if (typeof netScores === 'function') { netScores(); netPush(); }
  SFX.level(); dayCard();
}

/* ---------- what is kept ---------- */
function dayBank(no, pts, m) {
  dayS.past[no] = [pts, m, DAY_RULES];
  dayS.best = Math.max(dayS.best, pts);
  for (const k of Object.keys(dayS.past)) if (+k <= no - DAY_KEPT) delete dayS.past[k];
}
function daySave() { try { localStorage.setItem(DAY_KEY(), JSON.stringify(dayS)); } catch (e) { /* ignore */ } }
function dayLoad() {
  let o = null;
  try { o = JSON.parse(localStorage.getItem(DAY_KEY()) || 'null'); } catch (e) { return; }
  if (!o || typeof o !== 'object') return;
  const hex = m => typeof m === 'string' && /^([0-9a-f]{2})*$/.test(m) && m.length <= DAY_SWAPS * 2;
  dayS = { now: null, past: {}, best: 0 };
  if (o.now && o.now.no % 1 === 0 && o.now.v === DAY_RULES && hex(o.now.m)) dayS.now = { no: o.now.no, v: o.now.v, m: o.now.m };
  for (const k in o.past || {}) { const p = o.past[k]; if (+k > 0 && Array.isArray(p) && p[0] >= 0 && p[0] % 1 === 0 && hex(p[1])) { dayS.past[k] = [p[0], p[1], p[2] | 0]; dayS.best = Math.max(dayS.best, p[0]); } }
  if (o.best > dayS.best && o.best % 1 === 0) dayS.best = o.best;
}
const dayDate = no => new Date(no * 864e5);      // read in UTC, which is how a day number is made
const daySay = (no, how) => dayDate(no).toLocaleDateString('en-US', Object.assign({ timeZone: 'UTC' }, how));
// every day played, added together; weeks start on Monday
function dayTotals(no) {
  const mon = no - (no + 3) % 7, d = dayDate(no), first = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) / 864e5;
  const add = from => { let n = 0, pts = 0; for (const k in dayS.past) if (+k >= from && +k <= no) { n++; pts += dayS.past[k][0]; } return { n, pts }; };
  return { week: add(mon), month: add(first) };
}

/* ---------- coming and going ---------- */
function dayOpen() {
  const no = dayNo(new Date());
  if (!dayGame) {                                // put the ordinary run away, at rest
    boardRest();
    dayHeld = { run: runPack(), pocket, spent: abilitySpent.slice(), spun: levelSpun };
    closeOver();
  }
  // one left unfinished on an earlier day counts for that day, as far as it got
  if (dayS.now && dayS.now.no !== no) {
    const was = dayS.now, pts = dayReplay(was.no, was.m);
    const ok = pts !== null && was.m;
    if (ok) dayBank(was.no, pts, was.m);
    dayS.now = null; daySave();
    if (ok) dayPay(pts);
  }
  const done = dayMine(no);
  if (done && dayFun && dayFun.no === no) { if (dayReplay(no, dayFun.m, true) === null) dayDeal(no, true); }
  else if (done) { if (dayReplay(no, done[1]) === null) dayDeal(no); score = done[0]; dayGame.n = DAY_SWAPS; setPhase('over'); }
  else if (!dayS.now || dayReplay(no, dayS.now.m) === null) { dayS.now = null; dayDeal(no); }
  // closed on the very last swap: it finished while you were away
  if (phase === 'over' && !done) dayDone();
  dayLook(true);
  if (phase === 'over') dayCard();
  else say(dayGame.n ? 'Right where you left it.' : dayGame.fun ? 'The same board again. It pays again too.' : 'The same board for everyone today. Your first try counts.');
  syncAbilities(); syncHud();
}
function dayLeave() {
  if (!dayGame) return;
  dayGame = null; dayLook(false);
  const h = dayHeld; dayHeld = null;
  floaters = []; nudge = null;
  if (!h || !runRestore(h.run)) newRun();
  else { pocket = h.pocket; abilitySpent = h.spent; levelSpun = h.spun; syncAbilities(); }
}
function dayAgain() { dayFun = null; dayDeal(dayGame.no, true); dayLook(true); syncHud(); say('The same board again. It pays again too.'); }

/* ---------- the screen ---------- */
const dayEl = id => document.getElementById(id);
function dayLook(on) { dayEl('boardScreen').classList.toggle('daily', on); dayEl('dayend').classList.remove('on'); }
function dayHud() {
  const left = dayLeft(), mine = dayMine(dayGame.no);
  dayEl('lvl').textContent = daySay(dayGame.no, { month: 'short', day: 'numeric' }).toUpperCase();
  dayEl('score').textContent = 'Ƶ' + score.toLocaleString();
  dayEl('mk').innerHTML = '<b>' + left + '</b> ' + (left === 1 ? 'swap' : 'swaps');
  dayEl('fill').style.width = left / DAY_SWAPS * 100 + '%';
  dayEl('prog').textContent = dayGame.fun ? 'Another go' : 'This one counts';
  dayEl('cov').textContent = mine ? 'Today: ' + mine[0].toLocaleString() : dayS.best ? 'Your best: ' + dayS.best.toLocaleString() : 'Pays what you win';
}
function dayCard() {
  const no = dayGame.no, mine = dayMine(no), T = dayTotals(no), n = x => x.toLocaleString();
  dayEl('dayt').textContent = n(score) + ' POINTS';
  dayEl('dayp').textContent = dayGame.fun
    ? 'Ƶ' + n(score) + ' is in your wallet. Your score for today is still ' + n(mine[0]) + '.'
    : 'Your score for ' + daySay(no, { weekday: 'long', month: 'long', day: 'numeric' }) + ', and Ƶ' + n(mine[0]) + ' is in your wallet.' + (T.month.n > 1 && mine[0] >= dayS.best ? ' Your best yet!' : '');
  const row = (name, t) => '<tr><td>' + name + '</td><td>' + t.n + (t.n === 1 ? ' day' : ' days') + '</td><td>' + n(t.pts) + '</td></tr>';
  dayEl('daytab').innerHTML = row('This week', T.week) + row('This month', T.month);
  dayEl('dayend').classList.add('on');
}
function dayTag() {
  const t = dayEl('daytag'), mine = dayMine(dayNo(new Date()));
  t.textContent = mine ? mine[0].toLocaleString() : 'FREE'; t.classList.toggle('done', !!mine);
}
dayEl('dayfun').addEventListener('click', () => { initAudio(); if (dayGame) dayAgain(); });
dayEl('dayboard').addEventListener('click', () => { initAudio(); showScreen('scores'); });
dayEl('dayfloor').addEventListener('click', () => { initAudio(); showScreen('floor'); });
