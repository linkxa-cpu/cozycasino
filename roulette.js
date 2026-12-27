"use strict";

/* ============================ roulette ============================ */
/* Single zero, 37 pockets, every pocket equally likely. Every bet on the wheel
   gives back the same, which is why both the payout and the true chance are
   printed on every one of them. One number a spin is gold, drawn like the
   pocket and apart from it: if the ball finds it, what won pays double. That
   takes the wheel from 36 in 37 to 36 x 38 in 37 x 37, or 99.93%. */
const ROU_WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23,
  10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const ROU_RED = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
const isRed = n => ROU_RED.indexOf(n) >= 0;
const rouClass = n => n === 0 ? 'grn' : (isRed(n) ? 'red' : 'blk');
const ROU_PAYS = { straight: 35, split: 17, street: 11, corner: 8, sixline: 5, column: 2, dozen: 2, even: 1 };
const rouChance = k => (k / 37 * 100).toFixed(2) + '%';

const seqNums = f => { const a = []; for (let n = 1; n <= 36; n++) if (f(n)) a.push(n); return a; };
const colNums = r => seqNums(n => (n - 1) % 3 === r);
const dozNums = d => seqNums(n => Math.floor((n - 1) / 12) === d);

function rouLabel(b) {
  if (b.label) return b.label;
  switch (b.type) {
    case 'straight': return 'Number ' + b.nums[0];
    case 'split':    return 'Split ' + b.nums.join(' / ');
    case 'street':   return 'Street ' + b.nums[0] + ' to ' + b.nums[2];
    case 'corner':   return 'Corner ' + b.nums.join(', ');
    case 'sixline':  return 'Six line ' + b.nums[0] + ' to ' + b.nums[5];
    default:         return b.type;
  }
}
function rouBetsFor(n) {
  const out = [];
  const add = b => { b.pays = ROU_PAYS[b.type]; out.push(b); };
  add({ type: 'straight', nums: [n] });
  if (n === 0) {
    [[0, 1], [0, 2], [0, 3]].forEach(p => add({ type: 'split', nums: p }));
    return rouDedupe(out);
  }
  const c = Math.floor((n - 1) / 3), r = (n - 1) % 3;
  const at = (cc, rr) => cc * 3 + rr + 1;
  if (r > 0) add({ type: 'split', nums: [at(c, r - 1), n] });
  if (r < 2) add({ type: 'split', nums: [n, at(c, r + 1)] });
  if (c > 0) add({ type: 'split', nums: [at(c - 1, r), n] });
  if (c < 11) add({ type: 'split', nums: [n, at(c + 1, r)] });
  if (n <= 3) add({ type: 'split', nums: [0, n] });
  add({ type: 'street', nums: [c * 3 + 1, c * 3 + 2, c * 3 + 3] });
  for (const cc of [c - 1, c]) for (const rr of [r - 1, r]) {
    if (cc < 0 || cc > 10 || rr < 0 || rr > 1) continue;
    add({ type: 'corner', nums: [at(cc, rr), at(cc, rr + 1), at(cc + 1, rr), at(cc + 1, rr + 1)].sort((a, b) => a - b) });
  }
  for (const cc of [c - 1, c]) {
    if (cc < 0 || cc > 10) continue;
    add({ type: 'sixline', nums: [1, 2, 3, 4, 5, 6].map(k => cc * 3 + k) });
  }
  add({ type: 'column', nums: colNums(r), label: 'Column ' + (r + 1) });
  const dz = Math.floor((n - 1) / 12);
  add({ type: 'dozen', nums: dozNums(dz), label: ['1 to 12', '13 to 24', '25 to 36'][dz] });
  add({ type: 'even', nums: isRed(n) ? ROU_RED.slice() : seqNums(x => !isRed(x)), label: isRed(n) ? 'Red' : 'Black' });
  add({ type: 'even', nums: seqNums(x => x % 2 === n % 2), label: n % 2 ? 'Odd' : 'Even' });
  add({ type: 'even', nums: n > 18 ? seqNums(x => x > 18) : seqNums(x => x <= 18), label: n > 18 ? '19 to 36' : '1 to 18' });
  return rouDedupe(out);
}
function rouDedupe(list) {
  const seen = {}, out = [];
  for (const b of list) {
    const k = b.type + ':' + b.nums.join(',');
    if (seen[k]) continue;
    seen[k] = 1; out.push(b);
  }
  return out;
}
const ROU_OUTSIDE = () => [
  { type: 'even', nums: ROU_RED.slice(), label: 'Red' },
  { type: 'even', nums: seqNums(n => !isRed(n)), label: 'Black' },
  { type: 'even', nums: seqNums(n => n % 2 === 1), label: 'Odd' },
  { type: 'even', nums: seqNums(n => n % 2 === 0), label: 'Even' },
  { type: 'even', nums: seqNums(n => n <= 18), label: '1 to 18' },
  { type: 'even', nums: seqNums(n => n > 18), label: '19 to 36' },
  { type: 'column', nums: colNums(0), label: 'Column 1' },
  { type: 'column', nums: colNums(1), label: 'Column 2' },
  { type: 'column', nums: colNums(2), label: 'Column 3' },
  { type: 'dozen', nums: dozNums(0), label: '1 to 12' },
  { type: 'dozen', nums: dozNums(1), label: '13 to 24' },
  { type: 'dozen', nums: dozNums(2), label: '25 to 36' }
].map(b => { b.pays = ROU_PAYS[b.type]; return b; });

let rouSlip = [];           // bets staked for the next spin
let rouHist = [];           // the pockets this session has landed on
let rou = null;             // the spin in flight
let rouAngle = 0;
let rouBallA = -Math.PI / 2, rouBallR = .88;
let rouLast = null;

function rouPlace(bet) {
  initAudio();
  if (rou || (lcOn('roulette') && lcIn())) return;
  houseStake(CFG.ROU_CHIPS[0]);
  const amt = BANK.rchip;
  if (!bankSpend(amt)) {
    rouSay('Wallet is short.', 'Pick a smaller chip.', null);
    return;
  }
  const same = rouSlip.find(s => s.key === bet.type + ':' + bet.nums.join(','));
  if (same) same.amount += amt;
  else rouSlip.push({ key: bet.type + ':' + bet.nums.join(','), bet: bet, amount: amt });
  SFX.chip(); rouMark(null); rouGoldSet(-1);
  document.getElementById('betpanel').classList.remove('on');
  rouSay(rouLabel(bet), 'Pays ' + bet.pays + ' to 1.', null);
  cabSave(); rouSyncCtl();
}
function rouClear(i) {
  if (rou || (lcOn('roulette') && lcIn())) return;
  const s = rouSlip[i];
  if (!s) return;
  BANK.wallet += s.amount;            // taking a bet back is a refund, not a payout
  rouSlip.splice(i, 1);
  syncBar(); bankSave(); cabSave(); rouSyncCtl();
}
// what a slip hands back on a pocket, stakes included
const rouReturn = (slip, pocket, gold) => slip.reduce((a, s) =>
  a + (s.bet.nums.indexOf(pocket) >= 0 ? s.amount * (s.bet.pays + 1) : 0), 0) * (gold === pocket ? 2 : 1);
const rouRtp = (n, pays) => n * (pays + 1) / 37 * 38 / 37 * 100;
const rouStaked = () => rouSlip.reduce((a, s) => a + s.amount, 0);

function rouSpinStart() {
  if (rou) return;
  initAudio();
  if (lcOn('roulette')) { lcMain(); return; }
  if (rouSlip.length) potBet(rouStaked());
  if (rouSlip.length) rouSpinGo(ROU_WHEEL[rnd(37)], rnd(37));
}
let rouGold = -1;                          // the number that pays double this spin, and until the next bet
function rouGoldSet(n) {
  rouGold = n; rouFaceKey = '';
  document.querySelectorAll('#numgrid button').forEach(b => b.classList.toggle('gold', +b.dataset.num === n));
}
function rouSpinGo(pocket, gold) {
  const at = ROU_WHEEL.indexOf(pocket);
  const per = Math.PI * 2 / 37;
  // The pocket is drawn uniformly above; the ball then comes to rest at a fresh
  // angle and the WHEEL is solved so that pocket sits under it. So where the
  // ball lands is theatre over a result already decided, and because the wheel
  // is solved from it the ball always seats dead centre in its pocket -- which
  // is why the landing angle can be continuous instead of a few fixed spots.
  const ballA = Math.random() * Math.PI * 2;
  const want = ballA - (at * per + per / 2);
  const m2 = x => ((x % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const turns = CFG.ROU_TURNS;
  const delta = m2(rouAngle - want) + Math.PI * 2 * turns;
  rou = {
    t: 0, from: rouAngle, to: rouAngle - delta, pocket: pocket, gold: gold === undefined ? -1 : gold, k: 0, ballTo: ballA
  };
  rouGoldSet(rou.gold);
  rouBallAt(0);
  rouLast = null; rouMark(null);
  document.getElementById('betpanel').classList.remove('on');
  document.getElementById('rouScreen').scrollTop = 0;
  rouGrow(true); cabSave(); rouSyncCtl();
  rouAt = null; rouSay('Spinning…', rou.gold < 0 ? '' : 'Gold: ' + rou.gold + ' pays double.', null);
}
/* The ball's whole trip, k from 0 to 1. It runs the rim against the wheel,
   losing pace; falls; clips a fret and hops; and drops into its pocket while the
   wheel is still turning, so it rides round with the wheel to where they both
   stop. The pocket was drawn before any of this. The hops are the same height
   every spin and are never aimed at a number, so a near miss is only ever luck. */
const ROU_SEAT = .76, ROU_FALL = [.44, .57, .675, ROU_SEAT];
const ROU_KNOCKS = [[.50, .7], [.57, 1], [.675, .75], [.70, .4], [.725, .3]];
const rouWheelAt = k => rou.from + (rou.to - rou.from) * (1 - Math.pow(1 - k, 2.4));
function rouBallAt(k) {
  const O = CFG.ROU_BALL_R_OUT, I = CFG.ROU_BALL_R_IN, F = I + .10, hop = x => 4 * x * (1 - x), off = rou.ballTo - rou.to;
  if (k >= ROU_SEAT) { rouBallA = rouWheelAt(k) + off; rouBallR = I; rouBallH = 0; return; }
  const u = 1 - k / ROU_SEAT;
  rouBallA = rouWheelAt(ROU_SEAT) + off - Math.PI * 2 * CFG.ROU_BALL_TURNS * u * u;
  const [a, b, c, d] = ROU_FALL; rouBallH = 0;
  if (k < a) rouBallR = O;
  else if (k < b) { const x = (k - a) / (b - a); rouBallR = O + (F - O) * x * x; }
  else if (k < c) { const x = (k - b) / (c - b); rouBallR = F + .07 * hop(x); rouBallH = hop(x); }
  else { const x = (k - c) / (d - c); rouBallR = F + (I - F) * x + .035 * hop(x); rouBallH = .5 * hop(x); }
}
let rouBallH = 0;
// the number that came up, and every bet that covers it, marked on the table
function rouMark(pocket) {
  document.querySelectorAll('#numgrid button').forEach(b => b.classList.toggle('hit', pocket !== null && +b.dataset.num === pocket));
  document.querySelectorAll('#outside button').forEach(b => b.classList.toggle('hit', pocket !== null && b.dataset.key.split(':')[1].split(',').indexOf(String(pocket)) >= 0));
}
function rouStep(dt) {
  if (!rou) return;
  rou.t += dt;
  const k = Math.min(1, rou.t / CFG.ROU_SPIN_MS);
  rouAngle = rouWheelAt(k); rouBallAt(k);
  // the ball sounds nearer and further as it goes round, and drops as it slows
  if (k < ROU_FALL[1]) { const v = 1 - k / ROU_SEAT; rollSet((.03 + .075 * v) * (.72 + .28 * Math.sin(rouBallA)), 700 + 1500 * v); } else rollStop();
  for (const [at, v] of ROU_KNOCKS) if (rou.k < at && k >= at) SFX.knock(v);
  if (rou.k < ROU_SEAT && k >= ROU_SEAT) SFX.seat();
  rou.k = k;
  // Draw from here, same as the reels: the angle was advancing all along but
  // nothing repainted the wheel, so it sat still and then showed the answer.
  if (k >= 1) { rouAngle = rou.to; rouBallA = rou.ballTo; rouBallR = CFG.ROU_BALL_R_IN; rouBallH = 0; }
  rouRender();
  if (k >= 1) rouSettle();
}

/* Same honesty rule as the reels, for the same reason: what matters is the whole
   spin against everything staked on it, not whichever single bet happened to land. */
function rouSettle() {
  const pocket = rou.pocket, lucky = rou.gold === pocket;
  const staked = rouStaked();
  const ret = rouReturn(rouSlip, pocket, rou.gold);
  if (ret > 0 && !(lv && lv.cab === 'rou')) bankEarn(ret);      // a live table pays by its own word
  rouHist.unshift(pocket);
  if (rouHist.length > 10) rouHist.length = 10;
  rouLast = pocket;
  rouSlip = [];
  rou = null; rollStop(); rouMark(pocket);
  cabSave();
  // long enough to see where the ball sat, then out of the way of the bets
  rouShrink = setTimeout(() => rouGrow(false), 1800);

  const money = v => 'Ƶ' + Math.round(v).toLocaleString();
  const box = document.getElementById('roures');
  box.classList.remove('win', 'loss');
  const netMult = staked > 0 ? ret / staked : 0;
  const net = ret - staked;
  const where = pocket + ' ' + (pocket === 0 ? 'green' : (isRed(pocket) ? 'red' : 'black'));
  // Same shape as the slot: the pocket, then what came back.
  let head, detail, cls;
  if (!staked) { head = where; detail = ''; cls = ''; }
  else if (ret === 0) {
    head = where; cls = '';
    detail = 'No bet on it.';
    SFX.wear();
  } else if (ret <= staked) {
    head = where + ' · ' + wonSay(ret); cls = '';
    detail = lucky ? 'Gold number! Doubled.' : money(staked) + ' was down.';
    if (net) SFX.coins(0); else SFX.made('bar1');
  } else {
    head = where + ' · ' + wonSay(ret); cls = 'up';
    detail = lucky ? 'Gold number! Doubled.' : money(staked) + ' was down.';
    box.classList.add('win');
    if (netMult >= 10 || lucky) SFX.jackpot();
    else if (netMult >= 3) SFX.seven();
    else SFX.made('bar2');
  }
  const n = document.getElementById('rounet');
  n.className = cls; n.textContent = head;
  document.getElementById('roudet').textContent = detail;
  rouSyncCtl(); lcLanded();
}
function rouSay(head, detail, cls) {
  const n = document.getElementById('rounet');
  n.className = cls || ''; n.textContent = head;
  document.getElementById('roudet').textContent = detail;
  document.getElementById('roures').classList.remove('win', 'loss');
}

let rouPx = 300, rouShrink = 0;
function rouGrow(on) {
  clearTimeout(rouShrink);
  document.getElementById('rouwheel').classList.toggle('big', on);
}
function rouLayout() {
  const avail = Math.min(620, Math.max(240, document.getElementById('app').clientWidth - 18));
  rouPx = Math.max(220, Math.min(340, avail));
  const cvs = document.getElementById('roucv');
  const d = dpr2();
  cvs.width = rouPx * d; cvs.height = rouPx * d;
  cvs.style.width = rouPx + 'px'; cvs.style.height = rouPx + 'px';
  cvs.getContext('2d').setTransform(d, 0, 0, d, 0, 0);
  document.getElementById('roubox').style.width = document.getElementById('roubox').style.height = rouPx + 'px';
  rouTextKey = '';                       // sizing a canvas wipes it
  redrawAll();
  document.getElementById('rouwheel').style.setProperty('--small', (124 / rouPx).toFixed(3));
}
// Thirty-seven pockets and their numbers, painted once onto a layer of their
// own. Turning that layer is the phone's job, not the canvas's: repainting the
// wheel, or even copying a finished one, was three frames' work every frame.
let rouFaceKey = '', rouTextKey = '';
function rouPaintFace() {
  const d = dpr2(), S = rouPx, R = S / 2 - 8, key = [theme.palette, S, d, rouGold].join();
  if (rouFaceKey === key) return;
  rouFaceKey = key;
  const c = document.getElementById('rouface');
  c.width = c.height = Math.round(S * d); c.style.width = c.style.height = S + 'px';
  const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, S / 2 * d, S / 2 * d);
  const per = Math.PI * 2 / 37, P = pal(), RO = R * .87, RI = R * .53;
  for (let i = 0; i < 37; i++) {
    const n = ROU_WHEEL[i], a0 = i * per, a1 = a0 + per, c = n === rouGold ? ['#ffe27a', '#c48a1c'] : n === 0 ? ['#2aa85c', '#0e5a2c'] : isRed(n) ? ['#d8324a', '#7e1428'] : ['#3a434a', '#0e1215'];
    // a pocket is deep at the back, so it darkens toward the middle
    const f = g.createRadialGradient(0, 0, RI, 0, 0, RO); f.addColorStop(0, c[1]); f.addColorStop(.42, c[1]); f.addColorStop(.62, c[0]); f.addColorStop(1, c[0]);
    g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, RO, a0, a1); g.closePath(); g.fillStyle = f; g.fill();
    g.save();
    g.rotate(a0 + per / 2); g.translate(R * .785, 0); g.rotate(Math.PI / 2);
    g.fillStyle = n === rouGold ? '#1c1204' : '#ffffff'; g.font = '800 ' + Math.max(11, Math.round(S * .048)) + 'px ui-sans-serif,system-ui,sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 0, 0);
    g.restore();
  }
  // the frets, and the brass rings either side of the pockets
  g.lineCap = 'round';
  for (let i = 0; i < 37; i++) { const a = i * per, x = Math.cos(a), y = Math.sin(a); g.beginPath(); g.moveTo(x * RI, y * RI); g.lineTo(x * RO, y * RO); g.strokeStyle = 'rgba(255,226,150,.75)'; g.lineWidth = Math.max(1, S * .0042); g.stroke(); }
  for (const [r, w] of [[RO, .012], [R * .70, .005], [RI, .012]]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.strokeStyle = '#e8bf5a'; g.lineWidth = Math.max(1, S * w); g.stroke(); }
  // the cone, in the set's own table colour, and the turret that shows it turning
  const cone = g.createRadialGradient(0, 0, 0, 0, 0, RI); cone.addColorStop(0, P.felt); cone.addColorStop(.7, P.table); cone.addColorStop(1, P.table2);
  g.beginPath(); g.arc(0, 0, RI - S * .006, 0, 7); g.fillStyle = cone; g.fill();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, RI - S * .008, a, a + Math.PI / 8); g.closePath(); g.fillStyle = 'rgba(255,255,255,.06)'; g.fill(); }
  for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2 + .2); const L = R * .30, w = R * .035; g.beginPath(); g.moveTo(0, -w); g.lineTo(L, -w * .55); g.lineTo(L, w * .55); g.lineTo(0, w); g.closePath(); g.fillStyle = '#e8bf5a'; g.fill(); g.strokeStyle = '#6a4610'; g.lineWidth = 1.2; g.stroke();
    g.beginPath(); g.arc(L, 0, R * .048, 0, 7); g.fillStyle = '#ffe9a8'; g.fill(); g.stroke(); g.restore(); }
  const hub = g.createRadialGradient(-R * .04, -R * .05, 1, 0, 0, R * .13); hub.addColorStop(0, '#fff6d0'); hub.addColorStop(.5, '#e8bf5a'); hub.addColorStop(1, '#8a5c14');
  g.beginPath(); g.arc(0, 0, R * .12, 0, 7); g.fillStyle = hub; g.fill(); g.strokeStyle = '#6a4610'; g.lineWidth = 1.5; g.stroke();
  rouPaintBowl(S, R, d);
  const ball = document.getElementById('rouball'), w = 2 * Math.max(5, S * .022);
  ball.style.width = ball.style.height = w + 'px';
}
// The bowl stands still: the wooden track the ball runs on, and its eight pins.
function rouPaintBowl(S, R, d) {
  const c = document.getElementById('roubowl'); c.width = c.height = Math.round(S * d); c.style.width = c.style.height = S + 'px';
  const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, S / 2 * d, S / 2 * d);
  const w = g.createRadialGradient(0, 0, R * .86, 0, 0, R * 1.04); w.addColorStop(0, '#3a1c0a'); w.addColorStop(.35, '#7a4420'); w.addColorStop(.7, '#b87038'); w.addColorStop(.86, '#e0a05c'); w.addColorStop(1, '#6a3414');
  g.beginPath(); g.arc(0, 0, R * 1.04, 0, 7); g.fillStyle = w; g.fill(); g.strokeStyle = '#e8bf5a'; g.lineWidth = Math.max(1.5, S * .008); g.stroke();
  for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * Math.PI / 4 + Math.PI / 8); g.translate(R * .925, 0); if (i % 2) g.rotate(Math.PI / 2); const a = R * .042, b = R * .02;
    g.beginPath(); g.moveTo(-a, 0); g.lineTo(0, -b); g.lineTo(a, 0); g.lineTo(0, b); g.closePath(); g.fillStyle = '#ffe9a8'; g.fill(); g.strokeStyle = '#4a2808'; g.lineWidth = 1; g.stroke(); g.restore(); }
}
function rouRender() {
  const S = rouPx, cx = S / 2, cy = S / 2, R = S / 2 - 8, br = Math.max(5, S * .022);
  rouPaintFace();
  document.getElementById('rouface').style.transform = 'rotate(' + rouAngle.toFixed(4) + 'rad)';
  // the ball orbits against the wheel and drops to the pocket ring as it slows
  const bx = cx + Math.cos(rouBallA) * R * rouBallR, by = cy + Math.sin(rouBallA) * R * rouBallR;
  document.getElementById('rouball').style.transform = 'translate(' + (bx - br).toFixed(2) + 'px,' + (by - br).toFixed(2) + 'px) scale(' + (1 + .35 * rouBallH).toFixed(3) + ')';
  // the middle says one thing at a time, so it is written only when that changes
  const key = [S, !!rou, rouLast].join();
  if (rouTextKey === key) return;
  rouTextKey = key;
  const g = document.getElementById('roucv').getContext('2d');
  g.clearRect(0, 0, S, S);
  if (rou || rouLast === null) return;
  // the pocket it sits in, lit, and its number on a plate in its own colour
  const per = Math.PI * 2 / 37; g.save(); g.translate(cx, cy);
  g.beginPath(); g.arc(0, 0, R * .87, rouBallA - per / 2, rouBallA + per / 2); g.arc(0, 0, R * .53, rouBallA + per / 2, rouBallA - per / 2, true); g.closePath();
  g.shadowColor = '#ffe27a'; g.shadowBlur = S * .05; g.strokeStyle = '#ffe27a'; g.lineWidth = Math.max(2.5, S * .012); g.lineJoin = 'round'; g.stroke(); g.stroke(); g.shadowBlur = 0;
  g.beginPath(); g.arc(0, 0, R * .36, 0, 7); g.fillStyle = rouLast === 0 ? '#176b3a' : isRed(rouLast) ? '#b8243c' : '#14181b'; g.fill(); g.strokeStyle = '#e8bf5a'; g.lineWidth = Math.max(2, S * .014); g.stroke();
  g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 ' + Math.round(S * .19) + 'px ui-sans-serif,system-ui,sans-serif'; g.fillText(String(rouLast), 0, S * .008);
  g.restore();
}

// Where each spot is on the felt: 1 to 18 in one half, 19 to 36 in the other,
// zero between their heads, and the bets on many numbers underneath.
let rouAt = null;                          // the number tapped last, for the bets on the lines round it
function rouBuildGrid() {
  const grid = document.getElementById('numgrid'), put = (el, row, col, wide) => { el.style.gridRow = row; el.style.gridColumn = col + (wide ? ' / span ' + wide : ''); };
  grid.innerHTML = '<button class="grn" data-num="0">0</button>' + Array.from({ length: 36 }, (_, i) => '<button class="' + rouClass(i + 1) + '" data-num="' + (i + 1) + '">' + (i + 1) + '</button>').join('');
  grid.querySelectorAll('[data-num]').forEach(b => {
    const n = +b.dataset.num, k = (n - 1) % 18; if (n) { put(b, 2 + (k / 3 | 0), 1 + k % 3 + (n > 18 ? 3 : 0)); if (n > 18 && k % 3 === 0) b.classList.add('h2'); } else put(b, 1, 3, 2);
    b.addEventListener('click', () => { rouAt = n; rouPlace(rouBetsFor(n)[0]); });
  });
  const out = document.getElementById('outside'), spot = { '1 to 18': [1, 1, 2], '19 to 36': [1, 5, 2], '1 to 12': [8, 1], '13 to 24': [8, 2], '25 to 36': [8, 3], 'Column 1': [8, 4], 'Column 2': [8, 5], 'Column 3': [8, 6], Red: [9, 1, 2], Black: [9, 3, 2], Odd: [9, 5], Even: [9, 6] };
  out.innerHTML = '';
  ROU_OUTSIDE().forEach(b => {
    const el = document.createElement('button');
    el.dataset.key = b.type + ':' + b.nums.join(','); el.className = b.label === 'Red' ? 'red' : b.label === 'Black' ? 'blk' : ''; put(el, ...spot[b.label]);
    el.textContent = b.type === 'column' ? 'Col ' + b.label.slice(-1) : b.label.replace(' to ', '\u2013'); el.setAttribute('aria-label', b.label + ', pays ' + b.pays + ' to 1');
    el.addEventListener('click', () => { rouAt = null; rouPlace(b); });
    out.appendChild(el);
  });

  // The return used to be stated only on the floor card, and the floor is a
  // picker now -- so roulette was the one cabinet that published nothing about
  // itself. Computed from the pay table rather than written down, so it cannot
  // drift from what the wheel actually does.
  const rt = document.getElementById('rourtp');
  if (rt) {
    const pays = [['Straight', 1, 35], ['Split', 2, 17], ['Street', 3, 11], ['Corner', 4, 8],
      ['Six line', 6, 5], ['Column', 12, 2], ['Dozen', 12, 2], ['Even money', 18, 1]];
    const rets = pays.map(p => rouRtp(p[1], p[2]));
    const lo = Math.min.apply(null, rets), hi = Math.max.apply(null, rets);
    rt.textContent = 'Every bet on this wheel returns ' + lo.toFixed(2) + '% over time' +
      (hi - lo > .01 ? ' to ' + hi.toFixed(2) + '%' : ', whichever you pick') +
      ' \u2014 ' + ROU_WHEEL.length + ' pockets, one zero, each equally likely. Each spin one number is gold. If the ball lands on it, winning bets pay double.';
  }

  const t = document.getElementById('routable');
  const rows = [['Straight', 1, 35], ['Split', 2, 17], ['Street', 3, 11], ['Corner', 4, 8],
    ['Six line', 6, 5], ['Column', 12, 2], ['Dozen', 12, 2],
    ['Red / Black', 18, 1], ['Odd / Even', 18, 1], ['High / Low', 18, 1]];
  t.innerHTML = '<tr><td><b>Bet</b></td><td><b>Covers</b></td><td class="m">Pays</td><td class="m">True chance</td></tr>' +
    rows.map(r => '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td class="m">' + r[2] +
      ':1</td><td class="m">' + rouChance(r[1]) + '</td></tr>').join('');
}
// the bets on the lines round a number: two, three, four or six at a time
function rouOpenPanel(n) {
  const p = document.getElementById('betpanel');
  p.innerHTML = '<h3>With ' + n + '</h3>';
  rouBetsFor(n).filter(b => b.nums.length > 1 && b.nums.length < 7).forEach(b => {
    const el = document.createElement('button');
    el.innerHTML = '<b>' + rouLabel(b) + '</b><span class="odds">' + b.pays + ':1</span>';
    el.addEventListener('click', () => rouPlace(b));
    p.appendChild(el);
  });
  const close = document.createElement('button');
  close.textContent = 'Close';
  close.addEventListener('click', () => p.classList.remove('on'));
  p.appendChild(close);
  p.classList.add('on');
}
const ROU_CHIP_INK = v => v < 50 ? '#2f6fc4' : v < 250 ? '#c8344a' : v < 1000 ? '#2b8f4f' : '#7a3fc0';
const rouShort = v => v < 1000 ? String(v) : (v / 1000).toFixed(v % 1000 && v < 1e4 ? 1 : 0).replace('.0', '') + 'k';
// a chip on every bet: on its own spot, or on the line between the numbers it covers
function rouChips() {
  const host = document.getElementById('rouchips'), box = document.getElementById('roufelt'); if (!host || !box.clientWidth) return;
  const had = {}; [...host.children].forEach(c => { had[c.dataset.key] = c.textContent; });
  const mid = el => [el.offsetLeft + el.offsetWidth / 2, el.offsetTop + el.offsetHeight / 2, el.offsetWidth, el.offsetHeight], num = n => mid(document.querySelector('#numgrid [data-num="' + n + '"]'));
  const rest = !(lv && lv.cab === 'rou') ? [] : lv.seats.filter(q => q.u !== lv.you && q.bets).flatMap(q => q.bets.slice().sort((a, b) => b.a - a.a).slice(0, 4).map(b => {
    const el = b.n.length === 1 ? document.querySelector('#numgrid [data-num="' + b.n[0] + '"]') : [...document.querySelectorAll('#outside button')].find(o => o.dataset.key.split(':')[1] === b.n.join()) || document.querySelector('#numgrid [data-num="' + b.n[0] + '"]'), f = scFace(q);
    const [x, y, w] = mid(el); f.className = 'rface'; f.style.cssText = 'left:' + (x - w / 2 + 11 + (q.u % 3) * 7) + 'px;top:' + (y - 9) + 'px'; return f;
  }));
  host.replaceChildren(...rest, ...rouSlip.map(s => {
    const out = [...document.querySelectorAll('#outside button')].find(b => b.dataset.key === s.key), N = s.bet.nums, c = document.createElement('i'); let x, y;
    if (out) { [x, y] = mid(out); x += out.offsetWidth / 2 - 15; y -= 9; }
    else {
      const P = N.map(num), a = P[0], xs = P.map(p => p[0]), ys = P.map(p => p[1]), far = Math.max(...xs) - Math.min(...xs) > a[2] * 2.4 || Math.max(...ys) - Math.min(...ys) > a[3] * 1.6;
      if (N.length === 1) [x, y] = [a[0] + a[2] / 2 - 13, a[1] - 8]; else if (far) [x, y] = [a[0], a[1] + a[3] / 2];
      else if (N.length === 3 || N.length === 6) [x, y] = [a[0] - a[2] / 2 + 6, (Math.min(...ys) + Math.max(...ys)) / 2]; else [x, y] = [xs.reduce((q, v) => q + v, 0) / N.length, ys.reduce((q, v) => q + v, 0) / N.length];
    }
    c.className = 'rchip'; c.dataset.key = s.key; c.textContent = rouShort(s.amount); c.style.setProperty('--c', ROU_CHIP_INK(s.amount)); c.style.left = Math.max(19, Math.min(box.clientWidth - 19, x)) + 'px'; c.style.top = y + 'px';
    if (had[s.key] === c.textContent) c.style.animation = 'none'; return c;
  }));
}
function rouSyncCtl() {
  document.querySelectorAll('[data-rbet]').forEach(b =>
    b.setAttribute('aria-pressed', String(+b.dataset.rbet === BANK.rchip)));
  rouChips();
  const more = document.getElementById('roumore'); more.hidden = rouAt === null || !!rou || !rouSlip.length; if (rouAt !== null) more.textContent = 'More bets on ' + rouAt;
  const sb = document.getElementById('rouspin');
  sb.disabled = !!rou || !rouSlip.length;
  sb.textContent = rou ? 'SPINNING' : rouSlip.length ? 'SPIN \u00b7 Ƶ' + rouStaked().toLocaleString() : 'SPIN';
  document.getElementById('rouundo').disabled = !!rou || !rouSlip.length;
  const h = document.getElementById('hist'); h.hidden = !more.hidden;
  h.innerHTML = rouHist.slice(0, 6).map(n => '<b class="' + rouClass(n) + '">' + n + '</b>').join('');
  lcDock();
}
