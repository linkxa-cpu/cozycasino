/* ===========================================================================
   The coin pusher's physics, and nothing else.

   No React, no canvas, no sound, no DOM and no money. This file runs unchanged
   in node and in the browser, so weeks of play can be simulated headless
   (tools/pushersoak.js) against the same code the player gets. The renderer
   and the wallet live in pushercab.js.

   Ported from OrbitPusher without its gems, potions, rings, goblins, offline
   earnings, timers and modes. What is left is the cascade.

   COINS ARE CONSERVED. There is no gutter: every coin that goes in comes out
   over the ledge sooner or later. When this was a paid cabinet that made it a
   money printer, and side channels were tried and removed. Now it is free,
   conservation is the point: a day is worth exactly what the day puts in.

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

  // --- posts bolted to the moving plates. They ride with the plate, so they
  // stir the coins lying on it sideways instead of letting them march straight
  // through. [plate, distance from the center line], the same on both halves.
  // The cabinet picks one arrangement a day.
  POST_R: 24,
  POST_BOUNCE: 0.35,
  POSTS: [
    [[2, 150], [3, 82], [3, 214]],
    [[2, 82], [2, 214], [3, 150]],
    [[1, 150], [2, 214], [3, 82]],
    [[1, 96], [2, 180], [3, 110]],
  ],

  // --- the phone budget. The source ran DT 1/120 with four passes and up to
  // 400 coins, which is a desktop budget. These are the levers the doc listed,
  // in the order it said to spend them.
  DT: 1 / 120,
  PASSES: 4,
  // Drops stop at DROP_CAP and the deck can hold COIN_CAP. The gap between them
  // is reserved for the daily top-up, so a full deck can never lock it out.
  COIN_CAP: 180,
  DROP_CAP: 150,

  STUCK_SPEED: 12,
  STUCK_TIME: 5.0,

  // --- broad phase
  GRID_CELL: 40,
  GRID_THRESHOLD: 90,
  GRID_ROWS: 28,
  GRID_ROW_OFFSET: 6,

  // --- the starter tray, laid once, the very first time. All bronze: it is
  // there so the machine is loaded and has mass to shove, not as a payout.
  // SEED_FG is the row already queued at the edge.
  SEED_TG: 13,
  SEED_G1: 13,
  SEED_G2: 13,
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

// tier: 0 bronze, 1 silver, 2 gold. All three are the same size and mass; what
// each one pays is the cabinet's business.
function pusherCoin(x, y, stage, rnd, tier) {
  const C = PUSHERCFG;
  return {
    x, y, vx: 0, vy: 0,
    r: C.COIN_R, cr: C.COIN_R * C.CR_RATIO,
    idle: 0, flip: 0, falling: false, dest: 0,
    stage, tier: tier | 0,
    tilt: (rnd() - 0.5) * (Math.PI / 2.5),   // art only; never read by physics
    ledgeFlip: false,
  };
}

function pusherBlank(seed) {
  return {
    rnd: pusherRng(seed === undefined ? 1 : seed),
    coins: [],
    out: [],         // coins that went over since the cabinet last looked
    t: 0, cycle: 0, acc: 0,
    dropped: 0,      // coins the player has put in
    banked: 0,       // coins that have gone over the ledge
    posts: 0,        // which arrangement of posts is bolted on
    _buckets: null,
    _touched: [],
  };
}

const PUSHERBANDS = {
  TG: () => [40, 120],
  G1: () => [PUSHERCFG.G1_TOP + 10, PUSHERCFG.G1_BOT - 10],
  G2: () => [PUSHERCFG.G2_TOP + 10, PUSHERCFG.G2_BOT - 10],
  FG: () => [PUSHERCFG.G2_BOT + 30, PUSHERCFG.LEDGE_Y - PUSHERCFG.COIN_R - 6],
};

// Lay one coin somewhere in a band. rnd is passed in so the daily top-up can
// be laid from the DATE while everything else uses the deck's own generator.
function pusherLay(s, stage, tier, rnd) {
  const C = PUSHERCFG;
  if (s.coins.length >= C.COIN_CAP) return false;
  const [lo, hi] = PUSHERBANDS[stage]();
  const y = lo + rnd() * (hi - lo);
  const hw = halfWidthAt(y) - C.COIN_R;
  s.coins.push(pusherCoin(C.FIELD_W / 2 + (rnd() * 2 - 1) * hw, y, stage, rnd, tier));
  return true;
}

// The first deck a player ever sees. After this it is theirs and it persists.
function pusherMake(seed) {
  const C = PUSHERCFG, s = pusherBlank(seed);
  for (const [stage, n] of [['TG', C.SEED_TG], ['G1', C.SEED_G1], ['G2', C.SEED_G2], ['FG', C.SEED_FG]])
    for (let i = 0; i < n; i++) pusherLay(s, stage, 0, s.rnd);
  return s;
}

/* --- the daily deal, from a seed the cabinet makes out of the date, so everyone
   gets the same coins in the same places on the same day. The first gold is
   always laid on the deck; on a two-gold day the second is dealt to the hand.
   Silver goes on the lower lanes: laid at the top it sat behind the whole
   deck, and a first day paid Ƶ15. */
function pusherDeal(seed) {
  const rnd = pusherRng(seed);
  return { handGold: rnd() < 0.5 ? 1 : 0, rnd };
}
function pusherTopUp(s, seed, silver) {
  const deal = pusherDeal(seed), at = ['G1', 'G2', 'FG'];
  for (let i = 0; i < silver; i++) pusherLay(s, at[i % 3], 1, deal.rnd);
  pusherLay(s, deal.rnd() < 0.5 ? 'G1' : 'G2', 2, deal.rnd);
  return deal.handGold;
}

/* --- the deck as plain data. Position, motion and the stroke are all kept, so
   a deck comes back mid-push exactly as it was left; time away is not in here
   at all, which is what makes it impossible for the board to run while the
   player is gone. */
const PUSHERSTAGES = ['TG', 'P1', 'G1', 'P2', 'G2', 'P3', 'FG'];
function pusherPack(s) {
  const r = v => Math.round(v * 10) / 10;
  return { c: Math.floor(s.cycle * 1e5) / 1e5,   // floor: rounding could reach 1
           k: s.coins.map(c => [r(c.x), r(c.y), r(c.vx), r(c.vy), PUSHERSTAGES.indexOf(c.stage),
                                c.tier, c.falling ? c.dest : -1, Math.round(c.tilt * 100) / 100]) };
}
// Returns null for anything that is not a deck. A single bad coin is dropped
// rather than costing the player the rest.
function pusherUnpack(o, seed) {
  const C = PUSHERCFG;
  if (!o || !Array.isArray(o.k)) return null;
  const s = pusherBlank(seed);
  s.cycle = o.c >= 0 && o.c < 1 ? o.c : 0;   // a bad stroke is not worth a deck
  for (const a of o.k) {
    if (!Array.isArray(a) || a.length < 8 || !a.every(Number.isFinite)) continue;
    const stage = PUSHERSTAGES[a[4]];
    if (!stage || ![0, 1, 2].includes(a[5]) || s.coins.length >= C.COIN_CAP) continue;
    if (a[0] < 0 || a[0] > C.FIELD_W || a[1] < -C.RAMP_H || a[1] > C.FIELD_H) continue;
    const c = pusherCoin(a[0], a[1], stage, s.rnd, a[5]);
    c.vx = a[2]; c.vy = a[3]; c.tilt = a[7];
    if (a[6] >= 0) { c.falling = true; c.dest = a[6]; }
    c.ledgeFlip = stage === 'FG' && c.y > C.LEDGE_Y - c.r;
    s.coins.push(c);
  }
  return s;
}

// Put a coin in at x (clamped to the ramp mouth). Returns false when the board
// is full, which is a real refusal the cabinet has to show the player.
function pusherDrop(s, x, tier) {
  const C = PUSHERCFG;
  if (s.coins.length >= C.DROP_CAP) return false;
  const lo = C.FIELD_W / 2 - C.RAMP_BOT_WIDTH + C.COIN_R;
  const hi = C.FIELD_W / 2 + C.RAMP_BOT_WIDTH - C.COIN_R;
  const cx = Math.max(lo, Math.min(hi, x));
  const c = pusherCoin(cx, -C.RAMP_H + C.COIN_R, 'TG', s.rnd, tier);
  c.vy = 150;
  s.coins.push(c);
  s.dropped++;
  return true;
}

// Where the posts are right now. `plates` is s.p1L ... s.p3R, once a step has run.
function pusherPosts(s) {
  const C = PUSHERCFG, out = [];
  if (!s.p1L) return out;
  for (const [n, off] of C.POSTS[s.posts] || [])
    for (const side of [-1, 1]) {
      const p = s['p' + n + (side < 0 ? 'L' : 'R')];
      out.push({ n, side, x: C.FIELD_W / 2 + side * off, y: (p.backY + p.frontY) / 2 });
    }
  return out;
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

    const hw = c.y < 0 ? rampHalfWidthAt(c.y) : halfWidthAt(c.y);
    if (c.x < cxHalf - hw + c.cr) { c.x = cxHalf - hw + c.cr; c.vx = Math.abs(c.vx) * C.WALL_REST + C.WALL_NUDGE; }
    if (c.x > cxHalf + hw - c.cr) { c.x = cxHalf + hw - c.cr; c.vx = -Math.abs(c.vx) * C.WALL_REST - C.WALL_NUDGE; }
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
      // why how long a coin takes can only be measured.
      if (c.y + c.cr > C.LEDGE_Y) {
        const over = (c.y + c.cr) - C.LEDGE_Y;
        c.y -= over * 0.02;
        c.vy *= 0.7;
      }
      if (c.y > C.LEDGE_Y - c.r && !c.ledgeFlip) { c.flip = C.FLIP_TIME; c.ledgeFlip = true; }
    }
  }

  // --- the posts: a coin on the same plate goes around, never through
  const posts = pusherPosts(s);
  for (const o of posts) o.v = o.side < 0 ? [0, v1L, v2L, v3L][o.n] : [0, v1R, v2R, v3R][o.n];
  for (const c of s.coins) {
    if (c.falling) continue;
    for (const o of posts) {
      if (c.stage !== 'P' + o.n) continue;
      let dx = c.x - o.x, dy = c.y - o.y;
      const rr = C.POST_R + c.cr, d2 = dx * dx + dy * dy;
      if (d2 >= rr * rr) continue;
      // dead center would balance there for good, so it is tipped to one side
      if (Math.abs(dx) < 3) dx = c.tilt < 0 ? -3 : 3;
      const d = Math.hypot(dx, dy), nx = dx / d, ny = dy / d;
      c.x = o.x + nx * rr; c.y = o.y + ny * rr;
      const vn = c.vx * nx + (c.vy - o.v) * ny;
      if (vn < 0) { c.vx -= (1 + C.POST_BOUNCE) * vn * nx; c.vy -= (1 + C.POST_BOUNCE) * vn * ny; }
      c.idle = 0;
    }
  }

  // --- coin-coin relaxation. Two broad phases picked by count; both resolve
  // each unordered pair once per pass with the same maths, in a different order,
  // so runs diverge in detail across the threshold but not in kind.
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
    if (c.stage === 'FG' && c.y > C.LEDGE_Y) { paid++; s.out.push({ x: c.x, tier: c.tier }); continue; }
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
    PUSHERCFG, pusherRng, pusherAt, halfWidthAt, rampHalfWidthAt, pusherMake,
    pusherLay, pusherDeal, pusherTopUp, pusherPack, pusherUnpack, pusherDrop, pusherPosts, pusherStep, pusherRun,
  };
}
