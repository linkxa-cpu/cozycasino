"use strict";

/* ============================ your icon around the casino ============================
   Where the people you make turn up: the seats at blackjack, the riders and the
   stands at the races, the bingo caller, your chip on the roulette table and on
   the last cabinet you opened, and you, when you win.

   Everybody else in the games is furniture, except the faces on the floor's own
   tiles: those are people, playing that game right now. The furniture never bet, never win, never have a name
   and are never made to look like somebody who is really there.
   Nothing here touches a result, and with no icon made the marks simply stay off. */
const HOUSE_LAST = () => SAVE_KEY + '.last';

// your other icons first, then the regulars, nobody twice
function houseGuests(n) {
  const mine = ppl.list.filter(p => p !== pplMe()), used = JSON.stringify(ppl.list);
  return mine.concat(AV_FOLK.filter(p => used.indexOf(JSON.stringify(p)) < 0)).slice(0, n);
}
// head and shoulders with nothing behind them, standing on `bottom`
function houseBust(g, p, x, bottom, s, mood) {
  g.save(); g.beginPath(); g.rect(x - s, bottom - s * 1.4, s * 2, s * 1.4); g.clip();
  avatarPaint(g, Object.assign({}, p, mood, { bare: 2 }), x, bottom - s * (p.kind === 'symbol' ? .40 : .27), s); g.restore();
}
const HAPPY = { mouth: 'grin', eyes: 'happy' };
// a canvas at the size it is shown; null when it is not shown at all
function houseCv(id) {
  const cv = document.getElementById(id), W = cv ? cv.clientWidth : 0, H = cv ? cv.clientHeight : 0;
  if (!W || !H) return null;
  const d = dpr2(), g = cv.getContext('2d'); cv.width = Math.round(W * d); cv.height = Math.round(H * d);
  g.setTransform(d, 0, 0, d, 0, 0); return { g, W, H, cv };
}
function houseSprite(w, h, f) {
  const d = dpr2(), c = document.createElement('canvas'); c.width = Math.ceil(w * d); c.height = Math.ceil(h * d);
  const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); f(g); return { c, w, h };
}

/* ---------- your chip, as a mark ---------- */
let houseChipKey = '';
function houseChip() {
  const me = pplMe(), key = JSON.stringify(me || null);
  document.body.classList.toggle('hasme', !!me);
  if (!me || key === houseChipKey) return; houseChipKey = key;
  const c = document.createElement('canvas'); c.width = c.height = 96;
  avatarPaint(c.getContext('2d'), Object.assign({}, me, { hat: 'none' }), 48, 48, 95, true);
  try { document.documentElement.style.setProperty('--mychip', 'url("' + c.toDataURL('image/png') + '")'); } catch (e) { /* ignore */ }
}
function houseHere(n) {
  try { if (document.querySelector('#floorgrid .cab:not(.shopcab):is([data-go="' + n + '"],[data-solo="' + n + '"])')) localStorage.setItem(HOUSE_LAST(), n); } catch (e) { /* ignore */ }
  if (n !== 'floor') return;
  signRun();
  let last = null; try { last = localStorage.getItem(HOUSE_LAST()); } catch (e) { /* ignore */ }
  document.querySelectorAll('#floorgrid .cab:not(.shopcab)').forEach(b => b.classList.toggle('here', (b.dataset.go || b.dataset.solo) === last));
}
// real people, on the game each has open
let houseWhoKey = '[]';
function houseWho(list) {
  const key = JSON.stringify(list.map(s => [s.u, s.at, s.name, s.icon])); if (key === houseWhoKey) return; houseWhoKey = key;
  document.querySelectorAll('#floorgrid .cab').forEach(b => {
    const old = b.querySelector('.cabwho'); if (old) old.remove(); b.removeAttribute('aria-description');
    const l = list.filter(s => s.at === (b.dataset.live || b.dataset.go)); if (!l.length) return;
    const w = scNode('span', 'cabwho'); w.setAttribute('aria-hidden', 'true'); w.append(...l.slice(0, l.length > 3 ? 2 : 3).map(scFace)); if (l.length > 3) w.append(scNode('i', '', '+' + (l.length - 2)));
    b.append(w); b.setAttribute('aria-description', l.map(s => s.name).join(', ') + (l.length > 1 ? ' are' : ' is') + ' playing');
  });
}
/* ---------- blackjack: three seats ---------- */
function houseSeats() {
  const v = houseCv('bjseats'); if (!v) return;
  const { g, W, H } = v; g.clearRect(0, 0, W, H); if (H < 58) return;
  const w = Math.min(W, 460), l = (W - w) / 2, rail = H - 13, s = Math.min(140, rail * 1.3), P = pal(), me = pplMe(), won = bjPhase === 'done' && bjNet > 0, two = houseGuests(2);
  two.forEach((p, i) => houseBust(g, p, l + w * (i ? .82 : .18), rail + 1, s * .86, won ? { mouth: 'grin' } : null));
  if (me) houseBust(g, me, W / 2, rail + 1, s, won ? HAPPY : null);
  else { g.strokeStyle = P.dim; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.arc(W / 2, rail - s * .42, s * .14, 0, 7); g.stroke(); g.beginPath(); g.arc(W / 2, rail + 2, s * .25, Math.PI, 0); g.stroke(); }
  const f = g.createLinearGradient(0, rail, 0, H); f.addColorStop(0, '#8a5530'); f.addColorStop(1, '#4a2814');
  g.fillStyle = f; g.strokeStyle = P.gold; g.lineWidth = 1.5; g.beginPath(); g.roundRect(l + 1, rail, w - 2, 12, 6); g.fill(); g.stroke();
}

/* ---------- the races: six riders, and the stands while it runs ---------- */
let houseRide = { key: '' };
function houseRiders(lane) {
  const me = pplMe(), key = [lane.toFixed(1), rc.pick, theme.symbols, dpr2(), JSON.stringify(ppl)].join();
  if (houseRide.key !== key) {
    const all = houseGuests(6);     // each keeps a lane; you take the one you picked
    houseRide = { key, list: [0, 1, 2, 3, 4, 5].map(i => { const own = i === rc.pick, p = own && me ? me : all[i], s = lane * (own ? .92 : .80) * (rcRacer().word === 'Horse' ? 1 : .76); return houseSprite(s * 1.1, s * .95, g => houseBust(g, Object.assign({}, p, { hat: 'none' }), s * .55, s * .94, s * 1.02)); }) };
  }
  return houseRide.list;
}
let houseFans = { key: '' };
function houseCrowd() {
  const cv = document.getElementById('rccrowd'), on = !!rcRun && rc.phase === 'run';
  if (cv.classList.contains('on') !== on) {
    cv.classList.toggle('on', on);
    if (on) { const a = document.getElementById('rcpicks'), b = document.getElementById('rcbets'); cv.style.top = a.offsetTop + 'px'; cv.style.left = a.offsetLeft + 'px'; cv.style.width = a.offsetWidth + 'px'; cv.style.height = b.offsetTop + b.offsetHeight - a.offsetTop + 'px'; houseFans.key = ''; }
  }
  if (!on) return;
  const W = cv.clientWidth, H = cv.clientHeight, d = dpr2(), P = pal(), key = [W, H, d, theme.palette, JSON.stringify(ppl)].join(), g = cv.getContext('2d'); if (!W || !H) return;
  const row = H / 3.05, n = Math.max(6, Math.round(W / 54));
  if (houseFans.key !== key) {
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    const s = Math.min(row * 1.5, W / n * 1.55);
    houseFans = { key, list: houseGuests(12).map((p, i) => houseSprite(s * 1.1, s * 1.05, q => houseBust(q, Object.assign({}, p, { hat: 'none' }), s * .55, s * 1.03, s, { mouth: i % 3 ? 'grin' : 'oh' }))) };
  }
  g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = P.felt2; g.fillRect(0, 0, W, H);
  // louder toward the line, the same in every race whoever is ahead
  const t = rcRun.t, up = 2 + 5 * Math.min(1, t / 6), F = houseFans.list;
  for (let r = 0; r < 3; r++) {
    const y = row * (r + 1) + 2, k = n - (r === 2 ? 1 : 0), q = .82 + r * .09;
    for (let i = 0; i < k; i++) { const f = F[(i * 5 + r * 7) % F.length], b = Math.abs(Math.sin(t * (4 + (i * 7 + r) % 3) + i * 1.9 + r)) * up; g.drawImage(f.c, W * (i + .5) / k - f.w * q / 2, y - f.h * q - b + 6, f.w * q, f.h * q); }
    g.fillStyle = P.table; g.fillRect(0, y - 4, W, row + 6); g.fillStyle = P.gold; g.fillRect(0, y - 4, W, 2);
  }
}

/* ---------- bingo: somebody to call them ---------- */
let houseCallT = 0;
function houseCaller(ball) {
  const v = houseCv('bingocaller'); if (!v) return;
  const who = houseGuests(2)[ppl.list.length > 1 ? 0 : 1], draw = m => { const q = houseCv('bingocaller'); if (q) houseBust(q.g, who, q.W / 2, q.H, q.H * 1.28, m); };
  if (!ball) { if (!houseCallT) draw(null); return; }
  clearTimeout(houseCallT);
  draw({ mouth: 'oh' }); houseCallT = setTimeout(() => { houseCallT = 0; draw(null); }, 420);
}

/* ---------- you, when you win ----------
   Every cabinet already marks a result that came out AHEAD with the class "up",
   and nothing else gets it, so this watches for that and never sees a loss or
   a part of a bet handed back. */
let houseWinRaf = 0;
function houseWin(net) {
  const box = net.parentElement, old = box.querySelector('.mewin'); if (old) old.remove();
  if (!net.classList.contains('up') || !pplMe() || !box.clientWidth) return;
  const meb = document.getElementById('meb'); meb.classList.remove('cheer'); void meb.offsetWidth; meb.classList.add('cheer');
  // only where the words leave room for you
  let right = 0; const R = document.createRange(), B = box.getBoundingClientRect();
  for (const e of box.children) { R.selectNodeContents(e); for (const r of R.getClientRects()) right = Math.max(right, r.right); }
  const H = box.clientHeight - 2, room = B.right - right - 10, s = Math.min(H * 1.32, room / .8, 170);
  if (s < 58) return;
  const cv = document.createElement('canvas'), w = Math.min(room, s * 1.5), d = dpr2(); cv.className = 'mewin'; cv.setAttribute('aria-hidden', 'true');
  cv.style.width = w + 'px'; cv.style.height = H + 'px'; cv.width = Math.round(w * d); cv.height = Math.round(H * d); box.append(cv);
  const g = cv.getContext('2d'), me = pplMe(), pop = houseSprite(s * 1.1, H, q => houseBust(q, me, s * .55, H, s, HAPPY)), t0 = performance.now();
  const bits = Array.from({ length: 16 }, (_, i) => ({ x: Math.random() * w, y: -Math.random() * H * .8, v: .8 + Math.random() * .7, a: Math.random() * 6, c: ['#ffd23a', '#ff5a8a', '#5ac8ff', '#7ee06a', '#c88aff'][i % 5] }));
  cancelAnimationFrame(houseWinRaf);
  const go = now => {
    const t = Math.max(0, (now - t0) / 1000), u = Math.min(1, t / .32), e = 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2);
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, H);
    g.drawImage(pop.c, w - s * .97, H * (1 - e) + Math.max(0, Math.sin(t * 9)) * -3 * Math.max(0, 1 - t / 1.4), pop.w, pop.h);
    for (const b of bits) { const y = b.y + t * b.v * H * 1.5; if (y > H + 6) continue; g.save(); g.translate(b.x + Math.sin(t * 5 + b.a) * 4, y); g.rotate(b.a + t * 6); g.fillStyle = b.c; g.fillRect(-3.5, -2, 7, 4); g.restore(); }
    if (t < 1.8 && cv.isConnected) houseWinRaf = requestAnimationFrame(go);
  };
  houseWinRaf = requestAnimationFrame(go);
}
const HOUSE_NETS = ['lvnet', 'slotnet', 'rounet', 'bjnet', 'vpnet', 'kennet', 'plnet', 'rcnet', 'scnet', 'dicenet', 'bingonet'];
if (typeof MutationObserver === 'function') {
  let due = null;
  const see = new MutationObserver(L => {
    // a screen may say the same thing twice while it settles; look once, after
    if (!due) { due = new Set(); setTimeout(() => { const s = due; due = null; s.forEach(n => { const now = n.className + n.textContent; if (n._said !== now) { n._said = now; houseWin(n); } }); }, 30); }
    L.forEach(m => due.add(m.target));
  });
  for (const id of HOUSE_NETS) { const n = document.getElementById(id); if (n) see.observe(n, { attributes: true, attributeFilter: ['class'] }); }
}
if (typeof addEventListener === 'function') addEventListener('resize', () => { if (screenNow === 'blackjack') houseSeats(); if (screenNow === 'bingo') houseCaller(); });

/* ---------- the lights around the sign ----------
   Real bulbs, one at a time, because a dotted border can only blink as a whole.
   Every other one, then a chase, then the whole sign swells three times, then a
   rest. Slow on purpose: nothing changes faster than about once a second, and no
   bulb ever goes fully dark, so it is a sign and not a strobe. */
const SIGN_SHOW = [['other', 7.2], ['chase', 8], ['flash', 4.2], ['still', 2.6]];
const SIGN_LAP = SIGN_SHOW.reduce((a, p) => a + p[1], 0), SIGN_LOW = .3;
const signEase = x => x * x * (3 - 2 * x);
// how lit bulb i of n is, in one act, t seconds into it
function signAct(act, i, n, t) {
  if (act === 'other') { const w = .5 - .5 * Math.cos(t / 2.4 * Math.PI * 2); return i % 2 ? signEase(w) : signEase(1 - w); }
  if (act === 'chase') { const d = ((i - t * 5) % 6 + 6) % 6; return signEase(Math.max(0, 1 - Math.min(d, 6 - d) / 1.7)); }
  if (act === 'flash') return signEase(.5 + .5 * Math.cos(t / 1.4 * Math.PI * 2));
  return .85;
}
function signLit(i, n, time) {
  let t = time % SIGN_LAP, k = 0;
  while (t >= SIGN_SHOW[k][1]) t -= SIGN_SHOW[k++][1];
  let v = signAct(SIGN_SHOW[k][0], i, n, t);
  if (t < .6) {                                     // each act melts into the next
    const p = SIGN_SHOW[(k + SIGN_SHOW.length - 1) % SIGN_SHOW.length], u = signEase(t / .6);
    v = signAct(p[0], i, n, p[1] + t) * (1 - u) + v * u;
  }
  return SIGN_LOW + (1 - SIGN_LOW) * v;
}
// n points evenly round a rounded box, from the middle of the top
function signSpots(w, h, r, x0, y0) {
  const A = w - 2 * r, B = h - 2 * r, q = Math.PI * r / 2, L = 2 * A + 2 * B + 4 * q;
  const n = Math.round(L / 11 / 6) * 6, out = [];   // a multiple of six, so both patterns close
  for (let i = 0; i < n; i++) {
    let s = (i / n * L + A / 2) % L, x, y;
    const arc = (cx, cy, a) => { x = cx + Math.cos(a) * r; y = cy + Math.sin(a) * r; };
    if (s < A) { x = r + s; y = 0; }
    else if ((s -= A) < q) arc(w - r, r, s / r - Math.PI / 2);
    else if ((s -= q) < B) { x = w; y = r + s; }
    else if ((s -= B) < q) arc(w - r, h - r, s / r);
    else if ((s -= q) < A) { x = w - r - s; y = h; }
    else if ((s -= A) < q) arc(r, h - r, s / r + Math.PI / 2);
    else if ((s -= q) < B) { x = 0; y = h - r - s; }
    else arc(r, r, (s - B) / r + Math.PI);
    out.push([x0 + x, y0 + y]);
  }
  return out;
}
let signRaf = 0, signLast = 0, signKit = { key: '' };
function signDraw(time) {
  const cv = document.getElementById('signcv'), W = cv.clientWidth, H = cv.clientHeight;
  if (!W || !H) return;
  const d = Math.min(3, window.devicePixelRatio || 1), gold = pal().gold, key = [W, H, d, gold].join();
  if (signKit.key !== key) {
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    const bulb = lit => {
      const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = Math.ceil(24 * d);
      g.setTransform(d, 0, 0, d, 12 * d, 12 * d);
      if (lit) {
        const a = g.createRadialGradient(0, 0, 1, 0, 0, 11);
        a.addColorStop(0, 'rgba(255,226,140,.62)'); a.addColorStop(.45, 'rgba(255,214,120,.2)'); a.addColorStop(1, 'rgba(255,214,120,0)');
        g.fillStyle = a; g.fillRect(-12, -12, 24, 24);
        g.fillStyle = gold; g.beginPath(); g.arc(0, 0, 3, 0, 7); g.fill();
        g.fillStyle = '#fffbe6'; g.beginPath(); g.arc(0, 0, 1.9, 0, 7); g.fill();
      } else {
        g.fillStyle = gold; g.beginPath(); g.arc(0, 0, 2.8, 0, 7); g.fill();
        g.fillStyle = 'rgba(0,0,0,.42)'; g.beginPath(); g.arc(0, 0, 2.8, 0, 7); g.fill();
      }
      return c;
    };
    // the canvas hangs 13px past the sign, and the bulbs sit where the dots were
    signKit = { key, off: bulb(false), on: bulb(true), at: signSpots(W - 21, H - 21, 15.5, 10.5, 10.5) };
  }
  const g = cv.getContext('2d'), n = signKit.at.length;
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
  signKit.at.forEach(([x, y], i) => {
    g.globalAlpha = 1; g.drawImage(signKit.off, x - 12, y - 12, 24, 24);
    g.globalAlpha = signLit(i, n, time); g.drawImage(signKit.on, x - 12, y - 12, 24, 24);
  });
  g.globalAlpha = 1;
}
// only while the floor is up, and no more often than a slow fade needs
function signRun() {
  if (signRaf) return;
  const go = now => {
    signRaf = 0;
    if (screenNow !== 'floor') return;
    if (now - signLast > 32) { signLast = now; signDraw(now / 1000); }
    signRaf = requestAnimationFrame(go);
  };
  signRaf = requestAnimationFrame(go);
}
