"use strict";

/* ============================ who runs ============================
   One symbol from each set runs the race (J's idea): dogs for Pets, ravens for
   Goth. i is the symbol. go is how it moves: run, fly or roll. flip turns one
   that faces left, turn tips one that points up. word is what the race is
   called when the symbol's own name will not do. */
const HORSE = inCell(g => {
  g.scale(.0104, .0104); g.translate(0, 6);
  paintHorse(g, '#fbe6c4', '#3a1a0c', '#7a3d1c', '#a85a2a', '#b9652f', '#4a2110', '#e09a5c');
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
  camping: { i: 4, go: 'roll', word: 'Sleeping bag' }, bday: { i: 3, go: 'run' }, flower: { i: 2, go: 'fly', word: 'Bee' }, beach: { i: 1, go: 'roll' },
  fair: { i: 3, go: 'run', word: 'Carousel' }, school: { i: 2, go: 'run', word: 'Bus' }, woods: { i: 2, go: 'run' }, dino: { i: 0, go: 'run' },
  space: { i: 3, go: 'run', word: 'Rover' }, pirate: { i: 0, go: 'run', word: 'Ship' }, castle: { i: 1, go: 'fly' }, winter: { i: 2, go: 'run' },
  garage: { i: 2, go: 'roll' }, train: { i: 0, go: 'run', word: 'Engine' }, upnorth: { i: 1, go: 'run' }, candy: { i: 2, go: 'run', word: 'Gummy bear' }, safari: { i: 1, go: 'run' }, nook: { i: 5, go: 'run' },
  diner: { i: 0, go: 'run' }, movie: { i: 1, go: 'roll', word: 'Reel' }, jungle: { i: 1, go: 'run', word: 'Frog' }, egypt: { i: 4, go: 'run' }, build: { i: 1, go: 'run', word: 'Truck' }, monster: { i: 2, go: 'run' },
  bowl: { paint: inCell(g => { g.scale(.88, .88); bowlBall(g); }), i: 1, go: 'roll', word: 'Ball' }, robot: { i: 1, go: 'run' }, bath: { i: 0, go: 'run', word: 'Duck' }, noir: { i: 1, go: 'run' }, lab: { i: 1, go: 'run', word: 'Brain' }, quilt: { i: 1, go: 'roll' }, quilt2: { i: 4, go: 'run' }, quilt3: { i: 1, go: 'fly' }, quilt4: { i: 0, go: 'roll' },
  horror: { i: 3, go: 'run' },
  gran: { i: 2, go: 'run', word: 'Rocker' },
  xst: { i: 4, go: 'run' },
  neon: { i: 0, go: 'run' },
  fruit2: { i: 3, go: 'roll' },
  wonder: { i: 2, go: 'fly', word: 'Cat' },
  birds: { i: 1, go: 'fly', flip: true },
  tackle: { i: 4, go: 'run' },
  glass: { i: 1, go: 'fly' },
  mardi: { i: 4, go: 'run' },
  tiki: { i: 3, go: 'fly', turn: 1.15 },
  kitch: { i: 1, go: 'roll' },
  laund: { i: 1, go: 'run', flip: true },
  viking: { i: 0, go: 'run' },
  xst2: { i: 3, go: 'fly' },
  deer: { paint: DEER_BUCK, i: 2, go: 'run', word: 'Buck' },
  st_mi: { i: 5, go: 'run', word: 'Turtle' },
  st_oh: { i: 1, go: 'fly', flip: true },
  st_in: { i: 3, go: 'run', word: 'Car' },
  st_il: { i: 5, go: 'run', word: 'Hat' },
  st_wi: { i: 5, go: 'run' },
  st_mn: { i: 1, go: 'run' }
};
