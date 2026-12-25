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
    guideMake(guideShape(['ooooo'], 'five in a line'), 'seven', 'Five in a line.'),
    guideMake(guideShape(['oooooooo'], 'a whole row'), 'triple7', 'A whole row or column, or two fives that cross.'));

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
  words(['seven'], 'Lucky 7', 'Spins the board like a slot machine. Tap each reel to stop it. No blast can touch a 7.');
  words(['triple7'], '777', 'A big payout, and the whole board spins.');

  head('SWAP TWO TOGETHER', 'The best moves on the board. Tiles cleared this way count double.');
  const two = (a, b, title, text) => { const D = guideDemo([[3, 3, a], [3, 4, b]]); host.append(guideRow(guideBoard(D, guideAsk(D, () => comboBlast(a, b, idx(3, 4)).cells), title), [a, b], title, text)); };
  two('bar3', 'bar3', 'Two Triples', 'The whole board goes.');
  two('bar3', 'bomb', 'Triple and bomb', 'Every one of the most common tile goes off, and takes its neighbors.');
  two('bar3', 'bar2', 'Triple and Double', 'A row, a column, and every one of the most common tile.');
  two('bar2', 'bar2', 'Two Doubles', 'A row and a column.');
  two('bar2', 'bomb', 'Double and bomb', 'Three rows.');
  two('bomb', 'bomb', 'Two bombs', 'A square five tiles wide.');
  words(['triple7'], 'Two Lucky 7s', 'Make a 777. Three 7s in a line is the biggest win on the board.');

  head('COVERS', 'A gray cover hides a tile. Clear the tiles beside it, or match through it, and it wears away.');
}
let guideFrom = null;
function guideOpen(on) {
  const g = guideEl('guide'); if (!g) return;
  if (on) { initAudio(); SFX.swap(); guideFrom = document.activeElement; guideBuild(); }
  g.classList.toggle('on', on);
  if (on) { g.scrollTop = 0; guideEl('guidex').focus(); }
  else { guideEl('guidelist').innerHTML = ''; if (guideFrom && guideFrom.focus) guideFrom.focus(); guideFrom = null; }
}
guideEl('guideb').addEventListener('click', () => guideOpen(true));
guideEl('guidex').addEventListener('click', () => guideOpen(false));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && guideEl('guide').classList.contains('on')) guideOpen(false); });
