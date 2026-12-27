"use strict";

/* ============================ the jackpot ============================
   One for the whole casino, across the top of the floor. Any bet in any game but
   poker can win it (poker's chips are not bet until they are in a pot), and
   live/pot.js says how. This tells it about a bet, shows what is in it, and makes
   a fuss when somebody wins.

   The fuss is only ever for a win. Nothing here says it was close or that it is
   due, because it never is. */
let jackpot = null, potShown = 0, potRaf = 0;
const potEl = id => document.getElementById(id), potZ = n => 'Ƶ' + Math.round(n).toLocaleString(), potBig = n => potZ(n).replace('Ƶ', 'Ƶ\u00a0'), POT_KEY = () => SAVE_KEY + '.pot';      // big, it has the wallet's gap
// a bet has been placed, and cannot be taken back any more
function potBet(n) { if (n > 0 && hc && hc.ws && hc.ws.readyState === 1) hc.ws.send(JSON.stringify({ t: 'bet', n: Math.round(n) })); }
function potHear(m) {
  if (m.pot) potSet(m.pot);
  if (m.t === 'state') { for (const rid in m.owed || {}) potPaid(rid, m.owed[rid]); }
  else if (m.t === 'jackwon') potPaid(m.rid, m.win);
  else if (m.t === 'jack' && hc && m.u !== hc.you) potSay(m);
}
// each one has a number, so one that is told twice is still paid once
function potPaid(rid, win) {
  let had = []; try { had = JSON.parse(localStorage.getItem(POT_KEY()) || '[]'); } catch (e) { had = []; } if (!Array.isArray(had)) had = [];
  if (had.indexOf(rid) < 0) { had.push(rid); try { localStorage.setItem(POT_KEY(), JSON.stringify(had.slice(-20))); } catch (e) { /* ignore */ } bankEarn(win); potParty(win); }
  if (hc && hc.ws && hc.ws.readyState === 1) hc.ws.send(JSON.stringify({ t: 'got', ids: [rid] }));
}

/* ---------- what is in it ---------- */
function potSet(p) {
  if (!p || !(p.n > 0)) return; jackpot = p; const b = potEl('potb'); if (!b) return; b.hidden = false; b.setAttribute('aria-label', 'Jackpot, ' + potZ(p.n) + '. How it works');
  if (!potShown || p.n < potShown) potShown = p.n;
  if (!potRaf) potRoll();
  if (screenNow === 'scores') scJack();
}
function potRoll() {
  potRaf = 0; if (!jackpot) return; potShown += Math.max(1, Math.ceil((jackpot.n - potShown) / 8)); if (potShown >= jackpot.n) potShown = jackpot.n;
  potEl('potn').textContent = potBig(potShown); if (potShown < jackpot.n) potRaf = setTimeout(potRoll, 60);
}
// signed out, it can still be seen
let potAsked = -1e9;
function potLook() {
  if (!NET_ON || net || performance.now() - potAsked < 60000) return; potAsked = performance.now();
  fetch('/api/pot').then(r => r.ok ? r.json() : null).then(p => { if (p && p.n) potSet(p); }).catch(() => { /* the floor does without it */ });
}
function potHelp(add) {
  const p = jackpot; if (!p) return; const odds = n => 'Ƶ' + n + ' is 1 in ' + Math.round(p.one / n).toLocaleString();
  add('p', 'One jackpot for the whole casino. Right now it is ' + potZ(p.n) + '.');
  if (!net) add('p', 'Sign in and every bet you make is in it.');
  add('p', 'Any bet can win it, in any game but poker. A bigger bet has a bigger chance: ' + odds(10) + ', ' + odds(50) + ', ' + odds(500) + '. Free games are free, so they are not in it.');
  add('p', 'Every bet adds ' + Math.round(p.share * 100) + '% to it. The house puts that in, so your prizes are never smaller for it.');
  add('p', 'After a win it starts again at ' + potZ(p.seed) + '. It is never due: each bet is its own draw. Over time it is worth about ' + ((p.share + p.seed / p.one) * 100).toFixed(1) + '% on top of what a game pays.');
  if (p.last.length) { add('h3', 'LAST WINNERS'); p.last.slice(0, 3).forEach(w => add('p', w.name + ', ' + potZ(w.win) + ', ' + new Date(w.at).toLocaleDateString('en-US', { month: 'long', day: 'numeric' }))); add('p', 'The last ten are in Scores.'); }
}

/* ---------- somebody else won ---------- */
let potSayT = 0;
function potSay(m) {
  const t = potEl('potsay'); t.replaceChildren(scFace({ name: m.name, icon: m.icon }), scNode('span', '', m.name + ' won the jackpot!'), scNode('b', '', potBig(m.win))); t.classList.add('on'); SFX.coins(2);
  clearTimeout(potSayT); potSayT = setTimeout(() => t.classList.remove('on'), 6000);
}
/* ---------- you won ---------- */
let potWait = 0;
function potParty(win) {
  const box = potEl('potwin'), cv = potEl('potcv'), num = potEl('potgot'); clearTimeout(potWait); box.classList.add('on'); num.textContent = potBig(0); potEl('potok').focus({ preventScroll: true });
  SFX.jackpot(); const t0 = performance.now(), W = innerWidth, H = innerHeight, d = dpr2(), g = cv.getContext('2d'), sprites = [0, 1, 2].map(i => houseSprite(34, 34, q => { q.translate(17, 17); pcoinSet().paint[i](q, 15); }));
  cv.width = Math.round(W * d); cv.height = Math.round(H * d);
  const C = Array.from({ length: 70 }, (_, i) => ({ x: Math.random() * W, y: -40 - Math.random() * H * 1.6, v: 260 + Math.random() * 240, a: Math.random() * 6, s: 3 + Math.random() * 5, k: i % 5 === 0 ? 2 : i % 2 }));
  const me = pplMe(), big = Math.min(190, H * .26), bust = me ? houseSprite(big * 1.1, big * 1.1, q => houseBust(q, me, big * .55, big * 1.08, big, HAPPY)) : null, meC = potEl('potme');
  if (bust) { meC.width = bust.c.width; meC.height = bust.c.height; meC.style.width = bust.w + 'px'; meC.style.height = bust.h + 'px'; meC.getContext('2d').drawImage(bust.c, 0, 0); } meC.style.display = bust ? '' : 'none';
  let ring = 0, last = t0;
  const go = now => {
    if (!box.classList.contains('on')) return; const t = (now - t0) / 1000, dt = Math.min(.05, (now - last) / 1000); last = now;
    num.textContent = potBig(win * Math.min(1, 1 - Math.pow(1 - Math.min(1, t / 2.4), 3)));
    if (t < 2.6 && t - ring > .3) { ring = t; SFX.coins(2); }
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
    for (const c of C) { c.y += c.v * dt; if (c.y > H + 40) { if (t > 6) continue; c.y = -40; c.x = Math.random() * W; } const f = sprites[c.k], q = Math.cos(t * c.s + c.a); g.save(); g.translate(c.x, c.y); g.scale(Math.max(.12, Math.abs(q)), 1); g.drawImage(f.c, -17, -17, 34, 34); g.restore(); }
    requestAnimationFrame(go);
  };
  requestAnimationFrame(go);
}
function potStart() {
  potEl('potb').addEventListener('click', () => guideOpen(true, 'pot'));
  potEl('potok').addEventListener('click', () => { potEl('potwin').classList.remove('on'); SFX.tick(); });
  potLook();
}
