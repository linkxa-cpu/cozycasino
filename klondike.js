"use strict";

/* ============================ klondike, the rules ============================
   No screen and no money. A card is rank * 4 + suit, ace 0 to king 12. Suits 0
   and 1 are red, 2 and 3 are black, which is hearts, diamonds, clubs, spades in
   Card Room; the other sets borrow the colours.

   A state is { t: seven columns, dn: how many of each are face down, f: how
   many of each suit are up, st: the stock (last is next), wa: the waste }.
   A move is { f, n, t }: places 0-6 are columns, 7 the waste, 8-11 the suits,
   and f 12 is a turn of the stock. */
const klRed = c => (c & 3) < 2, klR = c => c >> 2;
const klCopy = s => ({ t: s.t.map(a => a.slice()), dn: s.dn.slice(), f: s.f.slice(), st: s.st.slice(), wa: s.wa.slice() });
const klKey = s => s.t.map(a => a.join()).join('/') + '|' + s.dn.join() + '|' + s.st.join() + '|' + s.wa.join();
const klUp = s => s.f[0] + s.f[1] + s.f[2] + s.f[3];
const klOpen = s => s.dn.every(n => !n);         // nothing left face down: it plays itself out

function klShuffle() {
  const d = [];
  for (let i = 0; i < 52; i++) d.push(i);
  for (let i = 51; i > 0; i--) { const j = rnd(i + 1), t = d[i]; d[i] = d[j]; d[j] = t; }
  const s = { t: [], dn: [], f: [0, 0, 0, 0], st: [], wa: [] };
  for (let c = 0; c < 7; c++) { s.t.push(d.splice(0, c + 1)); s.dn.push(c); }
  s.st = d;
  return s;
}
function klCards(s, from, n) {
  if (from < 7) return s.t[from].slice(-n);
  if (from === 7) return s.wa.slice(-1);
  return s.f[from - 8] ? [(s.f[from - 8] - 1) * 4 + from - 8] : [];
}
function klLegal(s, m) {
  if (m.f === 12) return s.st.length + s.wa.length > 0;
  if (m.f === m.t) return false;
  if (m.f < 7 ? (m.n < 1 || m.n > s.t[m.f].length - s.dn[m.f]) : m.n !== 1) return false;
  const c = klCards(s, m.f, m.n)[0];
  if (c === undefined) return false;
  if (m.t >= 8) return m.n === 1 && m.f < 8 && (c & 3) === m.t - 8 && s.f[m.t - 8] === klR(c);
  const col = s.t[m.t];
  if (!col.length) return klR(c) === 12;
  const top = col[col.length - 1];
  return klRed(top) !== klRed(c) && klR(top) === klR(c) + 1;
}
function klApply(s, m) {
  if (m.f === 12) {
    if (s.st.length) s.wa.push(s.st.pop()); else { s.st = s.wa.reverse(); s.wa = []; }
    return;
  }
  const c = klCards(s, m.f, m.n);
  if (m.f < 7) {
    s.t[m.f].length -= m.n;
    if (s.dn[m.f] && s.dn[m.f] === s.t[m.f].length) s.dn[m.f]--;     // turn the next one up
  } else if (m.f === 7) s.wa.pop(); else s.f[m.f - 8]--;
  if (m.t >= 8) s.f[m.t - 8]++; else for (const x of c) s.t[m.t].push(x);
}

/* One sensible move, with some chance in it. Used for playing a deal out many
   ways: a line that reaches fifty-two up is proof that the deal can be won. */
function klPick(s, idle) {
  const opts = [], add = (w, f, n, t) => opts.push({ w: w * (.5 + Math.random()), m: { f, n, t } });
  const toF = (c, f) => {
    const r = klR(c), k = c & 3;
    if (s.f[k] !== r) return;
    const o = klRed(c) ? [2, 3] : [0, 1];
    add(r < 2 || Math.min(s.f[o[0]], s.f[o[1]]) >= r - 1 ? 1000 : 9, f, 1, 8 + k);
  };
  let king = s.wa.length && klR(s.wa[s.wa.length - 1]) === 12;
  for (let i = 0; i < 7; i++) if (s.dn[i] && klR(s.t[i][s.dn[i]]) === 12) king = true;
  for (let i = 0; i < 7; i++) {
    const col = s.t[i], n = col.length - s.dn[i];
    if (!col.length) continue;
    toF(col[col.length - 1], i);
    for (let j = 0; j < 7; j++) {
      if (klLegal(s, { f: i, n: n, t: j })) {
        if (s.dn[i]) add(30 + s.dn[i] * 2, i, n, j);
        else if (s.t[j].length && king) add(12, i, n, j);
      }
      // part of a run, when it frees a card that can go straight up
      for (let k = 1; k < n; k++) {
        const under = col[col.length - k - 1];
        if (s.f[under & 3] === klR(under) && klLegal(s, { f: i, n: k, t: j })) add(8, i, k, j);
      }
    }
  }
  if (s.wa.length) {
    toF(s.wa[s.wa.length - 1], 7);
    for (let j = 0; j < 7; j++) if (klLegal(s, { f: 7, n: 1, t: j })) add(14, 7, 1, j);
  }
  if (s.st.length + s.wa.length && idle <= s.st.length + s.wa.length) add(6, 12, 0, 12);
  let best = null;
  for (const o of opts) if (!best || o.w > best.w) best = o;
  return best && best.m;
}
/* Play it out up to `tries` times. A winning line comes back as its moves. */
function klSolve(s0, tries) {
  for (let k = 0; k < tries; k++) {
    const s = klCopy(s0), line = [];
    let idle = 0;
    while (klUp(s) < 52 && line.length < 600) {
      const m = klPick(s, idle);
      if (!m) break;
      idle = m.f === 12 ? idle + 1 : 0;
      klApply(s, m); line.push(m);
    }
    if (klUp(s) === 52) return line;
  }
  return null;
}
// Shuffled fairly, and dealt only once it has been won here first.
function klDeal() {
  for (;;) { const s = klShuffle(); if (klSolve(s, 12)) return s; }
}
