"use strict";

/* ============================ the casino's chat ============================
   One conversation for the whole casino, sitting on the wallet bar on every
   page. Closed, it is the last two lines. Open, it is the last few and a box to
   type in, and it stays open while you play until you close it.

   It is plain, as J asked: no filter and nothing hidden. She can block somebody
   from the host page, which takes their words away with them. */
let hc = null, hcOpen = false, hcNew = 0;
// the boards need every inch: there it starts closed, and opens over the board instead of squeezing it
const HC_OVER = ['board', 'pusher', 'solitaire'];
const hcOver = () => HC_OVER.indexOf(screenNow) >= 0 || window.innerHeight < 640;     // and so does every page on a short phone
const hcSaved = () => { try { return localStorage.getItem(HC_KEY) === '1'; } catch (e) { return false; } };
function hcScreen() { hcOpen = !hcOver() && hcSaved(); hcDraw(); hcAt(); if (screenNow === 'floor') potLook(); }
/* Which game you have open, told to the casino so your face can sit on it, on
   everybody else's floor. Only the game: never a bet, a win or a wallet. */
let hcAtT = 0;
const HC_SAME = { rou: 'roulette' }, HC_GAMES = ['board', 'slot', 'rou', 'dice', 'bingo', 'scratch', 'blackjack', 'vpoker', 'solitaire', 'plinko', 'race', 'keno', 'pusher'];
const hcGame = () => document.hidden ? '' : screenNow === 'table' ? (lv && lv.game) || '' : HC_GAMES.indexOf(screenNow) >= 0 ? HC_SAME[screenNow] || screenNow : '';
function hcAt() { clearTimeout(hcAtT); hcAtT = setTimeout(() => { if (!hc || !hc.ws || hc.ws.readyState !== 1) return; const g = hcGame(); if (g === hc.at) return; hc.at = g; hc.ws.send(JSON.stringify({ t: 'at', g })); }, 600); }
const HC_KEY = 'cozychat', hcEl = id => document.getElementById(id);
function hcStart() {
  hcOpen = !hcOver() && hcSaved();
  const flip = () => { initAudio(); hcOpen = !hcOpen; hcNew = 0; if (!hcOver()) try { localStorage.setItem(HC_KEY, hcOpen ? '1' : '0'); } catch (e) { /* ignore */ } SFX.tick(); hcDraw(); };
  hcEl('hclines').addEventListener('click', () => { if (!hcOpen) flip(); }); hcEl('hcx').addEventListener('click', flip);
  hcEl('hcform').addEventListener('submit', e => { e.preventDefault(); initAudio(); const i = hcEl('hctype'), m = i.value.trim(); if (m && hc && hc.ws && hc.ws.readyState === 1) { hc.ws.send(JSON.stringify({ t: 'say', m })); i.value = ''; } });
  hcEl('hctype').addEventListener('keydown', e => e.stopPropagation());
  document.addEventListener('visibilitychange', () => { hcAt(); if (!document.hidden && hc && (!hc.ws || hc.ws.readyState > 1)) { hc.tries = 0; hcJoin(); } });
  hcSync();
}
// signed in, there is a chat; signed out, there is not
function hcSync() {
  const on = typeof NET_ON !== 'undefined' && NET_ON && !!net;
  if (on && !hc) { hc = { tries: 0, chat: [], who: [], you: 0 }; hcJoin(); } else if (!on && hc) { const me = hc; hc = null; clearTimeout(me.again); clearInterval(me.beat); try { me.ws.close(1000); } catch (e) { /* ignore */ } }
  hcDraw();
}
function hcJoin() {
  const me = hc; if (!me) return; clearTimeout(me.again); clearInterval(me.beat); let ws; try { ws = me.ws = new WebSocket(location.origin.replace(/^http/, 'ws') + '/api/live/ws?code=house'); } catch (e) { return; } me.heard = performance.now();
  ws.onmessage = e => {
    if (hc !== me || me.ws !== ws) return; me.heard = performance.now(); if (e.data === 'pong') return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } me.tries = 0;
    if (m.t === 'state') { me.you = m.you; me.chat = m.chat; me.who = m.seats; me.at = ''; hcAt(); }
    else if (m.t === 'seats') me.who = m.seats;
    else if (m.t === 'say') { me.chat.push(m); me.chat = me.chat.slice(-50); if (m.u !== me.you) { if (!hcOpen) hcNew++; if (!document.hidden) SFX.tick(); } }
    else if (m.t === 'gone') me.chat = me.chat.filter(c => c.u !== m.u);
    else if (m.t === 'slow') { const i = hcEl('hctype'); i.placeholder = 'Slow down a little'; setTimeout(() => { i.placeholder = 'Say something'; }, 4000); }
    if (m.pot || m.t === 'jackwon') potHear(m); if (m.t === 'pot' || m.t === 'jackwon') return;
    hcDraw();
  };
  ws.onclose = e => { if (hc !== me || me.ws !== ws) return; clearInterval(me.beat); if (e.code === 4001 || e.code === 4003) return; me.again = setTimeout(hcJoin, Math.min(60000, 1500 * 2 ** Math.min(6, me.tries++))); };
  me.beat = setInterval(() => { if (performance.now() - me.heard > 70000) { try { ws.close(); } catch (e) { /* ignore */ } return; } if (ws.readyState === 1) ws.send('ping'); }, 30000);
}
let hcTall = -1;
function hcDraw() {
  const box = hcEl('hc'), on = !!hc; box.hidden = !on; houseWho(on ? hc.who.filter(s => s.here && s.at && s.u !== hc.you) : []);
  if (on) {
    box.classList.toggle('open', hcOpen); box.classList.toggle('over', hcOver()); const n = hc.who.filter(s => s.here).length, L = hcEl('hclines');
    const line = c => { const p = document.createElement('p'), b = document.createElement('b'); b.textContent = c.name; if (c.u === hc.you) b.className = 'me'; p.append(b, document.createTextNode(' ' + c.m)); return p; };
    const show = hcOpen ? hc.chat : hc.chat.slice(-2), at = L.scrollHeight - L.scrollTop - L.clientHeight < 30;
    L.replaceChildren(...show.map(line)); if (!hc.chat.length) { const p = document.createElement('p'); p.className = 'hush'; p.textContent = 'Say hello to the casino.'; L.append(p); }
    if (at || !hcOpen) L.scrollTop = 1e6;
    hcEl('hcx').textContent = hcOpen ? 'Close' : 'Chat' + (hcNew ? ' ' + Math.min(99, hcNew) : ''); hcEl('hcx').classList.toggle('new', !!hcNew && !hcOpen); hcEl('hcx').setAttribute('aria-expanded', String(hcOpen));
    hcEl('hcn').textContent = n > 1 ? n + ' here' : '';
  }
  document.body.classList.toggle('hcopen', on && hcOpen && !hcOver());      // the games draw in a little to make room
  // everything sized by the screen gives this much of it up
  const guest = !on && NET_ON && screenNow === 'floor'; hcEl('guest').hidden = !guest;
  const tall = guest ? hcEl('guest').offsetHeight + 5 : !on ? 0 : hcOver() ? 55 : box.offsetHeight + 5; hcEl('foot').style.paddingTop = on && hcOver() && hcOpen ? '55px' : ''; if (tall !== hcTall) { hcTall = tall; document.documentElement.style.setProperty('--hc', tall + 'px'); if (window.dispatchEvent) window.dispatchEvent(new Event('resize')); if (typeof lv !== 'undefined' && lv && screenNow === 'table' && lv.st) lvDraw(); }
}
