/* ===================== Blackjack =====================
   Rules, settled and published on the cabinet: blackjack pays 3:2, the dealer
   stands on soft 17 and peeks, double on any two and after a split, one split
   only, one card to split aces, no insurance offered at any point.

   The shoe is 78 cards -- six suits of thirteen ranks, because the symbol sets
   have six symbols -- reshuffled at 20% remaining. Rank proportions are
   identical to a standard deck, so the strategy is the standard one; only the
   depth differs, at about 1.5 decks.

   Returns, measured over 30 million rounds on this exact shoe:
     following the marked play   99.808%
     going by feel               94.314%

   The marked play is the whole point. This is the only cabinet on the floor
   whose return depends on the player, and a lookup table nobody is given is a
   tax on not knowing. So the correct play is marked on the button every hand,
   by default, and both returns are published. */

let bjShoe = [], bjPos = 0, bjStake = CFG.SLOT_STAKES[0];
let bjHands = [], bjActive = 0, bjDealer = [], bjHole = true;
let bjPhase = 'idle';                 // idle | play | dealer | done
// The best play used to be marked on every hand without being asked for.
// It is now behind a Hint button, like the board's -- free, unlimited, and
// one tap away, but not shoved at the player. The gap it covers is real:
// 99.808% following it against 94.314% going by feel, so the idle line says
// what it is worth. A hint nobody knows about would just be the lookup table
// again, kept behind glass.
let bjHintOn = false;
let bjMsg = '', bjNet = 0, bjBack = 0;

const BJ_RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const bjRankValue = r => r === 0 ? 11 : (r >= 9 ? 10 : r + 1);

/* ---- surviving a reload ----
   This cabinet holds more at once than any other: two hands, two bets, a
   hidden card and a shoe whose remaining cards are part of the odds. The
   stake leaves the wallet when the hand is dealt, so a reload that forgot
   the hand would simply take the money.

   bjFinish is synchronous, so the dealer never draws across a reload: the
   only phases that can ever be written are idle, play and done. A done hand
   has already been paid, which is the one thing that must not happen twice
   -- bjSettle refuses to run on a hand already settled, and the restore
   never calls it. */
const BJ_KEY = () => SAVE_KEY + '.bj';

function bjSave() {
  try {
    if (bjPhase === 'idle' && !bjHands.length) { localStorage.removeItem(BJ_KEY()); return; }
    localStorage.setItem(BJ_KEY(), JSON.stringify({
      shoe: bjShoe, pos: bjPos, stake: bjStake,
      hands: bjHands, active: bjActive, dealer: bjDealer,
      hole: bjHole, phase: bjPhase, msg: bjMsg, net: bjNet, back: bjBack
    }));
  } catch (e) { /* ignore */ }
}

function bjLoad() {
  let o = null;
  try { o = JSON.parse(localStorage.getItem(BJ_KEY()) || 'null'); } catch (e) { return; }
  if (!o || !Array.isArray(o.shoe) || !Array.isArray(o.hands) || !Array.isArray(o.dealer)) return;
  // a phase the dealer cannot have been caught in, or a shoe position past the
  // end, means a save from another build: start clean rather than guess
  if (['idle', 'play', 'done'].indexOf(o.phase) < 0) return;
  if (typeof o.pos !== 'number' || o.pos < 0 || o.pos > o.shoe.length) return;
  if (o.hands.some(h => !h || !Array.isArray(h.cards) || typeof h.bet !== 'number')) return;
  bjShoe = o.shoe; bjPos = o.pos;
  if (CFG.SLOT_STAKES.indexOf(o.stake) >= 0) bjStake = o.stake;
  bjHands = o.hands; bjActive = o.active | 0; bjDealer = o.dealer;
  bjHole = !!o.hole; bjPhase = o.phase;
  bjMsg = typeof o.msg === 'string' ? o.msg : ''; bjNet = +o.net || 0; bjBack = +o.back || 0;
  // A hand in play comes back in play, with its bet already spent and the
  // same cards to come. A finished one comes back finished and paid.
  if (bjPhase === 'play' && (!bjHands.length || bjActive >= bjHands.length)) {
    bjPhase = 'idle'; bjHands = []; bjDealer = []; bjHole = true;
  }
}

function bjReshuffle() {
  bjShoe = [];
  for (let r = 0; r < 13; r++) for (let s = 0; s < CFG.SYMS; s++) bjShoe.push({ r, s });
  for (let i = bjShoe.length - 1; i > 0; i--) {
    const j = rnd(i + 1), t = bjShoe[i]; bjShoe[i] = bjShoe[j]; bjShoe[j] = t;
  }
  bjPos = 0;
}
function bjDraw() {
  if (bjPos >= bjShoe.length) bjReshuffle();
  return bjShoe[bjPos++];
}
const bjLeft = () => bjShoe.length - bjPos;

// A hand is carried as the cards themselves; the total is worked out on demand
// with one ace promoted when it fits. Carrying a running total and demoting on
// bust is what turned A,A into a hard 12 in the solver, and the same trap is
// available here.
function bjTotal(cards) {
  let hard = 0, ace = false;
  for (const c of cards) { hard += c.r === 0 ? 1 : bjRankValue(c.r); ace = ace || c.r === 0; }
  const soft = ace && hard + 10 <= 21;
  return { total: hard + (soft ? 10 : 0), soft: soft, hard: hard };
}
const bjBust = cards => bjTotal(cards).total > 21;
const bjNatural = h => h.cards.length === 2 && !h.split && bjTotal(h.cards).total === 21;

/* ---------- the marked play ---------- */
// Column order in BJ_STRATEGY is the dealer upcard A,2..9,10.
function bjUpIndex(c) { return c.r === 0 ? 0 : (c.r >= 9 ? 9 : c.r); }
function bjAdvice() {
  if (bjPhase !== 'play' || typeof BJ_STRATEGY === 'undefined') return null;
  const h = bjHands[bjActive];
  if (!h || h.done) return null;
  return bjMarked(h.cards, bjDealer[0], bjCanDouble(h), bjCanSplit(h));
}
// the best play for these cards against that one, given what is allowed
function bjMarked(cards, upcard, canDouble, canSplit) {
  const up = bjUpIndex(upcard), t = bjTotal(cards);
  let row = null;
  if (canSplit) {
    const r = cards[0].r;
    row = BJ_STRATEGY.pair[r === 0 ? 1 : bjRankValue(r)];
  }
  if (!row) row = t.soft && t.total - 11 >= 2 && t.total - 11 <= 9
    ? BJ_STRATEGY.soft[t.total - 11]
    : BJ_STRATEGY.hard[Math.min(21, t.total)];
  if (!row) return null;
  let a = row[up];
  // the table assumes the option exists; fall back the way a real chart does
  if (a === 'D' && !canDouble) a = t.soft ? 'S' : 'H';
  if (a === 'P' && !canSplit) a = 'H';
  return a;
}

const bjCanDouble = h => bjPhase === 'play' && !h.done && h.cards.length === 2
  && BANK.wallet >= h.bet && !h.aceSplit;
const bjCanSplit = h => bjPhase === 'play' && !h.done && h.cards.length === 2
  && bjHands.length === 1 && h.cards[0].r === h.cards[1].r && BANK.wallet >= h.bet;

/* ---------- a round ---------- */
function bjDeal() {
  bjClearHint();
  if (bjPhase !== 'idle' && bjPhase !== 'done') return;
  if (!bjShoe.length || bjLeft() < bjShoe.length * 0.2) bjReshuffle();
  // bankSpend is the only authority on whether it was affordable; checking the
  // wallet separately would be a second source of truth and they drift.
  if (!bankSpend(bjStake)) { bjSay('Not enough in the wallet for that stake.'); return; }
  potBet(bjStake);
  bjHands = [{ cards: [bjDraw(), bjDraw()], bet: bjStake, done: false, split: false, aceSplit: false }];
  bjDealer = [bjDraw(), bjDraw()];
  bjActive = 0; bjHole = true; bjNet = bjBack = 0; bjPhase = 'play';

  // The dealer peeks. Settling at once is what the peek IS -- it is also why
  // the solver conditions every upcard distribution on the dealer not already
  // holding blackjack.
  const dealerBJ = bjTotal(bjDealer).total === 21;
  const playerBJ = bjNatural(bjHands[0]);
  if (dealerBJ || playerBJ) {
    bjHole = false; bjPhase = 'dealer';
    bjFinish();
    return;
  }
  bjSay('');
  bjSync();
}

function bjHit() {
  bjClearHint();
  const h = bjHands[bjActive];
  if (bjPhase !== 'play' || !h || h.done) return;
  h.cards.push(bjDraw());
  if (bjTotal(h.cards).total >= 21) bjNextHand();
  bjSync();
}
function bjStand() {
  bjClearHint();
  if (bjPhase !== 'play') return;
  bjNextHand(); bjSync();
}
function bjDouble() {
  bjClearHint();
  const h = bjHands[bjActive];
  if (!h || !bjCanDouble(h)) return;
  if (!bankSpend(h.bet)) return;
  potBet(h.bet);
  h.bet *= 2; h.doubled = true;
  h.cards.push(bjDraw());
  bjNextHand(); bjSync();
}
function bjSplit() {
  bjClearHint();
  const h = bjHands[bjActive];
  if (!h || !bjCanSplit(h)) return;
  if (!bankSpend(h.bet)) return;
  potBet(h.bet);
  const moved = h.cards.pop();
  const ace = h.cards[0].r === 0;
  const b = { cards: [moved], bet: h.bet, done: false, split: true, aceSplit: ace };
  h.split = true; h.aceSplit = ace;
  bjHands.push(b);
  h.cards.push(bjDraw());
  b.cards.push(bjDraw());
  // one card to split aces, and no more
  if (ace) { h.done = true; b.done = true; bjActive = bjHands.length; bjFinish(); return; }
  bjSync();
}
function bjNextHand() {
  bjHands[bjActive].done = true;
  bjActive++;
  if (bjActive >= bjHands.length) bjFinish();
}

function bjFinish() {
  bjPhase = 'dealer'; bjHole = false;
  const anyLive = bjHands.some(h => !bjBust(h.cards));
  const dealerBJ = bjTotal(bjDealer).total === 21 && bjDealer.length === 2;
  if (anyLive && !dealerBJ) {
    // stands on soft 17
    while (bjTotal(bjDealer).total < 17) bjDealer.push(bjDraw());
  }
  bjSettle();
}

function bjSettle() {
  // paid once, and only once: a restored hand is already 'done', so this is
  // the wall between a reload and minting money
  if (bjPhase === 'done') return;
  const dt = bjTotal(bjDealer).total, dBust = dt > 21;
  const dealerBJ = dt === 21 && bjDealer.length === 2;
  let net = 0, back = 0, lines = [];
  for (const h of bjHands) {
    const t = bjTotal(h.cards).total, nat = bjNatural(h);
    let got = 0, how;
    if (nat && dealerBJ)      { got = h.bet;                how = 'both blackjack — push'; }
    else if (nat)             { got = Math.round(h.bet * 2.5); how = 'blackjack, paid 3:2'; }
    else if (dealerBJ)        { got = 0;                    how = 'dealer blackjack'; }
    else if (t > 21)          { got = 0;                    how = 'bust'; }
    else if (dBust)           { got = h.bet * 2;            how = 'dealer bust'; }
    else if (t > dt)          { got = h.bet * 2;            how = t + ' beats ' + dt; }
    else if (t === dt)        { got = h.bet;                how = 'push on ' + t; }
    else                      { got = 0;                    how = dt + ' beats ' + t; }
    if (got) bankEarn(got);
    net += got - h.bet; back += got;
    lines.push(how);
  }
  bjNet = net; bjBack = back;
  bjPhase = 'done';
  bjSay(lines.join(' · '));
  bjSync();
}

// The cards have to come from somewhere visible. The stack thins as the shoe
// is dealt down and springs back at the shuffle, so the 20% rule is something
// you can watch rather than something only the paytable claims.
function bjPaintShoe(g, x, y, w, h, P) {
  const total = bjShoe.length || 78, left = Math.max(0, total - bjPos);
  const frac = left / total;
  const layers = Math.max(1, Math.round(frac * 6));
  const lift = Math.max(1.5, w * .055);
  for (let i = layers - 1; i >= 0; i--) paintCard(g, null, x, y - i * lift, w, h, false);
  g.font = '600 14px system-ui,sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'top';
  g.fillStyle = P.dim;
  g.fillText(left + ' left', x + w / 2, y + h + 6);
}

function bjSay(s) { bjMsg = s; }
function bjClearHint() { bjHintOn = false; }
function bjSync() { bjSave(); if (typeof bjRender === 'function') bjRender(); }

/* ---------- the table ---------- */
let bjBuilt = false;

function bjBuild() {
  const stk = document.getElementById('bjstakes');
  if (stk && !stk.childElementCount) {
    for (const v of CFG.SLOT_STAKES) {
      const b = document.createElement('button');
      b.className = 'tbtn';
      b.innerHTML = 'BET<b>Ƶ' + v.toLocaleString() + '</b>';
      b.setAttribute('aria-label', 'Deal a hand for Ƶ' + v.toLocaleString());
      b.addEventListener('click', () => {
        initAudio();
        if (bjPhase === 'play') return;          // not mid-hand
        bjStake = v;                              // the stake button deals
        bjDeal();
      });
      stk.appendChild(b);
    }
  }
  if (!bjBuilt) {
    bjBuilt = true;
    const on = (id, fn) => { const e = document.getElementById(id);
      if (e) e.addEventListener('click', () => { initAudio(); fn(); }); };
    on('bjhit', bjHit); on('bjstand', bjStand);
    on('bjdouble', bjDouble); on('bjsplit', bjSplit);
    on('bjhint', () => {
      if (bjPhase !== 'play') return;
      bjHintOn = true; SFX.tick(); bjSync();
    });
  }
  bjSync();
}

function bjRender() {
  const cv = document.getElementById('bjtable');
  if (!cv) return;
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const W = cv.clientWidth || 390, H = cv.clientHeight || 230;
  if (cv.width !== W * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
  const g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const P = PALETTES[theme.palette] || PALETTES.classic;
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, P.table); bg.addColorStop(1, P.felt);
  g.fillStyle = bg; g.fillRect(0, 0, W, H);

  // Size to the longest hand on the table so both rows match, and let the
  // cards be as big as that allows. A two-card hand should look like cards,
  // not like counters -- which is what sizing for the worst case produced.
  // The shoe sits on the right, so it takes its footprint out of the width
  // first rather than being drawn over a hand.
  const deckW = Math.min(46, W * .13), deckPad = 10;
  const most = Math.max(2, bjDealer.length, ...bjHands.map(h => h.cards.length));
  const avail = W - 22 - deckW - deckPad;
  const cw = Math.min(80, avail / (1 + 0.56 * (most - 1)));
  const ch = cw * 1.42, step = cw * 0.56;
  bjPaintShoe(g, W - deckW - 8, 30, deckW, deckW * 1.42, P);
  const row = (cards, y, hideSecond) => {
    const n = cards.length;
    const width = cw + step * (n - 1);
    let x = (W - deckW - deckPad - width) / 2;
    for (let i = 0; i < n; i++) {
      paintCard(g, cards[i], x, y, cw, ch, !(hideSecond && i === 1));
      x += step;
    }
  };
  // The total is what the player reads off the table, so it is set at twice
  // the size of the word beside it rather than the same size.
  const stack = (name, total, ty, lit) => {
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.font = '700 14px system-ui,sans-serif';
    g.fillStyle = P.dim;
    g.fillText(name, 10, ty);
    if (total === null) return;
    g.font = '800 30px system-ui,sans-serif';
    g.fillStyle = lit ? P.ink : P.dim;
    g.fillText(String(total), 10, ty + 28);
  };
  const dt = bjTotal(bjDealer).total;
  stack('Dealer', bjDealer.length && !bjHole ? dt : null, 18, false);
  if (bjDealer.length) row(bjDealer, 26, bjHole);

  const y = 26 + ch + 22;
  const label = (h, i, lx) => {
    const t = bjTotal(h.cards);
    const act = bjPhase === 'play' && i === bjActive;
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.font = '700 14px system-ui,sans-serif';
    g.fillStyle = act ? P.ink : P.dim;
    g.fillText((bjHands.length > 1 ? (act ? '\u25b8 ' : '') + 'Hand ' + (i + 1) : 'You') +
      (t.soft && t.total !== 21 ? ' \u00b7 soft' : ''), lx, y - 38);
    g.font = '800 30px system-ui,sans-serif';
    g.fillStyle = act ? P.ink : P.dim;
    g.fillText(String(t.total), lx, y - 10);
  };
  if (bjHands.length === 1) { label(bjHands[0], 0, 10); row(bjHands[0].cards, y, false); }
  else if (bjHands.length) {
    // Two hands share the row. Each label sits over its own hand; drawing them
    // both at x=10 put one on top of the other.
    const half = (W - deckW - deckPad) / 2;
    bjHands.forEach((h, i) => {
      const n = h.cards.length;
      const sw = Math.min(cw, (half - 16) / (1 + 0.56 * (n - 1))), sh = sw * 1.42, ss = sw * 0.56;
      const wide = sw + ss * (h.cards.length - 1);
      const x0 = i * half + (half - wide) / 2;
      label(h, i, Math.max(i * half + 6, x0));
      let x = x0;
      for (const c of h.cards) { paintCard(g, c, x, y, sw, sh, true); x += ss; }
    });
  }
  bjSyncUI();
}

function bjSyncUI() {
  houseSeats();
  const h = bjHands[bjActive];
  const live = bjPhase === 'play' && h && !h.done;
  const adv = bjAdvice();
  const set = (id, on, mark) => {
    const e = document.getElementById(id);
    if (!e) return;
    e.disabled = !on;
    e.classList.toggle('mark', !!mark && on);
  };
  const show = bjHintOn;
  set('bjhit',    live,                      show && adv === 'H');
  set('bjstand',  live,                      show && adv === 'S');
  set('bjdouble', live && bjCanDouble(h),    show && adv === 'D');
  set('bjsplit',  live && bjCanSplit(h),     show && adv === 'P');
  const hb = document.getElementById('bjhint');
  if (hb) { hb.disabled = !live; hb.classList.toggle('mark', show && live); }
  const stk = document.getElementById('bjstakes');
  if (stk) [...stk.children].forEach((b, i) => {
    b.disabled = bjPhase === 'play';
    b.classList.toggle('on', CFG.SLOT_STAKES[i] === bjStake && bjPhase !== 'play');
  });
  const net = document.getElementById('bjnet'), det = document.getElementById('bjdet');
  if (net) {
    if (bjPhase === 'done') {
      net.textContent = bjBack ? wonSay(bjBack) : 'Dealer wins';
      net.className = bjNet > 0 ? 'up' : '';
    } else if (bjPhase === 'play') { net.textContent = 'Your move.'; net.className = ''; }
    else { net.textContent = 'Blackjack pays 3 to 2.'; net.className = ''; }
  }
  if (det) det.textContent = bjMsg || (bjPhase === 'play'
    ? (bjHintOn ? 'The marked button is the best play.' : 'Hint marks the best play \u2014 free, any time.')
    : 'Dealer stands on soft 17. No insurance.');
}
