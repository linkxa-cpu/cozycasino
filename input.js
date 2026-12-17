"use strict";

/* ============================ input ============================ */
function cellAt(ev) {
  const r = cv.getBoundingClientRect();
  const px = (ev.clientX - r.left) - PAD, py = (ev.clientY - r.top) - PAD;
  const c = Math.floor(px / CELL), rr = Math.floor(py / CELL);
  if (c < 0 || c >= COLS || rr < 0 || rr >= ROWS) return -1;
  return idx(c, rr);
}
const adjacent = (a, b) => Math.abs(colOf(a) - colOf(b)) + Math.abs(rowOf(a) - rowOf(b)) === 1;

let downCell = -1, downXY = null, dragged = false;

/* ---------- abilities: the upgrades you press ---------- */
// Armed, the next two taps are a swap that does not need to make a match.
// Deliberately the same gesture as an ordinary move -- tap two tiles or drag
// one -- so there is no second thing to learn, only a button that changes what
// the gesture is allowed to do.
let armed = null;

function syncAbilities() {
  const host = document.getElementById('abil');
  if (!host) return;
  host.innerHTML = '';
  for (const id of loadout) {
    const u = upgradeById(id);
    if (!u || !isAbility(u)) continue;
    const b = document.createElement('button');
    const live = hasCharge(id);
    // The label never changes length: a longer one wraps the tools row onto a
    // second line the moment you arm it, which moves the board mid-run. The
    // gold state says it is armed and the message line says what to do.
    b.textContent = u.name;
    b.disabled = !live;
    b.className = armed === id ? 'armed' : '';
    b.setAttribute('aria-pressed', String(armed === id));
    if (!live) b.setAttribute('aria-label', u.name + ', used for this level');
    b.addEventListener('click', () => {
      initAudio();
      if (!hasCharge(id) || gameOver || phase !== 'idle') return;
      armed = armed === id ? null : id;
      sel = null;
      say(armed ? 'Pick two tiles side by side \u2014 they will swap whether or not it matches.'
                : 'Nudge put away. It is still yours this level.');
      syncAbilities();
    });
    host.appendChild(b);
  }
}

// A nudge is spent only once the swap actually happens, so arming it and
// changing your mind costs nothing.
function spendArmed() {
  if (!armed) return false;
  spendCharge(armed); armed = null;
  syncAbilities();
  return true;
}

cv.addEventListener('pointerdown', ev => {
  initAudio();
  ev.preventDefault();
  const i = cellAt(ev);
  if (i < 0) return;
  if (phase === 'spin') { stopReel(colOf(i)); return; }
  if (phase !== 'idle' || gameOver) return;
  downCell = i; downXY = { x: ev.clientX, y: ev.clientY }; dragged = false;
  if (covers[i] > 0) { sel = null; refuseCover(i); return; }
  if (sel !== null && adjacent(sel, i)) {
    const a = sel; sel = null; const forced = spendArmed();
    tryMove(a, i, forced); downCell = -1; return;
  }
  sel = i;
});

cv.addEventListener('pointermove', ev => {
  if (downCell < 0 || phase !== 'idle' || dragged) return;
  const dx = ev.clientX - downXY.x, dy = ev.clientY - downXY.y;
  if (Math.abs(dx) < CELL * .4 && Math.abs(dy) < CELL * .4) return;
  const c = colOf(downCell) + (Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : 0);
  const r = rowOf(downCell) + (Math.abs(dy) >= Math.abs(dx) ? Math.sign(dy) : 0);
  if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return;
  const j = idx(c, r);
  if (covers[j] > 0) { refuseCover(j); dragged = true; downCell = -1; return; }
  dragged = true;
  const a = downCell; downCell = -1; sel = null;
  tryMove(a, j, spendArmed());
});

cv.addEventListener('pointerup', () => { downCell = -1; });
cv.addEventListener('pointercancel', () => { downCell = -1; });
window.addEventListener('resize', () => { layout(); });

document.getElementById('again').addEventListener('click', () => { initAudio(); newRun(); });
document.getElementById('rescue').addEventListener('click', () => {
  initAudio();
  // Paid out of the pot. The wallet is not touched by a rescue at all, so a bad
  // run can never reach money an earlier run already banked.
  if (gameOver || !canRescue()) return;
  const cost = rescueCost();
  pot = Math.max(0, pot - cost);
  rescues++;
  closeOver();
  syncHud();
  beginSpin('Rescue spin — tap each reel to stop it.');
});
document.getElementById('cashout').addEventListener('click', () => { initAudio(); cashOut(); });
document.getElementById('tofloor').addEventListener('click', () => {
  initAudio(); closeOver(); newRun(); showScreen('floor');
});
document.getElementById('walk').addEventListener('click', () => { initAudio(); walkAway(); });
// Stopping is never more than one tap away, at any point in a level. Making the
// player wait for a level to end before they are allowed to keep their money is
// the kind of small trap this game exists not to have.
document.getElementById('cashb').addEventListener('click', () => {
  initAudio();
  if (gameOver || pot <= 0) return;
  cashOut();
});
document.getElementById('hintb').addEventListener('click', () => {
  initAudio();
  if (phase !== 'idle' || gameOver) return;
  const all = findMoves(true, true);
  if (!all.length) { say('No move left from here.'); return; }
  const pair = all[rnd(all.length)];
  const reveal = coveredCellsInMatch(pair[0], pair[1]);
  hint = { pair, reveal, t: performance.now() };
  if (reveal.length) say('That match runs under a cover — lifted while the hint shows.');
  SFX.tick();
});
document.getElementById('mute').addEventListener('click', () => {
  BANK.muted = !BANK.muted; audioSync();
});
// The debug panel spawns Lucky 7s and 777s, and their pay goes into the pot
// like any other score, so it was a money button sitting on the live board:
// Spawn 777 was worth about $2,000 a tap, unlimited. Behind ?debug now.
if (/[?&]debug\b/.test(location.search)) document.getElementById('dbgt').hidden = false;
document.getElementById('dbgt').addEventListener('click', () => {
  document.getElementById('dbg').classList.toggle('on'); syncHud();
});
document.querySelectorAll('[data-spawn]').forEach(b => b.addEventListener('click', () => {
  if (phase !== 'idle') return;
  const what = b.dataset.spawn;
  if (what === 'cover') { addCovers(1); syncHud(); return; }
  const free = [];
  for (let i = 0; i < NCELL; i++) if (covers[i] === 0 && board[i] && board[i].kind === 'sym') free.push(i);
  if (!free.length) return;
  const at = free[rnd(free.length)];
  board[at] = newSpec(what); board[at].sc = 1;
  counts[what]++;
  say('Debug: ' + (what === 'seven' ? 'Lucky 7' : '777') + ' placed. Swap it with a neighbour to fire it.');
  syncHud();
}));

/* ---- the scratchers ---- */
// Wrapped, not passed directly: input.js loads BEFORE scratch.js, so a bare
// `scBuy` is resolved at load time and throws -- which also killed every
// listener below it. Inside an arrow it is looked up when the click happens.
document.getElementById('scnew').addEventListener('click', () => scBuy());
document.getElementById('screveal').addEventListener('click', () => { initAudio(); scRevealAll(); });
for (const b of document.querySelectorAll('#sckind button'))
  b.addEventListener('click', () => { initAudio(); scSetKind(b.dataset.sckind); });
{
  // Rubbing the foil off. Pointer events cover finger, stylus and mouse in one
  // path, and touch-action:none on the canvas stops the page scrolling out
  // from under the drag -- without it a scratch on a phone just scrolls.
  const f = document.getElementById('scfoil');
  const at = e => {
    const r = f.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  f.addEventListener('pointerdown', e => {
    if (!scratch || scratch.done) return;
    initAudio(); scDrawing = true;
    f.setPointerCapture(e.pointerId);
    scRub.apply(null, at(e));
    e.preventDefault();
  });
  f.addEventListener('pointermove', e => {
    if (!scDrawing) return;
    scRub.apply(null, at(e));
    e.preventDefault();
  });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave'])
    f.addEventListener(ev, () => { scDrawing = false; });
}
