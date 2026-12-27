"use strict";

/* ============================ the jukebox ============================ */
/* The songs, inside the sound panel. Each comes with a look, so nothing here has
   a price of its own; once a look is yours its song goes with anything you wear.
   A song you do not have yet still plays for a moment, so nobody buys a look to
   find out what it sounds like. */
const jukeEl = id => document.getElementById(id);

function jukeName(want) {
  if (want === 'lively') return 'Cozy, livelier';
  if (want === 'look') return 'Match my look';
  if (want === 'mine') return 'All my songs';
  return tuneMine(want) ? TUNES[want].name : 'Cozy original';
}
function jukeOpen(on) {
  jukeEl('audio').classList.toggle('juke', on);
  jukeEl('tuneb').setAttribute('aria-expanded', String(on));
  if (on) { initAudio(); jukeBuild(); tuneShow(); jukeEl('audio').scrollTop = 0; }
}
function tuneWake() {                       // asking for a song is asking to hear it
  BANK.muted = false;
  if (!BANK.mus) BANK.mus = 35;
  initAudio();
}
function tunePick(want) {
  tuneWake();
  if (Object.keys(TUNES).indexOf(want) >= 0 && !tuneMine(want)) { audioSync(); tuneTry(want); tuneShow(); return; }
  if (tuneTaste) { tuneTaste = null; tuneStop(); musNow = null; }
  BANK.song = tuneOk(want) ? want : 'look';
  if (TUNES[want] && tuneNow !== want) tuneStop();
  audioSync(); tuneShow();
}
function tuneSpeed(brisk) {
  BANK.brisk = brisk; bankSave();
  if (tuneNow) { const id = tuneNow; if (tuneTaste) tuneTry(id); else tuneStart(id, .1); }
  tuneShow();
}
// what is chosen, and what is playing, said in words as well as marked
function tuneShow() {
  jukeEl('tuneN').textContent = jukeName(BANK.song);
  const on = tuneNow && musNow === 'tunes' && !BANK.muted && BANK.mus > 0 ? TUNES[tuneNow] : null;
  jukeEl('jukenow').textContent = on ? (tuneTaste ? 'A little of: ' : 'Playing: ') + on.name : 'Pick a song.';
  for (const b of jukeEl('jukelist').querySelectorAll('[data-tune]')) {
    if (!b.classList.contains('locked')) b.setAttribute('aria-pressed', String(b.dataset.tune === BANK.song));
    b.classList.toggle('now', !!on && b.dataset.tune === tuneNow);
  }
  for (const b of jukeEl('jukelist').querySelectorAll('[data-brisk]')) b.setAttribute('aria-pressed', String((b.dataset.brisk === '1') === !!BANK.brisk));
}
function jukeRow(want, name, sub, cls) {
  const b = document.createElement('button'), n = document.createElement('b'), s = document.createElement('span');
  b.className = cls; b.dataset.tune = want;
  n.textContent = name; s.textContent = sub;
  b.append(n, s);
  b.addEventListener('click', () => tunePick(want));
  return b;
}
// rebuilt each time it opens: a look bought a minute ago has brought its song
function jukeBuild() {
  const host = jukeEl('jukelist'), ids = Object.keys(TUNES), mine = ids.filter(tuneMine), rest = ids.filter(id => !tuneMine(id) && tuneSets(id).some(s => SHELVED.indexOf(s) < 0));
  const head = s => { const h = document.createElement('h3'); h.textContent = s; host.append(h); };
  const song = (id, cls) => { const T = TUNES[id]; host.append(jukeRow(id, T.name, T.by + ', ' + T.year + ' \u00b7 ' + (T.shelf || SYMBOLSETS[T.set].name), 'jrow' + cls)); };
  host.textContent = '';
  const sp = document.createElement('div'); sp.className = 'jspeed'; sp.setAttribute('role', 'group'); sp.setAttribute('aria-label', 'Speed');
  for (const [v, s] of [['0', 'Gentle'], ['1', 'As written']]) {
    const b = document.createElement('button'); b.dataset.brisk = v; b.textContent = s;
    b.addEventListener('click', () => tuneSpeed(v === '1')); sp.append(b);
  }
  host.append(sp,
    jukeRow('look', 'Match my look', 'The song that goes with what you are wearing', 'jrow'),
    jukeRow('mine', 'All my songs', mine.length + (mine.length === 1 ? ' song' : ' songs') + ', one after another', 'jrow'),
    jukeRow('cozy', 'Cozy original', 'The calm one, written for this casino', 'jrow'),
    jukeRow('lively', 'Cozy, livelier', 'The quicker one, from the match board', 'jrow'));
  head('Your songs'); mine.forEach(id => song(id, ''));
  if (rest.length) {
    head('Come with other looks');
    const p = document.createElement('p'); p.textContent = 'Tap one to hear a little of it.'; host.append(p);
    rest.forEach(id => song(id, ' locked'));
  }
}
// in the shop: the song a look brings, and a listen before buying
function lookSong(set) {
  const id = tuneOf(set)[0], b = document.createElement('button'), n = tuneOf(set).length - 1;
  b.className = 'ltsong'; b.type = 'button';
  const s = document.createElement('span'); s.textContent = TUNES[id].name; b.append(s); if (n) { const m = document.createElement('b'); m.textContent = '+' + n; b.append(m); }
  b.setAttribute('aria-label', 'Hear ' + TUNES[id].name + ', the song that comes with ' + SYMBOLSETS[set].name);
  b.addEventListener('click', () => { tuneWake(); audioSync(); tuneTry(id); });
  return b;
}
jukeEl('tuneb').addEventListener('click', () => jukeOpen(true));
jukeEl('jukeback').addEventListener('click', () => { jukeOpen(false); jukeEl('tuneb').focus(); });
