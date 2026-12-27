"use strict";

/* ============================ your icons ============================
   This is the profile: the account, one name, and up to three icons, one of
   them being worn. Each is a person or a symbol; switching
   from one to the other loses neither. Four views in one screen: the profile,
   the sign-in form, the faces to start from, and the maker. Nothing here costs
   anything. With an account the name is the username, the same everywhere. */
const PPL_KEY = () => SAVE_KEY + '.people';
const PPL_MAX = 3;
let ppl = { me: 0, list: [], name: '' };
let pplView = 'home', pplDraft = null, pplAt = -1, pplTab = 'Face', pplSure = -1;   // pplAt: which one is being changed, -1 for a new one

function pplSave() { try { localStorage.setItem(PPL_KEY(), JSON.stringify(ppl)); } catch (e) { /* ignore */ } }
function pplLoad() {
  let o = null;
  try { o = JSON.parse(localStorage.getItem(PPL_KEY()) || 'null'); } catch (e) { return; }
  if (!o || !Array.isArray(o.list)) return;
  ppl.list = o.list.filter(p => p && typeof p === 'object').slice(0, PPL_MAX).map(avClean);
  ppl.name = pplSay(o.name || (ppl.list[o.me] || {}).name || '');      // each icon used to have its own
  ppl.me = o.me >= 0 && o.me < ppl.list.length && o.me % 1 === 0 ? o.me : 0;
}
const pplMe = () => ppl.list[ppl.me] || null;
const pplSay = s => String(s).replace(/[\u0000-\u001f]/g, '').trim().slice(0, 12).trim();
const pplIn = () => typeof net !== 'undefined' && net;
const pplName = () => pplIn() ? net.name : ppl.name || '';

const pplFirst = () => pplDraft.kind === 'symbol' ? 'Symbol' : 'Skin';
function pplStart() { if (ppl.list.length >= PPL_MAX) return; pplAt = -1; pplDraft = null; pplView = 'start'; pplBuild(); }
function pplEdit(i) { if (!ppl.list[i]) return; pplAt = i; pplDraft = avClean(ppl.list[i]); pplView = 'make'; pplTab = pplFirst(); pplBuild(); }
function pplBegin(face) { pplDraft = avClean(Object.assign({}, face, { name: '' })); pplView = 'make'; pplTab = pplFirst(); pplBuild(); }
function pplCancel() { pplDraft = null; pplView = 'home'; pplBuild(); }
function pplKeep() {
  if (!pplDraft) return;
  const p = avClean(pplDraft);
  p.name = '';
  if (pplAt >= 0 && ppl.list[pplAt]) ppl.list[pplAt] = p;
  else if (ppl.list.length < PPL_MAX) { ppl.list.push(p); if (ppl.list.length === 1) ppl.me = 0; }
  pplDraft = null; pplAt = -1; pplView = 'home'; pplSave(); pplBar(); SFX.made('bar2'); pplBuild();
}
function pplBe(i) { if (!ppl.list[i]) return; ppl.me = i; pplSave(); pplBar(); SFX.swap(); pplBuild(); }
// two taps, because a face takes a while to get right
function pplRemove(i) {
  if (!ppl.list[i]) return;
  if (pplSure !== i) { pplSure = i; SFX.tick(); pplBuild(); return; }
  pplSure = -1; ppl.list.splice(i, 1);
  if (ppl.me === i) ppl.me = 0; else if (ppl.me > i) ppl.me--;
  pplSave(); pplBar(); SFX.wear(); pplBuild();
}

/* ---------- small pieces ---------- */
// one person on a canvas. The chip is .8 of it, so that a tall hat has room.
function pplCanvas(p, size, zoom) {
  const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
  pplPaint(cv, p, size, zoom); return cv;
}
// zoom fills the square with the face, that many times over, and lets the chip go
function pplPaint(cv, p, size, zoom) {
  const d = dpr2(), g = cv.getContext('2d');
  cv.width = cv.height = Math.round(size * d); cv.style.width = cv.style.height = size + 'px';
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, size, size);
  if (zoom) avatarPaint(g, Object.assign({}, p, { bare: 1 }), size / 2, size * (zoom < 1.4 ? .56 : .5), size * zoom, zoom >= 1.4);
  else avatarPaint(g, p, size / 2, size * .59, size * .8);
}
const pplEl = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const pplBtn = (text, cls, f) => { const b = pplEl('button', cls, text); b.addEventListener('click', f); return b; };

// your chip in the bar. A plain outline until there is somebody to show.
function pplBar() {
  houseChip();
  const cv = document.getElementById('mecv'), d = dpr2(), me = pplMe(), g = cv.getContext('2d');
  cv.width = cv.height = 44 * d; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, 44, 44);
  document.getElementById('mename').textContent = pplName() || (typeof NET_ON !== 'undefined' && NET_ON && !pplIn() ? 'Sign in' : 'Profile');
  document.getElementById('meb').setAttribute('aria-label', (pplName() ? pplName() + ', your' : 'Your') + ' profile');
  // without the hat: it would be cut off at this size
  if (me) { avatarPaint(g, Object.assign({}, me, { hat: 'none' }), 22, 22, 43, true); return; }
  g.lineWidth = 2.4; g.lineCap = 'round'; g.strokeStyle = pal().ink;
  g.beginPath(); g.arc(22, 17, 6.5, 0, 7); g.stroke(); g.beginPath(); g.arc(22, 38, 12.5, Math.PI * 1.12, Math.PI * 1.88); g.stroke();
}

/* ---------- the screen ---------- */
function pplOpen() { if (pplDraft) pplView = 'make'; else pplView = 'home'; netView = ''; pplSure = -1; pplBuild(); }
function pplDoor(how) { netView = how; pplView = 'door'; SFX.tick(); pplBuild(); }
function pplBuild() {
  const host = document.getElementById('pplbody'), dock = document.getElementById('ppldock');
  host.innerHTML = ''; dock.innerHTML = '';
  document.getElementById('pplScreen').classList.toggle('making', pplView === 'make');
  if (pplView !== 'make' && netCode) { netCodeBox(host); return; }
  if (pplView === 'door' && pplIn()) pplView = 'home';
  if (pplView === 'door') { scDoor(host); const row = pplEl('div', 'row'); row.append(pplBtn('Back', 'side', () => { netView = ''; pplView = 'home'; pplBuild(); })); dock.append(row); return; }
  if (pplView === 'home' && pplIn() && netView) { scAccount(host); return; }
  (pplView === 'make' ? pplMake : pplView === 'start' ? pplFaces : pplHome)(host, dock);
}
function homeTabs(at) {
  const t = pplEl('div', 'sctabs hometabs'); t.setAttribute('role', 'group'); t.setAttribute('aria-label', 'Profile and looks');
  for (const [k, w] of [['people', 'Profile'], ['looks', 'Looks']]) { const b = pplBtn(w, '', () => { if (screenNow !== k) { SFX.swap(); showScreen(k); } }); b.setAttribute('aria-pressed', String(k === at)); t.append(b); }
  return t;
}
function pplHome(host, dock) {
  host.append(homeTabs('people'));
  if (pplIn()) scAccount(host);
  else {
    if (NET_ON) {
      const box = pplEl('div', 'netbox'), row = pplEl('div', 'pplrow');
      row.append(pplBtn('Sign in', 'main', () => pplDoor('in')), pplBtn('Make an account', '', () => pplDoor('')));
      box.append(pplEl('p', '', netNote || 'Free, with no email. Your casino follows you to every device, and you can play with other people.'), row); host.append(box);
    }
    const l = pplEl('label', 'pplnm', 'Name'), inp = pplEl('input');
    inp.id = 'pplname'; inp.maxLength = 12; inp.autocomplete = 'off'; inp.spellcheck = false; inp.value = ppl.name || ''; inp.placeholder = 'Your name';
    inp.addEventListener('input', () => { ppl.name = pplSay(inp.value); pplSave(); pplBar(); });
    inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') inp.blur(); });
    l.append(inp); host.append(l);
  }
  host.append(pplEl('h2', '', 'Your icons'));
  for (let i = 0; i < PPL_MAX; i++) {
    const p = ppl.list[i], card = pplEl('div', 'pplcard' + (p && i === ppl.me ? ' me' : ''));
    if (!p) {
      if (i > ppl.list.length) continue;
      const b = pplBtn('', 'ppladd', pplStart); b.append(pplEl('span', 'plus', '+'), pplEl('span', '', i ? 'Add another' : 'Make an icon')); host.append(b); continue;
    }
    const side = pplEl('div', 'pplside'), row = pplEl('div', 'pplrow');
    row.append(pplBtn('Change', '', () => pplEdit(i)), pplBtn(pplSure === i ? 'Sure?' : 'Remove', pplSure === i ? 'sure' : '', () => pplRemove(i)));
    side.append(i === ppl.me ? pplEl('div', 'pplyou', 'This is you') : pplBtn('Make this me', '', () => pplBe(i)), row);
    card.append(pplCanvas(p, 148), side); host.append(card);
  }
}
function pplFaces(host, dock) {
  host.append(pplEl('h1', '', 'PICK A START'), pplEl('p', 'sub', 'Tap whoever is closest, or use a symbol instead.'));
  const grid = pplEl('div', 'pplgrid three');
  AV_FOLK.forEach((f, i) => { const b = pplBtn('', 'pplopt', () => { SFX.tick(); pplBegin(f); }); b.setAttribute('aria-label', 'Start from face ' + (i + 1)); b.append(pplCanvas(f, 112)); grid.append(b); });
  host.append(grid);
  const row = pplEl('div', 'row');
  row.append(pplBtn('Back', 'side', pplCancel));
  row.append(pplBtn('Use a symbol', 'side wide', () => { SFX.tick(); pplBegin({ kind: 'symbol' }); }));
  row.append(pplBtn('SURPRISE ME', 'main', () => { SFX.coins(1); pplBegin(avRandom()); }));
  dock.append(row);
}

/* ---------- the maker ---------- */
const PPL_TABS = {
  Symbol: [['sym']],
  Skin:   [['skin'], ['yes', 'freckles', 'Freckles']],
  Face:   [['pick', 'face', 'Shape', 1.5]],
  Hair:   [['swatch', 'hc', 'Color', () => AV_HAIR, 1], ['pick', 'hair', 'Style', 1.2]],
  Brows:  [['pick', 'brow', 'Brows', 1.95], ['nudge', 'browUp', 'Height', 'Lower', 'Higher']],
  Eyes:   [['swatch', 'ic', 'Color', () => AV_IRIS, 1], ['pick', 'eyes', 'Eyes', 1.95], ['nudge', 'eyeUp', 'Height', 'Lower', 'Higher'], ['nudge', 'eyeSize', 'Size', 'Smaller', 'Bigger'], ['nudge', 'eyeGap', 'Spacing', 'Closer', 'Wider']],
  Nose:   [['pick', 'nose', 'Nose', 1.95], ['nudge', 'noseUp', 'Height', 'Lower', 'Higher'], ['nudge', 'noseSize', 'Size', 'Smaller', 'Bigger']],
  Mouth:  [['pick', 'mouth', 'Mouth', 1.95], ['nudge', 'mouthUp', 'Height', 'Lower', 'Higher'], ['nudge', 'mouthSize', 'Size', 'Smaller', 'Bigger']],
  Beard:  [['pick', 'beard', 'Beard', 1.75]],
  Glasses: [['pick', 'glasses', 'Glasses', 1.75]],
  'Frame color': [['swatch', 'gc', 'Frame color', () => AV_FRAME, -1]],
  Lenses: [['pick', 'lens', 'Lens color', 1.95]],
  Earrings: [['swatch', 'ec', 'Color', () => AV_GEM, -1], ['pick', 'ear', 'Earrings', 1.6]],
  Neck:   [['pick', 'neck', 'Neck', 1.2]],
  Shirt:  [['swatch', 'color', 'Color', () => AV_TOP, 1], ['pick', 'shirt', 'Shirt'], ['print']],
  Hat:    [['pick', 'hat', 'Hat']],
  Chip:   [['swatch', 'chip', 'Chip', () => AV_CHIP, 0]],
  Background: [['swatch', 'bg', 'Background', () => AV_BACK, 0]]
};
let pplBig = null;
function pplSet(k, v) {
  if (!pplDraft) return;
  if (AV_NUDGE.indexOf(k) >= 0) pplDraft.nudge[k] = Math.max(-3, Math.min(3, v)); else pplDraft[k] = v;
  SFX.tick(); pplPaint(pplBig, pplDraft, 168); pplOptions();
}
function pplMake(host, dock) {
  const top = pplEl('div', 'ppltop'), right = pplEl('div', 'pplright');
  pplBig = pplCanvas(pplDraft, 168); top.append(pplBig);
  const kinds = pplEl('div', 'pplkind'), sym = pplDraft.kind === 'symbol';
  for (const [v, label] of [['person', 'Person'], ['symbol', 'Symbol']]) { const b = pplBtn(label, '', () => { if (pplDraft.kind === v) return; pplDraft.kind = v; SFX.swap(); pplTab = pplFirst(); pplBuild(); }); b.setAttribute('aria-pressed', String(pplDraft.kind === v)); kinds.append(b); }
  right.append(kinds);
  top.append(right);
  const tabs = pplEl('div', 'ppltabs'); tabs.setAttribute('role', 'tablist');
  for (const t in PPL_TABS) {
    if (t !== 'Chip' && t !== 'Background' && (t === 'Symbol') !== sym) continue;
    const b = pplBtn(t, '', () => { pplTab = t; SFX.swap(); pplOptions(true); }); b.dataset.tab = t; b.setAttribute('role', 'tab'); tabs.append(b); }
  const strip = pplEl('div', 'pplstrip'), step = way => { const b = pplBtn(way < 0 ? '\u2039' : '\u203a', 'pplstep', () => tabs.scrollBy({ left: way * tabs.clientWidth * .75, behavior: 'smooth' })); b.setAttribute('aria-label', way < 0 ? 'Earlier' : 'More'); return b; };
  const back = step(-1), on = step(1), ends = () => { back.disabled = tabs.scrollLeft < 3; on.disabled = tabs.scrollLeft + tabs.clientWidth > tabs.scrollWidth - 3; };
  tabs.addEventListener('scroll', ends, { passive: true }); strip.append(back, tabs, on);
  const opts = pplEl('div', ''); opts.id = 'pplopts'; opts.setAttribute('role', 'tabpanel');
  host.append(top, strip, opts);
  const row = pplEl('div', 'row'); row.append(pplBtn('Cancel', 'side', pplCancel), pplBtn('Surprise', 'side', pplShuffle), pplBtn('SAVE', 'main', pplKeep)); dock.append(row);
  pplOptions(true); ends();
}
// a new person, or a new symbol from those to hand; the name and the kind stay
function pplShuffle() {
  if (!pplDraft) return;
  const a = avRandom();
  if (pplDraft.kind === 'symbol') Object.assign(pplDraft, { sym: [avPick(Object.keys(SYMBOLSETS).filter(k => avMay(k))), rnd(6)], chip: a.chip, bg: a.bg });
  else pplDraft = Object.assign(a, { sym: pplDraft.sym });
  SFX.coins(1); pplPaint(pplBig, pplDraft, 168); pplOptions();
}
function pplOptions(fresh) {
  const host = document.getElementById('pplopts'); if (!host || !pplDraft) return;
  const at = fresh ? 0 : host.scrollTop;
  document.querySelectorAll('.ppltabs button').forEach(b => { const on = b.dataset.tab === pplTab; b.setAttribute('aria-selected', String(on)); if (on && fresh) { const s = b.parentNode; if (s) s.scrollLeft = b.offsetLeft - (s.clientWidth - b.offsetWidth) / 2; } });
  host.innerHTML = '';
  for (const [kind, k, title, a, b] of PPL_TABS[pplTab]) {
    if (kind === 'nudge') {
      const v = pplDraft.nudge[k], row = pplEl('div', 'pplnudge');
      const less = pplBtn(a, '', () => pplSet(k, v - 1)), more = pplBtn(b, '', () => pplSet(k, v + 1));
      less.disabled = v <= -3; more.disabled = v >= 3;
      less.setAttribute('aria-label', title + ', ' + a.toLowerCase()); more.setAttribute('aria-label', title + ', ' + b.toLowerCase());
      row.append(less, pplEl('span', '', title), more); host.append(row); continue;
    }
    if (kind === 'yes') { const y = pplBtn(title, 'pplyes', () => pplSet(k, pplDraft[k] ? 0 : 1)); y.setAttribute('aria-pressed', String(!!pplDraft[k])); host.append(y); continue; }
    if (kind === 'print') { pplPrints(host); continue; }
    if (kind === 'sym') { pplSymbols(host); continue; }
    if (kind === 'swatch' || kind === 'skin') {
      const skin = kind === 'skin', key = skin ? 'skin' : k, map = skin ? AV_SKIN : a();
      // an outfit brings its own colors, and glasses that are not worn have none
      if (key === 'gc' && pplDraft.glasses === 'none') { host.append(pplEl('p', 'sub', 'Pick some glasses first.')); continue; }
      if (key === 'ic' && ['happy', 'calm'].indexOf(pplDraft.eyes) >= 0) continue;      // shut, there is nothing to color
      if (key === 'ec' && pplDraft.ear === 'none') continue;
      if (key === 'color' && AV_FITS[pplDraft.shirt] && ['cap', 'beret'].indexOf(pplDraft.hat) < 0) continue;
      host.append(pplEl('h2', '', skin ? 'Skin' : title));
      const row = pplEl('div', 'pplswatch');
      AV_PARTS[key].forEach((v, i) => {
        const c = map[v], s = pplBtn('', '', () => pplSet(key, v));
        s.style.background = typeof c === 'string' ? c : skin ? c[0] : key === 'gc' ? 'linear-gradient(135deg,' + c.join() + ')' : b === 1 ? 'linear-gradient(135deg,' + c[0] + ' 0 38%,' + c[1] + ' 62%)' : key === 'chip' ? 'conic-gradient(' + [0, 1, 2, 3].map(q => c[0] + ' ' + q * 90 + 'deg ' + (q * 90 + 56) + 'deg,' + c[1] + ' ' + (q * 90 + 56) + 'deg ' + (q * 90 + 90) + 'deg').join() + ')' : 'linear-gradient(' + c[0] + ',' + c[1] + ')';
        s.setAttribute('aria-label', avSay(key, skin ? i : v)); s.setAttribute('aria-pressed', String(pplDraft[key] === v)); row.append(s);
      });
      host.append(row); continue;
    }
    // pictures: the person as they are, with this one thing changed
    host.append(pplEl('h2', '', title));
    const named = k === 'shirt' || k === 'hat', grid = pplEl('div', 'pplgrid ' + (named ? 'three' : 'four'));
    const list = AV_PARTS[k].slice(); if (named) list.sort((x, y) => (AV_FITS[x] && !avMay(x) ? 1 : 0) - (AV_FITS[y] && !avMay(y) ? 1 : 0));
    for (const v of list) {
      const locked = named && AV_FITS[v] && !avMay(v), look = Object.assign({}, pplDraft, { [k]: v });
      if (k === 'eyes' || k === 'brow') look.lens = 'clear';
      const bare = k === 'lens' && pplDraft.glasses === 'none'; if (bare) look.glasses = 'square';     // a lens needs a frame to sit in
      if (k !== 'hat' && ['hair', 'eyes', 'brow', 'face'].indexOf(k) >= 0) look.hat = 'none';
      const o = pplBtn('', 'pplopt' + (locked ? ' locked' : ''), () => { if (locked) return; if (bare) pplDraft.glasses = 'square'; pplSet(k, v); });
      o.append(locked ? pplLocked(look, k, 104) : pplCanvas(look, named ? 104 : 84, a));
      if (named) o.append(pplEl('span', '', locked ? 'With ' + SYMBOLSETS[v].name : avSay(k, v)));
      o.setAttribute('aria-pressed', String(pplDraft[k] === v && !bare)); o.setAttribute('aria-label', avSay(k, v) + (locked ? ', comes with the ' + SYMBOLSETS[v].name + ' look' : '')); if (locked) o.disabled = true;
      grid.append(o);
    }
    host.append(grid);
  }
  host.scrollTop = at;
}
// what it would look like, for things not to hand yet
let avShowAll = false;
function pplLocked(look, k, size) { avShowAll = true; const cv = pplCanvas(look, size); avShowAll = false; return cv; }
// any symbol from a look you could wear, on a tee
function pplPrints(host) {
  if (pplDraft.shirt !== 'tee') return;
  host.append(pplEl('h2', '', 'On the front'));
  const grid = pplEl('div', 'pplgrid six'), T = AV_TOP[pplDraft.color], d = dpr2();
  const add = (p, name) => {
    const b = pplBtn(p ? '' : 'None', 'pplopt print', () => pplSet('print', p)), was = pplDraft.print;
    b.style.background = T[1]; b.style.color = pplDraft.color === 'white' || pplDraft.color === 'yellow' ? '#17100a' : '#fff';
    if (p) { const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = cv.height = 42 * d; cv.style.width = cv.style.height = '42px'; cv.setAttribute('aria-hidden', 'true'); g.setTransform(d, 0, 0, d, 21 * d, 21 * d); g.lineJoin = g.lineCap = 'round'; SYMBOLSETS[p[0]].paint[p[1]](g, 37); b.append(cv); }
    b.setAttribute('aria-label', name); b.setAttribute('aria-pressed', String(p ? !!was && was[0] === p[0] && was[1] === p[1] : !was)); grid.append(b);
  };
  add(null, 'Nothing on the front');
  for (const set in SYMBOLSETS) if (avMay(set)) for (let i = 0; i < 6; i++) add([set, i], SYMBOLSETS[set].names[i]);
  host.append(grid, pplEl('p', 'sub', 'Every look you own adds its six symbols here.'));
}
// one symbol for the whole chip, shelf by shelf, what you are wearing first
function pplSymbols(host) {
  const d = dpr2(), sets = Object.keys(SYMBOLSETS).filter(k => avMay(k)).sort((a, b) => (b === theme.symbols) - (a === theme.symbols));
  for (const set of sets) {
    host.append(pplEl('h2', '', SYMBOLSETS[set].name));
    const grid = pplEl('div', 'pplgrid six');
    for (let i = 0; i < 6; i++) {
      const b = pplBtn('', 'pplopt print', () => pplSet('sym', [set, i])), cv = document.createElement('canvas'), g = cv.getContext('2d');
      cv.width = cv.height = 48 * d; cv.style.width = cv.style.height = '48px'; cv.setAttribute('aria-hidden', 'true');
      g.setTransform(d, 0, 0, d, 24 * d, 24 * d); g.lineJoin = g.lineCap = 'round'; SYMBOLSETS[set].paint[i](g, 42); b.append(cv);
      b.setAttribute('aria-label', SYMBOLSETS[set].names[i]); b.setAttribute('aria-pressed', String(pplDraft.sym[0] === set && pplDraft.sym[1] === i)); grid.append(b);
    }
    host.append(grid);
  }
  host.append(pplEl('p', 'sub', 'Every look you own adds its six symbols here.'));
}
