"use strict";

/* ============================ the second book of sets ============================
   The painters for the looks J picked on Christmas Day 2026, and after. Their names,
   palettes, dice, prices and materials are in art.js with all the others; only
   the drawing is here, because art.js was long enough. The house style is the
   same, and so are the helpers: a dark line of the symbol's own hue, light from
   the upper left, one highlight. */
const SET2P = k => SYMBOLSETS[k].paint;
// a line with an edge: the dark one under it first
const cTube = (g, d, line, w, c, e) => { cPath(g, d, null, line, w + (e || .05)); cPath(g, d, null, c, w); };
const inClip = (g, d, f) => { g.save(); g.clip(new Path2D(d)); f(); g.restore(); };
const cOval = (g, x, y, rx, ry, a, fill, line, w) => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = w || .034; g.stroke(); } };
const putAt = (g, x, y, a, s, f) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); f(); g.restore(); };

/* ---------- Grandma's House ---------- */
{
  const P = SET2P('gran');
  P[0] = inCell(g => {                      // rotary phone
    const line = '#5a0612', b = 'M-.24 -.13C-.30 -.05 -.42 .16 -.44 .30Q-.45 .39 -.36 .39H.36Q.45 .39 .44 .30C.42 .16 .30 -.05 .24 -.13Z';
    cPath(g, 'M-.17 -.25V-.10M.17 -.25V-.10', null, line, .13); cPath(g, 'M-.17 -.22V-.10M.17 -.22V-.10', null, '#c81e30', .07);
    cPath(g, b, cGrad(g, 0, -.13, 0, .39, '#ff7a72', '#e8283c', '#a80e24'), line, .036); cPath(g, 'M-.39 .32H.39', null, 'rgba(90,6,18,.5)', .024);
    const h = 'M-.47 -.16C-.50 -.34 -.32 -.43 0 -.43S.50 -.34 .47 -.16Q.46 -.11 .40 -.11H.27Q.21 -.11 .21 -.17C.20 -.25 .12 -.26 0 -.26S-.20 -.25 -.21 -.17Q-.21 -.11 -.27 -.11H-.40Q-.46 -.11 -.47 -.16Z';
    cPath(g, h, cGrad(g, 0, -.43, 0, -.1, '#ff8a80', '#e8283c', '#b81028'), line, .036); cPath(g, 'M-.38 -.29C-.30 -.36 -.17 -.375 -.06 -.38', null, '#ffffff', .034);
    cDot(g, 0, .12, .195, '#fff6e6', line, .032); for (let i = 0; i < 9; i++) { const a = -.9 + i * .56; cDot(g, Math.cos(a) * .125, .12 + Math.sin(a) * .125, .030, '#5a0612'); } cDot(g, 0, .12, .055, '#ffd23a', line, .02);
  }, 0, .02);
  P[1] = inCell(g => {                      // cookie jar
    const line = '#0c2a62', b = 'M-.26 -.17C-.44 -.08 -.46 .12 -.40 .28C-.36 .40 -.26 .44 -.18 .44H.18C.26 .44 .36 .40 .40 .28C.46 .12 .44 -.08 .26 -.17Z';
    cPath(g, b, cGrad(g, -.42, 0, .42, 0, '#8ac4ff', '#3a80ee', '#1a48b0'), line, .036); cPath(g, 'M-.30 -.17Q-.31 -.24 -.25 -.24H.25Q.31 -.24 .30 -.17Q0 -.10 -.30 -.17Z', '#fff6e6', line, .034);
    cPath(g, 'M-.23 -.24C-.20 -.34 -.10 -.37 0 -.37S.20 -.34 .23 -.24Z', '#6ab0ff', line, .034); cDot(g, 0, -.415, .052, '#fff6e6', line, .03);
    cDot(g, .02, .15, .20, cBall(g, .02, .15, .21, '#ffd89a', '#e8a04a', '#b06a20'), '#5a2e0a', .03); for (const [x, y, r] of [[-.05, .07, .034], [.09, .09, .030], [.02, .18, .036], [-.08, .20, .026], [.12, .21, .030], [.03, .28, .026]]) cDot(g, x, y, r, '#5a2408');
    cPath(g, 'M-.33 .10C-.34 .0 -.31 -.06 -.25 -.10', null, '#ffffff', .042);
  }, 0, -.01);
  P[2] = inCell(g => {                      // rocking chair, from the side
    const line = '#3a1a08', c = '#c8803a', c2 = '#e8a860';
    cTube(g, 'M-.42 .30C-.24 .46 .22 .47 .44 .26', line, .056, c);
    cTube(g, 'M-.24 .39L-.17 .10M.20 .39L.22 .10', line, .052, c); cTube(g, 'M-.22 .27H.21', line, .034, c2);
    const on = (t, a) => { const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [0, 1].map(j => k.reduce((n, w, i) => n + w * a[i][j], 0)); };
    for (const t of [.42, .62, .82]) { const p = on(t, [[-.20, .10], [-.25, -.10], [-.32, -.24], [-.40, -.43]]), q = on(t, [[-.05, .07], [-.08, -.12], [-.10, -.26], [-.13, -.45]]); cTube(g, `M${p[0]} ${p[1]}L${q[0]} ${q[1]}`, line, .052, c2); }
    cTube(g, 'M-.20 .10C-.25 -.10 -.32 -.24 -.40 -.43', line, .056, c); cTube(g, 'M-.05 .07C-.08 -.12 -.10 -.26 -.13 -.45', line, .056, c);
    cTube(g, 'M-.14 -.10H.24Q.31 -.10 .30 -.04', line, .052, c); cTube(g, 'M.21 .07V-.09', line, .044, c2);
    cPath(g, 'M-.23 .04H.28Q.33 .04 .33 .085T.28 .13H-.23Q-.27 .13 -.27 .085T-.23 .04Z', '#5a9ee8', '#0c2a62', .034); cPath(g, 'M-.20 .07H.12', null, 'rgba(255,255,255,.8)', .022);
  }, .01, .01);
  P[3] = inCell(g => {                      // the set in the corner, on legs
    const line = '#083a22'; cPath(g, 'M-.04 -.26L-.22 -.47M.04 -.26L.20 -.45', null, line, .036); cDot(g, -.22, -.465, .030, '#ffd23a', line, .018); cDot(g, .20, -.45, .030, '#ffd23a', line, .018);
    cTube(g, 'M-.30 .30L-.36 .44M.30 .30L.36 .44', line, .046, '#ffd23a'); const b = 'M-.38 -.27H.38Q.46 -.27 .46 -.19V.25Q.46 .33 .38 .33H-.38Q-.46 .33 -.46 .25V-.19Q-.46 -.27 -.38 -.27Z';
    cPath(g, b, cGrad(g, 0, -.27, 0, .33, '#8af0b0', '#2cb868', '#127a40'), line, .036);
    const s = 'M-.36 -.17Q-.13 -.21 .13 -.17Q.17 .02 .13 .22Q-.13 .26 -.36 .22Q-.40 .02 -.36 -.17Z'; cPath(g, s, cGrad(g, -.4, -.2, .15, .25, '#f4fbff', '#c4dcf0', '#8aa8c8'), line, .034); inClip(g, s, () => { cPath(g, 'M-.42 .0H.2M-.42 .09H.2M-.42 -.09H.2', null, 'rgba(40,70,110,.22)', .02); cPath(g, 'M-.32 .10L-.18 -.16', null, 'rgba(255,255,255,.85)', .055); }); cPath(g, s, null, line, .034);
    cDot(g, .305, -.10, .066, '#fff6e6', line, .026); cPath(g, 'M.305 -.10V-.145', null, line, .024); cDot(g, .305, .06, .050, '#fff6e6', line, .024); cPath(g, 'M.24 .16H.37M.24 .21H.37', null, line, .022);
  }, 0, .01);
  P[4] = inCell(g => {                      // the afghan off the back of the couch
    g.rotate(-.13); const line = '#32105a', b = 'M-.36 -.40H.30Q.38 -.40 .38 -.32V.30H-.42V-.34Q-.42 -.40 -.36 -.40Z'; const z = y => { let p = `M-.46 ${y}`; for (let i = 0; i < 8; i++) p += `l.115 ${i % 2 ? .085 : -.085}`; return p; };
    for (let i = 0; i < 9; i++) cTube(g, `M${-.385 + i * .0915} .30V.42`, line, .034, i % 2 ? '#fff2c8' : '#b46af4', .034);
    cPath(g, b, '#8a3ce0', line, .036); inClip(g, b, () => { ['#c88aff', '#fff2c8', '#b46af4', '#ff8ac8', '#7428c8', '#fff2c8', '#c88aff', '#b46af4'].forEach((c, i) => cPath(g, z(-.36 + i * .098), null, c, .062)); }); cPath(g, b, null, line, .036);
    const f = 'M.38 -.20V.30H.10C.26 .22 .34 .0 .38 -.20Z'; cPath(g, f, '#e4c8ff', line, .032); cPath(g, 'M.32 .06L.20 .25', null, 'rgba(50,16,90,.35)', .02);
  }, .01, .0);
  P[5] = inCell(g => {                      // butterscotch
    g.rotate(-.55); const line = '#6a3a00'; for (const k of [-1, 1]) { cPath(g, `M${k * .20} 0C${k * .28} -.05 ${k * .38} -.20 ${k * .48} -.20L${k * .43} -.09L${k * .49} .0L${k * .43} .09L${k * .48} .20C${k * .38} .20 ${k * .28} .05 ${k * .20} 0Z`, cGrad(g, k * .2, 0, k * .5, 0, '#ffe48a', '#fff8dc'), line, .034); cPath(g, `M${k * .26} -.02L${k * .42} -.11M${k * .27} .01H${k * .43}M${k * .26} .03L${k * .42} .12`, null, 'rgba(160,96,0,.5)', .018); }
    cOval(g, 0, 0, .265, .255, 0, cBall(g, 0, 0, .27, '#fff0a0', '#ffbe1c', '#d87c04'), line, .038); cOval(g, 0, .01, .155, .14, 0, 'rgba(255,226,120,.75)', 'rgba(150,84,0,.55)', .022); cPath(g, 'M-.19 -.06C-.17 -.14 -.11 -.19 -.04 -.20', null, '#ffffff', .042);
  });
}

/* ---------- Cross-Stitch: a chart to a picture, and an X to a square ---------- */
{
  const P = SET2P('xst');
  const chart = (rows, C, line) => inCell(g => {
    const H = rows.length, W = Math.max(...rows.map(r => r.length)), u = .94 / Math.max(W, H), X = -W * u / 2, Y = -H * u / 2, on = (x, y) => rows[y] && rows[y][x] && rows[y][x] !== '.';
    g.fillStyle = line; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (on(x, y)) g.fillRect(X + x * u - .020, Y + y * u - .020, u + .040, u + .040);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (on(x, y)) { const c = C[rows[y][x]], a = X + x * u, b = Y + y * u; g.fillStyle = c[0]; g.fillRect(a, b, u + .001, u + .001);
      g.lineCap = 'round'; g.strokeStyle = c[1]; g.lineWidth = u * .34; g.beginPath(); g.moveTo(a + u * .20, b + u * .20); g.lineTo(a + u * .80, b + u * .80); g.stroke(); g.lineWidth = u * .30; g.strokeStyle = c[2]; g.beginPath(); g.moveTo(a + u * .20, b + u * .80); g.lineTo(a + u * .80, b + u * .20); g.stroke(); }
  });
  const RED = ['#a80c22', '#e83a48', '#ff6a6c'], PNK = ['#c83a78', '#ff8ab8', '#ffc4dc'], BLU = ['#1a48a8', '#4a86ec', '#8ab8ff'], NAV = ['#14387c', '#2a54a4', '#4a78cc'], GRN = ['#0f6a2a', '#38b058', '#7adc8a'], DGR = ['#0e5a2a', '#1c7a3c', '#3c9c58'], GLD = ['#c87c00', '#ffc42c', '#ffe88a'], BRN = ['#5a2e0c', '#9c5e2c', '#c48a50'], PUR = ['#5a1ca4', '#9c5ae4', '#ccA0ff'], LPU = ['#8a58cc', '#c8a4f8', '#e8d4ff'], WHT = ['#cabfa4', '#f8f2e4', '#ffffff'], ORG = ['#b84a04', '#ff8c34', '#ffbc7a'], BLK = ['#2a2230', '#40364a', '#5c5068'];
  P[0] = chart(['..rrr...rrr..', '.rppr.r.rrrr.'.replace('.r.', 'r.r'), 'rppprrrrrrrrr', 'rpprrrrrrrrrr', 'rrrrrrwrrrrrr', 'rrrrrwwwrrrrr', '.rrrrrwrrrrr.', '..rrrrrrrrr..', '...rrrrrrr...', '....rrrrr....', '.....rrr.....', '......r......'], { r: RED, p: PNK, w: WHT }, '#560616');
  P[1] = chart(['....n....br..', '...nnn...br..', '..nnnnn.nbr..'.replace('.n', 'nn'), '.nnnnnnnnnn..', 'nnnnnnnnnnnnn', '.bbbbbbbbbbb.', '.bwwbbbbbwwb.', '.bwwbrrrbwwb.', '.bbbbrrrbbbb.', '.bbbbrrgbbbb.', '.bbbbrrrbbbb.', 'gggggggggggggg'.slice(0, 13)], { n: NAV, b: BLU, w: GLD, r: RED, g: GRN }, '#08183c');
  P[2] = chart(['.....y.....', '.....g.....', '....ggg....', '...gGggg...', '..ggggGgg..', '....ggg....', '...ggggg...', '..gGgggGg..', '.gggggGgggg'.slice(0, 11), '...ggggg...', '..gggGggg..', '.gggggggGg.', 'ggGggggggggg'.slice(0, 11), '.....b.....', '.....b.....'], { g: GRN, G: DGR, y: GLD, b: BRN }, '#04321a');
  P[3] = chart(['...yyy.yyy...', '..yyyyyyyyy..', '.yyyybbbyyyy.', '.yyybbbbbyyy.', '..yybbbbbyy..', '.yyybbbbbyyy.', '.yyyybbbyyyy.', '..yyyyyyyyy..', '...yyygyyy...', '......g..gg..', '.gg...g.ggg..', '.gggg.gggg...', '...ggggg.....', '......g......'], { y: GLD, b: BRN, g: GRN }, '#5a3000');
  P[4] = chart(['........ppp...', '.......ppppp..', '.......ppkppoo', '.......pppppo.', 'pp....pppppp..', 'ppp..pppppll..', '.pppPPPPplll..', '..pPPPPPplll..', '...PPPPpplll..', '....PPppllll..', '.....pplll....', '......o.o.....', '......o.o.....'], { p: PUR, P: NAV.map((_, i) => ['#4a1c94', '#6a34bc', '#8a5ad8'][i]), l: LPU, o: ORG, k: BLK }, '#280a54');
  P[5] = chart(['...w..w......', '..w..w.......', '...w..w......', '.............', 'wwwwwwwwww...', 'pppppppppppp.', 'ppppprpppp.pp', 'pprprrrprp..p', 'pppprwrppp..p', 'pprprrrprp.pp', '.ppppgpppppp.', '.pppggppp....', '..ppppppp....', 'wwwwwwwwwww..', '.wwwwwwwww...'], { p: PNK, w: WHT, r: RED, g: GRN }, '#5a1034');
  /* ---------- Cross-Stitch 2 ---------- */
  const Q = SET2P('xst2');
  Q[0] = chart(['....rrrrr....', '..rrrrrrrrr..', '.rwwrrrrrwwr.', '.rwwrrwrrwwr.', 'rrrrrwwwrrrrr', 'rrrrrwwwrrrrr', 'rrwrrrrrrrwrr', 'rrrrrrrrrrrrr', '.ddcccccccdd.', '....ccccc....', '....ccccc....', '....ccccc....', '...gcccccg...', '.ggggggggggg.'], { r: RED, w: WHT, d: ['#7a1a1c', '#a03034', '#c85a58'], c: ['#d8b888', '#f0dab0', '#fff4d8'], g: GRN }, '#4a0612');
  Q[1] = chart(['.....k...k.....', '.bbb..k.k..bbb.', 'bBBbb..k..bbBBb', 'bBwBbbbkbbbBwBb', 'bBwwBbbkbbBwwBb', 'bbBBBbbkbbBBBbb', '.bbbbbbkbbbbbb.', '...bbbbkbbbb...', '..bbpbbkbbpbb..', '.bbppbbkbbppbb.', '.bpppb.k.bpppb.', '.bbpbb...bbpbb.', '..bbb.....bbb..'], { b: BLU, B: ['#4a8ce0', '#8ac0ff', '#d0e8ff'], w: WHT, p: GLD, k: BLK }, '#08183c');
  Q[2] = chart(['.....ppp.....', '.....pyp.....', '.....ggg.....', '.gg..gGg.....', '.gg..gGg..gg.', '.gg..gGg..gg.', '.ggggGgg..gg.', '..gggGggggg..', '.....gGgggg..', '.....gGg.....', '.....gGg.....', '..ooooooooo..', '..OOOOOOOOO..', '...ooooooo...', '...ooooooo...', '....ooooo....'], { g: GRN, G: ['#38a050', '#7adc8a', '#c4ffc8'], p: PNK, y: GLD, o: ['#a84a18', '#d8743c', '#ffa870'], O: ['#7a2e0c', '#a84e20', '#cc7440'] }, '#04321a');
  Q[3] = chart(['....ww..ww.....', '...wwwwwwww.k.k', '...wwwwwwww.k.k', '....wwwwww..kk.', '...ykkyykkyyy..', '.yyykkyykkyyyy.', 'yyyykkyykkyyeyy', 'kyyykkyykkyyeyy', 'yyyykkyykkyyyyy', '.yyykkyykkypyy.', '...ykkyykkyyy..', '.....yyyyy.....'], { y: GLD, k: BLK, w: ['#a8c8e0', '#d8ecfa', '#ffffff'], e: ['#0c0814', '#2a2230', '#8a8098'], p: ORG }, '#3a2000');
  Q[4] = chart(['.oo.......oo....', '.opo.....opo....', '.oooOoOoOooo....', '.oooOoOoOooo....', '.ogkoooookgo....', '.ogkoowookgo....', '.oooowpwoooo....', '..oowwwwwoo.....', '...ooooooo......', '..ooooooooo....o', '..oOwwwwwOo...oo', '.ooowwwwwooo..oo', '.oOoowwwooOo.ooo', '.oooooooooooooo.', '.wwwooooowww....'], { o: ORG, O: ['#8a3404', '#b8540c', '#d87830'], w: WHT, p: PNK, g: GRN, k: BLK }, '#4a1c04');
  Q[5] = chart(['...p..l..p...', '..pp.lll.pp..', '..pppplpppp..', '..pPplllpPp..', '..pPPplpPPp..', '..pPPplpPPp..', '..pPPpppPPp..', '...pPpppPp...', '....ppppp....', '......g......', '.g....g....g.', '.gg...g...gg.', '..gg..g..gg..', '..ggg.g.ggg..', '...ggggggg...', '.....ggg.....'], { p: PUR, P: ['#3c0c84', '#7030bc', '#9458dc'], l: LPU, g: GRN }, '#280a54');
}

/* ---------- Neon Signs: bent glass, lit, on black ---------- */
{
  const P = SET2P('neon');
  // back is the dark shape the glass is mounted on; then every tube, all of them together at each pass so none is laid over another
  const sign = (g, back, tubes) => {
    for (const d of back) { cPath(g, d, '#150d20', '#07040c', .10); } for (const [d] of tubes) cPath(g, d, null, '#07040c', .135);
    for (const [d, c] of tubes) { cPath(g, d, null, c + '44', .13); } for (const [d, c] of tubes) cPath(g, d, null, c, .070); for (const [d, , l] of tubes) cPath(g, d, null, l, .028);
  };
  const PK = ['#ff3aa8', '#ffe0f2'], GR = ['#22e868', '#e4ffe8'], YE = ['#ffc81c', '#fffbe0'], TE = ['#12d8e0', '#e4ffff'], OR = ['#ff7a18', '#fff0d8'], RE = ['#ff2c40', '#ffe4e0'], VI = ['#9a50ff', '#f0e4ff'];
  P[0] = inCell(g => sign(g, ['M-.30 .05C-.20 -.10 .02 -.12 .10 .02C.16 .14 .02 .24 -.14 .22C-.28 .20 -.40 .14 -.30 .05Z'],     // flamingo
    [['M.30 -.26C.33 -.40 .10 -.46 .07 -.30C.04 -.14 .24 -.10 .20 .06C.17 .20 .02 .24 -.12 .22C-.28 .20 -.40 .18 -.42 .06C-.30 .10 -.24 -.06 -.06 -.05', ...PK], ['M.30 -.26L.37 -.15L.24 -.21', ...OR], ['M-.02 .24V.45H-.10M.06 .22L.20 .30L.06 .36', ...PK], ['M-.20 .06C-.12 .13 -.02 .12 .04 .06', ...PK]]));
  P[1] = inCell(g => sign(g, ['M-.38 -.34H.38L0 .08Z'], [['M-.38 -.34H.38L0 .08ZM0 .08V.40M-.20 .42H.20', ...GR], ['M-.22 -.19H.22', ...TE], ['M.03 -.12a.055 .055 0 1 0 .11 0a.055 .055 0 1 0 -.11 0', ...RE], ['M.13 -.17L.33 -.46', ...YE]]), 0, .02);
  P[2] = inCell(g => sign(g, ['M-.36 -.40H.02C.24 -.40 .30 -.26 .30 -.10V.06H.44L.20 .42L-.04 .06H.10V-.06C.10 -.16 .06 -.20 -.04 -.20H-.36Z'],     // the arrow that says come in
    [['M-.36 -.40H.02C.24 -.40 .30 -.26 .30 -.10V.06H.44L.20 .42L-.04 .06H.10V-.06C.10 -.16 .06 -.20 -.04 -.20H-.36Z', ...YE], ['M-.24 -.30H-.23M-.10 -.30H-.09M.05 -.29H.06M.17 -.22H.18M.20 -.08H.21M.20 .07H.21M.20 .22H.21', '#ff7a18', '#fff6d0']]), -.03, 0);
  P[3] = inCell(g => sign(g, [], [['M-.08 .43C-.06 .20 .0 .04 .06 -.10M.10 .43C.10 .22 .12 .08 .14 -.08', ...OR], ['M.09 -.14C-.02 -.30 -.20 -.30 -.32 -.16C-.18 -.20 -.06 -.18 .09 -.14C-.12 -.10 -.24 .0 -.26 .14C-.14 .02 -.04 -.04 .09 -.14C.06 -.32 .14 -.42 .28 -.44C.18 -.34 .16 -.26 .09 -.14C.24 -.26 .36 -.22 .44 -.08C.32 -.14 .22 -.16 .09 -.14C.26 -.08 .34 .02 .34 .16', ...TE], ['M-.28 .44H.34', ...TE]]), -.03, .01);
  P[4] = inCell(g => sign(g, ['M-.34 -.08H.20V.14C.20 .28 .12 .34 -.02 .34H-.12C-.26 .34 -.34 .28 -.34 .14Z'], [['M-.34 -.08H.20V.14C.20 .28 .12 .34 -.02 .34H-.12C-.26 .34 -.34 .28 -.34 .14ZM.20 -.02H.30C.44 -.02 .44 .20 .30 .20H.20M-.40 .43H.28', ...OR], ['M-.20 -.18C-.28 -.26 -.12 -.34 -.20 -.44M.04 -.18C-.04 -.26 .12 -.34 .04 -.44', '#a8b4ff', '#ffffff']]), .01, 0);
  P[5] = inCell(g => { g.rotate(-.1); sign(g, ['M-.45 -.04C-.30 -.16 -.20 -.28 -.10 -.28C-.04 -.28 -.02 -.24 0 -.22C.02 -.24 .04 -.28 .10 -.28C.20 -.28 .30 -.16 .45 -.04C.32 .18 .18 .30 0 .30S-.32 .18 -.45 -.04Z'],
    [['M-.45 -.04C-.30 -.16 -.20 -.28 -.10 -.28C-.04 -.28 -.02 -.24 0 -.22C.02 -.24 .04 -.28 .10 -.28C.20 -.28 .30 -.16 .45 -.04C.32 .18 .18 .30 0 .30S-.32 .18 -.45 -.04Z', ...VI], ['M-.30 -.02C-.16 -.08 -.08 -.02 0 -.02S.16 -.08 .30 -.02C.18 .10 .10 .13 0 .13S-.18 .10 -.30 -.02Z', ...VI]]); });
}

/* ---------- Fruit Stand ---------- */
{
  const P = SET2P('fruit2'), leaf = (g, x, y, a, s, c) => putAt(g, x, y, a, s, () => { cPath(g, 'M0 0C.06 -.14 .22 -.18 .36 -.10C.28 .04 .12 .08 0 0Z', c || cGrad(g, 0, -.15, .3, .05, '#8ae45a', '#2c9a34'), '#0e4414', .034 / s); cPath(g, 'M.04 -.01C.14 -.05 .22 -.08 .30 -.09', null, 'rgba(14,68,20,.55)', .018 / s); });
  P[0] = inCell(g => {                      // strawberry
    g.rotate(.16); const line = '#5e0412', b = 'M0 .46C-.20 .40 -.42 .10 -.38 -.10C-.35 -.24 -.18 -.27 0 -.21C.18 -.27 .35 -.24 .38 -.10C.42 .10 .20 .40 0 .46Z'; cPath(g, b, cBall(g, 0, .02, .50, '#ff8a80', '#f02c40', '#b00c28'), line, .038);
    for (const [x, y] of [[-.23, -.05], [-.07, -.03], [.11, -.04], [.26, -.03], [-.16, .10], [.02, .11], [.19, .11], [-.08, .24], [.10, .24], [.01, .35]]) cPath(g, `M${x} ${y - .016}V${y + .016}`, null, '#ffe07a', .034);
    cPath(g, 'M0 -.24L-.10 -.10L-.16 -.20L-.32 -.16L-.24 -.29C-.16 -.34 -.08 -.33 -.03 -.31L-.02 -.45H.05L.04 -.31C.10 -.33 .17 -.34 .24 -.29L.32 -.16L.16 -.20L.10 -.10Z', cGrad(g, 0, -.4, 0, -.1, '#8ae45a', '#2c9a34'), '#0e4414', .034); cPath(g, 'M-.31 .02C-.30 .09 -.27 .15 -.23 .21', null, '#ffffff', .038);
  }, 0, .01);
  P[1] = inCell(g => {                      // two bananas
    const line = '#5e3c00', one = c => { cPath(g, 'M-.10 -.36C-.14 -.10 -.02 .16 .34 .20Q.42 .21 .42 .27Q.41 .33 .32 .35C-.04 .42 -.36 .16 -.30 -.30C-.27 -.36 -.14 -.40 -.10 -.36Z', c, line, .036); cPath(g, 'M.36 .21Q.42 .21 .42 .27Q.41 .32 .35 .34Z', '#5e3c00'); };
    putAt(g, .06, -.02, -.42, .97, () => { one(cGrad(g, -.3, -.3, .1, .3, '#ffe45a', '#f0a80c')); }); putAt(g, -.03, .04, .06, 1, () => { one(cGrad(g, -.3, -.2, .1, .3, '#fff28a', '#ffd01c', '#f0a80c')); cPath(g, 'M-.22 -.16C-.20 .06 -.06 .24 .16 .285', null, 'rgba(94,60,0,.45)', .022); cPath(g, 'M-.245 -.06C-.22 .06 -.17 .15 -.10 .22', null, '#ffffff', .03); });
    cPath(g, 'M-.28 -.27L-.26 -.46H-.13L-.05 -.31Q-.16 -.24 -.28 -.27Z', '#a8c83a', '#3e4a08', .034); cPath(g, 'M-.26 -.455H-.13', null, '#5e3c00', .04);
  }, 0, .02);
  P[2] = inCell(g => {                      // blueberries
    const line = '#0a1a52', one = (x, y, r, a) => { cDot(g, x, y, r, cBall(g, x, y, r, '#a8c8ff', '#4a72e4', '#1c3498'), line, .036); putAt(g, x + Math.cos(a) * r * .34, y + Math.sin(a) * r * .34, a, r, () => { let p = ''; for (let i = 0; i < 10; i++) { const t = i * Math.PI / 5, q = i % 2 ? .20 : .40; p += (i ? 'L' : 'M') + (Math.cos(t) * q).toFixed(2) + ' ' + (Math.sin(t) * q).toFixed(2); } cPath(g, p + 'Z', '#142a80', line, .06); }); cPath(g, `M${x - r * .68} ${y - r * .10}C${x - r * .64} ${y - r * .42} ${x - r * .42} ${y - r * .62} ${x - r * .2} ${y - r * .70}`, null, 'rgba(255,255,255,.85)', .032); };
    leaf(g, .02, -.20, -.45, 1.15); leaf(g, .0, -.18, 3.75, .95, '#4cb840'); one(-.17, -.05, .215, -1.2); one(.21, -.02, .20, -.7); one(.02, .22, .225, .5);
  }, -.01, .01);
  P[3] = inCell(g => {                      // half an orange, and the rest of it behind
    const line = '#6a2a00'; leaf(g, .16, -.32, -.35, .8); cDot(g, .12, -.09, .30, cBall(g, .12, -.09, .31, '#ffc46a', '#ff8c14', '#d85c02'), line, .036); cPath(g, 'M.13 -.37L.17 -.32', null, '#3e4a08', .05);
    cDot(g, -.09, .10, .335, '#ff8c14', line, .036); cDot(g, -.09, .10, .275, '#fff0c8'); for (let i = 0; i < 8; i++) putAt(g, -.09, .10, i * Math.PI / 4 + .2, 1, () => cPath(g, 'M.045 .0L.21 -.075Q.255 .0 .21 .075Z', cGrad(g, .04, 0, .24, 0, '#ffc85a', '#ff9a1c'), '#ffb84a', .012)); cPath(g, 'M-.35 .02C-.32 -.08 -.25 -.15 -.16 -.18', null, 'rgba(255,255,255,.9)', .026);
  }, 0, .02);
  P[4] = inCell(g => {                      // pear
    g.rotate(-.2); const line = '#24480a', b = 'M.0 -.30C.13 -.31 .16 -.18 .19 -.06C.23 .06 .37 .12 .36 .27C.35 .41 .18 .46 0 .46S-.35 .41 -.36 .27C-.37 .12 -.23 .06 -.19 -.06C-.16 -.18 -.13 -.29 0 -.30Z'; leaf(g, .02, -.35, -.25, .85); cTube(g, 'M0 -.29C-.01 -.36 .02 -.41 .05 -.45', '#2c1804', .036, '#8a5a24');
    cPath(g, b, cGrad(g, -.36, 0, .36, .2, '#e8ff9a', '#a4dc3c', '#5a9c14'), line, .038); for (const [x, y] of [[.05, .1], [.12, .33], [-.04, .28], [.2, .12], [-.1, .38]]) cDot(g, x, y, .011, '#4a7a10'); cPath(g, 'M-.26 .26C-.27 .15 -.20 .10 -.145 .02', null, '#ffffff', .046);
  }, 0, .0);
  P[5] = inCell(g => {                      // plum: the crease, and the bloom on it
    const line = '#30084a', b = 'M.02 -.27C.24 -.38 .42 -.20 .42 .04C.42 .30 .22 .44 .02 .42C-.22 .44 -.42 .30 -.42 .04C-.42 -.20 -.22 -.38 .02 -.27Z'; leaf(g, .06, -.30, -.12, .95); cTube(g, 'M.02 -.26C.0 -.34 .02 -.40 .05 -.45', '#2c1804', .036, '#8a5a24');
    cPath(g, b, cBall(g, 0, .06, .46, '#d89aff', '#8a30c4', '#4c0e80'), line, .038); cPath(g, 'M.02 -.27C-.12 -.12 -.14 .14 -.04 .38', null, 'rgba(48,8,74,.6)', .028); cPath(g, 'M-.33 .10C-.34 -.04 -.28 -.14 -.19 -.19', null, '#ffffff', .042);
    softOval(g, .20, .16, .10, .20, .2, 'rgba(255,190,255,.20)');
  }, 0, .0);
}

/* ---------- Wonderland: our own, from the 1865 book ---------- */
{
  const P = SET2P('wonder');
  P[0] = inCell(g => {                      // teacups in a stack that ought to fall
    const cup = (x, y, a, w, c, l) => putAt(g, x, y, a, w, () => { cTube(g, 'M.19 -.07C.34 -.12 .34 .09 .16 .07', l, .036, c[1], .05); const b = 'M-.23 -.11H.23C.23 .05 .13 .12 .0 .12S-.23 .05 -.23 -.11Z'; cPath(g, b, cGrad(g, -.23, 0, .23, 0, ...c), l, .036); cOval(g, 0, -.11, .23, .046, 0, '#fff6e6', l, .03); cPath(g, 'M-.18 .0C-.10 .04 .10 .04 .19 -.01', null, 'rgba(255,255,255,.75)', .026); });
    const L = '#0a2660'; cOval(g, -.01, .40, .38, .058, 0, cGrad(g, -.4, 0, .4, 0, '#ffffff', '#c8dcff'), L, .034); cup(-.02, .27, .0, 1.18, ['#8ac0ff', '#3a80ee', '#1c4cb8'], L); cup(.03, .02, .13, 1.08, ['#ffe48a', '#ffc42c', '#e09008'], L); cup(-.03, -.22, -.17, 1.02, ['#8ac0ff', '#4a8cf4', '#2456c8'], L);
    cPath(g, 'M-.04 -.37C-.10 -.42 .0 -.44 -.05 -.49', null, L, .05);
  }, -.01, .02);
  P[1] = inCell(g => {                      // a tall hat, a card tucked in the front of its band
    const line = '#083a1c', b = 'M-.32 -.40Q0 -.47 .30 -.40C.25 -.20 .23 .05 .26 .25H-.28C-.25 .05 -.27 -.20 -.32 -.40Z'; cPath(g, 'M-.45 .22C-.50 .34 -.30 .42 0 .42S.50 .34 .45 .22C.36 .32 .20 .33 0 .33S-.36 .32 -.45 .22Z', cGrad(g, 0, .2, 0, .42, '#4cd880', '#128244'), line, .036);
    cPath(g, b, cGrad(g, -.32, 0, .30, 0, '#7af0a0', '#28b45c', '#0f7a3a'), line, .036); cPath(g, 'M-.24 -.32C-.21 -.20 -.19 -.10 -.19 .0', null, '#ffffff', .038);
    putAt(g, .075, -.045, .20, 1, () => { cPath(g, 'M-.125 -.20H.125Q.155 -.20 .155 -.17V.20H-.155V-.17Q-.155 -.20 -.125 -.20Z', '#ffffff', line, .032); cPath(g, 'M.0 .07C-.13 -.01 -.10 -.12 -.03 -.11Q0 -.10 0 -.07Q0 -.10 .03 -.11C.10 -.12 .13 -.01 .0 .07Z', '#ee2f42'); });
    inClip(g, b, () => { cPath(g, 'M-.4 .06Q0 .12 .4 .06V.24Q0 .31 -.4 .24Z', '#ff9a2c', line, .032); }); cPath(g, b, null, line, .036);
  }, .0, .02);
  P[2] = inCell(g => {                      // the grin, and as much cat as came with it
    const line = '#2c0a54', h = 'M-.33 -.18L-.38 -.45L-.16 -.33Q0 -.37 .16 -.33L.38 -.45L.33 -.18C.45 -.08 .47 .12 .38 .24C.28 .37 .14 .40 0 .40S-.28 .37 -.38 .24C-.47 .12 -.45 -.08 -.33 -.18Z';
    cPath(g, h, cBall(g, 0, 0, .52, '#e0b0ff', '#a050ec', '#6420b4'), line, .036); inClip(g, h, () => { for (const k of [-1, 1]) { cPath(g, `M${k * .48} -.10L${k * .29} -.05L${k * .48} .02ZM${k * .50} .10L${k * .33} .13L${k * .48} .22Z`, '#3c1072'); cPath(g, `M${k * .30} -.24L${k * .33} -.36L${k * .21} -.29Z`, '#ffe0b0'); } cPath(g, 'M-.07 -.40L0 -.19L.07 -.40ZM-.19 -.38L-.13 -.24L-.09 -.38ZM.19 -.38L.13 -.24L.09 -.38Z', '#3c1072'); }); cPath(g, h, null, line, .036);
    for (const k of [-1, 1]) { cOval(g, k * .155, -.08, .092, .082, 0, '#7af05a', line, .03); cOval(g, k * .155, -.075, .024, .062, 0, '#1a0838'); } cPath(g, 'M-.036 .035H.036L0 .075Z', '#ffe0b0', line, .02);
    const m = 'M-.33 .07C-.20 .15 .20 .15 .33 .07C.30 .27 .16 .325 0 .325S-.30 .27 -.33 .07Z'; cPath(g, m, '#ffffff', line, .034); inClip(g, m, () => cPath(g, 'M-.22 .05V.35M-.11 .05V.35M0 .05V.35M.11 .05V.35M.22 .05V.35M-.34 .21Q0 .27 .34 .21', null, line, .018)); cPath(g, m, null, line, .032);
  });
  P[3] = inCell(g => {                      // late, late: a watch swinging on its chain
    g.rotate(.18); const line = '#5a3000'; for (const [x, y, a] of [[.36, -.40, -.5], [.24, -.435, .15], [.115, -.405, .5]]) { cOval(g, x, y, .075, .045, a, null, line, .066); cOval(g, x, y, .075, .045, a, null, '#ffe07a', .032); }
    cDot(g, 0, -.345, .072, null, line, .062); cDot(g, 0, -.345, .072, null, '#ffd23a', .030); cPath(g, 'M-.05 -.28H.05V-.21H-.05Z', '#e89c08', line, .03);
    cDot(g, 0, .10, .335, cBall(g, 0, .10, .35, '#fff2a8', '#ffc42c', '#d88404'), line, .038); cDot(g, 0, .10, .245, '#fffaf0', line, .028); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; cPath(g, `M${Math.sin(a) * .205} ${.10 - Math.cos(a) * .205}L${Math.sin(a) * (i % 3 ? .19 : .165)} ${.10 - Math.cos(a) * (i % 3 ? .19 : .165)}`, null, line, i % 3 ? .016 : .026); }
    cPath(g, 'M0 .10L-.075 -.035M0 .10L.12 .04', null, '#7a28c0', .038); cDot(g, 0, .10, .03, '#ee2f42'); cPath(g, 'M-.28 .06C-.27 -.03 -.22 -.11 -.14 -.16', null, '#ffffff', .032);
  }, -.05, .0);
  P[4] = inCell(g => {                      // the bottle with the label on it
    g.rotate(-.12); const line = '#5a0a3a', b = 'M-.085 -.27V-.16C-.09 -.09 -.29 -.06 -.29 .10V.36Q-.29 .45 -.20 .45H.20Q.29 .45 .29 .36V.10C.29 -.06 .09 -.09 .085 -.16V-.27Z'; cPath(g, 'M-.075 -.44H.075L.06 -.27H-.06Z', cGrad(g, -.08, 0, .08, 0, '#e8b878', '#a8683a'), line, .034);
    cPath(g, b, cGrad(g, -.29, 0, .29, 0, '#ffd8ec', '#ff9acc', '#f06ab0'), line, .036); inClip(g, b, () => { cPath(g, 'M-.35 .06Q-.12 .0 .04 .06T.35 .05V.5H-.35Z', cGrad(g, -.3, 0, .3, .3, '#ff6ab8', '#e82a90', '#b80e6a')); }); cPath(g, b, null, line, .036); cPath(g, 'M-.105 -.285H.105', null, line, .062); cPath(g, 'M-.10 -.285H.10', null, '#ffc0e0', .028);
    putAt(g, .02, .22, -.06, 1, () => { cPath(g, 'M-.25 -.12L-.31 0L-.25 .12H.25V-.12Z'.replace(/-\.31/, '-.20'), '#fff6e0', line, .03); g.fillStyle = '#5a0a3a'; g.font = '800 .115px Georgia, serif'; g.save(); g.scale(.01, .01); g.font = '800 11px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DRINK', 2.4, -4.8); g.fillText('ME', 2.4, 6.0); g.restore(); });
    cPath(g, 'M-.225 .10C-.225 .02 -.17 -.02 -.12 -.05', null, '#ffffff', .036);
  }, .01, .0);
  P[5] = inCell(g => {                      // a white rose, half painted red
    const line = '#5a0414'; cTube(g, 'M.02 .20C.04 .32 .02 .40 -.03 .47', '#0e4414', .042, '#4cb840'); putAt(g, .03, .36, .15, .85, () => { cPath(g, 'M0 0C.06 -.14 .24 -.18 .38 -.10C.30 .05 .12 .09 0 0Z', cGrad(g, 0, -.15, .3, .05, '#8ae45a', '#2c9a34'), '#0e4414', .038); });
    const b = 'M0 -.44C.10 -.47 .19 -.41 .23 -.34C.36 -.33 .43 -.20 .38 -.08C.43 .06 .33 .20 .20 .21C.12 .28 -.12 .28 -.20 .21C-.33 .20 -.43 .06 -.38 -.08C-.43 -.20 -.36 -.33 -.23 -.34C-.19 -.41 -.10 -.47 0 -.44Z';
    cPath(g, b, cBall(g, 0, -.1, .42, '#ff8a80', '#ee2f42', '#a80c26'), line, .036); inClip(g, b, () => { cPath(g, 'M.16 -.5C.10 -.36 .24 -.28 .16 -.16C.08 -.06 .24 .04 .18 .14C.16 .20 .22 .26 .20 .32H.5V-.5Z', '#fff4ec'); cPath(g, 'M.10 .13V.0', null, '#ee2f42', .05); }); cPath(g, b, null, line, .036);
    cPath(g, 'M-.02 -.13C-.08 -.17 .02 -.24 .08 -.18C.15 -.10 .06 .0 -.05 -.01C-.18 -.02 -.20 -.18 -.10 -.26C.0 -.34 .17 -.31 .21 -.19C.25 -.05 .14 .09 -.03 .09C-.20 .09 -.31 -.04 -.27 -.19M-.25 .05C-.18 .16 -.02 .20 .12 .16', null, line, .028); cPath(g, 'M-.32 -.10C-.33 -.17 -.30 -.23 -.25 -.26', null, '#ffffff', .032);
  }, -.01, .0);
}

/* ---------- Backyard Birds ---------- */
{
  const P = SET2P('birds'), eye = (g, x, y) => { cDot(g, x, y, .034, '#1a0c08'); cDot(g, x - .010, y - .012, .011, '#ffffff'); };
  P[0] = inCell(g => {                      // cardinal, sitting up, facing left
    const line = '#5a0410'; cPath(g, 'M.14 .18L.30 .47L.16 .47L.04 .26Z', '#c01428', line, .034);
    const b = 'M.10 -.48C.08 -.38 .14 -.32 .17 -.24C.20 -.14 .16 -.10 .22 .02C.28 .16 .20 .34 .0 .35C-.18 .35 -.27 .20 -.24 .06C-.22 -.02 -.21 -.08 -.20 -.14C-.20 -.24 -.12 -.31 -.05 -.36Z'; cPath(g, b, cGrad(g, -.24, -.4, .24, .35, '#ff7a70', '#ee2838', '#b00c24'), line, .036);
    cPath(g, 'M-.21 -.20C-.16 -.27 -.06 -.24 -.06 -.15C-.06 -.08 -.16 -.05 -.215 -.10Z', '#2a0a10'); cPath(g, 'M-.19 -.21L-.36 -.13L-.19 -.075Q-.13 -.14 -.19 -.21Z', '#ffa41c', line, .030); cPath(g, 'M-.34 -.135H-.17', null, line, .018); eye(g, -.01, -.22);
    cPath(g, 'M.02 -.02C.16 -.04 .24 .08 .25 .26C.14 .24 .02 .18 .0 .08Q-.01 .0 .02 -.02Z', cGrad(g, 0, 0, .22, .25, '#d81e30', '#90081c'), line, .032); cPath(g, 'M.08 .09L.21 .20', null, line, .022);
    cTube(g, 'M-.36 .42C-.14 .37 .14 .40 .36 .36', '#2c1804', .040, '#9c6430'); cPath(g, 'M-.09 .345V.40M.0 .35V.39', null, '#2c1804', .03);
  }, .02, .0);
  P[1] = inCell(g => {                      // hummingbird at a flower's height
    const line = '#063c24'; cPath(g, 'M.02 -.02C-.16 -.16 -.14 -.38 .06 -.48C.02 -.34 .12 -.24 .16 -.08Z', cGrad(g, 0, -.45, .1, 0, '#d8fff0', '#7adcc8'), line, .032); cPath(g, 'M.0 .20L-.12 .47L.0 .42L.06 .47L.14 .18Z', '#0f8a50', line, .032);
    const b = 'M-.20 -.13C-.22 -.25 -.10 -.32 .0 -.28C.10 -.24 .10 -.14 .15 -.06C.22 .06 .20 .22 .06 .27C-.08 .24 -.16 .10 -.14 .0C-.14 -.05 -.19 -.07 -.20 -.13Z'; cPath(g, b, cGrad(g, -.2, -.3, .2, .25, '#8affa0', '#1cc06a', '#0a7a4a'), line, .036); inClip(g, b, () => { cPath(g, 'M-.26 -.13C-.14 -.12 -.08 -.08 -.06 .0L-.18 .02Z', '#ee2a6a'); cPath(g, 'M-.2 .0L-.07 .0C-.04 .10 .0 .18 .07 .28H-.2Z', '#f0fff0'); }); cPath(g, b, null, line, .036);
    cTube(g, 'M-.19 -.17L-.46 -.10', line, .022, '#ffb84a', .044); eye(g, -.085, -.19);
    cPath(g, 'M.03 -.04C.10 -.24 .30 -.34 .46 -.28C.42 -.20 .40 -.18 .34 -.16C.36 -.10 .30 -.06 .26 -.05C.26 .01 .10 .06 .05 .02Z', cGrad(g, .05, 0, .45, -.3, '#28c878', '#a8ffd8'), line, .034); cPath(g, 'M.14 -.05L.34 -.16M.17 -.12L.38 -.24', null, line, .02);
  }, .0, .0);
  P[2] = inCell(g => {                      // goldfinch, facing right, singing
    const line = '#5a3a00'; cPath(g, 'M-.16 .10L-.47 .22L-.43 .30L-.36 .30L-.08 .24Z', '#2a2230', '#140c1c', .032);
    const b = 'M.14 -.33C.28 -.31 .35 -.20 .33 -.08C.36 .10 .26 .30 .04 .32C-.14 .32 -.26 .22 -.28 .10C-.16 .04 -.10 -.06 -.06 -.17C-.02 -.28 .05 -.34 .14 -.33Z'; cPath(g, b, cBall(g, .05, 0, .38, '#fff48a', '#ffd21c', '#e8a004'), line, .036); inClip(g, b, () => cPath(g, 'M.0 -.40H.36L.30 -.20C.20 -.26 .10 -.26 .02 -.22Z', '#2a2230'));  cPath(g, b, null, line, .036);
    cPath(g, 'M.31 -.21L.46 -.25L.36 -.16L.45 -.08L.32 -.10Z', '#ff8c1c', line, .028); eye(g, .22, -.17);
    cPath(g, 'M-.05 -.03C.06 -.02 .11 .06 .08 .15C-.02 .20 -.22 .20 -.38 .15C-.24 .12 -.14 .06 -.05 -.03Z', '#2a2230', '#140c1c', .032); cPath(g, 'M-.18 .13L.02 .055M-.06 .155L.05 .11', null, '#ffffff', .028);
    cPath(g, 'M.03 .32V.42M.12 .30V.41', null, line, .034); cTube(g, 'M-.22 .43H.34', '#0e4414', .040, '#4cb840');
  }, .0, .02);
  P[3] = inCell(g => {                      // birdhouse on a post
    const line = '#30085a'; cPath(g, 'M-.045 .30H.045V.48H-.045Z', '#c8854a', '#3a1a08', .034); cPath(g, 'M-.25 -.14V.28Q-.25 .32 -.21 .32H.21Q.25 .32 .25 .28V-.14L0 -.38Z', cGrad(g, -.25, 0, .25, 0, '#dcb0ff', '#a04cf0', '#6c1cc0'), line, .036); cPath(g, 'M-.16 .30V-.06M.16 .30V-.06', null, 'rgba(48,8,90,.32)', .018);
    cPath(g, 'M0 -.47L-.40 -.09L-.33 -.02L0 -.33L.33 -.02L.40 -.09Z', cGrad(g, 0, -.45, 0, 0, '#ffe48a', '#ffb01c'), '#5a3000', .034); cDot(g, 0, -.03, .098, '#1c0634', line, .032); cPath(g, 'M0 .13V.17', null, line, .11); cPath(g, 'M0 .14V.165', null, '#ffc42c', .055); cPath(g, 'M-.115 .25H.115', null, 'rgba(255,255,255,.55)', .026);
  }, 0, .0);
  P[4] = inCell(g => {                      // a nest, three eggs
    const line = '#3a1c04'; for (const [x, y, a] of [[-.17, -.09, -.22], [.17, -.09, .22], [.0, -.13, .0]]) { cOval(g, x, y, .125, .165, a, cBall(g, x, y, .17, '#e0fbff', '#7ad4ec', '#3a9cc4'), '#0c4460', .034); cDot(g, x + .03, y - .05, .014, '#2a7090'); cDot(g, x - .04, y - .01, .012, '#2a7090'); }
    cPath(g, 'M-.42 -.03L-.48 -.13M.42 -.02L.49 -.09M.33 .22L.44 .32M-.30 .24L-.40 .33', null, line, .036); const b = 'M-.45 -.03C-.24 .06 .24 .06 .45 -.03C.44 .18 .28 .36 0 .36S-.44 .18 -.45 -.03Z'; cPath(g, b, cGrad(g, 0, -.05, 0, .36, '#d89a5a', '#a0622c', '#6a3a12'), line, .036);
    inClip(g, b, () => { cPath(g, 'M-.42 .08C-.14 .20 .20 .16 .44 .06M-.38 .16C-.10 .22 .10 .30 .40 .14M-.30 .28C-.06 .22 .16 .22 .34 .26M-.20 .36C-.24 .22 -.32 .10 -.40 .02M.10 .36C.16 .22 .24 .10 .30 .0M-.10 .06C-.04 .16 .04 .28 .0 .36', null, line, .018); cPath(g, 'M-.36 .04C-.12 .12 .16 .11 .36 .03M-.26 .18C-.08 .27 .14 .22 .30 .17', null, '#ffd08a', .024); }); cPath(g, b, null, line, .036);
  }, 0, .03);
  P[5] = inCell(g => {                      // blue jay, sitting up on a twig, facing right
    const line = '#0a2058', tail = 'M-.13 .10L-.43 .34L-.34 .46L-.02 .27Z', b = 'M.10 -.34C.24 -.35 .33 -.26 .31 -.15C.30 -.08 .27 -.05 .28 .02C.31 .20 .20 .34 .02 .34C-.14 .33 -.21 .20 -.19 .06C-.18 -.04 -.10 -.10 -.06 -.18C-.12 -.24 -.18 -.34 -.19 -.47C-.10 -.42 0 -.37 .10 -.34Z';
    cPath(g, tail, '#2f86f0', line, .036); inClip(g, tail, () => { cPath(g, 'M-.40 .28L-.27 .44M-.31 .21L-.18 .38M-.22 .14L-.09 .32', null, line, .024); cPath(g, 'M-.45 .34L-.34 .48', null, '#ffffff', .050); }); cPath(g, tail, null, line, .036);
    cPath(g, b, cGrad(g, -.2, -.45, .25, .3, '#a8dcff', '#3f92f4', '#1a50c0'), line, .036);
    inClip(g, b, () => { cPath(g, 'M.36 -.25C.22 -.27 .12 -.23 .10 -.13C.08 -.02 .02 .10 .0 .40H.4Z', '#f4f8ff'); cPath(g, 'M-.02 -.20C.02 -.06 .14 .01 .31 -.05', null, line, .036); cPath(g, 'M.17 -.27C.12 -.25 .06 -.24 .02 -.20', null, line, .020); }); cPath(g, b, null, line, .036);
    cPath(g, 'M.285 -.265L.48 -.195L.30 -.13Q.24 -.20 .285 -.265Z', '#3a4254', '#10141e', .030); eye(g, .20, -.215);
    const w = 'M.08 .0C.13 .10 .08 .22 -.04 .27C-.12 .30 -.22 .30 -.31 .29C-.26 .20 -.21 .08 -.13 .02C-.07 -.04 .03 -.06 .08 .0Z'; cPath(g, w, cGrad(g, .05, -.05, -.25, .3, '#5aaaff', '#1a50c0'), line, .034); inClip(g, w, () => { cPath(g, 'M-.13 .0C-.10 .06 -.02 .12 .10 .12', null, '#ffffff', .042); cPath(g, 'M-.21 .08C-.15 .15 -.08 .19 .04 .20M-.26 .17C-.21 .21 -.16 .25 -.08 .27', null, line, .024); }); cPath(g, w, null, line, .034);
    cPath(g, 'M-.10 -.36C-.05 -.33 .0 -.31 .05 -.295', null, '#ffffff', .028); cTube(g, 'M-.16 .43C.02 .39 .22 .42 .42 .37', '#2c1804', .040, '#9c6430'); cPath(g, 'M.03 .33V.41M.13 .32V.40', null, '#2c1804', .034);
  }, .0, .02);
}

/* ---------- Tackle Box ---------- */
{
  const P = SET2P('tackle');
  P[0] = inCell(g => {                      // bobber
    g.rotate(.30); const line = '#5a0612'; cPath(g, 'M0 -.31V-.46M0 .36V.46', null, line, .075); cPath(g, 'M0 -.31V-.455M0 .36V.45', null, '#ffd23a', .036); cDot(g, 0, .03, .345, '#ffffff', line, .038); inClip(g, 'M-.345 .03a.345 .345 0 1 0 .69 0a.345 .345 0 1 0 -.69 0Z', () => { cPath(g, 'M-.4 -.4H.4V.02Q0 .11 -.4 .02Z', cBall(g, 0, .0, .38, '#ff8a80', '#ee2838', '#b00c24')); cPath(g, 'M-.4 .03Q0 .12 .4 .03', null, line, .038); softOval(g, .10, .26, .26, .08, -.4, 'rgba(90,110,150,.28)'); });
    cDot(g, 0, .03, .345, null, line, .038); cPath(g, 'M-.26 -.04C-.25 -.13 -.19 -.21 -.11 -.24', null, '#ffffff', .046);
  });
  P[1] = inCell(g => {                      // spinner
    g.rotate(.5); const line = '#26303e'; cTube(g, 'M0 -.44V.16', line, .024, '#dce6f0', .044); cDot(g, 0, -.46, .040, null, line, .058); cDot(g, 0, -.46, .040, null, '#dce6f0', .022);
    cPath(g, 'M-.09 -.40C.16 -.38 .32 -.14 .27 .04C.21 .15 .02 .12 -.07 -.02C-.17 -.17 -.18 -.33 -.09 -.40Z', cGrad(g, -.15, -.35, .27, .1, '#ffffff', '#c4d0de', '#76869a'), line, .038); cPath(g, 'M-.05 -.29C.07 -.24 .13 -.14 .14 -.04', null, '#ffffff', .042); cDot(g, .19, -.03, .030, '#ee2838', line, .02);
    for (const [y, c] of [[.14, '#ee2838'], [.225, '#ffd23a']]) cDot(g, 0, y, .056, c, line, .028); const h = 'M0 .27V.35C0 .49 -.22 .49 -.22 .33L-.155 .38M0 .35C0 .49 .22 .49 .22 .33L.155 .38'; cPath(g, h, null, line, .082); cPath(g, h, null, '#dce6f0', .036);
  }, .01, .0);
  P[2] = inCell(g => {                      // a tied fly
    g.scale(1.12, 1.12); const line = '#083a1c'; cPath(g, 'M-.30 -.02H.24C.44 -.02 .44 .30 .24 .30C.14 .30 .10 .24 .10 .17L.17 .20', null, '#26303e', .056); cPath(g, 'M-.28 -.02H.24C.42 -.02 .42 .28 .24 .28C.16 .28 .12 .24 .115 .19', null, '#dce6f0', .022); cDot(g, -.345, -.03, .040, null, '#26303e', .034);
    cPath(g, 'M-.10 -.08C.02 -.36 .22 -.46 .42 -.40C.36 -.24 .22 -.10 .06 -.04Z', cGrad(g, -.1, 0, .4, -.4, '#0f8a44', '#3cd870', '#c8ff9a'), line, .034); cPath(g, 'M-.04 -.08C.10 -.20 .22 -.30 .36 -.36M.10 -.18L.12 -.28M.20 -.25L.24 -.35M.14 -.14L.24 -.17', null, line, .018);
    const b = 'M-.24 -.08H.17Q.24 -.02 .17 .04H-.24Q-.30 -.02 -.24 -.08Z'; cPath(g, b, '#28b45c', line, .034); inClip(g, b, () => cPath(g, 'M-.06 -.10L-.10 .06M.03 -.10L-.01 .06M.12 -.10L.08 .06', null, '#ffd23a', .030)); cPath(g, 'M-.18 -.02L-.32 -.26M-.18 -.02L-.22 -.30M-.18 -.02L-.12 -.28M-.18 -.02L-.32 .24M-.18 -.02L-.22 .30M-.18 -.02L-.10 .27', null, line, .058); cPath(g, 'M-.18 -.02L-.32 -.26M-.18 -.02L-.22 -.30M-.18 -.02L-.12 -.28M-.18 -.02L-.32 .24M-.18 -.02L-.22 .30M-.18 -.02L-.10 .27', null, '#ff9a3c', .026); cDot(g, -.27, -.02, .058, '#ee2838', line, .028);
  }, -.015, .035);
  P[3] = inCell(g => {                      // reel, crank out to the side
    const line = '#0a2058'; cPath(g, 'M-.24 -.47H.16Q.20 -.47 .20 -.43T.16 -.385H.02V-.26H-.10V-.385H-.24Q-.28 -.385 -.28 -.43T-.24 -.47Z', '#c4d0de', line, .034); cDot(g, -.04, .05, .345, cBall(g, -.04, .05, .36, '#9accff', '#3a80ee', '#1a48b0'), line, .038); cDot(g, -.04, .05, .225, '#f4f0e0', line, .03); for (const r of [.18, .14, .10]) cDot(g, -.04, .05, r, null, 'rgba(120,110,80,.55)', .016);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + .3; cDot(g, -.04 + Math.cos(a) * .286, .05 + Math.sin(a) * .286, .026, '#0a2058'); } cTube(g, 'M-.04 .05L.28 .24', line, .064, '#e4ecf6'); cDot(g, -.04, .05, .062, '#ffd23a', line, .028); cDot(g, .31, .26, .086, cBall(g, .31, .26, .09, '#ff9a90', '#ee2838', '#a80c22'), line, .034); cPath(g, 'M-.33 .0C-.31 -.10 -.25 -.18 -.17 -.22', null, '#ffffff', .032);
  }, .0, .02);
  P[4] = inCell(g => {                      // worm on a hook: the hook is steel, the worm goes over it
    const line = '#6a1030', H = 'M.12 -.38V.14C.12 .40 -.24 .40 -.24 .14V.04L-.14 .13'; cPath(g, H, null, '#1e2836', .105); cPath(g, H, null, '#b4c2d2', .058); cPath(g, 'M.105 -.34V.12', null, '#ffffff', .018); cDot(g, .12, -.42, .052, null, '#1e2836', .070); cDot(g, .12, -.42, .052, null, '#b4c2d2', .034);
    const w = 'M.40 -.30C.30 -.40 .22 -.28 .24 -.18C.27 -.06 -.06 -.18 -.03 -.02C.0 .10 .32 -.04 .33 .12C.34 .30 .02 .22 .0 .36C-.01 .45 .12 .46 .20 .42'; cPath(g, w, null, line, .160); cPath(g, w, null, '#ff7aa4', .096); g.save(); g.setLineDash([.008, .062]); g.lineCap = 'butt'; cPath(g, w, null, 'rgba(150,20,70,.55)', .092); g.restore(); g.save(); g.translate(-.014, -.018); cPath(g, w, null, 'rgba(255,214,226,.85)', .022); g.restore();
  }, -.03, .0);
  P[5] = inCell(g => {                      // landing net
    const line = '#5a3a00', bag = 'M-.40 -.16C-.40 .10 -.32 .40 -.08 .43C.12 .45 .18 .10 .16 -.16Z'; g.scale(.96, .96); g.rotate(.10); cPath(g, bag, 'rgba(255,255,255,.42)', '#6a7a70', .034);
    inClip(g, bag, () => { let p = ''; for (let i = -7; i < 9; i++) p += `M${i * .09 - .45} -.2L${i * .09 + .05} .5M${i * .09 + .15} -.2L${i * .09 - .35} .5`; cPath(g, p, null, '#ffffff', .024); }); cPath(g, bag, null, '#4a5a50', .030);
    cTube(g, 'M.15 -.20L.45 -.41', '#3a1a08', .075, '#c8854a', .062); cPath(g, 'M.34 -.36L.38 -.31', null, '#3a1a08', .022); cOval(g, -.12, -.17, .29, .115, 0, null, line, .108); cOval(g, -.12, -.17, .29, .115, 0, null, '#ffd21c', .056); cPath(g, 'M-.37 -.20C-.32 -.26 -.22 -.285 -.12 -.285', null, '#fff8c8', .020);
  }, .0, .0);
}

/* ---------- Stained Glass: cut pieces in a lead frame ---------- */
{
  const P = SET2P('glass'), LEAD = '#14121c';
  // lead under every piece, then the pieces set into it, then a shine or two: nothing has a frame round it
  const cut = (g, parts, shine) => { for (const [d] of parts) cPath(g, d, LEAD, LEAD, .10); for (const [d, ...c] of parts) cPath(g, d, c.length > 1 ? cGrad(g, -.35, -.4, .3, .35, ...c) : c[0], LEAD, .040); for (const [x, y, r, a] of shine) softOval(g, x, y, r, r * .32, a, 'rgba(255,255,255,.62)'); };
  P[0] = inCell(g => cut(g, [      // rose, on its stem
    ['M-.02 .16H.05C.06 .28 .05 .38 .02 .48H-.05C-.02 .38 -.02 .28 -.02 .16Z', '#1e9a48'], ['M.03 .38C.08 .22 .22 .16 .38 .19C.34 .33 .20 .42 .03 .38Z', '#8af09a', '#1e9a48'], ['M-.02 .33C-.08 .19 -.22 .14 -.36 .18C-.32 .31 -.19 .38 -.02 .33Z', '#8af09a', '#1e9a48'],
    ['M-.10 -.42C-.28 -.44 -.40 -.28 -.36 -.12C-.34 .04 -.20 .15 -.02 .17C-.14 .04 -.22 -.10 -.20 -.24C-.19 -.31 -.16 -.37 -.10 -.42Z', '#ff6a6a', '#c80c28'], ['M.10 -.42C.28 -.44 .40 -.28 .36 -.12C.34 .04 .20 .15 .02 .17C.14 .04 .22 -.10 .20 -.24C.19 -.31 .16 -.37 .10 -.42Z', '#ff5a5e', '#b00a22'],
    ['M-.20 -.20C-.10 -.13 .10 -.13 .20 -.20C.21 -.06 .12 .07 0 .17C-.12 .07 -.21 -.06 -.20 -.20Z', '#ff4a50', '#d01028'], ['M-.10 -.42C-.04 -.48 .04 -.48 .10 -.42C.16 -.37 .19 -.29 .20 -.20C.10 -.13 -.10 -.13 -.20 -.20C-.19 -.29 -.16 -.37 -.10 -.42Z', '#ffb4ac', '#ff5a60'], ['M-.10 -.42C-.04 -.48 .04 -.48 .10 -.42C.10 -.33 .02 -.26 -.20 -.20C-.19 -.29 -.16 -.37 -.10 -.42Z', '#ffd8d0', '#ff8a84']],
    [[-.28, -.24, .06, -1.1], [-.03, -.415, .05, 0], [.27, .23, .05, -.4]]));
  P[1] = inCell(g => { g.scale(.95, .95); g.rotate(.42); const w = k => [[`M${k * .04} -.16C${k * .20} -.38 ${k * .46} -.36 ${k * .48} -.24C${k * .46} -.10 ${k * .22} -.08 ${k * .04} -.10Z`, '#a8fff0', '#12c0b8'], [`M${k * .24} -.30L${k * .26} -.10C${k * .22} -.08 ${k * .10} -.08 ${k * .04} -.10V-.16C${k * .10} -.24 ${k * .16} -.28 ${k * .24} -.30Z`, '#4ae8dc', '#0a9ca0'], [`M${k * .04} -.05C${k * .22} -.06 ${k * .42} .02 ${k * .40} .13C${k * .36} .22 ${k * .14} .12 ${k * .04} .02Z`, '#c8a8ff', '#7a4ae0']];      // dragonfly
    const p = [...w(-1), ...w(1), ['M-.05 -.18H.05L.06 .02L.03 .18H-.03L-.06 .02Z', '#8aff9a', '#1cb058'], ['M-.032 .18H.032V.29H-.032Z', '#ffd23a'], ['M-.032 .29H.032L.02 .46H-.02Z', '#1cb058'], ['M-.07 -.22a.07 .065 0 1 0 .14 0a.07 .065 0 1 0 -.14 0Z', '#ff5a50', '#d8142e']]; for (const [d] of p) cPath(g, d, null, LEAD, .10); for (const [d, ...c] of p) cPath(g, d, c.length > 1 ? cGrad(g, -.4, -.4, .4, .3, ...c) : c[0], LEAD, .040); for (const k of [-1, 1]) softOval(g, k * .33, -.27, .07, .022, k * .1, 'rgba(255,255,255,.6)'); });
  P[2] = inCell(g => { g.scale(.92, .92); const ray = []; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, b = Math.PI / 12, q = i % 2 ? .42 : .52, f = (t, r) => `${(Math.cos(t) * r).toFixed(3)} ${(Math.sin(t) * r).toFixed(3)}`; ray.push([`M${f(a - b, .20)}L${f(a - b * .92, .33)}L${f(a, q)}L${f(a + b * .92, .33)}L${f(a + b, .20)}Z`, ...(i % 2 ? ['#ff9a2c', '#f06a08'] : ['#fff08a', '#ffc010'])]); }      // the sun, leaded in rays
    for (const [d] of ray) cPath(g, d, null, LEAD, .085); for (const [d, ...c] of ray) cPath(g, d, cGrad(g, -.35, -.4, .3, .4, ...c), LEAD, .034); cDot(g, 0, 0, .195, cBall(g, 0, 0, .21, '#fffbd0', '#ffd62c', '#ffaa08'), LEAD, .052); softOval(g, -.08, -.10, .08, .026, -.5, 'rgba(255,255,255,.8)'); });
  P[3] = inCell(g => cut(g, [      // bluebird, facing left
    ['M.13 .13L.47 .30L.40 .40L.30 .39L.05 .27Z', '#3a80f0', '#1438a0'], ['M-.34 -.29L-.53 -.17L-.33 -.10Z', '#ffc42c', '#ff8c0c'],
    ['M-.37 -.12C-.28 -.06 -.18 -.06 -.10 -.10C-.12 .04 -.04 .20 .10 .28C-.10 .36 -.32 .24 -.36 .06C-.37 .0 -.38 -.06 -.37 -.12Z', '#ffc07a', '#f0681c'], ['M-.10 -.10C.06 -.06 .17 .02 .20 .14C.20 .21 .16 .26 .10 .28C-.04 .20 -.12 .04 -.10 -.10Z', '#8ad0ff', '#2a78ec'],
    ['M-.20 -.41C-.05 -.41 .02 -.28 -.02 -.16C-.04 -.12 -.07 -.10 -.10 -.10C-.18 -.06 -.28 -.06 -.37 -.12C-.40 -.28 -.33 -.41 -.20 -.41Z', '#6ab8ff', '#1c5cd8'],
    ['M-.03 -.06C.02 -.24 .16 -.38 .34 -.45C.34 -.34 .32 -.26 .27 -.18L.02 .0Z', '#a8dcff', '#3a8cf4'], ['M.27 -.18C.33 -.22 .39 -.24 .45 -.24C.43 -.13 .37 -.04 .29 .02L.08 .07L.02 .0Z', '#5aa8ff', '#1c5cd8'], ['M.29 .02C.34 .0 .38 .0 .42 .02C.36 .11 .27 .16 .17 .16L.08 .07Z', '#3a80f0', '#1438a0']],
    [[-.24, -.33, .055, -.3], [.20, -.30, .07, -.9], [-.30, .02, .04, -1.4]]), .03, .04); { const f = P[3]; P[3] = (g, s) => { f(g, s); g.save(); g.scale(s, s); cDot(g, -.19, -.215, .034, LEAD); cDot(g, -.20, -.227, .011, '#ffffff'); g.restore(); }; }
  P[4] = inCell(g => { g.rotate(-.10); const p = [['M-.03 .10L.04 .10L.06 .48H-.01Z', '#1e9a48'], ['M.04 .42C.10 .20 .22 .10 .36 .10C.36 .26 .22 .40 .04 .42Z', '#8af09a', '#1e9a48'], ['M0 .16C-.10 .06 -.28 .02 -.44 -.10C-.30 -.18 -.10 -.12 0 .16Z', '#ffffff', '#dfe6fa'], ['M0 .16C.10 .06 .28 .02 .44 -.10C.30 -.18 .10 -.12 0 .16Z', '#ffffff', '#cdd8f4'], ['M0 .16C-.12 -.02 -.28 -.18 -.26 -.38C-.12 -.32 .0 -.16 0 .16Z', '#ffffff', '#e8eefc'], ['M0 .16C.12 -.02 .28 -.18 .26 -.38C.12 -.32 .0 -.16 0 .16Z', '#fdfdff', '#c4d0f0'], ['M0 .16C-.12 -.06 -.11 -.30 0 -.46C.11 -.30 .12 -.06 0 .16Z', '#ffffff', '#e4ebfb']];      // lily
    for (const [d] of p) cPath(g, d, null, LEAD, .10); for (const [d, ...c] of p) cPath(g, d, c.length > 1 ? cGrad(g, -.2, -.4, .2, .2, ...c) : c[0], LEAD, .042); cPath(g, 'M0 .06V-.12M-.02 .06L-.07 -.05M.02 .06L.07 -.05', null, '#ffb01c', .026); for (const [x, y] of [[0, -.13], [-.08, -.06], [.08, -.06]]) cDot(g, x, y, .026, '#ff8c0c'); });
  P[5] = inCell(g => { const l = [['M-.02 -.16C-.24 -.10 -.40 -.18 -.42 -.34C-.28 -.44 -.08 -.38 -.02 -.16Z', '#9af08a', '#1e9a48'], ['M.02 -.16C.20 -.08 .38 -.14 .42 -.30C.28 -.42 .10 -.36 .02 -.16Z', '#6adc7a', '#148a3c']], G = [[-.24, .0], [-.08, -.04], [.08, -.04], [.24, .0], [-.16, .14], [0, .11], [.16, .14], [-.08, .27], [.08, .27], [0, .40]];      // grapes
    for (const [x, y] of G) cDot(g, x, y, .085, LEAD, LEAD, .10); for (const [d] of l) cPath(g, d, LEAD, LEAD, .10); cPath(g, 'M0 -.18L.03 -.46', null, LEAD, .11); cPath(g, 'M0 -.18L.03 -.45', null, '#c88a4a', .045); G.forEach(([x, y], i) => { cDot(g, x, y, .088, cBall(g, x, y, .09, ...(i % 3 === 1 ? ['#ff9ae8', '#c83cc0', '#8a1490'] : ['#d8a0ff', '#8a34e0', '#5410a4'])), LEAD, .040); softOval(g, x - .025, y - .035, .028, .014, -.5, 'rgba(255,255,255,.8)'); }); for (const [d, ...c] of l) cPath(g, d, cGrad(g, -.4, -.4, .4, 0, ...c), LEAD, .044); cPath(g, 'M-.08 -.20L-.32 -.31M.08 -.20L.32 -.28', null, LEAD, .026); }, 0, .02);
}

/* ---------- Mardi Gras ---------- */
{
  const P = SET2P('mardi');
  P[0] = inCell(g => {                      // feather mask
    const line = '#2c0854'; for (const [x, a, l, c, d] of [[-.26, -.62, .44, '#ffd23a', '#e89408'], [.26, .62, .44, '#ffd23a', '#e89408'], [-.14, -.30, .46, '#5ae07a', '#129a48'], [.14, .30, .46, '#5ae07a', '#129a48'], [0, 0, .50, '#d89aff', '#8a30dc']]) putAt(g, x, -.04, a, 1, () => { cPath(g, `M0 0C-.11 -.12 -.12 ${-l + .08} 0 ${-l}C.12 ${-l + .08} .11 -.12 0 0Z`, cGrad(g, 0, -l, 0, 0, c, d), line, .034); cPath(g, `M0 -.05V${-l + .10}`, null, 'rgba(44,8,84,.5)', .018); });
    const b = 'M0 -.05C.14 -.17 .38 -.16 .47 -.07C.45 .16 .34 .30 .19 .29C.09 .28 .05 .20 0 .20S-.09 .28 -.19 .29C-.34 .30 -.45 .16 -.47 -.07C-.38 -.16 -.14 -.17 0 -.05Z'; cPath(g, b, cGrad(g, 0, -.15, 0, .3, '#c07aff', '#8a30dc', '#5a14a4'), line, .036);
    for (const k of [-1, 1]) { cPath(g, `M${k * .09} .08C${k * .15} -.04 ${k * .29} -.04 ${k * .35} .04C${k * .30} .16 ${k * .16} .18 ${k * .09} .08Z`, '#1c0634', '#ffd23a', .030); } cPath(g, 'M0 .03L.045 .095L0 .16L-.045 .095Z', '#ffd23a', line, .022); cPath(g, 'M-.41 -.04C-.36 -.10 -.28 -.115 -.20 -.105', null, '#ffffff', .028);
  }, 0, .10);
  P[1] = inCell(g => {                      // a string of beads
    const line = '#063c1c', N = 19; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2 - Math.PI / 2, x = Math.sin(a + Math.PI / 2) * .345 * (1 + .05 * Math.sin(3 * a)), y = -.02 - Math.cos(a + Math.PI / 2) * .37 - .02, big = i % 4 === 0, r = big ? .082 : .064; cDot(g, x, y, r, i % 2 || big ? cBall(g, x, y, r * 1.05, '#c8ffd0', '#28c45c', '#0a7a34') : cBall(g, x, y, r * 1.05, '#fff2a8', '#ffc42c', '#d88404'), line, .030); cDot(g, x - r * .3, y - r * .35, r * .22, '#ffffff'); }
    cDot(g, 0, .36, .115, cBall(g, 0, .36, .12, '#fff2a8', '#ffc42c', '#d88404'), line, .034); cPath(g, 'M0 .29L.022 .335L.07 .34L.035 .372L.045 .42L0 .396L-.045 .42L-.035 .372L-.07 .34L-.022 .335Z', '#8a30dc');
  }, 0, .0);
  P[2] = inCell(g => {                      // king cake: a ring, iced in the three colours
    const line = '#6a2c04'; cOval(g, 0, .10, .46, .30, 0, cGrad(g, 0, -.2, 0, .42, '#ffd08a', '#d88a34', '#9a5210'), line, .038); const top = 'M-.43 .02C-.43 -.18 -.22 -.25 0 -.25S.43 -.18 .43 .02C.43 .10 .37 .10 .34 .17C.31 .23 .25 .15 .20 .20C.14 .28 .08 .19 0 .21C-.07 .29 -.14 .19 -.20 .22C-.27 .26 -.30 .15 -.35 .14C-.41 .12 -.43 .08 -.43 .02Z'; cPath(g, top, '#ffffff', line, .034);
    inClip(g, top, () => { for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, b = a + Math.PI * 2 / 9, e = (t, r) => `${(Math.cos(t) * .5 * r).toFixed(3)} ${(-.03 + Math.sin(t) * .32 * r).toFixed(3)}`; cPath(g, `M${e(a + .08, .30)}L${e(a + .08, 1.15)}L${e((a + b) / 2, 1.25)}L${e(b - .08, 1.15)}L${e(b - .08, .30)}Z`, ['#a050ec', '#30c060', '#ffcc2c'][i % 3]); } }); cPath(g, top, null, line, .034);
    cOval(g, 0, -.05, .135, .070, 0, '#8a4a14', line, .034); cPath(g, 'M-.10 -.03C-.06 .0 .06 .0 .10 -.03', null, '#ffd08a', .022); cPath(g, 'M-.36 -.06C-.31 -.14 -.22 -.18 -.14 -.195', null, 'rgba(255,255,255,.95)', .028);
  }, 0, -.02);
  P[3] = inCell(g => {                      // trombone, played uphill
    g.rotate(-.62); const line = '#5a3200', c = '#ffc42c'; cTube(g, 'M-.40 .13H.44Q.52 .13 .52 .05T.44 -.03H-.10', line, .044, c, .056); cTube(g, 'M.30 -.03V.13', line, .030, '#fff0a8', .05);
    cTube(g, 'M-.12 -.12V.13', line, .030, '#fff0a8', .05); cTube(g, 'M.10 -.12H-.38Q-.50 -.12 -.50 .0T-.40 .13', line, .044, c, .056); cPath(g, 'M-.02 -.145C.12 -.15 .20 -.22 .28 -.36C.33 -.36 .36 -.30 .36 -.12S.33 .12 .28 .12C.20 -.02 .12 -.09 -.02 -.095Z', cGrad(g, 0, -.35, 0, .12, '#fff2a8', '#ffc42c', '#d08004'), line, .036); cOval(g, .305, -.12, .062, .235, 0, '#b86c04', line, .032); cPath(g, 'M.10 -.155C.16 -.18 .20 -.22 .24 -.28', null, '#ffffff', .024); cPath(g, 'M-.44 .13H-.35', null, line, .10); cPath(g, 'M-.43 .13H-.36', null, '#fff0a8', .055);
  }, .0, .05);
  P[4] = inCell(g => {                      // jester's hat, three horns, three bells
    const line = '#5a0a40'; cPath(g, 'M-.10 .20C-.14 -.12 -.10 -.30 .02 -.42C.12 -.28 .16 -.10 .12 .20Z', cGrad(g, 0, -.4, 0, .2, '#ffe48a', '#ffb81c'), line, .036);
    cPath(g, 'M-.30 .22C-.30 -.04 -.34 -.10 -.46 -.06C-.44 -.26 -.26 -.34 -.12 -.22C-.02 -.12 .0 .04 .0 .22Z', cGrad(g, -.4, -.3, 0, .2, '#ff9ad4', '#f0409c', '#b8106c'), line, .036); cPath(g, 'M.30 .22C.30 -.04 .34 -.10 .46 -.06C.44 -.26 .26 -.34 .12 -.22C.02 -.12 .0 .04 .0 .22Z', cGrad(g, 0, -.3, .4, .2, '#ff9ad4', '#f0409c', '#b8106c'), line, .036);
    for (const [x, y] of [[-.44, .0], [.44, .0], [.02, -.42]]) { cDot(g, x, y, .066, '#ffd23a', line, .03); cPath(g, `M${x - .03} ${y + .018}H${x + .03}`, null, line, .02); } const br = 'M-.35 .19H.35Q.39 .19 .39 .25T.35 .33H-.35Q-.39 .33 -.39 .25T-.35 .19Z'; cPath(g, br, '#7a28d0', line, .034); for (const x of [-.24, -.08, .08, .24]) cPath(g, `M${x} .205L${x + .045} .26L${x} .315L${x - .045} .26Z`, '#5ae07a'); cPath(g, 'M-.28 -.18C-.22 -.21 -.16 -.18 -.12 -.12', null, '#ffffff', .032);
  }, 0, .06);
  P[5] = inCell(g => {                      // street lamp on the corner
    const line = '#0a1c50', c = '#3a78e0'; cPath(g, 'M-.14 .46L-.09 .37H.09L.14 .46Z', c, line, .034); cTube(g, 'M0 .38V.06', line, .050, c, .064); cTube(g, 'M-.17 .10C-.14 .03 -.08 .06 0 .06S.14 .03 .17 .10', line, .024, '#8ab8ff', .046); cPath(g, 'M-.13 .02H.13L.19 -.27H-.19Z', cGrad(g, 0, -.27, 0, .02, '#fffbd0', '#ffe05a', '#ffb01c'), line, .036); cPath(g, 'M0 -.26V.01', null, line, .024); cPath(g, 'M-.25 -.27L-.10 -.41H.10L.25 -.27Z', cGrad(g, 0, -.41, 0, -.27, '#8ab8ff', '#2a5cc4'), line, .036); cDot(g, 0, -.45, .034, '#ffd23a', line, .026); cPath(g, 'M-.115 -.19L-.085 -.06', null, '#ffffff', .032);
    putAt(g, .0, .22, 0, 1, () => { cPath(g, 'M-.05 .03H-.33Q-.36 .03 -.36 .0V-.08Q-.36 -.11 -.33 -.11H-.05Z', '#2a5cc4', line, .032); cPath(g, 'M-.30 -.04H-.11', null, '#ffffff', .032); });
  }, .06, .0);
}

/* ---------- Tiki Night ---------- */
{
  const P = SET2P('tiki');
  P[0] = inCell(g => {                      // tiki mug
    const line = '#361404', b = 'M-.27 -.40H.27C.31 -.20 .31 .20 .26 .44H-.26C-.31 .20 -.31 -.20 -.27 -.40Z'; cPath(g, b, cGrad(g, -.29, 0, .29, 0, '#e0a060', '#a8642c', '#6a3410'), line, .036); inClip(g, b, () => { cPath(g, 'M-.4 -.34H.4M-.4 .39H.4', null, line, .024); cPath(g, 'M-.26 -.25L-.20 -.30L-.13 -.25L-.065 -.30L0 -.25L.065 -.30L.13 -.25L.20 -.30L.26 -.25', null, '#ffc42c', .030); }); cPath(g, b, null, line, .036); cOval(g, 0, -.40, .27, .055, 0, '#ff9a3c', line, .034);
    for (const k of [-1, 1]) { cPath(g, `M${k * .045} -.10C${k * .08} -.21 ${k * .22} -.20 ${k * .24} -.08C${k * .19} .0 ${k * .09} .0 ${k * .045} -.10Z`, '#fff0c8', line, .030); cDot(g, k * .135, -.085, .038, '#1c0a02'); } cPath(g, 'M-.04 -.05C-.10 .10 -.10 .13 0 .13S.10 .10 .04 -.05Z', '#c8804a', line, .028); const m = 'M-.20 .20Q0 .15 .20 .20V.30Q0 .37 -.20 .30Z'; cPath(g, m, '#fff0c8', line, .030); cPath(g, 'M-.10 .19V.32M0 .175V.335M.10 .19V.32M-.19 .255H.19', null, line, .018);
  });
  P[1] = inCell(g => {                      // hibiscus
    const line = '#5e0418'; for (let i = 0; i < 5; i++) putAt(g, 0, .02, i * Math.PI * 2 / 5 + .1, 1, () => { cPath(g, 'M0 0C-.22 -.10 -.26 -.34 -.13 -.42C-.07 -.47 -.03 -.42 0 -.43C.05 -.47 .09 -.46 .14 -.41C.26 -.32 .20 -.10 0 0Z', cGrad(g, 0, -.45, 0, 0, '#ff8a90', '#f02a48', '#a8082c'), line, .034); cPath(g, 'M0 -.10V-.32M-.03 -.12L-.10 -.29M.03 -.12L.10 -.29', null, 'rgba(94,4,24,.45)', .016); }); cDot(g, 0, .02, .07, '#7a0420');
    cTube(g, 'M0 .02C.08 -.04 .16 -.12 .27 -.17', line, .036, '#ffd86a', .046); for (const [x, y] of [[.19, -.19], [.24, -.10], [.29, -.22], [.32, -.14], [.25, -.17]]) cDot(g, x, y, .030, '#ffd21c', line, .016);
  });
  P[2] = inCell(g => {                      // ukulele
    g.rotate(.66); const line = '#5a3400'; cPath(g, 'M-.045 -.34H.045V.0H-.045Z', '#8a4a14', line, .032); cPath(g, 'M-.075 -.50H.075L.055 -.33H-.055Z', '#ffd86a', line, .032); for (const k of [-1, 1]) for (const y of [-.46, -.385]) cDot(g, k * .098, y, .024, '#fff6e0', line, .018);
    const b = 'M0 -.10C.13 -.11 .20 -.03 .165 .06C.15 .11 .17 .13 .21 .18C.30 .32 .18 .47 0 .47S-.30 .32 -.21 .18C-.17 .13 -.15 .11 -.165 .06C-.20 -.03 -.13 -.11 0 -.10Z'; cPath(g, b, cGrad(g, -.22, -.1, .22, .45, '#fff28a', '#ffcc1c', '#e09008'), line, .038); cDot(g, 0, .14, .078, '#4a1c04', line, .026); cPath(g, 'M-.085 .35H.085', null, line, .05); cPath(g, 'M-.022 -.36V.34M.022 -.36V.34', null, '#fffbe8', .012); cPath(g, 'M-.045 -.24H.045M-.045 -.15H.045', null, '#ffd86a', .014); cPath(g, 'M-.18 .32C-.19 .27 -.17 .23 -.14 .20', null, '#ffffff', .034);
  }, -.03, .02);
  P[3] = inCell(g => {                      // surfboard
    g.rotate(.42); const line = '#0a2660', b = 'M0 -.51C.15 -.38 .19 -.14 .18 .08C.17 .28 .12 .42 .05 .49H-.05C-.12 .42 -.17 .28 -.18 .08C-.19 -.14 -.15 -.38 0 -.51Z'; cPath(g, b, cGrad(g, -.18, 0, .18, 0, '#9ad8ff', '#3a94f4', '#1c58cc'), line, .038); inClip(g, b, () => { cPath(g, 'M-.3 -.14L.3 -.26V-.12L-.3 .0Z', '#ffffff'); cPath(g, 'M-.3 .04L.3 -.08V.0L-.3 .12Z', '#ff8c1c'); cPath(g, 'M0 -.5V.5', null, line, .020); }); cPath(g, b, null, line, .038); cPath(g, 'M-.105 -.24C-.10 -.31 -.08 -.37 -.045 -.41', null, '#ffffff', .032);
    putAt(g, .0, .25, .4, .36, () => { for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4; cDot(g, Math.cos(a) * .17, Math.sin(a) * .17, .13, '#ffffff'); } cDot(g, 0, 0, .09, '#ffc42c'); });
  });
  P[4] = inCell(g => {                      // lei
    const line = '#7a0c4c', N = 11; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2 + .15, x = Math.cos(a) * .315, y = Math.sin(a) * .325, c = i % 3 === 2 ? ['#ffffff', '#ffe0ee', '#ffc42c'] : i % 3 ? ['#ff9ad0', '#f04a9c', '#ffe05a'] : ['#ffb8e0', '#ff72b8', '#ffe05a']; putAt(g, x, y, a, 1, () => { let p = ''; for (let k = 0; k < 5; k++) { const t = k * Math.PI * .4, u = (r, d) => `${(Math.cos(t + d) * r).toFixed(3)} ${(Math.sin(t + d) * r).toFixed(3)}`; p += (k ? 'L' : 'M') + u(.05, -.62) + `C${u(.17, -.62)} ${u(.18, .62)} ${u(.05, .62)}`; } cPath(g, p + 'Z', cGrad(g, -.1, -.1, .1, .1, c[0], c[1]), line, .028); cDot(g, 0, 0, .034, c[2]); }); }
  });
  P[5] = inCell(g => {                      // a drink in a green coconut
    const line = '#123c08'; cTube(g, 'M.10 -.06L.20 -.40L.34 -.44', '#8a1030', .044, '#ff5a6a', .046); putAt(g, -.17, -.24, -.30, 1, () => { cPath(g, 'M0 .24V-.06', null, '#5a3000', .034); cPath(g, 'M-.22 -.02C-.16 -.17 .16 -.17 .22 -.02L.11 -.045L0 -.01L-.11 -.045Z', '#ffd21c', '#7a4a00', .030); cPath(g, 'M-.11 -.045L0 -.13L0 -.01ZM.11 -.045L0 -.13L.12 -.115Z', '#ff6a3c'); });
    const b = 'M-.36 -.06C-.38 .22 -.24 .42 0 .42S.38 .22 .36 -.06Z'; cPath(g, b, cGrad(g, -.36, -.05, .36, .4, '#b8f07a', '#5abe34', '#26801c'), line, .038); cOval(g, 0, -.06, .36, .095, 0, '#fffdf0', line, .034); cOval(g, .02, -.055, .265, .058, 0, '#c8f0f0', 'rgba(18,60,8,.45)', .018); cTube(g, 'M.09 -.06L.13 -.20', '#8a1030', .044, '#ff5a6a', .046); cPath(g, 'M-.17 -.05L-.19 -.12', null, '#5a3000', .034); cPath(g, 'M-.28 .10C-.27 .19 -.23 .26 -.17 .31', null, '#ffffff', .040);
  }, .0, .02);
}

/* ---------- Baking Day ---------- */
{
  const P = SET2P('kitch');
  P[0] = inCell(g => {                      // whisk, the green silicone kind
    g.rotate(.62); const line = '#0a3a20', w = ['M-.03 .06C-.32 -.14 -.28 -.47 0 -.47S.32 -.14 .03 .06', 'M-.02 .06C-.15 -.14 -.13 -.45 0 -.46S.15 -.14 .02 .06', 'M0 .06V-.46']; for (const d of w) cPath(g, d, null, line, .086); for (const d of w) cPath(g, d, null, '#3cc86a', .044); cPath(g, 'M-.18 -.18C-.21 -.30 -.15 -.40 -.08 -.43', null, '#d8ffe0', .018);
    cPath(g, 'M-.055 .04H.055L.062 .44Q.06 .50 0 .50T-.062 .44Z', cGrad(g, -.06, 0, .06, 0, '#ffffff', '#c4d0de', '#8290a4'), line, .036); cPath(g, 'M-.055 .10H.055M-.055 .15H.055', null, line, .022); cDot(g, 0, .435, .020, line);
  }, .0, .0);
  P[1] = inCell(g => {                      // rolling pin
    g.rotate(-.72); const line = '#4a2808'; for (const k of [-1, 1]) { cPath(g, `M${k * .28} -.045H${k * .36}C${k * .40} -.08 ${k * .52} -.07 ${k * .52} 0S${k * .40} .08 ${k * .36} .045H${k * .28}Z`, cGrad(g, 0, -.07, 0, .07, '#ff9a80', '#e8483c', '#a81c20'), line, .034); }
    cPath(g, 'M-.27 -.145H.27Q.32 -.145 .32 -.09V.09Q.32 .145 .27 .145H-.27Q-.32 .145 -.32 .09V-.09Q-.32 -.145 -.27 -.145Z', cGrad(g, 0, -.145, 0, .145, '#ffe8c0', '#e8bc80', '#b07c40'), line, .038); cPath(g, 'M-.22 .03C-.10 .0 .0 .05 .10 .02M-.02 .085H.20M.12 -.03H.24', null, 'rgba(120,70,20,.5)', .018); cPath(g, 'M-.24 -.075H.06', null, '#ffffff', .034);
  });
  P[2] = inCell(g => {                      // cookie cutter, a gingerbread man's worth
    const line = '#5a0612', b = 'M0 -.44C.12 -.44 .19 -.35 .17 -.25Q.16 -.19 .12 -.16C.20 -.13 .28 -.15 .36 -.17C.46 -.18 .48 -.03 .39 .0C.31 .03 .22 .04 .18 .05C.18 .14 .22 .22 .28 .31C.33 .41 .20 .49 .12 .42C.07 .36 .04 .28 0 .23C-.04 .28 -.07 .36 -.12 .42C-.20 .49 -.33 .41 -.28 .31C-.22 .22 -.18 .14 -.18 .05C-.22 .04 -.31 .03 -.39 .0C-.48 -.03 -.46 -.18 -.36 -.17C-.28 -.15 -.20 -.13 -.12 -.16Q-.16 -.19 -.17 -.25C-.19 -.35 -.12 -.44 0 -.44Z';
    g.scale(.93, .93); putAt(g, .045, .05, 0, 1, () => cPath(g, b, null, line, .115)); putAt(g, .045, .05, 0, 1, () => cPath(g, b, null, '#b01428', .058)); putAt(g, .02, .02, 0, 1, () => cPath(g, b, null, '#b01428', .058)); cPath(g, b, null, line, .115); cPath(g, b, null, '#ff4a50', .058); cPath(g, b, null, 'rgba(255,214,206,.9)', .016);
  }, -.01, -.01);
  P[3] = inCell(g => {                      // the white wind-up timer off the back of the stove
    const line = '#2c3644', b = 'M-.27 -.42H.27Q.34 -.42 .36 -.35L.43 .32Q.44 .42 .34 .42H-.34Q-.44 .42 -.43 .32L-.36 -.35Q-.34 -.42 -.27 -.42Z'; cPath(g, b, cGrad(g, -.35, -.4, .35, .4, '#ffffff', '#f6f7fa', '#c6cedb'), line, .038);
    cDot(g, 0, .03, .305, '#ffffff', line, .030); for (let i = 0; i < 12; i++) if (i % 3) { const a = i * Math.PI / 6, q = i % 3 ? .235 : .205; cPath(g, `M${Math.sin(a) * .265} ${.03 - Math.cos(a) * .265}L${Math.sin(a) * q} ${.03 - Math.cos(a) * q}`, null, line, i % 3 ? .020 : .032); }
    cPath(g, 'M0 .03V-.245A.275 .275 0 0 1 .238 .168Z', 'rgba(238,40,56,.30)'); g.save(); g.translate(0, .034); g.scale(.01, .01); g.fillStyle = line; g.font = '800 10.500px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [t, x, y] of [['60', 0, -22.6], ['15', 22, 0], ['30', 0, 22.6], ['45', -22, 0]]) g.fillText(t, x, y); g.restore(); cDot(g, 0, .03, .135, cBall(g, 0, .03, .14, '#ffffff', '#e4e8ef', '#a8b2c2'), line, .028); putAt(g, 0, .03, 2.1, 1, () => cPath(g, 'M-.036 .10V-.13L0 -.20L.036 -.13V.10Z', '#ee2838', '#5a0612', .024));
    cPath(g, 'M-.29 -.32H-.10', null, '#ee2838', .034); cPath(g, 'M-.345 -.10L-.365 .14', null, '#ffffff', .030);
  }, 0, -.01);
  P[4] = inCell(g => {                      // a dark baking sheet, six cookies on it
    g.rotate(-.16); const line = '#14161e', C = '#5a2a06'; cPath(g, 'M-.43 -.33H.43Q.49 -.33 .49 -.27V.27Q.49 .33 .43 .33H-.43Q-.49 .33 -.49 .27V-.27Q-.49 -.33 -.43 -.33Z', cGrad(g, -.4, -.3, .4, .3, '#9aa2b4', '#5c6474', '#3a404e'), line, .038);
    cPath(g, 'M-.39 -.255H.39Q.41 -.255 .41 -.235V.235Q.41 .255 .39 .255H-.39Q-.41 .255 -.41 .235V-.235Q-.41 -.255 -.39 -.255Z', '#2c313c', line, .020); cPath(g, 'M-.45 -.20V-.27Q-.45 -.295 -.42 -.295H-.20', null, '#ffffff', .022);
    for (const y of [-.122, .128]) for (const x of [-.265, 0, .265]) { cDot(g, x, y, .118, cBall(g, x, y, .125, '#ffe0a0', '#f0a83c', '#c06c14'), C, .028); for (const [u, v] of [[-.045, -.03], [.04, -.045], [.05, .04], [-.025, .05]]) cDot(g, x + u, y + v, .021, '#4a1c04'); }
  }, .0, .0);
  P[5] = inCell(g => {                      // oven mitt, quilted, hanging by its loop
    const line = '#0a2660', b = 'M-.30 .22C-.34 .02 -.30 -.22 -.20 -.36C-.10 -.47 .10 -.44 .14 -.30C.17 -.20 .16 -.12 .16 -.04C.22 -.13 .30 -.20 .38 -.14C.45 -.08 .40 .04 .32 .12C.26 .18 .24 .20 .23 .24Z'; g.rotate(.08); cPath(g, 'M.20 .36C.36 .34 .38 .47 .24 .46', null, line, .062); cPath(g, 'M.20 .36C.355 .345 .365 .455 .24 .455', null, '#ffd23a', .026); cPath(g, b, cGrad(g, -.3, -.4, .3, .25, '#8ac4ff', '#3a80ee', '#1c4cb8'), line, .036); inClip(g, b, () => { let p = ''; for (let i = -6; i < 7; i++) p += `M${i * .13 - .5} -.5L${i * .13 + .5} .5M${i * .13 + .5} -.5L${i * .13 - .5} .5`; cPath(g, p, null, 'rgba(220,238,255,.55)', .017); }); cPath(g, b, null, line, .036);
    cPath(g, 'M-.33 .21H.25Q.29 .21 .29 .25V.39Q.29 .43 .25 .43H-.33Q-.37 .43 -.37 .39V.25Q-.37 .21 -.33 .21Z', '#ee3a48', '#5a0612', .034); cPath(g, 'M-.30 .32H.22', null, '#ffffff', .026); cPath(g, 'M-.225 -.16C-.21 -.24 -.18 -.31 -.12 -.345', null, '#ffffff', .038);
  }, .0, .01);
}

/* ---------- Laundry Day ---------- */
{
  const P = SET2P('laund');
  P[0] = inCell(g => {                      // clothespin
    g.rotate(.5); const line = '#4a2808'; for (const k of [1, -1]) { cPath(g, `M${k * .03} -.48C${k * .10} -.50 ${k * .15} -.46 ${k * .16} -.38C${k * .20} -.16 ${k * .19} -.02 ${k * .17} .10L${k * .20} .46H${k * .08}L${k * .03} .08C${k * .02} .0 ${k * .07} -.06 ${k * .05} -.14C${k * .03} -.20 ${k * .02} -.40 ${k * .03} -.48Z`, k < 0 ? cGrad(g, -.2, 0, 0, 0, '#ffecc8', '#e8bc80') : cGrad(g, 0, 0, .2, 0, '#e0b070', '#b07c40'), line, .036); }
    cDot(g, 0, -.02, .088, '#dce6f0', '#2a3442', .034); cDot(g, 0, -.02, .036, '#76869a'); cPath(g, 'M-.18 -.08H-.08M.18 -.08H.08', null, '#2a3442', .05); cPath(g, 'M-.17 -.08H-.09M.17 -.08H.09', null, '#dce6f0', .020); cPath(g, 'M-.12 -.34C-.13 -.26 -.13 -.22 -.13 -.18', null, '#ffffff', .030);
  });
  P[1] = inCell(g => {                      // the odd sock
    const line = '#5a0612', b = 'M-.12 -.40H.18V.04C.18 .20 .08 .28 -.02 .34C-.14 .42 -.30 .46 -.37 .36C-.43 .26 -.36 .18 -.26 .12C-.16 .06 -.12 .0 -.12 -.08Z'; g.rotate(-.06); g.translate(.06, 0); cPath(g, b, '#ee2838', line, .038); inClip(g, b, () => { for (const y of [-.24, -.09]) cPath(g, `M-.2 ${y}H.25V${y + .075}H-.2Z`, '#ffffff'); cPath(g, 'M-.15 .08L.25 .16L.21 .24L-.20 .14Z', '#ffffff'); cPath(g, 'M.25 .0C.10 .02 .04 .14 .10 .30L.3 .3Z', '#2ec4c0', line, .028); cPath(g, 'M-.23 .05L-.09 .42L-.5 .5V.1Z', '#2ec4c0', line, .028); }); cPath(g, b, null, line, .038);
    cPath(g, 'M-.12 -.47H.18V-.31H-.12Z', '#ff6a6a', line, .034); cPath(g, 'M-.05 -.45V-.33M.03 -.45V-.33M.11 -.45V-.33', null, 'rgba(90,6,18,.55)', .020);
  }, .02, .0);
  P[2] = inCell(g => {                      // washing machine
    const line = '#2a3a50'; cPath(g, 'M-.33 .40V.46M.33 .40V.46', null, line, .07); cPath(g, 'M-.36 -.45H.36Q.41 -.45 .41 -.40V.38Q.41 .43 .36 .43H-.36Q-.41 .43 -.41 .38V-.40Q-.41 -.45 -.36 -.45Z', cGrad(g, -.4, -.4, .4, .4, '#ffffff', '#f4f7fc', '#c8d2e2'), line, .036); cPath(g, 'M-.40 -.26H.40', null, line, .028); cDot(g, .27, -.355, .048, '#c0ccdc', line, .026); cPath(g, 'M.27 -.355V-.39', null, line, .018); cPath(g, 'M-.32 -.355H-.13', null, '#8a9ab0', .058); cDot(g, .12, -.355, .024, '#ee2838');
    cDot(g, 0, .085, .265, '#c4d0e0', line, .036); const r = 'M-.20 .085a.20 .20 0 1 0 .40 0a.20 .20 0 1 0 -.40 0Z'; cPath(g, r, '#d8f0ff', line, .030); inClip(g, r, () => { cPath(g, 'M-.3 .10C-.14 .02 -.08 .16 .04 .09S.18 .05 .3 .11V.4H-.3Z', '#4aa4f4'); for (const [x, y, q] of [[-.09, .02, .042], [.02, .05, .055], [.11, .03, .036], [-.02, -.04, .030]]) cDot(g, x, y, q, '#ffffff', '#6ab0e8', .014); }); cPath(g, r, null, line, .030); cPath(g, 'M-.145 .0C-.12 -.05 -.09 -.08 -.04 -.095', null, '#ffffff', .026);
  }, 0, .0);
  P[3] = inCell(g => {                      // panties, lace at the edges and a bow
    const line = '#043c44', b = 'M-.42 -.24Q0 -.17 .42 -.24L.40 -.05C.26 -.02 .16 .10 .12 .30Q0 .36 -.12 .30C-.16 .10 -.26 -.02 -.40 -.05Z', edge = 'M-.40 -.05C-.26 -.02 -.16 .10 -.12 .30M.40 -.05C.26 -.02 .16 .10 .12 .30';
    cPath(g, edge, null, line, .150); g.save(); g.setLineDash([.004, .068]); cPath(g, edge, null, '#ffffff', .098); g.restore(); cPath(g, b, cGrad(g, -.3, -.25, .25, .3, '#7af0e8', '#18bcc0', '#0a7a88'), line, .038);
    for (const [x, y] of [[-.25, -.09], [.26, -.09], [-.10, .06], [.11, .07], [.0, .20], [.01, -.04]]) cDot(g, x, y, .026, '#d8fffa'); cPath(g, 'M-.43 -.31Q0 -.24 .43 -.31L.42 -.21Q0 -.14 -.42 -.21Z', '#a8fff4', line, .034);
    for (const k of [-1, 1]) cPath(g, `M0 -.205C${k * .05} -.29 ${k * .15} -.29 ${k * .14} -.20S${k * .05} -.13 0 -.205Z`, '#ff8ac0', '#6a0c3c', .028); cDot(g, 0, -.205, .036, '#ff5aa0', '#6a0c3c', .024);
  }, 0, -.01);
  P[4] = inCell(g => {                      // T-shirt on the line
    const line = '#5a3c00'; cPath(g, 'M-.50 -.37Q0 -.27 .50 -.37', null, '#3a2408', .055); cPath(g, 'M-.50 -.37Q0 -.27 .50 -.37', null, '#f4e4c0', .026); const b = 'M-.16 -.32C-.08 -.24 .08 -.24 .16 -.32L.26 -.30L.45 -.08L.31 .04L.24 -.02V.40Q0 .45 -.24 .40V-.02L-.31 .04L-.45 -.08L-.26 -.30Z'; cPath(g, b, cGrad(g, -.3, -.3, .3, .4, '#fff48a', '#ffd21c', '#f0aa08'), line, .038); cPath(g, 'M-.16 -.32C-.08 -.21 .08 -.21 .16 -.32', null, line, .030); cPath(g, 'M-.10 .38C-.12 .26 -.13 .18 -.12 .08M.14 .38C.12 .28 .13 .20 .15 .14', null, 'rgba(90,60,0,.38)', .018);
    for (const x of [-.215, .215]) { cPath(g, `M${x - .035} -.43H${x + .035}L${x + .028} -.24H${x - .028}Z`, '#e8bc80', '#4a2808', .028); } cPath(g, 'M.0 -.04C-.10 -.13 -.18 .0 .0 .12C.18 .0 .10 -.13 .0 -.04Z', '#ff7a3c'); cPath(g, 'M-.34 -.10L-.25 -.20', null, '#ffffff', .032);
  }, 0, .01);
  P[5] = inCell(g => {                      // detergent
    const line = '#2c0a5a', b = 'M-.18 -.20C-.28 -.16 -.34 -.10 -.34 .0V.38Q-.34 .45 -.27 .45H.27Q.34 .45 .34 .38V-.06C.34 -.18 .26 -.26 .16 -.26H-.02ZM.12 -.13H.17C.22 -.13 .24 -.08 .24 -.02V.10C.24 .15 .13 .15 .12 .08Z'; g.fillStyle = cGrad(g, -.34, -.2, .34, .45, '#cc9aff', '#9040ee', '#5c18b8'); const p = new Path2D(b); g.fill(p, 'evenodd'); g.strokeStyle = line; g.lineWidth = .038; g.stroke(p); cPath(g, 'M-.24 -.42H-.01Q.03 -.42 .03 -.38V-.22H-.26V-.40Q-.26 -.42 -.24 -.42Z', cGrad(g, -.26, 0, .03, 0, '#ffb060', '#ff8a1c', '#d85c04'), line, .036); cPath(g, 'M-.18 -.40V-.25M-.10 -.40V-.25M-.03 -.40V-.25', null, 'rgba(110,40,0,.5)', .018);
    cDot(g, -.07, .19, .155, '#ffffff', line, .028); for (const [x, y, q, c] of [[-.12, .16, .062, '#5ac4ff'], [-.01, .20, .072, '#8ad8ff'], [-.09, .27, .042, '#3a9cf0']]) { cDot(g, x, y, q, c, '#1c5ca8', .014); cDot(g, x - q * .3, y - q * .3, q * .25, '#ffffff'); } cPath(g, 'M-.275 .12V.0C-.275 -.05 -.25 -.09 -.20 -.12', null, '#ffffff', .032);
  });
}

/* ---------- Vikings ---------- */
{
  const P = SET2P('viking');
  P[0] = inCell(g => {                      // longship under a striped sail
    const line = '#4a0a10'; cPath(g, 'M.0 .16V-.45', null, '#361404', .056); const s = 'M-.27 -.37H.27C.33 -.22 .33 -.06 .27 .06Q0 .0 -.27 .06C-.21 -.06 -.21 -.22 -.27 -.37Z'; cPath(g, s, '#fff2dc', line, .036); inClip(g, s, () => { for (const x of [-.30, -.12, .06, .24]) cPath(g, `M${x} -.4C${x + .07} -.2 ${x + .07} -.1 ${x} .1H${x + .09}C${x + .16} -.1 ${x + .16} -.2 ${x + .09} -.4Z`, '#ee2838'); }); cPath(g, s, null, line, .036); cPath(g, 'M-.31 -.385H.31', null, '#361404', .05);
    const h = 'M-.36 .16H.33C.40 .14 .42 .04 .39 -.05C.37 -.12 .43 -.18 .49 -.12C.48 -.06 .50 .12 .44 .22C.36 .36 .20 .40 0 .40S-.38 .36 -.45 .20C-.49 .10 -.48 .02 -.44 -.02C-.40 .02 -.42 .10 -.36 .16Z'; cPath(g, h, cGrad(g, 0, .1, 0, .4, '#e09a54', '#a0602c', '#6a3810'), '#361404', .036); cPath(g, 'M-.38 .27Q0 .35 .40 .25', null, '#361404', .02); [-.25, -.085, .08, .245].forEach((x, i) => { cDot(g, x, .18, .072, i % 2 ? '#ffc42c' : '#ee2838', '#361404', .028); cDot(g, x, .18, .020, '#fff2dc'); });
  }, 0, .02);
  P[1] = inCell(g => {                      // a smith's hammer, short in the handle
    g.rotate(.38); const line = '#26303e'; cPath(g, 'M-.055 .0H.055L.062 .43H-.062Z', cGrad(g, -.06, 0, .06, 0, '#d88a4a', '#7a3c14'), '#361404', .036); cPath(g, 'M-.06 .10L.06 .16M-.06 .20L.06 .26M-.06 .30L.06 .36', null, '#361404', .022); cDot(g, 0, .455, .058, '#dce6f0', line, .034);
    cPath(g, 'M-.32 -.40H.32L.40 -.30V-.10L.32 .0H.12L.06 .07H-.06L-.12 .0H-.32L-.40 -.10V-.30Z', cGrad(g, -.35, -.4, .35, .05, '#ffffff', '#c0ccda', '#6a7a8e'), line, .038); cPath(g, 'M-.40 -.29H-.27V-.11H-.40M.40 -.29H.27V-.11H.40', null, line, .020); cPath(g, 'M-.15 -.20C-.15 -.31 .0 -.31 .0 -.20S.15 -.09 .15 -.20S.0 -.31 .0 -.20S-.15 -.09 -.15 -.20Z', null, '#3a78c8', .034); cPath(g, 'M-.27 -.345H.14', null, '#ffffff', .026);
  }, .0, .0);
  P[2] = inCell(g => {                      // drinking horn
    const line = '#5a3000', b = 'M-.38 -.36C-.34 .02 -.12 .32 .26 .38C.40 .40 .46 .30 .47 .20C.40 .27 .32 .24 .24 .18C.08 .06 -.02 -.14 -.04 -.38Z'; cPath(g, b, cGrad(g, -.35, -.1, .15, .35, '#fff2b0', '#ffc83a', '#c87c0c'), line, .038); inClip(g, b, () => { cPath(g, 'M-.36 -.06Q-.20 -.02 .06 -.16V-.06Q-.18 .08 -.34 .04Z', '#ee2838', line, .026); cPath(g, 'M-.04 .36L.10 -.02L.20 .06L.10 .44Z', '#ee2838', line, .026); }); cPath(g, b, null, line, .038);
    cOval(g, -.21, -.365, .20, .068, 0, '#fff6e0', line, .036); cPath(g, 'M-.39 -.37C-.42 -.44 -.32 -.47 -.28 -.43C-.24 -.49 -.14 -.48 -.12 -.43C-.06 -.46 -.0 -.42 -.03 -.36C-.10 -.31 -.32 -.31 -.39 -.37Z', '#ffffff', line, .030); cPath(g, 'M-.05 -.37C-.03 -.32 -.06 -.28 -.05 -.24', null, '#ffffff', .05); cPath(g, 'M-.30 -.25C-.28 -.18 -.27 -.15 -.25 -.11', null, '#ffffff', .034); cDot(g, .465, .19, .040, '#ffd23a', line, .026);
  }, -.02, .03);
  P[3] = inCell(g => {                      // rune stone: one for the hand, off the riverbed, a single rune cut in it
    g.rotate(-.10); const line = '#2a2e38', b = 'M-.10 -.42C.10 -.47 .30 -.38 .37 -.20C.45 .0 .40 .24 .24 .36C.08 .46 -.16 .44 -.29 .32C-.42 .20 -.43 -.02 -.36 -.18C-.30 -.32 -.22 -.40 -.10 -.42Z'; cPath(g, b, cBall(g, 0, 0, .50, '#f6f8fb', '#aeb6c4', '#666e7e'), line, .038);
    inClip(g, b, () => { cPath(g, 'M-.50 .22C-.30 .30 -.20 .46 .02 .43C.24 .42 .36 .20 .46 .04V.5H-.5Z', 'rgba(60,68,86,.30)'); for (const [x, y] of [[-.27, .10], [.29, -.12], [.24, .22], [-.22, -.24], [-.10, .34]]) cDot(g, x, y, .016, '#6c7484'); });
    const r = 'M-.09 .25V-.26M-.09 -.09L.15 -.25M-.09 .06L.15 -.10'; putAt(g, .015, .02, 0, 1, () => cPath(g, r, null, 'rgba(255,255,255,.8)', .085)); cPath(g, r, null, '#5a0c12', .096); cPath(g, r, null, '#e0303a', .046); cPath(g, 'M-.30 -.10C-.29 -.22 -.22 -.31 -.12 -.34', null, '#ffffff', .036);
  }, .0, .0);
  P[4] = inCell(g => {                      // round shield
    const line = '#0a1c50'; cDot(g, 0, 0, .43, '#c4d0de', line, .040); const r = 'M-.365 0a.365 .365 0 1 0 .73 0a.365 .365 0 1 0 -.73 0Z'; cPath(g, r, '#3a80ee', line, .030); inClip(g, r, () => { cPath(g, 'M0 0V-.4H.4V0ZM0 0V.4H-.4V0Z', '#fff2dc'); cPath(g, 'M-.18 -.4V.4M.18 -.4V.4M0 -.4V.4', null, 'rgba(10,28,80,.42)', .018); }); cPath(g, r, null, line, .030); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .39; cDot(g, Math.cos(a) * .398, Math.sin(a) * .398, .018, line); } cDot(g, 0, 0, .125, cBall(g, 0, 0, .13, '#ffffff', '#c0ccda', '#6a7a8e'), line, .036); cPath(g, 'M-.31 -.10C-.28 -.20 -.21 -.27 -.12 -.31', null, 'rgba(255,255,255,.9)', .032);
  });
  P[5] = inCell(g => {                      // the beard: a helmet, a nose, and plaits
    const line = '#5a2000'; for (const k of [-1, 1]) { cPath(g, `M${k * .12} .20C${k * .20} .24 ${k * .22} .30 ${k * .18} .35C${k * .22} .39 ${k * .20} .44 ${k * .15} .49C${k * .08} .46 ${k * .06} .40 ${k * .09} .36C${k * .04} .32 ${k * .05} .24 ${k * .12} .20Z`, '#ff9a34', line, .032); cPath(g, `M${k * .09} .355H${k * .185}`, null, '#3a80ee', .036); }
    cPath(g, 'M-.29 -.10H.29V.06H-.29Z', '#ffd0a8', line, .032); const b = 'M-.34 -.06C-.24 .0 -.20 .06 -.10 .04C-.04 .0 .04 .0 .10 .04C.20 .06 .24 .0 .34 -.06C.40 .10 .30 .30 .14 .33C.06 .35 .04 .31 0 .31S-.06 .35 -.14 .33C-.30 .30 -.40 .10 -.34 -.06Z'; cPath(g, b, cGrad(g, 0, -.05, 0, .33, '#ffc06a', '#ff8a1c', '#d85c08'), line, .036); cPath(g, 'M-.22 .10C-.20 .18 -.16 .24 -.10 .27M.22 .10C.20 .18 .16 .24 .10 .27M0 .20V.29', null, line, .020); cPath(g, 'M-.09 .12Q0 .18 .09 .12', null, line, .034);
    for (const k of [-1, 1]) cDot(g, k * .14, -.045, .034, '#1c0a02'); cPath(g, 'M-.35 -.10C-.35 -.34 -.18 -.47 0 -.47S.35 -.34 .35 -.10Q0 -.17 -.35 -.10Z', cGrad(g, -.3, -.45, .3, -.1, '#ffffff', '#b8c6d6', '#6a7a8e'), '#26303e', .036); cPath(g, 'M-.045 -.47H.045V-.13L.055 .05Q0 .10 -.055 .05L-.045 -.13Z', '#ffc42c', '#5a3000', .030); cPath(g, 'M-.36 -.10Q0 -.175 .36 -.10', null, '#5a3000', .070); cPath(g, 'M-.355 -.10Q0 -.175 .355 -.10', null, '#ffc42c', .030); cPath(g, 'M-.25 -.24C-.22 -.31 -.18 -.35 -.12 -.38', null, '#ffffff', .034);
  }, 0, .0);
}

/* ---------- Deer Hunting ---------- */
// a tine or a beam: thick where it starts, and down to a point
const deerHorn = (x0, y0, x1, y1, x2, y2, x3, y3, w) => {
  const L = [], R = []; for (let i = 0; i <= 12; i++) { const t = i / 12, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t, x = a * x0 + b * x1 + c * x2 + d * x3, y = a * y0 + b * y1 + c * y2 + d * y3;
    const dx = u * u * (x1 - x0) + 2 * u * t * (x2 - x1) + t * t * (x3 - x2), dy = u * u * (y1 - y0) + 2 * u * t * (y2 - y1) + t * t * (y3 - y2), n = Math.hypot(dx, dy) || 1, q = w * (1 - t * t * .86) / 2; L.push([x - dy / n * q, y + dx / n * q]); R.unshift([x + dy / n * q, y - dx / n * q]); }
  return 'M' + [...L, ...R].map(p => p.map(v => v.toFixed(3)).join(' ')).join('L') + 'Z';
};
{
  const P = SET2P('deer');
  P[0] = inCell(g => {                      // the orange vest, shells in the loops
    const line = '#6a1e00', L = 'M-.13 -.44C-.20 -.44 -.27 -.42 -.32 -.38C-.28 -.24 -.29 -.12 -.41 -.03L-.43 .38Q-.43 .44 -.37 .44H-.01V-.10C-.07 -.20 -.11 -.31 -.13 -.44Z', R = 'M.13 -.44C.20 -.44 .27 -.42 .32 -.38C.28 -.24 .29 -.12 .41 -.03L.43 .38Q.43 .44 .37 .44H.01V-.10C.07 -.20 .11 -.31 .13 -.44Z';
    cPath(g, 'M-.14 -.43Q0 -.37 .14 -.43L.02 .0H-.02Z', '#a83200', line, .034);
    for (const d of [L, R]) cPath(g, d, cGrad(g, -.3, -.42, .3, .44, '#ffa43c', '#ff6a0a', '#e24a00'), line, .036);
    cTube(g, 'M0 -.08V.42', line, .022, '#ffe9b0', .040);
    for (const k of [-1, 1]) { cPath(g, `M${k * .09} .17H${k * .36}V.35Q${k * .36} .38 ${k * .33} .38H${k * .12}Q${k * .09} .38 ${k * .09} .35Z`, '#ff8420', line, .028); cPath(g, `M${k * .075} .15H${k * .375}V.225L${k * .225} .265L${k * .075} .225Z`, '#ffb050', line, .028); }
    for (const x of [.125, .205, .285]) { cPath(g, `M${x - .026} -.10H${x + .026}V.045H${x - .026}Z`, '#e01c30', line, .022); cPath(g, `M${x - .030} -.13H${x + .030}V-.085H${x - .030}Z`, '#ffd23a', line, .020); } cTube(g, 'M.09 -.02H.325', line, .030, '#ffb050', .036);
    cPath(g, 'M-.23 -.35C-.21 -.24 -.22 -.13 -.31 -.03', null, '#fff0d0', .034);
  }, .0, .0);
  P[1] = inCell(g => {                      // side-by-side shotgun
    g.scale(.90, .90); g.rotate(-.66); const line = '#2c1204', steel = '#141c28';
    cPath(g, 'M.04 -.075H.60V.045H.04Z', cGrad(g, 0, -.075, 0, .045, '#c4d2e4', '#6c7e96', '#3a485c'), steel, .036); cPath(g, 'M.08 -.010H.59', null, steel, .018); cPath(g, 'M.12 -.048H.55', null, '#ffffff', .018); cDot(g, .575, -.105, .022, '#ffd23a', steel, .018);
    cPath(g, 'M.06 .030H.34Q.38 .055 .33 .095H.10Q.06 .09 .06 .030Z', cGrad(g, 0, .03, 0, .1, '#e08a40', '#a04e18'), line, .032);
    cPath(g, 'M-.10 .06C-.10 .17 .03 .17 .04 .06', null, steel, .036); cPath(g, 'M-.035 .06C-.03 .09 -.04 .10 -.05 .115', null, steel, .026);
    cPath(g, 'M-.12 -.075C-.22 -.075 -.30 -.02 -.38 .0L-.60 .035L-.565 .245L-.34 .150C-.26 .115 -.20 .150 -.14 .085Z', cGrad(g, -.3, -.08, -.25, .22, '#f0a050', '#c06a26', '#8a3e10'), line, .036); cPath(g, 'M-.605 .020L-.655 .030L-.620 .262L-.560 .250Z', '#d8283a', line, .030);
    cPath(g, 'M-.50 .07C-.42 .05 -.34 .045 -.27 .01M-.47 .14C-.40 .10 -.34 .09 -.30 .085', null, 'rgba(80,32,4,.5)', .018);
    cPath(g, 'M-.15 -.080H.07V.070H-.13Q-.17 .0 -.15 -.080Z', cGrad(g, 0, -.08, 0, .07, '#f0f6fc', '#a4b4c8', '#6a7a90'), steel, .034); cPath(g, 'M-.09 .02C-.06 -.05 .0 -.05 .02 .01', null, steel, .018);
  }, .02, -.03);
  P[2] = inCell(g => {                      // antlers on a plaque
    const line = '#4a2c0c', wood = 'M-.17 .0C-.10 .03 -.05 .02 0 -.03C.05 .02 .10 .03 .17 .0C.22 .10 .23 .20 .19 .29C.15 .38 .07 .42 0 .48C-.07 .42 -.15 .38 -.19 .29C-.23 .20 -.22 .10 -.17 .0Z';
    cPath(g, wood, cGrad(g, -.2, 0, .2, .45, '#d0783a', '#9a4a1a', '#6a2c0c'), '#2c1204', .036); g.save(); g.translate(0, .22); g.scale(.72, .72); g.translate(0, -.22); cPath(g, wood, null, 'rgba(255,206,140,.6)', .024); g.restore();
    const part = []; for (const k of [-1, 1]) { const h = (...a) => part.push(deerHorn(...a.map((v, i) => i < 8 && i % 2 === 0 ? v * k : v)));
      h(.13, .12, .14, .04, .13, -.04, .085, -.13, .060); h(.25, .10, .28, -.02, .27, -.18, .195, -.38, .068); h(.375, .03, .43, -.06, .45, -.20, .405, -.38, .062); h(.04, .15, .24, .19, .50, .10, .505, -.16, .096); }
    for (const d of part) cPath(g, d, line, line, .062); for (const d of part) cPath(g, d, cGrad(g, 0, -.4, 0, .2, '#fffdf0', '#f4e2b4', '#d8b070'), null);
    for (const k of [-1, 1]) cPath(g, `M${k * .13} .135C${k * .28} .13 ${k * .40} .06 ${k * .435} -.06`, null, 'rgba(150,98,40,.55)', .018);
    cPath(g, 'M-.10 .09Q0 .04 .10 .09Q.13 .17 .08 .24Q0 .29 -.08 .24Q-.13 .17 -.10 .09Z', cGrad(g, 0, .06, 0, .28, '#3cc474', '#127a40'), '#06331c', .034); cPath(g, 'M-.055 .125Q-.01 .10 .035 .11', null, 'rgba(255,255,255,.8)', .022);
  }, .0, -.02);
  P[3] = inCell(g => {                      // two shells
    const line = '#5a0612', one = (x, y, a) => putAt(g, x, y, a, 1, () => {
      const b = 'M-.145 -.30Q-.145 -.36 -.09 -.36H.09Q.145 -.36 .145 -.30V.20H-.145Z'; cPath(g, b, cGrad(g, -.15, 0, .15, 0, '#ff8078', '#ee2838', '#a80c24'), line, .036); cPath(g, 'M-.05 -.25V.12M.02 -.25V.12M.085 -.25V.12', null, 'rgba(90,6,18,.42)', .020); cPath(g, 'M-.13 -.285Q0 -.25 .13 -.285', null, line, .022); cPath(g, 'M-.10 -.22V.10', null, '#ffffff', .030);
      cPath(g, 'M-.155 .14H.155V.33H-.155Z', cGrad(g, -.15, 0, .15, 0, '#fff4a8', '#ffc42c', '#c07c08'), '#4a2c00', .034); cPath(g, 'M-.185 .33H.185V.395H-.185Z', cGrad(g, -.18, 0, .18, 0, '#fff4a8', '#ffc42c', '#b87404'), '#4a2c00', .032); cPath(g, 'M-.10 .19V.28', null, '#ffffff', .028); });
    one(.17, .0, .30); one(-.17, .02, -.12);
  }, .0, .0);
  P[4] = inCell(g => {                      // thermos, cup still on
    const line = '#062e1a'; cPath(g, 'M.20 -.14H.30Q.39 -.14 .39 -.05V.20Q.39 .29 .30 .29H.20', null, line, .098); cPath(g, 'M.20 -.14H.30Q.39 -.14 .39 -.05V.20Q.39 .29 .30 .29H.20', null, '#2a3440', .046);
    const b = 'M-.24 -.16C-.24 -.20 -.20 -.22 -.17 -.24H.13C.16 -.22 .20 -.20 .20 -.16V.40Q.20 .46 .14 .46H-.18Q-.24 .46 -.24 .40Z'; cPath(g, b, cGrad(g, -.24, 0, .20, 0, '#6ae09a', '#1c9a58', '#0a5a30'), line, .036);
    inClip(g, b, () => { cPath(g, 'M-.3 .34H.3V.5H-.3Z', cGrad(g, -.24, 0, .2, 0, '#ffffff', '#b4c2d2', '#6a7a90')); cPath(g, 'M-.3 .34H.3', null, line, .030); }); cPath(g, b, null, line, .036);
    cPath(g, 'M-.17 -.245H.13V-.30H-.17Z', '#2a3440', line, .030); cPath(g, 'M-.20 -.30L-.165 -.47Q-.16 -.50 -.13 -.50H.09Q.12 -.50 .125 -.47L.16 -.30Z', cGrad(g, -.2, 0, .16, 0, '#ffffff', '#c0cedc', '#74849a'), '#1c2838', .034); cPath(g, 'M-.10 -.45L-.125 -.35', null, '#ffffff', .028);
    cPath(g, 'M-.165 -.10V.24', null, 'rgba(255,255,255,.9)', .036); cPath(g, 'M-.055 .02H.14M-.055 .10H.14', null, '#ffd23a', .034);
  }, -.02, .02);
  P[5] = inCell(g => {                      // binoculars, looking back at you
    const line = '#0c1030'; cPath(g, 'M-.09 -.20H.09V.13H-.09Z', '#5a4cc8', line, .034); cDot(g, 0, -.20, .066, '#ffd23a', line, .030);
    for (const k of [-1, 1]) { cPath(g, `M${k * .11} -.34H${k * .29}V-.44Q${k * .29} -.47 ${k * .26} -.47H${k * .14}Q${k * .11} -.47 ${k * .11} -.44Z`, '#3a3a5c', line, .034);
      cPath(g, `M${k * .10} -.34H${k * .30}C${k * .33} -.22 ${k * .46} -.10 ${k * .465} .16H${k * .045}C${k * .05} -.06 ${k * .07} -.20 ${k * .10} -.34Z`, cGrad(g, k * .25 - .2, 0, k * .25 + .2, 0, '#a49cff', '#5e50d8', '#33288c'), line, .036);
      cDot(g, k * .245, .20, .222, '#3a3a5c', line, .034); cDot(g, k * .245, .20, .152, cBall(g, k * .245, .20, .17, '#d8fbff', '#3cc0f0', '#0c5ab0'), line, .026); cPath(g, `M${k * .245 - .085} .17C${k * .245 - .07} .12 ${k * .245 - .04} .10 ${k * .245 + .0} .09`, null, '#ffffff', .032); cPath(g, `M${k * .25 - .08} -.24C${k * .25 - .09} -.16 ${k * .25 - .13} -.10 ${k * .25 - .14} -.05`, null, 'rgba(255,255,255,.75)', .026); }
  }, .0, .02);
}
// the one that got away: a whitetail buck, tail up. It runs the race and is never on the board
const DEER_BUCK = inCell(g => {
  const line = '#3a1a06', fur = cGrad(g, 0, -.2, 0, .25, '#e8a45c', '#b8682a'), leg = (d, c) => { cPath(g, d, null, line, .092); cPath(g, d, null, c, .044); };
  leg('M-.24 .10L-.38 .20L-.50 .36', '#8a4a1c'); leg('M.12 .10L.26 .22L.40 .20', '#8a4a1c');
  cPath(g, 'M-.30 -.06C-.42 -.10 -.46 -.22 -.42 -.32C-.32 -.30 -.24 -.20 -.24 -.08Z', '#ffffff', line, .034);
  cPath(g, 'M-.32 -.06C-.20 -.14 -.02 -.10 .08 -.12C.14 -.16 .18 -.24 .22 -.30C.28 -.33 .35 -.31 .38 -.27L.49 -.21Q.49 -.14 .42 -.14L.33 -.14C.29 -.04 .27 .06 .17 .12C.04 .16 -.08 .10 -.18 .15C-.30 .18 -.38 .04 -.32 -.06Z', fur, line, .036);
  cPath(g, 'M.14 .10C.06 .125 -.04 .08 -.14 .115M.28 -.13C.26 -.06 .23 .0 .19 .04', null, '#fff0d8', .034);
  leg('M-.25 .08L-.28 .22L-.42 .40', '#cc7c38'); leg('M.16 .08L.22 .26L.36 .34', '#cc7c38');
  cPath(g, 'M.22 -.28L.12 -.34Q.14 -.25 .22 -.23Z', '#d88c48', line, .028); const H = 'M.27 -.30C.22 -.38 .24 -.46 .34 -.50M.245 -.39L.17 -.47M.30 -.30C.32 -.38 .38 -.40 .44 -.46M.35 -.38L.36 -.45'; cPath(g, H, null, line, .070); cPath(g, H, null, '#fff0c4', .030);
  cDot(g, .345, -.235, .026, "#140c08"); cDot(g, .337, -.244, .009, "#ffffff"); cDot(g, .478, -.195, .022, '#1c0c04');
}, .0, .02);
