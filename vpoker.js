"use strict";

/* ============================ video poker ============================
   Jacks or better, one deck of 52, shuffled for every hand. The suits are the
   first four symbols of whatever set is being worn.

   The stake leaves on the deal and the five cards that could replace yours are
   already chosen by then, so the hand is saved as it is played: reloading can
   neither lose the stake nor change what comes. */
const VP_KEY = () => SAVE_KEY + '.vp';
const VP_NAMES = ['No pair', 'Jacks or better', 'Two pair', 'Three of a kind', 'Straight', 'Flush',
                  'Full house', 'Four of a kind', 'Straight flush', 'Royal flush'];
const CARD_NAMES = ['Ace', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'Jack', 'Queen', 'King'];
let vp = null;            // { cards, next, held, stake, phase: hold | draw | done, cat }
let vpTok = 0;

function vpSave() {
  try {
    if (vp) localStorage.setItem(VP_KEY(), JSON.stringify(vp)); else localStorage.removeItem(VP_KEY());
  } catch (e) { /* ignore */ }
}
function vpLoad() {
  let o = null;
  try { o = JSON.parse(localStorage.getItem(VP_KEY()) || 'null'); } catch (e) { return; }
  const cards = a => Array.isArray(a) && a.length === 5 &&
    a.every(c => c && c.r >= 0 && c.r < 13 && c.s >= 0 && c.s < 4 && c.r % 1 === 0 && c.s % 1 === 0);
  if (!o || !cards(o.cards) || !cards(o.next) || !Array.isArray(o.held) || o.held.length !== 5) return;
  if (CFG.SLOT_STAKES.indexOf(o.stake) < 0 || ['hold', 'draw', 'done'].indexOf(o.phase) < 0) return;
  vp = o;
  if (vp.phase === 'draw') vpSettle();     // closed while the cards were turning
}

function vpDeal() {
  if (dockSettling() || (vp && vp.phase !== 'done')) return;
  initAudio();
  const stake = BANK.vstake;
  houseStake(CFG.SLOT_STAKES[0]);
  if (!bankSpend(stake)) {
    vpSay('$' + stake.toLocaleString() + ' is more than the wallet holds.', 'Pick a smaller bet. The match board is always free.');
    return;
  }
  const deck = [];
  for (let r = 0; r < 13; r++) for (let s = 0; s < 4; s++) deck.push({ r, s });
  for (let i = 0; i < 10; i++) {            // ten cards are all a hand can use
    const j = i + rnd(52 - i), t = deck[i]; deck[i] = deck[j]; deck[j] = t;
  }
  vp = { cards: deck.slice(0, 5), next: deck.slice(5, 10), held: [false, false, false, false, false],
         stake: stake, phase: 'hold', cat: 0 };
  vpSave(); SFX.swap();
  const c = pkHand(vp.cards);
  vpSay(c ? VP_NAMES[c] + ' already.' : 'Tap the cards to keep.', c ? 'Tap the cards to keep, then draw.' : 'The rest are swapped when you draw. Hint picks the best ones, free.');
  vpRender([0, 1, 2, 3, 4]);
}
function vpHold(i) {
  if (!vp || vp.phase !== 'hold') return;
  initAudio();
  vp.held[i] = !vp.held[i];
  SFX.tick(); vpSave(); vpRender();
}
function vpHint() {
  if (!vp || vp.phase !== 'hold') return;
  initAudio();
  const b = pkBestHold(vp.cards, CFG.VP_PAYS), n = pkBits(b.mask);
  vp.held = vp.held.map((h, i) => !!(b.mask >> i & 1));
  SFX.tick(); vpSave();
  vpSay(n === 5 ? 'Keep all five.' : n ? 'Keep the ' + (n === 1 ? 'marked card.' : n + ' marked cards.') : 'Swap all five.',
        'That is the best play, worked out exactly. You can still change it.');
  vpRender();
}
function vpDraw() {
  if (!vp || vp.phase !== 'hold') return;
  initAudio();
  const turned = [];
  for (let i = 0; i < 5; i++) if (!vp.held[i]) { vp.cards[i] = vp.next[i]; turned.push(i); }
  vp.phase = 'draw';
  vpSave(); SFX.swap();
  vpSay(turned.length ? 'Drawing\u2026' : 'Keeping all five.', '');
  vpRender(turned);
  // the money and the words wait for the last card to turn
  setTimeout(vpSettle, turned.length ? (turned.length - 1) * 110 + 380 : 150);
}
function vpSettle() {
  if (!vp || vp.phase !== 'draw') return;
  vp.phase = 'done'; dockTurn();
  vp.cat = pkHand(vp.cards);
  const won = CFG.VP_PAYS[vp.cat] * vp.stake, net = won - vp.stake, $ = n => '$' + Math.abs(n).toLocaleString();
  vpSave();
  if (won) bankEarn(won);
  // jacks or better hands the stake back and nothing more: that is even, not a win
  if (!won) { vpSay('No pair \u00b7 \u2212' + $(net), 'A pair of jacks or higher gets the bet back.', 'down'); SFX.wear(); }
  else if (!net) { vpSay(VP_NAMES[vp.cat] + ' \u00b7 Even', $(won) + ' back on a ' + $(vp.stake) + ' bet.'); SFX.tick(); }
  else {
    vpSay(VP_NAMES[vp.cat] + ' \u00b7 +' + $(net), $(won) + ' back on a ' + $(vp.stake) + ' bet.', 'up');
    if (vp.cat >= PK_QUADS) SFX.jackpot(); else if (vp.cat >= PK_STRAIGHT) SFX.seven(); else SFX.coins(1);
  }
  vpRender();
}

/* ---------- the screen ---------- */
function vpSay(head, detail, cls) {
  const n = document.getElementById('vpnet');
  n.textContent = head; n.className = cls || '';
  document.getElementById('vpdet').textContent = detail || '';
}
function vpPaint(i, up) {
  const b = document.getElementById('vpcards').children[i], cv = b && b.firstChild;
  if (!cv || !cv.clientWidth) return;
  const d = dpr2(), w = cv.clientWidth, h = cv.clientHeight;
  cv.width = w * d; cv.height = h * d;
  const g = cv.getContext('2d');
  g.setTransform(d, 0, 0, d, 0, 0);
  paintCard(g, vp ? vp.cards[i] : null, 1.5, 1.5, w - 3, h - 3, up && !!vp);
}
let vpTurning = [];       // cards still face down in the flip under way
function vpRender(turn) {
  if (turn) {
    const tok = ++vpTok;
    vpTurning = turn.slice();
    turn.forEach((i, k) => setTimeout(() => {
      const b = document.getElementById('vpcards').children[i];
      if (tok !== vpTok || !b) return;
      b.classList.remove('flip'); void b.offsetWidth; b.classList.add('flip');
      SFX.tick();
      setTimeout(() => {                    // edge-on: the moment to change faces
        if (tok !== vpTok) return;
        vpTurning = vpTurning.filter(x => x !== i);
        vpPaint(i, true);
      }, 150);
    }, k * 110));
  }
  const live = !!vp && vp.phase === 'hold', cards = document.getElementById('vpcards').children;
  for (let i = 0; i < cards.length; i++) {
    const held = !!vp && vp.held[i] && vp.phase !== 'done', c = vp && vp.cards[i];
    vpPaint(i, vpTurning.indexOf(i) < 0);
    cards[i].disabled = !live;
    cards[i].classList.toggle('held', held);
    cards[i].setAttribute('aria-pressed', String(held));
    cards[i].setAttribute('aria-label', c ? CARD_NAMES[c.r] + ' of ' + symName(c.s) + (held ? ', keeping' : '') : 'Card ' + (i + 1) + ', face down');
  }
  const now = !vp || vpTurning.length || vp.phase === 'draw' ? 0 : vp.phase === 'hold' ? pkHand(vp.cards) : vp.cat;
  const stake = vp && vp.phase !== 'done' ? vp.stake : BANK.vstake;
  document.getElementById('vptable').innerHTML = VP_NAMES.map((n, k) => k
    ? '<tr' + (k === now ? ' class="now"' : '') + '><td>' + n + '</td><td class="m">$' + (CFG.VP_PAYS[k] * stake).toLocaleString() + '</td></tr>' : '').reverse().join('');
  document.querySelectorAll('#vpstakes button').forEach(b => {
    b.disabled = !!vp && vp.phase !== 'done';
    b.setAttribute('aria-pressed', String(+b.dataset.v === stake));
  });
  const main = document.getElementById('vpmain');
  main.disabled = !!vp && vp.phase === 'draw';
  main.textContent = vp && vp.phase !== 'done' ? 'DRAW' : 'DEAL \u00b7 $' + BANK.vstake.toLocaleString();
  document.getElementById('vphint').disabled = !live;
  // the table lights what you were dealt only once you can see it
  if (turn && live) { const tok = vpTok; setTimeout(() => { if (tok === vpTok) vpRender(); }, turn.length * 110 + 200); }
}
function vpBuild() {
  const row = document.getElementById('vpstakes');
  if (!row.childElementCount) {
    row.innerHTML = CFG.SLOT_STAKES.map(n => '<button data-v="' + n + '">BET<b>$' + n.toLocaleString() + '</b></button>').join('');
    row.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      BANK.vstake = +b.dataset.v; bankSave(); SFX.swap(); vpRender();
    }));
    const host = document.getElementById('vpcards');
    host.innerHTML = '<button class="vpc"><canvas></canvas><span>KEEP</span></button>'.repeat(5);
    [...host.children].forEach((b, i) => b.addEventListener('click', () => vpHold(i)));
    document.getElementById('vphint').addEventListener('click', vpHint);
    document.getElementById('vpmain').addEventListener('click', () => vp && vp.phase === 'hold' ? vpDraw() : vpDeal());
    const R = CFG.VP_RETURN;
    document.getElementById('vprtp').textContent =
      'Returns ' + R.best.toFixed(2) + '% over time with the best play, which is what Hint shows. Keeping only pairs, ' +
      'four of a suit and face cards returns ' + R.plain.toFixed(2) + '%. Something lands on ' + R.hit +
      '% of hands, but only ' + R.ahead + '% come out ahead, because jacks or better just hands the bet back.';
  }
  vpTok++; vpTurning = [];
  if (vp && vp.phase === 'hold') vpSay('Your hand is still here.', 'Tap the cards to keep, then draw.');
  vpRender();
}
