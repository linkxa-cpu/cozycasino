"use strict";

/* ============================ roulette ============================ */
/* Single zero, 37 pockets, every pocket equally likely. Every bet on the wheel
   carries the same 2.70% house edge, which is why both the payout and the true
   chance are printed on every one of them. */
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
    case 'straight': return 'Straight up on ' + b.nums[0];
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
  if (rou) return;
  houseStake(CFG.ROU_CHIPS[0]);
  const amt = BANK.rchip;
  if (!bankSpend(amt)) {
    rouSay('Ƶ' + amt.toLocaleString() + ' is more than the wallet holds.',
      'Pick a smaller chip, or earn some more on the board — it is always free.', null);
    return;
  }
  const same = rouSlip.find(s => s.key === bet.type + ':' + bet.nums.join(','));
  if (same) same.amount += amt;
  else rouSlip.push({ key: bet.type + ':' + bet.nums.join(','), bet: bet, amount: amt });
  SFX.swap();
  document.getElementById('betpanel').classList.remove('on');
  rouSay('Ƶ' + amt.toLocaleString() + ' on ' + rouLabel(bet) + '.', 'Undo takes the last bet back. The full list is under the numbers.', null);
  cabSave(); rouSyncCtl();
}
function rouClear(i) {
  if (rou) return;
  const s = rouSlip[i];
  if (!s) return;
  BANK.wallet += s.amount;            // taking a bet back is a refund, not a payout
  rouSlip.splice(i, 1);
  syncBar(); bankSave(); cabSave(); rouSyncCtl();
}
// what a slip hands back on a pocket, stakes included
const rouReturn = (slip, pocket) => slip.reduce((a, s) =>
  a + (s.bet.nums.indexOf(pocket) >= 0 ? s.amount * (s.bet.pays + 1) : 0), 0);
const rouStaked = () => rouSlip.reduce((a, s) => a + s.amount, 0);

function rouSpinStart() {
  if (rou || !rouSlip.length) return;
  initAudio();
  const pocket = ROU_WHEEL[rnd(37)];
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
  const bturns = CFG.ROU_BALL_TURNS;
  const delta = m2(rouAngle - want) + Math.PI * 2 * turns;
  rou = {
    t: 0, from: rouAngle, to: rouAngle - delta, pocket: pocket, tickT: 0,
    ballFrom: ballA - Math.PI * 2 * bturns, ballTo: ballA
  };
  rouBallA = rou.ballFrom;
  rouBallR = CFG.ROU_BALL_R_OUT;
  rouLast = null;
  document.getElementById('betpanel').classList.remove('on');
  document.getElementById('rouScreen').scrollTop = 0;
  rouGrow(true); cabSave(); rouSyncCtl();
  rouSay('Spinning…', 'Staked Ƶ' + rouStaked().toLocaleString() + ' on ' + rouSlip.length +
    (rouSlip.length === 1 ? ' bet.' : ' bets.'), null);
}
function rouStep(dt) {
  if (!rou) return;
  rou.t += dt;
  const k = Math.min(1, rou.t / CFG.ROU_SPIN_MS);
  const e = 1 - Math.pow(1 - k, 3);
  rouAngle = rou.from + (rou.to - rou.from) * e;
  // the ball runs against the wheel and gives up its pace sooner
  const eb = 1 - Math.pow(1 - k, 2.2);
  rouBallA = rou.ballFrom + (rou.ballTo - rou.ballFrom) * eb;
  // and spirals down off the outer track in the back half of the spin
  const d = Math.max(0, (k - .55) / .45), s = d * d * (3 - 2 * d);
  rouBallR = CFG.ROU_BALL_R_OUT + (CFG.ROU_BALL_R_IN - CFG.ROU_BALL_R_OUT) * s;
  rou.tickT += dt;
  if (k < 1 && rou.tickT > 110) { rou.tickT = 0; SFX.tick(); }
  // Draw from here, same as the reels: the angle was advancing all along but
  // nothing repainted the wheel, so it sat still and then showed the answer.
  if (k >= 1) { rouAngle = rou.to; rouBallA = rou.ballTo; rouBallR = CFG.ROU_BALL_R_IN; }
  rouRender();
  if (k >= 1) rouSettle();
}

/* Same honesty rule as the reels, for the same reason: what matters is the whole
   spin against everything staked on it, not whichever single bet happened to land. */
function rouSettle() {
  const pocket = rou.pocket;
  const staked = rouStaked();
  let ret = 0;
  const won = [];
  for (const s of rouSlip) {
    if (s.bet.nums.indexOf(pocket) >= 0) {
      const r = s.amount * (s.bet.pays + 1);
      ret += r; won.push(rouLabel(s.bet) + ' +Ƶ' + Math.round(r - s.amount).toLocaleString());
    }
  }
  if (ret > 0) bankEarn(ret);
  rouHist.unshift(pocket);
  if (rouHist.length > 10) rouHist.length = 10;
  rouLast = pocket;
  rouSlip = [];
  rou = null;
  cabSave();
  // long enough to see where the ball sat, then out of the way of the bets
  rouShrink = setTimeout(() => rouGrow(false), 1800);

  const money = v => 'Ƶ' + Math.round(v).toLocaleString();
  const box = document.getElementById('roures');
  box.classList.remove('win', 'loss');
  const netMult = staked > 0 ? ret / staked : 0;
  const net = ret - staked;
  const where = pocket + ' ' + (pocket === 0 ? 'green' : (isRed(pocket) ? 'red' : 'black'));
  // Same shape as the slot: the pocket, then the signed net. Honest without
  // explaining itself every spin.
  let head, detail, cls;
  if (ret === 0) {
    head = where + ' · −' + money(staked); cls = 'down';
    detail = 'Nothing covered that pocket.';
    SFX.tick();
  } else if (ret < staked) {
    head = where + ' · −' + money(-net); cls = 'down';
    detail = money(ret) + ' back on ' + money(staked) + '   ' + won.join('   ');
    SFX.coins(0);
  } else if (ret === staked) {
    head = where + ' · Even'; cls = '';
    detail = money(ret) + ' back on ' + money(staked) + '   ' + won.join('   ');
    SFX.made('bar1');
  } else {
    head = where + ' · +' + money(net); cls = 'up';
    detail = money(ret) + ' on ' + money(staked) + ' · ' + netMult.toFixed(2) + '×   ' + won.join('   ');
    box.classList.add('win');
    if (netMult >= 10) SFX.jackpot();
    else if (netMult >= 3) SFX.seven();
    else SFX.made('bar2');
  }
  const n = document.getElementById('rounet');
  n.className = cls; n.textContent = head;
  document.getElementById('roudet').textContent = detail;
  rouSyncCtl();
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
  document.getElementById('rouwheel').style.setProperty('--small', (150 / rouPx).toFixed(3));
}
// Thirty-seven pockets and their numbers, painted once onto a layer of their
// own. Turning that layer is the phone's job, not the canvas's: repainting the
// wheel, or even copying a finished one, was three frames' work every frame.
let rouFaceKey = '', rouTextKey = '';
function rouPaintFace() {
  const d = dpr2(), S = rouPx, R = S / 2 - 8, key = [theme.palette, S, d].join();
  if (rouFaceKey === key) return;
  rouFaceKey = key;
  const c = document.getElementById('rouface');
  c.width = c.height = Math.round(S * d); c.style.width = c.style.height = S + 'px';
  const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, S / 2 * d, S / 2 * d);
  const per = Math.PI * 2 / 37;
  for (let i = 0; i < 37; i++) {
    const n = ROU_WHEEL[i], a0 = i * per, a1 = a0 + per;
    g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, a0, a1); g.closePath();
    g.fillStyle = n === 0 ? '#176b3a' : (isRed(n) ? '#8e2437' : '#1a1f22');
    g.fill();
    g.strokeStyle = 'rgba(232,191,90,.35)'; g.lineWidth = 1; g.stroke();
    g.save();
    g.rotate(a0 + per / 2); g.translate(R * .8, 0); g.rotate(Math.PI / 2);
    g.fillStyle = '#f2efe6';
    g.font = '700 ' + Math.max(11, Math.round(S * .048)) + 'px ui-sans-serif,system-ui,sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(n), 0, 0);
    g.restore();
  }
  g.beginPath(); g.arc(0, 0, R * .54, 0, 7);
  g.fillStyle = pal().table2; g.fill();
  g.strokeStyle = 'rgba(232,191,90,.5)'; g.lineWidth = 2; g.stroke();
  const ball = document.getElementById('rouball'), w = 2 * Math.max(5, S * .022);
  ball.style.width = ball.style.height = w + 'px';
}
function rouRender() {
  const S = rouPx, cx = S / 2, cy = S / 2, R = S / 2 - 8, br = Math.max(5, S * .022);
  rouPaintFace();
  document.getElementById('rouface').style.transform = 'rotate(' + rouAngle.toFixed(4) + 'rad)';
  // the ball orbits against the wheel and drops to the pocket ring as it slows
  const bx = cx + Math.cos(rouBallA) * R * rouBallR, by = cy + Math.sin(rouBallA) * R * rouBallR;
  document.getElementById('rouball').style.transform = 'translate(' + (bx - br).toFixed(2) + 'px,' + (by - br).toFixed(2) + 'px)';
  // the middle says one thing at a time, so it is written only when that changes
  const key = [S, !!rou, rouLast].join();
  if (rouTextKey === key) return;
  rouTextKey = key;
  const g = document.getElementById('roucv').getContext('2d');
  g.clearRect(0, 0, S, S);
  g.fillStyle = '#e8bf5a';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (rou) {
    g.font = '700 ' + Math.round(S * .075) + 'px ui-sans-serif,system-ui,sans-serif';
    g.fillText('…', cx, cy);
  } else if (rouLast !== null) {
    g.font = '700 ' + Math.round(S * .14) + 'px ui-sans-serif,system-ui,sans-serif';
    g.fillText(String(rouLast), cx, cy);
  } else {
    g.font = '600 ' + Math.round(S * .055) + 'px ui-sans-serif,system-ui,sans-serif';
    g.fillStyle = 'rgba(232,191,90,.65)';
    g.fillText('37 POCKETS', cx, cy);
  }
}

function rouBuildGrid() {
  const grid = document.getElementById('numgrid');
  let html = '<button class="grn" data-num="0">0</button>';
  for (let r = 2; r >= 0; r--) for (let c = 0; c < 12; c++) {
    const n = c * 3 + r + 1;
    html += '<button class="' + rouClass(n) + '" data-num="' + n + '">' + n + '</button>';
  }
  grid.innerHTML = html;
  grid.querySelectorAll('[data-num]').forEach(b =>
    b.addEventListener('click', () => rouOpenPanel(+b.dataset.num)));

  const out = document.getElementById('outside');
  out.innerHTML = '';
  ROU_OUTSIDE().forEach(b => {
    const el = document.createElement('button');
    el.dataset.key = b.type + ':' + b.nums.join(',');
    el.innerHTML = b.label + '<small>' + b.pays + ':1 \u00b7 ' + (b.nums.length / 37 * 100).toFixed(1) + '%</small>';
    el.addEventListener('click', () => rouPlace(b));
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
    const rets = pays.map(p => (p[2] + 1) * p[1] / ROU_WHEEL.length * 100);
    const lo = Math.min.apply(null, rets), hi = Math.max.apply(null, rets);
    rt.textContent = 'Every bet on this wheel returns ' + lo.toFixed(2) + '% over time' +
      (hi - lo > .01 ? ' to ' + hi.toFixed(2) + '%' : ', whichever you pick') +
      ' \u2014 ' + ROU_WHEEL.length + ' pockets, one zero, each equally likely.';
  }

  const t = document.getElementById('routable');
  const rows = [['Straight', 1, 35], ['Split', 2, 17], ['Street', 3, 11], ['Corner', 4, 8],
    ['Six line', 6, 5], ['Column', 12, 2], ['Dozen', 12, 2],
    ['Red / Black', 18, 1], ['Odd / Even', 18, 1], ['High / Low', 18, 1]];
  t.innerHTML = '<tr><td><b>Bet</b></td><td><b>Covers</b></td><td class="m">Pays</td><td class="m">True chance</td></tr>' +
    rows.map(r => '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td class="m">' + r[2] +
      ':1</td><td class="m">' + rouChance(r[1]) + '</td></tr>').join('');
}
function rouOpenPanel(n) {
  const p = document.getElementById('betpanel');
  const bets = rouBetsFor(n);
  p.innerHTML = '<h3>Bets covering ' + n + '</h3>';
  bets.forEach(b => {
    const el = document.createElement('button');
    el.innerHTML = rouLabel(b) + '<span class="odds"><br>covers ' + b.nums.length +
      ' · pays ' + b.pays + ':1 · true chance ' + rouChance(b.nums.length) + '</span>';
    el.addEventListener('click', () => rouPlace(b));
    p.appendChild(el);
  });
  const close = document.createElement('button');
  close.textContent = 'Close';
  close.addEventListener('click', () => p.classList.remove('on'));
  p.appendChild(close);
  p.classList.add('on');
}
function rouSyncCtl() {
  houseBets();
  document.querySelectorAll('[data-rbet]').forEach(b =>
    b.setAttribute('aria-pressed', String(+b.dataset.rbet === BANK.rchip)));
  const slip = document.getElementById('slip');
  if (!rouSlip.length) {
    slip.innerHTML = '<div class="tot">No bets on the table.</div>';
  } else {
    slip.innerHTML = rouSlip.map((s, i) =>
      '<div class="b"><span>' + rouLabel(s.bet) + ' &middot; Ƶ' + s.amount.toLocaleString() +
      '<br><span style="font-size:18px;color:var(--dim)">pays ' + s.bet.pays + ':1 &middot; ' +
      rouChance(s.bet.nums.length) + '</span></span><button data-rm="' + i + '">Take back</button></div>').join('') +
      '<div class="tot">Staked: Ƶ' + rouStaked().toLocaleString() + '</div>';
    slip.querySelectorAll('[data-rm]').forEach(b =>
      b.addEventListener('click', () => rouClear(+b.dataset.rm)));
  }
  const sb = document.getElementById('rouspin');
  sb.disabled = !!rou || !rouSlip.length;
  sb.textContent = rou ? 'SPINNING' : rouSlip.length ? 'SPIN \u00b7 Ƶ' + rouStaked().toLocaleString() : 'SPIN';
  document.getElementById('rouundo').disabled = !!rou || !rouSlip.length;
  const h = document.getElementById('hist');
  h.innerHTML = rouHist.length
    ? 'Last spins: <b>' + rouHist.join(' &middot; ') + '</b><br>' +
      'Each spin is independent. These numbers say nothing about the next one, and no number is ever hot or cold.'
    : 'No spins yet. Every pocket is equally likely on every spin, always.';
}
