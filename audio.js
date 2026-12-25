"use strict";

/* ============================ audio ============================ */
let actx = null, muted = false;
// One shaped voice: attack, decay, optional pitch slide. Everything else is
// built by layering these, which is what turns single blips into a machine.
function voice(freq, dur, vol, opts) {
  if (muted || SFXV <= 0 || !actx) return;
  try {
    const o = actx.createOscillator(), g = actx.createGain();
    const now = actx.currentTime + ((opts && opts.at) || 0);
    o.type = (opts && opts.type) || 'triangle';
    o.frequency.setValueAtTime(freq, now);
    if (opts && opts.to) o.frequency.exponentialRampToValueAtTime(Math.max(20, opts.to), now + dur);
    const atk = Math.min((opts && opts.attack) || .004, dur * .5);
    g.gain.setValueAtTime(.0001, now);
    g.gain.exponentialRampToValueAtTime(Math.max(.0002, vol * SFXV), now + atk);
    g.gain.exponentialRampToValueAtTime(.0001, now + dur);
    o.connect(g); g.connect(actx.destination);
    o.start(now); o.stop(now + dur + .02);
  } catch (e) { /* audio refused */ }
}
// Things that knock, roll and thump are noise with a shape on it, not notes.
let hissBuf = null;
function hissNoise() {
  if (hissBuf) return hissBuf;
  const n = Math.floor(actx.sampleRate * 1.6); hissBuf = actx.createBuffer(1, n, actx.sampleRate);
  const d = hissBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return hissBuf;
}
function hiss(dur, vol, opts) {
  if (muted || SFXV <= 0 || !actx) return;
  try {
    const o = opts || {}, now = actx.currentTime + (o.at || 0), s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
    s.buffer = hissNoise(); s.loop = true; f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f || 1800, now); f.Q.value = o.q || 1.2;
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, now + dur);
    g.gain.setValueAtTime(.0001, now); g.gain.exponentialRampToValueAtTime(Math.max(.0002, vol * SFXV), now + Math.min(o.attack || .003, dur * .5)); g.gain.exponentialRampToValueAtTime(.0001, now + dur);
    s.connect(f); f.connect(g); g.connect(actx.destination); s.start(now, Math.random()); s.stop(now + dur + .02);
  } catch (e) { /* audio refused */ }
}
/* One sound that lasts as long as something is turning. rollSet() is called
   every frame with how loud and how bright; miss a few frames, because the page
   was hidden or the game stopped, and it fades out by itself. */
let roll = null;
function rollSet(vol, freq) {
  if (muted || SFXV <= 0 || !actx) return;
  try {
    const now = actx.currentTime;
    if (!roll) {
      roll = { s: actx.createBufferSource(), f: actx.createBiquadFilter(), g: actx.createGain() };
      roll.s.buffer = hissNoise(); roll.s.loop = true; roll.f.type = 'bandpass'; roll.f.Q.value = 2.4; roll.g.gain.value = .0001;
      roll.s.connect(roll.f); roll.f.connect(roll.g); roll.g.connect(actx.destination); roll.s.start();
    }
    roll.f.frequency.setTargetAtTime(freq, now, .05);
    roll.g.gain.cancelScheduledValues(now); roll.g.gain.setTargetAtTime(Math.max(.0001, vol * SFXV), now, .03); roll.g.gain.setTargetAtTime(.0001, now + .16, .05);
  } catch (e) { /* audio refused */ }
}
function rollStop() {
  if (!roll) return;
  const r = roll; roll = null;
  try { r.g.gain.cancelScheduledValues(actx.currentTime); r.g.gain.setTargetAtTime(.0001, actx.currentTime, .03); r.s.stop(actx.currentTime + .3); } catch (e) { /* already gone */ }
}
// a run of notes, for fanfares and coin falls
function arp(notes, step, dur, vol, opts) {
  notes.forEach((f, i) => voice(f, dur, vol, Object.assign({}, opts || {}, { at: i * step + ((opts && opts.at) || 0) })));
}
const SFX = {
  swap:    () => voice(430, .05, .05),
  refuse:  () => voice(190, .09, .045, { to: 120 }),
  // an ordinary clear, climbing with the cascade so a chain audibly builds
  clear:   n => { const f = 330 * Math.pow(1.19, Math.min(n, 10));
                  voice(f, .13, .055, { type: 'square', to: f * 1.5 });
                  voice(f * 2, .09, .022, { at: .01 }); },
  coins:   n => arp([900, 1180, 1420, 1700].slice(0, 2 + Math.min(n, 2)), .035, .07, .028, { type: 'square' }),
  scratch: () => { voice(1500, .1, .035, { type: 'sawtooth', to: 420 });
                   voice(760, .07, .025, { at: .03, type: 'sawtooth', to: 300 }); },
  uncover: () => arp([520, 780, 1040], .05, .12, .05),
  made:    k => { const base = k === 'bar1' ? 392 : k === 'bar2' ? 466 : 523;
                  arp([base, base * 1.26, base * 1.5], .055, .16, .06, { type: 'triangle' }); },
  seven:   () => { arp([523, 659, 784, 1047], .075, .3, .075);
                   voice(1568, .5, .05, { at: .3 }); },
  jackpot: () => { arp([523, 659, 784, 1047, 1319, 1568], .07, .35, .08);
                   arp([262, 330, 392], .07, .6, .05, { type: 'sawtooth' }); },
  tick:    () => voice(1150, .022, .018, { type: 'square' }),
  reelStop: c => { voice(300 - c * 12, .11, .07, { type: 'square', to: 150 });
                   voice(150, .09, .04, { at: .01, type: 'sine' }); },
  lastReel: () => voice(220, .5, .035, { type: 'sine', to: 440 }),
  level:   () => { arp([392, 523, 659, 784], .09, .34, .08);
                   voice(1047, .7, .055, { at: .36 }); },
  wear:    () => voice(240, .1, .05, { to: 150 }),
  // ---- bingo: the cage turns over, a ball knocks down the chute
  ball:    () => { for (const [at, v] of [[0, .05], [.05, .035], [.09, .045], [.15, .03]]) hiss(.03, v, { at, f: 2300 + at * 3000, q: 3 });
                   voice(620, .06, .07, { at: .22, type: 'sine', to: 430 }); hiss(.02, .05, { at: .22, f: 1500 }); voice(700, .04, .03, { at: .33, type: 'sine', to: 540 }); },
  // a rubber stamp: the thump, then the ink letting go
  stamp:   n => { for (let i = 0; i < Math.min(n || 1, 3); i++) { const at = .36 + i * .11; voice(170, .11, .11, { at, type: 'sine', to: 62 }); hiss(.05, .07, { at, type: 'lowpass', f: 1100, q: .6 }); hiss(.03, .018, { at: at + .09, f: 3600 }); } },
  // a line fills in cell by cell, and each one after it starts a step higher
  line:    n => { const b = 523 * Math.pow(1.122, Math.min(n || 0, 5)); arp([b, b * 1.125, b * 1.25, b * 1.5, b * 2], .085, .34, .065, { at: 0 }); voice(b * 3, .6, .03, { at: .42, type: 'sine' }); voice(b, .7, .035, { at: .42, type: 'sine' }); },
  // ---- the match board: a special going off, deeper and longer the more it takes
  blast:   n => { const k = Math.min(1, n / 50); voice(150 - 50 * k, .22 + .4 * k, .11 + .05 * k, { type: 'sine', to: 38 }); hiss(.2 + .45 * k, .06 + .05 * k, { type: 'lowpass', f: 1600, to: 180, q: .6 });
                  if (n >= 14) arp([523, 659, 784, 1047, 1319].slice(0, 3 + Math.round(2 * k)), .06, .26, .045, { at: .08 });
                  if (n >= 45) { arp([1047, 1319, 1568, 2093], .07, .5, .04, { at: .42 }); voice(262, .9, .05, { at: .4 }); } },
  // ---- roulette: clay on cloth, ivory on wood
  chip:    () => { voice(2350, .05, .03, { type: 'sine', to: 2100 }); voice(3400, .04, .018, { at: .004, type: 'sine' }); voice(2050, .06, .026, { at: .055, type: 'sine', to: 1900 }); hiss(.02, .03, { f: 3000 }); },
  knock:   v => { const k = v || 1; voice(1250, .045, .06 * k, { type: 'sine', to: 820 }); hiss(.022, .07 * k, { f: 2600, q: 1.6 }); },
  seat:    () => { voice(520, .1, .09, { type: 'sine', to: 300 }); hiss(.04, .06, { f: 1300 }); voice(780, .05, .03, { at: .07, type: 'sine', to: 600 }); }
};
// kept so older call sites still make a sound
function beep(freq, dur, vol) { voice(freq, dur, vol); }

function initAudio() {
  if (actx) return;
  try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; }
  musicSync();
}
