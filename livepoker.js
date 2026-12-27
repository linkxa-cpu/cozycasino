"use strict";

/* ============================ poker, at the table ============================
   What a poker table looks like from one chair. holdem.js decides everything;
   this shows it, and asks. With people it hears from the server. With nobody
   signed in, or no signal, the same rules run right here against the dealer,
   and that table is kept on the phone so that closing the page loses nothing. */
const LV_SOLO = 'SOLO00', PK_SOLO_KEY = () => SAVE_KEY + '.poker';
let pkRaise = false;
const pkZ = n => 'Ƶ' + n.toLocaleString();
const pkV = () => lv && lv.pk;
const pkMine = () => { const v = pkV(); return v ? v.seats.find(s => +s.u === lv.you) || null : null; };
const pkSt = () => { const v = pkV(); return v && v.hand ? v.hand.st.find(s => +s.u === lv.you) || null : null; };
const pkIn = () => { const s = pkSt(), v = pkV(); return !!s && !v.hand.done && !s.folded; };
const pkName = u => u === 'd' ? 'Dealer' : lvName(+u);

/* ---------- a table with only the dealer, on this phone ---------- */
function pkSoloLoad() { try { const o = JSON.parse(localStorage.getItem(PK_SOLO_KEY()) || 'null'); return o && o.T && Array.isArray(o.T.who) && HD_BUYS.indexOf(o.T.buy) >= 0 && o.T.seats && lvOwing.some(r => r.rid === o.rid) ? o : null; } catch (e) { return null; } }
function pkSoloKeep() { try { if (lv.T.seats['1']) localStorage.setItem(PK_SOLO_KEY(), JSON.stringify({ T: lv.T, rid: lv.rid })); else localStorage.removeItem(PK_SOLO_KEY()); } catch (e) { /* ignore */ } }
function lvSoloSit() {
  lvLeave(); const was = pkSoloLoad();
  lv = { code: LV_SOLO, game: 'poker', local: true, you: 1, st: { steps: 0 }, seats: [{ u: 1, name: pplName() || 'You', icon: pplMe(), here: true }], chat: [], called: [], phase: 'open', wait: -1, waitAt: 0, T: was ? was.T : hdNew(), rid: was ? was.rid : '', ws: { readyState: 1, send() {}, close() {} } };
  showScreen('table'); pkSoloRun();
}
function pkSoloRun() {
  const me = lv; if (!me || !me.local) return; clearTimeout(me.solo); const T = me.T, now = Date.now(); hdTick(T, now);
  const home = T.paid; T.paid = []; pkSoloKeep(); for (const p of home) { const rid = me.rid; me.rid = ''; pkSoloKeep(); lvHear({ t: 'won', rid, win: p.chips }); }
  lvHear({ t: 'pk', v: hdView(T, '1', now) }); const next = hdNext(T); if (next) me.solo = setTimeout(pkSoloRun, Math.max(20, next - Date.now()));
}
function lvSoloSay(o) {
  const T = lv.T, now = Date.now();
  if (o.t === 'in') { if (hdSit(T, '1', o.n, now)) lv.rid = o.rid; else { lvHear({ t: 'no', rid: o.rid }); return; } }
  else if (o.t === 'out') hdLeave(T, '1', now); else if (o.t === 'act') hdAct(T, '1', o.a, o.n || 0, now); else if (o.t === 'deal') hdDeal(T, '1'); else return;
  pkSoloRun();
}
/* The page was closed at that table. Between hands the chips just come home; a
   hand cut off in the middle waits, exactly as it was, until poker is opened. */
const pkSoloLive = () => { const o = pkSoloLoad(); return !!o && hdLive(o.T); };
function lvSoloHome() {
  const o = pkSoloLoad(); if (!o) { const i = lvOwing.findIndex(r => r.code === LV_SOLO); if (i >= 0) lvSettle(lvOwing[i].rid, null); return; }
  if (hdLive(o.T)) return; const s = o.T.seats['1'];
  try { localStorage.removeItem(PK_SOLO_KEY()); } catch (e) { /* ignore */ }
  lvSettle(o.rid, s ? s.chips : 0);
}

/* ---------- hearing ---------- */
function pkHear(v, here) {
  const was = lv.pk; lv.pk = v; lv.pkAt = performance.now(); const a = was && was.hand, b = v.hand;
  if (!b || !b.may) pkRaise = false;
  if (here && b) {
    const fresh = !a || (a.done && !b.done), mine = b.may && !(a && a.may && a.turn === b.turn && a.street === b.street && a.to === b.to);
    if (fresh || b.board.length > a.board.length) SFX.swap(); else if (b.pot > a.pot) SFX.chip(); else if (mine) SFX.tick();
    if (b.done && !(a && a.done)) { lv.resAt = performance.now(); const r = (b.res || []).find(x => +x.u === lv.you); if (r) { if (r.net > 0) SFX.coins(2); else if (r.net < 0) SFX.wear(); } }
  }
  clearInterval(lv.tick); if (v.stuck >= 0 && pkSt() && String(b.turn) !== String(lv.you)) { const me = lv; me.tick = setInterval(() => { if (lv === me) pkDock(); }, 1000); }
  if (!lv.pkSaid || (b && !b.done)) { lv.pkSaid = false; pkStatus(); }
  lvDraw();
}
// getting up: whatever was in front of you
function pkHome(m) {
  const r = lvOwing.find(x => x.rid === m.rid), cost = r ? r.cost : 0; if (lvSettle(m.rid, m.win)) lvSend({ t: 'got', ids: [m.rid] }); if (lv.mine && lv.mine.rid === m.rid) lv.mine = null;
  if (r) { const n = m.win - cost; lv.pkSaid = true; lvSay(m.win ? wonSay(m.win) : 'Out of chips', m.win ? 'Back in your wallet.' : '', n > 0); }
}
/* Walking off. With nothing in the pot the chips come straight home; in the
   middle of a hand there is a minute to come back to it. */
function pkLeaving() {
  if (lv.local) { if (!pkIn() && lv.T.seats['1']) lvSend({ t: 'out' }); return; }
  if (pkMine() && !pkIn()) { lvSend({ t: 'out' }); setTimeout(lvChase, 1500); } else if (pkMine()) setTimeout(lvChase, 200000);
}

/* ---------- saying ---------- */
function pkStatus() {
  const v = pkV(); if (!v || lv.over) return; const h = v.hand, me = pkMine(), st = pkSt();
  if (h && h.done && h.res) {
    const r = h.res.find(x => +x.u === lv.you), w = h.res.filter(x => x.win > 0 && x.net > 0).sort((a, b) => b.net - a.net)[0] || h.res.find(x => x.win > 0);
    const how = w ? pkName(w.u) + (+w.u === lv.you ? ' win' : ' wins') + (w.kind >= 0 ? ' with ' + pkKind(w.kind) : '') + '.' : '';
    if (r && r.win > 0) lvSay(wonSay(r.win), h.res.filter(x => x.win > 0).length > 1 && r.win > 0 && r.net === 0 ? 'Split pot.' : how, r.net > 0); else lvSay(how.replace(/\.$/, ''), ''); return;
  }
  if (h) {
    if (h.may) { lvSay('Your turn', h.may.call ? pkZ(h.may.call) + ' to stay in.' : 'Check, or bet.'); return; }
    if (st && st.folded) { lvSay('You folded', h.turn ? pkName(h.turn) + '\u2019s turn.' : ''); return; }
    lvSay(h.turn ? pkName(h.turn) + '\u2019s turn' : pkIn() && st.allin ? 'All in!' : 'Next card\u2026', st ? '' : me ? 'You\u2019re in the next hand.' : 'Sit down to join the next hand.'); return;
  }
  if (!me) { lvSay(v.seats.length ? 'Sit down to play' : 'Pick a table price', v.seats.length ? '' : 'Your chips come back when you leave.'); return; }
  lvSay(me.out ? 'Sitting out' : 'You\u2019re in', '');
}
const pkKind = k => k === 0 ? 'a high card' : k === 1 || k === 4 || k === 5 || k === 6 || k === 8 || k === 9 ? 'a ' + HD_NAMES[k].toLowerCase() : HD_NAMES[k].toLowerCase();

/* ---------- drawing ---------- */
function pkDraw() {
  const v = pkV(), strip = lvEl('lvseats'); lvEl('tableScreen').classList.add('bj'); lvEl('lvfelt').style.display = ''; lvEl('lvfelt').setAttribute('aria-label', 'The poker table'); ball0();
  const here = lv.seats.filter(s => s.here || (v && v.seats.some(x => +x.u === s.u))), all = v && v.seats.some(x => x.u === 'd') ? here.concat({ u: 'd', name: 'Dealer', here: true }) : here;
  strip.replaceChildren(...all.map(s => {
    const x = v && v.seats.find(y => String(y.u) === String(s.u)), h = v && v.hand, p = h && h.st.find(y => String(y.u) === String(s.u)), turn = h && !h.done && String(h.turn) === String(s.u);
    const d = scNode('div', 'lvseat' + (s.here && !(p && p.folded) ? '' : ' away') + (s.u === lv.you ? ' me' : '') + (turn ? ' turn' : '')), f = s.u === 'd' ? scNode('span', 'scface dealer', 'D') : scFace(s), tag = !x ? 'watching' : p && p.folded && !h.done ? 'folded' : p && p.allin && !h.done ? 'all in' : x.out ? 'out' : x.chips.toLocaleString();
    const q = scNode('span'); q.append(scNode('b', '', s.name), scNode('i', '', tag)); d.append(f, q); d.setAttribute('aria-label', s.name + ', ' + (x ? pkZ(x.chips) : 'watching') + (turn ? ', to play' : '') + (p && p.folded ? ', folded' : '')); const r = h && h.done && h.res && h.res.find(y => String(y.u) === String(s.u)); lvJoy(d, r && r.net > 0, lv.resAt); return d;
  }));
  const t = strip.querySelector('.turn'); if (t && strip.scrollWidth > strip.clientWidth) strip.scrollLeft = t.offsetLeft - strip.clientWidth / 2 + 40;
  pkDock(); lvTalk(); pkFelt();
}
function pkFelt() {
  const cv = lvEl('lvfelt'), W = cv.clientWidth, H = cv.clientHeight, v = pkV(); if (!W || !H || !v) return; const d = dpr2(), g = cv.getContext('2d'), P = pal(), h = v.hand;
  cv.width = Math.round(W * d); cv.height = Math.round(H * d); g.setTransform(d, 0, 0, d, 0, 0);
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, P.table); bg.addColorStop(1, P.felt); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const say = (t, x, y, px, lit, al, max) => { g.font = (px > 19 ? 800 : 700) + ' ' + px + 'px system-ui,sans-serif'; g.textAlign = al || 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = lit ? P.ink : P.dim; g.fillText(t, x, y, max); };
  if (!h) { say('Texas Hold\u2019em', W / 2, H / 2 - 4, 22, true, 'center'); say(v.buy ? 'Blinds ' + v.buy / 100 + ' and ' + v.buy / 50 : 'You against the dealer, or each other.', W / 2, H / 2 + 24, 18, false, 'center', W - 20); return; }
  const rest = h.st.filter(s => +s.u !== lv.you), mine = pkSt(), top = H < 250 && !h.done ? 24 : 72, foot = 26;
  // everybody else, across the far side: their cards, and what they have put in this round
  const w = (W - 12) / Math.max(rest.length, 2), x0 = rest.length === 1 ? W / 2 - w / 2 : 6;
  rest.forEach((s, k) => {
    const x = x0 + k * w, cx = x + w / 2, r = h.done && h.res.find(y => y.u === s.u); g.save(); g.beginPath(); g.rect(x, 0, w - 3, top + 8); g.clip();
    const note = h.done ? (r && r.net > 0 ? '+' + r.net.toLocaleString() : s.folded ? 'folded' : '') : s.folded ? 'folded' : s.bet ? pkZ(s.bet) : s.did === 'check' ? 'check' : '';
    if (top > 40) { const c = 33, ga = s.folded ? .3 : 1; g.globalAlpha = ga; for (let i = 0; i < 2; i++) paintCard(g, s.cards ? s.cards[i] : { r: 0, s: 0 }, cx - c - 1 + i * (c + 2), 6, c, c * 1.42, !!s.cards); g.globalAlpha = 1; }
    say(note, cx, top - 1, 18, h.turn === s.u || (r && r.net > 0), 'center', w - 6); g.restore();
  });
  // the five in the middle, and the pot
  const room = H - top - foot - 30, ch = Math.min(room / 2, 112), cw = Math.min(ch / 1.42, (W - 20 - 4 * 5) / 5), hh = cw * 1.42, y = top + 8, bx = W / 2 - (cw * 5 + 20) / 2;
  for (let i = 0; i < 5; i++) { const x = bx + i * (cw + 5); if (h.board[i]) paintCard(g, h.board[i], x, y, cw, hh, true); else { g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 1.5; roundRect(g, x + 1, y + 1, cw - 2, hh - 2, 6); g.stroke(); } }
  say('Pot ' + pkZ(h.pot), W / 2, y + hh + 22, 20, true, 'center');
  // mine
  const my = y + hh + 32, mh = Math.min(H - my - 6, 124), mw = mh / 1.42; if (!mine) return;
  g.globalAlpha = mine.folded ? .35 : 1; for (let i = 0; i < 2; i++) paintCard(g, mine.cards[i], W / 2 - mw - 2 + i * (mw + 4), my, mw, mh, true); g.globalAlpha = 1;
  const lx = 10, lw = W / 2 - mw - 16; if (!mine.folded) { const words = HD_NAMES[hdKind(hdScore(mine.cards.concat(h.board)))].split(' '), one = words.slice(0, 2).join(' '), two = words.slice(2).join(' '); say(one, lx, my + 20, 18, true, 'left', lw); if (two) say(two, lx, my + 42, 18, true, 'left', lw); }
  if (mine.bet && !h.done) say('In ' + pkZ(mine.bet), W - 10, my + 20, 18, true, 'right', lw);
  if (String(h.btn) === String(lv.you)) say('Button', W - 10, my + 42, 18, false, 'right', lw);
}
// the buttons: sit down, play your turn, or what there is to do between hands
function pkDock() {
  const v = pkV(), row = lvEl('lvrow'); if (!v || !row) return; const me = pkMine(), h = v.hand, may = h && !h.done && h.may, owe = lvOwing.some(r => r.code === lv.code), stuck = v.stuck >= 0 && performance.now() - lv.pkAt >= v.stuck && pkSt() && !may;
  const live = pkIn(), key = 'pk' + JSON.stringify([!!me, me && [me.out, me.quit, me.chips], may, pkRaise, live, h && h.done, v.alone, v.buy, v.seats.length, owe, stuck, h && h.pot, HD_BUYS.map(b => BANK.wallet >= b)]);
  if (lv.lit || row.dataset.key === key) return; row.dataset.key = key; row.innerHTML = '';
  const act = (t, f, cls) => { const b = scBtn('', f, cls || 'lvact'); b.innerHTML = t; row.append(b); return b; }, go = (b, a, n) => { pkRaise = false; lvLight(b, 'act'); if (n || a === 'C') SFX.chip(); lvSend({ t: 'act', a, n }); };
  if (!me) {
    if (owe) return; const some = v.seats.some(s => s.u !== 'd');
    for (const n of some ? [v.buy] : HD_BUYS) { const b = act((some ? 'SIT DOWN' : 'TABLE') + '<b>' + pkZ(n) + '</b>', x => pkBuy(n, x), 'lvbet'); b.disabled = BANK.wallet < n; b.setAttribute('aria-label', 'Sit down with ' + pkZ(n)); } return;
  }
  if (may && pkRaise) {
    const to = h.to, pot = h.pot + may.call, opt = [['Min', may.lo], ['\u00bd pot', Math.round(to + pot / 2)], ['Pot', to + pot]].map(([w, n]) => [w, Math.max(may.lo, Math.min(may.hi, n))]).filter(([, n], i, a) => n < may.hi && a.findIndex(x => x[1] === n) === i);
    for (const [w, n] of opt) act(w + '<b>' + pkZ(n) + '</b>', x => go(x, 'R', n), 'lvbet'); act('All in<b>' + pkZ(may.hi) + '</b>', x => go(x, 'R', may.hi), 'lvbet'); act('Back', () => { pkRaise = false; SFX.tick(); pkDock(); }); return;
  }
  if (may) {
    act('Fold', x => go(x, 'F')); act(may.call ? (may.call >= me.chips ? 'All in' : 'Call') + '<b>' + pkZ(may.call) + '</b>' : 'Check', x => go(x, 'C'), may.call ? 'lvbet' : 'lvact');
    if (may.raise) act(h.to ? 'Raise' : 'Bet', () => { pkRaise = true; SFX.tick(); pkDock(); }); return;
  }
  if (stuck) { act('Play on without ' + pkName(h.turn).replace(/</g, '&lt;'), () => lvSend({ t: 'go' }), 'main'); return; }
  if (live) { act('Waiting\u2026').disabled = true; return; }
  if (!h || h.done || !live) {
    act('Leave with ' + pkZ(me.chips), () => lvSend({ t: 'out' }));
    if (v.alone && !me.out && (!h || h.done)) act('Deal', x => { lvLight(x, 'act'); lvSend({ t: 'deal' }); }, 'main'); else if (!lv.local) act(me.out ? 'Deal me in' : 'Sit out', () => lvSend({ t: 'rest', on: !me.out }));
  }
}
function pkBuy(n, b) {
  if (!lv || pkMine() || lvOwing.some(r => r.code === lv.code) || !lv.ws || lv.ws.readyState !== 1) return;
  if (!bankSpend(n)) { SFX.refuse(); return; } const rid = lvRid(); lv.pkSaid = false; lvOwing.push({ code: lv.code, rid, cost: n }); lvKeep(); lvLight(b, 'act'); lvSend({ t: 'in', n, rid });
}
