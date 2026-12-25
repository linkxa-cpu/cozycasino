"use strict";

/* ============================ matching ============================ */
// Returns clusters of matched cells. allowCovered decides whether a hidden
// piece may take part. Specials never match; they are triggered by a swap.
function detectClusters(countCovered, pv) {
  // Match key: symbols match by symbol. Every special returns null, so none of
  // them ever matches -- BARs stack by swap, and 7s fire by swap.
  const keyOf = i => {
    const p = board[i];
    if (!p) return null;
    if (p.kind === 'sym') return 's' + p.sym;
    return null;
  };
  const ok = i => keyOf(i) !== null && (countCovered || covers[i] === 0);
  const runs = [];

  for (let r = 0; r < ROWS; r++) {
    let c = 0;
    while (c < COLS) {
      const i0 = idx(c, r);
      if (!ok(i0)) { c++; continue; }
      const s = keyOf(i0);
      let c2 = c + 1;
      while (c2 < COLS) { const j = idx(c2, r); if (ok(j) && keyOf(j) === s) c2++; else break; }
      if (c2 - c >= 3) {
        const cells = [];
        for (let k = c; k < c2; k++) cells.push(idx(k, r));
        runs.push({ axis: 'h', cells, key: s, line: r, from: c, to: c2 - 1 });
      }
      c = c2;
    }
  }
  for (let c = 0; c < COLS; c++) {
    let r = 0;
    while (r < ROWS) {
      const i0 = idx(c, r);
      if (!ok(i0)) { r++; continue; }
      const s = keyOf(i0);
      let r2 = r + 1;
      while (r2 < ROWS) { const j = idx(c, r2); if (ok(j) && keyOf(j) === s) r2++; else break; }
      if (r2 - r >= 3) {
        const cells = [];
        for (let k = r; k < r2; k++) cells.push(idx(c, k));
        runs.push({ axis: 'v', cells, key: s, line: c, from: r, to: r2 - 1 });
      }
      r = r2;
    }
  }
  if (!runs.length) return [];

  /* Two runs group when they SHARE a cell -- a crossing -- and, since the
     block rung was added, also when they lie side by side. Deliberately only
     for runs of exactly three: a 2x3 block is two threes and used to come out
     as two separate nothing-matches, which told the player a six-cell shape
     they built on purpose was worth less than a five-cell L. Restricting it to
     threes means a 2x4 block is still two Single BARs and nothing else on the
     ladder moves. */
  function sideBySide(a, b) {
    if (a.axis !== b.axis || a.key !== b.key) return false;
    if (a.cells.length !== 3 || b.cells.length !== 3) return false;
    if (Math.abs(a.line - b.line) !== 1) return false;
    return Math.min(a.to, b.to) - Math.max(a.from, b.from) + 1 >= 2;   // a 2x2 of overlap
  }
  // does a set of cells cover a 2x2 square?
  function covers2x2(set) {
    for (const i of set) {
      const c = colOf(i), r = rowOf(i);
      if (c + 1 >= COLS || r + 1 >= ROWS) continue;
      if (set.has(idx(c + 1, r)) && set.has(idx(c, r + 1)) && set.has(idx(c + 1, r + 1))) return true;
    }
    return false;
  }

  // Group runs that SHARE a cell -- a crossing. That is the only thing grouping
  // does, and it has to stay that way: side-by-side joining used to happen in
  // this same pass, where it also swept up runs that were already part of a
  // cross. An L plus a parallel three came out as one seven-cell group and so
  // spawned a Triple BAR, where it should be a Double plus an ordinary clear.
  // The block rung is a SECOND pass below, over the groups the ladder left
  // empty-handed, which is what "only where the ladder spawned nothing" meant.
  const seen = new Array(runs.length).fill(false);
  const groups = [];
  for (let a = 0; a < runs.length; a++) {
    if (seen[a]) continue;
    const group = [a]; seen[a] = true;
    const cellSet = new Set(runs[a].cells);
    let grew = true;
    while (grew) {
      grew = false;
      for (let b = 0; b < runs.length; b++) {
        if (seen[b]) continue;
        if (runs[b].cells.some(x => cellSet.has(x))) {
          seen[b] = true; group.push(b);
          runs[b].cells.forEach(x => cellSet.add(x));
          grew = true;
        }
      }
    }
    groups.push(group);
  }

  /* The block pass. A group of exactly one three-long run is what the ladder
     has no answer for -- two of them lying side by side are the 2x3 block a
     player built on purpose. Nothing with a crossing in it is eligible, so a
     group of two or more runs is left alone. covers2x2 below is still the
     authority on whether the merged shape really contains a block, so a
     staggered pair counts only when it actually encloses one. */
  const loneThree = g => g.length === 1 && runs[g[0]].cells.length === 3;
  for (let a = 0; a < groups.length; a++) {
    if (!loneThree(groups[a])) continue;
    for (let b = a + 1; b < groups.length; b++) {
      if (!loneThree(groups[b])) continue;
      if (!sideBySide(runs[groups[a][0]], runs[groups[b][0]])) continue;
      groups[a] = groups[a].concat(groups[b]);
      groups.splice(b, 1);
      b = a;                       // the pair may extend into a 3x3
    }
  }

  const out = [];
  for (const group of groups) {
    const cellSet = new Set();
    group.forEach(g => runs[g].cells.forEach(x => cellSet.add(x)));
    const hasH = group.some(g => runs[g].axis === 'h');
    const hasV = group.some(g => runs[g].axis === 'v');
    const cells = [...cellSet];
    const n = cells.length;

    const key = runs[group[0]].key;
    let maxH = 0, maxV = 0;
    for (const g of group) {
      const L = runs[g].cells.length;
      if (runs[g].axis === 'h') { if (L > maxH) maxH = L; }
      else if (L > maxV) maxV = L;
    }
    let kind = null;
    if (hasH && hasV) {
      // a 777 is a long run crossing a long run, not merely a big cell count
      if (maxH >= 5 && maxV >= 5) kind = 'triple7';
      else if (n >= 7) kind = 'bar3';
      else kind = 'bar2';                       // 5 or 6 cells
    } else {
      const L = maxH > maxV ? maxH : maxV;
      if (L >= COLS) kind = 'triple7';          // a whole row or column
      else if (L >= 5) kind = 'seven';
      else if (L === 4) kind = 'bar1';
    }
    // The block rung. Only where the ladder spawned nothing at all, so no
    // existing shape is taken away and the bomb fills a hole rather than
    // competing for one.
    if (kind === null && covers2x2(cellSet)) kind = 'bomb';

    // where the new piece lands
    let spawn;
    if (hasH && hasV) {
      const hCells = new Set(), vCells = new Set();
      group.forEach(g => runs[g].cells.forEach(x => (runs[g].axis === 'h' ? hCells : vCells).add(x)));
      const cross = cells.filter(x => hCells.has(x) && vCells.has(x));
      const near = (a, b) => Math.abs(colOf(a) - colOf(b)) + Math.abs(rowOf(a) - rowOf(b));
      if (pv !== null && cross.indexOf(pv) >= 0) spawn = pv;
      else if (pv !== null && cross.length) spawn = cross.reduce((bst, x) => near(x, pv) < near(bst, pv) ? x : bst);
      else spawn = cross[0];
    }
    if (spawn === undefined) spawn = (pv !== null && cellSet.has(pv)) ? pv : cells[(n / 2) | 0];

    out.push({ cells, kind, spawn, key });
  }
  return out;
}

// A Single may take one step, and only a step that lands it orthogonally
// beside a BAR it can stack with. Any other direction is refused. Both cells
// are excluded from the search so this reads the same before and after the
// swap, since the two only exchange contents.
function barSlideCompletes(kind, from, to) {
  const sv = barStripes(kind);
  if (sv !== 1) return false;          // only a Single ever slides
  const tc = colOf(to), tr = rowOf(to);
  for (let i = 0; i < NCELL; i++) {
    if (i === from || i === to || covers[i] > 0 || !board[i]) continue;
    const s2 = barStripes(board[i].kind);
    if (!s2 || s2 + 1 > 4) continue;
    const pc = colOf(i), pr = rowOf(i);
    // What matters is where the Single LANDS, not where it starts: the step has
    // to put the two orthogonally together. That is the whole limit. Requiring
    // the partner to already be beside the origin was too tight -- it refused
    // the commonest BAR play of all, two BARs in a line with one gap between
    // them, because the partner sits two cells from the origin.
    if (Math.abs(pc - tc) + Math.abs(pr - tr) === 1) return true;
  }
  return false;
}

function refuseCover(i) {
  nudge = { i, t0: performance.now() };
  SFX.refuse();
  say('That cell is covered. Match into it from a neighbour.');
}

function nudgeDX(i) {
  if (!nudge || nudge.i !== i) return 0;
  const e = performance.now() - nudge.t0;
  if (e > CFG.NUDGE_MS) return 0;
  const k = e / CFG.NUDGE_MS;
  return Math.sin(k * Math.PI * 3) * 5 * (1 - k);
}

// Covered cells a given swap would match through, so the hint can lift the
// panel on exactly the ones the player needs to read.
function coveredCellsInMatch(a, b) {
  const t = board[a]; board[a] = board[b]; board[b] = t;
  const out = [];
  for (const cl of detectClusters(true, null)) for (const i of cl.cells) if (covers[i] > 0) out.push(i);
  const t2 = board[a]; board[a] = board[b]; board[b] = t2;
  return out;
}

// THE one definition of a legal swap. tryMove and findMoves both call it, so
// the rules the player plays by and the rules the solver reasons about cannot
// drift apart. They differ in exactly one respect, passed in: a real player
// swap may complete a match through a cover, while the solver must not count
// those, or the hint would point at hidden pieces.
function swapLegal(a, b, allowCovered) {
  const pa = board[a], pb = board[b];
  if (!pa || !pb) return false;
  // a Single BAR does nothing on its own: it neither detonates nor matches
  const detonates = k => k !== 'sym' && k !== 'bar1';
  const sa = barStripes(pa.kind), sb = barStripes(pb.kind);
  const stacks = sa > 0 && sb > 0 && (sa === 1 || sb === 1) && sa + sb <= 4;
  if (detonates(pa.kind) || detonates(pb.kind) || stacks) return true;
  // a Single can be walked, but only in a direction that closes on a partner
  if (barSlideCompletes(pa.kind, a, b)) return true;
  if (barSlideCompletes(pb.kind, b, a)) return true;
  const t = board[a]; board[a] = board[b]; board[b] = t;
  const hit = detectClusters(allowCovered, null).length > 0;
  const t2 = board[a]; board[a] = board[b]; board[b] = t2;
  return hit;
}

// Every swap the player could make. Covered cells are skipped on purpose, so
// the hint never points at a match running through one.
function findMoves(collectAll, seeCovered) {
  const found = [];
  for (let i = 0; i < NCELL; i++) {
    if (covers[i] > 0 || !board[i]) continue;
    const c = colOf(i), r = rowOf(i);
    for (const [dc, dr] of [[1, 0], [0, 1]]) {
      const c2 = c + dc, r2 = r + dr;
      if (c2 >= COLS || r2 >= ROWS) continue;
      const j = idx(c2, r2);
      if (covers[j] > 0 || !board[j]) continue;
      if (!swapLegal(i, j, !!seeCovered)) continue;
      if (!collectAll) return [[i, j]];
      found.push([i, j]);
    }
  }
  return found;
}
const hasVisibleMove = () => findMoves(false, false).length > 0;   // the run ends on what the player can see

/* ============================ board setup ============================ */
function fillFresh() {
  for (let i = 0; i < NCELL; i++) board[i] = newSym();
}
function scramble() {
  const pieces = board.filter(Boolean);
  for (let i = pieces.length - 1; i > 0; i--) { const j = (dayGame ? dayAny : rnd)(i + 1); const t = pieces[i]; pieces[i] = pieces[j]; pieces[j] = t; }
  for (let i = 0; i < NCELL; i++) board[i] = pieces[i];
}
function settleLegal(builder) {
  for (let tries = 0; tries < 400; tries++) {
    builder();
    if (detectClusters(true, null).length === 0 && hasVisibleMove()) return true;
  }
  // last resort: clear any match by hand
  builder();
  let guard = 0;
  while (detectClusters(true, null).length && guard++ < 200) {
    for (const cl of detectClusters(true, null)) for (const i of cl.cells) board[i] = newSym();
  }
  return hasVisibleMove();
}
function addCovers(n) {
  const free = [];
  for (let i = 0; i < NCELL; i++) if (covers[i] === 0) free.push(i);
  let placed = 0;
  for (let k = 0; k < n && free.length; k++) {
    if (coverCount() >= CFG.COVER_CAP) break;
    const pick = rnd(free.length);
    covers[free[pick]] = upCoverLayers();
    free.splice(pick, 1);
    placed++; counts.covers++;
  }
  return placed;
}
const coverCount = () => covers.reduce((a, b) => a + (b > 0 ? 1 : 0), 0);

function newRun() {
  // The loadout is fixed FIRST, before anything reads a rule through it, and
  // does not move again until the next run: changing the picker mid-run must
  // not reach a run already in flight.
  loadout = (BANK.loadout || []).filter(id => (BANK.owned || []).indexOf(id) >= 0)
                                .slice(0, CFG.LOADOUT_MAX);
  stuck = false;
  board = new Array(NCELL).fill(null);
  covers = new Array(NCELL).fill(0);
  score = 0; level = 1; levelFloor = 0; levelReq = levelReqFor(1);
  refillAbilities(); pocket = null;
  if (typeof syncAbilities === 'function') { armed = null; syncAbilities(); }
  pot = 0; rescues = 0;
  cascade = 0; sel = null; pivot = null; spin = null; gameOver = false;
  floaters = [];
  clearList = []; swapA = swapB = null; hint = null;
  for (const k in counts) counts[k] = 0;
  settleLegal(fillFresh);
  addCovers(upCoversStart());
  if (hasUp('opener')) {
    const free = [];
    for (let i = 0; i < NCELL; i++) if (!covers[i]) free.push(i);
    if (free.length) { board[free[rnd(free.length)]] = newSpec('seven'); counts.seven++; }
  }
  setPhase('idle');
  say('Match three or more. Four in a line makes a BAR, a 2 by 3 block a bomb.');
  document.getElementById('over').classList.remove('on');
  syncHud();
}

/* ============================ phases ============================ */
// The run is written out whenever it comes to rest, which is the only moment its
// state is meaningful. Nothing is lost by closing the tab.
function setPhase(p) { phase = p; if (p === 'idle' || p === 'over') runSnap(); }
function say(t) { msgText = t; document.getElementById('msg').textContent = t; }

function tryMove(a, b, force) {
  if (phase !== 'idle' || gameOver) return;
  const legal = swapLegal(a, b, true);
  if (dayGame && !daySwap(a, b, legal)) return;

  hint = null;
  // `force` is the Nudge: the swap sticks even with no match behind it, which
  // is the whole point of it. Everything after this is the ordinary path, so a
  // nudge that happens to line something up resolves exactly like a real move.
  swapA = a; swapB = b; swapT = 0; swapRevert = !legal && !force;
  cascade = 0; pivot = b; sel = null;
  setPhase('swap');
  if (swapRevert) SFX.refuse(); else SFX.swap();
}

function afterSwap() {
  const t = board[swapA]; board[swapA] = board[swapB]; board[swapB] = t;
  const pa = board[swapA], pb = board[swapB];

  // Three 7s in a line is the biggest thing that happens on this board, and
  // the ordinary 7 rule was stealing it. Swapping a 7 into place to COMPLETE a
  // line fired that one 7 as a spin and left the other two standing, so the
  // super power could only ever go off when a cascade happened to finish the
  // line by itself -- sevenLine() was consulted in endChain() and nowhere
  // else, which a swap never reaches. Checked here and first, for exactly the
  // reason the Double cross is checked before stacking: whatever the player
  // deliberately built has to be read before the generic rule gets to it.
  const line7 = sevenLine();
  if (line7) { fireSevenRow(line7); return; }

  // Two Doubles that end up together cross their lanes: one clears the row, the
  // other the column, centred on the cell the player dragged to. This covers
  // both swapping two adjacent Doubles directly and stepping a Double into the
  // gap beside another one -- the same step-to-meet rule Singles get. Checked
  // BEFORE stacking, because a Single beside the landing cell would otherwise
  // hijack the swap into a Triple and leave the second Double standing.
  for (const at of [swapB, swapA]) {
    if (!doubleMeets(at)) continue;
    const cells = new Set();
    const cc = colOf(at), rr = rowOf(at);
    for (let k = 0; k < COLS; k++) cells.add(idx(k, rr));
    for (let k = 0; k < ROWS; k++) cells.add(idx(cc, k));
    say('Two Doubles crossed — a full row and column.');
    beginClear([...cells], new Set([at]), { at, name: 'CROSSED', bonus: (CFG.BONUS.bar2 || 0) * 2 });
    return;
  }

  // Stacking BARs. Stripes add up and a Single is the only piece that stacks:
  // 1+1 makes a Double, 2+1 a Triple, 3+1 a Lucky 7. Two Doubles are 2+2, which
  // is no tier and has no Single in it, so they just fire.
  // A BAR stacks with any BAR it ends up beside, so a Single can be slid into
  // position against a Double rather than the two having to start adjacent.
  for (const at of [swapB, swapA]) {
    const st = barStackTarget(at);
    if (!st) continue;
    board[st.other] = null;
    board[at] = newSpec(st.up);
    counts[st.up]++;
    addScore(CFG.BONUS[st.up] || 0);
    if (st.up === 'seven') SFX.seven(); else SFX.made(st.up);
    say(st.up === 'seven' ? 'Three stripes and one more — that is a Lucky 7.'
        : 'BARs stacked into a ' + (st.up === 'bar2' ? 'Double' : 'Triple') + ' BAR.');
    cascade = 0;
    applyGravity();
    return;
  }

  // Otherwise a special fires when swapped with anything -- except a Single
  // BAR, which does not detonate at all. It is a building block, so swapping
  // one with an ordinary symbol simply moves it, leaving it on the board to be
  // walked over to another BAR.
  const detonates = k => k !== 'sym' && k !== 'bar1';
  const specials = [];
  if (detonates(pa.kind)) specials.push({ at: swapA, piece: pa, other: pb });
  if (detonates(pb.kind)) specials.push({ at: swapB, piece: pb, other: pa });

  // A 777 PIECE -- the one a 5-long cross or a whole row spawns -- used to fall
  // through to the generic branch below, where specialCells has no case for it.
  // It paid its 2,000 and cleared nothing but the cell it sat on: the rarest
  // piece on the board was the weakest. Swapping one with anything fires the
  // jackpot, the same as bringing two Lucky 7s together.
  const t7 = specials.find(s => s.piece.kind === 'triple7');
  if (t7) {
    for (const s of specials) consume(s.at);
    fireTriple7();
    return;
  }

  if (specials.length === 2 && pa.kind === 'seven' && pb.kind === 'seven') {
    consume(swapA); consume(swapB);
    fireTriple7();
    return;
  }
  // Two specials brought together are worth more than one after the other, and
  // every pair has a blast of its own. This used to be a plain sum: two Triples
  // each took a random symbol, sometimes the same one, and the two best BARs on
  // the board went for eight tiles.
  if (specials.length === 2 && !specials.some(s => s.piece.kind === 'seven')) {
    const cb = comboBlast(pa.kind, pb.kind, swapB);
    say(cb.say);
    counts.combo = (counts.combo || 0) + 1;
    beginClear(cb.cells, new Set([swapA, swapB]), { at: swapB, name: cb.name, rays: cb.rays,
      bonus: (CFG.BONUS[pa.kind] || 0) + (CFG.BONUS[pb.kind] || 0) });
    return;
  }
  if (specials.length) {
    const cells = new Set();
    let bonus = 0;
    let startSpin = false;
    for (const s of specials) {
      if (s.piece.kind === 'seven') { startSpin = true; cells.add(s.at); continue; }
      bonus += CFG.BONUS[s.piece.kind] || 0;
      for (const i of specialCells(s.piece.kind, s.at, s.other)) cells.add(i);
      cells.add(s.at);
    }
    if (startSpin) {
      for (const s of specials) if (s.piece.kind === 'seven') consume(s.at);
      beginSpin('Lucky 7 — tap each reel to stop it.');
      return;
    }
    beginClear([...cells], new Set(specials.map(s => s.at)), { at: specials[0].at, rays: specials[0].piece.kind === 'bar3', bonus });
    return;
  }
  stepResolve(true);
}

// Is the piece at `at` a Double sitting orthogonally beside another Double?
function doubleMeets(at) {
  if (!board[at] || board[at].kind !== 'bar2') return false;
  const c = colOf(at), r = rowOf(at);
  for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const c2 = c + d[0], r2 = r + d[1];
    if (c2 < 0 || c2 >= COLS || r2 < 0 || r2 >= ROWS) continue;
    const j = idx(c2, r2);
    if (covers[j] === 0 && board[j] && board[j].kind === 'bar2') return true;
  }
  return false;
}

// Does the BAR at `at` sit beside a BAR it can stack with? Returns the partner
// cell and the tier they make, or null.
function barStackTarget(at) {
  const p = board[at];
  const s = p ? barStripes(p.kind) : 0;
  if (!s) return null;
  const c = colOf(at), r = rowOf(at);
  for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const c2 = c + d[0], r2 = r + d[1];
    if (c2 < 0 || c2 >= COLS || r2 < 0 || r2 >= ROWS) continue;
    const j = idx(c2, r2);
    if (covers[j] > 0 || !board[j]) continue;
    const s2 = barStripes(board[j].kind);
    if (!s2 || (s !== 1 && s2 !== 1)) continue;
    const up = ['', '', 'bar2', 'bar3', 'seven'][s + s2];
    if (up) return { other: j, up };
  }
  return null;
}

/* The symbol there is most of, counting only what the player can see. A Triple
   that is not swapped with a symbol takes this one: it used to pick at random,
   which felt like nothing in particular had happened. */
function commonSym() {
  const n = new Array(CFG.SYMS).fill(0);
  for (let i = 0; i < NCELL; i++) if (board[i] && board[i].kind === 'sym' && covers[i] === 0) n[board[i].sym]++;
  return n.indexOf(Math.max(...n));
}
/* What two specials do together, centred where the player brought them. The size
   goes up with what the pair cost to build, and two Triples take everything.
     bomb + bomb       a 5 by 5
     bomb + Double     three rows
     bomb + Triple     every one of the commonest symbol goes off, and takes
                       the tiles beside it
     Double + Double   its row and its column (handled above, by stepping too)
     Double + Triple   row and column, and every one of the commonest symbol
     Triple + Triple   the whole board
   A blast still cannot touch a 7, and still wears one layer off any cover. */
function comboBlast(ka, kb, at) {
  const c = colOf(at), r = rowOf(at), S = new Set([at]), k = [ka, kb].sort().join('+');
  const add = (x, y) => { if (x >= 0 && x < COLS && y >= 0 && y < ROWS) S.add(idx(x, y)); };
  const cross = () => { for (let i = 0; i < COLS; i++) add(i, r); for (let i = 0; i < ROWS; i++) add(c, i); };
  const each = f => { const s = commonSym(); for (let i = 0; i < NCELL; i++) if (board[i] && board[i].kind === 'sym' && board[i].sym === s) f(colOf(i), rowOf(i)); };
  let name, say, rays = false;
  if (k === 'bar3+bar3') {
    for (let i = 0; i < NCELL; i++) S.add(i);
    name = 'WHOLE BOARD'; say = 'Two Triples — the whole board goes!';
  } else if (k === 'bar2+bar3') {
    cross(); each(add); rays = true;
    name = 'CROSS AND SWEEP'; say = 'Double and Triple — a cross and a sweep.';
  } else if (k === 'bar3+bomb') {
    each((x, y) => { add(x, y); add(x + 1, y); add(x - 1, y); add(x, y + 1); add(x, y - 1); }); rays = true;
    name = 'BOMBS AWAY'; say = 'Bomb and Triple — bombs everywhere!';
  } else if (k === 'bar2+bomb') {
    for (let d = -1; d <= 1; d++) for (let i = 0; i < COLS; i++) add(i, r + d);
    name = 'THREE ROWS'; say = 'Bomb and Double — three rows at once.';
  } else if (k === 'bar2+bar2') {
    cross(); name = 'CROSSED'; say = 'Two Doubles crossed — a full row and column.';
  } else {
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) add(c + x, r + y);
    name = 'BIG BOMB'; say = 'Two bombs — a blast five tiles wide.';
  }
  return { cells: [...S], name, say, rays };
}

function specialCells(kind, at, other) {
  const out = [];
  const c = colOf(at), r = rowOf(at);
  if (kind === 'bar1') {
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const c2 = c + dc, r2 = r + dr;
      if (c2 >= 0 && c2 < COLS && r2 >= 0 && r2 < ROWS) out.push(idx(c2, r2));
    }
  } else if (kind === 'bar2') {
    for (let k = 0; k < COLS; k++) out.push(idx(k, r));   // its row, nothing else
  } else if (kind === 'bomb') {
    // the square you built, scaled up: a 3x3 around it
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const c2 = c + dc, r2 = r + dr;
      if (c2 >= 0 && c2 < COLS && r2 >= 0 && r2 < ROWS) out.push(idx(c2, r2));
    }
  } else if (kind === 'bar3') {
    let target = other && other.kind === 'sym' ? other.sym : commonSym();
    for (let i = 0; i < NCELL; i++) if (board[i] && board[i].kind === 'sym' && board[i].sym === target) out.push(i);
    out.push(at);
  }
  return out;
}

function fireTriple7() {
  counts.triple7++;
  const bonus = Math.round(levelReq * 0.5);
  addScore(CFG.BONUS.triple7 + bonus);
  addFloat([idx(COLS >> 1, ROWS >> 1)], CFG.BONUS.triple7 + bonus, 1, '777');
  beginSpin('777 — the jackpot. A large payout, and the whole board spins.');
}

// allowCovered applies only to the step a player swap forms directly
function stepResolve(playerStep) {
  // covered pieces take part in every match now, not only a player's own swap
  const clusters = detectClusters(true, playerStep ? pivot : null);
  if (!clusters.length) { endChain(); return; }

  const mult = cascade + 1;
  const toClear = new Set();
  const spawns = [];
  for (const cl of clusters) {
    for (const i of cl.cells) toClear.add(i);
    if (cl.kind) spawns.push(cl);
  }
  let bonus = 0;
  for (const s of spawns) bonus += CFG.BONUS[s.kind] || 0;
  resolveClear([...toClear], spawns, mult, bonus);
}

// A blast that swallows another special used to delete it where it stood.
// Measured over 400 runs: about one detonating special in fifty vanished that
// way, for nothing. Now it goes off, and whatever IT reaches can set off the
// next one.
//
// The 7s are the exception, and not for balance: firing one starts a slot
// spin, which takes over the screen and cannot happen in the middle of a
// clear. So rather than destroy one or defer it into a tangle of phase state,
// a blast simply cannot touch a 7. It survives where it stands. That also
// happens to be the right feeling for the rarest piece on the board.
const CHAIN_KINDS = new Set(['bomb', 'bar2', 'bar3']);
const BLAST_PROOF = new Set(['seven', 'triple7']);

// A blast travels. Each tile goes a little after the ones nearer the middle, so
// the eye can follow what a special reached, and the bigger it is the longer it
// takes. `blast` is what the drawing reads; an ordinary match has none.
const BLAST_STEP = 34;                     // ms for the blast to cross one tile
let blast = null, clearMs = CFG.CLEAR_MS;

function resolveClear(cells, spawns, mult, bonus, started, from) {
  // where each special went off, and when: the first at once, a chained one as
  // soon as the blast that set it off arrives
  const reach = new Map(), far = (a, b) => Math.hypot(colOf(a) - colOf(b), rowOf(a) - rowOf(b));
  const step = from && from.name ? BLAST_STEP * 1.6 : BLAST_STEP;       // a pair is worth watching
  const wave = (at, list, t0) => { for (const i of list) { const d = t0 + far(at, i) * step; if (!(reach.get(i) <= d)) reach.set(i, d); } };
  if (from) wave(from.at, cells, 0);

  const lit = new Set(started || []);
  const set = new Set(cells);
  let chained = 0;
  // Each special, once fired, is in `lit` and cannot fire again, so this
  // terminates on its own; the cap is there so one clear cannot swallow an
  // entire improbable board in a single step.
  for (let guard = 0; guard < CFG.CHAIN_CAP; guard++) {
    let at = -1;
    for (const i of set) {
      const p = board[i];
      if (p && CHAIN_KINDS.has(p.kind) && !lit.has(i)) { at = i; break; }
    }
    if (at < 0) break;
    lit.add(at); chained++;
    bonus += CFG.BONUS[board[at].kind] || 0;
    const hit = specialCells(board[at].kind, at, null);
    for (const j of hit) set.add(j);
    wave(at, hit, (reach.get(at) || 0) + 60);
  }
  if (chained) {
    counts.chain += chained;
    if (!from) SFX.made('bar3');
    if (!from || !from.name) say(chained === 1 ? 'The blast set off another one.'
        : 'A chain \u2014 ' + chained + ' specials went off in turn.');
  }
  // a 7 caught in the blast is left standing
  cells = [...set].filter(i => !(board[i] && BLAST_PROOF.has(board[i].kind)));
  // Cover rule. Clearing the piece under a cover does NOT take the panel: a new
  // piece simply falls in behind it. Covers come off only by being scratched
  // from the sides, so a cover is a window you match through, not an obstacle
  // a single lucky match removes.
  let broke = 0, scratchedAny = false;

  // A cover wears when a clear touches it, whether the clear ran through it or
  // beside it. Through-cover clears used to be skipped, which meant a cover in
  // an active column could be matched through forever and never come off --
  // and since covered cells count toward every match, that was most of them.
  // The panel still never vanishes on the spot: it wears a layer like anything
  // else, so a 2-layer cover needs two hits of either kind. The Set keeps it to
  // one layer per resolve however many cleared cells touch it.
  const scratch = new Set();
  for (const i of cells) {
    if (covers[i] > 0) scratch.add(i);
    const c = colOf(i), r = rowOf(i);
    for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c2 = c + d[0], r2 = r + d[1];
      if (c2 < 0 || c2 >= COLS || r2 < 0 || r2 >= ROWS) continue;
      const j = idx(c2, r2);
      if (covers[j] > 0) scratch.add(j);
    }
  }
  for (const j of scratch) { covers[j]--; scratchedAny = true; if (covers[j] === 0) broke++; }
  if (scratchedAny && !broke) SFX.scratch();

  const real = cells.filter(i => board[i]);
  // the bonus is in the number that floats up: it used to be paid quietly, so a
  // Triple said +12 and was worth 62. Tiles taken by a pair count twice.
  const paid = real.length * CFG.BASE_POINTS * mult * (from && from.name ? CFG.COMBO_TILES : 1) + bonus + (from && from.bonus || 0);
  addScore(paid);
  addFloat(real, paid, mult, from && from.name);
  if (broke) SFX.uncover();

  // place new specials, then clear the rest
  const realSet = new Set(real);
  const spawnMap = new Map();
  const usable = i => realSet.has(i) && covers[i] === 0 && !spawnMap.has(i);
  for (const s of spawns) {
    let at = usable(s.spawn) ? s.spawn : (s.cells || []).find(usable);
    if (at === undefined) at = real.find(usable);
    if (at === undefined) continue;
    spawnMap.set(at, s.kind);
    counts[s.kind]++;
    if (s.kind === 'triple7') SFX.jackpot(); else if (s.kind === 'seven') SFX.seven(); else SFX.made(s.kind);
  }

  clearList = real.filter(i => !spawnMap.has(i)).map(i => ({ i, p: board[i], d: reach.get(i) || 0 }));
  const last = clearList.reduce((m, e) => Math.max(m, e.d), 0);
  clearMs = CFG.CLEAR_MS + last;
  blast = reach.size ? { at: from ? from.at : [...lit][0], n: clearList.length, last, step, rays: !!(from && from.rays), name: from && from.name } : null;
  if (blast) SFX.blast(clearList.length);
  for (const [at, kind] of spawnMap) board[at] = newSpec(kind);
  clearT = 0;
  SFX.clear(mult - 1);
  if (real.length >= 5 || mult > 1) SFX.coins(mult - 1);
  setPhase('clear');
}

function beginClear(cells, started, from) {
  const spawns = [];
  resolveClear(cells.filter(i => board[i]), spawns, cascade + 1, 0, started, from);
}

function applyGravity() {
  for (let c = 0; c < COLS; c++) {
    let write = ROWS - 1;
    for (let r = ROWS - 1; r >= 0; r--) {
      const i = idx(c, r);
      if (!board[i]) continue;
      if (write !== r) {
        const j = idx(c, write);
        board[j] = board[i]; board[i] = null;
        board[j].dy = -(write - r);
      }
      write--;
    }
    const empties = write + 1;
    for (let r = write; r >= 0; r--) {
      board[idx(c, r)] = newSym(undefined, c);
      board[idx(c, r)].dy = -empties;
    }
  }
  setPhase('fall');
}

// BARs no longer travel under their own power, so they stack the moment the
// board settles them against each other.
function autoStack() {
  for (let i = 0; i < NCELL; i++) {
    if (covers[i] > 0 || !board[i] || !barStripes(board[i].kind)) continue;
    const st = barStackTarget(i);
    if (!st) continue;
    board[st.other] = null;
    board[i] = newSpec(st.up);
    counts[st.up]++;
    addScore(CFG.BONUS[st.up] || 0);
    if (st.up === 'seven') SFX.seven(); else SFX.made(st.up);
    say(st.up === 'seven' ? 'Three stripes and one more — that is a Lucky 7.'
        : 'BARs stacked into a ' + (st.up === 'bar2' ? 'Double' : 'Triple') + ' BAR.');
    applyGravity();
    return true;
  }
  return false;
}

// Three Lucky 7s standing in a line. They are not `sym` pieces, so the match
// detector never saw them: you could line three up and nothing happened, which
// is exactly what J hit on level 13. A row of sevens is rarer and far more
// deliberate than swapping two together -- the 7s have to survive the cascades
// that made them -- so it pays above the 777 jackpot and hands a rescue back.
function sevenLine() {
  const isSeven = i => board[i] && board[i].kind === 'seven';
  for (const [dc, dr, cMax, rMax] of [[1, 0, COLS, ROWS], [0, 1, COLS, ROWS]]) {
    for (let c = 0; c < cMax; c++) for (let r = 0; r < rMax; r++) {
      const run = [];
      for (let k = 0; ; k++) {
        const c2 = c + dc * k, r2 = r + dr * k;
        if (c2 >= COLS || r2 >= ROWS || !isSeven(idx(c2, r2))) break;
        run.push(idx(c2, r2));
      }
      if (run.length >= 3) return run;
    }
  }
  return null;
}

function fireSevenRow(cells) {
  counts.sevenRow++;
  for (const i of cells) consume(i);
  // three jackpots' worth plus the whole level target, so it reads as the
  // biggest thing on the board without being a free win on its own
  const won = CFG.BONUS.triple7 * 3 + levelReq;
  addScore(won);
  addFloat(cells, won, 1, 'THREE 7s');
  // and the rescue back: in a push-your-luck game the safety is worth more
  // than the money, and it cannot be bought with chips mid-run
  const gave = rescues > 0;
  if (gave) rescues--;
  SFX.jackpot();
  const many = cells.length > 3 ? String(cells.length) : 'THREE';
  beginSpin(many + ' 7s IN A ROW — the big one. Triple the jackpot, the level paid out' +
    (gave ? ', and a rescue back.' : '.'));
}

function endChain() {
  const row7 = sevenLine();
  if (row7) { fireSevenRow(row7); return; }
  if (dayGame) { dayRest(); return; }
  if (score - levelFloor >= levelReq) { levelUp(); return; }   // levelUp offers the choice
  if (!hasVisibleMove()) { offerRescue(); return; }
  sel = null; pivot = null; cascade = 0;
  setPhase('idle');
  syncHud();
}

// A rescue is paid out of the POT, not the wallet, and the share climbs each
// time it is taken: a quarter, then a half, then three quarters. Flat at a
// quarter it would always have beaten dying -- which also keeps a quarter -- and
// a choice only one answer ever survives is not a choice. It used to DOUBLE,
// which made the third cost the whole pot, so canRescue (cost < pot) never
// offered it and the Third rescue upgrade bought nothing.
const rescueShare = () => CFG.RESCUE_STEPS[Math.min(rescues, CFG.RESCUE_STEPS.length - 1)];
const rescueCost  = () => Math.ceil(pot * rescueShare());
const canRescue  = () => rescues < upRescueMax() && pot > 0 && rescueCost() < pot;

// A board with no move the player can SEE is where the run stops: take a rescue
// out of the pot, cash out what is left, or let it go for the consolation.
function offerRescue() {
  stuck = true;                      // no cash-out from here: see below
  const cost = rescueCost();
  const rb = document.getElementById('rescue');
  const cb = document.getElementById('cashout');
  const walkPay = Math.round(pot * upDeathKeep(level) * potMult(level));
  const tail = 'Level ' + level + ' · the pot holds Ƶ' + pot.toLocaleString() +
    '. Walking away banks ' + Math.round(upDeathKeep(level) * 100) + '% of it at ×' + potMult(level).toFixed(2) +
    ', which is Ƶ' + walkPay.toLocaleString() + '.';
  if (canRescue()) {
    document.getElementById('ovt').textContent = 'STUCK';
    document.getElementById('ovp').textContent =
      'No move you can see. A rescue spin shakes the board loose, and your timing decides ' +
      'whether it helps. It is paid out of the pot. ' + tail;
    rb.style.display = '';
    rb.textContent = 'Rescue for Ƶ' + cost.toLocaleString() +
      ' (' + Math.round(rescueShare() * 100) + '% of the pot)';
  } else {
    document.getElementById('ovt').textContent = 'STUCK';
    document.getElementById('ovp').textContent =
      (rescues >= upRescueMax()
        ? 'No move you can see, and this run has taken all ' + upRescueMax() + ' of its rescues. '
        : 'No move you can see, and the pot cannot cover another rescue. ') +
      'Walking away is the way out. ' + tail;
    rb.style.display = 'none';
  }
  // NO cash-out here. Offering the full multiplier on a dead board made
  // walking away strictly worse in every case, so a dead board cost nothing
  // and pushing on was free -- which quietly removed the only risk in the
  // run loop. Cashing out stays one tap away at any moment the board still
  // has a move; once it does not, the choice is the rescue or the quarter.
  cb.style.display = 'none';
  document.getElementById('walk').style.display = '';
  document.getElementById('again').style.display = 'none';
  document.getElementById('tofloor').style.display = 'none';
  document.getElementById('over').classList.add('on');
  setPhase('over');
  syncHud();
}

// What the pot is worth banked right now. The multiplier is a property of the
// level you are ON, earned by having got there, so it is already counted the
// moment a level starts.
const cashValue = () => Math.round(pot * potMult(level));

function closeOver() {
  stuck = false;
  document.getElementById('over').classList.remove('on');
}

// Cashing out ends the run. The pot leaves at full multiplier and the next run
// starts clean -- that is the whole bargain, and it is why pushing on costs
// something real.
function cashOut() {
  if (gameOver) return;
  const paid = cashValue();
  const held = pot;
  gameOver = true;
  bankEarn(paid);
  pot = 0;            // paid out: nothing left to pay again
  runSnap();          // written as finished, so a reload cannot revive it
  closeOver();
  document.getElementById('ovt').textContent = 'ƵASHED OUT';
  document.getElementById('ovp').textContent =
    'Banked Ƶ' + paid.toLocaleString() + ' — a pot of Ƶ' + held.toLocaleString() +
    ' at ×' + potMult(level).toFixed(2) + ' for reaching level ' + level + '. ' +
    'The wallet holds Ƶ' + Math.round(BANK.wallet).toLocaleString() + '. A new run is free.';
  document.getElementById('rescue').style.display = 'none';
  document.getElementById('cashout').style.display = 'none';
  document.getElementById('walk').style.display = 'none';
  document.getElementById('again').style.display = '';
  document.getElementById('tofloor').style.display = '';
  document.getElementById('over').classList.add('on');
  SFX.level();
  setPhase('over');
}

// Letting a dead board go: a quarter of the pot, multiplied. That gap -- between
// a quarter and the whole thing, both at the same multiplier -- is the reason to
// stop while you are ahead. It used to be a quarter FLAT, and the multiplier was
// the part you forfeited, which made the gap so wide that taking a rescue was
// right every single time and declining one cost 92% of the pot's worth.
// A dead board keeps a share of the pot, AND the multiplier applies to it.
//
// It used to be a flat share with no multiplier, and measurement showed what
// that cost: at level 10 walking away threw away 92% of what the pot was
// worth, which made taking a rescue right in 100% of 499 stuck boards, by a
// factor of 12.8. A choice with one answer is not a choice, and this one
// punished the player who answered it by feel rather than by arithmetic --
// exactly the shape this game exists not to have.
//
// Multiplied, a dead board still costs three quarters of the pot, so the risk
// in the run loop is real. It is simply no longer a cliff.
function walkAway() {
  if (gameOver) return;
  const kept = Math.round(pot * upDeathKeep(level) * potMult(level));
  const held = pot;
  gameOver = true;
  bankEarn(kept);
  pot = 0;
  runSnap();
  document.getElementById('ovt').textContent = 'RUN OVER';
  document.getElementById('ovp').textContent =
    'The pot held Ƶ' + held.toLocaleString() + '. ' + Math.round(upDeathKeep(level)*100) + '% of it at ×' +
    potMult(level).toFixed(2) + ' for reaching level ' + level + ' — Ƶ' + kept.toLocaleString() +
    ' — goes to the wallet. Stopping while you were ahead would have paid the whole pot at that ' +
    'multiplier. Nothing you had already banked was ever at risk. A new run is free.';
  document.getElementById('rescue').style.display = 'none';
  document.getElementById('cashout').style.display = 'none';
  document.getElementById('walk').style.display = 'none';
  document.getElementById('again').style.display = '';
  document.getElementById('tofloor').style.display = '';
  document.getElementById('over').classList.add('on');
  setPhase('over');
}

function levelUp() {
  level++;
  // every cover that survived the level thickens
  for (let i = 0; i < NCELL; i++)
    if (covers[i] > 0) covers[i] = Math.min(CFG.COVER_MAX, covers[i] + 1);
  refillAbilities();
  if (typeof syncAbilities === 'function') syncAbilities();
  levelFloor = score;
  levelReq = levelReqFor(level);
  bannerText = 'LEVEL ' + level;
  bannerT = 0;
  levelSpun = false;      // a new level, so the carried spin is owed again
  setPhase('banner');
  SFX.level();
  // covers go on BEFORE the legality check, or a new cover can land on the only
  // move the check just guaranteed and hand the player a dead board
  const added = addCovers(CFG.COVERS_PER_LEVEL);
  // No reshuffle unless the board needs one. It used to scramble at every
  // level, which threw away the position the player had been working and is
  // exactly the kind of interruption the level-end card was removed for.
  // Covers CAN land on the only remaining move, so legality is still checked
  // -- it just intervenes when there is a problem rather than on principle.
  const needsShuffle = !hasVisibleMove() || detectClusters(true, null).length > 0;
  if (needsShuffle) settleLegal(scramble);
  say('Level ' + level + '. The pot holds Ƶ' + pot.toLocaleString() + ' at ×' +
      potMult(level).toFixed(2) + '.' +
      (added ? ' One more cover added.' : ' Cover cap reached.') +
      (needsShuffle ? ' Board reshuffled — no moves were left.' : ''));
  syncHud();
  runSnap();
  // No choice is offered here any more, and no reel spin either: the banner
  // runs and play resumes. Spins still happen, but as something earned with a
  // Lucky 7 on the board rather than a toll paid at every level.
  // have landed. Offering it here set the phase to 'over' immediately, the
  // banner never ticked, and the between-levels spin silently stopped
  // happening.
}

// The decision, at the one moment it has information: the multiplier has just
// gone up and the board has just got harder. Push on is one tap and is where
// the eye lands; cashing out is right next to it, not buried.

// Nothing banks as it is earned any more: it goes into the pot, which a dead
// board mostly takes back. `score` is the run's cumulative total and is what
// level progress is measured against; `pot` is that same money minus whatever
// rescues have cost, and is the only figure at risk.
// The daily board has no pot: its points are paid out when it is finished.
function addScore(n) { score += n; if (!dayGame) pot += n; syncHud(); }

/* ============================ slot roll ============================ */
function beginSpin(message, cosmetic) {
  if (!cosmetic) counts.rolls++;
  const fixed = !!dayGame && !cosmetic;           // you say when each one stops; where is the same for everybody
  if (fixed) message = message.replace(', the level paid out', ', and then some');
  say(message);
  spin = {
    cols: [],
    started: performance.now(),
    cosmetic: !!cosmetic,
    stopped: 0
  };
  for (let c = 0; c < COLS; c++) {
    spin.cols.push({
      spinning: true, off: 0,
      speed: CFG.SPIN_SPEED_MIN + Math.random() * (CFG.SPIN_SPEED_MAX - CFG.SPIN_SPEED_MIN),
      snapping: false, snapFrom: 0, snapTo: 0, snapT: 0,
      fix: fixed ? dayGame.luck.reel(ROWS) : -1,
      // the cutscene stops itself, left to right
      autoAt: cosmetic ? performance.now() + 420 + c * CFG.CUTSCENE_STAGGER : null
    });
  }
  setPhase('spin');
}

// a finger on a reel. On the daily board it runs on, under a turn, to its own place
function tapReel(c) {
  const rc = spin.cols[c];
  if (rc.fix < 0) stopReel(c); else if (rc.spinning && rc.autoAt === null) { rc.autoAt = performance.now(); SFX.tick(); }
}
function stopReel(c) {
  const rc = spin.cols[c];
  if (!rc.spinning || rc.snapping) return;
  if (spin.cosmetic) {
    // land on a whole number of turns so the arrangement is untouched
    rc.spinning = false; rc.snapping = true;
    rc.snapFrom = rc.off; rc.snapTo = Math.ceil(rc.off / ROWS) * ROWS; rc.snapT = 0;
    SFX.reelStop(c);
    return;
  }
  rc.spinning = false; rc.snapping = true;
  const cellPx = 1; // offsets are kept in cell units
  let k = Math.round(rc.off);
  if (rc.fix >= 0) { k = Math.ceil(rc.off); while (k % ROWS !== rc.fix) k++; }
  rc.snapFrom = rc.off; rc.snapTo = k; rc.snapT = 0;
  SFX.reelStop(c);
}

function finishReel(c) {
  const rc = spin.cols[c];
  const k = spin.cosmetic ? 0 : ((Math.round(rc.snapTo) % ROWS) + ROWS) % ROWS;
  if (k) {
    const arr = [];
    for (let r = 0; r < ROWS; r++) arr.push(board[idx(c, r)]);
    const out = new Array(ROWS);
    for (let r = 0; r < ROWS; r++) out[(r + k) % ROWS] = arr[r];
    for (let r = 0; r < ROWS; r++) board[idx(c, r)] = out[r];
  }
  rc.snapping = false; rc.off = 0; rc.done = true;
}

function spinDone() {
  const wasCosmetic = spin && spin.cosmetic;
  spin = null;
  if (wasCosmetic) {   // the shuffle is already settled and legal
    cascade = 0; pivot = null; sel = null;
    setPhase('idle'); syncHud();
    return;
  }
  cascade = 0; pivot = null;
  const clusters = detectClusters(true, null);
  if (clusters.length) { stepResolve(false); say('Reels landed on a match.'); }
  else { say('Reels landed. No match — your move.'); endChain(); }
}
