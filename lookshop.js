"use strict";

/* ============================ the looks ============================
   Three small tiles across, every look there is, newest first. The states have a
   page of their own, A to Z, and so do the looks you own. There were eleven
   shelves here once, each with a name, and you had to guess which name (J's
   call). A tile is only a picture and a name: the song, the price and the
   buttons are on the card it opens, so nothing on the page itself can be bought
   by a stray thumb. */
let lookTab = 'looks', lookFind = '', lookOpenSet = null, lookOpenMsg = '', lookFrom = null;
const lookEl = id => document.getElementById(id);
const lookMake = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const lookHas = k => owns('symbols', k) || owns('palette', pairedPalette(k));      // either half can be worn
const lookBoth = k => owns('symbols', k) && owns('palette', pairedPalette(k));
const lookWorn = k => theme.symbols === k && theme.palette === pairedPalette(k);
const lookAZ = l => l.slice().sort((a, b) => SYMBOLSETS[a].name < SYMBOLSETS[b].name ? -1 : 1);
const LOOK_LISTS = {
  looks:  () => LOOK_ORDER.filter(k => STATE_LOOKS.indexOf(k) < 0).reverse(),
  states: () => lookAZ(STATE_LOOKS),
  // what you have on comes first
  yours:  () => LOOK_ORDER.filter(lookHas).reverse().sort((a, b) => (theme.symbols === b) - (theme.symbols === a))
};
// Its name, its six symbols, and the kinds of thing it is. Every word typed has to
// start a word of those, so "cat" is a cat and not a catalogue of everything.
const lookSplit = s => s.toLowerCase().replace(/['\u2019]/g, '').split(/[^a-z0-9]+/).filter(Boolean).map(w => w.length > 3 && !/ss$/.test(w) ? w.replace(/s$/, '') : w);
function lookSearch(q) {
  const want = lookSplit(q);
  return LOOK_ORDER.slice().reverse().map(k => {
    const S = SYMBOLSETS[k], name = lookSplit(S.name), all = name.concat(lookSplit(S.names.join(' ')), Object.keys(LOOK_WORDS).filter(w => LOOK_WORDS[w].indexOf(k) >= 0));
    // a look called that comes before one that only has it in
    return want.every(w => all.some(a => a.indexOf(w) === 0)) ? { k, n: want.every(w => name.some(a => a.indexOf(w) === 0)) ? 0 : 1 } : null;
  }).filter(Boolean).sort((a, b) => a.n - b.n).map(x => x.k);
}

/* ---------- the page ---------- */
let lookRule = null;                   // a ruler for names
// One long word can be wider than a tile on a small phone. It is drawn in a little
// rather than cut or broken.
function lookFit(el, name, room) {
  if (!lookRule) lookRule = document.createElement('canvas').getContext('2d');
  lookRule.font = '700 18px ' + (getComputedStyle(document.body).fontFamily || 'sans-serif');
  const w = Math.max(...name.split(/[ -]/).map(s => lookRule.measureText(s).width)) + 1, s = lookMake('span', '', name);
  if (w > room) s.style.cssText = 'display:block;flex:none;width:' + Math.ceil(w) + 'px;transform:scaleX(' + (room / w).toFixed(3) + ')';
  el.append(s);
}
function lookTile(k, room) {
  const p = PALETTES[pairedPalette(k)], b = lookMake('button', 'looktile' + (lookWorn(k) ? ' worn' : '')), pic = lookMake('span', 'ltpic'), nm = lookMake('span', 'ltname'), name = SYMBOLSETS[k].name;
  b.dataset.set = k; b.style.background = p.felt; pic.append(sixPreview(k));
  nm.style.color = p.ink; nm.style.background = p.table; lookFit(nm, name, room);
  b.append(pic, nm);
  if (lookHas(k)) { const g = lookMake('span', 'ltgot', '\u2713'); g.setAttribute('aria-hidden', 'true'); b.append(g); }
  b.setAttribute('aria-label', name + (lookWorn(k) ? ', worn now' : lookHas(k) ? ', yours' : ''));
  b.addEventListener('click', () => lookOpen(k));
  return b;
}
// the look that is free to keep this month, and the one to try on today
function lookDeals() {
  const gift = LOOK_ORDER.filter(k => !lookBoth(k) && monthFree(k)), day = theme.unlockAll ? null : todayTry(), row = lookMake('div'); row.id = 'lookdeals';
  const deal = (k, says) => { const b = lookMake('button'); b.append(lookMake('small', '', says), symbolPreview(k), lookMake('span', '', SYMBOLSETS[k].name)); b.addEventListener('click', () => lookOpen(k)); row.append(b); };
  gift.forEach(k => deal(k, 'Free to keep'));
  if (day && gift.indexOf(day) < 0) deal(day, 'Try it today');
  return row.childElementCount ? row : null;
}
function buildThemePicker() {
  const host = lookEl('lookhost'); if (!host || lookEl('themePick')) return;
  const bar = lookEl('lookbar'), q = lookFind.trim(); bar.innerHTML = '';
  for (const [k, w] of [['looks', 'Looks'], ['states', 'States'], ['yours', 'Yours']]) {
    const b = lookMake('button', '', w); b.append(lookMake('b', '', String(LOOK_LISTS[k]().length))); b.dataset.tab = k;
    b.setAttribute('aria-pressed', String(!q && k === lookTab));
    b.addEventListener('click', () => { SFX.swap(); lookTab = k; lookFindSet(''); lookEl('looksScreen').scrollTop = 0; });
    bar.append(b);
  }
  const wrap = lookMake('div'), grid = lookMake('div', 'lookgrid'), list = q ? lookSearch(q) : LOOK_LISTS[lookTab](); wrap.id = 'themePick';
  if (!q && lookTab === 'yours') wrap.append(activeLookCard());
  if (!q && lookTab === 'looks') { const d = lookDeals(); if (d) wrap.append(d); }
  const room = (Math.min(460, host.clientWidth || 366) - 28) / 3 - 6;
  for (const k of list) grid.append(lookTile(k, room));
  wrap.append(list.length ? grid : lookMake('p', 'looknone', 'Nothing by that name.'));
  host.append(wrap);
}
// Laid out again after anything changes. The box you type in is not part of it,
// or the keyboard would shut on every letter.
function buildThemePickerRefresh() {
  const old = lookEl('themePick'), scr = lookEl('looksScreen'), at = scr.scrollTop;
  if (old) old.remove();
  buildThemePicker(); scr.scrollTop = at;
  if (lookOpenSet) lookCard();
}
function lookFindSet(v) {
  lookFind = v; if (lookEl('lookq').value !== v) lookEl('lookq').value = v;
  lookEl('lookqx').hidden = !v; buildThemePickerRefresh();
}

/* ---------- one look, opened ---------- */
function lookBig(k) {
  const cv = document.createElement('canvas'), dpr = Math.min(2, window.devicePixelRatio || 1), W = 300, g = cv.getContext('2d'), was = theme.symbols;
  cv.width = W * dpr; cv.height = 200 * dpr; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', SYMBOLSETS[k].names.join(', '));
  g.setTransform(dpr, 0, 0, dpr, 0, 0); theme.symbols = k;
  try { for (let i = 0; i < 6; i++) drawSymbol(g, i, 50 + (i % 3) * 100, 50 + (i / 3 | 0) * 100, 88); } finally { theme.symbols = was; }
  return cv;
}
// Half a look, to wear with half of another. A half you do not have is a picture
// and not a button: a tap on a picture should not spend money.
function lookHalf(key, id, label) {
  const have = canWear(key, id), on = have && theme[key] === id, b = document.createElement(have ? 'button' : 'div'), row = lookMake('span');
  b.style.cssText = 'flex:1 1 0;min-width:0;min-height:44px;font-size:18px;padding:7px 4px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;border-radius:10px;background:rgba(0,0,0,.28);color:inherit;' + (on ? 'border-color:var(--gold);font-weight:700' : '');
  row.style.cssText = 'display:flex;align-items:center;gap:9px';
  if (have) {
    const pip = lookMake('span'); pip.style.cssText = 'width:13px;height:13px;border-radius:50%;flex:none;' + (on ? 'background:var(--gold);box-shadow:0 0 0 4px rgba(232,191,90,.22)' : 'box-shadow:inset 0 0 0 2px rgba(255,255,255,.5)'); row.append(pip);
    b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', label + (on ? ', worn now' : ', wear only these'));
    b.addEventListener('click', () => { if (key === 'palette') wearLook(null, id); else wearLook(id, null); lookOpenMsg = ''; buildThemePickerRefresh(); });
  }
  row.append(lookMake('span', '', label)); b.append(key === 'palette' ? palettePreview(id) : symbolPreview(id), row);
  return b;
}
function lookCard() {
  const k = lookOpenSet, box = lookEl('lookopen'), id = pairedPalette(k), p = PALETTES[id], name = SYMBOLSETS[k].name, card = lookMake('div');
  const cost = pairCost(k), both = lookBoth(k), some = !both && lookHas(k), worn = lookWorn(k), day = !theme.unlockAll && !both && k === todayTry(), hot = document.activeElement && document.activeElement.dataset.act;
  card.style.cssText = 'color:' + p.ink + ';background:' + p.felt + ';box-shadow:0 0 0 2px ' + p.gold;
  const top = lookMake('div', 'lotop'), x = lookMake('button', 'lox', '\u2715'), pic = lookMake('div', 'lopic'), act = (says, fn, main) => {
    const b = lookMake('button', 'lobuy', says); b.style.cssText = main ? 'background:' + p.gold + ';border-color:' + p.gold + ';color:#17120a' : 'background:' + p.table2 + ';border-color:' + p.gold + ';color:' + p.gold;
    b.addEventListener('click', () => { lookOpenMsg = ''; fn(); buildThemePickerRefresh(); }); card.append(b); return b; };
  top.append(lookMake('h2', '', name), x); x.setAttribute('aria-label', 'Close'); x.dataset.act = 'x'; x.addEventListener('click', lookShut);
  pic.style.background = p.table2; pic.append(lookBig(k)); card.append(top, pic, lookSong(k));
  if (both) {
    if (worn) { const b = act('Wearing it', () => {}); b.setAttribute('aria-pressed', 'true'); b.dataset.act = 'go'; }
    else act('Wear it', () => wearLook(k, id), true).dataset.act = 'go';
  } else {
    const b = act(!cost ? 'Take it, free' : (some ? 'Buy the rest ' : 'Buy ') + themeCost(cost), () => {
      // buying puts it on straight away: nobody buys a look to not wear it
      if (buyPair(k)) { wearLook(k, id); syncBar(); }
      else lookOpenMsg = 'Not enough in the wallet yet. The match board and the coin pusher are free, and they pay.';
    }, true); b.dataset.act = 'go';
    if (cost > BANK.wallet) b.style.opacity = '.8';
    if (day) act(worn ? 'Back to my own look' : 'Try it on, free today', () => { if (worn) wearLook(theme.home.symbols, theme.home.palette); else wearLook(k, id); }).dataset.act = 'try';
  }
  if (lookOpenMsg) { const m = lookMake('p', '', lookOpenMsg); m.setAttribute('role', 'status'); card.append(m); }
  if (canWear('symbols', k) || canWear('palette', id)) { const h = lookMake('div', 'lohalf'); h.append(lookHalf('symbols', k, 'Symbols'), lookHalf('palette', id, 'Colors')); card.append(h); }
  box.setAttribute('aria-label', name); box.innerHTML = ''; box.append(card);
  // over the shop and nothing else, so the wallet can still be read
  const r = lookEl('looksScreen').getBoundingClientRect(); box.style.top = Math.max(0, r.top) + 'px'; box.style.bottom = Math.max(0, innerHeight - r.bottom) + 'px';
  // on a short screen the picture gives way, so the buttons never fall off the end
  const over = card.offsetHeight + 20 - box.clientHeight; if (box.clientHeight && over > 0) pic.firstChild.style.maxWidth = Math.max(130, (200 - over) * 1.5) + 'px';
  const f = hot && box.querySelector('[data-act="' + hot + '"]'); if (f) f.focus({ preventScroll: true });
}
function lookOpen(k) {
  initAudio(); SFX.swap(); lookFrom = k; lookOpenSet = k; lookOpenMsg = '';
  const box = lookEl('lookopen'); box.classList.add('on'); lookCard(); box.scrollTop = 0; box.querySelector('.lox').focus({ preventScroll: true });
}
function lookShut() {
  if (!lookOpenSet) return;
  lookOpenSet = null; const box = lookEl('lookopen'); box.classList.remove('on'); box.innerHTML = '';
  const t = document.querySelector('.looktile[data-set="' + lookFrom + '"]'); if (t && screenNow === 'looks') t.focus({ preventScroll: true });
}
function lookWire() {
  const q = lookEl('lookq'), box = lookEl('lookopen');
  q.addEventListener('input', () => { lookFindSet(q.value); lookEl('looksScreen').scrollTop = 0; });
  q.addEventListener('keydown', e => { if (e.key === 'Enter') q.blur(); });
  lookEl('lookqx').addEventListener('click', () => { lookFindSet(''); q.focus(); });
  box.addEventListener('click', e => { if (e.target === box) lookShut(); });
  document.addEventListener('keydown', e => {
    if (!lookOpenSet || lookEl('guide').classList.contains('on')) return;
    if (e.key === 'Escape') lookShut();
    if (e.key === 'Tab') { const l = [...box.querySelectorAll('button')], at = l.indexOf(document.activeElement), to = e.shiftKey ? at - 1 : at + 1; if (at < 0 || to < 0 || to >= l.length) { e.preventDefault(); l[(to + l.length) % l.length].focus(); } }
  });
  window.addEventListener('resize', () => { if (screenNow === 'looks') buildThemePickerRefresh(); });
}
lookWire();
