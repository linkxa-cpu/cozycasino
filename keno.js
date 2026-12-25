"use strict";

/* ============================ keno ============================
   Forty numbers, ten balls. Pick three to six, and what counts is how many of
   them come up. The tenth ball is gold: if it is one of yours, the win doubles.

   Forty and ten, where a hall plays eighty and twenty, because forty fit on a
   phone at a size a thumb can hit. The odds here are worked out exactly from
   that, never estimated: see kenChance and kenReturn.

   All ten balls are drawn when the bet is placed, in the order they are shown.
   Nothing about past draws is kept or displayed. The balls have no memory, and
   a list of "hot" numbers would only be a way of saying that they do. */
const KEN_KEY = () => SAVE_KEY + '.keno';
let ken = { picks: [], bet: 0, draw: null, phase: 'card' };     // card | draw | done
let kenAt = 0, kenTimer = 0;                // balls shown so far, and the next one's timer

/* ---------- the odds ---------- */
const kenChoose = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return k < 0 || k > n ? 0 : r; };
const kenChance = (n, k) => kenChoose(n, k) * kenChoose(40 - n, 10 - k) / kenChoose(40, 10);
// of k matches among ten balls, the gold one is a match k times in ten
const kenReturn = n => Object.keys(CFG.KENO_PAYS[n]).reduce((a, k) => a + kenChance(n, +k) * CFG.KENO_PAYS[n][k] * (1 + k / 10), 0) * 100;
function kenResult(picks, draw) {
  const hits = draw.filter(b => picks.indexOf(b) >= 0).length, gold = picks.indexOf(draw[9]) >= 0;
  const pay = (CFG.KENO_PAYS[picks.length] || {})[hits] || 0;
  return { hits, gold, mult: pay * (gold ? 2 : 1) };
}
function kenDeal(n) {                       // n different numbers out of forty, all alike
  const a = []; for (let i = 1; i <= 40; i++) a.push(i);
  for (let i = 0; i < n; i++) { const j = i + rnd(40 - i), t = a[i]; a[i] = a[j]; a[j] = t; }
  return a.slice(0, n);
}

/* ---------- play ---------- */
function kenSave() { try { localStorage.setItem(KEN_KEY(), JSON.stringify(lv && lv.cab === 'keno' ? { picks: ken.picks, bet: 0, draw: null, phase: 'card' } : ken)); } catch (e) { /* ignore */ } }
function kenLoad() {
  let o = null;
  try { o = JSON.parse(localStorage.getItem(KEN_KEY()) || 'null'); } catch (e) { return; }
  const nums = (a, lo, hi) => Array.isArray(a) && a.length >= lo && a.length <= hi && new Set(a).size === a.length && a.every(n => n >= 1 && n <= 40 && n % 1 === 0);
  if (!o || !nums(o.picks, 0, 6) || ['card', 'draw', 'done'].indexOf(o.phase) < 0) return;
  if (o.phase !== 'card' && (!nums(o.draw, 10, 10) || o.picks.length < 3 || CFG.SLOT_STAKES.indexOf(o.bet) < 0)) return;
  ken = { picks: o.picks, bet: o.bet || 0, draw: o.draw || null, phase: o.phase };
  kenAt = ken.draw ? 10 : 0;
  if (ken.phase === 'draw') kenSettle();
}
// a finished card is wiped by the first thing done to it; the numbers stay
function kenFresh() { if (ken.phase === 'done') { ken.phase = 'card'; ken.draw = null; kenAt = 0; } }
function kenPick(n) {
  if (ken.phase === 'draw') return; if (lcOn('keno') && lcIn()) return;
  initAudio(); kenFresh();
  const i = ken.picks.indexOf(n);
  if (i >= 0) { ken.picks.splice(i, 1); SFX.swap(); }
  else if (ken.picks.length < 6) { ken.picks.push(n); SFX.tick(); }
  else { SFX.refuse(); kenSync(); kenSay('Six is the most.', 'Tap one of yours to take it off.'); return; }
  kenSave(); kenSync();
}
// as many as you had, so a card of four stays a card of four
function kenQuick() {
  if (ken.phase === 'draw') return; if (lcOn('keno') && lcIn()) return;
  initAudio(); kenFresh();
  ken.picks = kenDeal(ken.picks.length >= 3 ? ken.picks.length : 5); SFX.coins(0); kenSave(); kenSync();
}
function kenClear() {
  if (ken.phase === 'draw') return; if (lcOn('keno') && lcIn()) return;
  initAudio(); kenFresh(); ken.picks = []; SFX.swap(); kenSave(); kenSync();
}
function kenMain() {
  initAudio();
  if (ken.phase === 'draw' || dockSettling() || ken.picks.length < 3) return;
  if (lcOn('keno')) { lcMain(); return; }
  const bet = BANK.kbet;
  houseStake(CFG.SLOT_STAKES[0]);
  if (!bankSpend(bet)) { kenSay('Ƶ' + bet.toLocaleString() + ' is more than you have.', 'Pick a smaller bet.'); return; }
  ken.bet = bet; ken.draw = kenDeal(10); ken.phase = 'draw'; kenAt = 0;
  kenSave(); SFX.level(); kenSync(); kenNext(CFG.KENO_FIRST_MS);
}
function kenNext(ms, f) { clearTimeout(kenTimer); kenTimer = setTimeout(f || kenBall, ms); }
function kenBall() {
  if (ken.phase !== 'draw') return;
  const b = ken.draw[kenAt++], hit = ken.picks.indexOf(b) >= 0, last = kenAt === 10;
  if (hit && last) SFX.seven(); else if (hit) SFX.clear(kenResult(ken.picks, ken.draw.slice(0, kenAt)).hits * 2); else SFX.reelStop(2);
  kenSync();
  if (last) kenNext(CFG.KENO_END_MS, kenSettle);
  else { if (kenAt === 9) SFX.lastReel(); kenNext(kenAt === 9 ? CFG.KENO_GOLD_MS : CFG.KENO_BALL_MS); }
}
function kenSettle() {
  if (ken.phase !== 'draw') return;
  clearTimeout(kenTimer);
  ken.phase = 'done'; kenAt = 10; dockTurn();
  const r = kenResult(ken.picks, ken.draw), won = r.mult * ken.bet;
  kenSave();                                // before the money, so it cannot be paid twice
  if (won && !(lv && lv.cab === 'keno')) bankEarn(won);
  if (screenNow === 'keno') { if (!won) SFX.wear(); else if (r.mult >= 50) SFX.jackpot(); else if (r.mult >= 5) SFX.seven(); else if (r.mult > 1) SFX.coins(2); }
  kenSync();
}
// Leaving settles it: the balls were drawn when the bet went down.
function kenClose() { if (lv && lv.cab === 'keno') return; if (ken.phase === 'draw') kenSettle(); }

/* ---------- the screen ---------- */
function kenSay(head, detail, cls) {
  const n = document.getElementById('kennet');
  n.textContent = head; n.className = cls || '';
  document.getElementById('kendet').textContent = detail || '';
}
function kenSync() {
  const $ = n => 'Ƶ' + Math.abs(n).toLocaleString(), n = ken.picks.length, live = ken.phase === 'draw', done = ken.phase === 'done';
  const shown = ken.draw ? ken.draw.slice(0, kenAt) : [], hits = shown.filter(b => ken.picks.indexOf(b) >= 0).length;
  const pays = CFG.KENO_PAYS[n], gold = kenAt === 10 && ken.draw && ken.picks.indexOf(ken.draw[9]) >= 0;
  if (live) kenSay(hits + ' of ' + n + ' so far', kenAt === 9 ? 'Gold ball next. Yours doubles a win.' : gold ? 'The gold ball is one of yours!' : kenAt ? 'Ball ' + kenAt + ' of 10' : $(ken.bet) + ' on ' + n + ' numbers.');
  else if (done) {
    const r = kenResult(ken.picks, ken.draw), won = r.mult * ken.bet, net = won - ken.bet, tail = r.gold && won ? ', doubled by the gold ball' : '';
    if (!ken.bet) kenSay('That\u2019s the draw', r.hits + ' of yours came up.'); else if (!won) kenSay(r.hits + ' of ' + n + ' \u00b7 \u2212' + $(ken.bet), Object.keys(pays)[0] + ' or more pays.', 'down');
    else if (!net) kenSay(r.hits + ' of ' + n + ' \u00b7 Even', $(won) + ' back.');
    else kenSay(r.hits + ' of ' + n + ' \u00b7 +' + $(net), $(won) + ' back' + tail + '.', 'up');
  } else kenSay(n ? n + (n === 1 ? ' number' : ' numbers') + ' picked' : 'Pick 3 to 6 numbers', n < 3 ? (n ? 3 - n + ' more to play.' : 'Or let Quick Pick choose.') : n < 6 ? 'Ready. You can add ' + (6 - n) + ' more.' : 'Ready.');

  [...document.getElementById('kengrid').children].forEach((b, i) => {
    const k = i + 1, mine = ken.picks.indexOf(k) >= 0, at = shown.indexOf(k), out = at >= 0;
    const cls = (mine ? 'mine' : '') + (out ? ' out' : '') + (at === 9 ? ' gold' : '');
    if (b.className !== cls) b.className = cls;
    b.setAttribute('aria-pressed', String(mine));
    b.setAttribute('aria-label', k + (mine ? ', yours' : '') + (out ? ', drawn' : ''));
    b.disabled = live;
  });
  [...document.getElementById('kenballs').children].forEach((e, i) => {
    const b = shown[i], cls = (b ? 'in' : '') + (b && ken.picks.indexOf(b) >= 0 ? ' hit' : '') + (i === 9 ? ' gold' : '');
    if (e.className !== cls) e.className = cls;
    e.textContent = b || (i === 9 ? '\u00d72' : '');
  });
  document.getElementById('kenpays').innerHTML = pays
    ? Object.keys(pays).map(k => '<div' + ((live || done) && hits === +k ? ' class="on"' : '') + '><small>' + k + ' of ' + n + '</small><b>' + pays[k].toLocaleString() + '\u00d7</b></div>').join('')
    : '<div><small>Prizes show here once three are picked</small></div>';
  document.querySelectorAll('#kenbets button').forEach(b => { b.disabled = live; b.setAttribute('aria-pressed', String(+b.dataset.v === BANK.kbet)); });
  document.getElementById('kenquick').disabled = live;
  document.getElementById('kenclear').disabled = live || !n;
  const m = document.getElementById('kenmain');
  m.disabled = live || n < 3;
  m.textContent = live ? 'DRAWING' : n < 3 ? 'PICK ' + (3 - n) + ' MORE' : 'PLAY \u00b7 ' + $(BANK.kbet);
  kenTable(pays ? n : 5);
  lcDock();
}
let kenTableFor = 0;
function kenTable(n) {
  if (kenTableFor === n) return;
  kenTableFor = n;
  const P = CFG.KENO_PAYS[n], one = p => p > .1 ? Math.round(p * 100) + '%' : '1 in ' + Math.round(1 / p).toLocaleString();
  document.getElementById('kentable').innerHTML = '<tr><td><b>Picking ' + n + '</b></td><td class="m">Pays</td><td class="m">Chance</td></tr>' +
    Object.keys(P).map(k => '<tr><td>' + k + ' of ' + n + '</td><td class="m">' + P[k].toLocaleString() + '\u00d7</td><td class="m">' + one(kenChance(n, +k)) + '</td></tr>').join('');
  document.getElementById('kenrtp').textContent = 'A card of ' + n + ' returns ' + kenReturn(n).toFixed(1) + '% over time, gold ball included. Nothing here pays less than the bet.';
}
function kenOpen() {
  const grid = document.getElementById('kengrid');
  if (!grid.childElementCount) {
    for (let k = 1; k <= 40; k++) { const b = document.createElement('button'); b.innerHTML = '<i>' + k + '</i>'; b.addEventListener('click', () => kenPick(k)); grid.appendChild(b); }
    document.getElementById('kenballs').innerHTML = '<span></span>'.repeat(10);
    const row = document.getElementById('kenbets');
    row.innerHTML = CFG.SLOT_STAKES.map(n => '<button data-v="' + n + '">BET<b>Ƶ' + n.toLocaleString() + '</b></button>').join('');
    row.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { BANK.kbet = +b.dataset.v; bankSave(); SFX.swap(); kenSync(); }));
    document.getElementById('kenmain').addEventListener('click', kenMain);
    document.getElementById('kenquick').addEventListener('click', kenQuick);
    document.getElementById('kenclear').addEventListener('click', kenClear);
  }
  kenSync();
}
