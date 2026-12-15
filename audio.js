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
// a run of notes, for fanfares and coin falls
function arp(notes, step, dur, vol, opts) {
  notes.forEach((f, i) => voice(f, dur, vol, Object.assign({ at: i * step }, opts || {})));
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
  wear:    () => voice(240, .1, .05, { to: 150 })
};
// kept so older call sites still make a sound
function beep(freq, dur, vol) { voice(freq, dur, vol); }

function initAudio() {
  if (actx) return;
  try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; }
  musicSync();
}
