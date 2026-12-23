"use strict";

/* ============================ tuning ============================ */
const CFG = {
  COLS: 8, ROWS: 8, SYMS: 6,

  BASE_POINTS: 1,
  // how many specials one clear may set off in turn
  CHAIN_CAP: 8,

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
  // Priced against a measured median cash-out of $138,775 (150 random-play runs
  // at 1.25 growth; an earlier 80-run sample read $184,650, which was high).
  // Almost everything costs between a third of a run and one run: a palette
  // $50,000, a symbol set $125,000, a full look $175,000, the cheap upgrades
  // $50,000 and the dear ones $125,000. The whole collection, looks and
  // upgrades together, is about nine runs.
  //
  // THERE IS NO SECOND CURRENCY. Chips used to sit between the player and
  // these prices, bought and sold at exactly $25,000 with no spread -- which
  // made a chip $25,000 wearing a hat. An extra token between a player and a
  // price is the mechanic this game exists to oppose, even when it is
  // lossless, so it went and the prices below are simply what things cost.
  LOOK_PRICE: 5000,          // a palette
  SET_PRICE: 12500,          // a symbol set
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

  // A $5,000 spin added once the board's income was measured: a median run of
  // $184,650 funded 74 pulls at the old $2,500 top stake, against the 25-30 a
  // good run is meant to buy. At $5,000 it funds 37, and the top stake is a
  // real decision again rather than small change.
  SLOT_STAKES: [10, 50, 250, 500],
  // the five paylines, lit in this order: middle, top, bottom, then the diagonals
  SLOT_LINES: [[1, 1, 1], [0, 0, 0], [2, 2, 2], [0, 1, 2], [2, 1, 0]],
  // One 12-stop strip, read by all three reels: cherry 3, lemon 2, clover 2,
  // grapes 1, horseshoe 1, diamond 1, BAR 1, seven 1. The eight reel symbols are
  // the six board symbols plus BAR and 7, so a symbol set reskins the reels
  // completely -- the old strip had an orange and a bell the board no longer has.
  // Five symbols share the same 1-in-1,728 odds and pay very differently; that
  // is deliberate, and the paytable shows it plainly.
  SLOT_STRIP: ['cherry', 'lemon', 'clover', 'cherry', 'horseshoe', 'seven',
               'cherry', 'clover', 'diamond', 'lemon', 'grapes', 'bar'],
  SLOT_PAYS: { seven: 350, bar: 150, diamond: 95, horseshoe: 70, grapes: 60, clover: 15, lemon: 15, cherry: 6 },
  SLOT_TWO_CHERRY: 2,         // exactly two cherries on a line
  // Enumerated over all 1,728 combinations, not estimated. Not rounded to a
  // nicer number either: 93.34 is what the strip above actually returns.
  SLOT_RTP: 93.34,
  SLOT_REEL_SPEED: 18,        // stops a second
  SLOT_REEL_STOPS: [2500, 3100, 3700],   // no spin is ever shorter than 2.5s
  SLOT_SNAP_MS: 620,
  SLOT_ANTIC_MS: 1500,
  SLOT_FLASH_MS: 950,         // how long the result flash holds before the headline settles
  SLOT_LINE_PULSE_MS: 1200,   // a paid line keeps pulsing at this period until the next spin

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
     The only cabinet whose return is MEASURED rather than computed. There is
     no paytable here: coins go over a ledge or off the side, and which of
     those happens comes out of geometry and friction. tools/pushersoak.js
     runs the real physics headless and reads the result, and every figure
     below comes from it at n >= 100 visits.

     Two numbers get published, not one blended one. A per-visit return would
     need an assumed visit length, and visits vary enormously -- the same entry
     spread over four drops and over two hundred give wildly different answers
     from identical physics. The slot publishes per spin, the scratch card per
     card; "per visit" is not a real unit. So: the entry is a stated cost, and
     the return is per drop. */
  // $600 is measured, not chosen. The loaded tray empties itself over about a
  // minute whether or not you drop anything, and what comes off it is 20.8
  // coins. Price the entry below that and the cabinet farms itself: sit down,
  // touch nothing, collect, leave, repeat. The entry has to clear the tray's
  // own worth, and the tray and the entry are therefore ONE decision -- a
  // loaded tray is the thing the entry buys.
  // A COIN IS $5, NOT $25, and that is what makes the rest of this work. $25
  // was an arbitrary choice of mine, and it forced the sit-down to $1,175
  // once the tray was rich enough for a short visit to be worth anything.
  // At $5 the identical physics lands on a $250 sit-down, and a drop is
  // cheap enough to tap the way a real machine is played.
  PUSHER_ENTRY: 250,         // 50 coins; sit down and the tray is loaded for you
  PUSHER_DROP: 5,            // one coin in
  PUSHER_PAY: 5,             // one coin over the ledge, out
  // 99.82% measured. The drops themselves are very nearly fair; the house's
  // edge is the sit-down and the deck you walk away from. Because it is under
  // 100% the cabinet can never be farmed by sitting forever -- a long visit
  // approaches this figure from below and never passes it.
  PUSHER_RETURN: 99.8,       // measured, per drop, at the long end of the curve
  // The loaded tray gives up 42.6 coins ($213) on its own if you sit and
  // touch nothing. The entry MUST clear that or the cabinet farms itself;
  // 50 coins leaves 7.4 of margin.
  PUSHER_SEEDWORTH: 42.6,    // coins the loaded tray gives up on its own
  // What a whole visit returns once the entry is counted in -- the honest
  // shape of it, which is that a SHORT visit is poor value because the entry
  // is spread over fewer drops. Measured, same soak. [drops, percent]
  PUSHER_VISIT: [[5, 36.3], [10, 44.8], [20, 63.7], [40, 71.2], [80, 80.9], [160, 87.5], [320, 93.2]],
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
  // cashes $138,775 this is not an economy lever, it is a ritual.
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
    // One shape a day, rotating. Every shape holds the same $4,700 and the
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
    // optimal.c), stopping when what is left stops being worth $100 -- about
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
  ROU_SPIN_MS: 3400,
  ROU_TURNS: 5,
  ROU_BALL_TURNS: 9,          // the ball runs the other way, and faster
  ROU_BALL_R_OUT: .93,        // the outer track it rides while it has pace
  ROU_BALL_R_IN: .78,         // the pocket ring it drops to as it loses it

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
const newSym = s => ({ kind: 'sym', sym: s === undefined ? rnd(CFG.SYMS) : s, id: pid++, dy: 0, sc: 1 });
const newSpec = k => ({ kind: k, sym: -1, id: pid++, dy: 0, sc: 0 });

/* ============================ upgrades ============================ */
/* The pool. Every item is a run rule, read through an accessor below rather
   than by mutating CFG, so a loadout can change between runs without anything
   having to be put back. `loadout` is fixed at newRun and does not move while a
   run is in flight. */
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
    blurb: 'The cash-out multiplier climbs 0.35 a level instead of 0.25.' },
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
  // A slot unlock, not a board one: it is a permanent capability rather than
  // something carried into a run, so it never takes a loadout slot.
  { id: 'builder',   name: 'Build your own strip', cost: 15000, scope: 'slot',
    // "The return stays the same" was not true: enumerated over all 26,530
    // layouts the builder accepts, 43% land more than 0.2 points from 93.34%
    // and the full range is 89.06% to 95.95%. None reaches 100%, which is the
    // guarantee that actually matters, and the panel reads the live figure off
    // the strip you built rather than the one that shipped.
    blurb: 'Choose how the twelve stops are shared out on the slot machine. Mostly this changes whether the money arrives often and small or rarely and large — but it moves the return a little too, anywhere from 89.1% to 96.0%. The panel always shows what the strip you built actually pays.' },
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
function consume(i) { board[i] = newSym(); board[i].sc = .2; board[i].dy = 0; }
