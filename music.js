"use strict";

/* ============================ music ============================ */
/* A small step sequencer on the same WebAudio context as the effects. It
   replaces three detuned oscillators that were doing duty as a soundtrack and
   were, accurately, described as a drone.

   Hand-rolled rather than vendored: ZzFXM would have meant composing in dense
   numeric arrays, and nothing here needs a renderer -- the pieces are a few
   bars of chiptune that read as music in the source. ZzFX itself was left
   alone too, because the effects already work and one of them is a favourite.

   The target player, per the research in the doc, plays for relaxation. So
   neither piece is busy: the floor is close to ambient and the board is a
   gentle loop that can run for an hour without nagging. */

const MUS_SEMI = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
function musHz(n) {
  if (!n) return 0;
  const m = /^([A-G]#?)(-?\d)$/.exec(n);
  if (!m) return 0;
  return 440 * Math.pow(2, (MUS_SEMI[m[1]] + (+m[2] - 4) * 12 - 9) / 12);
}

// '.' is a rest. Each entry is one sixteenth.
const _ = null;
const SONGS = {
  // The floor: a slow four-chord turn with a lot of air in it. Nothing here
  // asks for attention; it is meant to be the sound of a room, not a track.
  floor: {
    bpm: 62, steps: 32,
    ch: [
      { type: 'triangle', vol: .055, rel: 2.4, pat: [
        'A2', _,_,_,_,_,_,_, 'F2', _,_,_,_,_,_,_,
        'C3', _,_,_,_,_,_,_, 'E2', _,_,_,_,_,_,_ ] },
      { type: 'sine', vol: .040, rel: 1.8, pat: [
        'E3', _,_,_,_,_,_,_, 'C3', _,_,_,_,_,_,_,
        'G3', _,_,_,_,_,_,_, 'B2', _,_,_,_,_,_,_ ] },
      { type: 'sine', vol: .022, rel: 1.1, pat: [
        _,_,_,_, 'A4', _,_,_, _,_,_,_, _,_,_,_,
        _,_,_,_, 'E4', _,_,_, _,_,_,_, 'G4', _,_,_ ] }
    ]
  },
  // The board: the same chords, moving. A minor, F, C, G -- warm rather than
  // bright, and the lead sits low enough not to needle over a long session.
  board: {
    bpm: 102, steps: 32,
    ch: [
      { type: 'triangle', vol: .085, rel: .22, pat: [
        'A2', _, _, 'A2', _, _, 'E2', _,  'F2', _, _, 'F2', _, _, 'C3', _,
        'C3', _, _, 'C3', _, _, 'G2', _,  'G2', _, _, 'G2', _, _, 'B2', _ ] },
      { type: 'square', vol: .034, rel: .30, pat: [
        'E4', _, 'A4', _, 'C5', _, 'B4', _,  'A4', _, 'F4', _, 'A4', _, 'G4', _,
        'E4', _, 'G4', _, 'C5', _, 'E5', _,  'D5', _, 'B4', _, 'G4', _, 'D4', _ ] },
      { type: 'square', vol: .015, rel: .14, pat: [
        _, 'A3', _, 'C4', _, 'E4', _, 'C4',  _, 'F3', _, 'A3', _, 'C4', _, 'A3',
        _, 'G3', _, 'C4', _, 'E4', _, 'C4',  _, 'G3', _, 'B3', _, 'D4', _, 'B3' ] },
      { type: 'noise', vol: .016, rel: .05, pat: [
        _, _, 'x', _, _, _, 'x', _,  _, _, 'x', _, _, _, 'x', _,
        _, _, 'x', _, _, _, 'x', _,  _, _, 'x', _, _, _, 'x', 'x' ] }
    ]
  }
};

let musGain = null, musNow = null, musStep = 0, musAt = 0, musTimer = null, musBuf = null;

function musVol() { return (BANK.muted ? 0 : (BANK.mus || 0) / 100); }

function musNoiseBuf() {
  if (musBuf) return musBuf;
  const n = Math.floor(actx.sampleRate * .2);
  musBuf = actx.createBuffer(1, n, actx.sampleRate);
  const d = musBuf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  return musBuf;
}

function musHit(ch, note, at) {
  try {
    const g = actx.createGain();
    g.gain.setValueAtTime(.0001, at);
    g.gain.exponentialRampToValueAtTime(Math.max(.0002, ch.vol), at + .012);
    g.gain.exponentialRampToValueAtTime(.0001, at + ch.rel);
    g.connect(musGain);
    let src;
    if (ch.type === 'noise') {
      src = actx.createBufferSource(); src.buffer = musNoiseBuf();
      const f = actx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 5200;
      src.connect(f); f.connect(g);
    } else {
      src = actx.createOscillator();
      src.type = ch.type;
      src.frequency.setValueAtTime(musHz(note), at);
      src.connect(g);
    }
    src.start(at);
    src.stop(at + ch.rel + .05);
  } catch (e) { /* audio refused */ }
}

// Scheduled ahead of the clock rather than on a timer tick, so the beat does
// not wobble when the main thread is busy drawing a cascade.
function musPump() {
  if (!musNow || !actx) return;
  if (musNow === 'tunes') { if (tuneNow) tunePump(); return; }
  const song = SONGS[musNow];
  const spb = 60 / song.bpm / 4;                 // one sixteenth
  while (musAt < actx.currentTime + .35) {
    if (musAt > actx.currentTime - .05) {
      for (const ch of song.ch) {
        const n = ch.pat[musStep % ch.pat.length];
        if (n) musHit(ch, n, musAt);
      }
    }
    musStep = (musStep + 1) % song.steps;
    musAt += spb;
  }
}

/* ---------- the jukebox ---------- */
/* Seven small instruments. Each is a short list of overtones and the way it
   starts and dies away; low notes get a brighter list, because a phone's speaker
   cannot play a deep note but the ear will fill one in from its overtones. */
const TUNE_ON = {
  piano:   { h: [1, .42, .2, .11, .06, .03],      atk: .006, fade: 1.0 },
  pluck:   { h: [1, .55, .34, .2, .12, .08, .04], atk: .004, fade: .55 },
  soft:    { h: [1, .12, .05],                    atk: .03,  fade: 1.5 },
  box:     { h: [1, .06, .02, .22, 0, .07],       atk: .003, fade: .7 },
  strings: { h: [1, .5, .3, .16, .09, .05],       atk: .07,  fade: 0 },
  organ:   { h: [1, .6, .22, .34, 0, .1, 0, .1],  atk: .018, fade: 0 },
  band:    { h: [1, .7, .5, .28, .16, .08],       atk: .012, fade: 1.6 }
};
const TUNE_LOW = [.55, 1, .8, .5, .3, .18, .1];
const tuneHz = n => 440 * Math.pow(2, (n - 69) / 12);

// The packed text back into notes: when (beats), key, how long (beats), tune or backing.
function tuneRead(id) {
  const T = TUNES[id], bars = T.bars.split(' '), out = [];
  let at = 0;
  for (const run of T.order.split(',')) {
    const [a, b = a] = run.split('-').map(Number);
    for (let i = a; i <= b; i++, at += T.step) {
      const s = bars[i];
      for (let k = 0; k + 2 < s.length; k += 3) {
        const d = TUNE_CHARS.indexOf(s[k + 2]), L = TUNE_LENS.length;
        out.push({ t: (at + TUNE_CHARS.indexOf(s[k])) / 24, n: TUNE_CHARS.indexOf(s[k + 1]) + 21,
                   d: TUNE_LENS[d % L] / 24 + T.ring, lead: d >= L });
      }
    }
  }
  // a key held by the pedal is let go when the same key is struck again
  const next = {};
  for (let i = out.length - 1; i >= 0; i--) {
    const e = out[i];
    if (next[e.n] > e.t) e.d = Math.min(e.d, next[e.n] - e.t);
    next[e.n] = e.t;
  }
  return out;
}

const tuneWaves = {};
function tuneWave(ctx, on, low) {
  const key = low ? 'low' : on;
  if (tuneWaves[key] && tuneWaves[key].ctx === ctx) return tuneWaves[key].w;
  const h = low ? TUNE_LOW : TUNE_ON[on].h;
  const w = ctx.createPeriodicWave(new Float32Array(h.length + 1), new Float32Array([0].concat(h)));
  tuneWaves[key] = { ctx, w };
  return w;
}

function tuneHit(ctx, bus, T, e, at) {
  const I = TUNE_ON[T.on], o = ctx.createOscillator(), g = ctx.createGain();
  const end = at + Math.max(.09, e.d * 60 / tuneBpm(T));
  const vol = T.vol * (e.lead ? 1 : e.n < 50 ? .72 : .48);
  o.setPeriodicWave(tuneWave(ctx, T.on, e.n < 50));
  o.frequency.setValueAtTime(tuneHz(e.n), at);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol, at + I.atk);
  if (I.fade) g.gain.setTargetAtTime(0, at + I.atk, I.fade * Math.min(1.7, Math.max(.35, Math.pow(2, (60 - e.n) / 24))));
  g.gain.setTargetAtTime(0, Math.max(at + I.atk, end), .06);
  o.connect(g); g.connect(bus);
  o.start(at); o.stop(end + .4);
}
function tuneBusNew(ctx, to) {
  const b = ctx.createGain(), f = ctx.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = BANK.brisk ? 3200 : 2100; f.Q.value = .3;
  b.connect(f); f.connect(to);
  return b;
}

let tuneNow = null, tuneList = [], tuneEv = [], tuneI = 0, tuneT0 = 0, tuneBus = null;

// Every song belongs to a look, and comes with it: bought, given away or being
// tried on, if you may wear the look you may play the song, with any look.
// the looks a song comes with: one, or a whole shelf of them (the states share theirs)
const tuneSets = id => { const T = TUNES[id], g = T.shelf && LOOK_GROUPS.find(l => l[0] === T.shelf); return g ? g[1] : [T.set]; };
const tuneOf = set => Object.keys(TUNES).filter(id => tuneSets(id).indexOf(set) >= 0);
const tuneMine = id => Object.prototype.hasOwnProperty.call(TUNES, id) && tuneSets(id).some(s => canWear('symbols', s));
// What the player asked for, as a list of songs. null means the piece written
// for this game.
function tuneChoice(want) {
  if (want === 'look') { const l = tuneOf(theme.symbols); return l.length ? l : null; }
  if (want === 'mine') return Object.keys(TUNES).filter(tuneMine);
  return tuneMine(want) ? [want] : null;
}
const tuneOk = want => ['cozy', 'lively', 'look', 'mine'].indexOf(want) >= 0 || Object.keys(TUNES).indexOf(want) >= 0;
// Gentle is every song at about two thirds of its marked speed, on softer
// instruments: the same music, for a room rather than a stage.
const tuneBpm = T => T.bpm * (BANK.brisk ? 1 : .68);
let tuneTaste = null;      // a song from a look not owned yet, played for a moment

function tuneStop() {
  if (tuneBus) {
    const b = tuneBus; tuneBus = null;
    try { b.gain.setTargetAtTime(0, actx.currentTime, .08); setTimeout(() => b.disconnect(), 700); } catch (e) { /* ignore */ }
  }
  tuneNow = null;
}
function tuneStart(id, wait) {
  tuneStop();
  tuneNow = id; tuneEv = tuneRead(id); tuneI = 0;
  tuneBus = tuneBusNew(actx, musGain);
  tuneT0 = actx.currentTime + wait - tuneEv[0].t * 60 / tuneBpm(TUNES[id]);
  if (typeof tuneShow === 'function') tuneShow();
}
function tunePump() {
  if (tuneTaste && actx.currentTime > tuneTaste.till) { tuneTaste = null; tuneStop(); musNow = null; musicSync(); if (typeof tuneShow === 'function') tuneShow(); return; }
  const T = TUNES[tuneNow], spb = 60 / tuneBpm(T);
  if (tuneI >= tuneEv.length) {                 // over: a breath, then the next one
    const last = tuneEv[tuneEv.length - 1];
    if (actx.currentTime < tuneT0 + (last.t + last.d) * spb + 1.6) return;
    tuneStart(tuneList[(tuneList.indexOf(tuneNow) + 1) % tuneList.length], .1);
    return;
  }
  // if the page was asleep, pick up where it stopped rather than skipping ahead
  const late = actx.currentTime - (tuneT0 + tuneEv[tuneI].t * spb);
  if (late > .06) tuneT0 += late + .03;
  while (tuneI < tuneEv.length && tuneT0 + tuneEv[tuneI].t * spb < actx.currentTime + .45) {
    const e = tuneEv[tuneI++];
    try { tuneHit(actx, tuneBus, T, e, tuneT0 + e.t * spb); } catch (err) { /* audio refused */ }
  }
}
function tuneTry(id) {
  if (!actx) return;
  musStopTimer(); musGainNew();
  tuneList = [id]; musNow = 'tunes';
  tuneTaste = { id, till: actx.currentTime + 22 };
  tuneStart(id, .1); musSync();
}
function musTunes(list) {
  if (!actx || !list || !list.length) return;
  if (tuneTaste) { musSync(); return; }
  tuneList = list;
  if (tuneNow && list.indexOf(tuneNow) >= 0) { musSync(); return; }   // already on one of them
  musStopTimer();
  musNow = 'tunes';
  musGainNew();
  tuneStart(list[BANK.song === 'mine' ? Math.random() * list.length | 0 : 0], .15);
  musSync();
}

function musGainNew() {
  if (!musGain) { musGain = actx.createGain(); musGain.gain.value = 0; musGain.connect(actx.destination); }
}

function musPlay(name) {
  if (!actx || !SONGS[name]) return;
  if (tuneTaste) { musSync(); return; }
  if (musNow === name) { musSync(); return; }
  musStopTimer(); tuneStop();
  musNow = name; musStep = 0; musAt = actx.currentTime + .08;
  musGainNew();
  musSync();
  if (!musTimer) musTimer = setInterval(musPump, 60);
  musPump();
}
function musStopTimer() { if (musTimer) { clearInterval(musTimer); musTimer = null; } }
function musStop() { musStopTimer(); tuneStop(); musNow = null; if (musGain) try { musGain.gain.setTargetAtTime(0, actx.currentTime, .3); } catch (e) {} }

function musSync() {
  if (!actx || !musGain) return;
  try { musGain.gain.setTargetAtTime(musVol(), actx.currentTime, .35); } catch (e) { /* ignore */ }
  if (musVol() <= 0) musStopTimer();
  else if (musNow && !musTimer) { musAt = actx.currentTime + .08; musTimer = setInterval(musPump, 60); }
}

// The calm piece plays in every room, the board included: the moving one is
// there for anyone who picks it in the jukebox, and never by surprise.
function musOwn(want) { return want === 'lively' ? 'board' : 'floor'; }
