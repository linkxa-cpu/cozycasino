"use strict";

/* ============================ the jukebox ============================ */
/* The list of tunes inside the sound panel. Every one is free and always was
   going to be: it is music, not a prize. Picking plays it at once, and the list
   stays open so the next one is a tap away. */
const jukeEl = id => document.getElementById(id);

function jukeName(want) {
  if (want === 'cozy') return 'Cozy originals';
  if (want === 'lively') return 'Cozy, livelier';
  if (want === 'look') return 'Match my look';
  if (TUNES[want]) return TUNES[want].name;
  const s = TUNE_SHELVES.find(x => x[0] === want);
  return s ? s[1] : 'Cozy originals';
}
function jukeOpen(on) {
  jukeEl('audio').classList.toggle('juke', on);
  jukeEl('tuneb').setAttribute('aria-expanded', String(on));
  if (on) { if (!jukeEl('jukelist').firstChild) jukeBuild(); tuneShow(); jukeEl('audio').scrollTop = 0; }
}
function tunePick(want) {
  BANK.tune = tuneOk(want) ? want : 'cozy';
  // asking for a tune is asking to hear it
  BANK.muted = false;
  if (!BANK.mus) BANK.mus = 35;
  initAudio();
  if (TUNES[want] && tuneNow !== want) tuneStop();
  audioSync(); tuneShow();
}
// what is chosen, and what is playing, said in words as well as marked
function tuneShow() {
  jukeEl('tuneN').textContent = jukeName(BANK.tune);
  const on = tuneNow && musNow === 'tunes' && !BANK.muted && BANK.mus > 0 ? TUNES[tuneNow] : null;
  jukeEl('jukenow').textContent = on ? 'Playing: ' + on.name : 'Pick a tune, or a whole shelf.';
  for (const b of jukeEl('jukelist').querySelectorAll('button')) {
    b.setAttribute('aria-pressed', String(b.dataset.tune === BANK.tune));
    b.classList.toggle('now', !!on && b.dataset.tune === tuneNow);
  }
}
function jukeRow(want, name, sub, cls) {
  const b = document.createElement('button'), n = document.createElement('b'), s = document.createElement('span');
  b.className = cls; b.dataset.tune = want;
  n.textContent = name; s.textContent = sub;
  b.append(n, s);
  b.addEventListener('click', () => tunePick(want));
  return b;
}
function jukeBuild() {
  const host = jukeEl('jukelist');
  host.append(jukeRow('cozy', 'Cozy originals', 'The calm one, written for this casino', 'jrow'),
              jukeRow('lively', 'Cozy, livelier', 'The quicker one, from the match board', 'jrow'),
              jukeRow('look', 'Match my look', 'Changes with what you are wearing', 'jrow'));
  for (const [id, name] of TUNE_SHELVES) {
    const h = document.createElement('div'), t = document.createElement('h3');
    h.className = 'jhead'; t.textContent = name;
    const all = jukeRow(id, 'Play all', '', 'jall');
    all.setAttribute('aria-label', 'Play all of ' + name);
    h.append(t, all); host.append(h);
    for (const k of Object.keys(TUNES)) {
      const T = TUNES[k];
      if (T.shelf === id) host.append(jukeRow(k, T.name, T.by + ', ' + T.year, 'jrow'));
    }
  }
}
jukeEl('tuneb').addEventListener('click', () => jukeOpen(true));
jukeEl('jukeback').addEventListener('click', () => { jukeOpen(false); jukeEl('tuneb').focus(); });
