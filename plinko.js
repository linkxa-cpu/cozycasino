"use strict";

/* ============================ plinko ============================
   Drop from anywhere along the top: eleven gaps, then ten rows of pegs and
   eleven slots. Every peg is a fair coin flip and nothing else (at a
   wall there is only one way to go): the ten flips are made when the coin is
   dropped, and the coin then bounces the way they fell.

   The prizes move with your aim, so that every place is worth the same; cfg.js
   says how. They never move while a coin is falling: a drop that would change
   them waits for the board to clear. The three bets are the pusher's three coins, in
   whatever set is being worn.

   A coin in the air is a bet already paid for, so it is written down as it
   drops, and leaving or closing pays it where it was going to land. */
const PL_KEY = () => SAVE_KEY + '.plinko';
const PL_ROWS = 10;
let plBalls = [];         // { at: [half-slots from center, row by row], slot, lane, tier, bet, t, row }
let plAim = 0, plX = 0;                       // the gap the next coin goes through, and just where over it
let plNext = null;                            // a drop waiting for the board to clear: where it was tapped
let plRun3 = { n: 0, cost: 0, won: 0 };       // the coins since the board was last empty
let plRaf = 0, plLast = 0, plDropped = -1e9;
let plPeg = {}, plLit = new Array(PL_ROWS + 1).fill(0), plFloat = [], plSprite = { key: '' };

const plKind = lane => { const a = Math.abs(lane); return (a < 2 ? 0 : a < 4 ? 1 : a - 2) * (lane < 0 && a > 1 ? -1 : 1); };
const plMult = (slot, lane) => { const k = plKind(lane || 0); return CFG.PLINKO_ROWS[Math.abs(k)][k < 0 ? PL_ROWS - slot : slot]; };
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
    if (Array.isArray(b) && b[0] >= 0 && b[0] <= PL_ROWS && b[0] % 1 === 0 && CFG.PLINKO_BETS.indexOf(b[1]) >= 0) won += plMult(b[0], Math.abs(b[2]) <= 5 ? b[2] : 0) * b[1];
  if (won) bankEarn(won);
}
function plAimAt(x) {
  x = Math.max(-5, Math.min(5, x)); const lane = Math.round(x);
  if (plBalls.length && plKind(lane) !== plKind(plAim)) return false;
  plAim = lane; plX = x; plSync(); plRender(); return true;
}
function plTap(x) { if (plAimAt(x)) { plNext = null; plDrop(); } else { plNext = Math.max(-5, Math.min(5, x)); SFX.tick(); plRender(); } }
// one coin where you are aiming, or three, one after another
function plDrop(all) {
  initAudio();
  const lanes = all === true ? [0, 1, 2] : [0];
  const now = performance.now(), bet = BANK.plbet;
  if (now - plDropped >= 0 && now - plDropped < 110) return;      // one finger, one coin
  if (plBalls.length + lanes.length > CFG.PLINKO_MAX) return;
  houseStake(CFG.PLINKO_BETS[0]);
  if (!bankSpend(bet * lanes.length)) { plSay('Ƶ' + (bet * lanes.length).toLocaleString() + ' is more than you have.', 'Pick a smaller coin.'); return; }
  plDropped = now;
  if (!plBalls.length) plRun3 = { n: 0, cost: 0, won: 0 };
  for (const lane of lanes) {
  const at = [plAim * 2];
  for (let i = 0; i < PL_ROWS; i++) { const h = at[i]; at.push(h + (h >= PL_ROWS ? -1 : h <= -PL_ROWS ? 1 : rnd(2) ? 1 : -1)); }
  plBalls.push({ at, slot: (at[PL_ROWS] + PL_ROWS) / 2, tier: CFG.PLINKO_BETS.indexOf(bet), bet, lane: plAim, x: plX * 2, t: lane * -.17, row: -1 });
  }
  plSave(); SFX.swap(); plRun();
}
function plLand(b) {
  plBalls.splice(plBalls.indexOf(b), 1);
  const m = plMult(b.slot, b.lane), won = m * b.bet, net = won - b.bet, $ = n => 'Ƶ' + Math.abs(n).toLocaleString();
  plSave();                               // off the board first, then paid
  bankEarn(won);
  plLit[b.slot] = 1;
  plFloat.push({ slot: b.slot, t: 0, up: net > 0, s: (net > 0 ? '+' : '\u2212') + $(net) });
  // what it paid against what it cost, never just what it paid
  // several together are counted together, so one good one cannot hide the rest
  const r = plRun3; r.n++; r.cost += b.bet; r.won += won;
  const sum = r.won - r.cost;
  if (r.n > 1) plSay(netSay(sum) + ' on ' + r.n + ' coins', $(r.won) + ' back.', sum > 0 ? 'up' : 'down');
  else plSay(m + '\u00d7 \u00b7 ' + (net > 0 ? '+' : '\u2212') + $(net), $(won) + ' back.', net > 0 ? 'up' : 'down');
  if (!plBalls.length && plNext !== null) { const x = plNext; setTimeout(() => { if (plNext === x && screenNow === 'plinko' && !plBalls.length) { plNext = null; plAimAt(x); plDrop(); } }, 420); }
  if (m >= 10) SFX.jackpot(); else if (net > 0) SFX.coins(1); else SFX.wear();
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
function plClose() { plNext = null; for (const b of plBalls.slice()) plLand(b); plFloat = []; plPeg = {}; }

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
  // where the next coin will fall, and one that is waiting its turn
  const gate = top - dy * .62, full = plBalls.length >= CFG.PLINKO_MAX;
  g.fillStyle = 'rgba(0,0,0,.20)'; g.fillRect(0, 0, W, gate);
  g.fillStyle = 'rgba(255,226,150,.20)'; roundRect(g, X(plAim * 2) - s / 2 + 2, -8, s - 4, gate + 6, 8); g.fill();
  for (let h = -PL_ROWS + 1; h < PL_ROWS; h += 2) {
    g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.arc(X(h), gate + 2, 4.2, 0, 7); g.fill();
    g.fillStyle = P.gold; g.beginPath(); g.arc(X(h), gate, 4, 0, 7); g.fill();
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
    const m = plMult(i, plAim), x = i * s, y = H - foot, win = m > 1, lit = plLit[i];
    g.fillStyle = win ? P.gold : '#10181a'; g.globalAlpha = win ? (Math.abs(i - 5 - plAim) > 5 ? .25 : .78 + lit * .22) : 1;
    roundRect(g, x + 1.5, y + 2 - lit * 3, s - 3, foot - 5, 6); g.fill(); g.globalAlpha = 1;
    if (lit) { g.strokeStyle = win ? '#fff' : '#9fb0b4'; g.lineWidth = 1 + lit * 2; roundRect(g, x + 1.5, y + 2 - lit * 3, s - 3, foot - 5, 6); g.stroke(); }
    g.fillStyle = win ? '#17120a' : '#dfe6e4';
    g.font = '800 18px ui-sans-serif,system-ui,sans-serif';
    if (m) { g.globalAlpha = Math.abs(i - 5 - plAim) > 5 ? .4 : 1; g.fillText(String(m).replace(/^0/, ''), x + s / 2, y + foot / 2 - lit * 3, s - 5); g.globalAlpha = 1; }
  }
  // the coins
  const key = [theme.symbols, R.toFixed(1), d].join();
  if (plSprite.key !== key) plSprite = { key, cv: [0, 1, 2].map(t => {
    const c = document.createElement('canvas'), q = R * 1.7; c.width = c.height = Math.ceil(q * 2 * d);
    const h = c.getContext('2d'); h.setTransform(d, 0, 0, d, q * d, q * d); pcoinPaint(h, t, R); return c;
  }) };
  const wait = Math.max(0, BANK.plbet ? CFG.PLINKO_BETS.indexOf(BANK.plbet) : 0), hang = plSprite.cv[wait];
  g.drawImage(hang, X(plX * 2) - hang.width / d / 2, 20 - hang.height / d / 2, hang.width / d, hang.height / d);
  if (plNext !== null) { g.globalAlpha = .5; g.drawImage(hang, X(plNext * 2) - hang.width / d / 2, 20 - hang.height / d / 2, hang.width / d, hang.height / d); g.globalAlpha = 1; }
  for (const b of plBalls) {
    const f = Math.min(PL_ROWS, b.t / PL_HOP - 1), row = Math.floor(f), u = f - row;
    let x, y;
    if (f < 0) { const q = Math.max(0, f + 1); if (f < -1) continue; x = X(b.x + (b.at[0] - b.x) * q); y = 20 + (top - R - 3 - 20) * q * q; }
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
  let p = { [lane * 2]: 1 };
  for (let i = 0; i < PL_ROWS; i++) {
    const q = {};
    for (const k in p) { const h = +k; for (const d of [-1, 1]) { const z = h + (h >= PL_ROWS ? -1 : h <= -PL_ROWS ? 1 : d); q[z] = (q[z] || 0) + p[k] / 2; } }
    p = q;
  }
  return Array.from({ length: PL_ROWS + 1 }, (_, i) => p[i * 2 - PL_ROWS] || 0);
}
function plSync() {
  const t = document.getElementById('pltable'), key = String(plAim);
  if (t.dataset.key !== key) { t.dataset.key = key; const O = plOdds(plAim), by = {}; O.forEach((o, i) => { const m = plMult(i, plAim); if (o) by[m] = (by[m] || 0) + o; });
    t.innerHTML = '<tr><td><b>From here</b></td><td class="m">Chance</td></tr>' + Object.keys(by).sort((a, b) => b - a).map(m => '<tr><td>' + m + '\u00d7</td><td class="m">' + (by[m] < .01 ? (by[m] * 100).toFixed(1) : Math.round(by[m] * 100)) + '%</td></tr>').join(''); }
  document.querySelectorAll('#plbets button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.v === BANK.plbet)));
  const three = document.getElementById('pl3');
  three.textContent = '3 coins \u00b7 Ƶ' + (BANK.plbet * 3).toLocaleString();
  three.setAttribute('aria-label', 'Drop three coins, Ƶ' + (BANK.plbet * 3).toLocaleString());
  const main = document.getElementById('plmain');
  main.textContent = 'DROP \u00b7 Ƶ' + BANK.plbet.toLocaleString();
  main.setAttribute('aria-label', main.textContent + ', gap ' + (plAim + 6) + ' of 11. Left and right arrows choose a gap.');
}
function plOpen() {
  const row = document.getElementById('plbets'), $ = n => 'Ƶ' + n.toLocaleString();
  if (!row.childElementCount) {
    row.innerHTML = CFG.PLINKO_BETS.map(n => '<button data-v="' + n + '"><canvas width="88" height="88"></canvas><b>' + $(n) + '</b></button>').join('');
    row.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { BANK.plbet = +b.dataset.v; bankSave(); SFX.swap(); plSync(); }));
    document.getElementById('plmain').addEventListener('click', () => plDrop());
    document.getElementById('pl3').addEventListener('click', () => plDrop(true));
    // a tap on the board drops from there
    document.getElementById('plcv').addEventListener('click', e => { const r = e.currentTarget.getBoundingClientRect(); initAudio(); plTap(((e.clientX - r.left) / r.width - .5) * (PL_ROWS + 1)); });
    window.addEventListener('keydown', e => {
      if (screenNow !== 'plinko' || e.ctrlKey || e.metaKey || e.altKey || (e.target && e.target.tagName === 'INPUT')) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); plAimAt(plAim + (e.key === 'ArrowLeft' ? -1 : 1)); }
    });
    document.getElementById('plrtp').textContent = 'Returns ' + CFG.PLINKO_RETURN + '% over time, wherever you drop.';
  }
  row.querySelectorAll('canvas').forEach((c, t) => {
    const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 88, 88); g.setTransform(2, 0, 0, 2, 44, 44); pcoinPaint(g, t, 15);
  });
  plSync(); plRender();
}
