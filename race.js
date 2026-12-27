"use strict";

/* ============================ the races ============================
   Six runners, one winner, one bet. The six prices are the same in every race
   and are shuffled among the lanes, and each runner's chance is .96 over its
   price, so all six give back exactly the same: a long shot is a bigger, rarer
   win and never a worse bet.

   Who wins is drawn when the race starts. The running is drawn from the
   finishing order afterwards, by dice that do not know which one was backed,
   so a close finish is only ever a close finish. */
const RC_KEY = () => SAVE_KEY + '.race';
const RC_SILK = [['#d2303c', '#fff'], ['#2f6fd6', '#fff'], ['#f3efe4', '#17120a'], ['#187a42', '#fff'], ['#f2b92c', '#17120a'], ['#8a4bd0', '#fff']];
const RC_NAMES = ['Lucky Penny', 'Second Cup', 'Slow Sunday', 'Biscuit', 'Gravy Train', 'Porch Light', 'Old Slippers', 'Sweet Tea',
  'Card Table', 'Rain Check', 'Nap Time', 'Loose Change', 'Snow Day', 'Corner Booth', 'Hot Cocoa', 'Fuzzy Socks', 'Moonpie', 'Front Porch',
  'Good Gravy', 'Extra Butter', 'Early Bird', 'Jukebox', 'Pot Roast', 'Wool Blanket', 'Crossword', 'Paper Route', 'Tater Tot', 'Peach Pie'];
const RC_PLACE = ['1st', '2nd', '3rd', '4th', '5th', '6th'];
let rc = null;            // { names, pays, pick, bet, phase: card | run | done, order }
let rcRun = null;         // the running: { t, end: [seconds], w: [wobbles] }, never saved
let rcRaf = 0, rcLast = 0, rcTick = 0, rcSprite = { key: '' };

const rcRacer = () => RACERS[theme.symbols] || HORSE_RACER;
const rcWord = () => rcRacer().word || SYMBOLSETS[theme.symbols].names[rcRacer().i];
const rcChance = p => 1 / p / (rc && rc.pays.indexOf(p) >= 0 ? rc.pays : CFG.RACE_PAYS).reduce((a, q) => a + 1 / q, 0);
function rcSave() { if (lv && lv.cab === 'race') return; try { if (rc) localStorage.setItem(RC_KEY(), JSON.stringify(rc)); } catch (e) { /* ignore */ } }
function rcShuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function rcCard() {
  rcRun = null;
  rc = { names: rcShuffle(RC_NAMES).slice(0, 6), pays: rcShuffle(CFG.RACE_PAYS), pick: -1, bet: 0, phase: 'card', order: null };
  rcSave();
}
function rcLoad() {
  let o = null;
  try { o = JSON.parse(localStorage.getItem(RC_KEY()) || 'null'); } catch (e) { return; }
  const perm = (a, b) => Array.isArray(a) && a.length === 6 && a.slice().sort((x, y) => x - y).join() === b.join();
  // a race that was bet on before the prices went up on 26 December 2026 still pays the price it was bet at
  if (!o || !(perm(o.pays, CFG.RACE_PAYS) || (o.phase !== 'card' && perm(o.pays, [3, 4, 5, 8, 12, 20]))) || !Array.isArray(o.names) || o.names.length !== 6 || !o.names.every(n => RC_NAMES.indexOf(n) >= 0)) return;
  if (['card', 'run', 'done'].indexOf(o.phase) < 0 || !(o.pick >= -1 && o.pick < 6 && o.pick % 1 === 0)) return;
  if (o.phase !== 'card' && (!perm(o.order, [0, 1, 2, 3, 4, 5]) || CFG.SLOT_STAKES.indexOf(o.bet) < 0 || o.pick < 0)) return;
  rc = o;
  if (rc.phase === 'run') rcSettle();
}
// Drawn one place at a time, each by its chance among those still running.
function rcOrder(pays) {
  const left = [0, 1, 2, 3, 4, 5], out = [];
  while (left.length) {
    let r = Math.random() * left.reduce((a, i) => a + 1 / pays[i], 0), k = 0;
    while (k < left.length - 1 && (r -= 1 / pays[left[k]]) >= 0) k++;
    out.push(left.splice(k, 1)[0]);
  }
  return out;
}
function rcPick(i) {
  if (!rc || rc.phase !== 'card' || (lcOn('race') && lcIn())) return;
  initAudio(); rc.pick = i; SFX.tick(); rcSave(); rcSync();
}
function rcMain() {
  initAudio();
  if (!rc || rc.phase === 'run') return;
  if (lcOn('race')) { lcMain(); return; }
  if (rc.phase === 'done') { rcCard(); SFX.swap(); rcSync(); return; }
  if (rc.pick < 0) { rcSay('Pick a racer first.', 'Tap a number or a lane.'); return; }
  const bet = BANK.rcbet;
  houseStake(CFG.SLOT_STAKES[0]);
  if (!bankSpend(bet)) { rcSay('Ƶ' + bet.toLocaleString() + ' is more than you have.', 'Pick a smaller bet.'); return; }
  potBet(bet);
  rc.bet = bet; rc.order = rcOrder(rc.pays); rc.phase = 'run';
  rcSave();
  let at = 6 + Math.random() * .6;
  const end = [];
  for (const i of rc.order) { end[i] = at; at += .09 + Math.random() * .42; }
  // each one surges and flags in its own way, but never runs backwards
  rcRun = { t: 0, end, w: end.map(() => { const a = [0, 1, 2, 3].map(() => Math.random() * 2 - 1), m = a.reduce((x, y) => x + Math.abs(y), 0) || 1; return a.map(v => v / m * .72); }) };
  SFX.level(); rcSync(); rcGo();
}
function rcSettle() {
  if (!rc || rc.phase !== 'run') return;
  rc.phase = 'done';
  const w = rc.order[0], hit = w === rc.pick, won = hit ? rc.pays[w] * rc.bet : 0;
  rcSave();
  if (won && !(lv && lv.cab === 'race')) bankEarn(won);
  if (rc.pick < 0) SFX.tick(); else if (!hit) SFX.wear(); else if (rc.pays[w] >= 12) SFX.jackpot(); else if (rc.pays[w] >= 5) SFX.seven(); else SFX.coins(2);
  rcSync();
}
// where runner i is, 0 at the start and 1 on the line
function rcAt(i) {
  if (!rcRun) return rc.phase === 'done' ? 1 : 0;
  const u = rcRun.t / rcRun.end[i];
  if (u >= 1) return 1 + .055 * (1 - Math.exp(-(u - 1) * 14));      // pulls up just past it
  return u + rcRun.w[i].reduce((a, v, k) => a + v * Math.sin((k + 1) * Math.PI * u) / ((k + 1) * Math.PI), 0);
}
function rcGo() {
  if (rcRaf || screenNow !== 'race') return;
  rcLast = performance.now();
  const go = now => {
    rcRaf = 0;
    if (screenNow !== 'race' || !rcRun) return;
    const dt = Math.min(.05, Math.max(0, (now - rcLast) / 1000)); rcLast = now;
    rcRun.t += dt;
    rcTick += dt;
    if (rc.phase === 'run') {
      if (rcTick > .13) { rcTick = 0; SFX.tick(); }
      if (rcRun.t >= rcRun.end[rc.order[0]]) rcSettle();
    }
    rcRender();
    if (rcRun.t < rcRun.end[rc.order[5]] + .6) rcRaf = requestAnimationFrame(go);
  };
  rcRaf = requestAnimationFrame(go);
}
// Leaving settles it: the result was drawn when it started.
function rcClose() { if (lv && lv.cab === 'race') return; if (rc && rc.phase === 'run') rcSettle(); rcRun = null; }

/* ---------- the screen ---------- */
function rcSay(head, detail, cls) {
  const n = document.getElementById('rcnet');
  n.textContent = head; n.className = cls || '';
  document.getElementById('rcdet').textContent = detail || '';
}
function rcSync() {
  const $ = n => 'Ƶ' + Math.abs(n).toLocaleString();
  if (rc.phase === 'card') rcSay(rcWord() + ' race', rc.pick < 0 ? 'Pick a racer.' : rc.names[rc.pick] + ' to win.');
  else if (rc.phase === 'run') rcSay('And they\u2019re off!', $(rc.bet) + ' on number ' + (rc.pick + 1) + ', ' + rc.names[rc.pick] + '.');
  else {
    const w = rc.order[0], hit = w === rc.pick;
    if (rc.pick < 0) rcSay(rc.names[w] + ' wins', ''); else if (hit) rcSay(rc.names[w] + ' wins! \u00b7 ' + wonSay(rc.pays[w] * rc.bet), $(rc.bet) + ' bet.', 'up');
    else rcSay(rc.names[w] + ' wins', rc.names[rc.pick] + ' came ' + RC_PLACE[rc.order.indexOf(rc.pick)] + '.');
  }
  [...document.getElementById('rcpicks').children].forEach((b, i) => {
    b.disabled = rc.phase !== 'card';
    b.setAttribute('aria-pressed', String(i === rc.pick));
    b.setAttribute('aria-label', 'Number ' + (i + 1) + ', ' + rc.names[i] + ', pays ' + rc.pays[i] + ' times the bet, ' + Math.round(rcChance(rc.pays[i]) * 100) + '% chance');
    b.querySelector('b').textContent = rc.pays[i] + '\u00d7';
    b.querySelector('small').textContent = Math.round(rcChance(rc.pays[i]) * 100) + '%';
  });
  document.querySelectorAll('#rcbets button').forEach(b => {
    b.disabled = rc.phase === 'run'; b.setAttribute('aria-pressed', String(+b.dataset.v === BANK.rcbet));
  });
  const m = document.getElementById('rcmain');
  m.disabled = rc.phase === 'run' || (rc.phase === 'card' && rc.pick < 0);
  m.textContent = rc.phase === 'done' ? 'NEXT RACE' : rc.phase === 'run' ? 'RACING' : rc.pick < 0 ? 'PICK A RACER' : 'RACE \u00b7 Ƶ' + BANK.rcbet.toLocaleString();
  rcRender(); lcDock();
}
function rcRender() {
  const cv = document.getElementById('rccv'), W = cv.clientWidth, H = cv.clientHeight;
  if (!W || !H || !rc) return;
  const d = dpr2(), g = cv.getContext('2d'), P = pal(), R = rcRacer(), lane = H / 6, u = Math.min(46, lane * .92), plate = 28;
  if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
  g.setTransform(d, 0, 0, d, 0, 0);
  houseCrowd();
  const x0 = plate + u * .55, x1 = W - u * 1.04, done = rc.phase === 'done';
  g.textBaseline = 'middle';
  for (let i = 0; i < 6; i++) {
    const y = i * lane, mine = i === rc.pick, won = done && rc.order[0] === i;
    g.fillStyle = i % 2 ? P.table2 : P.table; g.fillRect(0, y, W, lane);
    if (mine || won) { g.fillStyle = won ? 'rgba(255,214,90,.24)' : 'rgba(255,255,255,.10)'; g.fillRect(plate, y, W - plate, lane); }
    // the name is painted on the track, under the runners
    g.font = '700 18px ui-sans-serif,system-ui,sans-serif'; g.textAlign = 'center';
    g.fillStyle = P.ink; g.globalAlpha = won || mine ? .85 : .5;
    g.fillText(rc.names[i], plate + (W - plate - 14) / 2, y + lane / 2 + 1); g.globalAlpha = 1;
    g.fillStyle = RC_SILK[i][0]; g.fillRect(0, y, plate, lane);
    g.fillStyle = RC_SILK[i][1]; g.font = '800 20px ui-sans-serif,system-ui,sans-serif'; g.fillText(String(i + 1), plate / 2, y + lane / 2 + 1);
    if (i) { g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(plate, y - .5, W - plate, 1); }
  }
  // the line, on the runners' noses
  const lx = x1 + u * .48, q = 6;
  for (let k = 0; k * q < H; k++) for (let c = 0; c < 2; c++) { g.fillStyle = (k + c) % 2 ? '#11161a' : '#f4f1e8'; g.fillRect(lx + c * q, k * q, q, q); }
  const key = [theme.symbols, u.toFixed(1), d].join();
  if (rcSprite.key !== key) {
    const c = document.createElement('canvas'), s = u * 1.5; c.width = c.height = Math.ceil(s * d);
    const h = c.getContext('2d'); h.setTransform(d, 0, 0, d, s / 2 * d, s / 2 * d);
    if (R.flip) h.scale(-1, 1);
    if (R.turn) h.rotate(R.turn);
    if (R.paint) R.paint(h, u); else drawSymbol(h, R.i, 0, 0, u * .92);
    rcSprite = { key, cv: c, s };
  }
  for (let i = 0; i < 6; i++) {
    const p = rcAt(i), x = x0 + (x1 - x0) * p, t = rcRun ? rcRun.t : 0, on = !!rcRun && t < rcRun.end[i] + .12;
    let y = (i + .5) * lane, a = 0;
    const beat = t * 15 + i * 1.7;
    if (on) {
      if (R.go === 'roll') a = (x - x0) / (u * .42);
      else if (R.go === 'fly') { y += Math.sin(beat * .5) * lane * .1; a = Math.sin(beat * .5 + 1) * .1; }
      else { y -= Math.abs(Math.sin(beat * .5)) * lane * .16 - lane * .05; a = Math.sin(beat) * .1; }
      if (R.go !== 'fly') for (let k = 0; k < 3; k++) {      // dust
        const v = (t * 2.6 + k / 3 + i * .37) % 1;
        g.fillStyle = 'rgba(255,240,210,' + (1 - v) * .34 + ')';
        g.beginPath(); g.arc(x - u * .42 - v * 20, (i + .5) * lane + u * .34 - v * 6, 1.5 + v * 3.5, 0, 7); g.fill();
      }
    }
    const s = rcSprite.s;
    g.save(); g.translate(x, y); g.rotate(a); g.drawImage(rcSprite.cv, -s / 2, -s / 2, s, s); g.restore();
    if (done && (!rcRun || t >= rcRun.end[i])) {
      const pl = rc.order.indexOf(i); g.font = '800 18px ui-sans-serif,system-ui,sans-serif'; g.textAlign = 'right';
      const tx = x1 - u * .6, ty = (i + .5) * lane + 1;
      g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = 'rgba(0,0,0,.7)'; g.strokeText(RC_PLACE[pl], tx, ty);
      g.fillStyle = pl ? '#f2efe6' : '#ffd65a'; g.fillText(RC_PLACE[pl], tx, ty);
    }
  }
}
function rcOpen() {
  const row = document.getElementById('rcbets');
  if (!row.childElementCount) {
    row.innerHTML = CFG.SLOT_STAKES.map(n => '<button data-v="' + n + '">BET<b>Ƶ' + n.toLocaleString() + '</b></button>').join('');
    row.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { BANK.rcbet = +b.dataset.v; bankSave(); SFX.swap(); rcSync(); }));
    const picks = document.getElementById('rcpicks');
    picks.innerHTML = RC_SILK.map((c, i) => '<button><span class="no" style="background:' + c[0] + ';color:' + c[1] + '">' + (i + 1) + '</span><b></b><small></small></button>').join('');
    [...picks.children].forEach((b, i) => b.addEventListener('click', () => rcPick(i)));
    document.getElementById('rcmain').addEventListener('click', rcMain);
    const cv = document.getElementById('rccv');
    cv.addEventListener('click', e => { const r = cv.getBoundingClientRect(); rcPick(Math.max(0, Math.min(5, Math.floor((e.clientY - r.top) / r.height * 6)))); });
    document.getElementById('rcrtp').textContent = 'Returns ' + CFG.RACE_RETURN.toFixed(1) + '% over time on every racer. The favorite wins about one race in three, ' +
      'and the 30\u00d7 long shot about one in thirty, so your pick changes how often you win and how much, never the odds against you.';
  }
  if (!rc) rcCard();
  rcSync();
}
