"use strict";

/* ============================ the run, saved as you play ============================ */
/* The bank is written on every change. The board run is written whenever it comes
   to rest, so closing the tab mid-run loses nothing. */
function runSnap() {
  if (!board || !covers) return;
  if (dayGame) {                                 // today's board is kept with the days
    if (!dayGame.quiet && dayS.now && (phase === 'idle' || phase === 'over')) { dayS.now.s = dayPack(); daySave(); }
    return;
  }
  try { localStorage.setItem(RUN_KEY, runPack()); } catch (e) { /* ignore */ }
}
function runPack() {
  return JSON.stringify({
      b: board.map(p => p ? (p.kind === 'sym' ? p.sym : p.kind) : -1),
      c: covers, score: score, level: level, levelFloor: levelFloor,
      pot: pot, rescues: rescues, d: runDay,
      // The run carries its own loadout. Left out, a reload silently played on
      // with none of the upgrades the run was started under, changing both the
      // level target and what the pot was worth.
      load: loadout.slice(),
      // and whether it has already been paid out
      done: !!gameOver
  });
}
function runRestore() {
  try {
    const raw = localStorage.getItem(RUN_KEY);
    if (!raw) return false;
    const o = JSON.parse(raw);
    if (!o || !Array.isArray(o.b) || o.b.length !== NCELL) return false;
    // A run that has already paid out is NOT restored. Without this the pot
    // came back with gameOver false and could be cashed out again and again:
    // closing the tab on the CASHED OUT card was enough to mint money.
    if (o.done) { try { localStorage.removeItem(RUN_KEY); } catch (e) {} return false; }
    // The symbol count is fixed at six and is no longer carried in the save.
    // Clamping is kept anyway: a hand-edited or future save must degrade, never
    // put an index on the board that no painter answers to.
    board = o.b.map(v => {
      if (typeof v === 'number') return v < 0 ? newSym() : newSym(Math.min(v, CFG.SYMS - 1));
      return newSpec(v);
    });
    board.forEach(p => { p.sc = 1; p.dy = 0; });
    covers = (Array.isArray(o.c) && o.c.length === NCELL) ? o.c.map(v => v | 0) : new Array(NCELL).fill(0);
    score = o.score | 0; level = Math.max(1, o.level | 0);
    levelFloor = o.levelFloor | 0;
    pot = Math.max(0, o.pot | 0);
    // the loadout has to be back BEFORE anything reads a rule through it:
    // levelReqFor and potMult both do
    loadout = (Array.isArray(o.load) ? o.load : [])
      .filter(id => (BANK.owned || []).indexOf(id) >= 0)
      .slice(0, CFG.LOADOUT_MAX);
    dayGame = null; runDay = o.d | 0;
    rescues = Math.min(upRescueMax(), Math.max(0, o.rescues | 0));
    levelReq = levelReqFor(level);
    cascade = 0; sel = null; pivot = null; spin = null; gameOver = false;
    clearList = []; swapA = swapB = null; hint = null; stuck = false;
    for (const k in counts) counts[k] = 0;
    document.getElementById('over').classList.remove('on');
    setPhase('idle');
    say('Picked your run back up at level ' + level + '.');
    syncHud();
    if (!hasVisibleMove()) offerRescue();
    return true;
  } catch (e) { return false; }
}

/* ============================ wiring ============================ */
function wireFloor() {
  document.querySelectorAll('[data-go]').forEach(b =>
    b.addEventListener('click', () => { initAudio(); showScreen(b.dataset.go); }));
  document.getElementById('toFloor').addEventListener('click', goBack);
  document.querySelector('#looksScreen .hometabs').replaceWith(homeTabs('looks'));
  // a phone slides the page up for its keyboard and does not always slide it back
  document.addEventListener('focusout', () => setTimeout(() => { const a = document.activeElement; if (!a || a.tagName !== 'INPUT') { scrollTo(0, 0); document.getElementById('app').scrollTop = 0; } }, 80));
  document.getElementById('meb').addEventListener('click', () => showScreen('people'));
  document.getElementById('audiot').addEventListener('click', () =>
    setPanel(!document.getElementById('audio').classList.contains('on')));
  // a tap anywhere outside the settings closes them
  document.addEventListener('pointerdown', e => {
    if (e.target.closest && !e.target.closest('#audio,#audiot')) setPanel(false);
  });
  document.getElementById('sfxVol').addEventListener('input', e => {
    BANK.sfx = +e.target.value; BANK.muted = false; audioSync(); SFX.tick();
  });
  document.getElementById('musVol').addEventListener('input', e => {
    BANK.mus = +e.target.value; initAudio(); audioSync();
  });
  document.getElementById('muteb').addEventListener('click', () => {
    BANK.muted = !BANK.muted; audioSync();
  });
  document.getElementById('unlockb').addEventListener('click', () => {
    unlockAllSet(!theme.unlockAll); SFX.tick();
  });

  // on the row, not the buttons: the buttons are built further down, and again whenever they change
  const pickOn = (row, f) => document.getElementById(row).addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b) f(b); });
  pickOn('slotstakes', b => {
    if (slot) return;
    BANK.stake = +b.dataset.stake; bankSave(); slotSyncCtl(); SFX.swap();
  });
  document.getElementById('spinbtn').addEventListener('click', slotSpinStart);

  pickOn('roubets', b => {
    BANK.rchip = +b.dataset.rbet; bankSave(); rouSyncCtl(); SFX.swap();
  });
  document.getElementById('rouspin').addEventListener('click', rouSpinStart);
  document.getElementById('roumore').addEventListener('click', () => { if (rouAt !== null) rouOpenPanel(rouAt); });
  document.getElementById('rouundo').addEventListener('click', () => { if (lcOn('roulette') && lcIn()) lcBack(); else rouClear(rouSlip.length - 1); });
  document.getElementById('roucv').addEventListener('click', () => { if (!rou) rouGrow(false); });

  pcabWire();
  document.getElementById('diceroll').addEventListener('click', diceMain);
  document.getElementById('dicenew').addEventListener('click', diceNew);
  // The stake rows are BUILT from the config rather than written into the
  // markup. They used to be hard-coded, which meant the ladder lived in two
  // places and a change to one silently left the other behind.
  const money = n => 'Ƶ' + n.toLocaleString();
  const slotRow = document.getElementById('slotstakes');
  if (slotRow) slotRow.innerHTML = CFG.SLOT_STAKES.map(n =>
    '<button data-stake="' + n + '">BET<b>' + money(n) + '</b></button>').join('');
  const rouRow = document.getElementById('roubets');
  if (rouRow) rouRow.innerHTML = CFG.ROU_CHIPS.map(n =>
    '<button class="rchip" style="--c:' + ROU_CHIP_INK(n) + '" data-rbet="' + n + '" aria-label="' + money(n) + ' chip">' + n + '</button>').join('');

  document.querySelectorAll('#bingocards button').forEach(x =>
    x.addEventListener('click', () => bingoSetCards(+x.dataset.bcards)));
  document.getElementById('bingonew').addEventListener('click', bingoNew);
  document.getElementById('bingopause').addEventListener('click', () => {
    if (!bingo || bingo.over) return;
    bingo.running = !bingo.running; bingo.t = 0; SFX.swap(); bingoRender();
  });

  // The button row under the board grows and shrinks with the abilities carried
  // in, so the board is measured whenever its room changes, not only when shown.
  if (window.ResizeObserver) new ResizeObserver(() => { if (screenNow === 'board') layout(); })
    .observe(document.getElementById('wrap'));
  window.addEventListener('resize', () => {
    if (screenNow === 'slot') slotLayout();
    if (screenNow === 'rou') rouLayout();
    if (screenNow === 'vpoker') vpRender();
    if (screenNow === 'solitaire') solRender();
    if (screenNow === 'plinko') plRender();
    if (screenNow === 'race') rcRender();
  });

  slotBuildPaytable();
  rouBuildGrid();
  diceBuildPaytable();
  diceBuildRolls();
  diceRender();
  bingoBuildPaytable();
  bingoBuildDraw();
  bingoRender();
  bingoSyncCtl();
  slotSyncCtl();
  rouSyncCtl();
  audioSync();
  syncBar();
}

/* ==================== the cabinets, saved as you play ==================== */
/* A bought card is money already spent. Closing the tab or dropping the
   connection used to destroy it: dice and bingo cards vanished mid-play and
   the stake went with them, and a spin in flight paid nothing. Refunding on
   reload would have been simpler, but it would also have made a reload a free
   abandon -- play twelve rounds, reload if it is going badly, get the stake
   back -- so the card is persisted instead and comes back where it was.

   A spin is the exception: its stops are already decided when the button is
   pressed, and nothing about that is shown to the player while the reels are
   turning, so an interrupted spin is settled on restore rather than replayed.
   The player paid for an outcome and gets that outcome. */
const CAB_KEY = SAVE_KEY + '.cab';

function cabSave() {
  try {
    // at a live table the receipt stands for the chips that were sent; the ones set aside for the next round were not
    const away = lv && lv.cab === 'rou' && (lv.held || rou), chips = away ? lv.aside || [] : rouSlip, felt = chips.length > 0;
    const live = !!(dice || bingo || slot || scratch || felt);
    if (!live) { localStorage.removeItem(CAB_KEY); return; }
    localStorage.setItem(CAB_KEY, JSON.stringify({
      dice: dice, bingo: bingo,
      // the animation state is not worth keeping; the result is
      slot: slot ? { stake: slot.stake, seed: slot.seed } : null,
      scratch: scratch, scType: scType,
      // chips leave the wallet when they go down, so they are saved like a card
      rou: felt ? { slip: chips, pocket: rou && !away ? rou.pocket : null, gold: rou && !away ? rou.gold : -1 } : null
    }));
  } catch (e) { /* ignore */ }
}

function cabRestore() {
  let o = null;
  try { o = JSON.parse(localStorage.getItem(CAB_KEY) || 'null'); } catch (e) { return; }
  if (!o) return;
  if (o.dice && Array.isArray(o.dice.vals) && o.dice.vals.length === 5) {
    dice = o.dice;
    if (!dice.table) dice.table = diceTable();
    if (typeof dice.per !== 'number') dice.per = dice.rolls;
    diceBuildPaytable(); diceRender();
  }
  // validates CARDS, not cells: the one-card shape is gone, and a guard left
  // pointing at the old field would quietly never restore anything
  if (o.bingo && Array.isArray(o.bingo.cards) && o.bingo.cards.length &&
      o.bingo.cards.every(c => c && Array.isArray(c.cells) && c.cells.length === 25 &&
                               Array.isArray(c.daub) && c.daub.length === 25)) {
    bingo = o.bingo;
    bingo.running = false;                  // it comes back paused, never mid-draw
    bingoRender();
  }
  if (o.scType && CFG.SCRATCH[o.scType]) scType = o.scType;
  if (o.scratch && Array.isArray(o.scratch.cells)) {
    scratch = o.scratch;
    scBuildPanel(); scRender(); scBuildFoil();
    // a card that was already finished comes back finished, foil and all off
    if (scratch.done) { const f = document.getElementById('scfoil');
                        if (f) f.getContext('2d').clearRect(0, 0, f.width, f.height); }
  }
  // chips still on the table go back where they were; a wheel that was already
  // turning is settled on the pocket it had drawn
  if (o.rou && Array.isArray(o.rou.slip)) {
    rouSlip = o.rou.slip.filter(s => s && s.amount > 0 && s.bet && Array.isArray(s.bet.nums));
    if (typeof o.rou.pocket === 'number') {
      const ret = rouReturn(rouSlip, o.rou.pocket, o.rou.gold);
      rouSlip = [];
      if (ret > 0) bankEarn(ret);
      rouSay('The wheel stopped on ' + o.rou.pocket + '.', ret > 0
        ? 'Ƶ' + Math.round(ret).toLocaleString() + ' back.'
        : 'No bet on it.', null);
    }
  }
  // an interrupted spin: pay what it had already come to
  if (o.slot && CFG.SLOT_STAKES.indexOf(o.slot.stake) >= 0) {
    if (typeof o.slot.seed === 'number') {
      const win = Math.round(slotPlay(o.slot.seed).pay * o.slot.stake);
      bankEarn(win);
      slotSay('While you were away', 'The spin you left came to ' + (win > 0 ? 'Ƶ' + win.toLocaleString() + ', paid in.' : 'nothing.'));
    } else {
      // left on the old three-reel, which is no longer here to finish it
      BANK.wallet += o.slot.stake; bankSave();
    }
  }
  try { localStorage.removeItem(CAB_KEY); } catch (e) {}
  cabSave();
}

/* ============================ go ============================ */
bankLoad();
if (theme.refund) { bankEarn(theme.refund); theme.refund = 0; saveTheme(); }
// The box is paid for up front, so unlike the one-shot cabinet restore it has
// to persist properly and permanently -- a reload that lost a Ƶ5,000 box
// would be the cabinet stealing from you.
boxLoad();
// Same reason: blackjack's stake leaves the wallet when the hand is dealt,
// so the hand has to outlive the tab.
bjLoad();
vpLoad();
// video poker has left the floor: a hand it was in the middle of gives its bet back
if (vp) { if (vp.phase === 'hold') { BANK.wallet += vp.stake; bankSave(); } vp = null; vpSave(); }
solLoad();
plLoad();
rcLoad();
kenLoad();
pplLoad();
dayLoad();
layout();
boardBoot();
cabRestore();
wireFloor();
pplBar();
unlockAllSet(theme.unlockAll);   // paints the button to match what was saved
showScreen('floor');
moveStart();
netStart();
lvStart(); potStart(); hcStart();
if (stripRefund) {
  const h = document.getElementById('houseline');
  h.textContent = 'The slot machine has five reels now, so Build your own strip is gone. Its Ƶ' + stripRefund.toLocaleString() + ' is back in your wallet.';
  h.classList.add('on');
}
// a phone may empty a canvas while the page is away, so nothing kept is trusted
// A pocketed phone goes quiet, and the music picks up where it stopped. iPhones
// also shut the sound off themselves, and only a touch may turn it back on.
const audioWake = () => { if (actx && actx.state !== 'running' && !document.hidden) try { const p = actx.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* ignore */ } };
document.addEventListener('pointerdown', audioWake, true);
// Anything that bets or plays lights up under the finger, for long enough to see.
let pressed = null, pressAt = 0;
document.addEventListener('pointerdown', e => {
  const b = e.target.closest && e.target.closest('.dock button,.betrow button,.ctl button,.lvbet,.lvact,button.main'); if (!b || b.disabled) return;
  if (pressed) pressed.classList.remove('press'); pressed = b; pressAt = performance.now(); b.classList.add('press');
}, true);
for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, () => { const b = pressed; pressed = null; if (b) setTimeout(() => { if (pressed !== b) b.classList.remove('press'); }, Math.max(0, 170 - (performance.now() - pressAt))); }, true);
document.addEventListener('pointerup', audioWake, true);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (actx) try { const p = actx.suspend(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* ignore */ } return; }
  audioWake(); newDay();
  rouFaceKey = rouTextKey = ''; slotStrip = { key: '' }; slotRestC = { key: '' }; pcabStillC = { key: '' }; bgCache = null;
  symStamps.clear(); redrawAll(); pplBar();
});
// 4 in the morning can come round while the game is open
function newDay() { if (boardTurn() && screenNow === 'floor') dayTell(); dayTag(); }
setInterval(() => { if (!document.hidden) newDay(); }, 20000);
dayTell();
requestAnimationFrame(frame);
