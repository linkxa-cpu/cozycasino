/* ======================= Lucky Number: the daily draw =======================
   One number a day, free, and the SAME number for everyone, because the draw
   is seeded from the date. That is the whole social feature and it costs no
   infrastructure at all -- no server, no account, no network call. J and her
   aunt see the same draw because they are on the same day.

   WHAT THIS DELIBERATELY IS NOT. A daily reward is the commonest retention
   hook in free-to-play, and the coercive part is never the reward -- it is the
   STREAK: an escalating bonus you forfeit by missing a day, which turns a
   pleasure into an obligation and makes not playing cost something. So there
   is no streak here, nothing expires, missing a fortnight costs nothing, and
   extra draws cannot be bought with money at any price. A reason to come back
   tomorrow is fine. A penalty for not coming back is the thing this whole game
   exists to avoid, and the difference between them is one design decision.

   The prize is a CHIP, not cash, which keeps it out of the money economy
   entirely: the draw feeds the collection --
   the thing the research section says actually brings this player back -- and
   cannot be farmed, because tomorrow is the earliest it happens again. */

let lucky = null;              // { day, pick, drawn, won, hit }

const LUCKY_KEY = () => SAVE_KEY + '.lucky';

// the day, in the player's own timezone: the draw turns over at their midnight
function luckyDay(d) {
  d = d || new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') +
         '-' + String(d.getDate()).padStart(2, '0');
}

// FNV-1a over the date string. Deterministic everywhere, so two people on the
// same day draw the same number without having to talk to a server about it.
function luckyHash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function luckyDrawn(day) { return 1 + luckyHash('cozy-casino/' + day) % CFG.LUCKY_HIGH; }

function luckyLoad() {
  try {
    const o = JSON.parse(localStorage.getItem(LUCKY_KEY()) || 'null');
    lucky = (o && o.day === luckyDay()) ? o : null;   // yesterday's draw is simply over
  } catch (e) { lucky = null; }
}
function luckySave() {
  try { localStorage.setItem(LUCKY_KEY(), JSON.stringify(lucky)); } catch (e) {}
}

// The tile on the floor says whether today's go is still there.
function luckyTag() {
  const e = document.getElementById('lktag'); if (!e) return;
  luckyLoad();
  const done = luckyPlayed();
  e.textContent = done ? 'PLAYED' : 'FREE';
  e.classList.toggle('done', done);
}
function luckyPlayed() { return !!(lucky && lucky.day === luckyDay()); }

function luckyPick(n) {
  initAudio();
  if (luckyPlayed()) return;
  const day = luckyDay(), drawn = luckyDrawn(day);
  const gap = Math.abs(drawn - n);
  // The prize used to be a chip. Chips are gone, so it is the cash a chip
  // was worth -- the same money, one step fewer.
  const hit = gap === 0;
  const won = hit ? CFG.LUCKY_HIT : (gap === 1 ? CFG.LUCKY_NEAR : 0);
  lucky = { day: day, pick: n, drawn: drawn, won: won, hit: hit };
  if (hit) { bankEarn(won); SFX.jackpot && SFX.jackpot(); }
  else if (won) { bankEarn(won); SFX.coins && SFX.coins(1); }
  else { SFX.thud && SFX.thud(); }
  luckySave(); syncBar(); luckyRender();
}

function luckyRender() {
  const grid = document.getElementById('lkgrid');
  if (!grid) return;
  const played = luckyPlayed();
  const drawn = played ? lucky.drawn : null;
  if (grid.childElementCount !== CFG.LUCKY_HIGH) {
    grid.innerHTML = '';
    for (let n = 1; n <= CFG.LUCKY_HIGH; n++) {
      const b = document.createElement('button');
      b.className = 'lkn'; b.textContent = n; b.dataset.n = n;
      b.setAttribute('aria-label', 'Pick number ' + n);
      b.addEventListener('click', () => luckyPick(n));
      grid.appendChild(b);
    }
  }
  for (const b of grid.children) {
    const n = +b.dataset.n;
    b.disabled = played;
    b.classList.toggle('drawn', played && n === drawn);
    b.classList.toggle('mine', played && n === lucky.pick);
    b.classList.toggle('paid', played && n === lucky.pick && !!lucky.won);
  }
  const h = document.getElementById('lknet'), d = document.getElementById('lkdet');
  if (!played) {
    h.textContent = 'Pick a number.'; h.className = '';
    d.textContent = 'One draw a day, free, and the same number for everyone — whoever you know ' +
      'playing today is looking at the same draw you are.';
  } else if (lucky.hit) {
    h.textContent = 'You got it. Today was ' + drawn + '.'; h.className = 'up';
    d.textContent = '$' + lucky.won.toLocaleString() + ', straight to the wallet.';
  } else if (lucky.won) {
    h.textContent = 'One away. Today was ' + drawn + '.'; h.className = '';
    d.textContent = '$' + lucky.won.toLocaleString() + ' for landing next to it.';
  } else {
    h.textContent = 'Today was ' + drawn + '.'; h.className = '';
    d.textContent = 'Not this time. Nothing is lost by missing a day and nothing builds up by ' +
      'playing every one — come back tomorrow or next week, it is the same draw either way.';
  }
  document.getElementById('lkwhen').textContent = played
    ? 'That is today’s draw. The next one is tomorrow.'
    : 'Today is ' + luckyDay() + '.';
}

function luckyBuildPanel() {
  const p = document.getElementById('lkrtp');
  if (!p) return;
  const hi = CFG.LUCKY_HIGH;
  p.textContent = 'One number in ' + hi + '. Guess it and you get $' +
    CFG.LUCKY_HIT.toLocaleString() + ' — about once every ' + hi + ' days. Land either side of it ' +
    'and you get $' + CFG.LUCKY_NEAR.toLocaleString() + ', about one day in ' + Math.round(hi / 2) + '. ' +
    'Everything else pays nothing, which is most days.';
  document.getElementById('lkfair').textContent =
    'This cabinet is free and always will be, and there is no way to buy another go at it. ' +
    'There is also no streak: nothing expires, nothing builds up, and missing a month costs you ' +
    'nothing at all. A daily reward you lose by not turning up is the oldest hook in free-to-play ' +
    'games, and it is the one thing this draw is built not to be. The number is worked out from ' +
    'today’s date, so everyone playing today sees the same one — that is the whole point of it.';
}
