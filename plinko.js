"use strict";

/* ============================ plinko ============================
   Ten rows of pegs, eleven slots. Every peg is a fair coin flip and nothing
   else: the ten flips are made when the coin is dropped, and the coin then
   bounces the way they fell. The three bets are the pusher's three coins, in
   whatever set is being worn.

   A coin in the air is a bet already paid for, so it is written down as it
   drops, and leaving or closing pays it where it was going to land. */
const PL_KEY = () => SAVE_KEY + '.plinko';
const PL_ROWS = 10;
let plBalls = [];         // { path: bits, slot, tier, bet, t, row }
let plRaf = 0, plLast = 0, plDropped = -1e9;
let plPeg = {}, plLit = new Array(PL_ROWS + 1).fill(0), plFloat = [], plSprite = { key: '' };

const plMult = slot => CFG.PLINKO_PAYS[Math.min(slot, PL_ROWS - slot)];
function plSave() {
  try {
    if (plBalls.length) localStorage.setItem(PL_KEY(), JSON.stringify(plBalls.map(b => [b.slot, b.bet])));
    else localStorage.removeItem(PL_KEY());
  } catch (e) { /* ignore */ }
}
function plLoad() {
  let o = null;
  try { o = JSON.parse(localStorage.getItem(PL_KEY()) || 'null'); localStorage.removeItem(PL_KEY()); } catch (e) { return; }
  if (!Array.isArray(o)) return;
  let won = 0;
  for (const b of o.slice(0, CFG.PLINKO_MAX))
    if (Array.isArray(b) && b[0] >= 0 && b[0] <= PL_ROWS && b[0] % 1 === 0 && CFG.PLINKO_BETS.indexOf(b[1]) >= 0) won += plMult(b[0]) * b[1];
  if (won) bankEarn(won);
}
function plDrop() {
  initAudio();
  const now = performance.now(), bet = BANK.plbet;
  if (now - plDropped >= 0 && now - plDropped < 160) return;      // one finger, one coin
  if (plBalls.length >= CFG.PLINKO_MAX) return;
  houseStake(CFG.PLINKO_BETS[0]);
  if (!bankSpend(bet)) { plSay('$' + bet.toLocaleString() + ' is more than you have.', 'Pick a smaller coin.'); return; }
  plDropped = now;
  let path = 0, slot = 0;
  for (let i = 0; i < PL_ROWS; i++) if (rnd(2)) { path |= 1 << i; slot++; }
  plBalls.push({ path, slot, tier: CFG.PLINKO_BETS.indexOf(bet), bet, t: 0, row: -1 });
  plSave(); SFX.swap(); plRun();
}
function plLand(b) {
  plBalls.splice(plBalls.indexOf(b), 1);
  const m = plMult(b.slot), won = m * b.bet, net = won - b.bet, $ = n => '$' + Math.abs(n).toLocaleString();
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
      if (b.row < PL_ROWS) { plPeg[b.row + ':' + plRights(b, b.row)] = 1; if (screenNow === 'plinko') SFX.tick(); }
    }
    if (b.row >= PL_ROWS) plLand(b);
  }
  for (const k in plPeg) if ((plPeg[k] -= dt * 4) <= 0) delete plPeg[k];
  plLit = plLit.map(v => Math.max(0, v - dt * 1.4));
  for (const f of plFloat) f.t += dt;
  plFloat = plFloat.filter(f => f.t < 1.3);
}
const plRights = (b, n) => pkBits(b.path & (1 << n) - 1);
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
function plClose() { for (const b of plBalls.slice()) plLand(b); plFloat = []; plPeg = {}; }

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
  const s = W / (PL_ROWS + 1), top = 44, foot = 44, dy = (H - top - foot - 14) / PL_ROWS, R = Math.min(s * .34, dy * .42);
  const X = (row, k) => W / 2 + (k - row / 2) * s, Y = row => top + row * dy;
  // the pegs, with one more at each end than a coin can reach
  for (let r = 0; r < PL_ROWS; r++) for (let k = -1; k <= r + 1; k++) {
    if (X(r, k) < 5 || X(r, k) > W - 5) continue;
    const hot = plPeg[r + ':' + k] || 0;
    if (hot) { g.fillStyle = 'rgba(255,240,190,' + hot * .4 + ')'; g.beginPath(); g.arc(X(r, k), Y(r), 9, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.arc(X(r, k), Y(r) + 2, 3.8, 0, 7); g.fill();
    g.fillStyle = hot ? '#fff6d8' : P.gold; g.beginPath(); g.arc(X(r, k), Y(r), 3.6, 0, 7); g.fill();
  }
  // the slots: the ones that beat the bet are gold, the ones that do not are not
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i <= PL_ROWS; i++) {
    const m = plMult(i), x = i * s, y = H - foot, win = m > 1, lit = plLit[i];
    g.fillStyle = win ? P.gold : '#10181a'; g.globalAlpha = win ? .78 + lit * .22 : 1;
    roundRect(g, x + 1.5, y + 2 - lit * 3, s - 3, foot - 5, 6); g.fill(); g.globalAlpha = 1;
    if (lit) { g.strokeStyle = win ? '#fff' : '#9fb0b4'; g.lineWidth = 1 + lit * 2; roundRect(g, x + 1.5, y + 2 - lit * 3, s - 3, foot - 5, 6); g.stroke(); }
    g.fillStyle = win ? '#17120a' : '#dfe6e4';
    g.font = '800 18px ui-sans-serif,system-ui,sans-serif';
    g.fillText(String(m).replace(/^0/, ''), x + s / 2, y + foot / 2 - lit * 3, s - 5);
  }
  // the coins
  const key = [theme.symbols, R.toFixed(1), d].join();
  if (plSprite.key !== key) plSprite = { key, cv: [0, 1, 2].map(t => {
    const c = document.createElement('canvas'), q = R * 1.7; c.width = c.height = Math.ceil(q * 2 * d);
    const h = c.getContext('2d'); h.setTransform(d, 0, 0, d, q * d, q * d); pcoinPaint(h, t, R); return c;
  }) };
  for (const b of plBalls) {
    const f = Math.min(PL_ROWS, b.t / PL_HOP - 1), row = Math.floor(f), u = f - row;
    let x, y;
    if (f < 0) { const q = f + 1; x = W / 2; y = 14 + (top - R - 3 - 14) * q * q; }
    else {
      const a = plRights(b, row), z = plRights(b, Math.min(PL_ROWS, row + 1)), last = row + 1 >= PL_ROWS;
      const y0 = Y(row) - R - 3, y1 = last ? H - foot + 8 : Y(row + 1) - R - 3;
      x = X(row, a) + (X(row + 1, z) - X(row, a)) * u;
      y = y0 + (y1 - y0) * u * u - dy * .34 * 4 * u * (1 - u) * (1 - u);
    }
    const c = plSprite.cv[b.tier], w = c.width / d;
    g.save(); g.translate(x, y); g.rotate(Math.sin(b.t * 9 + b.path) * .35); g.drawImage(c, -w / 2, -w / 2, w, w); g.restore();
  }
  for (const f of plFloat) {
    g.globalAlpha = f.t > .8 ? Math.max(0, (1.3 - f.t) / .5) : 1;
    g.font = '800 20px ui-sans-serif,system-ui,sans-serif';
    const tw = g.measureText(f.s).width / 2 + 4, x = Math.max(tw, Math.min(W - tw, (f.slot + .5) * s)), y = H - foot - 16 - f.t * 26;
    g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.75)'; g.lineJoin = 'round'; g.strokeText(f.s, x, y);
    g.fillStyle = f.up ? '#8ee6a6' : '#e8d7a8'; g.fillText(f.s, x, y); g.globalAlpha = 1;
  }
}
function plSync() {
  document.querySelectorAll('#plbets button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.v === BANK.plbet)));
  document.getElementById('plmain').textContent = 'DROP \u00b7 $' + BANK.plbet.toLocaleString();
}
function plOpen() {
  const row = document.getElementById('plbets'), $ = n => '$' + n.toLocaleString();
  if (!row.childElementCount) {
    row.innerHTML = CFG.PLINKO_BETS.map(n => '<button data-v="' + n + '"><canvas width="88" height="88"></canvas><b>' + $(n) + '</b></button>').join('');
    row.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { BANK.plbet = +b.dataset.v; bankSave(); SFX.swap(); plSync(); }));
    document.getElementById('plmain').addEventListener('click', plDrop);
    document.getElementById('plcv').addEventListener('click', plDrop);
    const R = CFG.PLINKO_RETURN;
    document.getElementById('plrtp').textContent = 'Returns ' + R.rtp + '% over time, whichever coin you drop. ' +
      R.ahead + '% of drops come out ahead. The dark slots hand back less than the coin cost, so they count as losses here.';
    document.getElementById('pltable').innerHTML = '<tr><td><b>Slot</b></td><td class="m">Pays</td><td class="m">Chance</td></tr>' +
      CFG.PLINKO_PAYS.map((m, i) => '<tr><td>' + (i === 5 ? 'The middle' : i ? i + ' in from the edge' : 'Either edge') + '</td><td class="m">' + m + '\u00d7</td><td class="m">' +
        ([2, 20, 90, 240, 420, 252][i] / 10.24).toFixed(1) + '%</td></tr>').join('');
  }
  row.querySelectorAll('canvas').forEach((c, t) => {
    const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 88, 88); g.setTransform(2, 0, 0, 2, 44, 44); pcoinPaint(g, t, 15);
  });
  plSync(); plRender();
}
