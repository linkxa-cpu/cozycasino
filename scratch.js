/* ============================ the scratchers ============================
   One cabinet, two cards: a nine-panel scratch card and a cheap three-tab
   pull tab, which J folded together rather than giving the pull tab a cabinet
   of its own -- it is the same loop at a different price, and a reskin does
   not earn a tile.

   HOW THE OUTCOME IS DECIDED, and why it matters. A real scratchcard is
   printed: the result exists before anyone touches it, and scratching only
   uncovers what was already true. This works the same way. The prize is drawn
   from the table in CFG.SCRATCH first, and the panels are then laid out to
   agree with it. Two things follow. The return is arithmetic rather than
   simulation, because the table IS the distribution. And nothing you do while
   scratching can change the result, which is worth saying out loud in a genre
   built on implying otherwise.

   WHAT THIS CABINET REFUSES TO DO. Scratchcards are the most manipulative
   product on a real casino floor, and the trick is the near miss: a losing
   card is laid out to show two of the top symbol, so it reads as nearly
   winning. It never is -- a printed card is not nearly anything -- and the
   feeling is manufactured. A losing card here is laid out at random among the
   layouts that do not win, with no seeding and no thumb on the scale. Pairs
   still turn up constantly, because nine squares and six symbols cannot avoid
   them, and the panel says so rather than letting the player read meaning
   into it. */

let scratch = null;            // the live card, or null
let scType = 'card';
let scDrawing = false;

/* ---- the outcome, decided first ---- */
function scPickPrize(kind) {
  const table = CFG.SCRATCH[kind].prizes;
  let r = Math.random();              // rnd(n) gives an integer; this needs a fraction
  for (const [mult, chance] of table) {
    if (r < chance) return mult;
    r -= chance;
  }
  return 0;                    // no prize, which is most cards
}

/* ---- the layout, made to agree with it ---- */
function scLayout(kind, mult) {
  const n = CFG.SCRATCH[kind].cells, S = CFG.SYMS;
  const counts = a => { const c = new Array(S).fill(0); for (const x of a) c[x]++; return c; };
  if (mult > 0) {
    // the winning symbol is the one whose rank matches the prize, so the
    // ladder on the card reads the same way as the table in the panel
    const table = CFG.SCRATCH[kind].prizes;
    const sym = Math.min(S - 1, table.findIndex(p => p[0] === mult));
    for (let tries = 0; tries < 400; tries++) {
      const cells = new Array(n).fill(-1);
      const spots = [];
      while (spots.length < 3) {
        const i = rnd(n);
        if (spots.indexOf(i) < 0) spots.push(i);
      }
      for (const i of spots) cells[i] = sym;
      for (let i = 0; i < n; i++) if (cells[i] < 0) {
        let s; do { s = rnd(S); } while (s === sym);
        cells[i] = s;
      }
      const c = counts(cells);
      // exactly one symbol may reach three, and it must be the winner
      if (c[sym] === 3 && c.every((v, k) => k === sym || v < 3)) return cells;
    }
  }
  // a losing card: uniform among the layouts that do not win. No seeding.
  for (let tries = 0; tries < 600; tries++) {
    const cells = [];
    for (let i = 0; i < n; i++) cells.push(rnd(S));
    if (counts(cells).every(v => v < 3)) return cells;
  }
  // fallback, still a loser: deal pairs and singles out in order, then shuffle
  const cells = [];
  for (let s = 0; cells.length < n; s++) cells.push(s % S, s % S);
  cells.length = n;
  for (let i = cells.length - 1; i > 0; i--) {
    const j = rnd(i + 1);
    const t = cells[i]; cells[i] = cells[j]; cells[j] = t;
  }
  return cells;
}

function scBuy() {
  initAudio();
  const spec = CFG.SCRATCH[scType];
  if (scratch && !scratch.done && !scArmed) {   // same two-tap guard as the other cabinets
    scArmed = 1; scRender();
    scSay('Throw this card away? The $' + spec.price.toLocaleString() + ' is already spent.',
          'Tap again to bin it, or tap anything else to carry on.');
    setTimeout(scDisarm, 5000);
    return;
  }
  scArmed = 0;
  houseStake(spec.price);
  if (BANK.wallet < spec.price) { scSay('Not enough in the wallet for that card.', ''); return; }
  bankSpend(spec.price);
  const mult = scPickPrize(scType);
  scratch = {
    kind: scType, mult: mult, won: mult * spec.price,
    cells: scLayout(scType, mult),
    shown: new Array(spec.cells).fill(false),
    done: false, paid: false
  };
  SFX.chip && SFX.chip();
  scBuildFoil();
  scRender();
  scSay('Card bought. Scratch it.',
        'Drag across the panels, or use Uncover it all. Nothing you do here changes what the card says — it was decided when you bought it.');
  cabSave();
}

let scArmed = 0;
function scDisarm() { if (scArmed) { scArmed = 0; scRender(); } }

/* ---- the foil, and rubbing it off ---- */
function scBuildFoil() {
  const f = document.getElementById('scfoil');
  if (!f || !scratch) return;
  const r = f.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  f.width = Math.max(1, Math.round(r.width * dpr));
  f.height = Math.max(1, Math.round(r.height * dpr));
  const g = f.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, r.width, r.height);
  // Foil over the PANELS only, not the whole card. Covering the lot hid the
  // printed face as well as the prizes, so the card looked like a grey slab
  // instead of a scratchcard with nine silvered windows.
  const panels = scPanels();
  g.save();
  g.beginPath();
  for (const p of panels) addRoundRect(g, p.x, p.y, p.w, p.h, 8);
  g.clip();
  const gr = g.createLinearGradient(0, 0, r.width, r.height);
  gr.addColorStop(0, '#b9c3cc'); gr.addColorStop(.45, '#8f9aa5'); gr.addColorStop(1, '#6f7a86');
  g.fillStyle = gr;
  g.fillRect(0, 0, r.width, r.height);
  g.fillStyle = 'rgba(255,255,255,.14)';
  for (let i = 0; i < 70; i++) {                 // a little tooth, so it reads as foil
    const x = Math.random() * r.width, y = Math.random() * r.height;
    g.fillRect(x, y, 2 + Math.random() * 16, 1.5);
  }
  // No "SCRATCH HERE" across the card any more: with the foil clipped to the
  // panels the words came out in fragments with the gaps showing through,
  // which reads as a glitch. The message box already says to drag across the
  // panels, and that was always the better place for an instruction.
  g.restore();
}

// roundRect() in art.js begins its own path, so calling it in a loop leaves
// only the LAST shape -- which clipped the foil to one square and left the
// other eight bare. This adds a rounded rect as a subpath instead.
function addRoundRect(g, x, y, w, h, r) {
  g.moveTo(x + r, y);
  g.arcTo(x + w, y,     x + w, y + h, r);
  g.arcTo(x + w, y + h, x,     y + h, r);
  g.arcTo(x,     y + h, x,     y,     r);
  g.arcTo(x,     y,     x + w, y,     r);
  g.closePath();
}

// The panels, in CSS pixels of the card. Both the face and the foil need
// these; computing them twice is how two lists drift apart.
function scPanels() {
  const c = document.getElementById('sccv');
  const spec = CFG.SCRATCH[scType];
  if (!c || !spec) return [];
  const r = c.getBoundingClientRect();
  const cols = spec.cols, rows = Math.ceil(spec.cells / cols);
  const padX = r.width * .05, padY = r.height * .07;
  const cw = (r.width - padX * 2) / cols, ch = (r.height - padY * 2) / rows;
  const out = [];
  for (let i = 0; i < spec.cells; i++) {
    const cx = padX + (i % cols) * cw + cw / 2;
    const cy = padY + ((i / cols) | 0) * ch + ch / 2;
    out.push({ x: cx - cw * .44, y: cy - ch * .42, w: cw * .88, h: ch * .84 });
  }
  return out;
}

function scRub(x, y) {
  const f = document.getElementById('scfoil');
  if (!f || !scratch || scratch.done) return;
  const g = f.getContext('2d');
  g.globalCompositeOperation = 'destination-out';
  // Opaque, deliberately. destination-out removes as much of the foil as the
  // SOURCE alpha, and without setting this the context still carried the .34
  // alpha the "SCRATCH HERE" text left behind -- so every rub took off a third
  // of a layer and the card never cleared however long you scrubbed.
  g.fillStyle = '#000';
  g.beginPath();
  g.arc(x, y, Math.max(14, f.clientWidth * .055), 0, 7);
  g.fill();
  if (scCleared() >= CFG.SCRATCH_REVEAL_AT) scRevealAll();
}

function scCleared() {
  const f = document.getElementById('scfoil');
  if (!f) return 0;
  const g = f.getContext('2d');
  // Sample a grid rather than every pixel: this runs on every pointer move.
  // Only count samples INSIDE a panel. Measuring against the whole card was
  // fine while the whole card was foil; now that only the panels are, the
  // bare margins would read as already-scratched and the auto-reveal would
  // fire before the first rub.
  const dpr = f.width / Math.max(1, f.clientWidth);
  const panels = scPanels();
  const step = 11, d = g.getImageData(0, 0, f.width, f.height).data;
  let clear = 0, seen = 0;
  for (let y = 0; y < f.height; y += step) for (let x = 0; x < f.width; x += step) {
    const cx = x / dpr, cy = y / dpr;
    let inside = false;
    for (const p of panels)
      if (cx >= p.x && cx <= p.x + p.w && cy >= p.y && cy <= p.y + p.h) { inside = true; break; }
    if (!inside) continue;
    seen++;
    if (d[(y * f.width + x) * 4 + 3] < 40) clear++;
  }
  return seen ? clear / seen : 0;
}

function scRevealAll() {
  if (!scratch || scratch.done) return;
  const f = document.getElementById('scfoil');
  if (f) f.getContext('2d').clearRect(0, 0, f.width, f.height);
  scratch.shown.fill(true);
  scratch.done = true;
  if (!scratch.paid && scratch.won > 0) { bankEarn(scratch.won); scratch.paid = true; }
  const spec = CFG.SCRATCH[scratch.kind];
  const net = scratch.won - spec.price;
  if (scratch.won === 0) {
    SFX.thud && SFX.thud();
    scSay('No match on this one.', 'Three of a kind is the only thing that pays. The pairs on the card mean nothing — nine squares and six symbols cannot avoid them.');
  } else if (net > 0) {
    SFX.jackpot && SFX.jackpot();
    scSay('$' + scratch.won.toLocaleString() + ' — three of a kind.',
          'That is $' + net.toLocaleString() + ' more than the card cost.');
  } else {
    SFX.coins && SFX.coins(0);
    scSay('$' + scratch.won.toLocaleString() + ' back — three of a kind.',
          'Exactly what the card cost, so this one is a wash rather than a win. It is paid in grey for that reason.');
  }
  scratch.net = net;
  scRender(); syncBar(); cabSave();
}

/* ---- drawing the card itself ---- */
function scRender() {
  const c = document.getElementById('sccv');
  if (!c) return;
  const spec = CFG.SCRATCH[scType];
  const r = c.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = Math.max(1, Math.round(r.width * dpr));
  c.height = Math.max(1, Math.round(r.height * dpr));
  const g = c.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, r.width, r.height);
  // A printed card face, lighter than the cabinet behind it, with the panels
  // sunk into it. table2 was nearly black, so uncovering a panel revealed a
  // symbol floating on the same darkness as the foil had been hiding -- the
  // reveal has to feel like finding something.
  const face = g.createLinearGradient(0, 0, 0, r.height);
  face.addColorStop(0, pal().table); face.addColorStop(1, pal().table2);
  g.fillStyle = face;
  roundRect(g, 0, 0, r.width, r.height, 12); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 2;
  roundRect(g, 1, 1, r.width - 2, r.height - 2, 12); g.stroke();

  const live = scratch && scratch.kind === scType;
  const cols = spec.cols, rows = Math.ceil(spec.cells / cols);
  const padX = r.width * .05, padY = r.height * .07;
  const cw = (r.width - padX * 2) / cols, ch = (r.height - padY * 2) / rows;
  const u = Math.min(cw, ch) * .78;
  for (let i = 0; i < spec.cells; i++) {
    const cx = padX + (i % cols) * cw + cw / 2;
    const cy = padY + ((i / cols) | 0) * ch + ch / 2;
    g.fillStyle = 'rgba(0,0,0,.30)';                  // the panel, sunk in
    roundRect(g, cx - cw * .44, cy - ch * .42, cw * .88, ch * .84, 8); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.10)'; g.lineWidth = 1.5;
    roundRect(g, cx - cw * .44, cy - ch * .42, cw * .88, ch * .84, 8); g.stroke();
    if (live) drawSymbol(g, scratch.cells[i], cx, cy, u);
  }
  // the buttons
  const nb = document.getElementById('scnew');
  if (nb) nb.textContent = scArmed ? 'Tap again to bin it'
    : (live && !scratch.done) ? 'Throw this card away'
    : 'Buy a ' + spec.name.toLowerCase() + ' — $' + spec.price.toLocaleString();
  const rb = document.getElementById('screveal');
  if (rb) rb.disabled = !(live && !scratch.done);
  for (const b of document.querySelectorAll('#sckind button'))
    b.setAttribute('aria-pressed', String(b.dataset.sckind === scType));
}

function scSay(head, detail) {
  const h = document.getElementById('scnet'), d = document.getElementById('scdet');
  if (h) h.textContent = head;
  if (d) d.textContent = detail || '';
  if (h) h.className = !scratch || !scratch.done ? ''
    : scratch.net > 0 ? 'up' : '';     // a wash is grey, like a break-even spin
}

/* ---- the panel: the whole table, and the odds, before you buy ---- */
function scBuildPanel() {
  const t = document.getElementById('sctable');
  if (!t) return;
  const spec = CFG.SCRATCH[scType];
  let rtp = 0, pays = 0, ahead = 0;
  for (const [m, p] of spec.prizes) { rtp += m * p; pays += p; if (m > 1) ahead += p; }
  t.innerHTML = '<tr><td><b>Match three</b></td><td class="m">Pays</td><td class="m">Chance</td></tr>' +
    spec.prizes.slice().reverse().map(([m, p]) =>
      '<tr><td>' + SYMBOLSETS[theme.symbols].names[Math.min(CFG.SYMS - 1, spec.prizes.findIndex(q => q[0] === m))] +
      '</td><td class="m">$' + (m * spec.price).toLocaleString() + '</td><td class="m">1 in ' +
      Math.round(1 / p).toLocaleString() + '</td></tr>').join('');
  document.getElementById('scrtp').textContent =
    'A ' + spec.name.toLowerCase() + ' is $' + spec.price.toLocaleString() + ' and returns ' +
    (rtp * 100).toFixed(2) + '%. Something lands on ' + (pays * 100).toFixed(1) +
    '% of cards, but only ' + (ahead * 100).toFixed(1) + '% come out ahead — the gap is the ' +
    'smallest prize, which hands back exactly what the card cost. That is a wash, not a win, ' +
    'and it is paid in grey here rather than dressed up as one.';
  // The near-miss rate, measured here rather than asserted. A losing card is
  // laid out at random among the layouts that do not win, so two of the top
  // symbol turns up exactly as often as chance says -- which on nine panels is
  // most cards. Printing that number is the point: the feeling of nearly
  // winning is arithmetic, and a player told so cannot be worked by it.
  let near = 0, tot = 0;
  for (let i = 0; i < 20000; i++) {
    const c = new Array(CFG.SYMS).fill(0);
    for (const x of scLayout(scType, 0)) c[x]++;
    tot++; if (c[spec.prizes.length - 1] === 2) near++;
  }
  document.getElementById('scfair').textContent =
    'The result is decided when you buy the card, the way a printed card already knows what it ' +
    'says \u2014 scratching only uncovers it, and nothing you do changes it. A losing card is laid ' +
    'out at random among the layouts that do not win. It is never arranged to show two of the top ' +
    'symbol so that it feels close, which is the oldest trick in this particular genre. ' +
    Math.round(near / tot * 100) + '% of losing cards show two of the top symbol anyway, because ' +
    spec.cells + ' panels and ' + CFG.SYMS + ' symbols cannot avoid it. A pair means nothing here.';
}

function scSetKind(k) {
  if (!CFG.SCRATCH[k]) return;
  if (scratch && !scratch.done) { scSay('Finish or bin this card first.', ''); return; }
  scType = k; scratch = null; scArmed = 0;
  scBuildPanel(); scRender(); scBuildFoil();
  const f = document.getElementById('scfoil');
  if (f) f.getContext('2d').clearRect(0, 0, f.width, f.height);
  scSay('Ready when you are.', CFG.SCRATCH[k].name + ', $' + CFG.SCRATCH[k].price.toLocaleString() + ' a card.');
  cabSave();
}
