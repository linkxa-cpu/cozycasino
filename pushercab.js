/* ======================= The coin pusher =======================
   The cabinet around pusher.js. The physics lives in that file and knows
   nothing about money, canvases or this game; this one takes the wallet, the
   drop button, the canvas and the published numbers, and leaves the cascade
   alone. That split is not tidiness: the return here cannot be computed from
   a paytable the way every other cabinet's can, so it has to be measured by
   running the real physics headless, and physics that needed a canvas could
   not be measured at all.

   THE BED RESETS EVERY VISIT. The pusher is stateless between visits, like
   the slot and the wheel, so the whole class of part-finished-cabinet reload
   bugs never applies to it. A real pusher's charm is that the bed is where
   you left it, and that was the tempting version -- but a bed that is FULLER
   when you come back is accrual, which is the thing this game refuses.

   WHICH MEANS THE TRAY HAS TO BE SEEDED, because a pusher with an empty tray
   pays nothing for the first several drops and a real one is always already
   loaded. Seeding free mass creates an obvious exploit -- arrive, shove,
   collect, leave, repeat -- so there is an entry fee, and it is priced
   against the measured worth of the seed rather than guessed.

   Coins take the active palette; the pushers never do. Same rule as BAR and
   the 7: mechanical parts hold their identity. */

let pcab = null;            // the live board, or null when nobody is seated
let pcabRaf = 0;
let pcabLast = 0;
let pcabAimX = 0;
let pcabAimDir = 1;
let pcabPaid = 0;           // cash banked this visit
let pcabSpent = 0;          // entry + drops this visit
let pcabFloat = [];         // little +$ marks over the ledge

const PCAB_AIM_SWEEP = 300; // px/s, in board coordinates

function pcabSeated() { return !!pcab; }

/* ---------- sitting down and leaving ---------- */

function pcabSit() {
  initAudio();
  if (pcab) return;
  if (!bankSpend(CFG.PUSHER_ENTRY)) { SFX.refuse(); return; }
  pcab = pusherMake((Date.now() ^ (Math.random() * 0x7fffffff)) >>> 0);
  pcabPaid = 0;
  pcabSpent = CFG.PUSHER_ENTRY;
  pcabFloat = [];
  pcabAimX = PUSHERCFG.FIELD_W / 2;
  pusherRun(pcab, 2.5);                 // let the loaded tray come to rest
  SFX.coins(2);
  pcabSync();
}

// Walking away is the only ending. Nothing is kept, nothing accrues, and the
// next visit starts from a freshly loaded tray -- which is what the entry
// pays for.
function pcabLeave() {
  pcab = null;
  pcabFloat = [];
  pcabSync();
}

function pcabDrop() {
  if (!pcab) return;
  if (pcab.coins.length >= PUSHERCFG.COIN_CAP) { SFX.refuse(); return; }
  if (!bankSpend(CFG.PUSHER_DROP)) { SFX.refuse(); return; }
  pcabSpent += CFG.PUSHER_DROP;
  pusherDrop(pcab, pcabAimX);
  SFX.tick();
  pcabSync();
}

/* ---------- the loop ---------- */

function pcabFrame(now) {
  if (screenNow !== 'pusher') { pcabRaf = 0; return; }
  pcabRaf = requestAnimationFrame(pcabFrame);
  let dt = (now - pcabLast) / 1000;
  pcabLast = now;
  if (!(dt > 0)) return;
  if (dt > 0.25) dt = 0.25;             // a backgrounded tab must not fast-forward the board

  if (pcab) {
    // the drop marker sweeps the mouth; tapping drops where it is
    const lo = PUSHERCFG.FIELD_W / 2 - PUSHERCFG.RAMP_BOT_WIDTH + PUSHERCFG.COIN_R;
    const hi = PUSHERCFG.FIELD_W / 2 + PUSHERCFG.RAMP_BOT_WIDTH - PUSHERCFG.COIN_R;
    pcabAimX += pcabAimDir * PCAB_AIM_SWEEP * dt;
    if (pcabAimX >= hi) { pcabAimX = hi; pcabAimDir = -1; }
    if (pcabAimX <= lo) { pcabAimX = lo; pcabAimDir = 1; }

    const before = pcab.coins.length;
    const paid = pusherRun(pcab, dt);
    if (paid > 0) {
      const cash = paid * CFG.PUSHER_PAY;
      bankEarn(cash);
      pcabPaid += cash;
      pcabFloat.push({ x: PUSHERCFG.FIELD_W / 2, t: 0, n: cash });
      SFX.coins(Math.min(paid, 3));
      pcabSync();
    }
    if (before !== pcab.coins.length) pcabSync();
    for (const f of pcabFloat) f.t += dt;
    pcabFloat = pcabFloat.filter(f => f.t < 1.1);
  }
  pcabRender();
}

function pcabStart() {
  if (pcabRaf) return;
  pcabLast = performance.now();
  pcabRaf = requestAnimationFrame(pcabFrame);
}

/* ---------- drawing ---------- */

function pcabRender() {
  const cv = document.getElementById('pcv');
  if (!cv) return;
  const g = cv.getContext('2d');
  const C = PUSHERCFG;
  const v = PALETTES[theme.palette] || PALETTES.classic;

  // fit the board into the canvas, which is sized by CSS to the phone's width
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const wantW = Math.round(cv.clientWidth * dpr), wantH = Math.round(cv.clientHeight * dpr);
  if (cv.width !== wantW || cv.height !== wantH) { cv.width = wantW; cv.height = wantH; }
  const sc = cv.width / C.FIELD_W;

  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, cv.width, cv.height);
  g.setTransform(sc, 0, 0, sc, 0, C.RAMP_H * sc);   // board y=0 sits below the ramp

  const cx = C.FIELD_W / 2;

  // the room behind, then the table
  g.fillStyle = v.felt;
  g.fillRect(0, -C.RAMP_H, C.FIELD_W, C.TOTAL_H);
  g.fillStyle = v.table;
  g.beginPath();
  g.moveTo(cx - rampHalfWidthAt(-C.RAMP_H), -C.RAMP_H);
  for (let y = -C.RAMP_H; y <= 0; y += 6) g.lineTo(cx - rampHalfWidthAt(y), y);
  for (let y = 0; y <= C.FIELD_H; y += 6) g.lineTo(cx - halfWidthAt(y), y);
  for (let y = C.FIELD_H; y >= 0; y -= 6) g.lineTo(cx + halfWidthAt(y), y);
  for (let y = 0; y >= -C.RAMP_H; y -= 6) g.lineTo(cx + rampHalfWidthAt(y), y);
  g.closePath();
  g.fill();

  // THE GUTTERS, drawn as what they are: the deck stops and there is a channel
  // either side. This is where the house's margin comes from, so it is shown
  // rather than hidden -- a player can watch a coin go into it.
  g.fillStyle = v.felt2 || v.felt;
  for (const side of [-1, 1]) {
    g.beginPath();
    g.moveTo(cx + side * deckHalfWidthAt(C.GUTTER_TOP), C.GUTTER_TOP);
    for (let y = C.GUTTER_TOP; y <= C.FIELD_H; y += 6) g.lineTo(cx + side * deckHalfWidthAt(y), y);
    for (let y = C.FIELD_H; y >= C.GUTTER_TOP; y -= 6) g.lineTo(cx + side * halfWidthAt(y), y);
    g.closePath();
    g.fill();
  }
  g.strokeStyle = 'rgba(0,0,0,.45)';
  g.lineWidth = 2.5;
  for (const side of [-1, 1]) {
    g.beginPath();
    for (let y = C.GUTTER_TOP; y <= C.FIELD_H; y += 6) {
      const x = cx + side * deckHalfWidthAt(y);
      y === C.GUTTER_TOP ? g.moveTo(x, y) : g.lineTo(x, y);
    }
    g.stroke();
  }

  // the three pushers, left and right in antiphase. NEVER themed: mechanical
  // parts hold their identity, the same rule as BAR and the 7.
  if (pcab) {
    const decks = [[pcab.p1L, -1], [pcab.p2L, -1], [pcab.p3L, -1],
                   [pcab.p1R, 1], [pcab.p2R, 1], [pcab.p3R, 1]];
    for (const [p, side] of decks) {
      if (!p) continue;
      const back = Math.max(p.backY, -4);
      g.fillStyle = '#5e3d1c';
      g.beginPath();
      const inner = y => cx, outer = y => cx + side * deckHalfWidthAt(y);
      g.moveTo(inner(back), back);
      for (let y = back; y <= p.frontY; y += 6) g.lineTo(inner(y), y);
      g.lineTo(outer(p.frontY), p.frontY);
      for (let y = p.frontY; y >= back; y -= 6) g.lineTo(outer(y), y);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(220,170,90,.9)';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(inner(p.frontY), p.frontY);
      g.lineTo(outer(p.frontY), p.frontY);
      g.stroke();
      g.strokeStyle = 'rgba(40,24,8,.8)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(inner(back), back);
      g.lineTo(outer(back), back);
      g.stroke();
    }
  }

  // the ledge: the line coins pay over
  g.strokeStyle = v.gold;
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(cx - halfWidthAt(C.LEDGE_Y), C.LEDGE_Y);
  g.lineTo(cx + halfWidthAt(C.LEDGE_Y), C.LEDGE_Y);
  g.stroke();

  // the coins. These DO take the palette -- a coin is the themed part.
  if (pcab) {
    for (const c of pcab.coins) {
      const r = c.r * 0.82;
      const flip = c.flip > 0 ? Math.abs(Math.cos((1 - c.flip / C.FLIP_TIME) * Math.PI)) : 1;
      g.save();
      g.translate(c.x, c.y);
      g.scale(1, Math.max(0.12, flip));
      const grd = g.createLinearGradient(-r, -r, r, r);
      grd.addColorStop(0, v.gold);
      grd.addColorStop(1, 'rgba(0,0,0,.45)');
      g.fillStyle = grd;
      g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 2;
      g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.4;
      g.beginPath(); g.arc(0, 0, r * 0.62, 0, Math.PI * 2); g.stroke();
      g.restore();
    }
  }

  // the drop marker, sweeping the mouth
  if (pcab) {
    g.fillStyle = 'rgba(255,255,255,.22)';
    g.strokeStyle = v.ink;
    g.lineWidth = 2;
    g.beginPath(); g.arc(pcabAimX, -C.RAMP_H + C.COIN_R + 6, C.COIN_R * 0.7, 0, Math.PI * 2);
    g.fill(); g.stroke();
  }

  // what just paid
  g.textAlign = 'center';
  for (const f of pcabFloat) {
    g.globalAlpha = Math.max(0, 1 - f.t / 1.1);
    g.fillStyle = v.gold;
    g.font = 'bold 30px system-ui, sans-serif';
    g.fillText('+$' + f.n.toLocaleString(), f.x, C.LEDGE_Y - 14 - f.t * 46);
  }
  g.globalAlpha = 1;
  g.setTransform(1, 0, 0, 1, 0, 0);
}

/* ---------- the panel ---------- */

function pcabSync() {
  const seat = document.getElementById('pseat');
  const drop = document.getElementById('pdrop');
  const leave = document.getElementById('pleave');
  const net = document.getElementById('pnet');
  if (!seat) return;

  seat.style.display = pcab ? 'none' : '';
  drop.style.display = pcab ? '' : 'none';
  leave.style.display = pcab ? '' : 'none';
  seat.textContent = 'Sit down — $' + CFG.PUSHER_ENTRY.toLocaleString();
  drop.textContent = 'Drop a coin — $' + CFG.PUSHER_DROP.toLocaleString();

  if (!pcab) {
    net.textContent = '';
    net.className = '';
    return;
  }
  const n = pcabPaid - pcabSpent;
  const drops = pcab.dropped;
  net.className = n > 0 ? 'up' : n < 0 ? 'down' : '';
  net.textContent = (n >= 0 ? '+$' : '\u2212$') + Math.abs(n).toLocaleString()
    + '  \u00b7  ' + drops + (drops === 1 ? ' drop' : ' drops')
    + '  \u00b7  ' + pcab.coins.length + ' on the deck';
}

function pcabBuildPanel() {
  const p = document.getElementById('prtp');
  if (!p) return;
  p.innerHTML =
    '<b>Two numbers, because one would hide an assumption.</b> Sitting down costs $' +
    CFG.PUSHER_ENTRY.toLocaleString() + ' and loads the tray. After that each coin costs $' +
    CFG.PUSHER_DROP.toLocaleString() + ' and each coin over the front edge pays $' +
    CFG.PUSHER_PAY.toLocaleString() + '. Measured over the real physics, the pusher returns <b>' +
    CFG.PUSHER_RETURN.toFixed(2) + '%</b> per coin dropped.';

  const rows = CFG.PUSHER_VISIT.map(([d, pc]) =>
    '<tr><td>' + d + '</td><td>' + pc.toFixed(1) + '%</td></tr>').join('');
  document.getElementById('pvisit').innerHTML =
    '<table class="ptab"><thead><tr><th>drops</th><th>you get back</th></tr></thead><tbody>' +
    rows + '</tbody></table>';

  document.getElementById('pfair').textContent =
    'The deck you sit down to is already loaded, with a row queued at the edge \u2014 that is ' +
    'what the sit-down buys. Whatever is still on the deck when you walk away stays with the ' +
    'house, so a short visit gets less of it back, and the table above says exactly how much ' +
    'rather than leaving you to discover it. The drops themselves are very nearly fair: at ' +
    CFG.PUSHER_RETURN.toFixed(1) + '% per coin, almost the whole cost of playing is the ' +
    'sit-down and the deck you leave behind, not a cut taken on each drop. Sitting here all ' +
    'day cannot beat the house either, because that figure is under 100% \u2014 a long visit ' +
    'gets closer to it and never passes it. The deck is cleared and reloaded every time you ' +
    'sit down, so nothing builds up here while you are away and nothing is lost by leaving ' +
    'whenever you like. A pusher has no paytable, so none of this was worked out on paper ' +
    '\u2014 it came from running the cabinet\u2019s own physics for tens of thousands of coins.';
}
