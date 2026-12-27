"use strict";

/* ============================ Five Dice ============================ */
/* The dice game. Shipped as "Five Dice" because Hasbro holds the Yahtzee
   trademark; the mechanics themselves are not protected.

   Thirteen rounds, three rolls a round (four with the upgrade), hold what you
   want between them, and spend each result on one of thirteen boxes. The real
   decision is which box to waste a mediocre roll on, which is judgment under
   uncertainty rather than the nothing a reel asks of you.

   It pays on the FINAL total against a published table. Because skill moves
   the score, it has no single return: measured over 150,000 games per
   standard, taking the biggest score each turn returns about 90% and playing
   well returns a little over 100%. The cabinet publishes both ends rather
   than quoting one number that is true for nobody. See DICE_MODES in cfg.js
   for how the bands were fitted. */

const DICE_CATS = [
  { k: 'ones',   n: 'Ones',            up: 1, h: 'Total of the ones' },
  { k: 'twos',   n: 'Twos',            up: 2, h: 'Total of the twos' },
  { k: 'threes', n: 'Threes',          up: 3, h: 'Total of the threes' },
  { k: 'fours',  n: 'Fours',           up: 4, h: 'Total of the fours' },
  { k: 'fives',  n: 'Fives',           up: 5, h: 'Total of the fives' },
  { k: 'sixes',  n: 'Sixes',           up: 6, h: 'Total of the sixes' },
  { k: 'three',  n: 'Three of a kind', h: 'All five dice' },
  { k: 'four',   n: 'Four of a kind',  h: 'All five dice' },
  { k: 'full',   n: 'Full house',      h: '25' },
  { k: 'small',  n: 'Small straight',  h: '30 — four in a row' },
  { k: 'large',  n: 'Large straight',  h: '40 — five in a row' },
  { k: 'five',   n: 'Five of a kind',  h: '50' },
  { k: 'chance', n: 'Chance',          h: 'All five dice' }
];

let dice = null;     // the game in progress, or null

const dCounts = d => { const c = [0,0,0,0,0,0,0]; for (const x of d) if (x) c[x]++; return c; };
const dSum = d => d.reduce((a, b) => a + (b || 0), 0);
function dRun(c) { let best = 0, run = 0;
  for (let f = 1; f <= 6; f++) { if (c[f]) { run++; if (run > best) best = run; } else run = 0; }
  return best; }

// What a set of dice is worth in one box. The single definition, used by the
// scorecard, the preview and the test suite alike.
function diceScore(cat, d) {
  if (d.some(x => !x)) return 0;
  const c = dCounts(d), s = dSum(d), mx = Math.max(...c.slice(1));
  const up = DICE_CATS.find(x => x.k === cat).up;
  if (up) return c[up] * up;
  switch (cat) {
    case 'three':  return mx >= 3 ? s : 0;
    case 'four':   return mx >= 4 ? s : 0;
    case 'full':   return (mx === 5 || (mx === 3 && c.slice(1).indexOf(2) >= 0)) ? 25 : 0;
    case 'small':  return dRun(c) >= 4 ? 30 : 0;
    case 'large':  return dRun(c) >= 5 ? 40 : 0;
    case 'five':   return mx === 5 ? 50 : 0;
    case 'chance': return s;
  }
  return 0;
}
/* The box to take these dice in. Not simply the biggest: 24 in Chance is poor use
   of Chance, and a pair of ones is a good use of Ones. Each box is measured against
   what it usually earns, and the six at the top against three of their number,
   which is what the bonus needs. Over 60,000 cards it returns 109% where always
   taking the biggest returns 91%. */
const DICE_USUAL = { ones: 2.1, twos: 5.3, threes: 8.6, fours: 12.2, fives: 15.7, sixes: 19.2, three: 21.7, four: 13.1, full: 22.6, small: 29.5, large: 32.7, five: 16.9, chance: 22 };
function diceBest(card, d) {
  let best = null, top = -1e9;
  for (const c of DICE_CATS) {
    if (card[c.k] !== null) continue;
    const v = diceScore(c.k, d), q = v - .75 * DICE_USUAL[c.k] + (c.up ? v - 3 * c.up : 0);
    if (q > top) { top = q; best = c; }
  }
  return best;
}
function diceUpper(card) {
  let n = 0;
  for (const c of DICE_CATS) if (c.up && card[c.k] !== null) n += card[c.k];
  return n;
}
function diceTotal(card) {
  let n = 0;
  for (const c of DICE_CATS) if (card[c.k] !== null) n += card[c.k];
  if (diceUpper(card) >= CFG.DICE_BONUS_AT) n += CFG.DICE_BONUS;
  return n;
}
// Rolls per round is a choice once unlocked, and the band table moves with it.
const diceRolls = () => (BANK.owned && BANK.owned.indexOf('fourth') >= 0 &&
  CFG.DICE_ROLL_CHOICES.indexOf(BANK.rolls) >= 0) ? BANK.rolls : 3;
const diceMode  = () => CFG.DICE_MODES[diceRolls()] || CFG.DICE_MODES[3];
const diceTable = () => diceMode().table;
const dicePayMult = score => {
  for (const [at, m] of diceTable()) if (score >= at) return m;
  return 0;
};

/* ---------- the dice themselves ---------- */
const PIPS = { 1: [[.5,.5]], 2: [[.27,.27],[.73,.73]], 3: [[.27,.27],[.5,.5],[.73,.73]],
               4: [[.27,.27],[.73,.27],[.27,.73],[.73,.73]],
               5: [[.27,.27],[.73,.27],[.5,.5],[.27,.73],[.73,.73]],
               6: [[.27,.25],[.73,.25],[.27,.5],[.73,.5],[.27,.75],[.73,.75]] };
// The dice follow the set, like everything else on the floor. The colours are
// with the set in art.js; what the die is MADE of and what its pips are cut
// like are here. Three rules hold for all of them:
//   - the pips stay where a real die has them, so it is read by its pattern;
//   - no surface mark is strong enough to be miscounted as a pip;
//   - a held die changes colour altogether and wears a thick gold ring.
//
// No SVG gradients: those are found by id across the whole page, and these
// are rebuilt several times a second while they roll.
function diceSkin() {
  const set = SYMBOLSETS[theme.symbols] || SYMBOLSETS.classic;
  return set.dice || SYMBOLSETS.classic.dice;
}
const DLINE = (d, c, w, o) => '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w +
  '" opacity="' + o + '" stroke-linecap="round" stroke-linejoin="round"/>';
const DMAT = {
  plain:   () => '',
  // far stars, too small to count
  night:   () => [[17, 47], [38, 13], [60, 84], [85, 40], [47, 33], [39, 66]].map(p =>
             '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="1.5" fill="#fff" opacity=".6"/>').join(''),
  strata:  () => DLINE('M9 21Q30 13 52 21T91 18', '#fff0d8', 5, .4) + DLINE('M9 44Q32 36 56 44T91 40', '#8a3f1c', 5, .24) +
             DLINE('M9 66Q30 59 54 67T91 62', '#fff0d8', 4, .36) + DLINE('M11 82Q34 77 58 83T89 79', '#8a3f1c', 4, .24),
  // see-through: the far edges of the die show inside it
  clear:   () => DLINE('M24 22H76V72H24ZM10 10L24 22M90 10L76 22M10 86L24 72M90 86L76 72', '#ffffff', 2, .26),
  frame:   s => DLINE('M20 11.5H80L88 19.5V75L80 83H20L12 75V19.5Z', s, 1.8, .8) + DLINE('M12 11.5h.1M88 11.5h.1M12 83h.1M88 83h.1', s, 4.5, .8),
  // cracks in from the edges, clear of every place a pip can be
  ice:     s => DLINE('M9 40L18 37M34 7L39 17L36 25M39 17L46 21M92 36L84 40M64 87L60 77L65 70M60 77L53 73M9 60L17 62', s, 2.4, .5),
  wood:    () => DLINE('M9 20Q34 14 60 20T91 17M9 33Q26 29 42 34T91 31M9 63Q36 57 62 63T91 60M9 77Q30 72 56 77T91 74', '#6b3d12', 2.5, .42) +
             DLINE('M36 48Q50 40 64 48Q50 56 36 48M9 48H28M72 48H91', '#6b3d12', 2.2, .36),
  lacquer: s => '<rect x="12" y="11" width="76" height="73" rx="11" fill="none" stroke="' + s + '" stroke-width="2" opacity=".75"/>' +
             DLINE('M18 24Q19 17 28 17', '#ffffff', 3.5, .5),
  // a cut stone: four flat sides round a table
  facet:   () => '<path d="M7 6L21 20H79L93 6Z" fill="#fff" opacity=".2"/><path d="M7 6L21 20V74L7 90Z" fill="#fff" opacity=".1"/>' +
             '<path d="M7 90L21 74H79L93 90Z" fill="#000" opacity=".24"/>',
  // piped round the edge, outside the pips: white icing would join up with them
  icing:   s => '<rect x="10.5" y="9.5" width="79" height="75" rx="15" fill="none" stroke="' + s + '" stroke-width="2.4" stroke-dasharray="1 5.4" stroke-linecap="round" opacity=".85"/>',
  // running stitch, just inside the edge
  stitch:  s => '<rect x="10.5" y="9.5" width="79" height="75" rx="13" fill="none" stroke="' + s + '" stroke-width="2.2" stroke-dasharray="6 4.6" stroke-linecap="round"/>',
  // padded and stitched on the cross; faint, because the pips are round too
  quilt:   s => DLINE('M29 8L8 29M50 8L8 50M71 8L8 71M91 9L14 86M92 29L35 86M92 50L56 86M92 71L77 86M71 8L92 29M50 8L92 50M29 8L92 71M9 9L86 86M8 29L65 86M8 50L44 86M8 71L23 86', s, 1.6, .26),
  // a sticky note: the glued strip along the top, one corner lifting
  note:    s => '<path d="M7 9H93V17H7Z" fill="' + s + '" opacity=".13"/><path d="M93 74L79 88H93Z" fill="' + s + '" opacity=".3"/>' + DLINE('M93 74L79 88', s, 2, .6),
  // iced, and running down over the cake
  drip:    s => '<path d="M7 82Q14 92 21 85T35 85T49 85T63 85T77 85T93 82Q92 89 82 89H18Q8 89 7 82Z" fill="' + s + '" opacity=".75"/>' + DLINE('M15 20Q16 13 25 12.5H40', '#ffffff', 3.5, .6),
  pastel:  () => '<path d="M7 34H93V49H7Z" fill="#ff9fcb" opacity=".22"/><path d="M7 60H93V74H7Z" fill="#7fc4ff" opacity=".22"/><path d="M13 9H87L92 16V22H8V16Z" fill="#8fe0a0" opacity=".25"/>',
  bunting: () => '<path d="M7 84H93Q91 89 85 89H15Q9 89 7 84Z" fill="#ffffff"/>' + [12, 28, 44, 60, 76].map(x => '<path d="M' + x + ' 84H' + (x + 8) + 'V89H' + x + 'Z" fill="#e02a3a"/>').join(''),
  weave:   s => [12, 26, 40, 54, 68].map((y, r) => [9, 26, 43, 60, 77].map(x => DLINE('M' + (x + (r % 2) * 8) + ' ' + (y + 5) + 'h9', s, 2.6, .26)).join('')).join(''),
  grass:   s => '<path d="M8 89L11 81L16 87L22 80L27 87L34 81L39 87L46 80L52 87L58 81L64 87L70 80L76 87L82 81L87 87L91 82L92 89Z" fill="' + s + '" opacity=".55"/>',
  // a cobweb in one corner, clear of the pips
  web:     s => DLINE('M93 7L78 21M93 7L75 9M93 7L90 26M84 8Q85 12 86 14T91.5 16M78 8.6Q80 15 81.5 18T90.6 22', s, 1.5, .55),
  waves:   s => '<path d="M7 84Q14 78 21 84T35 84T49 84T63 84T77 84T93 83Q92 89 85 89H15Q8 89 7 84Z" fill="#2f9ac4" opacity=".7"/>',
  scan:    s => [16, 28, 40, 52, 64, 76].map(y => DLINE('M12 ' + y + 'H88', s, 1.4, .2)).join(''),
  // two rows of the flag along the foot
  check:   s => [0, 1].map(r => [0, 1, 2, 3, 4, 5, 6, 7].map(i => (i + r) % 2 ? '' : '<rect x="' + (10 + i * 10) + '" y="' + (83 + r * 3) + '" width="10" height="3" fill="' + s + '"/>').join('')).join(''),
  planks:  s => [23.5, 39, 61, 76.5].map(x => DLINE('M' + x + ' 9V86', '#2a0502', 2.2, .28)).join('') + DLINE('M12 12h.1M88 12h.1M12 82h.1M88 82h.1', s, 3.6, .8),
  // tent canvas: two rows of stitching along each hem
  canvas:  s => DLINE('M14 16H86M14 80H86', s, 2, .55) + DLINE('M18 20H82M18 76H82', s, 1.4, .3),
  // a stem up each side, leaves turned outward
  vine:    s => DLINE('M10.5 78C8 60 13 48 10.5 34S9 18 14 12M89.5 78C92 60 87 48 89.5 34S91 18 86 12', s, 2.2, .75) + DLINE('M11 62L17 58M11 40L17 36M89 62L83 58M89 40L83 36', s, 3, .6),
  towel:   () => [[7, 9], [79, 9]].map(p => '<rect x="' + p[0] + '" y="6.5" width="14" height="81" fill="#ff9a6a" opacity=".32"/>').join('') + DLINE('M50 9V85', '#2aa6c4', 7, .13),
  awning:  s => [0, 1, 2, 3, 4, 5, 6, 7].map(i => i % 2 ? '' : '<path d="M' + (10 + i * 10) + ' 7H' + (20 + i * 10) + 'V11.5Q' + (15 + i * 10) + ' 16 ' + (10 + i * 10) + ' 11.5Z" fill="' + s + '" opacity=".85"/>').join(''),
  ruled:   s => [18, 32.5, 47, 61.5, 76].map(y => DLINE('M9 ' + y + 'H91', s, 1.5, .6)).join('') + DLINE('M14 8V86', '#f07a86', 1.6, .8),
  // bark up both sides and the rings of the log across the foot
  bark:    s => DLINE('M11 12Q14 24 10.5 36T12 60T10.5 84M89 12Q86 24 89.5 36T88 60T89.5 84', s, 2.6, .7) + DLINE('M15 20Q17 30 14.5 40M85 54Q83 64 85.5 74', s, 2, .5) + DLINE('M22 84Q50 77 78 84', s, 2, .35),
  // two rows of scales along the head and one at the foot, outside the pips
  scales:  s => [0, 1, 2, 3, 4, 5, 6, 7].map(i => DLINE('M' + (10 + i * 10) + ' 8q5 8 10 0', s, 2, .6)).join('') + [0, 1, 2, 3, 4, 5, 6, 7].map(i => DLINE('M' + (10 + i * 10) + ' 87q5 -8 10 0', s, 2, .6)).join(''),
  // a hull plate: a seam near each edge and a rivet in each corner
  hull:    s => DLINE('M20 11H80M20 83.5H80M12 20V75M88 20V75', s, 1.8, .6) + DLINE('M13.5 12.5h.1M86.5 12.5h.1M13.5 82h.1M86.5 82h.1', s, 4.4, .85),
  // a route pricked round the edge of an old map
  route:   s => DLINE('M12 82V16Q12 11 17 11H46M54 11H83Q88 11 88 16V82', s, 2.2, .7).replace('/>', ' stroke-dasharray="4 5"/>') + DLINE('M8 86Q30 80 50 85T92 84', s, 2, .4),
  // dressed stone: the joints show at the edges and stop short of the pips
  ashlar:  s => DLINE('M9 30H19M81 30H91M9 64H19M81 64H91M35 9V16M65 9V16M50 79V87M20 79V87M80 79V87', s, 2.2, .75) + DLINE('M9 16H91M9 79H91', s, 1.8, .45),
  // two rows of knitting, at the head and the foot
  knit:    s => [10, 82].map(y => [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => DLINE('M' + (11.5 + i * 8.8) + ' ' + y + 'l3.3 4.2l3.3 -4.2', s, 2.6, .85)).join('')).join(''),
  // steel plate: raised bars leaning in turn along the head and the foot
  tread:   s => [12.5, 82.5].map(y => [0, 1, 2, 3, 4, 5, 6, 7].map(i => DLINE('M' + (13.5 + i * 10) + ' ' + (y + (i % 2 ? 2 : -2)) + 'l5 ' + (i % 2 ? -4 : 4), s, 2.6, .6)).join('')).join(''),
  // track down each side
  rails:   s => [10, 90].map(x => [16, 27, 38, 49, 60, 71, 82].map(y => DLINE('M' + (x - 2.4) + ' ' + y + 'h4.8', s, 2.6, .55)).join('')).join('') + DLINE('M8.6 12V86M11.6 12V86M88.4 12V86M91.4 12V86', s, 1.3, .8),
  // birch bark: short dark scars, all of them at the edges
  birch:   s => DLINE('M9 18H19M81 14H91M9 34H16M84 36H91M9 51H18M82 57H91M9 70H15M83 76H91M11 83H22M70 11H78M36 84.5H46M28 10.5H36', s, 2.6, .6),
  stripes: s => [0, 1, 2, 3, 4, 5, 6, 7].map(i => DLINE('M' + (13 + i * 10) + ' 14l5 -5M' + (13 + i * 10) + ' 87l5 -5', s, 4, .75)).join(''),
  zebra:   s => DLINE('M8 18Q15 20 19 16M8 31Q14 33 17 30M8 44Q15 47 19 43M8 57Q14 59 17 56M8 70Q15 73 19 69M92 18Q85 20 81 16M92 31Q86 33 83 30M92 44Q85 47 81 43M92 57Q86 59 83 56M92 70Q85 73 81 69M30 9Q31 13 28 15M50 9Q51 13 49 15M70 9Q69 13 72 15', s, 3.2, .6),
  // something wants in
  scratch: s => DLINE('M72 8L64 20M80 8L70 23M88 9L77 24M12 88L22 76M9 80L17 71', s, 2.4, .5),
  meander: s => [10, 82].map(y => { let p = 'M10 ' + (y + 5); for (let i = 0; i < 8; i++) p += 'v-5h7.4v3.4h-3.6'  + 'm3.6 1.6h2.6'; return DLINE(p, s, 1.7, .75); }).join(''),
  flourish: s => DLINE('M10 28C8 14 14 9 28 10M10 28Q17 26 15 20M28 10Q27 17 20 16M90 60C92 76 86 83 72 82M90 60Q83 62 85 69M72 82Q73 75 80 76', s, 2, .7),
  // lane boards, and the arrows
  lane:    s => [20, 35, 50, 65, 80].map(x => DLINE('M' + x + ' 9V86', s, 1.5, .3)).join('') + DLINE('M9 82H91', s, 2, .5),
  trace:   s => DLINE('M9 30H14V14H30M91 30H86V14H70M9 62H14V82H32M91 62H86V82H68', s, 2, .55) + DLINE('M30 14h.1M70 14h.1M32 82h.1M68 82h.1', s, 4.6, .7),
  tiles:   s => DLINE('M9 18H91M9 77H91M18 9V86M82 9V86', s, 1.8, .45),
  // somebody has handled this one
  print:   s => DLINE('M91 60Q80 62 78 74T80 87M91 66Q84 68 83 76T85 87M91 72Q88 74 88 80T89 86M9 14Q14 12 18 8M9 20Q18 18 24 8', s, 2, .45),
  graph:   s => [18, 34, 50, 66, 82].map(x => DLINE('M' + x + ' 8V87', s, 1.1, .28)).join('') + [16, 31, 47, 63, 78].map(y => DLINE('M8 ' + y + 'H92', s, 1.1, .28)).join(''),
  // a pieced border: a row of points along the top and the bottom
  points:  s => '<path d="' + [0, 1, 2, 3, 4, 5, 6, 7].map(i => 'M' + (12 + i * 9.5) + ' 9.5h9.5l-4.75 5.6ZM' + (12 + i * 9.5) + ' 86h9.5l-4.75 -5.6Z').join('') + '" fill="' + s + '" opacity=".8"/>',
  // log cabin strips, laid round the edge outside the pips
  logs:    s => DLINE('M8.5 14H86M91.5 9V81M91 86H14M8.5 85V19', s, 3.4, .5),
  // gingham, faint enough that the pips stay the thing you read
  gingham: s => [18, 40, 62, 84].map(v => '<path d="M' + (v - 5.5) + ' 7V88M7 ' + (v - 6) + 'H93" stroke="' + s + '" stroke-width="9" opacity=".16"/>').join(''),
  // a scalloped hem, top and bottom
  scallop: s => '<path d="' + [0, 1, 2, 3, 4, 5].map(i => 'M' + (11 + i * 13) + ' 8.5a6.5 5.4 0 0 0 13 0ZM' + (11 + i * 13) + ' 87a6.5 5.4 0 0 1 13 0Z').join('') + '" fill="' + s + '" opacity=".75"/>',
  cloud:   s => '<path d="M10 88Q8 80 16 80Q20 73 28 78Q36 72 43 79Q51 73 58 79Q66 72 72 78Q81 73 85 80Q93 81 90 88Z" fill="' + s + '" opacity=".35"/>',
  // a chrome band along the foot of the counter
  counter: s => DLINE('M9 81H91M9 85H91', s, 2, .6) + DLINE('M9 10.5H91', s, 2, .35),
  film:    s => [9, 83].map(y => [0, 1, 2, 3, 4, 5, 6].map(i => '<rect x="' + (12 + i * 11.4) + '" y="' + y + '" width="6.6" height="4" rx="1" fill="' + s + '" opacity=".8"/>').join('')).join(''),
  fern:    s => DLINE('M8 86Q20 82 28 70M12 84L10 76M17 80L14 72M22 76L20 68M92 9Q80 13 72 25M88 11L90 19M83 15L86 23M78 19L80 27', s, 2.2, .45),
  // water, as they drew it
  nile:    s => [11, 83].map(y => { let p = 'M9 ' + y; for (let i = 0; i < 14; i++) p += 'l5.85 ' + (i % 2 ? -4 : 4); return DLINE(p, s, 2.2, .65); }).join(''),
  hazard:  s => ['M7 ', 'M7 '].map((_, r) => { const y = r ? 82.5 : 7; let o = ''; for (let i = 0; i < 6; i++) o += '<path d="M' + (12 + i * 14) + ' ' + (y + 5.5) + 'L' + (17 + i * 14) + ' ' + y + 'H' + (24 + i * 14) + 'L' + (19 + i * 14) + ' ' + (y + 5.5) + 'Z" fill="' + s + '" opacity=".75"/>'; return o; }).join(''),
  // something has got at the top of it
  slime:   s => '<path d="M24 7H76Q82 7 86 11Q84 16 81 13Q77 10 74 12Q70 16 67 12Q62 9 58 11Q54 14 51 11Q46 9 42 11Q38 16 35 12Q31 9 27 12Q23 17 20 13Q17 10 14 12Q18 7 24 7Z" fill="' + s + '" opacity=".6"/>',
  // the edges of the pages, under the cover
  pages:   s => DLINE('M14 80.5H90M14 83.5H90M14 86.5H88', s, 1.3, .8) + DLINE('M14 9V86', s, 2.4, .6),
  // along the edge only, so none can be taken for a pip
  sprinkles: () => [[14, 11, 18, 9], [30, 9, 36, 11], [48, 10, 53, 8], [66, 9, 71, 11], [84, 10, 88, 14], [10, 28, 9, 33], [9, 52, 11, 57], [10, 72, 9, 77], [91, 30, 90, 35], [90, 54, 92, 59], [91, 74, 90, 79], [20, 84, 25, 83], [40, 83, 46, 84.5], [60, 84.5, 65, 83], [78, 83, 83, 84.5]]
             .map((p, i) => DLINE('M' + p[0] + ' ' + p[1] + 'L' + p[2] + ' ' + p[3], ['#ff4f8e', '#2f9ae8', '#f2b01c', '#35b56c', '#9a5cf0'][i % 5], 3, .95)).join(''),
  leaf:    () => DLINE('M50 88V10M50 72L18 52M50 72L82 52M50 50L20 30M50 50L80 30M50 29L34 15M50 29L66 15', '#9ad27a', 2.2, .3)
};
const DPIP = (() => {
  const poly = (n, r0, r1, turn) => (x, y, r) => {
    let p = '';
    for (let i = 0; i < n * 2; i++) {
      const a = i * Math.PI / n + turn, q = r * (i % 2 ? r1 : r0);
      p += (i ? ' ' : '') + (x + Math.cos(a) * q).toFixed(1) + ',' + (y + Math.sin(a) * q).toFixed(1);
    }
    return p;
  };
  const dot = (x, y, r, c, o) => '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r.toFixed(1) +
    '" fill="' + c + '"' + (o ? ' opacity="' + o + '"' : '') + '/>';
  const shape = pts => (x, y, r, c) => '<polygon points="' + pts(x, y, r) + '" fill="' + c + '" stroke="' + c +
    '" stroke-width="1.6" stroke-linejoin="round"/>';
  return {
    round: (x, y, r, c) => dot(x, y, r, c),
    ring:  (x, y, r, c) => dot(x, y, r * 1.12, c) + dot(x - r * .2, y - r * .22, r * .3, '#fff', .55),
    star:  shape(poly(5, 1.32, .62, -Math.PI / 2)),
    // a schoolhouse with its door open; the door is the die showing through
    house: (x, y, r, c) => { const f = (a, b) => (x + a * r).toFixed(1) + ' ' + (y + b * r).toFixed(1); return '<path fill-rule="evenodd" d="M' + f(0, -1.35) + 'L' + f(1.25, -.2) + 'H' + (x + .95 * r).toFixed(1) + 'V' + (y + 1.1 * r).toFixed(1) + 'H' + (x - .95 * r).toFixed(1) + 'V' + (y - .2 * r).toFixed(1) + 'H' + (x - 1.25 * r).toFixed(1) + 'ZM' + f(-.3, 1.1) + 'V' + (y + .2 * r).toFixed(1) + 'H' + (x + .3 * r).toFixed(1) + 'V' + (y + 1.1 * r).toFixed(1) + 'Z" fill="' + c + '"/>'; },
    tulip: (x, y, r, c) => { const f = (a, b) => (x + a * r).toFixed(1) + ' ' + (y + b * r).toFixed(1); return '<path d="M' + f(-1.05, -1.1) + 'L' + f(-.5, -.45) + 'L' + f(0, -1.35) + 'L' + f(.5, -.45) + 'L' + f(1.05, -1.1) + 'C' + f(1.15, .1) + ' ' + f(.7, .55) + ' ' + f(.18, .6) + 'V' + (y + 1.3 * r).toFixed(1) + 'H' + (x - .18 * r).toFixed(1) + 'V' + (y + .6 * r).toFixed(1) + 'C' + f(-.7, .55) + ' ' + f(-1.15, .1) + ' ' + f(-1.05, -1.1) + 'Z" fill="' + c + '"/>'; },
    star8: shape(poly(8, 1.36, .84, -Math.PI / 2)),
    spark: shape(poly(4, 1.36, .58, -Math.PI / 2)),
    gem:   shape(poly(2, 1.28, 1.0, -Math.PI / 2)),
    // a pinwheel, pieced from four triangles
    whirl: (x, y, r, c) => { r *= 1.08; let p = ''; for (const [a, b] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) p += 'M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'L' + (x + a * r).toFixed(1) + ' ' + (y + b * r).toFixed(1) + 'L' + (x + (a - b) * r).toFixed(1) + ' ' + (y + (b + a) * r).toFixed(1) + 'Z'; return '<path d="' + p + '" fill="' + c + '"/>'; },
    heart: (x, y, r, c) => {
      const f = (dx, dy) => (x + dx * r).toFixed(1) + ' ' + (y + dy * r).toFixed(1);
      return '<path d="M' + f(0, 1.2) + 'C' + f(-1.7, .1) + ' ' + f(-1.35, -1.1) + ' ' + f(-.6, -1.1) + 'C' + f(-.25, -1.1) + ' ' + f(-.05, -.85) + ' ' + f(0, -.55) +
        'C' + f(.05, -.85) + ' ' + f(.25, -1.1) + ' ' + f(.6, -1.1) + 'C' + f(1.35, -1.1) + ' ' + f(1.7, .1) + ' ' + f(0, 1.2) + 'Z" fill="' + c + '"/>';
    },
    bean:  (x, y, r, c) => '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="' + (r * 1.3).toFixed(1) + '" ry="' + (r * .92).toFixed(1) + '" fill="' + c + '" transform="rotate(-28 ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"/>' + dot(x - r * .3, y - r * .32, r * .24, '#fff', .75),
    paw:   (x, y, r, c) => '<ellipse cx="' + x.toFixed(1) + '" cy="' + (y + r * .42).toFixed(1) + '" rx="' + (r * .92).toFixed(1) + '" ry="' + (r * .74).toFixed(1) + '" fill="' + c + '"/>' +
      [[-.95, -.32], [-.34, -.88], [.34, -.88], [.95, -.32]].map(q => dot(x + q[0] * r, y + q[1] * r, r * .33, c)).join(''),
    daisy: (x, y, r, c, face) => [0, 1, 2, 3, 4, 5].map(i => dot(x + Math.cos(i * Math.PI / 3) * r * .72, y + Math.sin(i * Math.PI / 3) * r * .72, r * .46, c)).join('') + dot(x, y, r * .42, c === '#ffffff' ? '#ffcf2e' : face),
    ghost: (x, y, r, c, face) => { const f = (dx, dy) => (x + dx * r).toFixed(1) + ' ' + (y + dy * r).toFixed(1);
      // a sheet, wider at the hem and blowing to one side
      return '<path d="M' + f(-.15, -1.25) + 'C' + f(.75, -1.35) + ' ' + f(.85, -.3) + ' ' + f(1.25, .95) + 'Q' + f(.95, 1.35) + ' ' + f(.55, .95) + 'Q' + f(.2, 1.45) + ' ' + f(-.15, 1) +
        'Q' + f(-.55, 1.45) + ' ' + f(-.9, 1) + 'C' + f(-.95, .1) + ' ' + f(-1.05, -1.15) + ' ' + f(-.15, -1.25) + 'Z" fill="' + c + '"/>' + dot(x - r * .4, y - r * .4, r * .17, face) + dot(x + r * .2, y - r * .4, r * .17, face) + dot(x - r * .08, y + r * .1, r * .2, face); },
    note:  (x, y, r, c) => '<ellipse cx="' + (x - r * .3).toFixed(1) + '" cy="' + (y + r * .62).toFixed(1) + '" rx="' + (r * .78).toFixed(1) + '" ry="' + (r * .6).toFixed(1) + '" fill="' + c + '"/><path d="M' + (x + r * .3).toFixed(1) + ' ' + (y + r * .6).toFixed(1) + 'V' + (y - r * 1.2).toFixed(1) +
      'Q' + (x + r * .95).toFixed(1) + ' ' + (y - r * .75).toFixed(1) + ' ' + (x + r * .9).toFixed(1) + ' ' + (y - r * .1).toFixed(1) + '" fill="none" stroke="' + c + '" stroke-width="' + (r * .34).toFixed(1) + '" stroke-linecap="round" stroke-linejoin="round"/>',
    pixel: (x, y, r, c) => '<rect x="' + (x - r * .95).toFixed(1) + '" y="' + (y - r * .95).toFixed(1) + '" width="' + (r * 1.9).toFixed(1) + '" height="' + (r * 1.9).toFixed(1) + '" fill="' + c + '"/>',
    tire:  (x, y, r, c, face) => dot(x, y, r * 1.16, c) + dot(x, y, r * .6, face) + dot(x, y, r * .26, c),
    egg:   (x, y, r, c) => '<path d="M' + x.toFixed(1) + ' ' + (y - r * 1.35).toFixed(1) + 'C' + (x + r * .75).toFixed(1) + ' ' + (y - r * 1.35).toFixed(1) + ' ' + (x + r * 1.65).toFixed(1) + ' ' + (y + r * 1.15).toFixed(1) + ' ' + x.toFixed(1) + ' ' + (y + r * 1.15).toFixed(1) +
      'C' + (x - r * 1.65).toFixed(1) + ' ' + (y + r * 1.15).toFixed(1) + ' ' + (x - r * .75).toFixed(1) + ' ' + (y - r * 1.35).toFixed(1) + ' ' + x.toFixed(1) + ' ' + (y - r * 1.35).toFixed(1) + 'Z" fill="' + c + '"/>',
    // a dab of paint with one run in it
    splat: (x, y, r, c) => { const f = (dx, dy) => (x + dx * r).toFixed(1) + ' ' + (y + dy * r).toFixed(1);
      return '<path d="M' + f(-1.1, -.2) + 'C' + f(-1.1, -.95) + ' ' + f(-.35, -1.15) + ' ' + f(.15, -1.05) + 'C' + f(.85, -1.0) + ' ' + f(1.2, -.5) + ' ' + f(1.05, .05) + 'C' + f(.95, .5) + ' ' + f(.72, .45) + ' ' + f(.7, .8) + 'V' + (y + r * 1.15).toFixed(1) +
        'C' + f(.7, 1.5) + ' ' + f(.18, 1.5) + ' ' + f(.18, 1.15) + 'V' + (y + r * .95).toFixed(1) + 'C' + f(.15, .7) + ' ' + f(-1.1, .75) + ' ' + f(-1.1, -.2) + 'Z" fill="' + c + '"/>' + dot(x - r * .4, y - r * .42, r * .2, '#fff', .7); },
    clover: (x, y, r, c) => [0, 1, 2].map(i => { const a = i * Math.PI * 2 / 3 - Math.PI / 2; return [-.42, .42].map(k => dot(x + Math.cos(a + k) * r * .74, y + Math.sin(a + k) * r * .74 - r * .1, r * .4, c)).join('') + dot(x + Math.cos(a) * r * .42, y + Math.sin(a) * r * .42 - r * .1, r * .36, c); }).join('') +
      '<path d="M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'Q' + (x + r * .05).toFixed(1) + ' ' + (y + r * .8).toFixed(1) + ' ' + (x + r * .4).toFixed(1) + ' ' + (y + r * 1.25).toFixed(1) + '" fill="none" stroke="' + c + '" stroke-width="' + (r * .3).toFixed(1) + '" stroke-linecap="round"/>',
    bfly:  (x, y, r, c) => [-1, 1].map(k => { const f = (dx, dy) => (x + k * dx * r).toFixed(1) + ' ' + (y + dy * r).toFixed(1);
      return '<path d="M' + f(0, .1) + 'C' + f(.3, -1.1) + ' ' + f(1.5, -1.5) + ' ' + f(1.3, -.4) + 'C' + f(1.25, .1) + ' ' + f(.8, .15) + ' ' + f(.6, .15) + 'C' + f(1.3, .3) + ' ' + f(1.1, 1.2) + ' ' + f(.5, 1.05) + 'C' + f(.15, .95) + ' ' + f(.05, .5) + ' ' + f(0, .1) + 'Z" fill="' + c + '"/>'; }).join('') +
      '<rect x="' + (x - r * .14).toFixed(1) + '" y="' + (y - r * .75).toFixed(1) + '" width="' + (r * .28).toFixed(1) + '" height="' + (r * 1.6).toFixed(1) + '" rx="' + (r * .14).toFixed(1) + '" fill="' + c + '"/>',
    sun:   (x, y, r, c) => dot(x, y, r * .74, c) + [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i * Math.PI / 4; return '<path d="M' + (x + Math.cos(a) * r * .95).toFixed(1) + ' ' + (y + Math.sin(a) * r * .95).toFixed(1) + 'L' + (x + Math.cos(a) * r * 1.3).toFixed(1) + ' ' + (y + Math.sin(a) * r * 1.3).toFixed(1) + '" stroke="' + c + '" stroke-width="' + (r * .32).toFixed(1) + '" stroke-linecap="round"/>'; }).join(''),
    // a pennant on its pole
    flag:  (x, y, r, c) => '<path d="M' + (x - r * .75).toFixed(1) + ' ' + (y - r * 1.2).toFixed(1) + 'V' + (y + r * 1.3).toFixed(1) + '" stroke="' + c + '" stroke-width="' + (r * .32).toFixed(1) + '" stroke-linecap="round"/><path d="M' + (x - r * .6).toFixed(1) + ' ' + (y - r * 1.2).toFixed(1) + 'L' + (x + r * 1.2).toFixed(1) + ' ' + (y - r * .35).toFixed(1) + 'L' + (x - r * .6).toFixed(1) + ' ' + (y + r * .5).toFixed(1) + 'Z" fill="' + c + '"/>',
    apple: (x, y, r, c) => { const f = (dx, dy) => (x + dx * r).toFixed(1) + ' ' + (y + dy * r).toFixed(1);
      return '<path d="M' + f(0, -.5) + 'C' + f(.35, -.95) + ' ' + f(1.2, -.8) + ' ' + f(1.15, .1) + 'C' + f(1.1, .8) + ' ' + f(.6, 1.35) + ' ' + f(.25, 1.25) + 'Q' + f(0, 1.18) + ' ' + f(-.25, 1.25) + 'C' + f(-.6, 1.35) + ' ' + f(-1.1, .8) + ' ' + f(-1.15, .1) + 'C' + f(-1.2, -.8) + ' ' + f(-.35, -.95) + ' ' + f(0, -.5) + 'Z" fill="' + c + '"/><path d="M' + f(0, -.6) + 'Q' + f(.05, -1.1) + ' ' + f(.4, -1.35) + '" fill="none" stroke="' + c + '" stroke-width="' + (r * .28).toFixed(1) + '" stroke-linecap="round"/>'; },
    // an oak leaf, stem down
    oakleaf: (x, y, r, c, face) => { const f = (dx, dy) => (x + dx * r).toFixed(1) + ' ' + (y + dy * r).toFixed(1);
      const half = k => 'Q' + f(.55 * k, -1.35) + ' ' + f(.45 * k, -.75) + 'Q' + f(1.15 * k, -.85) + ' ' + f(.72 * k, -.18) + 'Q' + f(1.35 * k, .1) + ' ' + f(.66 * k, .5) + 'Q' + f(.5 * k, .95) + ' ' + f(0, .85);
      return '<path d="M' + f(0, -1.35) + half(1) + 'V' + (y + r * .85).toFixed(1) + 'M' + f(0, -1.35) + half(-1) + 'Z" fill="' + c + '"/><path d="M' + f(0, .7) + 'V' + (y + r * 1.4).toFixed(1) + '" stroke="' + c + '" stroke-width="' + (r * .3).toFixed(1) + '" stroke-linecap="round"/><path d="M' + f(0, -.7) + 'V' + (y + r * .8).toFixed(1) + '" stroke="' + face + '" stroke-width="' + (r * .16).toFixed(1) + '" stroke-linecap="round"/>'; },
    // a planet and its ring
    orbit: (x, y, r, c, face) => { const e = (w, o) => '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="' + (r * 1.42).toFixed(1) + '" ry="' + (r * .42).toFixed(1) + '" fill="none" stroke="' + o + '" stroke-width="' + (r * w).toFixed(1) + '" transform="rotate(-24 ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"/>';
      return e(.3, c) + dot(x, y, r * .86, c) + '<path d="M' + (x - r * 1.05).toFixed(1) + ' ' + (y + r * .62).toFixed(1) + 'Q' + (x + r * .35).toFixed(1) + ' ' + (y + r * .5).toFixed(1) + ' ' + (x + r * 1.0).toFixed(1) + ' ' + (y - r * .28).toFixed(1) + '" fill="none" stroke="' + face + '" stroke-width="' + (r * .22).toFixed(1) + '"/>'; },
    crown: (x, y, r, c, face) => { const f = (dx, dy) => (x + dx * r).toFixed(1) + ' ' + (y + dy * r).toFixed(1);
      return '<path d="M' + f(-.9, .95) + 'L' + f(-1.15, -.6) + 'L' + f(-.5, .02) + 'L' + f(0, -1.1) + 'L' + f(.5, .02) + 'L' + f(1.15, -.6) + 'L' + f(.9, .95) + 'Z" fill="' + c + '" stroke="' + c + '" stroke-width="1.4" stroke-linejoin="round"/><path d="M' + f(-.72, .56) + 'H' + (x + r * .72).toFixed(1) + '" stroke="' + face + '" stroke-width="' + (r * .2).toFixed(1) + '"/>'; },
    flake: (x, y, r, c) => [0, 1, 2, 3, 4, 5].map(i => { const a = i * Math.PI / 3 - Math.PI / 2, q = (b, k) => (x + Math.cos(b) * r * k).toFixed(1) + ' ' + (y + Math.sin(b) * r * k).toFixed(1);
      return '<path d="M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'L' + q(a, 1.3) + 'M' + q(a - .42, 1.12) + 'L' + q(a, .72) + 'L' + q(a + .42, 1.12) + '" fill="none" stroke="' + c + '" stroke-width="' + (r * .27).toFixed(1) + '" stroke-linecap="round" stroke-linejoin="round"/>'; }).join(''),
    // a bat in flight, wings up: a round head, two ears and a small body
    bat:   (x, y, r, c) => [1, -1].map(k => { const f = (dx, dy) => (x + k * dx * r).toFixed(1) + ' ' + (y + dy * r).toFixed(1);
      return '<path d="M' + f(.05, .1) + 'C' + f(.35, -.35) + ' ' + f(.7, -1.25) + ' ' + f(1.55, -1.1) + 'C' + f(1.3, -.75) + ' ' + f(1.35, -.4) + ' ' + f(1.5, .0) + 'Q' + f(1.12, -.18) + ' ' + f(1.0, .28) + 'Q' + f(.68, .0) + ' ' + f(.5, .5) + 'L' + f(.05, .65) + 'Z" fill="' + c + '"/><path d="M' + f(.05, -.5) + 'L' + f(.3, -.98) + 'L' + f(.4, -.35) + 'Z" fill="' + c + '"/>'; }).join('') + dot(x, y - r * .22, r * .42, c) +
      '<ellipse cx="' + x.toFixed(1) + '" cy="' + (y + r * .5).toFixed(1) + '" rx="' + (r * .34).toFixed(1) + '" ry="' + (r * .62).toFixed(1) + '" fill="' + c + '"/>',
    column: (x, y, r, c, face) => { r *= .84; const f = (dx, dy) => (x + dx * r).toFixed(1) + ' ' + (y + dy * r).toFixed(1); return '<path d="M' + f(-1, -1.3) + 'H' + (x + r).toFixed(1) + 'V' + (y - .82 * r).toFixed(1) + 'H' + (x + .66 * r).toFixed(1) + 'V' + (y + .82 * r).toFixed(1) + 'H' + (x + r).toFixed(1) + 'V' + (y + 1.3 * r).toFixed(1) + 'H' + (x - r).toFixed(1) + 'V' + (y + .82 * r).toFixed(1) + 'H' + (x - .66 * r).toFixed(1) + 'V' + (y - .82 * r).toFixed(1) + 'H' + (x - r).toFixed(1) + 'Z" fill="' + c + '"/><path d="M' + f(-.22, -.66) + 'V' + (y + .66 * r).toFixed(1) + 'M' + f(.22, -.66) + 'V' + (y + .66 * r).toFixed(1) + '" stroke="' + face + '" stroke-width="' + (r * .16).toFixed(1) + '"/>'; },
    slipper: (x, y, r, c) => { const f = (dx, dy) => (x + dx * r).toFixed(1) + ' ' + (y + dy * r).toFixed(1); return '<path d="M' + f(1.2, -1.15) + 'C' + f(.8, -1.15) + ' ' + f(.6, -.85) + ' ' + f(.45, -.55) + 'C' + f(.1, .1) + ' ' + f(-.4, .35) + ' ' + f(-.95, .4) + 'C' + f(-1.4, .45) + ' ' + f(-1.5, .7) + ' ' + f(-1.4, 1.05) + 'C' + f(-.6, 1.2) + ' ' + f(.1, 1.05) + ' ' + f(.45, .6) + 'L' + f(.88, .05) + 'L' + f(.95, 1.08) + 'H' + (x + 1.24 * r).toFixed(1) + 'L' + f(1.32, -.4) + 'C' + f(1.42, -.75) + ' ' + f(1.45, -1.05) + ' ' + f(1.2, -1.15) + 'Z" fill="' + c + '" stroke="' + c + '" stroke-width=".8" stroke-linejoin="round"/>'; },
    pin:   (x, y, r, c, face) => { r *= .84; const f = (dx, dy) => (x + dx * r).toFixed(1) + ' ' + (y + dy * r).toFixed(1); return '<path d="M' + f(0, -1.5) + 'C' + f(.55, -1.5) + ' ' + f(.5, -.8) + ' ' + f(.3, -.5) + 'C' + f(.35, -.1) + ' ' + f(.78, .2) + ' ' + f(.7, .75) + 'C' + f(.65, 1.15) + ' ' + f(.45, 1.4) + ' ' + f(.35, 1.45) + 'H' + (x - .35 * r).toFixed(1) + 'C' + f(-.45, 1.4) + ' ' + f(-.65, 1.15) + ' ' + f(-.7, .75) + 'C' + f(-.78, .2) + ' ' + f(-.35, -.1) + ' ' + f(-.3, -.5) + 'C' + f(-.5, -.8) + ' ' + f(-.55, -1.5) + ' ' + f(0, -1.5) + 'Z" fill="' + c + '"/><path d="M' + f(-.4, -.38) + 'H' + (x + .4 * r).toFixed(1) + '" stroke="' + face + '" stroke-width="' + (r * .24).toFixed(1) + '"/>'; },
    bolt:  (x, y, r, c) => { const f = (dx, dy) => (x + dx * r).toFixed(1) + ' ' + (y + dy * r).toFixed(1); return '<path d="M' + f(.45, -1.4) + 'L' + f(-.95, .2) + 'H' + (x - .1 * r).toFixed(1) + 'L' + f(-.5, 1.4) + 'L' + f(.95, -.3) + 'H' + (x + .1 * r).toFixed(1) + 'Z" fill="' + c + '" stroke="' + c + '" stroke-width="1.4" stroke-linejoin="round"/>'; },
    duck:  (x, y, r, c, face) => { const f = (dx, dy) => (x + dx * r).toFixed(1) + ' ' + (y + dy * r).toFixed(1); return '<path d="M' + f(-1.35, -.25) + 'Q' + f(-.7, .15) + ' ' + f(-.05, .0) + 'C' + f(-.4, -.75) + ' ' + f(.05, -1.3) + ' ' + f(.55, -1.2) + 'C' + f(.95, -1.12) + ' ' + f(1.05, -.8) + ' ' + f(1.0, -.65) + 'L' + f(1.5, -.45) + 'L' + f(.95, -.22) + 'C' + f(.85, .05) + ' ' + f(1.1, .3) + ' ' + f(.98, .65) + 'C' + f(.8, 1.15) + ' ' + f(.2, 1.15) + ' ' + f(-.2, 1.12) + 'C' + f(-1.1, 1.1) + ' ' + f(-1.4, .5) + ' ' + f(-1.35, -.25) + 'Z" fill="' + c + '"/>' + dot(x + r * .56, y - r * .72, r * .17, face); },
    lens:  (x, y, r, c) => '<circle cx="' + (x - r * .25).toFixed(1) + '" cy="' + (y - r * .25).toFixed(1) + '" r="' + (r * .74).toFixed(1) + '" fill="none" stroke="' + c + '" stroke-width="' + (r * .42).toFixed(1) + '"/><path d="M' + (x + r * .42).toFixed(1) + ' ' + (y + r * .42).toFixed(1) + 'L' + (x + r * 1.1).toFixed(1) + ' ' + (y + r * 1.1).toFixed(1) + '" stroke="' + c + '" stroke-width="' + (r * .56).toFixed(1) + '" stroke-linecap="round"/>',
    flask: (x, y, r, c, face) => { const f = (dx, dy) => (x + dx * r).toFixed(1) + ' ' + (y + dy * r).toFixed(1); return '<path d="M' + f(-.52, -1.3) + 'H' + (x + .52 * r).toFixed(1) + 'V' + (y - .95 * r).toFixed(1) + 'H' + (x + .34 * r).toFixed(1) + 'V' + (y - .35 * r).toFixed(1) + 'L' + f(1.15, .9) + 'Q' + f(1.25, 1.25) + ' ' + f(.85, 1.25) + 'H' + (x - .85 * r).toFixed(1) + 'Q' + f(-1.25, 1.25) + ' ' + f(-1.15, .9) + 'L' + f(-.34, -.35) + 'V' + (y - .95 * r).toFixed(1) + 'H' + (x - .52 * r).toFixed(1) + 'Z" fill="' + c + '"/>' + dot(x - r * .28, y + r * .72, r * .22, face) + dot(x + r * .3, y + r * .45, r * .16, face); },
    flame: (x, y, r, c, face) => { const f = (dx, dy) => (x + dx * r).toFixed(1) + ' ' + (y + dy * r).toFixed(1); return '<path d="M' + f(.1, -1.5) + 'C' + f(.25, -.85) + ' ' + f(1.05, -.5) + ' ' + f(1.02, .35) + 'C' + f(1.0, 1.0) + ' ' + f(.5, 1.3) + ' ' + f(0, 1.3) + 'C' + f(-.5, 1.3) + ' ' + f(-1.02, 1.0) + ' ' + f(-1.02, .35) + 'C' + f(-1.02, -.1) + ' ' + f(-.75, -.35) + ' ' + f(-.6, -.7) + 'C' + f(-.45, -.45) + ' ' + f(-.35, -.35) + ' ' + f(-.2, -.35) + 'C' + f(-.3, -.8) + ' ' + f(-.15, -1.2) + ' ' + f(.1, -1.5) + 'Z" fill="' + c + '"/><path d="M' + f(.08, .1) + 'C' + f(.2, .4) + ' ' + f(.5, .5) + ' ' + f(.42, .82) + 'C' + f(.3, 1.08) + ' ' + f(-.3, 1.08) + ' ' + f(-.4, .8) + 'C' + f(-.42, .5) + ' ' + f(.0, .4) + ' ' + f(.08, .1) + 'Z" fill="' + face + '"/>'; },
    // a bottle cap
    cap:   (x, y, r, c, face) => { let p = ''; for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, q = r * (i % 2 ? 1.0 : 1.24); p += (i ? ' ' : '') + (x + Math.cos(a) * q).toFixed(1) + ',' + (y + Math.sin(a) * q).toFixed(1); } return '<polygon points="' + p + '" fill="' + c + '"/>' + '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (r * .62).toFixed(1) + '" fill="none" stroke="' + face + '" stroke-width="' + (r * .2).toFixed(1) + '"/>'; },
    play:  (x, y, r, c) => { const f = (dx, dy) => (x + dx * r).toFixed(1) + ' ' + (y + dy * r).toFixed(1); return '<path d="M' + f(-.72, -1.0) + 'L' + f(1.08, 0) + 'L' + f(-.72, 1.0) + 'Z" fill="' + c + '" stroke="' + c + '" stroke-width="' + (r * .42).toFixed(1) + '" stroke-linejoin="round"/>'; },
    // one leaf, with its rib
    sprig: (x, y, r, c, face) => { const f = (dx, dy) => (x + dx * r).toFixed(1) + ' ' + (y + dy * r).toFixed(1); return '<path d="M' + f(1.12, -1.12) + 'C' + f(1.35, .55) + ' ' + f(.3, 1.35) + ' ' + f(-.72, .72) + 'C' + f(-1.35, -.3) + ' ' + f(-.55, -1.35) + ' ' + f(1.12, -1.12) + 'Z" fill="' + c + '"/><path d="M' + f(-1.15, 1.15) + 'L' + f(-.7, .7) + '" stroke="' + c + '" stroke-width="' + (r * .32).toFixed(1) + '" stroke-linecap="round"/><path d="M' + f(-.7, .7) + 'L' + f(.62, -.62) + '" stroke="' + face + '" stroke-width="' + (r * .2).toFixed(1) + '" stroke-linecap="round"/>'; },
    pyr:   (x, y, r, c, face) => { const f = (dx, dy) => (x + dx * r).toFixed(1) + ' ' + (y + dy * r).toFixed(1); return '<path d="M' + f(0, -1.15) + 'L' + f(1.35, .95) + 'H' + (x - 1.35 * r).toFixed(1) + 'Z" fill="' + c + '" stroke="' + c + '" stroke-width="1" stroke-linejoin="round"/><path d="M' + f(0, -.95) + 'L' + f(.42, .95) + '" stroke="' + face + '" stroke-width="' + (r * .22).toFixed(1) + '"/>'; },
    cone:  (x, y, r, c, face) => { const f = (dx, dy) => (x + dx * r).toFixed(1) + ' ' + (y + dy * r).toFixed(1); return '<path d="M' + f(-.24, -1.3) + 'H' + (x + .24 * r).toFixed(1) + 'L' + f(.76, .7) + 'H' + (x + 1.2 * r).toFixed(1) + 'V' + (y + 1.2 * r).toFixed(1) + 'H' + (x - 1.2 * r).toFixed(1) + 'V' + (y + .7 * r).toFixed(1) + 'H' + (x - .76 * r).toFixed(1) + 'Z" fill="' + c + '"/><path d="M' + f(-.5, -.08) + 'H' + (x + .5 * r).toFixed(1) + '" stroke="' + face + '" stroke-width="' + (r * .36).toFixed(1) + '"/>'; },
    eyeball: (x, y, r, c, face) => dot(x, y, r * 1.2, c) + dot(x, y, r * .84, face) + dot(x + r * .12, y + r * .1, r * .48, c),
    // a hex nut
    nut:   (x, y, r, c, face) => { let p = ''; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; p += (i ? ' ' : '') + (x + Math.cos(a) * r * 1.22).toFixed(1) + ',' + (y + Math.sin(a) * r * 1.22).toFixed(1); }
      return '<polygon points="' + p + '" fill="' + c + '" stroke="' + c + '" stroke-width="1.6" stroke-linejoin="round"/>' + dot(x, y, r * .46, face); },
    // an engine's wheel
    spoke: (x, y, r, c) => '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (r * .98).toFixed(1) + '" fill="none" stroke="' + c + '" stroke-width="' + (r * .42).toFixed(1) + '"/>' + [0, 1, 2].map(i => { const a = i * Math.PI / 3 + .52; return '<path d="M' + (x - Math.cos(a) * r).toFixed(1) + ' ' + (y - Math.sin(a) * r).toFixed(1) + 'L' + (x + Math.cos(a) * r).toFixed(1) + ' ' + (y + Math.sin(a) * r).toFixed(1) + '" stroke="' + c + '" stroke-width="' + (r * .26).toFixed(1) + '"/>'; }).join('') + dot(x, y, r * .34, c),
    fish:  (x, y, r, c, face) => { const f = (dx, dy) => (x + dx * r).toFixed(1) + ' ' + (y + dy * r).toFixed(1);
      return '<path d="M' + f(1.45, 0) + 'C' + f(.95, -.95) + ' ' + f(-.1, -1.05) + ' ' + f(-.7, -.15) + 'L' + f(-1.4, -.85) + 'Q' + f(-1.1, 0) + ' ' + f(-1.4, .85) + 'L' + f(-.7, .15) + 'C' + f(-.1, 1.05) + ' ' + f(.95, .95) + ' ' + f(1.45, 0) + 'Z" fill="' + c + '"/>' + dot(x + r * .74, y - r * .2, r * .19, face); },
    // a wrapped sweet
    sweet: (x, y, r, c, face) => { const f = (dx, dy) => (x + dx * r).toFixed(1) + ' ' + (y + dy * r).toFixed(1);
      return [-1, 1].map(k => '<path d="M' + f(.45 * k, 0) + 'L' + f(1.42 * k, -.8) + 'Q' + f(1.15 * k, 0) + ' ' + f(1.42 * k, .8) + 'Z" fill="' + c + '"/>').join('') + dot(x, y, r * .84, c) + '<path d="M' + f(-.32, .42) + 'L' + f(.32, -.42) + '" stroke="' + face + '" stroke-width="' + (r * .28).toFixed(1) + '" stroke-linecap="round"/>'; },
    // three scratches
    claw:  (x, y, r, c) => [-.78, 0, .78].map((d, i) => { const h = i === 1 ? 1.02 : .8; return '<path d="M' + (x + (d + .24) * r).toFixed(1) + ' ' + (y - h * r).toFixed(1) + 'L' + (x + (d - .24) * r).toFixed(1) + ' ' + (y + h * r).toFixed(1) + '" stroke="' + c + '" stroke-width="' + (r * .44).toFixed(1) + '" stroke-linecap="round"/>'; }).join(''),
    // an open book
    book:  (x, y, r, c, face) => { const f = (dx, dy) => (x + dx * r).toFixed(1) + ' ' + (y + dy * r).toFixed(1);
      return '<path d="M' + f(0, -.62) + 'Q' + f(-.7, -1.1) + ' ' + f(-1.4, -.8) + 'V' + (y + .72 * r).toFixed(1) + 'Q' + f(-.7, .45) + ' ' + f(0, .95) + 'Q' + f(.7, .45) + ' ' + f(1.4, .72) + 'V' + (y - .8 * r).toFixed(1) + 'Q' + f(.7, -1.1) + ' ' + f(0, -.62) + 'Z" fill="' + c + '"/><path d="M' + f(0, -.5) + 'V' + (y + .8 * r).toFixed(1) + '" stroke="' + face + '" stroke-width="' + (r * .22).toFixed(1) + '"/>'; },
    // X marks the spot: two strokes of a brush
    xmark: (x, y, r, c) => { const f = (dx, dy) => (x + dx * r).toFixed(1) + ' ' + (y + dy * r).toFixed(1);
      return '<path d="M' + f(-.88, -.92) + 'Q' + f(.1, -.1) + ' ' + f(.9, .95) + 'M' + f(.9, -.85) + 'Q' + f(-.1, .0) + ' ' + f(-.92, .9) + '" fill="none" stroke="' + c + '" stroke-width="' + (r * .62).toFixed(1) + '" stroke-linecap="round"/>'; },
    // three toes and a heel
    track: (x, y, r, c) => { const f = (dx, dy) => (x + dx * r).toFixed(1) + ' ' + (y + dy * r).toFixed(1);
      return '<path d="M' + f(0, .75) + 'L' + f(0, -1.0) + 'M' + f(0, .6) + 'L' + f(-.95, -.6) + 'M' + f(0, .6) + 'L' + f(.95, -.6) + '" stroke="' + c + '" stroke-width="' + (r * .55).toFixed(1) + '" stroke-linecap="round"/>' + dot(x, y + r * .72, r * .52, c); },
    // a deer's print: two halves of a hoof
    hoof:  (x, y, r, c) => { const f = (dx, dy) => (x + dx * r).toFixed(1) + ' ' + (y + dy * r).toFixed(1);
      return [-1, 1].map(k => '<path d="M' + f(.16 * k, 1.1) + 'C' + f(1.0 * k, 1.25) + ' ' + f(1.15 * k, .3) + ' ' + f(.86 * k, -.35) + 'Q' + f(.62 * k, -.95) + ' ' + f(.2 * k, -1.25) + 'Q' + f(.3 * k, -.1) + ' ' + f(.16 * k, 1.1) + 'Z" fill="' + c + '"/>').join(''); },
    // two boughs and a trunk
    pine:  (x, y, r, c) => { r *= .86; const f = (dx, dy) => (x + dx * r).toFixed(1) + ' ' + (y + dy * r).toFixed(1);
      return '<path d="M' + f(0, -1.4) + 'L' + f(.8, -.2) + 'H' + (x + .42 * r).toFixed(1) + 'L' + f(1.12, .85) + 'H' + (x + .26 * r).toFixed(1) + 'V' + (y + 1.4 * r).toFixed(1) + 'H' + (x - .26 * r).toFixed(1) +
        'V' + (y + .85 * r).toFixed(1) + 'H' + (x - 1.12 * r).toFixed(1) + 'L' + f(-.42, -.2) + 'H' + (x - .8 * r).toFixed(1) + 'Z" fill="' + c + '" stroke="' + c + '" stroke-width="1" stroke-linejoin="round"/>'; },
    balloon: (x, y, r, c) => '<ellipse cx="' + x.toFixed(1) + '" cy="' + (y - r * .18).toFixed(1) + '" rx="' + r.toFixed(1) + '" ry="' + (r * 1.16).toFixed(1) + '" fill="' + c + '"/><path d="M' + x.toFixed(1) + ' ' + (y + r * .8).toFixed(1) +
      'L' + (x + r * .4).toFixed(1) + ' ' + (y + r * 1.42).toFixed(1) + 'H' + (x - r * .4).toFixed(1) + 'Z" fill="' + c + '"/>' + dot(x - r * .36, y - r * .55, r * .24, '#fff', .75),
    pea:   (x, y, r, c) => dot(x, y, r * 1.12, c) + dot(x - r * .32, y - r * .36, r * .3, '#fff', .8),
    button: (x, y, r, c, face) => dot(x, y, r * 1.14, c) +
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(q => dot(x + q[0] * r * .34, y + q[1] * r * .34, r * .19, face)).join(''),
    plum:  (x, y, r, c, face) => {
      let s = '';
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * .4 - Math.PI / 2;
        s += dot(x + Math.cos(a) * r * .68, y + Math.sin(a) * r * .68, r * .56, c);
      }
      return s + dot(x, y, r * .3, face);
    },
    drop:  (x, y, r, c) => {
      const f = (dx, dy) => (x + dx * r).toFixed(1) + ' ' + (y + dy * r).toFixed(1);
      return '<path d="M' + f(0, -1.36) + 'C' + f(.5, -.6) + ' ' + f(.98, -.1) + ' ' + f(.98, .3) + 'C' + f(.98, .86) + ' ' +
        f(.55, 1.2) + ' ' + f(0, 1.2) + 'C' + f(-.55, 1.2) + ' ' + f(-.98, .86) + ' ' + f(-.98, .3) + 'C' + f(-.98, -.1) + ' ' +
        f(-.5, -.6) + ' ' + f(0, -1.36) + 'Z" fill="' + c + '"/>';
    }
  };
})();
function dieSvg(v, held) {
  const d = diceSkin();
  const face = held ? d.held : d.face, ink = held ? d.heldPip : d.pip, inks = held ? d.heldPips : d.pips;
  const box = (x, y, w, h, rx, c, more) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h +
    '" rx="' + rx + '" fill="' + c + '"' + (more || '') + '/>';
  // the side under the face is what makes it a block and not a card
  let s = '<svg viewBox="0 0 100 100" aria-hidden="true">' +
    box(5, 5, 90, 90, d.rx, held ? d.heldSide : d.side) + box(7, 6, 86, 82, d.rx * .9, face) +
    DMAT[d.mat](held ? d.heldPip : d.edge) +
    box(5, 5, 90, 90, d.rx, 'none', ' stroke="' + (held ? '#17100a' : d.edge) + '" stroke-width="' + (held ? 9 : 3) + '"') +
    (held ? box(5, 5, 90, 90, d.rx, 'none', ' stroke="#ffd23f" stroke-width="6"') : '');
  const at = PIPS[v] || [];
  at.forEach(([x, y], i) => {
    // the face is centred a little above the block it sits on
    s += DPIP[d.shape](x * 100, y * 100 - 2.5, v === 1 ? 14 : 8.6, inks ? inks[v === 1 ? 0 : i] : ink, face);
  });
  return s + '</svg>';
}

/* ---------- play ---------- */
function diceCanAfford() { return BANK.wallet >= CFG.DICE_BUYIN; }

// Abandoning a card in progress used to buy the next one in the SAME tap: one
// mis-tap on a phone threw away a card and spent the buy-in again, with nothing
// asked and nothing undoable. The first tap now only arms it.
let diceArmed = 0;
function diceDisarm() { if (diceArmed) { diceArmed = 0; diceRender(); } }

function diceNew() {
  initAudio();
  if (dice && !dice.over && !diceArmed) {
    diceArmed = 1;
    diceRender();
    diceSay('Abandon this card?',
            'Tap again to confirm. No refund.');
    setTimeout(diceDisarm, 5000);
    return;
  }
  diceArmed = 0;
  houseStake(CFG.DICE_BUYIN);
  if (!diceCanAfford()) {
    diceSay('Wallet is short.', 'A card is Ƶ' + CFG.DICE_BUYIN.toLocaleString() + '.');
    return;
  }
  if (!bankSpend(CFG.DICE_BUYIN)) return;
  potBet(CFG.DICE_BUYIN);
  const card = {};
  for (const c of DICE_CATS) card[c.k] = null;
  // fixed at purchase, like the bingo draw
  const per = diceRolls();
  dice = { vals: [0,0,0,0,0], held: [false,false,false,false,false], rolls: per, per: per,
           round: 1, card: card, over: false, table: diceTable() };
  SFX.swap();
  diceSay('Round 1 of 13. ' + (per === 3 ? 'Three' : 'Four') + ' rolls.', 'Tap a die after a roll to hold it.');
  diceRender();
}

function diceRoll() {
  if (!dice || dice.over || dice.rolls <= 0) return;
  initAudio();
  // which dice actually moved, so only those tumble: a held die staying
  // perfectly still is how you read that it was held
  dice.tumble = [];
  for (let i = 0; i < 5; i++) if (!dice.held[i]) { dice.vals[i] = 1 + rnd(6); dice.tumble.push(i); }
  const rolled = dice.tumble.slice();
  diceArmed = 0;
  dice.rolls--;
  cabSave();
  SFX.tick();
  const left = dice.rolls;
  diceSay(left ? left + (left === 1 ? ' roll left.' : ' rolls left.') : 'Pick a box.',
          left ? 'Hold the ones to keep.' : 'Or take the one marked.');
  if (!left) { dockTurn(); if (dice.round >= 13) { const mine = dice; setTimeout(() => { if (dice === mine && !dice.over && !dice.rolls) diceScoreIn(diceBest(dice.card, dice.vals).k); }, 1300); } }      // one box left: it fills itself
  diceRender();
  diceFaceRoll(rolled);
}

// A die that wobbles while showing its answer the whole time is not rolling,
// it is nodding. The faces cycle through other numbers for the length of the
// tumble and land on the one already decided -- the value was picked above,
// this only withholds it for four tenths of a second.
//
let diceSpinTok = 0;
function diceFaceRoll(which) {
  if (!which || !which.length) return;
  const steps = 5, gap = 72;
  const row = document.getElementById('dicerow');
  if (!row) return;
  const tok = ++diceSpinTok;
  let n = 0;
  const tick = () => {
    // a new roll, a new card, or leaving the screen all cancel this one
    if (tok !== diceSpinTok || !dice || dice.over) return;
    if (n >= steps) { diceRender(); return; }    // land on what was decided
    for (const i of which) {
      const b = row.children[i];
      if (b) b.innerHTML = dieSvg(1 + rnd(6), false);
    }
    n++;
    setTimeout(tick, gap);
  };
  setTimeout(tick, 40);
}

// the main button: roll, or when the rolls are gone, take the pick
function diceMain() {
  if (!dice || dice.over || dice.rolls) { diceRoll(); return; }
  if (!dockSettling()) diceScoreIn(diceBest(dice.card, dice.vals).k);
}
function diceHold(i) {
  diceSpinTok++;
  if (!dice || dice.over || dice.rolls === dice.per) return;   // nothing to hold before the first roll
  dice.held[i] = !dice.held[i];
  SFX.swap();
  diceRender();
}

function diceScoreIn(cat) {
  if (!dice || dice.over || dice.rolls === dice.per) return;   // must roll before scoring
  if (dice.card[cat] !== null) return;
  const got = diceScore(cat, dice.vals);
  dice.card[cat] = got;
  got ? SFX.clear(2) : SFX.wear();
  if (dice.round >= 13) { diceFinish(); return; }
  dice.round++;
  dice.rolls = dice.per;
  dice.held = [false,false,false,false,false];
  dice.vals = [0,0,0,0,0];
  const up = diceUpper(dice.card), need = CFG.DICE_BONUS_AT - up;
  diceSay('Round ' + dice.round + ' of 13.',
          need > 0 ? need + ' more up top for the bonus.' : 'Bonus earned!');
  diceRender();
}

function diceFinish() {
  const total = diceTotal(dice.card);
  // priced on the table the card was BOUGHT under
  let mult = 0; for (const [at, m] of dice.table) if (total >= at) { mult = m; break; }
  const won = Math.round(CFG.DICE_BUYIN * mult);
  dice.over = true;
  cabSave();
  dice.total = total; dice.won = won;
  if (won > 0) { bankEarn(won); SFX.coins(2); } else SFX.wear();
  const net = won - CFG.DICE_BUYIN;
  diceSay(wonSay(won), total + ' points.', net > 0 ? true : undefined);
  diceRender();
}

function diceSay(a, b, up) {
  const n = document.getElementById('dicenet');
  n.textContent = a;
  n.className = up === true ? 'up' : up === false ? 'down' : '';
  document.getElementById('dicedet').textContent = b || '';
}

/* ---------- drawing ---------- */
function diceRender() {
  const row = document.getElementById('dicerow');
  const playing = !!dice && !dice.over;
  row.innerHTML = '';
  for (let i = 0; i < 5; i++) {
    const b = document.createElement('button');
    const rolled = dice && dice.tumble && dice.tumble.indexOf(i) >= 0;
    b.className = 'die' + (dice && dice.held[i] ? ' held' : '') + (rolled ? ' tumble' : '');
    // staggered, so five dice do not move as one object
    if (rolled) b.style.animationDelay = (i * 45) + 'ms';
    // `rolls` counts rolls REMAINING, so holds are locked only before the
    // first roll of a round. Hardcoded to 3, a four-roll card had its holds
    // disabled from the second roll on -- the upgrade made the game worse.
    b.disabled = !playing || dice.rolls === dice.per;
    b.innerHTML = dieSvg(dice ? dice.vals[i] : 0, dice && dice.held[i]);
    b.setAttribute('aria-pressed', String(!!(dice && dice.held[i])));
    b.setAttribute('aria-label', 'Die ' + (i+1) + (dice && dice.vals[i] ? ', showing ' + dice.vals[i] : '') +
                                 (dice && dice.held[i] ? ', held' : ''));
    b.addEventListener('click', () => diceHold(i));
    row.appendChild(b);
  }
  // the tumble is spent: a later render for a hold or a score must not replay it
  if (dice) dice.tumble = null;
  const rb = document.getElementById('diceroll');
  const pick = playing && !dice.rolls ? diceBest(dice.card, dice.vals) : null, pickN = pick ? diceScore(pick.k, dice.vals) : 0;
  rb.disabled = !playing;
  rb.textContent = !dice ? 'ROLL' : pick ? (pickN ? 'Take ' + pickN + ' in ' + pick.n : 'Give up ' + pick.n) : dice.rolls === dice.per ? 'ROLL' : 'ROLL AGAIN (' + dice.rolls + ')';
  const live = !!(dice && !dice.over), nb = document.getElementById('dicenew');
  rb.style.display = live ? '' : 'none';
  dockSwap(nb, live, 'dicedock', 'dicemore');
  nb.textContent =
    diceArmed ? 'Tap again to abandon' :
    dice && !dice.over ? 'Abandon this card' : 'New card — Ƶ' + CFG.DICE_BUYIN.toLocaleString();

  const tb = document.getElementById('dicecard');
  tb.innerHTML = '';
  const canScore = playing && dice.rolls < dice.per;
  for (const c of DICE_CATS) {
    const tr = document.createElement('tr');
    const done = dice && dice.card[c.k] !== null;
    const prev = canScore && !done ? diceScore(c.k, dice.vals) : null;
    tr.className = done ? 'done' : (canScore ? 'open' : '') + (pick === c ? ' pick' : '');
    const nameCell = '<td>' + c.n + '<small>' + c.h + '</small></td>';
    tr.innerHTML = nameCell + '<td class="m">' +
      (done ? '<b>' + dice.card[c.k] + '</b>'
            : canScore ? '<span class="prev">' + prev + '</span>' : '&mdash;') + '</td>';
    if (canScore && !done) {
      tr.tabIndex = 0;
      tr.setAttribute('role', 'button');
      tr.setAttribute('aria-label', 'Score ' + prev + ' in ' + c.n);
      const go = () => diceScoreIn(c.k);
      tr.addEventListener('click', go);
      tr.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    }
    tb.appendChild(tr);
    if (c.k === 'sixes') {
      const up = dice ? diceUpper(dice.card) : 0;
      const got = up >= CFG.DICE_BONUS_AT;
      const b = document.createElement('tr');
      b.className = 'sub';
      b.innerHTML = '<td>Upper bonus<small>' + CFG.DICE_BONUS + ' if these six reach ' +
        CFG.DICE_BONUS_AT + '</small></td><td class="m">' + up + ' / ' + CFG.DICE_BONUS_AT +
        (got ? ' <b>+' + CFG.DICE_BONUS + '</b>' : '') + '</td>';
      tb.appendChild(b);
    }
  }
  const tot = document.createElement('tr');
  tot.className = 'tot';
  tot.innerHTML = '<td>Total</td><td class="m"><b>' + (dice ? diceTotal(dice.card) : 0) + '</b></td>';
  tb.appendChild(tot);
}

function diceBuildPaytable() {
  const t = document.getElementById('dicepay');
  let html = '<tr><td><b>Final score</b></td><td class="m">Pays</td></tr>';
  const tbl = diceTable();
  for (const [at, m] of tbl)
    html += '<tr><td>' + at + ' or more</td><td class="m">' + m + '×</td></tr>';
  html += '<tr><td>under ' + tbl[tbl.length-1][0] + '</td><td class="m">nothing</td></tr>';
  t.innerHTML = html;
  document.getElementById('dicertp').textContent =
    'A card is Ƶ' + CFG.DICE_BUYIN.toLocaleString() + ' and the table above is in multiples of it. ' +
    'This is the one cabinet where how you play moves the Ƶash, so it has no ' +
    'single return. Over 150,000 games at ' + diceRolls() + ' rolls a round: taking the ' +
    'biggest score each turn returns about ' + diceMode().plain + '%, taking the pick on the button about 109%, and chasing the ' +
    'straights and the upper bonus returns about ' + diceMode().well + '%. Both measured through ' +
    'this exact table. Play well and the cabinet pays out more than it takes — that is ' +
    'the point of putting a game of judgment on the floor, and we would rather say so ' +
    'than quote you one number that is true for nobody.';
}

// The rolls picker, shown only once the unlock is bought.
function diceBuildRolls() {
  const box = document.getElementById('rollbox');
  if (!box) return;
  const own = BANK.owned && BANK.owned.indexOf('fourth') >= 0;
  box.style.display = own ? '' : 'none';
  if (!own) return;
  const row = document.getElementById('rollrow');
  row.innerHTML = '';
  for (const n of CFG.DICE_ROLL_CHOICES) {
    const b = document.createElement('button');
    b.textContent = n + ' rolls';
    b.setAttribute('aria-pressed', String(diceRolls() === n));
    b.disabled = !!(dice && !dice.over);
    b.addEventListener('click', () => {
      BANK.rolls = n; bankSave(); SFX.swap();
      diceBuildPaytable(); diceBuildRolls(); diceRender();
    });
    row.appendChild(b);
  }
  document.getElementById('rollnote').textContent =
    'A fourth roll lifts a plain average from 178 to 203, so the bands move up with it ' +
    'rather than the machine quietly getting looser. Both modes return about ' +
    CFG.DICE_MODES[3].plain + '% played plainly and a little over 100% played well.';
}
