"use strict";

/* ============================ the slot machine ============================ */
/* One shared 12-stop strip read by all three reels, sampled evenly. There is no
   virtual reel mapping, no weighting of sevens near the payline and no scripted
   near miss: the stop is a uniform pick from the twelve, and what is drawn is
   what was picked. Measured return is 93.34%, confirmed by enumerating all 1,728
   combinations -- and not rounded up to a nicer-looking 93.4. */
// s is the board symbol index the reel borrows its art from, so a symbol set
// reskins the machine. The keys stay fruit-flavoured in the code and on the
// strip; what the paytable PRINTS comes from the active set, via symName.
const SLOT_SYMS = {
  cherry:    { n: 'Cherry',    s: 0 },
  lemon:     { n: 'Lemon',     s: 1 },
  clover:    { n: 'Clover',    s: 2 },
  grapes:    { n: 'Grapes',    s: 3 },
  horseshoe: { n: 'Horseshoe', s: 4 },
  diamond:   { n: 'Diamond',   s: 5 },
  bar:       { n: 'BAR',       spec: 'bar1' },
  seven:     { n: 'Seven',     spec: 'seven' }
};
// BAR and 7 keep their own names; the six board symbols take the active set's.
function slotSymName(key) {
  const d = SLOT_SYMS[key];
  if (!d) return '?';
  return d.spec ? d.n : symName(d.s);
}
function drawSlotSym(g, name, cx, cy, u) {
  const d = SLOT_SYMS[name];
  if (!d) return;
  if (d.spec) drawSpecial(g, d.spec, cx, cy, u);
  else stampSymbol(g, d.s, cx, cy, u);
}
/* The whole strip painted once, tall, and slid past while the reels turn: one
   copy a reel instead of five. It is the count that costs, not the size -- the
   same faces off a sheet, fifteen copies a frame, were as slow as painting them.
   Twelve stops and three more so the window never runs off the end, kept inside
   the 4,096 pixels some phones stop at. At rest the reels are drawn live, full
   size, because BAR and 7 glow. */
let slotStrip = { key: '' };
function slotStripArt() {
  const q = Math.min(dpr2(), 4096 / (slotCell * 15));
  const key = [theme.symbols, theme.palette, slotCell, q, CFG.SLOT_STRIP].join();
  if (slotStrip.key === key) return slotStrip;
  const c = document.createElement('canvas');
  c.width = Math.round(slotCell * q); c.height = Math.floor(slotCell * 15 * q);
  const g = c.getContext('2d'); g.setTransform(q, 0, 0, q, 0, 0);
  for (let i = 0; i < 15; i++) {
    const s = SLOT_SYMS[CFG.SLOT_STRIP[i % 12]], y = slotCell * (i + .5);
    if (s.spec) drawSpecial(g, s.spec, slotCell / 2, y, slotCell * .9, 0); else drawSymbol(g, s.s, slotCell / 2, y, slotCell * .9);
  }
  return (slotStrip = { key, cv: c, q });
}
const mod12 = i => ((i % 12) + 12) % 12;
// The single definition of which strip symbol sits at row k of a reel resting
// at `base`. The renderer and the evaluator both go through it, so no sign
// error can ever make the machine pay on symbols other than the drawn ones.
const stripAt = (base, k) => CFG.SLOT_STRIP[mod12(base + k - 1)];

// strip[stop] is the middle row; stop-1 is the top row and stop+1 the bottom.
function slotWindow(stops) {
  return stops.map(s => [0, 1, 2].map(k => stripAt(s, k)));
}
function slotLineMult(a, b, c) {
  if (a === b && b === c) return CFG.SLOT_PAYS[a] || 0;
  let ch = 0;
  if (a === 'cherry') ch++; if (b === 'cherry') ch++; if (c === 'cherry') ch++;
  return ch === 2 ? CFG.SLOT_TWO_CHERRY : 0;
}
function slotEval(stops, lines, stake) {
  const w = slotWindow(stops);
  // The line stake is a WHOLE number and the stake is what the lines add up
  // to. Splitting $100 three ways left $33.33 a line, and a win rounded off
  // a fraction does not pay the published return: three lines came out at
  // 93.43% against the 93.34% on the card. Whole lines, exact wins.
  const per = Math.floor(stake / lines);
  const hits = [];
  let mult = 0;
  for (let L = 0; L < lines; L++) {
    const rows = CFG.SLOT_LINES[L];
    const a = w[0][rows[0]], b = w[1][rows[1]], c = w[2][rows[2]];
    const m = slotLineMult(a, b, c);
    if (m > 0) { hits.push({ line: L, mult: m, win: m * per, syms: [a, b, c] }); mult += m; }
  }
  return { win: mult * per, hits: hits, per: per, mult: mult, staked: per * lines };
}


let slot = null;                 // the spin in flight, or null
let slotRest = [0, 4, 8];        // where the reels are standing
let slotHits = [];               // lines that paid on the last spin, for the overlay
let slotNetUp = false;           // did the last spin return more than its stake
let slotFlashT = null;           // the timer that lets a flashed figure settle

/* The result flash. It is deliberately NOT the headline: the headline stays the
   signed net, because a spin that returned less than its stake is a loss and
   saying otherwise is the losses-disguised-as-wins pattern this whole project
   exists to avoid. The flash is the immediate, physical feedback -- money left,
   money came back -- and it settles within a second to the honest figure.
   Colour carries the meaning: red out, plain ink for coins back on a losing
   spin, green only for real profit. */
function slotFlash(text, tone, settleTo) {
  const n = document.getElementById('slotnet');
  if (slotFlashT) { clearTimeout(slotFlashT); slotFlashT = null; }
  n.className = '';
  void n.offsetWidth;                       // restart the animation
  n.className = 'flash f' + tone;
  n.textContent = text;
  if (!settleTo) return;
  slotFlashT = setTimeout(() => {
    slotFlashT = null;
    n.className = settleTo.cls || '';
    n.textContent = settleTo.head;
  }, CFG.SLOT_FLASH_MS);
}

function slotCanAfford() {
  return BANK.wallet >= Math.floor(BANK.stake / BANK.lines) * BANK.lines;
}

function slotSpinStart() {
  if (slot) return;
  initAudio();
  houseStake(CFG.SLOT_STAKES[0]);
  if (!slotCanAfford()) {
    slotSay('Stake too large.',
      '$' + BANK.stake.toLocaleString() + ' is more than the wallet holds. The board is ' +
      'always free.', null);
    return;
  }
  // Only what the lines actually add up to leaves the wallet. A $10 stake on
  // three lines is three $3 lines, so $9 is staked and the odd $1 never
  // leaves -- it is not a rounding loss, it is a line that was never bought.
  const lines = BANK.lines;
  const stake = Math.floor(BANK.stake / lines) * lines;
  if (!bankSpend(stake)) return;
  const stops = [rnd(12), rnd(12), rnd(12)];
  slotHits = [];
  slot = {
    t: 0, stake: stake, lines: lines, stops: stops,
    res: slotEval(stops, lines, stake),
    anticDone: false, tickT: 0,
    reels: [0, 1, 2].map(r => ({
      pos: slotRest[r], done: false, snapping: false, snapT: 0, snapFrom: 0, snapTo: 0,
      speed: CFG.SLOT_REEL_SPEED, stopAt: CFG.SLOT_REEL_STOPS[r]
    }))
  };
  cabSave();                       // the stake is gone; the stops are decided
  document.getElementById('spinbtn').disabled = true;
  // the stake leaves the moment the button is pressed, and the flash says so
  slotFlash('−$' + stake.toLocaleString(), 'red');
  slotSayDetail('Staked $' + stake.toLocaleString() + ' across ' + lines +
    (lines === 1 ? ' line.' : ' lines.'), null);
  slotSyncCtl();
}

/* Honest anticipation. The last reel is slowed only when the first two have
   genuinely landed matching symbols on a line that is actually lit, because in
   that case that reel really does decide the line. */
function slotAnticipate() {
  const w = slotWindow(slot.stops);
  for (let L = 0; L < slot.lines; L++) {
    const rows = CFG.SLOT_LINES[L];
    if (w[0][rows[0]] === w[1][rows[1]]) return true;
  }
  return false;
}

function slotStep(dt) {
  if (!slot) return;
  slot.t += dt;
  let allDone = true, anySpinning = false;
  for (let r = 0; r < 3; r++) {
    const rc = slot.reels[r];
    if (rc.done) continue;
    allDone = false;
    if (!rc.snapping) {
      if (slot.t >= rc.stopAt) {
        rc.snapping = true; rc.snapFrom = rc.pos; rc.snapT = 0;
        let t = Math.floor(rc.pos);
        while (mod12(t) !== slot.stops[r]) t--;
        // Symbols fall top to bottom, as on a real machine and as the board's
        // own Lucky 7 roll already does, so the position runs DOWN to its stop.
        // The settle travels only as far as that stop, with a few guaranteed so
        // there is always something to decelerate through -- it used to add a
        // whole extra turn, which made the last 420ms faster than the spin.
        while (rc.pos - t < 4) t -= 12;
        rc.snapTo = t;
        SFX.reelStop(r);
      } else {
        // Calm motion slows the reels rather than stepping them a whole symbol
        // at a time: strobing is harder on motion sensitivity than smooth travel.
        rc.pos -= rc.speed * dt / 1000;
        anySpinning = true;
      }
    }
    if (rc.snapping) {
      rc.snapT += dt;
      const k = Math.min(1, rc.snapT / CFG.SLOT_SNAP_MS);
      const e = 1 - Math.pow(1 - k, 3);
      rc.pos = rc.snapFrom + (rc.snapTo - rc.snapFrom) * e;
      if (k >= 1) { rc.pos = rc.snapTo; rc.done = true; slotRest[r] = mod12(rc.pos); }
    }
  }
  if (!slot.anticDone && slot.reels[0].done && slot.reels[1].done) {
    slot.anticDone = true;
    if (slotAnticipate()) {
      slot.reels[2].stopAt += CFG.SLOT_ANTIC_MS;
      slot.reels[2].speed *= .4;
      SFX.lastReel();
      slotSayDetail('Two matching on a lit line — the last reel decides it.');
    }
  }
  slot.tickT += dt;
  if (anySpinning && slot.tickT > 85) { slot.tickT = 0; SFX.tick(); }
  // Draw from here. The reels were advancing all along and the ticking proved
  // it, but nothing repainted the canvas until the snap, so they looked frozen
  // until the last moment.
  slotRender();
  if (allDone) slotSettle();
}

/* The one place a slot result is reported, so the honesty rule cannot be worked
   around anywhere else: a spin that returned less than its whole stake is a loss,
   is called a loss, and gets no win sound and no win overlay however many of its
   individual lines paid. */
function slotSettle() {
  const res = slot.res, stake = slot.stake, lines = slot.lines;
  window.__lastStops = slot.stops.slice(); window.__lastNet = res.win - stake;
  const win = res.win;
  slotHits = res.hits;
  // STRICTLY more than the stake. It used to be >=, so a spin that handed back
  // exactly what it took flashed green with gold paylines and a win sound --
  // the precise thing this game exists not to do.
  slotNetUp = win > stake;
  if (win > 0) bankEarn(win);

  const netMult = win / stake;
  const net = win - stake;
  const money = v => '$' + Math.round(v).toLocaleString();
  const box = document.getElementById('slotres');
  box.classList.remove('win', 'loss');

  // The net, signed, is the headline: it is the honest number and it is also
  // the one the player actually wants, so it does the work a paragraph used to.
  // A line that pays still gets a small sound even when the spin loses overall,
  // because coins really did come back -- it is just never the win sound, and
  // the headline never calls it a win.
  let head, detail, cls;
  if (win === 0) {
    head = '−' + money(stake); cls = 'down';
    detail = 'Nothing on ' + lines + (lines === 1 ? ' line' : ' lines') + '.';
    box.classList.add('loss');
    SFX.tick();
  } else if (win < stake) {
    head = '−' + money(-net); cls = 'down';
    detail = money(win) + ' back on ' + money(stake) + '   ' + slotHitText(res);
    box.classList.add('loss');
    SFX.coins(0);
  } else if (win === stake) {
    head = 'Even'; cls = '';
    detail = money(win) + ' back on ' + money(stake) + '   ' + slotHitText(res);
    SFX.made('bar1');
  } else {
    head = '+' + money(net); cls = 'up';
    detail = money(win) + ' on ' + money(stake) + ' · ' + netMult.toFixed(2) + '×   ' + slotHitText(res);
    box.classList.add('win');
    if (netMult >= 10) SFX.jackpot();
    else if (netMult >= 3) SFX.seven();
    else SFX.made('bar2');
  }
  document.getElementById('slotdet').textContent = detail;
  // Flash what actually came back, then settle to the honest headline. On a
  // profitable spin the two agree, so the green simply stays.
  if (win === 0) slotFlash(head, 'red', null);
  else if (win < stake) slotFlash(money(win), 'neutral', { head: head, cls: cls });
  else slotFlash(win === stake ? head : '+' + money(net), 'green', { head: head, cls: cls });

  slot = null;
  cabSave();
  document.getElementById('spinbtn').disabled = false;
  slotSyncCtl();
}
function slotHitText(res) {
  if (!res.hits.length) return '';
  return res.hits.map(h => {
    const three = h.syms[0] === h.syms[1] && h.syms[1] === h.syms[2];
    const what = three ? slotSymName(h.syms[0]).toLowerCase() + ' × 3' : 'two ' + slotSymName('cherry').toLowerCase();
    return 'Line ' + (h.line + 1) + ' · ' + what + ' · ' + h.mult + '×';
  }).join('   ');
}
// the detail line alone, leaving whatever the headline is flashing untouched
function slotSayDetail(detail) {
  document.getElementById('slotdet').textContent = detail;
}
function slotSay(head, detail, cls) {
  if (slotFlashT) { clearTimeout(slotFlashT); slotFlashT = null; }
  const n = document.getElementById('slotnet');
  n.className = cls || '';
  n.textContent = head;
  document.getElementById('slotdet').textContent = detail;
  const box = document.getElementById('slotres');
  box.classList.remove('win', 'loss');
}

let slotCell = 96, slotGap = 8, slotW = 0, slotH = 0;
const dpr2 = () => Math.min(window.devicePixelRatio || 1, 3);
function slotLayout() {
  const avail = Math.min(620, Math.max(260, document.getElementById('app').clientWidth - 18));
  // and never so tall that the stakes fall under the button on a short phone
  const tall = Math.floor((document.getElementById('slotScreen').clientHeight - 330) / 3);
  slotCell = Math.max(88, Math.min(128, tall, Math.floor((avail - slotGap * 4) / 3)));
  slotW = slotCell * 3 + slotGap * 4;
  slotH = slotCell * 3 + slotGap * 2;
  const cvs = document.getElementById('slotcv');
  const d = dpr2();
  cvs.width = slotW * d; cvs.height = slotH * d;
  cvs.style.width = slotW + 'px'; cvs.style.height = slotH + 'px';
  cvs.getContext('2d').setTransform(d, 0, 0, d, 0, 0);
  redrawAll();
}
function slotRowY(k) { return slotGap + k * slotCell + slotCell / 2; }
function slotReelX(r) { return slotGap + r * (slotCell + slotGap); }

// every cell a reel shows, including the ones just off either end
function slotCells(r, fn) {
  const pos = slotRest[r], ib = Math.floor(pos), f = pos - ib;
  for (let k = -1; k <= 3; k++) fn(stripAt(ib, k), slotReelX(r) + slotCell / 2, slotGap + (k - f + .5) * slotCell);
}
/* The reels standing still, without BAR and 7. Those two glow and are drawn over
   it; the other symbols do not change until the next spin.
   It is the size of the screen exactly, so a copy is as sharp as the painting. */
let slotRestC = { key: '' };
function slotRestArt() {
  const d = dpr2(), key = [theme.symbols, theme.palette, slotCell, d, slotRest, CFG.SLOT_STRIP].join();
  if (slotRestC.key === key) return slotRestC.cv;
  const c = document.createElement('canvas'); c.width = slotW * d; c.height = slotH * d;
  const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
  for (let r = 0; r < 3; r++) {
    g.save(); g.beginPath(); g.rect(slotReelX(r), slotGap, slotCell, slotCell * 3); g.clip();
    slotCells(r, (name, cx, cy) => { if (!SLOT_SYMS[name].spec) drawSlotSym(g, name, cx, cy, slotCell * .9); });
    g.restore();
  }
  slotRestC = { key, cv: c };
  return c;
}

function slotRender() {
  const g = document.getElementById('slotcv').getContext('2d');
  g.clearRect(0, 0, slotW, slotH);
  const bg = g.createLinearGradient(0, 0, 0, slotH);
  bg.addColorStop(0, pal().table); bg.addColorStop(1, pal().table2);
  g.fillStyle = bg; g.fillRect(0, 0, slotW, slotH);

  for (let r = 0; r < 3; r++) {
    const x = slotReelX(r);
    g.save();
    g.fillStyle = 'rgba(0,0,0,.28)';
    g.fillRect(x, slotGap, slotCell, slotCell * 3);
    g.beginPath(); g.rect(x, slotGap, slotCell, slotCell * 3); g.clip();
    const pos = slot ? slot.reels[r].pos : slotRest[r];
    const ib = Math.floor(pos), f = pos - ib;
    if (slot) {
      const S = slotStripArt(), top = mod12(ib - 1) + f;      // the stop in the top row
      g.drawImage(S.cv, 0, Math.round(top * slotCell * S.q), S.cv.width, Math.round(slotCell * 3 * S.q), x, slotGap, slotCell, slotCell * 3);
    } else {
      const d = dpr2();
      g.drawImage(slotRestArt(), x * d, slotGap * d, slotCell * d, slotCell * 3 * d, x, slotGap, slotCell, slotCell * 3);
      slotCells(r, (name, cx, cy) => { if (SLOT_SYMS[name].spec) drawSlotSym(g, name, cx, cy, slotCell * .9); });
    }
    g.restore();
    g.strokeStyle = 'rgba(232,191,90,.4)'; g.lineWidth = 2;
    g.strokeRect(x, slotGap, slotCell, slotCell * 3);
  }

  // the lit paylines, and the ones that paid
  const lit = BANK.lines;
  for (let L = 0; L < CFG.SLOT_LINES.length; L++) {
    const on = L < lit;
    if (!on) continue;
    const hit = slotHits.some(h => h.line === L);
    const rows = CFG.SLOT_LINES[L];
    // A paid line goes on pulsing until the next spin clears it, so the thing
    // that won is still on screen while you read the figure.
    let pulse = 1;
    if (hit) {
      const per = CFG.SLOT_LINE_PULSE_MS;
      const t = (performance.now() % per) / per;
      const s = .5 + .5 * Math.sin(t * Math.PI * 2);
      pulse = .45 + s * .55;
    }
    g.beginPath();
    g.moveTo(2, slotRowY(rows[0]));
    for (let r = 0; r < 3; r++) g.lineTo(slotReelX(r) + slotCell / 2, slotRowY(rows[r]));
    g.lineTo(slotW - 2, slotRowY(rows[2]));
    // a paid line shows gold only when the spin as a whole came out ahead;
    // otherwise it is marked in plain grey, as information rather than applause
    g.strokeStyle = hit ? (slotNetUp ? 'rgba(232,191,90,' + (.35 + pulse * .6).toFixed(3) + ')'
                                     : 'rgba(210,215,220,' + (.28 + pulse * .42).toFixed(3) + ')')
                        : 'rgba(255,255,255,.14)';
    g.lineWidth = hit ? 3 + pulse * 2 : 2;
    g.stroke();
    g.fillStyle = hit ? (slotNetUp ? '#e8bf5a' : '#c9d2d6') : 'rgba(255,255,255,.3)';
    g.font = '700 16px ui-sans-serif,system-ui,sans-serif';
    g.textAlign = 'left'; g.textBaseline = 'middle';
    // lines that start on the same row stack their badges instead of overlapping
    const dup = CFG.SLOT_LINES.slice(0, L).filter(x => x[0] === rows[0]).length;
    g.fillText(String(L + 1), 3, slotRowY(rows[0]) - 15 + dup * 16);
  }
}

function slotSyncCtl() {
  document.querySelectorAll('[data-stake]').forEach(b =>
    b.setAttribute('aria-pressed', String(+b.dataset.stake === BANK.stake)));
  document.querySelectorAll('[data-lines]').forEach(b =>
    b.setAttribute('aria-pressed', String(+b.dataset.lines === BANK.lines)));
  const per = Math.floor(BANK.stake / BANK.lines);
  const realStake = per * BANK.lines;
  document.getElementById('spinbtn').textContent = slot ? 'SPINNING…' :
    ('SPIN · $' + realStake.toLocaleString());
  // read live: a player-built strip changes both of these, and the panel has
  // to say what the machine on screen actually does rather than what shipped
  const liveRtp = CFG.SLOT_RTP_NOW !== undefined ? CFG.SLOT_RTP_NOW : CFG.SLOT_RTP;
  const dens = {}; for (const x of CFG.SLOT_STRIP) dens[x] = (dens[x] || 0) + 1;
  const st = slotSpinStats(BANK.lines);
  document.getElementById('slotrtp').textContent =
    'Returns ' + liveRtp.toFixed(2) + '% over time · $' +
    Math.round(per).toLocaleString() + ' on each of ' + BANK.lines +
    (BANK.lines === 1 ? ' line' : ' lines') +
    ' · something lands on ' + st.any.toFixed(0) + '% of spins, but only ' +
    st.ahead.toFixed(0) + '% of spins actually come out ahead' +
    (BANK.lines > 1
      ? '. The gap is the line count: more lines means more spins that light up for less than they cost. ' +
        'Those pay out in grey with no fanfare here, because they are losses.'
      : '.');
  // the strip description, written from the strip itself rather than fixed in
  // the markup: it was quoting the shipped densities and the fruit names
  const sd = document.getElementById('stripdesc');
  if (sd) {
    const parts = SLOT_KEYS.filter(k => dens[k])
      .sort((a, b) => dens[b] - dens[a] || (CFG.SLOT_PAYS[b] || 0) - (CFG.SLOT_PAYS[a] || 0))
      .map(k => slotSymName(k).toLowerCase() + ' \u00d7' + dens[k]);
    sd.textContent = 'The strip is ' + CFG.SLOT_STRIP.length + ' stops: ' + parts.join(', ') +
      '. Every reel reads that same strip, sampled evenly. What you see is what is there.';
  }
}

function slotBuildPaytable() {
  // ordered by what it actually pays now, since a built strip reshuffles that
  const order = SLOT_KEYS.filter(k => (CFG.SLOT_PAYS[k] || 0) > 0)
    .sort((a, b) => (CFG.SLOT_PAYS[b] || 0) - (CFG.SLOT_PAYS[a] || 0));
  const t = document.getElementById('paytable');
  let html = '';
  order.forEach(k => {
    html += '<tr><td style="width:46px"><canvas data-pt="' + k + '" width="40" height="40"></canvas></td>' +
      '<td>' + slotSymName(k) + ' × 3</td><td class="m">' + CFG.SLOT_PAYS[k] + '×</td></tr>';
  });
  // The two-of-a-kind row was three separate lies at once: a hardcoded name
  // that stayed "cherries" under every symbol set, a hardcoded 2x that the
  // strip builder can change, and a row that showed even when the symbol was
  // not on the strip at all. Phrased "x 2" to match the rows above, which also
  // sidesteps pluralising a name that might be "Hearts" or might be "Cherry".
  const dens = {}; for (const x of CFG.SLOT_STRIP) dens[x] = (dens[x] || 0) + 1;
  if (dens.cherry && CFG.SLOT_TWO_CHERRY > 0) {
    html += '<tr><td style="width:46px"><canvas data-pt="cherry" width="40" height="40"></canvas></td>' +
      '<td>' + slotSymName('cherry') + ' × 2 exactly</td>' +
      '<td class="m">' + CFG.SLOT_TWO_CHERRY + '×</td></tr>';
  }
  t.innerHTML = html;
  t.querySelectorAll('[data-pt]').forEach(c => {
    const g = c.getContext('2d');
    drawSlotSym(g, c.dataset.pt, 20, 20, 36);
  });
}

/* ==================== build your own strip ==================== */
/* Unlocked with chips. The player shares the twelve stops out between the
   symbols, and the machine re-derives its own paytable so that EVERY symbol
   keeps the share of the return it had before. That is the whole idea: the
   return does not move, the rhythm does. Give the seven four stops and it
   turns up often and pays little; give it one and it is rare and enormous.

   It is built this way because a slot the player can reconfigure is the one
   place a paytable could be gamed into a money printer, and deriving the pays
   from a fixed per-symbol weight makes that arithmetically impossible rather
   than merely discouraged. The machine still enumerates and displays whatever
   it actually returns, so the figure on the panel is never a promise. */

// taken from the shipped defaults, so they cannot drift apart from them
const SLOT_DEFAULT_DENS = (() => {
  const d = {}; for (const s of CFG.SLOT_STRIP) d[s] = (d[s] || 0) + 1; return d;
})();
// weight = density^3 x pay, which is the symbol's share of the return
const SLOT_WEIGHT = (() => {
  const w = {};
  for (const k in SLOT_DEFAULT_DENS) { const d = SLOT_DEFAULT_DENS[k]; w[k] = d * d * d * CFG.SLOT_PAYS[k]; }
  return w;
})();
const SLOT_TWO_BUDGET = (() => {
  const d = SLOT_DEFAULT_DENS.cherry / 12;
  return 3 * d * d * (1 - d) * CFG.SLOT_TWO_CHERRY;
})();
const SLOT_KEYS = Object.keys(SLOT_DEFAULT_DENS);
const SLOT_STOPS = 12, SLOT_STOP_MAX = 6;
/* A symbol's own ceiling, derived from its weight rather than picked: the fair
   pay is weight / density^3, and once that falls below 1 it has to be floored
   at 1, which hands the symbol more of the return than it is owed. Enumerating
   all 42,624 layouts without this found one returning 107.75% -- a money
   printer, and exactly the hole a player-built paytable invites. The cap is
   simply the largest density at which the fair pay is still at least 1. */
const SLOT_MAXD = (() => {
  const m = {};
  for (const k in SLOT_WEIGHT) m[k] = Math.max(1, Math.min(SLOT_STOP_MAX, Math.floor(Math.cbrt(SLOT_WEIGHT[k]))));
  return m;
})();
// and a hard ceiling underneath that, so no arithmetic slip can ever ship a
// layout that pays more than it takes
const SLOT_RTP_CEIL = 96;

// Closed form, not a sample: every cell of the window is a uniform draw from
// the strip, so a line pays three-of-a-kind at (d/12)^3 and exactly two
// cherries at 3(dc/12)^2(1-dc/12).
function slotRtpOf(dens, pays, two) {
  let r = 0;
  for (const k of SLOT_KEYS) {
    const p = (dens[k] || 0) / SLOT_STOPS;
    r += p * p * p * (pays[k] || 0);
  }
  const dc = (dens.cherry || 0) / SLOT_STOPS;
  r += 3 * dc * dc * (1 - dc) * (two || 0);
  return r * 100;
}
// What a SPIN does, as against what a LINE does. slotHitOf below is per line:
// quoting it as "pays on about 1 spin in 5.9" was wrong whenever more than one
// line was in play. Enumerated over every reel-stop combination -- 12^3 at the
// shipped strip, a few thousand evaluations, cheap enough to run live so that a
// player-built strip gets the truth too.
//
// The gap it exposes is the point of the cabinet. At five lines 52% of spins
// light up and only 14.6% of them actually come out ahead: more than half of
// the "wins" are losses wearing a win's clothes. The machine refuses to dress
// those up -- neutral flash, no gold lines, no win sound -- and now the panel
// says the number out loud rather than letting the player discover it.
function slotSpinStats(lines) {
  const N = SLOT_STOPS, stake = 100 * lines;
  let any = 0, ahead = 0, n = 0;
  for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) for (let c = 0; c < N; c++) {
    const r = slotEval([a, b, c], lines, stake);
    n++;
    if (r.win > 0) any++;
    if (r.win > stake) ahead++;
  }
  return { any: any / n * 100, ahead: ahead / n * 100 };
}

function slotHitOf(dens) {
  let miss = 1, three = 0;
  for (const k of SLOT_KEYS) { const p = (dens[k] || 0) / SLOT_STOPS; three += p * p * p; }
  const dc = (dens.cherry || 0) / SLOT_STOPS;
  return (three + 3 * dc * dc * (1 - dc)) * 100;
}

// Pays from the weights, then nudged until the return lands back on the
// figure the machine advertises. The nudge is needed because a pay of 1.62 has
// to become 1 or 2, and at high density that rounding is worth several points.
function slotTableFor(dens) {
  const pays = {};
  for (const k of SLOT_KEYS) {
    const d = dens[k] || 0;
    if (d > 0) pays[k] = Math.max(1, Math.round(SLOT_WEIGHT[k] / (d * d * d)));
  }
  const dc = dens.cherry || 0;
  let two = 0;
  if (dc > 0 && dc < SLOT_STOPS) {
    const p = 3 * (dc / SLOT_STOPS) * (dc / SLOT_STOPS) * (1 - dc / SLOT_STOPS);
    two = Math.max(1, Math.round(SLOT_TWO_BUDGET / p));
  }
  for (let i = 0; i < 40; i++) {
    const r = slotRtpOf(dens, pays, two);
    if (r <= 0 || Math.abs(r - CFG.SLOT_RTP) <= 0.2) break;
    const f = CFG.SLOT_RTP / r;
    let moved = false;
    for (const k of SLOT_KEYS) {
      if (!pays[k]) continue;
      const nv = Math.max(1, Math.round(pays[k] * f));
      if (nv !== pays[k]) { pays[k] = nv; moved = true; }
    }
    if (two) { const nt = Math.max(1, Math.round(two * f)); if (nt !== two) { two = nt; moved = true; } }
    if (!moved) break;
  }
  return { pays: pays, two: two, rtp: slotRtpOf(dens, pays, two), hit: slotHitOf(dens) };
}

// A strip laid out so the same symbol is spread around the reel rather than
// bunched, which only matters because three rows of it show at once.
function slotStripFrom(dens) {
  const bag = [];
  for (const k of SLOT_KEYS) for (let i = 0; i < (dens[k] || 0); i++) bag.push({ k: k, i: i, d: dens[k] });
  bag.sort((a, b) => (a.i + .5) / a.d - (b.i + .5) / b.d);
  return bag.map(x => x.k);
}

function slotDensValid(d) {
  let n = 0, kinds = 0;
  for (const k of SLOT_KEYS) {
    const v = d[k] || 0;
    if (v < 0 || v > SLOT_MAXD[k]) return false;
    n += v; if (v) kinds++;
  }
  if (n !== SLOT_STOPS || kinds < 4) return false;
  return slotTableFor(d).rtp <= SLOT_RTP_CEIL;
}
const slotHasBuilder = () => BANK.owned && BANK.owned.indexOf('builder') >= 0;

// Put a chosen layout into play, or fall back to the shipped one.
function slotApplyDens(dens) {
  if (!dens || !slotDensValid(dens)) {
    CFG.SLOT_STRIP = slotStripFrom(SLOT_DEFAULT_DENS);
    CFG.SLOT_PAYS = {}; for (const k of SLOT_KEYS) CFG.SLOT_PAYS[k] = SLOT_WEIGHT[k] / Math.pow(SLOT_DEFAULT_DENS[k], 3);
    CFG.SLOT_TWO_CHERRY = Math.round(SLOT_TWO_BUDGET / (3 * .25 * .25 * .75));
    CFG.SLOT_RTP_NOW = slotRtpOf(SLOT_DEFAULT_DENS, CFG.SLOT_PAYS, CFG.SLOT_TWO_CHERRY);
    return false;
  }
  const t = slotTableFor(dens);
  CFG.SLOT_STRIP = slotStripFrom(dens);
  CFG.SLOT_PAYS = t.pays;
  CFG.SLOT_TWO_CHERRY = t.two;
  CFG.SLOT_RTP_NOW = t.rtp;
  return true;
}

/* ---------- the strip panel ---------- */
let slotDraft = null;       // the layout being edited, before it is put on

function slotDraftInit() {
  const saved = BANK.dens && slotDensValid(BANK.dens) ? BANK.dens : SLOT_DEFAULT_DENS;
  slotDraft = {};
  for (const k of SLOT_KEYS) slotDraft[k] = saved[k] || 0;
}

function slotBuildStrip() {
  const box = document.getElementById('stripbox');
  if (!box) return;
  if (!slotHasBuilder()) { box.style.display = 'none'; return; }
  box.style.display = '';
  if (!slotDraft) slotDraftInit();
  const used = SLOT_KEYS.reduce((n, k) => n + slotDraft[k], 0);
  const left = SLOT_STOPS - used;
  const ok = slotDensValid(slotDraft);
  const t = slotTableFor(slotDraft);

  document.getElementById('stripnote').textContent =
    'Share twelve stops between the symbols. The machine re-prices itself so every symbol keeps ' +
    'the same share of the return — what you are choosing is not how much it pays back, but whether ' +
    'it pays often and small or rarely and large.';

  const list = document.getElementById('striplist');
  list.innerHTML = '';
  for (const k of SLOT_KEYS) {
    const d = slotDraft[k];
    const row = document.createElement('div');
    row.className = 'sr' + (d ? '' : ' off');
    const cv = document.createElement('canvas');
    cv.width = cv.height = 68; cv.setAttribute('aria-hidden', 'true');
    drawSlotSym(cv.getContext('2d'), k, 34, 34, 54);
    const nm = document.createElement('div');
    nm.className = 'sn'; nm.textContent = slotSymName(k);
    const minus = document.createElement('button');
    minus.textContent = '−'; minus.disabled = d <= 0;
    minus.setAttribute('aria-label', 'One fewer ' + slotSymName(k));
    minus.addEventListener('click', () => { if (slotDraft[k] > 0) { slotDraft[k]--; SFX.tick(); slotBuildStrip(); } });
    const num = document.createElement('div');
    num.className = 'sd'; num.textContent = String(d);
    const plus = document.createElement('button');
    plus.textContent = '+'; plus.disabled = d >= SLOT_MAXD[k] || left <= 0;
    plus.setAttribute('aria-label', 'One more ' + slotSymName(k));
    plus.addEventListener('click', () => {
      if (slotDraft[k] < SLOT_MAXD[k] && left > 0) { slotDraft[k]++; SFX.tick(); slotBuildStrip(); }
    });
    const pay = document.createElement('div');
    pay.className = 'sp';
    pay.textContent = d ? (t.pays[k] || 0) + '×' : 'off';
    row.appendChild(cv); row.appendChild(nm); row.appendChild(pay);
    row.appendChild(minus); row.appendChild(num); row.appendChild(plus);
    list.appendChild(row);
  }

  const sum = document.getElementById('stripsum');
  const kinds = SLOT_KEYS.filter(k => slotDraft[k]).length;
  let why = '';
  if (left > 0) why = '<span class="bad">' + left + ' stop' + (left === 1 ? '' : 's') + ' still to place.</span>';
  else if (kinds < 4) why = '<span class="bad">At least four different symbols.</span>';
  else if (!ok) why = '<span class="bad">That layout pays more than the machine can offer.</span>';
  sum.innerHTML = 'Returns <b>' + t.rtp.toFixed(2) + '%</b> &middot; pays on <b>' + t.hit.toFixed(1) +
    '%</b> of spins, about one in ' + (t.hit > 0 ? (100 / t.hit).toFixed(1) : '—') +
    (slotDraft.cherry ? ' &middot; two ' + slotSymName('cherry').toLowerCase() + ' pays ' + t.two + '×' : '') +
    (why ? '<br>' + why : '');
  document.getElementById('stripapply').disabled = !ok || !!slot;
  document.getElementById('stripreset').disabled = !!slot;
}

function slotStripApply() {
  if (slot || !slotDensValid(slotDraft)) return;
  BANK.dens = Object.assign({}, slotDraft);
  slotApplyDens(BANK.dens);
  bankSave(); slotBuildPaytable(); slotSyncCtl(); slotBuildStrip(); slotRender(); syncBar();
  SFX.coins(1);
  slotSay('Machine rebuilt.', 'It returns ' + CFG.SLOT_RTP_NOW.toFixed(2) +
    '% and pays on ' + slotHitOf(BANK.dens).toFixed(1) + '% of spins.', null);
}
function slotStripReset() {
  if (slot) return;
  BANK.dens = null;
  slotApplyDens(null);
  slotDraftInit();
  bankSave(); slotBuildPaytable(); slotSyncCtl(); slotBuildStrip(); slotRender(); syncBar();
  SFX.swap();
  slotSay('Standard strip.', 'Returns ' + CFG.SLOT_RTP_NOW.toFixed(2) + '% as it shipped.', null);
}
