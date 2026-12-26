"use strict";

/* ============================ rendering ============================ */
const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
let CELL = 44, PAD = 6, dpr = 1, boardPx = 0;
let bgCache = null;

// Symbol order, by index, and every set paints all six:
//   0 cherries    1 lemon       2 clover    3 grapes      4 horseshoe  5 diamond
//   0 crescent    1 full moon   2 stars     3 star        4 comet      5 planet
//   0 cactus      1 setting sun 2 badge     3 cow skull   4 wagon wheel 5 arrowhead
//   0 hearts      1 diamonds    2 clubs     3 spades      4 bell       5 chip
// Six, fixed. The count was briefly a player setting; a five-reel machine wants
// fewer symbols than a board does, and one number both can live with beats two
// that drift apart.

function layout() {
  const wrap = document.getElementById('wrap');
  const w = wrap.clientWidth, h = wrap.clientHeight;
  boardPx = Math.max(200, Math.floor(Math.min(w, h)) - 4);
  CELL = Math.floor((boardPx - PAD * 2) / COLS);
  boardPx = CELL * COLS + PAD * 2;
  dpr = Math.min(window.devicePixelRatio || 1, 3);
  cv.width = boardPx * dpr; cv.height = boardPx * dpr;
  cv.style.width = boardPx + 'px'; cv.style.height = boardPx + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  bgCache = null;
  redrawAll();                           // sizing a canvas wipes it
}

function buildBg() {
  const off = document.createElement('canvas');
  off.width = boardPx * dpr; off.height = boardPx * dpr;
  const g = off.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const grd = g.createLinearGradient(0, 0, 0, boardPx);
  const p = pal();
  grd.addColorStop(0, p.table); grd.addColorStop(1, p.table2);
  g.fillStyle = grd; g.fillRect(0, 0, boardPx, boardPx);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const x = PAD + c * CELL, y = PAD + r * CELL;
    g.fillStyle = (c + r) % 2 ? 'rgba(255,255,255,.028)' : 'rgba(0,0,0,.09)';
    g.fillRect(x, y, CELL, CELL);
  }
  g.save(); g.globalAlpha = .10; g.strokeStyle = p.gold; g.lineWidth = 1;
  for (let k = 1; k < COLS; k++) {
    g.beginPath(); g.moveTo(PAD + k * CELL, PAD); g.lineTo(PAD + k * CELL, PAD + ROWS * CELL); g.stroke();
  }
  g.restore();
  bgCache = off;
}

/* The dauber mark. A bingo dauber leaves a round blot with a slightly
   uneven edge, not a circle -- and the same shape is what the scratch card
   rubs away with, so it lives here rather than in either cabinet. The seed
   makes each stamp a little different without being random every frame. */
function daubPath(g, cx, cy, r, seed) {
  const N = 14;
  g.beginPath();
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * Math.PI * 2;
    // two slow waves, so the edge is uneven but never spiky
    const wob = 1 + Math.sin(t * 3 + seed) * .055 + Math.sin(t * 5 - seed * 1.7) * .035;
    const px = cx + Math.cos(t) * r * wob, py = cy + Math.sin(t) * r * wob;
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.closePath();
}

// The stamp's ink: whichever of these stands furthest from the room it lands in.
// White reads on every one of them.
const STAMP_INK = ['#cc2850', '#2a6ee0', '#9340dc', '#16864a', '#c22a9c', '#0b7f92', '#c2500c'];
function stampInk(p) {
  const rgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)), room = rgb(p.felt).map((v, i) => (v + rgb(p.felt2)[i]) / 2);
  // by hue, not by how light it is: they are all much lighter than the table
  const hue = c => { const m = Math.max(...c, 1), a = c.map(v => v / m), w = (a[0] + a[1] + a[2]) / 3; return a.map(v => v - w); }, R = hue(room);
  let best = STAMP_INK[0], far = -1;
  for (const c of STAMP_INK) { const q = hue(rgb(c)), d = Math.hypot(q[0] - R[0], q[1] - R[1], q[2] - R[2]); if (d > far + .04) { far = d; best = c; } }
  return best;
}
/* Bingo's stamp: one symbol of the set, cut like a rubber stamp. The outline is
   the shape, filled in solid so a number reads on top of it; the art's own dark
   lines are left a little thin, so it is a pumpkin and not only a lump. The seed
   turns each one a little, the way a hand does. */
const STAMP_OF = { classic: 2, dreamy: 3, desert: 3, casino: 3, tarot: 0, rainbow: 3, element: 5, german: 1, hanafuda: 4, goth: 4, veg: 1, xmas: 5, sewing: 0, dressup: 4,
  office: 5, bakery: 0, love: 2, easter: 1, pets: 0, july: 1, thanks: 0, yard: 4, hween: 0, sea: 0, music: 2, retro: 0, bfast: 4, racing: 0, farm: 1, newyear: 3, studio: 0,
  stpat: 4, camping: 0, bday: 0, flower: 1, beach: 5, fair: 1, school: 0, woods: 0, dino: 4, space: 1, pirate: 4, castle: 0, winter: 0, garage: 5, train: 0, upnorth: 0, candy: 2, safari: 1, nook: 5,
  diner: 0, movie: 0, jungle: 1, egypt: 3, build: 2, monster: 2, bowl: 0, robot: 0, bath: 0, noir: 1, lab: 0, quilt: 4, quilt2: 0, quilt3: 2, quilt4: 0, horror: 2,
  gran: 0, xst: 4, neon: 2, fruit2: 0, wonder: 1, birds: 5, tackle: 0, glass: 1, mardi: 0, tiki: 1, kitch: 5, laund: 4, viking: 1, xst2: 4, deer: 3, st_mi: 0, st_oh: 0, st_in: 0, st_il: 0, st_wi: 0, st_mn: 0 };
const stampMasks = {};
function stampMask(set, i, seed) {
  const key = set + i + '/' + seed; if (stampMasks[key]) return stampMasks[key];
  const S = 128, N = S * S, sheet = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };
  const base = set + i;
  if (!stampMasks[base]) {
    const a = sheet(), g = a.getContext('2d', { willReadFrequently: true });
    g.translate(S / 2, S / 2); g.lineJoin = g.lineCap = 'round'; qBare = true; SYMBOLSETS[set].paint[i](g, 88); qBare = false;
    const im = g.getImageData(0, 0, S, S), D = im.data;
    // walk in from the edge: what cannot be reached is inside, holes and all
    const out = new Uint8Array(N), q = [0]; out[0] = 1;
    while (q.length) { const p = q.pop(), x = p % S, y = p / S | 0;
      for (const [u, v] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) { const k = v * S + u; if (u >= 0 && v >= 0 && u < S && v < S && !out[k] && !(D[k * 4 + 3] > 110)) { out[k] = 1; q.push(k); } } }
    let x0 = S, x1 = 0, y0 = S, y1 = 0; const lum = new Float32Array(N);
    for (let p = 0; p < N; p++) { lum[p] = D[p * 4 + 3] > 110 ? D[p * 4] * .3 + D[p * 4 + 1] * .59 + D[p * 4 + 2] * .11 : 255;
      if (!out[p]) { const x = p % S, y = p / S | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
    // a line is darker than what lies a few pixels either side of it
    for (let p = 0; p < N; p++) { const x = p % S, y = p / S | 0; let m = 0;
      if (!out[p]) for (const [u, v] of [[-5, 0], [5, 0], [0, -5], [0, 5]]) { const k = (y + v) * S + x + u; if (x + u >= 0 && x + u < S && y + v >= 0 && y + v < S && !out[k]) m = Math.max(m, lum[k] - lum[p]); }
      D[p * 4] = D[p * 4 + 1] = D[p * 4 + 2] = 0; D[p * 4 + 3] = out[p] ? 0 : m > 60 ? 150 : 255; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.putImageData(im, 0, 0);
    stampMasks[base] = { c: a, x: (x0 + x1 + 1) / 2, y: (y0 + y1 + 1) / 2, k: 112 / Math.max(x1 - x0, y1 - y0, 1) };
  }
  const b = stampMasks[base], c = sheet(), g = c.getContext('2d');
  g.translate(S / 2, S / 2); g.rotate(((seed * 5) % 8 - 3.5) * .045); g.scale(b.k, b.k); g.translate(-b.x, -b.y);

  g.drawImage(b.c, 0, 0);
  return (stampMasks[key] = 'url("' + c.toDataURL('image/png') + '")');
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
  g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
  g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
}

/* ============================ themes ============================ */
// Palettes and symbol sets are collected separately and mix freely, so five of
// each would give twenty-five looks from ten items. A palette is five colour
// values; a symbol set is seven small painters. Very different price tags,
// which is why they are not welded together.
//
// Two rules keep every combination safe. Symbols are drawn over a soft dark
// shadow, always, so no pairing of pale symbols and a pale ground can go
// illegible -- safe by construction rather than checked by eye. And BAR and 7
// are never reskinned: they are the specials ladder, not decoration, and a
// player should not have to relearn what a Double looks like to change skin.
const PALETTES = {
  // felt/felt2 are the ROOM -- the page behind everything. table/table2 are the
  // playfield and the cabinet housings, deliberately a step apart from the room:
  // the board reads as a table because it contrasts with the floor it sits on,
  // and if both took the same colour the playfield would dissolve into it.
  // The table lifted from #123a2a to #154330. Measured against the room in
  // CIELAB it sat at delta-E 7.9, the only palette in the game under the
  // line, and it is the DEFAULT -- the first table anyone ever sees, and
  // the one the game is judged by before a single look is bought. 12.3 now.
  classic:  { name: 'Fruit Machine',  felt: '#0c2a1e', felt2: '#071b13', table: '#154330', table2: '#0c2c1f', gold: '#e8bf5a', ink: '#f2efe6', dim: '#8fa69a' },
  midnight: { name: 'Dreamy Nights', felt: '#1d1b4b', felt2: '#0c0a22', table: '#2b2769', table2: '#15123a', gold: '#cbbce8', ink: '#f1eefa', dim: '#9b95bd' },
  sunset:   { name: 'Desert Sunset', felt: '#3b201a', felt2: '#1d0e0b', table: '#56332b', table2: '#2c1711', gold: '#ffb36b', ink: '#fdf0e4', dim: '#c69b85' },
  // The card room the Classic Casino suits belong in. Wine rather than the
  // near-black a card room really is: black felt would have swallowed the
  // spade, which is already the hardest symbol on the board to keep visible,
  // and it has to stay legible here as much as anywhere, because any palette
  // can be worn with any set.
  cardroom: { name: 'Card Room',      felt: '#2d1019', felt2: '#160709', table: '#4e2130', table2: '#2a0f18', gold: '#f0cf72', ink: '#f8eeee', dim: '#c0a0aa' },
  // Hanafuda is played on black lacquer, and the cards' own ground is that
  // same black behind vermilion and gold. So the ROOM takes the vermilion and
  // the TABLE takes the lacquer, which is the reverse of every other palette
  // here and the reason this one does not read as Card Room in another key.
  // The table stays off true black on purpose: any palette can be worn with
  // any set, and black would swallow the spade and the pentacle.
  lacquer:  { name: 'Hanafuda',       felt: '#431318', felt2: '#230a0c', table: '#241a1b', table2: '#130d0e', gold: '#e8b84a', ink: '#faf2e4', dim: '#c09a8e' },
  // Mourning colours: plum-black room, aubergine table, tarnished silver.
  // The gold is deliberately dulled to #c9b26a -- bright brass is what the
  // SET had too much of, and a bright accent round the room would put it
  // straight back.
  onyx:     { name: 'Goth',           felt: '#17121a', felt2: '#0b080d', table: '#2a1f30', table2: '#160f1a', gold: '#c9b26a', ink: '#f0e9f0', dim: '#9a8ea4' },
  // Turned soil for the room, leaf green for the table. Green tables are
  // Fruit Machine's territory, so this one is the OTHER green -- cooler and
  // greyer, a garden rather than a card room -- and the room below it is
  // brown, which is the pairing Fruit Machine does not have.
  //
  // The TABLE had to go a long way dark, from #2f4a2c to #1f3720. A leaf
  // green that looks right under vegetables is too light to carry the
  // Elements log or the Hanafuda maple, which cleared 3:1 on a handful of
  // pixels each. Any palette can be worn with any set, so a palette has to
  // clear the sixty symbols it was NOT designed for, not the six it was --
  // and the table is what a symbol sits on, so the table is what decides.
  soil:     { name: 'Veggie Garden',  felt: '#221808', felt2: '#110c04', table: '#1f3720', table2: '#122014', gold: '#f0c04a', ink: '#f4f1e2', dim: '#a8b79c' },
  // A berry-red room round a spruce table, with silver for the trim. Red and
  // green is the season, and splitting them between room and table is what
  // keeps this off both Card Room (wine and wine) and Fruit Machine (green
  // and green). Silver, because gold trim already belongs to five others.
  spruce:   { name: 'Christmas',      felt: '#3a0d15', felt2: '#1d060a', table: '#12342b', table2: '#0a201a', gold: '#d9e4ec', ink: '#f8f3f2', dim: '#c4a3a4' },
  // A walnut box lined with faded blue-green cotton, trimmed in rose ribbon.
  // The only pink accent on the floor.
  walnut:   { name: 'Sewing Box',     felt: '#2b1a10', felt2: '#150c07', table: '#214049', table2: '#13272d', gold: '#f2b3bd', ink: '#f8f1ea', dim: '#bba695' },
  // Pink, and no apology for it. The table is a plum-magenta dark enough to
  // carry the pink shoe that stands on it.
  closet:   { name: 'Dress-Up',       felt: '#6e124b', felt2: '#390725', table: '#3b1036', table2: '#210820', gold: '#ff9fd2', ink: '#fff2f9', dim: '#e2a9c8' },
  // Slate carpet, a cork board for the table, manila for the trim.
  cubicle:  { name: 'Office',         felt: '#26313d', felt2: '#131a21', table: '#41301d', table2: '#241a0f', gold: '#f2d48a', ink: '#f5f5f0', dim: '#a9b3bc' },
  // Mint walls, a chocolate counter and butter-cream trim.
  icing:    { name: 'Bakery',         felt: '#0f4b48', felt2: '#072725', table: '#3a1f16', table2: '#20100b', gold: '#ffe7ae', ink: '#fbf6ea', dim: '#a6c4be' },
  // Rose walls and a table set for the evening. The table is blue so that a
  // red rose, of all things, has something to stand against.
  parlor:   { name: "Valentine's",    felt: '#7c1c39', felt2: '#420c1d', table: '#1f2246', table2: '#111328', gold: '#fbc6a4', ink: '#fff4f3', dim: '#e6b3bd' },
  // Violet walls over spring grass.
  meadow:   { name: 'Easter',         felt: '#4d2a68', felt2: '#281437', table: '#1d4429', table2: '#102817', gold: '#ffe98c', ink: '#fbf5ff', dim: '#c9b3da' },
  // Burnt orange and denim: a dog bed on a pair of old jeans.
  biscuit:  { name: 'Pets',           felt: '#6e3210', felt2: '#3a1906', table: '#1f3550', table2: '#11202f', gold: '#ffdca6', ink: '#fff6ea', dim: '#dcb595' },
  // The third of the three goes in the trim: white.
  parade:   { name: '4th of July',    felt: '#16224f', felt2: '#0a112b', table: '#46181d', table2: '#270c0f', gold: '#f3f6fc', ink: '#f8f9ff', dim: '#a9b4dc' },
  // Mustard walls and a walnut table.
  harvest:  { name: 'Thanksgiving',   felt: '#4c3d0c', felt2: '#292005', table: '#371f10', table2: '#1e1008', gold: '#ffc85c', ink: '#fdf6e3', dim: '#cbbb87' },
  // A summer sky over the lawn.
  lawn:     { name: 'Yard Work',      felt: '#174f70', felt2: '#0a2a3d', table: '#21411a', table2: '#12260e', gold: '#ffe066', ink: '#f3faff', dim: '#a4c8db' },
  // Pumpkin walls and a purple table, trimmed in something out of the cauldron.
  pumpkin:  { name: 'Halloween',      felt: '#7f3b04', felt2: '#431e02', table: '#2a1646', table2: '#170b28', gold: '#c4f562', ink: '#fff6e8', dim: '#e8bf95' },
  // Coral walls over deep water.
  reef:     { name: 'Under the Sea',  felt: '#7d342b', felt2: '#411813', table: '#0b3a50', table2: '#06212e', gold: '#a5f2e8', ink: '#fff5ef', dim: '#e3b5a8' },
  // Ultraviolet stage light on a wooden stage.
  stage:    { name: 'Music',          felt: '#2f2186', felt2: '#170f48', table: '#2d1e18', table2: '#170e0b', gold: '#8deeff', ink: '#f6f3ff', dim: '#b6abea' },
  // Beige plastic and a green screen.
  crt:      { name: 'Retro Tech',     felt: '#4f4638', felt2: '#29241b', table: '#0e311e', table2: '#071c10', gold: '#8dffa6', ink: '#faf6ea', dim: '#c8bca3' },
  // A blue kitchen and a maple table.
  gingham:  { name: 'Breakfast',      felt: '#335680', felt2: '#1a2e47', table: '#432411', table2: '#241308', gold: '#ffe9a0', ink: '#fbfaf2', dim: '#c9dbef' },
  // Racing red over asphalt.
  track:    { name: 'Racing',         felt: '#8a0f19', felt2: '#47070c', table: '#2b2e34', table2: '#17191d', gold: '#ffe34a', ink: '#fff7f5', dim: '#f0b7b4' },
  // Pasture outside, old barn boards inside.
  hay:      { name: 'Farm',           felt: '#355f1c', felt2: '#1b330d', table: '#3d1b12', table2: '#210e09', gold: '#ffe9a6', ink: '#fbfaec', dim: '#c3d8ab' },
  // Silver walls, gold trim and a table the colour of five to midnight. The
  // walls were champagne first, which beside a dark table was Halloween again.
  gala:     { name: "New Year's",     felt: '#4c4f66', felt2: '#272938', table: '#14142e', table2: '#0a0a19', gold: '#ffdb70', ink: '#fbfaff', dim: '#c8cbe0' },
  // Mauve plaster and a slate worktop.
  gallery:  { name: 'Art Studio',     felt: '#6e4360', felt2: '#3a2233', table: '#1d3231', table2: '#0f1c1b', gold: '#ffdc92', ink: '#fff7fb', dim: '#dfbdd1' },
  // Emerald, with a night sky for the rainbow to stand on.
  emerald:  { name: "St. Patrick's Day", felt: '#0a5a33', felt2: '#04301a', table: '#172a4c', table2: '#0b162a', gold: '#ffd968', ink: '#f6fff6', dim: '#a9dcbc' },
  // Olive canvas and the sky over it, trimmed in embers.
  campsite: { name: 'Camping',        felt: '#4b4f1f', felt2: '#282a0e', table: '#14243f', table2: '#0a1324', gold: '#ffb866', ink: '#fbf8ea', dim: '#c9cb9b' },
  // Streamer turquoise over a grape tablecloth.
  party:    { name: 'Birthday',       felt: '#0a6478', felt2: '#043541', table: '#381a58', table2: '#1f0d33', gold: '#ffe566', ink: '#f7feff', dim: '#aee0ea' },
  // Glasshouse green and a plum counter, tied up in pink.
  florist:  { name: 'Flower Shop',    felt: '#27604c', felt2: '#123428', table: '#451b38', table2: '#270e1f', gold: '#ffbcd6', ink: '#f8fff9', dim: '#c6e6d8' },
  // Hot sand and the water past it.
  shore:    { name: 'Beach Day',      felt: '#746222', felt2: '#3f350f', table: '#0d4460', table2: '#062636', gold: '#fff1a3', ink: '#fffaf0', dim: '#f3e4c4' },
  // Cotton-candy walls and a summer night.
  midway:   { name: 'County Fair',    felt: '#87286f', felt2: '#48113a', table: '#132c50', table2: '#0a182e', gold: '#ffdc4f', ink: '#fff6fd', dim: '#eab6dc' },
  // A blue corridor, a chalkboard, and bus yellow for the trim.
  chalk:    { name: 'Back to School', felt: '#33508c', felt2: '#1a2b50', table: '#1d3f34', table2: '#0f241d', gold: '#ffd84f', ink: '#f7faff', dim: '#c6d5f3' },
  // Morning mist over the forest floor, trimmed in toadstool.
  mist:     { name: 'Woodland',       felt: '#475d69', felt2: '#25333a', table: '#22371a', table2: '#121f0d', gold: '#ffc9ae', ink: '#fbfdf8', dim: '#d0dde2' },
  // Amber, with the jungle inside it.
  amber:    { name: 'Dinosaurs',      felt: '#8a4b08', felt2: '#4a2703', table: '#233f17', table2: '#12240b', gold: '#ffe58a', ink: '#fffaee', dim: '#f3d6ac' },
  // Mars out of the window, and the dark beyond it.
  mars:     { name: 'Space',          felt: '#86371f', felt2: '#471a0c', table: '#11152f', table2: '#080a19', gold: '#a6ecff', ink: '#fff8f4', dim: '#f3c6b6' },
  // A lagoon over the planks of the deck.
  lagoon:   { name: 'Pirates',        felt: '#0a6470', felt2: '#04353c', table: '#38210f', table2: '#1e1107', gold: '#ffd766', ink: '#f6ffff', dim: '#b3e2e6' },
  // Royal purple hangings over bare stone.
  throne:   { name: 'Castle',         felt: '#59287a', felt2: '#2f1343', table: '#35302c', table2: '#1b1816', gold: '#ffdc80', ink: '#fdf8ff', dim: '#dcc0ea' },
  // Frost on the window, a clear night outside, firelight for the trim.
  frost:    { name: 'Winter Cabin',   felt: '#3b6585', felt2: '#1e374a', table: '#1c2350', table2: '#0e122c', gold: '#ffe0ac', ink: '#fafdff', dim: '#dbeaf5' },
  // An oil-stained floor and a mechanic's blue overalls.
  bench:    { name: 'Garage',         felt: '#5b564a', felt2: '#2f2c25', table: '#122f5c', table2: '#091a35', gold: '#ffb84a', ink: '#fdfaf2', dim: '#d8d0bd' },
  // Station brick and a dark green carriage, with brass for the trim.
  depot:    { name: 'Train Station',  felt: '#74301f', felt2: '#3d170e', table: '#12382c', table2: '#091f18', gold: '#f8d27a', ink: '#fff8f2', dim: '#ecc0ad' },
  // The big lake, with pines along the shore.
  lake:     { name: 'Up North',       felt: '#0f5a8c', felt2: '#062f4c', table: '#22371c', table2: '#121f0e', gold: '#ffd09a', ink: '#f6fcff', dim: '#b8dcf2' },
  // Bubblegum walls over a grape counter, trimmed in mint.
  gum:      { name: 'Candy Shop',     felt: '#a02c68', felt2: '#571437', table: '#32154f', table2: '#1b0a2d', gold: '#a8ffdc', ink: '#fff7fc', dim: '#f6c4de' },
  // Dry grass, and red earth under it.
  savanna:  { name: 'Circus',         felt: '#2a3a92', felt2: '#121a4e', table: '#5a1030', table2: '#2e0616', gold: '#ffd76a', ink: '#fffbee', dim: '#d2d4f2' },
  // Library green, a leather table and lamplight.
  library:  { name: 'Reading Nook',   felt: '#2a5546', felt2: '#142c24', table: '#40200f', table2: '#221007', gold: '#ffcf8a', ink: '#fbfdf6', dim: '#c0dccf' },
  // Mint tile, and a cherry-red booth.
  chrome:   { name: 'Diner',            felt: '#0f6d67', felt2: '#063a36', table: '#4c1020', table2: '#29070f', gold: '#ffeeb0', ink: '#f6fffd', dim: '#cdf3ee' },
  // Velvet curtains, and the lights just gone down.
  cinema:   { name: 'Movie Night',      felt: '#6c1236', felt2: '#38071a', table: '#1b1f30', table2: '#0c0f19', gold: '#ffe28a', ink: '#fff6f8', dim: '#eab4c6' },
  // Sun through the leaves, over a slow river.
  canopy:   { name: 'Rainforest',       felt: '#476a12', felt2: '#233707', table: '#0d3c4c', table2: '#051f28', gold: '#ffe25a', ink: '#fbfff0', dim: '#d2e6a8' },
  // Sandstone and lapis.
  nile:     { name: 'Ancient Egypt',    felt: '#7a5320', felt2: '#402a0e', table: '#14296c', table2: '#08143a', gold: '#ffdc66', ink: '#fffaee', dim: '#f5e2bc' },
  // Safety orange over steel.
  hazard:   { name: 'Construction Site',  felt: '#96420a', felt2: '#502103', table: '#2a313c', table2: '#14181f', gold: '#ffe34a', ink: '#fff9f2', dim: '#f6d0ae' },
  // Under the bed after dark, with something glowing.
  undrbed:  { name: 'Little Monsters',  felt: '#4b3098', felt2: '#261650', table: '#0d3f44', table2: '#052225', gold: '#c0ff66', ink: '#fbf8ff', dim: '#d0c4f4' },
  // Lights out, black lights on, over polished maple.
  lanes:    { name: 'Bowling Alley',    felt: '#1e2a86', felt2: '#0e1548', table: '#4c2610', table2: '#291306', gold: '#ff9ae2', ink: '#f8f8ff', dim: '#bcc6f6' },
  // Brushed steel, and a circuit board for a table.
  circuit:  { name: 'Robots',           felt: '#43536a', felt2: '#232d3b', table: '#0a3a26', table2: '#042015', gold: '#74ffe6', ink: '#f8fcff', dim: '#cbd8e8' },
  // Bathroom blue, and a plum bath mat.
  bubbles:  { name: 'Bath Time',        felt: '#1f6488', felt2: '#0d364c', table: '#46204a', table2: '#260f29', gold: '#ffec7a', ink: '#f6fdff', dim: '#c2e4f4' },
  // An office after midnight, blinds half shut.
  noir:     { name: 'Detective',        felt: '#3a352e', felt2: '#1e1b17', table: '#18243a', table2: '#0b121f', gold: '#ffd27a', ink: '#fbf7ee', dim: '#c8bda8' },
  // Something purple in the air and something green in the drains.
  beaker:   { name: 'Mad Science',      felt: '#6a1c62', felt2: '#380c34', table: '#0f2e1c', table2: '#06190e', gold: '#b4ff5a', ink: '#fff6fe', dim: '#eab8e4' },
  // Moss on the crypt, and candlelight on black plum.
  crypt:    { name: 'Classic Monsters', felt: '#2f4c40', felt2: '#172821', table: '#2f1029', table2: '#180714', gold: '#ffbe6a', ink: '#f6fff8', dim: '#bcd8c8' },
  // A teal parlour, and the walnut table everybody sews round.
  parlour:  { name: 'Quilting Bee',     felt: '#2c6470', felt2: '#123440', table: '#3a1e14', table2: '#1b100c', gold: '#ffd27a', ink: '#fffaf0', dim: '#c0dedb' },
  // The same quilters, out on the porch: barn red and a dark green floor.
  porch:    { name: 'Quilting Bee 2',   felt: '#7c3440', felt2: '#40161e', table: '#1e3420', table2: '#0e1c10', gold: '#ffdc8c', ink: '#fffaf4', dim: '#f0cfc4' },
  // The same quilters again, with the windows open in October.
  orchard:  { name: 'Quilting Bee 3',   felt: '#6a5a1e', felt2: '#342c0c', table: '#2c1430', table2: '#160818', gold: '#ffd86a', ink: '#fffcee', dim: '#ece0b0' },
  // And by lamplight, with the big one on the frame.
  lamplit:  { name: 'Quilting Bee 4',   felt: '#38387c', felt2: '#1a1a42', table: '#241c20', table2: '#100c0e', gold: '#ffdc8c', ink: '#fbfaff', dim: '#ccccf4' },
  // Deep in the woods, just as it gets dark.
  // Teal-and-brass, for the tarot set. Teal rather than the charcoal an occult
  // palette wants, for the reason Card Room is wine and not black: a near-black
  // room swallows the Classic Casino spade, and any palette can be worn with
  // any set. Teal also separates from a black spade by HUE, where charcoal
  // separates only by lightness -- which is the failure this avoids.
  candle:   { name: 'The Reading',    felt: '#07211f', felt2: '#041513', table: '#143a3c', table2: '#0b2527', gold: '#c9a44c', ink: '#eef3f1', dim: '#92a8a4' },
  // For the rainbow set, which is such a mix of colour that a room with any
  // hue of its own fights it. This is the hardest palette in the game to get
  // right: every other one can separate a symbol from the table by hue, and
  // this one has only lightness. The table is deliberately mid — dark enough
  // that pale symbols read, light enough that the Classic Casino spade does.
  grey:     { name: 'Rainbow',       felt: '#16181a', felt2: '#0b0c0d', table: '#303438', table2: '#1d2023', gold: '#dfe4e8', ink: '#f6f8f9', dim: '#a3abb2' },
  // For the elements: sky, water and wet stone. Blue-grey rather than the
  // violet Dreamy Nights already owns.
  storm:    { name: 'Elements',       felt: '#0e1821', felt2: '#070d13', table: '#1d3140', table2: '#111f2a', gold: '#8fc6e8', ink: '#eef4f8', dim: '#93a7b5' },
  // For the German/Swiss set: loden, the Bavarian hunting wool. Yellow-green
  // and duller, which is what keeps it clear of Casino Green -- that one is a
  // blue-green emerald, and the two read as different rooms rather than two
  // goes at the same one.
  loden:    { name: 'Acorns & Bells', felt: '#1b2014', felt2: '#0e1109', table: '#2f3a22', table2: '#1c2415', gold: '#c7a35a', ink: '#f2f4ea', dim: '#a3ab92' },
  wallppr:  { name: 'Grandma\'s House', felt: '#3a2a2e', felt2: '#20161a', table: '#5a3c40', table2: '#3c262a', gold: '#f0c060', ink: '#fff4ea', dim: '#d2b4ac' },
  aida:     { name: 'Cross-Stitch', felt: '#481c34', felt2: '#280e1c', table: '#743054', table2: '#4c1e36', gold: '#f6cc84', ink: '#fff2f6', dim: '#d8a8bc' },
  midblvd:  { name: 'Neon Signs', felt: '#160c26', felt2: '#090412', table: '#26123e', table2: '#160a26', gold: '#ff6ac8', ink: '#f8f0ff', dim: '#b49cd0' },
  crate:    { name: 'Fruit Stand', felt: '#33301a', felt2: '#1b1a0c', table: '#55501f', table2: '#383512', gold: '#ffc84a', ink: '#fffbe8', dim: '#c8c49a' },
  teaprty:  { name: 'Wonderland', felt: '#1c2a4e', felt2: '#0d1530', table: '#2c4a78', table2: '#1a2e52', gold: '#ffce5a', ink: '#f2f6ff', dim: '#a4b4dc' },
  feeder:   { name: 'Backyard Birds', felt: '#28402c', felt2: '#142416', table: '#30606a', table2: '#1c3c44', gold: '#ffcc60', ink: '#f4fff4', dim: '#a8c8b0' },
  dawnlk:   { name: 'Tackle Box', felt: '#28382e', felt2: '#141f18', table: '#48604a', table2: '#2c3e2e', gold: '#ff9a4a', ink: '#f4fbf2', dim: '#b2c6ae' },
  chapel:   { name: 'Stained Glass', felt: '#221a34', felt2: '#100b1c', table: '#38305c', table2: '#211a3a', gold: '#f8c84a', ink: '#f6f2ff', dim: '#b4a8d0' },
  krewe:    { name: 'Mardi Gras', felt: '#2e1244', felt2: '#170824', table: '#4a2070', table2: '#2e1248', gold: '#ffd03a', ink: '#fff6e0', dim: '#c4a0dc' },
  torches:  { name: 'Tiki Night', felt: '#40141a', felt2: '#22080c', table: '#6e3410', table2: '#44200a', gold: '#ffb43a', ink: '#fff2e4', dim: '#dca898' },
  enamel:   { name: 'Baking Day', felt: '#1a3a3a', felt2: '#0c1f20', table: '#2c5e5c', table2: '#193c3c', gold: '#ffd25a', ink: '#f2fffc', dim: '#a0c8c2' },
  clothln:  { name: 'Laundry Day', felt: '#24406a', felt2: '#122440', table: '#3c64a0', table2: '#24406c', gold: '#ffe07a', ink: '#f4faff', dim: '#acc6ea' },
  fjord:    { name: 'Vikings', felt: '#262c34', felt2: '#12161b', table: '#5a3430', table2: '#381e1c', gold: '#f0b450', ink: '#f4f6fa', dim: '#b4b8c0' },
  aida2:    { name: 'Cross-Stitch 2', felt: '#2a3a5c', felt2: '#141e34', table: '#8a5a34', table2: '#5c3a20', gold: '#ffd884', ink: '#f4f8ff', dim: '#b4c4e0' },
  novdawn:  { name: 'Deer Hunting', felt: '#46525c', felt2: '#232c34', table: '#665a30', table2: '#3a3216', gold: '#ffb054', ink: '#fff8ee', dim: '#d8c6b0' },
  p_mi:     { name: 'Michigan', felt: '#0e3f48', felt2: '#062228', table: '#8a6c1c', table2: '#5a450e', gold: '#ffd84a', ink: '#f2fcff', dim: '#a4ccd2' },
  p_oh:     { name: 'Ohio', felt: '#444850', felt2: '#22252b', table: '#7a1c28', table2: '#4c0c16', gold: '#ffd884', ink: '#fff6ee', dim: '#ecccc4' },
  p_in:     { name: 'Indiana', felt: '#2c3a7a', felt2: '#141c44', table: '#77530f', table2: '#553808', gold: '#ffe07a', ink: '#fffaf0', dim: '#ecdcb8' },
  p_il:     { name: 'Illinois', felt: '#584624', felt2: '#2c2210', table: '#28508a', table2: '#12305c', gold: '#ffd06a', ink: '#f4f8ff', dim: '#c4d4ec' },
  p_wi:     { name: 'Wisconsin', felt: '#22563e', felt2: '#102e20', table: '#86221a', table2: '#48120c', gold: '#ffd84a', ink: '#fff8f0', dim: '#f4d2c0' },
  p_mn:     { name: 'Minnesota', felt: '#4a5a66', felt2: '#26313a', table: '#24564e', table2: '#1c3a50', gold: '#ffe08a', ink: '#f4fffc', dim: '#c4e0da' }
};

// Every set is a plain table of six painters, the default included. It used to
// be a null meaning "fall through to a built-in if/else chain", which made the
// default the one set that could not be reasoned about like the others.
// `names` is what the slot paytable calls each index. Without it the table read
// "Cherry x 3" beside a drawn heart as soon as a set was on.
const SYMBOLSETS = {
  classic: { name: 'Fruit Machine',  paint: {},
             dice: { mat: 'plain', shape: 'round', rx: 20, face: '#f7f1df', side: '#cbbf9f', pip: '#b3202c', edge: '#5b4a33', held: '#ffd76a', heldSide: '#c08a1c', heldPip: '#6b0f16' },
             names: ['Cherry', 'Lemon', 'Clover', 'Grapes', 'Horseshoe', 'Diamond'] },
  dreamy:  { name: 'Dreamy Nights',  paint: {},
             dice: { mat: 'night', shape: 'star', rx: 24, face: '#2b2768', side: '#17143f', pip: '#ffe9a3', edge: '#b9b2f2', held: '#d8c6ff', heldSide: '#9a83d6', heldPip: '#2a1a5e' },
             names: ['Crescent', 'Moon', 'Constellation', 'Star', 'Comet', 'Planet'] },
  desert:  { name: 'Desert Sunset',  paint: {},
             dice: { mat: 'strata', shape: 'ring', rx: 14, face: '#e0a16c', side: '#a35c33', pip: '#07474f', edge: '#5a2a14', held: '#52d3c4', heldSide: '#1d8f8a', heldPip: '#5a2308' },
             names: ['Cactus', 'Sunset', 'Badge', 'Skull', 'Wheel', 'Arrowhead'] },
  casino:  { name: 'Card Room',      paint: {},
             dice: { mat: 'clear', shape: 'round', rx: 7, face: '#c91f33', side: '#86101f', pip: '#ffffff', edge: '#ffb3bb', held: '#fff1f2', heldSide: '#d9a4aa', heldPip: '#c0152a' },
             names: ['Hearts', 'Diamonds', 'Clubs', 'Spades', 'Bell', 'Chip'] },
  // Index order IS the pay ladder -- 6, 15, 15, 60, 70, 95 -- so the set is
  // ordered by material: glass, paper, wood, silver, gold, money. Money on top,
  // in a casino. Index 0 also carries the two-of-a-kind rule, which here reads
  // "two eyes".
  tarot:   { name: 'The Reading',    paint: {},
             dice: { mat: 'frame', shape: 'spark', rx: 12, face: '#f1e3c4', side: '#b99a63', pip: '#6a1630', edge: '#4a2a12', held: '#6a1630', heldSide: '#3a0a19', heldPip: '#ffdf94' },
             names: ['Eye', 'Card', 'Wands', 'Sword', 'Cups', 'Pentacles'] },
  // Six shapes carrying six colours. A set told apart by colour ALONE would be
  // the one set here that fails a colour-blind player, and red and green sit
  // next to each other in it -- so each hue gets a silhouette of its own and
  // the colour is reinforcement, as it is everywhere else. The six were
  // measured before any of them was drawn: the closest pair is circle against
  // square at 1.74px, comfortably clear, and oval beat every alternative
  // suggested for it.
  rainbow: { name: 'Rainbow',        paint: {},
             dice: { mat: 'plain', shape: 'round', rx: 26, face: '#ffffff', side: '#c3c9cf', pip: '#16181a', pips: ['#d81f3a', '#c65400', '#8f7000', '#1c8a3c', '#1c6fd0', '#8436cf'], edge: '#30353a', held: '#24282d', heldSide: '#0c0e10', heldPip: '#ffffff', heldPips: ['#ff7080', '#ff9d4a', '#ffe04a', '#5fdc7c', '#6cb8ff', '#c795ff'] },
             names: ['Circle', 'Square', 'Triangle', 'Diamond', 'Cross', 'Oval'] },
  element: { name: 'Elements',       paint: {},
             dice: { mat: 'ice', shape: 'drop', rx: 16, face: '#c8e8f7', side: '#7fb3d1', pip: '#0d4c94', edge: '#23506b', held: '#5a1408', heldSide: '#2e0803', heldPip: '#ffb347' },
             names: ['Lightning', 'Water', 'Air', 'Earth', 'Ice', 'Fire'] },
  // The German and Swiss suits, which share a deck family: acorns, leaves,
  // hearts and bells are German, shields and roses Swiss. Ordered by material
  // the way tarot is -- foliage, a nut, a flower, the one red symbol, metal,
  // heraldry. Measured before drawing: the six sit 2.05px apart at their
  // closest (acorn against leaf), and both variants tried were worse.
  german:  { name: 'Acorns & Bells', paint: {},
             dice: { mat: 'wood', shape: 'ring', rx: 16, face: '#d29a55', side: '#8d5a26', pip: '#3b1f08', edge: '#3b1f08', held: '#fff0b8', heldSide: '#d0a13a', heldPip: '#3b1f08' },
             names: ['Leaves', 'Acorns', 'Roses', 'Hearts', 'Bells', 'Shields'] },
  // The flower cards: a real deck family, like Acorns & Bells, so the six go
  // together without the coherence having to be invented. Six of the twelve
  // months, chosen for silhouette rather than fame.
  //
  // The CRANE, not the moon, although the moon card is the better known
  // image: Dreamy Nights already owns a moon and a crescent, and a player
  // collecting sets would meet the same picture twice. Nothing else in the
  // game is a bird. Cherry is in and plum is out for the same reason in
  // miniature -- at 44px a five-petal plum and a five-petal cherry are one
  // symbol drawn twice, so the set keeps the one with notched petals.
  hanafuda:{ name: 'Hanafuda',       paint: {},
             dice: { mat: 'lacquer', shape: 'plum', rx: 18, face: '#1f1413', side: '#0b0605', pip: '#f2c04e', edge: '#d9a441', held: '#c3241f', heldSide: '#7d110e', heldPip: '#fff0c4' },
             names: ['Pine', 'Cherry', 'Wisteria', 'Iris', 'Maple', 'Crane'] },
  // Objects off a Victorian table, drawn as a set rather than found as one.
  // These six started as candidates to replace The Reading's hand; five of
  // them turned out to go together, and the crystal ball -- which failed in
  // that set for being a second circle beside the pentacle -- is fine here,
  // where there is no coin.
  //
  // Measured AGAINST EACH OTHER, which is the test for a set and which the
  // first pass skipped: widths 86% to 111% of the set's own average, closest
  // silhouette pair 62.5% (Hourglass/Crystal), measured with the rim excluded.
  goth:    { name: 'Goth',           paint: {},
             dice: { mat: 'facet', shape: 'gem', rx: 6, face: '#352a40', side: '#17101e', pip: '#dfe3ea', edge: '#9c8fae', held: '#d5dae2', heldSide: '#8d93a0', heldPip: '#3b1a52' },
             // Only the moth needs a rim now. The key was redrawn in bright
             // silver and the raven in slate with an outline of its own, and
             // both hold 3:1 on every table without one.
             halo: { 4: 'rgba(214,190,232,.70)' },
             names: ['Candle', 'Key', 'Raven', 'Hourglass', 'Moth', 'Crystal'] },
  // The MUSHROOM is not a vegetable, and it is here for silhouette. Every
  // other candidate for the sixth -- beet, pepper, aubergine, onion -- is
  // another round thing, and the set already spends two slots on round with
  // the tomato and the potato. A cap on a stem is the one outline in the
  // running that nothing else here approaches.
  veg:     { name: 'Veggie Garden',  paint: {},
             dice: { mat: 'leaf', shape: 'pea', rx: 24, face: '#24582c', side: '#123518', pip: '#b9ea5c', edge: '#8fc46a', held: '#f4efdc', heldSide: '#c0b68e', heldPip: '#2f7d26' },
             names: ['Carrot', 'Tomato', 'Corn', 'Peas', 'Potato', 'Mushroom'] },
  // On sale all year at the ordinary price. A look that is only there until a
  // date is the pressure this game was made to leave out.
  xmas:    { name: 'Christmas',      paint: {},
             dice: { mat: 'icing', shape: 'round', rx: 22, face: '#a65a24', side: '#6b3410', pip: '#fffaf2', edge: '#f8e6cf', held: '#1c6b41', heldSide: '#0d3f24', heldPip: '#ffffff' },
             names: ['Present', 'Holly', 'Candy cane', 'Snowman', 'Ornament', 'Gingerbread'] },
  sewing:  { name: 'Sewing Box',     paint: {},
             dice: { mat: 'stitch', shape: 'button', rx: 18, face: '#2c5a86', side: '#16344f', pip: '#fff1d6', edge: '#a9cbe6', held: '#f7c9d2', heldSide: '#c98695', heldPip: '#7a1f3d' },
             names: ['Button', 'Thread', 'Scissors', 'Pincushion', 'Thimble', 'Tape measure'] },
  dressup: { name: 'Dress-Up',       paint: {},
             dice: { mat: 'quilt', shape: 'pea', rx: 24, face: '#c9166f', side: '#7d0a43', pip: '#fff6fb', edge: '#ffb3da', held: '#ffe4f2', heldSide: '#d99bbd', heldPip: '#a80f5b' },
             names: ['Hair dryer', 'Hairbrush', 'Lipstick', 'Compact', 'Handbag', 'Sunglasses'] },
  office:  { name: 'Office',         paint: {},
             dice: { mat: 'note', shape: 'pea', rx: 5, face: '#ffe15c', side: '#c9a21d', pip: '#b3132b', edge: '#7a5c06', held: '#1c579f', heldSide: '#0d3263', heldPip: '#fff3b8' },
             names: ['Paper clip', 'Pen', 'Legal pad', 'Tape', 'Stapler', 'Coffee'] },
  // Almost everything baked is brown, so three of the six are iced.
  bakery:  { name: 'Bakery',         paint: {},
             dice: { mat: 'drip', shape: 'ring', rx: 22, face: '#ff9cc6', side: '#c78a4e', pip: '#4a1d0e', edge: '#fff0d8', held: '#4d2412', heldSide: '#2a1006', heldPip: '#ffd9e8' },
             names: ['Cupcake', 'Donut', 'Pretzel', 'Croissant', 'Cherry pie', 'Macaron'] },
  // No plain heart: three other sets have one. The dice carry them, and the
  // box of chocolates comes in one.
  love:    { name: "Valentine's",    paint: {},
             dice: { mat: 'icing', shape: 'heart', rx: 24, face: '#ffe6ea', side: '#d99aa8', pip: '#c01238', edge: '#e0607f', held: '#b50f36', heldSide: '#6b061d', heldPip: '#ffffff' },
             names: ['Rose', 'Love letter', 'Chocolates', 'Bow and arrow', 'Teddy bear', 'Ring'] },
  // No chocolate bar: it is the same shape as the BAR special.
  easter:  { name: 'Easter',         paint: {},
             dice: { mat: 'pastel', shape: 'bean', rx: 26, face: '#fff8e2', side: '#cbb98c', pip: '#b8175a', pips: ['#b8175a', '#6d35bd', '#0f5cab', '#1a6e35', '#a34200', '#a80f2c'], edge: '#b79ad6', held: '#56298a', heldSide: '#2f1152', heldPip: '#ffe98c' },
             names: ['Egg', 'Bunny', 'Basket', 'Chick', 'Tulip', 'Jelly beans'] },
  pets:    { name: 'Pets',           paint: {},
             dice: { mat: 'plain', shape: 'paw', rx: 22, face: '#fbeed6', side: '#c9ab7c', pip: '#5f3212', edge: '#8a5a2c', held: '#24507a', heldSide: '#12304c', heldPip: '#ffe9c4' },
             names: ['Cat', 'Dog', 'Bird', 'Goldfish pair', 'Snake', 'Beetle'] },
  july:    { name: '4th of July',    paint: {},
             dice: { mat: 'bunting', shape: 'star', rx: 14, face: '#1c2f73', side: '#0e1a45', pip: '#ffffff', edge: '#c9d6ff', held: '#b0162b', heldSide: '#6b0a18', heldPip: '#ffffff' },
             names: ['Rocket', 'Top hat', 'Ice pop', 'Hot dog', 'Drum', 'Watermelon'] },
  thanks:  { name: 'Thanksgiving',   paint: {},
             dice: { mat: 'weave', shape: 'ring', rx: 16, face: '#d9a565', side: '#8f5c24', pip: '#650a1c', edge: '#5a3510', held: '#74102a', heldSide: '#400615', heldPip: '#ffdf9c' },
             names: ['Turkey', 'Pumpkin', 'Pumpkin pie', 'Wishbone', 'Cranberry sauce', 'China plate'] },
  yard:    { name: 'Yard Work',      paint: {},
             dice: { mat: 'grass', shape: 'daisy', rx: 18, face: '#2c6a27', side: '#173d14', pip: '#ffffff', edge: '#a4dc7c', held: '#1a6aa0', heldSide: '#0c3f63', heldPip: '#ffffff' },
             names: ['Lawn mower', 'Watering can', 'Wheelbarrow', 'Shovel', 'Sunflower', 'Gnome'] },
  hween:   { name: 'Halloween',      paint: {},
             dice: { mat: 'web', shape: 'ghost', rx: 18, face: '#3f2070', side: '#220f42', pip: '#ffffff', edge: '#b795f2', held: '#1f6128', heldSide: '#0e3414', heldPip: '#f4ffe0' },
             names: ["Jack-o'-lantern", 'Ghost', 'Bat', 'Witch hat', 'Candy corn', 'Cauldron'] },
  sea:     { name: 'Under the Sea',  paint: {},
             dice: { mat: 'waves', shape: 'star', rx: 22, face: '#f5e2b8', side: '#c4a066', pip: '#a82c1a', edge: '#8a6a34', held: '#0d5277', heldSide: '#062f47', heldPip: '#ffe2a8' },
             names: ['Octopus', 'Seahorse', 'Crab', 'Sea turtle', 'Shell', 'Anchor'] },
  music:   { name: 'Music',          paint: {},
             dice: { mat: 'plain', shape: 'note', rx: 14, face: '#1b1b24', side: '#08080c', pip: '#fffbea', edge: '#c9c4e8', held: '#fbf8ea', heldSide: '#c2bda6', heldPip: '#1b1b24' },
             names: ['Guitar', 'Piano', 'Music note', 'Trumpet', 'Microphone', 'Headphones'] },
  retro:   { name: 'Retro Tech',     paint: {},
             dice: { mat: 'scan', shape: 'pixel', rx: 8, face: '#e2d8be', side: '#a8997a', pip: '#1d4a30', edge: '#6a5d42', held: '#0b2f1b', heldSide: '#041a0d', heldPip: '#8dffa6' },
             names: ['Floppy disk', 'Computer', 'Mouse', 'Cassette', 'Joystick', 'Brick phone'] },
  bfast:   { name: 'Breakfast',      paint: {},
             dice: { mat: 'drip', shape: 'ring', rx: 24, face: '#f5cf8e', side: '#b9762c', pip: '#2b2a78', edge: '#a8581a', held: '#33307f', heldSide: '#1a184a', heldPip: '#ffe9a0' },
             names: ['Fried egg', 'Bacon', 'Pancakes', 'Waffle', 'Toast', 'Orange juice'] },
  // No tire: with the watch and the wheel it would have been a third disc. It
  // is the coin instead.
  racing:  { name: 'Racing',         paint: {},
             dice: { mat: 'check', shape: 'tire', rx: 12, face: '#fbfbfb', side: '#b5bac2', pip: '#17181c', edge: '#3a3f48', held: '#b81424', heldSide: '#6b0711', heldPip: '#ffffff' },
             names: ['Helmet', 'Checkered flag', 'Steering wheel', 'Race car', 'Trophy', 'Stopwatch'] },
  farm:    { name: 'Farm',           paint: {},
             dice: { mat: 'planks', shape: 'egg', rx: 10, face: '#9c2a1c', side: '#5a130b', pip: '#fff6e2', edge: '#f7ead2', held: '#2d6a24', heldSide: '#143a0f', heldPip: '#fff6e2' },
             names: ['Cow', 'Pig', 'Rooster', 'Barn', 'Tractor', 'Milk can'] },
  newyear: { name: "New Year's",     paint: {},
             dice: { mat: 'night', shape: 'spark', rx: 20, face: '#1b1a3c', side: '#0b0a1e', pip: '#ffd968', edge: '#e6c878', held: '#f8e6b4', heldSide: '#c2a156', heldPip: '#3a1f6e' },
             names: ['Champagne', 'Midnight clock', 'Party horn', 'Disco ball', 'Firework', 'Glasses'] },
  studio:  { name: 'Art Studio',     paint: {},
             dice: { mat: 'plain', shape: 'splat', rx: 10, face: '#262b33', side: '#11141a', pip: '#ffffff', pips: ['#ff7a80', '#ffa24a', '#ffe04a', '#6ae07f', '#6cb8ff', '#d09bff'], edge: '#c9d1da', held: '#fdfaf2', heldSide: '#c9c0a8', heldPip: '#262b33', heldPips: ['#c81e36', '#a84a00', '#7a6200', '#18763a', '#1a62bd', '#7a30c0'] },
             names: ['Palette', 'Paint tube', 'Crayon', 'Paintbrush', 'Easel', 'Paint can'] },
  stpat:   { name: "St. Patrick's Day", paint: {},
             dice: { mat: 'plain', shape: 'clover', rx: 20, face: '#0f6b3a', side: '#063b1e', pip: '#fdfff0', edge: '#8fe0a8', held: '#fff6da', heldSide: '#cdbb84', heldPip: '#0f6b3a' },
             names: ['Pot of gold', 'Rainbow', 'Leprechaun hat', 'Harp', 'Shamrock', 'Fiddle'] },
  camping: { name: 'Camping',        paint: {},
             dice: { mat: 'canvas', shape: 'pine', rx: 12, face: '#e9d9b0', side: '#a88f58', pip: '#24502c', edge: '#8a6a34', held: '#b3431c', heldSide: '#66220a', heldPip: '#fff6e0' },
             names: ['Tent', 'Campfire', 'Lantern', "S'more", 'Sleeping bag', 'Compass'] },
  bday:    { name: 'Birthday',       paint: {},
             dice: { mat: 'sprinkles', shape: 'balloon', rx: 24, face: '#fff6fd', side: '#d3b2d6', pip: '#c81e6a', pips: ['#d0244a', '#1c62cc', '#7a35c4', '#0d7446', '#a84600', '#b81a86'], edge: '#e59ad6', held: '#5326a4', heldSide: '#2c1062', heldPip: '#ffffff' },
             names: ['Cake', 'Balloon', 'Party hat', 'Pi\u00f1ata', 'Ice cream', 'Crown'] },
  flower:  { name: 'Flower Shop',    paint: {},
             dice: { mat: 'vine', shape: 'bfly', rx: 18, face: '#fbe3ec', side: '#c896ab', pip: '#8a1f58', edge: '#3f8a5c', held: '#1f5a3e', heldSide: '#0c3121', heldPip: '#ffd9e6' },
             names: ['Bouquet', 'Butterfly', 'Honeybee', 'Daisy pot', 'Bow', 'Ladybug'] },
  beach:   { name: 'Beach Day',      paint: {},
             dice: { mat: 'towel', shape: 'sun', rx: 16, face: '#dff6fb', side: '#8fc3d2', pip: '#b03a06', edge: '#2aa6c4', held: '#f2683c', heldSide: '#9c3413', heldPip: '#2a0d04' },
             names: ['Sandcastle', 'Beach ball', 'Flip-flops', 'Umbrella', 'Sunscreen', 'Bucket'] },
  fair:    { name: 'County Fair',    paint: {},
             dice: { mat: 'awning', shape: 'flag', rx: 12, face: '#fff8e4', side: '#cdb98a', pip: '#1c3f8f', edge: '#d8303c', held: '#5b1f8a', heldSide: '#300c4e', heldPip: '#ffe45a' },
             names: ['Ferris wheel', 'Popcorn', 'Cotton candy', 'Carousel horse', 'Prize ribbon', 'Tickets'] },
  school:  { name: 'Back to School', paint: {},
             dice: { mat: 'ruled', shape: 'apple', rx: 8, face: '#fdfdf6', side: '#c3cbd2', pip: '#c21d30', edge: '#8fb4d8', held: '#1f4a3c', heldSide: '#0d271f', heldPip: '#ffffff' },
             names: ['Apple', 'Pencil', 'School bus', 'Backpack', 'Ruler', 'Globe'] },
  woods:   { name: 'Woodland',       paint: {},
             dice: { mat: 'bark', shape: 'oakleaf', rx: 14, face: '#f0dcb8', side: '#a87f4e', pip: '#9a3412', edge: '#7a5228', held: '#2c5233', heldSide: '#12291a', heldPip: '#ffe0b0' },
             names: ['Fox', 'Owl', 'Skunk', 'Toadstool', 'Pinecone', 'Log cabin'] },
  dino:    { name: 'Dinosaurs',      paint: {},
             dice: { mat: 'scales', shape: 'track', rx: 20, face: '#dff5c0', side: '#8fb86a', pip: '#14532d', edge: '#4f9a3c', held: '#7a2a10', heldSide: '#401204', heldPip: '#ffe58a' },
             names: ['T. rex', 'Long-neck', 'Triceratops', 'Egg', 'Footprint', 'Volcano'] },
  space:   { name: 'Space',          paint: {},
             dice: { mat: 'hull', shape: 'orbit', rx: 16, face: '#e9eff8', side: '#9aa9c0', pip: '#1c3f9c', edge: '#7386a6', held: '#2a1d63', heldSide: '#120a36', heldPip: '#ffe27a' },
             names: ['Rocket', 'Ringed planet', 'Space helmet', 'Moon rover', 'Flying saucer', 'Satellite'] },
  pirate:  { name: 'Pirates',        paint: {},
             dice: { mat: 'route', shape: 'xmark', rx: 10, face: '#f3dfae', side: '#b08f4e', pip: '#b3151f', edge: '#8a6428', held: '#22304f', heldSide: '#0d1529', heldPip: '#ffd766' },
             names: ['Pirate ship', 'Treasure chest', 'Parrot', 'Spyglass', 'Pirate hat', "Ship's wheel"] },
  castle:  { name: 'Castle',         paint: {},
             dice: { mat: 'ashlar', shape: 'crown', rx: 8, face: '#ece6f0', side: '#a89cb4', pip: '#6a1f9a', edge: '#83769a', held: '#7a1428', heldSide: '#3c0610', heldPip: '#ffdc80' },
             names: ['Castle', 'Dragon', "Knight's helm", 'Potion', 'Torch', 'Hennin'] },
  winter:  { name: 'Winter Cabin',   paint: {},
             dice: { mat: 'knit', shape: 'flake', rx: 22, face: '#fbf3ea', side: '#cdb9a4', pip: '#1f5f9e', edge: '#d8434e', held: '#a81430', heldSide: '#560616', heldPip: '#ffffff' },
             names: ['Mitten', 'Cocoa', 'Sled', 'Ice skate', 'Snowflake', 'Knit hat'] },
  garage:  { name: 'Garage',           paint: {},
             halo: { 2: 'rgba(206,224,246,.75)' },
             dice: { mat: 'tread', shape: 'nut', rx: 12, face: '#e6ecf4', side: '#98a6ba', pip: '#c01c30', edge: '#6c7c94', held: '#1a3c78', heldSide: '#0a1c40', heldPip: '#ffc04a' },
             names: ['Wrench', 'Toolbox', 'Tire', 'Spark plug', 'Oil can', 'Gas pump'] },
  train:   { name: 'Train Station',    paint: {},
             dice: { mat: 'rails', shape: 'spoke', rx: 10, face: '#f6e8c8', side: '#b89a62', pip: '#1c5a44', edge: '#7a4a1c', held: '#7a1c1c', heldSide: '#3c0a0a', heldPip: '#ffdc80' },
             names: ['Steam engine', 'Caboose', "Conductor's cap", 'Pocket watch', 'Suitcase', 'Crossing sign'] },
  upnorth: { name: 'Up North',         paint: {},
             halo: { 3: 'rgba(206,230,246,.75)' },
             dice: { mat: 'birch', shape: 'fish', rx: 18, face: '#fbf8f0', side: '#c4b8a0', pip: '#0f5a9c', edge: '#4a4238', held: '#12466e', heldSide: '#06243c', heldPip: '#ffe08a' },
             names: ['Lighthouse', 'Canoe', 'Walleye', 'Loon', 'Lake freighter', 'Petoskey stone'] },
  candy:   { name: 'Candy Shop',       paint: {},
             dice: { mat: 'stripes', shape: 'sweet', rx: 26, face: '#fff4fa', side: '#e8a8c8', pip: '#d81c70', edge: '#f07ab0', held: '#5a1c9a', heldSide: '#2c0a54', heldPip: '#a8ffdc' },
             names: ['Lollipop', 'Gumball machine', 'Gummy bear', 'Chocolate bar', 'Taffy', 'Lemon drops'] },
  safari:  { name: 'Circus',           paint: {},
             dice: { mat: 'awning', shape: 'star', rx: 18, face: '#fff8ea', side: '#d8c4a8', pip: '#b01838', edge: '#e0304a', held: '#22308a', heldSide: '#0e1444', heldPip: '#ffd76a' },
             names: ['Lion', 'Elephant', 'Clown', 'Fire hoop', 'Big top', 'Cannon'] },
  nook:    { name: 'Reading Nook',     paint: {},
             dice: { mat: 'pages', shape: 'book', rx: 8, face: '#fdf3dc', side: '#bfa878', pip: '#1c6a4c', edge: '#a08250', held: '#6a1c34', heldSide: '#340a18', heldPip: '#ffdc9a' },
             names: ['Armchair', 'Books', 'Teapot', 'Reading glasses', 'Floor lamp', 'Cat'] },
  diner:   { name: 'Diner',            paint: {},
             dice: { mat: 'counter', shape: 'cap', rx: 22, face: '#ffffff', side: '#b4c0cc', pip: '#d8203a', edge: '#7c8ca0', held: '#0e6a64', heldSide: '#053632', heldPip: '#ffeeb0' },
             names: ['Burger', 'Fries', 'Milkshake', 'Soda', 'Ketchup', 'Diner sign'] },
  movie:   { name: 'Movie Night',      paint: {},
             dice: { mat: 'film', shape: 'play', rx: 8, face: '#f4f0e8', side: '#b0a898', pip: '#8a1440', edge: '#2a2e40', held: '#2a2e44', heldSide: '#10121e', heldPip: '#ffe28a' },
             names: ['Clapperboard', 'Film reel', 'Projector', '3D glasses', "Director's chair", 'Megaphone'] },
  jungle:  { name: 'Rainforest',       paint: {},
             dice: { mat: 'fern', shape: 'sprig', rx: 20, face: '#f2fbdc', side: '#a8c078', pip: '#1f7a34', edge: '#4a7a1c', held: '#0e4a5c', heldSide: '#052630', heldPip: '#c8f45a' },
             names: ['Toucan', 'Dart frog', 'Sloth', 'Panda', 'Jaguar', 'Monstera leaf'] },
  egypt:   { name: 'Ancient Egypt',    paint: {},
             dice: { mat: 'nile', shape: 'pyr', rx: 6, face: '#ffeebc', side: '#c89c4c', pip: '#1c3c94', edge: '#8a5c14', held: '#173080', heldSide: '#08164a', heldPip: '#ffdc66' },
             names: ['Pyramid', 'Sphinx', 'Scarab', "Pharaoh's mask", 'Camel', 'Papyrus'] },
  build:   { name: 'Construction Site',  paint: {},
             dice: { mat: 'hazard', shape: 'cone', rx: 10, face: '#fff2c8', side: '#c8a040', pip: '#b43602', edge: '#3a3420', held: '#343c4a', heldSide: '#161a22', heldPip: '#ffe34a' },
             names: ['Excavator', 'Dump truck', 'Hard hat', 'Traffic cone', 'Crane hook', 'Jackhammer'] },
  monster: { name: 'Little Monsters',  paint: {},
             dice: { mat: 'slime', shape: 'eyeball', rx: 28, face: '#f0ffd8', side: '#9ac46a', pip: '#5a2ec0', edge: '#5ab81c', held: '#43249a', heldSide: '#1e0c50', heldPip: '#c0ff66' },
             names: ['Stalky', 'Horns', 'Fuzzball', 'Puddle', 'Flutter', 'Chomper'] },
  bowl:    { name: 'Bowling Alley',    paint: {},
             dice: { mat: 'lane', shape: 'pin', rx: 10, face: '#f8d8a0', side: '#b8823c', pip: '#a81430', edge: '#8a4c14', held: '#1a2478', heldSide: '#0a0f3c', heldPip: '#ff9ae2' },
             names: ['Pins', 'Bowling ball', 'Bowling shoe', 'Nachos', 'Root beer', 'Team shirt'] },
  robot:   { name: 'Robots',           paint: {},
             dice: { mat: 'trace', shape: 'bolt', rx: 12, face: '#e4ecf6', side: '#94a4ba', pip: '#b83c08', edge: '#4a5c78', held: '#0c4a30', heldSide: '#042416', heldPip: '#74ffe6' },
             names: ['Boxy', 'Wheelie', 'Robo-dog', 'Crawler', 'Orbit', 'Ray gun'] },
  bath:    { name: 'Bath Time',        paint: {},
             dice: { mat: 'tiles', shape: 'duck', rx: 24, face: '#f4fcff', side: '#a4cce0', pip: '#c85a00', edge: '#5a9ab8', held: '#4a2050', heldSide: '#260c2a', heldPip: '#ffec7a' },
             names: ['Rubber duck', 'Bathtub', 'Soap', 'Shower', 'Bath bomb', 'Razor'] },
  noir:    { name: 'Detective',        paint: {},
             dice: { mat: 'print', shape: 'lens', rx: 8, face: '#f4ead2', side: '#b8a47c', pip: '#1f3c74', edge: '#6a5430', held: '#2a2a34', heldSide: '#101016', heldPip: '#ffd27a' },
             names: ['Magnifying glass', 'Fedora', 'Typewriter', 'Desk lamp', 'Handcuffs', 'Case file'] },
  lab:     { name: 'Mad Science',      paint: {},
             dice: { mat: 'graph', shape: 'flask', rx: 14, face: '#f0ffe8', side: '#a4c894', pip: '#8a1c80', edge: '#4a8a3c', held: '#4a1048', heldSide: '#240424', heldPip: '#b4ff5a' },
             names: ['Flask', 'Brain in a jar', 'Tesla coil', 'Goggles', 'Microscope', 'The switch'] },
  quilt:   { name: 'Quilting Bee',     paint: {},
             dice: { mat: 'points', shape: 'whirl', rx: 6, face: '#fff6e4', side: '#cdb894', pip: '#b01c4c', edge: '#8a5a3c', held: '#0c5c66', heldSide: '#052e34', heldPip: '#ffe08a' },
             names: ['Ohio Star', 'Pinwheel', 'Churn Dash', 'Flying Geese', 'Friendship Star', 'Orange Peel'] },
  quilt2:  { name: 'Quilting Bee 2',   paint: {},
             dice: { mat: 'gingham', shape: 'house', rx: 8, face: '#fff8ee', side: '#dcb8b0', pip: '#b41c2c', edge: '#a83440', held: '#24502c', heldSide: '#102a16', heldPip: '#ffe08a' },
             names: ['Schoolhouse', 'Sunbonnet Sue', 'Card Trick', 'Basket', 'Sailboat', 'Dresden Plate'] },
  quilt3:  { name: 'Quilting Bee 3',   paint: {},
             dice: { mat: 'scallop', shape: 'tulip', rx: 12, face: '#fff4d2', side: '#d8b46a', pip: '#a8281c', edge: '#b0741c', held: '#5a2050', heldSide: '#2c0c28', heldPip: '#ffd86a' },
             names: ['Bear\'s Paw', 'Honey Bee', 'Maple Leaf', 'Wedding Ring', 'Grandmother\'s Fan', 'Carolina Lily'] },
  quilt4:  { name: 'Quilting Bee 4',   paint: {},
             dice: { mat: 'logs', shape: 'star8', rx: 8, face: '#e4f0ff', side: '#a4b8d8', pip: '#23306c', edge: '#4a5cc0', held: '#8a2430', heldSide: '#48101a', heldPip: '#ffe08a' },
             names: ['Lone Star', 'Irish Chain', 'Flower Garden', 'Tumbling Blocks', 'Log Cabin', 'Jacob\'s Ladder'] },
  horror:  { name: 'Classic Monsters', paint: {},
             dice: { mat: 'scratch', shape: 'bat', rx: 12, face: '#eef2e4', side: '#a8b09a', pip: '#6a1040', edge: '#5a6450', held: '#3a1434', heldSide: '#1c0818', heldPip: '#ffbe6a' },
             names: ['The Count', 'The Creature', 'Mummy', 'Werewolf', 'Invisible Man', 'The Phantom'] },
  // these are painted in sets2.js
  gran:    { name: 'Grandma\'s House', paint: {},
             dice: { mat: 'knit', shape: 'bean', rx: 14, face: '#fff4e0', side: '#d8bc94', pip: '#9c2438', edge: '#a86a3c', held: '#4a2468', heldSide: '#241034', heldPip: '#ffd86a' },
             names: ['Rotary phone', 'Cookie jar', 'Rocking chair', 'Television', 'Afghan', 'Butterscotch'] },
  xst:     { name: 'Cross-Stitch', paint: {},
             dice: { mat: 'stitch', shape: 'xmark', rx: 6, face: '#fbf6e8', side: '#cdc0a0', pip: '#b01830', edge: '#3c6ca8', held: '#1c4a34', heldSide: '#0c281a', heldPip: '#ffe08a' },
             names: ['Heart', 'House', 'Pine tree', 'Sunflower', 'Bird', 'Teacup'] },
  neon:    { name: 'Neon Signs', paint: {},
             dice: { mat: 'frame', shape: 'bolt', rx: 12, face: '#1c1030', side: '#08040e', pip: '#4af0ff', edge: '#ff3aa8', held: '#ff3aa8', heldSide: '#7a0c4c', heldPip: '#14041c' },
             names: ['Flamingo', 'Martini', 'Arrow', 'Palm tree', 'Coffee', 'Lips'] },
  fruit2:  { name: 'Fruit Stand', paint: {},
             dice: { mat: 'planks', shape: 'apple', rx: 10, face: '#ffe8b8', side: '#c89a58', pip: '#a01c28', edge: '#7a4a18', held: '#2a6a28', heldSide: '#123a12', heldPip: '#fff08a' },
             names: ['Strawberry', 'Banana', 'Blueberry', 'Orange', 'Pear', 'Plum'] },
  wonder:  { name: 'Wonderland', paint: {},
             dice: { mat: 'check', shape: 'heart', rx: 14, face: '#fffaf0', side: '#c8bcd8', pip: '#b8142e', edge: '#3a2a78', held: '#5a1a8a', heldSide: '#2c0a48', heldPip: '#ffe05a' },
             names: ['Teacups', 'Top hat', 'Grinning cat', 'Pocket watch', 'Drink me', 'Painted rose'] },
  birds:   { name: 'Backyard Birds', paint: {},
             dice: { mat: 'birch', shape: 'egg', rx: 16, face: '#f4f6ee', side: '#b4c0b8', pip: '#1c5a8a', edge: '#6a5a48', held: '#8a2430', heldSide: '#480e18', heldPip: '#ffe08a' },
             names: ['Cardinal', 'Hummingbird', 'Goldfinch', 'Birdhouse', 'Nest', 'Blue jay'] },
  tackle:  { name: 'Tackle Box', paint: {},
             dice: { mat: 'waves', shape: 'fish', rx: 12, face: '#eaf6ff', side: '#98bccc', pip: '#0c4a78', edge: '#3a8a9c', held: '#b83a18', heldSide: '#601a08', heldPip: '#fff0c0' },
             names: ['Bobber', 'Spinner', 'Fly', 'Reel', 'Worm', 'Net'] },
  glass:   { name: 'Stained Glass', paint: {},
             dice: { mat: 'facet', shape: 'gem', rx: 6, face: '#8a1c3c', side: '#480a1c', pip: '#ffe8a0', edge: '#1a1620', held: '#1c4a9c', heldSide: '#0a2458', heldPip: '#ffe05a' },
             names: ['Rose', 'Dragonfly', 'Sun', 'Bluebird', 'Lily', 'Grapes'] },
  mardi:   { name: 'Mardi Gras', paint: {},
             dice: { mat: 'stripes', shape: 'crown', rx: 14, face: '#ffe27a', side: '#c89218', pip: '#5a148a', edge: '#1c8a48', held: '#0f6a38', heldSide: '#063a1c', heldPip: '#ffe88a' },
             names: ['Mask', 'Beads', 'King cake', 'Trombone', 'Jester hat', 'Street lamp'] },
  tiki:    { name: 'Tiki Night', paint: {},
             dice: { mat: 'bark', shape: 'daisy', rx: 12, face: '#f0c888', side: '#a87434', pip: '#7a1430', edge: '#5a2c10', held: '#0c5a58', heldSide: '#04302e', heldPip: '#ffe49a' },
             names: ['Tiki mug', 'Hibiscus', 'Ukulele', 'Surfboard', 'Lei', 'Coconut drink'] },
  kitch:   { name: 'Baking Day', paint: {},
             dice: { mat: 'counter', shape: 'round', rx: 18, face: '#fdfdf8', side: '#b8c8c8', pip: '#c02030', edge: '#2c7a78', held: '#c02030', heldSide: '#6a0c18', heldPip: '#ffffff' },
             names: ['Whisk', 'Rolling pin', 'Cookie cutter', 'Timer', 'Baking sheet', 'Oven mitt'] },
  laund:   { name: 'Laundry Day', paint: {},
             dice: { mat: 'ruled', shape: 'button', rx: 16, face: '#f4fbff', side: '#a8c4e0', pip: '#1c4a9c', edge: '#5aa4d8', held: '#6a2ab0', heldSide: '#340e60', heldPip: '#fff08a' },
             names: ['Clothespin', 'Sock', 'Washer', 'Panties', 'T-shirt', 'Detergent'] },
  viking:  { name: 'Vikings', paint: {},
             dice: { mat: 'wood', shape: 'spoke', rx: 8, face: '#d8b484', side: '#8a5e30', pip: '#5a1410', edge: '#4a2a10', held: '#8a1c1c', heldSide: '#480a0a', heldPip: '#ffe0a0' },
             names: ['Longship', 'Hammer', 'Drinking horn', 'Rune stone', 'Shield', 'Red beard'] },
  xst2:    { name: 'Cross-Stitch 2', paint: {},
             dice: { mat: 'stitch', shape: 'bfly', rx: 6, face: '#eaf4ff', side: '#a8bcd4', pip: '#1a48a8', edge: '#b8542c', held: '#7a2c14', heldSide: '#3c1206', heldPip: '#ffe8a0' },
             names: ['Mushroom', 'Butterfly', 'Cactus', 'Bee', 'Cat', 'Tulip'] },
  // the states: the shape of it, its bird, its flower, and three more. Painted in states.js
  st_mi:   { name: 'Michigan', paint: {},
             dice: { mat: 'waves', shape: 'pine', rx: 14, face: '#ffe48a', side: '#c89a28', pip: '#14306a', edge: '#2a6cc8', held: '#1c4a9c', heldSide: '#0a2050', heldPip: '#ffe48a' },
             names: ['Michigan', 'Robin', 'Apple blossom', 'White pine', 'Mackinac Bridge', 'Painted turtle'] },
  deer:    { name: 'Deer Hunting', paint: {},
             dice: { mat: 'bark', shape: 'hoof', rx: 10, face: '#ff8a2c', side: '#b04c08', pip: '#2c1204', edge: '#7a2c00', held: '#1c5a38', heldSide: '#0a2c1a', heldPip: '#ffe0a0' },
             names: ['Orange vest', 'Shotgun', 'Antlers', 'Shells', 'Thermos', 'Binoculars'] },
  st_oh:   { name: 'Ohio', paint: {},
             dice: { mat: 'stripes', shape: 'round', rx: 14, face: '#fdf6ea', side: '#c8b08a', pip: '#7a3410', edge: '#c02438', held: '#a01828', heldSide: '#500810', heldPip: '#ffe8c0' },
             names: ['Ohio', 'Cardinal', 'Carnation', 'Buckeye', 'Roller coaster', 'Propeller'] },
  st_in:   { name: 'Indiana', paint: {},
             dice: { mat: 'check', shape: 'tire', rx: 10, face: '#ffffff', side: '#b0b8c8', pip: '#1c2a6a', edge: '#12161e', held: '#1c3c9c', heldSide: '#0c1c50', heldPip: '#ffe07a' },
             names: ['Indiana', 'Cardinal', 'Peony', 'Race car', 'Basketball', 'Popcorn'] },
  st_il:   { name: 'Illinois', paint: {},
             dice: { mat: 'graph', shape: 'star', rx: 12, face: '#eaf4ff', side: '#9cb8d8', pip: '#c81c30', edge: '#4a90d8', held: '#143c78', heldSide: '#081c3c', heldPip: '#ffd06a' },
             names: ['Illinois', 'Cardinal', 'Violet', 'Skyline', 'Deep-dish pizza', 'Stovepipe hat'] },
  st_wi:   { name: 'Wisconsin', paint: {},
             dice: { mat: 'plain', shape: 'paw', rx: 12, face: '#ffd84a', side: '#c88a14', pip: '#6a3000', edge: '#e09a1c', held: '#a01c1c', heldSide: '#500a0a', heldPip: '#ffe07a' },
             names: ['Wisconsin', 'Robin', 'Violet', 'Cheese', 'Badger', 'Cow'] },
  st_mn:   { name: 'Minnesota', paint: {},
             dice: { mat: 'ice', shape: 'flake', rx: 14, face: '#e8f8ff', side: '#98c0d8', pip: '#1450a0', edge: '#6ab4e0', held: '#1c5a50', heldSide: '#0a2c28', heldPip: '#e8fff8' },
             names: ['Minnesota', 'Loon', "Lady's slipper", 'Hockey stick', 'Snowshoes', 'Walleye'] }
};
// How the shop is laid out: one shelf at a time, picked from the row of buttons
// at the top. A test puts every set on exactly one of these.
const LOOK_GROUPS = [
  ['Classics',         ['classic', 'casino', 'rainbow', 'german', 'hanafuda']],
  ['Holidays',         ['bday', 'newyear', 'love', 'stpat', 'easter', 'july', 'hween', 'thanks', 'xmas', 'mardi']],
  ['Animals',          ['woods', 'pets', 'farm', 'safari', 'jungle', 'sea', 'dino', 'birds']],
  ['Outdoors',         ['camping', 'upnorth', 'beach', 'winter', 'desert', 'tackle', 'deer']],
  ['Once upon a time', ['horror', 'castle', 'pirate', 'egypt', 'wonder', 'viking']],
  ['Food and garden',  ['bakery', 'candy', 'diner', 'bfast', 'veg', 'yard', 'flower', 'fruit2']],
  ['Quilts and sewing', ['quilt', 'quilt2', 'quilt3', 'quilt4', 'sewing', 'xst', 'xst2']],
  ['Around the house', ['nook', 'bath', 'dressup', 'studio', 'music', 'retro', 'office', 'school', 'gran', 'kitch', 'laund']],
  ['Out on the town',  ['fair', 'movie', 'bowl', 'train', 'racing', 'garage', 'build', 'neon', 'tiki']],
  ['Strange and magic', ['dreamy', 'space', 'tarot', 'element', 'goth', 'monster', 'lab', 'robot', 'noir', 'glass']],
  ['Midwest states', ['st_mi', 'st_oh', 'st_in', 'st_il', 'st_wi', 'st_mn']]
];
// The name of board symbol s under the active set.
function symName(s) {
  const set = SYMBOLSETS[theme.symbols] || SYMBOLSETS.classic;
  return (set.names && set.names[s]) || SYMBOLSETS.classic.names[s] || '?';
}

/* ---------- drawing in units of the cell ----------
   0,0 is the middle and .5 is the edge, so a path reads the way it looks.
   `d` is an SVG path. The house style: a dark line of the symbol's own hue
   round every shape, light from the upper left, and one highlight.

   The painters replaced in the December 2026 pass are kept, unused, in
   archive/art-2026-12-23.js. */
// dx, dy put the INK in the middle, measured with tools/symbounds.py
const inCell = (f, dx, dy) => (g, u) => { g.save(); g.scale(u, u); g.translate(dx || 0, dy || 0); f(g); g.restore(); };
const cGrad = (g, x0, y0, x1, y1, ...c) => {
  const f = g.createLinearGradient(x0, y0, x1, y1);
  c.forEach((q, i) => f.addColorStop(i / (c.length - 1), q)); return f;
};
const cBall = (g, x, y, r, ...c) => {
  const f = g.createRadialGradient(x - r * .35, y - r * .4, r * .08, x, y, r * 1.08);
  c.forEach((q, i) => f.addColorStop(i / (c.length - 1), q)); return f;
};
/* iPhones draw a line that is filled with a gradient twice, the second time out
   of place and with its ends cut square. So no line here is ever drawn that way:
   the line goes on a sheet of its own in one color, the gradient is laid over
   what is there, and the sheet goes down like any other picture. */
if (typeof CanvasRenderingContext2D === 'function' && typeof CanvasGradient === 'function') {
  const P = CanvasRenderingContext2D.prototype, plain = P.stroke; let sheet = null;
  P.stroke = function (path) {
    const ink = this.strokeStyle;
    if (!(ink instanceof CanvasGradient)) return path ? plain.call(this, path) : plain.call(this);
    if (!path) { this.strokeStyle = '#d8b45a'; plain.call(this); this.strokeStyle = ink; if (typeof cStray === 'function') cStray(); return; }
    const W = this.canvas.width, H = this.canvas.height; if (!W || !H) return;
    if (!sheet) sheet = document.createElement('canvas').getContext('2d');
    if (sheet.canvas.width < W || sheet.canvas.height < H) { sheet.canvas.width = Math.max(W, sheet.canvas.width); sheet.canvas.height = Math.max(H, sheet.canvas.height); }
    const q = sheet; q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, W, H);
    q.setTransform(this.getTransform()); q.lineWidth = this.lineWidth; q.lineCap = this.lineCap; q.lineJoin = this.lineJoin; q.miterLimit = this.miterLimit; q.setLineDash(this.getLineDash()); q.lineDashOffset = this.lineDashOffset;
    q.strokeStyle = '#000'; plain.call(q, path); q.globalCompositeOperation = 'source-in'; q.fillStyle = ink; q.fillRect(-1e4, -1e4, 2e4, 2e4);
    this.save(); this.setTransform(1, 0, 0, 1, 0, 0); this.drawImage(q.canvas, 0, 0, W, H, 0, 0, W, H); this.restore();
  };
}
function cPath(g, d, fill, line, w) {
  const p = new Path2D(d);
  if (fill) { g.fillStyle = fill; g.fill(p); }
  if (line) { g.strokeStyle = line; g.lineWidth = w || .026; g.stroke(p); }
}
function cDot(g, x, y, r, fill, line, w) {
  const p = new Path2D(); p.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(p); }
  if (line) { g.strokeStyle = line; g.lineWidth = w || .026; g.stroke(p); }
}

/* ---------- Fruit Machine: the default set ---------- */
const FP = SYMBOLSETS.classic.paint;
FP[0] = inCell(g => {                    // cherries
  const stem = new Path2D('M-.20 .10C-.17 -.12 -.02 -.30 .12 -.40M.23 .12C.24 -.08 .20 -.26 .12 -.40');
  g.lineCap = 'round'; g.strokeStyle = '#123f1c'; g.lineWidth = .085; g.stroke(stem);
  g.strokeStyle = '#63bf55'; g.lineWidth = .044; g.stroke(stem);
  cPath(g, 'M.12 -.40C.02 -.53 -.22 -.52 -.36 -.36C-.20 -.25 .02 -.25 .12 -.40Z', cGrad(g, -.3, -.5, .1, -.26, '#a5ec85', '#45ad4c', '#1f7a35'), '#123f1c', .026);
  cPath(g, 'M.07 -.39Q-.10 -.42 -.27 -.365', null, 'rgba(230,255,215,.7)', .018);
  for (const [x, y, r] of [[-.21, .235, .215], [.225, .255, .20]]) {
    cDot(g, x, y, r, cBall(g, x, y, r, '#ff9ba0', '#ea2f45', '#9a0d24'), '#5a0616', .028);
    g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.ellipse(x - r * .36, y - r * .42, r * .26, r * .15, -.6, 0, 7); g.fill();
  }
}, 0, 0.018);
FP[1] = (g, u) => {                      // lemon, replacing the orange
  // Tilted, and pointed at both ends: a round citrus at this size was a second
  // orange circle next to the cherries, and the board needs silhouettes.
  // Detailed since: a leaf, a dimpled rind and a deeper shoulder, because flat
  // yellow with one highlight read as a pill.
  g.save(); g.rotate(-.38);
  const gr = g.createLinearGradient(-u * .22, -u * .20, u * .22, u * .22);
  gr.addColorStop(0, '#fffbc9'); gr.addColorStop(.52, '#f7d948'); gr.addColorStop(1, '#d9a310');
  g.fillStyle = gr;
  g.strokeStyle = '#a9790a'; g.lineWidth = u * .020;
  g.beginPath(); g.ellipse(0, 0, u * .36, u * .22, 0, 0, 7); g.fill(); g.stroke();
  // the two nubs, which are most of what says lemon rather than fruit
  g.fillStyle = '#f2cd3e';
  for (const sx of [-1, 1]) {
    g.beginPath(); g.ellipse(sx * u * .375, 0, u * .058, u * .038, 0, 0, 7); g.fill(); g.stroke();
  }
  g.fillStyle = 'rgba(169,121,10,.30)';   // rind dimples
  for (const d of [[-.16, .06], [-.02, .10], [.13, .04], [.06, -.09], [-.09, -.06], [.20, -.05]]) {
    g.beginPath(); g.arc(d[0] * u, d[1] * u, u * .017, 0, 7); g.fill();
  }
  g.fillStyle = 'rgba(255,255,255,.50)';
  g.beginPath(); g.ellipse(-u * .11, -u * .09, u * .13, u * .052, -.2, 0, 7); g.fill();
  g.restore();
  // a leaf, off the top shoulder: the one piece of non-yellow in the symbol
  g.save(); g.translate(u * .17, -u * .20); g.rotate(-.62);
  const lf = g.createLinearGradient(-u * .02, -u * .06, u * .14, u * .06);
  lf.addColorStop(0, '#6cc46a'); lf.addColorStop(1, '#2f7d36');
  g.fillStyle = lf; g.strokeStyle = '#255f2a'; g.lineWidth = u * .016;
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(u * .11, -u * .10, u * .23, -u * .02);
  g.quadraticCurveTo(u * .11, u * .07, 0, 0);
  g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = 'rgba(25,70,30,.6)'; g.lineWidth = u * .013;
  g.beginPath(); g.moveTo(u * .02, -u * .005); g.lineTo(u * .19, -u * .025); g.stroke();
  g.restore();
};

FP[2] = (g, u) => {                      // four-leaf clover
  u *= 1.12;
  // Four flat circles and a straight stem before. A clover leaf is heart
  // shaped with a notch at the outer edge and a vein down the middle, and at
  // 44px the notch is what stops the four reading as one blob.
  g.save(); g.rotate(-.12);
  // Short stem, big leaves. The first detailed pass measured 92px wide against
  // a set average of 118 -- the narrowest symbol in the fruit machine -- because
  // the leaves shrank to make room for a stem nobody needs to see. The leaves
  // are the symbol; the stem is punctuation.
  g.strokeStyle = '#2a6b36'; g.lineWidth = u * .050; g.lineCap = 'round';
  g.beginPath();
  g.moveTo(0, u * .20);
  g.quadraticCurveTo(u * .07, u * .33, -u * .02, u * .43);
  g.stroke();
  for (const ang of [Math.PI * .25, Math.PI * .75, Math.PI * 1.25, Math.PI * 1.75]) {
    g.save();
    // Measured again after the detail went on: the four leaves overlapped each
    // other by 43% of a leaf, which is what made it look crowded rather than
    // four-leafed. Pushing the centres out and shrinking the leaf a little
    // drops that to about 20% AND reaches further than before -- the symbol
    // gets bigger and less cluttered at the same time, which is not the
    // trade-off it looked like.
    g.translate(Math.cos(ang) * u * .265, Math.sin(ang) * u * .265 - u * .070);
    g.rotate(ang + Math.PI / 2);
    const R = u * .235;
    const lg = g.createRadialGradient(0, -R * .35, R * .1, 0, 0, R);
    lg.addColorStop(0, '#6fd47f'); lg.addColorStop(1, '#2f9442');
    g.fillStyle = lg;
    g.strokeStyle = '#1f6b2c'; g.lineWidth = u * .018;
    g.beginPath();                       // heart: two lobes, notch out, point in
    g.moveTo(0, R * .95);
    g.bezierCurveTo(-R * 1.05, R * .25, -R * .78, -R * .72, 0, -R * .20);
    g.bezierCurveTo(R * .78, -R * .72, R * 1.05, R * .25, 0, R * .95);
    g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(22,80,36,.55)'; g.lineWidth = u * .016;
    g.beginPath();                       // the vein
    g.moveTo(0, R * .80); g.lineTo(0, -R * .12); g.stroke();
    g.restore();
  }
  // sits ON the upper-left leaf, not beyond it -- at -.21,-.27 it floated clear
  // of the leaves and read as a grey smudge on the felt
  g.fillStyle = 'rgba(255,255,255,.30)';
  g.beginPath(); g.ellipse(-u * .185, -u * .245, u * .068, u * .042, -.5, 0, 7); g.fill();
  g.restore();
};

FP[3] = inCell(g => {                    // grapes
  g.lineCap = 'round'; g.strokeStyle = '#3a2410'; g.lineWidth = .085;
  const st = new Path2D('M0 -.20Q.0 -.36 .07 -.45'); g.stroke(st); g.strokeStyle = '#a4743e'; g.lineWidth = .045; g.stroke(st);
  cPath(g, 'M.03 -.24C.08 -.40 .20 -.36 .25 -.45C.30 -.36 .42 -.36 .40 -.25C.44 -.16 .32 -.12 .28 -.06C.20 -.12 .08 -.10 .03 -.24Z', cGrad(g, .05, -.45, .38, -.05, '#a5ec85', '#45ad4c', '#1f7a35'), '#123f1c', .026);
  const r = .122, row = [[-.12, 3], [.035, 4], [.19, 3], [.34, 2]];
  for (const [y, n] of row) for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * .195 - .02;
    cDot(g, x, y, r, cBall(g, x, y, r, '#dfb0ff', '#9a4fe0', '#56209c'), '#2f0d5e', .024);
    cDot(g, x - .042, y - .046, .026, 'rgba(255,255,255,.8)');
  }
});
FP[4] = inCell(g => {                    // horseshoe -- open end up, so the luck stays in
  const u1 = 'M-.41 -.36C-.50 .06 -.36 .46 0 .46C.36 .46 .50 .06 .41 -.36L.205 -.36C.30 .00 .21 .255 0 .255C-.21 .255 -.30 .00 -.205 -.36Z';
  cPath(g, u1, cGrad(g, -.4, -.4, .4, .4, '#ffffff', '#c3d0dc', '#7e90a3'), '#2c3947', .03);
  cPath(g, 'M-.315 -.27C-.40 .04 -.29 .36 0 .36C.29 .36 .40 .04 .315 -.27', null, '#66788b', .05);
  for (const [x, y] of [[-.325, -.19], [-.345, .03], [-.27, .23], [.27, .23], [.345, .03], [.325, -.19]]) cDot(g, x, y, .03, '#1e2833');
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1);
    cPath(g, 'M.17 -.46H.45V-.34H.17Z', cGrad(g, .17, 0, .45, 0, '#f4f8fb', '#a3b2c1'), '#2c3947', .028); g.restore(); }
});

FP[5] = inCell(g => {                    // diamond
  const T = -.35, G = -.10, B = .43;
  const F = [[[-.27, T], [-.47, G], [-.21, G], '#9fe0ff'], [[-.27, T], [0, T], [-.21, G], '#e6f8ff'], [[0, T], [.21, G], [-.21, G], '#8dd3ff'],
             [[0, T], [.27, T], [.21, G], '#bfeaff'], [[.27, T], [.47, G], [.21, G], '#4ba6ec'],
             [[-.47, G], [-.21, G], [0, B], '#5cb8f7'], [[-.21, G], [.21, G], [0, B], '#a8e3ff'], [[.21, G], [.47, G], [0, B], '#2470c8']];
  cPath(g, 'M-.27 -.35H.27L.47 -.10L0 .43L-.47 -.10Z', '#5cb8f7', '#0c3a74', .05);
  for (const [a, b, c, col] of F) cPath(g, 'M' + a + 'L' + b + 'L' + c + 'Z', col, 'rgba(255,255,255,.65)', .012);
  cPath(g, 'M-.17 -.05L-.05 -.05L-.03 .22Z', 'rgba(255,255,255,.55)');
}, 0, -0.03);

/* ---------- Dreamy Nights ---------- */
// The cloud is gone: six slots, and a soft blob was the one shape here that did
// not hold its own in greyscale next to the full moon.
const DP = SYMBOLSETS.dreamy.paint;
// The set started as one pale value across the board and read as a wash, so the
// three roundest shapes carry a hue each: blue, grey, yellow.
DP[0] = inCell(g => {                    // crescent
  cPath(g, 'M.13 -.445A.455 .455 0 1 0 .37 .27A.37 .37 0 1 1 .13 -.445Z', cGrad(g, -.4, -.35, .2, .4, '#f4fbff', '#a9d4ff', '#5d86d8'), '#1c2a66', .03);
  cPath(g, 'M-.10 -.33A.36 .36 0 0 0 -.29 .17', null, 'rgba(255,255,255,.8)', .035);
  cDot(g, -.24, .20, .035, 'rgba(70,100,185,.45)'); cDot(g, -.10, .33, .045, 'rgba(70,100,185,.45)'); cDot(g, -.30, .02, .024, 'rgba(70,100,185,.45)');
}, .046, 0);
DP[1] = inCell(g => {                    // moon
  cDot(g, 0, 0, .435, cBall(g, 0, 0, .435, '#ffffff', '#d9dcea', '#8d90b4'), '#34355c', .03);
  for (const [x, y, r] of [[-.16, -.13, .105], [.17, .05, .125], [-.12, .22, .075], [.12, -.25, .06], [-.30, .08, .045], [.09, .30, .04]]) {
    cDot(g, x, y, r, '#a3a6c6'); g.strokeStyle = '#777aa3'; g.lineWidth = .02;
    g.beginPath(); g.arc(x, y, r, Math.PI * .85, Math.PI * 1.75); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(x, y, r, -Math.PI * .1, Math.PI * .7); g.stroke();
  }
});
DP[2] = inCell(g => {                    // constellation
  const N = [[-.36, -.22, .085], [-.20, -.31, .07], [-.03, -.13, .075], [.10, .06, .08], [.05, .31, .085], [.33, .34, .075], [.36, .08, .09]];
  const w = new Path2D('M-.36 -.22L-.20 -.31L-.03 -.13L.10 .06L.05 .31L.33 .34L.36 .08L.10 .06');
  g.strokeStyle = '#1a1650'; g.lineWidth = .095; g.stroke(w); g.strokeStyle = '#ff9fd6'; g.lineWidth = .05; g.stroke(w);
  for (const [x, y, r] of N) { g.save(); g.translate(x, y); g.scale(r / .088, r / .088);
    cPath(g, 'M0 -.15L.045 -.045L.15 0L.045 .045L0 .15L-.045 .045L-.15 0L-.045 -.045Z', '#ffffff', '#1a1650', .034);
    cDot(g, 0, 0, .035, '#ffd9ef'); g.restore(); }
}, 0, -.01);
DP[3] = inCell(g => {                    // star
  const pt = (r, i) => [Math.sin(i * Math.PI / 5) * r, -Math.cos(i * Math.PI / 5) * r], O = [], c = [];
  for (let i = 0; i < 10; i++) O.push(pt(i % 2 ? .235 : .45, i));
  g.translate(0, .03);
  const d = 'M' + O.join('L') + 'Z';
  cPath(g, d, '#f7c437', '#6b4304', .075);
  O.forEach((p, i) => { const q = O[(i + 1) % 10]; cPath(g, `M0 0L${p}L${q}Z`, ['#fff3b4', '#ffdc63', '#f2ae22', '#ffd24c', '#e39a14', '#f7bd34', '#ffe27a', '#ffcf45', '#fff0a4', '#ffe588'][i]); });
  cPath(g, 'M-.05 -.20L-.10 -.10L-.22 -.08', null, 'rgba(255,255,255,.9)', .03);
});
DP[4] = inCell(g => {                    // comet
  cPath(g, 'M.36 -.05C.22 .16 .02 .22 -.12 .38L-.13 .27C-.22 .34 -.34 .38 -.46 .46C-.40 .34 -.36 .24 -.28 .14L-.39 .13C-.22 .0 -.16 -.18 .05 -.34Z', cGrad(g, .2, -.2, -.42, .42, '#ff9a2e', '#ff5a5f', '#b03aa8'), '#4c1238', .028);
  cPath(g, 'M.26 .0C.12 .12 .02 .12 -.10 .22L-.11 .16C-.18 .21 -.24 .24 -.31 .30C-.24 .18 -.20 .10 -.14 .04L-.19 .03C-.08 -.05 -.02 -.12 .08 -.20Z', cGrad(g, .1, -.1, -.3, .3, '#ffe98a', '#ffab3d'));
  cDot(g, .21, -.20, .225, cBall(g, .21, -.20, .225, '#fffbe0', '#ffd34d', '#f07a18'), '#5e2408', .028);
  cDot(g, .27, -.13, .045, 'rgba(200,90,10,.5)'); cDot(g, .15, -.10, .03, 'rgba(200,90,10,.5)'); cDot(g, .30, -.27, .03, 'rgba(200,90,10,.5)');
  g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(.13, -.29, .055, .032, -.6, 0, 7); g.fill();
});
DP[5] = inCell(g => {                    // planet
  const R = .285, ring = (a, b) => {
    g.beginPath(); g.ellipse(0, 0, .43, .135, 0, a, b); g.strokeStyle = '#3a1450'; g.lineWidth = .135; g.stroke();
    g.beginPath(); g.ellipse(0, 0, .43, .135, 0, a, b); g.strokeStyle = '#ffc2e2'; g.lineWidth = .085; g.stroke();
    g.beginPath(); g.ellipse(0, 0, .43, .135, 0, a, b); g.strokeStyle = '#d9739f'; g.lineWidth = .018; g.stroke(); };
  g.scale(.97, .97); g.rotate(-.38); g.lineCap = 'butt';
  ring(Math.PI, Math.PI * 2);
  cDot(g, 0, 0, R, cBall(g, 0, 0, R, '#e2c4ff', '#9a5cf0', '#4a1f9c'), '#260c5c', .028);
  g.save(); g.beginPath(); g.arc(0, 0, R - .014, 0, Math.PI * 2); g.clip();
  cPath(g, 'M-.3 -.17Q0 -.09 .3 -.17V-.10Q0 -.02 -.3 -.10Z', 'rgba(236,212,255,.5)'); cPath(g, 'M-.3 .16Q0 .25 .3 .16V.21Q0 .30 -.3 .21Z', 'rgba(40,10,100,.4)');
  g.restore();
  g.lineCap = 'round'; ring(-.03, Math.PI + .03);
  g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(-.10, -.17, .06, .032, -.4, 0, 7); g.fill();
});

/* ---------- Desert Sunset ---------- */
// Index 4 was a wagon wheel, then a pair of horseshoes, and is a wagon wheel
// again -- so it is not the same silhouette as the Fruit Machine's horseshoe
// at the same index, which is the thing that matters here.
//
// The horseshoes were the weakest symbol in the set by measurement. The
// wheel comes back at 39.1% against its nearest neighbour where they sat at
// 57.1%, and it brings the one shape the set never had: something round.
const SP = SYMBOLSETS.desert.paint;
SP[0] = inCell(g => {                    // cactus
  g.scale(0.91, 0.91);                     // inside its own square, or a stack of them runs together
  const t = new Path2D('M0 .40V-.33'), a = new Path2D('M0 .20H-.18Q-.30 .20 -.30 .08V-.07M0 .08H.18Q.30 .08 .30 -.04V-.20');
  g.lineCap = 'round';
  const pass = (c, w, v) => { g.strokeStyle = c; g.lineWidth = v; g.stroke(a); g.lineWidth = w; g.stroke(t); };
  pass('#123d20', .285, .225); pass(cGrad(g, -.35, 0, .35, 0, '#8fe07a', '#4fb558', '#2a7d40'), .23, .17);
  g.strokeStyle = 'rgba(18,70,34,.6)'; g.lineWidth = .02;
  g.stroke(new Path2D('M-.045 .46V-.36M.045 .46V-.36M-.30 .06V-.08M.30 -.06V-.21'));
  g.strokeStyle = '#f3ffd9'; g.lineWidth = .016;
  for (const [x, y] of [[0, -.24], [-.085, -.10], [.085, -.14], [0, 0], [-.085, .30], [.085, .24], [0, .34]]) g.stroke(new Path2D(`M${x - .02} ${y - .02}L${x + .02} ${y + .02}M${x + .02} ${y - .02}L${x - .02} ${y + .02}`));
  for (const [x, y, q] of [[0, -.425, 1], [.30, -.285, .8]]) {
    for (let i = 0; i < 5; i++) { const t2 = -Math.PI / 2 + (i - 2) * .72; cDot(g, x + Math.cos(t2) * .06 * q, y + Math.sin(t2) * .05 * q, .042 * q, '#ff7fb2', '#8c1c4d', .014); }
    cDot(g, x, y + .008, .032 * q, '#ffe071');
  }
}, 0, .012);
SP[1] = inCell(g => {                    // sunset
  for (let i = 0; i < 9; i++) {
    g.save(); g.translate(0, .13); g.rotate(-Math.PI / 2 + i * Math.PI / 8);
    cPath(g, 'M.05 -.345L0 -.48L-.05 -.345Z', i % 2 ? '#ffb03a' : '#ffe07a', '#8a3a10', .02); g.restore();
  }
  g.save(); g.beginPath(); g.rect(-.5, -.5, 1, .66); g.clip();
  cDot(g, 0, .13, .315, cGrad(g, 0, -.18, 0, .16, '#fff0a0', '#ffb03a', '#ff5f6d'), '#8a2a2a', .03);
  g.strokeStyle = 'rgba(255,245,200,.55)'; g.lineWidth = .02; for (const y of [.0, .07]) { g.beginPath(); g.moveTo(-.27, y); g.lineTo(.27, y); g.stroke(); }
  g.restore();
  cPath(g, 'M-.48 .14H-.33L-.29 .05H-.15L-.11 .14H.20L.23 .08H.35L.38 .14H.48V.27Q.48 .33 .42 .33H-.42Q-.48 .33 -.48 .27Z', cGrad(g, 0, .05, 0, .33, '#c77be0', '#7a3fa8'), '#3a1558', .026);
}, 0, .010);
SP[2] = inCell(g => {                    // badge
  const P = [], pt = (r, i) => [Math.sin(i * Math.PI / 5) * r, -Math.cos(i * Math.PI / 5) * r];
  for (let i = 0; i < 10; i++) P.push(pt(i % 2 ? .215 : .41, i));
  g.translate(0, .035);
  for (let i = 0; i < 5; i++) { const [x, y] = pt(.415, i * 2); cDot(g, x, y, .068, cBall(g, x, y, .068, '#fff6c8', '#eeb83a', '#a06c0c'), '#583603', .024); }
  cPath(g, 'M' + P.join('L') + 'Z', cGrad(g, -.3, -.4, .3, .4, '#fff0ae', '#f0bd42', '#b57a12'), '#583603', .028);
  for (let i = 0; i < 5; i++) { const [x, y] = pt(.35, i * 2); cPath(g, `M0 0L${x} ${y}`, null, 'rgba(255,250,215,.6)', .016); }
  cDot(g, 0, 0, .165, cGrad(g, -.1, -.15, .1, .15, '#ffe48c', '#d79a26'), '#583603', .022);
  const Q = []; for (let i = 0; i < 10; i++) Q.push(pt(i % 2 ? .048 : .115, i));
  cPath(g, 'M' + Q.join('L') + 'Z', '#7a4a08');
});
SP[3] = inCell(g => {                    // skull
  const line = '#4a3423';
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1);
    cPath(g, 'M.10 -.13C.26 -.12 .36 -.20 .39 -.42C.50 -.24 .46 .04 .14 .045Z', cGrad(g, .1, 0, .42, -.4, '#f3e2c0', '#c99b62', '#6b4526'), line, .026);
    cPath(g, 'M.17 .03C.28 .03 .31 .08 .27 .13C.22 .13 .17 .10 .15 .08Z', '#e6d5b4', line, .02); g.restore(); }
  cPath(g, 'M-.16 -.20Q0 -.26 .16 -.20C.23 -.12 .22 .02 .165 .09C.13 .18 .125 .28 .10 .38Q0 .48 -.10 .38C-.125 .28 -.13 .18 -.165 .09C-.22 .02 -.23 -.12 -.16 -.20Z',
    cGrad(g, -.2, -.2, .2, .4, '#fffaf0', '#f0e2c6', '#c4a980'), line, .028);
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1);
    cPath(g, 'M.05 .00C.09 -.08 .17 -.08 .17 -.01C.16 .06 .08 .07 .05 .00Z', '#33231a'); cPath(g, 'M.02 .28Q.065 .27 .06 .35Q.03 .38 .02 .28Z', '#33231a'); g.restore(); }
  cPath(g, 'M.01 -.22L-.02 -.15L.02 -.11L0 -.05', null, 'rgba(74,52,35,.7)', .016);
}, 0, -.022);
SP[4] = (g, u) => {                      // a wagon wheel
  // Three primitives -- a ring, a hub and spokes -- which is the point. The
  // snake, the boot and the tumbleweed tried before this all failed the same
  // way: too many parts for 44 pixels. The symbols that work in this set are
  // a cactus, a star and a point.
  //
  // The wood is browner than it first was. Drawn in tan-gold it read as a
  // second gold object beside the badge at cell size, even though their
  // outlines are nothing alike -- silhouette is the rule here, but two
  // objects of the same metal in a six-symbol set still look like a pair.
  g.lineCap = 'butt'; g.lineJoin = 'round';
  const wd = g.createLinearGradient(-u * .3, -u * .3, u * .3, u * .3);
  wd.addColorStop(0, '#b4863f');
  wd.addColorStop(.5, '#8a5a28'); wd.addColorStop(1, '#53320f');
  const TAU = Math.PI * 2;
  // The felloe is TWO closed circles with a moveTo between them, not two
  // arcs run together: without the moveTo the path draws a straight line
  // from the end of the outer circle to the start of the inner one, and
  // that line fills and strokes as a notch through the rim. Sweeping to 7
  // radians rather than TAU put a second seam where the overlap ended.
  g.fillStyle = wd;
  g.beginPath();
  g.arc(0, 0, u * .455, 0, TAU);
  g.moveTo(u * .330, 0);
  g.arc(0, 0, u * .330, 0, TAU, true);
  g.fill('evenodd');
  g.strokeStyle = '#2e1a06'; g.lineWidth = u * .026;
  g.beginPath(); g.arc(0, 0, u * .455, 0, TAU); g.stroke();
  g.beginPath(); g.arc(0, 0, u * .330, 0, TAU); g.stroke();
  // The tyre is BRIGHT steel, not mid grey. Browning the wood to get it off
  // the badge's gold walked it straight into Desert Sunset's own table,
  // which is a mid brown: 3.25:1 with 74 pixels clearing, a fail. The
  // answer is the one this project keeps arriving at -- a dark symbol needs
  // a bright EDGE, not a different dark colour -- and a wagon wheel's iron
  // tyre is an edge that runs the whole way round it.
  g.strokeStyle = '#b9c4cd'; g.lineWidth = u * .056;
  g.beginPath(); g.arc(0, 0, u * .426, 0, TAU); g.stroke();   // the iron tyre
  g.strokeStyle = '#1f2327'; g.lineWidth = u * .018;
  g.beginPath(); g.arc(0, 0, u * .455, 0, TAU); g.stroke();
  g.strokeStyle = wd; g.lineWidth = u * .074;                 // the spokes
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4 + Math.PI / 8;
    const p = new Path2D(); p.moveTo(Math.cos(a) * u * .10, Math.sin(a) * u * .10);
    p.lineTo(Math.cos(a) * u * .345, Math.sin(a) * u * .345); g.stroke(p);
  }
  g.strokeStyle = '#2e1a06'; g.lineWidth = u * .020;
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4 + Math.PI / 8, p = a + Math.PI / 2;
    for (const sd of [-1, 1]) {
      g.beginPath();
      g.moveTo(Math.cos(a) * u * .10 + Math.cos(p) * sd * u * .037,
               Math.sin(a) * u * .10 + Math.sin(p) * sd * u * .037);
      g.lineTo(Math.cos(a) * u * .345 + Math.cos(p) * sd * u * .037,
               Math.sin(a) * u * .345 + Math.sin(p) * sd * u * .037);
      g.stroke();
    }
  }
  g.fillStyle = wd; g.strokeStyle = '#2e1a06'; g.lineWidth = u * .026;
  g.beginPath(); g.arc(0, 0, u * .148, 0, TAU); g.fill(); g.stroke();   // the hub
  g.fillStyle = '#9aa5ae';
  g.beginPath(); g.arc(0, 0, u * .060, 0, TAU); g.fill(); g.stroke();
  g.lineJoin = 'miter';
};

SP[5] = (g, u) => { g.save(); g.rotate(.80); spHead(g, u); g.restore(); };   // on the diagonal: upright, the set was all straight lines
const spHead = (g, u) => {                      // arrowhead
  u *= 1.2;                              // it was the small one of the six
  // Same teal, more stone. A knapped point is not a smooth blade: it is a
  // fan of flake scars struck from each edge toward the spine, and the
  // scalloped edge they leave is most of what says "chipped" rather than
  // "cut". Drawn as facets rather than lines so it survives at 44px.
  const gr = g.createLinearGradient(0, -u * .36, 0, u * .34);
  gr.addColorStop(0, '#6fd2c4'); gr.addColorStop(1, '#2d7f87');
  const body = () => {
    g.beginPath();
    g.moveTo(0, -u * .38);
    g.lineTo(u * .14, -u * .10); g.lineTo(u * .26, u * .22);   // a shoulder, so
    g.lineTo(u * .09, u * .14);                                 // the edge is not
    g.lineTo(0, u * .34);                                       // one straight line
    g.lineTo(-u * .09, u * .14); g.lineTo(-u * .26, u * .22);
    g.lineTo(-u * .14, -u * .10);
    g.closePath();
  };
  g.fillStyle = gr; body(); g.fill();
  g.save(); body(); g.clip();            // every facet stops at the stone's edge
  g.fillStyle = 'rgba(255,255,255,.17)'; // flakes struck from the left edge
  for (const [ey, d] of [[-.26, .10], [-.09, .13], [.07, .13]]) {
    g.beginPath();
    g.moveTo(-u * .30, ey * u);
    g.quadraticCurveTo(-u * .02, ey * u + u * d * .4, -u * .01, ey * u + u * d);
    g.lineTo(-u * .30, ey * u + u * d * 1.5);
    g.closePath(); g.fill();
  }
  g.fillStyle = 'rgba(10,52,58,.22)';    // and from the right, in shadow
  for (const [ey, d] of [[-.20, .12], [-.02, .13], [.13, .11]]) {
    g.beginPath();
    g.moveTo(u * .30, ey * u);
    g.quadraticCurveTo(u * .02, ey * u + u * d * .4, u * .01, ey * u + u * d);
    g.lineTo(u * .30, ey * u + u * d * 1.5);
    g.closePath(); g.fill();
  }
  g.restore();
  g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = u * .025;
  g.beginPath(); g.moveTo(0, -u * .30); g.lineTo(0, u * .16); g.stroke();  // the spine
  g.strokeStyle = 'rgba(8,46,52,.55)'; g.lineWidth = u * .022;
  body(); g.stroke();                    // one outline, around the outside only
};

/* ---------- Classic Casino ---------- */
// The card suits, plus the bell the Fruit Machine gave up and a chip.
// Black suits are drawn pale, not black: a true black pip disappears into every
// one of the palettes, all three of which are dark. So the pairing is warm red
// against cool silver, which also keeps the set readable in greyscale.
const CP = SYMBOLSETS.casino.paint;
// The four-colour deck: hearts red, diamonds blue, clubs green, spades black.
// Black is the hard one -- a true #000 spade vanishes on all three palettes,
// every one of which is dark -- so it is a charcoal lifting towards the top
// with a pale rim, which reads black without disappearing into the felt.
const SUIT = {
  heart:   ['#ff7d7d', '#c01f32'],
  diamond: ['#6fb4ff', '#1b55b8'],
  club:    ['#63d47c', '#18833a'],
  spade:   ['#49525c', '#0d1115']
};
CP[0] = (g, u) => {                      // hearts
  const gr = g.createLinearGradient(0, -u * .30, 0, u * .38);
  gr.addColorStop(0, SUIT.heart[0]); gr.addColorStop(1, SUIT.heart[1]);
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(0, u * .38);
  g.bezierCurveTo(-u * .52, u * .04, -u * .40, -u * .36, -u * .18, -u * .36);
  g.bezierCurveTo(-u * .07, -u * .36, 0, -u * .27, 0, -u * .15);
  g.bezierCurveTo(0, -u * .27, u * .07, -u * .36, u * .18, -u * .36);
  g.bezierCurveTo(u * .40, -u * .36, u * .52, u * .04, 0, u * .38);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,.28)';
  g.beginPath(); g.ellipse(-u * .19, -u * .16, u * .09, u * .055, -.5, 0, 7); g.fill();
};
CP[1] = (g, u) => {                      // diamonds -- the flat card pip
  // Deliberately flat and hard-edged: the Fruit Machine's index 5 is a faceted
  // brilliant cut, and these two must never be mistaken for each other.
  const gr = g.createLinearGradient(0, -u * .40, 0, u * .40);
  gr.addColorStop(0, SUIT.diamond[0]); gr.addColorStop(1, SUIT.diamond[1]);
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(0, -u * .41); g.lineTo(u * .29, 0); g.lineTo(0, u * .41); g.lineTo(-u * .29, 0);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,.24)';
  g.beginPath();
  g.moveTo(0, -u * .29); g.lineTo(u * .12, -u * .06); g.lineTo(0, u * .04); g.lineTo(-u * .12, -u * .06);
  g.closePath(); g.fill();
};
CP[2] = (g, u) => {                      // clubs
  // The three lobes OVERLAP and the trunk starts inside them. Set just apart,
  // as they were, the shape came out with a hole through the middle and read as
  // three balloons rather than a club.
  const gr = g.createRadialGradient(-u * .09, -u * .16, u * .03, 0, 0, u * .42);
  gr.addColorStop(0, SUIT.club[0]); gr.addColorStop(1, SUIT.club[1]);
  g.fillStyle = gr;
  const R = u * .19;
  g.beginPath();                          // trunk first, flaring to a foot
  g.moveTo(-u * .07, -u * .02);
  g.bezierCurveTo(-u * .07, u * .22, -u * .15, u * .34, -u * .23, u * .42);
  g.lineTo(u * .23, u * .42);
  g.bezierCurveTo(u * .15, u * .34, u * .07, u * .22, u * .07, -u * .02);
  g.closePath(); g.fill();
  for (const [cx, cy] of [[0, -.19], [-.185, .09], [.185, .09]]) {
    g.beginPath(); g.arc(cx * u, cy * u, R, 0, 7); g.fill();
  }
  g.fillStyle = 'rgba(255,255,255,.22)';
  g.beginPath(); g.ellipse(-u * .05, -u * .26, u * .075, u * .045, -.4, 0, 7); g.fill();
};
CP[3] = (g, u) => {                      // spades
  // ONE path. The blade and the trunk used to be two shapes, each filled AND
  // stroked, so the outline ran around the top of the trunk and through the
  // blade's notch -- a seam across the middle that made the foot look stuck
  // on and the whole thing narrow. The club never had it, because the club is
  // only filled. Here the silhouette is traced once and stroked once, so the
  // edge is on the outside and nowhere else.
  //
  // The foot is also widened from +-.18u to +-.215u, to sit with the club's
  // +-.23u: two suits in one set should have the same build.
  //
  // The notch between blade and trunk is SHALLOW -- it turns at y .205u, not
  // .04u. Run up to the middle, the two edges of that V put a bright line
  // deep into the centre of a symbol that is meant to read as one dark mass,
  // and the blade came out looking like two lobes. The edge belongs on the
  // outside; the middle stays dark.
  const gr = g.createLinearGradient(0, -u * .40, 0, u * .24);
  gr.addColorStop(0, SUIT.spade[0]); gr.addColorStop(1, SUIT.spade[1]);
  g.fillStyle = gr;
  // Darker than it was (it read as white piping, and thinned the shape), but
  // still brighter than the fill: a near-black symbol needs a bright edge to
  // be found on a dark table, which nine checks have agreed on.
  g.strokeStyle = 'rgba(166,180,196,.68)'; g.lineWidth = u * .024;
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(0, -u * .42);                                       // the point
  g.bezierCurveTo(u * .18, -u * .26, u * .38, -u * .05, u * .38, u * .12);
  g.bezierCurveTo(u * .38, u * .31, u * .25, u * .35, u * .15, u * .255);
  g.bezierCurveTo(u * .125, u * .23, u * .10, u * .215, u * .072, u * .205);  // a shallow notch
  g.bezierCurveTo(u * .085, u * .27, u * .14, u * .34, u * .215, u * .40);    // down the trunk
  g.lineTo(-u * .215, u * .40);                                              // the foot
  g.bezierCurveTo(-u * .14, u * .34, -u * .085, u * .27, -u * .072, u * .205);
  g.bezierCurveTo(-u * .10, u * .215, -u * .125, u * .23, -u * .15, u * .255);
  g.bezierCurveTo(-u * .24, u * .34, -u * .38, u * .30, -u * .38, u * .12);
  g.bezierCurveTo(-u * .38, -u * .05, -u * .18, -u * .26, 0, -u * .42);
  g.closePath(); g.fill(); g.stroke();
  g.lineJoin = 'miter';
  g.fillStyle = 'rgba(255,255,255,.16)';
  g.beginPath(); g.ellipse(-u * .17, -u * .09, u * .07, u * .11, .5, 0, 7); g.fill();
};

CP[4] = (g, u) => {                      // bell
  // Flat gold with one ellipse of shine was the old fruit-machine bell; in this
  // set it sits beside four modelled suits and looked unfinished.
  const body = g.createLinearGradient(-u * .30, -u * .34, u * .30, u * .22);
  body.addColorStop(0, '#ffe9a8'); body.addColorStop(.45, '#e8bf5a'); body.addColorStop(1, '#a87c23');
  g.fillStyle = body;
  g.beginPath();
  g.moveTo(-u * .34, u * .18);
  g.quadraticCurveTo(-u * .30, -u * .34, 0, -u * .36);
  g.quadraticCurveTo(u * .30, -u * .34, u * .34, u * .18);
  g.closePath(); g.fill();
  g.fillStyle = '#8f6616';                 // a seam down the shoulder, so it reads as a solid
  g.beginPath();
  g.moveTo(u * .20, -u * .20); g.quadraticCurveTo(u * .29, 0, u * .30, u * .17);
  g.lineTo(u * .22, u * .17); g.quadraticCurveTo(u * .21, 0, u * .14, -u * .17);
  g.closePath(); g.fill();
  const lip = g.createLinearGradient(0, u * .17, 0, u * .28);      // the rim, its own band
  lip.addColorStop(0, '#ffdf95'); lip.addColorStop(1, '#8f6616');
  g.fillStyle = lip;
  roundRect(g, -u * .39, u * .17, u * .78, u * .105, u * .045); g.fill();
  g.fillStyle = '#c99a32';
  g.beginPath(); g.arc(0, u * .34, u * .095, 0, 7); g.fill();      // clapper
  g.fillStyle = 'rgba(255,255,255,.45)';
  g.beginPath(); g.ellipse(-u * .14, -u * .09, u * .055, u * .145, .10, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.22)';
  g.beginPath(); g.ellipse(-u * .02, -u * .25, u * .085, u * .035, .10, 0, 7); g.fill();
};
CP[5] = (g, u) => {                      // a casino chip, from directly above
  // Round and flat on. The stacked, foreshortened version read as a tin can:
  // the thing that says "chip" is the ring of edge nicks, and a circle shows
  // all six of them where an ellipse hid half of each.
  const R = u * .37, PURPLE = '#7b43c9', CREAM = '#f3ece0';
  const face = g.createRadialGradient(-u * .10, -u * .12, u * .03, 0, 0, R);
  face.addColorStop(0, '#a071e8'); face.addColorStop(.7, PURPLE); face.addColorStop(1, '#4a2088');
  g.fillStyle = face;
  g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill();
  g.fillStyle = CREAM;                     // six nicks cut into the rim
  for (let k = 0; k < 6; k++) {
    const a = k * Math.PI / 3 + Math.PI / 12;
    g.save(); g.rotate(a);
    g.beginPath();
    g.moveTo(-R * .17, -R); g.lineTo(R * .17, -R);
    g.lineTo(R * .13, -R * .76); g.lineTo(-R * .13, -R * .76);
    g.closePath(); g.fill();
    g.restore();
  }
  g.strokeStyle = CREAM; g.lineWidth = u * .026;
  g.beginPath(); g.arc(0, 0, R * .60, 0, 7); g.stroke();
  const mid = g.createRadialGradient(-u * .04, -u * .05, u * .01, 0, 0, R * .40);
  mid.addColorStop(0, '#f6f1e6'); mid.addColorStop(1, '#cdc3b0');
  g.fillStyle = mid;
  g.beginPath(); g.arc(0, 0, R * .40, 0, 7); g.fill();
  g.fillStyle = PURPLE;
  g.beginPath(); g.arc(0, 0, R * .19, 0, 7); g.fill();
  g.strokeStyle = 'rgba(40,16,74,.55)'; g.lineWidth = u * .018;
  g.beginPath(); g.arc(0, 0, R - u * .009, 0, 7); g.stroke();
};

/* ---------- The Reading: the tarot set ----------
   Ordered by material so the pay ladder reads as one, and built for a 44px
   cell on a phone: six silhouettes that differ before any colour is read --
   lashed oval, rectangle, X, cross, cup, circle. That spread is the whole point of
   the set, and it is a better one than the fruit machine manages with three
   roundish symbols. */
const TP = SYMBOLSETS.tarot.paint;

TP[0] = (g, u) => {                      // the eye -- plainest, pays least
  // This slot was a hand for three rebuilds and never came right. Five
  // digits inside 44 pixels is the most detail of any symbol in the game at
  // the smallest size it is ever drawn: the fingers comb into one blob, and
  // squaring them, rounding them and regrowing the thumb each fixed one
  // thing and broke another. The eye carries the same reading -- it is the
  // divination symbol -- in a shape that survives being small.
  //
  // The lashes are the point. They put spikes on the outline, which is what
  // nothing else in the set has; the almond alone would be close to the
  // pentacle's coin. Measured at 55.9% against Pentacles, its nearest.
  //
  // Teal, with the Card moving off light blue to make room. Of the three
  // colours free here it is the one the evil eye actually carries, and it
  // balances a set that otherwise runs gold, copper and silver.
  const IRIS = ['#b6f0ef', '#3fb2b8'], DARK = '#144a52', LASH = '#3fb2b8';
  g.strokeStyle = LASH; g.lineCap = 'round'; g.lineWidth = u * .040;
  for (let k = 0; k < 12; k++) {
    const a = -Math.PI / 2 + k * Math.PI / 6;
    g.beginPath();
    g.moveTo(Math.cos(a) * u * .375, Math.sin(a) * u * .25);
    g.lineTo(Math.cos(a) * u * .464, Math.sin(a) * u * .455); g.stroke();
  }
  const lens = () => {                   // the opening: a pointed oval
    g.beginPath();
    g.moveTo(-u * .40, 0);
    g.bezierCurveTo(-u * .22, -u * .25, u * .22, -u * .25, u * .40, 0);
    g.bezierCurveTo(u * .22, u * .25, -u * .22, u * .25, -u * .40, 0);
    g.closePath();
  };
  const sc = g.createLinearGradient(0, -u * .22, 0, u * .22);
  sc.addColorStop(0, '#fdfaf2'); sc.addColorStop(1, '#ddd3c2');
  g.fillStyle = sc; g.strokeStyle = DARK; g.lineWidth = u * .034;
  lens(); g.fill(); g.stroke();
  g.save(); lens(); g.clip();            // iris and pupil, cut to the opening
  const ir = g.createRadialGradient(-u * .04, -u * .04, u * .02, 0, 0, u * .19);
  ir.addColorStop(0, IRIS[0]); ir.addColorStop(1, IRIS[1]);
  g.fillStyle = ir;
  g.beginPath(); g.arc(0, 0, u * .185, 0, 7); g.fill();
  g.strokeStyle = DARK; g.lineWidth = u * .026;
  g.beginPath(); g.arc(0, 0, u * .185, 0, 7); g.stroke();
  g.fillStyle = '#17110f';
  g.beginPath(); g.arc(0, 0, u * .082, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.8)';
  g.beginPath(); g.ellipse(-u * .075, -u * .075, u * .045, u * .030, -.5, 0, 7); g.fill();
  g.restore();
  g.strokeStyle = DARK; g.lineWidth = u * .034;
  lens(); g.stroke();                    // the rim again, over the iris
  g.lineCap = 'butt';
};

TP[1] = inCell(g => {                    // the card
  g.rotate(-.10);
  cPath(g, 'M-.24 -.46H.24Q.30 -.46 .30 -.40V.40Q.30 .46 .24 .46H-.24Q-.30 .46 -.30 .40V-.40Q-.30 -.46 -.24 -.46Z', cGrad(g, -.3, -.4, .3, .4, '#7a7be8', '#4746ac', '#2a2872'), '#130f3d', .03);
  cPath(g, 'M-.22 -.395H.22V.395H-.22Z', null, '#f3cd6a', .024);
  for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * Math.PI / 6); cPath(g, i % 2 ? 'M-.022 -.13L0 -.185L.022 -.13Z' : 'M-.032 -.13L0 -.215L.032 -.13Z', '#ffdf85'); g.restore(); }
  cDot(g, 0, 0, .128, cBall(g, 0, 0, .128, '#fff6cc', '#ffd257', '#d9932a'), '#5c3a05', .018);
  cPath(g, 'M.03 -.095A.10 .10 0 1 0 .03 .095A.078 .078 0 1 1 .03 -.095Z', '#7a4e0a');
  for (const y of [-.31, .31]) cPath(g, `M0 ${y - .055}L.018 ${y - .018}L.055 ${y}L.018 ${y + .018}L0 ${y + .055}L-.018 ${y + .018}L-.055 ${y}L-.018 ${y - .018}Z`, '#fff0bd');
  for (const [x, y] of [[-.15, -.27], [.15, -.27], [-.15, .27], [.15, .27]]) cDot(g, x, y, .016, '#f3cd6a');
});

TP[2] = inCell(g => {                   // two wands, crossed: living staves, one lit tip each
  const line = '#3f260f';
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1); g.rotate(.62);
    const gg = g.createRadialGradient(0, -.36, 0, 0, -.36, .20); gg.addColorStop(0, 'rgba(216,255,224,.60)'); gg.addColorStop(.45, 'rgba(126,230,154,.34)'); gg.addColorStop(1, 'rgba(96,214,130,0)'); g.fillStyle = gg; g.fillRect(-.2, -.56, .4, .4);
    cPath(g, 'M-.050 -.28C-.075 -.12 -.040 .04 -.062 .20C-.075 .30 -.07 .40 0 .42C.07 .40 .075 .30 .062 .20C.045 .06 .072 -.12 .050 -.28Z', cGrad(g, -.06, 0, .06, 0, '#ffe2b0', '#d09a56', '#87552a'), line, .030);
    cPath(g, 'M-.012 -.20C-.03 -.08 .015 .04 -.010 .16M.02 .22V.33', null, 'rgba(63,38,15,.5)', .016);
    cPath(g, 'M-.058 .10L.058 .06M-.060 .155L.060 .115', null, '#7a1030', .056); cPath(g, 'M-.050 .10L.050 .066M-.052 .155L.052 .12', null, '#ff6a8a', .028);
    cPath(g, 'M.045 -.16C.10 -.25 .20 -.24 .235 -.19C.19 -.12 .11 -.10 .045 -.16Z', cGrad(g, .05, -.24, .2, -.12, '#b4f08a', '#3f9e3c'), '#143f16', .022); cPath(g, 'M-.05 -.03C-.10 -.11 -.18 -.10 -.21 -.05C-.17 .01 -.10 .02 -.05 -.03Z', cGrad(g, -.2, -.1, -.05, 0, '#b4f08a', '#3f9e3c'), '#143f16', .022);
    cPath(g, 'M-.052 -.27C-.12 -.30 -.115 -.40 -.055 -.42L0 -.49L.055 -.42C.115 -.40 .12 -.30 .052 -.27Z', cGrad(g, -.1, -.45, .1, -.27, '#ffffff', '#9af7b4', '#2fae66'), '#0f4a2c', .028); cPath(g, 'M-.045 -.34L0 -.42L.02 -.36', null, '#ffffff', .022); g.restore(); }
}, 0, 0.02);

TP[3] = inCell(g => {                   // sword, with a narrow guard
  const gold = ['#fff0b0', '#eeb83a', '#a06c0c'], line = '#573404';
  cPath(g, 'M-.095 .16L-.085 -.34L0 -.48L.085 -.34L.095 .16Z', '#dfe8f0', '#27333f', .03);
  cPath(g, 'M0 -.46L.083 -.335L.092 .15H0Z', '#93a6b8'); cPath(g, 'M0 .14V-.30', null, '#ffffff', .026);
  cPath(g, 'M-.045 .20H.045V.37H-.045Z', '#a3283a', '#3d0a13', .024); cPath(g, 'M-.045 .26L.045 .225M-.045 .315L.045 .28M-.045 .365L.045 .335', null, '#ffb9a8', .016);
  cPath(g, 'M-.185 .10C-.225 .10 -.235 .185 -.18 .20Q-.08 .235 0 .235Q.08 .235 .18 .20C.235 .185 .225 .10 .185 .10Q.09 .145 0 .14Q-.09 .145 -.185 .10Z', cGrad(g, -.2, 0, .2, 0, ...gold), line, .026);
  cDot(g, 0, .185, .036, '#35c7c0', line, .016); cDot(g, 0, .415, .064, cBall(g, 0, .415, .064, ...gold), line, .024);
}, 0, 0);

TP[4] = inCell(g => {                   // the cup: jeweled, and full
  const line = '#573404', gold = ['#fff6bc', '#f7c53a', '#b07408'];
  cPath(g, 'M-.05 .10H.05L.045 .30H-.045Z', cGrad(g, -.05, 0, .05, 0, ...gold), line, .03); cPath(g, 'M-.20 .44C-.20 .36 -.08 .35 -.045 .28H.045C.08 .35 .20 .36 .20 .44Z', cGrad(g, -.2, 0, .2, 0, ...gold), line, .034); cPath(g, 'M-.235 .43H.235V.475H-.235Z', cGrad(g, -.2, 0, .2, 0, ...gold), line, .028); cDot(g, 0, .19, .064, cBall(g, 0, .19, .064, '#ffb0c0', '#e0264c', '#7c0a24'), line, .022);
  for (const k of [-1, 1]) { const h = `M${k * .285} -.20C${k * .46} -.26 ${k * .47} -.02 ${k * .245} -.01`; cPath(g, h, null, line, .078); cPath(g, h, null, '#f7c53a', .038); }
  cPath(g, 'M-.30 -.30C-.32 -.08 -.21 .13 0 .13C.21 .13 .32 -.08 .30 -.30Z', cGrad(g, -.3, 0, .3, 0, ...gold), line, .036);
  g.beginPath(); g.ellipse(0, -.30, .30, .085, 0, 0, 7); g.fillStyle = '#fff0a8'; g.fill(); g.strokeStyle = line; g.lineWidth = .032; g.stroke(); g.beginPath(); g.ellipse(0, -.29, .235, .056, 0, 0, 7); g.fillStyle = cGrad(g, -.2, 0, .2, 0, '#5ad0ff', '#1c6ad0'); g.fill(); g.strokeStyle = '#0c3a7a'; g.lineWidth = .018; g.stroke(); cPath(g, 'M-.13 -.30Q-.05 -.32 .03 -.305', null, '#ffffff', .020);
  cPath(g, 'M-.285 -.175Q0 -.10 .285 -.175M-.24 -.02Q0 .055 .24 -.02', null, 'rgba(87,52,4,.65)', .020); for (const [x, y, c] of [[-.175, -.065, '#3aa8f4'], [0, -.04, '#e0264c'], [.175, -.065, '#3aa8f4']]) { cDot(g, x, y, .048, c, line, .02); cDot(g, x - .014, y - .015, .012, '#ffffff'); }
  cPath(g, 'M-.05 -.44C-.05 -.40 -.02 -.385 0 -.385S.05 -.40 .05 -.44C.05 -.465 .02 -.49 0 -.52C-.02 -.49 -.05 -.465 -.05 -.44Z', '#7fdcff', '#0c3a7a', .020);
}, 0, 0.015);

TP[5] = inCell(g => {                   // the coin: gold star on a dark face, copper rim
  const line = '#3c1808';
  cDot(g, 0, 0, .43, cGrad(g, -.35, -.35, .35, .4, '#ffd9a8', '#d98048', '#8a3f18'), line, .036); for (let i = 0; i < 24; i++) { const q = i * Math.PI / 12; cDot(g, Math.cos(q) * .385, Math.sin(q) * .385, .022, '#ffe6c4', 'rgba(60,24,8,.7)', .010); }
  cDot(g, 0, 0, .335, cBall(g, 0, 0, .34, '#4c3a78', '#2a1c4e', '#140c2a'), line, .028); cDot(g, 0, 0, .295, null, '#e8a45c', .016);
  const P = []; for (let i = 0; i < 5; i++) { const q = i * Math.PI * .8 - Math.PI / 2; P.push((Math.cos(q) * .275).toFixed(3) + ' ' + (Math.sin(q) * .275).toFixed(3)); } const s = 'M' + P.join('L') + 'Z';
  g.lineJoin = 'round'; cPath(g, s, null, '#140c2a', .085); cPath(g, s, null, '#ff8a3a', .054); cPath(g, s, null, '#ffe27a', .030);
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = .028; g.beginPath(); g.arc(0, 0, .405, 3.5, 4.4); g.stroke();
}, 0, 0);


// A palette is five colour values; a symbol set is six painters. The prices
// follow that, so the cheap half is what you collect first.
// Cash, like everything else on the floor. The two are sold as one look, at
// the sum of its halves (pairCost below). The first of each is what the
// game ships wearing, so it costs nothing.
const THEME_PRICE = {
  palette: { classic: 0, midnight: CFG.LOOK_PRICE, sunset: CFG.LOOK_PRICE, cardroom: CFG.LOOK_PRICE,
             candle: CFG.LOOK_PRICE, grey: CFG.LOOK_PRICE, storm: CFG.LOOK_PRICE, loden: CFG.LOOK_PRICE,
             lacquer: CFG.LOOK_PRICE, onyx: CFG.LOOK_PRICE, soil: CFG.LOOK_PRICE,
             spruce: CFG.LOOK_PRICE, walnut: CFG.LOOK_PRICE, closet: CFG.LOOK_PRICE, cubicle: CFG.LOOK_PRICE,
             icing: CFG.LOOK_PRICE, parlor: CFG.LOOK_PRICE, meadow: CFG.LOOK_PRICE, biscuit: CFG.LOOK_PRICE,
             parade: CFG.LOOK_PRICE, harvest: CFG.LOOK_PRICE, lawn: CFG.LOOK_PRICE, pumpkin: CFG.LOOK_PRICE, reef: CFG.LOOK_PRICE,
             stage: CFG.LOOK_PRICE, crt: CFG.LOOK_PRICE, gingham: CFG.LOOK_PRICE, track: CFG.LOOK_PRICE, hay: CFG.LOOK_PRICE,
             gala: CFG.LOOK_PRICE, gallery: CFG.LOOK_PRICE, emerald: CFG.LOOK_PRICE,
             campsite: CFG.LOOK_PRICE, party: CFG.LOOK_PRICE, florist: CFG.LOOK_PRICE, shore: CFG.LOOK_PRICE,
             midway: CFG.LOOK_PRICE, chalk: CFG.LOOK_PRICE, mist: CFG.LOOK_PRICE, amber: CFG.LOOK_PRICE,
             mars: CFG.LOOK_PRICE, lagoon: CFG.LOOK_PRICE, throne: CFG.LOOK_PRICE, frost: CFG.LOOK_PRICE,
             bench: CFG.LOOK_PRICE, depot: CFG.LOOK_PRICE, lake: CFG.LOOK_PRICE, gum: CFG.LOOK_PRICE, savanna: CFG.LOOK_PRICE, library: CFG.LOOK_PRICE,
             chrome: CFG.LOOK_PRICE, cinema: CFG.LOOK_PRICE, canopy: CFG.LOOK_PRICE, nile: CFG.LOOK_PRICE, hazard: CFG.LOOK_PRICE, undrbed: CFG.LOOK_PRICE,
             lanes: CFG.LOOK_PRICE, circuit: CFG.LOOK_PRICE, bubbles: CFG.LOOK_PRICE, noir: CFG.LOOK_PRICE, beaker: CFG.LOOK_PRICE,
             crypt: CFG.LOOK_PRICE, parlour: CFG.LOOK_PRICE, porch: CFG.LOOK_PRICE, orchard: CFG.LOOK_PRICE, lamplit: CFG.LOOK_PRICE,
             wallppr: CFG.LOOK_PRICE, aida: CFG.LOOK_PRICE, midblvd: CFG.LOOK_PRICE, crate: CFG.LOOK_PRICE, teaprty: CFG.LOOK_PRICE, feeder: CFG.LOOK_PRICE, dawnlk: CFG.LOOK_PRICE, chapel: CFG.LOOK_PRICE, krewe: CFG.LOOK_PRICE, torches: CFG.LOOK_PRICE, enamel: CFG.LOOK_PRICE, clothln: CFG.LOOK_PRICE, fjord: CFG.LOOK_PRICE, aida2: CFG.LOOK_PRICE, novdawn: CFG.LOOK_PRICE, p_mi: CFG.LOOK_PRICE, p_oh: CFG.LOOK_PRICE, p_in: CFG.LOOK_PRICE, p_il: CFG.LOOK_PRICE, p_wi: CFG.LOOK_PRICE, p_mn: CFG.LOOK_PRICE },
  symbols: { classic: 0, dreamy: CFG.SET_PRICE, desert: CFG.SET_PRICE, casino: CFG.SET_PRICE,
             tarot: CFG.SET_PRICE, rainbow: CFG.SET_PRICE, element: CFG.SET_PRICE, german: CFG.SET_PRICE,
             hanafuda: CFG.SET_PRICE, goth: CFG.SET_PRICE, veg: CFG.SET_PRICE,
             xmas: CFG.SET_PRICE, sewing: CFG.SET_PRICE, dressup: CFG.SET_PRICE, office: CFG.SET_PRICE,
             bakery: CFG.SET_PRICE, love: CFG.SET_PRICE, easter: CFG.SET_PRICE, pets: CFG.SET_PRICE,
             july: CFG.SET_PRICE, thanks: CFG.SET_PRICE, yard: CFG.SET_PRICE, hween: CFG.SET_PRICE, sea: CFG.SET_PRICE,
             music: CFG.SET_PRICE, retro: CFG.SET_PRICE, bfast: CFG.SET_PRICE, racing: CFG.SET_PRICE, farm: CFG.SET_PRICE,
             newyear: CFG.SET_PRICE, studio: CFG.SET_PRICE, stpat: CFG.SET_PRICE,
             camping: CFG.SET_PRICE, bday: CFG.SET_PRICE, flower: CFG.SET_PRICE, beach: CFG.SET_PRICE,
             fair: CFG.SET_PRICE, school: CFG.SET_PRICE, woods: CFG.SET_PRICE, dino: CFG.SET_PRICE,
             space: CFG.SET_PRICE, pirate: CFG.SET_PRICE, castle: CFG.SET_PRICE, winter: CFG.SET_PRICE,
             garage: CFG.SET_PRICE, train: CFG.SET_PRICE, upnorth: CFG.SET_PRICE, candy: CFG.SET_PRICE, safari: CFG.SET_PRICE, nook: CFG.SET_PRICE,
             diner: CFG.SET_PRICE, movie: CFG.SET_PRICE, jungle: CFG.SET_PRICE, egypt: CFG.SET_PRICE, build: CFG.SET_PRICE, monster: CFG.SET_PRICE,
             bowl: CFG.SET_PRICE, robot: CFG.SET_PRICE, bath: CFG.SET_PRICE, noir: CFG.SET_PRICE, lab: CFG.SET_PRICE, quilt: CFG.SET_PRICE, quilt2: CFG.SET_PRICE, quilt3: CFG.SET_PRICE, quilt4: CFG.SET_PRICE,
             horror: CFG.SET_PRICE,
             gran: CFG.SET_PRICE, xst: CFG.SET_PRICE, neon: CFG.SET_PRICE, fruit2: CFG.SET_PRICE, wonder: CFG.SET_PRICE, birds: CFG.SET_PRICE, tackle: CFG.SET_PRICE, glass: CFG.SET_PRICE, mardi: CFG.SET_PRICE, tiki: CFG.SET_PRICE, kitch: CFG.SET_PRICE, laund: CFG.SET_PRICE, viking: CFG.SET_PRICE, xst2: CFG.SET_PRICE, deer: CFG.SET_PRICE, st_mi: CFG.SET_PRICE, st_oh: CFG.SET_PRICE, st_in: CFG.SET_PRICE, st_il: CFG.SET_PRICE, st_wi: CFG.SET_PRICE, st_mn: CFG.SET_PRICE }
};
const theme = {
  palette: 'classic', symbols: 'classic', unlockAll: false,
  owned: { palette: ['classic'], symbols: ['classic'] },
  home: { palette: 'classic', symbols: 'classic' },   // the last look worn that is really owned
  day: null                                            // { n, set }: today's try-on
};
// The debug switch answers here rather than by writing to theme.owned, so
// what the player actually bought is never touched: turning it off restores
// their real list exactly, because their real list was never changed.
const owns = (key, id) => theme.unlockAll || theme.owned[key].indexOf(id) >= 0;

// Everything painted on canvas asks for its colours here, so a palette reaches
// the playfield and not just the page chrome.
const pal = () => PALETTES[theme.palette] || PALETTES.classic;

function applyPalette() {
  const p = pal();
  const r = document.documentElement.style;
  r.setProperty('--felt', p.felt); r.setProperty('--felt2', p.felt2);
  r.setProperty('--gold', p.gold); r.setProperty('--ink', p.ink);
  r.setProperty('--dim', p.dim); r.setProperty('--table', p.table); r.setProperty('--table2', p.table2); r.setProperty('--stamp', stampInk(p));
  // the board background is built once into an offscreen image and reused every
  // frame, so without this it keeps serving the old colour after a theme change
  bgCache = null;
}

// Kept under its own key rather than in BANK, so what you own survives
// whatever the bank's own format does later.
function saveTheme() {
  try { localStorage.setItem('slotmatch.theme', JSON.stringify(theme)); } catch (e) {}
}
function loadTheme() {
  try {
    const raw = localStorage.getItem('slotmatch.theme');
    if (!raw) return;
    const t = JSON.parse(raw);
    // THE ORDER HERE USED TO BE LOAD-BEARING AND UNDEFENDED. unlockAll was set
    // last, which kept owns() honest while the merge ran. Moving that one line
    // up -- an obvious tidy -- made owns() say yes to everything, so the merge
    // found nothing to merge, the next saveTheme() wrote ['classic'], and every
    // purchase was gone for good. Nothing caught it: the owned-list tests are
    // in-page toggles, not a reload.
    //
    // So the merge no longer asks owns() anything. It tests the owned list
    // DIRECTLY, which unlockAll cannot affect, and the order below is now a
    // preference rather than a tripwire.
    theme.unlockAll = !!(t && t.unlockAll);
    for (const key of ['palette', 'symbols']) {
      const have = key === 'palette' ? PALETTES : SYMBOLSETS;
      if (t && Array.isArray(t.owned && t.owned[key])) {
        // Three looks were withdrawn: whoever bought one gets its price back, once,
        // since the next save writes a list without it.
        if (key === 'symbols') for (const gone of ['tales', 'greek', 'myth']) if (t.owned[key].indexOf(gone) >= 0) theme.refund = (theme.refund || 0) + CFG.SET_PRICE + CFG.LOOK_PRICE;
        for (const id of t.owned[key]) {
          if (have[id] && theme.owned[key].indexOf(id) < 0) theme.owned[key].push(id);
        }
      }
      if (t && t.home && theme.owned[key].indexOf(t.home[key]) >= 0) theme.home[key] = t.home[key];
    }
    if (t && t.day && SYMBOLSETS[t.day.set] && typeof t.day.n === 'number') theme.day = { n: t.day.n, set: t.day.set };
    // canWear() is right for this one: with the switch on, a look you do not
    // own is a look you are legitimately wearing, and so is today's try-on.
    // Yesterday's is neither, and gives way to the last look that is yours.
    for (const key of ['palette', 'symbols']) {
      const have = key === 'palette' ? PALETTES : SYMBOLSETS;
      theme[key] = t && have[t[key]] && canWear(key, t[key]) ? t[key] : theme.home[key];
      if (theme.owned[key].indexOf(theme[key]) >= 0) theme.home[key] = theme[key];
    }
    // 'auto' was the old phone-following value; anyone holding it gets Full
  } catch (e) {}
}

// A symbol set and the palette of the same name are one purchase. The ids
// differ (german / loden), so the pairing is by what they are called.
const pairedPalette = set =>
  Object.keys(PALETTES).find(p => PALETTES[p].name === SYMBOLSETS[set].name) || 'classic';

// What finishing a pair costs from here. Halves used to be sold separately, so
// somebody holding one pays only for the other and never twice for the first.
//
// One look is free every month (J's rule): the holiday's own where the month
// has one, and a seasonal one where it does not. Taken then, it is kept for
// good. The rest of the year it is on sale at the ordinary price, so nothing is
// ever missed, and the shop does not count the days.
const MONTH_LOOK = ['newyear', 'love', 'stpat', 'easter', 'flower', 'beach',
                    'july', 'fair', 'school', 'hween', 'thanks', 'xmas'];
const monthFree = (set, now) => MONTH_LOOK[(now || new Date()).getMonth()] === set;
const pairCost = set => {
  if (monthFree(set)) return 0;
  const p = pairedPalette(set);
  return (owns('symbols', set) ? 0 : THEME_PRICE.symbols[set] || 0) +
         (owns('palette', p) ? 0 : THEME_PRICE.palette[p] || 0);
};
/* One look to try on each day, free (J's idea): one you do not have, worn on
   every cabinet until the day turns over, and mixed with your own if you like. The
   next day it is another. Every look on sale comes round, and round again, so
   there is nothing here to hurry for: no clock, no count, nothing to collect.
   The pick is kept for the day, so buying it does not bring out a second. */
const reallyOwns = (key, id) => theme.owned[key].indexOf(id) >= 0;
const TRY_ORDER = (() => {                 // shuffled once and for good: two food looks in a row is dull
  let h = 20261224; const l = Object.keys(THEME_PRICE.symbols).filter(k => THEME_PRICE.symbols[k] > 0);
  for (let i = l.length - 1; i > 0; i--) { h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; const j = h % (i + 1); [l[i], l[j]] = [l[j], l[i]]; }
  return l;
})();
function todayTry(now) {
  now = now || new Date();
  const n = dayNo(now), was = theme.day;
  if (was && was.n === n) return was.set;
  const left = TRY_ORDER.filter(k => !monthFree(k, now) && !(reallyOwns('symbols', k) && reallyOwns('palette', pairedPalette(k))));
  let i = n % (left.length || 1);
  // buying one shortens the list, which could bring yesterday's straight back
  if (was && left[i] === was.set && left.length > 1) i = (i + 1) % left.length;
  theme.day = left.length ? { n, set: left[i] } : null;
  return left[i] || null;
}
const canWear = (key, id, now) => {
  if (owns(key, id)) return true;
  const set = todayTry(now);
  return !!set && id === (key === 'symbols' ? set : pairedPalette(set));
};
// Yesterday's try-on goes back when you next walk onto the floor, and never in
// the middle of a game. True if anything changed.
let triedOn = dayNo(new Date());
function tryOnBack(now) {
  const n = dayNo(now || new Date());
  if (n === triedOn) return false;
  triedOn = n;
  let off = false;
  for (const key of ['palette', 'symbols']) if (!canWear(key, theme[key], now)) { theme[key] = theme.home[key]; off = true; }
  if (off) wearLook(null, null);
  return off;
}
function buyPair(set) {
  const p = pairedPalette(set), cost = pairCost(set);
  if (owns('symbols', set) && owns('palette', p)) return true;
  if (!bankSpend(cost)) return false;
  if (!owns('symbols', set)) theme.owned.symbols.push(set);
  if (!owns('palette', p)) theme.owned.palette.push(p);
  saveTheme();
  SFX.made('bar2');
  return true;
}
function wearLook(set, palette) {
  if (set) theme.symbols = set;
  if (palette) theme.palette = palette;
  for (const key of ['palette', 'symbols']) if (reallyOwns(key, theme[key])) theme.home[key] = theme[key];
  applyPalette(); saveTheme();
  if (typeof musicSync === 'function') musicSync();   // the jukebox may be matching the look
  if (typeof pplBar === 'function') pplBar();
  // the paytable's little canvases are drawn once, so redraw them
  if (typeof slotBuildPaytable === 'function') slotBuildPaytable();
}

// Looks live INSIDE the shop, not in a panel of their own. They are bought with
// the same cash as everything else, and two separate places to spend one
// currency was a division with nothing behind it.
// Four bands of a palette, in the order the eye meets them on the board:
// the room behind everything, the table on it, the gold it is trimmed with
// and the ink it is written in.
function palettePreview(id) {
  const p = PALETTES[id] || PALETTES.classic;
  const box = document.createElement('span');
  box.style.cssText = 'display:inline-flex;border-radius:5px;overflow:hidden;' +
    'flex:none;box-shadow:0 0 0 1px rgba(255,255,255,.22)';
  // Widened to sit beside the symbol sample in the column next to it. At
  // 10px a swatch the palette looked like a footnote against six drawn
  // symbols, and the two halves of the shop are meant to be equals.
  for (const c of [p.felt, p.table, p.gold, p.ink]) {
    const sw = document.createElement('span');
    sw.style.cssText = 'width:21px;height:28px;background:' + c;
    box.appendChild(sw);
  }
  box.setAttribute('aria-hidden', 'true');
  return box;
}

// Three symbols of the set, drawn by the board's own drawSymbol so a preview
// can never show something the board would not. The active set is swapped in
// for the duration and put straight back: drawSymbol reads it off `theme`,
// and there is no version of it that takes a set.
function symbolPreview(id) {
  const cv = document.createElement('canvas');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = 84, H = 28;
  cv.width = W * dpr; cv.height = H * dpr;
  cv.style.cssText = 'width:' + W + 'px;height:' + H + 'px;flex:none';
  cv.setAttribute('aria-hidden', 'true');
  const g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const was = theme.symbols;
  theme.symbols = SYMBOLSETS[id] ? id : was;
  try {
    for (let i = 0; i < 3; i++) drawSymbol(g, i, 14 + i * 28, H / 2, 24);
  } finally {
    theme.symbols = was;              // put it back even if a symbol throws
  }
  return cv;
}

// All six, for a tile on a shelf. Painted once and kept: a shelf is rebuilt on
// every tap, and nothing about the art has changed.
const sixKept = {}; let sixSee = null;
function sixPreview(id) {
  if (sixKept[id]) return sixKept[id];
  const cv = document.createElement('canvas'), dpr = Math.min(2, window.devicePixelRatio || 1), W = 138, H = 92;
  cv.width = W * dpr; cv.height = H * dpr; cv.style.cssText = 'width:' + W + 'px;height:' + H + 'px;display:block;margin:0 auto'; cv.setAttribute('aria-hidden', 'true');
  // drawn when the tile comes near the screen: the shop is one long page now,
  // and painting every look on it at once would hold a phone up for seconds
  const paint = () => {
    const g = cv.getContext('2d'), was = theme.symbols; g.setTransform(dpr, 0, 0, dpr, 0, 0); theme.symbols = id;
    try { for (let i = 0; i < 6; i++) drawSymbol(g, i, 23 + (i % 3) * 46, 23 + (i / 3 | 0) * 46, 40); } finally { theme.symbols = was; }
  };
  if (typeof IntersectionObserver === 'function') {
    if (!sixSee) sixSee = new IntersectionObserver(L => { for (const e of L) if (e.isIntersecting) { sixSee.unobserve(e.target); e.target._paint(); } }, { rootMargin: '700px 0px' });
    cv._paint = paint; sixSee.observe(cv);
  } else paint();
  return (sixKept[id] = cv);
}

// What you are wearing, shown as the board would show it: all six symbols of
// the active set on the active palette's own table colour, inside the room
// colour. The shop used to open straight into two lists of things to buy with
// no sight of what you already had on, so there was nothing to compare an
// option TO -- which is most of what choosing a look is.
function activeLookCard() {
  const p = PALETTES[theme.palette] || PALETTES.classic;
  const card = document.createElement('div');
  card.style.cssText = 'margin:0 0 12px;padding:9px;border-radius:12px;background:' +
    p.felt + ';box-shadow:inset 0 0 0 1px rgba(255,255,255,.14)';
  const strip = document.createElement('div');
  strip.style.cssText = 'display:flex;gap:4px;justify-content:center';
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  for (let i = 0; i < CFG.SYMS; i++) {
    const S = 42;
    const cv = document.createElement('canvas');
    cv.width = cv.height = S * dpr;
    cv.style.cssText = 'width:' + S + 'px;height:' + S + 'px;flex:0 1 auto;' +
      'border-radius:7px;background:' + p.table;
    cv.setAttribute('aria-hidden', 'true');
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawSymbol(g, i, S / 2, S / 2, S * 0.92);
    strip.appendChild(cv);
  }
  card.appendChild(strip);
  const cap = document.createElement('div');
  const sn = (SYMBOLSETS[theme.symbols] || {}).name;
  // "Veggie Garden on Veggie Garden" is what the obvious line produces for
  // the pairing the shop is actually recommending, which reads as a bug.
  cap.textContent = sn === p.name ? sn + ' \u2014 the matched pair'
                                  : sn + ' on ' + p.name;
  cap.style.cssText = 'margin-top:7px;text-align:center;font-size:18px;color:' + p.dim;
  card.appendChild(cap);
  return card;
}

// Every price in the shop is written here, so what a look is priced in can
// change in one place rather than in a dozen strings.
const themeCost = n => 'Ƶ' + n.toLocaleString();

let lookAllMine = false;               // whether every look you own is laid out, or the first few
const LOOK_MINE = 4;
function buildThemePicker() {
  const host = document.getElementById('lookhost');
  if (!host || document.getElementById('themePick')) return;
  const wrap = document.createElement('div');
  wrap.id = 'themePick';
  wrap.style.cssText = 'font-size:18px';
  // One card per look: its name, one button, and its two halves side by side.
  // The button buys the pair, or wears it. Once it is owned each half is a
  // button of its own, and that is how looks get mixed.
  //
  // A locked half is not a button. A tap on a picture should not spend money;
  // the only thing here that does has the price written on it.
  // said on the card that was tapped, because the top of the list is well
  // off the screen by the time anyone reaches the last few
  const say2 = (set, msg) => {
    const card = document.querySelector('.lookcard[data-set="' + set + '"]');
    if (!card) return;
    const n = document.createElement('p');
    n.className = 'lookmsg';
    n.setAttribute('role', 'status');
    n.style.cssText = 'margin:0 0 8px;padding:0 4px;font-size:18px;color:#ffd18a;line-height:1.35';
    n.textContent = msg;
    card.insertBefore(n, card.lastChild);
  };
  const tryNow = theme.unlockAll ? null : todayTry();
  const half = (key, id, label) => {
    const have = canWear(key, id), on = have && theme[key] === id;
    const b = document.createElement(have ? 'button' : 'div');
    b.style.cssText = 'flex:1 1 0;min-width:0;min-height:44px;font-size:18px;padding:7px 4px;' +
      'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;' +
      'border-radius:10px;text-align:center';
    // A name is not a look. Every option carries a sample of the thing it
    // sells, drawn by the same code the board uses rather than by a picture
    // of it that could drift.
    b.appendChild(key === 'palette' ? palettePreview(id) : symbolPreview(id));
    const row = document.createElement('span');
    row.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:9px;min-height:24px';
    if (have) {
      const pip = document.createElement('span');
      pip.style.cssText = 'width:13px;height:13px;border-radius:50%;flex:none;' +
        (on ? 'background:var(--gold);box-shadow:0 0 0 4px rgba(232,191,90,.22)'
            : 'background:transparent;box-shadow:inset 0 0 0 2px rgba(255,255,255,.34)');
      row.appendChild(pip);
    }
    const nm = document.createElement('span');
    nm.textContent = label;
    if (on) nm.style.cssText = 'font-weight:700';
    row.appendChild(nm);
    b.appendChild(row);
    if (have) {
      if (on) b.style.cssText += ';border-color:var(--gold);background:rgba(232,191,90,.18)';
      const table = key === 'palette' ? PALETTES : SYMBOLSETS;
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute('aria-label', table[id].name + ' ' + label.toLowerCase() + (on ? ', worn now' : ', tap to wear'));
      b.onclick = () => {
        if (key === 'palette') wearLook(null, id); else wearLook(id, null);
        buildThemePickerRefresh();
      };
    }
    return b;
  };
  const lookCard = set => {
    const p = pairedPalette(set), name = SYMBOLSETS[set].name, cost = pairCost(set);
    const both = owns('symbols', set) && owns('palette', p);
    const some = !both && (owns('symbols', set) || owns('palette', p));
    const wearing = theme.symbols === set && theme.palette === p, worn = both && wearing;
    const trying = !both && set === tryNow;
    const card = document.createElement('div');
    card.className = 'lookcard'; card.dataset.set = set;
    card.style.cssText = 'margin-bottom:9px;padding:8px;border-radius:12px;background:rgba(255,255,255,.05);' +
      'box-shadow:inset 0 0 0 1px ' + (wearing ? 'var(--gold)' : 'rgba(255,255,255,.12)');
    const top = document.createElement('div');
    top.style.cssText = 'display:flex;align-items:center;gap:9px;min-height:44px;margin-bottom:7px';
    const nm = document.createElement('span');
    nm.textContent = name;
    nm.style.cssText = 'flex:1 1 0;min-width:0;font-weight:700;font-size:19px;line-height:1.2;padding-left:4px';
    top.appendChild(nm);
    if (worn) {
      const w = document.createElement('span');
      w.textContent = 'Wearing both';
      w.style.cssText = 'color:var(--gold);font-size:18px;padding-right:6px';
      top.appendChild(w);
    } else {
      const b = document.createElement('button');
      b.style.cssText = 'flex:none;min-height:44px;font-size:18px;padding:8px 13px';
      if (both) {
        b.textContent = 'Wear both';
        b.setAttribute('aria-label', 'Wear ' + name + ', symbols and palette');
        b.onclick = () => { wearLook(set, p); buildThemePickerRefresh(); };
      } else {
        b.textContent = !cost ? 'Take it, free' : (some ? 'Finish the pair ' : 'Buy ') + themeCost(cost);
        b.style.cssText += ';font-weight:700;color:var(--gold);font-variant-numeric:tabular-nums';
        if (BANK.wallet < cost) b.style.opacity = '.75';
        b.setAttribute('aria-label', (some ? 'Finish the ' + name + ' pair' : 'Buy ' + name +
          ', symbols and palette together') + ', ' + (cost ? themeCost(cost) : 'free this month'));
        b.onclick = () => {
          // buying puts it on straight away: nobody buys a look to not wear it
          if (buyPair(set)) {
            wearLook(set, p); syncBar();
            // it leaves today's list, so go up to where it is being worn
            buildThemePickerRefresh(); document.getElementById('looksScreen').scrollTop = 0;
          }
          else {
            buildThemePickerRefresh();
            say2(set, 'Not enough in the wallet yet. The match board and the coin pusher are free, and they pay.');
          }
        };
      }
      top.appendChild(b);
    }
    card.appendChild(top);
    const halves = document.createElement('div');
    halves.style.cssText = 'display:flex;gap:8px';
    halves.appendChild(half('symbols', set, 'Symbols'));
    halves.appendChild(half('palette', p, 'Palette'));
    card.appendChild(halves);
    if (trying) {
      const b = document.createElement('button');
      b.className = 'trybtn';
      b.style.cssText = 'display:block;width:100%;min-height:48px;margin-top:8px;font-size:19px;font-weight:700';
      b.textContent = wearing ? 'Back to my own look' : 'Try it on, free';
      b.setAttribute('aria-label', wearing ? 'Take off ' + name + ' and go back to my own look' : 'Try on ' + name + ' today, free');
      b.onclick = () => { if (wearing) wearLook(theme.home.symbols, theme.home.palette); else wearLook(set, p); buildThemePickerRefresh(); };
      card.appendChild(b);
      const q = document.createElement('p');
      q.textContent = 'Yours for today.';
      q.style.cssText = 'margin:8px 4px 2px;font-size:18px;color:var(--dim);line-height:1.35';
      card.appendChild(q);
    }
    return card;
  };
  // On a shelf, a look is a tile in its own colors with all six symbols and one
  // button. It stays where it is once it is bought, and the button turns to Wear.
  const lookTile = set => {
    const id = pairedPalette(set), p = PALETTES[id], name = SYMBOLSETS[set].name, cost = pairCost(set);
    const both = owns('symbols', set) && owns('palette', id), some = !both && (owns('symbols', set) || owns('palette', id));
    const wearing = theme.symbols === set && theme.palette === id;
    const card = document.createElement('div'); card.className = 'lookcard looktile' + (wearing ? ' worn' : ''); card.dataset.set = set;
    card.style.background = 'linear-gradient(' + p.felt + ',' + p.felt2 + ')';
    const nm = document.createElement('span'); nm.className = 'ltname'; nm.textContent = name; nm.style.color = p.ink;
    const pic = document.createElement('div'); pic.className = 'ltpic'; pic.style.background = 'linear-gradient(' + p.table + ',' + p.table2 + ')'; pic.appendChild(sixPreview(set));
    const b = document.createElement('button'); b.style.cssText = 'color:' + p.gold + ';background:' + p.table2 + ';border-color:' + p.gold;
    b.textContent = both ? (wearing ? 'Wearing' : 'Wear') : !cost ? 'Take it, free' : (some ? 'Finish ' : 'Buy ') + themeCost(cost);
    b.setAttribute('aria-label', both ? (wearing ? 'Wearing ' : 'Wear ') + name : (some ? 'Finish the ' + name + ' pair' : 'Buy ' + name + ', symbols and palette together') + ', ' + (cost ? themeCost(cost) : 'free this month'));
    if (both && wearing) b.setAttribute('aria-pressed', 'true');
    b.onclick = () => {
      if (both) { wearLook(set, id); buildThemePickerRefresh(); return; }
      if (buyPair(set)) { wearLook(set, id); syncBar(); buildThemePickerRefresh(); return; }
      buildThemePickerRefresh();
      const c = document.querySelector('.looktile[data-set="' + set + '"]'), n = document.createElement('p');
      if (!c) return;
      n.className = 'lookmsg wide'; n.setAttribute('role', 'status'); n.textContent = 'Not enough in the wallet yet. The match board and the coin pusher are free, and they pay.';
      // a full row of its own, under the pair of tiles it is about
      const kids = [...c.parentElement.children], at = kids.indexOf(c); c.parentElement.insertBefore(n, kids[at % 2 ? at + 1 : at + 2] || null);
    };
    card.append(nm, pic, lookSong(set), b); return card;
  };
  const all = Object.keys(SYMBOLSETS);
  // Owning either half counts as yours: that half can already be worn.
  const mine = all.filter(k => owns('symbols', k) || owns('palette', pairedPalette(k)));
  const gifts = all.filter(k => mine.indexOf(k) < 0 && monthFree(k));
  const fit = all.filter(k => k === tryNow && gifts.indexOf(k) < 0 && pairCost(k) > 0);
  const shelves = [['Today', gifts.concat(fit)], ['Yours', mine]].concat(LOOK_GROUPS);
  // One long page, every shelf under the last, and the row across the top jumps
  // to them. It was one shelf at a time, and nothing said there were more.
  let sec = null;
  const add = el => (sec || wrap).appendChild(el);
  const head = (text) => { const h = document.createElement('h2'); h.textContent = text; h.style.cssText = 'margin:4px 2px 8px;font-size:19px;color:var(--gold);font-weight:700'; add(h); };
  const note = (text) => { const n = document.createElement('p'); n.textContent = text; n.style.cssText = 'margin:7px 0 0;font-size:18px;color:var(--dim);line-height:1.4'; add(n); };
  const shown = shelves.filter(x => x[1].length);
  for (const [label, list] of shown) {
    sec = document.createElement('section'); sec.className = 'lookshelf'; sec.dataset.shelf = label; wrap.appendChild(sec);
    if (label === shown[0][0]) add(activeLookCard());
    if (label === 'Today') {
      if (gifts.length) { head('Free this month'); gifts.forEach(k => add(lookCard(k))); }
      if (fit.length) { head('Try it today'); fit.forEach(k => add(lookCard(k))); }
    } else if (label === 'Yours') {
      head('Yours \u00b7 ' + list.length + ' of ' + all.length);
      // what you have on first, then the rest; a long list folds, or it would
      // stand between you and the shop
      const on = k => (k === theme.symbols || pairedPalette(k) === theme.palette ? 0 : 1), order = list.slice().sort((x, y) => on(x) - on(y));
      (lookAllMine ? order : order.slice(0, LOOK_MINE)).forEach(k => add(lookCard(k)));
      if (order.length > LOOK_MINE) {
        const b = document.createElement('button'); b.id = 'lookmine'; b.setAttribute('aria-expanded', String(lookAllMine));
        b.textContent = lookAllMine ? 'Show fewer' : 'Show all ' + order.length + ' of yours';
        b.onclick = () => { lookAllMine = !lookAllMine; buildThemePickerRefresh(); if (!lookAllMine) lookJump('Yours', true); };
        add(b);
      }
    } else {
      const got = list.filter(k => mine.indexOf(k) >= 0).length; head(label + ' \u00b7 ' + list.length + (got ? ', ' + got + ' yours' : ''));
      const grid = document.createElement('div'); grid.className = 'lookgrid'; for (const set of list) grid.appendChild(lookTile(set)); add(grid);
    }
  }
  host.appendChild(wrap);
  buildLookTabs(shown);
}
/* The row across the top: tap one to jump there, and the lit one follows as the
   page scrolls, sliding the row along with it. An arrow at either end says when
   there is more of the row that way. */
let lookHold = 0;                      // while a jump is under way the light stays where it was sent
function buildLookTabs(shelves) {
  const bar = document.getElementById('lookjump');
  if ([...bar.children].map(b => b.dataset.shelf).join() !== shelves.map(x => x[0]).join()) {
    bar.innerHTML = '';
    for (const [label] of shelves) {
      const b = document.createElement('button'); b.textContent = label; b.dataset.shelf = label;
      b.addEventListener('click', () => { SFX.swap(); lookJump(label); });
      bar.appendChild(b);
    }
  }
  lookSpy();
}
const lookShelfEl = label => document.querySelector('.lookshelf[data-shelf="' + label + '"]');
function lookJump(label, quiet) {
  const scr = document.getElementById('looksScreen'), el = lookShelfEl(label), bar = document.getElementById('lookbar');
  if (!el) return;
  const to = Math.max(0, scr.scrollTop + el.getBoundingClientRect().top - scr.getBoundingClientRect().top - bar.offsetHeight - 2);
  lookHold = performance.now() + 700; lookLight(label);
  // a short hop glides; a long one would be a blur, so it just arrives
  scr.scrollTo({ top: to, behavior: quiet || Math.abs(to - scr.scrollTop) > 2400 ? 'auto' : 'smooth' });
}
function lookLight(label) {
  const bar = document.getElementById('lookjump');
  for (const b of bar.children) {
    const on = b.dataset.shelf === label;
    if (on === (b.getAttribute('aria-current') === 'true')) continue;
    if (!on) { b.removeAttribute('aria-current'); continue; }
    b.setAttribute('aria-current', 'true');
    bar.scrollTo({ left: b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
  }
}
function lookSpy() {
  const scr = document.getElementById('looksScreen'), bar = document.getElementById('lookbar');
  if (!scr.clientHeight || performance.now() < lookHold) return;
  const line = bar.getBoundingClientRect().bottom + 60; let now = null;
  for (const s of document.querySelectorAll('.lookshelf')) if (!now || s.getBoundingClientRect().top <= line) now = s;
  // the last shelf may be too short to ever reach the line
  if (scr.scrollTop + scr.clientHeight >= scr.scrollHeight - 4) now = [...document.querySelectorAll('.lookshelf')].pop();
  if (now) lookLight(now.dataset.shelf);
  lookEnds();
}
function lookEnds() {
  const bar = document.getElementById('lookjump');
  document.getElementById('lookprev').classList.toggle('on', bar.scrollLeft > 8);
  document.getElementById('looknext').classList.toggle('on', bar.scrollLeft + bar.clientWidth < bar.scrollWidth - 8);
}
function lookWire() {
  const bar = document.getElementById('lookjump'), scr = document.getElementById('looksScreen');
  let due = false; const soon = f => () => { if (due) return; due = true; requestAnimationFrame(() => { due = false; f(); }); };
  scr.addEventListener('scroll', soon(lookSpy), { passive: true });
  bar.addEventListener('scroll', lookEnds, { passive: true });
  for (const [id, way] of [['lookprev', -1], ['looknext', 1]]) document.getElementById(id).addEventListener('click', () => bar.scrollBy({ left: way * bar.clientWidth * .7, behavior: 'smooth' }));
}
lookWire();
// Turning the switch off can leave the player WEARING something they do not
// own. Rather than refuse, it falls back to the default, which they always
// have -- silently dropping them to a look they did not choose would be
// worse, so the picker says so.
function unlockAllSet(on) {
  theme.unlockAll = !!on;
  let dropped = '';
  if (!theme.unlockAll) {
    for (const key of ['palette', 'symbols']) {
      if (!canWear(key, theme[key])) {
        const table = key === 'palette' ? PALETTES : SYMBOLSETS;
        dropped = (table[theme[key]] || {}).name || theme[key];
        theme[key] = 'classic';
      }
    }
    if (dropped) applyPalette();
  }
  saveTheme();
  const b = document.getElementById('unlockb');
  if (b) {
    b.textContent = theme.unlockAll ? 'Unlock everything \u2014 ON' : 'Unlock everything';
    b.setAttribute('aria-pressed', theme.unlockAll ? 'true' : 'false');
  }
  // This used to overwrite unlockNote, which is the control's OWN description
  // in the markup -- so once the message had been shown, the switch never
  // explained itself again for the life of the page. Its own line now.
  const n2 = document.getElementById('unlockDrop');
  if (n2) n2.textContent = dropped
    ? 'Back to what you bought. You were wearing ' + dropped +
      ', which you do not own, so the look went back to Fruit Machine.'
    : '';
  if (screenNow === 'looks') buildThemePickerRefresh();
}

function buildThemePickerRefresh() {
  const old = document.getElementById('themePick'), scr = document.getElementById('looksScreen'), at = scr.scrollTop;
  // hold on to the tile nearest the top: a look just bought makes the list of
  // yours longer, and that must not push the page along under a thumb
  const line = scr.getBoundingClientRect().top + 60, mark = scr.clientHeight ? [...document.querySelectorAll('.looktile')].find(t => t.getBoundingClientRect().bottom > line) : null;
  const near = mark && mark.getBoundingClientRect().top < line + scr.clientHeight - 60 ? { set: mark.dataset.set, y: mark.getBoundingClientRect().top } : null;
  if (old) old.remove();
  buildThemePicker();
  scr.scrollTop = at;
  const back = near && document.querySelector('.looktile[data-set="' + near.set + '"]');
  if (back) scr.scrollTop += back.getBoundingClientRect().top - near.y;
  lookSpy();
}

loadTheme();
applyPalette();
// The picker is built from boot.js, not from a timer
// here. A setTimeout(0) in this file can fire in the gap between one script
// tag and the next, before floor.js has defined BANK -- which made the picker
// appear or not appear at random. Boot runs last, so it is deterministic.

function drawSymbol(g, s, cx, cy, u) {
  // A tight dark halo is what keeps a symbol legible on any palette. It is laid
  // in one pass and the art is then drawn again over it with the shadow off:
  // drawn in a single pass, every fill inside a symbol casts its own shadow on
  // the one before it and the piece comes out seamed.
  const set = SYMBOLSETS[theme.symbols] || SYMBOLSETS.classic;
  const paint = (set.paint && set.paint[s]) || SYMBOLSETS.classic.paint[s];
  if (!paint) return;                    // never throw over a bad index
  g.save(); g.translate(cx, cy);
  g.lineJoin = 'round'; g.lineCap = 'round';
  // A set may ask for a BRIGHT rim on particular symbols. The dark halo
  // below keeps a light symbol off a light table; it does nothing for a
  // dark symbol on a dark table, which is the case this project keeps
  // meeting -- the spade, the pentacle, the wagon wheel's tyre. Those were
  // each solved by hand inside the painter. This does it from the set, so
  // a dark symbol can be given an edge without its art being rewritten.
  //
  // Laid first and WIDER than the dark halo, so what survives is a bright
  // outer ring with the dark one tight inside it. Three passes because a
  // single shadow is too faint to carry at 44px.
  const halo = set.halo && set.halo[s];
  if (halo) {
    g.shadowColor = halo;
    g.shadowBlur = u * .11;
    for (let i = 0; i < 3; i++) paint(g, u);
  }
  g.shadowColor = 'rgba(0,0,0,.8)';
  g.shadowBlur = u * .05;
  paint(g, u);
  g.shadowColor = 'transparent'; g.shadowBlur = 0;
  paint(g, u);
  g.restore();
}



/* ---------- Rainbow: six shapes, six colours ----------
   The shapes do the work and the colour is reinforcement, which is the house
   rule every other set follows and the one this set's premise fights. Measured
   before drawing: circle/square 1.74px apart at the size a cell really gets,
   cross/diamond 1.85px, and circle/oval 4.23px -- the pair that intuition said
   would be the problem turned out to be among the most distinct in the set.

   The hues are the deepest that clear 3:1 against all seven playfields, which
   Desert Sunset decides every time: a richer red than #f2626c fails there, and
   a richer purple than #b47fd4 does too. */
const RP = SYMBOLSETS.rainbow.paint;
/* Cut like hard candy (December 2026): each shape has a flat top and a slope
   round it, every slope lit by the way it faces, and a hard shine across the
   top. The outline and the middle color are the ones measured above. */
const rbCut = (pts, k, col, dark, soft) => inCell(g => {
  const n = pts.length, inn = pts.map(([x, y]) => [x * k, y * k]), P = a => 'M' + a.map(p => p[0].toFixed(4) + ' ' + p[1].toFixed(4)).join('L') + 'Z';
  const cut = typeof k === 'number' ? inn : pts, whole = soft || P(pts);
  g.save(); g.clip(new Path2D(whole));
  cPath(g, whole, col[1]);
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n], r = cut[(i + 1) % n], s = cut[i], a = Math.atan2(q[1] - p[1], q[0] - p[0]) - Math.PI / 2, lit = Math.cos(a + Math.PI * .75) * .5 + .5;
    const o = 1.12, d = P([[p[0] * o, p[1] * o], [q[0] * o, q[1] * o], r, s]);
    cPath(g, d, lit > .5 ? col[0] : col[2]); g.globalAlpha = Math.abs(lit - .5) * 1.1; cPath(g, d, lit > .5 ? '#ffffff' : dark); g.globalAlpha = 1;
    cPath(g, `M${p[0]} ${p[1]}L${s[0]} ${s[1]}`, null, 'rgba(255,255,255,.34)', .012);
  }
  cPath(g, P(cut), cGrad(g, -.25, -.28, .25, .3, col[0], col[1], col[2]), 'rgba(255,255,255,.55)', .016);
  g.save(); g.clip(new Path2D(P(cut)));                      // the shine, with a hard lower edge
  cPath(g, 'M-.6 -.6H.6V-.16Q.05 -.02 -.6 .10Z', 'rgba(255,255,255,.30)'); g.restore();
  g.restore();
  cPath(g, whole, null, dark, .034);
  g.fillStyle = 'rgba(255,255,255,.92)'; const t = cut.reduce((m, p) => p[0] * .7 + p[1] < m[0] * .7 + m[1] ? p : m);
  g.beginPath(); g.ellipse(t[0] * .78, t[1] * .80, .046, .024, -.6, 0, 7); g.fill();
});
const rbRound = (n, a, b, w) => Array.from({ length: n }, (_, i) => { const t = (i + (w || 0)) / n * Math.PI * 2 - Math.PI / 2; return [Math.cos(t) * a, Math.sin(t) * b]; });
RP[0] = rbCut(rbRound(10, .455, .455, .5), .64, ['#ff9ba2', '#ee4b58', '#b82434'], '#6d1420', 'M0 -.445A.445 .445 0 1 1 0 .445A.445 .445 0 1 1 0 -.445Z');
RP[1] = rbCut([[-.30, -.355], [.30, -.355], [.355, -.30], [.355, .30], [.30, .355], [-.30, .355], [-.355, .30], [-.355, -.30]], .66, ['#ffc27a', '#f58418', '#bd5604'], '#6b3202');
RP[2] = rbCut([[0, -.44], [.43, .32], [-.43, .32]].map(p => [p[0], p[1] - .0]), .52, ['#fff6b8', '#f7cc26', '#c08e06'], '#6a4c02');
RP[3] = rbCut([[0, -.45], [.35, 0], [0, .45], [-.35, 0]], .56, ['#8df0a4', '#35b052', '#1a7834'], '#0e4a1a');
RP[4] = rbCut([[-.155, -.43], [.155, -.43], [.155, -.155], [.43, -.155], [.43, .155], [.155, .155], [.155, .43], [-.155, .43], [-.155, .155], [-.43, .155], [-.43, -.155], [-.155, -.155]], .74, ['#9adcff', '#3a94dc', '#1c5fa0'], '#0e3456');
RP[5] = rbCut(rbRound(10, .455, .285, .5), .66, ['#e3b8f6', '#ae66dc', '#7a38a8'], '#421c5e', 'M0 -.28A.44 .28 0 1 1 0 .28A.44 .28 0 1 1 0 -.28Z');

/* ---------- Elements: lightning, water, air, earth, ice, fire ----------
   It was wood, water, air, earth, metal, fire: two systems at once, with a
   log and a chain standing in for elements and a fire that read as a heart.

   A flame and a droplet are the trap in this set. Both are a teardrop with a
   point on top, and drawn the obvious way they share 89% of their outline. So
   the fire has three tongues and fills the cell, and the droplet stays slim. */
const EP = SYMBOLSETS.element.paint;

EP[0] = inCell(g => {                   // lightning, out of its own small cloud
  const d = 'M.10 -.30L-.27 .12H-.045L-.15 .49L.30 -.04H.05L.235 -.30Z';
  cPath(g, d, cGrad(g, -.2, -.3, .2, .45, '#fff7b0', '#ffd62e', '#f29a00'), '#6b4300', .034); cPath(g, 'M-.0 -.10L-.15 .06M.0 .10L-.075 .33', null, 'rgba(255,255,255,.85)', .03);
  const c = 'M-.29 -.19C-.41 -.19 -.42 -.34 -.31 -.355C-.30 -.45 -.17 -.48 -.10 -.42C-.03 -.50 .13 -.49 .16 -.405C.25 -.44 .36 -.38 .345 -.30C.42 -.27 .40 -.19 .31 -.19Z'; cPath(g, c, cGrad(g, 0, -.48, 0, -.19, '#a9b8d4', '#66779c', '#3b4868'), '#c8d6f0', .046); cPath(g, c, null, '#1a2238', .022); cPath(g, 'M-.25 -.345C-.235 -.40 -.18 -.42 -.13 -.395M.0 -.41C.03 -.435 .08 -.435 .105 -.41', null, 'rgba(240,246,255,.85)', .026);
}, 0, 0);

EP[1] = inCell(g => {                    // water
  const d = 'M0 -.47C.08 -.28 .335 -.08 .335 .145C.335 .33 .19 .46 0 .46C-.19 .46 -.335 .33 -.335 .145C-.335 -.08 -.08 -.28 0 -.47Z';
  cPath(g, d, cGrad(g, -.2, -.4, .2, .45, '#a5e2ff', '#2f9bf0', '#0f4fae'), '#082c66', .03);
  g.save(); g.clip(new Path2D(d)); cPath(g, 'M-.4 .18Q-.27 .06 -.13 .16T.13 .16T.4 .12V.5H-.4Z', 'rgba(10,60,160,.55)', 'rgba(190,235,255,.85)', .026); g.restore();
  cPath(g, 'M-.17 -.06C-.23 .02 -.245 .08 -.24 .15', null, 'rgba(255,255,255,.9)', .045);
});

EP[2] = inCell(g => {                   // air: a twister, throwing leaves
  g.lineCap = 'round'; const line = '#2f2a5e';
  // the funnel is one solid body, leaning, and the bands wrap it
  const f = 'M-.44 -.36C-.40 -.18 -.26 -.10 -.20 .02C-.15 .12 -.20 .20 -.12 .30C-.08 .36 -.05 .42 .02 .47C.03 .40 .08 .35 .10 .27C.13 .17 .20 .12 .25 .0C.30 -.12 .42 -.18 .44 -.36Z';
  cPath(g, f, cGrad(g, -.4, 0, .4, 0, '#f4f0ff', '#b4a6ec', '#6c5cb8'), line, .036); g.save(); g.clip(new Path2D(f));
  for (const [y, w, x] of [[-.20, .44, 0], [-.06, .34, .02], [.075, .26, .03], [.20, .20, .0], [.32, .14, -.01]]) { cPath(g, `M${x - w} ${y - .05}Q${x} ${y + .09} ${x + w} ${y - .05}`, null, line, .058); cPath(g, `M${x - w} ${y - .02}Q${x} ${y + .12} ${x + w} ${y - .02}`, null, 'rgba(255,255,255,.75)', .026); } g.restore(); cPath(g, f, null, line, .036);
  g.beginPath(); g.ellipse(0, -.36, .445, .105, 0, 0, 7); g.fillStyle = cGrad(g, -.4, 0, .4, 0, '#ffffff', '#cfc6f8'); g.fill(); g.strokeStyle = line; g.lineWidth = .034; g.stroke(); g.beginPath(); g.ellipse(.02, -.345, .27, .052, 0, 0, 7); g.fillStyle = '#7a6ac4'; g.fill(); g.strokeStyle = line; g.lineWidth = .02; g.stroke();
  for (const [x, y, r] of [[.38, .06, .7], [-.37, .12, -.9], [.29, .34, .2]]) { g.save(); g.translate(x, y); g.rotate(r); cPath(g, 'M-.075 0C-.03 -.055 .04 -.05 .08 0C.04 .05 -.03 .055 -.075 0Z', '#8fe06a', '#1c4a1c', .022); g.restore(); }
  cPath(g, 'M-.36 .30Q-.29 .25 -.24 .30M.36 .20Q.42 .17 .46 .21', null, '#e4dcff', .030);
}, 0, -0.02);

EP[3] = inCell(g => {                    // earth
  const R = .43;
  cDot(g, 0, 0, R, cBall(g, 0, 0, R, '#7be3e0', '#1f9aa8', '#0b4a66'), '#062a3d', .03);
  g.save(); g.beginPath(); g.arc(0, 0, R - .012, 0, Math.PI * 2); g.clip();
  const land = cGrad(g, -.4, -.4, .4, .4, '#c4f37e', '#5fc24b', '#237a34');
  for (const d of ['M-.44 -.16C-.36 -.36 -.18 -.44 -.02 -.38C.06 -.34 .02 -.27 -.03 -.24C.03 -.20 .01 -.14 -.05 -.12C-.10 -.10 -.10 -.03 -.15 .00C-.19 -.03 -.24 -.02 -.23 .05C-.30 .04 -.32 -.04 -.44 -.06Z',
    'M-.14 .06C-.02 .00 .13 .07 .13 .16C.12 .25 .05 .28 .02 .37C-.02 .42 -.07 .38 -.07 .31C-.08 .23 -.17 .18 -.14 .06Z',
    'M.20 -.17C.26 -.24 .40 -.20 .48 -.12V.16C.42 .26 .36 .28 .32 .22C.31 .14 .32 .08 .26 .04C.17 .02 .15 -.10 .20 -.17Z',
    'M.13 -.36C.24 -.42 .38 -.32 .42 -.22C.34 -.22 .28 -.28 .21 -.27C.15 -.27 .10 -.31 .13 -.36Z']) cPath(g, d, land, '#0f4a25', .022);
  cPath(g, 'M-.20 -.46H.16Q.10 -.37 -.02 -.395Q-.12 -.36 -.20 -.46Z', '#ffffff');
  g.restore();
  g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(-.21, -.24, .10, .05, -.7, 0, 7); g.fill();
});

EP[4] = inCell(g => {                    // ice -- open between the arms, or it fills in to a disc like the globe
  const p = new Path2D(), arm = new Path2D('M0 0V-.44M0 -.25L-.105 -.355M0 -.25L.105 -.355');
  for (let i = 0; i < 6; i++) p.addPath(arm, new DOMMatrix().rotate(i * 60));
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = '#0d5570'; g.lineWidth = .102; g.stroke(p);
  g.strokeStyle = cGrad(g, -.3, -.4, .3, .4, '#ffffff', '#c4fbff', '#6fe0ee'); g.lineWidth = .06; g.stroke(p);
  cPath(g, 'M0 -.095L.082 -.0475V.0475L0 .095L-.082 .0475V-.0475Z', '#ffffff', '#0d5570', .02);
});

EP[5] = inCell(g => {                    // fire -- three tongues, because one is a droplet
  cPath(g, 'M.02 -.48C.06 -.34 .15 -.27 .19 -.13C.26 -.17 .31 -.24 .32 -.36C.44 -.18 .48 .0 .46 .13C.43 .35 .23 .47 0 .47C-.24 .47 -.44 .34 -.46 .11C-.47 -.02 -.44 -.14 -.37 -.28C-.34 -.17 -.29 -.11 -.22 -.07C-.19 -.23 -.06 -.32 .02 -.48Z', cGrad(g, 0, -.45, 0, .45, '#ff7a2e', '#f2371f', '#b3101c'), '#5c0610', .03);
  cPath(g, 'M.02 -.22C.05 -.08 .14 -.02 .17 .08C.21 .06 .25 .02 .27 -.05C.33 .06 .34 .14 .32 .22C.28 .35 .16 .42 0 .42C-.17 .42 -.29 .34 -.32 .20C-.34 .10 -.32 .04 -.28 -.04C-.26 .03 -.22 .07 -.17 .09C-.15 -.03 -.03 -.10 .02 -.22Z', '#ffa62b');
  cPath(g, 'M.01 .05C.04 .13 .15 .17 .15 .27C.15 .36 .08 .41 0 .41C-.09 .41 -.15 .36 -.15 .27C-.15 .18 -.03 .14 .01 .05Z', '#fff0a0');
});


/* ---------- Acorns & Bells: the German and Swiss suits ----------
   Acorns, leaves, hearts and bells are German; shields and roses are Swiss.
   The deck family is shared, so the set is a hybrid on purpose, and hearts is
   what fills the sixth slot that left it one short.

   Measured before drawing, which the plan said could not be done for this one:
   the six sit 2.05px apart at their closest, acorn against leaf, and both
   variants tried -- a flatter bell, a wider rosette -- came out worse. So the
   acorn's cap and the leaf's vein are doing real work, not decoration.

   Hearts is #f26d76 rather than a proper red: #e2434f measures 2.70 against
   Desert Sunset, which decides every colour in this game. */
const GP = SYMBOLSETS.german.paint;

GP[0] = (g, u) => {                      // leaves -- the German Laub, pointed
  // Tilted. Upright it was the narrowest thing in the set at 57% of its
  // square, leaving the corners empty; on the diagonal it fills the cell and
  // the lean is a second thing telling it from the acorn beside it.
  g.save();
  g.rotate(-0.44);
  const gr = g.createLinearGradient(-u * .25, -u * .35, u * .25, u * .35);
  gr.addColorStop(0, '#8fd870'); gr.addColorStop(1, '#3f8f34');
  g.fillStyle = gr; g.strokeStyle = '#1e4d1a'; g.lineWidth = u * .026;
  g.beginPath();
  g.moveTo(0, -u * .46);
  g.bezierCurveTo(u * .42, -u * .15, u * .34, u * .31, 0, u * .42);
  g.bezierCurveTo(-u * .34, u * .31, -u * .42, -u * .15, 0, -u * .46);
  g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = 'rgba(20,62,16,.65)'; g.lineWidth = u * .024;
  g.beginPath(); g.moveTo(0, -u * .38); g.lineTo(0, u * .46); g.stroke();
  g.lineWidth = u * .014;
  for (const t of [-.16, .02, .20]) {    // the vein, which is half of what
    g.beginPath(); g.moveTo(0, t * u);   // separates it from the acorn
    g.lineTo(u * .21, t * u - u * .11); g.stroke();
    g.beginPath(); g.moveTo(0, t * u);
    g.lineTo(-u * .21, t * u - u * .11); g.stroke();
  }
  g.restore();
};

GP[1] = (g, u) => {                      // acorns
  // Tilted the OTHER way to the leaf beside it, the same trick the carrot
  // and the pea pod use in Veggie Garden.
  //
  // This said acorn and leaf were "the closest pair in the set and always have
  // been". They are not, and were not: as drawn the set's closest pairs are
  // Acorns/Shields 74.3%, Acorns/Hearts 72.8%, Acorns/Roses 72.7%, and
  // Acorns/Leaves does not make the top eight. The claim came from a
  // pre-drawing measurement of a different quantity and was carried over.
  // The tilt is still worth keeping -- it moves the set's closest pair from
  // 77.0% to 74.3% as drawn, and 77.8% to 75.7% with position discounted, so
  // it is not an artefact of where the shapes sit -- but it is helping the
  // acorn against the SHIELD, which is what it is actually near.
  g.save(); g.translate(-u * .035, 0); g.rotate(.38);
  g.translate(0, u * .023);              // measured, with the longer stalk on
  const body = g.createLinearGradient(-u * .2, 0, u * .25, u * .3);
  body.addColorStop(0, '#e0ad63'); body.addColorStop(1, '#9c6526');
  g.fillStyle = body; g.strokeStyle = '#4e2f0c'; g.lineWidth = u * .026;
  g.beginPath();
  g.moveTo(-u * .30, -u * .14);
  g.bezierCurveTo(-u * .34, u * .28, -u * .12, u * .46, 0, u * .46);
  g.bezierCurveTo(u * .12, u * .46, u * .34, u * .28, u * .30, -u * .14);
  g.closePath(); g.fill(); g.stroke();
  const cap = g.createLinearGradient(0, -u * .46, 0, -u * .08);
  cap.addColorStop(0, '#b3843f'); cap.addColorStop(1, '#5e3a0f');
  g.fillStyle = cap;
  g.beginPath();                         // the cap, the other half of it
  g.moveTo(-u * .38, -u * .12);
  g.bezierCurveTo(-u * .40, -u * .50, u * .40, -u * .50, u * .38, -u * .12);
  g.closePath(); g.fill(); g.stroke();
  // The cap is scaled, not striped. Three straight lines read as a smooth
  // dome with scratches; a real cupule is rows of overlapping scales, and
  // at cell size the rows are what the eye picks up.
  g.save();
  g.clip();
  g.strokeStyle = 'rgba(62,36,8,.55)'; g.lineWidth = u * .016;
  for (const row of [-.34, -.25, -.16]) {
    for (let k = -3; k <= 3; k++) {
      g.beginPath();
      g.arc(k * u * .135, row * u, u * .085, Math.PI * 1.05, Math.PI * 1.95);
      g.stroke();
    }
  }
  g.strokeStyle = 'rgba(255,230,190,.22)'; g.lineWidth = u * .012;
  for (const row of [-.34, -.25, -.16]) {
    for (let k = -3; k <= 3; k++) {
      g.beginPath();
      g.arc(k * u * .135, row * u - u * .012, u * .085, Math.PI * 1.1, Math.PI * 1.9);
      g.stroke();
    }
  }
  g.restore();
  g.strokeStyle = '#4e2f0c'; g.lineWidth = u * .026;
  g.beginPath();                         // the little stalk
  g.moveTo(0, -u * .40); g.lineTo(0, -u * .52); g.stroke();
  g.restore();
};

GP[2] = (g, u) => {                      // roses -- the Swiss Rosen, as a rosette
  // Pointed petals in two offset rings rather than six plain circles: the
  // circles read as a cluster of bubbles at cell size, and a rosette is
  // what the Swiss suit actually is.
  const petal = (n, rOut, rIn, turn, fill, line) => {
    g.fillStyle = fill; g.strokeStyle = line; g.lineWidth = u * .02;
    for (let k = 0; k < n; k++) {
      const t = -Math.PI / 2 + turn + k * 2 * Math.PI / n;
      const w = Math.PI / n * .92;
      g.beginPath();
      g.moveTo(Math.cos(t - w) * rIn, Math.sin(t - w) * rIn);
      g.quadraticCurveTo(Math.cos(t - w * .5) * rOut * 1.04, Math.sin(t - w * .5) * rOut * 1.04,
                         Math.cos(t) * rOut, Math.sin(t) * rOut);
      g.quadraticCurveTo(Math.cos(t + w * .5) * rOut * 1.04, Math.sin(t + w * .5) * rOut * 1.04,
                         Math.cos(t + w) * rIn, Math.sin(t + w) * rIn);
      g.quadraticCurveTo(0, 0, Math.cos(t - w) * rIn, Math.sin(t - w) * rIn);
      g.closePath(); g.fill(); g.stroke();
    }
  };
  petal(8, u * .46, u * .20, 0, '#d8444e', '#7a1118');                    // outer ring
  petal(8, u * .30, u * .12, Math.PI / 8, '#ff9aa2', '#8c2026');          // inner, offset
  const c = g.createRadialGradient(-u * .03, -u * .04, u * .01, 0, 0, u * .14);
  c.addColorStop(0, '#fff1c9'); c.addColorStop(1, '#e0a23a');
  g.fillStyle = c; g.strokeStyle = '#7a1118'; g.lineWidth = u * .022;
  g.beginPath(); g.arc(0, 0, u * .125, 0, 7); g.fill(); g.stroke();
};

GP[3] = (g, u) => {                      // hearts
  // It used to sit 8.5% of the square low and fill only 64% of it against
  // 77-81% for the rest, so it read as a smaller, sunken thing. Measured
  // back to centre and up to the set's size.
  // Pink, with the rose taking the red. The two had them the other way
  // round, which left the only flower in the set reading cooler than the
  // heart beside it.
  g.save(); g.translate(0, -u * .055);   // measured 5.5% of the square low
  const gr = g.createLinearGradient(-u * .24, -u * .36, u * .24, u * .40);
  gr.addColorStop(0, '#ffc2db'); gr.addColorStop(1, '#e8699a');
  g.fillStyle = gr; g.strokeStyle = '#8c2f52'; g.lineWidth = u * .026;
  g.beginPath();
  g.moveTo(0, u * .44);
  g.bezierCurveTo(-u * .62, -u * .02, -u * .33, -u * .54, 0, -u * .20);
  g.bezierCurveTo(u * .33, -u * .54, u * .62, -u * .02, 0, u * .44);
  g.closePath(); g.fill(); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.42)';
  g.beginPath(); g.ellipse(-u * .19, -u * .18, u * .10, u * .06, -.5, 0, 7); g.fill();
  g.restore();
};

GP[4] = (g, u) => {                      // bells -- a silver hand bell
  // Silver, and with a handle: the gold dome was a sleigh bell, and a
  // handle gives the suit a silhouette nothing else here has.
  g.save(); g.translate(0, u * .02);     // measured, handle and clapper on
  g.strokeStyle = '#4c5358'; g.lineWidth = u * .026;
  const grip = g.createLinearGradient(-u * .07, 0, u * .07, 0);
  grip.addColorStop(0, '#6e777d'); grip.addColorStop(.45, '#d7dee2'); grip.addColorStop(1, '#79828a');
  g.fillStyle = grip;
  g.beginPath();                         // the handle
  g.moveTo(-u * .075, -u * .18);
  g.bezierCurveTo(-u * .115, -u * .40, -u * .10, -u * .50, 0, -u * .50);
  g.bezierCurveTo(u * .10, -u * .50, u * .115, -u * .40, u * .075, -u * .18);
  g.closePath(); g.fill(); g.stroke();
  g.beginPath();                         // the collar under it
  g.ellipse(0, -u * .17, u * .115, u * .045, 0, 0, 7); g.fill(); g.stroke();
  const gr = g.createLinearGradient(-u * .30, -u * .14, u * .30, u * .26);
  gr.addColorStop(0, '#f2f6f8'); gr.addColorStop(.42, '#b9c3ca');
  gr.addColorStop(.72, '#7f8a92'); gr.addColorStop(1, '#cfd8dd');
  g.fillStyle = gr;
  g.beginPath();                         // the body
  g.moveTo(-u * .40, u * .22);
  g.bezierCurveTo(-u * .34, -u * .10, -u * .18, -u * .18, 0, -u * .18);
  g.bezierCurveTo(u * .18, -u * .18, u * .34, -u * .10, u * .40, u * .22);
  g.closePath(); g.fill(); g.stroke();
  g.beginPath();                         // the rim
  g.ellipse(0, u * .22, u * .40, u * .09, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#3e464c';               // the dark inside of the mouth
  g.beginPath(); g.ellipse(0, u * .225, u * .335, u * .058, 0, 0, 7); g.fill();
  g.strokeStyle = '#2c3338'; g.lineWidth = u * .085; g.beginPath(); g.moveTo(0, u * .21); g.lineTo(0, u * .34); g.stroke();   // the rod it swings on
  g.strokeStyle = '#c3ccd2'; g.lineWidth = u * .042; g.stroke();
  g.strokeStyle = '#2c3338'; g.lineWidth = u * .026; g.fillStyle = '#9aa5ad';
  g.beginPath(); g.arc(0, u * .39, u * .088, 0, 7); g.fill(); g.stroke();  // clapper
  g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(-u * .028, u * .365, u * .022, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.55)';
  g.beginPath(); g.ellipse(-u * .15, u * .02, u * .05, u * .10, .22, 0, 7); g.fill();
  g.restore();
};

GP[5] = (g, u) => {                      // shields -- the Swiss Schilten
  // Measured 2.3% of the square low, so the plate starts a little higher.
  const gr = g.createLinearGradient(-u * .3, -u * .42, u * .3, u * .38);
  gr.addColorStop(0, '#9ccaf0'); gr.addColorStop(1, '#3c7fbe');
  g.fillStyle = gr; g.strokeStyle = '#17395c'; g.lineWidth = u * .028;
  g.beginPath();
  g.moveTo(-u * .36, -u * .44);
  g.lineTo(u * .36, -u * .44);
  g.lineTo(u * .36, -u * .02);
  g.bezierCurveTo(u * .36, u * .28, u * .15, u * .38, 0, u * .42);
  g.bezierCurveTo(-u * .15, u * .38, -u * .36, u * .28, -u * .36, -u * .02);
  g.closePath();
  g.fill(); g.stroke();
  // A cross, not a band. One bar across was just a stripe; with the upright
  // it is the charge the Swiss shield actually carries.
  g.save();
  g.clip();                              // so the arms stop at the shield
  g.fillStyle = 'rgba(255,255,255,.30)';
  g.fillRect(-u * .40, -u * .17, u * .80, u * .17);
  g.fillRect(-u * .085, -u * .48, u * .17, u * .95);
  g.strokeStyle = 'rgba(23,57,92,.38)'; g.lineWidth = u * .016;
  g.strokeRect(-u * .40, -u * .17, u * .80, u * .17);
  g.strokeRect(-u * .085, -u * .48, u * .17, u * .95);
  g.restore();
  g.fillStyle = 'rgba(255,255,255,.4)';
  g.beginPath(); g.ellipse(-u * .20, -u * .32, u * .07, u * .04, -.3, 0, 7); g.fill();
};



/* ---------- Hanafuda: the flower cards ----------
   Six of the twelve months. Hanafuda art is flat, graphic and high-contrast
   by tradition -- the cards are block-printed -- so these carry less of the
   soft gradient work the rest of the game uses and lean on shape and a dark
   outline, which is also what survives 44 pixels best.

   Wisteria and iris are both purple in a real deck. They are kept apart by
   silhouette rather than hue, which is the project's rule anyway: one hangs
   and one stands. The hue difference is reinforcement, not the signal. */
const HP = SYMBOLSETS.hanafuda.paint;

HP[0] = inCell(g => {                    // pine
  const tr = new Path2D('M.05 .44C-.10 .28 .16 .16 .01 -.02C-.06 -.12 .02 -.20 .02 -.27M.02 .12Q.14 .10 .22 .06M-.02 .24Q-.14 .22 -.22 .18');
  g.lineCap = 'round'; g.strokeStyle = '#36190a'; g.lineWidth = .135; g.stroke(tr); g.strokeStyle = '#b06d3a'; g.lineWidth = .085; g.stroke(tr);
  const pad = (x, y, w) => { g.save(); g.translate(x, y); g.scale(w, w);
    cPath(g, 'M-1 .18C-1.12 -.18 -.82 -.40 -.62 -.34C-.52 -.70 -.14 -.78 .04 -.58C.28 -.80 .62 -.62 .64 -.34C.90 -.38 1.12 -.12 1 .18Q.5 .34 0 .30Q-.5 .34 -1 .18Z', cGrad(g, 0, -.7, 0, .3, '#a6ee9a', '#46b566', '#1c7446'), '#0b3b22', .026 / w);
    g.strokeStyle = 'rgba(8,60,34,.6)'; g.lineWidth = .02 / w;
    g.stroke(new Path2D('M-.60 .14L-.62 -.12M-.60 .14L-.80 -.02M-.60 .14L-.42 -.04M.02 .10L.02 -.32M.02 .10L-.20 -.18M.02 .10L.24 -.18M.62 .14L.62 -.12M.62 .14L.44 -.04M.62 .14L.82 -.02'));
    g.restore(); };
  pad(.25, .07, .21); pad(-.24, .17, .21); pad(.03, -.22, .30);
}, 0, -0.03);

HP[1] = (g, u) => {                      // cherry blossom -- March
  const gr = g.createRadialGradient(0, -u * .05, u * .04, 0, 0, u * .42);
  gr.addColorStop(0, '#ffe3ee'); gr.addColorStop(1, '#f07aa8');
  g.fillStyle = gr; g.strokeStyle = '#9c2a55'; g.lineWidth = u * .026;
  g.lineJoin = 'round';
  for (let k = 0; k < 5; k++) {          // five petals, notched at the tip
    const t = -Math.PI / 2 + k * Math.PI * 2 / 5;
    const c = Math.cos(t), sn = Math.sin(t), px = -sn, py = c;   // along, across
    const at = (a, b) => [u * (c * a + px * b), u * (sn * a + py * b)];
    g.beginPath();
    let p = at(.10, 0); g.moveTo(p[0], p[1]);
    p = at(.30, .20); const q = at(.44, .09);
    g.quadraticCurveTo(p[0], p[1], q[0], q[1]);
    p = at(.38, 0);                      // THE NOTCH -- what makes it cherry
    g.lineTo(p[0], p[1]);
    p = at(.44, -.09); g.lineTo(p[0], p[1]);
    p = at(.30, -.20); const r = at(.10, 0);
    g.quadraticCurveTo(p[0], p[1], r[0], r[1]);
    g.closePath(); g.fill(); g.stroke();
  }
  g.fillStyle = '#e8b84a'; g.strokeStyle = '#8a5a10'; g.lineWidth = u * .018;
  g.beginPath(); g.arc(0, 0, u * .085, 0, 7); g.fill(); g.stroke();
  g.strokeStyle = '#c4901c'; g.lineWidth = u * .020; g.lineCap = 'round';
  for (let k = 0; k < 6; k++) {          // stamens
    const t = k * Math.PI / 3;
    g.beginPath(); g.moveTo(0, 0);
    g.lineTo(Math.cos(t) * u * .14, Math.sin(t) * u * .14); g.stroke();
  }
  g.lineCap = 'butt'; g.lineJoin = 'miter';
};

HP[2] = (g, u) => {                      // wisteria -- April, and it HANGS
  // Round beads in a fat bunch came out as GRAPES, which Fruit Machine
  // already owns. A wisteria raceme is narrower, longer and looser, and its
  // florets are pea flowers -- a broad upper petal with a small keel under
  // it -- not spheres. Drawn as little fans, with gaps left between them.
  // Shifted right and widened: the vine ran out to -.42u while the cascade
  // hung at centre, which put the ink 9.3% of the square to the left, and
  // the raceme measured the narrowest thing in the set at 63.5%.
  g.save(); g.translate(u * .055, 0);
  g.strokeStyle = '#3f6b2c'; g.lineWidth = u * .030; g.lineCap = 'round';
  g.beginPath();                         // the vine it falls from
  g.moveTo(-u * .44, -u * .40);
  g.quadraticCurveTo(-u * .12, -u * .46, u * .06, -u * .36); g.stroke();
  g.fillStyle = '#3f6b2c'; g.strokeStyle = '#1e3d14'; g.lineWidth = u * .020;
  for (const [lx, ly, r] of [[-.31, -.31, -.55], [-.13, -.37, .25]]) {
    g.save(); g.translate(u * lx, u * ly); g.rotate(r);
    g.beginPath(); g.ellipse(0, 0, u * .105, u * .05, 0, 0, 7); g.fill(); g.stroke();
    g.restore();
  }
  g.strokeStyle = '#4a1f7a'; g.lineWidth = u * .018;
  const floret = (x, y, w, up) => {      // a pea flower, not a bead
    const gr = g.createLinearGradient(u * x, u * (y - w), u * x, u * (y + w));
    gr.addColorStop(0, up ? '#e4caf7' : '#c79ced'); gr.addColorStop(1, up ? '#9a62d4' : '#6b3aa8');
    g.fillStyle = gr;
    g.beginPath();                       // the broad upper petal
    g.moveTo(u * (x - w), u * y);
    g.quadraticCurveTo(u * x, u * (y - w * 1.5), u * (x + w), u * y);
    g.quadraticCurveTo(u * x, u * (y + w * .35), u * (x - w), u * y);
    g.closePath(); g.fill(); g.stroke();
    g.beginPath();                       // the keel beneath it
    g.moveTo(u * (x - w * .55), u * (y + w * .18));
    g.quadraticCurveTo(u * x, u * (y + w * 1.15), u * (x + w * .55), u * (y + w * .18));
    g.closePath(); g.fill(); g.stroke();
  };
  // Narrow and tapering, and staggered rather than gridded, so it hangs
  // rather than bunching. Open at the top, still in bud at the tip, which
  // is the order a real raceme opens in.
  const rows = [[-.25, [-.160, .125], .118], [-.12, [-.140, .150], .110],
                [-.00, [-.115, .105], .098], [.11, [-.085, .085], .085],
                [.21, [-.050], .072], [.29, [.035], .062], [.37, [-.012], .048]];
  for (const [y, xs, w] of rows) for (const x of xs) floret(x, y, w, y < 0);
  g.lineCap = 'butt';
  g.restore();
};

HP[3] = (g, u) => {                      // iris -- May, and it STANDS
  const lf = g.createLinearGradient(0, u * .44, 0, -u * .46);
  lf.addColorStop(0, '#2f6b35'); lf.addColorStop(1, '#58a85a');
  g.fillStyle = lf; g.strokeStyle = '#16401c'; g.lineWidth = u * .022;
  for (const [bx, tx] of [[-.10, -.34], [.10, .34], [-.04, -.12]]) {
    g.beginPath();                       // blade leaves, which say "iris"
    g.moveTo(u * bx, u * .46);
    g.quadraticCurveTo(u * (bx + tx) * .5, u * .05, u * tx, -u * .44);
    g.quadraticCurveTo(u * (bx + tx) * .5 + u * .055, u * .08, u * bx + u * .055, u * .46);
    g.closePath(); g.fill(); g.stroke();
  }
  const gr = g.createLinearGradient(0, -u * .34, 0, u * .22);
  gr.addColorStop(0, '#8fb6f0'); gr.addColorStop(.5, '#4a63c8'); gr.addColorStop(1, '#2a2f8c');
  g.fillStyle = gr; g.strokeStyle = '#191b5c'; g.lineWidth = u * .024;
  g.lineJoin = 'round';
  for (const sx of [-1, 1]) {            // the falls, hanging outward
    g.beginPath();
    g.moveTo(sx * u * .03, -u * .10);
    g.bezierCurveTo(sx * u * .30, -u * .10, sx * u * .34, u * .14, sx * u * .20, u * .25);
    g.bezierCurveTo(sx * u * .12, u * .31, sx * u * .03, u * .18, sx * u * .03, u * .04);
    g.closePath(); g.fill(); g.stroke();
  }
  g.beginPath();                         // the standards, upright
  g.moveTo(0, u * .02);
  g.bezierCurveTo(-u * .20, -u * .06, -u * .18, -u * .34, 0, -u * .38);
  g.bezierCurveTo(u * .18, -u * .34, u * .20, -u * .06, 0, u * .02);
  g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#f0d060';
  g.beginPath(); g.ellipse(0, -u * .03, u * .045, u * .085, 0, 0, 7); g.fill();
  g.lineJoin = 'miter';
};

HP[4] = (g, u) => {                      // maple -- October
  // Five lobes and a STEM. Seventeen points of even length came out an
  // eight-pointed star: what stops a maple reading as a star is that the
  // lobes differ in length, the notches cut deep between them rather than
  // all round, and a leaf hangs off something.
  g.strokeStyle = '#6a3a10'; g.lineWidth = u * .030; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, u * .22); g.lineTo(-u * .05, u * .46); g.stroke();
  const gr = g.createLinearGradient(0, -u * .44, 0, u * .28);
  gr.addColorStop(0, '#ff9a3c'); gr.addColorStop(.5, '#e8441f'); gr.addColorStop(1, '#a81a12');
  g.fillStyle = gr; g.strokeStyle = '#6a0f08'; g.lineWidth = u * .024;
  g.lineJoin = 'round';
  // lobe tips, longest at the top, shortest at the base; the pairs between
  // them are the notches the lobes are cut to
  const tip = [[0, -.46], [.33, -.26], [.44, .07], [.24, .28], [-.24, .28], [-.44, .07], [-.33, -.26]];
  const notch = [[.10, -.16], [.21, .00], [.17, .14], [0, .18], [-.17, .14], [-.21, .00], [-.10, -.16]];
  g.beginPath();
  g.moveTo(u * tip[0][0], u * tip[0][1]);
  for (let k = 0; k < tip.length; k++) {
    const nx = notch[k], nt = tip[(k + 1) % tip.length];
    g.quadraticCurveTo(u * (tip[k][0] + nx[0]) * .5, u * (tip[k][1] + nx[1]) * .5, u * nx[0], u * nx[1]);
    g.quadraticCurveTo(u * (nx[0] + nt[0]) * .5, u * (nx[1] + nt[1]) * .5, u * nt[0], u * nt[1]);
  }
  g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = 'rgba(106,15,8,.5)'; g.lineWidth = u * .018;
  for (const [x, y] of tip) {            // ribs, one to each lobe
    g.beginPath(); g.moveTo(0, u * .20); g.lineTo(u * x * .78, u * y * .78); g.stroke();
  }
  g.lineCap = 'butt'; g.lineJoin = 'miter';
};

HP[5] = inCell(g => {                    // crane -- and the sun it stands in front of on the card
  cDot(g, -.10, -.10, .33, cGrad(g, 0, -.4, 0, .25, '#ff6a4d', '#d3231f'), '#6b0b0b', .028);
  g.lineCap = 'round';
  const legs = new Path2D('M-.02 .20L-.02 .45L.06 .45M.07 .19L.10 .34L.09 .45L.17 .45');
  g.strokeStyle = '#17181c'; g.lineWidth = .06; g.stroke(legs); g.strokeStyle = '#c9ced6'; g.lineWidth = .028; g.stroke(legs);
  cPath(g, 'M-.20 .02C-.34 .02 -.44 .12 -.47 .27C-.36 .22 -.33 .27 -.30 .30C-.26 .23 -.20 .24 -.14 .25L.02 .12Z', '#2f323c', '#d9dee6', .02);
  const neck = new Path2D('M.14 .06C.34 -.02 .10 -.20 .22 -.345');
  g.strokeStyle = '#1b1c22'; g.lineWidth = .15; g.stroke(neck); g.strokeStyle = '#ffffff'; g.lineWidth = .10; g.stroke(neck);
  cPath(g, 'M-.30 .15C-.24 -.02 -.02 -.10 .14 -.03C.24 .04 .20 .19 .04 .22C-.10 .25 -.22 .22 -.30 .15Z', cGrad(g, 0, -.08, 0, .24, '#ffffff', '#f3f0ea', '#c8ccd6'), '#1b1c22', .026);
  cPath(g, 'M-.18 .12Q-.05 .15 .06 .06M-.14 .17Q0 .19 .11 .10', null, '#9ea5b3', .018);
  g.strokeStyle = '#ffffff'; g.lineWidth = .085; g.stroke(new Path2D('M.14 .06C.22 .03 .22 -.02 .20 -.08'));
  cPath(g, 'M.27 -.40L.475 -.335L.28 -.30Z', '#f0c04e', '#1b1c22', .018);
  cDot(g, .225, -.355, .078, '#ffffff', '#1b1c22', .024);
  cPath(g, 'M.155 -.385Q.18 -.455 .25 -.435Q.30 -.415 .295 -.385Q.22 -.40 .155 -.385Z', '#e02a25', '#6b0b0b', .012);
  cDot(g, .25, -.35, .018, '#17181c');
}, .015, 0);


/* ---------- Goth: objects off a Victorian table ----------
   These began as six candidates to replace The Reading's hand. Five of them
   turned out to be one set rather than six spare parts, and the crystal
   ball -- which failed there for being a second circle beside the pentacle
   -- is fine here, where there is no coin.

   The refinement that made them a set was not drawing: it was measuring the
   six AGAINST EACH OTHER, which had never been done. Their silhouettes were
   already better than most shipped sets at 63.3%, but the widths ran 53% to
   126% of their own average -- worse than Desert Sunset, which this document
   holds up as the warning. Six good drawings at wildly different sizes do
   not read as one set. They now run 86% to 111%, which is tighter than
   tarot, with the closest pair at 62.5%, Hourglass against Crystal. (This
   read 61.0% while the measurement counted the bright rim as part of the
   outline, which flattered it and named a different pair.)

   Ash in the hourglass rather than sand, and iron for the key. Four of six
   were carrying brass, which made the set read warm; gold is an accent here
   now, on the candle's saucer and the orb's stand. Ash is the better
   meaning too: sand pouring is time passing, ash falling is time burnt, and
   it sits beside a candle that is producing it. */
const GOP = SYMBOLSETS.goth.paint;

GOP[0] = (g, u) => {
  g.save(); g.translate(0, u * .040);
  // A PILLAR, standing on its own.
  //
  // This had a saucer and a ring handle -- a chamberstick -- added because the
  // original thin taper filled only 35.5% of its square against the moth's
  // 84%, the widest size gap in any set in the game. That fix worked and
  // created a worse problem: a wide flared base under a tall body is ALSO
  // what the hourglass is, and at a cell the two read as the same object on
  // a full board. The tray is gone. The fill is held by making the pillar
  // itself stout -- which is what the taper should have been -- rather than
  // by standing furniture underneath it.
  g.lineJoin = 'round';
  const wax = g.createLinearGradient(-u * .26, 0, u * .26, 0);
  wax.addColorStop(0, '#fdf6e2'); wax.addColorStop(.42, '#ece0c0'); wax.addColorStop(1, '#b8a67e');
  g.fillStyle = wax; g.strokeStyle = '#5c4a22'; g.lineWidth = u * .026;
  g.beginPath();                         // the body: a stout pillar
  g.moveTo(-u * .255, -u * .10);
  g.lineTo(-u * .255, u * .32);
  g.quadraticCurveTo(0, u * .43, u * .255, u * .32);
  g.lineTo(u * .255, -u * .10);
  g.closePath(); g.fill(); g.stroke();
  g.beginPath();                         // its lip, with wax run over the edge
  g.moveTo(-u * .255, -u * .10);
  g.bezierCurveTo(-u * .255, -u * .19, u * .255, -u * .19, u * .255, -u * .10);
  g.bezierCurveTo(u * .235, -u * .02, u * .200, u * .05, u * .180, -u * .01);
  g.bezierCurveTo(u * .165, -u * .06, u * .120, -u * .045, u * .080, -u * .08);
  g.bezierCurveTo(0, -u * .02, -u * .105, -u * .055, -u * .150, u * .035);
  g.bezierCurveTo(-u * .200, u * .10, -u * .255, u * .00, -u * .255, -u * .10);
  g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = '#3a2a10'; g.lineWidth = u * .030;
  g.beginPath(); g.moveTo(0, -u * .17); g.lineTo(0, -u * .26); g.stroke();
  const fl = g.createLinearGradient(0, -u * .21, 0, -u * .51);
  fl.addColorStop(0, '#ffd34a'); fl.addColorStop(.55, '#ff8c1f'); fl.addColorStop(1, '#e0481a');
  g.fillStyle = fl; g.strokeStyle = 'rgba(120,40,8,.7)'; g.lineWidth = u * .022;
  g.beginPath();
  g.moveTo(0, -u * .51);
  g.bezierCurveTo(u * .16, -u * .39, u * .15, -u * .23, 0, -u * .20);
  g.bezierCurveTo(-u * .15, -u * .23, -u * .16, -u * .39, 0, -u * .51);
  g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#fff2c0';
  g.beginPath();
  g.moveTo(0, -u * .40);
  g.bezierCurveTo(u * .065, -u * .33, u * .065, -u * .26, 0, -u * .235);
  g.bezierCurveTo(-u * .065, -u * .26, -u * .065, -u * .33, 0, -u * .40);
  g.closePath(); g.fill();
  g.lineJoin = 'miter';
  g.restore();
};

GOP[1] = inCell(g => {                    // key
  g.rotate(-.62); g.translate(-.02, 0);
  const all = new Path2D();
  for (const [x, y] of [[0, -.355], [-.125, -.20], [.125, -.20]]) { all.moveTo(x + .088, y); all.arc(x, y, .088, 0, Math.PI * 2); }
  all.addPath(new Path2D('M0 -.10V.43M0 .27H.15V.345M0 .40H.19'));
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = '#1d1a2a'; g.lineWidth = .125; g.stroke(all);
  g.strokeStyle = cGrad(g, -.2, -.4, .2, .4, '#ffffff', '#cdd3e2', '#8e94ad'); g.lineWidth = .075; g.stroke(all);
  cPath(g, 'M-.085 -.035H.085V.03H-.085Z', '#dfe3ee', '#1d1a2a', .022);
  cPath(g, 'M0 -.305L.062 -.235L0 -.155L-.062 -.235Z', cGrad(g, 0, -.3, 0, -.16, '#ff8bd0', '#b3208c'), '#3d0a33', .02);
}, -0.018, 0);

GOP[2] = inCell(g => {                    // raven
  g.scale(0.92, 0.92);                     // inside its own square, or a stack of them runs together
  const line = '#0b0d18';
  g.lineCap = 'round';
  cPath(g, 'M-.30 .425Q0 .37 .40 .40', null, '#2a160a', .085); cPath(g, 'M-.30 .425Q0 .37 .40 .40', null, '#96633a', .045);
  cPath(g, 'M.00 .22V.375M.12 .20L.13 .37', null, line, .06); cPath(g, 'M.00 .22V.375M.12 .20L.13 .37', null, '#aab2c4', .026);
  // a thin pale line outside the dark one: he is the darkest thing in the set
  const crow = 'M-.47 .33C-.36 .18 -.28 .02 -.17 -.12C-.10 -.30 .02 -.44 .17 -.44C.27 -.44 .325 -.38 .335 -.32L.49 -.235L.33 -.20C.34 .02 .24 .22 .06 .26C-.06 .285 -.14 .27 -.20 .25L-.36 .40L-.36 .31Z';
  cPath(g, crow, null, '#b4c1e0', .07);
  cPath(g, crow,
    cGrad(g, -.2, -.4, .2, .3, '#76829f', '#39415c', '#171b2b'), line, .022);
  cPath(g, 'M-.33 .24C-.26 .04 -.10 -.12 .08 -.08C.18 .02 .10 .16 -.06 .19C-.14 .24 -.24 .20 -.33 .24Z', cGrad(g, -.2, -.1, .1, .2, '#8f86d6', '#4d4690', '#252250'), line, .022);
  cPath(g, 'M-.21 .15Q-.08 .10 0 -.01M-.12 .17Q0 .13 .07 .02', null, 'rgba(210,205,255,.6)', .018);
  cPath(g, 'M.32 -.335L.49 -.235L.33 -.20Q.35 -.27 .32 -.335Z', '#aab2c4', line, .018);
  cDot(g, .205, -.315, .045, '#ffd24a', line, .018); cDot(g, .212, -.315, .02, line);
}, 0, .01);

GOP[3] = (g, u) => {
  const br = g.createLinearGradient(0, -u * .4, 0, u * .4);
  br.addColorStop(0, '#e7c278'); br.addColorStop(1, '#8a6618');
  g.strokeStyle = '#4a3408'; g.lineWidth = u * .026; g.lineJoin = 'round';
  g.fillStyle = br;
  for (const sx of [-1, 1]) {            // the posts, which make it a frame
    g.beginPath();
    g.rect(sx * u * .335 - u * .045, -u * .36, u * .09, u * .72);
    g.fill(); g.stroke();
  }
  const gl = g.createLinearGradient(-u * .2, 0, u * .2, 0);
  gl.addColorStop(0, 'rgba(226,240,246,.50)'); gl.addColorStop(.4, 'rgba(255,255,255,.22)');
  gl.addColorStop(1, 'rgba(160,190,205,.50)');
  g.fillStyle = gl; g.strokeStyle = '#5d7a86'; g.lineWidth = u * .024;
  g.beginPath();
  g.moveTo(-u * .25, -u * .33); g.lineTo(u * .25, -u * .33);
  g.bezierCurveTo(u * .22, -u * .10, u * .04, -u * .04, u * .04, 0);
  g.bezierCurveTo(u * .04, u * .04, u * .22, u * .10, u * .25, u * .33);
  g.lineTo(-u * .25, u * .33);
  g.bezierCurveTo(-u * .22, u * .10, -u * .04, u * .04, -u * .04, 0);
  g.bezierCurveTo(-u * .04, -u * .04, -u * .22, -u * .10, -u * .25, -u * .33);
  g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#c9ccd2';
  g.beginPath();                         // sand, mostly run through
  g.moveTo(-u * .205, u * .33); g.lineTo(u * .205, u * .33);
  g.bezierCurveTo(u * .18, u * .17, u * .05, u * .13, 0, u * .13);
  g.bezierCurveTo(-u * .05, u * .13, -u * .18, u * .17, -u * .205, u * .33);
  g.closePath(); g.fill();
  g.beginPath();
  g.moveTo(-u * .185, -u * .29); g.lineTo(u * .185, -u * .29);
  g.bezierCurveTo(u * .16, -u * .19, u * .03, -u * .09, u * .02, -u * .04);
  g.lineTo(-u * .02, -u * .04);
  g.bezierCurveTo(-u * .03, -u * .09, -u * .16, -u * .19, -u * .185, -u * .29);
  g.closePath(); g.fill();
  g.fillRect(-u * .018, -u * .02, u * .036, u * .16);
  g.fillStyle = br; g.strokeStyle = '#4a3408'; g.lineWidth = u * .026;
  g.beginPath(); g.rect(-u * .42, -u * .45, u * .84, u * .115); g.fill(); g.stroke();
  g.beginPath(); g.rect(-u * .42, u * .335, u * .84, u * .115); g.fill(); g.stroke();
  g.lineJoin = 'miter';
};

GOP[4] = (g, u) => {
  g.save(); g.translate(0, u * .042);    // measured 4.2% of the square high
  // It was a butterfly: round wings, bare antennae, a thin body. A moth has
  // swept-back triangular forewings, a thick furry thorax and COMBED
  // antennae -- those three things are the whole difference, and all three
  // survive 44 pixels.
  g.lineJoin = 'round';
  const wg = g.createLinearGradient(0, -u * .30, 0, u * .36);
  wg.addColorStop(0, '#cbb0d8'); wg.addColorStop(.5, '#9578ad'); wg.addColorStop(1, '#5e4476');
  g.strokeStyle = '#30203e'; g.lineWidth = u * .024;
  for (const sx of [-1, 1]) {
    g.fillStyle = wg;
    g.beginPath();                       // forewing: a swept triangle
    g.moveTo(sx * u * .05, -u * .26);
    g.lineTo(sx * u * .46, -u * .07);
    g.quadraticCurveTo(sx * u * .44, u * .10, sx * u * .30, u * .14);
    g.lineTo(sx * u * .06, u * .06);
    g.closePath(); g.fill(); g.stroke();
    g.beginPath();                       // hindwing, smaller, tucked under
    g.moveTo(sx * u * .05, u * .04);
    g.quadraticCurveTo(sx * u * .32, u * .14, sx * u * .27, u * .33);
    g.quadraticCurveTo(sx * u * .20, u * .42, sx * u * .04, u * .28);
    g.closePath(); g.fill(); g.stroke();
    g.fillStyle = 'rgba(248,236,210,.55)';
    g.beginPath();                       // an eyespot on each forewing
    g.ellipse(sx * u * .26, -u * .055, u * .075, u * .048, sx * .22, 0, 7); g.fill();
    g.fillStyle = 'rgba(48,32,62,.5)';
    g.beginPath();
    g.ellipse(sx * u * .26, -u * .055, u * .030, u * .020, sx * .22, 0, 7); g.fill();
  }
  const bd = g.createLinearGradient(-u * .09, 0, u * .09, 0);
  bd.addColorStop(0, '#4a3658'); bd.addColorStop(.45, '#2e2036'); bd.addColorStop(1, '#17101d');
  g.fillStyle = bd; g.strokeStyle = '#140d1a';
  g.beginPath();                         // a thick, furry thorax
  g.ellipse(0, u * .04, u * .090, u * .255, 0, 0, 7); g.fill(); g.stroke();
  g.strokeStyle = 'rgba(200,176,216,.45)'; g.lineWidth = u * .020; g.lineCap = 'round';
  for (const y of [-.13, -.05, .03]) {   // the fur
    g.beginPath(); g.moveTo(-u * .065, u * y); g.lineTo(u * .065, u * y + u * .02); g.stroke();
  }
  // Feathered antennae drawn as a FILLED taper, not as a shaft with little
  // strokes across it: at this size those cross-strokes read as scribble or
  // as damage, where a solid fern shape reads as plumed at a glance.
  g.fillStyle = '#2e2036'; g.strokeStyle = '#140d1a'; g.lineWidth = u * .016;
  for (const sx of [-1, 1]) {
    g.beginPath();
    g.moveTo(sx * u * .025, -u * .16);
    g.bezierCurveTo(sx * u * .15, -u * .30, sx * u * .21, -u * .38, sx * u * .255, -u * .455);
    g.bezierCurveTo(sx * u * .20, -u * .41, sx * u * .13, -u * .35, sx * u * .055, -u * .30);
    g.bezierCurveTo(sx * u * .055, -u * .24, sx * u * .045, -u * .19, sx * u * .025, -u * .16);
    g.closePath(); g.fill(); g.stroke();
  }
  g.strokeStyle = 'rgba(203,176,216,.40)'; g.lineWidth = u * .013;
  for (const sx of [-1, 1]) {            // a few barbs, enough to say plumed
    for (let k = 1; k <= 3; k++) {
      const t = k / 4;
      const x = sx * (u * .035 + u * .20 * t), y = -u * .19 - u * .25 * t;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x - sx * u * .045, y + u * .022); g.stroke();
    }
  }
  g.lineCap = 'butt'; g.lineJoin = 'miter';
  g.restore();
};

GOP[5] = (g, u) => {
  g.save(); g.translate(0, -u * .048);   // measured 4.8% of the square low
  // The stand was a plain trapezoid, which read as a traffic cone with a
  // ball on it. A turned pedestal with a flared foot and three claws is
  // what one actually sits in, and it gives the symbol a base wide enough
  // to match the rest of the set.
  g.lineJoin = 'round';
  const st = g.createLinearGradient(-u * .2, u * .2, u * .2, u * .46);
  st.addColorStop(0, '#e2bc70'); st.addColorStop(.5, '#a8803a'); st.addColorStop(1, '#5e4410');
  g.fillStyle = st; g.strokeStyle = '#3f2c06'; g.lineWidth = u * .026;
  g.beginPath();                         // the flared foot
  g.moveTo(-u * .40, u * .45);
  g.quadraticCurveTo(-u * .20, u * .42, -u * .13, u * .28);
  g.lineTo(u * .13, u * .28);
  g.quadraticCurveTo(u * .20, u * .42, u * .40, u * .45);
  g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(0, u * .45, u * .40, u * .075, 0, 0, 7); g.fill(); g.stroke();
  for (const sx of [-1, 1]) {            // claws, holding the ball
    g.beginPath();
    g.moveTo(sx * u * .07, u * .14);
    g.quadraticCurveTo(sx * u * .30, u * .10, sx * u * .31, u * .25);
    g.quadraticCurveTo(sx * u * .22, u * .18, sx * u * .07, u * .26);
    g.closePath(); g.fill(); g.stroke();
  }
  const bl = g.createRadialGradient(-u * .13, -u * .22, u * .03, 0, -u * .06, u * .40);
  bl.addColorStop(0, '#f2fcff'); bl.addColorStop(.40, '#86cadf'); bl.addColorStop(1, '#245f7e');
  g.fillStyle = bl; g.strokeStyle = '#17465c'; g.lineWidth = u * .026;
  g.beginPath(); g.arc(0, -u * .07, u * .345, 0, 7); g.fill(); g.stroke();
  g.save();
  g.beginPath(); g.arc(0, -u * .07, u * .33, 0, 7); g.clip();
  g.strokeStyle = 'rgba(255,255,255,.30)'; g.lineWidth = u * .040; g.lineCap = 'round';
  for (const [y, w] of [[-.02, .20], [.10, .15]]) {   // mist inside it
    g.beginPath();
    g.moveTo(-u * w, u * y);
    g.quadraticCurveTo(0, u * (y - .05), u * w, u * y); g.stroke();
  }
  g.restore();
  g.fillStyle = 'rgba(255,255,255,.70)';
  g.beginPath(); g.ellipse(-u * .14, -u * .21, u * .090, u * .052, -.5, 0, 7); g.fill();
  g.lineCap = 'butt'; g.lineJoin = 'miter';
  g.restore();
};


/* ---------- Veggie Garden ----------
   Six things out of the ground. The set spends two of its slots on round --
   tomato and potato -- which separate on SIZE, the tomato being much the
   smaller; the other four are chosen to be as unlike each other as
   possible: a tilted taper, a tall husk, a crescent and a cap on a stem.

   Six hues, no two in the same family. The set shipped with a pumpkin and
   a red-capped mushroom and had two oranges and two reds in it, which only
   shows with all six in a row. The potato brought the earth brown and the
   button mushroom brought the pale, and neither was visible as a problem
   one symbol at a time. */
const VP = SYMBOLSETS.veg.paint;

VP[0] = inCell(g => {                   // carrot
  const line = '#6e2600', gl = '#123f14'; g.rotate(.62);
  for (const [r, l, w] of [[-.62, .30, .075], [.62, .30, .075], [-.30, .37, .085], [.30, .37, .085], [0, .41, .09]]) { g.save(); g.translate(0, -.12); g.rotate(r); cPath(g, `M0 0C${-w * 1.5} ${-l * .35} ${-w} ${-l * .85} 0 ${-l}C${w} ${-l * .85} ${w * 1.5} ${-l * .35} 0 0Z`, cGrad(g, -w, -l, w, 0, '#a8ec72', '#4cb83e', '#1f7a2a'), gl, .028); cPath(g, `M0 -.03V${-l * .75}`, null, 'rgba(230,255,200,.7)', .016); g.restore(); }
  const d = 'M0 -.185C.13 -.195 .195 -.12 .175 -.01C.15 .16 .07 .36 .0 .49C-.07 .36 -.15 .16 -.175 -.01C-.195 -.12 -.13 -.195 0 -.185Z';
  cPath(g, d, cGrad(g, -.17, -.1, .17, .1, '#ffc27a', '#ff8a1f', '#cc4e04'), line, .034);
  cPath(g, 'M-.165 .02Q-.09 .05 -.03 .035M.155 .09Q.09 .12 .04 .105M-.11 .19Q-.06 .215 -.02 .205M.085 .27Q.05 .285 .015 .28', null, 'rgba(110,38,0,.7)', .024); cPath(g, 'M-.115 -.10C-.125 -.03 -.105 .05 -.085 .11', null, 'rgba(255,245,225,.95)', .034);
}, 0.03, 0);

VP[1] = inCell(g => {                   // tomato
  const line = '#5e0610', gl = '#123f14';
  cPath(g, 'M0 -.255C.10 -.33 .44 -.30 .445 .05C.45 .32 .22 .445 0 .445C-.22 .445 -.45 .32 -.445 .05C-.44 -.30 -.10 -.33 0 -.255Z', cBall(g, 0, .08, .47, '#ff9a86', '#ee2f2c', '#9c0c1a'), line, .036);
  cPath(g, 'M-.155 -.21C-.235 -.08 -.235 .18 -.15 .35M.155 -.21C.235 -.08 .235 .18 .15 .35', null, 'rgba(94,6,16,.22)', .03);
  cPath(g, 'M-.045 -.24C-.05 -.34 -.09 -.38 -.06 -.455L.035 -.465C.02 -.39 .045 -.33 .05 -.24Z', cGrad(g, -.05, -.4, .05, -.3, '#a8ec72', '#3a9a34'), gl, .028);
  cPath(g, 'M0 -.285C.07 -.36 .17 -.36 .25 -.33C.20 -.28 .17 -.25 .13 -.235C.22 -.22 .28 -.16 .30 -.09C.21 -.11 .14 -.13 .085 -.16C.08 -.08 .05 -.02 0 .03C-.05 -.02 -.08 -.08 -.085 -.16C-.14 -.13 -.21 -.11 -.30 -.09C-.28 -.16 -.22 -.22 -.13 -.235C-.17 -.25 -.20 -.28 -.25 -.33C-.17 -.36 -.07 -.36 0 -.285Z', cGrad(g, 0, -.36, 0, .03, '#9ae66a', '#46b03c', '#1f7a2a'), gl, .03);
  g.save(); g.translate(-.265, -.01); g.rotate(.35); g.beginPath(); g.ellipse(0, 0, .045, .10, 0, 0, 7); g.fillStyle = 'rgba(255,255,255,.85)'; g.fill(); g.restore(); cDot(g, -.27, .15, .022, 'rgba(255,255,255,.75)');
}, 0, 0);

VP[2] = (g, u) => {                      // corn
  g.save(); g.translate(0, u * .023);   // measured

  const hu = g.createLinearGradient(-u * .3, 0, u * .3, 0);
  hu.addColorStop(0, '#2f7c38'); hu.addColorStop(.5, '#6fc157'); hu.addColorStop(1, '#2a6b33');
  g.fillStyle = hu; g.strokeStyle = '#16451d'; g.lineWidth = u * .024;
  g.lineJoin = 'round';
  const husk = (sx) => {
    g.beginPath();
    g.moveTo(sx * u * .06, u * .40);
    g.quadraticCurveTo(sx * u * .36, u * .14, sx * u * .33, -u * .30);
    g.quadraticCurveTo(sx * u * .20, u * .02, sx * u * .05, u * .14);
    g.closePath(); g.fill(); g.stroke();
  };
  husk(-1); husk(1);                     // the two behind the cob
  const cb = g.createLinearGradient(-u * .17, 0, u * .17, 0);
  cb.addColorStop(0, '#ffe徐8a'.replace('徐','d')); cb.addColorStop(.45, '#f5c232'); cb.addColorStop(1, '#b9820d');
  g.fillStyle = cb; g.strokeStyle = '#6d4a05'; g.lineWidth = u * .026;
  g.beginPath();                         // the cob
  g.moveTo(-u * .175, u * .22);
  g.quadraticCurveTo(-u * .20, -u * .18, 0, -u * .44);
  g.quadraticCurveTo(u * .20, -u * .18, u * .175, u * .22);
  g.quadraticCurveTo(0, u * .34, -u * .175, u * .22);
  g.closePath(); g.fill(); g.stroke();
  g.save();
  g.beginPath();                         // the kernels, clipped to the cob
  g.moveTo(-u * .175, u * .22);
  g.quadraticCurveTo(-u * .20, -u * .18, 0, -u * .44);
  g.quadraticCurveTo(u * .20, -u * .18, u * .175, u * .22);
  g.quadraticCurveTo(0, u * .34, -u * .175, u * .22);
  g.closePath(); g.clip();
  g.strokeStyle = 'rgba(109,74,5,.45)'; g.lineWidth = u * .018;
  for (let r = -4; r <= 3; r++) {
    g.beginPath(); g.moveTo(-u * .22, u * r * .082 + u * .02);
    g.lineTo(u * .22, u * r * .082 + u * .02); g.stroke();
  }
  for (const x of [-.115, -.038, .038, .115]) {
    g.beginPath(); g.moveTo(u * x, -u * .46); g.lineTo(u * x, u * .34); g.stroke();
  }
  g.restore();
  // One husk IN FRONT of the cob. With both behind it, the leaves left a
  // notch of bare table between their bases and the cob's foot, and the
  // symbol read as three separate pieces rather than one ear of corn. A
  // leaf crossing the front closes it, and is what a husk actually does.
  g.fillStyle = hu; g.strokeStyle = '#16451d'; g.lineWidth = u * .024;
  g.beginPath();                         // narrow, and low, so the cob shows
  g.moveTo(-u * .02, u * .40);
  g.quadraticCurveTo(-u * .265, u * .27, -u * .235, u * .01);
  g.quadraticCurveTo(-u * .165, u * .17, u * .045, u * .25);
  g.closePath(); g.fill(); g.stroke();
  g.lineJoin = 'miter';
  g.restore();
};

VP[3] = inCell(g => {                    // peas
  g.rotate(-.55);
  cPath(g, 'M.44 -.02C.50 -.08 .48 -.16 .42 -.20', null, '#1d5a22', .05);
  cPath(g, 'M-.49 .03C-.34 -.24 .28 -.27 .47 -.03C.32 .28 -.30 .30 -.49 .03Z', cGrad(g, 0, -.24, 0, .26, '#8fdd62', '#3f9d3a'), '#13431a', .028);
  cPath(g, 'M-.42 .02C-.28 -.155 .24 -.18 .41 -.03C.26 .16 -.26 .18 -.42 .02Z', '#1c5a24');
  for (const [x, r] of [[-.27, .092], [-.095, .108], [.095, .108], [.265, .09]]) {
    cDot(g, x, -.005, r, cBall(g, x, -.005, r, '#eaffa6', '#a5e045', '#5aa52a'), '#245c1c', .02);
    cDot(g, x - r * .35, -.005 - r * .4, r * .24, 'rgba(255,255,255,.85)');
  }
  cPath(g, 'M-.49 .03C-.36 .13 -.20 .115 0 .115C.20 .115 .34 .10 .47 -.03C.32 .28 -.30 .30 -.49 .03Z', cGrad(g, 0, .08, 0, .26, '#74cc4e', '#2f8a34'), '#13431a', .026);
  cPath(g, 'M.36 -.09Q.42 .0 .37 .085L.485 -.02Z', '#2f7d36', '#13431a', .02);
}, 0, 0.036);

VP[4] = inCell(g => {                    // potato
  g.rotate(-.22);
  cPath(g, 'M-.46 .04C-.48 -.16 -.30 -.30 -.10 -.26C.04 -.30 .28 -.32 .40 -.16C.50 -.02 .46 .18 .30 .24C.14 .30 .04 .24 -.10 .28C-.30 .32 -.45 .20 -.46 .04Z', cBall(g, .02, .02, .48, '#f2cb8c', '#c78d4b', '#855320'), '#4a2a0c', .028);
  g.strokeStyle = '#6f431a'; g.lineWidth = .024; g.lineCap = 'round';
  for (const [x, y, a] of [[-.20, .12, .3], [.10, -.12, -.4], [.28, .08, .8], [-.02, .17, 0], [-.30, -.06, -.6]]) {
    g.save(); g.translate(x, y); g.rotate(a); g.stroke(new Path2D('M-.035 0Q0 .035 .035 0')); g.restore();
  }
  for (const [x, y] of [[-.08, -.02], [.18, .0], [.02, -.20], [-.14, .22], [.34, -.06], [.20, .17], [-.37, .08]]) cDot(g, x, y, .011, 'rgba(90,52,16,.7)');
  g.fillStyle = 'rgba(255,248,225,.55)'; g.beginPath(); g.ellipse(-.19, -.155, .11, .045, -.25, 0, 7); g.fill();
});

VP[5] = (g, u) => {                      // mushroom -- a white button
  // A white button, where it was a fly agaric. The red cap put a SECOND
  // red on the board beside the tomato, and on a full eight-by-eight the
  // two kept reading as the same piece. A button mushroom is also the one
  // you would actually grow, and it gives the set its pale value -- six
  // hues, one of them nearly white, which nothing else here is.
  g.save(); g.translate(0, u * .025);
  g.lineJoin = 'round';
  const st = g.createLinearGradient(-u * .14, 0, u * .14, 0);
  st.addColorStop(0, '#fbf7ee'); st.addColorStop(.42, '#ece4d3'); st.addColorStop(1, '#b8ab93');
  g.fillStyle = st; g.strokeStyle = '#5e5440'; g.lineWidth = u * .026;
  g.beginPath();                         // the stem, thick and flaring
  g.moveTo(-u * .125, -u * .02);
  g.bezierCurveTo(-u * .135, u * .20, -u * .195, u * .30, -u * .195, u * .40);
  g.lineTo(u * .195, u * .40);
  g.bezierCurveTo(u * .195, u * .30, u * .135, u * .20, u * .125, -u * .02);
  g.closePath(); g.fill(); g.stroke();
  g.fillStyle = 'rgba(94,84,64,.28)';
  g.beginPath();                         // the ring the veil leaves behind
  g.ellipse(0, u * .07, u * .155, u * .052, 0, 0, 7); g.fill();
  const gl = g.createLinearGradient(0, -u * .02, 0, u * .08);
  gl.addColorStop(0, '#c9ab86'); gl.addColorStop(1, '#8e7352');
  g.fillStyle = gl; g.strokeStyle = '#5e5440'; g.lineWidth = u * .024;
  g.beginPath();                         // a sliver of gill under the cap
  g.moveTo(-u * .33, -u * .02);
  g.quadraticCurveTo(0, u * .12, u * .33, -u * .02);
  g.quadraticCurveTo(0, u * .02, -u * .33, -u * .02);
  g.closePath(); g.fill(); g.stroke();
  const cp = g.createLinearGradient(-u * .2, -u * .44, u * .25, u * .04);
  cp.addColorStop(0, '#fdfaf3'); cp.addColorStop(.5, '#ece2cf'); cp.addColorStop(1, '#bcae92');
  g.fillStyle = cp; g.strokeStyle = '#5e5440'; g.lineWidth = u * .028;
  g.beginPath();                         // the cap: a dome, not a parasol
  g.moveTo(-u * .43, -u * .02);
  g.bezierCurveTo(-u * .43, -u * .36, -u * .22, -u * .46, 0, -u * .46);
  g.bezierCurveTo(u * .22, -u * .46, u * .43, -u * .36, u * .43, -u * .02);
  g.quadraticCurveTo(u * .22, u * .055, 0, u * .055);
  g.quadraticCurveTo(-u * .22, u * .055, -u * .43, -u * .02);
  g.closePath(); g.fill(); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.55)';
  g.beginPath(); g.ellipse(-u * .17, -u * .25, u * .115, u * .062, -.35, 0, 7); g.fill();
  g.fillStyle = 'rgba(94,84,64,.16)';
  g.beginPath();                         // a touch of earth on the crown
  g.ellipse(u * .17, -u * .30, u * .070, u * .040, .35, 0, 7); g.fill();
  g.lineJoin = 'miter';
  g.restore();
};

/* ---------- Christmas and Sewing Box ----------
   Painted in units of the cell (inCell, above). */
/* Christmas. No tree: with holly in the set it would be the second green
   thing, so the gingerbread man took its place and brought a brown. Two reds
   and whites are allowed because the shapes are nothing alike. */
const XP = SYMBOLSETS.xmas.paint;
XP[0] = inCell(g => {                    // present
  const line = '#1f1c5c';
  cPath(g, 'M-.34 -.08H.34V.42H-.34Z', cGrad(g, -.3, -.1, .3, .4, '#8f9bff', '#5a5fdd', '#383799'), line);
  cPath(g, 'M-.40 -.23H.40V-.05H-.40Z', cGrad(g, 0, -.23, 0, -.05, '#a9b3ff', '#6a70ea'), line);
  cPath(g, 'M-.075 -.23H.075V.42H-.075Z', cGrad(g, -.08, 0, .08, 0, '#ffe9a0', '#f3bd3a'), '#7a5206', .02);
  for (const k of [-1, 1]) {
    g.save(); g.scale(k, 1);
    cPath(g, 'M0 -.23C.05 -.40 .20 -.52 .31 -.45C.42 -.37 .26 -.24 0 -.23Z', cGrad(g, 0, -.48, 0, -.2, '#ffe9a0', '#efb02c'), '#7a5206', .024);
    cPath(g, 'M.07 -.27C.12 -.36 .20 -.40 .25 -.38C.28 -.33 .18 -.28 .07 -.27Z', '#a8720f');
    g.restore();
  }
  cDot(g, 0, -.25, .062, '#ffdc7a', '#7a5206', .022);
}, 0, 0.022);
XP[1] = inCell(g => {                    // holly
  const leaf = 'M0 .03Q.05 -.05 .155 -.05Q.105 -.13 .185 -.215Q.10 -.255 .145 -.37Q.055 -.37 0 -.49' +
               'Q-.055 -.37 -.145 -.37Q-.10 -.255 -.185 -.215Q-.105 -.13 -.155 -.05Q-.05 -.05 0 .03Z';
  for (const [a, k] of [[0, .92], [-1.2, 1], [1.2, 1]]) {
    g.save(); g.translate(0, .10); g.rotate(a); g.scale(k, k);
    cPath(g, leaf, cGrad(g, -.2, -.3, .2, -.1, '#8fe07a', '#3fae4e', '#1f7d3b'), '#0d3f1c', .026);
    cPath(g, 'M0 -.05V-.38', null, 'rgba(224,255,205,.75)', .022);
    g.restore();
  }
  for (const [x, y] of [[-.13, .16], [.13, .16], [0, .31]]) {
    cDot(g, x, y, .135, cBall(g, x, y, .135, '#ff9a92', '#e62b34', '#9c0f1c'), '#5c0810', .024);
    cDot(g, x - .045, y - .05, .028, 'rgba(255,255,255,.85)');
  }
}, 0, -0.052);
XP[2] = inCell(g => {                    // candy cane
  g.save(); g.rotate(.22); g.translate(-.02, .01);
  const p = new Path2D('M-.17 .39V-.17A.185 .185 0 0 1 .20 -.17V-.09');
  const run = (c, w) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(p); };
  g.lineCap = 'round'; run('#6d0d18', .245); run('#ffffff', .19);
  g.lineCap = 'butt'; g.setLineDash([.085, .085]); g.lineDashOffset = -.03; run('#e0252f', .19); g.setLineDash([]);
  g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = .03;
  g.stroke(new Path2D('M-.215 .34V-.17A.23 .23 0 0 1 -.09 -.36'));
  g.restore();
}, 0.0, 0.0);
XP[3] = inCell(g => {                    // snowman
  g.strokeStyle = '#c08a52'; g.lineWidth = .034;
  g.stroke(new Path2D('M-.20 .10L-.42 -.06M-.35 -.01L-.41 .07M.20 .10L.42 -.06M.35 -.01L.41 .07'));
  const snow = ['#ffffff', '#eef5fb', '#a9bfd2'], line = '#4d6478';
  cDot(g, 0, .205, .265, cBall(g, 0, .205, .265, ...snow), line);
  cDot(g, 0, -.13, .19, cBall(g, 0, -.13, .19, ...snow), line);
  cPath(g, 'M-.17 .00Q0 .09 .17 .00L.18 .075Q0 .165 -.18 .075Z', '#23b39c', '#0b4d43', .022);
  cPath(g, 'M.06 .09L.18 .07L.19 .27L.09 .28Z', '#23b39c', '#0b4d43', .022);
  cPath(g, 'M-.155 -.29L-.14 -.475H.14L.155 -.29Z', cGrad(g, -.15, 0, .15, 0, '#5d6785', '#333a55'), '#b6c2dc', .02);
  cPath(g, 'M-.25 -.31H.25V-.255H-.25Z', '#4a5372', '#b6c2dc', .02);
  g.fillStyle = '#e0353f'; g.fillRect(-.15, -.355, .30, .045);
  cDot(g, -.07, -.165, .024, '#1c2430'); cDot(g, .07, -.165, .024, '#1c2430');
  cPath(g, 'M-.01 -.135L.17 -.095L-.01 -.075Z', '#ff9433', '#8f4300', .014);
  for (const y of [.20, .32]) cDot(g, -.02, y, .026, '#1c2430');
});
XP[4] = inCell(g => {                    // ornament
  cDot(g, 0, -.41, .052, null, '#eef3f7', .032);
  cPath(g, 'M-.10 -.34H.10L.12 -.20H-.12Z', cGrad(g, -.1, 0, .1, 0, '#ffffff', '#aeb9c4', '#76828f'), '#3e4853', .022);
  cDot(g, 0, .115, .345, cBall(g, 0, .115, .345, '#fff3b8', '#f7c02f', '#b26f00'), '#5f3a00', .028);
  g.save(); g.beginPath(); g.arc(0, .115, .33, 0, Math.PI * 2); g.clip();
  cPath(g, 'M-.36 .02Q0 .11 .36 .02V.21Q0 .30 -.36 .21Z', '#c9252f', '#7a0d16', .02);
  g.strokeStyle = '#fff6da'; g.lineWidth = .032;
  g.stroke(new Path2D('M-.33 .15L-.24 .09L-.16 .19L-.08 .11L0 .20L.08 .11L.16 .19L.24 .09L.33 .15'));
  g.restore();
  g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(-.15, -.08, .075, .042, -.6, 0, 7); g.fill();
});
XP[5] = inCell(g => {                    // gingerbread man
  const body = new Path2D('M-.30 -.015H.30M0 0V.10M-.02 .10L-.165 .345M.02 .10L.165 .345');
  const pass = (c, w, r) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(body); cDot(g, 0, -.265, r, c); };
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  pass('#4a2208', .265, .215); pass(cGrad(g, -.3, -.4, .3, .4, '#e29a54', '#c06f2b'), .21, .187);
  g.restore();
  g.strokeStyle = '#fffaf2'; g.lineWidth = .028; g.lineCap = 'round';
  g.stroke(new Path2D('M-.305 -.095Q-.265 -.055 -.305 -.015T-.305 .065M.305 -.095Q.265 -.055 .305 -.015T.305 .065' +
    'M-.225 .295Q-.175 .275 -.15 .315T-.075 .345M.225 .295Q.175 .275 .15 .315T.075 .345M-.085 -.225Q0 -.145 .085 -.225'));
  cDot(g, -.07, -.31, .026, '#fffaf2'); cDot(g, .07, -.31, .026, '#fffaf2');
  cDot(g, 0, -.03, .034, '#e8343f', '#fffaf2', .014); cDot(g, 0, .085, .034, '#46b95c', '#fffaf2', .014);
});

/* Sewing Box. A needle is the first thing anyone thinks of and is a hairline
   at this size, so it is not here; its pins are, in the cushion. */
const WP = SYMBOLSETS.sewing.paint;
WP[0] = inCell(g => {                    // button
  cDot(g, 0, 0, .425, cBall(g, 0, 0, .425, '#b8dcff', '#4a97ea', '#1d55a6'), '#0e2c5c', .03);
  cDot(g, 0, 0, .295, cGrad(g, -.2, -.25, .2, .25, '#2f74c4', '#6db1f5'), '#1a4d94', .026);
  for (const x of [-.095, .095]) for (const y of [-.095, .095]) cDot(g, x, y, .055, '#0c2348');
  g.strokeStyle = '#fff3cf'; g.lineWidth = .042; g.lineCap = 'round';
  g.stroke(new Path2D('M-.095 -.095L.095 .095M.095 -.095L-.095 .095'));
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = .04;
  g.beginPath(); g.arc(0, 0, .36, Math.PI * 1.08, Math.PI * 1.42); g.stroke();
});
WP[1] = inCell(g => {                    // thread
  g.save(); g.translate(-.03, 0);
  g.strokeStyle = '#5c0b40'; g.lineWidth = .06; g.lineCap = 'round';
  const tail = new Path2D('M.20 .20C.36 .22 .45 .12 .40 .00S.30 -.14 .42 -.20');
  g.stroke(tail); g.strokeStyle = '#ff8fd0'; g.lineWidth = .032; g.stroke(tail);
  const wood = cGrad(g, -.3, 0, .3, 0, '#f3d3a0', '#d9a25c', '#9a642a');
  cPath(g, 'M-.235 -.29Q-.275 0 -.235 .29H.235Q.275 0 .235 -.29Z', cGrad(g, -.25, 0, .25, 0, '#ff9ad6', '#e83fa4', '#96165f'), '#5c0b40', .026);
  g.strokeStyle = 'rgba(92,11,64,.55)'; g.lineWidth = .02;
  for (let y = -.20; y < .28; y += .085) { g.beginPath(); g.moveTo(-.245, y - .02); g.lineTo(.245, y + .025); g.stroke(); }
  cPath(g, 'M-.31 -.45H.31Q.33 -.35 .24 -.28H-.24Q-.33 -.35 -.31 -.45Z', wood, '#54310c', .026);
  cPath(g, 'M-.31 .45H.31Q.33 .35 .24 .28H-.24Q-.33 .35 -.31 .45Z', wood, '#54310c', .026);
  g.restore();
}, -0.027, 0);
WP[2] = inCell(g => {                    // scissors
  for (const k of [-1, 1]) {
    g.save(); g.scale(k, 1); g.rotate(.30);
    cPath(g, 'M-.055 .10L-.05 -.22Q-.03 -.40 .035 -.50Q.075 -.30 .06 .10Z',
      cGrad(g, -.06, 0, .07, 0, '#ffffff', '#cfd9e2', '#8595a5'), '#33404d', .024);
    g.restore();
    g.save(); g.scale(k, 1);
    cPath(g, 'M-.045 .02L-.14 .17', null, '#6b2a04', .125); cPath(g, 'M-.045 .02L-.14 .17', null, '#ff9a3d', .08);
    g.beginPath(); g.ellipse(-.20, .305, .115, .135, .35, 0, Math.PI * 2);
    g.strokeStyle = '#6b2a04'; g.lineWidth = .125; g.stroke();
    g.strokeStyle = '#ff9a3d'; g.lineWidth = .08; g.stroke();
    g.strokeStyle = 'rgba(255,240,215,.7)'; g.lineWidth = .02;
    g.beginPath(); g.ellipse(-.20, .305, .13, .15, .35, 2.9, 4.4); g.stroke();
    g.restore();
  }
  cDot(g, 0, -.01, .045, '#f4d27a', '#4a3206', .02);
});
WP[3] = inCell(g => {                    // pincushion
  for (const [x0, y0, x1, y1, c] of [[-.16, -.02, -.30, -.36, '#ffd94d'], [.04, -.05, .05, -.43, '#7cc8ff'], [.20, -.02, .35, -.30, '#ffffff']]) {
    g.strokeStyle = '#2f3a45'; g.lineWidth = .045; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = '#dfe8ef'; g.lineWidth = .024; g.stroke();
    cDot(g, x1, y1, .062, c, '#2f3a45', .02);
  }
  cPath(g, 'M0 -.10C.26 -.17 .44 -.02 .43 .16C.42 .36 .22 .44 0 .42C-.22 .44 -.42 .36 -.43 .16C-.44 -.02 -.26 -.17 0 -.10Z',
    cBall(g, 0, .14, .44, '#ff9484', '#e23b35', '#8f1218'), '#560a0e', .028);
  g.strokeStyle = 'rgba(86,10,14,.6)'; g.lineWidth = .022;
  g.stroke(new Path2D('M0 -.08C-.16 .06 -.16 .28 -.06 .41M0 -.08C.16 .06 .16 .28 .06 .41M-.06 -.08C-.30 0 -.36 .18 -.29 .34M.06 -.08C.30 0 .36 .18 .29 .34'));
  cPath(g, 'M0 -.18L.07 -.09L.22 -.10L.12 0L.14 .12L0 .05L-.14 .12L-.12 0L-.22 -.10L-.07 -.09Z', cGrad(g, 0, -.18, 0, .1, '#8ade6e', '#2f8f3a'), '#123f18', .022);
}, 0, 0.036);
WP[4] = inCell(g => {                    // thimble
  const gold = ['#ffffff', '#b9c6d6', '#66758c'], line = '#263246';
  cPath(g, 'M-.285 .30L-.225 -.20Q-.20 -.44 0 -.44Q.20 -.44 .225 -.20L.285 .30Z', cGrad(g, -.26, 0, .28, 0, ...gold), line, .028);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) {
    const y = -.31 + r * .115, x = (i - 1.5) * (.092 + r * .012) + (r % 2 ? .022 : -.022);
    if (r || (i > 0 && i < 3)) cDot(g, x, y, .026, 'rgba(38,50,70,.75)');
  }
  cPath(g, 'M-.275 .12Q0 .19 .275 .12L.28 .18Q0 .25 -.28 .18Z', '#ff9ac8', line, .016);
  cPath(g, 'M-.335 .30Q0 .39 .335 .30Q.38 .36 .335 .42Q0 .51 -.335 .42Q-.38 .36 -.335 .30Z', cGrad(g, -.33, 0, .33, 0, ...gold), line, .026);
});
WP[5] = inCell(g => {                   // cloth tape measure, rolled
  const line = '#5f3a00', T = 'M-.12 .205C.06 .235 .08 .385 .25 .375C.40 .365 .37 .20 .455 .115', S = 'M-.12 .165C.08 .19 .10 .335 .245 .33C.36 .325 .335 .18 .42 .09';
  g.lineCap = 'butt'; cPath(g, T, null, line, .205); cPath(g, T, null, '#ffd92e', .15); g.setLineDash([.016, .046]); cPath(g, S, null, '#3a2a00', .06); g.setLineDash([]); cPath(g, 'M.385 .10L.50 .175L.53 .105L.43 .045Z', cGrad(g, .4, .05, .5, .17, '#ffffff', '#a9b6c6'), '#263246', .022);
  cDot(g, -.10, -.10, .345, cBall(g, -.10, -.10, .35, '#fff9b8', '#ffd92e', '#e09a08'), line, .036);
  let p = ''; for (let i = 0; i <= 90; i++) { const t = i / 90, w = t * Math.PI * 7 + 1.5, r = .30 * (1 - t * .78); p += (i ? 'L' : 'M') + (-.10 + Math.cos(w) * r).toFixed(3) + ' ' + (-.10 + Math.sin(w) * r).toFixed(3); } g.lineCap = 'round'; cPath(g, p, null, line, .024);
  cDot(g, -.10, -.10, .062, '#5f3a00'); cPath(g, 'M-.36 -.19C-.33 -.28 -.27 -.35 -.18 -.385', null, 'rgba(255,255,255,.95)', .036);
}, -0.02, 0.015);

/* ---------- Dress-Up ---------- */
const UP = SYMBOLSETS.dressup.paint;
UP[0] = inCell(g => {                    // hair dryer
  const line = '#064448', c = ['#b8fff2', '#38cfc3', '#0f8088'];
  cPath(g, 'M.03 .00H.23L.19 .41Q.18 .47 .12 .47H.02Q-.05 .47 -.04 .41Z', cGrad(g, -.04, 0, .22, 0, ...c), line, .03);
  cPath(g, 'M-.47 -.36H-.33V-.03H-.47Q-.49 -.03 -.49 -.06V-.33Q-.49 -.36 -.47 -.36Z', cGrad(g, 0, -.36, 0, -.03, '#ffffff', '#c3ced9', '#7f8e9d'), '#2c3947', .026);
  cPath(g, 'M-.35 -.31C-.14 -.36 .04 -.45 .22 -.45C.39 -.45 .48 -.33 .48 -.19C.48 -.05 .38 .06 .22 .06C.04 .06 -.14 -.03 -.35 -.07Z', cGrad(g, 0, -.45, 0, .06, ...c), line, .03);
  cPath(g, 'M-.27 -.255C-.10 -.29 .04 -.36 .19 -.375', null, 'rgba(255,255,255,.8)', .035);
  cDot(g, .235, -.195, .135, '#0f6a72', line, .022);
  for (const y of [-.25, -.195, -.14]) { const w = Math.sqrt(.0121 - (y + .195) ** 2); cPath(g, `M${.235 - w} ${y}H${.235 + w}`, null, '#9af0e6', .024); }
  cPath(g, 'M.075 .13H.145V.28H.075Z', '#ff7fc0', line, .02); cPath(g, 'M.09 .165H.13', null, '#ffffff', .02);
});
UP[1] = inCell(g => {                    // hairbrush -- in profile, boar bristle in a wooden back
  g.rotate(-.42); const line = '#4a240c';
  g.lineCap = 'round';
// a solid bed of bristle, trimmed in tufts: drawn as separate teeth it was a comb
  let e = 'M-.44 .03L-.475 .235'; for (let i = 0; i < 9; i++) e += `Q${(-.445 + i * .0535).toFixed(3)} .305 ${(-.4215 + i * .0535).toFixed(3)} .245`;
  cPath(g, e + 'L-.015 .03Z', cGrad(g, 0, .03, 0, .28, '#6e4a2c', '#b98a55', '#f1d9ae'), '#2b1a12', .028);
  for (let i = 0; i < 13; i++) { const x = -.42 + i * .031; cPath(g, `M${x} .05L${x + (i - 6) * .0035} .235`, null, i % 2 ? 'rgba(43,26,18,.55)' : 'rgba(255,238,206,.5)', .011); }
  cPath(g, 'M-.475 -.01C-.49 -.13 -.36 -.21 -.21 -.205C-.05 -.20 .02 -.13 .13 -.115C.25 -.10 .33 -.15 .42 -.13C.51 -.11 .51 .01 .42 .035C.32 .055 .22 .025 .11 .03C.05 .035 .02 .065 -.03 .065H-.42Q-.47 .06 -.475 -.01Z', cGrad(g, 0, -.2, 0, .07, '#f0b878', '#c47a38', '#824416'), line, .03);
  cPath(g, 'M-.38 -.11C-.24 -.17 -.10 -.14 0 -.09M-.25 -.05C-.10 -.09 .05 -.05 .20 -.045', null, 'rgba(110,55,18,.55)', .016);
  cPath(g, 'M-.40 -.10C-.33 -.155 -.25 -.165 -.17 -.16', null, 'rgba(255,240,215,.85)', .028);
  cDot(g, .415, -.045, .026, line);
}, 0.015, -0.058);
UP[2] = inCell(g => {                    // lipstick
  g.rotate(-.42); g.scale(.95, .95);      // leaning the other way from the brush
  const gold = ['#fff3bd', '#f0bd42', '#a87010'];
  cPath(g, 'M-.115 .02V-.27Q-.115 -.33 -.05 -.38L.07 -.465Q.115 -.49 .115 -.43V.02Z', cGrad(g, -.12, 0, .12, 0, '#ff8d94', '#ec1f3c', '#a30a26'), '#5e0416', .028);
  cPath(g, 'M-.10 -.27Q-.04 -.29 .09 -.42Q.11 -.44 .105 -.40Q.09 -.26 -.02 -.23Q-.10 -.21 -.10 -.27Z', '#ffb3b8');
  cPath(g, 'M-.155 -.02H.155V.13H-.155Z', cGrad(g, -.15, 0, .15, 0, ...gold), '#573404', .026);
  cPath(g, 'M-.205 .11H.205V.43Q.205 .475 .16 .475H-.16Q-.205 .475 -.205 .43Z', cGrad(g, -.2, 0, .2, 0, '#6a6d86', '#2f3146', '#171826'), '#c9cbe0', .024);
  cPath(g, 'M-.205 .19H.205V.235H-.205Z', cGrad(g, -.2, 0, .2, 0, ...gold)); cPath(g, 'M-.14 .27V.42', null, 'rgba(255,255,255,.55)', .03);
});
UP[3] = inCell(g => {                    // compact -- lid and base are one size, as they have to be to close
  const line = '#5e0838', gold = ['#fff3bd', '#f0bd42', '#a87010'], W = .335;
  const oval = (y, rx, ry, fill, st, w) => { g.beginPath(); g.ellipse(0, y, rx, ry, 0, 0, 7); g.fillStyle = fill; g.fill(); g.strokeStyle = st; g.lineWidth = w; g.stroke(); };
  cPath(g, `M${-W} .26V.33C${-W} .42 -.18 .47 0 .47C.18 .47 ${W} .42 ${W} .33V.26Z`, cGrad(g, -W, 0, W, 0, '#ff8cc9', '#e33591', '#a30f5c'), line, .028);
  oval(.26, W, .135, cGrad(g, -.3, .1, .3, .4, '#ffc0e2', '#ff6fb8'), line, .026);
  oval(.262, .255, .092, '#f3c39a', '#8a4a2a', .02);
  cPath(g, 'M-.16 .255Q-.07 .22 .02 .235M-.10 .30Q0 .27 .09 .285', null, 'rgba(255,240,220,.9)', .018);
  cPath(g, 'M-.09 .08H.09V.15H-.09Z', cGrad(g, -.09, 0, .09, 0, ...gold), '#573404', .02);
  oval(-.185, W, .295, cGrad(g, -.25, -.45, .25, .1, '#ffc0e2', '#ff5fb0', '#b5146a'), line, .028);
  oval(-.185, .255, .22, cGrad(g, -.18, -.38, .18, .02, '#ffffff', '#cfe9ff', '#8fb9e6'), '#a87010', .026);
  cPath(g, 'M-.15 -.13L.03 -.33M-.07 -.07L.14 -.30', null, '#ffffff', .038);
  g.beginPath(); g.ellipse(.13, .215, .105, .07, -.2, 0, 7); g.fillStyle = cGrad(g, 0, .13, .2, .29, '#ffffff', '#ffd7ea'); g.fill(); g.strokeStyle = line; g.lineWidth = .02; g.stroke();
  cPath(g, 'M.07 .21Q.13 .175 .19 .195', null, '#ff5fb0', .026);
});
UP[4] = inCell(g => {                    // handbag
  const line = '#0c2a6a';
  cPath(g, 'M-.19 -.12V-.24Q-.19 -.42 0 -.42Q.19 -.42 .19 -.24V-.12', null, line, .105); cPath(g, 'M-.19 -.12V-.24Q-.19 -.42 0 -.42Q.19 -.42 .19 -.24V-.12', null, '#ffe48a', .052);
  cPath(g, 'M-.35 -.14H.35Q.39 -.14 .40 -.09L.455 .35Q.46 .43 .38 .43H-.38Q-.46 .43 -.455 .35L-.40 -.09Q-.39 -.14 -.35 -.14Z', cGrad(g, -.3, -.14, .3, .43, '#9cc8ff', '#3a86f2', '#1a4cb0'), line, .03);
  g.save(); g.clip(new Path2D('M-.35 -.12H.35L.44 .41H-.44Z')); g.strokeStyle = 'rgba(10,36,110,.45)'; g.lineWidth = .018;
  for (let i = -6; i < 7; i++) g.stroke(new Path2D(`M${i * .14} -.14L${i * .14 + .4} .44M${i * .14} -.14L${i * .14 - .4} .44`)); g.restore();
  cPath(g, 'M-.40 -.13H.40L.33 .06Q.18 .16 0 .16Q-.18 .16 -.33 .06Z', cGrad(g, 0, -.13, 0, .16, '#c4e0ff', '#5a9ef8'), line, .026);
  cDot(g, 0, .13, .07, '#ffd84a', line, .024); cDot(g, -.02, .11, .02, '#ffffff');
});
UP[5] = inCell(g => {                    // sunglasses
  const line = '#4a2a02';
  cPath(g, 'M-.06 -.03Q0 -.10 .06 -.03', null, line, .10); cPath(g, 'M-.06 -.03Q0 -.10 .06 -.03', null, '#ffd23a', .05);
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1);
    cPath(g, 'M.045 -.10C.16 -.15 .32 -.15 .49 -.27C.485 -.12 .47 .08 .38 .17C.28 .25 .13 .23 .075 .12C.04 .05 .03 -.04 .045 -.10Z', cGrad(g, 0, -.25, 0, .2, '#fff3a0', '#ffc21c'), line, .028);
    cPath(g, 'M.095 -.05C.18 -.09 .28 -.09 .40 -.14C.405 -.03 .39 .06 .335 .12C.26 .18 .16 .16 .12 .09C.09 .04 .085 0 .095 -.05Z', cGrad(g, 0, -.13, 0, .15, '#3d1a66', '#b02fa0', '#ff8f7a'), line, .02);
    g.restore(); cPath(g, k < 0 ? 'M-.33 -.05L-.25 .08' : 'M.16 -.02L.24 .10', null, 'rgba(255,255,255,.7)', .032); }
  for (const x of [-.425, .425]) cDot(g, x, -.165, .02, '#ffffff');
}, 0, .035);

/* ---------- Office ---------- */
const OP = SYMBOLSETS.office.paint;
OP[0] = inCell(g => {                    // paper clip
  g.rotate(.42); g.lineCap = 'round';
  const c = new Path2D('M-.075 -.15V.16A.0875 .0875 0 0 0 .10 .16V-.23A.17 .17 0 0 0 -.24 -.23V.18A.25 .25 0 0 0 .26 .18V-.16');
  g.strokeStyle = '#34106a'; g.lineWidth = .135; g.stroke(c); g.strokeStyle = cGrad(g, -.2, -.4, .2, .4, '#e0c4ff', '#a45cf4', '#6a28bc'); g.lineWidth = .085; g.stroke(c);
  g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = .02; g.stroke(new Path2D('M-.258 .12V-.23A.188 .188 0 0 1 -.13 -.405'));
});
OP[1] = inCell(g => {                    // pen
  g.rotate(.72); const line = '#0a3d22', steel = ['#ffffff', '#c6d0da', '#7f8e9d'];
  cPath(g, 'M-.045 -.50H.045V-.40H-.045Z', cGrad(g, -.04, 0, .04, 0, ...steel), '#2c3947', .024);
  cPath(g, 'M-.095 -.41H.095V.20H-.095Z', cGrad(g, -.09, 0, .09, 0, '#8df0ae', '#2fb868', '#147a40'), line, .028);
  cPath(g, 'M-.095 .02H.095V.20H-.095Z', cGrad(g, -.09, 0, .09, 0, '#4a5562', '#232b34'), line, .02);
  cPath(g, 'M-.09 .20H.09L.03 .41H-.03Z', cGrad(g, -.09, 0, .09, 0, ...steel), '#2c3947', .026);
  cPath(g, 'M-.018 .41H.018L0 .49Z', '#2c3947', '#2c3947', .02);
  cPath(g, 'M.03 -.38H.15V-.02Q.15 .03 .115 .03Q.085 .03 .085 -.02V-.32H.03Z', cGrad(g, .03, 0, .15, 0, ...steel), '#2c3947', .02);
  cPath(g, 'M-.055 -.36V-.02', null, 'rgba(255,255,255,.7)', .026);
}, -0.02, 0.025);
OP[2] = inCell(g => {                    // legal pad
  g.rotate(-.09); const line = '#6b5206';
  cPath(g, 'M-.33 -.36H.33V.29L.19 .455H-.33Z', cGrad(g, -.3, -.3, .3, .4, '#fff7ab', '#ffe45a', '#f0c224'), line, .03);
  g.strokeStyle = '#6fa3dc'; g.lineWidth = .02; for (const y of [-.17, -.07, .03, .13, .23]) { g.beginPath(); g.moveTo(-.31, y); g.lineTo(.31, y); g.stroke(); }
  g.beginPath(); g.moveTo(-.31, .33); g.lineTo(.16, .33); g.stroke();
  cPath(g, 'M-.19 -.28V.44', null, '#e2473f', .024);
  cPath(g, 'M.33 .29H.19V.455Z', '#fffbd9', line, .024);
  cPath(g, 'M-.35 -.46H.35V-.27H-.35Z', cGrad(g, 0, -.46, 0, -.27, '#b56b3a', '#743a17'), '#3d1b07', .028);
  for (const x of [-.2, 0, .2]) cPath(g, `M${x - .05} -.365H${x + .05}`, null, '#e9eef3', .026);
}, 0.02, 0);
OP[3] = inCell(g => {                    // tape
  const line = '#1c4668', X = -.10, Y = .01;
  // a real ring, so the table shows through the middle of it
  const ring = (a, b, fill) => { g.beginPath(); g.arc(X, Y, a, 0, Math.PI * 2); g.moveTo(X + b, Y); g.arc(X, Y, b, 0, Math.PI * 2, true); g.fillStyle = fill; g.fill(); };
  cPath(g, 'M-.06 .392Q.10 .37 .20 .19H.47L.435 .235L.47 .28L.435 .325L.47 .37L.44 .41H-.06Z', cGrad(g, 0, .19, .47, .4, '#a4dcf8', '#dcf4ff'), line, .028);
  cPath(g, 'M.27 .25H.39', null, 'rgba(255,255,255,.65)', .03);
  ring(.385, .19, cBall(g, X, Y, .385, '#f0fbff', '#aee0f8', '#64a8d0'));
  ring(.195, .135, cGrad(g, -.2, -.15, .1, .2, '#f0cf9c', '#b98246'));
  cDot(g, X, Y, .385, null, line, .03);
  for (const r of [.33, .285, .24]) cDot(g, X, Y, r, null, 'rgba(28,70,104,.35)', .014);
  cDot(g, X, Y, .195, null, line, .024); cDot(g, X, Y, .135, null, '#5a3510', .024);
  g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = .035; g.lineCap = 'round'; g.beginPath(); g.arc(X, Y, .33, Math.PI * 1.08, Math.PI * 1.42); g.stroke();
});
OP[4] = inCell(g => {                    // stapler
  const line = '#5a0812';
  cPath(g, 'M-.46 .30H.46V.39H-.46Z', cGrad(g, 0, .30, 0, .39, '#7d8996', '#3a444e'), '#1a2128', .028);
  cPath(g, 'M-.44 .22H-.30V.30H-.44Z', '#c6d0da', '#1a2128', .022);
  g.save(); g.translate(.36, .20); g.rotate(.17);
  cPath(g, 'M-.80 -.10H-.02V.05H-.80Z', cGrad(g, 0, -.1, 0, .05, '#f0f4f8', '#9aa8b5'), '#1a2128', .024);
  cPath(g, 'M-.86 -.10C-.87 -.24 -.80 -.29 -.68 -.30L-.20 -.36C.0 -.38 .10 -.28 .10 -.12V-.05H-.86Z', cGrad(g, 0, -.36, 0, -.04, '#ff9a94', '#ea2b36', '#a00d1c'), line, .03);
  cPath(g, 'M-.76 -.215C-.60 -.25 -.35 -.27 -.18 -.29', null, 'rgba(255,255,255,.7)', .032);
  g.restore();
  cPath(g, 'M.24 .10H.44V.31H.24Z', cGrad(g, .24, 0, .44, 0, '#5d6873', '#2c343c'), '#1a2128', .026); cDot(g, .34, .20, .035, '#d5dde5', '#1a2128', .016);
}, 0, -0.087);
OP[5] = inCell(g => {                    // coffee
  const line = '#3b4654';
  for (const x of [-.17, -.03, .11]) { cPath(g, `M${x} -.24C${x - .06} -.31 ${x + .06} -.37 ${x} -.45`, null, 'rgba(235,242,250,.85)', .036); }
  cPath(g, 'M.24 .02C.44 -.04 .48 .08 .45 .18C.42 .29 .32 .31 .22 .28', null, line, .125); cPath(g, 'M.24 .02C.44 -.04 .48 .08 .45 .18C.42 .29 .32 .31 .22 .28', null, '#f2f6fa', .072);
  cPath(g, 'M-.37 -.10H.29V.26Q.29 .45 .10 .45H-.18Q-.37 .45 -.37 .26Z', cGrad(g, -.37, 0, .29, 0, '#ffffff', '#eaf0f6', '#b4c1cf'), line, .03);
  g.beginPath(); g.ellipse(-.04, -.10, .33, .085, 0, 0, 7); g.fillStyle = '#f7fafc'; g.fill(); g.strokeStyle = line; g.lineWidth = .026; g.stroke();
  g.beginPath(); g.ellipse(-.04, -.092, .265, .055, 0, 0, 7); g.fillStyle = cGrad(g, -.3, 0, .2, 0, '#a5642e', '#5a2e10'); g.fill();
  cPath(g, 'M-.28 .02V.32', null, 'rgba(255,255,255,.9)', .035);
}, -0.058, 0);

/* ---------- Bakery ---------- */
const BKP = SYMBOLSETS.bakery.paint;
BKP[0] = inCell(g => {                   // cupcake
  const line = '#7a1246';
  cPath(g, 'M-.31 .06H.31L.225 .43Q.215 .475 .17 .475H-.17Q-.215 .475 -.225 .43Z', cGrad(g, -.3, 0, .3, 0, '#8ff0e4', '#3cc4b8', '#128079'), '#07484a', .028);
  for (const x of [-.185, -.062, .062, .185]) cPath(g, `M${x} .10L${x * .74} .45`, null, 'rgba(7,72,74,.6)', .022);
  const swirl = (y, w, h) => cPath(g, `M${-w} ${y}C${-w - .07} ${y - h} ${-w + .06} ${y - h * 1.05} ${-w * .4} ${y - h}H${w * .5}C${w + .02} ${y - h} ${w + .08} ${y - h * .4} ${w} ${y}C${w * .6} ${y + .07} ${-w * .6} ${y + .07} ${-w} ${y}Z`, cGrad(g, -w, y - h, w, y, '#ffd3e8', '#ff8dc2', '#e0508f'), line, .026);
  swirl(.09, .365, .16); swirl(-.05, .275, .15); swirl(-.18, .175, .13);
  cDot(g, .01, -.36, .095, cBall(g, .01, -.36, .095, '#ff9ba0', '#e8283f', '#980d22'), '#5a0616', .024); cDot(g, -.022, -.395, .022, '#ffffff');
  g.lineCap = 'round'; for (const [x, y, a, c] of [[-.24, .02, .5, '#ffe45a'], [.05, .06, -.4, '#ffffff'], [.24, -.0, .9, '#7fe0ff'], [-.12, -.11, -.5, '#7fe0ff'], [.13, -.13, .3, '#ffe45a'], [-.02, -.23, .8, '#ffffff']]) {
    g.save(); g.translate(x, y); g.rotate(a); cPath(g, 'M-.024 0H.024', null, c, .028); g.restore(); }
});
BKP[1] = inCell(g => {                   // donut
  const ring = (a, b, fill) => { g.beginPath(); g.arc(0, 0, a, 0, Math.PI * 2); g.moveTo(b, 0); g.arc(0, 0, b, 0, Math.PI * 2, true); g.fillStyle = fill; g.fill(); };
  ring(.44, .13, cBall(g, 0, 0, .44, '#ffe0a8', '#e5a557', '#9a5a1e')); cDot(g, 0, 0, .44, null, '#54300c', .03);
  const N = 72, w = new Path2D();
  for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, r = .372 + .026 * Math.sin(a * 7 + 1) + .012 * Math.sin(a * 3); w[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  w.closePath(); w.moveTo(.165, 0); w.arc(0, 0, .165, 0, Math.PI * 2, true);
  g.fillStyle = cBall(g, 0, 0, .40, '#bfe6ff', '#58b4f7', '#2379cf'); g.fill(w, 'evenodd'); g.strokeStyle = '#0f3f7a'; g.lineWidth = .022; g.stroke(w);
  cDot(g, 0, 0, .13, null, '#54300c', .026);
  g.lineCap = 'round'; ['#ffffff', '#ffe45a', '#ff7fb8', '#ffffff', '#ff7fb8', '#ffe45a', '#ffffff', '#ffe45a', '#ff7fb8', '#ffffff', '#ffe45a'].forEach((c, i) => {
    const a = i * 2.4, r = i % 2 ? .225 : .305; g.save(); g.translate(Math.cos(a) * r, Math.sin(a) * r); g.rotate(a * 1.7); cPath(g, 'M-.028 0H.028', null, '#0f3f7a', .046); cPath(g, 'M-.028 0H.028', null, c, .03); g.restore(); });
});
BKP[2] = inCell(g => {                   // pretzel
  const A = 'M-.225 .29C-.10 .17 .05 .06 .11 -.08', p = new Path2D(A + 'C.19 -.33 .43 -.33 .43 -.07C.43 .20 .22 .39 0 .39C-.22 .39 -.43 .20 -.43 -.07C-.43 -.33 -.19 -.33 -.11 -.08C-.05 .06 .10 .17 .225 .29');
  const c = cGrad(g, -.3, -.3, .3, .4, '#e08a3a', '#b9601c', '#8a3f0e'), run = (q, k, w, cap) => { g.lineCap = cap; g.strokeStyle = k; g.lineWidth = w; g.stroke(q); };
  g.lineJoin = 'round';
  run(p, '#451c06', .175, 'round'); run(p, c, .122, 'round');
  run(new Path2D('M-.225 .29C-.115 .185 .02 .085 .085 -.03'), '#451c06', .175, 'butt'); run(new Path2D(A), c, .122, 'round');
  run(new Path2D('M-.455 -.09C-.45 -.20 -.38 -.27 -.29 -.265M.22 -.25C.28 -.29 .35 -.27 .39 -.22'), 'rgba(255,216,160,.75)', .026, 'round');
  for (const [x, y, a] of [[-.42, .06, .3], [-.33, .22, .8], [-.06, .375, .2], [.12, .36, -.3], [.30, .25, .6], [.42, .08, .1], [.40, -.14, .7], [.17, -.17, .3], [-.18, -.18, -.4], [.0, .10, .5], [-.33, -.235, .1]]) {
    g.save(); g.translate(x, y); g.rotate(a); cPath(g, 'M-.022 -.018H.022V.018H-.022Z', '#ffffff', 'rgba(69,28,6,.5)', .01); g.restore(); }
}, 0, -.055);
BKP[3] = inCell(g => {                   // croissant -- one crescent, then its rolls, or it opens out like a shell
  const line = '#5a2c06', c = ['#ffe5a8', '#eda546', '#a85a14'];
  g.rotate(-.62); g.scale(1.0, 1.10); g.lineCap = 'round';
  cPath(g, 'M-.465 .25C-.50 .05 -.40 -.09 -.29 -.125C-.23 -.25 -.12 -.315 0 -.315C.12 -.315 .23 -.25 .29 -.125C.40 -.09 .50 .05 .465 .25C.45 .335 .345 .335 .315 .255C.27 .15 .16 .10 0 .10C-.16 .10 -.27 .15 -.315 .255C-.345 .335 -.45 .335 -.465 .25Z', cGrad(g, 0, -.32, 0, .30, ...c), line, .03);
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1);
    cPath(g, 'M.29 -.125C.20 -.06 .155 .02 .15 .12', null, line, .026);
    cPath(g, 'M.445 .06C.37 .075 .31 .13 .29 .21', null, line, .024);
    cPath(g, 'M.175 .115C.20 .02 .27 -.05 .335 -.085C.30 .0 .26 .07 .255 .155Z', 'rgba(122,62,10,.28)');
    g.restore(); }
  cPath(g, 'M-.12 -.30C-.14 -.16 -.13 -.02 -.10 .10M.12 -.30C.14 -.16 .13 -.02 .10 .10', null, 'rgba(90,44,6,.5)', .018);
  cPath(g, 'M-.05 -.255Q.02 -.275 .08 -.25M-.215 -.13Q-.18 -.21 -.13 -.245M-.40 .06Q-.37 -.01 -.30 -.05M.245 -.10Q.23 -.16 .19 -.20', null, 'rgba(255,250,226,.9)', .032);
}, -0.02, 0.03);
BKP[4] = inCell(g => {                   // cherry pie
  const line = '#5a2c06';
  cPath(g, 'M-.47 .00L.45 -.05V.27L-.47 .19Z', cGrad(g, 0, 0, 0, .27, '#f0344a', '#a80f2a'), '#4e0614', .028);
  for (const [x, y] of [[-.26, .095], [-.09, .10], [.09, .11], [.28, .11]]) { cDot(g, x, y, .07, cBall(g, x, y, .07, '#ff8f98', '#dd1f3a', '#8d0a20'), '#4e0614', .016); cDot(g, x - .022, y - .026, .015, '#ffffff'); }
  cPath(g, 'M-.47 .165L.45 .22V.31Q.45 .33 .42 .33L-.44 .235Q-.47 .23 -.47 .21Z', cGrad(g, 0, .17, 0, .33, '#ffd48a', '#c98235'), line, .026);
  cPath(g, 'M-.47 .00L.25 -.29C.38 -.25 .45 -.16 .45 -.05V.02L-.47 .055Z', cGrad(g, -.2, -.2, .2, .05, '#ffe1a0', '#eeaa4e', '#c47a2a'), line, .028);
  cPath(g, 'M-.14 -.06L-.02 -.115L.03 -.07L-.09 -.02ZM.07 -.15L.17 -.19L.22 -.14L.12 -.10ZM.11 -.045L.23 -.09L.28 -.045L.17 -.015Z', '#c5162f', '#5a0616', .014);
  for (const [x, y] of [[.27, -.27], [.345, -.225], [.405, -.155], [.44, -.075]]) cDot(g, x, y, .058, cBall(g, x, y, .058, '#ffeab8', '#eda546', '#b06a20'), line, .022);
  cPath(g, 'M-.12 -.13C-.17 -.20 -.10 -.24 -.06 -.23C-.07 -.30 .0 -.35 .06 -.39C.05 -.32 .12 -.30 .11 -.23C.17 -.22 .18 -.15 .12 -.12C.05 -.09 -.07 -.09 -.12 -.13Z', cGrad(g, 0, -.38, 0, -.1, '#ffffff', '#e2e6f2'), '#6d6078', .022);
}, .01, .03);
BKP[5] = inCell(g => {                   // macaron
  g.rotate(-.36); g.scale(1.02, .74); const line = '#1b5230';   // squat, as they are; taller it was a donut
  const foot = (y, c) => { for (let i = 0; i < 9; i++) cDot(g, -.36 + i * .09, y, .052, c, line, .02); };
  cPath(g, 'M-.42 .15H.42C.43 .32 .28 .41 0 .41C-.28 .41 -.43 .32 -.42 .15Z', cGrad(g, 0, .12, 0, .41, '#8fe0a0', '#3fa863'), line, .028);
  foot(.14, '#a9ecb4');
  cPath(g, 'M-.38 -.045H.38Q.44 .015 .38 .09H-.38Q-.44 .015 -.38 -.045Z', cGrad(g, 0, -.05, 0, .09, '#fffbe8', '#f3d9a8'), '#7a5a26', .022);
  foot(-.075, '#a9ecb4');
  cPath(g, 'M-.42 -.09C-.44 -.31 -.26 -.42 0 -.42C.26 -.42 .44 -.31 .42 -.09Z', cGrad(g, -.2, -.42, .2, -.08, '#dcffdd', '#8fe0a0', '#4bb56d'), line, .028);
  cPath(g, 'M-.29 -.25Q-.18 -.35 -.02 -.355', null, 'rgba(255,255,255,.9)', .042);
});

/* ---------- Valentine's ---------- */
const LVP = SYMBOLSETS.love.paint;
LVP[0] = inCell(g => {                   // rose
  const line = '#5a0414';
  cPath(g, 'M.0 .02Q.06 .26 -.02 .47', null, '#10401f', .085); cPath(g, 'M.0 .02Q.06 .26 -.02 .47', null, '#4fb35a', .045);
  for (const k of [-1, 1]) { g.save(); g.translate(.02, k < 0 ? .30 : .24); g.scale(k, 1);
    cPath(g, 'M0 .04C.06 -.10 .22 -.13 .35 -.07C.30 .08 .14 .13 0 .04Z', cGrad(g, 0, -.1, .3, .1, '#96e383', '#3c9c4b'), '#10401f', .026); cPath(g, 'M.03 .02Q.16 .0 .28 -.05', null, 'rgba(225,255,210,.7)', .016); g.restore(); }
  g.translate(0, -.165);
  const lay = (n, d, r, t, ...c) => { for (let i = 0; i < n; i++) { const a = t + i * Math.PI * 2 / n, x = Math.cos(a) * d, y = Math.sin(a) * d; cDot(g, x, y, r, cBall(g, x, y, r, ...c), line, .024); } };
  lay(6, .165, .145, .3, '#ff6b74', '#d3142f', '#8d0a20'); lay(4, .095, .125, .9, '#ff8188', '#e3203a', '#a00e26');
  cDot(g, 0, 0, .125, cBall(g, 0, 0, .125, '#ff9aa0', '#ee2c46', '#b01029'), line, .022);
  cPath(g, 'M.07 -.03C.05 -.09 -.06 -.09 -.075 -.01C-.085 .07 .03 .095 .055 .03C.07 -.02 .0 -.045 -.015 .0', null, line, .024);
}, -0.018, -0.01);
LVP[1] = inCell(g => {                   // love letter
  g.rotate(-.13); const line = '#6d4a56';
  cPath(g, 'M-.46 -.30H.46V.30H-.46Z', cGrad(g, -.4, -.3, .4, .3, '#ffffff', '#fdf1e6', '#e4cbbd'), line, .03);
  cPath(g, 'M-.445 .285L-.10 -.01M.445 .285L.10 -.01', null, 'rgba(109,74,86,.7)', .024);
  cPath(g, 'M-.46 -.30H.46L.05 .075Q0 .115 -.05 .075Z', cGrad(g, 0, -.3, 0, .1, '#ffffff', '#f6dfd3'), line, .028);
  cPath(g, 'M0 .20C-.20 .06 -.18 -.10 -.08 -.105C-.035 -.105 -.01 -.075 0 -.045C.01 -.075 .035 -.105 .08 -.105C.18 -.10 .20 .06 0 .20Z', cGrad(g, -.1, -.1, .1, .2, '#ff7f8c', '#d3142f'), '#5a0414', .026);
  cDot(g, -.075, -.035, .024, 'rgba(255,255,255,.85)');
});
LVP[2] = inCell(g => {                   // chocolates -- heart-shaped box: square it was the bear, wide it was the letter
  const H = k => `M0 ${.44 * k}C${-.20 * k} ${.31 * k} ${-.47 * k} ${.10 * k} ${-.47 * k} ${-.15 * k}C${-.47 * k} ${-.33 * k} ${-.35 * k} ${-.43 * k} ${-.22 * k} ${-.43 * k}C${-.11 * k} ${-.43 * k} ${-.03 * k} ${-.37 * k} 0 ${-.27 * k}C${.03 * k} ${-.37 * k} ${.11 * k} ${-.43 * k} ${.22 * k} ${-.43 * k}C${.35 * k} ${-.43 * k} ${.47 * k} ${-.33 * k} ${.47 * k} ${-.15 * k}C${.47 * k} ${.10 * k} ${.20 * k} ${.31 * k} 0 ${.44 * k}Z`;
  cPath(g, H(1), cGrad(g, -.4, -.4, .4, .4, '#d3a8ff', '#9552ea', '#5a22ab'), '#33105c', .03);
  cPath(g, H(.80), '#fbeedd', '#33105c', .024);
  const C = [[-.20, -.185, '#a8602c', '#5a2a0c', '#ffe9c9'], [.20, -.185, '#ff9cc4', '#d8508c', '#7a3f1c'], [0, -.035, '#7a3f1c', '#3a1806', '#ffe9c9'], [-.175, .035, '#fff3dc', '#dcb98a', '#7a3f1c'], [.175, .035, '#a8602c', '#5a2a0c', '#ffe9c9'], [0, .19, '#ff9cc4', '#d8508c', '#7a3f1c']];
  for (const [x, y, a, b, w] of C) {
    cDot(g, x, y, .084, cGrad(g, x - .08, y - .08, x + .08, y + .08, a, b), '#2e1204', .022);
    cPath(g, `M${x - .042} ${y + .022}L${x - .010} ${y - .032}L${x + .012} ${y + .024}L${x + .042} ${y - .028}`, null, w, .018);
  }
  cPath(g, 'M-.40 -.17C-.40 -.28 -.33 -.365 -.23 -.375', null, 'rgba(255,255,255,.75)', .026);
});
LVP[3] = inCell(g => {                   // bow and arrow
  const line = '#5f3a00';
  g.rotate(-.785); g.translate(-.02, 0);
  cPath(g, 'M-.06 -.44L-.13 0L-.06 .44', null, '#2b1a08', .042); cPath(g, 'M-.06 -.44L-.13 0L-.06 .44', null, '#fff3d6', .02);
  const bow = new Path2D('M-.09 -.46C.00 -.46 .02 -.38 .08 -.28C.16 -.16 .10 -.06 .10 0C.10 .06 .16 .16 .08 .28C.02 .38 .00 .46 -.09 .46');
  g.lineCap = 'round'; g.strokeStyle = line; g.lineWidth = .115; g.stroke(bow); g.strokeStyle = cGrad(g, 0, -.45, 0, .45, '#fff0ae', '#f3b92f', '#ffe48a'); g.lineWidth = .065; g.stroke(bow);
  cPath(g, 'M-.40 0H.34', null, '#4a1c30', .072); cPath(g, 'M-.40 0H.34', null, '#ffffff', .036);
  for (const k of [-1, 1]) { g.save(); g.scale(1, k); cPath(g, 'M-.28 .01L-.36 .105H-.49L-.41 .01Z', '#ff9cc0', '#7a1240', .022); g.restore(); }
  g.save(); g.translate(.37, 0); g.rotate(Math.PI / 2 + Math.PI); cPath(g, 'M0 .16C-.20 .02 -.17 -.12 -.08 -.12C-.035 -.12 -.01 -.09 0 -.06C.01 -.09 .035 -.12 .08 -.12C.17 -.12 .20 .02 0 .16Z', cGrad(g, -.1, -.1, .1, .15, '#ff7f8c', '#d3142f'), '#5a0414', .026); g.restore();
  cPath(g, 'M.06 -.05H.14V.05H.06Z', '#b5521e', line, .018);
}, 0.035, -0.03);
LVP[4] = inCell(g => {                   // teddy bear
  g.scale(.90, .97);                    // a narrow head, clear of the chocolate box
  const line = '#4a240a', fur = ['#f0bd84', '#c07f42', '#84481a'];
  for (const k of [-1, 1]) { cDot(g, k * .285, -.275, .145, cBall(g, k * .285, -.275, .145, ...fur), line, .028); cDot(g, k * .285, -.265, .08, '#ffc9b0', line, .016); }
  g.beginPath(); g.ellipse(0, -.035, .385, .345, 0, 0, 7); g.fillStyle = cBall(g, 0, -.035, .39, ...fur); g.fill(); g.strokeStyle = line; g.lineWidth = .03; g.stroke();
  g.beginPath(); g.ellipse(0, .09, .19, .145, 0, 0, 7); g.fillStyle = '#ffe9cb'; g.fill(); g.strokeStyle = 'rgba(74,36,10,.5)'; g.lineWidth = .016; g.stroke();
  for (const k of [-1, 1]) { cDot(g, k * .155, -.095, .042, '#24120a'); cDot(g, k * .155 - .014, -.11, .014, '#ffffff'); cDot(g, k * .26, .04, .045, 'rgba(255,120,130,.5)'); }
  g.beginPath(); g.ellipse(0, .035, .062, .044, 0, 0, 7); g.fillStyle = '#3a1a0c'; g.fill();
  cPath(g, 'M0 .075V.12M-.075 .125Q-.035 .175 0 .12Q.035 .175 .075 .125', null, '#3a1a0c', .024);
  for (const k of [-1, 1]) { g.save(); g.translate(0, .365); g.scale(k, 1); cPath(g, 'M0 0C.05 -.13 .27 -.14 .28 -.02C.29 .12 .08 .13 0 0Z', cGrad(g, 0, -.1, 0, .1, '#ff7f8c', '#d3142f'), '#5a0414', .026); g.restore(); }
  cDot(g, 0, .365, .055, '#ff9aa4', '#5a0414', .022);
}, 0, -.005);
LVP[5] = inCell(g => {                   // diamond ring
  const line = '#6b4300';
  g.strokeStyle = line; g.lineWidth = .145; g.beginPath(); g.arc(0, .17, .245, 0, 7); g.stroke();
  cDot(g, 0, .17, .245, null, cGrad(g, -.25, -.05, .25, .4, '#fff6c4', '#ffcf45', '#c07c08'), .085);
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = .026; g.beginPath(); g.arc(0, .17, .262, 2.5, 3.9); g.stroke();
  cPath(g, 'M-.16 -.085L-.08 .0H.08L.16 -.085Z', '#ffcf45', line, .03);
  const d = 'M-.15 -.44H.15L.30 -.29L0 -.02L-.30 -.29Z';
  cPath(g, d, cGrad(g, -.3, -.4, .3, 0, '#ffffff', '#a8ecff', '#3aa6e8'), '#0e4478', .036);
  cPath(g, 'M-.30 -.29L-.15 -.44L-.10 -.29Z', 'rgba(255,255,255,.75)'); cPath(g, 'M.10 -.29L.30 -.29L0 -.02Z', 'rgba(20,90,170,.35)');
  cPath(g, 'M-.29 -.29H.29M-.10 -.29L0 -.03L.10 -.29L0 -.43L-.10 -.29', null, '#2a7cc0', .018); cPath(g, d, null, '#0e4478', .036);
  for (const [x, y, r] of [[.37, -.42, .085], [-.38, -.13, .06]]) cPath(g, `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`, '#ffffff');
}, 0, 0.01);

/* ---------- Easter ---------- */
const EAP = SYMBOLSETS.easter.paint;
EAP[0] = inCell(g => {                   // egg
  g.rotate(-.62); g.scale(1.04, 1.02);    // leaning: upright it had the bunny's outline, and the tulip's
  const d = 'M0 -.46C.19 -.46 .335 -.16 .335 .11C.335 .33 .19 .46 0 .46C-.19 .46 -.335 .33 -.335 .11C-.335 -.16 -.19 -.46 0 -.46Z';
  cPath(g, d, cGrad(g, -.3, -.4, .3, .4, '#a9c8ff', '#6f8ff2', '#3f4fc0'), '#1f2466', .03);
  g.save(); g.clip(new Path2D(d));
  cPath(g, 'M-.4 -.13Q0 -.03 .4 -.13V.04Q0 .14 -.4 .04Z', '#fff2a8', '#1f2466', .018);
  cPath(g, 'M-.36 -.055L-.27 .03L-.18 -.03L-.09 .055L0 -.01L.09 .055L.18 -.03L.27 .03L.36 -.055', null, '#ff6fae', .036);
  for (const x of [-.2, 0, .2]) { cDot(g, x, .23 + (x ? -.012 : .01), .045, '#ffffff'); cDot(g, x * .62, -.24 - (x ? 0 : .02), .036, '#ffd0e6'); }
  cPath(g, 'M-.4 .33Q0 .42 .4 .33', null, '#7ff0d8', .045); g.restore();
  g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(-.16, -.22, .045, .085, .45, 0, 7); g.fill();
}, -0.021, -0.012);
EAP[1] = inCell(g => {                   // bunny
  const line = '#5b4a63', fur = ['#ffffff', '#f3edf5', '#bfb1c9'];
  for (const k of [-1, 1]) { g.save(); g.translate(k * .125, -.10); g.rotate(k * .17);
    cPath(g, 'M-.095 .05C-.13 -.20 -.06 -.385 0 -.385C.06 -.385 .13 -.20 .095 .05Z', cGrad(g, -.1, -.3, .1, 0, ...fur), line, .028);
    cPath(g, 'M-.045 .0C-.06 -.17 -.03 -.29 0 -.29C.03 -.29 .06 -.17 .045 .0Z', '#ffabc8'); g.restore(); }
  cPath(g, 'M0 -.10C.21 -.10 .33 .04 .33 .19C.33 .37 .19 .47 0 .47C-.19 .47 -.33 .37 -.33 .19C-.33 .04 -.21 -.10 0 -.10Z', cBall(g, 0, .18, .36, ...fur), line, .03);
  for (const k of [-1, 1]) { cDot(g, k * .13, .11, .042, '#2b1d33'); cDot(g, k * .13 - .014, .096, .015, '#ffffff'); cDot(g, k * .22, .23, .05, 'rgba(255,130,170,.55)');
    cPath(g, `M${k * .10} .245L${k * .285} .215M${k * .10} .27L${k * .28} .29`, null, '#8d7c98', .014); }
  cPath(g, 'M-.042 .19H.042L0 .235Z', '#ff5f97', '#7a1d44', .014); cPath(g, 'M0 .235V.27M-.075 .27Q-.035 .315 0 .27Q.035 .315 .075 .27', null, line, .022);
  cPath(g, 'M-.045 .30H.045V.365H-.045Z', '#ffffff', line, .014); cPath(g, 'M0 .30V.365', null, line, .012);
});
EAP[2] = inCell(g => {                   // basket
  const line = '#4a2609';
  cPath(g, 'M-.33 .04C-.33 -.60 .33 -.60 .33 .04', null, line, .105); cPath(g, 'M-.33 .04C-.33 -.60 .33 -.60 .33 .04', null, '#dca15a', .058);
  for (const [x, y, a, b] of [[-.20, -.02, '#ff9fd0', '#d8488f'], [.20, -.02, '#a6f0dc', '#2fa58c'], [0, -.06, '#fff0a0', '#eeb52c']]) { g.beginPath(); g.ellipse(x, y, .12, .155, x * .8, 0, 7); g.fillStyle = cGrad(g, x - .1, y - .1, x + .1, y + .1, a, b); g.fill(); g.strokeStyle = line; g.lineWidth = .024; g.stroke(); }
  const d = 'M-.40 .06H.40L.315 .41Q.305 .455 .26 .455H-.26Q-.305 .455 -.315 .41Z';
  cPath(g, d, cGrad(g, -.3, 0, .3, .4, '#eebd78', '#c98840', '#8f551e'), line, .03);
  g.save(); g.clip(new Path2D(d)); for (let r = 0; r < 4; r++) for (let i = -5; i < 6; i++) { const x = i * .1 + (r % 2) * .05, y = .14 + r * .085; cPath(g, `M${x - .036} ${y}Q${x} ${y - .035} ${x + .036} ${y}`, null, '#7a4413', .022); } g.restore();
  cPath(g, 'M-.43 .035H.43V.105H-.43Z', cGrad(g, 0, .03, 0, .1, '#ffdca0', '#d0924a'), line, .026);
  for (const k of [-1, 1]) { g.save(); g.translate(0, .075); g.scale(k, 1); cPath(g, 'M0 0C.04 -.10 .19 -.12 .19 -.01C.19 .09 .05 .09 0 0Z', '#b67cf5', '#3d1470', .022); g.restore(); } cDot(g, 0, .075, .038, '#dcbcff', '#3d1470', .018);
});
EAP[3] = inCell(g => {                   // chick
  const line = '#7a4a00', y = ['#fff6b0', '#ffd93d', '#eda20e'];
  for (const x of [-.09, .09]) { cPath(g, `M${x} .33V.44M${x - .07} .455L${x} .425L${x + .07} .455`, null, line, .06); cPath(g, `M${x} .33V.44M${x - .07} .455L${x} .425L${x + .07} .455`, null, '#ff8f2a', .03); }
  cPath(g, 'M-.26 .10L-.47 -.02L-.44 .16Z', y[2], line, .026);
  cPath(g, 'M-.36 .08C-.36 -.02 -.20 -.04 -.13 -.10C-.20 -.32 -.04 -.45 .11 -.44C.27 -.43 .37 -.30 .34 -.16C.33 -.09 .32 -.05 .34 .04C.38 .24 .20 .38 0 .38C-.22 .38 -.36 .26 -.36 .08Z', cBall(g, 0, -.05, .45, ...y), line, .03);
  cPath(g, 'M-.22 .10C-.10 .02 .10 .02 .12 .12C.10 .26 -.12 .28 -.22 .10Z', '#ffc21f', line, .024);
  cPath(g, 'M.32 -.28L.48 -.215L.33 -.15Z', '#ff8f2a', line, .022); cDot(g, .185, -.255, .042, '#2b1a05'); cDot(g, .172, -.27, .015, '#ffffff'); cDot(g, .12, -.155, .045, 'rgba(255,120,90,.5)');
  cPath(g, 'M.05 -.43C.03 -.49 .08 -.50 .10 -.44C.13 -.50 .18 -.48 .15 -.43', null, line, .022);
});
EAP[4] = inCell(g => {                   // tulip
  const line = '#6e0a3c';
  cPath(g, 'M0 0V.47', null, '#10401f', .085); cPath(g, 'M0 0V.47', null, '#5cc266', .045);
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1); cPath(g, 'M.01 .47C.06 .30 .16 .14 .37 .04C.38 .24 .24 .42 .01 .47Z', cGrad(g, 0, .1, .3, .45, '#9bea86', '#3a9c4c'), '#10401f', .026); cPath(g, 'M.05 .42Q.16 .26 .31 .12', null, 'rgba(230,255,215,.65)', .016); g.restore(); }
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1); cPath(g, 'M0 .10C.20 .12 .29 -.04 .275 -.20C.27 -.30 .25 -.37 .235 -.41C.15 -.36 .06 -.26 0 -.10Z', cGrad(g, 0, -.4, .2, .1, '#ff9ecf', '#f0428f', '#ab1258'), line, .028); g.restore(); }
  cPath(g, 'M0 .11C-.16 .09 -.17 -.14 0 -.46C.17 -.14 .16 .09 0 .11Z', cGrad(g, -.1, -.4, .1, .1, '#ffc6e2', '#ff63a8', '#cf2170'), line, .028); cPath(g, 'M-.045 -.20C-.08 -.10 -.08 -.04 -.06 .02', null, 'rgba(255,255,255,.8)', .024);
}, 0.000, -0.020);
EAP[5] = inCell(g => {                   // a pile of jelly beans
  const bean = (x, y, a, c, l) => { g.save(); g.translate(x, y); g.rotate(a); const d = 'M-.155 -.02C-.15 -.13 -.04 -.12 0 -.085C.04 -.12 .15 -.13 .155 -.02C.16 .08 .08 .115 0 .115C-.08 .115 -.16 .08 -.155 -.02Z';
    cPath(g, d, cGrad(g, -.05, -.12, .05, .12, ...c), l, .03); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(-.075, -.045, .038, .018, -.4, 0, 7); g.fill(); g.restore(); };
  const R = [['#ffa6a6', '#f03c4e', '#a8142a'], '#5a0616'], O = [['#ffd39a', '#ff8f2a', '#c65404'], '#6a2800'], Y = [['#fff6a8', '#ffd62e', '#cf9604'], '#6a4a00'], G = [['#c8f79a', '#62cf3c', '#2a8a1c'], '#123f0c'], B = [['#b0e6ff', '#38a6f4', '#1562b4'], '#07305e'], P = [['#f0c0ff', '#b45cf0', '#7426ac'], '#3a0c5e'], K = [['#ffd0ea', '#ff6cb8', '#c42a7c'], '#6a0a3c'];
  for (const [x, y, a, q] of [[-.32, .30, .15, G], [-.02, .33, -.1, P], [.30, .30, -.3, O], [-.17, .15, -.5, Y], [.15, .15, .45, R], [-.37, .13, 1.2, K], [.37, .12, -1.1, B], [0, .02, .1, G], [-.21, -.06, .7, B], [.22, -.06, -.6, K], [.0, -.17, -.35, O], [.05, -.33, .3, Y], [-.13, -.24, -1.0, R]]) bean(x, y, a, q[0], q[1]);
}, 0, 0.02);

/* ---------- Pets ---------- */
const PTP = SYMBOLSETS.pets.paint;
PTP[0] = inCell(g => {                   // cat
  const line = '#2c2f3d', fur = ['#dfe3ee', '#a3a9bd', '#666c84'];
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1); cPath(g, 'M.10 -.22L.36 -.47C.42 -.34 .43 -.18 .39 -.02Z', cGrad(g, .1, -.4, .4, 0, ...fur), line, .03); cPath(g, 'M.215 -.235L.335 -.365C.36 -.29 .36 -.20 .34 -.12Z', '#ffa6bd'); g.restore(); }
  cPath(g, 'M0 -.27C.26 -.27 .42 -.12 .42 .08C.42 .31 .23 .43 0 .43C-.23 .43 -.42 .31 -.42 .08C-.42 -.12 -.26 -.27 0 -.27Z', cBall(g, 0, .07, .43, ...fur), line, .03);
  cPath(g, 'M0 -.25V-.11M-.10 -.24L-.075 -.125M.10 -.24L.075 -.125M-.405 .03L-.29 .05M.405 .03L.29 .05', null, '#4b5068', .036);
  g.beginPath(); g.ellipse(0, .22, .165, .125, 0, 0, 7); g.fillStyle = '#ffffff'; g.fill();
  for (const k of [-1, 1]) { g.beginPath(); g.ellipse(k * .175, .04, .068, .078, 0, 0, 7); g.fillStyle = '#c8f05a'; g.fill(); g.strokeStyle = line; g.lineWidth = .018; g.stroke(); g.beginPath(); g.ellipse(k * .175, .04, .022, .062, 0, 0, 7); g.fillStyle = '#14161f'; g.fill(); cDot(g, k * .175 - .022, .015, .014, '#ffffff');
    cPath(g, `M${k * .13} .20L${k * .44} .16M${k * .13} .235L${k * .44} .255`, null, '#ffffff', .016); }
  cPath(g, 'M-.045 .145H.045L0 .195Z', '#ff7f9f', line, .014); cPath(g, 'M0 .195V.225M-.08 .23Q-.035 .28 0 .225Q.035 .28 .08 .23', null, line, .022);
}, 0, .015);
PTP[1] = inCell(g => {                   // dog
  const line = '#4a2408', fur = ['#ffe9c4', '#e8b56e', '#a86a28'];
  cPath(g, 'M0 -.42C.20 -.42 .30 -.28 .29 -.08C.30 .02 .28 .10 .25 .18C.21 .36 .12 .46 0 .46C-.12 .46 -.21 .36 -.25 .18C-.28 .10 -.30 .02 -.29 -.08C-.30 -.28 -.20 -.42 0 -.42Z', cBall(g, 0, 0, .46, ...fur), line, .03);
  cPath(g, 'M-.045 -.405H.045C.07 -.25 .08 -.10 .13 .05H-.13C-.08 -.10 -.07 -.25 -.045 -.405Z', '#fffaf0');
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1); cPath(g, 'M.16 -.39C.32 -.44 .45 -.32 .47 -.10C.49 .10 .42 .22 .34 .20C.26 .17 .30 -.06 .16 -.39Z', cGrad(g, .15, -.4, .45, .2, '#a8602c', '#74390f', '#4c2207'), line, .03); g.restore(); }
  g.beginPath(); g.ellipse(0, .20, .185, .165, 0, 0, 7); g.fillStyle = '#fffaf0'; g.fill(); g.strokeStyle = 'rgba(74,36,8,.35)'; g.lineWidth = .014; g.stroke();
  for (const k of [-1, 1]) { cDot(g, k * .145, -.065, .046, '#24120a'); cDot(g, k * .145 - .015, -.082, .016, '#ffffff'); cPath(g, `M${k * .10} -.165Q${k * .15} -.195 ${k * .20} -.16`, null, '#74390f', .026); }
  cPath(g, 'M-.085 .275C-.08 .43 .08 .43 .085 .275Z', '#ff6f86', '#7a1430', .02);
  cPath(g, 'M-.085 .115C-.085 .07 .085 .07 .085 .115C.085 .165 .03 .185 0 .185C-.03 .185 -.085 .165 -.085 .115Z', '#24120a'); cPath(g, 'M-.05 .10H-.01', null, 'rgba(255,255,255,.7)', .018);
  cPath(g, 'M0 .185V.25M-.13 .245Q-.06 .31 0 .25Q.06 .31 .13 .245', null, line, .024);
});
PTP[2] = inCell(g => {                   // bird
  const line = '#083a6b', b = ['#a8ecff', '#38a8f0', '#1561b8'];
  cPath(g, 'M-.40 .425H.40', null, '#3d1f08', .085); cPath(g, 'M-.40 .425H.40', null, '#b5783c', .045);
  cPath(g, 'M-.02 .16L-.30 .47L-.16 .485L.10 .24Z', cGrad(g, -.2, .2, 0, .45, '#ffe45a', '#f0a81c'), line, .026);
  cPath(g, 'M.09 -.45C.27 -.45 .37 -.33 .36 -.18C.35 -.06 .33 .02 .31 .12C.27 .30 .12 .38 -.02 .35C-.16 .31 -.20 .17 -.17 .02C-.14 -.12 -.11 -.18 -.11 -.27C-.10 -.38 -.02 -.45 .09 -.45Z', cGrad(g, -.1, -.4, .3, .3, ...b), line, .03);
  cPath(g, 'M.11 -.45C.27 -.45 .37 -.33 .36 -.18C.355 -.12 .345 -.08 .335 -.04C.20 -.03 .10 -.14 .11 -.45Z', '#fff3a6');
  cPath(g, 'M-.165 .02C-.05 -.10 .13 -.06 .15 .06C.13 .22 -.04 .32 -.19 .37C-.20 .24 -.19 .12 -.165 .02Z', cGrad(g, -.1, -.05, .1, .3, '#6ad0ff', '#1b6fc8', '#0e438c'), line, .026);
  cPath(g, 'M-.11 .10Q-.02 .13 .08 .08M-.13 .19Q-.05 .21 .03 .17', null, 'rgba(220,245,255,.8)', .018);
  cPath(g, 'M.33 -.285C.46 -.30 .49 -.19 .43 -.10C.41 -.16 .38 -.18 .335 -.18Z', '#ff9d2a', '#6e3000', .022); cDot(g, .225, -.275, .042, '#10131f'); cDot(g, .212, -.29, .015, '#ffffff'); cDot(g, .25, -.16, .032, '#7a5cf0');
  cPath(g, 'M.05 .34V.42M.14 .33V.42', null, '#ff9d2a', .034);
}, -.02, 0);
PTP[3] = inCell(g => {                   // two goldfish
  const one = () => {
  const line = '#8a2c00', o = ['#ffd58a', '#ff8a24', '#d64a06'];
  cPath(g, 'M.17 .0C.30 -.10 .36 -.28 .49 -.30C.45 -.14 .43 -.06 .40 .0C.43 .08 .46 .18 .48 .32C.35 .28 .28 .14 .17 .04Z', cGrad(g, .2, -.2, .5, .2, '#ffc46a', '#f26a12'), line, .028);
  cPath(g, 'M-.20 -.17C-.12 -.36 .06 -.37 .15 -.33C.12 -.25 .13 -.20 .15 -.13Z', '#ffb04a', line, .026); cPath(g, 'M-.10 .20C-.08 .32 .02 .36 .10 .36C.08 .28 .08 .22 .10 .16Z', '#ffb04a', line, .026);
  cPath(g, 'M-.47 .02C-.42 -.16 -.24 -.245 -.06 -.235C.10 -.225 .20 -.12 .26 .01C.20 .15 .08 .245 -.08 .25C-.26 .255 -.42 .18 -.47 .02Z', cGrad(g, -.2, -.25, 0, .25, ...o), line, .03);
  cPath(g, 'M-.20 -.215Q-.10 0 -.20 .225', null, 'rgba(138,44,0,.6)', .022);
  for (const [x, y] of [[-.04, -.10], [-.04, .04], [-.04, .16], [.06, -.04], [.06, .10], [.15, .02]]) cPath(g, `M${x - .015} ${y - .045}Q${x + .04} ${y} ${x - .015} ${y + .045}`, null, 'rgba(255,240,205,.85)', .02);
  cDot(g, -.305, -.045, .065, '#ffffff', line, .02); cDot(g, -.315, -.04, .032, '#1a1008'); cPath(g, 'M-.445 .075Q-.39 .115 -.35 .085', null, line, .022);
  for (const [x, y, r] of [[-.40, -.29, .035], [-.33, -.39, .025]]) cDot(g, x, y, r, 'rgba(200,240,255,.35)', '#c8f0ff', .016);
  };
  g.save(); g.translate(.125, -.215); g.scale(-.60, .60); one(); g.restore();
  g.save(); g.translate(-.105, .215); g.scale(.68, .68); one(); g.restore();
}, 0, 0);
PTP[4] = inCell(g => {                   // green snake, coiled
  const line = '#0c4a14', co = ['#c2f56a', '#4cc234', '#1c7a24'];
  const loop = (y, w, h) => { const o = new Path2D(); o.ellipse(.03, y, w, h, 0, 0, 7); g.strokeStyle = line; g.lineWidth = .175; g.stroke(o); g.strokeStyle = cGrad(g, 0, y - h - .07, 0, y + h + .07, ...co); g.lineWidth = .118; g.stroke(o);
    for (let i = 0; i < 7; i++) { const a = .15 + i * .47; softOval(g, .03 + Math.cos(a) * w, y + Math.sin(a) * h, .036, .022, 0, '#ffe45a'); } };
  cPath(g, 'M.36 .30C.46 .32 .47 .22 .43 .13', null, line, .10); cPath(g, 'M.36 .30C.46 .32 .47 .22 .43 .13', null, '#4cc234', .052);
  loop(.295, .33, .095); loop(.165, .25, .075);
  const n = 'M.03 .13C.26 .10 .27 -.06 .10 -.10C-.02 -.13 -.10 -.17 -.10 -.26'; g.lineCap = 'round'; cPath(g, n, null, line, .185); cPath(g, n, null, '#4cc234', .125); cPath(g, 'M.10 .10C.22 .06 .21 -.04 .08 -.075C-.02 -.10 -.06 -.15 -.07 -.22', null, '#c2f56a', .034);
  cPath(g, 'M-.33 -.255L-.43 -.235M-.43 -.235L-.49 -.275M-.43 -.235L-.485 -.19', null, '#e8264a', .028);
  cPath(g, 'M-.36 -.25C-.36 -.33 -.28 -.35 -.22 -.40C-.12 -.47 .06 -.44 .08 -.31C.10 -.18 -.04 -.12 -.16 -.13C-.26 -.14 -.36 -.17 -.36 -.25Z', cGrad(g, 0, -.44, 0, -.12, ...co), line, .034);
  cDot(g, -.10, -.325, .062, '#fff6b0', line, .02); g.beginPath(); g.ellipse(-.105, -.325, .018, .044, 0, 0, 7); g.fillStyle = '#10200c'; g.fill(); cDot(g, -.12, -.345, .013, '#fff'); cDot(g, -.31, -.265, .012, line); cPath(g, 'M-.33 -.21Q-.22 -.17 -.10 -.20', null, line, .02);
}, 0.02, 0.02);
PTP[5] = inCell(g => {                   // rhinoceros beetle, red
  const line = '#4a0410', leg = d => { cPath(g, d, null, line, .078); cPath(g, d, null, '#c43a4a', .034); };
  g.lineCap = 'round'; for (const k of [-1, 1]) { g.save(); g.scale(k, 1); leg('M.22 -.05L.38 -.13L.42 -.24'); leg('M.26 .10L.42 .10L.48 .20'); leg('M.23 .25L.36 .33L.37 .45'); g.restore(); }
  cPath(g, 'M-.045 -.27C-.05 -.38 -.02 -.41 -.10 -.485C-.02 -.48 .02 -.45 .035 -.41C.05 -.45 .09 -.47 .15 -.465C.09 -.41 .055 -.37 .05 -.27Z', cGrad(g, -.1, -.4, .1, -.3, '#8a4a58', '#3c0e1a'), line, .03);
  cPath(g, 'M-.115 -.22C-.11 -.32 .11 -.32 .115 -.22L.10 -.17H-.10Z', '#6a1c2a', line, .03);
  cPath(g, 'M-.24 -.06C-.26 -.19 -.12 -.23 0 -.23C.12 -.23 .26 -.19 .24 -.06Z', cGrad(g, -.2, -.2, .2, -.05, '#ff8a8a', '#d81f36', '#8a0a1e'), line, .032);
  cPath(g, 'M0 -.07C.20 -.10 .315 -.02 .305 .15C.295 .33 .15 .45 0 .45C-.15 .45 -.295 .33 -.305 .15C-.315 -.02 -.20 -.10 0 -.07Z', cGrad(g, -.3, -.1, .3, .4, '#ff8f8f', '#ee2a40', '#96081f'), line, .034);
  cPath(g, 'M0 -.06V.44', null, line, .03); for (const k of [-1, 1]) cPath(g, `M${k * .09} .0C${k * .15} .12 ${k * .14} .26 ${k * .08} .36M${k * .18} .01C${k * .235} .12 ${k * .22} .24 ${k * .16} .33`, null, 'rgba(74,4,16,.45)', .018);
  cPath(g, 'M-.245 .06C-.23 -.0 -.19 -.03 -.14 -.035', null, 'rgba(255,255,255,.9)', .036); cPath(g, 'M-.15 -.15Q-.10 -.18 -.04 -.185', null, 'rgba(255,255,255,.8)', .026);
}, 0, 0.01);

/* ---------- 4th of July ---------- */
const JLP = SYMBOLSETS.july.paint;
const star5 = (g, x, y, r, fill, line, w) => { let p = ''; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = r * (i % 2 ? .42 : 1); p += (i ? 'L' : 'M') + (x + Math.cos(a) * q).toFixed(3) + ' ' + (y + Math.sin(a) * q).toFixed(3); } cPath(g, p + 'Z', fill, line, w); };
JLP[0] = inCell(g => {                   // rocket
  g.rotate(.52); const line = '#5a0812';
  cPath(g, 'M.0 .16V.48', null, '#3d1f08', .055); cPath(g, 'M.0 .16V.48', null, '#dca868', .026);
  for (const [x, y, c] of [[-.09, .30, '#ffe45a'], [.09, .32, '#ff9d2a'], [-.05, .41, '#ff9d2a'], [.055, .43, '#ffe45a']]) star5(g, x, y, .055, c, '#7a3000', .012);
  cPath(g, 'M-.13 -.20H.13V.22H-.13Z', '#ffffff', line, .03);
  g.save(); g.clip(new Path2D('M-.13 -.20H.13V.22H-.13Z')); for (let i = 0; i < 5; i++) cPath(g, `M-.2 ${-.13 + i * .13}L.2 ${-.23 + i * .13}`, null, '#e02a3a', .058); cPath(g, 'M-.115 -.2V.22', null, 'rgba(255,255,255,.5)', .03); g.restore(); cPath(g, 'M-.13 -.20H.13V.22H-.13Z', null, line, .03);
  cPath(g, 'M-.19 -.19H.19L0 -.49Z', cGrad(g, -.15, -.3, .15, -.2, '#7fb0ff', '#2f5fd8', '#163a96'), '#0c1f55', .03); star5(g, 0, -.275, .06, '#ffffff');
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1); cPath(g, 'M.13 .07L.25 .24V.31L.13 .22Z', '#2f5fd8', '#0c1f55', .024); g.restore(); }
}, 0.050, 0.000);
JLP[1] = inCell(g => {                   // top hat
  const line = '#1a1f45', d = 'M-.27 .22L-.31 -.41Q0 -.47 .31 -.41L.27 .22Z';
  cPath(g, d, '#ffffff', line, .03); g.save(); g.clip(new Path2D(d)); for (let i = -2; i < 3; i++) cPath(g, `M${i * .15 - .037} -.5H${i * .15 + .037}L${i * .132 + .032} .3H${i * .132 - .032}Z`, '#e02a3a'); cPath(g, 'M.15 -.5H.4V.3H.12Z', 'rgba(20,20,60,.16)'); g.restore(); cPath(g, d, null, line, .03);
  cPath(g, 'M-.48 .22Q-.49 .155 -.41 .165Q-.25 .24 0 .24Q.25 .24 .41 .165Q.49 .155 .48 .22Q.43 .40 0 .40Q-.43 .40 -.48 .22Z', cGrad(g, 0, .16, 0, .4, '#5f8ff0', '#2650c0', '#14307c'), line, .03);
  cPath(g, 'M-.282 .03Q0 .10 .282 .03L.272 .20Q0 .265 -.272 .20Z', '#2650c0', line, .022); for (const [x, y] of [[-.19, .125], [-.065, .15], [.065, .15], [.19, .125]]) star5(g, x, y, .05, '#ffffff');
  cPath(g, 'M-.24 -.34L-.225 -.04', null, 'rgba(255,255,255,.8)', .03);
}, 0, .02);
JLP[2] = inCell(g => {                   // ice pop
  g.rotate(-.30); const line = '#3a1240', d = 'M-.20 .24V-.24C-.20 -.40 -.10 -.47 0 -.47C.10 -.47 .20 -.40 .20 -.24V.24Q.20 .275 .165 .275H-.165Q-.20 .275 -.20 .24Z';
  cPath(g, 'M-.05 .26H.05V.44Q.05 .485 0 .485Q-.05 .485 -.05 .44Z', '#f0c98a', '#5a3510', .026);
  cPath(g, d, '#ffffff', line, .03); g.save(); g.clip(new Path2D(d)); g.fillStyle = cGrad(g, -.2, 0, .2, 0, '#ff8a92', '#e02a3a', '#a81426'); g.fillRect(-.3, -.5, .6, .275); g.fillStyle = cGrad(g, -.2, 0, .2, 0, '#ffffff', '#f1f4fb', '#c6cfe2'); g.fillRect(-.3, -.225, .6, .235); g.fillStyle = cGrad(g, -.2, 0, .2, 0, '#8ab8ff', '#2f66dc', '#1a3f9c'); g.fillRect(-.3, .01, .6, .3);
  for (const x of [-.067, .067]) cPath(g, `M${x} -.36V.24`, null, 'rgba(30,10,60,.28)', .03); g.restore(); cPath(g, d, null, line, .03);
  cPath(g, 'M-.135 -.27V.10', null, 'rgba(255,255,255,.85)', .036);
});
JLP[3] = inCell(g => {                   // hot dog
  g.rotate(-.42); const line = '#5a2c06', bun = ['#ffe2a6', '#e9a94f', '#a8641c'];
  cPath(g, 'M-.40 -.17H.40Q.47 -.17 .47 -.09V.02H-.47V-.09Q-.47 -.17 -.40 -.17Z', cGrad(g, 0, -.2, 0, .02, ...bun), line, .03);
  cPath(g, 'M-.42 -.085H.42Q.50 -.085 .50 .0Q.50 .085 .42 .085H-.42Q-.50 .085 -.50 .0Q-.50 -.085 -.42 -.085Z', cGrad(g, 0, -.09, 0, .09, '#ff9a78', '#d4472a', '#8e2410'), '#4e1206', .028);
  cPath(g, 'M-.36 -.005Q-.30 -.075 -.24 -.005T-.12 -.005T0 -.005T.12 -.005T.24 -.005T.36 -.005', null, '#7a4a00', .064); cPath(g, 'M-.36 -.005Q-.30 -.075 -.24 -.005T-.12 -.005T0 -.005T.12 -.005T.24 -.005T.36 -.005', null, '#ffd93d', .038);
  cPath(g, 'M-.47 .055H.47V.12Q.47 .235 .35 .235H-.35Q-.47 .235 -.47 .12Z', cGrad(g, 0, .05, 0, .24, ...bun), line, .03); cPath(g, 'M-.36 .105H.12', null, 'rgba(255,250,230,.8)', .03);
}, 0.000, -0.020);
JLP[4] = inCell(g => {                   // drum
  const line = '#0c1f55', gold = '#f5c342';
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1); cPath(g, 'M-.02 -.17L.36 -.45', null, '#3d1f08', .07); cPath(g, 'M-.02 -.17L.36 -.45', null, '#e8b878', .036); cDot(g, .38, -.455, .045, '#f7d9a8', '#3d1f08', .02); g.restore(); }
  const d = 'M-.40 -.12V.30C-.40 .40 -.20 .46 0 .46C.20 .46 .40 .40 .40 .30V-.12Z';
  cPath(g, d, cGrad(g, -.4, 0, .4, 0, '#7fb0ff', '#2f5fd8', '#163a96'), line, .03);
  star5(g, 0, .19, .155, '#ffffff', line, .03); for (const k of [-1, 1]) star5(g, k * .27, .135, .062, '#ffffff', line, .016);
  cPath(g, 'M-.40 .27C-.40 .37 -.20 .43 0 .43C.20 .43 .40 .37 .40 .27V.33C.40 .43 .20 .49 0 .49C-.20 .49 -.40 .43 -.40 .33Z', gold, '#5f3a00', .022);
  g.beginPath(); g.ellipse(0, -.10, .40, .135, 0, 0, 7); g.fillStyle = gold; g.fill(); g.strokeStyle = '#5f3a00'; g.lineWidth = .026; g.stroke(); g.beginPath(); g.ellipse(0, -.115, .335, .10, 0, 0, 7); g.fillStyle = cGrad(g, -.3, -.2, .3, 0, '#ffffff', '#e6e9f2'); g.fill(); g.strokeStyle = '#5f3a00'; g.lineWidth = .018; g.stroke();
  for (const k of [-1, 1]) cPath(g, `M${k * .05} -.14L${k * .17} -.225`, null, '#e8b878', .036);
}, 0, -.01);
JLP[5] = inCell(g => {                   // watermelon
  g.rotate(-.16);
  cPath(g, 'M-.48 -.17H.48C.48 .12 .28 .34 0 .34C-.28 .34 -.48 .12 -.48 -.17Z', cGrad(g, 0, -.1, 0, .34, '#5fcf5a', '#1f8038'), '#0c3d1a', .03);
  for (const [x, y, a] of [[-.36, .06, .8], [-.21, .22, .4], [0, .285, 0], [.21, .22, -.4], [.36, .06, -.8]]) { g.save(); g.translate(x, y); g.rotate(a); cPath(g, 'M0 -.035V.04', null, '#0f5a26', .034); g.restore(); }
  cPath(g, 'M-.41 -.17H.41C.40 .08 .23 .265 0 .265C-.23 .265 -.40 .08 -.41 -.17Z', '#f1ffd9'); cPath(g, 'M-.375 -.17H.375C.36 .06 .21 .225 0 .225C-.21 .225 -.36 .06 -.375 -.17Z', cGrad(g, -.2, -.17, .2, .2, '#ff8a96', '#f2384f', '#c41a36'));
  cPath(g, 'M-.48 -.17H.48', null, '#7a0f22', .024);
  for (const [x, y, a] of [[-.24, -.08, .3], [-.08, -.06, 0], [.09, -.075, -.1], [.25, -.08, -.3], [-.15, .06, .2], [.02, .08, 0], [.17, .05, -.2], [.0, .175, 0]]) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, .018, .032, 0, 0, 7); g.fillStyle = '#2a0a10'; g.fill(); g.restore(); }
}, 0.025, -0.048);

/* ---------- Thanksgiving ---------- */
const THP = SYMBOLSETS.thanks.paint;
THP[0] = inCell(g => {                   // roast turkey
  const line = '#4e1f04', c = ['#ffd08a', '#d9822e', '#8c430f'];
  g.beginPath(); g.ellipse(0, .285, .485, .125, 0, 0, 7); g.fillStyle = cGrad(g, -.4, .2, .4, .4, '#ffffff', '#dfe6ee', '#9fadbd'); g.fill(); g.strokeStyle = '#33404d'; g.lineWidth = .028; g.stroke();
  for (const [x, y] of [[-.40, .245], [-.30, .315], [.40, .245], [.30, .315], [-.12, .345], [.12, .345]]) cDot(g, x, y, .062, '#63c25a', '#12451f', .02);
  for (const [x, y] of [[-.345, .27], [.345, .27], [0, .345]]) cDot(g, x, y, .042, '#e8283f', '#5a0616', .016);
  cPath(g, 'M-.36 .20C-.42 -.08 -.22 -.28 .0 -.28C.22 -.28 .42 -.08 .36 .20C.28 .33 -.28 .33 -.36 .20Z', cBall(g, 0, 0, .42, ...c), line, .03);
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1);
    cPath(g, 'M.30 -.16L.37 -.36', null, line, .10); cPath(g, 'M.30 -.16L.37 -.36', null, '#fff3dc', .05); cDot(g, .345, -.385, .045, '#fff3dc', line, .022); cDot(g, .41, -.37, .045, '#fff3dc', line, .022);
    cPath(g, 'M.11 .19C.03 .04 .15 -.13 .29 -.20C.37 -.21 .40 -.15 .38 -.08C.38 .08 .27 .25 .11 .19Z', cGrad(g, .1, -.2, .35, .2, ...c), line, .028); cPath(g, 'M.16 .06Q.18 -.05 .27 -.12', null, 'rgba(255,240,205,.75)', .026); g.restore(); }
  cPath(g, 'M-.07 -.20Q0 -.235 .07 -.20', null, 'rgba(255,240,205,.8)', .03);
}, 0, .02);
THP[1] = inCell(g => {                   // pumpkin
  const line = '#7a2c00', o = ['#ffc06a', '#f5821e', '#bd4c06'];
  cPath(g, 'M-.03 -.24C-.04 -.34 .01 -.42 .09 -.46L.155 -.40C.10 -.36 .08 -.31 .09 -.23Z', cGrad(g, -.05, -.4, .1, -.25, '#8fce6a', '#3a7a32'), '#173d16', .026);
  for (const [x, w] of [[-.27, .21], [.27, .21], [-.145, .20], [.145, .20], [0, .16]]) { g.beginPath(); g.ellipse(x, .09, w, .335 - Math.abs(x) * .22, 0, 0, 7); g.fillStyle = cGrad(g, x - w, -.2, x + w, .3, ...o); g.fill(); g.strokeStyle = line; g.lineWidth = .028; g.stroke(); }
  cPath(g, 'M.07 -.26C.16 -.38 .30 -.38 .36 -.28C.28 -.20 .16 -.19 .07 -.26Z', '#63b554', '#173d16', .024); cPath(g, 'M-.06 -.245C-.16 -.34 -.24 -.24 -.19 -.20C-.15 -.18 -.14 -.24 -.18 -.25', null, '#3a7a32', .024);
  // a vine across the front, to break up all that orange
  const lf = (x, y, r, s) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); cPath(g, 'M0 .02C-.05 -.04 -.16 -.02 -.17 -.10C-.12 -.10 -.13 -.17 -.10 -.20C-.06 -.17 -.04 -.24 0 -.29C.04 -.24 .06 -.17 .10 -.20C.13 -.17 .12 -.10 .17 -.10C.16 -.02 .05 -.04 0 .02Z', cGrad(g, 0, -.28, 0, .02, '#a6e070', '#4fae40', '#236e2a'), '#123c12', .03); cPath(g, 'M0 0V-.20M0 -.07L-.08 -.11M0 -.07L.08 -.11', null, 'rgba(235,255,205,.75)', .016); g.restore(); };
  cPath(g, 'M.05 -.24C-.14 -.20 -.38 -.10 -.36 .08C-.34 .20 -.20 .16 -.13 .24C-.05 .34 .10 .30 .24 .36', null, '#123c12', .062); cPath(g, 'M.05 -.24C-.14 -.20 -.38 -.10 -.36 .08C-.34 .20 -.20 .16 -.13 .24C-.05 .34 .10 .30 .24 .36', null, '#5cb84a', .032);
  lf(-.30, .02, -.55, .92); lf(-.10, .28, .35, .95); lf(.24, .37, .9, .85); cPath(g, 'M-.36 .10C-.46 .16 -.44 .26 -.37 .24C-.33 .22 -.36 .17 -.39 .19', null, '#2f8436', .022);
  cPath(g, 'M-.36 -.02Q-.33 -.12 -.27 -.15M-.06 -.10Q-.045 -.16 -.01 -.18', null, 'rgba(255,250,225,.8)', .034);
});
THP[2] = inCell(g => {                   // pumpkin pie
  const line = '#5a2c06';
  cPath(g, 'M-.46 .02L.42 -.10V.17L-.46 .18Z', cGrad(g, 0, -.05, 0, .18, '#e8872c', '#b3540f'), line, .028);
  cPath(g, 'M-.46 .155L.42 .13V.24Q.42 .27 .39 .27L-.43 .25Q-.46 .25 -.46 .22Z', cGrad(g, 0, .13, 0, .27, '#ffdf9c', '#c98a3c'), line, .026);
  cPath(g, 'M-.46 .02L.10 -.34C.27 -.33 .40 -.23 .42 -.10Z', cGrad(g, -.2, -.3, .2, 0, '#ffb35c', '#ee8a2c', '#c9641a'), line, .028);
  for (let i = 0; i < 6; i++) { const t = i / 5, x = .10 + .33 * Math.sin(t * 1.5), y = -.345 + .25 * (1 - Math.cos(t * 1.5)); cDot(g, x, y, .062, cBall(g, x, y, .062, '#fff0c4', '#efb75e', '#b4762a'), line, .022); }
  cPath(g, 'M-.14 -.05C-.20 -.13 -.12 -.18 -.07 -.17C-.10 -.26 -.01 -.31 .06 -.36C.06 -.28 .15 -.25 .13 -.17C.20 -.15 .20 -.06 .13 -.03C.05 .0 -.08 .0 -.14 -.05Z', cGrad(g, 0, -.35, 0, 0, '#ffffff', '#fff7ea', '#dcd3dc'), '#6d6078', .024); cPath(g, 'M-.05 -.13Q.02 -.09 .09 -.13', null, 'rgba(109,96,120,.5)', .018);
}, -0.008, 0.070);
THP[3] = inCell(g => {                   // wishbone
  const p = new Path2D('M-.29 .42C-.36 .10 -.20 -.12 0 -.21C.20 -.12 .36 .10 .29 .42'); g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = '#6b5234'; g.lineWidth = .165; g.stroke(p); cDot(g, 0, -.31, .135, '#6b5234'); g.strokeStyle = cGrad(g, -.3, -.3, .3, .4, '#ffffff', '#f8ecd2', '#d9c095'); g.lineWidth = .105; g.stroke(p); cDot(g, 0, -.31, .105, cBall(g, 0, -.31, .105, '#ffffff', '#fbf0d8', '#dcc59c'));
  g.lineWidth = .105; g.strokeStyle = '#fbf0d8'; g.stroke(new Path2D('M0 -.26V-.21')); cPath(g, 'M-.31 .30C-.33 .10 -.22 -.06 -.10 -.125M-.04 -.355Q-.02 -.375 .01 -.375', null, '#ffffff', .028); cPath(g, 'M.30 .36C.33 .16 .24 -.02 .10 -.11', null, 'rgba(160,128,84,.4)', .024);
}, 0.000, -0.024);
THP[4] = inCell(g => {                   // cranberry sauce, still the shape of the can
  const line = '#4e0416', oval = (x, y, a, b, f, l, w) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); if (f) { g.fillStyle = f; g.fill(); } if (l) { g.strokeStyle = l; g.lineWidth = w; g.stroke(); } };
  oval(0, .33, .475, .125, cGrad(g, -.4, .2, .4, .45, '#ffffff', '#e2ebf4', '#a3b4c8'), '#33475e', .03); oval(0, .315, .36, .078, null, '#6f9bd0', .022);
  g.save(); g.translate(.0, .05); g.scale(1, .82); g.rotate(-.05);
  const b = 'M-.27 -.22H.20V.32H-.27C-.36 .32 -.41 .20 -.41 .05S-.36 -.22 -.27 -.22Z';
  cPath(g, b, cGrad(g, 0, -.24, 0, .32, '#ff7088', '#d4143c', '#7c0422'), line, .034);
  for (const x of [-.26, -.15, -.04, .07]) { cPath(g, `M${x} -.21C${x - .09} -.10 ${x - .09} .20 ${x} .31`, null, 'rgba(78,4,22,.75)', .03); cPath(g, `M${x + .03} -.20C${x - .06} -.10 ${x - .06} .20 ${x + .03} .31`, null, 'rgba(255,170,185,.55)', .016); }
  oval(.20, .05, .165, .27, cGrad(g, .05, -.2, .35, .3, '#ff8fa2', '#e42a4e', '#a00c30'), line, .034); oval(.20, .05, .105, .185, null, 'rgba(255,205,212,.7)', .018);
  cPath(g, 'M-.29 -.145H.08', null, 'rgba(255,255,255,.7)', .032); g.restore();
}, 0, -0.03);
THP[5] = inCell(g => {                   // a good china plate, empty
  g.scale(.92, .92);
  const blue = '#2a66c4', line = '#1c3a66';
  cDot(g, 0, 0, .445, cGrad(g, -.35, -.35, .35, .4, '#ffffff', '#eef4fb', '#b9c9dd'), line, .034);
  cDot(g, 0, 0, .40, null, blue, .020); cDot(g, 0, 0, .265, cGrad(g, .2, .25, -.2, -.25, '#ffffff', '#dfe8f3'), '#9db2cc', .022);
  for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * Math.PI / 4); g.translate(0, -.332); for (let k = 0; k < 5; k++) { const a = k * 1.257 - 1.57; cDot(g, Math.cos(a) * .031, Math.sin(a) * .031, .0205, blue); } cDot(g, 0, 0, .017, '#ffcf3a'); g.restore(); g.save(); g.rotate((i + .5) * Math.PI / 4); g.translate(0, -.332); for (const k of [-1, 1]) softOval(g, k * .028, 0, .034, .014, k * .6, '#4fa860'); g.restore(); }
  for (let i = 0; i < 5; i++) { const a = i * 1.257 - 1.57; g.save(); g.rotate(a + 1.57); softOval(g, 0, -.072, .040, .058, 0, blue); softOval(g, 0, -.066, .017, .030, 0, '#86b4f0'); g.restore(); } cDot(g, 0, 0, .04, '#ffcf3a', '#a86a04', .012);
  g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = .03; g.beginPath(); g.arc(0, 0, .425, 3.5, 4.5); g.stroke();
}, 0, 0);

/* ---------- Yard Work ---------- */
const YP = SYMBOLSETS.yard.paint;
YP[0] = inCell(g => {                    // lawn mower
  const line = '#6e2a00';
  cPath(g, 'M.08 .08L.40 -.42H.48', null, '#1c232b', .085); cPath(g, 'M.08 .08L.40 -.42H.48', null, '#c9d3dc', .042); cPath(g, 'M.41 -.42H.48', null, '#e02a3a', .055);
  cPath(g, 'M-.44 .27C-.45 .10 -.36 .03 -.22 .03H.20C.32 .03 .38 .12 .38 .27Z', cGrad(g, 0, .0, 0, .28, '#ffc06a', '#f5821e', '#bd4c06'), line, .03); cPath(g, 'M-.36 .16C-.34 .11 -.29 .09 -.22 .09H.02', null, 'rgba(255,245,215,.8)', .03);
  cPath(g, 'M-.19 .04V-.09Q-.19 -.14 -.14 -.14H.06Q.11 -.14 .11 -.09V.04Z', cGrad(g, -.2, 0, .1, 0, '#7d8996', '#3a444e'), '#151b21', .028); cPath(g, 'M-.12 -.085H.04M-.12 -.035H.04', null, '#c9d3dc', .022); cPath(g, 'M-.10 -.17H.02', null, '#e02a3a', .055);
  for (const x of [-.29, .25]) { cDot(g, x, .30, .135, '#2a323a', '#0d1115', .026); cDot(g, x, .30, .066, '#e8eef3', '#0d1115', .018); }
  for (const x of [-.12, -.03, .06]) cPath(g, `M${x} .43L${x + .02} .32L${x + .05} .43Z`, '#6fd05a', '#12451f', .014);
}, -0.027, 0.010);
YP[1] = inCell(g => {                    // watering can
  const line = '#083a6b', b = ['#a8dcff', '#3f97ea', '#1a58b0'];
  cPath(g, 'M.08 -.13C.10 -.42 .46 -.36 .44 -.10C.43 .06 .36 .15 .28 .20', null, line, .11); cPath(g, 'M.08 -.13C.10 -.42 .46 -.36 .44 -.10C.43 .06 .36 .15 .28 .20', null, '#6cb6f5', .058);
  cPath(g, 'M-.12 .24L-.36 -.13L-.29 -.17L-.10 .04Z', cGrad(g, -.3, -.1, -.1, .2, ...b), line, .028); g.save(); g.translate(-.345, -.18); g.rotate(-.56); cPath(g, 'M-.115 -.055H.115L.05 .06H-.05Z', '#cfe6fa', line, .024); for (const x of [-.06, 0, .06]) cDot(g, x, -.025, .013, line); g.restore();
  for (const [x, y] of [[-.44, -.02], [-.47, .11], [-.40, .20]]) cPath(g, `M${x} ${y - .05}Q${x + .035} ${y + .01} ${x} ${y + .025}Q${x - .035} ${y + .01} ${x} ${y - .05}Z`, '#bff0ff', '#1a78b8', .012);
  cPath(g, 'M-.16 -.10H.27L.32 .36Q.32 .42 .26 .42H-.15Q-.21 .42 -.21 .36Z', cGrad(g, -.2, 0, .3, 0, ...b), line, .03);
  g.beginPath(); g.ellipse(.055, -.10, .215, .06, 0, 0, 7); g.fillStyle = '#1a4f96'; g.fill(); g.strokeStyle = line; g.lineWidth = .026; g.stroke(); cPath(g, 'M-.19 .15Q.05 .20 .295 .15', null, '#ffe45a', .036); cPath(g, 'M-.115 .0L-.14 .10M-.145 .23L-.15 .33', null, 'rgba(255,255,255,.75)', .034);
}, 0.000, -0.026);
YP[2] = inCell(g => {                    // wheelbarrow
  const line = '#2e0f56';
  cPath(g, 'M.48 -.13L-.22 .24M.18 .06L.22 .40', null, '#3d1f08', .08); cPath(g, 'M.48 -.13L-.22 .24M.18 .06L.22 .40', null, '#c98a48', .04); cPath(g, 'M.40 -.09L.48 -.13', null, '#e02a3a', .055);
  cPath(g, 'M-.24 -.15C-.20 -.34 -.04 -.37 .04 -.30C.14 -.36 .28 -.27 .28 -.14Z', cGrad(g, 0, -.35, 0, -.1, '#a5713c', '#5e3614'), '#331a06', .026);
  cPath(g, 'M-.45 -.17H.35L.20 .13Q.19 .16 .15 .16H-.18Q-.22 .16 -.24 .13Z', cGrad(g, -.3, -.15, .2, .15, '#cfa4ff', '#8c4ce0', '#4f2294'), line, .03); cPath(g, 'M-.47 -.17H.37', null, line, .065); cPath(g, 'M-.46 -.17H.36', null, '#e6d0ff', .028); cPath(g, 'M-.33 -.10L-.22 .07', null, 'rgba(250,240,255,.75)', .03);
  cDot(g, -.27, .29, .155, '#2a323a', '#0d1115', .026); cDot(g, -.27, .29, .085, '#ffd93d', '#0d1115', .018); cDot(g, -.27, .29, .025, '#2a323a');
}, 0, 0.0);
YP[3] = inCell(g => {                    // shovel
  g.rotate(.62); const wood = cGrad(g, -.05, 0, .05, 0, '#f3c78c', '#b87a3a'), st = cGrad(g, -.17, 0, .17, 0, '#ffffff', '#c3ced9', '#7a8a9a');
  cPath(g, 'M-.11 -.45H.11M-.105 -.45L-.03 -.33M.105 -.45L.03 -.33', null, '#4a2408', .10); cPath(g, 'M-.105 -.45L-.03 -.33M.105 -.45L.03 -.33', null, '#e02a3a', .05); cPath(g, 'M-.11 -.45H.11', null, '#ff6f7c', .055);
  cPath(g, 'M-.045 -.34H.045V.08H-.045Z', wood, '#4a2408', .028);
  cPath(g, 'M-.17 .10Q-.17 .07 -.14 .07H-.07V-.02H.07V.07H.14Q.17 .07 .17 .10V.28C.17 .39 .07 .46 0 .49C-.07 .46 -.17 .39 -.17 .28Z', st, '#26323e', .03); cPath(g, 'M0 .06V.36', null, 'rgba(60,76,92,.55)', .024); cPath(g, 'M-.115 .13V.28', null, '#ffffff', .03);
  cPath(g, 'M-.155 .33C-.10 .37 -.05 .31 0 .36C.05 .31 .10 .37 .155 .33C.12 .41 .05 .46 0 .49C-.05 .46 -.12 .41 -.155 .33Z', '#6e4218');
}, -0.020, 0.027);
YP[4] = inCell(g => {                    // sunflower
  const line = '#7a4a00';
  cPath(g, 'M0 .10V.48', null, '#10401f', .085); cPath(g, 'M0 .10V.48', null, '#5cc266', .045); for (const k of [-1, 1]) { g.save(); g.scale(k, 1); cPath(g, 'M.0 .45C.05 .30 .19 .27 .33 .30C.29 .42 .14 .50 0 .45Z', cGrad(g, 0, .3, .3, .45, '#9bea86', '#3a9c4c'), '#10401f', .024); g.restore(); }
  for (const [n, r, t, c] of [[12, .345, 0, '#f0a01c'], [12, .325, .26, '#ffd93d']]) for (let i = 0; i < n; i++) { g.save(); g.translate(0, -.12); g.rotate(t + i * Math.PI * 2 / n); cPath(g, `M-.058 -.13C-.08 -.24 -.03 ${-r + .02} 0 ${-r - .015}C.03 ${-r + .02} .08 -.24 .058 -.13Z`, c, line, .02); g.restore(); }
  cDot(g, 0, -.12, .165, cBall(g, 0, -.12, .165, '#a8642c', '#6e3a12', '#3d1c06'), '#2b1204', .026); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .034 * Math.sqrt(i); cDot(g, Math.cos(a) * r, -.12 + Math.sin(a) * r, .012, '#f0b860'); }
});
YP[5] = inCell(g => {                    // gnome
  const line = '#3a1a2a';
  cPath(g, 'M-.27 .44C-.30 .22 -.18 .08 0 .08C.18 .08 .30 .22 .27 .44Z', cGrad(g, -.2, .1, .2, .44, '#6ee0d2', '#1f9c94', '#0f6468'), '#06363a', .03);
  for (const k of [-1, 1]) { g.beginPath(); g.ellipse(k * .13, .445, .115, .045, 0, 0, 7); g.fillStyle = '#6e3a12'; g.fill(); g.strokeStyle = '#2b1204'; g.lineWidth = .022; g.stroke(); }
  cPath(g, 'M-.24 -.06C-.26 .12 -.12 .32 0 .40C.12 .32 .26 .12 .24 -.06Z', cGrad(g, -.2, 0, .2, .3, '#ffffff', '#f1f3f8', '#c2c9d8'), '#5b6478', .026); cPath(g, 'M-.10 .12Q-.07 .22 -.02 .29M.10 .12Q.07 .22 .02 .29', null, 'rgba(91,100,120,.4)', .018);
  cPath(g, 'M-.17 -.10H.17V-.01Q.10 .05 0 .05Q-.10 .05 -.17 -.01Z', '#ffd2ad'); for (const k of [-1, 1]) { cDot(g, k * .085, -.055, .022, line); cDot(g, k * .135, -.005, .032, 'rgba(255,110,110,.5)'); }
  cPath(g, 'M0 .05C-.05 .02 -.16 .03 -.17 .10C-.10 .12 -.04 .11 0 .075C.04 .11 .10 .12 .17 .10C.16 .03 .05 .02 0 .05Z', '#ffffff', '#5b6478', .018); cDot(g, 0, .0, .055, cBall(g, 0, 0, .055, '#ffd2bd', '#f29a86', '#c85f52'), '#7a2c28', .018);
  cPath(g, 'M-.275 -.09C-.20 -.24 -.12 -.38 .03 -.485C.10 -.36 .20 -.24 .275 -.09Q0 -.16 -.275 -.09Z', cGrad(g, -.2, -.4, .2, -.1, '#ff8a92', '#e02a3a', '#9c1024'), '#5a0616', .03); cPath(g, 'M-.14 -.20Q-.08 -.31 0 -.39', null, 'rgba(255,255,255,.75)', .03);
});

/* ---------- Halloween ---------- */
const HWP = SYMBOLSETS.hween.paint;
HWP[0] = inCell(g => {                   // jack-o'-lantern
  const line = '#7a2c00', o = ['#ffc06a', '#f5821e', '#bd4c06'];
  cPath(g, 'M-.05 -.25C-.05 -.35 -.09 -.41 -.15 -.45L-.05 -.48C.02 -.42 .06 -.34 .07 -.25Z', cGrad(g, -.1, -.45, .06, -.25, '#8fce6a', '#3a7a32'), '#173d16', .026);
  for (const [x, w] of [[-.27, .21], [.27, .21], [-.145, .20], [.145, .20], [0, .16]]) { g.beginPath(); g.ellipse(x, .09, w, .345 - Math.abs(x) * .22, 0, 0, 7); g.fillStyle = cGrad(g, x - w, -.2, x + w, .3, ...o); g.fill(); g.strokeStyle = line; g.lineWidth = .026; g.stroke(); }
  const glow = cGrad(g, 0, -.1, 0, .3, '#fff8b0', '#ffd02e');
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1); cPath(g, 'M.07 .06L.28 .07L.21 -.13Z', glow, '#4a1600', .026); g.restore(); }
  cPath(g, 'M-.045 .13H.045L0 .055Z', glow, '#4a1600', .02);
  cPath(g, 'M-.31 .15Q-.23 .22 -.17 .215L-.13 .16L-.08 .235H.03L.075 .17L.13 .225Q.24 .21 .31 .15Q.27 .35 .09 .375L.05 .305L-.01 .385Q-.26 .37 -.31 .15Z', glow, '#4a1600', .026);
}, 0.003, 0.022);
HWP[1] = inCell(g => {                   // ghost
  g.scale(.90, 1);                       // slim, clear of the cauldron
  const line = '#e6e8ff';                 // see-through, so the edge is what holds it
  cPath(g, 'M-.31 .34C-.34 .10 -.33 -.10 -.28 -.24C-.23 -.39 -.12 -.47 .01 -.47C.17 -.47 .27 -.37 .30 -.21C.40 -.24 .46 -.18 .44 -.11C.42 -.05 .36 -.02 .32 .0C.33 .14 .34 .28 .37 .42C.30 .47 .25 .41 .19 .36C.13 .47 .05 .47 .0 .37C-.05 .47 -.14 .47 -.18 .37C-.23 .45 -.31 .45 -.31 .34Z', cGrad(g, 0, -.45, 0, .45, 'rgba(255,255,255,.86)', 'rgba(232,234,255,.62)', 'rgba(190,196,255,.30)'), line, .03);
  cPath(g, 'M-.30 -.06C-.40 -.10 -.46 -.02 -.42 .05C-.38 .10 -.33 .08 -.31 .06Z', 'rgba(240,241,255,.70)', line, .026);
  for (const x of [-.10, .12]) { g.beginPath(); g.ellipse(x, -.18, .05, .075, 0, 0, 7); g.fillStyle = '#23203f'; g.fill(); cDot(g, x - .014, -.21, .016, '#ffffff'); cDot(g, x + (x < 0 ? -.075 : .075), -.06, .042, 'rgba(255,130,170,.55)'); }
  g.beginPath(); g.ellipse(.01, -.03, .05, .07, 0, 0, 7); g.fillStyle = '#23203f'; g.fill(); cPath(g, 'M-.21 -.24Q-.17 -.35 -.08 -.39', null, '#ffffff', .032);
});
HWP[2] = inCell(g => {                   // bat
  const line = '#c9b3ff';
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1);
    cPath(g, 'M.07 -.09C.14 -.12 .18 -.22 .20 -.32C.34 -.34 .46 -.20 .49 .06C.42 -.01 .36 .0 .33 .08C.28 .0 .21 .02 .19 .11C.15 .06 .11 .07 .07 .12Z', cGrad(g, .1, -.3, .45, .1, '#9a6cf5', '#5b2fb4', '#3a1880'), '#1c0a45', .05); cPath(g, 'M.07 -.09C.14 -.12 .18 -.22 .20 -.32C.34 -.34 .46 -.20 .49 .06C.42 -.01 .36 .0 .33 .08C.28 .0 .21 .02 .19 .11C.15 .06 .11 .07 .07 .12Z', null, line, .018);
    cPath(g, 'M.20 -.30Q.22 -.10 .19 .09M.21 -.30Q.33 -.14 .33 .06', null, 'rgba(28,10,69,.65)', .02); cPath(g, 'M.03 -.20L.115 -.36L.135 -.17Z', '#6a3cc8', line, .02); g.restore(); }
  cPath(g, 'M0 -.24C.10 -.24 .15 -.17 .14 -.08C.17 .06 .11 .22 0 .30C-.11 .22 -.17 .06 -.14 -.08C-.15 -.17 -.10 -.24 0 -.24Z', cGrad(g, -.1, -.2, .1, .3, '#a57cf8', '#5b2fb4'), line, .022);
  for (const x of [-.055, .055]) { cDot(g, x, -.115, .036, '#ffe45a', '#1c0a45', .012); cDot(g, x, -.112, .014, '#1c0a45'); }
  cPath(g, 'M-.055 -.045Q0 .0 .055 -.045', null, '#1c0a45', .02); cPath(g, 'M-.04 -.03L-.027 .02L-.012 -.018ZM.04 -.03L.027 .02L.012 -.018Z', '#ffffff');
}, 0, .02);
HWP[3] = inCell(g => {                   // witch hat
  const line = '#8fe6c8', c = ['#4fb59a', '#1f6d63', '#0f3d3c'];
  cPath(g, 'M-.22 .22C-.18 .02 -.14 -.14 -.06 -.28C-.02 -.36 .06 -.44 .22 -.46C.28 -.46 .30 -.42 .26 -.39C.20 -.36 .16 -.34 .15 -.27C.16 -.10 .20 .06 .24 .22Z', cGrad(g, -.2, -.3, .25, .2, ...c), '#06201f', .055); cPath(g, 'M-.22 .22C-.18 .02 -.14 -.14 -.06 -.28C-.02 -.36 .06 -.44 .22 -.46C.28 -.46 .30 -.42 .26 -.39C.20 -.36 .16 -.34 .15 -.27C.16 -.10 .20 .06 .24 .22Z', null, line, .02);
  cPath(g, 'M-.48 .27C-.46 .18 -.30 .16 -.20 .17Q.01 .26 .22 .17C.32 .16 .46 .18 .48 .27C.44 .40 .20 .43 0 .43C-.20 .43 -.44 .40 -.48 .27Z', cGrad(g, -.4, .2, .4, .4, ...c), line, .024);
  cPath(g, 'M-.21 .06Q.0 .14 .215 .06L.245 .19Q0 .28 -.235 .19Z', cGrad(g, 0, .06, 0, .24, '#ffb24a', '#e0660a'), '#4a1c00', .022);
  cPath(g, 'M-.075 .085H.075V.235H-.075Z', null, '#4a1c00', .066); cPath(g, 'M-.075 .085H.075V.235H-.075Z', null, '#ffe45a', .036); cPath(g, 'M-.05 -.18Q-.09 -.06 -.13 .02', null, 'rgba(225,255,245,.7)', .03); cPath(g, 'M-.36 .26Q-.27 .22 -.22 .24', null, 'rgba(225,255,245,.6)', .024);
}, 0, .02);
HWP[4] = inCell(g => {                   // candy corn
  g.rotate(.16); const line = '#8a3a00', d = 'M0 -.46C.07 -.46 .11 -.40 .15 -.31L.36 .22C.42 .37 .33 .44 .20 .45Q0 .47 -.20 .45C-.33 .44 -.42 .37 -.36 .22L-.15 -.31C-.11 -.40 -.07 -.46 0 -.46Z';
  cPath(g, d, '#ffffff'); g.save(); g.clip(new Path2D(d)); g.fillStyle = cGrad(g, -.2, -.2, .3, .2, '#ffb255', '#f57a12', '#c95205'); g.fillRect(-.5, -.17, 1, .36); g.fillStyle = cGrad(g, -.3, .2, .3, .45, '#fff08a', '#ffd21f', '#e3a200'); g.fillRect(-.5, .17, 1, .4);
  cPath(g, 'M-.4 -.17Q0 -.10 .4 -.17M-.5 .17Q0 .25 .5 .17', null, 'rgba(255,255,255,.45)', .022); cPath(g, 'M.12 -.5L.45 .5H.30L.06 -.4Z', 'rgba(90,40,0,.13)'); g.restore();
  cPath(g, d, null, line, .03); cPath(g, 'M-.055 -.34L-.10 -.22M-.14 -.10L-.21 .08', null, 'rgba(255,255,255,.9)', .036);
}, 0.049, -0.009);
HWP[5] = inCell(g => {                   // cauldron
  const line = '#0d1115', rim = '#a9b8c6';
  const fl = (x, y, s, c) => cPath(g, `M${x - .10 * s} ${y}C${x - .15 * s} ${y - .13 * s} ${x - .03 * s} ${y - .15 * s} ${x - .035 * s} ${y - .30 * s}C${x + .05 * s} ${y - .22 * s} ${x + .15 * s} ${y - .13 * s} ${x + .10 * s} ${y}Z`, c, c === '#ff7a1c' ? '#7a1c02' : null, .026);
  for (const [x, s] of [[-.36, .85], [.36, .85], [-.20, 1.05], [.20, 1.05], [0, .95]]) fl(x, .475, s, '#ff7a1c'); for (const [x, s] of [[-.36, .5], [.36, .5], [-.20, .62], [.20, .62], [0, .55]]) fl(x, .475, s, '#ffe04a');
  g.scale(.88, .88); g.translate(0, -.075);  // the pot sits up over the fire
  for (const [x, y, r] of [[-.17, -.31, .06], [.06, -.40, .075], [.22, -.29, .045]]) { cDot(g, x, y, r, cBall(g, x, y, r, '#e6ffb0', '#8be03a', '#3f9a1a'), '#1c4a0c', .02); cDot(g, x - r * .3, y - r * .35, r * .22, '#ffffff'); }
  for (const x of [-.24, .24]) cPath(g, `M${x} .33L${x * 1.18} .465`, null, line, .10); for (const x of [-.24, .24]) cPath(g, `M${x} .33L${x * 1.18} .465`, null, '#5d6b78', .045);
  cPath(g, 'M-.36 -.13C-.47 .06 -.45 .40 0 .40C.45 .40 .47 .06 .36 -.13Z', cGrad(g, -.35, -.1, .35, .4, '#7d8d9c', '#414d59', '#1f262d'), line, .05); cPath(g, 'M-.36 -.13C-.47 .06 -.45 .40 0 .40C.45 .40 .47 .06 .36 -.13Z', null, rim, .018);
  g.beginPath(); g.ellipse(0, -.15, .41, .10, 0, 0, 7); g.fillStyle = '#5d6b78'; g.fill(); g.strokeStyle = rim; g.lineWidth = .024; g.stroke();
  g.beginPath(); g.ellipse(0, -.15, .33, .065, 0, 0, 7); g.fillStyle = cGrad(g, -.3, 0, .3, 0, '#d8ff8a', '#7ed62e'); g.fill(); g.strokeStyle = '#1c4a0c'; g.lineWidth = .018; g.stroke();
  cPath(g, 'M.15 -.09C.14 .02 .16 .08 .19 .08C.23 .08 .24 .02 .24 -.10Z', '#8be03a', '#1c4a0c', .018); cPath(g, 'M-.31 .02C-.33 .12 -.30 .21 -.23 .27', null, 'rgba(230,242,255,.6)', .036);
});

/* ---------- Under the Sea ---------- */
const SEP = SYMBOLSETS.sea.paint;
SEP[0] = inCell(g => {                   // octopus
  const line = '#3a0f5e', c = ['#e6baff', '#a855e8', '#6a22ac'];
  g.lineCap = 'round'; const arms = ['M-.16 .12C-.24 .28 -.42 .20 -.44 .06', 'M-.09 .16C-.12 .36 -.32 .42 -.40 .32', 'M-.02 .18C.0 .36 -.10 .46 -.19 .44', 'M.16 .12C.24 .28 .42 .20 .44 .06', 'M.09 .16C.12 .36 .32 .42 .40 .32', 'M.02 .18C.0 .36 .10 .46 .19 .44'];
  for (const d of arms) { cPath(g, d, null, line, .125); cPath(g, d, null, '#a855e8', .078); }
  for (const [x, y] of [[-.36, .20], [-.28, .355], [.36, .20], [.28, .355], [-.09, .40], [.09, .40]]) cDot(g, x, y, .019, '#f6dcff');
  cPath(g, 'M0 -.46C.21 -.46 .31 -.31 .29 -.14C.27 -.02 .24 .05 .22 .17Q0 .28 -.22 .17C-.24 .05 -.27 -.02 -.29 -.14C-.31 -.31 -.21 -.46 0 -.46Z', cBall(g, 0, -.15, .34, ...c), line, .03);
  for (const k of [-1, 1]) { cDot(g, k * .105, -.08, .068, '#ffffff', line, .018); cDot(g, k * .095, -.07, .036, '#1e0a33'); cDot(g, k * .095 - .012, -.085, .012, '#ffffff'); cDot(g, k * .185, .035, .034, 'rgba(255,130,180,.6)'); }
  cPath(g, 'M-.06 .05Q0 .11 .06 .05', null, line, .024); cPath(g, 'M-.19 -.27Q-.15 -.37 -.06 -.40', null, 'rgba(255,255,255,.75)', .034);
});
SEP[1] = inCell(g => {                   // seahorse
  const line = '#7a3c00', c = ['#fff0a0', '#ffc62e', '#e08a08'];
  cPath(g, 'M.20 -.10C.34 -.12 .38 .02 .33 .12C.28 .12 .22 .08 .18 .05Z', '#ff9d3a', line, .024);
  const body = new Path2D('M.02 -.30C.20 -.24 .21 -.06 .12 .06C.04 .18 .02 .24 .06 .33C.10 .42 -.02 .46 -.06 .39C-.09 .34 -.04 .30 -.01 .33'); g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = line; g.lineWidth = .115; g.stroke(body);
  const d = 'M.04 -.44C.16 -.44 .20 -.34 .19 -.27C.28 -.16 .29 .0 .20 .11C.12 .20 .09 .25 .10 .32L.0 .30C-.05 .20 -.05 .10 -.07 .04C-.09 -.03 -.03 -.10 -.02 -.16C-.09 -.17 -.12 -.19 -.17 -.18L-.27 -.10C-.33 -.08 -.35 -.15 -.31 -.18L-.16 -.29C-.16 -.38 -.08 -.44 .04 -.44Z';
  cPath(g, d, cGrad(g, -.2, -.4, .2, .2, ...c), line, .028); g.strokeStyle = '#ffc62e'; g.lineWidth = .066; g.stroke(new Path2D('M.05 .27C.04 .30 .05 .31 .06 .33C.10 .42 -.02 .46 -.06 .39C-.09 .34 -.04 .30 -.01 .33'));
  for (const [x, y] of [[.0, -.445], [.09, -.46], [.165, -.41]]) cPath(g, `M${x - .03} ${y + .035}L${x + .015} ${y - .035}L${x + .05} ${y + .045}Z`, '#ff9d3a', line, .018);
  cPath(g, 'M-.03 -.07Q.05 -.03 .10 -.09M-.05 .01Q.05 .05 .12 -.01M-.03 .09Q.05 .12 .11 .07M-.01 .17Q.04 .20 .08 .16', null, 'rgba(122,60,0,.6)', .02); cDot(g, -.03, -.315, .044, '#ffffff', line, .016); cDot(g, -.037, -.312, .022, '#1a1008');
}, -0.008, 0.007);
SEP[2] = inCell(g => {                   // crab
  const line = '#5e0a08', c = ['#ff9a80', '#ee3d2c', '#a81410'];
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1);
    for (const d of ['M.22 .16L.40 .19L.45 .31', 'M.20 .22L.34 .30L.36 .41', 'M.15 .26L.24 .37L.23 .45']) { cPath(g, d, null, line, .085); cPath(g, d, null, '#ee3d2c', .042); }
    cPath(g, 'M.22 .04C.34 .02 .38 -.06 .37 -.14', null, line, .11); cPath(g, 'M.22 .04C.34 .02 .38 -.06 .37 -.14', null, '#ee3d2c', .062);
    cPath(g, 'M.30 -.13C.20 -.22 .22 -.38 .34 -.42C.32 -.34 .34 -.30 .37 -.26C.39 -.31 .43 -.36 .47 -.37C.52 -.24 .46 -.10 .37 -.10C.34 -.10 .32 -.11 .30 -.13Z', cGrad(g, .2, -.4, .5, -.1, ...c), line, .028);
    cPath(g, 'M.085 -.06V-.17', null, line, .07); cPath(g, 'M.085 -.06V-.17', null, '#ee3d2c', .034); cDot(g, .085, -.20, .058, '#ffffff', line, .02); cDot(g, .08, -.195, .028, '#1e0a08'); g.restore(); }
  cPath(g, 'M0 -.10C.22 -.10 .33 .03 .30 .15C.27 .27 .14 .32 0 .32C-.14 .32 -.27 .27 -.30 .15C-.33 .03 -.22 -.10 0 -.10Z', cBall(g, 0, .11, .32, ...c), line, .03);
  cPath(g, 'M-.09 .14Q0 .22 .09 .14', null, line, .026); cPath(g, 'M-.21 .05Q-.15 -.03 -.05 -.05', null, 'rgba(255,240,230,.8)', .034); for (const x of [-.18, .18]) cDot(g, x, .14, .036, 'rgba(255,190,170,.6)');
}, 0, -.01);
SEP[3] = inCell(g => {                   // sea turtle
  g.rotate(-.35); const line = '#0f3f22', skin = '#a5e06a';
  cPath(g, 'M-.10 -.22C-.16 -.42 -.34 -.46 -.44 -.36C-.36 -.32 -.28 -.24 -.22 -.10Z', skin, line, .028); cPath(g, 'M-.10 .22C-.16 .42 -.34 .46 -.44 .36C-.36 .32 -.28 .24 -.22 .10Z', skin, line, .028);
  cPath(g, 'M.20 -.16C.28 -.28 .38 -.28 .42 -.20C.36 -.18 .32 -.12 .28 -.06Z', skin, line, .026); cPath(g, 'M.20 .16C.28 .28 .38 .28 .42 .20C.36 .18 .32 .12 .28 .06Z', skin, line, .026);
  cPath(g, 'M-.24 -.09C-.34 -.14 -.47 -.10 -.485 .0C-.47 .10 -.34 .14 -.24 .09Z', skin, line, .028); for (const y of [-.045, .045]) cDot(g, -.40, y, .022, '#10261a');
  g.beginPath(); g.ellipse(.03, 0, .325, .265, 0, 0, 7); g.fillStyle = cBall(g, .03, 0, .33, '#9ff0b0', '#2fa568', '#125c3a'); g.fill(); g.strokeStyle = line; g.lineWidth = .032; g.stroke();
  cPath(g, 'M-.10 -.09L.03 -.155L.16 -.09V.09L.03 .155L-.10 .09Z', '#ffdf6e', line, .024); cPath(g, 'M.03 -.155V-.26M.03 .155V.26M-.10 -.09L-.20 -.17M.16 -.09L.27 -.16M-.10 .09L-.20 .17M.16 .09L.27 .16', null, line, .024); cPath(g, 'M-.06 -.06L.03 -.105', null, 'rgba(255,255,255,.85)', .024);
}, 0.025, -0.068);
SEP[4] = inCell(g => {                   // shell
  const line = '#8a2a58';
  cPath(g, 'M-.13 .30L-.24 .43Q0 .49 .24 .43L.13 .30Z', cGrad(g, 0, .3, 0, .46, '#ffb3cf', '#e0608f'), line, .028);
  const d = 'M0 .38C-.08 .36 -.12 .32 -.16 .27L-.44 -.02C-.50 -.12 -.44 -.21 -.36 -.21C-.36 -.32 -.27 -.38 -.19 -.34C-.16 -.44 -.05 -.47 0 -.40C.05 -.47 .16 -.44 .19 -.34C.27 -.38 .36 -.32 .36 -.21C.44 -.21 .50 -.12 .44 -.02L.16 .27C.12 .32 .08 .36 0 .38Z';
  cPath(g, d, cGrad(g, -.3, -.4, .3, .3, '#fff0f6', '#ffa9c9', '#ea6a9c'), line, .03);
  cPath(g, 'M0 .33V-.36M-.05 .32L-.18 -.29M.05 .32L.18 -.29M-.09 .29L-.33 -.17M.09 .29L.33 -.17', null, 'rgba(138,42,88,.6)', .024); cPath(g, 'M-.37 -.10Q-.35 -.17 -.30 -.18M-.20 -.26Q-.18 -.32 -.13 -.33', null, '#ffffff', .032);
}, 0, -.01);
SEP[5] = inCell(g => {                   // anchor
  const line = '#22303e', p = 'M0 -.24V.40M-.20 -.12H.20M-.36 .10C-.34 .32 -.16 .41 0 .41C.16 .41 .34 .32 .36 .10'; g.lineCap = 'round';
  cDot(g, 0, -.345, .085, null, line, .125); cPath(g, p, null, line, .155); for (const k of [-1, 1]) { g.save(); g.scale(k, 1); cPath(g, 'M.36 -.02L.47 .16L.25 .14Z', '#c3d0dc', line, .05); g.restore(); }
  const c = cGrad(g, -.3, -.4, .3, .4, '#ffffff', '#c3d0dc', '#7f91a3'); cDot(g, 0, -.345, .085, null, c, .06); cPath(g, p, null, c, .088); for (const k of [-1, 1]) { g.save(); g.scale(k, 1); cPath(g, 'M.36 -.02L.47 .16L.25 .14Z', k < 0 ? '#eef3f7' : '#93a4b5'); g.restore(); }
  cPath(g, 'M.10 -.40C.30 -.42 .26 -.20 .10 -.18C-.10 -.14 -.18 .0 .0 .06C.18 .12 .14 .24 .02 .27', null, '#5a3208', .06); cPath(g, 'M.10 -.40C.30 -.42 .26 -.20 .10 -.18C-.10 -.14 -.18 .0 .0 .06C.18 .12 .14 .24 .02 .27', null, '#f0c67e', .032);
});

/* ---------- Music ---------- */
const MUP = SYMBOLSETS.music.paint;
MUP[0] = inCell(g => {                   // guitar
  g.rotate(.62); const line = '#5a2400';
  cPath(g, 'M-.055 -.49H.055L.07 -.36H-.07Z', '#6e3a12', '#2b1204', .026); for (const [x, y] of [[-.095, -.455], [-.095, -.395], [.095, -.455], [.095, -.395]]) cDot(g, x, y, .024, '#f0f4f8', '#2b1204', .012);
  cPath(g, 'M-.04 -.37H.04V.05H-.04Z', '#8a4a1c', '#2b1204', .026); for (const y of [-.31, -.24, -.17]) cPath(g, `M-.035 ${y}H.035`, null, '#f0d9a8', .014);
  cPath(g, 'M0 -.125C.09 -.14 .185 -.10 .185 -.01C.185 .06 .15 .08 .16 .13C.19 .17 .25 .21 .25 .30C.25 .42 .13 .48 0 .48C-.13 .48 -.25 .42 -.25 .30C-.25 .21 -.19 .17 -.16 .13C-.15 .08 -.185 .06 -.185 -.01C-.185 -.10 -.09 -.14 0 -.125Z', cGrad(g, -.2, -.1, .2, .45, '#ffd28a', '#f2902c', '#b8560c'), line, .03);
  cDot(g, 0, .115, .078, '#3d1804', '#ffe2a8', .022); cPath(g, 'M-.085 .335H.085V.375H-.085Z', '#3d1804'); cPath(g, 'M-.018 -.36V.35M0 -.36V.35M.018 -.36V.35', null, 'rgba(255,255,255,.85)', .007); cPath(g, 'M-.19 .33Q-.19 .24 -.13 .20', null, 'rgba(255,248,225,.85)', .032);
}, 0.030, -0.010);
MUP[1] = inCell(g => {                   // piano keys
  const line = '#101018';
  cPath(g, 'M-.47 -.36H.47V-.20H-.47Z', cGrad(g, 0, -.36, 0, -.2, '#d8414c', '#8e1420'), '#3d060c', .03); cPath(g, 'M-.40 -.305H-.05', null, 'rgba(255,225,225,.7)', .026);
  for (let i = 0; i < 5; i++) { const x = -.47 + i * .188; cPath(g, `M${x} -.21H${x + .188}V.33Q${x + .188} .37 ${x + .15} .37H${x + .038}Q${x} .37 ${x} .33Z`, cGrad(g, 0, -.2, 0, .37, '#ffffff', '#fbfaf4', '#d5d3c8'), line, .026); }
  for (const i of [1, 2, 4]) { const x = -.47 + i * .188; cPath(g, `M${x - .058} -.21H${x + .058}V.10Q${x + .058} .125 ${x + .035} .125H${x - .035}Q${x - .058} .125 ${x - .058} .10Z`, cGrad(g, x - .05, 0, x + .05, 0, '#4a4a5a', '#15151c'), line, .02); cPath(g, `M${x - .022} -.17V.05`, null, 'rgba(255,255,255,.45)', .018); }
});
MUP[2] = inCell(g => {                   // one eighth note, flag flying
  const line = '#6e0a4a', fl = 'M.03 -.47C.06 -.33 .16 -.27 .25 -.18C.35 -.07 .35 .06 .26 .17C.28 .04 .22 -.04 .13 -.09C.09 -.115 .055 -.125 .03 -.13Z';
  cPath(g, 'M.0 .26V-.43', null, line, .13); cPath(g, fl, cGrad(g, 0, -.45, .3, .15, '#ff9ad2', '#ff4fa8', '#c81c74'), line, .036);
  g.beginPath(); g.ellipse(-.125, .285, .215, .160, -.38, 0, 7); g.fillStyle = cBall(g, -.125, .285, .22, '#ffb8e0', '#ff4fa8', '#b8146c'); g.fill(); g.strokeStyle = line; g.lineWidth = .036; g.stroke();
  cPath(g, 'M.0 .24V-.42', null, '#ff4fa8', .068); cPath(g, 'M-.014 .14V-.38', null, 'rgba(255,255,255,.65)', .020); cPath(g, 'M-.25 .27C-.23 .22 -.18 .19 -.12 .18', null, 'rgba(255,255,255,.9)', .03);
}, -0.03, 0.005);
MUP[3] = inCell(g => {                   // trumpet
  g.rotate(-.42); const line = '#6b4300', c = ['#fff3b0', '#f7c02f', '#b87a08'];
  cPath(g, 'M-.40 .0H.16M-.18 .0C-.30 .0 -.30 .20 -.18 .20H.08C.20 .20 .20 .0 .08 .0', null, line, .10); cPath(g, 'M-.40 .0H.16M-.18 .0C-.30 .0 -.30 .20 -.18 .20H.08C.20 .20 .20 .0 .08 .0', null, '#f7c02f', .052);
  cPath(g, 'M.12 -.035C.26 -.05 .35 -.12 .41 -.24Q.485 -.24 .485 0Q.485 .24 .41 .24C.35 .12 .26 .05 .12 .035Z', cGrad(g, 0, -.24, 0, .24, ...c), line, .03); g.beginPath(); g.ellipse(.425, 0, .045, .225, 0, 0, 7); g.fillStyle = '#9a5f05'; g.fill(); g.strokeStyle = line; g.lineWidth = .02; g.stroke();
  cPath(g, 'M-.50 -.055L-.41 -.028V.028L-.50 .055Z', '#dfe6ed', '#33404d', .024);
  for (const x of [-.13, -.03, .07]) { cPath(g, `M${x - .035} -.13H${x + .035}V.25H${x - .035}Z`, cGrad(g, x - .04, 0, x + .04, 0, ...c), line, .022); cPath(g, `M${x} -.13V-.19`, null, line, .03); cDot(g, x, -.205, .036, '#ffffff', line, .018); }
  cPath(g, 'M.20 -.05C.28 -.07 .33 -.11 .37 -.16', null, 'rgba(255,255,255,.85)', .026);
}, -0.014, 0.049);
MUP[4] = inCell(g => {                   // microphone
  g.rotate(-.62); const line = '#1c232b';
  cPath(g, 'M-.115 -.05H.115L.07 .42Q.065 .48 0 .48Q-.065 .48 -.07 .42Z', cGrad(g, -.1, 0, .1, 0, '#ff8f8f', '#e02a3a', '#8e1020'), '#4e0610', .03); cPath(g, 'M-.055 .04L-.03 .38', null, 'rgba(255,255,255,.6)', .028); cPath(g, 'M.02 .10H.055V.20H.02Z', '#ffe45a', '#4e0610', .014);
  cDot(g, 0, -.26, .215, cBall(g, 0, -.26, .215, '#ffffff', '#bcc8d4', '#6a7a8a'), line, .03); g.save(); g.beginPath(); g.arc(0, -.26, .20, 0, 7); g.clip(); for (let i = -4; i < 5; i++) cPath(g, `M${i * .075 - .3} -.56L${i * .075 + .3} .04M${i * .075 + .3} -.56L${i * .075 - .3} .04`, null, 'rgba(28,35,43,.42)', .014); g.restore();
  cPath(g, 'M-.175 -.12H.175V-.03H-.175Z', cGrad(g, -.17, 0, .17, 0, '#f4f8fb', '#93a2b1'), line, .026); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(-.08, -.36, .055, .032, -.6, 0, 7); g.fill();
}, 0.027, 0.014);
MUP[5] = inCell(g => {                   // headphones
  const line = '#08305c', c = ['#a8dcff', '#3a94ec', '#1550a4'];
  cPath(g, 'M-.36 .12C-.44 -.56 .44 -.56 .36 .12', null, line, .125); cPath(g, 'M-.36 .12C-.44 -.56 .44 -.56 .36 .12', null, '#3a94ec', .068); cPath(g, 'M-.28 -.22C-.20 -.40 -.06 -.42 .06 -.41', null, 'rgba(255,255,255,.8)', .026);
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1); cPath(g, 'M.30 -.03C.44 -.05 .49 .05 .49 .18C.49 .32 .44 .42 .30 .40Z', cGrad(g, .3, 0, .49, .3, ...c), line, .03); cPath(g, 'M.17 .01Q.17 -.05 .23 -.05H.28Q.33 -.05 .33 .01V.37Q.33 .43 .28 .43H.23Q.17 .43 .17 .37Z', cGrad(g, .17, 0, .33, 0, '#ffe08a', '#f0a02a'), '#6b3c00', .028); g.restore(); }
}, 0, .02);

/* ---------- Retro Tech ---------- */
const RTP = SYMBOLSETS.retro.paint;
RTP[0] = inCell(g => {                   // floppy disk -- tilted: square on, it was the computer
  g.rotate(.42); g.scale(.90, .90);
  const line = '#0c2a63';
  cPath(g, 'M-.42 -.36Q-.42 -.42 -.36 -.42H.30L.42 -.30V.36Q.42 .42 .36 .42H-.36Q-.42 .42 -.42 .36Z', cGrad(g, -.4, -.4, .4, .4, '#8ec2ff', '#3b7fe0', '#1c4aa4'), line, .032);
  cPath(g, 'M-.22 -.42H.21V-.14H-.22Z', cGrad(g, -.2, 0, .2, 0, '#ffffff', '#c9d4df', '#93a2b1'), '#26323e', .024); cPath(g, 'M.05 -.37H.14V-.19H.05Z', '#1c4aa4', '#26323e', .016);
  cPath(g, 'M-.29 .02H.29V.42H-.29Z', '#fffdf2', line, .024); cPath(g, 'M-.29 .02H.29V.09H-.29Z', '#ff6b5e'); cPath(g, 'M-.21 .18H.21M-.21 .26H.21M-.21 .34H.08', null, '#8fa2b8', .024); cPath(g, 'M-.35 -.34V-.12', null, 'rgba(255,255,255,.7)', .032);
}, 0.020, 0.003);
RTP[1] = inCell(g => {                   // old computer
  const line = '#4f4430', c = ['#fff6df', '#e4d6b2', '#a8966c'];
  cPath(g, 'M-.47 .31H.47L.49 .43Q.49 .465 .455 .465H-.455Q-.49 .465 -.49 .43Z', cGrad(g, 0, .3, 0, .46, ...c), line, .028); for (const y of [.36, .41]) cPath(g, `M-.38 ${y}H.38`, null, '#8a7a56', .022);
  cPath(g, 'M-.14 .20H.14V.31H-.14Z', '#c4b488', line, .026);
  cPath(g, 'M-.36 -.46H.36Q.43 -.46 .43 -.39V.15Q.43 .22 .36 .22H-.36Q-.43 .22 -.43 .15V-.39Q-.43 -.46 -.36 -.46Z', cGrad(g, -.4, -.4, .4, .2, ...c), line, .032);
  cPath(g, 'M-.29 -.37H.29Q.33 -.37 .33 -.33V.03Q.33 .07 .29 .07H-.29Q-.33 .07 -.33 .03V-.33Q-.33 -.37 -.29 -.37Z', cGrad(g, -.2, -.3, .2, .1, '#1a5a34', '#0a2c18'), '#241d10', .028);
  cPath(g, 'M-.25 -.29L-.18 -.235L-.25 -.18M-.13 -.18H.0M-.25 -.09H.08M-.25 -.01H-.05', null, '#7dff9a', .03); cDot(g, .31, .145, .022, '#7dff4a', line, .012); cPath(g, 'M-.33 .145H-.12', null, '#8a7a56', .022);
});
RTP[2] = inCell(g => {                   // mouse, small, on a long cord
  const line = '#3a3222', c = 'M-.13 -.05C-.13 -.24 -.02 -.20 .06 -.13C.16 -.04 .27 -.10 .25 -.22C.23 -.34 .06 -.31 -.02 -.38C-.09 -.44 -.05 -.49 .02 -.49H.30C.44 -.49 .46 -.38 .46 -.28V.08C.46 .20 .40 .24 .33 .20';
  cPath(g, c, null, line, .078); cPath(g, c, null, '#e6dcc0', .038);
  g.save(); g.translate(-.12, .19); g.rotate(-.10);
  const b = 'M-.13 -.25H.13Q.23 -.25 .235 -.15L.25 .15Q.25 .285 .11 .285H-.11Q-.25 .285 -.25 .15L-.235 -.15Q-.23 -.25 -.13 -.25Z'; cPath(g, b, cGrad(g, -.2, -.25, .2, .28, '#fffaea', '#e2d6b6', '#a89a74'), line, .036);
  cPath(g, 'M-.175 -.20H-.02V-.02H-.20L-.19 -.16Q-.19 -.20 -.175 -.20Z', '#f2e8cc', line, .024); cPath(g, 'M.175 -.20H.02V-.02H.20L.19 -.16Q.19 -.20 .175 -.20Z', '#f2e8cc', line, .024); cPath(g, 'M-.07 .13H.07', null, '#ee4a3a', .036); cPath(g, 'M-.18 .06V.17', null, 'rgba(255,255,255,.9)', .03); g.restore();
}, 0, 0);
RTP[3] = inCell(g => {                   // cassette
  const line = '#6e2400'; g.rotate(-.06);
  cPath(g, 'M-.42 -.31H.42Q.48 -.31 .48 -.25V.25Q.48 .31 .42 .31H-.42Q-.48 .31 -.48 .25V-.25Q-.48 -.31 -.42 -.31Z', cGrad(g, -.4, -.3, .4, .3, '#ffc27a', '#f58a2c', '#bd5208'), line, .032);
  cPath(g, 'M-.38 -.23H.38V.13H-.38Z', '#fffbee', line, .022); cPath(g, 'M-.38 -.23H.38V-.13H-.38Z', '#ff5f7d'); cPath(g, 'M-.38 .06H.38V.13H-.38Z', '#3fb8c8'); cPath(g, 'M-.30 -.18H.14', null, '#ffffff', .026);
  cPath(g, 'M-.25 -.075H.25Q.29 -.075 .29 -.035V.015Q.29 .055 .25 .055H-.25Q-.29 .055 -.29 .015V-.035Q-.29 -.075 -.25 -.075Z', '#3a2a24', '#1c1210', .02);
  for (const x of [-.19, .19]) { cDot(g, x, -.01, .072, '#ffffff', '#1c1210', .02); for (let i = 0; i < 3; i++) cPath(g, `M${x} -.01L${x + Math.cos(i * 2.094) * .05} ${-.01 + Math.sin(i * 2.094) * .05}`, null, '#3a2a24', .018); }
  cPath(g, 'M-.25 .31L-.20 .19H.20L.25 .31Z', '#d96a14', line, .024); for (const x of [-.10, .10]) cDot(g, x, .255, .022, '#3a1200');
});
RTP[4] = inCell(g => {                   // joystick
  const line = '#1a1016';
  cPath(g, 'M-.05 .16L-.035 -.22H.035L.05 .16Z', cGrad(g, -.05, 0, .05, 0, '#eef3f7', '#8c9aa8'), line, .03); cDot(g, 0, -.305, .16, cBall(g, 0, -.305, .16, '#ff9f98', '#e8283a', '#94081c'), '#520410', .03); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(-.055, -.37, .045, .027, -.6, 0, 7); g.fill();
  cPath(g, 'M-.33 .13H.33L.43 .27H-.43Z', cGrad(g, 0, .13, 0, .27, '#77778c', '#4a4a5c'), '#c9c9dc', .024); g.beginPath(); g.ellipse(0, .16, .115, .045, 0, 0, 7); g.fillStyle = '#22222c'; g.fill(); g.strokeStyle = line; g.lineWidth = .018; g.stroke();
  cPath(g, 'M-.43 .27H.43V.42Q.43 .46 .39 .46H-.39Q-.43 .46 -.43 .42Z', cGrad(g, -.4, 0, .4, 0, '#6a6a7e', '#33333f'), '#c9c9dc', .026);
  g.beginPath(); g.ellipse(.25, .195, .062, .032, 0, 0, 7); g.fillStyle = '#ffd93d'; g.fill(); g.strokeStyle = line; g.lineWidth = .02; g.stroke(); cPath(g, 'M-.34 .365H.12', null, '#ff9d2a', .04);
});
RTP[5] = inCell(g => {                   // brick phone
  const line = '#0d3030'; g.rotate(.12);
  cPath(g, 'M.10 -.26V-.47', null, line, .10); cPath(g, 'M.10 -.26V-.46', null, '#4fa8a0', .05);
  cPath(g, 'M-.15 -.30H.15Q.20 -.30 .20 -.24V.42Q.20 .48 .14 .48H-.14Q-.20 .48 -.20 .42V-.24Q-.20 -.30 -.15 -.30Z', cGrad(g, -.2, -.3, .2, .45, '#a5eee0', '#45b0a4', '#1a6a66'), line, .032);
  cPath(g, 'M-.08 -.245H.08', null, line, .026); cPath(g, 'M-.135 -.19H.135V-.02H-.135Z', '#d6f58a', line, .022); cPath(g, 'M-.095 -.135H.03M-.095 -.075H.085', null, '#3a5a14', .024);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) { const x = (i - 1) * .098, y = .065 + r * .092; cPath(g, `M${x - .032} ${y - .024}H${x + .032}V${y + .024}H${x - .032}Z`, r === 0 && i === 0 ? '#5fe07a' : r === 0 && i === 2 ? '#ff5f6d' : '#f7fbfa', line, .014); }
  cPath(g, 'M-.165 -.10V.30', null, 'rgba(255,255,255,.55)', .02);
});

/* ---------- Breakfast ---------- */
const BFP = SYMBOLSETS.bfast.paint;
BFP[0] = inCell(g => {                   // fried egg -- in its pan: loose, it was the waffle's outline
  g.scale(-1, 1);                        // handle to the upper left
  const line = '#0f1318', X = -.13, Y = .12;
  cPath(g, 'M.10 -.11L.42 -.43', null, line, .155); cPath(g, 'M.10 -.11L.42 -.43', null, '#b9c6d4', .115); cPath(g, 'M.17 -.18L.42 -.43', null, '#e0453a', .085); cPath(g, 'M.22 -.255L.37 -.405', null, 'rgba(255,230,225,.75)', .024); cDot(g, .405, -.415, .02, line);
  cDot(g, X, Y, .345, cGrad(g, -.4, -.2, .2, .45, '#8d9bab', '#4a5664', '#2a323c'), line, .03); cDot(g, X, Y, .345, null, '#b9c6d4', .014); cDot(g, X, Y, .285, '#2b333d', line, .018);
  cPath(g, 'M-.20 -.12C-.11 -.18 -.02 -.12 .02 -.06C.11 -.03 .13 .05 .10 .12C.13 .21 .07 .30 -.02 .29C-.08 .37 -.20 .36 -.25 .30C-.35 .30 -.40 .21 -.37 .13C-.41 .04 -.35 -.05 -.27 -.05C-.26 -.08 -.24 -.10 -.20 -.12Z', cGrad(g, -.3, -.1, .1, .35, '#ffffff', '#fbf7ec', '#dcd2ba'), '#8a7a5c', .022);
  cDot(g, X, Y - .01, .12, cBall(g, X, Y - .01, .12, '#fff2a0', '#ffc21f', '#ee8a00'), '#a85a00', .02); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(X - .04, Y - .055, .032, .02, -.6, 0, 7); g.fill();
});
BFP[1] = inCell(g => {                   // bacon
  g.scale(0.95, 0.95);
  g.rotate(-.42); const line = '#5a0f0a';
  const strip = (y, k) => { const d = `M-.46 ${y - .10}C-.36 ${y - .10 - k} -.30 ${y - .10 - k} -.20 ${y - .10}S-.02 ${y - .10 + k} .08 ${y - .10}S.26 ${y - .10 - k} .46 ${y - .10}V${y + .10}C.28 ${y + .10 - k} .20 ${y + .10 - k} .08 ${y + .10}S-.10 ${y + .10 + k} -.20 ${y + .10}S-.36 ${y + .10 - k} -.46 ${y + .10}Z`;
    cPath(g, d, cGrad(g, 0, y - .1, 0, y + .1, '#f0604a', '#c02a20', '#8a140f'), line, .03); g.save(); g.clip(new Path2D(d));
    for (const [o, w, c] of [[-.055, .035, '#ffd9b8'], [.03, .055, '#ffc79e']]) cPath(g, `M-.48 ${y + o}C-.36 ${y + o - k} -.30 ${y + o - k} -.20 ${y + o}S-.02 ${y + o + k} .08 ${y + o}S.26 ${y + o - k} .48 ${y + o}`, null, c, w); g.restore(); };
  strip(-.14, .07); strip(.14, -.07);
});
BFP[2] = inCell(g => {                   // pancakes
  const line = '#6a3408';
  g.beginPath(); g.ellipse(0, .385, .495, .135, 0, 0, 7); g.fillStyle = cGrad(g, -.4, .3, .4, .5, '#ffffff', '#dfe9f6', '#93a9c8'); g.fill(); g.strokeStyle = '#2c4468'; g.lineWidth = .03; g.stroke(); g.beginPath(); g.ellipse(0, .375, .43, .10, 0, 0, 7); g.strokeStyle = '#4a8ae0'; g.lineWidth = .02; g.stroke();
  g.save(); g.scale(.86, .92); g.translate(0, .015);
  for (const [y, x] of [[.27, 0], [.13, .025], [-.01, -.015]]) { cPath(g, `M${x - .43} ${y}V${y + .055}C${x - .43} ${y + .20} ${x + .43} ${y + .20} ${x + .43} ${y + .055}V${y}Z`, cGrad(g, 0, y, 0, y + .16, '#ffe2a8', '#e2a24e'), line, .026); g.beginPath(); g.ellipse(x, y, .43, .125, 0, 0, 7); g.fillStyle = cGrad(g, -.4, y - .1, .4, y + .1, '#f2b45e', '#c47a2a'); g.fill(); g.strokeStyle = line; g.lineWidth = .026; g.stroke(); }
  cPath(g, 'M-.30 -.05C-.14 -.12 .20 -.12 .29 -.03C.32 .01 .30 .05 .30 .15C.30 .21 .22 .21 .22 .15C.22 .10 .19 .07 .12 .07C.06 .07 .06 .12 .06 .25C.06 .32 -.03 .32 -.03 .25V.12C-.03 .06 -.12 .08 -.16 .05C-.20 .04 -.19 .10 -.23 .10C-.28 .10 -.26 .03 -.30 .0C-.33 -.01 -.33 -.04 -.30 -.05Z', cGrad(g, -.2, -.1, .2, .3, '#d8791e', '#8e3f06'), '#4a1e02', .022); cPath(g, 'M-.20 -.045Q-.05 -.085 .10 -.07', null, 'rgba(255,225,170,.8)', .024);
  cPath(g, 'M-.13 -.17L.03 -.23L.15 -.16V-.09L-.01 -.02L-.13 -.09Z', '#ffe45a', '#8a6200', .024); cPath(g, 'M-.13 -.17L-.01 -.10L.15 -.16M-.01 -.10V-.02', null, '#8a6200', .016); cPath(g, 'M-.07 -.17L.03 -.205L.08 -.17L-.01 -.13Z', '#fff8c0'); g.restore();
}, 0, -.115);
BFP[3] = inCell(g => {                   // waffle -- on its corner, clear of the toast
  const line = '#7a4408', R = .325, sq = (r, q) => `M${-r + q} ${-r}H${r - q}Q${r} ${-r} ${r} ${-r + q}V${r - q}Q${r} ${r} ${r - q} ${r}H${-r + q}Q${-r} ${r} ${-r} ${r - q}V${-r + q}Q${-r} ${-r} ${-r + q} ${-r}Z`;
  g.save(); g.rotate(Math.PI / 4); cPath(g, sq(R, .07), cGrad(g, -R, 0, R, 0, '#fff0b4', '#f5c04a', '#c88414'), line, .032);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = (i - 1.5) * .148, y = (j - 1.5) * .148; cPath(g, `M${x - .05} ${y - .05}H${x + .05}V${y + .05}H${x - .05}Z`, cGrad(g, x - .05, y - .05, x + .05, y + .05, '#a8660f', '#e0a030'), 'rgba(122,68,8,.6)', .014); } g.restore();
  for (const [x, y, r] of [[-.12, -.03, .095], [.07, -.10, .10], [.05, .10, .10]]) { cDot(g, x, y, r, cBall(g, x, y, r, '#ff9ba0', '#e8283f', '#980d22'), '#5a0616', .022); cPath(g, `M${x - .05} ${y - r * .75}L${x} ${y - r * 1.15}L${x + .05} ${y - r * .75}L${x} ${y - r * .5}Z`, '#5fc24b', '#12451f', .012); for (const [a, b] of [[-.03, .0], [.03, .02], [0, .05]]) cDot(g, x + a, y + b, .009, '#ffe9a0'); }
});
BFP[4] = inCell(g => {                   // toast and jam
  const line = '#6e3a0c', d = 'M-.33 -.06C-.48 -.12 -.46 -.40 -.24 -.42C-.12 -.43 .12 -.43 .24 -.42C.46 -.40 .48 -.12 .33 -.06V.36Q.33 .43 .26 .43H-.26Q-.33 .43 -.33 .36Z';
  g.rotate(.08); cPath(g, d, cGrad(g, -.3, -.4, .3, .4, '#d98f3e', '#a8601c'), line, .032); g.save(); g.scale(.83, .83); cPath(g, d, cGrad(g, -.3, -.4, .3, .4, '#fff0c8', '#f2d08c')); g.restore();
  cPath(g, 'M-.20 -.25C-.10 -.33 .02 -.25 .12 -.29C.26 -.32 .30 -.18 .22 -.10C.18 -.02 .28 .05 .24 .16C.20 .28 .08 .22 .02 .28C-.08 .34 -.20 .30 -.22 .18C-.24 .08 -.17 .04 -.20 -.05C-.24 -.13 -.27 -.19 -.20 -.25Z', cGrad(g, -.2, -.3, .2, .3, '#c078f0', '#8a34c8', '#561a8e'), '#33085e', .024);
  cPath(g, 'M-.13 -.19Q-.06 -.24 .03 -.20', null, 'rgba(255,240,255,.85)', .034); for (const [x, y] of [[.12, -.14], [-.08, .10], [.11, .11]]) cDot(g, x, y, .036, '#6a22a8', '#33085e', .014);
});
BFP[5] = inCell(g => {                   // orange juice
  const line = '#4a6478', o = ['#ffd06a', '#ff9a1f', '#e06a00'];
  cPath(g, 'M.05 -.10L.17 -.47L.29 -.44', null, '#6e0a3c', .066); cPath(g, 'M.05 -.10L.17 -.47L.29 -.44', null, '#ff7fb8', .034);
  const d = 'M-.29 -.30H.27L.21 .41Q.205 .46 .155 .46H-.175Q-.225 .46 -.23 .41Z'; cPath(g, d, 'rgba(225,240,250,.45)', line, .034);
  cPath(g, 'M-.258 -.18Q-.13 -.13 -.01 -.18T.238 -.18L.19 .38Q.185 .42 .145 .42H-.165Q-.205 .42 -.21 .38Z', cGrad(g, -.2, 0, .2, .1, ...o)); cPath(g, 'M-.255 -.18Q-.13 -.13 -.01 -.18T.235 -.18', null, '#fff0b0', .028); cPath(g, 'M-.19 -.07L-.16 .30', null, 'rgba(255,255,255,.75)', .04); cPath(g, d, null, line, .028);
  cDot(g, -.27, -.29, .165, '#ff9a1f', '#8a3c00', .026); cDot(g, -.27, -.29, .125, '#ffe2a0'); for (let i = 0; i < 6; i++) { g.save(); g.translate(-.27, -.29); g.rotate(i * Math.PI / 3); cPath(g, 'M0 -.018L-.042 -.105H.042Z', '#ffa838'); g.restore(); }
}, 0.068, 0.009);

/* ---------- Racing ---------- */
const RCP = SYMBOLSETS.racing.paint;
RCP[0] = inCell(g => {                   // helmet -- one smooth shell, chin and all
  const line = '#08265c', d = 'M-.45 .13C-.48 -.22 -.26 -.42 .02 -.42C.30 -.42 .46 -.20 .45 .10C.45 .23 .43 .31 .37 .36Q.33 .39 .26 .39H-.24C-.38 .39 -.44 .30 -.45 .13Z';
  cPath(g, d, cBall(g, 0, 0, .46, '#a5d0ff', '#2f7fe6', '#123f98'), line, .032); g.save(); g.clip(new Path2D(d)); cPath(g, 'M-.13 -.5L.08 -.5C.17 -.30 .22 -.02 .20 .42H.02C.08 .0 .02 -.28 -.13 -.5Z', '#ffffff'); cPath(g, 'M-.05 -.5L.02 -.5C.11 -.30 .16 -.02 .14 .42H.08C.12 .0 .07 -.28 -.05 -.5Z', '#e8283a'); cPath(g, 'M-.5 .30Q0 .36 .5 .27V.45H-.5Z', 'rgba(8,38,92,.38)'); g.restore(); cPath(g, d, null, line, .032);
  cPath(g, 'M-.47 -.07C-.45 -.17 -.39 -.20 -.31 -.20H.13Q.22 -.20 .21 -.11L.185 .05Q.165 .13 .07 .13H-.41Q-.48 .12 -.47 -.07Z', cGrad(g, -.4, -.2, .1, .13, '#5a5f78', '#1e2130', '#3f4562'), '#dfe8f5', .026); cPath(g, 'M-.37 -.12L-.31 .05M-.27 -.13L-.215 .03', null, 'rgba(190,225,255,.75)', .034); cDot(g, .265, -.03, .042, '#dfe6ed', line, .018);
  for (const x of [-.34, -.255, -.17]) cPath(g, `M${x} .225V.285`, null, line, .032); cPath(g, 'M-.16 -.34Q-.25 -.31 -.32 -.24', null, 'rgba(255,255,255,.8)', .032);
});
RCP[1] = inCell(g => {                   // checkered flag
  g.scale(0.95, 0.95);
  const line = '#8a93a0', d = 'M-.30 -.42C-.14 -.50 .02 -.34 .18 -.40C.30 -.44 .38 -.44 .46 -.40V.08C.36 .04 .28 .05 .18 .09C.02 .14 -.14 -.02 -.30 .06Z';
  cPath(g, 'M-.33 -.46V.47', null, '#3d1f08', .09); cPath(g, 'M-.33 -.46V.47', null, '#d99a4e', .05); cDot(g, -.33, -.45, .05, '#ffd93d', '#5f3a00', .02);
  cPath(g, d, '#ffffff', '#17181c', .036); g.save(); g.clip(new Path2D(d)); for (let i = 0; i < 5; i++) for (let j = -1; j < 5; j++) if ((i + j) & 1) { const x = -.30 + i * .155, w = q => -.445 + .035 * Math.sin((q + .3) * 8.2) + j * .125; cPath(g, `M${x} ${w(x)}L${x + .155} ${w(x + .155)}V${w(x + .155) + .125}L${x} ${w(x) + .125}Z`, '#17181c'); } cPath(g, 'M-.10 -.5V.2M.24 -.5V.2', null, 'rgba(60,70,100,.18)', .09); g.restore(); cPath(g, d, null, line, .02);
}, -0.043, 0.005);
RCP[2] = inCell(g => {                   // steering wheel
  g.scale(.94, .94);
  const line = '#0b0d11', pale = '#aab4c2', arc = (r, c, w, a, b) => { g.beginPath(); g.arc(0, 0, r, a || 0, b === undefined ? Math.PI * 2 : b); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  for (const [c, w] of [[line, .15], [pale, .115], ['#c9d3dd', .08]]) cPath(g, 'M-.36 -.02H.36M0 .02V.36', null, c, w);
  g.lineCap = 'butt'; arc(.385, pale, .165); arc(.385, line, .145); arc(.385, '#343a46', .11); arc(.385, '#e02a3a', .11, -Math.PI * .60, -Math.PI * .40); arc(.385, '#e02a3a', .11, -.26, .26); arc(.385, '#e02a3a', .11, Math.PI - .26, Math.PI + .26);
  g.lineCap = 'round'; arc(.40, 'rgba(255,255,255,.55)', .024, Math.PI * 1.12, Math.PI * 1.36); cDot(g, 0, 0, .145, cBall(g, 0, 0, .145, '#5d6473', '#2a2e38', '#171a21'), pale, .024); cDot(g, 0, 0, .085, '#ffd93d', line, .02); star5(g, 0, 0, .055, '#e02a3a'); for (const x of [-.23, .23]) cDot(g, x, -.02, .018, line);
});
RCP[3] = inCell(g => {                   // stock car, heading left
  const line = '#4e0610', b = 'M-.49 .16C-.50 .06 -.47 .0 -.38 -.02L-.20 -.055C-.13 -.16 -.06 -.225 .02 -.23H.17C.25 -.23 .31 -.16 .36 -.07L.45 -.05C.49 -.02 .49 .08 .48 .17Q.48 .20 .45 .20H-.45Q-.485 .20 -.49 .16Z';
  cPath(g, 'M.37 -.06L.40 -.20M.33 -.21H.50', null, line, .082); cPath(g, 'M.37 -.06L.40 -.20M.33 -.21H.50', null, '#ffd23a', .040);
  cPath(g, b, cGrad(g, 0, -.23, 0, .2, '#ff8a80', '#e8283a', '#9c0f20'), line, .036); cPath(g, 'M-.135 -.06C-.09 -.13 -.04 -.18 .02 -.18H.065V-.055ZM.105 -.18H.165C.22 -.18 .26 -.13 .295 -.06H.105Z', cGrad(g, 0, -.18, 0, -.05, '#dff6ff', '#6ab8e8'), line, .026);
  cPath(g, 'M-.48 .10C-.30 .06 .30 .06 .485 .10V.155C.30 .12 -.30 .12 -.49 .155Z', '#ffffff'); cDot(g, .085, .06, .088, '#ffffff', line, .022); cPath(g, 'M.055 .035L.095 .005V.12', null, line, .034); cPath(g, 'M-.485 .05H-.43', null, '#fff6b0', .05); cPath(g, 'M-.36 .015L-.22 -.015', null, 'rgba(255,235,235,.9)', .028); cPath(g, 'M-.47 .205H.47', null, line, .05);
  for (const x of [-.29, .315]) { cDot(g, x, .195, .128, '#2a2e38', '#0b0d11', .030); cDot(g, x, .195, .070, '#e8eef3', '#0b0d11', .020); for (let i = 0; i < 5; i++) { const q = i * 1.257; cDot(g, x + Math.cos(q) * .038, .195 + Math.sin(q) * .038, .013, '#3a4454'); } cDot(g, x, .195, .016, '#e02a3a'); }
}, 0, -0.02);
RCP[4] = inCell(g => {                   // trophy
  const line = '#6b4300', c = ['#fff3b0', '#f7c02f', '#b87a08'];
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1); cPath(g, 'M.24 -.33H.42C.45 -.10 .34 .0 .17 .02', null, line, .10); cPath(g, 'M.24 -.33H.42C.45 -.10 .34 .0 .17 .02', null, '#f7c02f', .05); g.restore(); }
  cPath(g, 'M-.05 .06H.05L.075 .25H-.075Z', cGrad(g, -.07, 0, .07, 0, ...c), line, .026); cPath(g, 'M-.285 -.44H.285C.29 -.12 .20 .11 0 .13C-.20 .11 -.29 -.12 -.285 -.44Z', cGrad(g, -.28, 0, .28, 0, ...c), line, .032); cPath(g, 'M-.32 -.455H.32', null, line, .075); cPath(g, 'M-.315 -.455H.315', null, '#fff3b0', .036);
  star5(g, 0, -.195, .115, '#ffffff', line, .02); cPath(g, 'M-.17 .24H.17V.31H-.17Z', cGrad(g, -.17, 0, .17, 0, ...c), line, .024); cPath(g, 'M-.25 .31H.25L.27 .46H-.27Z', cGrad(g, 0, .3, 0, .46, '#5d4a78', '#2e2142'), '#d9c8f5', .02); cPath(g, 'M-.10 .385H.10', null, '#f7c02f', .04); cPath(g, 'M-.21 -.36C-.21 -.18 -.17 -.06 -.11 .0', null, 'rgba(255,255,255,.85)', .034);
});
RCP[5] = inCell(g => {                   // stopwatch
  g.translate(0, .09); g.rotate(-.62); g.translate(0, -.09);   // the button to the upper left
  const line = '#0a4a34', c = ['#b8ffdc', '#35c488', '#0f7a50'];
  cPath(g, 'M-.055 -.34H.055V-.24H-.055Z', '#dfe6ed', line, .026); cPath(g, 'M-.10 -.46H.10V-.35H-.10Z', cGrad(g, -.1, 0, .1, 0, '#ffffff', '#93a2b1'), line, .028); g.save(); g.translate(0, .09); g.rotate(.75); cPath(g, 'M-.05 -.45H.05V-.34H-.05Z', '#dfe6ed', line, .026); g.restore();
  cDot(g, 0, .09, .37, cBall(g, 0, .09, .37, ...c), line, .032); cDot(g, 0, .09, .275, cGrad(g, -.2, -.15, .2, .3, '#ffffff', '#e3ecf2'), line, .024); cPath(g, 'M0 .09V-.185A.275 .275 0 0 1 .238 .2275Z', 'rgba(232,40,58,.28)');
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, q = i % 3 ? .235 : .21; cPath(g, `M${Math.sin(a) * q} ${.09 - Math.cos(a) * q}L${Math.sin(a) * .25} ${.09 - Math.cos(a) * .25}`, null, '#2a3a44', i % 3 ? .016 : .03); } cPath(g, 'M-.05 .06L.17 .19', null, '#e02a3a', .036); cDot(g, 0, .09, .036, '#e02a3a', '#4e0610', .014);
}, 0.035, -0.02);

/* ---------- Farm ---------- */
const FMP = SYMBOLSETS.farm.paint;
FMP[0] = inCell(g => {                   // cow
  const line = '#2e2a33';
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1); cPath(g, 'M.14 -.33C.16 -.42 .20 -.47 .27 -.48C.32 -.42 .30 -.32 .24 -.27Z', cGrad(g, .15, -.4, .3, -.3, '#fff4d8', '#d2ab6c'), line, .026); cPath(g, 'M.23 -.22C.32 -.30 .44 -.29 .48 -.20C.44 -.08 .32 -.07 .24 -.12Z', k < 0 ? '#3a3640' : '#ffffff', line, .028); cPath(g, 'M.29 -.19C.34 -.22 .40 -.22 .425 -.19C.40 -.13 .33 -.13 .29 -.15Z', '#e6c6a6'); g.restore(); }
  const d = 'M0 -.37C.20 -.37 .28 -.24 .27 -.08C.27 .02 .25 .10 .24 .20H-.24C-.25 .10 -.27 .02 -.27 -.08C-.28 -.24 -.20 -.37 0 -.37Z'; cPath(g, d, '#ffffff', line, .03); g.save(); g.clip(new Path2D(d)); cPath(g, 'M-.32 -.4H-.03C-.02 -.26 -.05 -.12 -.10 -.02C-.16 .06 -.24 .04 -.32 .04Z', '#3a3640'); cPath(g, 'M.20 -.12C.12 -.10 .14 .06 .30 .08V-.12Z', '#3a3640'); g.restore(); cPath(g, d, null, line, .03);
  for (const k of [-1, 1]) { cDot(g, k * .13, -.10, .052, '#ffffff', line, .014); cDot(g, k * .125, -.093, .032, '#17131c'); cDot(g, k * .125 - .01, -.107, .011, '#ffffff'); }
  cPath(g, 'M0 .06C.20 .06 .33 .13 .32 .26C.31 .41 .16 .46 0 .46C-.16 .46 -.31 .41 -.32 .26C-.33 .13 -.20 .06 0 .06Z', cGrad(g, -.2, .06, .2, .46, '#fff6e6', '#f0dcc0', '#c4a27c'), line, .03); for (const k of [-1, 1]) { g.beginPath(); g.ellipse(k * .12, .20, .036, .05, k * .3, 0, 7); g.fillStyle = '#5a4038'; g.fill(); } cPath(g, 'M-.13 .32Q0 .405 .13 .32', null, '#5a4038', .028);
});
FMP[1] = inCell(g => {                   // pig
  const line = '#8a2a50', p = ['#ffd9e4', '#ff9fbd', '#e06a94'];
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1); cPath(g, 'M.11 -.27C.18 -.42 .32 -.46 .42 -.42C.45 -.28 .42 -.14 .33 -.06Z', cGrad(g, .1, -.4, .4, -.1, ...p), line, .03); cPath(g, 'M.22 -.28C.27 -.36 .33 -.37 .37 -.36C.38 -.27 .36 -.19 .31 -.14Z', '#e06a94'); g.restore(); }
  cPath(g, 'M0 -.32C.26 -.32 .43 -.14 .43 .07C.43 .31 .23 .43 0 .43C-.23 .43 -.43 .31 -.43 .07C-.43 -.14 -.26 -.32 0 -.32Z', cBall(g, 0, .05, .44, ...p), line, .03);
  for (const k of [-1, 1]) { cDot(g, k * .185, -.055, .045, '#2e1220'); cDot(g, k * .185 - .014, -.072, .015, '#ffffff'); cDot(g, k * .30, .10, .055, 'rgba(255,90,130,.45)'); }
  g.beginPath(); g.ellipse(0, .115, .165, .115, 0, 0, 7); g.fillStyle = cGrad(g, 0, 0, 0, .23, '#ffc0d2', '#f27fa4'); g.fill(); g.strokeStyle = line; g.lineWidth = .026; g.stroke(); for (const k of [-1, 1]) { g.beginPath(); g.ellipse(k * .06, .115, .028, .048, 0, 0, 7); g.fillStyle = line; g.fill(); } cPath(g, 'M-.12 .275Q0 .36 .12 .275', null, line, .026); cPath(g, 'M-.27 -.16Q-.20 -.24 -.10 -.265', null, 'rgba(255,255,255,.8)', .032);
}, 0, .015);
FMP[2] = inCell(g => {                   // rooster
  const line = '#5a2400';
  for (const [d, c] of [['M-.16 .10C-.28 -.02 -.46 -.10 -.47 -.34C-.34 -.32 -.20 -.20 -.10 -.02Z', '#1f8a7a'], ['M-.16 .14C-.32 .10 -.48 .06 -.48 -.12C-.36 -.14 -.20 -.06 -.10 .06Z', '#2f5fc8'], ['M-.14 .20C-.28 .22 -.44 .22 -.48 .08C-.36 .04 -.20 .04 -.08 .12Z', '#1f8a7a']]) cPath(g, d, c, '#0a2c34', .026);
  for (const x of [-.03, .10]) { cPath(g, `M${x} .30V.44M${x - .06} .46L${x} .43L${x + .07} .46`, null, line, .06); cPath(g, `M${x} .30V.44M${x - .06} .46L${x} .43L${x + .07} .46`, null, '#ffb52e', .03); }
  cPath(g, 'M.08 -.30C.03 -.36 .05 -.44 .11 -.40C.12 -.48 .20 -.48 .20 -.41C.26 -.47 .32 -.41 .28 -.33Z', '#e8283a', '#5a0616', .024);
  cPath(g, 'M-.20 .06C-.10 -.02 .02 -.06 .05 -.18C.06 -.30 .14 -.36 .21 -.36C.31 -.35 .34 -.26 .31 -.17C.36 -.04 .36 .10 .28 .22C.20 .34 .02 .36 -.10 .30C-.22 .25 -.26 .14 -.20 .06Z', cGrad(g, .1, -.35, .0, .3, '#ffd98a', '#f08a2c', '#a8460c'), line, .03);
  cPath(g, 'M-.14 .08C-.03 .02 .13 .06 .14 .15C.10 .27 -.08 .27 -.14 .08Z', '#8a3a0c', line, .024); cPath(g, 'M.31 -.27L.45 -.215L.31 -.17Z', '#ffd93d', line, .022); cPath(g, 'M.27 -.16C.33 -.14 .33 -.02 .28 -.02C.23 -.03 .24 -.12 .27 -.16Z', '#e8283a', '#5a0616', .02); cDot(g, .215, -.255, .033, '#17100a'); cDot(g, .205, -.267, .011, '#ffffff'); cPath(g, 'M.08 -.10Q.13 -.06 .19 -.09M.06 -.02Q.13 .02 .21 -.02', null, 'rgba(255,245,215,.75)', .022);
}, 0.027, -0.009);
FMP[3] = inCell(g => {                   // barn
  const line = '#4e0a08';
  cPath(g, 'M-.36 .45V-.09L-.24 -.31L0 -.44L.24 -.31L.36 -.09V.45Z', cGrad(g, -.3, -.4, .3, .4, '#ff7a66', '#d42a22', '#96120f'), line, .032); for (const x of [-.27, -.18, .18, .27]) cPath(g, `M${x} -.05V.43`, null, 'rgba(78,10,8,.35)', .016);
  cPath(g, 'M-.43 -.05L-.29 -.33L0 -.47L.29 -.33L.43 -.05', null, line, .115); cPath(g, 'M-.43 -.05L-.29 -.33L0 -.47L.29 -.33L.43 -.05', null, '#f4efe4', .06);
  cPath(g, 'M-.085 -.25H.085V-.10H-.085Z', '#5a2408', '#fffaf0', .036); cPath(g, 'M-.075 -.13L-.02 -.17L.03 -.13L.075 -.16V-.105H-.075Z', '#ffd24a');
  cPath(g, 'M-.20 .02H.20V.44H-.20Z', '#b81f1a', '#fffaf0', .042); cPath(g, 'M0 .02V.44M-.19 .03L-.01 .43M-.19 .43L-.01 .03M.19 .03L.01 .43M.19 .43L.01 .03', null, '#fffaf0', .03); cPath(g, 'M-.22 -.02H.22V.46H-.22Z', null, line, .016);
}, 0, .01);
FMP[4] = inCell(g => {                   // tractor
  const line = '#0d3d18', c = ['#a6ee8a', '#3fae48', '#1a6e30'];
  cPath(g, 'M-.36 -.06V-.30', null, '#1c232b', .075); cPath(g, 'M-.36 -.06V-.29', null, '#a9b8c6', .034);
  cPath(g, 'M.0 -.02L.03 -.36H.31L.36 .06H.02Z', 'rgba(200,236,255,.85)', line, .03); cPath(g, 'M-.04 -.40H.37', null, line, .10); cPath(g, 'M-.03 -.40H.36', null, '#3fae48', .052); cPath(g, 'M.08 -.28L.06 -.10', null, '#ffffff', .03);
  cPath(g, 'M-.47 .20V-.02Q-.47 -.09 -.40 -.09H.06V-.02H.40V.20Z', cGrad(g, 0, -.1, 0, .2, ...c), line, .03); cPath(g, 'M-.40 -.03H-.10', null, 'rgba(245,255,235,.8)', .028); for (const y of [.04, .10]) cPath(g, `M-.38 ${y}H-.20`, null, line, .022); cDot(g, -.45, .02, .036, '#ffe45a', line, .016);
  for (const [x, y, r] of [[.21, .19, .255], [-.31, .29, .155]]) { cDot(g, x, y, r, '#2a2e38', '#0b0d11', .028); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; cPath(g, `M${x + Math.cos(a) * r * .80} ${y + Math.sin(a) * r * .80}L${x + Math.cos(a) * r * .97} ${y + Math.sin(a) * r * .97}`, null, '#6b7482', .028); } cDot(g, x, y, r * .56, '#ffd93d', '#5f3a00', .022); cDot(g, x, y, r * .2, '#a86a08', '#5f3a00', .014); }
}, 0, .0);
FMP[5] = inCell(g => {                   // milk can
  const line = '#2c4258', c = ['#ffffff', '#bfd4e6', '#7391ad'];
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1); cPath(g, 'M.17 -.20C.33 -.24 .36 -.06 .25 -.02', null, line, .085); cPath(g, 'M.17 -.20C.33 -.24 .36 -.06 .25 -.02', null, '#bfd4e6', .04); g.restore(); }
  cPath(g, 'M-.13 -.36V-.20C-.13 -.10 -.28 -.08 -.28 .06V.39Q-.28 .46 -.21 .46H.21Q.28 .46 .28 .39V.06C.28 -.08 .13 -.10 .13 -.20V-.36Z', cGrad(g, -.28, 0, .28, 0, ...c), line, .032); cPath(g, 'M-.175 -.44H.175Q.21 -.44 .21 -.40Q.21 -.355 .175 -.355H-.175Q-.21 -.355 -.21 -.40Q-.21 -.44 -.175 -.44Z', cGrad(g, -.2, 0, .2, 0, ...c), line, .028); cPath(g, 'M-.05 -.445V-.485H.05V-.445', null, line, .035);
  cPath(g, 'M-.28 .06H.28M-.28 .37H.28', null, 'rgba(44,66,88,.6)', .022); cPath(g, 'M0 .11C.05 .18 .09 .22 .09 .265C.09 .32 .05 .345 0 .345C-.05 .345 -.09 .32 -.09 .265C-.09 .22 -.05 .18 0 .11Z', '#ffffff', '#3f7fc4', .024); cPath(g, 'M-.20 .11V.32M-.075 -.31V-.20', null, '#ffffff', .036);
});

/* ---------- New Year's ---------- */
const NYP = SYMBOLSETS.newyear.paint;
NYP[0] = inCell(g => {                   // champagne bottle
  g.rotate(.42); const line = '#0a3320';
  cPath(g, 'M-.05 -.36H.05V-.29H-.05Z', '#e2b070', '#5a3208', .022);
  cPath(g, 'M-.055 -.29H.055V-.16C.055 -.09 .165 -.05 .165 .08V.42Q.165 .48 .105 .48H-.105Q-.165 .48 -.165 .42V.08C-.165 -.05 -.055 -.09 -.055 -.16Z', cGrad(g, -.16, 0, .16, 0, '#8fe0a0', '#2c8f58', '#0f4a2e'), line, .032);
  cPath(g, 'M-.06 -.30H.06V-.145Q.0 -.115 -.06 -.145Z', cGrad(g, -.06, 0, .06, 0, '#fff0ae', '#eab42c'), '#6b4300', .022); cPath(g, 'M-.165 .13H.165V.34H-.165Z', '#fffaf0', line, .02); star5(g, 0, .235, .075, '#f0b429', '#6b4300', .012); cPath(g, 'M-.115 .07C-.11 .02 -.08 -.02 -.05 -.05', null, 'rgba(240,255,245,.8)', .03);
  for (const [x, y, r] of [[-.12, -.42, .042], [.10, -.44, .034], [.0, -.47, .026], [.17, -.35, .024], [-.17, -.33, .022]]) cDot(g, x, y, r, '#fff6cf', '#c9921a', .014);
});
NYP[1] = inCell(g => {                   // midnight clock -- a mantel clock: a round one was the disco ball
  const line = '#5a3208', c = ['#fff0ae', '#eeb530', '#a86c0a'];
  cDot(g, 0, -.445, .04, c[1], line, .022); cPath(g, 'M-.33 .34V-.08C-.33 -.29 -.18 -.42 0 -.42C.18 -.42 .33 -.29 .33 -.08V.34Z', cGrad(g, -.3, -.4, .3, .3, ...c), line, .032);
  cPath(g, 'M-.42 .33H.42V.46H-.42Z', cGrad(g, 0, .33, 0, .46, '#ffe28a', '#b87a10'), line, .03); cDot(g, 0, -.075, .245, cGrad(g, -.2, -.3, .2, .15, '#ffffff', '#e9eef6'), line, .026);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, q = i % 3 ? .20 : .18; cPath(g, `M${Math.sin(a) * q} ${-.075 - Math.cos(a) * q}L${Math.sin(a) * .218} ${-.075 - Math.cos(a) * .218}`, null, '#2a2650', i % 3 ? .014 : .028); }
  cPath(g, 'M0 -.075L-.022 -.255', null, '#2a2650', .026); cPath(g, 'M0 -.075L-.062 -.19', null, '#d3227f', .036); cDot(g, 0, -.075, .03, '#2a2650'); star5(g, 0, .245, .07, '#ffffff', line, .014); cPath(g, 'M-.275 .22V-.08C-.27 -.2 -.21 -.3 -.13 -.34', null, 'rgba(255,255,255,.7)', .026);
});
NYP[2] = inCell(g => {                   // party horn
  g.scale(-1, 1);                        // blown toward the left, away from the glasses
  g.scale(.95, .95);
  g.rotate(-.42); const line = '#6e0a4a', d = 'M-.42 -.04L.30 -.215Q.36 0 .30 .215L-.42 .04Z';
  for (const [a, c] of [[-.75, '#ffe45a'], [-.32, '#5fe0ff'], [.12, '#ffe45a'], [.55, '#8dff9a']]) cPath(g, `M.32 ${a * .22}C.38 ${a * .22 - .05} .40 ${a * .30 + .05} .48 ${a * .34}`, null, '#2a1640', .062); for (const [a, c] of [[-.75, '#ffe45a'], [-.32, '#5fe0ff'], [.12, '#ffe45a'], [.55, '#8dff9a']]) cPath(g, `M.32 ${a * .22}C.38 ${a * .22 - .05} .40 ${a * .30 + .05} .48 ${a * .34}`, null, c, .034);
  cPath(g, d, cGrad(g, 0, -.2, 0, .2, '#ff9ad2', '#ff4fa8', '#b8146c'), line, .032); g.save(); g.clip(new Path2D(d)); for (const x of [-.20, .0, .20]) cPath(g, `M${x - .04} -.3L${x + .04} -.3L${x - .02} .3L${x - .10} .3Z`, '#fff3c8'); cPath(g, 'M-.42 .05L.34 .24V.08L-.42 .0Z', 'rgba(90,10,60,.2)'); g.restore(); cPath(g, d, null, line, .032);
  g.beginPath(); g.ellipse(.305, 0, .05, .22, 0, 0, 7); g.fillStyle = '#7a1250'; g.fill(); g.strokeStyle = '#ffe45a'; g.lineWidth = .028; g.stroke(); cPath(g, 'M-.50 -.05H-.40V.05H-.50Z', '#ffe45a', line, .026);
}, 0.014, 0.101);
NYP[3] = inCell(g => {                   // disco ball
  const line = '#3a2f66', Y = .08, R = .37;
  cPath(g, 'M0 -.49V-.33', null, line, .05); cPath(g, 'M0 -.49V-.33', null, '#dfe6ed', .02); cPath(g, 'M-.07 -.36H.07V-.27H-.07Z', '#c3cad8', line, .024);
  cDot(g, 0, Y, R, cBall(g, 0, Y, R, '#ffffff', '#b6b2e6', '#5a4f9c'), line, .032); g.save(); g.beginPath(); g.arc(0, Y, R - .014, 0, 7); g.clip();
  const C = ['#ff8fd0', '#8deeff', '#ffffff', '#ffe98c', '#c9b3ff']; for (let r = -3; r < 4; r++) { const y = Y + r * .108, w = Math.sqrt(Math.max(0, R * R - (r * .108) ** 2)); for (let i = -3; i < 4; i++) { const x = Math.sin(i * .44) * w, h = (r * 3 + i * 5 + 40) % 7; if (h < 5 && h !== 3) { g.globalAlpha = h === 2 ? .95 : .6; cPath(g, `M${x - .036 * Math.cos(i * .44)} ${y - .036}h${.072 * Math.cos(i * .44)}v.072h${-.072 * Math.cos(i * .44)}Z`, C[h]); } } } g.globalAlpha = 1;
  g.strokeStyle = 'rgba(58,47,102,.55)'; g.lineWidth = .014; for (let r = -3; r < 3; r++) { const y = Y + .054 + r * .108; g.beginPath(); g.moveTo(-R, y); g.lineTo(R, y); g.stroke(); } for (let i = -3; i < 3; i++) { g.beginPath(); g.ellipse(0, Y, Math.abs(Math.sin((i + .5) * .44)) * R, R, 0, i < 0 ? Math.PI / 2 : -Math.PI / 2, i < 0 ? Math.PI * 1.5 : Math.PI / 2); g.stroke(); } g.restore();
  for (const [x, y, q] of [[-.17, -.09, .12], [.25, .24, .08]]) cPath(g, `M${x} ${y - q}L${x + q * .2} ${y - q * .2}L${x + q} ${y}L${x + q * .2} ${y + q * .2}L${x} ${y + q}L${x - q * .2} ${y + q * .2}L${x - q} ${y}L${x - q * .2} ${y - q * .2}Z`, '#ffffff');
}, 0.003, 0.025);
NYP[4] = inCell(g => {                   // firework
  g.lineCap = 'round'; const C = ['#5fc0ff', '#ffe45a', '#5fc0ff', '#ff8f5a'];
  for (const [w, k] of [[.085, 1], [.046, 0]]) for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, q = i % 2 ? .33 : .43; cPath(g, `M${Math.cos(a) * .13} ${Math.sin(a) * .13}L${Math.cos(a) * q} ${Math.sin(a) * q}`, null, k ? '#0a2350' : C[i % 4], w); if (!k) cDot(g, Math.cos(a) * q, Math.sin(a) * q, i % 2 ? .034 : .044, i % 2 ? '#ffffff' : C[i % 4], '#0a2350', .016); }
  cDot(g, 0, 0, .085, cBall(g, 0, 0, .085, '#ffffff', '#fff3a0', '#ffc21f'), '#0a2350', .018);
});
NYP[5] = inCell(g => {                   // champagne glasses
  const line = '#8a7a4a';
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1); g.translate(.235, .03); g.rotate(-.30);
    cPath(g, 'M0 .10V.40', null, line, .07); cPath(g, 'M0 .10V.40', null, '#f4f8fb', .032); cPath(g, 'M-.115 .43Q0 .36 .115 .43Z', '#f4f8fb', line, .026);
    const d = 'M-.125 -.40H.125C.145 -.18 .13 .04 0 .13C-.13 .04 -.145 -.18 -.125 -.40Z'; cPath(g, d, 'rgba(236,246,252,.55)', line, .03); cPath(g, 'M-.118 -.27H.118C.125 -.12 .10 .02 0 .095C-.10 .02 -.125 -.12 -.118 -.27Z', cGrad(g, -.1, -.3, .1, .1, '#fff6c0', '#ffd65c', '#e8a51c')); cPath(g, 'M-.115 -.275H.115', null, '#ffffff', .032); for (const [x, y] of [[-.03, -.17], [.04, -.09], [-.02, -.02], [.055, -.20]]) cDot(g, x, y, .016, '#ffffff'); cPath(g, d, null, line, .026); cPath(g, 'M-.075 -.33V-.12', null, 'rgba(255,255,255,.85)', .024); g.restore(); }
  for (const [x, y, q] of [[0, -.45, .062], [-.10, -.40, .034], [.10, -.40, .034]]) if (q) star5(g, x, y, q, '#ffe45a', '#8a6200', .014);
}, 0, .02);

/* ---------- Art Studio ---------- */
const ASP = SYMBOLSETS.studio.paint;
ASP[0] = inCell(g => {                   // palette
  g.rotate(-.18); g.scale(1, .84);     // a flat oval, clear of the easel
  const line = '#5a3208';
  g.beginPath(); g.ellipse(.17, .19, .082, .066, -.4, 0, 7); const hole = new Path2D(); hole.ellipse(.17, .19, .082, .066, -.4, 0, Math.PI * 2);
  const p = new Path2D('M-.02 -.40C.28 -.42 .48 -.24 .46 -.02C.45 .12 .36 .12 .32 .20C.29 .28 .34 .34 .24 .39C.02 .46 -.46 .34 -.46 -.02C-.46 -.24 -.28 -.39 -.02 -.40Z'); p.addPath(hole);
  g.fillStyle = cGrad(g, -.4, -.4, .4, .4, '#ffe2ac', '#e0a558', '#a86a24'); g.fill(p, 'evenodd'); g.strokeStyle = line; g.lineWidth = .032; g.stroke(p);
  for (const [x, y, r, a, b] of [[-.29, .04, .085, '#ff9b92', '#e02a3a'], [-.21, -.18, .085, '#ffe98c', '#f5b81c'], [.01, -.27, .085, '#a5ee8a', '#36a848'], [.23, -.20, .08, '#9fd2ff', '#2f7fe6'], [-.17, .23, .085, '#e0b8ff', '#8a3fd8']]) { cDot(g, x, y, r, cBall(g, x, y, r, a, b, b), line, .022); cDot(g, x - r * .32, y - r * .36, r * .2, 'rgba(255,255,255,.9)'); }
  cPath(g, 'M-.39 -.13C-.35 -.24 -.25 -.32 -.14 -.345', null, 'rgba(255,255,255,.8)', .028);
});
ASP[1] = inCell(g => {                   // paint tube
  g.rotate(.52); const line = '#0c2a63', st = ['#ffffff', '#c3ced9', '#7f8e9d'];
  cPath(g, 'M-.20 -.48H.20V-.39H-.20Z', cGrad(g, -.2, 0, .2, 0, ...st), '#2c3947', .028); cPath(g, 'M-.20 -.39H.20L.165 .20Q.10 .26 .07 .26H-.07Q-.10 .26 -.165 .20Z', cGrad(g, -.2, 0, .2, 0, '#ffffff', '#e3eaf1', '#9fb0c0'), '#2c3947', .032);
  cPath(g, 'M-.19 -.24H.19L.172 .06H-.172Z', cGrad(g, -.19, 0, .19, 0, '#7fc0ff', '#2f7fe6', '#1a4fa8'), line, .022); cPath(g, 'M-.10 -.14H.10M-.10 -.05H.04', null, '#ffffff', .032); cPath(g, 'M-.075 .26H.075V.345H-.075Z', cGrad(g, -.07, 0, .07, 0, ...st), '#2c3947', .026);
  cPath(g, 'M-.045 .35C-.12 .38 -.12 .47 -.03 .47C.05 .49 .13 .45 .10 .39C.08 .36 .05 .36 .045 .35Z', '#2f7fe6', line, .024); cPath(g, 'M-.145 -.34L-.125 .14', null, 'rgba(255,255,255,.75)', .026);
}, -0.049, 0.036);
ASP[2] = inCell(g => {                   // crayon
  const line = '#6b0f12', c = ['#ff9b80', '#ee4430', '#a81c14'];
  cPath(g, 'M-.055 -.48H.055L.11 -.31H-.11Z', cGrad(g, -.1, 0, .1, 0, ...c), line, .03); cPath(g, 'M-.145 -.31H.145V.42Q.145 .47 .10 .47H-.10Q-.145 .47 -.145 .42Z', cGrad(g, -.14, 0, .14, 0, ...c), line, .032);
  cPath(g, 'M-.145 -.22H.145V.36H-.145Z', cGrad(g, -.14, 0, .14, 0, '#ffd2a8', '#ff8f5a', '#d85a2c'), line, .02); cPath(g, 'M-.145 -.165H.145M-.145 .305H.145', null, '#3a1008', .026); g.beginPath(); g.ellipse(0, .07, .085, .165, 0, 0, 7); g.fillStyle = '#3a1008'; g.fill(); cPath(g, 'M0 -.03V.17M-.03 .0V.14M.03 .0V.14', null, '#ffb080', .016); cPath(g, 'M-.10 -.26V.40', null, 'rgba(255,255,255,.5)', .026);
}, 0, 0);
ASP[3] = inCell(g => {                   // paintbrush
  g.scale(1, -1);                        // bristles down, on the paper
  g.rotate(.66); const line = '#0c3f36';
  cPath(g, 'M-.05 .02H.05C.085 .18 .055 .34 .025 .46Q0 .50 -.025 .46C-.055 .34 -.085 .18 -.05 .02Z', cGrad(g, -.06, 0, .06, 0, '#a8f5e0', '#2fb89a', '#0f6b58'), line, .028); cDot(g, 0, .42, .014, line);
  cPath(g, 'M-.075 -.13H.075L.055 .04H-.055Z', cGrad(g, -.07, 0, .07, 0, '#ffffff', '#c3ced9', '#7f8e9d'), '#2c3947', .026); cPath(g, 'M-.068 -.07H.068M-.062 -.02H.062', null, '#5d6b78', .016);
  cPath(g, 'M-.075 -.13C-.15 -.24 -.12 -.34 -.05 -.40C-.02 -.43 .0 -.46 .01 -.49C.08 -.42 .15 -.28 .075 -.13Z', cGrad(g, -.1, -.4, .1, -.1, '#f0c080', '#b87430'), '#5a2f0c', .028); cPath(g, 'M-.125 -.25C-.12 -.34 -.09 -.37 -.05 -.40C-.02 -.43 .0 -.46 .01 -.49C.07 -.43 .12 -.35 .115 -.25C.07 -.21 .05 -.27 .01 -.23C-.03 -.19 -.07 -.26 -.125 -.25Z', cGrad(g, -.1, -.45, .1, -.2, '#ff9ad8', '#e0359a'), '#6e0a4a', .024); cPath(g, 'M-.06 -.33Q-.03 -.38 .0 -.41', null, '#ffffff', .022);
});
ASP[4] = inCell(g => {                   // easel
  g.scale(.97, .97);
  const line = '#4a2408', wd = '#d9954a';
  for (const d of ['M-.12 .10L-.30 .46', 'M.12 .10L.30 .46', 'M0 -.30V-.47M0 .10V.40']) { cPath(g, d, null, line, .085); cPath(g, d, null, wd, .042); }
  cPath(g, 'M-.40 -.38H.40V.19H-.40Z', cGrad(g, -.4, -.4, .4, .2, '#fff3d6', '#f0dcae'), line, .032); g.save(); g.clip(new Path2D('M-.345 -.325H.345V.135H-.345Z'));
  g.fillStyle = cGrad(g, 0, -.33, 0, .05, '#6cc0ff', '#d9f2ff'); g.fillRect(-.4, -.4, .8, .6); cDot(g, .20, -.21, .075, '#ffd93d', '#c98a00', .014); cPath(g, 'M-.42 .10L-.17 -.17L.03 .06L.12 -.03L.40 .16Z', '#8a78c8', '#4a3a8a', .016); cPath(g, 'M-.4 .06Q-.1 -.03 .12 .06T.4 .04V.2H-.4Z', '#5fc24b', '#237a34', .016); g.restore(); cPath(g, 'M-.345 -.325H.345V.135H-.345Z', null, line, .018);
  cPath(g, 'M-.44 .20H.44V.27H-.44Z', cGrad(g, 0, .2, 0, .27, '#f3bd78', '#b87430'), line, .028);
});
ASP[5] = inCell(g => {                   // paint can
  const line = '#33404d';
  cPath(g, 'M-.33 -.15C-.36 -.56 .36 -.56 .33 -.15', null, line, .06); cPath(g, 'M-.33 -.15C-.36 -.56 .36 -.56 .33 -.15', null, '#dfe6ed', .026);
  cPath(g, 'M-.34 -.17V.36C-.34 .43 -.18 .47 0 .47C.18 .47 .34 .43 .34 .36V-.17Z', cGrad(g, -.34, 0, .34, 0, '#ffffff', '#c3ced9', '#7f8e9d'), line, .032); cPath(g, 'M-.34 .05C-.2 .12 .2 .12 .34 .05V.29C.2 .36 -.2 .36 -.34 .29Z', '#5a3a9c', line, .018); star5(g, 0, .215, .08, '#ffffff');
  g.beginPath(); g.ellipse(0, -.17, .34, .095, 0, 0, 7); g.fillStyle = '#e8eef3'; g.fill(); g.strokeStyle = line; g.lineWidth = .028; g.stroke(); g.beginPath(); g.ellipse(0, -.17, .285, .068, 0, 0, 7); g.fillStyle = cGrad(g, -.3, 0, .3, 0, '#ffee80', '#ffc61a'); g.fill(); g.strokeStyle = '#8a5a00'; g.lineWidth = .018; g.stroke();
  cPath(g, 'M-.31 -.12C-.31 -.02 -.30 .08 -.25 .08C-.20 .08 -.21 -.01 -.17 -.01C-.12 -.01 -.14 .21 -.08 .21C-.02 .21 -.05 .03 .0 .02C.05 .02 .03 .10 .08 .09C.12 .08 .10 -.04 .11 -.08Z', cGrad(g, 0, -.1, 0, .2, '#ffe04a', '#f5b010'), '#8a5a00', .022); cPath(g, 'M-.26 -.03V.02', null, 'rgba(255,255,255,.85)', .024);
}, 0, .0);

/* ---------- St. Patrick's Day ---------- */
const SPP = SYMBOLSETS.stpat.paint;
SPP[0] = inCell(g => {                   // pot of gold
  const line = '#0d1115', rim = '#a9b8c6';
  for (const [x, y] of [[-.22, -.20], [.22, -.20], [-.08, -.28], [.10, -.29], [0, -.38], [-.17, -.31], [.19, -.31], [-.11, -.17], [.12, -.18], [.0, -.235]]) { g.beginPath(); g.ellipse(x, y, .12, .088, x, 0, 7); g.fillStyle = cGrad(g, x - .1, y - .08, x + .1, y + .08, '#fff3a6', '#ffc926', '#d68c06'); g.fill(); g.strokeStyle = '#6b4300'; g.lineWidth = .022; g.stroke(); g.beginPath(); g.ellipse(x, y, .07, .048, x, 0, 7); g.lineWidth = .012; g.stroke(); }
  for (const x of [-.24, .24]) { cPath(g, `M${x} .34L${x * 1.18} .465`, null, line, .10); cPath(g, `M${x} .34L${x * 1.18} .465`, null, '#5d6b78', .045); }
  cPath(g, 'M-.35 -.10C-.48 .08 -.45 .41 0 .41C.45 .41 .48 .08 .35 -.10Z', cGrad(g, -.35, -.1, .35, .4, '#7d8d9c', '#414d59', '#1f262d'), line, .05); cPath(g, 'M-.35 -.10C-.48 .08 -.45 .41 0 .41C.45 .41 .48 .08 .35 -.10Z', null, rim, .018); cPath(g, 'M-.40 -.12H.40V-.03H-.40Z', cGrad(g, 0, -.12, 0, -.03, '#8d9dac', '#4a5764'), rim, .022);
  cPath(g, 'M-.31 .06C-.33 .15 -.30 .23 -.23 .29', null, 'rgba(230,242,255,.6)', .036); for (const [x, y] of [[-.055, .145], [.055, .145], [0, .07]]) cDot(g, x, y + .02, .062, '#5fd06a'); cPath(g, 'M0 .17Q.01 .25 .04 .28', null, '#5fd06a', .03);
});
SPP[1] = inCell(g => {                   // rainbow
  const C = ['#f0384a', '#ff9428', '#ffdf3a', '#4fcf5a', '#3f9cf5', '#9a5cf0'], w = .058, Y = .23; g.lineCap = 'butt';
  g.beginPath(); g.arc(0, Y, .27, Math.PI, 0); g.strokeStyle = '#2a1a4a'; g.lineWidth = w * 6 + .05; g.stroke(); C.forEach((c, i) => { g.beginPath(); g.arc(0, Y, .27 + (2.5 - i) * w, Math.PI, 0); g.strokeStyle = c; g.lineWidth = w + .004; g.stroke(); });
  g.beginPath(); g.arc(0, Y, .385, Math.PI * 1.18, Math.PI * 1.42); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = .02; g.lineCap = 'round'; g.stroke();
  for (const k of [-1, 1]) { g.save(); g.translate(k * .285, .25); g.scale(k, 1); cPath(g, 'M-.17 .11C-.24 .08 -.23 -.03 -.14 -.03C-.13 -.13 .0 -.16 .06 -.08C.15 -.12 .22 -.03 .19 .04C.23 .09 .18 .13 .13 .12H-.12Z', cGrad(g, 0, -.12, 0, .12, '#ffffff', '#cfe0f2'), '#46608a', .028); g.restore(); }
}, 0.003, -0.071);
SPP[2] = inCell(g => {                   // leprechaun hat
  const line = '#05331a', c = ['#8df0a0', '#25a34e', '#0c5a2c'], d = 'M-.27 .21L-.24 -.38Q0 -.46 .24 -.38L.27 .21Z';
  cPath(g, d, cGrad(g, -.25, 0, .25, 0, ...c), line, .032); cPath(g, 'M-.18 -.31L-.20 -.04', null, 'rgba(235,255,240,.75)', .032); cPath(g, 'M-.258 .0Q0 .07 .258 .0L.27 .19Q0 .26 -.27 .19Z', cGrad(g, 0, 0, 0, .22, '#4a3018', '#1f1206'), line, .022);
  cPath(g, 'M-.48 .21C-.44 .14 -.34 .14 -.26 .17Q0 .25 .26 .17C.34 .14 .44 .14 .48 .21C.44 .36 .22 .41 0 .41C-.22 .41 -.44 .36 -.48 .21Z', cGrad(g, 0, .14, 0, .41, '#5fd882', '#1c8a40', '#0c5a2c'), line, .032); cPath(g, 'M-.085 .025H.085V.205H-.085Z', null, '#5a3200', .072); cPath(g, 'M-.085 .025H.085V.205H-.085Z', null, '#ffd93d', .04); cPath(g, 'M-.03 .115H.05', null, '#ffd93d', .026);
});
SPP[3] = inCell(g => {                   // harp
  const line = '#6b4300', gold = cGrad(g, -.3, -.4, .3, .4, '#fff3b0', '#f7c02f', '#b87a08'); g.lineCap = 'round'; g.lineJoin = 'round';
  // every string runs down to the sound box, wherever its curve has got to
  const box = x => { let t = 0; const at = (a, b, c, d) => ((1 - t) ** 3) * a + 3 * t * ((1 - t) ** 2) * b + 3 * t * t * (1 - t) * c + t ** 3 * d; while (t < 1 && at(.34, .33, .08, -.22) > x) t += .01; return at(-.25, .02, .30, .38); };
  for (let i = 0; i < 6; i++) { const x = -.155 + i * .076, d = `M${x} ${-.24 + Math.sin(i * .62) * .055}V${box(x).toFixed(3)}`; cPath(g, d, null, '#6b4300', .034); cPath(g, d, null, '#ffffff', .017); }
  const fr = new Path2D('M-.24 .37V-.36M-.24 -.36C-.14 -.46 -.06 -.24 .10 -.23C.22 -.22 .27 -.36 .37 -.30C.42 -.26 .38 -.20 .33 -.22M.34 -.25C.33 .02 .08 .30 -.22 .38'); g.strokeStyle = line; g.lineWidth = .125; g.stroke(fr); g.strokeStyle = gold; g.lineWidth = .07; g.stroke(fr);
  cDot(g, -.24, -.39, .062, '#ffe27a', line, .024); cPath(g, 'M-.36 .40H.02', null, line, .11); cPath(g, 'M-.355 .40H.015', null, '#f7c02f', .058); cPath(g, 'M-.255 .28V-.24', null, 'rgba(255,255,255,.8)', .02);
}, -0.020, 0.005);
SPP[4] = inCell(g => {                   // shamrock
  const line = '#0c4a1e'; cPath(g, 'M.0 .06C.02 .22 .06 .34 .16 .45', null, line, .11); cPath(g, 'M.0 .06C.02 .22 .06 .34 .16 .45', null, '#4fbf5a', .06);
  for (const a of [0, 2.02, -2.02]) { g.save(); g.translate(0, .035); g.rotate(a); cPath(g, 'M0 0C-.10 -.08 -.25 -.16 -.235 -.31C-.22 -.43 -.07 -.45 0 -.345C.07 -.45 .22 -.43 .235 -.31C.25 -.16 .10 -.08 0 0Z', cGrad(g, -.2, -.4, .2, 0, '#b8f59a', '#4fc45a', '#1a7a38'), line, .03); cPath(g, 'M0 -.05V-.27M0 -.13L-.10 -.23M0 -.13L.10 -.23', null, 'rgba(12,74,30,.45)', .02); cPath(g, 'M-.17 -.29Q-.16 -.36 -.10 -.365', null, 'rgba(255,255,255,.8)', .026); g.restore(); }
}, 0.005, -0.050);
SPP[5] = inCell(g => {                   // fiddle
  g.rotate(.52); const line = '#4e1604';
  cPath(g, 'M-.045 -.40H.045L.04 -.02H-.04Z', '#2a1408', '#120702', .026); cPath(g, 'M-.045 -.40C-.07 -.47 .0 -.50 .035 -.47C.07 -.44 .02 -.40 .0 -.43', null, line, .07); cPath(g, 'M-.045 -.40C-.07 -.47 .0 -.50 .035 -.47C.07 -.44 .02 -.40 .0 -.43', null, '#c4602a', .034); for (const [x, y] of [[-.085, -.375], [.085, -.35], [-.085, -.315]]) cDot(g, x, y, .024, '#c4602a', line, .014);
  cPath(g, 'M0 -.155C.12 -.17 .195 -.12 .185 -.02C.18 .03 .12 .04 .115 .10C.12 .16 .225 .17 .225 .30C.225 .43 .12 .475 0 .475C-.12 .475 -.225 .43 -.225 .30C-.225 .17 -.12 .16 -.115 .10C-.12 .04 -.18 .03 -.185 -.02C-.195 -.12 -.12 -.17 0 -.155Z', cGrad(g, -.2, -.1, .2, .4, '#ffb070', '#d9642a', '#8e2c0c'), line, .032);
  cPath(g, 'M-.033 -.16H.033L.045 .02H-.045Z', '#2a1408'); for (const k of [-1, 1]) cPath(g, `M${k * .10} .10C${k * .06} .13 ${k * .13} .20 ${k * .09} .24`, null, '#2a0c02', .022); cPath(g, 'M-.055 .185H.055', null, '#ffe2b0', .026); cPath(g, 'M-.035 .27H.035L.022 .41H-.022Z', '#2a1408'); cPath(g, 'M-.018 -.38V.29M.0 -.38V.29M.018 -.38V.29', null, 'rgba(255,255,255,.8)', .007); cPath(g, 'M-.145 -.03Q-.15 -.10 -.09 -.12M-.175 .29Q-.17 .22 -.12 .19', null, 'rgba(255,240,215,.8)', .026);
  cPath(g, 'M.33 -.36L.30 .42', null, '#3d1804', .045); cPath(g, 'M.33 -.36L.30 .42', null, '#e8a868', .02); cPath(g, 'M.285 -.33L.255 .38', null, '#ffffff', .012); cPath(g, 'M.33 -.36L.285 -.33M.30 .42L.255 .38', null, '#3d1804', .03);
}, -0.049, -0.025);

/* ---------- Camping ---------- */
const CMP = SYMBOLSETS.camping.paint;
CMP[0] = inCell(g => {                   // tent
  const line = '#07305a';
  cPath(g, 'M-.06 -.44L.05 -.30M.06 -.44L-.05 -.30', null, line, .07); cPath(g, 'M-.06 -.44L.05 -.30M.06 -.44L-.05 -.30', null, '#e2b070', .034);
  cPath(g, 'M0 -.36L.45 .36H-.45Z', cGrad(g, -.4, -.3, .4, .36, '#8ad8ff', '#2f8fe6', '#1558a8'), line, .035);
  g.save(); g.clip(new Path2D('M0 -.36L.45 .36H-.45Z')); cPath(g, 'M0 -.36L-.45 .36H-.30L0 -.20Z', 'rgba(230,248,255,.5)'); cPath(g, 'M-.5 .27H.5V.4H-.5Z', '#0f4484'); g.restore();
  cPath(g, 'M0 -.17L.20 .36H-.20Z', cGrad(g, 0, -.1, 0, .36, '#2a1230', '#5a2a3a'), line, .024); cPath(g, 'M-.10 .36Q0 .20 .10 .36Z', '#ffd98a');
  cPath(g, 'M0 -.17C-.02 .06 -.10 .24 -.27 .36H-.20Q-.02 .22 0 -.17Z', '#bfe8ff', line, .02); cPath(g, 'M0 -.17C.02 .06 .10 .24 .27 .36H.20Q.02 .22 0 -.17Z', '#6abcf4', line, .02);
  cPath(g, 'M0 -.36L.45 .36H-.45Z', null, line, .035); cPath(g, 'M-.45 .36L-.49 .43M.45 .36L.49 .43', null, '#e2b070', .036);
}, 0.003, 0.022);
CMP[1] = inCell(g => {                   // campfire
  const line = '#5a1402', bark = '#2b1206';
  cPath(g, 'M0 -.48C.05 -.34 .22 -.24 .24 -.02C.25 .0 .28 -.05 .27 -.13C.38 .02 .36 .28 .16 .32H-.16C-.36 .28 -.38 .04 -.27 -.12C-.26 -.05 -.22 -.01 -.19 -.03C-.21 -.22 -.05 -.30 0 -.48Z', cGrad(g, 0, -.45, 0, .32, '#ffb02a', '#ff6a14', '#e02c0a'), line, .034);
  cPath(g, 'M.01 -.24C.05 -.12 .16 -.06 .17 .10C.19 .24 .10 .30 0 .30C-.12 .30 -.19 .22 -.17 .09C-.14 .10 -.12 .09 -.11 .06C-.10 -.06 0 -.12 .01 -.24Z', cGrad(g, 0, -.2, 0, .3, '#fff0a0', '#ffc62a')); cPath(g, 'M0 .02C.07 .10 .10 .16 .08 .23C.05 .29 -.05 .29 -.08 .23C-.09 .16 -.04 .12 0 .02Z', '#fffbe0');
  for (const k of [1, -1]) { g.save(); g.translate(0, .335); g.scale(k, 1); g.rotate(.24);
    cPath(g, 'M-.40 -.062H.40V.062H-.40Z', cGrad(g, 0, -.06, 0, .06, '#c47a3c', '#8a4a1c', '#54280c'), bark, .032); cPath(g, 'M-.26 -.02H-.06M.02 .02H.24', null, 'rgba(43,18,6,.7)', .016);
    g.beginPath(); g.ellipse(.40, 0, .042, .064, 0, 0, 7); g.fillStyle = '#f2cf96'; g.fill(); g.strokeStyle = bark; g.lineWidth = .024; g.stroke(); g.beginPath(); g.ellipse(.40, 0, .016, .028, 0, 0, 7); g.lineWidth = .012; g.stroke(); g.restore(); }
});
CMP[2] = inCell(g => {                   // lantern
  const line = '#08301f', body = () => cGrad(g, -.2, 0, .2, 0, '#7fe0b0', '#23a06c', '#0d5a3a');
  cPath(g, 'M-.21 -.17C-.30 -.56 .30 -.56 .21 -.17', null, line, .055); cPath(g, 'M-.21 -.17C-.30 -.56 .30 -.56 .21 -.17', null, '#d8e6e0', .026);
  const f = g.createRadialGradient(0, .05, .02, 0, .05, .27); f.addColorStop(0, '#fffde0'); f.addColorStop(.5, '#ffe27a'); f.addColorStop(1, '#f2a22a');
  cPath(g, 'M-.14 -.16C-.27 -.06 -.27 .16 -.14 .25H.14C.27 .16 .27 -.06 .14 -.16Z', f, '#6b3c04', .03);
  cPath(g, 'M0 -.06C.07 .03 .08 .10 .05 .15C.02 .19 -.04 .19 -.06 .15C-.08 .09 -.03 .06 0 -.06Z', '#ff7a1c'); cPath(g, 'M0 .06C.03 .10 .03 .15 0 .165C-.03 .15 -.03 .11 0 .06Z', '#fffbe0');
  cPath(g, 'M-.205 .04H.205M-.12 -.15C-.20 -.04 -.20 .15 -.12 .25M.12 -.15C.20 -.04 .20 .15 .12 .25', null, 'rgba(8,48,31,.75)', .018); cPath(g, 'M-.155 -.05Q-.19 .04 -.17 .13', null, 'rgba(255,255,255,.95)', .03);
  cPath(g, 'M-.19 -.15H.19L.12 -.24H.075V-.31H-.075V-.24H-.12Z', body(), line, .03); cPath(g, 'M-.17 .24H.17L.25 .36V.44H-.25V.36Z', body(), line, .03); cPath(g, 'M-.15 .29H.02', null, 'rgba(240,255,248,.85)', .024); cDot(g, .27, .33, .038, '#d8e6e0', line, .02);
}, -0.020, 0.020);
CMP[3] = inCell(g => {                   // s'more
  const line = '#5a2c06', cr = (y, h) => cGrad(g, -.4, y, .4, y + h, '#f6c274', '#dc9540', '#b06c1e');
  g.rotate(-.08);
  cPath(g, 'M-.42 .20Q-.42 .17 -.39 .17H.39Q.42 .17 .42 .20V.31Q.42 .35 .38 .35H-.38Q-.42 .35 -.42 .31Z', cr(.17, .18), line, .034); for (const x of [-.27, -.09, .09, .27]) cDot(g, x, .27, .017, '#8a4e12');
  cPath(g, 'M-.40 .07H.40V.15C.40 .20 .33 .20 .32 .16C.30 .23 .22 .27 .20 .17H-.12C-.13 .24 -.22 .24 -.23 .17C-.28 .20 -.40 .20 -.40 .14Z', cGrad(g, 0, .07, 0, .22, '#8a4a22', '#4e2408'), '#2a1002', .026); cPath(g, 'M-.34 .105H-.02', null, 'rgba(255,225,190,.6)', .02);
  cPath(g, 'M-.37 -.11H.37C.45 -.08 .45 .05 .37 .07C.36 .16 .27 .17 .25 .08H.04C.03 .16 -.08 .16 -.09 .08H-.37C-.45 .05 -.45 -.08 -.37 -.11Z', cGrad(g, 0, -.11, 0, .12, '#ffffff', '#f3e6d6'), '#8a6a4a', .026);
  cPath(g, 'M-.42 -.27Q-.42 -.30 -.38 -.30H.38Q.42 -.30 .42 -.27V-.14Q.42 -.10 .38 -.10H-.38Q-.42 -.10 -.42 -.14Z', cr(-.3, .2), line, .034); for (const x of [-.27, -.09, .09, .27]) cDot(g, x, -.20, .02, '#8a4e12'); cPath(g, 'M-.36 -.255H.20', null, 'rgba(255,250,225,.75)', .024); cPath(g, 'M0 -.285V-.115', null, 'rgba(138,78,18,.55)', .014);
}, 0.000, -0.022);
CMP[4] = inCell(g => {                   // sleeping bag, rolled
  const line = '#3c0a4e', c = ['#f3a4ff', '#b445e0', '#6a1c94'];
  g.rotate(-.62); g.scale(.96, .92);
  cPath(g, 'M-.20 -.27H.27C.38 -.27 .46 -.14 .46 .03S.38 .33 .27 .33H-.20Z', cGrad(g, 0, -.27, 0, .33, ...c), line, .036);
  for (const x of [.0, .27]) { cPath(g, `M${x} -.275C${x + .10} -.20 ${x + .10} .26 ${x} .335`, null, line, .10); cPath(g, `M${x} -.27C${x + .10} -.20 ${x + .10} .26 ${x} .33`, null, '#ffd23a', .056); cPath(g, `M${x + .035} .02H${x + .115}V.12H${x + .035}Z`, '#e6eef6', line, .02); }
  g.beginPath(); g.ellipse(-.20, .03, .235, .30, 0, 0, 7); g.fillStyle = cGrad(g, -.4, -.25, 0, .3, '#ffe0a0', '#ffb84a', '#e08a1c'); g.fill(); g.strokeStyle = line; g.lineWidth = .036; g.stroke();
  let p = ''; for (let i = 0; i <= 46; i++) { const t = i / 46, a = t * Math.PI * 5 - 1, r = 1 - t * .93; p += (i ? 'L' : 'M') + (-.20 + Math.cos(a) * .185 * r).toFixed(3) + ' ' + (.03 + Math.sin(a) * .245 * r).toFixed(3); }
  cPath(g, p, null, '#b445e0', .048); cPath(g, p, null, line, .012);
  cPath(g, 'M.13 -.215H.22', null, 'rgba(255,255,255,.8)', .032); cPath(g, 'M-.36 .33C-.48 .36 -.47 .44 -.38 .42', null, '#ffd23a', .028);
}, -0.01, 0);
CMP[5] = inCell(g => {                   // compass
  const line = '#5a3402';
  cDot(g, 0, -.415, .06, null, line, .075); cDot(g, 0, -.415, .06, null, '#ffd66a', .034); cPath(g, 'M-.06 -.36H.06V-.29H-.06Z', '#ffd66a', line, .024);
  cDot(g, 0, .055, .37, cGrad(g, -.3, -.3, .3, .4, '#fff0a8', '#f0b236', '#a86c0a'), line, .034); cDot(g, 0, .055, .29, cBall(g, 0, .055, .29, '#ffffff', '#eaf4f8', '#b8d0dc'), line, .024);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? .245 : .225; cPath(g, `M${Math.cos(a) * q} ${.055 + Math.sin(a) * q}L${Math.cos(a) * .27} ${.055 + Math.sin(a) * .27}`, null, '#33424c', i % 2 ? .016 : .028); }
  g.save(); g.translate(0, .055); g.rotate(.62); cPath(g, 'M0 -.215L.068 0H-.068Z', '#f0384a', '#5a0612', .02); cPath(g, 'M0 .215L.068 0H-.068Z', '#34567a', '#0e2236', .02); cPath(g, 'M0 -.18V0H-.045Z', 'rgba(255,255,255,.45)'); g.restore(); cDot(g, 0, .055, .035, '#ffd66a', line, .018);
  g.beginPath(); g.arc(0, .055, .335, Math.PI * 1.08, Math.PI * 1.42); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = .028; g.stroke();
}, 0.003, 0.036);

/* ---------- Birthday ---------- */
const BDP = SYMBOLSETS.bday.paint;
BDP[0] = inCell(g => {                   // cake
  const line = '#6b1440';
  for (const [x, c] of [[-.12, '#5ac8ff'], [0, '#ffe04a'], [.12, '#7fe07a']]) { cPath(g, `M${x - .024} -.30H${x + .024}V-.14H${x - .024}Z`, c, '#4a1a3a', .02); cPath(g, `M${x} -.46C${x + .05} -.39 ${x + .035} -.325 ${x} -.325C${x - .035} -.325 ${x - .05} -.39 ${x} -.46Z`, '#ffc62a', '#a84a00', .016); cPath(g, `M${x} -.40C${x + .018} -.37 ${x + .014} -.34 ${x} -.34C${x - .014} -.34 ${x - .018} -.37 ${x} -.40Z`, '#fffbe0'); }
  cPath(g, 'M-.25 -.12Q-.25 -.16 -.21 -.16H.21Q.25 -.16 .25 -.12V.11H-.25Z', cGrad(g, -.25, 0, .25, 0, '#ffd0e6', '#ff8fc4', '#d9508e'), line, .032);
  cPath(g, 'M-.25 -.12Q-.25 -.16 -.21 -.16H.21Q.25 -.16 .25 -.12V-.05C.25 0 .17 0 .17 -.05C.17 .03 .08 .03 .08 -.04C.08 -.01 0 -.01 0 -.04C0 .05 -.09 .05 -.09 -.04C-.09 .0 -.17 .0 -.17 -.05C-.17 0 -.25 0 -.25 -.05Z', '#ffffff', line, .02);
  cPath(g, 'M-.39 .12Q-.39 .08 -.35 .08H.35Q.39 .08 .39 .12V.36H-.39Z', cGrad(g, -.4, 0, .4, 0, '#fff0b8', '#ffd05a', '#d99420'), line, .034);
  cPath(g, 'M-.39 .12Q-.39 .08 -.35 .08H.35Q.39 .08 .39 .12V.19C.39 .25 .30 .25 .30 .19C.30 .28 .19 .28 .19 .19C.19 .23 .10 .23 .10 .19C.10 .30 -.02 .30 -.02 .19C-.02 .23 -.11 .23 -.11 .19C-.11 .28 -.21 .28 -.21 .19C-.21 .24 -.30 .24 -.30 .19C-.30 .25 -.39 .25 -.39 .19Z', '#ff7fb8', line, .02); cPath(g, 'M-.33 .125H-.02', null, 'rgba(255,255,255,.8)', .022);
  cPath(g, 'M-.46 .36H.46Q.45 .43 .38 .43H-.38Q-.45 .43 -.46 .36Z', cGrad(g, 0, .36, 0, .43, '#ffffff', '#a9bccd'), '#3a4a5a', .026); for (const [x, c] of [[-.27, '#e0245e'], [-.08, '#2f8ae0'], [.10, '#e0245e'], [.28, '#2f8ae0']]) cDot(g, x, .315, .024, c);
}, 0, .01);
BDP[1] = inCell(g => {                   // balloon
  const line = '#0a2a6b', d = 'M0 -.47C.21 -.47 .31 -.31 .31 -.15C.31 .04 .14 .18 0 .20C-.14 .18 -.31 .04 -.31 -.15C-.31 -.31 -.21 -.47 0 -.47Z';
  cPath(g, 'M0 .24C.09 .30 -.09 .35 0 .41C.05 .44 .03 .46 .0 .49', null, '#1a1030', .05); cPath(g, 'M0 .24C.09 .30 -.09 .35 0 .41C.05 .44 .03 .46 .0 .49', null, '#ffffff', .024);
  cPath(g, 'M0 .18L.065 .27H-.065Z', '#1c6ae0', line, .026); cPath(g, d, cBall(g, 0, -.15, .34, '#d2f0ff', '#46a8ff', '#1550c4'), line, .034);
  g.beginPath(); g.ellipse(-.14, -.29, .055, .095, .5, 0, 7); g.fillStyle = 'rgba(255,255,255,.92)'; g.fill(); cDot(g, -.20, -.15, .024, 'rgba(255,255,255,.8)'); cPath(g, 'M.22 -.05C.18 .04 .12 .09 .04 .125', null, 'rgba(190,228,255,.6)', .028);
});
BDP[2] = inCell(g => {                   // party hat
  g.rotate(.14); const line = '#3a0f5e', d = 'M0 -.35L.30 .34Q0 .45 -.30 .34Z';
  cPath(g, d, cGrad(g, -.3, 0, .3, 0, '#c58aff', '#8a3ee8', '#5a1cae'), line, .035);
  g.save(); g.clip(new Path2D(d)); for (const y of [-.08, .13, .34]) { cPath(g, `M-.4 ${y}Q0 ${y + .13} .4 ${y - .06}`, null, '#ffe04a', .065); } g.restore();
  for (const [x, y, r] of [[-.02, -.105, .026], [-.09, .13, .034], [.10, .10, .032], [.0, .285, .034], [-.17, .29, .028], [.17, .27, .03]]) cDot(g, x, y - .03, r, '#6ff0d8');
  cPath(g, 'M-.05 -.18L-.22 .27', null, 'rgba(255,255,255,.6)', .03); cPath(g, d, null, line, .035);
  for (let i = 0; i < 9; i++) { const a = i * Math.PI * 2 / 9; cDot(g, Math.cos(a) * .065, -.38 + Math.sin(a) * .065, .045, i % 2 ? '#ff7fb8' : '#ffc0de', '#8a1450', .014); } cDot(g, 0, -.38, .07, '#ff9acb');
}, 0.048, 0.036);
BDP[3] = inCell(g => {                   // pinata -- a donkey, cut to fringe
  const line = '#4a0f3a', d = 'M-.36 -.05C-.36 -.10 -.32 -.12 -.28 -.12H.03L.10 -.31L.07 -.46L.17 -.40L.24 -.47L.25 -.36L.43 -.22Q.47 -.18 .44 -.12L.41 -.08Q.38 -.05 .33 -.07L.25 -.10L.23 .10V.43H.09V.20H-.17V.43H-.31V.14C-.35 .10 -.36 .04 -.36 -.05Z';
  cPath(g, 'M-.35 -.06C-.45 -.03 -.45 .10 -.42 .19', null, line, .075); cPath(g, 'M-.35 -.06C-.45 -.03 -.45 .10 -.42 .19', null, '#ffd93d', .038);
  cPath(g, d, '#ff5a9e', line, .04); g.save(); g.clip(new Path2D(d));
  ['#ffd93d', '#3fd0ff', '#ff5a9e', '#7fe05a', '#ff9a2a', '#b07aff', '#ffd93d', '#3fd0ff', '#ff5a9e', '#7fe05a'].forEach((c, i) => { const y = -.50 + i * .098; let p = `M-.5 ${y}H.5V${y + .085}`; for (let k = 0; k < 18; k++) p += `L${.5 - (k + .5) * .0556} ${y + .125}L${.5 - (k + 1) * .0556} ${y + .085}`; cPath(g, p + 'Z', c, 'rgba(74,15,58,.38)', .012); });
  g.restore(); cPath(g, d, null, line, .036); cDot(g, .27, -.255, .036, '#ffffff', line, .016); cDot(g, .278, -.25, .017, '#1a0614'); cPath(g, 'M.36 -.115L.42 -.125', null, line, .02);
}, .0, .02);
BDP[4] = inCell(g => {                   // ice cream
  const line = '#6b3206', cone = 'M-.20 .06H.20L.015 .48Q0 .50 -.015 .48Z';
  cPath(g, cone, cGrad(g, -.2, 0, .2, .3, '#ffd694', '#e8a04a', '#b86c1c'), line, .034); g.save(); g.clip(new Path2D(cone)); for (let i = -4; i < 6; i++) cPath(g, `M${-.4 + i * .1} 0L${i * .1} .5M${.4 - i * .1} 0L${-i * .1} .5`, null, 'rgba(140,72,14,.75)', .015); g.restore();
  cDot(g, -.125, -.075, .165, cBall(g, -.125, -.075, .165, '#ffffff', '#ffa8cf', '#e0508e'), '#7a1444', .03); cDot(g, .125, -.075, .165, cBall(g, .125, -.075, .165, '#f2fff6', '#8fe8c0', '#38a87a'), '#0f5238', .03);
  cPath(g, 'M-.27 -.01C-.27 .08 -.17 .10 -.16 .04C-.14 .12 -.04 .12 -.02 .05C.02 .12 .11 .12 .13 .04C.16 .10 .27 .08 .27 -.01Z', '#fff4dc', line, .022);
  cDot(g, 0, -.235, .17, cBall(g, 0, -.235, .17, '#ffffff', '#fff0b0', '#f0bc4a'), '#7a4a06', .03); for (const [x, y, a, c] of [[-.07, -.22, .6, '#e0245e'], [.05, -.18, -.5, '#2f8ae0'], [.09, -.27, .9, '#7a35c4'], [-.02, -.145, 1.4, '#1f9a55'], [-.10, -.30, -.7, '#2f8ae0']]) cPath(g, `M${x - Math.cos(a) * .022} ${y - Math.sin(a) * .022}L${x + Math.cos(a) * .022} ${y + Math.sin(a) * .022}`, null, c, .02);
  cDot(g, .01, -.42, .058, cBall(g, .01, -.42, .058, '#ff9aa0', '#e02440', '#9a0a20'), '#5a0616', .022); cDot(g, -.008, -.44, .014, '#ffffff');
});
BDP[5] = inCell(g => {                   // crown
  g.scale(.95, .95);
  const line = '#2f3c52', d = 'M-.37 .30L-.44 -.18L-.22 .02L0 -.34L.22 .02L.44 -.18L.37 .30Q0 .38 -.37 .30Z';
  cPath(g, d, cGrad(g, -.4, -.3, .4, .35, '#ffffff', '#ccd8e6', '#8494ac'), line, .036); cPath(g, 'M-.385 .19Q0 .27 .385 .19L.37 .30Q0 .38 -.37 .30Z', '#e0245e', line, .024); cPath(g, 'M-.32 .235Q0 .295 .32 .235', null, '#ff9ac0', .018);
  for (const [x, y, c] of [[-.44, -.205, '#4ac8ff'], [0, -.375, '#ff6aa8'], [.44, -.205, '#7fe07a']]) { cDot(g, x, y, .055, c, line, .024); cDot(g, x - .015, y - .018, .014, '#ffffff'); }
  star5(g, 0, .07, .10, '#ffd23a', '#7a4c00', .02); cDot(g, -.215, .115, .038, '#4ac8ff', line, .016); cDot(g, .215, .115, .038, '#7fe07a', line, .016); cPath(g, 'M-.365 -.06L-.335 .13', null, 'rgba(255,255,255,.85)', .026);
}, 0, .03);

/* ---------- Flower Shop ---------- */
const FLP = SYMBOLSETS.flower.paint;
const bloom = (g, x, y, r, n, fill, line, eye) => { for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const a = i * Math.PI * 2 / n - Math.PI / 2, q = r * .6;
  g.save(); g.translate(x + Math.cos(a) * q, y + Math.sin(a) * q); g.rotate(a); g.beginPath(); g.ellipse(0, 0, r * .46, r * (n > 6 ? .25 : .38), 0, 0, 7); if (k) { g.fillStyle = fill; g.fill(); } else { g.strokeStyle = line; g.lineWidth = r * .22; g.stroke(); } g.restore(); }
  cDot(g, x, y, r * .32, eye, line, r * .09); };
FLP[0] = inCell(g => {                   // bouquet
  g.scale(.96, .96);
  const line = '#1c4a2c';
  for (const [x, y, a] of [[-.30, -.02, -2.3], [.30, -.02, -.8], [-.16, -.36, -1.9], [.17, -.36, -1.2]]) { g.save(); g.translate(x, y); g.rotate(a); cPath(g, 'M-.08 0C0 -.09 .12 -.07 .17 0C.12 .07 0 .09 -.08 0Z', '#4cb866', line, .024); g.restore(); }
  cPath(g, 'M-.05 .28L-.10 .47M0 .28V.48M.05 .28L.10 .47', null, line, .06); cPath(g, 'M-.05 .28L-.10 .47M0 .28V.48M.05 .28L.10 .47', null, '#6fce7a', .03);
  cPath(g, 'M-.31 -.06L-.10 .02L0 -.05L.12 .02L.31 -.06L.075 .32H-.075Z', cGrad(g, -.3, 0, .3, .1, '#ffffff', '#ffdfeb', '#e79dbd'), '#7a2450', .03);
  bloom(g, 0, -.31, .155, 5, '#ff8a3c', '#7a2c00', '#fff0a0'); bloom(g, -.21, -.17, .155, 5, '#ff6aa6', '#7a1446', '#fff0a0'); bloom(g, .21, -.17, .155, 5, '#b48aff', '#40207e', '#fff0a0'); bloom(g, 0, -.08, .15, 5, '#ffffff', '#5a4a7a', '#ffc62a');
  cPath(g, 'M-.10 .29C-.23 .20 -.24 .38 -.10 .33L.10 .33C.24 .38 .23 .20 .10 .29Z', '#f0407e', '#7a0c38', .024); cDot(g, 0, .31, .045, '#ff7fae', '#7a0c38', .02);
});
FLP[1] = inCell(g => {                   // butterfly
  const line = '#1c2466';
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1);
    cPath(g, 'M.03 .02C.12 .02 .34 .04 .34 .19C.34 .35 .20 .41 .13 .33C.07 .26 .05 .14 .03 .02Z', cGrad(g, 0, 0, .3, .35, '#9ae8ff', '#3f9cf5', '#2358c8'), line, .034);
    cPath(g, 'M.03 .0C.05 -.22 .24 -.44 .40 -.40C.53 -.36 .46 -.06 .34 .02C.24 .08 .10 .06 .03 .0Z', cGrad(g, 0, 0, .45, -.35, '#b8f4ff', '#46b4ff', '#2f62e0'), line, .034);
    cPath(g, 'M.10 -.06C.14 -.20 .26 -.32 .35 -.31C.41 -.28 .37 -.11 .28 -.04C.22 0 .14 -.01 .10 -.06Z', '#ffd84a', 'rgba(28,36,102,.7)', .018); cDot(g, .22, .21, .055, '#ffd84a', 'rgba(28,36,102,.7)', .018);
    cDot(g, .425, -.29, .024, '#ffffff'); cDot(g, .43, -.19, .019, '#ffffff'); cDot(g, .285, .10, .017, '#ffffff'); cPath(g, 'M.02 -.20C.04 -.32 .08 -.38 .13 -.42', null, line, .03); cDot(g, .135, -.425, .03, '#ffd84a', line, .016); g.restore(); }
  cPath(g, 'M0 -.24C.05 -.24 .055 -.18 .045 -.12C.06 0 .045 .18 0 .30C-.045 .18 -.06 0 -.045 -.12C-.055 -.18 -.05 -.24 0 -.24Z', cGrad(g, -.05, 0, .05, 0, '#8a7ae0', '#3a2f8e'), line, .026);
}, 0.003, 0.041);
FLP[2] = inCell(g => {                   // honeybee
  g.rotate(-.16); const line = '#3a1f04', d = 'M-.36 .10C-.34 -.10 -.14 -.16 .04 -.14C.22 -.12 .30 -.02 .29 .10C.28 .24 .14 .31 -.04 .31C-.22 .31 -.34 .24 -.36 .10Z';
  cPath(g, 'M-.35 .10L-.46 .13L-.35 .17Z', '#3a1f04', line, .02);
  for (const [a, w, h, x] of [[-.95, .13, .26, -.10], [-.25, .14, .28, .02]]) { g.save(); g.translate(x, -.09); g.rotate(a); g.beginPath(); g.ellipse(0, -h * .86, w, h * .9, 0, 0, 7); g.fillStyle = cGrad(g, -w, -h, w, 0, '#ffffff', '#cdeeff', '#8ecdf0'); g.fill(); g.strokeStyle = '#2c5a7e'; g.lineWidth = .028; g.stroke(); cPath(g, `M0 0V${-h * 1.1}M0 ${-h * .6}L${w * .5} ${-h}`, null, 'rgba(44,90,126,.5)', .014); g.restore(); }
  cPath(g, d, cGrad(g, 0, -.15, 0, .31, '#ffe978', '#ffc422', '#e08c0a'), line, .034);
  g.save(); g.clip(new Path2D(d)); cPath(g, 'M-.20 -.2Q-.10 .1 -.20 .36M-.03 -.2Q.08 .1 -.03 .36', null, '#3a1f04', .085); cPath(g, 'M-.30 -.04Q-.1 -.11 .14 -.08', null, 'rgba(255,255,255,.5)', .032); g.restore(); cPath(g, d, null, line, .034);
  cDot(g, .29, .03, .155, cBall(g, .29, .03, .155, '#fff0a0', '#ffcf3a', '#e09a10'), line, .032); cDot(g, .335, .0, .036, '#1a0e02'); cDot(g, .347, -.013, .013, '#fff'); cDot(g, .265, .075, .028, 'rgba(255,110,90,.7)'); cPath(g, 'M.31 .085Q.355 .11 .39 .075', null, line, .02);
  cPath(g, 'M.25 -.11C.25 -.20 .29 -.25 .34 -.26M.34 -.10C.37 -.17 .41 -.20 .46 -.19', null, line, .028); cDot(g, .345, -.262, .028, '#3a1f04'); cDot(g, .462, -.188, .028, '#3a1f04');
}, 0.044, 0.112);
FLP[3] = inCell(g => {                   // daisy pot
  const line = '#5a1c06';
  cPath(g, 'M0 .12V-.12', null, '#174a28', .075); cPath(g, 'M0 .12V-.12', null, '#5fc46a', .038);
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1); cPath(g, 'M.01 .10C.05 -.04 .20 -.06 .28 .0C.24 .12 .12 .16 .01 .10Z', '#4cb85c', '#174a28', .026); cPath(g, 'M.03 .09Q.13 .02 .23 .02', null, 'rgba(23,74,40,.6)', .015); g.restore(); }
  bloom(g, 0, -.235, .235, 9, '#ffffff', '#4a5a7a', '#ffc62a'); cDot(g, -.02, -.255, .025, '#ffe98a');
  cPath(g, 'M-.24 .18H.24L.17 .45Q.165 .47 .14 .47H-.14Q-.165 .47 -.17 .45Z', cGrad(g, -.24, 0, .24, 0, '#ffab74', '#e06a30', '#a03c10'), line, .034); cPath(g, 'M-.29 .10H.29V.21H-.29Z', cGrad(g, -.29, 0, .29, 0, '#ffbf90', '#ea7a40', '#b04a18'), line, .034);
  cPath(g, 'M-.25 .135H-.02M-.185 .25L-.14 .41', null, 'rgba(255,240,225,.75)', .026);
}, 0, -.005);
FLP[4] = inCell(g => {                   // bow
  g.scale(.78, .78);
  const line = '#7a0a2a', f = () => cGrad(g, 0, -.3, .4, .3, '#ff9ab4', '#f23c68', '#b01440');
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1);
    cPath(g, 'M.02 .02C.12 .10 .20 .22 .30 .40L.21 .38L.15 .45C.10 .30 .03 .18 -.03 .06Z', f(), line, .032); cPath(g, 'M.03 .0C.10 -.18 .30 -.34 .42 -.28C.50 -.22 .50 .04 .44 .12C.34 .20 .14 .12 .03 .0Z', f(), line, .034);
    cPath(g, 'M.08 -.01C.17 -.12 .27 -.17 .33 -.13C.37 -.08 .36 .02 .32 .05C.25 .08 .15 .05 .08 -.01Z', '#8e0f34', 'rgba(122,10,42,.9)', .018); cPath(g, 'M.17 -.19C.25 -.26 .33 -.28 .39 -.25', null, 'rgba(255,235,240,.9)', .028); g.restore(); }
  cPath(g, 'M-.085 -.09Q0 -.12 .085 -.09Q.105 0 .085 .09Q0 .12 -.085 .09Q-.105 0 -.085 -.09Z', cGrad(g, -.1, -.1, .1, .1, '#ffb8ca', '#f23c68', '#b01440'), line, .034); cPath(g, 'M-.045 -.05V.045', null, 'rgba(255,240,245,.85)', .024);
}, 0.003, -0.055);
FLP[5] = inCell(g => {                   // ladybug
  g.rotate(.5 + Math.PI); const line = '#1a0a0e', leg = 'M-.27 -.10L-.40 -.18M-.30 .06H-.43M-.26 .21L-.38 .30M.27 -.10L.40 -.18M.30 .06H.43M.26 .21L.38 .30M-.06 -.36C-.08 -.44 -.13 -.46 -.17 -.46M.06 -.36C.08 -.44 .13 -.46 .17 -.46';
  g.lineCap = 'round'; cPath(g, leg, null, '#f2ded6', .072); cPath(g, leg, null, line, .036);
  cDot(g, 0, -.24, .165, cBall(g, 0, -.24, .165, '#6a6472', '#2e2832', '#0e0a10'), '#f2ded6', .056); cDot(g, 0, -.24, .165, cBall(g, 0, -.24, .165, '#6a6472', '#2e2832', '#0e0a10'), line, .026); for (const x of [-.085, .085]) { cDot(g, x, -.30, .038, '#ffffff'); cDot(g, x, -.31, .018, line); }
  cDot(g, 0, .06, .315, cBall(g, 0, .06, .315, '#ff9a8a', '#ee2a34', '#980a1c'), '#5a0410', .034); cPath(g, 'M0 -.25V.37', null, '#3a0208', .034);
  for (const [x, y, r] of [[-.15, -.07, .062], [.15, -.07, .062], [-.19, .13, .055], [.19, .13, .055], [-.09, .25, .046], [.09, .25, .046]]) cDot(g, x, y, r, '#1a0a0e'); cPath(g, 'M-.235 -.05C-.20 -.13 -.14 -.18 -.07 -.205', null, 'rgba(255,255,255,.85)', .032);
}, -0.025, -0.022);

/* ---------- Beach Day ---------- */
const BCP = SYMBOLSETS.beach.paint;
BCP[0] = inCell(g => {                   // sandcastle
  const line = '#6b4310', f = (a, b) => cGrad(g, a, 0, b, 0, '#fff0bc', '#f0c56a', '#c48a30');
  cPath(g, 'M0 -.31V-.49', null, line, .05); cPath(g, 'M0 -.31V-.49', null, '#ffffff', .02); cPath(g, 'M.012 -.485L.19 -.425L.012 -.365Z', '#f0384a', '#6a0a16', .022);
  cPath(g, 'M-.14 -.31H-.075V-.25H-.032V-.31H.032V-.25H.075V-.31H.14V.10H-.14Z', f(-.14, .14), line, .032);
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1); cPath(g, 'M.17 -.10H.235V-.04H.28V-.10H.345V-.04H.39V-.10H.44L.46 .34H.15Z', k > 0 ? f(.15, .46) : f(.46, .15), line, .032); cPath(g, 'M.27 .16V.09Q.305 .03 .34 .09V.16Z', '#8a5a1c', line, .018); g.restore(); }
  cPath(g, 'M-.19 .06H-.115V.12H-.04V.06H.04V.12H.115V.06H.19V.36H-.19Z', f(-.19, .19), line, .032); cPath(g, 'M-.075 .36V.25Q0 .13 .075 .25V.36Z', '#7a4c14', line, .022); cPath(g, 'M-.04 -.10V-.16Q0 -.22 .04 -.16V-.10Z', '#8a5a1c', line, .018);
  cPath(g, 'M-.49 .37Q-.38 .30 -.27 .34Q-.12 .37 0 .345Q.14 .37 .27 .34Q.38 .30 .49 .37Q.48 .44 .40 .44H-.40Q-.48 .44 -.49 .37Z', cGrad(g, 0, .3, 0, .44, '#ffe6a4', '#d9a04a'), line, .028); for (const [x, y] of [[-.38, .16], [.40, .22], [-.10, .0], [.07, .02], [-.33, .28], [.12, .20]]) cDot(g, x, y, .012, 'rgba(107,67,16,.55)');
  g.save(); g.translate(.31, .39); star5(g, 0, 0, .055, '#ff7a5a', '#7a200a', .014); g.restore();
}, 0.003, 0.027);
BCP[1] = inCell(g => {                   // beach ball
  const line = '#1c2a44', C = ['#ffffff', '#f0384a', '#ffffff', '#ffce2e', '#ffffff', '#2f8af0'], R = .43, X = -.10, Y = -.13;
  g.save(); g.beginPath(); g.arc(0, 0, R, 0, 7); g.clip(); C.forEach((c, i) => { const a = i * Math.PI / 3 + .25, b = a + Math.PI / 3, p = t => [X + Math.cos(t) * 1, Y + Math.sin(t) * 1]; const [ax, ay] = p(a), [bx, by] = p(b), [ma, mb] = [p(a + .32), p(b + .32)]; g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + (ma[0] - X) * .3, Y + (ma[1] - Y) * .3, ax, ay); g.lineTo(bx, by); g.quadraticCurveTo(X + (mb[0] - X) * .3, Y + (mb[1] - Y) * .3, X, Y); g.fillStyle = c; g.fill(); g.strokeStyle = 'rgba(28,42,68,.5)'; g.lineWidth = .014; g.stroke(); });
  const sh = g.createRadialGradient(-.12, -.16, .1, 0, 0, .45); sh.addColorStop(0, 'rgba(20,30,70,0)'); sh.addColorStop(.7, 'rgba(20,30,70,.06)'); sh.addColorStop(1, 'rgba(20,30,70,.42)'); g.fillStyle = sh; g.fillRect(-.5, -.5, 1, 1); g.restore();
  cDot(g, X, Y, .06, '#ffffff', 'rgba(28,42,68,.6)', .016); cDot(g, 0, 0, R, null, line, .036); g.save(); g.translate(-.25, -.24); g.rotate(-.75); g.beginPath(); g.ellipse(0, 0, .085, .036, 0, 0, 7); g.fillStyle = 'rgba(255,255,255,.95)'; g.fill(); g.restore();
});
BCP[2] = inCell(g => {                   // flip-flops
  const line = '#0a3d52';
  for (const k of [-1, 1]) { g.save(); g.translate(k * .205, k * .02); g.rotate(k * .13); g.scale(k, 1);
    const d = 'M.02 -.42C.15 -.43 .19 -.30 .17 -.16C.15 -.04 .15 .06 .16 .20C.17 .36 .10 .43 .01 .43C-.09 .43 -.14 .35 -.13 .20C-.12 .04 -.17 -.06 -.17 -.20C-.17 -.34 -.09 -.42 .02 -.42Z';
    g.save(); g.translate(0, .03); cPath(g, d, '#0f7a98', line, .034); g.restore(); cPath(g, d, cGrad(g, -.15, -.4, .15, .4, '#9ff2ea', '#3fcad0', '#1c98b4'), line, .03);
    g.save(); g.clip(new Path2D(d)); for (const y of [.12, .24, .36]) cPath(g, `M-.3 ${y}Q0 ${y + .05} .3 ${y}`, null, 'rgba(255,255,255,.45)', .03); g.restore();
    cPath(g, 'M0 -.27C-.02 -.16 -.09 -.09 -.135 -.03M0 -.27C.03 -.16 .10 -.09 .15 -.02', null, '#7a1a34', .092); cPath(g, 'M0 -.27C-.02 -.16 -.09 -.09 -.135 -.03M0 -.27C.03 -.16 .10 -.09 .15 -.02', null, '#ff5a7e', .054); bloom(g, 0, -.255, .085, 5, '#fff2a0', '#8a4a00', '#ff8a2a'); g.restore(); }
});
BCP[3] = inCell(g => {                   // umbrella
  g.rotate(.36); const line = '#3c0f5c', d = 'M-.44 .02C-.44 -.30 -.22 -.43 0 -.43C.22 -.43 .44 -.30 .44 .02C.36 -.05 .27 -.05 .22 .02C.15 -.05 .07 -.05 0 .02C-.07 -.05 -.15 -.05 -.22 .02C-.27 -.05 -.36 -.05 -.44 .02Z';
  cPath(g, 'M0 -.05V.47', null, '#3a2408', .075); cPath(g, 'M0 -.05V.47', null, '#f0d3a0', .038); cPath(g, 'M-.012 -.03V.44', null, 'rgba(255,255,255,.7)', .012);
  cPath(g, d, '#ffffff', line, .034); g.save(); g.clip(new Path2D(d)); cPath(g, 'M0 -.45C-.32 -.36 -.42 -.10 -.46 .1H-.215C-.22 -.14 -.14 -.34 0 -.45Z', '#a452ea'); cPath(g, 'M0 -.45C.32 -.36 .42 -.10 .46 .1H.215C.22 -.14 .14 -.34 0 -.45Z', '#a452ea'); cPath(g, 'M0 -.45C-.03 -.3 -.005 -.1 0 .06C.005 -.1 .03 -.3 0 -.45Z', '#ff8fd0', 'rgba(90,20,32,.0)', .001); cPath(g, 'M-.10 .05C-.12 -.15 -.07 -.33 0 -.43C.07 -.33 .12 -.15 .10 .05', '#ff8fd0', 'rgba(90,20,32,.55)', .016); cPath(g, 'M.20 -.5C.5 -.35 .5 -.1 .5 .1H.33C.36 -.16 .30 -.32 .10 -.45Z', 'rgba(60,0,30,.18)'); g.restore();
  cPath(g, d, null, line, .034); cPath(g, 'M-.36 -.10C-.33 -.22 -.26 -.31 -.17 -.35', null, 'rgba(255,255,255,.85)', .03); cDot(g, 0, -.445, .035, '#ffd23a', line, .02);
});
BCP[4] = inCell(g => {                   // sunscreen
  g.rotate(.12); const line = '#7a2c02', d = 'M-.20 -.36C-.20 -.44 .20 -.44 .20 -.36L.235 .16Q.235 .22 .17 .22H-.17Q-.235 .22 -.235 .16Z';
  cPath(g, 'M-.15 .22H.15V.42Q.15 .46 .11 .46H-.11Q-.15 .46 -.15 .42Z', cGrad(g, -.15, 0, .15, 0, '#ffffff', '#dfe9f2', '#93a8bb'), '#33475a', .032); cPath(g, 'M-.08 .28V.41M0 .28V.41M.08 .28V.41', null, 'rgba(51,71,90,.45)', .016);
  cPath(g, d, cGrad(g, -.23, 0, .23, 0, '#ffd07a', '#ff9a2a', '#d8600a'), line, .034); cPath(g, 'M-.225 .02H.225L.232 .14H-.232Z', '#2f9ae0', 'rgba(20,60,110,.8)', .016); cPath(g, 'M-.14 .08H.14', null, '#ffffff', .026);
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; cPath(g, `M${Math.cos(a) * .115} ${-.175 + Math.sin(a) * .115}L${Math.cos(a) * .16} ${-.175 + Math.sin(a) * .16}`, null, '#fffbe0', .032); } cDot(g, 0, -.175, .085, '#fff6b0', '#c25a00', .016); cPath(g, 'M-.165 -.33L-.185 -.04', null, 'rgba(255,255,255,.85)', .03);
}, 0.009, -0.022);
BCP[5] = inCell(g => {                   // bucket and spade
  const line = '#0f2f6b';
  g.save(); g.translate(.24, -.02); g.rotate(.32); cPath(g, 'M0 .10V-.32M-.07 -.36H.07', null, '#7a4a00', .095); cPath(g, 'M0 .10V-.32M-.07 -.36H.07', null, '#ffd23a', .056); g.restore();
  cPath(g, 'M-.33 -.06C-.30 -.50 .22 -.50 .25 -.06', null, line, .06); cPath(g, 'M-.33 -.06C-.30 -.50 .22 -.50 .25 -.06', null, '#ffffff', .028);
  cPath(g, 'M-.32 -.08C-.24 -.22 -.10 -.17 -.04 -.20C.05 -.24 .18 -.18 .25 -.08Z', cGrad(g, 0, -.2, 0, -.05, '#ffeab0', '#e0ae58'), '#6b4310', .026);
  cPath(g, 'M-.36 -.06H.29L.21 .40Q.20 .45 .15 .45H-.22Q-.27 .45 -.28 .40Z', cGrad(g, -.35, 0, .29, 0, '#8cd0ff', '#2f86ea', '#1a4fb4'), line, .034); cPath(g, 'M-.39 -.09H.32V.02H-.39Z', cGrad(g, -.39, 0, .32, 0, '#b4e2ff', '#4a9cf5', '#2560c8'), line, .032);
  star5(g, -.035, .225, .13, '#ffd23a', '#7a4a00', .022); cPath(g, 'M-.29 .07L-.235 .37', null, 'rgba(255,255,255,.8)', .028);
}, -0.025, -0.020);

/* ---------- County Fair ---------- */
const FRP = SYMBOLSETS.fair.paint;
FRP[0] = inCell(g => {                   // ferris wheel
  const line = '#241046', Y = -.06, R = .335, C = ['#ff4f62', '#ffd23a', '#4ac8ff', '#7fe07a', '#ff8ac4', '#ff9a2a', '#b48aff', '#5af0d8'];
  cPath(g, 'M0 -.06L-.24 .44M0 -.06L.24 .44M-.33 .455H.33', null, line, .085); cPath(g, 'M0 -.06L-.24 .44M0 -.06L.24 .44M-.33 .455H.33', null, '#ffd968', .042);
  let sp = ''; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .39; sp += `M0 ${Y}L${(Math.cos(a) * R).toFixed(3)} ${(Y + Math.sin(a) * R).toFixed(3)}`; } cPath(g, sp, null, line, .05); cPath(g, sp, null, '#ffffff', .02);
  cDot(g, 0, Y, R, null, line, .085); cDot(g, 0, Y, R, null, '#ff6aa8', .044); cDot(g, 0, Y, .19, null, line, .045); cDot(g, 0, Y, .19, null, '#ffe98a', .02);
  C.forEach((c, i) => { const a = i * Math.PI / 4 + .39, x = Math.cos(a) * R, y = Y + Math.sin(a) * R; cPath(g, `M${x - .072} ${y - .01}H${x + .072}C${x + .072} ${y + .10} ${x - .072} ${y + .10} ${x - .072} ${y - .01}Z`, c, line, .026); cPath(g, `M${x - .072} ${y - .01}Q${x} ${y - .10} ${x + .072} ${y - .01}Z`, '#ffffff', line, .022); }); cDot(g, 0, Y, .06, '#ffd23a', line, .026);
}, 0.003, -0.027);
FRP[1] = inCell(g => {                   // popcorn -- a wide tub, or it is the prize ribbon's shape
  g.scale(1.22, .84);
  const line = '#6a0a16', d = 'M-.30 -.08H.30L.215 .43Q.21 .46 .18 .46H-.18Q-.21 .46 -.215 .43Z';
  const K = [[-.22, -.14, .10], [.22, -.14, .10], [-.09, -.12, .11], [.09, -.12, .11], [-.16, -.26, .10], [.16, -.26, .10], [0, -.27, .115], [-.07, -.38, .085], [.09, -.37, .08]];
  for (const [x, y, r] of K) for (const [a, b] of [[-.45, .1], [.45, .1], [0, -.45], [0, .3]]) cDot(g, x + a * r, y + b * r, r * .62, null, '#6b4310', .05);
  for (const [x, y, r] of K) { for (const [a, b] of [[-.45, .1], [.45, .1], [0, -.45], [0, .3]]) cDot(g, x + a * r, y + b * r, r * .62, cBall(g, x + a * r, y + b * r, r * .62, '#ffffff', '#fff6d6', '#f0d288')); cDot(g, x + r * .12, y + r * .12, r * .2, '#e0a23a'); }
  cPath(g, d, '#ffffff', line, .036); g.save(); g.clip(new Path2D(d)); for (const x of [-.24, 0, .24]) cPath(g, `M${x - .058} -.1H${x + .058}L${x * .72 + .042} .5H${x * .72 - .042}Z`, '#ec2f40'); cPath(g, 'M.14 -.1H.4V.5H.10Z', 'rgba(70,0,20,.15)'); g.restore();
  cPath(g, 'M-.30 -.08L-.24 -.02L-.18 -.08L-.12 -.02L-.06 -.08L0 -.02L.06 -.08L.12 -.02L.18 -.08L.24 -.02L.30 -.08', null, line, .026); cPath(g, d, null, line, .036); cDot(g, 0, .20, .105, '#ffd23a', line, .024); star5(g, 0, .205, .07, '#ffffff');
});
FRP[2] = inCell(g => {                   // cotton candy
  const line = '#7a1a64', d = 'M-.13 .15C-.27 .18 -.35 .05 -.28 -.04C-.40 -.12 -.33 -.29 -.20 -.27C-.20 -.42 -.03 -.49 .06 -.40C.18 -.45 .30 -.35 .26 -.23C.38 -.17 .37 -.01 .27 .03C.29 .14 .19 .19 .11 .15C.05 .20 -.07 .20 -.13 .15Z';
  cPath(g, 'M-.095 .13H.095L.02 .47Q0 .50 -.02 .47Z', cGrad(g, -.1, 0, .1, 0, '#ffffff', '#ffe6a8', '#d8a84a'), '#6b4310', .032); cPath(g, 'M-.07 .23L.06 .20M-.045 .33L.04 .305', null, '#ee3a5a', .03);
  cPath(g, d, cBall(g, 0, -.14, .36, '#ffeaf8', '#ff9ede', '#d850ac'), line, .034); g.lineCap = 'round';
  cPath(g, 'M-.21 -.02C-.10 .08 .12 .07 .20 -.04M-.23 -.17C-.10 -.06 .14 -.08 .22 -.20M-.12 -.31C-.04 -.22 .10 -.23 .17 -.33', null, 'rgba(190,50,150,.55)', .028); cPath(g, 'M-.22 -.07C-.10 .03 .11 .02 .19 -.09M-.22 -.22C-.10 -.11 .12 -.13 .20 -.25M-.09 -.37Q-.02 -.42 .04 -.36', null, 'rgba(255,255,255,.85)', .024);
});
// The race's horse and the carousel's are one drawing in two coats.
function paintHorse(g, rim, line, far, near, coat, mane, shine) {
  const parts = [['M12 6L30 14L39 26L44 25L45 30L36 32L25 22L6 14Z', far], ['M-22 6L-24 20L-36 28L-33 32L-18 23L-12 8Z', far], ['M-29 -9C-40 -17 -50 -7 -49 11C-44 6 -38 5 -28 0Z', mane],
    ['M10 5L22 14L17 28L22 31L30 13L21 1Z', near], ['M-21 4L-33 14L-48 19L-46 24L-29 21L-10 9Z', near],
    ['M-31 -7C-27 -17 -10 -13 3 -14C10 -21 16 -31 23 -37L23 -45L29 -39C36 -36 43 -28 47 -22C49 -17 45 -13 40 -16C36 -18 33 -20 30 -19C29 -11 27 -4 23 3C18 12 8 12 0 10C-9 9 -16 13 -24 11C-33 9 -34 1 -31 -7Z', coat]];
  g.lineJoin = 'round';
  // the light rim goes round the whole animal, then the dark line, then the coat
  for (const [w, c] of [[9, rim], [5, line]]) for (const [p] of parts) { g.strokeStyle = c; g.lineWidth = w; g.stroke(new Path2D(p)); }
  for (const [p, c] of parts) { g.fillStyle = c; g.fill(new Path2D(p)); }
  cPath(g, 'M-26 -9C-18 -13 -8 -11 4 -12', null, shine, 3); cPath(g, 'M3 -14C9 -22 15 -33 22 -39C19 -29 15 -17 8 -8Z', mane);
  cDot(g, 33, -28, 1.9, line); cPath(g, 'M27 -25C27 -21 28 -19 30 -18', null, far, 1.6); cPath(g, 'M38 27L43 30M34 -34L37 -31', null, line, 2.4);
}
FRP[3] = inCell(g => {                   // carousel horse
  const line = '#4a1450'; g.save(); g.scale(.0095, .0095); g.translate(0, 5);
  cPath(g, 'M-2 -47V44', null, line, 9); cPath(g, 'M-2 -47V44', null, '#ffd23a', 5); cPath(g, 'M-3 -45V42', null, '#fff6c0', 1.4);
  paintHorse(g, 'rgba(255,255,255,0)', line, '#cbbfe0', '#f4eefc', '#ffffff', '#ff6aa8', '#ffffff');
  cPath(g, 'M-16 -14C-10 -18 6 -18 11 -15C12 -4 8 3 -2 4C-12 3 -17 -4 -16 -14Z', '#2f9ae8', line, 2.6); cPath(g, 'M-14 -7C-8 -2 5 -2 10 -8', null, '#ffd23a', 2.6); cPath(g, 'M-31 1C-24 4 -20 2 -16 -2M11 -4C16 -3 22 -6 26 -10', null, '#ffd23a', 3); cPath(g, 'M31 -21L38 -33M38 -18L31 -21', null, '#2f9ae8', 2.4); cDot(g, 20, -5, 3, '#ff5a6a', line, 1.4);
  cPath(g, 'M-2 -47V-17', null, line, 9); cPath(g, 'M-2 -47V-17', null, '#ffd23a', 5); cPath(g, 'M-3 -45V-18', null, '#fff6c0', 1.4); cDot(g, -2, -47, 5, '#ff6aa8', line, 2.4); g.restore();
});
FRP[4] = inCell(g => {                   // prize ribbon
  const line = '#0c2466';
  cPath(g, 'M-.145 .05H.145V.48L0 .375L-.145 .48Z', cGrad(g, -.15, 0, .15, 0, '#7cc0ff', '#2f78ea', '#173fa8'), line, .034); cPath(g, 'M-.075 .15V.38M.075 .15V.38', null, '#ffd84a', .026);
  let p = ''; for (let i = 0; i < 28; i++) { const a = i * Math.PI / 14, r = i % 2 ? .27 : .325; p += (i ? 'L' : 'M') + (Math.cos(a) * r).toFixed(3) + ' ' + (-.14 + Math.sin(a) * r).toFixed(3); } cPath(g, p + 'Z', cBall(g, 0, -.14, .34, '#a8dcff', '#3f8cf0', '#1a4cc0'), line, .034);
  for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7; cPath(g, `M${Math.cos(a) * .2} ${-.14 + Math.sin(a) * .2}L${Math.cos(a) * .30} ${-.14 + Math.sin(a) * .30}`, null, 'rgba(12,36,102,.5)', .014); }
  cDot(g, 0, -.14, .195, '#ffffff', line, .024); cDot(g, 0, -.14, .155, cBall(g, 0, -.14, .155, '#fff6b8', '#ffcf38', '#e09a10'), '#8a5a00', .018); star5(g, 0, -.135, .115, '#ffffff', '#8a5a00', .018);
});
FRP[5] = inCell(g => {                   // tickets
  const t = (x, y, a, c, line) => { g.save(); g.translate(x, y); g.rotate(a); const d = 'M-.36 -.17H.36V-.055C.30 -.055 .30 .055 .36 .055V.17H-.36V.055C-.30 .055 -.30 -.055 -.36 -.055Z'; cPath(g, d, cGrad(g, -.3, -.15, .3, .15, ...c), line, .036); cPath(g, 'M.17 -.14V.14', null, line, .02); g.setLineDash([.03, .03]); cPath(g, 'M.17 -.15V.15', null, '#ffffff', .02); g.setLineDash([]); cPath(g, 'M-.25 -.11H.10V.11H-.25Z', null, 'rgba(255,255,255,.75)', .018); star5(g, -.075, .004, .088, '#ffffff', line, .014); g.restore(); };
  t(.02, .13, .34, ['#6cdccc', '#1fa99c', '#0d7472'], '#063e44'); t(-.02, -.10, -.32, ['#b0fff0', '#3cd4c2', '#1a9a94'], '#063e44');
});

/* ---------- Back to School ---------- */
const SCP = SYMBOLSETS.school.paint;
SCP[0] = inCell(g => {                   // apple
  const line = '#5a0612', d = 'M0 -.22C.10 -.32 .38 -.32 .38 -.02C.38 .24 .20 .46 .08 .44C.03 .43 -.03 .43 -.08 .44C-.20 .46 -.38 .24 -.38 -.02C-.38 -.32 -.10 -.32 0 -.22Z';
  cPath(g, d, cBall(g, 0, .06, .42, '#ff9c8c', '#ec2438', '#960a20'), line, .036); cPath(g, 'M-.10 -.20Q0 -.12 .10 -.20', null, 'rgba(90,6,18,.7)', .026);
  cPath(g, 'M0 -.17C-.01 -.28 .01 -.36 .05 -.44', null, '#33180a', .075); cPath(g, 'M0 -.17C-.01 -.28 .01 -.36 .05 -.44', null, '#a0622a', .034); cPath(g, 'M.04 -.30C.08 -.46 .24 -.48 .34 -.42C.30 -.28 .16 -.23 .04 -.30Z', cGrad(g, .05, -.45, .3, -.25, '#b8f07a', '#5cc248', '#2a8030'), '#174a1c', .028); cPath(g, 'M.08 -.31Q.17 -.37 .27 -.40', null, 'rgba(23,74,28,.6)', .015);
  g.save(); g.translate(-.22, -.08); g.rotate(.35); g.beginPath(); g.ellipse(0, 0, .055, .105, 0, 0, 7); g.fillStyle = 'rgba(255,255,255,.85)'; g.fill(); g.restore(); cPath(g, 'M.29 .02C.28 .16 .22 .28 .14 .35', null, 'rgba(255,170,150,.5)', .03);
});
SCP[1] = inCell(g => {                   // pencil
  g.rotate(.70); const line = '#5a3000';
  cPath(g, 'M-.105 -.40Q-.105 -.49 0 -.49Q.105 -.49 .105 -.40V-.33H-.105Z', cGrad(g, -.1, 0, .1, 0, '#ffb8cc', '#f7698e', '#c03a64'), '#6a1030', .032); cPath(g, 'M-.11 -.34H.11V-.23H-.11Z', cGrad(g, -.11, 0, .11, 0, '#ffffff', '#b8c6d2', '#74889a'), '#33475a', .03); cPath(g, 'M-.10 -.285H.10', null, 'rgba(51,71,90,.6)', .016);
  cPath(g, 'M-.105 .20L0 .50L.105 .20Z', '#ffdfae', line, .032); cPath(g, 'M-.037 .395L0 .50L.037 .395Q0 .37 -.037 .395Z', '#26303a', '#10151a', .02);
  cPath(g, 'M-.105 -.23H.105V.22Q.07 .17 .036 .22Q0 .17 -.036 .22Q-.07 .17 -.105 .22Z', '#ffc62a', line, .032); cPath(g, 'M-.095 -.22H-.04V.19Q-.07 .175 -.095 .20Z', '#ffec90'); cPath(g, 'M.04 -.22H.095V.20Q.07 .175 .04 .19Z', '#e8930c'); cPath(g, 'M-.04 -.22V.19M.04 -.22V.19', null, 'rgba(90,48,0,.4)', .012);
}, -0.020, 0.016);
SCP[2] = inCell(g => {                   // school bus
  g.scale(.95, .95);
  const line = '#4a2c00', d = 'M-.46 -.22Q-.46 -.30 -.38 -.30H.18Q.25 -.30 .26 -.23L.28 -.04L.42 -.01Q.47 .0 .47 .06V.24H-.46Z';
  cPath(g, 'M-.30 -.36H-.22M.06 -.36H.14', null, '#4a0a0a', .075); cPath(g, 'M-.30 -.36H-.22M.06 -.36H.14', null, '#ff4a4a', .04);
  cPath(g, d, cGrad(g, 0, -.3, 0, .25, '#ffe27a', '#ffc01e', '#e8960a'), line, .036);
  for (const x of [-.405, -.255, -.105, .045]) cPath(g, `M${x} -.205H${x + .115}V-.065H${x}Z`, cGrad(g, x, -.2, x + .1, -.07, '#e8faff', '#8ccdf0'), '#1c3a52', .024); cPath(g, 'M.195 -.205H.225L.245 -.05H.195Z', '#c4ecff', '#1c3a52', .02);
  cPath(g, 'M-.45 .0H.30M-.45 .13H.46', null, '#1c1a18', .032); cPath(g, 'M-.41 .065H.10', null, 'rgba(28,26,24,.55)', .03); cPath(g, 'M.19 -.02V.20', null, 'rgba(74,44,0,.7)', .016); cDot(g, .425, .085, .032, '#fffbe0', line, .016); cPath(g, 'M-.49 .235H.49', null, '#14181c', .065); cPath(g, 'M-.47 .225H.47', null, '#8a98a6', .022);
  for (const x of [-.25, .27]) { cDot(g, x, .25, .115, '#39424b', '#b9c6d2', .05); cDot(g, x, .25, .115, '#2a323a', '#0e1216', .03); cDot(g, x, .25, .052, '#dfe8f0', '#5a6a78', .02); } cPath(g, 'M-.40 -.265H.12', null, 'rgba(255,255,255,.75)', .022);
}, 0, 0);
SCP[3] = inCell(g => {                   // backpack
  const line = '#0c2a66';
  cPath(g, 'M-.11 -.34C-.12 -.50 .12 -.50 .11 -.34', null, line, .09); cPath(g, 'M-.11 -.34C-.12 -.50 .12 -.50 .11 -.34', null, '#ffb52a', .044);
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1); cPath(g, 'M.27 .08H.36Q.41 .08 .41 .14V.32Q.41 .38 .36 .38H.27Z', '#1d62c8', line, .03); g.restore(); }
  cPath(g, 'M-.31 -.05C-.31 -.30 -.18 -.38 0 -.38C.18 -.38 .31 -.30 .31 -.05V.36Q.31 .45 .22 .45H-.22Q-.31 .45 -.31 .36Z', cGrad(g, -.3, -.3, .3, .4, '#8cc8ff', '#3a88f0', '#1a50b8'), line, .036); cPath(g, 'M-.23 .0C-.22 -.22 -.12 -.29 0 -.29C.12 -.29 .22 -.22 .23 .0', null, 'rgba(12,42,102,.75)', .024); cDot(g, .19, -.155, .028, '#ffd23a', line, .014);
  cPath(g, 'M-.22 .09H.22V.31Q.22 .37 .16 .37H-.16Q-.22 .37 -.22 .31Z', cGrad(g, 0, .1, 0, .37, '#ff8a5a', '#e84a2a'), '#5a1406', .03); cPath(g, 'M-.22 .17H.22', null, '#5a1406', .024); cPath(g, 'M-.05 .17V.24H.05V.17Z', '#ffd23a', '#5a3000', .018); cPath(g, 'M-.245 -.02C-.235 -.18 -.18 -.27 -.09 -.32', null, 'rgba(255,255,255,.8)', .03);
});
SCP[4] = inCell(g => {                   // ruler -- leaning the other way from the pencil
  g.rotate(-.62); const line = '#5a0a48'; cPath(g, 'M-.115 -.48H.115V.48H-.115Z', cGrad(g, -.12, 0, .12, 0, '#ffc0ea', '#f468c4', '#b82c88'), line, .034);
  for (let i = 0; i < 15; i++) { const y = -.42 + i * .06; cPath(g, `M.105 ${y}H${i % 2 ? .055 : .0}`, null, line, i % 2 ? .016 : .024); } cPath(g, 'M-.08 -.44V.44', null, 'rgba(255,255,255,.65)', .024); cDot(g, -.03, .41, .032, '#5a0a48', line, .014);
});
SCP[5] = inCell(g => {                   // globe
  const line = '#5a3402', X = .02, Y = -.08, R = .295; g.lineCap = 'round';
  cPath(g, 'M0 .32V.41', null, line, .085); cPath(g, 'M0 .32V.41', null, '#f0b236', .045); cPath(g, 'M-.21 .46C-.20 .38 .20 .38 .21 .46Z', cGrad(g, 0, .39, 0, .46, '#ffe08a', '#c8860e'), line, .032);
  g.beginPath(); g.arc(X, Y, .385, .15, 2.75); g.strokeStyle = line; g.lineWidth = .085; g.stroke(); g.strokeStyle = '#ffce4a'; g.lineWidth = .044; g.stroke();
  cDot(g, X, Y, R, cBall(g, X, Y, R, '#c4f0ff', '#3f9cf0', '#1450b0'), '#0c2a5e', .034);
  g.save(); g.beginPath(); g.arc(X, Y, R - .012, 0, 7); g.clip(); for (const p of ['M-.25 -.26C-.15 -.38 0 -.36 .02 -.27C0 -.20 -.08 -.21 -.10 -.14C-.13 -.10 -.20 -.12 -.24 -.17Z', 'M-.12 -.06C-.03 -.10 .06 -.04 .04 .04C.02 .12 -.03 .19 -.07 .16C-.10 .08 -.17 .02 -.12 -.06Z', 'M.12 -.27C.20 -.34 .34 -.26 .36 -.12C.32 -.04 .24 -.09 .20 -.02C.16 .02 .11 -.03 .14 -.10C.08 -.16 .08 -.22 .12 -.27Z', 'M.19 .07C.25 .04 .30 .08 .26 .14C.21 .17 .16 .13 .19 .07Z']) cPath(g, p, '#5fce62', '#1c6a30', .016); g.restore();
  g.save(); g.translate(-.10, -.21); g.rotate(-.7); g.beginPath(); g.ellipse(0, 0, .075, .03, 0, 0, 7); g.fillStyle = 'rgba(255,255,255,.85)'; g.fill(); g.restore(); cPath(g, 'M-.13 -.36L-.165 -.42M.16 .21L.20 .28', null, line, .045);
}, -0.030, -0.020);

/* ---------- Woodland ---------- */
const WDP = SYMBOLSETS.woods.paint;
WDP[0] = inCell(g => {                   // fox
  const line = '#5a1c04', head = 'M-.40 -.44C-.28 -.42 -.17 -.33 -.11 -.23Q0 -.27 .11 -.23C.17 -.33 .28 -.42 .40 -.44C.44 -.28 .41 -.13 .37 -.03C.45 .05 .47 .12 .46 .17C.33 .17 .22 .25 .13 .37Q0 .52 -.13 .37C-.22 .25 -.33 .17 -.46 .17C-.47 .12 -.45 .05 -.37 -.03C-.41 -.13 -.44 -.28 -.40 -.44Z';
  cPath(g, head, cGrad(g, 0, -.44, 0, .4, '#ffb057', '#f5741c', '#d14e0a'), line, .036);
  g.save(); g.clip(new Path2D(head));
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1); cPath(g, 'M.48 .02C.30 .02 .16 .08 .09 .20L.0 .30V.55H.5Z', '#fff4e2'); cPath(g, 'M.36 -.36C.30 -.32 .24 -.26 .21 -.18L.33 -.10C.36 -.18 .37 -.28 .36 -.36Z', '#4a1a12'); g.restore(); }
  g.restore(); cPath(g, head, null, line, .036);
  for (const k of [-1, 1]) { g.save(); g.translate(k * .165, .03); g.rotate(k * -.22); g.beginPath(); g.ellipse(0, 0, .046, .062, 0, 0, 7); g.fillStyle = '#23100a'; g.fill(); cDot(g, -.014, -.024, .018, '#ffffff'); g.restore(); }
  cPath(g, 'M-.072 .31Q0 .27 .072 .31Q.05 .40 0 .405Q-.05 .40 -.072 .31Z', '#23100a'); cPath(g, 'M-.03 .325H.015', null, 'rgba(255,255,255,.8)', .02);
  cPath(g, 'M-.06 -.18Q0 -.21 .06 -.18', null, 'rgba(255,236,200,.8)', .03);
});
WDP[1] = inCell(g => {                   // owl, on a branch
  g.scale(.95, 1); const line = '#1c2150', body = 'M-.30 -.47Q-.20 -.42 -.13 -.39Q0 -.42 .13 -.39Q.20 -.42 .30 -.47C.31 -.36 .32 -.28 .32 -.18C.35 .06 .30 .36 0 .39C-.30 .36 -.35 .06 -.32 -.18C-.32 -.28 -.31 -.36 -.30 -.47Z';
  cPath(g, 'M-.40 .40H.40', null, '#2e1404', .12); cPath(g, 'M-.40 .40H.40', null, '#b06a34', .066); cPath(g, 'M-.36 .385H.10', null, '#e2a468', .02);
  cPath(g, body, cGrad(g, -.3, -.4, .3, .4, '#b4bcf5', '#7681d8', '#444d9e'), line, .036);
  cPath(g, 'M-.18 .03Q0 -.06 .18 .03C.20 .20 .13 .33 0 .35C-.13 .33 -.20 .20 -.18 .03Z', '#f3ecff');
  for (const [x, y] of [[-.09, .10], [.0, .10], [.09, .10], [-.045, .18], [.045, .18], [0, .26]]) cPath(g, `M${x - .032} ${y - .012}Q${x} ${y + .045} ${x + .032} ${y - .012}`, null, '#6a74c4', .02);
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1); cPath(g, 'M.315 -.10C.18 .0 .17 .20 .235 .33C.32 .24 .345 .06 .315 -.10Z', cGrad(g, .2, -.1, .3, .3, '#8f9ae8', '#39428e'), line, .022); cDot(g, .135, -.17, .145, '#fffaf0', line, .028); cDot(g, .125, -.165, .085, '#ffb81c', '#7a4300', .014); cDot(g, .12, -.165, .05, '#140c22'); cPath(g, 'M.05 .375V.42M.10 .37V.42M.15 .36V.41', null, '#ffb02a', .034); g.restore(); }
  for (const x of [-.145, .10]) cDot(g, x, -.19, .02, '#ffffff'); cPath(g, 'M-.055 -.11H.055L0 .015Z', '#ffa51c', '#7a3a00', .02);
});
WDP[2] = inCell(g => {                   // skunk
  const line = '#8f9cb8', ink = cGrad(g, -.4, -.4, .3, .4, '#5a6078', '#2c3042', '#171a26');
  const tail = 'M.02 .30C.16 .34 .40 .30 .455 .06C.50 -.16 .42 -.42 .20 -.455C.02 -.48 -.09 -.36 -.06 -.24C-.03 -.15 .07 -.17 .10 -.10C.13 -.02 .02 .08 .02 .30Z';
  cPath(g, tail, ink, line, .032); cPath(g, 'M.10 .22C.27 .22 .355 .10 .365 -.05C.37 -.22 .29 -.35 .17 -.36C.07 -.36 .01 -.31 .02 -.25C.10 -.29 .21 -.21 .215 -.08C.22 .04 .10 .10 .10 .22Z', '#ffffff');
  cPath(g, 'M-.18 .42C-.24 .20 -.12 .06 .04 .08C.20 .10 .25 .28 .21 .42Z', ink, line, .032); cPath(g, 'M.03 .13C.13 .15 .17 .26 .155 .36C.10 .30 .06 .22 .03 .13Z', '#ffffff');
  for (const x of [-.12, .13]) { g.beginPath(); g.ellipse(x, .425, .085, .042, 0, 0, 7); g.fillStyle = '#2c3042'; g.fill(); g.strokeStyle = line; g.lineWidth = .024; g.stroke(); }
  for (const x of [-.375, -.115]) { cDot(g, x, -.085, .064, '#2c3042', line, .026); cDot(g, x, -.08, .030, '#f79ab4'); }
  cPath(g, 'M-.245 -.13C-.09 -.13 -.045 -.02 -.05 .08C-.055 .20 -.14 .285 -.245 .285C-.35 .285 -.435 .20 -.44 .08C-.445 -.02 -.40 -.13 -.245 -.13Z', ink, line, .032);
  cPath(g, 'M-.245 -.12C-.20 -.12 -.195 -.02 -.215 .10H-.275C-.295 -.02 -.29 -.12 -.245 -.12Z', '#ffffff'); softOval(g, -.245, .185, .105, .078, 0, '#ffffff');
  for (const x of [-.345, -.145]) { cDot(g, x, .065, .043, '#ffffff'); cDot(g, x + .006, .07, .028, '#0b0d14'); cDot(g, x - .004, .058, .010, '#ffffff'); }
  softOval(g, -.245, .145, .036, .026, 0, '#e8597c'); cPath(g, 'M-.30 .205Q-.245 .25 -.19 .205', null, '#2c3042', .022);
}, 0, 0.01);
WDP[3] = inCell(g => {                   // toadstool
  const line = '#5e0614';
  cPath(g, 'M-.13 -.02C-.10 .16 -.13 .28 -.19 .40Q-.18 .47 0 .47Q.18 .47 .19 .40C.13 .28 .10 .16 .13 -.02Z', cGrad(g, -.15, 0, .15, .1, '#ffffff', '#f6ead2', '#cdb48c'), '#5a3f1c', .032);
  cPath(g, 'M-.135 .07Q0 .15 .135 .07L.16 .16Q0 .25 -.16 .16Z', '#fffaf0', '#5a3f1c', .022);
  const cap = 'M-.46 .02C-.47 -.28 -.24 -.46 0 -.46C.24 -.46 .47 -.28 .46 .02Q.44 .10 .30 .08Q0 .02 -.30 .08Q-.44 .10 -.46 .02Z';
  cPath(g, cap, cBall(g, 0, -.14, .46, '#ff8a78', '#ee2a36', '#a80c22'), line, .036); g.save(); g.clip(new Path2D(cap));
  for (const [x, y, a, b] of [[-.05, -.26, .10, .085], [.23, -.18, .075, .075], [-.29, -.13, .07, .08], [.05, -.06, .062, .045], [.41, -.02, .045, .06], [-.16, -.005, .045, .034], [.15, -.41, .05, .03]]) { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = '#fffaf2'; g.fill(); g.strokeStyle = 'rgba(94,6,20,.45)'; g.lineWidth = .014; g.stroke(); }
  g.restore(); cPath(g, 'M-.39 -.10C-.36 -.24 -.27 -.34 -.17 -.38', null, 'rgba(255,255,255,.8)', .032);
});
WDP[4] = inCell(g => {                   // pinecone, hanging
  const line = '#4a2606';
  g.translate(-.03, .015); g.rotate(.52);
  for (const pass of [['#0e3a20', .085], ['#5fd074', .042]]) for (const [a, l] of [[-.25, .30], [.18, .37], [.62, .36], [2.52, .36], [2.96, .37], [3.39, .30], [-.75, .18], [3.89, .18]]) { g.save(); g.translate(0, -.37); g.rotate(a); cPath(g, `M0 0Q${l * .6} .02 ${l} .05`.replace('.05', a > 1.5 ? '-.05' : '.05').replace('.02 ', a > 1.5 ? '-.02 ' : '.02 '), null, pass[0], pass[1]); g.restore(); }
  const cone = 'M0 -.35C.17 -.36 .27 -.20 .27 -.02C.27 .20 .14 .40 0 .48C-.14 .40 -.27 .20 -.27 -.02C-.27 -.20 -.17 -.36 0 -.35Z';
  cPath(g, cone, '#8a4d18', line, .05); g.save(); g.clip(new Path2D(cone));
  // scales overlap downward, so the lowest row is painted first
  for (let r = 6; r >= 0; r--) for (let i = -2; i <= 2; i++) { const x = (i + (r % 2) * .5) * .15, y = -.31 + r * .118; cPath(g, `M${x - .085} ${y - .03}C${x - .085} ${y + .06} ${x - .035} ${y + .10} ${x} ${y + .125}C${x + .035} ${y + .10} ${x + .085} ${y + .06} ${x + .085} ${y - .03}Z`, cGrad(g, 0, y, 0, y + .12, '#b8712c', '#f3bd72'), line, .02); }
  g.restore(); cPath(g, cone, null, line, .034); cPath(g, 'M0 -.35V-.47', null, line, .08); cPath(g, 'M0 -.35V-.46', null, '#b8712c', .04);
}, 0, 0);
WDP[5] = inCell(g => {                   // log cabin
  g.translate(0, .035); g.scale(1, .92);
  const line = '#3c1c06';
  cPath(g, 'M.17 -.42H.31V-.10H.17Z', cGrad(g, .17, 0, .31, 0, '#c8d0d8', '#7f8a96'), '#28323c', .03); cPath(g, 'M.145 -.44H.335V-.37H.145Z', '#e2e8ee', '#28323c', .026);
  cPath(g, 'M-.36 -.06H.36V.42H-.36Z', '#a8622a', line, .036);
  for (let i = 0; i < 5; i++) { const y = -.035 + i * .092; cPath(g, `M-.38 ${y}H.38V${y + .088}H-.38Z`, cGrad(g, 0, y, 0, y + .09, '#f2b26a', '#c07630', '#8a4c18'), line, .018); for (const x of [-.38, .38]) cDot(g, x, y + .044, .046, '#ffdca2', line, .02); }
  cPath(g, 'M-.47 .0L0 -.40L.47 .0L.40 .07L0 -.27L-.40 .07Z', cGrad(g, 0, -.4, 0, .05, '#7fdc8e', '#2f9a55', '#1a6a3a'), '#0a3218', .034); cPath(g, 'M0 -.27L.30 -.02H-.30Z', '#c07630', line, .024); cPath(g, 'M-.36 -.055L0 -.36', null, 'rgba(235,255,235,.7)', .022); cDot(g, 0, -.115, .05, '#ffe48a', line, .022);
  cPath(g, 'M-.25 .42V.16Q-.25 .09 -.17 .09Q-.09 .09 -.09 .16V.42Z', '#7a2414', line, .026); cDot(g, -.125, .27, .018, '#ffd45a');
  cPath(g, 'M.03 .10H.27V.30H.03Z', '#ffe27a', line, .03); cPath(g, 'M.15 .10V.30M.03 .20H.27', null, line, .022);
});

/* ---------- Dinosaurs ---------- */
const DNP = SYMBOLSETS.dino.paint;
DNP[0] = inCell(g => {                   // T. rex, facing right
  const line = '#0e3a12', d = 'M-.02 -.40C.06 -.49 .30 -.49 .40 -.42C.47 -.37 .48 -.28 .45 -.22L.24 -.17L.42 -.13C.40 -.07 .32 -.05 .22 -.06C.22 -.01 .22 .02 .22 .06C.23 .14 .20 .21 .14 .25L.13 .36L.24 .39Q.28 .46 .22 .46H.0L-.02 .30L-.11 .27L-.13 .36L-.04 .39Q0 .46 -.05 .46H-.25L-.25 .22C-.32 .17 -.42 .06 -.48 -.12C-.38 -.02 -.28 .02 -.20 -.02C-.10 -.07 -.06 -.14 -.05 -.22C-.07 -.29 -.06 -.35 -.02 -.40Z';
  cPath(g, d, cGrad(g, -.2, -.45, .1, .46, '#c9f56a', '#6fd03a', '#2f8f2a'), line, .036); g.save(); g.clip(new Path2D(d));
  cPath(g, 'M.22 -.08C.10 -.02 .10 .12 .03 .22C.0 .28 .10 .32 .16 .24C.24 .16 .24 .0 .22 -.08Z', '#f4f8bc'); for (const [x, y, a] of [[-.05, -.30, .3], [-.05, -.12, .2], [-.13, .0, -.3], [-.24, .06, -.6], [-.35, .02, -.8]]) { g.save(); g.translate(x, y); g.rotate(a); cPath(g, 'M-.06 0H.04', null, '#1f7426', .042); g.restore(); } g.restore();
  cPath(g, d, null, line, .036); cPath(g, 'M.45 -.22L.17 -.165Q.13 -.155 .11 -.17', null, line, .024);
  for (const x of [.25, .31, .37]) cPath(g, `M${x} ${-.188 - (x - .25) * .2}L${x + .025} ${-.135 - (x - .25) * .1}L${x + .05} ${-.198 - (x - .25) * .2}Z`, '#ffffff', line, .01);
  cDot(g, .16, -.335, .048, '#fffbe0', line, .02); cDot(g, .175, -.33, .023, '#14200c'); cDot(g, .39, -.36, .016, line); cPath(g, 'M.17 .05C.24 .04 .30 .07 .30 .12M.30 .12L.345 .105M.30 .12L.325 .155', null, line, .066); cPath(g, 'M.17 .05C.24 .04 .30 .07 .30 .12', null, '#a4ec5c', .036); cPath(g, 'M.30 .12L.335 .107M.30 .12L.32 .147', null, '#f4f8bc', .024); cPath(g, 'M.03 -.40Q.13 -.445 .27 -.43', null, 'rgba(255,255,255,.75)', .026);
});
DNP[1] = inCell(g => {                   // long-neck, facing left
  const line = '#12295e', d = 'M-.45 -.36C-.44 -.45 -.32 -.49 -.24 -.44C-.15 -.39 -.15 -.29 -.155 -.20C-.16 -.10 -.13 -.04 -.05 -.05C.08 -.10 .22 -.06 .29 .05C.36 .14 .43 .15 .49 .10C.49 .22 .41 .30 .30 .29L.29 .42H.15L.14 .31Q.05 .335 -.04 .31L-.05 .42H-.19L-.20 .25C-.30 .16 -.31 .0 -.295 -.12C-.285 -.20 -.285 -.26 -.31 -.28C-.37 -.26 -.45 -.28 -.45 -.36Z';
  cPath(g, d, cGrad(g, -.2, -.45, .15, .42, '#a8e4ff', '#4aa0f0', '#2360c0'), line, .036); g.save(); g.clip(new Path2D(d));
  cPath(g, 'M-.31 -.05C-.27 .15 -.15 .24 .05 .24C.18 .25 .30 .24 .42 .24L.3 .33H-.25Z', '#d8f2ff'); for (const [x, y, r] of [[.02, .03, .05], [.15, .05, .045], [-.09, .08, .036], [.08, .14, .034], [.25, .14, .03], [-.21, -.18, .028], [-.215, -.05, .026]]) cDot(g, x, y, r, '#1f58b8'); g.restore();
  cPath(g, d, null, line, .036); cPath(g, 'M-.19 .40H-.05M.15 .40H.29', null, '#d8f2ff', .024); cDot(g, -.305, -.385, .034, '#ffffff', line, .016); cDot(g, -.312, -.383, .017, '#0c1836'); cDot(g, -.415, -.375, .012, line); cPath(g, 'M-.435 -.315Q-.38 -.295 -.335 -.315', null, line, .018); cPath(g, 'M-.19 -.38C-.175 -.30 -.19 -.20 -.185 -.12', null, 'rgba(255,255,255,.65)', .022);
}, 0, 0.025);
DNP[2] = inCell(g => {                   // triceratops, head on
  const line = '#5e2206'; let p = ''; const n = 9;
  // the frill, scalloped
  for (let i = 0; i <= n; i++) { const a = Math.PI * (.94 + i / n * 1.12), x = Math.cos(a) * .43, y = -.03 + Math.sin(a) * .41; if (!i) p = `M${x.toFixed(3)} ${y.toFixed(3)}`; else { const m = a - Math.PI * 1.12 / n / 2; p += `Q${(Math.cos(m) * .525).toFixed(3)} ${(-.03 + Math.sin(m) * .505).toFixed(3)} ${x.toFixed(3)} ${y.toFixed(3)}`; } }
  cPath(g, p + 'L.20 .22H-.20Z', cGrad(g, 0, -.48, 0, .2, '#ffb04a', '#f0701c', '#b8440a'), line, .036);
  for (let i = 0; i < 5; i++) { const a = Math.PI * (1.1 + i * .2); cDot(g, Math.cos(a) * .33, -.03 + Math.sin(a) * .32, .045, '#ffe07a', 'rgba(94,34,6,.6)', .016); }
  cPath(g, 'M-.22 -.10C-.20 -.22 .20 -.22 .22 -.10C.26 .02 .20 .14 .15 .24C.12 .38 .06 .47 0 .47C-.06 .47 -.12 .38 -.15 .24C-.20 .14 -.26 .02 -.22 -.10Z', cGrad(g, 0, -.2, 0, .46, '#ffd694', '#ffab4c', '#e27a20'), line, .034); cPath(g, 'M-.115 .33Q0 .28 .115 .33C.09 .42 .05 .465 0 .465C-.05 .465 -.09 .42 -.115 .33Z', '#fff0cc', line, .022);
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1); cPath(g, 'M.09 -.10C.13 -.20 .20 -.30 .315 -.40C.32 -.26 .28 -.14 .20 -.05Z', cGrad(g, .1, -.1, .3, -.4, '#e8d6ae', '#ffffff'), line, .028); cDot(g, .135, .055, .046, '#ffffff', line, .018); cDot(g, .13, .06, .025, '#2a0f04'); cDot(g, .045, .245, .016, line); g.restore(); }
  cPath(g, 'M-.055 .20C-.045 .10 -.02 .03 .0 -.03C.02 .03 .045 .10 .055 .20Q0 .23 -.055 .20Z', '#fffaf0', line, .026);
});
DNP[3] = inCell(g => {                   // an egg, hatching
  const line = '#4b2a6e', X = .0;
  cPath(g, 'M-.38 .36C-.30 .28 -.22 .34 -.16 .30H.16C.22 .34 .30 .28 .38 .36C.42 .44 .30 .47 0 .47C-.30 .47 -.42 .44 -.38 .36Z', cGrad(g, 0, .3, 0, .47, '#f0c46a', '#a86c1c'), '#4a2a06', .032);
  const egg = 'M0 -.47C.17 -.47 .33 -.16 .33 .08C.33 .28 .19 .41 0 .41C-.19 .41 -.33 .28 -.33 .08C-.33 -.16 -.17 -.47 0 -.47Z';
  cPath(g, egg, cBall(g, X, 0, .42, '#ffffff', '#f3e4ff', '#b99ad8'), line, .036); g.save(); g.clip(new Path2D(egg));
  for (const [x, y, a, b] of [[-.15, .12, .085, .10], [.13, .22, .10, .075], [.20, -.08, .075, .095], [-.03, -.36, .075, .055], [-.26, -.13, .05, .07], [-.08, .33, .07, .05]]) { g.beginPath(); g.ellipse(x, y, a, b, .3, 0, 7); g.fillStyle = '#a45cf0'; g.fill(); g.strokeStyle = 'rgba(75,42,110,.5)'; g.lineWidth = .014; g.stroke(); }
  g.restore(); cPath(g, 'M-.285 -.14L-.17 -.20L-.12 -.10L-.02 -.19L.05 -.09L.11 -.17', null, line, .034);
  g.save(); g.translate(-.15, -.29); g.rotate(.5); g.beginPath(); g.ellipse(0, 0, .035, .075, 0, 0, 7); g.fillStyle = '#ffffff'; g.fill(); g.restore();
  cPath(g, 'M-.30 .41L-.18 .37M-.06 .43L.10 .39M.20 .42L.31 .38', null, 'rgba(74,42,6,.65)', .02);
});
DNP[4] = inCell(g => {                   // footprint: one broad foot, three thick clawed toes
  const line = '#5e0a24', T = [[-.72, -.05, .27], [0, 0, .33], [.72, .05, .27]], at = (t, f) => { g.save(); g.translate(t[1], .20); g.rotate(t[0]); f(t[2]); g.restore(); };
  for (const t of T) at(t, l => cPath(g, `M-.085 ${-l - .12}Q-.05 ${-l - .28} .0 ${-l - .335}Q.05 ${-l - .28} .085 ${-l - .12}Z`, '#fffdf2', line, .036));
  const foot = (grow, f) => { g.fillStyle = f; for (const t of T) at(t, l => { g.beginPath(); g.ellipse(0, -l, .118 + grow, .175 + grow, 0, 0, 7); g.fill(); g.beginPath(); g.rect(-.095 - grow, -l, .19 + grow * 2, l); g.fill(); }); g.beginPath(); g.ellipse(0, .27, .235 + grow, .185 + grow, 0, 0, 7); g.fill(); };
  foot(.022, line); foot(-.012, cGrad(g, -.3, -.35, .2, .45, '#ff9aa8', '#f04668', '#b0183e'));
  for (const t of T) at(t, l => { cPath(g, `M-.075 ${-l + .07}Q0 ${-l + .11} .075 ${-l + .07}`, null, 'rgba(94,10,36,.6)', .026); cPath(g, `M-.06 ${-l - .09}Q-.075 ${-l - .04} -.072 ${-l + .02}`, null, 'rgba(255,255,255,.95)', .028); });
  cPath(g, 'M-.14 .19Q0 .12 .14 .19', null, 'rgba(94,10,36,.6)', .026); cPath(g, 'M-.165 .25Q-.165 .33 -.10 .38', null, 'rgba(255,255,255,.9)', .028);
}, 0, 0.01);
DNP[5] = inCell(g => {                   // volcano
  const line = '#3a1230', cone = 'M-.13 -.14H.13C.17 .08 .30 .28 .46 .42H-.46C-.30 .28 -.17 .08 -.13 -.14Z';
  for (const [x, y, r] of [[-.17, -.33, .10], [.17, -.35, .095], [0, -.38, .11]]) cDot(g, x, y, r, null, '#54465e', .05); for (const [x, y, r] of [[-.17, -.33, .10], [.17, -.35, .095], [0, -.38, .11], [0, -.29, .08]]) cDot(g, x, y, r, cBall(g, x, y, r, '#ffffff', '#d9d2e4', '#a79cb8'));
  cPath(g, 'M-.10 -.13C-.10 -.24 -.05 -.24 -.04 -.33C.0 -.27 .02 -.30 .05 -.36C.06 -.26 .11 -.24 .10 -.13Z', '#ffce3a', '#8a1c04', .026);
  cPath(g, cone, cGrad(g, -.3, 0, .3, .1, '#c99ab8', '#8a5a88', '#55305c'), line, .036); g.save(); g.clip(new Path2D(cone));
  cPath(g, 'M-.15 -.2H.15L.13 .02Q.10 .09 .075 .02Q.05 -.03 .03 .06L.02 .22Q-.02 .30 -.05 .21L-.055 .08Q-.075 .02 -.10 .07Q-.14 .10 -.15 0Z', cGrad(g, 0, -.15, 0, .27, '#ffe25a', '#ff8a1c', '#ee3a12'), '#7a1404', .022); cPath(g, 'M.17 .16L.26 .30M-.22 .19L-.31 .33M.10 .24L.15 .36M-.12 .28L-.17 .38', null, 'rgba(58,18,48,.55)', .024); g.restore();
  cPath(g, cone, null, line, .036); g.beginPath(); g.ellipse(0, -.14, .13, .035, 0, 0, 7); g.fillStyle = '#fff2a0'; g.fill(); g.strokeStyle = '#7a1404'; g.lineWidth = .024; g.stroke();
  for (const [x, y] of [[-.30, -.17], [.30, -.16]]) cDot(g, x, y, .032, '#ffa02a', '#7a1404', .018);
}, 0, 0.018);

/* ---------- Space ---------- */
const SPCP = SYMBOLSETS.space.paint;
const softOval = (g, x, y, a, b, rot, f) => { g.save(); g.translate(x, y); g.rotate(rot); g.beginPath(); g.ellipse(0, 0, a, b, 0, 0, 7); g.fillStyle = f; g.fill(); g.restore(); };
SPCP[0] = inCell(g => {                   // rocket, climbing to the right
  g.rotate(.66); const line = '#3b0d1a';
  cPath(g, 'M-.10 .26C-.17 .36 -.08 .42 -.075 .50C-.02 .46 .0 .54 .03 .56C.03 .48 .09 .47 .085 .42C.15 .38 .14 .32 .10 .26Z', cGrad(g, 0, .26, 0, .55, '#fff2a0', '#ffb01e', '#f0441a'), '#7a1a04', .026);
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1); cPath(g, 'M.13 .02C.25 .08 .31 .20 .29 .37C.23 .29 .17 .26 .09 .26Z', cGrad(g, .1, 0, .3, .3, '#ff8a80', '#ee2f42', '#a80f2a'), line, .032); g.restore(); }
  const body = 'M0 -.56C.13 -.44 .18 -.28 .18 -.10C.18 .06 .15 .18 .11 .28H-.11C-.15 .18 -.18 .06 -.18 -.10C-.18 -.28 -.13 -.44 0 -.56Z';
  cPath(g, body, cGrad(g, -.18, 0, .18, 0, '#ffffff', '#eef3fb', '#a9b7cc'), line, .036); g.save(); g.clip(new Path2D(body)); cPath(g, 'M-.3 -.6H.3V-.335Q0 -.27 -.3 -.335Z', cGrad(g, -.16, 0, .16, 0, '#ff8a80', '#ee2f42', '#b3122c'), line, .026); cPath(g, 'M-.3 .175Q0 .23 .3 .175V.4H-.3Z', '#ee2f42', line, .024); g.restore(); cPath(g, body, null, line, .036);
  cDot(g, 0, -.10, .098, '#ffcf3a', line, .026); cDot(g, 0, -.10, .062, cBall(g, 0, -.10, .062, '#dff8ff', '#4fb8f2', '#1a63b0'), line, .018); cPath(g, 'M0 .06V.27', null, line, .075); cPath(g, 'M0 .06V.27', null, '#ff8a80', .036); cPath(g, 'M-.125 -.18C-.12 -.30 -.09 -.40 -.045 -.46', null, 'rgba(255,255,255,.9)', .026);
}, -0.020, 0.010);
SPCP[1] = inCell(g => {                   // ringed planet
  const line = '#0b3a3c', ring = (a0, a1) => { for (const [w, c] of [[.135, '#5a1040'], [.080, '#ff7cba'], [.024, '#ffd6ea']]) { g.beginPath(); g.ellipse(0, 0, .435, .125, 0, a0, a1); g.lineWidth = w; g.strokeStyle = c; g.stroke(); } };
  g.rotate(-.42); g.lineCap = 'butt'; ring(Math.PI, Math.PI * 2);
  cDot(g, 0, 0, .295, cBall(g, 0, 0, .3, '#d9fff0', '#3fd0b0', '#0d7f80'), line, .036); g.save(); g.beginPath(); g.arc(0, 0, .28, 0, 7); g.clip(); cPath(g, 'M-.4 -.15Q0 -.08 .4 -.17', null, 'rgba(230,255,246,.7)', .05); cPath(g, 'M-.4 -.04Q0 .03 .4 -.06', null, 'rgba(6,92,98,.45)', .055); cPath(g, 'M-.4 .19Q0 .26 .4 .17', null, 'rgba(6,92,98,.5)', .06); softOval(g, -.10, -.205, .065, .026, -.25, 'rgba(255,255,255,.9)'); g.restore();
  ring(-.02, Math.PI + .02); cDot(g, .02, .19, .001, null);
});
SPCP[2] = inCell(g => {                   // astronaut's helmet
  const line = '#1f2d4d';
  cPath(g, 'M-.30 .27H.30C.40 .30 .42 .38 .42 .46H-.42C-.42 .38 -.40 .30 -.30 .27Z', cGrad(g, 0, .27, 0, .46, '#ffffff', '#b9c6da'), line, .034); cPath(g, 'M-.30 .36H.30', null, '#ff8a2a', .044);
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1); cPath(g, 'M.36 -.16H.42Q.47 -.16 .47 -.11V.07Q.47 .12 .42 .12H.36Z', cGrad(g, 0, -.15, 0, .12, '#ffb35a', '#e8641a'), line, .03); g.restore(); }
  cPath(g, 'M.32 -.28L.375 -.43', null, line, .06); cPath(g, 'M.32 -.28L.375 -.43', null, '#dfe7f2', .028); cDot(g, .38, -.44, .038, '#ff4a4a', line, .02);
  cPath(g, 'M0 -.47C.27 -.47 .40 -.27 .40 -.05C.40 .17 .29 .32 0 .32C-.29 .32 -.40 .17 -.40 -.05C-.40 -.27 -.27 -.47 0 -.47Z', cBall(g, 0, -.07, .42, '#ffffff', '#eff4fb', '#a3b3cc'), line, .036);
  const v = 'M0 -.29C.21 -.29 .30 -.17 .30 -.04C.30 .12 .20 .20 0 .20C-.20 .20 -.30 .12 -.30 -.04C-.30 -.17 -.21 -.29 0 -.29Z';
  cPath(g, v, cGrad(g, -.2, -.3, .2, .2, '#8fdcff', '#2a78d8', '#1a2c86', '#5a2a9a'), line, .06); cPath(g, v, null, '#ffc93a', .026); g.save(); g.clip(new Path2D(v));
  cDot(g, .10, .30, .20, '#46c98a'); cPath(g, 'M-.05 .17Q.10 .06 .25 .16', null, 'rgba(220,255,240,.7)', .02); for (const [x, y, r] of [[.12, -.14, .016], [.19, -.03, .012], [.02, -.04, .013], [-.07, .08, .012]]) cDot(g, x, y, r, '#ffffff'); g.restore();
  cPath(g, 'M-.215 -.03C-.21 -.13 -.15 -.19 -.07 -.205', null, 'rgba(255,255,255,.95)', .044); cPath(g, 'M-.30 -.25C-.25 -.35 -.15 -.40 -.05 -.41', null, '#ffffff', .03);
});
SPCP[3] = inCell(g => {                   // moon rover, heading right
  const line = '#4a2204';
  cPath(g, 'M-.27 -.02V-.24', null, '#1c2836', .066); cPath(g, 'M-.27 -.02V-.24', null, '#d5dfea', .032);
  cPath(g, 'M-.47 -.33C-.41 -.17 -.24 -.12 -.09 -.20Z', cGrad(g, -.4, -.33, -.2, -.14, '#ffffff', '#9fb1c6'), '#1c2836', .03); cPath(g, 'M-.28 -.26L-.225 -.385', null, '#1c2836', .044); cDot(g, -.22, -.40, .034, '#ff4a4a', '#1c2836', .02);
  cPath(g, 'M.24 .0V-.18', null, '#1c2836', .066); cPath(g, 'M.24 .0V-.18', null, '#d5dfea', .032); cPath(g, 'M.13 -.33H.33Q.38 -.33 .38 -.28V-.20Q.38 -.15 .33 -.15H.13Z', cGrad(g, 0, -.33, 0, -.15, '#ffffff', '#b4c3d6'), '#1c2836', .03); cDot(g, .31, -.24, .052, '#59c8ff', '#1c2836', .022); cDot(g, .295, -.255, .016, '#ffffff');
  cPath(g, 'M-.42 -.03H.36L.45 .10V.21H-.42Z', cGrad(g, 0, -.03, 0, .21, '#ffd866', '#ffab24', '#d8740c'), line, .036); cPath(g, 'M-.36 .02H.0V.13H-.36Z', '#234fa8', line, .022); cPath(g, 'M-.27 .02V.13M-.18 .02V.13M-.09 .02V.13M-.36 .075H0', null, '#9fd0ff', .013); cDot(g, .12, .075, .036, '#ff5a3a', line, .018); cPath(g, 'M.21 .04H.31M.21 .10H.33', null, 'rgba(74,34,4,.7)', .02);
  for (const x of [-.31, 0, .31]) { cDot(g, x, .28, .135, null, '#dbe4ee', .035); cDot(g, x, .28, .13, '#3c4756', '#141c26', .032); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .2; cPath(g, `M${x + Math.cos(a) * .085} ${.28 + Math.sin(a) * .085}L${x + Math.cos(a) * .118} ${.28 + Math.sin(a) * .118}`, null, '#9fb0c2', .022); } cDot(g, x, .28, .06, '#e8eef5', '#141c26', .022); }
}, 0, 0.004);
SPCP[4] = inCell(g => {                   // flying saucer and its beam
  const line = '#25314a';
  cPath(g, 'M-.13 .02L-.31 .47H.31L.13 .02Z', cGrad(g, 0, 0, 0, .47, '#f4ffb0', 'rgba(180,255,90,.92)', 'rgba(120,226,60,.75)'), 'rgba(56,110,20,.85)', .02); cPath(g, 'M-.04 .1L-.10 .44M.05 .1L.12 .44', null, 'rgba(255,255,255,.6)', .026);
  cPath(g, 'M-.225 -.14C-.235 -.58 .235 -.58 .225 -.14Z', cGrad(g, -.2, -.45, .2, -.1, '#f2fff8', '#93ecd0', '#36ac92'), line, .034);
  cPath(g, 'M-.05 -.10V-.20H.05V-.10Z', '#6acb34', '#1f4a10', .02); cPath(g, 'M0 -.175C-.06 -.19 -.125 -.25 -.12 -.315C-.11 -.40 .11 -.40 .12 -.315C.125 -.25 .06 -.19 0 -.175Z', '#86e446', '#1f4a10', .024); for (const k of [-1, 1]) softOval(g, k * .053, -.29, .027, .044, k * .5, '#0c1c08'); for (const x of [-.058, .046]) cDot(g, x, -.308, .01, '#ffffff'); cPath(g, 'M-.18 -.24C-.175 -.36 -.13 -.42 -.07 -.445', null, 'rgba(255,255,255,.95)', .026);
  g.beginPath(); g.ellipse(0, -.05, .47, .165, 0, 0, 7); g.fillStyle = cGrad(g, 0, -.2, 0, .1, '#ffffff', '#b7c6e2', '#6e80aa'); g.fill(); g.strokeStyle = line; g.lineWidth = .036; g.stroke(); g.beginPath(); g.ellipse(0, -.125, .27, .062, 0, 0, 7); g.fillStyle = '#93a6cc'; g.fill(); g.lineWidth = .02; g.stroke(); cPath(g, 'M-.21 -.155C-.12 -.10 .12 -.10 .21 -.155', null, '#dfe9fa', .024);
  [[-.34, -.045, '#ff5a6a'], [-.18, .015, '#ffd23a'], [0, .035, '#5ad0ff'], [.18, .015, '#ffd23a'], [.34, -.045, '#ff5a6a']].forEach(([x, y, c]) => { cDot(g, x, y, .043, c, line, .02); cDot(g, x - .012, y - .014, .012, '#ffffff'); });
}, 0, 0.012);
SPCP[5] = inCell(g => {                   // satellite
  g.rotate(.62); g.scale(.76, .76); const line = '#14264e';
  cPath(g, 'M-.46 0H.46', null, line, .075); cPath(g, 'M-.46 0H.46', null, '#cfdbea', .034);
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1); cPath(g, 'M.205 -.165H.525V.165H.205Z', cGrad(g, .2 * k, -.16, .5 * k, .16, '#8fd0ff', '#2f7cf0', '#1a3fae'), line, .036); cPath(g, 'M.31 -.15V.15M.42 -.15V.15M.22 0H.51', null, '#d8efff', .017); g.restore(); }
  cPath(g, 'M0 -.18V-.36', null, line, .066); cPath(g, 'M0 -.18V-.36', null, '#cfdbea', .03); cPath(g, 'M-.155 -.42C-.13 -.26 .13 -.26 .155 -.42Z', cGrad(g, -.15, -.4, .15, -.3, '#ffffff', '#a9bad0'), line, .03); cDot(g, 0, -.445, .034, '#ff5a4a', line, .02);
  cPath(g, 'M-.125 -.21H.125V.24H-.125Z', cGrad(g, -.12, 0, .12, .1, '#fff0a0', '#ffc02c', '#c97c08'), '#4a2a02', .034); cPath(g, 'M-.12 -.10H.12M-.12 .13H.12', null, 'rgba(74,42,2,.65)', .02); cDot(g, 0, .015, .062, '#2c3c60', '#4a2a02', .02); cDot(g, -.016, -.002, .02, '#8fdcff');
}, 0.02, -0.005);

/* ---------- Pirates ---------- */
const PIRP = SYMBOLSETS.pirate.paint;
PIRP[0] = inCell(g => {                   // pirate ship, sailing right
  const line = '#3a1808', sail = '#5a3a1c';
  for (const x of [-.17, .13]) { cPath(g, `M${x} .16V-.46`, null, line, .07); cPath(g, `M${x} .16V-.45`, null, '#d99a52', .032); } cPath(g, 'M.33 .10L.47 -.04', null, line, .066); cPath(g, 'M.33 .10L.47 -.04', null, '#d99a52', .03);
  cPath(g, 'M.13 -.485L-.055 -.45L-.02 -.415L-.055 -.375L.13 -.385Z', '#343a56', '#e9edf8', .02);
  cPath(g, 'M-.31 -.31H-.05C-.01 -.19 -.01 -.07 -.06 .06H-.33C-.27 -.07 -.27 -.19 -.31 -.31Z', cGrad(g, -.3, 0, 0, 0, '#fffdf2', '#ead9b4'), sail, .028); cPath(g, 'M.0 -.36H.29C.35 -.21 .34 -.07 .28 .06H-.02C.05 -.08 .05 -.22 .0 -.36Z', cGrad(g, 0, 0, .33, 0, '#fffdf2', '#ead9b4'), sail, .028);
  cPath(g, 'M-.285 -.215H-.03M-.275 -.075H-.03M.03 -.25H.32M.035 -.10H.32', null, '#e8323e', .056);
  cPath(g, 'M-.47 .02L-.33 .04V.13H.28L.41 .07C.40 .25 .32 .37 .20 .41H-.29C-.40 .34 -.46 .18 -.47 .02Z', cGrad(g, 0, .03, 0, .41, '#e79a4e', '#b5642a', '#743612'), line, .036); cPath(g, 'M-.43 .20H.355', null, '#ffd24a', .034); cPath(g, 'M-.38 .305H.29', null, 'rgba(58,24,8,.6)', .018); for (const x of [-.24, -.08, .08, .23]) cDot(g, x, .27, .032, '#2a1208', '#ffd98a', .014);
  cPath(g, 'M-.48 .42C-.42 .35 -.36 .35 -.30 .41C-.24 .47 -.18 .47 -.12 .41C-.06 .35 0 .35 .06 .41C.12 .47 .18 .47 .24 .41C.30 .35 .38 .35 .46 .42V.48H-.48Z', cGrad(g, 0, .36, 0, .48, '#a4f0ff', '#2f9fd8'), '#0c4668', .026);
});
PIRP[1] = inCell(g => {                   // treasure chest
  g.translate(0, .02); g.scale(.95, .94); const line = '#2a0f4c', gold = () => cGrad(g, 0, -.3, 0, .4, '#fff0a0', '#ffc62e', '#cf860c');
  cPath(g, 'M-.40 -.14C-.42 -.40 -.32 -.47 -.24 -.47H.24C.32 -.47 .42 -.40 .40 -.14Z', cGrad(g, 0, -.47, 0, -.14, '#b88af8', '#7a48d0', '#44208c'), line, .036); cPath(g, 'M-.33 -.14C-.33 -.29 -.27 -.35 -.20 -.35H.20C.27 -.35 .33 -.29 .33 -.14Z', '#220a40'); cPath(g, 'M-.25 -.465C-.32 -.40 -.345 -.30 -.34 -.17M.25 -.465C.32 -.40 .345 -.30 .34 -.17', null, line, .082); cPath(g, 'M-.25 -.455C-.32 -.40 -.345 -.30 -.34 -.17M.25 -.455C.32 -.40 .345 -.30 .34 -.17', null, '#ffc62e', .044);
  for (const [x, y] of [[-.24, -.13], [.24, -.13], [-.11, -.16], [.12, -.16], [0, -.21], [-.17, -.05], [.06, -.07], [.18, -.05], [-.05, -.06]]) { cDot(g, x, y, .092, cBall(g, x, y, .092, '#fff6b8', '#ffd03a', '#e09a10'), '#8a5200', .02); cDot(g, x, y, .048, null, 'rgba(138,82,0,.6)', .014); }
  cPath(g, 'M.10 -.29L.20 -.29L.24 -.23L.15 -.12L.06 -.23Z', cGrad(g, .06, -.3, .22, -.1, '#c8fff0', '#2fd0a4', '#0d8c74'), '#064a40', .02); cPath(g, 'M.06 -.23H.24M.12 -.23L.15 -.13L.18 -.23', null, 'rgba(255,255,255,.75)', .012); cDot(g, -.15, -.22, .056, '#ff5a78', '#6a0c28', .018); cDot(g, -.167, -.237, .016, '#ffffff');
  cPath(g, 'M-.43 -.03H.43L.40 .43H-.40Z', cGrad(g, 0, -.03, 0, .43, '#b88af8', '#8450dc', '#4c2698'), line, .036); cPath(g, 'M-.40 .13H.40M-.39 .28H.39', null, 'rgba(42,15,76,.75)', .022); cPath(g, 'M-.44 -.04H.44V.05H-.44Z', gold(), line, .026); for (const k of [-1, 1]) { g.save(); g.scale(k, 1); cPath(g, 'M.25 .05H.345L.335 .43H.245Z', '#ffc62e', line, .024); cDot(g, .295, .13, .018, '#8a5200'); cDot(g, .29, .35, .018, '#8a5200'); g.restore(); }
  cPath(g, 'M-.095 -.02H.095V.14Q.095 .21 0 .23Q-.095 .21 -.095 .14Z', gold(), line, .028); cDot(g, 0, .07, .032, line); cPath(g, 'M0 .07V.15', null, line, .028);
});
PIRP[2] = inCell(g => {                   // parrot, facing right
  const line = '#5a0a14';
  cPath(g, 'M-.19 .18L-.31 .50L-.21 .47L-.15 .53L-.03 .24Z', cGrad(g, -.2, .2, -.15, .5, '#3f8cf0', '#1a4cb8'), '#0c2460', .03); cPath(g, 'M-.18 .26L-.235 .46', null, '#ffd23a', .034);
  cPath(g, 'M-.18 .33H.36', null, line, .095); cPath(g, 'M-.18 .33H.36', null, '#c98444', .05);
  cPath(g, 'M.02 -.47C.20 -.49 .29 -.37 .28 -.25C.27 -.17 .24 -.12 .25 -.03C.26 .14 .17 .30 .0 .30C-.16 .30 -.27 .20 -.27 .02C-.27 -.16 -.16 -.20 -.14 -.30C-.13 -.41 -.07 -.46 .02 -.47Z', cGrad(g, -.2, -.45, .15, .3, '#ff8a70', '#f0303a', '#b0122a'), line, .036);
  cPath(g, 'M-.06 -.13C-.22 -.10 -.31 .04 -.31 .24C-.31 .33 -.29 .39 -.27 .43C-.12 .37 .06 .22 .09 .02C.09 -.08 .02 -.14 -.06 -.13Z', '#2f7cf0', '#0c2460', .032); cPath(g, 'M-.06 -.13C-.19 -.10 -.26 -.01 -.285 .11C-.16 .13 .02 .10 .09 .02C.09 -.08 .02 -.14 -.06 -.13Z', '#ffcf32', '#0c2460', .022); cPath(g, 'M-.285 .11C-.16 .13 .02 .10 .09 .02C.08 .10 .05 .16 .01 .215C-.10 .26 -.22 .26 -.31 .23Z', '#3fc46a', '#0c2460', .02);
  softOval(g, .125, -.30, .115, .10, .1, '#fffaf0'); cPath(g, 'M.20 -.41C.33 -.45 .43 -.33 .40 -.15C.36 -.19 .31 -.20 .25 -.20C.20 -.24 .18 -.34 .20 -.41Z', cGrad(g, .2, -.4, .4, -.2, '#fff4c8', '#f0b848'), '#4a2a06', .028); cPath(g, 'M.24 -.20C.29 -.20 .32 -.18 .34 -.15C.32 -.10 .26 -.11 .23 -.14Z', '#4a3a30', '#241408', .02);
  cDot(g, .11, -.31, .045, '#ffffff', line, .016); cDot(g, .118, -.31, .026, '#140a0a'); cDot(g, .11, -.32, .009, '#ffffff'); cPath(g, 'M-.08 -.36C-.05 -.42 .01 -.435 .07 -.43', null, 'rgba(255,255,255,.75)', .028); cPath(g, 'M.03 .29V.37M.10 .28V.37', null, '#4a3a30', .036);
}, -0.030, -0.015);
PIRP[3] = inCell(g => {                   // spyglass
  g.rotate(-.72); const line = '#1c2536', brass = y => cGrad(g, 0, -y, 0, y, '#ffffff', '#cfdbe8', '#8899b0', '#44536a');
  cPath(g, 'M-.53 -.075H-.23V.075H-.53Z', brass(.075), line, .036); cPath(g, 'M-.585 -.105H-.50V.105H-.585Z', brass(.1), line, .03); cPath(g, 'M-.28 -.115H.08V.115H-.28Z', cGrad(g, 0, -.11, 0, .11, '#5a6c8c', '#2c3a58', '#141c30'), '#0a1020', .036); cPath(g, 'M-.19 -.10L-.13 .10M-.10 -.10L-.04 .10M-.01 -.10L.045 .08', null, 'rgba(190,205,230,.35)', .02);
  cPath(g, 'M-.305 -.13H-.225V.13H-.305Z', brass(.13), line, .028); cPath(g, 'M.05 -.16H.47V.16H.05Z', brass(.16), line, .036); cPath(g, 'M.03 -.175H.125V.175H.03Z', brass(.17), line, .028); cPath(g, 'M.41 -.20H.50V.20H.41Z', brass(.2), line, .03);
  g.beginPath(); g.ellipse(.51, 0, .062, .195, 0, 0, 7); g.fillStyle = cGrad(g, .5, -.2, .52, .2, '#f0fcff', '#6cc8f4', '#2168b8'); g.fill(); g.strokeStyle = line; g.lineWidth = .028; g.stroke(); cPath(g, 'M.495 -.11Q.48 -.02 .495 .05', null, '#ffffff', .022); cPath(g, 'M.16 -.095H.37M-.47 -.035H-.33', null, 'rgba(255,255,255,.95)', .028); cPath(g, 'M-.18 -.07H.01', null, 'rgba(255,255,255,.7)', .022);
}, 0, 0);
PIRP[4] = inCell(g => {                   // pirate hat
  g.scale(.93, .93); const line = '#171a30', hat = 'M0 -.43C.15 -.43 .22 -.31 .27 -.20C.31 -.11 .39 -.09 .49 -.17C.52 .02 .45 .20 .30 .25C.12 .16 -.12 .16 -.30 .25C-.45 .20 -.52 .02 -.49 -.17C-.39 -.09 -.31 -.11 -.27 -.20C-.22 -.31 -.15 -.43 0 -.43Z';
  cPath(g, 'M.22 .24L.42 .33L.34 .36L.38 .45L.18 .33Z', '#e8323e', '#5a0814', .028); cPath(g, 'M-.27 .18C-.27 .30 -.24 .36 -.20 .38C-.08 .33 .08 .33 .20 .38C.24 .36 .27 .30 .27 .18Z', cGrad(g, 0, .2, 0, .38, '#ff6a60', '#c8202e'), '#5a0814', .032); for (const [x, y] of [[-.17, .29], [-.06, .265], [.06, .265], [.17, .29]]) cDot(g, x, y, .019, '#ffffff');
  cPath(g, hat, null, line, .10); cPath(g, hat, cGrad(g, 0, -.42, 0, .25, '#8a92d0', '#4d558f', '#2b3060'), '#ffcf3a', .05);
  const bone = (a) => { g.save(); g.translate(0, -.045); g.scale(.9, .9); g.rotate(a); for (const [w, c] of [[.085, line], [.045, '#ffffff']]) cPath(g, 'M-.19 0H.19', null, c, w); for (const x of [-.20, .20]) for (const y of [-.026, .026]) cDot(g, x, y, .036, '#ffffff'); g.restore(); }; bone(.5); bone(-.5);
  g.save(); g.translate(0, -.045); g.scale(.92, .92);
  cPath(g, 'M0 -.27C.12 -.27 .155 -.18 .145 -.10C.14 -.04 .09 -.035 .085 .0V.045H-.085V0C-.09 -.035 -.14 -.04 -.145 -.10C-.155 -.18 -.12 -.27 0 -.27Z', '#ffffff', line, .028); for (const x of [-.058, .058]) softOval(g, x, -.115, .036, .042, 0, line); cPath(g, 'M0 -.065L.018 -.03H-.018Z', line); cPath(g, 'M-.028 .008V.04M.028 .008V.04', null, line, .015); g.restore();
  cPath(g, 'M-.26 -.18C-.21 -.29 -.13 -.345 -.06 -.36', null, 'rgba(255,255,255,.7)', .028);
}, 0, 0.000);
PIRP[5] = inCell(g => {                   // ship's wheel
  const line = '#4a2006', wood = '#f0a04a';
  for (const pass of [0, 1]) for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * Math.PI / 4 + Math.PI / 8); if (!pass) { cPath(g, 'M0 -.05V-.40', null, line, .085); cPath(g, 'M-.026 -.34C-.055 -.42 -.045 -.48 0 -.49C.045 -.48 .055 -.42 .026 -.34Z', '#ffc27a', line, .032); } else { cPath(g, 'M0 -.05V-.37', null, wood, .044); cPath(g, 'M-.01 -.07V-.35', null, '#ffdca6', .014); } g.restore(); }
  cDot(g, 0, 0, .285, null, line, .135); cDot(g, 0, 0, .285, null, cGrad(g, -.25, -.25, .25, .25, '#ffd096', '#ee9a42', '#b4621c'), .082); cDot(g, 0, 0, .285, null, 'rgba(255,240,205,.55)', .016); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; cDot(g, Math.cos(a) * .285, Math.sin(a) * .285, .022, '#ffd84a', line, .012); }
  cDot(g, 0, 0, .105, cBall(g, 0, 0, .105, '#fff8c0', '#ffc832', '#cf860c'), line, .032); cDot(g, 0, 0, .036, '#8a5200');
});

/* ---------- Castle ---------- */
const CSTP = SYMBOLSETS.castle.paint;
CSTP[0] = inCell(g => {                   // castle: one tall keep between two short towers
  const line = '#2c2648', wall = (x0, x1) => cGrad(g, x0, 0, x1, 0, '#fffaf0', '#e2d6e8', '#a998bd'), roof = (x0, x1) => cGrad(g, x0, 0, x1, 0, '#8ec4ff', '#3f7fe8', '#1f4bb0');
  for (const [x, y] of [[-.33, -.20], [.33, -.20], [0, -.50]]) { cPath(g, `M${x} ${y + .12}V${y}`, null, line, .044); cPath(g, `M${x} ${y - .02}L${x + .13} ${y + .025}L${x} ${y + .07}Z`, '#ff5a5a', '#5a0c18', .02); }
  cPath(g, 'M-.135 -.18H.135V.2H-.135Z', wall(-.135, .135), line, .034); cPath(g, 'M-.18 -.16L0 -.42L.18 -.16Z', roof(-.18, .18), line, .034); cPath(g, 'M-.04 .0V-.07Q0 -.125 .04 -.07V.0Z', '#ffd84a', line, .022);
  cPath(g, 'M-.24 .12H-.16V.17H-.08V.12H.08V.17H.16V.12H.24V.46H-.24Z', wall(-.24, .24), line, .034);
  for (const k of [-1, 1]) { const x = k * .33; cPath(g, `M${x - .105} .12H${x + .105}V.46H${x - .105}Z`, wall(x - .105, x + .105), line, .034); cPath(g, `M${x - .145} .135L${x} -.115L${x + .145} .135Z`, roof(x - .145, x + .145), line, .034); cPath(g, `M${x - .03} .30V.24Q${x} .185 ${x + .03} .24V.30Z`, '#ffd84a', line, .02); }
  cPath(g, 'M-.105 .46V.32Q-.105 .22 0 .22Q.105 .22 .105 .32V.46Z', '#6b3a1c', line, .03); cPath(g, 'M-.05 .24V.45M0 .23V.45M.05 .24V.45M-.09 .34H.09', null, '#2a1408', .016); cPath(g, 'M-.40 .38H-.35M.31 .40H.37M.05 .06H.10M-.10 -.09H-.06', null, 'rgba(44,38,72,.45)', .022);
}, 0, 0.022);
CSTP[1] = inCell(g => {                   // dragon, sitting, facing right
  const line = '#2c0f52';
  const wing = 'M.04 .06C-.02 -.16 -.14 -.38 -.39 -.47C-.37 -.37 -.41 -.29 -.49 -.23C-.40 -.22 -.36 -.15 -.38 -.06C-.29 -.10 -.23 -.05 -.22 .05C-.14 .01 -.07 .06 -.02 .14Z';
  const body = 'M.08 -.38C.13 -.46 .25 -.47 .31 -.40L.42 -.35C.49 -.32 .49 -.22 .42 -.205L.28 -.19C.25 -.12 .27 -.05 .30 .05C.34 .20 .28 .31 .20 .37H.28Q.33 .45 .26 .46H-.10C-.24 .47 -.41 .43 -.42 .27C-.42 .20 -.40 .16 -.36 .13C-.35 .22 -.31 .28 -.23 .25C-.19 .10 -.08 .02 .03 -.06C.09 -.12 .06 -.20 .05 -.26C.04 -.32 .05 -.35 .08 -.38Z';
  cPath(g, wing, cGrad(g, -.4, -.4, 0, .1, '#ffb0d8', '#ee5aa6', '#a82878'), line, .034); cPath(g, 'M.0 .06C-.10 -.12 -.22 -.30 -.38 -.45M-.03 .08C-.16 -.06 -.30 -.16 -.46 -.225M-.05 .10C-.14 .02 -.26 -.04 -.365 -.07', null, 'rgba(44,15,82,.55)', .02);
  cPath(g, 'M.12 -.40L.02 -.50L.045 -.365ZM.20 -.44L.145 -.545L.27 -.44Z', '#fff0c0', line, .024); cPath(g, 'M-.36 .16L-.45 .10L-.375 -.0L-.29 .09Z', '#ee5aa6', line, .028);
  cPath(g, body, cGrad(g, -.2, -.4, .2, .45, '#d6a8ff', '#9a55ee', '#5a24ac'), line, .036); g.save(); g.clip(new Path2D(body));
  cPath(g, 'M.36 -.18C.16 -.18 .15 -.08 .17 .04C.20 .18 .12 .30 .06 .42L.4 .34Z', '#ffe49a'); cPath(g, 'M.15 -.06H.4M.16 .03H.4M.17 .12H.4M.14 .21H.4M.10 .30H.3', null, 'rgba(122,70,10,.5)', .018); cPath(g, 'M.0 .46C-.10 .36 -.05 .18 .06 .20C.16 .22 .16 .38 .08 .46Z', '#8a44dc', line, .022); g.restore();
  cPath(g, body, null, line, .036); cDot(g, .22, -.345, .043, '#fffbe0', line, .018); cDot(g, .235, -.34, .021, '#1a0c2c'); cDot(g, .425, -.30, .014, line); cPath(g, 'M.445 -.255C.40 -.235 .34 -.24 .29 -.255', null, line, .02); cPath(g, 'M.04 -.21L-.02 -.20M.04 -.13L-.02 -.15M-.06 .0L-.10 -.05', null, '#ffb0d8', .036); cPath(g, 'M.12 -.375Q.16 -.42 .21 -.415', null, 'rgba(255,255,255,.75)', .022);
}, 0.010, 0.030);
CSTP[2] = inCell(g => {                   // knight's helm
  const line = '#1f2b40';
  cPath(g, 'M.03 -.36C.02 -.50 -.18 -.54 -.31 -.45C-.44 -.36 -.48 -.16 -.40 .02C-.38 -.05 -.36 -.08 -.33 -.10C-.34 -.04 -.32 .02 -.28 .05C-.29 -.12 -.20 -.27 .03 -.36Z', cGrad(g, -.4, -.4, -.1, 0, '#ff9a8c', '#ee2f42', '#a0102a'), '#560814', .034); cPath(g, 'M-.10 -.44C-.24 -.44 -.35 -.33 -.37 -.17M-.12 -.38C-.23 -.34 -.29 -.25 -.31 -.13', null, 'rgba(255,255,255,.5)', .02);
  const h = 'M-.27 -.10C-.27 -.32 -.12 -.41 .03 -.41C.18 -.41 .33 -.32 .33 -.10V.18C.33 .32 .17 .44 .03 .48C-.11 .44 -.27 .32 -.27 .18Z';
  cPath(g, h, cGrad(g, -.27, 0, .33, 0, '#ffffff', '#d6e0ec', '#8296b0'), line, .036); g.save(); g.clip(new Path2D(h)); cPath(g, 'M.17 -.5C.27 -.2 .27 .2 .10 .5H.4V-.5Z', 'rgba(70,92,124,.35)'); g.restore();
  cPath(g, 'M-.27 -.09Q.03 -.02 .33 -.09V.035Q.03 .10 -.27 .035Z', '#141c2c', line, .024); cPath(g, 'M-.005 -.40H.065V.46L.03 .475L-.005 .46Z', cGrad(g, 0, -.4, 0, .47, '#fff0a0', '#ffc62e', '#c9860c'), '#5a3a02', .022); cPath(g, 'M-.265 -.115Q.03 -.05 .325 -.115', null, '#5a3a02', .066); cPath(g, 'M-.255 -.115Q.03 -.05 .315 -.115', null, '#ffc62e', .036);
  for (const [x, y] of [[-.17, .17], [-.09, .19], [-.17, .25], [-.09, .27], [.15, .19], [.23, .17], [.15, .27], [.23, .25]]) cDot(g, x, y, .02, '#141c2c'); cPath(g, 'M-.21 -.17C-.20 -.27 -.13 -.33 -.06 -.35', null, '#ffffff', .032); cPath(g, h, null, line, .036);
}, 0.030, 0.015);
CSTP[3] = inCell(g => {                   // potion
  const line = '#4a0c44', f = 'M-.085 -.28V-.14C-.24 -.08 -.35 .02 -.35 .16C-.35 .35 -.20 .47 0 .47C.20 .47 .35 .35 .35 .16C.35 .02 .24 -.08 .085 -.14V-.28Z';
  cPath(g, 'M-.075 -.47H.075L.065 -.30H-.065Z', cGrad(g, -.07, 0, .07, 0, '#f2c088', '#b87438'), '#4a2408', .03);
  cPath(g, f, 'rgba(255,226,250,.55)', line, .036); g.save(); g.clip(new Path2D(f)); cPath(g, 'M-.4 .08Q-.2 .0 0 .07T.4 .06V.5H-.4Z', cGrad(g, 0, .05, 0, .47, '#ff9af0', '#ee3fc4', '#9a1590')); cPath(g, 'M-.4 .08Q-.2 .0 0 .07T.4 .06', null, '#ffe0fb', .028);
  for (const [x, y, r] of [[-.14, .23, .045], [.08, .18, .032], [.17, .30, .05], [-.03, .35, .035], [.0, -.03, .026], [.05, -.13, .02]]) cDot(g, x, y, r, 'rgba(255,255,255,.55)', '#ffffff', .014); star5(g, .0, .235, .075, '#ffe45a', '#7a3a04', .014); g.restore(); cPath(g, f, null, line, .036);
  cPath(g, 'M-.12 -.29H.12V-.225H-.12Z', '#ffd23a', '#5a3a02', .026); cPath(g, 'M-.27 .20C-.28 .08 -.22 .0 -.14 -.045', null, 'rgba(255,255,255,.95)', .044); cPath(g, 'M.25 .32C.22 .37 .17 .40 .12 .41', null, 'rgba(255,255,255,.7)', .028);
});
CSTP[4] = inCell(g => {                   // torch
  g.rotate(.42); const line = '#4a1604';
  cPath(g, 'M-.055 .0H.055L.035 .52H-.035Z', cGrad(g, -.05, 0, .05, 0, '#e2a25c', '#a8652c', '#6b3814'), line, .034); cPath(g, 'M-.055 .20H.055M-.048 .34H.048', null, line, .06); cPath(g, 'M-.045 .20H.045M-.04 .34H.04', null, '#ffc62e', .032);
  cPath(g, 'M.01 -.58C.05 -.46 .20 -.38 .20 -.20C.20 -.06 .11 .0 0 .0C-.11 .0 -.20 -.06 -.20 -.19C-.20 -.27 -.16 -.31 -.13 -.38C-.10 -.33 -.08 -.31 -.05 -.30C-.07 -.42 -.03 -.50 .01 -.58Z', cGrad(g, 0, -.55, 0, 0, '#ffb42c', '#ff6a14', '#e0300c'), '#6a1402', .034); cPath(g, 'M.02 -.36C.04 -.28 .11 -.24 .11 -.15C.11 -.06 .06 -.02 0 -.02C-.07 -.02 -.11 -.07 -.11 -.14C-.11 -.18 -.09 -.21 -.07 -.24C-.05 -.21 -.03 -.20 -.01 -.20C-.02 -.27 0 -.32 .02 -.36Z', '#ffe45a'); cPath(g, 'M.005 -.17C.03 -.12 .05 -.10 .04 -.06C.02 -.03 -.03 -.03 -.045 -.06C-.05 -.10 -.02 -.12 .005 -.17Z', '#ffffff');
  cPath(g, 'M-.17 -.05H.17L.10 .13H-.10Z', cGrad(g, -.15, 0, .15, 0, '#fff0a0', '#ffc62e', '#b8780a'), line, .034); cPath(g, 'M-.19 -.075H.19V-.01H-.19Z', '#ffd84a', line, .028); cPath(g, 'M-.055 .01L-.04 .11M.055 .01L.04 .11', null, 'rgba(74,22,4,.6)', .022);
}, -0.010, 0.010);
CSTP[5] = inCell(g => {                   // hennin: the tall cone hat and its veil
  const line = '#0a3a20';
  cPath(g, 'M.245 -.45C.40 -.40 .47 -.20 .44 .02C.42 .20 .47 .32 .40 .46C.33 .42 .30 .47 .23 .43C.26 .20 .22 .0 .20 -.36Z', cGrad(g, .2, -.4, .45, .45, 'rgba(255,255,255,.96)', 'rgba(226,240,255,.88)', 'rgba(180,206,240,.82)'), '#5a7298', .028); cPath(g, 'M.29 -.36C.36 -.14 .33 .16 .32 .38M.35 -.32C.42 -.14 .39 .10 .385 .34', null, 'rgba(90,114,152,.45)', .018);
  const c = 'M.235 -.475L-.345 .20C-.25 .37 .05 .43 .245 .32Z';
  cPath(g, c, cGrad(g, -.2, -.1, .25, .1, '#9af7b4', '#2fbe62', '#0f7a3c'), line, .036); g.save(); g.clip(new Path2D(c)); for (const [x, y] of [[-.03, .02], [.12, -.10], [.13, .10], [-.16, .15], [.01, .19], [.17, -.26]]) star5(g, x, y, .036, '#ffe06a', null, 0); g.restore();
  cPath(g, 'M-.355 .185C-.24 .31 .06 .36 .25 .25L.262 .345C.06 .47 -.28 .42 -.405 .265Z', cGrad(g, -.35, .2, .25, .4, '#fff2a8', '#ffc62e', '#cc8408'), '#6a3c02', .032);
  for (const [x, y, q] of [[-.265, .305, '#ff5a8c'], [-.10, .355, '#4ac8ff'], [.07, .36, '#ff5a8c'], [.205, .315, '#4ac8ff']]) cDot(g, x, y, .030, q, '#6a3c02', .016);
  cPath(g, 'M.11 -.27L-.20 .10', null, 'rgba(255,255,255,.8)', .032); cDot(g, .235, -.45, .04, '#ffe06a', '#6a3c02', .022);
}, -0.02, 0);

/* ---------- Winter Cabin ---------- */
const WNTP = SYMBOLSETS.winter.paint;
const flake = (g, x, y, r, w, c) => { for (let i = 0; i < 6; i++) { g.save(); g.translate(x, y); g.rotate(i * Math.PI / 3); cPath(g, `M0 0V${-r}M0 ${-r * .52}L${-r * .27} ${-r * .80}M0 ${-r * .52}L${r * .27} ${-r * .80}`, null, c, w); g.restore(); } };
WNTP[0] = inCell(g => {                   // mitten, thumb to the east: it is Michigan
  g.scale(-1, 1);
  g.rotate(.14); const line = '#5a0814', m = 'M-.17 .22C-.18 .13 -.23 .09 -.31 .03C-.42 -.05 -.45 -.15 -.39 -.21C-.32 -.28 -.22 -.21 -.15 -.10C-.17 -.32 -.09 -.47 .09 -.47C.28 -.47 .35 -.31 .34 -.12C.34 .03 .30 .13 .29 .22Z';
  cPath(g, m, cGrad(g, -.3, -.4, .3, .2, '#ff9184', '#ee3444', '#a81430'), line, .036); cPath(g, 'M-.145 -.09C-.13 -.04 -.12 .0 -.12 .05', null, 'rgba(90,8,20,.7)', .024); flake(g, .10, -.15, .155, .062, 'rgba(90,8,20,.55)'); flake(g, .10, -.15, .155, .034, '#ffffff'); cPath(g, 'M-.055 -.31C-.02 -.38 .03 -.41 .08 -.415', null, 'rgba(255,255,255,.75)', .03);
  cPath(g, 'M-.20 .17H.32Q.37 .17 .37 .22V.40Q.37 .46 .32 .46H-.20Q-.25 .46 -.25 .40V.22Q-.25 .17 -.20 .17Z', cGrad(g, -.2, .17, .3, .46, '#ffffff', '#f2f6fc', '#b7c6da'), '#33435c', .034); cPath(g, 'M-.16 .22V.41M-.07 .22V.41M.02 .22V.41M.11 .22V.41M.20 .22V.41M.29 .22V.41', null, 'rgba(51,67,92,.38)', .024);
}, 0.010, 0.000);
WNTP[1] = inCell(g => {                   // cocoa
  const line = '#5a3200';
  for (const [x, y] of [[-.21, 0], [-.04, -.03], [.12, 0]]) { cPath(g, `M${x} ${-.33 + y}C${x - .06} ${-.38 + y} ${x + .06} ${-.42 + y} ${x} ${-.47 + y}`, null, '#5a6a84', .058); cPath(g, `M${x} ${-.33 + y}C${x - .06} ${-.38 + y} ${x + .06} ${-.42 + y} ${x} ${-.47 + y}`, null, '#ffffff', .032); }
  g.beginPath(); g.ellipse(.25, .10, .15, .165, 0, 0, 7); g.strokeStyle = line; g.lineWidth = .12; g.stroke(); g.strokeStyle = '#f5a81c'; g.lineWidth = .06; g.stroke();
  cPath(g, 'M-.40 -.13H.25V.26C.25 .39 .16 .45 .04 .45H-.19C-.31 .45 -.40 .39 -.40 .26Z', cGrad(g, -.4, 0, .25, 0, '#ffec8a', '#ffc232', '#d8820c'), line, .036);
  g.beginPath(); g.ellipse(-.075, -.13, .325, .085, 0, 0, 7); g.fillStyle = '#ffe48a'; g.fill(); g.strokeStyle = line; g.lineWidth = .032; g.stroke(); g.beginPath(); g.ellipse(-.075, -.125, .265, .055, 0, 0, 7); g.fillStyle = '#6a3014'; g.fill();
  for (const [x, y, a] of [[-.22, -.18, -.25], [.05, -.175, .3], [-.085, -.205, .05]]) { g.save(); g.translate(x, y); g.rotate(a); cPath(g, 'M-.07 -.05Q0 -.085 .07 -.05V.05Q0 .085 -.07 .05Z', cGrad(g, -.07, 0, .07, 0, '#ffffff', '#ffe6ee'), '#7a5a66', .024); g.restore(); }
  cPath(g, 'M-.075 .32C-.17 .24 -.21 .19 -.21 .13C-.21 .04 -.11 .03 -.075 .10C-.04 .03 .06 .04 .06 .13C.06 .19 .02 .24 -.075 .32Z', '#ee3444', '#5a0814', .024); cPath(g, 'M-.335 .0V.24', null, 'rgba(255,255,255,.85)', .036);
}, 0.010, 0.018);
WNTP[2] = inCell(g => {                   // sled, heading right
  const line = '#3f1e08', run = 'M-.46 .39H.26C.44 .39 .50 .22 .43 .10C.38 .02 .28 .03 .27 .11';
  cPath(g, 'M.36 .06C.40 -.12 .20 -.10 .22 -.26C.23 -.33 .32 -.34 .33 -.28', null, '#3a2a10', .052); cPath(g, 'M.36 .06C.40 -.12 .20 -.10 .22 -.26C.23 -.33 .32 -.34 .33 -.28', null, '#f2e2b8', .026);
  cPath(g, 'M-.30 .10V.38M.04 .10V.38', null, line, .09); cPath(g, 'M-.30 .10V.38M.04 .10V.38', null, '#d08a48', .046); cPath(g, run, null, line, .105); cPath(g, run, null, '#3fa8f0', .056); cPath(g, 'M-.44 .378H.25', null, '#c4eaff', .016);
  // the back rest
  cPath(g, 'M-.445 .08L-.47 -.36M-.27 .08L-.295 -.36', null, line, .10); cPath(g, 'M-.46 -.29H-.29M-.455 -.13H-.28', null, line, .115); cPath(g, 'M-.46 -.29H-.29M-.455 -.13H-.28', null, '#d08a48', .058); cPath(g, 'M-.445 .08L-.47 -.36M-.27 .08L-.295 -.36', null, '#ffc98a', .05);
  cPath(g, 'M-.47 .03H.33V.13H-.47Z', cGrad(g, 0, .03, 0, .13, '#ffd9a0', '#d89450'), line, .034); cPath(g, 'M-.40 .08H-.05M.06 .08H.26', null, 'rgba(63,30,8,.45)', .016);
}, 0, -0.010);
WNTP[3] = inCell(g => {                   // ice skate, facing left, because the sled faces right
  g.scale(-1, 1);
  const line = '#33405e';
  cPath(g, 'M-.19 .22V.36M.18 .22V.36', null, line, .10); cPath(g, 'M-.19 .22V.36M.18 .22V.36', null, '#b9c8dc', .05); cPath(g, 'M-.36 .38H.32C.42 .38 .46 .32 .45 .24', null, line, .10); cPath(g, 'M-.36 .38H.32C.42 .38 .46 .32 .45 .24', null, '#e6f0fb', .05); cPath(g, 'M-.33 .395H.30', null, '#8fa6c4', .016);
  const b = 'M-.27 -.45H.05C.07 -.30 .06 -.17 .14 -.10C.24 -.03 .38 -.02 .40 .11C.41 .16 .40 .19 .38 .20H-.29C-.32 .02 -.23 -.16 -.27 -.45Z';
  cPath(g, b, cGrad(g, -.25, -.3, .3, .2, '#ffffff', '#f3f7fd', '#b4c5de'), line, .036); cPath(g, 'M-.295 .16H.40V.235H-.295Z', '#ff7ab0', '#6a1440', .028); cPath(g, 'M-.31 -.48H.085V-.37H-.30Z', cGrad(g, 0, -.48, 0, -.37, '#ffb8d6', '#f25a9c'), '#6a1440', .03);
  // four straight laces, each square to the front of the boot
  for (const [x, y, X, Y] of [[.052, -.315, -.085, -.315], [.062, -.215, -.078, -.205], [.105, -.125, -.03, -.085], [.20, -.055, .105, .045]]) { const d = `M${x} ${y}L${X} ${Y}`; cPath(g, d, null, line, .062); cPath(g, d, null, '#ff7ab0', .036); cDot(g, X, Y, .024, '#ffd6e8', line, .014); }
  cPath(g, 'M-.20 -.31C-.18 -.17 -.23 -.05 -.235 .08', null, '#ffffff', .036); cPath(g, 'M-.08 -.32C-.07 -.14 -.10 .0 -.05 .13', null, 'rgba(51,64,94,.28)', .02);
}, 0, 0.015);
WNTP[4] = inCell(g => {                   // snowflake
  g.lineJoin = 'round'; flake(g, 0, 0, .43, .155, '#0f3f78'); flake(g, 0, 0, .43, .092, '#5cc6f8'); flake(g, 0, -.004, .425, .036, '#ffffff');
  let p = ''; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; p += (i ? 'L' : 'M') + (Math.cos(a) * .125).toFixed(3) + ' ' + (Math.sin(a) * .125).toFixed(3); } cPath(g, p + 'Z', cBall(g, 0, 0, .13, '#ffffff', '#a8e6ff', '#4cb4ee'), '#0f3f78', .028);
});
WNTP[5] = inCell(g => {                   // knit hat
  const line = '#0c3d26', d = 'M-.36 .20C-.40 -.14 -.22 -.31 0 -.31C.22 -.31 .40 -.14 .36 .20Z';
  cPath(g, d, cGrad(g, -.3, -.3, .3, .2, '#7fe0a0', '#28a860', '#11683c'), line, .036); g.save(); g.clip(new Path2D(d)); cPath(g, 'M-.4 -.07Q0 -.15 .4 -.07', null, '#ffffff', .115); let z = 'M-.42 -.055'; for (let i = 0; i < 12; i++) z += `L${(-.385 + i * .07).toFixed(3)} ${(i % 2 ? -.075 : -.135) + Math.abs(i - 5.5) * .006 - .02}`; cPath(g, z, null, '#ee3444', .03); cPath(g, 'M-.24 .03L-.23 .11M-.12 .02L-.115 .10M0 .02V.10M.12 .02L.115 .10M.24 .03L.23 .11M-.10 -.27L-.12 -.18M.10 -.27L.12 -.18', null, 'rgba(255,255,255,.5)', .024); g.restore(); cPath(g, d, null, line, .036);
  cPath(g, 'M-.37 .13H.37Q.43 .13 .43 .19V.36Q.43 .42 .37 .42H-.37Q-.43 .42 -.43 .36V.19Q-.43 .13 -.37 .13Z', cGrad(g, 0, .13, 0, .42, '#9aeeb6', '#36ba70', '#157a48'), line, .036); for (let i = 0; i < 8; i++) cPath(g, `M${-.315 + i * .09} .18V.37`, null, 'rgba(12,61,38,.5)', .026);
for (const pass of [0, 1]) for (let i = 0; i < 9; i++) { const a = i * Math.PI * 2 / 9; cDot(g, Math.cos(a) * .095, -.355 + Math.sin(a) * .095, pass ? .05 : .068, pass ? '#f4f8fd' : '#33435c'); }
  cDot(g, 0, -.355, .10, cBall(g, 0, -.355, .13, '#ffffff', '#f4f8fd', '#c6d4e6')); cPath(g, 'M-.05 -.39L-.02 -.36M.04 -.41L.03 -.37M.02 -.31L.0 -.335M-.075 -.33L-.045 -.335M.08 -.345L.05 -.35', null, 'rgba(51,67,92,.35)', .018);
}, 0, 0.020);

/* ---------- Garage ---------- */
const GRGP = SYMBOLSETS.garage.paint;
GRGP[0] = inCell(g => {                   // wrench, jaws up to the right
  g.rotate(.72); const line = '#1c2c4c', d = 'M-.085 -.13C-.21 -.17 -.27 -.31 -.18 -.49L-.085 -.42V-.30L0 -.245L.085 -.30V-.42L.18 -.49C.27 -.31 .21 -.17 .085 -.13L.08 .19C.16 .22 .19 .29 .19 .345A.19 .19 0 1 1 -.19 .345C-.19 .29 -.16 .22 -.08 .19Z';
  cPath(g, d, cGrad(g, -.2, 0, .2, 0, '#ffffff', '#b9d2ee', '#6f93c4'), line, .038); cDot(g, 0, .345, .088, '#16233e', line, .03); cPath(g, 'M-.035 -.10V.15M.035 -.10V.15', null, 'rgba(28,44,76,.45)', .024); cPath(g, 'M-.165 -.38C-.20 -.28 -.15 -.20 -.09 -.17M-.135 .31C-.13 .27 -.11 .24 -.07 .225', null, '#ffffff', .034);
}, 0, 0.005);
GRGP[1] = inCell(g => {                   // toolbox: long and low, so it is never the tire
  g.translate(0, .06); g.scale(1.03, .76); const line = '#4c0810';
  cPath(g, 'M-.19 -.24V-.33Q-.19 -.41 -.11 -.41H.11Q.19 -.41 .19 -.33V-.24', null, line, .115); cPath(g, 'M-.19 -.24V-.33Q-.19 -.41 -.11 -.41H.11Q.19 -.41 .19 -.33V-.24', null, '#dfe8f4', .056);
  cPath(g, 'M-.33 -.27H.33L.46 -.06H-.46Z', cGrad(g, 0, -.27, 0, -.06, '#ff8a80', '#e8313f'), line, .036); cPath(g, 'M-.46 -.07H.46V.36Q.46 .41 .41 .41H-.41Q-.46 .41 -.46 .36Z', cGrad(g, 0, -.07, 0, .41, '#f5404c', '#d02336', '#8e1022'), line, .036);
  cPath(g, 'M-.44 .13H.44', null, line, .028); cPath(g, 'M-.40 .165H.40', null, 'rgba(255,255,255,.35)', .018); for (const k of [-1, 1]) { cPath(g, `M${k * .27 - .055} -.12H${k * .27 + .055}V.04H${k * .27 - .055}Z`, cGrad(g, 0, -.12, 0, .04, '#ffffff', '#a9bcd4'), '#2b3850', .026); cPath(g, `M${k * .27 - .03} -.03H${k * .27 + .03}`, null, '#2b3850', .022); }
  cPath(g, 'M-.10 .23H.10V.31H-.10Z', '#ffd23a', line, .026); cPath(g, 'M-.29 -.22H.12', null, 'rgba(255,255,255,.7)', .03);
}, 0, 0.005);
GRGP[2] = inCell(g => {                   // tire: a whitewall, because black on a dark table is nothing
  const line = '#12151c'; cDot(g, 0, 0, .445, cBall(g, 0, 0, .45, '#6d7788', '#434b5a', '#2a303c'), '#aebdd0', .02);
  for (let i = 0; i < 20; i++) { g.save(); g.rotate(i * Math.PI / 10); cPath(g, 'M-.028 -.44L.022 -.375', null, line, .034); g.restore(); }
  cDot(g, 0, 0, .335, '#ffffff', line, .026); cDot(g, 0, 0, .262, cBall(g, 0, 0, .27, '#ffffff', '#c3d2e4', '#7f95b2'), line, .034);
  for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * Math.PI * .4); cPath(g, 'M-.05 -.215Q0 -.24 .05 -.215L.032 -.115H-.032Z', '#26303f'); g.restore(); }
  cDot(g, 0, 0, .082, '#ee3444', line, .026); cDot(g, -.022, -.026, .02, '#ffffff'); cPath(g, 'M-.30 -.30C-.24 -.36 -.17 -.39 -.10 -.405', null, 'rgba(255,255,255,.6)', .03);
});
GRGP[3] = inCell(g => {                   // spark plug, with its spark
  g.scale(.90, .90); const line = '#2b3446';
  cPath(g, 'M-.05 -.50H.05V-.40H-.05Z', '#ffd76a', '#5a3a02', .028); cPath(g, 'M-.075 -.41H.075L.10 -.33H-.10ZM-.10 -.33H.10L.115 -.25H-.115ZM-.115 -.25H.115L.13 -.17H-.13Z', cGrad(g, -.13, 0, .13, 0, '#ffffff', '#f4f8ff', '#b3c2d8'), line, .03); cPath(g, 'M-.13 -.17H.13L.14 -.04H-.14Z', cGrad(g, -.14, 0, .14, 0, '#ffffff', '#b3c2d8'), line, .03); cPath(g, 'M-.115 -.115H.115', null, '#ee3444', .045);
  cPath(g, 'M-.21 -.05H.21L.24 -.01V.10L.21 .14H-.21L-.24 .10V-.01Z', cGrad(g, -.24, 0, .24, 0, '#7d93b2', '#ffffff', '#93a9c6', '#5a7090'), line, .034); cPath(g, 'M-.09 -.04V.13M.09 -.04V.13', null, 'rgba(43,52,70,.6)', .022);
  cPath(g, 'M-.125 .14H.125V.36H-.125Z', cGrad(g, -.125, 0, .125, 0, '#ffe9a8', '#e0a63c', '#9a6410'), '#5a3a02', .032); cPath(g, 'M-.115 .20L.115 .175M-.115 .26L.115 .235M-.115 .32L.115 .295', null, '#5a3a02', .024); cPath(g, 'M-.095 .36V.485H.02', null, line, .058); cPath(g, 'M-.095 .36V.485H.02', null, '#dfe8f4', .028); cPath(g, 'M.03 .36V.41', null, line, .06);
  g.save(); g.translate(.17, .455); star5(g, 0, 0, .115, '#ffe45a', '#a04a00', .024); g.restore();
}, -0.02, 0);
GRGP[4] = inCell(g => {                   // oil can, the thumb-pump kind
  g.scale(-1, 1);                         // the drip on the left
  const line = '#08402a';
  cPath(g, 'M-.26 .10C-.50 .04 -.50 .36 -.28 .33', null, line, .105); cPath(g, 'M-.26 .10C-.50 .04 -.50 .36 -.28 .33', null, '#ffd23a', .052);
  cPath(g, 'M-.10 -.12L.36 -.37', null, line, .10); cPath(g, 'M-.10 -.12L.36 -.37', null, '#dfe8f4', .045);
  cPath(g, 'M-.36 .43L-.29 .10C-.26 -.03 -.18 -.08 -.13 -.10L-.115 -.20H.035L.05 -.10C.12 -.07 .19 -.02 .22 .10L.29 .43Z', cGrad(g, -.35, 0, .28, 0, '#8df0b0', '#27b365', '#0d7440'), line, .036);
  cPath(g, 'M-.135 -.11H.055', null, line, .026); cPath(g, 'M-.33 .30H.262L.285 .40H-.352Z', '#ffd23a', line, .024); cPath(g, 'M-.21 .06C-.19 .0 -.16 -.03 -.12 -.045L-.235 .24', null, 'rgba(255,255,255,.8)', .034);
  cPath(g, 'M.415 -.29C.46 -.21 .485 -.17 .485 -.125C.485 -.075 .455 -.05 .415 -.05C.375 -.05 .345 -.075 .345 -.125C.345 -.17 .37 -.21 .415 -.29Z', cGrad(g, 0, -.29, 0, -.05, '#ffdc7a', '#e08a0c'), '#5a3000', .026); cDot(g, .395, -.125, .017, '#fff');
}, 0.005, -0.02);
GRGP[5] = inCell(g => {                   // gas pump, with the globe on top
  const line = '#083a44';
  cPath(g, 'M.15 .06H.24C.32 .06 .31 .16 .31 .24C.31 .36 .45 .36 .45 .22V-.10L.36 -.20', null, line, .092); cPath(g, 'M.15 .06H.24C.32 .06 .31 .16 .31 .24C.31 .36 .45 .36 .45 .22V-.10L.36 -.20', null, '#ffd23a', .040); cPath(g, 'M.31 -.27L.40 -.18', null, line, .09); cPath(g, 'M.31 -.27L.40 -.18', null, '#dfe8f4', .044);
  cDot(g, -.08, -.345, .135, cBall(g, -.08, -.345, .14, '#ffffff', '#fff6d8', '#ffd98a'), line, .034); star5(g, -.08, -.345, .085, '#ee3444', '#6a0814', .014);
  cPath(g, 'M-.33 -.16Q-.33 -.23 -.26 -.23H.10Q.17 -.23 .17 -.16V.37H-.33Z', cGrad(g, -.33, 0, .17, 0, '#7fe6ee', '#1fb0c4', '#0d7488'), line, .036); cPath(g, 'M-.25 -.15H.09V.04H-.25Z', '#ffffff', line, .028); cPath(g, 'M-.21 -.055A.13 .13 0 0 1 .05 -.055', null, '#8aa0b4', .022); cPath(g, 'M-.08 -.005L-.005 -.105', null, '#ee3444', .032); cPath(g, 'M-.25 .12H.09V.28H-.25Z', '#ffffff', line, .024); cPath(g, 'M-.25 .17H.09M-.25 .23H.09', null, '#ee3444', .03);
  cPath(g, 'M-.39 .37H.23V.46H-.39Z', cGrad(g, 0, .37, 0, .46, '#f1f6fc', '#9fb2c8'), line, .034);
}, -.02, 0);

/* ---------- Train Station ---------- */
const TRNP = SYMBOLSETS.train.paint;
const trainWheel = (g, x, y, r, c) => { cDot(g, x, y, r, '#1c2230', '#0c1018', .02); cDot(g, x, y, r * .72, c, '#0c1018', .016); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4 + .3; cPath(g, `M${x - Math.cos(a) * r * .66} ${y - Math.sin(a) * r * .66}L${x + Math.cos(a) * r * .66} ${y + Math.sin(a) * r * .66}`, null, '#0c1018', r * .15); } cDot(g, x, y, r * .24, '#ffd84a', '#0c1018', .014); };
TRNP[0] = inCell(g => {                   // steam engine, going right
  const line = '#062c26';
  for (const pass of [0, 1]) for (const [x, y, r] of [[.20, -.355, .062], [.10, -.42, .078], [-.03, -.43, .065]]) cDot(g, x, y, r + (pass ? 0 : .022), pass ? '#f6faff' : '#5a6a84');
  cPath(g, 'M.27 .10H.40L.50 .39H.25Z', cGrad(g, 0, .1, 0, .39, '#ffe28a', '#d8940c'), '#5a3000', .032); cPath(g, 'M.34 .12L.33 .37M.39 .14L.42 .37', null, '#5a3000', .022);
  cPath(g, 'M.17 -.08L.13 -.29H.32L.28 -.08Z', cGrad(g, .13, 0, .32, 0, '#5a677c', '#2c3546'), '#0c1018', .032); cPath(g, 'M.11 -.33H.34V-.27H.11Z', '#ffd23a', '#5a3000', .026); cPath(g, 'M-.05 -.08V-.14A.065 .065 0 0 1 .08 -.14V-.08Z', '#ffd23a', '#5a3000', .028);
  cPath(g, 'M-.16 -.10H.31Q.38 -.10 .38 -.03V.17H-.16Z', cGrad(g, 0, -.1, 0, .17, '#9af0cc', '#1fae7e', '#0c6a50'), line, .036); cPath(g, 'M-.04 -.09V.16M.10 -.09V.16M.24 -.09V.16', null, '#ffd23a', .026); cDot(g, .385, -.03, .05, '#fff3a8', '#5a3000', .026);
  cPath(g, 'M-.42 -.24H-.13V.17H-.42Z', cGrad(g, 0, -.24, 0, .17, '#ff7a70', '#e02c3c', '#98142a'), '#4c0810', .036); cPath(g, 'M-.355 -.17H-.195V-.02H-.355Z', '#ffe99a', '#4c0810', .028); cPath(g, 'M-.48 -.32Q-.28 -.37 -.08 -.32V-.235H-.48Z', '#2f4a70', '#0c1830', .032);
  cPath(g, 'M-.44 .15H.40V.22H-.44Z', '#37445c', '#0c1018', .026); trainWheel(g, -.29, .29, .135, '#ee3444'); trainWheel(g, .0, .29, .135, '#ee3444'); trainWheel(g, .22, .335, .09, '#ee3444'); cPath(g, 'M-.29 .33H.0', null, '#0c1018', .062); cPath(g, 'M-.29 .33H.0', null, '#e6eefa', .032);
}, 0, .03);
TRNP[1] = inCell(g => {                   // caboose
  const line = '#4c1004';
  cPath(g, 'M-.47 .23V.0M.47 .23V.0M-.47 .06H-.38M.38 .06H.47', null, line, .062); cPath(g, 'M-.47 .23V.0M.47 .23V.0M-.47 .06H-.38M.38 .06H.47', null, '#ffd23a', .028);
  for (const x of [-.29, -.13, .13, .29]) trainWheel(g, x, .35, .085, '#c3d2e4'); cPath(g, 'M-.38 .25H-.04M.04 .25H.38', null, '#0c1018', .07);
  cPath(g, 'M-.17 -.33H.17V-.12H-.17Z', cGrad(g, 0, -.33, 0, -.12, '#ffa04a', '#e8641c'), line, .034); cPath(g, 'M-.115 -.285H-.02V-.18H-.115ZM.02 -.285H.115V-.18H.02Z', '#fff0a0', line, .024); cPath(g, 'M-.22 -.41H.22V-.33H-.22Z', '#4a6a94', '#10203c', .032);
  cPath(g, 'M-.40 -.08H.40V.24H-.40Z', cGrad(g, 0, -.08, 0, .24, '#ff9a3c', '#ee5a1c', '#b03408'), line, .036); cPath(g, 'M-.47 -.15H.47V-.065H-.47Z', '#4a6a94', '#10203c', .034);
  for (const x of [-.26, .0, .26]) { cPath(g, `M${x - .07} -.01H${x + .07}V.12H${x - .07}Z`, '#fff0a0', line, .028); cPath(g, `M${x} -.01V.12`, null, line, .018); } cPath(g, 'M-.38 .185H.38', null, '#ffe45a', .03); cPath(g, 'M-.42 -.115H.30', null, 'rgba(255,255,255,.55)', .02);
}, 0, .0);
TRNP[2] = inCell(g => {                   // conductor's cap
  g.scale(.86, .76);                      // a flatter, smaller cap
  const line = '#0c1a44', top = 'M-.44 -.13C-.50 -.33 -.25 -.42 0 -.42C.25 -.42 .50 -.33 .44 -.13C.41 -.04 .33 .02 .31 .08H-.31C-.33 .02 -.41 -.04 -.44 -.13Z';
  cPath(g, top, cGrad(g, 0, -.42, 0, .08, '#8ab4ff', '#3f74e8', '#1c3fa8'), line, .036); cPath(g, 'M-.41 -.15C-.28 -.05 .28 -.05 .41 -.15', null, 'rgba(12,26,68,.45)', .024); cPath(g, 'M-.34 -.27C-.24 -.34 -.10 -.36 .02 -.36', null, 'rgba(255,255,255,.8)', .036);
  cPath(g, 'M-.32 .04H.32V.20H-.32Z', '#1a2c66', line, .032); cPath(g, 'M-.31 .075H.31M-.31 .165H.31', null, '#ffd23a', .028);
  cPath(g, 'M-.36 .19C-.20 .12 .20 .12 .36 .19C.42 .33 .20 .42 0 .42C-.20 .42 -.42 .33 -.36 .19Z', cGrad(g, 0, .15, 0, .42, '#6a7a96', '#2a3448', '#161c2a'), '#0a0e18', .034); cPath(g, 'M-.26 .26C-.16 .32 -.02 .345 .10 .335', null, 'rgba(255,255,255,.8)', .032);
  cPath(g, 'M0 -.17L.135 -.09L.10 .08L0 .145L-.10 .08L-.135 -.09Z', cGrad(g, 0, -.17, 0, .14, '#fff3a8', '#ffc62e', '#c88208'), '#5a3a02', .03); star5(g, 0, -.015, .07, '#ee3444', '#6a0814', .012);
}, 0, 0);
TRNP[3] = inCell(g => {                   // pocket watch on its chain
  const line = '#5a3a02';
  for (const pass of [0, 1]) for (const [x, y, a] of [[.115, -.40, .3], [.215, -.355, .75], [.295, -.27, 1.05], [.355, -.17, 1.3], [.40, -.06, 1.35]]) { g.beginPath(); g.ellipse(x, y, .062, .034, a, 0, 7); g.strokeStyle = pass ? '#ffe28a' : line; g.lineWidth = pass ? .022 : .05; g.stroke(); }
  cDot(g, -.04, -.375, .072, null, line, .078); cDot(g, -.04, -.375, .072, null, '#ffc62e', .036); cPath(g, 'M-.095 -.32H.015V-.23H-.095Z', '#ffd84a', line, .028);
  cDot(g, -.04, .11, .355, cBall(g, -.04, .11, .36, '#fff6c0', '#ffc62e', '#b8780a'), line, .036); cDot(g, -.04, .11, .275, cBall(g, -.04, .11, .30, '#ffffff', '#fffaf0', '#ecdcb8'), line, .024);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, q = i % 3 ? .235 : .215; cPath(g, `M${-.04 + Math.cos(a) * q} ${.11 + Math.sin(a) * q}L${-.04 + Math.cos(a) * .252} ${.11 + Math.sin(a) * .252}`, null, '#2a1a08', i % 3 ? .018 : .034); }
  cPath(g, 'M-.04 .11L-.13 -.01', null, '#1c2a5a', .044); cPath(g, 'M-.04 .11L.10 -.05', null, '#1c2a5a', .028); cDot(g, -.04, .11, .032, '#ee3444', '#4c0810', .014); cPath(g, 'M-.345 .06C-.325 -.05 -.26 -.13 -.18 -.17', null, 'rgba(255,255,255,.9)', .03);
}, 0, .0);
TRNP[4] = inCell(g => {                   // suitcase, been places; swung on its handle, or it is the caboose
  g.rotate(.30); g.scale(.94, .90); const line = '#4a2408';
  cPath(g, 'M-.14 -.24V-.32Q-.14 -.38 -.08 -.38H.08Q.14 -.38 .14 -.32V-.24', null, line, .105); cPath(g, 'M-.14 -.24V-.32Q-.14 -.38 -.08 -.38H.08Q.14 -.38 .14 -.32V-.24', null, '#e8a24c', .048);
  const b = 'M-.40 -.25H.40Q.47 -.25 .47 -.18V.31Q.47 .38 .40 .38H-.40Q-.47 .38 -.47 .31V-.18Q-.47 -.25 -.40 -.25Z'; cPath(g, b, cGrad(g, 0, -.25, 0, .38, '#ffd394', '#dd944a', '#a45c20'), line, .036);
  for (const k of [-1, 1]) { cPath(g, `M${k * .28 - .045} -.25H${k * .28 + .045}V.38H${k * .28 - .045}Z`, '#8a4a18', line, .024); cPath(g, `M${k * .28 - .065} .02H${k * .28 + .065}V.12H${k * .28 - .065}Z`, '#ffd84a', line, .024); for (const y of [-.25, .38]) { const s = y < 0 ? 1 : -1; cPath(g, `M${k * .47} ${y + s * .13}L${k * .34} ${y}H${k * .40}Q${k * .47} ${y} ${k * .47} ${y + s * .07}Z`, '#8a4a18', line, .022); } }
  cDot(g, -.08, .0, .105, '#ee3444', '#ffffff', .028); star5(g, -.08, .0, .068, '#ffe45a', '#8a0c1e', .01); g.save(); g.translate(.085, .20); g.rotate(-.2); cPath(g, 'M-.115 -.075H.115V.075H-.115Z', '#2fa0d8', '#ffffff', .026); cPath(g, 'M-.085 .05L-.02 -.03L.02 .015L.05 -.015L.09 .05Z', '#ffffff'); g.restore(); cPath(g, 'M-.19 -.20H.19', null, 'rgba(255,255,255,.7)', .026);
}, 0, 0);
TRNP[5] = inCell(g => {                   // crossing sign
  const line = '#202838';
  cPath(g, 'M-.05 -.20H.05V.45H-.05Z', cGrad(g, -.05, 0, .05, 0, '#ffffff', '#c6d2e2', '#8c9cb4'), line, .032); cPath(g, 'M-.15 .43H.15V.485H-.15Z', '#8c9cb4', line, .028);
  for (const k of [-1, 1]) { g.save(); g.translate(0, -.215); g.rotate(k * .74); cPath(g, 'M-.38 -.07H.38V.07H-.38Z', cGrad(g, 0, -.075, 0, .075, '#ffffff', '#dfe8f4'), line, .034); cPath(g, 'M-.33 0H-.13M.13 0H.33', null, line, .036); g.restore(); }
  cPath(g, 'M-.18 .185H.18V.255H-.18Z', '#8c9cb4', line, .028); for (const k of [-1, 1]) { cDot(g, k * .165, .22, .110, '#2a3244', '#0c1018', .026); cDot(g, k * .165, .225, .074, cBall(g, k * .165, .225, .08, k < 0 ? '#ffffff' : '#ff9a90', k < 0 ? '#ff5a4a' : '#e02c3c', k < 0 ? '#e0182a' : '#8a0c1e'), '#4c0810', .016); }
}, 0, 0);

/* ---------- Up North ---------- */
const UPNP = SYMBOLSETS.upnorth.paint;
UPNP[0] = inCell(g => {                   // lighthouse
  const line = '#4c0c18', t = 'M-.115 -.17H.115L.185 .36H-.185Z';
  cPath(g, 'M-.10 -.30L.46 -.47V-.10Z', cGrad(g, -.1, 0, .46, 0, '#fffbd0', '#ffe05a', '#ffc21c'), '#a86a04', .026);
  cPath(g, t, '#ffffff', line, .036); g.save(); g.clip(new Path2D(t)); cPath(g, 'M-.3 -.10L.3 -.16V-.01L-.3 .05ZM-.3 .17L.3 .11V.25L-.3 .31Z', '#ee3444'); cPath(g, 'M.05 -.2H.3V.4H.12Z', 'rgba(40,20,60,.20)'); g.restore(); cPath(g, t, null, line, .036);
  cPath(g, 'M-.03 .25Q-.03 .20 .01 .20T.05 .25V.36H-.03Z', '#4a2a16', line, .022); cPath(g, 'M-.02 .06H.05V.12H-.02Z', '#2f4a70', line, .016);
  cPath(g, 'M-.08 -.36H.08V-.21H-.08Z', '#fff6b0', '#5a3a02', .028); cPath(g, 'M0 -.36V-.21', null, '#ffb020', .05); cPath(g, 'M-.155 -.225H.155V-.16H-.155Z', '#37445c', '#0c1018', .026); cPath(g, 'M-.115 -.36C-.09 -.45 -.04 -.47 0 -.49C.04 -.47 .09 -.45 .115 -.36Z', '#ee3444', line, .03);
  g.translate(-.0, 0); cPath(g, 'M-.36 .44C-.36 .36 -.28 .37 -.24 .33C-.18 .29 -.12 .34 -.05 .33C.04 .32 .10 .30 .18 .33C.26 .35 .36 .36 .37 .44Z', cGrad(g, 0, .3, 0, .44, '#c9d4e2', '#7b8ba4'), '#26324a', .03);
}, 0, .01);
UPNP[1] = inCell(g => {                   // canoe and paddle
  const line = '#5a1604';
  g.rotate(-.16); cPath(g, 'M-.42 -.03C-.24 .03 .24 .03 .42 -.03C.30 .07 -.30 .07 -.42 -.03Z', '#6a3614', line, .03); cPath(g, 'M-.18 .02V.06M.18 .02V.06', null, '#ffd394', .05);
  const h = 'M-.49 -.17C-.40 -.02 -.24 .055 0 .055C.24 .055 .40 -.02 .49 -.17C.50 .08 .34 .27 .12 .27H-.12C-.34 .27 -.50 .08 -.49 -.17Z';
  cPath(g, h, cGrad(g, 0, -.1, 0, .27, '#ff8a5c', '#f04a24', '#b02408'), line, .036); g.save(); g.clip(new Path2D(h)); cPath(g, 'M-.5 .12Q0 .26 .5 .12', null, '#ffffff', .05); g.restore(); cPath(g, 'M-.49 -.17C-.40 -.02 -.24 .055 0 .055C.24 .055 .40 -.02 .49 -.17', null, line, .062); cPath(g, 'M-.49 -.17C-.40 -.02 -.24 .055 0 .055C.24 .055 .40 -.02 .49 -.17', null, '#ffd394', .030);
  g.save(); g.translate(.03, .02); g.rotate(.98); cPath(g, 'M0 -.47V.25', null, '#4a2408', .085); cPath(g, 'M0 -.47V.25', null, '#f0b468', .042); cPath(g, 'M-.055 -.47H.055', null, '#4a2408', .085); cPath(g, 'M-.055 -.47H.055', null, '#f0b468', .042); cPath(g, 'M-.045 .16C-.10 .22 -.105 .40 -.05 .47Q0 .505 .05 .47C.105 .40 .10 .22 .045 .16Z', cGrad(g, -.1, 0, .1, 0, '#ffd394', '#d88c3c'), '#4a2408', .03); cPath(g, 'M-.085 .36H.085', null, '#ee3444', .06); g.restore();   // laid across the front
}, 0, -.01);
UPNP[2] = inCell(g => {                   // walleye, clear of the water
  g.rotate(-.30); const line = '#3a3204';
  cPath(g, 'M-.25 .03L-.49 -.17C-.44 -.03 -.44 .08 -.50 .24L-.25 .10Z', cGrad(g, -.5, 0, -.25, 0, '#ffd84a', '#c8980c'), line, .034); cPath(g, 'M-.13 -.13L-.12 -.36L-.02 -.30L.03 -.37L.09 -.29L.15 -.33L.22 -.15Z', cGrad(g, 0, -.36, 0, -.13, '#ffe45a', '#c8980c'), line, .032); cPath(g, 'M-.10 -.16V-.30M-.01 -.19V-.27M.08 -.20V-.27', null, 'rgba(58,50,4,.6)', .02);
  cPath(g, 'M.10 .17L.03 .33L.20 .26L.23 .16ZM-.12 .15L-.20 .28L-.05 .23Z', '#ffb43c', line, .03);
  const b = 'M-.30 .06C-.17 -.17 .12 -.26 .33 -.13C.43 -.07 .50 .0 .49 .04C.48 .07 .43 .08 .40 .085C.42 .11 .42 .13 .38 .15C.18 .25 -.13 .24 -.30 .06Z'; cPath(g, b, cGrad(g, 0, -.2, 0, .22, '#a8a01c', '#f2cc34', '#fffbe0'), line, .036);
  g.save(); g.clip(new Path2D(b)); cPath(g, 'M-.22 -.14L-.16 .04M-.09 -.2L-.05 .01M.04 -.24L.08 .0', null, 'rgba(70,66,4,.55)', .055); g.restore(); cPath(g, 'M.20 -.14C.14 -.04 .14 .08 .20 .17', null, line, .026); cPath(g, 'M.49 .04C.42 .055 .36 .055 .31 .03', null, line, .026);
  cDot(g, .30, -.055, .068, '#ffffff', line, .024); cDot(g, .31, -.052, .036, '#16202c'); cDot(g, .297, -.068, .014, '#ffffff');
}, .0, .0);
UPNP[3] = inCell(g => {                   // loon
  g.scale(.80, .80);
  const line = '#0a121c', b = 'M-.23 .17C-.10 .02 .10 -.05 .28 .01C.37 .03 .44 -.02 .48 -.09C.52 .15 .40 .34 .16 .36H-.14C-.32 .36 -.36 .27 -.23 .17Z';
  cPath(g, b, cGrad(g, 0, -.05, 0, .36, '#4d6480', '#283a52', '#1a2638'), line, .034); g.save(); g.clip(new Path2D(b)); cPath(g, 'M-.36 .40C-.34 .20 -.22 .20 -.10 .30C.04 .40 .20 .33 .46 .24V.5H-.4Z', '#ffffff'); for (const [x, y] of [[.0, .08], [.09, .06], [.18, .06], [.27, .07], [-.03, .16], [.06, .15], [.15, .15], [.24, .15], [.33, .13], [.05, .23], [.14, .24], [.23, .22]]) cPath(g, `M${x - .026} ${y - .02}H${x + .026}V${y + .02}H${x - .026}Z`, '#ffffff'); g.restore(); cPath(g, b, null, line, .034);
  const h = 'M-.30 .33C-.42 .17 -.31 .06 -.315 -.09C-.40 -.13 -.41 -.23 -.36 -.31C-.29 -.42 -.10 -.41 -.06 -.27C-.02 -.12 -.15 -.02 -.12 .10C-.11 .20 -.16 .30 -.30 .33Z'; cPath(g, 'M-.35 -.31L-.51 -.215L-.34 -.17Z', cGrad(g, 0, -.31, 0, -.17, '#8fa2ba', '#3c4a60'), line, .028);
  cPath(g, h, cGrad(g, -.4, -.4, -.05, .2, '#4fa88a', '#1f5a54', '#123038'), line, .034); g.save(); g.clip(new Path2D(h)); cPath(g, 'M-.42 .03H-.02', null, '#ffffff', .105); cPath(g, 'M-.36 -.03V.09M-.31 -.03V.09M-.26 -.03V.09M-.21 -.03V.09M-.16 -.03V.09M-.11 -.03V.09', null, '#123038', .02); cPath(g, 'M-.40 .33C-.36 .16 -.28 .14 -.20 .34Z', '#ffffff'); g.restore();
  cDot(g, -.255, -.255, .040, '#ff3a3a', '#ffffff', .016); cDot(g, -.255, -.255, .016, '#1c0408'); cPath(g, 'M-.21 -.355C-.16 -.345 -.13 -.31 -.12 -.27', null, 'rgba(255,255,255,.6)', .026);
}, 0.0, 0.02);
UPNP[4] = inCell(g => {                   // lake freighter: pilothouse forward, stack aft
  const line = '#3a0c08';
  for (const pass of [0, 1]) for (const [x, y, r] of [[-.31, -.36, .058], [-.22, -.415, .072], [-.09, -.42, .055]]) cDot(g, x, y, r + (pass ? 0 : .02), pass ? '#eef3fa' : '#5a6a84');
  cPath(g, 'M-.385 -.30H-.255V-.10H-.385Z', '#f59a1c', '#1c1408', .03); cPath(g, 'M-.385 -.27H-.255', null, '#1c2230', .062); cPath(g, 'M-.46 -.12H-.18V.05H-.46Z', cGrad(g, 0, -.12, 0, .05, '#ffffff', '#d3deec'), '#26324a', .032); cPath(g, 'M-.41 -.05h.05M-.32 -.05h.05', null, '#2f6fb0', .046);
  cPath(g, 'M.22 -.02H.44V-.17H.22ZM.25 -.17H.42V-.29H.25Z', cGrad(g, 0, -.29, 0, 0, '#ffffff', '#d3deec'), '#26324a', .032); cPath(g, 'M.275 -.23H.40', null, '#2f6fb0', .05); cPath(g, 'M.27 -.095h.03M.355 -.095h.03', null, '#2f6fb0', .044); cPath(g, 'M.335 -.30V-.43', null, '#26324a', .034); cPath(g, 'M.335 -.42L.20 -.385L.335 -.345Z', '#ee3444', line, .02);
  cPath(g, 'M-.15 .03V-.04H-.06V.03M-.02 .03V-.04H.07V.03M.11 .03V-.04H.19V.03', '#9fb2c8', '#26324a', .026);
  const h = 'M-.49 .02H.18L.20 -.03H.49C.47 .10 .44 .22 .40 .32H-.42C-.46 .24 -.49 .12 -.49 .02Z'; cPath(g, h, cGrad(g, 0, 0, 0, .32, '#f0705a', '#cc3a28', '#8a1c12'), line, .036); g.save(); g.clip(new Path2D(h)); cPath(g, 'M-.5 .235H.5', null, '#ffffff', .032); cPath(g, 'M-.5 .30H.5', null, '#4c0c08', .10); g.restore(); cPath(g, h, null, line, .036); cDot(g, .39, .07, .022, '#ffffff');
  cPath(g, 'M-.48 .365Q-.40 .305 -.32 .365T-.16 .365T0 .365T.16 .365T.32 .365T.48 .365', null, '#0c3a5c', .092); cPath(g, 'M-.48 .365Q-.40 .305 -.32 .365T-.16 .365T0 .365T.16 .365T.32 .365T.48 .365', null, '#6ad0f8', .046);
}, 0, .03);
UPNP[5] = inCell(g => {                   // Petoskey stone, wet, so the pattern shows
  const line = '#2c2418', s = 'M-.29 -.33C-.08 -.44 .22 -.42 .36 -.23C.50 -.03 .45 .25 .22 .35C-.03 .46 -.33 .39 -.42 .15C-.49 -.05 -.44 -.24 -.29 -.33Z';
  cPath(g, s, cBall(g, 0, 0, .46, '#e9dcc4', '#b7a587', '#7c6b52'), line, .036); g.save(); g.clip(new Path2D(s));
  const r = .148, hex = (x, y, q) => { let p = ''; for (let i = 0; i < 6; i++) p += (i ? 'L' : 'M') + (x + Math.cos(i * Math.PI / 3 + .52) * q).toFixed(3) + ' ' + (y + Math.sin(i * Math.PI / 3 + .52) * q).toFixed(3); return p + 'Z'; };
  for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const x = (i + (j & 1) * .5) * r * 1.76 + .03, y = j * r * 1.52; cPath(g, hex(x, y, r * .97), cBall(g, x, y, r, '#8d7a5e', '#b9a684', '#e4d5b8'), '#fff4dc', .02); for (let k = 0; k < 9; k++) { const a = k * Math.PI * 2 / 9; cPath(g, `M${x + Math.cos(a) * .045} ${y + Math.sin(a) * .045}L${x + Math.cos(a) * .108} ${y + Math.sin(a) * .108}`, null, 'rgba(66,50,28,.55)', .014); } cDot(g, x, y, .042, '#3c2e1c'); }
  g.restore(); cPath(g, s, null, line, .036); cPath(g, 'M-.34 -.12C-.32 -.22 -.25 -.29 -.15 -.325', null, 'rgba(255,255,255,.92)', .05); cDot(g, -.36, -.03, .024, 'rgba(255,255,255,.92)');
}, 0, 0);

/* ---------- Candy Shop ---------- */
const CNDP = SYMBOLSETS.candy.paint;
const pinwheel = (g, x, y, r, n, cols) => { for (let i = 0; i < n; i++) { const a = i * Math.PI * 2 / n, b = a + Math.PI * 2 / n, q = (t, k, w) => (x + Math.cos(t + w) * r * k).toFixed(3) + ' ' + (y + Math.sin(t + w) * r * k).toFixed(3); g.beginPath(); cPath(g, `M${x} ${y}Q${q(a, .62, -.75)} ${q(a, 1, 0)}A${r} ${r} 0 0 1 ${q(b, 1, 0)}Q${q(b, .62, -.75)} ${x} ${y}Z`, cols[i % cols.length]); } };
CNDP[0] = inCell(g => {                   // lollipop
  g.rotate(.22); const line = '#6a0c40';
  cPath(g, 'M0 .16V.47', null, '#5a6a84', .092); cPath(g, 'M0 .16V.47', null, '#ffffff', .052); cDot(g, 0, -.13, .335, '#ffffff'); pinwheel(g, 0, -.13, .335, 10, ['#ff4f9a', '#fff4fa', '#ffd23a', '#fff4fa', '#38c8e8']); cDot(g, 0, -.13, .335, null, line, .038); g.beginPath(); g.arc(0, -.13, .27, Math.PI * 1.08, Math.PI * 1.42); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = .044; g.stroke();
  cPath(g, 'M0 .255L-.19 .165C-.24 .24 -.24 .30 -.19 .36ZM0 .255L.19 .165C.24 .24 .24 .30 .19 .36Z', cGrad(g, 0, .16, 0, .36, '#b9ffdc', '#24c088'), '#06503a', .03); cDot(g, 0, .258, .048, '#8df0c0', '#06503a', .026);
}, 0, 0);
CNDP[1] = inCell(g => {                   // gumball machine
  const line = '#5a0816';
  cPath(g, 'M-.14 .06H.14L.17 .14H-.17ZM-.17 .13H.17L.25 .47H-.25Z', cGrad(g, -.25, 0, .25, 0, '#ff8a80', '#ee3444', '#a01024'), line, .036); cPath(g, 'M-.075 .19H.075V.30H-.075Z', '#e6eefa', '#26324a', .026); cDot(g, 0, .245, .03, '#8c9cb4', '#26324a', .016); cPath(g, 'M-.07 .47V.40Q-.07 .345 0 .345T.07 .40V.47Z', '#3a0610', line, .024); cDot(g, .0, .425, .036, '#ffd23a', '#5a3a02', .014);
  cDot(g, 0, -.16, .29, '#dff4ff', '#1f3a5c', .036); g.save(); g.beginPath(); g.arc(0, -.16, .275, 0, 7); g.clip();
  const C = ['#ff4f8e', '#ffd23a', '#38c8e8', '#6adf6a', '#ff8a2a', '#a86af0']; let n = 0; for (let j = 0; j < 5; j++) for (let i = -3; i <= 3; i++) { const x = (i + (j & 1) * .5) * .118, y = .09 - j * .098; cDot(g, x, y, .061, C[(n * 5 + j) % 6], 'rgba(20,20,50,.65)', .015); cDot(g, x - .02, y - .022, .014, '#ffffff'); n++; } g.restore();
  cDot(g, 0, -.16, .29, null, '#1f3a5c', .036); cPath(g, 'M-.22 -.20C-.21 -.30 -.15 -.37 -.07 -.40', null, '#ffffff', .046); cPath(g, 'M-.115 -.405Q0 -.445 .115 -.405L.09 -.47H-.09Z', '#ee3444', line, .03); cPath(g, 'M-.17 .065H.17', null, line, .066); cPath(g, 'M-.17 .065H.17', null, '#ffd23a', .032);
}, 0, .01);
CNDP[2] = inCell(g => {                   // gummy bear
  const line = '#0c4a14', c = (x, y, r) => cBall(g, x, y, r, '#d6ff9a', '#62d83c', '#1f9a28');
  for (const k of [-1, 1]) { cDot(g, k * .17, -.38, .09, c(k * .17, -.38, .09), line, .034); g.save(); g.translate(k * .185, .345); g.rotate(k * -.35); g.beginPath(); g.ellipse(0, 0, .115, .135, 0, 0, 7); g.fillStyle = c(0, 0, .13); g.fill(); g.strokeStyle = line; g.lineWidth = .034; g.stroke(); g.restore(); }
  g.beginPath(); g.ellipse(0, .17, .255, .27, 0, 0, 7); g.fillStyle = cBall(g, 0, .17, .28, '#c8ff8a', '#5ad436', '#1f9a28'); g.fill(); g.strokeStyle = line; g.lineWidth = .036; g.stroke(); cDot(g, 0, -.20, .235, cBall(g, 0, -.2, .24, '#d6ff9a', '#62d83c', '#2aa82e'), line, .036);
  for (const k of [-1, 1]) { g.save(); g.translate(k * .21, .09); g.rotate(k * .75); g.beginPath(); g.ellipse(0, 0, .082, .125, 0, 0, 7); g.fillStyle = c(0, 0, .12); g.fill(); g.strokeStyle = line; g.lineWidth = .032; g.stroke(); g.restore(); cDot(g, k * .085, -.235, .029, line); cDot(g, k * .185, .375, .046, 'rgba(255,255,255,.35)'); }
  softOval(g, 0, -.13, .10, .075, 0, 'rgba(255,255,255,.45)'); cPath(g, 'M-.038 -.165H.038L0 -.125Z', line, line, .02); cPath(g, 'M-.045 -.095Q0 -.06 .045 -.095', null, line, .02); softOval(g, 0, .22, .13, .14, 0, 'rgba(255,255,255,.28)'); cPath(g, 'M-.155 -.29C-.12 -.36 -.06 -.385 .0 -.39M-.17 .10C-.16 .04 -.13 .01 -.10 -.005', null, 'rgba(255,255,255,.95)', .038);
}, 0, .01);
CNDP[3] = inCell(g => {                   // chocolate bar, half out of its wrapper
  g.rotate(-.30); const line = '#2c1004';
  cPath(g, 'M-.25 -.47H.10C.10 -.40 .17 -.40 .17 -.34C.17 -.29 .25 -.30 .25 -.23V.10H-.25Z', '#a85a28', line, .036); for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { if (j === 0 && i === 2) continue; const x = -.225 + i * .158, y = -.445 + j * .142; cPath(g, `M${x} ${y}H${x + .134}V${y + .118}H${x}Z`, cGrad(g, x, y, x + .1, y + .118, '#e8a468', '#b8682c'), null); cPath(g, `M${x} ${y + .118}V${y}H${x + .134}`, null, '#ffd0a0', .018); cPath(g, `M${x + .134} ${y}V${y + .118}H${x}`, null, '#6a3010', .018); }
  cPath(g, 'M-.285 .00L-.21 -.065L-.14 .015L-.065 -.055L.01 .02L.085 -.055L.15 .015L.22 -.06L.285 .0V.16H-.285Z', cGrad(g, -.28, 0, .28, 0, '#ffffff', '#c3d2e4', '#ffffff', '#a9bcd4'), '#33435c', .03);
  cPath(g, 'M-.285 .10H.285V.47H-.285Z', cGrad(g, 0, .1, 0, .47, '#8f6af8', '#6a3ae0', '#4419a4'), '#1c0850', .036); cPath(g, 'M-.285 .155H.285M-.285 .415H.285', null, '#ffd23a', .032); star5(g, 0, .285, .088, '#ffd23a', '#5a3a02', .018); cPath(g, 'M-.235 .21V.36', null, 'rgba(255,255,255,.65)', .03);
}, 0, 0);
CNDP[4] = inCell(g => {                   // taffy, twisted at both ends
  g.rotate(-.42); const line = '#0a4660';
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1); cPath(g, 'M.17 0L.34 -.20L.375 -.12L.46 -.15L.45 -.05L.50 0L.45 .05L.46 .15L.375 .12L.34 .20Z', cGrad(g, .17, 0, .5, 0, '#28b4d8', '#aef0ff'), line, .034); cPath(g, 'M.22 0L.39 -.08M.22 0H.42M.22 0L.39 .08', null, 'rgba(10,70,96,.6)', .02); g.restore(); }
  const b = 'M-.14 -.19H.14Q.235 -.19 .235 -.10V.10Q.235 .19 .14 .19H-.14Q-.235 .19 -.235 .10V-.10Q-.235 -.19 -.14 -.19Z'; cPath(g, b, '#ffffff', line, .036); g.save(); g.clip(new Path2D(b)); cPath(g, 'M-.26 .24L-.10 -.24M-.08 .24L.08 -.24M.10 .24L.26 -.24', null, '#28b4d8', .082); cPath(g, 'M-.3 .15H.3V.3H-.3Z', 'rgba(10,50,90,.18)'); g.restore(); cPath(g, b, null, line, .036); cPath(g, 'M-.165 -.125H.09', null, 'rgba(255,255,255,.95)', .042);
}, 0, 0);
CNDP[5] = inCell(g => {                   // jar of lemon drops: one color, and a square jar, so it is not the gumball machine again
  const line = '#23406a', j = 'M-.40 -.17H.40Q.45 -.17 .45 -.11V.38Q.45 .45 .38 .45H-.38Q-.45 .45 -.45 .38V-.11Q-.45 -.17 -.40 -.17Z';
  cPath(g, j, 'rgba(222,242,255,.94)', line, .036); g.save(); g.clip(new Path2D(j)); let n = 0;
  for (let r = 0; r < 4; r++) for (let i = -2; i <= 2; i++) { const x = (i + (r & 1) * .5) * .205 - .03, y = .37 - r * .125; g.save(); g.translate(x, y); g.rotate(((n * 37) % 11 - 5) * .14); cPath(g, 'M-.115 0C-.085 -.02 -.075 -.078 0 -.078C.075 -.078 .085 -.02 .115 0C.085 .02 .075 .078 0 .078C-.075 .078 -.085 .02 -.115 0Z', cGrad(g, -.05, -.08, .05, .08, '#fffbb0', '#ffe02c', '#e8a808'), '#8a5a00', .02); cPath(g, 'M-.045 -.035H.015', null, '#ffffff', .022); g.restore(); n++; } g.restore();
  cPath(g, j, null, line, .036); cPath(g, 'M-.375 .34V-.08', null, 'rgba(255,255,255,.95)', .044);
  cPath(g, 'M-.42 -.32H.42Q.46 -.32 .46 -.28V-.21Q.46 -.17 .42 -.17H-.42Q-.46 -.17 -.46 -.21V-.28Q-.46 -.32 -.42 -.32Z', cGrad(g, 0, -.32, 0, -.17, '#a8f4e4', '#1fb8a0', '#0c7466'), '#043c34', .034); cPath(g, 'M-.10 -.32V-.36Q-.10 -.42 0 -.42T.10 -.36V-.32Z', '#5adcc6', '#043c34', .03); cPath(g, 'M-.36 -.27H-.10', null, 'rgba(255,255,255,.8)', .026);
}, 0, 0);

/* ---------- Circus: the lion and the elephant stayed on from Safari ---------- */
const SFRP = SYMBOLSETS.safari.paint;
SFRP[0] = inCell(g => {                   // lion
  const line = '#5a2204';
  for (const pass of [0, 1, 2]) for (let i = 0; i < 13; i++) { const a = i * Math.PI * 2 / 13 - Math.PI / 2, q = pass === 2 ? .27 : .325; cDot(g, Math.cos(a) * q, Math.sin(a) * q, pass === 0 ? .148 : pass === 1 ? .118 : .10, pass === 0 ? line : pass === 1 ? '#e06a14' : '#f58a24'); }
  for (const k of [-1, 1]) { cDot(g, k * .205, -.215, .082, '#ffc850', line, .03); cDot(g, k * .205, -.215, .04, '#f08a5a'); }
  cPath(g, 'M0 -.27C.18 -.27 .265 -.14 .255 .02C.25 .17 .14 .29 0 .29C-.14 .29 -.25 .17 -.255 .02C-.265 -.14 -.18 -.27 0 -.27Z', cBall(g, 0, 0, .29, '#ffe9a0', '#ffc850', '#eea028'), line, .034);
  for (const k of [-1, 1]) { g.beginPath(); g.ellipse(k * .068, .125, .088, .075, 0, 0, 7); g.fillStyle = '#fffaf0'; g.fill(); cDot(g, k * .11, -.045, .036, '#2a1204'); cDot(g, k * .11 - .012, -.057, .012, '#fff'); cPath(g, `M${k * .06} -.125Q${k * .115} -.155 ${k * .165} -.115`, null, line, .026); cPath(g, `M${k * .10} .125H${k * .19}M${k * .10} .155L${k * .185} .175`, null, 'rgba(90,34,4,.6)', .014); }
  cPath(g, 'M-.068 .035H.068Q.06 .10 0 .115Q-.06 .10 -.068 .035Z', '#a8341c', line, .022); cPath(g, 'M0 .11V.155M-.075 .15Q-.04 .20 0 .155Q.04 .20 .075 .15', null, line, .024);
});
SFRP[1] = inCell(g => {                   // elephant
  const line = '#26344e', c = cGrad(g, 0, -.42, 0, .4, '#dbe8f8', '#9db4d2', '#6d86ac');
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1); cPath(g, 'M.12 -.31C.24 -.47 .49 -.42 .49 -.14C.49 .09 .38 .23 .25 .18C.18 .15 .14 .08 .12 .0Z', c, line, .036); cPath(g, 'M.20 -.24C.28 -.34 .41 -.29 .40 -.12C.40 .02 .34 .11 .27 .09C.22 .07 .19 .0 .19 -.05Z', '#f5a8bc'); g.restore(); }
  for (const k of [-1, 1]) cPath(g, `M${k * .115} .13C${k * .125} .25 ${k * .19} .30 ${k * .265} .30C${k * .24} .22 ${k * .21} .18 ${k * .205} .11Z`, '#fffaf0', line, .028);
  cPath(g, 'M0 -.41C.16 -.41 .245 -.30 .235 -.13C.23 .0 .165 .06 .135 .14C.11 .22 .105 .28 .115 .32C.125 .36 .165 .37 .185 .335L.255 .375C.215 .47 .08 .49 .015 .41C-.045 .34 -.06 .24 -.115 .14C-.165 .06 -.23 .0 -.235 -.13C-.245 -.30 -.16 -.41 0 -.41Z', c, line, .036);
  cPath(g, 'M-.10 .16Q0 .20 .115 .16M-.065 .235Q.02 .265 .10 .235M-.035 .31Q.03 .335 .10 .31', null, 'rgba(38,52,78,.5)', .022); for (const k of [-1, 1]) { cDot(g, k * .115, -.115, .036, '#16202e'); cDot(g, k * .115 - .012, -.127, .012, '#fff'); cPath(g, `M${k * .065} -.18Q${k * .115} -.205 ${k * .16} -.17`, null, line, .02); } cPath(g, 'M-.13 -.31C-.09 -.35 -.04 -.365 .02 -.365', null, 'rgba(255,255,255,.85)', .034);
}, 0, -.01);
SFRP[2] = inCell(g => {                   // clown
  g.scale(.86, .96);
  const line = '#3a1450';
  for (const k of [-1, 1]) { for (const p of [0, 1]) for (const [x, y, r] of [[.33, -.16, .12], [.39, .01, .115], [.33, .15, .10]]) cDot(g, k * x, y, p ? r - .012 : r + .016, p ? cBall(g, k * x, y, r, '#8affc0', '#22c46a', '#0c7a40') : '#063c20'); }
  cPath(g, 'M0 -.30C.22 -.30 .325 -.14 .32 .06C.315 .28 .17 .42 0 .42C-.17 .42 -.315 .28 -.32 .06C-.325 -.14 -.22 -.30 0 -.30Z', cBall(g, 0, .05, .36, '#ffffff', '#fff6f0', '#dcc6cc'), line, .036);
  cPath(g, 'M-.145 -.235L.02 -.49L.165 -.225Q.01 -.17 -.145 -.235Z', cGrad(g, -.1, -.4, .1, -.2, '#ffe88a', '#ffbe1c'), line, .034); for (const [x, y] of [[-.03, -.29], [.065, -.275], [.02, -.38]]) cDot(g, x, y, .026, '#ee3450'); cDot(g, .02, -.485, .046, '#ff6ab0', line, .024);
  for (const k of [-1, 1]) { cPath(g, `M${k * .125} -.115C${k * .175} -.05 ${k * .175} .06 ${k * .125} .11C${k * .075} .06 ${k * .075} -.05 ${k * .125} -.115Z`, '#4ab4ff', line, .020); cDot(g, k * .125, .0, .046, '#1a1028'); cDot(g, k * .125 - .015, -.017, .015, '#ffffff'); }
  cPath(g, 'M-.21 .205C-.12 .28 .12 .28 .21 .205C.24 .35 .10 .385 0 .385S-.24 .35 -.21 .205Z', '#ee3450', line, .028); cPath(g, 'M-.135 .275Q0 .335 .135 .275Q.08 .34 0 .34T-.135 .275Z', '#ffffff', line, .014); cDot(g, 0, .125, .092, cBall(g, 0, .125, .092, '#ff9a90', '#f02c40', '#a00c24'), line, .030); cDot(g, -.03, .095, .022, '#ffffff');
}, 0, 0.02);
SFRP[3] = inCell(g => {                   // the ring of fire, on its stand
  const line = '#6a1602';
  cPath(g, 'M0 .32V.44M-.17 .455H.17', null, '#101a3c', .10); cPath(g, 'M0 .32V.44M-.17 .455H.17', null, '#b8c8e4', .05);
  // the flames climb: every tongue leans upward, whichever side of the hoop it is on
  const X = 0, Y = .035, T = [[-1.57, 1], [-1.02, .9], [-2.12, .9], [-.52, .92], [-2.62, .92], [-.02, .8], [3.16, .8], [.5, .66], [2.64, .66], [1.02, .5], [2.12, .5]];
  const fl = (a, s, w, h, c, l) => { const x = X + Math.cos(a) * .27, y = Y + Math.sin(a) * .27, tx = X + Math.cos(a) * (.27 + .10 * h), ty = Y + Math.sin(a) * (.27 + .06 * h) - .20 * s * h, px = -Math.sin(a) * w, py = Math.cos(a) * w; cPath(g, `M${x - px} ${y - py}C${x - px * 1.3 + (tx - x) * .4} ${y - py * 1.3 + (ty - y) * .5} ${tx - .03} ${ty + .09} ${tx} ${ty}C${tx + .05} ${ty + .08} ${x + px * 1.4 + (tx - x) * .4} ${y + py * 1.4 + (ty - y) * .4} ${x + px} ${y + py}Z`, c, l, .034); };
  for (const [a, s] of T.slice().reverse()) fl(a, s, .105, 1, '#ff6a14', line); for (const [a, s] of T) fl(a, s, .062, .62, '#ffd02a', null);
  cDot(g, X, Y, .255, null, line, .125); cDot(g, X, Y, .255, null, '#ffe45a', .072); g.setLineDash([.10, .10]); cDot(g, X, Y, .255, null, '#ee3444', .072); g.setLineDash([]); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = .018; g.beginPath(); g.arc(X, Y, .272, 3.5, 4.5); g.stroke();
}, 0, 0);
SFRP[4] = inCell(g => {                   // the big top
  const line = '#4a0818', roof = 'M0 -.31C-.10 -.17 -.28 -.09 -.47 -.05L-.44 .05H.44L.47 -.05C.28 -.09 .10 -.17 0 -.31Z', w = 'M-.39 .04H.39L.42 .43H-.42Z';
  cPath(g, 'M0 -.29V-.47', null, line, .05); cPath(g, 'M0 -.47L.17 -.415L0 -.355Z', '#ffd23a', '#6a3c02', .026);
  cPath(g, w, '#ffffff', line, .036); g.save(); g.clip(new Path2D(w)); for (const k of [-1, 1]) cPath(g, `M${k * .13} 0H${k * .26}L${k * .29} .5H${k * .14}Z`, '#ee3450'); g.restore(); cPath(g, w, null, line, .036);
  cPath(g, 'M0 .06C-.02 .22 -.09 .34 -.17 .43H.17C.09 .34 .02 .22 0 .06Z', '#2a1a5c', line, .030); cPath(g, 'M-.06 .43L0 .30L.06 .43Z', '#ffd98a');
  cPath(g, roof, '#ffffff', line, .036); g.save(); g.clip(new Path2D(roof)); cPath(g, 'M0 -.32C-.03 -.18 -.07 -.05 -.09 .06H.09C.07 -.05 .03 -.18 0 -.32ZM0 -.32C-.10 -.17 -.20 -.05 -.26 .06H-.44C-.36 -.05 -.16 -.14 0 -.32ZM0 -.32C.10 -.17 .20 -.05 .26 .06H.44C.36 -.05 .16 -.14 0 -.32Z', '#ee3450'); g.restore(); cPath(g, roof, null, line, .036);
  let p = 'M-.445 .035'; for (let i = 0; i < 8; i++) p += `q.0555 .10 .111 0`; cPath(g, p + 'Z', '#ffd23a', '#6a3c02', .024); cPath(g, 'M-.30 -.085C-.20 -.115 -.11 -.165 -.05 -.23', null, 'rgba(255,255,255,.7)', .022);
}, 0, 0.02);
SFRP[5] = inCell(g => {                   // the cannon, loaded
  const line = '#1c0c4a';
  g.save(); g.translate(-.02, .06); g.rotate(-.58);
  const b = 'M-.34 -.125C-.42 -.10 -.42 .14 -.34 .165L.36 .20V-.16Z'; cPath(g, b, cGrad(g, 0, -.15, 0, .2, '#c49aff', '#7a3ce4', '#43189a'), line, .036); star5(g, -.02, .02, .092, '#ffe45a', line, .018); cPath(g, 'M-.24 -.125V.165M.17 -.148V.185', null, '#ffd23a', .045); cPath(g, 'M-.18 -.075L.13 -.095', null, 'rgba(255,255,255,.8)', .028);
  cPath(g, 'M.34 -.195H.42V.235H.34Z', '#ffd23a', line, .030); g.beginPath(); g.ellipse(.43, .02, .058, .205, 0, 0, 7); g.fillStyle = '#150a34'; g.fill(); g.strokeStyle = line; g.lineWidth = .026; g.stroke(); cPath(g, 'M-.385 .02C-.45 .02 -.46 -.05 -.43 -.09', null, line, .05); cPath(g, 'M-.385 .02C-.45 .02 -.46 -.05 -.43 -.09', null, '#f0e4c8', .024); g.restore();
  star5(g, -.40, -.05, .085, '#ffb42c', '#8a3c02', .020);
  cDot(g, -.04, .245, .195, '#ee3450', '#4a0818', .036); cDot(g, -.04, .245, .125, '#ffe9c0', '#4a0818', .022); for (let i = 0; i < 4; i++) { const q = i * Math.PI / 4 + .3; cPath(g, `M${-.04 + Math.cos(q) * .12} ${.245 + Math.sin(q) * .12}L${-.04 - Math.cos(q) * .12} ${.245 - Math.sin(q) * .12}`, null, '#4a0818', .024); } cDot(g, -.04, .245, .044, '#ffd23a', '#4a0818', .022);
}, 0, 0);

/* ---------- Reading Nook ---------- */
const RDNP = SYMBOLSETS.nook.paint;
RDNP[0] = inCell(g => {                   // armchair
  const line = '#063c4c', c = cGrad(g, 0, -.45, 0, .4, '#8aeaf2', '#26aec4', '#0f7288');
  cPath(g, 'M-.33 .34V.45M.33 .34V.45', null, '#3a1c08', .10); cPath(g, 'M-.33 .34V.44M.33 .34V.44', null, '#c07a3c', .05); cPath(g, 'M-.29 .16V-.24C-.29 -.40 -.17 -.46 0 -.46C.17 -.46 .29 -.40 .29 -.24V.16Z', c, line, .036); for (const [x, y] of [[-.13, -.25], [.13, -.25], [0, -.32], [0, -.16], [-.13, -.08], [.13, -.08]]) cDot(g, x, y, .024, '#063c4c');
  cPath(g, 'M-.22 -.28C-.20 -.36 -.12 -.40 -.04 -.41', null, 'rgba(255,255,255,.85)', .034); cPath(g, 'M-.30 .18H.30V.36H-.30Z', '#168aa2', line, .034); cPath(g, 'M-.27 .02H.27Q.31 .02 .31 .07V.16Q.31 .205 .27 .205H-.27Q-.31 .205 -.31 .16V.07Q-.31 .02 -.27 .02Z', cGrad(g, 0, .02, 0, .2, '#a9f2f6', '#3cc0d2'), line, .034);
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1); cPath(g, 'M.27 .37V.03C.22 -.03 .25 -.13 .365 -.13C.48 -.13 .51 -.03 .46 .03V.37Z', cGrad(g, .25, 0, .48, 0, '#5fd6e2', '#1c9ab0'), line, .036); g.restore(); }
  cPath(g, 'M-.10 -.02L.06 -.10L.13 .05L-.03 .13Z', '#ffb43c', '#5a2c04', .03); cPath(g, 'M-.02 -.06L.05 .09M-.065 .055L.095 -.025', null, '#fff3c8', .022);
}, 0, .0);
RDNP[1] = inCell(g => {                   // stack of books, one with its place kept
  const bk = (x, y, w, h, c, line, rot) => { g.save(); g.translate(x, y); g.rotate(rot || 0); cPath(g, `M${-w / 2 + .05} ${-h / 2 + .02}H${w / 2 - .01}V${h / 2 - .02}H${-w / 2 + .05}Z`, '#fff6e0', line, .028); cPath(g, `M${-w / 2 + .1} ${-h * .12}H${w / 2 - .03}M${-w / 2 + .1} ${h * .14}H${w / 2 - .03}`, null, 'rgba(90,60,20,.4)', .014); cPath(g, `M${w / 2 + .015} ${-h / 2}H${-w / 2 + .05}Q${-w / 2} ${-h / 2} ${-w / 2} 0T${-w / 2 + .05} ${h / 2}H${w / 2 + .015}`, null, line, .076); cPath(g, `M${w / 2 + .015} ${-h / 2}H${-w / 2 + .05}Q${-w / 2} ${-h / 2} ${-w / 2} 0T${-w / 2 + .05} ${h / 2}H${w / 2 + .015}`, null, c, .042); cPath(g, `M${-w / 2 - .005} ${-h / 2 + .03}H${-w / 2 + .13}V${h / 2 - .03}H${-w / 2 - .005}Z`, c, line, .022); cPath(g, `M${-w / 2 + .04} ${-h / 2 + .05}V${h / 2 - .05}M${-w / 2 + .09} ${-h / 2 + .05}V${h / 2 - .05}`, null, '#ffe28a', .018); g.restore(); };
  bk(.0, .355, .86, .17, '#3a7ae8', '#0c1f54'); bk(.035, .155, .72, .17, '#ee3f50', '#560814'); bk(-.03, -.045, .78, .17, '#2fb868', '#06401f'); bk(.03, -.27, .62, .165, '#9a5cf0', '#2c0a60', -.11);
  cPath(g, 'M.26 .15H.33V.33L.295 .295L.26 .33Z', '#ffd23a', '#5a3a02', .024);
}, -.01, .03);
RDNP[2] = inCell(g => {                   // teapot
  const line = '#14306a', c = cBall(g, -.02, .1, .36, '#ffffff', '#eef5ff', '#a9c4ec');
  cPath(g, 'M-.25 -.02C-.52 -.10 -.52 .28 -.22 .28', null, line, .115); cPath(g, 'M-.25 -.02C-.52 -.10 -.52 .28 -.22 .28', null, '#dce9fc', .052); cPath(g, 'M.18 .06C.32 .06 .30 -.16 .44 -.22L.50 -.14C.42 -.06 .46 .24 .18 .30Z', cGrad(g, .2, 0, .5, 0, '#ffffff', '#b9d0f2'), line, .036);
  cPath(g, 'M-.15 .38H.13L.17 .45H-.19Z', '#b9d0f2', line, .03); g.beginPath(); g.ellipse(-.02, .12, .31, .285, 0, 0, 7); g.fillStyle = c; g.fill(); g.strokeStyle = line; g.lineWidth = .036; g.stroke();
  for (const [x, y, r] of [[-.02, .14, .062], [-.17, .20, .04], [.13, .06, .04]]) { for (let i = 0; i < 5; i++) cDot(g, x + Math.cos(i * 1.257 - 1.57) * r, y + Math.sin(i * 1.257 - 1.57) * r, r * .72, '#3f78e8'); cDot(g, x, y, r * .55, '#ffd23a'); } cPath(g, 'M-.10 .28Q-.04 .23 .02 .28T.14 .24', null, '#2fb868', .03);
  cPath(g, 'M-.22 -.12Q-.20 -.27 -.02 -.27T.18 -.12Z', '#dce9fc', line, .034); cPath(g, 'M-.25 -.115H.21', null, line, .064); cPath(g, 'M-.25 -.115H.21', null, '#3f78e8', .032); cDot(g, -.02, -.32, .058, '#ffd23a', '#5a3a02', .028); cPath(g, 'M-.25 .08C-.24 .0 -.19 -.06 -.13 -.08', null, '#ffffff', .04);
}, 0, -.02);
RDNP[3] = inCell(g => {                   // half-moon readers
  const line = '#4a2a02', gold = ['#fff3a8', '#ffc62e', '#c07c08'];
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1); const arm = 'M.445 .0C.50 -.10 .47 -.22 .40 -.31C.36 -.36 .30 -.35 .29 -.29'; cPath(g, arm, null, line, .085); cPath(g, arm, null, '#ffc62e', .042);
    const d = 'M.075 -.02H.445Q.47 -.02 .465 .02C.45 .19 .37 .275 .26 .275C.15 .275 .07 .19 .055 .02Q.05 -.02 .075 -.02Z';
    cPath(g, d, cGrad(g, .05, 0, .45, .28, '#f2fcff', '#b4e2fa', '#6cb4e4'), line, .092); cPath(g, d, null, cGrad(g, .05, 0, .45, .28, ...gold), .046); g.restore();
    cPath(g, k < 0 ? 'M-.39 .05L-.30 .19M-.31 .04L-.245 .15' : 'M.12 .05L.21 .19M.20 .04L.265 .15', null, 'rgba(255,255,255,.95)', .03); }
  cPath(g, 'M-.075 .02C-.05 -.075 .05 -.075 .075 .02', null, line, .092); cPath(g, 'M-.075 .02C-.05 -.075 .05 -.075 .075 .02', null, '#ffc62e', .046);
}, 0, 0.03);
RDNP[4] = inCell(g => {                   // floor lamp, on
  const line = '#5a3a02';
  cPath(g, 'M-.24 -.13L-.40 .30H.40L.24 -.13Z', cGrad(g, 0, -.13, 0, .30, 'rgba(255,232,130,.75)', 'rgba(255,232,130,0)'));
  cPath(g, 'M0 -.18V.42', null, line, .10); cPath(g, 'M0 -.18V.42', null, '#ffc62e', .05); cPath(g, 'M-.20 .47C-.20 .39 -.08 .37 0 .37C.08 .37 .20 .39 .20 .47Z', cGrad(g, 0, .37, 0, .47, '#ffe28a', '#c88208'), line, .034); cDot(g, 0, .10, .045, '#ffe28a', line, .026);
  cPath(g, 'M.11 -.13V.05', null, line, .03); cPath(g, 'M.11 -.13V.05', null, '#ffe28a', .012); cDot(g, .11, .065, .027, '#ffffff', line, .018); softOval(g, 0, -.13, .22, .05, 0, '#ffffff');
  cPath(g, 'M-.15 -.48H.15L.30 -.14Q0 -.08 -.30 -.14Z', cGrad(g, 0, -.48, 0, -.1, '#ffb0c8', '#ff6a94', '#d83468'), '#5a0c28', .036); cPath(g, 'M-.075 -.47L-.14 -.12M.0 -.48V-.10M.075 -.47L.14 -.12', null, 'rgba(90,12,40,.35)', .022); cPath(g, 'M-.285 -.165Q0 -.105 .285 -.165', null, '#fff3c8', .034); cPath(g, 'M-.155 -.40L-.21 -.24', null, 'rgba(255,255,255,.85)', .036);
}, 0, 0);
RDNP[5] = inCell(g => {                   // cat, asleep on its cushion
  const line = '#1c2638';
  cPath(g, 'M-.44 .20C-.52 .22 -.52 .42 -.42 .43Q0 .48 .42 .43C.52 .42 .52 .22 .44 .20Q0 .12 -.44 .20Z', cGrad(g, 0, .15, 0, .46, '#c49af8', '#8a54e0', '#5c2ab0'), '#260a5a', .036); for (const k of [-1, 1]) cDot(g, k * .47, .31, .035, '#ffd23a', '#5a3a02', .02);
  const b = 'M-.36 .24C-.44 .02 -.24 -.24 .06 -.25C.32 -.26 .47 -.08 .43 .12C.41 .24 .30 .31 .14 .31H-.22C-.30 .31 -.34 .29 -.36 .24Z'; cPath(g, b, cBall(g, .05, .02, .42, '#c4d2e6', '#7f93b2', '#4c5e7e'), line, .036); g.save(); g.clip(new Path2D(b)); cPath(g, 'M.02 -.28C.0 -.20 .02 -.16 .05 -.11M.16 -.28C.15 -.19 .17 -.14 .20 -.09M.31 -.23C.29 -.15 .30 -.10 .33 -.05M.46 -.08C.40 -.06 .38 -.03 .37 .02', null, '#5c6f90', .05); g.restore();
  cPath(g, 'M.40 .13C.38 .27 .20 .29 .02 .265', null, line, .135); cPath(g, 'M.40 .13C.38 .27 .20 .29 .02 .265', null, '#8fa3c2', .075); cDot(g, .02, .265, .037, '#dfe8f4');
  cPath(g, 'M-.335 -.02L-.37 -.20L-.24 -.11ZM-.07 -.10L.05 -.20L.03 -.0Z', '#7f93b2', line, .034); cPath(g, 'M-.36 .10C-.38 -.05 -.28 -.13 -.155 -.13C-.03 -.13 .06 -.05 .05 .09C.045 .20 -.05 .265 -.155 .265C-.26 .265 -.35 .21 -.36 .10Z', cBall(g, -.155, .07, .21, '#d4e0f0', '#92a6c4', '#647899'), line, .034);
  cPath(g, 'M-.155 -.125V-.055M-.215 -.115L-.205 -.055M-.095 -.115L-.105 -.055', null, '#5c6f90', .028); softOval(g, -.155, .15, .088, .066, 0, '#dfe8f4'); for (const k of [-1, 1]) cPath(g, `M${-.155 + k * .055} .055Q${-.155 + k * .098} .10 ${-.155 + k * .14} .055`, null, line, .026); cPath(g, 'M-.182 .112H-.128L-.155 .142Z', '#ff6a8a', line, .014); cPath(g, 'M-.195 .165Q-.175 .19 -.155 .165Q-.135 .19 -.115 .165', null, line, .018);
}, 0, -.03);

/* ---------- Diner ---------- */
const DNRP = SYMBOLSETS.diner.paint;
DNRP[0] = inCell(g => {                   // burger
  const line = '#4a2006';
  cPath(g, 'M-.42 .24H.42V.28C.42 .37 .34 .41 .26 .41H-.26C-.34 .41 -.42 .37 -.42 .28Z', cGrad(g, 0, .24, 0, .41, '#ffc878', '#d8842c'), line, .034);
  cPath(g, 'M-.45 .13H.45Q.49 .13 .49 .195T.45 .26H-.45Q-.49 .26 -.49 .195T-.45 .13Z', cGrad(g, 0, .13, 0, .26, '#a85a2c', '#6a3010'), '#2c1004', .034); cPath(g, 'M-.46 .05H.46L.30 .14L.20 .20L.08 .12H-.14L-.26 .19L-.38 .12Z', '#ffcf2e', '#7a4a02', .026);
  cPath(g, 'M-.44 -.03H.44V.055H-.44Z', '#f04a34', '#6a0c08', .026); cPath(g, 'M-.48 .0Q-.43 -.12 -.36 -.05T-.22 -.05T-.08 -.05T.06 -.05T.20 -.05T.34 -.05T.48 .0Q.43 .05 .36 .0T.22 .0T.08 .0T-.06 .0T-.20 .0T-.34 .0T-.48 .0Z', '#6ad04a', '#144a10', .026);
  cPath(g, 'M-.45 -.07C-.47 -.30 -.26 -.42 0 -.42C.26 -.42 .47 -.30 .45 -.07Z', cGrad(g, 0, -.42, 0, -.07, '#ffd894', '#f2a64a', '#cc7420'), line, .036); for (const [x, y, a] of [[-.24, -.25, -.4], [-.10, -.33, .2], [.06, -.27, -.2], [.20, -.32, .5], [.29, -.20, .2], [-.06, -.18, .4], [-.32, -.15, .3], [.14, -.15, -.3]]) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, .032, .018, 0, 0, 7); g.fillStyle = '#fff6dc'; g.fill(); g.strokeStyle = 'rgba(110,60,10,.6)'; g.lineWidth = .01; g.stroke(); g.restore(); }
  cPath(g, 'M-.37 -.20C-.34 -.28 -.27 -.33 -.19 -.36', null, 'rgba(255,255,255,.8)', .032);
}, 0, 0);
DNRP[1] = inCell(g => {                   // fries, leaning, or the box is the jukebox
  g.rotate(-.34); g.scale(.92, .95); const line = '#5a3602', F = [[-.24, -.30, -.16], [-.14, -.42, -.08], [-.04, -.36, .03], [.06, -.46, .02], [.16, -.38, .10], [.25, -.30, .20], [-.19, -.20, -.05], [.0, -.24, -.06], [.12, -.22, .08], [.21, -.16, .12]];
  for (const [x, y, a] of F) { g.save(); g.translate(x, .12); g.rotate(a); cPath(g, `M-.052 ${y - .12}H.052V.12H-.052Z`, cGrad(g, -.05, 0, .05, 0, '#fff0a0', '#ffd23a', '#e09a14'), line, .028); cPath(g, `M-.052 ${y - .12}H.052V${y - .065}H-.052Z`, 'rgba(255,255,255,.6)'); g.restore(); }
  const b = 'M-.33 -.10C-.20 .04 .20 .04 .33 -.10L.25 .42Q.24 .47 .19 .47H-.19Q-.24 .47 -.25 .42Z'; cPath(g, b, cGrad(g, -.3, 0, .3, 0, '#ff6a5c', '#e82838', '#a80f22'), '#4c0610', .036); g.save(); g.clip(new Path2D(b)); cPath(g, 'M-.17 -.2L-.13 .5M.0 -.2V.5M.17 -.2L.13 .5', null, '#ffffff', .062); g.restore(); cPath(g, b, null, '#4c0610', .036); cDot(g, 0, .23, .105, '#ffd23a', '#4c0610', .028); star5(g, 0, .235, .072, '#ffffff', '#4c0610', .012);
}, 0, 0);
DNRP[2] = inCell(g => {                   // milkshake
  const line = '#6a1440';
  cPath(g, 'M.07 -.12L.19 -.49', null, '#4c0610', .088); cPath(g, 'M.07 -.12L.19 -.49', null, '#ffffff', .050); g.save(); g.setLineDash([.05, .05]); g.lineCap = 'butt'; cPath(g, 'M.07 -.12L.19 -.49', null, '#ee3444', .050); g.restore();
  cPath(g, 'M-.05 .33H.05V.42H-.05ZM-.18 .47C-.18 .41 -.08 .40 0 .40C.08 .40 .18 .41 .18 .47Z', '#dff0fb', '#33435c', .03);
  const b = 'M-.24 -.12H.24L.15 .28Q.13 .35 .06 .35H-.06Q-.13 .35 -.15 .28Z'; cPath(g, b, cGrad(g, -.24, 0, .24, 0, '#ffd4e8', '#ff8abf', '#e0508f'), line, .036); g.save(); g.clip(new Path2D(b)); cPath(g, 'M-.13 -.12L-.08 .34M.0 -.12V.34M.13 -.12L.08 .34', null, 'rgba(255,255,255,.55)', .028); g.restore();
  const C = [[-.17, -.17, .10], [.16, -.17, .10], [0, -.18, .12], [-.09, -.27, .092], [.08, -.27, .088], [-.01, -.345, .07]]; for (const [x, y, r] of C) cDot(g, x, y, r + .018, line); for (const [x, y, r] of C) cDot(g, x, y, r, cBall(g, x, y, r, '#ffffff', '#fff8f0', '#ecd8dc'));
  cPath(g, 'M-.02 -.43C.0 -.47 .04 -.49 .08 -.485', null, '#2a5a14', .024); cDot(g, -.035, -.405, .062, cBall(g, -.035, -.405, .07, '#ff9a90', '#e81c34', '#9a0c1e'), '#4c0610', .024); for (const [x, y, c] of [[-.17, -.19, '#38c8e8'], [-.07, -.25, '#ffd23a'], [.10, -.20, '#8a5cf0'], [.02, -.17, '#6ad04a'], [.17, -.14, '#ff8a2a']]) cPath(g, `M${x} ${y}l.03 .018`, null, c, .02);
  cPath(g, 'M-.185 -.06L-.135 .18', null, '#ffffff', .032);
}, 0, .005);
DNRP[3] = inCell(g => {                   // fountain soda to go
  const line = '#0c2458', cup = 'M-.29 -.19H.29L.215 .41Q.21 .455 .165 .455H-.165Q-.21 .455 -.215 .41Z';
  g.rotate(.10); cPath(g, 'M.06 -.24L.10 -.43L.27 -.475', null, '#6a0c22', .085); cPath(g, 'M.06 -.24L.10 -.43L.27 -.475', null, '#ffffff', .05); cPath(g, 'M.072 -.30L.082 -.345M.115 -.434L.165 -.447M.215 -.46L.26 -.472', null, '#ee3450', .05);
  cPath(g, cup, cGrad(g, -.28, 0, .28, 0, '#7cc0ff', '#2f78ea', '#173f9c'), line, .034); g.save(); g.clip(new Path2D(cup)); cPath(g, 'M-.4 .06Q-.2 -.04 0 .05T.4 .04V.20Q.2 .11 0 .20T-.4 .21Z', '#ffffff'); cPath(g, 'M-.4 .27Q-.2 .18 0 .26T.4 .25', null, '#8adcff', .034); g.restore(); cPath(g, cup, null, line, .034);
  cPath(g, 'M-.25 -.29H.25L.27 -.235H-.27Z', cGrad(g, 0, -.29, 0, -.23, '#ffffff', '#cfdcec'), line, .028); cPath(g, 'M-.32 -.245H.32Q.345 -.245 .345 -.215V-.19Q.345 -.16 .32 -.16H-.32Q-.345 -.16 -.345 -.19V-.215Q-.345 -.245 -.32 -.245Z', cGrad(g, 0, -.25, 0, -.16, '#ffffff', '#b4c6dc'), line, .03);
  cPath(g, 'M-.21 -.09L-.165 .34', null, 'rgba(255,255,255,.75)', .036);
}, 0, 0.01);
DNRP[4] = inCell(g => {                   // ketchup, tipped to pour
  g.rotate(.52); const line = '#4c0610', b = 'M-.10 -.20H.10C.12 -.13 .20 -.11 .20 -.02V.40Q.20 .47 .13 .47H-.13Q-.20 .47 -.20 .40V-.02C-.20 -.11 -.12 -.13 -.10 -.20Z';
  cPath(g, 'M-.045 -.46H.045L.10 -.27H-.10Z', cGrad(g, -.1, 0, .1, 0, '#ff8a80', '#d8203a'), line, .034); cPath(g, 'M-.13 -.28H.13V-.18H-.13Z', '#ff6a5c', line, .032); cPath(g, 'M-.06 -.25V-.21M.0 -.25V-.21M.06 -.25V-.21', null, line, .016); cPath(g, b, cGrad(g, -.2, 0, .2, 0, '#ff7a6c', '#ee2c3c', '#a80f22'), line, .036);
  cPath(g, 'M-.19 .07H.19V.33H-.19Z', '#fff8ec', line, .028); cPath(g, 'M0 .12C.08 .11 .12 .16 .11 .215C.10 .28 .04 .30 0 .285C-.04 .30 -.10 .28 -.11 .215C-.12 .16 -.08 .11 0 .12Z', '#ee3444', line, .018); cPath(g, 'M-.05 .125L0 .10L.05 .125M0 .10V.085', null, '#1f8a34', .026); cPath(g, 'M-.14 .02C-.14 -.04 -.10 -.07 -.075 -.10', null, 'rgba(255,255,255,.9)', .036); cDot(g, 0, -.49, .034, '#ee2c3c', line, .018);
}, 0, 0);
DNRP[5] = inCell(g => {                   // the sign out front, with its arrow
  const line = '#0a2c4c', a = 'M-.47 -.42H.22C.40 -.42 .48 -.28 .48 -.10V.10C.48 .24 .40 .30 .27 .30H.13V.45L-.17 .20L.13 -.04V.10H.22Q.27 .10 .27 .05V-.02H-.47Z';
  cPath(g, a, cGrad(g, -.3, -.4, .4, .4, '#7ae8f6', '#1ea4d0', '#0c5a94'), line, .04); const bulbs = [[-.40, -.36], [-.26, -.36], [-.12, -.36], [.02, -.36], [.16, -.36], [.29, -.33], [.39, -.24], [.42, -.11], [.42, .02], [.40, .15], [.29, .235], [.17, .235], [.075, .315], [.0, .20], [.075, .085], [-.40, -.08], [-.26, -.08], [-.12, -.08], [.02, -.08], [.16, -.08]]; for (const [x, y] of bulbs) cDot(g, x, y, .029, '#fff6b0', '#7a4a02', .013);
  const T = 'M-.23 -.29H-.345V-.15H-.23M-.345 -.22H-.25M-.17 -.15L-.10 -.29L-.03 -.15M-.145 -.195H-.055M.02 -.29H.16M.09 -.29V-.15'; cPath(g, T, null, '#4c0610', .072); cPath(g, T, null, '#ffffff', .038);
}, 0, -.01);

/* ---------- Movie Night ---------- */
const MVYP = SYMBOLSETS.movie.paint;
MVYP[0] = inCell(g => {                   // clapperboard, open
  g.rotate(-.16); g.scale(.76, .80); const line = '#141a2a', stripes = (x0, y0) => { let s = ''; for (let i = 0; i < 5; i++) s += `M${x0 + i * .2} ${y0 + .13}L${x0 + .09 + i * .2} ${y0}H${x0 + .18 + i * .2}L${x0 + .09 + i * .2} ${y0 + .13}Z`; return s; };
  g.save(); g.translate(-.43, -.10); g.rotate(-.36); const c = 'M0 -.13H.90V0H0Z'; cPath(g, c, '#ffffff', line, .036); g.save(); g.clip(new Path2D(c)); cPath(g, stripes(-.06, -.13), '#39455e'); g.restore(); cPath(g, c, null, line, .036); g.restore();
  const b = 'M-.46 .03H.46V.38Q.46 .44 .40 .44H-.40Q-.46 .44 -.46 .38Z'; cPath(g, 'M-.46 -.10H.46V.04H-.46Z', '#ffffff', line, .036); g.save(); g.clip(new Path2D('M-.46 -.10H.46V.04H-.46Z')); cPath(g, stripes(-.5, -.095), '#39455e'); g.restore(); cPath(g, 'M-.46 -.10H.46V.04H-.46Z', null, line, .036); cPath(g, b, cGrad(g, 0, .03, 0, .44, '#6a7fae', '#46588a', '#2c3a62'), line, .036);
  cPath(g, 'M-.39 .16H.39M-.39 .29H.39M-.13 .29V.42M.13 .29V.42', null, '#ffffff', .022); cPath(g, 'M-.36 .10H-.16M-.36 .225H.02M-.36 .36H-.22M-.05 .36H.05M.21 .36H.33', null, '#ffd84a', .032); cDot(g, -.40, -.13, .036, '#ffd84a', line, .02);
}, 0.0, 0.03);
MVYP[1] = inCell(g => {                   // film reel
  const line = '#1a2236';
  g.translate(.05, .05); g.scale(1.03, 1.03);
  cDot(g, -.05, -.05, .42, cBall(g, -.05, -.05, .43, '#ffffff', '#c3d2e8', '#8299bc'), line, .036); cDot(g, -.05, -.05, .355, null, 'rgba(26,34,54,.35)', .016);
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4 - Math.PI / 2, x = -.05 + Math.cos(a) * .235, y = -.05 + Math.sin(a) * .235; cDot(g, x, y, .098, '#2a3452', line, .026); cPath(g, `M${x - .055} ${y - .035}A.066 .066 0 0 1 ${x + .02} ${y - .064}`, null, 'rgba(150,180,230,.8)', .018); }
  cDot(g, -.05, -.05, .075, '#ee3444', line, .026); cDot(g, -.05, -.05, .026, '#ffffff'); cPath(g, 'M-.40 -.17C-.36 -.29 -.28 -.36 -.18 -.40', null, '#ffffff', .036);
}, 0, 0);
MVYP[2] = inCell(g => {                   // projector, running
  const line = '#0c2c3a'; cPath(g, 'M.22 .08L.50 -.10V.36L.22 .20Z', cGrad(g, .2, 0, .5, 0, '#fff6b0', '#ffd84a'), '#8a5a02', .024);
  for (const [x, y, r] of [[-.24, -.25, .185], [.10, -.21, .145]]) { cDot(g, x, y, r, cBall(g, x, y, r, '#a8fff0', '#2fc0b2', '#0e6e6c'), line, .034); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .5; cDot(g, x + Math.cos(a) * r * .54, y + Math.sin(a) * r * .54, r * .25, '#0c4a54', line, .018); } cDot(g, x, y, r * .16, '#ffd84a', line, .014); }
  cPath(g, 'M-.33 .30L-.42 .46M.05 .30L.14 .46', null, line, .09); cPath(g, 'M-.33 .30L-.42 .46M.05 .30L.14 .46', null, '#a9bcd4', .04); cPath(g, 'M.13 .05H.24V.23H.13Z', '#dfe8f4', line, .03);
  cPath(g, 'M-.44 -.04H.14Q.18 -.04 .18 .0V.28Q.18 .32 .14 .32H-.44Q-.48 .32 -.48 .28V.0Q-.48 -.04 -.44 -.04Z', cGrad(g, 0, -.04, 0, .32, '#8aeadc', '#26b0a4', '#0e6e6c'), line, .036); cDot(g, -.30, .14, .092, '#ffffff', line, .026); cPath(g, 'M-.30 .14L-.25 .09', null, line, .026); cPath(g, 'M-.13 .07H.09M-.13 .14H.09M-.13 .21H.09', null, 'rgba(12,44,58,.7)', .028); cPath(g, 'M-.42 .02H.08', null, 'rgba(255,255,255,.65)', .024);
}, 0, 0);
MVYP[3] = inCell(g => {                   // 3D glasses
  g.rotate(-.14); const line = '#33435c', f = 'M-.47 -.17H.47Q.50 -.17 .50 -.13L.47 .10C.46 .20 .40 .23 .32 .23H.17C.09 .23 .06 .16 .0 .07C-.06 .16 -.09 .23 -.17 .23H-.32C-.40 .23 -.46 .20 -.47 .10L-.50 -.13Q-.50 -.17 -.47 -.17Z';
  cPath(g, 'M-.47 -.13L-.36 -.33L-.27 -.36M.47 -.13L.36 -.33L.27 -.36', null, line, .10); cPath(g, 'M-.47 -.13L-.36 -.33L-.27 -.36M.47 -.13L.36 -.33L.27 -.36', null, '#ffffff', .048); cPath(g, f, cGrad(g, 0, -.17, 0, .23, '#ffffff', '#e2eaf6'), line, .036);
  for (const [k, c] of [[-1, ['#ff9a90', '#f0283c']], [1, ['#8af0ff', '#18a8e0']]]) { const l = `M${k * .40} -.09H${k * .09}L${k * .11} .06Q${k * .13} .155 ${k * .20} .155H${k * .31}Q${k * .385} .155 ${k * .39} .07Z`; cPath(g, l, cGrad(g, 0, -.09, 0, .16, ...c), line, .028); g.save(); g.clip(new Path2D(l)); cPath(g, `M${k * .25 - .10} .13L${k * .25 + .02} -.08M${k * .25 - .02} .15L${k * .25 + .08} -.03`, null, 'rgba(255,255,255,.75)', .032); g.restore(); }
}, 0, .03);
MVYP[4] = inCell(g => {                   // director's chair
  const line = '#4a2006', wood = '#f0b468';
  for (const [w, c] of [[.10, line], [.050, wood]]) { cPath(g, 'M-.30 -.47V.03M.30 -.47V.03M-.29 .07L.29 .46M.29 .07L-.29 .46M-.38 -.10H-.22M.22 -.10H.38', null, c, w); }
  cPath(g, 'M-.36 -.45H.36V-.22H-.36Z', cGrad(g, 0, -.45, 0, -.22, '#ff7a6c', '#e0283a'), '#4c0610', .036); star5(g, 0, -.33, .092, '#ffd84a', '#4c0610', .018); cPath(g, 'M-.35 .0H.35L.30 .13Q0 .17 -.30 .13Z', cGrad(g, 0, 0, 0, .14, '#ff7a6c', '#c81c30'), '#4c0610', .036); cPath(g, 'M-.40 -.115H-.20M.20 -.115H.40', null, line, .085); cPath(g, 'M-.40 -.115H-.20M.20 -.115H.40', null, '#ffd394', .042); cPath(g, 'M-.31 -.405H.10', null, 'rgba(255,255,255,.6)', .024);
}, 0, 0);
MVYP[5] = inCell(g => {                   // megaphone
  g.rotate(-.30); const line = '#5a3602';
  cPath(g, 'M-.16 .09L-.12 .33Q-.10 .38 -.05 .37L.02 .35L-.02 .11Z', '#a9bcd4', '#26324a', .034); cPath(g, 'M-.42 -.09L.30 -.33V.33L-.42 .09Z', cGrad(g, 0, -.33, 0, .33, '#fff0a0', '#ffcf2e', '#d8900c'), line, .036); cPath(g, 'M-.20 -.163L-.05 -.213V.213L-.20 .163Z', '#ee3444', line, .026); cPath(g, 'M-.49 -.10H-.41V.10H-.49Z', '#dfe8f4', '#26324a', .034);
  g.beginPath(); g.ellipse(.30, 0, .085, .335, 0, 0, 7); g.fillStyle = '#8a4a08'; g.fill(); g.strokeStyle = line; g.lineWidth = .036; g.stroke(); g.beginPath(); g.ellipse(.30, 0, .085, .335, 0, 0, 7); g.strokeStyle = '#fff0a0'; g.lineWidth = .014; g.stroke(); cPath(g, 'M.05 -.17L.20 -.22', null, 'rgba(255,255,255,.9)', .036);
  cPath(g, 'M.44 -.20L.51 -.25M.455 0H.53M.44 .20L.51 .25', null, line, .062); cPath(g, 'M.44 -.20L.51 -.25M.455 0H.53M.44 .20L.51 .25', null, '#ffffff', .032);
}, -.02, -.02);

/* ---------- Rainforest ---------- */
const JNGP = SYMBOLSETS.jungle.paint;
JNGP[0] = inCell(g => {                   // toucan
  const line = '#0c1220';
  cPath(g, 'M-.17 .24L-.33 .49L-.21 .47L-.08 .30Z', '#46587c', line, .032); cPath(g, 'M-.46 .37H.36', null, '#3a1c06', .095); cPath(g, 'M-.46 .37H.36', null, '#b4703a', .05);
  const b = 'M-.05 -.42C.10 -.44 .17 -.32 .13 -.20C.12 -.12 .17 -.02 .15 .11C.12 .27 .0 .34 -.13 .33C-.30 .31 -.36 .14 -.31 -.03C-.27 -.17 -.24 -.22 -.22 -.29C-.19 -.38 -.13 -.42 -.05 -.42Z'; cPath(g, b, cGrad(g, -.3, 0, .15, 0, '#6a80ac', '#34446a', '#1e2a48'), line, .036);
  cPath(g, 'M-.02 -.36C.10 -.36 .13 -.24 .09 -.14C.12 -.02 .06 .06 -.02 .05C-.12 .03 -.13 -.10 -.10 -.18C-.13 -.28 -.10 -.36 -.02 -.36Z', '#fff6dc'); cPath(g, 'M-.06 .04Q-.02 .09 .06 .04', null, '#ee3444', .045);
  const k = 'M.07 -.33C.24 -.42 .47 -.34 .49 -.08C.44 -.17 .30 -.17 .08 -.15Z'; cPath(g, k, cGrad(g, .05, 0, .5, 0, '#ffe45a', '#ff9a1c', '#f0502c'), '#5a1c02', .034); cPath(g, 'M.49 -.08C.46 -.20 .41 -.27 .35 -.31L.36 -.175C.42 -.165 .46 -.14 .49 -.08Z', '#1c2438'); cPath(g, 'M.10 -.235C.22 -.26 .34 -.25 .40 -.21', null, 'rgba(90,28,2,.6)', .02); cPath(g, 'M.14 -.31C.22 -.34 .29 -.34 .33 -.32', null, 'rgba(255,255,255,.8)', .026);
  cDot(g, .005, -.265, .058, '#38c8f0', line, .018); cDot(g, .005, -.265, .030, '#0c1220'); cDot(g, -.006, -.277, .011, '#fff'); cPath(g, 'M-.25 .02C-.18 .14 -.12 .20 -.03 .24', null, 'rgba(150,180,230,.65)', .028); cPath(g, 'M-.10 .32V.39M-.02 .32V.39', null, '#ff9a1c', .042);
}, 0, -.01);
JNGP[1] = inCell(g => {                   // blue poison dart frog
  const line = '#0a1a5c', c = (y0, y1) => cGrad(g, 0, y0, 0, y1, '#8ae6ff', '#2a9cf4', '#1650c4');
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1); cPath(g, 'M.17 .12C.42 .04 .50 .22 .40 .34L.28 .38', null, line, .135); cPath(g, 'M.17 .12C.42 .04 .50 .22 .40 .34L.28 .38', null, '#1c5fd8', .075); cPath(g, 'M.13 .22L.17 .39', null, line, .115); cPath(g, 'M.13 .22L.17 .39', null, '#2f7ce8', .06); for (const [x, y] of [[.40, .42], [.31, .43], [.46, .38], [.10, .43], [.18, .45], [.25, .43]]) cDot(g, x, y, .038, '#6ac8ff', '#0a1a5c', .02); g.restore(); }
  g.beginPath(); g.ellipse(0, .14, .235, .225, 0, 0, 7); g.fillStyle = c(-.05, .36); g.fill(); g.strokeStyle = line; g.lineWidth = .036; g.stroke(); softOval(g, 0, .20, .145, .14, 0, '#c8f0ff'); for (const k of [-1, 1]) cPath(g, `M${k * .195} .08L${k * .215} .20`, null, '#0a1a5c', .032);
  cPath(g, 'M-.36 -.08C-.36 -.24 -.20 -.29 0 -.29C.20 -.29 .36 -.24 .36 -.08C.36 .07 .18 .11 0 .11C-.18 .11 -.36 .07 -.36 -.08Z', c(-.29, .11), line, .036);
  for (const k of [-1, 1]) { cDot(g, k * .225, -.255, .145, '#2a9cf4', line, .036); cDot(g, k * .225, -.255, .102, cBall(g, k * .225, -.255, .11, '#fff6a0', '#ffd22a', '#e08a04'), line, .022); g.beginPath(); g.ellipse(k * .225, -.255, .025, .078, 0, 0, 7); g.fillStyle = '#1c0408'; g.fill(); cDot(g, k * .225 - .04, -.295, .022, '#ffffff'); cDot(g, k * .05, -.12, .013, line); }
  for (const [x, y, r] of [[-.09, -.225, .032], [.07, -.235, .038], [-.30, -.06, .030], [.29, -.045, .034], [0, -.165, .026], [-.18, .22, .030], [.19, .24, .028], [-.41, .20, .022], [.42, .22, .024], [-.345, .13, .018], [.35, .14, .018]]) cDot(g, x, y, r, '#0a1238');
  cPath(g, 'M-.23 -.035Q0 .085 .23 -.035', null, line, .03);
}, 0, .0);
JNGP[2] = inCell(g => {                   // sloth, hanging about
  const line = '#3f2610', fur = '#c89a68';
  cPath(g, 'M-.50 -.33C-.2 -.39 .2 -.27 .50 -.35', null, '#24400c', .125); cPath(g, 'M-.50 -.33C-.2 -.39 .2 -.27 .50 -.35', null, '#7ab03a', .072); cPath(g, 'M.30 -.36C.32 -.47 .42 -.50 .49 -.48C.48 -.40 .41 -.35 .30 -.36Z', '#58cc2c', '#144a10', .026);
  for (const [w, c] of [[.185, line], [.118, fur]]) cPath(g, 'M-.24 .12C-.37 -.04 -.37 -.18 -.31 -.32M.28 .14C.37 .0 .37 -.16 .30 -.30', null, c, w); for (const x of [-.355, -.305, -.255]) { cPath(g, `M${x} -.33V-.43`, null, line, .046); cPath(g, `M${x} -.33V-.42`, null, '#fff6dc', .022); } for (const x of [.25, .30, .35]) { cPath(g, `M${x} -.31V-.41`, null, line, .046); cPath(g, `M${x} -.31V-.40`, null, '#fff6dc', .022); }
  cPath(g, 'M-.33 .16C-.34 .38 -.14 .47 .06 .46C.28 .45 .40 .30 .36 .10C.28 .0 -.25 .0 -.33 .16Z', cGrad(g, 0, 0, 0, .46, '#dcb080', '#b88650', '#8a5c2c'), line, .036); cPath(g, 'M-.05 .40L-.02 .34M.09 .41L.11 .35M.21 .36L.21 .30', null, 'rgba(63,38,16,.5)', .024);
  cDot(g, -.03, .03, .245, cBall(g, -.03, .03, .25, '#e8c498', '#c89a68', '#a87440'), line, .036); g.beginPath(); g.ellipse(-.03, .05, .195, .165, 0, 0, 7); g.fillStyle = '#fff0d4'; g.fill();
  for (const k of [-1, 1]) { g.save(); g.translate(-.03 + k * .10, .03); g.rotate(k * .55); g.beginPath(); g.ellipse(0, 0, .082, .046, 0, 0, 7); g.fillStyle = '#6a4420'; g.fill(); g.restore(); cDot(g, -.03 + k * .085, .02, .029, '#1c0e04'); cDot(g, -.04 + k * .085, .01, .010, '#fff'); } g.beginPath(); g.ellipse(-.03, .085, .045, .030, 0, 0, 7); g.fillStyle = '#2c1808'; g.fill(); cPath(g, 'M-.12 .135Q-.03 .205 .06 .135', null, line, .024);
}, 0, .01);
JNGP[3] = inCell(g => {                   // panda
  g.scale(.88, .84);
  const line = '#12141c', blk = (x, y, r) => cBall(g, x, y, r, '#5c6274', '#2a2d3a', '#14161e');
  for (const k of [-1, 1]) { cDot(g, k * .275, -.29, .135, blk(k * .275, -.29, .14), '#8f9ab4', .026); cDot(g, k * .275, -.285, .06, '#4a4f60'); }
  cPath(g, 'M0 -.38C.24 -.38 .42 -.22 .425 .02C.43 .26 .25 .41 0 .41C-.25 .41 -.43 .26 -.425 .02C-.42 -.22 -.24 -.38 0 -.38Z', cBall(g, 0, .0, .43, '#ffffff', '#f6f8fc', '#c3cddc'), line, .036);
  for (const k of [-1, 1]) { softOval(g, k * .165, .0, .095, .128, k * .55, '#23262f'); cDot(g, k * .15, .0, .052, '#ffffff'); cDot(g, k * .145, .005, .036, '#0b0c12'); cDot(g, k * .145 - .014, -.012, .013, '#ffffff'); softOval(g, k * .285, .19, .055, .032, 0, 'rgba(255,130,160,.6)'); }
  softOval(g, 0, .20, .15, .11, 0, '#ffffff'); cPath(g, 'M-.062 .125Q0 .10 .062 .125Q.05 .18 0 .19Q-.05 .18 -.062 .125Z', '#1a1c24', line, .016); cPath(g, 'M0 .19V.225M-.085 .235Q-.04 .29 0 .23Q.04 .29 .085 .235', null, line, .026);
  cPath(g, 'M-.25 -.255Q-.14 -.335 -.02 -.34', null, '#ffffff', .03);
}, 0, 0.045);
JNGP[4] = inCell(g => {                   // jaguar
  g.translate(0, .02); g.scale(.98, 1.02); const line = '#4c2404', h = 'M-.25 -.30C-.14 -.36 .14 -.36 .25 -.30C.34 -.22 .35 -.08 .32 .05C.31 .22 .20 .43 0 .44C-.20 .43 -.31 .22 -.32 .05C-.35 -.08 -.34 -.22 -.25 -.30Z';
  for (const k of [-1, 1]) { cPath(g, `M${k * .12} -.31L${k * .24} -.49Q${k * .34} -.46 ${k * .34} -.18Z`, '#ffb43c', line, .036); cPath(g, `M${k * .20} -.32L${k * .25} -.41Q${k * .29} -.38 ${k * .285} -.26Z`, '#4c2404'); }
  cPath(g, h, cGrad(g, 0, -.35, 0, .44, '#ffdc7a', '#ffb43c', '#e88a1c'), line, .036); g.save(); g.clip(new Path2D(h)); for (const [x, y, r] of [[-.08, -.27, .032], [.08, -.27, .032], [0, -.20, .030], [-.18, -.22, .034], [.18, -.22, .034], [-.27, -.10, .036], [.27, -.10, .036], [-.28, .03, .036], [.28, .03, .036], [-.24, .15, .034], [.24, .15, .034], [0, -.32, .03]]) { cDot(g, x, y, r, '#a85414', line, .024); } g.restore();
  for (const k of [-1, 1]) { softOval(g, k * .078, .22, .105, .085, 0, '#fff6e6'); cPath(g, `M${k * .06} -.04Q${k * .13} -.13 ${k * .215} -.07Q${k * .15} .02 ${k * .06} -.04Z`, '#c8f45a', line, .026); g.beginPath(); g.ellipse(k * .138, -.055, .021, .038, 0, 0, 7); g.fillStyle = '#1c0e02'; g.fill(); cPath(g, `M${k * .12} .21H${k * .25}M${k * .115} .25L${k * .24} .285`, null, 'rgba(76,36,4,.7)', .015); cDot(g, k * .085, .215, .010, line); cDot(g, k * .115, .245, .010, line); }
  softOval(g, 0, .33, .075, .055, 0, '#fff6e6'); cPath(g, 'M-.07 .105H.07Q.06 .165 0 .185Q-.06 .165 -.07 .105Z', '#e85a6a', line, .024); cPath(g, 'M0 .185V.25M-.08 .245Q-.04 .30 0 .25Q.04 .30 .08 .245', null, line, .025);
}, 0, .0);
JNGP[5] = inCell(g => {                   // monstera leaf
  g.rotate(.30); const line = '#07401c', half = k => `C${k * .10} -.49 ${k * .34} -.46 ${k * .43} -.27L${k * .20} -.155L${k * .465} -.185C${k * .49} -.10 ${k * .47} -.03 ${k * .45} .03L${k * .19} .00L${k * .42} .10C${k * .38} .17 ${k * .33} .22 ${k * .28} .26L${k * .13} .135L${k * .22} .305C${k * .14} .36 ${k * .06} .40 0 .43`;
  cPath(g, 'M0 -.30C.0 -.40 -.05 -.46 -.10 -.50', null, line, .08); cPath(g, 'M0 -.30C.0 -.40 -.05 -.46 -.10 -.50', null, '#9ae05a', .036); for (const k of [-1, 1]) cPath(g, `M0 -.33${half(k)}Z`, k < 0 ? cGrad(g, -.45, 0, 0, 0, '#3fc46a', '#7ae88a') : cGrad(g, 0, 0, .45, 0, '#34b85c', '#148040'), line, .036);
  cPath(g, 'M0 -.33V.41', null, line, .046); cPath(g, 'M0 -.33V.40M0 -.24L.27 -.33M0 -.24L-.27 -.33M0 -.09L.36 -.10M0 -.09L-.36 -.10M0 .05L.30 .10M0 .05L-.30 .10M0 .18L.17 .25M0 .18L-.17 .25', null, '#c8ffb0', .020); for (const [x, y] of [[-.10, -.20], [.10, -.20], [-.09, -.035], [.09, -.035]]) softOval(g, x, y, .034, .018, x > 0 ? -.2 : .2, '#07401c');
}, 0, .02);

/* ---------- Ancient Egypt ---------- */
const EGYP = SYMBOLSETS.egypt.paint;
EGYP[0] = inCell(g => {                   // pyramid, in white limestone
  const line = '#4a3a1c';
  cPath(g, 'M.03 -.42L.20 .36L.49 .36Z', cGrad(g, 0, -.4, .45, .36, '#d8cdb4', '#a3946e'), line, .036); cPath(g, 'M.03 -.42L-.49 .36H.20Z', cGrad(g, -.1, -.4, 0, .36, '#ffffff', '#fdf6e4', '#e6d9b8'), line, .036);
  g.save(); g.clip(new Path2D('M.03 -.42L-.49 .36H.20Z')); cPath(g, 'M-.5 .23H.3M-.5 .10H.3M-.5 -.03H.3M-.5 -.16H.3M-.24 .36V.23M-.05 .36V.23M.12 .36V.23M-.31 .23V.10M-.12 .23V.10M.07 .23V.10M-.18 .10V-.03M0 .10V-.03M-.06 -.03V-.16', null, 'rgba(120,98,50,.42)', .017); g.restore();
  cPath(g, 'M.03 -.42L-.07 -.27L.06 -.27L.12 -.27Z', '#ffcf3a', line, .028); cPath(g, 'M-.14 .36V.26Q-.14 .205 -.085 .205T-.03 .26V.36Z', '#4a3a1c', line, .02);
  cPath(g, 'M-.50 .37Q-.30 .33 -.10 .37T.30 .37T.50 .36V.44H-.50Z', cGrad(g, 0, .36, 0, .44, '#ffe9a0', '#e0a83c'), '#5a3204', .03);
}, 0, -0.01);
EGYP[1] = inCell(g => {                   // sphinx
  const line = '#1e2740', c = cGrad(g, 0, -.3, 0, .4, '#d4e0f4', '#8b9dc0', '#53628a');
  cPath(g, 'M-.42 .16C-.52 .10 -.50 -.04 -.42 -.05', null, line, .085); cPath(g, 'M-.42 .16C-.52 .10 -.50 -.04 -.42 -.05', null, '#8b9dc0', .04); cPath(g, 'M-.45 .36C-.50 .16 -.38 .02 -.20 .04C-.05 .06 .05 .04 .10 -.05L.34 .10V.24H.44Q.49 .24 .49 .30V.36Z', c, line, .036); cPath(g, 'M-.20 .35C-.30 .30 -.29 .18 -.18 .16M.20 .24H.42M.10 .345H.24', null, 'rgba(30,39,64,.6)', .026);
  const n = 'M.02 -.34C.08 -.45 .32 -.45 .38 -.34L.45 .10H.33L.31 -.02H.09L.07 .12H-.05Z'; cPath(g, n, '#3a78e8', line, .036); g.save(); g.clip(new Path2D(n)); cPath(g, 'M-.06 .06H.5M-.06 -.03H.5M-.06 -.12H.5M-.06 -.21H.5M-.06 -.30H.5', null, '#ffd23a', .036); g.restore(); cPath(g, n, null, line, .036);
  cPath(g, 'M.10 -.29C.15 -.33 .25 -.33 .30 -.29V-.13C.29 -.04 .24 .0 .20 .0C.16 .0 .11 -.04 .10 -.13Z', '#c3d2ea', line, .028); cPath(g, 'M.09 -.30Q.20 -.35 .31 -.30', null, '#ffd23a', .036); for (const k of [-1, 1]) { cDot(g, .20 + k * .05, -.185, .018, '#1c1004'); cPath(g, `M${.20 + k * .022} -.225H${.20 + k * .078}`, null, line, .014); } cPath(g, 'M.165 -.075Q.20 -.055 .235 -.075', null, line, .018); cPath(g, 'M.185 .0H.215L.21 .09H.19Z', '#3a78e8', line, .018);
  cPath(g, 'M-.50 .355H.50V.44H-.50Z', cGrad(g, 0, .35, 0, .44, '#a8b8d8', '#5e6e94'), line, .034);
}, .0, 0);
EGYP[2] = inCell(g => {                   // scarab
  const line = '#062a4c';
  for (const k of [-1, 1]) { g.save(); g.scale(k, 1); for (const d of ['M.18 -.05L.36 -.13L.40 -.29', 'M.22 .10L.42 .10L.47 .22', 'M.18 .25L.34 .33L.34 .46']) { cPath(g, d, null, '#5a3a02', .088); cPath(g, d, null, '#ffd23a', .040); } g.restore(); }
  cDot(g, 0, -.40, .092, cBall(g, 0, -.4, .1, '#ffb0a0', '#f03a2c', '#b0141c'), '#4c0610', .03); cPath(g, 'M-.14 -.24C-.14 -.36 .14 -.36 .14 -.24V-.16H-.14Z', cGrad(g, 0, -.33, 0, -.16, '#ffe88a', '#e0a01c'), '#5a3a02', .032); cPath(g, 'M-.25 -.05C-.25 -.17 -.14 -.21 0 -.21C.14 -.21 .25 -.17 .25 -.05V.0H-.25Z', cGrad(g, 0, -.21, 0, 0, '#6ae8f0', '#1494b8'), line, .036);
  const w = 'M-.27 .01H.27C.31 .24 .18 .44 0 .45C-.18 .44 -.31 .24 -.27 .01Z'; cPath(g, w, cGrad(g, -.27, 0, .27, .4, '#6ab0ff', '#2468e0', '#1238a0'), line, .036); cPath(g, 'M0 .01V.44', null, line, .03); for (const k of [-1, 1]) cPath(g, `M${k * .07} .06C${k * .09} .20 ${k * .09} .30 ${k * .06} .37M${k * .15} .06C${k * .18} .18 ${k * .16} .27 ${k * .13} .33`, null, '#ffd23a', .024); cPath(g, 'M-.26 .01H.26', null, '#ffd23a', .034); cPath(g, 'M-.225 .08C-.23 .16 -.215 .22 -.19 .27', null, 'rgba(255,255,255,.8)', .026);
}, 0, .015);
EGYP[3] = inCell(g => {                   // pharaoh's mask
  const line = '#4a2c02', n = 'M-.20 -.40C-.08 -.47 .08 -.47 .20 -.40C.31 -.33 .33 -.20 .35 -.08L.45 .26C.40 .33 .30 .36 .22 .36H-.22C-.30 .36 -.40 .33 -.45 .26L-.35 -.08C-.33 -.20 -.31 -.33 -.20 -.40Z';
  cPath(g, n, '#ffd23a', line, .036); g.save(); g.clip(new Path2D(n)); for (let i = 0; i < 7; i++) cPath(g, `M-.5 ${-.20 + i * .105 + .05}Q-.28 ${-.26 + i * .105} -.18 ${-.27 + i * .105}M.5 ${-.20 + i * .105 + .05}Q.28 ${-.26 + i * .105} .18 ${-.27 + i * .105}`, null, '#2468e0', .046); cPath(g, 'M-.24 -.5V-.33H.24V-.5Z', '#ffd23a'); cPath(g, 'M-.14 -.46L-.12 -.33M0 -.47V-.33M.14 -.46L.12 -.33', null, '#2468e0', .04); g.restore(); cPath(g, n, null, line, .036);
  cPath(g, 'M-.055 .27H.055L.045 .45Q0 .49 -.045 .45Z', '#2468e0', line, .03); cPath(g, 'M-.05 .33H.05M-.05 .39H.05', null, '#ffd23a', .022); const f = 'M-.21 -.27H.21V-.02C.20 .14 .10 .27 0 .27C-.10 .27 -.20 .14 -.21 -.02Z'; cPath(g, f, cGrad(g, -.2, -.2, .2, .2, '#fff0a8', '#ffd25a', '#e8a024'), line, .034); cPath(g, 'M-.23 -.28H.23', null, line, .07); cPath(g, 'M-.23 -.28H.23', null, '#fff0a8', .034);
  for (const k of [-1, 1]) { cPath(g, `M${k * .045} -.09Q${k * .11} -.15 ${k * .175} -.09Q${k * .11} -.045 ${k * .045} -.09Z`, '#ffffff', '#14204c', .024); cDot(g, k * .108, -.093, .026, '#14204c'); cPath(g, `M${k * .165} -.09L${k * .205} -.075M${k * .045} -.165Q${k * .11} -.205 ${k * .18} -.16`, null, '#14204c', .026); } cPath(g, 'M0 -.10V.04M-.028 .055Q0 .075 .028 .055', null, line, .02); cPath(g, 'M-.065 .13Q0 .105 .065 .13Q0 .185 -.065 .13Z', '#d8643c', line, .016);
  cPath(g, 'M-.045 -.31C-.07 -.40 -.03 -.48 .02 -.48C.06 -.48 .06 -.43 .025 -.42C.0 -.40 .05 -.36 .035 -.31Z', '#26b0a4', '#063c3a', .024);
}, 0, .0);
EGYP[4] = inCell(g => {                   // camel
  const line = '#5a3008', c = cGrad(g, 0, -.2, 0, .3, '#ffd894', '#eeac58', '#c47c2c');
  for (const x of [-.29, -.19, .10, .19]) { cPath(g, `M${x} .14V.44`, null, line, .10); cPath(g, `M${x} .14V.42`, null, x === -.19 || x === .10 ? '#c47c2c' : '#eeac58', .048); cPath(g, `M${x - .035} .445H${x + .045}`, null, line, .044); } cPath(g, 'M-.37 .02C-.44 .06 -.45 .14 -.43 .20', null, line, .055); cDot(g, -.43, .21, .032, '#8a4a14', line, .016);
  const b = 'M-.38 .13C-.40 -.02 -.31 -.07 -.23 -.09C-.18 -.25 -.09 -.33 -.04 -.33C.02 -.33 .08 -.22 .12 -.08C.19 -.02 .23 -.06 .235 -.14L.235 -.30C.235 -.40 .31 -.44 .37 -.42L.48 -.36C.51 -.33 .50 -.27 .45 -.265L.36 -.265C.38 -.08 .36 .10 .25 .19C.10 .24 -.18 .25 -.31 .22C-.36 .21 -.375 .17 -.38 .13Z'; cPath(g, b, c, line, .036); cPath(g, 'M.265 -.40L.245 -.48L.315 -.43', '#eeac58', line, .024);
  cPath(g, 'M-.21 -.13C-.15 -.10 .03 -.10 .10 -.12L.14 .10C.05 .14 -.15 .14 -.24 .10Z', '#ee3444', '#4c0610', .032); cPath(g, 'M-.225 .02C-.12 .06 .02 .06 .12 .02', null, '#ffd23a', .040); for (const x of [-.20, -.12, -.04, .04, .11]) cPath(g, `M${x} .125V.17`, null, '#ffd23a', .026); cDot(g, .375, -.355, .021, '#1c0e02'); cPath(g, 'M.475 -.31H.42', null, line, .02); cPath(g, 'M.25 -.26L.36 -.29', null, '#2468e0', .036);
}, -.01, .01);
EGYP[5] = inCell(g => {                   // papyrus, unrolled
  g.rotate(.10); const line = '#5a3a10';
  cPath(g, 'M-.27 -.34H.27V.34H-.27Z', cGrad(g, -.27, 0, .27, 0, '#fff4cc', '#f8e0a0', '#e0bc6c'), line, .034); cPath(g, 'M-.27 -.10H.27M-.27 .12H.27', null, 'rgba(90,58,16,.3)', .016);
  cPath(g, 'M-.19 -.18Q-.11 -.27 -.02 -.18Q-.11 -.12 -.19 -.18Z', '#ffffff', '#1c3c94', .024); cDot(g, -.105, -.185, .025, '#1c3c94'); cPath(g, 'M-.11 -.13L-.13 -.115M-.05 -.15L-.01 -.13', null, '#1c3c94', .02); cDot(g, .13, -.19, .056, '#ee3444', '#4c0610', .018); cPath(g, 'M-.19 .03L-.14 -.03L-.09 .03L-.04 -.03L.01 .03', null, '#1494b8', .03); cPath(g, 'M-.19 .08L-.14 .02L-.09 .08L-.04 .02L.01 .08', null, '#1494b8', .022); cPath(g, 'M.13 -.06L.20 .06H.06Z', '#ffb82c', line, .018); cPath(g, 'M-.18 .26C-.18 .19 -.12 .18 -.10 .22L-.03 .23C-.02 .27 -.08 .29 -.13 .28ZM-.12 .28V.32', '#2f9e54', '#0c4a22', .018); cPath(g, 'M.07 .19V.29M.13 .19V.29M.19 .19V.29', null, '#1c3c94', .028);
  for (const y of [-.38, .38]) { cPath(g, `M-.36 ${y}H.36`, null, line, .155); cPath(g, `M-.35 ${y}H.35`, null, '#ffe9b0', .098); cPath(g, `M-.33 ${y - .02}H.30`, null, '#ffffff', .022); cPath(g, `M-.33 ${y + .024}H.33`, null, 'rgba(150,100,30,.5)', .016); for (const k of [-1, 1]) cDot(g, k * .40, y, .052, '#ee3444', '#4c0610', .026); }
});

/* ---------- Construction Site ---------- */
const BLDP = SYMBOLSETS.build.paint;
BLDP[0] = inCell(g => {                   // excavator
  const line = '#3f2a02', y = (a, b) => cGrad(g, 0, a, 0, b, '#fff08a', '#ffc81c', '#d8900c');
  cPath(g, 'M-.02 .02L.16 -.40L.41 -.20', null, line, .145); cPath(g, 'M-.02 .02L.16 -.40L.41 -.20', null, '#ffc81c', .085); cPath(g, 'M.41 -.22V.02', null, line, .125); cPath(g, 'M.41 -.22V.0', null, '#ffc81c', .066); cPath(g, 'M.02 -.13L.24 -.27', null, '#26324a', .05); cPath(g, 'M.02 -.13L.24 -.27', null, '#dfe8f4', .024); cDot(g, .16, -.39, .032, '#8a97ac', line, .018); cDot(g, .41, -.205, .032, '#8a97ac', line, .018);
  cPath(g, 'M.47 -.01L.33 .0C.23 .05 .22 .17 .28 .24L.33 .20L.36 .26L.41 .20L.45 .24C.50 .17 .50 .07 .47 -.01Z', cGrad(g, .2, 0, .5, 0, '#c3d2e4', '#7488a8'), '#1c2438', .034);
  cPath(g, 'M-.46 -.02H.10V.17H-.46Z', y(-.02, .17), line, .036); cPath(g, 'M-.23 -.33H.0L.06 -.02H-.23Z', y(-.33, 0), line, .036); cPath(g, 'M-.18 -.28H-.03L.0 -.07H-.18Z', '#bfeaff', line, .026); cPath(g, 'M-.15 -.12L-.06 -.24', null, '#ffffff', .026); cPath(g, 'M-.42 .035H-.28M-.42 .085H-.28', null, line, .026);
  cPath(g, 'M-.37 .21H.02C.15 .21 .15 .43 .02 .43H-.37C-.50 .43 -.50 .21 -.37 .21Z', '#4a566e', '#141a28', .04); for (const x of [-.36, -.235, -.115, .01]) { cDot(g, x, .32, .058, '#dfe8f4', '#141a28', .024); cDot(g, x, .32, .018, '#141a28'); }
}, 0, -.01);
BLDP[1] = inCell(g => {                   // dump truck, loaded
  const line = '#062a5c';
  for (const [x, y, r] of [[-.33, -.22, .085], [-.19, -.29, .105], [-.04, -.27, .10], [.07, -.21, .07]]) cDot(g, x, y, r, cBall(g, x, y, r, '#e8dcc8', '#b09a78', '#7c6848'), '#3a2c18', .028);
  cPath(g, 'M-.48 -.22H.20L.13 .15H-.38Z', cGrad(g, 0, -.22, 0, .15, '#8accff', '#2f86ea', '#1550a4'), line, .036); cPath(g, 'M-.32 -.18L-.27 .11M-.15 -.18L-.12 .11M.02 -.18V.11', null, 'rgba(6,42,92,.6)', .036); cPath(g, 'M-.44 -.18H.14', null, '#dff2ff', .03);
  cPath(g, 'M.19 -.13H.35Q.39 -.13 .405 -.09L.45 .05H.47Q.50 .06 .50 .10V.24H.17V-.11Q.17 -.13 .19 -.13Z', cGrad(g, 0, -.13, 0, .24, '#8accff', '#2f86ea', '#1550a4'), line, .036); cPath(g, 'M.23 -.07H.34L.38 .06H.23Z', '#bfeaff', line, .026); cDot(g, .465, .13, .026, '#fff6b0', line, .016); cPath(g, 'M-.44 .14H.50V.24H-.44Z', '#4a566e', '#141a28', .034);
  for (const x of [-.29, -.02, .32]) { cDot(g, x, .29, .132, '#4a566e', '#141a28', .034); cDot(g, x, .29, .066, '#ffd84a', '#141a28', .022); cDot(g, x, .29, .022, '#141a28'); }
}, 0, -.02);
BLDP[2] = inCell(g => {                   // hard hat
  const line = '#2c3a50', d = 'M-.38 .15C-.40 -.17 -.22 -.33 0 -.33C.22 -.33 .40 -.17 .38 .15Z';
  cPath(g, d, cGrad(g, -.35, -.3, .35, .15, '#ffffff', '#f2f6fb', '#aebdd0'), line, .036); cPath(g, 'M-.23 .14C-.25 -.10 -.18 -.22 -.13 -.27M.23 .14C.25 -.10 .18 -.22 .13 -.27', null, 'rgba(44,58,80,.45)', .032); cPath(g, 'M-.085 .14V-.33Q-.085 -.39 0 -.39T.085 -.33V.14Z', cGrad(g, -.085, 0, .085, 0, '#ffffff', '#f6f9fd', '#c6d2e2'), line, .034);
  cPath(g, 'M-.47 .12C-.30 .06 .30 .06 .47 .12C.53 .17 .50 .27 .43 .27C.25 .22 -.25 .22 -.43 .27C-.50 .27 -.53 .17 -.47 .12Z', cGrad(g, 0, .08, 0, .27, '#ffffff', '#e8eff7', '#9fb0c6'), line, .036); cPath(g, 'M-.33 .02C-.32 -.10 -.27 -.18 -.21 -.22', null, '#ffffff', .042); cPath(g, 'M-.38 .155C-.2 .125 .1 .12 .26 .135', null, 'rgba(255,255,255,.8)', .024); cDot(g, 0, .0, .062, '#ee3444', line, .022); star5(g, 0, .003, .04, '#fff', '#fff', .004);
}, 0, .05);
BLDP[3] = inCell(g => {                   // traffic cone
  const line = '#4c1402', c = 'M-.075 -.47H.075Q.10 -.47 .11 -.44L.27 .32H-.27L-.11 -.44Q-.10 -.47 -.075 -.47Z';
  cPath(g, 'M-.40 .31H.40Q.46 .31 .46 .37V.42Q.46 .47 .40 .47H-.40Q-.46 .47 -.46 .42V.37Q-.46 .31 -.40 .31Z', cGrad(g, 0, .31, 0, .47, '#ff9a4a', '#d8480c'), line, .036); cPath(g, c, cGrad(g, -.27, 0, .27, 0, '#ffa85a', '#ff6a1c', '#c43c04'), line, .036); g.save(); g.clip(new Path2D(c)); cPath(g, 'M-.4 -.19Q0 -.14 .4 -.19V-.03Q0 .03 -.4 -.03ZM-.4 .11Q0 .17 .4 .11V.24Q0 .30 -.4 .24Z', '#ffffff'); cPath(g, 'M.03 -.5H.3V.4H.13Z', 'rgba(60,20,40,.16)'); g.restore(); cPath(g, c, null, line, .036); cPath(g, 'M-.055 -.40L-.17 .20', null, 'rgba(255,255,255,.75)', .032);
}, 0, 0);
BLDP[4] = inCell(g => {                   // crane hook
  const line = '#1c2438';
  cPath(g, 'M-.09 -.50V-.30M.09 -.50V-.30', null, line, .062); cPath(g, 'M-.09 -.50V-.30M.09 -.50V-.30', null, '#dfe8f4', .026); const b = 'M-.17 -.36H.17Q.23 -.36 .23 -.30V-.06L.12 .04H-.12L-.23 -.06V-.30Q-.23 -.36 -.17 -.36Z'; cPath(g, b, '#ffd21c', '#4a3402', .036); g.save(); g.clip(new Path2D(b)); cPath(g, 'M-.3 -.02L-.02 -.40M-.12 .10L.20 -.36M.08 .10L.34 -.24', null, '#39455e', .075); g.restore(); cPath(g, b, null, '#4a3402', .036); cDot(g, 0, -.17, .088, '#dfe8f4', line, .03); cDot(g, 0, -.17, .03, line);
  const h = 'M0 .03V.12C0 .17 .21 .15 .21 .29C.21 .42 .10 .455 .0 .455C-.12 .455 -.21 .38 -.22 .25'; cPath(g, h, null, line, .175); cPath(g, 'M-.22 .27L-.24 .16', null, line, .12); cPath(g, h, null, '#ee4a3c', .105); cPath(g, 'M-.22 .26L-.24 .17', null, '#ee4a3c', .055); cPath(g, 'M-.018 .06V.13C.0 .20 .17 .18 .175 .28', null, 'rgba(255,255,255,.7)', .024);
}, .0, -.0);
BLDP[5] = inCell(g => {                   // jackhammer, going
  g.rotate(.30); const line = '#1c2438';
  cPath(g, 'M-.29 -.38H.29', null, line, .115); cPath(g, 'M-.29 -.38H.29', null, '#ee4a3c', .064); for (const k of [-1, 1]) cPath(g, `M${k * .19} -.38H${k * .29}`, null, '#39455e', .064); cPath(g, 'M-.10 -.33H.10L.14 -.24H-.14Z', '#dfe8f4', line, .032); cPath(g, 'M-.15 -.25H.15V.05L.09 .13H-.09L-.15 .05Z', cGrad(g, -.15, 0, .15, 0, '#fff08a', '#ffc81c', '#d08a08'), '#4a3402', .036); cPath(g, 'M-.10 -.17H.10M-.10 -.10H.10M-.10 -.03H.10', null, '#4a3402', .028);
  cPath(g, 'M-.065 .13H.065V.21H-.065Z', '#8a97ac', line, .03); cPath(g, 'M-.042 .21H.042L.03 .40L0 .47L-.03 .40Z', cGrad(g, -.04, 0, .04, 0, '#ffffff', '#a9bcd4'), line, .032); for (const [a, b] of [['M-.12 .36L-.21 .27', 0], ['M-.12 .44L-.25 .43', 0], ['M.12 .36L.21 .27', 0], ['M.12 .44L.25 .43', 0]]) { cPath(g, a, null, '#7a2c04', .066); cPath(g, a, null, '#ffd84a', .034); }
}, 0, .0);

/* ---------- Little Monsters ---------- */
const MNSP = SYMBOLSETS.monster.paint;
const monEye = (g, x, y, r, c, line) => { cDot(g, x, y, r, '#ffffff', line, .026); cDot(g, x + r * .12, y + r * .08, r * .56, c); cDot(g, x + r * .12, y + r * .08, r * .30, '#14101c'); cDot(g, x - r * .12, y - r * .2, r * .17, '#ffffff'); };
MNSP[0] = inCell(g => {                   // the one with its eye on a stalk
  const line = '#5a1c02';
  cPath(g, 'M.0 -.05C-.04 -.14 .06 -.18 .02 -.26', null, line, .15); cPath(g, 'M.0 -.03C-.04 -.14 .06 -.18 .02 -.26', null, '#ff8a2c', .082); for (const k of [-1, 1]) { cPath(g, `M${k * .22} .16C${k * .38} .20 ${k * .36} .02 ${k * .46} .02`, null, line, .115); cPath(g, `M${k * .22} .16C${k * .38} .20 ${k * .36} .02 ${k * .45} .02`, null, '#ff8a2c', .058); }
  const b = 'M-.27 .44C-.32 .16 -.24 -.07 0 -.07C.24 -.07 .32 .16 .27 .44C.23 .49 .18 .42 .135 .44T.0 .44T-.135 .44T-.27 .44Z'; cPath(g, b, cGrad(g, 0, -.07, 0, .46, '#ffc07a', '#ff8a2c', '#d8540c'), line, .036); for (const [x, y, r] of [[-.17, .10, .032], [.18, .16, .036], [-.19, .31, .028], [.13, .35, .026]]) cDot(g, x, y, r, '#ffd84a'); cPath(g, 'M-.14 .16Q0 .22 .14 .16C.13 .31 -.13 .31 -.14 .16Z', '#5a0c1c', line, .026); cPath(g, 'M-.09 .18L-.055 .235L-.02 .19ZM.03 .19L.065 .235L.10 .18Z', '#ffffff');
  monEye(g, .02, -.31, .17, '#2fb868', line); cPath(g, 'M-.135 -.39C-.09 -.47 .02 -.51 .11 -.47', null, line, .034);
}, 0, .01);
MNSP[1] = inCell(g => {                   // the one with horns
  const line = '#1c4a08';
  for (const k of [-1, 1]) { cPath(g, `M${k * .19} -.20C${k * .24} -.32 ${k * .38} -.30 ${k * .36} -.48C${k * .50} -.36 ${k * .48} -.12 ${k * .32} -.10Z`, cGrad(g, 0, -.48, 0, -.1, '#ffffff', '#ffe0a8'), '#5a3a10', .034); cPath(g, `M${k * .27} .36V.45`, null, line, .15); cPath(g, `M${k * .27} .34V.44`, null, '#6ac82c', .085); }
  const b = 'M-.30 -.22C-.18 -.30 .18 -.30 .30 -.22C.44 -.10 .46 .16 .41 .32C.38 .42 -.38 .42 -.41 .32C-.46 .16 -.44 -.10 -.30 -.22Z'; cPath(g, b, cGrad(g, 0, -.28, 0, .4, '#d4ff8a', '#8ae03c', '#4a9e1c'), line, .036); softOval(g, 0, .30, .22, .085, 0, 'rgba(255,255,220,.45)');
  for (const k of [-1, 1]) { monEye(g, k * .135, -.075, .098, '#f0703a', line); cPath(g, `M${k * .05} -.185L${k * .23} -.215`, null, line, .044); } cPath(g, 'M-.25 .12Q0 .22 .25 .12', null, line, .04); cPath(g, 'M-.21 .145L-.165 .035L-.10 .165ZM.21 .145L.165 .035L.10 .165Z', '#ffffff', line, .024); cDot(g, 0, .055, .022, line); cPath(g, 'M-.34 -.04C-.33 -.11 -.30 -.15 -.26 -.18', null, 'rgba(255,255,255,.8)', .034);
}, 0, .02);
MNSP[2] = inCell(g => {                   // the fuzzy one
  const line = '#5a0c4c', fur = (r0, r1, n, t) => { let p = ''; for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n + t, r = i % 2 ? r1 : r0; p += (i ? 'L' : 'M') + (Math.cos(a) * r).toFixed(3) + ' ' + (.0 + Math.sin(a) * r).toFixed(3); } return p + 'Z'; };
  for (const k of [-1, 1]) { cPath(g, `M${k * .13} .32V.44H${k * .19}`, null, line, .10); cPath(g, `M${k * .13} .32V.44H${k * .18}`, null, '#ffd84a', .048); } cPath(g, 'M0 -.34C-.02 -.40 .04 -.43 .02 -.47', null, line, .05); cDot(g, .02, -.465, .042, '#ffd84a', line, .022);
  cPath(g, fur(.445, .345, 17, .1), cBall(g, 0, 0, .44, '#ffb4ec', '#f25ac8', '#b41c8c'), line, .034); cPath(g, 'M-.27 -.17L-.22 -.10M-.31 .03L-.24 .07M.27 -.17L.22 -.10M.31 .03L.24 .07M-.20 .24L-.15 .19M.20 .24L.15 .19M0 -.30V-.23', null, 'rgba(90,12,76,.55)', .024);
  monEye(g, -.10, -.06, .125, '#38a8f0', line); monEye(g, .125, -.045, .095, '#38a8f0', line); cPath(g, 'M-.10 .13Q.01 .21 .12 .13', null, line, .032); cPath(g, 'M.03 .165L.055 .215L.085 .155Z', '#ffffff', line, .016);
}, 0, .01);
MNSP[3] = inCell(g => {                   // the puddle
  const line = '#064a5c', b = 'M-.48 .36C-.50 .24 -.38 .25 -.35 .13C-.32 -.02 -.22 -.10 -.10 -.12C.0 -.14 .08 -.13 .17 -.08C.31 -.01 .32 .10 .36 .17C.40 .24 .50 .25 .48 .36C.46 .43 .30 .42 .16 .42H-.20C-.34 .42 -.46 .43 -.48 .36Z';
  for (const [x, y, X, Y, r] of [[-.17, .0, -.26, -.20, .10], [.01, -.06, .0, -.30, .115], [.18, .0, .27, -.17, .092]]) { cPath(g, `M${x} ${y}L${X} ${Y}`, null, line, .115); cPath(g, `M${x} ${y}L${X} ${Y}`, null, '#38d4e4', .056); } cPath(g, b, cGrad(g, 0, -.12, 0, .42, '#aaf8f8', '#38d4e4', '#1290ac'), line, .036); for (const [x, y, X, Y, r] of [[-.17, .0, -.26, -.20, .10], [.01, -.06, .0, -.30, .115], [.18, .0, .27, -.17, .092]]) { cPath(g, `M${x} ${y + .02}L${X * .8 + x * .2} ${Y * .8 + y * .2}`, null, '#4edcea', .052); monEye(g, X, Y, r, '#8a5cf0', line); }
  cPath(g, 'M-.19 .13Q0 .18 .19 .13C.17 .33 -.17 .33 -.19 .13Z', '#0c3a4c', line, .026); cPath(g, 'M-.10 .26Q0 .20 .10 .26Q0 .315 -.10 .26Z', '#ff7a9a'); cDot(g, -.32, .29, .034, 'rgba(255,255,255,.55)'); cDot(g, .34, .33, .024, 'rgba(255,255,255,.55)'); cPath(g, 'M-.27 .10C-.25 .02 -.20 -.03 -.14 -.05', null, 'rgba(255,255,255,.9)', .034);
}, 0, .03);
MNSP[4] = inCell(g => {                   // the one that flies
  const line = '#2a0c5c';
  for (const k of [-1, 1]) { cPath(g, `M${k * .13} -.02C${k * .22} -.26 ${k * .36} -.30 ${k * .49} -.27C${k * .46} -.17 ${k * .47} -.10 ${k * .49} -.01C${k * .42} -.05 ${k * .37} -.02 ${k * .34} .07C${k * .29} .03 ${k * .23} .06 ${k * .17} .13Z`, cGrad(g, 0, -.3, 0, .1, '#ffb0d8', '#f0609c'), line, .034); cPath(g, `M${k * .18} .02L${k * .45} -.24M${k * .19} .06L${k * .34} .03`, null, 'rgba(42,12,92,.45)', .02); cPath(g, `M${k * .11} -.20L${k * .17} -.37L${k * .22} -.12Z`, '#9a6af4', line, .032); cPath(g, `M${k * .085} .28L${k * .10} .38`, null, line, .062); cPath(g, `M${k * .06} .38H${k * .15}`, null, line, .044); }
  cPath(g, 'M0 -.25C.17 -.25 .25 -.12 .24 .04C.23 .20 .13 .31 0 .31C-.13 .31 -.23 .20 -.24 .04C-.25 -.12 -.17 -.25 0 -.25Z', cBall(g, 0, .02, .28, '#d8bcff', '#9a6af4', '#5c2ec0'), line, .036); softOval(g, 0, .17, .12, .10, 0, 'rgba(255,255,255,.35)');
  for (const k of [-1, 1]) monEye(g, k * .095, -.055, .085, '#ffb01c', line); cPath(g, 'M-.10 .09Q0 .15 .10 .09', null, line, .03); cPath(g, 'M-.065 .11L-.045 .165L-.015 .125ZM.065 .11L.045 .165L.015 .125Z', '#ffffff', line, .012);
}, 0, .0);
MNSP[5] = inCell(g => {                   // the one that is mostly mouth
  const line = '#5a3c02', b = 'M-.25 .42V-.18C-.25 -.36 -.13 -.44 0 -.44C.13 -.44 .25 -.36 .25 -.18V.42Q.25 .47 .19 .47H.10Q.06 .47 .05 .42H-.05Q-.06 .47 -.10 .47H-.19Q-.25 .47 -.25 .42Z';
  for (const [x, y] of [[-.15, -.40], [0, -.45], [.15, -.40]]) cPath(g, `M${x - .045} ${y + .04}L${x * 1.25} ${y - .055}L${x + .045} ${y + .04}Z`, '#ff8a2c', line, .026); for (const k of [-1, 1]) { cPath(g, `M${k * .24} .10L${k * .35} .22`, null, line, .10); cPath(g, `M${k * .24} .10L${k * .345} .215`, null, '#ffd21c', .046); }
  cPath(g, b, cGrad(g, -.25, 0, .25, 0, '#fff2a0', '#ffd21c', '#e0980c'), line, .036); for (const k of [-1, 1]) monEye(g, k * .105, -.265, .078, '#ee3444', line); const m = 'M-.20 -.13H.20V.16C.20 .28 .11 .33 0 .33C-.11 .33 -.20 .28 -.20 .16Z'; cPath(g, m, '#7a0c24', line, .032); g.save(); g.clip(new Path2D(m)); softOval(g, 0, .29, .13, .12, 0, '#ff7a9a'); let t = 'M-.24 -.14'; for (let i = 0; i < 5; i++) t += `L${(-.18 + i * .09).toFixed(3)} .0L${(-.135 + i * .09).toFixed(3)} -.10`; cPath(g, t + 'L.24 -.14Z', '#ffffff', line, .018); g.restore(); cPath(g, m, null, line, .032);
}, 0, .03);

/* ---------- Bowling Alley ---------- */
const BWLP = SYMBOLSETS.bowl.paint;
BWLP[0] = inCell(g => {                   // three pins, still standing
  const line = '#33405e', pin = (x, y, s, a) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); const p = 'M0 -.47C.09 -.47 .12 -.40 .11 -.32C.10 -.24 .065 -.20 .075 -.13C.09 -.03 .18 .06 .175 .22C.17 .36 .12 .45 .09 .47H-.09C-.12 .45 -.17 .36 -.175 .22C-.18 .06 -.09 -.03 -.075 -.13C-.065 -.20 -.10 -.24 -.11 -.32C-.12 -.40 -.09 -.47 0 -.47Z';
    cPath(g, p, cGrad(g, -.17, 0, .17, 0, '#ffffff', '#fbfcff', '#b9c8de'), line, .038); g.save(); g.clip(new Path2D(p)); cPath(g, 'M-.2 -.185Q0 -.155 .2 -.185M-.2 -.115Q0 -.085 .2 -.115', null, '#ee2c3c', .042); g.restore(); cPath(g, p, null, line, .038); cPath(g, 'M-.115 .28C-.13 .18 -.09 .07 -.05 .0', null, '#ffffff', .034); g.restore(); };
  pin(-.27, -.05, .84, -.10); pin(.27, -.05, .84, .10); pin(0, .01, 1, 0);
});
const bowlBall = g => {
  const line = '#0e1450'; cDot(g, 0, 0, .44, cBall(g, 0, 0, .45, '#8fd0ff', '#3a6cf0', '#1a1f8c'), line, .036); g.save(); g.beginPath(); g.arc(0, 0, .425, 0, 7); g.clip();
  cPath(g, 'M-.5 .10C-.25 -.12 -.05 .30 .18 .08S.45 .02 .55 -.12M-.45 .32C-.2 .14 .02 .46 .30 .28', null, '#ff6ad0', .075); cPath(g, 'M-.5 .07C-.25 -.15 -.05 .27 .18 .05S.45 -.01 .55 -.15', null, '#ffd0f4', .02); for (const [x, y, r] of [[-.26, -.10, .014], [.30, -.22, .016], [.05, .22, .014], [-.12, .36, .013], [.26, .20, .012], [-.34, .16, .013]]) cDot(g, x, y, r, '#ffffff'); g.restore();
  for (const [x, y, r] of [[.01, -.27, .058], [.15, -.21, .058], [.045, -.10, .066]]) { cDot(g, x, y, r, '#0a0e3a', '#8fb8ff', .016); } cPath(g, 'M-.33 -.10C-.30 -.22 -.23 -.30 -.13 -.345', null, '#ffffff', .055); cDot(g, 0, 0, .44, null, line, .036);
};
BWLP[1] = inCell(g => {                   // ball, with a galaxy in it, already on its way
  for (const [x, y, X, w, c] of [[-.16, -.16, -.46, .062, '#ff6ad0'], [-.24, .06, -.50, .062, '#8af4ff'], [-.18, .28, -.44, .062, '#ffe45a']]) { cPath(g, `M${x} ${y}H${X}`, null, '#0e1450', w + .045); cPath(g, `M${x} ${y}H${X}`, null, c, w); }
  g.translate(.13, .06); g.scale(.80, .80); bowlBall(g);
});
BWLP[2] = inCell(g => {                   // rented shoe, cut low
  const line = '#3a1408', s = 'M-.47 .19C-.49 .08 -.40 .03 -.29 .0C-.17 -.03 -.09 -.09 -.01 -.18L.13 -.135C.17 -.09 .24 -.09 .29 -.125L.40 -.20C.45 -.19 .46 -.12 .455 -.05C.45 .04 .47 .11 .465 .20Z';
  cPath(g, 'M.0 -.17C.03 -.25 .09 -.28 .16 -.26L.175 -.11L.04 -.08Z', '#fff4e0', line, .032);
  cPath(g, s, cGrad(g, 0, -.2, 0, .2, '#ffffff', '#fff4e0', '#e4cda8'), line, .036);
  g.save(); g.clip(new Path2D(s)); cPath(g, 'M-.6 -.1H-.29C-.20 .02 -.21 .12 -.22 .3H-.6Z', '#2a6ae0', line, .026); cPath(g, 'M.20 -.3C.17 -.08 .25 .06 .24 .3H.6V-.3Z', '#ee3444', line, .026); g.restore(); cPath(g, s, null, line, .036);
  for (const [x, y] of [[-.065, -.105], [.0, -.04], [.06, .03]].map(([x, y], i) => [[-.005, -.115], [-.075, -.055], [-.15, -.01]][i])) { cPath(g, `M${x - .02} ${y - .035}L${x + .095} ${y + .055}`, null, line, .056); cPath(g, `M${x - .02} ${y - .035}L${x + .095} ${y + .055}`, null, '#ffffff', .030); }
  cPath(g, 'M-.485 .185H.475V.255Q.475 .30 .43 .30H-.44Q-.485 .30 -.485 .255Z', '#f0c890', line, .034); cPath(g, 'M.20 .29H.46', null, '#3a1408', .03); cPath(g, 'M.33 -.02L.365 -.045V.11', null, '#ffffff', .036); cPath(g, 'M-.42 .11C-.40 .07 -.36 .05 -.31 .045', null, 'rgba(255,255,255,.85)', .028);
}, 0, -0.015);
BWLP[3] = inCell(g => {                   // nachos
  const line = '#6a3402', chip = (x, y, a, s) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); cPath(g, 'M0 -.20Q.04 -.20 .06 -.16L.20 .12Q.20 .17 .15 .17H-.15Q-.20 .17 -.20 .12L-.06 -.16Q-.04 -.20 0 -.20Z', cGrad(g, 0, -.2, 0, .17, '#ffe48a', '#f8b838', '#d88a18'), line, .032); cDot(g, -.03, .06, .012, '#b06a10'); cDot(g, .07, .10, .012, '#b06a10'); g.restore(); };
  chip(-.26, -.10, -.5, 1); chip(.27, -.10, .55, 1); chip(-.10, -.25, -.12, 1); chip(.13, -.24, .3, 1); chip(.0, -.06, .08, 1.05); chip(-.28, .06, -.9, .8); chip(.28, .06, .9, .8);
  cPath(g, 'M-.31 -.06C-.26 -.16 -.16 -.10 -.12 -.19C-.06 -.28 .04 -.20 .08 -.15C.15 -.19 .27 -.16 .31 -.04C.33 .04 .27 .05 .265 .09C.25 .14 .20 .13 .195 .07C.13 .05 .10 .08 .09 .14C.07 .20 .02 .19 .01 .12C-.06 .06 -.12 .06 -.135 .10C-.16 .16 -.21 .14 -.215 .07C-.27 .06 -.34 .02 -.31 -.06Z', cGrad(g, 0, -.2, 0, .18, '#ffd84a', '#ff9a1c'), '#7a3a02', .028); for (const [x, y] of [[-.16, -.06], [.02, -.10], [.19, -.06]]) { cDot(g, x, y, .038, '#4cc42c', '#144a10', .02); cDot(g, x, y, .013, '#f0ffd0'); }
  cPath(g, 'M-.46 .13H.46L.36 .42Q.35 .45 .31 .45H-.31Q-.35 .45 -.36 .42Z', '#ffffff', '#4c0610', .036); g.save(); g.clip(new Path2D('M-.46 .13H.46L.36 .42Q.35 .45 .31 .45H-.31Q-.35 .45 -.36 .42Z')); for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) if ((i + j) % 2) cPath(g, `M${-.46 + i * .105} ${.13 + j * .085}h.105v.085h-.105Z`, '#ee3444'); g.restore(); cPath(g, 'M-.46 .13H.46L.36 .42Q.35 .45 .31 .45H-.31Q-.35 .45 -.36 .42Z', null, '#4c0610', .036);
}, 0, 0);
BWLP[4] = inCell(g => {                   // can of root beer
  const line = '#2c1004', b = 'M-.24 -.33L-.20 -.40H.20L.24 -.33V.34L.20 .42H-.20L-.24 .34Z';
  g.rotate(.12); cPath(g, 'M-.19 .40H.19V.455H-.19Z', '#a9b8ca', line, .03); cPath(g, b, cGrad(g, -.24, 0, .24, 0, '#c8783c', '#8a4414', '#4c2008'), line, .036);
  g.save(); g.clip(new Path2D(b)); cPath(g, 'M-.3 -.17L.3 -.25V.17L-.3 .25Z', '#ffeccb', '#ffc62e', .03); g.restore();
  // a frosty mug on the label, since there is no room for words
  cPath(g, 'M.07 -.05H.13Q.165 -.05 .165 -.01V.06Q.165 .10 .13 .10H.07', null, line, .036); cPath(g, 'M-.105 -.09H.085V.15H-.105Z', '#a8581c', line, .024); for (const [x, y, r] of [[-.095, -.085, .045], [-.01, -.11, .055], [.075, -.085, .045]]) cDot(g, x, y, r, '#ffffff', line, .018); cPath(g, 'M-.09 -.07H.07V-.03H-.09Z', '#ffffff');
  cPath(g, b, null, line, .036); g.beginPath(); g.ellipse(0, -.405, .20, .052, 0, 0, 7); g.fillStyle = cGrad(g, -.2, 0, .2, 0, '#ffffff', '#c3d0e0', '#8496ae'); g.fill(); g.strokeStyle = line; g.lineWidth = .03; g.stroke(); g.beginPath(); g.ellipse(.03, -.41, .062, .020, 0, 0, 7); g.fillStyle = '#46546e'; g.fill();
  cPath(g, 'M-.175 -.27V-.24M-.175 .26V.32', null, 'rgba(255,255,255,.85)', .034); cPath(g, 'M-.18 -.12V.17', null, 'rgba(255,255,255,.95)', .03);
}, 0, 0);
BWLP[5] = inCell(g => {                   // team shirt, tossed over a chair
  g.rotate(.26); g.scale(.95, .95); const line = '#063c44', b = 'M-.14 -.40L-.27 -.34L-.49 -.10L-.34 .08L-.27 .02V.43H.27V.02L.34 .08L.49 -.10L.27 -.34L.14 -.40L0 -.25Z'; cPath(g, b, cGrad(g, 0, -.4, 0, .43, '#6af0e4', '#1cb8b4', '#0c7a80'), line, .036); g.save(); g.clip(new Path2D(b)); cPath(g, 'M-.18 -.5V.5H-.02V-.5ZM.18 -.5V.5H.5V-.5Z', 'rgba(0,0,0,0)'); cPath(g, 'M-.6 -.14L-.38 .12M.6 -.14L.38 .12', null, '#ff8a2c', .13); cPath(g, 'M.12 -.5V.5', null, 'rgba(0,0,0,0)', .01); cPath(g, 'M-.21 -.5V.5M.21 -.5V.5', null, '#fff4dc', .075); g.restore(); cPath(g, b, null, line, .036);
  cPath(g, 'M0 -.24V.42', null, line, .028); for (const y of [-.10, .06, .22, .36]) cDot(g, .035, y, .018, '#fff4dc'); cPath(g, 'M-.15 -.41L0 -.24L-.10 -.10L-.25 -.31ZM.15 -.41L0 -.24L.10 -.10L.25 -.31Z', '#ff8a2c', line, .032); g.save(); g.translate(-.115, .10); g.scale(.22, .22); cPath(g, 'M0 -.47C.12 -.47 .14 -.36 .11 -.28C.08 -.20 .20 -.02 .19 .20C.18 .36 .12 .47 .09 .47H-.09C-.12 .47 -.18 .36 -.19 .20C-.20 -.02 -.08 -.20 -.11 -.28C-.14 -.36 -.12 -.47 0 -.47Z', '#ffffff', line, .09); g.restore(); cPath(g, 'M.07 .02H.16', null, '#ffd84a', .03);
}, 0, 0);

/* ---------- Robots ---------- */
const RBTP = SYMBOLSETS.robot.paint;
const boltEye = (g, x, y, r, c) => { cDot(g, x, y, r, '#0c1420', '#0c1420', .02); cDot(g, x, y, r * .78, c); cDot(g, x - r * .22, y - r * .25, r * .22, '#ffffff'); };
RBTP[0] = inCell(g => {                   // Boxy
  const line = '#4c0c10', c = (a, b) => cGrad(g, 0, a, 0, b, '#ff9a80', '#f04a34', '#a81c14');
  cPath(g, 'M0 -.36V-.43', null, line, .05); cDot(g, 0, -.455, .042, '#ffe45a', line, .024); for (const k of [-1, 1]) { cPath(g, `M${k * .26} .14C${k * .36} .13 ${k * .365} .18 ${k * .365} .22`, null, line, .10); cPath(g, `M${k * .26} .14C${k * .36} .13 ${k * .365} .18 ${k * .365} .22`, null, '#c3d2e4', .05); g.beginPath(); g.arc(k * .365, .285, .058, -Math.PI * .28, Math.PI * 1.28); g.strokeStyle = line; g.lineWidth = .075; g.stroke(); g.beginPath(); g.arc(k * .365, .285, .058, -Math.PI * .28, Math.PI * 1.28); g.strokeStyle = '#ffd84a'; g.lineWidth = .036; g.stroke(); cPath(g, `M${k * .13} .38V.45`, null, line, .13); cPath(g, `M${k * .06} .47H${k * .22}`, null, line, .07); cPath(g, `M${k * .32} -.20H${k * .40}`, null, line, .13); cPath(g, `M${k * .33} -.20H${k * .395}`, null, '#ffd84a', .07); }
  cPath(g, 'M-.10 .01H.10V.09H-.10Z', '#8a97ac', line, .03); cPath(g, 'M-.24 .06H.24V.40H-.24Z', c(.06, .4), line, .036); cPath(g, 'M-.16 .12H.16V.27H-.16Z', '#123a2c', line, .024); cPath(g, 'M-.13 .20H-.06L-.03 .15L.02 .245L.05 .20H.13', null, '#6affb0', .024); cDot(g, -.10, .335, .024, '#6affea', line, .012); cDot(g, 0, .335, .024, '#ffe45a', line, .012); cDot(g, .10, .335, .024, '#8aff6a', line, .012);
  cPath(g, 'M-.29 -.36H.29Q.33 -.36 .33 -.32V-.02Q.33 .02 .29 .02H-.29Q-.33 .02 -.33 -.02V-.32Q-.33 -.36 -.29 -.36Z', c(-.36, .02), line, .036); boltEye(g, -.14, -.22, .083, '#6affea'); boltEye(g, .14, -.22, .083, '#6affea'); cPath(g, 'M-.18 -.10H.18V-.035H-.18Z', '#fff4dc', line, .022); cPath(g, 'M-.09 -.10V-.035M0 -.10V-.035M.09 -.10V-.035', null, line, .018);
}, 0, .0);
RBTP[1] = inCell(g => {                   // Wheelie, arms up
  const line = '#06304c';
  for (const k of [-1, 1]) { cPath(g, `M${k * .20} -.0C${k * .36} .02 ${k * .40} -.10 ${k * .38} -.22`, null, line, .10); cPath(g, `M${k * .20} -.0C${k * .36} .02 ${k * .40} -.10 ${k * .38} -.22`, null, '#c3d2e4', .05); cPath(g, `M${k * .38} -.24L${k * .32} -.34M${k * .38} -.24L${k * .46} -.33`, null, line, .075); cPath(g, `M${k * .38} -.24L${k * .32} -.34M${k * .38} -.24L${k * .46} -.33`, null, '#ff9a2c', .036); }
  cPath(g, 'M-.11 .14L-.09 .30M.11 .14L.09 .30', null, line, .08); cPath(g, 'M-.11 .14L-.09 .30M.11 .14L.09 .30', null, '#8a97ac', .036); cDot(g, 0, .32, .15, '#46546e', '#0c1420', .036); cDot(g, 0, .32, .08, '#ff9a2c', '#0c1420', .024); cPath(g, 'M-.055 .32H.055M0 .265V.375', null, '#0c1420', .022);
  cPath(g, 'M-.23 -.10H.23L.17 .17H-.17Z', cGrad(g, 0, -.1, 0, .17, '#8ae0ff', '#2a9ae8', '#125a9c'), line, .036); cDot(g, 0, .035, .055, '#ffe45a', line, .022); cPath(g, 'M-.27 -.10V-.20C-.27 -.36 -.14 -.43 0 -.43C.14 -.43 .27 -.36 .27 -.20V-.10Z', cGrad(g, 0, -.43, 0, -.1, '#e4f8ff', '#8ad4ff', '#4a9ad8'), line, .036);
  cPath(g, 'M-.19 -.29Q0 -.33 .19 -.29V-.17Q0 -.14 -.19 -.17Z', '#0c1c34', line, .024); cPath(g, 'M-.12 -.205Q-.08 -.27 -.04 -.205M.04 -.205Q.08 -.27 .12 -.205', null, '#6affea', .032); cPath(g, 'M-.18 -.36C-.14 -.39 -.09 -.40 -.04 -.405', null, '#ffffff', .028);
}, 0, .0);
RBTP[2] = inCell(g => {                   // Bolt, a good dog
  const line = '#2c3a10', c = cGrad(g, 0, -.3, 0, .3, '#e8f8a0', '#a4cc34', '#64881a');
  cPath(g, 'M-.36 .02L-.44 -.12L-.38 -.20L-.46 -.32', null, line, .07); cPath(g, 'M-.36 .02L-.44 -.12L-.38 -.20L-.46 -.32', null, '#c3d2e4', .034); cDot(g, -.46, -.34, .035, '#ff5a4a', line, .02);
  for (const x of [-.29, -.17, .08, .20]) { cPath(g, `M${x} .16V.40H${x + .05}`, null, line, .105); cPath(g, `M${x} .16V.39`, null, '#8a97ac', .05); cPath(g, `M${x} .40H${x + .05}`, null, '#ff9a2c', .05); }
  cPath(g, 'M-.38 -.03H.24Q.28 -.03 .28 .01V.19Q.28 .23 .24 .23H-.38Q-.42 .23 -.42 .19V.01Q-.42 -.03 -.38 -.03Z', c, line, .036); cPath(g, 'M-.26 .03L-.32 .12H-.25L-.29 .19', null, '#fff8c0', .034); for (const [x, y] of [[-.12, .03], [-.12, .17], [.02, .03], [.02, .17]]) cDot(g, x, y, .015, line); cPath(g, 'M.12 -.02V-.10H.24V-.02Z', '#8a97ac', line, .028); cPath(g, 'M.06 .0H.28', null, '#ee3444', .05);
  cPath(g, 'M.07 -.29L.0 -.47L.17 -.33Z', '#ff9a2c', line, .032); cPath(g, 'M.05 -.32H.31Q.35 -.32 .35 -.28V-.22H.46Q.49 -.22 .49 -.19V-.10Q.49 -.06 .45 -.06H.09Q.05 -.06 .05 -.10Z', c, line, .036); boltEye(g, .22, -.21, .062, '#6affea'); cDot(g, .475, -.175, .034, '#0c1420'); cPath(g, 'M.32 -.105H.46', null, line, .024); cPath(g, 'M.38 -.09V-.03Q.41 .01 .44 -.03V-.09Z', '#ff7a9a', line, .02);
}, -.01, .0);
RBTP[3] = inCell(g => {                   // Crawler, four fat legs and a dome
  const line = '#3a0c54';
  for (const k of [-1, 1]) for (const d of [`M${k * .24} .14C${k * .42} .10 ${k * .45} .22 ${k * .42} .40`, `M${k * .11} .20C${k * .17} .28 ${k * .17} .34 ${k * .15} .42`]) { cPath(g, d, null, line, .125); cPath(g, d, null, '#c3d2e4', .068); }
  cPath(g, 'M-.27 .04C-.27 -.24 -.14 -.33 0 -.33C.14 -.33 .27 -.24 .27 .04Z', 'rgba(200,244,255,.92)', line, .036); cDot(g, 0, -.09, .13, cBall(g, 0, -.09, .13, '#ffd0f8', '#e85ad8', '#9a1c98'), line, .026); cPath(g, 'M-.075 -.10Q-.04 -.155 0 -.10T.075 -.10', null, line, .018); cPath(g, 'M-.05 -.04H.05', null, line, .018);
  cPath(g, 'M-.18 -.18C-.15 -.25 -.10 -.28 -.05 -.29', null, '#ffffff', .036); cPath(g, 'M-.31 .02H.31Q.35 .02 .33 .08C.27 .20 .13 .24 0 .24C-.13 .24 -.27 .20 -.33 .08Q-.35 .02 -.31 .02Z', cGrad(g, 0, .02, 0, .24, '#c88aff', '#8a3ce0', '#5418a0'), line, .036); for (const [x, c] of [[-.2, '#ff5a4a'], [-.07, '#ffe45a'], [.07, '#8aff6a'], [.2, '#6affea']]) cDot(g, x, .11, .030, c, line, .014); cPath(g, 'M0 -.34L-.05 -.45M0 -.34L.05 -.45', null, line, .036); cDot(g, -.05, -.455, .025, '#ff5a4a', line, .014); cDot(g, .05, -.455, .025, '#ff5a4a', line, .014);
}, 0, .015);
RBTP[4] = inCell(g => {                   // Orbit: all face, no limbs
  const line = '#5a3202';
  for (const k of [-1, 1]) { cPath(g, `M${k * .36} -.115H${k * .44}Q${k * .48} -.115 ${k * .48} -.07V.09Q${k * .48} .135 ${k * .44} .135H${k * .36}Z`, cGrad(g, 0, -.11, 0, .13, '#dfe8f4', '#7e8ea8'), line, .034); cPath(g, `M${k * .425} -.05V.07`, null, line, .022); }
  cDot(g, 0, .01, .40, cBall(g, 0, .01, .41, '#fff6b0', '#ffc62e', '#d07e06'), line, .038); cPath(g, 'M-.355 .19Q0 .315 .355 .19', null, 'rgba(90,50,2,.6)', .024); cPath(g, 'M-.10 -.385Q0 -.33 .10 -.385', null, 'rgba(90,50,2,.6)', .024);
  cDot(g, 0, -.045, .235, '#33415c', line, .030); cDot(g, 0, -.045, .185, cBall(g, 0, -.045, .19, '#e8ffff', '#4adcf4', '#0f78b8'), '#0c1c34', .024); cDot(g, 0, -.045, .082, '#0c1c34'); cDot(g, -.055, -.105, .046, '#ffffff'); cDot(g, .05, .01, .020, '#ffffff');
  for (const x of [-.10, 0, .10]) cPath(g, `M${x - .028} .285H${x + .028}`, null, line, .032); cPath(g, 'M-.29 -.15C-.25 -.23 -.20 -.28 -.13 -.31', null, 'rgba(255,255,255,.95)', .036);
}, 0, -0.01);
RBTP[5] = inCell(g => {                   // ray gun, set to tickle
  g.rotate(-.16); const line = '#0c3a34';
  cPath(g, 'M-.18 .08L-.27 .40Q-.27 .45 -.22 .45H-.10Q-.05 .45 -.045 .41L.02 .10Z', cGrad(g, -.2, 0, 0, .4, '#ff9a80', '#c42c24'), '#4c0c10', .036); cPath(g, 'M-.16 .20L-.05 .22M-.185 .28L-.07 .30M-.205 .36L-.09 .375', null, '#4c0c10', .024); cPath(g, 'M.02 .11C.14 .11 .15 .23 .02 .24', null, line, .036);
  cPath(g, 'M.14 -.10H.33V.06H.14Z', '#c3d2e4', line, .032); for (const [x, r] of [[.17, .16], [.25, .125], [.325, .09]]) { g.beginPath(); g.ellipse(x, -.02, .028, r, 0, 0, 7); g.fillStyle = '#ffd84a'; g.fill(); g.strokeStyle = '#5a3a02'; g.lineWidth = .026; g.stroke(); } cDot(g, .385, -.02, .046, '#8aff6a', line, .026);
  cPath(g, 'M-.42 -.02C-.42 -.20 -.26 -.26 -.10 -.24C.04 -.23 .13 -.17 .14 -.10V.06C.10 .15 -.02 .16 -.12 .15C-.30 .16 -.42 .12 -.42 -.02Z', cGrad(g, 0, -.25, 0, .15, '#9affe0', '#28c8a4', '#0c7a68'), line, .036); cPath(g, 'M-.30 -.22L-.38 -.36L-.12 -.24Z', '#ff9a2c', '#5a2c02', .03); cDot(g, -.17, -.045, .085, '#eaffff', line, .028); cPath(g, 'M-.21 -.02L-.17 -.10L-.15 -.03L-.12 -.08', null, '#ee3444', .02);
  cPath(g, 'M.45 -.02H.50M.44 -.09L.49 -.14M.44 .05L.49 .10', null, '#0c4a14', .055); cPath(g, 'M.45 -.02H.50M.44 -.09L.49 -.14M.44 .05L.49 .10', null, '#b8ff6a', .03); cPath(g, 'M-.34 -.09C-.30 -.15 -.24 -.18 -.17 -.18', null, 'rgba(255,255,255,.85)', .03);
}, 0, .0);

/* ---------- Bath Time ---------- */
const BTHP = SYMBOLSETS.bath.paint;
const suds = (g, L, line) => { for (const p of [0, 1]) for (const [x, y, r] of L) cDot(g, x, y, r + (p ? 0 : .02), p ? cBall(g, x, y, r, '#ffffff', '#eefaff', '#b4def4') : line); for (const [x, y, r] of L) cDot(g, x - r * .3, y - r * .35, r * .2, '#ffffff'); };
BTHP[0] = inCell(g => {                   // rubber duck
  const line = '#6a3a02', c = cGrad(g, 0, -.4, 0, .35, '#fff48a', '#ffd21c', '#f0a008');
  cPath(g, 'M-.47 -.04C-.42 .02 -.32 .04 -.22 .0C-.08 -.05 .02 .02 .10 .03C.30 .0 .42 .12 .37 .25C.32 .38 .10 .40 -.08 .39C-.34 .38 -.50 .20 -.47 -.04Z', c, line, .036); cDot(g, .14, -.17, .225, cBall(g, .14, -.17, .23, '#fff8a8', '#ffd21c', '#f4a808'), line, .036); cPath(g, 'M.0 .02C.08 .07 .20 .07 .29 .0', null, '#ffd21c', .06);
  cPath(g, 'M.31 -.20C.40 -.22 .48 -.18 .50 -.13C.46 -.06 .38 -.04 .31 -.06Z', '#ff8a1c', '#6a2402', .032); cPath(g, 'M.33 -.125H.47', null, '#6a2402', .02); cDot(g, .19, -.225, .045, '#1c1408'); cDot(g, .175, -.24, .016, '#ffffff'); cPath(g, 'M-.28 .13C-.18 .06 .0 .08 .06 .16C.0 .28 -.20 .29 -.28 .13Z', '#ffe45a', line, .028); cPath(g, 'M-.15 .19C-.10 .20 -.04 .19 .0 .165', null, line, .02); cPath(g, 'M.0 -.28C.03 -.33 .07 -.355 .12 -.365', null, '#ffffff', .036);
}, 0, 0.02);
BTHP[1] = inCell(g => {                   // clawfoot tub, overflowing
  const line = '#33435c';
  for (const k of [-1, 1]) { cPath(g, `M${k * .24} .28C${k * .24} .38 ${k * .32} .36 ${k * .32} .44H${k * .20}C${k * .18} .38 ${k * .16} .34 ${k * .15} .28Z`, '#ffd23a', '#5a3a02', .03); } cPath(g, 'M.36 -.12V-.33Q.36 -.39 .30 -.39T.24 -.33V-.29', null, '#5a3a02', .085); cPath(g, 'M.36 -.12V-.33Q.36 -.39 .30 -.39T.24 -.33V-.29', null, '#ffd23a', .042);
  suds(g, [[-.33, -.14, .085], [-.21, -.21, .105], [-.06, -.18, .09], [.05, -.25, .105], [.17, -.16, .095], [.27, -.12, .06], [-.13, -.30, .075]], '#2a6a9c'); const b = 'M-.42 -.09H.42C.42 .16 .32 .32 .16 .32H-.16C-.32 .32 -.42 .16 -.42 -.09Z'; cPath(g, b, cGrad(g, 0, -.1, 0, .32, '#ffffff', '#f4f8ff', '#b4c6e0'), line, .036); cPath(g, 'M-.43 -.09H.43', null, line, .115); cPath(g, 'M-.43 -.095H.43', null, '#ffffff', .062);
  cPath(g, 'M-.33 .03C-.32 .12 -.28 .20 -.22 .24', null, '#ffffff', .036); cPath(g, 'M.31 .04C.29 .13 .25 .20 .19 .24', null, 'rgba(90,120,170,.35)', .034); suds(g, [[-.38, -.03, .058], [-.31, .035, .045], [.40, .0, .05]], '#2a6a9c');
}, 0, .0);
BTHP[2] = inCell(g => {                   // soap
  g.rotate(-.13); const line = '#6a1450', b = 'M-.31 -.10H.31C.42 -.10 .46 -.02 .46 .09C.46 .22 .42 .32 .31 .32H-.31C-.42 .32 -.46 .22 -.46 .09C-.46 -.02 -.42 -.10 -.31 -.10Z'; cPath(g, b, cGrad(g, 0, -.1, 0, .32, '#ffd8f0', '#ff94cc', '#dc5aa0'), line, .036); cPath(g, 'M-.29 -.07H.29C.38 -.07 .41 -.02 .41 .055C.41 .13 .38 .18 .29 .18H-.29C-.38 .18 -.41 .13 -.41 .055C-.41 -.02 -.38 -.07 -.29 -.07Z', '#ffc4e6', 'rgba(106,20,80,.5)', .02);
  g.beginPath(); g.ellipse(0, .055, .20, .075, 0, 0, 7); g.fillStyle = '#ff94cc'; g.fill(); g.strokeStyle = 'rgba(106,20,80,.6)'; g.lineWidth = .02; g.stroke(); cPath(g, 'M-.10 .055Q-.05 .0 .0 .055T.10 .055', null, '#ffffff', .032); cPath(g, 'M-.35 .02C-.34 -.02 -.31 -.035 -.27 -.035', null, '#ffffff', .032);
  suds(g, [[.28, -.13, .10], [.14, -.18, .075], [.38, -.05, .06], [-.36, .27, .075], [-.24, .31, .06], [-.43, .19, .045]], '#2a6a9c'); for (const [x, y, r] of [[-.16, -.30, .085], [.05, -.38, .06], [.26, -.36, .045], [-.33, -.24, .038]]) { cDot(g, x, y, r, 'rgba(190,240,255,.55)', '#2a6a9c', .03); cDot(g, x, y, r, null, '#d8f6ff', .014); cDot(g, x - r * .3, y - r * .35, r * .22, '#ffffff'); }
}, 0, .02);
BTHP[3] = inCell(g => {                   // shower head, on full
  const line = '#33435c'; cPath(g, 'M-.48 -.26H-.26C-.12 -.26 -.06 -.24 .02 -.15', null, line, .13); cPath(g, 'M-.48 -.26H-.26C-.12 -.26 -.06 -.24 .02 -.15', null, '#d4e2f2', .066); cPath(g, 'M-.50 -.38H-.42V-.14H-.50Z', '#ffd23a', '#5a3a02', .03);
  g.save(); g.translate(.10, -.08); g.rotate(-.62); cPath(g, 'M-.07 -.15H.07L.10 -.06H-.10Z', '#ffd23a', '#5a3a02', .03); cPath(g, 'M-.10 -.07C-.24 -.05 -.29 .02 -.30 .09H.30C.29 .02 .24 -.05 .10 -.07Z', cGrad(g, -.3, 0, .3, 0, '#ffffff', '#c3d6ec', '#8aa4c8'), line, .036); cPath(g, 'M-.32 .10H.32', null, line, .10); cPath(g, 'M-.32 .10H.32', null, '#eaf2fc', .046);
  for (const [x, y, l] of [[-.24, .19, .13], [-.08, .19, .20], [.08, .19, .20], [.24, .19, .13]]) { cPath(g, `M${x} ${y}V${y + l}`, null, '#0c5a94', .066); cPath(g, `M${x} ${y}V${y + l}`, null, '#5ad0ff', .038); } for (const [x, y] of [[-.16, .39], [.0, .47], [.16, .39]]) { cPath(g, `M${x} ${y - .05}C${x + .045} ${y + .01} ${x + .04} ${y + .055} ${x} ${y + .055}C${x - .04} ${y + .055} ${x - .045} ${y + .01} ${x} ${y - .05}Z`, '#8ae4ff', '#0c5a94', .024); } g.restore(); cPath(g, 'M-.42 -.285H-.27C-.17 -.285 -.11 -.27 -.06 -.235', null, '#ffffff', .02);
}, .0, .04);
BTHP[4] = inCell(g => {                   // bath bomb
  const line = '#3a1a7c'; g.scale(1.14, 1.14);
  cDot(g, 0, 0, .315, '#ffffff'); g.save(); g.beginPath(); g.arc(0, 0, .315, 0, 7); g.clip(); cPath(g, 'M-.4 -.4H.4V-.12C.2 -.22 .1 .0 -.1 -.08S-.3 -.05 -.4 -.02Z', '#ff94cc'); cPath(g, 'M-.4 -.02C-.3 -.05 -.2 -.0 -.1 -.08S.2 -.22 .4 -.12V.12C.2 .02 .1 .22 -.1 .12S-.3 .13 -.4 .16Z', '#8adcff'); cPath(g, 'M-.4 .16C-.3 .13 -.2 .2 -.1 .12S.2 .02 .4 .12V.4H-.4Z', '#b48af8'); for (const [x, y, c] of [[-.12, -.20, '#fff'], [.10, -.22, '#ffe45a'], [-.20, .02, '#fff'], [.18, .0, '#ff5aa8'], [.02, .02, '#fff'], [-.10, .23, '#ffe45a'], [.14, .20, '#fff'], [.02, .14, '#ff94cc'], [-.02, -.12, '#8a5cf0']]) cPath(g, `M${x} ${y}l.022 .014`, null, c, .032); g.restore();
  cDot(g, 0, 0, .315, null, line, .036); cPath(g, 'M-.23 -.10C-.20 -.18 -.15 -.23 -.08 -.255', null, '#ffffff', .046);
});
BTHP[5] = inCell(g => {                   // razor
  const line = '#0a3e44'; g.rotate(.62);
  const h = 'M-.055 -.20C-.075 -.08 -.045 .02 -.065 .14C-.085 .26 -.075 .40 -.045 .45Q0 .49 .045 .45C.075 .40 .085 .26 .065 .14C.045 .02 .075 -.08 .055 -.20Z';
  cPath(g, 'M-.05 -.30H.05V-.16H-.05Z', '#dfe8f2', line, .032); cPath(g, h, cGrad(g, -.08, 0, .08, 0, '#a8fff0', '#1fc4b4', '#0c7a78'), line, .036); for (const y of [.18, .24, .30, .36]) cPath(g, `M-.035 ${y}H.035`, null, 'rgba(10,62,68,.65)', .022); cPath(g, 'M-.03 -.14C-.04 -.05 -.02 .02 -.035 .11', null, 'rgba(255,255,255,.9)', .024);
  cPath(g, 'M-.27 -.46H.27Q.31 -.46 .31 -.42V-.30Q.31 -.255 .265 -.255H-.265Q-.31 -.255 -.31 -.30V-.42Q-.31 -.46 -.27 -.46Z', cGrad(g, 0, -.46, 0, -.25, '#8ff4e6', '#17a89c'), line, .036);
  cPath(g, 'M-.25 -.405H.25V-.345H-.25Z', '#f4f8fd', '#4a5c74', .018); cPath(g, 'M-.25 -.335H.25V-.29H-.25Z', '#c3cfde', '#4a5c74', .018); cPath(g, 'M-.22 -.385H.10', null, '#ffffff', .02); cPath(g, 'M-.25 -.43H.25', null, '#ff8fd0', .03);
}, 0, 0);

/* ---------- Detective ---------- */
const NOIP = SYMBOLSETS.noir.paint;
NOIP[0] = inCell(g => {                   // magnifying glass, on a print
  const line = '#4a2c02'; cPath(g, 'M.15 .15L.40 .40', null, '#2a1004', .175); cPath(g, 'M.17 .17L.40 .40', null, '#a8562c', .105); cPath(g, 'M.19 .16L.38 .35', null, '#e8a070', .022); cPath(g, 'M.13 .13L.19 .19', null, line, .15); cPath(g, 'M.13 .13L.19 .19', null, '#ffd23a', .085);
  cDot(g, -.12, -.12, .30, cBall(g, -.12, -.12, .32, '#ffffff', '#d8f0ff', '#90c8ec'), line, .115); cDot(g, -.12, -.12, .30, null, '#ffd23a', .062); g.lineCap = 'round'; for (const [r, a, b] of [[.045, 0, 6.3], [.095, -2.8, .7], [.095, 1.4, 2.6], [.145, -2.5, .2], [.145, .7, 2.9], [.195, -2.2, -.5], [.195, .3, 1.5], [.195, 2.0, 3.0]]) { g.beginPath(); g.ellipse(-.12, -.11, r * .82, r, 0, a, b); g.strokeStyle = '#2a4a8a'; g.lineWidth = .024; g.stroke(); } cPath(g, 'M-.335 -.17C-.31 -.26 -.25 -.32 -.17 -.345', null, '#ffffff', .046);
}, .0, .0);
NOIP[1] = inCell(g => {                   // fedora
  const line = '#22160c'; cPath(g, 'M-.49 .14C-.36 .02 .36 .02 .49 .12C.50 .24 .30 .33 .0 .33C-.30 .33 -.51 .26 -.49 .14Z', cGrad(g, 0, .02, 0, .33, '#c89a68', '#9a6c40', '#64422a'), line, .036); const c = 'M-.29 .13C-.29 -.06 -.27 -.24 -.17 -.30C-.10 -.34 -.05 -.27 .02 -.27C.09 -.27 .13 -.34 .20 -.29C.28 -.22 .30 -.04 .30 .13C.16 .20 -.16 .20 -.29 .13Z'; cPath(g, c, cGrad(g, -.3, -.2, .3, .1, '#e0b888', '#b4845a', '#7c5436'), line, .036); cPath(g, 'M-.10 -.28C-.05 -.16 .07 -.16 .13 -.28', null, 'rgba(34,22,12,.55)', .03);
  g.save(); g.clip(new Path2D(c)); cPath(g, 'M-.4 .0C-.16 .08 .16 .08 .4 .0V.13C.16 .21 -.16 .21 -.4 .13Z', '#d8283c', line, .026); g.restore(); cPath(g, c, null, line, .036); cPath(g, 'M.19 .06L.28 -.20C.34 -.14 .33 -.02 .25 .08Z', '#4ab8e8', '#0c3a5c', .026); cPath(g, 'M.225 .04L.285 -.13', null, '#0c3a5c', .016); cPath(g, 'M-.22 -.06C-.215 -.14 -.19 -.20 -.15 -.23', null, 'rgba(255,255,255,.75)', .034); cPath(g, 'M-.42 .17C-.36 .14 -.30 .125 -.25 .12', null, 'rgba(255,255,255,.6)', .026);
}, 0, .01);
NOIP[2] = inCell(g => {                   // typewriter
  const line = '#0c2c2c'; cPath(g, 'M-.22 -.46H.22V-.10H-.22Z', '#fffaf0', '#5a4a30', .032); cPath(g, 'M-.15 -.38H.10M-.15 -.31H.15M-.15 -.24H.03', null, '#5a4a30', .024); cPath(g, 'M-.42 -.18H.42', null, '#0c1420', .155); cPath(g, 'M-.42 -.18H.42', null, '#5a6a84', .09); cPath(g, 'M-.36 -.20H.30', null, '#a8bcd8', .02); for (const k of [-1, 1]) cDot(g, k * .445, -.18, .055, '#ffd23a', '#5a3a02', .028); cPath(g, 'M-.40 -.26L-.47 -.36', null, '#0c1420', .04);
  const b = 'M-.33 -.12H.33L.36 .06L.46 .36Q.47 .43 .41 .43H-.41Q-.47 .43 -.46 .36L-.36 .06Z'; cPath(g, b, cGrad(g, 0, -.1, 0, .43, '#7ae0cc', '#2a9c8c', '#0e5c58'), line, .036); cPath(g, 'M-.22 -.06H.22V.03H-.22Z', '#0c1c20', line, .022); cPath(g, 'M-.13 .02L-.06 -.04M0 .02V-.045M.13 .02L.06 -.04', null, '#c3d2e4', .018);
  for (const [y, n, w] of [[.13, 6, .115], [.225, 7, .11], [.32, 6, .125]]) for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w; cDot(g, x, y, .037, '#fffaf0', '#0c1c20', .02); cPath(g, `M${x - .01} ${y}h.02`, null, '#0c1c20', .014); } cPath(g, 'M-.16 .395H.16', null, '#fffaf0', .032);
}, 0, .01);
NOIP[3] = inCell(g => {                   // banker's lamp
  const line = '#5a3a02'; cPath(g, 'M-.25 -.10L-.38 .37H.38L.25 -.10Z', cGrad(g, 0, -.1, 0, .37, 'rgba(255,240,150,.70)', 'rgba(255,240,150,0)')); cPath(g, 'M0 -.10V.36', null, line, .105); cPath(g, 'M0 -.10V.36', null, '#ffc62e', .054); cDot(g, 0, .14, .055, '#ffe28a', line, .026); cPath(g, 'M-.24 .45C-.24 .37 -.12 .34 0 .34C.12 .34 .24 .37 .24 .45Z', cGrad(g, 0, .34, 0, .45, '#ffe28a', '#b8780a'), line, .034); softOval(g, 0, -.11, .30, .045, 0, '#ffffff');
  cPath(g, 'M-.40 -.13C-.43 -.32 -.30 -.41 -.12 -.41H.12C.30 -.41 .43 -.32 .40 -.13Q0 -.07 -.40 -.13Z', cGrad(g, 0, -.41, 0, -.1, '#9af0a8', '#2cb85c', '#0c6a34'), '#06381c', .036); cPath(g, 'M-.385 -.155Q0 -.10 .385 -.155', null, '#c8ffd0', .022); cPath(g, 'M-.06 -.43H.06V-.38H-.06Z', '#ffd23a', line, .026); cPath(g, 'M-.32 -.24C-.29 -.31 -.22 -.35 -.14 -.355', null, '#ffffff', .042); cPath(g, 'M.17 -.10V.05', null, line, .028); cPath(g, 'M.17 -.10V.05', null, '#ffe28a', .011); cDot(g, .17, .07, .026, '#ffe28a', line, .016);
}, 0, .0);
NOIP[4] = inCell(g => {                   // handcuffs
  const line = '#1c2638', ring = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); cDot(g, 0, 0, .175, null, line, .145); cDot(g, 0, 0, .175, null, '#b4c6de', .078); g.beginPath(); g.arc(0, 0, .175, 2.4, 4.4); g.strokeStyle = '#ffffff'; g.lineWidth = .026; g.stroke(); cPath(g, 'M-.085 -.30H.085V-.13H-.085Z', '#dfe8f4', line, .032); cDot(g, 0, -.235, .022, line); cPath(g, 'M0 -.225V-.185', null, line, .02); g.restore(); };
  for (const p of [0, 1]) for (const [x, y, a] of [[-.185, -.205, -1.05], [-.125, -.285, -.75], [-.045, -.33, -.25], [.045, -.33, .25], [.125, -.285, .75], [.185, -.205, 1.05]]) { g.beginPath(); g.ellipse(x, y, .062, .036, a, 0, 7); g.strokeStyle = p ? '#ffd23a' : '#5a3a02'; g.lineWidth = p ? .028 : .062; g.stroke(); } ring(-.27, .10, .30); ring(.27, .10, -.30);
}, 0, .06);
NOIP[5] = inCell(g => {                   // case file
  g.rotate(-.30); g.scale(.90, .90); const line = '#5a3a08'; cPath(g, 'M-.42 -.27H-.12L-.05 -.36H.24Q.28 -.36 .28 -.32V-.27H.42V.38H-.42Z', '#d89a3c', line, .036); g.save(); g.translate(.02, -.05); g.rotate(.07); cPath(g, 'M-.34 -.30H.36V.25H-.34Z', '#fffdf4', '#5a4a30', .026); cPath(g, 'M-.05 -.23H.28M-.05 -.16H.22', null, '#8a97ac', .024); g.restore();
  cPath(g, 'M-.45 -.10H.40Q.44 -.10 .44 -.06L.42 .37Q.42 .41 .38 .41H-.41Q-.45 .41 -.45 .37Z', cGrad(g, 0, -.1, 0, .41, '#ffe09a', '#f4bc5a', '#d8943a'), line, .036); cPath(g, 'M-.36 -.32H-.14V-.05H-.36Z', '#ffffff', '#33435c', .024); cPath(g, 'M-.34 -.12C-.34 -.17 -.29 -.18 -.25 -.18C-.21 -.18 -.16 -.17 -.16 -.12V-.07H-.34Z', '#33435c'); cDot(g, -.25, -.225, .046, '#33435c'); cPath(g, 'M-.31 -.25H-.19', null, '#33435c', .03); cPath(g, 'M-.21 -.36V-.26Q-.21 -.23 -.185 -.23T-.16 -.26V-.35', null, '#c42c3c', .022);
  g.save(); g.translate(.04, .17); g.rotate(-.12); cPath(g, 'M-.27 -.105H.27V.105H-.27Z', null, '#d8203a', .034); const T = 'M-.13 -.05H-.21V.05H-.13M-.21 0H-.15M-.06 .05V-.05H-.01Q.03 -.05 .03 -.02T-.01 .01H-.06M.10 -.05V.05M.17 .05V-.05M.17 .05H.21'; cPath(g, 'M-.115 -.05Q-.20 -.06 -.20 0T-.115 .05M-.075 .05L-.03 -.05L.015 .05M-.06 .02H0M.10 -.045Q.04 -.055 .045 -.02T.075 .005T.10 .03T.045 .045M.21 -.05H.145V.05H.21M.145 0H.195', null, '#d8203a', .03); g.restore();
}, 0, .0);

/* ---------- Mad Science ---------- */
const LABP = SYMBOLSETS.lab.paint;
const zap = (g, d, w) => { cPath(g, d, null, '#1c3ca8', (w || .03) + .04); cPath(g, d, null, '#8af4ff', w || .03); };
LABP[0] = inCell(g => {                   // flask, boiling over
  const line = '#1c4a2c', f = 'M-.08 -.36H.08V-.10L.36 .32Q.41 .44 .29 .45H-.29Q-.41 .44 -.36 .32L-.08 -.10Z'; cPath(g, f, 'rgba(226,250,240,.92)', line, .036); g.save(); g.clip(new Path2D(f)); cPath(g, 'M-.5 .08Q-.35 .02 -.2 .08T.1 .08T.4 .08V.5H-.5Z', cGrad(g, 0, .05, 0, .45, '#d4ff6a', '#6ae02c', '#1c9a28')); for (const [x, y, r] of [[-.14, .28, .055], [.08, .20, .038], [.18, .34, .06], [-.02, .37, .034], [-.22, .38, .028], [.0, .12, .026]]) { cDot(g, x, y, r, 'rgba(240,255,200,.65)', '#1c7a1c', .012); cDot(g, x - r * .3, y - r * .3, r * .25, '#fff'); } g.restore(); cPath(g, f, null, line, .036);
  cPath(g, 'M-.12 -.36H.12', null, line, .085); cPath(g, 'M-.12 -.36H.12', null, '#e4fff0', .042); for (const p of [0, 1]) for (const [x, y, r] of [[-.02, -.42, .062], [.10, -.45, .045], [-.12, -.45, .04]]) cDot(g, x, y, r + (p ? 0 : .02), p ? '#a8f44a' : line); cPath(g, 'M-.11 .06L-.24 .28', null, '#ffffff', .042); cPath(g, 'M.12 -.33C.18 -.30 .15 -.22 .18 -.16', null, line, .075); cPath(g, 'M.12 -.33C.18 -.30 .15 -.22 .18 -.16', null, '#a8f44a', .042);
}, 0, .02);
LABP[1] = inCell(g => {                   // brain in a jar
  const line = '#1c3a5c'; cPath(g, 'M-.33 .34H.33L.37 .46H-.37Z', cGrad(g, 0, .34, 0, .46, '#8a97ac', '#46546e'), '#0c1420', .034); for (const [x, c] of [[-.18, '#ff5a4a'], [0, '#ffe45a'], [.18, '#8aff6a']]) cDot(g, x, .40, .028, c, '#0c1420', .014); const j = 'M-.30 .34V-.14C-.30 -.34 -.17 -.42 0 -.42C.17 -.42 .30 -.34 .30 -.14V.34Z'; cPath(g, j, cGrad(g, 0, -.4, 0, .34, '#d8fff4', '#8af0d0', '#4ac8a8'), line, .036);
  const B = [[-.12, -.11, .10], [.12, -.11, .10], [-.17, .01, .09], [.17, .01, .09], [-.07, -.17, .09], [.07, -.17, .09], [-.10, .07, .09], [.10, .07, .09], [0, -.04, .13]]; for (const [x, y, r] of B) cDot(g, x, y, r + .026, '#6a1440'); cPath(g, 'M0 .10C.03 .18 -.03 .22 .0 .30', null, '#6a1440', .095); cPath(g, 'M0 .10C.03 .18 -.03 .22 .0 .30', null, '#ff9ac8', .045); for (const [x, y, r] of B) cDot(g, x, y, r, cBall(g, x, y, r * 1.4, '#ffd0e4', '#ff9ac8')); cPath(g, 'M0 -.24V.12M-.20 -.06Q-.13 -.12 -.09 -.05T-.03 -.10M.20 -.06Q.13 -.12 .09 -.05T.03 -.10M-.21 .05Q-.14 .0 -.10 .06M.21 .05Q.14 .0 .10 .06M-.12 -.17Q-.07 -.13 -.04 -.18M.12 -.17Q.07 -.13 .04 -.18', null, '#a8306c', .024);
  for (const [x, y, r] of [[-.21, .20, .024], [.20, .24, .030], [.16, .15, .018], [-.14, .27, .018]]) cDot(g, x, y, r, 'rgba(255,255,255,.75)', line, .01); cPath(g, 'M-.23 .24V-.12C-.23 -.23 -.18 -.29 -.12 -.32', null, '#ffffff', .038); cPath(g, j, null, line, .036);
}, 0, .0);
LABP[2] = inCell(g => {                   // Tesla coil
  const line = '#4a1c04'; cPath(g, 'M-.28 .34H.28V.46H-.28Z', '#5a6a84', '#0c1420', .034); cPath(g, 'M-.115 -.16H.115L.15 .35H-.15Z', '#e87a34', line, .036); for (let i = 0; i < 7; i++) cPath(g, `M${-.115 - i * .005} ${-.10 + i * .066}H${.115 + i * .005}`, null, i % 2 ? '#8a3a0c' : '#ffc08a', .026); g.beginPath(); g.ellipse(0, -.23, .26, .095, 0, 0, 7); g.fillStyle = cGrad(g, 0, -.33, 0, -.13, '#ffffff', '#b4c6de', '#6a80a4'); g.fill(); g.strokeStyle = '#1c2638'; g.lineWidth = .036; g.stroke(); cPath(g, 'M-.17 -.265Q-.08 -.30 .02 -.30', null, '#ffffff', .026);
  zap(g, 'M-.24 -.27L-.34 -.38L-.36 -.27L-.48 -.36', .034); zap(g, 'M.24 -.27L.33 -.40L.37 -.28L.48 -.40', .034); zap(g, 'M.25 -.18L.36 -.12L.33 -.02L.46 .06', .03); zap(g, 'M-.25 -.18L-.35 -.10L-.32 .0L-.44 .10', .03); zap(g, 'M.0 -.33L-.05 -.41L.04 -.43L.0 -.50', .028);
}, 0, .02);
LABP[3] = inCell(g => {                   // goggles
  g.rotate(-.36); g.scale(.98, .98); const line = '#3a1c04'; cPath(g, 'M-.50 -.12C-.40 -.18 -.38 -.16 -.30 -.14M.50 -.12C.40 -.18 .38 -.16 .30 -.14M-.50 .14C-.40 .18 -.38 .16 -.30 .14M.50 .14C.40 .18 .38 .16 .30 .14', null, line, .04); cPath(g, 'M-.51 -.12L-.32 -.14V.14L-.51 .14ZM.51 -.12L.32 -.14V.14L.51 .14Z', cGrad(g, 0, -.14, 0, .14, '#a8623a', '#6a3414'), line, .034);
  cPath(g, 'M-.06 -.05H.06V.05H-.06Z', '#ffd23a', line, .034); for (const k of [-1, 1]) { cDot(g, k * .225, 0, .235, cBall(g, k * .225, 0, .24, '#fff0a0', '#ffc62e', '#a86a08'), line, .036); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + .5; cDot(g, k * .225 + Math.cos(a) * .195, Math.sin(a) * .195, .019, '#6a3a04'); } cDot(g, k * .225, 0, .150, cBall(g, k * .225, 0, .16, '#f0ffb8', '#8af03c', '#1c9a4c'), line, .032); cPath(g, `M${k * .225 - .07} .05L${k * .225 + .02} -.08M${k * .225 - .01} .08L${k * .225 + .065} -.03`, null, 'rgba(255,255,255,.85)', .028); }
}, 0, .0);
LABP[4] = inCell(g => {                   // microscope
  const line = '#141c3c'; cPath(g, 'M-.36 .46V.40Q-.36 .34 -.30 .34H.30Q.36 .34 .36 .40V.46Z', cGrad(g, 0, .34, 0, .46, '#8aa8f0', '#3a58b8'), line, .036); cPath(g, 'M.06 -.25C.34 -.18 .38 .20 .16 .37', null, line, .155); cPath(g, 'M.06 -.25C.34 -.18 .38 .20 .16 .37', null, '#5a80e8', .092); cPath(g, 'M-.31 .16H.10', null, line, .10); cPath(g, 'M-.31 .16H.10', null, '#c3d2e4', .046); cPath(g, 'M-.22 .12H-.04', null, '#8aff6a', .034); cDot(g, .29, .10, .066, '#ffd23a', '#5a3a02', .028);
  g.save(); g.translate(-.04, -.12); g.rotate(.36); cPath(g, 'M-.045 .12H.045V.22H-.045Z', '#ffd23a', '#5a3a02', .028); cPath(g, 'M-.085 -.18H.085V.13H-.085Z', cGrad(g, -.09, 0, .09, 0, '#ffffff', '#dfe8f8', '#8aa0c8'), line, .034); cPath(g, 'M-.085 -.06H.085M-.085 .04H.085', null, '#3a58b8', .032); cPath(g, 'M-.06 -.31H.06V-.18H-.06Z', '#5a80e8', line, .032); cPath(g, 'M-.085 -.33H.085', null, line, .075); cPath(g, 'M-.08 -.33H.08', null, '#46546e', .036); g.restore(); cPath(g, 'M-.27 .40H.10', null, 'rgba(255,255,255,.6)', .022);
}, .0, .0);
LABP[5] = inCell(g => {                   // THE switch, wide where the jar is tall
  g.translate(0, .05); g.scale(1.12, .84); const line = '#0c1420'; cPath(g, 'M-.32 -.12H.32Q.37 -.12 .37 -.07V.41Q.37 .46 .32 .46H-.32Q-.37 .46 -.37 .41V-.07Q-.37 -.12 -.32 -.12Z', cGrad(g, 0, -.12, 0, .46, '#ffe05a', '#e8b01c'), '#4a3402', .036); g.save(); g.clip(new Path2D('M-.35 .32H.35V.45H-.35Z')); for (let i = -4; i < 6; i++) cPath(g, `M${i * .14 - .06} .47L${i * .14 + .06} .30`, null, '#2a2f3c', .06); g.restore(); cPath(g, 'M-.36 .31H.36', null, '#4a3402', .024);
  for (const k of [-1, 1]) { cPath(g, `M${k * .19 - .055} .13H${k * .19 + .055}V.26H${k * .19 - .055}Z`, '#c3d2e4', line, .03); cPath(g, `M${k * .19} .20V-.28`, null, line, .105); cPath(g, `M${k * .19} .20V-.28`, null, '#f0904a', .055); cDot(g, k * .19, .20, .026, line); cPath(g, `M${k * .19 - .055} -.06H${k * .19 + .055}V.04H${k * .19 - .055}Z`, '#c3d2e4', line, .028); }
  cPath(g, 'M-.23 -.30H.23', null, line, .13); cPath(g, 'M-.23 -.30H.23', null, '#5a6a84', .07); cPath(g, 'M0 -.32V-.40', null, line, .14); cPath(g, 'M0 -.32V-.42', null, '#ee3444', .08); cDot(g, 0, -.435, .062, '#ff5a4a', '#4c0610', .03); cDot(g, -.02, -.455, .016, '#fff');
}, 0, .02);

/* ---------- Quilting Bee ----------
   Twenty-four real blocks in four sets, sorted by J, and the only sets where every
   outline is the same square. Colour
   and pattern do the telling apart, each block has its own of both, and that is
   the point of a quilt. The patches are given in the block's own units, 0..n
   across, the way a pattern is written. */
let qBare = false;                          // the bingo dauber inks only the patches
function qBlock(g, ground, bind, draw) {
  if (qBare) { draw(g); return; }
  const r = 'M-.455 -.42Q-.455 -.455 -.42 -.455H.42Q.455 -.455 .455 -.42V.42Q.455 .455 .42 .455H-.42Q-.455 .455 -.455 .42Z';
  cPath(g, r, bind, '#1c1420', .034);
  g.save(); g.beginPath(); g.rect(-.39, -.39, .78, .78); g.clip(); g.fillStyle = ground; g.fillRect(-.4, -.4, .8, .8); draw(g); g.restore();
  g.strokeStyle = 'rgba(28,20,32,.55)'; g.lineWidth = .014; g.strokeRect(-.39, -.39, .78, .78);
  g.setLineDash([.035, .03]); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = .013; g.strokeRect(-.422, -.422, .844, .844); g.setLineDash([]);
}
// one patch of cloth: colour, a lift of light toward the top left, a seam, and dots if it is calico
function qP(g, n, pts, c, dots) {
  const u = .78 / n, q = pts.map(p => [-.39 + p[0] * u, -.39 + p[1] * u]), P = new Path2D('M' + q.map(p => p[0].toFixed(4) + ' ' + p[1].toFixed(4)).join('L') + 'Z');
  qCloth(g, P, c, dots, q);
}
function qCloth(g, P, c, dots, q) {
  g.fillStyle = c; g.fill(P); g.save(); g.clip(P);
  const xs = q.map(p => p[0]), ys = q.map(p => p[1]), a = Math.min(...xs), b = Math.max(...xs), s = Math.min(...ys), e = Math.max(...ys);
  const f = g.createLinearGradient(a, s, b, e); f.addColorStop(0, 'rgba(255,255,255,.30)'); f.addColorStop(.5, 'rgba(255,255,255,0)'); f.addColorStop(1, 'rgba(0,0,0,.20)'); g.fillStyle = f; g.fillRect(a, s, b - a, e - s);
  if (dots) { g.fillStyle = dots; g.beginPath(); let k = 0; for (let y = -.375; y < .4; y += .052, k++) for (let x = -.375 + (k % 2) * .03; x < .4; x += .06) if (x > a - .02 && x < b + .02 && y > s - .02 && y < e + .02) { g.moveTo(x + .0085, y); g.arc(x, y, .0085, 0, 7); } g.fill(); }
  g.restore(); g.strokeStyle = 'rgba(28,20,32,.62)'; g.lineWidth = .015; g.lineJoin = 'round'; g.stroke(P);
}
const qR = (g, n, x, y, X, Y, c, d) => qP(g, n, [[x, y], [X, y], [X, Y], [x, Y]], c, d);
const qTurn = (g, f) => { for (let k = 0; k < 4; k++) { g.save(); g.rotate(k * Math.PI / 2); f(k); g.restore(); } };
const W6 = 'rgba(255,255,255,.75)', CR = '#fff3da';
// A wedge of a ring, for fans and wedding rings; and the whole face, for a patch lit as one.
const qSeg = (x, y, r0, r1, a0, a1) => { const p = (r, a) => (x + r * Math.cos(a)).toFixed(4) + ' ' + (y + r * Math.sin(a)).toFixed(4); return `M${p(r0, a0)}L${p(r1, a0)}A${r1} ${r1} 0 0 1 ${p(r1, a1)}L${p(r0, a1)}A${r0} ${r0} 0 0 0 ${p(r0, a0)}Z`; };
const QFULL = [[-.4, -.4], [.4, .4]];
/* Quilting Bee: the plain ones, a colour each */
const QL1P = SYMBOLSETS.quilt.paint;
QL1P[0] = inCell(g => qBlock(g, '#d6e4ff', '#2456c4', g => { qTurn(g, () => { qP(g, 3, [[1, 0], [1, 1], [1.5, .5]], '#2e6ae6'); qP(g, 3, [[2, 0], [2, 1], [1.5, .5]], '#2e6ae6'); }); qR(g, 3, 1, 1, 2, 2, '#1a48b4'); }));
QL1P[1] = inCell(g => qBlock(g, '#dcf6d2', '#18803c', g => qTurn(g, k => qP(g, 2, [[1, 1], [1, 0], [0, 0]], k % 2 ? '#7ad83c' : '#1e9e4a'))));
QL1P[2] = inCell(g => qBlock(g, '#ecdfff', '#6a34b8', g => { qTurn(g, () => { qP(g, 3, [[0, 1], [1, 0], [1, 1]], '#8a4ae0', W6); qR(g, 3, 1, .5, 2, 1, '#8a4ae0', W6); }); qR(g, 3, 1, 1, 2, 2, '#ffd8f0'); }));
QL1P[3] = inCell(g => qBlock(g, '#d2f5f1', '#0c7480', g => { for (let i = 0; i < 4; i++) qP(g, 4, [[0, i + 1], [2, i], [4, i + 1]], ['#0c8a96', '#18b4b8', '#0c8a96', '#18b4b8'][i], W6); }));
QL1P[4] = inCell(g => qBlock(g, '#fff2b4', '#e0a010', g => { qTurn(g, () => qP(g, 3, [[1, 1], [2, 1], [1, 0]], '#ffc41c')); qR(g, 3, 1, 1, 2, 2, '#ffc41c'); }));
QL1P[5] = inCell(g => qBlock(g, '#ffdce0', '#c81c3c', g => { qTurn(g, () => qCloth(g, new Path2D('M0 0C.03 -.20 .16 -.34 .385 -.385C.34 -.16 .20 -.03 0 0Z'), '#ee3450', W6, [[0, -.385], [.385, 0]])); }));
/* Quilting Bee 2: the picture blocks */
const QL2P = SYMBOLSETS.quilt2.paint;
QL2P[0] = inCell(g => qBlock(g, '#fff3da', '#a81c24', g => { const c = '#e8323c'; qR(g, 8, 1.5, .5, 2.3, 2.2, '#7a1c1c'); qR(g, 8, 5.2, .5, 6, 2.2, '#7a1c1c'); qP(g, 8, [[.4, 3.6], [1.9, 1.5], [3.4, 3.6]], c); qP(g, 8, [[1.9, 1.5], [6.4, 1.5], [7.7, 3.6], [3.4, 3.6]], '#5a6a84', 'rgba(255,255,255,.35)');
    qR(g, 8, .6, 3.6, 3.2, 7.5, c); qR(g, 8, 3.4, 3.6, 7.5, 7.5, c); qR(g, 8, 1.4, 4.7, 2.4, 7.5, '#ffd0a0'); qR(g, 8, 4.1, 4.6, 5.1, 6.4, '#ffe26a'); qR(g, 8, 5.8, 4.6, 6.8, 6.4, '#ffe26a'); }));
QL2P[1] = inCell(g => qBlock(g, '#e4f6d8', '#7a4ad0', g => { qCloth(g, new Path2D('M.00 .30H.13V.36H-.02Z'), '#5a3a22', null, [[-.02, .3], [.13, .36]]); qCloth(g, new Path2D('M-.05 .30H-.15V.36H.0V.33Z'), '#5a3a22', null, [[-.15, .3], [0, .36]]);
    qCloth(g, new Path2D('M-.05 -.10H.10L.26 .31H-.26Z'), '#9a5cf0', W6, [[-.26, -.1], [.26, .31]]); qCloth(g, new Path2D('M.03 -.02C.12 .0 .16 .08 .15 .17L.06 .17C.06 .10 .04 .06 -.02 .06Z'), '#c49cff', null, [[-.02, -.02], [.15, .17]]); cDot(g, .105, .185, .036, '#f4b48c', 'rgba(28,20,32,.7)', .014);
    qCloth(g, new Path2D('M.02 -.05C-.10 -.04 -.20 -.10 -.20 -.20C-.20 -.30 -.11 -.36 -.02 -.35L.06 -.20Z'), '#ffc62e', null, [[-.2, -.36], [.06, -.04]]); qCloth(g, new Path2D('M-.06 -.36C.08 -.39 .22 -.30 .235 -.17C.24 -.09 .19 -.03 .12 -.02C.05 -.01 .0 -.05 -.01 -.11C.02 -.20 .0 -.29 -.06 -.36Z'), '#ffe07a', null, [[-.06, -.39], [.24, -.01]]); cPath(g, 'M-.055 -.35C.0 -.28 .02 -.20 -.01 -.11', null, '#e0407c', .034); }));
QL2P[2] = inCell(g => qBlock(g, CR, '#3c3450', g => { const C = ['#ee3450', '#2e7ae6', '#ffc22e', '#2aa84c']; qTurn(g, k => { const c = C[k], d = C[(k + 1) % 4]; qP(g, 3, [[1, 0], [0, 1], [1, 1]], c); qP(g, 3, [[2, 0], [2, 1], [1.5, .5]], d); qP(g, 3, [[1, 0], [1, 1], [2, 1]], c); qP(g, 3, [[1, 1], [2, 1], [1.5, 1.5]], c); }); }));
QL2P[3] = inCell(g => qBlock(g, '#fff3da', '#1c9450', g => { for (const [w, c] of [[.082, 'rgba(28,20,32,.75)'], [.054, '#1c9450']]) cPath(g, 'M-.25 -.02C-.25 -.42 .25 -.42 .25 -.02', null, c, w);
    const y = [4, 5.35, 6.7]; for (let r = 0; r < 2; r++) for (let i = 0; i < 4 - r; i++) { const x = .9 + r * .78 + i * 1.55; qP(g, 8, [[x, y[r]], [x + 1.55, y[r]], [x + .78, y[r + 1]]], '#2cb464', W6); if (i < 3 - r) qP(g, 8, [[x + 1.55, y[r]], [x + .78, y[r + 1]], [x + 2.33, y[r + 1]]], '#d4f8cc'); } qP(g, 8, [[2.3, 6.7], [5.7, 6.7], [6.2, 7.6], [1.8, 7.6]], '#12703a'); }));
QL2P[4] = inCell(g => qBlock(g, '#d4f0ff', '#1c5ac0', g => { qR(g, 8, 0, 6.6, 8, 8, '#2e8ae6', W6); qP(g, 8, [[.7, 5.2], [7.3, 5.2], [5.9, 6.9], [2.1, 6.9]], '#e8323c'); qP(g, 8, [[3.8, .7], [3.8, 4.9], [1, 4.9]], '#ffffff'); qP(g, 8, [[4.2, .7], [4.2, 4.9], [7, 4.9]], '#ffc62e'); }));
QL2P[5] = inCell(g => qBlock(g, '#fff6e4', '#e0508c', g => { const C = ['#ff6a9c', '#ffc62e', '#4cb8f0', '#6cc83c', '#a86cf0', '#ff8a3c'];
    for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * Math.PI / 6); const w = .096; qCloth(g, new Path2D(`M-.035 -.11L${-w} -.285L0 -.372L${w} -.285L.035 -.11Z`), C[i % 6], i % 2 ? W6 : null, [[-w, -.37], [w, -.1]]); g.restore(); } cDot(g, 0, 0, .118, '#ffe26a', 'rgba(28,20,32,.7)', .018); }));
/* Quilting Bee 3: out of doors, and the ones kept in the family */
const QL3P = SYMBOLSETS.quilt3.paint;
QL3P[0] = inCell(g => qBlock(g, '#ffeccc', '#5c3416', g => { qTurn(g, () => { qR(g, 7, 1, 1, 3, 3, '#8a5024'); for (const t of [[[1,1],[2,1],[1,0]],[[2,1],[3,1],[2,0]],[[1,1],[1,2],[0,1]],[[1,2],[1,3],[0,2]]]) qP(g, 7, t, '#c47a34'); }); qR(g, 7, 3, 3, 4, 4, '#ee3444'); }));
QL3P[1] = inCell(g => qBlock(g, '#fff6dc', '#e0a010', g => { for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) qR(g, 12, 4.05 + x * 1.3, 4.05 + y * 1.3, 5.35 + x * 1.3, 5.35 + y * 1.3, (x + y) % 2 ? '#3a3040' : '#ffb81c');
    qTurn(g, () => { for (const [a, c, k] of [[-.95, '#ffc832', .92], [.95, '#ffc832', .92], [0, '#3a3040', 1.12]]) { g.save(); g.translate(-.125, -.125); g.rotate(-Math.PI / 4 + a); g.scale(k, k); qCloth(g, new Path2D('M0 0C-.10 -.08 -.095 -.21 0 -.275C.095 -.21 .10 -.08 0 0Z'), c, null, [[-.09, -.275], [.09, 0]]); g.restore(); } }); }));
QL3P[2] = inCell(g => qBlock(g, CR, '#d8401c', g => { const c = cGrad(g, -.36, .36, .34, -.36, '#ffb01e', '#ff5a18', '#d0201c'); for (const [x, y] of [[1, 1], [0, 1], [1, 2]]) qR(g, 3, x, y, x + 1, y + 1, c); for (const t of [[[0,1],[1,1],[1,0]],[[1,1],[2,1],[2,0]],[[2,1],[2,2],[3,1]],[[2,2],[2,3],[3,2]]]) qP(g, 3, t, c); qP(g, 3, [[0, 2.82], [.82, 2], [1, 2], [1, 2.18], [.18, 3], [0, 3]], '#8a2c10'); }));
QL3P[3] = inCell(g => qBlock(g, '#17366a', '#3c68c0', g => { const C = ['#fff2b8', '#ffd23c', '#eba21a', '#ffe27a', '#c47c12', '#ffc02a']; for (const [x, y, a] of [[-.45, -.45, 0], [.45, -.45, 1], [.45, .45, 2], [-.45, .45, 3]]) for (let i = 0; i < 6; i++) qCloth(g, new Path2D(qSeg(x, y, .36, .545, a * Math.PI / 2 + i * Math.PI / 12, a * Math.PI / 2 + (i + 1) * Math.PI / 12)), C[(i + a * 2) % 6], null, QFULL); }));
QL3P[4] = inCell(g => qBlock(g, CR, '#b03cc0', g => { const C = ['#ff6a9c', '#ffb02e', '#8ad04a', '#3ab8e8', '#8a6cf0', '#e84cb0']; for (let i = 0; i < 6; i++) qCloth(g, new Path2D(qSeg(-.39, .39, .2, .66, -Math.PI / 2 + i * Math.PI / 12, -Math.PI / 2 + (i + 1) * Math.PI / 12)), C[i], null, QFULL); qCloth(g, new Path2D('M-.39 .39V.19A.2 .2 0 0 1 -.19 .39Z'), '#b03cc0', null, [[-.39, .19], [-.19, .39]]); }));
QL3P[5] = inCell(g => qBlock(g, CR, '#d8344c', g => { cPath(g, 'M0 .36V-.02', null, 'rgba(28,20,32,.8)', .062); cPath(g, 'M0 .36V-.02', null, '#2a9a48', .036); for (const k of [-1, 1]) qCloth(g, new Path2D(`M0 .30C${k * .08} .14 ${k * .22} .10 ${k * .33} .10C${k * .30} .22 ${k * .18} .32 0 .30Z`), '#3cb45a', null, [[-.33, .1], [.33, .3]]);
    const D = a => { g.save(); g.translate(0, .06); g.rotate(a); qCloth(g, new Path2D('M0 0L-.10 -.20L0 -.40L.10 -.20Z'), '#ee3450', W6, [[-.1, -.4], [.1, 0]]); g.restore(); }; D(-1.02); D(1.02); D(-.34); D(.34); qP(g, 8, [[4, 5.1], [2.8, 4.1], [5.2, 4.1]], '#2a9a48'); }));
/* Quilting Bee 4: the ones that fill a whole bed */
const QL4P = SYMBOLSETS.quilt4.paint;
QL4P[0] = inCell(g => qBlock(g, '#23306c', '#4a5cc0', g => { const L = .1115, C = ['#ffe26a', '#ff9a2c', '#ee3444']; for (let k = 0; k < 8; k++) { const A = [Math.cos(k * Math.PI / 4 + .3927 * 1), Math.sin(k * Math.PI / 4 + .3927)], B = [Math.cos((k + 1) * Math.PI / 4 + .3927), Math.sin((k + 1) * Math.PI / 4 + .3927)]; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(p => [L * (p[0] * A[0] + p[1] * B[0]), L * (p[0] * A[1] + p[1] * B[1])]); qCloth(g, new Path2D('M' + q.map(p => p.join(' ')).join('L') + 'Z'), C[i + j], null, q); } } }));
QL4P[1] = inCell(g => qBlock(g, CR, '#1c7c3c', g => { for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { const d = Math.abs(Math.abs(x - 2) - Math.abs(y - 2)); if (d === 0) qR(g, 5, x, y, x + 1, y + 1, '#1e9e4a'); else if (d === 1) qR(g, 5, x, y, x + 1, y + 1, '#a4e070'); } }));
QL4P[2] = inCell(g => qBlock(g, '#c8f0c0', '#d83c8c', g => { const h = .098, X = Math.sqrt(3) * h, hex = (x, y, c, d) => { let s = ''; const q = []; for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; q.push([x + h * Math.cos(a), y + h * Math.sin(a)]); s += (i ? 'L' : 'M') + q[i][0].toFixed(4) + ' ' + q[i][1].toFixed(4); } qCloth(g, new Path2D(s + 'Z'), c, d, q); };
    for (let r = -3; r <= 3; r++) for (let q = -4; q <= 4; q++) { const D = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)); if (D === 2) hex(X * (q + r / 2), h * 1.5 * r, '#ffffff'); else if (D > 2) hex(X * (q + r / 2), h * 1.5 * r, '#5cc058'); }
    for (const [q, r] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]]) hex(X * (q + r / 2), h * 1.5 * r, '#ff5ca4', W6); hex(0, 0, '#ffd23a'); }));
QL4P[3] = inCell(g => qBlock(g, '#fff', '#4a5a6c', g => { const s = .15, w = s * Math.sqrt(3) / 2; for (let r = -3; r <= 3; r++) for (let q = -3; q <= 3; q++) { const x = (q + (r & 1) / 2) * 2 * w, y = r * 1.5 * s; const P = (a, c) => qCloth(g, new Path2D('M' + a.map(p => (x + p[0]).toFixed(4) + ' ' + (y + p[1]).toFixed(4)).join('L') + 'Z'), c, null, a.map(p => [x + p[0], y + p[1]])); P([[0, -s], [w, -s / 2], [0, 0], [-w, -s / 2]], '#eef4fa'); P([[-w, -s / 2], [0, 0], [0, s], [-w, s / 2]], '#8aa0b8'); P([[w, -s / 2], [0, 0], [0, s], [w, s / 2]], '#3c4e64'); } }));
QL4P[4] = inCell(g => qBlock(g, '#ffe0a0', '#a8602c', g => {
    [[1,0,6,1,'#ffe08a'],[6,0,7,6,'#ffe6b0'],[1,6,7,7,'#8a3a1c'],[0,0,1,7,'#5c2410'],[2,1,5,2,'#fff0cc'],[5,1,6,5,'#ffd65a'],[2,5,6,6,'#a84c20'],[1,1,2,6,'#7a3216'],[3,2,4,3,'#ffd88a'],[4,2,5,4,'#fff0cc'],[3,4,5,5,'#c4602c'],[2,2,3,5,'#94421c'],[3,3,4,4,'#ee2f3c']].forEach(a => qR(g, 7, ...a)); }));
QL4P[5] = inCell(g => qBlock(g, CR, '#7434c0', g => { const c = '#a868f0', d = '#5c22a4'; for (const [x, y] of [[0, 0], [1, 1], [2, 2], [2, 0], [0, 2]]) { qR(g, 6, x * 2, y * 2 + 1, x * 2 + 1, y * 2 + 2, c); qR(g, 6, x * 2 + 1, y * 2, x * 2 + 2, y * 2 + 1, c); } for (const [x, y, f] of [[1, 0, 0], [0, 1, 1], [2, 1, 0], [1, 2, 1]]) qP(g, 3, f ? [[x, y], [x + 1, y + 1], [x, y + 1]] : [[x, y], [x + 1, y], [x + 1, y + 1]], d); }));

/* ---------- Classic Monsters: from the books, not the films ---------- */
const HRRP = SYMBOLSETS.horror.paint;
HRRP[0] = inCell(g => {                   // the Count, black hair combed back and a black moustache
  const line = '#1c0a1c';
  cPath(g, 'M-.10 .16L-.40 -.18C-.44 -.02 -.42 .14 -.36 .24L-.49 .46H.49L.36 .24C.42 .14 .44 -.02 .40 -.18L.10 .16Z', cGrad(g, 0, -.2, 0, .46, '#5a5478', '#2e2a48'), line, .036); cPath(g, 'M-.10 .17L-.36 -.10C-.38 .04 -.35 .14 -.30 .21L-.06 .40ZM.10 .17L.36 -.10C.38 .04 .35 .14 .30 .21L.06 .40Z', cGrad(g, 0, -.1, 0, .4, '#ff5a5a', '#c01430'), line, .026);
  cPath(g, 'M-.12 .24L0 .46L.12 .24Z', '#ffffff', line, .024); cPath(g, 'M-.09 .25L0 .29L.09 .25V.36L0 .31L-.09 .36Z', '#1c1428', line, .018); cDot(g, 0, .305, .026, '#ff3a4a', '#ffd23a', .014);
  cPath(g, 'M-.21 -.06C-.30 -.30 -.16 -.47 0 -.47C.16 -.47 .30 -.30 .21 -.06Z', null, '#8e8ac0', .062); cPath(g, 'M-.21 -.06C-.30 -.30 -.16 -.47 0 -.47C.16 -.47 .30 -.30 .21 -.06Z', cGrad(g, 0, -.47, 0, -.1, '#3a3858', '#0c0a16'), '#0c0a16', .02); cPath(g, 'M-.05 -.42C-.13 -.40 -.18 -.33 -.195 -.25M.06 -.425C.13 -.40 .17 -.35 .185 -.29', null, '#a8a8dc', .026); cPath(g, 'M-.185 -.10L-.27 -.17L-.20 .02ZM.185 -.10L.27 -.17L.20 .02Z', '#d8ecd8', line, .026); cPath(g, 'M-.19 -.18C-.12 -.27 -.06 -.30 0 -.23C.06 -.30 .12 -.27 .19 -.18C.22 .02 .13 .23 0 .27C-.13 .23 -.22 .02 -.19 -.18Z', cGrad(g, 0, -.25, 0, .27, '#f4fff0', '#c0dcc4'), line, .034);
  for (const k of [-1, 1]) { cPath(g, `M${k * .035} -.105L${k * .16} -.145`, null, '#14101e', .042); cDot(g, k * .088, -.055, .034, '#ffffff', line, .014); cDot(g, k * .083, -.05, .019, '#e0142c'); cPath(g, `M0 .075C${k * .05} .055 ${k * .12} .09 ${k * .15} .19C${k * .10} .155 ${k * .04} .15 0 .115Z`, '#1a1626', '#0c0a14', .02); cPath(g, `M${k * .035} .145L${k * .048} .20L${k * .068} .15Z`, '#ffffff', '#c01430', .012); } cPath(g, 'M0 -.05L-.025 .045H.025', null, line, .018);
}, 0, .0);
HRRP[1] = inCell(g => {                   // the Creature: bald, stitched and plated. Yellow skin, watery eyes. No bolts, no flat top
  const line = '#262810', skin = ['#f2f0a8', '#c6cc70', '#7f8c3c'];
  const st = (d, m) => { cPath(g, d, null, '#6a2424', .026); for (const [x, y, r] of m) { const c = Math.cos(r) * .038, s = Math.sin(r) * .038; cPath(g, `M${x - c} ${y - s}L${x + c} ${y + s}`, null, '#6a2424', .021); } };
  for (const k of [-1, 1]) { cPath(g, `M${k * .325} -.02C${k * .44} -.08 ${k * .46} .10 ${k * .31} .15Z`, '#b4bc60', line, .034); cPath(g, `M${k * .345} .03Q${k * .395} .04 ${k * .35} .10`, null, line, .018); }
  cPath(g, 'M0 -.465C.24 -.465 .365 -.30 .355 -.08C.35 .10 .33 .20 .27 .32C.21 .43 .12 .465 0 .465C-.12 .465 -.21 .43 -.27 .32C-.33 .20 -.35 .10 -.355 -.08C-.365 -.30 -.24 -.465 0 -.465Z', cBall(g, 0, 0, .48, ...skin), line, .036);
  // the plate, riveted over the right side of the crown
  cPath(g, 'M.03 -.445C.20 -.45 .32 -.34 .335 -.17L.09 -.155Q.03 -.16 .03 -.22Z', cGrad(g, .03, -.44, .33, -.15, '#ffffff', '#b8c4d2', '#66748a'), '#20283a', .028); for (const [x, y] of [[.075, -.40], [.215, -.355], [.29, -.215], [.085, -.205]]) cDot(g, x, y, .021, '#e8eef6', '#20283a', .014); cPath(g, 'M.11 -.34L.20 -.24', null, 'rgba(255,255,255,.85)', .022);
  st('M-.02 -.455C-.06 -.36 -.02 -.28 -.07 -.17', [[-.043, -.38, .1], [-.037, -.30, -.1], [-.052, -.22, .2]]); st('M-.33 -.20C-.27 -.23 -.24 -.20 -.17 -.25', [[-.28, -.215, 1.3], [-.215, -.222, 1.4]]); st('M.13 .20C.19 .17 .24 .21 .305 .17', [[.18, .187, 1.5], [.245, .195, 1.5]]);
  cPath(g, 'M-.25 -.11C-.16 -.16 -.07 -.13 0 -.085C.07 -.13 .16 -.16 .25 -.11L.235 -.05C.15 -.09 .07 -.07 0 -.03C-.07 -.07 -.15 -.09 -.235 -.05Z', '#98a448', line, .024);
  for (const k of [-1, 1]) { softOval(g, k * .135, .015, .085, .065, 0, 'rgba(90,70,40,.45)'); cDot(g, k * .135, .01, .058, '#fffff0', line, .022); cDot(g, k * .128, .016, .030, '#7ab4b8'); cDot(g, k * .128, .016, .014, line); cPath(g, `M${k * .075} -.018H${k * .195}`, null, line, .03); }
  cPath(g, 'M-.03 -.02L-.055 .13Q0 .165 .055 .13L.03 -.02', '#c6cc70', line, .024); cPath(g, 'M-.14 .285Q0 .255 .14 .285', null, line, .038); st('M-.03 .36L-.10 .43', [[-.065, .395, .8]]); cPath(g, 'M-.24 -.30C-.20 -.37 -.15 -.40 -.10 -.415', null, 'rgba(255,255,230,.9)', .034);
}, 0, 0);
HRRP[2] = inCell(g => {                   // mummy, arms out
  const line = '#4c4020', c = cGrad(g, 0, -.4, 0, .46, '#fffdf0', '#f0e4c0', '#c8b484');
  for (const k of [-1, 1]) { cPath(g, `M${k * .12} .20L${k * .13} .42`, null, line, .20); cPath(g, `M${k * .12} .20L${k * .13} .415`, null, '#e8dab0', .13); cPath(g, `M${k * .14} .03C${k * .28} .06 ${k * .38} -.04 ${k * .41} -.20`, null, line, .175); cPath(g, `M${k * .14} .03C${k * .28} .06 ${k * .38} -.04 ${k * .41} -.20`, null, '#f0e4c0', .108); cPath(g, `M${k * .25} -.02L${k * .27} .09M${k * .32} -.07L${k * .38} .02M${k * .355} -.13L${k * .455} -.09`, null, 'rgba(76,64,32,.6)', .018); }
  cPath(g, 'M-.40 -.22C-.44 -.16 -.46 -.06 -.44 .06L-.49 .16', null, line, .066); cPath(g, 'M-.40 -.22C-.44 -.16 -.46 -.06 -.44 .06L-.49 .16', null, '#fffdf0', .034); cPath(g, 'M-.19 -.02H.19L.20 .28H-.20Z', c, line, .036); cPath(g, 'M-.18 .05L.18 .02M-.19 .12L.19 .15M-.20 .22L.19 .19', null, 'rgba(76,64,32,.6)', .02);
  const h = 'M-.205 -.22C-.205 -.38 -.12 -.47 0 -.47C.12 -.47 .205 -.38 .205 -.22C.205 -.06 .12 .03 0 .03C-.12 .03 -.205 -.06 -.205 -.22Z'; cPath(g, h, c, line, .036); cPath(g, 'M-.18 -.30L.17 -.37M-.13 -.40L.10 -.44M-.19 -.12L.18 -.06M-.12 -.015L.14 -.03', null, 'rgba(76,64,32,.6)', .02); cPath(g, 'M-.19 -.27L.19 -.31V-.155L-.19 -.13Z', '#241a10', line, .022); for (const k of [-1, 1]) { cDot(g, k * .085, -.215, .045, '#ffe45a'); cDot(g, k * .085, -.215, .02, '#e0400c'); } cPath(g, 'M-.05 -.06H.05', null, line, .026);
}, .02, .0);
HRRP[3] = inCell(g => {                   // werewolf, at the moon
  const line = '#2c1a0c'; cDot(g, .22, -.20, .245, cBall(g, .22, -.2, .25, '#fffef0', '#ffeea0', '#e8c860'), '#8a6a1c', .026); for (const [x, y, r] of [[.31, -.28, .035], [.36, -.13, .045], [.22, -.36, .024]]) cDot(g, x, y, r, 'rgba(176,136,40,.4)');
  const b = 'M-.36 .48L-.44 .36L-.36 .34L-.46 .20L-.36 .18L-.44 .02L-.33 .02L-.37 -.13L-.26 -.09L-.27 -.31L-.14 -.18C-.08 -.20 -.04 -.22 .0 -.26L.18 -.45C.24 -.48 .29 -.44 .27 -.385L.105 -.165L.255 -.245C.31 -.265 .33 -.21 .285 -.175L.14 -.06C.12 .04 .16 .10 .14 .20L.24 .24L.18 .32L.30 .38L.22 .48Z'; cPath(g, b, cGrad(g, -.4, -.3, .3, .4, '#c89a6c', '#8a5c38', '#54341c'), line, .036);
  // the teeth grow out of the two jaw lines, upper pointing down and lower up
  cPath(g, 'M.262 -.378L.282 -.302L.222 -.324ZM.196 -.290L.212 -.232L.164 -.246ZM.240 -.236L.212 -.292L.190 -.210Z', '#ffffff', line, .014); cDot(g, .245, -.43, .030, '#1c1008'); cPath(g, 'M-.03 -.17Q.0 -.21 .045 -.205', null, line, .030); cPath(g, 'M-.22 -.22L-.19 -.14', null, '#f0b090', .036); cPath(g, 'M-.28 .10L-.21 .14M-.24 .24L-.16 .27M-.10 .04L-.05 .10M-.02 .20L.04 .25M-.14 .38L-.08 .42M.06 .36L.11 .39', null, '#e8c49a', .024);
}, .0, .0);
HRRP[4] = inCell(g => {                   // the Invisible Man, in as much of him as there is
  const line = '#14202c'; cPath(g, 'M-.47 -.17C-.30 -.27 .30 -.27 .47 -.17C.43 -.09 .20 -.07 0 -.07C-.20 -.07 -.43 -.09 -.47 -.17Z', cGrad(g, 0, -.25, 0, -.07, '#7a8cb0', '#45547a'), line, .034); cPath(g, 'M-.24 -.19C-.25 -.32 -.26 -.42 -.23 -.47C-.10 -.51 .10 -.51 .23 -.47C.26 -.42 .25 -.32 .24 -.19C.10 -.15 -.10 -.15 -.24 -.19Z', cGrad(g, -.2, 0, .2, 0, '#93a5c8', '#5a6a92', '#3a4668'), line, .034); cPath(g, 'M-.24 -.27C-.10 -.23 .10 -.23 .24 -.27V-.19C.10 -.15 -.10 -.15 -.24 -.19Z', '#c8283c', line, .024); cPath(g, 'M-.17 -.42V-.31', null, 'rgba(255,255,255,.6)', .028);
  for (const k of [-1, 1]) { cPath(g, `M${k * .23} .0L${k * .32} -.03`, null, line, .04); cDot(g, k * .125, .03, .105, cBall(g, k * .125, .03, .11, '#4ab0d8', '#1c5a88', '#0c2c4c'), '#ffd23a', .034); cDot(g, k * .125, .03, .125, null, line, .016); cPath(g, `M${k * .125 - .05} .06L${k * .125 + .02} -.03`, null, 'rgba(255,255,255,.8)', .024); } cPath(g, 'M-.035 .01Q0 -.02 .035 .01', null, line, .034);
  cPath(g, 'M-.27 .24C-.12 .18 .12 .18 .27 .24C.30 .30 .28 .35 .24 .37C.10 .32 -.10 .32 -.24 .37C-.28 .35 -.30 .30 -.27 .24Z', cGrad(g, 0, .2, 0, .37, '#ff8a6a', '#d83c2c'), '#4c0c10', .034); cPath(g, 'M.05 .30L.16 .32L.22 .48L.08 .49Z', cGrad(g, 0, .3, 0, .49, '#ff8a6a', '#c42c24'), '#4c0c10', .032); cPath(g, 'M-.16 .21L-.18 .34M-.02 .195V.325M.12 .20L.135 .33M.095 .42L.20 .41', null, '#ffe0a8', .028);
}, 0, .01);
HRRP[5] = inCell(g => {                   // the Phantom: a mask, and a rose for the box
  const line = '#3a2c4c'; g.save(); g.rotate(-.12);
  const m = 'M-.27 -.36C-.14 -.46 .14 -.46 .27 -.36C.33 -.14 .30 .08 .20 .24C.13 .34 .06 .40 0 .40C-.06 .40 -.13 .34 -.20 .24C-.30 .08 -.33 -.14 -.27 -.36Z'; cPath(g, m, cGrad(g, -.25, -.3, .25, .3, '#ffffff', '#fbf6ea', '#c4bcd0'), line, .036); for (const k of [-1, 1]) { cPath(g, `M${k * .055} -.12C${k * .10} -.21 ${k * .19} -.20 ${k * .225} -.12C${k * .18} -.06 ${k * .10} -.05 ${k * .055} -.12Z`, '#241430', line, .024); cPath(g, `M${k * .06} -.24Q${k * .15} -.31 ${k * .235} -.23`, null, '#8a7a9c', .026); } cPath(g, 'M0 -.10C-.02 .0 -.05 .05 -.04 .08Q0 .11 .04 .08', null, '#8a7a9c', .022); cPath(g, 'M-.095 .19Q-.05 .16 0 .18Q.05 .16 .095 .19Q0 .245 -.095 .19Z', '#5a1c34', line, .018); cPath(g, 'M-.20 -.31C-.13 -.36 -.06 -.375 .02 -.375', null, '#ffffff', .03); g.restore();
  cPath(g, 'M.20 .30C.12 .38 .02 .44 -.12 .46', null, '#0c3a1c', .065); cPath(g, 'M.20 .30C.12 .38 .02 .44 -.12 .46', null, '#3cb45a', .032); cPath(g, 'M.05 .41C.02 .33 -.06 .32 -.10 .35C-.08 .41 -.02 .43 .05 .41Z', '#3cb45a', '#0c3a1c', .022); cDot(g, .27, .24, .135, cBall(g, .27, .24, .14, '#ff8a90', '#e0203c', '#8a0c24'), '#4c0414', .032); cPath(g, 'M.20 .22C.22 .15 .32 .15 .34 .22C.34 .29 .26 .31 .24 .26C.24 .22 .29 .21 .30 .24M.17 .28C.22 .35 .32 .36 .37 .28', null, '#5a0818', .02);
}, 0, .0);

/* ---------- playing cards ----------
   The suits are the active set's six symbols, so a card is the painter that
   already exists plus a rank. 78 cards -- six suits of thirteen ranks -- whose
   rank proportions are identical to a standard deck, so blackjack's maths is
   untouched and only the depth changes, to about 1.5 decks.

   Two faces, four sets each, chosen by measurement:

     parchment #f4efe2   Card Room, The Reading, Rainbow, Acorns & Bells
     dark      #343b3a   Fruit Machine, Dreamy Nights, Desert Sunset, Elements

   Four sets fail a parchment card, and mostly not on ratio but on AREA: Fruit
   Machine peaks at 3.8:1 there with too little of the symbol clearing. Those
   symbols were drawn to glow against something dark and do not survive being
   put on paper.

   The first pass picked the LIGHTEST face each set could pass on, which put
   Dreamy Nights on #6f7a75 -- where its symbols clear 3.1:1 but pure white
   rank text reaches only 4.45:1, under the 4.5 that small text wants. Picking
   by headroom instead of lightness puts it on the dark face at 7.9:1 and
   collapses three faces into two.

   The outline is the opposite end from the face, and it is structural rather
   than decorative: a dark card on the Desert Sunset table measures 1.04:1,
   which is the same colour to the eye. With the edge it is 9.61:1 against
   every table on the floor. */
/* One card face for every set: paper.

   It was two for a while. Four sets failed a parchment card on the first
   sweep -- Fruit Machine peaked at 3.8:1 there with too little of the symbol
   clearing, because those symbols were drawn to glow against something dark
   -- so they were given a dark card instead. Playing it, the answer was that
   half the decks looked black and the paper one looked like a playing card.

   The contour fixed it rather than a compromise face. With a dark edge drawn
   round the symbol the same four sets measure 13.2, 9.3, 14.0 and 13.7
   against parchment, where they managed 3.8, 2.6, 3.3 and 5.0 bare. The
   worst set of the eight is now 9.3:1, better than any of them were on
   either face before. The room still changes with the palette, through the
   card's back. */
const CARD_SKIN = { face: '#f4efe2', edge: '#1a1f1e', ink: '#141817',
                    edgeSym: 'rgba(16,20,19,.95)',
                    metal: ['#8a5a22', '#7d868a', '#9c7312'] };   // 5.13 / 3.24 / 3.75
const cardSkin = () => CARD_SKIN;

function cardRoundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y,     x + w, y + h, r);
  g.arcTo(x + w, y + h, x,     y + h, r);
  g.arcTo(x,     y + h, x,     y,     r);
  g.arcTo(x,     y,     x + w, y,     r);
  g.closePath();
}

// rank 0=A, 1..8 = 2..9, 9..12 = 10,J,Q,K
const CARD_RANK_TEXT = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];

/* Pip layouts, the ones real cards use. Coordinates run -1..1 across the pip
   area and -1..1 down it, so the same table serves any card size.

   The first version drew one big symbol whatever the rank, on the grounds that
   pips are unreadable at 390px. That was true of the card size it was drawn
   for and stopped being true once the cards grew: a seven should look like a
   seven at a glance, which is the entire reason cards have pips. The single
   large symbol is now what marks a court card and an ace, which is also how a
   real deck does it. */
const CARD_PIPS = [
  [[0, 0]],                                                              // A
  [[0,-1],[0,1]],                                                        // 2
  [[0,-1],[0,0],[0,1]],                                                  // 3
  [[-1,-1],[1,-1],[-1,1],[1,1]],                                         // 4
  [[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],                                   // 5
  [[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]],                            // 6
  [[-1,-1],[1,-1],[0,-0.5],[-1,0],[1,0],[-1,1],[1,1]],                   // 7
  [[-1,-1],[1,-1],[0,-0.5],[-1,0],[1,0],[0,0.5],[-1,1],[1,1]],           // 8
  [[-1,-1],[1,-1],[-1,-1/3],[1,-1/3],[0,0],[-1,1/3],[1,1/3],[-1,1],[1,1]],        // 9
  [[-1,-1],[1,-1],[0,-2/3],[-1,-1/3],[1,-1/3],[-1,1/3],[1,1/3],[0,2/3],[-1,1],[1,1]] // 10
];

/* The back. A plain field read as a blank card, so it gets a lattice the way a
   real deck does -- a diagonal weave with a pip at each crossing, inside a
   double border, all drawn from the palette so it changes rooms with
   everything else. */
function paintCardBack(g, x, y, w, h, r) {
  const P = PALETTES[theme.palette] || PALETTES.classic;
  const sk = cardSkin();
  cardRoundRect(g, x, y, w, h, r);
  const bg = g.createLinearGradient(x, y, x + w, y + h);
  bg.addColorStop(0, P.table); bg.addColorStop(1, P.felt);
  g.fillStyle = bg; g.fill();
  g.strokeStyle = sk.edge; g.lineWidth = Math.max(1.5, w * .035); g.stroke();

  g.save();
  const m = w * .13;
  cardRoundRect(g, x + m, y + m * .82, w - m * 2, h - m * 1.64, r * .55);
  g.clip();
  g.strokeStyle = P.gold; g.globalAlpha = .34;
  g.lineWidth = Math.max(.7, w * .013);
  const step = w * .17;
  for (let d = -h; d < w + h; d += step) {           // the weave, both ways
    g.beginPath(); g.moveTo(x + d, y); g.lineTo(x + d + h, y + h); g.stroke();
    g.beginPath(); g.moveTo(x + d, y + h); g.lineTo(x + d + h, y); g.stroke();
  }
  g.globalAlpha = .55; g.fillStyle = P.gold;
  for (let cy = y + m; cy < y + h - m; cy += step)   // a pip at each crossing
    for (let cx = x + m * .6; cx < x + w - m * .4; cx += step) {
      g.beginPath(); g.arc(cx, cy, Math.max(.8, w * .018), 0, 7); g.fill();
    }
  g.restore();

  g.strokeStyle = P.gold; g.globalAlpha = .9;
  g.lineWidth = Math.max(1, w * .022);
  cardRoundRect(g, x + m, y + m * .82, w - m * 2, h - m * 1.64, r * .55);
  g.stroke();
  g.globalAlpha = 1;
}

/* On a parchment face the pale symbols have plenty of CONTRAST and not enough
   of it: the gold bell and the yellow triangle peak above 3:1 but only a sliver
   of them clears, which is why four sets were put on a dark card instead.

   The fix is the house rule read backwards. A dark symbol needs a bright edge;
   a bright symbol on a light card needs a dark one. Drawing the symbol a few
   times with a tight dark shadow builds a contour around whatever shape it
   happens to be, without touching the symbol's own colours -- so every set can
   have the paper card, and the ones that were banished to the dark face come
   back looking like the preview. */
function drawSymbolEdged(g, s, cx, cy, size, edge) {
  if (edge) {
    g.save();
    g.shadowColor = edge;
    g.shadowBlur = Math.max(1.6, size * .085);
    for (let i = 0; i < 3; i++) drawSymbol(g, s, cx, cy, size);
    g.restore();
  }
  drawSymbol(g, s, cx, cy, size);
}

function paintCard(g, card, x, y, w, h, faceUp) {
  const sk = cardSkin();
  const r = Math.max(3, w * 0.09);
  g.save();
  if (!faceUp) { paintCardBack(g, x, y, w, h, r); g.restore(); return; }

  cardRoundRect(g, x, y, w, h, r);
  g.fillStyle = sk.face; g.fill();
  g.strokeStyle = sk.edge; g.lineWidth = Math.max(1.5, w * .035); g.stroke();

  // J, Q and K wear the set's metal as a FRAME, not a plate behind the symbol.
  // The plate came first and was wrong: it is a background, and backgrounds in
  // this game get swept. Measured, 19 of the 24 set-and-plate combinations
  // failed 3:1 -- a black spade on bronze is the dark-on-dark mistake this
  // project has caught nine times. A rule around the edge is read against
  // nothing, so the symbol stays on the face that WAS measured.
  const mat = SPECIALMAT[theme.symbols] || SPECIALMAT.classic;
  const court = card.r >= 10;
  if (court) {
    const tone = sk.metal[card.r - 10];
    // The frame used to run straight behind the corner ranks, which made the
    // letter hard to pick out. It is now cut at both rank corners: the two
    // boxes are punched out of the clip with evenodd, so the rule simply
    // stops either side of the text instead of crossing it.
    g.save();
    g.beginPath();
    g.rect(x - 2, y - 2, w + 4, h + 4);
    // sized for the glyph, not for "10": a court card is always one letter,
    // and a cut wide enough for two broke the frame into L-shapes
    g.rect(x + w * .045, y + h * .020, w * .225, h * .195);
    g.rect(x + w * .730, y + h * .785, w * .225, h * .195);
    g.clip('evenodd');
    g.strokeStyle = tone;
    g.lineWidth = Math.max(1.4, w * .030);
    cardRoundRect(g, x + w * .105, y + h * .072, w * .79, h * .856, r * .62);
    g.stroke();
    g.lineWidth = Math.max(0.8, w * .014);
    cardRoundRect(g, x + w * .155, y + h * .106, w * .69, h * .788, r * .45);
    g.stroke();
    g.restore();
  }

  g.save();
  g.beginPath(); cardRoundRect(g, x, y, w, h, r); g.clip();
  const edge = sk.edgeSym;
  if (court || card.r === 0) {
    drawSymbolEdged(g, card.s, x + w / 2, y + h * .54, w * (court ? .60 : .66), edge);
  } else {
    // pips: the rank is readable from the face as well as the corner
    // The pip field has to sit BETWEEN the two ranks, not across them. The
    // rank occupies roughly the top 21% and the rotated one the bottom 21%,
    // so the pips live in the middle half and the four-row layouts get a
    // smaller pip so adjacent rows do not touch.
    const pips = CARD_PIPS[card.r];
    const cx = x + w * .50, cy = y + h * .50;
    const rx = w * .205, ry = h * .255;
    const size = w * (pips.length >= 9 ? .175 : pips.length >= 6 ? .205 : .255);
    for (const [px, py] of pips) drawSymbolEdged(g, card.s, cx + px * rx, cy + py * ry, size, edge);
  }
  g.restore();

  const fs = Math.max(10, Math.round(w * .24));
  g.font = '700 ' + fs + 'px ' + (mat.font || 'system-ui,sans-serif');
  g.textAlign = 'left'; g.textBaseline = 'top';
  g.fillStyle = sk.ink;
  const label = CARD_RANK_TEXT[card.r];
  g.fillText(label, x + w * .085, y + h * .042);
  g.save();                                  // and again from the other end
  g.translate(x + w - w * .085, y + h - h * .042);
  g.rotate(Math.PI);
  g.fillText(label, 0, 0);
  g.restore();
  g.restore();
}

/* ---------- the special ladder, in each set's materials ----------
   Materials only, deliberately. A BAR stays a bar and a 7 stays a 7 because
   the player this is built for plays slots: that iconography is shared
   vocabulary with every machine she has ever used, and spending it to gain
   thematic tidiness would make the ladder harder to read, not easier.

   So what changes is what the pieces are MADE of. What never changes is the
   grammar the ladder is read by -- the count (one, two, three stripes) and the
   temperature (inert, armed, gold), including the fuse ring, the breathing and
   the bomb's spark. Those say what a piece DOES, and they stay identical in
   every set so that knowing one machine means knowing all of them. */
const SPECIALMAT = {
  // the fruit machine, and the baseline every other set is a variation on
  classic: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#1b1b22', plateRim: 'rgba(232,191,90,.55)',
             stripe: '#f2e7c6', stripeInk: '#1b1b22',
             disc: ['#fff3cf', '#d19d26'], discRim: 'rgba(255,255,255,.6)', numeral: '#c21f37',
             bomb: ['#5a6069', '#272b31', '#0e1013'], collar: '#3a4047', fuse: '#c9a06a' },
  // polished silver and moonstone
  dreamy:  { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#191634', plateRim: 'rgba(203,188,232,.6)',
             stripe: '#e8e2fb', stripeInk: '#2a2250',
             disc: ['#fdfbff', '#b9a9e6'], discRim: 'rgba(255,255,255,.7)', numeral: '#4a3a8f',
             bomb: ['#6b6a8c', '#2c2a4a', '#121026'], collar: '#413e63', fuse: '#b9a9e6' },
  // bone, weathered wood and a turquoise numeral: a wanted poster, so serif
  desert:  { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#2b1712', plateRim: 'rgba(255,179,107,.6)',
             stripe: '#f2e3c8', stripeInk: '#4a2a16',
             disc: ['#fff0d6', '#d98b3c'], discRim: 'rgba(255,224,180,.7)', numeral: '#146b6b',
             bomb: ['#6e5a4a', '#33231a', '#140d08'], collar: '#4a3425', fuse: '#d9a05a' },
  // lacquer and brass, and the red off a playing card
  casino:  { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#14141b', plateRim: 'rgba(240,207,114,.6)',
             stripe: '#faf7f0', stripeInk: '#14141b',
             disc: ['#fff6d8', '#e0b43a'], discRim: 'rgba(255,255,255,.75)', numeral: '#b81832',
             bomb: ['#5e636c', '#23262c', '#0b0d10'], collar: '#383c44', fuse: '#d8b267' },
  // dark walnut, gold leaf and parchment, with the numeral in ink red; serif,
  // because a sans 7 on a parchment stripe reads as a road sign
  tarot:   { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#241607', plateRim: 'rgba(201,164,76,.8)',
             stripe: '#efe0bd', stripeInk: '#3a2408',
             disc: ['#f7e9c4', '#c08b2e'], discRim: 'rgba(255,236,190,.7)', numeral: '#8c1420',
             bomb: ['#5f5349', '#2a211a', '#100b07'], collar: '#3d3127', fuse: '#c9a44c' },
  // a printed ticket: white card, black ink, deliberately neutral so it does
  // not take sides with any of the six hues it sits among
  rainbow: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#1f2328', plateRim: 'rgba(240,244,248,.6)',
             stripe: '#ffffff', stripeInk: '#1f2328',
             disc: ['#ffffff', '#c6d0da'], discRim: 'rgba(255,255,255,.8)', numeral: '#e0434f',
             bomb: ['#6a737c', '#2b3137', '#0e1114'], collar: '#3a4249', fuse: '#cfd8e0' },
  // forged iron and ember, which is the set's own vocabulary
  element: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#19242c', plateRim: 'rgba(143,198,232,.65)',
             stripe: '#dce8f0', stripeInk: '#16222a',
             disc: ['#ffe2a8', '#e0761f'], discRim: 'rgba(255,214,150,.75)', numeral: '#27343d',
             bomb: ['#6a7680', '#232d35', '#0c1216'], collar: '#37434d', fuse: '#e0a05a' },
  // woodcut: inked paper and dark timber, as the old decks were printed
  german:  { font: 'ui-serif,Georgia,\"Times New Roman\",serif',
             plate: '#20240f', plateRim: 'rgba(199,163,90,.7)',
             stripe: '#f0ead2', stripeInk: '#2a2a10',
             disc: ['#fbf2cd', '#c79a2e'], discRim: 'rgba(255,245,205,.7)', numeral: '#9c1f22',
             bomb: ['#62604a', '#2b2a1c', '#111108'], collar: '#3e3c2a', fuse: '#c7a35a' },
  // black lacquer and gold leaf, with the cards' vermilion for the numeral
  hanafuda:{ font: 'ui-serif,Georgia,\"Times New Roman\",serif',
             plate: '#191113', plateRim: 'rgba(232,184,74,.75)',
             stripe: '#f7efdc', stripeInk: '#241416',
             disc: ['#fdf3d4', '#d9a42a'], discRim: 'rgba(255,243,210,.75)', numeral: '#b81f1a',
             bomb: ['#5c5450', '#272022', '#0f0b0c'], collar: '#3b3234', fuse: '#d9a42a' },
  // pewter and bone, with a blood numeral
  goth:    { font: 'ui-serif,Georgia,\"Times New Roman\",serif',
             plate: '#191322', plateRim: 'rgba(185,194,204,.65)',
             stripe: '#ece6ea', stripeInk: '#1e1726',
             disc: ['#f4f0f6', '#9aa0ae'], discRim: 'rgba(240,236,246,.7)', numeral: '#9e1620',
             bomb: ['#5a5560', '#262230', '#0e0c13'], collar: '#3a3444', fuse: '#b9c2cc' },
  // painted wood and enamel, the way a seed packet or a market sign is
  veg:     { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#20301c', plateRim: 'rgba(240,192,74,.7)',
             stripe: '#f6f2de', stripeInk: '#22311c',
             disc: ['#fff6cf', '#e0a420'], discRim: 'rgba(255,250,220,.7)', numeral: '#c8321f',
             bomb: ['#5f6356', '#2a2d24', '#101209'], collar: '#3c4034', fuse: '#c8a24a' },
  // painted tin and snow, with a ribbon-red numeral
  xmas:    { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#15301f', plateRim: 'rgba(217,228,236,.7)',
             stripe: '#fbfaf6', stripeInk: '#16321f',
             disc: ['#ffffff', '#b7c6d2'], discRim: 'rgba(255,255,255,.8)', numeral: '#c01f2e',
             bomb: ['#5d6660', '#252c28', '#0d110f'], collar: '#38413c', fuse: '#d9e4ec' },
  // walnut and linen, embroidered in rose
  sewing:  { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#2a1a11', plateRim: 'rgba(242,179,189,.65)',
             stripe: '#f7eee0', stripeInk: '#3a2417',
             disc: ['#fff7ea', '#d8b48a'], discRim: 'rgba(255,246,232,.75)', numeral: '#a82750',
             bomb: ['#665a54', '#2d2521', '#120e0c'], collar: '#40352f', fuse: '#f2b3bd' },
  // patent leather and pearl
  dressup: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#3a0c2b', plateRim: 'rgba(255,159,210,.75)',
             stripe: '#fff3fa', stripeInk: '#5a0f3f',
             disc: ['#ffffff', '#f0b2d3'], discRim: 'rgba(255,255,255,.8)', numeral: '#c9166f',
             bomb: ['#6b5563', '#2f1f2a', '#130a10'], collar: '#432e3c', fuse: '#ff9fd2' },
  // typed on an index card
  office:  { font: 'ui-monospace,Menlo,Consolas,monospace',
             plate: '#232a31', plateRim: 'rgba(242,212,138,.65)',
             stripe: '#fbf8ea', stripeInk: '#232a31',
             disc: ['#fffbe9', '#dcc07a'], discRim: 'rgba(255,250,230,.75)', numeral: '#b3132b',
             bomb: ['#5d656c', '#252b31', '#0d1013'], collar: '#3a4249', fuse: '#f2d48a' },
  // a bakery box: chocolate, butter-cream and raspberry
  bakery:  { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#2c150d', plateRim: 'rgba(255,231,174,.7)',
             stripe: '#fff6e2', stripeInk: '#3a1c10',
             disc: ['#fffaf0', '#f0c98a'], discRim: 'rgba(255,250,236,.8)', numeral: '#c21f56',
             bomb: ['#68564c', '#2e211b', '#120b08'], collar: '#42322a', fuse: '#ffe7ae' },
  // rose gold and card
  love:    { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#3a0c1c', plateRim: 'rgba(251,198,164,.75)',
             stripe: '#fff5f2', stripeInk: '#5a0f26',
             disc: ['#fff6f0', '#efb397'], discRim: 'rgba(255,246,240,.8)', numeral: '#b50f36',
             bomb: ['#6a565b', '#2e2024', '#130b0d'], collar: '#443136', fuse: '#fbc6a4' },
  // sugar-paper pastels
  easter: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#2f1547', plateRim: 'rgba(255,233,140,.7)',
             stripe: '#fffbea', stripeInk: '#3a1a57',
             disc: ['#ffffff', '#d8c2ee'], discRim: 'rgba(255,255,255,.75)', numeral: '#b8175a',
             bomb: ['#64586c', '#2a2230', '#110d15'], collar: '#3f3548', fuse: '#ffe98c' },
  // a stamped collar tag
  pets: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#2e1a0c', plateRim: 'rgba(255,220,166,.7)',
             stripe: '#fff4e0', stripeInk: '#3d200c',
             disc: ['#fff8ea', '#e0b26a'], discRim: 'rgba(255,255,255,.75)', numeral: '#24507a',
             bomb: ['#66574a', '#2c231b', '#120d09'], collar: '#40342a', fuse: '#ffdca6' },
  // a parade poster
  july: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#101a40', plateRim: 'rgba(243,246,252,.7)',
             stripe: '#ffffff', stripeInk: '#16224f',
             disc: ['#ffffff', '#b9c6ea'], discRim: 'rgba(255,255,255,.75)', numeral: '#b0162b',
             bomb: ['#585f74', '#23283a', '#0c0f18'], collar: '#353b4f', fuse: '#f3f6fc' },
  // pewter and linen on a walnut table
  thanks: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#2a170b', plateRim: 'rgba(255,200,92,.7)',
             stripe: '#fdf3dc', stripeInk: '#3a200f',
             disc: ['#fff6dc', '#d99a34'], discRim: 'rgba(255,255,255,.75)', numeral: '#74102a',
             bomb: ['#665747', '#2c231a', '#120d08'], collar: '#403429', fuse: '#ffc85c' },
  // a painted garden sign
  yard: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#17351a', plateRim: 'rgba(255,224,102,.7)',
             stripe: '#fffdf0', stripeInk: '#1c3a1a',
             disc: ['#fffbe0', '#efc02c'], discRim: 'rgba(255,255,255,.75)', numeral: '#174f70',
             bomb: ['#596356', '#242c23', '#0d110c'], collar: '#374136', fuse: '#ffe066' },
  // a bone-white label on a black bottle
  hween: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#1c0f30', plateRim: 'rgba(196,245,98,.7)',
             stripe: '#f7f3e4', stripeInk: '#24123f',
             disc: ['#ffe9c8', '#f08a1c'], discRim: 'rgba(255,255,255,.75)', numeral: '#4a1a78',
             bomb: ['#5d5668', '#26202f', '#0e0b13'], collar: '#393144', fuse: '#c4f562' },
  // sailcloth and brass
  sea: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#08283a', plateRim: 'rgba(165,242,232,.7)',
             stripe: '#fdf7e8', stripeInk: '#0b3a50',
             disc: ['#f4fffd', '#8fd0cc'], discRim: 'rgba(255,255,255,.75)', numeral: '#a82c1a',
             bomb: ['#566870', '#212c32', '#0b1114'], collar: '#33424a', fuse: '#a5f2e8' },
  // a gig poster
  music: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#17171f', plateRim: 'rgba(141,238,255,.7)',
             stripe: '#ffffff', stripeInk: '#17171f',
             disc: ['#ffffff', '#a9b8ea'], discRim: 'rgba(255,255,255,.75)', numeral: '#d3227f',
             bomb: ['#5c5c6e', '#24242f', '#0d0d13'], collar: '#383846', fuse: '#8deeff' },
  // typed on the green screen's own casing
  retro: { font: 'ui-monospace,Menlo,Consolas,monospace',
             plate: '#0a2415', plateRim: 'rgba(141,255,166,.7)',
             stripe: '#f3ecd8', stripeInk: '#0e311e',
             disc: ['#f7f1e0', '#c4b48e'], discRim: 'rgba(255,255,255,.75)', numeral: '#1d4a30',
             bomb: ['#5f5a4c', '#29261e', '#100e0a'], collar: '#3c382d', fuse: '#8dffa6' },
  // a cafe menu board
  bfast: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#1f3654', plateRim: 'rgba(255,233,160,.7)',
             stripe: '#fffaf0', stripeInk: '#24405f',
             disc: ['#fffbe8', '#f0c14a'], discRim: 'rgba(255,255,255,.75)', numeral: '#c02a20',
             bomb: ['#5f625f', '#272b2c', '#0f1112'], collar: '#3a3f40', fuse: '#ffe9a0' },
  // pit-board white and yellow
  racing: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#17181c', plateRim: 'rgba(255,227,74,.7)',
             stripe: '#ffffff', stripeInk: '#17181c',
             disc: ['#ffffff', '#c3cad4'], discRim: 'rgba(255,255,255,.75)', numeral: '#b81424',
             bomb: ['#62666e', '#26292e', '#0d0e11'], collar: '#3b3f46', fuse: '#ffe34a' },
  // a painted seed-merchant's sign
  farm: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#4a150d', plateRim: 'rgba(255,233,166,.7)',
             stripe: '#fffaea', stripeInk: '#4a150d',
             disc: ['#fff8e0', '#e0b04a'], discRim: 'rgba(255,255,255,.75)', numeral: '#2d6a24',
             bomb: ['#625a50', '#2a241e', '#110e0b'], collar: '#3d362f', fuse: '#ffe9a6' },
  // an engraved invitation
  newyear: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#17162f', plateRim: 'rgba(255,217,104,.7)',
             stripe: '#fff8e2', stripeInk: '#1b1a3c',
             disc: ['#fffaf0', '#e6c05c'], discRim: 'rgba(255,255,255,.75)', numeral: '#b01f78',
             bomb: ['#5c5a70', '#252433', '#0d0d15'], collar: '#393748', fuse: '#ffe08a' },
  // gesso and charcoal
  studio: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#22272e', plateRim: 'rgba(255,220,146,.7)',
             stripe: '#fdfaf2', stripeInk: '#22272e',
             disc: ['#ffffff', '#dcc7d6'], discRim: 'rgba(255,255,255,.75)', numeral: '#1a62bd',
             bomb: ['#62606a', '#28272e', '#0f0e12'], collar: '#3d3b44', fuse: '#ffdc92' },
  // a pub sign
  stpat: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#0b3d22', plateRim: 'rgba(255,217,104,.7)',
             stripe: '#fffbe6', stripeInk: '#0b3d22',
             disc: ['#fff8d8', '#f0bd3a'], discRim: 'rgba(255,255,255,.75)', numeral: '#0f6b3a',
             bomb: ['#586358', '#242c25', '#0d110e'], collar: '#374038', fuse: '#ffd968' },
  // branded wood
  camping: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#4a2a12', plateRim: 'rgba(255,196,120,.75)',
             stripe: '#fdf0d0', stripeInk: '#4a2a12',
             disc: ['#fff6dc', '#dba55a'], discRim: 'rgba(255,255,255,.7)', numeral: '#a8350f',
             bomb: ['#5f6656', '#2a2f24', '#10130d'], collar: '#3d4335', fuse: '#ffb866' },
  // icing on a party plate
  bday: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#5a1f86', plateRim: 'rgba(255,229,102,.8)',
             stripe: '#fff9ff', stripeInk: '#5a1f86',
             disc: ['#fffdf0', '#ffc94a'], discRim: 'rgba(255,255,255,.8)', numeral: '#c81e6a',
             bomb: ['#66587a', '#2d2440', '#120d1c'], collar: '#433658', fuse: '#ffe566' },
  // a card in the bouquet
  flower: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#1f5a3e', plateRim: 'rgba(255,188,214,.8)', stripe: '#fff6f9', stripeInk: '#1f5a3e',
             disc: ['#fff9fb', '#ff9cc4'], discRim: 'rgba(255,255,255,.8)', numeral: '#8a1f58',
             bomb: ['#58665e', '#252e29', '#0d1210'], collar: '#38463e', fuse: '#ffbcd6' },
  // painted driftwood
  beach: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#0f5a78', plateRim: 'rgba(255,241,163,.8)', stripe: '#fffaf0', stripeInk: '#0f5a78',
             disc: ['#fffbe0', '#ffc64a'], discRim: 'rgba(255,255,255,.8)', numeral: '#c23c0a',
             bomb: ['#5a6670', '#262d34', '#0d1115'], collar: '#3a454e', fuse: '#fff1a3' },
  // a fairground sign
  fair: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#a81c28', plateRim: 'rgba(255,220,79,.85)', stripe: '#fff8e4', stripeInk: '#8a101c',
             disc: ['#fffbe0', '#ffc832'], discRim: 'rgba(255,255,255,.8)', numeral: '#1c3f8f',
             bomb: ['#5e5870', '#282438', '#0f0d18'], collar: '#3d3850', fuse: '#ffdc4f' },
  // chalk on slate
  school: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#17362c', plateRim: 'rgba(255,242,192,.8)', stripe: '#fdfdf6', stripeInk: '#17362c',
             disc: ['#fffdf0', '#ffcf3a'], discRim: 'rgba(255,255,255,.8)', numeral: '#c21d30',
             bomb: ['#5a635f', '#262c2a', '#0e1110'], collar: '#3a4340', fuse: '#fff2c0' },
  // a trail sign
  woods: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#5a3416', plateRim: 'rgba(255,201,174,.8)', stripe: '#fff6e6', stripeInk: '#5a3416',
             disc: ['#fff8e6', '#f0a878'], discRim: 'rgba(255,255,255,.8)', numeral: '#8f2413',
             bomb: ['#5c6660', '#272e2a', '#0e1210'], collar: '#3b4540', fuse: '#ffc9ae' },
  // a museum label
  dino: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#7a3208', plateRim: 'rgba(255,229,138,.85)', stripe: '#fffaee', stripeInk: '#6a2a06',
             disc: ['#fffbe0', '#f7b62e'], discRim: 'rgba(255,255,255,.8)', numeral: '#14532d',
             bomb: ['#645c54', '#2c2723', '#120f0d'], collar: '#433c36', fuse: '#ffe58a' },
  // a mission patch
  space: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#1d2c78', plateRim: 'rgba(166,236,255,.85)', stripe: '#f6faff', stripeInk: '#1d2c78',
             disc: ['#fffbe8', '#ff9a4a'], discRim: 'rgba(255,255,255,.8)', numeral: '#1d2c78',
             bomb: ['#5e6478', '#272b3a', '#0d0f18'], collar: '#3c4256', fuse: '#a6ecff' },
  // burnt into a plank
  pirate: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#7a1420', plateRim: 'rgba(255,215,102,.9)', stripe: '#fff3d0', stripeInk: '#6a0e1a',
             disc: ['#fff6c8', '#f2b62c'], discRim: 'rgba(255,255,255,.8)', numeral: '#7a1420',
             bomb: ['#5a5f66', '#25282d', '#0d0e11'], collar: '#393d44', fuse: '#ffd766' },
  // a banner over the gate
  castle: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#5a1f86', plateRim: 'rgba(255,220,128,.9)', stripe: '#fffaf0', stripeInk: '#4a166e',
             disc: ['#fff8d8', '#f0ba38'], discRim: 'rgba(255,255,255,.8)', numeral: '#5a1f86',
             bomb: ['#62606a', '#29282e', '#0f0e12'], collar: '#3f3d46', fuse: '#ffdc80' },
  // a woven label
  winter: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#a01c30', plateRim: 'rgba(255,255,255,.85)', stripe: '#fffaf4', stripeInk: '#8a1226',
             disc: ['#ffffff', '#a8dcf6'], discRim: 'rgba(255,255,255,.85)', numeral: '#a01c30',
             bomb: ['#58657a', '#252c38', '#0d1016'], collar: '#3a4454', fuse: '#ffe0ac' },
  // a painted shop sign
  garage: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#c02432', plateRim: 'rgba(255,255,255,.88)', stripe: '#ffffff', stripeInk: '#a01424',
             disc: ['#ffffff', '#ffc04a'], discRim: 'rgba(255,255,255,.8)', numeral: '#c02432',
             bomb: ['#5f6a7c', '#272d38', '#0d1015'], collar: '#3b4554', fuse: '#ffb84a' },
  // a cast number plate
  train: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#1c5a44', plateRim: 'rgba(248,210,122,.92)', stripe: '#fff6dc', stripeInk: '#123f30',
             disc: ['#fff8d8', '#f0ba38'], discRim: 'rgba(255,255,255,.8)', numeral: '#1c5a44',
             bomb: ['#5c6460', '#262b29', '#0d0f0e'], collar: '#3a423f', fuse: '#f8d27a' },
  // a camp road sign
  upnorth: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#0f5088', plateRim: 'rgba(255,255,255,.88)', stripe: '#fffaf0', stripeInk: '#0b3e6c',
             disc: ['#fffbe8', '#ffb866'], discRim: 'rgba(255,255,255,.8)', numeral: '#0f5088',
             bomb: ['#566672', '#242d35', '#0c1014'], collar: '#38444e', fuse: '#ffd09a' },
  // a candy wrapper
  candy: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#b81c68', plateRim: 'rgba(255,255,255,.9)', stripe: '#ffffff', stripeInk: '#98104e',
             disc: ['#ffffff', '#9af0d0'], discRim: 'rgba(255,255,255,.8)', numeral: '#a8145c',
             bomb: ['#6a5a7c', '#2e2438', '#110c16'], collar: '#463a54', fuse: '#a8ffdc' },
  // stencilled on a crate
  safari: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#5a3a10', plateRim: 'rgba(255,215,106,.9)', stripe: '#fff4cc', stripeInk: '#4a2c08',
             disc: ['#fff6c8', '#f2a62c'], discRim: 'rgba(255,255,255,.8)', numeral: '#5a3a10',
             bomb: ['#64605a', '#2b2925', '#100f0d'], collar: '#423f39', fuse: '#ffd76a' },
  // a gilt title on a spine
  nook: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#6a1c34', plateRim: 'rgba(255,207,138,.92)', stripe: '#fff6e4', stripeInk: '#541226',
             disc: ['#fff8e0', '#f0b860'], discRim: 'rgba(255,255,255,.8)', numeral: '#6a1c34',
             bomb: ['#5e5a62', '#28262c', '#0e0d10'], collar: '#3e3b43', fuse: '#ffcf8a' },
  // a chrome-edged menu board
  diner: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#c81c34', plateRim: 'rgba(255,255,255,.92)', stripe: '#ffffff', stripeInk: '#a01228',
             disc: ['#ffffff', '#8ae4d8'], discRim: 'rgba(255,255,255,.8)', numeral: '#b8142c',
             bomb: ['#5c6670', '#262c33', '#0d1013'], collar: '#3a434c', fuse: '#ffeeb0' },
  // a title card
  movie: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#2a2f4a', plateRim: 'rgba(255,226,138,.92)', stripe: '#fff6dc', stripeInk: '#1e2238',
             disc: ['#fff8dc', '#f2c24a'], discRim: 'rgba(255,255,255,.8)', numeral: '#7a1238',
             bomb: ['#5c5c74', '#25263a', '#0c0d16'], collar: '#3a3b52', fuse: '#ffe28a' },
  // a painted trail marker
  jungle: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#1f6a34', plateRim: 'rgba(255,226,90,.9)', stripe: '#fbffe8', stripeInk: '#144a22',
             disc: ['#fdffd8', '#ffc42c'], discRim: 'rgba(255,255,255,.8)', numeral: '#1c5a2c',
             bomb: ['#566258', '#242c26', '#0c100d'], collar: '#384239', fuse: '#ffe25a' },
  // cut into the lintel
  egypt: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#1c3c94', plateRim: 'rgba(255,220,102,.95)', stripe: '#fff0c0', stripeInk: '#142c70',
             disc: ['#fff6c8', '#f0b42c'], discRim: 'rgba(255,255,255,.8)', numeral: '#1c3c94',
             bomb: ['#625c50', '#2b2822', '#100e0b'], collar: '#443f34', fuse: '#ffdc66' },
  // a site notice
  build: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#e0600c', plateRim: 'rgba(20,24,31,.85)', stripe: '#fff8e0', stripeInk: '#a83c02',
             disc: ['#fff8c0', '#ffc81c'], discRim: 'rgba(255,255,255,.8)', numeral: '#a83c02',
             bomb: ['#5c6470', '#262b33', '#0d0f13'], collar: '#3b424d', fuse: '#ffe34a' },
  // a sign on a bedroom door
  monster: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#6a34d0', plateRim: 'rgba(192,255,102,.9)', stripe: '#fbffe8', stripeInk: '#4c1ea8',
             disc: ['#f8ffe0', '#a8f04a'], discRim: 'rgba(255,255,255,.8)', numeral: '#4c1ea8',
             bomb: ['#5e5878', '#282440', '#0e0c18'], collar: '#3e395a', fuse: '#c0ff66' },
  // a neon sign
  bowl: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#c41c8c', plateRim: 'rgba(255,154,226,.95)', stripe: '#fff4fc', stripeInk: '#8c1064',
             disc: ['#fff4fc', '#ff9ae2'], discRim: 'rgba(255,255,255,.8)', numeral: '#9c1470',
             bomb: ['#5a5e80', '#242744', '#0c0d1a'], collar: '#3a3d5c', fuse: '#ff9ae2' },
  // a stamped data plate
  robot: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#1c4a68', plateRim: 'rgba(116,255,230,.9)', stripe: '#f4fbff', stripeInk: '#12344c',
             disc: ['#f4ffff', '#6ae8d4'], discRim: 'rgba(255,255,255,.8)', numeral: '#123c54',
             bomb: ['#5a6678', '#252d39', '#0c1016'], collar: '#3a4554', fuse: '#74ffe6' },
  // an enamel door sign
  bath: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#1a6ea0', plateRim: 'rgba(255,255,255,.92)', stripe: '#ffffff', stripeInk: '#0e4c74',
             disc: ['#ffffff', '#ffdf5a'], discRim: 'rgba(255,255,255,.8)', numeral: '#0e5480',
             bomb: ['#5a6474', '#262c38', '#0d1015'], collar: '#3b4350', fuse: '#ffec7a' },
  // a brass nameplate
  noir: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#5a1c1c', plateRim: 'rgba(255,210,122,.95)', stripe: '#fff2d4', stripeInk: '#401010',
             disc: ['#fff4d0', '#e8ac48'], discRim: 'rgba(255,255,255,.8)', numeral: '#5a1c1c',
             bomb: ['#5e5c5a', '#282726', '#0e0e0d'], collar: '#403e3c', fuse: '#ffd27a' },
  // a warning label
  lab: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#3c8a14', plateRim: 'rgba(180,255,90,.95)', stripe: '#fbffe8', stripeInk: '#245a08',
             disc: ['#fbffe0', '#a4f03c'], discRim: 'rgba(255,255,255,.8)', numeral: '#2c6a0a',
             bomb: ['#605868', '#2a242e', '#100c12'], collar: '#443c4a', fuse: '#b4ff5a' },
  // a name sewn in the corner
  quilt: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#0c5c66', plateRim: 'rgba(255,210,122,.95)', stripe: '#fff6e4', stripeInk: '#0a444c',
             disc: ['#fffaf0', '#ffcf86'], discRim: 'rgba(255,255,255,.8)', numeral: '#b01c4c',
             bomb: ['#665a56', '#2e2522', '#120d0b'], collar: '#443833', fuse: '#ffd27a' },
  // enamel off the old stove on the porch
  quilt2: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#8a2430', plateRim: 'rgba(255,220,140,.95)', stripe: '#fff8ea', stripeInk: '#6a1822',
             disc: ['#f4f9ff', '#a8ccf4'], discRim: 'rgba(255,255,255,.85)', numeral: '#23306c',
             bomb: ['#5a5c6a', '#282a34', '#0e0f14'], collar: '#3e404c', fuse: '#ffdc8c' },
  // honey and cider
  quilt3: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#5a2050', plateRim: 'rgba(255,216,106,.95)', stripe: '#fff6d8', stripeInk: '#48163e',
             disc: ['#fffae0', '#ffc848'], discRim: 'rgba(255,255,255,.85)', numeral: '#a8281c',
             bomb: ['#66584e', '#2e241e', '#120c0a'], collar: '#44382e', fuse: '#ffd86a' },
  // silver thread
  quilt4: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#38349c', plateRim: 'rgba(255,220,140,.95)', stripe: '#f8f8ff', stripeInk: '#26227a',
             disc: ['#ffffff', '#c4c8f0'], discRim: 'rgba(255,255,255,.9)', numeral: '#5c22a4',
             bomb: ['#5c5a70', '#292838', '#0e0e16'], collar: '#403e52', fuse: '#ffdc8c' },
  // lettering off a penny dreadful
  horror: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#6a1040', plateRim: 'rgba(255,190,106,.92)', stripe: '#fff4e0', stripeInk: '#4c0a2c',
             disc: ['#fff4d8', '#ffa84a'], discRim: 'rgba(255,255,255,.8)', numeral: '#6a1040',
             bomb: ['#585e5a', '#252a27', '#0d0f0e'], collar: '#3a413d', fuse: '#ffbe6a' },
  // doily and carnival glass
  gran: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#7a1c30', plateRim: 'rgba(255,216,140,.92)', stripe: '#fff4e2', stripeInk: '#5a1020',
             disc: ['#fff6dc', '#f0b848'], discRim: 'rgba(255,255,255,.85)', numeral: '#a01c34',
             bomb: ['#6e5a50', '#33261f', '#140d0a'], collar: '#4a382e', fuse: '#f0c060' },
  // floss on cloth
  xst: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#2a4c84', plateRim: 'rgba(255,228,160,.92)', stripe: '#fdf8ea', stripeInk: '#1c3868',
             disc: ['#fffdf0', '#e8d098'], discRim: 'rgba(255,255,255,.85)', numeral: '#b01830',
             bomb: ['#5c6470', '#292e38', '#0e1116'], collar: '#3e4652', fuse: '#f2cc7a' },
  // lit from behind
  neon: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#1a0a30', plateRim: 'rgba(255,74,180,.95)', stripe: '#2affe0', stripeInk: '#120624',
             disc: ['#fff0fa', '#ff6ac0'], discRim: 'rgba(255,255,255,.85)', numeral: '#6a0c60',
             bomb: ['#54466c', '#231a34', '#0a0612'], collar: '#38294e', fuse: '#4af0ff' },
  // a painted crate
  fruit2: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#2c6a2a', plateRim: 'rgba(255,220,110,.92)', stripe: '#fff6dc', stripeInk: '#1c4a1a',
             disc: ['#fff4c8', '#ffb42c'], discRim: 'rgba(255,255,255,.85)', numeral: '#b81c2c',
             bomb: ['#6a5c40', '#302814', '#120e06'], collar: '#4a3e24', fuse: '#ffc84a' },
  // cards and tea things
  wonder: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#4a1c80', plateRim: 'rgba(255,214,100,.95)', stripe: '#fff8ea', stripeInk: '#36105e',
             disc: ['#fffbe0', '#ffcc3c'], discRim: 'rgba(255,255,255,.85)', numeral: '#b8142e',
             bomb: ['#605878', '#2a243c', '#0f0c18'], collar: '#403858', fuse: '#ffce5a' },
  // bark and eggshell
  birds: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#1c5470', plateRim: 'rgba(255,214,120,.92)', stripe: '#f4faf4', stripeInk: '#0e3a50',
             disc: ['#f8fff4', '#a8dcec'], discRim: 'rgba(255,255,255,.85)', numeral: '#a81c2c',
             bomb: ['#5a625c', '#28302c', '#0d120f'], collar: '#3c4842', fuse: '#ffc85a' },
  // tin tray and steel shot
  tackle: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#1c4a3c', plateRim: 'rgba(255,170,90,.92)', stripe: '#f4f8ec', stripeInk: '#0e3026',
             disc: ['#ffffff', '#b4c8d4'], discRim: 'rgba(255,255,255,.85)', numeral: '#b02018',
             bomb: ['#5c686c', '#283034', '#0c1012'], collar: '#3c4a4e', fuse: '#ff9a4a' },
  // leaded, with the sun behind it
  glass: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#241c40', plateRim: 'rgba(255,206,90,.95)', stripe: '#ffe9a8', stripeInk: '#1c1434',
             disc: ['#fff6c0', '#f0a01c'], discRim: 'rgba(255,255,255,.85)', numeral: '#7a1050',
             bomb: ['#565064', '#24202e', '#0b0910'], collar: '#3a3446', fuse: '#f8c84a' },
  // purple, green and gold
  mardi: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#5a148a', plateRim: 'rgba(255,214,70,.95)', stripe: '#fff4c0', stripeInk: '#43106a',
             disc: ['#fff8c8', '#ffc420'], discRim: 'rgba(255,255,255,.85)', numeral: '#0c6a34',
             bomb: ['#64586c', '#2c2434', '#100c14'], collar: '#443850', fuse: '#ffd03a' },
  // carved wood by torchlight
  tiki: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#6a2c10', plateRim: 'rgba(255,190,80,.95)', stripe: '#fff0cc', stripeInk: '#481a06',
             disc: ['#fff0c0', '#ffa830'], discRim: 'rgba(255,255,255,.85)', numeral: '#a81838',
             bomb: ['#66503c', '#2e2014', '#110a05'], collar: '#48341f', fuse: '#ffb43a' },
  // red enamel and black bakeware
  kitch: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#b02430', plateRim: 'rgba(255,240,220,.92)', stripe: '#fdfdf6', stripeInk: '#8a1420',
             disc: ['#ffffff', '#c4d4d8'], discRim: 'rgba(255,255,255,.85)', numeral: '#b02430',
             bomb: ['#5a5e64', '#282b30', '#0d0f11'], collar: '#3c4046', fuse: '#ffd25a' },
  // white cotton, blue sky
  laund: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#1c5aa8', plateRim: 'rgba(255,255,255,.92)', stripe: '#ffffff', stripeInk: '#0e3a78',
             disc: ['#ffffff', '#a8d8f8'], discRim: 'rgba(255,255,255,.85)', numeral: '#6a2ab0',
             bomb: ['#5e6a7a', '#28323e', '#0d1218'], collar: '#3e4c5c', fuse: '#ffe07a' },
  // iron, oak and a gold rim
  viking: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#5a1814', plateRim: 'rgba(230,180,90,.95)', stripe: '#f0e2c4', stripeInk: '#401008',
             disc: ['#fff0c8', '#d8a040'], discRim: 'rgba(255,255,255,.85)', numeral: '#7a1410',
             bomb: ['#5c666e', '#2a3238', '#0e1216'], collar: '#404a52', fuse: '#f0b04a' },
  // blue linen and terracotta floss
  xst2: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#8a3a1c', plateRim: 'rgba(255,228,160,.92)', stripe: '#f4f8ff', stripeInk: '#6a2810',
             disc: ['#f6faff', '#a8c8f0'], discRim: 'rgba(255,255,255,.85)', numeral: '#8a3a1c',
             bomb: ['#5c6474', '#292e3a', '#0e1118'], collar: '#3e4656', fuse: '#ffd884' },
  // blaze orange and gun steel
  deer: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#c84a04', plateRim: 'rgba(255,226,170,.95)', stripe: '#fff4e0', stripeInk: '#6a2400',
             disc: ['#fff6d0', '#f0b03c'], discRim: 'rgba(255,255,255,.85)', numeral: '#a82410',
             bomb: ['#5e646c', '#2a2f36', '#0d0f13'], collar: '#40464e', fuse: '#ff9a3c' },
  // deep water and a yellow stripe
  st_mi: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#123a80', plateRim: 'rgba(255,216,74,.95)', stripe: '#ffe27a', stripeInk: '#0e2c64',
             disc: ['#fff8d8', '#ffcc3a'], discRim: 'rgba(255,255,255,.85)', numeral: '#123a80',
             bomb: ['#56667e', '#262f40', '#0d121a'], collar: '#3a4658', fuse: '#ffd84a' },
  // scarlet and polished nut
  st_oh: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#a01828', plateRim: 'rgba(255,232,190,.95)', stripe: '#fff6e4', stripeInk: '#6a0c18',
             disc: ['#fff4dc', '#d89a58'], discRim: 'rgba(255,255,255,.85)', numeral: '#7a2c0c',
             bomb: ['#665a52', '#302420', '#120c0a'], collar: '#4a3a32', fuse: '#ffc86a' },
  // checkered flag and brick
  st_in: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#1c2c7a', plateRim: 'rgba(255,222,110,.95)', stripe: '#ffffff', stripeInk: '#141e58',
             disc: ['#ffffff', '#ffc83a'], discRim: 'rgba(255,255,255,.85)', numeral: '#1c2c7a',
             bomb: ['#5c5e6a', '#262832', '#0c0d12'], collar: '#3e4050', fuse: '#ffd84a' },
  // limestone and lake blue
  st_il: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#14407c', plateRim: 'rgba(255,214,120,.95)', stripe: '#eef6ff', stripeInk: '#0c2c5c',
             disc: ['#f8fcff', '#9cc8f0'], discRim: 'rgba(255,255,255,.85)', numeral: '#b81c2c',
             bomb: ['#586478', '#263044', '#0c121c'], collar: '#3a465c', fuse: '#ffce6a' },
  // barn red and cheddar
  st_wi: { font: 'ui-serif,Georgia,"Times New Roman",serif',
             plate: '#9c1c18', plateRim: 'rgba(255,220,90,.95)', stripe: '#ffe98a', stripeInk: '#6a0e0a',
             disc: ['#fff8c8', '#ffc42c'], discRim: 'rgba(255,255,255,.85)', numeral: '#8c1410',
             bomb: ['#64584e', '#2e2620', '#110d09'], collar: '#483c32', fuse: '#ffd03a' },
  // pine, birch and ice
  st_mn: { font: 'ui-sans-serif,system-ui,sans-serif',
             plate: '#14524a', plateRim: 'rgba(220,246,255,.95)', stripe: '#f4fcff', stripeInk: '#0c3a34',
             disc: ['#ffffff', '#a8daf0'], discRim: 'rgba(255,255,255,.85)', numeral: '#14529c',
             bomb: ['#566a70', '#243438', '#0b1214'], collar: '#384a50', fuse: '#ffe08a' }
};
const smat = () => SPECIALMAT[theme.symbols] || SPECIALMAT.classic;

function drawSpecial(g, kind, cx, cy, u, at) {   // at: a fixed moment, for a painted copy
  const M = smat();
  g.save(); g.translate(cx, cy);
  // Three readings, so a glance tells you what a piece will do:
  //   armed  (Double, Triple) -- hot, quick, with a ring going off like a fuse
  //   gold   (Lucky 7, 777)   -- the event pieces, calm and valuable
  //   inert  (Single)         -- cool and faint, a part rather than a charge
  const armed = kind === 'bar2' || kind === 'bar3' || kind === 'bomb';
  const inert = kind === 'bar1';
  const period = armed ? 820 : 1600;
  const t = ((at === undefined ? performance.now() : at) % period) / period;
  const pulse = .5 + .5 * Math.sin(t * Math.PI * 2);

  const ring = g.createRadialGradient(0, 0, u * .24, 0, 0, u * .54);
  if (armed) {
    ring.addColorStop(0, 'rgba(255,146,46,' + (.34 + pulse * .40).toFixed(3) + ')');
    ring.addColorStop(1, 'rgba(255,110,30,0)');
  } else if (inert) {
    ring.addColorStop(0, 'rgba(198,214,230,' + (.13 + pulse * .11).toFixed(3) + ')');
    ring.addColorStop(1, 'rgba(190,210,230,0)');
  } else {
    ring.addColorStop(0, 'rgba(255,220,140,' + (.3 + pulse * .3).toFixed(3) + ')');
    ring.addColorStop(1, 'rgba(255,200,90,0)');
  }
  g.fillStyle = ring;
  g.beginPath(); g.arc(0, 0, u * .54, 0, 7); g.fill();

  if (armed) {
    // a ring travelling outward and fading, read as a lit fuse
    g.strokeStyle = 'rgba(255,170,62,' + (.55 * (1 - t)).toFixed(3) + ')';
    g.lineWidth = u * (.055 * (1 - t) + .012);
    g.beginPath(); g.arc(0, 0, u * (.34 + t * .20), 0, 7); g.stroke();
    // and the piece itself breathes, so it reads even without colour
    const sc = 1 + .045 * pulse;
    g.scale(sc, sc);
  }
  if (kind === 'bomb') {
    // Round and dark against a ladder of rectangles, with a fuse that burns on
    // the same clock as the armed ring. BAR and 7 are never reskinned and nor
    // is this, so it has to stay distinct from every symbol in every set: the
    // fuse is what keeps it apart from a chip or a full moon.
    const body = g.createRadialGradient(-u * .12, -u * .16, u * .03, 0, u * .02, u * .40);
    body.addColorStop(0, M.bomb[0]); body.addColorStop(.55, M.bomb[1]); body.addColorStop(1, M.bomb[2]);
    g.fillStyle = body;
    g.beginPath(); g.arc(0, u * .05, u * .34, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,170,62,.45)'; g.lineWidth = u * .03;
    g.beginPath(); g.arc(0, u * .05, u * .34, 0, 7); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.26)';          // catchlight
    g.beginPath(); g.ellipse(-u * .13, -u * .09, u * .085, u * .055, -.6, 0, 7); g.fill();
    g.fillStyle = M.collar;                         // the collar the fuse sits in
    roundRect(g, -u * .10, -u * .34, u * .20, u * .13, u * .03); g.fill();
    g.strokeStyle = M.fuse; g.lineWidth = u * .05; g.lineCap = 'round';
    g.beginPath();
    g.moveTo(0, -u * .32);
    g.quadraticCurveTo(u * .20, -u * .44, u * .16, -u * .56);
    g.stroke();
    const spark = .55 + .45 * pulse;                // burning on the armed clock
    const sg = g.createRadialGradient(u * .16, -u * .58, u * .01, u * .16, -u * .58, u * .15);
    sg.addColorStop(0, 'rgba(255,252,232,' + spark.toFixed(2) + ')');
    sg.addColorStop(.4, 'rgba(255,186,60,' + (spark * .85).toFixed(2) + ')');
    sg.addColorStop(1, 'rgba(255,120,20,0)');
    g.fillStyle = sg;
    g.beginPath(); g.arc(u * .16, -u * .58, u * .15, 0, 7); g.fill();
  } else if (kind === 'seven' || kind === 'triple7') {
    const grd = g.createRadialGradient(0, -u * .1, u * .05, 0, 0, u * .45);
    grd.addColorStop(0, M.disc[0]); grd.addColorStop(1, M.disc[1]);
    g.fillStyle = grd;
    g.beginPath(); g.arc(0, 0, u * .42, 0, 7); g.fill();
    g.strokeStyle = M.discRim; g.lineWidth = u * .04;
    g.beginPath(); g.arc(0, 0, u * .42, 0, 7); g.stroke();
    g.fillStyle = M.numeral;
    g.font = '700 ' + (kind === 'seven' ? u * .56 : u * .3) + 'px ' + M.font;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(kind === 'seven' ? '7' : '777', 0, u * .02);
  } else {
    const n = kind === 'bar1' ? 1 : kind === 'bar2' ? 2 : 3;
    g.fillStyle = M.plate;
    roundRect(g, -u * .42, -u * .34, u * .84, u * .68, u * .1); g.fill();
    g.strokeStyle = M.plateRim; g.lineWidth = u * .035;
    roundRect(g, -u * .42, -u * .34, u * .84, u * .68, u * .1); g.stroke();
    const h = u * .62 / n;
    for (let k = 0; k < n; k++) {
      g.fillStyle = M.stripe;
      roundRect(g, -u * .34, -u * .31 + k * h + h * .13, u * .68, h * .74, u * .035); g.fill();
      g.fillStyle = M.stripeInk;
      g.font = '700 ' + Math.min(h * .62, u * .19) + 'px ' + M.font;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('BAR', 0, -u * .31 + k * h + h * .5);
    }
  }
  g.restore();
}

function drawCover(g, x, y, layers, lifted) {
  const u = CELL;
  const worn = layers <= 1;          // one scratch from gone
  g.save();
  if (lifted) g.globalAlpha = .22;   // the hint is showing a match that runs under here
  // Frosted glass, not foil: the piece underneath shows through, obscured.
  // The alpha now runs with the LAYER COUNT rather than two states, because a
  // cover thickens by a layer every level it survives and the player has to
  // be able to see which ones have been sitting there.
  const a = CFG.COVER_ALPHA[Math.min(layers, CFG.COVER_MAX)] || CFG.COVER_ALPHA[1];
  const grd = g.createLinearGradient(x, y, x + u, y + u);
  if (worn) {
    grd.addColorStop(0, 'rgba(171,180,187,' + a + ')');
    grd.addColorStop(.45, 'rgba(124,134,143,' + a + ')');
    grd.addColorStop(1, 'rgba(96,105,113,' + a + ')');
  } else {
    grd.addColorStop(0, 'rgba(185,192,198,' + a + ')');
    grd.addColorStop(.45, 'rgba(142,151,158,' + a + ')');
    grd.addColorStop(1, 'rgba(111,120,126,' + a + ')');
  }
  g.fillStyle = grd;
  g.fillRect(x, y, u, u);
  g.save();
  g.beginPath(); g.rect(x, y, u, u); g.clip();
  g.strokeStyle = 'rgba(255,255,255,.17)'; g.lineWidth = 1.5;
  for (let k = -u; k < u * 2; k += 7) {
    g.beginPath(); g.moveTo(x + k, y); g.lineTo(x + k + u, y + u); g.stroke();
  }
  if (worn) { // gouges where the first scratch took the foil off
    g.strokeStyle = 'rgba(18,26,22,.5)'; g.lineWidth = u * .085; g.lineCap = 'round';
    for (const s of [[.14, .34, .82, .54], [.08, .66, .58, .82], [.36, .1, .9, .26]]) {
      g.beginPath();
      g.moveTo(x + u * s[0], y + u * s[1]);
      g.quadraticCurveTo(x + u * (s[0] + s[2]) / 2, y + u * (s[1] + s[3]) / 2 - u * .07, x + u * s[2], y + u * s[3]);
      g.stroke();
    }
  }
  g.restore();
  g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 1;
  g.strokeRect(x + .5, y + .5, u - 1, u - 1);
  g.restore();
}

/* The board redraws every symbol every frame, and a symbol is expensive: three
   painted passes with a blurred shadow, six if its set asks for a bright rim.
   Goth's rims put a full board at about 97ms a frame, which is a visible lag.
   So each symbol is painted once at the size it is needed and stamped after.
   The canvas is scaled exactly as the board's is, because a shadow's blur is
   measured in device pixels and would come out a different width otherwise. */
const symStamps = new Map();
function stampSymbol(g, s, cx, cy, u) {
  const d = Math.min(window.devicePixelRatio || 1, 3);
  const key = theme.symbols + '/' + theme.palette + '/' + s + '/' + u + '/' + d;
  let c = symStamps.get(key);
  if (!c) {
    if (symStamps.size > 60) symStamps.clear();      // old sizes and old looks
    c = document.createElement('canvas');
    c.width = c.height = 2 * Math.ceil(u * .75 * d);  // room for the rim to spill
    const q = c.getContext('2d');
    q.setTransform(d, 0, 0, d, c.width / 2, c.height / 2);
    drawSymbol(q, s, 0, 0, u);
    symStamps.set(key, c);
  }
  // land on whole device pixels, or every stamp is resampled and goes soft
  const h = c.width / 2;
  g.drawImage(c, (Math.round(cx * d) - h) / d, (Math.round(cy * d) - h) / d, c.width / d, c.height / d);
}

function drawPiece(g, p, x, y, sc) {
  const u = CELL;
  const cx = x + u / 2, cy = y + u / 2;
  g.save();
  if (sc !== 1) { g.translate(cx, cy); g.scale(sc, sc); g.translate(-cx, -cy); }
  if (p.kind === 'sym') stampSymbol(g, p.sym, cx, cy, u);
  else drawSpecial(g, p.kind, cx, cy, u);
  g.restore();
}

// While a blast is out, the tiles in it belong to the clear and not the board.
let goingFor = null, goingSet = null;
function goingNow(i) {
  if (goingFor !== clearList) { goingFor = clearList; goingSet = new Set(clearList.map(e => e.i)); }
  return goingSet.has(i);
}
/* The blast itself: a ring running out from where it started, a flare on each
   tile as it arrives, and for a Triple a line to every tile it calls. One pass,
   never repeated, so it is a flash and not a flicker. */
function drawBlast(g) {
  const cx = PAD + (colOf(blast.at) + .5) * CELL, cy = PAD + (rowOf(blast.at) + .5) * CELL, P = pal();
  g.save(); g.beginPath(); g.rect(PAD, PAD, COLS * CELL, ROWS * CELL); g.clip(); g.lineCap = 'round';
  if (blast.rays) for (const e of clearList) {
    const t = clearT / (e.d + 130); if (t >= 1) continue;
    const x = PAD + (colOf(e.i) + .5) * CELL, y = PAD + (rowOf(e.i) + .5) * CELL, k = Math.min(1, t * 1.6);
    g.globalAlpha = .8 * (1 - t); g.strokeStyle = P.gold; g.lineWidth = CELL * .09; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + (x - cx) * k, cy + (y - cy) * k); g.stroke();
    g.strokeStyle = '#ffffff'; g.lineWidth = CELL * .035; g.stroke();
  }
  for (const e of clearList) {
    const t = (clearT - e.d) / 170; if (t < 0 || t >= 1) continue;
    const x = PAD + (colOf(e.i) + .5) * CELL, y = PAD + (rowOf(e.i) + .5) * CELL, r = CELL * (.30 + .42 * t);
    const f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, '#ffffff'); f.addColorStop(.45, P.gold); f.addColorStop(1, 'rgba(255,255,255,0)');
    g.globalAlpha = .85 * (1 - t) * (1 - t); g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  const R = clearT / blast.step * CELL + CELL * .3, life = 1 - clearT / (blast.last + 60);
  if (life > 0 && blast.name) { g.globalAlpha = .7 * life; g.strokeStyle = '#ffffff'; g.lineWidth = CELL * .10 * life + 1; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke(); g.strokeStyle = P.gold; g.lineWidth = CELL * .26 * life; g.globalAlpha = .35 * life; g.stroke(); }
  g.restore();
}

// is this cover one the current hint has lifted?
function hintLifts(i) {
  return !!(hint && hint.reveal && hint.reveal.indexOf(i) >= 0 && phase === 'idle');
}

function render() {
  if (!bgCache) buildBg();
  ctx.clearRect(0, 0, boardPx, boardPx);
  ctx.drawImage(bgCache, 0, 0, boardPx, boardPx);

  const H = ROWS * CELL;

  if (phase === 'spin' && spin) {
    for (let c = 0; c < COLS; c++) {
      const rc = spin.cols[c];
      const x = PAD + c * CELL;
      ctx.save();
      ctx.beginPath(); ctx.rect(x, PAD, CELL, H); ctx.clip();
      const off = ((rc.off % ROWS) + ROWS) % ROWS;
      for (let r = 0; r < ROWS; r++) {
        const p = board[idx(c, r)];
        if (!p) continue;
        let y = PAD + ((r + off) % ROWS) * CELL;
        drawPiece(ctx, p, x, y, 1);
        if (y > PAD + H - CELL) drawPiece(ctx, p, x, y - H, 1);
      }
      ctx.restore();
      if (rc.spinning) {
        ctx.fillStyle = 'rgba(255,255,255,.05)';
        ctx.fillRect(x, PAD, CELL, H);
      }
    }
    // covers sit on the grid, not on the reel
    for (let i = 0; i < NCELL; i++) if (covers[i] > 0) drawCover(ctx, PAD + colOf(i) * CELL + nudgeDX(i), PAD + rowOf(i) * CELL, covers[i], hintLifts(i));
  } else {
    // a big one knocks the board; one push that dies away, and only the pieces move
    const kick = phase === 'clear' && blast && blast.n >= 14 ? Math.min(1, blast.n / 40) * CELL * .11 * Math.max(0, 1 - clearT / 420) : 0;
    if (kick) { ctx.save(); ctx.translate(Math.sin(clearT / 21) * kick, Math.cos(clearT / 27) * kick); }
    for (let i = 0; i < NCELL; i++) {
      const p = board[i];
      if (!p) continue;
      // a tile on its way out is drawn by the clear below, and only there: it used
      // to be drawn here as well, full size, so nothing was ever seen to shrink
      if (phase === 'clear' && goingNow(i)) continue;
      let x = PAD + colOf(i) * CELL, y = PAD + rowOf(i) * CELL;
      if (phase === 'swap' && (i === swapA || i === swapB)) {
        const o = i === swapA ? swapB : swapA;
        const t = Math.min(1, swapT / CFG.SWAP_MS);
        const e = swapRevert ? (t < .5 ? t * 2 : (1 - t) * 2) : t;
        const ease = e < .5 ? 2 * e * e : 1 - Math.pow(-2 * e + 2, 2) / 2;
        x += (PAD + colOf(o) * CELL - x) * ease;
        y += (PAD + rowOf(o) * CELL - y) * ease;
      } else if (p.dy) {
        y += p.dy * CELL;
      }
      drawPiece(ctx, p, x, y, p.sc === undefined ? 1 : p.sc);
    }
    if (phase === 'clear') {
      for (const e of clearList) {
        const t = Math.max(0, Math.min(1, (clearT - e.d) / CFG.CLEAR_MS));
        const x = PAD + colOf(e.i) * CELL, y = PAD + rowOf(e.i) * CELL;
        if (t >= 1) continue;
        ctx.globalAlpha = 1 - t;
        drawPiece(ctx, e.p, x, y, 1 - t * .85);
        ctx.globalAlpha = 1;
      }
      if (blast) drawBlast(ctx);
    }
    for (let i = 0; i < NCELL; i++) if (covers[i] > 0) drawCover(ctx, PAD + colOf(i) * CELL + nudgeDX(i), PAD + rowOf(i) * CELL, covers[i], hintLifts(i));
    if (kick) ctx.restore();
  }

  if (hint && phase === 'idle') {
    const age = performance.now() - hint.t;
    if (age > CFG.HINT_MS) hint = null;
    else {
      const a = .35 + .35 * Math.sin(age / 1000 * Math.PI * 2);
      ctx.strokeStyle = 'rgba(126,230,255,' + a.toFixed(3) + ')';
      ctx.lineWidth = 3;
      for (const i of hint.pair) {
        const x = PAD + colOf(i) * CELL, y = PAD + rowOf(i) * CELL;
        roundRect(ctx, x + 2, y + 2, CELL - 4, CELL - 4, CELL * .14);
        ctx.stroke();
      }
    }
  }

  /* Floating scores. Drawn last so nothing covers them. Two jobs: say what the
     swap was worth, and -- the part that was missing entirely -- say when a
     cascade multiplied it. The multiplier rides under the number in its own
     colour so a chain reads at a glance instead of only being heard. */
  // not during the level banner or the end card: those are moments of their
  // own, and a score flying over them is clutter rather than information
  if (floaters.length && phase !== 'banner' && phase !== 'over') {
    const now = performance.now();
    const life = CFG.FLOAT_MS;
    floaters = floaters.filter(f => now - f.born < life);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const f of floaters) {
      const t = (now - f.born) / life;
      // up fast, then hold, then fade: a number that fades from the first
      // frame is unreadable on a phone at arm's length
      const alpha = t < .12 ? t / .12 : t > .62 ? (1 - t) / .38 : 1;
      const rise = CFG.FLOAT_RISE * (1 - Math.pow(1 - t, 3));
      let x = PAD + (f.c + .5) * CELL;
      const y = PAD + (f.r + .5) * CELL - rise * CELL;
      // bigger numbers read bigger, within bounds
      const big = f.kind || f.amount >= 600;
      const size = Math.round(CELL * (big ? .50 : .38));
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

      const label = '+' + f.amount.toLocaleString();
      ctx.font = '800 ' + size + 'px ui-sans-serif,system-ui,sans-serif';
      // a wide number near an edge would hang off the board; keep it inside
      const half = Math.max(ctx.measureText(label).width,
                            f.kind ? f.kind.length * size * .36 : 0) / 2 + 4;
      x = Math.max(PAD + half, Math.min(PAD + COLS * CELL - half, x));
      // a dark stroke under the fill, so it holds up over any palette and over
      // a light symbol as easily as a dark one
      ctx.lineWidth = Math.max(3, size * .22);
      ctx.strokeStyle = 'rgba(2,10,7,.85)';
      ctx.lineJoin = 'round';
      ctx.strokeText(label, x, y);
      ctx.fillStyle = f.kind ? '#ffd98a' : (f.mult > 1 ? '#8ee6a6' : '#f2e4c0');
      ctx.fillText(label, x, y);

      if (f.mult > 1 || f.kind) {
        const sub = f.kind ? f.kind : '\u00d7' + f.mult + ' chain';
        const ss = Math.round(size * .62);
        ctx.font = '800 ' + ss + 'px ui-sans-serif,system-ui,sans-serif';
        ctx.lineWidth = Math.max(3, ss * .24);
        ctx.strokeStyle = 'rgba(2,10,7,.85)';
        ctx.strokeText(sub, x, y + size * .82);
        ctx.fillStyle = f.kind ? '#ffd98a' : '#8ee6a6';
        ctx.fillText(sub, x, y + size * .82);
      }
    }
    ctx.globalAlpha = 1;
    ctx.lineJoin = 'miter';
  }

  if (sel !== null && phase === 'idle') {
    const x = PAD + colOf(sel) * CELL, y = PAD + rowOf(sel) * CELL;
    ctx.strokeStyle = '#e8bf5a'; ctx.lineWidth = 3;
    roundRect(ctx, x + 2, y + 2, CELL - 4, CELL - 4, CELL * .14); ctx.stroke();
  }

  if (phase === 'banner') {
    const t = Math.min(1, bannerT / CFG.BANNER_MS);
    const a = t < .2 ? t / .2 : t > .8 ? (1 - t) / .2 : 1;
    ctx.fillStyle = 'rgba(4,14,10,' + (a * .72) + ')';
    ctx.fillRect(0, 0, boardPx, boardPx);
    ctx.globalAlpha = a;
    ctx.fillStyle = '#e8bf5a';
    ctx.font = '700 ' + CELL * .72 + 'px ui-sans-serif,system-ui,sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(bannerText, boardPx / 2, boardPx / 2 - CELL * .2);
    ctx.font = '600 ' + CELL * .26 + 'px ui-sans-serif,system-ui,sans-serif';
    ctx.fillStyle = '#f2efe6';
    ctx.fillText('Ƶ' + score.toLocaleString() + ' banked', boardPx / 2, boardPx / 2 + CELL * .42);
    ctx.globalAlpha = 1;
  }

  if (phase === 'spin' && spin && !spin.cosmetic) {
    ctx.fillStyle = 'rgba(0,0,0,.45)';
    ctx.fillRect(0, boardPx - PAD - 26, boardPx, 26 + PAD);
    ctx.fillStyle = '#e8bf5a';
    ctx.font = '700 18px ui-sans-serif,system-ui,sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('Tap each reel to stop it', boardPx / 2, boardPx - PAD - 11);
  }
}
