/* ======================= The coin pusher =======================
   The cabinet around pusher.js: the daily hand, the save, the aim, the money
   and the drawing. The physics file knows none of that, so it can be run
   headless for weeks at a time (tools/pushersoak.js).

   This is the cabinet, and the deck a phone keeps for itself. Anybody signed in
   plays the shared deck in it instead: bigpusher.js.

   FREE, beside the match board. Each day lays a few coins on the deck and
   deals a hand; when the hand is gone there is bronze for as long as anyone
   likes, so nobody is ever locked out.

   THE DECK IS PERMANENT AND FROZEN. It is the player's, it is exactly as they
   left it, and nothing moves or accrues while they are away: the save holds
   positions and no clock. A new day replaces the hand and adds ONE top-up,
   however many days were missed. No countdown, no streak, no reminder.

   A payout and the deck are written in the same breath. The wallet has always
   saved on every change; if the deck saved less often, closing the tab after
   a coin paid would bring that coin back to be paid again. */

const PCAB_KEY = () => SAVE_KEY + '.pusher';

let pcab = null;            // the live deck
let pcabDay = '';           // the day the hand belongs to
let pcabHand = [0, 0];      // silver, gold still to drop today
let pcabToday = 0;          // cash taken today
let pcabGone = false;       // this phone's deck has been paid out, for the shared one
let pcabRaf = 0, pcabLast = 0, pcabTick = 0;
let pcabAimX = 300;
let pcabKeys = 0;           // -1, 0, 1 while an arrow is held
let pcabCool = 0;           // seconds until the slot takes another coin
let pcabNext = null;        // a drop asked for while the slot was busy
let pcabFloat = [];

/* ---------- the save, and the day ---------- */

function pcabSave() {
  if (!pcab || bp) return;
  try {
    localStorage.setItem(PCAB_KEY(), JSON.stringify({
      day: pcabDay, hand: pcabHand, today: pcabToday, gone: pcabGone, deck: pusherPack(pcab) }));
  } catch (e) { /* ignore */ }
}
function pcabLoad() {
  if (pcab) return;
  const seed = (Date.now() ^ (Math.random() * 0x7fffffff)) >>> 0;
  try {
    const o = JSON.parse(localStorage.getItem(PCAB_KEY()) || 'null');
    const deck = o && pusherUnpack(o.deck, seed);
    if (deck) {
      const n = (v, max) => Math.min(max, Math.max(0, v | 0));
      pcab = deck;
      pcabDay = String(o.day || '');
      pcabHand = Array.isArray(o.hand) ? [n(o.hand[0], CFG.PUSHER_HAND), n(o.hand[1], 1)] : [0, 0];
      pcabToday = Math.max(0, +o.today || 0); pcabGone = o.gone === true;
    }
  } catch (e) { /* unreadable: start a fresh deck */ }
  if (!pcab) { pcab = pusherMake(seed); pcabDay = ''; }
}
// The posts are moved overnight: one arrangement a day, the same for everyone.
function pcabPosts() { if (pcab) pcab.posts = dayHash('cozy-casino/posts/' + todayKey()) % PUSHERCFG.POSTS.length; }
// Deal the day once. Compared for "different", not "later": a clock that is
// wrong once must not lock the player out until the calendar catches up.
function pcabDeal() {
  const day = todayKey();
  if (!pcab || bp || pcabDay === day) return false;
  const gold = pusherTopUp(pcab, dayHash('cozy-casino/pusher/' + day), CFG.PUSHER_TOPUP);
  pcabPosts();
  pcabDay = day;
  pcabHand = [CFG.PUSHER_HAND, gold];
  pcabToday = 0;
  pcabSave();
  return true;
}
const pcabWorth = () => pcab ? pcab.coins.reduce((t, c) => t + CFG.PUSHER_PAYS[c.tier], 0) : 0;
// Gold first, so it cannot be left to expire; bronze when the hand is empty.
const pcabTier = () => bp ? bpTier() : pcabHand[1] > 0 ? 2 : pcabHand[0] > 0 ? 1 : 0;

/* ---------- playing ---------- */

function pcabClampAim(x) {
  const C = PUSHERCFG, w = C.RAMP_BOT_WIDTH - C.COIN_R;
  return Math.max(C.FIELD_W / 2 - w, Math.min(C.FIELD_W / 2 + w, x));
}
// Ask for a drop. The slot takes one coin at a time; a tap that arrives early
// is kept and dropped where it was aimed, not swallowed.
function pcabFire(x) {
  initAudio();
  if (!pcab) return;
  if (x !== undefined) pcabAimX = pcabClampAim(x);
  if (bp) { bpFire(); return; }
  if (pcabCool > 0) { pcabNext = pcabAimX; return; }
  pcabRelease(pcabAimX);
}
function pcabRelease(x) {
  pcabDeal();                              // midnight may have passed mid-session
  const tier = pcabTier();
  if (!pusherDrop(pcab, x, tier)) {        // full: nothing leaves the hand
    SFX.refuse();
    pcabSay('The deck is full. Give the pushers a moment.');
    return;
  }
  if (tier) pcabHand[tier - 1]--;
  pcabCool = CFG.PUSHER_GAP_MS / 1000;
  if (tier === 2) SFX.uncover(); else SFX.tick();
  pcabSay(tier && !pcabTier() ? 'That was the last of today\u2019s good ones. Now ' + pcoinSet().n[0] + 's, as many as you like.' : '');
  pcabSave(); pcabSync();
}

function pcabCollect() {
  if (!pcab.out.length) return;
  let cash = 0, top = 0;
  for (const o of pcab.out) {
    const n = CFG.PUSHER_PAYS[o.tier];
    cash += n; top = Math.max(top, o.tier);
    pcabFloat.push({ x: o.x, t: 0, n: n, tier: o.tier });
  }
  pcab.out.length = 0;
  if (bp) { if (top) SFX.coins(1); else SFX.tick(); return; }      // shown here, paid by the server
  pcabToday += cash;
  pcabSave();                              // the deck first, then the wallet
  bankEarn(cash);
  if (top === 2) SFX.seven(); else if (top === 1) SFX.coins(1); else SFX.tick();
  if (top && screenNow === 'pusher') houseCheer();
  pcabSync();
}

function pcabFrame(now) {
  if (screenNow !== 'pusher') { pcabRaf = 0; return; }
  pcabRaf = requestAnimationFrame(pcabFrame);
  let dt = (now - pcabLast) / 1000;
  pcabLast = now;
  if (!(dt > 0)) return;
  if (dt > 0.1) dt = 0.1;                  // time away is never made up
  pcabStepTime(dt);
  pcabRender();
}
function pcabStepTime(dt) {
  if (!pcab) return;
  if (pcabKeys) pcabAimX = pcabClampAim(pcabAimX + pcabKeys * 330 * dt);
  if (pcabCool > 0) pcabCool -= dt;
  if (pcabCool <= 0 && pcabNext !== null) { const x = pcabNext; pcabNext = null; pcabRelease(x); }
  if (!bp || !bp.still) pusherRun(pcab, dt);
  if (bp) bpEase(dt);
  pcabCollect();
  for (const f of pcabFloat) f.t += dt;
  pcabFloat = pcabFloat.filter(f => f.t < 1.2);
  pcabTick += dt;
  if (pcabTick > 2) { pcabTick = 0; if (pcabDeal()) pcabSync(); pcabSave(); }
}

function pcabOpen() {
  if (bp) bpClose();
  pcabLoad(); pcabPosts();
  pcabSay(pcabDeal() ? 'Today\u2019s coins are on the deck and in your hand.' : '');
  pcabBuildPanel(); pcabSync();
  if (!pcabRaf) { pcabLast = performance.now(); pcabRaf = requestAnimationFrame(pcabFrame); }
}
function pcabClose() { if (bp) bpClose(); pcabKeys = 0; pcabNext = null; pcabSave(); }

/* ---------- input: tap or click to drop there, arrows and space ---------- */

function pcabX(e) {
  const r = document.getElementById('pcv').getBoundingClientRect();
  return (e.clientX - r.left) / r.width * PUSHERCFG.FIELD_W;
}
function pcabWire() {
  const cv = document.getElementById('pcv');
  cv.addEventListener('pointermove', e => { pcabAimX = pcabClampAim(pcabX(e)); });
  cv.addEventListener('click', e => pcabFire(pcabX(e)));
  document.getElementById('pdrop').addEventListener('click', e => pcabFire(e.clientX ? pcabX(e) : undefined));      // the button aims too: right under where it falls
  window.addEventListener('keydown', e => {
    if (screenNow !== 'pusher' || e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT') return;           // the volume sliders use arrows too
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      pcabKeys = e.key === 'ArrowLeft' ? -1 : 1; e.preventDefault();
    } else if (e.key === ' ' && tag !== 'BUTTON') {   // a focused button presses itself
      e.preventDefault();
      if (!e.repeat) pcabFire();
    }
  });
  window.addEventListener('keyup', e => {
    if ((e.key === 'ArrowLeft' && pcabKeys < 0) || (e.key === 'ArrowRight' && pcabKeys > 0)) pcabKeys = 0;
  });
  window.addEventListener('blur', () => { pcabKeys = 0; });
  window.addEventListener('pagehide', pcabSave);
}

/* ---------- drawing: the coins themselves are in pcoins.js ---------- */

// Up to 180 coins a frame, each with gradients: painted once, then stamped.
let pcoinCache = { key: '', cv: [] };
function pcoinSprite(tier, sc) {
  const key = (PCOINS[theme.symbols] ? theme.symbols : 'classic') + '/' + sc.toFixed(3);
  if (pcoinCache.key !== key) {
    pcoinCache = { key: key, cv: [0, 1, 2].map(t => {
      const c = document.createElement('canvas'); c.width = c.height = Math.ceil(56 * sc);
      const g = c.getContext('2d'); g.setTransform(sc, 0, 0, sc, 28 * sc, 28 * sc);
      pcoinPaint(g, t, PUSHERCFG.COIN_R * .88);
      return c;
    }) };
    // Each coin's own outline in black: a round shadow showed through the crescent.
    pcoinCache.sh = pcoinCache.cv.map(cv => {
      const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height;
      const g = c.getContext('2d'); g.drawImage(cv, 0, 0);
      g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, 0, c.width, c.height);
      return c;
    });
    // and the two together: a coin lying flat is one stamp, not two
    pcoinCache.lit = pcoinCache.cv.map((cv, t) => {
      const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height;
      const g = c.getContext('2d');
      if (t < 2) g.drawImage(pcoinCache.sh[t], 1.5 * sc, 4 * sc);   // the high tier glows, so it casts none
      g.drawImage(cv, 0, 0);
      return c;
    });
  }
  return pcoinCache.cv[tier];
}

/* ---------- the posts ---------- */
// Brass posts with the look's own pictures on top, painted once and stamped.
let ppostCache = { key: '', cv: [] };
function ppostSprite(i, sc) {
  const key = theme.symbols + '/' + theme.palette + '/' + sc.toFixed(3);
  if (ppostCache.key !== key) ppostCache = { key, cv: [] };
  if (ppostCache.cv[i]) return ppostCache.cv[i];
  const c = document.createElement('canvas'), R = PUSHERCFG.POST_R + 7, v = pal(); c.width = c.height = Math.ceil(84 * sc);
  const g = c.getContext('2d'); g.setTransform(sc, 0, 0, sc, 42 * sc, 38 * sc);
  const disc = (y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(0, y, r, 0, 7); g.fill(); };
  disc(9, R + 2, 'rgba(0,0,0,.38)');
  const side = g.createLinearGradient(-R, 0, R, 0);
  side.addColorStop(0, '#6d4a12'); side.addColorStop(.35, '#d9a83f'); side.addColorStop(1, '#5a3b0c');
  g.fillStyle = side; g.beginPath(); g.arc(0, 6, R, 0, Math.PI); g.lineTo(-R, 0); g.arc(0, 0, R, Math.PI, 0, true); g.closePath(); g.fill();
  const rim = g.createLinearGradient(-R, -R, R, R);
  rim.addColorStop(0, '#fff0b8'); rim.addColorStop(.5, '#e0ac3e'); rim.addColorStop(1, '#8a5f17');
  disc(0, R, rim); disc(0, R - 4, 'rgba(0,0,0,.55)'); disc(0, R - 5, v.felt2);
  drawSymbol(g, i, 0, 0, (R - 5) * 1.62);
  return (ppostCache.cv[i] = c);
}

/* ---------- the machine ---------- */

// One plate. Every corner is on the line it belongs to: stepping the outline
// six pixels at a time without closing on the exact back edge is what tilted
// the plates as they moved.
function pcabPlate(g, p, side) {
  const cx = PUSHERCFG.FIELD_W / 2, lip = 11;
  const edge = y => cx + side * halfWidthAt(y);
  const path = (a, b) => {
    g.beginPath(); g.moveTo(cx, a); g.lineTo(edge(a), a);
    for (let y = Math.ceil(a / 10) * 10; y < b; y += 10) if (y > a) g.lineTo(edge(y), y);
    g.lineTo(edge(b), b); g.lineTo(cx, b); g.closePath();
  };
  const sh = g.createLinearGradient(0, p.frontY, 0, p.frontY + 26);
  sh.addColorStop(0, 'rgba(0,0,0,.5)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = sh; path(p.frontY, p.frontY + 26); g.fill();
  const top = g.createLinearGradient(0, p.backY, 0, p.frontY);
  top.addColorStop(0, '#38220f'); top.addColorStop(.22, '#5b3a1b'); top.addColorStop(1, '#7c532a');
  g.fillStyle = top; path(p.backY, p.frontY - lip); g.fill();
  const face = g.createLinearGradient(0, p.frontY - lip, 0, p.frontY);
  face.addColorStop(0, '#ffe2a0'); face.addColorStop(.25, '#c8923c'); face.addColorStop(1, '#5d3d12');
  g.fillStyle = face; path(p.frontY - lip, p.frontY); g.fill();
  g.fillStyle = 'rgba(0,0,0,.55)'; path(p.backY, p.backY + 4); g.fill();
}

// Everything on the machine that never moves, painted once: the bed under the
// plates, and the rails and the ledge over them.
let pcabStillC = { key: '' };
function pcabStill(W, H, sc) {
  const key = [theme.palette, W, H].join();
  if (pcabStillC.key === key) return pcabStillC;
  const C = PUSHERCFG, v = pal(), cx = C.FIELD_W / 2;
  const sheet = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').setTransform(sc, 0, 0, sc, 0, C.RAMP_H * sc); return c; };
  const bedC = sheet(), railC = sheet();
  let g = bedC.getContext('2d');
  g.fillStyle = v.felt2; g.fillRect(0, -C.RAMP_H, C.FIELD_W, C.TOTAL_H);
  const wall = side => {
    const at = y => cx + side * (y < 0 ? rampHalfWidthAt(y) : halfWidthAt(y));
    for (let y = -C.RAMP_H; y < C.FIELD_H; y += 10) g.lineTo(at(y), y);
    g.lineTo(at(C.FIELD_H), C.FIELD_H);
  };
  const bed = g.createLinearGradient(0, -C.RAMP_H, 0, C.FIELD_H);
  bed.addColorStop(0, v.table2); bed.addColorStop(.22, v.table); bed.addColorStop(1, v.table2);
  g.fillStyle = bed;
  g.beginPath(); g.moveTo(cx, -C.RAMP_H); wall(-1); g.lineTo(cx, C.FIELD_H); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(cx, -C.RAMP_H); wall(1); g.lineTo(cx, C.FIELD_H); g.closePath(); g.fill();

  g = railC.getContext('2d');
  g.strokeStyle = v.gold; g.lineWidth = 3; g.globalAlpha = .55;
  for (const side of [-1, 1]) { g.beginPath(); wall(side); g.stroke(); }
  g.globalAlpha = 1;

  // the edge they pay over
  g.fillStyle = v.gold; g.fillRect(cx - halfWidthAt(C.LEDGE_Y), C.LEDGE_Y, 2 * halfWidthAt(C.LEDGE_Y), 8);

  return (pcabStillC = { key, bed: bedC, rails: railC });
}

function pcabRender() {
  const cv = document.getElementById('pcv');
  if (!cv || !pcab) return;
  const g = cv.getContext('2d'), C = PUSHERCFG, v = pal(), cx = C.FIELD_W / 2;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
  if (!W || !H) return;
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const sc = W / C.FIELD_W;
  g.setTransform(sc, 0, 0, sc, 0, C.RAMP_H * sc);

  const still = pcabStill(W, H, sc);
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(still.bed, 0, 0); g.setTransform(sc, 0, 0, sc, 0, C.RAMP_H * sc);

  // the plates are never themed: mechanical parts hold their identity
  for (const k of ['p1', 'p2', 'p3']) {
    if (pcab[k + 'L']) pcabPlate(g, pcab[k + 'L'], -1);
    if (pcab[k + 'R']) pcabPlate(g, pcab[k + 'R'], 1);
  }
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(still.rails, 0, 0); g.setTransform(sc, 0, 0, sc, 0, C.RAMP_H * sc);

  for (let tier = 0; tier < 3; tier++) {   // gold is stamped last, so it is never buried
    const sp = pcoinSprite(tier, sc), lit = pcoinCache.lit[tier];
    for (const c of pcab.coins) {
      if (c.tier !== tier) continue;
      const flip = c.flip > 0 ? Math.max(.12, Math.abs(Math.cos((1 - c.flip / C.FLIP_TIME) * Math.PI))) : 1;
      g.save(); g.translate(c.x + (c.ox || 0), c.y + (c.oy || 0));
      if (flip !== 1) g.scale(1, flip);
      g.rotate(c.tilt);
      g.drawImage(flip === 1 ? lit : sp, -28, -28, 56, 56);
      g.restore();
    }
  }

  // the posts stand taller than the coins, so they are stamped over them
  pusherPosts(pcab).forEach((o, i) => g.drawImage(ppostSprite(i % 6, sc), o.x - 42, o.y - 38, 84, 84));

  // where the next coin goes, and which one it is
  const ay = -C.RAMP_H + 34;
  g.strokeStyle = v.ink; g.globalAlpha = .4; g.lineWidth = 2; g.setLineDash([7, 9]);
  g.beginPath(); g.moveTo(pcabAimX, ay + 26); g.lineTo(pcabAimX, 30); g.stroke();
  g.setLineDash([]);
  g.globalAlpha = pcabCool > 0 ? .45 : 1;
  g.drawImage(pcoinSprite(pcabTier(), sc), pcabAimX - 34, ay - 34, 68, 68);

  g.textAlign = 'center'; g.lineJoin = 'round';
  for (const f of pcabFloat) {
    g.globalAlpha = Math.max(0, 1 - f.t / 1.2);
    g.font = 'bold ' + [28, 36, 54][f.tier] + 'px system-ui, sans-serif';
    const x = Math.max(60, Math.min(C.FIELD_W - 60, f.x)), y = C.LEDGE_Y - 26 - f.t * 60;
    g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.8)'; g.strokeText('+Ƶ' + f.n, x, y);
    g.fillStyle = f.tier === 2 ? '#ffd23f' : '#ffffff'; g.fillText('+Ƶ' + f.n, x, y);
  }
  g.globalAlpha = 1;
  g.setTransform(1, 0, 0, 1, 0, 0);
}

/* ---------- the words ---------- */

let pcabSayT = 0;
function pcabSay(s, ms) {
  const e = document.getElementById('psay');
  clearTimeout(pcabSayT);
  e.textContent = s;
  if (s) pcabSayT = setTimeout(() => { e.textContent = ''; }, ms || 4500);
}
function pcabSync() {
  if (bp) { bpSync(); return; }
  if (!pcab) return;
  const $ = n => 'Ƶ' + Math.round(n).toLocaleString(), hand = pcabHand[0] + pcabHand[1];
  document.getElementById('pnet').textContent = 'Your deck holds ' + $(pcabWorth());
  document.getElementById('pdet').textContent = (hand
    ? hand + (hand === 1 ? ' good coin' : ' good coins') + ' left today' : 'Playing ' + pcoinSet().n[0] + 's')
    + '  \u00b7  ' + $(pcabToday) + ' won today';
  document.getElementById('pdrop').textContent = 'Drop ' + pcoinSet().n[pcabTier()];
}
function pcabBuildPanel() {
  const P = CFG.PUSHER_PAYS, $ = n => 'Ƶ' + n.toLocaleString();
  const day = (CFG.PUSHER_HAND + CFG.PUSHER_TOPUP) * P[1];
  const rows = [[2, 'One or two a day'], [1, CFG.PUSHER_HAND + ' in your hand, ' + CFG.PUSHER_TOPUP + ' on the deck, daily'],
                [0, 'As many as you like']];
  document.getElementById('ppay').innerHTML = rows.map(([t, s]) =>
    '<tr><td><canvas class="pcoin" width="88" height="88" data-tier="' + t + '"></canvas></td><td>' +
    pcoinSet().n[t][0].toUpperCase() + pcoinSet().n[t].slice(1) + '<br><span class="pdim">' + s + '</span></td><td class="m">' +
    $(P[t]) + '</td></tr>').join('');
  document.querySelectorAll('#ppay canvas').forEach(c => {
    const g = c.getContext('2d'); g.setTransform(2, 0, 0, 2, 44, 44); pcoinPaint(g, +c.dataset.tier, 17);
  });
  document.getElementById('pfair').textContent =
    'This one is free. Nothing is lost off the sides, so every coin on the deck pays when it goes over the front. ' +
    'A day\u2019s good coins are worth ' + $(day + P[2]) + ' or ' + $(day + 2 * P[2]) +
    ', and everyone gets the same ones on the same day.';
  document.getElementById('pkeep').textContent =
    'The deck is yours and stays exactly as you leave it. Nothing moves while you are away. ' +
    'The posts are moved around overnight; they stir the coins and never keep one. ' +
    'Good coins you have not dropped do not carry over to tomorrow, and missed days are not saved up.';
}
