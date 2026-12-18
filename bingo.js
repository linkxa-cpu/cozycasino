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

function bingoLinesDone() {
  let n = 0;
  for (const L of BINGO_LINES) if (L.every(i => bingo.daub[i])) n++;
  return n;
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

function bingoCanAfford() { return BANK.wallet >= CFG.BINGO_BUYIN; }

// As with the dice: one tap used to abandon the card and buy another.
let bingoArmed = 0;
function bingoDisarm() { if (bingoArmed) { bingoArmed = 0; bingoRender(); } }

function bingoNew() {
  initAudio();
  if (bingo && !bingo.over && !bingoArmed) {
    bingoArmed = 1;
    bingoRender();
    bingoSay('Abandon this card? The $' + CFG.BINGO_BUYIN.toLocaleString() + ' is already spent and does not come back.',
             'Tap again to abandon it, or tap anything else to keep playing.');
    setTimeout(bingoDisarm, 5000);
    return;
  }
  bingoArmed = 0;
  houseStake(CFG.BINGO_BUYIN);
  if (!bingoCanAfford()) {
    bingoSay('A card costs $' + CFG.BINGO_BUYIN.toLocaleString() + ', which is more than the wallet holds.',
             'The match board is always free, and it pays.');
    return;
  }
  if (!bingoSpendOk()) return;
  const cells = bingoCard();
  const daub = new Array(25).fill(false);
  daub[bIdx(2, 2)] = true;
  const pool = [];
  for (let n = 1; n <= 75; n++) pool.push(n);
  for (let i = pool.length - 1; i > 0; i--) { const j = rnd(i + 1); const t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
  // the draw length is fixed at purchase, so changing it mid-card cannot reach it
  bingo = { cells: cells, daub: daub, pool: pool, drawn: [], at: 0, t: 0, over: false,
            lines: 0, running: true, balls: bingoBalls() };
  SFX.swap();
  bingoSay('Card bought. ' + bingoBalls() + ' balls.', 'Numbers daub themselves as they are called — nothing to keep up with.');
  bingoRender();
}
function bingoSpendOk() { return bankSpend(CFG.BINGO_BUYIN); }

// Driven from the frame loop, like every other cabinet, so pausing is free.
function bingoStep(dt) {
  if (!bingo || bingo.over || !bingo.running) return;
  bingo.t += dt;
  if (bingo.t < CFG.BINGO_BALL_MS) return;
  bingo.t = 0;
  if (bingo.at >= bingo.balls) { bingoFinish(); return; }
  const n = bingo.pool[bingo.at++];
  bingo.drawn.push(n);
  if (CFG.BINGO_AUTO) bingoDaubNumber(n);   // always: a missed daub was never a decision
  SFX.tick();
  bingoRender();
}

function bingoDaubNumber(n) {
  for (let i = 0; i < 25; i++) if (bingo.cells[i] === n) bingo.daub[i] = true;
  cabSave();
}

// A cell can be daubed whenever its number has been called, however long ago.
function bingoTap(i) {
  if (!bingo || bingo.over) return;
  if (bingo.daub[i]) return;
  if (bingo.drawn.indexOf(bingo.cells[i]) < 0) { SFX.refuse(); return; }
  bingoArmed = 0;
  bingo.daub[i] = true;
  cabSave();
  const was = bingo.lines;
  bingo.lines = bingoLinesDone();
  if (bingo.lines > was) { SFX.seven(); bingoSay('Line ' + bingo.lines + '.', 'Keep going — every line adds.'); }
  else SFX.swap();
  bingoRender();
}

function bingoFinish() {
  // nothing is lost to a missed tap: everything called is daubed at the end
  for (const n of bingo.drawn) bingoDaubNumber(n);
  bingo.lines = bingoLinesDone();
  bingo.over = true; bingo.running = false;
  cabSave();
  const mult = bingoPayMult(bingo.lines);
  const won = Math.round(CFG.BINGO_BUYIN * mult);
  if (won > 0) { bankEarn(won); SFX.coins(2); } else SFX.wear();
  const net = won - CFG.BINGO_BUYIN;
  bingoSay(bingo.lines ? bingo.lines + (bingo.lines === 1 ? ' line' : ' lines') +
             ' — $' + won.toLocaleString() + ' at ' + mult + '×'
           : 'No line this time.',
           won ? (net > 0 ? 'Up $' + net.toLocaleString() + ' on the card.'
                          : 'Back $' + won.toLocaleString() + ' of a $' + CFG.BINGO_BUYIN.toLocaleString() + ' card.')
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

function bingoRender() {
  const grid = document.getElementById('bingogrid');
  if (!grid.childElementCount) {
    let html = '';
    for (const c of BINGO_COLS) html += '<div class="bh">' + c + '</div>';
    for (let row = 0; row < 5; row++) for (let col = 0; col < 5; col++)
      html += '<button class="bc" data-bi="' + bIdx(col, row) + '"></button>';
    grid.innerHTML = html;
    grid.querySelectorAll('[data-bi]').forEach(b =>
      b.addEventListener('click', () => bingoTap(+b.dataset.bi)));
  }
  // the grid is laid out row-major in the DOM; the cells are column-major
  grid.querySelectorAll('[data-bi]').forEach(b => {
    const i = +b.dataset.bi;
    const free = bingo ? bingo.cells[i] === 0 : i === bIdx(2, 2);
    const called = bingo && bingo.drawn.indexOf(bingo.cells[i]) >= 0;
    b.textContent = !bingo ? '' : free ? 'FREE' : String(bingo.cells[i]);
    b.className = 'bc' + (bingo && bingo.daub[i] ? ' on' : '') +
                  (called && bingo && !bingo.daub[i] ? ' ready' : '') + (free ? ' free' : '');
    // A daub is a blot, not a filled square -- the same shape the scratchers
    // use, seeded off the cell so no two sit identically.
    if (bingo && bingo.daub[i]) b.style.setProperty('--daub', daubMask(i % 8));
    b.disabled = !bingo || bingo.over || bingo.daub[i];
    b.setAttribute('aria-label', !bingo ? 'empty' :
      (free ? 'Free centre' : 'Number ' + bingo.cells[i]) +
      (bingo.daub[i] ? ', daubed' : called ? ', called — tap to daub' : ', not called'));
  });
  const last = bingo && bingo.drawn.length ? bingo.drawn[bingo.drawn.length - 1] : null;
  document.getElementById('bingoball').textContent = last === null ? '—' :
    BINGO_COLS[Math.floor((last - 1) / 15)] + ' ' + last;
  document.getElementById('bingocount').textContent = bingo ?
    bingo.drawn.length + ' / ' + bingo.balls + ' balls · ' +
    (bingo.over ? bingo.lines : bingoLinesDone()) + ' lines' : '';
  const called = document.getElementById('bingocalled');
  called.textContent = bingo ? bingo.drawn.slice().sort((a, b) => a - b).join('  ') : '';
  document.getElementById('bingonew').textContent =
    bingoArmed ? 'Tap again to abandon' :
    bingo && !bingo.over ? 'Abandon this card' : 'New card — $' + CFG.BINGO_BUYIN.toLocaleString();
  const pb = document.getElementById('bingopause');
  pb.style.display = bingo && !bingo.over ? '' : 'none';
  pb.textContent = bingo && bingo.running ? 'Pause the draw' : 'Resume';
}

function bingoBuildPaytable() {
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
    'A card is $' + CFG.BINGO_BUYIN.toLocaleString() + ' and the table is in multiples of it. ' +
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
    ' in that order — close on purpose, so the draw length is a choice about how the money ' +
    'arrives rather than how much. Close is not identical, so each is listed.';
}
