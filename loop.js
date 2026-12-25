"use strict";

/* ============================ loop ============================ */
let last = performance.now();

/* A cabinet at rest is not redrawn. Each one says whether anything is moving
   and what its picture depends on; a still picture is drawn again only when
   that changes, or every so often: quickly where a piece glows, once a second
   where nothing does, in case the phone threw the canvas away behind us. */
let drawn = {};
const redrawAll = () => { drawn = {}; };
function dueDraw(name, moving, sig, every, now) {
  const d = drawn[name];
  if (!moving && d && d.sig === sig && Math.abs(now - d.at) < every) return false;
  drawn[name] = { sig: moving ? null : sig, at: now };
  return true;
}
function boardDue(now) {
  let moving = !bgCache || !!hint || (phase !== 'idle' && phase !== 'over') ||
    (floaters.length > 0 && phase !== 'over') || (!!nudge && performance.now() - nudge.t0 <= CFG.NUDGE_MS + 40);
  let glow = false, sig = [theme.symbols, theme.palette, boardPx, phase, sel].join();
  for (let i = 0; i < NCELL; i++) {
    const p = board[i];
    if (p) {
      if (p.dy || (p.sc !== undefined && p.sc < 1)) moving = true;
      if (p.kind !== 'sym') glow = true;
      sig += p.kind === 'sym' ? p.sym : p.kind;
    }
    sig += covers[i] > 0 ? '/' + covers[i] + ',' : ',';
  }
  return dueDraw('board', moving, sig, glow ? 30 : 1000, now);
}
const slotDue = now => dueDraw('slot', !!slot && (slot.phase === 'reel' || slot.phase === 'fall'),
  [theme.symbols, theme.palette, slotCell, slotRest, slot ? slot.phase + slot.n + '/' + slot.step : ''].join(),
  slot ? 30 : 90, now);                       // a win pulses; BAR, 7 and bomb glow at rest
const rouDue = now => dueDraw('rou', !!rou,
  [theme.palette, rouPx, rouAngle, rouBallA, rouBallR, rouLast].join(), 1000, now);

function frame(now) {
  // clamped at BOTH ends: capped so a backgrounded tab does not fast-forward
  // the board on its first frame back, and floored at 0 so a clock that
  // steps backwards cannot run timers in reverse
  const dt = Math.max(0, Math.min(50, now - last)); last = now;

  // pieces popping in grow in every phase, so none is left tiny
  for (let i = 0; i < NCELL; i++) {
    const p = board[i];
    if (p && p.sc !== undefined && p.sc < 1) p.sc = Math.min(1, p.sc + dt / 140);
  }

  if (phase === 'swap') {
    swapT += dt;
    const lim = swapRevert ? CFG.SWAP_MS * 2 : CFG.SWAP_MS;
    if (swapT >= lim) {
      if (swapRevert) { setPhase('idle'); say('No match there.'); }
      else afterSwap();
    }
  } else if (phase === 'clear') {
    clearT += dt;
    if (clearT >= clearMs) {
      for (const e of clearList) board[e.i] = null;
      clearList = [];
      applyGravity();
    }
  } else if (phase === 'fall') {
    let moving = false;
    for (let i = 0; i < NCELL; i++) {
      const p = board[i];
      if (!p) continue;
      if (p.dy < 0) {
        p.vy = Math.min(CFG.FALL_MAX / CELL, (p.vy || 2) + CFG.FALL_ACCEL / CELL * dt / 1000);
        p.dy = Math.min(0, p.dy + p.vy * dt / 1000);
        if (p.dy === 0) p.vy = 0;
        moving = true;
      }
    }
    if (!moving) {
      // autoStack re-runs gravity itself; never return here, or the frame loop
      // below is skipped and the game freezes
      if (!autoStack()) { cascade++; stepResolve(false); }
    }
  } else if (phase === 'banner') {
    bannerT += dt;
    if (bannerT >= CFG.BANNER_MS) {
      cascade = 0;
      // Straight back to the board. There used to be a card here asking
      // whether to bank or push on, and a reel spin behind it. Both stopped
      // play at every level, and the game is one people fall into for an hour
      // -- the interruption cost more than the ceremony was worth.
      //
      // The decision itself is not gone, it is CONTINUOUS: the cash-out button
      // carries the live value and is one tap away at any moment, so a player
      // can bank when the board turns rather than when the game next asks.
      // That is a better push-your-luck loop, not a weaker one.
      //
      // The spin came back as something you CHOOSE to carry. It fires here,
      // after the banner has run, rather than inside levelUp: offering it
      // there set the phase to 'spin' while the banner was still the phase,
      // so the banner never ticked and the spin silently never happened.
      if (hasUp('spin') && !levelSpun) {
        levelSpun = true;
        beginSpin('Level ' + level + ' \u2014 tap each reel to stop it.');
        return;
      }
      endChain();
    }
  } else if (phase === 'spin') {
    let anySpin = false, anySnap = false;
    const elapsed = performance.now() - spin.started;
    for (let c = 0; c < COLS; c++) {
      const rc = spin.cols[c];
      if (rc.spinning) {
        const due = rc.autoAt === null ? elapsed >= CFG.SPIN_AUTOSTOP_MS :
          performance.now() >= rc.autoAt && (rc.fix < 0 || Math.ceil(rc.off) % ROWS === rc.fix);   // it runs on to its own place
        if (due) stopReel(c);
        else { rc.off += rc.speed * (spin.slowLast && spin.lastOne === c ? .45 : 1) / CELL * dt / 1000; anySpin = true; }
      }
      if (rc.snapping) {
        rc.snapT += dt;
        const t = Math.min(1, rc.snapT / CFG.SNAP_MS);
        const e = 1 - Math.pow(1 - t, 3);
        rc.off = rc.snapFrom + (rc.snapTo - rc.snapFrom) * e;
        if (t >= 1) finishReel(c); else anySnap = true;
      }
    }
    // the last reel still turning slows and lifts in pitch: the oldest trick
    // a slot machine has, and the one that makes a stop feel like an event
    const still = [];
    for (let c = 0; c < COLS; c++) if (spin.cols[c].spinning) still.push(c);
    if (still.length === 1 && !spin.slowLast) { spin.slowLast = true; spin.lastOne = still[0]; SFX.lastReel(); }
    spin.tickT = (spin.tickT || 0) + dt;
    if (anySpin && spin.tickT > 85) { spin.tickT = 0; SFX.tick(); }
    if (!anySpin && !anySnap) spinDone();
  }

  slotStep(dt);
  rouStep(dt);
  // the draw waits for you: leave the cabinet and it stops where it was
  if (screenNow === 'bingo') bingoStep(dt);
  if (screenNow === 'board' || screenNow === 'daily') { if (boardDue(now)) render(); }
  else if (screenNow === 'slot') { if (slotDue(now)) slotRender(); }
  else if (screenNow === 'rou') { if (rouDue(now)) rouRender(); }
  requestAnimationFrame(frame);
}
