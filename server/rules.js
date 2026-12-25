// MADE BY tools/rules.py FROM cfg.js, board.js AND daily.js. DO NOT EDIT.
/* The match board as the server sees it: the rules, with nothing to draw on,
   nothing to hear, and no wallet. */
const hush = () => {}, quiet = new Proxy({}, { get: () => hush });
const nothing = () => ({ textContent: '', innerHTML: '', className: '', disabled: false, hidden: false, style: {}, dataset: {},
  classList: { add: hush, remove: hush, toggle: hush, contains: () => false }, addEventListener: hush, setAttribute: hush, appendChild: hush });
function rules() {
  const document = { getElementById: nothing, createElement: nothing }, performance = { now: () => 0 }, SFX = quiet, SAVE_KEY = 'server', BANK = { owned: [], loadout: [] };
  let muted = true, armed = null;
  const syncHud = hush, runSnap = hush, bankEarn = hush, syncAbilities = hush, initAudio = hush;

/* ============================ tuning ============================ */
const CFG = {
  COLS: 8, ROWS: 8, SYMS: 6,

  BASE_POINTS: 1,
  // how many specials one clear may set off in turn
  CHAIN_CAP: 8,
  COMBO_TILES: 2,             // tiles cleared by two specials together count double

  BONUS: { bar1: 10, bomb: 15, bar2: 25, bar3: 50, seven: 100, triple7: 200 },

  // The target climbs. It was briefly flat, with all the escalation in the
  // cash-out multiplier, but a flat target left the board no harder to survive:
  // measured, the median run reached level 70 and the push-your-luck choice was
  // never a choice. A climbing target means more moves per level, and a dead
  // board is a per-move risk, so the danger compounds with the prize.
  LEVEL_REQ: 100,
  REQ_GROWTH: 1.25,

  /* --- push your luck --- */
  // Everything the board pays goes into the POT, which is at risk. The bank
  // only ever grows by a decision: cashing out, or the consolation on a dead
  // board. Surviving a level raises the multiplier the pot cashes out at.
  POT_MULT_STEP: .25,         // multiplier = 1 + (level - 1) * this
  // A dead board banks this share of the pot, multiplied as usual -- but the
  // share TAPERS. Up to DEATH_KEEP_FROM it is the full DEATH_KEEP; from there
  // it falls in a straight line to DEATH_KEEP_LOW at DEATH_KEEP_TO.
  //
  // Why: a run ends one way only, when the board has no legal move, and
  // nothing done to the BOARD moves that. Measured: covers scaled with the
  // pot did nothing (1.6-1.8x against a 1.7x baseline, inside the noise
  // floor) because covers are cleared inside the level they arrive in; a
  // seventh symbol type was a cliff at any rate, cutting reaching level 10
  // from 55% to 17%. The payout is the lever that works. Tapering the share
  // from 25% to 15% over levels 8-14 takes the gap between stopping well and
  // playing to death from 1.8x to 2.6x, and changes no difficulty at all --
  // same board, same runs, only what a dead board hands back.
  DEATH_KEEP: .25,
  DEATH_KEEP_LOW: .15,
  DEATH_KEEP_FROM: 8,
  DEATH_KEEP_TO: 14,
  DEATH_KEEP_POCKETS: .20,    // Deep pockets adds this many points to the tapered share

  COVERS_START: 3,
  COVERS_PER_LEVEL: 1,
  COVER_CAP: 13,
  COVER_LAYERS: 2,
  // A cover left standing gains a layer at every level change, to COVER_MAX.
  // Leave one alone for three levels and it is three thick. That turns covers
  // from a flat tax into a reason to deal with them now, and it is visible --
  // the alpha ramp below is what makes "thicker" something you can see rather
  // than something the rules merely assert.
  COVER_MAX: 4,
  COVER_ALPHA: [0, .55, .74, .88, .97],   // indexed by layers remaining

  SPIN_AUTOSTOP_MS: 30000, NUDGE_MS: 260,
  SPIN_SPEED_MIN: 520,
  SPIN_SPEED_MAX: 820,
  CUTSCENE_STAGGER: 140,
  SNAP_MS: 150,

  SWAP_MS: 130,
  CLEAR_MS: 170,
  FLOAT_MS: 950,              // how long a floating score stays up
  FLOAT_RISE: .85,            // how far it travels, in cells
  FALL_ACCEL: 5200,
  FALL_MAX: 2400,
  BANNER_MS: 1100,
  HINT_MS: 4000,

  /* --- the floor: one wallet, and the two cabinets added on 13 December --- */
  HOUSE_STAKE: 100,          // the free stake when the wallet cannot cover a minimum bet
  // Priced against a measured median cash-out of Ƶ138,775 (150 random-play runs
  // at 1.25 growth; an earlier 80-run sample read Ƶ184,650, which was high).
  // Almost everything costs between a third of a run and one run: a palette
  // Ƶ50,000, a symbol set Ƶ125,000, a full look Ƶ175,000, the cheap upgrades
  // Ƶ50,000 and the dear ones Ƶ125,000. The whole collection, looks and
  // upgrades together, is about nine runs.
  //
  // THERE IS NO SECOND CURRENCY. Chips used to sit between the player and
  // these prices, bought and sold at exactly Ƶ25,000 with no spread -- which
  // made a chip Ƶ25,000 wearing a hat. An extra token between a player and a
  // price is the mechanic this game exists to oppose, even when it is
  // lossless, so it went and the prices below are simply what things cost.
  // A look is the two together: Ƶ3,750, about half a good match run
  // (Ƶ7,820, tools/potdist.js).
  LOOK_PRICE: 1250,          // a palette
  SET_PRICE: 2500,           // a symbol set
  // what a chip was worth, kept only to refund anyone who still holds some
  OLD_CHIP_PRICE: 2500,
  LUCKY_HIT: 2500,           // the daily number, hit exactly — what a chip used to be worth
  // A rescue is paid out of the pot, and the share DOUBLES each time it is used
  // in a run: a quarter, then a half, then three quarters. If the share were
  // flat at a quarter while a dead board keeps a quarter, rescuing would always
  // beat dying and there would be no decision in it.
  // A quarter, then a half, then three quarters. The third used to double to
  // the WHOLE pot, and canRescue requires the cost to be under the pot, so it
  // was never offered at all -- the Third rescue upgrade bought nothing. A
  // rescue costing everything would also have been worse than walking away.
  RESCUE_SHARE: .25,
  RESCUE_STEPS: [.25, .5, .75],
  RESCUE_MAX: 2,              // offers per run, before the Third rescue upgrade

  // A Ƶ5,000 spin added once the board's income was measured: a median run of
  // Ƶ184,650 funded 74 pulls at the old Ƶ2,500 top stake, against the 25-30 a
  // good run is meant to buy. At Ƶ5,000 it funds 37, and the top stake is a
  // real decision again rather than small change.
  SLOT_STAKES: [10, 50, 250, 500],
  // One bag for every square on every reel: the six board symbols, BAR, 7, bomb.
  SLOT_BAG: [26, 26, 26, 26, 26, 26, 20, 14, 5],
  // in bets, for three, four and five reels in a row from the left. Never under
  // 1, so no win is ever a loss, and all in halves, so a Ƶ10 bet pays whole dollars
  SLOT_PAYS: [[1, 1.5, 2], [1, 1.5, 2], [1, 1.5, 2], [1, 1.5, 2], [1.5, 2, 3], [1.5, 2, 3], [1.5, 3, 8], [2, 8, 50]],
  SLOT_LADDER: 3,             // the top step on a paid spin: x1, x2, x3
  SLOT_FREE: 10, SLOT_FREE_MORE: 5, SLOT_FREE_FROM: 3,
  SLOT_FREE_MIN: 10,          // a round of free spins is made up to this many bets
  // Measured, not enumerated: tools/slot5.c, 600 million spins. The last digit is good.
  SLOT_RTP: 97.2, SLOT_ANY: 27, SLOT_AHEAD: 20, SLOT_FREE_IN: 129,
  SLOT_REEL_SPEED: 15,        // squares a second
  SLOT_REEL_STOPS: [1300, 1650, 2000, 2350, 2700], SLOT_FREE_STOPS: [700, 860, 1020, 1180, 1340],
  SLOT_ANTIC_MS: 700,         // more for each reel still to stop once two bombs are down
  SLOT_WIN_MS: 1150, SLOT_WIN_FREE_MS: 900, SLOT_FALL_MS: 430, SLOT_BOMB_MS: 1900, SLOT_REST_MS: 350,
  SLOT_FLASH_MS: 950,         // how long the result flash holds before the headline settles

  /* --- Five Dice: the 13-round dice card --- */
  DICE_BUYIN: 250,
  DICE_BONUS: 35, DICE_BONUS_AT: 63,
  // Bands, highest first, in multiples of the buy-in.
  //
  // This is the one cabinet where skill moves the money, so it cannot have a
  // single honest return: a better player's scores stochastically dominate a
  // plainer player's, and any table that rises with score pays them more. The
  // old table was steep (0.5x up to 5.9x) and fitted to plain play alone, so
  // plain play got its 94% but a player who chased straights and watched the
  // upper bonus took 190%. Nobody was cheated, but "returns 95.8%" was not a
  // fact about the machine, and a cabinet paying 190% is not a game.
  //
  // Fitted instead over 150,000 games per standard, through this scoring, with
  // a gentler slope: plain play lands at 90%, playing well at about 118%. The
  // gap is the reward for judgment and the panel publishes both ends of it.
  // A flatter table would close the gap further and make skill pointless; a
  // steeper one reopens the hole. Both figures are measured, not fitted.
  DICE_MODES: {
    3: { table: [[300, 3], [275, 2.5], [250, 2.1], [225, 1.7], [200, 1.4], [175, 1.1], [150, .8]],
         plain: 90, well: 117 },
    4: { table: [[325, 2.9], [300, 2.5], [275, 2], [250, 1.7], [225, 1.3], [200, 1.1], [175, .8]],
         plain: 90, well: 120 }
  },
  DICE_ROLL_CHOICES: [3, 4],

  /* --- Bingo --- */
  BINGO_CARDS_MAX: 3,        // cards one draw may be played against
  BINGO_BUYIN: 100,

  /* ---- the coin pusher ----
     FREE, with the match board: the floor's two sources of money. The deck is
     permanent and frozen while the player is away. Each day lays a top-up on
     it and deals a hand; an unspent hand expires, and skipped days are not
     stored. After the hand, bronze is unlimited.

     Coins are conserved, so there is no return to publish. A day is worth what
     it puts in: 30 silver and one or two golds, Ƶ2,000 or Ƶ2,500. The aim was
     about a third of a good match run (Ƶ7,820, tools/potdist.js).

     Bronze is Ƶ1 against silver's Ƶ50 and not a quarter of it, because bronze
     has no limit. At a quarter, steady tapping paid about Ƶ28,000 an hour. */
  PUSHER_PAYS: [1, 50, 500],   // bronze, silver, gold
  PUSHER_HAND: 20,             // silver dealt each day
  PUSHER_TOPUP: 10,            // silver laid on the deck each day
  PUSHER_GAP_MS: 450,          // the slot takes one coin at a time
  BINGO_BALLS: 40,
  BINGO_BALL_MS: 1100,
  BINGO_AUTO: true,           // the auto-daub option is offered at all
  // One table per draw length, each fitted to the SAME return against 300,000
  // simulated cards. Choosing a draw is choosing variance, not value.
  // The paying floor differs by mode on purpose: at 50 balls a single line
  // lands on 30% of cards, so paying it forces every band down to 1x and the
  // whole table becomes a wash.
  // Returns computed EXACTLY, not simulated: every one of the 2^24 patterns of
  // marked numbers, each weighted by C(51, balls-k)/C(75, balls). All three
  // used to be published as a flat 94.9%, which was true of none of them -- the
  // simulation behind that figure was within its own tolerance and nobody had
  // checked it against the arithmetic. They are close to each other on purpose,
  // so the draw length stays a choice about variance, but "close" is not "the
  // same" and the cabinet now quotes each mode's own number.
  /* ---- the scratchers cabinet ----
     A scratchcard's result is printed before anybody scratches it, so this
     works the same way: the outcome is drawn from the prize table first and
     the panels are laid out to match. That makes the return arithmetic rather
     than simulation -- the table IS the distribution -- and it is why the
     cabinet can print its own odds.

     Both cards return exactly 94%. The weight sits deliberately in the rare
     prizes, because a cheap impulse card with a flat payout is just a slow way
     to lose a small amount; the top prize is the reason to buy one. */
  // Lucky Number: free, one a day, 1 in LUCKY_HIGH for a chip and either side
  // for a little cash. Deliberately small -- against a board run that median
  // cashes Ƶ138,775 this is not an economy lever, it is a ritual.
  LUCKY_HIGH: 20,
  LUCKY_NEAR: 250,

  SCRATCH: {
    card: {
      name: 'Scratch card', price: 50, cells: 9, cols: 3,
      // multiple of the price, and the chance of it
      prizes: [[1, .18], [2, .11], [5, .04], [20, .009], [100, .0009], [1000, .00007]]
    },
    tab: {
      name: 'Pull tab', price: 10, cells: 3, cols: 1,   // three rows, each its own tab
      // A tab's prize comes from the BOX, not from this table. The table is
      // kept only so the three-window layout can be built the same way the
      // scratch card builds its own; PULLBOX below is what actually pays.
      prizes: [[1, .15], [3, .07], [10, .018], [50, .005], [250, .0006]]
    }
  },

  // ---- the pull-tab box ----
  // Measured before it was built: a box you can see into AND walk away from
  // pays 143%, because the tabs worth less than they cost are then never
  // bought by anyone. In a bar the other customers buy them. Here there is
  // nobody else, so the commitment has to be real -- you buy the BOX, and
  // opening its tabs costs nothing after that. Then the return is exactly
  // what the box holds, whatever order you open it in.
  PULLBOX: {
    price: 10,                  // one tab
    tabs: 50,                   // the whole box, and all there is in a day
    tiers: [250, 50, 10],       // the prize ladder, the same in every box
    // One shape a day, rotating. Every shape holds the same Ƶ4,700 and the
    // same top prize: the doc is explicit that varying the top prize between
    // boxes turns the rotation into FOMO. Only the spread moves.
    shapes: [
      { name: 'Few and fat',   counts: [1, 3,  7] },   // 11 winners
      { name: 'Many and thin', counts: [1, 1, 17] },   // 19 winners
      { name: 'Top heavy',     counts: [1, 4,  2] }    //  7 winners
    ],
    // WHAT IT PAYS, both ways, the same as blackjack publishes two numbers.
    // Buying the whole box is the pool over the price. 'Read' is the exact
    // optimum by dynamic programming over the box's state (tools/pulltab/
    // optimal.c), stopping when what is left stops being worth Ƶ100 -- about
    // 26 of the 50 tabs. All three shapes come within 0.2 points of each
    // other on both figures, so reading the box beats buying it blind by the
    // same margin whichever day it is.
    RETURN: { whole: 94.00, read: 141.0 }
  },

  // scratched past this much and the rest is uncovered: nobody should have to
  // rub out every pixel to find out what they already know
  SCRATCH_REVEAL_AT: .55,

  BINGO_MODES: {
    30: { pays: { 1: 4, 2: 25, 3: 184 },                        rtp: 94.65, hit: 14.35 },
    40: { pays: { 1: 1, 2: 3, 3: 8, 4: 21, 5: 56, 6: 152 },     rtp: 94.76, hit: 44.56 },
    50: { pays: { 2: 1, 3: 1, 4: 1, 5: 6, 6: 16, 7: 48 },       rtp: 94.53, hit: 51.05 }
  },
  BINGO_BALL_CHOICES: [30, 40, 50],

  /* --- upgrades: a pool you own, a loadout you carry --- */
  // Chips buy an upgrade for good, but only LOADOUT_MAX of them come into any
  // one run. A purchase widens the choice rather than stacking onto the power,
  // which is what stops the earn-faster-to-buy-more loop: owning everything
  // makes the decision richer instead of ending the game.
  LOADOUT_MAX: 2,

  ROU_CHIPS: [10, 50, 250],

  // ---- the races ---- 1/3 + 1/4 + 1/5 + 1/8 + 1/12 + 1/20 is 1.0416..., so
  // giving each runner a chance of .96 over its price uses up exactly 100%.
  RACE_PAYS: [3, 4, 5, 8, 12, 20],
  RACE_RETURN: 96,

  // ---- keno ---- in bets, by how many were picked and how many came up. Exact
  // returns with the gold ball: 96.3, 96.6, 95.7 and 96.4%. Never under 1, and
  // in halves, so nothing is a loss dressed as a win and a Ƶ10 bet pays whole dollars
  KENO_PAYS: { 3: { 2: 2.5, 3: 35 }, 4: { 2: 1, 3: 6, 4: 125 }, 5: { 2: 1, 3: 2, 4: 14, 5: 400 }, 6: { 3: 2, 4: 8, 5: 80, 6: 1500 } },
  KENO_FIRST_MS: 500, KENO_BALL_MS: 600, KENO_GOLD_MS: 1300, KENO_END_MS: 800,
  // ---- plinko ---- from the edge slot to the middle one. Ten fair flips, so
  // the chances are 2, 20, 90, 240, 420 and 252 in 1,024 and the return is
  // 995.4 / 1,024. The bets are the pusher's three coins.
  PLINKO_BETS: [10, 50, 250],
  // You may drop anywhere, so the prizes move with your aim: a prize that stood
  // still could simply be stood over. Slots left to right, for a drop in the
  // middle, 2 or 3 to the right, 4, and against the wall; mirrored on the left.
  // 0 is a slot a coin cannot reach from there. Each is worked out exactly, over
  // every path, to hand back the same (test.js counts them).
  PLINKO_ROWS: [[10, .6, .4, .3, 1.2, 1.4, 1.2, .3, .4, .6, 10], [0, 0, 10, 5, 4, .3, .2, 1.1, 1.1, .6, 2],
                [0, 0, 0, 0, 20, 10, 3, .2, .2, 1.1, 1.2], [0, 0, 0, 0, 0, 25, 6, 1.5, 1.2, .3, 1.1]],
  PLINKO_RETURN: 97.3,
  PLINKO_MAX: 12,      // coins in the air at once

  // ---- solitaire ---- free, and a finished deal is about a third of a good
  // match run (Ƶ7,820), the same measure the pusher was set by: Ƶ2,600
  SOL_CARD: 25,        // the first time each count of cards is up
  SOL_WIN: 1300,       // and for all fifty-two

  // ---- video poker ---- by category, nothing up to a royal, stake included.
  // The classic full-pay table. RETURN is exact: every one of the 2,598,960
  // hands, every way of holding, every draw (tools/vpoker/rtp.c).
  VP_PAYS: [0, 1, 2, 3, 4, 6, 9, 25, 50, 800],
  VP_RETURN: { best: 99.54, plain: 97.13, hit: 45, ahead: 24 },
  ROU_SPIN_MS: 4600,
  ROU_TURNS: 5,
  ROU_BALL_TURNS: 6,          // the ball runs the other way, and faster
  ROU_BALL_R_OUT: .955,       // the outer track it rides while it has pace
  ROU_BALL_R_IN: .625,        // the pocket ring it drops to as it loses it

};
const { COLS, ROWS } = CFG;
const NCELL = COLS * ROWS;
let SFXV = .7;          // the sound-effects slider, 0 to 1

/* ============================ state ============================ */
const idx = (c, r) => r * COLS + c;
const colOf = i => i % COLS;
const rowOf = i => (i / COLS) | 0;
const barStripes = k => k === 'bar1' ? 1 : k === 'bar2' ? 2 : k === 'bar3' ? 3 : 0;

let board, covers, score, level, levelFloor, levelReq;
let pot = 0;        // at-risk money this run; the only figure a dead board can take
let levelSpun = false;  // has the carried Between-levels spin already fired this level
let rescues = 0;    // rescues taken this run, which is what prices the next one
let stuck = false;  // the board has no visible move: cashing out is closed
let phase, sel, cascade, pivot, msgText, gameOver;
let swapA, swapB, swapT, swapRevert;
let hint = null;
// Floating score numbers. The points a clear pays have always been invisible:
// the HUD total ticks up, but nothing tells you what THIS swap was worth, and
// the cascade multiplier -- which has existed all along as mult = cascade + 1
// -- was reported by nothing but the sound rising. Each floater carries its
// own birth time and is culled in render, the way the hint already is.
let floaters = [];
function addFloat(cells, amount, mult, kind) {
  if (!cells || !cells.length || amount <= 0) return;
  let cx = 0, cy = 0;
  for (const i of cells) { cx += colOf(i); cy += rowOf(i); }
  floaters.push({ c: cx / cells.length, r: cy / cells.length,
                  amount: amount, mult: mult || 1, kind: kind || '', born: performance.now() });
  if (floaters.length > 24) floaters.splice(0, floaters.length - 24);   // never unbounded
}
// A refused grab on a covered cell used to do nothing at all -- no sound, no
// movement, just a line of text the player is not looking at. It read as the
// game ignoring a match. The panel now shakes and the refuse tone plays.
let nudge = null;
let clearList, clearT, bannerT, bannerText;
let spin = null;
let pendingAfterSpin = false;
const counts = { bar1: 0, bomb: 0, bar2: 0, bar3: 0, seven: 0, triple7: 0, sevenRow: 0, chain: 0, covers: 0, rolls: 0 };

let pid = 1;
const rnd = n => (Math.random() * n) | 0;
// on the daily board luck comes from the date, each column from its own line
const newSym = (s, c) => ({ kind: 'sym', sym: s !== undefined ? s : dayGame ? daySym(c) : rnd(CFG.SYMS), id: pid++, dy: 0, sc: 1 });
const newSpec = k => ({ kind: k, sym: -1, id: pid++, dy: 0, sc: 0 });

/* ============================ upgrades ============================ */
/* The pool. Every item is a run rule, read through an accessor below rather
   than by mutating CFG, so a loadout can change between runs without anything
   having to be put back. `loadout` is fixed at newRun and does not move while a
   run is in flight. */
const UPGRADES_ON = { v: false };         // off the floor for now (J, 24 December 2026): what was bought is paid back once
const UPGRADES = [
  { id: 'light',     name: 'Light start',  cost: 5000,
    blurb: 'The board opens with one cover instead of three.' },
  { id: 'thin',      name: 'Thin covers',  cost: 5000,
    blurb: 'Covers arrive at one layer, so a single match beside one clears it.' },
  { id: 'opener',    name: 'Lucky opener', cost: 7500,
    blurb: 'Every run starts with a Lucky 7 already on the board.' },
  { id: 'third',     name: 'Third rescue', cost: 10000,
    blurb: 'A run may take three rescues instead of two. They cost a quarter of the pot, then a half, then three quarters.' },
  { id: 'pockets',   name: 'Deep pockets', cost: 10000,
    blurb: 'A dead board hands back twenty points more of the pot, at every level.' },
  { id: 'headstart', name: 'Head start',   cost: 10000,
    blurb: 'Level 1 pays at the level 2 multiplier, and every level after keeps the lead.' },
  { id: 'steady',    name: 'Steady climb', cost: 12500,
    blurb: 'The Ƶash Out multiplier climbs 0.35 a level instead of 0.25.' },
  { id: 'spin',      name: 'Between levels', cost: 7500,
    blurb: 'Every new level offers a reel spin before play resumes. It pays like any other spin, and the level banner waits for it.' },
  { id: 'slowburn',  name: 'Slow burn',    cost: 12500,
    blurb: 'Level targets grow 1.17× instead of 1.25×, so a run goes deeper before it bites.' },
  // The first ABILITY rather than a buff. Every other board upgrade here nudges
  // a constant in the player's favour -- measured, three of them by an amount
  // too small to detect -- and none of them can be felt while a run is going
  // on. An ability is a button you press at a moment you chose, which is the
  // only kind of upgrade that changes how the game is played rather than how
  // it settles up.
  //
  // One charge a level, refilled at every level start. No stockpiling, no
  // resource to manage, nothing to forget: if you did not use it this level
  // you simply lost nothing.
  { id: 'nudge',     name: 'Nudge',        cost: 7500, ability: true,
    blurb: 'Once a level, swap any two tiles side by side even if it makes no match \u2014 for setting a piece up where you want it. Not for saving a dead board; that is what a rescue is.' },
  // The ability the combo measurement asked for. Two detonating specials are
  // adjacent in 0.13% of idle moments -- one moment in 770 -- and the cause is
  // structural: a special fires the instant it is swapped with anything, so
  // there is no way to walk one toward another. Moving it IS firing it.
  //
  // The pocket is that way. Lift a special off the board, put it back where you
  // want it. It does not add power; it adds the thing the player could not do.
  { id: 'pocket',    name: 'Pocket',       cost: 12500, ability: true,
    blurb: 'Once a level, lift any special off the board and keep it. Put it back on an empty tile whenever you like, even levels later \u2014 which is the only way to bring two specials together on purpose.' },
  { id: 'draw',      name: 'Set the bingo draw',   cost: 12500, scope: 'bingo',
    blurb: 'Choose a 30, 40 or 50 ball draw. A short draw pays rarely and hugely, a long one often and modestly, and all three return the same.' },
  { id: 'fourth',    name: 'A fourth roll',        cost: 12500, scope: 'dice',
    blurb: 'Take four rolls a round on the dice instead of three. Scores climb, and the paytable climbs with them, so what changes is the shape of the game and not what it pays.' }
];
const upgradeById = id => UPGRADES.find(u => u.id === id) || null;
// board upgrades are carried into a run; anything else is on for good once bought
const isLoadoutUp = u => (u.scope || 'board') === 'board';

let loadout = [];                        // the ids active in THIS run
// Abilities are the upgrades you press rather than own. One charge each per
// level; `abilitySpent` holds the ids used on the CURRENT level only.
let abilitySpent = [];
// What the pocket is holding: a piece kind, or null. Survives levels inside a
// run on purpose -- the charge buys the LIFT, and holding costs nothing.
let pocket = null;
const isAbility   = u => !!u.ability;
const hasCharge   = id => hasUp(id) && abilitySpent.indexOf(id) < 0;
const spendCharge = id => { if (abilitySpent.indexOf(id) < 0) abilitySpent.push(id); };
const refillAbilities = () => { abilitySpent = []; };
// a lift is what the charge pays for, so a pocket already full needs none
const canLift  = () => hasCharge('pocket') && pocket === null;
const canPlace = () => hasUp('pocket') && pocket !== null;
const hasUp = id => loadout.indexOf(id) >= 0;

const upCoversStart = () => hasUp('light')     ? 1    : CFG.COVERS_START;
const upCoverLayers = () => hasUp('thin')      ? 1    : CFG.COVER_LAYERS;
const upRescueMax   = () => hasUp('third')     ? 3    : CFG.RESCUE_MAX;
// The share a dead board hands back AT THIS LEVEL. The level is required, not
// defaulted: several analysis tools used to read this once and cache it, and a
// silent default would have let them keep reporting a flat share against a
// tapered game.
function deathKeepAt(lv) {
  if (typeof lv !== 'number' || !isFinite(lv)) throw new Error('deathKeepAt needs a level');
  const a = CFG.DEATH_KEEP, b = CFG.DEATH_KEEP_LOW;
  const from = CFG.DEATH_KEEP_FROM, to = CFG.DEATH_KEEP_TO;
  if (lv <= from) return a;
  if (lv >= to) return b;
  return a + (b - a) * (lv - from) / (to - from);
}
// Deep pockets adds points on top of the taper rather than replacing it with a
// flat share, so the upgrade stays worth having without cancelling the taper.
const upDeathKeep = lv => deathKeepAt(lv) + (hasUp('pockets') ? CFG.DEATH_KEEP_POCKETS : 0);
const upMultStep    = () => hasUp('steady')    ? .35  : CFG.POT_MULT_STEP;
const upMultLead    = () => hasUp('headstart') ? 1    : 0;
const upReqGrowth   = () => hasUp('slowburn')  ? 1.17 : CFG.REQ_GROWTH;

function levelReqFor(n) {
  return Math.round(CFG.LEVEL_REQ * Math.pow(upReqGrowth(), n - 1));
}
// What the pot cashes out at, having survived to level n.
function potMult(n) { return 1 + (n - 1 + upMultLead()) * upMultStep(); }

// A fired event piece is replaced rather than removed, so the grid never holds
// a hole that no gravity pass is scheduled to fill.
function consume(i) { board[i] = newSym(undefined, colOf(i)); board[i].sc = .2; board[i].dy = 0; }


/* ============================ matching ============================ */
// Returns clusters of matched cells. allowCovered decides whether a hidden
// piece may take part. Specials never match; they are triggered by a swap.
function detectClusters(countCovered, pv) {
  // Match key: symbols match by symbol. Every special returns null, so none of
  // them ever matches -- BARs stack by swap, and 7s fire by swap.
  const keyOf = i => {
    const p = board[i];
    if (!p) return null;
    if (p.kind === 'sym') return 's' + p.sym;
    return null;
  };
  const ok = i => keyOf(i) !== null && (countCovered || covers[i] === 0);
  const runs = [];

  for (let r = 0; r < ROWS; r++) {
    let c = 0;
    while (c < COLS) {
      const i0 = idx(c, r);
      if (!ok(i0)) { c++; continue; }
      const s = keyOf(i0);
      let c2 = c + 1;
      while (c2 < COLS) { const j = idx(c2, r); if (ok(j) && keyOf(j) === s) c2++; else break; }
      if (c2 - c >= 3) {
        const cells = [];
        for (let k = c; k < c2; k++) cells.push(idx(k, r));
        runs.push({ axis: 'h', cells, key: s, line: r, from: c, to: c2 - 1 });
      }
      c = c2;
    }
  }
  for (let c = 0; c < COLS; c++) {
    let r = 0;
    while (r < ROWS) {
      const i0 = idx(c, r);
      if (!ok(i0)) { r++; continue; }
      const s = keyOf(i0);
      let r2 = r + 1;
      while (r2 < ROWS) { const j = idx(c, r2); if (ok(j) && keyOf(j) === s) r2++; else break; }
      if (r2 - r >= 3) {
        const cells = [];
        for (let k = r; k < r2; k++) cells.push(idx(c, k));
        runs.push({ axis: 'v', cells, key: s, line: c, from: r, to: r2 - 1 });
      }
      r = r2;
    }
  }
  if (!runs.length) return [];

  /* Two runs group when they SHARE a cell -- a crossing -- and, since the
     block rung was added, also when they lie side by side. Deliberately only
     for runs of exactly three: a 2x3 block is two threes and used to come out
     as two separate nothing-matches, which told the player a six-cell shape
     they built on purpose was worth less than a five-cell L. Restricting it to
     threes means a 2x4 block is still two Single BARs and nothing else on the
     ladder moves. */
  function sideBySide(a, b) {
    if (a.axis !== b.axis || a.key !== b.key) return false;
    if (a.cells.length !== 3 || b.cells.length !== 3) return false;
    if (Math.abs(a.line - b.line) !== 1) return false;
    return Math.min(a.to, b.to) - Math.max(a.from, b.from) + 1 >= 2;   // a 2x2 of overlap
  }
  // does a set of cells cover a 2x2 square?
  function covers2x2(set) {
    for (const i of set) {
      const c = colOf(i), r = rowOf(i);
      if (c + 1 >= COLS || r + 1 >= ROWS) continue;
      if (set.has(idx(c + 1, r)) && set.has(idx(c, r + 1)) && set.has(idx(c + 1, r + 1))) return true;
    }
    return false;
  }

  // Group runs that SHARE a cell -- a crossing. That is the only thing grouping
  // does, and it has to stay that way: side-by-side joining used to happen in
  // this same pass, where it also swept up runs that were already part of a
  // cross. An L plus a parallel three came out as one seven-cell group and so
  // spawned a Triple BAR, where it should be a Double plus an ordinary clear.
  // The block rung is a SECOND pass below, over the groups the ladder left
  // empty-handed, which is what "only where the ladder spawned nothing" meant.
  const seen = new Array(runs.length).fill(false);
  const groups = [];
  for (let a = 0; a < runs.length; a++) {
    if (seen[a]) continue;
    const group = [a]; seen[a] = true;
    const cellSet = new Set(runs[a].cells);
    let grew = true;
    while (grew) {
      grew = false;
      for (let b = 0; b < runs.length; b++) {
        if (seen[b]) continue;
        if (runs[b].cells.some(x => cellSet.has(x))) {
          seen[b] = true; group.push(b);
          runs[b].cells.forEach(x => cellSet.add(x));
          grew = true;
        }
      }
    }
    groups.push(group);
  }

  /* The block pass. A group of exactly one three-long run is what the ladder
     has no answer for -- two of them lying side by side are the 2x3 block a
     player built on purpose. Nothing with a crossing in it is eligible, so a
     group of two or more runs is left alone. covers2x2 below is still the
     authority on whether the merged shape really contains a block, so a
     staggered pair counts only when it actually encloses one. */
  const loneThree = g => g.length === 1 && runs[g[0]].cells.length === 3;
  for (let a = 0; a < groups.length; a++) {
    if (!loneThree(groups[a])) continue;
    for (let b = a + 1; b < groups.length; b++) {
      if (!loneThree(groups[b])) continue;
      if (!sideBySide(runs[groups[a][0]], runs[groups[b][0]])) continue;
      groups[a] = groups[a].concat(groups[b]);
      groups.splice(b, 1);
      b = a;                       // the pair may extend into a 3x3
    }
  }

  const out = [];
  for (const group of groups) {
    const cellSet = new Set();
    group.forEach(g => runs[g].cells.forEach(x => cellSet.add(x)));
    const hasH = group.some(g => runs[g].axis === 'h');
    const hasV = group.some(g => runs[g].axis === 'v');
    const cells = [...cellSet];
    const n = cells.length;

    const key = runs[group[0]].key;
    let maxH = 0, maxV = 0;
    for (const g of group) {
      const L = runs[g].cells.length;
      if (runs[g].axis === 'h') { if (L > maxH) maxH = L; }
      else if (L > maxV) maxV = L;
    }
    let kind = null;
    if (hasH && hasV) {
      // a 777 is a long run crossing a long run, not merely a big cell count
      if (maxH >= 5 && maxV >= 5) kind = 'triple7';
      else if (n >= 7) kind = 'bar3';
      else kind = 'bar2';                       // 5 or 6 cells
    } else {
      const L = maxH > maxV ? maxH : maxV;
      if (L >= COLS) kind = 'triple7';          // a whole row or column
      else if (L >= 5) kind = 'seven';
      else if (L === 4) kind = 'bar1';
    }
    // The block rung. Only where the ladder spawned nothing at all, so no
    // existing shape is taken away and the bomb fills a hole rather than
    // competing for one.
    if (kind === null && covers2x2(cellSet)) kind = 'bomb';

    // where the new piece lands
    let spawn;
    if (hasH && hasV) {
      const hCells = new Set(), vCells = new Set();
      group.forEach(g => runs[g].cells.forEach(x => (runs[g].axis === 'h' ? hCells : vCells).add(x)));
      const cross = cells.filter(x => hCells.has(x) && vCells.has(x));
      const near = (a, b) => Math.abs(colOf(a) - colOf(b)) + Math.abs(rowOf(a) - rowOf(b));
      if (pv !== null && cross.indexOf(pv) >= 0) spawn = pv;
      else if (pv !== null && cross.length) spawn = cross.reduce((bst, x) => near(x, pv) < near(bst, pv) ? x : bst);
      else spawn = cross[0];
    }
    if (spawn === undefined) spawn = (pv !== null && cellSet.has(pv)) ? pv : cells[(n / 2) | 0];

    out.push({ cells, kind, spawn, key });
  }
  return out;
}

// A Single may take one step, and only a step that lands it orthogonally
// beside a BAR it can stack with. Any other direction is refused. Both cells
// are excluded from the search so this reads the same before and after the
// swap, since the two only exchange contents.
function barSlideCompletes(kind, from, to) {
  const sv = barStripes(kind);
  if (sv !== 1) return false;          // only a Single ever slides
  const tc = colOf(to), tr = rowOf(to);
  for (let i = 0; i < NCELL; i++) {
    if (i === from || i === to || covers[i] > 0 || !board[i]) continue;
    const s2 = barStripes(board[i].kind);
    if (!s2 || s2 + 1 > 4) continue;
    const pc = colOf(i), pr = rowOf(i);
    // What matters is where the Single LANDS, not where it starts: the step has
    // to put the two orthogonally together. That is the whole limit. Requiring
    // the partner to already be beside the origin was too tight -- it refused
    // the commonest BAR play of all, two BARs in a line with one gap between
    // them, because the partner sits two cells from the origin.
    if (Math.abs(pc - tc) + Math.abs(pr - tr) === 1) return true;
  }
  return false;
}

function refuseCover(i) {
  nudge = { i, t0: performance.now() };
  SFX.refuse();
  say('That cell is covered. Match into it from a neighbour.');
}

function nudgeDX(i) {
  if (!nudge || nudge.i !== i) return 0;
  const e = performance.now() - nudge.t0;
  if (e > CFG.NUDGE_MS) return 0;
  const k = e / CFG.NUDGE_MS;
  return Math.sin(k * Math.PI * 3) * 5 * (1 - k);
}

// Covered cells a given swap would match through, so the hint can lift the
// panel on exactly the ones the player needs to read.
function coveredCellsInMatch(a, b) {
  const t = board[a]; board[a] = board[b]; board[b] = t;
  const out = [];
  for (const cl of detectClusters(true, null)) for (const i of cl.cells) if (covers[i] > 0) out.push(i);
  const t2 = board[a]; board[a] = board[b]; board[b] = t2;
  return out;
}

// THE one definition of a legal swap. tryMove and findMoves both call it, so
// the rules the player plays by and the rules the solver reasons about cannot
// drift apart. They differ in exactly one respect, passed in: a real player
// swap may complete a match through a cover, while the solver must not count
// those, or the hint would point at hidden pieces.
function swapLegal(a, b, allowCovered) {
  const pa = board[a], pb = board[b];
  if (!pa || !pb) return false;
  // a Single BAR does nothing on its own: it neither detonates nor matches
  const detonates = k => k !== 'sym' && k !== 'bar1';
  const sa = barStripes(pa.kind), sb = barStripes(pb.kind);
  const stacks = sa > 0 && sb > 0 && (sa === 1 || sb === 1) && sa + sb <= 4;
  if (detonates(pa.kind) || detonates(pb.kind) || stacks) return true;
  // a Single can be walked, but only in a direction that closes on a partner
  if (barSlideCompletes(pa.kind, a, b)) return true;
  if (barSlideCompletes(pb.kind, b, a)) return true;
  const t = board[a]; board[a] = board[b]; board[b] = t;
  const hit = detectClusters(allowCovered, null).length > 0;
  const t2 = board[a]; board[a] = board[b]; board[b] = t2;
  return hit;
}

// Every swap the player could make. Covered cells are skipped on purpose, so
// the hint never points at a match running through one.
function findMoves(collectAll, seeCovered) {
  const found = [];
  for (let i = 0; i < NCELL; i++) {
    if (covers[i] > 0 || !board[i]) continue;
    const c = colOf(i), r = rowOf(i);
    for (const [dc, dr] of [[1, 0], [0, 1]]) {
      const c2 = c + dc, r2 = r + dr;
      if (c2 >= COLS || r2 >= ROWS) continue;
      const j = idx(c2, r2);
      if (covers[j] > 0 || !board[j]) continue;
      if (!swapLegal(i, j, !!seeCovered)) continue;
      if (!collectAll) return [[i, j]];
      found.push([i, j]);
    }
  }
  return found;
}
const hasVisibleMove = () => findMoves(false, false).length > 0;   // the run ends on what the player can see

/* ============================ board setup ============================ */
function fillFresh() {
  for (let i = 0; i < NCELL; i++) board[i] = newSym();
}
function scramble() {
  const pieces = board.filter(Boolean);
  for (let i = pieces.length - 1; i > 0; i--) { const j = (dayGame ? dayAny : rnd)(i + 1); const t = pieces[i]; pieces[i] = pieces[j]; pieces[j] = t; }
  for (let i = 0; i < NCELL; i++) board[i] = pieces[i];
}
function settleLegal(builder) {
  for (let tries = 0; tries < 400; tries++) {
    builder();
    if (detectClusters(true, null).length === 0 && hasVisibleMove()) return true;
  }
  // last resort: clear any match by hand
  builder();
  let guard = 0;
  while (detectClusters(true, null).length && guard++ < 200) {
    for (const cl of detectClusters(true, null)) for (const i of cl.cells) board[i] = newSym();
  }
  return hasVisibleMove();
}
function addCovers(n) {
  const free = [];
  for (let i = 0; i < NCELL; i++) if (covers[i] === 0) free.push(i);
  let placed = 0;
  for (let k = 0; k < n && free.length; k++) {
    if (coverCount() >= CFG.COVER_CAP) break;
    const pick = rnd(free.length);
    covers[free[pick]] = upCoverLayers();
    free.splice(pick, 1);
    placed++; counts.covers++;
  }
  return placed;
}
const coverCount = () => covers.reduce((a, b) => a + (b > 0 ? 1 : 0), 0);

function newRun() {
  // The loadout is fixed FIRST, before anything reads a rule through it, and
  // does not move again until the next run: changing the picker mid-run must
  // not reach a run already in flight.
  loadout = (BANK.loadout || []).filter(id => (BANK.owned || []).indexOf(id) >= 0)
                                .slice(0, CFG.LOADOUT_MAX);
  stuck = false;
  board = new Array(NCELL).fill(null);
  covers = new Array(NCELL).fill(0);
  score = 0; level = 1; levelFloor = 0; levelReq = levelReqFor(1);
  refillAbilities(); pocket = null;
  if (typeof syncAbilities === 'function') { armed = null; syncAbilities(); }
  pot = 0; rescues = 0;
  cascade = 0; sel = null; pivot = null; spin = null; gameOver = false;
  floaters = [];
  clearList = []; swapA = swapB = null; hint = null;
  for (const k in counts) counts[k] = 0;
  settleLegal(fillFresh);
  addCovers(upCoversStart());
  if (hasUp('opener')) {
    const free = [];
    for (let i = 0; i < NCELL; i++) if (!covers[i]) free.push(i);
    if (free.length) { board[free[rnd(free.length)]] = newSpec('seven'); counts.seven++; }
  }
  setPhase('idle');
  say('Match three or more. Four in a line makes a BAR, a 2 by 3 block a bomb.');
  document.getElementById('over').classList.remove('on');
  syncHud();
}

/* ============================ phases ============================ */
// The run is written out whenever it comes to rest, which is the only moment its
// state is meaningful. Nothing is lost by closing the tab.
function setPhase(p) { phase = p; if (p === 'idle' || p === 'over') runSnap(); }
function say(t) { msgText = t; document.getElementById('msg').textContent = t; }

function tryMove(a, b, force) {
  if (phase !== 'idle' || gameOver) return;
  const legal = swapLegal(a, b, true);
  if (dayGame && !daySwap(a, b, legal)) return;

  hint = null;
  // `force` is the Nudge: the swap sticks even with no match behind it, which
  // is the whole point of it. Everything after this is the ordinary path, so a
  // nudge that happens to line something up resolves exactly like a real move.
  swapA = a; swapB = b; swapT = 0; swapRevert = !legal && !force;
  cascade = 0; pivot = b; sel = null;
  setPhase('swap');
  if (swapRevert) SFX.refuse(); else SFX.swap();
}

function afterSwap() {
  const t = board[swapA]; board[swapA] = board[swapB]; board[swapB] = t;
  const pa = board[swapA], pb = board[swapB];

  // Three 7s in a line is the biggest thing that happens on this board, and
  // the ordinary 7 rule was stealing it. Swapping a 7 into place to COMPLETE a
  // line fired that one 7 as a spin and left the other two standing, so the
  // super power could only ever go off when a cascade happened to finish the
  // line by itself -- sevenLine() was consulted in endChain() and nowhere
  // else, which a swap never reaches. Checked here and first, for exactly the
  // reason the Double cross is checked before stacking: whatever the player
  // deliberately built has to be read before the generic rule gets to it.
  const line7 = sevenLine();
  if (line7) { fireSevenRow(line7); return; }

  // Two Doubles that end up together cross their lanes: one clears the row, the
  // other the column, centred on the cell the player dragged to. This covers
  // both swapping two adjacent Doubles directly and stepping a Double into the
  // gap beside another one -- the same step-to-meet rule Singles get. Checked
  // BEFORE stacking, because a Single beside the landing cell would otherwise
  // hijack the swap into a Triple and leave the second Double standing.
  for (const at of [swapB, swapA]) {
    if (!doubleMeets(at)) continue;
    const cells = new Set();
    const cc = colOf(at), rr = rowOf(at);
    for (let k = 0; k < COLS; k++) cells.add(idx(k, rr));
    for (let k = 0; k < ROWS; k++) cells.add(idx(cc, k));
    say('Two Doubles crossed — a full row and column.');
    beginClear([...cells], new Set([at]), { at, name: 'CROSSED', bonus: (CFG.BONUS.bar2 || 0) * 2 });
    return;
  }

  // Stacking BARs. Stripes add up and a Single is the only piece that stacks:
  // 1+1 makes a Double, 2+1 a Triple, 3+1 a Lucky 7. Two Doubles are 2+2, which
  // is no tier and has no Single in it, so they just fire.
  // A BAR stacks with any BAR it ends up beside, so a Single can be slid into
  // position against a Double rather than the two having to start adjacent.
  for (const at of [swapB, swapA]) {
    const st = barStackTarget(at);
    if (!st) continue;
    board[st.other] = null;
    board[at] = newSpec(st.up);
    counts[st.up]++;
    addScore(CFG.BONUS[st.up] || 0);
    if (st.up === 'seven') SFX.seven(); else SFX.made(st.up);
    say(st.up === 'seven' ? 'Three stripes and one more — that is a Lucky 7.'
        : 'BARs stacked into a ' + (st.up === 'bar2' ? 'Double' : 'Triple') + ' BAR.');
    cascade = 0;
    applyGravity();
    return;
  }

  // Otherwise a special fires when swapped with anything -- except a Single
  // BAR, which does not detonate at all. It is a building block, so swapping
  // one with an ordinary symbol simply moves it, leaving it on the board to be
  // walked over to another BAR.
  const detonates = k => k !== 'sym' && k !== 'bar1';
  const specials = [];
  if (detonates(pa.kind)) specials.push({ at: swapA, piece: pa, other: pb });
  if (detonates(pb.kind)) specials.push({ at: swapB, piece: pb, other: pa });

  // A 777 PIECE -- the one a 5-long cross or a whole row spawns -- used to fall
  // through to the generic branch below, where specialCells has no case for it.
  // It paid its 2,000 and cleared nothing but the cell it sat on: the rarest
  // piece on the board was the weakest. Swapping one with anything fires the
  // jackpot, the same as bringing two Lucky 7s together.
  const t7 = specials.find(s => s.piece.kind === 'triple7');
  if (t7) {
    for (const s of specials) consume(s.at);
    fireTriple7();
    return;
  }

  if (specials.length === 2 && pa.kind === 'seven' && pb.kind === 'seven') {
    consume(swapA); consume(swapB);
    fireTriple7();
    return;
  }
  // Two specials brought together are worth more than one after the other, and
  // every pair has a blast of its own. This used to be a plain sum: two Triples
  // each took a random symbol, sometimes the same one, and the two best BARs on
  // the board went for eight tiles.
  if (specials.length === 2 && !specials.some(s => s.piece.kind === 'seven')) {
    const cb = comboBlast(pa.kind, pb.kind, swapB);
    say(cb.say);
    counts.combo = (counts.combo || 0) + 1;
    beginClear(cb.cells, new Set([swapA, swapB]), { at: swapB, name: cb.name, rays: cb.rays,
      bonus: (CFG.BONUS[pa.kind] || 0) + (CFG.BONUS[pb.kind] || 0) });
    return;
  }
  if (specials.length) {
    const cells = new Set();
    let bonus = 0;
    let startSpin = false;
    for (const s of specials) {
      if (s.piece.kind === 'seven') { startSpin = true; cells.add(s.at); continue; }
      bonus += CFG.BONUS[s.piece.kind] || 0;
      for (const i of specialCells(s.piece.kind, s.at, s.other)) cells.add(i);
      cells.add(s.at);
    }
    if (startSpin) {
      for (const s of specials) if (s.piece.kind === 'seven') consume(s.at);
      beginSpin('Lucky 7 — tap each reel to stop it.');
      return;
    }
    beginClear([...cells], new Set(specials.map(s => s.at)), { at: specials[0].at, rays: specials[0].piece.kind === 'bar3', bonus });
    return;
  }
  stepResolve(true);
}

// Is the piece at `at` a Double sitting orthogonally beside another Double?
function doubleMeets(at) {
  if (!board[at] || board[at].kind !== 'bar2') return false;
  const c = colOf(at), r = rowOf(at);
  for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const c2 = c + d[0], r2 = r + d[1];
    if (c2 < 0 || c2 >= COLS || r2 < 0 || r2 >= ROWS) continue;
    const j = idx(c2, r2);
    if (covers[j] === 0 && board[j] && board[j].kind === 'bar2') return true;
  }
  return false;
}

// Does the BAR at `at` sit beside a BAR it can stack with? Returns the partner
// cell and the tier they make, or null.
function barStackTarget(at) {
  const p = board[at];
  const s = p ? barStripes(p.kind) : 0;
  if (!s) return null;
  const c = colOf(at), r = rowOf(at);
  for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const c2 = c + d[0], r2 = r + d[1];
    if (c2 < 0 || c2 >= COLS || r2 < 0 || r2 >= ROWS) continue;
    const j = idx(c2, r2);
    if (covers[j] > 0 || !board[j]) continue;
    const s2 = barStripes(board[j].kind);
    if (!s2 || (s !== 1 && s2 !== 1)) continue;
    const up = ['', '', 'bar2', 'bar3', 'seven'][s + s2];
    if (up) return { other: j, up };
  }
  return null;
}

/* The symbol there is most of, counting only what the player can see. A Triple
   that is not swapped with a symbol takes this one: it used to pick at random,
   which felt like nothing in particular had happened. */
function commonSym() {
  const n = new Array(CFG.SYMS).fill(0);
  for (let i = 0; i < NCELL; i++) if (board[i] && board[i].kind === 'sym' && covers[i] === 0) n[board[i].sym]++;
  return n.indexOf(Math.max(...n));
}
/* What two specials do together, centred where the player brought them. The size
   goes up with what the pair cost to build, and two Triples take everything.
     bomb + bomb       a 5 by 5
     bomb + Double     three rows
     bomb + Triple     every one of the commonest symbol goes off, and takes
                       the tiles beside it
     Double + Double   its row and its column (handled above, by stepping too)
     Double + Triple   row and column, and every one of the commonest symbol
     Triple + Triple   the whole board
   A blast still cannot touch a 7, and still wears one layer off any cover. */
function comboBlast(ka, kb, at) {
  const c = colOf(at), r = rowOf(at), S = new Set([at]), k = [ka, kb].sort().join('+');
  const add = (x, y) => { if (x >= 0 && x < COLS && y >= 0 && y < ROWS) S.add(idx(x, y)); };
  const cross = () => { for (let i = 0; i < COLS; i++) add(i, r); for (let i = 0; i < ROWS; i++) add(c, i); };
  const each = f => { const s = commonSym(); for (let i = 0; i < NCELL; i++) if (board[i] && board[i].kind === 'sym' && board[i].sym === s) f(colOf(i), rowOf(i)); };
  let name, say, rays = false;
  if (k === 'bar3+bar3') {
    for (let i = 0; i < NCELL; i++) S.add(i);
    name = 'WHOLE BOARD'; say = 'Two Triples — the whole board goes!';
  } else if (k === 'bar2+bar3') {
    cross(); each(add); rays = true;
    name = 'CROSS AND SWEEP'; say = 'Double and Triple — a cross and a sweep.';
  } else if (k === 'bar3+bomb') {
    each((x, y) => { add(x, y); add(x + 1, y); add(x - 1, y); add(x, y + 1); add(x, y - 1); }); rays = true;
    name = 'BOMBS AWAY'; say = 'Bomb and Triple — bombs everywhere!';
  } else if (k === 'bar2+bomb') {
    for (let d = -1; d <= 1; d++) for (let i = 0; i < COLS; i++) add(i, r + d);
    name = 'THREE ROWS'; say = 'Bomb and Double — three rows at once.';
  } else if (k === 'bar2+bar2') {
    cross(); name = 'CROSSED'; say = 'Two Doubles crossed — a full row and column.';
  } else {
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) add(c + x, r + y);
    name = 'BIG BOMB'; say = 'Two bombs — a blast five tiles wide.';
  }
  return { cells: [...S], name, say, rays };
}

function specialCells(kind, at, other) {
  const out = [];
  const c = colOf(at), r = rowOf(at);
  if (kind === 'bar1') {
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const c2 = c + dc, r2 = r + dr;
      if (c2 >= 0 && c2 < COLS && r2 >= 0 && r2 < ROWS) out.push(idx(c2, r2));
    }
  } else if (kind === 'bar2') {
    for (let k = 0; k < COLS; k++) out.push(idx(k, r));   // its row, nothing else
  } else if (kind === 'bomb') {
    // the square you built, scaled up: a 3x3 around it
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const c2 = c + dc, r2 = r + dr;
      if (c2 >= 0 && c2 < COLS && r2 >= 0 && r2 < ROWS) out.push(idx(c2, r2));
    }
  } else if (kind === 'bar3') {
    let target = other && other.kind === 'sym' ? other.sym : commonSym();
    for (let i = 0; i < NCELL; i++) if (board[i] && board[i].kind === 'sym' && board[i].sym === target) out.push(i);
    out.push(at);
  }
  return out;
}

function fireTriple7() {
  counts.triple7++;
  const bonus = Math.round(levelReq * 0.5);
  addScore(CFG.BONUS.triple7 + bonus);
  addFloat([idx(COLS >> 1, ROWS >> 1)], CFG.BONUS.triple7 + bonus, 1, '777');
  beginSpin('777 — the jackpot. A large payout, and the whole board spins.');
}

// allowCovered applies only to the step a player swap forms directly
function stepResolve(playerStep) {
  // covered pieces take part in every match now, not only a player's own swap
  const clusters = detectClusters(true, playerStep ? pivot : null);
  if (!clusters.length) { endChain(); return; }

  const mult = cascade + 1;
  const toClear = new Set();
  const spawns = [];
  for (const cl of clusters) {
    for (const i of cl.cells) toClear.add(i);
    if (cl.kind) spawns.push(cl);
  }
  let bonus = 0;
  for (const s of spawns) bonus += CFG.BONUS[s.kind] || 0;
  resolveClear([...toClear], spawns, mult, bonus);
}

// A blast that swallows another special used to delete it where it stood.
// Measured over 400 runs: about one detonating special in fifty vanished that
// way, for nothing. Now it goes off, and whatever IT reaches can set off the
// next one.
//
// The 7s are the exception, and not for balance: firing one starts a slot
// spin, which takes over the screen and cannot happen in the middle of a
// clear. So rather than destroy one or defer it into a tangle of phase state,
// a blast simply cannot touch a 7. It survives where it stands. That also
// happens to be the right feeling for the rarest piece on the board.
const CHAIN_KINDS = new Set(['bomb', 'bar2', 'bar3']);
const BLAST_PROOF = new Set(['seven', 'triple7']);

// A blast travels. Each tile goes a little after the ones nearer the middle, so
// the eye can follow what a special reached, and the bigger it is the longer it
// takes. `blast` is what the drawing reads; an ordinary match has none.
const BLAST_STEP = 34;                     // ms for the blast to cross one tile
let blast = null, clearMs = CFG.CLEAR_MS;

function resolveClear(cells, spawns, mult, bonus, started, from) {
  // where each special went off, and when: the first at once, a chained one as
  // soon as the blast that set it off arrives
  const reach = new Map(), far = (a, b) => Math.hypot(colOf(a) - colOf(b), rowOf(a) - rowOf(b));
  const step = from && from.name ? BLAST_STEP * 1.6 : BLAST_STEP;       // a pair is worth watching
  const wave = (at, list, t0) => { for (const i of list) { const d = t0 + far(at, i) * step; if (!(reach.get(i) <= d)) reach.set(i, d); } };
  if (from) wave(from.at, cells, 0);

  const lit = new Set(started || []);
  const set = new Set(cells);
  let chained = 0;
  // Each special, once fired, is in `lit` and cannot fire again, so this
  // terminates on its own; the cap is there so one clear cannot swallow an
  // entire improbable board in a single step.
  for (let guard = 0; guard < CFG.CHAIN_CAP; guard++) {
    let at = -1;
    for (const i of set) {
      const p = board[i];
      if (p && CHAIN_KINDS.has(p.kind) && !lit.has(i)) { at = i; break; }
    }
    if (at < 0) break;
    lit.add(at); chained++;
    bonus += CFG.BONUS[board[at].kind] || 0;
    const hit = specialCells(board[at].kind, at, null);
    for (const j of hit) set.add(j);
    wave(at, hit, (reach.get(at) || 0) + 60);
  }
  if (chained) {
    counts.chain += chained;
    if (!from) SFX.made('bar3');
    if (!from || !from.name) say(chained === 1 ? 'The blast set off another one.'
        : 'A chain \u2014 ' + chained + ' specials went off in turn.');
  }
  // a 7 caught in the blast is left standing
  cells = [...set].filter(i => !(board[i] && BLAST_PROOF.has(board[i].kind)));
  // Cover rule. Clearing the piece under a cover does NOT take the panel: a new
  // piece simply falls in behind it. Covers come off only by being scratched
  // from the sides, so a cover is a window you match through, not an obstacle
  // a single lucky match removes.
  let broke = 0, scratchedAny = false;

  // A cover wears when a clear touches it, whether the clear ran through it or
  // beside it. Through-cover clears used to be skipped, which meant a cover in
  // an active column could be matched through forever and never come off --
  // and since covered cells count toward every match, that was most of them.
  // The panel still never vanishes on the spot: it wears a layer like anything
  // else, so a 2-layer cover needs two hits of either kind. The Set keeps it to
  // one layer per resolve however many cleared cells touch it.
  const scratch = new Set();
  for (const i of cells) {
    if (covers[i] > 0) scratch.add(i);
    const c = colOf(i), r = rowOf(i);
    for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c2 = c + d[0], r2 = r + d[1];
      if (c2 < 0 || c2 >= COLS || r2 < 0 || r2 >= ROWS) continue;
      const j = idx(c2, r2);
      if (covers[j] > 0) scratch.add(j);
    }
  }
  for (const j of scratch) { covers[j]--; scratchedAny = true; if (covers[j] === 0) broke++; }
  if (scratchedAny && !broke) SFX.scratch();

  const real = cells.filter(i => board[i]);
  // the bonus is in the number that floats up: it used to be paid quietly, so a
  // Triple said +12 and was worth 62. Tiles taken by a pair count twice.
  const paid = real.length * CFG.BASE_POINTS * mult * (from && from.name ? CFG.COMBO_TILES : 1) + bonus + (from && from.bonus || 0);
  addScore(paid);
  addFloat(real, paid, mult, from && from.name);
  if (broke) SFX.uncover();

  // place new specials, then clear the rest
  const realSet = new Set(real);
  const spawnMap = new Map();
  const usable = i => realSet.has(i) && covers[i] === 0 && !spawnMap.has(i);
  for (const s of spawns) {
    let at = usable(s.spawn) ? s.spawn : (s.cells || []).find(usable);
    if (at === undefined) at = real.find(usable);
    if (at === undefined) continue;
    spawnMap.set(at, s.kind);
    counts[s.kind]++;
    if (s.kind === 'triple7') SFX.jackpot(); else if (s.kind === 'seven') SFX.seven(); else SFX.made(s.kind);
  }

  clearList = real.filter(i => !spawnMap.has(i)).map(i => ({ i, p: board[i], d: reach.get(i) || 0 }));
  const last = clearList.reduce((m, e) => Math.max(m, e.d), 0);
  clearMs = CFG.CLEAR_MS + last;
  blast = reach.size ? { at: from ? from.at : [...lit][0], n: clearList.length, last, step, rays: !!(from && from.rays), name: from && from.name } : null;
  if (blast) SFX.blast(clearList.length);
  for (const [at, kind] of spawnMap) board[at] = newSpec(kind);
  clearT = 0;
  SFX.clear(mult - 1);
  if (real.length >= 5 || mult > 1) SFX.coins(mult - 1);
  setPhase('clear');
}

function beginClear(cells, started, from) {
  const spawns = [];
  resolveClear(cells.filter(i => board[i]), spawns, cascade + 1, 0, started, from);
}

function applyGravity() {
  for (let c = 0; c < COLS; c++) {
    let write = ROWS - 1;
    for (let r = ROWS - 1; r >= 0; r--) {
      const i = idx(c, r);
      if (!board[i]) continue;
      if (write !== r) {
        const j = idx(c, write);
        board[j] = board[i]; board[i] = null;
        board[j].dy = -(write - r);
      }
      write--;
    }
    const empties = write + 1;
    for (let r = write; r >= 0; r--) {
      board[idx(c, r)] = newSym(undefined, c);
      board[idx(c, r)].dy = -empties;
    }
  }
  setPhase('fall');
}

// BARs no longer travel under their own power, so they stack the moment the
// board settles them against each other.
function autoStack() {
  for (let i = 0; i < NCELL; i++) {
    if (covers[i] > 0 || !board[i] || !barStripes(board[i].kind)) continue;
    const st = barStackTarget(i);
    if (!st) continue;
    board[st.other] = null;
    board[i] = newSpec(st.up);
    counts[st.up]++;
    addScore(CFG.BONUS[st.up] || 0);
    if (st.up === 'seven') SFX.seven(); else SFX.made(st.up);
    say(st.up === 'seven' ? 'Three stripes and one more — that is a Lucky 7.'
        : 'BARs stacked into a ' + (st.up === 'bar2' ? 'Double' : 'Triple') + ' BAR.');
    applyGravity();
    return true;
  }
  return false;
}

// Three Lucky 7s standing in a line. They are not `sym` pieces, so the match
// detector never saw them: you could line three up and nothing happened, which
// is exactly what J hit on level 13. A row of sevens is rarer and far more
// deliberate than swapping two together -- the 7s have to survive the cascades
// that made them -- so it pays above the 777 jackpot and hands a rescue back.
function sevenLine() {
  const isSeven = i => board[i] && board[i].kind === 'seven';
  for (const [dc, dr, cMax, rMax] of [[1, 0, COLS, ROWS], [0, 1, COLS, ROWS]]) {
    for (let c = 0; c < cMax; c++) for (let r = 0; r < rMax; r++) {
      const run = [];
      for (let k = 0; ; k++) {
        const c2 = c + dc * k, r2 = r + dr * k;
        if (c2 >= COLS || r2 >= ROWS || !isSeven(idx(c2, r2))) break;
        run.push(idx(c2, r2));
      }
      if (run.length >= 3) return run;
    }
  }
  return null;
}

function fireSevenRow(cells) {
  counts.sevenRow++;
  for (const i of cells) consume(i);
  // three jackpots' worth plus the whole level target, so it reads as the
  // biggest thing on the board without being a free win on its own
  const won = CFG.BONUS.triple7 * 3 + levelReq;
  addScore(won);
  addFloat(cells, won, 1, 'THREE 7s');
  // and the rescue back: in a push-your-luck game the safety is worth more
  // than the money, and it cannot be bought with chips mid-run
  const gave = rescues > 0;
  if (gave) rescues--;
  SFX.jackpot();
  const many = cells.length > 3 ? String(cells.length) : 'THREE';
  beginSpin(many + ' 7s IN A ROW — the big one. Triple the jackpot, the level paid out' +
    (gave ? ', and a rescue back.' : '.'));
}

function endChain() {
  const row7 = sevenLine();
  if (row7) { fireSevenRow(row7); return; }
  if (dayGame) { dayRest(); return; }
  if (score - levelFloor >= levelReq) { levelUp(); return; }   // levelUp offers the choice
  if (!hasVisibleMove()) { offerRescue(); return; }
  sel = null; pivot = null; cascade = 0;
  setPhase('idle');
  syncHud();
}

// A rescue is paid out of the POT, not the wallet, and the share climbs each
// time it is taken: a quarter, then a half, then three quarters. Flat at a
// quarter it would always have beaten dying -- which also keeps a quarter -- and
// a choice only one answer ever survives is not a choice. It used to DOUBLE,
// which made the third cost the whole pot, so canRescue (cost < pot) never
// offered it and the Third rescue upgrade bought nothing.
const rescueShare = () => CFG.RESCUE_STEPS[Math.min(rescues, CFG.RESCUE_STEPS.length - 1)];
const rescueCost  = () => Math.ceil(pot * rescueShare());
const canRescue  = () => rescues < upRescueMax() && pot > 0 && rescueCost() < pot;

// A board with no move the player can SEE is where the run stops: take a rescue
// out of the pot, cash out what is left, or let it go for the consolation.
function offerRescue() {
  stuck = true;                      // no cash-out from here: see below
  const cost = rescueCost();
  const rb = document.getElementById('rescue');
  const cb = document.getElementById('cashout');
  const walkPay = Math.round(pot * upDeathKeep(level) * potMult(level));
  const tail = 'Level ' + level + ' · the pot holds Ƶ' + pot.toLocaleString() +
    '. Walking away banks ' + Math.round(upDeathKeep(level) * 100) + '% of it at ×' + potMult(level).toFixed(2) +
    ', which is Ƶ' + walkPay.toLocaleString() + '.';
  if (canRescue()) {
    document.getElementById('ovt').textContent = 'STUCK';
    document.getElementById('ovp').textContent =
      'No move you can see. A rescue spin shakes the board loose, and your timing decides ' +
      'whether it helps. It is paid out of the pot. ' + tail;
    rb.style.display = '';
    rb.textContent = 'Rescue for Ƶ' + cost.toLocaleString() +
      ' (' + Math.round(rescueShare() * 100) + '% of the pot)';
  } else {
    document.getElementById('ovt').textContent = 'STUCK';
    document.getElementById('ovp').textContent =
      (rescues >= upRescueMax()
        ? 'No move you can see, and this run has taken all ' + upRescueMax() + ' of its rescues. '
        : 'No move you can see, and the pot cannot cover another rescue. ') +
      'Walking away is the way out. ' + tail;
    rb.style.display = 'none';
  }
  // NO cash-out here. Offering the full multiplier on a dead board made
  // walking away strictly worse in every case, so a dead board cost nothing
  // and pushing on was free -- which quietly removed the only risk in the
  // run loop. Cashing out stays one tap away at any moment the board still
  // has a move; once it does not, the choice is the rescue or the quarter.
  cb.style.display = 'none';
  document.getElementById('walk').style.display = '';
  document.getElementById('again').style.display = 'none';
  document.getElementById('tofloor').style.display = 'none';
  document.getElementById('over').classList.add('on');
  setPhase('over');
  syncHud();
}

// What the pot is worth banked right now. The multiplier is a property of the
// level you are ON, earned by having got there, so it is already counted the
// moment a level starts.
const cashValue = () => Math.round(pot * potMult(level));

function closeOver() {
  stuck = false;
  document.getElementById('over').classList.remove('on');
}

// Cashing out ends the run. The pot leaves at full multiplier and the next run
// starts clean -- that is the whole bargain, and it is why pushing on costs
// something real.
function cashOut() {
  if (gameOver) return;
  const paid = cashValue();
  const held = pot;
  gameOver = true;
  bankEarn(paid);
  pot = 0;            // paid out: nothing left to pay again
  runSnap();          // written as finished, so a reload cannot revive it
  closeOver();
  document.getElementById('ovt').textContent = 'ƵASHED OUT';
  document.getElementById('ovp').textContent =
    'Banked Ƶ' + paid.toLocaleString() + ' — a pot of Ƶ' + held.toLocaleString() +
    ' at ×' + potMult(level).toFixed(2) + ' for reaching level ' + level + '. ' +
    'The wallet holds Ƶ' + Math.round(BANK.wallet).toLocaleString() + '. A new run is free.';
  document.getElementById('rescue').style.display = 'none';
  document.getElementById('cashout').style.display = 'none';
  document.getElementById('walk').style.display = 'none';
  document.getElementById('again').style.display = '';
  document.getElementById('tofloor').style.display = '';
  document.getElementById('over').classList.add('on');
  SFX.level();
  setPhase('over');
}

// Letting a dead board go: a quarter of the pot, multiplied. That gap -- between
// a quarter and the whole thing, both at the same multiplier -- is the reason to
// stop while you are ahead. It used to be a quarter FLAT, and the multiplier was
// the part you forfeited, which made the gap so wide that taking a rescue was
// right every single time and declining one cost 92% of the pot's worth.
// A dead board keeps a share of the pot, AND the multiplier applies to it.
//
// It used to be a flat share with no multiplier, and measurement showed what
// that cost: at level 10 walking away threw away 92% of what the pot was
// worth, which made taking a rescue right in 100% of 499 stuck boards, by a
// factor of 12.8. A choice with one answer is not a choice, and this one
// punished the player who answered it by feel rather than by arithmetic --
// exactly the shape this game exists not to have.
//
// Multiplied, a dead board still costs three quarters of the pot, so the risk
// in the run loop is real. It is simply no longer a cliff.
function walkAway() {
  if (gameOver) return;
  const kept = Math.round(pot * upDeathKeep(level) * potMult(level));
  const held = pot;
  gameOver = true;
  bankEarn(kept);
  pot = 0;
  runSnap();
  document.getElementById('ovt').textContent = 'RUN OVER';
  document.getElementById('ovp').textContent =
    'The pot held Ƶ' + held.toLocaleString() + '. ' + Math.round(upDeathKeep(level)*100) + '% of it at ×' +
    potMult(level).toFixed(2) + ' for reaching level ' + level + ' — Ƶ' + kept.toLocaleString() +
    ' — goes to the wallet. Stopping while you were ahead would have paid the whole pot at that ' +
    'multiplier. Nothing you had already banked was ever at risk. A new run is free.';
  document.getElementById('rescue').style.display = 'none';
  document.getElementById('cashout').style.display = 'none';
  document.getElementById('walk').style.display = 'none';
  document.getElementById('again').style.display = '';
  document.getElementById('tofloor').style.display = '';
  document.getElementById('over').classList.add('on');
  setPhase('over');
}

function levelUp() {
  level++;
  // every cover that survived the level thickens
  for (let i = 0; i < NCELL; i++)
    if (covers[i] > 0) covers[i] = Math.min(CFG.COVER_MAX, covers[i] + 1);
  refillAbilities();
  if (typeof syncAbilities === 'function') syncAbilities();
  levelFloor = score;
  levelReq = levelReqFor(level);
  bannerText = 'LEVEL ' + level;
  bannerT = 0;
  levelSpun = false;      // a new level, so the carried spin is owed again
  setPhase('banner');
  SFX.level();
  // covers go on BEFORE the legality check, or a new cover can land on the only
  // move the check just guaranteed and hand the player a dead board
  const added = addCovers(CFG.COVERS_PER_LEVEL);
  // No reshuffle unless the board needs one. It used to scramble at every
  // level, which threw away the position the player had been working and is
  // exactly the kind of interruption the level-end card was removed for.
  // Covers CAN land on the only remaining move, so legality is still checked
  // -- it just intervenes when there is a problem rather than on principle.
  const needsShuffle = !hasVisibleMove() || detectClusters(true, null).length > 0;
  if (needsShuffle) settleLegal(scramble);
  say('Level ' + level + '. The pot holds Ƶ' + pot.toLocaleString() + ' at ×' +
      potMult(level).toFixed(2) + '.' +
      (added ? ' One more cover added.' : ' Cover cap reached.') +
      (needsShuffle ? ' Board reshuffled — no moves were left.' : ''));
  syncHud();
  runSnap();
  // No choice is offered here any more, and no reel spin either: the banner
  // runs and play resumes. Spins still happen, but as something earned with a
  // Lucky 7 on the board rather than a toll paid at every level.
  // have landed. Offering it here set the phase to 'over' immediately, the
  // banner never ticked, and the between-levels spin silently stopped
  // happening.
}

// The decision, at the one moment it has information: the multiplier has just
// gone up and the board has just got harder. Push on is one tap and is where
// the eye lands; cashing out is right next to it, not buried.

// Nothing banks as it is earned any more: it goes into the pot, which a dead
// board mostly takes back. `score` is the run's cumulative total and is what
// level progress is measured against; `pot` is that same money minus whatever
// rescues have cost, and is the only figure at risk.
// The daily board has no pot: its points are paid out when it is finished.
function addScore(n) { score += n; if (!dayGame) pot += n; syncHud(); }

/* ============================ slot roll ============================ */
function beginSpin(message, cosmetic) {
  if (!cosmetic) counts.rolls++;
  const fixed = !!dayGame && !cosmetic;           // you say when each one stops; where is the same for everybody
  if (fixed) message = message.replace(', the level paid out', ', and then some');
  say(message);
  spin = {
    cols: [],
    started: performance.now(),
    cosmetic: !!cosmetic,
    stopped: 0
  };
  for (let c = 0; c < COLS; c++) {
    spin.cols.push({
      spinning: true, off: 0,
      speed: CFG.SPIN_SPEED_MIN + Math.random() * (CFG.SPIN_SPEED_MAX - CFG.SPIN_SPEED_MIN),
      snapping: false, snapFrom: 0, snapTo: 0, snapT: 0,
      fix: fixed ? dayGame.luck.reel(ROWS) : -1,
      // the cutscene stops itself, left to right
      autoAt: cosmetic ? performance.now() + 420 + c * CFG.CUTSCENE_STAGGER : null
    });
  }
  setPhase('spin');
}

// a finger on a reel. On the daily board it runs on, under a turn, to its own place
function tapReel(c) {
  const rc = spin.cols[c];
  if (rc.fix < 0) stopReel(c); else if (rc.spinning && rc.autoAt === null) { rc.autoAt = performance.now(); SFX.tick(); }
}
function stopReel(c) {
  const rc = spin.cols[c];
  if (!rc.spinning || rc.snapping) return;
  if (spin.cosmetic) {
    // land on a whole number of turns so the arrangement is untouched
    rc.spinning = false; rc.snapping = true;
    rc.snapFrom = rc.off; rc.snapTo = Math.ceil(rc.off / ROWS) * ROWS; rc.snapT = 0;
    SFX.reelStop(c);
    return;
  }
  rc.spinning = false; rc.snapping = true;
  const cellPx = 1; // offsets are kept in cell units
  let k = Math.round(rc.off);
  if (rc.fix >= 0) { k = Math.ceil(rc.off); while (k % ROWS !== rc.fix) k++; }
  rc.snapFrom = rc.off; rc.snapTo = k; rc.snapT = 0;
  SFX.reelStop(c);
}

function finishReel(c) {
  const rc = spin.cols[c];
  const k = spin.cosmetic ? 0 : ((Math.round(rc.snapTo) % ROWS) + ROWS) % ROWS;
  if (k) {
    const arr = [];
    for (let r = 0; r < ROWS; r++) arr.push(board[idx(c, r)]);
    const out = new Array(ROWS);
    for (let r = 0; r < ROWS; r++) out[(r + k) % ROWS] = arr[r];
    for (let r = 0; r < ROWS; r++) board[idx(c, r)] = out[r];
  }
  rc.snapping = false; rc.off = 0; rc.done = true;
}

function spinDone() {
  const wasCosmetic = spin && spin.cosmetic;
  spin = null;
  if (wasCosmetic) {   // the shuffle is already settled and legal
    cascade = 0; pivot = null; sel = null;
    setPhase('idle'); syncHud();
    return;
  }
  cascade = 0; pivot = null;
  const clusters = detectClusters(true, null);
  if (clusters.length) { stepResolve(false); say('Reels landed on a match.'); }
  else { say('Reels landed. No match — your move.'); endChain(); }
}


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

  return { score: dayReplay, RULES: DAY_RULES, SWAPS: DAY_SWAPS, CFG };
}
export const { score, RULES, SWAPS, CFG } = rules();
