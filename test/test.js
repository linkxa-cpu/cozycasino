// Unit tests against the SHIPPED modules, concatenated in the order index.html
// loads them. The old harness read a single pre-split file that no longer
// exists, so every one of these had been silently testing nothing.
const fs = require('fs');
const FILES = ['move.js','days.js','cfg.js','board.js','audio.js','music.js','tunes.js','art.js','sets2.js','states.js','lookshop.js','loop.js','input.js',
               'floor.js','juke.js','avatar.js','slot.js','roulette.js','dice.js','bingo.js','scratch.js','pusher.js','pcoins.js','bigpusher.js','pushercab.js','bjstrategy.js','blackjack.js','poker.js','vpoker.js','klondike.js','solitaire.js','plinko.js','racers.js','race.js','keno.js','guide.js','daily.js','people.js','net.js','holdem.js','live.js','livepoker.js','livecab.js','chat.js','pot.js','house.js','boot.js'];
const ORDER = fs.readFileSync('index.html','utf8')
  .match(/<script src="([^"]+)"><\/script>/g).map(s => s.match(/"([^"]+)"/)[1]);
if (ORDER.join() !== FILES.join()) {
  console.log('FAIL  module list drifted from index.html\n  html: ' + ORDER.join() + '\n  test: ' + FILES.join());
  process.exit(1);
}

/* ---- the least DOM a browser-shaped program will start on ---- */
const noop = () => {};
const ctxStub = new Proxy({}, { get: (t, k) => {
  if (k === 'canvas') return { width: 0, height: 0 };
  if (/^create(Linear|Radial)Gradient$|^createPattern$/.test(k)) return () => ({ addColorStop: noop });
  if (k === 'getImageData') return (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
  if (k === 'measureText') return () => ({ width: 10 });
  return noop;
}});
const styleStub = () => new Proxy({}, {
  get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => { t[k] = v; return true; } });
const elStub = () => new Proxy({ style: styleStub(), dataset: {}, clientWidth: 400, clientHeight: 400,
  classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
  getContext: () => ctxStub, getBoundingClientRect: () => ({ left: 0, top: 0, width: 50, height: 50 }),
  addEventListener: noop, appendChild: noop, remove: noop, focus: noop,
  setAttribute: noop, querySelectorAll: () => [], querySelector: () => elStub(),
  textContent: '', innerHTML: '', value: 0, childElementCount: 0, disabled: false, children: [] }, {
    get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => { t[k] = v; return true; } });
global.document = { getElementById: elStub, createElement: elStub, body: elStub(),
  documentElement: elStub(), querySelector: elStub, querySelectorAll: () => [], addEventListener: noop };
const store = {};
global.Path2D = function () { return new Proxy({}, { get: () => noop }); };
global.DOMMatrix = function () { return new Proxy({}, { get: () => noop }); };
global.localStorage = { getItem: k => (k in store ? store[k] : null),
                        setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
global.location = { search: '', hash: '', href: 'file:///index.html', pathname: '/index.html' };
global.window = { devicePixelRatio: 1, addEventListener: noop,
                  matchMedia: () => ({ matches: false, addEventListener: noop }), localStorage };
global.performance = { now: () => Date.now() };
global.requestAnimationFrame = noop;
global.AudioContext = function () { throw new Error('no audio'); };

const src = FILES.map(f => fs.readFileSync(f, 'utf8')).join('\n;\n');
eval(src + `
;global.__g = { PPL_TABS, UPGRADES_ON, plTap, get plAim(){return plAim}, moveClean, movePack, moveUnpack, moveSay, moveAll, moveEmpty, MOVE_OLD, findMoves, dayDeal, dayPlay, dayResume, boardNew, boardTurn, boardWorth, takeRescue, runSnap, get dayOwed(){return dayOwed}, set dayOwed(v){dayOwed=v}, get stuck(){return stuck}, dayLoad, dayTotals, dayPair, dayCode, dayLuck, dayBank, DAY_KEY, RUN_KEY, runPack, boardRest, boardStep, showScreen, get dayGame(){return dayGame}, get dayS(){return dayS}, set dayS(v){dayS=v}, STAMP_OF, bingoStamp, bingoStampPick, houseGuests, dayNo, AV_PARTS, AV_FITS, AV_FOLK, AV_HATS, AV_SHIRT, AV_NUDGE, AV_BASIC, AV_FREEHAT, avClean, avLook, avRandom, avSay, avatarPaint, pplLoad, pplBegin, pplKeep, pplEdit, pplBe, pplRemove, pplCancel, pplSet, pplStart, pplBar, PPL_KEY, get ppl(){return ppl}, set ppl(v){ppl=v}, get pplDraft(){return pplDraft}, kenChance, kenReturn, kenResult, kenDeal, kenPick, kenQuick, kenClear, kenMain, kenBall, kenSettle, kenLoad, kenClose, KEN_KEY, get ken(){return ken}, set ken(v){ken=v}, slotWins, slotTumble, slotPlay, slotSpinStart, slotStep, get slot(){return slot}, set slot(v){slot=v}, bankLoad, bankSave, CAB_KEY, SAVE_KEY, todayTry, canWear, tryOnBack, dueDraw, redrawAll, MONTH_LOOK, monthFree, RACERS, rcOrder, rcCard, rcPick, rcMain, rcLoad, rcSettle, rcChance, rcAt, RC_KEY, RC_NAMES, get rc(){return rc}, set rc(v){rc=v}, get rcRun(){return rcRun}, plDrop, plLoad, plStep, plMult, plClose, PL_KEY, get plBalls(){return plBalls}, set plBalls(v){plBalls=v}, klDeal, klShuffle, klSolve, klApply, klLegal, klCopy, klUp, klKey, klOpen, solNew, solLoad, solMove, solUndo, solHint, solValid, SOL_KEY,
  get sol(){return sol}, set sol(v){sol=v}, get solLine(){return solLine}, pkHand, pkCat, pkBestHold, vpDeal, vpDraw, vpHold, vpSettle, vpLoad, vpHint, VP_KEY, get vp(){return vp}, set vp(v){vp=v}, rouPlace, rouClear, cabRestore, get rouSlip(){return rouSlip}, set rouSlip(v){rouSlip=v}, detectClusters, hasVisibleMove, applyGravity, levelReqFor, potMult, cashValue,
  rescueCost, canRescue, newSym, newSpec, CFG, idx, SYMBOLSETS,   PALETTES, THEME_PRICE, SPECIALMAT, STATE_REGIONS, STATE_LOOKS, SHELVED, TRY_ORDER, LOOK_ORDER, LOOK_WORDS, LOOK_LISTS, lookSearch,
  symName, slotSymName, theme, newRun, addScore, cashOut, walkAway,
  pcabLoad, pcabDeal, pcabSave, pcabFire, pcabStepTime, pcabCollect, pcabWorth, pcabTier, pcabOpen, pcabClose,
  pusherMake, pusherPack, pusherUnpack, pusherDrop, pusherRun, pusherTopUp, pusherLay, PUSHERCFG, PCOINS, PCAB_KEY, pcabWorth, bpMoveIn, BANK, wonSay, diceBest,
  get pcab(){return pcab}, set pcab(v){pcab=v}, get pcabHand(){return pcabHand}, set pcabHand(v){pcabHand=v},
  get pcabDay(){return pcabDay}, set pcabDay(v){pcabDay=v}, get pcabToday(){return pcabToday},
  set pcabCool(v){pcabCool=v}, get pcabNext(){return pcabNext},
  owns, unlockAllSet, loadTheme, saveTheme, buyPair, pairCost, pairedPalette, wearLook, dieSvg, DMAT, DPIP,
  levelUp, barStripes, frame, comboBlast, specialCells, counts, sevenLine, fireSevenRow,
  addFloat, stepResolve, beginClear, rouBetsFor, tryMove, swapLegal,
  hasCharge, spendCharge, refillAbilities, isAbility, levelUp, colOf, rowOf,
  setPhase, newRun, newSpec, pocketTap, canLift, canPlace, afterSwap, sevenLine,
  walkAway, potMult,
  get pot(){return pot}, set pot(v){pot=v},
  bjDeal, bjHit, bjStand, bjDouble, bjSplit, bjTotal, bjAdvice, bjNatural,
  bjCanSplit, bjCanDouble, bjRankValue, BJ_STRATEGY, BJ_RETURN,
  get bjShoe(){return bjShoe}, set bjShoe(v){bjShoe=v},
  get bjPos(){return bjPos}, set bjPos(v){bjPos=v},
  get bjHands(){return bjHands}, set bjHands(v){bjHands=v},
  get bjDealer(){return bjDealer}, set bjDealer(v){bjDealer=v},
  get bjActive(){return bjActive}, set bjActive(v){bjActive=v},
  get bjPhase(){return bjPhase}, set bjPhase(v){bjPhase=v},
  get bjNet(){return bjNet},
  get bjStake(){return bjStake}, set bjStake(v){bjStake=v},
  set level(v){level=v},
  set swapA(v){swapA=v}, set swapB(v){swapB=v},
  get pocket(){return pocket}, set pocket(v){pocket=v},
  get armed(){return armed}, set armed(v){armed=v},
  set gameOver(v){gameOver=v},
  get swapRevert(){return swapRevert},
  get abilitySpent(){return abilitySpent}, set abilitySpent(v){abilitySpent=v},
  get clearList(){return clearList}, ROU_OUTSIDE, rouRtp, rouReturn, ROU_PAYS, ROU_WHEEL,
  scPickPrize, scLayout,
  get floaters(){return floaters}, set floaters(v){floaters=v},
  get levelReq(){return levelReq}, get levelFloor(){return levelFloor},
  get phase(){return phase}, get levelUpSpin(){return levelUpSpin},
  UPGRADES, upgradeById, hasUp, isLoadoutUp, upCoversStart, upCoverLayers, upRescueMax, upDeathKeep, deathKeepAt, SCREENS,
  boxDraw, boxShapeToday, boxOrder, boxLeft, boxRemain,   get pullbox(){return pullbox}, set pullbox(v){pullbox=v},
  bingoCard, bIdx, bingoLinesDone, bingoPayMult,
  bjSave, bjLoad, bjSettle, SAVE_KEY,
  set bjHole(v){bjHole=v}, get bjHole(){return bjHole},
    plOdds, plAimAt, get plRun3(){return plRun3}, pusherPosts, pcabPosts, musHz, SONGS, musOwn, TUNES, tuneOf, tuneMine, tuneBpm, canWear, TUNE_CHARS, TUNE_LENS, tuneRead, tuneChoice, tuneOk, tuneHz, SYMBOLSETS, signLit, signSpots, SIGN_LAP,
    upMultStep, upReqGrowth, buildShop, get loadout(){return loadout}, set loadout(v){loadout=v},
  diceScore, diceTotal, diceUpper, dicePayMult, DICE_CATS, bingoCard, BINGO_LINES, bIdx, bingoPayMult,
  bingoBalls, bingoMode, diceRolls, diceMode, diceTable,
  BANK, bankEarn,
  todayKey, dayHash,
  get board(){return board}, set board(v){board=v},
  get covers(){return covers}, set covers(v){covers=v},
  get pot(){return pot}, set pot(v){pot=v},
  get rescues(){return rescues}, set rescues(v){rescues=v},
  get level(){return level}, set level(v){level=v},
  get score(){return score}, get gameOver(){return gameOver}, set gameOver(v){gameOver=v} };`);

const G = global.__g, { COLS, ROWS } = G.CFG, N = COLS * ROWS, S = G.CFG.SYMS;
G.UPGRADES_ON.v = true;      // off the floor for now, and still tested
const initBoard = G.board.slice(), initCovers = G.covers.slice();

let pass = 0, fail = 0;
function t(name, got, want) {
  const ok = Object.is(got, want);
  ok ? pass++ : fail++;
  console.log((ok ? '  ok  ' : '  FAIL') + '  ' + name + (ok ? '' : `   got ${got}, want ${want}`));
}
// A filler pattern with no run of three: rows step by 1, columns by 2, and
// neither 1 nor 2 is 0 modulo the number of values, so no three consecutive
// cells repeat in either direction.
//
// `except` takes the planted symbol OUT of the filler entirely. Without that,
// the filler's own cycle eventually lands the planted symbol next to a planted
// run and silently lengthens it -- which is exactly what happened when the
// symbol count went from seven to six, and it made four of these tests report
// a fault in the game that was really a fault in the scaffold.
function blank(except) {
  const vals = [...Array(S).keys()].filter(v => v !== except);
  const b = new Array(N);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++)
    b[G.idx(c, r)] = G.newSym(vals[(c + r * 2) % vals.length]);
  return b;
}
function setup(cells, sym) {
  G.board = blank(sym); G.covers = new Array(N).fill(0);
  for (const [c, r] of cells) G.board[G.idx(c, r)] = G.newSym(sym);
}
const kinds = (allow, pv) => G.detectClusters(allow, pv === undefined ? null : pv).map(x => x.kind).sort().join(',');

console.log('\n-- the scaffold itself --');
G.board = blank(-1); G.covers = new Array(N).fill(0);
t('filler board is match-free        ', G.detectClusters(true, null).length, 0);
for (let p = 0; p < S; p++) {
  G.board = blank(p);
  if (G.board.some(x => x.sym === p)) { t(`filler excludes symbol ${p}`, false, true); break; }
  if (p === S - 1) t('filler can exclude any symbol      ', true, true);
}
G.board = blank(-1);

console.log('\n-- the ladder --');
setup([[0,0],[1,0],[2,0]], 4);                       t('3 in a line        -> nothing', kinds(true), '');
setup([[0,0],[1,0],[2,0],[3,0]], 4);                 t('4 in a line        -> bar1   ', kinds(true), 'bar1');
setup([[0,0],[1,0],[2,0],[3,0],[4,0]], 4);           t('5 in a line        -> seven  ', kinds(true), 'seven');
setup([[0,0],[1,0],[2,0],[3,0],[4,0],[5,0],[6,0]], 4);
                                                      t('7 in a line        -> seven  ', kinds(true), 'seven');
setup([[0,0],[1,0],[2,0],[3,0],[4,0],[5,0],[6,0],[7,0]], 4);
                                                      t('8, a whole row     -> triple7', kinds(true), 'triple7');
setup([[0,0],[1,0],[2,0],[0,1],[0,2]], 4);           t('L, 5 cells         -> bar2   ', kinds(true), 'bar2');
setup([[0,0],[1,0],[2,0],[3,0],[0,1],[0,2]], 4);     t('L, 6 cells (4+3)   -> bar2   ', kinds(true), 'bar2');
setup([[0,0],[1,0],[2,0],[3,0],[0,1],[0,2],[0,3]], 4);
                                                      t('L, 7 cells (4+4)   -> bar3   ', kinds(true), 'bar3');
setup([[0,2],[1,2],[2,2],[3,2],[4,2],[2,0],[2,1],[2,3],[2,4]], 4);
                                                      t('5 crossing a 5     -> triple7', kinds(true), 'triple7');
setup([[0,2],[1,2],[2,2],[3,2],[4,2],[5,2],[2,0],[2,1],[2,3]], 4);
                                                      t('6 crossing a 4, 9  -> bar3   ', kinds(true), 'bar3');

console.log('\n-- the block rung --');
setup([[1,1],[2,1],[3,1],[1,2],[2,2],[3,2]], 4);
t('a 2x3 block makes a bomb        ', kinds(true), 'bomb');
setup([[1,1],[2,1],[1,2],[2,2]], 4);
t('a bare 2x2 is still no match    ', G.detectClusters(true, null).length, 0);
setup([[1,1],[2,1],[3,1],[4,1],[1,2],[2,2],[3,2],[4,2]], 4);
t('a 2x4 block is still two Singles', kinds(true), 'bar1,bar1');
setup([[1,1],[2,1],[3,1],[1,3],[2,3],[3,3]], 4);
t('two 3s a row apart stay apart   ', kinds(true), ',');
setup([[1,1],[2,1],[3,1],[1,2],[2,2],[3,2],[1,3],[2,3],[3,3]], 4);
t('a 3x3 block is still a Triple   ', kinds(true), 'bar3');
setup([[1,1],[2,1],[3,1],[2,2],[3,2],[4,2]], 4);
t('a stepped pair still makes a bomb', kinds(true), 'bomb');
setup([[1,1],[2,1],[3,1],[3,2],[4,2],[5,2]], 4);
t('...but not when they overlap by one', kinds(true), ',');
t('the bomb is worth more than a Single and less than a Double',
  G.CFG.BONUS.bomb > G.CFG.BONUS.bar1 && G.CFG.BONUS.bomb < G.CFG.BONUS.bar2, true);
t('the bomb carries no BAR stripes, so it never stacks', G.barStripes('bomb'), 0);
t('...where a Double carries two                     ', G.barStripes('bar2'), 2);
t('the bomb clears a 3x3 and nothing more            ', G.specialCells('bomb', G.idx(4, 4), null).length, 9);
t('...clipped at a corner                            ', G.specialCells('bomb', G.idx(0, 0), null).length, 4);
t('a Double still clears its row                     ', G.specialCells('bar2', G.idx(4, 4), null).length, 8);

console.log('\n-- covers --');
setup([[0,0],[1,0],[2,0],[3,0]], 4);
G.covers[G.idx(2,0)] = 1;
t('covered cell counts in a match  ', kinds(true), 'bar1');
t('solver-only view still skips it ', kinds(false), '');

console.log('\n-- spawn placement --');
setup([[0,0],[1,0],[2,0],[3,0]], 4);
t('special lands on the swapped cell  ', G.detectClusters(true, G.idx(3,0))[0].spawn, G.idx(3,0));
setup([[0,2],[1,2],[2,2],[1,0],[1,1],[1,3]], 4);
t('cross special lands on the crossing', G.detectClusters(true, null)[0].spawn, G.idx(1,2));

console.log('\n-- gravity --');
G.board = blank(-1); G.covers = new Array(N).fill(0);
for (const i of [G.idx(3,7), G.idx(3,6), G.idx(0,0), G.idx(5,4)]) G.board[i] = null;
G.applyGravity();
t('no nulls after gravity   ', G.board.filter(x => !x).length, 0);
t('covers unchanged by gravity', G.covers.length, N);

console.log('\n-- dead board detection uses visible pieces only --');
G.board = initBoard.slice(); G.covers = initCovers.slice();
t('fresh board has a move            ', G.hasVisibleMove(), true);
t('fresh board has no pre-made match ', G.detectClusters(true, null).length, 0);
t('fresh board has the opening covers', G.covers.filter(x => x > 0).length, G.CFG.COVERS_START);
setup([[0,0],[1,0],[3,0]], 4);
t('planted near-match is a legal move', G.hasVisibleMove(), true);
setup([[0,0],[1,0],[3,0]], 4);
G.covers.fill(1);
t('all covered -> dead               ', G.hasVisibleMove(), false);

console.log('\n-- BARs and 7s are pieces, not symbols --');
function bars(cells, kind) {
  G.board = blank(-1); G.covers = new Array(N).fill(0);
  for (const [c, r] of cells) G.board[G.idx(c, r)] = { kind, sym: -1, id: Math.random(), dy: 0, sc: 1 };
}
bars([[0,0],[1,0],[2,0]], 'bar1');            t('3 single BARs in a line: no match', G.detectClusters(true,null).length, 0);
bars([[0,0],[1,0],[2,0],[3,0]], 'bar2');      t('4 double BARs in a line: no match', G.detectClusters(true,null).length, 0);
bars([[0,0],[1,0],[2,0]], 'seven');           t('3 Lucky 7s in a line:    no match', G.detectClusters(true,null).length, 0);

console.log('\n-- six symbols, and every set paints all six --');
t('CFG.SYMS is six', S, 6);
for (const key of Object.keys(G.SYMBOLSETS)) {
  const set = G.SYMBOLSETS[key];
  const painted = [...Array(S).keys()].filter(i => typeof set.paint[i] === 'function').length;
  t(`set ${key.padEnd(8)} paints 0..${S-1}`, painted, S);
  t(`set ${key.padEnd(8)} names  0..${S-1}`, (set.names || []).filter(Boolean).length, S);
  t(`set ${key.padEnd(8)} has no index ${S}`, set.paint[S] === undefined, true);
}

// A set or palette added without a price silently costs nothing, and one added
// without a display name shows as blank in the picker. Both are easy to miss
// because the pickers build themselves from these tables.
for (const key of Object.keys(G.SYMBOLSETS)) {
  t(`set ${key.padEnd(8)} is named and priced`,
    typeof G.SYMBOLSETS[key].name === 'string' && G.SYMBOLSETS[key].name.length > 0 &&
    typeof G.THEME_PRICE.symbols[key] === 'number', true);
}
for (const key of Object.keys(G.PALETTES)) {
  const p = G.PALETTES[key];
  const slots = ['felt', 'felt2', 'table', 'table2', 'gold', 'ink', 'dim'];
  t(`palette ${key.padEnd(8)} is complete`,
    slots.every(k => /^#[0-9a-f]{6}$/i.test(p[k] || '')), true);
  t(`palette ${key.padEnd(8)} is named and priced`,
    typeof p.name === 'string' && p.name.length > 0 &&
    typeof G.THEME_PRICE.palette[key] === 'number', true);
}
// exactly one of each is free, or the shop has nothing to sell or nothing to start from
t('exactly one free palette', Object.values(G.THEME_PRICE.palette).filter(v => v === 0).length, 1);
t('exactly one free symbol set', Object.values(G.THEME_PRICE.symbols).filter(v => v === 0).length, 1);
t('sets and palettes stay even', Object.keys(G.SYMBOLSETS).length, Object.keys(G.PALETTES).length);

// The special ladder is themed by MATERIAL only: a missing entry silently
// falls back to the fruit machine's, so a new set would ship with the wrong
// BAR and nothing would say so.
for (const key of Object.keys(G.SYMBOLSETS)) {
  const m = G.SPECIALMAT[key];
  t(`specials ${key.padEnd(8)} have materials`, !!m, true);
  if (!m) continue;
  const flat = ['plate', 'plateRim', 'stripe', 'stripeInk', 'discRim', 'numeral', 'collar', 'fuse'];
  t(`specials ${key.padEnd(8)} are complete  `,
    flat.every(k => typeof m[k] === 'string' && m[k].length > 0) &&
    Array.isArray(m.disc) && m.disc.length === 2 &&
    Array.isArray(m.bomb) && m.bomb.length === 3 &&
    typeof m.font === 'string' && m.font.length > 0, true);
}
// No web fonts: the page has no network dependency and should keep it that way.
t('specials use only built-in font stacks',
  Object.values(G.SPECIALMAT).every(m => /^(ui-sans-serif|ui-serif|ui-monospace)\b/.test(m.font)), true);
t('no @font-face or font CDN in the page',
  !/@font-face|fonts\.googleapis|fonts\.gstatic/i.test(require('fs').readFileSync('index.html', 'utf8')), true);

console.log('\n-- the target climbs, and so does the multiplier --');
t('level 1 target', G.levelReqFor(1), G.CFG.LEVEL_REQ);
t('level 5 target', G.levelReqFor(5), 244);
t('level 9 target', G.levelReqFor(9), 596);
t('the target rises every level', [1,2,3,4,5,6,7,8].every(n => G.levelReqFor(n+1) > G.levelReqFor(n)), true);
t('mult at level 1', G.potMult(1), 1);
t('mult at level 5', G.potMult(5), 2);
t('mult at level 9', +G.potMult(9).toFixed(2), 3);

console.log('\n-- the pot, and what each ending pays --');
G.newRun(); G.gameOver = false;
G.addScore(G.CFG.LEVEL_REQ * 10);
t('matching does not bank         ', Math.round(G.BANK.wallet), 0);
t('matching fills the pot         ', G.pot, G.CFG.LEVEL_REQ * 10);
G.level = 5;
t('cash value is pot x multiplier ', G.cashValue(), 2000);
const w0 = G.BANK.wallet;
G.cashOut();
t('cashing out banks the full value', Math.round(G.BANK.wallet - w0), 2000);
t('cashing out ends the run        ', G.gameOver, true);
G.newRun(); G.gameOver = false; G.addScore(4000); G.level = 5;
const w1 = G.BANK.wallet, couldHaveHad = G.cashValue();
G.walkAway();
// Changed deliberately: the share is now multiplied like any other payout.
// Flat, this was 1000 whatever level you died on, and forfeiting the
// multiplier is what made declining a rescue cost 92% of the pot's worth.
t('a dead board keeps a quarter, multiplied', Math.round(G.BANK.wallet - w1),
  Math.round(4000 * G.upDeathKeep(5) * G.potMult(5)));
t('which is still a quarter of what stopping paid',
  Math.round(G.BANK.wallet - w1), Math.round(couldHaveHad * G.upDeathKeep(5)));
t('...and gets no multiplier       ', Math.round(G.BANK.wallet - w1) < couldHaveHad, true);
t('...and the pot is emptied       ', G.pot, 0);

// A run that has paid out must never pay again. Leaving the pot in place and
// saving the run let a reload restore it with gameOver false, so closing the
// tab on the CASHED OUT card minted money.
G.newRun(); G.gameOver = false; G.addScore(2000); G.level = 4;
const w2 = G.BANK.wallet;
G.cashOut();
const firstPay = G.BANK.wallet - w2;
t('cashing out pays once           ', firstPay > 0, true);
t('...and empties the pot          ', G.pot, 0);
G.gameOver = false;                       // pretend a reload cleared the flag
G.cashOut();
t('...and a second attempt pays nothing', Math.round(G.BANK.wallet - w2), Math.round(firstPay));

console.log('\n-- levelling up does not stop play --');
// There used to be a card here asking whether to bank or push on, and a reel
// spin behind it. Both interrupted every level. The decision did not go away,
// it became continuous: the cash-out button carries the live value and works
// at any moment, so banking is a choice the player makes when the board turns
// rather than when the game next asks.
G.newRun(); G.gameOver = false;
G.levelUp();
t('levelUp leaves the banner running', G.phase, 'banner');
t('...and never the choice overlay  ', G.phase === 'over', false);
t('...and the level actually went up', G.level, 2);
// the banner must hand straight back to play, not into an overlay or a spin.
// frame() caps dt at 50ms, so the banner is stepped rather than jumped.
let clock = performance.now();
for (let k = 0; k < 60 && G.phase === 'banner'; k++) { clock += 40; G.frame(clock); }
t('the banner ends                  ', G.phase === 'banner', false);
t('...not into the choice overlay   ', G.phase === 'over', false);
t('...and not into a reel spin      ', G.phase === 'spin', false);

// cashing out works mid-level, which is the whole point of removing the card
G.newRun(); G.gameOver = false; G.addScore(4000); G.level = 3;
const midWallet = G.BANK.wallet;
t('the pot is live mid-level  ', G.cashValue() > 0, true);
G.cashOut();
t('cashing out mid-level pays ', G.BANK.wallet > midWallet, true);
t('...and empties the pot     ', G.pot, 0);

console.log('\n-- rescue pricing doubles, then stops --');
G.newRun(); G.gameOver = false; G.addScore(10000); G.rescues = 0;
t('first rescue is a quarter ', G.rescueCost(), Math.round(G.pot * 0.25));
G.pot = 7500; G.rescues = 1;
t('second rescue is a half   ', G.rescueCost(), 3750);
t('second rescue is offered  ', G.canRescue(), true);
G.pot = 3750; G.rescues = 2;
t('third rescue is not offered', G.canRescue(), false);
t('two rescues beat dying     ', 0.375 > G.upDeathKeep(1), true);
const wr = G.BANK.wallet; G.pot = 5000; G.rescues = 0;
t('a rescue never touches the wallet', G.BANK.wallet, wr);

console.log('\n-- the slot: five reels that tumble --');
{
  const C = G.CFG, B = G.BANK, P = C.SLOT_PAYS, g = (...c) => c, X = 8;
  t('a price for everything but the bomb', P.length + '/' + C.SLOT_BAG.length, '8/9');
  t('nothing pays less than the bet     ', P.every(p => p.every(v => v >= 1)), true);
  t('longer always pays more            ', P.every(p => p[0] < p[1] && p[1] < p[2]), true);
  t('and always in whole dollars        ', C.SLOT_STAKES.every(s => P.flat().every(v => Number.isInteger(v * s))), true);
  t('two reels are not a win            ', G.slotWins([[0, 1, 2], [0, 3, 4], [5, 6, 7], [0, 0, 0], [0, 0, 0]]).length, 0);
  t('three from the left are            ', JSON.stringify(G.slotWins([[0, 1, 2], [3, 0, 4], [5, 6, 0], [1, 1, 1], [0, 0, 0]])), '[{"q":0,"len":3,"pay":1}]');
  t('three from the right are not       ', G.slotWins([[1, 2, 3], [4, 5, 6], [0, 5, 7], [0, 4, 6], [0, 5, 7]]).length, 0);
  t('it pays once, however many show    ', G.slotWins([[7, 7, 7], [7, 7, 7], [7, 7, 7], [7, 7, 7], [7, 7, 7]]).map(w => w.pay).join(), '75');
  t('two symbols can pay together       ', G.slotWins([[0, 1, 2], [0, 1, 3], [0, 1, 3], [4, 4, 4], [4, 4, 4]]).length, 2);
  t('bombs are not a match              ', G.slotWins([[X, X, X], [X, X, X], [X, X, X], [X, X, X], [X, X, X]]).length, 0);
  // the fall: winners go, the rest drop, the gaps fill from above
  const f = G.slotTumble([[0, 1, 2], [3, 0, 4], [5, 6, 0], [0, 1, 1], [2, 2, 2]], [{ q: 0, len: 3 }], () => 9);
  t('the rest falls into the gap        ', JSON.stringify(f.next), '[[9,1,2],[9,3,4],[9,5,6],[0,1,1],[2,2,2]]');
  t('and each knows how far it fell     ', JSON.stringify(f.from), '[[1,0,0],[1,1,0],[1,1,1],[0,0,0],[0,0,0]]');
  // a spin is one number, whole
  t('the same seed is the same spin     ', JSON.stringify(G.slotPlay(12345)), JSON.stringify(G.slotPlay(12345)));
  let N = 400000, won = 0, any = 0, up = 0, frees = 0, less = 0, bad = 0, ladder = 0, minFree = 1e9, drop = 0; const seen = new Array(9).fill(0);
  for (let i = 0; i < N; i++) {
    const p = G.slotPlay(i * 7919 + 1), b = p.turns[0]; won += p.pay; if (p.pay > 0) any++; if (p.pay > 1) up++; if (p.pay > 0 && p.pay < 1) less++;
    for (const c of b.grid) for (const q of c) seen[q]++;
    if ((b.bombs >= 3) !== (p.turns.length > 1)) bad++;
    b.steps.forEach((s, k) => { if (s.mult !== Math.min(k + 1, 3)) ladder++; });
    if (p.free) { frees++; minFree = Math.min(minFree, p.free); let m = 3; for (const u of p.turns.slice(1)) { for (const s of u.steps) { if (s.mult !== m) drop++; m++; } } }
  }
  const pc = x => 100 * x / N;
  t('returns what it says, give or take  ', Math.abs(pc(won) - C.SLOT_RTP) < 2.5, true);
  t('pays as often as it says            ', Math.abs(pc(any) - C.SLOT_ANY) < 1 && Math.abs(pc(up) - C.SLOT_AHEAD) < 1, true);
  t('no spin ever pays less than its bet ', less, 0);
  t('three bombs and only three bombs start free spins', bad, 0);
  t('about as often as it says           ', Math.abs(N / frees / C.SLOT_FREE_IN - 1) < .08, true);
  t('and they pay the least or more      ', minFree, C.SLOT_FREE_MIN);
  t('the ladder is 1, 2, 3 and stops     ', ladder, 0);
  t('in free spins it climbs and never drops', drop, 0);
  const bag = C.SLOT_BAG.reduce((a, b) => a + b, 0);
  t('every square is drawn from the bag  ', seen.every((n, q) => Math.abs(n / (N * 15) - C.SLOT_BAG[q] / bag) < .001), true);
  // the money, through the real machine
  const find = ok => { for (let s = 1; ; s++) if (ok(G.slotPlay(s))) return s; }, rnd0 = Math.random;
  const spin = seed => { Math.random = () => seed / 4294967296; G.slotSpinStart(); Math.random = rnd0; let k = 0; while (G.slot && k++ < 40000) G.slotStep(16); return k * 16; };
  B.stake = 50; B.wallet = 1000;
  const lose = find(p => !p.pay), even = find(p => p.pay === 1), win = find(p => p.pay >= 3 && !p.free), free = find(p => p.free);
  G.slotSpinStart(); const wAfter = B.wallet; G.slotSpinStart(); t('the bet leaves once                 ', wAfter + '/' + B.wallet, '950/950'); while (G.slot) G.slotStep(16);
  B.wallet = 1000; spin(lose); t('a losing spin costs the bet         ', B.wallet, 950);
  B.wallet = 1000; spin(even); t('an even one costs nothing           ', B.wallet, 1000);
  B.wallet = 1000; const ms = spin(win); t('a winning one pays what it came to   ', B.wallet, 950 + 50 * G.slotPlay(win).pay);
  B.wallet = 1000; spin(free); t('and free spins are paid with it      ', B.wallet, 950 + 50 * G.slotPlay(free).pay);
  // cut short
  B.wallet = 1000; Math.random = () => free / 4294967296; G.slotSpinStart(); Math.random = rnd0; for (let i = 0; i < 200; i++) G.slotStep(16);
  G.slot = null; G.cabRestore(); t('left in the middle, it is still paid ', B.wallet, 950 + 50 * G.slotPlay(free).pay);
  G.cabRestore(); t('...once                              ', B.wallet, 950 + 50 * G.slotPlay(free).pay);
  // the old machine
  B.wallet = 500; localStorage.setItem(G.CAB_KEY, JSON.stringify({ slot: { stake: 50, lines: 5, stops: [1, 2, 3] } })); G.cabRestore();
  t('a spin left on the three-reel comes back', B.wallet, 550);
  const keep = JSON.stringify(B); localStorage.setItem(G.SAVE_KEY, JSON.stringify({ ...B, wallet: 200, owned: ['builder', 'light'], dens: { cherry: 3 } })); G.bankLoad();
  t('Build your own strip is paid back    ', B.wallet + '/' + B.owned.join(), '15200/light');
  G.bankLoad(); t('...once                               ', B.wallet, 15200);
  Object.assign(B, JSON.parse(keep)); G.bankSave();
}
G.theme.symbols = 'casino'; t('the reels take the set\u2019s names     ', G.slotSymName(1), 'Diamonds');
t('BAR keeps its name under any set', G.slotSymName(6), 'BAR');
G.theme.symbols = 'classic';

console.log('\n-- upgrades: a pool you own, a loadout you carry --');
t('every upgrade has a unique id ', new Set(G.UPGRADES.map(u => u.id)).size, G.UPGRADES.length);
t('every upgrade costs cash      ', G.UPGRADES.every(u => u.cost > 0), true);
t('every upgrade says what it does', G.UPGRADES.every(u => u.name && u.blurb), true);
t('the loadout is capped at two  ', G.CFG.LOADOUT_MAX, 2);
G.loadout = [];
t('with nothing carried, covers start at the base', G.upCoversStart(), G.CFG.COVERS_START);
t('...layers at the base                        ', G.upCoverLayers(), G.CFG.COVER_LAYERS);
t('...rescues at the base                       ', G.upRescueMax(), G.CFG.RESCUE_MAX);
t('...a dead board keeps the base share         ', G.upDeathKeep(1), G.CFG.DEATH_KEEP);
t('...the multiplier steps at the base          ', G.upMultStep(), G.CFG.POT_MULT_STEP);
t('...targets grow at the base                  ', G.upReqGrowth(), G.CFG.REQ_GROWTH);
const base1 = G.levelReqFor(6), baseM = G.potMult(6);
G.loadout = ['light','thin'];
t('Light start cuts the opening covers', G.upCoversStart(), 1);
t('Thin covers cut the layers         ', G.upCoverLayers(), 1);
t('...and nothing else moved          ', G.upRescueMax(), G.CFG.RESCUE_MAX);
G.loadout = ['third','pockets'];
t('Third rescue raises the cap        ', G.upRescueMax(), 3);
t('Deep pockets keeps more on a death ', G.upDeathKeep(1), .45);
t('...and is better than dying plain  ', G.upDeathKeep(1) > G.CFG.DEATH_KEEP, true);
G.loadout = ['slowburn'];
t('Slow burn makes level 6 cheaper    ', G.levelReqFor(6) < base1, true);
G.loadout = ['steady'];
t('Steady climb pays more at level 6  ', G.potMult(6) > baseM, true);
G.loadout = ['headstart'];
t('Head start pays level 2 at level 1 ', G.potMult(1), 1 + G.CFG.POT_MULT_STEP);
G.loadout = [];
t('and clearing the loadout restores the base', G.potMult(6), baseM);
// the run must fix its own loadout, so the picker cannot reach a live run
G.BANK.owned = ['light','thin','steady']; G.BANK.loadout = ['light','steady'];
G.newRun();
t('newRun takes the loadout from the bank', G.loadout.slice().sort().join(), 'light,steady');
G.BANK.loadout = ['thin'];
t('...and changing the picker does not reach the run', G.loadout.slice().sort().join(), 'light,steady');
G.BANK.owned = []; G.BANK.loadout = ['light','steady','thin'];
G.newRun();
t('an unowned id is never carried', G.loadout.length, 0);
G.BANK.owned = ['light','thin','steady','pockets']; G.BANK.loadout = ['light','thin','steady','pockets'];
G.newRun();
t('and no more than the cap is carried', G.loadout.length, G.CFG.LOADOUT_MAX);
G.BANK.owned = []; G.BANK.loadout = []; G.loadout = [];

console.log('\n-- Five Dice: scoring --');
const D = (...v) => v;
t('three 4s scores in fours   ', G.diceScore('fours', D(4,4,4,2,1)), 12);
t('three of a kind sums all   ', G.diceScore('three', D(5,5,5,2,1)), 18);
t('...and pays nothing on two ', G.diceScore('three', D(5,5,2,3,1)), 0);
t('four of a kind sums all    ', G.diceScore('four', D(6,6,6,6,1)), 25);
t('full house is flat 25      ', G.diceScore('full', D(3,3,3,5,5)), 25);
t('five of a kind IS a full house', G.diceScore('full', D(4,4,4,4,4)), 25);
t('two pair is not a full house ', G.diceScore('full', D(3,3,5,5,1)), 0);
t('small straight 30          ', G.diceScore('small', D(2,3,4,5,5)), 30);
t('...needs four in a row     ', G.diceScore('small', D(2,3,4,6,6)), 0);
t('large straight 40          ', G.diceScore('large', D(2,3,4,5,6)), 40);
t('...is also a small straight', G.diceScore('small', D(2,3,4,5,6)), 30);
t('five of a kind 50          ', G.diceScore('five', D(2,2,2,2,2)), 50);
t('chance sums all            ', G.diceScore('chance', D(6,5,4,3,2)), 20);
t('an unrolled card scores 0  ', G.diceScore('chance', D(0,0,0,0,0)), 0);
const full = {}; for (const c of G.DICE_CATS) full[c.k] = 0;
t('thirteen boxes             ', G.DICE_CATS.length, 13);
full.sixes = 30; full.fives = 25; full.fours = 20; full.threes = 15; full.twos = 10; full.ones = 5;
t('upper section totals       ', G.diceUpper(full), 105);
t('...and earns the bonus     ', G.diceTotal(full), 105 + 35);
const thin = {}; for (const c of G.DICE_CATS) thin[c.k] = 0; thin.sixes = 12;
t('a thin upper gets no bonus ', G.diceTotal(thin), 12);
t('pay bands descend          ', G.diceTable().every((b, i, a) => !i || a[i-1][0] > b[0] && a[i-1][1] > b[1]), true);
t('under the floor pays zero  ', G.dicePayMult(149), 0);
t('the top band pays the most  ', G.dicePayMult(400), G.diceTable()[0][1]);

console.log('\n-- Bingo: the card and its lines --');
const bc = G.bingoCard();
t('25 cells                   ', bc.length, 25);
t('the centre is free         ', bc[G.bIdx(2,2)], 0);
let colsOk = true, dupes = false;
const allNums = [];
for (let col = 0; col < 5; col++) for (let row = 0; row < 5; row++) {
  if (col === 2 && row === 2) continue;
  const v = bc[G.bIdx(col,row)];
  if (v < col*15+1 || v > col*15+15) colsOk = false;
  if (allNums.indexOf(v) >= 0) dupes = true;
  allNums.push(v);
}
t('every column keeps its range', colsOk, true);
t('no number appears twice     ', dupes, false);
t('twelve lines                ', G.BINGO_LINES.length, 12);
t('every line is five cells    ', G.BINGO_LINES.every(L => L.length === 5), true);
t('every cell is on a line     ', [...Array(25).keys()].every(i => G.BINGO_LINES.some(L => L.indexOf(i) >= 0)), true);
t('no line repeats a cell      ', G.BINGO_LINES.every(L => new Set(L).size === 5), true);
t('four lines cross the centre ', G.BINGO_LINES.filter(L => L.indexOf(G.bIdx(2,2)) >= 0).length, 4);
t('one line pays 1x            ', G.bingoPayMult(1), 1);
t('no line pays nothing        ', G.bingoPayMult(0), 0);
t('seven lines pay as six      ', G.bingoPayMult(7), G.bingoPayMult(6));

console.log('\n-- music --');
t('A4 is 440                  ', Math.round(G.musHz('A4')), 440);
t('C4 is 262                  ', Math.round(G.musHz('C4')), 262);
t('A2 is two octaves below A4 ', Math.round(G.musHz('A2') * 4), 440);
t('sharps work                ', Math.round(G.musHz('A#4')), 466);
t('a rest is silent           ', G.musHz(null), 0);
t('and so is a bad note       ', G.musHz('H9'), 0);
for (const name of Object.keys(G.SONGS)) {
  const s = G.SONGS[name];
  t('song ' + name.padEnd(6) + ' has a tempo ', s.bpm > 40 && s.bpm < 200, true);
  t('song ' + name.padEnd(6) + ' patterns fit', s.ch.every(c => c.pat.length === s.steps), true);
  t('song ' + name.padEnd(6) + ' is audible  ', s.ch.every(c => c.vol > 0 && c.vol < .3), true);
  t('song ' + name.padEnd(6) + ' notes parse ',
    s.ch.every(c => c.pat.every(n => n === null || n === 'x' || G.musHz(n) > 20)), true);
  // nothing should sit where it will be shrill over a long session
  t('song ' + name.padEnd(6) + ' stays under 1.4kHz',
    s.ch.every(c => c.pat.every(n => !n || n === 'x' || G.musHz(n) < 1400)), true);
}
t('the calm piece plays unless asked', G.musOwn('cozy') + G.musOwn('lively') + G.musOwn('look'), 'floorboardfloor');

console.log('\n-- the jukebox --');
{
  const ids = Object.keys(G.TUNES), sets = Object.keys(G.SYMBOLSETS);
  let bad = [], high = 0, busiest = 0;
  for (const id of ids) {
    const T = G.TUNES[id], ev = G.tuneRead(id);
    if (!ev.length || sets.indexOf(T.set) < 0 || !T.name || !T.by || !/\d{4}/.test(T.year)) bad.push(id);
    if (+T.year.match(/\d{4}/)[0] > 1930) bad.push(id + ' is too new to be free');
    if (!ev.some(e => e.lead)) bad.push(id + ' has no tune in it');
    let was = -1;
    for (const e of ev) {
      if (!(e.t >= was) || !(e.d > 0) || !isFinite(e.n)) { bad.push(id + ' note'); break; }
      was = e.t; high = Math.max(high, G.tuneHz(e.n));
    }
    busiest = Math.max(busiest, ev.length / (was * 60 / T.bpm));
    if (/[^\x20-\x7e]/.test(T.bars)) bad.push(id + ' has odd characters');
  }
  t('every one reads back        ', bad.join(), '');
  t('none goes above 1.4kHz      ', high < 1400, true);
  t('none is a blizzard of notes ', busiest < 18, true);
  t('every look brings a song    ', sets.filter(s => !G.tuneOf(s).length).join(), '');
  t('a shared song has a shelf    ', ids.filter(i => G.TUNES[i].shelf && (G.STATE_REGIONS[G.TUNES[i].shelf] || []).indexOf(G.TUNES[i].set) < 0).join(), '');
  t('no song is in two looks     ', new Set(ids.map(i => G.TUNES[i].name)).size, ids.length);
  // a song is yours with its look, and then goes with anything
  const own = G.theme.owned.symbols.slice(), was = G.theme.symbols, un = G.theme.unlockAll, day = G.todayTry && G.todayTry();
  G.theme.unlockAll = false; G.theme.owned.symbols = ['classic']; G.theme.symbols = 'classic';
  const far = sets.find(s => s !== 'classic' && !G.canWear('symbols', s)), song = G.tuneOf(far)[0];
  t('a song waits for its look   ', G.tuneMine(song) || G.tuneChoice(song) !== null, false);
  t('the first look has its own  ', G.tuneChoice('look').join(), G.tuneOf('classic').join());
  G.theme.owned.symbols.push(far);
  t('then plays with any look    ', G.tuneChoice(song).join() + '/' + G.theme.symbols, song + '/classic');
  G.theme.symbols = far;
  t('matching follows the look   ', G.tuneChoice('look').join(), G.tuneOf(far).join());
  t('all my songs is only mine   ', G.tuneChoice('mine').every(G.tuneMine) && G.tuneChoice('mine').indexOf(song) >= 0, true);
  G.theme.owned.symbols = own; G.theme.symbols = was; G.theme.unlockAll = un;
  t('our own pieces are not songs', G.tuneChoice('cozy') === null && G.tuneChoice('lively') === null, true);
  t('junk in a save is refused   ', G.tuneOk('constructor') || G.tuneOk(undefined) || G.tuneOk('bars'), false);
  const slow = G.tuneBpm(G.TUNES.maple); G.BANK.brisk = true;
  t('gentle is slower            ', slow < G.tuneBpm(G.TUNES.maple) && G.tuneBpm(G.TUNES.maple) === G.TUNES.maple.bpm, true); G.BANK.brisk = false;
  // the openings anyone could hum, straight from the packed notes
  const NM = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
  const hum = (id, n, up) => G.tuneRead(id).filter(e => e.lead).slice(0, n).map(e => NM[(e.n + up + 120) % 12]).join(' ');
  t('Fur Elise is Fur Elise      ', hum('elise', 9, 5), 'E D# E D# E B D C A');
  t('Ode to Joy is Ode to Joy    ', hum('ode', 5, 0), 'B B C D D');
  t('Wenceslas is Wenceslas      ', hum('wenceslas', 7, 0), 'A A A B A A E');
  t('Twinkle is Twinkle          ', hum('twinkle', 14, 0), 'C C G G A A G F F E E D D C');
  t('Silent Night is Silent Night', hum('silent', 4, 0), 'F G F D');
}

t('board upgrades are carried', G.isLoadoutUp(G.upgradeById('light')), true);

console.log('\n-- the cabinet modes: a choice of rhythm, not of value --');
t('bingo offers three draws', G.CFG.BINGO_BALL_CHOICES.length, 3);
t('dice offers two          ', G.CFG.DICE_ROLL_CHOICES.length, 2);
for (const n of G.CFG.BINGO_BALL_CHOICES) {
  const m = G.CFG.BINGO_MODES[n];
  t('bingo ' + n + ' states a return near the rest', Math.abs(m.rtp - 99.2) < .4, true);
  const ks = Object.keys(m.pays).map(Number).sort((a,b) => a-b);
  t('bingo ' + n + ' pays rise with lines       ', ks.every((k,i,a) => !i || m.pays[k] >= m.pays[a[i-1]]), true);
}
t('the long draw pays from more than one line', Math.min.apply(null, Object.keys(G.CFG.BINGO_MODES[50].pays).map(Number)) > 1, true);
t('the short draw pays the biggest top prize ',
  G.CFG.BINGO_MODES[30].pays[3] > G.CFG.BINGO_MODES[50].pays[7], true);
for (const n of G.CFG.DICE_ROLL_CHOICES) {
  const m = G.CFG.DICE_MODES[n];
  // the dice cabinet publishes a RANGE, not one figure: skill moves the money,
  // so a single number would be true for nobody. Both ends are measured.
  t('dice ' + n + ' rolls publishes plain play near 90', Math.abs(m.plain - 90) < 1.5, true);
  t('dice ' + n + ' rolls publishes skilled play over 100', m.well > 100 && m.well < 130, true);
  t('dice ' + n + ' rolls says skill is worth 20+ points', m.well - m.plain > 20, true);
  t('dice ' + n + ' rolls has descending bands        ',
    m.table.every((b,i,a) => !i || (a[i-1][0] > b[0] && a[i-1][1] >= b[1])), true);
}
t('a fourth roll raises every band',
  G.CFG.DICE_MODES[4].table.every((b, i) => b[0] > G.CFG.DICE_MODES[3].table[i][0]), true);
// without the unlock, neither choice is reachable
G.BANK.owned = []; G.BANK.balls = 30; G.BANK.rolls = 4;
t('locked, bingo stays on the shipped draw', G.bingoBalls(), G.CFG.BINGO_BALLS);
t('locked, dice stays on three rolls      ', G.diceRolls(), 3);
G.BANK.owned = ['draw', 'fourth'];
t('unlocked, the bingo choice takes       ', G.bingoBalls(), 30);
t('unlocked, the dice choice takes        ', G.diceRolls(), 4);
t('...and the dice table moves with it    ', G.diceTable()[0][0], G.CFG.DICE_MODES[4].table[0][0]);
G.BANK.owned = []; G.BANK.balls = 40; G.BANK.rolls = 3;

console.log('\n-- Bingo return, simulated against the shipped card and table --');
{
  // SEEDED, deliberately. An unseeded run of this is flaky at any tolerance
  // worth having: the 150x and 55x bands land a handful of times in 40,000
  // cards and on their own move the measured return by a point or more, so the
  // honest choices are a huge sample or a fixed seed. A fixed seed makes it a
  // real regression test -- change the card, the lines or the paytable and the
  // number moves -- instead of a coin flip that fails one run in five.
  // mulberry32. The first version of this was a hand-rolled xorshift whose
  // output was taken as (seed % 1000000) / 1000000, and that modulo biased the
  // RARE outcomes -- which are precisely the ones carrying the return. It read
  // 93.16% against a true 94.9%, and the hit rate looked right the whole time,
  // which is how it hid. A test's own randomness has to be better than the
  // thing it measures.
  let seed = 0x5bd1e995;
  const rand = () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const N = 150000; let tot = 0, any = 0, lineTally = 0;
  for (let k = 0; k < N; k++) {
    // the card, built the way bingo.js builds it but off the seeded source
    const cells = new Array(25);
    for (let col = 0; col < 5; col++) {
      const pool = []; for (let n = col*15+1; n <= col*15+15; n++) pool.push(n);
      for (let i = pool.length-1; i > 0; i--) { const j = Math.floor(rand()*(i+1)); const x = pool[i]; pool[i]=pool[j]; pool[j]=x; }
      for (let row = 0; row < 5; row++) cells[G.bIdx(col,row)] = pool[row];
    }
    cells[G.bIdx(2,2)] = 0;
    const pool = []; for (let n = 1; n <= 75; n++) pool.push(n);
    for (let i = pool.length-1; i > 0; i--) { const j = Math.floor(rand()*(i+1)); const x = pool[i]; pool[i]=pool[j]; pool[j]=x; }
    const drawn = new Set(pool.slice(0, G.bingoBalls()));
    const daub = cells.map(v => v === 0 || drawn.has(v));
    let lines = 0;
    for (const L of G.BINGO_LINES) if (L.every(i => daub[i])) lines++;
    const m = G.bingoPayMult(lines);
    tot += m; if (m) any++; if (lines === 1 || lines === 2) lineTally++;
  }
  const rtp = 100 * tot / N, hit = 100 * any / N;
  // 150,000 rather than 40,000: at the smaller sample the seeded draw landed
  // 2.2 points off the stated figure, and the fix for that is more cards, not
  // a looser bound. The stated figure itself comes from 300,000.
  // the published figures are now exact, so the simulation only has to agree
  // with them to within its own noise
  t('measured return is within 1 point of the figure on the cabinet',
    Math.abs(rtp - G.bingoMode().rtp) < 1, true);
  t('a card pays at all roughly 45 times in 100', Math.abs(hit - 45) < 1.5, true);
  t('each mode publishes its own return, not a shared one',
    new Set(G.CFG.BINGO_BALL_CHOICES.map(n => G.CFG.BINGO_MODES[n].rtp)).size, 3);
  t('the three returns sit within half a point of each other',
    Math.max.apply(null, G.CFG.BINGO_BALL_CHOICES.map(n => G.CFG.BINGO_MODES[n].rtp)) -
    Math.min.apply(null, G.CFG.BINGO_BALL_CHOICES.map(n => G.CFG.BINGO_MODES[n].rtp)) < .5, true);
  t('one or two lines lands 41-43 times in 100', Math.abs(100*lineTally/N - 41.9) < 1.2, true);
  console.log('        (measured ' + rtp.toFixed(1) + '%, pays on ' + hit.toFixed(1) + '% of cards)');
}

/* --- three 7s in a row, and a 777 piece that actually fires --- */
{
  const { idx } = G;
  const plain = () => { const b = []; for (let i = 0; i < N; i++) b.push({ kind:'sym', sym: i % S }); return b; };
  const withSevens = cells => { const b = plain(); for (const i of cells) b[i] = { kind:'seven' }; return b; };

  G.newRun(); G.gameOver = false;
  G.board = withSevens([idx(2,3), idx(3,3), idx(4,3)]);
  t('three 7s across are found      ', (G.sevenLine()||[]).length, 3);
  G.board = withSevens([idx(5,1), idx(5,2), idx(5,3), idx(5,4)]);
  t('four 7s down are found         ', (G.sevenLine()||[]).length, 4);
  G.board = withSevens([idx(1,1), idx(2,1)]);
  t('two 7s are not a row           ', G.sevenLine(), null);
  G.board = withSevens([idx(0,0), idx(2,0), idx(4,0)]);
  t('spread-out 7s are not a row    ', G.sevenLine(), null);
  G.board = plain();
  t('a board with no 7s is not a row', G.sevenLine(), null);

  // it pays three jackpots plus the level target, and hands a rescue back
  G.board = withSevens([idx(2,3), idx(3,3), idx(4,3)]);
  G.rescues = 1;
  const s0 = G.score, p0 = G.pot, c0 = G.counts.sevenRow;
  G.fireSevenRow(G.sevenLine());
  t('a 7 row pays 3 jackpots + level', G.score - s0, G.CFG.BONUS.triple7 * 3 + G.levelReq);
  t('...into the pot, not the bank   ', G.pot - p0, G.score - s0);
  t('...hands one rescue back        ', G.rescues, 0);
  t('...is counted                   ', G.counts.sevenRow - c0, 1);
  t('...and consumes the 7s          ', G.board.filter(x => x && x.kind === 'seven').length, 0);

  // with no rescue taken yet there is nothing to hand back, and it must not go negative
  G.board = withSevens([idx(2,3), idx(3,3), idx(4,3)]);
  G.rescues = 0;
  G.fireSevenRow(G.sevenLine());
  t('no rescue to give back          ', G.rescues, 0);

  // specialCells has no triple7 case, which is why afterSwap routes around it
  t('specialCells has no 777 case    ', G.specialCells('triple7', idx(3,3), null).length, 0);
}

/* --- the block pass runs AFTER the ladder, not during grouping --- */
console.log('\n-- the block rung keeps to its own lane --');
{
  // a clean 2x3 block: two lone threes side by side, nothing crossing
  setup([[1,1],[2,1],[3,1],[1,2],[2,2],[3,2]], 0);
  t('a 2x3 block is one bomb            ', kinds(true), 'bomb');

  // a staggered pair that still encloses a 2x2
  setup([[1,1],[2,1],[3,1],[2,2],[3,2],[4,2]], 0);
  t('a staggered pair enclosing a block ', kinds(true), 'bomb');

  // offset so far that no 2x2 is enclosed: two separate nothing-matches
  setup([[0,1],[1,1],[2,1],[3,2],[4,2],[5,2]], 0);
  t('two threes with no overlap         ', kinds(true), ',');

  // An L -- a horizontal three crossing a vertical three -- with a parallel
  // three beside the horizontal arm. The side-by-side join used to sweep the
  // parallel run into the L's group: seven cells, both axes, so a Triple BAR.
  // It must be a Double from the L plus an ordinary clear from the three.
  // arm goes up from (1,3); the parallel three sits on row 4, offset so it
  // shares no column with the arm -- otherwise it lengthens the arm to four
  // and the test is measuring the wrong shape
  setup([[1,3],[2,3],[3,3], [1,1],[1,2], [2,4],[3,4],[4,4]], 0);
  const k = kinds(true);
  t('an L keeps its own group           ', k.indexOf('bar3') < 0, true);
  t('...and spawns a Double             ', k.indexOf('bar2') >= 0, true);

  // a 2x4 block is still two Single BARs, as designed
  setup([[1,1],[2,1],[3,1],[4,1],[1,2],[2,2],[3,2],[4,2]], 0);
  t('a 2x4 block is two Single BARs     ', kinds(true), 'bar1,bar1');
}

/* --- the comfort ceiling on the sound --- */
console.log('\n-- the sound stays where older ears are comfortable --');
{
  // The doc has claimed "nothing above 1,400Hz" as a comfort commitment and
  // nothing has ever checked it. Every PITCHED sound does stay under that;
  // the one exception is the music hi-hat, which is filtered noise rather than
  // a pitch. It is asserted here so that raising it is a deliberate act.
  const fs2 = require('fs');
  const mus = fs2.readFileSync('music.js', 'utf8');
  const hats = (mus.match(/highpass';\s*\w+\.frequency\.value\s*=\s*(\d+)/g) || [])
    .map(s => Number(s.match(/(\d+)\s*$/)[1]));
  t('the hi-hat is the only high-pass  ', hats.length, 1);
  t('...and sits where it was measured ', hats[0], 5200);
  const hatVol = (mus.match(/type:\s*'noise',\s*vol:\s*([\d.]+)/) || [])[1];
  t('...at well under 2% volume        ', Number(hatVol) < .02, true);

  // every pitched note in every song, through the real note-to-frequency map
  let top = 0, where = '';
  for (const name of Object.keys(G.SONGS)) {
    const s = G.SONGS[name];
    for (const ch of (s.ch || [])) {
      if (ch.type === 'noise') continue;
      for (const step of (ch.pat || [])) {
        // notes are names ('A2', 'E4'), not numbers -- filtering for numbers
        // skipped every one of them and the test passed on an empty walk
        for (const n of (Array.isArray(step) ? step : [step])) {
          if (typeof n !== 'string' || !n) continue;
          const hz = G.musHz(n);
          if (typeof hz === 'number' && hz > top) { top = hz; where = name + ' (' + n + ')'; }
        }
      }
    }
  }
  console.log('        (highest pitched note in the music: ' + Math.round(top) + ' Hz, in ' + where + ')');
  t('the walk actually found notes     ', top > 100, true);
  t('no pitched note goes above 1,400Hz', top <= 1400, true);
}

/* --- floating scores --- */
console.log('\n-- what a swap was worth, said out loud --');
{
  const { idx } = G;
  G.newRun(); G.gameOver = false; G.floaters = [];
  G.addFloat([idx(2,3), idx(3,3), idx(4,3)], 120, 1);
  t('a clear raises one floater      ', G.floaters.length, 1);
  t('...centred on the cells cleared ', G.floaters[0].c, 3);
  t('...on their row                 ', G.floaters[0].r, 3);
  t('...carrying the amount          ', G.floaters[0].amount, 120);

  G.addFloat([idx(1,1)], 450, 3);
  t('a cascade carries its multiplier', G.floaters[1].mult, 3);

  // nothing is raised for a clear that paid nothing, or for no cells at all
  G.floaters = [];
  G.addFloat([idx(1,1)], 0, 1);
  G.addFloat([], 500, 1);
  G.addFloat(null, 500, 1);
  t('nothing is raised for no payout ', G.floaters.length, 0);

  // a long cascade must not grow the list without bound
  for (let i = 0; i < 200; i++) G.addFloat([idx(0,0)], 10, 1);
  t('the list stays bounded          ', G.floaters.length <= 24, true);

  // through the REAL path: the number that floats must be the number that was
  // scored, or the game is telling the player something that did not happen
  G.newRun(); G.gameOver = false; G.floaters = [];
  setup([[1,3],[2,3],[3,3]], 0);
  const before = G.score;
  G.stepResolve(true);
  t('a real clear raises one floater ', G.floaters.length, 1);
  t('...and it says what was scored  ', G.floaters[0].amount, G.score - before);
  t('...which is three cells of base ', G.score - before, 3 * G.CFG.BASE_POINTS);
}

/* --- the roulette's published return --- */
console.log('\n-- roulette: the one cabinet nothing was guarding --');
{
  // Every other cabinet's return is measured in this suite; roulette's was
  // asserted on the floor and checked nowhere. A payout one short, or a bet
  // covering the wrong count of numbers, would have been invisible.
  t('the wheel has 37 pockets, one zero', G.ROU_WHEEL.length, 37);
  const key = b => b.type + ':' + b.nums.slice().sort((x,y)=>x-y).join(',');
  const have = new Set(), bets = [];
  for (let n = 0; n <= 36; n++)
    for (const b of G.rouBetsFor(n)) if (!have.has(key(b))) { have.add(key(b)); bets.push(b); }
  for (const b of G.ROU_OUTSIDE()) if (!have.has(key(b))) { have.add(key(b)); bets.push(b); }
  t('every bet on the table is reachable', bets.length > 100, true);

  const EXPECT = { straight:1, split:2, street:3, corner:4, sixline:6, column:12, dozen:12, even:18 };
  let wrongCount = 0, offTable = 0, worst = 100, best = 0;
  for (const b of bets) {
    if (EXPECT[b.type] !== b.nums.length) wrongCount++;
    let ret = 0; for (let p = 0; p < 37; p++) for (let q = 0; q < 37; q++) ret += G.rouReturn([{ bet: b, amount: 1 }], p, q); ret /= 13.69;
    if (Math.abs(ret - 99.927) > .01) offTable++;
    if (ret < worst) worst = ret;
    if (ret > best) best = ret;
  }
  t('every bet covers the right count  ', wrongCount, 0);
  t('every bet returns the same        ', Math.round((best - worst) * 1000), 0);
  t('...and that figure is what it says', Math.abs(worst - G.rouRtp(1, 35)) < .01, true);
  t('no bet beats the house            ', best < 100, true);
  console.log('        (all ' + bets.length + ' bets return ' + worst.toFixed(3) + '%)');
}

/* --- the scratchers --- */
console.log('\n-- the scratchers, and the trick they refuse --');
{
  for (const kind of ['card', 'tab']) {
    const spec = G.CFG.SCRATCH[kind], S = G.CFG.SYMS;
    const stated = spec.prizes.reduce((a, [m, p]) => a + m * p, 0);
    t(`${spec.name.padEnd(12)} returns 99% exactly`, Math.abs(stated - .99) < .0005, true);
    t(`${spec.name.padEnd(12)} prizes climb        `,
      spec.prizes.every((p, i) => i === 0 || p[0] > spec.prizes[i-1][0]), true);
    t(`${spec.name.padEnd(12)} rarer prizes pay more`,
      spec.prizes.every((p, i) => i === 0 || p[1] < spec.prizes[i-1][1]), true);
    t(`${spec.name.padEnd(12)} has a symbol per prize`, spec.prizes.length <= S, true);

    // every layout must agree with the prize it was drawn for: a win shows
    // exactly three of the winning symbol, a loss shows three of nothing
    let bad = 0;
    for (const [mult] of spec.prizes.concat([[0]])) {
      for (let i = 0; i < 300; i++) {
        const cells = G.scLayout(kind, mult);
        if (cells.length !== spec.cells) { bad++; continue; }
        const c = new Array(S).fill(0);
        for (const x of cells) c[x]++;
        const trip = c.filter(v => v >= 3).length;
        if (mult === 0) { if (trip !== 0) bad++; }
        else {
          const sym = Math.min(S - 1, spec.prizes.findIndex(p => p[0] === mult));
          if (trip !== 1 || c[sym] !== 3) bad++;
        }
      }
    }
    t(`${spec.name.padEnd(12)} layouts match their prize`, bad, 0);
  }

  // The one that matters. A losing card must show two of the top symbol as
  // often as chance says and no more: seeding that pair is how real
  // scratchcards manufacture the feeling of nearly winning.
  const spec = G.CFG.SCRATCH.card, S = G.CFG.SYMS, top = spec.prizes.length - 1;
  const rate = arr => { let n = 0; for (const c of arr) if (c[top] === 2) n++; return n / arr.length; };
  const made = [], chance = [];
  for (let i = 0; i < 6000; i++) {
    const c = new Array(S).fill(0);
    for (const x of G.scLayout('card', 0)) c[x]++;
    made.push(c);
  }
  while (chance.length < 6000) {
    const c = new Array(S).fill(0);
    for (let k = 0; k < spec.cells; k++) c[Math.floor(Math.random() * S)]++;
    if (c.every(v => v < 3)) chance.push(c);      // conditioned only on not winning
  }
  const gap = Math.abs(rate(made) - rate(chance));
  console.log('        (losing cards with two of the top symbol: ' +
    (rate(made) * 100).toFixed(1) + '% made, ' + (rate(chance) * 100).toFixed(1) + '% by chance)');
  t('losing cards are not seeded with near misses', gap < .035, true);
}

/* ---------- the date, and what is made from it ---------- */
{
  const store = {};
  global.localStorage = {
    getItem: k => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: k => { delete store[k]; }
  };
  t('a day is written the same way for everybody', G.todayKey(new Date('2027-03-14T15:00Z')), '2027-03-14');
  t('and the words give the same number every time', G.dayHash('a') === G.dayHash('a') && G.dayHash('a') !== G.dayHash('b'), true);
}


// test.js carries its own copy of the stub so it can eval the game in this
// scope. _stubs.js is the same stub for the other harnesses, and the two have
// now drifted once -- a `children` list added here and not there. Catch it.
{
  const mine = fs.readFileSync(__dirname + '/test.js', 'utf8').match(/const elStub = [\s\S]*?\n\s*get: \(t, k\)/);
  const theirs = fs.readFileSync(__dirname + '/../tools/_stubs.js', 'utf8').match(/const elStub = [\s\S]*?\n\s*get: \(t, k\)/);
  t('the two copies of the DOM stub still match',
    !!mine && !!theirs && mine[0] === theirs[0], true);
}


/* ---------- chain reactions between specials ---------- */
{
  const { CFG, newSpec, newSym, idx, counts, beginClear, specialCells } = G;
  const put = (grid) => { for (let i = 0; i < N; i++) grid[i] = newSym(); };

  // A Double BAR clears its row. Park a bomb in that row, well away from it so
  // the two are not adjacent (adjacent Doubles have their own cross rule).
  // Before this change the bomb was deleted where it stood; now it goes off,
  // and its 3x3 reaches rows the Double never touched.
  {
    const b = []; put(b); G.board = b;
    const at = idx(0, 3), bombAt = idx(4, 3);
    b[at] = newSpec('bar2'); b[bombAt] = newSpec('bomb');
    const before = counts.chain;
    beginClear(specialCells('bar2', at), new Set([at]));
    t('a blast sets off a special it swallows', counts.chain - before, 1);
    // the Double only ever touches row 3; rows 2 and 4 are the bomb's doing
    const queued = new Set(G.clearList.map(c => c.i));
    t('and the chained bomb reaches above its row', queued.has(idx(4, 2)), true);
    t('and below it', queued.has(idx(4, 4)), true);
    t('while the Double alone would not have', specialCells('bar2', at).indexOf(idx(4, 2)), -1);
  }

  // The 7s cannot be destroyed by a blast, because firing one starts a spin
  // and a spin cannot happen mid-clear.
  {
    const b = []; put(b); G.board = b;
    const at = idx(0, 3), sevenAt = idx(5, 3);
    b[at] = newSpec('bar2'); b[sevenAt] = newSpec('seven');
    const before = counts.chain;
    beginClear(specialCells('bar2', at), new Set([at]));
    t('a 7 caught in a blast survives it', G.board[sevenAt] && G.board[sevenAt].kind, 'seven');
    t('and does not count as a chain', counts.chain - before, 0);
  }

  // The special that started it all must not fire twice.
  {
    const b = []; put(b); G.board = b;
    const at = idx(0, 3);
    b[at] = newSpec('bar2');
    const before = counts.chain;
    beginClear(specialCells('bar2', at), new Set([at]));
    t('the special that started it does not re-fire', counts.chain - before, 0);
  }

  // Two bombs in reach of each other chain, and the whole thing terminates.
  {
    const b = []; put(b); G.board = b;
    const at = idx(2, 2);
    b[at] = newSpec('bomb');
    b[idx(3, 3)] = newSpec('bomb');
    b[idx(4, 4)] = newSpec('bomb');
    const before = counts.chain;
    beginClear(specialCells('bomb', at), new Set([at]));
    t('bombs in reach chain through each other', counts.chain - before, 2);
  }

  // Every pair of specials has a blast of its own, each bigger than the two of
  // them apart, and it reads the same swapped sideways or up and down.
  {
    const full = () => { const b = []; for (let i = 0; i < N; i++) { b[i] = newSym(); b[i].sym = i % 6; } return b; };
    const size = (a, c) => { const b = full(); G.board = b; b[idx(3, 3)] = newSpec(a); b[idx(3, 4)] = newSpec(c); return G.comboBlast(a, c, idx(3, 4)).cells.length; };
    t('two Triples take the whole board', size('bar3', 'bar3'), N);
    t('two bombs take a 5 by 5', size('bomb', 'bomb'), 25);
    t('a bomb and a Double take three rows', size('bomb', 'bar2'), 24);
    t('the order of a pair does not matter', size('bar2', 'bar3') === size('bar3', 'bar2') && size('bomb', 'bar3') === size('bar3', 'bomb'), true);
    t('a Triple with anything beats a Triple alone', size('bar2', 'bar3') > 20 && size('bomb', 'bar3') > 20, true);
    const b = full(); G.board = b; b[idx(3, 3)] = newSpec('bar3'); b[idx(3, 4)] = newSpec('bar3'); b[idx(6, 6)] = newSpec('seven');
    const cb = G.comboBlast('bar3', 'bar3', idx(3, 4)); beginClear(cb.cells, new Set([idx(3, 3), idx(3, 4)]), { at: idx(3, 4), name: cb.name });
    t('and the whole board still leaves a 7 standing', G.clearList.length === N - 1 && G.board[idx(6, 6)].kind, 'seven');
    t('the far corner goes after the near tile', G.clearList.find(e => e.i === idx(0, 0)).d > G.clearList.find(e => e.i === idx(3, 5)).d, true);
  }

  t('the chain is capped', typeof CFG.CHAIN_CAP === 'number' && CFG.CHAIN_CAP > 0, true);
}


/* ---------- abilities: the upgrades you press ---------- */
{
  const { CFG, newSym, idx, tryMove, swapLegal, hasCharge, spendCharge,
          refillAbilities, upgradeById, isAbility, BANK, colOf, rowOf } = G;

  t('Nudge is marked as an ability', isAbility(upgradeById('nudge')), true);
  t('and the numeric ones are not', isAbility(upgradeById('steady')), false);

  // A board with no match anywhere, so an ordinary swap would bounce back.
  const flat = [];
  for (let i = 0; i < N; i++) flat[i] = newSym((colOf(i) + 2 * rowOf(i)) % CFG.SYMS);
  G.board = flat;
  // Don't assume a pattern leaves no match -- find a swap that really is
  // illegal on the board as built, which is the thing being tested.
  let a = -1, b = -1;
  for (let i = 0; i < N && a < 0; i++) {
    for (const j of [i + 1, i + CFG.COLS]) {
      if (j >= N || colOf(j) - colOf(i) !== (j === i + 1 ? 1 : 0)) continue;
      if (!swapLegal(i, j, true)) { a = i; b = j; break; }
    }
  }
  t('the board offers a swap that makes no match', a >= 0, true);
  G.setPhase('idle'); G.gameOver = false;
  tryMove(a, b, false);
  t('an ordinary swap of it is set to revert', G.swapRevert, true);

  G.setPhase('idle');
  tryMove(a, b, true);
  t('a forced swap is not', G.swapRevert, false);

  // Charges: one a level, spent on use, back at the next level.
  BANK.owned = ['nudge']; BANK.loadout = ['nudge'];
  G.newRun();
  t('the charge is there at the start of a run', hasCharge('nudge'), true);
  spendCharge('nudge');
  t('and gone once used', hasCharge('nudge'), false);
  spendCharge('nudge');
  t('using it twice does not go negative', G.abilitySpent.length, 1);
  refillAbilities();
  t('a new level brings it back', hasCharge('nudge'), true);

  // An ability you do not own gives no charge, however the state is poked.
  BANK.owned = []; BANK.loadout = [];
  G.newRun();
  t('an ability you do not carry has no charge', hasCharge('nudge'), false);
}


/* ---------- the pocket ---------- */
{
  const { CFG, newSym, newSpec, idx, pocketTap, canLift, canPlace,
          refillAbilities, BANK, hasCharge } = G;
  BANK.owned = ['pocket']; BANK.loadout = ['pocket'];
  G.newRun();
  G.covers = new Array(N).fill(0);
  for (let i = 0; i < N; i++) G.board[i] = newSym(i % CFG.SYMS);

  t('a new run starts with an empty pocket', G.pocket, null);
  t('and a lift available', canLift(), true);
  t('but nothing to place', canPlace(), false);

  // lifting an ordinary tile does nothing at all
  const plain = idx(1, 1);
  G.armed = 'pocket'; pocketTap(plain);
  t('an ordinary tile cannot be lifted', G.pocket, null);
  t('and the charge is not spent for trying', hasCharge('pocket'), true);

  // lifting a special
  const at = idx(3, 3);
  G.board[at] = newSpec('bar2');
  G.armed = 'pocket'; pocketTap(at);
  t('a special goes into the pocket', G.pocket, 'bar2');
  t('and leaves an ordinary tile behind', G.board[at].kind, 'sym');
  t('the lift spends the charge', hasCharge('pocket'), false);
  t('and disarms, so the next tap is a normal move', G.armed, null);

  // holding it, a second lift is not offered even with a charge
  refillAbilities();
  t('a full pocket cannot lift again', canLift(), false);
  t('but it can always place', canPlace(), true);

  // placing onto a special is refused rather than destroying it
  const occupied = idx(5, 5);
  G.board[occupied] = newSpec('bomb');
  G.armed = 'pocket'; pocketTap(occupied);
  t('placing onto another special is refused', G.pocket, 'bar2');
  t('and the piece already there survives', G.board[occupied].kind, 'bomb');

  // placing on an ordinary tile
  const dest = idx(6, 2);
  G.armed = 'pocket'; pocketTap(dest);
  t('placing puts the special back', G.board[dest].kind, 'bar2');
  t('and empties the pocket', G.pocket, null);

  // a covered tile is out of bounds both ways
  G.board[idx(0, 0)] = newSpec('bar3');
  G.covers[idx(0, 0)] = 2;
  G.armed = 'pocket'; pocketTap(idx(0, 0));
  t('a special under a cover cannot be lifted', G.pocket, null);

  // and the pocket does not survive into a new run
  G.pocket = 'seven';
  G.newRun();
  t('a new run empties the pocket', G.pocket, null);
}


/* ---------- three 7s, completed by a swap ---------- */
{
  const { CFG, newSym, newSpec, idx, counts, afterSwap, sevenLine } = G;
  const clean = () => { const b = []; for (let i = 0; i < N; i++) b[i] = newSym(i % CFG.SYMS); G.board = b;
                        G.covers = new Array(N).fill(0); };

  // Two 7s stacked, and a third sitting beside the gap below them. Swapping it
  // in completes a vertical line of three. Reported from a real playtest: it
  // fired one 7 as an ordinary spin and left the other two on the board.
  clean();
  const a = idx(4, 1), b2 = idx(4, 2), gap = idx(4, 3), src = idx(5, 3);
  G.board[a] = newSpec('seven'); G.board[b2] = newSpec('seven');
  G.board[src] = newSpec('seven');
  t('no line before the swap', sevenLine(), null);

  const before = counts.sevenRow;
  G.setPhase('swap'); G.gameOver = false;
  G.swapA = src; G.swapB = gap;
  afterSwap();
  t('completing a line of three 7s by swapping fires the super power',
    counts.sevenRow - before, 1);

  // and horizontally, which was never broken but is worth pinning
  clean();
  const h = [idx(1, 5), idx(2, 5), idx(4, 5)];
  G.board[h[0]] = newSpec('seven'); G.board[h[1]] = newSpec('seven');
  G.board[h[2]] = newSpec('seven');
  const before2 = counts.sevenRow;
  G.setPhase('swap');
  G.swapA = h[2]; G.swapB = idx(3, 5);
  afterSwap();
  t('and the same sideways', counts.sevenRow - before2, 1);

  // two 7s alone must still be an ordinary pair, not a super power
  clean();
  G.board[idx(0, 0)] = newSpec('seven'); G.board[idx(0, 1)] = newSpec('seven');
  t('two 7s in a line are not three', sevenLine(), null);
}


/* ---------- a dead board keeps the multiplier ---------- */
{
  const { BANK, CFG, newRun, potMult, upDeathKeep } = G;
  BANK.owned = []; BANK.loadout = [];
  newRun();
  G.pot = 40000; G.level = 8;        // level 1 has a multiplier of 1, which hides the point
  const lv = G.level, before = BANK.wallet;
  G.walkAway();
  const paid = BANK.wallet - before;
  // Flat, this was 40000 * .25 = 10000 whatever level you died on. The point
  // of the change is that the level you reached now counts for something even
  // when the board beats you.
  t('a dead board pays the share AT the multiplier',
    paid, Math.round(40000 * upDeathKeep(lv) * potMult(lv)));
  t('and that is more than the flat share was', paid > 40000 * upDeathKeep(lv), true);
  // and it is still a real loss: three quarters of the pot, not a free pass
  t('but still only a quarter of what stopping would have paid',
    Math.abs(paid / Math.round(40000 * potMult(lv)) - upDeathKeep(lv)) < 0.01, true);

  // THE TAPER. A run ends only when the board runs out of moves, and nothing
  // done to the board moved that -- covers scaled with the pot stayed inside
  // the noise floor, a seventh symbol was a cliff. So the share a dead board
  // hands back falls as the pot grows instead. Difficulty is untouched.
  const { deathKeepAt } = G;
  t('the share is flat up to the taper  ', deathKeepAt(1), CFG.DEATH_KEEP);
  t('...and still flat where it starts  ', deathKeepAt(CFG.DEATH_KEEP_FROM), CFG.DEATH_KEEP);
  t('...reaches the floor where it ends ', deathKeepAt(CFG.DEATH_KEEP_TO), CFG.DEATH_KEEP_LOW);
  t('...and stays there past it         ', deathKeepAt(40), CFG.DEATH_KEEP_LOW);
  t('halfway down is halfway between    ',
    Math.abs(deathKeepAt((CFG.DEATH_KEEP_FROM + CFG.DEATH_KEEP_TO) / 2)
             - (CFG.DEATH_KEEP + CFG.DEATH_KEEP_LOW) / 2) < 1e-9, true);
  let falls = true;
  for (let i = 1; i < 30; i++) if (deathKeepAt(i + 1) > deathKeepAt(i)) falls = false;
  t('it never goes back up             ', falls, true);
  t('the floor is a real loss, not a trap', CFG.DEATH_KEEP_LOW > 0, true);

  // The level is required. Several harnesses used to read the share once and
  // cache it; a silent default would let them report a flat share forever.
  let threw = false;
  try { deathKeepAt(); } catch (e) { threw = true; }
  t('and a share with no level throws  ', threw, true);

  // Deep pockets adds points on top of the taper rather than flattening it.
  G.loadout = ['pockets'];
  t('Deep pockets still beats going without',
    upDeathKeep(CFG.DEATH_KEEP_TO) > deathKeepAt(CFG.DEATH_KEEP_TO), true);
  t('...but does not cancel the taper      ',
    upDeathKeep(CFG.DEATH_KEEP_TO) < upDeathKeep(1), true);
  G.loadout = [];
}


/* ---------- blackjack ---------- */
{
  const { BANK, CFG, bjDeal, bjHit, bjStand, bjDouble, bjSplit, bjTotal,
          bjAdvice, bjCanSplit, bjCanDouble, BJ_STRATEGY, BJ_RETURN } = G;
  // Cards as {r,s}: r 0=A, 1..8 = 2..9, 9..12 = 10,J,Q,K.
  const C = (r) => ({ r: r, s: 0 });
  // Stack the shoe so the deal is exactly what the test wants. Order dealt:
  // player, player, dealer up, dealer hole, then hits.
  // bjDeal refuses while a hand is live, which is correct and which made every
  // test after the first a silent no-op until this reset was added.
  const stack = (...rs) => { G.bjPhase = 'idle'; G.bjShoe = rs.map(C); G.bjPos = 0; };

  t('the shoe is 78 cards', (() => { G.bjShoe = []; G.bjPos = 0;
      BANK.wallet = 1e7; G.bjStake = 100; bjDeal(); return G.bjShoe.length; })(), 78);
  t('with six of every rank', (() => {
      const n = {}; for (const c of G.bjShoe) n[c.r] = (n[c.r]||0)+1;
      return Object.values(n).every(v => v === 6) && Object.keys(n).length === 13; })(), true);
  t('and a quarter of it ten-valued',
    G.bjShoe.filter(c => c.r >= 9).length / 78, 24/78);

  const totalOf = rs => bjTotal(rs.map(C)).total;
  t('an ace and a king is 21', totalOf([0,12]), 21);
  t('two aces is a soft 12, not a hard 12', totalOf([0,0]), 12);
  t('and it stays soft', bjTotal([C(0),C(0)]).soft, true);
  t('three aces and an eight is 21', totalOf([0,0,0,7]), 21);
  t('an ace demotes when it must', totalOf([0,12,12]), 21);

  // ---- money, which is where this class of bug lives ----
  const play = (cards, acts) => {
    BANK.wallet = 1000000; G.bjStake = 100;
    stack(...cards);
    G.bjPhase = 'idle';
    const before = BANK.wallet;
    bjDeal();
    for (const a of acts) ({ h: bjHit, s: bjStand, d: bjDouble, p: bjSplit })[a]();
    return BANK.wallet - before;
  };

  // player 10,10 = 20; dealer 9,8 = 17. Player stands and wins 2x the stake.
  t('beating the dealer pays two for one', play([9,9,8,7], ['s']), 100);
  // player 10,9 = 19; dealer 10,9 = 19. Push: the stake comes back.
  t('a push returns the stake exactly', play([9,8,9,8], ['s']), 0);
  // player 10,10; dealer 10,10. push
  t('and a push is not a win', G.bjNet, 0);
  // player 10,6 = 16, hits a ten -> 26
  t('busting loses the stake', play([9,5,8,7,9], ['h']), -100);
  // 5,6 = 11 hitting a ten makes 21, which stands itself rather than inviting
  // a bust -- the first version of this test busted on purpose and could not
  t('reaching 21 stands by itself', play([4,5,8,7,9,9], ['h','h']), 100);
  // natural: A,K against dealer 9,8
  t('a blackjack pays three to two', play([0,12,8,7], []), 150);
  // both natural
  t('two blackjacks push', play([0,12,0,12], []), 0);
  // dealer natural only
  t('a dealer blackjack takes the stake', play([9,8,0,12], []), -100);

  // double: player 5,6=11, draws a ten -> 21; dealer 9,8=17
  t('doubling stakes twice and pays twice', play([4,5,8,7,9], ['d']), 200);
  // split 8,8 -> two hands; each draws a ten -> 18,18 vs dealer 17
  t('splitting pays both hands', play([7,7,8,7,9,9], ['p','s','s']), 200);

  // ---- the rules that are easy to get wrong ----
  BANK.wallet = 1e7; G.bjStake = 100;
  stack(0, 0, 8, 7, 9, 9);            // A,A against 9,8
  bjDeal(); bjSplit();
  t('split aces get one card each', G.bjHands.map(h => h.cards.length).join(), '2,2');
  t('and are both finished at once', G.bjHands.every(h => h.done), true);

  stack(9, 8, 8, 7);                  // 10,9 -- not a pair
  bjDeal();
  t('a non-pair cannot be split', bjCanSplit(G.bjHands[0]), false);
  stack(4, 5, 8, 7, 1);
  bjDeal(); bjHit();
  t('doubling is gone once you have hit', bjCanDouble(G.bjHands[0]), false);

  // dealer stands on soft 17: A,6 must not draw
  stack(9, 8, 0, 5);                  // player 19, dealer A,6 = soft 17
  bjDeal(); bjStand();
  t('the dealer stands on soft 17', G.bjDealer.length, 2);
  t('so a 19 beats it', G.bjNet, 100);

  // ---- the marked play agrees with the computed table ----
  t('the strategy table came with the build', typeof BJ_STRATEGY, 'object');
  t('and the published returns with it', BJ_RETURN.marked > 99 && BJ_RETURN.feel < 95, true);
  stack(7, 7, 9, 8);                  // 8,8 against a ten
  bjDeal();
  t('8,8 against a ten is marked split', bjAdvice(), 'P');
  stack(9, 5, 9, 8);                  // 16 against a ten
  bjDeal();
  t('16 against a ten is marked hit', bjAdvice(), 'H');
  stack(9, 5, 4, 8);                  // 16 against a five
  bjDeal();
  t('16 against a five is marked stand', bjAdvice(), 'S');
  stack(4, 5, 4, 8);                  // 11 against a five
  bjDeal();
  t('11 against a five is marked double', bjAdvice(), 'D');
  stack(0, 6, 2, 8);                  // A,7 soft 18 against a three
  bjDeal();
  t('soft 18 against a three is marked double', bjAdvice(), 'D');

  // ---- nothing is created or destroyed ----
  BANK.wallet = 500000; G.bjStake = 500; G.bjPhase = 'idle';
  G.bjShoe = []; G.bjPos = 0;
  let w = BANK.wallet, staked = 0, paid = 0;
  for (let i = 0; i < 2000; i++) {
    const before = BANK.wallet;
    bjDeal();
    let guard = 0;
    while (G.bjPhase === 'play' && guard++ < 12) {
      const a = bjAdvice();
      if (a === 'P' && bjCanSplit(G.bjHands[G.bjHands.length - 1])) bjSplit();
      else if (a === 'D' && bjCanDouble(G.bjHands[0])) bjDouble();
      else if (a === 'H') bjHit();
      else bjStand();
    }
    if (BANK.wallet > 1e9 || BANK.wallet < 0) break;
  }
  t('the wallet never goes negative', BANK.wallet >= 0, true);
  t('and the shoe never runs dry', G.bjPos <= G.bjShoe.length, true);
}


/* --- this build's shape: three tabs, one bet row, no daub switch --- */
console.log('\n-- the pull tab, the bet rows, and the daub switch that went --');
{
  const tab = G.CFG.SCRATCH.tab;
  t('a pull tab is three rows, not three columns', tab.cols === 1 && tab.cells === 3, true);
  // A tab per row only reads as a tab if the strip runs the LONG way: one
  // column of three cells on a square card gives rows wider than they are
  // tall, so the roll travels left to right.
  const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
  t('the card it sits on is square, so those rows are wide',
    /#sccard\{[^}]*aspect-ratio:1\/1/.test(html), true);

  const sc = fs.readFileSync(__dirname + '/../scratch.js', 'utf8');
  t('every row has its own peel', /let scPeel = \[\]/.test(sc), true);
  t('and the card reveals only when all of them are pulled',
    /scPeel\.every\(p => p >= \.93\)/.test(sc), true);
  t('a tab still never un-peels', /a tab does not un-peel/.test(sc), true);

  // The two cabinets share one bet-row rule. Two rules is how they drift.
  t('the five bet-row cabinets share the bet-row style',
    (html.match(/class="ctl betrow"/g) || []).length, 5);
  // the stake rows are built from CFG at boot, so the ladder lives in one
  // place; testing the markup would test a row that no longer exists there
  const bootjs = fs.readFileSync(__dirname + '/../boot.js', 'utf8');
  t('the slot bets are built from the config',
    /slotRow\.innerHTML = CFG\.SLOT_STAKES\.map/.test(bootjs), true);
  t('...and so are the roulette chips      ',
    /rouRow\.innerHTML[\s\S]{0,60}CFG\.ROU_CHIPS\.map/.test(bootjs), true);
  t('no stake is written into the markup   ', /data-stake="\d/.test(html), false);

  // A box that grows with its copy moves every button below it.
  t('the blackjack message box is a fixed height', /#bjres\{[^}]*height:76px/.test(html), true);
  t('and so is the slot one',                      /#slotres\{[^}]*height:72px/.test(html), true);
  t('neither is a min-height any more',
    /#bjres\{[^}]*min-height/.test(html) || /#slotres\{[^}]*min-height/.test(html), false);

  // Auto-daub is how bingo works now; there is no switch and no saved flag.
  const bg = fs.readFileSync(__dirname + '/../bingo.js', 'utf8');
  t('bingo daubs without being asked', /if \(CFG\.BINGO_AUTO\) bingoDaubNumber/.test(bg), true);
  // the daub is the scratchers' blot, not a second drawing that resembles it
  const art0 = fs.readFileSync(__dirname + '/../art.js', 'utf8');
  t('every set has a stamp of its own  ', Object.keys(G.SYMBOLSETS).filter(k => !(G.STAMP_OF[k] >= 0 && G.STAMP_OF[k] < 6)).join() || 'all', 'all');
  { const T = G.theme, was = T.symbols; T.symbols = 'xmas'; const first = G.bingoStamp(); G.bingoStampPick(1); const set = G.bingoStamp(); T.symbols = 'pets'; const other = G.bingoStamp(); T.symbols = 'xmas';
    t('a stamp is kept for its own set   ', [first === G.STAMP_OF.xmas, set, other === G.STAMP_OF.pets, G.bingoStamp()].join(), 'true,1,true,1'); T.symbols = was; }
  t('white reads on every stamp ink    ', [...art0.matchAll(/STAMP_INK = \[([^\]]*)\]/g)][0][1].match(/#\w{6}/g).every(h => { const f = i => { const v = parseInt(h.substr(i, 2), 16) / 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return 1.05 / (.2126 * f(1) + .7152 * f(3) + .0722 * f(5) + .05) >= 4.5; }), true);
  t('...and bingo stamps with it        ', /stampMask\(theme\.symbols, bingoStamp\(\)/.test(bg), true);
  t('...and masked, so it takes the palette', /mask-image:var\(--daub\)/.test(html), true);
  t('with a fallback where masks are not supported',
    /@supports not \(mask-image/.test(html), true);
  t('the auto-daub button is gone', /bingoauto/.test(html), false);
  t('and so is the flag it saved',
    /bauto/.test(fs.readFileSync(__dirname + '/../floor.js', 'utf8')), false);
}


/* --- the floor: plain tiles, the shop behind two doors --- */
console.log('\n-- the floor --');
{
  const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
  const cabs = (html.match(/class="cab" data-(go|live)="/g) || []).length;
  t('every cabinet has a tile', cabs, Object.keys(G.SCREENS).length - 6);  // your people, the floor, the two shops, and a live table and the list of them
  {
    const n = G.signSpots(270, 48, 15.5, 0, 0).length; let low = 9, high = 0, jump = 0, turns = 0;
    for (let s = 0; s < G.SIGN_LAP; s += .02) {
      const a = G.signLit(4, n, s), b = G.signLit(4, n, s + .02); low = Math.min(low, a); high = Math.max(high, a); jump = Math.max(jump, Math.abs(b - a));
    }
    for (let s = 0; s < G.SIGN_LAP; s += 1) { let c = 0, up = false; for (let u = 0; u < 1; u += .02) { const v = G.signLit(4, n, s + u); if (v > .8 && !up) { c++; up = true; } if (v < .5) up = false; } turns = Math.max(turns, c); }
    t('the sign\u2019s two patterns close up', n % 6, 0);
    t('its lights never go right out', low >= .29 && high > .95, true);
    t('they fade and never snap', jump < .12, true);
    t('and never blink fast', turns <= 2, true);
  }
  // the play money has its own mark, so nothing can be taken for real cash
  {
    const src = ['index.html'].concat(FILES.filter(f => f !== 'tunes.js')).map(f => [f, fs.readFileSync(f, 'utf8')]);
    t('no real currency anywhere', src.filter(([, s]) => /['">\s(+\u2212]\$(\d|')|[\u20ac\u00a3\u00a5\u00a2]/.test(s)).map(x => x[0]).join(), '');
  }
  t('and so does the page description', /floor of thirteen cabinets/.test(html), true);
  t('no cabinet tile is five any more', /five cabinets/i.test(html), false);

  // Tiles are navigation, not disclosure. What a cabinet pays is published
  // inside the cabinet, where someone is deciding whether to play it.
  const grid = html.slice(html.indexOf('<div id="cabgrid">'), html.indexOf('data-go="looks"'));
  // The one word allowed is FREE, on the cabinets that cost nothing. (After today's board is played its own score goes there.).
  t('no tile carries a payout or a status', /<span/.test(grid.replace(/<span class="free"( id="daytag")?>FREE<\/span>/g, '')), false);
  t('the free ones are marked ', [...grid.matchAll(/data-go="(\w+)">(?:(?!<\/button>).)*FREE/g)].map(m => m[1]).join() + '/' + [...grid.matchAll(/data-go="(\w+)"/g)].slice(0, 3).map(m => m[1]).join(), 'board,solitaire/board,solitaire,dice');
  t('every tile is a mark and a name', (grid.match(/<\/b><\/button>/g) || []).length, cabs);

  // The shop was six screens of floor; it is two doors now.
  t('LOOKS is its own screen',    !!G.SCREENS.looks, true);
  t('UPGRADES is its own screen', !!G.SCREENS.upgrades, true);
  t('the old one-panel shop is gone', /id="shopbox"/.test(html), false);
  t('and its chip box with it',       /id="chipbox"/.test(html), false);
  // the second currency is gone: a chip bought and sold at the same price
  // was Ƶ25,000 wearing a hat, and a token between a player and a price is
  // the mechanic this game exists to oppose
  t('there is no CHIPS pill',          /tbChips/.test(html), false);
  t('nothing buys or sells a chip',    /buychip|sellchip/.test(html), false);
  t('and the bank holds no chips',     'chips' in G.BANK, false);
}


/* --- the pull-tab box --- */
console.log('\n-- one box of fifty a day --');
{
  const B = G.CFG.PULLBOX;
  const pool = s => s.counts.reduce((a, n, i) => a + n * B.tiers[i], 0);
  const pools = B.shapes.map(pool);
  t('every shape holds the same prize money', new Set(pools).size, 1);
  t('and the whole box returns what it says',
    (100 * pools[0] / (B.tabs * B.price)).toFixed(2), B.RETURN.whole.toFixed(2));
  // The top prize is in every box: varying it between days is the FOMO the
  // design note ruled out.
  t('the top prize never varies         ',
    B.shapes.every(s => s.counts[0] === B.shapes[0].counts[0]), true);
  t('the shapes really do differ        ',
    new Set(B.shapes.map(s => s.counts.join(','))).size, B.shapes.length);
  t('reading the box is worth publishing', B.RETURN.read > B.RETURN.whole, true);

  // THE SAME BOX FOR EVERYONE. Both the shape and the order come from the
  // date, so two people on the same day work through the same box with
  // nothing talking to a server -- and a reload cannot reshuffle it.
  const d = '2026-07-04', sh = G.boxShapeToday(d);
  const o1 = G.boxOrder(d, sh), o2 = G.boxOrder(d, sh);
  t('the day decides the order          ', o1.join(), o2.join());
  t('...and it is a different box tomorrow',
    G.boxOrder('2026-07-05', G.boxShapeToday('2026-07-05')).join() === o1.join(), false);
  t('a box is exactly the day\u2019s tabs    ', o1.length, B.tabs);
  t('...holding exactly its prizes      ', o1.reduce((a, x) => a + x, 0), pool(B.shapes[sh]));

  // Drawing the whole box must hand back exactly what it holds, and charge
  // for every tab, on every shape and on many different days.
  G.BANK.wallet = 1e7; G.BANK.cash = 1e7;
  let bad = 0, charged = 0;
  for (let k = 0; k < 120; k++) {
    const day = '2026-' + String(1 + (k % 12)).padStart(2, '0') + '-' +
                String(1 + (k % 28)).padStart(2, '0');
    const shape = G.boxShapeToday(day);
    G.pullbox = { day: day, shape: shape, order: G.boxOrder(day, shape),
                  at: 0, opened: 0, spent: 0, won: 0 };
    let got = 0, n = 0;
    const w0 = G.BANK.wallet;
    while (G.pullbox.at < B.tabs) { const x = G.boxDraw(); if (x < 0) break; got += x; n++; }
    if (got !== pool(B.shapes[shape]) || n !== B.tabs) bad++;
    if (Math.round(w0 - G.BANK.wallet) !== B.tabs * B.price) charged++;
  }
  t('a whole box pays exactly what it holds', bad, 0);
  t('...and charges for every tab in it    ', charged, 0);
  t('and an empty box sells nothing        ', G.boxDraw(), -1);
  G.pullbox = null;
}

/* --- blackjack across a reload --- */
console.log('\n-- blackjack surviving a reload --');
{
  const { BANK, CFG } = G;
  BANK.wallet = 1e6; BANK.cash = 1e6; BANK.owned = []; G.loadout = [];
  G.bjStake = 500;

  // a hand in play: the stake has left the wallet, so losing the hand would
  // be the cabinet taking the money
  let guard = 0;
  do { G.bjDeal(); } while (G.bjPhase !== 'play' && guard++ < 200);
  t('a hand is in play to test with', G.bjPhase, 'play');
  const before = JSON.stringify({ p: G.bjPhase, h: G.bjHands, d: G.bjDealer,
                                  pos: G.bjPos, hole: G.bjHole, a: G.bjActive });
  G.bjSave();
  // wipe every scrap of it, as a reload does
  G.bjHands = []; G.bjDealer = []; G.bjPhase = 'idle'; G.bjPos = 0; G.bjHole = true; G.bjActive = 0;
  G.bjLoad();
  t('the hand comes back exactly    ',
    JSON.stringify({ p: G.bjPhase, h: G.bjHands, d: G.bjDealer,
                     pos: G.bjPos, hole: G.bjHole, a: G.bjActive }), before);

  // the money path: a settled hand must never pay a second time
  guard = 0;
  while (G.bjPhase === 'play' && guard++ < 12) G.bjStand();
  t('and the hand settles           ', G.bjPhase, 'done');
  const paid = BANK.wallet;
  G.bjSettle();                       // the double-pay attempt, head on
  t('settling a done hand pays nothing', BANK.wallet, paid);
  G.bjSave(); G.bjLoad(); G.bjSettle();
  t('...and still nothing after a reload', BANK.wallet, paid);

  // a split is the most state this cabinet can hold
  guard = 0;
  while (guard++ < 4000) {
    if (G.bjPhase !== 'play') G.bjDeal();
    else if (G.bjCanSplit(G.bjHands[0])) { G.bjSplit(); break; }
    else G.bjStand();
  }
  if (G.bjHands.length === 2) {
    const two = JSON.stringify(G.bjHands);
    G.bjSave(); G.bjHands = []; G.bjPhase = 'idle'; G.bjLoad();
    t('two hands and two bets survive ', JSON.stringify(G.bjHands), two);
  }

  // junk must not be loaded as if it were a hand
  const KEY = G.SAVE_KEY + '.bj';
  for (const junk of ['{}', '{"phase":"dealer","shoe":[],"hands":[],"dealer":[]}',
                      '{"phase":"play","shoe":[],"hands":[{"bet":"lots"}],"dealer":[]}', 'not json']) {
    localStorage.setItem(KEY, junk);
    G.bjPhase = 'idle'; G.bjHands = [];
    G.bjLoad();
    if (G.bjPhase !== 'idle') { t('refuses junk: ' + junk.slice(0, 24), G.bjPhase, 'idle'); break; }
  }
  t('a bad save is refused, not guessed at', G.bjPhase, 'idle');
  localStorage.removeItem(KEY);
}


/* --- this build: more cards, a spin you carry, things that move --- */
console.log('\n-- cards, the carried spin, and the animations --');
{
  const { CFG, BANK } = G;
  // Multiple cards must not change what a CARD returns. Measured in
  // tools/bingocards.js: 94.6/94.2/94.7% at one, two and three cards, and
  // the same at 30 and 50 balls. What moves is blank sessions, 55% to 17%.
  t('a card is a separate buy-in each', CFG.BINGO_CARDS_MAX >= 2, true);
  const bg = fs.readFileSync(__dirname + '/../bingo.js', 'utf8');
  t('every card is paid on its own ladder',
    /for \(const c of bingo\.cards\)[\s\S]{0,200}bingoPayMult\(c\.lines\)/.test(bg), true);
  t('...not on the pooled line count     ', /bingoPayMult\(bingo\.lines\)/.test(bg), false);
  // each card really is its own draw of numbers
  const a = G.bingoCard(), b = G.bingoCard();
  t('two cards are not the same card    ', a.join() === b.join(), false);
  t('a card still has its free centre   ', a[G.bIdx(2, 2)], 0);

  // the between-levels spin is carried, not automatic
  const up = G.UPGRADES.find(u => u.id === 'spin');
  t('Between levels is an upgrade       ', !!up, true);
  const loop = fs.readFileSync(__dirname + '/../loop.js', 'utf8');
  t('it fires AFTER the banner, not in levelUp',
    /phase === 'banner'[\s\S]{0,1200}hasUp\('spin'\)/.test(loop), true);
  t('and only once a level              ', /!levelSpun/.test(loop), true);
  const bd = fs.readFileSync(__dirname + '/../board.js', 'utf8');
  t('...with the flag reset at level up ', /levelSpun = false/.test(bd), true);

  // Deep pockets no longer replaces the share with a flat 45%
  const pk = G.UPGRADES.find(u => u.id === 'pockets');
  t('the pockets blurb is not stale     ', /45%/.test(pk.blurb), false);

  const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
  t('dice tumble when they roll         ', /\.die\.tumble\{animation:dtumble/.test(html), true);
  t('the ball drops when it is called   ', /#bingoball,#lvball\)\.drop\{animation:bdrop/.test(html), true);
  // The phone does not get a vote. A global prefers-reduced-motion rule
  // used to switch every animation off, so Reduce Motion in iOS silently
  // froze a game about spinning things with nothing on screen to say so.
  t('no rule lets the phone freeze it  ', /@media \(prefers-reduced-motion/.test(html), false);
  t('a held die does not tumble         ',
    /if \(!dice\.held\[i\]\) \{ dice\.vals\[i\] = 1 \+ rnd\(6\); dice\.tumble\.push\(i\); \}/
      .test(fs.readFileSync(__dirname + '/../dice.js', 'utf8')), true);
  t('and the bingo box is a fixed height', /#bingores\{[^}]*height:88px/.test(html), true);
}


/* --- the throw-away that went, and the previews --- */
console.log('\n-- a dominated action removed, and a shop you can see --');
{
  const sc = fs.readFileSync(__dirname + '/../scratch.js', 'utf8');
  // Binning a card could only ever lose what the card already said: the
  // money was spent and the prize was decided. A choice with one sane answer
  // is not a choice.
  t('there is no throw-away state     ', /Throw this card away/.test(sc), false);
  t('...and no armed flag guarding it ', /scArmed/.test(sc), false);
  t('the button uncovers instead      ',
    /if \(scratch && !scratch\.done\) \{ scRevealAll\(\); return; \}/.test(sc), true);

  const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
  t('buy and uncover sit side by side ', /#scbtns\{[^}]*display:flex/.test(html), true);

  // A die that wobbles while showing its answer is nodding, not rolling.
  const dj = fs.readFileSync(__dirname + '/../dice.js', 'utf8');
  t('the faces change while they roll ', /function diceFaceRoll/.test(dj), true);
  t('...and land on what was decided  ', /if \(n >= steps\) \{ diceRender\(\); return; \}/.test(dj), true);
  t('a new roll cancels the old one   ', /tok !== diceSpinTok/.test(dj), true);
  const art0 = fs.readFileSync(__dirname + '/../art.js', 'utf8');
  t('the dice never skip the roll      ', /if \(reduce\) return;/.test(dj), false);
  // Everything runs at full motion; the setting and every branch on it are gone
  t('no motion setting left anywhere   ',
    FILES.filter(f => /calmMotion|theme\.motion|motionRow/.test(fs.readFileSync(f, 'utf8'))).join() || 'none', 'none');

  // The shop sells looks, so it has to show them.
  const art = fs.readFileSync(__dirname + '/../art.js', 'utf8'), shop = fs.readFileSync(__dirname + '/../lookshop.js', 'utf8');
  t('symbol sets show their symbols   ', /function symbolPreview/.test(art), true);
  t('...drawn by the board\u2019s own code ',
    /function symbolPreview[\s\S]{0,900}drawSymbol\(g, i,/.test(art), true);
  t('and the active set is put back   ',
    /function symbolPreview[\s\S]{0,900}finally \{\s*theme\.symbols = was;/.test(art), true);
  // one option a row: a wrapping flex paired up the short names and left the
  // rest alone, which read as a mistake because it was one
  t('one option a row, not a wrap     ', /flex-wrap:wrap;margin:6px 0/.test(art), false);
  const sets = Object.keys(G.SYMBOLSETS), all = G.LOOK_LISTS.looks().concat(G.LOOK_LISTS.states());
  t('every look is on one page        ', all.concat(G.SHELVED).sort().join(), sets.slice().sort().join());
  t('a shelved look is not found or tried on', G.SHELVED.some(k => G.lookSearch(G.SYMBOLSETS[k].name).indexOf(k) >= 0 || G.TRY_ORDER.indexOf(k) >= 0), false);
  { const T = G.theme, had = T.owned.symbols; T.owned.symbols = had.concat('st_mi'); t('...but whoever bought one keeps it', G.LOOK_LISTS.yours().indexOf('st_mi') >= 0 && G.lookSearch('michigan')[0], 'st_mi'); T.owned.symbols = had; }
  t('newest first                     ', G.LOOK_LISTS.looks()[G.LOOK_LISTS.looks().length - 1], 'classic');
  t('every state is with the states   ', sets.filter(k => /^st_/.test(k)).sort().join(), G.STATE_LOOKS.slice().sort().join());
  t('the kinds are real looks         ', Object.values(G.LOOK_WORDS).flat().filter(k => sets.indexOf(k) < 0).join(), '');
  t('find it by name                  ', G.lookSearch('tackle')[0], 'tackle');
  t('...by what is in it              ', G.lookSearch('Cats').indexOf('xst2') >= 0 && G.lookSearch('cat').indexOf('tackle') < 0, true);
  t('...by the kind of thing it is    ', G.lookSearch('holidays').length, G.LOOK_WORDS.holiday.length);
  t('...and with the apostrophe or not', G.lookSearch('grandmas').join() + G.lookSearch("grandma's").join(), 'grangran');
  t('nonsense finds nothing           ', G.lookSearch('zzz').length, 0);
  t('six symbols on every tile, set put back', /function sixPreview[\s\S]{0,900}finally \{ theme\.symbols = was; \}/.test(art), true);
  t('a tile has no price to tap       ', /themeCost|buyPair/.test(shop.slice(shop.indexOf('function lookTile'), shop.indexOf('/* ---------- one look, opened'))), false);
  // every price goes through one function, so what a look costs in is a
  // single edit rather than a hunt through strings
  t('prices are written in one place  ', /const themeCost = n =>/.test(art), true);
}


// A look is one purchase: the set and the palette of its name.
{
  console.log('\n-- a look is bought whole --');
  const B = G.BANK, T = G.theme, C = G.CFG, sets = Object.keys(G.SYMBOLSETS);
  const w0 = B.wallet, c0 = B.cash, own0 = JSON.stringify(T.owned);
  const fresh = () => { T.owned = { palette: ['classic'], symbols: ['classic'] }; T.unlockAll = false; B.wallet = 50000; };
  t('every set has a palette of its own', new Set(sets.map(G.pairedPalette)).size, Object.keys(G.PALETTES).length);
  t('...of the same name               ', sets.every(k => G.PALETTES[G.pairedPalette(k)].name === G.SYMBOLSETS[k].name), true);
  fresh();
  t('one price, both halves            ', G.pairCost('goth'), C.LOOK_PRICE + C.SET_PRICE);
  t('buying gives the set and palette  ', G.buyPair('goth') && G.owns('symbols', 'goth') && G.owns('palette', 'onyx'), true);
  t('...for exactly that price         ', 50000 - B.wallet, C.LOOK_PRICE + C.SET_PRICE);
  G.buyPair('goth');
  t('...and never twice                ', 50000 - B.wallet, C.LOOK_PRICE + C.SET_PRICE);
  G.buyPair('veg'); G.wearLook('goth', 'soil');
  t('a look keeps its own colors       ', T.symbols + '/' + T.palette, 'goth/onyx');
  T.palette = 'soil'; T.owned.palette = ['classic', 'soil']; T.owned.symbols = ['classic', 'goth']; G.saveTheme(); fresh(); T.symbols = T.palette = 'classic'; G.loadTheme();
  t('...even if it was saved mixed     ', T.symbols + '/' + T.palette, 'goth/onyx');
  t('half a look is a whole one now    ', ['goth', 'veg'].every(k => G.owns('symbols', k) && G.owns('palette', G.pairedPalette(k))), true);
  fresh(); T.owned.palette.push('onyx');
  t('holding the palette, pay the set  ', G.pairCost('goth'), C.SET_PRICE);
  fresh(); T.owned.symbols.push('goth');
  t('holding the set, pay the palette  ', G.pairCost('goth'), C.LOOK_PRICE);
  G.buyPair('goth');
  t('...and it is not listed twice     ', T.owned.symbols.filter(x => x === 'goth').length, 1);
  fresh(); B.wallet = C.SET_PRICE;
  t('short of the price buys nothing   ', G.buyPair('goth') || G.owns('symbols', 'goth') || B.wallet !== C.SET_PRICE, false);
  T.owned = JSON.parse(own0); T.symbols = 'classic'; T.palette = 'classic'; B.wallet = w0; B.cash = c0; G.saveTheme();
}

// Dice are read by counting, so a theme may not cost any of that.
{
  console.log('\n-- every set has dice you can read --');
  const lum = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
    .map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).reduce((a, c, i) => a + c * [.2126, .7152, .0722][i], 0);
  const con = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  const D = Object.entries(G.SYMBOLSETS).map(([k, s]) => [k, s.dice]);
  const bad = D.filter(([, d]) => !((d.pips || [d.pip]).every(p => con(p, d.face) >= 4) &&
    (d.heldPips || [d.heldPip]).every(p => con(p, d.held) >= 4))).map(x => x[0]);
  t('pips stand out, loose and held    ', bad.join() || 'all', 'all');
  t('every material and pip is drawn   ', D.filter(([, d]) => !G.DMAT[d.mat] || !G.DPIP[d.shape]).map(x => x[0]).join() || 'all', 'all');
  t('no die borrows an id off the page ', /url\(#/.test(fs.readFileSync(__dirname + '/../dice.js', 'utf8')), false);
  const was = G.theme.symbols, seen = new Set();
  for (const [k] of D) { G.theme.symbols = k; seen.add(G.dieSvg(5, false)); }
  G.theme.symbols = was;
  t('and no two sets share a die       ', seen.size, D.length);
}

// The debug switch answers owns() rather than writing to theme.owned, which
// is the whole reason it is safe. If it ever starts granting ownership for
// real, turning it off would wipe what the player bought -- so the test that
// matters is that their list is byte-identical on the other side.
{
  console.log('\n-- the unlock-everything switch --');
  const sets = Object.keys(G.SYMBOLSETS).filter(k => G.SHELVED.indexOf(k) < 0), pals = Object.keys(G.PALETTES);
  const every = () => sets.every(k => G.owns('symbols', k)) && pals.every(k => G.owns('palette', k));
  G.theme.owned.symbols = ['classic', 'desert'];      // stand in for real purchases
  G.theme.owned.palette = ['classic'];
  const before = JSON.stringify(G.theme.owned);

  t('off: not everything is owned ', every(), false);
  G.unlockAllSet(true);
  t('on: everything is owned      ', every(), true);
  t('on: purchases are untouched  ', JSON.stringify(G.theme.owned), before);

  G.theme.symbols = sets[sets.length - 1];            // wear something unbought
  G.theme.palette = pals[pals.length - 1];
  G.unlockAllSet(false);
  t('off again: not everything    ', every(), false);
  t('off again: purchases intact  ', JSON.stringify(G.theme.owned), before);
  t('and it is not wearing what it cannot', G.canWear('symbols', G.theme.symbols)
     && G.canWear('palette', G.theme.palette), true);

  G.theme.symbols = 'desert';                         // something it DOES own
  G.unlockAllSet(true); G.unlockAllSet(false);
  t('a bought look survives the trip', G.theme.symbols, 'desert');

  // THE RELOAD. Everything above is an in-page toggle, and that is exactly the
  // gap that let the real hazard sit undefended: loadTheme merges the saved
  // owned-list, and for a long time it only worked because unlockAll happened
  // to be assigned AFTER the merge. Set it before, and owns() says yes to
  // everything, the merge finds nothing to add, the next save writes
  // ['classic'], and the player's purchases are gone for good.
  G.theme.owned.symbols = ['classic', 'desert', 'goth'];
  G.theme.owned.palette = ['classic', 'onyx', 'sunset'];
  G.theme.symbols = 'goth'; G.theme.palette = 'onyx';
  G.unlockAllSet(true);
  G.theme.symbols = 'hanafuda';                       // worn, not owned
  G.saveTheme();
  const saved = JSON.stringify(G.theme.owned);

  G.theme.owned.symbols = ['classic'];                // a fresh page
  G.theme.owned.palette = ['classic'];
  G.theme.symbols = 'classic'; G.theme.palette = 'classic';
  G.theme.unlockAll = false;
  G.loadTheme();

  const list = o => [o.symbols, o.palette].map(l => l.slice().sort().join()).join(' / ');
  t('reload: purchases come back  ', list(G.theme.owned), list(JSON.parse(saved)));
  t('reload: the switch comes back', G.theme.unlockAll, true);
  t('reload: a look worn under the switch is kept',
      G.theme.symbols, 'hanafuda');

  G.saveTheme();                                      // the write that used to wipe them
  G.theme.owned.symbols = ['classic']; G.theme.owned.palette = ['classic'];
  G.loadTheme();
  t('reload twice: still there   ', list(G.theme.owned), list(JSON.parse(saved)));

  // and with the switch OFF the unowned look must not survive
  G.unlockAllSet(false);
  G.saveTheme();
  G.theme.owned.symbols = ['classic']; G.theme.owned.palette = ['classic'];
  G.theme.symbols = 'classic';
  G.loadTheme();
  t('switch off: purchases intact ', G.theme.owned.symbols.indexOf('goth') >= 0, true);
  t('switch off: wearing only what is owned',
      G.owns('symbols', G.theme.symbols), true);
}

// The page's own description of itself is read by search engines and by
// anyone sharing a link, and nothing has ever checked it. It had drifted
// before: the design doc still said seven cabinets and eight symbol sets
// when the game had eight and eleven. Prose cannot be tested, but the
// COUNTS in it can, and those are what go stale.
{
  console.log('\n-- one match board: today\'s is the same for everyone, and 4 in the morning --');
  const no = 20814, snap = () => G.board.map(p => p.kind[0] + p.sym).join() + G.covers.join(''), store0 = Object.assign({}, store);
  const now = G.dayNo(new Date()), at = (d, h, m) => new Date(Date.UTC(2026, 11, d, h + 5, m || 0));   // Eastern, in December
  t('the day turns at 4 AM Eastern', [G.dayNo(at(27, 3, 59)), G.dayNo(at(27, 4))].join(), '20813,20814');
  t('in summer too', [G.dayNo(new Date('2027-07-01T07:59Z')), G.dayNo(new Date('2027-07-01T08:00Z'))].join(), '20999,21000');
  const play = n => { for (let k = 0; k < n && (G.phase === 'idle' || G.stuck); k++) {
    if (G.stuck) { if (!G.canRescue()) return; G.takeRescue(); G.boardRest(); continue; }
    const m = G.findMoves(true, true), q = m[(k * 7) % m.length]; G.tryMove(q[0], q[1]); G.boardRest(); } };
  G.showScreen('board'); G.dayS = { now: null, past: {}, best: 0 };
  G.dayDeal(no); const a = snap(); G.dayDeal(no + 1); const b = snap(); G.dayDeal(no); const a2 = snap();
  t('one day is one board, covers and all', a === a2 && a !== b && G.covers.filter(Boolean).length === 3, true);
  play(260); const m = G.dayGame.m, end = snap(), worth = G.boardWorth(), lv = G.level;
  t('it has levels and a pot like any other', lv > 1 && G.pot > 0, true);
  { let st = null, r; for (let i = 0; i < m.length; i += 80) { r = G.dayPlay(no, st, m.slice(i, i + 80)); st = r.state; }
    t('played back a few at a time, it is worth the same', r.pts === worth && snap() === end && r.n === m.length / 2, true);
    t('and all at once', G.dayPlay(no, null, m).state, st); }
  { const r = G.dayPlay(no + 1, null, m); t('on another day it is not', !!r && r.pts === worth, false); }
  t('a swap nobody could make is refused', ['zz', '03', 'fd', '1c', '0'].map(x => G.dayPlay(no, null, x)).join(), ',,,,');
  t('every swap reads back as itself', [[0, 1], [9, 8], [63, 55], [20, 28]].every(p => G.dayPair(G.dayCode(p[0], p[1])).join() === p.join()), true);

  // the first board of the day, put away and brought back
  const pic = () => [snap(), G.pot, G.level].join('|');
  G.dayS = { now: null, past: {}, best: 0 }; G.boardNew(); t('the first board is today\'s', G.dayGame && G.dayGame.no, now);
  play(9); const half = pic(), hm = G.dayGame.m;
  G.showScreen('floor'); G.showScreen('board'); t('it waits for you', pic(), half);
  G.newRun(); G.dayLoad(); t('and after the page was closed', G.dayResume() && pic() === half && G.dayGame.m === hm, true);
  { const o = JSON.parse(localStorage.getItem(G.DAY_KEY())); o.now.s = ''; localStorage.setItem(G.DAY_KEY(), JSON.stringify(o)); G.newRun(); G.dayLoad(); t('from the swaps alone', G.dayResume() && pic(), half); }
  { const w = G.BANK.wallet, v = G.cashValue(); G.cashOut(); t('\u01b5ashed Out, it pays and is the score', [G.BANK.wallet - w, G.dayS.past[now][0], G.dayS.now, G.dayGame].join(), [v, v, '', ''].join()); G.cashOut(); G.walkAway(); t('once', G.BANK.wallet - w, v); }
  G.boardNew(); t('the next is an ordinary one', G.dayGame, null); const first = G.dayS.past[now][0];
  G.addScore(5000); { const w = G.BANK.wallet; G.cashOut(); t('which pays, and leaves the score alone', [G.BANK.wallet - w, G.dayS.past[now][0]].join(), [5000, first].join()); }

  // 4 in the morning
  const next = new Date(Date.now() + 864e5);
  G.boardNew(); G.addScore(800); G.level = 3; { const w = G.BANK.wallet, v = G.cashValue(); G.showScreen('floor'); t('nothing happens before it', [G.boardTurn(), G.BANK.wallet - w].join(), 'false,0');
    G.dayS.past = {}; t('then it is \u01b5ashed Out in full', [G.boardTurn(next), G.BANK.wallet - w].join(), ['true', v].join()); t('and today\'s is laid out', !!G.dayGame && G.pot === 0, true); }
  play(5); { const w = G.BANK.wallet, v = G.boardWorth(), d = G.dayGame.no; G.boardTurn(next); t('a scored board counts for its own day', [G.dayS.past[d][0], G.BANK.wallet - w].join(), [v, v].join()); }
  { G.newRun(); G.addScore(300); t('a run knows its day', JSON.parse(G.runPack()).d, now); }
  { localStorage.setItem(G.DAY_KEY(), JSON.stringify({ now: { no: now, v: 2, m: '0104' }, past: { [now - 1]: [900, '01', 2] }, best: 900 })); G.dayLoad(); t('a board under the old rules is bought out, and old scores stay', [G.dayOwed, G.dayS.now, G.dayS.past[now - 1][0]].join(), '80,,900'); G.dayOwed = 0; }
  const mon = no - (no + 3) % 7; t('weeks start on Monday', new Date(mon * 864e5).getUTCDay(), 1);
  G.dayS = { now: null, past: { [mon - 1]: [1000, '', 1], [mon]: [10, '', 1], [mon + 2]: [5, '', 1] }, best: 0 };
  t('a week adds up every day played', JSON.stringify(G.dayTotals(mon + 2).week), '{"n":2,"pts":15}');
  const src = fs.readFileSync('daily.js', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  t('it takes nothing, and never nags', /bankSpend|houseStake|streak|remind|Notification|setInterval/.test(src), false);
  G.dayS = { now: null, past: {}, best: 0 }; for (const k in store) delete store[k]; Object.assign(store, store0);
}

{
  const { execSync } = require('child_process'); let ok = true; try { execSync('python3 tools/rules.py check', { stdio: 'ignore' }); } catch (e) { ok = false; }
  t('the server plays by the same rules', ok, true);
  const B = fs.readFileSync('live/bingo.js', 'utf8'), m = /PAYS = (\{[^}]*\}), PRICE = (\d+), MOST = (\d+), BALLS = (\d+)/.exec(B), pays = eval('(' + m[1] + ')');
  t('live bingo pays what the cabinet pays', JSON.stringify([pays, +m[2], +m[3], +m[4]]), JSON.stringify([G.CFG.BINGO_MODES[G.CFG.BINGO_BALLS].pays, G.CFG.BINGO_BUYIN, G.CFG.BINGO_CARDS_MAX, G.CFG.BINGO_BALLS]));
}
{
  console.log('\n-- moving a casino to the new address --');
  const good = { 'slotmatch.save.v4': '{"wallet":5,"earned":9,"owned":["light"]}', 'slotmatch.theme': '{"owned":{"symbols":["casino","veg"]}}' };
  t('a casino is allowed in', JSON.stringify(G.moveClean(good)), JSON.stringify(good));
  t('anything else is not', [null, [], {}, { 'slotmatch.save.v4': 'x' }, Object.assign({ other: '1' }, good), Object.assign({}, good, { 'slotmatch.theme': 5 }), { 'slotmatch.save.v4': '{"wallet":-1,"earned":1}' }, Object.assign({}, good, { 'slotmatch.big': 'x'.repeat(5e5) })].map(G.moveClean).every(x => x === null), true);
  t('it says what is in one', JSON.stringify(G.moveSay(good)), '{"wallet":5,"earned":9,"looks":1,"ups":1,"icons":0}');
  t('the offer shows only at the old addresses', ['linkxa-cpu.github.io', 'cozycasino.pages.dev', 'casino.linkxa.net', '', 'github.io.example.com'].map(h => G.MOVE_OLD.test(h)).join(), 'true,true,false,false,false');
  // nothing that leaves by the link may be read by anyone but the browser: it stays after the #
  t('it travels after the #, and nowhere else', /MOVE_HOME \+ '#move='/.test(fs.readFileSync('move.js', 'utf8')) && !/fetch\(|XMLHttp|sendBeacon/.test(fs.readFileSync('move.js', 'utf8')), true);
}

{
  console.log('\n-- the page describes the game it actually is --');
  const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
  const meta = (html.match(/<meta name="claude:search" content="([^"]*)"/) || [])[1] || '';
  t('the description is there        ', meta.length > 200, true);

  const WORD = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7,
                 eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15 };
  const said = w => WORD[(meta.match(new RegExp('(\\w+) ' + w)) || [])[1]];

  // count the cabinets on the floor, from the markup rather than a constant
  const grid = html.slice(html.indexOf('<div id="cabgrid">'), html.indexOf('data-go="looks"'));
  const cabs = (grid.match(/data-(go|live)=/g) || []).length - 1;      // the scoreboard is not a game
  t('cabinets on the floor           ', cabs, 13);
  t('...and the description says so  ', said('cabinets'), cabs);

  t('the board is as wide as it says ', said('x8 grid') || 8, G.CFG.COLS);
  // the six it names are the DEFAULT set's, which is what a first visit sees
  // matched on the stem: the description writes "cherries" where the set
  // calls it Cherry, and that is prose doing its job, not a drift
  const stem = n => n.toLowerCase().replace(/(ies|es|s|y)$/, '');
  const names = G.SYMBOLSETS.classic.names;
  const missing = names.filter(n => meta.toLowerCase().indexOf(stem(n)) < 0);
  t('and names the default symbols   ', missing.join(',') || 'none', 'none');
}


/* ---------- the bottom bar and the one main button ---------- */
{
  const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
  t('the bar comes after every screen', html.indexOf('<div id="foot">') > html.lastIndexOf('class="screen"'), true);
  t('the bar clears the swipe-home strip', /safe-area-inset-bottom/.test(html), true);
  // from the last dock before the button to the button, no screen may start
  for (const id of ['cashb', 'spinbtn', 'rouspin', 'diceroll', 'bingonew', 'scnew', 'pdrop', 'bjhit']) {
    const at = html.indexOf('id="' + id + '"'), dock = html.lastIndexOf('class="dock"', at);
    t(id + ' is docked', dock > 0 && !/class="screen"|class="info"/.test(html.slice(dock, at)), true);
  }
  t('no price is typed into the scratcher markup',
    /\$\d/.test(html.slice(html.indexOf('id="scScreen"'), html.indexOf('id="diceScreen"'))), false);
}

/* ---------- solitaire ---------- */
{
  let bad = 0, n = 0;
  for (let i = 0; i < 40; i++) {
    const s = G.klDeal(), line = G.klSolve(s, 60);
    if (!G.solValid(s)) bad++;
    if (!line) continue;                     // unlucky, not wrong: the deal was won to be dealt
    n++;
    for (const m of line) { if (!G.klLegal(s, m)) bad++; G.klApply(s, m); if (!G.solValid(s)) bad++; }
    if (G.klUp(s) !== 52) bad++;
  }
  t('every winning line is legal, card by card', bad, 0);
  t('and nearly every deal is won again', n >= 34, true);
  // rules, on a table laid by hand: 0 1 red, 2 3 black
  const C = (r, s) => r * 4 + s, T0 = () => ({ t: [[C(7,2)],[C(6,0)],[C(6,3)],[C(12,1)],[],[C(0,1)],[C(8,0),C(7,3)]], dn: [0,0,0,0,0,0,1], f: [0,0,0,0], st: [], wa: [C(6,1)] });
  const L = (f, n, t) => G.klLegal(T0(), { f, n, t });
  t('red seven goes on black eight', L(1,1,0), true);
  t('black on black does not', L(2,1,0), false);
  t('only a king fills a space', [L(3,1,4), L(1,1,4)].join(), 'true,false');
  t('an ace goes up, a seven does not yet', [L(5,1,9), L(1,1,8)].join(), 'true,false');
  t('a face-down card cannot be moved', L(6,2,4), false);

  // money: once per count, never taken back
  G.solNew(); G.BANK.wallet = 0;
  const s = G.sol, clear = { t: [[C(12,0)],[],[],[],[],[],[]], dn: [0,0,0,0,0,0,0], f: [12,13,13,13], st: [], wa: [] };
  clear.t[1] = [C(11,0)]; clear.f[0] = 11;
  Object.assign(s, G.klCopy(clear), { best: 50, won: 2500, undo: [] });
  G.solMove({ f: 1, n: 1, t: 8 });
  t('a card up pays', G.BANK.wallet, G.CFG.SOL_CARD);
  G.solUndo(); t('undo takes nothing back', G.BANK.wallet, G.CFG.SOL_CARD);
  G.solMove({ f: 1, n: 1, t: 8 }); t('the same card does not pay twice', G.BANK.wallet, G.CFG.SOL_CARD);
  G.sol = null; G.solLoad(); t('a reload keeps the count', G.sol.best + '/' + G.sol.undo.length, '51/1');
  G.solMove({ f: 0, n: 1, t: 8 });
  t('the last card pays the finish', G.BANK.wallet, G.CFG.SOL_CARD * 2 + G.CFG.SOL_WIN);
  G.sol = null; G.solLoad(); G.solMove({ f: 0, n: 1, t: 8 });
  t('...once', G.BANK.wallet, G.CFG.SOL_CARD * 2 + G.CFG.SOL_WIN);

  // following the hint and nothing else always finishes
  let lost = 0;
  for (let k = 0; k < 10; k++) {
    G.solNew();
    for (let i = 0; i < 700 && G.klUp(G.sol) < 52; i++) {
      G.solHint(); const m = G.solLine && G.solLine[G.klKey(G.sol)];
      if (!m) continue;
      G.solMove(m);
    }
    if (G.klUp(G.sol) !== 52) lost++;
  }
  t('following the hints wins every deal', lost, 0);
  localStorage.setItem(G.SOL_KEY(), '{"t":[[1],[1]]}'); G.sol = null; G.solLoad();
  t('junk in the save is ignored', G.sol, null);
  localStorage.removeItem(G.SOL_KEY());
}

/* ---------- nothing is rebuilt or redrawn that nobody can see change ---------- */
{
  const src = f => fs.readFileSync(__dirname + '/../' + f, 'utf8'), bar = src('floor.js');
  const body = bar.slice(bar.indexOf('function syncBar()'), bar.indexOf('/* ---------- the upgrade shop'));
  t('a wallet change builds a shop only while it is open', /screenNow === 'looks'\) buildThemePickerRefresh/.test(body) && /screenNow === 'upgrades'\) buildShop/.test(body), true);
  G.redrawAll();
  t('a still picture is drawn once', [G.dueDraw('x', false, 'a', 1000, 0), G.dueDraw('x', false, 'a', 1000, 16)].join(), 'true,false');
  t('again when it changes', G.dueDraw('x', false, 'b', 1000, 32), true);
  t('and now and then in any case', G.dueDraw('x', false, 'b', 1000, 1100), true);
  t('a moving one every time, and once more when it stops', [G.dueDraw('x', true, 'b', 1000, 1116), G.dueDraw('x', true, 'b', 1000, 1132), G.dueDraw('x', false, 'b', 1000, 1148), G.dueDraw('x', false, 'b', 1000, 1164)].join(), 'true,true,true,false');
}

/* ---------- one look free every month ---------- */
{
  const M = G.MONTH_LOOK, keys = Object.keys(G.SYMBOLSETS);
  t('twelve months, twelve different looks', M.length + '/' + new Set(M).size, '12/12');
  t('all of them real', M.every(k => keys.indexOf(k) >= 0), true);
  t('exactly one is free on any day', [...Array(12)].every((_, m) => [1, 28].every(d => keys.filter(k => G.monthFree(k, new Date(2027, m, d))).length === 1)), true);
  t('Christmas in December, Halloween in October', G.monthFree('xmas', new Date(2026, 11, 24)) + '/' + G.monthFree('hween', new Date(2027, 9, 1)), 'true/true');
  const now = M[new Date().getMonth()], other = M[(new Date().getMonth() + 6) % 12], o = G.theme.owned;
  o.symbols = ['classic']; o.palette = ['classic']; G.theme.unlockAll = false; G.BANK.wallet = 0;
  t('the free one is taken with an empty wallet', G.pairCost(now) + '/' + G.buyPair(now) + '/' + G.owns('symbols', now) + '/' + G.BANK.wallet, '0/true/true/0');
  t('and the rest cost Ƶ3,750', G.pairCost(other), 3750);
  o.symbols = ['classic']; o.palette = ['classic'];
}

/* ---------- one look to try on each day ---------- */
{
  const T = G.theme, B = G.BANK, D = (m, d) => new Date(2027, m, d, 13), keep = JSON.stringify(T), w0 = B.wallet;
  const own = l => { T.owned = { symbols: ['classic', ...l], palette: ['classic', ...l.map(G.pairedPalette)] }; };
  const fresh = () => { T.day = null; T.unlockAll = false; T.symbols = T.palette = 'classic'; T.home = { symbols: 'classic', palette: 'classic' }; };
  own([]); fresh();
  const keys = Object.keys(G.SYMBOLSETS).filter(k => G.SHELVED.indexOf(k) < 0), run = []; for (let i = 0; i < keys.length * 3; i++) run.push(G.todayTry(D(2, 1 + i)));   // three times round
  t('every day has one', run.every(k => keys.indexOf(k) > 0), true);
  t('never the same two days running', run.every((k, i) => !i || k !== run[i - 1]), true);
  t('never the month\'s free one', run.every((k, i) => !G.monthFree(k, D(2, 1 + i))), true);
  t('and they all come round', new Set(run).size >= keys.length - 1, true);
  fresh(); const k = G.todayTry(D(4, 3)), p = G.pairedPalette(k);
  t('it can be worn, both halves, and nothing else can', [G.canWear('symbols', k, D(4, 3)), G.canWear('palette', p, D(4, 3)), keys.filter(q => G.canWear('symbols', q, D(4, 3))).length].join(), 'true,true,2');
  t('the next day it cannot', G.canWear('symbols', k, D(4, 4)), false);
  fresh(); own([k]); t('one you own is not offered', G.todayTry(D(4, 3)) !== k, true);
  own([]); fresh(); const k2 = G.todayTry(); B.wallet = 9000; G.buyPair(k2);
  t('buying it does not bring out a second', G.todayTry(), k2);
  own(keys.slice(1)); fresh(); t('own them all and there is none', String(G.todayTry(D(4, 3))), 'null');
  // home again
  own(['veg']); fresh(); G.wearLook('veg', G.pairedPalette('veg')); const k3 = G.todayTry(); G.wearLook(k3, G.pairedPalette(k3));
  t('trying one on costs nothing and is not owning it', B.wallet + '/' + T.owned.symbols.length, '5250/2');
  G.loadTheme(); t('it survives a reload the same day', T.symbols, k3);
  const s = JSON.parse(localStorage.getItem('slotmatch.theme')); s.day.n--; s.day.set = keys.find(q => q !== k3 && q !== 'classic' && q !== 'veg'); s.symbols = s.day.set; s.palette = G.pairedPalette(s.day.set);
  localStorage.setItem('slotmatch.theme', JSON.stringify(s)); T.day = null; G.loadTheme();
  t('the next day you are back in your own', T.symbols + '/' + T.palette, G.canWear('symbols', s.symbols) ? T.symbols + '/' + T.palette : 'veg/' + G.pairedPalette('veg'));
  T.symbols = k3; T.palette = G.pairedPalette(k3); T.day = null; const later = new Date(Date.now() + 3 * 864e5);
  t('left open overnight, the floor puts it back', G.tryOnBack(later) + '/' + (G.canWear('symbols', k3, later) || T.symbols === 'veg'), 'true/true');
  t('...once', G.tryOnBack(later), false); G.tryOnBack(new Date());
  Object.assign(T, JSON.parse(keep)); B.wallet = w0; G.saveTheme();
}

/* ---------- the people you make ---------- */
{
  const T = G.theme, keep = JSON.stringify(T), P = G.AV_PARTS, J = JSON.stringify;
  T.unlockAll = false; T.owned = { symbols: ['classic'], palette: ['classic'] }; T.home = { symbols: 'classic', palette: 'classic' }; T.symbols = T.palette = 'classic'; T.day = { n: G.dayNo(new Date()), set: 'veg' };
  t('junk becomes somebody             ', [null, 5, 'x', {}, { skin: 99, hair: 'nope', nudge: { eyeUp: 50 }, print: ['nope', 2], name: 7 }].every(x => { const p = G.avClean(x); return Object.keys(P).every(k => P[k].indexOf(p[k]) >= 0) && p.nudge.eyeUp === 0 && p.print === null && p.name === ''; }), true);
  t('and somebody stays who they are   ', (() => { const p = G.avRandom(); return J(G.avClean(JSON.parse(J(p)))) === J(p); })(), true);
  t('a name is twelve letters at most  ', G.avClean({ name: '  Bartholomew the Third' }).name, 'Bartholomew');
  t('every shirt can be painted        ', P.shirt.every(k => G.AV_SHIRT[G.AV_FITS[k] ? G.AV_FITS[k].shirt[0] : k]), true);
  t('every hat can be painted          ', P.hat.every(k => k === 'none' || G.AV_HATS[k]), true);
  t('every outfit belongs to a look    ', Object.keys(G.AV_FITS).filter(k => !G.SYMBOLSETS[k]).join() || 'all', 'all');
  t('every choice has a name to say    ', Object.keys(P).every(k => P[k].every(v => { const s = G.avSay(k, v); return typeof s === 'string' && s.length > 0 && !/undefined/.test(s); })), true);
  const ctx = document.createElement('canvas').getContext('2d'); let drew = 0;
  for (const k in P) for (const v of P[k]) { G.avatarPaint(ctx, G.avClean({ [k]: v }), 0, 0, 100, drew % 2); drew++; }
  t('every part draws                  ', drew > 100, true);
  t('any frame can be sunglasses       ', P.glasses.length - 1 >= 15 && P.gc.length >= 16 && P.glasses.slice(1).every(g => P.lens.every(l => { const o = G.avLook(G.avClean({ glasses: g, lens: l })); G.avatarPaint(ctx, o, 0, 0, 100, 0); return o.glasses === g && o.lens === l; })), true);
  t('earrings have colors of their own ', P.ear.slice(1).every(e => P.ec.every(c => { G.avatarPaint(ctx, G.avClean({ ear: e, ec: c }), 0, 0, 100, 0); return G.avClean({ ear: e, ec: c }).ec === c; })), true);
  t('the first icons look as they did  ', (() => { const p = G.avClean({ glasses: 'shades', ear: 'stud' }); return [p.glasses, p.lens, p.ec].join(); })(), 'aviator,black,pearl');
  t('glasses start with clear lenses   ', G.avClean({ glasses: 'round' }).lens, 'clear');
  const free = [...G.AV_FOLK, ...Array.from({ length: 300 }, G.avRandom)];
  t('starters and strangers wear only what everyone has', free.every(p => G.AV_BASIC.indexOf(p.shirt) >= 0 && (p.hat === 'none' || G.AV_FREEHAT.indexOf(p.hat) >= 0) && (!p.print || p.print[0] === 'classic')), true);
  // clothes and the looks they come with
  const pir = G.avClean({ shirt: 'pirate', hat: 'pirate', color: 'green' });
  t('no look, no coat and no hat       ', G.avLook(pir).cut + '/' + (G.avLook(pir).hat || 'none'), 'plain/none');
  T.owned.symbols.push('pirate'); t('buy the look and they are there   ', G.avLook(pir).cut + '/' + G.avLook(pir).hat, 'pirate/pirate'); T.owned.symbols.pop();
  T.day.set = 'pirate'; t('or try it on for the day          ', G.avLook(pir).cut, 'pirate'); T.day.set = 'veg';
  t('and the save still remembers it   ', pir.shirt, 'pirate');
  t('a tee print goes the same way     ', String(G.avLook(G.avClean({ shirt: 'tee', print: ['dino', 0] })).print), 'null');
  // or no person at all
  const rav = G.avClean({ kind: 'symbol', sym: ['goth', 2] });
  t('a symbol from a look not owned waits', G.avLook(rav).sym.join(), 'classic,2'); T.owned.symbols.push('goth'); t('...until it is                    ', G.avLook(rav).sym.join(), 'goth,2'); T.owned.symbols.pop();
  t('without one it is the horseshoe   ', G.SYMBOLSETS.classic.names[G.avClean({ kind: 'symbol', sym: ['x', 9] }).sym[1]], 'Horseshoe');
  G.pplBegin({ kind: 'person', hair: 'afro' }); G.pplSet('kind', 'symbol'); G.pplSet('sym', ['classic', 0]); G.pplSet('kind', 'person'); t('switching loses neither           ', G.pplDraft.hair + G.pplDraft.sym.join(), 'afroclassic,0'); G.pplCancel();
  // three, and one of them is you
  G.ppl = { me: 0, list: [], name: '' }; G.pplBar();
  for (let i = 0; i < 5; i++) { G.pplStart(); G.pplBegin(G.AV_FOLK[i]); G.pplKeep(); }
  t('three people and no more          ', G.ppl.list.length, 3);
  t('one name, not one for each       ', G.ppl.list.map(p => p.name).join(), ',,');
  t('one item to a tab, nothing lost  ', (() => { const T = G.PPL_TABS, k = Object.values(T).flat().filter(x => x[0] !== 'nudge' && x[1]).map(x => x[1]); return [new Set(k).size === k.length, ['face','freckles','hc','hair','eyes','brow','mouth','nose','glasses','gc','lens','ear','ec','beard','neck','aid','chair','color','shirt','hat','chip','bg'].filter(x => k.indexOf(x) < 0).join(), Object.values(T).every(t => t.filter(x => x[0] === 'pick').length < 2)].join(); })(), 'true,,true');
  t('upgrades off: what was bought is paid back, once', (() => { const keep = localStorage.getItem(G.SAVE_KEY || 'slotmatch.save.v4'), k = 'slotmatch.save.v4'; G.UPGRADES_ON.v = false; localStorage.setItem(k, JSON.stringify({ earned: 9e4, wallet: 100, owned: ['light', 'third'], loadout: ['light'] })); G.bankLoad(); const a = [G.BANK.wallet, G.BANK.owned.length, G.BANK.loadout.length].join(); G.bankSave(); G.bankLoad(); const b = G.BANK.wallet; G.UPGRADES_ON.v = true; if (keep) { localStorage.setItem(k, keep); G.bankLoad(); } return a + '/' + b; })(), '15100,0,0/15100');
  t('and there is no door to them      ', /data-go="upgrades"/.test(fs.readFileSync(__dirname + '/../index.html', 'utf8')), false);
  t('the server deals poker by the same rules', (() => { try { require('child_process').execSync('python3 tools/holdem.py check', { cwd: __dirname + '/..' }); return true; } catch (e) { return false; } })(), true);
  t('bets are listened for on the row, not on buttons not built yet', [/querySelectorAll\('\[data-(stake|rbet)\]'\)\.forEach\(b => b\.addEventListener/.test(fs.readFileSync(__dirname + '/../boot.js', 'utf8'))].join(), 'false');
  t('no gradient line reaches an iPhone', /if \(!\(ink instanceof CanvasGradient\)\) return/.test(fs.readFileSync(__dirname + '/../art.js', 'utf8')), true);
  t('pictures let the page scroll     ', /\ncanvas\{[^}]*touch-action:manipulation/.test(fs.readFileSync(__dirname + '/../index.html', 'utf8')), true);
  G.pplBe(2); G.pplEdit(1); G.pplSet('hair', 'afro'); for (let i = 0; i < 9; i++) G.pplSet('eyeUp', i); G.pplCancel(); t('Cancel changes nothing            ', G.ppl.list[1].hair, G.AV_FOLK[1].hair);
  G.pplEdit(1); G.pplSet('hair', 'afro'); G.pplSet('eyeUp', 9); G.pplKeep(); t('SAVE does, and a nudge has an end ', G.ppl.list[1].hair + G.ppl.list[1].nudge.eyeUp, 'afro3');
  const was = J(G.ppl); G.ppl = { me: 0, list: [] }; G.pplLoad(); t('they are here next time           ', J(G.ppl), was);
  G.pplRemove(0); t('removing takes two taps           ', G.ppl.list.length, 3); G.pplRemove(0); t('...and you are still you          ', G.ppl.list.length + '/' + G.ppl.list[G.ppl.me].hair, '2/' + G.AV_FOLK[2].hair);
  localStorage.setItem(G.PPL_KEY(), '{"me":9,"list":[{},null,{"hair":3},{},{}]}'); G.pplLoad(); t('a broken save is mended           ', G.ppl.me + '/' + G.ppl.list.length, '0/3');
  localStorage.removeItem(G.PPL_KEY()); G.ppl = { me: 0, list: [] };
  const src = fs.readFileSync(__dirname + '/../people.js', 'utf8'); t('a name is never read as markup    ', /innerHTML = (?!'')/.test(src), false);
  Object.assign(T, JSON.parse(keep)); G.saveTheme();
}

/* ---------- keno ---------- */
{
  const P = G.CFG.KENO_PAYS, B = G.BANK, ns = [3, 4, 5, 6];
  t('the chances of a card add up to one', ns.every(n => { let s = 0; for (let k = 0; k <= n; k++) s += G.kenChance(n, k); return Math.abs(s - 1) < 1e-12; }), true);
  t('each card gives back about the same', ns.map(n => G.kenReturn(n).toFixed(1)).join(), '99.4,99.9,99.9,99.0');
  t('nothing pays less than the bet     ', ns.every(n => Object.values(P[n]).every(v => v >= 1)), true);
  t('more matches always pay more       ', ns.every(n => Object.values(P[n]).every((v, i, a) => !i || v > a[i - 1])), true);
  t('and always in whole dollars        ', ns.every(n => Object.values(P[n]).every(v => G.CFG.SLOT_STAKES.every(s => Number.isInteger(v * s)))), true);
  const d = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  t('two of five is the bet back        ', G.kenResult([1, 2, 30, 31, 32], d).mult, 1);
  t('doubled when the gold ball is yours', G.kenResult([1, 10, 30, 31, 32], d).mult, 2);
  t('gold on a card that does not pay is nothing', G.kenResult([10, 30, 31, 32, 33], d).mult, 0);
  let N = 300000, seen = new Array(41).fill(0), last = new Array(41).fill(0), back = 0, dup = 0; const mine = [4, 11, 19, 27, 38];
  for (let i = 0; i < N; i++) { const x = G.kenDeal(10); if (new Set(x).size !== 10) dup++; x.forEach(b => seen[b]++); last[x[9]]++; back += G.kenResult(mine, x).mult; }
  t('ten different balls, every time    ', dup, 0);
  t('every number as likely as any other', seen.slice(1).every(v => Math.abs(v / N - .25) < .005), true);
  t('and as likely to be the gold one   ', last.slice(1).every(v => Math.abs(v / N - .025) < .002), true);
  t('played out, it returns what it says', Math.abs(100 * back / N - G.kenReturn(5)) < 6, true);

  G.ken = { picks: [], bet: 0, draw: null, phase: 'card' }; B.wallet = 1000; B.kbet = 50;
  G.kenPick(1); G.kenPick(2); G.kenMain(); t('two numbers are not a card         ', B.wallet + G.ken.phase, '1000card');
  for (const k of [3, 4, 5, 6, 7]) G.kenPick(k); t('six is the most                    ', G.ken.picks.length, 6);
  G.kenPick(6); G.kenPick(5); t('a tap takes one off                ', G.ken.picks.join(), '1,2,3,4');
  G.kenQuick(); t('Quick Pick keeps the size of the card', new Set(G.ken.picks).size, 4);
  const now = performance.now, play = (picks, draw) => { G.ken = { picks, bet: 0, draw: null, phase: 'card' }; global.performance.now = () => now() + 1e7; G.kenMain(); global.performance.now = now; if (draw) G.ken.draw = draw; };
  B.wallet = 1000; play([1, 2, 30, 31, 32], d); G.kenMain(); G.kenPick(9); G.kenClear();
  t('the bet leaves once, and the card is held', B.wallet + G.ken.picks.join(), '9501,2,30,31,32');
  for (let i = 0; i < 10; i++) G.kenBall(); G.kenSettle(); G.kenSettle(); t('paid once                          ', B.wallet, 1000);
  const w = B.wallet; G.kenMain(); t('a tap as it ends does not buy another', B.wallet, w);
  B.wallet = 1000; play([1, 2, 3, 10, 30], d); G.kenBall(); G.kenClose(); t('walking away settles it            ', B.wallet, 950 + 50 * 30);
  B.wallet = 1000; play([1, 2, 3, 4], d); localStorage.setItem(G.KEN_KEY(), JSON.stringify(G.ken)); G.ken = { picks: [], phase: 'card' }; G.kenLoad();
  t('so does closing the page           ', B.wallet + G.ken.phase, 950 + 50 * 135 + 'done'); G.kenLoad(); t('...once                            ', B.wallet, 950 + 50 * 135);
  localStorage.setItem(G.KEN_KEY(), '{"picks":[1,1,2],"phase":"draw","draw":[1]}'); G.ken = { picks: [], bet: 0, draw: null, phase: 'card' }; G.kenLoad(); t('a broken save is ignored           ', G.ken.phase, 'card');
}

/* ---------- the races ---------- */
{
  const P = G.CFG.RACE_PAYS;
  t('the six chances add up to one', P.reduce((a, p) => a + G.rcChance(p), 0).toFixed(12), '1.000000000000');
  t('every racer gives back the same', [...new Set(P.map(p => (p * G.rcChance(p) * 100).toFixed(6)))].join(), G.CFG.RACE_RETURN.toFixed(6));
  const N = 200000, w = new Array(6).fill(0);
  for (let i = 0; i < N; i++) w[G.rcOrder(P)[0]]++;
  t('and they win as often as the board says', P.every((p, i) => Math.abs(w[i] / N - G.rcChance(p)) < .006), true);
  t('every set has a racer it really owns', Object.keys(G.SYMBOLSETS).filter(k => {
    const r = G.RACERS[k]; return !r || ['run', 'fly', 'roll'].indexOf(r.go) < 0 || (!r.paint && !G.SYMBOLSETS[k].paint[r.i]); }).join() || 'none', 'none');
  t('and no racer without a set', Object.keys(G.RACERS).length, Object.keys(G.SYMBOLSETS).length);

  G.BANK.wallet = 1000; G.BANK.rcbet = 50; G.rcCard();
  G.rcMain(); t('no racer, no bet', G.BANK.wallet + G.rc.phase, '1000card');
  G.rcPick(2); G.rcMain(); G.rcMain();
  t('the bet leaves once', G.BANK.wallet + G.rc.phase, '950run');
  let back = 0;
  for (let i = 0; i < 6; i++) { let last = -1; for (let u = 0; u <= 1; u += .01) { G.rcRun.t = u * G.rcRun.end[i]; const x = G.rcAt(i); if (x < last) back++; last = x; } }
  t('nobody runs backwards', back, 0);
  t('they finish in the order drawn', G.rc.order.every((r, k) => !k || G.rcRun.end[r] > G.rcRun.end[G.rc.order[k - 1]]), true);
  const pay = G.rc.order[0] === 2 ? G.rc.pays[2] * 50 : 0;
  G.rc = null; G.rcLoad(); t('closed mid-race, it is settled', G.BANK.wallet + G.rc.phase, (950 + pay) + 'done');
  G.rc = null; G.rcLoad(); t('...once', G.BANK.wallet, 950 + pay);
  G.rcMain(); t('the next race is free to look at', G.BANK.wallet + G.rc.phase, (950 + pay) + 'card');
  G.rcPick(0); G.rcMain(); G.rc.order = [0, 1, 2, 3, 4, 5]; const b4 = G.BANK.wallet; G.rcSettle(); G.rcSettle();
  t('a winner pays its price, once', G.BANK.wallet - b4, G.rc.pays[0] * 50);
  localStorage.setItem(G.RC_KEY(), '{"pays":[9,9],"phase":"run"}'); G.rc = null; G.rcLoad();
  t('junk in the save is ignored', G.rc, null);
  localStorage.removeItem(G.RC_KEY());
}

/* ---------- plinko ---------- */
{
  for (let lane = -5; lane <= 5; lane++) { const O = G.plOdds(lane); let r = 0, sum = 0; O.forEach((c, k) => { r += G.plMult(k) * c; sum += c; }); t('dropping at ' + lane + ' pays what it says', [Math.abs(r * 100 - G.CFG.PLINKO_RETURN[Math.abs(lane)]) < .06, sum].join(), 'true,1'); }
  t('no slot pays a part of a dollar', G.CFG.PLINKO_BETS.every(b => G.CFG.PLINKO_ROW.every(m => Math.abs(m * b - Math.round(m * b)) < 1e-9)), true);
  const now = performance.now; let c = 1e7; performance.now = () => c;
  G.BANK.wallet = 1000; G.BANK.plbet = 50; G.plBalls = [];
  G.plDrop(); G.plDrop();
  t('a double tap drops one coin', G.plBalls.length + '/' + G.BANK.wallet, '1/950');
  c += 500; G.plDrop();
  const due = G.plBalls.reduce((a, b) => a + G.plMult(b.slot) * b.bet, 0);
  const saved = localStorage.getItem(G.PL_KEY());
  G.plBalls = []; G.plLoad();
  t('closed in mid-air, both coins still pay', G.BANK.wallet, 900 + due);
  G.plLoad(); t('...once', G.BANK.wallet, 900 + due);
  localStorage.setItem(G.PL_KEY(), saved); G.plBalls = []; localStorage.removeItem(G.PL_KEY());
  c += 500; G.BANK.wallet = 1000; G.plDrop(); const m = G.plMult(G.plBalls[0].slot) * 50;
  for (let i = 0; i < 60; i++) G.plStep(.05);
  t('it lands and pays what it drew', G.plBalls.length + '/' + G.BANK.wallet, '0/' + (950 + m));
  t('with nothing left to pay again', localStorage.getItem(G.PL_KEY()), null);
  G.plAimAt(0); c += 500; G.BANK.wallet = 1000; G.plDrop(); G.plAimAt(1); c += 500; G.plDrop();
  t('coins fall from two gaps at once', G.plBalls.map(b => b.at[0]).join() + '/' + G.BANK.wallet, '0,2/900');
  c += 500; G.plDrop(true);
  t('three at once, where you aim', G.plBalls.map(b => b.at[0]).join() + '/' + G.BANK.wallet, '0,2,2,2,2/750');
  const due5 = G.plBalls.reduce((a, b) => a + G.plMult(b.slot) * 50, 0);
  for (let i = 0; i < 60; i++) G.plStep(.05);
  t('all five are paid and counted', G.BANK.wallet + '/' + G.plRun3.n + '/' + G.plRun3.won, (750 + due5) + '/5/' + due5);
  c += 500; G.BANK.wallet = 100; G.plDrop(true);
  t('three it cannot pay for is none', G.plBalls.length + '/' + G.BANK.wallet, '0/100');
  let far = 0, wall = true; G.plAimAt(1);
  for (let i = 0; i < 4000; i++) { c += 500; G.BANK.wallet = 1000; G.plDrop(); const b = G.plBalls[0]; if (b.at[0] !== 2 || b.at.some(h => Math.abs(h) > 10) || b.at.some((h, j) => j && Math.abs(h - b.at[j - 1]) !== 1)) wall = false; far = Math.max(far, b.slot); G.plBalls = []; }
  G.plAimAt(5); c += 500; G.plDrop(); t('and against the wall', G.plBalls[0].at.every(h => Math.abs(h) <= 10), true); G.plBalls = [];
  t('a side coin starts in its gap and stays on the board', wall && far === 10, true);
  G.plAimAt(0);
  performance.now = now;
}

/* ---------- a tap already on its way never buys anything ---------- */
{
  const now = performance.now, at = v => { performance.now = () => v; };
  G.BANK.wallet = 10000; G.BANK.vstake = 50; G.vp = null;
  at(1e6); G.vpDeal(); G.vp.held = [true, true, true, true, true];
  G.vpDraw(); G.vpSettle(); const w = G.BANK.wallet;
  at(1e6 + 300); G.vpDeal(); t('the second tap on DRAW does not deal', G.vp.phase + (G.BANK.wallet - w), 'done0');
  at(1e6 + 700); G.vpDeal(); t('a real tap on DEAL does', G.vp.phase + (G.BANK.wallet - w), 'hold-50');
  performance.now = now; G.vp = null; localStorage.removeItem(G.VP_KEY());
}
t('a finished solitaire deal is a third of a good match run', Math.round(7820 / (G.CFG.SOL_CARD * 52 + G.CFG.SOL_WIN)), 3);

/* ---------- video poker ---------- */
{
  // every hand there is, against the counts any poker book prints
  const n = new Array(10).fill(0);
  for (let a = 0; a < 52; a++) for (let b = a + 1; b < 52; b++) for (let c = b + 1; c < 52; c++)
    for (let d = c + 1; d < 52; d++) for (let e = d + 1; e < 52; e++) n[G.pkCat(a, b, c, d, e)]++;
  t('all 2,598,960 hands rank as the books say', n.slice(1).join(), '337920,123552,54912,10200,5108,3744,624,36,4');

  const K = (r, s) => ({ r, s }), P = G.CFG.VP_PAYS, hold = h => G.pkBestHold(h, P);
  t('ace to five is a straight', G.pkHand([K(0,0),K(1,1),K(2,2),K(3,3),K(4,0)]), 4);
  t('queen king ace two three is not', G.pkHand([K(11,0),K(12,1),K(0,2),K(1,3),K(2,0)]), 0);
  t('ten to ace suited is the royal', G.pkHand([K(9,1),K(10,1),K(11,1),K(12,1),K(0,1)]), 9);
  t('the hint breaks a flush for four to a royal', hold([K(0,1),K(12,1),K(11,1),K(10,1),K(3,1)]).mask, 15);
  t('it keeps a low pair over one high card', hold([K(4,0),K(4,1),K(12,2),K(8,3),K(1,0)]).mask, 3);
  t('it swaps all five when nothing is worth keeping', hold([K(1,0),K(3,1),K(5,2),K(7,3),K(8,0)]).mask, 0);

  const store2 = () => JSON.parse(localStorage.getItem(G.VP_KEY()));
  G.vp = null; G.BANK.wallet = 1000; G.BANK.vstake = 50; G.vpDeal();
  t('the bet leaves on the deal', G.BANK.wallet, 950);
  t('ten different cards', new Set([...G.vp.cards, ...G.vp.next].map(c => c.r * 4 + c.s)).size, 10);
  const next = JSON.stringify(G.vp.next);
  G.vpHold(2); G.vp = null; G.vpLoad();
  t('a reload brings back the hand, holds and all', G.vp.phase + G.vp.held[2], 'holdtrue');
  t('...with the same cards to come', JSON.stringify(G.vp.next), next);
  G.vpDeal();
  t('and no second bet is taken mid-hand', G.BANK.wallet, 950);
  G.vp.cards = [K(12,0),K(12,1),K(3,2),K(5,3),K(7,0)]; G.vp.next = [K(1,0),K(1,1),K(12,2),K(6,3),K(8,0)];
  G.vp.held = [true, true, false, false, false];
  G.vpDraw();
  t('held cards stay, the rest are swapped', G.vp.cards.map(c => c.r).join(), '12,12,12,6,8');
  G.vp = null; G.vpLoad();
  t('closed mid-draw, it still pays', G.BANK.wallet, 1100);
  G.vpSettle(); G.vp = null; G.vpLoad();
  t('...once', G.BANK.wallet + store2().phase, '1100done');
  localStorage.setItem(G.VP_KEY(), '{"cards":[1,2],"phase":"hold"}'); G.vp = null; G.vpLoad();
  t('junk in the save is ignored', G.vp, null);
  localStorage.removeItem(G.VP_KEY());
}

/* ---------- roulette chips survive leaving and closing ---------- */
{
  const red = G.ROU_OUTSIDE().find(b => b.label === 'Red'), CK = G.SAVE_KEY + '.cab';
  G.BANK.wallet = 10000; G.BANK.rchip = 50;
  G.rouPlace(red); G.rouPlace(red);
  t('two chips are paid for', G.BANK.wallet, 9900);
  t('and written down at once', JSON.parse(localStorage.getItem(CK)).rou.slip[0].amount, 100);
  G.rouSlip = []; G.cabRestore();
  t('a reload puts them back on the table', G.rouSlip.length && G.rouSlip[0].amount, 100);
  t('without charging or paying', G.BANK.wallet, 9900);
  G.rouClear(0);
  t('taking them back refunds them', G.BANK.wallet, 10000);
  t('and leaves nothing to restore', JSON.parse(localStorage.getItem(CK) || '{}').rou || 'none', 'none');
  // closed mid-spin: it pays what it had already drawn, once
  G.rouPlace(red);
  const o = JSON.parse(localStorage.getItem(CK)); o.rou.pocket = 1; localStorage.setItem(CK, JSON.stringify(o));
  G.rouSlip = []; G.cabRestore();
  t('a wheel caught mid-spin pays its pocket', G.BANK.wallet, 10050);
  G.cabRestore();
  t('...only once', G.BANK.wallet, 10050);
}

/* ---------- the bet is seen to leave once ---------- */
{
  const src = ['plinko', 'slot', 'roulette', 'keno', 'race', 'vpoker', 'blackjack', 'bingo', 'dice', 'scratch', 'live', 'livecab', 'livepoker'].map(f => fs.readFileSync(__dirname + '/../' + f + '.js', 'utf8')).join('\n');
  t('what comes back is all it says    ', G.wonSay(35) + '/' + G.wonSay(0), '+Ƶ35/No win');
  t('no game says the bet a second time', (src.match(/'[^'\n]*(\\u2212|\u2212)Ƶ?'/g) || []).length, 2);      // the slot and plinko, as it goes
  const card = o => Object.assign(Object.fromEntries(G.DICE_CATS.map(c => [c.k, null])), o), all = G.DICE_CATS.map(c => c.k);
  t('dice: a straight is taken as one  ', G.diceBest(card({}), [1, 2, 3, 4, 5]).k, 'large');
  t('dice: chance is kept for later    ', G.diceBest(card({}), [1, 1, 1, 6, 5]).k !== 'chance', true);
  t('dice: nothing much goes somewhere cheap', G.diceBest(card({ twos: 6, chance: 20 }), [1, 2, 2, 4, 6]).k, 'ones');
  t('dice: the last box is the only one', G.diceBest(card(Object.fromEntries(all.filter(k => k !== 'five').map(k => [k, 1]))), [1, 2, 3, 4, 6]).k, 'five');
}
/* ---------- the coin pusher: a free, permanent, frozen deck ---------- */
{
  const C = G.CFG, K = G.PCAB_KEY(), PC = G.PUSHERCFG;
  const kinds = d => [0, 1, 2].map(t => d.coins.filter(c => c.tier === t).length).join('/');
  const reload = () => { G.pcab = null; G.pcabDay = ''; G.pcabHand = [0, 0]; G.pcabLoad(); };

  // physics: nothing is ever lost, and a seed repeats
  const run = sd => { const s = G.pusherMake(sd); for (let i = 0; i < 120; i++) { G.pusherDrop(s, 100 + (i * 97) % 400, i % 3); G.pusherRun(s, 1); } return s; };
  const a = run(4), b = run(4);
  t('pusher: every coin is accounted for', a.banked + a.coins.length, 65 + a.dropped);
  {
    const s = G.pusherMake(4); let inside = 0, through = 0;
    for (let k = 0; k < PC.POSTS.length; k++) {
      s.posts = k;
      for (let i = 0; i < 40; i++) {
        G.pusherDrop(s, 60 + (i * 131) % 480, 0); G.pusherRun(s, .7);
        for (const o of G.pusherPosts(s)) for (const q of s.coins)
          if (!q.falling && q.stage === 'P' + o.n) { through++; if (Math.hypot(q.x - o.x, q.y - o.y) < PC.POST_R) inside++; }
      }
    }
    t('pusher: no coin sits inside a post', through > 500 && inside, 0);
    t('pusher: a coin fits past every post', PC.POSTS.every(L => L.every(([n, off], i) => off - PC.POST_R > 0 && 286 - off - PC.POST_R > 26 &&
      L.every(([m, o2], j) => j === i || m !== n || Math.abs(o2 - off) - 2 * PC.POST_R > 26))), true);
  }
  t('pusher: same seed, same deck      ', JSON.stringify(G.pusherPack(a)), JSON.stringify(G.pusherPack(b)));
  t('pusher: payouts carry their tier  ', a.out.length === a.banked && a.out.some(o => o.tier === 2), true);

  // the first visit
  localStorage.removeItem(K); reload();
  t('pusher: the starter tray is bronze', kinds(G.pcab), '65/0/0');
  t('pusher: the day is dealt          ', G.pcabDeal(), true);
  t('pusher: ten silver and a gold land', kinds(G.pcab), '65/10/1');
  t('pusher: twenty silver in hand     ', G.pcabHand[0], C.PUSHER_HAND);
  t('pusher: dealt once, not twice     ', G.pcabDeal(), false);

  // everyone gets the same coins in the same places
  const lay = sd => { const s = G.pusherMake(sd); s.coins = []; G.pusherTopUp(s, 777, 10); return JSON.stringify(G.pusherPack(s).k); };
  t('pusher: the day is shared         ', lay(1), lay(2));

  // reload: same deck, no second deal, no free coins
  G.pusherRun(G.pcab, 2); G.pcab.out.length = 0; G.pcabSave();
  const was = JSON.stringify(G.pusherPack(G.pcab)), hand = G.pcabHand.join();
  reload();
  t('pusher: the deck survives a reload', JSON.stringify(G.pusherPack(G.pcab)), was);
  t('pusher: and so does the hand      ', G.pcabHand.join(), hand);
  t('pusher: a reload deals nothing    ', G.pcabDeal(), false);

  // away a fortnight: one top-up, a fresh hand, and nothing has moved
  G.pcabHand = [7, 0]; G.pcabDay = '2020-01-01'; G.pcabSave();
  const before = G.pcab.coins.length, pos = JSON.stringify(G.pusherPack(G.pcab).k.slice(0, before));
  reload();
  t('pusher: nothing moves while away  ', JSON.stringify(G.pusherPack(G.pcab).k), pos);
  G.pcabDeal();
  t('pusher: missed days are not stored', G.pcab.coins.length - before, C.PUSHER_TOPUP + 1);
  t('pusher: an unspent hand expires   ', G.pcabHand[0], C.PUSHER_HAND);

  // the hand: gold, then silver, then bronze for ever
  G.pcabHand = [1, 1]; const tiers = [];
  for (let i = 0; i < 4; i++) { G.pcabCool = 0; G.pcabFire(300); tiers.push(G.pcab.coins[G.pcab.coins.length - 1].tier); }
  t('pusher: gold, silver, then bronze ', tiers.join(), '2,1,0,0');
  t('pusher: bronze costs nothing      ', G.pcabHand.join(), '0,0');

  // a fast second tap waits its turn where it was aimed
  G.pcabCool = .4; const n0 = G.pcab.coins.length; G.pcabFire(200);
  t('pusher: an early tap is kept      ', G.pcab.coins.length === n0 && G.pcabNext === 200, true);
  G.pcabStepTime(.05); for (let i = 0; i < 10; i++) G.pcabStepTime(.05);
  t('pusher: and then dropped          ', G.pcabNext, null);

  // a full deck refuses without spending the coin, and still takes a top-up
  G.pcab = G.pusherMake(9); while (G.pcab.coins.length < PC.DROP_CAP) G.pusherLay(G.pcab, 'TG', 0, G.pcab.rnd);
  G.pcabHand = [5, 0]; G.pcabCool = 0; G.pcabFire(300);
  t('pusher: full keeps your coin      ', G.pcabHand[0], 5);
  t('pusher: a top-up always fits      ', PC.COIN_CAP - PC.DROP_CAP > C.PUSHER_TOPUP + 1, true);

  // money: paid once, and the deck is saved without the coin before a reload can bring it back
  G.pcab.out = [{ x: 300, tier: 1 }, { x: 300, tier: 0 }]; const w = G.BANK.wallet, d0 = G.pcabToday;
  G.pcabCollect(); G.pcabCollect();
  t('pusher: silver and bronze pay Ƶ51 ', G.BANK.wallet - w, 51);
  t('pusher: and count toward today    ', G.pcabToday - d0, 51);
  G.pcab = G.pusherMake(2); G.pusherRun(G.pcab, 8); const paid = G.pcab.out.length; G.pcabCollect();
  const left = G.pcab.coins.length; reload();
  t('pusher: a paid coin stays paid    ', paid > 0 && G.pcab.coins.length === left, true);

  // the save degrades, never throws, never costs a deck for one bad number
  const pk = G.pusherPack(G.pusherMake(3)); pk.c = 1; pk.k[0][0] = 'x'; pk.k[1][5] = 9;
  t('pusher: one bad coin, one lost    ', G.pusherUnpack(pk, 1).coins.length, 63);
  let bad = 0;
  for (const junk of ['{', 'null', '[]', '{"deck":5}', '{"deck":{"c":0,"k":7}}', '{"deck":{"c":0,"k":[null]},"hand":"x"}']) {
    localStorage.setItem(K, junk); try { reload(); if (!G.pcab) bad++; } catch (e) { bad++; }
  }
  t('pusher: junk in the save is safe  ', bad, 0);
  localStorage.setItem(K, JSON.stringify({ day: 'x', hand: [9999, 50], deck: G.pusherPack(G.pusherMake(1)) })); reload();
  t('pusher: a hand cannot be inflated ', G.pcabHand.join(), C.PUSHER_HAND + ',1');
  // everybody shares one deck now: a phone's own is paid out, once
  { localStorage.removeItem(K); reload(); G.pcabDeal(); G.pcabSave(); const worth = G.pcabWorth(), w0 = G.BANK.wallet;
    t('pusher: your old deck is paid out ', G.bpMoveIn() === worth && worth > 0 && G.BANK.wallet - w0 === worth, true);
    reload(); t('...once, and it is not dealt again', G.bpMoveIn() + '/' + G.pcabDeal() + '/' + G.pcabHand.join(), '0/false/0,0'); localStorage.removeItem(K); reload(); }
  t('pusher: every set has three coins ', Object.keys(G.SYMBOLSETS).filter(k => !G.PCOINS[k] ||
      G.PCOINS[k].paint.length !== 3 || new Set(G.PCOINS[k].n).size !== 3).join() || 'all', 'all');
  localStorage.removeItem(K);
}

/* ---------- icons around the casino ---------- */
{
  const hs = fs.readFileSync(__dirname + '/../house.js', 'utf8'), keep = G.ppl, me = G.AV_FOLK[2];
  t('nobody sits down twice            ', (() => { G.ppl = { me: 1, list: [G.AV_FOLK[0], me, G.AV_FOLK[4]] }; const L = G.houseGuests(12); return [L.length, new Set(L).size === L.length, L.indexOf(me), L[0] === G.AV_FOLK[0], L[1] === G.AV_FOLK[4]].join(); })(), '11,true,-1,true,true');
  t('enough people with none made      ', (() => { G.ppl = { me: 0, list: [] }; return G.houseGuests(6).length; })(), 6);
  G.ppl = keep;
  t('the house never touches money     ', /bankEarn|bankSpend|BANK\.|rnd\(/.test(hs), false);
  t('you turn up only for a real win   ', /if \(!net\.classList\.contains\('up'\) \|\| !pplMe\(\)/.test(hs), true);
}

/* ---- one name, one thing: every script shares one scope, so the later of two wins quietly ---- */
{
  const seen = {}, twice = [];
  for (const f of FILES) for (const m of fs.readFileSync(f, 'utf8').matchAll(/^(?:async )?(?:const|let|function\*?|class) +([A-Za-z0-9_$]+)/gm)) { if (seen[m[1]]) twice.push(m[1]); seen[m[1]] = f; }
  t('no two things share a name        ', twice.join(), '');
}

console.log(`\n${pass} passed, ${fail} failed\n`);
process.exit(fail ? 1 : 0);
