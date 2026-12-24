"use strict";

/* ============================ who runs ============================
   One symbol from each set runs the race (J's idea): dogs for Pets, ravens for
   Goth. i is the symbol. go is how it moves: run, fly or roll. flip turns one
   that faces left, turn tips one that points up. word is what the race is
   called when the symbol's own name will not do. */
const HORSE = inCell(g => {
  g.scale(.0104, .0104); g.translate(0, 6);
  const O = '#fbe6c4', D = '#3a1a0c';
  const parts = [
    // the far legs
    ['M12 6L30 13L43 9L45 14L31 20L6 14Z', '#7a3d1c'], ['M-22 6L-24 20L-36 28L-33 32L-18 23L-12 8Z', '#7a3d1c'],
    ['M-29 -9C-40 -17 -50 -7 -49 11C-44 6 -38 5 -28 0Z', '#4a2110'],
    ['M10 5L22 14L17 28L22 31L30 13L21 1Z', '#a85a2a'], ['M-21 4L-33 14L-48 19L-46 24L-29 21L-10 9Z', '#a85a2a'],
    ['M-31 -7C-27 -17 -10 -13 3 -14C10 -21 16 -31 23 -37L23 -45L29 -39C36 -36 43 -28 47 -22C49 -17 45 -13 40 -16C36 -18 33 -20 30 -19C29 -11 27 -4 23 3C18 12 8 12 0 10C-9 9 -16 13 -24 11C-33 9 -34 1 -31 -7Z', '#b9652f']
  ];
  g.lineJoin = 'round';
  // the light rim goes round the whole animal, then the dark line, then the coat
  for (const [w, c] of [[9, O], [5, D]]) for (const [p] of parts) { g.strokeStyle = c; g.lineWidth = w; g.stroke(new Path2D(p)); }
  for (const [p, c] of parts) { g.fillStyle = c; g.fill(new Path2D(p)); }
  cPath(g, 'M-26 -9C-18 -13 -8 -11 4 -12', null, '#e09a5c', 3);
  cPath(g, 'M3 -14C9 -22 15 -33 22 -39C19 -29 15 -17 8 -8Z', '#4a2110');
  cDot(g, 33, -28, 1.9, D); cPath(g, 'M27 -25C27 -21 28 -19 30 -18', null, '#8a451f', 1.6);
  cPath(g, 'M41 11L45 13M34 -34L37 -31', null, D, 2.4);
});
const HORSE_RACER = { paint: HORSE, go: 'run', word: 'Horse' };
const RACERS = {
  classic: HORSE_RACER, casino: HORSE_RACER, desert: HORSE_RACER,
  dreamy: { i: 4, go: 'fly', turn: .5 }, tarot: { i: 5, go: 'roll', word: 'Pentacle' }, rainbow: { i: 1, go: 'roll' },
  element: { i: 0, go: 'fly' }, german: { i: 1, go: 'run', word: 'Acorn' }, hanafuda: { i: 5, go: 'fly' },
  goth: { i: 2, go: 'fly' }, veg: { i: 1, go: 'roll' }, xmas: { i: 5, go: 'run' }, sewing: { i: 0, go: 'roll' },
  dressup: { i: 4, go: 'run' }, office: { i: 4, go: 'run' }, bakery: { i: 1, go: 'roll' }, love: { i: 4, go: 'run' },
  easter: { i: 1, go: 'run' }, pets: { i: 1, go: 'run' }, july: { i: 0, go: 'fly', turn: .75 }, thanks: { i: 0, go: 'run' },
  yard: { i: 0, go: 'run', word: 'Mower', flip: true }, hween: { i: 1, go: 'fly' }, sea: { i: 1, go: 'fly', flip: true }, music: { i: 2, go: 'run', word: 'Note' },
  retro: { i: 2, go: 'run' }, bfast: { i: 4, go: 'run' }, racing: { i: 3, go: 'run', word: 'Car', flip: true }, farm: { i: 1, go: 'run' },
  newyear: { i: 3, go: 'roll', word: 'Disco' }, studio: { i: 2, go: 'run' }, stpat: { i: 2, go: 'run', word: 'Hat' },
  camping: { i: 4, go: 'run', word: 'Boot' }, bday: { i: 3, go: 'run' }
};
