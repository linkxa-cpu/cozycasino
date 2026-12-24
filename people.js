"use strict";

/* ============================ your icons ============================
   Up to three, and one of them is you. Each is a person or a symbol; switching
   from one to the other loses neither. Three views in one screen: the icons,
   the faces to start from, and the maker. Nothing here costs anything, and
   nothing leaves the phone: names and faces live in this browser's own store. */
const PPL_KEY = () => SAVE_KEY + '.people';
const PPL_MAX = 3;
let ppl = { me: 0, list: [] };
let pplView = 'home', pplDraft = null, pplAt = -1, pplTab = 'Face', pplSure = -1;   // pplAt: which one is being changed, -1 for a new one

function pplSave() { try { localStorage.setItem(PPL_KEY(), JSON.stringify(ppl)); } catch (e) { /* ignore */ } }
function pplLoad() {
  let o = null;
  try { o = JSON.parse(localStorage.getItem(PPL_KEY()) || 'null'); } catch (e) { return; }
  if (!o || !Array.isArray(o.list)) return;
  ppl.list = o.list.filter(p => p && typeof p === 'object').slice(0, PPL_MAX).map(avClean);
  ppl.me = o.me >= 0 && o.me < ppl.list.length && o.me % 1 === 0 ? o.me : 0;
}
const pplMe = () => ppl.list[ppl.me] || null;

const pplFirst = () => pplDraft.kind === 'symbol' ? 'Symbol' : 'Face';
function pplStart() { if (ppl.list.length >= PPL_MAX) return; pplAt = -1; pplDraft = null; pplView = 'start'; pplBuild(); }
function pplEdit(i) { if (!ppl.list[i]) return; pplAt = i; pplDraft = avClean(ppl.list[i]); pplView = 'make'; pplTab = pplFirst(); pplBuild(); }
function pplBegin(face) { pplDraft = avClean(Object.assign({}, face, { name: pplDraft ? pplDraft.name : '' })); pplView = 'make'; pplTab = pplFirst(); pplBuild(); }
function pplCancel() { pplDraft = null; pplView = 'home'; pplBuild(); }
function pplKeep() {
  if (!pplDraft) return;
  const p = avClean(pplDraft);
  if (!p.name) p.name = pplAt >= 0 && ppl.list[pplAt] ? ppl.list[pplAt].name : 'Player ' + (ppl.list.length + 1);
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
  document.getElementById('mename').textContent = me ? me.name : 'Your icon';
  document.getElementById('meb').setAttribute('aria-label', me ? me.name + ', your icons' : 'Make your icon');
  // without the hat: it would be cut off at this size
  if (me) { avatarPaint(g, Object.assign({}, me, { hat: 'none' }), 22, 22, 43, true); return; }
  g.lineWidth = 2.4; g.lineCap = 'round'; g.strokeStyle = pal().ink;
  g.beginPath(); g.arc(22, 17, 6.5, 0, 7); g.stroke(); g.beginPath(); g.arc(22, 38, 12.5, Math.PI * 1.12, Math.PI * 1.88); g.stroke();
}

/* ---------- the screen ---------- */
function pplOpen() { if (pplDraft) pplView = 'make'; else if (pplView !== 'start') pplView = 'home'; if (!ppl.list.length && !pplDraft) pplView = 'start'; pplSure = -1; pplBuild(); }
function pplBuild() {
  const host = document.getElementById('pplbody'), dock = document.getElementById('ppldock');
  host.innerHTML = ''; dock.innerHTML = '';
  document.getElementById('pplScreen').classList.toggle('making', pplView === 'make');
  (pplView === 'make' ? pplMake : pplView === 'start' ? pplFaces : pplHome)(host, dock);
}
function pplHome(host, dock) {
  host.append(pplEl('h1', '', 'YOUR ICONS'));
  for (let i = 0; i < PPL_MAX; i++) {
    const p = ppl.list[i], card = pplEl('div', 'pplcard' + (p && i === ppl.me ? ' me' : ''));
    if (!p) {
      if (i > ppl.list.length) continue;
      const b = pplBtn('', 'ppladd', pplStart); b.append(pplEl('span', 'plus', '+'), pplEl('span', '', i ? 'Add another' : 'Make an icon')); host.append(b); continue;
    }
    const side = pplEl('div', 'pplside'), nm = pplEl('div', 'pplname', p.name), row = pplEl('div', 'pplrow');
    row.append(pplBtn('Change', '', () => pplEdit(i)), pplBtn(pplSure === i ? 'Sure?' : 'Remove', pplSure === i ? 'sure' : '', () => pplRemove(i)));
    side.append(nm, i === ppl.me ? pplEl('div', 'pplyou', 'This is you') : pplBtn('Make this me', '', () => pplBe(i)), row);
    card.append(pplCanvas(p, 148), side); host.append(card);
  }
  host.append(pplEl('p', 'sub', 'Up to three, kept on this phone. The one marked as you is in the bar below.'));
}
function pplFaces(host, dock) {
  host.append(pplEl('h1', '', 'PICK A START'), pplEl('p', 'sub', 'Tap whoever is closest, or use a symbol instead.'));
  const grid = pplEl('div', 'pplgrid three');
  AV_FOLK.forEach((f, i) => { const b = pplBtn('', 'pplopt', () => { SFX.tick(); pplBegin(f); }); b.setAttribute('aria-label', 'Start from face ' + (i + 1)); b.append(pplCanvas(f, 112)); grid.append(b); });
  host.append(grid);
  const row = pplEl('div', 'row');
  if (ppl.list.length) row.append(pplBtn('Back', 'side', pplCancel));
  row.append(pplBtn('Use a symbol', 'side wide', () => { SFX.tick(); pplBegin({ kind: 'symbol' }); }));
  row.append(pplBtn('SURPRISE ME', 'main', () => { SFX.coins(1); pplBegin(avRandom()); }));
  dock.append(row);
}

/* ---------- the maker ---------- */
const PPL_TABS = {
  Symbol: [['sym']],
  Face:   [['skin'], ['pick', 'face', 'Shape', 1.5], ['yes', 'freckles', 'Freckles']],
  Hair:   [['swatch', 'hc', 'Color', () => AV_HAIR, 1], ['pick', 'hair', 'Style', 1.2]],
  Eyes:   [['pick', 'eyes', 'Eyes', 1.95], ['nudge', 'eyeUp', 'Height', 'Lower', 'Higher'], ['nudge', 'eyeSize', 'Size', 'Smaller', 'Bigger'], ['nudge', 'eyeGap', 'Spacing', 'Closer', 'Wider'], ['pick', 'brow', 'Brows', 1.95], ['nudge', 'browUp', 'Brow height', 'Lower', 'Higher']],
  Mouth:  [['pick', 'mouth', 'Mouth', 1.95], ['nudge', 'mouthUp', 'Height', 'Lower', 'Higher'], ['nudge', 'mouthSize', 'Size', 'Smaller', 'Bigger'], ['pick', 'nose', 'Nose', 1.95], ['nudge', 'noseUp', 'Nose height', 'Lower', 'Higher'], ['nudge', 'noseSize', 'Nose size', 'Smaller', 'Bigger']],
  Glasses: [['pick', 'glasses', 'Frames', 1.75]],
  'Frame & lens': [['swatch', 'gc', 'Frame color', () => AV_FRAME, -1], ['pick', 'lens', 'Lens color', 1.95]],
  Extras: [['pick', 'ear', 'Earrings', 1.6], ['swatch', 'ec', 'Earring color', () => AV_GEM, -1], ['pick', 'beard', 'Beard', 1.75], ['pick', 'neck', 'Neck', 1.2], ['yes', 'aid', 'Hearing aid'], ['yes', 'chair', 'Wheelchair']],
  Shirt:  [['swatch', 'color', 'Color', () => AV_TOP, 1], ['pick', 'shirt', 'Shirt'], ['print']],
  Hat:    [['pick', 'hat', 'Hat']],
  Chip:   [['swatch', 'chip', 'Chip', () => AV_CHIP, 0], ['swatch', 'bg', 'Background', () => AV_BACK, 0]]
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
  const inp = pplEl('input'), kinds = pplEl('div', 'pplkind'), sym = pplDraft.kind === 'symbol';
  for (const [v, label] of [['person', 'Person'], ['symbol', 'Symbol']]) { const b = pplBtn(label, '', () => { if (pplDraft.kind === v) return; pplDraft.kind = v; SFX.swap(); pplTab = pplFirst(); pplBuild(); }); b.setAttribute('aria-pressed', String(pplDraft.kind === v)); kinds.append(b); }
  inp.id = 'pplname'; inp.maxLength = 12; inp.autocomplete = 'off'; inp.spellcheck = false; inp.value = pplDraft.name; inp.placeholder = 'Name'; inp.setAttribute('aria-label', 'Name');
  inp.addEventListener('input', () => { if (pplDraft) pplDraft.name = inp.value; });
  inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') inp.blur(); });
  right.append(inp, kinds);
  top.append(right);
  const tabs = pplEl('div', 'ppltabs'); tabs.setAttribute('role', 'tablist');
  for (const t in PPL_TABS) {
    if (t !== 'Chip' && (t === 'Symbol') !== sym) continue;
    const b = pplBtn(t, '', () => { pplTab = t; SFX.swap(); pplOptions(true); }); b.dataset.tab = t; b.setAttribute('role', 'tab'); tabs.append(b); }
  const opts = pplEl('div', ''); opts.id = 'pplopts'; opts.setAttribute('role', 'tabpanel');
  host.append(top, tabs, opts);
  const row = pplEl('div', 'row'); row.append(pplBtn('Cancel', 'side', pplCancel), pplBtn('Surprise', 'side', pplShuffle), pplBtn('SAVE', 'main', pplKeep)); dock.append(row);
  pplOptions(true);
}
// a new person, or a new symbol from those to hand; the name and the kind stay
function pplShuffle() {
  if (!pplDraft) return;
  const a = avRandom();
  if (pplDraft.kind === 'symbol') Object.assign(pplDraft, { sym: [avPick(Object.keys(SYMBOLSETS).filter(k => avMay(k))), rnd(6)], chip: a.chip, bg: a.bg });
  else pplDraft = Object.assign(a, { name: pplDraft.name, sym: pplDraft.sym });
  SFX.coins(1); pplPaint(pplBig, pplDraft, 168); pplOptions();
}
function pplOptions(fresh) {
  const host = document.getElementById('pplopts'); if (!host || !pplDraft) return;
  const at = fresh ? 0 : host.scrollTop;
  document.querySelectorAll('.ppltabs button').forEach(b => { const on = b.dataset.tab === pplTab; b.setAttribute('aria-selected', String(on)); if (on && fresh && b.scrollIntoView) b.scrollIntoView({ block: 'nearest', inline: 'center' }); });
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
      if (key === 'gc' && pplDraft.glasses === 'none' || key === 'ec' && pplDraft.ear === 'none') continue;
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
