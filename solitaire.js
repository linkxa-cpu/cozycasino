"use strict";

/* ============================ solitaire ============================
   One card at a time, as many passes as you like, free undo and free hints.
   It is free to play and pays by the card, so it has nothing to lose: a deal
   left half done stays exactly as it was. */
const SOL_KEY = () => SAVE_KEY + '.sol';
const SOL_NAMES = ['Ace', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'Jack', 'Queen', 'King'];
let sol = null;           // the klondike state, plus { best, won, moves, undo: [states] }
let solLine = null;       // state key -> the next move of a line known to win
let solMark = [], solMarkT = 0, solArmed = 0, solAuto = 0, solMsg = '';

function solSave() {
  try { if (sol) localStorage.setItem(SOL_KEY(), JSON.stringify(Object.assign({}, sol, { undo: sol.undo.slice(-80) }))); }
  catch (e) { /* ignore */ }
}
// fifty-two different cards, every column in order, or it is not a deal
function solValid(o) {
  try {
    const seen = new Set(), put = c => { if (c % 1 || c < 0 || c > 51 || seen.has(c)) throw 0; seen.add(c); };
    if (o.t.length !== 7 || o.dn.length !== 7 || o.f.length !== 4) return false;
    o.t.forEach((col, i) => {
      if (o.dn[i] % 1 || o.dn[i] < 0 || (col.length ? o.dn[i] >= col.length : o.dn[i])) throw 0;
      col.forEach(put);
    });
    o.st.forEach(put); o.wa.forEach(put);
    o.f.forEach((n, k) => { for (let r = 0; r < n; r++) put(r * 4 + k); });
    return seen.size === 52;
  } catch (e) { return false; }
}
function solLoad() {
  let o = null;
  try { o = JSON.parse(localStorage.getItem(SOL_KEY()) || 'null'); } catch (e) { return; }
  if (!o || !solValid(o)) return;
  sol = klCopy(o);
  sol.best = Math.max(klUp(o), Math.min(52, o.best | 0));
  sol.won = Math.max(0, +o.won || 0);
  sol.undo = Array.isArray(o.undo) ? o.undo.filter(solValid).map(klCopy) : [];
}
function solNew() {
  solStop();
  sol = Object.assign(klDeal(), { best: 0, won: 0, undo: [] });
  solLine = null; solMark = []; solMsg = 'Red on black, going down.';
  solSave();
}

/* Pays for a card the first time the deal gets that many up. Taking one down
   and putting it back pays nothing, and Undo never takes money away. */
function solPay() {
  const up = klUp(sol);
  if (up <= sol.best) return;
  let pay = (up - sol.best) * CFG.SOL_CARD;
  if (up === 52) pay += CFG.SOL_WIN;
  sol.best = up; sol.won += pay;
  solSave();                              // written down before it is paid
  bankEarn(pay);
}
function solDo(m) {
  if (!sol || !klLegal(sol, m)) return false;
  if (solLine) { const w = solLine[klKey(sol)]; if (!w || w.f !== m.f || w.n !== m.n || w.t !== m.t) solLine = null; }
  sol.undo.push(klCopy(sol));
  if (sol.undo.length > 600) sol.undo.shift();
  klApply(sol, m);
  solMark = []; solMsg = '';
  if (m.t >= 8) SFX.coins(0); else SFX.swap();
  solSave(); solPay();
  if (klUp(sol) === 52) solWin();
  return true;
}
function solMove(m) { const ok = solDo(m); if (ok) solRender(); return ok; }
function solUndo() {
  if (!sol || !sol.undo.length || klUp(sol) === 52) return;
  initAudio(); solStop();
  Object.assign(sol, sol.undo.pop());
  solMark = []; solMsg = ''; solLine = null;
  SFX.swap(); solSave(); solRender();
}
function solDraw() {
  initAudio();
  if (!sol || solAuto) return;
  if (klUp(sol) === 52) { if (!dockSettling()) { solNew(); solRender(true); } return; }
  if (klOpen(sol)) { solFinish(); return; }
  solMove({ f: 12, n: 0, t: 12 });
}
/* Everything is face up, so there is nothing left to decide. */
function solFinish() {
  const step = () => {
    solAuto = 0;
    if (!sol || klUp(sol) === 52 || screenNow !== 'solitaire') return;
    let m = null;
    for (let i = 0; i < 8 && !m; i++) for (let k = 0; k < 4 && !m; k++)
      if (klLegal(sol, { f: i, n: 1, t: 8 + k })) m = { f: i, n: 1, t: 8 + k };
    solMove(m || { f: 12, n: 0, t: 12 });
    if (klUp(sol) < 52) solAuto = setTimeout(step, m ? 85 : 45);
  };
  step();
}
function solStop() { clearTimeout(solAuto); solAuto = 0; }

/* The best place for a tapped card: up if it can go, then onto another card,
   and into an empty column only when that uncovers something. */
function solBest(f, n) {
  const c = klCards(sol, f, n)[0];
  if (c === undefined) return null;
  if (n === 1 && klLegal(sol, { f, n, t: 8 + (c & 3) })) return { f, n, t: 8 + (c & 3) };
  let empty = null;
  for (let j = 0; j < 7; j++) if (klLegal(sol, { f, n, t: j })) {
    if (sol.t[j].length) return { f, n, t: j };
    if (!empty && (f > 6 || sol.t[f].length > n)) empty = { f, n, t: j };
  }
  return empty;
}
function solWhere(c) {              // which pile a card is in, and how many move with it
  for (let i = 0; i < 7; i++) {
    const k = sol.t[i].indexOf(c);
    if (k >= 0) return k < sol.dn[i] ? null : { f: i, n: sol.t[i].length - k };
  }
  if (sol.wa.length && sol.wa[sol.wa.length - 1] === c) return { f: 7, n: 1 };
  if (sol.f[c & 3] === klR(c) + 1) return { f: 8 + (c & 3), n: 1 };
  return null;
}
function solTap(c) {
  initAudio();
  if (solAuto || klUp(sol) === 52) return;
  if (sol.st.indexOf(c) >= 0) { solMove({ f: 12, n: 0, t: 12 }); return; }
  const w = solWhere(c);
  if (!w || w.f > 7) return;        // a card already up comes back down by dragging only
  const m = solBest(w.f, w.n);
  if (m) { solMove(m); return; }
  const el = solEls[c];
  el.classList.remove('no'); void el.offsetWidth; el.classList.add('no');
  SFX.refuse(); solMsg = 'That one has nowhere to go.'; solHead();
}
/* The hint plays the deal out and shows the first move of a line that wins.
   When it cannot find one it says so, rather than pointing somewhere anyway. */
function solHint() {
  initAudio();
  if (!sol || solAuto || klUp(sol) === 52) return;
  let m = solLine && solLine[klKey(sol)];
  if (!m) {
    const line = klSolve(sol, 80);
    if (!line) {
      solMark = []; solMsg = sol.undo.length ? 'No way to win found. Undo a bit.' : 'No way to win found.';
      SFX.refuse(); solRender(); return;
    }
    solLine = {};
    // walked backwards in effect: a state met twice keeps its LAST move, so
    // following the hints can never go round in a circle
    const s = klCopy(sol);
    for (const x of line) { solLine[klKey(s)] = x; klApply(s, x); }
    m = solLine[klKey(sol)];
  }
  if (m.f === 12) { solMark = ['draw']; solMsg = sol.st.length ? 'Draw a card.' : 'Turn the deck over.'; }
  else {
    const c = klCards(sol, m.f, m.n)[0], col = m.t < 7 ? sol.t[m.t] : null;
    solMark = [c, m.t >= 8 ? 'f' + (m.t - 8) : col.length ? col[col.length - 1] : 't' + m.t];
    solMsg = SOL_NAMES[klR(c)] + (m.t >= 8 ? ' goes up.' : col.length ? ' onto the ' + SOL_NAMES[klR(col[col.length - 1])] + '.' : ' to the empty space.');
  }
  SFX.tick(); solRender();
}
function solWin() {
  dockTurn();
  solMsg = 'All fifty-two up!';
  SFX.jackpot(); houseCheer();
}

/* ---------- the table ---------- */
let solEls = [], solSlots = {}, solG = null, solSkin = '', solDrag = null;

function solPaint(el, c, up) {
  const cv = el.firstChild, d = dpr2(), w = solG.w, h = solG.h, g = cv.getContext('2d');
  cv.width = w * d; cv.height = h * d;
  g.setTransform(d, 0, 0, d, 0, 0);
  if (!up) { paintCardBack(g, 1, 1, w - 2, h - 2, 5); return; }
  const sk = cardSkin(), red = klRed(c);
  cardRoundRect(g, 1, 1, w - 2, h - 2, 5);
  g.fillStyle = sk.face; g.fill();
  // Colour is a rule in this game and the symbols cannot carry it, so the rank
  // sits on a tab of its own: red, or black. It is the part that still shows
  // when another card is lying on this one.
  g.save(); g.clip();
  const tab = w * .52;
  g.fillStyle = red ? '#b3202e' : '#1c2126';
  g.fillRect(0, 0, tab, 23);
  g.fillStyle = '#fff'; g.font = '800 18px ui-sans-serif,system-ui,sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(CARD_RANK_TEXT[klR(c)], tab / 2 + .5, 13);
  drawSymbolEdged(g, c & 3, tab + (w - tab) / 2 - 1, 12, Math.min(20, w * .4), sk.edgeSym);
  drawSymbolEdged(g, c & 3, w / 2, 23 + (h - 23) / 2, Math.min(w * .74, h - 30), sk.edgeSym);
  g.restore();
  cardRoundRect(g, 1, 1, w - 2, h - 2, 5);
  g.strokeStyle = red ? '#b3202e' : '#1c2126'; g.lineWidth = 2; g.stroke();
}
function solLayout() {
  const host = document.getElementById('soltable'), W = host.clientWidth, H = host.clientHeight;
  if (!W || !H) return false;
  const gap = 4, w = Math.floor((W - gap * 6) / 7), h = Math.round(Math.min(w * 1.42, H * .2));
  solG = { w, h, gap, x: i => Math.round((W - (w * 7 + gap * 6)) / 2) + i * (w + gap), y: h + 10, H };
  return true;
}
function solBuild() {
  const host = document.getElementById('soltable');
  if (host.childElementCount) return;
  const slot = (id, label) => {
    const e = document.createElement('div');
    e.className = 'solslot'; e.dataset.slot = id;
    e.innerHTML = '<canvas></canvas>' + (label || '');
    host.appendChild(e); solSlots[id] = e;
  };
  for (let k = 0; k < 4; k++) slot('f' + k);
  for (let i = 0; i < 7; i++) slot('t' + i);
  slot('draw', '<span>\u21bb</span>');
  for (let c = 0; c < 52; c++) {
    const e = document.createElement('button');
    e.className = 'solc'; e.dataset.c = c;
    e.innerHTML = '<canvas></canvas>';
    host.appendChild(e); solEls.push(e);
  }
  solWire(host);
  document.getElementById('solundo').addEventListener('click', solUndo);
  document.getElementById('solhint').addEventListener('click', solHint);
  document.getElementById('soldraw').addEventListener('click', solDraw);
  document.getElementById('solnew').addEventListener('click', () => {
    initAudio();
    // nothing is lost but the deal, so it asks once and only if you have played
    if (!solArmed && sol && sol.undo.length && klUp(sol) < 52) {
      solArmed = setTimeout(() => { solArmed = 0; solHead(); }, 4000); solHead(); return;
    }
    clearTimeout(solArmed); solArmed = 0;
    solNew(); solRender(true);
  });
  const $ = n => 'Ƶ' + n.toLocaleString();
  document.getElementById('solpay').textContent =
    'This one is free. Every card that goes up for the first time pays ' + $(CFG.SOL_CARD) + ', and all fifty-two pay ' +
    $(CFG.SOL_WIN) + ' more, so a finished deal is worth ' + $(CFG.SOL_CARD * 52 + CFG.SOL_WIN) + '. Undo never takes any of it back.';
}
function solHead() {
  const up = klUp(sol), done = up === 52;
  document.getElementById('solnet').textContent = up + ' of 52 up \u00b7 Ƶ' + sol.won.toLocaleString();
  document.getElementById('solsay').textContent = solArmed ? 'Give up this deal?' : solMsg;
  document.getElementById('solnew').textContent = solArmed ? 'Yes, new' : 'New deal';
  document.getElementById('solnew').style.visibility = done ? 'hidden' : '';
  document.getElementById('solundo').disabled = !sol.undo.length || done;
  document.getElementById('solhint').disabled = done;
  const b = document.getElementById('soldraw');
  b.textContent = done ? 'NEW DEAL' : klOpen(sol) ? 'FINISH' : sol.st.length ? 'DRAW \u00b7 ' + sol.st.length : 'FLIP DECK';
  b.disabled = !done && !klOpen(sol) && !sol.st.length && !sol.wa.length;
  b.classList.toggle('lit', solMark[0] === 'draw');
}
function solPlace(el, x, y, z) {
  el.style.transform = 'translate(' + x + 'px,' + y + 'px)';
  el.style.zIndex = z;
}
/* Where every card is. Cards are moved, never redrawn, so a move is a slide
   the browser does by itself. fresh deals them out from the stock. */
function solRender(fresh) {
  if (!sol || !solEls.length || !solLayout()) { if (sol) solHead(); return; }
  const G = solG, skin = [theme.symbols, theme.palette, G.w, G.h].join(), repaint = skin !== solSkin;
  solSkin = skin;
  const size = e => { e.style.width = G.w + 'px'; e.style.height = G.h + 'px'; };
  if (repaint) {
    Object.values(solSlots).forEach(size); solEls.forEach(size);
    for (let k = 0; k < 4; k++) {
      solPlace(solSlots['f' + k], G.x(k), 0, 0);
      const cv = solSlots['f' + k].firstChild, d = dpr2(), g = cv.getContext('2d');
      cv.width = G.w * d; cv.height = G.h * d; g.setTransform(d, 0, 0, d, 0, 0);
      g.globalAlpha = .4; drawSymbol(g, k, G.w / 2, G.h / 2, G.w * .6);
    }
    for (let i = 0; i < 7; i++) solPlace(solSlots['t' + i], G.x(i), G.y, 0);
    solPlace(solSlots.draw, G.x(6), 0, 0);
  }
  const done = klUp(sol) === 52;
  const put = (c, x, y, z, up, live, label) => {
    const el = solEls[c], was = el.dataset.up;
    if (fresh) { el.classList.add('still'); el.classList.remove('fly'); solPlace(el, G.x(6), 0, z); }
    if (repaint || was !== String(up)) {
      el.dataset.up = String(up); solPaint(el, c, up);
      if (was && !repaint && !fresh) { el.classList.remove('turn'); void el.offsetWidth; el.classList.add('turn'); }
    }
    el.classList.toggle('mark', solMark.indexOf(c) >= 0);
    el.tabIndex = live ? 0 : -1;
    el.setAttribute('aria-label', label || (up ? SOL_NAMES[klR(c)] + ' of ' + symName(c & 3) + (klRed(c) ? ', red' : ', black') : 'Face down'));
    if (fresh) { void el.offsetWidth; el.classList.remove('still'); el.style.transitionDelay = fresh && z < 60 ? z * 14 + 'ms' : ''; }
    else el.style.transitionDelay = '';
    solPlace(el, x, y, z);
  };
  let z = 1;
  for (let i = 0; i < 7; i++) {
    const col = sol.t[i], dn = sol.dn[i], upN = col.length - dn, room = G.H - G.y - G.h - 4;
    const a = Math.min(9, room / 14), b = upN > 1 ? Math.min(29, (room - dn * a) / (upN - 1)) : 0;
    col.forEach((c, k) => put(c, G.x(i), Math.round(G.y + (k < dn ? k * a : dn * a + (k - dn) * b)), z++, k >= dn, k >= dn));
    solSlots['t' + i].classList.toggle('mark', solMark.indexOf('t' + i) >= 0);
  }
  for (let k = 0; k < 4; k++) {
    for (let r = 0; r < sol.f[k]; r++) put(r * 4 + k, G.x(k), 0, 60 + r, true, r === sol.f[k] - 1);
    solSlots['f' + k].classList.toggle('mark', solMark.indexOf('f' + k) >= 0);
    // a card on top of the slot has to carry the glow for it
    if (solMark.indexOf('f' + k) >= 0 && sol.f[k]) solEls[(sol.f[k] - 1) * 4 + k].classList.add('mark');
  }
  sol.wa.forEach((c, k) => put(c, G.x(5), 0, 60 + k, true, k === sol.wa.length - 1));
  sol.st.forEach((c, k) => put(c, G.x(6), 0, 60 + k, false, k === sol.st.length - 1, 'Draw a card, ' + sol.st.length + ' left'));
  if (solMark[0] === 'draw' && sol.st.length) solEls[sol.st[sol.st.length - 1]].classList.add('mark');
  solSlots.draw.classList.toggle('mark', solMark[0] === 'draw');
  if (done && !fresh) solEls.forEach((el, c) => {
    // the pack goes up like a handful of confetti
    el.style.setProperty('--dx', (Math.random() * 2 - 1) * G.w * 5 + 'px');
    el.style.setProperty('--dr', (Math.random() * 2 - 1) * 540 + 'deg');
    el.firstChild.style.animationDelay = 300 + (51 - c) * 28 + 'ms';
    el.classList.add('fly');
  }); else if (!done) solEls.forEach(el => el.classList.remove('fly'));
  solHead();
}

/* Tap to send, or drag to choose. One path for finger, pen and mouse. */
function solWire(host) {
  const pos = e => { const r = host.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  host.addEventListener('pointerdown', e => {
    const el = e.target.closest('.solc');
    if (!el || solDrag || solAuto || !sol) return;
    const c = +el.dataset.c, w = solWhere(c), [x, y] = pos(e);
    solDrag = { id: e.pointerId, c, w, x, y, on: false,
                els: w ? klCards(sol, w.f, w.n).map(k => solEls[k]) : [] };
    solDrag.at = solDrag.els.map(k => { const m = /translate\((-?[\d.]+)px, ?(-?[\d.]+)px/.exec(k.style.transform); return m ? [+m[1], +m[2]] : [0, 0]; });
    try { host.setPointerCapture(e.pointerId); } catch (x) { /* a pointer that is already gone */ }
  });
  host.addEventListener('pointermove', e => {
    const d = solDrag;
    if (!d || e.pointerId !== d.id || !d.w) return;
    const [x, y] = pos(e);
    if (!d.on && Math.hypot(x - d.x, y - d.y) < 8) return;
    d.on = true;
    d.dx = x - d.x; d.dy = y - d.y;
    d.els.forEach((el, i) => { el.classList.add('still'); solPlace(el, d.at[i][0] + d.dx, d.at[i][1] + d.dy, 500 + i); });
  });
  const end = (e, cancel) => {
    const d = solDrag;
    if (!d || e.pointerId !== d.id) return;
    solDrag = null;
    d.els.forEach(el => el.classList.remove('still'));
    if (!d.on) { if (!cancel) solTap(d.c); return; }
    const G = solG, cx = d.at[0][0] + d.dx + G.w / 2, cy = d.at[0][1] + d.dy;
    // whichever column the middle of the card is nearest to
    let j = 0;
    for (let i = 1; i < 7; i++) if (Math.abs(G.x(i) + G.w / 2 - cx) < Math.abs(G.x(j) + G.w / 2 - cx)) j = i;
    let m = null;
    if (!cancel) {
      if (cy < G.h * .6 && j < 4) m = { f: d.w.f, n: d.w.n, t: 8 + (d.c & 3) };
      else m = { f: d.w.f, n: d.w.n, t: j };
    }
    initAudio();
    if (!m || !solMove(m)) solRender();       // slides back to where it was
  };
  host.addEventListener('pointerup', e => end(e, false));
  host.addEventListener('pointercancel', e => end(e, true));
  // leaving mid-drag: no pointerup ever comes, and the table must not wait for it
  host.addEventListener('lostpointercapture', e => end(e, true));
  host.addEventListener('click', e => {
    if (e.target.closest('[data-slot="draw"]')) { solDraw(); return; }
    const el = e.target.closest('.solc');
    if (el && e.detail === 0) solTap(+el.dataset.c);          // the keyboard
  });
}
function solOpen() {
  solBuild();
  const fresh = !sol;
  if (fresh) solNew();
  solSkin = '';
  solRender(fresh);
}
