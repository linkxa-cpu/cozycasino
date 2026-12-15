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

function musPlay(name) {
  if (!actx || !SONGS[name]) return;
  if (musNow === name) { musSync(); return; }
  musStopTimer();
  musNow = name; musStep = 0; musAt = actx.currentTime + .08;
  if (!musGain) { musGain = actx.createGain(); musGain.gain.value = 0; musGain.connect(actx.destination); }
  musSync();
  musTimer = setInterval(musPump, 60);
  musPump();
}
function musStopTimer() { if (musTimer) { clearInterval(musTimer); musTimer = null; } }
function musStop() { musStopTimer(); musNow = null; if (musGain) try { musGain.gain.setTargetAtTime(0, actx.currentTime, .3); } catch (e) {} }

function musSync() {
  if (!actx || !musGain) return;
  try { musGain.gain.setTargetAtTime(musVol(), actx.currentTime, .35); } catch (e) { /* ignore */ }
  if (musVol() <= 0) musStopTimer();
  else if (musNow && !musTimer) { musAt = actx.currentTime + .08; musTimer = setInterval(musPump, 60); }
}

// Which piece belongs to which screen. The board gets the moving one; every
// cabinet on the floor shares the quiet one, so walking between them is not a
// series of jolts.
function musForScreen(n) { return n === 'board' ? 'board' : 'floor'; }
