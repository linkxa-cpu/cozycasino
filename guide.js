"use strict";

/* ============================ the match board's "?" ============================
   What makes each special, what it does, and what two of them do together.
   Every picture is worked out by the same functions the board plays by, on a
   small board of its own, so the guide cannot say one thing and the game do
   another. Drawn when it is opened, in whatever look is being worn. */
const guideEl = id => document.getElementById(id);

// a board laid out by hand: no symbol twice in a row, one clearly the commonest
function guideDemo(put) {
  const b = [];
  for (let i = 0; i < NCELL; i++) { const c = colOf(i), r = rowOf(i); b.push({ kind: 'sym', sym: (c * 5 + r * 3) % 8 < 2 ? 0 : 1 + (c + r * 2) % (CFG.SYMS - 1) }); }
  for (const [c, r, k] of put) b[idx(c, r)] = { kind: k };
  return b;
}
// ask the real rules what they would clear there, and put the real board back
function guideAsk(demo, f) {
  const was = board, wc = covers; board = demo; covers = new Array(NCELL).fill(0);
  try { return f(); } finally { board = was; covers = wc; }
}
function guideCv(w, h, label, paint) {
  const cv = document.createElement('canvas'), d = dpr2(), g = cv.getContext('2d');
  cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.width = w + 'px'; cv.style.height = h + 'px';
  cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', label); g.setTransform(d, 0, 0, d, 0, 0); paint(g); return cv;
}
// the board with everything that goes lit up, and everything that stays faded
function guideBoard(demo, cells, label) {
  const u = 16, W = u * COLS + 8, on = new Set(cells), P = pal();
  return guideCv(W, u * ROWS + 8, label, g => {
    g.fillStyle = P.table; roundRect(g, 0, 0, W, u * ROWS + 8, 7); g.fill();
    for (let i = 0; i < NCELL; i++) {
      const x = 4 + colOf(i) * u, y = 4 + rowOf(i) * u, p = demo[i];
      if (on.has(i)) { g.fillStyle = P.gold; g.fillRect(x + .5, y + .5, u - 1, u - 1); }
      g.globalAlpha = on.has(i) ? 1 : .3;
      if (p.kind === 'sym') drawSymbol(g, p.sym, x + u / 2, y + u / 2, u * .86);
      g.globalAlpha = 1;
    }
    // the specials last and larger, or they are lost at this size
    for (let i = 0; i < NCELL; i++) if (demo[i].kind !== 'sym') { const x = 4 + (colOf(i) + .5) * u, y = 4 + (rowOf(i) + .5) * u; g.fillStyle = P.table; g.fillRect(x - u / 2, y - u / 2, u, u); drawSpecial(g, demo[i].kind, x, y, u * 1.12, 0); }
  });
}
const guideIcon = (k, s) => guideCv(s, s, SPECIAL_NAME(k), g => drawSpecial(g, k, s / 2, s / 2, s * .92, 0));
// the tiles you line up, as a little drawing of the shape
function guideShape(rows, label) {
  const w = Math.max(...rows.map(r => r.length)), u = Math.min(24, 128 / w), W = w * u, H = rows.length * u;
  return guideCv(W, H, label, g => rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === 'o') drawSymbol(g, 0, (x + .5) * u, (y + .5) * u, u * .94); })));
}
function guideRow(pic, icons, title, text) {
  const d = document.createElement('div'), t = document.createElement('div'), h = document.createElement('b'), p = document.createElement('p'), s = document.createElement('span');
  d.className = 'grow' + (icons.length === 1 ? ' gone' : ''); pic.classList.add('gpic'); s.className = 'gic'; for (const k of icons) s.append(guideIcon(k, 34));
  h.textContent = title; p.textContent = text; t.append(s, h, p); d.append(pic, t); return d;
}
function guideMake(shape, kind, text) {
  const d = document.createElement('div'), t = document.createElement('div'), h = document.createElement('b'), p = document.createElement('p'), box = document.createElement('div');
  d.className = 'grow gone'; box.className = 'gpic gshape'; box.append(shape);
  h.textContent = SPECIAL_NAME(kind).replace(/^b/, 'B'); p.textContent = text;
  const s = document.createElement('span'); s.className = 'gic'; s.append(guideIcon(kind, 40)); t.append(s, h, p); d.append(box, t); return d;
}
function guideBuild() {
  const host = guideEl('guidelist'); host.innerHTML = '';
  const head = (t, sub) => { const h = document.createElement('h3'); h.textContent = t; host.append(h); if (sub) { const p = document.createElement('p'); p.textContent = sub; host.append(p); } };
  head('HOW TO MAKE THEM', 'Three in a line clears. Bigger shapes leave something behind.');
  host.append(
    guideMake(guideShape(['oooo'], 'four in a line'), 'bar1', 'Four in a line.'),
    guideMake(guideShape(['ooo', 'ooo'], 'a two by three block'), 'bomb', 'A block, two by three.'),
    guideMake(guideShape(['ooo', 'o..', 'o..'], 'an L of five'), 'bar2', 'An L, a T or a plus.'),
    guideMake(guideShape(['oooo', 'o...', 'o...', 'o...'], 'an L of seven'), 'bar3', 'A bigger one: seven tiles or more.'),
    guideMake(guideShape(['ooooo'], 'five in a line'), 'seven', 'Five in a line.'));

  head('WHAT EACH ONE DOES', 'Swap it with any tile beside it to set it off.');
  const one = (k, title, text, other) => { const D = guideDemo([[3, 4, k]]); host.append(guideRow(guideBoard(D, guideAsk(D, () => specialCells(k, idx(3, 4), other)), title), [k], title, text)); };
  one('bomb', 'Bomb', 'Clears the tiles all around it.');
  one('bar2', 'Double BAR', 'Clears its whole row.');
  one('bar3', 'Triple BAR', 'Clears every tile of the kind you swap it with.', { kind: 'sym', sym: 0 });
  const words = (icons, title, text) => { const d = guideRow(guideIcon(icons[icons.length - 1], 72), [], title, text); d.classList.add('gword'); host.append(d); };
  words(['bar1'], 'Single BAR', 'Does nothing alone. Slide it beside another BAR and they join.');
  for (const [a, b, c] of [['bar1', 'bar1', 'bar2'], ['bar2', 'bar1', 'bar3'], ['bar3', 'bar1', 'seven']]) {
    const d = document.createElement('div'); d.className = 'gsum';
    const sign = t => { const s = document.createElement('span'); s.textContent = t; return s; };
    d.append(guideIcon(a, 50), sign('+'), guideIcon(b, 50), sign('='), guideIcon(c, 50)); host.append(d);
  }
  words(['seven'], 'Lucky 7', 'Spins the board like a slot machine. ' + 'Tap each reel to stop it.' + (dayGame ? ' On today\u2019s board they land in the same place for everyone.' : '') + ' No blast can touch a 7.');

  head('SWAP TWO TOGETHER', 'The best moves on the board. Tiles cleared this way count double.');
  const two = (a, b, title, text) => { const D = guideDemo([[3, 3, a], [3, 4, b]]); host.append(guideRow(guideBoard(D, guideAsk(D, () => comboBlast(a, b, idx(3, 4)).cells), title), [a, b], title, text)); };
  two('bar3', 'bar3', 'Two Triples', 'The whole board goes.');
  two('bar3', 'bomb', 'Triple and bomb', 'Every one of the most common tile goes off, and takes its neighbors.');
  two('bar3', 'bar2', 'Triple and Double', 'A row, a column, and every one of the most common tile.');
  two('bar2', 'bar2', 'Two Doubles', 'A row and a column.');
  two('bar2', 'bomb', 'Double and bomb', 'Three rows.');
  two('bomb', 'bomb', 'Two bombs', 'A square five tiles wide.');
  words(['triple7'], 'Two Lucky 7s', 'The 777 jackpot: a big payout, and the whole board spins. Three 7s in a line pays even more.');

  head('COVERS', 'A gray cover hides a tile. Clear the tiles beside it, or match through it, and it wears away.');
}
/* ---------- the "?" in the bar ----------
   One place for every page's explanations. A few plain lines first, then
   whatever the page's own panels publish about what it pays. */
const HELP = {
  floor: ['COƵY CASINO', 'Everything here is free. Ƶ is play money: it cannot be bought, and it cannot be cashed in.', 'Play Match, Pusher or Solitaire to earn some. They cost nothing.', 'Pusher, Blackjack, Poker, Roulette, Bingo, Races and Keno can be played with other people. If nobody is there, you just play.', 'A face on a game is somebody playing it now. They can see yours too.', 'Every bet in any game but poker can win the jackpot. Tap it to see how.', 'Tap your picture for your account and icons. Sign in to keep your casino on every device.', 'No game gets harder or easier because of how you are doing. Every page says what it pays, here behind the ?.'],
  slot: ['SLOTS', 'Pick a bet and spin. Match the same symbol on three or more reels, starting from the left.'],
  rou: ['ROULETTE', 'Pick a chip, tap the bets you want, then spin. Undo takes the last one back.', 'Each spin one number turns gold. If the ball lands on it, winning bets pay double.'],
  dice: ['DICE', 'Roll, tap the dice you want to keep, and roll again. Then choose a box to score it in. Thirteen boxes make a card.'],
  bingo: ['BINGO', 'Buy one to three cards. Numbers stamp themselves. More lines pay more.'],
  scratch: ['SCRATCH CARDS', 'Match three of the same to win. Pull tabs come from a box of fifty that is refilled every day.'],
  blackjack: ['BLACKJACK', 'Get closer to 21 than the dealer without going over. Face cards are 10, an ace is 1 or 11.', 'Blackjack, an ace and a ten on the deal, pays 3 to 2. A tie gives your bet back.', 'Double: twice the bet for exactly one more card. Split: a pair becomes two hands.', 'The dealer stands on 17. Hint marks the best play.', 'With the best play it returns 99.81% over time.'],
  poker: ['POKER', 'Texas Hold’em. You get two cards of your own, and five are shared by everybody. The best five-card hand takes the pot.', 'Each round: check or call to stay in, raise to make it cost more, or fold to give up the hand.', 'Best to worst: straight flush, four of a kind, full house, flush, straight, three of a kind, two pair, pair, high card.', 'You sit down for one price, and that is all you can lose. Whatever is in front of you when you leave goes back in your wallet. The house takes nothing.', 'On your own, you play the dealer. He cannot see your cards. He leaves when somebody else sits down.', 'If you go away for a minute, you check or fold.'],
  big: ['PUSHER', 'Tap where you want a coin to drop. It is free, and everybody plays the same deck.', 'Whatever goes over the front goes to whoever dropped last.', 'Alone, play as long as you like. When somebody gets in line, you take turns of ten coins.', 'Every day you get 21 good coins of your own, then plain coins for as long as you like. Eleven more are added to the deck.', 'The deck rests when nobody is dropping. If others are in line and you stop for 30 seconds, the turn moves on.', 'A new day starts at 4 AM Eastern.'],
  solitaire: ['SOLITAIRE'], pusher: ['PUSHER', 'Tap where you want a coin to drop. Every coin that goes over the front is yours.', 'Sign in and you play the deck everybody shares.'],
  plinko: ['PLINKO', 'Tap anywhere along the top to drop a coin there.'], race: ['RACES', 'Pick a racer and a bet. Everyone who bet waves a flag for theirs.'], keno: ['KENO', 'Pick three to six numbers, then watch ten balls.'],
  people: ['PROFILE', 'Make up to three icons and pick which one is you.', 'With an account, your casino follows you to every device, and you can play with other people and be on the scoreboards. It is free and needs no email.', 'Write down the recovery code you are given. It is the only way back in if you forget your password.'],
  looks: ['LOOKS', 'Looks change the pictures, colors and music everywhere. They never change how a game plays.', 'One look is free to keep every month, and another is free to try on every day.', 'Tap a look to see it up close, hear its song, buy it or wear it.', 'Find a look by its name, or by what is in it: cat, food, holiday.'],
  scores: ['SCOREBOARD', 'Your score is what your first Match game of the day pays. Week and month add your days up. Jackpots shows the last ten winners.', 'You see other people’s scores for today once yours is in.', 'A new day starts at 4 AM Eastern.'],
  tables: ['LIVE TABLES', 'Sit at a table with people at it, or open your own.', 'Everyone sees a table that is open to everyone. The other kind needs your link.'], upgrades: ['UPGRADES']
};
function helpBuild(what) {
  if (what === 'pot') { guideEl('guidehead').textContent = 'JACKPOT'; guideEl('guidelist').innerHTML = ''; potHelp((tag, t) => { const e = document.createElement(tag); e.textContent = t; guideEl('guidelist').append(e); }); return; }
  const n = bp ? 'big' : screenNow === 'table' ? (lv && lv.game) || 'tables' : screenNow, list = guideEl('guidelist'); list.innerHTML = '';
  if (n === 'board') {
    guideEl('guidehead').textContent = 'MATCH'; guideBuild();
    const p = t => { const e = document.createElement('p'); e.textContent = t; return e; };
    list.prepend(p('Swap two tiles to match three or more, and fill the bar to clear the level. Every level makes your \u01b5ash Out worth more.'),
      p('Take the \u01b5ash Out whenever you like. If the board runs out of moves first, you keep ' + Math.round(upDeathKeep(level) * 100) + '% of it at this level.'),
      p('Your first board each day is the same for everyone, and what it pays is your score. After that, play as many as you like.'),
      p('A new day starts at 4 AM Eastern. A board still going then is \u01b5ashed Out for you, in full.')); return;
  }
  const H = HELP[n] || HELP.floor; guideEl('guidehead').textContent = H[0];
  const add = (tag, t) => { const e = document.createElement(tag); e.textContent = t; list.append(e); };
  add('p', H[1]);
  // what it pays: the same table the machine keeps, with its pictures
  document.querySelectorAll('#' + SCREENS[screenNow] + ' .info table').forEach(t => {
    if (!t.rows.length || t.closest('.info').style.display === 'none') return; const h = t.closest('.info').querySelector('h3'), c = t.cloneNode(true), to = c.querySelectorAll('canvas'); if (h) add('h3', h.textContent);
    t.querySelectorAll('canvas').forEach((v, i) => { if (v.width && v.height) to[i].getContext('2d').drawImage(v, 0, 0); }); c.removeAttribute('id'); list.append(c);
  });
  H.slice(2).forEach(t => add('p', t));
  if (!bp) document.querySelectorAll('#' + SCREENS[screenNow] + ' .info p').forEach(p => { const t = p.textContent.trim(); if (t && p.style.display !== 'none' && p.closest('.info').style.display !== 'none') add('p', t); });
}
let guideFrom = null;
function guideOpen(on, what) {
  const g = guideEl('guide'); if (!g) return;
  if (on) { initAudio(); SFX.swap(); guideFrom = document.activeElement; helpBuild(what); }
  g.classList.toggle('on', on);
  if (on) { g.scrollTop = 0; guideEl('guidex').focus(); }
  else { guideEl('guidelist').innerHTML = ''; if (guideFrom && guideFrom.focus) guideFrom.focus(); guideFrom = null; }
}
guideEl('helpb').addEventListener('click', () => guideOpen(true));
guideEl('guidex').addEventListener('click', () => guideOpen(false));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && guideEl('guide').classList.contains('on')) guideOpen(false); });
