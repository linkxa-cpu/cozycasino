"use strict";

/* ============================ Bingo ============================ */
/* Solo, a fresh random card each time, a flat price, and no clock anywhere.
   Forty balls are drawn and you are paid on how many lines you complete.

   Two deliberate omissions, both taken from what makes the aunt's bingo app
   unpleasant: nothing refills on a timer and nothing is ever sold to skip a
   wait. And a called number stays daubable for the rest of the game, so a slow
   tap never costs a line. Daubing is the thing you came to do, not a reflex
   test — the game is pure chance either way, so there is nothing to protect by
   punishing a late tap. Anyone who would rather not tap at all can turn on
   auto-daub, and nothing about the odds changes. */

let bingo = null;

const BINGO_COLS = ['B', 'I', 'N', 'G', 'O'];
// the twelve lines: five rows, five columns, two diagonals
const BINGO_LINES = (() => {
  const L = [];
  for (let r = 0; r < 5; r++) L.push([0,1,2,3,4].map(c => c * 5 + r));
  for (let c = 0; c < 5; c++) L.push([0,1,2,3,4].map(r => c * 5 + r));
  L.push([0,1,2,3,4].map(i => i * 5 + i));
  L.push([0,1,2,3,4].map(i => i * 5 + (4 - i)));
  return L;
})();
const bIdx = (col, row) => col * 5 + row;

function bingoCard() {
  const cells = new Array(25);
  for (let col = 0; col < 5; col++) {
    const pool = [];
    for (let n = col * 15 + 1; n <= col * 15 + 15; n++) pool.push(n);
    for (let i = pool.length - 1; i > 0; i--) { const j = rnd(i + 1); const t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
    for (let row = 0; row < 5; row++) cells[bIdx(col, row)] = pool[row];
  }
  cells[bIdx(2, 2)] = 0;             // the free centre
  return cells;
}

function bingoLinesDone(card) {
  let n = 0;
  for (const L of BINGO_LINES) if (L.every(i => card.daub[i])) n++;
  return n;
}
// Lines across every card in play. Each card is paid on its own, so the
// published return per card is unchanged by buying more of them -- expected
// value is linear, and only the spread of a session moves.
function bingoLinesAll() {
  return bingo ? bingo.cards.reduce((a, c) => a + bingoLinesDone(c), 0) : 0;
}
// The draw length is a choice once unlocked, so everything that depends on it
// reads through these rather than off a constant.
const bingoBalls = () => (BANK.owned && BANK.owned.indexOf('draw') >= 0 &&
  CFG.BINGO_BALL_CHOICES.indexOf(BANK.balls) >= 0) ? BANK.balls : CFG.BINGO_BALLS;
const bingoMode  = () => CFG.BINGO_MODES[bingoBalls()] || CFG.BINGO_MODES[CFG.BINGO_BALLS];
function bingoPayMult(lines) {
  const pays = bingoMode().pays;
  const top = Math.max.apply(null, Object.keys(pays).map(Number));
  return pays[Math.min(lines, top)] || 0;
}

function bingoCanAfford(n) { return BANK.wallet >= CFG.BINGO_BUYIN * (n || bingoCards()); }
// How many cards the next purchase buys. One card is still the default and
// every extra is a separate buy-in, so nothing about a card changes by
// having two of them.
const bingoCards = () => Math.min(CFG.BINGO_CARDS_MAX,
  Math.max(1, BANK.bcards | 0 || 1));

// As with the dice: one tap used to abandon the card and buy another.
let bingoArmed = 0;
function bingoDisarm() { if (bingoArmed) { bingoArmed = 0; bingoRender(); } }

function bingoNew() {
  if (dockSettling()) return;
  initAudio();
  if (bingo && !bingo.over && !bingoArmed) {
    bingoArmed = 1;
    bingoRender();
    bingoSay('Abandon this card? The Ƶ' + CFG.BINGO_BUYIN.toLocaleString() + ' is already spent and does not come back.',
             'Tap again to abandon it, or tap anything else to keep playing.');
    setTimeout(bingoDisarm, 5000);
    return;
  }
  bingoArmed = 0;
  const nc = bingoCards(), cost = CFG.BINGO_BUYIN * nc;
  houseStake(cost);
  if (!bingoCanAfford(nc)) {
    bingoSay('Wallet is short.',
             (nc === 1 ? 'A card is Ƶ' : nc + ' cards are Ƶ') + cost.toLocaleString() +
             '. The match board is free.');
    return;
  }
  if (!bingoSpendOk(nc)) return;
  const cards = [];
  for (let k = 0; k < nc; k++) {
    const cells = bingoCard();
    const daub = new Array(25).fill(false);
    daub[bIdx(2, 2)] = true;
    cards.push({ cells: cells, daub: daub, lines: 0 });
  }
  const pool = [];
  for (let n = 1; n <= 75; n++) pool.push(n);
  for (let i = pool.length - 1; i > 0; i--) { const j = rnd(i + 1); const t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
  // the draw length is fixed at purchase, so changing it mid-card cannot reach it
  bingo = { cards: cards, pool: pool, drawn: [], at: 0, t: 0, over: false,
            lines: 0, running: true, balls: bingoBalls(), stake: cost,
            ball: null, ballT: 0 };
  SFX.swap();
  bingoSay((nc === 1 ? 'Card bought. ' : nc + ' cards. ') + bingoBalls() + ' balls.',
           'Numbers daub themselves — nothing to keep up with.');
  bingoRender();
}
function bingoSpendOk(n) { return bankSpend(CFG.BINGO_BUYIN * (n || 1)); }

// Driven from the frame loop, like every other cabinet, so pausing is free.
function bingoStep(dt) {
  if (!bingo || bingo.over || !bingo.running) return;
  bingo.t += dt;
  if (bingo.t < CFG.BINGO_BALL_MS) return;
  bingo.t = 0;
  if (bingo.at >= bingo.balls) { bingoFinish(); return; }
  const n = bingo.pool[bingo.at++];
  bingo.drawn.push(n);
  const had = bingo.cards.map(bingoLinesDone), all = bingoLinesAll();
  if (CFG.BINGO_AUTO) bingoDaubNumber(n);   // always: a missed daub was never a decision
  SFX.ball();
  const hits = bingo.cards.filter(c => c.cells.indexOf(n) >= 0).length;
  if (hits) SFX.stamp(hits);
  const made = bingoLinesAll();
  if (made > all) {
    const on = bingo.cards.map((c, k) => bingoLinesDone(c) > had[k] ? k + 1 : 0).filter(Boolean), game = bingo;
    setTimeout(() => { if (bingo === game && !game.over && screenNow === 'bingo') SFX.line(all); }, 520);
    bingoSay(bingo.cards.length > 1 ? 'A line on card ' + on.join(' and ') + '!' : made - all > 1 ? made - all + ' lines at once!' : 'A line!',
             made + (made === 1 ? ' line' : ' lines') + ' so far. Every card is paid when the draw ends.');
  }
  bingoRender();
}

function bingoDaubNumber(n) {
  for (const c of bingo.cards)
    for (let i = 0; i < 25; i++) if (c.cells[i] === n) c.daub[i] = true;
  cabSave();
}

// A cell can be daubed whenever its number has been called, however long ago.
function bingoTap(ci, i) {
  if (!bingo || bingo.over) return;
  const card = bingo.cards[ci];
  if (!card || card.daub[i]) return;
  if (bingo.drawn.indexOf(card.cells[i]) < 0) { SFX.refuse(); return; }
  bingoArmed = 0;
  card.daub[i] = true;
  cabSave();
  const was = bingo.lines;
  bingo.lines = bingoLinesAll();
  if (bingo.lines > was) { SFX.seven(); bingoSay('Line ' + bingo.lines + '.', 'Keep going \u2014 every line adds.'); }
  else SFX.swap();
  bingoRender();
}

function bingoFinish() {
  // nothing is lost to a missed tap: everything called is daubed at the end
  for (const n of bingo.drawn) bingoDaubNumber(n);
  bingo.over = true; bingo.running = false; dockTurn();
  // EACH CARD IS PAID ON ITS OWN LADDER. Pooling the lines across cards and
  // paying the total once would quietly change the return: the ladder is
  // steep, so three cards with one line each are not one card with three.
  let won = 0, total = 0;
  for (const c of bingo.cards) {
    c.lines = bingoLinesDone(c);
    total += c.lines;
    won += Math.round(CFG.BINGO_BUYIN * bingoPayMult(c.lines));
  }
  bingo.lines = total;
  cabSave();
  if (won > 0) { bankEarn(won); SFX.coins(2); } else SFX.wear();
  const n = bingo.cards.length, stake = bingo.stake || CFG.BINGO_BUYIN * n;
  const net = won - stake;
  const per = n > 1 ? ' across ' + n + ' cards' : '';
  bingoSay(total ? total + (total === 1 ? ' line' : ' lines') + per +
             ' \u2014 Ƶ' + won.toLocaleString()
           : 'No line this time.',
           won ? (net > 0 ? 'Up Ƶ' + net.toLocaleString() + ' on the buy-in.'
                          : 'Back Ƶ' + won.toLocaleString() + ' of a Ƶ' + stake.toLocaleString() + ' buy-in.')
               : 'Anything you were called stayed daubable to the end, so nothing was missed.',
           net > 0);
  bingoRender();
}

function bingoSay(a, b, up) {
  const n = document.getElementById('bingonet');
  n.textContent = a;
  n.className = up === true ? 'up' : up === false ? 'down' : '';
  document.getElementById('bingodet').textContent = b || '';
}

/* Which cells sit in a finished line, and in which order they light: the line
   sweeps across the card rather than all of it changing at once. */
function bingoLit(card) {
  const lit = {};
  for (const L of BINGO_LINES) if (L.every(i => card.daub[i])) L.forEach((i, k) => { if (!(i in lit)) lit[i] = k; });
  return lit;
}
// A ball wears its column's colour, as the balls in a hall do.
const BINGO_INK = ['#2f7be0', '#e2343f', '#7a8494', '#2f9e4c', '#e08a10'];
const bingoCol = n => Math.floor((n - 1) / 15);
// Three cards in play and a phone shows one, so each has a colour of its own and
// a small copy at the top that never scrolls away. Tap one to go to that card.
const BINGO_TINT = ['#7ec8ff', '#ffb866', '#9be88a'];
function bingoMinis() {
  const host = document.getElementById('bingominis'), n = bingo ? bingo.cards.length : 0;
  host.style.display = n > 1 ? '' : 'none';
  if (n < 2) { host.innerHTML = ''; return; }
  if (host.childElementCount !== n) {
    let h = '';
    for (let k = 0; k < n; k++) {
      h += '<button style="--cc:' + BINGO_TINT[k] + '" data-mini="' + k + '"><span class="dots" aria-hidden="true">';
      for (let row = 0; row < 5; row++) for (let col = 0; col < 5; col++) h += '<i data-m="' + bIdx(col, row) + '"></i>';
      h += '</span><span class="mt"></span></button>';
    }
    host.innerHTML = h;
    host.querySelectorAll('[data-mini]').forEach(b => b.addEventListener('click', () => {
      const s = document.getElementById('bingoScreen'), g = document.querySelector('.bgrid[data-card="' + b.dataset.mini + '"]');
      if (g) s.scrollTo({ top: s.scrollTop + g.getBoundingClientRect().top - s.getBoundingClientRect().top - host.offsetHeight - 2, behavior: 'smooth' });
    }));
  }
  host.querySelectorAll('[data-mini]').forEach(b => {
    const k = +b.dataset.mini, card = bingo.cards[k], lit = bingoLit(card), L = bingoLinesDone(card);
    b.querySelectorAll('[data-m]').forEach(d => { const i = +d.dataset.m; d.className = i in lit ? 'ln' : card.daub[i] ? 'on' : ''; });
    b.querySelector('.mt').innerHTML = 'Card ' + (k + 1) + '<br>' + L + (L === 1 ? ' line' : ' lines');
    b.setAttribute('aria-label', 'Go to card ' + (k + 1) + ', ' + L + (L === 1 ? ' line' : ' lines'));
  });
}

function bingoRender() {
  const host = document.getElementById('bingogrid');
  const n = bingo ? bingo.cards.length : 1;
  // one grid per card, rebuilt only when the COUNT changes
  if (host.childElementCount !== n) {
    let html = '';
    for (let k = 0; k < n; k++) {
      html += '<div class="bgrid' + (n > 1 ? ' many" style="--cc:' + BINGO_TINT[k] : '') + '" data-card="' + k + '">';
      if (n > 1) html += '<div class="bcap">Card ' + (k + 1) + '</div>';
      for (const c of BINGO_COLS) html += '<div class="bh">' + c + '</div>';
      for (let row = 0; row < 5; row++) for (let col = 0; col < 5; col++)
        html += '<button class="bc" data-bi="' + bIdx(col, row) + '"></button>';
      html += '</div>';
    }
    host.innerHTML = html;
    host.querySelectorAll('.bgrid').forEach(g => {
      const ci = +g.dataset.card;
      g.querySelectorAll('[data-bi]').forEach(b =>
        b.addEventListener('click', () => bingoTap(ci, +b.dataset.bi)));
    });
  }
  host.querySelectorAll('.bgrid').forEach(g => {
    const ci = +g.dataset.card, card = bingo ? bingo.cards[ci] : null, lit = card ? bingoLit(card) : {};
    const newest = bingo && !bingo.over && bingo.drawn.length ? bingo.drawn[bingo.drawn.length - 1] : -1;
    // the grid is laid out row-major in the DOM; the cells are column-major
    g.querySelectorAll('[data-bi]').forEach(b => {
      const i = +b.dataset.bi;
      const free = card ? card.cells[i] === 0 : i === bIdx(2, 2);
      const called = bingo && bingo.drawn.indexOf(card.cells[i]) >= 0;
      b.textContent = !card ? '' : free ? 'FREE' : String(card.cells[i]);
      b.className = 'bc' + (card && card.daub[i] ? ' on' : '') +
                    (called && card && !card.daub[i] ? ' ready' : '') + (free ? ' free' : '') +
                    (card && card.daub[i] && card.cells[i] === newest ? ' new' : '') + (i in lit ? ' ln' : '');
      b.style.setProperty('--k', i in lit ? lit[i] : 0);
      // The stamp is a symbol of the set, turned a little differently cell to cell.
      if (card && card.daub[i]) b.style.setProperty('--daub', stampMask(theme.symbols, bingoStamp(), (i + ci * 3) % 8));
      b.disabled = !card || bingo.over || card.daub[i];
      b.setAttribute('aria-label', !card ? 'empty' :
        'Card ' + (ci + 1) + ', ' + (free ? 'free centre' : 'number ' + card.cells[i]) +
        (card.daub[i] ? ', daubed' : called ? ', called' : ', not called'));
    });
  });
  const last = bingo && bingo.drawn.length ? bingo.drawn[bingo.drawn.length - 1] : null;
  const ball = document.getElementById('bingoball');
  if (last === null) { ball.innerHTML = '<span></span>'; ball.style.setProperty('--ink-b', '#7a8494'); ball.setAttribute('aria-label', 'No ball yet'); }
  else {
    ball.innerHTML = '<span><small>' + BINGO_COLS[bingoCol(last)] + '</small>' + last + '</span>';
    ball.style.setProperty('--ink-b', BINGO_INK[bingoCol(last)]); ball.setAttribute('aria-label', BINGO_COLS[bingoCol(last)] + ' ' + last);
  }
  // THE BALL DROPS rather than appearing. One class, removed and re-added, so
  // a number that is called twice in a row still plays -- without the reflow
  // in between the browser coalesces the two and nothing moves.
  if (bingo && bingo.ball !== last) {
    bingo.ball = last;
    ball.classList.remove('drop');
    void ball.offsetWidth;
    if (last !== null) ball.classList.add('drop');
    // the three before it, shuffling along the rail to make room
    document.getElementById('bingorail').innerHTML = bingo.drawn.slice(-4, -1).reverse().map(n => '<i style="--ink-b:' + BINGO_INK[bingoCol(n)] + '"><span>' + n + '</span></i>').join('');
    houseCaller(last);
  } else { houseCaller(); if (!bingo) document.getElementById('bingorail').innerHTML = ''; }
  bingoMinis();
  document.getElementById('bingocount').textContent = bingo ?
    'Ball ' + bingo.drawn.length + ' of ' + bingo.balls : '';
  const called = document.getElementById('bingocalled');
  called.textContent = bingo ? bingo.drawn.slice().sort((a, b) => a - b).join('  ') : '';
  const want = bingoCards();
  const nb = document.getElementById('bingonew');
  dockSwap(nb, !!(bingo && !bingo.over), 'bingodock', 'bingomore');
  nb.textContent =
    bingoArmed ? 'Tap again to abandon' :
    bingo && !bingo.over ? (bingo.cards.length > 1 ? 'Abandon these cards' : 'Abandon this card')
    : (want === 1 ? 'New card \u2014 Ƶ' : want + ' new cards \u2014 Ƶ') +
      (CFG.BINGO_BUYIN * want).toLocaleString();
  const pb = document.getElementById('bingopause');
  pb.style.display = bingo && !bingo.over ? '' : 'none';
  pb.textContent = bingo && bingo.running ? 'Pause the draw' : 'Resume';
  for (const b of document.querySelectorAll('#bingocards [data-bcards]'))
    b.setAttribute('aria-pressed', String(+b.dataset.bcards === want));
  document.querySelector('#stampb i').style.setProperty('--daub', stampMask(theme.symbols, bingoStamp(), 3));
}

// How many cards the next buy-in gets. Changing it never reaches a game
// already running, the same way the draw length cannot.
function bingoSetCards(n) {
  n = Math.min(CFG.BINGO_CARDS_MAX, Math.max(1, n | 0));
  BANK.bcards = n; bankSave();
  bingoRender();
  if (!bingo || bingo.over)
    bingoSay(n === 1 ? 'One card.' : n + ' cards, one draw.',
             n === 1 ? 'A card is Ƶ' + CFG.BINGO_BUYIN.toLocaleString() + '.'
                     : 'Each is a separate Ƶ' + CFG.BINGO_BUYIN.toLocaleString() +
                       ' buy-in, paid on its own.');
}

/* ---------- the stamp ----------
   Any of the set's six symbols. The pick is kept for each set by itself, so
   changing your look and coming back finds the stamp you left. */
const STAMP_KEY = () => SAVE_KEY + '.stamp';
let bingoStamps = null;
function bingoStamp() {
  if (!bingoStamps) {
    let o = null; try { o = JSON.parse(localStorage.getItem(STAMP_KEY()) || 'null'); } catch (e) { /* ignore */ }
    bingoStamps = o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  }
  const i = bingoStamps[theme.symbols];
  return i >= 0 && i < 6 && i % 1 === 0 ? +i : STAMP_OF[theme.symbols] || 0;
}
function bingoStampPick(i) {
  bingoStamp(); bingoStamps[theme.symbols] = i;
  try { localStorage.setItem(STAMP_KEY(), JSON.stringify(bingoStamps)); } catch (e) { /* ignore */ }
  SFX.swap(); bingoStampOpen(false); bingoRender(); bingoSyncCtl();
}
function bingoStampOpen(on) {
  const host = document.getElementById('stamps'), b = document.getElementById('stampb');
  host.classList.toggle('on', on); b.setAttribute('aria-expanded', String(on)); host.innerHTML = '';
  if (!on) return;
  SYMBOLSETS[theme.symbols].names.forEach((name, i) => {
    const s = document.createElement('button'), m = document.createElement('i');
    m.style.setProperty('--daub', stampMask(theme.symbols, i, 3)); s.append(m);
    s.setAttribute('aria-label', name + ' stamp'); s.setAttribute('aria-pressed', String(i === bingoStamp()));
    s.addEventListener('click', () => bingoStampPick(i)); host.append(s);
  });
}
document.getElementById('stampb').addEventListener('click', () => { initAudio(); bingoStampOpen(!document.getElementById('stamps').classList.contains('on')); });

function bingoBuildPaytable() {
  bingoStampOpen(false);
  const t = document.getElementById('bingopay');
  const m = bingoMode(), pays = m.pays;
  const keys = Object.keys(pays).map(Number).sort((a, b) => a - b);
  const top = keys[keys.length - 1];
  let html = '<tr><td><b>Lines</b></td><td class="m">Pays</td></tr>';
  for (const k of keys)
    html += '<tr><td>' + (k === top ? k + ' or more' : k === 1 ? 'one line' : k + ' lines') +
            '</td><td class="m">' + pays[k] + '×</td></tr>';
  const floor = keys[0];
  html += '<tr><td>' + (floor === 1 ? 'no line' : 'under ' + floor + ' lines') +
          '</td><td class="m">nothing</td></tr>';
  t.innerHTML = html;
  document.getElementById('bingortp').textContent =
    'A card is Ƶ' + CFG.BINGO_BUYIN.toLocaleString() + ' and the table is in multiples of it. ' +
    'Computed exactly rather than simulated, a ' + bingoBalls() + ' ball draw returns ' + m.rtp +
    '% and pays on ' + m.hit + '% of cards. Rows, columns and both diagonals all count, so twelve lines are ' +
    'available and the centre is free.' +
    (floor > 1 ? ' On a draw this long a single line turns up on nearly a third of cards, so it takes ' +
      floor + ' to be paid.' : '');
}

function bingoSyncCtl() {
}

// The draw-length picker, shown only once the unlock is bought.
function bingoBuildDraw() {
  const box = document.getElementById('drawbox');
  if (!box) return;
  const own = BANK.owned && BANK.owned.indexOf('draw') >= 0;
  box.style.display = own ? '' : 'none';
  if (!own) return;
  const row = document.getElementById('drawrow');
  row.innerHTML = '';
  for (const n of CFG.BINGO_BALL_CHOICES) {
    const m = CFG.BINGO_MODES[n];
    const b = document.createElement('button');
    const on = bingoBalls() === n;
    b.textContent = n + ' balls';
    b.setAttribute('aria-pressed', String(on));
    b.disabled = !!(bingo && !bingo.over);
    b.addEventListener('click', () => {
      BANK.balls = n; bankSave(); SFX.swap();
      bingoBuildPaytable(); bingoBuildDraw(); bingoRender();
    });
    row.appendChild(b);
  }
  document.getElementById('drawnote').textContent =
    CFG.BINGO_BALL_CHOICES.map(n => n + ': pays on ' + CFG.BINGO_MODES[n].hit + '% of cards').join(' · ') +
    '. They return ' + CFG.BINGO_BALL_CHOICES.map(n => CFG.BINGO_MODES[n].rtp + '%').join(', ') +
    ' in that order — close on purpose, so the draw length is a choice about how the Ƶash ' +
    'arrives rather than how much. Close is not identical, so each is listed.';
}
