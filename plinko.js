"use strict";

/* ============================ plinko ============================
   Four pegs across the top make three gaps to drop through, then ten rows of
   pegs and eleven slots. Every peg is a fair coin flip and nothing else (at a
   wall there is only one way to go): the ten flips are made when the coin is
   dropped, and the coin then bounces the way they fell.

   One prize row could not be fair to all three gaps -- a side gap lands by its
   wall far more often than the middle does -- so a side gap has its own row,
   and all three return the same. The row on show belongs to the coins in the
   air, so changing gaps waits for those to land. The three bets are the pusher's three coins, in
   whatever set is being worn.

   A coin in the air is a bet already paid for, so it is written down as it
   drops, and leaving or closing pays it where it was going to land. */
const PL_KEY = () => SAVE_KEY + '.plinko';
const PL_ROWS = 10;
let plBalls = [];         // { at: [half-slots from center, row by row], slot, lane, tier, bet, t, row }
let plLane = 0, plAim = 0, plNext = false;    // the gap whose prizes are up, the gap asked for, a coin waiting on it
let plRaf = 0, plLast = 0, plDropped = -1e9;
let plPeg = {}, plLit = new Array(PL_ROWS + 1).fill(0), plFloat = [], plSprite = { key: '' };

const plMult = (slot, lane) => lane ? CFG.PLINKO_SIDE[lane < 0 ? slot : PL_ROWS - slot] : CFG.PLINKO_PAYS[Math.min(slot, PL_ROWS - slot)];
function plSave() {
  try {
    if (plBalls.length) localStorage.setItem(PL_KEY(), JSON.stringify(plBalls.map(b => [b.slot, b.bet, b.lane])));
    else localStorage.removeItem(PL_KEY());
  } catch (e) { /* ignore */ }
}
function plLoad() {
  let o = null;
  try { o = JSON.parse(localStorage.getItem(PL_KEY()) || 'null'); localStorage.removeItem(PL_KEY()); } catch (e) { return; }
  if (!Array.isArray(o)) return;
  let won = 0;
  for (const b of o.slice(0, CFG.PLINKO_MAX))
    if (Array.isArray(b) && b[0] >= 0 && b[0] <= PL_ROWS && b[0] % 1 === 0 && CFG.PLINKO_BETS.indexOf(b[1]) >= 0) won += plMult(b[0], b[2] === 1 || b[2] === -1 ? b[2] : 0) * b[1];
  if (won) bankEarn(won);
}
// Aim at a gap. The prizes change over at once if nothing is falling.
function plAimAt(lane) {
  plAim = Math.max(-1, Math.min(1, lane));
  if (!plBalls.length) plLane = plAim;
  if (plAim === plLane) plNext = false;
  plSync(); plRender();
}
function plDrop() {
  initAudio();
  if (plAim !== plLane) {                 // the last gap's coins are still coming down
    if (plBalls.length) { plNext = true; return; }
    plLane = plAim;
  }
  const now = performance.now(), bet = BANK.plbet;
  if (now - plDropped >= 0 && now - plDropped < 160) return;      // one finger, one coin
  if (plBalls.length >= CFG.PLINKO_MAX) return;
  houseStake(CFG.PLINKO_BETS[0]);
  if (!bankSpend(bet)) { plSay('$' + bet.toLocaleString() + ' is more than you have.', 'Pick a smaller coin.'); return; }
  plDropped = now;
  const at = [plLane * 4];
  for (let i = 0; i < PL_ROWS; i++) { const h = at[i]; at.push(h + (h >= PL_ROWS ? -1 : h <= -PL_ROWS ? 1 : rnd(2) ? 1 : -1)); }
  plBalls.push({ at, slot: (at[PL_ROWS] + PL_ROWS) / 2, lane: plLane, tier: CFG.PLINKO_BETS.indexOf(bet), bet, t: 0, row: -1 });
  plSave(); SFX.swap(); plRun();
}
function plLand(b) {
  plBalls.splice(plBalls.indexOf(b), 1);
  const m = plMult(b.slot, b.lane), won = m * b.bet, net = won - b.bet, $ = n => '$' + Math.abs(n).toLocaleString();
  plSave();                               // off the board first, then paid
  bankEarn(won);
  plLit[b.slot] = 1;
  plFloat.push({ slot: b.slot, t: 0, up: net > 0, s: (net > 0 ? '+' : '\u2212') + $(net) });
  // what it paid against what it cost, never just what it paid
  plSay(m + '\u00d7 \u00b7 ' + (net > 0 ? '+' : '\u2212') + $(net), $(won) + ' back on a ' + $(b.bet) + ' coin.', net > 0 ? 'up' : 'down');
  if (m >= 25) SFX.jackpot(); else if (m >= 5) SFX.seven(); else if (net > 0) SFX.coins(1); else SFX.wear();
}
function plSay(head, detail, cls) {
  const n = document.getElementById('plnet');
  n.textContent = head; n.className = cls || '';
  document.getElementById('pldet').textContent = detail || '';
}

/* ---------- moving ---------- */
const PL_HOP = .15;                       // seconds from one row to the next
function plStep(dt) {
  for (const b of plBalls.slice()) {
    b.t += dt;
    const row = Math.floor(b.t / PL_HOP) - 1;
    while (b.row < row && b.row < PL_ROWS) {
      b.row++;
      if (b.row < PL_ROWS) { plPeg[b.row + ':' + b.at[b.row]] = 1; if (screenNow === 'plinko') SFX.tick(); }
    }
    if (b.row >= PL_ROWS) plLand(b);
  }
  if (!plBalls.length && plLane !== plAim) { plLane = plAim; plSync(); }
  if (plNext && !plBalls.length) { plNext = false; if (screenNow === 'plinko') plDrop(); }
  for (const k in plPeg) if ((plPeg[k] -= dt * 4) <= 0) delete plPeg[k];
  plLit = plLit.map(v => Math.max(0, v - dt * 1.4));
  for (const f of plFloat) f.t += dt;
  plFloat = plFloat.filter(f => f.t < 1.3);
}
function plRun() {
  if (plRaf || screenNow !== 'plinko') return;
  plLast = performance.now();
  const go = now => {
    plRaf = 0;
    if (screenNow !== 'plinko') return;
    plStep(Math.min(.05, Math.max(0, (now - plLast) / 1000))); plLast = now;
    plRender();
    if (plBalls.length || plFloat.length || plLit.some(v => v > 0)) plRaf = requestAnimationFrame(go);
  };
  plRaf = requestAnimationFrame(go);
}
// Leaving lands everything at once: a coin does not hang in the air unseen.
function plClose() { plNext = false; for (const b of plBalls.slice()) plLand(b); plFloat = []; plPeg = {}; }

/* ---------- drawing ---------- */
function plRender() {
  const cv = document.getElementById('plcv'), W = cv.clientWidth, H = cv.clientHeight;
  if (!W || !H) return;
  const d = dpr2(), g = cv.getContext('2d'), P = pal();
  if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
  g.setTransform(d, 0, 0, d, 0, 0);
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, P.table); bg.addColorStop(1, P.table2);
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const s = W / (PL_ROWS + 1), top = 66, foot = 44, dy = (H - top - foot - 14) / PL_ROWS, R = Math.min(s * .34, dy * .42);
  const X = h => W / 2 + h * s / 2, Y = row => top + row * dy;
  // the three gaps: the one in use is lit, the others say they are there
  const gate = top - dy * .62;
  for (let l = -1; l <= 1; l++) {
    const x = X(l * 4), on = l === plAim;
    g.fillStyle = on ? 'rgba(255,226,150,.20)' : 'rgba(0,0,0,.20)';
    roundRect(g, x - s + 5, -8, s * 2 - 10, gate + 6, 10); g.fill();
    g.strokeStyle = P.gold; g.globalAlpha = on ? 1 : .5; g.lineWidth = 3; g.lineCap = g.lineJoin = 'round';
    if (!on || plBalls.length >= CFG.PLINKO_MAX) { g.beginPath(); g.moveTo(x - 7, 16); g.lineTo(x, 23); g.lineTo(x + 7, 16); g.stroke(); }
    g.globalAlpha = 1;
  }
  for (const h of [-6, -2, 2, 6]) {
    g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.arc(X(h), gate + 2.5, 7, 0, 7); g.fill();
    g.fillStyle = P.gold; g.beginPath(); g.arc(X(h), gate, 6.6, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.arc(X(h) - 2, gate - 2, 2, 0, 7); g.fill();
  }
  // the pegs, wall to wall
  for (let r = 0; r < PL_ROWS; r++) for (let k = -PL_ROWS - (r & 1); k <= PL_ROWS + 1; k += 2) {
    if (X(k) < 5 || X(k) > W - 5) continue;
    const hot = plPeg[r + ':' + k] || 0;
    if (hot) { g.fillStyle = 'rgba(255,240,190,' + hot * .4 + ')'; g.beginPath(); g.arc(X(k), Y(r), 9, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.arc(X(k), Y(r) + 2, 3.8, 0, 7); g.fill();
    g.fillStyle = hot ? '#fff6d8' : P.gold; g.beginPath(); g.arc(X(k), Y(r), 3.6, 0, 7); g.fill();
  }
  // the slots: the ones that beat the bet are gold, the ones that do not are not
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i <= PL_ROWS; i++) {
    const m = plMult(i, plLane), x = i * s, y = H - foot, win = m > 1, lit = plLit[i];
    g.fillStyle = win ? P.gold : '#10181a'; g.globalAlpha = win ? .78 + lit * .22 : 1;
    roundRect(g, x + 1.5, y + 2 - lit * 3, s - 3, foot - 5, 6); g.fill(); g.globalAlpha = 1;
    if (lit) { g.strokeStyle = win ? '#fff' : '#9fb0b4'; g.lineWidth = 1 + lit * 2; roundRect(g, x + 1.5, y + 2 - lit * 3, s - 3, foot - 5, 6); g.stroke(); }
    g.fillStyle = win ? '#17120a' : '#dfe6e4';
    g.font = '800 18px ui-sans-serif,system-ui,sans-serif';
    if (m) g.fillText(String(m).replace(/^0/, ''), x + s / 2, y + foot / 2 - lit * 3, s - 5);
  }
  // the coins
  const key = [theme.symbols, R.toFixed(1), d].join();
  if (plSprite.key !== key) plSprite = { key, cv: [0, 1, 2].map(t => {
    const c = document.createElement('canvas'), q = R * 1.7; c.width = c.height = Math.ceil(q * 2 * d);
    const h = c.getContext('2d'); h.setTransform(d, 0, 0, d, q * d, q * d); pcoinPaint(h, t, R); return c;
  }) };
  const wait = Math.max(0, BANK.plbet ? CFG.PLINKO_BETS.indexOf(BANK.plbet) : 0), hang = plSprite.cv[wait];
  g.drawImage(hang, X(plAim * 4) - hang.width / d / 2, 20 - hang.height / d / 2, hang.width / d, hang.height / d);   // the next one, over its gap
  for (const b of plBalls) {
    const f = Math.min(PL_ROWS, b.t / PL_HOP - 1), row = Math.floor(f), u = f - row;
    let x, y;
    if (f < 0) { const q = f + 1; x = X(b.at[0]); y = 20 + (top - R - 3 - 20) * q * q; }
    else {
      const a = b.at[row], z = b.at[Math.min(PL_ROWS, row + 1)], last = row + 1 >= PL_ROWS;
      const y0 = Y(row) - R - 3, y1 = last ? H - foot + 8 : Y(row + 1) - R - 3;
      x = X(a) + (X(z) - X(a)) * u;
      y = y0 + (y1 - y0) * u * u - dy * .34 * 4 * u * (1 - u) * (1 - u);
    }
    const c = plSprite.cv[b.tier], w = c.width / d;
    g.save(); g.translate(x, y); g.rotate(Math.sin(b.t * 9 + b.slot) * .35); g.drawImage(c, -w / 2, -w / 2, w, w); g.restore();
  }
  for (const f of plFloat) {
    g.globalAlpha = f.t > .8 ? Math.max(0, (1.3 - f.t) / .5) : 1;
    g.font = '800 20px ui-sans-serif,system-ui,sans-serif';
    const tw = g.measureText(f.s).width / 2 + 4, x = Math.max(tw, Math.min(W - tw, (f.slot + .5) * s)), y = H - foot - 16 - f.t * 26;
    g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.75)'; g.lineJoin = 'round'; g.strokeText(f.s, x, y);
    g.fillStyle = f.up ? '#8ee6a6' : '#e8d7a8'; g.fillText(f.s, x, y); g.globalAlpha = 1;
  }
}
// the chance of each slot from a gap, counted rather than written down
function plOdds(lane) {
  let p = { [lane * 4]: 1 };
  for (let i = 0; i < PL_ROWS; i++) {
    const q = {};
    for (const k in p) { const h = +k; for (const d of [-1, 1]) { const z = h + (h >= PL_ROWS ? -1 : h <= -PL_ROWS ? 1 : d); q[z] = (q[z] || 0) + p[k] / 2; } }
    p = q;
  }
  return Array.from({ length: PL_ROWS + 1 }, (_, i) => p[i * 2 - PL_ROWS] || 0);
}
function plSync() {
  document.querySelectorAll('#plbets button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.v === BANK.plbet)));
  const main = document.getElementById('plmain');
  main.textContent = 'DROP \u00b7 $' + BANK.plbet.toLocaleString();
  main.setAttribute('aria-label', main.textContent + ', ' + ['left', 'middle', 'right'][plAim + 1] + ' gap. Left and right arrows choose a gap.');
}
function plOpen() {
  const row = document.getElementById('plbets'), $ = n => '$' + n.toLocaleString();
  if (!row.childElementCount) {
    row.innerHTML = CFG.PLINKO_BETS.map(n => '<button data-v="' + n + '"><canvas width="88" height="88"></canvas><b>' + $(n) + '</b></button>').join('');
    row.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { BANK.plbet = +b.dataset.v; bankSave(); SFX.swap(); plSync(); }));
    document.getElementById('plmain').addEventListener('click', plDrop);
    // a tap on the board drops through the nearest gap
    document.getElementById('plcv').addEventListener('click', e => {
      const r = e.currentTarget.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width - .5) * (PL_ROWS + 1);
      plAimAt(x < -1 ? -1 : x > 1 ? 1 : 0); plDrop();
    });
    window.addEventListener('keydown', e => {
      if (screenNow !== 'plinko' || e.ctrlKey || e.metaKey || e.altKey || (e.target && e.target.tagName === 'INPUT')) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); plAimAt(plAim + (e.key === 'ArrowLeft' ? -1 : 1)); }
    });
    const R = CFG.PLINKO_RETURN;
    document.getElementById('plrtp').textContent = 'Returns ' + R.rtp + '% over time, whichever coin you drop and whichever gap you pick. ' +
      R.ahead + '% of drops come out ahead. The dark slots hand back less than the coin cost, so they count as losses here.';
    const pc = n => (n < .1 ? n.toFixed(2) : n.toFixed(1)) + '%', row2 = (n, m, c) => '<tr><td>' + n + '</td><td class="m">' + m + '\u00d7</td><td class="m">' + pc(c) + '</td></tr>';
    document.getElementById('pltable').innerHTML = '<tr><td><b>Middle gap</b></td><td class="m">Pays</td><td class="m">Chance</td></tr>' +
      CFG.PLINKO_PAYS.map((m, i) => '<tr><td>' + (i === 5 ? 'The middle' : i ? i + ' in from the edge' : 'Either edge') + '</td><td class="m">' + m + '\u00d7</td><td class="m">' +
        ([2, 20, 90, 240, 420, 252][i] / 10.24).toFixed(1) + '%</td></tr>').join('') +
      '<tr><td><b>Side gap</b></td><td class="m">Pays</td><td class="m">Chance</td></tr>' +
      CFG.PLINKO_SIDE.slice(0, 9).map((m, i) => row2(i ? i + ' across' : 'By its own wall', m, plOdds(-1)[i] * 100)).join('');
  }
  row.querySelectorAll('canvas').forEach((c, t) => {
    const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 88, 88); g.setTransform(2, 0, 0, 2, 44, 44); pcoinPaint(g, t, 15);
  });
  plSync(); plRender();
}
