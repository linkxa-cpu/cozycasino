"use strict";

/* ============================ moving house ============================
   A saved casino belongs to the web address it was played at. This carries one
   from the old address to the new: everything kept is packed into the link
   itself, after the #, which a browser never sends to any server. The new
   address says what is arriving and asks before it touches anything.

   Loaded before every other module, because a casino that has been accepted has
   to be in place before anything reads it. */
const MOVE_HOME = 'https://casino.linkxa.net/', MOVE_OLD = /(^|\.)(github\.io|pages\.dev)$/;
const MOVE_KEY = /^slotmatch\.[\w.]{1,40}$/, MOVE_IN = 'cozymove.in', MOVE_OUT = 'cozymove.out', MOVE_DONE = 'cozymove.done', MOVE_MAX = 400000;

// everything the casino keeps, by name
function moveAll() {
  const o = {};
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (MOVE_KEY.test(k)) o[k] = localStorage.getItem(k); } } catch (e) { /* ignore */ }
  return o;
}
// only our own names, only text, only a sensible amount of it, and a real wallet
function moveClean(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  const out = {}; let size = 0;
  for (const k of Object.keys(o)) { if (!MOVE_KEY.test(k) || typeof o[k] !== 'string') return null; out[k] = o[k]; size += o[k].length; }
  if (size > MOVE_MAX) return null;
  try { const b = JSON.parse(out['slotmatch.save.v4']); if (!(b.wallet >= 0) || !(b.earned >= 0)) return null; } catch (e) { return null; }
  return out;
}
/* The last step, and the first thing that runs. All of the new casino is stored
   under one name first, so being closed half way leaves one casino or the other
   and never a mixture. */
(function moveSettle() {
  try {
    // signed out: this device starts clean, and the casino is in the account
    if (localStorage.getItem(MOVE_OUT)) { for (const k of Object.keys(moveAll())) localStorage.removeItem(k); localStorage.removeItem(MOVE_OUT); }
    const raw = localStorage.getItem(MOVE_IN); if (!raw) return;
    const o = moveClean(JSON.parse(raw));
    if (o) { for (const k of Object.keys(moveAll())) if (!(k in o)) localStorage.removeItem(k); for (const k in o) localStorage.setItem(k, o[k]); }
    localStorage.removeItem(MOVE_IN);
  } catch (e) { try { localStorage.removeItem(MOVE_IN); } catch (f) { /* ignore */ } }
})();

/* ---------- a casino as a link, and back ---------- */
const moveB64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const moveUn64 = t => { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/')), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
async function movePack(o) {
  const raw = new TextEncoder().encode(JSON.stringify(o));
  if (typeof CompressionStream !== 'function') return '0' + moveB64(raw);
  const s = new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'));
  return '1' + moveB64(new Uint8Array(await new Response(s).arrayBuffer()));
}
async function moveUnpack(t) {
  try {
    let u = moveUn64(t.slice(1));
    if (t[0] === '1') {                          // read a little at a time: a small link can hold an enormous text
      const r = new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate')).getReader(), parts = []; let n = 0;
      for (;;) { const x = await r.read(); if (x.done) break; n += x.value.length; if (n > MOVE_MAX * 4) { r.cancel(); return null; } parts.push(x.value); }
      u = new Uint8Array(n); let at = 0; for (const p of parts) { u.set(p, at); at += p.length; }
    } else if (t[0] !== '0') return null;
    return moveClean(JSON.parse(new TextDecoder().decode(u)));
  } catch (e) { return null; }
}
// what is in one, in words a person would use
function moveSay(o) {
  const read = k => { try { return JSON.parse(o[k]) || {}; } catch (e) { return {}; } };
  const b = read('slotmatch.save.v4'), t = read('slotmatch.theme').owned || {}, ppl = read('slotmatch.save.v4.people').list;
  const len = a => Array.isArray(a) ? a.length : 0;
  return { wallet: +b.wallet || 0, earned: +b.earned || 0, looks: Math.max(0, len(t.symbols) - 1), ups: len(b.owned), icons: len(ppl) };
}
const moveEmpty = s => !s.earned && !s.looks && !s.ups && !s.icons;
const moveEl = id => document.getElementById(id);

/* ---------- leaving: only at the old addresses ---------- */
function moveSave() {                            // whatever is still in hand goes too
  bankSave(); saveTheme(); runSnap(); pplSave();
  if (typeof pcabSave === 'function' && pcab) pcabSave();
}
async function moveLink() {
  moveSave();
  const all = moveAll();
  return moveEmpty(moveSay(all)) ? MOVE_HOME : MOVE_HOME + '#move=' + await movePack(all);
}
function moveBar() {
  if (!MOVE_OLD.test(location.hostname || '')) return;
  let been = false; try { been = !!localStorage.getItem(MOVE_DONE); } catch (e) { /* ignore */ }
  const none = moveEmpty(moveSay(moveAll()));
  moveEl('movetxt').textContent = been ? 'You moved to casino.linkxa.net. This is the old copy.'
    : 'Cozy Casino has a new address: casino.linkxa.net.' + (none ? '' : ' Everything you have comes with you.');
  moveEl('movego').textContent = been || none ? 'Go there' : 'Move my casino';
  moveEl('moveagain').hidden = !been; moveEl('movecopy').hidden = none;
  moveEl('movebar').classList.add('on');
}
async function moveGo(plain) {
  const url = plain ? MOVE_HOME : await moveLink();
  if (!plain && url !== MOVE_HOME) try { localStorage.setItem(MOVE_DONE, '1'); } catch (e) { /* ignore */ }
  location.href = url;
}
async function moveCopy() {
  const url = await moveLink(); let ok = false;
  try { await navigator.clipboard.writeText(url); ok = true; } catch (e) { /* ignore */ }
  moveEl('movetxt').textContent = ok ? 'Copied. Open it in the browser you want to play in. It is your whole casino, so keep it to yourself.' : 'This browser would not copy it. Use the other button instead.';
}

/* ---------- arriving ---------- */
let moveHeld = null;
async function moveArrive() {
  const m = /^#move=([\w-]+)$/.exec(location.hash || ''); if (!m) return;
  // out of the address bar at once, so it is not shared or bookmarked by accident
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ }
  moveHeld = await moveUnpack(m[1]);
  if (!moveHeld) {
    moveAsk({ head: 'That did not arrive whole', why: 'Nothing here was changed, and your casino is still at the old address. Go back there and try again.', no: 'Close' }); return;
  }
  const a = moveSay(moveHeld), h = moveSay(moveAll()), empty = moveEmpty(h);
  moveAsk({ head: 'Your casino is here', a, h: empty ? null : h, cols: ['Arriving', 'Here now'], onYes: moveAccept,
    why: empty ? 'Is this the one you are bringing?' : 'There is already a casino at this address. You can keep one of them.' + (h.earned > a.earned ? ' The one here has been played more.' : ''),
    yes: empty ? 'Bring it in' : 'Use the one arriving', no: empty ? 'Not now' : 'Keep the one here' });
}
/* One casino or the other, side by side. The gold button is the one that has
   been played more, so the easy tap is the one that loses least. */
let moveDo = {};
const moveShut = () => { moveDo = {}; moveEl('movein').classList.remove('on'); };
function moveAsk(q) {
  const n = x => Math.round(x).toLocaleString(), yes = moveEl('moveyes');
  moveDo = q; moveEl('movehead').textContent = q.head; moveEl('movewhy').textContent = q.why;
  const row = (name, k, z) => '<tr><td>' + name + '</td><td>' + z + n(q.a[k]) + '</td>' + (q.h ? '<td>' + z + n(q.h[k]) + '</td>' : '') + '</tr>';
  moveEl('movetab').innerHTML = !q.a ? '' : (q.h ? '<tr><th></th><th>' + q.cols[0] + '</th><th>' + q.cols[1] + '</th></tr>' : '') + row('Wallet', 'wallet', 'Ƶ') + row('Looks', 'looks', '') + row('Upgrades', 'ups', '') + row('Icons', 'icons', '');
  yes.hidden = !q.yes; yes.textContent = q.yes || ''; moveEl('moveno').textContent = q.no;
  moveEl('movein').classList.toggle('keep', !!q.h && q.h.earned > q.a.earned);
  moveEl('movein').classList.add('on');
}
function moveAccept() {
  if (!moveHeld) return;
  try { localStorage.setItem(MOVE_IN, JSON.stringify(moveHeld)); } catch (e) { moveEl('movewhy').textContent = 'This browser is not letting the game save, so nothing was changed.'; return; }
  location.reload();
}
function moveStart() {
  moveEl('movego').addEventListener('click', () => moveGo(moveEl('movego').textContent === 'Go there'));
  moveEl('moveagain').addEventListener('click', () => moveGo(false));
  moveEl('movecopy').addEventListener('click', moveCopy);
  moveEl('moveyes').addEventListener('click', () => moveDo.onYes && moveDo.onYes());
  moveEl('moveno').addEventListener('click', () => { moveHeld = null; if (moveDo.onNo) moveDo.onNo(); else moveShut(); });
  moveBar(); moveArrive();
}
