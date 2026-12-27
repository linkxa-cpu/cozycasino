"use strict";

/* ============================ icons ============================
   A person or a plain symbol, in a casino chip. A person is a face, some hair
   and a shirt; a symbol is any one from a look you own (J's idea). This file is what a person is
   and how one is drawn; people.js is the screen that makes them.

   Everything that makes a person look like somebody is free and always will be:
   skin, hair, eyes, glasses, and a shirt in any color.
   Hats and outfits come with the looks they belong to, and are never sold apart.

   A person is saved as short words, one for each part, so a save can be read and
   checked. Anything it does not know becomes the first of its kind. */
const AV_SKIN = [['#ffe3cb', '#f2b48c', '#8a4a2c'], ['#fbd0a4', '#e39e68', '#7a3f1c'], ['#f0bd88', '#cd8a50', '#683414'], ['#e6ab77', '#bf7a44', '#5c2d12'],
  ['#c4854f', '#955628', '#43200c'], ['#96603a', '#6b3c1e', '#321607'], ['#6d4229', '#4a2814', '#210d04'], ['#5e3a29', '#3c2217', '#190b05']];
const AV_HAIR = { black: ['#4a4652', '#25222c', '#0f0d14'], brown: ['#a8683a', '#6f3f1e', '#34190a'], chestnut: ['#c8622e', '#8e3a16', '#401405'], blonde: ['#ffe89a', '#e6b548', '#7a5410'],
  red: ['#ff9a5a', '#d9541e', '#6a1f06'], grey: ['#d8dce6', '#9ba2b2', '#4a5060'], white: ['#ffffff', '#d6dae6', '#646a7a'], pink: ['#ffb8dc', '#ee64a8', '#7a1a4c'],
  purple: ['#d0a8ff', '#8a4ee0', '#381470'], blue: ['#9fd8ff', '#3f8ee0', '#123f78'], green: ['#a8f0b0', '#3aa860', '#0e4a26'] };
const AV_TOP = { red: ['#ff7f70', '#d82f36', '#5a0a10'], orange: ['#ffb060', '#e87420', '#5e2604'], yellow: ['#ffe27a', '#eaae22', '#5e3c04'], green: ['#7cd878', '#2f964c', '#0c3c1c'], teal: ['#5ad0c0', '#1f8a88', '#063a3c'],
  blue: ['#6fa4f0', '#2f5fc4', '#0f2658'], purple: ['#c79cff', '#7a4ad0', '#2c0f5a'], pink: ['#ff9ac8', '#e0508e', '#5a0c34'], white: ['#ffffff', '#d8e0ec', '#4a5670'], black: ['#565e70', '#2a303e', '#0b0e15'] };
const AV_CHIP = { red: ['#d2303c', '#fff'], orange: ['#ff8a2a', '#fff'], gold: ['#e8a020', '#3a1c04'], green: ['#1f7a4c', '#fff'], teal: ['#18a0b8', '#fff'], blue: ['#2f6fd6', '#fff'], purple: ['#7a3fd0', '#fff'], pink: ['#d8447e', '#fff'], black: ['#232a36', '#ffcf3a'], white: ['#eef1f6', '#d2303c'] };
const AV_BACK = { sky: ['#bfe6ff', '#5a9ad0'], mint: ['#a9e0bd', '#3f9668'], sea: ['#8fe0e4', '#2f8a9c'], sun: ['#ffe28a', '#e0a02a'], peach: ['#ffd2b0', '#e08a5c'], rose: ['#ffcfe2', '#d47ba4'], lilac: ['#d9c6ff', '#8a64cc'], night: ['#5a6fa8', '#1c2448'], stone: ['#d4d8e0', '#868e9e'], wine: ['#c06a80', '#5a1a30'] };
// eyes: the light of the iris, and its shade under the lid. Dark is all one ink, as every eye was at first
const AV_IRIS = { dark: ['#4a3228', '#24140e'], brown: ['#b06a34', '#6a3612'], hazel: ['#c09a3c', '#5c6a24'], amber: ['#f0b030', '#a8620c'], green: ['#5cc878', '#1c7a40'], teal: ['#48d0c8', '#107a80'],
  blue: ['#5ab4ff', '#1f5fc4'], ice: ['#c4ecff', '#6aa8d4'], grey: ['#c4ccd8', '#6c7688'], violet: ['#c08cff', '#6a34c0'], pink: ['#ff9ccc', '#d03c84'] };
// Frames, lenses and earrings each have a color of their own, so any frame can be
// a pair of sunglasses. An array is a frame of more than one color.
const AV_FRAME = { black: '#23262e', tortoise: ['#b8742c', '#4a240c', '#8a4c1a', '#381a08'], brown: '#7a4420', red: '#c8283a', pink: '#e0509a', orange: '#e87420', yellow: '#eebc24', green: '#2a8c4e', teal: '#148c96',
  blue: '#2c68c8', navy: '#1c2e62', purple: '#7a44c4', gold: '#d09a24', rosegold: '#d88c7a', silver: '#aab4c2', white: '#f6f8fc', clear: '#cfdfec' };
const AV_LENS = { clear: ['#e4f3ff', '#d4ecff', .24], smoke: ['#5a6272', '#2c323e', .72], black: ['#262b36', '#12151c', .92], brown: ['#5a3012', '#a8662c', .78], green: ['#22503a', '#5a9270', .78], blue: ['#1c4ea8', '#6cb8f4', .74],
  purple: ['#5a2a9a', '#b48cf0', .72], rose: ['#e85a92', '#ffc0d8', .62], red: ['#a81430', '#f0606c', .72], orange: ['#d8540c', '#ffb850', .68], yellow: ['#f0b010', '#fff08a', .58], mirror: ['#f2f8ff', '#6c88b4', .90], sunset: ['#6a2a9a', '#ff9a4a', .84] };
const AV_GEM = { gold: '#ffc936', silver: '#d4dce8', pearl: '#ffffff', rosegold: '#f0a494', red: '#e02c44', pink: '#ff74b4', orange: '#ff8a2a', yellow: '#ffe24a', green: '#2cb466', teal: '#22bcc0', blue: '#3a84f0', purple: '#9a5cf0', black: '#2a2e3a' };
/* One lens, the nose to the left of it; the other is its mirror. w is the frame,
   top a heavier brow, open a frame with nothing under the lens. */
const avRing = (a, b) => `M${-a} 0A${a} ${b} 0 1 0 ${a} 0A${a} ${b} 0 1 0 ${-a} 0Z`;
const AV_GLASS = {
  round: { d: avRing(.062, .062), w: .018 }, biground: { d: avRing(.077, .077), w: .020 }, wire: { d: avRing(.060, .060), w: .010 }, oval: { d: avRing(.069, .048), w: .017 },
  square: { d: 'M-.062 -.048Q-.062 -.056 -.052 -.056H.058Q.068 -.056 .068 -.046V.034Q.068 .052 .05 .052H-.046Q-.062 .052 -.062 .036Z', w: .020 },
  slim: { d: 'M-.066 -.030H.072V.018Q.072 .032 .058 .032H-.052Q-.066 .032 -.066 .018Z', w: .017 },
  oversize: { d: 'M-.074 -.066H.082V.04Q.082 .074 .048 .074H-.044Q-.074 .074 -.074 .04Z', w: .022 },
  cat: { d: 'M-.062 -.040L.086 -.074Q.078 .046 .004 .050Q-.062 .050 -.062 -.040Z', w: .020 },
  aviator: { d: 'M-.058 -.050H.066Q.080 -.046 .076 -.014Q.062 .068 .006 .068Q-.052 .068 -.066 -.020Q-.070 -.048 -.058 -.050Z', w: .013, bar: 1 },
  brow: { d: 'M-.062 -.046H.070V.012Q.064 .052 .004 .052Q-.056 .052 -.062 .012Z', w: .011, top: 'M-.066 -.046H.078' },
  half: { d: 'M-.062 -.044H.070V.012Q.064 .046 .004 .046Q-.056 .046 -.062 .012Z', w: .015, open: 'M-.063 -.012V-.044H.071V-.012' },
  hex: { d: 'M-.034 -.056H.036L.070 0L.036 .056H-.034L-.068 0Z', w: .016 },
  reader: { d: 'M-.062 -.014H.066Q.062 .044 .002 .044Q-.058 .044 -.062 -.014Z', w: .014, low: .034 },
  heart: { d: 'M0 .066C-.05 .034 -.080 .006 -.076 -.030C-.070 -.066 -.018 -.070 0 -.036C.018 -.070 .070 -.066 .076 -.030C.080 .006 .05 .034 0 .066Z', w: .018 },
  star: { d: 'M0 -.080L.023 -.028L.080 -.023L.037 .014L.050 .070L0 .040L-.050 .070L-.037 .014L-.080 -.023L-.023 -.028Z', w: .017 }
};
/* An outfit is a shirt, a hat or both, and is worn by anyone who could wear the
   look it comes with: owned, or today's to try. Its colors are its own. */
const AV_FITS = {
  winter:  { shirt: ['ugly', ['#f0505a', '#b81c34', '#4a0612']], hat: 1 }, pirate: { shirt: ['pirate', ['#8a2038', '#560c20', '#24040c']], hat: 1 },
  space:   { shirt: ['space', ['#ffffff', '#cfd9e8', '#1f2d4d']] },        castle: { shirt: ['castle', ['#a04ad0', '#5a1f86', '#260a40']], hat: 1 },
  hween:   { shirt: ['blouse', ['#7a4ac8', '#3f1f86', '#160838']], hat: 1 }, stpat: { shirt: ['suit', ['#4cc870', '#167a3c', '#04301a']], hat: 1 },
  bday:    { shirt: ['bday', ['#ff7ab8', '#d8388a', '#5a0a38']], hat: 1 }, july:   { shirt: ['july', ['#4a74d0', '#22459a', '#0c1c48']], hat: 1 },
  music:   { shirt: ['music', ['#4a5060', '#20242e', '#08090d']], hat: 1 }, xmas:   { shirt: ['santa', ['#ff6a60', '#c8202e', '#5a0810']], hat: 1 },
  bakery:  { shirt: ['chef', ['#ffffff', '#dfe6f0', '#46526a']], hat: 1 }, easter: { shirt: ['easter', ['#c8a8f4', '#9a70dc', '#3c2070']], hat: 1 }
};
const AV_BASIC = ['tee', 'stripe', 'button', 'hoodie', 'cardigan', 'suit', 'blouse', 'hawaii', 'overalls'];
const AV_FREEHAT = ['cap', 'straw', 'beret'];
// every part, and what it may be. The first is what a stranger gets.
const AV_PARTS = {
  kind: ['person', 'symbol'],
  skin: AV_SKIN.map((c, i) => i), face: ['round', 'long', 'wide', 'heart', 'square'],
  hair: ['short', 'crew', 'buzz', 'spike', 'curls', 'afro', 'bob', 'bun', 'pony', 'long', 'wavy', 'braids', 'locs', 'sides', 'scarf', 'none'], hc: Object.keys(AV_HAIR),
  eyes: ['dot', 'lash', 'happy', 'wide', 'wink', 'sleepy', 'calm'], ic: Object.keys(AV_IRIS), brow: ['soft', 'thick', 'flat', 'arch', 'none'], nose: ['dot', 'button', 'wide', 'line', 'long'],
  mouth: ['smile', 'grin', 'lips', 'smirk', 'flat', 'oh', 'tongue'], beard: ['none', 'stubble', 'stache', 'goatee', 'full'],
  glasses: ['none'].concat(Object.keys(AV_GLASS)), gc: Object.keys(AV_FRAME), lens: Object.keys(AV_LENS), ear: ['none', 'stud', 'hoop', 'bighoop', 'drop', 'dangle', 'heart', 'star'], ec: Object.keys(AV_GEM), neck: ['none', 'pearls', 'bow', 'scarf'],
  freckles: [0, 1],
  shirt: AV_BASIC.concat(Object.keys(AV_FITS)), color: Object.keys(AV_TOP), hat: ['none'].concat(AV_FREEHAT, Object.keys(AV_FITS).filter(k => AV_FITS[k].hat)),
  chip: Object.keys(AV_CHIP), bg: Object.keys(AV_BACK)
};
const AV_NUDGE = ['eyeUp', 'eyeSize', 'eyeGap', 'browUp', 'noseUp', 'noseSize', 'mouthUp', 'mouthSize'];
const AV_SAY = {        // what each choice is called, for anyone who hears the screen instead of seeing it
  skin: ['Porcelain', 'Peach', 'Honey', 'Tan', 'Bronze', 'Brown', 'Deep brown', 'Ebony'],
  hair: { short: 'Side swept', crew: 'Flat top', buzz: 'Buzz cut', spike: 'Spikes', curls: 'Curls', afro: 'Afro', bob: 'Bob with bangs', bun: 'Top knot', pony: 'Ponytail', long: 'Long and straight', wavy: 'Long and wavy', braids: 'Two braids', locs: 'Locs', sides: 'Bald on top', scarf: 'Headscarf', none: 'Bald' },
  eyes: { dot: 'Bright', lash: 'Lashes', happy: 'Smiling', wide: 'Wide', wink: 'Wink', sleepy: 'Sleepy', calm: 'Closed' }, brow: { soft: 'Soft', thick: 'Thick', flat: 'Flat', arch: 'Arched', none: 'None' },
  nose: { dot: 'Small', button: 'Button', wide: 'Wide', line: 'Side view', long: 'Long' }, mouth: { smile: 'Smile', grin: 'Grin', lips: 'Lipstick', smirk: 'Smirk', flat: 'Straight', oh: 'Surprised', tongue: 'Laughing' },
  beard: { none: 'Clean shaven', stubble: 'Stubble', stache: 'Mustache', goatee: 'Goatee', full: 'Full beard' }, glasses: { none: 'No glasses', round: 'Round', biground: 'Big round', wire: 'Wire round', oval: 'Oval', square: 'Square', slim: 'Slim', oversize: 'Oversized', cat: 'Cat eye', aviator: 'Aviator', brow: 'Browline', half: 'Half rim', hex: 'Hexagon', reader: 'Readers', heart: 'Hearts', star: 'Stars' },
  ear: { none: 'No earrings', stud: 'Studs', hoop: 'Hoops', bighoop: 'Big hoops', drop: 'Drops', dangle: 'Dangles', heart: 'Hearts', star: 'Stars' }, gc: { rosegold: 'Rose gold' }, ec: { rosegold: 'Rose gold' }, lens: { black: 'Dark' }, neck: { none: 'Nothing', pearls: 'Pearls', bow: 'Bow tie', scarf: 'Scarf' },
  shirt: { tee: 'T-shirt', stripe: 'Stripes', button: 'Button-up', hoodie: 'Hoodie', cardigan: 'Cardigan', suit: 'Suit', blouse: 'Blouse', hawaii: 'Hawaiian', overalls: 'Overalls' }, hat: { none: 'No hat', cap: 'Cap', straw: 'Sun hat', beret: 'Beret' }
};
const avSay = (part, id) => (AV_SAY[part] && AV_SAY[part][id]) || (AV_FITS[id] ? SYMBOLSETS[id].name : String(id).charAt(0).toUpperCase() + String(id).slice(1));

/* Made whole and safe from whatever was in the save. */
function avClean(p) {
  const o = { name: '' }; p = p && typeof p === 'object' ? p : {};
  // the first icons had one pair of sunglasses, and studs that were always pearl
  if (p.glasses === 'shades') p = Object.assign({}, p, { glasses: 'aviator', lens: 'black' });
  if (p.ear === 'stud' && !p.ec) p = Object.assign({}, p, { ec: 'pearl' });
  o.name = typeof p.name === 'string' ? p.name.replace(/[\u0000-\u001f]/g, '').trim().slice(0, 12).trim() : '';
  for (const k in AV_PARTS) o[k] = AV_PARTS[k].indexOf(p[k]) >= 0 ? p[k] : AV_PARTS[k][0];
  o.nudge = {}; for (const k of AV_NUDGE) { const v = p.nudge && p.nudge[k]; o.nudge[k] = Number.isInteger(v) && v >= -3 && v <= 3 ? v : 0; }
  const sym = a => Array.isArray(a) && SYMBOLSETS[a[0]] && a[1] >= 0 && a[1] < 6 && a[1] % 1 === 0 ? [a[0], a[1]] : null;
  o.print = sym(p.print); o.sym = sym(p.sym) || ['classic', 4];      // the horseshoe
  return o;
}
/* What a person is wearing now. An outfit from a look that is no longer to hand,
   such as yesterday's try-on, waits in the closet: it is kept in the save, and
   comes back with the look. */
const avMay = set => avShowAll || canWear('symbols', set);
function avLook(p) {
  const o = Object.assign({}, p, { nudge: p.nudge || {} });
  for (const k of AV_NUDGE) if (!o.nudge[k]) o.nudge = Object.assign({}, o.nudge, { [k]: 0 });
  const fit = AV_FITS[p.shirt], ok = fit && avMay(p.shirt);
  o.cut = fit ? (ok ? fit.shirt[0] : 'plain') : p.shirt; o.top = ok ? fit.shirt[1] : AV_TOP[p.color];
  if (!o.sym || !avMay(o.sym[0])) o.sym = ['classic', o.sym ? o.sym[1] : 4];
  if (o.cut === 'tee' && p.print && !avMay(p.print[0])) o.print = null;
  if (o.hat === 'none' || (AV_FITS[o.hat] && !avMay(o.hat))) o.hat = '';
  if (o.neck === 'none') o.neck = ''; if (o.ear === 'none') o.ear = '';
  return o;
}
/* The faces to start from, all in free clothes. */
const AV_FOLK = [
  { skin: 0, hair: 'curls', hc: 'white', ic: 'blue', glasses: 'cat', gc: 'pink', eyes: 'lash', mouth: 'lips', neck: 'pearls', ear: 'drop', ec: 'pink', shirt: 'cardigan', color: 'purple', chip: 'pink', bg: 'rose' },
  { skin: 1, face: 'wide', hair: 'sides', hc: 'grey', beard: 'stache', glasses: 'round', eyes: 'happy', nose: 'wide', neck: 'bow', shirt: 'suit', color: 'blue', chip: 'green', bg: 'mint' },
  { skin: 4, hair: 'locs', hc: 'black', eyes: 'lash', mouth: 'grin', nose: 'wide', ear: 'hoop', shirt: 'blouse', color: 'yellow', chip: 'gold', bg: 'sea' },
  { skin: 0, hair: 'short', hc: 'red', ic: 'green', beard: 'full', mouth: 'grin', freckles: 1, shirt: 'overalls', color: 'red', chip: 'black', bg: 'peach' },
  { skin: 1, hair: 'long', hc: 'black', eyes: 'happy', glasses: 'biground', gc: 'gold', ear: 'stud', shirt: 'tee', color: 'white', print: ['classic', 0], chip: 'purple', bg: 'lilac' },
  { skin: 5, face: 'long', hair: 'crew', hc: 'black', eyes: 'dot', glasses: 'brow', gc: 'black', brow: 'thick', nose: 'line', mouth: 'smirk', shirt: 'hoodie', color: 'teal', chip: 'teal', bg: 'sun' },
  { skin: 3, hair: 'wavy', hc: 'brown', ic: 'hazel', eyes: 'lash', shirt: 'stripe', color: 'blue', chip: 'green', bg: 'peach' },
  { skin: 0, face: 'heart', hair: 'bob', hc: 'blonde', ic: 'blue', mouth: 'grin', freckles: 1, glasses: 'round', gc: 'blue', shirt: 'tee', color: 'pink', print: ['classic', 2], chip: 'red', bg: 'sky' },
  { skin: 7, hair: 'pony', hc: 'pink', ic: 'amber', eyes: 'lash', mouth: 'lips', ear: 'bighoop', ec: 'silver', shirt: 'button', color: 'white', chip: 'black', bg: 'mint' },
  { skin: 2, face: 'square', hair: 'buzz', hc: 'brown', beard: 'stubble', glasses: 'oversize', gc: 'tortoise', lens: 'brown', mouth: 'grin', shirt: 'hawaii', color: 'teal', chip: 'orange', bg: 'sun' },
  { skin: 3, hair: 'scarf', hc: 'purple', ic: 'brown', eyes: 'lash', mouth: 'smile', shirt: 'cardigan', color: 'pink', chip: 'purple', bg: 'sky' },
  { skin: 6, face: 'round', hair: 'afro', hc: 'black', beard: 'goatee', eyes: 'wide', mouth: 'grin', shirt: 'button', color: 'orange', chip: 'blue', bg: 'sea' }
].map(avClean);
const avPick = a => a[rnd(a.length)];
// anybody at all, in things everybody has
function avRandom() {
  const p = {};
  for (const k in AV_PARTS) p[k] = avPick(AV_PARTS[k]);
  p.kind = 'person';
  p.shirt = avPick(AV_BASIC); p.hat = rnd(5) ? 'none' : avPick(AV_FREEHAT); p.freckles = rnd(4) ? 0 : 1;
  if (rnd(3)) p.beard = 'none'; if (rnd(2)) p.glasses = 'none'; if (rnd(3)) p.ic = avPick(['dark', 'brown', 'hazel', 'green', 'blue', 'grey']); if (rnd(4)) p.lens = 'clear'; if (rnd(2)) p.neck = 'none'; if (rnd(4)) p.hc = avPick(['black', 'brown', 'chestnut', 'blonde', 'red', 'grey']);
  p.print = ['classic', rnd(6)]; p.nudge = {}; for (const k of AV_NUDGE) p.nudge[k] = rnd(3) - 1;
  return avClean(p);
}

/* ---------- hats: head space, 0,0 between the eyes ---------- */
const avSym = (set, i, s, x, y, r) => g => { g.save(); g.translate(x, y); g.rotate(r || 0); SYMBOLSETS[set].paint[i](g, s); g.restore(); };
const AV_HATS = {
  cap: { paint: (g, T) => { cPath(g, 'M-.215 -.135C-.23 -.37 .23 -.37 .215 -.135Q0 -.185 -.215 -.135Z', cGrad(g, -.2, -.35, .2, -.1, T[0], T[1]), T[2], .026); cPath(g, 'M0 -.32V-.165M-.11 -.295Q-.13 -.22 -.125 -.16M.11 -.295Q.13 -.22 .125 -.16', null, T[2], .014);
    cPath(g, 'M-.225 -.14Q0 -.20 .225 -.14C.25 -.105 .17 -.085 0 -.105C-.17 -.085 -.25 -.105 -.225 -.14Z', T[1], T[2], .024); cDot(g, 0, -.325, .02, T[0], T[2], .012); } },
  straw: { paint: g => { const l = '#6a4410'; cPath(g, 'M-.40 -.135C-.30 -.215 .30 -.215 .40 -.135C.30 -.075 -.30 -.075 -.40 -.135Z', cGrad(g, 0, -.2, 0, -.08, '#fff0b8', '#e0b04c'), l, .026); cPath(g, 'M-.19 -.155C-.19 -.40 .19 -.40 .19 -.155Q0 -.115 -.19 -.155Z', cGrad(g, -.2, -.35, .2, -.1, '#fff3c4', '#ecc468', '#c8923a'), l, .026);
    cPath(g, 'M-.188 -.185Q0 -.14 .188 -.185', null, '#7a1430', .062); cPath(g, 'M-.182 -.185Q0 -.14 .182 -.185', null, '#e8486a', .036); cPath(g, 'M-.10 -.30Q0 -.34 .10 -.30M-.14 -.255Q0 -.29 .14 -.255', null, 'rgba(106,68,16,.35)', .012); } },
  beret: { paint: (g, T) => { cPath(g, 'M-.21 -.145C-.33 -.21 -.25 -.37 -.03 -.36C.20 -.36 .34 -.25 .21 -.145Q0 -.20 -.21 -.145Z', cGrad(g, -.2, -.35, .2, -.1, T[0], T[1]), T[2], .026); cPath(g, 'M-.03 -.36L-.015 -.40', null, T[2], .03); cPath(g, 'M-.18 -.26C-.13 -.31 -.08 -.32 -.03 -.32', null, 'rgba(255,255,255,.45)', .02); } },
  winter: { paint: avSym('winter', 5, .54, 0, -.325) }, pirate: { paint: avSym('pirate', 4, .60, 0, -.285, -.06) }, hween: { paint: avSym('hween', 3, .54, .01, -.36, .05) },
  bday: { paint: avSym('bday', 2, .40, .05, -.38, .22) }, stpat: { paint: avSym('stpat', 2, .46, .01, -.33, .06) }, july: { paint: avSym('july', 1, .48, 0, -.335, -.05) }, music: { paint: avSym('music', 5, .86, 0, -.085) },
  castle: { paint: avSym('bday', 5, .40, 0, -.315) },
  xmas: { paint: g => { const l = '#5a0810'; cPath(g, 'M-.21 -.17C-.20 -.40 .02 -.50 .17 -.42C.29 -.36 .33 -.22 .315 -.12C.25 -.16 .235 -.22 .20 -.25C.22 -.21 .215 -.18 .21 -.17Z', cGrad(g, -.2, -.45, .25, -.15, '#ff7a70', '#dc2838', '#a01028'), l, .028); cDot(g, .315, -.09, .055, cBall(g, .315, -.09, .055, '#fff', '#eef2f8', '#b8c4d6'), '#46526a', .02);
    cPath(g, 'M-.21 -.145Q0 -.20 .21 -.145', null, '#46526a', .125); cPath(g, 'M-.21 -.145Q0 -.20 .21 -.145', null, '#ffffff', .092); } },
  bakery: { paint: g => { const l = '#46526a', p = 'M-.17 -.17V-.26C-.30 -.27 -.29 -.43 -.16 -.42C-.13 -.52 .13 -.52 .16 -.42C.29 -.43 .30 -.27 .17 -.26V-.17Z'; cPath(g, p, cGrad(g, -.2, -.45, .2, -.2, '#ffffff', '#f4f7fc', '#c8d2e2'), l, .026); cPath(g, 'M-.08 -.27V-.36M.0 -.27V-.38M.08 -.27V-.36', null, 'rgba(70,82,106,.4)', .016); cPath(g, 'M-.175 -.235H.175V-.14Q0 -.185 -.175 -.14Z', '#ffffff', l, .024); } },
  easter: { paint: g => { const l = '#5a4660'; for (const k of [-1, 1]) { g.save(); g.scale(k, 1); g.translate(.10, -.20); g.rotate(.16); g.beginPath(); g.ellipse(0, -.17, .062, .19, 0, 0, 7); g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = l; g.lineWidth = .024; g.stroke(); softOval(g, 0, -.155, .030, .135, 0, '#ffb0cc'); g.restore(); } cPath(g, 'M-.205 -.115C-.19 -.27 .19 -.27 .205 -.115', null, l, .052); cPath(g, 'M-.205 -.115C-.19 -.27 .19 -.27 .205 -.115', null, '#ff9ac8', .028); } }
};

/* ---------- shirts: 0,.09 is the neck, .5 the foot of the chip ----------
   a name with _ after it is painted over the outline: collars and trims */
const avCollar=(g,c,l)=>{for(const k of[-1,1]){g.save();g.scale(k,1);cPath(g,'M.0 .135L.065 .055L.135 .10L.075 .205Z',c,l,.02);g.restore()}};
const avPrint=(set,i,z,y)=>g=>{g.save();g.translate(0,y||.285);SYMBOLSETS[set].paint[i](g,z||.20);g.restore()};
const AV_SHIRT={
 tee:(g,T,o)=>{if(o.print&&SYMBOLSETS[o.print[0]])avPrint(...o.print)(g)},tee_:(g,T)=>cPath(g,'M-.085 .088Q0 .175 .085 .088',null,T[2],.045),
 stripe:(g,T,o)=>{for(let y=.17;y<.5;y+=.085)cPath(g,`M-.4 ${y}Q0 ${y+.045} .4 ${y}`,null,o.st||'#ffffff',.038)},stripe_:(g,T)=>cPath(g,'M-.085 .088Q0 .175 .085 .088',null,T[2],.045),
 button:(g,T)=>{cPath(g,'M0 .13V.5',null,T[2],.014);for(const y of[.21,.285,.36])cDot(g,.0,y,.013,'#fff',T[2],.008);cPath(g,'M.07 .24H.15V.31L.11 .33L.07 .31Z',null,T[2],.013)},button_:(g,T)=>avCollar(g,T[0],T[2]),
 plain:()=>0,plain_:(g,T)=>cPath(g,'M-.085 .088Q0 .175 .085 .088',null,T[2],.045),
 hoodie:(g,T)=>{cPath(g,'M-.12 .36H.12L.155 .46H-.155Z',T[1],T[2],.018)},hoodie_:(g,T)=>{cPath(g,'M-.11 .078Q0 .22 .11 .078',null,T[2],.066);cPath(g,'M-.11 .078Q0 .22 .11 .078',null,T[0],.032);cPath(g,'M-.045 .165V.27M.045 .165V.25',null,'#ffffff',.017)},
 cardigan:(g,T,o)=>{cPath(g,'M-.085 .08L0 .34L.085 .08Z',o.under||'#fff6e4',T[2],.02);cPath(g,'M0 .34V.5',null,T[2],.016);for(const y of[.38,.43])cDot(g,.022,y,.012,'#ffd766');for(const k of[-1,1])cPath(g,`M${k*.10} .10L${k*.012} .34V.5`,null,'rgba(255,255,255,.45)',.016)},
 suit:(g,T,o)=>{cPath(g,'M-.09 .08L0 .36L.09 .08Z','#ffffff','#5a6070',.014);if(!o.neck)cPath(g,'M-.022 .15H.022L.032 .30L0 .345L-.032 .30Z','#e02c44','#5a0818',.014);for(const k of[-1,1]){g.save();g.scale(k,1);cPath(g,'M.075 .075L.155 .115L.165 .20L.115 .20L.12 .24L0 .37Z',T[0],T[2],.018);g.restore()}cDot(g,.0,.415,.012,'#ffd766')},
 hawaii:(g,T)=>{for(const[x,y,r,c]of[[-.20,.22,.06,'#fff'],[.19,.20,.055,'#ffe45a'],[-.08,.33,.06,'#ffe45a'],[.12,.33,.062,'#fff'],[-.24,.38,.05,'#fff'],[.25,.35,.05,'#ff8ac0']])bloom(g,x,y,r,5,c,'rgba(0,0,0,.28)','#ff7a2a');cPath(g,'M0 .19V.5',null,T[2],.012)},hawaii_:(g,T)=>{cPath(g,'M-.06 .08L0 .20L.06 .08Z',null);avCollar(g,T[0],T[2])},
 blouse:()=>0,blouse_:(g,T,o,S)=>{cPath(g,'M-.12 .098Q0 .255 .12 .098Q0 .15 -.12 .098Z',S[0],S[2],.016);for(let i=0;i<7;i++){const u=i/6,x=-.13+.26*u,y=.105+.10*Math.sin(u*Math.PI);cDot(g,x,y,.026,T[0],T[2],.012)}},
 overalls:(g,T,o)=>{for(let y=.15;y<.5;y+=.07)cPath(g,`M-.4 ${y}H.4`,null,'rgba(255,255,255,.55)',.022);cPath(g,'M-.155 .27H.155V.55H-.155Z','#3f78d0','#10264e',.022);cPath(g,'M-.13 .28L-.135 .10M.13 .28L.135 .10',null,'#10264e',.066);cPath(g,'M-.13 .28L-.135 .10M.13 .28L.135 .10',null,'#5a94ea',.036);for(const x of[-.125,.125])cDot(g,x,.295,.02,'#ffd766','#5a3a02',.01);cPath(g,'M-.06 .35H.06V.42H-.06Z',null,'#10264e',.014)},
 ugly:(g,T)=>{const z=(y,c)=>{let p=`M-.4 ${y}`;for(let i=0;i<20;i++)p+=`L${-.38+i*.04} ${y+(i%2?0:-.03)}`;cPath(g,p,null,c,.018)};z(.18,'#fff');z(.40,'#fff');for(const x of[-.2,0,.2]){cPath(g,`M${x} .205L${x+.05} .30H${x-.05}Z`,'#2f9a55','#0a3218',.012);cPath(g,`M${x} .30V.335`,null,'#7a4a14',.02)}for(const x of[-.1,.1])star5(g,x,.265,.03,'#ffe45a')},ugly_:(g,T)=>cPath(g,'M-.085 .088Q0 .175 .085 .088',null,'#1f7a4c',.05),
 space:(g,T)=>{cPath(g,'M-.32 .30H-.18M.18 .30H.32',null,'#ff8a2a',.034);cPath(g,'M-.09 .28H.09V.38H-.09Z','#2f5fc0','#1f2d4d',.018);cDot(g,-.045,.33,.018,'#ff5a5a');cDot(g,.0,.33,.018,'#ffd23a');cDot(g,.045,.33,.018,'#6ee08a');star5(g,-.165,.215,.036,'#2f7cf0','#1f2d4d',.01)},space_:g=>{cPath(g,'M-.13 .08Q0 .20 .13 .08',null,'#1f2d4d',.09);cPath(g,'M-.13 .08Q0 .20 .13 .08',null,'#cfd9e8',.055)},
 pirate:(g,T)=>{cPath(g,'M-.09 .08L-.07 .55H.07L.09 .08Z','#fffaf0','#5a5040',.016);for(const y of[.17,.24,.31,.38])cPath(g,`M-.06 ${y}Q-.03 ${y+.035} 0 ${y}T.06 ${y}`,null,'#b9ab90',.016);for(const k of[-1,1]){cPath(g,`M${k*.10} .08L${k*.085} .52`,null,'#5a3a02',.056);cPath(g,`M${k*.10} .08L${k*.085} .52`,null,'#ffc62e',.03);for(const y of[.22,.31,.40])cDot(g,k*.14,y,.015,'#ffc62e')}},
 bday:(g,T)=>{const c=['#ffe45a','#5ad0ff','#ffffff','#8ef07a'];[[-.22,.20],[-.12,.24],[.02,.21],[.15,.22],[.24,.29],[-.25,.33],[-.05,.33],[.10,.34],[-.15,.40],[.03,.42],[.19,.41],[-.02,.27]].forEach(([x,y],i)=>{g.save();g.translate(x,y);g.rotate(i*1.7);cPath(g,'M-.02 0H.02',null,c[i%4],.022);g.restore()})},bday_:(g,T)=>cPath(g,'M-.085 .088Q0 .175 .085 .088',null,'#ffe45a',.045),
 july:(g,T)=>{cPath(g,'M-.4 .27H.4V.6H-.4Z','#ffffff');for(let y=.30;y<.56;y+=.075)cPath(g,`M-.4 ${y}H.4`,null,'#e02a3a',.036);for(const[x,y]of[[-.20,.19],[-.10,.225],[0,.20],[.10,.225],[.20,.19]])star5(g,x,y,.030,'#ffffff')},july_:(g,T)=>cPath(g,'M-.085 .088Q0 .175 .085 .088',null,'#ffffff',.045),
 santa:(g,T)=>{cPath(g,'M0 .12V.40',null,'#6a6f7c',.092);cPath(g,'M0 .12V.40',null,'#ffffff',.066);cPath(g,'M-.4 .385H.4',null,'#14161c',.062);cPath(g,'M-.045 .35H.045V.42H-.045Z','#ffcf3a','#5a3a02',.016)},santa_:(g,T)=>{cPath(g,'M-.12 .085Q0 .185 .12 .085',null,'#6a6f7c',.092);cPath(g,'M-.12 .085Q0 .185 .12 .085',null,'#ffffff',.066)},
 chef:(g,T)=>{cPath(g,'M.045 .12L.085 .5',null,'#98a4b8',.014);for(const y of[.21,.285,.36])for(const x of[-.055,.02+y*.18])cDot(g,x,y,.016,'#2c3850')},chef_:(g,T)=>{cPath(g,'M-.10 .078L-.02 .145L.10 .078L.13 .12L.0 .20L-.13 .12Z','#e8384a','#5a0814',.02);cPath(g,'M0 .175L-.045 .26L.0 .235L.045 .26Z','#e8384a','#5a0814',.016)},
 easter:(g,T)=>{['#fff3a0','#ffc0dc','#a8e4ff'].forEach((c,i)=>{let p=`M-.4 ${.205+i*.09}`;for(let k=0;k<16;k++)p+=`Q${-.375+k*.05} ${.205+i*.09+(k%2?.03:-.03)} ${-.35+k*.05} ${.205+i*.09}`;cPath(g,p,null,c,.032)})},easter_:(g,T)=>cPath(g,'M-.085 .088Q0 .175 .085 .088',null,'#fff3a0',.045),
 castle:(g,T)=>{cPath(g,'M-.075 .08L-.10 .55H.10L.075 .08Z','#fffdf6','#4a4238',.018);for(const[x,y]of[[-.03,.20],[.035,.25],[-.035,.32],[.04,.38]])cPath(g,`M${x} ${y}V${y+.03}`,null,'#23202a',.022)},castle_:(g,T)=>{cPath(g,'M-.16 .10Q0 .22 .16 .10L.20 .17Q0 .31 -.20 .17Z','#fffdf6','#4a4238',.02);for(const[x,y]of[[-.13,.155],[-.06,.195],[.06,.195],[.13,.155]])cPath(g,`M${x} ${y}V${y+.026}`,null,'#23202a',.02);cDot(g,0,.225,.032,'#ffcf3a','#5a3a02',.014);cDot(g,0,.225,.015,'#e0304a')},
 music:(g,T,o)=>avPrint('music',0,.21)(g),music_:(g,T)=>cPath(g,'M-.085 .088Q0 .175 .085 .088',null,'#0a0c12',.045)
};

/* The person, middle at x,y, the chip s across. close moves in on the face, for
   places too small to show a shirt. */
const avIris=(g,c,x,y,a,b)=>{const f=g.createLinearGradient(0,y-b,0,y+b);f.addColorStop(0,AV_IRIS[c][1]);f.addColorStop(.75,AV_IRIS[c][0]);g.fillStyle=f;g.beginPath();g.ellipse(x,y,a,b,0,0,7);g.fill()};
function avatarPaint(g, who, x, y, s, close) {
 const o=avLook(who),N=o.nudge;g.save();g.translate(x,y);g.scale(s,s);g.lineJoin=g.lineCap='round';
 const S=AV_SKIN[o.skin],H=AV_HAIR[o.hc],ln=S[2],hl=H[2],hg=()=>cGrad(g,-.25,-.4,.25,.2,...H.slice(0,2));
 // the chip, or only its color where a small picture has no room for one
 if(who.bare===2);else if(who.bare){g.fillStyle=cGrad(g,0,-.4,0,.4,...AV_BACK[o.bg]);g.fillRect(-1,-1,2,2)}else{
 const C=AV_CHIP[o.chip];g.save();g.beginPath();g.arc(0,0,.5,0,7);g.clip();cDot(g,0,0,.5,C[0]);for(let i=0;i<8;i++){g.save();g.rotate(i*Math.PI/4);cPath(g,'M-.075 -.5H.075L.055 -.43H-.055Z',C[1]);g.restore()}g.restore();cDot(g,0,0,.49,null,'rgba(0,0,0,.45)',.02);
 g.beginPath();g.arc(0,0,.435,0,7);g.fillStyle=cGrad(g,0,-.4,0,.4,...AV_BACK[o.bg]);g.fill();g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=.014;g.stroke();}
 g.save();g.beginPath();g.rect(-.6,-.8,1.2,.8);if(who.bare)g.rect(-1,-1,2,2);else g.arc(0,0,.428,0,Math.PI);g.clip();const HD=()=>{g.translate(0,-.135);g.scale(.80,.80)};if(close&&o.kind!=='symbol'){g.scale(1.25,1.25);g.translate(0,.135)}
 // a symbol: a little light behind it, so a raven can sit on any color
 if(o.kind==='symbol'){const f=g.createRadialGradient(0,0,.05,0,0,.40);f.addColorStop(0,'rgba(255,255,255,.62)');f.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=f;g.beginPath();g.arc(0,0,.40,0,7);g.fill();SYMBOLSETS[o.sym[0]].paint[o.sym[1]](g,close?.70:.66);g.restore();g.restore();return}
 g.save();HD();
 // hair behind
 const hatOn=!!o.hat;
 const back={scarf:'M-.235 -.10C-.29 -.36 .29 -.36 .235 -.10C.27 .10 .34 .24 .36 .40C.30 .50 -.30 .50 -.36 .40C-.34 .24 -.27 .10 -.235 -.10Z',long:'M-.235 -.10C-.29 -.34 .29 -.34 .235 -.10C.26 .10 .30 .30 .29 .50C.18 .56 -.18 .56 -.29 .50C-.30 .30 -.26 .10 -.235 -.10Z',wavy:'M-.235 -.10C-.30 -.36 .30 -.36 .235 -.10C.30 -.02 .26 .06 .31 .14C.36 .24 .29 .30 .33 .40C.35 .52 .24 .56 .16 .53H-.16C-.24 .56 -.35 .52 -.33 .40C-.29 .30 -.36 .24 -.31 .14C-.26 .06 -.30 -.02 -.235 -.10Z',bob:'M-.225 -.10C-.27 -.34 .27 -.34 .225 -.10C.25 .02 .27 .08 .245 .14C.12 .17 -.12 .17 -.245 .14C-.27 .08 -.25 .02 -.225 -.10Z',braids:'M-.215 -.10C-.25 -.33 .25 -.33 .215 -.10L.20 .10H-.20Z',locs:'M-.23 -.10C-.29 -.36 .29 -.36 .23 -.10L.27 .36H-.27Z'}[o.hair];
 if(back)cPath(g,back,hg(),hl,.026);if(o.hair==='afro')cDot(g,0,-.13,.30,cBall(g,0,-.13,.3,H[0],H[1],H[1]),hl,.026);
 if(o.hair==='pony')cPath(g,'M.12 -.25C.38 -.36 .44 -.06 .38 .14C.36 .26 .40 .34 .34 .42C.26 .34 .25 .20 .26 .08C.26 -.02 .22 -.08 .13 -.12Z',hg(),hl,.026);if(o.hair==='bun'&&!hatOn)cDot(g,0,-.335,.092,cBall(g,0,-.335,.09,H[0],H[1]),hl,.026);
 g.restore();
 // shirt
 const T=o.top,body='M-.315 .52C-.32 .26 -.255 .125 -.085 .088Q0 .13 .085 .088C.255 .125 .32 .26 .315 .52Z';
 if(o.cut==='hoodie')cPath(g,'M-.155 .13C-.20 -.02 .20 -.02 .155 .13Z',T[1],T[2],.026);
 cPath(g,'M-.06 -.03V.10Q0 .17 .06 .10V-.03Z',S[1],ln,.02);
 cPath(g,body,cGrad(g,-.2,.1,.2,.5,T[0],T[1]),T[2],.026);g.save();g.clip(new Path2D(body));AV_SHIRT[o.cut](g,T,o,S);g.restore();
 cPath(g,'M-.205 .50C-.205 .40 -.20 .34 -.185 .28M.205 .50C.205 .40 .20 .34 .185 .28',null,T[2],.018);cPath(g,body,null,T[2],.026);if(AV_SHIRT[o.cut+'_'])AV_SHIRT[o.cut+'_'](g,T,o,S);
 g.save();g.translate(0,-.1);if(o.neck==='pearls')for(let i=0;i<7;i++){const a=.42+i*.383;cDot(g,Math.cos(a)*.125,.215+Math.sin(a)*.075,.02,'#ffffff','#6a6a7a',.009)}if(o.neck==='bow'){cPath(g,'M0 .245L-.09 .20V.29ZM0 .245L.09 .20V.29Z','#ffd23a','#5a3a02',.02);cDot(g,0,.245,.022,'#ffd23a','#5a3a02',.016)}if(o.neck==='scarf'){cPath(g,'M-.12 .16Q0 .23 .12 .16L.14 .22Q0 .30 -.14 .22Z','#ee3444','#5a0814',.022);cPath(g,'M.03 .25L.10 .44L.0 .45L-.02 .26Z','#ee3444','#5a0814',.022)}g.restore();
 g.save();HD();
 // ears, head
 for(const k of[-1,1])cDot(g,k*.198,.0,.042,S[0],ln,.022);
 const W={round:.2,long:.178,wide:.215,heart:.205,square:.2}[o.face],J={round:.19,long:.225,wide:.185,heart:.205,square:.2}[o.face],JW={heart:.36,square:.86}[o.face]||.62;
 const head=`M${-W} -.06C${-W} -.28 ${W} -.28 ${W} -.06C${W+.004} .08 ${W*JW} ${J} 0 ${J}C${-W*JW} ${J} ${-W-.004} .08 ${-W} -.06Z`;
 cPath(g,head,cGrad(g,-.15,-.2,.15,.2,S[0],S[0],S[1]),ln,.028);
 for(const k of[-1,1])softOval(g,k*.115,.062,.034,.022,0,o.skin>3?'rgba(210,70,60,.35)':'rgba(255,90,90,.33)');if(o.freckles)for(const[a,b]of[[-.10,.035],[-.075,.055],[-.055,.032],[.10,.035],[.075,.055],[.055,.032]])cDot(g,a,b,.007,ln);
 // beard under the mouth
 const FH=o.beard;if(FH==='full'){cPath(g,`M${-W+.012} -.0C${-W+.0} .13 -.10 ${J+.045} 0 ${J+.045}C.10 ${J+.045} ${W} .13 ${W-.012} .0C.13 .05 .10 .045 .07 .06Q0 .045 -.07 .06C-.10 .045 -.13 .05 ${-W+.012} .0Z`,hg(),hl,.022)}
 if(FH==='stubble'){g.save();g.clip(new Path2D(head));g.fillStyle=hl;g.globalAlpha=.30;g.beginPath();g.ellipse(0,.15,W*.92,.105,0,0,7);g.fill();g.restore()}if(FH==='goatee')cPath(g,`M-.062 .125Q0 .155 .062 .125C.07 .17 .045 ${J+.045} 0 ${J+.05}C-.045 ${J+.045} -.07 .17 -.062 .125Z`,hg(),hl,.018);
 // eyes
 const e=o.eyes,ed=.078+N.eyeGap*.008,ey=-.022-N.eyeUp*.011,ez=1+N.eyeSize*.13,ink='#24140e';
 for(const k of[-1,1]){g.save();g.translate(k*ed,ey);g.save();g.scale(ez,ez);
  const shut=e==='happy'?'M-.032 .01Q0 -.036 .032 .01':e==='wink'&&k>0?'M-.032 0Q0 .026 .032 0':e==='calm'?'M-.032 -.002Q0 .028 .032 -.002':'';
  if(shut)cPath(g,shut,null,ink,.02);
  else if(e==='wide'){softOval(g,0,0,.044,.050,0,'#ffffff');g.beginPath();g.ellipse(0,0,.044,.050,0,0,7);g.strokeStyle=ink;g.lineWidth=.011;g.stroke();cDot(g,0,.004,o.ic==='dark'?.025:.030,ink);if(o.ic!=='dark'){avIris(g,o.ic,0,.004,.025,.025);cDot(g,0,.004,.012,ink)}cDot(g,-.009,-.008,.009,'#fff')}
  else{if(o.skin>4)softOval(g,0,0,.034,.042,0,'rgba(255,244,232,.5)');if(o.ic==='dark')softOval(g,0,0,.026,.034,0,ink);else{softOval(g,0,0,.033,.041,0,ink);avIris(g,o.ic,0,.002,.0265,.0345);softOval(g,0,.001,.0125,.018,0,ink)}cDot(g,-.009,-.013,.0095,'#fff');if(e==='lash')cPath(g,`M${k*.02} -.024L${k*.045} -.04M${k*.026} -.01L${k*.052} -.016`,null,ink,.013);if(e==='sleepy'){cPath(g,'M-.04 -.05H.04V-.008H-.04Z',S[0]);cPath(g,'M-.034 -.009H.034',null,ink,.014)}}
  g.restore();
  const by=-.063-N.browUp*.010-Math.max(0,ez-1)*.03,bc=o.hc==='grey'||o.hc==='white'?'#8a8f9c':hl;
  const br={soft:`M${-k*.03} ${by}Q0 ${by-.02} ${k*.036} ${by+.003}`,thick:`M${-k*.034} ${by}Q0 ${by-.022} ${k*.038} ${by+.003}`,flat:`M${-k*.034} ${by}H${k*.036}`,arch:`M${-k*.032} ${by+.008}L${k*.012} ${by-.022}L${k*.04} ${by+.004}`}[o.brow];
  if(br)cPath(g,br,null,bc,o.brow==='thick'?.032:o.hc==='blonde'?.014:.019);g.restore()}
 g.save();g.translate(0,.03-N.noseUp*.009);g.scale(1+N.noseSize*.14,1+N.noseSize*.14);cPath(g,{dot:'M-.012 0Q0 .012 .012 0',line:'M.004 -.042C.03 -.01 .026 .01 -.008 .01',wide:'M-.028 .002Q0 .025 .028 .002',button:'M-.018 -.004C-.02 .018 .02 .018 .018 -.004',long:'M-.006 -.05L-.016 .008Q0 .018 .014 .006'}[o.nose],null,ln,.016);g.restore();
 g.save();g.translate(0,.10-N.mouthUp*.009);const mz=1+N.mouthSize*.13;g.save();g.scale(mz,mz);const m=o.mouth;
 if(m==='grin')cPath(g,'M-.068 -.018Q0 -.002 .068 -.018Q.05 .05 0 .05Q-.05 .05 -.068 -.018Z','#fffdf8','#5a1612',.018);
 else if(m==='lips')cPath(g,'M-.048 0Q-.02 -.022 0 -.01Q.02 -.022 .048 0Q0 .045 -.048 0Z','#e02850','#7a0a26',.012);
 else if(m==='oh'){softOval(g,0,.008,.026,.032,0,'#7a1420');g.beginPath();g.ellipse(0,.008,.026,.032,0,0,7);g.strokeStyle='#4a0c10';g.lineWidth=.013;g.stroke();softOval(g,0,.024,.016,.012,0,'#ff7a86')}
 else if(m==='tongue'){cPath(g,'M-.06 -.012Q0 .004 .06 -.012Q.045 .05 0 .05Q-.045 .05 -.06 -.012Z','#7a1420','#4a0c10',.016);softOval(g,.004,.036,.028,.018,0,'#ff7a86')}
 else cPath(g,m==='smirk'?'M-.04 .005Q.02 .025 .058 -.015':m==='flat'?'M-.042 .006H.042':'M-.055 -.008Q0 .045 .055 -.008',null,o.skin>5?'#1e0704':'#5a1612',o.skin>5?.022:.019);
 g.restore();if(FH==='stache')cPath(g,'M0 -.038C.04 -.055 .09 -.045 .115 -.008C.07 0 .03 0 0 -.015C-.03 0 -.07 0 -.115 -.008C-.09 -.045 -.04 -.055 0 -.038Z',hg(),hl,.016);g.restore();
 // hair in front
 const f={sides:'M-.205 .02C-.245 -.03 -.235 -.13 -.18 -.165C-.175 -.11 -.18 -.05 -.195 .02ZM.205 .02C.245 -.03 .235 -.13 .18 -.165C.175 -.11 .18 -.05 .195 .02Z',crew:'M-.206 -.04C-.235 -.20 -.20 -.31 -.10 -.325H.10C.20 -.31 .235 -.20 .206 -.04C.19 -.12 .17 -.155 .13 -.165H-.13C-.17 -.155 -.19 -.12 -.206 -.04Z',wavy:'M-.212 -.02C-.23 -.31 .23 -.31 .212 -.02C.20 -.12 .10 -.17 -.02 -.185C-.05 -.13 -.15 -.10 -.212 -.02Z',braids:'M-.205 -.03C-.22 -.30 .22 -.30 .205 -.03C.18 -.12 .08 -.16 0 -.20C-.08 -.16 -.18 -.12 -.205 -.03Z',locs:'M-.21 -.03C-.23 -.31 .23 -.31 .21 -.03C.18 -.14 .10 -.17 0 -.175C-.10 -.17 -.18 -.14 -.21 -.03Z',long:'M-.212 -.02C-.23 -.30 .23 -.30 .212 -.02C.19 -.10 .15 -.15 .05 -.175C-.02 -.13 -.14 -.12 -.212 -.02Z',bob:'M-.215 .02C-.25 -.30 .25 -.30 .215 .02C.20 -.06 .19 -.10 .17 -.115H-.17C-.19 -.10 -.20 -.06 -.215 .02Z',short:'M-.208 -.03C-.25 -.31 .20 -.34 .212 -.03C.20 -.08 .18 -.11 .16 -.13C.06 -.10 -.06 -.12 -.10 -.165C-.13 -.12 -.18 -.10 -.208 -.03Z',buzz:'M-.202 -.05C-.21 -.27 .21 -.27 .202 -.05C.17 -.15 .10 -.17 0 -.17C-.10 -.17 -.17 -.15 -.202 -.05Z',bun:'M-.205 -.03C-.22 -.30 .22 -.30 .205 -.03C.18 -.13 .10 -.17 0 -.18C-.10 -.17 -.18 -.13 -.205 -.03Z',pony:'M-.205 -.03C-.23 -.31 .23 -.31 .205 -.03C.17 -.14 .04 -.18 -.03 -.19C-.06 -.13 -.17 -.12 -.205 -.03Z',afro:'M-.19 -.05C-.17 -.17 -.08 -.16 0 -.165C.08 -.16 .17 -.17 .19 -.05C.24 -.28 -.24 -.28 -.19 -.05Z',spike:'M-.205 -.03L-.25 -.17L-.17 -.17L-.17 -.31L-.08 -.24L-.01 -.36L.06 -.25L.16 -.32L.16 -.19L.25 -.17L.205 -.03C.17 -.13 .10 -.155 0 -.155C-.10 -.155 -.17 -.13 -.205 -.03Z'}[hatOn&&(o.hair==='spike'||o.hair==='crew')?'buzz':o.hair];
 if(f)cPath(g,f,hg(),hl,o.hair==='sides'?.022:.026);if(f&&!hatOn&&o.hair!=='sides')cPath(g,'M-.13 -.20Q-.08 -.245 .0 -.25',null,'rgba(255,255,255,.4)',.02);
 for(const k of[-1,1]){g.save();g.scale(k,1);if(o.hair==='long')cPath(g,'M.205 -.06C.215 .08 .16 .20 .15 .34C.145 .44 .20 .52 .26 .50C.31 .36 .28 .10 .235 -.08Z',hg(),hl,.024);if(o.hair==='wavy')cPath(g,'M.205 -.07C.23 .02 .18 .08 .20 .16C.12 .22 .18 .30 .13 .38C.12 .48 .20 .54 .28 .50C.36 .44 .29 .34 .33 .25C.35 .14 .26 .08 .29 0C.29 -.06 .25 -.10 .225 -.12Z',hg(),hl,.024);if(o.hair==='braids'){for(let i=0;i<6;i++)cPath(g,`M.215 ${.055+i*.068}C.14 ${.03+i*.068} .15 ${.12+i*.068} .215 ${.125+i*.068}C.28 ${.12+i*.068} .29 ${.03+i*.068} .215 ${.055+i*.068}Z`,hg(),hl,.018);cPath(g,'M.18 .455H.25V.49H.18Z','#ff6aa6','#6a1040',.014);cPath(g,'M.19 .49L.17 .56L.215 .535L.26 .56L.24 .49Z',H[1],hl,.014)}if(o.hair==='locs')for(const[x,y]of[[.215,.40],[.265,.34],[.165,.44]])cPath(g,`M${x} -.08Q${x+.02} ${y/2} ${x} ${y}`,null,hl,.066);if(o.hair==='locs')for(const[x,y]of[[.215,.40],[.265,.34],[.165,.44]]){cPath(g,`M${x} -.08Q${x+.02} ${y/2} ${x} ${y}`,null,H[0],.034);cDot(g,x,y-.03,.018,'#ffcf3a')}g.restore()}
 if(o.hair==='scarf'){const sc='M0 -.315C-.19 -.315 -.262 -.18 -.252 -.02C-.245 .12 -.21 .24 -.12 .33C-.04 .40 .10 .40 .17 .33C.23 .24 .25 .10 .252 -.02C.262 -.18 .19 -.315 0 -.315ZM0 -.215C.12 -.215 .176 -.13 .172 -.02C.168 .09 .10 .20 0 .205C-.10 .20 -.168 .09 -.172 -.02C-.176 -.13 -.12 -.215 0 -.215Z',p=new Path2D(sc);g.fillStyle=hg();g.fill(p,'evenodd');g.strokeStyle=hl;g.lineWidth=.024;g.stroke(p);cPath(g,'M-.19 .17C-.08 .30 .08 .32 .21 .21M-.15 -.20C-.08 -.27 .02 -.29 .10 -.27',null,'rgba(255,255,255,.45)',.018)}
 if(o.hair==='curls'){const p=[[-.20,-.02],[-.215,-.10],[-.17,-.175],[-.10,-.225],[-.01,-.245],[.08,-.23],[.155,-.185],[.21,-.11],[.20,-.03],[-.10,-.16],[.0,-.175],[.10,-.165]];for(const q of p)cDot(g,q[0],q[1],.062,null,hl,.03);for(const q of p)cDot(g,q[0],q[1],.062,cBall(g,q[0],q[1],.062,H[0],H[0],H[1]))}
 if(o.ear){const c=AV_GEM[o.ec],d='rgba(28,14,30,.72)';for(const k of[-1,1]){g.save();g.translate(k*.208,.045);const e=o.ear;
  if(e==='stud'){cDot(g,-k*.004,0,.019,c,d,.010);cDot(g,-k*.004-.005,-.006,.006,'#fff')}
  else if(e==='hoop'||e==='bighoop'){const r=e==='hoop'?.032:.052;cDot(g,0,r,r,null,d,.028);cDot(g,0,r,r,null,c,.015)}
  else if(e==='drop'){cPath(g,'M0 .0V.022',null,d,.016);cPath(g,'M0 .012C.012 .034 .022 .044 .022 .058C.022 .072 .012 .080 0 .080C-.012 .080 -.022 .072 -.022 .058C-.022 .044 -.012 .034 0 .012Z',c,d,.011);cDot(g,-.007,.055,.006,'#fff')}
  else if(e==='dangle'){cPath(g,'M0 0V.09',null,d,.020);cPath(g,'M0 0V.09',null,c,.009);for(const[y,r]of[[.012,.012],[.046,.015],[.088,.020]])cDot(g,0,y,r,c,d,.009)}
  else if(e==='heart')cPath(g,'M0 .066C-.026 .046 -.038 .032 -.036 .016C-.032 -.004 -.008 -.004 0 .012C.008 -.004 .032 -.004 .036 .016C.038 .032 .026 .046 0 .066Z',c,d,.011);
  else star5(g,0,.026,.040,c,d,.011);g.restore()}}
 if(o.glasses!=='none'){const G=AV_GLASS[o.glasses],L=AV_LENS[o.lens],F=AV_FRAME[o.gc],w=ed+.004,p=new Path2D(G.d),ed0='rgba(18,12,22,.62)',
   c=typeof F==='string'?F:cGrad(g,-.16,-.06,.16,.07,...F,...F),line=(d,k)=>{cPath(g,d,null,ed0,k+.012);cPath(g,d,null,c,k)};
  g.save();g.translate(0,ey+.004+(G.low||0));
  for(const k of[-1,1]){g.save();g.translate(k*w,0);g.scale(k,1);const f=g.createLinearGradient(0,-.06,0,.06);f.addColorStop(0,L[0]);f.addColorStop(1,L[1]);
   g.save();g.globalAlpha=L[2];g.fillStyle=f;g.fill(p);g.restore();g.save();g.clip(p);cPath(g,k>0?'M-.05 .05L.03 -.07M-.022 .06L.05 -.05':'M.05 .05L-.03 -.07M.022 .06L-.05 -.05',null,`rgba(255,255,255,${o.lens==='clear'?.30:.34})`,.013);g.restore();
   if(G.open){cPath(g,G.d,null,'rgba(40,52,72,.62)',.009);cPath(g,G.d,null,'rgba(255,255,255,.55)',.004);line(G.open,G.w)}else line(G.d,G.w);if(G.top)line(G.top,.030);g.restore()}
  const x=w-.060;line(`M${-x} -.016Q0 ${-.034} ${x} -.016`,Math.min(G.w,.016));if(G.bar)line(`M${-x-.01} -.046H${x+.01}`,.011);
  for(const k of[-1,1])line(`M${k*(w+.068)} -.018L${k*Math.max(.2,w+.08)} -.012`,.012);g.restore()}
 g.restore();g.restore();if(o.hat&&AV_HATS[o.hat]){g.save();if(close){g.scale(1.25,1.25);g.translate(0,.135)}g.translate(0,-.135);g.scale(.80,.80);AV_HATS[o.hat].paint(g,T);g.restore()}g.restore()}
