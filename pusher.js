/* ===========================================================================
   The coin pusher's physics, and nothing else.

   No React, no canvas, no sound, no DOM. This file runs unchanged in node and
   in the browser, which is the whole point: the pusher's return cannot be
   computed from a paytable the way every other cabinet's can, because it comes
   out of geometry and friction. The only way to learn it is to run a few
   thousand coins through it headless and read the result. A renderer that
   needs a canvas would make that impossible, so the renderer is a separate
   layer that reads this state and draws it.

   Ported from OrbitPusher, with the parts that belong to that game left out:
   gems, potions, black holes, skill rings, goblins, sigils, offline earnings,
   the sweep-bar finale, timers, modes, and the three coin tiers. What is left
   is the cascade, which is the thing worth having -- the only continuous
   physical outcome in Cozy Casino, and the only place a near-miss is honest,
   because a coin teetering on the edge genuinely is about to fall.

   ONE DELIBERATE CHANGE FROM THE SOURCE: the randomness is seeded. OrbitPusher
   calls Math.random() for drop scatter and stuck-nudges, which is fine for a
   game and useless for a measurement -- two soaks of the same geometry would
   disagree and there would be no way to tell a real change from noise. Every
   random draw here comes from the state's own generator, so a soak is
   reproducible from its seed and two runs can be compared.
   =========================================================================== */

const PUSHERCFG = {
  // --- the board. 600x850 logical is about 1:1.42, which fits a phone in
  // portrait without reworking the geometry.
  FIELD_W: 600,
  FIELD_H: 700,
  RAMP_H: 150,
  WALL: 14,
  LEDGE_OFF: 8,              // the score line sits this far above FIELD_H

  // --- the static grid bands the coins rest on between pushers
  TG_TOP: 0,   TG_BOT: 150,
  G1_TOP: 230, G1_BOT: 290,
  G2_TOP: 470, G2_BOT: 530,

  // --- the three pushers: backY = base + phase*stroke, frontY = backY + len
  P1_BACK: 20,  P1_STROKE: 100, P1_LEN: 115,
  P2_BACK: 250, P2_STROKE: 100, P2_LEN: 115,
  P3_BACK: 490, P3_STROKE: 100, P3_LEN: 130,
  // A real pusher is SLOW. 3.5s came from an arcade score-attack game where
  // the whole run was 60 seconds; here there is no clock, and the pleasure is
  // watching a loaded pile creep toward the edge rather than coins racing
  // through. Slower also means a coin spends longer in the interesting state,
  // which is teetering.
  CYCLE: 6.0,                // seconds for a full stroke
  SPLIT: true,               // left and right run in antiphase
  PICKUP_REACH: 30,          // how far an advancing back wall reaches behind it

  // --- coins
  COIN_R: 20,
  CR_RATIO: 0.62,            // collision radius / visual radius; coins overlap
  RESTITUTION: 0.15,
  // Higher than the source's 2.2: coins slide less and the pile behaves more
  // like a mass being shoved than like loose discs skating. This is most of
  // what makes it feel like a pusher rather than a marble run.
  DAMPING: 3.4,
  WALL_REST: 0.3,
  WALL_NUDGE: 5,
  FALL_GRAVITY: 100,
  FLIP_TIME: 0.16,           // tumble animation; physics ignores it, the art does not

  // --- the phone budget. The source ran DT 1/120 with four passes and up to
  // 400 coins, which is a desktop budget. These are the levers the doc listed,
  // in the order it said to spend them.
  DT: 1 / 120,
  PASSES: 4,
  COIN_CAP: 160,

  // --- THE GUTTERS, and why they have to exist.
  //
  // Ported straight from OrbitPusher the board had solid side walls, and that
  // made the cabinet a money printer: measured over 640 drops the marginal
  // return was 100.37% per drop. The geometry conserves coins -- the deck
  // holds a roughly constant pile, so very nearly every coin dropped
  // eventually goes over the ledge. Every drop was +EV and no entry fee could
  // fix it, because the fee is paid once and the edge is per drop.
  //
  // OrbitPusher never had to care: it scored points, not money. A real pusher
  // does care, and solves it the way this does -- the deck is narrower than
  // the cabinet, and coins shoved off its sides drop into channels the house
  // keeps. That is where the margin comes from, it is visible to the player,
  // and it is self-regulating: the more crowded the deck, the more spills.
  // The rate is set by geometry, so it still has to be MEASURED, which is the
  // property that made this cabinet worth building.
  // THE DIAL IS THE GUTTER'S LENGTH, NOT ITS DEPTH. Depth turned out to be a
  // cliff rather than a dial: with the slower stroke and heavier damping the
  // pile packs tight against whatever edge it finds, so an inset of 12 loses
  // nothing at all and 14 loses a third, with 14 through 18 all landing on the
  // same 70%. Once the edge is inside the pile, moving it further in changes
  // nothing -- the pile just re-forms against the new edge. How much of the
  // board's RUN is open, on the other hand, scales smoothly, because it sets
  // how many pusher strokes get a chance to shove a coin out.
  GUTTER_TOP: 150,           // no gutter above this y, whatever GUTTER_LEN says
  // ZERO, deliberately, and the cabinet's edge currently comes from the entry
  // and from the coins you leave on the deck instead. The gutter turned out
  // NOT to be tunable once the stroke slowed and the damping rose: measured,
  // it is a step function, 99.6% at a length of 24 and 76% at 30, with the
  // whole transition inside a six-pixel window. There is no 92% setting. That
  // is a real result and the lever is parked rather than fudged.
  GUTTER_LEN: 0,             // how far UP from the ledge the sides stay open
  // 130 was chosen by measurement, not taste: it is where the marginal return
  // lands at 94.5%, beside the scratch card's 94.00% and bingo's 94.65%. The
  // response is about 0.6 points per pixel, so this is a real dial -- and a
  // sensitive one. Any change to it re-opens the published number.
  DECK_INSET: 130,           // deck edge sits this far inside the cabinet wall

  STUCK_SPEED: 12,
  STUCK_TIME: 5.0,

  // --- broad phase
  GRID_CELL: 40,
  GRID_THRESHOLD: 90,
  GRID_ROWS: 28,
  GRID_ROW_OFFSET: 6,

  // --- the tray a visit starts with. A pusher with an empty tray pays nothing
  // for the first several drops because there is no mass to shove; a real one
  // is always already loaded. Seeding is what makes the entry fee necessary.
  SEED_TG: 13,
  SEED_G1: 13,
  SEED_G2: 13,
  // THE FINAL LANE, which had nothing in it at all. The three bands above stop
  // at the last deck, so a player sat down to a board with no coins queued at
  // the edge -- nothing was within one stroke of paying, and with the slower
  // pushers a short visit ended before anything reached the ledge. That is
  // most of why five drops returned 1.4%. The tray is meant to be a LOADED
  // machine you walk up to, and a loaded machine always has a row about to go.
  SEED_FG: 26,
};
PUSHERCFG.TOTAL_H = PUSHERCFG.FIELD_H + PUSHERCFG.RAMP_H;
PUSHERCFG.LEDGE_Y = PUSHERCFG.FIELD_H - PUSHERCFG.LEDGE_OFF;
PUSHERCFG.RAMP_BOT_WIDTH = PUSHERCFG.FIELD_W / 2 - PUSHERCFG.WALL;
PUSHERCFG.GRID_COLS = Math.ceil(PUSHERCFG.FIELD_W / PUSHERCFG.GRID_CELL) + 2;
PUSHERCFG.GRID_NCELLS = PUSHERCFG.GRID_COLS * PUSHERCFG.GRID_ROWS;

/* --- seeded RNG (mulberry32). Small, fast, and good enough for scatter.
   The point is not statistical purity, it is that a soak repeats. */
function pusherRng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* --- geometry ------------------------------------------------------------ */

function pusherAt(baseBack, stroke, len, phase) {
  const backY = baseBack + phase * stroke;
  return { backY, frontY: backY + len };
}

// Half-width of the playable area at a given y. The sole board is "inverted":
// a slight narrowing at the very top blends into the ramp mouth and resolves to
// full width by y=90, so every deck holds a full pile, the first one included.
function halfWidthAt(y) {
  const C = PUSHERCFG;
  const full = C.FIELD_W / 2 - C.WALL;
  const topNarrow = 0.12;
  const flareEnd = 90;
  const f = Math.min(1, Math.max(0, y) / flareEnd);
  return full * ((1 - topNarrow) + topNarrow * f);
}

// The DECK is what coins rest on: narrower than the cabinet below GUTTER_TOP,
// so a coin shoved past its edge has nothing under it and falls to the house.
function deckHalfWidthAt(y) {
  const C = PUSHERCFG;
  // TAPERED, not stepped. This used to snap the full DECK_INSET on at
  // GUTTER_TOP, which put a 130px cliff in the deck edge at y=150 -- and the
  // first pusher spans y 20 to 235, so it crossed that line and its outer
  // edge jumped mid-slab. The step then slid up and down with the stroke,
  // which read as a black wedge cutting into the brown and flickering. The
  // inset now eases in over the run above the gutter, so the edge is one
  // continuous line and a pusher is one continuous shape.
  // ANCHORED AT THE LEDGE, and that is the whole trick. A gutter in the middle
  // of the board loses nothing, because the pile only spreads wide where it is
  // DENSE -- on the top deck where the drops land, and jammed against the
  // ledge where everything queues. A band across the quiet middle had coins
  // travelling straight down the centre past it, and measured zero loss at
  // every length. So the opening runs UP from the ledge, and its length is
  // the dial.
  const top = Math.max(C.GUTTER_TOP, C.LEDGE_Y - C.GUTTER_LEN);
  if (y < top) return halfWidthAt(y);
  const t = Math.min(1, (y - top) / 40);
  const ease = t * t * (3 - 2 * t);
  return halfWidthAt(y) - C.DECK_INSET * ease;
}

// Ramp walls: straight for the top 60%, then tapering to meet the board.
function rampHalfWidthAt(y) {
  const C = PUSHERCFG;
  const boardTop = halfWidthAt(0);
  const f = Math.max(0, Math.min(1, (y + C.RAMP_H) / C.RAMP_H));
  if (f < 0.6) return C.RAMP_BOT_WIDTH;
  return C.RAMP_BOT_WIDTH + (boardTop - C.RAMP_BOT_WIDTH) * ((f - 0.6) / 0.4);
}

/* --- one colliding pair. Module scope so the step does not rebuild this
   closure 120 times a second. */
function resolveCoinPair(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const d2 = dx * dx + dy * dy;
  const rr = a.cr + b.cr;
  if (d2 > 0 && d2 < rr * rr) {
    const d = Math.sqrt(d2);
    const nx = dx / d, ny = dy / d;
    const overlap = rr - d;
    a.x -= nx * overlap / 2; a.y -= ny * overlap / 2;
    b.x += nx * overlap / 2; b.y += ny * overlap / 2;
    const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
    const vn = rvx * nx + rvy * ny;
    if (vn < 0) {
      const imp = -(1 + PUSHERCFG.RESTITUTION) * vn / 2;
      a.vx -= imp * nx; a.vy -= imp * ny;
      b.vx += imp * nx; b.vy += imp * ny;
    }
    a.idle = 0; b.idle = 0;
  }
}

/* --- state --------------------------------------------------------------- */

function pusherCoin(x, y, stage, rnd) {
  const C = PUSHERCFG;
  return {
    x, y, vx: 0, vy: 0,
    r: C.COIN_R, cr: C.COIN_R * C.CR_RATIO,
    idle: 0, flip: 0, falling: false, dest: 0,
    stage,
    tilt: (rnd() - 0.5) * (Math.PI / 2.5),   // art only; never read by physics
    ledgeFlip: false,
  };
}

// A fresh cabinet with its tray already loaded. The bed resets every visit --
// the pusher is stateless between visits like the slot and the wheel, so the
// whole class of part-finished-cabinet reload bugs never applies to it.
function pusherMake(seed) {
  const C = PUSHERCFG;
  const rnd = pusherRng(seed === undefined ? 1 : seed);
  const s = {
    rnd,
    coins: [],
    t: 0,
    cycle: 0,
    dropped: 0,      // coins the player has put in
    banked: 0,       // coins that have gone over the ledge
    lost: 0,         // coins that went off the sides into the house channels
    acc: 0,
    _buckets: null,
    _touched: [],
  };
  // Seed ON THE DECK, not across the cabinet. This scattered over the full
  // width at first, which put half the tray in mid-air above the gutters: 22
  // of 42 coins fell straight through before the player had done anything,
  // and the tray looked half empty at a glance. The soak measured that
  // faithfully -- it was consistent, just wrong -- so every figure taken
  // before this was re-measured after it.
  const band = (n, yLo, yHi, stage) => {
    for (let i = 0; i < n; i++) {
      const y = yLo + rnd() * (yHi - yLo);
      const hw = Math.max(C.COIN_R, deckHalfWidthAt(y) - C.COIN_R);
      const x = C.FIELD_W / 2 + (rnd() * 2 - 1) * hw;
      s.coins.push(pusherCoin(x, y, stage, rnd));
    }
  };
  band(C.SEED_TG, 40, 120, 'TG');
  band(C.SEED_G1, C.G1_TOP + 10, C.G1_BOT - 10, 'G1');
  band(C.SEED_G2, C.G2_TOP + 10, C.G2_BOT - 10, 'G2');
  band(C.SEED_FG, C.G2_BOT + 30, C.LEDGE_Y - C.COIN_R - 6, 'FG');
  return s;
}

// Put a coin in at x (clamped to the ramp mouth). Returns false when the board
// is full, which is a real refusal the cabinet has to show the player.
function pusherDrop(s, x) {
  const C = PUSHERCFG;
  if (s.coins.length >= C.COIN_CAP) return false;
  const lo = C.FIELD_W / 2 - C.RAMP_BOT_WIDTH + C.COIN_R;
  const hi = C.FIELD_W / 2 + C.RAMP_BOT_WIDTH - C.COIN_R;
  const cx = Math.max(lo, Math.min(hi, x));
  const c = pusherCoin(cx, -C.RAMP_H + C.COIN_R, 'TG', s.rnd);
  c.vy = 150;
  s.coins.push(c);
  s.dropped++;
  return true;
}

/* --- one fixed step. Returns how many coins went over the ledge. --------- */

function pusherStep(s, dt) {
  const C = PUSHERCFG;
  s.t += dt;

  const cycleDur = C.CYCLE;
  s.cycle = (s.cycle + dt / cycleDur) % 1;
  const phase = (1 - Math.cos(s.cycle * Math.PI * 2)) / 2;
  const prevPhase = (1 - Math.cos(((s.cycle - dt / cycleDur + 1) % 1) * Math.PI * 2)) / 2;
  const phL = phase, phR = C.SPLIT ? 1 - phase : phase;
  const ppL = prevPhase, ppR = C.SPLIT ? 1 - prevPhase : prevPhase;

  const p1L = pusherAt(C.P1_BACK, C.P1_STROKE, C.P1_LEN, phL);
  const p2L = pusherAt(C.P2_BACK, C.P2_STROKE, C.P2_LEN, phL);
  const p3L = pusherAt(C.P3_BACK, C.P3_STROKE, C.P3_LEN, phL);
  const p1R = pusherAt(C.P1_BACK, C.P1_STROKE, C.P1_LEN, phR);
  const p2R = pusherAt(C.P2_BACK, C.P2_STROKE, C.P2_LEN, phR);
  const p3R = pusherAt(C.P3_BACK, C.P3_STROKE, C.P3_LEN, phR);
  const q1L = pusherAt(C.P1_BACK, C.P1_STROKE, C.P1_LEN, ppL);
  const q2L = pusherAt(C.P2_BACK, C.P2_STROKE, C.P2_LEN, ppL);
  const q3L = pusherAt(C.P3_BACK, C.P3_STROKE, C.P3_LEN, ppL);
  const q1R = pusherAt(C.P1_BACK, C.P1_STROKE, C.P1_LEN, ppR);
  const q2R = pusherAt(C.P2_BACK, C.P2_STROKE, C.P2_LEN, ppR);
  const q3R = pusherAt(C.P3_BACK, C.P3_STROKE, C.P3_LEN, ppR);

  const v1L = (p1L.frontY - q1L.frontY) / dt, a1L = v1L > 0;
  const v2L = (p2L.frontY - q2L.frontY) / dt, a2L = v2L > 0;
  const v3L = (p3L.frontY - q3L.frontY) / dt, a3L = v3L > 0;
  const v1R = (p1R.frontY - q1R.frontY) / dt, a1R = v1R > 0;
  const v2R = (p2R.frontY - q2R.frontY) / dt, a2R = v2R > 0;
  const v3R = (p3R.frontY - q3R.frontY) / dt, a3R = v3R > 0;

  // stash for the renderer; physics never reads these back
  s.p1L = p1L; s.p2L = p2L; s.p3L = p3L;
  s.p1R = p1R; s.p2R = p2R; s.p3R = p3R;

  const damp = Math.exp(-C.DAMPING * dt);
  const cxHalf = C.FIELD_W / 2;

  for (const c of s.coins) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    if (c.flip > 0) c.flip = Math.max(0, c.flip - dt);
    c.vx *= damp;
    if (c.y < 0) {
      // the ramp is slippery: constant gravity, no vy damping, minimum slide
      // speed -- otherwise coins pile up on the ramp instead of entering
      c.vy += C.FALL_GRAVITY * 1.5 * dt;
      if (c.vy < 120) c.vy = 120;
    } else if (c.falling) {
      c.vy += C.FALL_GRAVITY * dt;
    } else {
      c.vy *= damp;
    }

    if (c.y < C.GUTTER_TOP) {
      // walled: the ramp and the top deck funnel coins in rather than losing them
      const hw = c.y < 0 ? rampHalfWidthAt(c.y) : halfWidthAt(c.y);
      if (c.x < cxHalf - hw + c.cr) { c.x = cxHalf - hw + c.cr; c.vx = Math.abs(c.vx) * C.WALL_REST + C.WALL_NUDGE; }
      if (c.x > cxHalf + hw - c.cr) { c.x = cxHalf + hw - c.cr; c.vx = -Math.abs(c.vx) * C.WALL_REST - C.WALL_NUDGE; }
    } else {
      // Past the DECK edge there is nothing underneath and the coin goes; the
      // CABINET wall still bounces. Both were missing before -- there was no
      // wall at all below the gutter line, so coins leaked out even with the
      // inset at zero and the dial had no off position.
      const dhw = deckHalfWidthAt(c.y);
      const hw = halfWidthAt(c.y);
      if (c.x < cxHalf - dhw || c.x > cxHalf + dhw) c.gutter = true;
      if (c.x < cxHalf - hw + c.cr) { c.x = cxHalf - hw + c.cr; c.vx = Math.abs(c.vx) * C.WALL_REST + C.WALL_NUDGE; }
      if (c.x > cxHalf + hw - c.cr) { c.x = cxHalf + hw - c.cr; c.vx = -Math.abs(c.vx) * C.WALL_REST - C.WALL_NUDGE; }
    }
    if (c.y - c.cr < -C.RAMP_H) { c.y = -C.RAMP_H + c.cr; c.vy = Math.abs(c.vy) * C.WALL_REST; }
    if (c.falling && c.y - c.cr >= c.dest) { c.falling = false; c.y = Math.max(c.y, c.dest + c.cr - 0.01); }

    const onLeft = c.x < cxHalf;
    const p1 = onLeft ? p1L : p1R, v1 = onLeft ? v1L : v1R, ad1 = onLeft ? a1L : a1R;
    const p2 = onLeft ? p2L : p2R, v2 = onLeft ? v2L : v2R, ad2 = onLeft ? a2L : a2R;
    const p3 = onLeft ? p3L : p3R, v3 = onLeft ? v3L : v3R, ad3 = onLeft ? a3L : a3R;

    if (c.stage === 'TG') {
      if (c.y >= p1.backY && c.y <= p1.frontY) { c.stage = 'P1'; c.flip = C.FLIP_TIME; }
      else if (ad1 && c.y < p1.backY + c.cr && c.y > p1.backY - C.PICKUP_REACH) {
        c.y = p1.backY + c.cr; c.vy = Math.max(c.vy, v1 * 0.9);
      }
    }
    if (c.stage === 'P1') {
      if (c.y - c.cr < p1.backY) { c.y = p1.backY + c.cr; if (ad1) { c.vy = Math.max(c.vy, v1 * 0.9); c.idle = 0; } }
      if (c.y - c.cr > p1.frontY) { c.stage = 'G1'; c.flip = C.FLIP_TIME; c.falling = true; c.dest = C.G1_TOP; }
    }
    if (c.stage === 'G1') {
      if (!c.falling && c.y - c.cr < C.G1_TOP) { c.y = C.G1_TOP + c.cr; c.vy = Math.max(c.vy, 0); }
      if (c.y >= p2.backY && c.y <= p2.frontY) { c.stage = 'P2'; c.falling = false; c.flip = C.FLIP_TIME; }
      else if (ad2 && c.y < p2.backY + c.cr && c.y > p2.backY - C.PICKUP_REACH) {
        c.y = p2.backY + c.cr; c.vy = Math.max(c.vy, v2 * 0.9);
      }
    }
    if (c.stage === 'P2') {
      if (c.y - c.cr < p2.backY) { c.y = p2.backY + c.cr; if (ad2) { c.vy = Math.max(c.vy, v2 * 0.9); c.idle = 0; } }
      if (c.y - c.cr > p2.frontY) { c.stage = 'G2'; c.flip = C.FLIP_TIME; c.falling = true; c.dest = C.G2_TOP; }
    }
    if (c.stage === 'G2') {
      if (!c.falling && c.y - c.cr < C.G2_TOP) { c.y = C.G2_TOP + c.cr; c.vy = Math.max(c.vy, 0); }
      if (c.y >= p3.backY && c.y <= p3.frontY) { c.stage = 'P3'; c.falling = false; c.flip = C.FLIP_TIME; }
      else if (ad3 && c.y < p3.backY + c.cr && c.y > p3.backY - C.PICKUP_REACH) {
        c.y = p3.backY + c.cr; c.vy = Math.max(c.vy, v3 * 0.9);
      }
    }
    if (c.stage === 'P3') {
      if (c.y - c.cr < p3.backY) { c.y = p3.backY + c.cr; if (ad3) { c.vy = Math.max(c.vy, v3 * 0.9); c.idle = 0; } }
      if (c.y - c.cr > p3.frontY) { c.stage = 'FG'; c.flip = C.FLIP_TIME; c.falling = true; c.dest = C.LEDGE_Y + 50; }
    }
    if (c.stage === 'FG') {
      c.falling = false;
      if (ad3 && c.y < p3.frontY + c.cr) c.vy = Math.max(c.vy, v3 * 0.9);
      // The ledge is a SOFT wall. Coins pile against it and the pressure of the
      // pile behind pushes the front ones over -- which is the whole game, and
      // why the return cannot be computed from a table.
      if (c.y + c.cr > C.LEDGE_Y) {
        const over = (c.y + c.cr) - C.LEDGE_Y;
        c.y -= over * 0.02;
        c.vy *= 0.7;
      }
      if (c.y > C.LEDGE_Y - c.r && !c.ledgeFlip) { c.flip = C.FLIP_TIME; c.ledgeFlip = true; }
    }
  }

  // --- coin-coin relaxation. Two broad phases picked by count; both resolve
  // each unordered pair once per pass with identical maths, so the behaviour
  // does not change when the board crosses the threshold.
  const coins = s.coins;
  const n = coins.length;
  if (n <= C.GRID_THRESHOLD) {
    for (let pass = 0; pass < C.PASSES; pass++) {
      for (let i = 0; i < n; i++) {
        const a = coins[i];
        for (let j = i + 1; j < n; j++) resolveCoinPair(a, coins[j]);
      }
    }
  } else {
    let buckets = s._buckets;
    if (!buckets) buckets = s._buckets = new Array(C.GRID_NCELLS);
    const touched = s._touched;
    for (let pass = 0; pass < C.PASSES; pass++) {
      for (let t = 0; t < touched.length; t++) { const b = buckets[touched[t]]; if (b) b.length = 0; }
      touched.length = 0;
      for (let i = 0; i < n; i++) {
        const c = coins[i];
        const ci = ((c.x / C.GRID_CELL) | 0) * C.GRID_ROWS + (((c.y / C.GRID_CELL) | 0) + C.GRID_ROW_OFFSET);
        if (ci < 0 || ci >= C.GRID_NCELLS) continue;
        let cell = buckets[ci];
        if (!cell) { cell = []; buckets[ci] = cell; touched.push(ci); }
        else if (cell.length === 0) touched.push(ci);
        cell.push(i);
      }
      for (let i = 0; i < n; i++) {
        const a = coins[i];
        const gx = (a.x / C.GRID_CELL) | 0;
        const gy = ((a.y / C.GRID_CELL) | 0) + C.GRID_ROW_OFFSET;
        for (let ox = -1; ox <= 1; ox++) {
          for (let oy = -1; oy <= 1; oy++) {
            const ci = (gx + ox) * C.GRID_ROWS + (gy + oy);
            if (ci < 0 || ci >= C.GRID_NCELLS) continue;
            const cell = buckets[ci];
            if (!cell) continue;
            for (let k = 0; k < cell.length; k++) {
              const j = cell[k];
              if (j > i) resolveCoinPair(a, coins[j]);
            }
          }
        }
      }
    }
  }

  // --- bank what went over, nudge what is wedged
  let paid = 0;
  const survivors = [];
  for (const c of s.coins) {
    if (c.stage === 'FG' && c.y > C.LEDGE_Y) { paid++; continue; }
    if (c.gutter) { s.lost++; continue; }
    const sp = Math.hypot(c.vx, c.vy);
    if (sp < C.STUCK_SPEED && !c.falling) {
      c.idle += dt;
      if (c.idle > C.STUCK_TIME) {
        c.vy += 40 + s.rnd() * 30;
        c.vx += (s.rnd() - 0.5) * 30;
        c.idle = 0;
      }
    } else {
      c.idle = 0;
    }
    survivors.push(c);
  }
  s.coins = survivors;
  s.banked += paid;
  return paid;
}

// Run wall-clock seconds through the fixed step. Returns coins banked.
function pusherRun(s, seconds) {
  const C = PUSHERCFG;
  let paid = 0;
  s.acc += seconds;
  while (s.acc >= C.DT) { paid += pusherStep(s, C.DT); s.acc -= C.DT; }
  return paid;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    PUSHERCFG, pusherRng, pusherAt, halfWidthAt, rampHalfWidthAt,
    pusherMake, pusherDrop, pusherStep, pusherRun, deckHalfWidthAt,
  };
}
