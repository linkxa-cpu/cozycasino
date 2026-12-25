"use strict";

/* ============================ hud ============================ */
function syncHud() {
  if (dayGame) { if (!dayGame.quiet) dayHud(); return; }
  const prog = Math.max(0, score - levelFloor);
  document.getElementById('lvl').textContent = 'LEVEL ' + level;
  // One dollar figure on the board, and it is the one at risk. The level target
  // is a bar, deliberately a different KIND of thing, so the two can never be
  // read as the same number doing two jobs.
  document.getElementById('score').textContent = 'Ƶ' + pot.toLocaleString();
  document.getElementById('mk').innerHTML = '&times; <b>' + potMult(level).toFixed(2) + '</b>';
  document.getElementById('prog').textContent = 'Ƶ' + Math.min(prog, levelReq).toLocaleString() + ' / Ƶ' + levelReq.toLocaleString() + ' to clear';
  // the figure moved to the button, which is far harder to miss; this line
  // would only be saying it twice
  // The share a dead board hands back falls as you climb, so it is stated
  // here, continuously, beside the cash-out figure -- not sprung on you in
  // the box that tells you the run is over.
  document.getElementById('cov').textContent =
    'covers ' + coverCount() + '/' + CFG.COVER_CAP +
    ' \u00b7 dead board keeps ' + Math.round(upDeathKeep(level) * 100) + '%';
  document.getElementById('fill').style.width = Math.min(100, prog / levelReq * 100) + '%';
  const cs = document.getElementById('cashb');
  // closed on a dead board: the consolation is the only way out there
  if (cs) {
    const live = pot > 0 && !gameOver && !stuck;
    cs.disabled = !live;
    // The figure on the button is what the level-end card used to spell out,
    // except it is now true continuously instead of once a level.
    cs.textContent = live ? 'Ƶash Out Ƶ' + cashValue().toLocaleString() : 'Ƶash Out';
    cs.setAttribute('aria-label', cs.textContent.replace('Ƶash', 'Cash'));      // read aloud as a word
  }
  const d = document.getElementById('dbg');
  if (d.classList.contains('on')) {
    document.getElementById('counts').innerHTML =
      'created &mdash; single BAR <code>' + counts.bar1 + '</code> &middot; bomb <code>' + counts.bomb +
      '</code> &middot; double BAR <code>' + counts.bar2 +
      '</code> &middot; triple BAR <code>' + counts.bar3 + '</code> &middot; Lucky 7 <code>' + counts.seven +
      '</code> &middot; 777 <code>' + counts.triple7 + '</code><br>reels spun <code>' + counts.rolls +
      '</code> &middot; covers placed <code>' + counts.covers + '</code> &middot; cleared <code>' +
      (counts.covers - coverCount()) + '</code>';
  }
}

/* ============================ the floor: bank, screens, cabinets ============================ */
/* Everything below is new as of 13 December: a shared wallet that banks between
   sessions, a mode-select floor, the symbol count as a real setting, a three-reel
   slot machine and a single-zero roulette wheel. The match board's own rules are
   untouched; it only now pays into the same bank as everything else. */

// v3: the symbol count left the save (it is fixed at six now) and the run gained
// a pot. Old saves are not migrated -- they would restore a seven-symbol board
// and a banking model that no longer exists -- so the key moves and they are
// simply ignored.
// v4 is the tenth-scale economy. Every figure in the game divides by ten --
// a Ƶ2,500 prize is Ƶ250 -- which is a relabelling and not a change: the
// board's own scoring fell with it, so the same run buys the same things.
// Measured first, in tools/tenth.js and tools/tenthslot.js: nothing that
// rounds at the old scale starts rounding at this one.
const SAVE_KEY = 'slotmatch.save.v4';
const SAVE_KEY_V3 = 'slotmatch.save.v3';

// A v3 wallet is in old dollars, so it is divided with everything else and
// the player is exactly as rich as they were. Chips, which v3 may still
// hold, come back at what a chip is worth NOW.
function bankMigrateV3() {
  try {
    if (localStorage.getItem(SAVE_KEY)) return;        // already on v4
    const raw = localStorage.getItem(SAVE_KEY_V3);
    if (!raw) return;
    const o = JSON.parse(raw);
    if (!o || typeof o !== 'object') return;
    for (const k of ['earned', 'wallet', 'spent']) if (typeof o[k] === 'number') o[k] /= 10;
    if (typeof o.chips === 'number' && o.chips > 0) {
      o.wallet = (o.wallet || 0) + o.chips * CFG.OLD_CHIP_PRICE;
      o.earned = (o.earned || 0) + o.chips * CFG.OLD_CHIP_PRICE;
      delete o.chips;
    }
    for (const k of ['stake', 'rchip']) if (typeof o[k] === 'number') o[k] /= 10;
    localStorage.setItem(SAVE_KEY, JSON.stringify(o));
    // Everything a cabinet had in progress is priced in old dollars -- a
    // blackjack bet, a box part-opened, a run's pot. Scaling each of them is
    // more ways to be wrong than it is worth, so they are cleared, and the
    // money that was at risk in them is handed back at the new scale.
    for (const suffix of ['.cab', '.box', '.bj']) {
      const k = SAVE_KEY_V3 + suffix;
      try { localStorage.removeItem(k); } catch (e) { /* ignore */ }
    }
  } catch (e) { /* a save we cannot read is a save we start fresh from */ }
}
const RUN_KEY  = 'slotmatch.run.v3';

const BANK = {
  earned: 0,          // never decreases: every dollar any cabinet has ever paid out
  wallet: 0,          // earned minus spent
  sfx: 70, mus: 35, muted: false, song: 'look', brisk: false,   // music on by default now that there is music
  stake: 50, rchip: 50, vstake: 50, plbet: 50, rcbet: 50, kbet: 50,   // the middle of each ladder, at the tenth scale
  balls: 40,          // bingo draw length, once that unlock is bought
  bcards: 1,          // bingo cards per buy-in
  rolls: 3,           // dice rolls a round, once that unlock is bought
  owned: [],          // upgrade ids bought for good
  loadout: []         // the ones carried into the next run, up to LOADOUT_MAX
};

let stripRefund = 0;
/* localStorage throws in some embeddings and comes back empty in others, so every
   read and write is wrapped and every value is re-validated on the way in. */
function bankLoad() {
  bankMigrateV3();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const o = JSON.parse(raw);
    if (!o || typeof o !== 'object') return;
    const num = (v, d) => (typeof v === 'number' && isFinite(v) && v >= 0) ? v : d;
    const pick = (v, list, d) => list.indexOf(v) >= 0 ? v : d;
    BANK.earned = num(o.earned, 0);
    BANK.wallet = num(o.wallet, 0);
    // A save from before the chips went: hand the money back rather than
    // quietly deleting what someone paid for.
    if (num(o.chips, 0) > 0) BANK.wallet += num(o.chips, 0) * CFG.OLD_CHIP_PRICE;
    BANK.sfx    = Math.min(100, num(o.sfx, 70));
    BANK.mus    = Math.min(100, num(o.mus, 35));
    BANK.muted  = !!o.muted;
    BANK.song   = tuneOk(o.song) ? o.song : 'look';   // was `tune`, before songs belonged to looks
    BANK.brisk  = !!o.brisk;
    BANK.stake  = pick(o.stake, CFG.SLOT_STAKES, 50);
    BANK.rchip  = pick(o.rchip, CFG.ROU_CHIPS, 50);
    BANK.vstake = pick(o.vstake, CFG.SLOT_STAKES, 50);
    BANK.rcbet  = pick(o.rcbet, CFG.SLOT_STAKES, 50);
    BANK.kbet   = pick(o.kbet, CFG.SLOT_STAKES, 50);
    BANK.plbet  = pick(o.plbet, CFG.PLINKO_BETS, 50);
    BANK.bcards = Math.min(CFG.BINGO_CARDS_MAX, Math.max(1, o.bcards | 0 || 1));
    BANK.balls  = pick(o.balls, CFG.BINGO_BALL_CHOICES, 40);
    BANK.rolls  = pick(o.rolls, CFG.DICE_ROLL_CHOICES, 3);
    const ids = UPGRADES.map(u => u.id);
    BANK.owned   = Array.isArray(o.owned) ? o.owned.filter(x => ids.indexOf(x) >= 0) : [];
    BANK.loadout = Array.isArray(o.loadout)
      ? o.loadout.filter(x => BANK.owned.indexOf(x) >= 0).slice(0, CFG.LOADOUT_MAX) : [];
    if (!UPGRADES_ON.v && BANK.owned.length) { for (const id of BANK.owned) BANK.wallet += upgradeById(id).cost; BANK.owned = []; BANK.loadout = []; setTimeout(bankSave, 0); }
    // Build your own strip went with the three-reel machine. It is no longer in
    // the list, so it has just been dropped from what is owned: pay it back, once.
    if (Array.isArray(o.owned) && o.owned.indexOf('builder') >= 0) { stripRefund = 15000; BANK.wallet += stripRefund; bankSave(); }
  } catch (e) { /* no storage, or junk in it: start fresh */ }
}
function bankSave() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(BANK)); } catch (e) { /* ignore */ }
}
function bankEarn(n) {
  if (!(n > 0)) return;
  BANK.earned += n; BANK.wallet += n;
  syncBar(); bankSave();
}
function bankSpend(n) {
  if (!(n > 0)) return true;
  if (BANK.wallet < n) return false;
  BANK.wallet -= n;
  syncBar(); bankSave();
  return true;
}

/* Never let the player go broke and wait. No timer, no prompt, no condition:
   if the wallet cannot cover the smallest bet on the floor, the house tops it up. */
function houseStake(minBet) {
  if (BANK.wallet >= minBet) return false;
  // Top UP to what this cabinet needs. It used to ASSIGN the house stake, so
  // walking into Five Dice with Ƶ2,000 cut the wallet to Ƶ1,000 and still left
  // the card unaffordable, and it credited the full stake to `earned`
  // whatever it actually handed over, breaking wallet = earned - spent.
  const given = Math.max(CFG.HOUSE_STAKE, minBet) - BANK.wallet;
  BANK.wallet += given;
  BANK.earned += given;
  syncBar(); bankSave();
  const h = document.getElementById('houseline');
  h.textContent = 'The house has staked you Ƶ' + Math.round(given).toLocaleString() +
    '. Nothing to claim and nothing to wait for — the Ƶash is already in the wallet.';
  h.classList.add('on');
  return true;
}

/* The wallet as a till counter: one column of 0-9 per digit, rolled to place.
   Same motion either way. A pulse or a colour when money lands would fire on a
   spin that paid back less than it cost, which is dressing up a loss. */
let walletWas = '';
function walletShow(n) {
  const host = document.getElementById('tbWallet');
  const txt = 'Ƶ\u00a0' + Math.round(n).toLocaleString();   // the gap keeps the mark from reading as a 2
  if (txt === walletWas) return;
  const first = !walletWas;
  walletWas = txt;
  host.className = txt.length > 13 ? 'longer' : txt.length > 10 ? 'long' : txt.length > 8 ? 'mid' : '';      // millions, then billions
  document.getElementById('wpill').setAttribute('aria-label', 'Wallet ' + txt);
  const kids = [...host.children].reverse(), want = [...txt].reverse(), out = [];
  want.forEach((ch, i) => {
    let el = kids[i];
    const digit = ch >= '0' && ch <= '9';
    if (!el || (el.className === 'dg') !== digit) {
      el = document.createElement('span');
      if (digit) {
        el.className = 'dg';
        el.innerHTML = '<i>' + '0123456789'.replace(/./g, '<b>$&</b>') + '</i>';
      }
    }
    if (!digit) el.textContent = ch;
    out.push(el);
  });
  host.replaceChildren(...out.slice().reverse());
  if (!first) void host.offsetWidth;             // a new column starts from 0
  want.forEach((ch, i) => {
    const strip = out[i].className === 'dg' && out[i].firstChild;
    if (!strip || !strip.style) return;
    strip.style.transitionDelay = i * 45 + 'ms';
    strip.style.transform = 'translateY(-' + ch * 10 + '%)';
  });
}

// what a game came to: up, down or even, in one word
const netSay = n => n ? (n > 0 ? '+' : '\u2212') + 'Ƶ' + Math.abs(n).toLocaleString() : 'Even';

/* A main button that has just turned from "play" into "buy" ignores the tap
   that was already on its way. One finger, two taps, one of them paid for. */
let dockTurned = -1e9;
const dockTurn = () => { dockTurned = performance.now(); };
const dockSettling = () => { const d = performance.now() - dockTurned; return d >= 0 && d < 600; };

/* The one main button swaps with the state of the card: buy when there is
   none, play when there is. Abandoning moves out of the thumb's way. */
function dockSwap(btn, live, dock, more) {
  const to = document.getElementById(live ? more : dock);
  if (btn.parentNode !== to) to.appendChild(btn);
  btn.className = live ? 'tbtn' : 'main';
}

function setPanel(on) {
  document.getElementById('audio').classList.toggle('on', on);
  document.getElementById('audiot').setAttribute('aria-expanded', String(on));
  if (!on) jukeOpen(false);
}

function syncBar() {
  walletShow(BANK.wallet);
  const fn = document.getElementById('floorNote');
  if (fn) fn.textContent = 'Earned across every session: Ƶ' + Math.round(BANK.earned).toLocaleString() + '.';
  // Thirty-eight look cards and the whole upgrade list used to be rebuilt here
  // on every change of the wallet, from every cabinet: a tenth of a second for
  // each card up in solitaire. A shop nobody can see is built when it is opened.
  if (screenNow === 'looks') buildThemePickerRefresh();
  else if (screenNow === 'upgrades') buildShop();
}

/* ---------- the upgrade shop ---------- */
/* Two separate things in one panel, which is the whole design: buying an
   upgrade is permanent and widens the pool, carrying one is a choice made
   fresh before each run and is capped. Owning everything therefore makes the
   decision richer rather than ending the game. */
function buildShop() {
  const list = document.getElementById('shoplist');
  if (!list) return;
  const carried = BANK.loadout.length;
  const note = document.getElementById('shopnote');
  if (note) note.textContent = 'Carry ' + CFG.LOADOUT_MAX + ' into your next run. ' + carried + ' picked.';
  list.innerHTML = '';
  // Grouped by what they affect. Ungrouped, eight board upgrades ran straight
  // into three cabinet ones and nothing said which was which -- you could buy
  // "A fourth roll" without knowing it had nothing to do with the board.
  const GROUPS = [
    ['board', 'THE MATCH BOARD'],
    ['dice',  'FIVE DICE'],
    ['bingo', 'BINGO']
  ];
  const ordered = [];
  for (const [scope, label] of GROUPS) {
    const inGroup = UPGRADES.filter(u => (u.scope || 'board') === scope);
    if (!inGroup.length) continue;
    ordered.push({ head: label, n: inGroup.length });
    for (const u of inGroup) ordered.push(u);
  }
  for (const u of ordered) {
    if (u.head) {
      const h = document.createElement('h4');
      h.className = 'sh';
      h.textContent = u.head + (u.head === 'THE MATCH BOARD'
        ? ' \u2014 carry ' + CFG.LOADOUT_MAX + ' of ' + u.n + ' into a run'
        : ' \u2014 on once bought');
      list.appendChild(h);
      continue;
    }
    const own = BANK.owned.indexOf(u.id) >= 0;
    const on  = isLoadoutUp(u) ? BANK.loadout.indexOf(u.id) >= 0 : own;
    const row = document.createElement('div');
    row.className = 'up' + (on ? ' carried' : '') + (own ? '' : ' locked');
    const t = document.createElement('div');
    t.className = 'ut';
    t.innerHTML = '<div class="un"></div><div class="ub"></div>';
    t.querySelector('.un').textContent = u.name;
    t.querySelector('.ub').textContent = u.blurb;
    const b = document.createElement('button');
    if (!own) {
      b.textContent = 'Ƶ' + u.cost.toLocaleString();
      b.disabled = BANK.wallet < u.cost;
      b.setAttribute('aria-label', 'Buy ' + u.name + ' for Ƶ' + u.cost.toLocaleString());
      b.addEventListener('click', () => {
        if (!bankSpend(u.cost)) return;
        BANK.owned.push(u.id);
        if (isLoadoutUp(u) && BANK.loadout.length < CFG.LOADOUT_MAX) BANK.loadout.push(u.id);
        SFX.coins(2); bankSave(); syncBar();
        if (typeof bingoBuildDraw === 'function') bingoBuildDraw();
        if (typeof diceBuildRolls === 'function') diceBuildRolls();
      });
    } else if (!isLoadoutUp(u)) {
      b.textContent = 'Unlocked';
      b.disabled = true;
      b.setAttribute('aria-label', u.name + ', unlocked');
    } else {
      b.textContent = on ? 'Carrying' : 'Carry';
      b.setAttribute('aria-pressed', String(on));
      b.disabled = !on && BANK.loadout.length >= CFG.LOADOUT_MAX;
      b.addEventListener('click', () => {
        const at = BANK.loadout.indexOf(u.id);
        if (at >= 0) BANK.loadout.splice(at, 1);
        else if (BANK.loadout.length < CFG.LOADOUT_MAX) BANK.loadout.push(u.id);
        else return;
        SFX.swap(); bankSave(); buildShop();
      });
    }
    row.appendChild(t); row.appendChild(b);
    list.appendChild(row);
  }
}

/* ---------- screens ---------- */
const SCREENS = { floor: 'floorScreen', board: 'boardScreen', daily: 'boardScreen', slot: 'slotScreen', rou: 'rouScreen',
                  dice: 'diceScreen', bingo: 'bingoScreen', scratch: 'scScreen',
                  blackjack: 'bjScreen', vpoker: 'vpScreen', solitaire: 'solScreen', plinko: 'plScreen', race: 'rcScreen', keno: 'kenScreen', people: 'pplScreen', looks: 'looksScreen', scores: 'scoresScreen', tables: 'tablesScreen', table: 'tableScreen', upgrades: 'upgradesScreen',
                  pusher: 'pusherScreen' };
let screenNow = 'floor';
// You and your looks are one place, reached from any game by the icon in the bar,
// and the way out of it is back to that game: your own, your table, or the shared deck
let backTo = null;
const atHome = n => n === 'people' || n === 'looks';
function goBack() {
  const b = backTo; if (!b || !atHome(screenNow)) { showScreen('floor'); return; }
  if (b.big) bpGo(); else if (b.solo) lvSoloSit(); else if (b.code) lvSit(b.code); else showScreen(b.n);
}
function showScreen(n) {
  if (!atHome(n)) backTo = null;
  else if (!atHome(screenNow)) backTo = screenNow === 'floor' ? null : { n: screenNow, big: !!bp, solo: !!(lv && lv.local), code: lv && !lv.local ? lv.code : '' };
  if (n !== 'daily') dayLeave();               // the ordinary run comes back out
  screenNow = n;
  if ((n === 'floor' || n === 'looks') && tryOnBack()) pplBar();   // yesterday's try-on goes back here
  for (const k in SCREENS) document.getElementById(SCREENS[k]).classList.toggle('on', SCREENS[k] === SCREENS[n]);
  musicSync();                                 // starts it if nothing is playing yet
  document.getElementById('houseline').classList.remove('on');
  setPanel(false);
  document.getElementById(SCREENS[n]).scrollTop = 0;
  document.body.classList.toggle('onfloor', n === 'floor');     // the carpet, and your name in the bar
  houseHere(n);
  { const f = document.getElementById('toFloor'); f.textContent = backTo ? 'Back' : 'Floor'; f.setAttribute('aria-label', backTo ? 'Back to your game' : 'Back to the floor'); }
  if (n === 'floor') { dayTag(); }
  if (n === 'daily') dayOpen();
  if (n === 'board' || n === 'daily') { layout(); bgCache = null; }
  if (n === 'slot') { slotLayout(); houseStake(CFG.SLOT_STAKES[0]); slotSyncCtl();
                     // painted now, or the first spin waits for it
                     setTimeout(() => { if (screenNow === 'slot') slotStripArt(); }, 80); }
  if (n === 'rou')  { rouLayout();  houseStake(CFG.ROU_CHIPS[0]);   rouSyncCtl(); }
  if (n === 'dice') { houseStake(CFG.DICE_BUYIN);  diceBuildPaytable(); diceBuildRolls(); diceRender(); }
  if (n === 'bingo'){ houseStake(CFG.BINGO_BUYIN); bingoBuildPaytable(); bingoBuildDraw(); bingoRender(); bingoSyncCtl(); }
  if (n === 'blackjack'){ bjBuild(); }
  if (n === 'vpoker') { houseStake(CFG.SLOT_STAKES[0]); vpBuild(); }
  if (n === 'solitaire') solOpen(); else solStop();   // free, so no house stake
  if (n === 'plinko') { houseStake(CFG.PLINKO_BETS[0]); plOpen(); } else plClose();
  if (n === 'race') { houseStake(CFG.SLOT_STAKES[0]); rcOpen(); } else rcClose();
  if (n === 'keno') { houseStake(CFG.SLOT_STAKES[0]); kenOpen(); } else kenClose();
  if (n === 'people') pplOpen();
  if (n === 'scores') scOpen();
  if (n === 'tables') lvLobby();
  if (n === 'table') lvTableOpen(); else if (!(lv && lv.cab === n)) lvLeave();
  if (n === 'floor') netIcon();
  if (typeof hcScreen === 'function') hcScreen();
  netSoon();
  // Free, so no house stake. Leaving freezes the deck and saves it.
  if (n === 'pusher') pcabOpen(); else pcabClose();
  if (n === 'scratch'){ houseStake(CFG.SCRATCH[scType].price); scBuildPanel(); scRender();
                        if (!scratch) scBuildFoil(); }
  syncBar();                                   // and builds the shop, if this is one
}

/* ---------- audio settings: free, always, never an upgrade ---------- */
function audioSync() {
  SFXV = BANK.muted ? 0 : BANK.sfx / 100;
  muted = BANK.muted;
  document.getElementById('sfxVol').value = BANK.sfx;
  document.getElementById('musVol').value = BANK.mus;
  document.getElementById('sfxN').textContent = BANK.sfx;
  document.getElementById('musN').textContent = BANK.mus;
  document.getElementById('muteb').textContent = BANK.muted ? 'Unmute' : 'Mute everything';
  document.getElementById('audiot').classList.toggle('muted', !!BANK.muted || (!BANK.sfx && !BANK.mus));
  musicSync();
  bankSave();
}
// The drone is gone: three detuned oscillators standing in for a soundtrack.
// music.js sequences actual pieces now, and this only has to keep the volume
// and the current screen in step with it.
function musicSync() {
  if (!actx) return;
  if (BANK.muted || !(BANK.mus > 0)) { musSync(); return; }
  const list = tuneChoice(BANK.song);         // the jukebox plays on from room to room
  if (list) musTunes(list); else musPlay(musOwn(BANK.song));
}