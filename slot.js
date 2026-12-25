"use strict";

/* ============================ the slot machine ============================ */
/* Five reels of three, and wins tumble. A symbol pays when it stands on three
   or more reels in a row from the left, anywhere on each. What paid drops out,
   new symbols fall in, and each further win on the same spin pays more: x1, x2,
   x3. Three bombs start free spins, which begin at x3 and climb without end.

   Two promises, both tested:
     - every square is its own fair draw from one bag, the same bag for every
       reel. No reel is loaded and no near miss is staged.
     - nothing pays less than the bet. The three-reel this replaced lit up on
       52% of spins and came out ahead on 15; here a win is never a loss.

   A spin is settled when the button is pressed. slotPlay(seed) works out all of
   it, free spins included, from one number; the rest of this file is the show. */
const SLOT_BAR = 6, SLOT_SEVEN = 7, SLOT_BOMB = 8;
const SLOT_SPEC = { 6: 'bar1', 7: 'seven', 8: 'bomb' };
const slotSymName = i => i === SLOT_BAR ? 'BAR' : i === SLOT_SEVEN ? 'Seven' : i === SLOT_BOMB ? 'Bomb' : symName(i);
function drawSlotSym(g, i, cx, cy, u, at) {
  if (SLOT_SPEC[i]) drawSpecial(g, SLOT_SPEC[i], cx, cy, u, at);
  else stampSymbol(g, i, cx, cy, u);
}

/* ---------- the rules ---------- */
const SLOT_BAG = (() => { const b = []; CFG.SLOT_BAG.forEach((n, i) => { for (let k = 0; k < n; k++) b.push(i); }); return b; })();
// mulberry32: the whole spin from one number, so a spin cut short can be paid
function slotRng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// grid[reel][row], rows from the top. Each symbol pays once however many of it show.
function slotWins(grid) {
  const out = [];
  for (const q of new Set(grid[0])) {
    if (q === SLOT_BOMB) continue;
    let len = 1;
    while (len < 5 && grid[len].indexOf(q) >= 0) len++;
    if (len >= 3) out.push({ q, len, pay: CFG.SLOT_PAYS[q][len - 3] });
  }
  return out.sort((a, b) => b.pay - a.pay);
}
// what is left falls, and the gaps fill from above. from[r][k] is how many rows
// the piece now at r,k has to fall to get there.
function slotTumble(grid, wins, draw) {
  const next = [], from = [];
  for (let r = 0; r < 5; r++) {
    const gone = k => wins.some(w => w.len > r && w.q === grid[r][k]), keep = [];
    for (let k = 2; k >= 0; k--) if (!gone(k)) keep.push(k);
    const lost = 3 - keep.length; next[r] = []; from[r] = [];
    for (let k = 2, i = 0; k >= 0; k--, i++) {
      if (i < keep.length) { next[r][k] = grid[r][keep[i]]; from[r][k] = k - keep[i]; }
      else { next[r][k] = draw(); from[r][k] = lost; }
    }
  }
  return { next, from };
}
function slotTurn(draw, mult, cap) {
  const grid = []; for (let r = 0; r < 5; r++) { grid[r] = []; for (let k = 0; k < 3; k++) grid[r][k] = draw(); }
  const T = { grid, steps: [], pay: 0 };
  let g = grid;
  for (;;) {
    const wins = slotWins(g);
    if (!wins.length) break;
    const pay = wins.reduce((a, w) => a + w.pay, 0) * mult, f = slotTumble(g, wins, draw);
    T.steps.push({ wins, mult, pay, next: f.next, from: f.from });
    T.pay += pay; g = f.next;
    if (mult < cap) mult++;
  }
  T.end = g; T.mult = mult;
  T.bombs = g.reduce((n, c) => n + c.filter(q => q === SLOT_BOMB).length, 0);
  return T;
}
// { turns: [the paid spin, then the free ones], free, pay } -- pay in bets
function slotPlay(seed) {
  const rng = slotRng(seed), draw = () => SLOT_BAG[Math.floor(rng() * SLOT_BAG.length)];
  const base = slotTurn(draw, 1, CFG.SLOT_LADDER), P = { turns: [base], free: 0, topUp: 0, pay: base.pay };
  if (base.bombs >= 3) {
    let left = CFG.SLOT_FREE, mult = CFG.SLOT_FREE_FROM, won = 0;
    while (left-- > 0) {
      const t = slotTurn(draw, mult, Infinity);
      P.turns.push(t); mult = t.mult; won += t.pay;
      if (t.bombs >= 3) left += CFG.SLOT_FREE_MORE;
    }
    P.topUp = Math.max(0, CFG.SLOT_FREE_MIN - won);
    P.free = won + P.topUp; P.pay += P.free;
  }
  return P;
}

/* ---------- a spin, as shown ---------- */
let slot = null;                 // the spin in flight, or null
let slotRest = [[0, 1, 2], [3, 6, 4], [5, 7, 0], [1, 6, 3], [2, 4, 5]];   // what stands on the reels
let slotFlashT = null;           // the timer that lets a flashed figure settle
const slotMoney = v => 'Ƶ' + Math.round(v).toLocaleString();

/* The result flash. It is deliberately NOT the headline: the headline stays the
   signed net. Red is the bet going out, plain ink is money coming back while the
   spin is still running, green is only ever a real profit. */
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
// the detail line alone, leaving whatever the headline is flashing untouched
function slotSayDetail(detail) { document.getElementById('slotdet').textContent = detail; }
function slotSay(head, detail, cls) {
  if (slotFlashT) { clearTimeout(slotFlashT); slotFlashT = null; }
  const n = document.getElementById('slotnet');
  n.className = cls || '';
  n.textContent = head;
  slotSayDetail(detail);
  document.getElementById('slotres').classList.remove('win', 'loss');
}

function slotSpinStart() {
  if (slot) return;
  initAudio();
  houseStake(CFG.SLOT_STAKES[0]);
  const stake = BANK.stake;
  if (!bankSpend(stake)) {
    slotSay('Wallet is short.', 'Pick a smaller bet.', null);
    return;
  }
  const seed = Math.floor(Math.random() * 4294967296);
  slot = { seed, stake, play: slotPlay(seed), n: 0, step: 0, won: 0, t: 0, phase: '', tickT: 0, grid: slotRest };
  cabSave();                       // the bet is gone; the spin is decided
  document.getElementById('spinbtn').disabled = true;
  document.getElementById('slotres').classList.remove('win', 'loss');
  slotFlash('\u2212' + slotMoney(stake), 'red');   // it leaves the moment the button is pressed
  slotSayDetail('Spinning.');
  slotReels();
  slotSyncCtl();
}

const slotFreeCount = () => {      // the free spin on now, and how many there are so far
  let of = CFG.SLOT_FREE;
  for (let i = 1; i < slot.n; i++) if (slot.play.turns[i].bombs >= 3) of += CFG.SLOT_FREE_MORE;
  return [slot.n, of];
};
function slotPhase(p) { slot.phase = p; slot.t = 0; }
/* Send the reels round. How far each has to travel is worked out here, so it
   comes down onto its own three squares and never has to be hurried into place.
   With two bombs already down the reels still to come run on longer. Every one
   of them really can hold the third: the suspense is the spin's own. */
function slotReels() {
  const turn = slot.play.turns[slot.n], base = slot.n ? CFG.SLOT_FREE_STOPS : CFG.SLOT_REEL_STOPS;
  let bombs = 0, more = 0; slot.wait = -1; slot.step = 0;
  slot.old = slot.grid; slot.grid = turn.grid;
  slot.reels = turn.grid.map((col, r) => {
    if (bombs >= 2) { more += CFG.SLOT_ANTIC_MS; if (slot.wait < 0) slot.wait = r; }
    bombs += col.filter(q => q === SLOT_BOMB).length;
    const T = base[r] + more;
    return { T, D: Math.max(6, Math.round(T / 1000 * CFG.SLOT_REEL_SPEED)), done: false };
  });
  slotPhase('reel'); slotLadder();
}
// squares still to fall at time t: a steady run, then an even slowing to nothing
function slotLeft(rc, t) {
  const x = Math.min(1, t / rc.T), a = .7, s = 2 / (1 + a);
  if (x <= a) return rc.D * (1 - s * x);
  const v = (x - a) / (1 - a);
  return rc.D * (1 - s * a - s * (1 - a) * (v - v * v / 2));
}
const slotWinText = st => st.wins.map(w => slotSymName(w.q) + ' on ' + w.len + (st.wins.length === 1 ? ' reels' : '')).join(', ') +
  ' \u00b7 ' + slotMoney(st.wins.reduce((a, w) => a + w.pay, 0) * slot.stake) + (st.mult > 1 ? ' \u00d7 ' + st.mult : '');

function slotStep(dt) {
  if (!slot) return;
  slot.t += dt;
  const turn = slot.play.turns[slot.n], free = slot.n > 0;
  if (slot.phase === 'reel') {
    slot.tickT += dt;
    if (slot.tickT > 85) { slot.tickT = 0; SFX.tick(); }
    slot.reels.forEach((rc, r) => {
      if (rc.done || slot.t < rc.T) return;
      rc.done = true; SFX.reelStop(r);
      if (slot.wait === r + 1) { SFX.lastReel(); slotSayDetail('Two bombs! One more\u2026'); }
    });
    if (slot.reels.every(rc => rc.done)) slotNext();
  } else if (slot.phase === 'win' && slot.t >= (free ? CFG.SLOT_WIN_FREE_MS : CFG.SLOT_WIN_MS)) {
    const st = turn.steps[slot.step];
    slot.grid = st.next; slot.from = st.from; slot.step++;
    slotPhase('fall'); slotLadder();
  } else if (slot.phase === 'fall' && slot.t >= CFG.SLOT_FALL_MS) { SFX.reelStop(2); slotNext(); }
  else if (slot.phase === 'bombs' && slot.t >= CFG.SLOT_BOMB_MS || slot.phase === 'rest' && slot.t >= CFG.SLOT_REST_MS) {
    if (slot.n + 1 < slot.play.turns.length) { slot.n++; slotReels(); } else slotSettle();
  }
}
// the reels are still: is there a win, a set of bombs, another free spin?
function slotNext() {
  const turn = slot.play.turns[slot.n], st = turn.steps[slot.step];
  if (st) {
    slot.won += st.pay;
    slotFlash(slotMoney(slot.won * slot.stake), 'neutral');
    slotSayDetail(slotWinText(st));
    SFX.clear(slot.step + (slot.n ? 2 : 0)); if (st.pay >= 5) SFX.coins(2);
    slotPhase('win'); slotLadder();
  } else if (turn.bombs >= 3) {
    slotFlash(slot.n ? '+' + CFG.SLOT_FREE_MORE + ' free spins' : CFG.SLOT_FREE + ' free spins', 'neutral');
    slotSayDetail(slot.n ? 'Three more bombs.' : 'Starting at \u00d7' + CFG.SLOT_FREE_FROM + '.');
    SFX.seven(); slotPhase('bombs'); slotLadder();
  } else if (slot.play.free || slot.n) slotPhase('rest');
  else slotSettle();
}

/* The one place a spin is reported and paid. Money in is money out plus or minus
   the signed net, whatever was flashed on the way: an even spin is called even
   and gets neither the green nor the sound. */
function slotSettle() {
  const P = slot.play, stake = slot.stake, win = Math.round(P.pay * stake), net = win - stake;
  slotRest = P.turns[P.turns.length - 1].end;
  const box = document.getElementById('slotres'), free = !P.free ? '' :
    P.topUp ? '. Free spins, made up to ' + CFG.SLOT_FREE_MIN + ' bets' : '. Free spins: ' + slotMoney(P.free * stake);
  slot = null;                     // before the money moves, so nothing can pay it twice
  if (win > 0) bankEarn(win);
  cabSave();
  let head, cls;
  box.classList.remove('win', 'loss');
  if (!win) {
    head = '\u2212' + slotMoney(stake); cls = 'down'; box.classList.add('loss');
    slotSayDetail('No match.'); SFX.tick(); slotFlash(head, 'red', { head, cls });
  } else if (!net) {
    head = 'Even'; cls = '';
    slotSayDetail(slotMoney(win) + ' back.'); slotFlash(head, 'neutral', { head, cls });
  } else {
    head = '+' + slotMoney(net); cls = 'up'; box.classList.add('win');
    slotSayDetail((win / stake) + '\u00d7' + free);
    if (win >= stake * 20) SFX.jackpot(); else if (win >= stake * 4) SFX.seven(); else SFX.made('bar2');
    slotFlash(head, 'green', { head, cls });
  }
  document.getElementById('spinbtn').disabled = false;
  slotSyncCtl(); slotLadder();
}

/* ---------- the picture ---------- */
let slotCell = 72, slotGap = 4, slotW = 0, slotH = 0;
const dpr2 = () => Math.min(window.devicePixelRatio || 1, 3);
function slotLayout() {
  const avail = Math.min(620, Math.max(260, document.getElementById('app').clientWidth - 18));
  // and never so tall that the bets fall under the button on a short phone
  const tall = Math.floor((document.getElementById('slotScreen').clientHeight - 350) / 3);
  slotCell = Math.max(48, Math.min(Math.max(66, tall), Math.floor((avail - slotGap * 6) / 5)));
  slotW = slotCell * 5 + slotGap * 6;
  slotH = slotCell * 3 + slotGap * 2;
  const cvs = document.getElementById('slotcv'), d = dpr2();
  cvs.width = slotW * d; cvs.height = slotH * d;
  cvs.style.width = slotW + 'px'; cvs.style.height = slotH + 'px';
  cvs.getContext('2d').setTransform(d, 0, 0, d, 0, 0);
  redrawAll(); slotLadder();
}
const slotReelX = r => slotGap + r * (slotCell + slotGap);

/* What blurs past while the reels turn: fifteen symbols painted once, tall, and
   slid. One copy a reel. It is the count of copies that costs, not their size,
   and it is kept inside the 4,096 pixels some phones stop at. */
let slotStrip = { key: '' };
const SLOT_BLUR = [0, 4, 6, 2, 5, 1, 7, 3, 0, 6, 4, 1, 5, 2, 3];
function slotStripArt() {
  const q = Math.min(dpr2(), 4096 / (slotCell * 18)), key = [theme.symbols, theme.palette, slotCell, q].join();
  if (slotStrip.key === key) return slotStrip;
  const c = document.createElement('canvas');
  c.width = Math.round(slotCell * q); c.height = Math.floor(slotCell * 18 * q);
  const g = c.getContext('2d'); g.setTransform(q, 0, 0, q, 0, 0);
  for (let i = 0; i < 18; i++) {
    const s = SLOT_BLUR[i % 15], y = slotCell * (i + .5);
    if (SLOT_SPEC[s]) drawSpecial(g, SLOT_SPEC[s], slotCell / 2, y, slotCell * .9, 0); else drawSymbol(g, s, slotCell / 2, y, slotCell * .9);
  }
  return (slotStrip = { key, cv: c, q });
}
/* The machine standing still, without BAR, 7 and the bomb, which glow and are
   drawn over it. The size of the screen exactly, so a copy is as sharp. */
let slotRestC = { key: '' };
function slotRestArt() {
  const d = dpr2(), key = [theme.symbols, theme.palette, slotCell, d, slotRest].join();
  if (slotRestC.key === key) return slotRestC.cv;
  const c = document.createElement('canvas'); c.width = slotW * d; c.height = slotH * d;
  const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
  slotRest.forEach((col, r) => col.forEach((q, k) => { if (!SLOT_SPEC[q]) drawSlotSym(g, q, slotReelX(r) + slotCell / 2, slotGap + (k + .5) * slotCell, slotCell * .9); }));
  slotRestC = { key, cv: c };
  return c;
}

function slotRender() {
  const g = document.getElementById('slotcv').getContext('2d'), C = slotCell;
  g.clearRect(0, 0, slotW, slotH);
  const bg = g.createLinearGradient(0, 0, 0, slotH);
  bg.addColorStop(0, pal().table); bg.addColorStop(1, pal().table2);
  g.fillStyle = bg; g.fillRect(0, 0, slotW, slotH);
  g.fillStyle = 'rgba(0,0,0,.26)';
  for (let r = 0; r < 5; r++) g.fillRect(slotReelX(r), slotGap, C, C * 3);
  const put = (q, r, y, sc) => {
    const x = slotReelX(r) + C / 2, at = slotGap + (y + .5) * C;
    if (sc === undefined || sc === 1) { drawSlotSym(g, q, x, at, C * .9); return; }
    g.save(); g.translate(x, at); g.scale(sc, sc); drawSlotSym(g, q, 0, 0, C * .9); g.restore();
  };

  if (!slot) {
    g.drawImage(slotRestArt(), 0, 0, slotW, slotH);
    slotRest.forEach((col, r) => col.forEach((q, k) => { if (SLOT_SPEC[q]) put(q, r, k); }));
  } else {
    g.save(); g.beginPath(); g.rect(0, slotGap, slotW, C * 3); g.clip();
    const turn = slot.play.turns[slot.n], G = slot.grid;
    if (slot.phase === 'reel') {
      const S = slotStripArt();
      slot.reels.forEach((rc, r) => {
        const d = rc.done ? 0 : slotLeft(rc, slot.t);
        // from the top: the squares it will stop on, the blur, the squares it left
        const a = Math.max(0, 3 - d), b = Math.min(3, rc.D - d);
        if (b > a) {
          const top = (a + d + r * 4) % 15;
          g.drawImage(S.cv, 0, top * C * S.q, S.cv.width, (b - a) * C * S.q, slotReelX(r), slotGap + a * C, C, (b - a) * C);
        }
        for (let k = 0; k < 3; k++) {
          if (k - d > -1) put(G[r][k], r, k - d);
          if (rc.D - d + k < 3) put(slot.old[r][k], r, rc.D - d + k);
        }
      });
    } else if (slot.phase === 'fall') {
      // down under its own weight, and one small bounce
      const u = Math.min(1, slot.t / CFG.SLOT_FALL_MS), e = u < .8 ? (u / .8) * (u / .8) : 1 - .05 * Math.sin((u - .8) / .2 * Math.PI);
      G.forEach((col, r) => col.forEach((q, k) => put(q, r, k - slot.from[r][k] * (1 - e))));
    } else {
      const st = slot.phase === 'win' ? turn.steps[slot.step] : null;
      const long = slot.n ? CFG.SLOT_WIN_FREE_MS : CFG.SLOT_WIN_MS, off = Math.max(0, (slot.t - long + 200) / 200);
      const lit = (q, r) => st ? st.wins.some(w => w.q === q && w.len > r) : slot.phase === 'bombs' && q === SLOT_BOMB;
      const any = st || slot.phase === 'bombs', pulse = .5 + .5 * Math.sin(slot.t / 130);
      G.forEach((col, r) => col.forEach((q, k) => {
        const on = lit(q, r);
        if (on) {
          g.globalAlpha = 1 - off * .9;
          const x = slotReelX(r) + 2, y = slotGap + k * C + 2, s = C - 4;
          g.fillStyle = 'rgba(255,214,110,' + (.16 + pulse * .16).toFixed(3) + ')'; g.strokeStyle = '#ffd766'; g.lineWidth = 3;
          g.beginPath(); if (g.roundRect) g.roundRect(x, y, s, s, 9); else g.rect(x, y, s, s); g.fill(); g.stroke();
        }
        g.globalAlpha = any && !on ? .42 : 1;
        put(q, r, k, on && st ? 1 - off * .75 : 1);
      }));
      // a line through what paid, reel to reel, drawing itself from the left
      if (st) for (const w of st.wins) {
        const at = (r, k) => [slotReelX(r) + C / 2, slotGap + k * C + C / 2], go = Math.min(1, slot.t / 420) * (w.len - 1);
        const p = new Path2D();
        for (let r = 0; r + 1 < w.len && r < go; r++) G[r].forEach((q, k) => { if (q === w.q) G[r + 1].forEach((z, j) => { if (z !== w.q) return; const [x0, y0] = at(r, k), [x1, y1] = at(r + 1, j), u = Math.min(1, go - r); p.moveTo(x0, y0); p.lineTo(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u); }); });
        g.globalAlpha = 1 - off; g.lineCap = 'round'; g.strokeStyle = 'rgba(60,30,0,.75)'; g.lineWidth = 9; g.stroke(p); g.strokeStyle = '#ffe27a'; g.lineWidth = 5; g.stroke(p);
      }
      g.globalAlpha = 1;
    }
    g.restore();
  }
  g.strokeStyle = 'rgba(232,191,90,.34)'; g.lineWidth = 1.5;
  for (let r = 0; r < 5; r++) g.strokeRect(slotReelX(r), slotGap, C, C * 3);
}

/* ---------- the ladder and the panel ---------- */
let slotLadderKey = '';
function slotLadder() {
  const el = document.getElementById('slotladder');
  if (!el) return;
  document.getElementById('slotcv').classList.toggle('free', !!slot && (slot.n > 0 || slot.phase === 'bombs'));
  let left = slot && slot.step ? 'Next win pays' : 'Each win pays', chips;
  if (slot && slot.n) {
    const [i, of] = slotFreeCount(), steps = slot.play.turns[slot.n].steps, done = steps.length === slot.step;
    left = 'Free spin ' + i + ' of ' + of;
    chips = [[done ? slot.play.turns[slot.n].mult : steps[slot.step].mult, true]];
  } else {
    const at = slot ? Math.min(CFG.SLOT_LADDER, slot.step + 1) : 1;
    chips = []; for (let m = 1; m <= CFG.SLOT_LADDER; m++) chips.push([m, m === at]);
  }
  const key = left + chips.join();
  if (key === slotLadderKey) return;
  slotLadderKey = key;
  el.innerHTML = '<span></span>' + chips.map(c => '<b' + (c[1] ? ' class="on"' : '') + '>\u00d7' + c[0] + '</b>').join('');
  el.firstChild.textContent = left;
}

function slotSyncCtl() {
  document.querySelectorAll('[data-stake]').forEach(b =>
    b.setAttribute('aria-pressed', String(+b.dataset.stake === BANK.stake)));
  document.getElementById('spinbtn').textContent = slot ? 'SPINNING\u2026' : 'SPIN \u00b7 Ƶ' + BANK.stake.toLocaleString();
}

function slotBuildPaytable() {
  const t = document.getElementById('paytable'), C = CFG;
  // the dearest first; the six that share a price keep the board's order
  const order = C.SLOT_PAYS.map((p, i) => i).sort((a, b) => C.SLOT_PAYS[b][2] - C.SLOT_PAYS[a][2] || C.SLOT_PAYS[b][0] - C.SLOT_PAYS[a][0] || a - b);
  const pic = i => '<td style="width:44px"><canvas data-pt="' + i + '" width="80" height="80" style="width:40px;height:40px" aria-hidden="true"></canvas></td>';
  t.innerHTML = '<tr><td colspan="2"><b>Reels in a row</b></td><td class="m">3</td><td class="m">4</td><td class="m">5</td></tr>' +
    order.map(i => '<tr>' + pic(i) + '<td>' + slotSymName(i) + '</td>' + C.SLOT_PAYS[i].map(p => '<td class="m">' + p + '\u00d7</td>').join('') + '</tr>').join('') +
    '<tr>' + pic(SLOT_BOMB) + '<td colspan="4">Three bombs anywhere: ' + C.SLOT_FREE + ' free spins</td></tr>';
  t.querySelectorAll('[data-pt]').forEach(c => { const g = c.getContext('2d'); g.scale(2, 2); drawSlotSym(g, +c.dataset.pt, 20, 20, 36); });
  document.getElementById('slotrtp').textContent = 'Returns ' + C.SLOT_RTP + '% over time. ' + C.SLOT_ANY + '% of spins pay something and ' +
    C.SLOT_AHEAD + '% come out ahead. Nothing here pays less than the bet.';
  document.getElementById('slotfree').textContent = 'Free spins come about once in ' + C.SLOT_FREE_IN + ' spins. They start at \u00d7' + C.SLOT_FREE_FROM +
    ', every win raises it by one, and it never drops back. Three more bombs add ' + C.SLOT_FREE_MORE + '. Together they pay ' + C.SLOT_FREE_MIN + ' bets at the very least.';
  const n = C.SLOT_BAG;
  document.getElementById('slotbag').textContent = 'Every square is its own draw from one bag of ' + SLOT_BAG.length + ': ' + n[0] + ' of each of the six symbols, ' +
    n[SLOT_BAR] + ' BAR, ' + n[SLOT_SEVEN] + ' sevens and ' + n[SLOT_BOMB] + ' bombs. The bag is the same for every reel, and nothing about it changes with your bet or your luck.';
}
