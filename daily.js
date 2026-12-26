"use strict";

/* ============================ the match board, one day at a time ============================
   There is one match board. The first one you play each day is the same for
   everybody, and what you Ƶash Out of it is your score for that day. After that
   you may start as many more as you like: those are dealt fresh, and pay just
   the same. At 4 in the morning, Eastern, the day turns over, and whatever is
   still on the board is Ƶashed Out for you at its full worth. Nothing is lost by
   going to bed.

   Two rules make the score fair, and they are the reason this file exists.
   1. The luck is fixed. Each column has its own line of symbols waiting above
      it, worked out from the date, so the same swaps always give the same
      board. Each reel stops when it is tapped, but always at the same place,
      because timing is not the same for everyone.
   2. A score is never taken on trust. What is kept is the SWAPS. The server
      plays them again, through the very functions the board itself plays by, a
      few at a time.

   What it deliberately is not: there is no streak, no reminder, no countdown,
   and nothing anywhere says that you missed a day. */
const DAY_RULES = 3, DAY_KEPT = 70, DAY_OPEN = 8;      // the swaps are kept while the server may still want them
const DAY_KEY = () => SAVE_KEY + '.daily';

let dayGame = null;                              // today's scored board, while it is the one on the table
let dayS = { now: null, past: {}, best: 0 };     // now: { no, v, m, s }   past: day -> [score, swaps, rules]
let dayNote = '';                                // what the 4 o'clock Ƶash Out came to, until it has been read

/* ---------- the luck ---------- */
function dayRng(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  let a = h >>> 0;
  const f = n => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return Math.floor(((t ^ t >>> 14) >>> 0) / 4294967296 * n);
  };
  f.at = v => { if (v !== undefined) a = v | 0; return a; };      // how far along its line it is
  return f;
}
function dayLuck(no) {
  const line = k => dayRng('cozy-daily/' + DAY_RULES + '/' + no + '/' + k), cols = [];
  for (let c = 0; c < COLS; c++) cols.push(line('col' + c));
  return { cols, reel: line('reel'), any: line('any') };
}
const dayLines = () => dayGame.luck.cols.concat(dayGame.luck.reel, dayGame.luck.any);
const dayAny = n => dayGame.luck.any(n);
const daySym = c => (c === undefined ? dayGame.luck.any : dayGame.luck.cols[c])(CFG.SYMS);

/* ---------- a swap, as two letters: which tile, and which way it went ---------- */
const DAY_DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const DAY_RESCUE = '1c';                         // a swap off the right-hand edge, which nobody can make
const dayCode = (a, b) => (a * 4 + DAY_DIR.findIndex(d => colOf(a) + d[0] === colOf(b) && rowOf(a) + d[1] === rowOf(b))).toString(16).padStart(2, '0');
function dayPair(s) {
  const n = parseInt(s, 16), a = n >> 2, d = DAY_DIR[n & 3], c = colOf(a) + (d ? d[0] : 9), r = rowOf(a) + (d ? d[1] : 9);
  return n >= 0 && a < NCELL && c >= 0 && c < COLS && r >= 0 && r < ROWS ? [a, idx(c, r)] : null;
}
const dayMine = no => dayS.past[no] || null;     // that day's score, or none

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
// what the board would put in the wallet this minute
const boardWorth = () => stuck ? walkValue() : cashValue();

/* ---------- laying it out, and playing it ---------- */
function dayClear(no, quiet) {
  dayGame = { no, m: '', n: 0, luck: dayLuck(no), quiet: !!quiet };
  loadout = []; pocket = null; armed = null; stuck = false; gameOver = false;
  covers = new Array(NCELL).fill(0); board = new Array(NCELL).fill(null);
  score = 0; pot = 0; rescues = 0; level = 1; levelFloor = 0; levelReq = levelReqFor(1);
  cascade = 0; sel = null; pivot = null; spin = null; hint = null; nudge = null;
  floaters = []; clearList = []; swapA = swapB = null;
}
function dayDeal(no, quiet) { dayClear(no, quiet); settleLegal(fillFresh); addCovers(CFG.COVERS_START); setPhase('idle'); }
// Every swap and rescue on the scored board is written down as it is made.
function dayWrite(code) {
  dayGame.m += code; dayGame.n++;
  if (dayGame.quiet) return;
  dayS.now = { no: dayGame.no, v: DAY_RULES, m: dayGame.m, s: dayS.now ? dayS.now.s : '' }; daySave();
}
/* The board as it stands, in one line of text: the tiles, the money, and how far
   along its line each column has got. Playing on from here is playing on. */
const dayPack = () => JSON.stringify({ n: dayGame.n, b: board.map(p => p.kind === 'sym' ? p.sym : p.kind), c: covers, t: score, l: level, f: levelFloor, p: pot, r: rescues, k: stuck ? 1 : 0, g: dayLines().map(f => f.at()) });
function dayUnpack(no, text, quiet) {
  let o; try { o = JSON.parse(text); } catch (e) { return false; }
  const whole = x => x >= 0 && x % 1 === 0;
  if (!o || !Array.isArray(o.b) || o.b.length !== NCELL || !Array.isArray(o.c) || o.c.length !== NCELL || !Array.isArray(o.g) || ![o.n, o.t, o.l, o.f, o.p, o.r].every(whole)) return false;
  dayClear(no, quiet); if (o.g.length !== dayLines().length) return false;
  board = o.b.map(v => typeof v === 'number' ? newSym(v) : newSpec(v)); board.forEach(p => { p.sc = 1; });
  covers = o.c.slice(); score = o.t; level = o.l; levelFloor = o.f; levelReq = levelReqFor(level); pot = o.p; rescues = o.r; stuck = !!o.k;
  dayLines().forEach((f, i) => f.at(o.g[i])); dayGame.n = o.n;
  setPhase(stuck ? 'over' : 'idle'); return true;
}
// Play a list of swaps from where the board stands. False if any could not have been made.
function dayRun(m) {
  if (typeof m !== 'string' || m.length % 2) return false;
  const was = dayGame.quiet; dayGame.quiet = true;
  let ok = true;
  for (let i = 0; ok && i < m.length; i += 2) {
    const code = m.slice(i, i + 2);
    if (code === DAY_RESCUE) { if (stuck && canRescue()) { takeRescue(); boardRest(); } else ok = false; continue; }
    const p = dayPair(code);
    if (!p || stuck || phase !== 'idle' || covers[p[0]] || covers[p[1]] || !swapLegal(p[0], p[1], true)) ok = false;
    else { tryMove(p[0], p[1]); boardRest(); }
  }
  dayGame.quiet = was; return ok;
}
/* What the server does: from a day, the board as it was left, and the next few
   swaps, to the board as it stands and what it is worth. */
function dayPlay(no, state, m) {
  if (state) { if (!dayUnpack(no, state, true)) return null; } else dayDeal(no, true);
  return dayRun(m) ? { state: dayPack(), n: dayGame.n, pts: boardWorth() } : null;
}

/* ---------- one board after another ---------- */
function dayStart(no) {
  dayS.now = null; dayDeal(no);
  try { localStorage.removeItem(RUN_KEY); } catch (e) { /* ignore */ }
  closeOver(); syncAbilities(); syncHud();
  say('Today\u2019s board. It is the same for everyone.');
}
// the next board: today's own first, and then as many more as you like
function boardNew() { const no = dayNo(new Date()); if (dayMine(no)) newRun(); else dayStart(no); }
// today's board has been Ƶashed Out or walked away from
function dayEnd(pts) {
  const g = dayGame; dayGame = null; runDay = g.no; dayS.now = null;
  if (g.m) dayBank(g.no, pts, g.m);
  daySave();
  if (typeof netScores === 'function') netScores();
}
// the page was closed with today's board out: put it back
function dayResume() {
  const h = dayS.now; if (!h) return false;
  if (!(h.s && dayUnpack(h.no, h.s) && dayGame.n * 2 <= h.m.length)) dayDeal(h.no);
  const done = dayGame.n * 2, ok = dayRun(h.m.slice(done)); dayGame.m = h.m;
  if (!ok) { dayGame = null; dayS.now = null; daySave(); return false; }
  closeOver(); if (!hasVisibleMove()) offerRescue(); else say('Right where you left it.');
  runSnap(); syncAbilities(); syncHud(); return true;
}
/* 4 in the morning, Eastern. Whatever is on the board is Ƶashed Out at its full
   worth and today's is laid out. Never in the middle of a move. */
function boardTurn(now) {
  const no = dayNo(now || new Date()); if ((dayGame ? dayGame.no : runDay) === no) return false;
  const here = screenNow === 'board';
  if (gameOver) { if (!here) boardNew(); return false; }
  if (phase !== 'idle' && phase !== 'over') { if (here) return false; boardRest(); }
  const paid = boardWorth();
  if (dayGame) dayEnd(paid);
  if (paid > 0) bankEarn(paid);
  pot = 0; boardNew();
  if (paid > 0) { dayNote = 'A new day. Your last board was \u01b5ashed Out for \u01b5' + paid.toLocaleString() + '.'; say(dayNote); }
  return true;
}
// said once on the floor, for somebody who was not looking at the board
function dayTell() {
  if (!dayNote) return; const h = dayEl('houseline');
  h.textContent = dayNote; h.classList.add('on'); dayNote = '';
}
function boardBoot() {
  if (!dayResume() && !runRestore()) boardNew();
  boardTurn();
  if (dayOwed) { bankEarn(dayOwed); dayNote = 'The two match boards are one now. Your daily board was \u01b5ashed Out for \u01b5' + dayOwed.toLocaleString() + '.'; dayOwed = 0; daySave(); }
}

/* ---------- what is kept ---------- */
let dayOwed = 0;                                 // for a board left half way under the old rules
const DAY_OLD_SWAP = 40;
function dayBank(no, pts, m) {
  dayS.past[no] = [pts, m, DAY_RULES];
  dayS.best = Math.max(dayS.best, pts);
  for (const k of Object.keys(dayS.past)) { if (+k <= no - DAY_KEPT) delete dayS.past[k]; else if (+k <= no - DAY_OPEN) dayS.past[k][1] = ''; }
}
function daySave() { try { localStorage.setItem(DAY_KEY(), JSON.stringify(dayS)); } catch (e) { /* ignore */ } }
function dayLoad() {
  let o = null;
  try { o = JSON.parse(localStorage.getItem(DAY_KEY()) || 'null'); } catch (e) { return; }
  if (!o || typeof o !== 'object') return;
  const hex = m => typeof m === 'string' && /^([0-9a-f]{2})*$/.test(m) && m.length <= 40000;
  dayS = { now: null, past: {}, best: 0 };
  if (o.now && o.now.no % 1 === 0 && hex(o.now.m) && o.now.m) {
    if (o.now.v === DAY_RULES) dayS.now = { no: o.now.no, v: DAY_RULES, m: o.now.m, s: typeof o.now.s === 'string' ? o.now.s : '' };
    else dayOwed = o.now.m.length / 2 * DAY_OLD_SWAP;
  }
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

/* ---------- the screen ---------- */
const dayEl = id => document.getElementById(id);
function dayTag() {
  const t = dayEl('daytag'), mine = dayMine(dayNo(new Date()));
  t.textContent = mine ? 'Ƶ' + mine[0].toLocaleString() : 'FREE'; t.classList.toggle('done', !!mine);
}
